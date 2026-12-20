import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG, buildPlan } from '../data/exercises';
import { GOALS, MUSCLES, Profile } from '../profile/model';

const base = (goal: Profile['goal'], experience: Profile['experience'], muscles: string[]): Profile => ({
  name: 'Test', nickname: 'test_user', avatar: 0, age: 30, heightCm: 175, weightKg: 75,
  goal, experience, days: [0, 2, 4], muscles,
});

const combinations = (items: string[], size: number): string[][] => {
  if (size === 0) return [[]];
  const out: string[][] = [];
  for (let i = 0; i <= items.length - size; i++) {
    for (const tail of combinations(items.slice(i + 1), size - 1)) out.push([items[i], ...tail]);
  }
  return out;
};

const permutations = (items: string[]): string[][] => items.length <= 1 ? [items] : items.flatMap((item, i) =>
  permutations(items.filter((_, index) => index !== i)).map((tail) => [item, ...tail]));

test('leg priority follows the lead / paired-load / support-day structure', () => {
  const legParts = ['Квадрицепсы', 'Бицепс бедра', 'Ягодицы'];
  for (const goal of Object.keys(GOALS) as Profile['goal'][]) {
    for (const experience of ['beginner', 'intermediate', 'advanced'] as const) {
      for (const priority of legParts) {
        const days = buildPlan(base(goal, experience, [priority])).days;
        assert.equal(days[0].exercises[0].part, priority, `leg priority must lead day one (${priority})`);
        assert.equal(days[0].exercises[0].kind, 'lead');
        assert.equal(days[1].exercises.filter((e) => e.part === priority).length, 2, `day two must have the paired leg work (${priority})`);
        assert.ok(days[2].exercises.some((e) => e.part !== priority && legParts.includes(e.part)), 'third day keeps ordinary leg support');
      }
    }
  }
});

test('Full Body remains reproducible and satisfies core constraints across goals, experience and priorities', () => {
  const profiles: Profile[] = [];
  for (const goal of Object.keys(GOALS) as Profile['goal'][]) {
    for (const experience of ['beginner', 'intermediate', 'advanced'] as const) {
      profiles.push(base(goal, experience, []));
      for (const muscle of MUSCLES) profiles.push(base(goal, experience, [muscle]));
      // Exercise every order: priority ordering affects the generated lead sequence.
      for (const pair of combinations(MUSCLES, 2)) for (const order of permutations(pair)) profiles.push(base(goal, experience, order));
      for (const triple of combinations(MUSCLES, 3)) for (const order of permutations(triple)) profiles.push(base(goal, experience, order));
    }
  }

  for (const profile of profiles) {
    const plan = buildPlan(profile);
    const repeat = buildPlan(profile);
    assert.deepEqual(plan, repeat, `non-deterministic result for ${profile.goal}/${profile.experience}/${profile.muscles.join(',')}`);
    assert.equal(plan.days.length, 3);
    assert.deepEqual(plan.days.map((d) => d.day), profile.days);
    for (const day of plan.days) {
      assert.ok(day.exercises.length > 0, 'empty workout day');
      assert.ok(day.exercises.some((e) => ['Квадрицепсы', 'Бицепс бедра', 'Ягодицы', 'Икры'].includes(e.part)), 'every workout includes direct leg work');
      for (const exercise of day.exercises) {
        if (exercise.part === 'Бицепс' || exercise.part === 'Трицепс') assert.equal(exercise.sets, 2);
        assert.equal(exercise.reps, '6–10');
      }
    }
    for (const muscle of profile.muscles) {
      const directHits = plan.days.flatMap((d) => d.exercises.map((e) => ({ ...e, day: d.day }))).filter((e) => e.part === muscle);
      assert.ok(directHits.length >= 2, `priority should have added attention: ${muscle}`);
      assert.ok(directHits.some((e) => e.kind === 'lead'), `priority should have a lead exercise: ${muscle}`);
      const lead = plan.days.find((day) => day.exercises.some((e) => e.part === muscle && e.kind === 'lead'))!;
      assert.ok(lead.exercises.findIndex((e) => e.part === muscle && e.kind === 'lead') < 3, `priority should start within the first three slots: ${muscle}`);
    }
    const counts = new Map<string, number>();
    for (const ex of CATALOG) counts.set(ex.name, (counts.get(ex.name) ?? 0) + 1);
    assert.ok([...counts.values()].every((count) => count === 1), 'catalog fixture must not contain duplicate names');
  }
});
