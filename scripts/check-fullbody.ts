// Проверка генератора Full Body и миграции профиля. Запуск: npm run check:plan
// Использует только установленный TypeScript и Node, новых зависимостей нет.
import { CATALOG, buildPlan } from '../src/data/exercises';
import type { Plan } from '../src/data/exercises';
import { GROUPS, Goal, Experience, MUSCLES, Profile, normalizeProfile } from '../src/profile/model';

const LEGS = GROUPS['Ноги'], MAIN_GROUPS = ['Грудь', 'Спина', 'Плечи', 'Руки'], ARMS = GROUPS['Руки'];
const GOAL_LIST: Goal[] = ['muscle', 'strength', 'maintain', 'balanced'];
const EXP_LIST: Experience[] = ['beginner', 'intermediate', 'advanced'];
const groupOf = (h: string) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(h)) as string;

const errors: string[] = [];
const fail = (ctx: string, msg: string) => { if (errors.length < 40) errors.push(`${ctx}: ${msg}`); failures++; };
let failures = 0, plans = 0;

function check(p: Profile, plan: Plan) {
  const ctx = `${p.experience}/${p.goal}/age${p.age}/[${p.muscles.join(', ')}]`;
  plans++;
  const prios = [...new Set(p.muscles)].filter((h) => MUSCLES.includes(h)).slice(0, 3); // как в генераторе: неизвестные части (в т.ч. «Пресс») игнорируются
  const legP = prios.filter((h) => LEGS.includes(h)), other = prios.filter((h) => !LEGS.includes(h));
  if (plan.notes.length) fail(ctx, `есть предупреждения генератора: ${plan.notes.join(' | ')}`);
  if (plan.days.length !== 3) return fail(ctx, 'не три тренировки');
  let total = 0;
  plan.days.forEach((d, i) => {
    const ex = d.exercises, c = `${ctx} день${i + 1}`;
    total += ex.length;
    if (ex.length < 6 || ex.length > 7) fail(c, `упражнений ${ex.length}`);
    if (!ex.some((e) => LEGS.includes(e.part))) fail(c, 'нет ног');
    const names = ex.map((e) => e.name);
    if (new Set(names).size !== names.length) fail(c, 'повтор упражнения в тренировке');
    for (const e of ex) {
      const cat = CATALOG.find((x) => x.name === e.name);
      if (!cat) fail(c, `нет в каталоге: ${e.name}`);
      else {
        if (cat.part !== e.part) fail(c, `часть мышцы не совпадает с каталогом (косвенная нагрузка?): ${e.name}`);
        if (cat.level > LEVELS[p.experience] && !(e.part === 'Низ груди' && p.experience === 'beginner')) fail(c, `слишком сложное упражнение: ${e.name}`);
      }
      if (e.part === 'Пресс') fail(c, 'пресс в программе');
      if (e.reps !== '6–10') fail(c, `диапазон ${e.reps}`);
      if (!Number.isInteger(e.sets) || e.sets < 2 || e.sets > 5) fail(c, `подходов ${e.sets}`);
      if (ARMS.includes(e.part) && e.sets !== 2) fail(c, `руки: ${e.sets} подхода`);
      if (p.age < 16 && e.sets > 3) fail(c, 'подходов больше 3 при возрасте до 16');
      if (/дроп|drop/i.test(e.name)) fail(c, 'дроп-сет');
      if (e.part === 'Верхняя трапеция' && !/^Шраги/.test(e.name)) fail(c, `верхняя трапеция не шраги: ${e.name}`);
      if (e.part === 'Средняя трапеция' && /^Шраги/.test(e.name)) fail(c, 'шраги засчитаны как средняя трапеция');
    }
    // приоритетные позиции образуют начало тренировки и их не более трёх
    const rk = ex.map((e) => e.kind === 'lead' || e.kind === 'second' || e.kind === 'pair');
    const nr = rk.filter(Boolean).length;
    if (nr > 3) fail(c, `приоритетных позиций ${nr} > 3`);
    if (rk.slice(0, nr).some((x) => !x)) fail(c, 'приоритетные упражнения не в начале');
    const nl = ex.filter((e) => e.kind === 'lead').length;
    if (ex.slice(0, nl).some((e) => e.kind !== 'lead')) fail(c, 'ведущие приоритеты не на первых местах');
    if (d.focus !== 'Full Body' && !d.focus.startsWith('Приоритет: ')) fail(c, `заголовок: ${d.focus}`);
    if (nr === 0 && d.focus !== 'Full Body') fail(c, 'заголовок без приоритета');
  });
  if (total < 18 || total > 21) fail(ctx, `всего упражнений ${total}`);

  // каждая часть мышц — минимум одно прямое упражнение; основные группы минимум в двух днях
  for (const h of MUSCLES) if (!plan.days.some((d) => d.exercises.some((e) => e.part === h))) fail(ctx, `нет прямого упражнения: ${h}`);
  for (const g of MAIN_GROUPS) {
    const n = plan.days.filter((d) => d.exercises.some((e) => groupOf(e.part) === g)).length;
    if (n < 2) fail(ctx, `группа «${g}» только в ${n} дне`);
  }
  // приоритеты
  const find = (h: string, kind: string) => plan.days.flatMap((d, i) => d.exercises.map((e) => ({ e, i }))).filter((x) => x.e.part === h && x.e.kind === kind);
  const leadDays: number[] = [];
  for (const h of other) {
    const lead = find(h, 'lead'), sec = find(h, 'second');
    if (lead.length !== 1 || sec.length !== 1) fail(ctx, `приоритет ${h}: lead=${lead.length}, second=${sec.length}`);
    else if (lead[0].i === sec[0].i) fail(ctx, `приоритет ${h}: оба касания в один день`);
    if (lead[0]) leadDays.push(lead[0].i);
  }
  if (new Set(leadDays).size !== leadDays.length) fail(ctx, 'ведущие приоритеты в одном дне');
  if (legP.length) {
    const leadsDays = [...new Set(legP.flatMap((h) => find(h, 'lead').map((x) => x.i)))];
    const pairDays = [...new Set(legP.flatMap((h) => find(h, 'pair').map((x) => x.i)))];
    if (leadsDays.length !== 1) fail(ctx, 'ведущие ноги не в одном дне X');
    if (pairDays.length !== 1 || pairDays[0] === leadsDays[0]) fail(ctx, 'пара на ноги не в отдельном дне Y');
    const X = leadsDays[0], Y = pairDays[0], Z = [0, 1, 2].find((i) => i !== X && i !== Y) as number;
    const pairs = plan.days[Y].exercises.filter((e) => e.kind === 'pair');
    if (pairs.length < 2 || pairs.length !== Math.max(2, legP.length)) fail(ctx, `в дне Y упражнений-пары: ${pairs.length}`);
    if (legP.length === 1 && new Set(pairs.map((e) => e.name)).size !== 2) fail(ctx, 'пара на ноги: нужны два разных упражнения');
    if (plan.days[Z].exercises.some((e) => legP.includes(e.part))) fail(ctx, 'день Z содержит приоритетные ноги сверх обычного объёма');
    if (!plan.days[Z].exercises.some((e) => LEGS.includes(e.part))) fail(ctx, 'в дне Z нет ног');
    if (leadDays.includes(X)) fail(ctx, 'приоритет без ног ведёт в день X');
    for (const h of legP) if (plan.days[X].exercises.findIndex((e) => e.part === h && e.kind === 'lead') >= legP.length) fail(ctx, 'ноги не первыми в дне X');
  }
}
const LEVELS = { beginner: 1, intermediate: 2, advanced: 3 } as const;

// ---- матрица профилей: 3 стажа × 4 цели × все упорядоченные наборы приоритетов (0–3) ----
const sets: string[][] = [[]];
for (const a of MUSCLES) { sets.push([a]); for (const b of MUSCLES) if (b !== a) { sets.push([a, b]); for (const c of MUSCLES) if (c !== a && c !== b) sets.push([a, b, c]); } }
const base = { name: 't', nickname: 't', avatar: 0, age: 25, heightCm: 180, weightKg: 75, days: [0, 2, 4] };
for (const experience of EXP_LIST) for (const goal of GOAL_LIST) for (const m of sets) {
  const p: Profile = { ...base, experience, goal, muscles: m };
  const plan = buildPlan(p);
  check(p, plan);
}
// детерминированность и возраст до 16
for (const experience of EXP_LIST) for (const goal of GOAL_LIST) {
  const p: Profile = { ...base, experience, goal, muscles: ['Квадрицепсы', 'Верх груди', 'Задняя дельта'] };
  if (JSON.stringify(buildPlan(p)) !== JSON.stringify(buildPlan(p))) fail('determinism', `${experience}/${goal}`);
  const kid: Profile = { ...p, age: 15 }; check(kid, buildPlan(kid));
  const legacy = { ...p, muscles: ['Пресс', 'Квадрицепсы'] } as Profile; check(legacy, buildPlan(legacy)); // «Пресс» из старых данных не должен попасть в программу
}
// цель действительно влияет на программу
const probe = (goal: Goal) => buildPlan({ ...base, experience: 'intermediate', goal, muscles: [] }).days.flatMap((d) => d.exercises);
const vol = (g: Goal) => probe(g).reduce((t, e) => t + e.sets, 0), sig = (g: Goal) => JSON.stringify(probe(g).map((e) => e.name + e.sets));
if (!(vol('maintain') < vol('muscle'))) fail('цель', `объём maintain (${vol('maintain')}) не меньше muscle (${vol('muscle')})`);
if (new Set(GOAL_LIST.map(sig)).size !== 4) fail('цель', 'программы для разных целей совпадают');
// стаж влияет на сложность
const adv = new Set(buildPlan({ ...base, experience: 'advanced', goal: 'muscle', muscles: [] }).days.flatMap((d) => d.exercises.map((e) => e.name)));
const beg = new Set(buildPlan({ ...base, experience: 'beginner', goal: 'muscle', muscles: [] }).days.flatMap((d) => d.exercises.map((e) => e.name)));
if (JSON.stringify([...adv]) === JSON.stringify([...beg])) fail('стаж', 'программы новичка и опытного совпадают');

// ---- каталог ----
if (CATALOG.length !== 65) fail('каталог', `упражнений ${CATALOG.length}, ожидалось 65`);
if (new Set(CATALOG.map((e) => e.name)).size !== CATALOG.length) fail('каталог', 'повторяющиеся названия');
for (const h of MUSCLES) if (!CATALOG.some((e) => e.part === h)) fail('каталог', `нет упражнений на ${h}`);
for (const e of CATALOG) { // трапеции разделены: шраги только на верхнюю, остальное на среднюю
  if (/^Шраги/.test(e.name) !== (e.part === 'Верхняя трапеция')) fail('каталог', `трапеции перепутаны: ${e.name} → ${e.part}`);
}

// ---- миграция профиля ----
const legacy = { name: 'А', nickname: 'a_b', avatar: 3, age: 30, heightCm: 180, weightKg: 80, program: 'own', goal: 'hypertrophy', experience: 'intermediate', days: [4, 0, 2], muscles: ['Пресс', 'Середина спины', 'Бицепс', 'Бицепс', 'Неизвестно'], equipment: ['Кроссовер'] };
const mg = normalizeProfile(legacy);
if (!mg) fail('миграция', 'старый профиль не прочитан');
else {
  if (mg.goal !== 'muscle') fail('миграция', `цель ${mg.goal}`);
  if (JSON.stringify(mg.muscles) !== JSON.stringify(['Средняя трапеция', 'Бицепс'])) fail('миграция', `мышцы ${mg.muscles}`);
  if (JSON.stringify(mg.days) !== '[0,2,4]') fail('миграция', `дни ${mg.days}`);
  if ('program' in mg || 'equipment' in mg) fail('миграция', 'остались устаревшие поля');
  const again = normalizeProfile(JSON.parse(JSON.stringify(mg)));
  if (JSON.stringify(again) !== JSON.stringify(mg)) fail('миграция', 'повторная миграция меняет данные');
}
if (normalizeProfile({ ...legacy, goal: 'strength' })?.goal !== 'strength') fail('миграция', 'цель «сила» потеряна');
if (normalizeProfile({ ...legacy, goal: 'toString' }) !== null) fail('миграция', 'неизвестная цель принята');
if (normalizeProfile({ ...legacy, days: [1] })?.days.length !== 3) fail('миграция', 'дни не дополнены');
if (normalizeProfile(null) !== null || normalizeProfile('x') !== null || normalizeProfile({}) !== null) fail('миграция', 'мусор принят');
if (normalizeProfile({ ...legacy, muscles: 5 }) !== null) fail('миграция', 'muscles не массив принят');

// ---- примеры ----
const show = (p: Profile) => {
  const plan = buildPlan(p);
  console.log(`\n### ${p.experience} / ${p.goal} / приоритеты: ${p.muscles.join(', ') || 'нет'}`);
  plan.days.forEach((d, i) => { console.log(`  Тренировка ${i + 1} — ${d.focus} (${d.exercises.length} упр., ~${d.minutes} мин)`); d.exercises.forEach((e, k) => console.log(`    ${k + 1}. ${e.name} [${e.part}] ${e.sets}×${e.reps}`)); });
};
show({ ...base, experience: 'intermediate', goal: 'muscle', muscles: [] });
show({ ...base, experience: 'advanced', goal: 'strength', muscles: ['Верхняя трапеция', 'Квадрицепсы', 'Задняя дельта'] });
show({ ...base, experience: 'beginner', goal: 'balanced', muscles: ['Передняя дельта', 'Низ груди', 'Бицепс'] });
show({ ...base, experience: 'intermediate', goal: 'maintain', muscles: ['Бицепс бедра', 'Ягодицы', 'Средняя трапеция'] });

console.log(`\nПроверено программ: ${plans}; нарушений: ${failures}`);
if (failures) { errors.forEach((e) => console.log('  ✗ ' + e)); throw new Error(`Проверка не пройдена: ${failures} нарушений`);
}
console.log('Все проверки пройдены');
