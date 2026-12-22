"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Head, SectionLabel } from "@/components/head";
import { Portal } from "@/components/portal";
import { Card, Num, Pill, Press, Ring } from "@/components/ui";
import { EASE_OUT, HEAVY, SNAP, SPRING } from "@/lib/motion";
import { BACK, useBack } from "@/lib/back";
import { todayISO, useApp } from "@/lib/store";
import type { ScreenProps } from "./types";

type Food = { name: string; slot: string; kcal: number; p: number; c: number; f: number };

// Реальный стол продуктов: порция и КБЖУ на порцию.
const FOODS: Food[] = [
  { name: "Овсянка на воде, 80 г", slot: "Завтрак", kcal: 300, p: 10, c: 54, f: 5 },
  { name: "Яйцо варёное, 2 шт", slot: "Завтрак", kcal: 155, p: 13, c: 1, f: 11 },
  { name: "Творог 5%, 200 г", slot: "Перекус", kcal: 310, p: 27, c: 8, f: 18 },
  { name: "Гречка, 150 г", slot: "Обед", kcal: 345, p: 12, c: 66, f: 2 },
  { name: "Рис бурый, 150 г", slot: "Обед", kcal: 350, p: 8, c: 72, f: 3 },
  { name: "Куриная грудка, 180 г", slot: "Обед", kcal: 295, p: 56, c: 0, f: 6 },
  { name: "Говядина постная, 150 г", slot: "Обед", kcal: 275, p: 46, c: 0, f: 9 },
  { name: "Лосось, 150 г", slot: "Ужин", kcal: 310, p: 34, c: 0, f: 19 },
  { name: "Треска на пару, 200 г", slot: "Ужин", kcal: 200, p: 42, c: 0, f: 2 },
  { name: "Киноа, 120 г", slot: "Обед", kcal: 145, p: 5, c: 26, f: 2 },
  { name: "Брокколи на пару, 150 г", slot: "Ужин", kcal: 55, p: 5, c: 8, f: 1 },
  { name: "Авокадо, 100 г", slot: "Перекус", kcal: 160, p: 2, c: 9, f: 15 },
  { name: "Банан, 1 шт", slot: "Перекус", kcal: 105, p: 1, c: 27, f: 0 },
  { name: "Арахисовая паста, 30 г", slot: "Перекус", kcal: 175, p: 7, c: 6, f: 15 },
  { name: "Протеиновый коктейль, 30 г", slot: "Перекус", kcal: 120, p: 25, c: 2, f: 1 },
  { name: "Греческий йогурт 2%, 150 г", slot: "Перекус", kcal: 105, p: 14, c: 6, f: 3 },
  { name: "Орехи микс, 30 г", slot: "Перекус", kcal: 180, p: 6, c: 6, f: 16 },
  { name: "Хлеб цельнозерновой, 2 ломтика", slot: "Завтрак", kcal: 160, p: 6, c: 28, f: 2 },
  { name: "Кофе с молоком, 250 мл", slot: "Завтрак", kcal: 60, p: 3, c: 6, f: 3 },
  { name: "Картофель запечённый, 200 г", slot: "Обед", kcal: 180, p: 4, c: 40, f: 1 },
  { name: "Индейка, 150 г", slot: "Обед", kcal: 225, p: 46, c: 0, f: 3 },
  { name: "Тунец в собственном соку, 100 г", slot: "Обед", kcal: 115, p: 26, c: 0, f: 1 },
  { name: "Сыр твёрдый, 40 г", slot: "Перекус", kcal: 145, p: 10, c: 1, f: 11 },
  { name: "Овощной салат, 200 г", slot: "Ужин", kcal: 70, p: 3, c: 8, f: 3 },
  { name: "Кефир 1%, 250 мл", slot: "Ужин", kcal: 125, p: 8, c: 12, f: 5 },
  { name: "Паста цельнозерновая, 100 г", slot: "Обед", kcal: 350, p: 14, c: 66, f: 3 },
  { name: "Омлет из 3 яиц", slot: "Завтрак", kcal: 240, p: 20, c: 2, f: 17 },
  { name: "Шоколад тёмный 85%, 20 г", slot: "Перекус", kcal: 115, p: 2, c: 6, f: 9 },
];

const SLOTS = ["Завтрак", "Обед", "Перекус", "Ужин"];
const last7 = () =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().slice(0, 10);
  });

export function NutritionScreen(_: ScreenProps) {
  const { meals, profile, addMeal, removeMeal, notify } = useApp();
  const [date, setDate] = useState(todayISO());
  const [sheet, setSheet] = useState(false);
  useBack(sheet, () => setSheet(false), BACK.sheet);
  const [q, setQ] = useState("");

  const goal = profile?.kcalGoal ?? 2400;
  const day = meals.filter((m) => m.date === date);
  const kcal = day.reduce((s, m) => s + m.kcal, 0);
  const p = day.reduce((s, m) => s + m.protein, 0);
  const c = day.reduce((s, m) => s + m.carbs, 0);
  const f = day.reduce((s, m) => s + m.fat, 0);

  const found = useMemo(
    () => FOODS.filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase())),
    [q],
  );

  const add = (food: Food) => {
    void addMeal({ date, slot: food.slot, name: food.name, kcal: food.kcal, protein: food.p, carbs: food.c, fat: food.f });
    notify(`${food.name} — ${food.kcal} ккал`);
  };

  const dateLabel = (iso: string) => {
    const d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  };

  return (
    <div className="pb-4">
      <Head title="Питание" sub={`${dateLabel(date)} · цель ${goal} ккал`} />

      {/* День */}
      <div className="mt-5 grid grid-cols-7 gap-1.5 px-5">
        {last7().map((iso) => {
          const active = iso === date;
          const d = new Date(iso + "T12:00:00");
          return (
            <Press key={iso} onClick={() => setDate(iso)} className="w-full">
              <span
                className={`flex h-14 w-full flex-col items-center justify-center rounded-2xl border transition-colors ${
                  active ? "border-bone bg-bone text-ink" : "border-white/10 text-silver"
                }`}
              >
                <span className="text-[9.5px] uppercase tracking-wider opacity-70">
                  {d.toLocaleDateString("ru-RU", { weekday: "short" }).replace(".", "")}
                </span>
                <span className="text-[15px] tnum">{d.getDate()}</span>
              </span>
            </Press>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-6 px-5">
        {/* Калории */}
        <Card className="p-5">
          <div className="flex flex-col gap-5 min-[420px]:flex-row min-[420px]:items-center">
            <Ring value={kcal / goal} size={126} stroke={8} color={kcal > goal ? "#E8E6E1" : "#F4F4F2"}>
              <Num value={kcal} className="text-[26px] leading-none font-light text-bone" />
              <span className="mt-1 text-[10.5px] text-ash">ккал</span>
            </Ring>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] uppercase tracking-[0.2em] text-ash">Осталось</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <Num value={Math.max(0, goal - kcal)} className="text-[30px] leading-none font-light text-bone" />
                <span className="text-[12px] text-silver">ккал</span>
              </p>
              <div className="mt-3 space-y-2.5">
                <Bar label="Белки" v={p} max={Math.round((profile?.weightKg ?? 80) * 1.9)} />
                <Bar label="Углеводы" v={c} max={Math.round(goal / 8)} />
                <Bar label="Жиры" v={f} max={Math.round(goal / 18)} />
              </div>
            </div>
          </div>
        </Card>

        {/* Добавление */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.1 }}>
          <Card className="h-[132px]" onClick={() => setSheet(true)}>
            <img src="/images/nutrition.jpg" srcSet="/images/nutrition-mobile.jpg 1200w, /images/nutrition.jpg 2048w" sizes="(max-width: 500px) 100vw, 500px" alt="" className="absolute inset-0 h-full w-full object-cover opacity-45" />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
            <div className="relative flex h-full items-center gap-4 p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bone text-ink">
                <Plus size={18} strokeWidth={2.2} />
              </span>
              <span>
                <span className="block text-[15px] text-bone">Записать приём пищи</span>
                <span className="block text-[12.5px] text-silver">28 позиций · поиск по названию</span>
              </span>
            </div>
          </Card>
        </motion.div>

        {/* Приёмы пищи */}
        {SLOTS.map((slot, si) => {
          const items = day.filter((m) => m.slot === slot);
          const slotKcal = items.reduce((s, m) => s + m.kcal, 0);
          return (
            <motion.section
              key={slot}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING, delay: 0.14 + si * 0.05 }}
            >
              <SectionLabel right={items.length ? `${slotKcal} ккал` : undefined}>{slot}</SectionLabel>
              <div className="space-y-2">
                <AnimatePresence initial={false}>
                  {items.map((m) => (
                    <motion.div
                      key={m.id}
                      layout
                      initial={{ opacity: 0, y: -12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -30, height: 0, marginBottom: 0 }}
                      transition={SNAP}
                      className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] text-bone">{m.name}</span>
                        <span className="block text-[11.5px] text-ash tnum">
                          Б {m.protein} · У {m.carbs} · Ж {m.fat}
                        </span>
                      </span>
                      <span className="text-[15px] text-steel tnum">{m.kcal}</span>
                      <Press onClick={() => removeMeal(m.id)} className="flex h-8 w-8 items-center justify-center rounded-full border border-white/8">
                        <Trash2 size={13} className="text-ash" />
                      </Press>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {items.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-white/10 px-4 py-5 text-center text-[12.5px] text-ash">
                    Ничего не записано
                  </div>
                )}
              </div>
            </motion.section>
          );
        })}
      </div>

      {/* Лист добавления */}
      <Portal>
      <AnimatePresence>
        {sheet && (
          <motion.div
            className="fixed inset-0 z-50 flex justify-center bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSheet(false)}
          >
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              // Уход — короткой кривой, а не пружиной: у пружины длинный невидимый «хвост»,
              // и подложка ещё больше секунды перехватывала бы нажатия.
              exit={{ y: "100%", transition: { duration: 0.26, ease: [0.4, 0, 1, 1] } }}
              transition={HEAVY}
              onClick={(e) => e.stopPropagation()}
              className="no-bar mt-auto max-h-[88dvh] w-full max-w-[500px] overflow-y-auto rounded-t-[30px] border-t border-white/12 bg-[#0c0d0f] px-5 pb-8 pt-5"
            >
              <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />
              <div className="flex items-center justify-between">
                <h3 className="text-[21px] font-light text-bone">Новый продукт</h3>
                <Press onClick={() => setSheet(false)} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10">
                  <X size={15} className="text-steel" />
                </Press>
              </div>

              <div className="mt-4 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5">
                <Search size={15} className="text-ash" />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Например, лосось"
                  className="w-full bg-transparent text-[14px] text-bone outline-none placeholder:text-ash"
                />
              </div>

              <div className="mt-4 space-y-2">
                {found.map((food, i) => (
                  <motion.button
                    key={food.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 8) * 0.03, ...SNAP }}
                    onClick={() => add(food)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14.5px] text-bone">{food.name}</span>
                      <span className="block text-[11.5px] text-ash">
                        {food.slot} · Б {food.p} · У {food.c} · Ж {food.f}
                      </span>
                    </span>
                    <span className="shrink-0 text-[15px] text-steel tnum">{food.kcal}</span>
                  </motion.button>
                ))}
                {found.length === 0 && <p className="py-6 text-center text-[13px] text-ash">Ничего не найдено</p>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </Portal>
    </div>
  );
}

function Bar({ label, v, max }: { label: string; v: number; max: number }) {
  const p = Math.min(1, v / Math.max(1, max));
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[11.5px] text-silver">{label}</span>
        <span className="text-[12px] text-bone tnum">
          {v}<span className="text-ash"> / {max} г</span>
        </span>
      </div>
      <div className="mt-1 h-[5px] overflow-hidden rounded-full bg-white/8">
        <motion.div
          animate={{ width: `${p * 100}%` }}
          transition={{ duration: 0.8, ease: EASE_OUT }}
          className="h-full rounded-full bg-gradient-to-r from-white/40 to-bone"
        />
      </div>
    </div>
  );
}

export { Pill };
