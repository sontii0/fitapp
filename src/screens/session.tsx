"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Minus, Plus, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Num, Ouroboros, Press, Ring } from "@/components/ui";
import { EASE_OUT, HEAVY, SNAP, SPRING } from "@/lib/motion";
import { BACK, useBack } from "@/lib/back";
import { haptic, keepAwake } from "@/lib/native";
import { useApp } from "@/lib/store";
import type { PlanDayLite } from "./types";

type SetLog = { weight: number; reps: number };
type ExLog = { name: string; part: string; sets: SetLog[] };
type Saved = { day: number; idx: number; setNo: number; weight: number; reps: number; logs: ExLog[]; startedAt: number };

const KEY = "fitapp.session.v1";
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function SessionScreen({ day, onExit, onFinished }: { day: PlanDayLite; onExit: () => void; onFinished: () => void }) {
  const { logSession, notify } = useApp();
  const reduce = useReducedMotion();
  const startedAt = useRef(0);
  const switching = useRef(false);
  const restEnd = useRef(0);

  const [idx, setIdx] = useState(0);
  const [setNo, setSetNo] = useState(1);
  const [logs, setLogs] = useState<ExLog[]>(() => day.exercises.map((e) => ({ name: e.name, part: e.part, sets: [] })));
  const [weight, setWeight] = useState(40);
  const [reps, setReps] = useState(8);
  const [rest, setRest] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [phase, setPhase] = useState<"active" | "done">("active");
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(false);

  // Восстановление незавершённой тренировки
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const s = JSON.parse(raw) as Saved;
      // Восстанавливаем только свежую тренировку: брошенная неделю назад не должна всплыть снова
      const recent = Date.now() - s.startedAt < 12 * 3600 * 1000;
      if (recent && s.day === day.day && Array.isArray(s.logs) && s.logs.length === day.exercises.length) {
        startedAt.current = s.startedAt;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- восстановление из localStorage возможно только после монтирования
        setIdx(s.idx);
        setSetNo(s.setNo);
        setWeight(s.weight);
        setReps(s.reps);
        setLogs(s.logs);
        notify("Незавершённая тренировка восстановлена");
      }
    } catch {
      /* повреждённый сохранённый прогресс игнорируем */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== "active") return;
    if (!startedAt.current) startedAt.current = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Отдых считается от момента окончания, а не тиками: таймер не врёт,
  // если экран гас или приложение уходило в фон.
  const resting = rest > 0;
  useEffect(() => {
    if (!resting) return;
    const t = setInterval(() => {
      const left = Math.max(0, Math.ceil((restEnd.current - Date.now()) / 1000));
      setRest(left);
      if (left === 0) haptic(180);
    }, 250);
    return () => clearInterval(t);
  }, [resting]);
  const startRest = (sec: number) => {
    restEnd.current = Date.now() + sec * 1000;
    setRest(sec);
  };

  // Во время тренировки экран не гаснет
  useEffect(() => {
    keepAwake(true);
    return () => keepAwake(false);
  }, []);

  useEffect(() => {
    if (phase !== "active") return;
    const payload: Saved = { day: day.day, idx, setNo, weight, reps, logs, startedAt: startedAt.current };
    try {
      localStorage.setItem(KEY, JSON.stringify(payload));
    } catch {
      /* приватный режим браузера */
    }
  }, [idx, setNo, weight, reps, logs, phase, day.day]);

  // «Назад» во время тренировки ставит её на паузу: прогресс уже записан на устройство
  // и восстановится при возврате. На экране итогов «Назад» ничего не делает —
  // сохранить или выйти нужно выбрать явно.
  useBack(
    true,
    () => {
      if (phase !== "active") return;
      notify("Тренировка на паузе — прогресс сохранён");
      onExit();
    },
    BACK.session,
  );

  const ex = day.exercises[idx];
  const totalSets = day.exercises.reduce((t, e) => t + e.sets, 0);
  const doneSets = logs.reduce((t, l) => t + l.sets.length, 0);
  const volume = logs.reduce((t, l) => t + l.sets.reduce((s, x) => s + x.weight * x.reps, 0), 0);

  const restTotal = useMemo(() => ex?.rest ?? 60, [ex]);

  const logSet = () => {
    // Пока идёт переход к следующему упражнению, повторные нажатия игнорируются:
    // иначе двойной тап записывал лишний подход и перескакивал через упражнение.
    if (!ex || switching.current) return;
    haptic();
    setFlash(true);
    setTimeout(() => setFlash(false), 420);
    setLogs((prev) => {
      const next = prev.map((l, i) => (i === idx ? { ...l, sets: [...l.sets, { weight, reps }] } : l));
      return next;
    });
    if (setNo >= ex.sets) {
      setRest(0);
      if (idx + 1 < day.exercises.length) {
        switching.current = true;
        setTimeout(() => {
          setIdx((i) => i + 1);
          setSetNo(1);
        }, 320);
        // страховка на случай, если событие завершения анимации не придёт
        setTimeout(() => { switching.current = false; }, 2500);
      } else {
        switching.current = true;
        setTimeout(() => {
          setPhase("done");
          haptic(60);
        }, 380);
      }
    } else {
      setSetNo((s) => s + 1);
      startRest(ex.rest);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await logSession({
        day: day.day,
        title: "Full Body",
        focus: day.focus,
        durationMin: Math.max(1, Math.round(elapsed / 60)),
        exercises: logs.filter((l) => l.sets.length).map((l) => ({ name: l.name, part: l.part, sets: l.sets })),
      });
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* noop */
      }
      onFinished();
    } finally {
      setSaving(false);
    }
  };

  if (phase === "done") {
    return (
      <div className="grain relative flex min-h-dvh flex-col items-center justify-center px-7 text-center">
        <motion.svg
          width="150" height="150" viewBox="0 0 48 48" fill="none"
          initial={{ rotate: -30, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={HEAVY}
          className="mb-7"
        >
          <motion.circle
            cx="24" cy="24" r="18" stroke="#F4F4F2" strokeWidth="1" fill="none" strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduce ? 0.2 : 1.5, ease: EASE_OUT }}
          />
          <motion.circle
            cx="24" cy="24" r="14.4" stroke="rgba(244,244,242,0.5)" strokeWidth="0.7" fill="none" strokeDasharray="0.8 3.4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
          />
          <motion.path
            d="M38.6 13.4c1.6.5 2.6 1.7 2.9 3.2-.9-.7-2-1.1-3.2-1.2l.3-2Z"
            fill="#F4F4F2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}
          />
        </motion.svg>

        <motion.h2
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.3 }}
          className="text-[30px] leading-tight font-light text-bone"
        >
          Тренировка закрыта
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}
          className="mt-2 text-[13px] text-silver"
        >
          {day.focus}
        </motion.p>

        <div className="mt-8 grid w-full max-w-[360px] grid-cols-3 gap-3">
          {[
            { label: "минут", value: Math.max(1, Math.round(elapsed / 60)), suffix: "" },
            { label: "подходов", value: doneSets, suffix: "" },
            { label: "объём, кг", value: volume, suffix: "" },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING, delay: 0.55 + i * 0.1 }}
              className="rounded-2xl border border-white/[0.09] bg-white/[0.04] px-2 py-4"
            >
              <Num value={s.value} className="text-[24px] leading-none font-light text-bone" />
              <p className="mt-1.5 text-[10.5px] uppercase tracking-[0.14em] text-ash">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.9 }}
          className="mt-9 w-full max-w-[360px]"
        >
          <Press
            onClick={save}
            disabled={saving}
            className="w-full rounded-full bg-bone py-4 text-[15px] font-medium text-ink"
          >
            {saving ? "Сохранение…" : "Сохранить в историю"}
          </Press>
          <Press onClick={onExit} className="mt-3 w-full rounded-full border border-white/10 py-3.5 text-[14px] text-silver">
            Выйти без сохранения
          </Press>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="grain relative flex min-h-dvh flex-col px-5 pt-12 pb-8">
      {/* ——— Шапка сессии ——— */}
      <div className="flex items-center gap-3">
        <Press onClick={onExit} title="Закрыть" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10">
          <X size={16} className="text-steel" />
        </Press>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between">
            <span className="truncate text-[12.5px] text-silver">Full Body · {day.focus.replace("Приоритет: ", "")}</span>
            <span className="ml-2 text-[12.5px] text-steel tnum">{mmss(elapsed)}</span>
          </div>
          <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/8">
            <motion.div
              animate={{ width: `${(doneSets / Math.max(1, totalSets)) * 100}%` }}
              transition={SPRING}
              className="h-full rounded-full bg-bone"
            />
          </div>
        </div>
      </div>

      {/* ——— Упражнение ——— */}
      <div className="mt-7 flex-1">
        {/* Блокировка снимается только когда старая карточка полностью ушла с экрана:
            до этого момента она остаётся в DOM и нажималась бы со старым состоянием. */}
        <AnimatePresence mode="wait" onExitComplete={() => { switching.current = false; }}>
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: 34, filter: "blur(6px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: -34, filter: "blur(6px)" }}
            transition={SPRING}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.22em] text-ash">
                упражнение {String(idx + 1).padStart(2, "0")} / {String(day.exercises.length).padStart(2, "0")}
              </span>
              <span className="flex gap-1.5">
                {day.exercises.map((_, i) => (
                  <motion.span
                    key={i}
                    animate={{ scale: i === idx ? 1.3 : 1, backgroundColor: i < idx ? "#F4F4F2" : i === idx ? "#F4F4F2" : "rgba(255,255,255,0.16)" }}
                    transition={SNAP}
                    className="h-1.5 w-1.5 rounded-full"
                  />
                ))}
              </span>
            </div>

            <h2 className="mt-3 text-[30px] leading-[1.1] font-light text-bone">{ex?.name}</h2>
            <p className="mt-1.5 text-[13px] text-silver">
              {ex?.part} · {ex?.eq}
            </p>

            {/* Подходы */}
            <div className="mt-6 flex items-center gap-2">
              {Array.from({ length: ex?.sets ?? 3 }, (_, i) => {
                const done = i < (logs[idx]?.sets.length ?? 0);
                return (
                  <motion.span
                    key={i}
                    animate={{
                      backgroundColor: done ? "#F4F4F2" : i === logs[idx]?.sets.length ? "rgba(244,244,242,0.35)" : "rgba(255,255,255,0.08)",
                      scaleX: done ? 1 : 0.98,
                    }}
                    transition={SNAP}
                    className="h-8 flex-1 rounded-md"
                  />
                );
              })}
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-[11.5px] uppercase tracking-[0.18em] text-ash">подход</span>
              <span className="text-[15px] text-bone tnum">
                <Num value={Math.min(setNo, ex?.sets ?? 1)} />
                <span className="text-ash"> / {ex?.sets}</span>
              </span>
            </div>

            {/* Вес и повторения */}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Stepper label="вес, кг" value={weight} step={2.5} onChange={setWeight} />
              <Stepper label="повторения" value={reps} step={1} onChange={setReps} min={1} max={30} />
            </div>

            <Press
              onClick={logSet}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-bone py-4 text-[15px] font-medium text-ink"
            >
              <motion.span animate={flash ? { scale: 0.9 } : { scale: 1 }} transition={SNAP}>
                <Check size={17} strokeWidth={2.4} />
              </motion.span>
              Зафиксировать подход
            </Press>

            {/* Журнал подходов */}
            <div className="mt-6">
              <span className="text-[11px] uppercase tracking-[0.2em] text-ash">журнал</span>
              <div className="mt-2 space-y-2">
                <AnimatePresence initial={false}>
                  {(logs[idx]?.sets ?? []).map((s, i) => (
                    <motion.div
                      key={`${i}-${s.weight}-${s.reps}`}
                      layout
                      initial={{ opacity: 0, y: -10, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={SNAP}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3"
                    >
                      <span className="text-[12.5px] text-silver">Подход {i + 1}</span>
                      <span className="text-[14.5px] text-bone tnum">
                        {s.weight} кг × {s.reps}
                      </span>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {(logs[idx]?.sets.length ?? 0) === 0 && (
                  <p className="text-[12.5px] text-ash">Подходы появятся здесь сразу после фиксации.</p>
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ——— Отдых ——— */}
      <AnimatePresence>
        {rest > 0 && (
          <motion.div
            initial={{ y: 140, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 140, opacity: 0 }}
            transition={HEAVY}
            className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[500px] rounded-t-[28px] border-t border-white/12 bg-[#0b0c0e]/95 px-5 pb-7 pt-5 backdrop-blur-2xl"
          >
            <div className="flex items-center gap-5">
              <Ring value={rest / restTotal} size={76} stroke={5} delay={0}>
                <span className="text-[17px] text-bone tnum">{mmss(rest)}</span>
              </Ring>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] text-bone">Отдых между подходами</p>
                <p className="mt-0.5 text-[12px] text-silver">
                  Следующий: подход {setNo} · {ex?.name}
                </p>
                <div className="mt-3 flex gap-2">
                  <Press onClick={() => {
                      restEnd.current += 30000;
                      setRest((r) => r + 30);
                    }} className="rounded-full border border-white/12 px-3.5 py-2 text-[12.5px] text-steel">
                    +30 сек
                  </Press>
                  <Press onClick={() => setRest(0)} className="rounded-full bg-white/10 px-3.5 py-2 text-[12.5px] text-bone">
                    Пропустить
                  </Press>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Кольцо-индикатор ожидания, когда тренировка завершена, но не сохранена */}
      {saving && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <Ouroboros size={44} color="#F4F4F2" spin />
        </div>
      )}
    </div>
  );
}

function Stepper({
  label,
  value,
  step,
  onChange,
  min = 0,
  max = 999,
}: {
  label: string;
  value: number;
  step: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  return (
    <div className="rounded-[22px] border border-white/[0.09] bg-white/[0.035] px-3 py-3.5">
      <p className="text-center text-[10.5px] uppercase tracking-[0.16em] text-ash">{label}</p>
      <div className="mt-2 flex items-center justify-between gap-1">
        <Press
          onClick={() => onChange(clamp(value - step))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]"
        >
          <Minus size={15} className="text-steel" />
        </Press>
        <motion.span
          key={value}
          initial={{ y: 7, opacity: 0.2 }}
          animate={{ y: 0, opacity: 1 }}
          transition={SNAP}
          className="text-[27px] leading-none font-light text-bone tnum"
        >
          {value}
        </motion.span>
        <Press
          onClick={() => onChange(clamp(value + step))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]"
        >
          <Plus size={15} className="text-steel" />
        </Press>
      </div>
    </div>
  );
}
