"use client";
import { useState } from "react";
import { PLANS, addDays, addMember, fmt } from "@/lib/api";

export default function AddMemberDrawer({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ full_name: "", phone: "", plan: PLANS[1].name, fee: String(PLANS[1].fee), paid: "0" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setF({ ...f, [k]: e.target.value });

  const pickPlan = (e: React.ChangeEvent<HTMLSelectElement>) =>
    setF({ ...f, plan: e.target.value, fee: String(PLANS.find((p) => p.name === e.target.value)?.fee ?? 0) });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const plan = PLANS.find((p) => p.name === f.plan) ?? PLANS[0];
    const start = new Date();
    const end = new Date(start);
    end.setMonth(end.getMonth() + plan.months);
    try {
      await addMember({
        full_name: f.full_name,
        phone: f.phone,
        plan_name: plan.name,
        start_date: fmt(start),
        end_date: fmt(addDays(end, 0)),
        total_fee: Number(f.fee),
        amount_paid: Number(f.paid),
      });
      onDone();
      onClose();
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Could not add member");
    }
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/70" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="h-full w-full max-w-md space-y-3 overflow-y-auto border-l border-line bg-card p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Add member</h2>
          <button type="button" onClick={onClose} className="btn px-3 py-1" aria-label="Close">
            ✕
          </button>
        </div>
        <input required className="input" placeholder="Full name" value={f.full_name} onChange={set("full_name")} />
        <input
          required
          className="input num"
          placeholder="Mobile number (10 digits for OTP login)"
          inputMode="numeric"
          pattern="[0-9]{10}"
          maxLength={10}
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })}
        />
        <label className="block text-xs text-zinc-400">
          Plan
          <select className="input mt-1" value={f.plan} onChange={pickPlan}>
            {PLANS.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-zinc-400">
            Total fee (₹)
            <input className="input num mt-1" inputMode="decimal" value={f.fee} onChange={set("fee")} />
          </label>
          <label className="text-xs text-zinc-400">
            Paid now (₹)
            <input className="input num mt-1" inputMode="decimal" value={f.paid} onChange={set("paid")} />
          </label>
        </div>
        {err && <p className="text-sm text-crimson">{err}</p>}
        <button disabled={busy} className="btn btn-lime w-full">
          {busy ? "Adding…" : "Add member"}
        </button>
      </form>
    </div>
  );
}
