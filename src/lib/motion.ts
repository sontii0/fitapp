// Единая библиотека движения FitApp.
// Один язык пружин и кривых для всех экранов: интерфейс должен ощущаться как один механизм.


/** Мягкая пружина для появления блоков — инерция без мультяшного отскока. */
export const SPRING = { type: "spring" as const, stiffness: 240, damping: 30, mass: 0.9 };

/** Более живая пружина для мелких контролов (пills, степперы, индикатор вкладки). */
export const SNAP = { type: "spring" as const, stiffness: 480, damping: 34, mass: 0.7 };

/** Тяжёлая пружина для крупных поверхностей и модальных листов. */
export const HEAVY = { type: "spring" as const, stiffness: 160, damping: 32, mass: 1.1 };

/** Плавное замедление для чисел и графиков. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const DURATION = { fast: 0.24, base: 0.42, slow: 0.72 };

/** Стаггер: контент появляется каскадом, а не разом. */
export const stagger = (i: number, delay = 0, step = 0.055) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { ...SPRING, delay: delay + i * step },
});

export const fadeUp = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { ...SPRING },
};

// Переход вкладки: содержимое не «наезжает» на предыдущее — новый экран быстро
// становится непрозрачным, а инерция (x/scale) догоняет позже. Читается как смена
// поверхности, а не как наложение двух текстов.
export const screenVariants = {
  initial: (dir: number) => ({
    opacity: 0,
    x: dir * 26,
    scale: 0.985,
    transition: { opacity: { duration: 0.14 }, x: SPRING, scale: SPRING },
  }),
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { opacity: { duration: 0.16 }, x: SPRING, scale: SPRING },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -16,
    scale: 0.99,
    transition: { opacity: { duration: 0.1 }, x: { duration: 0.18 }, scale: { duration: 0.18 } },
  }),
};

export const screenTransition = { ...SPRING, stiffness: 210, damping: 32 };


