"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { SPRING } from "@/lib/motion";

export function Head({
  title,
  sub,
  right,
  onBack,
}: {
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  onBack?: () => void;
}) {
  return (
    <header
      className="flex items-start justify-between gap-3 px-5"
      style={{ paddingTop: "max(1.75rem, calc(env(safe-area-inset-top, 0px) + 1rem))" }}
    >
      <div className="min-w-0 flex-1">
        {onBack && (
          <motion.button
            type="button"
            onClick={onBack}
            whileTap={{ scale: 0.94 }}
            transition={SPRING}
            className="mb-2.5 -ml-1 inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[12px] text-silver"
          >
            Назад
          </motion.button>
        )}
        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING}
          className="break-words text-[30px] leading-[1.08] font-light tracking-[-0.015em] text-bone sm:text-[34px]"
        >
          {title}
        </motion.h1>
        {sub && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING, delay: 0.06 }}
            className="mt-1.5 text-[13px] leading-snug text-silver"
          >
            {sub}
          </motion.p>
        )}
      </div>
      {right && <div className="shrink-0 pt-0.5">{right}</div>}
    </header>
  );
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-2 px-1">
      <span className="text-[11px] uppercase tracking-[0.22em] text-ash">{children}</span>
      {right && <span className="shrink-0 text-[11px] text-ash">{right}</span>}
    </div>
  );
}
