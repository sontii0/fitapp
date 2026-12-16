// Состояние анкеты, валидация и преобразование в запись БД. Чистые функции — покрыты тестами.
import {
  DAYS_OPTIONS, DISTANCE_UNITS, EQUIPMENT, GOALS, HEIGHT_UNITS, LEVELS, LIMITS, MINUTES_OPTIONS, PLACES, SEXES,
  WEIGHT_UNITS, type DistanceUnit, type Equipment, type Goal, type HeightUnit, type Level, type Place,
  type ProfileRow, type ProfileWrite, type Sex, type WeightUnit,
} from './types';
import {
  cmToFtIn, ftInToCm, kgToLb, lbToKg, numToText, parseDecimal, parseIntStrict,
} from './units';

/** Всё, что пользователь вводит. Числа хранятся строками — так их удобно редактировать и сохранять в черновик. */
export type ProfileForm = {
  name: string;
  age: string;
  sex: Sex | null;
  weightUnit: WeightUnit;
  heightUnit: HeightUnit;
  distanceUnit: DistanceUnit;
  height: string; // см
  heightFt: string;
  heightIn: string;
  weight: string; // в выбранных единицах
  targetWeight: string;
  goal: Goal | null;
  level: Level | null;
  place: Place | null;
  days: number | null;
  minutes: number | null;
  /** null = пользователь ещё не открывал шаг «Оборудование». */
  equipment: Equipment[] | null;
};

export type FieldKey =
  | 'name' | 'age' | 'sex' | 'units' | 'height' | 'weight' | 'targetWeight'
  | 'goal' | 'level' | 'place' | 'days' | 'minutes' | 'equipment';
export type FormErrors = Partial<Record<FieldKey, string>>;

export const EMPTY_FORM: ProfileForm = {
  name: '', age: '', sex: null,
  weightUnit: 'kg', heightUnit: 'cm', distanceUnit: 'km',
  height: '', heightFt: '', heightIn: '', weight: '', targetWeight: '',
  goal: null, level: null, place: null, days: null, minutes: null, equipment: null,
};

// ---------- Шаги анкеты и разделы настроек ----------

export type StepId = 'identity' | 'body' | 'goal' | 'level' | 'place' | 'schedule' | 'equipment' | 'summary';
export type StepDef = { id: StepId; title: string; subtitle: string; fields: FieldKey[]; hasRequired: boolean };

export const STEPS: StepDef[] = [
  { id: 'identity', title: 'Давай познакомимся', subtitle: 'Как тебя зовут и сколько тебе лет', fields: ['name', 'age', 'sex'], hasRequired: true },
  { id: 'body', title: 'Параметры тела', subtitle: 'Нужны, чтобы рассчитать нагрузку и прогресс', fields: ['units', 'height', 'weight', 'targetWeight'], hasRequired: true },
  { id: 'goal', title: 'Какая у тебя цель?', subtitle: 'Выбери главное — позже можно изменить', fields: ['goal'], hasRequired: true },
  { id: 'level', title: 'Твой уровень подготовки', subtitle: 'Честный ответ подберёт подходящую нагрузку', fields: ['level'], hasRequired: true },
  { id: 'place', title: 'Где ты тренируешься?', subtitle: 'От этого зависит набор упражнений', fields: ['place'], hasRequired: true },
  { id: 'schedule', title: 'Расписание тренировок', subtitle: 'Сколько раз в неделю и как долго', fields: ['days', 'minutes'], hasRequired: true },
  { id: 'equipment', title: 'Доступное оборудование', subtitle: 'Отметь всё, что у тебя есть', fields: ['equipment'], hasRequired: false },
  { id: 'summary', title: 'Всё готово', subtitle: 'Проверь данные перед началом', fields: [], hasRequired: false },
];

export type SectionId = 'personal' | 'body' | 'goal' | 'training' | 'units';
export const SECTIONS: Record<SectionId, { title: string; steps: StepId[]; fields: FieldKey[] }> = {
  personal: { title: 'Личные данные', steps: ['identity'], fields: ['name', 'age', 'sex'] },
  body: { title: 'Параметры тела', steps: ['body'], fields: ['units', 'height', 'weight', 'targetWeight'] },
  goal: { title: 'Цель и уровень', steps: ['goal', 'level'], fields: ['goal', 'level'] },
  training: { title: 'Тренировки', steps: ['place', 'schedule', 'equipment'], fields: ['place', 'days', 'minutes', 'equipment'] },
  units: { title: 'Единицы измерения', steps: [], fields: ['units'] },
};
export const isSectionId = (v: unknown): v is SectionId => typeof v === 'string' && v in SECTIONS;

// ---------- Разбор значений ----------

const inRange = (n: number, [lo, hi]: readonly [number, number]) => n >= lo && n <= hi;

export function parseAge(f: ProfileForm): number | null {
  const n = parseIntStrict(f.age);
  return Number.isFinite(n) && inRange(n, LIMITS.age) ? n : null;
}
export function parseHeightCm(f: ProfileForm): number | null {
  let cm: number;
  if (f.heightUnit === 'ft') {
    const ft = parseIntStrict(f.heightFt), inch = f.heightIn.trim() === '' ? 0 : parseIntStrict(f.heightIn);
    if (!Number.isFinite(ft) || !Number.isFinite(inch) || inch > 11) return null;
    cm = ftInToCm(ft, inch);
  } else cm = parseDecimal(f.height);
  return Number.isFinite(cm) && inRange(cm, LIMITS.heightCm) ? Math.round(cm * 10) / 10 : null;
}
export function parseWeightKg(text: string, unit: WeightUnit): number | null {
  const n = parseDecimal(text);
  if (!Number.isFinite(n)) return null;
  const kg = unit === 'lb' ? lbToKg(n) : Math.round(n * 100) / 100;
  return inRange(kg, LIMITS.weightKg) ? kg : null;
}

const ruRange = (lo: number, hi: number, unit: string) => `от ${lo} до ${hi} ${unit}`;
const weightRange = (u: WeightUnit) => u === 'lb'
  ? ruRange(Math.ceil(kgToLb(LIMITS.weightKg[0])), Math.floor(kgToLb(LIMITS.weightKg[1])), 'фунтов')
  : ruRange(LIMITS.weightKg[0], LIMITS.weightKg[1], 'кг');

// ---------- Валидация ----------

export function validateFields(f: ProfileForm, fields: readonly FieldKey[]): FormErrors {
  const e: FormErrors = {};
  for (const k of fields) {
    switch (k) {
      case 'name': {
        const n = f.name.trim();
        if (n.length < LIMITS.nameMin) e.name = `Введите имя — минимум ${LIMITS.nameMin} символа`;
        else if (n.length > LIMITS.nameMax) e.name = `Имя слишком длинное — максимум ${LIMITS.nameMax} символов`;
        else if (!/\p{L}/u.test(n)) e.name = 'Имя должно содержать буквы';
        break;
      }
      case 'age':
        if (f.age.trim() === '') e.age = 'Укажите возраст';
        else if (parseAge(f) === null) e.age = `Возраст ${ruRange(LIMITS.age[0], LIMITS.age[1], 'лет')}`;
        break;
      case 'height':
        if (f.heightUnit === 'ft' ? f.heightFt.trim() === '' : f.height.trim() === '') e.height = 'Укажите рост';
        else if (parseHeightCm(f) === null)
          e.height = f.heightUnit === 'ft' ? 'Рост от 3′ 4″ до 8′ 2″ (дюймы от 0 до 11)' : `Рост ${ruRange(LIMITS.heightCm[0], LIMITS.heightCm[1], 'см')}`;
        break;
      case 'weight':
        if (f.weight.trim() === '') e.weight = 'Укажите вес';
        else if (parseWeightKg(f.weight, f.weightUnit) === null) e.weight = `Вес ${weightRange(f.weightUnit)}`;
        break;
      case 'targetWeight':
        if (f.targetWeight.trim() !== '' && parseWeightKg(f.targetWeight, f.weightUnit) === null)
          e.targetWeight = `Желаемый вес ${weightRange(f.weightUnit)}`;
        break;
      case 'goal': if (!f.goal) e.goal = 'Выберите цель'; break;
      case 'level': if (!f.level) e.level = 'Выберите уровень подготовки'; break;
      case 'place': if (!f.place) e.place = 'Выберите, где вы тренируетесь'; break;
      case 'days': if (f.days == null) e.days = 'Выберите количество тренировок в неделю'; break;
      case 'minutes': if (f.minutes == null) e.minutes = 'Выберите продолжительность тренировки'; break;
      case 'sex': case 'units': case 'equipment': break; // необязательные / всегда валидные
    }
  }
  return e;
}

export const hasErrors = (e: FormErrors) => Object.keys(e).length > 0;

/** Первый шаг анкеты, на котором есть ошибки; -1 если всё корректно. */
export function firstInvalidStep(f: ProfileForm): number {
  return STEPS.findIndex((s) => hasErrors(validateFields(f, s.fields)));
}

// ---------- Маппинг в БД и обратно ----------

/** Значения для записи в БД. Невалидные необязательные значения пропускаются (для частичного сохранения). */
export function payloadForFields(f: ProfileForm, fields: readonly FieldKey[]): ProfileWrite {
  const p: ProfileWrite = {};
  for (const k of fields) {
    switch (k) {
      case 'name': { const n = f.name.trim(); if (validateFields(f, ['name']).name === undefined) p.display_name = n; break; }
      case 'age': { const a = parseAge(f); if (a !== null) p.age = a; break; }
      case 'sex': p.sex = f.sex; break;
      case 'units': p.weight_unit = f.weightUnit; p.height_unit = f.heightUnit; p.distance_unit = f.distanceUnit; break;
      case 'height': { const h = parseHeightCm(f); if (h !== null) p.height_cm = h; break; }
      case 'weight': { const w = parseWeightKg(f.weight, f.weightUnit); if (w !== null) p.weight_kg = w; break; }
      case 'targetWeight':
        if (f.targetWeight.trim() === '') p.target_weight_kg = null;
        else { const t = parseWeightKg(f.targetWeight, f.weightUnit); if (t !== null) p.target_weight_kg = t; }
        break;
      case 'goal': if (f.goal) p.goal = f.goal; break;
      case 'level': if (f.level) p.experience = f.level; break;
      case 'place': if (f.place) p.location = f.place; break;
      case 'days': if (f.days != null) p.workouts_per_week = f.days; break;
      case 'minutes': if (f.minutes != null) p.session_minutes = f.minutes; break;
      case 'equipment': if (f.equipment) p.equipment = f.equipment; break;
    }
  }
  return p;
}

export function formFromProfile(p: ProfileRow | null, opts: { forOnboarding: boolean }): ProfileForm {
  const f: ProfileForm = { ...EMPTY_FORM };
  if (!p) return f;
  f.name = p.display_name ?? '';
  f.age = p.age != null ? String(p.age) : '';
  f.sex = p.sex;
  f.weightUnit = p.weight_unit; f.heightUnit = p.height_unit; f.distanceUnit = p.distance_unit;
  if (p.height_cm != null) {
    f.height = numToText(p.height_cm);
    const { ft, inch } = cmToFtIn(p.height_cm); f.heightFt = String(ft); f.heightIn = String(inch);
  }
  const w = (kg: number | null) => (kg == null ? '' : p.weight_unit === 'lb' ? numToText(kgToLb(kg)) : numToText(kg, 2));
  f.weight = w(p.weight_kg); f.targetWeight = w(p.target_weight_kg);
  f.goal = p.goal; f.level = p.experience; f.place = p.location;
  f.days = p.workouts_per_week; f.minutes = p.session_minutes;
  // В анкете пустой массив неотличим от «ещё не выбирал», пока шаг не пройден.
  f.equipment = opts.forOnboarding && p.onboarding_completed_at == null && p.equipment.length === 0 ? null : p.equipment;
  return f;
}

/** Смена единиц: пересчитывает уже введённые значения, чтобы пользователь ничего не перенабирал. */
export function changeWeightUnit(f: ProfileForm, unit: WeightUnit): ProfileForm {
  if (unit === f.weightUnit) return f;
  const conv = (t: string) => {
    const kg = parseWeightKg(t, f.weightUnit);
    return kg === null ? t : unit === 'lb' ? numToText(kgToLb(kg)) : numToText(kg, 2);
  };
  return { ...f, weightUnit: unit, weight: conv(f.weight), targetWeight: conv(f.targetWeight) };
}
export function changeHeightUnit(f: ProfileForm, unit: HeightUnit): ProfileForm {
  if (unit === f.heightUnit) return f;
  const cm = parseHeightCm(f);
  if (cm === null) return { ...f, heightUnit: unit };
  const { ft, inch } = cmToFtIn(cm);
  return { ...f, heightUnit: unit, height: numToText(cm), heightFt: String(ft), heightIn: String(inch) };
}

export function defaultEquipment(place: Place | null): Equipment[] {
  return place === 'gym' ? [...EQUIPMENT] : [];
}

// ---------- Безопасное чтение из хранилища ----------

const pick = <T extends string>(v: unknown, all: readonly T[]): T | null => (all.includes(v as T) ? (v as T) : null);
const str = (v: unknown, max = 40) => (typeof v === 'string' ? v.slice(0, max) : '');

/** Приводит произвольный JSON (черновик из AsyncStorage) к корректной форме; мусор отбрасывается. */
export function sanitizeForm(raw: unknown): ProfileForm {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const days = typeof r.days === 'number' && (DAYS_OPTIONS as readonly number[]).includes(r.days) ? r.days : null;
  const minutes = typeof r.minutes === 'number' && (MINUTES_OPTIONS as readonly number[]).includes(r.minutes) ? r.minutes : null;
  const equipment = Array.isArray(r.equipment)
    ? (r.equipment.filter((x): x is Equipment => (EQUIPMENT as readonly string[]).includes(x as string)))
    : null;
  return {
    name: str(r.name), age: str(r.age, 3), sex: pick(r.sex, SEXES),
    weightUnit: pick(r.weightUnit, WEIGHT_UNITS) ?? 'kg',
    heightUnit: pick(r.heightUnit, HEIGHT_UNITS) ?? 'cm',
    distanceUnit: pick(r.distanceUnit, DISTANCE_UNITS) ?? 'km',
    height: str(r.height, 6), heightFt: str(r.heightFt, 1), heightIn: str(r.heightIn, 2),
    weight: str(r.weight, 6), targetWeight: str(r.targetWeight, 6),
    goal: pick(r.goal, GOALS), level: pick(r.level, LEVELS), place: pick(r.place, PLACES),
    days, minutes, equipment,
  };
}
