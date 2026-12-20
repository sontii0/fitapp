"use client";

import { motion } from "framer-motion";
import { Bell, ChevronRight, Github, Loader2, RotateCcw, Sparkles, UserRound, Waves } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { resetDemoAction, saveProfileAction } from "@/app/actions";
import { Reveal, Toggle } from "@/components/primitives";
import { useToast } from "@/components/providers";
import { GROUPS, GOALS, type Goal } from "@/lib/domain/model";
import type { Experience, ProfileDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

const EXP: Array<{ value: Experience; label: string; hint: string }> = [
  { value: "beginner", label: "Новичок", hint: "Меньше года" },
  { value: "intermediate", label: "Средний", hint: "1–3 года" },
  { value: "advanced", label: "Продвинутый", hint: "3+ года" },
];

export default function ProfileView({ profile }: { profile: ProfileDTO }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState<ProfileDTO>(profile);
  const [muscles, setMuscles] = useState<string[]>(profile.muscles);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const set = <K extends keyof ProfileDTO>(key: K, value: ProfileDTO[K]) => setForm((f) => ({ ...f, [key]: value }));

  const toggleMuscle = (m: string) =>
    setMuscles((list) => {
      if (list.includes(m)) return list.filter((x) => x !== m);
      if (list.length >= 3) {
        toast("Можно выбрать до трёх приоритетов");
        return list;
      }
      return [...list, m];
    });

  const save = async () => {
    setSaving(true);
    try {
      await saveProfileAction({
        name: form.name.trim() || profile.name,
        nickname: form.nickname.trim() || profile.nickname,
        age: Number(form.age) || profile.age,
        heightCm: Number(form.heightCm) || profile.heightCm,
        weightKg: Number(form.weightKg) || profile.weightKg,
        goal: form.goal,
        experience: form.experience,
        sleepHours: Number(form.sleepHours) || profile.sleepHours,
        reduceMotion: form.reduceMotion,
        muscles,
      });
      toast("Профиль сохранён");
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3200);
      return;
    }
    await resetDemoAction();
    setConfirmReset(false);
    toast("Демо-данные пересозданы");
    router.refresh();
  };

  return (
    <div className="screen">
      <div className="mb-5 flex items-center gap-3">
        <Link href="/" aria-label="Назад на главную" className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-bone active:scale-95">
          <ChevronRight size={20} className="rotate-180" />
        </Link>
        <h1 className="display-lg !text-[32px]">Профиль</h1>
      </div>

      {/* Identity */}
      <Reveal y={18}>
        <section className="glass mb-4 flex items-center gap-4 p-5">
          <motion.span initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20 }} className="h-[76px] w-[76px] shrink-0 overflow-hidden rounded-[26px] border border-white/12 shadow-card">
            <img src="/art/avatar.png" alt="Аватар" className="h-full w-full object-cover" />
          </motion.span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[23px] font-semibold leading-tight tracking-[-0.02em]">{form.name}</p>
            <p className="truncate text-[14px] text-mist">@{form.nickname}</p>
            <span className="chip mt-2 !py-1 text-[11px]">
              <Sparkles size={12.5} /> {EXP.find((e) => e.value === form.experience)?.label}
            </span>
          </div>
        </section>
      </Reveal>

      {/* Personal data */}
      <Reveal y={16} delay={0.05}>
        <Section title="Личные данные" icon={<UserRound size={15} />}>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Имя" value={form.name} onChange={(v) => set("name", v)} placeholder="Тест" />
            <Field label="Никнейм" value={form.nickname} onChange={(v) => set("nickname", v)} placeholder="test" />
            <Field label="Возраст" type="number" value={String(form.age)} onChange={(v) => set("age", Number(v))} />
            <Field label="Рост, см" type="number" value={String(form.heightCm)} onChange={(v) => set("heightCm", Number(v))} />
            <Field label="Вес, кг" type="number" value={String(form.weightKg)} onChange={(v) => set("weightKg", Number(v))} />
            <div className="flex flex-col gap-1.5">
              <span className="label-caps !text-[10px]">Сон, ч</span>
              <div className="flex items-center justify-between rounded-[16px] border border-white/10 bg-white/[0.045] px-3.5 py-2.5">
                <button type="button" aria-label="Меньше сна" onClick={() => set("sleepHours", Math.max(5, Math.round((form.sleepHours - 0.5) * 2) / 2))} className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-silver active:scale-90">−</button>
                <span className="num text-[16px] font-semibold">{form.sleepHours.toFixed(1)}</span>
                <button type="button" aria-label="Больше сна" onClick={() => set("sleepHours", Math.min(10, Math.round((form.sleepHours + 0.5) * 2) / 2))} className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-silver active:scale-90">+</button>
              </div>
            </div>
          </div>
        </Section>
      </Reveal>

      {/* Goal */}
      <Reveal y={16} delay={0.08}>
        <Section title="Цель" icon={<Waves size={15} />}>
          <div className="flex flex-col gap-2">
            {(Object.keys(GOALS) as Goal[]).map((g) => {
              const active = form.goal === g;
              return (
                <button key={g} type="button" onClick={() => set("goal", g)} className={cn("flex items-center gap-3 rounded-[18px] border px-4 py-3.5 text-left transition-all duration-300", active ? "border-bone/50 bg-bone/[0.1]" : "border-white/[0.08] bg-white/[0.03] hover:border-white/20")}>
                  <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-all", active ? "border-bone bg-bone text-ink" : "border-white/25 text-transparent")}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                  </span>
                  <span className={cn("text-[14.5px]", active ? "font-semibold text-bone" : "text-silver")}>{GOALS[g]}</span>
                </button>
              );
            })}
          </div>
        </Section>
      </Reveal>

      {/* Experience */}
      <Reveal y={16} delay={0.1}>
        <Section title="Опыт">
          <div className="grid grid-cols-3 gap-2">
            {EXP.map((e) => {
              const active = form.experience === e.value;
              return (
                <button key={e.value} type="button" onClick={() => set("experience", e.value)} className={cn("flex flex-col items-center gap-0.5 rounded-[18px] border px-2 py-3.5 text-center transition-all", active ? "border-bone/50 bg-bone/[0.1]" : "border-white/[0.08] bg-white/[0.03] hover:border-white/20")}>
                  <span className={cn("text-[13.5px] font-semibold", active ? "text-bone" : "text-silver")}>{e.label}</span>
                  <span className="text-[10.5px] text-faint">{e.hint}</span>
                </button>
              );
            })}
          </div>
        </Section>
      </Reveal>

      {/* Priorities */}
      <Reveal y={16} delay={0.12}>
        <Section title="Приоритетные мышцы" hint="До трёх частей — генератор выведет их в ведущие упражнения">
          <div className="flex flex-col gap-3">
            {Object.entries(GROUPS).map(([group, heads]) => (
              <div key={group}>
                <p className="label-caps mb-1.5 !text-[10px]">{group}</p>
                <div className="flex flex-wrap gap-1.5">
                  {heads.map((h) => {
                    const active = muscles.includes(h);
                    return (
                      <button key={h} type="button" onClick={() => toggleMuscle(h)} className={cn("rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-all active:scale-95", active ? "border-bone bg-bone text-ink shadow-glow" : "border-white/11 bg-white/[0.04] text-silver hover:border-white/25")}>
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Section>
      </Reveal>

      {/* Program */}
      <Reveal y={16} delay={0.14}>
        <Section title="Программа">
          <div className="flex items-center justify-between rounded-[18px] border border-white/[0.08] bg-white/[0.03] px-4 py-3.5">
            <div>
              <p className="text-[14.5px] font-medium">Full Body · 3 дня в неделю</p>
              <p className="mt-0.5 text-[12px] text-faint">Пн · Ср · Пт — ноги во все дни, 6–10 повторений</p>
            </div>
            <Link href="/workouts" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/12 bg-white/[0.05] text-bone active:scale-95" aria-label="Открыть программу">
              <ChevronRight size={18} />
            </Link>
          </div>
        </Section>
      </Reveal>

      {/* Settings */}
      <Reveal y={16} delay={0.16}>
        <Section title="Настройки">
          <Row icon={<Bell size={18} />} title="Уведомления" sub="Категории, чтение и удаление">
            <Link href="/notifications" className="grid h-10 w-10 place-items-center rounded-xl border border-white/12 bg-white/[0.05] text-silver active:scale-95" aria-label="Настройки уведомлений">
              <ChevronRight size={18} />
            </Link>
          </Row>
          <Row icon={<Waves size={18} />} title="Сокращённое движение" sub="Отключить пружинные и параллакс-эффекты">
            <Toggle checked={form.reduceMotion} onChange={(v) => set("reduceMotion", v)} />
          </Row>
          <Row icon={<Sparkles size={18} />} title="Заставка FitApp" sub="Показать скульптуру и знак заново">
            <button type="button" onClick={() => window.dispatchEvent(new Event("fitapp:replay-splash"))} className="rounded-xl border border-white/12 bg-white/[0.05] px-3.5 py-2 text-[12.5px] font-medium text-silver active:scale-95">
              Показать
            </button>
          </Row>
          <Row icon={<RotateCcw size={18} />} title="Пересоздать демо-данные" sub="История, питание, уведомления и рекорды">
            <button type="button" onClick={reset} className={cn("rounded-xl border px-3.5 py-2 text-[12.5px] font-medium transition-all active:scale-95", confirmReset ? "border-[#e79a9a]/60 bg-[#e58a8a]/15 text-[#f0b4b4]" : "border-white/12 bg-white/[0.05] text-silver")}>
              {confirmReset ? "Точно?" : "Сброс"}
            </button>
          </Row>
          <Row icon={<Github size={18} />} title="Исходный проект на GitHub" sub="sontii0/fitapp · ветка fullbody-rework">
            <a href="https://github.com/sontii0/fitapp" target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-xl border border-white/12 bg-white/[0.05] text-silver active:scale-95" aria-label="Открыть GitHub">
              <ChevronRight size={18} />
            </a>
          </Row>
        </Section>
      </Reveal>

      <div className="sticky z-30 mt-6" style={{ bottom: "calc(env(safe-area-inset-bottom, 0px) + 84px)" }}>
        <button type="button" onClick={save} disabled={saving} className="btn-bone">
          {saving ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Сохраняем…
            </>
          ) : (
            "Сохранить изменения"
          )}
        </button>
      </div>

      <p className="pb-2 pt-5 text-center text-[10.5px] uppercase tracking-[0.28em] text-faint/70">FitApp · Monochrome Edition · v1.0</p>
    </div>
  );
}

function Section({ title, hint, icon, children }: { title: string; hint?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="glass mb-4 p-5">
      <div className="mb-3.5">
        <h2 className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.01em]">
          {icon && <span className="text-silver">{icon}</span>}
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-[12px] leading-relaxed text-faint">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="label-caps !text-[10px]">{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="field !rounded-[16px] !py-2.5 !text-[15px]" />
    </label>
  );
}

function Row({ icon, title, sub, children }: { icon: React.ReactNode; title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-b border-white/[0.07] py-3.5 last:border-0">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-silver">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-medium">{title}</p>
        <p className="text-[12px] leading-snug text-faint">{sub}</p>
      </div>
      {children}
    </div>
  );
}
