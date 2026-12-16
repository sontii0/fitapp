// Тестовый двойник Supabase для проверки сценариев приложения БЕЗ сети.
// Моделирует: пользователей и сессии, подтверждение почты, таблицу profiles с изоляцией по владельцу (как RLS) и обрывы сети.
// Реальную работу политик RLS проверяют SQL-тесты (supabase/tests) на настоящем Postgres.
type Row = Record<string, any>;
type Listener = (event: string, session: any) => void;

export function createFakeBackend() {
  const users = new Map<string, { id: string; email: string; password: string; confirmed: boolean }>();
  const profiles = new Map<string, Row>();
  const listeners = new Set<Listener>();
  const codes = new Map<string, string>(); // code → user id
  const state = { session: null as any, offline: false, requireConfirmation: true, seq: 0, calls: { upsert: [] as Row[], select: 0 } };

  const emptyProfile = (id: string): Row => ({
    id, display_name: null, age: null, sex: null, height_cm: null, weight_kg: null, target_weight_kg: null, goal: null,
    experience: null, location: null, workouts_per_week: null, session_minutes: null, equipment: [], weight_unit: 'kg',
    height_unit: 'cm', distance_unit: 'km', onboarding_completed_at: null, created_at: 'now', updated_at: 'now',
  });
  const net = () => { if (state.offline) { const e: any = new Error('TypeError: Network request failed'); e.status = 0; throw e; } };
  const netErr = { message: 'TypeError: Network request failed', status: 0, name: 'AuthRetryableFetchError' };
  const emit = (event: string) => listeners.forEach((l) => l(event, state.session));
  const makeSession = (u: { id: string; email: string }) => ({ access_token: `t${++state.seq}`, refresh_token: 'r', user: { id: u.id, email: u.email, identities: [{}] } });

  const auth = {
    onAuthStateChange(cb: Listener) {
      listeners.add(cb);
      setTimeout(() => cb('INITIAL_SESSION', state.session), 0);
      return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
    },
    async getSession() { return { data: { session: state.session }, error: null }; },
    async signInWithPassword({ email, password }: Row) {
      if (state.offline) return { data: {}, error: netErr };
      const u = [...users.values()].find((x) => x.email === email);
      if (!u || u.password !== password) return { data: {}, error: { code: 'invalid_credentials', message: 'Invalid login credentials', status: 400 } };
      if (!u.confirmed) return { data: {}, error: { code: 'email_not_confirmed', message: 'Email not confirmed', status: 400 } };
      state.session = makeSession(u); emit('SIGNED_IN');
      return { data: { session: state.session }, error: null };
    },
    async signUp({ email, password }: Row) {
      if (state.offline) return { data: {}, error: netErr };
      if ([...users.values()].some((x) => x.email === email)) return { data: { user: { identities: [] }, session: null }, error: null };
      const id = `user-${users.size + 1}`;
      users.set(id, { id, email, password, confirmed: !state.requireConfirmation });
      profiles.set(id, emptyProfile(id)); // триггер handle_new_user
      if (state.requireConfirmation) return { data: { user: { id, identities: [{}] }, session: null }, error: null };
      state.session = makeSession({ id, email }); emit('SIGNED_IN');
      return { data: { user: { id, identities: [{}] }, session: state.session }, error: null };
    },
    async resend() { return state.offline ? { error: netErr } : { error: null }; },
    async exchangeCodeForSession(code: string) {
      const id = codes.get(code);
      if (!id) return { data: {}, error: { code: 'validation_failed', message: 'invalid code', status: 400 } };
      const u = users.get(id)!; u.confirmed = true;
      state.session = makeSession(u); emit('SIGNED_IN');
      return { data: { session: state.session }, error: null };
    },
    async signOut() { state.session = null; emit('SIGNED_OUT'); return { error: null }; },
    startAutoRefresh() {}, stopAutoRefresh() {},
  };

  // Мини-реализация PostgREST: доступ только к строке владельца (аналог RLS).
  const owner = () => state.session?.user.id as string | undefined;
  const from = (table: string) => {
    if (table !== 'profiles') throw new Error(`unexpected table ${table}`);
    let filterId: string | undefined; let upsertRow: Row | undefined;
    const b: any = {
      select() { return b; },
      eq(_c: string, v: string) { filterId = v; return b; },
      upsert(row: Row) { upsertRow = row; return b; },
      async maybeSingle() {
        state.calls.select++;
        try { net(); } catch (e: any) { return { data: null, error: { message: e.message, status: 0 }, status: 0 }; }
        const me = owner();
        const row = me && filterId === me ? profiles.get(me) : undefined; // чужую строку не увидеть
        return { data: row ?? null, error: null, status: 200 };
      },
      async single() {
        try { net(); } catch (e: any) { return { data: null, error: { message: e.message, status: 0 }, status: 0 }; }
        const me = owner();
        if (!upsertRow || !me || upsertRow.id !== me) return { data: null, error: { message: 'new row violates row-level security policy', code: '42501' }, status: 403 };
        state.calls.upsert.push(upsertRow);
        const merged = { ...(profiles.get(me) ?? emptyProfile(me)), ...upsertRow, updated_at: 'later' };
        profiles.set(me, merged);
        return { data: merged, error: null, status: 200 };
      },
    };
    return b;
  };

  return {
    state, users, profiles, codes,
    client: { auth, from },
    /** Создаёт подтверждённого пользователя (опционально с уже заполненным профилем). */
    seedUser(email: string, password: string, profile?: Row) {
      const id = `user-${users.size + 1}`;
      users.set(id, { id, email, password, confirmed: true });
      profiles.set(id, { ...emptyProfile(id), ...profile });
      return id;
    },
    signInDirect(id: string) { const u = users.get(id)!; state.session = makeSession(u); },
  };
}
export type FakeBackend = ReturnType<typeof createFakeBackend>;
