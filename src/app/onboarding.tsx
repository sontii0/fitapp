import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight, interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../backdrop';
import { DAYS, EQUIPMENT, GOALS, MUSCLES, Profile, STATUS, useProfile } from '../profile';
import { AVATARS, Avatar, GymCard } from '../profile/ui';
import { c, font } from '../theme';
import { Press, T } from '../ui';

const TOTAL = 10;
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

export default function Onboarding() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, save } = useProfile();
  const editing = useRef(!!profile).current;
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [err, setErr] = useState('');
  const [d, setD] = useState<Partial<Profile>>(profile ?? { avatar: 0, name: '', nickname: '', days: [], muscles: [], equipment: [] });
  const set = (p: Partial<Profile>) => setD((x) => ({ ...x, ...p }));
  const days = d.days ?? [];

  const ok = [
    !!d.name?.trim() && nick.test(d.nickname ?? ''), true, !!d.program, !!d.goal, !!d.experience, !!d.sessions,
    days.length === d.sessions, (d.muscles?.length ?? 0) >= 1, (d.equipment?.length ?? 0) >= 1, true,
  ][step];

  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };
  const back = () => { if (step > 0) go(step - 1); else if (editing) router.back(); };
  useEffect(() => {
    const h = BackHandler.addEventListener('hardwareBackPress', () => { if (step > 0 || editing) { back(); return true; } return false; });
    return () => h.remove();
  });
  const next = async () => {
    if (!ok) return;
    if (step < TOTAL - 1) return go(step + 1);
    try { await save({ ...(d as Profile), name: d.name!.trim() }); if (editing) router.back(); else router.replace('/'); }
    catch { setErr('Не удалось сохранить. Попробуйте ещё раз.'); }
  };
  const bar = useAnimatedStyle(() => ({ width: withTiming(`${((step + 1) / TOTAL) * 100}%`, { duration: 400 }) }));
  const btn = useAnimatedStyle(() => ({ opacity: withTiming(ok ? 1 : 0.35, { duration: 200 }), transform: [{ scale: withSpring(ok ? 1 : 0.98) }] }));

  const titles: [string, string][] = [
    ['Как тебя зовут?', 'Имя и никнейм увидишь только ты'], ['Выбери аватар', 'Его можно сменить позже'],
    ['У тебя есть программа?', 'Подскажем дальше под твой вариант'], ['Главная цель', 'От неё зависит объём и тяжесть тренировок'],
    ['Твой опыт в зале', 'По нему определим стартовый статус'], ['Сколько раз в неделю?', 'Регулярность важнее количества'],
    ['Удобные дни', `Выбрано ${days.length} из ${d.sessions ?? 0}`], ['Приоритетные мышцы', `Выбрано ${d.muscles?.length ?? 0} из 3`],
    ['Что есть под рукой?', 'Подберём упражнения под оборудование'], ['Твой Gym Profile', 'Он станет основой твоих программ и подсказок AI-тренера'],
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
    <View key="p" style={{ gap: 12 }}>
      <Choice label="Есть своя программа" sub="Буду заносить её сам" on={d.program === 'own'} onPress={() => set({ program: 'own' })} />
      <Choice label="Создать программу" sub="Составим по твоим ответам" on={d.program === 'create'} onPress={() => set({ program: 'create' })} />
    </View>,
    <View key="g" style={{ gap: 12 }}>
      <Choice label="Сила" sub="Тяжёлые веса, мало повторений" on={d.goal === 'strength'} onPress={() => set({ goal: 'strength' })} />
      <Choice label="Гипертрофия" sub="Рост мышц, средние веса" on={d.goal === 'hypertrophy'} onPress={() => set({ goal: 'hypertrophy' })} />
    </View>,
    <View key="e" style={{ gap: 12 }}>
      {([['beginner', 'Новичок', 'До 6 месяцев тренировок'], ['intermediate', 'Средний', 'От 6 месяцев до 2 лет'], ['advanced', 'Опытный', 'Больше 2 лет']] as const).map(([k, l, sub]) => (
        <Choice key={k} label={`${l} · ${STATUS[k]}`} sub={sub} on={d.experience === k} onPress={() => set({ experience: k })} />))}
    </View>,
    <Wrap key="s">{[2, 3, 4, 5, 6].map((n) => <Choice chip key={n} label={String(n)} on={d.sessions === n} onPress={() => set({ sessions: n, days: days.slice(0, n) })} />)}</Wrap>,
    <Wrap key="d">{DAYS.map((l, k) => (
      <Choice chip key={l} label={l} on={days.includes(k)} onPress={() => set({ days: days.includes(k) ? days.filter((x) => x !== k) : days.length < (d.sessions ?? 0) ? [...days, k].sort() : days })} />))}</Wrap>,
    <Wrap key="m">{MUSCLES.map((m) => <Choice chip key={m} label={m} on={!!d.muscles?.includes(m)} onPress={() => set({ muscles: toggle(d.muscles ?? [], m, 3) })} />)}</Wrap>,
    <Wrap key="q">{EQUIPMENT.map((m) => <Choice chip key={m} label={m} on={!!d.equipment?.includes(m)} onPress={() => set({ equipment: toggle(d.equipment ?? [], m) })} />)}</Wrap>,
    step === 9 ? <GymCard key="c" p={d as Profile} /> : null,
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
        <Press label={step === TOTAL - 1 ? 'Начать' : 'Далее'} onPress={next}>
          <Animated.View style={[s.next, btn]}><T medium style={{ color: '#101010', fontSize: 18 }}>{step === TOTAL - 1 ? (editing ? 'Сохранить' : 'Начать') : 'Далее'}</T></Animated.View>
        </Press>
      </View>
    </Backdrop>
  );
}

const s = StyleSheet.create({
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
  next: { backgroundColor: c.lime, borderRadius: 20, paddingVertical: 17, alignItems: 'center', boxShadow: '0 0 22px rgba(212,245,106,0.35)' },
});
