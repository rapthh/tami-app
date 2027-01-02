import type { Metadata } from "next";
import { Members } from "@/components/members/members";
import { PageBody } from "@/components/page";
import { getAllAccounts } from "@/lib/accounts-data";
import { getMembers } from "@/lib/members-data";
import { activeSpace } from "@/lib/spaces-data";

export const metadata: Metadata = { title: "Anggota" };

export default async function Halaman() {
  const [context, members, accounts] = await Promise.all([activeSpace(), getMembers(), getAllAccounts()]);
  if (!context || !members || !accounts) throw new Error("Gagal membaca anggota");
  const total = accounts
    .filter((account) => !account.archived_at)
    .flatMap((account) => account.spaces)
    .reduce((sum, item) => (item.space_id === context.spaceId ? sum + item.balance : sum), 0);

  return (
    <PageBody spaceId={context.spaceId}>
      <Members key={context.spaceId} space={context.space} members={members} total={total} />
    </PageBody>
  );
}
