// Преобразования единиц. В БД всегда метрика, пользователь видит выбранные единицы.
import type { HeightUnit, WeightUnit } from './types';

export const KG_PER_LB = 0.45359237;
export const CM_PER_IN = 2.54;

const round = (n: number, d: number) => { const f = 10 ** d; return Math.round(n * f) / f; };

/** Хранение с запасом точности: 180 lb → 81.65 кг → снова 180.0 lb. */
export const lbToKg = (lb: number) => round(lb * KG_PER_LB, 2);
export const kgToLb = (kg: number) => round(kg / KG_PER_LB, 1);
export const ftInToCm = (ft: number, inch: number) => round((ft * 12 + inch) * CM_PER_IN, 1);
export function cmToFtIn(cm: number) {
  const totalIn = Math.round(cm / CM_PER_IN);
  return { ft: Math.floor(totalIn / 12), inch: totalIn % 12 };
}

/** Число в строку для поля ввода: без хвостовых нулей, точка как разделитель. */
export const numToText = (n: number, d = 1) => String(round(n, d));

/** "72,5" / "72.5" → 72.5; всё остальное → NaN. */
export function parseDecimal(text: string): number {
  const t = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}
export function parseIntStrict(text: string): number {
  const t = text.trim();
  return /^\d+$/.test(t) ? Number(t) : NaN;
}

/** Фильтрация ввода: цифры и один разделитель, максимум 1 знак после него. */
export function sanitizeDecimalInput(text: string): string {
  let out = '', sep = false, frac = 0;
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') { if (sep) { if (frac >= 1) continue; frac++; } out += ch; }
    else if ((ch === '.' || ch === ',') && !sep && out.length > 0) { sep = true; out += ch; }
  }
  return out.slice(0, 6);
}
export const sanitizeIntInput = (text: string, max = 3) => text.replace(/\D/g, '').slice(0, max);

export function formatWeight(kg: number | null, unit: WeightUnit): string {
  if (kg == null) return '—';
  return unit === 'lb' ? `${numToText(kgToLb(kg))} фунт.` : `${numToText(kg)} кг`;
}
export function formatHeight(cm: number | null, unit: HeightUnit): string {
  if (cm == null) return '—';
  if (unit === 'ft') { const { ft, inch } = cmToFtIn(cm); return `${ft}′ ${inch}″`; }
  return `${numToText(cm)} см`;
}
