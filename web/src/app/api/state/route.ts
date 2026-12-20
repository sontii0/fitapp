import { NextResponse } from "next/server";
import { db } from "@/db";
import { measurements, meals, notifPrefs, notifications, profiles, sessions } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [profile] = await db.select().from(profiles).where(eq(profiles.id, "me")).limit(1);
    const [sessionRows, mealRows, measureRows, notifRows, prefRows] = await Promise.all([
      db.select().from(sessions).orderBy(desc(sessions.date), desc(sessions.id)).limit(120),
      db.select().from(meals).orderBy(desc(meals.id)).limit(400),
      db.select().from(measurements).orderBy(desc(measurements.date)).limit(60),
      db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(100),
      db.select().from(notifPrefs),
    ]);

    return NextResponse.json({
      profile: profile ?? null,
      sessions: sessionRows,
      meals: mealRows,
      measurements: measureRows,
      notifications: notifRows.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() })),
      prefs: Object.fromEntries(prefRows.map((p) => [p.category, p.enabled])),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "state error" }, { status: 500 });
  }
}
