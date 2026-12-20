// Автономный режим (APK): те же операции, что у серверных маршрутов /api/*,
// но данные лежат в localStorage устройства. Сервер и сеть не нужны.
// Включается на этапе сборки переменной NEXT_PUBLIC_LOCAL_DATA=1.
import { coachReply } from "@/lib/coach";
import type { Meal, Measurement, Notif, Profile, Session } from "@/lib/store";

export const LOCAL = process.env.NEXT_PUBLIC_LOCAL_DATA === "1";

const KEY = "fitapp.db.v1";
const CATEGORIES = ["training", "nutrition", "progress", "coach", "system"];

type DB = {
  profile: Profile;
  sessions: Session[];
  meals: Meal[];
  measurements: Measurement[];
  notifications: Notif[];
  prefs: Record<string, boolean>;
  seq: number;
};

type Body = Record<string, unknown>;

const today = () => new Date().toISOString().slice(0, 10);
const ru = (n: number) => n.toLocaleString("ru-RU");

// Новое приложение стартует пустым: никаких демонстрационных тренировок и чужих цифр.
function fresh(): DB {
  return {
    profile: {
      id: "me",
      name: "Атлет",
      nickname: "athlete",
      avatar: 0,
      age: 28,
      heightCm: 180,
      weightKg: 78,
      goal: "balanced",
      experience: "intermediate",
      days: [0, 2, 4],
      muscles: [],
      kcalGoal: 2400,
      onboarded: false,
    },
    sessions: [],
    meals: [],
    measurements: [],
    notifications: [
      {
        id: 1,
        category: "system",
        title: "FitApp установлен",
        body: "Данные хранятся на этом устройстве. История и прогресс появятся после первой тренировки.",
        href: "/workouts",
        read: false,
        createdAt: new Date().toISOString(),
      },
    ],
    prefs: Object.fromEntries(CATEGORIES.map((c) => [c, true])),
    seq: 1,
  };
}

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const db = JSON.parse(raw) as DB;
      if (db && db.profile && Array.isArray(db.sessions)) return db;
    }
  } catch {
    /* повреждённые данные — начинаем с чистого состояния */
  }
  const db = fresh();
  save(db);
  return db;
}

function save(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    throw new Error("Не удалось сохранить данные на устройстве");
  }
}

const view = (db: DB) => ({
  profile: db.profile,
  sessions: [...db.sessions].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
  meals: [...db.meals].sort((a, b) => b.id - a.id),
  measurements: [...db.measurements].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
  notifications: [...db.notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id),
  prefs: db.prefs,
});

function pushNotif(db: DB, n: Pick<Notif, "category" | "title" | "body" | "href">) {
  db.notifications.push({ ...n, id: ++db.seq, read: false, createdAt: new Date().toISOString() });
}

export function localState() {
  return view(load());
}

export function localPost(url: string, body: unknown): unknown {
  const b = (body ?? {}) as Body;
  const db = load();

  if (url === "/api/notifications") {
    const id = Number(b.id);
    if (b.action === "read") {
      db.notifications = db.notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    } else if (b.action === "readAll") {
      db.notifications = db.notifications.map((n) => ({ ...n, read: true }));
    } else if (b.action === "delete") {
      db.notifications = db.notifications.filter((n) => n.id !== id);
    } else if (b.action === "prefs" && typeof b.category === "string") {
      db.prefs = { ...db.prefs, [b.category]: Boolean(b.enabled) };
    } else {
      throw new Error("unknown action");
    }
    save(db);
    const v = view(db);
    return { notifications: v.notifications, prefs: v.prefs };
  }

  if (url === "/api/session") {
    const exercises = (Array.isArray(b.exercises) ? b.exercises : []) as Session["exercises"];
    if (!exercises.length) throw new Error("пустая тренировка");
    const volumeKg = Math.round(
      exercises.reduce((t, e) => t + e.sets.reduce((s, x) => s + Number(x.weight || 0) * Number(x.reps || 0), 0), 0),
    );
    const prevBest = db.sessions.reduce((m, s) => Math.max(m, s.volumeKg), 0);
    const isRecord = db.sessions.length > 0 && volumeKg > prevBest;
    const title = String(b.title ?? "Full Body");
    const durationMin = Number(b.durationMin ?? 0);

    db.sessions.push({
      id: ++db.seq,
      date: today(),
      day: Number(b.day ?? 0),
      title,
      focus: String(b.focus ?? ""),
      durationMin,
      volumeKg,
      exercises,
    });
    pushNotif(db, {
      category: "training",
      title: "Тренировка завершена",
      body: `${title} · ${durationMin} мин · ${ru(volumeKg)} кг совокупного объёма.`,
      href: "/progress",
    });
    if (isRecord) {
      pushNotif(db, {
        category: "progress",
        title: "Новый личный рекорд объёма",
        body: `${ru(volumeKg)} кг — прошлый лучший результат: ${ru(prevBest)} кг.`,
        href: "/progress",
      });
    }
    save(db);
    return { sessions: view(db).sessions, message: isRecord ? "Рекорд объёма сохранён" : "Тренировка сохранена" };
  }

  if (url === "/api/nutrition") {
    if (b.action === "delete") {
      db.meals = db.meals.filter((m) => m.id !== Number(b.id));
      save(db);
      return { meals: view(db).meals };
    }
    const m = (b.meal ?? null) as Partial<Meal> | null;
    if (!m || !m.name) throw new Error("нет продукта");
    const date = String(m.date || today());
    const kcal = Math.round(Number(m.kcal) || 0);
    const before = db.meals.filter((x) => x.date === date).reduce((s, x) => s + x.kcal, 0);
    db.meals.push({
      id: ++db.seq,
      date,
      slot: String(m.slot || "Перекус"),
      name: String(m.name),
      kcal,
      protein: Math.round(Number(m.protein) || 0),
      carbs: Math.round(Number(m.carbs) || 0),
      fat: Math.round(Number(m.fat) || 0),
    });
    const goal = db.profile.kcalGoal;
    if (date === today() && before < goal && before + kcal >= goal) {
      pushNotif(db, {
        category: "nutrition",
        title: "Дневная цель закрыта",
        body: `${before + kcal} ккал из ${goal}.`,
        href: "/nutrition",
      });
    }
    save(db);
    return { meals: view(db).meals };
  }

  if (url === "/api/profile") {
    const p = { ...db.profile };
    const int = (k: "age" | "heightCm" | "weightKg" | "kcalGoal") => {
      if (b[k] !== undefined && Number.isFinite(Number(b[k]))) p[k] = Math.round(Number(b[k]));
    };
    if (typeof b.name === "string" && b.name.trim()) p.name = b.name.trim().slice(0, 60);
    if (typeof b.nickname === "string" && b.nickname.trim()) p.nickname = b.nickname.trim().slice(0, 60);
    int("age");
    int("heightCm");
    int("weightKg");
    int("kcalGoal");
    if (typeof b.goal === "string") p.goal = b.goal;
    if (typeof b.experience === "string") p.experience = b.experience;
    if (Array.isArray(b.days)) {
      p.days = (b.days as number[]).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).slice(0, 3);
    }
    if (Array.isArray(b.muscles)) {
      p.muscles = (b.muscles as unknown[]).filter((m): m is string => typeof m === "string").slice(0, 3);
    }
    p.onboarded = true;

    // Изменение веса в профиле — это замер: он попадает в график массы тела.
    const lastWeight = view(db).measurements[0]?.weightKg;
    if (p.weightKg !== db.profile.weightKg || lastWeight == null) {
      db.measurements = db.measurements.filter((x) => x.date !== today());
      db.measurements.push({
        id: ++db.seq,
        date: today(),
        weightKg: p.weightKg.toFixed(1),
        chestCm: null,
        waistCm: null,
        armCm: null,
      });
    }
    db.profile = p;
    save(db);
    return { profile: p };
  }

  if (url === "/api/coach") {
    const v = view(db);
    const eaten = v.meals.filter((m) => m.date === today());
    const { reply } = coachReply({
      message: String(b.message ?? ""),
      profile: v.profile,
      sessions: v.sessions,
      kcalToday: eaten.reduce((s, m) => s + m.kcal, 0),
      proteinToday: eaten.reduce((s, m) => s + m.protein, 0),
    });
    return { reply };
  }

  throw new Error(`unknown local route: ${url}`);
}
