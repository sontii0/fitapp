# FitApp — как получить универсальный APK (armeabi-v7a + arm64-v8a)

> Важно: в текущей песочнице (Next.js web-рантайм) Android-бинарники **собрать нельзя** —
> нет JDK/Android SDK/Gradle. Поэтому ниже — готовые файлы, которые собирают настоящий APK
> одной командой у вас локально **или** в GitHub Actions (готовый файл-артефакт).

Ветка с RN-приложением: `premium-web-fullstack` (корень ветки = исходный Expo-проект + `web/`).

## Вариант A — GitHub Actions (ничего ставить не надо, APK скачаете из GitHub)

Файл `.github/workflows/build-apk.yml` уже запушен в ветку. Он делает:
`npm ci` → `expo prebuild` → gradle `assembleRelease` → универсальный `app-release.apk`
(по умолчанию один APK со всеми ABI, включая `armeabi-v7a` и `arm64-v8a`) → артефакт `fitapp-universal-apk`.

1. Откройте https://github.com/sontii0/fitapp/actions
2. Выберите workflow **«Build universal APK»** → **Run workflow** → ветка `premium-web-fullstack` → Run.
3. По завершении (30–60 мин) откройте запуск → внизу **Artifacts** → скачайте `fitapp-universal-apk.zip` → внутри `app-release.apk`.
4. Установка на телефон: `adb install app-release.apk` или передайте файл и разрешите установку из неизвестных источников.

## Вариант B — локально одной командой (нужны Node 22, JDK 17, Android SDK)

```bash
bash apk-build/build-apk-local.sh        # из этого комплекта, или:
git clone -b premium-web-fullstack https://github.com/sontii0/fitapp.git && cd fitapp
npm ci
CI=1 npx expo prebuild --platform android --no-install
# подпись (один раз):
keytool -genkeypair -keystore release.keystore -alias fitapp -keyalg RSA -keysize 2048 -validity 10000 -storepass fitapp123 -keypass fitapp123 -dname "CN=FitApp,O=FitApp,C=RU"
export MYAPP_RELEASE_STORE_FILE=$PWD/release.keystore MYAPP_RELEASE_KEY_ALIAS=fitapp MYAPP_RELEASE_STORE_PASSWORD=fitapp123 MYAPP_RELEASE_KEY_PASSWORD=fitapp123
cd android && chmod +x gradlew && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

## Вариант C — EAS (облачная сборка, нужен бесплатный аккаунт Expo)

```bash
git clone -b premium-web-fullstack https://github.com/sontii0/fitapp.git && cd fitapp
npm ci && npm i -g eas-cli && eas login
cp apk-build/eas.json eas.json   # профиль production → android.buildType=apk (универсальный)
eas build --platform android --profile production
```

## Что входит в этот комплект файлов (apk-build/)

| Файл | Куда положить в RN-репо | Зачем |
|---|---|---|
| `eas.json` | корень (заменить) | профиль `production` со сборкой APK |
| `build-apk.yml` | `.github/workflows/build-apk.yml` | CI-сборка универсального APK артефактом |
| `build-apk-local.sh` | `scripts/build-apk-local.sh` | локальная сборка одной командой |
| `notifications.ts` | `src/data/notifications.ts` | хранилище уведомлений + настройки категорий (AsyncStorage) |
| `notifications-screen.tsx` | `src/app/notifications.tsx` | рабочий экран уведомлений (категории, прочитанность, бейдж, удаление, deep-link, настройки) |
| `patch-index.py` | запустить в корне RN-репо | колокольчик на Главной открывает `/notifications` и показывает счётчик непрочитанных |

## Проверка универсальности APK

```bash
"$ANDROID_HOME/build-tools/"*/aapt dump badging app-release.apk | grep native-code
# ожидаем: native-code: 'armeabi-v7a' 'arm64-v8a' ('x86' 'x86_64')
```

## Чек-лист перед релизом APK

- [ ] Установка и первый запуск без крэшей
- [ ] Splash со скульптурой → онбординг → главная
- [ ] Навигация 5 вкладок, колокольчик → экран уведомлений (бейдж, чтение, удаление, настройки)
- [ ] Программа Full Body → «Начать тренировку» → запись подходов → таймер отдыха → завершение → запись в историю
- [ ] Питание: добавление/удаление, КБЖУ считаются
- [ ] Прогресс: история, вес, рекорды, награды
- [ ] AI-тренер отвечает по контексту
- [ ] Данные переживают перезапуск (AsyncStorage)
- [ ] Нет падений при офлайн (данные локальные)
