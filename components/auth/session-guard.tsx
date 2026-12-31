"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect } from "react";
import { sessionOwner } from "@/lib/auth-logic";
import { browserAuth } from "@/lib/supabase/browser";
import { supabaseEnv } from "@/lib/supabase/env";

// Hidup selama tab hidup; kosong lagi hanya sesudah muat ulang penuh.
let owner: string | null = null;
let signingOutHere = false;

/** Tab yang menekan "Ya, keluar" mengurus perpindahannya sendiri (DESIGN.md 7.9). */
export function setSigningOutHere(value: boolean) {
  signingOutHere = value;
}

function check() {
  if (!supabaseEnv || signingOutHere) return;
  const name = `sb-${new URL(supabaseEnv.url).hostname.split(".")[0]}-auth-token`;
  const before = owner;
  owner = sessionOwner(document.cookie, name);
  if (!before || owner === before) return;
  // Sembunyikan seketika, lalu muat ulang penuh supaya halaman di cache router ikut terbuang.
  document.documentElement.style.display = "none";
  window.location.reload();
}

/**
 * Sesi hilang atau ganti pemilik (biasanya dari tab lain): isi tab ini tidak boleh tampil lagi.
 * Menu yang sudah di-prefetch tidak lewat proxy.ts, jadi penjagaannya di sini. Data tetap dijaga database.
 */
export function SessionGuard() {
  const pathname = usePathname();
  // Layout effect: selesai sebelum layar digambar, jadi halaman dari cache tidak sempat terlihat.
  useLayoutEffect(check, [pathname]);

  useEffect(() => {
    if (!supabaseEnv) return;
    // Kabar langsung dari tab lain.
    const { data } = browserAuth().onAuthStateChange(() => check());
    // Jaring kalau cookie hilang atau ganti tanpa kabar.
    const timer = setInterval(check, 1000);
    const events = ["focus", "pageshow", "visibilitychange"];
    events.forEach((event) => window.addEventListener(event, check));
    return () => {
      data.subscription.unsubscribe();
      clearInterval(timer);
      events.forEach((event) => window.removeEventListener(event, check));
    };
  }, []);

  return null;
}
