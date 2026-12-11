import { getClient, isConfigured } from "./supabase/client";
import type { Attendance, DietLog, DietPlan, Goal, Me, Meal, MemberRow, Membership, Method, NewMember, Profile, Role } from "./supabase/types";

/* ---------- helpers ---------- */
export const fmt = (d: Date) => d.toLocaleDateString("en-CA");
export const today = () => fmt(new Date());
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const daysLeft = (end: string) => Math.round((new Date(end + "T00:00:00").getTime() - new Date(today() + "T00:00:00").getTime()) / 864e5);
export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
export function streak(dates: string[]): number {
  const s = new Set(dates); let d = new Date(); if (!s.has(fmt(d))) d = addDays(d, -1);
  let n = 0; while (s.has(fmt(d))) { n++; d = addDays(d, -1); } return n;
}
export const GOALS: { id: Goal; label: string }[] = [{ id: "muscle_gain", label: "Lean Muscle" }, { id: "fat_loss", label: "Fat Loss" }, { id: "maintenance", label: "Maintenance" }];
export const PLANS = [{ name: "Monthly Basic", months: 1, fee: 1500 }, { name: "Quarterly Pro Plan", months: 3, fee: 4000 }, { name: "Annual Elite", months: 12, fee: 12000 }];

async function cached<T>(key: string, fn: () => Promise<T>): Promise<T> {
  try { const v = await fn(); try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* quota */ } return v; }
  catch (e) { const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null; if (raw) return JSON.parse(raw) as T; throw e; }
}
function fail(msg: string): never { throw new Error(msg); }

/* ---------- demo store (used when Supabase env vars are missing) ---------- */
const mk = (id: string, name: string, phone: string, n: number, role: Profile["role"] = "member", weight = 72, height = 175): Profile => ({ id, full_name: name, phone, role, member_code: `NG-${2047 + n}`, goal: "muscle_gain", weight_kg: weight, height_cm: height, created_at: "2026-01-15T08:00:00.000Z" });
const ms = (id: string, user: string, plan: string, endIn: number, fee: number, paid: number): Membership => ({ id, user_id: user, plan_name: plan, start_date: fmt(addDays(new Date(), endIn - 90)), end_date: fmt(addDays(new Date(), endIn)), total_fee: fee, amount_paid: paid, due_amount: fee - paid, status: "active", updated_at: new Date().toISOString() });
const meal = (id: string, time: string, title: string, items: string, calories: number, protein: number, carbs: number, fats: number): Meal => ({ id, time, title, items, calories, protein, carbs, fats });
const demo = {
  me: "u0",
  profiles: [mk("u0", "Aarav Sharma", "9876543210", 1, "member", 74.5, 178), mk("u1", "Priya Nair", "9876500001", 2), mk("u2", "Rohit Sharma", "9876500002", 3), mk("u3", "Sneha Iyer", "9876500003", 4), mk("u4", "Karthik Rao", "9876500004", 5), mk("m0", "Gym Admin", "9000000000", 0, "admin")],
  memberships: [ms("s0", "u0", "Quarterly Pro Plan", 18, 4000, 4000), ms("s1", "u1", "Monthly Basic", 5, 1500, 1500), ms("s2", "u2", "Annual Elite", 200, 12000, 8000), ms("s3", "u3", "Quarterly Pro Plan", -4, 4000, 2500), ms("s4", "u4", "Monthly Basic", 18, 1500, 1500)],
  attendance: [] as Attendance[],
  logs: [{ id: "l0", user_id: "u0", log_date: today(), completed_meal_ids: ["m1"] }] as DietLog[],
  plans: [
    { id: "p1", goal: "muscle_gain", daily_calories: 2450, protein_g: 165, carbs_g: 260, fats_g: 68, meals: [meal("m1", "08:00 AM • Breakfast", "Oats, Whey & Egg Whites Bowl", "80g Rolled Oats, 1 Scoop Whey Isolate, 4 Boiled Egg Whites, 10 Almonds", 580, 46, 64, 14), meal("m2", "01:30 PM • Lunch", "Grilled Chicken Breast & Basmati Rice", "180g Herb Grilled Chicken, 150g Cooked Rice, Sautéed Broccoli & Olive Oil", 690, 54, 78, 16), meal("m3", "05:15 PM • Pre-Workout", "Banana Peanut Butter Toast & Espresso", "2 Whole Wheat Slices, 1 tbsp Natural Peanut Butter, 1 Ripe Banana, Black Coffee", 420, 15, 58, 16), meal("m4", "09:00 PM • Dinner", "Paneer Tikka & Multigrain Rotis", "180g Grilled Paneer, 2 Multigrain Rotis, Mixed Dal & Green Salad", 760, 50, 60, 22)] },
    { id: "p2", goal: "fat_loss", daily_calories: 1800, protein_g: 150, carbs_g: 150, fats_g: 50, meals: [meal("f1", "07:30 AM • Breakfast", "Lean Breakfast", "Moong chilla x3 with paneer", 380, 28, 36, 12), meal("f2", "11:00 AM • Snack", "Mid-Morning Snack", "Roasted chana, buttermilk, apple", 230, 14, 36, 3), meal("f3", "02:00 PM • Lunch", "Tandoori Chicken Plate", "150g tandoori chicken, 2 rotis, dal, salad", 560, 50, 50, 14), meal("f4", "05:30 PM • Pre-Workout", "Sprouts & Boiled Eggs", "Sprouts chaat + 2 boiled eggs", 260, 22, 18, 12), meal("f5", "08:30 PM • Dinner", "Soya Curry & Roti", "Soya chunk curry, 1 roti, veg, curd", 370, 36, 10, 9)] },
    { id: "p3", goal: "maintenance", daily_calories: 2300, protein_g: 140, carbs_g: 270, fats_g: 65, meals: [meal("a1", "07:30 AM • Breakfast", "Poha & Boiled Eggs", "Veg poha with peanuts, 3 boiled eggs", 520, 28, 55, 20), meal("a2", "11:00 AM • Snack", "Curd & Walnuts Bowl", "Curd, fruit, chia, walnuts", 300, 16, 30, 14), meal("a3", "02:00 PM • Lunch", "Rajma Rice Combo", "Rajma, rice, 2 rotis, salad, curd", 700, 32, 105, 14), meal("a4", "05:30 PM • Snack", "Whey & Makhana", "Whey shake + roasted makhana", 250, 28, 20, 5), meal("a5", "09:00 PM • Dinner", "Paneer Tikka & Rotis", "150g fish or paneer tikka, 2 rotis, dal", 530, 36, 60, 12)] },
  ] as DietPlan[],
};
for (let i = 1; i <= 12; i++) {
  const d = fmt(addDays(new Date(), -i));
  const mins = i === 1 ? "06:42" : i === 2 ? "07:05" : `07:${String(10 + (i % 40)).padStart(2, "0")}`;
  demo.attendance.push({ id: `u0-${d}`, user_id: "u0", check_in_date: d, checked_in_at: `${d}T${mins}:00`, method: i % 2 === 0 ? "qr_scan" : "manual_tap" });
}
for (let i = 1; i <= 25; i++) for (const p of demo.profiles) {
  if (p.id === "u0" || p.role !== "member" || (i + p.id.charCodeAt(1)) % 3 === 0) continue;
  const d = fmt(addDays(new Date(), -i)); demo.attendance.push({ id: `${p.id}-${d}`, user_id: p.id, check_in_date: d, checked_in_at: `${d}T07:${10 + (i % 40)}:00`, method: "manual_tap" });
}
const recalc = (m: Membership) => { m.due_amount = m.total_fee - m.amount_paid; const d = daysLeft(m.end_date); m.status = d < 0 ? "expired" : d <= 7 ? "expiring_soon" : "active"; };

/* ---------- identity & mobile OTP auth ---------- */
export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, "").slice(-10);
}
async function uid(): Promise<string> {
  const sb = getClient();
  if (!sb) {
    const stored = typeof localStorage !== "undefined" ? localStorage.getItem("ng:demo_uid") : null;
    if (stored && demo.profiles.some((p) => p.id === stored)) return stored;
    return demo.me;
  }
  const { data } = await sb.auth.getUser();
  return data.user?.id ?? fail("Not signed in");
}
export async function sendMobileOtp(rawPhone: string): Promise<{ demoOtp?: string }> {
  const digits = normalizePhone(rawPhone);
  if (digits.length !== 10) fail("Enter a valid 10-digit mobile number.");
  const sb = getClient();
  if (!sb) return { demoOtp: "123456" };
  const r = await sb.auth.signInWithOtp({ phone: `+91${digits}` });
  if (r.error) fail(r.error.message);
  return {};
}
export async function verifyMobileOtp(rawPhone: string, rawOtp: string): Promise<Role> {
  const digits = normalizePhone(rawPhone);
  const token = rawOtp.replace(/\D/g, "");
  if (digits.length !== 10) fail("Enter a valid 10-digit mobile number.");
  if (token.length !== 6) fail("Enter the 6-digit OTP.");
  const sb = getClient();
  try { localStorage.removeItem("ng:me"); } catch { /* ignore */ }
  if (!sb) {
    if (token !== "123456") fail("Invalid OTP. Use 123456 in demo mode.");
    let p = demo.profiles.find((x) => normalizePhone(x.phone) === digits);
    if (!p) {
      p = mk(crypto.randomUUID(), "Member", digits, demo.profiles.length);
      demo.profiles.push(p);
    }
    demo.me = p.id;
    try { localStorage.setItem("ng:demo_uid", p.id); } catch { /* ignore */ }
    return p.role;
  }
  const r = await sb.auth.verifyOtp({ phone: `+91${digits}`, token, type: "sms" });
  if (r.error || !r.data.user) fail(r.error?.message ?? "Invalid or expired OTP.");
  const p = await sb.from("profiles").select("role").eq("id", r.data.user.id).single<Pick<Profile, "role">>();
  return p.data?.role ?? "member";
}
export async function signOut() {
  try { localStorage.removeItem("ng:me"); localStorage.removeItem("ng:demo_uid"); } catch { /* ignore */ }
  await getClient()?.auth.signOut();
}

/* ---------- member API ---------- */
export function getMe(): Promise<Me> {
  return cached("ng:me", async () => {
    const sb = getClient(); const id = await uid();
    if (!sb) return { profile: demo.profiles.find((p) => p.id === id) as Profile, membership: demo.memberships.find((m) => m.user_id === id) ?? null };
    const p = await sb.from("profiles").select("*").eq("id", id).single<Profile>(); if (p.error) fail(p.error.message);
    const m = await sb.from("memberships").select("*").eq("user_id", id).order("end_date", { ascending: false }).limit(1).returns<Membership[]>();
    return { profile: p.data, membership: m.data?.[0] ?? null };
  });
}
export async function getAttendance(): Promise<Attendance[]> {
  const sb = getClient(); const id = await uid();
  if (!sb) return demo.attendance.filter((a) => a.user_id === id).sort((a, b) => b.check_in_date.localeCompare(a.check_in_date));
  const r = await sb.from("attendance").select("*").eq("user_id", id).order("check_in_date", { ascending: false }).limit(120).returns<Attendance[]>();
  return r.error ? fail(r.error.message) : r.data;
}
export async function checkIn(method: Method): Promise<void> { await markIn(await uid(), method); }
export async function markIn(userId: string, method: Method): Promise<void> {
  const sb = getClient(); const d = today();
  if (!sb) { if (!demo.attendance.some((a) => a.user_id === userId && a.check_in_date === d)) demo.attendance.push({ id: crypto.randomUUID(), user_id: userId, check_in_date: d, checked_in_at: new Date().toISOString(), method }); return; }
  const r = await sb.from("attendance").insert({ user_id: userId, check_in_date: d, method });
  if (r.error && r.error.code !== "23505") fail(r.error.message); // 23505 = already checked in today
}
export function getPlans(): Promise<DietPlan[]> {
  return cached("ng:plans", async () => {
    const sb = getClient(); if (!sb) return demo.plans;
    const r = await sb.from("diet_plans").select("*").returns<DietPlan[]>(); return r.error ? fail(r.error.message) : r.data;
  });
}
export async function setGoal(goal: Goal): Promise<void> {
  const sb = getClient(); const id = await uid();
  if (!sb) { (demo.profiles.find((p) => p.id === id) as Profile).goal = goal; return; }
  const r = await sb.from("profiles").update({ goal }).eq("id", id); if (r.error) fail(r.error.message);
}
export async function getDietLog(): Promise<string[]> {
  const sb = getClient(); const id = await uid();
  if (!sb) return demo.logs.find((l) => l.user_id === id && l.log_date === today())?.completed_meal_ids ?? [];
  const r = await sb.from("diet_logs").select("completed_meal_ids").eq("user_id", id).eq("log_date", today()).maybeSingle<Pick<DietLog, "completed_meal_ids">>();
  return r.data?.completed_meal_ids ?? [];
}
export async function saveDietLog(ids: string[]): Promise<void> {
  const sb = getClient(); const id = await uid();
  if (!sb) { const l = demo.logs.find((x) => x.user_id === id && x.log_date === today()); if (l) l.completed_meal_ids = ids; else demo.logs.push({ id: crypto.randomUUID(), user_id: id, log_date: today(), completed_meal_ids: ids }); return; }
  const r = await sb.from("diet_logs").upsert({ user_id: id, log_date: today(), completed_meal_ids: ids }, { onConflict: "user_id,log_date" }); if (r.error) fail(r.error.message);
}
export async function saveBody(weight_kg: number, height_cm: number): Promise<void> {
  const sb = getClient(); const id = await uid();
  if (!sb) { Object.assign(demo.profiles.find((p) => p.id === id) as Profile, { weight_kg, height_cm }); return; }
  const r = await sb.from("profiles").update({ weight_kg, height_cm }).eq("id", id); if (r.error) fail(r.error.message);
}

/* ---------- manager API ---------- */
export async function listMembers(): Promise<MemberRow[]> {
  const sb = getClient(); const d = today();
  if (!sb) return demo.profiles.filter((p) => p.role === "member").map((p) => ({ profile: p, membership: demo.memberships.find((m) => m.user_id === p.id) ?? null, checkedToday: demo.attendance.some((a) => a.user_id === p.id && a.check_in_date === d) }));
  const [p, m, a] = await Promise.all([
    sb.from("profiles").select("*").eq("role", "member").order("created_at", { ascending: false }).returns<Profile[]>(),
    sb.from("memberships").select("*").order("end_date", { ascending: false }).returns<Membership[]>(),
    sb.from("attendance").select("user_id").eq("check_in_date", d).returns<{ user_id: string }[]>(),
  ]);
  if (p.error) fail(p.error.message);
  const checked = new Set((a.data ?? []).map((x) => x.user_id));
  return p.data.map((profile) => ({ profile, membership: (m.data ?? []).find((x) => x.user_id === profile.id) ?? null, checkedToday: checked.has(profile.id) }));
}
export async function getFootfall(): Promise<{ date: string; count: number }[]> {
  const days = Array.from({ length: 7 }, (_, i) => fmt(addDays(new Date(), i - 6)));
  const sb = getClient(); let dates: string[];
  if (!sb) dates = demo.attendance.map((a) => a.check_in_date);
  else { const r = await sb.from("attendance").select("check_in_date").gte("check_in_date", days[0]).returns<{ check_in_date: string }[]>(); dates = (r.data ?? []).map((x) => x.check_in_date); }
  return days.map((date) => ({ date, count: dates.filter((x) => x === date).length }));
}
export async function recordPayment(m: Membership, amount: number): Promise<void> {
  const paid = Math.min(m.total_fee, m.amount_paid + amount); const sb = getClient();
  if (!sb) { const t = demo.memberships.find((x) => x.id === m.id); if (t) { t.amount_paid = paid; recalc(t); } return; }
  const r = await sb.from("memberships").update({ amount_paid: paid }).eq("id", m.id); if (r.error) fail(r.error.message);
}
export async function addMember(n: NewMember): Promise<void> {
  if (!isConfigured) {
    const id = crypto.randomUUID(); const code = `NG-${2048 + demo.profiles.length}`;
    demo.profiles.push({ ...mk(id, n.full_name, normalizePhone(n.phone), demo.profiles.length), member_code: code });
    const m = ms(crypto.randomUUID(), id, n.plan_name, 0, n.total_fee, n.amount_paid); Object.assign(m, { start_date: n.start_date, end_date: n.end_date }); recalc(m); demo.memberships.push(m); return;
  }
  const r = await fetch("/api/members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(n) });
  if (!r.ok) fail(((await r.json()) as { error: string }).error);
}
export function whatsappLink(r: MemberRow): string {
  const m = r.membership; const phone = r.profile.phone.replace(/\D/g, "").slice(-10);
  const text = `Hi ${r.profile.full_name.split(" ")[0]}, a gentle reminder from National Gym Gomia: ` + (m ? `your ${m.plan_name} membership ends on ${m.end_date}${m.due_amount > 0 ? ` and ${inr(m.due_amount)} is pending` : ""}. ` : "") + "Please renew or settle at the front desk when convenient. Thank you! 💪";
  return `https://wa.me/91${phone}?text=${encodeURIComponent(text)}`;
}
