"use client";

import { motion } from "framer-motion";
import { Bell, ChevronRight, Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Head, SectionLabel } from "@/components/head";
import { Card, Num, Ouroboros, Press } from "@/components/ui";
import { SNAP, SPRING } from "@/lib/motion";
import { useApp } from "@/lib/store";
import { GOALS, MUSCLES, STATUS } from "@/lib/profile/model";
import { DAYS } from "@/lib/profile/model";
import type { ScreenProps } from "./types";

const EXP: Record<string, string> = STATUS;

export function ProfileScreen({ go, onClose }: ScreenProps & { onClose: () => void }) {
  const { profile, saveProfile, sessions } = useApp();
  const [form, setForm] = useState({
    name: "",
    nickname: "",
    age: 28,
    heightCm: 180,
    weightKg: 78,
    kcalGoal: 2400,
    goal: "balanced",
    experience: "intermediate",
    days: [0, 2, 4] as number[],
    muscles: [] as string[],
  });
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!profile) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- форма синхронизируется с профилем после загрузки
    setForm({
      name: profile.name,
      nickname: profile.nickname,
      age: profile.age,
      heightCm: profile.heightCm,
      weightKg: profile.weightKg,
      kcalGoal: profile.kcalGoal,
      goal: profile.goal,
      experience: profile.experience,
      days: profile.days,
      muscles: profile.muscles,
    });
  }, [profile]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setDirty(true);
  };

  const toggleDay = (d: number) => {
    const has = form.days.includes(d);
    if (!has && form.days.length >= 3) return;
    set("days", has ? form.days.filter((x) => x !== d) : [...form.days, d].sort());
  };

  const toggleMuscle = (m: string) => {
    const has = form.muscles.includes(m);
    if (!has && form.muscles.length >= 3) return;
    set("muscles", has ? form.muscles.filter((x) => x !== m) : [...form.muscles, m]);
  };

  const save = async () => {
    await saveProfile(form);
    setDirty(false);
  };

  return (
    <div className="pb-6">
      <Head title="Профиль" sub="Личные данные и настройки программы" onBack={onClose} />

      <div className="mt-6 flex flex-col gap-6 px-5">
        {/* Аватар */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING}
          className="flex items-center gap-4"
        >
          <span className="relative flex h-[68px] w-[68px] items-center justify-center rounded-full border border-white/12 bg-gradient-to-br from-white/16 to-white/[0.03] text-[24px] font-light text-bone">
            {(form.name || "А").slice(0, 1)}
            <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink">
              <Ouroboros size={13} color="#F4F4F2" />
            </span>
          </span>
          <div className="min-w-0">
            <p className="truncate text-[21px] font-light text-bone">{form.name || "Без имени"}</p>
            <p className="text-[12.5px] text-ash">@{form.nickname || "athlete"} · {sessions.length} тренировок</p>
          </div>
        </motion.div>

        {/* Данные */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.06 }}>
          <SectionLabel>Личные данные</SectionLabel>
          <Card className="p-5">
            <label className="block">
              <span className="text-[11px] uppercase tracking-[0.16em] text-ash">Имя</span>
              <input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3 text-[15px] text-bone outline-none focus:border-white/25"
              />
            </label>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <NumField label="Возраст" value={form.age} step={1} onChange={(v) => set("age", v)} min={14} max={90} />
              <NumField label="Рост, см" value={form.heightCm} step={1} onChange={(v) => set("heightCm", v)} min={130} max={230} />
              <NumField label="Вес, кг" value={form.weightKg} step={0.5} onChange={(v) => set("weightKg", v)} min={35} max={250} />
              <NumField label="Ккал/день" value={form.kcalGoal} step={50} onChange={(v) => set("kcalGoal", v)} min={1200} max={6000} />
            </div>
          </Card>
        </motion.section>

        {/* Цель и опыт */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.12 }}>
          <SectionLabel>Цель</SectionLabel>
          <div className="mb-5 flex flex-wrap gap-2">
            {Object.entries(GOALS).map(([k, v]) => (
              <Press key={k} onClick={() => set("goal", k)}>
                <span
                  className={`inline-flex items-center rounded-full border px-3.5 py-2 text-[13px] transition-colors ${
                    form.goal === k ? "border-bone bg-bone font-medium text-ink" : "border-white/10 text-silver"
                  }`}
                >
                  {v}
                </span>
              </Press>
            ))}
          </div>

          <SectionLabel>Опыт</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {Object.entries(EXP).map(([k, v]) => (
              <Press key={k} onClick={() => set("experience", k)}>
                <span
                  className={`inline-flex items-center rounded-full border px-3.5 py-2 text-[13px] transition-colors ${
                    form.experience === k ? "border-bone bg-bone font-medium text-ink" : "border-white/10 text-silver"
                  }`}
                >
                  {v}
                </span>
              </Press>
            ))}
          </div>
        </motion.section>

        {/* Дни */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.18 }}>
          <SectionLabel right={`${form.days.length} из 3`}>Тренировочные дни</SectionLabel>
          <div className="grid grid-cols-7 gap-1.5">
            {DAYS.map((d, i) => {
              const on = form.days.includes(i);
              return (
                <Press key={d} onClick={() => toggleDay(i)}>
                  <motion.span
                    animate={{ backgroundColor: on ? "#F4F4F2" : "rgba(255,255,255,0.04)", color: on ? "#070707" : "#8E8F93" }}
                    transition={SNAP}
                    className="flex h-11 items-center justify-center rounded-xl border border-white/8 text-[13px]"
                  >
                    {d}
                  </motion.span>
                </Press>
              );
            })}
          </div>
        </motion.section>

        {/* Приоритеты */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.24 }}>
          <SectionLabel right={`${form.muscles.length} из 3`}>Приоритеты мышц</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {MUSCLES.map((m) => {
              const on = form.muscles.includes(m);
              return (
                <Press key={m} onClick={() => toggleMuscle(m)}>
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1.5 text-[12.5px] transition-colors ${
                      on ? "border-bone bg-bone font-medium text-ink" : "border-white/10 text-silver"
                    }`}
                  >
                    {m}
                  </span>
                </Press>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11.5px] leading-relaxed text-ash">
            Генератор Full Body распределит приоритеты по трём дням: ведущая позиция, второе касание и учёт пары на ноги.
          </p>
        </motion.section>

        {/* Сохранение */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.3 }}>
          <Press onClick={save} className="w-full rounded-full bg-bone py-4 text-[15px] font-medium text-ink">
            {dirty ? "Сохранить изменения" : "Данные актуальны"}
          </Press>
        </motion.div>

        {/* Настройки */}
        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.34 }}>
          <SectionLabel>Настройки</SectionLabel>
          <Card>
            <button
              onClick={() => go("notifications")}
              className="flex w-full items-center gap-3 px-5 py-4 text-left"
            >
              <Bell size={15} className="text-steel" />
              <span className="flex-1 text-[14.5px] text-bone">Уведомления</span>
              <span className="text-[12px] text-ash">категории и напоминания</span>
              <ChevronRight size={15} className="text-ash" />
            </button>
            <div className="mx-5 h-px bg-white/8" />
            <div className="flex items-center gap-3 px-5 py-4">
              <span className="text-[14.5px] text-bone">Данные</span>
              <span className="ml-auto text-[12px] text-ash">хранилище устройства · RLS-готово</span>
            </div>
            <div className="mx-5 h-px bg-white/8" />
            <a
              href="https://github.com/sontii0/fitapp/releases/download/universal-23/FitApp-universal.apk"
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.03]"
            >
              <span className="text-[14.5px] text-bone">Универсальный APK (Android)</span>
              <span className="ml-auto text-[12px] text-silver">50.4 МБ · arm64 + armv7</span>
              <ChevronRight size={15} className="text-ash" />
            </a>
          </Card>
          <p className="mt-4 px-1 text-[11.5px] leading-relaxed text-ash">
            Программа пересобирается автоматически после изменения приоритетов и опыта. История тренировок и прогресс
            при этом сохраняются.
          </p>
        </motion.section>

        <div className="flex items-center justify-center gap-3 pt-2 opacity-60">
          <Ouroboros size={15} />
          <span className="text-[11px] uppercase tracking-[0.24em] text-ash">FitApp · сила в повторении</span>
        </div>
      </div>
    </div>
  );
}

function NumField({
  label,
  value,
  step,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  step: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
      <span className="text-[10.5px] uppercase tracking-[0.14em] text-ash">{label}</span>
      <div className="mt-1.5 flex items-center justify-between">
        <Press onClick={() => onChange(clamp(value - step))} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06]">
          <Minus size={13} className="text-steel" />
        </Press>
        <Num value={value} decimals={step % 1 ? 1 : 0} className="text-[19px] font-light text-bone" />
        <Press onClick={() => onChange(clamp(value + step))} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.06]">
          <Plus size={13} className="text-steel" />
        </Press>
      </div>
    </div>
  );
}
