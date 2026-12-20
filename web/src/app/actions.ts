"use server";

import { revalidatePath } from "next/cache";
import { answerCoach, coachGreeting, type CoachCtx } from "@/lib/coach";
import * as repo from "@/lib/repo";
import type { NotifSettingsDTO, ProfileDTO, SessionDTO } from "@/lib/types";

const refresh = () => revalidatePath("/", "layout");

export async function saveProfileAction(patch: Partial<ProfileDTO>): Promise<ProfileDTO> {
  const p = await repo.updateProfile(patch);
  refresh();
  return p;
}

export async function resetDemoAction(): Promise<{ ok: true }> {
  await repo.resetDemo();
  refresh();
  return { ok: true };
}

/* notifications */
export async function markReadAction(id: number): Promise<void> {
  await repo.setNotifRead(id);
  revalidatePath("/notifications");
  revalidatePath("/");
}
export async function markAllReadAction(): Promise<void> {
  await repo.setAllNotifRead();
  revalidatePath("/notifications");
  revalidatePath("/");
}
export async function deleteNotifAction(id: number): Promise<void> {
  await repo.removeNotif(id);
  revalidatePath("/notifications");
}
export async function saveSettingsAction(patch: Partial<NotifSettingsDTO>): Promise<NotifSettingsDTO> {
  const s = await repo.saveSettings(patch);
  revalidatePath("/notifications");
  return s;
}

/* nutrition */
export async function addFoodAction(input: { name: string; grams: number; meal: string }) {
  const f = await repo.addFood(input);
  revalidatePath("/nutrition");
  revalidatePath("/");
  return f;
}
export async function deleteFoodAction(id: number): Promise<void> {
  await repo.removeFood(id);
  revalidatePath("/nutrition");
  revalidatePath("/");
}

/* progress */
export async function addWeightAction(kg: number) {
  const w = await repo.addWeight(kg);
  revalidatePath("/progress");
  return w;
}
export async function addBodyAction(kind: string, value: number) {
  const b = await repo.addBodyLog(kind, value);
  revalidatePath("/progress");
  return b;
}

/* training session */
export async function startSessionAction(slot: number): Promise<SessionDTO> {
  return repo.startOrGetSession(slot);
}
export async function persistSessionAction(
  id: number,
  patch: Pick<SessionDTO, "exercises" | "doneSets" | "totalSets" | "totalVolume">
): Promise<void> {
  await repo.persistSession(id, patch);
}
export async function finishSessionAction(
  id: number,
  patch: Pick<SessionDTO, "exercises" | "doneSets" | "totalSets" | "totalVolume">
) {
  const result = await repo.finishSession(id, patch);
  revalidatePath("/progress");
  revalidatePath("/workouts");
  revalidatePath("/");
  return result;
}

/* AI coach */
export async function sendCoachAction(text: string) {
  const q = text.trim();
  if (!q) return null;
  await repo.addChat("user", q);

  const profile = await repo.getProfile();
  const sessions = await repo.listSessions(200);
  const prs = repo.computePRs(sessions);
  const food = await repo.listFood();
  const kcalToday = Math.round(food.reduce((s, f) => s + f.kcal, 0));
  const proteinToday = Math.round(food.reduce((s, f) => s + f.protein, 0));
  const readiness = repo.readiness(profile, sessions);
  const streak = repo.weekStreak(sessions);
  const ctx: CoachCtx = {
    profile,
    sessions,
    prs,
    kcalToday,
    proteinToday,
    readiness,
    streak,
    weekCount: sessions.filter((s) => s.status === "done").length,
  };
  // First meaningful exchange gets the contextual greeting as the opener.
  const history = await repo.listChat();
  const reply = history.length <= 1 && /(привет|здравств|начать|start|hello|hi|помощ)/i.test(q)
    ? coachGreeting(ctx)
    : answerCoach(q, ctx);
  const msg = await repo.addChat("assistant", reply);
  revalidatePath("/coach");
  return msg;
}
