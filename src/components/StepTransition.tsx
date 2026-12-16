import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const SHIFT = 28;

/** Плавная смена шага: текущий уходит в сторону и гаснет, следующий приходит с противоположной стороны.
 *  В каждый момент на экране ровно один шаг — нет наложения и скачков высоты. */
export function StepTransition({ step, render, onShown }: { step: number; render: (step: number) => ReactNode; onShown?: () => void }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(step);
  const prev = useRef(step);
  const x = useSharedValue(0);
  const o = useSharedValue(1);

  const swap = useCallback((next: number, dir: number) => {
    setShown(next);
    onShown?.();
    x.value = dir * SHIFT; o.value = 0;
    x.value = withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) });
    o.value = withTiming(1, { duration: 280 });
  }, [x, o, onShown]);

  useEffect(() => {
    if (step === prev.current) return;
    const dir = step > prev.current ? 1 : -1;
    prev.current = step;
    if (reduce) { setShown(step); onShown?.(); return; }
    x.value = withTiming(-dir * SHIFT, { duration: 140, easing: Easing.in(Easing.quad) });
    o.value = withTiming(0, { duration: 140 }, (finished) => { if (finished) scheduleOnRN(swap, step, dir); });
  }, [step, reduce, x, o, swap, onShown]);

  const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateX: x.value }] }));
  return <Animated.View style={style}>{render(shown)}</Animated.View>;
}
