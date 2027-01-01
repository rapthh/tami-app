"use client";

import { useId, useState } from "react";
import { activeAccounts, groupDigits, KINDS, kindOf, parseRupiah, randomId, type Account } from "@/lib/accounts";
import { rejection, shortfall } from "@/lib/balance";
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
  rowText,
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
  function lacking(next: { kind?: Type; from?: string } = {}) {
    const account = seen.find((a) => a.id === (next.from ?? from));
    return account ? shortfall(account, transaction, { kind: next.kind ?? kind, amount: parseRupiah(amount) }) : 0;
  }
  const short = lacking();
  const warn = (next?: { kind?: Type; from?: string }) => {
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

  let archive;
  if (transaction) {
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
      submitLabel={transaction ? "Simpan perubahan" : "Simpan transaksi"}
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
              {accountSelect(kind === "transfer" ? "Dari akun" : "Akun", "akun", from, setFrom)}
              {kind === "transfer" ? (
                accountSelect("Ke akun", "tujuan", to, setTo)
              ) : (
                <Select
                  label="Kategori"
                  readOnly={busy}
                  value={category[kind]}
                  onChange={(event) => setCategory({ ...category, [kind]: event.target.value })}
                >
                  <option value="">Tanpa kategori</option>
                  {categoryChoices(categories, kind, [transaction?.category_id, category[kind]]).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name + suffix(item.archived_at)}
                    </option>
                  ))}
                </Select>
              )}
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
            </>
          )}
        </>
      )}
    </FormSheet>
  );
}
