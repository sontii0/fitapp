"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Ouroboros } from "@/components/ui";
import { EASE_OUT, SPRING } from "@/lib/motion";

const PRIMARY_IMAGE = "/images/splash-sculpture.jpg";
const FALLBACK_IMAGE = "/images/sculpture.jpg";

/** Загрузочный экран с реальным прогрессом загрузки изображения. */
export function Splash({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  const doneRef = useRef(onDone);
  const [progress, setProgress] = useState(0);
  const [source, setSource] = useState(PRIMARY_IMAGE);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    let cancelled = false;
    let imageReady = false;
    let finished = false;
    let current = 0;
    const startedAt = Date.now();
    const image = new Image();
    image.src = PRIMARY_IMAGE;

    const finish = () => {
      if (finished || cancelled) return;
      finished = true;
      setProgress(100);
      setClosing(true);
      window.setTimeout(() => {
        if (!cancelled) doneRef.current();
      }, reduce ? 120 : 680);
    };

    image.onload = () => {
      imageReady = true;
    };
    image.onerror = () => {
      imageReady = true;
      if (!cancelled) setSource(FALLBACK_IMAGE);
    };

    const tick = () => {
      if (cancelled) return;
      const elapsed = Date.now() - startedAt;
      // До загрузки полоса движется осторожно, после — доводит до 100%.
      const target = imageReady
        ? Math.min(100, 62 + Math.max(0, elapsed - 500) / 22)
        : Math.min(88, 8 + elapsed / 18);
      current = Math.max(current, Math.round(target));
      setProgress(current);
      if (imageReady && elapsed >= 1800 && current >= 100) {
        finish();
        return;
      }
      window.setTimeout(tick, 55);
    };
    tick();

    // Даже если браузер не отдал onload, экран не останется заблокированным.
    const safety = window.setTimeout(() => {
      imageReady = true;
      if (!cancelled) setSource((current) => (current === PRIMARY_IMAGE ? FALLBACK_IMAGE : current));
    }, 3500);

    return () => {
      cancelled = true;
      window.clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  const stage = progress < 35 ? "подготовка сцены" : progress < 85 ? "загрузка изображения" : "готово к тренировке";

  return (
    <motion.div
      className="grain fixed inset-0 z-[70] overflow-hidden bg-black"
      initial={{ opacity: 1 }}
      animate={closing ? { opacity: 0, scale: 1.015 } : { opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0.12 : 0.68, ease: [0.65, 0, 0.35, 1] }}
      aria-label="FitApp загружается"
    >
      <motion.img
        key={source}
        src={source}
        srcSet={source === PRIMARY_IMAGE ? "/images/splash-mobile.jpg 900w, /images/splash-sculpture.jpg 1530w" : undefined}
        sizes="100vw"
        alt=""
        initial={{ scale: reduce ? 1 : 1.08, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: reduce ? 0.15 : 1.8, ease: EASE_OUT }}
        className="absolute inset-0 h-full w-full object-cover object-[50%_42%]"
        onError={() => setSource(FALLBACK_IMAGE)}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/70" />
      <div className="absolute inset-0 bg-[radial-gradient(90%_55%_at_50%_35%,transparent,rgba(0,0,0,0.35))]" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between px-6 pt-[max(1.5rem,env(safe-area-inset-top))] text-[10px] uppercase tracking-[0.28em] text-steel/70">
        <span>FitApp</span>
        <span className="tnum">{String(progress).padStart(2, "0")}%</span>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-7 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.35 }}
          className="flex flex-col items-center"
        >
          <Ouroboros size={28} color="#F4F4F2" spin={!reduce} />
          <motion.h1
            initial={{ opacity: 0, letterSpacing: "0.45em" }}
            animate={{ opacity: 1, letterSpacing: "0.3em" }}
            transition={{ duration: reduce ? 0.15 : 1.1, delay: 0.45, ease: EASE_OUT }}
            className="mt-4 text-[clamp(2rem,8vw,3.4rem)] font-light text-bone"
          >
            FITAPP
          </motion.h1>
          <p className="mt-2 text-[10px] uppercase tracking-[0.38em] text-steel/70">сила в повторении</p>
        </motion.div>

        <div className="mt-8 w-full max-w-[280px]">
          <div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-ash">
            <span>{stage}</span>
            <span className="tnum">{progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Загрузка FitApp"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-[3px] w-full overflow-hidden rounded-full bg-white/12"
          >
            <motion.div
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ duration: reduce ? 0 : 0.12, ease: "linear" }}
              className="h-full rounded-full bg-bone shadow-[0_0_12px_rgba(244,244,242,0.35)]"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
