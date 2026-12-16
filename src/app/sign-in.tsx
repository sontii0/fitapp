import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useRef } from 'react';
import { PrimaryButton, SecondaryButton, TextButton } from '../components/Button';
import { AuthShell } from '../components/AuthShell';
import { ErrorText, TextField, type InputRef } from '../components/Field';
import { useAuth } from '../features/auth/AuthProvider';
import { validateEmail } from '../features/auth/messages';
import { useCooldown } from '../features/auth/useCooldown';
import { c } from '../theme';
import { T } from '../ui';

export default function SignIn() {
  const router = useRouter();
  const { signIn, resendConfirmation } = useAuth();
  const pass = useRef<InputRef>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errs, setErrs] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<{ message: string; code: string } | null>(null);
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, startCooldown] = useCooldown(60);

  const submit = async () => {
    const e = { email: validateEmail(email) ?? undefined, password: password ? undefined : 'Введите пароль' };
    setErrs(e); setFormError(null); setInfo('');
    if (e.email || e.password) return;
    setBusy(true);
    const r = await signIn(email, password);
    setBusy(false);
    if (!r.ok) setFormError(r); // при успехе маршрутизация произойдёт автоматически
  };
  const resend = async () => {
    const r = await resendConfirmation(email);
    if (r.ok) { startCooldown(); setInfo('Письмо отправлено повторно. Проверьте почту.'); setFormError(null); } else setFormError(r);
  };

  return (
    <AuthShell title="С возвращением" subtitle="Войди, чтобы продолжить тренировки">
      <TextField label="Email" value={email} onChangeText={setEmail} error={errs.email} placeholder="name@example.com" autoCapitalize="none"
        autoCorrect={false} keyboardType="email-address" inputMode="email" autoComplete="email" textContentType="emailAddress"
        returnKeyType="next" onSubmitEditing={() => pass.current?.focus()} />
      <TextField label="Пароль" inputRef={pass} value={password} onChangeText={setPassword} error={errs.password} placeholder="Ваш пароль" passwordToggle
        autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
      <ErrorText>{formError?.message}</ErrorText>
      {!!info && <T style={{ color: c.lime, fontSize: 14 }}>{info}</T>}
      {formError?.code === 'email_not_confirmed' && (
        <SecondaryButton label={cooldown > 0 ? `Отправить письмо повторно (${cooldown})` : 'Отправить письмо повторно'} onPress={resend} disabled={cooldown > 0} />
      )}
      <View style={{ marginTop: 4 }}><PrimaryButton label="Войти" onPress={submit} loading={busy} /></View>
      <TextButton label="Нет аккаунта? Зарегистрироваться" onPress={() => router.replace('/sign-up')} color={c.text} />
    </AuthShell>
  );
}
