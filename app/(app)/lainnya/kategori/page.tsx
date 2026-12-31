import type { Metadata } from "next";
import { Categories } from "@/components/categories/categories";
import { HeaderFigure } from "@/components/header-total";
import { PageBody } from "@/components/page";
import { getCategories } from "@/lib/transactions-data";

export const metadata: Metadata = { title: "Kategori" };

export default async function Kategori() {
  // Gagal dibaca: error.tsx, jangan sampai tampil "Nggak ada kategori".
  const categories = await getCategories();
  if (!categories) throw new Error("Gagal membaca kategori");

  return (
    <PageBody>
      <HeaderFigure text={String(categories.filter((category) => !category.archived_at).length)} />
      <Categories categories={categories} />
    </PageBody>
  );
}
