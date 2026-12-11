"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sendMobileOtp, verifyMobileOtp } from "@/lib/api";
import { isConfigured } from "@/lib/supabase/client";
import { isAdminRole } from "@/lib/supabase/types";
import { BrandLockup } from "@/components/Icons";

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function requestOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const res = await sendMobileOtp(phone);
      setDemoOtp(res.demoOtp ?? null);
      setOtp("");
      setStep("otp");
      setCooldown(30);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Failed to send OTP");
    }
    setBusy(false);
  }

  async function submitOtp(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const role = await verifyMobileOtp(phone, otp);
      router.push(isAdminRole(role) ? "/dashboard" : "/");
      router.refresh();
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Invalid OTP");
    }
    setBusy(false);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center border-x border-[#1E222A] bg-ink px-5 py-8">
      <div className="mb-3">
        <BrandLockup size="lg" />
      </div>
      <h1 className="font-display text-2xl font-bold text-white">
        {step === "phone" ? "Sign in with Mobile" : "Verify OTP"}
      </h1>
      <p className="mt-1 text-xs text-zinc-400">
        {step === "phone"
          ? "Enter your registered mobile number to receive a one-time OTP."
          : `Enter the 6-digit verification code sent to +91 ${phone}.`}
      </p>

      <section className="mt-6 rounded-2xl border border-[#222731] bg-[#13161C] p-5">
        {step === "phone" ? (
          <form onSubmit={requestOtp} className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-zinc-400">Mobile Number</span>
              <div className="mt-1.5 flex items-center overflow-hidden rounded-xl border border-[#262B35] bg-ink focus-within:border-lime">
                <span className="num border-r border-[#262B35] px-3.5 py-3 text-sm font-semibold text-zinc-300">
                  +91
                </span>
                <input
                  required
                  autoFocus
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  className="num w-full bg-transparent px-3.5 py-3 text-sm text-white outline-none placeholder:text-zinc-600"
                />
              </div>
            </label>

            {err && <p className="text-xs font-medium text-crimson">{err}</p>}

            <button
              type="submit"
              disabled={busy || phone.length !== 10}
              className="w-full rounded-xl bg-lime py-3 font-display text-sm font-bold text-ink transition-colors hover:bg-lime/90 disabled:opacity-40"
            >
              {busy ? "Sending OTP…" : "Send OTP"}
            </button>

            <p className="text-center text-[11px] leading-relaxed text-zinc-500">
              Members &amp; Admin sign in here. Your role determines your workspace.
            </p>
          </form>
        ) : (
          <form onSubmit={submitOtp} className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-[#222731] bg-[#0D1015] px-3.5 py-2.5 text-xs">
              <span className="num font-semibold text-zinc-200">+91 {phone}</span>
              <button
                type="button"
                onClick={() => {
                  setStep("phone");
                  setErr(null);
                }}
                className="font-semibold text-lime hover:opacity-80"
              >
                Change
              </button>
            </div>

            {demoOtp && (
              <div className="rounded-xl border border-lime/30 bg-lime/10 px-3.5 py-2 text-xs text-lime">
                Demo OTP: <b className="num">{demoOtp}</b>
              </div>
            )}

            <label className="block">
              <span className="text-xs font-medium text-zinc-400">6-Digit OTP</span>
              <input
                required
                autoFocus
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="num mt-1.5 w-full rounded-xl border border-[#262B35] bg-ink px-4 py-3 text-center font-display text-xl font-bold tracking-[0.4em] text-white outline-none focus:border-lime placeholder:text-zinc-600"
              />
            </label>

            {err && <p className="text-xs font-medium text-crimson">{err}</p>}

            <button
              type="submit"
              disabled={busy || otp.length !== 6}
              className="w-full rounded-xl bg-lime py-3 font-display text-sm font-bold text-ink transition-colors hover:bg-lime/90 disabled:opacity-40"
            >
              {busy ? "Verifying…" : "Verify & Sign In"}
            </button>

            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Didn&apos;t receive code?</span>
              <button
                type="button"
                disabled={busy || cooldown > 0}
                onClick={() => requestOtp()}
                className="font-semibold text-lime disabled:text-zinc-500"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>
          </form>
        )}
      </section>

      {!isConfigured && (
        <div className="mt-4 rounded-2xl border border-[#222731] bg-[#13161C]/70 p-3.5 text-xs text-zinc-400">
          <p className="font-medium text-zinc-300">Demo Mode Quick Fill</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setPhone("9876543210");
                setErr(null);
              }}
              className="flex-1 rounded-lg border border-[#262B35] bg-ink px-2.5 py-1.5 text-left transition-colors hover:border-lime/50"
            >
              <span className="block text-[10px] text-zinc-500">Member</span>
              <span className="num font-semibold text-zinc-200">9876543210</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setPhone("9000000000");
                setErr(null);
              }}
              className="flex-1 rounded-lg border border-[#262B35] bg-ink px-2.5 py-1.5 text-left transition-colors hover:border-lime/50"
            >
              <span className="block text-[10px] text-zinc-500">Single Admin</span>
              <span className="num font-semibold text-lime">9000000000</span>
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
