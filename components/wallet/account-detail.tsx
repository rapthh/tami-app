"use client";

import { useState } from "react";
import { kindOf, type Account, type Portion } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { SPACE_KINDS, type Space } from "@/lib/spaces";
import { formatSigned, longDate } from "@/lib/transactions";
import type { getAccountActivity } from "@/lib/accounts-data";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Icon, type IconName } from "../ui/icon";
import { AdjustSheet } from "./adjust-sheet";

export type Activity = NonNullable<Awaited<ReturnType<typeof getAccountActivity>>>;

const KIND_LABEL = { income: "Pemasukan", expense: "Pengeluaran", transfer: "Transfer" };

type Props = {
  account: Account & { spaces: Portion[] };
  spaces: Space[];
  /** Total semua akun aktif, untuk persentase. */
  total: number;
  activity: Activity;
  onBack: () => void;
  onEdit: () => void;
  onArchive: () => void;
};

/** Detail akun (acuan my_wallet/detail_dompet): saldo, jatah tiap space, perhitungan, dan riwayat. */
export function AccountDetail({ account, spaces, total, activity, onBack, onEdit, onArchive }: Props) {
  const kind = kindOf(account.kind);
  const [adjust, setAdjust] = useState({ key: 0, open: false });
  const spaceOf = (id: string) => spaces.find((space) => space.id === id);
  const sums = activity.sums.find((row) => row.account_id === account.id) ?? { income: 0, expense: 0, transfer: 0, adjustment: 0 };
  const { rows: history, hidden } = activity.history[account.id] ?? { rows: [], hidden: false };
  const rows: [string, string, IconName][] = [
    ["Saldo awal", formatRupiah(account.opening_balance), "flag"],
    ["Pemasukan", formatSigned(sums.income), "arrow_downward"],
    ["Pengeluaran", formatSigned(-sums.expense), "arrow_upward"],
    ["Transfer", formatSigned(sums.transfer), "swap_horiz"],
    ["Penyesuaian", formatSigned(sums.adjustment), "tune"],
  ];
  const tint = (value: number) => (value > 0 ? "text-income-strong" : value < 0 ? "text-expense-strong" : "");

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Button variant="tertiary" icon="arrow_back" className="-ml-4 self-start" onClick={onBack} id="kembali-wallet">
          Kembali ke My Wallet
        </Button>
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="max-w-full truncate font-display text-2xl font-bold">{account.name}</h2>
              <span className="flex items-center gap-1 rounded-full bg-blue px-2 py-1 text-xs font-medium">
                <Icon name={kind.icon} size={16} />
                {kind.label}
              </span>
              {account.spaces.map((item) => (
                <span key={item.space_id} className="rounded-full bg-lavender px-2 py-1 text-xs font-medium">
                  {spaceOf(item.space_id)?.name}
                </span>
              ))}
            </div>
            <p className="text-sm text-muted">{account.spaces.length} space terhubung</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {!account.archived_at && (
              <Button onClick={() => setAdjust((current) => ({ key: current.key + 1, open: true }))}>
                Sesuaikan<span className="sr-only"> saldo</span>
              </Button>
            )}
            <Button variant="secondary" onClick={onEdit}>
              Edit
            </Button>
            {!account.archived_at && (
              <Button variant="tertiary" className="border border-expense text-expense-strong!" onClick={onArchive}>
                Arsipkan
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-4">
          <div className="latar-header flex flex-col gap-2 rounded-card p-6 text-white">
            <p className="flex items-center justify-between gap-2 text-sm font-medium">
              Saldo saat ini
              {total > 0 && !account.archived_at && (
                <span className="rounded-full bg-ink/40 px-2 py-1 text-xs">
                  {((account.balance / total) * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}% dari total
                </span>
              )}
            </p>
            <p className="font-display text-2xl font-bold tabular-nums wrap-anywhere">{formatRupiah(account.balance)}</p>
          </div>
          <Card>
            <h3 className="font-display text-base font-semibold">Alokasi per space</h3>
            <p className="text-xs text-muted">
              {account.spaces.length > 1 ? "Uang di akun ini terbagi ke:" : "Akun ini dipakai di satu space saja."}
            </p>
            <ul className="flex flex-col gap-2">
              {account.spaces.map((item) => (
                <li key={item.space_id} className="flex items-center gap-2 rounded-tile bg-bg p-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{spaceOf(item.space_id)?.name}</span>
                    <span className="block text-xs text-muted">{spaceOf(item.space_id) && SPACE_KINDS[spaceOf(item.space_id)!.kind]}</span>
                  </span>
                  <span className="text-sm font-semibold tabular-nums">{formatRupiah(item.balance)}</span>
                </li>
              ))}
            </ul>
            <p className="flex justify-between gap-2 border-t border-lavender pt-2 text-sm font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatRupiah(account.balance)}</span>
            </p>
          </Card>
        </div>
        <Card>
          <h3 className="font-display text-base font-semibold">Perhitungan saldo</h3>
          <p className="text-xs text-muted">Pergerakan saldo sejak akun dibuat</p>
          <dl className="flex flex-col divide-y divide-lavender rounded-tile border border-line/40 text-sm">
            {rows.map(([label, value, icon], i) => (
              <div key={label} className="flex items-center gap-2 p-2">
                <dt className="flex flex-1 items-center gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lavender">
                    <Icon name={icon} size={16} />
                  </span>
                  {label}
                </dt>
                <dd className={`font-semibold tabular-nums ${i ? tint([sums.income, -sums.expense, sums.transfer, sums.adjustment][i - 1]) : ""}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="flex justify-between gap-4 rounded-tile bg-blue p-4 text-sm font-semibold">
            <span>Saldo akhir</span>
            <span className="tabular-nums">{formatRupiah(account.balance)}</span>
          </p>
        </Card>
      </div>

      <Card>
        <h3 className="font-display text-base font-semibold">Riwayat akun</h3>
        {hidden && <p className="text-xs text-muted">Sebagian hitungan berasal dari space yang udah kamu tinggalkan; rinciannya nggak ditampilkan.</p>}
        {history.length === 0 && !hidden && <p className="text-sm text-muted">Belum ada transaksi di akun ini.</p>}
        <ul className="grid gap-2 empty:hidden lg:grid-cols-3">
          {history.map((t) => {
            const sign = t.kind === "income" || t.to_account_id === account.id ? 1 : -1;
            return (
              <li key={t.id} className="flex min-w-0 items-center gap-2 rounded-tile bg-bg p-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lavender">
                  <Icon name={t.kind === "transfer" ? "swap_horiz" : t.kind === "income" ? "arrow_downward" : "arrow_upward"} size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{t.adjustment ? `Penyesuaian: ${t.note}` : t.note || KIND_LABEL[t.kind]}</span>
                  <span className="block truncate text-xs text-muted">
                    {longDate(t.date)}, {spaceOf(t.space_id)?.name}
                  </span>
                </span>
                <span className={`shrink-0 text-sm font-semibold tabular-nums ${tint(sign * t.amount)}`}>{formatSigned(sign * t.amount)}</span>
              </li>
            );
          })}
        </ul>
      </Card>
      {adjust.key > 0 && (
        <AdjustSheet key={adjust.key} account={account} spaces={spaces} open={adjust.open} onClose={() => setAdjust((current) => ({ ...current, open: false }))} />
      )}
    </div>
  );
}
