import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { createFakeBackend, type FakeBackend } from './fakeSupabase';

declare global { var __backend: FakeBackend; }

export const newBackend = () => (global.__backend = createFakeBackend());
export const be = () => global.__backend;

/** Прокручивает таймеры и промисы, пока приложение «успокоится». */
export async function settle(ms = 1800) {
  for (let i = 0; i < 12; i++) await act(async () => { jest.advanceTimersByTime(ms / 12); await Promise.resolve(); });
}
/** Запускает настоящее приложение (src/app) с тестовым сервером вместо Supabase. */
export async function boot(initialUrl = '/') {
  const r = await renderRouter('./src/app', { initialUrl });
  await settle();
  return r;
}
export const press = async (label: string) => { await fireEvent.press(screen.getByLabelText(label)); await settle(); };
export const type = async (label: string, value: string) => { await fireEvent.changeText(screen.getByLabelText(label), value); await settle(200); };
export const has = (t: string | RegExp) => !!screen.queryByText(t);

export const FULL_PROFILE = {
  display_name: 'Олег', age: 41, sex: 'male', height_cm: 183, weight_kg: 90.5, target_weight_kg: null, goal: 'strength',
  experience: 'advanced', location: 'gym', workouts_per_week: 5, session_minutes: 60, equipment: ['barbell', 'bench'],
  weight_unit: 'kg', height_unit: 'cm', distance_unit: 'km', onboarding_completed_at: '2026-01-01T00:00:00Z',
};
