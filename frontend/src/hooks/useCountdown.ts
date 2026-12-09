import { useEffect, useState } from 'react';

const DEFAULT_TTL_SECONDS = 600;

export function useCountdown(expiresAtIso: string | null) {
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    if (!expiresAtIso) {
      setSecondsLeft(0);
      return;
    }

    const update = () => {
      const targetMs = new Date(expiresAtIso).getTime();
      const diff = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
      setSecondsLeft(diff);
    };

    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [expiresAtIso]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = Math.max(0, Math.min(100, (secondsLeft / DEFAULT_TTL_SECONDS) * 100));

  return {
    secondsLeft,
    formatted: `${mm}:${ss}`,
    progressPct,
  };
}
