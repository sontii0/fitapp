// Shared serializable DTOs used by server components, server actions and client views.
// This module must stay free of server-only / database imports.

export type Goal = "muscle" | "strength" | "maintain" | "balanced";
export type Experience = "beginner" | "intermediate" | "advanced";

export type ProfileDTO = {
  id: string;
  name: string;
  nickname: string;
  avatar: number;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: Goal;
  experience: Experience;
  days: number[];
  muscles: string[];
  sleepHours: number;
  reduceMotion: boolean;
};

export type LoggedSet = { weight: number; reps: number; done: boolean };
export type LoggedExercise = { name: string; part: string; sets: LoggedSet[] };

export type SessionDTO = {
  id: number;
  slot: number;
  dayIndex: number;
  dayTitle: string;
  focus: string;
  minutes: number;
  status: "active" | "done";
  exercises: LoggedExercise[];
  doneSets: number;
  totalSets: number;
  totalVolume: number;
  startedAt: string | null;
  finishedAt: string | null;
};

export type FoodDTO = {
  id: number;
  entryDate: string;
  meal: string;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
};

export type WeightDTO = { id: number; measuredOn: string; kg: number };
export type BodyLogDTO = { id: number; kind: string; value: number; loggedOn: string };

export type NotifCategory =
  | "workout"
  | "nutrition"
  | "progress"
  | "coach"
  | "system"
  | "achievement";

export type NotifDTO = {
  id: number;
  category: NotifCategory;
  title: string;
  body: string;
  route: string;
  icon: string;
  isRead: boolean;
  createdAt: string;
};

export type NotifSettingsDTO = {
  workouts: boolean;
  nutrition: boolean;
  progress: boolean;
  coach: boolean;
  system: boolean;
};

export type ChatDTO = { id: number; role: "user" | "assistant"; content: string; createdAt: string };

export type AchievementDTO = {
  code: string;
  title: string;
  description: string;
  unlockedAt: string;
};

export type PR = { name: string; weight: number; reps: number; date: string; volume: number };
