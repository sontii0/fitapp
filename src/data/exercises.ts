import { DAYS, Profile } from '../profile';

export type Ex = { name: string; part: string; eq: string; level: 1 | 2 | 3; main: boolean; ind: string[] };
const SW = 'Свободные веса', TR = 'Тренажёры', KR = 'Кроссовер';
// [название, часть мышцы (прямая нагрузка), оборудование, сложность 1–3, 1 = базовое, косвенная нагрузка]
// Порядок внутри части = порядок предпочтения. Только зал, без домашних вариантов.
const raw: [string, string, string, 1 | 2 | 3, number, string[]?][] = [
  ['Жим гантелей лёжа', 'Середина груди', SW, 1, 1, ['Трицепс', 'Передняя дельта']], ['Жим в тренажёре от груди', 'Середина груди', TR, 1, 1, ['Трицепс', 'Передняя дельта']],
  ['Жим штанги лёжа', 'Середина груди', SW, 2, 1, ['Трицепс', 'Передняя дельта']], ['Сведение в тренажёре «бабочка»', 'Середина груди', TR, 1, 0], ['Сведение рук в кроссовере', 'Середина груди', KR, 2, 0],
  ['Жим в наклонном тренажёре', 'Верх груди', TR, 1, 1, ['Трицепс', 'Передняя дельта']], ['Жим гантелей на наклонной скамье (30°)', 'Верх груди', SW, 2, 1, ['Трицепс', 'Передняя дельта']],
  ['Жим штанги на наклонной скамье', 'Верх груди', SW, 3, 1, ['Трицепс', 'Передняя дельта']], ['Сведение в кроссовере снизу вверх', 'Верх груди', KR, 2, 0],
  ['Отжимания на брусьях в гравитроне', 'Низ груди', TR, 2, 1, ['Трицепс']], ['Сведение в кроссовере сверху вниз', 'Низ груди', KR, 2, 0],
  ['Тяга верхнего блока', 'Широчайшие', TR, 1, 1, ['Бицепс']], ['Подтягивания в гравитроне', 'Широчайшие', TR, 1, 1, ['Бицепс']], ['Тяга верхнего блока узким хватом', 'Широчайшие', TR, 1, 1, ['Бицепс']], ['Пулловер в кроссовере', 'Широчайшие', KR, 2, 0],
  ['Тяга горизонтального блока', 'Середина спины', TR, 1, 1, ['Бицепс', 'Задняя дельта']], ['Тяга в тренажёре с упором в грудь', 'Середина спины', TR, 1, 1, ['Бицепс', 'Задняя дельта']],
  ['Тяга гантели одной рукой', 'Середина спины', SW, 1, 0, ['Бицепс']], ['Тяга в кроссовере сидя', 'Середина спины', KR, 1, 0, ['Бицепс']], ['Тяга штанги в наклоне', 'Середина спины', SW, 2, 1, ['Бицепс', 'Бицепс бедра']],
  ['Жим в тренажёре на плечи', 'Передняя дельта', TR, 1, 1, ['Трицепс', 'Средняя дельта']], ['Жим гантелей сидя', 'Передняя дельта', SW, 1, 1, ['Трицепс', 'Средняя дельта']], ['Подъём гантелей перед собой', 'Передняя дельта', SW, 1, 0],
  ['Махи гантелей в стороны', 'Средняя дельта', SW, 1, 0], ['Махи в тренажёре', 'Средняя дельта', TR, 1, 0], ['Махи в кроссовере одной рукой', 'Средняя дельта', KR, 2, 0],
  ['Обратная бабочка', 'Задняя дельта', TR, 1, 0], ['Разведения гантелей в наклоне', 'Задняя дельта', SW, 2, 0], ['Тяга каната к лицу в кроссовере', 'Задняя дельта', KR, 2, 0],
  ['Сгибания рук с гантелями', 'Бицепс', SW, 1, 0], ['Сгибания с прямой рукоятью в кроссовере', 'Бицепс', KR, 1, 0], ['Подъём штанги на бицепс', 'Бицепс', SW, 2, 0], ['Паучьи сгибания', 'Бицепс', SW, 2, 0], ['Молотки с гантелями', 'Бицепс', SW, 1, 0], ['Сгибания в тренажёре Скотта', 'Бицепс', TR, 1, 0],
  ['Разгибания рук на верхнем блоке', 'Трицепс', KR, 1, 0], ['Разгибания рук по одной в кроссовере', 'Трицепс', KR, 1, 0], ['Разгибания рук в тренажёре', 'Трицепс', TR, 1, 0], ['Французский жим с гантелью', 'Трицепс', SW, 2, 0], ['Разгибания из-за головы на блоке', 'Трицепс', KR, 2, 0], ['Жим штанги узким хватом', 'Трицепс', SW, 3, 1, ['Середина груди']],
  ['Жим ногами', 'Квадрицепсы', TR, 1, 1, ['Ягодицы']], ['Гоблет-присед', 'Квадрицепсы', SW, 1, 1, ['Ягодицы']], ['Разгибания ног в тренажёре', 'Квадрицепсы', TR, 1, 0], ['Гакк-присед в тренажёре', 'Квадрицепсы', TR, 2, 1, ['Ягодицы']],
  ['Присед в тренажёре Смита', 'Квадрицепсы', TR, 2, 1, ['Ягодицы']], ['Выпады с гантелями', 'Квадрицепсы', SW, 2, 0, ['Ягодицы']], ['Приседания со штангой', 'Квадрицепсы', SW, 3, 1, ['Ягодицы', 'Бицепс бедра']],
  ['Сгибания ног лёжа', 'Бицепс бедра', TR, 1, 0], ['Сгибания ног сидя', 'Бицепс бедра', TR, 1, 0], ['Румынская тяга с гантелями', 'Бицепс бедра', SW, 2, 1, ['Ягодицы']], ['Румынская тяга со штангой', 'Бицепс бедра', SW, 3, 1, ['Ягодицы']],
  ['Ягодичный мостик в тренажёре', 'Ягодицы', TR, 1, 1, ['Бицепс бедра']], ['Отведение ноги в кроссовере', 'Ягодицы', KR, 1, 0], ['Разведение ног в тренажёре', 'Ягодицы', TR, 1, 0], ['Ягодичный мостик со штангой', 'Ягодицы', SW, 2, 1, ['Бицепс бедра']],
  ['Подъёмы на носки сидя в тренажёре', 'Икры', TR, 1, 0], ['Подъёмы на носки стоя в тренажёре', 'Икры', TR, 1, 0], ['Подъёмы на носки в жиме ногами', 'Икры', TR, 1, 0],
  ['Скручивания на блоке', 'Пресс', KR, 1, 0], ['Скручивания в тренажёре', 'Пресс', TR, 1, 0], ['Подъём ног в римском стуле', 'Пресс', TR, 2, 0],
];
export const CATALOG: Ex[] = raw.map(([name, part, eq, level, m, ind]) => ({ name, part, eq, level, main: !!m, ind: ind ?? [] }));
const LEVEL = { beginner: 1, intermediate: 2, advanced: 3 } as const;
export const available = (e: Ex, own: string[]) => own.includes(e.eq);
const LEG = ['Квадрицепсы', 'Бицепс бедра', 'Ягодицы', 'Икры'];

// Стартовый шаблон Full Body (Пн — грудь, Ср — спина, Пт — руки); ноги в каждой тренировке.
const ACCENT = ['грудь', 'спина', 'руки'];
type Slot = { part: string; name?: string; sets?: number; iso?: boolean };
const S = (part: string, name?: string, sets?: number): Slot => ({ part, name, sets });
// Общий шаблон (новичок и опытный)
const GEN: Slot[][] = [
  ['Середина груди', 'Верх груди', 'Квадрицепсы', 'Широчайшие', 'Средняя дельта', 'Пресс'],
  ['Широчайшие', 'Середина спины', 'Бицепс бедра', 'Середина груди', 'Задняя дельта', 'Икры'],
  ['Трицепс', 'Бицепс', 'Квадрицепсы', 'Середина спины', 'Средняя дельта', 'Икры'],
].map((d) => d.map((x) => S(x)));
// Шаблон уровня «Средний» (стаж 6–18 месяцев): программа автора, без личного акцента на заднюю дельту
const OWN: Slot[][] = [
  [S('Верх груди', 'Жим гантелей на наклонной скамье (30°)', 3), S('Широчайшие', 'Пулловер в кроссовере', 3), S('Средняя дельта', 'Махи в кроссовере одной рукой', 3),
    S('Бицепс', 'Сгибания с прямой рукоятью в кроссовере', 2), S('Трицепс', 'Разгибания рук по одной в кроссовере', 2), S('Квадрицепсы', 'Жим ногами', 3)],
  [S('Середина спины', 'Тяга штанги в наклоне', 3), S('Середина груди', 'Сведение в тренажёре «бабочка»', 3), S('Средняя дельта', 'Махи гантелей в стороны', 3),
    S('Бицепс', 'Подъём штанги на бицепс', 2), S('Трицепс', 'Разгибания рук по одной в кроссовере', 2), S('Квадрицепсы', 'Жим ногами', 3)],
  [S('Бицепс', 'Паучьи сгибания', 2), S('Трицепс', 'Разгибания рук по одной в кроссовере', 2), S('Средняя дельта', 'Махи в кроссовере одной рукой', 3),
    S('Широчайшие', 'Пулловер в кроссовере', 3), S('Середина груди', 'Сведение в тренажёре «бабочка»', 3), S('Квадрицепсы', 'Жим ногами', 3)],
];
// Если приоритетной части нет в шаблоне, её добавляют в тренировку «по соседству» (перед ногами)
const PART_DAY: Record<string, number> = { 'Задняя дельта': 1, 'Широчайшие': 1, 'Середина спины': 1, 'Передняя дельта': 0, 'Низ груди': 0, 'Верх груди': 0, 'Середина груди': 0 };

export type PlanEx = { name: string; part: string; eq: string; sets: number; reps: string; rest: number; indirect: string[]; dropSet?: boolean };
export type PlanDay = { day: number; title: string; accent: string; exercises: PlanEx[]; minutes: number };
export type Plan = { days: PlanDay[]; notes: string[] };

function rng(seed: string) { // стабильное «случайное» число: одинаковое всю неделю
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
export const weekIndex = (d = new Date()) => Math.floor((d.getTime() - 4 * 864e5) / (7 * 864e5)); // неделя с понедельника

export function buildPlan(p: Profile, week = weekIndex()): Plan {
  const lvl = LEVEL[p.experience], notes: string[] = [];
  const prios = [...new Set(p.muscles)].slice(0, 3), legP = prios.filter((x) => LEG.includes(x)), other = prios.filter((x) => !LEG.includes(x));
  const slots = (p.experience === 'intermediate' ? OWN : GEN).map((d) => d.map((x) => ({ ...x })));
  const host: (string | null)[] = [null, null, null];
  const front = (d: number, part: string) => { const i = slots[d].findIndex((x) => x.part === part); const [x] = i >= 0 ? slots[d].splice(i, 1) : [S(part)]; slots[d].unshift(x); };

  // 1. Приоритеты без ног: есть в шаблоне — встаёт первой в одном дне (по дням распределяются); нет — добавляется перед ногами
  for (const part of other) {
    const has = [0, 1, 2].filter((d) => slots[d].some((x) => x.part === part));
    if (has.length) { const d = [2, 1, 0].find((x) => has.includes(x) && !host[x]) ?? has[has.length - 1]; front(d, part); host[d] = host[d] ?? part; }
    else { const d = PART_DAY[part] ?? 2, last = slots[d][slots[d].length - 1]; slots[d].splice(slots[d].length - (last && LEG.includes(last.part) ? 1 : 0), 0, S(part)); }
  }
  // 2. Приоритет на ноги: день X — ноги первыми, день Y — пара (базовое + изолирующее), день Z — обычная нагрузка
  let Y = -1;
  if (legP.length) {
    const X = [1, 0, 2].find((d) => !host[d]) ?? 1;
    Y = [2, 0, 1].filter((d) => d !== X).sort((a, b) => slots[a].length - slots[b].length)[0];
    slots[X] = [...legP.map((part) => slots[X].find((x) => x.part === part) ?? S(part)), ...slots[X].filter((x) => LEG.includes(x.part) && !legP.includes(x.part)), ...slots[X].filter((x) => !LEG.includes(x.part))];
    host[X] = legP[0];
    const at = slots[Y].findIndex((x) => x.part === legP[0]);
    slots[Y].splice(at >= 0 ? at + 1 : slots[Y].length, 0, ...(at >= 0 ? [] : [S(legP[0])]), { part: legP[0], iso: true });
  }
  const used = new Set<string>();
  const pick = (x: Slot, first: boolean): Ex | undefined => {
    const named = x.name ? CATALOG.find((e) => e.name === x.name && available(e, p.equipment)) : undefined;
    if (named) return named;
    const all = CATALOG.filter((e) => e.part === x.part && e.level <= lvl && available(e, p.equipment));
    const pool = (x.iso && all.some((e) => !e.main) ? all.filter((e) => !e.main) : all)
      .sort((a, b) => (first ? Number(b.main) - Number(a.main) || (lvl === 3 ? b.level - a.level : 0) : 0));
    return pool.find((e) => !used.has(e.name)) ?? pool[0];
  };
  const days3 = [...p.days].sort((a, b) => a - b).slice(0, 3);
  const days: PlanDay[] = [0, 1, 2].map((d) => {
    const exercises: PlanEx[] = [];
    slots[d].forEach((x, i) => {
      const e = pick(x, i === 0 || (!!host[d] && i === 1) || (d === Y && x.part === legP[0] && !x.iso));
      if (!e) { const m = `Нет упражнений для «${x.part}» при выбранном оборудовании и уровне`; if (!notes.includes(m)) notes.push(m); return; }
      used.add(e.name);
      const sets = Math.min(x.sets ?? (e.main && lvl >= 2 ? 4 : 3), p.age < 16 ? 3 : 4);
      exercises.push({ name: e.name, part: x.part, eq: e.eq, sets, reps: '6–10', rest: e.main ? 120 : 75, indirect: e.ind });
    });
    const min = exercises.reduce((t, e) => t + (e.sets * (40 + e.rest)) / 60, 8);
    return { day: days3[d] ?? d * 2, title: DAYS[days3[d] ?? d * 2], accent: ACCENT[d], exercises, minutes: Math.round(min / 5) * 5 };
  });
  // 3. Один дроп-сет в неделю: не новичкам и не младше 16 лет; последний подход основного упражнения на приоритетную мышцу
  if (prios.length && p.experience !== 'beginner' && p.age >= 16) {
    const r = rng(`${p.nickname}|${week}`), part = prios[Math.floor(r() * prios.length)];
    const hd = host.indexOf(part), di = hd >= 0 ? hd : days.findIndex((d) => d.exercises.some((e) => e.part === part));
    const e = di >= 0 ? days[di].exercises.find((x) => x.part === part) : undefined;
    if (e) { e.dropSet = true; notes.push(`Дроп-сет на этой неделе: ${part}, ${days[di].title}`); }
  }
  return { days, notes };
}

export const fmtRest = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function nextWorkout(p: Profile) {
  const { days } = buildPlan(p), today = (new Date().getDay() + 6) % 7;
  const d = days.find((x) => x.day >= today) ?? days[0];
  return {
    label: d.day === today ? 'Тренировка дня' : `Следующая · ${DAYS[d.day]}`, title: 'Full Body',
    muscles: `Акцент: ${d.accent} • ${d.exercises.length} упражнений`, minutes: d.minutes,
    exercises: d.exercises.map((e) => `${e.name} · ${e.sets}×${e.reps}`),
  };
}
