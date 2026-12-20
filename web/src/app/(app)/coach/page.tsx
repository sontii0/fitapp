import CoachView from "@/components/views/CoachView";
import { STATUS } from "@/lib/domain/model";
import { calcTargets } from "@/lib/domain/nutrition";
import { coachGreeting, type CoachCtx } from "@/lib/coach";
import { computePRs, getProfile, listChat, listFood, listSessions, readiness, weekStreak } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default async function CoachPage() {
  const profile = await getProfile();
  const [sessions, food, chat] = await Promise.all([listSessions(200), listFood(), listChat()]);
  const target = calcTargets(profile);
  const ctx: CoachCtx = {
    profile,
    sessions,
    prs: computePRs(sessions),
    kcalToday: Math.round(food.reduce((s, f) => s + f.kcal, 0)),
    proteinToday: Math.round(food.reduce((s, f) => s + f.protein, 0)),
    readiness: readiness(profile, sessions),
    streak: weekStreak(sessions),
    weekCount: sessions.filter((s) => s.status === "done").length,
  };
  return <CoachView initial={chat} greeting={coachGreeting(ctx)} contextLabel={`${STATUS[profile.experience]} · ${target.kcal} ккал · ${ctx.weekCount} тр.`} />;
}
