import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SecondaryButton } from '../../components/Button';
import { Screen, useContentWidth } from '../../components/Screen';
import { useAuth } from '../../features/auth/AuthProvider';
import { SECTIONS, type SectionId } from '../../features/profile/form';
import { useProfile } from '../../features/profile/ProfileProvider';
import {
  DISTANCE_UNIT_LABEL, EQUIPMENT_LABEL, GOAL_INFO, LEVEL_INFO, PLACE_INFO, WEIGHT_UNIT_LABEL, type ProfileRow,
} from '../../features/profile/types';
import { formatHeight, formatWeight } from '../../features/profile/units';
import { c } from '../../theme';
import { Glass, Press, T } from '../../ui';

const enter = (i: number) => FadeInDown.delay(60 + i * 80).duration(550).easing(Easing.out(Easing.cubic));
const dash = (v: string | null | undefined | false) => (v ? v : '—');

function summary(id: SectionId, p: ProfileRow): string {
  switch (id) {
    case 'personal': return [dash(p.display_name), p.age != null ? `${p.age} лет` : null].filter(Boolean).join(' · ');
    case 'body': return `${formatHeight(p.height_cm, p.height_unit)} · ${formatWeight(p.weight_kg, p.weight_unit)}`;
    case 'goal': return `${p.goal ? GOAL_INFO[p.goal].title : '—'} · ${p.experience ? LEVEL_INFO[p.experience].title : '—'}`;
    case 'training': {
      const eq = p.equipment.length ? `${p.equipment.length} ед. оборудования` : 'вес тела';
      return `${p.location ? PLACE_INFO[p.location].title : '—'} · ${p.workouts_per_week ?? '—'}×/нед · ${p.session_minutes ?? '—'} мин · ${eq}`;
    }
    case 'units': return `${WEIGHT_UNIT_LABEL[p.weight_unit]} · ${p.height_unit === 'cm' ? 'см' : 'фт/дюймы'} · ${DISTANCE_UNIT_LABEL[p.distance_unit]}`;
  }
}
const ICONS: Record<SectionId, keyof typeof Ionicons.glyphMap> = {
  personal: 'person-outline', body: 'body-outline', goal: 'flag-outline', training: 'barbell-outline', units: 'speedometer-outline',
};

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const w = useContentWidth();
  const { user, signOut } = useAuth();
  const { profile, stale } = useProfile();
  const [busy, setBusy] = useState(false);
  if (!profile) return null; // маршрут доступен только при готовом профиле

  const confirm = () => Alert.alert('Выйти из аккаунта?', 'Чтобы вернуться, потребуется снова ввести email и пароль.', [
    { text: 'Отмена', style: 'cancel' },
    { text: 'Выйти', style: 'destructive', onPress: async () => { setBusy(true); await signOut(); setBusy(false); } },
  ]);
  const initial = (profile.display_name ?? user?.email ?? '?').trim().charAt(0).toUpperCase();

  return (
    <Screen artOpacity={0.3}>
      <ScrollView showsVerticalScrollIndicator={false}
        contentContainerStyle={{ width: w, alignSelf: 'center', paddingHorizontal: 18, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, gap: 16 }}>
        <Animated.View entering={enter(0)} style={s.header}>
          <Press label="Назад" onPress={() => router.back()}><Glass style={s.square}><Ionicons name="chevron-back" size={24} color={c.text} /></Glass></Press>
          <T medium style={{ fontSize: 18 }}>Профиль</T>
          <View style={{ width: 58 }} />
        </Animated.View>

        <Animated.View entering={enter(1)} style={{ alignItems: 'center', gap: 6, marginVertical: 8 }}>
          <View style={s.avatar}><T style={{ fontSize: 40, color: c.lime }}>{initial}</T></View>
          <T style={{ fontSize: 28 }} numberOfLines={1}>{dash(profile.display_name)}</T>
          <T style={{ color: c.muted }} numberOfLines={1}>{user?.email}</T>
        </Animated.View>

        {stale && (
          <Animated.View entering={enter(1)} style={s.notice}>
            <Ionicons name="cloud-offline-outline" size={18} color={c.muted} />
            <T style={{ color: c.muted, fontSize: 13, flex: 1 }}>Нет связи с сервером — показаны сохранённые на устройстве данные. Изменения недоступны.</T>
          </Animated.View>
        )}

        <Animated.View entering={enter(2)}>
          <Glass style={s.stats}>
            {[['Возраст', profile.age != null ? String(profile.age) : '—'], ['Рост', formatHeight(profile.height_cm, profile.height_unit)], ['Вес', formatWeight(profile.weight_kg, profile.weight_unit)]].map(([k, v], i) => (
              <View key={k} style={[s.stat, i > 0 && s.divider]}><T style={{ fontSize: 18 }} numberOfLines={1} adjustsFontSizeToFit>{v}</T><T style={{ color: c.muted, fontSize: 13 }}>{k}</T></View>
            ))}
          </Glass>
        </Animated.View>

        <Animated.View entering={enter(3)}>
          <Glass>
            {(Object.keys(SECTIONS) as SectionId[]).map((id, i) => (
              <Press key={id} label={`${SECTIONS[id].title}. Изменить`} disabled={stale} onPress={() => router.push(`/profile/${id}`)}>
                <View style={[s.row, i > 0 && s.rowDivider, stale && { opacity: 0.5 }]}>
                  <View style={s.rowIcon}><Ionicons name={ICONS[id]} size={22} color="#BDBDBB" /></View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T medium style={{ fontSize: 16 }}>{SECTIONS[id].title}</T>
                    <T style={{ color: c.muted, fontSize: 13 }} numberOfLines={2}>{summary(id, profile)}</T>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={c.muted} />
                </View>
              </Press>
            ))}
          </Glass>
        </Animated.View>

        <Animated.View entering={enter(4)} style={{ marginTop: 8 }}>
          <SecondaryButton label="Выйти из аккаунта" onPress={confirm} disabled={busy} />
        </Animated.View>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  square: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 1.5, borderColor: c.lime, alignItems: 'center', justifyContent: 'center', backgroundColor: c.limeSoft, boxShadow: '0 0 28px rgba(212,245,106,0.2)' },
  notice: { flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1, borderColor: c.line, borderRadius: 16, padding: 12 },
  stats: { flexDirection: 'row', paddingVertical: 16 },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  divider: { borderLeftWidth: 1, borderColor: c.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16, paddingHorizontal: 18 },
  rowDivider: { borderTopWidth: 1, borderColor: c.line },
  rowIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
});
