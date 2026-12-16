import { BlurTargetView } from 'expo-blur';
import { ComponentRef, ReactNode, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { c } from './theme';
import { BlurTarget } from './ui';

// Общий тёмный фон со слабым уроборосом; стеклянные карточки внутри размывают именно его.
export function Backdrop({ children }: { children: ReactNode }) {
  const target = useRef<ComponentRef<typeof View>>(null);
  const { width } = useWindowDimensions();
  const w = Math.min(width, 500);
  return (
    <BlurTarget.Provider value={target}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <BlurTargetView ref={target} style={StyleSheet.absoluteFill}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} />
          <Animated.Image source={require('../assets/art/ouroboros.jpg')} entering={FadeIn.duration(1600)}
            style={{ position: 'absolute', right: 0, top: 70, width: w * 0.5, height: w * 0.5 * 510 / 539, opacity: 0.55 }} />
        </BlurTargetView>
        {children}
      </View>
    </BlurTarget.Provider>
  );
}
