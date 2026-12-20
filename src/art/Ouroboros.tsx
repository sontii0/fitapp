import { useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { c, font } from '../theme';

// Уроборос как тонкий векторный знак: кольцо-змея с «чешуёй» и маленькой головой.
export function OuroborosMark({ size = 24, color = c.muted }: { size?: number; color?: string }) {
  const r = 18;
  const len = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Circle
        cx={24}
        cy={24}
        r={r}
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${len * 0.9} ${len * 0.1}`}
      />
      <Circle
        cx={24}
        cy={24}
        r={14.5}
        stroke={color}
        strokeWidth={1}
        fill="none"
        opacity={0.55}
        strokeDasharray="0.8 3"
      />
      <Circle cx={38.56} cy={13.42} r={2.6} fill={color} />
    </Svg>
  );
}

// Тонкая декоративная линия с уроборосом по центру
export function OuroborosDivider() {
  return (
    <View style={s.row} pointerEvents="none">
      <View style={s.line} />
      <OuroborosMark size={14} />
      <View style={s.line} />
    </View>
  );
}

const splashSculpture = require('../../assets/refs/splash_sculpture.jpg');

// Загрузочный экран FitApp: высокодетальная ч/б скульптура, мягкое затемнение низа,
// знак уробороса, фирменный заголовок и плавная полоса загрузки.
export function Loader({
  fontsReady = true,
  indeterminate = false,
  durationMs = 2000,
}: {
  fontsReady?: boolean;
  indeterminate?: boolean;
  durationMs?: number;
}) {
  const imgOpacity = useSharedValue(0);
  const imgScale = useSharedValue(1.06);
  const titleOpacity = useSharedValue(0);
  const barProgress = useSharedValue(0.06);

  useEffect(() => {
    imgOpacity.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
    imgScale.value = withTiming(1, { duration: 1800, easing: Easing.out(Easing.cubic) });
    titleOpacity.value = withDelay(220, withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) }));
    if (indeterminate) {
      barProgress.value = withRepeat(
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.cubic) }),
        -1,
        true
      );
    } else {
      barProgress.value = withDelay(
        120,
        withTiming(1, { duration: Math.max(800, durationMs - 200), easing: Easing.bezier(0.22, 1, 0.36, 1) })
      );
    }
  }, [imgOpacity, imgScale, titleOpacity, barProgress, indeterminate, durationMs]);

  const imgStyle = useAnimatedStyle(() => ({
    opacity: imgOpacity.value,
    transform: [{ scale: imgScale.value }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: (1 - titleOpacity.value) * 10 }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(barProgress.value * 100)}%`,
  }));

  return (
    <View style={s.loader}>
      <Animated.View style={[StyleSheet.absoluteFillObject, imgStyle]}>
        <Image source={splashSculpture} style={s.sculpture} resizeMode="cover" />
      </Animated.View>

      {/* Плавное многоступенчатое затемнение к низу экрана */}
      <View pointerEvents="none" style={s.scrimWrap}>
        <View style={[s.scrimBand, { opacity: 0.25 }]} />
        <View style={[s.scrimBand, { opacity: 0.55 }]} />
        <View style={[s.scrimBand, { opacity: 0.86 }]} />
        <View style={[s.scrimBand, { opacity: 0.98 }]} />
      </View>

      <View style={s.bottomOverlay}>
        <Animated.View style={[s.titleWrap, titleStyle]}>
          <OuroborosMark size={28} color={c.text} />
          <Text style={[s.brand, fontsReady && { fontFamily: font.medium }]}>FITAPP</Text>
          <Text style={[s.tagline, fontsReady && { fontFamily: font.regular }]}>СИЛА В ПОВТОРЕНИИ</Text>
          <View style={s.track}>
            <Animated.View style={[s.fill, barStyle]} />
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, opacity: 0.7 },
  line: { flex: 1, height: StyleSheet.hairlineWidth * 2, backgroundColor: c.line },
  loader: { flex: 1, backgroundColor: '#000000', overflow: 'hidden' },
  sculpture: { width: '100%', height: '100%' },
  scrimWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '44%',
  },
  scrimBand: { flex: 1, backgroundColor: '#050506' },
  bottomOverlay: {
    position: 'absolute',
    bottom: 58,
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  titleWrap: { alignItems: 'center', gap: 10 },
  brand: {
    color: c.text,
    fontSize: 26,
    fontWeight: '500',
    letterSpacing: 10,
    paddingLeft: 10,
  },
  tagline: {
    color: c.secondary,
    fontSize: 10.5,
    letterSpacing: 4.5,
    paddingLeft: 4.5,
    marginBottom: 8,
    opacity: 0.72,
  },
  track: {
    width: 192,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: 3,
    backgroundColor: c.text,
    borderRadius: 999,
  },
});
