import { cleanup } from 'expo-router/testing-library';
import { boot, has, newBackend } from './support/harness';

jest.mock('../lib/supabase', () => ({
  ...jest.requireActual('../lib/supabase'),
  supabaseConfigured: false,
  getSupabase: () => { throw new Error('не должен вызываться'); },
}));
afterEach(() => cleanup());

test('без настроек Supabase показывается экран настройки, а не фиктивный вход', async () => {
  newBackend();
  await boot();
  expect(has('Supabase не настроен')).toBe(true);
  expect(has('С возвращением')).toBe(false);
  expect(has('Войти')).toBe(false);
});
