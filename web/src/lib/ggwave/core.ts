// Single WASM instance shared by broadcaster + listener. Constructing ggwave is
// expensive — keep one per tab.

import { SAMPLE_RATE } from '../sound/protocol.js';
// ggwave ships as CommonJS; Vite's optimizer converts it to ESM but wraps the
// export, so we normalise the factory reference at import time.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
import ggwave_module from 'ggwave';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ggwave_factory: (opts?: unknown) => Promise<any> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (ggwave_module as any).default ?? ggwave_module;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GgwaveModule = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type GgwaveInstance = any;

export interface Ggwave {
  module: GgwaveModule;
  instance: GgwaveInstance;
  protocols: {
    ULTRASOUND_FAST: number;
  };
}

let loadPromise: Promise<Ggwave> | null = null;

export function loadGgwave(): Promise<Ggwave> {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const mod: GgwaveModule = await ggwave_factory();
    const params = mod.getDefaultParameters();
    params.sampleRateInp = SAMPLE_RATE;
    params.sampleRateOut = SAMPLE_RATE;
    const instance: GgwaveInstance = mod.init(params);
    return {
      module: mod,
      instance,
      protocols: {
        ULTRASOUND_FAST: mod.ProtocolId.GGWAVE_PROTOCOL_ULTRASOUND_FAST as number,
      },
    };
  })();
  return loadPromise;
}

export function _resetGgwaveForTesting() {
  loadPromise = null;
}
