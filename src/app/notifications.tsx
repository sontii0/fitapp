import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Backdrop } from '../backdrop';
import { Loader } from '../art/Ouroboros';
import {
  AppNotification,
  NotifCategory,
  NotifSettings,
  getSettings,
  getUnreadCount,
  listNotifications,
  markAllRead,
  markRead,
  removeNotification,
  saveSettings,
  seedNotificationsIfEmpty,
} from '../data/notifications';
import { useProfile } from '../profile';
import { TabBar } from '../tabbar';
import { c, radius } from '../theme';
import { Glass, Press, T } from '../ui';

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  dumbbell: 'barbell-outline',
  check: 'checkmark-circle-outline',
  trending: 'trending-up-outline',
  sparkles: 'sparkles-outline',
  apple: 'nutrition-outline',
  info: 'information-circle-outline',
  bell: 'notifications-outline',
};

const FILTERS: Array<{ key: NotifCategory | 'all'; label: string }> = [
  { key: 'all', label: 'Все' },
  { key: 'workout', label: 'Тренировки' },
  { key: 'nutrition', label: 'Питание' },
  { key: 'progress', label: 'Прогресс' },
  { key: 'coach', label: 'AI' },
  { key: 'system', label: 'Система' },
];

const rel = (ts: number): string => {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return 'только что';
  if (m < 60) return `${m} мин назад`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ч назад`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'вчера';
  if (d < 7) return `${d} дн назад`;
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
};

function Toggle({ on, onPress }: { on: boolean; onPress: () => void }) {
  return (
    <Press label="Переключить категорию" onPress={onPress} style={[s.toggle, on && s.toggleOn]}>
      <View style={[s.knob, on && s.knobOn]} />
    </Press>
  );
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, loading } = useProfile();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [filter, setFilter] = useState<NotifCategory | 'all'>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState<NotifSettings | null>(null);

  const reload = useCallback(async () => {
    if (!profile) return;
    await seedNotificationsIfEmpty(profile);
    setItems(await listNotifications());
    setUnread(await getUnreadCount());
  }, [profile]);

  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  if (loading) return <Loader />;
  if (!profile) return null;

  const match = (n: AppNotification) => filter === 'all' || n.category === filter;
  const filtered = items.filter(match);
  const todayKeyStr = new Date().toDateString();
  const today = filtered.filter((n) => new Date(n.createdAt).toDateString() === todayKeyStr);
  const earlier = filtered.filter((n) => new Date(n.createdAt).toDateString() !== todayKeyStr);

  const open = (n: AppNotification) => {
    if (!n.isRead) {
      markRead(n.id).then(() => {
        setItems((l) => l.map((x) => (x.id === n.id ? { ...x, isRead: true } : x)));
        setUnread((u) => Math.max(0, u - 1));
      });
    }
    router.push(n.route as never);
  };
  const remove = (id: string) => {
    removeNotification(id).then(async () => {
      setItems((l) => l.filter((x) => x.id !== id));
      setUnread(await getUnreadCount());
    });
  };
  const allRead = () => {
    markAllRead().then(() => {
      setItems((l) => l.map((x) => ({ ...x, isRead: true })));
      setUnread(0);
    });
  };
  const openSettings = async () => {
    setSettings(await getSettings());
    setSettingsOpen(true);
  };
  const toggle = (k: NotifCategory) => {
    setSettings((cur) => {
      const next = { ...(cur as NotifSettings), [k]: !(cur as NotifSettings)[k] };
      saveSettings({ [k]: next[k] });
      return next;
    });
  };

  const Row = ({ n }: { n: AppNotification }) => (
    <Animated.View layout={LinearTransition.springify().damping(22)} entering={FadeInDown.duration(260)}>
      <Glass style={[s.row, !n.isRead && s.rowUnread]}>
        <Press label={n.title} onPress={() => open(n)} style={s.rowMain}>
          <View style={[s.iconBox, !n.isRead && s.iconBoxUnread]}>
            <Ionicons name={ICONS[n.icon] ?? 'notifications-outline'} size={19} color={n.isRead ? c.muted : c.text} />
            {!n.isRead && <View style={s.dot} />}
          </View>
          <View style={{ flex: 1, flexShrink: 1, gap: 2 }}>
            <T medium={!n.isRead} style={{ fontSize: 14.5, color: n.isRead ? c.secondary : c.text }} numberOfLines={1}>{n.title}</T>
            <T style={{ fontSize: 12.5, color: n.isRead ? c.muted : c.secondary, lineHeight: 17 }} numberOfLines={2}>{n.body}</T>
            <T style={{ fontSize: 11, color: c.muted, marginTop: 2 }}>{rel(n.createdAt)}</T>
          </View>
        </Press>
        <Press label="Удалить уведомление" onPress={() => remove(n.id)} style={s.del}>
          <Ionicons name="close" size={17} color={c.muted} />
        </Press>
      </Glass>
    </Animated.View>
  );

  return (
    <Backdrop>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 20,
          paddingTop: insets.top + 14,
          paddingBottom: insets.bottom + 120,
          gap: 14,
          maxWidth: 500,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <View style={s.headerRow}>
          <T style={{ color: c.muted, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' }}>Центр событий</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Press label="Отметить все прочитанными" onPress={allRead} style={s.iconBtn}>
              <Ionicons name="checkmark-done" size={19} color={c.text} />
            </Press>
            <Press label="Настройки уведомлений" onPress={openSettings} style={s.iconBtn}>
              <Ionicons name="settings-outline" size={18} color={c.text} />
            </Press>
          </View>
        </View>

        <View>
          <T style={{ fontSize: 32 }}>Уведомления</T>
          <T style={{ color: c.muted, marginTop: 4, fontSize: 13.5 }}>
            {unread > 0 ? `${unread} непрочитанных` : 'Вы всё прочитали'} · {items.length} всего
          </T>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
        >
          {FILTERS.map((f) => (
            <Press key={f.key} label={f.label} onPress={() => setFilter(f.key)} style={[s.chip, filter === f.key && s.chipOn]}>
              <T medium={filter === f.key} style={{ fontSize: 13, color: filter === f.key ? '#0d0d0d' : c.secondary }}>{f.label}</T>
            </Press>
          ))}
        </ScrollView>

        {filtered.length === 0 ? (
          <Glass style={{ padding: 28, alignItems: 'center', gap: 8 }}>
            <Ionicons name="notifications-off-outline" size={30} color={c.muted} />
            <T style={{ color: c.secondary }}>Здесь пусто</T>
            <T style={{ color: c.muted, fontSize: 13, textAlign: 'center' }}>В этой категории пока нет уведомлений.</T>
          </Glass>
        ) : (
          <>
            {today.length > 0 && (
              <View style={{ gap: 10 }}>
                <T style={s.groupLabel}>Сегодня</T>
                {today.map((n) => <Row key={n.id} n={n} />)}
              </View>
            )}
            {earlier.length > 0 && (
              <View style={{ gap: 10 }}>
                <T style={s.groupLabel}>Ранее</T>
                {earlier.map((n) => <Row key={n.id} n={n} />)}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <Modal visible={settingsOpen && !!settings} transparent animationType="fade" onRequestClose={() => setSettingsOpen(false)}>
        <View style={s.overlay}>
          <Press label="Закрыть настройки" onPress={() => setSettingsOpen(false)} style={StyleSheet.absoluteFill}>
            <View style={StyleSheet.absoluteFill} />
          </Press>
          {settings && (
            <Glass style={[s.settings, { marginBottom: insets.bottom + 16 }]}>
              <View style={s.headerRow}>
                <T medium style={{ fontSize: 18 }}>Настройки уведомлений</T>
                <Press label="Закрыть" onPress={() => setSettingsOpen(false)} style={s.del}>
                  <Ionicons name="close" size={20} color={c.text} />
                </Press>
              </View>
              {(Object.keys(settings) as NotifCategory[]).map((k) => (
                <View key={k} style={s.setRow}>
                  <View style={{ flex: 1 }}>
                    <T medium style={{ fontSize: 14.5 }}>{{ workout: 'Тренировки', nutrition: 'Питание', progress: 'Прогресс', coach: 'AI-тренер', system: 'Системные' }[k]}</T>
                    <T style={{ fontSize: 12, color: c.muted }}>События и напоминания</T>
                  </View>
                  <Toggle on={settings[k]} onPress={() => toggle(k)} />
                </View>
              ))}
            </Glass>
          )}
        </View>
      </Modal>

      <TabBar current="home" />
    </Backdrop>
  );
}

const s = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconBtn: { width: 40, height: 40, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center' },
  chip: { borderWidth: 1, borderColor: c.line, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.04)' },
  chipOn: { backgroundColor: c.text, borderColor: c.text },
  groupLabel: { color: c.muted, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', marginTop: 4, marginLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.lg, gap: 6 },
  rowUnread: { borderColor: 'rgba(255,255,255,0.2)' },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)', backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center' },
  iconBoxUnread: { borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'rgba(255,255,255,0.09)' },
  dot: { position: 'absolute', top: -2, right: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.text, borderWidth: 2, borderColor: '#121214' },
  del: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'flex-end', paddingHorizontal: 16 },
  settings: { padding: 20, borderRadius: radius.xl, gap: 6, backgroundColor: '#141416' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line },
  toggle: { width: 52, height: 30, borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center', paddingHorizontal: 3 },
  toggleOn: { backgroundColor: c.text, borderColor: c.text },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: c.silver, alignSelf: 'flex-start' },
  knobOn: { backgroundColor: '#0d0d0d', alignSelf: 'flex-end' },
});
