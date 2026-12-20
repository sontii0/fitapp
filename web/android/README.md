# FitApp — Android-обёртка (универсальный APK)

Тонкая WebView-оболочка: весь продукт (Next.js + PostgreSQL) живёт на сервере,
приложение открывает его на весь экран в фирменных чёрных цветах.

**Один APK на все устройства.** В приложении нет нативного кода — только WebView,
поэтому отделять `armeabi-v7a` и `arm64-v8a` не нужно: собранный APK универсален
и ставится на 32- и 64-битные устройства.

## Что нужно для сборки

1. Публичный HTTPS-адрес задеплоенного приложения (бэкенд с базой обязан быть
   доступен из интернета — APK без него покажет ошибку сети).
2. JDK 17 и Android SDK (platform-34 + build-tools) — для локальной сборки.
   В GitHub Actions всё ставится автоматически (см. `.github/workflows/apk.yml`).

## Сборка в GitHub Actions (рекомендуется)

1. Задайте адрес: Settings → Secrets and variables → Actions → Variables →
   `APP_URL = https://ваш-домен`.
2. Actions → «Build universal APK» → Run workflow (или push тега `apk-v1.0.0`).
3. Заберите `FitApp-universal-APK` из Artifacts запуска.
4. Перекиньте `.apk` на телефон и установите (разрешить установку из
   неизвестных источников). Debug-подпись уже внутри — ничего подписывать не надо.

## Локальная сборка

```bash
# нужен установленный Android SDK (ANDROID_HOME) и JDK 17
FITAPP_URL=https://ваш-домен gradle -p android assembleDebug
# результат: android/app/build/outputs/apk/debug/app-debug.apk
```

## Для Google Play (позже)

Debug-подпись для стора не подойдёт: создайте keystore, добавьте signingConfigs
в `app/build.gradle` и соберите `assembleRelease`. Пакет приложения —
`com.fitapp.app` (при публикации сменить суффикс `.debug` уже убран для release).

## Следующий шаг — TWA вместо WebView (опционально)

Если захотите адресную строку скрыть полностью и делегировать обновления браузеру,
замените обёртку на Trusted Web Activity через Bubblewrap и добавьте на домен
`.well-known/assetlinks.json`. Код продукта при этом не меняется.
