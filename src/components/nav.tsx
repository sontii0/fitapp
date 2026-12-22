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
  { id: "notifications", label: "Уведомления", Icon: Bell },
];

export function Nav({ current, go }: { current: TabId; go: (t: TabId) => void }) {
  const { unread } = useApp();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
      <motion.nav
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ ...SNAP, delay: 0.35 }}
        className="pointer-events-auto w-full max-w-[500px] rounded-[26px] border border-white/[0.09] bg-[#0b0c0d] px-1.5 pt-1.5 pb-1 shadow-[0_24px_60px_rgba(0,0,0,0.7)] backdrop-blur-2xl"
      >
        <div className="flex items-stretch">
          {TABS.map(({ id, label, Icon }) => {
            const active = current === id;
            return (
              <Pressable key={id} onClick={() => go(id)} className="relative flex-1">
                <div className="relative flex flex-col items-center gap-1 rounded-[20px] py-1.5">
                  {active && (
                    <motion.span
                      layoutId="tab-glow"
                      transition={SNAP}
                      className="absolute inset-0 rounded-[20px] border border-white/10 bg-white/[0.07]"
                    />
                  )}
                  <motion.span
                    animate={{ y: active ? -1 : 0, scale: active ? 1.06 : 1 }}
                    transition={SNAP}
                    className="relative z-10"
                  >
                    <Icon
                      size={17}
                      strokeWidth={active ? 2 : 1.5}
                      className={active ? "text-bone" : "text-ash"}
                    />
                  </motion.span>
                  <motion.span
                    animate={{ color: active ? "#F4F4F2" : "#5C5F63", y: active ? 0 : 1 }}
                    transition={SNAP}
                    className="relative z-10 max-w-full truncate whitespace-nowrap text-[8.5px] leading-none tracking-[-0.02em]"
                  >
                    {label}
                  </motion.span>
                  {id === "notifications" && unread > 0 && (
                    <motion.span
                      key={unread}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={SNAP}
                      className="absolute right-[22%] top-0 z-20 flex h-[15px] min-w-[15px] items-center justify-center rounded-full border border-[#0b0c0d] bg-bone px-[3px] text-[9px] font-medium text-ink tnum"
                    >
                      {unread > 9 ? "9+" : unread}
                    </motion.span>
                  )}
                </div>
              </Pressable>
            );
          })}
        </div>
      </motion.nav>
    </div>
  );
}

function Pressable({ children, onClick, className = "" }: { children: React.ReactNode; onClick: () => void; className?: string }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: 0.94 }}
      transition={SNAP}
      className={`outline-none focus-visible:ring-1 focus-visible:ring-white/40 ${className}`}
    >
      {children}
    </motion.button>
  );
}
