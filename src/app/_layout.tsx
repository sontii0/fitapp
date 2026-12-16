import { Jost_400Regular, Jost_500Medium, useFonts } from '@expo-google-fonts/jost';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Loader } from '../art/Ouroboros';
import { ProfileProvider } from '../profile';
import { c } from '../theme';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Jost_400Regular, Jost_500Medium });
  if (!loaded && !error) return <Loader />;
  return (
    <>
      <StatusBar style="light" />
      <ProfileProvider>
        <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: c.bg } }} />
      </ProfileProvider>
    </>
  );
}
