"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { isUuid } from "./accounts";
import { inviteCode, isPerm } from "./members";
import { checkSpaceName, type SpaceKind } from "./spaces";
import { activeSpace, shownSpace, SPACE_COOKIE } from "./spaces-data";

/** full: Shared sudah berdua. invalid: kode tidak berlaku. denied: tidak diizinkan. space: layarnya basi, bukan anggota space itu lagi. */
export type MemberResult = "ok" | "denied" | "space" | "full" | "invalid" | "gone" | "failed";

const reload = () => revalidatePath("/", "layout");

function failure(error: { message: string }): MemberResult {
  reload();
  if (error.message.includes("tidak_boleh")) return "denied";
  if (error.message.includes("space_penuh")) return "full";
  if (error.message.includes("tidak_berlaku")) return "invalid";
  return error.message.includes("bukan_anggota") ? "gone" : "failed";
}

async function call(name: string, spaceId: string, args: Record<string, unknown>): Promise<MemberResult> {
  const context = await shownSpace(spaceId);
  if (typeof context === "string") return context;
  const { error } = await context.supabase.rpc(name, { p_space: context.spaceId, ...args });
  if (error) return failure(error);
  reload();
  return "ok";
}

export async function setPerms(spaceId: string, userId: string, perms: string[]): Promise<MemberResult> {
  if (!isUuid(userId) || !Array.isArray(perms) || !perms.every(isPerm)) return "failed";
  return call("set_member_perms", spaceId, { p_user: userId, p_perms: perms });
}

export async function transferOwner(spaceId: string, userId: string): Promise<MemberResult> {
  if (!isUuid(userId)) return "failed";
  return call("transfer_owner", spaceId, { p_user: userId });
}

/** Keluarkan anggota, atau keluar sendiri kalau userId milik sendiri. */
export async function removeMember(spaceId: string, userId: string): Promise<MemberResult> {
  if (!isUuid(userId)) return "failed";
  return call("remove_member", spaceId, { p_user: userId });
}

export async function createInvite(spaceId: string): Promise<{ code: string } | { result: MemberResult }> {
  const context = await shownSpace(spaceId);
  if (typeof context === "string") return { result: context };
  const { data, error } = await context.supabase.rpc("create_invite", { p_space: context.spaceId });
  return error ? { result: failure(error) } : { code: data as string };
}

export type InvitePreview = { space_name: string; kind: SpaceKind; inviter: string; member: boolean };

export async function peekInvite(text: string): Promise<InvitePreview | { result: MemberResult }> {
  const context = await activeSpace();
  const code = typeof text === "string" ? inviteCode(text) : "";
  if (!context || !code) return { result: "invalid" };
  const { data, error } = await context.supabase.rpc("peek_invite", { p_code: code });
  if (error) return { result: failure(error) };
  return (data as InvitePreview[])[0] ?? { result: "invalid" };
}

export async function joinSpace(text: string): Promise<MemberResult> {
  const context = await activeSpace();
  const code = typeof text === "string" ? inviteCode(text) : "";
  if (!context || !code) return "invalid";
  const { data, error } = await context.supabase.rpc("join_space", { p_code: code });
  if (error) return failure(error);
  (await cookies()).set(SPACE_COOKIE, data as string, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true });
  reload();
  return "ok";
}

export async function renameSpace(spaceId: string, name: string): Promise<MemberResult> {
  const context = await shownSpace(spaceId);
  if (typeof context === "string") return context;
  if (typeof name !== "string" || checkSpaceName(name)) return "failed";
  const { data, error } = await context.supabase.from("spaces").update({ name: name.trim() }).eq("id", context.spaceId).select("id");
  if (error) return failure(error);
  reload();
  // RLS yang menolak tidak melempar error, cuma tidak ada baris yang berubah.
  return data.length ? "ok" : "denied";
}
