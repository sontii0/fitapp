import MCI from '@expo/vector-icons/MaterialCommunityIcons';
import { ReactNode, useEffect, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { c } from '../theme';
import { Press, T } from '../ui';

/** Плавный переход 0↔1 для состояния «выбрано». */
function useSelected(selected: boolean) {
  const v = useSharedValue(selected ? 1 : 0);
  useEffect(() => { v.value = withTiming(selected ? 1 : 0, { duration: 220 }); }, [selected, v]);
  return v;
}

export function SectionTitle({ title, hint, right }: { title: string; hint?: string; right?: ReactNode }) {
  return (
    <View style={{ gap: 2 }}>
      <View style={s.sectionRow}>
        <T medium style={{ fontSize: 13, color: c.lime, textTransform: 'uppercase', letterSpacing: 1 }}>{title}</T>
        {right}
      </View>
      {!!hint && <T style={{ color: c.muted, fontSize: 13 }}>{hint}</T>}
    </View>
  );
}

export function OptionCard({ title, hint, icon, selected, onPress }: { title: string; hint?: string; icon: string; selected: boolean; onPress: () => void }) {
  const v = useSelected(selected);
  const box = useAnimatedStyle(() => ({
    borderColor: interpolateColor(v.value, [0, 1], ['rgba(255,255,255,0.12)', '#D4F56A']),
    backgroundColor: interpolateColor(v.value, [0, 1], ['rgba(22,22,22,0.42)', 'rgba(212,245,106,0.10)']),
  }));
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(v.value, { damping: 14 }) }], opacity: v.value }));
  return (
    <Press label={title} onPress={onPress} style={undefined}>
      <Animated.View accessibilityRole="radio" accessibilityState={{ selected }} style={[s.card, box]}>
        <View style={s.cardIcon}><MCI name={icon as never} size={26} color={selected ? c.lime : '#BDBDBB'} /></View>
        <View style={{ flex: 1 }}>
          <T medium style={{ fontSize: 17 }}>{title}</T>
          {!!hint && <T style={{ color: c.muted, fontSize: 13 }}>{hint}</T>}
        </View>
        <View style={s.radio}><Animated.View style={[s.radioDot, dot]} /></View>
      </Animated.View>
    </Press>
  );
}

export function Chip({ label, selected, onPress, minWidth }: { label: string; selected: boolean; onPress: () => void; minWidth?: number }) {
  const v = useSelected(selected);
  const box = useAnimatedStyle(() => ({
    borderColor: interpolateColor(v.value, [0, 1], ['rgba(255,255,255,0.12)', '#D4F56A']),
    backgroundColor: interpolateColor(v.value, [0, 1], ['rgba(255,255,255,0.05)', 'rgba(212,245,106,0.14)']),
  }));
  return (
    <Press label={label} onPress={onPress}>
      <Animated.View accessibilityState={{ selected }} style={[s.chip, { minWidth }, box]}>
        <T medium={selected} style={{ fontSize: 16, color: selected ? c.lime : c.text }}>{label}</T>
      </Animated.View>
    </Press>
  );
}

export function Segmented<V extends string>({ options, value, onChange, label }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void; label: string }) {
  const [width, setWidth] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const seg = width > 0 ? (width - 8) / options.length : 0;
  const x = useSharedValue(0);
  useEffect(() => { x.value = withSpring(idx * seg, { damping: 20, stiffness: 220 }); }, [idx, seg, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={s.seg} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {seg > 0 && <Animated.View style={[s.segPill, { width: seg }, pill]} />}
      {options.map((o) => (
        <View key={o.value} style={{ flex: 1 }}>
          <Press label={o.label} onPress={() => onChange(o.value)} style={s.segItem}>
            <T medium={o.value === value} style={{ fontSize: 15, color: o.value === value ? c.onLime : c.text }} numberOfLines={1}>{o.label}</T>
          </Press>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 22, borderWidth: 1 },
  cardIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: c.lime },
  chip: { height: 48, paddingHorizontal: 18, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', padding: 4, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.field, height: 52 },
  segPill: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 16, backgroundColor: c.lime },
  segItem: { height: 42, alignItems: 'center', justifyContent: 'center' },
});
