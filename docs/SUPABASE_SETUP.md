# Настройка Supabase для FitApp

## 1. База данных
В Supabase → SQL Editor выполните по порядку:
1. `supabase/01_profiles.sql` (если ещё не выполнен)
2. `supabase/02_profile_onboarding.sql` — анкета, единицы, цели, RLS. Скрипт можно запускать повторно.

## 2. Авторизация (Authentication)
- **Providers → Email**: включён. «Confirm email» можно оставить включённым — приложение поддерживает оба режима.
- **URL Configuration → Redirect URLs**: добавьте `fitapp://**` (ссылка из письма подтверждения открывает приложение).
- Рекомендуется: минимальная длина пароля 8 (приложение требует 8 символов, буквы и цифры).

## 3. Ключи приложения
- Локально: скопируйте `.env.example` в `.env` и заполните (`npx expo start`).
- GitHub Actions: Settings → Secrets and variables → Actions → добавьте
  `EXPO_PUBLIC_SUPABASE_URL` и `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Без них сборка остановится с понятным сообщением.
- Ключи подставляются в бандл при сборке. Используйте только публичный anon/publishable ключ — защита данных обеспечивается RLS.

## 4. Проверка
`npm test` — типы, логика, SQL на настоящем Postgres (PGlite) и сценарии приложения.
