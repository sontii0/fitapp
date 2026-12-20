import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../backdrop';
import { DEFAULT_NOTIFICATION_SETTINGS, NotificationSettings, readNotificationSettings, saveNotificationSettings } from '../data/notifications';
import { c } from '../theme';
import { Glass, Press, T } from '../ui';

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    readNotificationSettings().then((value) => { if (alive) setSettings(value); }).catch(() => { if (alive) setError('Не удалось загрузить настройки уведомлений.'); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const toggleCompleted = async (value: boolean) => {
    const next = { ...settings, workoutCompleted: value };
    setSettings(next); setSaving(true); setError('');
    try { await saveNotificationSettings(next); }
    catch { setSettings(settings); setError('Не удалось сохранить настройку.'); }
    finally { setSaving(false); }
  };

  return <Backdrop>
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 28, gap: 16, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
      <View style={s.header}><Press label="Назад к уведомлениям" onPress={() => router.back()} style={s.back}><Ionicons name="chevron-back" size={24} color={c.text} /></Press><View style={{ flex: 1 }}><T style={s.overline}>ПЕРСОНАЛИЗАЦИЯ</T><T style={{ fontSize: 31 }}>Настройки</T></View></View>
      {loading ? <ActivityIndicator color={c.text} /> : <Glass style={s.settingCard}>
        <View style={{ flex: 1, gap: 4 }}><T medium style={{ fontSize: 17 }}>Завершённые тренировки</T><T style={{ color: c.muted, fontSize: 13 }}>Сохранять уведомление в истории после завершения сессии.</T></View>
        <Switch accessibilityLabel="Уведомления о завершённых тренировках" value={settings.workoutCompleted} onValueChange={toggleCompleted} disabled={saving} trackColor={{ false: '#454545', true: '#D6D6D1' }} thumbColor={settings.workoutCompleted ? '#111111' : '#D6D6D1'} />
      </Glass>}
      {saving && <T style={{ color: c.muted, textAlign: 'right', fontSize: 12 }}>Сохраняем…</T>}
      {!!error && <T style={{ color: '#FF9B9B' }}>{error}</T>}
      <Glass style={{ padding: 15, flexDirection: 'row', alignItems: 'flex-start', gap: 9 }}><Ionicons name="information-circle-outline" size={19} color={c.muted} /><T style={{ color: c.muted, fontSize: 12, flex: 1 }}>Сейчас это настройка внутриигровой истории уведомлений на устройстве. Push-уведомления Android/iOS ещё не подключены.</T></Glass>
    </ScrollView>
  </Backdrop>;
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  back: { width: 36, height: 40, justifyContent: 'center' },
  overline: { color: c.muted, fontSize: 10, letterSpacing: 1.6 },
  settingCard: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 19 },
});
