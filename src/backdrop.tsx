import { BlurTargetView } from 'expo-blur';
import { ComponentRef, ReactNode, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { c } from './theme';
import { BlurTarget } from './ui';

// Чистый тёмный фон без висящих декоративных линий поверх контента.
export function Backdrop({ children }: { children: ReactNode }) {
  const target = useRef<ComponentRef<typeof View>>(null);
  return (
    <BlurTarget.Provider value={target}>
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <BlurTargetView ref={target} style={StyleSheet.absoluteFill}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }]} />
        </BlurTargetView>
        {children}
      </View>
    </BlurTarget.Provider>
  );
}
