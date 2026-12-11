-- National Gym Gomia schema. Run in Supabase SQL editor.
create sequence if not exists member_code_seq start 2048;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text unique not null,
  role text not null default 'member' check (role in ('member','admin','manager')),
  member_code text unique,
  goal text not null default 'muscle_gain' check (goal in ('muscle_gain','fat_loss','maintenance')),
  weight_kg numeric(5,2),
  height_cm numeric(5,2),
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_name text not null,
  start_date date not null,
  end_date date not null,
  total_fee numeric(10,2) not null,
  amount_paid numeric(10,2) not null default 0,
  due_amount numeric(10,2) generated always as (total_fee - amount_paid) stored,
  status text not null default 'active' check (status in ('active','expiring_soon','expired')),
  updated_at timestamptz not null default now()
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  check_in_date date not null default current_date,
  checked_in_at timestamptz not null default now(),
  method text not null default 'manual_tap' check (method in ('qr_scan','manual_tap','manager_override')),
  unique (user_id, check_in_date)
);

create table public.diet_plans (
  id uuid primary key default gen_random_uuid(),
  goal text unique not null check (goal in ('muscle_gain','fat_loss','maintenance')),
  daily_calories int not null, protein_g int not null, carbs_g int not null, fats_g int not null,
  meals jsonb not null -- [{id,time,title,items,calories,protein,carbs,fats}]
);

create table public.diet_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null default current_date,
  completed_meal_ids text[] not null default '{}',
  unique (user_id, log_date)
);

create unique index if not exists one_admin_only on public.profiles ((1)) where role in ('admin', 'manager');

-- Helpers & triggers
create or replace function public.is_manager() returns boolean
language sql security definer set search_path = public stable
as $$ select exists (select 1 from profiles where id = auth.uid() and role in ('admin', 'manager')) $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  raw_phone text := coalesce(nullif(new.raw_user_meta_data->>'phone', ''), nullif(new.phone, ''));
  clean_phone text := right(regexp_replace(coalesce(raw_phone, ''), '\D', '', 'g'), 10);
begin
  insert into profiles (id, full_name, phone, member_code)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), 'Member'),
          coalesce(nullif(clean_phone, ''), new.id::text),
          'NG-' || nextval('member_code_seq'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Members cannot promote themselves; role assignment is backend-only.
create or replace function public.guard_profile() returns trigger language plpgsql as $$
begin
  if auth.uid() is not null then
    new.role := old.role;
    if not public.is_manager() then
      new.member_code := old.member_code;
    end if;
  end if;
  return new;
end $$;
create trigger guard_profile before update on public.profiles for each row execute function public.guard_profile();

create or replace function public.sync_membership_status() returns trigger language plpgsql as $$
begin
  new.status := case when new.end_date < current_date then 'expired'
                     when new.end_date <= current_date + 7 then 'expiring_soon' else 'active' end;
  new.updated_at := now();
  return new;
end $$;
create trigger sync_status before insert or update on public.memberships for each row execute function public.sync_membership_status();

-- RLS
alter table profiles enable row level security;
alter table memberships enable row level security;
alter table attendance enable row level security;
alter table diet_plans enable row level security;
alter table diet_logs enable row level security;

create policy "own profile read" on profiles for select using (id = auth.uid());
create policy "own profile update" on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "manager profiles" on profiles for all using (is_manager()) with check (is_manager());

create policy "own membership read" on memberships for select using (user_id = auth.uid());
create policy "manager memberships" on memberships for all using (is_manager()) with check (is_manager());

create policy "own attendance read" on attendance for select using (user_id = auth.uid());
create policy "own attendance insert" on attendance for insert with check (user_id = auth.uid());
create policy "manager attendance" on attendance for all using (is_manager()) with check (is_manager());

create policy "plans readable" on diet_plans for select using (auth.uid() is not null);
create policy "manager plans" on diet_plans for all using (is_manager()) with check (is_manager());

create policy "own logs read" on diet_logs for select using (user_id = auth.uid());
create policy "own logs insert" on diet_logs for insert with check (user_id = auth.uid());
create policy "own logs update" on diet_logs for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "manager logs" on diet_logs for all using (is_manager()) with check (is_manager());

alter publication supabase_realtime add table public.attendance;

-- Seed diet plans (Indian high-protein)
insert into diet_plans (goal, daily_calories, protein_g, carbs_g, fats_g, meals) values
('muscle_gain', 3000, 180, 380, 80, '[
 {"id":"m1","time":"7:30 AM","title":"Power Breakfast","items":"4 egg-white omelette + 2 whole eggs, 3 multigrain rotis, banana","calories":650,"protein":38,"carbs":78,"fats":18},
 {"id":"m2","time":"11:00 AM","title":"Mid-Morning","items":"Greek curd 200g, peanut butter toast x2, handful of almonds","calories":480,"protein":28,"carbs":48,"fats":20},
 {"id":"m3","time":"2:00 PM","title":"Lunch","items":"200g grilled chicken curry, 1.5 cups rice, dal, salad","calories":820,"protein":55,"carbs":105,"fats":20},
 {"id":"m4","time":"5:30 PM","title":"Pre-Workout","items":"Whey shake + banana + 4 dates","calories":380,"protein":28,"carbs":60,"fats":4},
 {"id":"m5","time":"9:00 PM","title":"Dinner","items":"150g paneer bhurji, 3 rotis, mixed veg sabzi, glass of milk","calories":670,"protein":38,"carbs":79,"fats":22}]'),
('fat_loss', 1800, 150, 150, 50, '[
 {"id":"f1","time":"7:30 AM","title":"Lean Breakfast","items":"Moong dal chilla x3 with paneer stuffing, green chutney","calories":380,"protein":28,"carbs":36,"fats":12},
 {"id":"f2","time":"11:00 AM","title":"Snack","items":"Roasted chana 40g + buttermilk + 1 apple","calories":230,"protein":14,"carbs":36,"fats":3},
 {"id":"f3","time":"2:00 PM","title":"Lunch","items":"150g tandoori chicken, 2 rotis, dal, big salad","calories":560,"protein":50,"carbs":50,"fats":14},
 {"id":"f4","time":"5:30 PM","title":"Pre-Workout","items":"Black coffee + sprouts chaat + boiled eggs x2","calories":260,"protein":22,"carbs":18,"fats":12},
 {"id":"f5","time":"8:30 PM","title":"Dinner","items":"Soya chunk curry 60g, 1 roti, sautéed veg, curd","calories":370,"protein":36,"carbs":10,"fats":9}]'),
('maintenance', 2300, 140, 270, 65, '[
 {"id":"a1","time":"7:30 AM","title":"Breakfast","items":"Vegetable poha with peanuts, 3 boiled eggs","calories":520,"protein":28,"carbs":55,"fats":20},
 {"id":"a2","time":"11:00 AM","title":"Snack","items":"Curd bowl with fruit and chia, handful of walnuts","calories":300,"protein":16,"carbs":30,"fats":14},
 {"id":"a3","time":"2:00 PM","title":"Lunch","items":"Rajma or chole, 1 cup rice, 2 rotis, salad, curd","calories":700,"protein":32,"carbs":105,"fats":14},
 {"id":"a4","time":"5:30 PM","title":"Snack","items":"Whey protein shake + roasted makhana","calories":250,"protein":28,"carbs":20,"fats":5},
 {"id":"a5","time":"9:00 PM","title":"Dinner","items":"150g fish or paneer tikka, 2 rotis, dal, sabzi","calories":530,"protein":36,"carbs":60,"fats":12}]');
