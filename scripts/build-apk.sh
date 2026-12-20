#!/usr/bin/env bash
# Сборка универсального APK FitApp.
#
# 1. Статический экспорт интерфейса в автономном режиме (данные на устройстве).
# 2. Копирование экспорта в ассеты Android-проекта.
# 3. Сборка APK через Gradle (нужны JDK 17, Android SDK и gradle в PATH).
#
# Использование:  bash scripts/build-apk.sh
# Результат:      android/app/build/outputs/apk/release/app-release.apk (с ключом подписи)
#                 или .../apk/debug/app-debug.apk (без ключа)
set -euo pipefail
cd "$(dirname "$0")/.."

# Серверные маршруты в статический экспорт не входят: на время сборки убираем их в сторону
# и гарантированно возвращаем обратно, даже если сборка упала.
STASH="$(mktemp -d)"
restore() {
  if [ -d "$STASH/api" ]; then mv "$STASH/api" src/app/api; fi
  rm -rf "$STASH"
}
trap restore EXIT
mv src/app/api "$STASH/api"

rm -rf out
BUILD_TARGET=apk NEXT_PUBLIC_LOCAL_DATA=1 npx next build

ASSETS=android/app/src/main/assets
rm -rf "$ASSETS/www"
mkdir -p "$ASSETS"
cp -r out "$ASSETS/www"
# Готовый APK для скачивания с сайта не должен попадать внутрь следующего APK
rm -rf "$ASSETS/www/download"
echo "web bundle: $(du -sh "$ASSETS/www" | cut -f1)"

if ! command -v gradle >/dev/null 2>&1; then
  echo "gradle не найден: веб-часть готова, APK соберите командой 'gradle -p android assembleRelease'"
  exit 0
fi

# Есть постоянный ключ — собираем подписанный release; нет — отладочный вариант.
if [ -f android/keystore/keystore.properties ]; then
  gradle -p android assembleRelease --console=plain
  ls -la android/app/build/outputs/apk/release/
else
  echo "ВНИМАНИЕ: ключа подписи нет (android/keystore) — собирается debug-вариант."
  gradle -p android assembleDebug --console=plain
  ls -la android/app/build/outputs/apk/debug/
fi
