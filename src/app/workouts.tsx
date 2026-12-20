import { Ionicons } from '@expo/vector-icons';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loader } from '../art/Ouroboros';
import { Backdrop } from '../backdrop';
import { CATALOG, buildPlan, fmtRest } from '../data/exercises';
import { CATALOG_GROUPS, DAYS, profilesMatch, useProfile } from '../profile';
import { TabBar } from '../tabbar';
import { c, font } from '../theme';
import { getWorkoutHistory, WorkoutSession } from '../training/sessions';
import { Glass, Press, T } from '../ui';

const Pill = ({ t, on, onPress }: { t: string; on: boolean; onPress: () => void }) => (
  <Press label={t} onPress={onPress} style={[s.pill, on && s.pillOn]}><T medium={on} style={{ fontSize: 14, color: on ? '#101010' : c.text }}>{t}</T></Press>
);

export default function Workouts() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, activeProgram, loading } = useProfile();
  const [tab, setTab] = useState<'plan' | 'catalog'>('plan');
  const [open, setOpen] = useState<number | null>(0);
  const [q, setQ] = useState('');
  const [mus, setMus] = useState<string | null>(null);
  const [history, setHistory] = useState<WorkoutSession[]>([]);
  const [historyError, setHistoryError] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    getWorkoutHistory().then((items) => { if (active) { setHistory(items); setHistoryError(false); } }).catch(() => { if (active) setHistoryError(true); });
    return () => { active = false; };
  }, []));
  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;
  const { days: plan, notes } = activeProgram?.plan ?? buildPlan(profile);
  const programNeedsReview = !!activeProgram && !profilesMatch(activeProgram.profile, profile);
  const list = CATALOG.filter((e) => (!mus || CATALOG_GROUPS[mus].includes(e.part)) && e.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Backdrop>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 130, gap: 16, maxWidth: 500, width: '100%', alignSelf: 'center' }}>
        <Animated.View entering={FadeInDown.duration(600)}>
          <T style={{ fontSize: 36 }}>Тренировки</T>
          <T style={{ color: c.muted }}>Full Body · 3 тренировки в неделю</T>
        </Animated.View>
        <View style={s.row}>
          <Pill t="Моя программа" on={tab === 'plan'} onPress={() => setTab('plan')} />
          <Pill t="Каталог упражнений" on={tab === 'catalog'} onPress={() => setTab('catalog')} />
        </View>
        {tab === 'plan' && programNeedsReview && <Press label="Обновить программу под новые параметры" onPress={() => router.push('/onboarding')}>
          <Glass style={{ padding: 14, borderRadius: 18 }}><T medium>Параметры профиля изменены</T><T style={{ color: c.muted, fontSize: 13 }}>Текущая программа сохранена без изменений. Нажми, чтобы посмотреть новую и подтвердить её.</T></Glass>
        </Press>}

        {tab === 'plan' ? (
          <>
            {plan.map((d, i) => (
              <Animated.View key={d.day} entering={FadeInDown.delay(100 + i * 90).duration(550)} layout={LinearTransition.springify().damping(20)}>
                <Press label={`Показать упражнения: ${d.title}`} onPress={() => setOpen(open === i ? null : i)}>
                  <Glass style={{ padding: 18, gap: 4 }}>
                    <View style={s.between}>
                      <View style={{ flex: 1 }}>
                        <T style={{ color: c.lime, fontSize: 13 }}>{DAYS[d.day].toUpperCase()}</T>
                        <T style={{ fontSize: d.focus.length > 24 ? 20 : 26 }}>{d.focus}</T>
                        <T style={{ color: c.muted, fontSize: 14 }}>{d.exercises.length} упр. · ~{d.minutes} мин</T>
                      </View>
                    </View>
                    {open === i && d.exercises.map((e, k) => (
                      <Animated.View key={e.name} entering={FadeInDown.delay(k * 45)} style={s.ex}>
                        <View style={{ flex: 1 }}><T medium>{e.name}</T><T style={{ color: c.muted, fontSize: 13 }}>{e.part} · отдых {fmtRest(e.rest)}{e.indirect.length ? ` · косвенно: ${e.indirect.join(', ').toLowerCase()}` : ''}</T></View>
                        <T medium style={{ fontSize: 17 }}>{e.sets} × {e.reps}</T>
                      </Animated.View>
                    ))}
                  </Glass>
                </Press>
                <Press label={`Начать тренировку ${DAYS[d.day]}`} onPress={() => router.push({ pathname: '/session', params: { day: String(d.day) } })} style={s.start}>
                  <T medium style={{ color: '#111', fontSize: 16 }}>Начать тренировку</T><Ionicons name="arrow-forward" size={19} color="#111" />
                </Press>
              </Animated.View>
            ))}
            {notes.map((n) => <T key={n} style={{ color: '#FFB27A', fontSize: 13 }}>{n}</T>)}
            <T style={{ color: c.muted, fontSize: 13 }}>Прогрессия: начни с 6–9 повторений и доводи до 10 с чистой техникой; затем при желании увеличь вес вручную и вернись к комфортному числу повторений. Вес автоматически не повышается. Отказ в каждом подходе не нужен. Это общая рекомендация, а не медицинское назначение.</T>
            <View style={{ gap: 10, marginTop: 8 }}>
              <View style={s.between}><T style={{ fontSize: 23 }}>История</T><T style={{ color: c.muted, fontSize: 13 }}>{history.length} тренировок</T></View>
              {historyError ? <T style={{ color: '#FF9B9B' }}>Не удалось загрузить локальную историю.</T> : history.length === 0 ? (
                <Glass style={{ padding: 18, gap: 5 }}><T medium>Пока нет завершённых тренировок</T><T style={{ color: c.muted, fontSize: 13 }}>После первой сессии её дата и выполненные подходы появятся здесь.</T></Glass>
              ) : history.slice(0, 10).map((item) => {
                const done = item.exercises.reduce((n, ex) => n + ex.sets.filter((set) => set.done).length, 0);
                const when = new Date(item.finishedAt ?? item.startedAt);
                return <Glass key={item.id} style={s.historyItem}>
                  <View style={{ flex: 1 }}><T medium>{when.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} · {item.title}</T><T style={{ color: c.muted, fontSize: 13 }}>{done} подходов отмечено · {item.exercises.length} упражнений</T></View>
                  <Ionicons name="checkmark-circle-outline" size={22} color={c.muted} />
                </Glass>;
              })}
            </View>
          </>
        ) : (
          <>
            <TextInput style={s.input} placeholder="Поиск упражнения" placeholderTextColor={c.muted} value={q} onChangeText={setQ} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <Pill t="Все мышцы" on={!mus} onPress={() => setMus(null)} />
              {Object.keys(CATALOG_GROUPS).map((m) => <Pill key={m} t={m} on={mus === m} onPress={() => setMus(mus === m ? null : m)} />)}
            </ScrollView>
            <T style={{ color: c.muted, fontSize: 13 }}>Найдено: {list.length}</T>
            {list.map((e, i) => (
              <Animated.View key={e.name} entering={FadeInDown.delay(Math.min(i, 8) * 35)}>
                <Glass style={s.item}><View style={{ flex: 1 }}><T medium>{e.name}</T><T style={{ color: c.muted, fontSize: 13 }}>{e.part} · {e.eq}</T></View>{e.main && <T style={{ color: c.lime, fontSize: 12 }}>базовое</T>}</Glass>
              </Animated.View>
            ))}
          </>
        )}
      </ScrollView>
      <TabBar current="workouts" />
    </Backdrop>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pill: { borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: 'rgba(255,255,255,0.04)' },
  pillOn: { backgroundColor: c.lime, borderColor: c.lime },
  ex: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 12, marginTop: 12, borderTopWidth: 1, borderColor: c.line },
  start: { marginTop: 9, borderRadius: 16, backgroundColor: '#E7E7E3', minHeight: 48, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  historyItem: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20 },
  item: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20 },
  input: { fontFamily: font.regular, fontSize: 17, color: c.text, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, backgroundColor: 'rgba(255,255,255,0.05)' },
});
