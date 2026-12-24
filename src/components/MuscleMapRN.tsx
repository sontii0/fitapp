import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { buildPlan } from '../data/exercises';
import { DAYS, GROUPS, useProfile } from '../profile';
import { c, radius } from '../theme';
import { Glass, Press, T } from '../ui';
import { IMG, Side, bounds, camera, headsOn, shapes, sideFor, sideHas, toPath } from './muscleShapes';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Античная бронза: читается на сером мраморе и не спорит с монохромным интерфейсом.
const FILL = '#B8763F', RIM = '#F6CFA4';
const PLATE_W = 230, PLATE_H = 345, LIMIT = 3;
const EASE = Easing.bezier(0.22, 1, 0.36, 1);

type Focus = { group: string; head?: string } | null;

const MARKERS: Record<Side, Array<{ group: string; x: number; y: number }>> = {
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

const groupOf = (head: string) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(head)) as string;

/** Подсветка одной части мышц: мягкая заливка, три слоя контурного свечения и разовый импульс. */
function Muscle({ d, selected, preview, pulse, still }: { d: string; selected: boolean; preview: boolean; pulse: number; still: boolean }) {
  const level = useSharedValue(0);
  const wave = useSharedValue(1);
  useEffect(() => {
    level.value = withTiming(selected ? 1 : preview ? 0.42 : 0, { duration: still ? 0 : 380, easing: EASE });
  }, [selected, preview, still, level]);
  useEffect(() => {
    if (!pulse || still) return;
    wave.value = 0;
    wave.value = withTiming(1, { duration: 750, easing: Easing.out(Easing.cubic) });
  }, [pulse, still, wave]);

  const fill = useAnimatedProps(() => ({ fillOpacity: 0.55 * level.value }));
  const halo = useAnimatedProps(() => ({ strokeOpacity: 0.16 * level.value }));
  const glow = useAnimatedProps(() => ({ strokeOpacity: 0.34 * level.value }));
  const rim = useAnimatedProps(() => ({ strokeOpacity: 0.95 * level.value }));
  const impulse = useAnimatedProps(() => ({ strokeOpacity: 0.7 * (1 - wave.value), strokeWidth: 4 + 30 * wave.value }));

  return (
    <>
      <AnimatedPath d={d} fill="none" stroke={RIM} animatedProps={impulse} />
      <AnimatedPath d={d} fill="none" stroke={RIM} strokeWidth={14} strokeLinejoin="round" animatedProps={halo} />
      <AnimatedPath d={d} fill={FILL} animatedProps={fill} />
      <AnimatedPath d={d} fill="none" stroke={RIM} strokeWidth={6.5} strokeLinejoin="round" animatedProps={glow} />
      <AnimatedPath d={d} fill="none" stroke={RIM} strokeWidth={2.2} strokeLinejoin="round" animatedProps={rim} />
    </>
  );
}

export function MuscleMapRN({ muscles }: { muscles: string[] }) {
  const { profile, save } = useProfile();
  const still = useReducedMotion();
  const [view, setView] = useState<Side>('front');
  const [focus, setFocus] = useState<Focus>(null);
  const [draft, setDraft] = useState<string[] | null>(null); // несохранённый выбор
  const [pulse, setPulse] = useState<{ head: string; n: number }>({ head: '', n: 0 });
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);

  const chosen = draft ?? muscles;
  const dirty = !!draft && (draft.length !== muscles.length || draft.some((m) => !muscles.includes(m)));
  useEffect(() => { setDraft(null); }, [muscles]);

  // камера: либо выбранная часть, либо вся группа
  const zoomHeads = focus ? (focus.head ? [focus.head] : GROUPS[focus.group].filter((h) => sideHas(view, h))) : [];
  const cam = camera(bounds(view, zoomHeads), PLATE_W, PLATE_H);
  const tx = useSharedValue(0), ty = useSharedValue(0), sc = useSharedValue(1), dots = useSharedValue(1);
  useEffect(() => {
    const t = { duration: still ? 0 : 620, easing: EASE };
    tx.value = withTiming(cam.tx, t);
    ty.value = withTiming(cam.ty, t);
    sc.value = withTiming(cam.s, t);
    dots.value = withTiming(focus ? 0 : 1, { duration: still ? 0 : 220 });
  }, [cam.tx, cam.ty, cam.s, focus, still, tx, ty, sc, dots]);
  const cameraStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: sc.value }] }));
  const dotsStyle = useAnimatedStyle(() => ({ opacity: dots.value }));

  const overview = () => { setFocus(null); setHint(''); };

  const changeView = (v: Side) => {
    setView(v);
    setHint('');
    setPulse((p) => ({ head: '', n: p.n })); // импульс только в момент выбора, не при смене стороны
    if (!focus) return;
    if (focus.head && sideHas(v, focus.head)) return;
    setFocus(GROUPS[focus.group].some((h) => sideHas(v, h)) ? { group: focus.group } : null);
  };

  const pickGroup = (g: string) => {
    setHint('');
    setPulse((p) => ({ head: '', n: p.n }));
    if (focus?.group === g && !focus.head) return setFocus(null);
    const fits = GROUPS[g].some((h) => sideHas(view, h));
    setView(g === 'Спина' ? 'back' : g === 'Грудь' ? 'front' : fits ? view : view === 'front' ? 'back' : 'front');
    setFocus({ group: g });
  };

  // Первый тап выбирает и приближает; повторный по той же мышце снимает выбор и возвращает общий план.
  const pickHead = (head: string) => {
    setHint('');
    setView(sideFor(head, view));
    const selected = chosen.includes(head);
    if (selected && focus?.head === head) {
      setDraft(chosen.filter((m) => m !== head));
      setFocus(null);
      return;
    }
    setFocus({ group: groupOf(head), head });
    if (selected) return;
    if (chosen.length >= LIMIT) return setHint('Уже выбраны три части. Чтобы заменить, нажмите на выбранную дважды.');
    setDraft([...chosen, head]);
    setPulse((p) => ({ head, n: p.n + 1 }));
  };

  const apply = async () => {
    if (!profile || !draft || busy) return;
    setBusy(true);
    try { await save({ ...profile, muscles: draft }); setFocus(null); setHint(''); }
    catch { setHint('Не удалось сохранить. Попробуйте ещё раз.'); }
    finally { setBusy(false); }
  };

  const preview = dirty && profile ? buildPlan({ ...profile, muscles: chosen }).days : null;
  const lit = (g: string) => GROUPS[g].some((h) => chosen.includes(h));

  return (
    <Glass style={s.card}>
      <View style={s.top}>
        <View style={s.seg}>
          {(['front', 'back'] as const).map((v) => {
            const on = view === v;
            return (
              <Press key={v} label={v === 'front' ? 'Перед' : 'Зад'} onPress={() => changeView(v)} style={[s.segBtn, on && s.segBtnOn]}>
                <T medium={on} style={{ fontSize: 12, color: on ? '#070707' : c.secondary }}>{v === 'front' ? 'Перед' : 'Зад'}</T>
              </Press>
            );
          })}
        </View>
        <T numberOfLines={2} style={{ flex: 1, textAlign: 'right', color: c.muted, fontSize: 11.5 }}>
          {chosen.length ? chosen.join(' · ') : 'приоритеты не заданы'}
        </T>
      </View>

      <View style={s.plateWrap}>
        <Animated.View style={[s.stage, cameraStyle]}>
          <Animated.View key={view} entering={FadeIn.duration(260)} exiting={FadeOut.duration(180)} style={StyleSheet.absoluteFill}>
            {/* resizeMethod="scale": Android не уменьшает картинку при декодировании, поэтому при приближении она остаётся чёткой */}
            <Image source={view === 'front' ? frontImg : backImg} style={s.plate} resizeMode="cover" resizeMethod="scale" />
            <Svg width={PLATE_W} height={PLATE_H} viewBox={`0 0 ${IMG.w} ${IMG.h}`} style={StyleSheet.absoluteFill}>
              <Rect x={0} y={0} width={IMG.w} height={IMG.h} fill="#000" fillOpacity={0.001} onPress={overview} />
              {headsOn(view).map((h) => shapes(view, h).map((pts, i) => (
                <Muscle key={`${h}-${i}`} d={toPath(pts)} selected={chosen.includes(h)} still={still}
                  preview={!!focus && (focus.head ? focus.head === h : focus.group === groupOf(h))}
                  pulse={pulse.head === h ? pulse.n : 0} />
              )))}
              {headsOn(view).map((h) => shapes(view, h).map((pts, i) => (
                <Path key={`hit-${h}-${i}`} d={toPath(pts)} fill="#000" fillOpacity={0.001} onPress={() => pickHead(h)} />
              )))}
            </Svg>
          </Animated.View>
        </Animated.View>

        <Animated.View pointerEvents={focus ? 'none' : 'box-none'} style={[StyleSheet.absoluteFill, dotsStyle]}>
          {MARKERS[view].map((m, i) => (
            <Press key={`${view}-${m.group}-${i}`} label={m.group} onPress={() => pickGroup(m.group)}
              style={[s.markerHit, { left: `${m.x}%`, top: `${m.y}%` }]}>
              <View style={[s.markerDot, lit(m.group) && s.markerLit]} />
            </Press>
          ))}
        </Animated.View>

        {focus && (
          <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)} style={s.back}>
            <Press label="Общий план" onPress={overview} style={s.backBtn}>
              <T style={{ fontSize: 11.5 }}>Общий план</T>
            </Press>
          </Animated.View>
        )}
      </View>

      {focus && (
        <View style={s.pills}>
          {GROUPS[focus.group].map((h) => {
            const on = chosen.includes(h);
            return (
              <Press key={h} label={h} onPress={() => pickHead(h)} style={[s.pill, on && s.headOn, focus.head === h && s.headFocus]}>
                <T medium={on} style={{ fontSize: 12, color: on ? c.text : c.muted }}>{h}</T>
              </Press>
            );
          })}
        </View>
      )}

      {!!hint && <T style={{ textAlign: 'center', fontSize: 12, color: c.secondary }}>{hint}</T>}

      <View style={s.pills}>
        {Object.keys(GROUPS).map((g) => {
          const isSel = focus?.group === g;
          return (
            <Press key={g} label={g} onPress={() => pickGroup(g)} style={[s.pill, lit(g) && s.pillLit, isSel && s.pillSel]}>
              <T medium={isSel || lit(g)} style={{ fontSize: 12, color: isSel ? '#070707' : lit(g) ? c.text : c.muted }}>{g}</T>
            </Press>
          );
        })}
      </View>

      {preview && (
        <View style={s.preview}>
          <T medium style={{ fontSize: 14 }}>Новая программа</T>
          {preview.map((d) => (
            <T key={d.day} style={{ fontSize: 12.5, color: c.secondary }}>{DAYS[d.day]}: {d.focus} ({d.exercises.length} упр.)</T>
          ))}
          <T style={{ fontSize: 12, color: c.muted }}>Текущая программа не изменится, пока вы не примените новую.</T>
          <View style={s.actions}>
            <Press label="Применить" onPress={apply} style={s.apply}><T medium style={{ fontSize: 13, color: '#070707' }}>Применить</T></Press>
            <Press label="Отменить" onPress={() => { setDraft(null); overview(); }} style={s.pill}><T style={{ fontSize: 13 }}>Отменить</T></Press>
          </View>
        </View>
      )}
    </Glass>
  );
}

const s = StyleSheet.create({
  card: { padding: 18, gap: 14, borderRadius: radius.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  seg: { flexDirection: 'row', borderWidth: 1, borderColor: c.line, borderRadius: 999, padding: 3, backgroundColor: 'rgba(255,255,255,0.03)' },
  segBtn: { borderRadius: 999, paddingHorizontal: 13, paddingVertical: 6 },
  segBtnOn: { backgroundColor: c.text },
  plateWrap: { alignSelf: 'center', width: PLATE_W, height: PLATE_H, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: c.line, backgroundColor: '#0c0c0c' },
  stage: { width: PLATE_W, height: PLATE_H },
  plate: { width: PLATE_W, height: PLATE_H },
  markerHit: { position: 'absolute', width: 28, height: 28, marginLeft: -14, marginTop: -14, alignItems: 'center', justifyContent: 'center' },
  markerDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: 'rgba(244,244,242,0.75)', backgroundColor: 'rgba(7,7,7,0.75)' },
  markerLit: { width: 12, height: 12, borderRadius: 6, borderColor: RIM, backgroundColor: FILL },
  back: { position: 'absolute', right: 8, top: 8 },
  backBtn: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: c.line, backgroundColor: 'rgba(7,7,7,0.8)' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  pill: { borderWidth: 1, borderColor: c.line, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 5 },
  pillLit: { borderColor: 'rgba(244,244,242,0.45)', backgroundColor: 'rgba(255,255,255,0.09)' },
  pillSel: { borderColor: c.text, backgroundColor: c.text },
  headOn: { borderColor: RIM, backgroundColor: 'rgba(184,118,63,0.35)' },
  headFocus: { borderColor: c.text },
  preview: { gap: 6, borderTopWidth: 1, borderColor: c.line, paddingTop: 12 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4, alignItems: 'center' },
  apply: { backgroundColor: c.text, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
});
