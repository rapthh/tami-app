"use client";

// Total saldo di header. Layout yang membacanya tidak ikut dibaca ulang saat pindah menu, jadi:
// (1) halaman berkartu saldo mengirim totalnya sendiri, dan (2) data dibaca ulang di latar.
import { createContext, useContext, useEffect, useLayoutEffect, useRef } from "react";
import { refreshAll, syncTotal } from "@/lib/accounts-actions";
import { Button } from "./ui/button";

/** Diisi Screen: menerima total dari halaman yang sedang tampil. */
export const TotalContext = createContext<(total: number) => void>(() => {});

/** Ditaruh di halaman yang punya kartu saldo, supaya header dan kartunya dari bacaan data yang sama. */
export function HeaderTotal({ value }: { value: number }) {
  const publish = useContext(TotalContext);
  useLayoutEffect(() => publish(value), [publish, value]);
  return null;
}

/** Angka utama dan chip yang ditentukan halaman. `text`: undefined = sedang memuat, null = gagal dibaca. */
export type Figure = { text?: string | null; chip?: string };

/** Diisi Screen; halaman memakainya lewat HeaderFigure. */
export const FigureContext = createContext<(figure: Figure | null) => void>(() => {});

/** Ditaruh di halaman yang angka headernya bukan total saldo (bulan terpilih, jumlah kategori). */
export function HeaderFigure({ text, chip }: Figure) {
  const publish = useContext(FigureContext);
  useLayoutEffect(() => {
    publish({ text, chip });
    return () => publish(null);
  }, [publish, text, chip]);
  return null;
}

/** Berapa kali tombol Catat di lingkaran saldo ditekan sejak halaman ini dibuka. Sheet-nya milik Beranda. */
export const CatatContext = createContext(0);

/** Diisi Screen: sama dengan menekan tombol Catat di header. */
export const CatatTriggerContext = createContext<() => void>(() => {});

/** Tombol "Tambah transaksi" di hero Beranda desktop. */
export function CatatButton() {
  const catat = useContext(CatatTriggerContext);
  return (
    <Button variant="secondary" icon="add" onClick={catat}>
      Tambah transaksi
    </Button>
  );
}

/** Diisi Screen: mematikan tombol Catat. */
export const CatatOffContext = createContext<(off: boolean) => void>(() => {});

/** Ditaruh di halaman gagal: di situ tidak ada sheet yang bisa dibuka, jadi tombol Catat dinonaktifkan. */
export function CatatOff() {
  const setOff = useContext(CatatOffContext);
  useLayoutEffect(() => {
    setOff(true);
    return () => setOff(false);
  }, [setOff]);
  return null;
}

const WITH_TOTAL = ["/", "/lainnya"];
/** Jeda paling sedikit antar baca ulang penuh saat kembali ke tab. */
const REFRESH_MS = 30_000;

/** Cocokkan saat pindah menu atau kembali ke tab, karena data bisa berubah dari tab atau perangkat lain. */
export function useFreshTotal(pathname: string, total: number | null) {
  const previous = useRef(pathname);
  const shown = useRef(total);
  const readAt = useRef(0);
  useLayoutEffect(() => {
    shown.current = total;
  }, [total]);
  useEffect(() => {
    readAt.current = Date.now();
  }, []);
  useEffect(() => {
    let last = 0;
    function sync(returned: boolean) {
      // Sheet terbuka: jangan ganti isi di bawahnya. Offline: tidak ada yang bisa dibaca.
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      if (document.querySelector("dialog[open]") || Date.now() - last < 1000) return; // focus dan visibilitychange berpasangan
      last = Date.now();
      // Kembali ke tab: transaksi, goals, dan izin juga bisa berubah, bukan cuma total.
      if (returned && last - readAt.current >= REFRESH_MS) {
        readAt.current = last;
        refreshAll().catch(() => {});
        return;
      }
      if (WITH_TOTAL.includes(pathname)) syncTotal(shown.current).catch(() => {});
    }
    // Muat pertama sudah segar. setTimeout: tunggu total dari halaman baru (HeaderTotal) masuk dulu.
    if (previous.current !== pathname) {
      previous.current = pathname;
      setTimeout(() => sync(false));
    }
    const onReturn = () => sync(true);
    window.addEventListener("focus", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      window.removeEventListener("focus", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [pathname]);
}
