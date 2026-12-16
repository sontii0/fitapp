import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_FORM, SECTIONS, STEPS, changeHeightUnit, changeWeightUnit, firstInvalidStep, formFromProfile, hasErrors,
  parseHeightCm, parseWeightKg, payloadForFields, sanitizeForm, validateFields, type ProfileForm,
} from '../form';
import { cmToFtIn, formatHeight, formatWeight, kgToLb, lbToKg, parseDecimal, sanitizeDecimalInput, sanitizeIntInput } from '../units';
import type { ProfileRow } from '../types';

const valid: ProfileForm = {
  ...EMPTY_FORM, name: 'Анна-Мария', age: '28', sex: null, height: '172,5', weight: '61.3',
  goal: 'muscle', level: 'beginner', place: 'home', days: 3, minutes: 45, equipment: ['mat'],
};
const row = (o: Partial<ProfileRow> = {}): ProfileRow => ({
  id: 'u', display_name: null, age: null, sex: null, height_cm: null, weight_kg: null, target_weight_kg: null,
  goal: null, experience: null, location: null, workouts_per_week: null, session_minutes: null, equipment: [],
  weight_unit: 'kg', height_unit: 'cm', distance_unit: 'km', onboarding_completed_at: null,
  created_at: '', updated_at: '', ...o,
});

test('parseDecimal принимает запятую и точку, отвергает мусор', () => {
  assert.equal(parseDecimal('72,5'), 72.5); assert.equal(parseDecimal(' 72.5 '), 72.5);
  for (const bad of ['', 'abc', '7 2', '1e3', '-5', '5.', '.5', '5..5']) assert.ok(Number.isNaN(parseDecimal(bad)), bad);
});

test('фильтрация ввода', () => {
  assert.equal(sanitizeDecimalInput('7a2,55'), '72,5'); assert.equal(sanitizeDecimalInput(',5'), '5');
  assert.equal(sanitizeDecimalInput('1.2.3'), '1.2'); assert.equal(sanitizeIntInput('a1b2c3d4'), '123');
});

test('единицы: фунты ↔ кг без потери точности для пользователя', () => {
  for (const lb of [66, 99.5, 154.3, 180, 220.5, 300]) assert.equal(kgToLb(lbToKg(lb)), lb, `${lb} lb`);
  for (let cm = 100; cm <= 250; cm++) {
    const { ft, inch } = cmToFtIn(cm); assert.ok(inch >= 0 && inch <= 11); assert.ok(ft >= 3 && ft <= 8);
  }
  assert.equal(formatHeight(180.3, 'ft'), '5′ 11″'); assert.equal(formatHeight(180, 'cm'), '180 см');
  assert.equal(formatWeight(81.65, 'lb'), '180 фунт.'); assert.equal(formatWeight(null, 'kg'), '—');
});

test('валидация обязательных полей и границ', () => {
  assert.equal(hasErrors(validateFields(valid, STEPS.flatMap((s) => s.fields))), false);
  const e = validateFields(EMPTY_FORM, STEPS.flatMap((s) => s.fields));
  for (const k of ['name', 'age', 'height', 'weight', 'goal', 'level', 'place', 'days', 'minutes'] as const) assert.ok(e[k], k);
  for (const k of ['sex', 'targetWeight', 'equipment', 'units'] as const) assert.equal(e[k], undefined, `${k} необязателен`);
  const bad = (o: Partial<ProfileForm>, k: keyof ReturnType<typeof validateFields>) =>
    assert.ok(validateFields({ ...valid, ...o }, [k])[k], JSON.stringify(o));
  bad({ name: 'A' }, 'name'); bad({ name: '   ' }, 'name'); bad({ name: '12345' }, 'name'); bad({ name: 'x'.repeat(41) }, 'name');
  bad({ age: '15' }, 'age'); bad({ age: '101' }, 'age'); bad({ age: '2.5' }, 'age'); bad({ age: 'abc' }, 'age');
  bad({ height: '99' }, 'height'); bad({ height: '251' }, 'height'); bad({ height: 'x' }, 'height');
  bad({ weight: '29.9' }, 'weight'); bad({ weight: '300.1' }, 'weight'); bad({ targetWeight: '10' }, 'targetWeight');
  assert.equal(validateFields({ ...valid, age: '16' }, ['age']).age, undefined);
  assert.equal(validateFields({ ...valid, age: '100' }, ['age']).age, undefined);
});

test('рост в футах и вес в фунтах проверяются в пересчёте на метрику', () => {
  const ft: ProfileForm = { ...valid, heightUnit: 'ft', heightFt: '5', heightIn: '11' };
  assert.equal(parseHeightCm(ft), 180.3);
  assert.ok(validateFields({ ...ft, heightIn: '12' }, ['height']).height);
  assert.ok(validateFields({ ...ft, heightFt: '2' }, ['height']).height);
  assert.ok(validateFields({ ...ft, heightFt: '9', heightIn: '0' }, ['height']).height);
  assert.equal(parseHeightCm({ ...ft, heightIn: '' }), 152.4);
  assert.equal(parseWeightKg('180', 'lb'), 81.65); assert.equal(parseWeightKg('66', 'lb'), null); assert.equal(parseWeightKg('67', 'lb'), 30.39); assert.equal(parseWeightKg('661', 'lb'), 299.82); assert.equal(parseWeightKg('662', 'lb'), null);
  assert.match(validateFields({ ...valid, weightUnit: 'lb', weight: '10' }, ['weight']).weight!, /фунтов/);
});

test('смена единиц пересчитывает введённое и не теряет данные', () => {
  let f = changeWeightUnit({ ...valid, weight: '81.65', targetWeight: '75' }, 'lb');
  assert.equal(f.weight, '180'); assert.equal(f.targetWeight, '165.3');
  f = changeWeightUnit(f, 'kg'); assert.equal(f.weight, '81.65');
  assert.equal(changeWeightUnit({ ...valid, weight: 'abc' }, 'lb').weight, 'abc'); // невалидное не портим
  const h = changeHeightUnit({ ...valid, height: '180' }, 'ft'); assert.deepEqual([h.heightFt, h.heightIn], ['5', '11']);
  assert.equal(changeHeightUnit(h, 'cm').height, '180.3');
});

test('payload: только метрика и допустимые значения БД', () => {
  const p = payloadForFields({ ...valid, weightUnit: 'lb', weight: '180', heightUnit: 'ft', heightFt: '6', heightIn: '0' },
    STEPS.flatMap((s) => s.fields));
  assert.deepEqual(p, {
    display_name: 'Анна-Мария', age: 28, sex: null, weight_unit: 'lb', height_unit: 'ft', distance_unit: 'km',
    height_cm: 182.9, weight_kg: 81.65, target_weight_kg: null, goal: 'muscle', experience: 'beginner',
    location: 'home', workouts_per_week: 3, session_minutes: 45, equipment: ['mat'],
  });
  // частичное сохранение пропускает невалидное и не затирает уже сохранённое
  const part = payloadForFields({ ...valid, age: 'x', name: ' Ян ' }, ['name', 'age']);
  assert.deepEqual(part, { display_name: 'Ян' });
  assert.equal(payloadForFields({ ...valid, equipment: null }, ['equipment']).equipment, undefined);
});

test('разделы настроек сохраняют только свои поля', () => {
  const keys = (id: keyof typeof SECTIONS) => Object.keys(payloadForFields(valid, SECTIONS[id].fields)).sort();
  assert.deepEqual(keys('units'), ['distance_unit', 'height_unit', 'weight_unit']);
  assert.deepEqual(keys('goal'), ['experience', 'goal']);
  assert.ok(!keys('personal').includes('weight_kg'));
});

test('formFromProfile ↔ payload: круговой обход без потерь', () => {
  const src = row({ display_name: 'Олег', age: 41, sex: 'male', height_cm: 183.5, weight_kg: 90.45, target_weight_kg: 85,
    goal: 'strength', experience: 'advanced', location: 'gym', workouts_per_week: 5, session_minutes: 75,
    equipment: ['barbell', 'bench'], weight_unit: 'lb', height_unit: 'ft', onboarding_completed_at: 'x' });
  const f = formFromProfile(src, { forOnboarding: false });
  const p = payloadForFields(f, STEPS.flatMap((s) => s.fields));
  assert.equal(p.weight_kg, 90.45); assert.equal(p.target_weight_kg, 85);
  assert.ok(Math.abs(p.height_cm! - 183.5) <= 1.3); // футы/дюймы округляются до дюйма
  assert.deepEqual([p.goal, p.location, p.workouts_per_week, p.equipment], ['strength', 'gym', 5, ['barbell', 'bench']]);
  assert.equal(firstInvalidStep(f), -1, 'заполненный профиль проходит все шаги');
  assert.equal(firstInvalidStep({ ...f, level: null }), STEPS.findIndex((s) => s.id === 'level'));
});

test('анкета с сервера: частично заполненный профиль возобновляется с нужного шага', () => {
  const f = formFromProfile(row({ display_name: 'Ира', age: 30, height_cm: 168, weight_kg: 58 }), { forOnboarding: true });
  assert.equal(STEPS[firstInvalidStep(f)].id, 'goal'); assert.equal(f.equipment, null);
  assert.equal(formFromProfile(null, { forOnboarding: true }).name, '');
});

test('sanitizeForm отбрасывает мусор из хранилища', () => {
  assert.deepEqual(sanitizeForm(null), EMPTY_FORM); assert.deepEqual(sanitizeForm('x'), EMPTY_FORM);
  const s = sanitizeForm({ name: 5, goal: 'hax', place: 'gym', days: 9, minutes: 45, equipment: ['mat', 'rocket', 3], weightUnit: 'st', age: '1234567' });
  assert.equal(s.name, ''); assert.equal(s.goal, null); assert.equal(s.place, 'gym'); assert.equal(s.days, null);
  assert.equal(s.minutes, 45); assert.deepEqual(s.equipment, ['mat']); assert.equal(s.weightUnit, 'kg'); assert.equal(s.age.length, 3);
});
