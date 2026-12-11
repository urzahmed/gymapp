"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { daysLeft, inr, saveBody, signOut } from "@/lib/api";
import { isAdminRole, type Me } from "@/lib/supabase/types";
import { Spinner } from "@/components/ui";
import {
  ArrowUpRightIcon,
  BarChartIcon,
  LogOutIcon,
  PencilIcon,
} from "@/components/Icons";

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "").slice(-10);
  if (digits.length === 10) return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  return phone;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || "NG";
}

interface ProfileTabProps {
  me: Me | null;
  meError: string | null;
  onReloadMe: () => void;
}

export default function ProfileTab({ me, meError, onReloadMe }: ProfileTabProps) {
  const router = useRouter();
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (me) {
      setW(String(me.profile.weight_kg ?? ""));
      setH(String(me.profile.height_cm ?? ""));
    }
  }, [me]);

  if (!me) return <Spinner error={meError} />;

  const { profile, membership: m } = me;
  const bmi = Number(w) > 0 && Number(h) > 0 ? Number(w) / Math.pow(Number(h) / 100, 2) : null;
  const memberCode = profile.member_code ? `#${profile.member_code.replace(/^#/, "")}` : "#NG-2048";
  const since = new Date(profile.created_at).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  const left = m ? Math.max(0, daysLeft(m.end_date)) : 0;
  const validTill = m
    ? new Date(m.end_date + "T00:00:00").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  const planPill = !m
    ? { cls: "border-zinc-700/60 bg-zinc-800/60 text-zinc-400", text: "No Plan" }
    : daysLeft(m.end_date) < 0
      ? { cls: "border-crimson/40 bg-crimson/10 text-crimson", text: "Expired" }
      : m.due_amount > 0
        ? { cls: "border-amber/40 bg-amber/10 text-amber", text: `Due ${inr(m.due_amount)}` }
        : daysLeft(m.end_date) <= 7
          ? { cls: "border-amber/40 bg-amber/10 text-amber", text: `Expiring • ${left}d` }
          : { cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-400", text: "Paid • Active" };

  async function save() {
    await saveBody(Number(w), Number(h));
    onReloadMe();
    setEditing(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold text-white">Profile</h1>
      </div>

      <section className="flex items-center gap-4 rounded-2xl border border-[#222731] bg-[#13161C] p-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-lime to-emerald-400 font-display text-xl font-extrabold text-ink">
          {getInitials(profile.full_name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate font-display text-lg font-bold text-white">
              {profile.full_name}
            </p>
            <span className="num rounded-md bg-lime/15 px-2 py-0.5 text-[11px] font-semibold text-lime">
              {memberCode}
            </span>
          </div>
          <p className="num mt-0.5 text-xs text-zinc-300">{formatPhone(profile.phone)}</p>
          <p className="mt-0.5 text-xs text-zinc-500">Member since {since}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#222731] bg-[#13161C] p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
            Membership Plan
          </p>
          <span className={`num rounded-full border px-2.5 py-0.5 text-xs font-semibold ${planPill.cls}`}>
            {planPill.text}
          </span>
        </div>

        <p className="mt-1.5 font-display text-lg font-bold text-white">
          {m ? m.plan_name : "No Active Plan"}
        </p>

        <div className="my-3.5 border-t border-[#222731]" />

        {m ? (
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400">Valid till: {validTill}</span>
            <span className="num font-semibold text-lime">{left} Days Left</span>
          </div>
        ) : (
          <p className="text-xs text-zinc-400">Ask the front desk to assign a plan.</p>
        )}
      </section>

      <section className="rounded-2xl border border-[#222731] bg-[#13161C] p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
            Body Metrics
          </p>
          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime hover:opacity-80"
          >
            <PencilIcon className="h-3.5 w-3.5" />
            {editing ? "Cancel" : saved ? "Saved ✓" : "Edit"}
          </button>
        </div>

        {editing ? (
          <div className="mt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <label className="text-xs text-zinc-400">
                Weight (kg)
                <input
                  className="input num mt-1"
                  inputMode="decimal"
                  value={w}
                  onChange={(e) => setW(e.target.value)}
                />
              </label>
              <label className="text-xs text-zinc-400">
                Height (cm)
                <input
                  className="input num mt-1"
                  inputMode="decimal"
                  value={h}
                  onChange={(e) => setH(e.target.value)}
                />
              </label>
            </div>
            <button onClick={save} className="btn btn-lime w-full">
              Save Measurements
            </button>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#1E222A] bg-[#0D1015] p-3 text-center">
              <p className="text-[11px] text-zinc-400">Weight</p>
              <p className="num mt-1 font-display text-base font-bold text-white">
                {w ? `${w} kg` : "–"}
              </p>
            </div>
            <div className="rounded-xl border border-[#1E222A] bg-[#0D1015] p-3 text-center">
              <p className="text-[11px] text-zinc-400">Height</p>
              <p className="num mt-1 font-display text-base font-bold text-white">
                {h ? `${h} cm` : "–"}
              </p>
            </div>
            <div className="rounded-xl border border-[#1E222A] bg-[#0D1015] p-3 text-center">
              <p className="text-[11px] text-zinc-400">BMI</p>
              <p className="num mt-1 font-display text-base font-bold text-lime">
                {bmi ? bmi.toFixed(1) : "–"}
              </p>
            </div>
          </div>
        )}
      </section>

      <div className="space-y-3">
        {isAdminRole(profile.role) && (
          <Link
            href="/dashboard"
            className="flex items-center justify-between rounded-2xl border border-[#222731] bg-[#13161C] px-4 py-4 transition-colors hover:bg-hover"
          >
            <span className="inline-flex items-center gap-3 text-sm font-semibold text-white">
              <BarChartIcon className="h-4 w-4 text-lime" />
              Switch to Manager Admin Dashboard
            </span>
            <ArrowUpRightIcon className="h-4 w-4 text-zinc-400" />
          </Link>
        )}

        <button
          onClick={async () => {
            await signOut();
            router.push("/login");
          }}
          className="flex w-full items-center gap-3 rounded-2xl border border-[#222731] bg-[#13161C] px-4 py-4 text-sm font-semibold text-[#F87171] transition-colors hover:bg-hover"
        >
          <LogOutIcon className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
