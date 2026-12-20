"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { GROUPS } from "@/lib/domain/model";
import { cn } from "@/lib/utils";

type Vol = { group: string; sets: number };
const ORDER = ["Грудь", "Спина", "Плечи", "Руки", "Ноги"];

const HEAD_TO_GROUP: Record<string, string> = {};
for (const [g, heads] of Object.entries(GROUPS)) for (const h of heads) HEAD_TO_GROUP[h] = g;

/**
 * «Скульптор» — интерактивная карта мышечных приоритетов и недельного объёма.
 * Монохромный анатомический этюд: интенсивность заливки = число выполненных подходов.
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
  const [active, setActive] = useState<string | null>(null);
  const maxSets = Math.max(1, ...volume.map((v) => v.sets));
  const priorityGroups = new Set(priorities.map((h) => HEAD_TO_GROUP[h]).filter(Boolean));
  const setsOf = (g: string) => volume.find((v) => v.group === g)?.sets ?? 0;
  const intensity = (g: string) => 0.16 + 0.74 * (setsOf(g) / maxSets);

  const pick = (g: string) => {
    const next = active === g ? null : g;
    setActive(next);
    onSelect?.(next);
  };

  const region = (g: string) => ({
    onClick: () => pick(g),
    whileHover: { fillOpacity: Math.min(1, intensity(g) + 0.22) },
    whileTap: { scale: 0.985 },
    style: { transformOrigin: "100px 170px", cursor: "pointer" as const },
    initial: { fillOpacity: 0 },
    animate: { fillOpacity: active && active !== g ? intensity(g) * 0.4 : intensity(g) },
    transition: { type: "spring" as const, stiffness: 120, damping: 20 },
    fill: "#f4f4f1",
    stroke: active === g ? "#ffffff" : "rgba(255,255,255,0.4)",
    strokeWidth: active === g ? 2 : 1.2,
  });

  return (
    <div className={cn("grid grid-cols-[132px_1fr] items-center gap-3", className)}>
      <svg viewBox="0 0 200 340" className="w-full overflow-visible" role="img" aria-label="Карта мышечных групп">
        <defs>
          <radialGradient id="mapGlow" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="170" rx="96" ry="160" fill="url(#mapGlow)" />

        {/* head + neck (neutral study lines) */}
        <circle cx="100" cy="26" r="15" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.4" />
        <path d="M92 39 L92 50 Q100 57 108 50 L108 39" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1.3" />

        {/* Трапеции / Спина */}
        <motion.path
          d="M84 49 Q100 61 116 49 L130 66 Q116 80 100 77 Q84 80 70 66 Z"
          {...region("Спина")}
        />
        {/* Дельты / Плечи */}
        <motion.ellipse cx="57" cy="67" rx="19" ry="15" {...region("Плечи")} />
        <motion.ellipse cx="143" cy="67" rx="19" ry="15" {...region("Плечи")} />

        {/* Грудь */}
        <motion.path d="M99 76 C86 67 66 69 61 83 C58 97 71 108 99 104 Z" {...region("Грудь")} />
        <motion.path d="M101 76 C114 67 134 69 139 83 C142 97 129 108 101 104 Z" {...region("Грудь")} />
        <path d="M100 76 L100 104" stroke="rgba(0,0,0,0.35)" strokeWidth="1.2" />

        {/* Руки — бицепс + предплечье */}
        <motion.path d="M52 74 C40 80 36 98 40 117 C42 127 54 127 56 117 C58 101 62 87 64 79 Z" {...region("Руки")} />
        <motion.path d="M148 74 C160 80 164 98 160 117 C158 127 146 127 144 117 C142 101 138 87 136 79 Z" {...region("Руки")} />
        <motion.path d="M40 120 C34 140 36 159 42 177 C46 185 56 183 56 175 C54 155 54 139 58 123 Z" {...region("Руки")} />
        <motion.path d="M160 120 C166 140 164 159 158 177 C154 185 144 183 144 175 C146 155 146 139 142 123 Z" {...region("Руки")} />

        {/* Корпус (эстетическая штриховка, не входит в генератор) */}
        <path d="M80 108 L120 108 L117 176 Q100 184 83 176 Z" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
        <path d="M100 110 L100 178 M86 128 L114 128 M85 146 L115 146 M86 163 L114 163" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />

        {/* Ноги — квадрицепсы + икры */}
        <motion.path d="M79 181 C66 199 64 234 72 263 C76 277 92 277 94 263 C98 233 98 202 96 184 Z" {...region("Ноги")} />
        <motion.path d="M121 181 C134 199 136 234 128 263 C124 277 108 277 106 263 C102 233 102 202 104 184 Z" {...region("Ноги")} />
        <motion.path d="M74 269 C68 287 70 311 78 323 C84 331 94 327 94 317 C94 297 94 283 92 271 Z" {...region("Ноги")} />
        <motion.path d="M126 269 C132 287 130 311 122 323 C116 331 106 327 106 317 C106 297 106 283 108 271 Z" {...region("Ноги")} />

        {/* priority markers */}
        {ORDER.map((g, i) =>
          priorityGroups.has(g) ? (
            <motion.circle
              key={`p-${g}`}
              cx={[100, 100, 40, 160, 100][i]}
              cy={[92, 60, 66, 96, 250][i]}
              r="3.4"
              fill="#050506"
              stroke="#ffffff"
              strokeWidth="1.6"
              initial={{ scale: 0 }}
              animate={{ scale: [1, 1.35, 1] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: i * 0.2 }}
            />
          ) : null
        )}
      </svg>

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
              onClick={() => pick(g)}
              className={cn(
                "group rounded-2xl border px-3 py-2 text-left transition-all duration-300",
                isActive ? "border-white/25 bg-white/[0.09]" : "border-transparent hover:border-white/10 hover:bg-white/[0.04]"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[13px] font-medium text-bone">
                  {g}
                  {isPrio && <span className="h-1.5 w-1.5 rounded-full bg-bone pulse-dot" title="Приоритет" />}
                </span>
                <span className="num text-[11.5px] text-mist">{sets} подх.</span>
              </div>
              <div className="mt-1.5 h-[3.5px] overflow-hidden rounded-full bg-white/[0.08]">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#777772] to-bone"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${pct}%` }}
                  viewport={{ once: true }}
                  transition={{ type: "spring", stiffness: 90, damping: 20, delay: i * 0.07 }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
