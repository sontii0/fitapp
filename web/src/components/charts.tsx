"use client";

import { motion } from "framer-motion";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { EASE } from "@/components/primitives";

/** Smooth SVG area/line chart with draw-on animation. */
export function AreaChart({
  data,
  height = 168,
  className,
  unit = "",
  strokeWidth = 2.25,
}: {
  data: number[];
  height?: number;
  className?: string;
  unit?: string;
  strokeWidth?: number;
}) {
  const id = useId().replace(/:/g, "");
  const w = 340;
  const h = height;
  const pad = 14;
  const values = data.length > 1 ? data : [data[0] ?? 0, (data[0] ?? 0) * 0.92];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / span) * (h - pad * 2 - 10);
    return [x, y] as const;
  });

  // Catmull-Rom → cubic bezier
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  const area = `${d} L ${pts[pts.length - 1][0].toFixed(1)} ${h} L ${pts[0][0].toFixed(1)} ${h} Z`;
  const last = pts[pts.length - 1];

  return (
    <div className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`area-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
          <linearGradient id={`line-${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8f8f8a" />
            <stop offset="55%" stopColor="#f4f4f1" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={pad} x2={w - pad} y1={h * g} y2={h * g} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
        ))}
        <motion.path d={area} fill={`url(#area-${id})`} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1.1, delay: 0.5, ease: EASE }} />
        <motion.path
          d={d}
          fill="none"
          stroke={`url(#line-${id})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.5, ease: EASE }}
        />
        <motion.circle
          cx={last[0]}
          cy={last[1]}
          r={4.5}
          fill="#0a0a0c"
          stroke="#f4f4f1"
          strokeWidth={2.5}
          initial={{ scale: 0, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 1.35, type: "spring", stiffness: 300, damping: 15 }}
          style={{ transformOrigin: `${last[0]}px ${last[1]}px` }}
        />
      </svg>
      <div className="sr-only">
        {data.map((v, i) => (
          <span key={i}>{v}{unit} </span>
        ))}
      </div>
    </div>
  );
}

/** Animated vertical bars. */
export function Bars({ data, labels, height = 120, unit = "" }: { data: number[]; labels?: string[]; height?: number; unit?: string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-2" style={{ height }}>
      {data.map((v, i) => (
        <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <motion.div
            className="w-full max-w-[26px] rounded-full bg-gradient-to-t from-white/25 via-silver/70 to-bone"
            initial={{ height: 0, opacity: 0 }}
            whileInView={{ height: `${Math.max(6, (v / max) * (height - 26))}px`, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 120, damping: 20, delay: i * 0.06 }}
            title={`${v}${unit}`}
          />
          {labels && <span className="text-[10px] uppercase tracking-wider text-faint">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}

/** Three macro meter rows. */
export function MacroMeter({ label, value, target, delay = 0 }: { label: string; value: number; target: number; delay?: number }) {
  const pct = Math.min(100, target > 0 ? (value / target) * 100 : 0);
  return (
    <div className="flex-1">
      <div className="mb-1.5 flex items-baseline justify-between gap-1">
        <span className="text-[11.5px] text-mist">{label}</span>
        <span className="num text-[11px] text-faint">
          {Math.round(value)}
          <span className="text-faint/70">/{target}г</span>
        </span>
      </div>
      <div className="h-[5px] overflow-hidden rounded-full bg-white/[0.08]">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#7f7f7a] to-bone"
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 80, damping: 19, delay }}
        />
      </div>
    </div>
  );
}
