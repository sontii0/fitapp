import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countUnreadNotifications, readNotifications } from './data/notifications';
import { Icon, IconName } from './icons';
import { Press, T } from './ui';

const items: [IconName, string, '/' | '/workouts' | '/nutrition' | '/progress' | '/notifications' | null][] = [
  ['house', 'Главная', '/'], ['dumbbell', 'Тренировки', '/workouts'], ['apple', 'Питание', '/nutrition'],
  ['activity', 'Прогресс', '/progress'], ['sparkles', 'AI-тренер', null], ['bell', 'Уведомления', '/notifications'],
];
const order = { home: 0, workouts: 1, nutrition: 2, progress: 3, notifications: 5 };

export function TabBar({ current }: { current: keyof typeof order }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [note, setNote] = useState('');
  const [unread, setUnread] = useState(0);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(''), 2000); return () => clearTimeout(t); }, [note]);
  useFocusEffect(useCallback(() => { readNotifications().then((n) => setUnread(countUnreadNotifications(n))).catch(() => setUnread(0)); }, []));
  const active = order[current];
  return (
    <>
      {!!note && <Animated.View entering={FadeInDown} exiting={FadeOut} style={[s.toast, { bottom: insets.bottom + 92 }]}><T>{note}</T></Animated.View>}
      <View style={[s.wrap, { bottom: insets.bottom + 5 }]}>
        <View style={s.bar}>
          {items.map(([icon, name, href], i) => {
            const on = i === active;
            return (
              <View key={name} style={{ flex: 1 }}>
                <Press label={name} style={[s.tab, on && s.on]} onPress={() => { if (on) return; if (href) (href === '/notifications' ? router.push(href) : router.replace(href)); else setNote('AI-тренер будет перенесён на следующем этапе'); }}>
                  <Icon name={icon} size={20} color={on ? '#c2ddff' : '#969aa4'} width={1.8} />
                  <T numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 10, color: on ? '#c2ddff' : '#969aa4' }}>{name}</T>
                  {i === 5 && unread > 0 && <View style={s.count}><T style={s.countText}>{unread > 9 ? '9+' : unread}</T></View>}
                </Press>
              </View>
            );
          })}
        </View>
      </View>
    </>
  );
}
const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 9, right: 9, alignItems: 'center' },
  bar: { flexDirection: 'row', width: '100%', maxWidth: 560, gap: 2, padding: 6, borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: '#17191d', elevation: 12 },
  tab: { minHeight: 57, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 6 },
  on: { backgroundColor: 'rgba(160,202,255,0.1)' },
  count: { position: 'absolute', top: 2, left: '52%', minWidth: 17, height: 17, borderRadius: 9, backgroundColor: '#c3deff', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  countText: { color: '#0b111a', fontSize: 10, lineHeight: 13 },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: '#222', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
});
