"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LOCAL, localPost, localState } from "@/lib/local-api";
import { SNAP } from "@/lib/motion";

export type Notif = {
  id: number;
  category: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
};

export type Profile = {
  id: string;
  name: string;
  nickname: string;
  avatar: number;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: string;
  experience: string;
  days: number[];
  muscles: string[];
  kcalGoal: number;
  onboarded: boolean;
};

export type Session = {
  id: number;
  date: string;
  day: number;
  title: string;
  focus: string;
  durationMin: number;
  volumeKg: number;
  exercises: { name: string; part: string; sets: { weight: number; reps: number }[] }[];
};

export type Meal = { id: number; date: string; slot: string; name: string; kcal: number; protein: number; carbs: number; fat: number };
export type Measurement = { id: number; date: string; weightKg: string | null; chestCm: string | null; waistCm: string | null; armCm: string | null };

type State = {
  profile: Profile | null;
  sessions: Session[];
  meals: Meal[];
  measurements: Measurement[];
  notifications: Notif[];
  prefs: Record<string, boolean>;
  loading: boolean;
  error: string | null;
};

type Ctx = State & {
  unread: number;
  toast: string | null;
  notify: (msg: string) => void;
  markRead: (id: number) => Promise<void>;
  markAllRead: () => Promise<void>;
  removeNotif: (id: number) => Promise<void>;
  togglePref: (category: string, enabled: boolean) => Promise<void>;
  logSession: (payload: {
    day: number;
    title: string;
    focus: string;
    durationMin: number;
    exercises: { name: string; part: string; sets: { weight: number; reps: number }[] }[];
  }) => Promise<void>;
  addMeal: (m: { date: string; slot: string; name: string; kcal: number; protein: number; carbs: number; fat: number }) => Promise<void>;
  removeMeal: (id: number) => Promise<void>;
  saveProfile: (p: Partial<Profile>) => Promise<void>;
  askCoach: (message: string) => Promise<string>;
  reload: () => Promise<void>;
};

const AppCtx = createContext<Ctx | null>(null);

async function post<T>(url: string, body: unknown): Promise<T> {
  // Автономная сборка (APK): данные на устройстве, сервер не нужен.
  if (LOCAL) return localPost(url, body) as T;
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) throw new Error(`request failed: ${res.status} ${url}`);
  return res.json() as Promise<T>;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({
    profile: null,
    sessions: [],
    meals: [],
    measurements: [],
    notifications: [],
    prefs: {},
    loading: true,
    error: null,
  });
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const reload = useCallback(async () => {
    try {
      let data;
      if (LOCAL) {
        data = localState();
      } else {
        const res = await fetch("/api/state");
        if (!res.ok) throw new Error(String(res.status));
        data = await res.json();
      }
      setState({ ...data, loading: false, error: null });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : "Ошибка загрузки" }));
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const patchNotif = (notifications: Notif[], prefs?: Record<string, boolean>) =>
    setState((s) => ({ ...s, notifications, ...(prefs ? { prefs } : {}) }));

  const api: Ctx = {
    ...state,
    unread: state.notifications.filter((n) => !n.read).length,
    toast,
    notify,
    reload,
    markRead: async (id) => {
      const local = state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
      patchNotif(local);
      try {
        const r = await post<{ notifications: Notif[] }>("/api/notifications", { action: "read", id });
        patchNotif(r.notifications);
      } catch {
        patchNotif(state.notifications);
        notify("Не удалось сохранить");
      }
    },
    markAllRead: async () => {
      patchNotif(state.notifications.map((n) => ({ ...n, read: true })));
      const r = await post<{ notifications: Notif[] }>("/api/notifications", { action: "readAll" });
      patchNotif(r.notifications);
      notify("Все уведомления прочитаны");
    },
    removeNotif: async (id) => {
      const local = state.notifications.filter((n) => n.id !== id);
      patchNotif(local);
      const r = await post<{ notifications: Notif[] }>("/api/notifications", { action: "delete", id });
      patchNotif(r.notifications);
    },
    togglePref: async (category, enabled) => {
      const local = { ...state.prefs, [category]: enabled };
      setState((s) => ({ ...s, prefs: local }));
      const r = await post<{ notifications: Notif[]; prefs: Record<string, boolean> }>("/api/notifications", {
        action: "prefs",
        category,
        enabled,
      });
      patchNotif(r.notifications, r.prefs);
    },
    logSession: async (payload) => {
      const r = await post<{ sessions: Session[]; message?: string }>("/api/session", payload);
      setState((s) => ({ ...s, sessions: r.sessions }));
      // Тренировка порождает уведомления — подтягиваем их сразу, а не после перезапуска
      void reload();
      if (r.message) notify(r.message);
    },
    addMeal: async (m) => {
      const r = await post<{ meals: Meal[]; message?: string }>("/api/nutrition", { action: "add", meal: m });
      setState((s) => ({ ...s, meals: r.meals }));
      void reload();
      if (r.message) notify(r.message);
    },
    removeMeal: async (id) => {
      const r = await post<{ meals: Meal[] }>("/api/nutrition", { action: "delete", id });
      setState((s) => ({ ...s, meals: r.meals }));
    },
    saveProfile: async (p) => {
      const r = await post<{ profile: Profile }>("/api/profile", p);
      setState((s) => ({ ...s, profile: r.profile }));
      // Изменение веса создаёт замер — обновляем раздел прогресса
      void reload();
      notify("Профиль сохранён");
    },
    askCoach: async (message) => {
      const r = await post<{ reply: string }>("/api/coach", { message });
      return r.reply;
    },
  };

  return (
    <AppCtx.Provider value={api}>
      {children}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={SNAP}
            className="pointer-events-none fixed bottom-[104px] left-1/2 z-[80] -translate-x-1/2 rounded-full border border-white/10 bg-anthracite/95 px-4 py-2.5 text-[13px] text-bone shadow-[0_18px_50px_rgba(0,0,0,0.6)] backdrop-blur-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </AppCtx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}

export const todayISO = () => new Date().toISOString().slice(0, 10);
