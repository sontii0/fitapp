"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Clock, Dumbbell, Search, SearchX, Timer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CATALOG, fmtRest, type Ex } from "@/lib/domain/exercises";
import { CATALOG_GROUPS, DAYS } from "@/lib/domain/model";
import type { PlanDay } from "@/lib/domain/exercises";
import type { ProfileDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { EASE, Item, Pressable, Segmented, Sheet, Stagger } from "@/components/primitives";

type Tab = "plan" | "catalog";
type Detail = {
  name: string;
  part: string;
  eq?: string;
  level?: 1 | 2 | 3;
  main?: boolean;
  indirect?: string[];
  sets?: number;
  reps?: string;
  rest?: number;
};

export default function WorkoutsView({ profile: _profile, plan }: { profile: ProfileDTO; plan: { days: PlanDay[]; notes: string[] } }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("plan");
  const [open, setOpen] = useState<number | null>(0);
  const [q, setQ] = useState("");
  const [mus, setMus] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);

  const list = useMemo(
    () =>
      CATALOG.filter(
        (e) =>
          (!mus || (CATALOG_GROUPS[mus] ?? []).includes(e.part)) &&
          e.name.toLowerCase().includes(q.trim().toLowerCase())
      ),
    [q, mus]
  );

  return (
    <div className="screen">
      <header className="mb-5">
        <motion.h1
          className="display-lg"
          initial={{ opacity: 0, y: 22, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.75, ease: EASE }}
        >
          Тренировки
        </motion.h1>
        <motion.p
          className="mt-2 text-[15.5px] text-mist"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
        >
          Full Body · 3 тренировки в неделю
        </motion.p>
      </header>

      <Segmented
        className="mb-5"
        value={tab}
        onChange={setTab}
        options={[
          { value: "plan", label: "Моя программа", icon: <Dumbbell size={15} /> },
          { value: "catalog", label: "Каталог", icon: <Search size={15} /> },
        ]}
      />

      <AnimatePresence mode="wait">
        {tab === "plan" ? (
          <motion.div key="plan" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }} className="flex flex-col gap-3.5">
            {/* Week rhythm strip */}
            <div className="glass flex items-center justify-between px-5 py-3.5">
              {plan.days.map((d, i) => (
                <div key={d.day} className="flex items-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className={cn("grid h-9 w-9 place-items-center rounded-full border text-[12px] font-semibold", i === 0 ? "border-bone bg-bone text-ink" : "border-white/15 bg-white/[0.04] text-silver")}>
                      {DAYS[d.day]}
                    </span>
                    <span className="text-[10px] text-faint">{d.exercises.length} упр.</span>
                  </div>
                  {i < plan.days.length - 1 && <span className="mx-2 mb-4 h-px w-7 bg-gradient-to-r from-white/25 to-white/5 sm:w-10" />}
                </div>
              ))}
            </div>

            <Stagger className="flex flex-col gap-3.5">
              {plan.days.map((d, i) => {
                const isOpen = open === i;
                return (
                  <Item key={`${d.day}-${i}`}>
                    <motion.section layout="position" className="glass overflow-hidden rounded-[26px]">
                      <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="flex w-full items-center gap-3 p-5 text-left">
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-silver">{DAYS[d.day]}</p>
                          <h2 className="mt-1 truncate text-[23px] font-semibold tracking-[-0.02em]">{d.focus.replace("Приоритет: ", "Акцент: ")}</h2>
                          <p className="mt-1 text-[13.5px] text-mist">
                            {d.exercises.length} упр. · ~{d.minutes} мин
                          </p>
                        </div>
                        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} transition={{ type: "spring", stiffness: 320, damping: 24 }} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-silver">
                          <ChevronDown size={19} />
                        </motion.span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            key="body"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.5, ease: EASE }}
                            className="overflow-hidden"
                          >
                            <div className="px-5 pb-5">
                              <div className="divider mb-1" />
                              {d.exercises.map((e, k) => (
                                <motion.button
                                  key={e.name}
                                  type="button"
                                  onClick={() => setDetail(e)}
                                  initial={{ opacity: 0, x: -14 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: 0.08 + k * 0.05, duration: 0.5, ease: EASE }}
                                  className="group flex w-full items-center gap-3 border-b border-white/[0.07] py-3.5 text-left last:border-0"
                                >
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-[15.5px] font-medium leading-snug text-bone transition-colors group-hover:text-white">{e.name}</span>
                                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-faint">
                                      <span>{e.part}</span>
                                      <span className="inline-flex items-center gap-1">
                                        <Timer size={12} /> {fmtRest(e.rest)}
                                      </span>
                                      {e.indirect.length > 0 && <span className="hidden truncate sm:inline">· косвенно: {e.indirect.join(", ").toLowerCase()}</span>}
                                    </span>
                                  </span>
                                  <span className="shrink-0 text-[17px] font-semibold tracking-[-0.01em] text-silver">
                                    {e.sets} × {e.reps}
                                  </span>
                                </motion.button>
                              ))}
                              <Pressable onClick={() => router.push(`/train/${i}`)} className="btn-bone mt-4">
                                Начать тренировку <span className="text-[13px] opacity-70">· {DAYS[d.day]}</span>
                              </Pressable>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.section>
                  </Item>
                );
              })}
            </Stagger>

            {plan.notes.length > 0 && (
              <div className="rounded-2xl border border-[#c9a86a]/25 bg-[#c9a86a]/[0.07] p-4 text-[12.5px] leading-relaxed text-[#e3cfa5]">
                {plan.notes.map((n) => (
                  <p key={n}>{n}</p>
                ))}
              </div>
            )}

            <p className="px-1 pb-2 pt-1 text-[12.5px] leading-relaxed text-faint">
              Прогрессия: начните с 6–9 повторений и доводите все рабочие подходы до 10 с чистой техникой, затем повышайте вес на 2.5–5 кг и начинайте цикл заново. Отказ в каждом подходе не нужен. Это общая рекомендация, а не медицинское назначение.
            </p>
          </motion.div>
        ) : (
          <motion.div key="catalog" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }} className="flex flex-col gap-3.5">
            <div className="flex items-center gap-2.5 rounded-[18px] border border-white/10 bg-white/[0.045] px-4 py-3.5 focus-within:border-bone/40 focus-within:shadow-[0_0_0_4px_rgba(255,255,255,0.05)]">
              <Search size={18} className="shrink-0 text-faint" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск упражнения" className="w-full bg-transparent text-[16px] text-bone outline-none placeholder:text-faint" />
            </div>

            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              <FilterPill active={mus === null} onClick={() => setMus(null)}>
                Все мышцы
              </FilterPill>
              {Object.keys(CATALOG_GROUPS).map((m) => (
                <FilterPill key={m} active={mus === m} onClick={() => setMus(mus === m ? null : m)}>
                  {m}
                </FilterPill>
              ))}
            </div>

            <p className="px-1 text-[12.5px] uppercase tracking-[0.16em] text-faint">Найдено: {list.length}</p>

            {list.length === 0 ? (
              <div className="glass flex flex-col items-center gap-3 p-10 text-center">
                <SearchX size={30} className="text-faint" />
                <p className="text-[15px] text-mist">Ничего не найдено</p>
                <button type="button" className="btn-ghost mt-1" onClick={() => { setQ(""); setMus(null); }}>
                  Сбросить фильтры
                </button>
              </div>
            ) : (
              <Stagger className="flex flex-col gap-2.5">
                {list.map((e: Ex) => (
                  <Item key={e.name}>
                    <button type="button" onClick={() => setDetail(e)} className="glass flex w-full items-center gap-3 p-4 text-left transition-transform duration-200 active:scale-[0.985]">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium leading-snug">{e.name}</span>
                        <span className="mt-1 block text-[12px] text-faint">
                          {e.part} · {e.eq}
                        </span>
                      </span>
                      {e.main && (
                        <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-silver">
                          базовое
                        </span>
                      )}
                    </button>
                  </Item>
                ))}
              </Stagger>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={detail !== null} onClose={() => setDetail(null)} title={detail?.name}>
        {detail && <ExerciseDetail d={detail} onStart={() => { setDetail(null); setTab("plan"); }} />}
      </Sheet>
    </div>
  );
}

function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative shrink-0 rounded-full border px-4 py-2 text-[13.5px] font-medium transition-colors duration-300",
        active ? "border-bone bg-bone text-ink" : "border-white/11 bg-white/[0.04] text-silver hover:border-white/25"
      )}
    >
      {children}
    </button>
  );
}

function ExerciseDetail({ d, onStart }: { d: Detail; onStart: () => void }) {
  const cues = d.main
    ? "Базовое движение: сохраняйте нейтральное положение запястий и лопаток, контролируйте опускание 2–3 секунды, дышите: усилие на выдохе."
    : "Изолирующее движение: работайте в полном амплитудном диапазоне без раскачки, фокус — на сокращении целевой мышцы и контроле негативной фазы.";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <span className="chip chip--active">{d.part}</span>
        {d.eq && <span className="chip">{d.eq}</span>}
        {d.level && <span className="chip">Уровень {d.level}/3</span>}
        {d.main && <span className="chip">Базовое</span>}
      </div>

      {d.sets ? (
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { k: "Подходы", v: String(d.sets) },
            { k: "Повторы", v: d.reps ?? "6–10" },
            { k: "Отдых", v: d.rest ? fmtRest(d.rest) : "2:00" },
          ].map((x) => (
            <div key={x.k} className="glass-flat flex flex-col items-center gap-1 px-2 py-3.5 text-center">
              <span className="num text-[20px] font-semibold">{x.v}</span>
              <span className="text-[10.5px] uppercase tracking-[0.14em] text-faint">{x.k}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="glass-flat flex items-center gap-2.5 px-4 py-3.5">
            <Clock size={17} className="text-mist" />
            <div>
              <p className="text-[14px] font-medium">{d.eq ?? "Зал"}</p>
              <p className="text-[11px] text-faint">Оборудование</p>
            </div>
          </div>
          <div className="glass-flat flex items-center gap-2.5 px-4 py-3.5">
            <Dumbbell size={17} className="text-mist" />
            <div>
              <p className="text-[14px] font-medium">{d.main ? "Компаунд" : "Изоляция"}</p>
              <p className="text-[11px] text-faint">Тип нагрузки</p>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
        <p className="label-caps mb-2">Техника</p>
        <p className="text-[13.5px] leading-relaxed text-silver">{cues}</p>
      </div>

      {d.indirect && d.indirect.length > 0 && (
        <div>
          <p className="label-caps mb-2">Косвенная нагрузка</p>
          <div className="flex flex-wrap gap-1.5">
            {d.indirect.map((m) => (
              <span key={m} className="chip">
                {m}
              </span>
            ))}
          </div>
        </div>
      )}

      <button type="button" onClick={onStart} className="btn-bone">
        К программе
      </button>
    </div>
  );
}
