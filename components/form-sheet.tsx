"use client";

import { useEffect, useRef, useState } from "react";
import type { Shortage } from "@/lib/balance";
import { BottomSheet } from "./ui/bottom-sheet";
import { Button } from "./ui/button";
import { FormAlert } from "./ui/form-alert";

const NETWORK = "Nggak bisa nyambung. Cek internet kamu, lalu coba lagi.";
const FAILED = "Ada yang nggak beres di kami. Coba lagi sebentar lagi, ya.";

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
    if (result !== "ok") return messages[result] ?? FAILED;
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
  archive?: {
    label: string;
    title: string;
    body: React.ReactNode;
    /** Kembalikan pesan error; kalau berhasil, pemanggilnya yang menutup sheet. */
    run: () => Promise<string | undefined>;
  };
  /** Isinya bukan form yang bisa disimpan (belum ada akun): tanpa footer. */
  noFooter?: boolean;
  children: React.ReactNode;
};

/** Satu sheet untuk Tambah, Ubah, Arsipkan, dan Buang isian (DESIGN.md 10.6). Di-mount ulang tiap dibuka. */
export function FormSheet({ open, onClose, onClosed, title, formId, form, failure, busy, dirty, submitLabel, archive, noFooter, children }: Props) {
  const [view, setView] = useState<"form" | "discard" | "archive">("form");
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string>();
  const saving = busy || archiving;

  // Kembali dari konfirmasi: fokus ke dalam sheet lagi (radio atau tombol tutup, supaya keyboard HP tidak muncul).
  const wasConfirming = useRef(false);
  const backAt = useRef(0);
  useEffect(() => {
    if (view !== "form") wasConfirming.current = true;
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
    if (view !== "form") return setView("form");
    if (dirty) return setView("discard");
    onClose();
  };

  // key: tombol tidak boleh dipakai ulang antar tampilan (klik "Batal" bisa berubah jadi submit).
  const footer = (
    <div key={view} className="flex flex-col gap-2">
      {view === "form" && (
        <>
          <Button
            type="submit"
            form={formId}
            fullWidth
            loading={busy}
            // Ketuk ganda "Lanjut ngisi": ketukan kedua jatuh di tombol ini, jangan sampai menyimpan.
            onClick={(event) => {
              if (Date.now() - backAt.current < 500) event.preventDefault();
            }}
          >
            {submitLabel}
          </Button>
          {archive && (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                if (saving) return;
                setArchiveError(undefined);
                setView("archive");
              }}
            >
              {archive.label}
            </Button>
          )}
        </>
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
      open={open}
      onClose={close}
      onClosed={onClosed}
      // Geser, latar, dan Escape: tidak menutup form terisi, konfirmasi buang, atau saat menyimpan.
      dirty={saving || view === "discard" || (view === "form" && dirty)}
      title={view === "form" ? title : view === "discard" ? "Buang isian ini?" : archive!.title}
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
