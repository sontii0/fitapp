# FitApp

Expo (React Native) + Supabase. Настройка бэкенда — `docs/SUPABASE_SETUP.md`.

```
npm ci
cp .env.example .env     # заполнить ключи Supabase
npx expo start
npm test                 # типы + логика + SQL (RLS) + сценарии приложения
```

Структура: `src/app` — экраны (Expo Router, защищённые маршруты), `src/features/auth` и `src/features/profile` — авторизация и профиль,
`src/components` — UI-компоненты, `supabase/` — миграции и SQL-тесты.
