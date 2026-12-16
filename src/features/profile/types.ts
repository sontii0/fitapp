// Доменные типы и справочники профиля. Без зависимостей от React Native — тестируется в Node.

export const GOALS = ['lose', 'muscle', 'strength', 'maintain', 'endurance'] as const;
export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export const PLACES = ['home', 'gym'] as const;
export const SEXES = ['male', 'female'] as const;
export const EQUIPMENT = ['dumbbells', 'barbell', 'kettlebell', 'bands', 'pullup_bar', 'bench', 'machines', 'cardio', 'mat'] as const;
export const WEIGHT_UNITS = ['kg', 'lb'] as const;
export const HEIGHT_UNITS = ['cm', 'ft'] as const;
export const DISTANCE_UNITS = ['km', 'mi'] as const;
export const DAYS_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const;
export const MINUTES_OPTIONS = [20, 30, 45, 60, 75, 90] as const;

export type Goal = (typeof GOALS)[number];
export type Level = (typeof LEVELS)[number];
export type Place = (typeof PLACES)[number];
export type Sex = (typeof SEXES)[number];
export type Equipment = (typeof EQUIPMENT)[number];
export type WeightUnit = (typeof WEIGHT_UNITS)[number];
export type HeightUnit = (typeof HEIGHT_UNITS)[number];
export type DistanceUnit = (typeof DISTANCE_UNITS)[number];

/** Строка таблицы public.profiles (см. supabase/01 и 02). Рост и вес — всегда метрика. */
export type ProfileRow = {
  id: string;
  display_name: string | null;
  age: number | null;
  sex: Sex | null;
  height_cm: number | null;
  weight_kg: number | null;
  target_weight_kg: number | null;
  goal: Goal | null;
  experience: Level | null;
  location: Place | null;
  workouts_per_week: number | null;
  session_minutes: number | null;
  equipment: Equipment[];
  weight_unit: WeightUnit;
  height_unit: HeightUnit;
  distance_unit: DistanceUnit;
  onboarding_completed_at: string | null;
  created_at: string;
  updated_at: string;
};

/** Поля, которые клиент записывает в БД. */
export type ProfileWrite = Partial<Omit<ProfileRow, 'id' | 'created_at' | 'updated_at'>>;

export const LIMITS = {
  nameMin: 2, nameMax: 40,
  age: [16, 100] as const,
  heightCm: [100, 250] as const,
  weightKg: [30, 300] as const,
};

export const GOAL_INFO: Record<Goal, { title: string; hint: string; icon: string }> = {
  lose: { title: 'Похудение', hint: 'Снизить вес и процент жира', icon: 'fire' },
  muscle: { title: 'Набор мышечной массы', hint: 'Нарастить объём и рельеф', icon: 'arm-flex-outline' },
  strength: { title: 'Сила', hint: 'Прибавлять в рабочих весах', icon: 'weight-lifter' },
  maintain: { title: 'Поддержание формы', hint: 'Сохранить достигнутый результат', icon: 'scale-balance' },
  endurance: { title: 'Выносливость', hint: 'Дольше и легче выдерживать нагрузку', icon: 'run-fast' },
};
export const LEVEL_INFO: Record<Level, { title: string; hint: string; icon: string }> = {
  beginner: { title: 'Новичок', hint: 'Тренируюсь меньше 6 месяцев', icon: 'signal-cellular-1' },
  intermediate: { title: 'Средний', hint: 'От 6 месяцев до 2 лет опыта', icon: 'signal-cellular-2' },
  advanced: { title: 'Продвинутый', hint: 'Больше 2 лет регулярных тренировок', icon: 'signal-cellular-3' },
};
export const PLACE_INFO: Record<Place, { title: string; hint: string; icon: string }> = {
  home: { title: 'Дома', hint: 'Минимум оборудования, удобный график', icon: 'home-variant-outline' },
  gym: { title: 'В зале', hint: 'Тренажёры, штанги и свободные веса', icon: 'dumbbell' },
};
export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  dumbbells: 'Гантели', barbell: 'Штанга', kettlebell: 'Гири', bands: 'Резинки', pullup_bar: 'Турник',
  bench: 'Скамья', machines: 'Тренажёры', cardio: 'Кардио-оборудование', mat: 'Коврик',
};
export const SEX_LABEL: Record<Sex, string> = { male: 'Мужской', female: 'Женский' };
export const WEIGHT_UNIT_LABEL: Record<WeightUnit, string> = { kg: 'кг', lb: 'фунты' };
export const HEIGHT_UNIT_LABEL: Record<HeightUnit, string> = { cm: 'см', ft: 'фт / дюймы' };
export const DISTANCE_UNIT_LABEL: Record<DistanceUnit, string> = { km: 'км', mi: 'мили' };
