"use client";

import { useEffect, useRef, useState } from "react";
import type { Shortage } from "@/lib/balance";
import { BottomSheet } from "./ui/bottom-sheet";
import { Button } from "./ui/button";
import { FormAlert } from "./ui/form-alert";

const NETWORK = "Nggak bisa nyambung. Cek internet kamu, lalu coba lagi.";
const FAILED = "Ada yang nggak beres di kami. Coba lagi sebentar lagi, ya.";
const CLOSED = "Dompet di transaksi ini milik orang yang udah keluar dari space, jadi nggak bisa diubah lagi.";
const LEFT = "Kamu udah bukan anggota space ini, jadi nggak ada yang disimpan. Muat ulang, ya.";
const DENIED = "Kamu belum diizinin buat ini. Minta ke owner space-nya.";

/** Jalankan server action; kembalikan pesan error, atau undefined kalau berhasil. `short`: teks saldo kurang. */
export async function run(
  action: () => Promise<string | Shortage>,
  messages: Record<string, string> = {},
  short?: (shortage: Shortage) => string,
) {
  if (!navigator.onLine) return NETWORK;
  try {
    const result = await action();
    if (typeof result !== "string") return short?.(result) ?? FAILED;
    if (result !== "ok") return messages[result] ?? (result === "denied" ? DENIED : result === "closed" ? CLOSED : result === "space" ? LEFT : FAILED);
  } catch (error) {
    // fetch yang tidak sampai melempar TypeError.
    return error instanceof TypeError ? NETWORK : FAILED;
  }
}

type Props = {
  open: boolean;
  onClose: () => void;
  onClosed: () => void;
  title: string;
  formId: string;
  /** Dari useAuthForm. */
  form: React.ComponentProps<"form">;
  failure?: string;
  /** Form sedang menyimpan. */
  busy: boolean;
  dirty: boolean;
  submitLabel: string;
  /** Ada isinya: sheet dibuka di tampilan baca dulu, form muncul sesudah menekan "Ubah". */
  detail?: { title: string; editLabel?: string; body: React.ReactNode };
  archive?: {
    label: string;
    title: string;
    body: React.ReactNode;
    /** Kembalikan pesan error; kalau berhasil, pemanggilnya yang menutup sheet. */
    run: () => Promise<string | undefined>;
  };
  /** Isinya bukan form yang bisa disimpan (belum ada akun): tanpa footer. */
  noFooter?: boolean;
  /** Dialog di tengah, bukan panel samping. */
  center?: boolean;
  children: React.ReactNode;
};

/** Satu sheet untuk Tambah, Ubah, Arsipkan, dan Buang isian (DESIGN.md 10.6). Di-mount ulang tiap dibuka. */
export function FormSheet({ open, onClose, onClosed, title, formId, form, failure, busy, dirty, submitLabel, detail, archive, noFooter, center, children }: Props) {
  const [view, setView] = useState<"detail" | "form" | "discard" | "archive">(detail ? "detail" : "form");
  // Batal arsip kembali ke tampilan asalnya.
  const [archiveFrom, setArchiveFrom] = useState<"detail" | "form">("form");
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string>();
  const saving = busy || archiving;

  // Kembali dari konfirmasi: fokus ke dalam sheet lagi (radio atau tombol tutup, supaya keyboard HP tidak muncul).
  const wasConfirming = useRef(false);
  const backAt = useRef(0);
  useEffect(() => {
    if (view === "discard" || view === "archive" || view === "detail") wasConfirming.current = true;
    else if (wasConfirming.current) {
      backAt.current = Date.now();
      const element = document.getElementById(formId);
      const target = element?.querySelector<HTMLElement>("input:checked") ?? element?.closest("dialog")?.querySelector<HTMLElement>("[data-sheet-close]");
      target?.focus();
    }
  }, [view, formId]);

  async function confirmArchive() {
    if (archiving) return;
    setArchiving(true);
    setArchiveError(undefined);
    const error = await archive!.run();
    // Sukses: tetap loading sampai sheet tertutup.
    if (!error) return;
    setArchiving(false);
    setArchiveError(error);
  }

  const close = () => {
    if (saving) return;
    if (view === "archive") return setView(archiveFrom);
    if (view === "discard") return setView("form");
    if (view === "detail") return onClose();
    if (dirty) return setView("discard");
    onClose();
  };

  const askArchive = (from: "detail" | "form") => {
    if (saving) return;
    setArchiveError(undefined);
    setArchiveFrom(from);
    setView("archive");
  };

  // key: tombol tidak boleh dipakai ulang antar tampilan (klik "Batal" bisa berubah jadi submit).
  const footer = (
    <div key={view} className={`flex flex-col gap-2 ${view === "form" ? "lg:flex-row-reverse" : ""}`}>
      {view === "form" && (
        <>
          <Button
            type="submit"
            form={formId}
            fullWidth
            className="lg:w-auto"
            loading={busy}
            // Ketuk ganda "Lanjut ngisi": ketukan kedua jatuh di tombol ini, jangan sampai menyimpan.
            onClick={(event) => {
              if (Date.now() - backAt.current < 500) event.preventDefault();
            }}
          >
            {submitLabel}
          </Button>
          <div className="hidden lg:block">
            <Button variant="secondary" onClick={close}>
              Batal
            </Button>
          </div>
          {archive && (
            <Button variant="secondary" fullWidth className="lg:mr-auto lg:w-auto" onClick={() => askArchive("form")}>
              {archive.label}
            </Button>
          )}
        </>
      )}
      {view === "detail" && (
        // 1024 ke atas: Ubah di kanan, Arsipkan di kiri.
        <div className="flex w-full flex-col gap-2 lg:flex-row-reverse lg:justify-between">
          {detail!.editLabel && (
            <Button fullWidth className="lg:ml-auto lg:w-auto" onClick={() => setView("form")}>
              {detail!.editLabel}
            </Button>
          )}
          {archive && (
            <Button variant="secondary" fullWidth className="lg:mr-auto lg:w-auto" onClick={() => askArchive("detail")}>
              {archive.label}
            </Button>
          )}
        </div>
      )}
      {view === "discard" && (
        <>
          <Button variant="destructive" fullWidth onClick={onClose}>
            Ya, buang
          </Button>
          <Button variant="secondary" fullWidth onClick={() => setView("form")}>
            Lanjut ngisi
          </Button>
        </>
      )}
      {view === "archive" && (
        <>
          <Button variant="destructive" fullWidth loading={archiving} onClick={confirmArchive}>
            Ya, arsipkan
          </Button>
          <Button variant="secondary" fullWidth onClick={close}>
            Batal
          </Button>
        </>
      )}
    </div>
  );

  return (
    <BottomSheet
      center={center}
      open={open}
      onClose={close}
      onClosed={onClosed}
      // Geser, latar, dan Escape: tidak menutup form terisi, konfirmasi buang, atau saat menyimpan.
      dirty={saving || view === "discard" || (view === "form" && dirty)}
      title={view === "form" ? title : view === "detail" ? detail!.title : view === "discard" ? "Buang isian ini?" : archive!.title}
      focusTitle={view !== "form"}
      footer={noFooter && view === "form" ? undefined : footer}
    >
      {view === "form" && (
        <>
          {failure && <FormAlert>{failure}</FormAlert>}
          <form id={formId} {...form} className="flex flex-col gap-4">
            {children}
          </form>
        </>
      )}
      {view === "detail" && detail!.body}
      {view === "discard" && <p className="text-sm">Yang barusan kamu isi belum disimpan.</p>}
      {view === "archive" && (
        <>
          {archiveError && <FormAlert>{archiveError}</FormAlert>}
          <div className="flex flex-col gap-2 text-sm wrap-anywhere">{archive!.body}</div>
        </>
      )}
    </BottomSheet>
  );
}
