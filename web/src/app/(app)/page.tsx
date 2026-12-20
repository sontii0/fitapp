import HomeView, { type HomeData } from "@/components/views/HomeView";
import { GROUPS } from "@/lib/domain/model";
import { buildPlan } from "@/lib/domain/exercises";
import { calcTargets } from "@/lib/domain/nutrition";
import {
  computePRs,
  getProfile,
  listAchievements,
  listFood,
  listNotifications,
  listSessions,
  readiness,
  toDomainProfile,
  weekStreak,
} from "@/lib/repo";
import { addDays } from "@/lib/utils";

const GROUP_OF: Record<string, string> = {};
for (const [g, heads] of Object.entries(GROUPS)) for (const h of heads) GROUP_OF[h] = g;

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const profile = await getProfile();
  const [sessions, food, notifs, achievements] = await Promise.all([
    listSessions(200),
    listFood(),
    listNotifications(),
    listAchievements(),
  ]);

  const plan = buildPlan(toDomainProfile(profile));
  const todayIdx = (new Date().getDay() + 6) % 7;
  const day = plan.days.find((d) => d.day >= todayIdx) ?? plan.days[0];
  const slot = Math.max(0, plan.days.findIndex((d) => d.day === day.day));
  const isToday = day.day === todayIdx;

  const priorityEx = day.exercises.filter((e) => e.kind === "lead" || e.kind === "second" || e.kind === "pair");
  const accents = Array.from(new Set((priorityEx.length ? priorityEx : day.exercises).map((e) => GROUP_OF[e.part]).filter(Boolean))) as string[];

  const active = sessions.find((s) => s.status === "active") ?? null;
  const totals = food.reduce(
    (acc, f) => ({ kcal: acc.kcal + f.kcal, protein: acc.protein + f.protein, fat: acc.fat + f.fat, carbs: acc.carbs + f.carbs }),
    { kcal: 0, protein: 0, fat: 0, carbs: 0 }
  );
  const target = calcTargets(profile);

  const monday = addDays(new Date(), -todayIdx);
  const weekDone = sessions.filter((s) => s.status === "done" && new Date(s.finishedAt ?? s.startedAt ?? 0) >= monday).length;
  const streak = weekStreak(sessions);
  const rd = readiness(profile, sessions);
  const prCount = computePRs(sessions).length;

  const dateLabel = new Date()
    .toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })
    .replace(/^./, (c) => c.toUpperCase());

  const coachLine =
    rd.score >= 80
      ? `Готовность ${rd.score}/100 — можно тяжёлые рабочие подходы. Откройте программу и зафиксируйте результат.`
      : rd.score >= 62
        ? `Готовность ${rd.score}/100 — ровная плановая нагрузка. Сегодня важны техника, темп и полные подходы.`
        : `Готовность ${rd.score}/100 — накоплена усталость. Сделайте техническую сессию, выспитесь и доберите белок.`;

  const data: HomeData = {
    dateLabel,
    profile,
    unread: notifs.filter((n) => !n.isRead).length,
    totals,
    target,
    next: {
      slot,
      isToday,
      label: isToday ? "Тренировка дня" : `Следующая · ${day.title}`,
      minutes: day.minutes,
      count: day.exercises.length,
      accents,
    },
    active,
    weekDone,
    streak,
    readiness: { score: rd.score, label: rd.label, load7: rd.load7, sleep: profile.sleepHours },
    coachLine,
    recent: notifs.slice(0, 3),
    achievements: achievements.slice(-3).reverse(),
    prCount,
  };

  return <HomeView data={data} />;
}
