import { NextResponse } from "next/server";
import { db } from "@/db";
import { notifications, sessions } from "@/db/schema";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

const todayISO = () => new Date().toISOString().slice(0, 10);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const exercises = Array.isArray(body.exercises) ? body.exercises : [];
    if (!exercises.length) return NextResponse.json({ error: "пустая тренировка" }, { status: 400 });

    const date = todayISO();
    const volumeKg = exercises.reduce(
      (t: number, e: { sets: { weight: number; reps: number }[] }) =>
        t + e.sets.reduce((s, x) => s + Number(x.weight || 0) * Number(x.reps || 0), 0),
      0,
    );

    // Лучший объём ДО этой тренировки — иначе новая запись сравнивалась бы сама с собой.
    const [best] = await db
      .select({ volumeKg: sessions.volumeKg })
      .from(sessions)
      .orderBy(desc(sessions.volumeKg))
      .limit(1);
    const isRecord = best ? Math.round(volumeKg) > best.volumeKg : false;

    await db.insert(sessions).values({
      date,
      day: Number(body.day ?? 0),
      title: String(body.title ?? "Full Body"),
      focus: String(body.focus ?? ""),
      durationMin: Number(body.durationMin ?? 0),
      volumeKg: Math.round(volumeKg),
      exercises,
    });

    // Реальное событие: завершённая тренировка + возможный рекорд объёма.
    await db.insert(notifications).values({
      category: "training",
      title: "Тренировка завершена",
      body: `${body.title ?? "Full Body"} · ${Number(body.durationMin ?? 0)} мин · ${Math.round(volumeKg).toLocaleString("ru-RU")} кг совокупного объёма.`,
      href: "/progress",
      read: false,
    });

    if (isRecord) {
      await db.insert(notifications).values({
        category: "progress",
        title: "Новый личный рекорд объёма",
        body: `${Math.round(volumeKg).toLocaleString("ru-RU")} кг — прошлый лучший результат: ${best!.volumeKg.toLocaleString("ru-RU")} кг.`,
        href: "/progress",
        read: false,
      });
    }

    const rows = await db.select().from(sessions).orderBy(desc(sessions.date), desc(sessions.id)).limit(120);
    return NextResponse.json({
      sessions: rows,
      message: isRecord ? "Рекорд объёма сохранён" : "Тренировка сохранена",
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "session error" }, { status: 500 });
  }
}
