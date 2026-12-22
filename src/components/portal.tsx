"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

/** Выносит overlay за transformed-контейнер экрана: fixed не привязывается к нему. */
export function Portal({ children }: { children: ReactNode }) {
  // На сервере портала нет, в браузере он появляется без дополнительного render-фазы.
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  if (!mounted) return null;
  return createPortal(children, document.body);
}
