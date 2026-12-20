"use client";

import { useEffect } from "react";

// Регистрируем service worker только в продакшене, чтобы не мешать разработке.
export function PwaRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    // В APK статика уже лежит внутри приложения — service worker там не нужен.
    if (process.env.NEXT_PUBLIC_LOCAL_DATA === "1") return;
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* offline-first — приятное дополнение, а не требование */
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);
  return null;
}
