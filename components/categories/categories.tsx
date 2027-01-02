import { rights } from "@/components/transactions/rights";
import { getMembers } from "@/lib/members-data";
import type { Category } from "@/lib/transactions";
import { CategoryList } from "./category-list";

/** Isi halaman Kategori. Dibaca di server supaya tombol yang pasti ditolak tidak ikut tampil. */
export async function Categories({ categories }: { categories: Category[] }) {
  return <CategoryList categories={categories} canManage={rights(await getMembers()).settings} />;
}
