import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Polyline, Text as SvgText } from 'react-native-svg';
import { Backdrop } from '../backdrop';
import { BodyMeasurement, deleteMeasurement, measurementsForPeriod, readMeasurements, saveMeasurement, updateMeasurement } from '../data/measurements';
import { localDateKey } from '../data/nutrition';
import { TabBar } from '../tabbar';
import { c, font } from '../theme';
import { exercisesWithWeights, Period, sessionsForPeriod, summarizeTraining, TrendPoint, weightTrend } from '../training/analytics';
import { getWorkoutHistory, WorkoutSession } from '../training/sessions';
import { Glass, Press, T } from '../ui';

const PERIODS: { label: string; days: Period }[] = [
  { label: '7 дней', days: 7 }, { label: '30 дней', days: 30 }, { label: '90 дней', days: 90 }, { label: 'Всё время', days: 'all' },
];
const fmt = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 1 });
const dateLabel = (value: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) => new Date(value).toLocaleDateString('ru-RU', options);

function WeightChart({ points, width, onSelect }: { points: TrendPoint[]; width: number; onSelect: (point: TrendPoint) => void }) {
  const height = 210;
  const left = 42, right = 14, top = 18, bottom = 34;
  const chartW = width - left - right, chartH = height - top - bottom;
  const values = points.map((point) => point.weightKg);
  const minValue = Math.min(...values), maxValue = Math.max(...values);
  const pad = maxValue === minValue ? Math.max(2, minValue * 0.05) : (maxValue - minValue) * 0.18;
  const min = Math.max(0, minValue - pad), max = maxValue + pad;
  const coords = points.map((point, index) => ({
    x: points.length === 1 ? left + chartW / 2 : left + chartW * index / (points.length - 1),
    y: top + chartH - (point.weightKg - min) / (max - min || 1) * chartH,
    point,
  }));
  const linePoints = coords.map(({ x, y }) => `${x},${y}`).join(' ');
  const ticks = [max, min + (max - min) / 2, min];
  return (
    <Svg width={width} height={height} accessibilityLabel="График наибольшего рабочего веса по тренировкам">
      {ticks.map((value, index) => {
        const y = top + chartH * index / 2;
        return <Fragment key={`grid-${index}`}>
          <Line x1={left} y1={y} x2={width - right} y2={y} stroke="rgba(255,255,255,0.12)" strokeDasharray="3 5" />
          <SvgText x={left - 8} y={y + 4} fill="#92928F" fontSize="10" textAnchor="end">{fmt(value)}</SvgText>
        </Fragment>;
      })}
      {coords.length > 1 && <Polyline points={linePoints} fill="none" stroke="#E7E7E3" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
      {coords.map(({ x, y, point }, index) => <Circle key={point.sessionId} cx={x} cy={y} r={index === coords.length - 1 ? 5 : 4} fill={index === coords.length - 1 ? '#F1F1ED' : '#92928F'} stroke="#101010" strokeWidth="2" onPress={() => onSelect(point)} />)}
      {coords.length > 0 && <>
        <SvgText x={left} y={height - 8} fill="#92928F" fontSize="10">{dateLabel(coords[0].point.date)}</SvgText>
        {coords.length > 1 && <SvgText x={width - right} y={height - 8} fill="#92928F" fontSize="10" textAnchor="end">{dateLabel(coords[coords.length - 1].point.date)}</SvgText>}
      </>}
    </Svg>
  );
}

function BodyWeightChart({ points, width }: { points: BodyMeasurement[]; width: number }) {
  const height = 170, left = 40, right = 12, top = 14, bottom = 30;
  const chartW = width - left - right, chartH = height - top - bottom;
  const values = points.map((point) => point.weightKg);
  const low = Math.min(...values), high = Math.max(...values);
  const pad = high === low ? Math.max(0.5, high * 0.01) : (high - low) * 0.18;
  const min = Math.max(0, low - pad), max = high + pad;
  const coords = points.map((point, index) => ({
    x: points.length === 1 ? left + chartW / 2 : left + chartW * index / (points.length - 1),
    y: top + chartH - (point.weightKg - min) / (max - min || 1) * chartH,
    point,
  }));
  return <Svg width={width} height={height} accessibilityLabel="Сохранённые измерения массы тела">
    {[max, min + (max - min) / 2, min].map((value, index) => {
      const y = top + chartH * index / 2;
      return <Fragment key={`body-grid-${index}`}>
        <Line x1={left} y1={y} x2={width - right} y2={y} stroke="rgba(255,255,255,0.12)" strokeDasharray="3 5" />
        <SvgText x={left - 7} y={y + 4} fill="#92928F" fontSize="9" textAnchor="end">{fmt(value)}</SvgText>
      </Fragment>;
    })}
    {coords.length > 1 && <Polyline points={coords.map(({ x, y }) => `${x},${y}`).join(' ')} fill="none" stroke="#D1D1CD" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
    {coords.map(({ x, y, point }) => <Circle key={point.id} cx={x} cy={y} r={4} fill="#F1F1ED" stroke="#101010" strokeWidth="2" />)}
    {coords.length > 0 && <>
      <SvgText x={left} y={height - 7} fill="#92928F" fontSize="9">{bodyDateLabel(coords[0].point.date)}</SvgText>
      {coords.length > 1 && <SvgText x={width - right} y={height - 7} fill="#92928F" fontSize="9" textAnchor="end">{bodyDateLabel(coords[coords.length - 1].point.date)}</SvgText>}
    </>}
  </Svg>;
}

function bodyDateLabel(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

function Metric({ value, label, detail }: { value: string; label: string; detail: string }) {
  return <View style={s.metric}><T style={s.metricValue}>{value}</T><T style={s.metricLabel}>{label}</T><T style={s.metricDetail}>{detail}</T></View>;
}

export default function Progress() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(220, Math.min(width - 84, 420));
  const [allSessions, setAllSessions] = useState<WorkoutSession[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [measurementsLoading, setMeasurementsLoading] = useState(true);
  const [measurementError, setMeasurementError] = useState('');
  const [measurementModal, setMeasurementModal] = useState(false);
  const [measurementEdit, setMeasurementEdit] = useState<BodyMeasurement | null>(null);
  const [measurementValue, setMeasurementValue] = useState('');
  const [measurementFormError, setMeasurementFormError] = useState('');
  const [measurementSaving, setMeasurementSaving] = useState(false);
  const [period, setPeriod] = useState<Period>(30);
  const [selectedExercise, setSelectedExercise] = useState('');
  const [selectedPoint, setSelectedPoint] = useState<TrendPoint | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(useCallback(() => {
    let alive = true;
    setLoading(true);
    getWorkoutHistory().then((items) => { if (alive) { setAllSessions(items); setError(''); } })
      .catch(() => { if (alive) setError('Не удалось загрузить историю тренировок с этого устройства.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []));
  useFocusEffect(useCallback(() => {
    let alive = true;
    setMeasurementsLoading(true);
    readMeasurements().then((items) => { if (alive) { setMeasurements(items); setMeasurementError(''); } })
      .catch(() => { if (alive) setMeasurementError('Не удалось загрузить локальные измерения массы тела.'); })
      .finally(() => { if (alive) setMeasurementsLoading(false); });
    return () => { alive = false; };
  }, []));

  const sessions = useMemo(() => sessionsForPeriod(allSessions, period), [allSessions, period]);
  const summary = useMemo(() => summarizeTraining(sessions), [sessions]);
  const exerciseOptions = useMemo(() => exercisesWithWeights(sessions), [sessions]);
  useEffect(() => {
    if (!exerciseOptions.includes(selectedExercise)) setSelectedExercise(exerciseOptions[0] ?? '');
  }, [exerciseOptions, selectedExercise]);
  const trend = useMemo(() => selectedExercise ? weightTrend(sessions, selectedExercise) : [], [sessions, selectedExercise]);
  const bodyPoints = useMemo(() => measurementsForPeriod(measurements, period), [measurements, period]);
  const todayKey = localDateKey(new Date());
  const todayMeasurement = measurements.find((item) => item.date === todayKey) ?? null;
  const bodyChange = bodyPoints.length > 1 ? bodyPoints[bodyPoints.length - 1].weightKg - bodyPoints[0].weightKg : null;
  useEffect(() => setSelectedPoint(trend.at(-1) ?? null), [trend]);

  const openMeasurement = (item: BodyMeasurement | null = null) => {
    setMeasurementEdit(item);
    setMeasurementValue(item ? String(item.weightKg) : todayMeasurement ? String(todayMeasurement.weightKg) : '');
    setMeasurementFormError('');
    setMeasurementModal(true);
  };
  const submitMeasurement = async () => {
    const weight = Number(measurementValue.replace(',', '.'));
    if (!Number.isFinite(weight) || weight <= 0 || weight > 300) { setMeasurementFormError('Введи значение от 0,1 до 300 кг.'); return; }
    setMeasurementSaving(true); setMeasurementFormError('');
    try {
      if (measurementEdit) await updateMeasurement(measurementEdit.id, weight);
      else await saveMeasurement(todayKey, weight);
      setMeasurements(await readMeasurements());
      setMeasurementError('');
      setMeasurementModal(false);
    } catch { setMeasurementFormError('Не удалось сохранить измерение на устройстве.'); }
    finally { setMeasurementSaving(false); }
  };
  const removeMeasurement = (item: BodyMeasurement) => Alert.alert('Удалить измерение?', `${item.weightKg} кг · ${bodyDateLabel(item.date)}`, [
    { text: 'Оставить', style: 'cancel' },
    { text: 'Удалить', style: 'destructive', onPress: () => deleteMeasurement(item.id).then(async () => setMeasurements(await readMeasurements())).catch(() => setMeasurementError('Не удалось удалить измерение.')) },
  ]);

  const recordedVolume = summary.weightedSets > 0 ? `${fmt(summary.volumeKg)}` : '—';
  return (
    <Backdrop>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120, gap: 16, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
        <View style={s.header}><View><T style={s.overline}>ТРЕНИРОВОЧНЫЕ ДАННЫЕ</T><T style={{ fontSize: 35 }}>Прогресс</T></View><Ionicons name="stats-chart-outline" size={26} color={c.text} /></View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {PERIODS.map((item) => <Press key={item.label} label={`Период: ${item.label}`} onPress={() => setPeriod(item.days)} style={[s.period, period === item.days && s.periodActive]}><T style={{ color: period === item.days ? '#111' : c.text, fontSize: 13 }}>{item.label}</T></Press>)}
        </ScrollView>

        <View style={s.sectionTitle}><T style={{ fontSize: 23 }}>Масса тела</T><Press label={todayMeasurement ? 'Обновить измерение за сегодня' : 'Добавить измерение за сегодня'} onPress={() => openMeasurement()} style={s.addMeasure}><Ionicons name="add" size={17} color={c.text} /><T style={{ fontSize: 12 }}>Записать</T></Press></View>
        <Glass style={{ padding: 15, gap: 9 }}>
          {measurementsLoading ? <ActivityIndicator color={c.text} /> : measurementError ? (
            <View style={{ gap: 7 }}><T style={{ color: '#FF9B9B' }}>{measurementError}</T><Press label="Повторить загрузку измерений" onPress={() => readMeasurements().then((items) => { setMeasurements(items); setMeasurementError(''); }).catch(() => setMeasurementError('Повторная загрузка не удалась.'))} style={s.retry}><T>Повторить</T></Press></View>
          ) : bodyPoints.length === 0 ? (
            <View style={s.bodyEmpty}><T medium>{measurements.length ? 'Нет измерений за этот период' : 'Истории измерений пока нет'}</T><T style={{ color: c.muted, fontSize: 13, textAlign: 'center' }}>Записывай фактический вес тела. График появится только из сохранённых измерений.</T></View>
          ) : <>
            <View style={s.bodyHeadline}><View><T style={{ color: c.muted, fontSize: 11 }}>ПОСЛЕДНЕЕ ИЗМЕРЕНИЕ · {bodyDateLabel(bodyPoints[bodyPoints.length - 1].date)}</T><T style={{ fontSize: 27 }}>{fmt(bodyPoints[bodyPoints.length - 1].weightKg)} кг</T></View>
              {bodyChange !== null && <View style={{ alignItems: 'flex-end' }}><T style={{ color: c.muted, fontSize: 11 }}>ИЗМЕНЕНИЕ ЗА ПЕРИОД</T><T style={{ fontSize: 17 }}>{bodyChange > 0 ? '+' : ''}{fmt(bodyChange)} кг</T></View>}
            </View>
            <BodyWeightChart points={bodyPoints} width={chartWidth} />
            <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 8, gap: 4 }}>
              {bodyPoints.slice(-5).reverse().map((item) => <View key={item.id} style={s.measureRow}>
                <Press label={`Изменить измерение ${bodyDateLabel(item.date)}`} onPress={() => openMeasurement(item)} style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7 }}>
                  <T style={{ color: c.muted }}>{bodyDateLabel(item.date)}</T><T medium>{fmt(item.weightKg)} кг</T>
                </Press>
                <Press label={`Удалить измерение ${bodyDateLabel(item.date)}`} onPress={() => removeMeasurement(item)} style={s.deleteMeasure}><Ionicons name="trash-outline" size={16} color={c.muted} /></Press>
              </View>)}
            </View>
          </>}
        </Glass>

        {loading ? <Glass style={s.stateBox}><ActivityIndicator color={c.text} /><T style={{ color: c.muted }}>Собираем сохранённые результаты…</T></Glass> : error ? (
          <Glass style={s.stateBox}><Ionicons name="cloud-offline-outline" size={26} color={c.muted} /><T style={{ color: c.muted, textAlign: 'center' }}>{error}</T><Press label="Повторить загрузку истории" onPress={() => { setLoading(true); getWorkoutHistory().then((items) => { setAllSessions(items); setError(''); }).catch(() => setError('Повторная загрузка не удалась.')).finally(() => setLoading(false)); }} style={s.retry}><T>Повторить</T></Press></Glass>
        ) : sessions.length === 0 ? (
          <Glass style={s.stateBox}><Ionicons name="barbell-outline" size={28} color={c.muted} /><T medium style={{ fontSize: 18 }}>Пока нет завершённых тренировок</T><T style={{ color: c.muted, textAlign: 'center' }}>После сохранения сессии здесь появятся история, число выполненных подходов и реальные изменения рабочих весов.</T><Press label="Перейти к программе" onPress={() => router.push('/workouts')} style={s.cta}><T style={{ color: '#111' }}>Открыть программу</T></Press></Glass>
        ) : <>
          <Glass style={s.metrics}>
            <Metric value={String(summary.workouts)} label="Тренировки" detail={period === 'all' ? 'за всё время' : `за ${period} дней`} />
            <View style={s.metricDivider} />
            <Metric value={String(summary.completedSets)} label="Подходы" detail="отмечены выполненными" />
            <View style={s.metricDivider} />
            <Metric value={recordedVolume} label="Объём" detail={summary.weightedSets ? `кг×повт. · ${summary.weightedSets} сетов с весом` : 'нет весов в записях'} />
          </Glass>

          <View style={s.sectionTitle}><T style={{ fontSize: 23 }}>Рабочий вес</T><T style={{ color: c.muted, fontSize: 12 }}>по завершённым сессиям</T></View>
          {exerciseOptions.length > 0 ? <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
              {exerciseOptions.map((name) => <Press key={name} label={`График: ${name}`} onPress={() => setSelectedExercise(name)} style={[s.exerciseChip, selectedExercise === name && s.exerciseChipActive]}><T numberOfLines={1} style={{ color: selectedExercise === name ? '#111' : c.text, fontSize: 12 }}>{name}</T></Press>)}
            </ScrollView>
            <Glass style={{ padding: 15, gap: 7 }}>
              <T medium numberOfLines={1} style={{ fontSize: 16 }}>{selectedExercise}</T>
              {trend.length > 0 ? <>
                <WeightChart points={trend} width={chartWidth} onSelect={setSelectedPoint} />
                <Press label="Выбрать последнюю точку графика" onPress={() => setSelectedPoint(trend.at(-1) ?? null)} style={s.pointInfo}>
                  <View><T style={s.pointDate}>{selectedPoint ? dateLabel(selectedPoint.date, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Последняя запись'}</T><T medium style={{ fontSize: 23 }}>{fmt(selectedPoint?.weightKg ?? trend[trend.length - 1].weightKg)} кг</T></View>
                  <View style={{ alignItems: 'flex-end' }}><T style={s.pointDate}>{selectedPoint ? `${selectedPoint.sets} с весом` : `${trend.length} сессий`}</T><T style={{ color: c.muted }}>{selectedPoint ? `${selectedPoint.reps} повторений на этом весе` : `последний сет ${trend[trend.length - 1].weightKg} кг`}</T></View>
                </Press>
              </> : <T style={{ color: c.muted, paddingVertical: 18 }}>Для этого упражнения в выбранном периоде нет сохранённых весов.</T>}
            </Glass>
          </> : <Glass style={s.emptyChart}><T medium>Вес пока не записывался</T><T style={{ color: c.muted, fontSize: 13 }}>Для графика вводи рабочий вес в каждом подходе. Незаписанные значения не заменяются нулями.</T></Glass>}

          <View style={s.sectionTitle}><T style={{ fontSize: 23 }}>История</T><T style={{ color: c.muted, fontSize: 12 }}>{sessions.length}</T></View>
          {sessions.map((session, index) => {
            const doneSets = session.exercises.reduce((sum, exercise) => sum + exercise.sets.filter((set) => set.done).length, 0);
            const isOpen = expanded === session.id;
            return <Animated.View key={session.id} entering={FadeInDown.delay(Math.min(index, 5) * 35)} layout={LinearTransition.springify().damping(22)}>
              <Glass style={{ padding: 15, gap: 10 }}>
                <Press label={`${isOpen ? 'Скрыть' : 'Показать'} сессию ${dateLabel(session.finishedAt ?? session.startedAt)}`} onPress={() => setExpanded(isOpen ? null : session.id)} style={s.sessionHeader}>
                  <View style={{ flex: 1 }}><T medium style={{ fontSize: 16 }}>{dateLabel(session.finishedAt ?? session.startedAt, { weekday: 'short', day: 'numeric', month: 'long' })} · {session.title}</T><T style={{ color: c.muted, fontSize: 12 }}>{doneSets} подходов выполнено · {session.exercises.length} упражнений</T></View>
                  <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={19} color={c.muted} />
                </Press>
                {isOpen && session.exercises.map((exercise, ei) => {
                  const completed = exercise.sets.filter((set) => set.done);
                  return <View key={`${exercise.name}-${ei}`} style={s.exerciseDetail}><T medium>{exercise.name}</T><T style={{ color: c.muted, fontSize: 12 }}>{exercise.part} · {completed.length ? completed.map((set) => `${set.weightKg || '—'} кг × ${set.reps || '—'}`).join('   ') : 'нет отмеченных подходов'}</T></View>;
                })}
              </Glass>
            </Animated.View>;
          })}
        </>}
      </ScrollView>
      <TabBar current="progress" />
      <Modal visible={measurementModal} transparent animationType="slide" onRequestClose={() => { if (!measurementSaving) setMeasurementModal(false); }}>
        <KeyboardAvoidingView style={s.modalRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[s.modalSheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
            <View style={s.modalHeading}><View><T style={s.overline}>{measurementEdit ? 'ИЗМЕНИТЬ ЗАПИСЬ' : todayMeasurement ? 'ИЗМЕРЕНИЕ УЖЕ ЕСТЬ' : 'НОВОЕ ИЗМЕРЕНИЕ'}</T><T style={{ fontSize: 24 }}>{measurementEdit ? bodyDateLabel(measurementEdit.date) : 'Масса тела'}</T></View>
              <Press label="Закрыть форму измерения" onPress={() => { if (!measurementSaving) setMeasurementModal(false); }} style={s.closeModal}><Ionicons name="close" size={21} color={c.text} /></Press>
            </View>
            <T style={{ color: c.muted, fontSize: 13 }}>{measurementEdit ? 'Исправь сохранённое значение.' : `Сегодня · ${new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}. Одна запись на календарный день.`}</T>
            <View style={s.weightInputRow}><TextInput value={measurementValue} onChangeText={(value) => setMeasurementValue(value.replace(',', '.').replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="0,0" placeholderTextColor={c.muted} maxLength={6} style={s.weightInput} accessibilityLabel="Масса тела в килограммах" /><T style={{ color: c.muted, fontSize: 18 }}>кг</T></View>
            {!!measurementFormError && <T style={{ color: '#FF9B9B' }}>{measurementFormError}</T>}
            <Press label={measurementSaving ? 'Сохраняем измерение' : 'Сохранить измерение'} onPress={submitMeasurement} style={s.saveMeasure}>
              {measurementSaving ? <ActivityIndicator color="#111" /> : <T medium style={{ color: '#111' }}>Сохранить измерение</T>}
            </Press>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Backdrop>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overline: { color: c.muted, fontSize: 10, letterSpacing: 1.7 },
  period: { paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: c.line, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.03)' },
  periodActive: { backgroundColor: '#E7E7E3', borderColor: '#E7E7E3' },
  stateBox: { padding: 23, alignItems: 'center', gap: 10 },
  retry: { padding: 10 },
  cta: { backgroundColor: '#E7E7E3', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, marginTop: 4 },
  metrics: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: 16, paddingHorizontal: 8, borderRadius: 22 },
  metric: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingHorizontal: 3 },
  metricValue: { fontSize: 24, fontVariant: ['tabular-nums'] },
  metricLabel: { fontSize: 12, textAlign: 'center' },
  metricDetail: { color: c.muted, fontSize: 9, textAlign: 'center' },
  metricDivider: { width: 1, backgroundColor: c.line, marginVertical: 3 },
  sectionTitle: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 3 },
  exerciseChip: { maxWidth: 220, borderWidth: 1, borderColor: c.line, borderRadius: 15, paddingHorizontal: 12, paddingVertical: 8 },
  exerciseChipActive: { backgroundColor: '#E7E7E3', borderColor: '#E7E7E3' },
  emptyChart: { padding: 17, gap: 5 },
  pointInfo: { borderTopWidth: 1, borderColor: c.line, paddingTop: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pointDate: { color: c.muted, fontSize: 11 },
  addMeasure: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  bodyEmpty: { alignItems: 'center', gap: 5, paddingVertical: 10 },
  bodyHeadline: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  measureRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deleteMeasure: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  modalRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.7)' },
  modalSheet: { backgroundColor: '#111111', borderTopLeftRadius: 27, borderTopRightRadius: 27, borderWidth: 1, borderColor: c.line, paddingHorizontal: 20, paddingTop: 20, gap: 14 },
  modalHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  closeModal: { width: 40, height: 40, borderRadius: 14, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  weightInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weightInput: { flex: 1, color: c.text, fontFamily: font.medium, fontSize: 32, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 8 },
  saveMeasure: { minHeight: 50, borderRadius: 15, backgroundColor: '#E7E7E3', alignItems: 'center', justifyContent: 'center' },
  sessionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  exerciseDetail: { borderTopWidth: 1, borderColor: c.line, paddingTop: 9, gap: 2 },
});
