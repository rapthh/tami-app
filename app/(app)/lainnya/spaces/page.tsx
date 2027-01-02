import type { Metadata } from "next";
import { PageBody } from "@/components/page";
import { Spaces } from "@/components/spaces/spaces";
import { getAllAccounts } from "@/lib/accounts-data";
import { activeSpace } from "@/lib/spaces-data";

export const metadata: Metadata = { title: "My Spaces" };

export default async function Halaman() {
  const [context, accounts] = await Promise.all([activeSpace(), getAllAccounts()]);
  if (!context || !accounts) throw new Error("Gagal membaca space");

  const active = accounts.filter((account) => !account.archived_at);
  const spaces = context.spaces.map((space) => {
    const portions = active.flatMap((account) => account.spaces.filter((item) => item.space_id === space.id));
    return { ...space, accounts: portions.length, total: portions.reduce((sum, item) => sum + item.balance, 0) };
  });

  return (
    <PageBody>
      <Spaces spaces={spaces} activeId={context.spaceId} />
    </PageBody>
  );
}
