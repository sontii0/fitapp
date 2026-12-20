"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Head } from "@/components/head";
import { Card, Ouroboros, Press } from "@/components/ui";
import { SNAP, SPRING } from "@/lib/motion";
import { useApp } from "@/lib/store";
import type { ScreenProps } from "./types";

type Msg = { id: number; role: "user" | "ai"; text: string };

const QUICK = ["Что сегодня?", "Как закрыть белок?", "Оценить прогресс", "Когда отдыхать?"];

export function CoachScreen(_: ScreenProps) {
  const { profile, sessions, meals, askCoach } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: 0,
      role: "ai",
      text: `Я вижу вашу программу, историю тренировок и сегодняшнее питание. Спрашивайте по делу — отвечу вашими же цифрами.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    setInput("");
    setMsgs((m) => [...m, { id: Date.now(), role: "user", text: t }]);
    setBusy(true);
    try {
      const reply = await askCoach(t);
      setMsgs((m) => [...m, { id: Date.now() + 1, role: "ai", text: reply }]);
    } catch {
      setMsgs((m) => [...m, { id: Date.now() + 1, role: "ai", text: "Не удалось связаться с тренером. Проверьте соединение и повторите." }]);
    } finally {
      setBusy(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const kcal = meals.filter((m) => m.date === today).reduce((s, m) => s + m.kcal, 0);

  return (
    <div
      className="flex h-[100dvh] flex-col"
      style={{ paddingBottom: "calc(88px + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="shrink-0">
        <Head
          title="AI-тренер"
          sub="Контекст собран из ваших данных"
          right={
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
              <Sparkles size={16} strokeWidth={1.6} className="text-steel" />
            </span>
          }
        />

        <div className="no-bar mt-4 flex flex-nowrap gap-2 overflow-x-auto px-5 pb-1">
          {[
            { l: "Профиль", v: `${profile?.weightKg ?? 80} кг` },
            { l: "Тренировки", v: `${sessions.length} сессий` },
            { l: "Питание", v: `${kcal} ккал` },
            { l: "Цель", v: profile?.goal === "muscle" ? "масса" : profile?.goal === "strength" ? "сила" : "форма" },
          ].map((c, i) => (
            <motion.span
              key={c.l}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SNAP, delay: i * 0.05 }}
              className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11.5px] text-silver"
            >
              <span className="mr-1 text-ash">{c.l}:</span>
              {c.v}
            </motion.span>
          ))}
        </div>
      </div>

      <div className="no-bar min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-4">
        <div className="space-y-3.5">
          <AnimatePresence initial={false}>
            {msgs.map((m, i) => (
              <motion.div
                key={m.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={SPRING}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[86%] whitespace-pre-wrap break-words rounded-[22px] px-4 py-3 text-[14px] leading-relaxed ${
                    m.role === "user"
                      ? "rounded-br-[8px] bg-bone text-ink"
                      : "rounded-bl-[8px] border border-white/[0.09] bg-white/[0.045] text-bone"
                  }`}
                >
                  {m.role === "ai" && (
                    <span className="mb-1.5 flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.16em] text-ash">
                      <Ouroboros size={11} /> тренер
                    </span>
                  )}
                  {m.text}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          <AnimatePresence>
            {busy && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex justify-start"
              >
                <div className="flex items-center gap-2 rounded-[22px] rounded-bl-[8px] border border-white/[0.09] bg-white/[0.045] px-4 py-3.5">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
                      transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.16 }}
                      className="h-1.5 w-1.5 rounded-full bg-steel"
                    />
                  ))}
                  <span className="ml-1 text-[12px] text-ash">анализирует данные</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={endRef} />
        </div>
      </div>

      <div className="shrink-0 border-t border-white/[0.06] bg-ink/95 px-5 pb-2 pt-3 backdrop-blur-xl">
        <div className="no-bar -mx-1 mb-2.5 flex flex-nowrap gap-2 overflow-x-auto px-1">
          {QUICK.map((q) => (
            <Press key={q} onClick={() => send(q)} className="shrink-0">
              <span className="inline-flex items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11.5px] text-silver">
                {q}
              </span>
            </Press>
          ))}
        </div>
        <Card className="flex items-center gap-2 px-3 py-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void send(input);
            }}
            placeholder="Спросите тренера…"
            className="min-w-0 flex-1 bg-transparent px-2 py-2 text-[14.5px] text-bone outline-none placeholder:text-ash"
          />
          <Press
            onClick={() => send(input)}
            disabled={!input.trim() || busy}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bone text-ink disabled:opacity-30"
          >
            <ArrowUp size={17} strokeWidth={2.2} />
          </Press>
        </Card>
      </div>
    </div>
  );
}
