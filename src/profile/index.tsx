import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { normalizeProfile, Profile } from './model';

export * from './model';

const KEY = 'fitapp.profile.v2';

type Ctx = { profile: Profile | null; loading: boolean; save: (p: Profile) => Promise<void> };
const ProfileCtx = createContext<Ctx>({ profile: null, loading: true, save: async () => {} });
export const useProfile = () => useContext(ProfileCtx);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      let parsed: unknown = null;
      try { parsed = raw ? JSON.parse(raw) : null; } catch { parsed = null; }
      const p = normalizeProfile(parsed); // миграция старого формата (цель, оборудование, «Пресс»)
      if (!p) return;
      setProfile(p);
      const fresh = JSON.stringify(p);
      if (raw !== fresh) AsyncStorage.setItem(KEY, fresh).catch(() => {});
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);
  const save = async (p: Profile) => { await AsyncStorage.setItem(KEY, JSON.stringify(p)); setProfile(p); };
  return <ProfileCtx.Provider value={{ profile, loading, save }}>{children}</ProfileCtx.Provider>;
}
