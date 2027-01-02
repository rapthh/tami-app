"use client";

import { kindOf, type Account, type Portion } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { SPACE_KINDS, type Space } from "@/lib/spaces";
import { formatSigned, longDate } from "@/lib/transactions";
import type { getAccountActivity } from "@/lib/accounts-data";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Icon } from "../ui/icon";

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
};

/** Detail akun (acuan my_wallet/detail_dompet): saldo, jatah tiap space, perhitungan, dan riwayat. */
export function AccountDetail({ account, spaces, total, activity, onBack, onEdit }: Props) {
  const kind = kindOf(account.kind);
  const spaceOf = (id: string) => spaces.find((space) => space.id === id);
  const sums = activity.sums.find((row) => row.account_id === account.id) ?? { income: 0, expense: 0, transfer: 0 };
  const history = activity.recent.filter((t) => t.account_id === account.id || t.to_account_id === account.id).slice(0, 5);
  const rows: [string, string][] = [
    ["Saldo awal", formatRupiah(account.opening_balance)],
    ["Pemasukan", formatSigned(sums.income)],
    ["Pengeluaran", formatSigned(-sums.expense)],
    ["Transfer", formatSigned(sums.transfer)],
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="flex flex-col gap-2">
          <Button variant="tertiary" icon="arrow_back" className="-ml-4 self-start" onClick={onBack} id="kembali-wallet">
            Kembali ke My Wallet
          </Button>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="truncate font-display text-2xl font-bold">{account.name}</h2>
              <p className="flex flex-wrap gap-2 text-xs font-medium">
                <span className="rounded-full bg-blue px-2 py-1">{kind.label}</span>
                {account.spaces.map((item) => (
                  <span key={item.space_id} className="rounded-full bg-lavender px-2 py-1">
                    {spaceOf(item.space_id)?.name}
                  </span>
                ))}
              </p>
            </div>
            <Button variant="secondary" className="shrink-0" onClick={onEdit}>
              Edit
            </Button>
          </div>
        </div>
      </Card>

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
        <div className="flex flex-col gap-4">
          <Card>
            <h3 className="font-display text-base font-semibold">Perhitungan saldo</h3>
            <dl className="flex flex-col divide-y divide-lavender text-sm">
              {rows.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 py-2 font-semibold">
                <dt>Saldo akhir</dt>
                <dd className="tabular-nums">{formatRupiah(account.balance)}</dd>
              </div>
            </dl>
          </Card>
          <Card>
            <h3 className="font-display text-base font-semibold">Riwayat akun</h3>
            {history.length === 0 && <p className="text-sm text-muted">Belum ada transaksi di akun ini.</p>}
            <ul className="flex flex-col divide-y divide-lavender">
              {history.map((t) => {
                const sign = t.kind === "income" || t.to_account_id === account.id ? 1 : -1;
                return (
                  <li key={t.id} className="flex items-center gap-2 py-2">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-lavender">
                      <Icon name={t.kind === "transfer" ? "swap_horiz" : t.kind === "income" ? "arrow_downward" : "arrow_upward"} size={16} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{t.note || KIND_LABEL[t.kind]}</span>
                      <span className="block truncate text-xs text-muted">
                        {longDate(t.date)}, {spaceOf(t.space_id)?.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{formatSigned(sign * t.amount)}</span>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
