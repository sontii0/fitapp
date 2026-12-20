"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { GROUPS } from "@/lib/domain/model";
import { cn } from "@/lib/utils";

type Vol = { group: string; sets: number };
const ORDER = ["Грудь", "Спина", "Плечи", "Руки", "Ноги"] as const;
type GroupName = (typeof ORDER)[number];
type View = "front" | "back";

const HEAD_TO_GROUP: Record<string, string> = {};
for (const [g, heads] of Object.entries(GROUPS)) for (const h of heads) HEAD_TO_GROUP[h] = g;

// Coordinates (in % of the artwork) tuned to the generated anatomical plates.
const MARKERS: Record<View, Partial<Record<GroupName, Array<{ x: number; y: number }>>>> = {
  front: {
    Грудь: [{ x: 50, y: 28.2 }],
    Плечи: [
      { x: 33.2, y: 22.8 },
      { x: 66.8, y: 22.8 },
    ],
    Руки: [
      { x: 31.4, y: 34.2 },
      { x: 68.6, y: 34.2 },
    ],
    Ноги: [
      { x: 42.4, y: 57.4 },
      { x: 57.6, y: 57.4 },
    ],
  },
  back: {
    Спина: [{ x: 50, y: 31.4 }],
    Плечи: [
      { x: 33.6, y: 24.4 },
      { x: 66.4, y: 24.4 },
    ],
    Руки: [
      { x: 31.6, y: 35.4 },
      { x: 68.4, y: 35.4 },
    ],
    Ноги: [
      { x: 43.2, y: 50.6 },
      { x: 56.8, y: 50.6 },
    ],
  },
};

const PREFERRED_VIEW: Record<GroupName, View> = {
  Грудь: "front",
  Спина: "back",
  Плечи: "front",
  Руки: "front",
  Ноги: "front",
};

/**
 * «Скульптор» — премиальная интерактивная анатомическая карта недельного объёма
 * и приоритетов. Использует сгенерированные ч/б пластины в эстетике референсов.
 */
export function MuscleMap({
  volume,
  priorities,
  onSelect,
  className,
}: {
  volume: Vol[];
  priorities: string[];
  onSelect?: (group: string | null) => void;
  className?: string;
}) {
  const [view, setView] = useState<View>("front");
  const [active, setActive] = useState<GroupName | null>(null);

  const maxSets = Math.max(1, ...volume.map((v) => v.sets));
  const priorityGroups = new Set(priorities.map((h) => HEAD_TO_GROUP[h]).filter(Boolean));
  const setsOf = (g: string) => volume.find((v) => v.group === g)?.sets ?? 0;

  const select = (g: GroupName) => {
    const next = active === g ? null : g;
    setActive(next);
    if (next) setView(PREFERRED_VIEW[g]);
    onSelect?.(next);
  };

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {/* Front / Back switch */}
      <div className="mx-auto flex rounded-full border border-white/10 bg-white/[0.04] p-1">
        {(["front", "back"] as const).map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} className="relative rounded-full px-7 py-2 text-[12.5px] font-medium">
            {view === v && (
              <motion.span
                layoutId="muscle-view-pill"
                className="absolute inset-0 rounded-full bg-gradient-to-b from-white to-[#d4d4cf] shadow-[0_8px_20px_-8px_rgba(255,255,255,0.5)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className={cn("relative z-10 transition-colors", view === v ? "text-ink" : "text-mist")}>{v === "front" ? "Спереди" : "Сзади"}</span>
          </button>
        ))}
      </div>

      {/* Anatomical plate with hotspots */}
      <div className="relative mx-auto w-full max-w-[268px]">
        <AnimatePresence mode="wait">
          <motion.img
            key={view}
            src={view === "front" ? "/art/anatomy-front.jpg" : "/art/anatomy-back.jpg"}
            alt={view === "front" ? "Анатомия мышц спереди" : "Анатомия мышц сзади"}
            draggable={false}
            initial={{ opacity: 0, scale: 1.045, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.992, filter: "blur(4px)" }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="block w-full select-none rounded-[22px] border border-white/10 shadow-card"
          />
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-0 rounded-[22px] shadow-[inset_0_0_70px_rgba(0,0,0,0.5)]" />

        {(Object.keys(MARKERS[view]) as GroupName[]).map((g) =>
          (MARKERS[view][g] ?? []).map((p, i) => {
            const isActive = active === g;
            const isPrio = priorityGroups.has(g);
            return (
              <motion.button
                key={`${view}-${g}-${i}`}
                type="button"
                onClick={() => select(g)}
                aria-label={`Мышцы: ${g}`}
                className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 20, delay: 0.12 + i * 0.05 }}
                whileTap={{ scale: 0.78 }}
              >
                <span className="relative grid h-[24px] w-[24px] place-items-center">
                  {(isActive || isPrio) && (
                    <motion.span
                      className={cn("absolute inline-flex h-full w-full rounded-full", isActive ? "bg-bone/45" : "bg-bone/25")}
                      animate={{ scale: [1, 2], opacity: [0.7, 0] }}
                      transition={{ duration: 1.9, repeat: Infinity, ease: "easeOut" }}
                    />
                  )}
                  <span
                    className={cn(
                      "relative block rounded-full border transition-all duration-300",
                      isActive ? "h-3.5 w-3.5 border-ink bg-bone shadow-glow" : isPrio ? "h-3 w-3 border-bone bg-bone/85" : "h-2.5 w-2.5 border-bone/80 bg-ink/70"
                    )}
                  />
                </span>
                <AnimatePresence>
                  {isActive && (
                    <motion.span
                      initial={{ opacity: 0, y: 5, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 3, scale: 0.94 }}
                      transition={{ type: "spring", stiffness: 460, damping: 26 }}
                      className="pointer-events-none absolute left-1/2 top-full z-20 mt-1 -translate-x-1/2 whitespace-nowrap rounded-full bg-bone px-2.5 py-[3px] text-[10px] font-bold uppercase tracking-wide text-ink shadow-float"
                    >
                      {g}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })
        )}
      </div>

      {/* Group volume legend */}
      <div className="flex flex-col gap-1.5">
        {ORDER.map((g, i) => {
          const sets = setsOf(g);
          const pct = Math.round((sets / maxSets) * 100);
          const isActive = active === g;
          const isPrio = priorityGroups.has(g);
          return (
            <button
              key={g}
              type="button"
              onClick={() => select(g)}
              className={cn(
                "flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all duration-300",
                isActive ? "border-white/25 bg-white/[0.09]" : "border-transparent hover:border-white/10 hover:bg-white/[0.04]"
              )}
            >
              <span className="flex w-[86px] shrink-0 items-center gap-1.5 text-[13px] font-medium text-bone">
                {g}
                {isPrio && <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-bone" title="Приоритет" />}
              </span>
              <span className="h-[4px] flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                <motion.span
                  className="block h-full rounded-full bg-gradient-to-r from-[#777772] to-bone"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${pct}%` }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 90, damping: 20, delay: i * 0.06 }}
                />
              </span>
              <span className="num w-[54px] shrink-0 text-right text-[11.5px] text-mist">{sets} подх.</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
