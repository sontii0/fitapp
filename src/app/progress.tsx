import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loader, OuroborosMark } from '../art/Ouroboros';
import { Backdrop } from '../backdrop';
import { MuscleMapRN } from '../components/MuscleMapRN';
import {
  addWeightEntry,
  getWeightEntries,
  getWorkoutLogs,
  todayKey,
  WeightEntry,
  WorkoutLog,
} from '../data/store';
import { useProfile } from '../profile';
import { TabBar } from '../tabbar';
import { c, font, radius, space } from '../theme';
import { Glass, Press, T } from '../ui';

export default function Progress() {
  const insets = useSafeAreaInsets();
  const { profile, loading } = useProfile();
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [kgInput, setKgInput] = useState('');

  useEffect(() => {
    getWorkoutLogs().then(setLogs);
    getWeightEntries().then(setWeights);
  }, []);

  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;

  const totalVolume = logs.reduce((sum, l) => sum + l.totalVolume, 0);
  const currentWeight = weights.length > 0 ? weights[0].kg : profile.weightKg;

  const handleSaveWeight = async () => {
    const val = parseFloat(kgInput.replace(',', '.'));
    if (!Number.isFinite(val) || val < 30 || val > 250) return;
    const next = await addWeightEntry({ date: todayKey(), kg: Math.round(val * 10) / 10 });
    setWeights(next);
    setKgInput('');
  };

  return (
    <Backdrop>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 20,
          paddingTop: insets.top + 14,
          paddingBottom: insets.bottom + 120,
          gap: space.lg,
          maxWidth: 500,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <T style={{ fontSize: 32 }}>Прогресс</T>
            <T style={{ color: c.muted, fontSize: 14 }}>Реальные показатели и история</T>
          </View>
          <OuroborosMark size={34} color={c.silver} />
        </View>

        <View style={s.statsRow}>
          <Glass style={s.statCard}>
            <T numberOfLines={1} adjustsFontSizeToFit style={s.statLabel}>ТРЕНИРОВОК</T>
            <T medium numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 26 }}>{logs.length}</T>
          </Glass>
          <Glass style={s.statCard}>
            <T numberOfLines={1} adjustsFontSizeToFit style={s.statLabel}>ТОННАЖ</T>
            <T medium numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 26 }}>
              {totalVolume > 0 ? `${(totalVolume / 1000).toFixed(1)} т` : '0 т'}
            </T>
          </Glass>
          <Glass style={s.statCard}>
            <T numberOfLines={1} adjustsFontSizeToFit style={s.statLabel}>ВЕС</T>
            <T medium numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 26 }}>{currentWeight}</T>
          </Glass>
        </View>

        <View style={{ gap: 10 }}>
          <T style={s.secTitle}>ПРИОРИТЕТЫ НЕДЕЛИ</T>
          <MuscleMapRN muscles={profile.muscles} />
        </View>

        <View style={{ gap: 10 }}>
          <T style={s.secTitle}>ЗАМЕР МАССЫ ТЕЛА</T>
          <Glass style={s.weightBox}>
            <TextInput
              style={s.input}
              placeholder={`Например, ${currentWeight}`}
              placeholderTextColor={c.muted}
              keyboardType="decimal-pad"
              value={kgInput}
              onChangeText={setKgInput}
            />
            <Press label="Сохранить вес" style={s.saveBtn} onPress={handleSaveWeight}>
              <T medium style={{ color: '#070707', fontSize: 14 }}>Сохранить</T>
            </Press>
          </Glass>
          {weights.length > 0 && (
            <Glass style={{ padding: 14, gap: 8, borderRadius: radius.md }}>
              {weights.slice(0, 7).map((w) => (
                <View key={w.date} style={s.between}>
                  <T style={{ color: c.muted, fontSize: 13 }}>{w.date}</T>
                  <T medium style={{ fontSize: 15 }}>{w.kg} кг</T>
                </View>
              ))}
            </Glass>
          )}
        </View>

        <View style={{ gap: 10 }}>
          <T style={s.secTitle}>ИСТОРИЯ ТРЕНИРОВОК ({logs.length})</T>
          {logs.length === 0 ? (
            <Glass style={{ padding: 20, alignItems: 'center', gap: 6 }}>
              <T style={{ color: c.secondary }}>История пока пуста</T>
              <T style={{ color: c.muted, fontSize: 13, textAlign: 'center' }}>
                Завершённые тренировки и рабочие веса появятся здесь автоматически.
              </T>
            </Glass>
          ) : (
            logs.slice(0, 15).map((log) => (
              <Glass key={log.id} style={s.logCard}>
                <View style={s.between}>
                  <T medium style={{ fontSize: 15.5, flex: 1, paddingRight: 8 }}>{log.focus}</T>
                  <T style={{ color: c.muted, fontSize: 12 }}>{log.date}</T>
                </View>
                <T style={{ color: c.muted, fontSize: 13 }}>
                  {log.exercises.length} упр. · ~{log.minutes} мин · {Math.round(log.totalVolume)} кг
                </T>
              </Glass>
            ))
          )}
        </View>
      </ScrollView>
      <TabBar current="progress" />
    </Backdrop>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statsRow: { flexDirection: 'row', gap: 8 },
  statCard: { flex: 1, padding: 12, borderRadius: radius.md, gap: 4 },
  statLabel: { color: c.muted, fontSize: 10, letterSpacing: 0.6 },
  secTitle: { fontSize: 12.5, color: c.muted, letterSpacing: 1.5 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  weightBox: { flexDirection: 'row', gap: 10, padding: 10, borderRadius: radius.md, alignItems: 'center' },
  input: {
    flex: 1,
    fontFamily: font.regular,
    fontSize: 16,
    color: c.text,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  saveBtn: {
    backgroundColor: c.text,
    borderRadius: radius.sm,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  logCard: { padding: 16, borderRadius: radius.md, gap: 4 },
});
