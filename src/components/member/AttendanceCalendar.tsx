"use client";
import { useState } from "react";
import { fmt, today } from "@/lib/api";

export default function AttendanceCalendar({ dates }: { dates: string[] }) {
  const [cursor] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });

  const set = new Set(dates);
  const y = cursor.getFullYear();
  const mo = cursor.getMonth();
  const days = new Date(y, mo + 1, 0).getDate();
  const lead = (new Date(y, mo, 1).getDay() + 6) % 7; // Monday-first
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const todayStr = today();

  return (
    <section className="rounded-2xl border border-[#222731] bg-[#13161C] p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="font-display text-xs font-bold uppercase tracking-[0.08em] text-white">
          {cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase()}
        </p>
        <div className="flex items-center gap-3 text-[11px] text-zinc-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-lime" />
            Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F43F5E]" />
            Missed
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className="pb-1 text-[11px] font-medium text-zinc-500">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d === null) return <span key={i} className="h-9" />;
          const key = fmt(new Date(y, mo, d));
          const isPresent = set.has(key);
          const isToday = key === todayStr;
          const isMissed = !isPresent && key < todayStr;

          const cls = isPresent
            ? "bg-lime font-bold text-ink"
            : isToday
              ? "border-2 border-lime bg-[#1A1E26] font-bold text-white"
              : isMissed
                ? "border border-[#6E263B] bg-[#381A24] font-medium text-[#F4728A]"
                : "bg-[#1A1E26] font-medium text-zinc-500";

          return (
            <span
              key={i}
              className={`num flex h-9 items-center justify-center rounded-lg text-xs ${cls}`}
            >
              {d}
            </span>
          );
        })}
      </div>
    </section>
  );
}
