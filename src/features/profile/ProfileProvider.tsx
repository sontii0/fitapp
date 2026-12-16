import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isNetworkError } from '../../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { profileErrorMessage } from '../auth/messages';
import { fetchProfile, upsertProfile } from './api';
import { loadProfileCache, saveProfileCache } from './storage';
import type { ProfileRow, ProfileWrite } from './types';

export type ProfileStatus = 'idle' | 'loading' | 'ready' | 'error';
export type SaveResult = { ok: true; profile: ProfileRow } | { ok: false; message: string; offline: boolean };

type ProfileCtx = {
  status: ProfileStatus;
  /** null — строки профиля ещё нет (новый пользователь). */
  profile: ProfileRow | null;
  /** Анкета завершена: все обязательные данные сохранены в Supabase. */
  complete: boolean;
  /** Профиль взят из локального кэша, потому что сервер недоступен. */
  stale: boolean;
  reload: () => Promise<void>;
  save: (patch: ProfileWrite) => Promise<SaveResult>;
};

const Ctx = createContext<ProfileCtx | null>(null);
export const useProfile = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProfile вне ProfileProvider');
  return v;
};

type State = { status: ProfileStatus; profile: ProfileRow | null; stale: boolean };
const IDLE: State = { status: 'idle', profile: null, stale: false };

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const uid = user?.id ?? null;
  const [state, setState] = useState<State>(IDLE);
  const reqId = useRef(0); // отбрасывает ответы, пришедшие после смены пользователя / повторного запроса

  const load = useCallback(async () => {
    if (!uid) { reqId.current++; setState(IDLE); return; }
    const my = ++reqId.current;
    setState((s) => ({ status: 'loading', profile: s.profile?.id === uid ? s.profile : null, stale: false }));
    try {
      const row = await fetchProfile(uid);
      if (my !== reqId.current) return;
      if (row) void saveProfileCache(row);
      setState({ status: 'ready', profile: row, stale: false });
    } catch (e) {
      if (my !== reqId.current) return;
      // Без сети запускаемся из кэша; при любой другой ошибке НЕ предполагаем «новый пользователь».
      const cached = isNetworkError(e) ? await loadProfileCache(uid) : null;
      if (my !== reqId.current) return;
      setState(cached ? { status: 'ready', profile: cached, stale: true } : { status: 'error', profile: null, stale: false });
    }
  }, [uid]);

  useEffect(() => { void load(); }, [load]);

  const save = useCallback<ProfileCtx['save']>(async (patch) => {
    if (!uid) return { ok: false, message: 'Вы не авторизованы.', offline: false };
    try {
      const row = await upsertProfile(uid, patch);
      void saveProfileCache(row);
      setState({ status: 'ready', profile: row, stale: false });
      return { ok: true, profile: row };
    } catch (e) {
      return { ok: false, message: profileErrorMessage(e), offline: isNetworkError(e) };
    }
  }, [uid]);

  const value = useMemo<ProfileCtx>(() => ({
    ...state, complete: state.profile?.onboarding_completed_at != null, reload: load, save,
  }), [state, load, save]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
