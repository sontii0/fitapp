import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { c } from '../../theme';
import { Glass, Press, T } from '../../ui';
import { Chip, OptionCard, Segmented, SectionTitle } from '../../components/Options';
import { ErrorText, FieldLabel, TextField, type InputRef } from '../../components/Field';
import {
  changeHeightUnit, changeWeightUnit, defaultEquipment, parseHeightCm, parseWeightKg, parseAge,
  type FormErrors, type ProfileForm, type StepId,
} from './form';
import {
  DAYS_OPTIONS, EQUIPMENT, EQUIPMENT_LABEL, GOALS, GOAL_INFO, LEVELS, LEVEL_INFO, MINUTES_OPTIONS, PLACES, PLACE_INFO,
  SEX_LABEL, type Equipment,
} from './types';
import { formatHeight, formatWeight, sanitizeDecimalInput, sanitizeIntInput } from './units';

export type StepProps = {
  form: ProfileForm;
  errors: FormErrors;
  set: (patch: Partial<ProfileForm>) => void;
};

const Group = ({ children, gap = 12 }: { children: ReactNode; gap?: number }) => <View style={{ gap }}>{children}</View>;

// ---------- Единицы измерения ----------
export function UnitsBlock({ form, set }: Pick<StepProps, 'form' | 'set'>) {
  return (
    <Group>
      <View style={{ gap: 6 }}>
        <FieldLabel label="Вес" />
        <Segmented label="Единицы веса" value={form.weightUnit} onChange={(v) => set(changeWeightUnit(form, v))}
          options={[{ value: 'kg', label: 'Килограммы' }, { value: 'lb', label: 'Фунты' }]} />
      </View>
      <View style={{ gap: 6 }}>
        <FieldLabel label="Рост" />
        <Segmented label="Единицы роста" value={form.heightUnit} onChange={(v) => set(changeHeightUnit(form, v))}
          options={[{ value: 'cm', label: 'Сантиметры' }, { value: 'ft', label: 'Футы и дюймы' }]} />
      </View>
      <View style={{ gap: 6 }}>
        <FieldLabel label="Расстояние" />
        <Segmented label="Единицы расстояния" value={form.distanceUnit} onChange={(v) => set({ distanceUnit: v })}
          options={[{ value: 'km', label: 'Километры' }, { value: 'mi', label: 'Мили' }]} />
      </View>
    </Group>
  );
}

// ---------- 1. Знакомство ----------
export function IdentityStep({ form, errors, set }: StepProps) {
  const age = useRef<InputRef>(null);
  return (
    <Group gap={22}>
      <Group>
        <SectionTitle title="Обязательно" />
        <TextField label="Имя" value={form.name} onChangeText={(name) => set({ name })} error={errors.name}
          placeholder="Как к тебе обращаться" autoCapitalize="words" autoComplete="given-name" textContentType="givenName"
          maxLength={40} returnKeyType="next" onSubmitEditing={() => age.current?.focus()} />
        <TextField label="Возраст" inputRef={age} value={form.age} onChangeText={(t) => set({ age: sanitizeIntInput(t) })}
          error={errors.age} placeholder="Полных лет" suffix="лет" keyboardType="number-pad" inputMode="numeric" maxLength={3} />
      </Group>
      <Group>
        <SectionTitle title="Необязательно" hint="Используется для более точных рекомендаций" />
        <FieldLabel label="Пол" optional />
        <Segmented label="Пол" value={form.sex ?? 'none'} onChange={(v) => set({ sex: v === 'none' ? null : v })}
          options={[{ value: 'male', label: SEX_LABEL.male }, { value: 'female', label: SEX_LABEL.female }, { value: 'none', label: 'Не указывать' }]} />
      </Group>
    </Group>
  );
}

// ---------- 2. Параметры тела ----------
export function BodyStep({ form, errors, set }: StepProps) {
  const weight = useRef<InputRef>(null);
  const inch = useRef<InputRef>(null);
  const target = useRef<InputRef>(null);
  const wUnit = form.weightUnit === 'lb' ? 'фунт.' : 'кг';
  return (
    <Group gap={22}>
      <Group>
        <SectionTitle title="Единицы измерения" hint="Данные хранятся в метрике — единицы можно менять в любой момент" />
        <UnitsBlock form={form} set={set} />
      </Group>
      <Group>
        <SectionTitle title="Обязательно" />
        {form.heightUnit === 'cm' ? (
          <TextField label="Рост" value={form.height} onChangeText={(t) => set({ height: sanitizeDecimalInput(t) })} error={errors.height}
            placeholder="170" suffix="см" keyboardType="decimal-pad" inputMode="decimal" returnKeyType="next" onSubmitEditing={() => weight.current?.focus()} />
        ) : (
          <View style={{ gap: 6 }}>
            <View style={styles.pair}>
              <View style={{ flex: 1 }}><TextField label="Рост" value={form.heightFt} onChangeText={(t) => set({ heightFt: sanitizeIntInput(t, 1) })}
                placeholder="5" suffix="фт" keyboardType="number-pad" inputMode="numeric" maxLength={1} returnKeyType="next" onSubmitEditing={() => inch.current?.focus()} /></View>
              <View style={{ flex: 1 }}><TextField label="Дюймы" inputRef={inch} value={form.heightIn} onChangeText={(t) => set({ heightIn: sanitizeIntInput(t, 2) })}
                placeholder="10" suffix="дюйм" keyboardType="number-pad" inputMode="numeric" maxLength={2} returnKeyType="next" onSubmitEditing={() => weight.current?.focus()} /></View>
            </View>
            <ErrorText>{errors.height}</ErrorText>
          </View>
        )}
        <TextField label="Текущий вес" inputRef={weight} value={form.weight} onChangeText={(t) => set({ weight: sanitizeDecimalInput(t) })} error={errors.weight}
          placeholder={form.weightUnit === 'lb' ? '154' : '70'} suffix={wUnit} keyboardType="decimal-pad" inputMode="decimal" returnKeyType="next"
          onSubmitEditing={() => target.current?.focus()} />
      </Group>
      <Group>
        <SectionTitle title="Необязательно" />
        <TextField label="Желаемый вес" optional inputRef={target} value={form.targetWeight} onChangeText={(t) => set({ targetWeight: sanitizeDecimalInput(t) })}
          error={errors.targetWeight} placeholder="Если есть цель по весу" suffix={wUnit} keyboardType="decimal-pad" inputMode="decimal" />
      </Group>
    </Group>
  );
}

// ---------- 3. Цель ----------
export function GoalStep({ form, errors, set }: StepProps) {
  return (
    <Group>
      {GOALS.map((g) => <OptionCard key={g} title={GOAL_INFO[g].title} hint={GOAL_INFO[g].hint} icon={GOAL_INFO[g].icon} selected={form.goal === g} onPress={() => set({ goal: g })} />)}
      <ErrorText>{errors.goal}</ErrorText>
    </Group>
  );
}

// ---------- 4. Уровень ----------
export function LevelStep({ form, errors, set }: StepProps) {
  return (
    <Group>
      {LEVELS.map((l) => <OptionCard key={l} title={LEVEL_INFO[l].title} hint={LEVEL_INFO[l].hint} icon={LEVEL_INFO[l].icon} selected={form.level === l} onPress={() => set({ level: l })} />)}
      <ErrorText>{errors.level}</ErrorText>
    </Group>
  );
}

// ---------- 5. Место ----------
export function PlaceStep({ form, errors, set }: StepProps) {
  return (
    <Group>
      {PLACES.map((p) => <OptionCard key={p} title={PLACE_INFO[p].title} hint={PLACE_INFO[p].hint} icon={PLACE_INFO[p].icon} selected={form.place === p}
        onPress={() => set({ place: p, ...(form.place !== p && form.equipment !== null && form.equipment.length === 0 ? { equipment: null } : {}) })} />)}
      <ErrorText>{errors.place}</ErrorText>
    </Group>
  );
}

// ---------- 6. Расписание ----------
export function ScheduleStep({ form, errors, set }: StepProps) {
  return (
    <Group gap={24}>
      <Group>
        <SectionTitle title="Тренировок в неделю" />
        <View style={styles.wrap}>
          {DAYS_OPTIONS.map((d) => <Chip key={d} label={String(d)} minWidth={48} selected={form.days === d} onPress={() => set({ days: d })} />)}
        </View>
        {form.days != null && form.days >= 6 && <T style={{ color: c.muted, fontSize: 13 }}>Не забывай про отдых: мышцам нужно время на восстановление.</T>}
        <ErrorText>{errors.days}</ErrorText>
      </Group>
      <Group>
        <SectionTitle title="Длительность тренировки" />
        <View style={styles.wrap}>
          {MINUTES_OPTIONS.map((m) => <Chip key={m} label={`${m} мин`} selected={form.minutes === m} onPress={() => set({ minutes: m })} />)}
        </View>
        <ErrorText>{errors.minutes}</ErrorText>
      </Group>
    </Group>
  );
}

// ---------- 7. Оборудование ----------
export function EquipmentStep({ form, set }: StepProps) {
  // Первый заход на шаг: подставляем разумный вариант по месту тренировок (зал — всё, дома — ничего).
  useEffect(() => { if (form.equipment === null) set({ equipment: defaultEquipment(form.place) }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sel = form.equipment ?? [];
  const toggle = (e: Equipment) => set({ equipment: sel.includes(e) ? sel.filter((x) => x !== e) : [...sel, e] });
  return (
    <Group gap={18}>
      <SectionTitle title="Необязательно" hint="Если ничего не выбрано, подберём упражнения с собственным весом" />
      <View style={styles.wrap}>
        {EQUIPMENT.map((e) => <Chip key={e} label={EQUIPMENT_LABEL[e]} selected={sel.includes(e)} onPress={() => toggle(e)} />)}
      </View>
      <View style={styles.quick}>
        <Press label="Выбрать всё" onPress={() => set({ equipment: [...EQUIPMENT] })} style={styles.quickBtn}><T style={{ fontSize: 14 }}>Выбрать всё</T></Press>
        <Press label="Только вес тела" onPress={() => set({ equipment: [] })} style={styles.quickBtn}><T style={{ fontSize: 14 }}>Только вес тела</T></Press>
      </View>
    </Group>
  );
}

// ---------- 8. Итог ----------
export function SummaryStep({ form, onEdit }: { form: ProfileForm; onEdit: (step: StepId) => void }) {
  const cm = parseHeightCm(form);
  const kg = parseWeightKg(form.weight, form.weightUnit);
  const tg = form.targetWeight.trim() ? parseWeightKg(form.targetWeight, form.weightUnit) : null;
  const rows: { step: StepId; label: string; value: string }[] = [
    { step: 'identity', label: 'Имя', value: form.name.trim() || '—' },
    { step: 'identity', label: 'Возраст', value: parseAge(form) != null ? `${form.age} лет` : '—' },
    { step: 'identity', label: 'Пол', value: form.sex ? SEX_LABEL[form.sex] : 'Не указан' },
    { step: 'body', label: 'Рост', value: formatHeight(cm, form.heightUnit) },
    { step: 'body', label: 'Вес', value: formatWeight(kg, form.weightUnit) },
    { step: 'body', label: 'Желаемый вес', value: tg != null ? formatWeight(tg, form.weightUnit) : 'Не указан' },
    { step: 'goal', label: 'Цель', value: form.goal ? GOAL_INFO[form.goal].title : '—' },
    { step: 'level', label: 'Уровень', value: form.level ? LEVEL_INFO[form.level].title : '—' },
    { step: 'place', label: 'Место', value: form.place ? PLACE_INFO[form.place].title : '—' },
    { step: 'schedule', label: 'Тренировок в неделю', value: form.days != null ? String(form.days) : '—' },
    { step: 'schedule', label: 'Длительность', value: form.minutes != null ? `${form.minutes} мин` : '—' },
    { step: 'equipment', label: 'Оборудование', value: form.equipment && form.equipment.length ? form.equipment.map((e) => EQUIPMENT_LABEL[e]).join(', ') : 'Только вес тела' },
  ];
  return (
    <Glass blur={0} style={{ backgroundColor: 'rgba(16,16,16,0.35)' }}>
      {rows.map((r, i) => (
        <Press key={r.label} label={`${r.label}: ${r.value}. Изменить`} onPress={() => onEdit(r.step)}>
          <View style={[styles.sumRow, i > 0 && styles.sumDivider]}>
            <T style={{ color: c.muted, flexShrink: 0 }}>{r.label}</T>
            <View style={styles.sumValue}>
              <T medium style={{ textAlign: 'right', flexShrink: 1 }}>{r.value}</T>
              <Ionicons name="create-outline" size={16} color={c.muted} />
            </View>
          </View>
        </Press>
      ))}
    </Glass>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quick: { flexDirection: 'row', gap: 10 },
  quickBtn: { paddingVertical: 10, paddingHorizontal: 14, minHeight: 44, justifyContent: 'center' },
  sumRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingVertical: 14, paddingHorizontal: 18 },
  sumDivider: { borderTopWidth: 1, borderColor: c.line },
  sumValue: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
});
