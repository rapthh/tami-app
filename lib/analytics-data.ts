// Bacaan khusus Analytics. Aksesnya dijaga RLS. null = gagal dibaca.
import type { Recorded } from "./analytics";
import { activeSpace } from "./spaces-data";
import { shiftMonth, type Transaction } from "./transactions";

type Row = Recorded & Pick<Transaction, "account_id" | "archived_at" | "adjustment">;

/** Transaksi satu bulan beserta pencatatnya. Diambil bertahap: API membatasi baris per permintaan. */
export async function getRecorded(month: string): Promise<Row[] | null> {
  const space = await activeSpace();
  if (!space) return null;
  const rows: Row[] = [];
  for (;;) {
    const { data, error, count } = await space.supabase
      .from("transactions")
      .select("kind, amount, account_id, archived_at, adjustment, created_by", { count: "exact" })
      .eq("space_id", space.spaceId)
      .gte("date", `${month}-01`)
      .lt("date", `${shiftMonth(month, 1)}-01`)
      .order("id")
      .range(rows.length, rows.length + 999);
    if (error) {
      console.error("Gagal membaca pencatat:", error.code);
      return null;
    }
    rows.push(...(data as Row[]));
    if (!data.length || rows.length >= (count ?? 0)) return rows;
  }
}
