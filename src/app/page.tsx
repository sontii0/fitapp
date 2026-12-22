"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Nav, type TabId } from "@/components/nav";
import { Ouroboros } from "@/components/ui";
import { BACK, handleBack, useBack } from "@/lib/back";
import { HEAVY, screenTransition, screenVariants } from "@/lib/motion";
import { AppProvider, useApp } from "@/lib/store";
import { CoachScreen } from "@/screens/coach";
import { HomeScreen } from "@/screens/home";
import { NotificationsScreen } from "@/screens/notifications";
import { NutritionScreen } from "@/screens/nutrition";
import { ProfileScreen } from "@/screens/profile";
import { ProgressScreen } from "@/screens/progress";
import { Onboarding, shouldOnboard } from "@/screens/onboarding";
import { SessionScreen } from "@/screens/session";
import { Splash } from "@/screens/splash";
import type { PlanDayLite } from "@/screens/types";
import { WorkoutsScreen } from "@/screens/workouts";
import { buildPlan, type Plan } from "@/lib/data/exercises";
import type { Profile as ModelProfile } from "@/lib/profile/model";

const ORDER: TabId[] = ["home", "workouts", "nutrition", "progress", "coach", "notifications"];

function Shell() {
  const { loading, profile } = useApp();
  const [splash, setSplash] = useState(true);
  const [splashDone, setSplashDone] = useState(false);
  const [tab, setTab] = useState<TabId>("home");
  const [dir, setDir] = useState(1);
  const [sessionDay, setSessionDay] = useState<PlanDayLite | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [onboarding, setOnboarding] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSplash(false), 2600);
    // Онбординг показывается только при первом открытии
    const t2 = setTimeout(() => setOnboarding(shouldOnboard()), 2900);
    return () => {
      clearTimeout(t);
      clearTimeout(t2);
    };
  }, []);

  const go = (next: TabId) => {
    if (next === tab) return;
    setDir(ORDER.indexOf(next) > ORDER.indexOf(tab) ? 1 : -1);
    setTab(next);
  };

  // Системная «Назад»: сначала закрывается профиль, затем вкладка возвращается на главную.
  useBack(tab !== "home", () => go("home"), BACK.tab);
  useBack(profileOpen, () => setProfileOpen(false), BACK.profile);
  useEffect(() => {
    window.__fitappBack = handleBack;
    return () => {
      delete window.__fitappBack;
    };
  }, []);

  const plan: Plan | null = profile ? safePlan(profile) : null;
  const screenProps = { go, startSession: setSessionDay, openProfile: () => setProfileOpen(true) };

  const screen = () => {
    switch (tab) {
      case "workouts":
        return <WorkoutsScreen {...screenProps} plan={plan} />;
      case "nutrition":
        return <NutritionScreen {...screenProps} />;
      case "progress":
        return <ProgressScreen {...screenProps} />;
      case "coach":
        return <CoachScreen {...screenProps} />;
      case "notifications":
        return <NotificationsScreen {...screenProps} />;
      default:
        return <HomeScreen {...screenProps} plan={plan} />;
    }
  };

  return (
    <div className="grain relative min-h-dvh overflow-hidden bg-ink">
      <main className="relative mx-auto w-full max-w-[500px]">
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={tab}
            custom={dir}
            variants={screenVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={screenTransition}
            style={{ height: "calc(100dvh - 92px - env(safe-area-inset-bottom))" }}
            className="no-bar screen-scroll relative overflow-y-auto overflow-x-hidden bg-ink bg-[radial-gradient(120%_90%_at_50%_-25%,rgba(255,255,255,0.08),transparent_65%)] pb-6"
          >
            {loading ? <LoadingScreen /> : screen()}
          </motion.div>
        </AnimatePresence>
      </main>

      {!splash && <Nav current={tab} go={go} />}

      {/* Профиль — отдельная поверхность над лентой */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.99 }}
            transition={HEAVY}
            className="no-bar fixed inset-0 z-50 overflow-y-auto bg-ink"
          >
            <div className="mx-auto min-h-full w-full max-w-[500px] pb-[110px]">
              <ProfileScreen
                {...screenProps}
                // переход из профиля в раздел закрывает профиль, иначе раздел остаётся под ним
                go={(t) => {
                  setProfileOpen(false);
                  go(t);
                }}
                onClose={() => setProfileOpen(false)}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Режим выполнения тренировки */}
      <AnimatePresence>
        {sessionDay && (
          <motion.div
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={HEAVY}
            className="fixed inset-0 z-[60] overflow-y-auto bg-ink"
          >
            <SessionScreen
              day={sessionDay}
              onExit={() => setSessionDay(null)}
              onFinished={() => setSessionDay(null)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Онбординг: первое открытие */}
      <AnimatePresence>
        {onboarding && <Onboarding key="onb" onDone={() => setOnboarding(false)} />}
      </AnimatePresence>

      {/* Загрузочный экран */}
      <AnimatePresence>{splash && <Splash key="splash" onDone={() => setSplash(false)} />}</AnimatePresence>
    </div>
  );
}

function safePlan(p: unknown): Plan | null {
  try {
    return buildPlan(p as ModelProfile);
  } catch {
    return null;
  }
}

function LoadingScreen() {
  return (
    <div className="flex flex-col gap-4 px-5 pt-20">
      <div className="skeleton h-9 w-52 rounded-xl" />
      <div className="skeleton h-5 w-40 rounded-lg" />
      <div className="skeleton h-56 w-full rounded-[26px]" />
      <div className="grid grid-cols-2 gap-4">
        <div className="skeleton h-32 rounded-[26px]" />
        <div className="skeleton h-32 rounded-[26px]" />
      </div>
      <div className="flex items-center justify-center gap-3 pt-4 text-ash">
        <motion.span animate={{ rotate: 360 }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }}>
          <Ouroboros size={18} />
        </motion.span>
        <span className="text-[11px] uppercase tracking-[0.24em]">загрузка данных</span>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    // reducedMotion="user" — системная настройка «уменьшить движение» уважается глобально
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <Shell />
      </AppProvider>
    </MotionConfig>
  );
}
