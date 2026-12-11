import { NextResponse } from "next/server";
import { getAdminClient, getServerClient } from "@/lib/supabase/server";
import { isAdminRole, type NewMember, type Profile } from "@/lib/supabase/types";

export async function POST(req: Request) {
  const sb = await getServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { data: me } = await sb.from("profiles").select("role").eq("id", user.id).single<Pick<Profile, "role">>();
  if (!isAdminRole(me?.role)) return NextResponse.json({ error: "Admin only" }, { status: 403 });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY is not set" }, { status: 500 });

  const b = (await req.json()) as NewMember;
  const digits = b.phone.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) return NextResponse.json({ error: "Valid 10-digit phone required" }, { status: 400 });

  const admin = getAdminClient();
  const created = await admin.auth.admin.createUser({
    phone: `+91${digits}`,
    phone_confirm: true,
    ...(b.email ? { email: b.email, email_confirm: true } : {}),
    ...(b.password ? { password: b.password } : {}),
    user_metadata: { full_name: b.full_name, phone: digits },
  });
  if (created.error || !created.data.user) return NextResponse.json({ error: created.error?.message ?? "Could not create user" }, { status: 400 });
  const { error } = await admin.from("memberships").insert({
    user_id: created.data.user.id,
    plan_name: b.plan_name,
    start_date: b.start_date,
    end_date: b.end_date,
    total_fee: b.total_fee,
    amount_paid: b.amount_paid,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
