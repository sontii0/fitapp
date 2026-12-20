import { BlurView } from 'expo-blur';
import { ComponentRef, createContext, ReactNode, RefObject, useContext } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextProps, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { c, font } from './theme';

export const BlurTarget = createContext<RefObject<ComponentRef<typeof View> | null> | undefined>(undefined);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// По умолчанию blur=0: на Android BlurView внутри ScrollView создаёт прямоугольные артефакты.
// Полупрозрачное стекло с тонкой границей выглядит чисто и быстро, а BlurView остаётся только на TabBar.
export function Glass({ children, style, blur = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; blur?: number }) {
  const target = useContext(BlurTarget);
  return (
    <View style={[s.glass, style]}>
      {blur > 0 && <BlurView blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={blur} tint="dark" style={StyleSheet.absoluteFill} />}
      {children}
    </View>
  );
}

export function Press({ children, onPress, label, style }: { children: ReactNode; onPress: () => void; label: string; style?: StyleProp<ViewStyle> }) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      onPressIn={() => { scale.value = withSpring(0.96); }}
      onPressOut={() => { scale.value = withSpring(1); }}
      style={[style, anim]}
    >
      {children}
    </AnimatedPressable>
  );
}

export function T({ style, medium, ...p }: TextProps & { medium?: boolean }) {
  return <Text maxFontSizeMultiplier={1.2} {...p} style={[{ color: c.text, fontFamily: medium ? font.medium : font.regular, fontSize: 15 }, style]} />;
}

const s = StyleSheet.create({
  glass: { overflow: 'hidden', borderRadius: 24, borderWidth: 1, borderColor: c.line, backgroundColor: 'rgba(18,18,20,0.92)' },
});
