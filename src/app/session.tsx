import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../backdrop';
import { buildPlan } from '../data/exercises';
import { addWorkoutNotification } from '../data/notifications';
import { useProfile } from '../profile';
import { c, font } from '../theme';
import { completeWorkout, discardDraft, getDraft, getWorkoutHistory, LoggedSet, saveDraft, SessionExercise, WorkoutSession } from '../training/sessions';
import { qualifiesForLoadSuggestion } from '../training/progression';
import { Glass, Press, T } from '../ui';

const blankSet = (): LoggedSet => ({ weightKg: '', reps: '', done: false });

export default function TrainingSession() {
  const { day: dayParam } = useLocalSearchParams<{ day?: string }>();
  const day = Math.max(0, Math.min(6, Number(dayParam) || 0));
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, activeProgram } = useProfile();
  const planDay = useMemo(() => profile ? (activeProgram?.plan ?? buildPlan(profile)).days.find((d) => d.day === day) : undefined, [profile, activeProgram, day]);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [pastSessions, setPastSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveError, setSaveError] = useState('');
  const [savedAt, setSavedAt] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const existing = await getDraft();
        const past = await getWorkoutHistory().catch(() => [] as WorkoutSession[]);
        if (alive) setPastSessions(past);
        // Never overwrite an unfinished session; resume it even if the selected day differs.
        const next = existing ?? {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          day,
          title: planDay?.title ?? 'Full Body',
          startedAt: new Date().toISOString(),
          exercises: (planDay?.exercises ?? []).map((exercise) => ({
            name: exercise.name, part: exercise.part, prescribedSets: exercise.sets, targetReps: exercise.reps,
            sets: Array.from({ length: exercise.sets }, blankSet),
          })),
        } satisfies WorkoutSession;
        if (alive) setSession(next);
        await saveDraft(next);
      } catch {
        if (alive) setSaveError('Не удалось восстановить черновик. Проверьте свободное место на устройстве.');
      } finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, [day, planDay]);

  const persist = useCallback((next: WorkoutSession) => {
    setSession(next);
    setSaveError('');
    saveDraft(next).then(() => setSavedAt(Date.now())).catch(() => setSaveError('Не удалось сохранить подход. Оставьте экран открытым и повторите изменение.'));
  }, []);

  const updateSet = (exerciseIndex: number, setIndex: number, patch: Partial<LoggedSet>) => {
    if (!session) return;
    const exercises = session.exercises.map((exercise, ei) => ei !== exerciseIndex ? exercise : {
      ...exercise,
      sets: exercise.sets.map((set, si) => si === setIndex ? { ...set, ...patch } : set),
    });
    persist({ ...session, exercises });
  };

  const addSet = (exerciseIndex: number) => {
    if (!session) return;
    const exercises = session.exercises.map((exercise, i) => i === exerciseIndex
      ? { ...exercise, sets: [...exercise.sets, blankSet()] }
      : exercise);
    persist({ ...session, exercises });
  };

  const toggleTechnique = (exerciseIndex: number) => {
    if (!session) return;
    const exercises = session.exercises.map((exercise, i) => i === exerciseIndex
      ? { ...exercise, techniqueConfirmed: !exercise.techniqueConfirmed }
      : exercise);
    persist({ ...session, exercises });
  };

  const finish = () => {
    if (!session) return;
    const done = session.exercises.reduce((n, e) => n + e.sets.filter((set) => set.done).length, 0);
    Alert.alert('Завершить тренировку?', `${done} подход${done === 1 ? '' : done < 5 ? 'а' : 'ов'} отмечено как выполненные. Незавершённые подходы останутся в записи как пропущенные.`, [
      { text: 'Продолжить', style: 'cancel' },
      { text: 'Завершить', onPress: () => completeWorkout(session).then(async (saved) => {
        const completedSets = saved.exercises.reduce((sum, exercise) => sum + exercise.sets.filter((set) => set.done).length, 0);
        try { await addWorkoutNotification({ id: saved.id, title: saved.title, finishedAt: saved.finishedAt!, completedSets }); } catch { /* workout history is already saved; notification storage failure must not undo it */ }
        router.replace('/workouts');
      }).catch(() => setSaveError('Не удалось сохранить результат. Черновик сохранён, попробуйте ещё раз.')) },

    ]);
  };

  if (!profile) return <Backdrop><View style={[s.center, { paddingTop: insets.top }]}><T>Сначала заполните профиль</T></View></Backdrop>;
  if (loading || !session) return <Backdrop><View style={[s.center, { paddingTop: insets.top }]}><T>Восстанавливаем тренировку…</T></View></Backdrop>;

  const completed = session.exercises.reduce((n, e) => n + e.sets.filter((set) => set.done).length, 0);
  const total = session.exercises.reduce((n, e) => n + e.sets.length, 0);
  const progress = total ? Math.round((completed / total) * 100) : 0;
  const orderedPast = [...pastSessions].sort((a, b) => Date.parse(b.finishedAt ?? b.startedAt) - Date.parse(a.finishedAt ?? a.startedAt));

  return (
    <Backdrop>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, paddingTop: insets.top + 10, paddingBottom: insets.bottom + 36, gap: 16, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
        <View style={s.header}>
          <Press label="Назад к программе" onPress={() => router.back()} style={s.back}><Ionicons name="chevron-back" size={25} color={c.text} /></Press>
          <View style={{ flex: 1 }}><T style={s.eyebrow}>ТРЕНИРОВКА · {session.title.toUpperCase()}</T><T style={{ fontSize: 30 }}>Рабочий подход</T></View>
        </View>
        {session.day !== day && <Glass style={{ padding: 14 }}><T style={{ color: c.muted }}>Возобновлена незавершённая тренировка. Черновик не был заменён.</T></Glass>}
        <Glass style={{ padding: 18, gap: 10 }}>
          <View style={s.between}><T medium>Выполнено</T><T medium>{completed} / {total}</T></View>
          <View style={s.progressTrack}><View style={[s.progressFill, { width: `${progress}%` }]} /></View>
          <T style={{ color: c.muted, fontSize: 13 }}>{savedAt ? 'Черновик сохранён на устройстве' : 'Изменения сохраняются автоматически'}</T>
        </Glass>
        {session.exercises.map((exercise, ei) => {
          const previous = orderedPast.flatMap((item) => item.exercises).find((item) => item.name === exercise.name);
          const shouldSuggestIncrease = !!previous && qualifiesForLoadSuggestion(previous);
          const previousLoad = previous ? Math.max(0, ...previous.sets.slice(0, previous.prescribedSets).map((set) => Number(set.weightKg)).filter((value) => Number.isFinite(value))) : 0;
          return <Animated.View key={`${exercise.name}-${ei}`} entering={FadeInDown.delay(Math.min(ei, 7) * 35)} layout={LinearTransition.springify().damping(22)}>
            <Glass style={{ padding: 16, gap: 14 }}>
              <View style={s.between}>
                <View style={{ flex: 1, paddingRight: 8 }}><T medium style={{ fontSize: 18 }}>{exercise.name}</T><T style={{ color: c.muted }}>{exercise.part} · цель {exercise.targetReps} повторений</T></View>
                <T style={{ color: c.muted, fontSize: 12 }}>{exercise.prescribedSets} раб. подх.</T>
              </View>
              {shouldSuggestIncrease && previous && <View style={s.suggestion}>
                <Ionicons name="trending-up-outline" size={19} color={c.text} />
                <T style={{ flex: 1, fontSize: 12 }}>В прошлой сессии {previous.prescribedSets} подхода достигли верхней границы ({previous.targetReps.split(/[–-]/).at(-1)} повторений) при {previousLoad} кг; ты отметил технику как чистую. Можно попробовать немного увеличить вес, если он комфортен. Выбери его сам — приложение ничего не меняет автоматически.</T>
              </View>}
              {exercise.sets.map((set, si) => (
                <View key={si} style={[s.setRow, set.done && s.setDone]}>
                  <T style={s.setNumber}>{String(si + 1).padStart(2, '0')}</T>
                  <View style={s.field}><T style={s.fieldLabel}>КГ</T><TextInput accessibilityLabel={`${exercise.name}, подход ${si + 1}, вес`} keyboardType="decimal-pad" value={set.weightKg} onChangeText={(v) => updateSet(ei, si, { weightKg: v.replace(',', '.').replace(/[^0-9.]/g, '') })} placeholder="—" placeholderTextColor={c.muted} style={s.input} /></View>
                  <View style={s.field}><T style={s.fieldLabel}>ПОВТ.</T><TextInput accessibilityLabel={`${exercise.name}, подход ${si + 1}, повторения`} keyboardType="number-pad" value={set.reps} onChangeText={(v) => updateSet(ei, si, { reps: v.replace(/[^0-9]/g, '') })} placeholder="6–10" placeholderTextColor={c.muted} style={s.input} /></View>
                  <Press label={set.done ? 'Снять отметку подхода' : 'Отметить подход выполненным'} onPress={() => updateSet(ei, si, { done: !set.done })} style={[s.check, set.done && s.checkOn]}>
                    <Ionicons name={set.done ? 'checkmark' : 'add'} size={22} color={set.done ? '#101010' : c.text} />
                  </Press>
                </View>
              ))}
              <Press label={exercise.techniqueConfirmed ? 'Снять подтверждение правильной техники' : 'Подтвердить правильную технику во всех подходах'} onPress={() => toggleTechnique(ei)} style={s.techniqueToggle}>
                <Ionicons name={exercise.techniqueConfirmed ? 'checkmark-circle' : 'checkmark-circle-outline'} size={18} color={exercise.techniqueConfirmed ? c.text : c.muted} />
                <T style={{ color: exercise.techniqueConfirmed ? c.text : c.muted, fontSize: 12 }}>{exercise.techniqueConfirmed ? 'Подтверждено: техника чистая во всех сетах' : 'Подтвердить чистую технику во всех сетах'}</T>
              </Press>
              <Press label="Добавить подход" onPress={() => addSet(ei)} style={s.addSet}><Ionicons name="add" size={18} color={c.muted} /><T style={{ color: c.muted, fontSize: 13 }}>Добавить подход</T></Press>
            </Glass>
          </Animated.View>;
        })}
        {!!saveError && <T style={{ color: '#FF9B9B' }}>{saveError}</T>}
        <Press label="Завершить тренировку" onPress={finish} style={s.finish}><T medium style={{ color: '#101010', fontSize: 18 }}>Завершить тренировку</T><Ionicons name="arrow-forward" size={20} color="#101010" /></Press>
        <Press label="Отменить тренировку" onPress={() => Alert.alert('Удалить черновик?', 'Записанные подходы этой тренировки будут удалены.', [
          { text: 'Продолжить', style: 'cancel' },
          { text: 'Удалить черновик', style: 'destructive', onPress: () => discardDraft().then(() => router.replace('/workouts')).catch(() => setSaveError('Не удалось удалить черновик.')) },
        ])} style={{ alignSelf: 'center', padding: 10 }}><T style={{ color: c.muted }}>Отменить тренировку</T></Press>
      </ScrollView>
    </Backdrop>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { padding: 4 },
  eyebrow: { fontSize: 11, letterSpacing: 1.5, color: c.muted },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressTrack: { height: 4, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#D4D4D0', borderRadius: 4 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 9, padding: 8, borderWidth: 1, borderColor: c.line, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.025)' },
  setDone: { borderColor: 'rgba(235,235,230,0.52)', backgroundColor: 'rgba(255,255,255,0.09)' },
  setNumber: { width: 27, color: c.muted, fontSize: 13, fontVariant: ['tabular-nums'] },
  field: { flex: 1, minWidth: 55, gap: 2 },
  fieldLabel: { color: c.muted, fontSize: 9, letterSpacing: 1 },
  input: { color: c.text, fontFamily: font.medium, fontSize: 17, padding: 0, minHeight: 26 },
  check: { width: 39, height: 39, borderRadius: 14, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  checkOn: { borderColor: '#E6E6E2', backgroundColor: '#E6E6E2' },
  addSet: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 },
  techniqueToggle: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 3 },
  suggestion: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', borderRadius: 14, padding: 11, backgroundColor: 'rgba(255,255,255,0.045)' },
  finish: { borderRadius: 19, backgroundColor: '#E7E7E3', minHeight: 56, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});
