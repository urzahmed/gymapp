"use client";
import { useState } from "react";
import { inr, recordPayment } from "@/lib/api";
import type { MemberRow } from "@/lib/supabase/types";

export default function SettleDueModal({ row, onClose, onDone }: { row: MemberRow; onClose: () => void; onDone: () => void }) {
  const m = row.membership; const [amt, setAmt] = useState(String(m?.due_amount ?? 0)); const [err, setErr] = useState<string | null>(null);
  if (!m) return null;
  async function save() {
    const n = Number(amt); if (!(n > 0) || n > (m?.due_amount ?? 0)) return setErr("Enter an amount up to the pending due.");
    try { await recordPayment(m as NonNullable<typeof m>, n); onDone(); onClose(); } catch (e) { setErr(e instanceof Error ? e.message : "Could not save payment"); }
  }
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="card w-full max-w-sm space-y-3 p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display text-xl font-bold">Settle due</h2>
        <p className="text-sm text-zinc-400">{row.profile.full_name} · pending <b className="num text-crimson">{inr(m.due_amount)}</b> of {inr(m.total_fee)}</p>
        <label className="text-xs text-zinc-400">Payment received (₹)<input autoFocus className="input num mt-1" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} /></label>
        {err && <p className="text-sm text-crimson">{err}</p>}
        <div className="flex gap-2"><button onClick={onClose} className="btn flex-1">Cancel</button><button onClick={save} className="btn btn-lime flex-1">Record payment</button></div>
      </div>
    </div>
  );
}
