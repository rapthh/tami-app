// Space milik user dan space yang sedang dibuka (disimpan di cookie). Aksesnya dijaga RLS. null = gagal dibaca.
import { cache } from "react";
import { cookies } from "next/headers";
import type { Space } from "./spaces";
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
