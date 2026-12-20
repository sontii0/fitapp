"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Lock, TrendingUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Head, SectionLabel } from "@/components/head";
import { Sisyphus } from "@/components/sisyphus";
import { Card, Num, Pill, Press } from "@/components/ui";
import { EASE_OUT, SNAP, SPRING } from "@/lib/motion";
import { useApp } from "@/lib/store";
import type { ScreenProps } from "./types";

const PERIODS = [
  { id: "w", label: "Неделя", days: 7 },
  { id: "m", label: "Месяц", days: 30 },
  { id: "q", label: "3 месяца", days: 90 },
  { id: "y", label: "Год", days: 365 },
] as const;

type MetricId = "volume" | "weight" | "strength";
const METRICS: { id: MetricId; label: string; unit: string }[] = [
  { id: "volume", label: "Объём", unit: "кг" },
  { id: "weight", label: "Масса тела", unit: "кг" },
  { id: "strength", label: "Рабочий вес", unit: "кг" },
];

export function ProgressScreen(_: ScreenProps) {
  const { sessions, measurements } = useApp();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]["id"]>("m");
  const [metric, setMetric] = useState<MetricId>("volume");
  const reduce = useReducedMotion();

  const days = PERIODS.find((p) => p.id === period)!.days;
  // eslint-disable-next-line react-hooks/purity -- окно периода считается от текущего момента
  const since = Date.now() - days * 864e5;
  const inPeriod = useMemo(
    () => sessions.filter((s) => new Date(s.date + "T12:00:00").getTime() >= since),
    [sessions, since],
  );

  const points = useMemo(() => {
    if (metric === "weight") {
      return measurements
        .filter((m) => new Date(m.date + "T12:00:00").getTime() >= since)
        .slice()
        .reverse()
        .map((m) => ({ label: m.date, value: Number(m.weightKg ?? 0) }))
        .filter((p) => p.value > 0);
    }
    const byDate = new Map<string, number>();
    for (const s of [...inPeriod].sort((a, b) => a.date.localeCompare(b.date))) {
      const v =
        metric === "volume"
          ? s.volumeKg
          : Math.max(0, ...s.exercises.flatMap((e) => e.sets.map((x) => x.weight)));
      byDate.set(s.date, (byDate.get(s.date) ?? 0) + v);
    }
    return [...byDate.entries()].map(([label, value]) => ({ label, value }));
  }, [metric, inPeriod, measurements, since]);

  const totalVolume = inPeriod.reduce((t, s) => t + s.volumeKg, 0);
  const avgDuration = inPeriod.length ? Math.round(inPeriod.reduce((t, s) => t + s.durationMin, 0) / inPeriod.length) : 0;
  const maxVal = Math.max(...points.map((p) => p.value), 1);
  const minVal = Math.min(...points.map((p) => p.value), 0);
  const last = points[points.length - 1]?.value ?? 0;
  const first = points[0]?.value ?? 0;
  const delta = first ? Math.round(((last - first) / first) * 100) : 0;

  const latest = measurements[0];
  const prev = measurements[1];

  const achievements = [
    { id: "first", title: "Первая сессия", desc: "Начать — уже результат", ok: sessions.length >= 1 },
    { id: "ten", title: "10 тренировок", desc: "Ритм набран", ok: sessions.length >= 10 },
    {
      id: "tonnage",
      title: "100 000 кг",
      desc: "Суммарный объём",
      ok: sessions.reduce((t, s) => t + s.volumeKg, 0) >= 100000,
    },
    {
      id: "month",
      title: "12 за 30 дней",
      desc: "Месяц без пауз",
      // eslint-disable-next-line react-hooks/purity -- условие достижения привязано к текущей дате
      ok: inPeriod.length >= 12 || sessions.filter((s) => Date.now() - new Date(s.date + "T12:00:00").getTime() < 30 * 864e5).length >= 12,
    },
    { id: "record", title: "Личный рекорд", desc: "Лучший объём сессии", ok: sessions.length > 0 && sessions[0].volumeKg === Math.max(...sessions.map((s) => s.volumeKg)) },
  ];

  return (
    <div className="pb-4">
      <Head
        title="Прогресс"
        sub={`${inPeriod.length} тренировок за период`}
        right={
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
            <TrendingUp size={17} strokeWidth={1.6} className="text-steel" />
          </span>
        }
      />

      {/* Сизиф: медленный вечный подъём — метафора прогрессии */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SPRING, delay: 0.06 }}
        className="mt-5 px-5"
      >
        <Card className="h-[250px]">
          <Sisyphus />
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-end p-5 text-right">
            <p className="max-w-[196px] text-[16px] leading-snug font-light text-bone">
              Камень каждый раз тяжелее. Шаг — каждый раз тот же.
            </p>
            <p className="mt-1.5 text-[11px] uppercase tracking-[0.16em] text-steel">FitApp · прогрессия</p>
          </div>
        </Card>
      </motion.div>

      <div className="no-bar mt-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {PERIODS.map((p) => (
          <Pill key={p.id} active={period === p.id} onClick={() => setPeriod(p.id)} layoutId="period">
            {p.label}
          </Pill>
        ))}
      </div>

      <div className="mt-5 flex flex-col gap-6 px-5">
        {/* График */}
        <Card className="p-5">
          <div className="flex gap-2">
            {METRICS.map((m) => (
              <Pill key={m.id} active={metric === m.id} onClick={() => setMetric(m.id)} layoutId="metric">
                {m.label}
              </Pill>
            ))}
          </div>

          <div className="mt-5 flex items-end justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-ash">
                {METRICS.find((m) => m.id === metric)!.label}
              </p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <Num value={last} decimals={metric === "weight" ? 1 : 0} className="text-[32px] leading-none font-light text-bone" />
                <span className="text-[12px] text-silver">{METRICS.find((m) => m.id === metric)!.unit}</span>
              </p>
            </div>
            <span
              className={`rounded-full border px-2.5 py-1 text-[11.5px] tnum ${
                delta >= 0 ? "border-white/15 text-bone" : "border-white/10 text-silver"
              }`}
            >
              {delta >= 0 ? "+" : ""}
              {delta}%
            </span>
          </div>

          <Chart key={`${metric}-${period}`} points={points} reduce={!!reduce} />

          <div className="mt-1 flex justify-between text-[10.5px] text-ash">
            <span>{points[0]?.label?.slice(5).replace("-", ".") ?? "—"}</span>
            <span>{points[points.length - 1]?.label?.slice(5).replace("-", ".") ?? "—"}</span>
          </div>
        </Card>

        {/* Сводка */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "сессий", value: inPeriod.length },
            { label: "объём, кг", value: totalVolume },
            { label: "минут", value: inPeriod.length * avgDuration },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING, delay: i * 0.07 }}
              className="rounded-[22px] border border-white/[0.085] bg-white/[0.035] px-3 py-4 text-center"
            >
              <Num value={s.value} className="text-[22px] leading-none font-light text-bone" />
              <p className="mt-1.5 text-[10px] uppercase tracking-[0.12em] text-ash">{s.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Измерения */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.16 }}>
          <SectionLabel right="последнее замера">Измерения тела</SectionLabel>
          <Card className="p-5">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "Масса, кг", v: latest?.weightKg, d: diff(latest?.weightKg, prev?.weightKg) },
                { label: "Грудь, см", v: latest?.chestCm, d: diff(latest?.chestCm, prev?.chestCm) },
                { label: "Талия, см", v: latest?.waistCm, d: diff(latest?.waistCm, prev?.waistCm) },
                { label: "Рука, см", v: latest?.armCm, d: diff(latest?.armCm, prev?.armCm) },
              ].map((m, i) => (
                <motion.div
                  key={m.label}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...SNAP, delay: 0.2 + i * 0.05 }}
                >
                  <p className="text-[10.5px] uppercase tracking-[0.14em] text-ash">{m.label}</p>
                  <p className="mt-1 flex items-baseline gap-1.5">
                    <Num value={Number(m.v ?? 0)} decimals={1} className="text-[23px] leading-none font-light text-bone" />
                    {m.d !== null && (
                      <span className={`text-[11px] tnum ${m.d > 0 ? "text-steel" : "text-ash"}`}>
                        {m.d > 0 ? "+" : ""}
                        {m.d.toFixed(1)}
                      </span>
                    )}
                  </p>
                </motion.div>
              ))}
            </div>
          </Card>
        </motion.section>

        {/* Достижения */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.22 }}>
          <SectionLabel right={`${achievements.filter((a) => a.ok).length} из ${achievements.length}`}>Достижения</SectionLabel>
          <Card className="mb-3 h-[168px]">
            <img
              src="images/sculptor.jpg"
              alt="Ваятель формы"
              className="absolute inset-0 h-full w-full object-cover object-[85%_32%] opacity-65"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070707] via-[#070707]/80 to-transparent" />
            <div className="relative flex h-full flex-col justify-between p-5">
              <span className="text-[10px] uppercase tracking-[0.22em] text-ash">скульптура привычек</span>
              <div className="max-w-[195px]">
                <p className="text-[19px] leading-tight font-light text-bone">
                  Форма высекается повторением
                </p>
                <div className="mt-3 h-[3px] w-32 overflow-hidden rounded-full bg-white/12">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: achievements.filter((a) => a.ok).length / Math.max(1, achievements.length) }}
                    transition={{ duration: 1, delay: 0.3, ease: EASE_OUT }}
                    style={{ transformOrigin: "left" }}
                    className="h-full w-full rounded-full bg-bone"
                  />
                </div>
              </div>
            </div>
          </Card>
          <div className="grid grid-cols-2 gap-3">
            {achievements.map((a, i) => (
              <motion.div
                key={a.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...SPRING, delay: 0.26 + i * 0.06 }}
                className={`relative overflow-hidden rounded-[22px] border p-4 ${
                  a.ok ? "border-white/15 bg-gradient-to-br from-white/[0.08] to-transparent" : "border-white/[0.07] bg-white/[0.02]"
                }`}
              >
                <div className="flex items-center gap-2">
                  {a.ok ? (
                    <motion.span
                      initial={{ scale: 0, rotate: -40 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ ...SPRING, delay: 0.35 + i * 0.06 }}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-bone text-[11px] text-ink"
                    >
                      ✓
                    </motion.span>
                  ) : (
                    <Lock size={13} className="text-ash" />
                  )}
                  <span className={`text-[13.5px] ${a.ok ? "text-bone" : "text-silver"}`}>{a.title}</span>
                </div>
                <p className="mt-1.5 text-[11px] text-ash">{a.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* История */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.3 }}>
          <SectionLabel>История тренировок</SectionLabel>
          <div className="space-y-2">
            {sessions.slice(0, 10).map((s, i) => (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...SNAP, delay: Math.min(i, 8) * 0.04 }}
                className="flex items-center gap-3 rounded-2xl border border-white/[0.075] bg-white/[0.028] px-4 py-3.5"
              >
                <span className="w-[52px] shrink-0 text-[12px] text-ash tnum">{s.date.slice(5).replace("-", ".")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] text-bone">{s.title}</span>
                  <span className="block truncate text-[11.5px] text-ash">
                    {s.focus.replace("Приоритет: ", "") || "Full Body"} · {s.durationMin} мин
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block text-[14px] text-bone tnum">{s.volumeKg.toLocaleString("ru-RU")}</span>
                  <span className="block text-[10px] text-ash">кг</span>
                </span>
              </motion.div>
            ))}
            {sessions.length === 0 && (
              <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-[13px] text-ash">
                История появится после первой тренировки
              </div>
            )}
          </div>
        </motion.section>
      </div>
    </div>
  );
}

function diff(a?: string | null, b?: string | null) {
  if (!a || !b) return null;
  return Number(a) - Number(b);
}

function Chart({ points, reduce }: { points: { label: string; value: number }[]; reduce: boolean }) {
  const w = 320;
  const h = 150;
  if (points.length === 0) {
    return (
      <div className="mt-6 flex h-[150px] items-center justify-center rounded-2xl border border-dashed border-white/10 text-[12.5px] text-ash">
        Нет данных за период
      </div>
    );
  }
  const max = Math.max(...points.map((p) => p.value));
  const min = Math.min(...points.map((p) => p.value));
  const pad = (max - min) * 0.18 || 1;
  const hi = max + pad;
  const lo = Math.max(0, min - pad);
  const pts = points.map((p, i) => {
    const x = points.length > 1 ? (i / (points.length - 1)) * w : w / 2;
    const y = h - ((p.value - lo) / Math.max(0.0001, hi - lo)) * (h - 16) - 8;
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => (i === 0 ? `M${x.toFixed(1)},${y.toFixed(1)}` : `L${x.toFixed(1)},${y.toFixed(1)}`)).join(" ");
  const area = `${line} L${w},${h} L0,${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 w-full" preserveAspectRatio="none" style={{ height: 150 }}>
      <defs>
        <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(244,244,242,0.20)" />
          <stop offset="100%" stopColor="rgba(244,244,242,0)" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((g) => (
        <line key={g} x1="0" x2={w} y1={h * g} y2={h * g} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
      ))}
      <motion.path
        d={area}
        fill="url(#chartFill)"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, delay: 0.45 }}
      />
      <motion.path
        d={line}
        fill="none"
        stroke="#F4F4F2"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.3, ease: EASE_OUT }}
      />
      {pts.map(([x, y], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          r={i === pts.length - 1 ? 4 : 2.2}
          fill={i === pts.length - 1 ? "#F4F4F2" : "rgba(244,244,242,0.45)"}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SNAP, delay: 0.55 + i * 0.04 }}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
        />
      ))}
    </svg>
  );
}

export { Press };
