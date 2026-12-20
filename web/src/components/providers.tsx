"use client";

import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Toast = { id: number; text: string };
type ToastCtx = { toast: (text: string) => void };

const Ctx = createContext<ToastCtx>({ toast: () => {} });
export const useToast = () => useContext(Ctx);

export function Providers({ children, reduceMotion }: { children: ReactNode; reduceMotion: boolean }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2400);
  }, []);

  return (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"} transition={{ ease: [0.22, 1, 0.36, 1] }}>
      <Ctx.Provider value={{ toast }}>
        {children}
        <div className="pointer-events-none fixed inset-x-0 z-[120] flex flex-col items-center gap-2 px-6" style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 152px)" }}>
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.94, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 12, scale: 0.96, filter: "blur(4px)" }}
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="glass pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2.5 text-[13.5px] text-bone"
              >
                <CheckCircle2 size={17} className="shrink-0 text-bone" />
                <span className="leading-snug">{t.text}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Ctx.Provider>
    </MotionConfig>
  );
}
