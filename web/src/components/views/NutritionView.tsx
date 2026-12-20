"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, Search, Trash2, UtensilsCrossed } from "lucide-react";
import { useMemo, useState } from "react";
import { addFoodAction, deleteFoodAction } from "@/app/actions";
import { AnimatedNumber, Sheet } from "@/components/primitives";
import { MacroMeter } from "@/components/charts";
import { useToast } from "@/components/providers";
import type { FoodItem, NutritionTarget } from "@/lib/domain/nutrition";
import type { FoodDTO, ProfileDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

const MEALS = ["Завтрак", "Обед", "Ужин", "Перекус"] as const;
type Meal = (typeof MEALS)[number];

export default function NutritionView({
  profile,
  target,
  initialEntries,
  catalog,
}: {
  profile: ProfileDTO;
  target: NutritionTarget;
  initialEntries: FoodDTO[];
  catalog: FoodItem[];
}) {
  const [entries, setEntries] = useState<FoodDTO[]>(initialEntries);
  const [sheet, setSheet] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState(150);
  const [meal, setMeal] = useState<Meal>("Обед");
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const totals = useMemo(
    () =>
      entries.reduce(
        (a, e) => ({ kcal: a.kcal + e.kcal, protein: a.protein + e.protein, fat: a.fat + e.fat, carbs: a.carbs + e.carbs }),
        { kcal: 0, protein: 0, fat: 0, carbs: 0 }
      ),
    [entries]
  );
  const left = target.kcal - Math.round(totals.kcal);
  const filtered = useMemo(() => catalog.filter((f) => f.name.toLowerCase().includes(q.trim().toLowerCase())), [catalog, q]);
  const preview = sel ? { kcal: Math.round((sel.kcal * grams) / 100), p: Math.round((sel.protein * grams) / 100), f: Math.round((sel.fat * grams) / 100), c: Math.round((sel.carbs * grams) / 100) } : null;

  const openSheet = () => {
    setQ("");
    setSel(filtered[0] ?? catalog[0] ?? null);
    setGrams(150);
    setSheet(true);
  };
  const add = async () => {
    if (!sel || busy) return;
    setBusy(true);
    try {
      const saved = await addFoodAction({ name: sel.name, grams, meal });
      setEntries((e) => [...e, saved]);
      setSheet(false);
      toast(`${sel.name} · ${grams} г — в дневнике`);
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: number) => {
    setEntries((e) => e.filter((x) => x.id !== id));
    try {
      await deleteFoodAction(id);
    } catch {
      /* optimistic removal stays */
    }
  };

  const grouped = MEALS.map((m) => ({ meal: m, items: entries.filter((e) => e.meal === m) })).filter((g) => g.items.length > 0);

  return (
    <div className="screen">
      <header className="mb-5">
        <motion.h1 className="display-lg" initial={{ opacity: 0, y: 22, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}>
          Питание
        </motion.h1>
        <motion.p className="mt-2 text-[15.5px] text-mist" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }}>
          Норма рассчитана по профилю · {profile.weightKg} кг
        </motion.p>
      </header>

      {/* Summary */}
      <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }} className="glass mb-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label-caps mb-1.5">Сегодня</p>
            <div className="flex items-baseline gap-2">
              <AnimatedNumber value={totals.kcal} className="text-[44px] font-semibold leading-none tracking-[-0.03em]" />
              <span className="text-[15px] text-mist">/ {target.kcal.toLocaleString("ru-RU")} ккал</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10.5px] uppercase tracking-[0.18em] text-faint">Остаток</p>
            <AnimatedNumber value={Math.abs(left)} format={(n) => `${left < 0 ? "+" : ""}${Math.round(n)}`} className={cn("mt-1 block text-[24px] font-semibold", left < 0 ? "text-[#e0b98a]" : "text-bone")} />
          </div>
        </div>
        <div className="mt-4 h-[7px] overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#83837e] via-silver to-bone"
            animate={{ width: `${Math.min(100, (totals.kcal / Math.max(1, target.kcal)) * 100)}%` }}
            transition={{ type: "spring", stiffness: 80, damping: 20 }}
            style={{ boxShadow: "0 0 14px rgba(236,236,231,0.4)" }}
          />
        </div>
        <div className="mt-5 flex gap-4">
          <MacroMeter label="Белки" value={totals.protein} target={target.protein} />
          <MacroMeter label="Жиры" value={totals.fat} target={target.fat} delay={0.08} />
          <MacroMeter label="Углеводы" value={totals.carbs} target={target.carbs} delay={0.16} />
        </div>
      </motion.section>

      <button type="button" onClick={openSheet} className="btn-bone mb-5">
        <Plus size={19} /> Добавить продукт
      </button>

      {/* Entries by meal */}
      <div className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {grouped.map((g) => (
            <motion.section
              layout
              key={g.meal}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.22 } }}
              transition={{ type: "spring", stiffness: 240, damping: 28 }}
              className="glass overflow-hidden p-4"
            >
              <header className="mb-1.5 flex items-center gap-2 px-1">
                <UtensilsCrossed size={15} className="text-silver" />
                <h3 className="text-[15px] font-semibold tracking-[-0.01em]">{g.meal}</h3>
                <span className="num ml-auto text-[12.5px] text-faint">{Math.round(g.items.reduce((s, e) => s + e.kcal, 0))} ккал</span>
              </header>
              {g.items.map((e) => (
                <motion.div layout key={e.id} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 28, transition: { duration: 0.2 } }} className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors hover:bg-white/[0.04]">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-medium">
                      {e.name} <span className="font-normal text-faint">· {e.grams} г</span>
                    </p>
                    <p className="num mt-0.5 text-[11.5px] text-faint">
                      {Math.round(e.kcal)} ккал · Б {Math.round(e.protein)} · Ж {Math.round(e.fat)} · У {Math.round(e.carbs)}
                    </p>
                  </div>
                  <button type="button" onClick={() => remove(e.id)} aria-label={`Удалить ${e.name}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-faint transition-colors hover:bg-[#e58a8a]/10 hover:text-[#e79a9a]">
                    <Trash2 size={16} />
                  </button>
                </motion.div>
              ))}
            </motion.section>
          ))}
        </AnimatePresence>
        {grouped.length === 0 && (
          <div className="glass flex flex-col items-center gap-2 p-10 text-center">
            <UtensilsCrossed size={28} className="text-faint" />
            <p className="text-[15px] text-mist">Пока нет записей за сегодня</p>
            <p className="text-[13px] text-faint">Добавьте первый приём пищи.</p>
          </div>
        )}
      </div>

      {/* Add-food sheet */}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Добавить продукт">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5 rounded-[16px] border border-white/10 bg-white/[0.045] px-4 py-3 focus-within:border-bone/40">
            <Search size={17} className="shrink-0 text-faint" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск продукта…" className="w-full bg-transparent text-[15.5px] outline-none placeholder:text-faint" />
          </div>

          <div className="no-scrollbar -mx-1 flex max-h-[212px] flex-col gap-1 overflow-y-auto px-1">
            {filtered.slice(0, 30).map((f) => {
              const active = sel?.name === f.name;
              return (
                <button key={f.name} type="button" onClick={() => setSel(f)} className={cn("flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all", active ? "border-bone/50 bg-bone/[0.1]" : "border-transparent hover:border-white/10 hover:bg-white/[0.04]")}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{f.name}</span>
                    <span className="num block text-[11.5px] text-faint">Б {f.protein} · Ж {f.fat} · У {f.carbs} · 100 г</span>
                  </span>
                  <span className="num shrink-0 text-[13px] text-silver">{f.kcal} ккал</span>
                  {active && <Check size={16} className="shrink-0 text-bone" />}
                </button>
              );
            })}
            {filtered.length === 0 && <p className="py-6 text-center text-[13.5px] text-faint">Ничего не найдено</p>}
          </div>

          <div>
            <p className="label-caps mb-2">Приём пищи</p>
            <div className="flex flex-wrap gap-1.5">
              {MEALS.map((m) => (
                <button key={m} type="button" onClick={() => setMeal(m)} className={cn("rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all", meal === m ? "border-bone bg-bone text-ink" : "border-white/12 bg-white/[0.04] text-silver")}>
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="label-caps">Граммовка</p>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Меньше" onClick={() => setGrams((g) => Math.max(10, g - 10))} className="grid h-10 w-10 place-items-center rounded-xl border border-white/12 bg-white/[0.04] text-silver active:scale-90">
                <Minus size={16} />
              </button>
              <div className="flex w-[86px] items-center justify-center gap-1 rounded-xl border border-white/12 bg-white/[0.05] py-2">
                <input value={grams} onChange={(e) => setGrams(Math.max(1, parseInt(e.target.value, 10) || 0))} inputMode="numeric" className="num w-12 bg-transparent text-center text-[16px] font-semibold outline-none" />
                <span className="text-[12px] text-faint">г</span>
              </div>
              <button type="button" aria-label="Больше" onClick={() => setGrams((g) => Math.min(2000, g + 10))} className="grid h-10 w-10 place-items-center rounded-xl border border-white/12 bg-white/[0.04] text-silver active:scale-90">
                <Plus size={16} />
              </button>
            </div>
          </div>
          <div className="flex gap-1.5">
            {[100, 150, 200, 250].map((g) => (
              <button key={g} type="button" onClick={() => setGrams(g)} className={cn("flex-1 rounded-xl border py-1.5 text-[12.5px] font-medium transition-colors", grams === g ? "border-bone/50 bg-bone/10 text-bone" : "border-white/10 bg-white/[0.03] text-mist")}>
                {g}
              </button>
            ))}
          </div>

          {preview && (
            <div className="glass-flat grid grid-cols-4 gap-1 px-3 py-3 text-center">
              {[
                ["ккал", preview.kcal],
                ["Б", preview.p],
                ["Ж", preview.f],
                ["У", preview.c],
              ].map(([k, v]) => (
                <div key={k as string}>
                  <p className="num text-[16px] font-semibold">{v}</p>
                  <p className="text-[10px] uppercase tracking-wider text-faint">{k}</p>
                </div>
              ))}
            </div>
          )}

          <button type="button" onClick={add} disabled={!sel || busy} className="btn-bone">
            {busy ? "Сохраняем…" : "Добавить в дневник"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
