"use client";

import { useTransition } from "react";
import { PageBody } from "@/components/page";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [retrying, startRetry] = useTransition();

  return (
    <PageBody>
      <EmptyState
        error
        title="Halaman gagal dibuka"
        description="Cek koneksi kamu, lalu coba lagi."
        action={
          <Button loading={retrying} onClick={() => startRetry(reset)}>
            Coba lagi
          </Button>
        }
      />
    </PageBody>
  );
}
