-- FitApp: Full RLS-protected schema for workouts, nutrition, and body weight.
-- Apply after supabase/01_profiles.sql.

create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  performed_at date not null default current_date,
  day_index integer not null check (day_index between 0 and 6),
  focus text not null,
  minutes integer not null default 0,
  total_volume numeric not null default 0,
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.workout_logs enable row level security;

create policy "Users manage own workout_logs"
  on public.workout_logs
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.food_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_date date not null default current_date,
  name text not null,
  grams integer not null check (grams > 0),
  kcal integer not null default 0,
  protein integer not null default 0,
  fat integer not null default 0,
  carbs integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.food_entries enable row level security;

create policy "Users manage own food_entries"
  on public.food_entries
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.weight_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  measured_at date not null default current_date,
  weight_kg numeric(5,2) not null check (weight_kg between 30 and 250),
  created_at timestamptz not null default now(),
  unique (user_id, measured_at)
);

alter table public.weight_entries enable row level security;

create policy "Users manage own weight_entries"
  on public.weight_entries
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
