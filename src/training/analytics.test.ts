import assert from 'node:assert/strict';
import test from 'node:test';
import { WorkoutSession } from './sessions';
import { exercisesWithWeights, sessionsForPeriod, summarizeTraining, weightTrend } from './analytics';

const session = (id: string, finishedAt: string, weight: string, reps: string, done = true): WorkoutSession => ({
  id, day: 0, title: 'Пн', startedAt: finishedAt, finishedAt,
  exercises: [{ name: 'Жим штанги лёжа', part: 'Середина груди', prescribedSets: 2, targetReps: '6–10', sets: [
    { weightKg: weight, reps, done },
    { weightKg: '40', reps: '8', done },
  ] }],
});

test('progress excludes unfinished/out-of-period sessions and summarizes only completed, recorded sets', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');
  const current = session('today', '2026-12-20T09:00:00.000Z', '50', '8');
  const old = session('old', '2026-10-01T09:00:00.000Z', '60', '5');
  const unfinished = { ...session('draft', '2026-12-20T10:00:00.000Z', '100', '10'), finishedAt: undefined };
  const partial = session('partial', '2026-12-19T09:00:00.000Z', '', '', false);
  const last30 = sessionsForPeriod([old, unfinished, partial, current], 30, now);
  assert.deepEqual(last30.map((item) => item.id), ['today', 'partial']);
  assert.deepEqual(summarizeTraining(last30), { workouts: 2, completedSets: 2, weightedSets: 2, volumeKg: 720 });
  assert.deepEqual(sessionsForPeriod([old, current], 'all', now).map((item) => item.id), ['today', 'old']);
});

test('weight trend uses real completed set weights and groups the best working weight by session', () => {
  const sessions = [
    session('b', '2026-12-19T09:00:00.000Z', '52.5', '8'),
    session('a', '2026-12-12T09:00:00.000Z', '50', '10'),
    session('c', '2026-12-20T10:00:00.000Z', '70', '6', false),
  ];
  assert.deepEqual(exercisesWithWeights(sessions), ['Жим штанги лёжа']);
  assert.deepEqual(weightTrend(sessions, 'Жим штанги лёжа').map((point) => [point.sessionId, point.weightKg, point.reps, point.sets]), [
    ['a', 50, 10, 2], ['b', 52.5, 8, 2],
  ]);
  assert.deepEqual(weightTrend(sessions, 'Несуществующее упражнение'), []);
});
