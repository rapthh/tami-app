import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Transaksi" };

export default function Transaksi() {
  return (
    <PageBody>
      <EmptyState
        icon="receipt_long"
        title="Belum ada transaksi"
        description="Semua uang masuk dan keluar bakal tercatat di sini."
      />
    </PageBody>
  );
}
