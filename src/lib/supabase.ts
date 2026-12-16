// Единственная точка создания клиента Supabase. Настройки берутся из EXPO_PUBLIC_* (см. .env.example).
// Если они не заданы, клиент НЕ создаётся и приложение показывает экран настройки — без фиктивной авторизации.
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

// Обращение к process.env.EXPO_PUBLIC_* должно быть буквальным: Expo подставляет значения при сборке бандла.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';

export const supabaseConfigured = /^https:\/\/[^\s/]+/.test(url) && key.length > 20;

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!supabaseConfigured) throw new Error('Supabase не настроен: задайте EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY');
  if (!client) {
    client = createClient(url, key, {
      auth: {
        storage: AsyncStorage,       // сессия переживает перезапуск приложения
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,   // ссылки обрабатывает expo-router (auth/callback)
        flowType: 'pkce',
      },
    });
    // Обновление токена только пока приложение на экране (рекомендация Supabase для React Native).
    const sync = (s: string | null | undefined) => { if (s === 'active') client?.auth.startAutoRefresh(); else client?.auth.stopAutoRefresh(); };
    sync(AppState.currentState);
    AppState.addEventListener('change', sync);
  }
  return client;
}

/** Ошибка сети (нет интернета, таймаут), а не отказ сервера. */
export function isNetworkError(e: unknown): boolean {
  const o = e as { message?: string; status?: number; name?: string } | null;
  if (!o) return false;
  return o.status === 0 || o.name === 'AuthRetryableFetchError' || /network request failed|failed to fetch|timeout|network/i.test(o.message ?? '');
}
