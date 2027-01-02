"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { isUuid } from "./accounts";
import { checkSpaceName } from "./spaces";
import { activeSpace, SPACE_COOKIE } from "./spaces-data";

async function remember(id: string) {
  (await cookies()).set(SPACE_COOKIE, id, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true });
  revalidatePath("/", "layout");
}

export async function openSpace(id: string): Promise<"ok" | "failed"> {
  const context = await activeSpace();
  if (!isUuid(id) || !context?.spaces.some((space) => space.id === id)) return "failed";
  await remember(id);
  return "ok";
}

export async function createSpace(input: unknown): Promise<"ok" | "failed"> {
  const { id, kind, name } = (input ?? {}) as Record<string, unknown>;
  const context = await activeSpace();
  if (!context || !isUuid(id) || (kind !== "couple" && kind !== "group")) return "failed";
  if (typeof name !== "string" || checkSpaceName(name)) return "failed";
  const { error } = await context.supabase.rpc("create_space", { p_id: id, p_kind: kind, p_name: name.trim() });
  if (error) return "failed";
  await remember(id);
  return "ok";
}
