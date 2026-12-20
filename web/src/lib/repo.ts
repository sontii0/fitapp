import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  achievements,
  bodyLogs,
  chatMessages,
  foodEntries,
  notificationSettings,
  notifications,
  profiles,
  weightEntries,
  workoutSessions,
} from "@/db/schema";
import { buildPlan } from "@/lib/domain/exercises";
import { GROUPS, MUSCLES, type Profile } from "@/lib/domain/model";
import { FOOD_CATALOG, calcTargets } from "@/lib/domain/nutrition";
import type {
  AchievementDTO,
  BodyLogDTO,
  ChatDTO,
  FoodDTO,
  LoggedExercise,
  NotifCategory,
  NotifDTO,
  NotifSettingsDTO,
  PR,
  ProfileDTO,
  SessionDTO,
  WeightDTO,
} from "@/lib/types";
import { addDays, clamp, dayKey, fmtInt } from "@/lib/utils";

const USER = "me";
const iso = (d: Date | string | null | undefined): string | null =>
  d == null ? null : d instanceof Date ? d.toISOString() : new Date(d).toISOString();
const num = (v: unknown, fallback = 0): number => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) ? n : fallback;
};

/* ───────────────────────── mappers ───────────────────────── */

type ProfileRow = typeof profiles.$inferSelect;
type SessionRow = typeof workoutSessions.$inferSelect;
type FoodRow = typeof foodEntries.$inferSelect;
type WeightRow = typeof weightEntries.$inferSelect;
type BodyRow = typeof bodyLogs.$inferSelect;
type NotifRow = typeof notifications.$inferSelect;
type ChatRow = typeof chatMessages.$inferSelect;
type AchRow = typeof achievements.$inferSelect;

export function mapProfile(r: ProfileRow): ProfileDTO {
  return {
    id: r.id,
    name: r.name,
    nickname: r.nickname,
    avatar: r.avatar,
    age: r.age,
    heightCm: num(r.heightCm, 180),
    weightKg: num(r.weightKg, 80),
    goal: r.goal as ProfileDTO["goal"],
    experience: r.experience as ProfileDTO["experience"],
    days: Array.isArray(r.days) ? (r.days as number[]) : [0, 2, 4],
    muscles: Array.isArray(r.muscles) ? (r.muscles as string[]) : [],
    sleepHours: num(r.sleepHours, 7.5),
    reduceMotion: r.reduceMotion,
  };
}

function mapSession(r: SessionRow): SessionDTO {
  return {
    id: r.id,
    slot: r.slot,
    dayIndex: r.dayIndex,
    dayTitle: r.dayTitle,
    focus: r.focus,
    minutes: r.minutes,
    status: r.status as SessionDTO["status"],
    exercises: (r.exercises as LoggedExercise[]) ?? [],
    doneSets: r.doneSets,
    totalSets: r.totalSets,
    totalVolume: num(r.totalVolume),
    startedAt: iso(r.startedAt),
    finishedAt: iso(r.finishedAt),
  };
}
const mapFood = (r: FoodRow): FoodDTO => ({
  id: r.id,
  entryDate: r.entryDate,
  meal: r.meal,
  name: r.name,
  grams: r.grams,
  kcal: num(r.kcal),
  protein: num(r.protein),
  fat: num(r.fat),
  carbs: num(r.carbs),
});
const mapWeight = (r: WeightRow): WeightDTO => ({ id: r.id, measuredOn: r.measuredOn, kg: num(r.kg) });
const mapBody = (r: BodyRow): BodyLogDTO => ({ id: r.id, kind: r.kind, value: num(r.value), loggedOn: r.loggedOn });
const mapNotif = (r: NotifRow): NotifDTO => ({
  id: r.id,
  category: r.category as NotifCategory,
  title: r.title,
  body: r.body,
  route: r.route,
  icon: r.icon,
  isRead: r.isRead,
  createdAt: iso(r.createdAt) ?? new Date().toISOString(),
});
const mapChat = (r: ChatRow): ChatDTO => ({
  id: r.id,
  role: r.role as ChatDTO["role"],
  content: r.content,
  createdAt: iso(r.createdAt) ?? new Date().toISOString(),
});
const mapAch = (r: AchRow): AchievementDTO => ({
  code: r.code,
  title: r.title,
  description: r.description,
  unlockedAt: iso(r.unlockedAt) ?? new Date().toISOString(),
});

/** Domain Profile consumed by the preserved Full Body generator. */
export function toDomainProfile(p: ProfileDTO): Profile {
  return {
    name: p.name,
    nickname: p.nickname,
    avatar: p.avatar,
    age: p.age,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    goal: p.goal,
    experience: p.experience,
    days: p.days,
    muscles: p.muscles,
  };
}

/* ───────────────────────── seed ───────────────────────── */

let seedPromise: Promise<void> | null = null;
export function ensureSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed().catch((e) => {
      seedPromise = null;
      throw e;
    });
  }
  return seedPromise;
}

function roundWeight(x: number): number {
  return Math.round(x * 2) / 2;
}

function weightFor(name: string, part: string): number {
  const n = name.toLowerCase();
  const has = (...keys: string[]) => keys.some((k) => n.includes(k));
  if (has("жим штанги лёжа")) return 60;
  if (has("наклонной скамье") && has("штанги")) return 50;
  if (has("приседания со штангой")) return 72.5;
  if (has("румынская тяга со штангой")) return 45;
  if (has("тяга штанги в наклоне")) return 40;
  if (has("жим ногами")) return 150;
  if (has("гакк", "ганк")) return 120;
  if (has("смита")) return 40;
  if (has("тяга верхнего блока узким")) return 52;
  if (has("тяга верхнего блока")) return 55;
  if (has("подтягивания в гравитроне")) return 30;
  if (has("горизонтального блока", "упором в грудь")) return 48;
  if (has("тяга гантели одной рукой")) return 24;
  if (has("шраги со штангой")) return 32;
  if (has("шраги с гантелями")) return 20;
  if (has("жим в тренажёре от груди")) return 50;
  if (has("жим гантелей лёжа")) return 22;
  if (has("жим гантелей на наклонной")) return 20;
  if (has("жим в тренажёре на плечи")) return 35;
  if (has("жим гантелей сидя")) return 18;
  if (has("подъём гантелей перед")) return 10;
  if (has("махи гантелей в стороны")) return 10;
  if (has("махи в тренажёре")) return 22;
  if (has("махи в кроссовере одной")) return 9;
  if (has("обратная бабочка")) return 26;
  if (has("разведения гантелей в наклоне")) return 12;
  if (has("тяга каната к лицу")) return 25;
  if (has("сгибания рук с гантелями", "молотки")) return 14;
  if (has("сгибания с прямой рукоятью")) return 30;
  if (has("подъём штанги на бицепс")) return 25;
  if (has("паучьи", "скотта")) return 22;
  if (has("разгибания рук на верхнем блоке", "разгибания рук по одной", "разгибания рук в тренажёре")) return 28;
  if (has("французский жим")) return 14;
  if (has("разгибания из-за головы")) return 30;
  if (has("жим штанги узким хватом")) return 40;
  if (has("разгибания ног в тренажёре")) return 55;
  if (has("сгибания ног")) return 42;
  if (has("гоблет-присед")) return 24;
  if (has("выпады с гантелями")) return 16;
  if (has("ягодичный мостик в тренажёре")) return 55;
  if (has("ягодичный мостик со штангой")) return 60;
  if (has("отведение ноги в кроссовере", "разведение ног в тренажёре")) return 40;
  if (has("подъёмы на носки")) return 42;
  if (has("скручивания")) return 30;
  if (has("подъём ног в римском")) return 0;
  if (has("бабочка", "сведение рук")) return 42;
  if (has("пулловер")) return 22;
  const partBase: Record<string, number> = {
    "Середина груди": 22, "Верх груди": 20, "Низ груди": 40, "Широчайшие": 50,
    "Средняя трапеция": 42, "Верхняя трапеция": 24, "Передняя дельта": 16,
    "Средняя дельта": 10, "Задняя дельта": 20, "Бицепс": 14, "Трицепс": 27,
    "Квадрицепсы": 60, "Бицепс бедра": 40, "Ягодицы": 55, "Икры": 40, "Пресс": 25,
  };
  return partBase[part] ?? 20;
}

function makeFoodEntry(name: string, grams: number, meal: string, date: string) {
  const item = FOOD_CATALOG.find((f) => f.name === name) ?? FOOD_CATALOG[0];
  const r = grams / 100;
  return {
    entryDate: date,
    meal,
    name: item.name,
    grams,
    kcal: String(Math.round(item.kcal * r)),
    protein: String(Math.round(item.protein * r * 10) / 10),
    fat: String(Math.round(item.fat * r * 10) / 10),
    carbs: String(Math.round(item.carbs * r * 10) / 10),
  };
}

async function seed(): Promise<void> {
  const existing = await db.select({ id: profiles.id }).from(profiles).limit(1);
  if (existing.length === 0) {
    await db.insert(profiles).values({
      id: USER,
      name: "Тест",
      nickname: "test",
      avatar: 0,
      age: 26,
      heightCm: "180",
      weightKg: "80",
      goal: "muscle",
      experience: "intermediate",
      days: [0, 2, 4],
      muscles: ["Середина груди", "Широчайшие", "Квадрицепсы"],
      sleepHours: "7.5",
      reduceMotion: false,
    });
  }

  const profile = mapProfile((await db.select().from(profiles).where(eq(profiles.id, USER)))[0]);
  const plan = buildPlan(toDomainProfile(profile));

  // ── тренировочная история: ровно по плановым дням (Пн/Ср/Пт) за 3 недели ──
  const doneCount = await db.select({ id: workoutSessions.id }).from(workoutSessions).limit(1);
  let history: Array<{
    slot: number; date: Date; volume: number; doneSets: number; focus: string; title: string;
    dayIndex: number; minutes: number; exercises: LoggedExercise[];
  }> = [];

  if (doneCount.length === 0) {
    const monday = addDays(new Date(), -((new Date().getDay() + 6) % 7));
    const chrono: Array<{ slot: number; date: Date }> = [];
    for (let wo = 2; wo >= 0; wo--) {
      plan.days.forEach((d, slot) => {
        const date = addDays(monday, d.day - wo * 7);
        if (date.getTime() < Date.now() - 3600_000) chrono.push({ slot, date });
      });
    }
    history = chrono.map(({ slot, date }, idx) => {
      const day = plan.days[slot];
      const progress = chrono.length <= 1 ? 1 : idx / (chrono.length - 1);
      const exercises: LoggedExercise[] = day.exercises.map((ex) => ({
        name: ex.name,
        part: ex.part,
        sets: Array.from({ length: ex.sets }, (_, j) => {
          const base = weightFor(ex.name, ex.part);
          const weight = base <= 0 ? 0 : roundWeight(base * (0.86 + progress * 0.14) + (j === 0 ? 0 : 0));
          const reps = clamp(8 + ((idx + j) % 3), 6, 10);
          return { weight, reps, done: true };
        }),
      }));
      const doneSets = exercises.reduce((a, e) => a + e.sets.length, 0);
      const totalVolume = Math.round(
        exercises.reduce((s, e) => s + e.sets.reduce((x, st) => x + st.weight * st.reps, 0), 0)
      );
      return { slot, date, volume: totalVolume, doneSets, focus: day.focus, title: day.title, dayIndex: day.day, minutes: day.minutes, exercises };
    });

    for (const h of history) {
      await db.insert(workoutSessions).values({
        userId: USER,
        slot: h.slot,
        dayIndex: h.dayIndex,
        dayTitle: h.title,
        focus: h.focus,
        minutes: h.minutes,
        status: "done",
        exercises: h.exercises,
        doneSets: h.doneSets,
        totalSets: h.doneSets,
        totalVolume: String(h.volume),
        startedAt: new Date(h.date.getTime() + 18 * 3600_000 + 30 * 60000),
        finishedAt: new Date(h.date.getTime() + 19 * 3600_000 + 15 * 60000),
      });
    }

    // Незавершённая сессия для ближайшего слота — демонстрация восстановления.
    const todayIdx = (new Date().getDay() + 6) % 7;
    let nextSlot = plan.days.findIndex((d) => d.day >= todayIdx);
    if (nextSlot < 0) nextSlot = 0;
    const nd = plan.days[nextSlot];
    const activeEx: LoggedExercise[] = nd.exercises.map((ex, ei) => ({
      name: ex.name,
      part: ex.part,
      sets: Array.from({ length: ex.sets }, (_, j) => {
        const base = weightFor(ex.name, ex.part);
        return { weight: base > 0 ? roundWeight(base) : 0, reps: 8, done: ei === 0 && j < 2 };
      }),
    }));
    const totalSets = activeEx.reduce((a, e) => a + e.sets.length, 0);
    const doneSets = activeEx.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
    await db.insert(workoutSessions).values({
      userId: USER,
      slot: nextSlot,
      dayIndex: nd.day,
      dayTitle: nd.title,
      focus: nd.focus,
      minutes: nd.minutes,
      status: "active",
      exercises: activeEx,
      doneSets,
      totalSets,
      totalVolume: "0",
      startedAt: new Date(Date.now() - 38 * 60000),
    });
  }

  // ── питание на сегодня ──
  const tk = dayKey();
  const foodToday = await db.select({ id: foodEntries.id }).from(foodEntries).where(eq(foodEntries.entryDate, tk)).limit(1);
  if (foodToday.length === 0) {
    const foods = [
      makeFoodEntry("Овсянка (сухая)", 80, "Завтрак", tk),
      makeFoodEntry("Протеин сывороточный", 30, "Завтрак", tk),
      makeFoodEntry("Банан", 120, "Завтрак", tk),
      makeFoodEntry("Куриная грудка (варёная)", 180, "Обед", tk),
      makeFoodEntry("Рис отварной", 250, "Обед", tk),
      makeFoodEntry("Авокадо", 40, "Обед", tk),
      makeFoodEntry("Греческий йогурт 2%", 170, "Перекус", tk),
      makeFoodEntry("Орехи (миндаль)", 15, "Перекус", tk),
      makeFoodEntry("Лосось запечённый", 150, "Ужин", tk),
      makeFoodEntry("Гречка отварная", 200, "Ужин", tk),
      makeFoodEntry("Оливковое масло", 8, "Ужин", tk),
    ];
    for (const f of foods) await db.insert(foodEntries).values({ userId: USER, ...f });
  }

  // ── динамика массы тела ──
  const wCount = await db.select({ id: weightEntries.id }).from(weightEntries).limit(1);
  if (wCount.length === 0) {
    const series: Array<[number, number]> = [[13, 81.7], [11, 81.5], [9, 81.6], [7, 81.1], [5, 80.9], [3, 80.7], [1, 80.4], [0, 80.2]];
    for (const [off, kg] of series) {
      await db.insert(weightEntries)
        .values({ userId: USER, measuredOn: dayKey(addDays(new Date(), -off)), kg: String(kg) })
        .onConflictDoNothing();
    }
    const measures: Array<[string, number]> = [["chest", 105], ["biceps", 39.5], ["waist", 83], ["thigh", 62], ["shoulders", 118]];
    for (const [kind, value] of measures) {
      await db.insert(bodyLogs).values({ userId: USER, kind, value: String(value), loggedOn: dayKey(addDays(new Date(), -6)) });
    }
  }

  // ── достижения (соответствуют реальной истории) ──
  const achCount = await db.select({ code: achievements.code }).from(achievements).limit(1);
  if (achCount.length === 0) {
    const totalTonnage = history.reduce((s, h) => s + h.volume, 0);
    const rows: Array<[string, string, string]> = [
      ["first_workout", "Первый шаг", "Завершите первую тренировку по программе Full Body"],
      ["five_workouts", "Пять восхождений", "Закройте пять полноценных тренировочных сессий"],
      ["volume_10t", "Камень в гору", `Суммарно поднято ${Math.max(10, Math.round(totalTonnage / 1000))} т за цикл`],
      ["rhythm_3", "Ритм", "Тренируйтесь по плану три недели подряд"],
      ["first_pr", "Личный рекорд", "Зафиксируйте первый рабочий вес в дневнике"],
    ];
    for (const [code, title, description] of rows) {
      await db.insert(achievements).values({ code, userId: USER, title, description }).onConflictDoNothing();
    }
  }

  // ── настройки уведомлений ──
  const setCount = await db.select({ userId: notificationSettings.userId }).from(notificationSettings).limit(1);
  if (setCount.length === 0) {
    await db.insert(notificationSettings).values({ userId: USER });
  }

  // ── уведомления: только реальные события seeded-истории и плана ──
  const nCount = await db.select({ id: notifications.id }).from(notifications).limit(1);
  if (nCount.length === 0) {
    const todayIdx = (new Date().getDay() + 6) % 7;
    const nextDay = plan.days.find((d) => d.day >= todayIdx) ?? plan.days[0];
    const when = nextDay.day === todayIdx ? "Сегодня" : nextDay.day === (todayIdx + 1) % 7 ? "Завтра" : DAYS_RU[nextDay.day];
    const newest = history[history.length - 1];
    const bestPR = history
      .flatMap((h) => h.exercises.flatMap((e) => e.sets.map((s) => ({ name: e.name, ...s, date: h.date }))))
      .filter((s) => s.weight > 0)
      .sort((a, b) => b.weight * b.reps - a.weight * a.reps)[0];

    const items: Array<typeof notifications.$inferInsert> = [
      {
        userId: USER, category: "workout", icon: "dumbbell", route: "/workouts",
        title: `${when} · ${nextDay.title} — Full Body`,
        body: `${nextDay.focus.replace("Приоритет: ", "Акцент: ")}. ${nextDay.exercises.length} упражнений, ~${nextDay.minutes} мин. Откройте программу и начните сессию.`,
        createdAt: new Date(Date.now() - 2 * 3600_000),
      },
      {
        userId: USER, category: "achievement", icon: "trophy", route: "/progress",
        title: "Новая вершина: 5 тренировок",
        body: "Пять полноценных сессий позади. Камень Сизифа снова взбирается в гору — продолжайте ритм.",
        createdAt: new Date(Date.now() - 5 * 3600_000),
      },
      {
        userId: USER, category: "coach", icon: "sparkles", route: "/coach",
        title: "Заметка AI-тренера",
        body: "Приоритетные группы получают достаточно прямого объёма. На ближайшей неделе добавьте один подход на отстающую часть и следите за сном.",
        createdAt: new Date(Date.now() - 8 * 3600_000),
      },
      {
        userId: USER, category: "progress", icon: "trending", route: "/progress", isRead: true,
        title: "Недельный отчёт готов",
        body: "Тоннаж и средние рабочие веса растут. Откройте прогресс, чтобы увидеть графики и личные рекорды.",
        createdAt: new Date(Date.now() - 26 * 3600_000),
      },
      ...(bestPR
        ? [{
            userId: USER, category: "progress" as const, icon: "medal", route: "/progress", isRead: true,
            title: "Личный рекорд зафиксирован",
            body: `${bestPR.name}: ${bestPR.weight} кг × ${bestPR.reps}. Прогрессия рабочих весов работает.`,
            createdAt: new Date(bestPR.date.getTime() + 20 * 3600_000),
          }]
        : []),
      ...(newest
        ? [{
            userId: USER, category: "workout" as const, icon: "check", route: "/progress", isRead: true,
            title: "Тренировка завершена",
            body: `${newest.title} · ${newest.focus.replace("Приоритет: ", "Акцент: ")} — ${newest.doneSets} подходов, тоннаж ${fmtInt(newest.volume)} кг.`,
            createdAt: new Date(newest.date.getTime() + 19 * 3600_000 + 20 * 60000),
          }]
        : []),
      {
        userId: USER, category: "nutrition", icon: "apple", route: "/nutrition", isRead: true,
        title: "Напоминание о питании",
        body: "Добавьте приём пищи с белком и сложными углеводами — это поддержит восстановление после нагрузки.",
        createdAt: new Date(Date.now() - 32 * 3600_000),
      },
      {
        userId: USER, category: "system", icon: "info", route: "/profile", isRead: true,
        title: "Добро пожаловать в FitApp",
        body: "Премиальная монохромная сборка с полным дневником, программой Full Body и уведомлениями. Настройте категории в профиле.",
        createdAt: new Date(Date.now() - 3 * 86400_000),
      },
    ];
    for (const it of items) await db.insert(notifications).values(it);
  }
}

const DAYS_RU = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

/* ───────────────────────── profile ───────────────────────── */

export async function getProfile(): Promise<ProfileDTO> {
  await ensureSeed();
  const row = (await db.select().from(profiles).where(eq(profiles.id, USER)))[0];
  return mapProfile(row);
}

export async function updateProfile(patch: Partial<ProfileDTO>): Promise<ProfileDTO> {
  await ensureSeed();
  const current = mapProfile((await db.select().from(profiles).where(eq(profiles.id, USER)))[0]);
  const merged: ProfileDTO = { ...current, ...patch, id: USER };
  await db.update(profiles).set({
    name: merged.name,
    nickname: merged.nickname,
    avatar: merged.avatar,
    age: merged.age,
    heightCm: String(merged.heightCm),
    weightKg: String(merged.weightKg),
    goal: merged.goal,
    experience: merged.experience,
    days: merged.days,
    muscles: merged.muscles,
    sleepHours: String(merged.sleepHours),
    reduceMotion: merged.reduceMotion,
    updatedAt: new Date(),
  }).where(eq(profiles.id, USER));
  return merged;
}

/* ───────────────────────── notifications ───────────────────────── */

export async function listNotifications(): Promise<NotifDTO[]> {
  await ensureSeed();
  const rows = await db.select().from(notifications).where(eq(notifications.userId, USER)).orderBy(desc(notifications.createdAt));
  return rows.map(mapNotif);
}
export async function unreadCount(): Promise<number> {
  await ensureSeed();
  const rows = await db.select({ id: notifications.id }).from(notifications).where(eq(notifications.userId, USER));
  const unread = await db.select({ id: notifications.id, isRead: notifications.isRead }).from(notifications).where(eq(notifications.userId, USER));
  void rows;
  return unread.filter((r) => !r.isRead).length;
}
export async function listSettings(): Promise<NotifSettingsDTO> {
  await ensureSeed();
  const row = (await db.select().from(notificationSettings).where(eq(notificationSettings.userId, USER)))[0];
  return { workouts: row.workouts, nutrition: row.nutrition, progress: row.progress, coach: row.coach, system: row.system };
}
export async function setNotifRead(id: number): Promise<void> {
  await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
}
export async function setAllNotifRead(): Promise<void> {
  await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, USER));
}
export async function removeNotif(id: number): Promise<void> {
  await db.delete(notifications).where(eq(notifications.id, id));
}
export async function saveSettings(patch: Partial<NotifSettingsDTO>): Promise<NotifSettingsDTO> {
  const current = await listSettings();
  const next = { ...current, ...patch };
  await db.update(notificationSettings).set(next).where(eq(notificationSettings.userId, USER));
  return next;
}
export async function pushNotification(input: {
  category: NotifCategory; title: string; body: string; route: string; icon: string;
}): Promise<void> {
  const settings = await listSettings();
  const key = input.category === "achievement" ? "progress" : input.category;
  if (key in settings && !settings[key as keyof NotifSettingsDTO]) return;
  await db.insert(notifications).values({ userId: USER, ...input });
}

/* ───────────────────────── nutrition ───────────────────────── */

export async function listFood(date: string = dayKey()): Promise<FoodDTO[]> {
  await ensureSeed();
  const rows = await db.select().from(foodEntries).where(eq(foodEntries.entryDate, date)).orderBy(asc(foodEntries.createdAt));
  return rows.map(mapFood);
}
export async function addFood(input: { name: string; grams: number; meal: string }): Promise<FoodDTO> {
  await ensureSeed();
  const item = FOOD_CATALOG.find((f) => f.name === input.name) ?? FOOD_CATALOG[0];
  const r = clamp(input.grams, 1, 3000) / 100;
  const [row] = await db.insert(foodEntries).values({
    userId: USER,
    entryDate: dayKey(),
    meal: input.meal,
    name: item.name,
    grams: Math.round(input.grams),
    kcal: String(Math.round(item.kcal * r)),
    protein: String(Math.round(item.protein * r * 10) / 10),
    fat: String(Math.round(item.fat * r * 10) / 10),
    carbs: String(Math.round(item.carbs * r * 10) / 10),
  }).returning();
  return mapFood(row);
}
export async function removeFood(id: number): Promise<void> {
  await db.delete(foodEntries).where(eq(foodEntries.id, id));
}

/* ───────────────────────── body / progress ───────────────────────── */

export async function listWeights(): Promise<WeightDTO[]> {
  await ensureSeed();
  return (await db.select().from(weightEntries).where(eq(weightEntries.userId, USER)).orderBy(asc(weightEntries.measuredOn))).map(mapWeight);
}
export async function addWeight(kg: number): Promise<WeightDTO> {
  await ensureSeed();
  const value = clamp(Math.round(kg * 10) / 10, 30, 250);
  const [row] = await db.insert(weightEntries)
    .values({ userId: USER, measuredOn: dayKey(), kg: String(value) })
    .onConflictDoUpdate({ target: [weightEntries.userId, weightEntries.measuredOn], set: { kg: String(value) } })
    .returning();
  return mapWeight(row);
}
export async function listBodyLogs(): Promise<BodyLogDTO[]> {
  await ensureSeed();
  return (await db.select().from(bodyLogs).where(eq(bodyLogs.userId, USER)).orderBy(desc(bodyLogs.loggedOn))).map(mapBody);
}
export async function addBodyLog(kind: string, value: number): Promise<BodyLogDTO> {
  const [row] = await db.insert(bodyLogs).values({ userId: USER, kind, value: String(value), loggedOn: dayKey() }).returning();
  return mapBody(row);
}
export async function listAchievements(): Promise<AchievementDTO[]> {
  await ensureSeed();
  return (await db.select().from(achievements).where(eq(achievements.userId, USER)).orderBy(asc(achievements.unlockedAt))).map(mapAch);
}

export async function listSessions(limit = 60): Promise<SessionDTO[]> {
  await ensureSeed();
  const rows = await db.select().from(workoutSessions).where(eq(workoutSessions.userId, USER)).orderBy(desc(workoutSessions.startedAt)).limit(limit);
  return rows.map(mapSession);
}
export async function getSession(id: number): Promise<SessionDTO | null> {
  const row = (await db.select().from(workoutSessions).where(eq(workoutSessions.id, id)))[0];
  return row ? mapSession(row) : null;
}
export async function getActiveSession(slot: number): Promise<SessionDTO | null> {
  await ensureSeed();
  const row = (await db.select().from(workoutSessions)
    .where(eq(workoutSessions.userId, USER))
    .orderBy(desc(workoutSessions.startedAt))).find((r) => r.status === "active" && r.slot === slot);
  return row ? mapSession(row) : null;
}

export function computePRs(sessions: SessionDTO[]): PR[] {
  const map = new Map<string, PR>();
  for (const s of sessions) {
    for (const ex of s.exercises) {
      for (const set of ex.sets) {
        if (!set.done || set.weight <= 0) continue;
        const prev = map.get(ex.name);
        const cand: PR = { name: ex.name, weight: set.weight, reps: set.reps, date: s.finishedAt ?? s.startedAt ?? new Date().toISOString(), volume: set.weight * set.reps };
        if (!prev || cand.weight > prev.weight || (cand.weight === prev.weight && cand.reps > prev.reps)) map.set(ex.name, cand);
      }
    }
  }
  return [...map.values()].sort((a, b) => b.volume - a.volume);
}

export function workingWeights(sessions: SessionDTO[]): Record<string, { weight: number; reps: number; date: string }> {
  const done = sessions.filter((s) => s.status === "done");
  const out: Record<string, { weight: number; reps: number; date: string }> = {};
  for (const s of done) {
    const date = s.finishedAt ?? s.startedAt ?? "";
    for (const ex of s.exercises) {
      const best = ex.sets.filter((x) => x.done).sort((a, b) => b.weight - a.weight || b.reps - a.reps)[0];
      if (best && best.weight > 0 && (!out[ex.name] || date > out[ex.name].date)) {
        out[ex.name] = { weight: best.weight, reps: best.reps, date };
      }
    }
  }
  return out;
}

export function muscleVolume(sessions: SessionDTO[]): Array<{ group: string; sets: number }> {
  const groupOf: Record<string, string> = {};
  for (const [g, heads] of Object.entries(GROUPS)) for (const h of heads) groupOf[h] = g;
  const acc: Record<string, number> = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0]));
  for (const s of sessions) for (const ex of s.exercises) {
    const g = groupOf[ex.part];
    if (g) acc[g] += ex.sets.filter((x) => x.done).length;
  }
  return Object.entries(acc).map(([group, sets]) => ({ group, sets }));
}

export function weekStreak(sessions: SessionDTO[]): number {
  const doneDates = sessions.filter((s) => s.status === "done").map((s) => (s.finishedAt ?? s.startedAt ?? "").slice(0, 10));
  const weeks = new Set<string>();
  for (const d of doneDates) {
    const date = new Date(d + "T12:00:00");
    const monday = addDays(date, -((date.getDay() + 6) % 7));
    weeks.add(dayKey(monday));
  }
  let streak = 0;
  const cursor = addDays(new Date(), -((new Date().getDay() + 6) % 7));
  for (let i = 0; i < 12; i++) {
    const key = dayKey(addDays(cursor, -i * 7));
    if (weeks.has(key)) streak++;
    else if (i === 0) continue; // текущая неделя может быть ещё не закрыта
    else break;
  }
  return streak;
}

export function readiness(profile: ProfileDTO, sessions: SessionDTO[]): { score: number; load7: number; sleep: number; label: string } {
  const since = Date.now() - 7 * 86400_000;
  const load7 = sessions
    .filter((s) => new Date(s.startedAt ?? 0).getTime() >= since)
    .reduce((a, s) => a + s.doneSets, 0);
  const sleep = profile.sleepHours;
  const score = clamp(Math.round(66 + sleep * 3 - Math.min(26, load7 * 0.85)), 32, 97);
  const label = score >= 80 ? "Высокая готовность — можно тяжелые рабочие подходы" : score >= 62 ? "Ровное состояние — плановая нагрузка по технике" : "Накоплена усталость — сделайте акцент на восстановлении";
  return { score, load7, sleep, label };
}

/* ───────────────────────── sessions mutations ───────────────────────── */

export function initialExercises(planDay: ReturnType<typeof buildPlan>["days"][number], weights: Record<string, { weight: number }>): LoggedExercise[] {
  return planDay.exercises.map((ex) => ({
    name: ex.name,
    part: ex.part,
    sets: Array.from({ length: ex.sets }, () => ({
      weight: weights[ex.name]?.weight ?? 0,
      reps: 8,
      done: false,
    })),
  }));
}

export async function startOrGetSession(slot: number): Promise<SessionDTO> {
  const profile = await getProfile();
  const plan = buildPlan(toDomainProfile(profile));
  const idx = clamp(slot, 0, plan.days.length - 1);
  const existing = await getActiveSession(idx);
  if (existing) return existing;
  const past = await listSessions(100);
  const weights = workingWeights(past);
  const day = plan.days[idx];
  const exercises = initialExercises(day, weights);
  const totalSets = exercises.reduce((a, e) => a + e.sets.length, 0);
  const [row] = await db.insert(workoutSessions).values({
    userId: USER,
    slot: idx,
    dayIndex: day.day,
    dayTitle: day.title,
    focus: day.focus,
    minutes: day.minutes,
    status: "active",
    exercises,
    doneSets: 0,
    totalSets,
    totalVolume: "0",
    startedAt: new Date(),
  }).returning();
  return mapSession(row);
}

export async function persistSession(id: number, patch: Pick<SessionDTO, "exercises" | "doneSets" | "totalSets" | "totalVolume">): Promise<void> {
  await db.update(workoutSessions).set({
    exercises: patch.exercises,
    doneSets: patch.doneSets,
    totalSets: patch.totalSets,
    totalVolume: String(patch.totalVolume),
  }).where(eq(workoutSessions.id, id));
}

export type FinishResult = {
  session: SessionDTO;
  newPRs: PR[];
  newAchievements: AchievementDTO[];
  volume: number;
};

export async function finishSession(id: number, patch: Pick<SessionDTO, "exercises" | "doneSets" | "totalSets" | "totalVolume">): Promise<FinishResult> {
  const before = await listSessions(200);
  const prevPRs = computePRs(before.filter((s) => s.id !== id));
  const prevBest = new Map(prevPRs.map((p) => [p.name, p.weight]));

  await db.update(workoutSessions).set({
    status: "done",
    exercises: patch.exercises,
    doneSets: patch.doneSets,
    totalSets: patch.totalSets,
    totalVolume: String(patch.totalVolume),
    finishedAt: new Date(),
  }).where(eq(workoutSessions.id, id));
  const session = (await getSession(id))!;

  const after = await listSessions(200);
  const allPRs = computePRs(after);
  const newPRs = allPRs.filter((p) => p.weight > (prevBest.get(p.name) ?? 0));

  // достижения
  const owned = await listAchievements();
  const ownedCodes = new Set(owned.map((a) => a.code));
  const doneCount = after.filter((s) => s.status === "done").length;
  const totalTonnage = after.reduce((s, x) => s + x.totalVolume, 0);
  const streak = weekStreak(after);
  const candidates: Array<[string, string, string, boolean]> = [
    ["first_workout", "Первый шаг", "Первая завершённая тренировка Full Body", doneCount >= 1],
    ["five_workouts", "Пять восхождений", "Пять завершённых тренировок", doneCount >= 5],
    ["ten_workouts", "Десять восхождений", "Десять завершённых тренировок", doneCount >= 10],
    ["volume_10t", "Камень в гору", "Суммарный тоннаж превысил 10 000 кг", totalTonnage >= 10000],
    ["rhythm_3", "Ритм", "Три недели тренировок по плану", streak >= 3],
    ["first_pr", "Личный рекорд", "Новый рабочий вес зафиксирован", newPRs.length > 0],
  ];
  const newAchievements: AchievementDTO[] = [];
  for (const [code, title, description, ok] of candidates) {
    if (ok && !ownedCodes.has(code)) {
      const [row] = await db.insert(achievements).values({ code, userId: USER, title, description }).onConflictDoNothing().returning();
      if (row) {
        const dto = mapAch(row);
        newAchievements.push(dto);
        await pushNotification({ category: "achievement", icon: "trophy", route: "/progress", title: `Достижение: ${title}`, body: description });
      }
    }
  }
  if (newPRs.length > 0) {
    const best = newPRs.sort((a, b) => b.volume - a.volume)[0];
    await pushNotification({ category: "progress", icon: "medal", route: "/progress", title: "Новый личный рекорд", body: `${best.name}: ${best.weight} кг × ${best.reps}` });
  }
  await pushNotification({
    category: "workout", icon: "check", route: "/progress",
    title: "Тренировка завершена",
    body: `${session.dayTitle} · ${session.focus.replace("Приоритет: ", "Акцент: ")} — ${session.doneSets} подходов, тоннаж ${fmtInt(session.totalVolume)} кг.`,
  });

  return { session, newPRs, newAchievements, volume: patch.totalVolume };
}

/* ───────────────────────── coach chat ───────────────────────── */

export async function listChat(): Promise<ChatDTO[]> {
  await ensureSeed();
  return (await db.select().from(chatMessages).where(eq(chatMessages.userId, USER)).orderBy(asc(chatMessages.createdAt)).limit(100)).map(mapChat);
}
export async function addChat(role: "user" | "assistant", content: string): Promise<ChatDTO> {
  const [row] = await db.insert(chatMessages).values({ userId: USER, role, content }).returning();
  return mapChat(row);
}

/* ───────────────────────── reset ───────────────────────── */

export async function resetDemo(): Promise<void> {
  await db.delete(chatMessages);
  await db.delete(notifications);
  await db.delete(notificationSettings);
  await db.delete(achievements);
  await db.delete(bodyLogs);
  await db.delete(weightEntries);
  await db.delete(foodEntries);
  await db.delete(workoutSessions);
  await db.delete(profiles);
  seedPromise = null;
  await ensureSeed();
}

export { calcTargets, MUSCLES };
