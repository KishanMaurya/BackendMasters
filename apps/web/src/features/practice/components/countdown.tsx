'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { cn } from '@/lib/utils';
import { clock } from '../quiz';

const LAST_MINUTE = 60;

/** Counts down to a moment, not by ticks, so a sleeping tab doesn't gain time. */
export function Countdown({
  seconds,
  deadline,
  onEnd,
}: {
  /** The full time, shown until the first tick. */
  seconds: number;
  /** As Date.now() would give it. */
  deadline: number;
  onEnd: () => void;
}) {
  const [left, setLeft] = useState(seconds);
  const tick = useEffectEvent(() => {
    const next = (deadline - Date.now()) / 1000;
    setLeft(next);
    if (next <= 0) onEnd();
  });
  useEffect(() => {
    const timer = window.setInterval(() => tick(), 250);
    return () => window.clearInterval(timer);
  }, []);

  const ending = left <= LAST_MINUTE;
  return (
    <p className="font-mono text-sm tabular-nums">
      <span role="timer" className={cn(ending ? 'text-destructive' : 'text-muted-foreground')}>
        {clock(left)} left
      </span>
      {/* Read out once, rather than every second. */}
      <span role="status" className="sr-only">
        {ending ? 'One minute left' : ''}
      </span>
    </p>
  );
}
