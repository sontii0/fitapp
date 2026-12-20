import AsyncStorage from '@react-native-async-storage/async-storage';

const ITEMS_KEY = 'fitapp.notifications.v1';
const SETTINGS_KEY = 'fitapp.notification-settings.v1';
export type NotificationTarget = 'workouts' | 'progress' | 'nutrition' | 'profile';
export type AppNotification = {
  id: string;
  type: 'workout_completed';
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  target: NotificationTarget;
};
export type NotificationSettings = { workoutCompleted: boolean };
export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = { workoutCompleted: true };
export type WorkoutEvent = { id: string; title: string; finishedAt: string; completedSets: number };

export function buildWorkoutNotification(event: WorkoutEvent, settings: NotificationSettings): AppNotification | null {
  if (!settings.workoutCompleted) return null;
  return {
    id: `workout-completed:${event.id}`,
    type: 'workout_completed',
    title: 'Тренировка завершена',
    body: `${event.title} · ${event.completedSets} выполненных подходов`,
    createdAt: event.finishedAt,
    readAt: null,
    target: 'workouts',
  };
}

function validNotification(value: unknown): value is AppNotification {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<AppNotification>;
  return typeof item.id === 'string' && item.type === 'workout_completed'
    && typeof item.title === 'string' && typeof item.body === 'string'
    && typeof item.createdAt === 'string' && (item.readAt === null || typeof item.readAt === 'string')
    && ['workouts', 'progress', 'nutrition', 'profile'].includes(String(item.target));
}

export async function readNotifications(): Promise<AppNotification[]> {
  const raw = await AsyncStorage.getItem(ITEMS_KEY);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(validNotification).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)) : [];
  } catch { return []; }
}

async function writeNotifications(items: AppNotification[]) {
  await AsyncStorage.setItem(ITEMS_KEY, JSON.stringify(items.slice(0, 500)));
}

export async function addWorkoutNotification(event: WorkoutEvent): Promise<void> {
  const settings = await readNotificationSettings();
  const notice = buildWorkoutNotification(event, settings);
  if (!notice) return;
  const items = await readNotifications();
  if (items.some((item) => item.id === notice.id)) return;
  await writeNotifications([notice, ...items]);
}

export async function markNotificationRead(id: string): Promise<void> {
  const items = await readNotifications();
  const readAt = new Date().toISOString();
  await writeNotifications(items.map((item) => item.id === id && !item.readAt ? { ...item, readAt } : item));
}

export async function markAllNotificationsRead(): Promise<void> {
  const items = await readNotifications();
  const readAt = new Date().toISOString();
  await writeNotifications(items.map((item) => item.readAt ? item : { ...item, readAt }));
}

export async function deleteNotification(id: string): Promise<void> {
  const items = await readNotifications();
  await writeNotifications(items.filter((item) => item.id !== id));
}

export async function readNotificationSettings(): Promise<NotificationSettings> {
  const raw = await AsyncStorage.getItem(SETTINGS_KEY);
  if (!raw) return DEFAULT_NOTIFICATION_SETTINGS;
  try {
    const value = JSON.parse(raw) as Partial<NotificationSettings>;
    return { workoutCompleted: typeof value.workoutCompleted === 'boolean' ? value.workoutCompleted : true };
  } catch { return DEFAULT_NOTIFICATION_SETTINGS; }
}

export async function saveNotificationSettings(settings: NotificationSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export const countUnreadNotifications = (items: AppNotification[]) => items.reduce((count, item) => count + (item.readAt ? 0 : 1), 0);
