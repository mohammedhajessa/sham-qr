// Single-sideband (SSB) heterodyne frequency shifter.
//
// ggwave's ULTRASOUND_FAST carrier sits at ~15–17 kHz, which most listeners
// under ~30 can hear. ggwave 0.4.0's WASM build does not expose any API to
// relocate the carrier, so we shift the spectrum *outside* ggwave: encoder
// shifts up by CARRIER_SHIFT_HZ before playback, listener shifts down by
// the same amount after capture. The receiver's ggwave WASM still operates
// on its native band.
//
// Plain cos modulation x(t)·cos(2π·fc·t) creates an upper sideband (good)
// and a lower-sideband mirror at f_signal − fc (audible, bad). We suppress
// the lower sideband by combining x with its Hilbert transform xH:
//
//   shiftUp:   y[n] =  x[n]·cos(φ) − xH[n]·sin(φ)
//   shiftDown: y[n] =  x[n]·cos(φ) + xH[n]·sin(φ)
//
// where φ = 2π·shiftHz·n/sampleRate.
//
// Hilbert is approximated by a 65-tap FIR with kernel h[n] = 2/(π·(n−M))
// for odd n−M, 0 for even, windowed with Hamming. Group delay = 32 samples
// (~0.7 ms at 48 kHz) — imperceptible.

import { CARRIER_SHIFT_HZ, SAMPLE_RATE } from '../sound/protocol.js';

const HILBERT_NUM_TAPS = 65;
const HILBERT_GROUP_DELAY = (HILBERT_NUM_TAPS - 1) >> 1; // = 32

const HILBERT_TAPS: Float32Array = (() => {
  const taps = new Float32Array(HILBERT_NUM_TAPS);
  const M = HILBERT_GROUP_DELAY;
  for (let i = 0; i < HILBERT_NUM_TAPS; i++) {
    const k = i - M;
    let h = 0;
    if (k !== 0 && (k & 1) === 1) {
      h = 2 / (Math.PI * k);
    }
    // Hamming window
    const w = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (HILBERT_NUM_TAPS - 1));
    taps[i] = h * w;
  }
  return taps;
})();

export class SsbShift {
  private shiftHz: number;
  private readonly sampleRate: number;
  // Phase state in samples (modulo sampleRate to avoid float precision loss
  // over long sessions). Used to compute φ = 2π·shiftHz·phaseSamples/SR.
  private phaseSamples = 0;
  // Tail of the previous chunk for overlap-save FIR continuity. Length
  // equals HILBERT_NUM_TAPS - 1 so we always have enough history to filter
  // the next chunk's first sample.
  private tail: Float32Array;
  // Real-branch delay line so x[n − GROUP_DELAY] is aligned with xH[n].
  private realDelay: Float32Array;

  constructor(shiftHz: number = CARRIER_SHIFT_HZ, sampleRate: number = SAMPLE_RATE) {
    this.shiftHz = shiftHz;
    this.sampleRate = sampleRate;
    this.tail = new Float32Array(HILBERT_NUM_TAPS - 1);
    this.realDelay = new Float32Array(HILBERT_GROUP_DELAY);
  }

  // Change the shift frequency. Resets filter/phase state so the next call
  // starts cleanly — never call this mid-emission (between encodeOnce calls).
  setShiftHz(hz: number): void {
    this.shiftHz = hz;
    this.reset();
  }

  getShiftHz(): number {
    return this.shiftHz;
  }

  reset(): void {
    this.phaseSamples = 0;
    this.tail.fill(0);
    this.realDelay.fill(0);
  }

  shiftUp(samples: Float32Array): Float32Array {
    return this.shift(samples, +1);
  }

  shiftDown(samples: Float32Array): Float32Array {
    return this.shift(samples, -1);
  }

  private shift(samples: Float32Array, sign: 1 | -1): Float32Array {
    const N = samples.length;
    const out = new Float32Array(N);
    const xH = applyHilbertStreaming(samples, this.tail);
    const xDelayed = applyDelayStreaming(samples, this.realDelay);

    const w = (2 * Math.PI * this.shiftHz) / this.sampleRate;
    const SR = this.sampleRate;

    for (let n = 0; n < N; n++) {
      // φ = 2π·fc·t with t = (phaseSamples + n)/SR. Reduce phaseSamples + n
      // mod SR before scaling so we keep float precision indefinitely.
      const tn = (this.phaseSamples + n) % SR;
      const cosPhi = Math.cos(w * tn);
      const sinPhi = Math.sin(w * tn);
      // sign = +1 → up-shift (subtract), sign = −1 → down-shift (add)
      out[n] = xDelayed[n]! * cosPhi - sign * xH[n]! * sinPhi;
    }

    this.phaseSamples = (this.phaseSamples + N) % SR;
    return out;
  }
}

// Streaming FIR Hilbert convolution. `tail` holds the last NUM_TAPS-1
// samples from the previous call; it is mutated in place so the next call
// can pick up where this one left off (overlap-save).
function applyHilbertStreaming(samples: Float32Array, tail: Float32Array): Float32Array {
  const N = samples.length;
  const T = HILBERT_NUM_TAPS;
  const out = new Float32Array(N);

  // Build a virtual buffer = [tail | samples] of length (T-1) + N.
  // For each output index n, sum k=0..T-1 of TAPS[k] * input[n + (T-1) - k].
  for (let n = 0; n < N; n++) {
    let acc = 0;
    for (let k = 0; k < T; k++) {
      const idx = n + (T - 1) - k;
      const sample = idx < T - 1 ? tail[idx]! : samples[idx - (T - 1)]!;
      acc += HILBERT_TAPS[k]! * sample;
    }
    out[n] = acc;
  }

  // Update tail with the last T-1 samples of `samples` for the next call.
  if (N >= T - 1) {
    tail.set(samples.subarray(N - (T - 1)));
  } else {
    // Short chunk — slide existing tail left, append `samples` at the end.
    tail.copyWithin(0, N);
    tail.set(samples, T - 1 - N);
  }
  return out;
}

// Streaming pure-delay line of length HILBERT_GROUP_DELAY.
function applyDelayStreaming(samples: Float32Array, delay: Float32Array): Float32Array {
  const N = samples.length;
  const D = delay.length;
  const out = new Float32Array(N);
  for (let n = 0; n < N; n++) {
    if (n < D) {
      out[n] = delay[n]!;
    } else {
      out[n] = samples[n - D]!;
    }
  }
  // Update delay: contains the last D samples of `samples` (or shifted
  // residue if the chunk was shorter than D).
  if (N >= D) {
    delay.set(samples.subarray(N - D));
  } else {
    delay.copyWithin(0, N);
    delay.set(samples, D - N);
  }
  return out;
}

// Exposed for tests.
export const _internal = {
  HILBERT_TAPS,
  HILBERT_NUM_TAPS,
  HILBERT_GROUP_DELAY,
};
