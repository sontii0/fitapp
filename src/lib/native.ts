// Мост к Android-оболочке. В браузере методы тихо ничего не делают
// (вибрация — через стандартный navigator.vibrate, если он есть).
declare global {
  interface Window {
    FitAppNative?: { keepScreenOn(on: boolean): void; haptic(ms: number): void };
    __fitappBack?: () => boolean;
  }
}

/** Короткий тактильный отклик. */
export function haptic(ms = 14) {
  try {
    if (window.FitAppNative) window.FitAppNative.haptic(ms);
    else navigator.vibrate?.(ms);
  } catch {
    /* вибрация недоступна — не страшно */
  }
}

/** Не давать экрану гаснуть (во время тренировки). */
export function keepAwake(on: boolean) {
  try {
    window.FitAppNative?.keepScreenOn(on);
  } catch {
    /* вне приложения ничего не делаем */
  }
}
