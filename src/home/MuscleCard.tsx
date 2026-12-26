import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Icon } from '../icons';
import { Press, T } from '../ui';

const photos = { front: require('../../assets/reference/anatomy-front.jpg'), back: require('../../assets/reference/anatomy-back.jpg') };

// Этап 1: фото и ракурсы. Контуры мышц и приближение камеры переносятся на этапе 5.
export function MuscleCard({ width, muscles, onEdit }: { width: number; muscles: string[]; onEdit: () => void }) {
  const [side, setSide] = useState<'front' | 'back'>('front');
  const height = Math.max(344, width * 0.94);
  return (
    <View style={s.card}>
      <View style={s.header}>
        <T medium style={{ fontSize: 18 }}>Приоритеты недели</T>
        <Press label="Изменить приоритеты" onPress={onEdit} style={s.round}><Icon name="pencil" size={17} color="#cad0d8" /></Press>
      </View>
      <View style={{ height, backgroundColor: '#121417' }}>
        <Animated.View key={side} entering={FadeIn.duration(350)} style={StyleSheet.absoluteFill}>
          <Image source={photos[side]} resizeMode="contain" style={{ width: '100%', height: '100%' }} />
        </Animated.View>
        <View style={s.switch}>
          {(['front', 'back'] as const).map((v) => (
            <Press key={v} label={v === 'front' ? 'Вид спереди' : 'Вид сзади'} onPress={() => setSide(v)} style={[s.side, side === v && s.sideOn]}>
              <T style={{ fontSize: 11.5, color: side === v ? '#101318' : '#a3a9b2' }}>{v === 'front' ? 'Перед' : 'Зад'}</T>
            </Press>
          ))}
        </View>
      </View>
      <View style={s.footer}>
        <Press label="Выбрать приоритеты" onPress={onEdit}><T style={{ color: '#abd2ff', fontSize: 14 }}>{muscles.length ? muscles.join(' · ') : 'Выбрать приоритеты'}</T></Press>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  card: { borderRadius: 23, borderWidth: 1, borderColor: 'rgba(228,239,255,0.11)', backgroundColor: '#111316', overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 17, paddingTop: 13, paddingBottom: 8 },
  round: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: 'rgba(228,239,255,0.11)', alignItems: 'center', justifyContent: 'center' },
  switch: { position: 'absolute', top: 7, left: 11, flexDirection: 'row', padding: 3, borderRadius: 40, borderWidth: 1, borderColor: 'rgba(228,239,255,0.11)', backgroundColor: 'rgba(8,9,11,0.62)' },
  side: { minWidth: 46, paddingVertical: 7, borderRadius: 30, alignItems: 'center' },
  sideOn: { backgroundColor: '#f1f2f5' },
  footer: { minHeight: 54, justifyContent: 'center', paddingHorizontal: 17 },
});
