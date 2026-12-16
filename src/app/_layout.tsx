import { Jost_400Regular, Jost_500Medium, useFonts } from '@expo-google-fonts/jost';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../features/auth/AuthProvider';
import { useGate } from '../features/gate';
import { ProfileProvider } from '../features/profile/ProfileProvider';
import { c } from '../theme';

// Доступ к экранам определяется состоянием пользователя; недоступные маршруты Expo Router пропускает сам.
function Routes() {
  const gate = useGate();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Protected guard={gate === 'ready'}>
        <Stack.Screen name="index" />
        <Stack.Screen name="profile/index" />
        <Stack.Screen name="profile/[section]" />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'onboarding'}>
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'signedOut'}>
        <Stack.Screen name="sign-in" options={{ animation: 'fade' }} />
        <Stack.Screen name="sign-up" options={{ animation: 'fade' }} />
      </Stack.Protected>
      <Stack.Protected guard={gate === 'loading' || gate === 'misconfigured' || gate === 'profileError'}>
        <Stack.Screen name="gate" options={{ animation: 'fade' }} />
      </Stack.Protected>
      {/* Ссылка из письма: доступна, пока пользователь не вошёл; после входа Router сам уводит на нужный экран. */}
      <Stack.Protected guard={gate === 'signedOut' || gate === 'loading'}>
        <Stack.Screen name="auth/callback" options={{ animation: 'fade' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Jost_400Regular, Jost_500Medium });
  if (!loaded && !error) return null;
  return (
    <>
      <StatusBar style="light" />
      <AuthProvider>
        <ProfileProvider>
          <Routes />
        </ProfileProvider>
      </AuthProvider>
    </>
  );
}
