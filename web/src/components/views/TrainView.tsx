"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, ChevronRight, Loader2, Minus, Plus, Timer, Trophy } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { finishSessionAction, persistSessionAction, startSessionAction } from "@/app/actions";
import { AnimatedNumber, EASE, OuroborosMark, Pressable } from "@/components/primitives";
import type { LoggedExercise, LoggedSet } from "@/lib/types";
import { cn } from "@/lib/utils";

type FinishResult = Awaited<ReturnType<typeof finishSessionAction>>;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function TrainView({
  slot,
  restMap,
  focus,
  dayTitle,
  minutes,
}: {
  slot: number;
  restMap: Record<string, number>;
  focus: string;
  dayTitle: string;
  minutes: number;
}) {
  const router = useRouter();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [exercises, setExercises] = useState<LoggedExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rest, setRest] = useState(0);
  const [restTotal, setRestTotal] = useState(120);
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [result, setResult] = useState<FinishResult | null>(null);
  const first = useRef(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    startSessionAction(slot)
      .then((s) => {
        if (!alive) return;
        setSessionId(s.id);
        setExercises(s.exercises);
        setLoading(false);
      })
      .catch(() => alive && setError("Не удалось открыть тренировку"));
    return () => {
      alive = false;
    };
  }, [slot]);

  useEffect(() => {
    if (rest <= 0) return;
    const t = window.setInterval(() => setRest((r) => Math.max(0, r - 1)), 1000);
    return () => window.clearInterval(t);
  }, [rest]);

  const totalSets = useMemo(() => exercises.reduce((a, e) => a + e.sets.length, 0), [exercises]);
  const doneSets = useMemo(() => exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0), [exercises]);
  const volume = useMemo(
    () => exercises.reduce((s, e) => s + e.sets.filter((x) => x.done).reduce((v, x) => v + x.weight * x.reps, 0), 0),
    [exercises]
  );
  const nextEx = exercises.findIndex((e) => e.sets.some((s) => !s.done));
  const progress = totalSets ? doneSets / totalSets : 0;

  // Debounced auto-persistence → unfinished session can always be resumed.
  useEffect(() => {
    if (!sessionId || exercises.length === 0) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      persistSessionAction(sessionId, { exercises, doneSets, totalSets, totalVolume: volume }).catch(() => {});
    }, 650);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises]);

  const updateSet = (ei: number, si: number, patch: Partial<LoggedSet>) =>
    setExercises((prev) => prev.map((e, i) => (i !== ei ? e : { ...e, sets: e.sets.map((s, j) => (j !== si ? s : { ...s, ...patch })) })));

  const toggleSet = (ei: number, si: number) => {
    const ex = exercises[ei];
    const set = ex?.sets[si];
    if (!set) return;
    const becoming = !set.done;
    updateSet(ei, si, { done: becoming });
    if (becoming) {
      const r = restMap[ex.name] ?? 120;
      setRestTotal(r);
      setRest(r);
      try {
        navigator.vibrate?.(12);
      } catch {
        /* no haptics */
      }
    }
  };

  const finish = async () => {
    if (!sessionId || finishing) return;
    setFinishing(true);
    setSaving(true);
    try {
      const res = await finishSessionAction(sessionId, { exercises, doneSets, totalSets, totalVolume: volume });
      setResult(res);
      try {
        navigator.vibrate?.([18, 70, 18]);
      } catch {
        /* no haptics */
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Не удалось сохранить тренировку. Попробуйте ещё раз.");
      setFinishing(false);
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="app-column screen--plain grid min-h-dvh place-items-center">
        <div className="flex flex-col items-center gap-5">
          <OuroborosMark size={92} spin />
          <p className="label-caps">Собираем снаряжение…</p>
        </div>
      </div>
    );
  }

  if (error && exercises.length === 0) {
    return (
      <div className="app-column screen--plain grid min-h-dvh place-items-center px-8 text-center">
        <div className="glass flex flex-col items-center gap-4 p-8">
          <p className="text-[17px] font-medium">{error}</p>
          <button type="button" className="btn-bone" onClick={() => window.location.reload()}>
            Повторить
          </button>
          <button type="button" className="btn-ghost" onClick={() => router.push("/workouts")}>
            К тренировкам
          </button>
        </div>
      </div>
    );
  }

  if (result) return <Completion result={result} focus={focus} dayTitle={dayTitle} doneSets={doneSets} totalSets={totalSets} />;

  return (
    <div className="app-column screen--plain relative min-h-dvh">
      {/* ambient */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-0 mx-auto h-[300px] max-w-[440px] overflow-hidden" aria-hidden>
        <img src="/art/sis_figure.png" alt="" className="h-full w-full object-cover object-[50%_20%] opacity-[0.12] mask-fade-b" />
      </div>

      {/* Header */}
      <div className="relative z-10 mb-4 flex items-center gap-3 pt-[calc(env(safe-area-inset-top,0px)+14px)]">
        <Pressable label="Назад к программе" onClick={() => router.push("/workouts")} className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-bone">
          <ArrowLeft size={20} />
        </Pressable>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-silver">{dayTitle} · {minutes} мин</p>
          <h1 className="truncate text-[21px] font-semibold tracking-[-0.02em]">{focus.replace("Приоритет: ", "Акцент: ")}</h1>
        </div>
        <div className="glass-flat flex items-center gap-1.5 px-3 py-2">
          <span className="num text-[15px] font-semibold">{doneSets}</span>
          <span className="text-[12px] text-faint">/ {totalSets}</span>
        </div>
      </div>

      {/* Overall progress */}
      <div className="relative z-10 mb-4 h-[5px] overflow-hidden rounded-full bg-white/[0.08]">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#8a8a85] via-silver to-bone"
          animate={{ width: `${progress * 100}%` }}
          transition={{ type: "spring", stiffness: 90, damping: 22 }}
          style={{ boxShadow: "0 0 12px rgba(236,236,231,0.4)" }}
        />
      </div>

      {/* Rest timer */}
      <AnimatePresence>
        {rest > 0 && (
          <motion.div
            key="rest"
            initial={{ opacity: 0, y: -18, scale: 0.96, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -12, scale: 0.97, filter: "blur(4px)" }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="glass relative z-20 mb-4 flex items-center gap-4 overflow-hidden p-3.5"
          >
            <div className="relative grid h-[58px] w-[58px] shrink-0 place-items-center">
              <svg viewBox="0 0 58 58" className="absolute inset-0 -rotate-90">
                <circle cx="29" cy="29" r="25" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
                <motion.circle
                  cx="29"
                  cy="29"
                  r="25"
                  fill="none"
                  stroke="#f4f4f1"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 25}
                  animate={{ strokeDashoffset: 2 * Math.PI * 25 * (1 - rest / restTotal) }}
                  transition={{ duration: 0.9, ease: "linear" }}
                />
              </svg>
              <Timer size={19} className="text-bone" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="label-caps !text-[10px]">Отдых</p>
              <p className="num text-[26px] font-semibold leading-tight">{mmss(rest)}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Pressable label="−15 секунд" onClick={() => setRest((r) => Math.max(0, r - 15))} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-silver">
                <Minus size={16} />
              </Pressable>
              <Pressable label="+15 секунд" onClick={() => setRest((r) => r + 15)} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-silver">
                <Plus size={16} />
              </Pressable>
              <Pressable label="Пропустить отдых" onClick={() => setRest(0)} className="ml-1 rounded-xl bg-bone px-3.5 py-2.5 text-[13px] font-semibold text-ink">
                Стоп
              </Pressable>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exercises */}
      <div className="relative z-10 flex flex-col gap-3.5 pb-28">
        {exercises.map((ex, ei) => {
          const exDone = ex.sets.every((s) => s.done);
          const isNext = ei === nextEx;
          return (
            <motion.section
              key={ex.name}
              initial={{ opacity: 0, y: 30, filter: "blur(8px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.65, delay: Math.min(ei, 6) * 0.07, ease: EASE }}
              className={cn("glass rounded-[24px] p-4 transition-colors duration-500", isNext && "border-white/[0.2]")}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className={cn("text-[16.5px] font-semibold leading-snug tracking-[-0.01em] transition-opacity", exDone && "text-silver")}>{ex.name}</h2>
                  <p className="mt-1 text-[12px] text-faint">
                    {ex.part} · цель 6–10 повт. · отдых {mmss(restMap[ex.name] ?? 120)}
                  </p>
                </div>
                <AnimatePresence>
                  {exDone && (
                    <motion.span
                      initial={{ scale: 0, rotate: -30 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: "spring", stiffness: 420, damping: 18 }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-bone/30 bg-bone/10 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-bone"
                    >
                      <Check size={12} strokeWidth={3} /> Готово
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <div className="mb-1.5 grid grid-cols-[20px_1fr_1fr_42px] items-center gap-2 px-1 text-[10.5px] uppercase tracking-[0.14em] text-faint">
                <span>№</span>
                <span className="text-center">Вес, кг</span>
                <span className="text-center">Повторы</span>
                <span className="text-center">Ок</span>
              </div>

              <div className="flex flex-col gap-1.5">
                {ex.sets.map((st, si) => (
                  <motion.div
                    key={si}
                    layout
                    className={cn(
                      "grid grid-cols-[20px_1fr_1fr_42px] items-center gap-2 rounded-2xl border px-1.5 py-1.5 transition-colors duration-300",
                      st.done ? "border-bone/25 bg-bone/[0.08]" : "border-transparent"
                    )}
                  >
                    <span className={cn("num text-center text-[13px] font-semibold", st.done ? "text-bone" : "text-faint")}>{si + 1}</span>
                    <input
                      value={st.weight ? String(st.weight) : ""}
                      onChange={(e) => updateSet(ei, si, { weight: parseFloat(e.target.value.replace(",", ".")) || 0 })}
                      inputMode="decimal"
                      placeholder="0"
                      aria-label={`Вес подхода ${si + 1}`}
                      className="num w-full rounded-xl border border-white/10 bg-white/[0.05] py-2 text-center text-[15px] font-medium text-bone outline-none transition-colors focus:border-bone/45 focus:bg-white/[0.08]"
                    />
                    <input
                      value={st.reps ? String(st.reps) : ""}
                      onChange={(e) => updateSet(ei, si, { reps: parseInt(e.target.value, 10) || 0 })}
                      inputMode="numeric"
                      placeholder="8"
                      aria-label={`Повторы подхода ${si + 1}`}
                      className="num w-full rounded-xl border border-white/10 bg-white/[0.05] py-2 text-center text-[15px] font-medium text-bone outline-none transition-colors focus:border-bone/45 focus:bg-white/[0.08]"
                    />
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.82 }}
                      onClick={() => toggleSet(ei, si)}
                      aria-label={`Отметить подход ${si + 1}`}
                      aria-pressed={st.done}
                      className={cn(
                        "grid h-[42px] w-[42px] place-items-center rounded-full border transition-colors duration-300",
                        st.done ? "border-bone bg-bone text-ink shadow-glow" : "border-white/18 bg-white/[0.04] text-mist hover:border-white/35"
                      )}
                    >
                      <Check size={18} strokeWidth={st.done ? 3 : 2} />
                    </motion.button>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          );
        })}
      </div>

      {/* Sticky finish bar */}
      <div className="fixed inset-x-0 bottom-[max(12px,env(safe-area-inset-bottom))] z-40 mx-auto w-full max-w-[440px] px-4">
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 280, damping: 28, delay: 0.2 }}
          className="glass flex items-center gap-3 rounded-[24px] p-2.5 pl-5"
        >
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-faint">Тоннаж</p>
            <AnimatedNumber value={volume} className="block truncate text-[20px] font-semibold leading-tight" />
          </div>
          <button type="button" onClick={finish} disabled={finishing || doneSets === 0} className="btn-bone ml-auto max-w-[190px] flex-1 !py-3 text-[14.5px] disabled:opacity-40">
            {finishing ? (
              <>
                <Loader2 size={17} className="animate-spin" /> Сохраняем
              </>
            ) : (
              "Завершить"
            )}
          </button>
        </motion.div>
      </div>
    </div>
  );
}

/* ───────── cinematic completion ───────── */
function Completion({ result, focus, dayTitle, doneSets, totalSets }: { result: FinishResult; focus: string; dayTitle: string; doneSets: number; totalSets: number }) {
  const router = useRouter();
  const particles = useMemo(() => Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2), []);
  return (
    <div className="app-column screen--plain relative flex min-h-dvh flex-col items-center justify-center overflow-hidden py-10 text-center">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <motion.img
          src="/art/sis_base.jpg"
          alt=""
          className="h-full w-full object-cover object-[50%_30%] opacity-25"
          initial={{ scale: 1.15, opacity: 0 }}
          animate={{ scale: 1.05, opacity: 0.25 }}
          transition={{ duration: 2, ease: EASE }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/55 to-ink" />
      </div>

      <div className="relative z-10 flex w-full flex-col items-center">
        <div className="relative mb-6 grid h-44 w-44 place-items-center">
          {particles.map((a, i) => (
            <motion.span
              key={i}
              className="absolute h-1.5 w-1.5 rounded-full bg-bone"
              initial={{ x: 0, y: 0, opacity: 0, scale: 0 }}
              animate={{ x: Math.cos(a) * (96 + (i % 3) * 18), y: Math.sin(a) * (96 + (i % 3) * 18), opacity: [0, 1, 0], scale: [0, 1.2, 0.4] }}
              transition={{ duration: 1.5, delay: 0.45 + i * 0.02, ease: EASE }}
            />
          ))}
          <motion.div
            initial={{ scale: 0.5, opacity: 0, rotate: -20 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 240, damping: 16, delay: 0.1 }}
            className="grid h-28 w-28 place-items-center rounded-full border border-bone/30 bg-gradient-to-b from-white/[0.16] to-white/[0.04] shadow-glow backdrop-blur"
          >
            <Check size={52} strokeWidth={2.4} className="text-bone" />
          </motion.div>
          <motion.span
            className="absolute inset-0 rounded-full border border-bone/40"
            initial={{ scale: 0.8, opacity: 0.8 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 1.6, delay: 0.3, ease: EASE }}
          />
        </div>

        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.7, ease: EASE }} className="label-caps mb-2">
          {dayTitle} · {focus.replace("Приоритет: ", "Акцент: ")}
        </motion.p>
        <motion.h1 initial={{ opacity: 0, y: 22, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: 0.42, duration: 0.8, ease: EASE }} className="display-lg max-w-[12ch]">
          Тренировка завершена
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.7 }} className="mt-3 text-[14.5px] text-mist">
          Подходов выполнено: <span className="num text-bone">{doneSets}/{totalSets}</span>
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.68, duration: 0.7, ease: EASE }} className="mt-6 flex items-baseline gap-2">
          <AnimatedNumber value={result.volume} className="text-[56px] font-semibold leading-none tracking-[-0.04em] text-gradient-silver" />
          <span className="text-[16px] text-mist">кг тоннажа</span>
        </motion.div>

        {result.newPRs.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.6, ease: EASE }} className="mt-6 flex w-full flex-col gap-2">
            <p className="label-caps">Новые личные рекорды</p>
            {result.newPRs.slice(0, 3).map((pr) => (
              <div key={pr.name} className="glass-flat flex items-center gap-3 px-4 py-3">
                <Trophy size={18} className="shrink-0 text-bone" />
                <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium">{pr.name}</span>
                <span className="num shrink-0 text-[14px] font-semibold text-silver">
                  {pr.weight}×{pr.reps}
                </span>
              </div>
            ))}
          </motion.div>
        )}

        {result.newAchievements.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.6, ease: EASE }} className="mt-4 flex flex-wrap justify-center gap-2">
            {result.newAchievements.map((a) => (
              <span key={a.code} className="chip chip--active">
                <Trophy size={13} /> {a.title}
              </span>
            ))}
          </motion.div>
        )}

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 0.9 }} className="mt-7 max-w-[34ch] text-[13px] italic leading-relaxed text-faint">
          «Камень достиг вершины. Завтра — новый подъём.»
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05, duration: 0.7, ease: EASE }} className="mt-7 flex w-full flex-col gap-2.5">
          <button type="button" className="btn-bone" onClick={() => router.push("/progress")}>
            Смотреть прогресс <ChevronRight size={18} />
          </button>
          <button type="button" className="btn-ghost" onClick={() => router.push("/workouts")}>
            К программе тренировок
          </button>
        </motion.div>
      </div>
    </div>
  );
}
