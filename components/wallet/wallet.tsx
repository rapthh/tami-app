"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { activeAccounts, archivedAccounts, groupByKind, kindOf, type Account } from "@/lib/accounts";
import { setArchived } from "@/lib/accounts-actions";
import { formatRupiah } from "@/lib/format";
import { MenuRow } from "../menu-row";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { FormAlert } from "../ui/form-alert";
import { Icon } from "../ui/icon";
import { AccountSheet } from "./account-sheet";

const ROW = "flex min-h-18 w-full items-center gap-4 p-4";
const PRESSABLE =
  "cursor-pointer text-left transition-colors duration-(--dur-press) ease-out hover:bg-bg focus-visible:-outline-offset-2 active:bg-lavender";

/** Isi halaman My Wallet (DESIGN.md 10.4 dan 10.7). */
export function Wallet({ accounts }: { accounts: Account[] }) {
  const [sheet, setSheet] = useState<{ key: number; account: Account | null; open: boolean }>();
  const [status, setStatus] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [restoring, setRestoring] = useState<string>();
  // Gagal yang ke berapa (0 = tidak ada). Dipakai jadi key, supaya gagal lagi memfokus pesannya lagi.
  const [restoreFailed, setRestoreFailed] = useState(0);
  const failures = useRef(0);
  const saved = useRef<{ message: string; focusId: string }>(undefined);
  const focusNext = useRef<string>(undefined);

  // Fokus sesudah elemennya benar-benar ada (baris bisa pindah grup sesudah disimpan atau dipulihkan).
  useEffect(() => {
    const element = focusNext.current && document.getElementById(focusNext.current);
    if (!element) return;
    focusNext.current = undefined;
    element.focus();
    element.scrollIntoView({ block: "nearest" });
  });

  const active = activeAccounts(accounts);
  const archived = archivedAccounts(accounts);

  function openSheet(account: Account | null) {
    setStatus("");
    setRestoreFailed(0);
    setSheet((current) => ({ key: (current?.key ?? 0) + 1, account, open: true }));
  }
  const closeSheet = () => setSheet((current) => current && { ...current, open: false });

  async function restore(account: Account) {
    if (restoring) return;
    setStatus("");
    setRestoreFailed(0);
    setRestoring(account.id);
    const result = navigator.onLine ? await setArchived(account.id, false).catch(() => "failed") : "failed";
    setRestoring(undefined);
    if (result !== "ok") return setRestoreFailed(++failures.current);
    focusNext.current = `akun-${account.id}`;
    setStatus(`${account.name} dipulihkan`);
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
              <Card padding="p-0">
                <ul className="divide-y divide-lavender">
                  {group.accounts.map((account) => (
                    <li key={account.id} className="group/row">
                      <button
                        type="button"
                        id={`akun-${account.id}`}
                        onClick={() => openSheet(account)}
                        // scroll-mb: saat digulir ke sini, baris tidak berhenti di balik navbar bawah.
                        className={`${ROW} ${PRESSABLE} scroll-mb-24 group-first/row:rounded-t-card group-last/row:rounded-b-card`}
                      >
                        <MenuRow
                          icon={group.icon}
                          tone={group.tone}
                          title={<span className="block truncate">{account.name}</span>}
                          description={
                            // Di layar sempit saldo turun baris (hanya sesudah titik ribuan, lewat spasi tanpa lebar), tidak pernah dipotong.
                            <span className="block font-display text-lg font-semibold text-ink tabular-nums wrap-anywhere">
                              {formatRupiah(account.opening_balance).replaceAll(".", ".\u200B")}
                            </span>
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
        <Card padding="p-0">
          <div>
            <button
              type="button"
              aria-expanded={showArchived}
              onClick={() => {
                setRestoreFailed(0);
                setShowArchived(!showArchived);
              }}
              className={`${ROW} ${PRESSABLE} justify-between rounded-card`}
            >
              <span>
                <span className="block text-sm font-semibold">Diarsipkan</span>
                <span className="block text-xs text-muted">{archived.length} akun</span>
              </span>
              <span className={`flex transition-[rotate] duration-(--dur-press) ease-out ${showArchived ? "rotate-180" : ""}`}>
                <Icon name="expand_more" />
              </span>
            </button>
            {restoreFailed > 0 && (
              <div className="px-4 pb-4">
                <FormAlert key={restoreFailed}>Belum berhasil dipulihkan. Cek internet kamu, lalu coba lagi.</FormAlert>
              </div>
            )}
            {showArchived && (
              <ul className="divide-y divide-lavender border-t border-lavender">
                {archived.map((account) => (
                  <li key={account.id} className="flex items-center gap-4 p-4">
                    <MenuRow
                      icon={kindOf(account.kind).icon}
                      tone="line"
                      title={<span className="block truncate">{account.name}</span>}
                      description={`${kindOf(account.kind).label}, ${formatRupiah(account.opening_balance)}`}
                    />
                    <Button
                      variant="tertiary"
                      className="shrink-0"
                      aria-label={`Pulihkan ${account.name}`}
                      loading={restoring === account.id}
                      // Satu per satu: yang lain tampak nonaktif, bukan diam saja saat ditekan.
                      disabled={restoring !== undefined && restoring !== account.id}
                      onClick={() => restore(account)}
                    >
                      Pulihkan
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      )}

      <p role="status" className="sr-only">
        {status}
      </p>

      {sheet && (
        <AccountSheet
          key={sheet.key}
          account={sheet.account}
          open={sheet.open}
          onClose={closeSheet}
          onSaved={(message, focusId) => {
            saved.current = { message, focusId };
            startTransition(closeSheet);
          }}
          onClosed={() => {
            if (!saved.current) return;
            focusNext.current = saved.current.focusId;
            setStatus(saved.current.message);
            saved.current = undefined;
          }}
        />
      )}
    </>
  );
}
