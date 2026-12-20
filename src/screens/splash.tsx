"use client";

import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { EASE_OUT, SPRING } from "@/lib/motion";
import { Ouroboros } from "@/components/ui";

const STAGES = [
  { until: 42, text: "Загружаем данные" },
  { until: 78, text: "Собираем программу" },
  { until: 96, text: "Считаем прогрессию" },
  { until: 101, text: "Готово" },
];

export function Splash({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  const [pct, setPct] = useState(0);

  // Полоса загрузки: честный прогресс 0 → 100 за время жизни заставки
  useEffect(() => {
    const controls = animate(0, 100, {
      duration: reduce ? 0.35 : 2.25,
      ease: [0.32, 0.72, 0.24, 1],
      onUpdate: (v) => setPct(Math.round(v)),
    });
    return () => controls.stop();
  }, [reduce]);

  const stage = STAGES.find((s) => pct < s.until)?.text ?? "Готово";

  return (
    <motion.div
      className="grain fixed inset-0 z-[70] overflow-hidden bg-black"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reduce ? 0.15 : 0.9, ease: [0.65, 0, 0.35, 1] } }}
    >
      <motion.img
        src="/images/sculpture.jpg"
        alt=""
        initial={{ scale: reduce ? 1 : 1.13, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: reduce ? 0.2 : 3.4, ease: EASE_OUT }}
        className="absolute inset-0 h-full w-full object-cover object-[50%_16%]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/55" />
      <div className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_42%,transparent_40%,rgba(0,0,0,0.55)_100%)]" />

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-8 pb-14">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.55 }}
          className="flex flex-col items-center gap-3"
        >
          <Ouroboros size={30} color="#F4F4F2" spin={!reduce} />
          <motion.h1
            initial={{ opacity: 0, letterSpacing: "0.6em" }}
            animate={{ opacity: 1, letterSpacing: "0.34em" }}
            transition={{ duration: reduce ? 0.2 : 1.5, delay: 0.7, ease: EASE_OUT }}
            className="pl-[0.34em] text-center text-[34px] font-light text-bone"
          >
            FITAPP
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.62 }}
            transition={{ duration: 1, delay: 1.3 }}
            className="text-[11px] uppercase tracking-[0.4em] text-steel"
          >
            сила в повторении
          </motion.p>
        </motion.div>

        {/* Полоса загрузки с процентами */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 1.0 }}
          className="mt-9 w-64 max-w-[72vw]"
        >
          <div className="mb-2.5 flex items-end justify-between">
            <span className="text-[10.5px] uppercase tracking-[0.26em] text-steel">{stage}</span>
            <span className="text-[13px] font-light text-bone tnum">{pct}%</span>
          </div>
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/12">
            <div
              className="h-full rounded-full bg-gradient-to-r from-white/55 via-bone to-white shadow-[0_0_12px_rgba(244,244,242,0.65)] transition-[width] duration-100 ease-linear"
              style={{ width: `${pct}%` }}
            />
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
