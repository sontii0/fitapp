import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { PrimaryButton } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { useAuth } from '../../features/auth/AuthProvider';
import { c } from '../../theme';
import { T } from '../../ui';

// Сюда ведёт ссылка подтверждения из письма: fitapp://auth/callback?code=...
export default function AuthCallback() {
  const router = useRouter();
  const { exchangeCode } = useAuth();
  const params = useLocalSearchParams<{ code?: string; error_description?: string; error?: string }>();
  const [failed, setFailed] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const code = Array.isArray(params.code) ? params.code[0] : params.code;
    if (params.error_description || params.error || !code) {
      setFailed('Ссылка недействительна или устарела. Запросите новое письмо.');
      return;
    }
    void exchangeCode(code).then((r) => {
      // Почта подтверждена на сервере, даже если сессию создать не удалось (например, ссылка открыта в другом браузере).
      if (!r.ok) setFailed('Почта подтверждена. Войдите с вашим email и паролем.');
    });
  }, [params.code, params.error, params.error_description, exchangeCode]);

  return (
    <Screen artOpacity={0.3}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 }}>
        {failed ? (
          <>
            <Ionicons name="mail-outline" size={40} color={c.lime} />
            <T style={{ fontSize: 24, textAlign: 'center' }}>{failed}</T>
            <View style={{ width: '100%', marginTop: 8 }}><PrimaryButton label="Ко входу" onPress={() => router.replace('/sign-in')} /></View>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={c.lime} />
            <T style={{ color: c.muted }}>Подтверждаем почту…</T>
          </>
        )}
      </View>
    </Screen>
  );
}
