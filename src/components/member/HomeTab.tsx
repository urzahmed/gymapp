"use client";
import { GOALS, daysLeft, streak, today } from "@/lib/api";
import type { Attendance, DietPlan, Me } from "@/lib/supabase/types";
import { Spinner } from "@/components/ui";
import {
  CheckCircleIcon,
  ChevronRightIcon,
  DumbbellIcon,
  FlameIcon,
  QrCodeIcon,
  UserIcon,
  UtensilsIcon,
} from "@/components/Icons";

export type MemberTab = "home" | "attendance" | "diet" | "profile";

interface HomeTabProps {
  me: Me | null;
  meError: string | null;
  attendance: Attendance[] | null;
  plans: DietPlan[] | null;
  onTab: (tab: MemberTab) => void;
}

export default function HomeTab({ me, meError, attendance, plans, onTab }: HomeTabProps) {
  const dates = (attendance ?? []).map((a) => a.check_in_date);
  const checked = dates.includes(today());
  const streakCount = streak(dates);
  const m = me?.membership ?? null;
  const profile = me?.profile;
  const firstName = profile?.full_name.split(" ")[0] ?? "Member";
  const memberCode = profile?.member_code ? `#${profile.member_code.replace(/^#/, "")}` : "#NG-2048";

  const goalId = profile?.goal ?? "muscle_gain";
  const goalLabel = GOALS.find((g) => g.id === goalId)?.label ?? "Lean Muscle";
  const activePlan = plans?.find((p) => p.goal === goalId);
  const calorieTarget = activePlan?.daily_calories ?? 2450;

  const left = m ? Math.max(0, daysLeft(m.end_date)) : null;
  const statusPill = !m
    ? { cls: "border-zinc-700/60 bg-zinc-800/60 text-zinc-400", dot: "bg-zinc-400", text: "No Active Plan" }
    : daysLeft(m.end_date) < 0
      ? { cls: "border-crimson/40 bg-crimson/10 text-crimson", dot: "bg-crimson", text: "Expired" }
      : daysLeft(m.end_date) <= 7
        ? { cls: "border-amber/40 bg-amber/10 text-amber", dot: "bg-amber", text: `Expiring • ${left} days left` }
        : { cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-400", dot: "bg-emerald-400", text: `Active • ${left} days left` };

  return (
    <div className="space-y-4">
      <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-white">
        Hey, {firstName} 👋
      </h1>

      {!me ? (
        <Spinner error={meError} />
      ) : (
        <section className="rounded-2xl border border-[#222731] bg-[#13161C] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className={`num inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${statusPill.cls}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${statusPill.dot}`} />
              {statusPill.text}
            </span>
            <span className="num text-xs font-medium text-zinc-400">{memberCode}</span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-400">
                <FlameIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Current Streak</p>
                <p className="num font-display text-lg font-bold text-white">{streakCount} Days</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                  checked
                    ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-400"
                    : "border-[#2A303C] bg-[#1A1E26] text-zinc-400"
                }`}
              >
                <CheckCircleIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-zinc-400">Today</p>
                <p className="font-display text-base font-bold text-white">
                  {checked ? "Checked In" : "Not Checked In"}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="space-y-2.5">
        <p className="px-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
          Quick Actions
        </p>

        <button
          type="button"
          onClick={() => onTab("attendance")}
          className="flex w-full items-center gap-3.5 rounded-2xl border border-[#222731] bg-[#13161C] p-4 text-left transition-colors hover:bg-hover"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-lime text-ink">
            <QrCodeIcon className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold text-white">Mark Attendance</p>
            <p className="truncate text-xs text-zinc-400">One-tap gym check-in &amp; streak log</p>
          </div>
          <ChevronRightIcon className="h-5 w-5 shrink-0 text-zinc-500" />
        </button>

        <button
          type="button"
          onClick={() => onTab("diet")}
          className="flex w-full items-center gap-3.5 rounded-2xl border border-emerald-700/50 bg-[#101C18] p-4 text-left transition-colors hover:bg-[#14241E]"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-700/40 bg-emerald-950/70 text-emerald-400">
            <UtensilsIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold text-emerald-400">Get Your Diet</p>
            <p className="truncate text-xs text-zinc-400">
              {goalLabel} • {calorieTarget} kcal target
            </p>
          </div>
          <ChevronRightIcon className="h-5 w-5 shrink-0 text-emerald-400" />
        </button>

        <button
          type="button"
          onClick={() => onTab("profile")}
          className="flex w-full items-center gap-3.5 rounded-2xl border border-[#222731] bg-[#13161C] p-4 text-left transition-colors hover:bg-hover"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#2A303C] bg-[#1A1E26] text-zinc-300">
            <UserIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold text-white">Profile &amp; Membership</p>
            <p className="truncate text-xs text-zinc-400">
              {m ? m.plan_name : "No active plan"} • Body stats &amp; ID
            </p>
          </div>
          <ChevronRightIcon className="h-5 w-5 shrink-0 text-zinc-500" />
        </button>
      </section>

      <section className="rounded-2xl border border-[#222731] bg-[#13161C] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-lime">
            <DumbbellIcon className="h-3.5 w-3.5" />
            Today&apos;s Focus
          </span>
          <span className="num text-xs text-zinc-400">45–60 mins</span>
        </div>
        <p className="mt-2 font-display text-base font-bold text-white">
          Push Day — Chest, Shoulders &amp; Triceps
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          Incline DB Press • Overhead Press • Lateral Raises • Rope Pushdowns
        </p>
      </section>
    </div>
  );
}
