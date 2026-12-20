// Наполнение локальной базы FitApp стартовым, реалистичным набором данных.
// Запуск: node scripts/seed.mjs (после npx drizzle-kit push)
import pg from "pg";

const url = process.env.DATABASE_URL || "postgresql://postgres:postgres@127.0.0.1:5432/app_db";
const client = new pg.Client({ connectionString: url });
await client.connect();

const iso = (d) => d.toISOString().slice(0, 10);
const today = new Date();
const dayIdx = (d) => (d.getDay() + 6) % 7; // 0 = Пн

// ——— Профиль ———
await client.query(`TRUNCATE profiles, sessions, meals, measurements, notifications, notif_prefs RESTART IDENTITY CASCADE`);
await client.query(
  `INSERT INTO profiles (id, name, nickname, avatar, age, height_cm, weight_kg, goal, experience, days, muscles, kcal_goal, onboarded)
   VALUES ('me', 'Алексей Воронов', 'voron', 2, 29, 183, 84, 'muscle', 'intermediate', $1, $2, 2650, true)`,
  [
    JSON.stringify([0, 2, 4]),
    JSON.stringify(["Середина груди", "Широчайшие", "Квадрицепсы"]),
  ],
);

// ——— Тренировки: 9 недель по 3 занятия ———
const focusPool = [
  "Приоритет: Середина груди, Широчайшие",
  "Приоритет: Квадрицепсы, Середина груди",
  "Приоритет: Широчайшие, Квадрицепсы",
];
const exPool = [
  { name: "Жим штанги лёжа", part: "Середина груди", base: 80 },
  { name: "Тяга верхнего блока", part: "Широчайшие", base: 65 },
  { name: "Приседания со штангой", part: "Квадриципсы", base: 95 },
  { name: "Жим гантелей сидя", part: "Передняя дельта", base: 26 },
  { name: "Тяга гантели одной рукой", part: "Средняя трапеция", base: 34 },
  { name: "Разгибания рук на блоке", part: "Трицепс", base: 28 },
];
const volumeTrend = (w) => 6200 + w * 190; // неделя за неделей растёт

let sid = 0;
for (let w = 9; w >= 0; w--) {
  for (const slot of [0, 2, 4]) {
    const d = new Date(today);
    d.setDate(d.getDate() - w * 7 + (slot - dayIdx(today)));
    if (d > today) continue;
    const exercises = exPool.slice(0, 4 + (sid % 3)).map((e, i) => ({
      name: e.name,
      part: e.part,
      sets: Array.from({ length: 3 + ((sid + i) % 2) }, (_, k) => ({
        weight: Math.round(e.base * (1 + (9 - w) * 0.012) + k * 2),
        reps: 6 + ((i + k + sid) % 5),
      })),
    }));
    const volume = Math.round(volumeTrend(9 - w) + ((sid * 137) % 700));
    await client.query(
      `INSERT INTO sessions (date, day, title, focus, duration_min, volume_kg, exercises, created_at)
       VALUES ($1, $2, 'Full Body', $3, $4, $5, $6, $7)`,
      [
        iso(d),
        slot,
        focusPool[sid % 3],
        52 + ((sid * 7) % 18),
        volume,
        JSON.stringify(exercises),
        new Date(d.getTime() + 18 * 3600 * 1000),
      ],
    );
    sid++;
  }
}

// ——— Питание: сегодня + 13 прошедших дней ———
const foods = [
  ["Овсянка с яйцами", "Завтрак", 520, 28, 62, 16],
  ["Куриная грудка с рисом", "Обед", 720, 58, 74, 12],
  ["Творог 5%", "Перекус", 310, 27, 8, 18],
  ["Лосось с киноа", "Ужина", 640, 46, 44, 24],
  ["Протейновый коктейль", "Перекус", 190, 27, 6, 3],
  ["Гречка с говядиной", "Обед", 680, 48, 70, 18],
  ["Греческий салат", "Ужина", 420, 18, 22, 28],
  ["Банан и арахисовая паста", "Перекус", 340, 9, 38, 17],
];
for (let back = 13; back >= 0; back--) {
  const d = new Date(today);
  d.setDate(d.getDate() - back);
  const date = iso(d);
  const picks = back === 0 ? foods.slice(0, 4) : foods.filter((_, i) => (i + back) % 3 !== 0);
  for (const [name, slot, kcal, p, c, f] of picks) {
    await client.query(
      `INSERT INTO meals (date, slot, name, kcal, protein, carbs, fat) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [date, slot, name, kcal, p, c, f],
    );
  }
}

// ——— Измерения: раз в неделю, с лёгкой динамикой ———
for (let w = 10; w >= 0; w--) {
  const d = new Date(today);
  d.setDate(d.getDate() - w * 7 - 1);
  await client.query(`INSERT INTO measurements (date, weight_kg, chest_cm, waist_cm, arm_cm) VALUES ($1,$2,$3,$4,$5)`, [
    iso(d),
    (82.4 + (10 - w) * 0.18).toFixed(1),
    (102 + (10 - w) * 0.35).toFixed(1),
    (84 - (10 - w) * 0.28).toFixed(1),
    (37 + (10 - w) * 0.12).toFixed(1),
  ]);
}

// ——— Уведомления: только реальные события ———
const ago = (h) => new Date(Date.now() - h * 3600 * 1000);
const notes = [
  ["training", "Тренировка завершена", "Full Body · 58 мин · 7 420 кг совокупного объёма. Подходы записаны.", "/progress", false, 3],
  ["coach", "AI-тренер: план на неделю", "Ваш объём вырос на 6%. Предлагаю оставить веса и добавить 1 подход в жиме.", "/coach", false, 6],
  ["progress", "Новый личный рекорд", "Жим штанги лёжа — 92,5 кг × 6. Прошлый рекорд: 90 кг.", "/progress", false, 20],
  ["nutrition", "Белок закрыт на 92%", "До цели 18 г белка — один приём пищи. Ужин: лосось с киноа.", "/nutrition", false, 26],
  ["training", "Напоминание о тренировке", "Сегодня Full Body. Начните в удобное время — окно до 21:00.", "/workouts", true, 30],
  ["system", "Синхронизация завершена", "14 тренировок и 112 записей питания сохранены локально.", "/", true, 48],
  ["progress", "Вес: +1,4 кг за 10 недель", "Динамика в пределах целевого темпа набора.", "/progress", true, 74],
  ["coach", "AI-тренер: восстановление", "Сон и нагрузка в норме. Следующая сессия — квадрицепсы и грудь.", "/coach", true, 96],
  ["nutrition", "Напоминание о приёме пищи", "Прошло 4 часа после обеда. Белок дня: 118 из 165 г.", "/nutrition", true, 120],
  ["system", "Обновление FitApp", "Добавлена вкладка уведомлений и настройки категорий.", "/", true, 150],
];
for (const [category, title, body, href, read, hours] of notes) {
  await client.query(
    `INSERT INTO notifications (category, title, body, href, read, created_at) VALUES ($1,$2,$3,$4,$5,$6)`,
    [category, title, body, href, read, ago(hours)],
  );
}

for (const category of ["training", "nutrition", "progress", "coach", "system"]) {
  await client.query(`INSERT INTO notif_prefs (category, enabled) VALUES ($1, true) ON CONFLICT DO NOTHING`, [category]);
}

const { rows } = await client.query("SELECT (SELECT count(*) FROM sessions) s, (SELECT count(*) FROM meals) m, (SELECT count(*) FROM notifications) n");
console.log("seed ok", rows[0]);
await client.end();
