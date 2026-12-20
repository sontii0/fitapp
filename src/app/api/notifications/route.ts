import { NextResponse } from "next/server";
import { db } from "@/db";
import { notifPrefs, notifications } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

async function readAll() {
  const [rows, prefs] = await Promise.all([
    db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(100),
    db.select().from(notifPrefs),
  ]);
  return {
    notifications: rows.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() })),
    prefs: Object.fromEntries(prefs.map((p) => [p.category, p.enabled])),
  };
}

export async function GET() {
  try {
    return NextResponse.json(await readAll());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "notifications error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body.action ?? "");

    if (action === "read" && body.id) {
      await db.update(notifications).set({ read: true }).where(eq(notifications.id, Number(body.id)));
    } else if (action === "readAll") {
      await db.update(notifications).set({ read: true }).where(eq(notifications.read, false));
    } else if (action === "delete" && body.id) {
      await db.delete(notifications).where(eq(notifications.id, Number(body.id)));
    } else if (action === "prefs" && body.category) {
      const category = String(body.category);
      const enabled = Boolean(body.enabled);
      await db
        .insert(notifPrefs)
        .values({ category, enabled })
        .onConflictDoUpdate({ target: notifPrefs.category, set: { enabled } });
    } else {
      return NextResponse.json({ error: "unknown action" }, { status: 400 });
    }

    return NextResponse.json(await readAll());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "notifications error" }, { status: 500 });
  }
}
