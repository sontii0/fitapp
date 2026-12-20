import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Loader } from '../art/Ouroboros';
import { Backdrop } from '../backdrop';
import { profilesMatch, useProfile } from '../profile';
import { GymCard } from '../profile/ui';
import { c } from '../theme';
import { Glass, Press, T } from '../ui';

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { profile, activeProgram, loading } = useProfile();
  if (loading) return <Loader />;
  if (!profile) return <Redirect href="/onboarding" />;
  const programNeedsReview = !!activeProgram && !profilesMatch(activeProgram.profile, profile);
  return (
    <Backdrop>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24, gap: 18, maxWidth: 500, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Press label="Назад" onPress={() => router.back()}><Ionicons name="chevron-back" size={28} color={c.text} /></Press>
          <T style={{ fontSize: 30 }}>Профиль</T>
        </View>
        <GymCard p={profile} />
        {programNeedsReview && <Glass style={{ padding: 15, gap: 4 }}><T medium>Программа сохранена без изменений</T><T style={{ color: c.muted, fontSize: 13 }}>Анкета уже обновлена, но активный план всё ещё использует параметры, на которых был подтверждён. Посмотри предложенный вариант и подтверди только если согласен.</T></Glass>}
        <Press label={programNeedsReview ? 'Изменить параметры и проверить программу' : 'Изменить анкету'} onPress={() => router.push('/onboarding')}>
          <Glass style={{ padding: 18, alignItems: 'center' }}><T medium style={{ fontSize: 17 }}>Изменить анкету</T></Glass>
        </Press>
        <T style={{ color: c.muted, fontSize: 13, textAlign: 'center' }}>Данные хранятся только на этом телефоне. Статус обновим, когда в приложении накопится история тренировок.</T>
      </ScrollView>
    </Backdrop>
  );
}
