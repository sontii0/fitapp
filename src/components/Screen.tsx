import { BlurTargetView } from 'expo-blur';
import { ComponentRef, ReactNode, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c } from '../theme';
import { BlurTarget } from '../ui';

/** Ширина контента как на главном экране: на планшетах не растягиваем. */
export const useContentWidth = () => Math.min(useWindowDimensions().width, 500);

/** Тёмный фон с артом из приложения + контекст размытия для Glass. Анимаций в цикле нет — фон статичен. */
export function Screen({ children, artOpacity = 0.4 }: { children: ReactNode; artOpacity?: number }) {
  const target = useRef<ComponentRef<typeof View>>(null);
  const w = useContentWidth();
  const insets = useSafeAreaInsets();
  return (
    <BlurTarget.Provider value={target}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <BlurTargetView ref={target} style={StyleSheet.absoluteFill}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} />
          <View style={{ width: w, alignSelf: 'center' }}>
            <Animated.Image source={require('../../assets/art/ouroboros.jpg')} entering={FadeIn.duration(1200)}
              style={{ position: 'absolute', right: 0, top: insets.top + w * 0.1, width: w * 0.5, height: (w * 0.5 * 510) / 539, opacity: artOpacity }} />
          </View>
        </BlurTargetView>
        {children}
      </View>
    </BlurTarget.Provider>
  );
}
