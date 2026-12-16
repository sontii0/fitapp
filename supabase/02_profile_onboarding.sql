-- Этап 2: анкета профиля, настройки тренировок и единицы измерения.
-- Выполнять ПОСЛЕ 01_profiles.sql. Скрипт идемпотентен: его можно запускать повторно.
-- Рост и вес всегда хранятся в метрике (см, кг); единицы влияют только на отображение.

-- 1. Новые колонки ------------------------------------------------------------
alter table public.profiles
  add column if not exists age smallint,
  add column if not exists location text,
  add column if not exists workouts_per_week smallint,
  add column if not exists session_minutes smallint,
  add column if not exists equipment text[] not null default '{}',
  add column if not exists weight_unit text not null default 'kg',
  add column if not exists height_unit text not null default 'cm',
  add column if not exists distance_unit text not null default 'km',
  add column if not exists onboarding_completed_at timestamptz;

-- 2. Цель: 'gain' заменяется на 'muscle', добавляются 'strength' и 'endurance' ----
alter table public.profiles drop constraint if exists profiles_goal_check;
update public.profiles set goal = 'muscle' where goal = 'gain';
alter table public.profiles add constraint profiles_goal_check
  check (goal in ('lose','muscle','strength','maintain','endurance'));

-- 3. Ограничения новых полей ----------------------------------------------------
alter table public.profiles drop constraint if exists profiles_display_name_len;
alter table public.profiles add constraint profiles_display_name_len
  check (display_name is null or char_length(btrim(display_name)) between 2 and 40);

alter table public.profiles drop constraint if exists profiles_age_range;
alter table public.profiles add constraint profiles_age_range
  check (age is null or age between 16 and 100);

alter table public.profiles drop constraint if exists profiles_location_check;
alter table public.profiles add constraint profiles_location_check
  check (location is null or location in ('home','gym'));

alter table public.profiles drop constraint if exists profiles_workouts_per_week_check;
alter table public.profiles add constraint profiles_workouts_per_week_check
  check (workouts_per_week is null or workouts_per_week between 1 and 7);

alter table public.profiles drop constraint if exists profiles_session_minutes_check;
alter table public.profiles add constraint profiles_session_minutes_check
  check (session_minutes is null or session_minutes in (20,30,45,60,75,90));

alter table public.profiles drop constraint if exists profiles_equipment_check;
alter table public.profiles add constraint profiles_equipment_check
  check (equipment <@ array['dumbbells','barbell','kettlebell','bands','pullup_bar','bench','machines','cardio','mat']::text[]);

alter table public.profiles drop constraint if exists profiles_weight_unit_check;
alter table public.profiles add constraint profiles_weight_unit_check check (weight_unit in ('kg','lb'));
alter table public.profiles drop constraint if exists profiles_height_unit_check;
alter table public.profiles add constraint profiles_height_unit_check check (height_unit in ('cm','ft'));
alter table public.profiles drop constraint if exists profiles_distance_unit_check;
alter table public.profiles add constraint profiles_distance_unit_check check (distance_unit in ('km','mi'));

-- Анкета не может быть помечена завершённой без обязательных полей.
alter table public.profiles drop constraint if exists profiles_completed_requires_fields;
alter table public.profiles add constraint profiles_completed_requires_fields
  check (
    onboarding_completed_at is null
    or (display_name is not null and age is not null and height_cm is not null
        and weight_kg is not null and goal is not null and experience is not null
        and location is not null and workouts_per_week is not null and session_minutes is not null)
  );

-- 4. updated_at обновляется автоматически -----------------------------------------
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- 5. RLS: каждый видит и меняет только свою строку --------------------------------
-- (select auth.uid()) вычисляется один раз на запрос, а не для каждой строки.
alter table public.profiles enable row level security;

drop policy if exists "own profile read" on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
drop policy if exists "own profile update" on public.profiles;

create policy "own profile read" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "own profile insert" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "own profile update" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
-- DELETE-политики нет намеренно: строка удаляется каскадом при удалении аккаунта.
