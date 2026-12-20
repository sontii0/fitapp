import { NextResponse } from "next/server";
import { db } from "@/db";
import { meals, profiles, sessions } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { coachReply } from "@/lib/coach";

export const dynamic = "force-dynamic";

const todayISO = () => new Date().toISOString().slice(0, 10);

export async function POST(req: Request) {
  try {
    const { message = "" } = await req.json();

    const [profile] = await db.select().from(profiles).where(eq(profiles.id, "me")).limit(1);
    const sessionRows = await db.select().from(sessions).orderBy(desc(sessions.date), desc(sessions.id)).limit(30);
    const [{ kcal, protein }] = await db
      .select({
        kcal: sql<number>`coalesce(sum(${meals.kcal}), 0)::int`,
        protein: sql<number>`coalesce(sum(${meals.protein}), 0)::int`,
      })
      .from(meals)
      .where(eq(meals.date, todayISO()));

    const { reply, context } = coachReply({
      message: String(message),
      profile: profile ?? null,
      sessions: sessionRows,
      kcalToday: Number(kcal),
      proteinToday: Number(protein),
    });

    return NextResponse.json({ reply, context });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "coach error" }, { status: 500 });
  }
}
