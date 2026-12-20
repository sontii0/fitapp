// FitApp (RN) — локальное хранилище уведомлений + настройки категорий.
// Уведомления создаются ТОЛЬКО из реальных событий (план, журнал, питание),
// модель готова к push через Expo Notifications + серверную отправку.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DAYS, type Profile } from '../profile/model';
import { buildPlan } from './exercises';
import { calcTargets, getFoodEntries, getWorkoutLogs, todayKey } from './store';

export type NotifCategory = 'workout' | 'nutrition' | 'progress' | 'coach' | 'system';
export type AppNotification = {
  id: string;
  category: NotifCategory;
  title: string;
  body: string;
  route: string;
  icon: string; // ключ иконки (см. экран уведомлений)
  isRead: boolean;
  createdAt: number;
};
export type NotifSettings = Record<NotifCategory, boolean>;

const KEY = 'fitapp_notifications_v1';
const SETTINGS_KEY = 'fitapp_notification_settings_v1';

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

async function load<T>(k: string, fb: T): Promise<T> {
  try {
    const r = await AsyncStorage.getItem(k);
    return r ? (JSON.parse(r) as T) : fb;
  } catch {
    return fb;
  }
}

export async function listNotifications(): Promise<AppNotification[]> {
  const list = await load<AppNotification[]>(KEY, []);
  return [...list].sort((a, b) => b.createdAt - a.createdAt);
}
export async function getUnreadCount(): Promise<number> {
  return (await listNotifications()).filter((n) => !n.isRead).length;
}
export async function markRead(id: string): Promise<void> {
  const l = await load<AppNotification[]>(KEY, []);
  await AsyncStorage.setItem(KEY, JSON.stringify(l.map((n) => (n.id === id ? { ...n, isRead: true } : n))));
}
export async function markAllRead(): Promise<void> {
  const l = await load<AppNotification[]>(KEY, []);
  await AsyncStorage.setItem(KEY, JSON.stringify(l.map((n) => ({ ...n, isRead: true }))));
}
export async function removeNotification(id: string): Promise<void> {
  const l = await load<AppNotification[]>(KEY, []);
  await AsyncStorage.setItem(KEY, JSON.stringify(l.filter((n) => n.id !== id)));
}
export async function getSettings(): Promise<NotifSettings> {
  return load<NotifSettings>(SETTINGS_KEY, { workout: true, nutrition: true, progress: true, coach: true, system: true });
}
export async function saveSettings(p: Partial<NotifSettings>): Promise<NotifSettings> {
  const s = { ...(await getSettings()), ...p };
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  return s;
}

/** Первичная инициализация: только реальные события профиля и журнала. */
export async function seedNotificationsIfEmpty(p: Profile): Promise<void> {
  if (await AsyncStorage.getItem(KEY)) return;
  const plan = buildPlan(p);
  const todayIdx = (new Date().getDay() + 6) % 7;
  const nextDay = plan.days.find((d) => d.day >= todayIdx) ?? plan.days[0];
  const logs = await getWorkoutLogs();
  const foods = await getFoodEntries();
  const t = calcTargets(p);
  const kcalToday = foods.filter((f) => f.date === todayKey()).reduce((s, f) => s + f.kcal, 0);
  const last = logs[0];
  const n = Date.now();
  const items: AppNotification[] = [
    {
      id: uid(), category: 'workout', icon: 'dumbbell', route: '/workouts', isRead: false, createdAt: n - 2 * 3600_000,
      title: `${nextDay.day === todayIdx ? 'Сегодня' : `Следующая · ${DAYS[nextDay.day]}`} · Full Body`,
      body: `${nextDay.focus.replace('Приоритет: ', 'Акцент: ')} — ${nextDay.exercises.length} упражнений, ~${nextDay.minutes} мин. Откройте программу и начните сессию.`,
    },
    ...(last
      ? [{
          id: uid(), category: 'workout' as const, icon: 'check', route: '/progress', isRead: false, createdAt: n - 5 * 3600_000,
          title: 'Тренировка завершена',
          body: `${last.focus.replace('Приоритет: ', 'Акцент: ')} — ${last.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0)} подходов, тоннаж ${Math.round(last.totalVolume)} кг.`,
        } as AppNotification]
      : []),
    {
      id: uid(), category: 'progress', icon: 'trending', route: '/progress', isRead: true, createdAt: n - 8 * 3600_000,
      title: 'История обновлена',
      body: `В журнале тренировок: ${logs.length}. Сегодня записано ${kcalToday} из ${t.kcal} ккал.`,
    },
    {
      id: uid(), category: 'coach', icon: 'sparkles', route: '/coach', isRead: true, createdAt: n - 26 * 3600_000,
      title: 'Заметка AI-тренера',
      body: 'Приоритетные группы получают достаточно прямого объёма. Следите за сном и белком после тренировки.',
    },
    {
      id: uid(), category: 'nutrition', icon: 'apple', route: '/nutrition', isRead: true, createdAt: n - 32 * 3600_000,
      title: 'Напоминание о питании',
      body: `Норма по профилю: ${t.kcal} ккал (Б ${t.protein} · Ж ${t.fat} · У ${t.carbs} г). Сегодня записано: ${kcalToday} ккал.`,
    },
    {
      id: uid(), category: 'system', icon: 'info', route: '/profile', isRead: true, createdAt: n - 3 * 86400_000,
      title: 'Добро пожаловать в FitApp',
      body: 'Категории уведомлений настраиваются по шестерёнке на этом экране. Архитектура готова к push через Expo Notifications.',
    },
  ];
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
}
