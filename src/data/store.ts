import AsyncStorage from '@react-native-async-storage/async-storage';
import { Goal, Profile } from '../profile/model';

export type LoggedSet = { weight: number; reps: number; done: boolean };
export type LoggedExercise = { name: string; part: string; sets: LoggedSet[] };
export type WorkoutLog = {
  id: string;
  date: string; // YYYY-MM-DD
  dayIndex: number; // 0-6
  focus: string;
  minutes: number;
  exercises: LoggedExercise[];
  totalVolume: number;
};

export type FoodEntry = {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
};

export type WeightEntry = { date: string; kg: number };

const KEYS = {
  workouts: 'fitapp_workouts_v1',
  foods: 'fitapp_foods_v1',
  weights: 'fitapp_weights_v1',
};

export const todayKey = () => new Date().toISOString().slice(0, 10);

export type NutritionTarget = { kcal: number; protein: number; fat: number; carbs: number };

/**
 * Calculates daily calories & macros from the user's real profile (Mifflin-St Jeor base).
 */
export function calcTargets(p: Profile): NutritionTarget {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + 5;
  const tdee = bmr * 1.55; // moderate gym activity (3x/week Full Body)
  const adjust: Record<Goal, number> = {
    muscle: 280,
    strength: 180,
    maintain: 0,
    balanced: 100,
  };
  const kcal = Math.round((tdee + adjust[p.goal]) / 10) * 10;
  const protein = Math.round(p.weightKg * (p.goal === 'muscle' || p.goal === 'strength' ? 2.0 : 1.7));
  const fat = Math.round(p.weightKg * 0.9);
  const carbs = Math.max(80, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs };
}

export type FoodItem = { name: string; kcal: number; protein: number; fat: number; carbs: number };

/** Built-in nutrition catalog (values per 100 g). */
export const FOOD_CATALOG: FoodItem[] = [
  { name: 'Куриная грудка (варёная)', kcal: 165, protein: 31, fat: 3.6, carbs: 0 },
  { name: 'Говядина постная', kcal: 187, protein: 26, fat: 9, carbs: 0 },
  { name: 'Лосось запечённый', kcal: 208, protein: 20, fat: 13, carbs: 0 },
  { name: 'Яйца куриные', kcal: 155, protein: 13, fat: 11, carbs: 1.1 },
  { name: 'Творог 5%', kcal: 121, protein: 17, fat: 5, carbs: 3 },
  { name: 'Греческий йогурт 2%', kcal: 73, protein: 10, fat: 2, carbs: 3.6 },
  { name: 'Рис отварной', kcal: 130, protein: 2.7, fat: 0.3, carbs: 28 },
  { name: 'Гречка отварная', kcal: 110, protein: 4.2, fat: 1.1, carbs: 21 },
  { name: 'Овсянка (сухая)', kcal: 389, protein: 16.9, fat: 6.9, carbs: 66 },
  { name: 'Макароны (варёные)', kcal: 131, protein: 5, fat: 1.1, carbs: 25 },
  { name: 'Картофель запечённый', kcal: 93, protein: 2.5, fat: 0.1, carbs: 21 },
  { name: 'Банан', kcal: 89, protein: 1.1, fat: 0.3, carbs: 23 },
  { name: 'Яблоко', kcal: 52, protein: 0.3, fat: 0.2, carbs: 14 },
  { name: 'Авокадо', kcal: 160, protein: 2, fat: 15, carbs: 9 },
  { name: 'Орехи (миндаль)', kcal: 579, protein: 21, fat: 50, carbs: 22 },
  { name: 'Протеин сывороточный', kcal: 400, protein: 80, fat: 5, carbs: 8 },
];

async function loadJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function getWorkoutLogs(): Promise<WorkoutLog[]> {
  return loadJson<WorkoutLog[]>(KEYS.workouts, []);
}

export async function saveWorkoutLog(log: WorkoutLog): Promise<WorkoutLog[]> {
  const prev = await getWorkoutLogs();
  const next = [log, ...prev];
  await AsyncStorage.setItem(KEYS.workouts, JSON.stringify(next));
  return next;
}

export async function getFoodEntries(): Promise<FoodEntry[]> {
  return loadJson<FoodEntry[]>(KEYS.foods, []);
}

export async function addFoodEntry(entry: FoodEntry): Promise<FoodEntry[]> {
  const prev = await getFoodEntries();
  const next = [entry, ...prev];
  await AsyncStorage.setItem(KEYS.foods, JSON.stringify(next));
  return next;
}

export async function removeFoodEntry(id: string): Promise<FoodEntry[]> {
  const prev = await getFoodEntries();
  const next = prev.filter((e) => e.id !== id);
  await AsyncStorage.setItem(KEYS.foods, JSON.stringify(next));
  return next;
}

export async function getWeightEntries(): Promise<WeightEntry[]> {
  return loadJson<WeightEntry[]>(KEYS.weights, []);
}

export async function addWeightEntry(entry: WeightEntry): Promise<WeightEntry[]> {
  const prev = await getWeightEntries();
  const filtered = prev.filter((w) => w.date !== entry.date);
  const next = [entry, ...filtered].sort((a, b) => (a.date < b.date ? 1 : -1));
  await AsyncStorage.setItem(KEYS.weights, JSON.stringify(next));
  return next;
}
