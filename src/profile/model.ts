// Чистая модель профиля: типы, справочники и миграция сохранённых данных.
// Без React и AsyncStorage, чтобы модуль можно было проверять в Node.
export type Goal = 'muscle' | 'strength' | 'maintain' | 'balanced';
export type Experience = 'beginner' | 'intermediate' | 'advanced';

export type Profile = {
  name: string; nickname: string; avatar: number; age: number; heightCm: number; weightKg: number;
  goal: Goal; experience: Experience;
  days: number[]; muscles: string[];
};

export const STATUS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' } as const;
export const GOALS: Record<Goal, string> = {
  muscle: 'Набор мышечной массы', strength: 'Увеличение силы',
  maintain: 'Поддержание формы', balanced: 'Сбалансированное развитие мышц',
};
export const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

// Приоритеты выбираются по частям мышц: у них разные функции и разные упражнения.
// Пресс исключён из генератора и из списка приоритетов.
export const GROUPS: Record<string, string[]> = {
  Грудь: ['Верх груди', 'Середина груди', 'Низ груди'], Спина: ['Широчайшие', 'Верхняя трапеция', 'Средняя трапеция'],
  Плечи: ['Передняя дельта', 'Средняя дельта', 'Задняя дельта'], Руки: ['Бицепс', 'Трицепс'],
  Ноги: ['Квадрицепсы', 'Бицепс бедра', 'Ягодицы', 'Икры'],
};
// Фильтр каталога остаётся прежним: в каталоге по-прежнему есть упражнения на пресс.
export const CATALOG_GROUPS: Record<string, string[]> = { ...GROUPS, Корпус: ['Пресс'] };
export const MUSCLES = Object.values(GROUPS).flat();

export function profilesMatch(a: Profile, b: Profile): boolean {
  // These are the inputs that alter the generated program; cosmetic/body measurements alone don't mark a plan stale.
  return a.age === b.age && a.goal === b.goal && a.experience === b.experience
    && a.days.length === b.days.length && a.days.every((value, index) => value === b.days[index])
    && a.muscles.length === b.muscles.length && a.muscles.every((value, index) => value === b.muscles[index]);
}

const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

// Приводит сохранённые данные (в том числе старого формата) к текущей модели.
// Возвращает null, если данных недостаточно и нужно пройти анкету заново.
export function normalizeProfile(raw: unknown): Profile | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.name !== 'string' || typeof r.nickname !== 'string') return null;
  if (!isNum(r.avatar) || !isNum(r.age) || !isNum(r.heightCm) || !isNum(r.weightKg)) return null;
  const goal = r.goal === 'hypertrophy' ? 'muscle' : r.goal; // старое значение «Гипертрофия»
  if (typeof goal !== 'string' || !has(GOALS, goal)) return null;
  if (typeof r.experience !== 'string' || !has(STATUS, r.experience)) return null;
  if (!Array.isArray(r.days) || !Array.isArray(r.muscles)) return null;

  let days = [...new Set(r.days.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b).slice(0, 3);
  if (days.length !== 3) days = [0, 2, 4];

  const muscles: string[] = [];
  for (const m of r.muscles) {
    if (typeof m !== 'string') continue;
    const name = m === 'Середина спины' ? 'Средняя трапеция' : m;
    if (MUSCLES.includes(name) && !muscles.includes(name)) muscles.push(name); // «Пресс» и неизвестные отбрасываются
  }
  return {
    name: r.name, nickname: r.nickname, avatar: r.avatar, age: r.age, heightCm: r.heightCm, weightKg: r.weightKg,
    goal: goal as Goal, experience: r.experience as Experience, days, muscles: muscles.slice(0, 3),
  };
}
