import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { c } from '../theme';

// Уроборос как тонкий векторный знак: кольцо-змея с «чешуёй» и маленькой головой. Второстепенный элемент стиля.
export function OuroborosMark({ size = 24, color = c.muted }: { size?: number; color?: string }) {
  const r = 18, len = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Circle cx={24} cy={24} r={r} stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" strokeDasharray={`${len * 0.9} ${len * 0.1}`} />
      <Circle cx={24} cy={24} r={14.5} stroke={color} strokeWidth={1} fill="none" opacity={0.55} strokeDasharray="0.8 3" />
      <Circle cx={38.56} cy={13.42} r={2.6} fill={color} />
    </Svg>
  );
}

// Тонкая декоративная линия с уроборосом по центру
export function OuroborosDivider() {
  return (
    <View style={s.row} pointerEvents="none">
      <View style={s.line} /><OuroborosMark size={14} /><View style={s.line} />
    </View>
  );
}

// Индикатор загрузки: кольцо медленно вращается и «дышит»
export function Loader() {
  const spin = useSharedValue(0), glow = useSharedValue(0.5);
  useEffect(() => {
    spin.value = withRepeat(withTiming(360, { duration: 3200, easing: Easing.linear }), -1);
    glow.value = withRepeat(withSequence(withTiming(1, { duration: 1400 }), withTiming(0.5, { duration: 1400 })), -1);
  }, [spin, glow]);
  const a = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ rotate: `${spin.value}deg` }] }));
  return <View style={s.loader}><Animated.View style={a}><OuroborosMark size={64} color={c.lime} /></Animated.View></View>;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, opacity: 0.7 },
  line: { flex: 1, height: StyleSheet.hairlineWidth * 2, backgroundColor: c.line },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg },
});
