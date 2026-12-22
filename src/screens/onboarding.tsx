"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Ouroboros, Press } from "@/components/ui";
import { SNAP, SPRING } from "@/lib/motion";
import { useApp } from "@/lib/store";
import { GOALS, MUSCLES, STATUS } from "@/lib/profile/model";
import { DAYS } from "@/lib/profile/model";

const KEY = "fitapp.seen.v1";

export const shouldOnboard = () => {
  try {
    return localStorage.getItem(KEY) !== "1";
  } catch {
    return false;
  }
};
export const dismissOnboard = () => {
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* noop */
  }
};

export function Onboarding({ onDone }: { onDone: () => void }) {
  const { profile, saveProfile } = useApp();
  const [step, setStep] = useState(0);
  // У нового пользователя имя не подставляем — «Атлет» это заглушка, а не его имя
  const [name, setName] = useState(profile?.onboarded ? (profile.name.split(" ")[0] ?? "") : "");
  const [age, setAge] = useState(profile?.age ?? 28);
  const [goal, setGoal] = useState(profile?.goal ?? "balanced");
  const [exp, setExp] = useState(profile?.experience ?? "intermediate");
  const [days, setDays] = useState<number[]>(profile?.days ?? [0, 2, 4]);
  const [muscles, setMuscles] = useState<string[]>(profile?.muscles ?? []);

  const finish = async (save: boolean) => {
    if (save) {
      await saveProfile({ name: name.trim() || "Атлет", age, goal, experience: exp, days, muscles });
    }
    dismissOnboard();
    onDone();
  };

  const next = () => (step === 2 ? void finish(true) : setStep((s) => s + 1));
  const canNext = step !== 0 || name.trim().length > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
      transition={{ duration: 0.6 }}
      className="grain fixed inset-0 z-[65] overflow-y-auto bg-ink"
    >
      <img
        src="/images/sculpture.jpg"
        srcSet="/images/sculpture-mobile.jpg 900w, /images/sculpture.jpg 1752w"
        sizes="100vw"
        alt=""
        className="pointer-events-none absolute inset-x-0 top-0 h-[42vh] w-full object-cover opacity-30"
        style={{ objectPosition: "50% 30%" }}
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[46vh] bg-gradient-to-b from-transparent via-ink/70 to-ink" />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-[500px] flex-col px-6 pb-10 pt-[38vh]">
        <div className="mb-6 flex items-center gap-2">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              animate={{ width: i === step ? 34 : 14, backgroundColor: i <= step ? "#F4F4F2" : "rgba(255,255,255,0.16)" }}
              transition={SNAP}
              className="h-1.5 rounded-full"
            />
          ))}
          <span className="ml-auto text-[11px] uppercase tracking-[0.2em] text-ash">{step + 1} / 3</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 26 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -22 }}
            transition={SPRING}
            className="flex-1"
          >
            {step === 0 && (
              <>
                <h1 className="text-[30px] leading-[1.15] font-light text-bone">
                  Начнём с того,
                  <br />
                  кто вы на площадке
                </h1>
                <p className="mt-2.5 text-[14px] leading-relaxed text-silver">
                  От этих двух полей зависит тон программы и рекомендации тренера. Остальное можно поменять позже.
                </p>
                <label className="mt-7 block">
                  <span className="text-[11px] uppercase tracking-[0.16em] text-ash">Имя</span>
                  <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Как к вам обращаться"
                    className="mt-1.5 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 text-[17px] text-bone outline-none placeholder:text-ash focus:border-white/30"
                  />
                </label>
                <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4">
                  <span className="text-[14px] text-silver">Возраст</span>
                  <span className="flex items-center gap-4">
                    <Press onClick={() => setAge((a) => Math.max(14, a - 1))} className="text-[20px] text-steel">−</Press>
                    <span className="w-8 text-center text-[19px] text-bone tnum">{age}</span>
                    <Press onClick={() => setAge((a) => Math.min(90, a + 1))} className="text-[20px] text-steel">+</Press>
                  </span>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h1 className="text-[30px] leading-[1.15] font-light text-bone">Что важнее сейчас</h1>
                <p className="mt-2.5 text-[14px] leading-relaxed text-silver">
                  Цель определяет количество подходов и характер прогрессии. Опыт — сложность упражнений в программе.
                </p>
                <div className="mt-6 flex flex-col gap-2">
                  {Object.entries(GOALS).map(([k, v]) => (
                    <Press key={k} onClick={() => setGoal(k)}>
                      <motion.span
                        animate={{
                          backgroundColor: goal === k ? "#F4F4F2" : "rgba(255,255,255,0.03)",
                          color: goal === k ? "#070707" : "#C9CBD0",
                          borderColor: goal === k ? "#F4F4F2" : "rgba(255,255,255,0.1)",
                        }}
                        transition={SNAP}
                        className="block rounded-2xl border px-4 py-4 text-left text-[15px]"
                      >
                        {v}
                      </motion.span>
                    </Press>
                  ))}
                </div>
                <div className="mt-5 flex gap-2">
                  {Object.entries(STATUS).map(([k, v]) => (
                    <Press key={k} onClick={() => setExp(k)} className="flex-1">
                      <motion.span
                        animate={{
                          backgroundColor: exp === k ? "#F4F4F2" : "rgba(255,255,255,0.03)",
                          color: exp === k ? "#070707" : "#C9CBD0",
                        }}
                        transition={SNAP}
                        className="block rounded-full border border-white/10 px-4 py-3 text-center text-[14px]"
                      >
                        {v}
                      </motion.span>
                    </Press>
                  ))}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h1 className="text-[30px] leading-[1.15] font-light text-bone">Ритм и приоритеты</h1>
                <p className="mt-2.5 text-[14px] leading-relaxed text-silver">
                  Ровно три дня и до трёх приоритетов — столько выдерживает честная программа без перегрузки.
                </p>

                <p className="mt-7 text-[11px] uppercase tracking-[0.16em] text-ash">Дни недели</p>
                <div className="mt-2.5 grid grid-cols-7 gap-1.5">
                  {DAYS.map((d, i) => {
                    const on = days.includes(i);
                    return (
                      <Press
                        key={d}
                        onClick={() => {
                          if (!on && days.length >= 3) return;
                          setDays(on ? days.filter((x) => x !== i) : [...days, i].sort());
                        }}
                      >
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

                <p className="mt-6 text-[11px] uppercase tracking-[0.16em] text-ash">
                  Приоритеты · {muscles.length} из 3
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {MUSCLES.map((m) => {
                    const on = muscles.includes(m);
                    return (
                      <Press
                        key={m}
                        onClick={() => {
                          if (!on && muscles.length >= 3) return;
                          setMuscles(on ? muscles.filter((x) => x !== m) : [...muscles, m]);
                        }}
                      >
                        <span
                          className={`rounded-full border px-3 py-2 text-[12.5px] transition-colors ${
                            on ? "border-bone bg-bone text-ink" : "border-white/10 text-silver"
                          }`}
                        >
                          {m}
                        </span>
                      </Press>
                    );
                  })}
                </div>
                <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3.5">
                  <Ouroboros size={16} color="#8E8F93" />
                  <p className="text-[12px] leading-relaxed text-ash">
                    Full Body соберёт три тренировки: ноги во всех днях, основные группы — минимум в двух.
                  </p>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING, delay: 0.15 }}
          className="mt-8"
        >
          <Press
            onClick={next}
            disabled={!canNext}
            className="w-full rounded-full bg-bone py-4 text-[15px] font-medium text-ink disabled:opacity-40"
          >
            {step === 2 ? "Собрать программу" : "Далее"}
          </Press>
          <div className="mt-3 flex justify-center">
            <Press onClick={() => void finish(false)} className="text-[13px] text-ash">
              {step === 2 ? "Изменить позже в профиле" : "Пропустить"}
            </Press>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}


