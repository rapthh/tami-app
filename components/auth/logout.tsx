"use client";

import { useState } from "react";
import { sessionRemoved } from "@/lib/auth-logic";
import { browserAuth } from "@/lib/supabase/browser";
import { MenuRow } from "../menu-row";
import { BottomSheet } from "../ui/bottom-sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { FormAlert } from "../ui/form-alert";
import { setSigningOutHere } from "./session-guard";

export function Logout() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // Sesi di perangkat sudah hilang, tapi server belum sempat dikasih tahu (DESIGN.md 7.9).
  const [gone, setGone] = useState(false);
  const [offlineTries, setOfflineTries] = useState(0);

  const close = () => {
    if (!busy) setOpen(false);
  };

  async function logout() {
    setBusy(true);
    setFailed(false);
    const auth = browserAuth();
    setSigningOutHere(true);
    const error = await auth.signOut({ scope: "local" }).then((result) => result.error, () => true);
    // Muat ulang penuh, supaya halaman yang tersimpan di memori ikut hilang.
    if (!error) return window.location.replace("/masuk");
    const removed = await auth.getSession().then(sessionRemoved, () => false);
    setBusy(false);
    if (removed) return setGone(true);
    setSigningOutHere(false);
    setFailed(true);
  }

  // Satu-satunya jalan keluar sesudah sesi hilang; tidak pernah balik ke Profil seolah masih login.
  function leave() {
    if (busy) return;
    // Saat offline, pindah halaman cuma menampilkan halaman error browser.
    if (!navigator.onLine) return setOfflineTries((tries) => tries + 1);
    setBusy(true);
    window.location.replace("/masuk");
  }

  return (
    <>
      {/* 1024 ke atas: card "Sesi akun" seperti desain profil. */}
      <Card className="hidden lg:flex">
        <h2 className="font-display text-base font-semibold">Sesi akun</h2>
        <p className="text-sm text-muted">Keluar dari akun di perangkat ini. Semua catatan kamu tetap tersimpan.</p>
        <Button
          variant="destructive"
          icon="logout"
          fullWidth
          onClick={() => {
            setFailed(false);
            setOpen(true);
          }}
        >
          Keluar dari akun
        </Button>
      </Card>
      <Card padding="p-0" className="lg:hidden">
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            setOpen(true);
          }}
          className="flex min-h-18 w-full scroll-mb-24 cursor-pointer items-center gap-4 rounded-card p-4 text-left transition-colors duration-(--dur-press) ease-out hover:bg-bg focus-visible:-outline-offset-2 active:bg-lavender"
        >
          <MenuRow icon="logout" title="Keluar" description="Keluar dari akun di perangkat ini" />
        </button>
      </Card>
      <BottomSheet
        open={open}
        onClose={gone ? leave : close}
        dirty={busy}
        center
        title={gone ? "Kamu udah keluar di sini" : "Keluar dari TAMI?"}
        focusTitle={gone}
        footer={
          gone ? (
            <Button fullWidth loading={busy} onClick={leave}>
              Ke halaman Masuk
            </Button>
          ) : (
            <div className="flex flex-col gap-2">
              <Button variant="destructive" fullWidth loading={busy} onClick={logout}>
                Ya, keluar
              </Button>
              <Button variant="secondary" fullWidth onClick={close}>
                Batal
              </Button>
            </div>
          )
        }
      >
        {gone ? (
          <>
            {/* key: ketukan berikutnya memunculkan dan memfokus pesannya lagi. */}
            {offlineTries > 0 && (
              <FormAlert key={offlineTries}>Internet masih putus. Sambungin dulu, lalu coba lagi.</FormAlert>
            )}
            <p className="text-sm">
              Sesi di perangkat ini sudah dihapus. Server belum sempat dikasih tahu karena koneksinya bermasalah.
            </p>
          </>
        ) : (
          <>
            {failed && <FormAlert>Belum berhasil keluar. Cek internet kamu, lalu coba lagi.</FormAlert>}
            <p className="text-sm">Buat lihat catatan kamu lagi di perangkat ini, kamu perlu masuk ulang.</p>
          </>
        )}
      </BottomSheet>
    </>
  );
}
