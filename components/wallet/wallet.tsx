"use client";

import { startTransition, useRef, useState } from "react";
import { activeAccounts, archivedAccounts, groupByKind, KINDS, kindOf, totalBalance, type Account, type Portion } from "@/lib/accounts";
import { setArchived } from "@/lib/accounts-actions";
import { formatRupiah } from "@/lib/format";
import type { Space } from "@/lib/spaces";
import { ArchivedCard } from "../archived-card";
import { run } from "../form-sheet";
import { HeaderFigure } from "../header-total";
import { PRESSABLE_TINTED, ROW, useFocusNext } from "../list-row";
import { ConfirmDialog, Consequence } from "../members/confirm-dialog";
import { MenuRow } from "../menu-row";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { EmptyState } from "../ui/empty-state";
import { Icon } from "../ui/icon";
import { AccountDetail, type Activity } from "./account-detail";
import { AccountSheet } from "./account-sheet";

/** Warna segmen bar dan titik legend, berurutan. */
const DOTS = ["bg-white", "bg-blue", "bg-lavender", "bg-ink", "bg-income", "bg-warning", "bg-expense"];
const share = (value: number, total: number) => (total > 0 ? (Math.max(0, value) / total) * 100 : 0);
/** "50,5%" */
const percentText = (value: number) => `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;

type Props = {
  /** Semua akun dari semua space. */
  accounts: (Account & { spaces: Portion[] })[];
  spaces: Space[];
  activeId: string;
  activity: Activity;
};

/** Isi halaman My Wallet (DESIGN.md 10.4, 10.7, dan 18). */
export function Wallet({ accounts, spaces, activeId, activity }: Props) {
  const [sheet, setSheet] = useState<{ key: number; account: Account | null; open: boolean }>();
  const [status, setStatus] = useState("");
  const saved = useRef<{ message: string; focusId: string }>(undefined);
  const focusNextRef = useFocusNext();

  const all = totalBalance(accounts);
  // Saringan space: "" = semua; kalau dipilih, angkanya jatah space itu.
  const [filter, setFilter] = useState("");
  const [viewing, setViewing] = useState<string>();
  const [archiving, setArchiving] = useState<{ account: Account & { spaces: Portion[] }; open: boolean }>();
  const viewed = accounts.find((account) => account.id === viewing && !account.archived_at);
  const inFilter = (account: Account) => !filter || account.spaces!.some((item) => item.space_id === filter);
  const amount = (account: Account) => (filter ? account.spaces!.find((item) => item.space_id === filter)!.balance : account.balance);
  const active = activeAccounts(accounts).filter(inFilter);
  const archived = archivedAccounts(accounts);
  const view = (id: string) => {
    setViewing(id);
    window.scrollTo(0, 0);
    focusNextRef.current = ["kembali-wallet"];
  };

  function openSheet(account: Account | null) {
    setStatus("");
    setSheet((current) => ({ key: (current?.key ?? 0) + 1, account, open: true }));
  }
  const closeSheet = () => setSheet((current) => current && { ...current, open: false });

  async function restore(id: string) {
    setStatus("");
    const error = await run(() => setArchived(id, false));
    if (error) return error;
    focusNextRef.current = [`akun-${id}`, `kartu-${id}`];
    setStatus(`${accounts.find((account) => account.id === id)!.name} dipulihkan`);
  }

  const sheets = sheet && (
    <AccountSheet
      key={sheet.key}
      account={sheet.account}
      // Saldo terbaru: data dibaca ulang selagi sheet terbuka (misalnya sesudah ditolak).
      latest={accounts.find((account) => account.id === sheet.account?.id)}
      spaces={spaces}
      activeId={activeId}
      open={sheet.open}
      onClose={closeSheet}
      onSaved={(message, focusId) => {
        saved.current = { message, focusId };
        startTransition(closeSheet);
      }}
      onClosed={() => {
        if (!saved.current) return;
        const { focusId } = saved.current;
        focusNextRef.current = [focusId, focusId.replace("akun-", "kartu-"), "tambah-akun-atas"];
        setStatus(saved.current.message);
        saved.current = undefined;
      }}
    />
  );

  return (
    <>
      <HeaderFigure text={formatRupiah(all)} />
      {archiving && (
        <ConfirmDialog
          key={archiving.account.id}
          open={archiving.open}
          title={`Arsipkan ${archiving.account.name}?`}
          confirmLabel="Ya, arsipkan"
          action={async () => {
            const error = await run(() => setArchived(archiving.account.id, true));
            if (!error) {
              setViewing(undefined);
              setStatus(`${archiving.account.name} diarsipkan`);
            }
            return error;
          }}
          onClose={() => setArchiving((current) => current && { ...current, open: false })}
          onClosed={() => {
            setArchiving(undefined);
            focusNextRef.current = ["tambah-akun", "tambah-akun-atas"];
          }}
        >
          <p className="flex justify-between gap-2 rounded-tile border border-line/40 bg-bg p-4 text-sm font-semibold">
            <span className="min-w-0 truncate">
              {archiving.account.name} • {kindOf(archiving.account.kind).label}
            </span>
            <span className="tabular-nums">{formatRupiah(archiving.account.balance)}</span>
          </p>
          <Consequence title="Riwayat tetap tersimpan">Semua transaksinya tetap ada, dan akun bisa dipulihkan kapan aja.</Consequence>
          <Consequence title="Keluar dari total saldo">Saldonya nggak dihitung lagi di semua space yang memakainya.</Consequence>
        </ConfirmDialog>
      )}
      {viewed ? (
        <AccountDetail
          account={viewed}
          spaces={spaces}
          total={all}
          activity={activity}
          onBack={() => {
            setViewing(undefined);
            focusNextRef.current = [`akun-${viewed.id}`, `kartu-${viewed.id}`];
          }}
          onEdit={() => openSheet(viewed)}
          onArchive={() => setArchiving({ account: viewed, open: true })}
        />
      ) : (
        <>
      <div className="hidden justify-end lg:flex">
        <Button id="tambah-akun-atas" icon="add" onClick={() => openSheet(null)}>
          Tambah akun
        </Button>
      </div>
      {/* 1024 ke atas: total dan proporsi tiap akun (acuan daftar_dompet). */}
      <div className="latar-header hidden flex-col gap-2 rounded-card p-6 text-white lg:flex">
        <p className="flex items-center justify-between gap-2 text-sm font-medium">
          Total saldo semua space • {activeAccounts(accounts).length} akun
          <span className="rounded-full bg-ink/30 px-2 py-1 text-xs">Proporsi saldo per akun</span>
        </p>
        <p className="font-display text-2xl font-bold tabular-nums">{formatRupiah(all)}</p>
        <div aria-hidden="true" className="batang flex h-4 gap-1 overflow-hidden rounded-full bg-ink/30">
          {activeAccounts(accounts).map((account, i) => (
            <div key={account.id} className={`h-full rounded-full ${DOTS[i % DOTS.length]}`} style={{ width: `${share(account.balance, all)}%` }} />
          ))}
        </div>
        <ul className="flex flex-wrap gap-2 text-xs">
          {activeAccounts(accounts).map((account, i) => (
            <li key={account.id} className="flex items-center gap-2 rounded-full bg-ink/30 px-4 py-1 tabular-nums">
              <span aria-hidden="true" className={`size-2 rounded-full ${DOTS[i % DOTS.length]}`} />
              {account.name} {percentText(share(account.balance, all))}
            </li>
          ))}
        </ul>
      </div>
      {spaces.length > 1 && (
        <div role="group" aria-label="Saring per space" className="flex gap-2 overflow-x-auto py-1">
          {[{ id: "", name: "Semua space" }, ...spaces].map((space) => (
            <button
              key={space.id}
              type="button"
              aria-pressed={filter === space.id}
              onClick={() => setFilter(space.id)}
              className={`h-11 shrink-0 cursor-pointer rounded-full border px-4 text-xs font-semibold transition-colors duration-(--dur-press) ease-out ${
                filter === space.id ? "border-ink bg-ink text-white" : "border-line/40 bg-surface hover:bg-lavender"
              }`}
            >
              {space.name} ({activeAccounts(accounts).filter((account) => !space.id || account.spaces!.some((item) => item.space_id === space.id)).length})
            </button>
          ))}
        </div>
      )}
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
          <Card id="tambah-akun" className="lg:hidden" onClick={() => openSheet(null)}>
            <span className="flex items-center gap-4">
              <MenuRow icon="add" title="Tambah akun" description="Bank, e-wallet, tunai, atau custom" />
            </span>
          </Card>
          {/* 1024 ke atas: satu kolom per jenis akun (acuan daftar_dompet). */}
          <div className="hidden items-start gap-4 lg:grid lg:grid-cols-2 xl:grid-cols-4">
            {KINDS.map((type) => {
              const own = active.filter((account) => account.kind === type.value);
              return (
                <section key={type.value} className="flex min-w-0 flex-col gap-2">
                  <h2 className="flex items-center gap-2 border-b border-line/40 pb-2 text-sm font-semibold">
                    <Icon name={type.icon} size={16} />
                    <span className="flex-1">{type.label}</span>
                    <span className="rounded-full bg-lavender px-2 py-1 text-xs font-medium">{own.length}</span>
                  </h2>
                  {own.length === 0 && (
                    <p className="rounded-card border border-dashed border-line p-4 text-center text-xs text-muted">Belum ada akun {type.label} di sini.</p>
                  )}
                  <ul className="flex flex-col gap-2 empty:hidden">
                    {own.map((account) => {
                      const part = share(amount(account), active.reduce((sum, item) => sum + amount(item), 0));
                      return (
                        <li key={account.id} className="flex">
                          <Card id={`kartu-${account.id}`} tone={type.card} className="w-full" onClick={() => view(account.id)}>
                            <span className="block max-w-full">
                              <span className="block truncate font-display text-base font-semibold">{account.name}</span>
                              <span className="block text-xs text-muted">{percentText(part)} dari total saldo</span>
                            </span>
                            <span className="flex max-w-full items-center gap-1 text-xs font-medium">
                              <span className="truncate rounded-full bg-white px-2 py-1">{spaces.find((space) => space.id === account.spaces![0]?.space_id)?.name}</span>
                              {account.spaces!.length > 1 && (
                                <span className="shrink-0 rounded-full bg-white px-2 py-1">
                                  +{account.spaces!.length - 1}
                                  <span className="sr-only"> space lain</span>
                                </span>
                              )}
                            </span>
                            <span className="font-display text-xl font-bold tabular-nums wrap-anywhere">{formatRupiah(amount(account))}</span>
                            {account.balance < 0 && <span className="text-xs text-expense-strong">Saldonya minus, perlu dibetulin</span>}
                            <span aria-hidden="true" className="batang block h-2 overflow-hidden rounded-full bg-lavender">
                              <span className="isi-tumbuh block h-full rounded-full bg-primary" style={{ width: `${part}%` }} />
                            </span>
                          </Card>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
          <div className="flex flex-col gap-4 lg:hidden">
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
                        onClick={() => view(account.id)}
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
                                {formatRupiah(amount(account)).replaceAll(".", ".\u200B")}
                              </span>
                              {account.spaces!.length > 1 && (
                                <span className="block text-xs text-ink">Dipakai di {account.spaces!.length} space</span>
                              )}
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
          </div>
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

        </>
      )}

      <p role="status" className="sr-only">
        {status}
      </p>

      {sheets}
    </>
  );
}
