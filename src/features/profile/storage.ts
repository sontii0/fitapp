// Локальное хранение: черновик анкеты (чтобы ничего не терять при перезапуске) и кэш профиля (для старта без сети).
// Все ключи привязаны к id пользователя — данные одного аккаунта не попадают в другой.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { sanitizeForm, type ProfileForm } from './form';
import type { ProfileRow } from './types';

const draftKey = (uid: string) => `fitapp:onboarding-draft:v1:${uid}`;
const cacheKey = (uid: string) => `fitapp:profile-cache:v1:${uid}`;

export type Draft = { step: number; form: ProfileForm };

export async function saveDraft(uid: string, d: Draft) {
  try { await AsyncStorage.setItem(draftKey(uid), JSON.stringify(d)); } catch { /* память переполнена — не критично */ }
}
export async function loadDraft(uid: string): Promise<Draft | null> {
  try {
    const raw = await AsyncStorage.getItem(draftKey(uid));
    if (!raw) return null;
    const j = JSON.parse(raw) as { step?: unknown; form?: unknown };
    const step = typeof j.step === 'number' && Number.isInteger(j.step) && j.step >= 0 ? j.step : 0;
    return { step, form: sanitizeForm(j.form) };
  } catch { return null; }
}
export async function clearDraft(uid: string) { try { await AsyncStorage.removeItem(draftKey(uid)); } catch {} }

export async function saveProfileCache(p: ProfileRow) {
  try { await AsyncStorage.setItem(cacheKey(p.id), JSON.stringify(p)); } catch {}
}
export async function loadProfileCache(uid: string): Promise<ProfileRow | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(uid));
    if (!raw) return null;
    const p = JSON.parse(raw) as ProfileRow;
    return p && p.id === uid ? { ...p, equipment: Array.isArray(p.equipment) ? p.equipment : [] } : null;
  } catch { return null; }
}
export async function clearUserData(uid: string) {
  try { await AsyncStorage.multiRemove([draftKey(uid), cacheKey(uid)]); } catch {}
}
