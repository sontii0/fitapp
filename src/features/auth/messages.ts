// Понятные русские сообщения вместо технических ошибок Supabase.
import { isNetworkError } from '../../lib/supabase';

type E = { message?: string; code?: string; status?: number; name?: string } | null | undefined;

export function authErrorMessage(e: E): { message: string; code: string } {
  const code = e?.code ?? '';
  const msg = (e?.message ?? '').toLowerCase();
  if (isNetworkError(e)) return { code: 'network', message: 'Нет соединения с сервером. Проверьте интернет и попробуйте ещё раз.' };
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) return { code: 'invalid_credentials', message: 'Неверная почта или пароль.' };
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) return { code: 'email_not_confirmed', message: 'Почта ещё не подтверждена. Откройте письмо со ссылкой подтверждения.' };
  if (code === 'user_already_exists' || msg.includes('already registered')) return { code: 'user_already_exists', message: 'Этот email уже зарегистрирован. Попробуйте войти.' };
  if (code === 'weak_password' || msg.includes('password should')) return { code: 'weak_password', message: 'Пароль слишком простой. Используйте минимум 8 символов, буквы и цифры.' };
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || e?.status === 429)
    return { code: 'rate_limit', message: 'Слишком много попыток. Подождите минуту и повторите.' };
  if (code === 'signup_disabled') return { code: code, message: 'Регистрация сейчас отключена.' };
  if (code === 'validation_failed' || msg.includes('invalid email')) return { code: 'invalid_email', message: 'Проверьте адрес электронной почты.' };
  return { code: code || 'unknown', message: 'Не удалось выполнить действие. Попробуйте ещё раз позже.' };
}

export function profileErrorMessage(e: unknown): string {
  if (isNetworkError(e)) return 'Нет соединения. Данные сохранены на устройстве — повторите, когда появится интернет.';
  return 'Не удалось сохранить профиль. Попробуйте ещё раз.';
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const validateEmail = (v: string) => {
  const t = v.trim();
  if (!t) return 'Введите email';
  return EMAIL_RE.test(t) && t.length <= 254 ? null : 'Проверьте адрес электронной почты';
};
export const validatePassword = (v: string) => {
  if (!v) return 'Введите пароль';
  if (v.length < 8) return 'Минимум 8 символов';
  if (v.length > 72) return 'Максимум 72 символа';
  if (!/[A-Za-zА-Яа-яЁё]/.test(v) || !/\d/.test(v)) return 'Добавьте буквы и хотя бы одну цифру';
  return null;
};
