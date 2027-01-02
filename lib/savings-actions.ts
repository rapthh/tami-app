"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database (RLS).
import { revalidatePath } from "next/cache";
import { isUuid, MAX_BALANCE } from "./accounts";
import { shortageOf, type Shortage } from "./balance";
import { parseSavingsInput } from "./savings";
import { activeSpace } from "./spaces-data";
import { checkDate, checkNote, dateString } from "./transactions";

/** lebih: melebihi saldo akun tujuan. inactive: sudah diarsipkan. */
export type SavingsResult = "ok" | "lebih" | "inactive" | "failed" | Shortage;

const reload = () => revalidatePath("/", "layout");

function failure(error: { message: string; details?: string }): SavingsResult {
  reload();
  const shortage = shortageOf(error);
  if (shortage) return shortage;
  if (error.message.includes("tabungan_kurang")) return "lebih";
  return error.message.includes("diarsipkan") ? "inactive" : "failed";
}

export async function saveSavings(mode: "add" | "edit", input: unknown): Promise<SavingsResult> {
  const item = parseSavingsInput(input);
  const context = await activeSpace();
  if (!item || !context) return "failed";
  const { id, accountIds, ...fields } = item;
  const { supabase, spaceId } = context;
  const inserted = mode === "add" ? await supabase.from("savings").insert({ id, space_id: spaceId, ...fields }) : null;
  if (inserted?.error && inserted.error.code !== "23505") return failure(inserted.error);
  if (!inserted || inserted.error) {
    const { data, error } = await supabase.from("savings").update({ name: fields.name, frequency: fields.frequency, amount: fields.amount, start_date: fields.start_date }).eq("id", id).is("archived_at", null).select("id");
    if (error) return failure(error);
    if (!data.length) return "inactive";
  }
  // Tujuan diganti utuh. Setoran lama tetap tercatat dengan akun tujuannya sendiri.
  const removed = await supabase.from("savings_accounts").delete().eq("savings_id", id);
  if (removed.error) return failure(removed.error);
  for (const account_id of accountIds) {
    const { error } = await supabase.from("savings_accounts").insert({ space_id: spaceId, savings_id: id, account_id });
    if (error && error.code !== "23505") return failure(error);
  }
  reload();
  return "ok";
}

export async function saveDeposit(input: unknown): Promise<SavingsResult> {
  const { id, savings_id, from, to, amount, date, note } = (input ?? {}) as Record<string, unknown>;
  const context = await activeSpace();
  if (!context || !isUuid(id) || !isUuid(savings_id) || !isUuid(from) || !isUuid(to)) return "failed";
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount < 1 || amount > MAX_BALANCE) return "failed";
  // Kelonggaran satu hari dari UTC, sama dengan transaksi.
  const tomorrow = dateString(new Date(Date.now() + 86_400_000), "UTC");
  if (typeof date !== "string" || checkDate(date, tomorrow) || typeof note !== "string" || checkNote(note)) return "failed";
  const { error } = await context.supabase.rpc("save_deposit", {
    p_id: id,
    p_savings: savings_id,
    p_from: from,
    p_to: to,
    p_amount: amount,
    p_date: date,
    p_note: note.trim(),
  });
  if (error) return failure(error);
  reload();
  return "ok";
}

export async function cancelDeposit(id: string): Promise<SavingsResult> {
  const context = await activeSpace();
  if (!context || !isUuid(id)) return "failed";
  const { error } = await context.supabase.rpc("cancel_deposit", { p_id: id });
  if (error) return failure(error);
  reload();
  return "ok";
}

export async function setSavingsArchived(id: string, archived: boolean): Promise<SavingsResult> {
  const context = await activeSpace();
  if (!context || !isUuid(id) || typeof archived !== "boolean") return "failed";
  const { data, error } = await context.supabase.from("savings").update({ archived_at: archived ? new Date().toISOString() : null }).eq("id", id).select("id");
  if (error) return failure(error);
  reload();
  return data.length ? "ok" : "failed";
}
