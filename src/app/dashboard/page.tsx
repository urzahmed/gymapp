"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { daysLeft, getFootfall, getMe, inr, listMembers, markIn, signOut, whatsappLink } from "@/lib/api";
import { getClient } from "@/lib/supabase/client";
import { useLoad } from "@/lib/hooks";
import { isAdminRole, type MemberRow } from "@/lib/supabase/types";
import { Badge, Spinner, dueBadge, planBadge } from "@/components/ui";
import { BrandLockup } from "@/components/Icons";
import FootfallChart from "@/components/dashboard/FootfallChart";
import SettleDueModal from "@/components/dashboard/SettleDueModal";
import AddMemberDrawer from "@/components/dashboard/AddMemberDrawer";

const TABS = ["All", "Checked-In Today", "Due Pending", "Expiring Soon"] as const;
type Tab = (typeof TABS)[number];
const expiring = (r: MemberRow) => !!r.membership && daysLeft(r.membership.end_date) >= 0 && daysLeft(r.membership.end_date) <= 7;

export default function Dashboard() {
  const router = useRouter();
  const me = useLoad(getMe); const rows = useLoad(listMembers); const foot = useLoad(getFootfall);
  const [q, setQ] = useState(""); const [tab, setTab] = useState<Tab>("All");
  const [settle, setSettle] = useState<MemberRow | null>(null); const [adding, setAdding] = useState(false);
  const refresh = () => { rows.reload(); foot.reload(); };

  useEffect(() => { // live check-in count
    const sb = getClient(); if (!sb) return;
    const ch = sb.channel("attendance-live").on("postgres_changes", { event: "INSERT", schema: "public", table: "attendance" }, () => { rows.reload(); foot.reload(); }).subscribe();
    return () => { void sb.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const all = useMemo(() => rows.data ?? [], [rows.data]);
  const shown = all.filter((r) => {
    const s = q.toLowerCase();
    if (s && ![r.profile.full_name, r.profile.phone, r.profile.member_code ?? ""].some((x) => x.toLowerCase().includes(s))) return false;
    return tab === "All" || (tab === "Checked-In Today" && r.checkedToday) || (tab === "Due Pending" && (r.membership?.due_amount ?? 0) > 0) || (tab === "Expiring Soon" && expiring(r));
  });
  if (me.data && !isAdminRole(me.data.profile.role)) return <div className="p-10 text-center text-zinc-400">Admin access only. <Link href="/" className="text-lime">Back to member app</Link></div>;

  const kpis = [
    { label: "Active members", value: String(all.filter((r) => r.membership && daysLeft(r.membership.end_date) >= 0).length) },
    { label: "Checked in today", value: String(all.filter((r) => r.checkedToday).length), lime: true },
    { label: "Pending dues", value: inr(all.reduce((a, r) => a + (r.membership?.due_amount ?? 0), 0)) },
    { label: "Expiring ≤ 7 days", value: String(all.filter(expiring).length), amber: true },
  ];
  return (
    <div className="mx-auto min-h-screen max-w-7xl space-y-6 p-4 md:p-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><BrandLockup size="lg" /><span className="rounded-full border border-line bg-card px-2.5 py-0.5 text-xs font-medium text-zinc-400">Admin</span></div>
        <div className="flex gap-2"><Link href="/" className="btn">Member app</Link><button onClick={() => setAdding(true)} className="btn btn-lime">+ Add Member</button><button onClick={async () => { await signOut(); router.push("/login"); }} className="btn text-rose-400">Sign out</button></div>
      </header>
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((k) => <div key={k.label} className="card p-4"><p className="text-xs text-zinc-400">{k.label}</p><p className={`num font-display text-3xl font-bold ${k.lime ? "text-lime" : k.amber ? "text-amber" : ""}`}>{k.value}</p></div>)}
      </section>
      {foot.data && <FootfallChart data={foot.data} />}
      <section className="card">
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1">{TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-md px-3 py-1.5 text-sm ${tab === t ? "bg-lime font-semibold text-ink" : "text-zinc-400 hover:bg-hover"}`}>{t}</button>)}</div>
          <input className="input md:max-w-xs" placeholder="Search name, phone or member code" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {!rows.data ? <Spinner error={rows.error} /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs text-zinc-500"><tr><th className="p-3">Member</th><th className="p-3">Plan</th><th className="p-3">Status</th><th className="p-3 text-right">Due</th><th className="p-3 text-right">Actions</th></tr></thead>
              <tbody>
                {shown.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-zinc-500">No members match. Clear the search or switch tabs.</td></tr>}
                {shown.map((r) => (
                  <tr key={r.profile.id} className="border-b border-line last:border-0 hover:bg-hover">
                    <td className="p-3"><p className="font-medium">{r.profile.full_name}</p><p className="num text-xs text-zinc-500">{r.profile.member_code} · {r.profile.phone}</p></td>
                    <td className="p-3"><p>{r.membership?.plan_name ?? "—"}</p><p className="num text-xs text-zinc-500">{r.membership ? `ends ${r.membership.end_date}` : ""}</p></td>
                    <td className="p-3"><div className="flex flex-wrap gap-1">{planBadge(r.membership)}{r.checkedToday && <Badge tone="lime">● In</Badge>}</div></td>
                    <td className="num p-3 text-right">{r.membership && r.membership.due_amount > 0 ? dueBadge(r.membership) : <span className="text-zinc-500">—</span>}</td>
                    <td className="p-3"><div className="flex justify-end gap-1.5">
                      <button className="btn py-1" disabled={r.checkedToday} onClick={async () => { await markIn(r.profile.id, "manager_override"); refresh(); }}>Mark In</button>
                      <button className="btn py-1" disabled={!r.membership || r.membership.due_amount <= 0} onClick={() => setSettle(r)}>Settle Due</button>
                      <a className="btn py-1" href={whatsappLink(r)} target="_blank" rel="noreferrer">WhatsApp Remind</a>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {settle && <SettleDueModal row={settle} onClose={() => setSettle(null)} onDone={refresh} />}
      {adding && <AddMemberDrawer onClose={() => setAdding(false)} onDone={refresh} />}
    </div>
  );
}
