import { useEffect } from 'react';
import { Dimensions, Image, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { c, font } from '../theme';

const { width: SW, height: SH } = Dimensions.get('window');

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

// Загрузочный экран на основе оригинального монохромного референса скульптуры (assets/refs/splash_sculpture.jpg)
export function Loader() {
  const imgOpacity = useSharedValue(0);
  const imgScale = useSharedValue(1.04);
  const titleOpacity = useSharedValue(0);
  const barProgress = useSharedValue(0);

  useEffect(() => {
    imgOpacity.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
    imgScale.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
    titleOpacity.value = withDelay(260, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
    barProgress.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.2, { duration: 900, easing: Easing.inOut(Easing.ease) })
      ),
      -1
    );
  }, [imgOpacity, imgScale, titleOpacity, barProgress]);

  const imgStyle = useAnimatedStyle(() => ({
    opacity: imgOpacity.value,
    transform: [{ scale: imgScale.value }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: (1 - titleOpacity.value) * 8 }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(barProgress.value * 100)}%`,
  }));

  return (
    <View style={s.loader}>
      <Animated.Image
        source={require('../../assets/refs/splash_sculpture.jpg')}
        style={[s.sculpture, imgStyle]}
        resizeMode="cover"
      />
      <View style={s.bottomOverlay}>
        <Animated.View style={[s.titleWrap, titleStyle]}>
          <Text style={s.brand}>FITAPP</Text>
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
  loader: { flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' },
  sculpture: { width: SW, height: SH, position: 'absolute', top: 0, left: 0 },
  bottomOverlay: {
    position: 'absolute',
    bottom: 64,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  titleWrap: { alignItems: 'center', gap: 14 },
  brand: {
    color: c.text,
    fontFamily: font.medium,
    fontSize: 22,
    letterSpacing: 10,
  },
  track: {
    width: 120,
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 1,
    overflow: 'hidden',
  },
  fill: {
    height: 1.5,
    backgroundColor: c.text,
    borderRadius: 1,
  },
});
