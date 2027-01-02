"use client";

import { startTransition, useRef, useState } from "react";
import { categoryOrder, type Category } from "@/lib/transactions";
import { setCategoryArchived } from "@/lib/transactions-actions";
import { CategorySheet } from "../categories/category-sheet";
import { run } from "../form-sheet";
import { useFocusNext } from "../list-row";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { FormAlert } from "../ui/form-alert";
import { Icon } from "../ui/icon";
import { CardHead } from "./card-head";
import { ConfirmDialog } from "./confirm-dialog";

const GROUPS = [
  { kind: "expense", label: "Pengeluaran" },
  { kind: "income", label: "Pemasukan" },
] as const;

/** Kelola kategori di dalam Pengaturan (acuan pengaturan_space). `canEdit` cuma tampilan; database yang memutuskan. */
export function SpaceCategories({ categories, canEdit }: { categories: Category[]; canEdit: boolean }) {
  const [sheet, setSheet] = useState<{ key: number; category: Category | null; open: boolean }>();
  const [archiving, setArchiving] = useState<{ category: Category; open: boolean }>();
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string>();
  const [restoring, setRestoring] = useState<string>();
  const saved = useRef<{ message: string; focusId: string }>(undefined);
  const focusNextRef = useFocusNext();

  const sorted = [...categories].sort(categoryOrder);

  function openSheet(category: Category | null) {
    setStatus("");
    setSheet((current) => ({ key: (current?.key ?? 0) + 1, category, open: true }));
  }

  async function restore(category: Category) {
    if (restoring) return;
    setError(undefined);
    setStatus("");
    setRestoring(category.id);
    const failed = await run(() => setCategoryArchived(category.id, false));
    setRestoring(undefined);
    if (failed) return setError(failed);
    focusNextRef.current = [`kategori-${category.id}`];
    setStatus(`${category.name} dipulihkan`);
  }

  return (
    <Card className="lg:col-span-2">
      <CardHead icon="category" title="Kelola kategori" description="Tambah, ubah nama, atau arsipkan kategori transaksi">
        {canEdit && (
          <Button id="tambah-kategori" icon="add" onClick={() => openSheet(null)}>
            Tambah
          </Button>
        )}
      </CardHead>
      {!canEdit && <p className="text-xs text-muted">Cuma owner atau yang diizinkan yang bisa mengubah kategori.</p>}
      {error && <FormAlert>{error}</FormAlert>}
      {GROUPS.map((group) => {
        // Yang diarsipkan di urutan belakang.
        const items = sorted.filter((c) => c.kind === group.kind).sort((a, b) => Number(!!a.archived_at) - Number(!!b.archived_at));
        if (!items.length) return null;
        return (
          <section key={group.kind} className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold text-muted">{group.label}</h3>
            <ul className="grid gap-2 lg:grid-cols-2">
              {items.map((category) => (
                <li
                  key={category.id}
                  className="flex min-h-14 flex-wrap items-center gap-2 rounded-tile border border-line/40 bg-bg px-2 py-1 transition-colors duration-(--dur-press) ease-out hover:border-primary"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lavender">
                    <Icon name={category.icon} size={16} />
                  </span>
                  <span className="min-w-0 flex-1 basis-24">
                    <span className={`block truncate text-sm font-semibold ${category.archived_at ? "text-muted" : ""}`}>{category.name}</span>
                    {category.archived_at && <span className="block text-xs text-muted">Diarsipkan</span>}
                  </span>
                  {canEdit &&
                    (category.archived_at ? (
                      <Button variant="tertiary" loading={restoring === category.id} disabled={restoring !== undefined && restoring !== category.id} onClick={() => restore(category)}>
                        Aktifkan lagi<span className="sr-only"> {category.name}</span>
                      </Button>
                    ) : (
                      <span className="ml-auto flex">
                        <Button id={`kategori-${category.id}`} variant="tertiary" onClick={() => openSheet(category)}>
                          Ubah nama<span className="sr-only"> {category.name}</span>
                        </Button>
                        <Button variant="tertiary" onClick={() => setArchiving({ category, open: true })}>
                          Arsipkan<span className="sr-only"> {category.name}</span>
                        </Button>
                      </span>
                    ))}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {categories.length === 0 && <p className="text-sm text-muted">Belum ada kategori di space ini.</p>}
      <p role="status" className="sr-only">
        {status}
      </p>

      {sheet && (
        <CategorySheet
          key={sheet.key}
          category={sheet.category}
          open={sheet.open}
          onClose={() => setSheet((current) => current && { ...current, open: false })}
          onSaved={(message, focusId) => {
            saved.current = { message, focusId };
            startTransition(() => setSheet((current) => current && { ...current, open: false }));
          }}
          onClosed={() => {
            if (!saved.current) return;
            focusNextRef.current = [saved.current.focusId, "tambah-kategori"];
            setStatus(saved.current.message);
            saved.current = undefined;
          }}
        />
      )}
      {archiving && (
        <ConfirmDialog
          key={archiving.category.id}
          open={archiving.open}
          title={`Arsipkan ${archiving.category.name}?`}
          confirmLabel="Ya, arsipkan"
          action={async () => {
            const failed = await run(() => setCategoryArchived(archiving.category.id, true));
            if (!failed) setStatus(`${archiving.category.name} diarsipkan`);
            return failed;
          }}
          onClose={() => setArchiving((current) => current && { ...current, open: false })}
          onClosed={() => {
            setArchiving(undefined);
            focusNextRef.current = [`kategori-${archiving.category.id}`, "tambah-kategori"];
          }}
        >
          <p className="text-sm">Nggak muncul lagi waktu nyatat. Transaksi lama tetap pakai kategori ini, dan bisa dipulihkan kapan aja.</p>
        </ConfirmDialog>
      )}
    </Card>
  );
}
