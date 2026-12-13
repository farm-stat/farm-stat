"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

const INTERVALS = [
  { value: 5, label: "5 giây" },
  { value: 10, label: "10 giây" },
  { value: 30, label: "30 giây" },
  { value: 0, label: "Tắt" },
] as const;

const STORAGE_KEY = "farm-monitor:refresh-interval";
const DEFAULT_INTERVAL = 5;

export function AutoRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [interval, setIntervalSec] = useState<number>(DEFAULT_INTERVAL);
  const [secondsLeft, setSecondsLeft] = useState<number>(DEFAULT_INTERVAL);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  // Restore the user's choice.
  useEffect(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    if (INTERVALS.some((i) => i.value === saved)) {
      setIntervalSec(saved);
      setSecondsLeft(saved || 0);
    }
  }, []);

  function changeInterval(value: number) {
    setIntervalSec(value);
    setSecondsLeft(value);
    localStorage.setItem(STORAGE_KEY, String(value));
  }

  // Countdown + refresh tick. Pauses while the tab is hidden or a refresh is in flight.
  useEffect(() => {
    if (!interval) return;

    const tick = window.setInterval(() => {
      if (document.hidden || pendingRef.current) return;
      setSecondsLeft((s) => {
        if (s > 1) return s - 1;
        startTransition(() => router.refresh());
        return interval;
      });
    }, 1000);

    return () => window.clearInterval(tick);
  }, [interval, router]);

  // Refresh immediately when the user comes back to the tab.
  useEffect(() => {
    function onVisible() {
      if (!document.hidden && interval) {
        setSecondsLeft(interval);
        startTransition(() => router.refresh());
      }
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [interval, router]);

  return (
    <div className="flex items-center gap-2 text-sm text-slate-600">
      <span
        className={`h-2 w-2 rounded-full ${interval ? "bg-emerald-500" : "bg-slate-300"} ${
          pending ? "animate-ping" : ""
        }`}
        aria-hidden
      />
      <span className="hidden tabular-nums sm:inline">
        {interval
          ? pending
            ? "Đang tải..."
            : `Làm mới sau ${secondsLeft}s`
          : "Tự làm mới đã tắt"}
      </span>
      <select
        aria-label="Chu kỳ tự làm mới"
        value={interval}
        onChange={(e) => changeInterval(Number(e.target.value))}
        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm shadow-sm outline-none focus:border-emerald-500"
      >
        {INTERVALS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
