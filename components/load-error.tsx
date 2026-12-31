"use client";

import { useTransition } from "react";
import { Button } from "./ui/button";
import { EmptyState } from "./ui/empty-state";

/** Isi error.tsx (DESIGN.md 5.1), dipakai halaman aplikasi dan layar akun. */
export function LoadError({ retry }: { retry: () => void }) {
  const [retrying, startRetry] = useTransition();

  return (
    <EmptyState
      error
      title="Halaman gagal dibuka"
      description="Cek koneksi kamu, lalu coba lagi."
      action={
        <Button loading={retrying} onClick={() => startRetry(retry)}>
          Coba lagi
        </Button>
      }
    />
  );
}
