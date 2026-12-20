import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { buildPlan } from '../data/exercises';
import { Plan } from '../training/fullBody';
import { normalizeProfile, Profile } from './model';

export * from './model';

const STATE_KEY = 'fitapp.state.v3';
const LEGACY_KEY = 'fitapp.profile.v2';
export type ActiveProgram = {
  version: 1;
  profile: Profile;
  plan: Plan;
  confirmedAt: string;
  source: 'user-confirmed' | 'legacy-snapshot';
};

type Ctx = {
  profile: Profile | null;
  activeProgram: ActiveProgram | null;
  loading: boolean;
  saveProfile: (profile: Profile) => Promise<void>;
  confirmProgram: (profile: Profile, plan: Plan) => Promise<void>;
};
const ProfileCtx = createContext<Ctx>({ profile: null, activeProgram: null, loading: true, saveProfile: async () => {}, confirmProgram: async () => {} });
export const useProfile = () => useContext(ProfileCtx);

function validPlan(raw: unknown): raw is Plan {
  if (!raw || typeof raw !== 'object') return false;
  const plan = raw as Partial<Plan>;
  return Array.isArray(plan.days) && plan.days.length === 3
    && plan.days.every((day) => day && Number.isInteger(day.day) && Array.isArray(day.exercises)
      && day.exercises.every((exercise) => exercise && typeof exercise.name === 'string' && typeof exercise.part === 'string'
        && Number.isFinite(exercise.sets) && typeof exercise.reps === 'string'))
    && Array.isArray(plan.notes);
}

function readProgram(raw: unknown): ActiveProgram | null {
  if (!raw || typeof raw !== 'object') return null;
  const value = raw as Record<string, unknown>;
  const profile = normalizeProfile(value.profile);
  if (value.version !== 1 || !profile || !validPlan(value.plan) || typeof value.confirmedAt !== 'string') return null;
  const source = value.source === 'user-confirmed' ? 'user-confirmed' : value.source === 'legacy-snapshot' ? 'legacy-snapshot' : null;
  if (!source) return null;
  return { version: 1, profile, plan: value.plan, confirmedAt: value.confirmedAt, source };
}

function currentState(profile: Profile, activeProgram: ActiveProgram | null) {
  return JSON.stringify({ version: 3, profile, activeProgram });
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeProgram, setActiveProgram] = useState<ActiveProgram | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const rawState = await AsyncStorage.getItem(STATE_KEY);
        if (rawState) {
          try {
            const parsed = JSON.parse(rawState) as Record<string, unknown>;
            const savedProfile = normalizeProfile(parsed.profile);
            const savedProgram = readProgram(parsed.activeProgram);
            if (savedProfile) {
              if (alive) { setProfile(savedProfile); setActiveProgram(savedProgram); }
              const normalizedState = currentState(savedProfile, savedProgram);
              if (normalizedState !== rawState) await AsyncStorage.setItem(STATE_KEY, normalizedState);
              return;
            }
          } catch { /* fall through to the compatible v2 profile key */ }
        }
        const legacyRaw = await AsyncStorage.getItem(LEGACY_KEY);
        let legacy: unknown = null;
        try { legacy = legacyRaw ? JSON.parse(legacyRaw) : null; } catch { legacy = null; }
        const savedProfile = normalizeProfile(legacy);
        if (!savedProfile) return;
        // Snapshot the exact plan legacy users already saw in the UI; do not generate a replacement later from edited settings.
        const snapshot: ActiveProgram = {
          version: 1, profile: savedProfile, plan: buildPlan(savedProfile), confirmedAt: new Date().toISOString(), source: 'legacy-snapshot',
        };
        if (alive) { setProfile(savedProfile); setActiveProgram(snapshot); }
        await AsyncStorage.setItem(STATE_KEY, currentState(savedProfile, snapshot));
      } catch { /* keep the local app usable; hydration failures are reflected by the empty onboarding state */ }
      finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, []);

  const saveProfile = async (nextProfile: Profile) => {
    await AsyncStorage.setItem(STATE_KEY, currentState(nextProfile, activeProgram));
    setProfile(nextProfile);
  };
  const confirmProgram = async (nextProfile: Profile, plan: Plan) => {
    const nextProgram: ActiveProgram = {
      version: 1, profile: nextProfile, plan, confirmedAt: new Date().toISOString(), source: 'user-confirmed',
    };
    // A single storage value commits profile + approved plan together, so a failed write cannot silently activate half an update.
    await AsyncStorage.setItem(STATE_KEY, currentState(nextProfile, nextProgram));
    setProfile(nextProfile);
    setActiveProgram(nextProgram);
  };
  return <ProfileCtx.Provider value={{ profile, activeProgram, loading, saveProfile, confirmProgram }}>{children}</ProfileCtx.Provider>;
}
