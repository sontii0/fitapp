import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Loader } from '../art/Ouroboros';
import { nextWorkout } from '../data/exercises';
import { countUnreadNotifications, readNotifications } from '../data/notifications';
import { localDateKey, readFoodLogs, totalsFor } from '../data/nutrition';
import { MuscleCard } from '../home/MuscleCard';
import { Icon, Logo } from '../icons';
import { useProfile } from '../profile';
import { DAYS } from '../profile/model';
import { TabBar } from '../tabbar';
import { getWorkoutHistory, WorkoutSession } from '../training/sessions';
import { Press, T } from '../ui';

// Цель калорий, как по умолчанию в 1.3.0.
const KCAL = 2400;
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const WEEKDAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const monday = (d: Date) => (d.getDay() + 6) % 7;

export default function Home() {
  const { width } = useWindowDimensions();
  const w = Math.min(width, 560) - 36;
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduce = useReducedMotion();
  const { profile, activeProgram, loading } = useProfile();
  const [food, setFood] = useState({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [unread, setUnread] = useState(0);

  useFocusEffect(useCallback(() => {
    let alive = true;
    readFoodLogs().then((all) => { if (alive) setFood(totalsFor(all.filter((i) => i.date === localDateKey(new Date())))); }).catch(() => {});
    getWorkoutHistory().then((h) => { if (alive) setHistory(h); }).catch(() => {});
    readNotifications().then((n) => { if (alive) setUnread(countUnreadNotifications(n)); }).catch(() => {});
    return () => { alive = false; };
  }, []));

  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;

  const program = activeProgram?.profile ?? profile;
  const workout = nextWorkout(program, activeProgram?.plan);
  const now = new Date();
  const today = monday(now);
  const day = program.days.find((d) => d >= today) ?? program.days[0];
  const date = new Date(now); date.setDate(now.getDate() + ((day - today + 7) % 7));

  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - today).getTime();
  const thisWeek = history.filter((h) => Date.parse(h.finishedAt ?? h.startedAt) >= weekStart);
  const recent = history.filter((h) => now.getTime() - Date.parse(h.finishedAt ?? h.startedAt) < 7 * 864e5);
  const volume = Math.round(recent.flatMap((h) => h.exercises).flatMap((e) => e.sets).filter((x) => x.done).reduce((n, x) => n + (Number(x.weightKg) || 0) * (Number(x.reps) || 0), 0));
  const minutes = Math.round(recent.reduce((n, h) => n + (h.finishedAt ? (Date.parse(h.finishedAt) - Date.parse(h.startedAt)) / 60000 : 0), 0));
  const hour = now.getHours();
  const hello = hour < 5 ? 'Доброй ночи' : hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер';
  const enter = (i: number) => (reduce ? undefined : FadeInDown.delay(i * 70).duration(450));
  const circle = 2 * Math.PI * 57;
  const arc = circle / 7 - 6;
  const macros = [
    ['Белки', food.protein, Math.round(profile.weightKg * 1.9), '#a9cffa'],
    ['Углеводы', food.carbs, Math.round(KCAL / 8), '#cfd4db'],
    ['Жиры', food.fat, Math.round(KCAL / 18), '#92a5bf'],
  ] as const;
  const start = () => router.push({ pathname: '/session', params: { day: String(day) } });

  return (
    <View style={s.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ width: w, alignSelf: 'center', paddingTop: insets.top, paddingBottom: insets.bottom + 96, gap: 16 }}>
        <View style={s.mast}>
          <View style={s.row}><Logo /><T style={s.wordmark}>FITAPP</T></View>
          <View style={[s.row, { gap: 10 }]}>
            <Press label="Уведомления" onPress={() => router.push('/notifications')} style={s.circle}>
              <Icon name="bell" size={19} />{unread > 0 && <View style={s.dot} />}
            </Press>
            <Press label="Профиль" onPress={() => router.push('/profile')} style={[s.circle, s.avatar]}>
              <T medium style={{ color: '#0e151e', fontSize: 14 }}>{profile.name.trim().charAt(0).toUpperCase() || 'А'}</T>
            </Press>
          </View>
        </View>

        <Animated.View entering={enter(0)}><T medium style={s.greeting}>{hello}, {profile.name.split(' ')[0] || 'Атлет'}!</T></Animated.View>

        <Animated.View entering={enter(1)}>
          <Press label="Начать тренировку" onPress={start} style={s.hero}>
            <Image source={require('../../assets/reference/session-card.jpg')} resizeMode="cover" style={s.heroArt} />
            <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
              <Defs><LinearGradient id="shade" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor="#06080b" stopOpacity={0.95} /><Stop offset="0.48" stopColor="#080b10" stopOpacity={0.65} /><Stop offset="0.93" stopColor="#07090c" stopOpacity={0.02} />
              </LinearGradient></Defs>
              <Rect width="100%" height="100%" fill="url(#shade)" />
            </Svg>
            <View style={s.heroInfo}>
              <View style={s.row}><Icon name="calendar" size={14} color="#a9cffa" /><T style={s.heroDate}>{WEEKDAYS[day]}, {date.getDate()} {MONTHS[date.getMonth()]}</T></View>
              <View>
                <T style={s.kicker}>СЛЕДУЮЩАЯ ТРЕНИРОВКА</T>
                <T medium style={s.title}>Full Body</T>
                <View style={[s.row, { gap: 12, flexWrap: 'wrap' }]}>
                  <View style={s.fact}><Icon name="dumbbell" size={14} /><T style={s.factText}>{workout.exercises.length} упражнений</T></View>
                  <View style={s.fact}><Icon name="clock" size={14} /><T style={s.factText}>{workout.minutes} мин</T></View>
                  <View style={s.fact}><Icon name="repeat" size={14} /><T style={s.factText}>6–10 повт.</T></View>
                </View>
              </View>
              <View style={s.start}><Icon name="play" size={15} color="#0c0e12" /><T medium style={{ color: '#0c0e12', fontSize: 14 }}>Начать тренировку</T></View>
            </View>
          </Press>
        </Animated.View>

        <Animated.View entering={enter(2)}><MuscleCard width={w} muscles={profile.muscles} onEdit={() => router.push('/onboarding')} /></Animated.View>

        <Animated.View entering={enter(3)} style={s.block}>
          <View style={s.between}>
            <View style={s.row}><Icon name="activity" color="#a9cffa" /><T medium style={s.h2}>Круг недели</T></View>
            <Press label="Открыть прогресс" onPress={() => router.push('/progress')}><Icon name="arrowUpRight" color="#aeb6bf" /></Press>
          </View>
          <View style={[s.between, { justifyContent: 'space-around' }]}>
            <View style={{ width: 118, height: 118 }}>
              <Svg width={118} height={118} viewBox="0 0 124 124">
                {DAYS.map((d, i) => <Circle key={d} cx={62} cy={62} r={57} fill="none" strokeWidth={10} stroke={program.days.includes(i) ? '#a9cefa' : '#30343b'} strokeDasharray={`${arc} ${circle - arc}`} rotation={-90 + (i * 360) / 7} origin="62, 62" />)}
              </Svg>
              <View style={s.center}>
                <T medium style={{ fontSize: 32 }}>{thisWeek.length}<T style={{ fontSize: 20, color: '#aeb5bf' }}> / 3</T></T>
                <T style={{ fontSize: 12, color: '#adb3bd' }}>тренировок</T>
              </View>
            </View>
            <View style={{ gap: 14 }}>
              <View><T medium style={s.value}>{volume.toLocaleString('ru-RU')} <T style={s.unit}>кг</T></T><T style={s.caption}>Объём за 7 дней</T></View>
              <View><T medium style={s.value}>{minutes} <T style={s.unit}>мин</T></T><T style={s.caption}>Время в зале</T></View>
            </View>
          </View>
          <View style={s.between}>
            {DAYS.map((d, i) => (
              <View key={d} style={[s.day, i === today && { backgroundColor: 'rgba(255,255,255,0.07)' }]}>
                <T style={{ fontSize: 12, color: program.days.includes(i) ? '#c8e1ff' : '#818894' }}>{d}</T>
                {program.days.includes(i) && <View style={s.plan} />}
              </View>
            ))}
          </View>
        </Animated.View>

        <Animated.View entering={enter(4)} style={s.block}>
          <View style={s.between}>
            <View style={s.row}><Icon name="flame" color="#a9cffa" /><T medium style={s.h2}>Питание</T></View>
            <Press label="Записать приём пищи" onPress={() => router.push('/nutrition')}><Icon name="arrowUpRight" color="#aeb6bf" /></Press>
          </View>
          <T medium style={{ fontSize: 36 }}>{Math.round(food.kcal)} <T style={{ fontSize: 14, color: '#b7bdc6' }}>/ {KCAL.toLocaleString('ru-RU')} ккал</T></T>
          <View style={{ gap: 9 }}>
            {macros.map(([name, value, max, color]) => (
              <View key={name}>
                <View style={s.between}><T style={{ fontSize: 13, color: '#ccd0d7' }}>{name}</T><T style={{ fontSize: 13 }}>{Math.round(value)}<T style={{ fontSize: 13, color: '#9ba3ae' }}> / {max} г</T></T></View>
                <View style={s.rail}><View style={{ height: '100%', width: `${Math.min(100, (value / max) * 100)}%`, backgroundColor: color }} /></View>
              </View>
            ))}
          </View>
        </Animated.View>

        <Press label="Подробнее о прогрессе" onPress={() => router.push('/progress')} style={s.link}>
          <View style={{ flex: 1 }}><T style={{ fontSize: 14 }}>Динамика</T><T style={s.caption}>{history.length} сессий</T></View>
          <Icon name="chevron" />
        </Press>
      </ScrollView>
      <TabBar current="home" />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#090a0c' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  mast: { height: 70, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: 'rgba(213,224,240,0.1)', marginBottom: 4 },
  wordmark: { fontSize: 22, color: '#f7f8fc', letterSpacing: -1, fontStyle: 'italic', fontFamily: 'Jost_500Medium' },
  circle: { width: 39, height: 39, borderRadius: 20, backgroundColor: '#15171a', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  avatar: { backgroundColor: '#c0cedf' },
  dot: { position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: '#aed4ff' },
  greeting: { fontSize: 27, lineHeight: 34, letterSpacing: -0.9 },
  hero: { minHeight: 246, borderRadius: 25, borderWidth: 1, borderColor: 'rgba(255,255,255,0.13)', backgroundColor: '#121418', overflow: 'hidden' },
  heroArt: { position: 'absolute', width: '100%', height: '100%', transform: [{ scaleX: -1 }] },
  heroInfo: { flex: 1, minHeight: 246, padding: 21, gap: 10, justifyContent: 'space-between', alignItems: 'flex-start' },
  heroDate: { fontSize: 12, color: '#d4dfec' },
  kicker: { fontSize: 10.5, letterSpacing: 1.7, color: '#c0d2e7' },
  title: { fontSize: 42, lineHeight: 48, letterSpacing: -1.8, color: '#fff', marginBottom: 6 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  factText: { fontSize: 12, color: '#dbdee4' },
  start: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 43, paddingHorizontal: 18, borderRadius: 40, backgroundColor: '#f5f7fa' },
  block: { borderRadius: 23, borderWidth: 1, borderColor: 'rgba(213,224,240,0.1)', backgroundColor: '#14161a', padding: 18, gap: 14 },
  h2: { fontSize: 18, color: '#f1f4f8' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 25, letterSpacing: -0.8 },
  unit: { fontSize: 14, color: '#b5bbc3' },
  caption: { fontSize: 12, color: '#a2a7b2' },
  day: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  plan: { position: 'absolute', bottom: 2, width: 3, height: 3, borderRadius: 2, backgroundColor: '#95bded' },
  rail: { height: 4, borderRadius: 4, marginTop: 6, backgroundColor: '#30343a', overflow: 'hidden' },
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.03)' },
});
