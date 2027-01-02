import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { MenuRow } from "@/components/menu-row";
import { PageBody } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { initials } from "@/lib/format";
import { sessionUser } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lainnya" };

type Row = [title: string, description: string, icon: IconName, href: string, soon?: boolean];

// Semua menu desktop yang tidak ada di navbar HP, plus Kategori. `soon`: halamannya masih "Segera hadir".
const GROUPS: { title: string; rows: Row[] }[] = [
  {
    title: "Kelola keuangan",
    rows: [
      ["My Wallet", "Bank, e-wallet, sama dompet tunai", "account_balance_wallet", "/lainnya/wallet"],
      ["Kategori", "Kelompok uang masuk dan keluar", "category", "/lainnya/kategori"],
      ["Analytics", "Cek arus kas dan kategori", "bar_chart", "/lainnya/analytics"],
      ["Notifikasi", "Pengingat dan aktivitas anggota", "notifications", "/lainnya/notifikasi"],
      ["Import", "Masukin file mutasi", "upload_file", "/lainnya/import", true],
    ],
  },
  {
    title: "Space",
    rows: [
      ["My Spaces", "Pindah atau bikin space baru", "workspaces", "/lainnya/spaces"],
      ["Anggota", "Atur akses pasangan atau grup", "group", "/lainnya/anggota"],
      ["Pengaturan", "Kategori dan urusan space", "settings", "/lainnya/pengaturan"],
    ],
  },
];

const TONES = ["lavender", "blue", "line"] as const;

export default async function Lainnya() {
  const user = await sessionUser();
  if (!user) redirect("/masuk");

  return (
    <PageBody>
      <Card href="/lainnya/profil">
        <span className="flex items-center gap-4">
          <span className="sr-only">Profil:</span>
          <Avatar initials={initials(user.name, user.email)} size="card" />
          <span className="min-w-0 flex-1">
            {user.name && <span className="block truncate font-display text-lg font-semibold">{user.name}</span>}
            <span className="block truncate text-sm text-muted">{user.email}</span>
            <span className="block text-xs text-muted">Nama, password, dan keluar</span>
          </span>
          <span className="flex text-muted">
            <Icon name="chevron_right" />
          </span>
        </span>
      </Card>
      {GROUPS.map((group) => (
        <section key={group.title} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-muted">{group.title}</h2>
          <Card padding="p-0">
            <ul className="divide-y divide-lavender">
              {group.rows.map(([title, description, icon, href, soon], i) => (
                <li key={title} className="group/row">
                  <Link
                    href={href}
                    prefetch={true}
                    className="flex min-h-18 items-center gap-4 p-4 transition-colors duration-(--dur-press) ease-out group-first/row:rounded-t-card group-last/row:rounded-b-card hover:bg-bg focus-visible:-outline-offset-2 active:bg-lavender"
                  >
                    <MenuRow icon={icon} tone={TONES[i % TONES.length]} title={title} description={description} />
                    {soon && <Badge>Segera hadir</Badge>}
                    <span className="flex text-muted">
                      <Icon name="chevron_right" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ))}
    </PageBody>
  );
}
