import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loader } from '../art/Ouroboros';
import { Backdrop } from '../backdrop';
import {
  addFoodEntry,
  calcTargets,
  FOOD_CATALOG,
  FoodEntry,
  FoodItem,
  getFoodEntries,
  removeFoodEntry,
  todayKey,
} from '../data/store';
import { useProfile } from '../profile';
import { TabBar } from '../tabbar';
import { c, font, radius, space } from '../theme';
import { Glass, Press, T } from '../ui';

const MacroBar = ({ label, value, target }: { label: string; value: number; target: number }) => {
  const pct = Math.min(100, target > 0 ? Math.round((value / target) * 100) : 0);
  return (
    <View style={{ gap: 5, flex: 1 }}>
      <T numberOfLines={1} style={{ fontSize: 11.5, color: c.muted }}>{label}</T>
      <View style={s.track}>
        <View style={[s.fill, { width: `${pct}%` }]} />
      </View>
      <T numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 12, color: c.secondary }}>{value}/{target} г</T>
    </View>
  );
};

export default function Nutrition() {
  const insets = useSafeAreaInsets();
  const { profile, loading } = useProfile();
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<FoodItem | null>(null);
  const [grams, setGrams] = useState('150');

  useEffect(() => {
    getFoodEntries().then(setEntries);
  }, []);

  const today = todayKey();
  const todayEntries = useMemo(() => entries.filter((e) => e.date === today), [entries, today]);
  const totals = useMemo(
    () =>
      todayEntries.reduce(
        (acc, e) => ({
          kcal: acc.kcal + e.kcal,
          protein: acc.protein + e.protein,
          fat: acc.fat + e.fat,
          carbs: acc.carbs + e.carbs,
        }),
        { kcal: 0, protein: 0, fat: 0, carbs: 0 }
      ),
    [todayEntries]
  );

  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;

  const target = calcTargets(profile);
  const left = target.kcal - totals.kcal;
  const kcalPct = Math.min(100, Math.round((totals.kcal / Math.max(1, target.kcal)) * 100));

  const filtered = FOOD_CATALOG.filter((f) =>
    f.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleAdd = async (item: FoodItem) => {
    const g = Math.max(10, Math.min(2000, parseInt(grams, 10) || 100));
    const ratio = g / 100;
    const entry: FoodEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: today,
      name: item.name,
      grams: g,
      kcal: Math.round(item.kcal * ratio),
      protein: Math.round(item.protein * ratio),
      fat: Math.round(item.fat * ratio),
      carbs: Math.round(item.carbs * ratio),
    };
    const next = await addFoodEntry(entry);
    setEntries(next);
    setSelected(null);
  };

  const handleRemove = async (id: string) => {
    const next = await removeFoodEntry(id);
    setEntries(next);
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
        <View>
          <T style={{ fontSize: 32 }}>Питание</T>
          <T style={{ color: c.muted, fontSize: 14 }}>Расчёт нормы по вашему профилю ({profile.weightKg} кг)</T>
        </View>

        <Glass style={s.summary}>
          <View style={s.between}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <T style={{ color: c.muted, fontSize: 11.5, letterSpacing: 1.5 }}>СЕГОДНЯ</T>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 }}>
                <T medium style={{ fontSize: 38 }}>{totals.kcal}</T>
                <T style={{ color: c.muted, fontSize: 15 }}>/ {target.kcal} ккал</T>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T style={{ color: c.muted, fontSize: 11.5 }}>ОСТАТОК</T>
              <T medium style={{ fontSize: 22, color: left >= 0 ? c.text : c.warning }}>
                {left >= 0 ? left : `+${Math.abs(left)}`}
              </T>
            </View>
          </View>
          <View style={s.trackBig}>
            <View style={[s.fillBig, { width: `${kcalPct}%` }]} />
          </View>
          <View style={s.macros}>
            <MacroBar label="Белки" value={totals.protein} target={target.protein} />
            <MacroBar label="Жиры" value={totals.fat} target={target.fat} />
            <MacroBar label="Углеводы" value={totals.carbs} target={target.carbs} />
          </View>
        </Glass>

        <View style={{ gap: 10 }}>
          <T style={{ fontSize: 12.5, color: c.muted, letterSpacing: 1.5 }}>ДОБАВИТЬ ПРОДУКТ</T>
          <TextInput
            style={s.input}
            placeholder="Поиск продукта..."
            placeholderTextColor={c.muted}
            value={query}
            onChangeText={setQuery}
          />
          {selected && (
            <Glass style={s.selectedCard}>
              <View style={{ gap: 4 }}>
                <T medium>{selected.name}</T>
                <T style={{ color: c.muted, fontSize: 12 }}>
                  {selected.kcal} ккал · Б {selected.protein} · Ж {selected.fat} · У {selected.carbs} на 100 г
                </T>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TextInput
                  style={s.gramInput}
                  keyboardType="number-pad"
                  value={grams}
                  onChangeText={setGrams}
                  maxLength={4}
                />
                <T style={{ color: c.muted, fontSize: 13 }}>г</T>
                <Press label="Добавить" style={s.addBtn} onPress={() => handleAdd(selected)}>
                  <T medium style={{ color: '#070707', fontSize: 14 }}>Добавить</T>
                </Press>
              </View>
            </Glass>
          )}
          <View style={{ gap: 8 }}>
            {filtered.slice(0, query ? 8 : 5).map((item) => (
              <Press key={item.name} label={item.name} onPress={() => setSelected(item)}>
                <Glass style={s.foodRow}>
                  <View style={{ flex: 1 }}>
                    <T medium style={{ fontSize: 15 }}>{item.name}</T>
                    <T style={{ color: c.muted, fontSize: 12 }}>
                      Б {item.protein} · Ж {item.fat} · У {item.carbs} (на 100 г)
                    </T>
                  </View>
                  <T style={{ color: c.secondary, fontSize: 14 }}>{item.kcal} ккал</T>
                </Glass>
              </Press>
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <T style={{ fontSize: 12.5, color: c.muted, letterSpacing: 1.5 }}>
            ЗАПИСИ ЗА СЕГОДНЯ ({todayEntries.length})
          </T>
          {todayEntries.length === 0 ? (
            <Glass style={{ padding: 20, alignItems: 'center', gap: 6 }}>
              <T style={{ color: c.secondary }}>Пока нет записей за сегодня</T>
              <T style={{ color: c.muted, fontSize: 13 }}>Выберите продукт выше, чтобы записать приём пищи.</T>
            </Glass>
          ) : (
            todayEntries.map((e) => (
              <Animated.View key={e.id} layout={LinearTransition.springify().damping(20)}>
                <Glass style={s.foodRow}>
                  <View style={{ flex: 1 }}>
                    <T medium style={{ fontSize: 15 }}>{e.name} · {e.grams} г</T>
                    <T style={{ color: c.muted, fontSize: 12 }}>
                      {e.kcal} ккал · Б {e.protein} · Ж {e.fat} · У {e.carbs}
                    </T>
                  </View>
                  <Press label="Удалить" onPress={() => handleRemove(e.id)} style={{ padding: 6 }}>
                    <Ionicons name="close" size={18} color={c.muted} />
                  </Press>
                </Glass>
              </Animated.View>
            ))
          )}
        </View>
      </ScrollView>
      <TabBar current="nutrition" />
    </Backdrop>
  );
}

const s = StyleSheet.create({
  summary: { padding: 18, gap: 14, borderRadius: radius.lg },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  trackBig: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fillBig: { height: 6, borderRadius: 3, backgroundColor: c.silver },
  track: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  fill: { height: 4, borderRadius: 2, backgroundColor: c.secondary },
  macros: { flexDirection: 'row', gap: 12 },
  input: {
    fontFamily: font.regular,
    fontSize: 16,
    color: c.text,
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: radius.md,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  selectedCard: {
    padding: 14,
    gap: 12,
    borderColor: c.lineStrong,
    borderRadius: radius.md,
  },
  gramInput: {
    fontFamily: font.medium,
    fontSize: 15,
    color: c.text,
    width: 64,
    textAlign: 'center',
    borderWidth: 1,
    borderColor: c.lineStrong,
    borderRadius: radius.sm,
    paddingVertical: 7,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  addBtn: {
    marginLeft: 'auto',
    borderRadius: radius.sm,
    backgroundColor: c.text,
    paddingHorizontal: 16,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foodRow: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radius.md,
  },
});
