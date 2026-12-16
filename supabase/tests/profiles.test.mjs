// Запуск: npm run test:sql
// Проверяет миграции 01 + 02 на настоящем Postgres (PGlite) с имитацией Supabase auth.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const sql = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const A = '11111111-1111-1111-1111-111111111111';
const B = '22222222-2222-2222-2222-222222222222';

async function setup() {
  const db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;
    grant usage on schema public to authenticated;
  `);
  await db.exec(sql('01_profiles.sql'));
  return db;
}
const grants = (db) => db.exec('grant select, insert, update, delete on public.profiles to authenticated');
const as = async (db, uid, fn) => {
  await db.exec(`set role authenticated; select set_config('request.uid','${uid}',false)`);
  try { return await fn(); } finally { await db.exec('reset role'); }
};
const rejects = (p, re) => assert.rejects(p, re);

test('миграция 02 идемпотентна и переносит старые данные', async () => {
  const db = await setup();
  await db.exec(`insert into auth.users values ('${A}'); update public.profiles set goal='gain' where id='${A}'`);
  await db.exec(sql('02_profile_onboarding.sql'));
  await db.exec(sql('02_profile_onboarding.sql')); // повторный запуск
  const r = await db.query(`select goal from public.profiles where id='${A}'`);
  assert.equal(r.rows[0].goal, 'muscle');
});

test('ограничения значений', async () => {
  const db = await setup(); await db.exec(sql('02_profile_onboarding.sql'));
  await db.exec(`insert into auth.users values ('${A}')`);
  const upd = (set) => db.query(`update public.profiles set ${set} where id='${A}'`);
  for (const bad of ["goal='gain'", "goal='x'", 'age=15', 'age=101', "location='park'", 'workouts_per_week=0',
    'workouts_per_week=8', 'session_minutes=50', "equipment='{rocket}'", "weight_unit='st'", "height_unit='in'",
    "distance_unit='m'", "display_name='A'", "sex='other'", 'height_cm=99', 'weight_kg=301'])
    await rejects(upd(bad), /violates check constraint/, bad);
  for (const ok of ["goal='strength'", "goal='endurance'", 'age=16', 'session_minutes=90',
    "equipment='{dumbbells,mat}'", "weight_unit='lb'", "height_unit='ft'", "distance_unit='mi'", 'weight_kg=81.65'])
    await upd(ok);
});

test('завершить анкету без обязательных полей нельзя', async () => {
  const db = await setup(); await db.exec(sql('02_profile_onboarding.sql'));
  await db.exec(`insert into auth.users values ('${A}')`);
  await rejects(db.query(`update public.profiles set onboarding_completed_at=now() where id='${A}'`),
    /profiles_completed_requires_fields/);
  await db.query(`update public.profiles set display_name='Аня', age=30, height_cm=170, weight_kg=60, goal='lose',
    experience='beginner', location='home', workouts_per_week=3, session_minutes=45, onboarding_completed_at=now() where id='${A}'`);
});

test('updated_at обновляется триггером', async () => {
  const db = await setup(); await db.exec(sql('02_profile_onboarding.sql'));
  await db.exec(`insert into auth.users values ('${A}'); update public.profiles set updated_at = '2020-01-01' where id='${A}'`);
  const before = (await db.query(`select updated_at from public.profiles where id='${A}'`)).rows[0].updated_at;
  await db.query(`update public.profiles set age=30 where id='${A}'`);
  const after = (await db.query(`select updated_at from public.profiles where id='${A}'`)).rows[0].updated_at;
  assert.ok(after > before, 'updated_at должен измениться');
});

test('RLS: пользователь видит и меняет только свой профиль', async () => {
  const db = await setup(); await db.exec(sql('02_profile_onboarding.sql')); await grants(db);
  await db.exec(`insert into auth.users values ('${A}'),('${B}')`); // триггер создаёт строки
  await db.exec(`update public.profiles set display_name='Борис' where id='${B}'`);

  await as(db, A, async () => {
    const own = await db.query('select id from public.profiles');
    assert.deepEqual(own.rows.map((r) => r.id), [A], 'A видит только себя');
    const other = await db.query(`select * from public.profiles where id='${B}'`);
    assert.equal(other.rows.length, 0);
    const upd = await db.query(`update public.profiles set display_name='Взлом' where id='${B}'`);
    assert.equal(upd.affectedRows, 0, 'A не может менять B');
    await rejects(db.query(`insert into public.profiles (id) values ('${B}')`), /row-level security|duplicate/);
    const del = await db.query(`delete from public.profiles where id='${A}'`);
    assert.equal(del.affectedRows, 0, 'удаление запрещено политиками');
    // нельзя «передать» свою строку другому пользователю
    await rejects(db.query(`update public.profiles set id='${B}' where id='${A}'`), /row-level security|duplicate/);
  });
  const b = await db.query(`select display_name from public.profiles where id='${B}'`);
  assert.equal(b.rows[0].display_name, 'Борис');
});

test('upsert своей строки работает, чужой — нет', async () => {
  const db = await setup(); await db.exec(sql('02_profile_onboarding.sql')); await grants(db);
  await db.exec(`insert into auth.users values ('${A}'); delete from public.profiles where id='${A}'`); // профиль до триггера
  await as(db, A, async () => {
    await db.query(`insert into public.profiles (id, display_name) values ('${A}','Аня')
      on conflict (id) do update set display_name = excluded.display_name`);
    await rejects(db.query(`insert into public.profiles (id, display_name) values ('${B}','Чужой')`), /row-level security/);
  });
});
