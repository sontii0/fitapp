"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useMemo, useRef, useState } from "react";
import { Card, Press } from "@/components/ui";
import { SNAP, SPRING } from "@/lib/motion";
import { GROUPS } from "@/lib/profile/model";

/* ————————————————————————————————————————————————————————————————
   Карта приоритетов недели: живая «каменная» фигура атлета.
   — разворот Перед/Зад настоящим 3D-переворотом (rotateY, две грани);
   — каждая выбранная группа подсвечивается пульсирующими маркерами
     прямо на мышцах + мягким свечением;
   — фигура слегка «дышит» и наклоняется за пальцем/курсором (параллакс).
   ———————————————————————————————————————————————————————————————— */

type View = "front" | "back";
type Spot = { x: number; y: number };

// Координаты маркеров в % от кадра фигуры (front/back — парные изображения)
const SPOTS: Record<View, Record<string, Spot[]>> = {
  front: {
    "Грудь": [{ x: 50, y: 26.5 }],
    "Плечи": [
      { x: 34.5, y: 23.5 },
      { x: 65.5, y: 23.5 },
    ],
    "Руки": [
      { x: 30.5, y: 37 },
      { x: 69.5, y: 37 },
    ],
    "Ноги": [
      { x: 43.5, y: 60 },
      { x: 56.5, y: 60 },
    ],
    "Спина": [],
  },
  back: {
    "Спина": [{ x: 50, y: 31 }],
    "Плечи": [
      { x: 32.5, y: 23 },
      { x: 67.5, y: 23 },
    ],
    "Руки": [
      { x: 28.5, y: 37 },
      { x: 71.5, y: 37 },
    ],
    "Ноги": [
      { x: 50, y: 48.5 },
      { x: 44, y: 62 },
      { x: 56, y: 62 },
    ],
    "Грудь": [],
  },
};

// На каком виде группа видна лучше всего — туда фигура развернётся сама
const HOME_VIEW: Record<string, View> = {
  "Грудь": "front",
  "Плечи": "front",
  "Руки": "front",
  "Ноги": "front",
  "Спина": "back",
};

const GROUP_NAMES = Object.keys(GROUPS);

export function MuscleMap({ muscles }: { muscles: string[] }) {
  const reduce = useReducedMotion();

  // часть мышцы → её группа (для подсветки приоритетов из профиля)
  const headToGroup = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [g, heads] of Object.entries(GROUPS)) for (const h of heads) map[h] = g;
    return map;
  }, []);
  const priorityGroups = useMemo(
    () => new Set(muscles.map((m) => headToGroup[m]).filter(Boolean)),
    [muscles, headToGroup],
  );
  const priorityHeads = useMemo(() => {
    const byGroup: Record<string, string[]> = {};
    for (const m of muscles) {
      const g = headToGroup[m];
      if (g) (byGroup[g] ??= []).push(m);
    }
    return byGroup;
  }, [muscles, headToGroup]);

  const firstPriority = GROUP_NAMES.find((g) => priorityGroups.has(g)) ?? "Грудь";
  const [selected, setSelected] = useState<string>(firstPriority);
  const [view, setView] = useState<View>(HOME_VIEW[firstPriority] ?? "front");

  const select = (g: string) => {
    setSelected(g);
    const hv = HOME_VIEW[g];
    if (hv && hv !== view) setView(hv);
  };

  // Ручной разворот: подсветка не должна «теряться» на стороне без маркеров
  const flipTo = (v: View) => {
    setView(v);
    if (!(SPOTS[v] as Record<string, Spot[]>)[selected]?.length) {
      setSelected(v === "back" ? "Спина" : "Грудь");
    }
  };

  /* Параллакс: фигура наклоняется за пальцем/курсором */
  const wrapRef = useRef<HTMLDivElement>(null);
  const rx = useSpring(useMotionValue(0), { stiffness: 120, damping: 16, mass: 0.6 });
  const ry = useSpring(useMotionValue(0), { stiffness: 120, damping: 16, mass: 0.6 });
  const onTilt = (e: React.PointerEvent) => {
    if (reduce || e.pointerType === "touch") return;
    const r = wrapRef.current?.getBoundingClientRect();
    if (!r) return;
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(px * 7);
    rx.set(-py * 5);
  };
  const resetTilt = () => {
    rx.set(0);
    ry.set(0);
  };

  const face = (v: View) => (
    <div
      className="absolute inset-0"
      style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: v === "back" ? "rotateY(180deg)" : undefined }}
    >
      <img
        src={v === "front" ? "/art/anatomy-front.jpg" : "/art/anatomy-back.jpg"}
        alt={v === "front" ? "Мышцы спереди" : "Мышцы сзади"}
        draggable={false}
        className="absolute inset-0 h-full w-full select-none rounded-[20px] object-cover"
      />
      <div className="pointer-events-none absolute inset-0 rounded-[20px] shadow-[inset_0_0_60px_rgba(0,0,0,0.55)]" />
      {(SPOTS[v] as Record<string, Spot[]>)[selected]?.map((s, i) => (
        <Marker key={`${selected}-${i}`} x={s.x} y={s.y} strong reduce={!!reduce} delay={i * 0.12} />
      ))}
      {GROUP_NAMES.filter((g) => g !== selected && priorityGroups.has(g)).map((g) =>
        (SPOTS[v] as Record<string, Spot[]>)[g]?.map((s, i) => (
          <Marker key={`${g}-${i}`} x={s.x} y={s.y} reduce={!!reduce} onClick={() => select(g)} />
        )),
      )}
      {GROUP_NAMES.filter((g) => g !== selected && !priorityGroups.has(g)).map((g) =>
        (SPOTS[v] as Record<string, Spot[]>)[g]?.map((s, i) => (
          <button
            key={`dim-${g}-${i}`}
            type="button"
            aria-label={g}
            onClick={() => select(g)}
            className="absolute z-10 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            <span className="h-[5px] w-[5px] rounded-full bg-white/35 transition-all duration-300 hover:bg-white/70" />
          </button>
        )),
      )}
    </div>
  );

  return (
    <Card className="p-5">
      {/* Переключатель вида + подпись приоритетов */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex rounded-full border border-white/10 bg-black/30 p-1">
          {(["front", "back"] as const).map((v) => (
            <Press key={v} onClick={() => flipTo(v)} className="relative">
              <span className="relative block rounded-full px-3.5 py-1.5 text-[11.5px]">
                {view === v && (
                  <motion.span layoutId="mm-view-pill" transition={SNAP} className="absolute inset-0 rounded-full bg-bone" />
                )}
                <span className={`relative z-10 transition-colors duration-300 ${view === v ? "font-medium text-ink" : "text-silver"}`}>
                  {v === "front" ? "Перед" : "Зад"}
                </span>
              </span>
            </Press>
          ))}
        </div>
        <span className="min-w-0 truncate text-right text-[11px] text-ash">
          {muscles.length ? muscles.join(" · ") : "приоритеты не заданы"}
        </span>
      </div>

      {/* Фигура: параллакс → дыхание → 3D-разворот */}
      <div
        ref={wrapRef}
        onPointerMove={onTilt}
        onPointerLeave={resetTilt}
        className="relative mx-auto mt-4 w-full max-w-[300px]"
        style={{ perspective: 1100 }}
      >
        {/* пол + мягкая тень под фигурой */}
        <div className="pointer-events-none absolute inset-x-8 bottom-1 h-8 rounded-[100%] bg-black/70 blur-xl" />
        <motion.div style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }} className="relative">
          <motion.div
            animate={reduce ? undefined : { y: [0, -5, 0] }}
            transition={reduce ? undefined : { duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            className="relative"
            style={{ transformStyle: "preserve-3d" }}
          >
            <motion.div
              initial={false}
              animate={{ rotateY: view === "back" ? 180 : 0 }}
              transition={reduce ? { duration: 0.25 } : { type: "spring", stiffness: 65, damping: 15, mass: 0.9 }}
              className="relative aspect-[4/5] w-full"
              style={{ transformStyle: "preserve-3d" }}
            >
              {face("front")}
              {face("back")}
            </motion.div>
          </motion.div>
        </motion.div>

        {/* подпись выбранной группы поверх нижнего края */}
        <div className="pointer-events-none absolute inset-x-0 -bottom-1 flex justify-center">
          <AnimatePresence mode="wait">
            <motion.span
              key={selected + view}
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={SNAP}
              className="rounded-full border border-white/15 bg-black/60 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-bone backdrop-blur-md"
            >
              {selected}
              {priorityGroups.has(selected) ? " · приоритет" : ""}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>

      {/* Группы: выбор подсвечивает мышцы на фигуре */}
      <div className="mt-5 flex flex-wrap gap-1.5">
        {GROUP_NAMES.map((g) => {
          const isSel = selected === g;
          const isPrio = priorityGroups.has(g);
          return (
            <Press key={g} onClick={() => select(g)} whileTap={0.94}>
              <motion.span
                animate={{
                  backgroundColor: isSel ? "rgba(244,244,242,1)" : isPrio ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.03)",
                  color: isSel ? "#0A0A0B" : isPrio ? "#F4F4F2" : "#8A8F98",
                  borderColor: isSel ? "rgba(244,244,242,1)" : isPrio ? "rgba(244,244,242,0.45)" : "rgba(255,255,255,0.08)",
                }}
                transition={SNAP}
                className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px]"
              >
                <motion.span
                  animate={{ scale: isSel ? [1, 1.5, 1] : 1, opacity: isPrio || isSel ? 1 : 0.35 }}
                  transition={isSel && !reduce ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : SNAP}
                  className={`h-1.5 w-1.5 rounded-full ${isSel ? "bg-ink" : "bg-bone"}`}
                />
                {g}
              </motion.span>
            </Press>
          );
        })}
      </div>

      {/* Что именно в приоритете у выбранной группы */}
      <div className="mt-3 min-h-[20px]">
        <AnimatePresence mode="wait">
          <motion.p
            key={selected}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={SNAP}
            className="text-[12px] leading-snug text-silver"
          >
            {priorityHeads[selected]?.length
              ? `В фокусе недели: ${priorityHeads[selected].join(" · ").toLowerCase()}`
              : `${selected} — без отдельного акцента на этой неделе. Нажмите группу, чтобы подсветить её на фигуре.`}
          </motion.p>
        </AnimatePresence>
      </div>
    </Card>
  );
}

/* Маркер на мышце: ядро + расходящиеся кольца + широкое свечение */
function Marker({
  x,
  y,
  strong = false,
  reduce,
  delay = 0,
  onClick,
}: {
  x: number;
  y: number;
  strong?: boolean;
  reduce: boolean;
  delay?: number;
  onClick?: () => void;
}) {
  const body = (
    <>
      {/* широкое мягкое свечение */}
      <motion.span
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: strong ? 0.85 : 0.45, scale: 1 }}
        transition={{ ...SPRING, delay }}
        className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${
          strong ? "h-16 w-16" : "h-10 w-10"
        }`}
        style={{
          background: strong
            ? "radial-gradient(circle, rgba(244,244,242,0.5) 0%, rgba(244,244,242,0.14) 45%, transparent 70%)"
            : "radial-gradient(circle, rgba(244,244,242,0.32) 0%, transparent 65%)",
        }}
      />
      {/* расходящиеся кольца у выбранной группы */}
      {strong &&
        !reduce &&
        [0, 1].map((k) => (
          <motion.span
            key={k}
            className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-bone/70"
            animate={{ scale: [0.6, 2.6], opacity: [0.85, 0] }}
            transition={{ duration: 1.9, repeat: Infinity, delay: delay + k * 0.95, ease: "easeOut" }}
          />
        ))}
      {/* ядро */}
      <motion.span
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ ...SNAP, delay }}
        className={`relative rounded-full ${
          strong
            ? "h-[11px] w-[11px] bg-bone shadow-[0_0_14px_rgba(244,244,242,0.95)] ring-2 ring-black/40"
            : "h-2 w-2 bg-bone/85 shadow-[0_0_8px_rgba(244,244,242,0.7)]"
        }`}
      />
    </>
  );

  const cls = "absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center";
  const style = { left: `${x}%`, top: `${y}%`, width: 44, height: 44 } as const;

  if (!onClick)
    return (
      <span className={cls} style={style}>
        {body}
      </span>
    );
  return (
    <button type="button" aria-label="Выбрать группу" onClick={onClick} className={cls} style={style}>
      {body}
    </button>
  );
}
