import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../backdrop';
import { addFoodLog, FoodInput, FoodLog, localDateKey, MealType, MEALS, readFoodLogs, removeFoodLog, totalsFor, updateFoodLog } from '../data/nutrition';
import { TabBar } from '../tabbar';
import { c, font } from '../theme';
import { Glass, Press, T } from '../ui';

const MEAL_TYPES = Object.keys(MEALS) as MealType[];
type Form = { name: string; meal: MealType; grams: string; kcal: string; protein: string; carbs: string; fat: string };
const emptyForm = (meal: MealType = 'breakfast'): Form => ({ name: '', meal, grams: '100', kcal: '', protein: '', carbs: '', fat: '' });
const formFromLog = (log: FoodLog): Form => ({ name: log.name, meal: log.meal, grams: String(log.grams), kcal: String(log.per100.kcal), protein: String(log.per100.protein), carbs: String(log.per100.carbs), fat: String(log.per100.fat) });
const numberText = (value: string) => value.replace(',', '.').replace(/[^0-9.]/g, '');

function displayDate(date: Date) {
  const today = new Date();
  if (localDateKey(date) === localDateKey(today)) return 'Сегодня';
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (localDateKey(date) === localDateKey(yesterday)) return 'Вчера';
  return date.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
}

function Quantity({ value, unit }: { value: number; unit: string }) {
  return <T style={{ color: c.muted, fontSize: 13 }}>{Number.isInteger(value) ? value : value.toFixed(1)} {unit}</T>;
}

export default function Nutrition() {
  const insets = useSafeAreaInsets();
  const [date, setDate] = useState(() => new Date());
  const dateKey = localDateKey(date);
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<FoodLog | null>(null);
  const [form, setForm] = useState<Form>(emptyForm());
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try { setLogs(await readFoodLogs()); setError(''); }
    catch { setError('Не удалось прочитать дневник питания с устройства.'); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { let alive = true; readFoodLogs().then((items) => { if (alive) { setLogs(items); setError(''); } }).catch(() => { if (alive) setError('Не удалось прочитать дневник питания с устройства.'); }).finally(() => { if (alive) setLoading(false); }); return () => { alive = false; }; }, []));

  const todayLogs = useMemo(() => logs.filter((item) => item.date === dateKey), [logs, dateKey]);
  const totals = useMemo(() => totalsFor(todayLogs), [todayLogs]);
  const moveDate = (offset: number) => setDate((value) => new Date(value.getFullYear(), value.getMonth(), value.getDate() + offset));

  const openNew = (meal: MealType) => { setEditing(null); setForm(emptyForm(meal)); setFormError(''); setModal(true); };
  const openEdit = (log: FoodLog) => { setEditing(log); setForm(formFromLog(log)); setFormError(''); setModal(true); };
  const closeModal = () => { if (!saving) { setModal(false); setFormError(''); } };
  const submit = async () => {
    const grams = Number(form.grams);
    const kcal = Number(form.kcal);
    const protein = Number(form.protein);
    const carbs = Number(form.carbs);
    const fat = Number(form.fat);
    if (!form.name.trim()) return setFormError('Укажи название продукта или блюда.');
    if (!Number.isFinite(grams) || grams <= 0) return setFormError('Количество должно быть больше нуля.');
    if ([kcal, protein, carbs, fat].some((n) => !Number.isFinite(n) || n < 0)) return setFormError('Проверь пищевую ценность на 100 г. Введи числа не меньше нуля.');
    const input: FoodInput = { name: form.name.trim(), meal: form.meal, grams, per100: { kcal, protein, carbs, fat } };
    setSaving(true); setFormError('');
    try {
      if (editing) await updateFoodLog(editing.id, input);
      else await addFoodLog(dateKey, input);
      await reload();
      setModal(false);
    } catch { setFormError('Не удалось сохранить запись. Проверь свободное место на устройстве и попробуй снова.'); }
    finally { setSaving(false); }
  };

  const deleteLog = (log: FoodLog) => Alert.alert('Удалить запись?', `«${log.name}» будет удалено из дневника.`, [
    { text: 'Оставить', style: 'cancel' },
    { text: 'Удалить', style: 'destructive', onPress: () => removeFoodLog(log.id).then(reload).catch(() => setError('Не удалось удалить запись.')) },
  ]);

  const setField = (key: keyof Form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const field = (key: keyof Form, label: string, unit?: string, keyboardType: 'default' | 'decimal-pad' = 'decimal-pad') => (
    <View style={[{ gap: 5 }, key === 'name' ? { flex: 1 } : { flexGrow: 1, flexBasis: '46%', minWidth: 120 }]}>
      <T style={s.label}>{label}{unit ? ` · ${unit}` : ''}</T>
      <TextInput value={form[key]} onChangeText={(value) => setField(key, key === 'name' ? value : numberText(value))}
        placeholder={key === 'name' ? 'Название' : '0'} placeholderTextColor={c.muted} keyboardType={key === 'name' ? 'default' : keyboardType}
        autoCapitalize={key === 'name' ? 'sentences' : 'none'} maxLength={key === 'name' ? 60 : 8} style={s.input} />
    </View>
  );

  return (
    <Backdrop>
      <View style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 20, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 120, gap: 17, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
          <View style={s.header}>
            <View><T style={s.overline}>ДНЕВНИК</T><T style={{ fontSize: 35 }}>Питание</T></View>
            <Ionicons name="restaurant-outline" size={26} color={c.text} />
          </View>

          <Glass style={{ padding: 17, gap: 17 }}>
            <View style={s.dateRow}>
              <Press label="Предыдущий день" onPress={() => moveDate(-1)} style={s.dateButton}><Ionicons name="chevron-back" size={20} color={c.text} /></Press>
              <View style={{ flex: 1, alignItems: 'center' }}><T medium style={{ fontSize: 19, textTransform: 'capitalize' }}>{displayDate(date)}</T><T style={{ color: c.muted, fontSize: 12 }}>{date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</T></View>
              <Press label="Следующий день" onPress={() => { if (dateKey !== localDateKey(new Date())) moveDate(1); }} style={[s.dateButton, dateKey === localDateKey(new Date()) && { opacity: 0.35 }]}>
                <Ionicons name="chevron-forward" size={20} color={c.text} />
              </Press>
            </View>
            <View style={s.kcalRow}><T style={{ fontSize: 39, fontVariant: ['tabular-nums'] }}>{Math.round(totals.kcal).toLocaleString('ru-RU')}</T><T style={{ color: c.muted, marginBottom: 5 }}>ккал записано</T></View>
            <View style={s.macroRow}>
              {([['Белки', totals.protein], ['Углеводы', totals.carbs], ['Жиры', totals.fat]] as const).map(([label, amount], i) => (
                <View key={label} style={[s.macro, i > 0 && s.macroDivider]}><T medium style={{ fontSize: 18 }}>{amount.toFixed(1)} г</T><T style={{ color: c.muted, fontSize: 12 }}>{label}</T></View>
              ))}
            </View>
          </Glass>

          <View style={s.disclaimer}><Ionicons name="information-circle-outline" size={18} color={c.muted} /><T style={{ flex: 1, color: c.muted, fontSize: 12 }}>Цифры рассчитаны только из введённых тобой данных с упаковки или рецепта. Мы не подставляем неизвестную пищевую ценность и не задаём цель калорий.</T></View>

          {loading ? <ActivityIndicator color={c.text} /> : error ? <T style={{ color: '#FF9B9B' }}>{error}</T> : MEAL_TYPES.map((meal) => {
            const mealLogs = todayLogs.filter((item) => item.meal === meal);
            const mealTotals = totalsFor(mealLogs);
            return <View key={meal} style={{ gap: 8 }}>
              <View style={s.mealHeading}><View style={{ flex: 1 }}><T style={{ fontSize: 22 }}>{MEALS[meal]}</T><T style={{ color: c.muted, fontSize: 12 }}>{mealLogs.length ? `${Math.round(mealTotals.kcal)} ккал · ${mealLogs.length} ${mealLogs.length === 1 ? 'запись' : 'записей'}` : 'Пока пусто'}</T></View>
                <Press label={`Добавить: ${MEALS[meal]}`} onPress={() => openNew(meal)} style={s.plus}><Ionicons name="add" size={21} color={c.text} /></Press>
              </View>
              {mealLogs.map((log) => {
                const multiplier = log.grams / 100;
                return <Glass key={log.id} style={s.foodRow}>
                  <Press label={`Изменить ${log.name}`} onPress={() => openEdit(log)} style={{ flex: 1, minWidth: 0 }}>
                    <T medium numberOfLines={1} style={{ fontSize: 16 }}>{log.name}</T>
                    <T style={{ color: c.muted, fontSize: 12 }}>{log.grams} г · {Math.round(log.per100.kcal * multiplier)} ккал · Б {Math.round(log.per100.protein * multiplier)} г · У {Math.round(log.per100.carbs * multiplier)} г · Ж {Math.round(log.per100.fat * multiplier)} г</T>
                  </Press>
                  <Press label={`Удалить ${log.name}`} onPress={() => deleteLog(log)} style={s.delete}><Ionicons name="trash-outline" size={19} color={c.muted} /></Press>
                </Glass>;
              })}
            </View>;
          })}
          {!!error && !loading && <Press label="Повторить загрузку" onPress={reload} style={s.retry}><T>Повторить</T></Press>}
        </ScrollView>
        <TabBar current="nutrition" />
      </View>

      <Modal visible={modal} animationType="slide" transparent onRequestClose={closeModal}>
        <KeyboardAvoidingView style={s.modalRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 18) }]}>
            <View style={s.sheetHeader}><View><T style={s.overline}>{editing ? 'ИЗМЕНИТЬ ЗАПИСЬ' : 'НОВАЯ ЗАПИСЬ'}</T><T style={{ fontSize: 25 }}>{editing ? 'Редактирование' : 'Добавить еду'}</T></View><Press label="Закрыть" onPress={closeModal} style={s.close}><Ionicons name="close" size={22} color={c.text} /></Press></View>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 12 }}>
              {field('name', 'ПРОДУКТ ИЛИ БЛЮДО', undefined, 'default')}
              <View style={{ gap: 7 }}><T style={s.label}>ПРИЁМ ПИЩИ</T><View style={s.mealChoices}>{MEAL_TYPES.map((meal) => <Press key={meal} label={MEALS[meal]} onPress={() => setForm((value) => ({ ...value, meal }))} style={[s.mealChoice, form.meal === meal && s.mealChoiceActive]}><T style={{ color: form.meal === meal ? '#111' : c.text, fontSize: 13 }}>{MEALS[meal]}</T></Press>)}</View></View>
              {field('grams', 'КОЛИЧЕСТВО', 'г')}
              <T style={{ color: c.muted, fontSize: 12, marginBottom: -5 }}>Пищевая ценность на 100 г — перепиши с упаковки или рассчитай по рецепту.</T>
              <View style={s.inputGrid}>{field('kcal', 'ЭНЕРГИЯ', 'ккал')}{field('protein', 'БЕЛКИ', 'г')}{field('carbs', 'УГЛЕВОДЫ', 'г')}{field('fat', 'ЖИРЫ', 'г')}</View>
              {!!formError && <T style={{ color: '#FF9B9B' }}>{formError}</T>}
              <Press label={saving ? 'Сохраняем запись' : editing ? 'Сохранить изменения' : 'Добавить в дневник'} onPress={submit} style={s.saveButton}>
                {saving ? <ActivityIndicator color="#111" /> : <T medium style={{ color: '#111', fontSize: 16 }}>{editing ? 'Сохранить изменения' : 'Добавить в дневник'}</T>}
              </Press>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Backdrop>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  overline: { color: c.muted, fontSize: 10, letterSpacing: 1.6 },
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  dateButton: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  kcalRow: { flexDirection: 'row', alignItems: 'baseline', gap: 9 },
  macroRow: { flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, paddingTop: 13 },
  macro: { flex: 1, alignItems: 'center', gap: 2 },
  macroDivider: { borderLeftWidth: 1, borderColor: c.line },
  disclaimer: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 3 },
  mealHeading: { flexDirection: 'row', alignItems: 'center', paddingLeft: 2 },
  plus: { width: 39, height: 39, borderRadius: 13, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  foodRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14, paddingVertical: 12, paddingRight: 8, borderRadius: 17 },
  delete: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  retry: { alignSelf: 'center', padding: 10 },
  modalRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.7)' },
  sheet: { maxHeight: '90%', backgroundColor: '#111111', borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: c.line, paddingHorizontal: 20, paddingTop: 20, gap: 16 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: { width: 40, height: 40, borderRadius: 14, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  label: { color: c.muted, fontSize: 10, letterSpacing: 1.1 },
  input: { minHeight: 47, color: c.text, fontFamily: font.regular, fontSize: 17, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 13, backgroundColor: 'rgba(255,255,255,0.035)' },
  mealChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  mealChoice: { borderWidth: 1, borderColor: c.line, borderRadius: 15, paddingHorizontal: 12, paddingVertical: 9 },
  mealChoiceActive: { backgroundColor: '#E7E7E3', borderColor: '#E7E7E3' },
  inputGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  saveButton: { minHeight: 50, backgroundColor: '#E7E7E3', borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 2 },
});
