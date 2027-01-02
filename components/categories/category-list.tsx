"use client";

import { startTransition, useRef, useState } from "react";
import { categoryOrder, type Category } from "@/lib/transactions";
import { setCategoryArchived } from "@/lib/transactions-actions";
import { ArchivedCard } from "../archived-card";
import { run } from "../form-sheet";
import { PRESSABLE, ROW, useFocusNext } from "../list-row";
import { MenuRow } from "../menu-row";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { Icon } from "../ui/icon";
import { CategorySheet } from "./category-sheet";
import styles from "./categories.module.css";

const GROUPS = [
  { kind: "expense", label: "Pengeluaran" },
  { kind: "income", label: "Pemasukan" },
] as const;

/** Isi halaman Kategori (DESIGN.md 11.5). */
export function CategoryList({ categories, canManage }: { categories: Category[]; canManage: boolean }) {
  const [sheet, setSheet] = useState<{ key: number; category: Category | null; open: boolean }>();
  const [status, setStatus] = useState("");
  const saved = useRef<{ message: string; focusId: string }>(undefined);
  const focusNextRef = useFocusNext();

  const active = categories.filter((c) => !c.archived_at).sort(categoryOrder);
  const archived = categories.filter((c) => c.archived_at).sort((a, b) => b.archived_at!.localeCompare(a.archived_at!));

  function openSheet(category: Category | null) {
    setStatus("");
    setSheet((current) => ({ key: (current?.key ?? 0) + 1, category, open: true }));
  }
  const closeSheet = () => setSheet((current) => current && { ...current, open: false });

  async function restore(id: string) {
    setStatus("");
    const error = await run(() => setCategoryArchived(id, false));
    if (error) return error;
    focusNextRef.current = [`kategori-${id}`];
    setStatus(`${categories.find((c) => c.id === id)!.name} dipulihkan`);
  }

  return (
    <>
      {active.length === 0 ? (
        <div id="tambah-kategori" tabIndex={-1} className="rounded-card">
          <EmptyState
            icon="category"
            title="Nggak ada kategori aktif"
            description={canManage ? "Tambah yang baru, atau pulihkan yang ada di bawah." : "Minta owner space-nya buat nambahin kategori."}
            action={
              canManage && (
                <Button icon="add" onClick={() => openSheet(null)}>
                  Tambah kategori
                </Button>
              )
            }
          />
        </div>
      ) : (
        <>
          {canManage ? (
            <Card id="tambah-kategori" onClick={() => openSheet(null)}>
              <span className="flex items-center gap-4">
                <MenuRow icon="add" title="Tambah kategori" description="Buat uang masuk atau keluar" />
              </span>
            </Card>
          ) : (
            <p className="rounded-card bg-lavender p-4 text-sm">Kategori cuma bisa diubah owner atau anggota yang diizinin.</p>
          )}
          {GROUPS.map((group) => {
            const items = active.filter((c) => c.kind === group.kind);
            if (!items.length) return null;
            return (
              <section key={group.kind} className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold text-muted">{group.label}</h2>
                <Card padding="p-0">
                  <ul className="divide-y divide-lavender">
                    {items.map((category) => (
                      <li key={category.id} className="group/row">
                        {!canManage ? (
                          <div className={ROW}>
                            <MenuRow icon={category.icon} title={<span className="block truncate">{category.name}</span>} description="" />
                          </div>
                        ) : (
                        <button
                          type="button"
                          id={`kategori-${category.id}`}
                          onClick={() => openSheet(category)}
                          className={`${ROW} ${PRESSABLE} scroll-mb-24 group-first/row:rounded-t-card group-last/row:rounded-b-card`}
                        >
                          <MenuRow icon={category.icon} title={<span className="block truncate">{category.name}</span>} description="" />
                          <span className="flex text-muted">
                            <Icon name="chevron_right" />
                          </span>
                        </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            );
          })}
        </>
      )}

      {archived.length > 0 && (
        <div className={canManage ? undefined : styles.tanpaPulih}>
        <ArchivedCard
          unit="kategori"
          resetKey={sheet?.key ?? 0}
          onRestore={restore}
          items={archived.map((category) => ({
            id: category.id,
            icon: category.icon,
            tone: "line",
            title: category.name,
            description: category.kind === "expense" ? "Pengeluaran" : "Pemasukan",
            restoreLabel: `Pulihkan ${category.name}`,
          }))}
        />
        </div>
      )}

      <p role="status" className="sr-only">
        {status}
      </p>

      {sheet && (
        <CategorySheet
          key={sheet.key}
          category={sheet.category}
          open={sheet.open}
          onClose={closeSheet}
          onSaved={(message, focusId) => {
            saved.current = { message, focusId };
            startTransition(closeSheet);
          }}
          onClosed={() => {
            if (!saved.current) return;
            focusNextRef.current = [saved.current.focusId];
            setStatus(saved.current.message);
            saved.current = undefined;
          }}
        />
      )}
    </>
  );
}
