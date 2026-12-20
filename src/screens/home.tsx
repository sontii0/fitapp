"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Bell, ChevronRight, Flame, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { SectionLabel } from "@/components/head";
import { Card, Num, Ouroboros, Press, Ring, T } from "@/components/ui";
import { EASE_OUT, SNAP, SPRING } from "@/lib/motion";
import { plural } from "@/lib/plural";
import { useApp } from "@/lib/store";
import type { Plan } from "@/lib/data/exercises";
import { GROUPS } from "@/lib/profile/model";
import type { ScreenProps } from "./types";

const DAYS_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const todayIdx = () => (new Date().getDay() + 6) % 7;

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "Доброй ночи";
  if (h < 12) return "Доброе утро";
  if (h < 18) return "Добрый день";
  return "Добрый вечер";
}

export function HomeScreen({ go, startSession, openProfile, plan }: ScreenProps & { plan: Plan | null }) {
  const { profile, sessions, meals, unread, notifications } = useApp();
  const reduce = useReducedMotion();
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const t = todayIdx();
  const nextDay = useMemo(() => {
    if (!plan) return null;
    return plan.days.find((d) => d.day >= t) ?? plan.days[0];
  }, [plan, t]);

  const today = new Date().toISOString().slice(0, 10);
  const eaten = meals.filter((m) => m.date === today);
  const kcal = eaten.reduce((s, m) => s + m.kcal, 0);
  const protein = eaten.reduce((s, m) => s + m.protein, 0);
  const carbs = eaten.reduce((s, m) => s + m.carbs, 0);
  const fat = eaten.reduce((s, m) => s + m.fat, 0);
  const goal = profile?.kcalGoal ?? 2400;

  // eslint-disable-next-line react-hooks/purity -- окно недели считается от текущего момента
  const week = sessions.filter((s) => Date.now() - new Date(s.date + "T12:00:00").getTime() < 7 * 864e5);
  const weekVolume = week.reduce((a, s) => a + s.volumeKg, 0);

  const spark = [...sessions].slice(0, 7).reverse();
  const sparkMax = spark.length ? Math.max(...spark.map((s) => s.volumeKg)) : 0;

  const lastNote = notifications.find((n) => !n.read);

  return (
    <div className="flex flex-col gap-7 px-5 pt-12">
      {/* ——— Шапка ——— */}
      <div className="flex items-start justify-between">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING}
            className="text-[11px] uppercase tracking-[0.24em] text-ash"
          >
            {greeting()}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING, delay: 0.05 }}
            className="mt-1.5 max-w-[260px] text-[32px] leading-[1.08] font-light text-bone"
          >
            {profile?.name?.split(" ")[0] ?? "Атлет"}
          </motion.h1>
        </div>
        <div className="flex items-center gap-2">
          <Press onClick={() => go("notifications")} title="Уведомления" className="relative">
            <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
              <Bell size={17} strokeWidth={1.6} className="text-steel" />
              {unread > 0 && (
                <motion.span
                  key={unread}
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SNAP}
                  className="absolute right-2 top-2 h-2 w-2 rounded-full bg-bone"
                />
              )}
            </span>
          </Press>
          <Press onClick={openProfile} title="Профиль">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-white/14 to-white/[0.03] text-[13px] font-medium text-bone">
              {(profile?.name ?? "А").slice(0, 1)}
            </span>
          </Press>
        </div>
      </div>

      {lastNote && (
        <motion.button
          onClick={() => go("notifications")}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.12 }}
          whileTap={{ scale: 0.985 }}
          className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-left"
        >
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-bone" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] text-bone">{lastNote.title}</span>
            <span className="block truncate text-[12px] text-silver">{lastNote.body}</span>
          </span>
          <ChevronRight size={15} className="shrink-0 text-ash" />
        </motion.button>
      )}

      {/* ——— Ближайшая тренировка: главный объект экрана ——— */}
      {nextDay && (
        <motion.div
          initial={{ opacity: 0, y: 26, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...SPRING, delay: 0.1 }}
        >
          <Card className="h-[300px]" onClick={() => startSession(nextDay)}>
            <img
              src="images/session.jpg"
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-[0.55]"
              style={{ objectPosition: "50% 62%" }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/25" />
            <div className="absolute inset-0 flex flex-col justify-between p-5">
              <div className="flex items-center justify-between">
                <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-bone backdrop-blur-md">
                  {nextDay.day === t ? "Тренировка дня" : `Следующая · ${DAYS_RU[nextDay.day]}`}
                </span>
                <Ouroboros size={18} color="#F4F4F2" />
              </div>
              <div>
                <motion.h2
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING, delay: 0.2 }}
                  className="text-[30px] leading-none font-light text-bone"
                >
                  Full Body
                </motion.h2>
                <p className="mt-2 line-clamp-2 text-[13px] text-steel">{nextDay.focus}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-silver">
                  <span>{nextDay.exercises.length} упражнений</span>
                  <span className="h-3 w-px bg-white/15" />
                  <span>~{nextDay.minutes} мин</span>
                  <span className="h-3 w-px bg-white/15" />
                  <span>6–10 повторений</span>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <span className="flex items-center gap-2 rounded-full bg-bone px-4 py-2.5 text-[13px] font-medium text-ink">
                    Начать тренировку
                    <ArrowRight size={15} strokeWidth={2} />
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      )}

      {/* ——— Круг недели ——— */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.18 }}
      >
        <SectionLabel right={`${week.length} ${plural(week.length, "тренировка", "тренировки", "тренировок")}`}>Круг недели</SectionLabel>
        <Card className="p-5">
          <div className="flex items-center gap-5">
            <WeekRing
              days={profile?.days ?? [0, 2, 4]}
              today={t}
              reduce={!!reduce}
              onSelect={(d) => setSelectedDay((s) => (s === d ? null : d))}
              selected={selectedDay}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-[0.2em] text-ash">Объём недели</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <Num value={weekVolume} className="text-[34px] leading-none font-light text-bone" />
                <span className="text-[13px] text-silver">кг</span>
              </p>
              <div className="mt-3 h-px w-full bg-white/8" />
              <motion.p
                key={selectedDay ?? "all"}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SNAP}
                className="mt-3 text-[12.5px] leading-snug text-silver"
              >
                {selectedDay === null
                  ? "Светлые сегменты — дни Full Body. Нажмите сегмент, чтобы увидеть фокус дня."
                  : plan
                    ? (plan.days.find((d) => d.day === selectedDay)?.focus ?? "В этот день тренировки нет")
                    : "В этот день тренировки нет"}
              </motion.p>
            </div>
          </div>
        </Card>
      </motion.section>

      {/* ——— Питание ——— */}
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.24 }}>
        <SectionLabel right="сегодня">Питание</SectionLabel>
        <Card className="p-5">
          <div className="flex items-center gap-5">
            <Ring value={kcal / goal} size={118} stroke={7}>
              <Num value={kcal} className="text-[24px] leading-none font-light text-bone" />
              <span className="mt-1 text-[10.5px] text-ash">из {goal}</span>
            </Ring>
            <div className="min-w-0 flex-1 space-y-3">
              <Macro label="Белки" value={protein} max={Math.round((profile?.weightKg ?? 80) * 1.9)} unit="г" delay={0.3} />
              <Macro label="Углеводы" value={carbs} max={Math.round(goal / 8)} unit="г" delay={0.36} />
              <Macro label="Жиры" value={fat} max={Math.round(goal / 18)} unit="г" delay={0.42} />
            </div>
          </div>
          <Press onClick={() => go("nutrition")} className="mt-4 flex w-full items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
            <span className="flex items-center gap-2 text-[13px] text-steel">
              <Flame size={14} strokeWidth={1.6} /> Записать приём пищи
            </span>
            <ChevronRight size={15} className="text-ash" />
          </Press>
        </Card>
      </motion.section>

      {/* ——— Динамика объёма ——— */}
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.3 }}>
        <SectionLabel right={`${spark.length} ${plural(spark.length, "сессия", "сессии", "сессий")}`}>Динамика</SectionLabel>
        <Card className="p-5">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-ash">Пик за период</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <Num value={sparkMax} className="text-[28px] leading-none font-light text-bone" />
                <span className="text-[12px] text-silver">кг</span>
              </p>
            </div>
            <Press onClick={() => go("progress")} className="flex items-center gap-1 text-[12px] text-silver">
              Подробнее <ChevronRight size={14} />
            </Press>
          </div>
          {spark.length > 1 ? (
            <Sparkline values={spark.map((s) => s.volumeKg)} />
          ) : (
            <p className="mt-4 text-[12.5px] leading-snug text-ash">График появится после двух записанных тренировок.</p>
          )}
        </Card>
      </motion.section>

      {/* ——— Карта приоритетов ——— */}
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.36 }}>
        <SectionLabel>Приоритеты недели</SectionLabel>
        <MuscleMap muscles={profile?.muscles ?? []} />
      </motion.section>

      {/* ——— Быстрый переход к AI ——— */}
      <motion.button
        onClick={() => go("coach")}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.42 }}
        whileTap={{ scale: 0.985 }}
        className="flex items-center gap-3 rounded-[24px] border border-white/[0.09] bg-gradient-to-r from-white/[0.07] to-transparent px-5 py-4 text-left"
      >
        <Sparkles size={16} className="text-steel" />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] text-bone">Спросить AI-тренера</span>
          <span className="block truncate text-[12px] text-silver">Контекст: программа, питание, прогресс</span>
        </span>
        <ChevronRight size={16} className="text-ash" />
      </motion.button>

      <div className="h-2" />
    </div>
  );
}

/* ——— Кольцо недели: семь сегментов, три из них — тренировочные ——— */
function WeekRing({
  days,
  today,
  onSelect,
  selected,
  reduce,
}: {
  days: number[];
  today: number;
  onSelect: (d: number) => void;
  selected: number | null;
  reduce: boolean;
}) {
  const size = 132;
  const stroke = 13;
  const r = (size - stroke) / 2;
  const total = 2 * Math.PI * r;
  const seg = total / 7;
  const gap = 6;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 overflow-visible">
        {Array.from({ length: 7 }, (_, i) => {
          const active = days.includes(i);
          const isToday = i === today;
          const isSel = selected === i;
          return (
            <motion.circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              strokeWidth={isSel ? stroke + 3 : stroke}
              strokeLinecap="butt"
              stroke={active ? (isToday ? "#F4F4F2" : "rgba(244,244,242,0.62)") : "rgba(255,255,255,0.08)"}
              strokeDasharray={`${seg - gap} ${total - seg + gap}`}
              strokeDashoffset={-i * seg}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.2 + i * 0.05, ease: EASE_OUT }}
              style={{ cursor: "pointer" }}
              onClick={() => onSelect(i)}
            />
          );
        })}
        {days.includes(today) && (
          <motion.circle
            cx={size / 2 + r * Math.cos(((today + 0.5) / 7) * 2 * Math.PI)}
            cy={size / 2 + r * Math.sin(((today + 0.5) / 7) * 2 * Math.PI)}
            r={3}
            fill="#070707"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={SNAP}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
          />
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] uppercase tracking-[0.18em] text-ash">сегодня</span>
        <span className="mt-0.5 text-[15px] text-bone">{DAYS_RU[today]}</span>
      </div>
      <div className="pointer-events-none absolute -bottom-5 inset-x-0 flex justify-between text-[9.5px] text-ash">
        {DAYS_RU.map((d, i) => (
          <span key={d} className={days.includes(i) ? "text-steel" : ""}>
            {d}
          </span>
        ))}
      </div>
    </div>
  );
}

function Macro({ label, value, max, unit, delay }: { label: string; value: number; max: number; unit: string; delay: number }) {
  const p = Math.min(1, value / Math.max(1, max));
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[11.5px] text-silver">{label}</span>
        <span className="text-[12px] text-bone tnum">
          <Num value={value} suffix={` ${unit}`} />
          <span className="text-ash"> / {max}</span>
        </span>
      </div>
      <div className="mt-1.5 h-[5px] w-full overflow-hidden rounded-full bg-white/8">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: p }}
          transition={{ duration: 0.9, delay, ease: EASE_OUT }}
          style={{ transformOrigin: "left" }}
          className="h-full w-full rounded-full bg-gradient-to-r from-white/45 to-bone"
        />
      </div>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const reduce = useReducedMotion();
  const w = 300;
  const h = 78;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values.map((v, i) => {
    const x = values.length > 1 ? (i / (values.length - 1)) * w : 0;
    const y = h - ((v - min) / Math.max(1, max - min)) * (h - 14) - 7;
    return [x, y] as const;
  });
  const d = pts.map(([x, y], i) => (i === 0 ? `M${x},${y}` : `L${x},${y}`)).join(" ");
  const area = `${d} L${w},${h} L0,${h} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 w-full" preserveAspectRatio="none" style={{ height: 78 }}>
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(244,244,242,0.22)" />
          <stop offset="100%" stopColor="rgba(244,244,242,0)" />
        </linearGradient>
      </defs>
      <motion.path
        d={area}
        fill="url(#sparkFill)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.55 }}
      />
      <motion.path
        d={d}
        fill="none"
        stroke="#F4F4F2"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, delay: 0.2, ease: EASE_OUT }}
      />
      {pts.map(([x, y], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          r={i === pts.length - 1 ? 3.4 : 2}
          fill={i === pts.length - 1 ? "#F4F4F2" : "rgba(244,244,242,0.5)"}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SNAP, delay: 0.5 + i * 0.06 }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
      ))}
    </svg>
  );
}

/* ——— Интерактивная карта мышц: перед/зад ——— */
function MuscleMap({ muscles }: { muscles: string[] }) {
  const [view, setView] = useState<"front" | "back">("front");
  const groups = GROUPS;
  const lit = (g: string) => (groups[g] ?? []).some((h) => muscles.includes(h));
  const fill = (g: string) => (lit(g) ? "rgba(244,244,242,0.9)" : "rgba(255,255,255,0.065)");
  const stroke = (g: string) => (lit(g) ? "rgba(244,244,242,1)" : "rgba(255,255,255,0.16)");

  // Анатомическая фигура (viewBox 160×320): пропорции ~7,5 голов, естественный силуэт.
  const TORSO =
    "M80,54 C64,54 50,60 45,72 C42,84 48,100 53,116 C55,128 50,140 50,152 C50,164 56,172 64,176 L96,176 C104,172 110,164 110,152 C110,140 105,128 107,116 C112,100 118,84 115,72 C110,60 96,54 80,54 Z";
  const CHEST =
    "M80,66 C70,63 58,65 54,72 C51,82 58,93 70,95 C76,96 79,93 80,89 C81,93 84,96 90,95 C102,93 109,82 106,72 C102,65 90,63 80,66 Z";
  const BACK =
    "M80,58 C67,58 55,64 50,74 C46,86 51,104 57,118 C62,130 68,142 80,144 C92,142 98,130 103,118 C109,104 114,86 110,74 C105,64 93,58 80,58 Z";
  const GLUTE =
    "M80,148 C70,148 60,152 56,161 C53,170 57,181 67,183 C75,185 79,178 80,170 C81,178 85,185 93,183 C103,181 107,170 104,161 C100,152 90,148 80,148 Z";
  const ARM_L =
    "M50,72 C40,77 36,91 35,105 C34,119 31,133 29,147 C28,157 30,167 36,169 C42,171 46,165 46,155 C46,141 49,127 51,113 C53,99 56,82 50,72 Z";
  const ARM_R =
    "M110,72 C120,77 124,91 125,105 C126,119 129,133 131,147 C132,157 130,167 124,169 C118,171 114,165 114,155 C114,141 111,127 109,113 C107,99 104,82 110,72 Z";
  const LEG_L =
    "M66,172 C59,176 54,187 53,201 C52,217 54,233 53,249 C52,265 51,281 52,297 C53,305 61,306 64,300 C67,293 65,279 65,265 C65,249 68,233 70,217 C72,201 74,187 77,175 C73,171 70,170 66,172 Z";
  const LEG_R =
    "M94,172 C101,176 106,187 107,201 C108,217 106,233 107,249 C108,265 109,281 108,297 C107,305 99,306 96,300 C93,293 95,279 95,265 C95,249 92,233 90,217 C88,201 86,187 83,175 C87,171 90,170 94,172 Z";

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {(["front", "back"] as const).map((v) => (
            <Press key={v} onClick={() => setView(v)}>
              <span
                className={`rounded-full border px-3 py-1.5 text-[11.5px] transition-colors ${
                  view === v ? "border-bone bg-bone text-ink" : "border-white/10 text-silver"
                }`}
              >
                {v === "front" ? "Перед" : "Зад"}
              </span>
            </Press>
          ))}
        </div>
        <span className="text-[11px] text-ash">{muscles.length ? muscles.join(" · ") : "приоритеты не заданы"}</span>
      </div>

      <div className="relative mt-4">
        <div className="pointer-events-none absolute inset-x-0 top-6 mx-auto h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(244,244,242,0.07),transparent_70%)]" />
        <motion.svg viewBox="0 0 160 320" className="relative mx-auto h-[276px]" initial={false}>
          {/* нейтральная основа */}
          <ellipse cx="80" cy="26" rx="15.5" ry="19" fill="rgba(255,255,255,0.055)" stroke="rgba(255,255,255,0.15)" strokeWidth="1" />
          <rect x="71" y="43" width="18" height="14" rx="5" fill="rgba(255,255,255,0.055)" stroke="rgba(255,255,255,0.13)" strokeWidth="1" />
          <path d={TORSO} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.18)" strokeWidth="1.1" strokeLinejoin="round" />

          {/* Руки */}
          <motion.path d={ARM_L} animate={{ fill: fill("Руки"), stroke: stroke("Руки") }} transition={SNAP} strokeWidth="1.1" strokeLinejoin="round" />
          <motion.path d={ARM_R} animate={{ fill: fill("Руки"), stroke: stroke("Руки") }} transition={SNAP} strokeWidth="1.1" strokeLinejoin="round" />
          {/* Ноги */}
          <motion.path d={LEG_L} animate={{ fill: fill("Ноги"), stroke: stroke("Ноги") }} transition={SNAP} strokeWidth="1.1" strokeLinejoin="round" />
          <motion.path d={LEG_R} animate={{ fill: fill("Ноги"), stroke: stroke("Ноги") }} transition={SNAP} strokeWidth="1.1" strokeLinejoin="round" />
          {/* Плечи */}
          <g transform="rotate(-14 48 74)">
            <motion.ellipse cx="48" cy="74" rx="12" ry="14" animate={{ fill: fill("Плечи"), stroke: stroke("Плечи") }} transition={SNAP} strokeWidth="1.1" />
          </g>
          <g transform="rotate(14 112 74)">
            <motion.ellipse cx="112" cy="74" rx="12" ry="14" animate={{ fill: fill("Плечи"), stroke: stroke("Плечи") }} transition={SNAP} strokeWidth="1.1" />
          </g>

          {view === "front" ? (
            <motion.path
              d={CHEST}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, fill: fill("Грудь"), stroke: stroke("Грудь") }}
              transition={SNAP}
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          ) : (
            <g>
              <motion.path
                d={BACK}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, fill: fill("Спина"), stroke: stroke("Спина") }}
                transition={SNAP}
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <motion.path
                d={GLUTE}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, fill: fill("Ноги"), stroke: stroke("Ноги") }}
                transition={SNAP}
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <path d="M80,64 L80,140" stroke="rgba(7,7,7,0.55)" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          )}
        </motion.svg>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {Object.keys(groups).map((g) => (
          <span
            key={g}
            className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors duration-500 ${
              lit(g) ? "border-bone/60 bg-white/10 text-bone" : "border-white/8 text-ash"
            }`}
          >
            {g}
          </span>
        ))}
      </div>
    </Card>
  );
}

export type { T };
