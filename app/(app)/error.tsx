"use client";

import { usePathname } from "next/navigation";
import { useTransition } from "react";
import { CatatOff } from "@/components/header-total";
import { Calendar } from "@/components/home/desktop";
import { LoadError } from "@/components/load-error";
import { PageBody } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { dateString } from "@/lib/transactions";

/** Beranda gagal dimuat (acuan beranda_error): kalender tetap ada, isinya minta dicoba lagi. */
function HomeError({ retry }: { retry: () => void }) {
  const [retrying, startRetry] = useTransition();
  return (
    <div className="xl:grid xl:grid-cols-[1fr_300px] xl:items-start xl:gap-4">
      <Card padding="p-6" className="items-start">
        <div role="alert" className="flex flex-col items-start gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-full bg-lavender text-expense-strong">
              <Icon name="error" />
            </span>
            <span className="rounded-full bg-blue px-4 py-1 text-xs font-medium">Koneksi terganggu</span>
          </div>
          <h2 className="font-display text-base font-semibold">Gagal memuat ringkasan Beranda</h2>
          <p className="max-w-md text-sm text-muted">Data dompet dan transaksi kamu belum berhasil diambil. Catatan kamu tetap aman, coba muat ulang sebentar lagi.</p>
        </div>
        <Button loading={retrying} onClick={() => startRetry(retry)}>
          Coba lagi
        </Button>
      </Card>
      <div className="hidden flex-col gap-4 xl:flex">
        <Calendar today={dateString(new Date(), "Asia/Jakarta")} rows={[]} />
        <div className="rounded-card bg-lavender p-4">
          <div className="rounded-tile bg-white p-2">
            <p className="text-sm font-semibold">Linimasa belum termuat</p>
            <p className="text-xs text-muted">Tekan Coba lagi buat ambil aktivitas hari ini.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// retry, bukan reset: isinya diambil ulang dari server.
export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const home = usePathname() === "/";
  return (
    <PageBody>
      <CatatOff />
      {home ? <HomeError retry={retry} /> : <LoadError retry={retry} />}
    </PageBody>
  );
}
