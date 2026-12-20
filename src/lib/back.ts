"use client";

// Системная кнопка «Назад» в Android-приложении.
// Экраны регистрируют, что они готовы закрыть (окно, тренировку, вкладку), а оболочка
// вызывает window.__fitappBack(): true — нажатие обработано, false — закрывать нечего.
import { useEffect, useRef } from "react";

/** Чем выше приоритет, тем раньше слой реагирует на «Назад». */
export const BACK = { tab: 0, profile: 10, sheet: 20, session: 30 } as const;

type Entry = { priority: number; run: () => void };
const entries: Entry[] = [];

export function handleBack(): boolean {
  if (!entries.length) return false;
  let top = entries[0];
  for (const e of entries) if (e.priority >= top.priority) top = e;
  top.run();
  return true;
}

export function useBack(active: boolean, onBack: () => void, priority: number) {
  const ref = useRef(onBack);
  useEffect(() => {
    ref.current = onBack;
  });
  useEffect(() => {
    if (!active) return;
    const entry: Entry = { priority, run: () => ref.current() };
    entries.push(entry);
    return () => {
      const i = entries.indexOf(entry);
      if (i >= 0) entries.splice(i, 1);
    };
  }, [active, priority]);
}
