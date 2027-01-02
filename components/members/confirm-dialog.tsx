"use client";

import { useState } from "react";
import { BottomSheet } from "../ui/bottom-sheet";
import { Button } from "../ui/button";
import { FormAlert } from "../ui/form-alert";
import type { IconName } from "../ui/icon";

type Props = {
  open: boolean;
  title: string;
  confirmLabel: string;
  confirmIcon?: IconName;
  /** Kembalikan pesan error (dari `run`); undefined = berhasil, dialognya ditutup. */
  action: () => Promise<string | undefined>;
  onClose: () => void;
  onClosed?: () => void;
  children: React.ReactNode;
};

/** Konfirmasi di tengah layar (di HP dari bawah). Selama berjalan tidak bisa ditutup. */
export function ConfirmDialog({ open, title, confirmLabel, confirmIcon, action, onClose, onClosed, children }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const close = () => {
    if (busy) return;
    setError(undefined);
    onClose();
  };

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    const failed = await action();
    setBusy(false);
    if (failed) return setError(failed);
    onClose();
  }

  return (
    <BottomSheet
      center
      open={open}
      onClose={close}
      onClosed={onClosed}
      dirty={busy}
      title={title}
      footer={
        <div className="flex flex-col gap-2 md:flex-row md:justify-end">
          <Button variant="destructive" icon={confirmIcon} className="md:order-2" loading={busy} onClick={confirm}>
            {confirmLabel}
          </Button>
          <Button variant="secondary" onClick={close}>
            Batal
          </Button>
        </div>
      }
    >
      {error && <FormAlert>{error}</FormAlert>}
      {children}
    </BottomSheet>
  );
}

/** Satu butir "apa akibatnya" di dalam dialog. */
export function Consequence({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-tile border border-line/40 bg-bg p-4 text-sm">
      <p className="font-semibold">{title}</p>
      <p className="text-xs text-muted wrap-anywhere">{children}</p>
    </div>
  );
}
