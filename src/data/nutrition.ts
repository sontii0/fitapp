import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'fitapp.nutrition.v1';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export const MEALS: Record<MealType, string> = {
  breakfast: 'Завтрак', lunch: 'Обед', dinner: 'Ужин', snack: 'Перекус',
};
export type FoodLog = {
  id: string;
  date: string; // local calendar date, YYYY-MM-DD
  meal: MealType;
  name: string;
  grams: number;
  per100: { kcal: number; protein: number; carbs: number; fat: number };
  updatedAt: string;
};
export type FoodInput = Omit<FoodLog, 'id' | 'date' | 'updatedAt'>;

function validLog(value: unknown): value is FoodLog {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<FoodLog>;
  const nutrients = item.per100;
  return typeof item.id === 'string'
    && typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    && typeof item.name === 'string' && item.name.trim().length > 0
    && ['breakfast', 'lunch', 'dinner', 'snack'].includes(String(item.meal))
    && typeof item.grams === 'number' && Number.isFinite(item.grams) && item.grams > 0
    && !!nutrients && [nutrients.kcal, nutrients.protein, nutrients.carbs, nutrients.fat].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0);
}

export async function readFoodLogs(): Promise<FoodLog[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(validLog) : [];
  } catch {
    return [];
  }
}

async function writeFoodLogs(items: FoodLog[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
}

export async function addFoodLog(date: string, input: FoodInput): Promise<FoodLog> {
  const items = await readFoodLogs();
  const log: FoodLog = { ...input, id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, date, updatedAt: new Date().toISOString() };
  await writeFoodLogs([log, ...items]);
  return log;
}

export async function updateFoodLog(id: string, input: FoodInput): Promise<void> {
  const items = await readFoodLogs();
  const found = items.some((item) => item.id === id);
  if (!found) throw new Error('Запись питания больше не найдена.');
  await writeFoodLogs(items.map((item) => item.id === id ? { ...item, ...input, updatedAt: new Date().toISOString() } : item));
}

export async function removeFoodLog(id: string): Promise<void> {
  const items = await readFoodLogs();
  await writeFoodLogs(items.filter((item) => item.id !== id));
}

export function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function totalsFor(logs: FoodLog[]) {
  return logs.reduce((sum, item) => {
    const multiplier = item.grams / 100;
    return {
      kcal: sum.kcal + item.per100.kcal * multiplier,
      protein: sum.protein + item.per100.protein * multiplier,
      carbs: sum.carbs + item.per100.carbs * multiplier,
      fat: sum.fat + item.per100.fat * multiplier,
    };
  }, { kcal: 0, protein: 0, carbs: 0, fat: 0 });
}
