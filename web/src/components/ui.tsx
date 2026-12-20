"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { SNAP, SPRING } from "@/lib/motion";

/* ——— Типографика ——— */
export function T({
  children,
  className = "",
  medium,
  dim,
  ...rest
}: { children: ReactNode; className?: string; medium?: boolean; dim?: boolean } & HTMLMotionProps<"span">) {
  return (
    <motion.span
      {...rest}
      className={`${medium ? "font-medium" : "font-normal"} ${dim ? "text-silver" : ""} ${className}`}
    >
      {children}
    </motion.span>
  );
}

export function Label({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`text-[11px] uppercase tracking-[0.22em] text-ash ${className}`}>{children}</span>
  );
}

/* ——— Нажатие: интерфейс должен отвечать на каждый касание ——— */
export function Press({
  children,
  onClick,
  className = "",
  disabled,
  whileTap = 0.965,
  title,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  whileTap?: number;
  title?: string;
}) {
  return (
    <motion.button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      whileTap={disabled ? undefined : { scale: whileTap }}
      whileHover={{ transition: { duration: 0.2 } }}
      transition={SNAP}
      className={`outline-none focus-visible:ring-1 focus-visible:ring-white/40 disabled:opacity-40 ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function Card({
  children,
  className = "",
  onClick,
  style,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
}) {
  const inner = (
    <div
      className={`relative overflow-hidden rounded-[26px] border border-white/[0.085] bg-gradient-to-br from-white/[0.055] to-white/[0.015] ${className}`}
      style={style}
    >
      {children}
    </div>
  );
  if (!onClick) return inner;
  return (
    <Press onClick={onClick} className="block w-full text-left">
      {inner}
    </Press>
  );
}

export function Pill({
  children,
  active,
  onClick,
  layoutId = "pill",
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
  layoutId?: string;
}) {
  return (
    <Press onClick={onClick} className="shrink-0">
      <span
        className={`relative flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] transition-colors duration-300 ${
          active ? "border-transparent" : "border-white/10 text-silver"
        }`}
      >
        {active && (
          <motion.span
            layoutId={layoutId}
            transition={SNAP}
            className="absolute inset-0 rounded-full bg-bone"
          />
        )}
        <span className={`relative z-10 ${active ? "font-medium text-ink" : ""}`}>{children}</span>
      </span>
    </Press>
  );
}

/* ——— Числа меняются плавно, а не перескакивают ——— */
export function Num({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
  duration = 0.85,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const mv = useMotionValue(value);
  const fmt = (v: number) =>
    `${prefix}${v.toLocaleString("ru-RU", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;

  useEffect(() => {
    if (ref.current) ref.current.textContent = fmt(value);
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce, duration]);

  useMotionValueEvent(mv, "change", (v) => {
    if (ref.current) ref.current.textContent = fmt(v);
  });

  return (
    <span ref={ref} className={`tnum ${className}`}>
      {fmt(value)}
    </span>
  );
}

/* ——— Кольцо прогресса ——— */
export function Ring({
  value,
  size = 132,
  stroke = 6,
  children,
  delay = 0.15,
  track = "rgba(255,255,255,0.08)",
  color = "#F4F4F2",
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  delay?: number;
  track?: string;
  color?: string;
}) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(1, Math.max(0, value))) }}
          transition={reduce ? { duration: 0 } : { duration: 1.1, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/* ——— Уроборос: знак FitApp ——— */
export function Ouroboros({
  size = 24,
  color = "currentColor",
  className = "",
  spin = false,
}: {
  size?: number;
  color?: string;
  className?: string;
  spin?: boolean;
}) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      animate={spin ? { rotate: 360 } : undefined}
      transition={spin ? { duration: 14, repeat: Infinity, ease: "linear" } : undefined}
    >
      <circle cx="24" cy="24" r="18" stroke={color} strokeWidth="1.4" strokeDasharray="96 17" strokeLinecap="round" />
      <circle cx="24" cy="24" r="14.4" stroke={color} strokeWidth="0.9" strokeDasharray="0.8 3.4" opacity="0.6" />
      <path d="M38.6 13.4c1.6.5 2.6 1.7 2.9 3.2-.9-.7-2-1.1-3.2-1.2l.3-2Z" fill={color} />
      <circle cx="39.4" cy="14.6" r="1.5" fill={color} />
    </motion.svg>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 opacity-70 ${className}`}>
      <span className="h-px flex-1 bg-white/10" />
      <Ouroboros size={13} color="#5C5F63" />
      <span className="h-px flex-1 bg-white/10" />
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-2xl ${className}`} />;
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <Press onClick={() => onChange(!on)} whileTap={0.93}>
      <motion.span
        layout
        transition={SNAP}
        className={`relative flex h-[30px] w-[52px] items-center rounded-full border px-[3px] ${
          on ? "border-bone/70 bg-bone/90" : "border-white/12 bg-white/[0.06]"
        }`}
      >
        <motion.span
          layout
          transition={SNAP}
          className={`h-[22px] w-[22px] rounded-full ${on ? "bg-ink" : "bg-white/70"}`}
          style={{ marginLeft: on ? 22 : 0 }}
        />
      </motion.span>
    </Press>
  );
}
