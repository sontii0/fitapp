import AsyncStorage from '@react-native-async-storage/async-storage';
import { localDateKey } from './nutrition';

const KEY = 'fitapp.measurements.v1';
export type BodyMeasurement = { id: string; date: string; weightKg: number; updatedAt: string };

function isMeasurement(value: unknown): value is BodyMeasurement {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<BodyMeasurement>;
  return typeof item.id === 'string' && typeof item.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.date)
    && typeof item.weightKg === 'number' && Number.isFinite(item.weightKg) && item.weightKg > 0 && item.weightKg <= 300
    && typeof item.updatedAt === 'string';
}

export async function readMeasurements(): Promise<BodyMeasurement[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isMeasurement).sort((a, b) => a.date.localeCompare(b.date)) : [];
  } catch { return []; }
}

async function write(items: BodyMeasurement[]) { await AsyncStorage.setItem(KEY, JSON.stringify(items)); }

export async function saveMeasurement(date: string, weightKg: number): Promise<void> {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 300) throw new Error('Вес должен быть больше 0 и не выше 300 кг.');
  const items = await readMeasurements();
  const existing = items.find((item) => item.date === date);
  const measurement: BodyMeasurement = {
    id: existing?.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date, weightKg, updatedAt: new Date().toISOString(),
  };
  await write(existing ? items.map((item) => item.id === existing.id ? measurement : item) : [...items, measurement]);
}

export async function updateMeasurement(id: string, weightKg: number): Promise<void> {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg > 300) throw new Error('Вес должен быть больше 0 и не выше 300 кг.');
  const items = await readMeasurements();
  if (!items.some((item) => item.id === id)) throw new Error('Измерение больше не найдено.');
  await write(items.map((item) => item.id === id ? { ...item, weightKg, updatedAt: new Date().toISOString() } : item));
}

export async function deleteMeasurement(id: string): Promise<void> {
  const items = await readMeasurements();
  await write(items.filter((item) => item.id !== id));
}

export function measurementsForPeriod(items: BodyMeasurement[], period: 7 | 30 | 90 | 'all', now = new Date()): BodyMeasurement[] {
  const start = period === 'all' ? '0000-01-01' : localDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - period + 1));
  const end = localDateKey(now);
  return items.filter((item) => item.date >= start && item.date <= end).sort((a, b) => a.date.localeCompare(b.date));
}
