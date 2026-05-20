import { useEffect, useRef, useState } from 'react';
import { SoundBroadcaster } from '../lib/sound/broadcaster.js';

export interface BroadcasterHandle {
  running: boolean;
  token: string | null;
  start(): Promise<void>;
  stop(): void;
  setToken(token: string): void;
  setVolume(v: number): void;
  setShiftHz(hz: number): void;
  getVolume(): number;
  getShiftHz(): number;
}

export function useBroadcaster(): BroadcasterHandle {
  const ref = useRef<SoundBroadcaster | null>(null);
  if (!ref.current) ref.current = new SoundBroadcaster();

  const [running, setRunning] = useState(false);
  const [token, setTokenState] = useState<string | null>(null);

  useEffect(() => {
    return () => ref.current?.stop();
  }, []);

  return {
    running,
    token,
    async start() {
      await ref.current!.start();
      setRunning(ref.current!.isRunning());
    },
    stop() {
      ref.current!.stop();
      setRunning(false);
    },
    setToken(t: string) {
      ref.current!.setToken(t);
      setTokenState(t);
    },
    setVolume(v: number) {
      ref.current!.setVolume(v);
    },
    setShiftHz(hz: number) {
      ref.current!.setShiftHz(hz);
    },
    getVolume() {
      return ref.current!.getVolume();
    },
    getShiftHz() {
      return ref.current!.getShiftHz();
    },
  };
}
