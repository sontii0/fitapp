"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Cpu } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { sendCoachAction } from "@/app/actions";
import { COACH_PROMPTS } from "@/lib/coach";
import type { ChatDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

type Msg = { id: string; role: "user" | "assistant"; content: string };

export default function CoachView({ initial, greeting, contextLabel }: { initial: ChatDTO[]; greeting: string; contextLabel: string }) {
  const [messages, setMessages] = useState<Msg[]>(
    initial.length ? initial.map((m) => ({ id: String(m.id), role: m.role, content: m.content })) : [{ id: "greeting", role: "assistant", content: greeting }]
  );
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, typing]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || typing) return;
    setInput("");
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: "user", content: q }]);
    setTyping(true);
    try {
      const reply = await sendCoachAction(q);
      setMessages((m) => [...m, { id: reply ? String(reply.id) : `a-${Date.now()}`, role: "assistant", content: reply?.content ?? "Связь с тренером прервалась. Попробуйте ещё раз." }]);
    } catch {
      setMessages((m) => [...m, { id: `e-${Date.now()}`, role: "assistant", content: "Не удалось получить ответ. Проверьте подключение и попробуйте снова." }]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <div className="screen flex min-h-dvh flex-col !pb-[104px]">
      <header className="mb-4">
        <div className="flex items-center gap-3">
          <span className="relative grid h-12 w-12 place-items-center rounded-2xl border border-white/12 bg-gradient-to-b from-white/[0.14] to-white/[0.03]">
            <Cpu size={23} className="text-bone" />
            <motion.span className="absolute inset-0 rounded-2xl" animate={{ boxShadow: ["0 0 0 0 rgba(255,255,255,0)", "0 0 24px -4px rgba(255,255,255,0.4)", "0 0 0 0 rgba(255,255,255,0)"] }} transition={{ duration: 3, repeat: Infinity }} />
          </span>
          <div>
            <motion.h1 className="display-lg !text-[32px]" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
              AI-тренер
            </motion.h1>
            <p className="num text-[12.5px] text-mist">Контекст: {contextLabel}</p>
          </div>
        </div>
      </header>

      {/* Messages */}
      <div className="flex flex-col gap-2.5">
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div
              key={m.id}
              layout
              initial={{ opacity: 0, y: 18, scale: 0.97, filter: "blur(5px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className={cn("max-w-[88%] px-4 py-3 text-[14.5px] leading-relaxed", m.role === "user" ? "self-end rounded-[22px] rounded-br-[7px] bg-gradient-to-b from-white to-[#d7d7d2] font-medium text-ink shadow-float" : "glass self-start rounded-[22px] rounded-bl-[7px] text-bone/95")}
            >
              <p className="whitespace-pre-line">{m.content}</p>
            </motion.div>
          ))}
        </AnimatePresence>

        {typing && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass flex w-[72px] items-center justify-center gap-1.5 rounded-[22px] rounded-bl-[7px] px-4 py-3.5">
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="h-2 w-2 rounded-full bg-silver" animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }} />
            ))}
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Prompt chips */}
      <div className="no-scrollbar -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {COACH_PROMPTS.map((p) => (
          <button key={p} type="button" onClick={() => send(p)} className="shrink-0 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-2 text-[12.5px] font-medium text-silver transition-all hover:border-white/25 active:scale-95">
            {p}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 84px)" }}
        className="sticky z-30 mt-3 flex items-center gap-2 rounded-full border border-white/12 bg-[#101013]/92 p-2 pl-5 shadow-float backdrop-blur-xl"
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Спросить тренера…" className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-bone outline-none placeholder:text-faint" />
        <motion.button whileTap={{ scale: 0.88 }} type="submit" disabled={!input.trim() || typing} aria-label="Отправить" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-bone text-ink shadow-glow disabled:opacity-40">
          <ArrowUp size={20} strokeWidth={2.4} />
        </motion.button>
      </form>
    </div>
  );
}
