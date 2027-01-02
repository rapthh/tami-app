import type { Metadata } from "next";
import Link from "next/link";
import { MenuRow } from "@/components/menu-row";
import { PageBody } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";

export const metadata: Metadata = { title: "Pengaturan" };

/** Acuan pengaturan_space. Yang sudah jalan baru kategori; urusan space menyusul. */
export default function Pengaturan() {
  return (
    <PageBody>
      <Card padding="p-0">
        <ul className="divide-y divide-lavender">
          <li>
            <Link href="/lainnya/kategori" prefetch={true} className="flex min-h-18 items-center gap-4 rounded-t-card p-4 transition-colors duration-(--dur-press) ease-out hover:bg-bg focus-visible:-outline-offset-2 active:bg-lavender">
              <MenuRow icon="category" title="Kelola kategori" description="Tambah, ubah nama, atau arsipkan kategori transaksi" />
              <span className="flex text-muted">
                <Icon name="chevron_right" />
              </span>
            </Link>
          </li>
          <li className="flex min-h-18 items-center gap-4 p-4">
            <MenuRow icon="workspaces" tone="blue" title="Nama dan kepemilikan space" description="Ganti nama, serah-terima, keluar, atau hapus space" />
            <Badge>Segera hadir</Badge>
          </li>
        </ul>
      </Card>
    </PageBody>
  );
}
