import { loadGgwave } from '../ggwave/core.js';
import { openMic, type MicStream } from '../ggwave/audioInput.js';
import { SsbShift } from '../ggwave/shift.js';
import { isValidToken } from './protocol.js';

export type TokenCallback = (token: string, at: number) => void;

// The broadcaster shifts ggwave's 15–17 kHz output up by CARRIER_SHIFT_HZ
// (default +2.5 kHz → 17.5–19.5 kHz) so the over-the-air signal is
// inaudible to humans. The listener undoes the shift before decoding so
// ggwave still sees its native band. Phase must be continuous across mic
// chunks, hence the per-listener-lifetime SsbShift instance.

export class SoundListener {
  private mic: MicStream | null = null;
  private onToken: TokenCallback | null = null;
  private shifter = new SsbShift();

  isRunning(): boolean {
    return this.mic !== null;
  }

  // Must match the broadcaster's shiftHz so decode sees ggwave's native band.
  // Resets the shifter; safe to call before start() or between sessions.
  setShiftHz(hz: number): void {
    this.shifter.setShiftHz(hz);
  }

  getShiftHz(): number {
    return this.shifter.getShiftHz();
  }

  async start(onToken: TokenCallback): Promise<void> {
    if (this.mic) return;
    this.onToken = onToken;
    const gg = await loadGgwave();
    this.shifter.reset();
    this.mic = await openMic((chunk) => {
      const baseband = this.shifter.shiftDown(chunk);
      // ggwave.decode expects an Int8Array view of the Float32 PCM bytes.
      const bytes = new Int8Array(baseband.buffer, baseband.byteOffset, baseband.byteLength);
      const raw = gg.module.decode(gg.instance, bytes);
      // ggwave returns an empty typed_memory_view (not null) when no signal.
      if (!raw || raw.length === 0) return;
      // Copy out of WASM heap before any other WASM call touches the buffer.
      const result = new Uint8Array(raw);
      const text = bytesToString(result);
      if (isValidToken(text)) {
        this.onToken?.(text, Date.now());
      }
    });
  }

  stop(): void {
    this.mic?.stop();
    this.mic = null;
    this.onToken = null;
  }
}

function bytesToString(buf: Uint8Array): string {
  // Strip null terminators that ggwave pads decoded payloads with.
  return new TextDecoder('utf-8').decode(buf).replace(/\0/g, '');
}
