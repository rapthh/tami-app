"use client";

import { useId, useState } from "react";
import { activeAccounts, groupDigits, parseRupiah, randomId, type Account } from "@/lib/accounts";
import { rejection } from "@/lib/balance";
import { formatRupiah } from "@/lib/format";
import { checkSavingsName, FREQUENCIES, savedTotal, type Deposit, type Frequency, type Savings } from "@/lib/savings";
import { cancelDeposit, saveDeposit, saveSavings, setSavingsArchived } from "@/lib/savings-actions";
import { checkAmount, checkDate, dateString, longDate } from "@/lib/transactions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { Button } from "../ui/button";
import { FormAlert } from "../ui/form-alert";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";
import { Select } from "../ui/select";

const MESSAGES = {
  lebih: "Yang ditandai jadi tabungan bakal lebih besar dari saldo akun tujuannya. Kecilin nominalnya.",
  inactive: "Tabungan ini udah diarsipkan. Tutup, lalu cek lagi daftarnya.",
};

type Sheet = { open: boolean; onClose: () => void; onClosed: () => void; onSaved: (message: string) => void };

type SavingsProps = Sheet & {
  /** null = tabungan baru. */
  item: Savings | null;
  deposits: Deposit[];
  accounts: Account[];
  onDeposit: () => void;
};

/** Buat, lihat, ubah, dan arsipkan tabungan berikut jadwalnya (DESIGN.md 19). */
export function SavingsSheet({ item, deposits, accounts, onDeposit, open, onClose, onClosed, onSaved }: SavingsProps) {
  const formId = useId();
  const [id] = useState(() => item?.id ?? randomId());
  const [name, setName] = useState(item?.name ?? "");
  const [chosen, setChosen] = useState<string[]>(item?.accountIds ?? []);
  const [frequency, setFrequency] = useState<Frequency | "">(item?.frequency ?? "");
  const [amount, setAmount] = useState(item?.amount ? groupDigits(String(item.amount)) : "");
  const [start, setStart] = useState(() => item?.start_date ?? dateString(new Date()));
  const [cancelling, setCancelling] = useState<string>();
  const [confirming, setConfirming] = useState<string>();
  const [cancelError, setCancelError] = useState<string>();
  const [changed, setChanged] = useState(false);
  const nameOf = (accountId: string) => accounts.find((a) => a.id === accountId)?.name ?? "?";

  const { form, field, failure, busy } = useAuthForm(
    { nama: ({ nama }) => checkSavingsName(nama) },
    async ({ nama }) => {
      if (!chosen.length) return { text: "Pilih minimal satu akun tujuan, ya." };
      if (frequency && parseRupiah(amount) < 1) return { text: "Isi nominal jadwalnya, atau pilih Tanpa jadwal." };
      const input = {
        id,
        name: nama.trim(),
        frequency: frequency || null,
        amount: frequency ? parseRupiah(amount) : null,
        start_date: start,
        accountIds: chosen,
      };
      const error = await run(() => saveSavings(item ? "edit" : "add", input), MESSAGES);
      if (error) return { text: error };
      onSaved(item ? "Tabungan diubah" : "Tabungan dibuat");
    },
  );

  async function cancel(deposit: Deposit) {
    if (cancelling) return;
    if (confirming !== deposit.id) return setConfirming(deposit.id);
    setCancelError(undefined);
    setCancelling(deposit.id);
    const error = await run(() => cancelDeposit(deposit.id), MESSAGES, rejection("arsip"));
    setCancelling(undefined);
    setConfirming(undefined);
    setCancelError(error);
  }

  const own = item ? deposits.filter((d) => d.savings_id === item.id) : [];

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={onClosed}
      title={item ? "Ubah tabungan" : "Buat tabungan"}
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={changed}
      submitLabel={item ? "Simpan perubahan" : "Simpan tabungan"}
      detail={
        item
          ? {
              title: item.name,
              editLabel: "Ubah tabungan",
              body: (
                <>
                  <div className="flex flex-col gap-1 rounded-card bg-bg p-4">
                    <p className="text-sm text-muted">Terkumpul</p>
                    <p className="font-display text-2xl font-bold tabular-nums">{formatRupiah(savedTotal(own))}</p>
                    <p className="text-sm text-muted">
                      Disimpan di {item.accountIds.map(nameOf).join(", ")}
                      {item.frequency && item.amount ? ` • ${formatRupiah(item.amount)} ${FREQUENCIES[item.frequency].toLowerCase()}` : ""}
                    </p>
                  </div>
                  <Button icon="add" fullWidth className="shrink-0" onClick={onDeposit}>
                    Setor
                  </Button>
                  <h3 className="font-display text-base font-semibold">Riwayat setoran</h3>
                  {cancelError && <FormAlert>{cancelError}</FormAlert>}
                  {own.length === 0 ? (
                    <p className="text-sm text-muted">Belum ada setoran.</p>
                  ) : (
                    <ul className="flex flex-col divide-y divide-lavender">
                      {own.map((deposit) => (
                        <li key={deposit.id} className="flex items-center gap-2 py-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold tabular-nums">{formatRupiah(deposit.amount)}</p>
                            <p className="truncate text-xs text-muted">
                              {longDate(deposit.date)},{" "}
                              {deposit.from_account_id === deposit.to_account_id
                                ? `ditandai di ${nameOf(deposit.to_account_id)}`
                                : `${nameOf(deposit.from_account_id)} ke ${nameOf(deposit.to_account_id)}`}
                            </p>
                          </div>
                          <Button variant="tertiary" className="shrink-0" loading={cancelling === deposit.id} onClick={() => cancel(deposit)}>
                            {confirming === deposit.id ? "Yakin?" : "Batalkan"}
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              ),
            }
          : undefined
      }
      archive={
        item
          ? {
              label: "Arsipkan tabungan",
              title: `Arsipkan ${item.name}?`,
              body: <p>Uangnya nggak dipindah. Tandanya sebagai tabungan dilepas, dan bisa dipulihkan.</p>,
              run: async () => {
                const error = await run(() => setSavingsArchived(id, true), MESSAGES);
                if (!error) onSaved("Tabungan diarsipkan");
                return error;
              },
            }
          : undefined
      }
    >
      <Input
        label="Nama tabungan"
        autoComplete="off"
        autoCapitalize="sentences"
        {...field("nama")}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setChanged(true);
          field("nama").onChange(event);
        }}
      />
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-semibold">Disimpan di akun (tujuan)</legend>
        <div className="flex flex-col gap-2">
          {activeAccounts(accounts).map((account) => (
            <label
              key={account.id}
              className={`flex h-12 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm ${chosen.includes(account.id) ? "border-primary bg-lavender font-semibold" : "border-control bg-bg"}`}
            >
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={chosen.includes(account.id)}
                onChange={() => {
                  setChanged(true);
                  setChosen((list) => (list.includes(account.id) ? list.filter((x) => x !== account.id) : [...list, account.id]));
                }}
              />
              <span className="min-w-0 flex-1 truncate">{account.name}</span>
              <span className="text-xs text-muted tabular-nums">{formatRupiah(account.balance)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Select
        label="Jadwal nabung"
        value={frequency}
        onChange={(event) => {
          setFrequency(event.target.value as Frequency | "");
          setChanged(true);
        }}
      >
        <option value="">Tanpa jadwal</option>
        {Object.entries(FREQUENCIES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      {frequency && (
        <>
          <RupiahInput
            label="Nominal tiap setor"
            name="nominal"
            value={amount}
            onValueChange={(value) => {
              setAmount(value);
              setChanged(true);
            }}
          />
          <Input
            label="Tanggal mulai"
            type="date"
            value={start}
            onChange={(event) => {
              setStart(event.target.value);
              setChanged(true);
            }}
          />
        </>
      )}
    </FormSheet>
  );
}

/** Setor manual: sumber dan tujuan wajib. */
export function DepositSheet({ item, accounts, open, onClose, onClosed, onSaved }: Sheet & { item: Savings; accounts: Account[] }) {
  const formId = useId();
  const [id] = useState(randomId);
  const active = activeAccounts(accounts);
  const targets = active.filter((a) => item.accountIds.includes(a.id));
  const [to, setTo] = useState(targets[0]?.id ?? "");
  const [from, setFrom] = useState(() => active.find((a) => !item.accountIds.includes(a.id))?.id ?? active[0]?.id ?? "");
  const [amount, setAmount] = useState(item.amount ? groupDigits(String(item.amount)) : "");
  const [date, setDate] = useState(() => dateString(new Date()));
  const [changed, setChanged] = useState(false);

  const { form, field, failure, busy } = useAuthForm(
    {
      nominal: ({ nominal }) => checkAmount(parseRupiah(nominal)),
      tanggal: ({ tanggal }) => checkDate(tanggal, dateString(new Date())),
    },
    async ({ nominal, tanggal }) => {
      if (!from || !to) return { text: "Pilih sumber dan tujuannya dulu, ya." };
      const input = { id, savings_id: item.id, from, to, amount: parseRupiah(nominal), date: tanggal, note: item.name };
      const error = await run(() => saveDeposit(input), MESSAGES, rejection("simpan"));
      if (error) return { text: error };
      onSaved("Setoran disimpan");
    },
  );

  const pick = (label: string, value: string, set: (v: string) => void, list: Account[]) => (
    <Select
      label={label}
      value={value}
      onChange={(event) => {
        set(event.target.value);
        setChanged(true);
      }}
    >
      {list.map((account) => (
        <option key={account.id} value={account.id}>
          {`${account.name} (${formatRupiah(account.balance)})`}
        </option>
      ))}
    </Select>
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={onClosed}
      title={`Setor ke ${item.name}`}
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={changed}
      submitLabel="Simpan setoran"
      noFooter={!targets.length}
    >
      {!targets.length ? (
        <FormAlert>Akun tujuannya udah nggak aktif. Ubah tabungannya dulu, ya.</FormAlert>
      ) : (
        <>
          {pick("Dari akun (sumber)", from, setFrom, active)}
          {pick("Ke akun (tujuan)", to, setTo, targets)}
          <RupiahInput
            label="Nominal"
            {...field("nominal")}
            value={amount}
            onValueChange={(value) => {
              setAmount(value);
              setChanged(true);
            }}
          />
          <Input
            label="Tanggal"
            type="date"
            {...field("tanggal")}
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setChanged(true);
              field("tanggal").onChange(event);
            }}
          />
          <p className="rounded-card bg-blue p-4 text-sm">
            {from === to
              ? "Sumber dan tujuan sama: saldo akun tetap, uangnya cuma ditandai sebagai tabungan."
              : "Uangnya pindah dari sumber ke tujuan. Total saldo tetap sama."}
          </p>
        </>
      )}
    </FormSheet>
  );
}
