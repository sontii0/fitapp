import { NextResponse } from "next/server";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const patch: Record<string, unknown> = {};
    const num = (k: string, key = k) => {
      if (body[k] !== undefined && Number.isFinite(Number(body[k]))) patch[key] = Number(body[k]);
    };
    const str = (k: string) => {
      if (typeof body[k] === "string" && body[k].trim()) patch[k] = body[k].trim().slice(0, 60);
    };

    str("name");
    str("nickname");
    num("age");
    num("heightCm", "heightCm");
    num("weightKg", "weightKg");
    num("kcalGoal");
    if (typeof body.goal === "string") patch.goal = body.goal;
    if (typeof body.experience === "string") patch.experience = body.experience;
    if (Array.isArray(body.days)) patch.days = (body.days as number[]).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).slice(0, 3);
    if (Array.isArray(body.muscles)) patch.muscles = body.muscles.filter((m: unknown) => typeof m === "string").slice(0, 3);
    if (typeof body.avatar === "number") patch.avatar = body.avatar;

    if (!Object.keys(patch).length) return NextResponse.json({ error: "нет данных" }, { status: 400 });

    const [updated] = await db.update(profiles).set(patch).where(eq(profiles.id, "me")).returning();
    return NextResponse.json({ profile: updated });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "profile error" }, { status: 500 });
  }
}
