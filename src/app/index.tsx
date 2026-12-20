import { Ionicons, MaterialCommunityIcons as MCI } from '@expo/vector-icons';
import { BlurTargetView } from 'expo-blur';
import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOut, LinearTransition, useAnimatedReaction, useAnimatedScrollHandler,
  useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { Loader } from '../art/Ouroboros';
import { Sisyphus } from '../art/Sisyphus';
import { MuscleMapRN } from '../components/MuscleMapRN';
import { nextWorkout } from '../data/exercises';
import { calcTargets, getFoodEntries, todayKey } from '../data/store';
import { getUnreadCount, seedNotificationsIfEmpty } from '../data/notifications';
import { TabBar } from '../tabbar';
import { useProfile } from '../profile';
import { Avatar } from '../profile/ui';
import { c } from '../theme';
import { BlurTarget, Glass, Press, T } from '../ui';

const enter = (i: number) => FadeInDown.delay(120 + i * 110).duration(700).easing(Easing.out(Easing.cubic));

export default function Home() {
  const { width: screen } = useWindowDimensions();
  const w = Math.min(screen, 500);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, loading } = useProfile();
  const target = useRef<ComponentRef<typeof View>>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState(0);
  const [kcal, setKcal] = useState(0);
  const [eatenStats, setEatenStats] = useState({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const [unread, setUnread] = useState(0);

  const scroll = useSharedValue(0);
  const loop = useSharedValue(0);
  const spin = useSharedValue(0);
  const fill = useSharedValue(0);
  const targetKcalSV = useSharedValue(0);
  const goalKcalSV = useSharedValue(2400);

  useFocusEffect(useCallback(() => {
    if (!profile) return;
    seedNotificationsIfEmpty(profile).then(() => getUnreadCount().then(setUnread)).catch(() => {});
    getFoodEntries().then((items) => {
      const tk = todayKey();
      const sums = items.filter((e) => e.date === tk).reduce(
        (acc, e) => ({ kcal: acc.kcal + e.kcal, protein: acc.protein + e.protein, carbs: acc.carbs + e.carbs, fat: acc.fat + e.fat }),
        { kcal: 0, protein: 0, carbs: 0, fat: 0 }
      );
      setEatenStats(sums);
      const t = calcTargets(profile);
      targetKcalSV.value = sums.kcal;
      goalKcalSV.value = Math.max(1, t.kcal);
      fill.value = 0;
      fill.value = withDelay(250, withTiming(1, { duration: 1000, easing: Easing.out(Easing.cubic) }));
    }).catch(() => {});
  }, [profile, fill, targetKcalSV, goalKcalSV]));

  useEffect(() => {
    loop.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
    spin.value = withRepeat(withTiming(360, { duration: 14000, easing: Easing.linear }), -1);
  }, [loop, spin]);

  useAnimatedReaction(() => Math.round(fill.value * targetKcalSV.value), (v, prev) => {
    if (v !== prev) scheduleOnRN(setKcal, v);
  });

  const onScroll = useAnimatedScrollHandler((e) => { scroll.value = e.contentOffset.y; });
  const bar = useAnimatedStyle(() => {
    const pct = Math.min(100, (fill.value * targetKcalSV.value * 100) / Math.max(1, goalKcalSV.value));
    return { width: `${pct}%` };
  });
  const orbit = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.12 + loop.value * 0.2, transform: [{ scale: 1 + loop.value * 0.18 }] }));

  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;
  const wk = nextWorkout(profile);
  const targets = calcTargets(profile);

  return (
    <BlurTarget.Provider value={target}>
      <View style={s.screen}>
        <BlurTargetView ref={target} style={StyleSheet.absoluteFill}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} />
        </BlurTargetView>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center' }]}>
          <View style={{ width: w, height: '100%' }}><Sisyphus w={w} top={(anchor || insets.top + w * 0.95) - 0.3 * ((w * 0.64 * 890) / 699)} scroll={scroll} /></View>
        </View>

        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false}
          contentContainerStyle={{ width: w, alignSelf: 'center', paddingHorizontal: 18, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 128, gap: 16 }}>
          <Animated.View entering={enter(0)} style={s.between}>
            <Press label="Профиль" onPress={() => router.push('/profile')}><Glass style={s.square}><Avatar i={profile.avatar} size={40} /></Glass></Press>
            <Press label="Уведомления" onPress={() => router.push('/notifications')}>
              <Glass style={s.square}>
                <Ionicons name="notifications-outline" size={24} color={c.text} />
                {unread > 0 && <View style={s.dot} />}
              </Glass>
            </Press>
          </Animated.View>

          <Animated.View entering={enter(1)} style={{ marginTop: 4, marginBottom: 4 }}>
            <T numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: w * (profile.name.length > 8 ? 0.085 : 0.12), lineHeight: w * 0.15 }}>Привет, {profile.name}!</T>
            <T style={{ color: c.muted, fontSize: 17 }}>Готов стать сильнее сегодня?</T>
          </Animated.View>

          <Animated.View entering={enter(2)}>
            <Press label="Питание" onPress={() => router.replace('/nutrition')}>
              <Glass style={[s.card, { marginRight: w < 350 ? 0 : Math.round((w - 36) * 0.22) }]}>
                <View style={s.between}>
                  <T medium>Питание</T>
                  <View style={s.chip}><View style={s.chipDot} /><T style={{ fontSize: 13 }}>Сегодня</T></View>
                </View>
                <View style={s.baseline}>
                  <T style={{ fontSize: 44, fontVariant: ['tabular-nums'] }}>{kcal.toLocaleString('ru-RU')}</T>
                  <T style={{ color: c.muted }}>/ {targets.kcal.toLocaleString('ru-RU')} ккал</T>
                </View>
                <View style={s.track}><Animated.View style={[s.fill, bar]} /></View>
                <View style={[s.between, { marginTop: 16 }]}>
                  {[
                    [`${eatenStats.protein} г`, 'Белки'],
                    [`${eatenStats.carbs} г`, 'Углеводы'],
                    [`${eatenStats.fat} г`, 'Жиры'],
                  ].map(([v, n], i) => (
                    <View key={n} style={[s.macro, i > 0 && s.divider]}><T style={{ fontSize: 17 }}>{v}</T><T style={{ color: c.muted, fontSize: 13 }}>{n}</T></View>
                  ))}
                </View>
              </Glass>
            </Press>
          </Animated.View>

          <Animated.View entering={enter(3)} layout={LinearTransition.springify().damping(20)} onLayout={(e) => setAnchor(e.nativeEvent.layout.y)}>
            <Glass blur={0} style={[s.card, { backgroundColor: 'rgba(16,16,16,0.28)' }]}>
              <View style={s.row}><Ionicons name="barbell-outline" size={24} color="#BDBDBB" /><T style={s.label}>{wk.label}</T></View>
              <T style={{ fontSize: 34, marginTop: 10 }}>{wk.title}</T>
              <T style={{ color: c.muted }}>{wk.muscles}</T>
              <View style={[s.between, { marginTop: 14 }]}>
                <View style={s.row}><Ionicons name="time-outline" size={20} color={c.muted} /><T style={{ color: c.muted }}>{wk.minutes} минут • {wk.exercises.length} упражнений</T></View>
                <Press label={open ? 'Скрыть упражнения' : 'Показать упражнения'} onPress={() => setOpen(!open)} style={s.round}>
                  <Animated.View style={[StyleSheet.absoluteFill, orbit]}>
                    <Svg width={58} height={58}><Circle cx={29} cy={29} r={27.5} stroke={c.lime} strokeWidth={1.5} strokeDasharray="55 200" strokeLinecap="round" fill="none" /></Svg>
                  </Animated.View>
                  <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={22} color={c.text} />
                </Press>
              </View>
              {open && wk.exercises.map((e, i) => (
                <Animated.View key={e} entering={FadeInDown.delay(i * 50)} exiting={FadeOut.duration(150)} style={s.exercise}><T>{e}</T></Animated.View>
              ))}
              <Press label="Начать тренировку" style={s.startBtn} onPress={() => router.push({ pathname: '/workout-session', params: { dayIdx: String(wk.slot) } })}>
                <T medium style={{ color: '#070707', fontSize: 15 }}>Начать тренировку</T>
              </Press>
            </Glass>
          </Animated.View>

          <Animated.View entering={enter(4)} style={{ gap: 10 }}>
            <T style={s.secTitle}>ПРИОРИТЕТЫ НЕДЕЛИ</T>
            <MuscleMapRN muscles={profile.muscles} />
          </Animated.View>

          <Animated.View entering={enter(5)} layout={LinearTransition.springify().damping(20)}>
            <Press label="AI-тренер" onPress={() => router.replace('/coach')}>
              <Glass style={[s.card, s.row, { gap: 14 }]}>
                <MCI name="star-four-points" size={28} color={c.lime} />
                <View style={{ flex: 1 }}>
                  <T medium style={{ fontSize: 17 }}>Твой AI-тренер</T>
                  <T style={{ color: c.muted, fontSize: 13 }}>Контекст: программа Full Body, питание и восстановление</T>
                </View>
                <View style={s.round}><Animated.View style={[s.glow, glow]} /><MCI name="waveform" size={24} color={c.text} /></View>
              </Glass>
            </Press>
          </Animated.View>
        </Animated.ScrollView>

        <TabBar current="home" />
      </View>
    </BlurTarget.Provider>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  baseline: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginVertical: 4 },
  square: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 9, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: c.lime },
  card: { padding: 20 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: c.line, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  chipDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.lime },
  track: { height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' },
  fill: { height: 7, borderRadius: 4, backgroundColor: c.silver },
  macro: { flex: 1, alignItems: 'center' },
  divider: { borderLeftWidth: 1, borderColor: c.line },
  label: { textTransform: 'uppercase', color: '#BDBDBB', fontSize: 13 },
  secTitle: { fontSize: 12, color: c.muted, letterSpacing: 1.8, marginLeft: 4 },
  round: { width: 58, height: 58, borderRadius: 29, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', width: 52, height: 52, borderRadius: 26, backgroundColor: c.silver },
  exercise: { paddingTop: 12, marginTop: 12, borderTopWidth: 1, borderColor: c.line },
  startBtn: { marginTop: 16, backgroundColor: c.text, borderRadius: 16, paddingVertical: 13, alignItems: 'center' },
});
