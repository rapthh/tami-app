"use client";

import { useId, useState } from "react";
import { activeAccounts, groupDigits, KINDS, kindOf, parseRupiah, randomId, MAX_BALANCE, type Account } from "@/lib/accounts";
import { balanceAfter, rejection, shortfall } from "@/lib/balance";
import { formatRupiah } from "@/lib/format";
import {
  accountChoices,
  amountText,
  categoryChoices,
  checkAmount,
  checkDate,
  checkNote,
  checkToAccount,
  dateString,
  longDate,
  monthLabel,
  monthOf,
  QUICK_AMOUNTS,
  rowText,
  shortAmount,
  AMOUNT_COLOR,
  TYPES,
  type Category,
  type CategoryKind,
  type Transaction,
  type Type,
} from "@/lib/transactions";
import { saveTransaction, setTransactionArchived } from "@/lib/transactions-actions";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { TONES } from "../menu-row";
import { ButtonLink } from "../ui/button";
import { ChoiceGroup } from "../ui/choice-group";
import { EmptyState } from "../ui/empty-state";
import { Icon } from "../ui/icon";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";
import { Select } from "../ui/select";

const MESSAGES = {
  saving: "Ini setoran tabungan. Batalkan dari halaman Jadwal, lalu setor ulang.",
  inactive: "Transaksi ini udah diarsipkan. Tutup, lalu cek lagi daftarnya.",
  stale: "Akun atau kategorinya udah nggak aktif. Tutup, lalu coba lagi.",
};

export type Saved = { message: string; id: string; date: string; kind: Type; archived: boolean };

type Props = {
  /** null = Catat transaksi. */
  transaction: Transaction | null;
  initialKind: Type;
  accounts: Account[];
  categories: Category[];
  /** Akun yang terakhir dipakai mencatat. */
  lastAccountId: string | null;
  open: boolean;
  onClose: () => void;
  onSaved: (saved: Saved) => void;
  onClosed: () => void;
};

/** Lingkaran warna jenis di field akun (DESIGN.md 11.8). */
function AccountDot({ account }: { account?: Account }) {
  if (!account) return undefined;
  const kind = kindOf(account.kind);
  return (
    <span className={`flex size-8 items-center justify-center rounded-full text-ink ${TONES[kind.tone]}`}>
      <Icon name={kind.icon} size={16} />
    </span>
  );
}

function initialValues({ transaction, initialKind, accounts, lastAccountId }: Props) {
  const active = accountChoices(accounts);
  const from = transaction?.account_id ?? active.find((a) => a.id === lastAccountId)?.id ?? active[0]?.id ?? "";
  const category: Record<CategoryKind, string> = { income: "", expense: "" };
  if (transaction && transaction.kind !== "transfer") category[transaction.kind] = transaction.category_id ?? "";
  return {
    kind: transaction?.kind ?? initialKind,
    amount: transaction ? groupDigits(String(transaction.amount)) : "",
    from,
    // "Ke akun" terisi sendiri hanya kalau akunnya pas dua.
    to: transaction?.to_account_id ?? (active.length === 2 ? (active.find((a) => a.id !== from)?.id ?? "") : ""),
    category,
    // Tanggal perangkat, supaya benar di WITA dan WIT.
    date: transaction?.date ?? dateString(new Date()),
    note: transaction?.note ?? "",
  };
}

/** Catat, Ubah, dan Arsipkan transaksi (DESIGN.md 11.4 dan 11.6). Di-mount ulang tiap dibuka. */
export function TransactionSheet(props: Props) {
  const { transaction, accounts, categories, open, onClose, onSaved, onClosed } = props;
  const formId = useId();
  // Sekali per sheet, supaya coba lagi sesudah koneksi putus tidak membuat transaksi dobel.
  const [id] = useState(() => transaction?.id ?? randomId());
  const [initial] = useState(() => initialValues(props));
  const [kind, setKind] = useState<Type>(initial.kind);
  const [amount, setAmount] = useState(initial.amount);
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  // Kategori diingat per jenis.
  const [category, setCategory] = useState(initial.category);
  const [date, setDate] = useState(initial.date);
  const [note, setNote] = useState(initial.note);

  const changed =
    parseRupiah(amount) !== parseRupiah(initial.amount) ||
    from !== initial.from ||
    to !== initial.to ||
    category.income !== initial.category.income ||
    category.expense !== initial.category.expense ||
    date !== initial.date ||
    note !== initial.note;
  // Saat Catat, ganti jenis saja belum dianggap isian.
  const dirty = changed || (transaction !== null && kind !== initial.kind);

  const { form, field, failure, busy } = useAuthForm(
    // Urutannya sama dengan field di layar.
    {
      nominal: ({ nominal }) => checkAmount(parseRupiah(nominal)),
      akun: () => undefined,
      tujuan: ({ akun, tujuan }) => (tujuan === undefined ? undefined : checkToAccount(tujuan, akun)),
      tanggal: ({ tanggal }) => checkDate(tanggal, dateString(new Date())),
      catatan: ({ catatan }) => checkNote(catatan),
    },
    async ({ nominal, tanggal, catatan }) => {
      if (transaction && !dirty) return void onClose();
      const transfer = kind === "transfer";
      const input = {
        id,
        kind,
        amount: parseRupiah(nominal),
        date: tanggal,
        account_id: from,
        to_account_id: transfer ? to : null,
        category_id: transfer ? null : category[kind] || null,
        note: catatan.trim(),
      };
      const error = await run(() => saveTransaction(transaction ? "edit" : "add", input), MESSAGES, rejection("simpan"));
      if (error) return { text: error };
      onSaved({ message: `Transaksi ${transaction ? "diubah" : "disimpan"}`, id, date: tanggal, kind, archived: false });
    },
  );

  // Peringatan awal (saldo di layar, bisa basi; yang memutuskan database): muncul sesudah Nominal ditinggalkan atau
  // akun/jenis diganti, lalu ikut isian. Selagi menyimpan memakai saldo sebelum kirim, karena sesudah tersimpan
  // saldonya sudah memuat transaksi ini.
  const [warned, setWarned] = useState(false);
  const [seen, setSeen] = useState(accounts);
  if (!busy && seen !== accounts) setSeen(accounts);
  function lacking(next: { kind?: Type; from?: string; amount?: number } = {}) {
    const account = seen.find((a) => a.id === (next.from ?? from));
    return account ? shortfall(account, transaction, { kind: next.kind ?? kind, amount: next.amount ?? parseRupiah(amount) }) : 0;
  }
  const short = lacking();
  const warn = (next?: { kind?: Type; from?: string; amount?: number }) => {
    if (lacking(next) > 0) setWarned(true);
  };
  const nominal = field("nominal");
  const warning =
    warned && short > 0
      ? `Saldo ${seen.find((a) => a.id === from)!.name} kurang ${formatRupiah(short)}. Kecilin nominalnya, ganti akun, atau catat pemasukan dulu.`
      : undefined;

  const noAccount = !transaction && activeAccounts(accounts).length === 0;
  const needsTwo = kind === "transfer" && activeAccounts(accounts).length < 2 && transaction?.kind !== "transfer";
  const choices = accountChoices(accounts, [transaction?.account_id, transaction?.to_account_id, from, to]);
  const suffix = (archived: string | null) => (archived ? " (diarsipkan)" : "");

  const accountOptions = KINDS.map((group) => {
    const inGroup = choices.filter((account) => account.kind === group.value);
    if (!inGroup.length) return null;
    return (
      <optgroup key={group.value} label={group.label}>
        {inGroup.map((account) => (
          <option key={account.id} value={account.id}>
            {`${account.name} (${formatRupiah(account.balance)})${suffix(account.archived_at)}`}
          </option>
        ))}
      </optgroup>
    );
  });

  const accountSelect = (label: string, name: "akun" | "tujuan", value: string, set: (value: string) => void) => (
    <Select
      label={label}
      {...field(name)}
      value={value}
      onChange={(event) => {
        set(event.target.value);
        field(name).onChange(event);
        if (name === "akun") warn({ from: event.target.value });
      }}
      adornment={AccountDot({ account: choices.find((account) => account.id === value) })}
    >
      {!value && <option value="">Pilih akun</option>}
      {accountOptions}
    </Select>
  );

  const blocked = (title: string, description: string, icon: "account_balance_wallet" | "swap_horiz") => (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      action={
        <ButtonLink href="/lainnya/wallet" variant="primary">
          Buka My Wallet
        </ButtonLink>
      }
    />
  );

  // Nominal cepat lewat event input, sama seperti tempel, supaya format dan cek isiannya ikut jalan.
  function addAmount(event: React.MouseEvent<HTMLButtonElement>, more: number) {
    const input = event.currentTarget.form!.elements.namedItem("nominal") as HTMLInputElement;
    if (input.readOnly) return;
    const total = Math.min(parseRupiah(amount) + more, MAX_BALANCE);
    input.setRangeText(String(total), 0, input.value.length, "end");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    warn({ amount: total });
  }

  // Pratinjau saldo tiap akun yang tersentuh, dari saldo di layar (sama dengan peringatan di atas).
  const next = { kind, amount: parseRupiah(amount), account_id: from, to_account_id: kind === "transfer" ? to : null };
  const previews =
    next.amount > 0
      ? [from, next.to_account_id].flatMap((accountId) => {
          const account = seen.find((a) => a.id === accountId);
          if (!account) return [];
          const after = balanceAfter(account, transaction, next);
          // Saat Ubah tanpa mengubah nominal atau akun, tidak ada yang perlu dipratinjau.
          return after === account.balance ? [] : [{ account, after }];
        })
      : [];

  let archive;
  let detail;
  if (transaction) {
    const nameOf = (accountId: string | null) => accounts.find((a) => a.id === accountId)?.name ?? "?";
    const category = categories.find((item) => item.id === transaction.category_id);
    const rows: [string, string][] = [
      ...(transaction.kind === "transfer"
        ? ([
            ["Dari akun", nameOf(transaction.account_id)],
            ["Ke akun", nameOf(transaction.to_account_id)],
          ] satisfies [string, string][])
        : ([
            ["Kategori", category?.name ?? "Tanpa kategori"],
            ["Akun", nameOf(transaction.account_id)],
          ] satisfies [string, string][])),
      ["Catatan", transaction.note || "-"],
    ];
    detail = {
      title: "Detail transaksi",
      editLabel: "Ubah transaksi",
      body: (
        <>
          <div className="flex flex-col items-center gap-1 rounded-card bg-bg p-4 text-center">
            <p className="text-sm font-semibold text-muted">{TYPES.find((type) => type.value === transaction.kind)!.label}</p>
            <p className={`font-display text-2xl font-bold tabular-nums ${AMOUNT_COLOR[transaction.kind]}`}>{amountText(transaction)}</p>
            <p className="text-sm text-muted">{longDate(transaction.date)}</p>
          </div>
          <dl className="flex flex-col divide-y divide-lavender text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4 py-2">
                <dt className="shrink-0 text-muted">{label}</dt>
                <dd className="min-w-0 text-right font-semibold wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      ),
    };
    const title = rowText(transaction, accounts, categories).title;
    archive = {
      label: "Arsipkan transaksi",
      title: "Arsipkan transaksi ini?",
      body: (
        <>
          <p>
            {title}, {amountText(transaction)}, {longDate(transaction.date)}.
          </p>
          <p>
            Saldo akun dihitung ulang tanpa transaksi ini. Kalau berubah pikiran, pulihkan dari Diarsipkan di halaman Transaksi, bulan{" "}
            {monthLabel(monthOf(transaction.date))}.
          </p>
        </>
      ),
      run: async () => {
        const error = await run(() => setTransactionArchived(id, true), {}, rejection("arsip"));
        if (!error) onSaved({ message: "Transaksi diarsipkan", id, date: transaction.date, kind: transaction.kind, archived: true });
        return error;
      },
    };
  }

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={onClosed}
      title={transaction ? "Ubah transaksi" : "Catat transaksi"}
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={dirty}
      submitLabel={transaction ? "Simpan perubahan" : `Simpan ${TYPES.find((type) => type.value === kind)!.label.toLowerCase()}`}
      detail={detail}
      archive={archive}
      noFooter={noAccount || needsTwo}
    >
      {noAccount ? (
        blocked("Belum ada akun aktif", "Transaksi perlu tempat uangnya. Tambah atau pulihkan satu akun dulu.", "account_balance_wallet")
      ) : (
        <>
          <ChoiceGroup
            legend="Jenis"
            name="jenis"
            columns={3}
            options={TYPES}
            value={kind}
            onChange={(value) => {
              if (busy) return;
              setKind(value);
              warn({ kind: value });
            }}
          />
          {needsTwo ? (
            blocked("Butuh dua akun", "Transfer itu mindahin uang antar akun kamu. Tambah satu akun lagi, ya.", "swap_horiz")
          ) : (
            <>
              <RupiahInput
                label="Nominal"
                {...nominal}
                value={amount}
                onValueChange={setAmount}
                error={nominal.error ?? warning}
                onBlur={(event) => {
                  nominal.onBlur(event);
                  // Tombol yang sedang ditekan jangan sampai tergeser pesan baru.
                  if (!event.relatedTarget?.matches("button:active, a:active")) warn();
                }}
              />
              <div role="group" aria-label="Tambah nominal cepat" className="-mt-2 grid grid-cols-4 gap-2">
                {QUICK_AMOUNTS[kind].map((more) => (
                  <button
                    key={more}
                    type="button"
                    onClick={(event) => addAmount(event, more)}
                    className="h-11 cursor-pointer rounded-full bg-lavender text-xs font-semibold tabular-nums transition-[background-color,scale] duration-(--dur-press) ease-out hover:bg-blue active:scale-[0.97] active:bg-blue"
                  >
                    +{shortAmount(more)}
                  </button>
                ))}
              </div>
              {kind !== "transfer" && (
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-sm font-semibold">Kategori</legend>
                  <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
                    {[{ id: "", name: "Tanpa kategori", icon: "category" as const, archived_at: null }, ...categoryChoices(categories, kind, [transaction?.category_id, category[kind]])].map((item) => {
                      const selected = category[kind] === item.id;
                      return (
                        <label
                          key={item.id}
                          className={`relative flex h-11 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-4 text-xs transition-[background-color,border-color,scale] duration-(--dur-press) ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary active:scale-[0.97] ${
                            selected ? "border-primary bg-lavender font-semibold" : "border-line bg-bg hover:border-primary"
                          }`}
                        >
                          <input
                            type="radio"
                            name="kategori"
                            value={item.id}
                            checked={selected}
                            onChange={() => !busy && setCategory({ ...category, [kind]: item.id })}
                            className="sr-only"
                          />
                          <Icon name={item.icon} size={16} />
                          {item.name + suffix(item.archived_at)}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}
              <div className="grid gap-4 lg:grid-cols-2">
              {accountSelect(kind === "transfer" ? "Dari akun" : "Akun", "akun", from, setFrom)}
              {kind === "transfer" && accountSelect("Ke akun", "tujuan", to, setTo)}
              <Input
                label="Tanggal"
                type="date"
                {...field("tanggal")}
                value={date}
                onChange={(event) => {
                  setDate(event.target.value);
                  field("tanggal").onChange(event);
                }}
              />
              </div>
              <Input
                label="Catatan (opsional)"
                {...field("catatan")}
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  field("catatan").onChange(event);
                }}
                autoComplete="off"
                autoCapitalize="sentences"
              />
              {previews.length > 0 && (
                <dl className="flex flex-col gap-2 rounded-card bg-blue p-4 text-sm">
                  {previews.map(({ account, after }) => (
                    <div key={account.id} className="flex items-center justify-between gap-4">
                      <dt className="min-w-0">
                        <span className="block truncate font-semibold">Saldo {account.name} nanti</span>
                        <span className="block text-xs text-muted">Sekarang {formatRupiah(account.balance)}</span>
                      </dt>
                      <dd className={`shrink-0 font-semibold tabular-nums ${after < 0 ? "text-expense-strong" : ""}`}>{formatRupiah(after)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          )}
        </>
      )}
    </FormSheet>
  );
}
