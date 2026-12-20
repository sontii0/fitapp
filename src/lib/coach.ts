// Логика ответа тренера — чистая функция без доступа к базе.
// Используется и серверным маршрутом /api/coach, и автономным режимом APK,
// чтобы ответы в вебе и в приложении совпадали.

export type CoachInput = {
  message: string;
  profile: {
    name: string;
    age: number;
    weightKg: number;
    goal: string;
    muscles: string[];
    days: number[];
    kcalGoal: number;
  } | null;
  /** Сессии от новых к старым. */
  sessions: { date: string; title: string; volumeKg: number }[];
  kcalToday: number;
  proteinToday: number;
  now?: number;
};

const GOALS: Record<string, string> = {
  muscle: "набор мышечной массы",
  strength: "увеличение силы",
  maintain: "поддержание формы",
  balanced: "сбалансированное развитие",
};
const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const ru = (n: number) => n.toLocaleString("ru-RU");

export function coachReply(input: CoachInput): { reply: string; context: string } {
  const { profile, sessions, kcalToday: kcal, proteinToday: protein } = input;
  const now = input.now ?? Date.now();
  const text = input.message.toLowerCase();
  const has = (w: string[]) => w.some((x) => text.includes(x));

  const age = (s: { date: string }) => now - new Date(s.date + "T12:00:00").getTime();
  const week = sessions.filter((s) => age(s) < 7 * 864e5);
  const weekVolume = week.reduce((t, s) => t + s.volumeKg, 0);
  const lastWeekVolume = sessions
    .filter((s) => age(s) >= 7 * 864e5 && age(s) < 14 * 864e5)
    .reduce((t, s) => t + s.volumeKg, 0);
  const delta = lastWeekVolume ? Math.round(((weekVolume - lastWeekVolume) / lastWeekVolume) * 100) : null;

  const top = sessions[0];
  const first = sessions[sessions.length - 1];
  const kcalGoal = profile?.kcalGoal ?? 2400;
  const weight = profile?.weightKg ?? 80;
  const goal = GOALS[profile?.goal ?? "balanced"] ?? "форма";
  const prio = (profile?.muscles ?? []).join(", ").toLowerCase() || "не заданы";
  const days = (profile?.days ?? [0, 2, 4]).map((d) => DAYS[d]).join(", ");

  const context =
    `${profile?.name ?? "Атлет"}, ${profile?.age ?? 28} лет, ${weight} кг, цель — ${goal}. ` +
    `Приоритеты: ${prio}. ` +
    (sessions.length
      ? `Тренировок за неделю: ${week.length}, объём ${ru(weekVolume)} кг` +
        (delta !== null ? ` (${delta >= 0 ? "+" : ""}${delta}% к прошлой неделе). ` : ". ")
      : "Тренировок пока не записано. ") +
    `Сегодня съедено ${kcal} ккал и ${protein} г белка из ${kcalGoal} ккал.`;

  let reply: string;

  if (has(["привет", "здравств", "добрый"])) {
    reply = `На связи. ${context.split(". ")[0]}. Спросите о программе, питании или восстановлении — отвечу с учётом ваших цифр.`;
  } else if (has(["питан", "калор", "белок", "белк", "еда", "поесть"])) {
    const left = kcalGoal - kcal;
    const pLeft = Math.max(0, Math.round(weight * 1.9) - protein);
    reply =
      left > 0
        ? `Сегодня у вас ${kcal} ккал из ${kcalGoal} — в запасе ${left} ккал и ${pLeft} г белка. Для цели «${goal}» закрывайте белок первым: оставьте его в плотном приёме (творог, лосось, курица), а углеводы подстройте под тренировочный день.`
        : `Дневной калораж закрыт (${kcal} ккал). Добавлять калории «в запас» не нужно — цель «${goal}» от этого быстрее не станет.`;
  } else if (has(["восстанов", "устал", "сон", "отдых", "болит"])) {
    reply = sessions.length
      ? `Восстановление — часть программы, а не пауза в ней. За неделю у вас ${week.length} тренировок и ${ru(weekVolume)} кг объёма. Если усталость накапливается две недели подряд, уберите по одному подходу в неприоритетных упражнениях и оставьте приоритеты: ${prio}.`
      : `Тренировок ещё не записано, поэтому судить о нагрузке рано. Общее правило программы: между днями Full Body — минимум один день отдыха (${days}).`;
  } else if (has(["прогресс", "график", "статист", "динамик", "рекорд"])) {
    reply =
      sessions.length >= 2 && first && top
        ? `За ${sessions.length} записанных сессий объём за тренировку изменился с ${ru(first.volumeKg)} до ${ru(top.volumeKg)} кг. Графики — в разделе «Прогресс»: объём и масса тела там показаны отдельно, это две разные истории.`
        : `Для оценки прогресса нужно минимум две записанные тренировки — сейчас их ${sessions.length}. После следующей сессии покажу динамику.`;
  } else if (has(["вес", "поднял", "тяжел", "сил"])) {
    reply =
      delta !== null
        ? `Объём недели ${delta >= 0 ? "вырос" : "снизился"} на ${Math.abs(delta)}%. Держите диапазон 6–10 повторений: доводите подход до верха диапазона с чистой техникой, затем прибавляйте вес и начинайте цикл заново. Отказ в каждом подходе не нужен.`
        : `Сравнивать пока не с чем — нет данных за прошлую неделю. Правило прогрессии простое: 6–10 повторений, дошли до 10 с чистой техникой — прибавляйте вес.`;
  } else if (has(["программ", "трениров", "план", "сегодня", "расписан"])) {
    reply = `Программа — Full Body, 3 дня в неделю: ${days}. Ноги есть во всех трёх днях, основные группы получают прямую нагрузку минимум в двух. Последняя сессия: ${top ? `${top.title} от ${top.date}` : "ещё не записана"}.`;
  } else if (has(["приоритет", "мышц", "групп"])) {
    reply = `Ваши приоритеты: ${prio}. Генератор ставит приоритетное упражнение в начало дня и добавляет второе касание в неделе. Если поменять приоритеты в профиле, программа пересоберётся, а история тренировок сохранится.`;
  } else {
    reply = `${context} Уточните задачу — питание, программа, восстановление или прогресс — и я отвечу по вашим цифрам.`;
  }

  return { reply, context };
}
