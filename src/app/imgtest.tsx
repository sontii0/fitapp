// Временный экран диагностики: какие способы показа картинки работают на Android. Будет удалён.
import { BlurTargetView } from 'expo-blur';
import { ComponentRef, ReactNode, useRef } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Sisyphus } from '../art/Sisyphus';
import { useSharedValue } from 'react-native-reanimated';

const src = require('../../assets/art/sis_base.jpg');
const Box = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={{ height: 112, borderWidth: 1, borderColor: '#D4F56A', marginBottom: 6, flexDirection: 'row', alignItems: 'center' }}>
    <Text style={{ color: '#fff', width: 150, fontSize: 12 }}>{label}</Text>{children}
  </View>
);
export default function ImgTest() {
  const r1 = useRef<ComponentRef<typeof View>>(null), r2 = useRef<ComponentRef<typeof View>>(null), scroll = useSharedValue(0);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#070707' }} contentContainerStyle={{ padding: 12, paddingTop: 40 }}>
      <Box label="1 Image"><Image source={src} style={{ width: 90, height: 100 }} /></Box>
      <Box label="2 Animated.Image"><Animated.Image source={src} style={{ width: 90, height: 100 }} /></Box>
      <Box label="3 Animated.Image entering"><Animated.Image source={src} entering={FadeIn.duration(500)} style={{ width: 90, height: 100 }} /></Box>
      <Box label="4 Image in BlurTargetView"><BlurTargetView ref={r1} style={{ width: 90, height: 100 }}><Image source={src} style={{ width: 90, height: 100 }} /></BlurTargetView></Box>
      <Box label="5 Anim.Image entering in BlurTargetView"><BlurTargetView ref={r2} style={{ width: 90, height: 100 }}><Animated.Image source={src} entering={FadeIn.duration(500)} style={{ width: 90, height: 100 }} /></BlurTargetView></Box>
      <Box label="6 Sisyphus component"><View style={{ width: 160, height: 100 }}><Sisyphus w={150} top={-120} scroll={scroll} /></View></Box>
    </ScrollView>
  );
}
