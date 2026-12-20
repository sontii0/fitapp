import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { GROUPS } from '../profile/model';
import { c, radius } from '../theme';
import { Glass, Press, T } from '../ui';

type ViewMode = 'front' | 'back';

const MARKERS: Record<ViewMode, Array<{ group: string; x: number; y: number }>> = {
  front: [
    { group: 'Грудь', x: 50, y: 27.5 },
    { group: 'Плечи', x: 33.5, y: 23.2 },
    { group: 'Плечи', x: 66.5, y: 23.2 },
    { group: 'Руки', x: 29.8, y: 34.4 },
    { group: 'Руки', x: 70.2, y: 34.4 },
    { group: 'Ноги', x: 42.2, y: 60.5 },
    { group: 'Ноги', x: 57.8, y: 60.5 },
  ],
  back: [
    { group: 'Спина', x: 50, y: 31.5 },
    { group: 'Плечи', x: 33.8, y: 24.8 },
    { group: 'Плечи', x: 66.2, y: 24.8 },
    { group: 'Руки', x: 31.2, y: 35.2 },
    { group: 'Руки', x: 68.8, y: 35.2 },
    { group: 'Ноги', x: 43.2, y: 52.4 },
    { group: 'Ноги', x: 56.8, y: 52.4 },
  ],
};

const frontImg = require('../../assets/refs/anatomy-front.jpg');
const backImg = require('../../assets/refs/anatomy-back.jpg');

export function MuscleMapRN({ muscles }: { muscles: string[] }) {
  const [view, setView] = useState<ViewMode>('front');
  const [selected, setSelected] = useState<string | null>(null);

  const lit = (g: string) => (GROUPS[g] ?? []).some((h) => muscles.includes(h));
  const pick = (g: string) => {
    setSelected((cur) => (cur === g ? null : g));
    if (g === 'Спина') setView('back');
    else if (g === 'Грудь') setView('front');
  };

  return (
    <Glass style={s.card}>
      <View style={s.top}>
        <View style={s.seg}>
          {(['front', 'back'] as const).map((v) => {
            const on = view === v;
            return (
              <Press key={v} label={v === 'front' ? 'Перед' : 'Зад'} onPress={() => setView(v)} style={[s.segBtn, on && s.segBtnOn]}>
                <T medium={on} style={{ fontSize: 12, color: on ? '#070707' : c.secondary }}>{v === 'front' ? 'Перед' : 'Зад'}</T>
              </Press>
            );
          })}
        </View>
        <T numberOfLines={1} style={{ flex: 1, textAlign: 'right', color: c.muted, fontSize: 11.5 }}>
          {muscles.length ? muscles.join(' · ') : 'приоритеты не заданы'}
        </T>
      </View>

      <View style={s.plateWrap}>
        <Animated.View key={view} entering={FadeIn.duration(260)} exiting={FadeOut.duration(180)} style={StyleSheet.absoluteFill}>
          <Image source={view === 'front' ? frontImg : backImg} style={s.plate} resizeMode="cover" />
        </Animated.View>
        {MARKERS[view].map((m, i) => {
          const isLit = lit(m.group);
          const isSel = selected === m.group;
          return (
            <Press
              key={`${view}-${m.group}-${i}`}
              label={m.group}
              onPress={() => pick(m.group)}
              style={[s.markerHit, { left: `${m.x}%`, top: `${m.y}%` }]}
            >
              <View style={[s.markerDot, isLit && s.markerLit, isSel && s.markerSel]} />
            </Press>
          );
        })}
      </View>

      {selected && (
        <T style={{ textAlign: 'center', fontSize: 12.5, color: c.secondary }}>
          <T medium style={{ color: c.text }}>{selected}: </T>
          {(GROUPS[selected] ?? []).join(' · ')}
        </T>
      )}

      <View style={s.pills}>
        {Object.keys(GROUPS).map((g) => {
          const isSel = selected === g;
          const isLit = lit(g);
          return (
            <Press
              key={g}
              label={g}
              onPress={() => pick(g)}
              style={[s.pill, isLit && s.pillLit, isSel && s.pillSel]}
            >
              <T medium={isSel || isLit} style={{ fontSize: 12, color: isSel ? '#070707' : isLit ? c.text : c.muted }}>{g}</T>
            </Press>
          );
        })}
      </View>
    </Glass>
  );
}

const s = StyleSheet.create({
  card: { padding: 18, gap: 14, borderRadius: radius.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seg: { flexDirection: 'row', borderWidth: 1, borderColor: c.line, borderRadius: 999, padding: 3, backgroundColor: 'rgba(255,255,255,0.03)' },
  segBtn: { borderRadius: 999, paddingHorizontal: 13, paddingVertical: 6 },
  segBtnOn: { backgroundColor: c.text },
  plateWrap: { alignSelf: 'center', width: 230, height: 345, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: c.line, backgroundColor: '#0c0c0c' },
  plate: { width: '100%', height: '100%' },
  markerHit: { position: 'absolute', width: 28, height: 28, marginLeft: -14, marginTop: -14, alignItems: 'center', justifyContent: 'center' },
  markerDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: 'rgba(244,244,242,0.75)', backgroundColor: 'rgba(7,7,7,0.75)' },
  markerLit: { width: 12, height: 12, borderRadius: 6, borderColor: c.text, backgroundColor: c.text },
  markerSel: { width: 14, height: 14, borderRadius: 7, borderColor: '#070707', backgroundColor: c.text },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  pill: { borderWidth: 1, borderColor: c.line, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  pillLit: { borderColor: 'rgba(244,244,242,0.45)', backgroundColor: 'rgba(255,255,255,0.09)' },
  pillSel: { borderColor: c.text, backgroundColor: c.text },
});
