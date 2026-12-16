import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loader } from '../art/Ouroboros';
import { Backdrop } from '../backdrop';
import { useProfile } from '../profile';
import { GymCard } from '../profile/ui';
import { c } from '../theme';
import { Glass, Press, T } from '../ui';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, loading } = useProfile();
  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;
  return (
    <Backdrop>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 18, maxWidth: 500, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Press label="Назад" onPress={() => router.back()}><Ionicons name="chevron-back" size={28} color={c.text} /></Press>
          <T style={{ fontSize: 30 }}>Профиль</T>
        </View>
        <GymCard p={profile} />
        <Press label="Изменить анкету" onPress={() => router.push('/onboarding')}>
          <Glass style={{ padding: 18, alignItems: 'center' }}><T medium style={{ fontSize: 17 }}>Изменить анкету</T></Glass>
        </Press>
        <T style={{ color: c.muted, fontSize: 13, textAlign: 'center' }}>Данные хранятся только на этом телефоне. Статус обновим, когда в приложении накопится история тренировок.</T>
      </ScrollView>
    </Backdrop>
  );
}
