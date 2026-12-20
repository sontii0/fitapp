"use client";

import { motion, useReducedMotion } from "framer-motion";
import { EASE_OUT, SPRING } from "@/lib/motion";
import { Ouroboros } from "@/components/ui";

export function Splash({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className="grain fixed inset-0 z-[70] overflow-hidden bg-black"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduce ? 0.15 : 0.9, ease: [0.65, 0, 0.35, 1] } }}
    >
      <motion.img
        src="images/sculpture.jpg"
        alt=""
        initial={{ scale: reduce ? 1 : 1.14, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: reduce ? 0.2 : 3.2, ease: EASE_OUT }}
        className="absolute inset-0 h-full w-full object-cover object-[60%_35%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/65" />

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-5 px-8 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.75 }}
          className="flex flex-col items-center gap-3"
        >
          <Ouroboros size={30} color="#F4F4F2" spin={!reduce} />
          <motion.h1
            initial={{ opacity: 0, letterSpacing: "0.6em" }}
            animate={{ opacity: 1, letterSpacing: "0.34em" }}
            transition={{ duration: reduce ? 0.2 : 1.5, delay: 0.9, ease: EASE_OUT }}
            className="text-[34px] font-light text-bone"
          >
            FITAPP
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.62 }}
            transition={{ duration: 1, delay: 1.5 }}
            className="text-[11px] uppercase tracking-[0.4em] text-steel"
          >
            сила в повторении
          </motion.p>
        </motion.div>

        <div className="h-px w-44 overflow-hidden bg-white/12">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: reduce ? 0.3 : 2.1, ease: [0.4, 0, 0.2, 1] }}
            style={{ transformOrigin: "left" }}
            className="h-full w-full bg-bone"
          />
        </div>
      </div>
    </motion.div>
  );
}
