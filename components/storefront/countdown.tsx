"use client";

import { useEffect, useState } from "react";

export function Countdown({ endsAt }: { endsAt: string }) {
  // null until mounted so server and client markup match.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  const left = now === null ? 0 : Math.max(0, new Date(endsAt).getTime() - now);
  const parts = [
    ["Days", Math.floor(left / 86_400_000)],
    ["Hrs", Math.floor(left / 3_600_000) % 24],
    ["Min", Math.floor(left / 60_000) % 60],
    ["Sec", Math.floor(left / 1000) % 60],
  ] as const;

  return (
    <div className="flex gap-1.5 sm:gap-2" role="timer" aria-label="Time left in this sale">
      {parts.map(([label, value]) => (
        <div key={label} className="min-w-13 rounded-xl bg-white/10 px-2 py-1.5 text-center sm:min-w-16">
          <p className="text-lg font-extrabold text-brand tabular-nums sm:text-2xl">{now === null ? "--" : String(value).padStart(2, "0")}</p>
          <p className="text-[10px] font-semibold text-white/60">{label}</p>
        </div>
      ))}
    </div>
  );
}
