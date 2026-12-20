import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loader } from '../art/Ouroboros';
import { Backdrop } from '../backdrop';
import { CATALOG, buildPlan, fmtRest } from '../data/exercises';
import { CATALOG_GROUPS, DAYS, useProfile } from '../profile';
import { TabBar } from '../tabbar';
import { c, font } from '../theme';
import { Glass, Press, T } from '../ui';

const Pill = ({ t, on, onPress, flex }: { t: string; on: boolean; onPress: () => void; flex?: boolean }) => (
  <Press label={t} onPress={onPress} style={[s.pill, on && s.pillOn, flex && { flex: 1, alignItems: 'center' }]}>
    <T medium={on} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 13.5, color: on ? '#070707' : c.text }}>{t}</T>
  </Press>
);

export default function Workouts() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, loading } = useProfile();
  const [tab, setTab] = useState<'plan' | 'catalog'>('plan');
  const [open, setOpen] = useState<number | null>(0);
  const [q, setQ] = useState('');
  const [mus, setMus] = useState<string | null>(null);
  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;
  const { days: plan, notes } = buildPlan(profile);
  const list = CATALOG.filter((e) => (!mus || CATALOG_GROUPS[mus].includes(e.part)) && e.name.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <Backdrop>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 20,
          paddingTop: insets.top + 14,
          paddingBottom: insets.bottom + 120,
          gap: 14,
          maxWidth: 500,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View>
          <T style={{ fontSize: 32 }}>Тренировки</T>
          <T style={{ color: c.muted, fontSize: 14 }}>Full Body · 3 тренировки в неделю</T>
        </View>
        <View style={s.row}>
          <Pill flex t="Моя программа" on={tab === 'plan'} onPress={() => setTab('plan')} />
          <Pill flex t="Каталог" on={tab === 'catalog'} onPress={() => setTab('catalog')} />
        </View>

        {tab === 'plan' ? (
          <>
            {plan.map((d, i) => (
              <Animated.View key={d.day} layout={LinearTransition.springify().damping(22)}>
                <Glass style={{ padding: 18, gap: 4 }}>
                  <Press label={d.title} onPress={() => setOpen(open === i ? null : i)} style={s.between}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <T style={{ color: c.silver, fontSize: 12, letterSpacing: 1.4 }}>{DAYS[d.day].toUpperCase()}</T>
                      <T style={{ fontSize: d.focus.length > 24 ? 19 : 24, marginTop: 2 }}>{d.focus}</T>
                      <T style={{ color: c.muted, fontSize: 13.5, marginTop: 2 }}>{d.exercises.length} упр. · ~{d.minutes} мин</T>
                    </View>
                    <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={20} color={c.muted} />
                  </Press>
                  {open === i && d.exercises.map((e, k) => (
                    <Animated.View key={e.name} entering={FadeInDown.delay(k * 35)} style={s.ex}>
                      <View style={{ flex: 1 }}>
                        <T medium>{e.name}</T>
                        <T style={{ color: c.muted, fontSize: 12.5 }}>
                          {e.part} · отдых {fmtRest(e.rest)}{e.indirect.length ? ` · косвенно: ${e.indirect.join(', ').toLowerCase()}` : ''}
                        </T>
                      </View>
                      <T medium style={{ fontSize: 16 }}>{e.sets} × {e.reps}</T>
                    </Animated.View>
                  ))}
                  {open === i && (
                    <Press label="Начать тренировку" style={s.startBtn} onPress={() => router.push({ pathname: '/workout-session', params: { dayIdx: String(i) } })}>
                      <T medium style={{ color: '#070707', fontSize: 14.5 }}>Начать тренировку</T>
                    </Press>
                  )}
                </Glass>
              </Animated.View>
            ))}
            {notes.map((n) => <T key={n} style={{ color: '#FFB27A', fontSize: 13 }}>{n}</T>)}
            <T style={{ color: c.muted, fontSize: 12.5, lineHeight: 18 }}>
              Прогрессия: начните с 6–9 повторений и доводите до 10 с чистой техникой, затем повышайте вес и начинайте цикл заново. Отказ в каждом подходе не нужен.
            </T>
          </>
        ) : (
          <>
            <TextInput style={s.input} placeholder="Поиск упражнения" placeholderTextColor={c.muted} value={q} onChangeText={setQ} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
              <Pill t="Все мышцы" on={!mus} onPress={() => setMus(null)} />
              {Object.keys(CATALOG_GROUPS).map((m) => <Pill key={m} t={m} on={mus === m} onPress={() => setMus(mus === m ? null : m)} />)}
            </ScrollView>
            <T style={{ color: c.muted, fontSize: 13 }}>Найдено: {list.length}</T>
            {list.map((e) => (
              <Glass key={e.name} style={s.item}>
                <View style={{ flex: 1 }}><T medium>{e.name}</T><T style={{ color: c.muted, fontSize: 13 }}>{e.part} · {e.eq}</T></View>
                {e.main && <T style={{ color: c.silver, fontSize: 12 }}>базовое</T>}
              </Glass>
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
  pill: { borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: 'rgba(255,255,255,0.04)' },
  pillOn: { backgroundColor: c.text, borderColor: c.text },
  ex: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 12, marginTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  item: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20 },
  input: { fontFamily: font.regular, fontSize: 16, color: c.text, borderWidth: 1, borderColor: c.line, borderRadius: 18, padding: 14, backgroundColor: 'rgba(255,255,255,0.05)' },
  startBtn: { marginTop: 14, backgroundColor: c.text, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
});
