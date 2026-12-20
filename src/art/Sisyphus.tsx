import { useEffect } from 'react';
import { Image } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

// Три слоя одной картинки: фон, фигура и камень. Фигура «дышит» и подаётся вперёд, камень чуть позже
// смещается и поворачивается, как будто его толкают. Всё очень медленно и едва заметно.
const W = 699, H = 890;
const FIG = { x: 0, y: 248, w: 539, h: 626 }, ROCK = { x: 338, y: 52, w: 361, h: 421 };
const box = (b: typeof FIG) => ({ position: 'absolute' as const, left: `${(b.x / W) * 100}%` as const, top: `${(b.y / H) * 100}%` as const, width: `${(b.w / W) * 100}%` as const, height: `${(b.h / H) * 100}%` as const });
const cfg = { duration: 8000, easing: Easing.inOut(Easing.sin) };

export function Sisyphus({ w, top, scroll }: { w: number; top: number; scroll: SharedValue<number> }) {
  const width = w * 0.64, height = (width * H) / W;
  const reduceMotion = useReducedMotion();
  const body = useSharedValue(0), rock = useSharedValue(0), appear = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) {
      body.value = 0;
      rock.value = 0;
      appear.value = 1;
      return;
    }
    appear.value = withDelay(300, withTiming(1, { duration: 2200 }));
    body.value = withRepeat(withTiming(1, cfg), -1, true);
    rock.value = withDelay(1100, withRepeat(withTiming(1, cfg), -1, true));
  }, [body, rock, appear, reduceMotion]);
  const root = useAnimatedStyle(() => ({ opacity: (0.8 + body.value * 0.1) * appear.value, transform: [{ translateY: reduceMotion ? 0 : -scroll.value * 0.18 }] }));
  const fig = useAnimatedStyle(() => ({ transformOrigin: '30% 92%', transform: [{ translateX: body.value * 3 }, { rotate: `${body.value * 0.7 - 0.35}deg` }, { scaleY: 1 + body.value * 0.007 }] }));
  const stone = useAnimatedStyle(() => ({ transformOrigin: '50% 50%', transform: [{ translateX: rock.value * 3.5 }, { translateY: -rock.value * 3 }, { rotate: `${rock.value * 1.4 - 0.7}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: 0, top, width, height }, root]}>
      <Image source={require('../../assets/art/sis_base.jpg')} style={{ width, height }} />
      <Animated.Image source={require('../../assets/art/sis_figure.png')} style={[box(FIG), fig]} />
      <Animated.Image source={require('../../assets/art/sis_boulder.png')} style={[box(ROCK), stone]} />
    </Animated.View>
  );
}
