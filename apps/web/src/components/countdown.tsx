"use client";

import { useEffect, useState } from "react";

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export type CountdownProps = {
  /** The start of the ceremony, or null until there's a date. In milliseconds, like `now`. */
  startsAt: number | null;
  /** The time on the server, so the first thing drawn is the same in the browser. */
  now: number;
};

/** The days until the ceremony, with a clock ticking underneath. Sized for the signpost. */
export function Countdown({ startsAt, now: serverNow }: CountdownProps) {
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, SECOND);
    return () => clearInterval(timer);
  }, []);

  if (startsAt === null) return <Words>Date to follow</Words>;
  const left = startsAt - now;
  if (left <= 0) return <Words>Just married!</Words>;

  const days = Math.floor(left / DAY);
  const clock = [(left % DAY) / HOUR, (left % HOUR) / MINUTE, (left % MINUTE) / SECOND]
    .map((part) => String(Math.floor(part)).padStart(2, "0"))
    .join(":");
  return (
    <div role="timer" className="grid justify-items-center gap-[2cqw] lining-nums tabular-nums">
      <Words>{days === 0 ? "Today!" : days === 1 ? "1 day" : `${days} days`}</Words>
      <span className="text-[10.5cqw] font-semibold tracking-[0.08em]">{clock}</span>
    </div>
  );
}

function Words({ children }: { children: React.ReactNode }) {
  return <span className="whitespace-nowrap text-[15cqw] font-bold">{children}</span>;
}
