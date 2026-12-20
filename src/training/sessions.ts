import AsyncStorage from '@react-native-async-storage/async-storage';

const DRAFT_KEY = 'fitapp.training.draft.v1';
const HISTORY_KEY = 'fitapp.training.history.v1';

export type LoggedSet = { weightKg: string; reps: string; done: boolean };
export type SessionExercise = { name: string; part: string; prescribedSets: number; targetReps: string; techniqueConfirmed?: boolean; sets: LoggedSet[] };
export type WorkoutSession = {
  id: string;
  day: number;
  title: string;
  startedAt: string;
  finishedAt?: string;
  exercises: SessionExercise[];
};

function parse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}

export async function getDraft(): Promise<WorkoutSession | null> {
  const draft = parse<WorkoutSession | null>(await AsyncStorage.getItem(DRAFT_KEY), null);
  return draft && typeof draft.id === 'string' && Array.isArray(draft.exercises) ? draft : null;
}

export async function saveDraft(draft: WorkoutSession): Promise<void> {
  await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
}

export async function discardDraft(): Promise<void> {
  await AsyncStorage.removeItem(DRAFT_KEY);
}

export async function getWorkoutHistory(): Promise<WorkoutSession[]> {
  const history = parse<WorkoutSession[]>(await AsyncStorage.getItem(HISTORY_KEY), []);
  return Array.isArray(history) ? history.filter((item) => item && typeof item.id === 'string' && Array.isArray(item.exercises)) : [];
}

export async function completeWorkout(session: WorkoutSession): Promise<WorkoutSession> {
  const history = await getWorkoutHistory();
  const complete = { ...session, finishedAt: new Date().toISOString() };
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify([complete, ...history.filter((item) => item.id !== session.id)].slice(0, 500)));
  await discardDraft();
  return complete;
}
