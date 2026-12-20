"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Dumbbell, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Head, SectionLabel } from "@/components/head";
import { Card, Num, Pill, Press, T } from "@/components/ui";
import { CATALOG, type Plan } from "@/lib/data/exercises";
import { CATALOG_GROUPS, DAYS } from "@/lib/profile/model";
import { EASE_OUT, HEAVY, SNAP, SPRING } from "@/lib/motion";
import { useApp } from "@/lib/store";
import type { PlanDayLite, ScreenProps } from "./types";

export type { PlanDayLite };

export function WorkoutsScreen({ startSession, plan }: ScreenProps & { plan: Plan | null }) {
  const { sessions } = useApp();
  const [tab, setTab] = useState<"plan" | "catalog">("plan");
  const [open, setOpen] = useState<number | null>(0);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  const list = useMemo(
    () =>
      CATALOG.filter(
        (e) =>
          (!group || CATALOG_GROUPS[group].includes(e.part)) &&
          e.name.toLowerCase().includes(q.trim().toLowerCase()),
      ),
    [q, group],
  );

  const historyOf = (name: string) =>
    sessions
      .filter((s) => s.exercises.some((e) => e.name === name))
      .slice(0, 4)
      .map((s) => {
        const e = s.exercises.find((x) => x.name === name)!;
        const best = e.sets.reduce((a, b) => (b.weight > a.weight ? b : a), e.sets[0]);
        return { date: s.date, weight: best.weight, reps: best.reps };
      });

  const detailEx = detail ? CATALOG.find((e) => e.name === detail) : null;

  return (
    <div className="relative">
      <Head
        title="Тренировки"
        sub="Full Body · 3 тренировки в неделю"
        right={
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
            <Dumbbell size={17} strokeWidth={1.6} className="text-steel" />
          </span>
        }
      />

      <div className="mt-5 flex gap-2 px-5">
        <Pill active={tab === "plan"} onClick={() => setTab("plan")} layoutId="wt">
          Моя программа
        </Pill>
        <Pill active={tab === "catalog"} onClick={() => setTab("catalog")} layoutId="wt">
          Каталог упражнений
        </Pill>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={SPRING}
          className="mt-5 flex flex-col gap-4 px-5"
        >
          {tab === "plan" ? (
            <>
              <Card className="h-[112px]">
                <img
                  src="images/lion.jpg"
                  alt=""
                  className="absolute inset-y-0 right-0 h-full w-3/5 object-cover object-[50%_26%] opacity-45"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#070707] via-[#070707]/85 to-transparent" />
                <div className="relative flex h-full flex-col justify-between p-4">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-ash">система full body</span>
                  <p className="max-w-[220px] text-[13.5px] leading-snug text-steel">
                    Все 15 частей мышц каждую неделю · приоритеты без перегруза
                  </p>
                </div>
              </Card>
              {!plan && <Card className="p-5 text-[14px] text-silver">Программа собирается…</Card>}
              {plan?.days.map((d, i) => (
                <motion.div
                  key={`${d.day}-${i}`}
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING, delay: i * 0.08 }}
                >
                  <Card>
                    <button
                      onClick={() => setOpen(open === i ? null : i)}
                      className="flex w-full items-start gap-4 p-5 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="text-[11px] uppercase tracking-[0.2em] text-ash">{DAYS[d.day]}</span>
                        <h3 className="mt-1 text-[21px] leading-tight font-light text-bone">{d.focus}</h3>
                        <p className="mt-1.5 text-[12.5px] text-silver">
                          {d.exercises.length} упражнений · ~{d.minutes} мин · подходы 6–10
                        </p>
                      </div>
                      <motion.span
                        animate={{ rotate: open === i ? 45 : 0, backgroundColor: open === i ? "#F4F4F2" : "rgba(255,255,255,0.05)" }}
                        transition={SNAP}
                        className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10"
                      >
                        <span className={`text-[17px] leading-none ${open === i ? "text-ink" : "text-steel"}`}>+</span>
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {open === i && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ ...SPRING, stiffness: 200 }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-white/[0.08] px-5 pb-5 pt-1">
                            {d.exercises.map((e, k) => (
                              <motion.button
                                key={e.name + k}
                                onClick={() => setDetail(e.name)}
                                initial={{ opacity: 0, x: -8 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.04 * k, ...SNAP }}
                                className="flex w-full items-center gap-3 border-b border-white/[0.06] py-3 text-left last:border-0"
                              >
                                <span className="w-5 shrink-0 text-[11px] text-ash tnum">{k + 1}</span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[14.5px] text-bone">{e.name}</span>
                                  <span className="block truncate text-[11.5px] text-ash">
                                    {e.part} · {e.eq} · отдых {Math.floor(e.rest / 60)}:{String(e.rest % 60).padStart(2, "0")}
                                  </span>
                                </span>
                                <span className="shrink-0 text-[15px] text-steel tnum">
                                  {e.sets} × {e.reps}
                                </span>
                              </motion.button>
                            ))}
                            <div className="mt-4 flex items-center gap-3">
                              <Press
                                onClick={() => startSession(d as PlanDayLite)}
                                className="flex-1 rounded-full bg-bone px-4 py-3 text-[14px] font-medium text-ink"
                              >
                                Начать тренировку
                              </Press>
                            </div>
                            {d.exercises[0]?.indirect.length ? (
                              <p className="mt-3 text-[11.5px] leading-relaxed text-ash">
                                Косвенная нагрузка учитывается генератором: {d.exercises[0].indirect.join(", ").toLowerCase()}.
                              </p>
                            ) : null}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                </motion.div>
              ))}
              <p className="px-1 pb-2 text-[11.5px] leading-relaxed text-ash">
                Прогрессия: 6–10 повторений с чистой техникой, затем вес +2,5 кг и цикл заново. Отказ в каждом подходе не
                нужен. Это общая рекомендация, а не медицинское назначение.
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5">
                <Search size={15} className="text-ash" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Поиск упражнения"
                  className="w-full bg-transparent text-[14px] text-bone outline-none placeholder:text-ash"
                />
                {q && (
                  <button onClick={() => setQ("")} className="text-ash">
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
                <Pill active={!group} onClick={() => setGroup(null)} layoutId="grp">
                  Все
                </Pill>
                {Object.keys(CATALOG_GROUPS).map((g) => (
                  <Pill key={g} active={group === g} onClick={() => setGroup(group === g ? null : g)} layoutId="grp">
                    {g}
                  </Pill>
                ))}
              </div>

              <p className="text-[11.5px] text-ash">Найдено: {list.length}</p>

              <div className="flex flex-col gap-2">
                {list.slice(0, 60).map((e, i) => (
                  <motion.button
                    key={e.name}
                    layoutId={`ex-${e.name}`}
                    onClick={() => setDetail(e.name)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 10) * 0.03, ...SNAP }}
                    className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] text-bone">{e.name}</span>
                      <span className="block truncate text-[11.5px] text-ash">
                        {e.part} · {e.eq}
                      </span>
                    </span>
                    {e.main && (
                      <span className="shrink-0 rounded-full border border-white/12 px-2 py-0.5 text-[10px] text-steel">
                        базовое
                      </span>
                    )}
                  </motion.button>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* ——— Подробности упражнения: карточка перетекает в экран ——— */}
      <AnimatePresence>
        {detailEx && (
          <motion.div
            className="fixed inset-0 z-50 flex justify-center bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setDetail(null)}
          >
            <motion.div
              layoutId={`ex-${detailEx.name}`}
              transition={HEAVY}
              onClick={(e) => e.stopPropagation()}
              className="no-bar mt-auto max-h-[86dvh] w-full max-w-[500px] overflow-y-auto rounded-t-[30px] border-t border-white/12 bg-[#0c0d0f] px-5 pb-8 pt-5"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.1 }}>
                <span className="text-[11px] uppercase tracking-[0.2em] text-ash">{detailEx.part}</span>
                <h2 className="mt-1.5 text-[27px] leading-tight font-light text-bone">{detailEx.name}</h2>
                <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
                  {[detailEx.eq, detailEx.level === 1 ? "базовое" : detailEx.level === 2 ? "средний уровень" : "продвинутый"].map((t) => (
                    <span key={t} className="inline-flex items-center rounded-full border border-white/10 px-3 py-1.5 text-silver">
                      {t}
                    </span>
                  ))}
                </div>

                {detailEx.ind.length > 0 && (
                  <p className="mt-4 text-[13.5px] leading-relaxed text-silver">
                    Косвенно задействованы: <span className="text-bone">{detailEx.ind.join(", ").toLowerCase()}</span>.
                  </p>
                )}

                <SectionLabel>История весов</SectionLabel>
                <div className="space-y-2">
                  {historyOf(detailEx.name).length === 0 && (
                    <p className="text-[13px] text-ash">Ещё не записано — появится после первой тренировки.</p>
                  )}
                  {historyOf(detailEx.name).map((h) => (
                    <div
                      key={h.date}
                      className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-3"
                    >
                      <span className="text-[12.5px] text-silver">{h.date}</span>
                      <span className="text-[14px] text-bone tnum">
                        {h.weight} кг × {h.reps}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-5 text-[11.5px] leading-relaxed text-ash">
                  Рабочий диапазон 6–10 повторений. Прогрессия — после чистого выполнения верха диапазона.
                </p>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export { EASE_OUT, Num };
