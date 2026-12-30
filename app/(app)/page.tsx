import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/page";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Beranda" };

export default function Beranda() {
  return (
    <>
      <PageHeader title="Beranda" />
      <PageBody>
        <EmptyState icon="home" title="Masih kosong nih" description="Ringkasan uang kamu nanti muncul di sini." />
      </PageBody>
    </>
  );
}
