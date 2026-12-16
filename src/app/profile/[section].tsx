import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../components/Button';
import { ErrorText } from '../../components/Field';
import { SectionTitle } from '../../components/Options';
import { Screen, useContentWidth } from '../../components/Screen';
import {
  SECTIONS, STEPS, formFromProfile, hasErrors, isSectionId, payloadForFields, validateFields,
  type FieldKey, type FormErrors, type ProfileForm, type SectionId, type StepId,
} from '../../features/profile/form';
import { useProfile } from '../../features/profile/ProfileProvider';
import {
  BodyStep, EquipmentStep, GoalStep, IdentityStep, LevelStep, PlaceStep, ScheduleStep, UnitsBlock, type StepProps,
} from '../../features/profile/steps';
import { c } from '../../theme';
import { Glass, Press, T } from '../../ui';

export default function EditSection() {
  const { section } = useLocalSearchParams<{ section: string }>();
  if (!isSectionId(section)) return <Redirect href="/profile" />;
  return <EditForm id={section} />;
}

const STEP_VIEW: Record<Exclude<StepId, 'summary'>, (p: StepProps) => React.ReactElement> = {
  identity: IdentityStep, body: BodyStep, goal: GoalStep, level: LevelStep, place: PlaceStep, schedule: ScheduleStep, equipment: EquipmentStep,
};

function EditForm({ id }: { id: SectionId }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const w = useContentWidth();
  const { profile, save, stale } = useProfile();
  const def = SECTIONS[id];
  const initial = useMemo(() => formFromProfile(profile, { forOnboarding: false }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [form, setForm] = useState<ProfileForm>(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const dirty = useMemo(() => JSON.stringify(payloadForFields(form, def.fields)) !== JSON.stringify(payloadForFields(initial, def.fields)), [form, initial, def]);

  useEffect(() => {
    setErrors((prev) => {
      const keys = Object.keys(prev) as FieldKey[];
      return keys.length ? validateFields(form, keys) : prev;
    });
  }, [form]);

  const set = useCallback((patch: Partial<ProfileForm>) => { setForm((p) => ({ ...p, ...patch })); setError(null); }, []);

  const leave = useCallback(() => {
    if (!dirty || saved) { router.back(); return; }
    Alert.alert('Отменить изменения?', 'Несохранённые изменения будут потеряны.', [
      { text: 'Продолжить редактирование', style: 'cancel' },
      { text: 'Отменить', style: 'destructive', onPress: () => router.back() },
    ]);
  }, [dirty, saved, router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { leave(); return true; });
    return () => sub.remove();
  }, [leave]);

  const submit = async () => {
    const errs = validateFields(form, def.fields);
    if (hasErrors(errs)) { setErrors(errs); return; }
    setSaving(true); setError(null);
    // Сохраняются только поля этого раздела — остальные данные профиля не затрагиваются.
    const r = await save(payloadForFields(form, def.fields));
    setSaving(false);
    if (!r.ok) { setError(r.message); return; }
    setSaved(true);
    setTimeout(() => router.back(), 450);
  };

  const p: StepProps = { form, errors, set };
  return (
    <Screen artOpacity={0.2}>
      <View style={{ flex: 1, width: w, alignSelf: 'center', paddingTop: insets.top + 12 }}>
        <Animated.View entering={FadeInDown.duration(450)} style={s.header}>
          <Press label="Назад" onPress={leave}><Glass style={s.square}><Ionicons name="chevron-back" size={24} color={c.text} /></Glass></Press>
          <T medium style={{ fontSize: 18 }}>{def.title}</T>
          <View style={{ width: 58 }} />
        </Animated.View>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 22, paddingBottom: 24, gap: 28 }}>
            {id === 'units' ? (
              <Animated.View entering={FadeInDown.duration(450)} style={{ gap: 14 }}>
                <T style={{ color: c.muted }}>Значения хранятся в метрике, поэтому переключение единиц ничего не искажает.</T>
                <UnitsBlock form={form} set={set} />
              </Animated.View>
            ) : (
              def.steps.map((sid, i) => {
                const View_ = STEP_VIEW[sid as Exclude<StepId, 'summary'>];
                const meta = STEPS.find((x) => x.id === sid)!;
                return (
                  <Animated.View key={sid} entering={FadeInDown.delay(i * 90).duration(450)} style={{ gap: 14 }}>
                    {def.steps.length > 1 && <SectionTitle title={meta.title} />}
                    <View_ {...p} />
                  </Animated.View>
                );
              })
            )}
          </ScrollView>
          <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: insets.bottom + 14, gap: 8 }}>
            {stale && <ErrorText>Нет связи с сервером — сохранить изменения сейчас нельзя.</ErrorText>}
            <ErrorText>{error}</ErrorText>
            <PrimaryButton label={saved ? 'Сохранено' : 'Сохранить'} onPress={submit} loading={saving} disabled={!dirty || saved || stale} />
          </View>
        </KeyboardAvoidingView>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  square: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
