import type { Membership } from "@/lib/supabase/types";
import { daysLeft, inr } from "@/lib/api";

export function Spinner({ error }: { error?: string | null }) {
  return <div className="p-8 text-center text-sm text-zinc-500">{error ?? "Loading…"}</div>;
}
export function Badge({ tone, children }: { tone: "lime" | "amber" | "crimson" | "mute"; children: React.ReactNode }) {
  const c = { lime: "text-lime border-lime/40 bg-lime/10", amber: "text-amber border-amber/40 bg-amber/10", crimson: "text-crimson border-crimson/40 bg-crimson/10", mute: "text-zinc-400 border-line bg-hover" }[tone];
  return <span className={`num inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${c}`}>{children}</span>;
}
export function planBadge(m: Membership | null) {
  if (!m) return <Badge tone="mute">No plan</Badge>;
  const d = daysLeft(m.end_date);
  if (d < 0) return <Badge tone="crimson">Overdue · expired</Badge>;
  if (d <= 7) return <Badge tone="amber">Expiring in {d}d</Badge>;
  return <Badge tone="lime">Paid · active</Badge>;
}
export function dueBadge(m: Membership | null) {
  return m && m.due_amount > 0 ? <Badge tone="crimson">Due {inr(m.due_amount)}</Badge> : null;
}
