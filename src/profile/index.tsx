import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type Profile = {
  name: string; nickname: string; avatar: number; program: 'own' | 'create';
  goal: 'strength' | 'hypertrophy'; experience: 'beginner' | 'intermediate' | 'advanced';
  sessions: number; days: number[]; muscles: string[]; equipment: string[];
};
export const STATUS = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' } as const;
export const GOALS = { strength: 'Сила', hypertrophy: 'Гипертрофия' } as const;
export const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const MUSCLES = ['Грудь', 'Спина', 'Плечи', 'Бицепс', 'Трицепс', 'Пресс', 'Квадрицепс', 'Бицепс бедра', 'Ягодицы', 'Икры'];
export const EQUIPMENT = ['Полный зал', 'Штанга', 'Гантели', 'Тренажёры', 'Турник и брусья', 'Резинки', 'Только свой вес'];

const KEY = 'fitapp.profile.v1';
function valid(p: any): p is Profile {
  return !!p && typeof p.name === 'string' && typeof p.nickname === 'string' && typeof p.avatar === 'number' && p.goal in GOALS
    && p.experience in STATUS && typeof p.sessions === 'number' && Array.isArray(p.days) && Array.isArray(p.muscles) && Array.isArray(p.equipment);
}

type Ctx = { profile: Profile | null; loading: boolean; save: (p: Profile) => Promise<void> };
const ProfileCtx = createContext<Ctx>({ profile: null, loading: true, save: async () => {} });
export const useProfile = () => useContext(ProfileCtx);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => { const p = raw ? JSON.parse(raw) : null; if (valid(p)) setProfile(p); }).catch(() => {}).finally(() => setLoading(false));
  }, []);
  const save = async (p: Profile) => { await AsyncStorage.setItem(KEY, JSON.stringify(p)); setProfile(p); };
  return <ProfileCtx.Provider value={{ profile, loading, save }}>{children}</ProfileCtx.Provider>;
}
