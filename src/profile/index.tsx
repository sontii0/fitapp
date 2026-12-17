import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type Profile = {
  name: string; nickname: string; avatar: number; age: number; heightCm: number; weightKg: number; program: 'own' | 'create';
  goal: 'strength' | 'hypertrophy'; experience: 'beginner' | 'intermediate' | 'advanced';
  days: number[]; muscles: string[]; equipment: string[];
};
export const STATUS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' } as const;
export const GOALS = { strength: 'Сила', hypertrophy: 'Гипертрофия' } as const;
export const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
// Приоритеты выбираются по частям мышц: у них разные функции и разные упражнения.
export const GROUPS: Record<string, string[]> = {
  Грудь: ['Верх груди', 'Середина груди', 'Низ груди'], Спина: ['Широчайшие', 'Верхняя трапеция', 'Средняя трапеция'],
  Плечи: ['Передняя дельта', 'Средняя дельта', 'Задняя дельта'], Руки: ['Бицепс', 'Трицепс'],
  Ноги: ['Квадрицепсы', 'Бицепс бедра', 'Ягодицы', 'Икры'], Корпус: ['Пресс'],
};
export const MUSCLES = Object.values(GROUPS).flat();
export const EQUIPMENT = ['Свободные веса', 'Тренажёры', 'Кроссовер'];

const KEY = 'fitapp.profile.v2';
function valid(p: any): p is Profile {
  return !!p && typeof p.name === 'string' && typeof p.nickname === 'string' && typeof p.avatar === 'number' && typeof p.age === 'number' && typeof p.heightCm === 'number' && typeof p.weightKg === 'number' && p.goal in GOALS
    && p.experience in STATUS && Array.isArray(p.days) && Array.isArray(p.muscles) && Array.isArray(p.equipment);
}

type Ctx = { profile: Profile | null; loading: boolean; save: (p: Profile) => Promise<void> };
const ProfileCtx = createContext<Ctx>({ profile: null, loading: true, save: async () => {} });
export const useProfile = () => useContext(ProfileCtx);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => { const p = raw ? JSON.parse(raw) : null; if (valid(p)) setProfile({ ...p, muscles: p.muscles.map((m) => (m === 'Середина спины' ? 'Средняя трапеция' : m)) }); }).catch(() => {}).finally(() => setLoading(false));
  }, []);
  const save = async (p: Profile) => { await AsyncStorage.setItem(KEY, JSON.stringify(p)); setProfile(p); };
  return <ProfileCtx.Provider value={{ profile, loading, save }}>{children}</ProfileCtx.Provider>;
}
