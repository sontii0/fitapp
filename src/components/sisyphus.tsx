"use client";

import { motion, useReducedMotion } from "framer-motion";

// Сизиф из ассетов FitApp: три слоя одной картинки — фон, фигура и камень.
// Внутренний блок повторяет пропорции оригинала, поэтому слои всегда совпадают с фоном.
// Фигура «дышит» и подаётся вперёд, камень с задержкой смещается и поворачивается,
// как будто его толкают. Всё очень медленно и едва заметно.
const W = 699;
const H = 890;
const FIG = { x: 0, y: 248, w: 539, h: 626 };
const ROCK = { x: 338, y: 52, w: 361, h: 421 };

const box = (b: typeof FIG) => ({
  position: "absolute" as const,
  left: `${(b.x / W) * 100}%`,
  top: `${(b.y / H) * 100}%`,
  width: `${(b.w / W) * 100}%`,
  height: `${(b.h / H) * 100}%`,
});

export function Sisyphus({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();
  const loop = (delay: number) =>
    reduce
      ? { duration: 0 }
      : { duration: 8, repeat: Infinity, repeatType: "reverse" as const, delay, ease: "easeInOut" as const };

  return (
    <div className={`absolute inset-0 overflow-hidden ${className}`}>
      <div className="absolute left-1/2 top-0 h-full -translate-x-1/2" style={{ aspectRatio: `${W} / ${H}` }}>
        <img src="/art/sis_base.jpg" alt="" className="absolute inset-0 h-full w-full" />
        <motion.img
          src="/art/sis_figure.png"
          alt=""
          style={box(FIG)}
          animate={{ x: [0, 3], rotate: [-0.35, 0.35], scaleY: [1, 1.007] }}
          transition={loop(0)}
        />
        <motion.img
          src="/art/sis_boulder.png"
          alt=""
          style={box(ROCK)}
          animate={{ x: [0, 3.5], y: [0, -3], rotate: [-0.7, 0.7] }}
          transition={loop(1.1)}
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/10" />
    </div>
  );
}
