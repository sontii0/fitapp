"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Award, Check, ChevronDown, Lock, Plus, Ruler, Scale, Trophy } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { addBodyAction, addWeightAction } from "@/app/actions";
import { AreaChart } from "@/components/charts";
import { MuscleMap } from "@/components/MuscleMap";
import { AnimatedNumber, Item, Segmented, Sheet, Stagger } from "@/components/primitives";
import type { AchievementDTO, BodyLogDTO, PR, ProfileDTO, SessionDTO, WeightDTO } from "@/lib/types";
import { cn, relTime } from "@/lib/utils";

type Tab = "overview" | "history" | "weights" | "awards";

const MEASURES = [
  { k: "chest", label: "Грудь" },
  { k: "shoulders", label: "Плечи" },
  { k: "biceps", label: "Бицепс" },
  { k: "waist", label: "Талия" },
  { k: "thigh", label: "Бедро" },
];

const AWARD_CATALOG: Array<{ code: string; title: string; description: string; Icon: typeof Trophy }> = [
  { code: "first_workout", title: "Первый шаг", description: "Первая тренировка Full Body", Icon: Award },
  { code: "five_workouts", title: "Пять восхождений", description: "5 завершённых сессий", Icon: Trophy },
  { code: "ten_workouts", title: "Десять восхождений", description: "10 завершённых сессий", Icon: Trophy },
  { code: "volume_10t", title: "Камень в гору", description: "Тоннаж более 10 000 кг", Icon: Award },
  { code: "rhythm_3", title: "Ритм", description: "3 недели по плану", Icon: Trophy },
  { code: "first_pr", title: "Личный рекорд", description: "Новый рабочий вес", Icon: Award },
  { code: "volume_50t", title: "Пять тонн силы", description: "Суммарно 50 000 кг", Icon: Trophy },
  { code: "streak_8", title: "Неуклонность", description: "8 недель серии", Icon: Award },
];

export default function ProgressView({
  profile,
  sessions,
  weights: initialWeights,
  bodyLogs: initialBody,
  achievements,
  prs,
  muscle,
  streak,
}: {
  profile: ProfileDTO;
  sessions: SessionDTO[];
  weights: WeightDTO[];
  bodyLogs: BodyLogDTO[];
  achievements: AchievementDTO[];
  prs: PR[];
  muscle: Array<{ group: string; sets: number }>;
  streak: number;
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const [weights, setWeights] = useState<WeightDTO[]>(initialWeights);
  const [body, setBody] = useState<BodyLogDTO[]>(initialBody);
  const [kg, setKg] = useState("");
  const [openSession, setOpenSession] = useState<number | null>(null);
  const [measureSheet, setMeasureSheet] = useState(false);
  const [measureKind, setMeasureKind] = useState("biceps");
  const [measureVal, setMeasureVal] = useState("");
  const [busy, setBusy] = useState(false);

  const doneSessions = useMemo(() => sessions.filter((s) => s.status === "done"), [sessions]);
  const totalTonnage = useMemo(() => doneSessions.reduce((s, x) => s + x.totalVolume, 0), [doneSessions]);
  const currentWeight = weights.length ? weights[weights.length - 1].kg : profile.weightKg;

  const volSeries = useMemo(() => [...doneSessions].sort((a, b) => (a.finishedAt ?? "").localeCompare(b.finishedAt ?? "")).slice(-10).map((s) => Math.round(s.totalVolume)), [doneSessions]);
  const weightSeries = useMemo(() => [...weights].sort((a, b) => a.measuredOn.localeCompare(b.measuredOn)).slice(-12).map((w) => w.kg), [weights]);
  const weightDelta = weightSeries.length > 1 ? Math.round((weightSeries[weightSeries.length - 1] - weightSeries[0]) * 10) / 10 : 0;

  const unlocked = useMemo(() => new Set(achievements.map((a) => a.code)), [achievements]);
  const latestMeasure = (k: string) => body.filter((b) => b.kind === k).sort((a, b) => b.loggedOn.localeCompare(a.loggedOn))[0]?.value;

  const saveWeight = async () => {
    const v = parseFloat(kg.replace(",", "."));
    if (!Number.isFinite(v) || v < 30 || v > 250 || busy) return;
    setBusy(true);
    try {
      const w = await addWeightAction(Math.round(v * 10) / 10);
      setWeights((prev) => [...prev.filter((x) => x.measuredOn !== w.measuredOn), w].sort((a, b) => a.measuredOn.localeCompare(b.measuredOn)));
      setKg("");
    } finally {
      setBusy(false);
    }
  };
  const saveMeasure = async () => {
    const v = parseFloat(measureVal.replace(",", "."));
    if (!Number.isFinite(v) || v <= 0 || busy) return;
    setBusy(true);
    try {
      const b = await addBodyAction(measureKind, Math.round(v * 10) / 10);
      setBody((prev) => [b, ...prev]);
      setMeasureSheet(false);
      setMeasureVal("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen">
      <header className="mb-5">
        <motion.h1 className="display-lg" initial={{ opacity: 0, y: 22, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}>
          Прогресс
        </motion.h1>
        <motion.p className="mt-2 text-[15.5px] text-mist" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }}>
          История, рабочие веса и карта нагрузки
        </motion.p>
      </header>

      <Segmented
        className="mb-5"
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "Обзор" },
          { value: "history", label: "История" },
          { value: "weights", label: "Веса" },
          { value: "awards", label: "Награды" },
        ]}
      />

      <AnimatePresence mode="wait">
        {/* ───────── ОБЗОР ───────── */}
        {tab === "overview" && (
          <motion.div key="ov" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-4">
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: "Тренировок", node: <AnimatedNumber value={doneSessions.length} className="text-[27px] font-semibold" /> },
                { label: "Тоннаж", node: <AnimatedNumber value={totalTonnage / 1000} format={(n) => `${n.toFixed(1)} т`} className="text-[27px] font-semibold" /> },
                { label: "Вес, кг", node: <AnimatedNumber value={currentWeight} format={(n) => n.toFixed(1)} className="text-[27px] font-semibold" /> },
              ].map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08, type: "spring", stiffness: 240, damping: 24 }} className="glass flex flex-col gap-1 px-3.5 py-4">
                  {s.node}
                  <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-faint">{s.label}</span>
                </motion.div>
              ))}
            </div>

            <section className="glass p-5">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-[16px] font-semibold">Тоннаж сессий</h2>
                <span className="chip">серия {streak} нед.</span>
              </div>
              {volSeries.length > 1 ? <AreaChart data={volSeries} unit=" кг" /> : <p className="py-10 text-center text-[13.5px] text-faint">Завершите тренировку — график оживёт.</p>}
            </section>

            <section className="glass p-5">
              <h2 className="mb-4 text-[16px] font-semibold">Скульптор · карта нагрузки</h2>
              <MuscleMap volume={muscle} priorities={profile.muscles} />
            </section>

            <section>
              <div className="mb-2.5 flex items-center justify-between px-1">
                <h2 className="text-[16px] font-semibold">Последние награды</h2>
                <button type="button" onClick={() => setTab("awards")} className="inline-flex items-center gap-0.5 text-[12.5px] font-medium text-silver">
                  Все <ChevronDown size={14} className="-rotate-90" />
                </button>
              </div>
              <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
                {achievements.slice(-5).reverse().map((a, i) => {
                  const Cat = AWARD_CATALOG.find((c) => c.code === a.code)?.Icon ?? Trophy;
                  return (
                    <motion.div key={a.code} initial={{ opacity: 0, scale: 0.9, y: 14 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07, type: "spring", stiffness: 260, damping: 22 }} className="glass flex w-[132px] shrink-0 flex-col items-center gap-2 p-4 text-center">
                      <span className="grid h-12 w-12 place-items-center rounded-full border border-bone/25 bg-gradient-to-b from-white/[0.16] to-transparent text-bone">
                        <Cat size={22} />
                      </span>
                      <p className="text-[13px] font-semibold leading-tight">{a.title}</p>
                      <p className="text-[10.5px] leading-snug text-faint">{a.description}</p>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          </motion.div>
        )}

        {/* ───────── ИСТОРИЯ ───────── */}
        {tab === "history" && (
          <motion.div key="hi" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <Stagger className="flex flex-col gap-3">
              {sessions.map((s) => {
                const open = openSession === s.id;
                return (
                  <Item key={s.id}>
                    <motion.section layout="position" className="glass overflow-hidden">
                      <button type="button" onClick={() => setOpenSession(open ? null : s.id)} className="flex w-full items-center gap-3 p-4 text-left">
                        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-2xl border", s.status === "done" ? "border-bone/25 bg-bone/[0.1] text-bone" : "border-white/12 bg-white/[0.04] text-silver")}>
                          {s.status === "done" ? <Check size={19} /> : <span className="num text-[13px] font-bold">{s.slot + 1}</span>}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-[15.5px] font-semibold">{s.focus.replace("Приоритет: ", "Акцент: ")}</span>
                            {s.status === "active" && <span className="shrink-0 rounded-full bg-bone px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-ink">live</span>}
                          </span>
                          <span className="num mt-0.5 block text-[12px] text-faint">
                            {relTime(s.startedAt ?? new Date().toISOString())} · {s.exercises.length} упр. · {s.doneSets}/{s.totalSets} подх. · {Math.round(s.totalVolume)} кг
                          </span>
                        </span>
                        <motion.span animate={{ rotate: open ? 180 : 0 }} className="text-faint">
                          <ChevronDown size={18} />
                        </motion.span>
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                            <div className="px-4 pb-4">
                              <div className="divider mb-1" />
                              {s.exercises.map((e) => {
                                const best = e.sets.filter((x) => x.done).sort((a, b) => b.weight - a.weight || b.reps - a.reps)[0];
                                return (
                                  <div key={e.name} className="flex items-center gap-3 border-b border-white/[0.06] py-2.5 last:border-0">
                                    <span className="min-w-0 flex-1">
                                      <span className="block truncate text-[13.5px] font-medium">{e.name}</span>
                                      <span className="text-[11.5px] text-faint">{e.part}</span>
                                    </span>
                                    <span className="num shrink-0 text-[13px] font-semibold text-silver">{best ? `${best.weight}×${best.reps}` : "—"}</span>
                                  </div>
                                );
                              })}
                              {s.status === "active" && (
                                <Link href={`/train/${s.slot}`} className="btn-bone mt-3 !py-3 text-[14px]">
                                  Продолжить тренировку
                                </Link>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.section>
                  </Item>
                );
              })}
            </Stagger>
          </motion.div>
        )}

        {/* ───────── ВЕСА ───────── */}
        {tab === "weights" && (
          <motion.div key="wt" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-4">
            <section className="glass p-5">
              <p className="label-caps mb-3">Замер массы тела</p>
              <div className="flex gap-2.5">
                <div className="flex flex-1 items-center gap-2 rounded-[16px] border border-white/10 bg-white/[0.045] px-4 focus-within:border-bone/40">
                  <Scale size={17} className="shrink-0 text-faint" />
                  <input value={kg} onChange={(e) => setKg(e.target.value)} inputMode="decimal" placeholder={`Например, ${currentWeight.toFixed(1)}`} className="num w-full bg-transparent py-3.5 text-[16px] outline-none placeholder:text-faint" />
                  <span className="text-[13px] text-faint">кг</span>
                </div>
                <button type="button" onClick={saveWeight} disabled={busy || !kg} className="btn-bone !w-auto !px-5 disabled:opacity-40">
                  {busy ? "…" : "Сохранить"}
                </button>
              </div>
              {weightSeries.length > 1 && (
                <>
                  <div className="mb-1 mt-4 flex items-center justify-between">
                    <h3 className="text-[14px] font-medium text-silver">Динамика</h3>
                    <span className={cn("num text-[13px] font-semibold", weightDelta <= 0 ? "text-bone" : "text-[#e0b98a]")}>
                      {weightDelta > 0 ? "+" : ""}
                      {weightDelta} кг
                    </span>
                  </div>
                  <AreaChart data={weightSeries} unit=" кг" height={150} />
                </>
              )}
            </section>

            <section className="glass p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="label-caps">Замеры тела</p>
                <button type="button" onClick={() => setMeasureSheet(true)} className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-[12px] font-medium text-silver active:scale-95">
                  <Plus size={14} /> Замер
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {MEASURES.map((m) => {
                  const v = latestMeasure(m.k);
                  return (
                    <div key={m.k} className="glass-flat flex flex-col items-center gap-0.5 px-2 py-3.5 text-center">
                      <Ruler size={15} className="mb-1 text-faint" />
                      <AnimatedNumber value={v ?? 0} format={(n) => (v ? n.toFixed(1) : "—")} className="text-[18px] font-semibold" />
                      <span className="text-[10.5px] text-faint">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="glass p-5">
              <p className="label-caps mb-2">Рабочие веса · личные рекорды</p>
              <div className="flex flex-col">
                {prs.slice(0, 14).map((p) => (
                  <div key={p.name} className="flex items-center gap-3 border-b border-white/[0.06] py-3 last:border-0">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-silver">
                      <Trophy size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium">{p.name}</span>
                      <span className="text-[11px] text-faint">{new Date(p.date).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}</span>
                    </span>
                    <span className="num shrink-0 text-[15px] font-semibold text-bone">
                      {p.weight} <span className="text-[12px] text-faint">кг × {p.reps}</span>
                    </span>
                  </div>
                ))}
                {prs.length === 0 && <p className="py-8 text-center text-[13.5px] text-faint">Завершите подходы — рекорды появятся здесь.</p>}
              </div>
            </section>
          </motion.div>
        )}

        {/* ───────── НАГРАДЫ ───────── */}
        {tab === "awards" && (
          <motion.div key="aw" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <motion.figure
              initial={{ opacity: 0, y: 22, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="relative mb-3 overflow-hidden rounded-[26px] border border-white/10 shadow-card"
            >
              <img src="/art/sculpt-transformation.jpg" alt="Ваятель, создающий себя заново" className="h-[320px] w-full object-cover object-[50%_28%]" draggable={false} />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-5">
                <p className="label-caps mb-1.5 !text-[10px] text-silver/80">Философия FitApp</p>
                <p className="text-[21px] font-semibold leading-[1.02] tracking-[-0.025em] text-bone">Ты — скульптор<br />собственного тела</p>
                <p className="mt-1.5 max-w-[32ch] text-[12.5px] leading-relaxed text-mist">Каждый подход, каждая тарелка и каждый сон — удар резца по камню.</p>
              </figcaption>
            </motion.figure>
            <Stagger className="grid grid-cols-2 gap-3">
              {AWARD_CATALOG.map((a) => {
                const has = unlocked.has(a.code);
                return (
                  <Item key={a.code}>
                    <motion.div
                      whileTap={{ scale: 0.97 }}
                      className={cn("relative flex h-full flex-col items-center gap-2.5 overflow-hidden rounded-[24px] border p-5 text-center", has ? "border-bone/25 bg-gradient-to-b from-white/[0.1] to-white/[0.02] shadow-card" : "border-white/[0.07] bg-white/[0.02] opacity-70")}
                    >
                      {has && <motion.span className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-bone/15 blur-2xl" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} />}
                      <span className={cn("relative grid h-14 w-14 place-items-center rounded-full border", has ? "border-bone/40 bg-bone/[0.12] text-bone shadow-glow" : "border-white/10 bg-white/[0.04] text-faint")}>
                        {has ? <a.Icon size={25} /> : <Lock size={21} />}
                      </span>
                      <p className={cn("text-[14.5px] font-semibold leading-tight", !has && "text-mist")}>{a.title}</p>
                      <p className="text-[11.5px] leading-snug text-faint">{a.description}</p>
                      {has && (
                        <span className="mt-auto inline-flex items-center gap-1 rounded-full bg-bone px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">
                          <Check size={11} strokeWidth={3} /> Открыто
                        </span>
                      )}
                    </motion.div>
                  </Item>
                );
              })}
            </Stagger>
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={measureSheet} onClose={() => setMeasureSheet(false)} title="Новый замер">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-1.5">
            {MEASURES.map((m) => (
              <button key={m.k} type="button" onClick={() => setMeasureKind(m.k)} className={cn("rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all", measureKind === m.k ? "border-bone bg-bone text-ink" : "border-white/12 bg-white/[0.04] text-silver")}>
                {m.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 rounded-[16px] border border-white/10 bg-white/[0.045] px-4 focus-within:border-bone/40">
            <Ruler size={17} className="shrink-0 text-faint" />
            <input autoFocus value={measureVal} onChange={(e) => setMeasureVal(e.target.value)} inputMode="decimal" placeholder="Значение, см" className="num w-full bg-transparent py-3.5 text-[16px] outline-none placeholder:text-faint" />
          </div>
          <button type="button" onClick={saveMeasure} disabled={busy || !measureVal} className="btn-bone disabled:opacity-40">
            {busy ? "Сохраняем…" : "Сохранить замер"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
