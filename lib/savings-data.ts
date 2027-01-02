// Bacaan tabungan di space aktif. null = gagal dibaca. cache(): sekali per request.
import { cache } from "react";
import { readAll } from "./read-all";
import type { Deposit, Savings } from "./savings";
import { activeSpace } from "./spaces-data";

export const getSavings = cache(async (): Promise<{ savings: Savings[]; deposits: Deposit[] } | null> => {
  const context = await activeSpace();
  if (!context) return null;
  const [savings, accounts, deposits] = await Promise.all([
    context.supabase.from("savings").select("id, name, frequency, amount, start_date, archived_at").eq("space_id", context.spaceId).order("created_at"),
    context.supabase.from("savings_accounts").select("savings_id, account_id").eq("space_id", context.spaceId),
    readAll<Deposit>((from, to) =>
      context.supabase
        .from("savings_deposits")
        .select("id, savings_id, from_account_id, to_account_id, amount, date", { count: "exact" })
        .eq("space_id", context.spaceId)
        .is("archived_at", null)
        .order("date", { ascending: false })
        .order("id")
        .range(from, to),
    ),
  ]);
  const error = savings.error ?? accounts.error ?? deposits.error;
  if (error) {
    console.error("Gagal membaca tabungan:", error.code);
    return null;
  }
  return {
    savings: (savings.data as Omit<Savings, "accountIds">[]).map((item) => ({
      ...item,
      accountIds: accounts.data!.filter((row) => row.savings_id === item.id).map((row) => row.account_id as string),
    })),
    deposits: deposits.data!,
  };
});
