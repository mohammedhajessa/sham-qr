import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Hoist mock fns so vi.mock factories (which are hoisted themselves) can use them.
// ---------------------------------------------------------------------------
const {
  mockEncode,
  mockDecode,
  mockPlaySamples,
  mockResumeAudio,
  mockMicStop,
  getChunkCb,
  setChunkCb,
} = vi.hoisted(() => {
  let _chunkCb: ((s: Float32Array) => void) | null = null;
  return {
    mockEncode: vi.fn().mockReturnValue(new Int8Array(256)),
    mockDecode: vi.fn().mockReturnValue(null),
    mockPlaySamples: vi.fn().mockResolvedValue(undefined),
    mockResumeAudio: vi.fn().mockResolvedValue(undefined),
    mockMicStop: vi.fn(),
    getChunkCb: () => _chunkCb,
    setChunkCb: (cb: ((s: Float32Array) => void) | null) => { _chunkCb = cb; },
  };
});

vi.mock('../ggwave/core.js', () => ({
  loadGgwave: vi.fn().mockResolvedValue({
    module: { encode: mockEncode, decode: mockDecode },
    instance: {},
    protocols: { ULTRASOUND_FAST: 4 },
  }),
  _resetGgwaveForTesting: vi.fn(),
}));

vi.mock('../ggwave/audioOutput.js', () => ({
  resumeAudio: mockResumeAudio,
  playSamples: mockPlaySamples,
}));

vi.mock('../ggwave/audioInput.js', () => ({
  openMic: vi.fn().mockImplementation((cb: (s: Float32Array) => void) => {
    setChunkCb(cb);
    return Promise.resolve({ stop: mockMicStop });
  }),
}));

// ---------------------------------------------------------------------------
// Modules under test (imported after mocks).
// ---------------------------------------------------------------------------
import {
  isValidToken,
  TOKEN_LENGTH,
  SAMPLE_RATE,
  EMIT_INTERVAL_MS,
  EMIT_VOLUME,
  GGWAVE_PROTOCOL_ID,
  HIGHPASS_CUTOFF_HZ,
  CARRIER_SHIFT_HZ,
  SPEAKER_PRESETS,
  defaultSoundSettings,
} from './protocol.js';
import { SoundBroadcaster } from './broadcaster.js';
import { SoundListener } from './listener.js';
import { SsbShift, _internal as shiftInternal } from '../ggwave/shift.js';

// ---------------------------------------------------------------------------
// protocol.ts — pure functions, no dependencies
// ---------------------------------------------------------------------------
describe('protocol constants', () => {
  it('TOKEN_LENGTH is 16', () => expect(TOKEN_LENGTH).toBe(16));
  it('SAMPLE_RATE is 48000', () => expect(SAMPLE_RATE).toBe(48_000));
  it('EMIT_INTERVAL_MS is 3000', () => expect(EMIT_INTERVAL_MS).toBe(3_000));
  it('GGWAVE_PROTOCOL_ID is 4 — ULTRASOUND_FAST in ggwave enum order', () =>
    expect(GGWAVE_PROTOCOL_ID).toBe(4));
  it('EMIT_VOLUME fallback is in a safe range', () => {
    expect(EMIT_VOLUME).toBeGreaterThanOrEqual(1);
    expect(EMIT_VOLUME).toBeLessThanOrEqual(50);
  });
  it('CARRIER_SHIFT_HZ fallback shifts the band above adult hearing', () => {
    expect(CARRIER_SHIFT_HZ).toBeGreaterThanOrEqual(1_500);
    expect(CARRIER_SHIFT_HZ).toBeLessThanOrEqual(4_000);
  });
  it('HIGHPASS_CUTOFF_HZ guards the shifted carrier band', () => {
    expect(HIGHPASS_CUTOFF_HZ).toBeGreaterThanOrEqual(15_000);
    expect(HIGHPASS_CUTOFF_HZ).toBeLessThanOrEqual(17_500);
  });
});

describe('SPEAKER_PRESETS', () => {
  it('has at least 3 presets', () => expect(SPEAKER_PRESETS.length).toBeGreaterThanOrEqual(3));

  it('every preset has a unique id', () => {
    const ids = SPEAKER_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every preset volume is in 1–50', () => {
    SPEAKER_PRESETS.forEach((p) => {
      expect(p.volume).toBeGreaterThanOrEqual(1);
      expect(p.volume).toBeLessThanOrEqual(50);
    });
  });

  it('every preset shiftHz puts carrier above 16 kHz (inaudible to most adults)', () => {
    SPEAKER_PRESETS.forEach((p) => {
      expect(15_000 + p.shiftHz).toBeGreaterThan(16_000);
    });
  });

  it('presets are ordered from higher volume to lower (laptop first, hifi last)', () => {
    const volumes = SPEAKER_PRESETS.map((p) => p.volume);
    for (let i = 1; i < volumes.length; i++) {
      expect(volumes[i]!).toBeLessThanOrEqual(volumes[i - 1]!);
    }
  });

  it('defaultSoundSettings() matches the default preset values', () => {
    const def = defaultSoundSettings();
    const preset = SPEAKER_PRESETS.find((p) => p.id === def.presetId);
    expect(preset).toBeDefined();
    expect(def.volume).toBe(preset!.volume);
    expect(def.shiftHz).toBe(preset!.shiftHz);
  });
});

describe('isValidToken', () => {
  it('accepts a 16-char lowercase hex string', () => {
    expect(isValidToken('1234567890abcdef')).toBe(true);
  });

  it('accepts all-digit tokens', () => {
    expect(isValidToken('0000000000000000')).toBe(true);
  });

  it('rejects tokens shorter than 16 chars', () => {
    expect(isValidToken('1234567890abcde')).toBe(false);
  });

  it('rejects tokens longer than 16 chars', () => {
    expect(isValidToken('1234567890abcdef0')).toBe(false);
  });

  it('rejects uppercase hex', () => {
    expect(isValidToken('1234567890ABCDEF')).toBe(false);
  });

  it('rejects non-hex characters', () => {
    expect(isValidToken('1234567890abcxyz')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(isValidToken('')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// SsbShift — DSP correctness
// ---------------------------------------------------------------------------
describe('SsbShift', () => {
  const SR = 48_000;

  // Generate a real tone at f Hz, length N samples.
  const tone = (f: number, N: number): Float32Array => {
    const out = new Float32Array(N);
    for (let n = 0; n < N; n++) out[n] = Math.cos((2 * Math.PI * f * n) / SR);
    return out;
  };

  // Estimate dominant frequency by parabolic peak interpolation on |DFT|².
  // Slow but exact enough for sanity testing — N kept small.
  const dominantFreq = (samples: Float32Array): number => {
    const N = samples.length;
    let peakK = 0, peakP = 0;
    for (let k = 1; k < N / 2; k++) {
      let re = 0, im = 0;
      for (let n = 0; n < N; n++) {
        const phi = (2 * Math.PI * k * n) / N;
        re += samples[n]! * Math.cos(phi);
        im -= samples[n]! * Math.sin(phi);
      }
      const p = re * re + im * im;
      if (p > peakP) { peakP = p; peakK = k; }
    }
    return (peakK * SR) / N;
  };

  it('shiftUp moves a 16 kHz tone to 16 kHz + CARRIER_SHIFT_HZ', () => {
    const N = 4096;
    // Skip past the FIR Hilbert group delay so the leading transient doesn't
    // skew the dominant-frequency estimate.
    const settle = shiftInternal.HILBERT_GROUP_DELAY * 4;
    const sh = new SsbShift(2_500, SR);
    const input = tone(16_000, N + settle);
    const out = sh.shiftUp(input);
    const tail = out.slice(settle);
    const f = dominantFreq(tail);
    expect(Math.abs(f - 18_500)).toBeLessThan(80); // <80 Hz error (DFT bin = SR/N = 11.7 Hz × ~7 bins)
  });

  it('shiftDown is the inverse of shiftUp on the dominant frequency', () => {
    const N = 4096;
    const settle = shiftInternal.HILBERT_GROUP_DELAY * 4;
    const up = new SsbShift(2_500, SR);
    const down = new SsbShift(2_500, SR);
    const input = tone(16_000, N + settle);
    const shifted = up.shiftUp(input);
    const recovered = down.shiftDown(shifted);
    const tail = recovered.slice(settle * 2); // two FIR delays now in chain
    const f = dominantFreq(tail);
    expect(Math.abs(f - 16_000)).toBeLessThan(80);
  });

  it('phase is continuous across consecutive chunks (split == whole)', () => {
    // Shifting one 8192-sample buffer must produce identical output to
    // shifting two 4096-sample buffers through the same shifter instance.
    const N = 8192;
    const input = tone(16_000, N);
    const single = new SsbShift(2_500, SR);
    const whole = single.shiftUp(input);

    const split = new SsbShift(2_500, SR);
    const a = split.shiftUp(input.subarray(0, 4096));
    const b = split.shiftUp(input.subarray(4096));

    // Compare middle of the 2nd chunk where both filters have settled.
    for (let n = 200; n < 4096; n++) {
      expect(Math.abs(b[n]! - whole[4096 + n]!)).toBeLessThan(1e-5);
      expect(Math.abs(a[n]! - whole[n]!)).toBeLessThan(1e-5);
    }
  });

  it('reset() clears phase and filter state', () => {
    const sh = new SsbShift(2_500, SR);
    const input = tone(16_000, 4096);
    const first = sh.shiftUp(input);
    sh.reset();
    const again = sh.shiftUp(input);
    // After reset the second call must reproduce the first call exactly.
    for (let n = 0; n < first.length; n++) {
      expect(again[n]!).toBeCloseTo(first[n]!, 6);
    }
  });

  it('Hilbert FIR has the expected group delay', () => {
    expect(shiftInternal.HILBERT_GROUP_DELAY).toBe(32);
    expect(shiftInternal.HILBERT_NUM_TAPS).toBe(65);
  });
});

// ---------------------------------------------------------------------------
// SoundBroadcaster
// ---------------------------------------------------------------------------
describe('SoundBroadcaster', () => {
  let bc: SoundBroadcaster;

  beforeEach(() => {
    bc = new SoundBroadcaster();
    mockEncode.mockClear();
    mockPlaySamples.mockClear();
    mockResumeAudio.mockClear();
  });

  it('starts with no token and not running', () => {
    expect(bc.getToken()).toBeNull();
    expect(bc.isRunning()).toBe(false);
  });

  it('setToken stores a valid token', () => {
    bc.setToken('abcdef1234567890');
    expect(bc.getToken()).toBe('abcdef1234567890');
  });

  it('setToken throws on a too-short token', () => {
    expect(() => bc.setToken('short')).toThrow();
  });

  it('setToken throws on an uppercase-hex token', () => {
    expect(() => bc.setToken('UPPERCASE0000000')).toThrow();
  });

  it('start() sets isRunning to true', async () => {
    await bc.start();
    expect(bc.isRunning()).toBe(true);
    bc.stop();
  });

  it('stop() sets isRunning to false', async () => {
    await bc.start();
    bc.stop();
    expect(bc.isRunning()).toBe(false);
  });

  it('calling start() twice does not launch a second loop (resumeAudio called once)', async () => {
    await bc.start();
    await bc.start();
    expect(mockResumeAudio).toHaveBeenCalledTimes(1);
    bc.stop();
  });

  it('encode uses the broadcaster current volume and ULTRASOUND_FAST protocol id', async () => {
    bc.setToken('abcdef1234567890');
    bc.setVolume(7); // simulate 'external' preset
    await bc.start();
    await new Promise((r) => setTimeout(r, 0));

    expect(mockEncode).toHaveBeenCalledWith(
      expect.anything(), // instance
      'abcdef1234567890',
      4,                 // ULTRASOUND_FAST protocol id
      7,                 // volume set above
    );
    bc.stop();
  });

  it('setVolume clamps to 1–50', () => {
    bc.setVolume(0);
    expect(bc.getVolume()).toBe(1);
    bc.setVolume(100);
    expect(bc.getVolume()).toBe(50);
    bc.setVolume(15);
    expect(bc.getVolume()).toBe(15);
  });

  it('setShiftHz updates the shift used by the broadcaster', () => {
    bc.setShiftHz(2_500);
    expect(bc.getShiftHz()).toBe(2_500);
    bc.setShiftHz(3_500);
    expect(bc.getShiftHz()).toBe(3_500);
  });

  it('playSamples is called after encode when a token is set', async () => {
    bc.setToken('abcdef1234567890');
    await bc.start();
    await new Promise((r) => setTimeout(r, 0));

    expect(mockPlaySamples).toHaveBeenCalled();
    bc.stop();
  });
});

// ---------------------------------------------------------------------------
// SoundListener
// ---------------------------------------------------------------------------
describe('SoundListener', () => {
  let listener: SoundListener;

  beforeEach(() => {
    listener = new SoundListener();
    setChunkCb(null);
    mockMicStop.mockClear();
    mockDecode.mockReset().mockReturnValue(null);
  });

  it('starts not running', () => {
    expect(listener.isRunning()).toBe(false);
  });

  it('start() opens the mic and sets isRunning true', async () => {
    await listener.start(() => {});
    expect(listener.isRunning()).toBe(true);
    listener.stop();
  });

  it('stop() closes the mic and sets isRunning false', async () => {
    await listener.start(() => {});
    listener.stop();
    expect(listener.isRunning()).toBe(false);
    expect(mockMicStop).toHaveBeenCalled();
  });

  it('calling start() twice is idempotent (openMic called once)', async () => {
    const { openMic } = await import('../ggwave/audioInput.js');
    (openMic as ReturnType<typeof vi.fn>).mockClear();

    await listener.start(() => {});
    await listener.start(() => {});

    expect(openMic).toHaveBeenCalledTimes(1);
    listener.stop();
  });

  it('fires callback when decode returns a valid 16-char hex token', async () => {
    const validToken = '1234567890abcdef';
    mockDecode.mockReturnValue(new Uint8Array(Buffer.from(validToken)));

    const received: string[] = [];
    await listener.start((tok) => received.push(tok));

    getChunkCb()!(new Float32Array(4096));
    expect(received).toEqual([validToken]);
    listener.stop();
  });

  it('does not fire callback when decode returns null (no signal)', async () => {
    mockDecode.mockReturnValue(null);
    const received: string[] = [];
    await listener.start((tok) => received.push(tok));

    getChunkCb()!(new Float32Array(4096));
    expect(received).toHaveLength(0);
    listener.stop();
  });

  it('does not fire callback when decoded text is not a valid token', async () => {
    mockDecode.mockReturnValue(new Uint8Array(Buffer.from('not-a-token')));
    const received: string[] = [];
    await listener.start((tok) => received.push(tok));

    getChunkCb()!(new Float32Array(4096));
    expect(received).toHaveLength(0);
    listener.stop();
  });

  it('strips null-byte padding before token validation (bug fix regression test)', async () => {
    // ggwave pads decoded text with null bytes. Without stripping, the string
    // length exceeds TOKEN_LENGTH and isValidToken returns false — token lost.
    const validToken = '1234567890abcdef';
    mockDecode.mockReturnValue(
      new Uint8Array(Buffer.from(validToken + '\0\0\0\0')),
    );

    const received: string[] = [];
    await listener.start((tok) => received.push(tok));

    getChunkCb()!(new Float32Array(4096));
    expect(received).toEqual([validToken]);
    listener.stop();
  });
});
