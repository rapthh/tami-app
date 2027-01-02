"use client";

import { useEffect, useRef } from "react";

/** Baris daftar yang bisa ditekan (DESIGN.md 10.4, 11.2). */
export const ROW = "flex min-h-18 w-full items-center gap-4 p-4";
const TAPPABLE = "cursor-pointer text-left transition-colors duration-(--dur-press) ease-out focus-visible:-outline-offset-2";
export const PRESSABLE = `${TAPPABLE} hover:bg-bg active:bg-lavender`;
/** Di atas warna jenis akun (10.2): lavender dan bg tidak kelihatan di Card e-wallet. */
export const PRESSABLE_TINTED = `${TAPPABLE} hover:bg-ink/5 active:bg-ink/10`;

/**
 * Fokus sesudah elemennya benar-benar ada (baris bisa baru muncul sesudah disimpan, dipulihkan, atau ganti bulan).
 * Isi `.current` dengan id berurutan menurut prioritas. `wait`: jangan dulu, daftarnya masih diganti.
 */
export function useFocusNext(wait = false) {
  const next = useRef<string[]>(undefined);
  useEffect(() => {
    if (wait || !next.current) return;
    for (const id of next.current) {
      const element = document.getElementById(id);
      // Yang disembunyikan susunan lain (HP atau desktop) dilewati.
      if (!element?.getClientRects().length) continue;
      next.current = undefined;
      element.focus();
      element.scrollIntoView({ block: "nearest" });
      return;
    }
  });
  return next;
}
