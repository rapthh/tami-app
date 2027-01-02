"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database (RLS).
import { revalidatePath } from "next/cache";
import { isUuid } from "./accounts";
import { shortageOf, type Shortage } from "./balance";
import { parseEntryInput, parseGoalInput } from "./goals";
import { activeSpace, shownSpace } from "./spaces-data";

/**
 * kurang: saldo bebas tidak cukup. lebih: yang ditandai melebihi saldo akun tujuan.
 * terpakai: tabungannya sudah disambung ke goal lain. inactive: goalnya sudah diarsipkan. space: bukan anggota space itu lagi.
 */
export type GoalResult = "ok" | "kurang" | "lebih" | "terpakai" | "inactive" | "denied" | "space" | "failed" | Shortage;

const reload = () => revalidatePath("/", "layout");

function failure(error: { message: string; details?: string }): GoalResult {
  const shortage = shortageOf(error);
  if (shortage) {
    reload();
    return shortage;
  }
  if (error.message.includes("tidak_boleh")) return "denied";
  if (error.message.includes("tabungan_kurang")) {
    reload();
    return "lebih";
  }
  if (error.message.includes("goals_savings")) {
    reload();
    return "terpakai";
  }
  if (error.message.includes("bebas_kurang")) {
    reload();
    return "kurang";
  }
  if (error.message.includes("diarsipkan")) {
    reload();
    return "inactive";
  }
  return "failed";
}

export async function saveGoal(spaceId: string, mode: "add" | "edit", input: unknown): Promise<GoalResult> {
  const goal = parseGoalInput(input);
  if (!goal) return "failed";
  const space = await shownSpace(spaceId);
  if (typeof space === "string") return space;
  const { id, ...fields } = goal;
  if (mode === "add") {
    const { error } = await space.supabase.from("goals").insert({ id, space_id: space.spaceId, ...fields });
    // 23505: percobaan sebelumnya sebenarnya tersimpan. Timpa dengan isian terakhir.
    if (!error) {
      reload();
      return "ok";
    }
    if (error.code !== "23505" || error.message.includes("goals_savings")) return failure(error);
  }
  const { data, error } = await space.supabase.from("goals").update(fields).eq("id", id).eq("space_id", space.spaceId).is("archived_at", null).select("id");
  if (error) return failure(error);
  reload();
  return data.length ? "ok" : "inactive";
}

/** Space-nya diambil database dari goalnya, bukan dari cookie. */
export async function addGoalEntry(input: unknown): Promise<GoalResult> {
  const entry = parseEntryInput(input);
  const space = await activeSpace();
  if (!entry || !space) return "failed";
  const { error } = await space.supabase.rpc("save_goal_entry", {
    p_id: entry.id,
    p_goal: entry.goal_id,
    p_from: entry.from_account_id,
    p_to: entry.to_account_id,
    p_amount: entry.amount,
    p_date: entry.date,
    p_note: entry.note,
  });
  if (error) return failure(error);
  reload();
  return "ok";
}

export async function setGoalArchived(id: string, archived: boolean): Promise<GoalResult> {
  const space = await activeSpace();
  if (!isUuid(id) || typeof archived !== "boolean" || !space) return "failed";
  const { data, error } = await space.supabase
    .from("goals")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) return failure(error);
  if (!data.length) return "failed";
  reload();
  return "ok";
}

export async function cancelGoalEntry(id: string): Promise<GoalResult> {
  const space = await activeSpace();
  if (!isUuid(id) || !space) return "failed";
  const { error } = await space.supabase.rpc("cancel_goal_entry", { p_id: id });
  if (error) return failure(error);
  reload();
  return "ok";
}
