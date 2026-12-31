import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon, type IconName } from "@/components/ui/icon";

export const metadata: Metadata = { title: "Transaksi" };

// Belum jalan: bukan tombol, jadi tidak bisa ditekan atau difokus.
const ACTIONS: [label: string, icon: IconName, circle: string][] = [
  ["Tambah", "add", "bg-lavender"],
  ["Scan", "document_scanner", "bg-lavender"],
  ["Laporan", "bar_chart", "bg-blue"],
  ["Transfer", "swap_horiz", "bg-blue"],
];

export default function Transaksi() {
  return (
    <PageBody>
      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold">Catat transaksi</h2>
            <Badge>Segera hadir</Badge>
          </div>
          <ul className="grid grid-cols-4 gap-2">
            {ACTIONS.map(([label, icon, circle]) => (
              <li key={label} className="flex min-w-0 flex-col items-center gap-2 text-center">
                <span className={`flex size-12 items-center justify-center rounded-full ${circle}`}>
                  <Icon name={icon} />
                </span>
                <span className="text-xs font-medium">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </Card>
      <EmptyState icon="receipt_long" title="Belum ada transaksi" description="Semua uang masuk dan keluar bakal tercatat di sini." />
    </PageBody>
  );
}
