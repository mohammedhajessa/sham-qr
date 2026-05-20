import { useEffect, useRef, useState } from 'react';
import { SoundListener } from '../lib/sound/listener.js';

export interface DecodedToken {
  token: string;
  at: number;
}

export interface ListenerHandle {
  running: boolean;
  last: DecodedToken | null;
  history: DecodedToken[];
  start(): Promise<void>;
  stop(): void;
}

export function useListener(): ListenerHandle {
  const ref = useRef<SoundListener | null>(null);
  if (!ref.current) ref.current = new SoundListener();

  const [running, setRunning] = useState(false);
  const [last, setLast] = useState<DecodedToken | null>(null);
  const [history, setHistory] = useState<DecodedToken[]>([]);

  useEffect(() => {
    return () => ref.current?.stop();
  }, []);

  return {
    running,
    last,
    history,
    async start() {
      await ref.current!.start((token, at) => {
        const decoded = { token, at };
        setLast(decoded);
        setHistory((h) => [decoded, ...h].slice(0, 20));
      });
      setRunning(ref.current!.isRunning());
    },
    stop() {
      ref.current!.stop();
      setRunning(false);
    },
  };
}
