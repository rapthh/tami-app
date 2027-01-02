// Space milik user dan space yang sedang dibuka (disimpan di cookie). Aksesnya dijaga RLS. null = gagal dibaca.
import { cache } from "react";
import { cookies } from "next/headers";
import { ownsSpace, type Space } from "./spaces";
import { serverClient } from "./supabase/server";

export const SPACE_COOKIE = "tami_space";

export const activeSpace = cache(async () => {
  const supabase = await serverClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("spaces").select("id, kind, name").order("created_at");
  if (error || !data.length) return null;
  const spaces = data as Space[];
  const chosen = (await cookies()).get(SPACE_COOKIE)?.value;
  // Cookie cuma pilihan tampilan: kalau bukan space milik user, kembali ke Personal.
  const space = spaces.find((item) => item.id === chosen) ?? spaces.find((item) => item.kind === "personal") ?? spaces[0];
  return { supabase, spaceId: space.id, space, spaces };
});

/**
 * Untuk server action yang menulis: `id` adalah space yang tampil di layar pengirim, bukan cookie (bisa diganti tab lain).
 * "space": bukan (lagi) anggotanya; tolak, jangan jatuh ke Personal.
 */
export async function shownSpace(id: unknown) {
  const context = await activeSpace();
  if (!context) return "failed";
  return ownsSpace(context.spaces, id) ? { supabase: context.supabase, spaceId: id } : "space";
}
