"use client";
import { useState } from "react";
import { GOALS, saveDietLog, setGoal } from "@/lib/api";
import type { DietPlan, Goal, Me } from "@/lib/supabase/types";
import { Spinner } from "@/components/ui";
import { CheckIcon, SparklesIcon } from "@/components/Icons";

interface DietTabProps {
  me: Me | null;
  meError: string | null;
  plans: DietPlan[] | null;
  plansError: string | null;
  dietLog: string[] | null;
  onReloadMe: () => void;
  onReloadLog: () => void;
}

export default function DietTab({
  me,
  meError,
  plans,
  plansError,
  dietLog,
  onReloadMe,
  onReloadLog,
}: DietTabProps) {
  const [goalOverride, setGoalOverride] = useState<Goal | null>(null);
  const [done, setDone] = useState<string[] | null>(null);

  const goal = goalOverride ?? me?.profile.goal ?? "muscle_gain";
  const plan = plans?.find((p) => p.goal === goal);
  const ticked = done ?? dietLog ?? [];

  if (!plan) return <Spinner error={plansError ?? meError} />;

  const meals = plan.meals.filter((m) => ticked.includes(m.id));
  const consumedCalories = meals.reduce((a, m) => a + m.calories, 0);
  const pct = Math.min(100, Math.round((consumedCalories / Math.max(1, plan.daily_calories)) * 100));

  async function toggle(id: string) {
    const next = ticked.includes(id) ? ticked.filter((x) => x !== id) : [...ticked, id];
    setDone(next);
    await saveDietLog(next).then(onReloadLog).catch(onReloadLog);
  }

  async function pick(g: Goal) {
    setGoalOverride(g);
    setDone([]);
    await setGoal(g).then(onReloadMe).catch(() => undefined);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Your Diet Plan</h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            Select your fitness goal &amp; track daily meals
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-3 py-1 text-xs font-medium text-lime">
          <SparklesIcon className="h-3.5 w-3.5" />
          Coach Curated
        </span>
      </div>

      <div className="grid grid-cols-3 rounded-2xl border border-[#222731] bg-[#13161C] p-1.5">
        {GOALS.map((g) => (
          <button
            key={g.id}
            onClick={() => pick(g.id)}
            className={`rounded-xl py-2.5 text-xs transition-colors ${
              goal === g.id
                ? "bg-lime font-bold text-ink"
                : "font-semibold text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <section className="space-y-4 rounded-2xl border border-[#222731] bg-[#13161C] p-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Daily Calorie Intake
            </p>
            <p className="mt-1">
              <span className="num font-display text-2xl font-bold text-white">
                {consumedCalories}
              </span>{" "}
              <span className="num text-xs text-zinc-400">/ {plan.daily_calories} kcal</span>
            </p>
          </div>
          <span className="num text-xs font-semibold text-lime">{pct}% Done</span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#1E222A]">
          <div
            className="h-full rounded-full bg-lime transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-[#1E222A] bg-[#0D1015] p-3 text-center">
            <p className="text-[11px] text-zinc-400">Protein</p>
            <p className="num mt-0.5 font-display text-sm font-bold text-emerald-400">
              {plan.protein_g}g
            </p>
          </div>
          <div className="rounded-xl border border-[#1E222A] bg-[#0D1015] p-3 text-center">
            <p className="text-[11px] text-zinc-400">Carbs</p>
            <p className="num mt-0.5 font-display text-sm font-bold text-sky-400">
              {plan.carbs_g}g
            </p>
          </div>
          <div className="rounded-xl border border-[#1E222A] bg-[#0D1015] p-3 text-center">
            <p className="text-[11px] text-zinc-400">Fats</p>
            <p className="num mt-0.5 font-display text-sm font-bold text-amber-400">
              {plan.fats_g}g
            </p>
          </div>
        </div>
      </section>

      <ul className="space-y-3">
        {plan.meals.map((m) => {
          const on = ticked.includes(m.id);
          return (
            <li key={m.id}>
              <button
                onClick={() => toggle(m.id)}
                aria-pressed={on}
                className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                  on
                    ? "border-emerald-800/60 bg-[#0F1B14]"
                    : "border-[#222731] bg-[#13161C] hover:bg-hover"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`num text-xs font-semibold ${
                      on ? "text-emerald-400" : "text-lime"
                    }`}
                  >
                    {m.time}
                  </span>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      on ? "border-lime bg-lime text-ink" : "border-[#343A46]"
                    }`}
                  >
                    {on && <CheckIcon className="h-4 w-4" />}
                  </span>
                </div>

                <p
                  className={`mt-1 font-display text-base font-bold ${
                    on ? "text-zinc-400 line-through" : "text-white"
                  }`}
                >
                  {m.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{m.items}</p>

                <p className="num mt-3 text-xs text-zinc-400">
                  <span className="font-bold text-white">{m.calories} kcal</span>
                  <span className="mx-2 text-zinc-600">•</span>
                  <span>
                    P: {m.protein}g &nbsp; C: {m.carbs}g &nbsp; F: {m.fats}g
                  </span>
                </p>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
