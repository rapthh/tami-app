import { groupByKind, sumBalance, type Account } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { MenuRow } from "../menu-row";
import { Card } from "../ui/card";
import { Icon } from "../ui/icon";

const chevron = (
  <span className="flex text-muted">
    <Icon name="chevron_right" />
  </span>
);

/** Card My Wallet di Beranda (DESIGN.md 10.3). `accounts` hanya yang aktif. */
export function WalletSummary({ accounts }: { accounts: Account[] }) {
  if (accounts.length === 0) {
    return (
      <Card href="/lainnya/wallet" tone="bg-blue">
        <span className="flex items-center gap-4">
          <MenuRow
            icon="account_balance_wallet"
            tone="white"
            title="Belum ada akun"
            description="Tambah bank, e-wallet, atau dompet tunai kamu."
          />
          {chevron}
        </span>
      </Card>
    );
  }

  return (
    <Card href="/lainnya/wallet" padding="p-0" className="overflow-hidden">
      <span className="flex flex-col divide-y divide-white">
        {groupByKind(accounts).map((group) => (
          <span key={group.value} className={`flex min-h-18 items-center gap-4 p-4 ${group.card}`}>
            <MenuRow
              icon={group.icon}
              tone={group.onCard}
              title={group.label}
              description={
                <span className="block truncate">
                  {group.accounts.length === 1 ? group.accounts[0].name : `${group.accounts.length} akun`}
                </span>
              }
            />
            <span className="shrink-0 text-sm font-semibold tabular-nums">{formatRupiah(sumBalance(group.accounts))}</span>
          </span>
        ))}
        <span className="flex h-12 items-center justify-between px-4 text-sm font-semibold">
          Kelola akun
          {chevron}
        </span>
      </span>
    </Card>
  );
}
