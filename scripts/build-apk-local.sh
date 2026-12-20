#!/usr/bin/env bash
# FitApp — сборка УНИВЕРСАЛЬНОГО APK (armeabi-v7a + arm64-v8a) на вашей машине.
# Требования: Node.js 22+, JDK 17+, Android SDK (ANDROID_HOME), ~10 ГБ свободного места.
set -euo pipefail

BRANCH="${BRANCH:-premium-web-fullstack}"
REPO="https://github.com/sontii0/fitapp.git"

echo "== 1. Клонируем ветку с RN-приложением =="
rm -rf fitapp-build
git clone --depth 1 --branch "$BRANCH" "$REPO" fitapp-build
cd fitapp-build

echo "== 2. Зависимости =="
npm ci --no-audit --no-fund

echo "== 3. Выберите способ сборки =="
echo "   A) EAS (облако, нужен аккаунт Expo):  npm i -g eas-cli && eas login && eas build -p android -e production"
echo "   B) Локальный gradle (ниже) — универсальный APK без разделения по ABI"

echo "== 4. Генерация нативного android-проекта =="
CI=1 EXPO_NO_TELEMETRY=1 npx expo prebuild --platform android --no-install

cd android
chmod +x gradlew

echo "== 5. Релизная подпись (локальный throwaway-кейстор) =="
if [ ! -f ../release.keystore ]; then
  keytool -genkeypair -v -keystore ../release.keystore -alias fitapp \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass fitapp123 -keypass fitapp123 -dname "CN=FitApp, OU=Mobile, O=FitApp, C=RU"
fi
export MYAPP_RELEASE_STORE_FILE="$PWD/../release.keystore"
export MYAPP_RELEASE_KEY_ALIAS=fitapp
export MYAPP_RELEASE_STORE_PASSWORD=fitapp123
export MYAPP_RELEASE_KEY_PASSWORD=fitapp123

echo "== 6. Сборка =="
./gradlew assembleRelease --no-daemon

APK="app/build/outputs/apk/release/app-release.apk"
echo
echo "ГОТОВО: $PWD/$APK"
ls -la "$APK"
echo "Содержимое ABI (должно быть armeabi-v7a и arm64-v8a):"
"$ANDROID_HOME/build-tools/"*/aapt dump badging "$APK" | grep native-code || true
