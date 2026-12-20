import { NextResponse } from "next/server";
import { db } from "@/db";
import { measurements, profiles } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

const todayISO = () => new Date().toISOString().slice(0, 10);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const patch: Record<string, unknown> = {};
    // Все числовые колонки профиля целочисленные — округляем, иначе Postgres отклонит запись.
    const int = (k: string) => {
      if (body[k] !== undefined && Number.isFinite(Number(body[k]))) patch[k] = Math.round(Number(body[k]));
    };
    const str = (k: string) => {
      if (typeof body[k] === "string" && body[k].trim()) patch[k] = body[k].trim().slice(0, 60);
    };

    str("name");
    str("nickname");
    int("age");
    int("heightCm");
    int("weightKg");
    int("kcalGoal");
    int("avatar");
    if (typeof body.goal === "string") patch.goal = body.goal;
    if (typeof body.experience === "string") patch.experience = body.experience;
    if (Array.isArray(body.days)) patch.days = (body.days as number[]).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).slice(0, 3);
    if (Array.isArray(body.muscles)) patch.muscles = body.muscles.filter((m: unknown) => typeof m === "string").slice(0, 3);

    if (!Object.keys(patch).length) return NextResponse.json({ error: "нет данных" }, { status: 400 });

    const [before] = await db.select().from(profiles).where(eq(profiles.id, "me")).limit(1);
    const [updated] = await db
      .update(profiles)
      .set({ ...patch, onboarded: true })
      .where(eq(profiles.id, "me"))
      .returning();

    // Изменение веса в профиле — это замер: он попадает в график массы тела.
    if (updated && before && updated.weightKg !== before.weightKg) {
      const date = todayISO();
      const weightKg = updated.weightKg.toFixed(1);
      const [row] = await db.select().from(measurements).where(eq(measurements.date, date)).limit(1);
      // Замер за сегодня уже есть — обновляем только вес, обхваты не трогаем.
      if (row) await db.update(measurements).set({ weightKg }).where(eq(measurements.id, row.id));
      else await db.insert(measurements).values({ date, weightKg });
    }

    return NextResponse.json({ profile: updated });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "profile error" }, { status: 500 });
  }
}
