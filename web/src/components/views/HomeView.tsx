"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Layers,
  Moon,
  Play,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatedNumber, EASE, OuroborosMark, ProgressBar, Reveal, Ring } from "@/components/primitives";
import { NotifIcon } from "@/components/NotifIcon";
import type { NutritionTarget } from "@/lib/domain/nutrition";
import type { AchievementDTO, NotifDTO, ProfileDTO, SessionDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export type HomeData = {
  dateLabel: string;
  profile: ProfileDTO;
  unread: number;
  totals: { kcal: number; protein: number; fat: number; carbs: number };
  target: NutritionTarget;
  next: { slot: number; isToday: boolean; label: string; minutes: number; count: number; accents: string[] };
  active: SessionDTO | null;
  weekDone: number;
  streak: number;
  readiness: { score: number; label: string; load7: number; sleep: number };
  coachLine: string;
  recent: NotifDTO[];
  achievements: AchievementDTO[];
  prCount: number;
};

const WEEK = ["Пн", "Ср", "Пт"];

function Ascent({ done, current }: { done: number; current: number }) {
  return (
    <div className="flex items-center gap-1">
      {WEEK.map((w, i) => {
        const isDone = i < done;
        const isCurrent = i === current;
        return (
          <div key={w} className="flex items-center">
            <div className="flex flex-col items-center gap-1">
              <motion.span
                initial={{ scale: 0.6, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 + i * 0.12, type: "spring", stiffness: 380, damping: 20 }}
                className={cn(
                  "grid h-7 w-7 place-items-center rounded-full border text-[10px] font-semibold",
                  isDone
                    ? "border-bone bg-bone text-ink"
                    : isCurrent
                      ? "border-bone/60 bg-white/[0.08] text-bone pulse-dot"
                      : "border-white/15 bg-transparent text-faint"
                )}
              >
                {isDone ? <Check size={13} strokeWidth={3} /> : i + 1}
              </motion.span>
              <span className={cn("text-[9.5px] uppercase tracking-wider", isCurrent || isDone ? "text-silver" : "text-faint")}>{w}</span>
            </div>
            {i < WEEK.length - 1 && (
              <div className="relative mx-0.5 mb-4 h-px w-4 overflow-hidden bg-white/12">
                <motion.span
                  className="absolute inset-y-0 left-0 bg-bone/70"
                  initial={{ width: 0 }}
                  whileInView={{ width: i < done ? "100%" : "0%" }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.7, delay: 0.3 + i * 0.12, ease: EASE }}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function HomeView({ data }: { data: HomeData }) {
  const router = useRouter();
  const { profile } = data;
  const goTrain = () => router.push(`/train/${data.active?.slot ?? data.next.slot}`);
  const kcalPct = Math.min(100, (data.totals.kcal / Math.max(1, data.target.kcal)) * 100);

  return (
    <div className="screen">
      {/* Signature Sisyphus backdrop */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[470px] overflow-hidden" aria-hidden>
        <motion.img
          src="/art/sis_base.jpg"
          alt=""
          className="h-full w-full object-cover object-[50%_26%] opacity-30"
          initial={{ scale: 1.12, y: -8 }}
          animate={{ scale: 1.02, y: 0 }}
          transition={{ duration: 2.2, ease: EASE }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/35 to-ink" />
      </div>

      <div className="relative z-10 flex flex-col gap-4">
        {/* Top bar: profile + notifications bell (existing position) */}
        <Reveal y={14} blur={false} className="flex items-center justify-between">
          <Link href="/profile" aria-label="Открыть профиль" className="relative">
            <motion.span whileTap={{ scale: 0.92 }} transition={{ type: "spring", stiffness: 500, damping: 28 }} className="block h-[54px] w-[54px] overflow-hidden rounded-[19px] border border-white/12 bg-graphite shadow-card">
              <img src="/art/avatar.png" alt="Аватар" className="h-full w-full object-cover" />
            </motion.span>
            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-[2.5px] border-ink bg-bone" />
          </Link>

          <Link href="/notifications" aria-label="Открыть уведомления" className="relative">
            <motion.span whileTap={{ scale: 0.88 }} transition={{ type: "spring", stiffness: 500, damping: 26 }} className="glass grid h-[54px] w-[54px] place-items-center rounded-[19px]">
              <Bell size={23} strokeWidth={1.8} />
            </motion.span>
            <AnimatePresence>
              {data.unread > 0 && (
                <motion.span
                  key="unread-badge"
                  initial={{ scale: 0, y: 4 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 520, damping: 22 }}
                  className="absolute -right-1.5 -top-1.5 grid h-[21px] min-w-[21px] place-items-center rounded-full border-2 border-ink bg-bone px-1 text-[10.5px] font-bold text-ink"
                >
                  {data.unread > 9 ? "9+" : data.unread}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>
        </Reveal>

        {/* Greeting */}
        <div className="mt-1">
          <Reveal delay={0.04}>
            <p className="label-caps mb-2.5">{data.dateLabel}</p>
          </Reveal>
          <h1 className="display-xl">
            <motion.span
              className="block"
              initial={{ opacity: 0, y: 26, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.8, delay: 0.08, ease: EASE }}
            >
              Привет,
            </motion.span>
            <motion.span
              className="text-gradient-silver block"
              initial={{ opacity: 0, y: 26, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.8, delay: 0.16, ease: EASE }}
            >
              {profile.name}
            </motion.span>
          </h1>
          <Reveal delay={0.24}>
            <p className="mt-2.5 text-[16.5px] text-mist">Готов стать сильнее сегодня?</p>
          </Reveal>
          <Reveal delay={0.3}>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="chip">
                <Flame size={13.5} className="text-bone" /> {data.streak} недель ритма
              </span>
              <span className="chip">
                <TrophyMini /> {data.prCount} личных рекордов
              </span>
            </div>
          </Reveal>
        </div>

        {/* Next workout — hero card */}
        <Reveal delay={0.18} y={28}>
          <section className="glass relative overflow-hidden rounded-[30px]">
            <div className="pointer-events-none absolute -right-10 -top-16 h-[280px] w-[280px] rounded-full bg-white/[0.06] blur-3xl" />
            <div className="relative p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/12 bg-black/30 px-3 py-1.5">
                    <span className={cn("h-1.5 w-1.5 rounded-full bg-bone", data.next.isToday && "pulse-dot")} />
                    <span className="text-[10.5px] font-medium uppercase tracking-[0.17em] text-silver">{data.next.label}</span>
                  </div>
                  <h2 className="text-[42px] font-semibold leading-[0.92] tracking-[-0.035em] text-gradient-silver">Full Body</h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {data.next.accents.map((a) => (
                      <span key={a} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-silver">
                        <span className="h-1 w-1 rounded-full bg-silver" />
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
                <motion.button
                  type="button"
                  onClick={goTrain}
                  whileTap={{ scale: 0.9 }}
                  whileHover={{ scale: 1.05 }}
                  aria-label="Начать тренировку"
                  className="relative mt-1 grid h-[62px] w-[62px] shrink-0 place-items-center rounded-full bg-gradient-to-b from-white to-[#cfcfca] text-ink shadow-glow"
                >
                  <Play size={24} className="ml-0.5" fill="currentColor" />
                  <motion.span
                    className="absolute inset-0 rounded-full border border-bone/50"
                    animate={{ scale: [1, 1.22], opacity: [0.7, 0] }}
                    transition={{ duration: 1.9, repeat: Infinity, ease: "easeOut" }}
                  />
                </motion.button>
              </div>

              <div className="mt-4 flex items-center gap-2 text-[13px] text-mist">
                <Clock size={15} />
                <span className="num">
                  {data.next.minutes} мин · {data.next.count} упражнений
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                <Ascent done={data.weekDone} current={data.active?.slot ?? data.next.slot} />
                <button type="button" onClick={goTrain} className="btn-ghost !px-4 !py-2.5 text-[13.5px]">
                  {data.active ? `Продолжить · ${data.active.doneSets}/${data.active.totalSets}` : "Открыть"}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </section>
        </Reveal>

        {/* Nutrition / activity */}
        <Reveal delay={0.1} y={24}>
          <section className="glass p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-medium tracking-[-0.01em]">Твоя активность</h3>
              <span className="chip">
                <span className="h-1.5 w-1.5 rounded-full bg-bone pulse-dot" /> Сегодня
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <AnimatedNumber value={data.totals.kcal} className="text-[48px] font-semibold leading-none tracking-[-0.03em]" />
              <span className="text-[15px] text-mist">
                / <span className="num">{data.target.kcal.toLocaleString("ru-RU")}</span> ккал
              </span>
            </div>
            <ProgressBar value={kcalPct} className="mt-4" height={8} glow />
            <div className="mt-5 grid grid-cols-3 divide-x divide-white/10">
              {[
                { v: data.totals.protein, t: data.target.protein, label: "Белки" },
                { v: data.totals.carbs, t: data.target.carbs, label: "Углеводы" },
                { v: data.totals.fat, t: data.target.fat, label: "Жиры" },
              ].map((m) => (
                <div key={m.label} className="px-3 first:pl-0 last:pr-0">
                  <AnimatedNumber value={m.v} format={(n) => `${Math.round(n)} г`} className="text-[19px] font-medium" />
                  <p className="mt-0.5 text-[12px] text-mist">{m.label}</p>
                  <div className="mt-2 h-[3.5px] overflow-hidden rounded-full bg-white/[0.08]">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-[#7d7d78] to-bone"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${Math.min(100, (m.v / Math.max(1, m.t)) * 100)}%` }}
                      viewport={{ once: true }}
                      transition={{ type: "spring", stiffness: 90, damping: 20 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </Reveal>

        {/* Readiness */}
        <Reveal delay={0.08} y={22}>
          <section className="glass flex items-center gap-5 p-5">
            <Ring size={96} stroke={7} progress={data.readiness.score / 100}>
              <div className="text-center">
                <AnimatedNumber value={data.readiness.score} className="text-[27px] font-semibold leading-none" />
                <div className="mt-1 text-[8.5px] font-medium uppercase tracking-[0.2em] text-faint">готовность</div>
              </div>
            </Ring>
            <div className="min-w-0 flex-1">
              <h3 className="text-[15.5px] font-medium">Состояние сегодня</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mist">{data.readiness.label}</p>
              <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 text-[11.5px] text-faint">
                <span className="inline-flex items-center gap-1.5">
                  <Moon size={13.5} /> {data.readiness.sleep.toLocaleString("ru-RU")} ч сна
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers size={13.5} /> {data.readiness.load7} подх. / 7 дн
                </span>
              </div>
            </div>
          </section>
        </Reveal>

        {/* AI coach banner */}
        <Reveal delay={0.06} y={22}>
          <Link href="/coach" aria-label="Открыть AI-тренера">
            <section className="glass group flex items-center gap-4 overflow-hidden p-5 transition-transform duration-300 active:scale-[0.985]">
              <div className="relative grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl border border-white/12 bg-black/30">
                <Sparkles size={24} className="text-bone" />
                <motion.span
                  className="absolute inset-0 rounded-2xl"
                  animate={{ boxShadow: ["0 0 0 0 rgba(255,255,255,0)", "0 0 26px -4px rgba(255,255,255,0.4)", "0 0 0 0 rgba(255,255,255,0)"] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[16.5px] font-semibold tracking-[-0.01em]">Твой AI-тренер</h3>
                <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-mist">{data.coachLine}</p>
              </div>
              <div className="flex h-7 items-end gap-[3px]" aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className="eq-bar h-full w-[3px] rounded-full bg-silver" style={{ animationDelay: `${i * 0.13}s` }} />
                ))}
              </div>
            </section>
          </Link>
        </Reveal>

        {/* Recent notifications */}
        <Reveal delay={0.05} y={20}>
          <section className="glass p-4">
            <div className="flex items-center justify-between px-1.5 pb-1.5 pt-1">
              <h3 className="text-[15px] font-medium">Уведомления</h3>
              <Link href="/notifications" className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-silver transition-colors hover:text-bone">
                Все <ChevronRight size={14} />
              </Link>
            </div>
            <div className="flex flex-col gap-0.5">
              {data.recent.map((n) => (
                <Link key={n.id} href={n.route || "/notifications"} className="flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-white/[0.05]">
                  <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl border", n.isRead ? "border-white/[0.07] bg-white/[0.03] text-mist" : "border-white/15 bg-white/[0.08] text-bone")}>
                    <NotifIcon name={n.icon} size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[13.5px]", n.isRead ? "text-mist" : "font-medium text-bone")}>{n.title}</span>
                    <span className="block truncate text-[12px] text-faint">{n.body}</span>
                  </span>
                  {!n.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-bone shadow-glow" />}
                </Link>
              ))}
            </div>
          </section>
        </Reveal>

        {/* Brand footer */}
        <div className="flex flex-col items-center gap-2.5 pb-3 pt-5 text-center">
          <OuroborosMark size={38} className="opacity-80" />
          <p className="text-[10.5px] font-medium uppercase tracking-[0.32em] text-silver/80">Sisyphus Protocol</p>
          <p className="max-w-[30ch] text-[10.5px] leading-relaxed text-faint/80">Каждый подход — шаг вверх. Данные сохраняются в PostgreSQL.</p>
        </div>
      </div>
    </div>
  );
}

function TrophyMini() {
  return (
    <svg width="13.5" height="13.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className="text-bone">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}
