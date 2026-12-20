"use client";

import { motion, useReducedMotion } from "framer-motion";
import { EASE_OUT, SPRING } from "@/lib/motion";
import { Ouroboros } from "@/components/ui";

export function Splash({ onDone: _onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="grain fixed inset-0 z-[70] overflow-hidden bg-black"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduce ? 0.15 : 0.75, ease: [0.65, 0, 0.35, 1] } }}
    >
      <motion.img
        src="/images/splash-sculpture.jpg"
        alt="FitApp"
        initial={{ scale: reduce ? 1 : 1.08, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: reduce ? 0.2 : 2.2, ease: EASE_OUT }}
        className="absolute inset-0 h-full w-full object-cover object-[50%_20%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/30" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-black via-black/85 to-transparent" />

      <div
        className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-5 px-8"
        style={{ paddingBottom: "max(4rem, calc(env(safe-area-inset-bottom, 0px) + 2.5rem))" }}
      >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.35 }}
          className="flex flex-col items-center gap-3"
        >
          <Ouroboros size={30} color="#F4F4F2" spin={!reduce} />
          <motion.h1
            initial={{ opacity: 0, letterSpacing: "0.55em" }}
            animate={{ opacity: 1, letterSpacing: "0.34em" }}
            transition={{ duration: reduce ? 0.2 : 1.2, delay: 0.45, ease: EASE_OUT }}
            className="pl-[0.34em] text-[34px] font-light text-bone"
          >
            FITAPP
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.68 }}
            transition={{ duration: 0.8, delay: 0.9 }}
            className="text-[11px] uppercase tracking-[0.36em] text-steel"
          >
            сила в повторении
          </motion.p>
        </motion.div>

        <div className="relative h-[3px] w-48 overflow-hidden rounded-full bg-white/15">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: reduce ? 0.25 : 2.1, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: "left" }}
            className="h-full w-full rounded-full bg-gradient-to-r from-steel via-bone to-white shadow-[0_0_12px_rgba(244,244,242,0.55)]"
          />
        </div>
      </div>
    </motion.div>
  );
}
