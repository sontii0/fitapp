import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight, interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../backdrop';
import { buildPlan } from '../data/exercises';
import { DAYS, GROUPS, Profile, STATUS, useProfile } from '../profile';
import { AVATARS, Avatar, GymCard } from '../profile/ui';
import { c, font } from '../theme';
import { Glass, Press, T } from '../ui';

const TOTAL = 9;
const nick = /^[A-Za-z0-9_]{3,20}$/;

function Choice({ label, sub, on, onPress, chip }: { label: string; sub?: string; on: boolean; onPress: () => void; chip?: boolean }) {
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => { k.value = withTiming(on ? 1 : 0, { duration: 220 }); }, [on, k]);
  const a = useAnimatedStyle(() => ({
    borderColor: interpolateColor(k.value, [0, 1], [c.line, c.lime]),
    backgroundColor: interpolateColor(k.value, [0, 1], ['rgba(255,255,255,0.04)', 'rgba(212,245,106,0.14)']),
  }));
  return (
    <Press label={label} onPress={onPress}>
      <Animated.View style={[chip ? s.chip : s.choice, a]}>
        <T medium style={{ fontSize: chip ? 16 : 19 }}>{label}</T>
        {!!sub && <T style={{ color: c.muted, fontSize: 14 }}>{sub}</T>}
      </Animated.View>
    </Press>
  );
}
const Wrap = ({ children }: { children: ReactNode }) => <View style={s.wrap}>{children}</View>;
const toggle = (list: string[], v: string, max = 99) => (list.includes(v) ? list.filter((x) => x !== v) : list.length < max ? [...list, v] : list);

function ProgramPreview({ profile }: { profile: Profile }) {
  const { days, notes } = buildPlan(profile);
  return <View style={{ gap: 11 }}>
    <View style={{ gap: 4 }}><T style={{ fontSize: 21 }}>Full Body · 3 дня</T><T style={{ color: c.muted, fontSize: 13 }}>Проверь программу перед подтверждением. Она не станет активной, пока ты не согласишься.</T></View>
    {days.map((day) => <Glass key={day.day} style={{ padding: 15, gap: 9, borderRadius: 19 }}>
      <View style={s.between}><View style={{ flex: 1 }}><T style={{ color: c.muted, fontSize: 11, letterSpacing: 1 }}>{DAYS[day.day].toUpperCase()}</T><T medium style={{ fontSize: 18 }}>{day.focus}</T></View><T style={{ color: c.muted, fontSize: 12 }}>~{day.minutes} мин</T></View>
      {day.exercises.map((exercise, index) => <View key={`${exercise.name}-${index}`} style={s.previewExercise}>
        <View style={{ flex: 1 }}><T style={{ fontSize: 14 }}>{exercise.name}</T><T style={{ color: c.muted, fontSize: 11 }}>{exercise.part}</T></View><T medium style={{ fontSize: 13 }}>{exercise.sets} × {exercise.reps}</T>
      </View>)}
    </Glass>)}
    {notes.map((note) => <T key={note} style={{ color: '#FFC184', fontSize: 12 }}>{note}</T>)}
    <T style={{ color: c.muted, fontSize: 12 }}>Новая анкета или цель не заменит текущую программу автоматически: сначала нужно явно подтвердить этот план.</T>
  </View>;
}

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, activeProgram, saveProfile, confirmProgram } = useProfile();
  const editing = useRef(!!profile).current;
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [d, setD] = useState<Partial<Profile>>(profile ?? { avatar: 0, name: '', nickname: '', days: [0, 2, 4], muscles: [] });
  const set = (p: Partial<Profile>) => setD((x) => ({ ...x, ...p }));
  const days = d.days ?? [];

  const inR = (v: number | undefined, a: number, b: number) => (v ?? 0) >= a && (v ?? 0) <= b;
  const bodyOk = inR(d.age, 14, 80) && inR(d.heightCm, 120, 230) && inR(d.weightKg, 35, 200);
  const ok = [
    !!d.name?.trim() && nick.test(d.nickname ?? ''), true, bodyOk, !!d.goal, !!d.experience, days.length === 3, true, true, true,
  ][step];

  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  const back = () => { if (step > 0) go(step - 1); else if (editing) router.back(); };
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => { if (step > 0 || editing) { back(); return true; } return false; });
    return () => h.remove();
  });
  const completedProfile = () => ({ ...(d as Profile), name: d.name!.trim() });
  const next = async () => {
    if (!ok || submitting) return;
    if (step < TOTAL - 1) return go(step + 1);
    setSubmitting(true);
    setErr('');
    try {
      const nextProfile = completedProfile();
      await confirmProgram(nextProfile, buildPlan(nextProfile));
      if (editing) router.back(); else router.replace('/');
    } catch { setErr('Не удалось сохранить подтверждённую программу. Ничего не заменено — попробуй ещё раз.'); }
    finally { setSubmitting(false); }
  };
  const keepProgram = async () => {
    if (submitting) return;
    setSubmitting(true);
    setErr('');
    try { await saveProfile(completedProfile()); router.back(); }
    catch { setErr('Не удалось сохранить параметры. Текущая программа не менялась.'); }
    finally { setSubmitting(false); }
  };
  const bar = useAnimatedStyle(() => ({ width: withTiming(`${((step + 1) / TOTAL) * 100}%`, { duration: 400 }) }));
  const btn = useAnimatedStyle(() => ({ opacity: withTiming(ok ? 1 : 0.35, { duration: 200 }), transform: [{ scale: withSpring(ok ? 1 : 0.98) }] }));

  const titles: [string, string][] = [
    ['Как тебя зовут?', 'Имя и никнейм увидишь только ты'], ['Выбери аватар', 'Его можно сменить позже'],
    ['Твои параметры', 'Возраст, рост и вес нужны, чтобы нагрузка была безопасной'],
    ['Главная цель', 'От неё зависят подбор упражнений и объём нагрузки'], ['Твой стаж', 'По нему определим стартовый статус и сложность упражнений'],
    ['Три тренировочных дня', `Выбрано ${days.length} из 3`],
    ['Приоритеты', `До трёх частей мышц, можно пропустить · выбрано ${d.muscles?.length ?? 0}`],
    ['Твой Gym Profile', 'Он станет основой программы Full Body и подсказок AI-тренера'],
    ['Проверь программу', activeProgram && editing ? 'Подтверди обновлённый план или сохрани анкету, не меняя текущую программу' : 'Посмотри три тренировочных дня и подтверди план перед началом'],
  ];

  const body = [
    <View key="n" style={{ gap: 14 }}>
      <TextInput style={s.input} placeholder="Имя" placeholderTextColor={c.muted} value={d.name} maxLength={24} autoCapitalize="words" onChangeText={(t) => set({ name: t })} />
      <TextInput style={s.input} placeholder="Никнейм (латиница, цифры, _)" placeholderTextColor={c.muted} value={d.nickname} maxLength={20} autoCapitalize="none" autoCorrect={false}
        onChangeText={(t) => set({ nickname: t.replace(/[^A-Za-z0-9_]/g, '') })} />
      <T style={{ color: c.muted, fontSize: 13 }}>Никнейм: от 3 до 20 символов. Аккаунт пока хранится только на этом телефоне.</T>
    </View>,
    <View key="a" style={s.avatars}>{AVATARS.map((_, i) => (
      <Press key={i} label={`Аватар ${i + 1}`} onPress={() => set({ avatar: i })}>
        <View style={[s.ava, d.avatar === i && s.avaOn]}><Avatar i={i} size={64} /></View>
      </Press>))}</View>,
    <View key="b" style={{ gap: 14 }}>
      {([['age', 'Возраст', 'лет'], ['heightCm', 'Рост', 'см'], ['weightKg', 'Вес', 'кг']] as const).map(([k, l, u]) => (
        <View key={k} style={{ gap: 6 }}><T style={{ color: c.muted, fontSize: 13 }}>{l}, {u}</T>
        <TextInput style={s.input} placeholder={`${l}, ${u}`} placeholderTextColor={c.muted} keyboardType="number-pad" maxLength={3}
          value={d[k] ? String(d[k]) : ''} onChangeText={(t) => set({ [k]: Number(t.replace(/[^0-9]/g, '')) || undefined } as Partial<Profile>)} /></View>))}
      <T style={{ color: c.muted, fontSize: 13 }}>Данные хранятся только на этом телефоне.</T>
    </View>,
    <View key="g" style={{ gap: 12 }}>
      {([['muscle', 'Набор мышечной массы', 'Рост мышц, средние веса'], ['strength', 'Увеличение силы', 'Упор на базовые упражнения'],
        ['maintain', 'Поддержание формы', 'Умеренный объём, сохранить результат'], ['balanced', 'Сбалансированное развитие мышц', 'Равномерная нагрузка на все группы']] as const).map(([k, l, sub]) => (
        <Choice key={k} label={l} sub={sub} on={d.goal === k} onPress={() => set({ goal: k })} />))}
    </View>,
    <View key="e" style={{ gap: 12 }}>
      {([['beginner', 'Новичок', 'До 6 месяцев'], ['intermediate', 'Средний', 'От 6 месяцев до 2 лет'], ['advanced', 'Опытный', 'Более 2 лет']] as const).map(([k, l, sub]) => (
        <Choice key={k} label={`${l} · ${STATUS[k]}`} sub={sub} on={d.experience === k} onPress={() => set({ experience: k })} />))}
    </View>,
    <Wrap key="d">{DAYS.map((l, k) => (
      <Choice chip key={l} label={l} on={days.includes(k)} onPress={() => set({ days: days.includes(k) ? days.filter((x) => x !== k) : days.length < 3 ? [...days, k].sort() : days })} />))}</Wrap>,
    <View key="m" style={{ gap: 18 }}>{Object.entries(GROUPS).map(([g, parts]) => (
      <View key={g} style={{ gap: 10 }}><T style={{ color: c.muted, fontSize: 13 }}>{g.toUpperCase()}</T>
        <Wrap>{parts.map((m) => <Choice chip key={m} label={m} on={!!d.muscles?.includes(m)} onPress={() => set({ muscles: toggle(d.muscles ?? [], m, 3) })} />)}</Wrap></View>))}</View>,
    step === 7 ? <GymCard key="c" p={d as Profile} /> : null,
    <ProgramPreview key="preview" profile={d as Profile} />,
  ][step];

  return (
    <Backdrop>
      <View style={{ flex: 1, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16, paddingHorizontal: 20, maxWidth: 500, width: '100%', alignSelf: 'center' }}>
        <View style={s.top}>
          <Press label="Назад" onPress={back} style={{ opacity: step > 0 || editing ? 1 : 0 }}><Ionicons name="chevron-back" size={28} color={c.text} /></Press>
          <View style={s.track}><Animated.View style={[s.fill, bar]} /></View>
        </View>
        <Animated.View key={step} entering={(dir > 0 ? FadeInRight : FadeInLeft).duration(380)} style={{ flex: 1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 24, paddingVertical: 24 }}>
            <View style={{ gap: 6 }}>
              <T style={{ fontSize: 34, lineHeight: 40 }}>{titles[step][0]}</T>
              <T style={{ color: c.muted, fontSize: 16 }}>{titles[step][1]}</T>
            </View>
            {body}
            {!!err && <T style={{ color: '#FF8FA3' }}>{err}</T>}
          </ScrollView>
        </Animated.View>
        {step === TOTAL - 1 && editing && activeProgram && <Press label="Сохранить параметры, не меняя программу" onPress={keepProgram} style={s.keep}>
          <T medium style={{ fontSize: 15 }}>{submitting ? 'Сохраняем…' : 'Сохранить параметры, оставить программу'}</T>
        </Press>}
        <Press label={step === TOTAL - 1 ? (editing ? 'Подтвердить и применить программу' : 'Подтвердить программу') : 'Далее'} onPress={next}>
          <Animated.View style={[s.next, btn]}><T medium style={{ color: '#101010', fontSize: 18 }}>{step === TOTAL - 1 ? submitting ? 'Сохраняем…' : editing ? 'Подтвердить и применить' : 'Подтвердить программу' : 'Далее'}</T></Animated.View>
        </Press>
      </View>
    </Backdrop>
  );
}

const s = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  previewExercise: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderColor: c.line, paddingTop: 8 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)' },
  fill: { height: 4, borderRadius: 2, backgroundColor: c.lime },
  input: { fontFamily: font.regular, fontSize: 20, color: c.text, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 16, backgroundColor: 'rgba(255,255,255,0.05)' },
  choice: { borderWidth: 1, borderRadius: 22, padding: 20, gap: 4 },
  chip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 12, minWidth: 56, alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  avatars: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center' },
  ava: { padding: 6, borderRadius: 44, borderWidth: 2, borderColor: 'transparent' },
  avaOn: { borderColor: c.lime },
  keep: { borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingVertical: 13, alignItems: 'center', marginBottom: 9 },
  next: { backgroundColor: c.lime, borderRadius: 20, paddingVertical: 17, alignItems: 'center', boxShadow: '0 0 22px rgba(212,245,106,0.35)' },
});
