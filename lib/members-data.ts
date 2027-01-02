// Anggota space yang sedang dibuka. null = gagal dibaca.
import { cache } from "react";
import type { Member, Perm } from "./members";
import { activeSpace } from "./spaces-data";

export const getMembers = cache(async (): Promise<Member[] | null> => {
  const context = await activeSpace();
  if (!context) return null;
  const { data, error } = await context.supabase.rpc("space_members", { p_space: context.spaceId });
  if (error) {
    console.error("Gagal membaca anggota:", error.code);
    return null;
  }
  return data as Member[];
});

/** Boleh atau tidaknya aku di space ini. Cuma untuk tampilan; yang memutuskan database. */
export async function myAccess() {
  const me = (await getMembers())?.find((member) => member.me);
  const owner = me?.role === "owner";
  return { owner, can: (perm: Perm) => owner || Boolean(me?.perms.includes(perm)) };
}
