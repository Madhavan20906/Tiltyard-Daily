import { useEffect, useRef } from 'react';
import { connectRealtime, disconnectRealtime } from '@devvit/web/client';
import type { RealtimeMsg } from '../../shared/api.ts';

export function useRealtime(channel: string, onMessage: (msg: RealtimeMsg) => void) {
  const delay = useRef(1000);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    delay.current = 1000;

    function connect() {
      try {
        connectRealtime({
          channel,
          onConnect: () => { delay.current = 1000; },
          onDisconnect: () => {
            if (!active.current) return;
            timer.current = setTimeout(() => {
              if (active.current) connect();
            }, delay.current);
            delay.current = Math.min(delay.current * 2, 30000);
          },
          onMessage: (msg: unknown) => {
            try { onMessage(msg as RealtimeMsg); } catch { /* ignore */ }
          },
        });
      } catch { /* realtime not available */ }
    }

    connect();
    return () => {
      active.current = false;
      if (timer.current) clearTimeout(timer.current);
      try { disconnectRealtime(channel); } catch { /* ignore */ }
    };
  }, [channel]); // onMessage intentionally omitted — use stable ref if needed
}
