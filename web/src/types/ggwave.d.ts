// Minimal shim for the `ggwave` npm package, which ships without types.
// Only the surface used by src/lib/ggwave is declared here.

declare module 'ggwave' {
  export interface GgwaveParameters {
    sampleRateInp: number;
    sampleRateOut: number;
    [key: string]: unknown;
  }

  export interface GgwaveInstance {
    readonly __brand: 'GgwaveInstance';
  }

  export interface GgwaveProtocolIds {
    GGWAVE_PROTOCOL_AUDIBLE_NORMAL: number;
    GGWAVE_PROTOCOL_AUDIBLE_FAST: number;
    GGWAVE_PROTOCOL_AUDIBLE_FASTEST: number;
    GGWAVE_PROTOCOL_ULTRASOUND_NORMAL: number;
    GGWAVE_PROTOCOL_ULTRASOUND_FAST: number;
    GGWAVE_PROTOCOL_ULTRASOUND_FASTEST: number;
  }

  export interface GgwaveModule {
    getDefaultParameters(): GgwaveParameters;
    init(params: GgwaveParameters): GgwaveInstance;
    encode(
      instance: GgwaveInstance,
      payload: string,
      protocolId: number,
      volumePercent: number,
    ): Int8Array;
    decode(instance: GgwaveInstance, samples: Int8Array): Uint8Array | null;
    ProtocolId: GgwaveProtocolIds;
  }

  export default function ggwave_factory(): Promise<GgwaveModule>;
}
