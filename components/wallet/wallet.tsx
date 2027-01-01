"use client";

import { startTransition, useRef, useState } from "react";
import { activeAccounts, archivedAccounts, groupByKind, kindOf, type Account } from "@/lib/accounts";
import { setArchived } from "@/lib/accounts-actions";
import { formatRupiah } from "@/lib/format";
import { ArchivedCard } from "../archived-card";
import { run } from "../form-sheet";
import { PRESSABLE_TINTED, ROW, useFocusNext } from "../list-row";
import { MenuRow } from "../menu-row";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { Icon } from "../ui/icon";
import { AccountSheet } from "./account-sheet";

/** Isi halaman My Wallet (DESIGN.md 10.4 dan 10.7). */
export function Wallet({ accounts }: { accounts: Account[] }) {
  const [sheet, setSheet] = useState<{ key: number; account: Account | null; open: boolean }>();
  const [status, setStatus] = useState("");
  const saved = useRef<{ message: string; focusId: string }>(undefined);
  const focusNextRef = useFocusNext();

  const active = activeAccounts(accounts);
  const archived = archivedAccounts(accounts);

  function openSheet(account: Account | null) {
    setStatus("");
    setSheet((current) => ({ key: (current?.key ?? 0) + 1, account, open: true }));
  }
  const closeSheet = () => setSheet((current) => current && { ...current, open: false });

  async function restore(id: string) {
    setStatus("");
    const error = await run(() => setArchived(id, false));
    if (error) return error;
    focusNextRef.current = [`akun-${id}`];
    setStatus(`${accounts.find((account) => account.id === id)!.name} dipulihkan`);
  }

  return (
    <>
      {active.length === 0 ? (
        <div id="tambah-akun" tabIndex={-1} className="rounded-card">
          <EmptyState
            icon="account_balance_wallet"
            title={archived.length ? "Nggak ada akun aktif" : "Belum ada akun"}
            description={
              archived.length
                ? "Tambah akun baru, atau pulihkan yang ada di bawah."
                : "Tambah tempat uang kamu dulu, nanti saldonya dijumlahin di sini."
            }
            action={
              <Button icon="add" onClick={() => openSheet(null)}>
                Tambah akun
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <Card id="tambah-akun" onClick={() => openSheet(null)}>
            <span className="flex items-center gap-4">
              <MenuRow icon="add" title="Tambah akun" description="Bank, e-wallet, tunai, atau custom" />
            </span>
          </Card>
          {groupByKind(active).map((group) => (
            <section key={group.value} className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-muted">{group.label}</h2>
              <Card padding="p-0" tone={group.card}>
                <ul className={`divide-y ${group.value === "cash" ? "divide-lavender" : "divide-white"}`}>
                  {group.accounts.map((account) => (
                    <li key={account.id} className="group/row">
                      <button
                        type="button"
                        id={`akun-${account.id}`}
                        onClick={() => openSheet(account)}
                        // scroll-mb: saat digulir ke sini, baris tidak berhenti di balik navbar bawah.
                        className={`${ROW} ${PRESSABLE_TINTED} scroll-mb-24 group-first/row:rounded-t-card group-last/row:rounded-b-card`}
                      >
                        <MenuRow
                          icon={group.icon}
                          tone={group.onCard}
                          title={<span className="block truncate">{account.name}</span>}
                          description={
                            <>
                              {/* Di layar sempit saldo turun baris (hanya sesudah titik ribuan, lewat spasi tanpa lebar), tidak pernah dipotong. */}
                              <span className="block font-display text-lg font-semibold text-ink tabular-nums wrap-anywhere">
                                {formatRupiah(account.balance).replaceAll(".", ".\u200B")}
                              </span>
                              {account.balance < 0 && (
                                <span className="flex items-center gap-1 text-xs text-ink">
                                  <span className="flex text-expense-strong">
                                    <Icon name="error" size={16} />
                                  </span>
                                  Saldonya minus, perlu dibetulin
                                </span>
                              )}
                            </>
                          }
                        />
                        <span className="flex text-muted">
                          <Icon name="chevron_right" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
        </>
      )}

      {archived.length > 0 && (
        <ArchivedCard
          unit="akun"
          resetKey={sheet?.key ?? 0}
          onRestore={restore}
          items={archived.map((account) => ({
            id: account.id,
            icon: kindOf(account.kind).icon,
            tone: kindOf(account.kind).tone,
            title: account.name,
            description: `${kindOf(account.kind).label}, ${formatRupiah(account.balance)}`,
            restoreLabel: `Pulihkan ${account.name}`,
          }))}
        />
      )}

      <p role="status" className="sr-only">
        {status}
      </p>

      {sheet && (
        <AccountSheet
          key={sheet.key}
          account={sheet.account}
          // Saldo terbaru: data dibaca ulang selagi sheet terbuka (misalnya sesudah ditolak).
          latest={accounts.find((account) => account.id === sheet.account?.id)}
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
