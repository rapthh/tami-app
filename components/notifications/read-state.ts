"use client";

// Tanda sudah dibaca disimpan di perangkat ini saja.
import { useSyncExternalStore } from "react";

const KEY = "tami_read";
const EVENT = "tami-read";

const subscribe = (change: () => void) => {
  window.addEventListener(EVENT, change);
  window.addEventListener("storage", change);
  return () => {
    window.removeEventListener(EVENT, change);
    window.removeEventListener("storage", change);
  };
};
const snapshot = () => {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

/** null = belum tahu (render server), jadi jangan menandai apa pun sebagai baru. */
export function useRead() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  return raw === null ? null : new Set(raw.split("\n"));
}

export function markRead(ids: string[]) {
  try {
    const all = new Set([...snapshot().split("\n"), ...ids].filter(Boolean));
    // Cukup yang terbaru; yang lama sudah tidak muncul lagi.
    localStorage.setItem(KEY, [...all].slice(-200).join("\n"));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Penyimpanan diblokir: tandanya saja yang tidak menempel.
  }
}
