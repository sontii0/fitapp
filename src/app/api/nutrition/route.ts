import { NextResponse } from "next/server";
import { db } from "@/db";
import { meals, notifications, profiles } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

const todayISO = () => new Date().toISOString().slice(0, 10);

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body.action === "delete") {
      await db.delete(meals).where(eq(meals.id, Number(body.id)));
      const rows = await db.select().from(meals).orderBy(desc(meals.id)).limit(400);
      return NextResponse.json({ meals: rows });
    }

    const m = body.meal;
    if (!m || !m.name) return NextResponse.json({ error: "нет продукта" }, { status: 400 });

    const date = String(m.date || todayISO());
    await db.insert(meals).values({
      date,
      slot: String(m.slot || "Перекус"),
      name: String(m.name),
      kcal: Math.round(Number(m.kcal) || 0),
      protein: Math.round(Number(m.protein) || 0),
      carbs: Math.round(Number(m.carbs) || 0),
      fat: Math.round(Number(m.fat) || 0),
    });

    // Реальное событие: день закрыт по калорийности — уведомление о достижении дневной цели.
    if (date === todayISO()) {
      const [profile] = await db.select().from(profiles).where(eq(profiles.id, "me")).limit(1);
      const [{ total }] = await db
        .select({ total: sql<number>`coalesce(sum(${meals.kcal}), 0)` })
        .from(meals)
        .where(eq(meals.date, date));
      const goal = profile?.kcalGoal ?? 2400;
      const before = total - (Math.round(Number(m.kcal) || 0));
      if (before < goal && total >= goal) {
        await db.insert(notifications).values({
          category: "nutrition",
          title: "Дневная цель закрыта",
          body: `${total} ккал из ${goal}. Белки, углеводы и жиры распределены по приёмам пищи.`,
          href: "/nutrition",
          read: false,
        });
      }
    }

    const rows = await db.select().from(meals).orderBy(desc(meals.id)).limit(400);
    return NextResponse.json({ meals: rows });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "nutrition error" }, { status: 500 });
  }
}
