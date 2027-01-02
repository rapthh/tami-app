"use client";

import { useRef, useState } from "react";
import { PRESSABLE, ROW } from "./list-row";
import { MenuRow } from "./menu-row";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { FormAlert } from "./ui/form-alert";
import { Icon, type IconName } from "./ui/icon";

type Item = {
  id: string;
  icon: IconName;
  tone: React.ComponentProps<typeof MenuRow>["tone"];
  title: string;
  description: string;
  restoreLabel: string;
};

type Props = {
  /** "akun", "kategori", "transaksi", atau "goal". */
  unit: string;
  items: Item[];
  /** Kembalikan pesan error (dari `run`). Kalau berhasil, pemanggilnya yang mengatur fokus. */
  onRestore: (id: string) => Promise<string | undefined>;
  /** Berganti tiap sheet dibuka: pesan gagal yang lama hilang. */
  resetKey: number;
};

/** Card "Diarsipkan" (DESIGN.md 10.7), awalnya tertutup. Tampilkan hanya kalau ada isinya. */
export function ArchivedCard({ unit, items, onRestore, resetKey }: Props) {
  const [open, setOpen] = useState(false);
  const [restoring, setRestoring] = useState<string>();
  // Gagal yang ke berapa. Dipakai jadi key, supaya gagal lagi memfokus pesannya lagi.
  const [failed, setFailed] = useState<{ count: number; resetKey: number; text: string }>();
  const failures = useRef(0);

  async function restore(id: string) {
    if (restoring) return;
    setFailed(undefined);
    setRestoring(id);
    const text = await onRestore(id);
    setRestoring(undefined);
    if (text) setFailed({ count: ++failures.current, resetKey, text });
  }

  return (
    <Card padding="p-0">
      <div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            setFailed(undefined);
            setOpen(!open);
          }}
          className={`${ROW} ${PRESSABLE} justify-between rounded-card`}
        >
          <span>
            <span className="block text-sm font-semibold">Diarsipkan</span>
            <span className="block text-xs text-muted">
              {items.length} {unit}
            </span>
          </span>
          <span className={`flex transition-[rotate] duration-(--dur-press) ease-out ${open ? "rotate-180" : ""}`}>
            <Icon name="expand_more" />
          </span>
        </button>
        {failed?.resetKey === resetKey && (
          // scroll-mb: saat pesannya difokus, jangan berhenti di balik navbar bawah.
          <div className="px-4 pb-4 **:scroll-mb-24">
            <FormAlert key={failed.count}>{failed.text}</FormAlert>
          </div>
        )}
        {open && (
          <ul className="divide-y divide-lavender border-t border-lavender">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 p-4">
                <MenuRow
                  icon={item.icon}
                  tone={item.tone}
                  title={<span className="block truncate">{item.title}</span>}
                  description={item.description}
                />
                <Button
                  variant="tertiary"
                  className="shrink-0"
                  aria-label={item.restoreLabel}
                  loading={restoring === item.id}
                  // Satu per satu: yang lain tampak nonaktif, bukan diam saja saat ditekan.
                  disabled={restoring !== undefined && restoring !== item.id}
                  onClick={() => restore(item.id)}
                >
                  Pulihkan
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
