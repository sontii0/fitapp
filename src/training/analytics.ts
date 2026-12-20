import { WorkoutSession } from './sessions';

export type Period = 7 | 30 | 90 | 'all';
export type TrendPoint = { sessionId: string; date: string; weightKg: number; reps: number; sets: number };
export type TrainingSummary = { workouts: number; completedSets: number; weightedSets: number; volumeKg: number };

function finishDate(session: WorkoutSession): number | null {
  if (!session.finishedAt) return null;
  const value = Date.parse(session.finishedAt);
  return Number.isFinite(value) ? value : null;
}

export function sessionsForPeriod(sessions: WorkoutSession[], period: Period, now = new Date()): WorkoutSession[] {
  const end = now.getTime();
  const start = period === 'all' ? Number.NEGATIVE_INFINITY : new Date(now.getFullYear(), now.getMonth(), now.getDate() - period + 1).getTime();
  return sessions.filter((session) => {
    const completed = finishDate(session);
    return completed !== null && completed >= start && completed <= end;
  }).sort((a, b) => (finishDate(b) ?? 0) - (finishDate(a) ?? 0));
}

export function summarizeTraining(sessions: WorkoutSession[]): TrainingSummary {
  let completedSets = 0;
  let weightedSets = 0;
  let volumeKg = 0;
  for (const session of sessions) for (const exercise of session.exercises ?? []) for (const set of exercise.sets ?? []) {
    if (!set.done) continue;
    completedSets++;
    const weight = Number(set.weightKg);
    const reps = Number(set.reps);
    if (Number.isFinite(weight) && weight > 0 && Number.isFinite(reps) && reps > 0) {
      weightedSets++;
      volumeKg += weight * reps;
    }
  }
  return { workouts: sessions.length, completedSets, weightedSets, volumeKg };
}

export function exercisesWithWeights(sessions: WorkoutSession[]): string[] {
  const names = new Set<string>();
  for (const session of sessions) for (const exercise of session.exercises ?? []) {
    if (exercise.sets?.some((set) => set.done && Number.isFinite(Number(set.weightKg)) && Number(set.weightKg) > 0)) names.add(exercise.name);
  }
  return [...names].sort((a, b) => a.localeCompare(b, 'ru'));
}

export function weightTrend(sessions: WorkoutSession[], exerciseName: string): TrendPoint[] {
  return sessions.flatMap((session) => {
    const completedAt = finishDate(session);
    if (completedAt === null) return [];
    const exercise = session.exercises?.find((item) => item.name === exerciseName);
    if (!exercise) return [];
    const weighted = (exercise.sets ?? []).filter((set) => set.done && Number.isFinite(Number(set.weightKg)) && Number(set.weightKg) > 0);
    if (!weighted.length) return [];
    const weightKg = Math.max(...weighted.map((set) => Number(set.weightKg)));
    const topSets = weighted.filter((set) => Number(set.weightKg) === weightKg);
    const reps = topSets.reduce((sum, set) => sum + (Number.isFinite(Number(set.reps)) ? Number(set.reps) : 0), 0);
    return [{ sessionId: session.id, date: session.finishedAt!, weightKg, reps, sets: weighted.length }];
  }).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
}
