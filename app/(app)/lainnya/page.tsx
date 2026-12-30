import type { Metadata } from "next";
import { PageBody, PageHeader } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";

export const metadata: Metadata = { title: "Lainnya" };

type Row = [title: string, description: string, icon: IconName];

const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: "Kelola keuangan",
    rows: [
      ["My Wallet", "Bank, e-wallet, sama dompet tunai", "account_balance_wallet"],
      ["Analytics", "Cek arus kas dan kategori", "bar_chart"],
      ["Import", "Masukin file mutasi", "upload_file"],
    ],
  },
  {
    title: "Space dan preferensi",
    rows: [
      ["My Spaces", "Pindah atau bikin space baru", "workspaces"],
      ["Members", "Atur akses pasangan atau grup", "group"],
      ["Settings", "Atur akun dan tampilan", "settings"],
    ],
  },
];

export default function Lainnya() {
  return (
    <>
      <PageHeader title="Lainnya" />
      <PageBody>
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">
          {GROUPS.map((group) => (
            <section key={group.title} className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-muted">{group.title}</h2>
              <Card padding="p-0">
                <ul className="divide-y divide-lavender">
                  {group.rows.map(([title, description, icon]) => (
                    <li key={title} className="flex min-h-18 items-center gap-4 p-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender">
                        <Icon name={icon} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{title}</p>
                        <p className="text-xs font-medium text-muted">{description}</p>
                      </div>
                      <Badge>Segera hadir</Badge>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </div>
      </PageBody>
    </>
  );
}
