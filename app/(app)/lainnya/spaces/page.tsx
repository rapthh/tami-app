import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { Spaces } from "@/components/spaces/spaces";
import { getAllAccounts } from "@/lib/accounts-data";
import { initials } from "@/lib/format";
import { inviteCode, type Member } from "@/lib/members";
import { activeSpace } from "@/lib/spaces-data";

export const metadata: Metadata = { title: "My Spaces" };

export default async function Halaman({ searchParams }: { searchParams: Promise<{ gabung?: string | string[] }> }) {
  const { gabung } = await searchParams;
  const [context, accounts] = await Promise.all([activeSpace(), getAllAccounts()]);
  if (!context || !accounts) throw new Error("Gagal membaca space");

  const active = accounts.filter((account) => !account.archived_at);
  const spaces = await Promise.all(
    context.spaces.map(async (space) => {
      const portions = active.flatMap((account) => account.spaces.filter((item) => item.space_id === space.id));
      // Gagal dibaca: kartunya tetap tampil tanpa info anggota.
      const { data } = await context.supabase.rpc("space_members", { p_space: space.id });
      const members = (data ?? []) as Member[];
      return {
        ...space,
        accounts: portions.length,
        total: portions.reduce((sum, item) => sum + item.balance, 0),
        role: members.find((member) => member.me)?.role,
        members: members.map((member) => ({ id: member.user_id, name: member.name || member.email, initials: initials(member.name, member.email) })),
      };
    }),
  );

  return (
    <PageBody>
      <Spaces spaces={spaces} activeId={context.spaceId} code={typeof gabung === "string" ? inviteCode(gabung) : ""} />
    </PageBody>
  );
}
