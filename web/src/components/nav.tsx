"use client";

import { motion } from "framer-motion";
import { Activity, Apple, Bell, Dumbbell, Home, Sparkles } from "lucide-react";
import { SNAP } from "@/lib/motion";
import { useApp } from "@/lib/store";

export type TabId = "home" | "workouts" | "nutrition" | "progress" | "coach" | "notifications";

export const TABS: { id: TabId; label: string; Icon: typeof Home }[] = [
  { id: "home", label: "Главная", Icon: Home },
  { id: "workouts", label: "Тренировки", Icon: Dumbbell },
  { id: "nutrition", label: "Питание", Icon: Apple },
  { id: "progress", label: "Прогресс", Icon: Activity },
  { id: "coach", label: "AI-тренер", Icon: Sparkles },
  { id: "notifications", label: "Уведомл.", Icon: Bell },
];

export function Nav({ current, go }: { current: TabId; go: (t: TabId) => void }) {
  const { unread } = useApp();
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2"
      style={{ paddingBottom: "max(10px, env(safe-area-inset-bottom, 0px))" }}
    >
      <motion.nav
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ ...SNAP, delay: 0.25 }}
        aria-label="Основная навигация"
        className="pointer-events-auto w-full max-w-[500px] rounded-[24px] border border-white/[0.09] bg-[#0b0c0d]/92 px-1 py-1 shadow-[0_24px_60px_rgba(0,0,0,0.75)] backdrop-blur-2xl"
      >
        <div className="grid grid-cols-6 items-stretch gap-0.5">
          {TABS.map(({ id, label, Icon }) => {
            const active = current === id;
            return (
              <Pressable key={id} onClick={() => go(id)} label={label} className="relative min-w-0">
                <div className="relative flex flex-col items-center justify-center gap-1 rounded-[18px] px-0.5 py-1.5">
                  {active && (
                    <motion.span
                      layoutId="tab-glow"
                      transition={SNAP}
                      className="absolute inset-0 rounded-[18px] border border-white/10 bg-white/[0.08]"
                    />
                  )}
                  <motion.span
                    animate={{ y: active ? -1 : 0, scale: active ? 1.05 : 1 }}
                    transition={SNAP}
                    className="relative z-10 inline-flex items-center justify-center"
                  >
                    <Icon
                      size={17}
                      strokeWidth={active ? 2 : 1.5}
                      className={active ? "text-bone" : "text-ash"}
                    />
                    {id === "notifications" && unread > 0 && (
                      <motion.span
                        key={unread}
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={SNAP}
                        className="absolute -right-2.5 -top-1.5 z-20 flex h-[14px] min-w-[14px] items-center justify-center rounded-full border border-[#0b0c0d] bg-bone px-[3px] text-[8.5px] font-semibold text-ink tnum"
                      >
                        {unread > 9 ? "9+" : unread}
                      </motion.span>
                    )}
                  </motion.span>
                  <motion.span
                    animate={{ color: active ? "#F4F4F2" : "#6B6F74" }}
                    transition={SNAP}
                    className="relative z-10 block w-full truncate text-center text-[9px] leading-tight tracking-normal"
                  >
                    {label}
                  </motion.span>
                </div>
              </Pressable>
            );
          })}
        </div>
      </motion.nav>
    </div>
  );
}

function Pressable({
  children,
  onClick,
  label,
  className = "",
}: {
  children: React.ReactNode;
  onClick: () => void;
  label: string;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      transition={SNAP}
      className={`w-full outline-none focus-visible:ring-1 focus-visible:ring-white/40 ${className}`}
    >
      {children}
    </motion.button>
  );
}
