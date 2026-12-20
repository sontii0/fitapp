import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { LoggedExercise } from "@/lib/types";

// FitApp — single coherent schema for the premium web/fullstack build.
// The product is single-user-local by design in this environment; every row
// still carries user_id so the model maps 1:1 onto the Supabase RLS schema
// (see .ref/supabase/02_full_schema.sql) when auth is introduced.

export const profiles = pgTable("profiles", {
  id: text("id").primaryKey().default("me"),
  name: text("name").notNull().default("Тест"),
  nickname: text("nickname").notNull().default("test"),
  avatar: integer("avatar").notNull().default(0),
  age: integer("age").notNull().default(26),
  heightCm: numeric("height_cm", { precision: 5, scale: 1 }).notNull().default("180"),
  weightKg: numeric("weight_kg", { precision: 5, scale: 1 }).notNull().default("80"),
  goal: text("goal").notNull().default("muscle"),
  experience: text("experience").notNull().default("intermediate"),
  days: jsonb("days")
    .$type<number[]>()
    .notNull()
    .default(sql`'[0,2,4]'::jsonb`),
  muscles: jsonb("muscles")
    .$type<string[]>()
    .notNull()
    .default(sql`'["Середина груди","Широчайшие","Квадрицепсы"]'::jsonb`),
  sleepHours: numeric("sleep_hours", { precision: 3, scale: 1 }).notNull().default("7.5"),
  reduceMotion: boolean("reduce_motion").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workoutSessions = pgTable(
  "workout_sessions",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().default("me"),
    slot: integer("slot").notNull().default(0),
    dayIndex: integer("day_index").notNull().default(0),
    dayTitle: text("day_title").notNull().default("Пн"),
    focus: text("focus").notNull().default("Full Body"),
    minutes: integer("minutes").notNull().default(45),
    status: text("status").notNull().default("active"), // active | done
    exercises: jsonb("exercises")
      .$type<LoggedExercise[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    doneSets: integer("done_sets").notNull().default(0),
    totalSets: integer("total_sets").notNull().default(0),
    totalVolume: numeric("total_volume", { precision: 12, scale: 1 }).notNull().default("0"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("sessions_user_status_idx").on(t.userId, t.status)]
);

export const foodEntries = pgTable(
  "food_entries",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().default("me"),
    entryDate: date("entry_date").notNull(),
    meal: text("meal").notNull().default("Обед"),
    name: text("name").notNull(),
    grams: integer("grams").notNull().default(100),
    kcal: numeric("kcal", { precision: 8, scale: 1 }).notNull().default("0"),
    protein: numeric("protein", { precision: 7, scale: 1 }).notNull().default("0"),
    fat: numeric("fat", { precision: 7, scale: 1 }).notNull().default("0"),
    carbs: numeric("carbs", { precision: 7, scale: 1 }).notNull().default("0"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("food_user_date_idx").on(t.userId, t.entryDate)]
);

export const weightEntries = pgTable(
  "weight_entries",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().default("me"),
    measuredOn: date("measured_on").notNull(),
    kg: numeric("kg", { precision: 5, scale: 1 }).notNull(),
  },
  (t) => [uniqueIndex("weight_user_date_uq").on(t.userId, t.measuredOn)]
);

export const bodyLogs = pgTable(
  "body_logs",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().default("me"),
    kind: text("kind").notNull(), // chest | biceps | waist | thigh | shoulders
    value: numeric("value", { precision: 5, scale: 1 }).notNull(),
    loggedOn: date("logged_on").notNull(),
  },
  (t) => [index("body_user_kind_idx").on(t.userId, t.kind)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().default("me"),
    category: text("category").notNull().default("system"),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    route: text("route").notNull().default("/"),
    icon: text("icon").notNull().default("bell"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notif_user_read_idx").on(t.userId, t.isRead)]
);

export const notificationSettings = pgTable("notification_settings", {
  userId: text("user_id").primaryKey().default("me"),
  workouts: boolean("workouts").notNull().default(true),
  nutrition: boolean("nutrition").notNull().default(true),
  progress: boolean("progress").notNull().default(true),
  coach: boolean("coach").notNull().default(true),
  system: boolean("system").notNull().default(true),
});

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull().default("me"),
    role: text("role").notNull(), // user | assistant
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("chat_user_idx").on(t.userId)]
);

export const achievements = pgTable("achievements", {
  code: text("code").primaryKey(),
  userId: text("user_id").notNull().default("me"),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  unlockedAt: timestamp("unlocked_at", { withTimezone: true }).notNull().defaultNow(),
});
