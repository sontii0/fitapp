import * as Linking from 'expo-linking';
import type { Session, User } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getSupabase, supabaseConfigured } from '../../lib/supabase';
import { clearUserData } from '../profile/storage';
import { authErrorMessage } from './messages';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn' | 'misconfigured';
export type AuthResult = { ok: true; needsConfirmation?: boolean } | { ok: false; message: string; code: string };

type AuthCtx = {
  status: AuthStatus;
  session: Session | null;
  user: User | null;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  resendConfirmation: (email: string) => Promise<AuthResult>;
  exchangeCode: (code: string) => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
};

const Ctx = createContext<AuthCtx | null>(null);
export const useAuth = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth вне AuthProvider');
  return v;
};

const redirectUrl = () => Linking.createURL('auth/callback');
const normEmail = (e: string) => e.trim().toLowerCase();
const fail = (e: unknown): AuthResult => ({ ok: false, ...authErrorMessage(e as never) });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ status: AuthStatus; session: Session | null }>({
    status: supabaseConfigured ? 'loading' : 'misconfigured', session: null,
  });

  useEffect(() => {
    if (!supabaseConfigured) return;
    const sb = getSupabase();
    let alive = true;
    const apply = (session: Session | null) =>
      alive && setState(session ? { status: 'signedIn', session } : { status: 'signedOut', session: null });
    // В колбэке onAuthStateChange нельзя await-ить вызовы Supabase — только менять состояние.
    const { data } = sb.auth.onAuthStateChange((_event, session) => apply(session));
    sb.auth.getSession().then(
      ({ data: d }) => { if (alive) setState((s) => (s.status === 'loading' ? (d.session ? { status: 'signedIn', session: d.session } : { status: 'signedOut', session: null }) : s)); },
      () => { if (alive) setState((s) => (s.status === 'loading' ? { status: 'signedOut', session: null } : s)); },
    );
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);

  const signIn = useCallback<AuthCtx['signIn']>(async (email, password) => {
    try {
      const { error } = await getSupabase().auth.signInWithPassword({ email: normEmail(email), password });
      return error ? fail(error) : { ok: true };
    } catch (e) { return fail(e); }
  }, []);

  const signUp = useCallback<AuthCtx['signUp']>(async (email, password) => {
    try {
      const { data, error } = await getSupabase().auth.signUp({
        email: normEmail(email), password, options: { emailRedirectTo: redirectUrl() },
      });
      if (error) return fail(error);
      // Supabase при включённом подтверждении почты не сообщает об уже занятом email ошибкой, а возвращает «пустую» личность.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
        return fail({ code: 'user_already_exists' });
      return { ok: true, needsConfirmation: !data.session };
    } catch (e) { return fail(e); }
  }, []);

  const resendConfirmation = useCallback<AuthCtx['resendConfirmation']>(async (email) => {
    try {
      const { error } = await getSupabase().auth.resend({ type: 'signup', email: normEmail(email), options: { emailRedirectTo: redirectUrl() } });
      return error ? fail(error) : { ok: true };
    } catch (e) { return fail(e); }
  }, []);

  const exchangeCode = useCallback<AuthCtx['exchangeCode']>(async (code) => {
    try {
      const { error } = await getSupabase().auth.exchangeCodeForSession(code);
      return error ? fail(error) : { ok: true };
    } catch (e) { return fail(e); }
  }, []);

  const uid = state.session?.user.id;
  const signOut = useCallback<AuthCtx['signOut']>(async () => {
    try {
      // scope: 'local' удаляет сессию с устройства сразу, не завися от сети.
      const { error } = await getSupabase().auth.signOut({ scope: 'local' });
      if (uid) await clearUserData(uid); // черновик и кэш профиля не остаются на устройстве
      return error ? fail(error) : { ok: true };
    } catch (e) { return fail(e); }
  }, [uid]);

  const value = useMemo<AuthCtx>(() => ({
    status: state.status, session: state.session, user: state.session?.user ?? null,
    signIn, signUp, resendConfirmation, exchangeCode, signOut,
  }), [state, signIn, signUp, resendConfirmation, exchangeCode, signOut]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
