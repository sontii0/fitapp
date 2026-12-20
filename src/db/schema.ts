import { boolean, integer, jsonb, numeric, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Профиль — единственный пользователь локального профиля FitApp.
export const profiles = pgTable('profiles', {
  id: text('id').primaryKey().default('me'),
  name: text('name').notNull().default('Атлет'),
  nickname: text('nickname').notNull().default('athlete'),
  avatar: integer('avatar').notNull().default(0),
  age: integer('age').notNull().default(28),
  heightCm: integer('height_cm').notNull().default(180),
  weightKg: integer('weight_kg').notNull().default(78),
  goal: text('goal').notNull().default('balanced'),
  experience: text('experience').notNull().default('intermediate'),
  days: jsonb('days').$type<number[]>().notNull().default([0, 2, 4]),
  muscles: jsonb('muscles').$type<string[]>().notNull().default([]),
  kcalGoal: integer('kcal_goal').notNull().default(2400),
  onboarded: boolean('onboarded').notNull().default(true),
});

// Завершённые тренировки: упражнения и подходы хранятся как jsonb (составной документ).
export const sessions = pgTable('sessions', {
  id: serial('id').primaryKey(),
  date: text('date').notNull(),
  day: integer('day').notNull().default(0),
  title: text('title').notNull().default('Full Body'),
  focus: text('focus').notNull().default(''),
  durationMin: integer('duration_min').notNull().default(0),
  volumeKg: integer('volume_kg').notNull().default(0),
  exercises: jsonb('exercises')
    .$type<{ name: string; part: string; sets: { weight: number; reps: number }[] }[]>()
    .notNull().default([]),
  createdAt: timestamp('created_at').defaultNow(),
});

// Записи питания по приёмам пищи.
export const meals = pgTable('meals', {
  id: serial('id').primaryKey(),
  date: text('date').notNull(),
  slot: text('slot').notNull(),
  name: text('name').notNull(),
  kcal: integer('kcal').notNull().default(0),
  protein: integer('protein').notNull().default(0),
  carbs: integer('carbs').notNull().default(0),
  fat: integer('fat').notNull().default(0),
});

// Измерения тела: масса и обхваты.
export const measurements = pgTable('measurements', {
  id: serial('id').primaryKey(),
  date: text('date').notNull(),
  weightKg: numeric('weight_kg', { precision: 5, scale: 1 }),
  chestCm: numeric('chest_cm', { precision: 5, scale: 1 }),
  waistCm: numeric('waist_cm', { precision: 5, scale: 1 }),
  armCm: numeric('arm_cm', { precision: 5, scale: 1 }),
});

// Уведомления: единый источник для вкладки и будущих push.
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  category: text('category').notNull(), // training | nutrition | progress | coach | system
  title: text('title').notNull(),
  body: text('body').notNull(),
  href: text('href').notNull().default('/'),
  read: boolean('read').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Пользовательские настройки категорий уведомлений.
export const notifPrefs = pgTable('notif_prefs', {
  category: text('category').primaryKey(),
  enabled: boolean('enabled').notNull().default(true),
});

export type ProfileRow = typeof profiles.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type MealRow = typeof meals.$inferSelect;
export type NotificationRow = typeof notifications.$inferSelect;
