import { MaterialCommunityIcons as MCI } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { c } from '../theme';
import { Glass, T } from '../ui';
import { DAYS, GOALS, Profile, STATUS } from './index';

export const AVATARS = [['dumbbell', '#D4F56A'], ['lightning-bolt', '#F5D76E'], ['fire', '#FFB27A'], ['image-filter-hdr', '#8FD3FF'],
  ['shield-half-full', '#C9A7FF'], ['run-fast', '#7AE0B5'], ['arm-flex', '#FF8FA3'], ['weight-lifter', '#E8E8E6']] as const;

export function Avatar({ i, size = 64 }: { i: number; size?: number }) {
  const [icon, color] = AVATARS[i] ?? AVATARS[0];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color + '22', borderWidth: 1, borderColor: color + '88' }}>
      <MCI name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

const Row = ({ label, children, i }: { label: string; children: React.ReactNode; i: number }) => (
  <Animated.View entering={FadeInDown.delay(200 + i * 90).duration(500)} style={s.row}>
    <T style={{ color: c.muted, fontSize: 13 }}>{label}</T>{children}
  </Animated.View>
);
const Pill = ({ t }: { t: string }) => <View style={s.pill}><T style={{ fontSize: 13 }}>{t}</T></View>;

export function GymCard({ p }: { p: Profile }) {
  return (
    <Glass style={{ padding: 20, gap: 14 }}>
      <View style={s.head}>
        <Avatar i={p.avatar} size={64} />
        <View style={{ flex: 1 }}>
          <T style={{ fontSize: 26 }} numberOfLines={1}>{p.name}</T>
          <T style={{ color: c.muted }}>@{p.nickname}</T>
          <T style={{ color: c.muted, fontSize: 13 }}>{p.age} лет · {p.heightCm} см · {p.weightKg} кг</T>
        </View>
        <View style={s.badge}><T medium style={{ color: c.lime, fontSize: 13 }}>{STATUS[p.experience]}</T></View>
      </View>
      <Row i={0} label="Цель"><T medium style={{ fontSize: 18 }}>{GOALS[p.goal]}</T></Row>
      <Row i={1} label="Программа"><T medium style={{ fontSize: 18 }}>{p.program === 'own' ? 'Есть своя' : 'Создать для меня'}</T></Row>
      <Row i={2} label="Full Body · 3 тренировки в неделю">
        <View style={s.days}>{DAYS.map((d, k) => (
          <View key={d} style={[s.day, p.days.includes(k) && s.dayOn]}><T style={{ fontSize: 12, color: p.days.includes(k) ? '#101010' : c.muted }}>{d}</T></View>
        ))}</View>
      </Row>
      <Row i={3} label="Приоритеты"><View style={s.wrap}>{p.muscles.length ? p.muscles.map((m) => <Pill key={m} t={m} />) : <T style={{ color: c.muted }}>Не выбраны: сбалансированный шаблон</T>}</View></Row>
      <Row i={4} label="Оборудование"><View style={s.wrap}>{p.equipment.map((m) => <Pill key={m} t={m} />)}</View></Row>
    </Glass>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: { borderWidth: 1, borderColor: c.lime, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
  row: { gap: 6 },
  days: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 7, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.06)' },
  dayOn: { backgroundColor: c.lime },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 5 },
});
