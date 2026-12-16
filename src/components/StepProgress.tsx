import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { c } from '../theme';
import { T } from '../ui';

function Segment({ index, progress }: { index: number; progress: SharedValue<number> }) {
  const fill = useAnimatedStyle(() => ({ width: `${Math.min(1, Math.max(0, progress.value - index)) * 100}%` }));
  return <View style={s.track}><Animated.View style={[s.fill, fill]} /></View>;
}

/** Сегментированный индикатор: пройденные шаги заполнены, текущий заполняется плавно. */
export function StepProgress({ step, total, title }: { step: number; total: number; title: string }) {
  const progress = useSharedValue(step + 1);
  useEffect(() => { progress.value = withTiming(step + 1, { duration: 500, easing: Easing.out(Easing.cubic) }); }, [step, progress]);
  const pct = Math.round(((step + 1) / total) * 100);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={`Шаг ${step + 1} из ${total}: ${title}`} accessibilityValue={{ min: 0, max: total, now: step + 1 }} style={{ gap: 10 }}>
      <View style={s.segments}>{Array.from({ length: total }, (_, i) => <Segment key={i} index={i} progress={progress} />)}</View>
      <View style={s.labels}>
        <T style={{ color: c.muted, fontSize: 13 }}>Шаг {step + 1} из {total}</T>
        <T medium style={{ color: c.lime, fontSize: 13 }}>{pct}%</T>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  segments: { flexDirection: 'row', gap: 5 },
  track: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.09)', overflow: 'hidden' },
  fill: { height: 5, borderRadius: 3, backgroundColor: c.lime },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
});
