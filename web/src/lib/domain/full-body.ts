// @ts-nocheck — verbatim port of the preserved FitApp Full Body generator (src/training/fullBody.ts).
// Runtime logic intentionally kept identical to the React Native source.
// Генератор Full Body (3 тренировки в неделю). Чистый модуль: без React, без обращения к хранилищу.
//
// Конвейер:
//  1. Недельная потребность: каждая из 15 частей мышц получает минимум одно ПРЯМОЕ упражнение
//     (прямое = мышца указана в поле `part` каталога; косвенная нагрузка `ind` нигде не считается).
//  2. Приоритеты (до 3): дополнительное упражнение, ведущая позиция в одной из тренировок,
//     правило ног X/Y/Z при приоритете ног.
//  3. Добивка до 6–7 упражнений в тренировке «вторыми касаниями» по цели и стажу.
//  4. Распределение по трём дням (поиск с возвратом с жёсткими правилами).
//  5. Порядок внутри дня, подбор упражнений и подходов.
import type { Ex } from './exercises';
import { DAYS, GROUPS, Goal, Profile } from './model';

export type Kind = 'lead' | 'second' | 'pair' | 'base' | 'extra';
export type PlanEx = {
  name: string; part: string; eq: string; sets: number; reps: string; rest: number; indirect: string[];
  kind: Kind; // роль в программе: ведущий приоритет, второе касание приоритета, пара на ноги, базовое, добивка
};
export type PlanDay = { day: number; title: string; focus: string; exercises: PlanEx[]; minutes: number };
export type Plan = { days: PlanDay[]; notes: string[] };

const LEVEL = { beginner: 1, intermediate: 2, advanced: 3 } as const;
const HEADS = Object.values(GROUPS).flat();
const GROUP_OF: Record<string, string> = {};
for (const [g, hs] of Object.entries(GROUPS)) for (const h of hs) GROUP_OF[h] = g;
const LEGS = GROUPS['Ноги'];
const ARMS = GROUPS['Руки'];
const MAIN_GROUPS = ['Грудь', 'Спина', 'Плечи', 'Руки']; // прямая нагрузка минимум в двух тренировках
const GROUP_ORDER = ['Ноги', 'Руки', 'Спина', 'Плечи', 'Грудь'];

// Порядок неприоритетных упражнений внутри дня: крупные базовые — раньше, изоляция и уровень B — ближе к концу.
const ORDER = ['Середина груди', 'Широчайшие', 'Квадрицепсы', 'Верх груди', 'Средняя трапеция', 'Бицепс бедра', 'Ягодицы',
  'Средняя дельта', 'Задняя дельта', 'Низ груди', 'Передняя дельта', 'Верхняя трапеция', 'Бицепс', 'Трицепс', 'Икры'];

// Вторые касания (добивка до 6 упражнений в день): порядок зависит от цели.
const FILL: Record<Goal, string[]> = {
  muscle: ['Широчайшие', 'Середина груди', 'Квадрицепсы', 'Средняя дельта', 'Средняя трапеция', 'Бицепс', 'Трицепс'],
  strength: ['Середина груди', 'Квадрицепсы', 'Широчайшие', 'Средняя трапеция', 'Бицепс бедра', 'Верх груди', 'Ягодицы'],
  maintain: ['Середина груди', 'Широчайшие', 'Квадрицепсы', 'Средняя дельта', 'Средняя трапеция', 'Бицепс', 'Трицепс'],
  balanced: ['Середина груди', 'Широчайшие', 'Средняя дельта', 'Бицепс', 'Квадрицепсы', 'Трицепс', 'Средняя трапеция'],
};
// Сколько упражнений сверх обязательных цель «просит» (итог всегда в пределах 18–21 за неделю).
const FILL_N: Record<Goal, number> = { muscle: 3, balanced: 3, strength: 1, maintain: 0 };

type Expo = { id: number; head: string; kind: Kind; prio: number; iso: boolean; pin: number };
const ranked = (e: Expo) => e.kind === 'lead' || e.kind === 'second' || e.kind === 'pair';
const klass = (e: Expo) => (e.kind === 'lead' ? 0 : ranked(e) ? 1 : 2);

// Недельный набор «касаний» (упражнений) до распределения по дням.
function buildExposures(p: Profile, prios: string[], expLvl: number): { expos: Expo[]; total: number } {
  const legP = prios.filter((h) => LEGS.includes(h)), other = prios.filter((h) => !LEGS.includes(h));
  const expos: Expo[] = [];
  const add = (head: string, kind: Kind, prio: number, pin = -1, iso = false) => expos.push({ id: expos.length, head, kind, prio, iso, pin });
  // Дни: X — ноги первыми (если приоритет ног), Y — пара упражнений на ноги, Z — обычная нагрузка.
  const X = 0, Y = 1;
  const freeDays = legP.length ? [1, 2] : [0, 1, 2];
  const leadDay = (head: string) => (LEGS.includes(head) ? X : freeDays[other.indexOf(head) % freeDays.length]);

  for (const head of HEADS) {
    const pi = prios.indexOf(head);
    if (pi < 0) add(head, 'base', -1);
    else add(head, 'lead', pi, leadDay(head));
  }
  let extras = 0;
  for (const head of other) { add(head, 'second', prios.indexOf(head)); extras++; }
  if (legP.length === 1) { // базовое + изолирующее упражнение на приоритетную часть ног
    add(legP[0], 'pair', prios.indexOf(legP[0]), Y, false); add(legP[0], 'pair', prios.indexOf(legP[0]), Y, true); extras += 2;
  } else {
    for (const head of legP) { add(head, 'pair', prios.indexOf(head), Y); extras++; } // по упражнению на каждую приоритетную часть
  }

  const fillBase = Math.max(0, FILL_N[p.goal] - (expLvl === 1 ? 1 : 0));
  const total = Math.min(21, Math.max(18, HEADS.length + extras + fillBase));
  const need = total - HEADS.length - extras;
  const groupLoad = (h: string) => prios.filter((x) => GROUP_OF[x] === GROUP_OF[h]).length;
  const cands = FILL[p.goal].filter((h) => !prios.includes(h))
    .map((h, i) => ({ h, r: i + 4 * groupLoad(h) })).sort((a, b) => a.r - b.r).map((x) => x.h);
  for (const head of cands.slice(0, need)) add(head, 'extra', -1);
  return { expos, total };
}

// Распределение по дням: поиск с возвратом. relax: 0 — строго, 1 — без ограничения «приоритеты в первых трёх», 2 — ещё и без правила групп.
function assign(expos: Expo[], sizes: number[], relax: number): number[] | null {
  const n = expos.length, day = new Array<number>(n).fill(-1);
  const load = [0, 0, 0], top = [0, 0, 0];
  const heads = [new Set<string>(), new Set<string>(), new Set<string>()];
  const gc: Record<string, number>[] = [{}, {}, {}];
  const put = (i: number, d: number) => { const e = expos[i]; day[i] = d; load[d]++; if (ranked(e)) top[d]++; heads[d].add(e.head); gc[d][GROUP_OF[e.head]] = (gc[d][GROUP_OF[e.head]] ?? 0) + 1; };
  const drop = (i: number, d: number) => {
    const e = expos[i]; day[i] = -1; load[d]--; if (ranked(e)) top[d]--;
    // в день могут попасть два упражнения одной части только как закреплённая пара ног — её не снимаем
    if (!expos.some((o, j) => j !== i && day[j] === d && o.head === e.head)) heads[d].delete(e.head);
    gc[d][GROUP_OF[e.head]]--;
  };
  expos.forEach((e, i) => { if (e.pin >= 0) put(i, e.pin); });
  const free = expos.map((e, i) => i).filter((i) => expos[i].pin < 0)
    .sort((a, b) => GROUP_ORDER.indexOf(GROUP_OF[expos[a].head]) - GROUP_ORDER.indexOf(GROUP_OF[expos[b].head])
      || Number(expos[b].kind === 'second') - Number(expos[a].kind === 'second') || a - b);
  const groupOk = (g: string) => {
    if (g === 'Ноги') return [0, 1, 2].every((d) => (gc[d][g] ?? 0) > 0);
    if (relax >= 2 || !MAIN_GROUPS.includes(g)) return true;
    return [0, 1, 2].filter((d) => (gc[d][g] ?? 0) > 0).length >= 2;
  };
  const lastIdx: Record<string, number> = {};
  free.forEach((i, k) => { lastIdx[GROUP_OF[expos[i].head]] = k; });
  for (const g of Object.keys(GROUPS)) if (lastIdx[g] === undefined && !groupOk(g)) return null;

  let calls = 0;
  const rec = (k: number): boolean => {
    if (++calls > 300000) return false;
    if (k === free.length) return true;
    const i = free[k], e = expos[i], g = GROUP_OF[e.head];
    const cands = [0, 1, 2].filter((d) => load[d] < sizes[d] && !heads[d].has(e.head) && (relax >= 1 || !ranked(e) || top[d] < 3))
      .sort((a, b) => (gc[a][g] ?? 0) - (gc[b][g] ?? 0) || load[a] - load[b] || a - b);
    for (const d of cands) {
      put(i, d);
      if ((k !== lastIdx[g] || groupOk(g)) && rec(k + 1)) return true;
      drop(i, d);
    }
    return false;
  };
  return rec(0) ? day.slice() : null;
}

function sizesFor(expos: Expo[], total: number): number[] {
  const sizes = [6, 6, 6];
  const pinned = [0, 1, 2].map((d) => expos.filter((e) => e.pin === d).length);
  const order = [0, 1, 2].sort((a, b) => pinned[b] - pinned[a] || a - b);
  for (let k = 0; k < total - 18; k++) sizes[order[k]]++;
  return sizes;
}

function setsFor(e: Ex, kind: Kind, goal: Goal, lvl: number, age: number): number {
  if (ARMS.includes(e.part)) return 2; // бицепс и трицепс — всегда два подхода
  let s = e.main ? (goal === 'maintain' ? 3 : lvl >= 2 ? 4 : 3) : (goal === 'muscle' || goal === 'balanced' ? 3 : 2);
  if (lvl === 1) s = Math.min(s, 3);
  if (age < 16) return Math.min(s, 3);
  return Math.min(kind === 'lead' ? s + 1 : s, kind === 'lead' ? 5 : 4); // ведущий приоритет получает +1 подход
}

export function buildFullBody(p: Profile, catalog: Ex[]): Plan {
  const lvl = LEVEL[p.experience], notes: string[] = [];
  const prios = [...new Set(p.muscles)].filter((h) => HEADS.includes(h)).slice(0, 3);
  const { expos, total } = buildExposures(p, prios, lvl);
  const sizes = sizesFor(expos, total);

  let dayOf: number[] | null = null;
  for (const relax of [0, 1, 2]) {
    dayOf = assign(expos, sizes, relax);
    if (dayOf) {
      if (relax === 1) notes.push('Приоритеты не удалось уместить в первые три позиции дня.');
      if (relax === 2) notes.push('Не удалось соблюсти правило «основные группы минимум в два дня».');
      break;
    }
  }
  if (!dayOf) throw new Error('Не удалось распределить упражнения по тренировкам');

  // порядок внутри дня
  const key = (e: Expo) => [klass(e), klass(e) < 2 ? e.prio : ORDER.indexOf(e.head), e.id];
  const byDay = [0, 1, 2].map((d) => expos.filter((_, i) => dayOf![i] === d).sort((a, b) => {
    const ka = key(a), kb = key(b); return ka[0] - kb[0] || ka[1] - kb[1] || ka[2] - kb[2];
  }));

  // подбор упражнений: сначала ведущие приоритеты, затем вторые касания и пары, затем остальное
  const usedWeek = new Map<string, number>(), usedDay: Set<string>[] = [new Set(), new Set(), new Set()];
  const slots = byDay.flatMap((list, d) => list.map((e, pos) => ({ e, d, pos })))
    .sort((a, b) => klass(a.e) - klass(b.e) || a.d - b.d || a.pos - b.pos);
  const chosen = new Map<number, Ex>();
  for (const { e, d, pos } of slots) {
    const all = catalog.filter((x) => x.part === e.head);
    let pool = all.filter((x) => x.level <= lvl);
    if (!pool.length) { const m = Math.min(...all.map((x) => x.level)); pool = all.filter((x) => x.level === m); } // напр. «Низ груди» у новичка
    if (!pool.length) continue;
    const fresh = pool.filter((x) => !usedDay[d].has(x.name));
    const list = fresh.length ? fresh : pool;
    const preferMain = klass(e) < 2 || pos < (p.goal === 'strength' ? 4 : 2);
    const pick = list.map((x) => ({ x, i: catalog.indexOf(x) })).sort((a, b) =>
      (usedWeek.get(a.x.name) ?? 0) - (usedWeek.get(b.x.name) ?? 0)
      || (e.iso ? Number(a.x.main) - Number(b.x.main) : preferMain ? Number(b.x.main) - Number(a.x.main) || (lvl === 3 ? b.x.level - a.x.level : 0) : 0)
      || a.i - b.i)[0].x;
    chosen.set(e.id, pick);
    usedWeek.set(pick.name, (usedWeek.get(pick.name) ?? 0) + 1); usedDay[d].add(pick.name);
  }

  const days3 = [...p.days].sort((a, b) => a - b).slice(0, 3);
  const days: PlanDay[] = byDay.map((list, d) => {
    const exercises: PlanEx[] = [];
    for (const e of list) {
      const ex = chosen.get(e.id);
      if (!ex) { notes.push(`Нет упражнений для «${e.head}» при выбранном уровне`); continue; }
      const rest = ex.main ? (p.goal === 'strength' ? 150 : 120) : 75;
      exercises.push({ name: ex.name, part: e.head, eq: ex.eq, sets: setsFor(ex, e.kind, p.goal, lvl, p.age), reps: '6–10', rest, indirect: ex.ind, kind: e.kind });
    }
    const heads = [...new Set(list.filter(ranked).map((e) => e.head))];
    const min = exercises.reduce((t, x) => t + (x.sets * (40 + x.rest)) / 60, 8);
    const dd = days3[d] ?? d * 2;
    return { day: dd, title: DAYS[dd], focus: heads.length ? `Приоритет: ${heads.join(', ')}` : 'Full Body', exercises, minutes: Math.round(min / 5) * 5 };
  });
  return { days, notes };
}
