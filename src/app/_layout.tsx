import { Jost_400Regular, Jost_500Medium, useFonts } from '@expo-google-fonts/jost';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { Loader } from '../art/Ouroboros';
import { ProfileProvider } from '../profile';
import { c } from '../theme';

const SPLASH_MS = 2100;

export default function RootLayout() {
  const [loaded, error] = useFonts({ Jost_400Regular, Jost_500Medium });
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSplashDone(true), SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  const fontsReady = loaded || !!error;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style="light" />
      {fontsReady && (
        <ProfileProvider>
          <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: c.bg } }} />
        </ProfileProvider>
      )}
      {(!fontsReady || !splashDone) && (
        <Animated.View exiting={FadeOut.duration(420)} style={StyleSheet.absoluteFillObject}>
          <Loader fontsReady={fontsReady} durationMs={SPLASH_MS} />
        </Animated.View>
      )}
    </View>
  );
}
