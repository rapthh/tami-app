"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database (RLS).
import { revalidatePath } from "next/cache";
import { isUuid } from "./accounts";
import { parseEntryInput, parseGoalInput } from "./goals";
import { personalSpace } from "./transactions-data";

/** kurang: saldo bebas tidak cukup. inactive: goalnya sudah diarsipkan. */
export type GoalResult = "ok" | "kurang" | "inactive" | "failed";

const reload = () => revalidatePath("/", "layout");

function failure(error: { message: string }): GoalResult {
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

export async function saveGoal(mode: "add" | "edit", input: unknown): Promise<GoalResult> {
  const goal = parseGoalInput(input);
  const space = await personalSpace();
  if (!goal || !space) return "failed";
  const { id, ...fields } = goal;
  if (mode === "add") {
    const { error } = await space.supabase.from("goals").insert({ id, space_id: space.spaceId, ...fields });
    // 23505: percobaan sebelumnya sebenarnya tersimpan. Timpa dengan isian terakhir.
    if (!error) {
      reload();
      return "ok";
    }
    if (error.code !== "23505") return failure(error);
  }
  const { data, error } = await space.supabase.from("goals").update(fields).eq("id", id).is("archived_at", null).select("id");
  if (error) return failure(error);
  reload();
  return data.length ? "ok" : "inactive";
}

export async function addGoalEntry(input: unknown): Promise<GoalResult> {
  const entry = parseEntryInput(input);
  const space = await personalSpace();
  if (!entry || !space) return "failed";
  const { error } = await space.supabase.from("goal_entries").insert({ space_id: space.spaceId, ...entry });
  if (error && error.code !== "23505") return failure(error);
  reload();
  return "ok";
}

async function setArchived(table: "goals" | "goal_entries", id: string, archived: boolean): Promise<GoalResult> {
  const space = await personalSpace();
  if (!isUuid(id) || typeof archived !== "boolean" || !space) return "failed";
  const { data, error } = await space.supabase
    .from(table)
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) return failure(error);
  if (!data.length) return "failed";
  reload();
  return "ok";
}

export async function setGoalArchived(id: string, archived: boolean) {
  return setArchived("goals", id, archived);
}
export async function cancelGoalEntry(id: string) {
  return setArchived("goal_entries", id, true);
}
