"use client";

import { motion } from "framer-motion";
import { BarChart3, Cpu, Dumbbell, Home, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Navigation structure is preserved exactly from the FitApp product:
// Главная · Тренировки · Питание · Прогресс · AI-тренер (order + positions unchanged).
const ITEMS = [
  { key: "home", label: "Главная", href: "/", Icon: Home },
  { key: "workouts", label: "Тренировки", href: "/workouts", Icon: Dumbbell },
  { key: "nutrition", label: "Питание", href: "/nutrition", Icon: UtensilsCrossed },
  { key: "progress", label: "Прогресс", href: "/progress", Icon: BarChart3 },
  { key: "coach", label: "AI-тренер", href: "/coach", Icon: Cpu },
] as const;

export function BottomNav() {
  const pathname = usePathname();

  const activeKey = (() => {
    if (pathname === "/") return "home";
    if (pathname.startsWith("/workouts") || pathname.startsWith("/train")) return "workouts";
    if (pathname.startsWith("/nutrition")) return "nutrition";
    if (pathname.startsWith("/progress")) return "progress";
    if (pathname.startsWith("/coach")) return "coach";
    // Notifications and Profile open from the Home header — keep Home highlighted.
    if (pathname.startsWith("/notifications") || pathname.startsWith("/profile") || pathname.startsWith("/onboarding")) return "home";
    return "home";
  })();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[80] mx-auto w-full max-w-[440px] px-3 pb-[max(10px,env(safe-area-inset-bottom))]">
      <motion.nav
        initial={{ y: 90, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 28, delay: 0.15 }}
        className="glass pointer-events-auto grid grid-cols-5 gap-0.5 rounded-[26px] p-1.5"
        aria-label="Основная навигация"
      >
        {ITEMS.map(({ key, label, href, Icon }) => {
          const active = activeKey === key;
          return (
            <Link key={key} href={href} className="relative outline-none" aria-current={active ? "page" : undefined}>
              <motion.span
                whileTap={{ scale: 0.9 }}
                transition={{ type: "spring", stiffness: 520, damping: 30 }}
                className="relative flex flex-col items-center gap-[3px] rounded-[19px] px-1 py-2"
              >
                {active && (
                  <motion.span
                    layoutId="fitapp-nav-pill"
                    className="absolute inset-0 rounded-[19px] border border-white/10 bg-gradient-to-b from-white/[0.16] to-white/[0.05] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <motion.span
                  className="relative z-10 grid place-items-center"
                  animate={active ? { y: -1, scale: 1.06 } : { y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 480, damping: 26 }}
                >
                  <Icon
                    size={22}
                    strokeWidth={active ? 2.3 : 1.8}
                    className={cn("transition-colors duration-300", active ? "text-bone" : "text-faint")}
                    fill={active && key === "home" ? "currentColor" : "none"}
                    fillOpacity={active && key === "home" ? 0.18 : 0}
                  />
                </motion.span>
                <span
                  className={cn(
                    "relative z-10 max-w-full truncate text-[10px] font-medium leading-none tracking-[0.01em] transition-colors duration-300",
                    active ? "text-bone" : "text-faint"
                  )}
                >
                  {label}
                </span>
                {active && (
                  <motion.span
                    layoutId="fitapp-nav-dot"
                    className="absolute -bottom-[1px] z-10 h-[3px] w-[3px] rounded-full bg-bone"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </motion.span>
            </Link>
          );
        })}
      </motion.nav>
    </div>
  );
}
