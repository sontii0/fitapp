import type { Metadata, Viewport } from "next";
import "@fontsource/jost/300.css";
import "@fontsource/jost/400.css";
import "@fontsource/jost/500.css";
import "@fontsource/jost/600.css";
import "@fontsource/jost/700.css";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Splash } from "@/components/Splash";
import { getProfile } from "@/lib/repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "FitApp — Strength, carved in monochrome",
  description:
    "Премиальный монохромный фитнес-продукт: программа Full Body, дневник тренировок и подходов, питание, прогресс, достижения, AI-тренер и уведомления.",
  applicationName: "FitApp",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "FitApp" },
};

export const viewport: Viewport = {
  themeColor: "#050506",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let reduceMotion = false;
  try {
    const profile = await getProfile();
    reduceMotion = profile.reduceMotion;
  } catch {
    // Database may be unavailable during static tooling; the health route reports it.
  }

  return (
    <html lang="ru" className="dark">
      <body>
        <Providers reduceMotion={reduceMotion}>
          <Splash />
          <div className="stage-root">{children}</div>
          <div className="grain-layer" aria-hidden />
        </Providers>
      </body>
    </html>
  );
}
