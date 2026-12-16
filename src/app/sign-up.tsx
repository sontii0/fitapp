import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AuthShell } from '../components/AuthShell';
import { PrimaryButton, SecondaryButton, TextButton } from '../components/Button';
import { ErrorText, TextField, type InputRef } from '../components/Field';
import { useAuth } from '../features/auth/AuthProvider';
import { validateEmail, validatePassword } from '../features/auth/messages';
import { useCooldown } from '../features/auth/useCooldown';
import { c } from '../theme';
import { T } from '../ui';

export default function SignUp() {
  const router = useRouter();
  const { signUp, resendConfirmation } = useAuth();
  const pass = useRef<InputRef>(null);
  const confirm = useRef<InputRef>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [errs, setErrs] = useState<{ email?: string; password?: string; repeat?: string }>({});
  const [formError, setFormError] = useState<{ message: string; code: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [info, setInfo] = useState('');
  const [cooldown, startCooldown] = useCooldown(60);

  const submit = async () => {
    const e = {
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
      repeat: repeat !== password ? 'Пароли не совпадают' : undefined,
    };
    setErrs(e); setFormError(null);
    if (e.email || e.password || e.repeat) return;
    setBusy(true);
    const r = await signUp(email, password);
    setBusy(false);
    if (!r.ok) { setFormError(r); return; }
    if (r.needsConfirmation) { setSentTo(email.trim().toLowerCase()); startCooldown(); }
    // Если подтверждение почты отключено, сессия уже создана — маршрутизация перейдёт к анкете автоматически.
  };
  const resend = async () => {
    if (!sentTo) return;
    const r = await resendConfirmation(sentTo);
    if (r.ok) { startCooldown(); setInfo('Письмо отправлено повторно.'); setFormError(null); } else setFormError(r);
  };

  if (sentTo) {
    return (
      <AuthShell title="Проверь почту" subtitle="Осталось подтвердить адрес электронной почты">
        <Animated.View entering={FadeIn.duration(400)} style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Ionicons name="mail-unread-outline" size={34} color={c.lime} />
            <T style={{ flex: 1, color: '#BDBDBB' }}>Мы отправили ссылку на <T medium>{sentTo}</T>. Откройте её на этом устройстве — и вы войдёте автоматически.</T>
          </View>
          {!!info && <T style={{ color: c.lime, fontSize: 14 }}>{info}</T>}
          <ErrorText>{formError?.message}</ErrorText>
          <SecondaryButton label={cooldown > 0 ? `Отправить повторно (${cooldown})` : 'Отправить письмо повторно'} onPress={resend} disabled={cooldown > 0} />
          <TextButton label="Уже подтвердили? Войти" onPress={() => router.replace('/sign-in')} color={c.text} />
          <TextButton label="Изменить email" onPress={() => { setSentTo(null); setInfo(''); }} />
        </Animated.View>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Создай аккаунт" subtitle="Это займёт пару минут — затем настроим программу под тебя">
      <TextField label="Email" value={email} onChangeText={setEmail} error={errs.email} placeholder="name@example.com" autoCapitalize="none" autoCorrect={false}
        keyboardType="email-address" inputMode="email" autoComplete="email" textContentType="emailAddress" returnKeyType="next" onSubmitEditing={() => pass.current?.focus()} />
      <TextField label="Пароль" inputRef={pass} value={password} onChangeText={setPassword} error={errs.password} placeholder="Минимум 8 символов, буквы и цифры" passwordToggle
        autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" returnKeyType="next" onSubmitEditing={() => confirm.current?.focus()} />
      <TextField label="Повторите пароль" inputRef={confirm} value={repeat} onChangeText={setRepeat} error={errs.repeat} placeholder="Ещё раз" passwordToggle
        autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={submit} />
      <ErrorText>{formError?.message}</ErrorText>
      {formError?.code === 'user_already_exists' && <TextButton label="Войти в существующий аккаунт" onPress={() => router.replace('/sign-in')} color={c.lime} />}
      <View style={{ marginTop: 4 }}><PrimaryButton label="Создать аккаунт" onPress={submit} loading={busy} /></View>
      <TextButton label="Уже есть аккаунт? Войти" onPress={() => router.replace('/sign-in')} color={c.text} />
    </AuthShell>
  );
}
