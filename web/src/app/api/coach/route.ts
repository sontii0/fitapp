import { NextResponse } from "next/server";
import { db } from "@/db";
import { meals, notifications, profiles, sessions } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const todayISO = () => new Date().toISOString().slice(0, 10);
const GOALS: Record<string, string> = {
  muscle: "набор мышечной массы",
  strength: "увеличение силы",
  maintain: "поддержание формы",
  balanced: "сбалансированное развития",
};

function pick<T>(arr: T[], n: number): T[] {
  return arr.slice(0, n);
}

export async function POST(req: Request) {
  try {
    const { message = "" } = await req.json();
    const text = String(message).toLowerCase();

    const [profile] = await db.select().from(profiles).where(eq(profiles.id, "me")).limit(1);
    const sessionRows = await db.select().from(sessions).orderBy(desc(sessions.date), desc(sessions.id)).limit(30);
    const [{ total: kcal }] = await db
      .select({ total: sql<number>`coalesce(sum(${meals.kcal}), 0)` })
      .from(meals)
      .where(eq(meals.date, todayISO()));
    const [{ protein }] = await db
      .select({ protein: sql<number>`coalesce(sum(${meals.protein}), 0)` })
      .from(meals)
      .where(eq(meals.date, todayISO()));

    const week = sessionRows.filter((s) => Date.now() - new Date(s.date).getTime() < 7 * 864e5);
    const weekVolume = week.reduce((t, s) => t + s.volumeKg, 0);
    const lastWeekVolume = sessionRows
      .filter((s) => {
        const d = Date.now() - new Date(s.date).getTime();
        return d >= 7 * 864e5 && d < 14 * 864e5;
      })
      .reduce((t, s) => t + s.volumeKg, 0);
    const delta = lastWeekVolume ? Math.round(((weekVolume - lastWeekVolume) / lastWeekVolume) * 100) : 0;
    const top = sessionRows[0];
    const goal = GOALS[profile?.goal ?? "balanced"] ?? "форма";
    const prio = (profile?.muscles ?? []).join(", ").toLowerCase() || "общая подготовка";

    const ctx = `Контекст: ${profile?.name ?? "атлет"}, ${profile?.age ?? 28} лет, ${profile?.weightKg ?? 80} кг, цель — ${goal}. ` +
      `Приоритеты: ${prio}. Тренировок за неделю: ${week.length}, объём ${weekVolume.toLocaleString("ru-RU")} кг (${delta >= 0 ? "+" : ""}${delta}% к прошлой неделе). ` +
      `Сегодня съедено ${kcal} ккал и ${protein} г белка из ${profile?.kcalGoal ?? 2400} ккал. ` +
      `Последняя сессия: ${top ? `${top.title} ${top.date}, ${top.volumeKg} кг` : "нет данных"}.`;

    const has = (w: string[]) => w.some((x) => text.includes(x));
    let reply: string;

    if (has(["привет", "здравств", "добрый"])) {
      reply = `На связи. ${ctx.split(". ")[0]}. Спросите о программе, питании или восстановлении — отвечу с учётом ваших цифр.`;
    } else if (has(["питан", "калор", "белок", "жрать", "есть", "еда"])) {
      const left = (profile?.kcalGoal ?? 2400) - kcal;
      const pLeft = Math.max(0, Math.round((profile?.weightKg ?? 80) * 1.9) - protein);
      reply =
        left > 0
          ? `Сегодня у вас ${kcal} ккал из ${profile?.kcalGoal ?? 2400} — в запасе ${left} ккал и ${pLeft} г белка. Для цели «${goal}» закрывайте белок первым: оставьте его в плотном приёме (творог, лосось, курица), а углеводы подстройте под тренировочный день.`
          : `Дневной калораж закрыт (${kcal} ккал). Дальше имеет смысл только белок и объём пищи — не добавляйте калории «в запас», они не ускоряют цель «${goal}».`;
    } else if (has(["восстанов", "устал", "сон", "отдых", "болит"])) {
      reply = `Восстановление — часть программы, а не пауза в ней. При ${week.length} тренировках за неделю и объёме ${weekVolume.toLocaleString("ru-RU")} кг тело читает нагрузку. Если усталость накапливается две недели подряд, сократите один день на объёмные движения и оставьте приоритеты: ${prio}.`;
    } else if (has(["вес", "поднял", "тяжел", "прогресс", "рекорд", "сил"])) {
      reply =
        delta !== 0
          ? `Объём недели ${delta >= 0 ? "вырос" : "снизился"} на ${Math.abs(delta)}% — это управляемая динамика. Держите диапазон 6–10 повторений: подход доводится до верха диапазона с чистой техникой, затем вес +2,5 кг и цикл заново. Отказ в каждом подходе не нужен.`
          : `Сравнить пока не с чем — данных за прошлую неделю нет. Зафиксируйте ещё одну сессию, и я покажу дельту.`;
    } else if (has(["программ", "трениров", "план", "что сегодня", "расписан"])) {
      reply = `Программа — Full Body, 3 дня в неделю: ${(profile?.days ?? [0, 2, 4]).map((d) => ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][d]).join(", ")}. Приоритеты распределены так, чтобы ноги были во всех трёх днях, а основные группы получали прямую нагрузку минимум в двух. Последняя сессия: ${top ? `${top.title} от ${top.date}` : "—"}.`;
    } else if (has(["приоритет", "мышц", "групп"])) {
      reply = `Ваши приоритеты: ${prio}. Генератор ставит приоритетное упражнение в ведущую позицию дня, добавляет второе касание и учитывает пару на ноги. Если приоритет сместить, программа пересоберётся автоматически — история тренировок при этом сохранится.`;
    } else if (has(["прогресс", "график", "статист", "динамик"])) {
      const first = sessionRows[sessionRows.length - 1];
      reply = `За ${sessionRows.length} сессий объём вырос с ${first ? first.volumeKg.toLocaleString("ru-RU") : "—"} до ${top ? top.volumeKg.toLocaleString("ru-RU") : "—"} кг за подход. Смотрите графики в разделе «Прогресс»: период «Месяц» показывает и объём, и массу тела — это две разные истории, и путать их не стоит.`;
    } else {
      reply = `Понял. ${ctx} Уточните задачу — питание, программу, восстановление или разбор конкретного упражнения — и я отвечу цифрами, а не общими словами.`;
    }

    return NextResponse.json({ reply, context: ctx, suggestions: pick(["Что сегодня?", "Как закрыть белок?", "Оценить прогресс"], 3) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "coach error" }, { status: 500 });
  }
}
