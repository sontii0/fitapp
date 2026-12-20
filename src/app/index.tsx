import { Ionicons } from '@expo/vector-icons';
import { BlurTargetView } from 'expo-blur';
import { ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOut, LinearTransition, useAnimatedScrollHandler,
  useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { Loader } from '../art/Ouroboros';
import { Sisyphus } from '../art/Sisyphus';
import { nextWorkout } from '../data/exercises';
import { countUnreadNotifications, readNotifications } from '../data/notifications';
import { localDateKey, readFoodLogs, totalsFor } from '../data/nutrition';
import { TabBar } from '../tabbar';
import { GOALS, STATUS, useProfile } from '../profile';
import { Avatar } from '../profile/ui';
import { c, font } from '../theme';
import { BlurTarget, Glass, Press, T } from '../ui';

const enter = (i: number) => FadeInDown.delay(120 + i * 110).duration(700).easing(Easing.out(Easing.cubic));

export default function Home() {
  const { width: screen } = useWindowDimensions();
  const w = Math.min(screen, 500);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { profile, activeProgram, loading } = useProfile();
  const target = useRef<ComponentRef<typeof View>>(null);
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState(0);
  const [foodSummary, setFoodSummary] = useState({ kcal: 0, protein: 0, carbs: 0, fat: 0, entries: 0 });
  const [foodStatus, setFoodStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const scroll = useSharedValue(0);
  const loop = useSharedValue(0); // приглушённое движение фоновой иллюстрации

  useEffect(() => {
    if (reduceMotion) { loop.value = 0; return; }
    loop.value = withRepeat(withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [loop, reduceMotion]);
  useFocusEffect(useCallback(() => {
    let alive = true;
    setFoodStatus('loading');
    readFoodLogs().then((items) => {
      if (!alive) return;
      const today = items.filter((item) => item.date === localDateKey(new Date()));
      setFoodSummary({ ...totalsFor(today), entries: today.length });
      setFoodStatus('ready');
    }).catch(() => { if (alive) setFoodStatus('error'); });
    return () => { alive = false; };
  }, []));
  useFocusEffect(useCallback(() => {
    let alive = true;
    readNotifications().then((items) => { if (alive) setUnreadNotifications(countUnreadNotifications(items)); }).catch(() => { if (alive) setUnreadNotifications(0); });
    return () => { alive = false; };
  }, []));
  const onScroll = useAnimatedScrollHandler((e) => { scroll.value = e.contentOffset.y; });
  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;
  const programProfile = activeProgram?.profile ?? profile;
  const wk = nextWorkout(programProfile, activeProgram?.plan);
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
          contentContainerStyle={{ width: w, alignSelf: 'center', paddingHorizontal: 18, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 120, gap: 16 }}>
          <Animated.View entering={reduceMotion ? undefined : enter(0)} style={s.between}>
            <Press label="Профиль" onPress={() => router.push('/profile')}><Glass style={s.square}><Avatar i={profile.avatar} size={40} /></Glass></Press>
            <Press label={unreadNotifications ? `Уведомления, ${unreadNotifications} непрочитанных` : 'Уведомления'} onPress={() => router.push('/notifications')}>
              <Glass style={s.square}><Ionicons name="notifications-outline" size={24} color={c.text} />{unreadNotifications > 0 && <View style={s.badge}><T style={s.badgeText}>{unreadNotifications > 9 ? '9+' : unreadNotifications}</T></View>}</Glass>
            </Press>
          </Animated.View>

          <Animated.View entering={reduceMotion ? undefined : enter(1)} style={{ marginTop: 4, marginBottom: 4 }}>
            <T numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: w * (profile.name.length > 8 ? 0.085 : 0.12), lineHeight: w * 0.15 }}>Привет, {profile.name}!</T>
            <T style={{ color: c.muted, fontSize: 17 }}>Готов стать сильнее сегодня?</T>
          </Animated.View>

          <Animated.View entering={reduceMotion ? undefined : enter(2)}>
            <Press label="Открыть дневник питания" onPress={() => router.push('/nutrition')}>
              <Glass style={[s.card, { marginRight: w < 350 ? 0 : Math.round((w - 36) * 0.22) }]}>
                <View style={s.between}>
                  <T medium>Питание</T>
                  <T style={{ fontSize: 13, color: c.muted }}>Сегодня</T>
                </View>
                <T style={{ fontSize: 23, marginTop: 14 }}>
                  {foodStatus === 'loading' ? 'Загружаем дневник…' : foodStatus === 'error' ? 'Не удалось прочитать записи' : foodSummary.entries ? `${Math.round(foodSummary.kcal).toLocaleString('ru-RU')} ккал записано` : 'Дневник пока пуст'}
                </T>
                <T style={{ color: c.muted, fontSize: 14, marginTop: 3 }}>
                  {foodStatus !== 'ready' ? 'Данные берутся из записей на этом устройстве.' : foodSummary.entries ? `Белки ${foodSummary.protein.toFixed(1)} г · углеводы ${foodSummary.carbs.toFixed(1)} г · жиры ${foodSummary.fat.toFixed(1)} г` : 'Здесь появятся калории и нутриенты из твоих записей.'}
                </T>
              </Glass>
            </Press>
          </Animated.View>

          <Animated.View entering={reduceMotion ? undefined : enter(3)} layout={reduceMotion ? undefined : LinearTransition.springify().damping(20)} onLayout={(e) => setAnchor(e.nativeEvent.layout.y)}>
            <Glass blur={0} style={[s.card, { backgroundColor: 'rgba(16,16,16,0.2)' }]}>
              <View style={s.row}><Ionicons name="barbell-outline" size={24} color="#BDBDBB" /><T style={s.label}>{wk.label}</T></View>
              <T style={{ fontSize: 34, marginTop: 10 }}>{wk.title}</T>
              <T style={{ color: c.muted }}>{wk.muscles}</T>
              <View style={[s.between, { marginTop: 14 }]}>
                <View style={s.row}><Ionicons name="time-outline" size={20} color={c.muted} /><T style={{ color: c.muted }}>{wk.minutes} минут • {wk.exercises.length} упражнений</T></View>
                <Press label={open ? 'Скрыть упражнения' : 'Показать упражнения'} onPress={() => setOpen(!open)} style={s.round}>
                  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                    <Svg width={58} height={58}><Circle cx={29} cy={29} r={27.5} stroke={c.lime} strokeWidth={1.5} strokeDasharray="55 200" strokeLinecap="round" fill="none" /></Svg>
                  </View>
                  <Ionicons name={open ? 'arrow-up' : 'arrow-forward'} size={24} color={c.text} />
                </Press>
              </View>
              {open && wk.exercises.map((e, i) => (
                <Animated.View key={e} entering={reduceMotion ? undefined : FadeInDown.delay(i * 50)} exiting={reduceMotion ? undefined : FadeOut.duration(150)} style={s.exercise}><T>{e}</T></Animated.View>
              ))}
            </Glass>
          </Animated.View>

          <Animated.View entering={reduceMotion ? undefined : enter(4)} layout={reduceMotion ? undefined : LinearTransition.springify().damping(20)}>
            <Press label="Открыть программу тренировок" onPress={() => router.push('/workouts')}>
              <Glass style={[s.card, s.row, { gap: 14 }]}>
                <Ionicons name="barbell-outline" size={27} color={c.text} />
                <View style={{ flex: 1 }}>
                  <T medium style={{ fontSize: 17 }}>Твой тренировочный фокус</T>
                  <T style={{ color: c.muted, fontSize: 13 }}>{GOALS[profile.goal]} · {STATUS[profile.experience]}</T>
                  <T style={{ color: c.muted, fontSize: 13, marginTop: 3 }}>Открыть план Full Body</T>
                </View>
                <Ionicons name="arrow-forward" size={20} color={c.muted} />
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
  abs: { position: 'absolute' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  square: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 3, right: 3, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: '#E7E7E3', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { color: '#101010', fontSize: 9, lineHeight: 12, fontFamily: font.medium },
  card: { padding: 20 },
  label: { textTransform: 'uppercase', color: '#BDBDBB', fontSize: 13 },
  round: { width: 58, height: 58, borderRadius: 29, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  exercise: { paddingTop: 12, marginTop: 12, borderTopWidth: 1, borderColor: c.line },
  tabWrap: { position: 'absolute', alignSelf: 'center' },
  tabs: { flexDirection: 'row', paddingVertical: 10 },
  tab: { alignItems: 'center', gap: 3 },
});
