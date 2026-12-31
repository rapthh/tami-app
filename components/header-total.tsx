"use client";

// Total saldo di header. Layout yang membacanya tidak ikut dibaca ulang saat pindah menu, jadi:
// (1) halaman berkartu saldo mengirim totalnya sendiri, dan (2) data dibaca ulang di latar.
import { createContext, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { syncTotal } from "@/lib/accounts-actions";

/** Diisi Screen: menerima total dari halaman yang sedang tampil. */
export const TotalContext = createContext<(total: number) => void>(() => {});

/** Ditaruh di halaman yang punya kartu saldo, supaya header dan kartunya dari bacaan data yang sama. */
export function HeaderTotal({ value }: { value: number }) {
  const publish = useContext(TotalContext);
  useLayoutEffect(() => publish(value), [publish, value]);
  return null;
}

const WITH_TOTAL = ["/", "/lainnya", "/lainnya/wallet"];

/** Cocokkan saat pindah menu atau kembali ke tab, karena data bisa berubah dari tab atau perangkat lain. */
export function useFreshTotal(pathname: string, total: number | null) {
  const previous = useRef(pathname);
  const shown = useRef(total);
  useLayoutEffect(() => {
    shown.current = total;
  }, [total]);
  useEffect(() => {
    let last = 0;
    function sync() {
      // Sheet terbuka: jangan ganti isi di bawahnya. Offline: tidak ada yang bisa dibaca.
      if (!WITH_TOTAL.includes(pathname) || document.visibilityState !== "visible" || !navigator.onLine) return;
      if (document.querySelector("dialog[open]") || Date.now() - last < 1000) return; // focus dan visibilitychange berpasangan
      last = Date.now();
      syncTotal(shown.current).catch(() => {});
    }
    // Muat pertama sudah segar. setTimeout: tunggu total dari halaman baru (HeaderTotal) masuk dulu.
    if (previous.current !== pathname) {
      previous.current = pathname;
      setTimeout(sync);
    }
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [pathname]);
}
