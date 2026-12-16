import { BlurTargetView } from 'expo-blur';
import { ComponentRef, ReactNode, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OuroborosDivider } from './art/Ouroboros';
import { c } from './theme';
import { BlurTarget } from './ui';

// Общий тёмный фон со слабым уроборосом; стеклянные карточки внутри размывают именно его.
export function Backdrop({ children }: { children: ReactNode }) {
  const target = useRef<ComponentRef<typeof View>>(null);
  const insets = useSafeAreaInsets();
  return (
    <BlurTarget.Provider value={target}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <BlurTargetView ref={target} style={StyleSheet.absoluteFill}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} />
        </BlurTargetView>
        {children}
        <View style={{ position: 'absolute', top: insets.top - 2, left: 28, right: 28 }}><OuroborosDivider /></View>
      </View>
    </BlurTarget.Provider>
  );
}
