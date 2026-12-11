"use client";
import { useState } from "react";
import { addDays, checkIn, fmt, streak, today } from "@/lib/api";
import type { Attendance } from "@/lib/supabase/types";
import AttendanceCalendar from "@/components/member/AttendanceCalendar";
import { Spinner } from "@/components/ui";
import { CheckCircleIcon, ClockIcon, FlameIcon, MapPinIcon, QrCodeIcon } from "@/components/Icons";

const DESK_CODE = "NATIONAL-GYM-DESK-1";

function formatCheckInDay(dateStr: string): string {
  const todayStr = today();
  const yestStr = fmt(addDays(new Date(), -1));
  const d = new Date(dateStr + "T00:00:00");
  const dayMonth = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  if (dateStr === todayStr) return `Today, ${dayMonth}`;
  if (dateStr === yestStr) return `Yesterday, ${dayMonth}`;
  const wk = d.toLocaleDateString("en-IN", { weekday: "short" });
  return `${wk}, ${dayMonth}`;
}

interface AttendanceTabProps {
  attendance: Attendance[] | null;
  attError: string | null;
  desk: string | null;
  onReload: () => void;
}

export default function AttendanceTab({ attendance, attError, desk, onReload }: AttendanceTabProps) {
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const list = attendance ?? [];
  const dates = list.map((a) => a.check_in_date);
  const todays = list.find((a) => a.check_in_date === today());
  const streakCount = streak(dates);
  const badDesk = desk !== null && desk !== DESK_CODE;

  async function go() {
    setBusy(true);
    setMsg(null);
    try {
      await checkIn(desk === DESK_CODE ? "qr_scan" : "manual_tap");
      onReload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Check-in failed");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Attendance</h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            Tap below when you arrive at National Gym Gomia
          </p>
        </div>
        <span className="num inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-400">
          <FlameIcon className="h-3.5 w-3.5" />
          {streakCount}d Streak
        </span>
      </div>

      <section className="flex flex-col items-center rounded-2xl border border-[#222731] bg-[#13161C] px-4 py-6 text-center">
        {badDesk ? (
          <p className="text-xs font-medium text-crimson">
            This QR code isn&apos;t from our front desk. Scan the code at the gym entrance.
          </p>
        ) : (
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            <MapPinIcon className="h-3.5 w-3.5" />
            Location Verified • Gomia Branch
          </p>
        )}

        <button
          onClick={go}
          disabled={!!todays || busy || badDesk}
          className={`my-6 flex h-44 w-44 flex-col items-center justify-center rounded-full transition-transform active:scale-[0.97] disabled:cursor-default ${
            todays
              ? "border-2 border-lime bg-lime/10 text-lime"
              : "bg-lime text-ink shadow-[0_0_40px_rgba(198,241,53,0.28)] hover:bg-lime/95 disabled:opacity-40"
          }`}
        >
          {todays ? (
            <>
              <CheckCircleIcon className="h-9 w-9" />
              <span className="mt-2 font-display text-sm font-extrabold uppercase tracking-wide">
                Checked In ✓
              </span>
              <span className="num mt-0.5 text-xs text-lime/80">
                {new Date(todays.checked_in_at).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })}
              </span>
            </>
          ) : (
            <>
              <QrCodeIcon className="h-9 w-9" />
              <span className="mt-2.5 font-display text-sm font-extrabold uppercase tracking-wide">
                {busy ? "Checking In…" : "TAP TO CHECK-IN"}
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-ink/75">Instant Log</span>
            </>
          )}
        </button>

        {msg && <p className="mb-2 text-xs text-crimson">{msg}</p>}

        <p className="text-xs text-zinc-400">
          Auto-syncs with Manager Dashboard upon check-in.
        </p>
      </section>

      {!attendance ? <Spinner error={attError} /> : <AttendanceCalendar dates={dates} />}

      <section className="space-y-2.5">
        <p className="px-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
          Recent Check-Ins
        </p>

        {list.length === 0 ? (
          <div className="rounded-2xl border border-[#222731] bg-[#13161C] p-4 text-center text-xs text-zinc-500">
            No check-ins yet. Tap the button above on your next visit.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {list.slice(0, 30).map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#222731] bg-[#13161C] px-4 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-lime/25 bg-lime/10 text-lime">
                    <ClockIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      {formatCheckInDay(a.check_in_date)}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {a.method === "qr_scan"
                        ? "QR Desk Scan"
                        : a.method === "manager_override"
                          ? "Manager Desk"
                          : "Strength Floor"}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="num text-sm font-bold text-white">
                    {new Date(a.checked_in_at).toLocaleTimeString("en-US", {
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </p>
                  <p className="num text-xs font-medium text-emerald-400">Verified</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
