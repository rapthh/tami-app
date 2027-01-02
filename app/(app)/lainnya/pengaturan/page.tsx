import type { Metadata } from "next";
import { SpaceCategories } from "@/components/members/space-categories";
import { SpaceSettings } from "@/components/members/space-settings";
import { PageBody } from "@/components/page";
import { getMembers, myAccess } from "@/lib/members-data";
import { activeSpace } from "@/lib/spaces-data";
import { getCategories } from "@/lib/transactions-data";

export const metadata: Metadata = { title: "Pengaturan" };

/** Acuan pengaturan_space. Hapus space belum ada. */
export default async function Pengaturan() {
  const [context, members, access, categories] = await Promise.all([activeSpace(), getMembers(), myAccess(), getCategories()]);
  if (!context || !members || !categories) throw new Error("Gagal membaca pengaturan");
  const canEdit = access.can("settings");

  return (
    <PageBody spaceId={context.spaceId}>
      <SpaceSettings key={context.spaceId} space={context.space} members={members} canRename={canEdit}>
        <SpaceCategories categories={categories} canEdit={canEdit} />
      </SpaceSettings>
    </PageBody>
  );
}
