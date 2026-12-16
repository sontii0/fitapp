import { screen } from 'expo-router/testing-library';
import { boot, newBackend } from './support/harness';

jest.mock('../lib/supabase', () => ({
  ...jest.requireActual('../lib/supabase'),
  supabaseConfigured: true,
  getSupabase: () => global.__backend.client,
}));

test('без сессии открывается экран входа', async () => {
  newBackend();
  await boot();
  expect(screen.getByText('С возвращением')).toBeTruthy();
});
