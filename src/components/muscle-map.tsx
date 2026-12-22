"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui";
import { SNAP } from "@/lib/motion";
import { GROUPS, MUSCLES } from "@/lib/profile/model";

type Side = "front" | "back";
type MuscleShape = { head: string; d: string };
type BBox = { minX: number; minY: number; maxX: number; maxY: number; cx: number; cy: number; w: number; h: number };

const VIEW_W = 240;
const VIEW_H = 420;
const CAMERA = { type: "spring" as const, stiffness: 170, damping: 28, mass: 0.95 };

const BASE = {
  torso:
    "M91 82C99 73 111 70 120 70C129 70 141 73 149 82C155 99 151 124 146 145C143 161 148 177 143 190L97 190C92 177 97 161 94 145C89 124 85 99 91 82Z",
  armL:
    "M88 82C75 82 65 91 61 108L51 158C48 174 52 187 60 190C68 192 73 183 75 169L84 124C88 109 94 96 88 82Z",
  armR:
    "M152 82C165 82 175 91 179 108L189 158C192 174 188 187 180 190C172 192 167 183 165 169L156 124C152 109 146 96 152 82Z",
  legL:
    "M99 184C88 188 82 204 82 225L85 274C86 296 82 324 82 348C82 363 91 369 99 364C106 359 104 344 104 328L107 276C109 248 113 218 116 190Z",
  legR:
    "M141 184C152 188 158 204 158 225L155 274C154 296 158 324 158 348C158 363 149 369 141 364C134 359 136 344 136 328L133 276C131 248 127 218 124 190Z",
};

// Существующие анатомические пластины: не заменяем человека, только используем их как точные маски.
const FRONT: MuscleShape[] = [
  { head: "Верх груди", d: "M116 91C103 87 91 91 88 101C99 106 109 105 116 101Z" },
  { head: "Верх груди", d: "M124 91C137 87 149 91 152 101C141 106 131 105 124 101Z" },
  { head: "Середина груди", d: "M116 105C102 103 91 108 89 119C101 125 111 121 116 115Z" },
  { head: "Середина груди", d: "M124 105C138 103 149 108 151 119C139 125 129 121 124 115Z" },
  { head: "Низ груди", d: "M116 121C104 121 97 127 99 137C107 140 114 135 117 129Z" },
  { head: "Низ груди", d: "M124 121C136 121 143 127 141 137C133 140 126 135 123 129Z" },
  { head: "Передняя дельта", d: "M91 82C78 82 69 91 67 104C77 109 86 103 92 94Z" },
  { head: "Передняя дельта", d: "M149 82C162 82 171 91 173 104C163 109 154 103 148 94Z" },
  { head: "Средняя дельта", d: "M75 91C65 98 62 113 65 124C73 123 80 116 84 105Z" },
  { head: "Средняя дельта", d: "M165 91C175 98 178 113 175 124C167 123 160 116 156 105Z" },
  { head: "Бицепс", d: "M82 105C72 108 68 123 69 139C75 143 82 137 85 124Z" },
  { head: "Бицепс", d: "M158 105C168 108 172 123 171 139C165 143 158 137 155 124Z" },
  { head: "Трицепс", d: "M65 111C57 121 57 145 62 157C68 154 71 141 70 128Z" },
  { head: "Трицепс", d: "M175 111C183 121 183 145 178 157C172 154 169 141 170 128Z" },
  { head: "Квадрицепсы", d: "M98 198C89 204 87 224 89 249C91 269 94 282 101 286C108 277 110 256 111 233C111 214 108 201 98 198Z" },
  { head: "Квадрицепсы", d: "M142 198C151 204 153 224 151 249C149 269 146 282 139 286C132 277 130 256 129 233C129 214 132 201 142 198Z" },
  { head: "Икры", d: "M87 294C84 307 84 327 87 340C91 345 96 341 98 332L99 300Z" },
  { head: "Икры", d: "M153 294C156 307 156 327 153 340C149 345 144 341 142 332L141 300Z" },
];

const BACK: MuscleShape[] = [
  { head: "Верхняя трапеция", d: "M120 76C105 76 94 84 91 96C103 101 113 97 120 89C127 97 137 101 149 96C146 84 135 76 120 76Z" },
  { head: "Средняя трапеция", d: "M120 91C106 96 99 112 100 128L120 145L140 128C141 112 134 96 120 91Z" },
  { head: "Широчайшие", d: "M98 103C86 111 84 132 92 151C102 157 111 148 116 133Z" },
  { head: "Широчайшие", d: "M142 103C154 111 156 132 148 151C138 157 129 148 124 133Z" },
  { head: "Задняя дельта", d: "M91 82C78 82 69 91 67 104C77 109 86 103 92 94Z" },
  { head: "Задняя дельта", d: "M149 82C162 82 171 91 173 104C163 109 154 103 148 94Z" },
  { head: "Средняя дельта", d: "M75 91C65 98 62 113 65 124C73 123 80 116 84 105Z" },
  { head: "Средняя дельта", d: "M165 91C175 98 178 113 175 124C167 123 160 116 156 105Z" },
  { head: "Трицепс", d: "M82 105C72 108 68 123 69 139C75 143 82 137 85 124Z" },
  { head: "Трицепс", d: "M158 105C168 108 172 123 171 139C165 143 158 137 155 124Z" },
  { head: "Ягодицы", d: "M99 178C88 178 82 189 85 204C94 211 110 207 117 195C120 190 120 183 99 178Z" },
  { head: "Ягодицы", d: "M141 178C152 178 158 189 155 204C146 211 130 207 123 195C120 190 120 183 141 178Z" },
  { head: "Бицепс бедра", d: "M98 207C89 213 87 232 90 252C94 263 101 263 107 253C112 235 110 215 98 207Z" },
  { head: "Бицепс бедра", d: "M142 207C151 213 153 232 150 252C146 263 139 263 133 253C128 235 130 215 142 207Z" },
  { head: "Икры", d: "M87 294C84 307 84 327 87 340C91 345 96 341 98 332L99 300Z" },
  { head: "Икры", d: "M153 294C156 307 156 327 153 340C149 345 144 341 142 332L141 300Z" },
];

const FRONT_ONLY = new Set(["Верх груди", "Середина груди", "Низ груди", "Передняя дельта", "Бицепс", "Квадрицепсы"]);
const BACK_ONLY = new Set(["Верхняя трапеция", "Средняя трапеция", "Широчайшие", "Задняя дельта", "Ягодицы", "Бицепс бедра"]);
const GROUP_SIDE: Record<string, Side> = { Грудь: "front", Спина: "back" };

function shapesFor(side: Side) {
  return side === "front" ? FRONT : BACK;
}

function groupOf(head: string) {
  return Object.keys(GROUPS).find((group) => GROUPS[group].includes(head)) ?? null;
}

function preferredSide(head: string): Side | null {
  if (FRONT_ONLY.has(head)) return "front";
  if (BACK_ONLY.has(head)) return "back";
  return null;
}

function pathBBox(d: string): BBox {
  const nums = d.match(/-?\d+\.?\d*/g)?.map(Number) ?? [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    minX = Math.min(minX, nums[i]);
    minY = Math.min(minY, nums[i + 1]);
    maxX = Math.max(maxX, nums[i]);
    maxY = Math.max(maxY, nums[i + 1]);
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: VIEW_W, maxY: VIEW_H, cx: VIEW_W / 2, cy: VIEW_H / 2, w: VIEW_W, h: VIEW_H };
  return { minX, minY, maxX, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY };
}

function unionBox(shapes: MuscleShape[]): BBox | null {
  if (!shapes.length) return null;
  const boxes = shapes.map((shape) => pathBBox(shape.d));
  const minX = Math.min(...boxes.map((b) => b.minX));
  const minY = Math.min(...boxes.map((b) => b.minY));
  const maxX = Math.max(...boxes.map((b) => b.maxX));
  const maxY = Math.max(...boxes.map((b) => b.maxY));
  return { minX, minY, maxX, maxY, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY };
}

function cameraFrom(box: BBox | null) {
  if (!box) return { x: 0, y: 0, scale: 1 };
  // Поля небольшие: мышца остаётся целиком в кадре, но камера действительно приближает.
  const padX = Math.max(14, box.w * 0.18);
  const padY = Math.max(18, box.h * 0.24);
  const w = Math.max(36, box.w + padX * 2);
  const h = Math.max(48, box.h + padY * 2);
  const scale = Math.min(1.82, Math.max(1, Math.min(VIEW_W / w, VIEW_H / h)));
  return { x: VIEW_W / 2 - box.cx * scale, y: VIEW_H / 2 - box.cy * scale, scale };
}

function Anatomy({
  side,
  muscles,
  lit,
  onFocus,
  pulse,
  camera,
}: {
  side: Side;
  muscles: string[];
  lit: string[];
  onFocus: (head: string) => void;
  pulse: number;
  camera: { x: number; y: number; scale: number };
}) {
  const reduce = useReducedMotion();
  const shapes = shapesFor(side);
  const id = `muscle-${side}`;
  const isPriority = (head: string) => muscles.includes(head);
  const isLit = (head: string) => lit.includes(head);
  const selected = shapes.filter((shape) => isLit(shape.head));

  return (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="h-full w-full overflow-visible" role="img" aria-label={side === "front" ? "Передняя анатомическая модель" : "Задняя анатомическая модель"}>
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#262a2e" />
          <stop offset="48%" stopColor="#15181b" />
          <stop offset="100%" stopColor="#0b0d0f" />
        </linearGradient>
        <linearGradient id={`${id}-base`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34393e" />
          <stop offset="55%" stopColor="#202428" />
          <stop offset="100%" stopColor="#141719" />
        </linearGradient>
        <linearGradient id={`${id}-active`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f4f4f2" />
          <stop offset="100%" stopColor="#c5c8cc" />
        </linearGradient>
        <radialGradient id={`${id}-halo`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="rgba(244,244,242,0.12)" />
          <stop offset="100%" stopColor="rgba(244,244,242,0)" />
        </radialGradient>
        <radialGradient id={`${id}-image-fade`} cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="white" stopOpacity="0.9" />
          <stop offset="62%" stopColor="white" stopOpacity="0.45" />
          <stop offset="100%" stopColor="black" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-image-mask`}>
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill={`url(#${id}-image-fade)`} />
        </mask>
        <filter id={`${id}-shadow`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#000000" floodOpacity="0.65" />
        </filter>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            values="1 0 0 0 0.96  0 1 0 0 0.95  0 0 1 0 0.93  0 0 0 0.9 0"
            result="tint"
          />
          <feMerge>
            <feMergeNode in="tint" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <motion.g
        initial={false}
        animate={{ x: camera.x, y: camera.y, scale: camera.scale }}
        transition={reduce ? { duration: 0 } : CAMERA}
        style={{ originX: 0, originY: 0 }}
      >
      <image
        href={side === "front" ? "/images/muscle-front.jpg" : "/images/muscle-back.jpg"}
        x="0"
        y="0"
        width={VIEW_W}
        height={VIEW_H}
        preserveAspectRatio="xMidYMid meet"
        opacity="0.62"
        mask={`url(#${id}-image-mask)`}
        style={{ mixBlendMode: "screen" }}
      />
      <ellipse cx="120" cy="190" rx="112" ry="190" fill={`url(#${id}-halo)`} />
      <g filter={`url(#${id}-shadow)`}>
        <circle cx="120" cy="38" r="25" fill={`url(#${id}-body)`} stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
        <path d="M105 57H135L139 78H101Z" fill={`url(#${id}-body)`} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <path d={BASE.torso} fill={`url(#${id}-body)`} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <path d={BASE.armL} fill={`url(#${id}-body)`} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <path d={BASE.armR} fill={`url(#${id}-body)`} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <path d={BASE.legL} fill={`url(#${id}-body)`} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
        <path d={BASE.legR} fill={`url(#${id}-body)`} stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
      </g>

      {side === "front" ? (
        <g opacity="0.22" stroke="rgba(255,255,255,0.4)" strokeWidth="1" fill="none">
          <path d="M120 73V181M104 145H136M101 157H139M103 169H137" />
        </g>
      ) : (
        <path d="M120 76V174" stroke="rgba(7,7,7,0.65)" strokeWidth="2" strokeLinecap="round" />
      )}

      {shapes.map((shape, i) => {
        const priority = isPriority(shape.head);
        const active = isLit(shape.head);
        const dimmed = lit.length > 0 && !active;
        return (
          <motion.path
            key={`${shape.head}-${i}`}
            d={shape.d}
            data-muscle={shape.head}
            data-state={active ? (priority ? "priority" : "focus") : "idle"}
            role="button"
            aria-label={shape.head}
            tabIndex={0}
            onClick={() => onFocus(shape.head)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") onFocus(shape.head);
            }}
            initial={reduce ? false : { opacity: 0 }}
            animate={{
              opacity: dimmed ? 0.22 : active ? 0.2 : 0.85,
              fill: active ? "transparent" : `url(#${id}-base)`,
              stroke: active ? "transparent" : "rgba(255,255,255,0.16)",
            }}
            transition={reduce ? { duration: 0 } : SNAP}
            strokeWidth={1}
            strokeLinejoin="round"
            style={{ cursor: "pointer" }}
          >
            <title>
              {shape.head}
              {priority ? " — приоритет" : ""}
            </title>
          </motion.path>
        );
      })}

      {/* Невидимая расширенная зона нажатия: граница мышцы остаётся точной, палец не промахивается. */}
      {shapes.map((shape, i) => (
        <path
          key={`hit-${shape.head}-${i}`}
          d={shape.d}
          fill="transparent"
          stroke="transparent"
          strokeWidth="14"
          style={{ cursor: "pointer" }}
          onClick={() => onFocus(shape.head)}
        />
      ))}

      {selected.length > 0 && (
        <motion.g
          key={`glow-${side}-${lit.join("|")}-${pulse}`}
          filter={`url(#${id}-glow)`}
          initial={reduce ? false : { opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 22, mass: 0.7 }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        >
          {selected.map((shape, i) => (
            <path
              key={`fill-${shape.head}-${i}`}
              d={shape.d}
              fill={`url(#${id}-active)`}
              fillOpacity={0.72}
              stroke="#f4f4f2"
              strokeWidth={1.7}
              strokeLinejoin="round"
              style={{ pointerEvents: "none" }}
            />
          ))}
        </motion.g>
      )}

      {selected.length > 0 && (
        <motion.g
          key={`pulse-${side}-${pulse}`}
          initial={reduce ? false : { opacity: 0.7, scale: 0.86 }}
          animate={{ opacity: 0, scale: 1.08 }}
          transition={reduce ? { duration: 0 } : { duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformBox: "fill-box", transformOrigin: "center", pointerEvents: "none" }}
        >
          {selected.map((shape, i) => (
            <path key={`pulse-${shape.head}-${i}`} d={shape.d} fill="none" stroke="#f4f4f2" strokeWidth="2.4" strokeLinejoin="round" />
          ))}
        </motion.g>
      )}
      </motion.g>
    </svg>
  );
}

export function MuscleMap3D({ muscles }: { muscles: string[] }) {
  const [view, setView] = useState<Side>("front");
  const [focus, setFocus] = useState<string | null>(null);
  const [groupFocus, setGroupFocus] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0);
  const reduce = useReducedMotion();
  const groups = Object.keys(GROUPS);
  const groupActive = (group: string) => (GROUPS[group] ?? []).some((head) => muscles.includes(head));

  const lit = useMemo(() => {
    if (focus) return [focus];
    if (groupFocus) return (GROUPS[groupFocus] ?? []).filter((head) => shapesFor(view).some((shape) => shape.head === head));
    return [];
  }, [focus, groupFocus, view]);

  const targetShapes = useMemo(() => shapesFor(view).filter((shape) => lit.includes(shape.head)), [view, lit]);
  const camera = useMemo(() => cameraFrom(unionBox(targetShapes)), [targetShapes]);
  const visibleParts = groupFocus ? (GROUPS[groupFocus] ?? []).filter((head) => shapesFor(view).some((shape) => shape.head === head)) : [];

  const selectMuscle = (head: string) => {
    const side = preferredSide(head);
    if (side && side !== view) setView(side);
    if (focus === head) {
      setFocus(null);
      setGroupFocus(null);
      return;
    }
    setFocus(head);
    setGroupFocus(groupOf(head));
    setPulse((n) => n + 1);
  };

  const selectGroup = (group: string) => {
    const side = GROUP_SIDE[group];
    if (side) setView(side);
    if (groupFocus === group && !focus) {
      setGroupFocus(null);
      return;
    }
    setGroupFocus(group);
    setFocus(null);
    setPulse((n) => n + 1);
  };

  const changeView = (next: Side) => {
    setView(next);
    if (focus && preferredSide(focus) && preferredSide(focus) !== next) {
      setFocus(null);
    }
    if (groupFocus && !(GROUPS[groupFocus] ?? []).some((head) => shapesFor(next).some((shape) => shape.head === head))) {
      setGroupFocus(null);
    }
  };

  return (
    <Card className="overflow-hidden p-4 sm:p-5" style={{ isolation: "isolate" }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-full border border-white/10 bg-white/[0.03] p-1">
          {(["front", "back"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => changeView(item)}
              className={`relative rounded-full px-4 py-2 text-[12px] transition-colors ${view === item ? "text-ink" : "text-silver"}`}
            >
              {view === item && (
                <motion.span layoutId="muscle-view" transition={SNAP} className="absolute inset-0 rounded-full bg-bone" />
              )}
              <span className="relative z-10">{item === "front" ? "Перед" : "Зад"}</span>
            </button>
          ))}
        </div>
        <span className="text-[11px] text-ash">{muscles.length ? `выбрано: ${muscles.length}` : "приоритеты не заданы"}</span>
      </div>

      <div className="relative mx-auto mt-2 h-[350px] w-full max-w-[300px] overflow-hidden [perspective:1000px]">
        <div className="pointer-events-none absolute inset-x-5 bottom-5 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        <motion.div
          className="absolute inset-0"
          data-camera-scale={camera.scale.toFixed(2)}
          data-focus={focus ?? groupFocus ?? ""}
          style={{ transformStyle: "preserve-3d" }}
          animate={{ rotateY: view === "back" ? 180 : 0, rotateX: 4 }}
          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 170, damping: 24, mass: 0.9 }}
        >
          <motion.div
            className="absolute inset-0"
            style={{ backfaceVisibility: "hidden" }}
            animate={reduce ? undefined : { y: [0, -3, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          >
            <Anatomy side="front" muscles={muscles} lit={view === "front" ? lit : []} onFocus={selectMuscle} pulse={pulse} camera={camera} />
          </motion.div>
          <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
            <Anatomy side="back" muscles={muscles} lit={view === "back" ? lit : []} onFocus={selectMuscle} pulse={pulse} camera={camera} />
          </div>
        </motion.div>
        {camera.scale <= 1.05 && (
          <div className="pointer-events-none absolute inset-x-0 top-2 text-center text-[10px] uppercase tracking-[0.22em] text-ash">
            {view === "front" ? "анатомия · перед" : "анатомия · зад"}
          </div>
        )}
        {(focus || groupFocus) && (
          <motion.div
            key={focus ?? groupFocus}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SNAP}
            className="pointer-events-none absolute inset-x-3 bottom-3 rounded-full border border-white/10 bg-black/55 px-3 py-1.5 text-center text-[11px] text-bone backdrop-blur-md"
          >
            {focus ?? groupFocus}
          </motion.div>
        )}
      </div>

      <div className="mt-1 flex flex-wrap justify-center gap-1.5">
        {groups.map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => selectGroup(group)}
            className={`rounded-full border px-2.5 py-1.5 text-[11px] transition-all duration-300 ${
              groupFocus === group || (!groupFocus && groupActive(group))
                ? "border-bone/70 bg-white/10 text-bone shadow-[0_0_18px_rgba(244,244,242,0.08)]"
                : "border-white/8 text-ash hover:text-silver"
            }`}
          >
            {group}
          </button>
        ))}
      </div>

      {visibleParts.length > 1 && (
        <div className="mt-2 flex flex-wrap justify-center gap-1.5">
          {visibleParts.map((part) => (
            <button
              key={part}
              type="button"
              onClick={() => selectMuscle(part)}
              className={`rounded-full px-2.5 py-1 text-[10.5px] transition-colors ${
                focus === part ? "bg-bone text-ink" : "border border-white/10 text-silver hover:text-bone"
              }`}
            >
              {part}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 border-t border-white/[0.07] pt-3">
        <div className="flex min-h-5 flex-wrap gap-x-2 gap-y-1 text-[11px] leading-relaxed">
          {muscles.length ? (
            muscles.map((head) => (
              <button
                key={head}
                type="button"
                onClick={() => selectMuscle(head)}
                className={`rounded-md px-1.5 py-0.5 transition-colors ${focus === head ? "bg-bone text-ink" : "text-steel hover:text-bone"}`}
              >
                {head}
              </button>
            ))
          ) : (
            <span className="text-ash">Выберите приоритеты в профиле — они загорятся на модели.</span>
          )}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-ash">
          {focus
            ? `${focus}: подсветка по контуру. Нажмите ещё раз, чтобы вернуть общий план.`
            : groupFocus
              ? `${groupFocus}: подсвечена группа. Выберите часть или нажмите категорию ещё раз.`
              : "Коснитесь мышцы — она подсветится, камера приблизит эту область."}
        </p>
      </div>
      <span className="sr-only">Доступные мышцы: {MUSCLES.join(", ")}</span>
    </Card>
  );
}
