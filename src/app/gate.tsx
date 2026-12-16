import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { PrimaryButton, SecondaryButton } from '../components/Button';
import { Screen } from '../components/Screen';
import { useAuth } from '../features/auth/AuthProvider';
import { useGate } from '../features/gate';
import { useProfile } from '../features/profile/ProfileProvider';
import { c } from '../theme';
import { T } from '../ui';

// Экран ожидания: загрузка сессии/профиля, ошибка загрузки или отсутствие настроек Supabase.
export default function Gate() {
  const gate = useGate();
  const { reload } = useProfile();
  const { signOut } = useAuth();
  return (
    <Screen artOpacity={0.3}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 }}>
        {gate === 'misconfigured' ? (
          <Animated.View entering={FadeIn} style={{ gap: 12, alignItems: 'center' }}>
            <Ionicons name="construct-outline" size={40} color={c.lime} />
            <T style={{ fontSize: 26, textAlign: 'center' }}>Supabase не настроен</T>
            <T style={{ color: c.muted, textAlign: 'center' }}>
              Задайте EXPO_PUBLIC_SUPABASE_URL и EXPO_PUBLIC_SUPABASE_ANON_KEY (см. .env.example) и пересоберите приложение.
            </T>
          </Animated.View>
        ) : gate === 'profileError' ? (
          <Animated.View entering={FadeIn} style={{ gap: 14, alignItems: 'center', width: '100%' }}>
            <Ionicons name="cloud-offline-outline" size={40} color={c.lime} />
            <T style={{ fontSize: 26, textAlign: 'center' }}>Не удалось загрузить профиль</T>
            <T style={{ color: c.muted, textAlign: 'center' }}>Проверьте соединение. Ваши данные в безопасности.</T>
            <View style={{ width: '100%', gap: 12, marginTop: 8 }}>
              <PrimaryButton label="Повторить" onPress={() => void reload()} />
              <SecondaryButton label="Выйти из аккаунта" onPress={() => void signOut()} />
            </View>
          </Animated.View>
        ) : (
          <ActivityIndicator size="large" color={c.lime} accessibilityLabel="Загрузка" />
        )}
      </View>
    </Screen>
  );
}
