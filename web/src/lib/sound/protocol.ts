// Mirror of docs/ULTRASONIC_PROTOCOL.md. Any change here is breaking.

export const PROTOCOL_VERSION = 1;
export const SAMPLE_RATE = 48_000;
export const TOKEN_LENGTH = 16;
export const EMIT_INTERVAL_MS = 3_000;

// ggwave protocol id for GGWAVE_PROTOCOL_ULTRASOUND_FAST.
// The enum order is AUDIBLE_NORMAL=0, AUDIBLE_FAST, AUDIBLE_FASTEST,
// ULTRASOUND_NORMAL, ULTRASOUND_FAST=4, ULTRASOUND_FASTEST, DT_NORMAL=6.
// Reference only — runtime reads it from the WASM enum binding directly.
export const GGWAVE_PROTOCOL_ID = 4;

// Default emission settings. Runtime values come from useSoundSettings
// (localStorage); these are only the fallback when nothing is stored.
export const EMIT_VOLUME = 10;
export const CARRIER_SHIFT_HZ = 3_000;

// High-pass guard. Must sit between the suppressed lower sideband
// (ggwave_native_band − shift ≈ 11–14 kHz) and the shifted carrier (>17 kHz).
export const HIGHPASS_CUTOFF_HZ = 17_000;

// ---------------------------------------------------------------------------
// Speaker presets — different speakers need different volume + shift combos.
//
// Why two knobs?
//   volume: controls ggwave encoder amplitude (0–100). Lower = quieter
//           emission, but phone mics need at least ~5 for classroom range.
//   shiftHz: SSB upshift applied after ggwave encode. Moves the 15–17 kHz
//            native carrier to (15+shift)–(17+shift) kHz. Higher values
//            push above adult hearing but also above cheap-speaker bandwidth.
//
// Speaker rule of thumb:
//   - Laptop built-in:  rolls off above ~15 kHz. Use lower shift so signal
//     stays in speaker bandwidth; low volume keeps it inaudible.
//   - External standard (USB/Bluetooth): reproduces to ~18 kHz. Higher shift
//     + moderate volume.
//   - External hi-fi (bookshelf/studio): reproduces to 20 kHz+. Max shift,
//     minimal volume.
// ---------------------------------------------------------------------------
export interface SoundPreset {
  id: string;
  label: string;
  volume: number;    // 1–50
  shiftHz: number;   // Hz upshift; resulting carrier = (15–17 kHz) + shiftHz
  carrierRange: string; // human-readable for display
}

export const SPEAKER_PRESETS: SoundPreset[] = [
  {
    id: 'laptop',
    label: 'Laptop',
    volume: 18,
    shiftHz: 2_000,
    carrierRange: '17–19 kHz',
  },
  {
    id: 'external',
    label: 'External',
    volume: 7,
    shiftHz: 3_000,
    carrierRange: '18–20 kHz',
  },
  {
    id: 'hifi',
    label: 'Hi-fi',
    volume: 3,
    shiftHz: 3_500,
    carrierRange: '18.5–20.5 kHz',
  },
];

export const DEFAULT_PRESET_ID = 'external';

export interface SoundSettings {
  volume: number;
  shiftHz: number;
  presetId: string; // 'laptop' | 'external' | 'hifi' | 'custom'
}

export function defaultSoundSettings(): SoundSettings {
  const preset = SPEAKER_PRESETS.find((p) => p.id === DEFAULT_PRESET_ID)!;
  return { volume: preset.volume, shiftHz: preset.shiftHz, presetId: DEFAULT_PRESET_ID };
}

export function isValidToken(s: string): boolean {
  return s.length === TOKEN_LENGTH && /^[0-9a-f]+$/.test(s);
}
