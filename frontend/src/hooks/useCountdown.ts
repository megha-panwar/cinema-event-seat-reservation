import { useEffect, useRef, useState } from 'react';

const DEFAULT_TTL_SECONDS = 600;

export function useCountdown(
  expiresAtIso: string | null,
  ttlSeconds = DEFAULT_TTL_SECONDS,
  onExpire?: () => void
) {
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const expiredNotifiedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!expiresAtIso) {
      setSecondsLeft(0);
      expiredNotifiedRef.current = null;
      return;
    }

    const update = () => {
      const targetMs = new Date(expiresAtIso).getTime();
      const diff = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
      setSecondsLeft(diff);

      if (diff === 0 && expiredNotifiedRef.current !== expiresAtIso) {
        expiredNotifiedRef.current = expiresAtIso;
        onExpire?.();
      }
    };

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [expiresAtIso, onExpire]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const denominator = ttlSeconds > 0 ? ttlSeconds : DEFAULT_TTL_SECONDS;
  const progressPct = Math.max(0, Math.min(100, (secondsLeft / denominator) * 100));

  return {
    secondsLeft,
    formatted: `${mm}:${ss}`,
    progressPct,
  };
}
