import { Ionicons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loader } from '../art/Ouroboros';
import { Backdrop } from '../backdrop';
import { buildPlan, fmtRest } from '../data/exercises';
import { LoggedExercise, saveWorkoutLog, todayKey } from '../data/store';
import { DAYS, useProfile } from '../profile';
import { c, font, radius, space } from '../theme';
import { Glass, Press, T } from '../ui';

export default function WorkoutSession() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { dayIdx } = useLocalSearchParams<{ dayIdx?: string }>();
  const { profile, loading } = useProfile();

  const [exercises, setExercises] = useState<LoggedExercise[]>([]);
  const [restLeft, setRestLeft] = useState(0);
  const [finished, setFinished] = useState(false);
  const [savedVolume, setSavedVolume] = useState(0);

  useEffect(() => {
    if (!profile) return;
    const { days } = buildPlan(profile);
    const idx = Math.max(0, Math.min(days.length - 1, parseInt(dayIdx || '0', 10) || 0));
    const planDay = days[idx];
    setExercises(
      planDay.exercises.map((ex) => ({
        name: ex.name,
        part: ex.part,
        sets: Array.from({ length: ex.sets }, () => ({ weight: 0, reps: 8, done: false })),
      }))
    );
  }, [profile, dayIdx]);

  useEffect(() => {
    if (restLeft <= 0) return;
    const t = setTimeout(() => setRestLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [restLeft]);

  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;

  const { days } = buildPlan(profile);
  const idx = Math.max(0, Math.min(days.length - 1, parseInt(dayIdx || '0', 10) || 0));
  const planDay = days[idx];

  const updateSet = (exI: number, setI: number, field: 'weight' | 'reps', raw: string) => {
    const val = field === 'weight' ? parseFloat(raw.replace(',', '.')) : parseInt(raw, 10);
    setExercises((prev) =>
      prev.map((ex, i) =>
        i !== exI
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st, j) =>
                j !== setI ? st : { ...st, [field]: Number.isFinite(val) ? val : 0 }
              ),
            }
      )
    );
  };

  const toggleDone = (exI: number, setI: number, restSec: number) => {
    setExercises((prev) =>
      prev.map((ex, i) =>
        i !== exI
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((st, j) => {
                if (j !== setI) return st;
                const nextDone = !st.done;
                if (nextDone) setRestLeft(restSec);
                return { ...st, done: nextDone };
              }),
            }
      )
    );
  };

  const totalDone = exercises.reduce((acc, ex) => acc + ex.sets.filter((s) => s.done).length, 0);
  const totalSets = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);

  const handleFinish = async () => {
    const totalVolume = exercises.reduce(
      (sum, ex) =>
        sum + ex.sets.filter((s) => s.done).reduce((s2, st) => s2 + st.weight * st.reps, 0),
      0
    );
    await saveWorkoutLog({
      id: `${Date.now()}`,
      date: todayKey(),
      dayIndex: planDay.day,
      focus: planDay.focus,
      minutes: planDay.minutes,
      exercises,
      totalVolume,
    });
    setSavedVolume(totalVolume);
    setFinished(true);
  };

  if (finished) {
    return (
      <Backdrop>
        <View style={[s.center, { padding: 24 }]}>
          <Animated.View entering={FadeInUp.duration(450)} style={{ width: '100%', maxWidth: 420 }}>
            <Glass style={s.doneCard}>
              <Ionicons name="checkmark-circle-outline" size={52} color={c.text} />
              <T style={{ fontSize: 28 }}>Тренировка завершена</T>
              <T style={{ color: c.muted, textAlign: 'center' }}>
                {planDay.focus} · выполнено подходов: {totalDone}/{totalSets}
              </T>
              <T medium style={{ fontSize: 20 }}>
                Тоннаж: {Math.round(savedVolume)} кг
              </T>
              <Press label="К тренировкам" style={s.primaryBtn} onPress={() => router.replace('/workouts')}>
                <T medium style={{ color: '#000', fontSize: 15 }}>Готово</T>
              </Press>
            </Glass>
          </Animated.View>
        </View>
      </Backdrop>
    );
  }

  return (
    <Backdrop>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            padding: 20,
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 110,
            gap: space.md,
            maxWidth: 500,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <View style={s.header}>
            <Press label="Назад" onPress={() => router.back()} style={s.backBtn}>
              <Ionicons name="chevron-back" size={22} color={c.text} />
            </Press>
            <View style={{ flex: 1 }}>
              <T style={{ color: c.muted, fontSize: 12 }}>{DAYS[planDay.day].toUpperCase()} · {totalDone}/{totalSets}</T>
              <T style={{ fontSize: 24 }}>{planDay.focus}</T>
            </View>
          </View>

          {restLeft > 0 && (
            <Animated.View entering={FadeInDown.duration(220)}>
              <Glass style={s.timerBar}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="timer-outline" size={18} color={c.text} />
                  <T medium style={{ fontSize: 16 }}>Отдых: {fmtRest(restLeft)}</T>
                </View>
                <Press label="Пропустить" onPress={() => setRestLeft(0)}>
                  <T style={{ color: c.muted, fontSize: 13 }}>Сброс</T>
                </Press>
              </Glass>
            </Animated.View>
          )}

          {exercises.map((ex, exI) => {
            const meta = planDay.exercises[exI];
            return (
              <Animated.View key={ex.name} entering={FadeInDown.delay(Math.min(exI, 5) * 60).duration(320)}>
                <Glass style={s.exCard}>
                  <View>
                    <T medium style={{ fontSize: 17 }}>{ex.name}</T>
                    <T style={{ color: c.muted, fontSize: 12 }}>
                      {ex.part} · цель {meta?.reps ?? '6–10'} повт. · отдых {meta ? fmtRest(meta.rest) : '2 мин'}
                    </T>
                  </View>
                  {ex.sets.map((st, setI) => (
                    <View key={setI} style={[s.setRow, st.done && s.setDone]}>
                      <T style={{ width: 22, color: c.muted, fontSize: 13 }}>{setI + 1}</T>
                      <TextInput
                        style={s.numInput}
                        keyboardType="decimal-pad"
                        placeholder="кг"
                        placeholderTextColor={c.muted}
                        value={st.weight ? String(st.weight) : ''}
                        onChangeText={(v) => updateSet(exI, setI, 'weight', v)}
                      />
                      <TextInput
                        style={s.numInput}
                        keyboardType="number-pad"
                        placeholder="повт."
                        placeholderTextColor={c.muted}
                        value={st.reps ? String(st.reps) : ''}
                        onChangeText={(v) => updateSet(exI, setI, 'reps', v)}
                      />
                      <Press
                        label={`Подход ${setI + 1}`}
                        style={[s.checkBtn, st.done && s.checkBtnOn]}
                        onPress={() => toggleDone(exI, setI, meta?.rest ?? 120)}
                      >
                        <Ionicons name="checkmark" size={16} color={st.done ? '#000' : c.muted} />
                      </Press>
                    </View>
                  ))}
                </Glass>
              </Animated.View>
            );
          })}

          <Press label="Завершить тренировку" style={s.primaryBtn} onPress={handleFinish}>
            <T medium style={{ color: '#000', fontSize: 16 }}>Завершить тренировку</T>
          </Press>
        </ScrollView>
      </KeyboardAvoidingView>
    </Backdrop>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  doneCard: { padding: 28, alignItems: 'center', gap: 14, borderRadius: radius.xl },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: c.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerBar: {
    padding: 14,
    borderRadius: radius.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderColor: c.lineStrong,
  },
  exCard: { padding: 16, gap: 10, borderRadius: radius.lg },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: c.line,
  },
  setDone: { opacity: 0.72 },
  numInput: {
    flex: 1,
    fontFamily: font.medium,
    fontSize: 15,
    color: c.text,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: radius.sm,
    paddingVertical: 7,
    textAlign: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  checkBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: c.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnOn: { backgroundColor: c.text, borderColor: c.text },
  primaryBtn: {
    backgroundColor: c.text,
    borderRadius: radius.md,
    paddingVertical: 15,
    paddingHorizontal: 24,
    alignItems: 'center',
    marginTop: 8,
  },
});
