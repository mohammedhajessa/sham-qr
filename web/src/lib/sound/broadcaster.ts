import { loadGgwave } from '../ggwave/core.js';
import { playSamples, resumeAudio } from '../ggwave/audioOutput.js';
import { SsbShift } from '../ggwave/shift.js';
import { CARRIER_SHIFT_HZ, EMIT_INTERVAL_MS, EMIT_VOLUME, isValidToken } from './protocol.js';

// Emits the current token on a fixed cadence. The token is set externally
// (e.g. from the SSE qr-stream) via setToken — the broadcaster never derives
// it itself.
//
// ggwave's ULTRASOUND_FAST band sits at 15–17 kHz (audible to many young
// listeners). We pass each encoded waveform through an SSB up-shifter so
// the over-the-air carrier sits above adult hearing. The matching
// down-shifter lives in `SoundListener`.
//
// Call setVolume() / setShiftHz() at any time — they take effect on the
// next emission. setShiftHz also resets the shifter's phase/filter state.

export class SoundBroadcaster {
  private token: string | null = null;
  private running = false;
  private looping = false;
  private volume = EMIT_VOLUME;
  private shifter = new SsbShift(CARRIER_SHIFT_HZ);

  setToken(token: string): void {
    if (!isValidToken(token)) throw new Error(`Invalid token: ${token}`);
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  isRunning(): boolean {
    return this.running;
  }

  getVolume(): number { return this.volume; }
  getShiftHz(): number { return this.shifter.getShiftHz(); }

  setVolume(v: number): void {
    this.volume = Math.max(1, Math.min(50, Math.round(v)));
  }

  setShiftHz(hz: number): void {
    this.shifter.setShiftHz(hz); // resets shifter phase/filter state
  }

  async start(): Promise<void> {
    if (this.running) return;
    await resumeAudio();
    await loadGgwave();
    this.shifter.reset();
    this.running = true;
    void this.loop();
  }

  stop(): void {
    this.running = false;
  }

  private async loop(): Promise<void> {
    if (this.looping) return;
    this.looping = true;
    try {
      while (this.running) {
        const t = this.token;
        if (t) {
          await this.emitOnce(t);
        }
        await wait(EMIT_INTERVAL_MS);
      }
    } finally {
      this.looping = false;
    }
  }

  private async emitOnce(token: string): Promise<void> {
    const gg = await loadGgwave();
    const waveform = gg.module.encode(
      gg.instance,
      token,
      gg.protocols.ULTRASOUND_FAST,
      this.volume,
    );
    // Copy ggwave's WASM-heap-aliased Int8 view into a fresh Float32 first
    // (the shifter walks the buffer and ggwave may reuse its heap on the
    // next encode call). Then SSB-shift up by CARRIER_SHIFT_HZ so the
    // over-the-air signal lands above adult hearing.
    const native = toFloat32(waveform);
    const baseband = new Float32Array(native);
    const shifted = this.shifter.shiftUp(baseband);
    await playSamples(shifted);
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// ggwave.encode returns an Int8Array view over a WASM heap buffer; reinterpret
// as Float32 samples.
function toFloat32(wave: ArrayLike<number> & ArrayBufferView): Float32Array {
  return new Float32Array(wave.buffer, wave.byteOffset, wave.byteLength / 4);
}
