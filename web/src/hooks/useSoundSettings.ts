import { useCallback, useState } from 'react';
import {
  defaultSoundSettings,
  SPEAKER_PRESETS,
  type SoundSettings,
} from '../lib/sound/protocol.js';

const STORAGE_KEY = 'sa_sound_settings';

function load(): SoundSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SoundSettings>;
      if (
        typeof parsed.volume === 'number' &&
        typeof parsed.shiftHz === 'number' &&
        typeof parsed.presetId === 'string'
      ) {
        return parsed as SoundSettings;
      }
    }
  } catch { /* ignore parse errors */ }
  return defaultSoundSettings();
}

function save(s: SoundSettings): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

export interface SoundSettingsHandle extends SoundSettings {
  presets: typeof SPEAKER_PRESETS;
  applyPreset(id: string): void;
  setVolume(v: number): void;
  setShiftHz(hz: number): void;
  carrierRange: string;
}

export function useSoundSettings(): SoundSettingsHandle {
  const [settings, setSettings] = useState<SoundSettings>(load);

  const update = useCallback((next: SoundSettings) => {
    setSettings(next);
    save(next);
  }, []);

  const applyPreset = useCallback((id: string) => {
    const preset = SPEAKER_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    update({ volume: preset.volume, shiftHz: preset.shiftHz, presetId: id });
  }, [update]);

  const setVolume = useCallback((v: number) => {
    update({ ...settings, volume: Math.max(1, Math.min(50, Math.round(v))), presetId: 'custom' });
  }, [settings, update]);

  const setShiftHz = useCallback((hz: number) => {
    update({ ...settings, shiftHz: hz, presetId: 'custom' });
  }, [settings, update]);

  const carrierRange = (() => {
    const preset = SPEAKER_PRESETS.find((p) => p.id === settings.presetId);
    if (preset) return preset.carrierRange;
    const lo = ((15 + settings.shiftHz / 1000)).toFixed(1);
    const hi = ((17 + settings.shiftHz / 1000)).toFixed(1);
    return `${lo}–${hi} kHz`;
  })();

  return {
    ...settings,
    presets: SPEAKER_PRESETS,
    applyPreset,
    setVolume,
    setShiftHz,
    carrierRange,
  };
}
