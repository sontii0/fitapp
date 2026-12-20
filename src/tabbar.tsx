import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c } from './theme';
import { Glass, Press, T } from './ui';

const items = [['home', 'Главная', '/'], ['barbell-outline', 'Тренировки', '/workouts'], ['restaurant-outline', 'Питание', '/nutrition'], ['stats-chart-outline', 'Прогресс', '/progress'], ['hardware-chip-outline', 'AI-тренер', null]] as const;

export function TabBar({ current }: { current: 'home' | 'workouts' | 'nutrition' | 'progress' }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [note, setNote] = useState('');
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(''), 2000); return () => clearTimeout(t); }, [note]);
  const active = { home: 0, workouts: 1, nutrition: 2, progress: 3 }[current];
  return (
    <>
      {!!note && <Animated.View entering={FadeInDown} exiting={FadeOut} style={[s.toast, { bottom: insets.bottom + 108 }]}><T>{note}</T></Animated.View>}
      <Animated.View entering={FadeIn.delay(500).duration(600).easing(Easing.out(Easing.cubic))} style={[s.wrap, { width: Math.min(width, 500) - 20, bottom: insets.bottom + 10 }]}>
        <Glass style={s.bar}>
          {items.map(([icon, name, href], i) => (
            <View key={name} style={{ flex: 1 }}>
              <Press label={name} style={s.tab} onPress={() => { if (i === active) return; if (href) router.replace(href); else setNote(`${name}: появится на следующем этапе`); }}>
                <Ionicons name={icon} size={24} color={i === active ? c.lime : c.muted} />
                <T numberOfLines={1} style={{ fontSize: 11, color: i === active ? c.lime : c.muted }}>{name}</T>
              </Press>
            </View>
          ))}
        </Glass>
      </Animated.View>
    </>
  );
}
const s = StyleSheet.create({
  wrap: { position: 'absolute', alignSelf: 'center' },
  bar: { flexDirection: 'row', paddingVertical: 10 },
  tab: { alignItems: 'center', gap: 3 },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: '#222', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
});
