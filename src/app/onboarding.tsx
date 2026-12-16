import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton, TextButton } from '../components/Button';
import { ErrorText } from '../components/Field';
import { Screen, useContentWidth } from '../components/Screen';
import { StepProgress } from '../components/StepProgress';
import { StepTransition } from '../components/StepTransition';
import { useAuth } from '../features/auth/AuthProvider';
import {
  EMPTY_FORM, STEPS, firstInvalidStep, formFromProfile, hasErrors, payloadForFields, validateFields,
  type FieldKey, type FormErrors, type ProfileForm, type StepId,
} from '../features/profile/form';
import { useProfile } from '../features/profile/ProfileProvider';
import { clearDraft, loadDraft, saveDraft } from '../features/profile/storage';
import {
  BodyStep, EquipmentStep, GoalStep, IdentityStep, LevelStep, PlaceStep, ScheduleStep, SummaryStep, type StepProps,
} from '../features/profile/steps';
import { c } from '../theme';
import { Glass, Press, T } from '../ui';

const stepIndex = (id: StepId) => STEPS.findIndex((s) => s.id === id);

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const w = useContentWidth();
  const { user, signOut } = useAuth();
  const { profile, save } = useProfile();
  const uid = user?.id ?? '';

  const [ready, setReady] = useState(false);
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const latest = useRef({ form, step });
  latest.current = { form, step };

  // 1. Восстановление: локальный черновик (новее) → иначе данные из Supabase → иначе пустая анкета.
  useEffect(() => {
    let alive = true;
    (async () => {
      const draft = uid ? await loadDraft(uid) : null;
      if (!alive) return;
      if (draft) {
        setForm(draft.form);
        setStep(Math.min(draft.step, STEPS.length - 1));
      } else {
        const f = formFromProfile(profile, { forOnboarding: true });
        setForm(f);
        const bad = firstInvalidStep(f);
        setStep(bad === -1 ? STEPS.length - 1 : bad);
      }
      setReady(true);
    })();
    return () => { alive = false; };
    // Восстанавливаем один раз при открытии экрана.
  }, [uid]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2. Автосохранение черновика: с задержкой при вводе и сразу при уходе приложения в фон.
  useEffect(() => {
    if (!ready || !uid) return;
    const t = setTimeout(() => void saveDraft(uid, { step, form }), 350);
    return () => clearTimeout(t);
  }, [form, step, ready, uid]);
  useEffect(() => {
    if (!ready || !uid) return;
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') void saveDraft(uid, latest.current);
    });
    return () => sub.remove();
  }, [ready, uid]);

  // 3. Живая перепроверка только тех полей, где уже показана ошибка.
  useEffect(() => {
    setErrors((prev) => {
      const keys = Object.keys(prev) as FieldKey[];
      return keys.length ? validateFields(form, keys) : prev;
    });
  }, [form]);

  const set = useCallback((patch: Partial<ProfileForm>) => { setForm((p) => ({ ...p, ...patch })); setSaveError(null); }, []);

  const goTo = useCallback((i: number) => { setErrors({}); setSaveError(null); setStep(i); }, []);
  const back = useCallback(() => { if (latest.current.step > 0) goTo(latest.current.step - 1); }, [goTo]);

  // Аппаратная кнопка «Назад» возвращает на предыдущий шаг, а не закрывает приложение.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (latest.current.step > 0) { goTo(latest.current.step - 1); return true; }
      return false;
    });
    return () => sub.remove();
  }, [goTo]);

  const next = () => {
    const def = STEPS[step];
    const errs = validateFields(form, def.fields);
    if (hasErrors(errs)) { setErrors(errs); return; }
    // Фоновое сохранение шага в Supabase: прогресс не пропадёт даже при переустановке. Ошибки сети не блокируют заполнение —
    // итоговое сохранение всё равно отправит все данные.
    void save(payloadForFields(form, def.fields));
    goTo(step + 1);
  };

  const skipEquipment = () => {
    set({ equipment: form.equipment ?? [] });
    goTo(step + 1);
  };

  const finish = async () => {
    const bad = firstInvalidStep(form);
    if (bad !== -1) { setStep(bad); setErrors(validateFields(form, STEPS[bad].fields)); return; }
    setSaving(true); setSaveError(null);
    const r = await save({
      ...payloadForFields(form, STEPS.flatMap((s) => s.fields)),
      equipment: form.equipment ?? [],
      onboarding_completed_at: new Date().toISOString(),
    });
    setSaving(false);
    if (!r.ok) { setSaveError(r.message); return; } // данные остаются в черновике — ничего не теряется
    await clearDraft(uid);
    // Дальше маршрутизация сама откроет главный экран: профиль помечен завершённым.
  };

  const confirmSignOut = () => Alert.alert('Выйти из аккаунта?', 'Несохранённые данные анкеты на этом устройстве будут удалены.', [
    { text: 'Отмена', style: 'cancel' },
    { text: 'Выйти', style: 'destructive', onPress: () => void signOut() },
  ]);

  const def = STEPS[step];
  const isSummary = def.id === 'summary';
  const isEquipment = def.id === 'equipment';

  const renderStep = (i: number) => {
    const d = STEPS[i];
    const p: StepProps = { form, errors, set };
    return (
      <View style={{ gap: 22 }}>
        <View style={{ gap: 8 }}>
          <T style={{ fontSize: Math.min(w * 0.085, 38), lineHeight: Math.min(w * 0.105, 46) }}>{d.title}</T>
          <T style={{ color: c.muted, fontSize: 16 }}>{d.subtitle}</T>
          {d.id !== 'summary' && (
            <View style={[s.badge, d.hasRequired ? s.badgeReq : s.badgeOpt]}>
              <T style={{ fontSize: 12, color: d.hasRequired ? c.lime : c.muted }}>{d.hasRequired ? 'Есть обязательные поля' : 'Необязательный шаг'}</T>
            </View>
          )}
        </View>
        {d.id === 'identity' && <IdentityStep {...p} />}
        {d.id === 'body' && <BodyStep {...p} />}
        {d.id === 'goal' && <GoalStep {...p} />}
        {d.id === 'level' && <LevelStep {...p} />}
        {d.id === 'place' && <PlaceStep {...p} />}
        {d.id === 'schedule' && <ScheduleStep {...p} />}
        {d.id === 'equipment' && <EquipmentStep {...p} />}
        {d.id === 'summary' && <SummaryStep form={form} onEdit={(id) => goTo(stepIndex(id))} />}
      </View>
    );
  };

  return (
    <Screen artOpacity={0.22}>
      <View style={{ flex: 1, width: w, alignSelf: 'center', paddingTop: insets.top + 8 }}>
        <Animated.View entering={FadeInDown.duration(500)} style={[s.top, { paddingHorizontal: 18 }]}>
          <View style={s.topRow}>
            <View style={{ width: 52 }}>
              {step > 0 && (
                <Press label="Назад" onPress={back}>
                  <Glass style={s.square}><Ionicons name="chevron-back" size={24} color={c.text} /></Glass>
                </Press>
              )}
            </View>
            <TextButton label="Выйти" onPress={confirmSignOut} />
          </View>
          <StepProgress step={step} total={STEPS.length} title={def.title} />
        </Animated.View>

        {ready ? (
          <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
            <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 22, paddingBottom: 24 }}>
              <StepTransition step={step} render={renderStep} onShown={() => scroll.current?.scrollTo({ y: 0, animated: false })} />
            </ScrollView>
            <View style={[s.footer, { paddingBottom: insets.bottom + 14 }]}>
              <ErrorText>{saveError}</ErrorText>
              {isSummary
                ? <PrimaryButton label="Завершить и начать" onPress={finish} loading={saving} />
                : <PrimaryButton label="Далее" onPress={next} />}
              {isEquipment && <TextButton label="Пропустить" onPress={skipEquipment} />}
            </View>
          </KeyboardAvoidingView>
        ) : <View style={{ flex: 1 }} />}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { gap: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  square: { width: 52, height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  badge: { alignSelf: 'flex-start', borderRadius: 12, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3 },
  badgeReq: { borderColor: 'rgba(212,245,106,0.4)' },
  badgeOpt: { borderColor: c.line },
  footer: { paddingHorizontal: 18, paddingTop: 10, gap: 8 },
});
