import type { Goal, ProfileDTO } from "@/lib/types";

export type NutritionTarget = { kcal: number; protein: number; fat: number; carbs: number };

/** Mifflin–St Jeor base × moderate activity (3× Full Body), goal adjustment. */
export function calcTargets(
  p: Pick<ProfileDTO, "weightKg" | "heightCm" | "age" | "goal">
): NutritionTarget {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + 5;
  const tdee = bmr * 1.55;
  const adjust: Record<Goal, number> = { muscle: 280, strength: 180, maintain: 0, balanced: 100 };
  const kcal = Math.round((tdee + adjust[p.goal]) / 10) * 10;
  const protein = Math.round(p.weightKg * (p.goal === "muscle" || p.goal === "strength" ? 2.0 : 1.7));
  const fat = Math.round(p.weightKg * 0.9);
  const carbs = Math.max(80, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs };
}

export type FoodItem = { name: string; kcal: number; protein: number; fat: number; carbs: number };

/** Built-in catalogue — values per 100 g (ported from src/data/store.ts). */
export const FOOD_CATALOG: FoodItem[] = [
  { name: "Куриная грудка (варёная)", kcal: 165, protein: 31, fat: 3.6, carbs: 0 },
  { name: "Говядина постная", kcal: 187, protein: 26, fat: 9, carbs: 0 },
  { name: "Лосось запечённый", kcal: 208, protein: 20, fat: 13, carbs: 0 },
  { name: "Треска белая", kcal: 82, protein: 18, fat: 0.7, carbs: 0 },
  { name: "Яйца куриные", kcal: 155, protein: 13, fat: 11, carbs: 1.1 },
  { name: "Творог 5%", kcal: 121, protein: 17, fat: 5, carbs: 3 },
  { name: "Греческий йогурт 2%", kcal: 73, protein: 10, fat: 2, carbs: 3.6 },
  { name: "Рис отварной", kcal: 130, protein: 2.7, fat: 0.3, carbs: 28 },
  { name: "Гречка отварная", kcal: 110, protein: 4.2, fat: 1.1, carbs: 21 },
  { name: "Овсянка (сухая)", kcal: 389, protein: 16.9, fat: 6.9, carbs: 66 },
  { name: "Макароны (варёные)", kcal: 131, protein: 5, fat: 1.1, carbs: 25 },
  { name: "Картофель запечённый", kcal: 93, protein: 2.5, fat: 0.1, carbs: 21 },
  { name: "Хлеб цельнозерновой", kcal: 247, protein: 13, fat: 3.4, carbs: 41 },
  { name: "Банан", kcal: 89, protein: 1.1, fat: 0.3, carbs: 23 },
  { name: "Яблоко", kcal: 52, protein: 0.3, fat: 0.2, carbs: 14 },
  { name: "Авокадо", kcal: 160, protein: 2, fat: 15, carbs: 9 },
  { name: "Орехи (миндаль)", kcal: 579, protein: 21, fat: 50, carbs: 22 },
  { name: "Оливковое масло", kcal: 884, protein: 0, fat: 100, carbs: 0 },
  { name: "Протеин сывороточный", kcal: 400, protein: 80, fat: 5, carbs: 8 },
];

export const MEALS = ["Завтрак", "Обед", "Ужин", "Перекус"] as const;
export type Meal = (typeof MEALS)[number];
