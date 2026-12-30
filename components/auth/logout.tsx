"use client";

import { useState } from "react";
import { browserAuth } from "@/lib/supabase/browser";
import { MenuRow } from "../menu-row";
import { BottomSheet } from "../ui/bottom-sheet";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { FormAlert } from "../ui/form-alert";

export function Logout() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const close = () => {
    if (!busy) setOpen(false);
  };

  async function logout() {
    setBusy(true);
    setFailed(false);
    const error = await browserAuth()
      .signOut({ scope: "local" })
      .then((result) => result.error, () => true);
    // Muat ulang penuh, supaya halaman yang tersimpan di memori ikut hilang.
    if (!error) return window.location.replace("/masuk");
    setBusy(false);
    setFailed(true);
  }

  return (
    <>
      <Card padding="p-0">
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            setOpen(true);
          }}
          className="flex min-h-18 w-full cursor-pointer items-center gap-4 rounded-card p-4 text-left transition-colors duration-(--dur-press) ease-out hover:bg-bg focus-visible:-outline-offset-2 active:bg-lavender"
        >
          <MenuRow icon="logout" title="Keluar" description="Keluar dari akun di perangkat ini" />
        </button>
      </Card>
      <BottomSheet
        open={open}
        onClose={close}
        dirty={busy}
        title="Keluar dari TAMI?"
        footer={
          <div className="flex flex-col gap-2">
            <Button variant="destructive" fullWidth loading={busy} onClick={logout}>
              Ya, keluar
            </Button>
            <Button variant="secondary" fullWidth onClick={close}>
              Batal
            </Button>
          </div>
        }
      >
        {failed && <FormAlert>Belum berhasil keluar. Cek internet kamu, lalu coba lagi.</FormAlert>}
        <p className="text-sm">Buat lihat catatan kamu lagi di perangkat ini, kamu perlu masuk ulang.</p>
      </BottomSheet>
    </>
  );
}
