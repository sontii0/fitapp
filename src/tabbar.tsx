import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c } from './theme';
import { Glass, Press, T } from './ui';

export type TabKey = 'home' | 'workouts' | 'nutrition' | 'progress' | 'coach';

const items = [
  ['home', 'home-outline', 'Главная', '/', 'home'],
  ['barbell', 'barbell-outline', 'Тренировки', '/workouts', 'workouts'],
  ['restaurant', 'restaurant-outline', 'Питание', '/nutrition', 'nutrition'],
  ['stats-chart', 'stats-chart-outline', 'Прогресс', '/progress', 'progress'],
  ['hardware-chip', 'hardware-chip-outline', 'AI-тренер', '/coach', 'coach'],
] as const;

export function TabBar({ current }: { current: TabKey }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  return (
    <Animated.View
      entering={FadeIn.delay(220).duration(420).easing(Easing.out(Easing.cubic))}
      style={[s.wrap, { width: Math.min(width, 500) - 20, bottom: insets.bottom + 10 }]}
    >
      <Glass style={s.bar}>
        {items.map(([activeIcon, icon, name, href, key]) => {
          const isActive = key === current;
          return (
            <View key={key} style={{ flex: 1 }}>
              <Press
                label={name}
                style={s.tab}
                onPress={() => {
                  if (!isActive) router.replace(href);
                }}
              >
                <Ionicons
                  name={isActive ? activeIcon : icon}
                  size={22}
                  color={isActive ? c.text : c.muted}
                />
                <T
                  numberOfLines={1}
                  style={{ fontSize: 10.5, color: isActive ? c.text : c.muted }}
                >
                  {name}
                </T>
                {isActive && <View style={s.indicator} />}
              </Press>
            </View>
          );
        })}
      </Glass>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', alignSelf: 'center' },
  bar: { flexDirection: 'row', paddingVertical: 10, paddingHorizontal: 4 },
  tab: { alignItems: 'center', gap: 3 },
  indicator: { width: 16, height: 1.5, borderRadius: 1, backgroundColor: c.text, marginTop: 1 },
});
