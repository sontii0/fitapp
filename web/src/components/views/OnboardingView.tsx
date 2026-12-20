"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Dumbbell } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveProfileAction } from "@/app/actions";
import { EASE } from "@/components/primitives";
import { GROUPS, GOALS, type Goal } from "@/lib/domain/model";
import type { Experience, ProfileDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = ["Приветствие", "Имя", "Тело", "Цель", "Опыт", "Приоритеты"];
const EXP: Array<{ value: Experience; label: string }> = [
  { value: "beginner", label: "Новичок" },
  { value: "intermediate", label: "Средний" },
  { value: "advanced", label: "Продвинутый" },
];

export default function OnboardingView() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    nickname: "",
    age: "26",
    heightCm: "180",
    weightKg: "80",
    goal: "muscle" as Goal,
    experience: "intermediate" as Experience,
    muscles: ["Середина груди", "Широчайшие", "Квадрицепсы"] as string[],
  });

  const go = (next: number) => {
    setDir(next > step ? 1 : -1);
    setStep(next);
  };
  const toggleMuscle = (m: string) =>
    setForm((f) => ({ ...f, muscles: f.muscles.includes(m) ? f.muscles.filter((x) => x !== m) : f.muscles.length >= 3 ? f.muscles : [...f.muscles, m] }));

  const canNext = step === 1 ? form.name.trim().length > 0 : true;

  const finish = async () => {
    setSaving(true);
    const profile: Partial<ProfileDTO> = {
      name: form.name.trim() || "Атлет",
      nickname: form.nickname.trim() || "athlete",
      age: Number(form.age) || 26,
      heightCm: Number(form.heightCm) || 180,
      weightKg: Number(form.weightKg) || 80,
      goal: form.goal,
      experience: form.experience,
      muscles: form.muscles,
      days: [0, 2, 4],
      avatar: 0,
      sleepHours: 7.5,
      reduceMotion: false,
    };
    await saveProfileAction(profile);
    router.replace("/");
  };

  return (
    <div className="app-column screen--plain relative flex min-h-dvh flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[42vh] overflow-hidden" aria-hidden>
        <img src="/art/splash_sculpture.jpg" alt="" className="h-full w-full object-cover object-[50%_18%] opacity-25 mask-fade-b" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/40 via-transparent to-ink" />
      </div>

      {/* Progress */}
      <div className="relative z-10 flex items-center gap-3 pt-[calc(env(safe-area-inset-top,0px)+16px)]">
        {step > 0 && (
          <button type="button" onClick={() => go(step - 1)} aria-label="Назад" className="grid h-10 w-10 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-bone active:scale-95">
            <ArrowLeft size={18} />
          </button>
        )}
        <div className="flex flex-1 gap-1.5">
          {STEPS.map((_, i) => (
            <div key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/12">
              <motion.div className="h-full bg-bone" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.5, ease: EASE }} />
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-center py-8">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            initial={{ opacity: 0, x: 60 * dir, filter: "blur(8px)" }}
            animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, x: -50 * dir, filter: "blur(8px)" }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            {step === 0 && (
              <div className="flex flex-col items-center text-center">
                <motion.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 18 }} className="mb-6 grid h-20 w-20 place-items-center rounded-[26px] border border-white/15 bg-gradient-to-b from-white/[0.16] to-white/[0.03] shadow-glow">
                  <Dumbbell size={36} className="text-bone" />
                </motion.span>
                <h1 className="display-xl max-w-[9ch]">
                  Fit<span className="text-gradient-silver">App</span>
                </h1>
                <p className="mt-4 max-w-[32ch] text-[15.5px] leading-relaxed text-mist">
                  Премиальный дневник силы: программа Full Body, запись подходов, питание, прогресс и AI-тренер в монохромной эстетике.
                </p>
                <button type="button" onClick={() => go(1)} className="btn-bone mt-8 max-w-[300px]">
                  Создать профиль <ArrowRight size={18} />
                </button>
                <button type="button" onClick={finish} disabled={saving} className="mt-3 text-[13.5px] font-medium text-mist underline-offset-4 hover:text-bone hover:underline disabled:opacity-50">
                  Войти с демо-профилем «Тест»
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="flex flex-col gap-4">
                <StepTitle title="Как тебя зовут?" sub="Имя и никнейм будут видны только в этом приложении." />
                <input autoFocus value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Имя" className="field !rounded-[20px] !py-4 !text-[18px]" />
                <input value={form.nickname} onChange={(e) => setForm((f) => ({ ...f, nickname: e.target.value.replace(/\s/g, "") }))} placeholder="Никнейм (латиница, цифры)" className="field !rounded-[20px] !py-4 !text-[17px]" />
                <button type="button" onClick={() => canNext && go(2)} disabled={!canNext} className="btn-bone mt-2">
                  Далее <ArrowRight size={18} />
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col gap-4">
                <StepTitle title="Твои параметры" sub="Нужны для расчёта нормы калорий и нагрузки." />
                <div className="grid grid-cols-3 gap-2.5">
                  <NumField label="Возраст" value={form.age} onChange={(v) => setForm((f) => ({ ...f, age: v }))} />
                  <NumField label="Рост, см" value={form.heightCm} onChange={(v) => setForm((f) => ({ ...f, heightCm: v }))} />
                  <NumField label="Вес, кг" value={form.weightKg} onChange={(v) => setForm((f) => ({ ...f, weightKg: v }))} />
                </div>
                <button type="button" onClick={() => go(3)} className="btn-bone mt-2">
                  Далее <ArrowRight size={18} />
                </button>
              </div>
            )}

            {step === 3 && (
              <div className="flex flex-col gap-2.5">
                <StepTitle title="Какая цель?" />
                {(Object.keys(GOALS) as Goal[]).map((g) => (
                  <OptionRow key={g} active={form.goal === g} onClick={() => setForm((f) => ({ ...f, goal: g }))} label={GOALS[g]} />
                ))}
                <button type="button" onClick={() => go(4)} className="btn-bone mt-3">
                  Далее <ArrowRight size={18} />
                </button>
              </div>
            )}

            {step === 4 && (
              <div className="flex flex-col gap-2.5">
                <StepTitle title="Твой опыт" />
                {EXP.map((e) => (
                  <OptionRow key={e.value} active={form.experience === e.value} onClick={() => setForm((f) => ({ ...f, experience: e.value }))} label={e.label} />
                ))}
                <button type="button" onClick={() => go(5)} className="btn-bone mt-3">
                  Далее <ArrowRight size={18} />
                </button>
              </div>
            )}

            {step === 5 && (
              <div className="flex flex-col gap-4">
                <StepTitle title="Приоритеты" sub="До трёх частей мышц — генератор выведет их в ведущие упражнения." />
                <div className="flex max-h-[46vh] flex-col gap-3 overflow-y-auto no-scrollbar">
                  {Object.entries(GROUPS).map(([group, heads]) => (
                    <div key={group}>
                      <p className="label-caps mb-1.5 !text-[10px]">{group}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {heads.map((h) => {
                          const active = form.muscles.includes(h);
                          return (
                            <button key={h} type="button" onClick={() => toggleMuscle(h)} className={cn("rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-all active:scale-95", active ? "border-bone bg-bone text-ink" : "border-white/11 bg-white/[0.04] text-silver")}>
                              {h}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={finish} disabled={saving} className="btn-bone mt-1">
                  {saving ? "Создаём программу…" : "Начать путь"} {!saving && <Check size={18} />}
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function StepTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-2">
      <h2 className="display-lg">{title}</h2>
      {sub && <p className="mt-2 text-[14.5px] leading-relaxed text-mist">{sub}</p>}
    </div>
  );
}
function NumField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="label-caps !text-[10px]">{label}</span>
      <input type="number" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} className="field !rounded-[16px] !px-2 !py-3.5 text-center !text-[16px] num" />
    </label>
  );
}
function OptionRow({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex items-center gap-3 rounded-[18px] border px-4 py-4 text-left transition-all duration-300", active ? "border-bone/50 bg-bone/[0.1]" : "border-white/[0.08] bg-white/[0.03] active:scale-[0.99]")}>
      <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-all", active ? "border-bone bg-bone text-ink" : "border-white/25 text-transparent")}>
        <Check size={13} strokeWidth={3.2} />
      </span>
      <span className={cn("text-[15px]", active ? "font-semibold text-bone" : "text-silver")}>{label}</span>
    </button>
  );
}
