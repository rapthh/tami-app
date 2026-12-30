"use client";

import { useEffect } from "react";

/**
 * Tombol back bisa memulihkan halaman dari memori browser (bfcache) tanpa lewat proxy.ts, misalnya sesudah keluar.
 * Muat ulang supaya status login diperiksa lagi.
 */
export function ReloadOnRestore() {
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
  return null;
}
