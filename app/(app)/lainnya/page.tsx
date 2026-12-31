import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logout } from "@/components/auth/logout";
import { Avatar } from "@/components/avatar";
import { MenuRow } from "@/components/menu-row";
import { PageBody } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { IconName } from "@/components/ui/icon";
import { initials } from "@/lib/format";
import { sessionUser } from "@/lib/supabase/server";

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

const TONES = ["lavender", "blue", "line"] as const;

export default async function Lainnya() {
  const user = await sessionUser();
  if (!user) redirect("/masuk");

  return (
    <PageBody>
      <Card>
        <div className="flex items-center gap-4">
          <Avatar initials={initials(user.name, user.email)} size="card" />
          <div className="min-w-0">
            {user.name && <p className="truncate font-display text-lg font-semibold">{user.name}</p>}
            <p className="truncate text-sm text-muted">{user.email}</p>
          </div>
        </div>
      </Card>
      {GROUPS.map((group) => (
        <section key={group.title} className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-muted">{group.title}</h2>
          <Card padding="p-0">
            <ul className="divide-y divide-lavender">
              {group.rows.map(([title, description, icon], i) => (
                <li key={title} className="flex min-h-18 items-center gap-4 p-4">
                  <MenuRow icon={icon} tone={TONES[i]} title={title} description={description} />
                  <Badge>Segera hadir</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ))}
      <Logout />
    </PageBody>
  );
}
