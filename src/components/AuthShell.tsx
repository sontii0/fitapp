import MCI from '@expo/vector-icons/MaterialCommunityIcons';
import { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c } from '../theme';
import { T } from '../ui';
import { Screen, useContentWidth } from './Screen';

/** Общая оболочка экранов входа и регистрации: фон, логотип, заголовок, прокрутка с учётом клавиатуры. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const w = useContentWidth();
  const insets = useSafeAreaInsets();
  const enter = (i: number) => FadeInDown.delay(80 + i * 90).duration(600).easing(Easing.out(Easing.cubic));
  return (
    <Screen artOpacity={0.35}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={{ width: w, alignSelf: 'center', paddingHorizontal: 22, paddingTop: insets.top + 28, paddingBottom: insets.bottom + 32, gap: 28, flexGrow: 1 }}>
          <Animated.View entering={enter(0)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <MCI name="spa" size={30} color={c.lime} />
            <T medium style={{ fontSize: 22, letterSpacing: 0.5 }}>FitApp</T>
          </Animated.View>
          <Animated.View entering={enter(1)} style={{ gap: 6, marginTop: 24 }}>
            <T style={{ fontSize: w * 0.095, lineHeight: w * 0.115 }}>{title}</T>
            <T style={{ color: c.muted, fontSize: 17 }}>{subtitle}</T>
          </Animated.View>
          <Animated.View entering={enter(2)} style={{ gap: 16 }}>{children}</Animated.View>
          <View style={{ flex: 1 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
