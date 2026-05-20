import { HIGHPASS_CUTOFF_HZ, SAMPLE_RATE } from '../sound/protocol.js';

let ctx: AudioContext | null = null;
let outputNode: AudioNode | null = null;

export function getAudioContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
  }
  return ctx;
}

// Lazily build an output chain: highpass → gain → destination.
// The highpass strips audible harmonics/distortion produced by the speaker
// when reproducing the 15–17 kHz carrier — that's what makes the emission
// sound buzzy/audible to humans even though the carrier itself is
// near-ultrasonic. The gain node lets us tune playback amplitude without
// re-encoding (encoder volume controls modulation depth, not output level).
function getOutputNode(): AudioNode {
  if (outputNode) return outputNode;
  const c = getAudioContext();
  const hp = c.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = HIGHPASS_CUTOFF_HZ;
  hp.Q.value = 0.7;
  const gain = c.createGain();
  gain.gain.value = 1.0;
  hp.connect(gain);
  gain.connect(c.destination);
  outputNode = hp;
  return outputNode;
}

// Browsers require a user gesture before audio can play.
export async function resumeAudio(): Promise<void> {
  const c = getAudioContext();
  if (c.state === 'suspended') await c.resume();
}

export function playSamples(samples: Float32Array): Promise<void> {
  const c = getAudioContext();
  const buf = c.createBuffer(1, samples.length, c.sampleRate);
  buf.getChannelData(0).set(samples);
  const src = c.createBufferSource();
  src.buffer = buf;
  src.connect(getOutputNode());
  return new Promise((resolve) => {
    src.onended = () => resolve();
    src.start();
  });
}
