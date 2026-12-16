// Доступ к таблице public.profiles. Защита данных обеспечивается RLS на сервере (supabase/02_profile_onboarding.sql);
// фильтр по id здесь — дополнительный, а не единственный барьер.
import { getSupabase } from '../../lib/supabase';
import type { ProfileRow, ProfileWrite } from './types';

export class ApiError extends Error {
  constructor(message: string, public status?: number, public code?: string) { super(message); this.name = 'ApiError'; }
}

export async function fetchProfile(uid: string): Promise<ProfileRow | null> {
  const { data, error, status } = await getSupabase().from('profiles').select('*').eq('id', uid).maybeSingle();
  if (error) throw new ApiError(error.message, status, error.code);
  return data ? normalize(data as ProfileRow) : null;
}

/** upsert: работает и для пользователей, у которых строка не успела создаться триггером. */
export async function upsertProfile(uid: string, patch: ProfileWrite): Promise<ProfileRow> {
  const { data, error, status } = await getSupabase()
    .from('profiles').upsert({ id: uid, ...patch }, { onConflict: 'id' }).select('*').single();
  if (error) throw new ApiError(error.message, status, error.code);
  return normalize(data as ProfileRow);
}

const normalize = (r: ProfileRow): ProfileRow => ({ ...r, equipment: Array.isArray(r.equipment) ? r.equipment : [] });
