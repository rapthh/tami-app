import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Anggota" };

export default function Halaman() {
  return (
    <PageBody>
      <EmptyState icon="group" title="Anggota belum dibuka" description="Nanti kamu bisa undang dan atur akses anggota space." badge="Segera hadir" />
    </PageBody>
  );
}
