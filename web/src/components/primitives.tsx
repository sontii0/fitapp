"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
  type Variants,
} from "framer-motion";
import { X } from "lucide-react";
import {
  useEffect,
  useId,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;
export const SPRING = { type: "spring", stiffness: 320, damping: 30 } as const;

/* ───────── Pressable ───────── */
type PressableProps = React.ComponentProps<typeof motion.button> & { label?: string };
export function Pressable({ label, children, ...rest }: PressableProps) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      whileTap={{ scale: 0.965 }}
      transition={{ type: "spring", stiffness: 520, damping: 32 }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export function IconButton({
  children,
  className,
  label,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <Pressable
      label={label}
      className={cn(
        "grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-bone transition-colors hover:bg-white/10",
        className
      )}
      {...(rest as React.ComponentProps<typeof motion.button>)}
    >
      {children}
    </Pressable>
  );
}

/* ───────── Reveal / Stagger ───────── */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
  blur = true,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  blur?: boolean;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: blur ? "blur(8px)" : "blur(0px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-6%" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};
export const itemVariants: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.985 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 240, damping: 26 } },
};

export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={listVariants} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }}>
      {children}
    </motion.div>
  );
}
export function Item({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={itemVariants}>
      {children}
    </motion.div>
  );
}

/* ───────── Animated number ───────── */
export function AnimatedNumber({
  value,
  format = (n: number) => Math.round(n).toLocaleString("ru-RU"),
  className,
  stiffness = 90,
  damping = 20,
}: {
  value: number;
  format?: (n: number) => string;
  className?: string;
  stiffness?: number;
  damping?: number;
}) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    const controls = animate(mv, value, { type: "spring", stiffness, damping });
    return () => controls.stop();
  }, [value, mv, stiffness, damping]);
  return <motion.span className={cn("num", className)}>{text}</motion.span>;
}

/* ───────── Progress bar ───────── */
export function ProgressBar({
  value,
  className,
  barClassName,
  height = 7,
  glow = false,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  height?: number;
  glow?: boolean;
}) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div className={cn("w-full overflow-hidden rounded-full bg-white/[0.08]", className)} style={{ height }}>
      <motion.div
        className={cn("h-full rounded-full", barClassName ?? "bg-gradient-to-r from-silver via-bone to-white")}
        initial={{ width: 0 }}
        whileInView={{ width: `${pct}%` }}
        viewport={{ once: true }}
        transition={{ type: "spring", stiffness: 80, damping: 20 }}
        style={glow ? { boxShadow: "0 0 14px rgba(236,236,231,0.45)" } : undefined}
      />
    </div>
  );
}

/* ───────── Ring ───────── */
export function Ring({
  size = 124,
  stroke = 8,
  progress = 0,
  children,
  className,
}: {
  size?: number;
  stroke?: number;
  progress?: number;
  children?: ReactNode;
  className?: string;
}) {
  const id = useId();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  return (
    <div className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#8b8b86" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - p) }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 60, damping: 18 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/* ───────── Ouroboros artwork mark (real supplied asset, screen-blended) ───────── */
export function OuroborosMark({ size = 40, spin = false, className }: { size?: number; spin?: boolean; className?: string }) {
  return (
    <img
      src="/art/ouroboros_cycle.jpg"
      alt=""
      aria-hidden
      width={size}
      height={size}
      className={cn("select-none mix-blend-screen", spin && "animate-spin-slow", className)}
      style={{ width: size, height: size, objectFit: "contain" }}
    />
  );
}

/* ───────── Toggle ───────── */
export function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-[30px] w-[52px] shrink-0 rounded-full border transition-colors duration-300 disabled:opacity-40",
        checked ? "border-bone/70 bg-bone" : "border-white/15 bg-white/10"
      )}
    >
      <motion.span
        className={cn("absolute left-[3px] top-[3px] h-6 w-6 rounded-full shadow-md", checked ? "bg-ink" : "bg-silver")}
        animate={{ x: checked ? 22 : 0 }}
        transition={{ type: "spring", stiffness: 520, damping: 32 }}
      />
    </button>
  );
}

/* ───────── Segmented control ───────── */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  id,
}: {
  options: Array<{ value: T; label: string; icon?: ReactNode }>;
  value: T;
  onChange: (v: T) => void;
  className?: string;
  id?: string;
}) {
  const uid = useId();
  const layoutId = `seg-${id ?? uid}`;
  return (
    <div className={cn("relative flex gap-1 rounded-[18px] border border-white/10 bg-white/[0.04] p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className="relative flex-1 rounded-[14px] px-2 py-2.5 text-[13px] font-medium sm:text-[13.5px]"
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-[14px] bg-gradient-to-b from-white to-[#d6d6d1] shadow-[0_8px_20px_-8px_rgba(255,255,255,0.5)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className={cn("relative z-10 inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors", active ? "text-ink" : "text-mist")}>
              {o.icon}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Bottom sheet ───────── */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[100] bg-black/65 backdrop-blur-[7px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            className="fixed inset-x-0 bottom-0 z-[101] mx-auto w-full max-w-[440px]"
            initial={{ y: "106%" }}
            animate={{ y: 0 }}
            exit={{ y: "106%" }}
            transition={{ type: "spring", stiffness: 300, damping: 34 }}
          >
            <div className="glass max-h-[88dvh] overflow-y-auto rounded-b-none rounded-t-[32px] p-5 pb-[max(26px,env(safe-area-inset-bottom))] no-scrollbar">
              <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-white/20" />
              {title && (
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="text-[22px] font-semibold tracking-[-0.02em]">{title}</h3>
                  <IconButton label="Закрыть" onClick={onClose}>
                    <X size={19} />
                  </IconButton>
                </div>
              )}
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ───────── Skeleton / Empty / Section ───────── */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} />;
}

export function EmptyState({ icon, title, hint, action }: { icon?: ReactNode; title: string; hint?: string; action?: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="glass flex flex-col items-center gap-2.5 px-6 py-10 text-center"
    >
      {icon && <div className="mb-1 grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-silver">{icon}</div>}
      <p className="text-[16px] font-medium text-bone">{title}</p>
      {hint && <p className="max-w-[30ch] text-[13.5px] leading-relaxed text-mist">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </motion.div>
  );
}

export function SectionHeader({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 mt-7 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-[19px] font-semibold tracking-[-0.015em]">{title}</h2>
        {hint && <p className="mt-0.5 text-[12.5px] text-faint">{hint}</p>}
      </div>
      {action}
    </div>
  );
}


