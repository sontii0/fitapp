import { NextResponse } from "next/server";
import { createReadStream, existsSync, statSync } from "fs";
import { join } from "path";

export const dynamic = "force-dynamic";

const FILE = join(process.cwd(), "release", "FitApp-1.3.0.apk");
const NAME = "FitApp-1.3.0.apk";

/** Отдаёт APK как вложение: браузер скачивает файл, а не открывает его в просмотрщике. */
export async function GET() {
  try {
    if (!existsSync(FILE)) {
      return NextResponse.json({ error: "APK не собран" }, { status: 404 });
    }
    const { size } = statSync(FILE);
    const stream = createReadStream(FILE) as unknown as ReadableStream;
    return new NextResponse(stream, {
      headers: {
        "Content-Type": "application/vnd.android.package-archive",
        "Content-Disposition": `attachment; filename="${NAME}"`,
        "Content-Length": String(size),
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "download error" }, { status: 500 });
  }
}
