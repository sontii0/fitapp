import { Ionicons, MaterialCommunityIcons as MCI } from '@expo/vector-icons';
import { BlurTargetView } from 'expo-blur';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedReaction, useAnimatedScrollHandler,
  useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { Redirect, useRouter } from 'expo-router';
import { nutrition, workout } from '../data/demo';
import { useProfile } from '../profile';
import { Avatar } from '../profile/ui';
import { c } from '../theme';
import { BlurTarget, Glass, Press, T } from '../ui';

const enter = (i: number) => FadeInDown.delay(120 + i * 110).duration(700).easing(Easing.out(Easing.cubic));
const tabs = [['home', 'Главная'], ['barbell-outline', 'Тренировки'], ['restaurant-outline', 'Питание'], ['stats-chart-outline', 'Прогресс'], ['hardware-chip-outline', 'AI-тренер']] as const;

export default function Home() {
  const { width: screen } = useWindowDimensions();
  const w = Math.min(screen, 500);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, loading } = useProfile();
  const target = useRef<ComponentRef<typeof View>>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [kcal, setKcal] = useState(0);

  const scroll = useSharedValue(0);
  const loop = useSharedValue(0); // «дыхание» фона и свечения
  const spin = useSharedValue(0);
  const fill = useSharedValue(0);

  useEffect(() => {
    loop.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
    spin.value = withRepeat(withTiming(360, { duration: 14000, easing: Easing.linear }), -1);
    fill.value = withDelay(500, withTiming(1, { duration: 1400, easing: Easing.out(Easing.cubic) }));
  }, [loop, spin, fill]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(''), 2000);
    return () => clearTimeout(t);
  }, [note]);
  useAnimatedReaction(() => Math.round(fill.value * nutrition.eaten), (v, prev) => { if (v !== prev) scheduleOnRN(setKcal, v); });

  const onScroll = useAnimatedScrollHandler((e) => { scroll.value = e.contentOffset.y; });
  const snake = useAnimatedStyle(() => ({ opacity: 0.7 + loop.value * 0.3, transform: [{ translateY: -scroll.value * 0.35 }, { rotate: `${loop.value * 4 - 2}deg` }] }));
  const hero = useAnimatedStyle(() => ({ transform: [{ translateY: -scroll.value * 0.18 }, { scale: 1 + loop.value * 0.035 }] }));
  const bar = useAnimatedStyle(() => ({ width: `${(fill.value * nutrition.eaten * 100) / nutrition.goal}%` }));
  const orbit = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.12 + loop.value * 0.2, transform: [{ scale: 1 + loop.value * 0.18 }] }));
  const soon = (name: string) => setNote(`${name}: появится на следующем этапе`);

  if (loading) return null;
  if (!profile) return <Redirect href="/onboarding" />;
  return (
    <BlurTarget.Provider value={target}>
      <View style={s.screen}>
        <BlurTargetView ref={target} style={StyleSheet.absoluteFill}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} />
          <View style={{ width: w, alignSelf: 'center' }}>
            <Animated.Image source={require('../../assets/art/ouroboros.jpg')} entering={FadeIn.duration(1600)}
              style={[s.abs, { right: 0, top: insets.top + w * 0.12, width: w * 0.47, height: w * 0.47 * 510 / 539 }, snake]} />
            <Animated.Image source={require('../../assets/art/sisyphus.jpg')} entering={FadeIn.delay(300).duration(1800)}
              style={[s.abs, { right: 0, top: insets.top + w * 0.72, width: w * 0.64, height: w * 0.64 * 890 / 699 }, hero]} />
          </View>
        </BlurTargetView>

        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
          contentContainerStyle={{ width: w, alignSelf: 'center', paddingHorizontal: 18, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 120, gap: 16 }}>
          <Animated.View entering={enter(0)} style={s.between}>
            <Press label="Профиль" onPress={() => router.push('/profile')}><Glass style={s.square}><Avatar i={profile.avatar} size={40} /></Glass></Press>
            <Press label="Уведомления" onPress={() => soon('Уведомления')}>
              <Glass style={s.square}><Ionicons name="notifications-outline" size={24} color={c.text} /><View style={s.dot} /></Glass>
            </Press>
          </Animated.View>

          <Animated.View entering={enter(1)} style={{ marginTop: 4, marginBottom: 4 }}>
            <T numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: w * 0.12, lineHeight: w * 0.15 }}>Привет, {profile.name}!</T>
            <T style={{ color: c.muted, fontSize: 17 }}>Готов стать сильнее сегодня?</T>
          </Animated.View>

          <Animated.View entering={enter(2)} style={{ width: w < 350 ? '100%' : '76%' }}>
            <Glass style={s.card}>
              <View style={s.between}>
                <T medium>Твоя активность</T>
                <View style={s.chip}><View style={s.chipDot} /><T style={{ fontSize: 13 }}>Сегодня</T></View>
              </View>
              <View style={s.baseline}>
                <T style={{ fontSize: 44, fontVariant: ['tabular-nums'] }}>{kcal.toLocaleString('ru-RU')}</T>
                <T style={{ color: c.muted }}>/ {nutrition.goal.toLocaleString('ru-RU')} ккал</T>
              </View>
              <View style={s.track}><Animated.View style={[s.fill, bar]} /></View>
              <View style={[s.between, { marginTop: 16 }]}>
                {nutrition.macros.map(([v, n], i) => (
                  <View key={n} style={[s.macro, i > 0 && s.divider]}><T style={{ fontSize: 17 }}>{v}</T><T style={{ color: c.muted, fontSize: 13 }}>{n}</T></View>
                ))}
              </View>
            </Glass>
          </Animated.View>

          <Animated.View entering={enter(3)} layout={LinearTransition.springify().damping(20)}>
            <Glass blur={0} style={[s.card, { backgroundColor: 'rgba(16,16,16,0.2)' }]}>
              <View style={s.row}><Ionicons name="barbell-outline" size={24} color="#BDBDBB" /><T style={s.label}>Тренировка дня</T></View>
              <T style={{ fontSize: 34, marginTop: 10 }}>{workout.title}</T>
              <T style={{ color: c.muted }}>{workout.muscles}</T>
              <View style={[s.between, { marginTop: 14 }]}>
                <View style={s.row}><Ionicons name="time-outline" size={20} color={c.muted} /><T style={{ color: c.muted }}>{workout.minutes} минут • {workout.exercises.length} упражнений</T></View>
                <Press label={open ? 'Скрыть упражнения' : 'Показать упражнения'} onPress={() => setOpen(!open)} style={s.round}>
                  <Animated.View style={[StyleSheet.absoluteFill, orbit]}>
                    <Svg width={58} height={58}><Circle cx={29} cy={29} r={27.5} stroke={c.lime} strokeWidth={1.5} strokeDasharray="55 200" strokeLinecap="round" fill="none" /></Svg>
                  </Animated.View>
                  <Ionicons name={open ? 'arrow-up' : 'arrow-forward'} size={24} color={c.text} />
                </Press>
              </View>
              {open && workout.exercises.map((e, i) => (
                <Animated.View key={e} entering={FadeInDown.delay(i * 50)} exiting={FadeOut.duration(150)} style={s.exercise}><T>{e}</T></Animated.View>
              ))}
            </Glass>
          </Animated.View>

          <Animated.View entering={enter(4)} layout={LinearTransition.springify().damping(20)}>
            <Press label="AI-тренер" onPress={() => soon('AI-тренер')}>
              <Glass style={[s.card, s.row, { gap: 14 }]}>
                <MCI name="star-four-points" size={28} color={c.lime} />
                <View style={{ flex: 1 }}>
                  <T medium style={{ fontSize: 17 }}>Твой AI-тренер</T>
                  <T style={{ color: c.muted, fontSize: 13 }}>Сегодня лучше уделить внимание восстановлению. Готов составить план?</T>
                </View>
                <View style={s.round}><Animated.View style={[s.glow, glow]} /><MCI name="waveform" size={24} color={c.text} /></View>
              </Glass>
            </Press>
          </Animated.View>
          <T style={{ color: c.muted, fontSize: 12, textAlign: 'center' }}>Демо-данные</T>
        </Animated.ScrollView>

        {!!note && <Animated.View entering={FadeInDown} exiting={FadeOut} style={[s.toast, { bottom: insets.bottom + 108 }]}><T>{note}</T></Animated.View>}

        <Animated.View entering={enter(5)} style={[s.tabWrap, { width: w - 20, bottom: insets.bottom + 10 }]}>
          <Glass style={s.tabs}>
            {tabs.map(([icon, name], i) => (
              <View key={name} style={{ flex: 1 }}>
                <Press label={name} onPress={() => i && soon(name)} style={s.tab}>
                  <Ionicons name={icon} size={24} color={i ? c.muted : c.lime} />
                  <T numberOfLines={1} style={{ fontSize: 11, color: i ? c.muted : c.lime }}>{name}</T>
                </Press>
              </View>
            ))}
          </Glass>
        </Animated.View>
      </View>
    </BlurTarget.Provider>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  abs: { position: 'absolute' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  baseline: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginVertical: 4 },
  square: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 9, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: c.lime },
  card: { padding: 20 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: c.line, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  chipDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.lime },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.09)' },
  fill: { height: 7, borderRadius: 4, backgroundColor: c.lime, boxShadow: '0 0 10px rgba(212,245,106,0.55)' },
  macro: { flex: 1, alignItems: 'center' },
  divider: { borderLeftWidth: 1, borderColor: c.line },
  label: { textTransform: 'uppercase', color: '#BDBDBB', fontSize: 13 },
  round: { width: 58, height: 58, borderRadius: 29, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 52, height: 52, borderRadius: 26, backgroundColor: c.lime, boxShadow: '0 0 22px rgba(212,245,106,0.9)' },
  exercise: { paddingTop: 12, marginTop: 12, borderTopWidth: 1, borderColor: c.line },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: '#222', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
  tabWrap: { position: 'absolute', alignSelf: 'center' },
  tabs: { flexDirection: 'row', paddingVertical: 10 },
  tab: { alignItems: 'center', gap: 3 },
});
