import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../backdrop';
import { AppNotification, countUnreadNotifications, deleteNotification, markAllNotificationsRead, markNotificationRead, readNotifications } from '../data/notifications';
import { c } from '../theme';
import { Glass, Press, T } from '../ui';

function timestamp(value: string) {
  const date = new Date(value);
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  return sameDay ? `Сегодня · ${date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function Notifications() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    let alive = true;
    setLoading(true);
    readNotifications().then((value) => { if (alive) { setItems(value); setError(''); } })
      .catch(() => { if (alive) setError('Не удалось прочитать историю уведомлений.'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []));

  const unread = countUnreadNotifications(items);
  const openNotification = async (item: AppNotification) => {
    try { await markNotificationRead(item.id); } catch { setError('Не удалось сохранить прочитанное состояние.'); return; }
    if (item.target === 'workouts') router.push('/workouts');
    else if (item.target === 'progress') router.push('/progress');
    else if (item.target === 'nutrition') router.push('/nutrition');
    else router.push('/profile');
  };
  const remove = async (id: string) => {
    try { await deleteNotification(id); setItems((current) => current.filter((item) => item.id !== id)); }
    catch { setError('Не удалось удалить уведомление.'); }
  };
  const markAll = async () => {
    try { await markAllNotificationsRead(); setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() }))); }
    catch { setError('Не удалось отметить уведомления.'); }
  };

  return <Backdrop>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingTop: insets.top + 14, paddingBottom: insets.bottom + 38, gap: 14, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
      <View style={s.header}><View><T style={s.overline}>ВАЖНЫЕ СОБЫТИЯ</T><T style={{ fontSize: 34 }}>Уведомления</T><T style={{ color: c.muted, fontSize: 13 }}>{unread} непрочитанных</T></View>
        <Press label="Настройки уведомлений" onPress={() => router.push('/notification-settings')} style={s.settings}><Ionicons name="settings-outline" size={21} color={c.text} /></Press>
      </View>
      {unread > 0 && <Press label="Отметить все как прочитанные" onPress={markAll} style={s.markAll}><T style={{ fontSize: 13 }}>Прочитать все</T><Ionicons name="checkmark-done-outline" size={17} color={c.text} /></Press>}
      {loading ? <Glass style={s.empty}><ActivityIndicator color={c.text} /><T style={{ color: c.muted }}>Загружаем сохранённые события…</T></Glass> : error ? <Glass style={s.empty}><T style={{ color: '#FF9B9B', textAlign: 'center' }}>{error}</T><Press label="Повторить" onPress={() => readNotifications().then(setItems).catch(() => setError('Повторная загрузка не удалась.'))} style={{ padding: 9 }}><T>Повторить</T></Press></Glass> : items.length === 0 ? (
        <Glass style={s.empty}><Ionicons name="notifications-off-outline" size={29} color={c.muted} /><T medium style={{ fontSize: 18 }}>Пока тихо</T><T style={{ color: c.muted, textAlign: 'center', fontSize: 13 }}>Здесь появятся реальные события — например, после завершённой тренировки. Тестовых уведомлений нет.</T></Glass>
      ) : items.map((item) => <Glass key={item.id} style={[s.card, !item.readAt && s.unread]}>
        <Press label={`Открыть уведомление: ${item.title}`} onPress={() => openNotification(item)} style={s.content}>
          <View style={s.icon}><Ionicons name="barbell-outline" size={20} color={c.text} /></View>
          <View style={{ flex: 1, gap: 3 }}><View style={s.titleRow}><T medium style={{ flex: 1, fontSize: 16 }}>{item.title}</T>{!item.readAt && <View style={s.unreadDot} />}</View><T style={{ color: c.muted, fontSize: 13 }}>{item.body}</T><T style={s.time}>{timestamp(item.createdAt)}</T></View>
          <Ionicons name="chevron-forward" size={18} color={c.muted} />
        </Press>
        <Press label="Удалить уведомление" onPress={() => remove(item.id)} style={s.delete}><Ionicons name="trash-outline" size={17} color={c.muted} /></Press>
      </Glass>)}
      {!!error && !loading && items.length > 0 && <T style={{ color: '#FF9B9B' }}>{error}</T>}
    </ScrollView>
  </Backdrop>;
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  overline: { color: c.muted, fontSize: 10, letterSpacing: 1.6 },
  settings: { width: 44, height: 44, borderRadius: 15, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' },
  markAll: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 6, padding: 7 },
  empty: { padding: 24, alignItems: 'center', gap: 10 },
  card: { borderRadius: 20, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 4 },
  unread: { borderColor: 'rgba(255,255,255,0.34)', backgroundColor: 'rgba(255,255,255,0.065)' },
  content: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 4 },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E7E7E3' },
  time: { color: c.muted, fontSize: 10, marginTop: 2 },
  delete: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
});
