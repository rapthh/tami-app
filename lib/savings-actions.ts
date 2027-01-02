"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database (RLS).
import { revalidatePath } from "next/cache";
import { isUuid, MAX_BALANCE } from "./accounts";
import { shortageOf, type Shortage } from "./balance";
import { parseSavingsInput } from "./savings";
import { activeSpace, shownSpace } from "./spaces-data";
import { checkDate, checkNote, dateString } from "./transactions";

/** lebih: melebihi saldo akun tujuan. inactive: sudah diarsipkan. space: bukan anggota space itu lagi. */
export type SavingsResult = "ok" | "lebih" | "inactive" | "denied" | "space" | "failed" | Shortage;

const reload = () => revalidatePath("/", "layout");

function failure(error: { message: string; details?: string }): SavingsResult {
  reload();
  const shortage = shortageOf(error);
  if (shortage) return shortage;
  if (error.message.includes("tidak_boleh")) return "denied";
  if (error.message.includes("tabungan_kurang")) return "lebih";
  return error.message.includes("diarsipkan") ? "inactive" : "failed";
}

/** Buat atau ubah; tabungan dan akun tujuannya tersimpan bersama atau tidak sama sekali. Aman diulang. */
export async function saveSavings(spaceId: string, input: unknown): Promise<SavingsResult> {
  const item = parseSavingsInput(input);
  if (!item) return "failed";
  const context = await shownSpace(spaceId);
  if (typeof context === "string") return context;
  const { error } = await context.supabase.rpc("save_savings", {
    p_id: item.id,
    p_space: context.spaceId,
    p_name: item.name,
    p_frequency: item.frequency,
    p_amount: item.amount,
    p_start: item.start_date,
    p_accounts: item.accountIds,
  });
  if (error) return failure(error);
  reload();
  return "ok";
}

/** Space-nya diambil database dari tabungannya, bukan dari cookie. */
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
