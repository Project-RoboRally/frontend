import { useState, useEffect } from 'react';

/**
 * Displays the remaining time for a server-supplied game deadline.
 *
 * @author Caroline, Matthias
 */

export function Countdown({ endsAt }: { endsAt: number | null }) {
  return endsAt === null ? null : <RunningCountdown key={endsAt} endsAt={endsAt} />;
}

export function useDecisionOpen(startsAt: number | null) {
  const [openedAt, setOpenedAt] = useState<number | null>(null);

  useEffect(() => {
    if (startsAt === null) return;
    const timer = setTimeout(() => setOpenedAt(startsAt), Math.max(0, startsAt - Date.now()));
    return () => clearTimeout(timer);
  }, [startsAt]);

  return startsAt === null || openedAt === startsAt;
}

function secondsLeft(endsAt: number) {
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

function RunningCountdown({ endsAt }: { endsAt: number }) {
  const [timeLeft, setTimeLeft] = useState(() => secondsLeft(endsAt));

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = secondsLeft(endsAt);
      setTimeLeft(remaining);
      if (remaining === 0) {
        clearInterval(interval);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [endsAt]);

  return (
    <div className="flex items-center gap-1.5 text-xs font-bold text-bone">
      <span className="uppercase tracking-wider text-bone">Time left:</span>
      <span className="rounded bg-charcoal px-2 py-0.5 text-bone">{timeLeft}s</span>
    </div>
  );
}
