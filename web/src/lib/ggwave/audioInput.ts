import { getAudioContext, resumeAudio } from './audioOutput.js';

export interface MicStream {
  stop(): void;
}

// Opens the mic and calls onChunk(Float32Array) for each buffer (~4096 samples).
// Caller is responsible for stop().
export async function openMic(onChunk: (samples: Float32Array) => void): Promise<MicStream> {
  // AudioContext must be running before ScriptProcessor fires onaudioprocess.
  // This is a no-op if the context was already resumed by the broadcaster.
  await resumeAudio();

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
      // sampleRate constraint removed: not universally supported (Firefox/Safari
      // may reject it). The AudioContext resamples the mic track automatically.
    },
    video: false,
  });

  const ctx = getAudioContext();
  const source = ctx.createMediaStreamSource(stream);
  // ScriptProcessor is deprecated but is the simplest way to get raw Float32
  // chunks without shipping an AudioWorklet module. Fine for a demo page.
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  proc.onaudioprocess = (e) => {
    const input = e.inputBuffer.getChannelData(0);
    onChunk(new Float32Array(input));
  };
  // Route through a silent gain so the ScriptProcessor gets processed without
  // playing the raw mic audio back through speakers (avoids feedback loop).
  const silentGain = ctx.createGain();
  silentGain.gain.value = 0;
  source.connect(proc);
  proc.connect(silentGain);
  silentGain.connect(ctx.destination);

  return {
    stop() {
      proc.disconnect();
      source.disconnect();
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
