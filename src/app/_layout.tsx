import { Jost_400Regular, Jost_500Medium, useFonts } from '@expo-google-fonts/jost';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { c } from '../theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Jost_400Regular, Jost_500Medium });
  if (!loaded && !error) return null;
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
    </>
  );
}
