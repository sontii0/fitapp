import Ionicons from '@expo/vector-icons/Ionicons';
import { ComponentRef, Ref, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import Animated, { FadeIn, interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { c, font } from '../theme';
import { T } from '../ui';

export type InputRef = ComponentRef<typeof TextInput>;

export const OptionalTag = () => (
  <View style={s.tag}><T style={{ color: c.muted, fontSize: 11 }}>необязательно</T></View>
);

export function FieldLabel({ label, optional }: { label: string; optional?: boolean }) {
  return (
    <View style={s.labelRow}>
      <T style={{ color: '#BDBDBB', fontSize: 14 }}>{label}</T>
      {optional && <OptionalTag />}
    </View>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <Animated.View entering={FadeIn.duration(180)} style={s.errRow} accessibilityLiveRegion="polite">
      <Ionicons name="alert-circle-outline" size={15} color={c.danger} />
      <T style={{ color: c.danger, fontSize: 13, flex: 1 }}>{children}</T>
    </Animated.View>
  );
}

type Props = Omit<TextInputProps, 'style' | 'ref'> & {
  label: string; error?: string | null; optional?: boolean; suffix?: string; inputRef?: Ref<InputRef>; passwordToggle?: boolean;
};

export function TextField({ label, error, optional, suffix, inputRef, passwordToggle, secureTextEntry, onFocus, onBlur, ...rest }: Props) {
  const focus = useSharedValue(0);
  const [hidden, setHidden] = useState(true);
  useEffect(() => () => { focus.value = 0; }, [focus]);
  const border = useAnimatedStyle(() => ({
    borderColor: interpolateColor(focus.value, [0, 1], ['rgba(255,255,255,0.12)', '#D4F56A']),
  }));
  const secure = passwordToggle ? hidden : secureTextEntry;
  return (
    <View style={{ gap: 6 }}>
      <FieldLabel label={label} optional={optional} />
      <Animated.View style={[s.box, border, !!error && { borderColor: c.danger }]}>
        <TextInput ref={inputRef} accessibilityLabel={label} placeholderTextColor="rgba(255,255,255,0.28)" selectionColor={c.lime}
          cursorColor={c.lime} secureTextEntry={secure} style={s.input}
          onFocus={(e) => { focus.value = withTiming(1, { duration: 180 }); onFocus?.(e); }}
          onBlur={(e) => { focus.value = withTiming(0, { duration: 180 }); onBlur?.(e); }} {...rest} />
        {!!suffix && <T style={{ color: c.muted }}>{suffix}</T>}
        {passwordToggle && (
          <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'Показать пароль' : 'Скрыть пароль'} hitSlop={10} onPress={() => setHidden((v) => !v)}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={22} color={c.muted} />
          </Pressable>
        )}
      </Animated.View>
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

const s = StyleSheet.create({
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tag: { borderWidth: 1, borderColor: c.line, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 1 },
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 56, borderRadius: 18, borderWidth: 1, backgroundColor: c.field, paddingHorizontal: 16 },
  input: { flex: 1, height: '100%', color: c.text, fontFamily: font.regular, fontSize: 18, padding: 0 },
  errRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
