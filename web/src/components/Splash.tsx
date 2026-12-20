"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { EASE } from "@/components/primitives";

const KEY = "fitapp_splash_seen_v1";

export function Splash() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let timers: number[] = [];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const run = (replay = false) => {
      timers.forEach(clearTimeout);
      timers = [];
      setLeaving(false);
      setShow(true);
      if (!replay) {
        try {
          if (sessionStorage.getItem(KEY) === "1") {
            setShow(false);
            return;
          }
        } catch {
          /* storage unavailable */
        }
      }
      timers.push(window.setTimeout(() => setLeaving(true), reduced ? 350 : 2350));
      timers.push(
        window.setTimeout(() => {
          setShow(false);
          try {
            sessionStorage.setItem(KEY, "1");
          } catch {
            /* ignore */
          }
        }, reduced ? 520 : 3100)
      );
    };

    run(false);
    const replay = () => run(true);
    window.addEventListener("fitapp:replay-splash", replay);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("fitapp:replay-splash", replay);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[200] overflow-hidden bg-black"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.75, ease: EASE } }}
          aria-hidden
        >
          {/* The user-supplied black & white David sculpture — kept as the splash artwork. */}
          <motion.img
            src="/art/splash_sculpture.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[50%_15%]"
            initial={{ scale: 1.14, opacity: 0, filter: "blur(10px)" }}
            animate={leaving ? { scale: 1.05, opacity: 0, filter: "blur(6px)" } : { scale: 1, opacity: 1, filter: "blur(0px)" }}
            transition={{ duration: leaving ? 0.9 : 1.5, ease: EASE }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/10 to-black/85" />
          <motion.div
            className="absolute left-0 right-0 top-[12%] flex justify-center"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: leaving ? 0 : 0.9, y: 0 }}
            transition={{ delay: 0.5, duration: 1, ease: EASE }}
          >
            <span className="label-caps text-[10px] text-white/55">FitApp · Est. MMXXVI</span>
          </motion.div>

          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-5 pb-[max(58px,env(safe-area-inset-bottom))]">
            <motion.div
              initial={{ opacity: 0, y: 16, letterSpacing: "0.62em" }}
              animate={{ opacity: leaving ? 0 : 1, y: 0, letterSpacing: "0.44em" }}
              transition={{ delay: 0.35, duration: 1.05, ease: EASE }}
              className="pl-[0.44em] text-[24px] font-semibold text-bone"
              style={{ textShadow: "0 2px 30px rgba(0,0,0,0.6)" }}
            >
              FITAPP
            </motion.div>
            <div className="relative h-px w-[136px] overflow-hidden rounded-full bg-white/15">
              <motion.span
                className="absolute top-0 h-px w-[46%] rounded-full bg-bone"
                animate={leaving ? { left: "100%", opacity: 0 } : { left: ["-46%", "100%"], opacity: 1 }}
                transition={leaving ? { duration: 0.5 } : { duration: 1.45, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: leaving ? 0 : 1 }}
              transition={{ delay: 0.8, duration: 0.8 }}
              className="pl-[0.3em] text-[9.5px] font-medium uppercase tracking-[0.3em] text-white/45"
            >
              Discipline · Strength · Form
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
