"use server";

// Server Action adalah alamat publik: isinya diperiksa lagi di sini, dan haknya dijaga database (RLS).
import { revalidatePath } from "next/cache";
import { isUuid } from "./accounts";
import { shortageOf, type Shortage } from "./balance";
import { parseCategoryInput, parseTransactionInput } from "./transactions";
import { activeSpace } from "./spaces-data";

/** inactive: barisnya sudah diarsipkan. stale: akun atau kategori yang dipilih sudah diarsipkan. Shortage: saldo kurang. */
export type SaveResult = "ok" | "inactive" | "stale" | "saving" | "failed" | Shortage;

// Total dan angka bulanan ada di layout, jadi yang dibaca ulang seluruh layout.
const reload = () => revalidatePath("/", "layout");

async function save(table: "transactions" | "categories", mode: "add" | "edit", id: string, fields: object, addOnly: object) {
  const space = await activeSpace();
  if (!space) return "failed";
  const failure = (error: { message: string; details?: string }): SaveResult => {
    const shortage = shortageOf(error);
    // Saldo di layar ternyata basi: segarkan, sama seperti "stale".
    if (shortage) {
      reload();
      return shortage;
    }
    // Transfer milik setoran tabungan: diubah lewat Jadwal.
    if (error.message.includes("punya_tabungan")) return "saving";
    // Akunnya baru saja dilepas dari space ini di tempat lain.
    if (!/pilihan_diarsipkan|_space"/.test(error.message)) return "failed";
    reload();
    return "stale";
  };

  if (mode === "add") {
    const { error } = await space.supabase.from(table).insert({ id, space_id: space.spaceId, ...addOnly, ...fields });
    if (!error) {
      reload();
      return "ok";
    }
    // 23505: id sudah ada, jadi percobaan sebelumnya sebenarnya tersimpan. Timpa dengan isian terakhir.
    if (error.code !== "23505") return failure(error);
  }

  const { data, error } = await space.supabase.from(table).update(fields).eq("id", id).is("archived_at", null).select("id");
  if (error) return failure(error);
  reload();
  return data.length ? "ok" : "inactive";
}

export async function saveTransaction(mode: "add" | "edit", input: unknown): Promise<SaveResult> {
  const transaction = parseTransactionInput(input);
  if (!transaction) return "failed";
  const { id, ...fields } = transaction;
  return save("transactions", mode, id, fields, {});
}

export async function saveCategory(mode: "add" | "edit", input: unknown): Promise<SaveResult> {
  const category = parseCategoryInput(input);
  if (!category) return "failed";
  // Jenis kategori hanya ditentukan saat dibuat.
  return save("categories", mode, category.id, { name: category.name }, { kind: category.kind });
}

/** Arsipkan atau pulihkan. Aman diulang: waktu arsip pertama dipertahankan database. */
async function archive(table: "transactions" | "categories", id: string, archived: boolean): Promise<SaveResult> {
  const space = await activeSpace();
  if (!isUuid(id) || typeof archived !== "boolean" || !space) return "failed";
  const { data, error } = await space.supabase
    .from(table)
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  const shortage = error && shortageOf(error);
  if (shortage) {
    reload();
    return shortage;
  }
  if (error || !data.length) return "failed";
  reload();
  return "ok";
}

export async function setTransactionArchived(id: string, archived: boolean) {
  return archive("transactions", id, archived);
}

export async function setCategoryArchived(id: string, archived: boolean) {
  return archive("categories", id, archived);
}
