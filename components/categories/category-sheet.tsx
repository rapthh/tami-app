"use client";

import { useId, useState } from "react";
import { randomId } from "@/lib/accounts";
import { checkCategoryName, type Category, type CategoryKind } from "@/lib/transactions";
import { saveCategory, setCategoryArchived } from "@/lib/transactions-actions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { useSpaceId } from "../space-scope";
import { ChoiceGroup } from "../ui/choice-group";
import { Input } from "../ui/input";

const MESSAGES = { inactive: "Kategori ini udah nggak aktif. Tutup, lalu cek lagi daftarnya." };

const OPTIONS = [
  { value: "expense", label: "Pengeluaran", icon: "arrow_upward" },
  { value: "income", label: "Pemasukan", icon: "arrow_downward" },
] as const;

type Props = {
  /** null = Tambah kategori. */
  category: Category | null;
  open: boolean;
  onClose: () => void;
  onSaved: (message: string, focusId: string) => void;
  onClosed: () => void;
};

/** Tambah, Ubah, dan Arsipkan kategori (DESIGN.md 11.5). Di-mount ulang tiap dibuka. */
export function CategorySheet({ category, open, onClose, onSaved, onClosed }: Props) {
  const formId = useId();
  const spaceId = useSpaceId();
  const [id] = useState(() => category?.id ?? randomId());
  const [kind, setKind] = useState<CategoryKind>(category?.kind ?? "expense");
  const [name, setName] = useState(category?.name ?? "");
  const dirty = category ? name !== category.name : name.trim() !== "";

  const { form, field, failure, busy } = useAuthForm({ nama: ({ nama }) => checkCategoryName(nama) }, async ({ nama }) => {
    if (category && !dirty) return void onClose();
    const trimmed = nama.trim();
    const error = await run(() => saveCategory(spaceId, category ? "edit" : "add", { id, kind, name: trimmed }), MESSAGES);
    if (error) return { text: error };
    onSaved(`${trimmed} ${category ? "diubah" : "ditambahkan"}`, category ? `kategori-${id}` : "tambah-kategori");
  });

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={onClosed}
      title={category ? "Ubah kategori" : "Tambah kategori"}
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={dirty}
      submitLabel={category ? "Simpan perubahan" : "Simpan kategori"}
      archive={
        category
          ? {
              label: "Arsipkan kategori",
              title: `Arsipkan ${category.name}?`,
              body: <p>Nggak muncul lagi waktu nyatat. Transaksi lama tetap pakai kategori ini, dan bisa dipulihkan kapan aja.</p>,
              run: async () => {
                const error = await run(() => setCategoryArchived(id, true), MESSAGES);
                if (!error) onSaved(`${category.name} diarsipkan`, "tambah-kategori");
                return error;
              },
            }
          : undefined
      }
    >
      {category ? (
        <p className="text-sm text-muted">Kategori {kind === "expense" ? "pengeluaran" : "pemasukan"}</p>
      ) : (
        <ChoiceGroup legend="Jenis" name="jenis" options={OPTIONS} value={kind} onChange={(value) => !busy && setKind(value)} />
      )}
      <Input
        label="Nama kategori"
        {...field("nama")}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          field("nama").onChange(event);
        }}
        placeholder={kind === "expense" ? "Contoh: Jajan" : "Contoh: Komisi"}
        hint={category ? "Transaksi lama ikut pakai nama baru." : undefined}
        autoComplete="off"
        autoCapitalize="sentences"
      />
    </FormSheet>
  );
}
