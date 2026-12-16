import { BlurView } from 'expo-blur';
import { ComponentRef, createContext, ReactNode, RefObject, useContext } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextProps, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { c, font } from './theme';

// Android размывает только то, что лежит внутри BlurTargetView (фон).
export const BlurTarget = createContext<RefObject<ComponentRef<typeof View> | null> | undefined>(undefined);

export function Glass({ children, style, blur = 28 }: { children: ReactNode; style?: StyleProp<ViewStyle>; blur?: number }) {
  const target = useContext(BlurTarget);
  return (
    <View style={[s.glass, style]}>
      {blur > 0 && <BlurView blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" intensity={blur} tint="dark" style={StyleSheet.absoluteFill} />}
      {children}
    </View>
  );
}

export function Press({ children, onPress, label, style, disabled }: { children: ReactNode; onPress: () => void; label: string; style?: StyleProp<ViewStyle>; disabled?: boolean }) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={disabled ? { disabled: true } : undefined} disabled={disabled} onPress={onPress}
      onPressIn={() => { scale.value = withSpring(0.96); }} onPressOut={() => { scale.value = withSpring(1); }}>
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

export function T({ style, medium, ...p }: TextProps & { medium?: boolean }) {
  return <Text maxFontSizeMultiplier={1.2} {...p} style={[{ color: c.text, fontFamily: medium ? font.medium : font.regular, fontSize: 15 }, style]} />;
}

const s = StyleSheet.create({
  glass: { overflow: 'hidden', borderRadius: 28, borderWidth: 1, borderColor: c.line, backgroundColor: c.glass },
});
