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
import { useSpaceId } from "../space-scope";
import { TONES } from "../menu-row";
import { ButtonLink } from "../ui/button";
import { ChoiceGroup } from "../ui/choice-group";
import { EmptyState } from "../ui/empty-state";
import { Icon } from "../ui/icon";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";
import { Select } from "../ui/select";

const NOTE_EXAMPLE: Record<Type, string> = {
  income: "Misalnya: bonus proyek",
  expense: "Misalnya: belanja dapur",
  transfer: "Misalnya: isi saldo e-wallet",
};

const MESSAGES = {
  saving: "Ini setoran tabungan atau kontribusi goal. Batalkan dari Jadwal atau Goals, lalu setor ulang.",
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
  /** Izin space; yang memutuskan database. */
  canEdit: boolean;
  canArchive: boolean;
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
  const { transaction, accounts, categories, canEdit, canArchive, open, onClose, onSaved, onClosed } = props;
  const formId = useId();
  const spaceId = useSpaceId();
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
      const error = await run(() => saveTransaction(spaceId, transaction ? "edit" : "add", input), MESSAGES, rejection("simpan"));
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

  const dateInput = (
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
  );
  const noteInput = (
    <Input
      label="Catatan (opsional)"
      {...field("catatan")}
      value={note}
      placeholder={NOTE_EXAMPLE[kind]}
      onChange={(event) => {
        setNote(event.target.value);
        field("catatan").onChange(event);
      }}
      autoComplete="off"
      autoCapitalize="sentences"
    />
  );
  const preview = previews.length > 0 && (
    <dl className={`grid gap-2 text-sm ${previews.length > 1 ? "grid-cols-2" : ""}`}>
      {previews.map(({ account, after }) => (
        <div
          key={account.id}
          className={`flex flex-wrap gap-x-4 gap-y-1 rounded-tile p-4 ${
            previews.length > 1 ? "flex-col" : "items-center justify-between"
          } ${previews.length > 1 && account.id === from ? "bg-lavender" : "bg-blue"}`}
        >
          <dt className="min-w-0">
            <span className="block font-semibold wrap-anywhere">Saldo {account.name} nanti</span>
            <span className="block text-xs text-muted">Sekarang {formatRupiah(account.balance)}</span>
          </dt>
          <dd className={`text-base font-semibold tabular-nums ${after < account.balance ? "text-expense-strong" : "text-income-strong"}`}>{formatRupiah(after)}</dd>
        </div>
      ))}
    </dl>
  );

  let archive;
  let detail;
  if (transaction) {
    const accountOf = (accountId: string | null) => accounts.find((a) => a.id === accountId);
    const category = categories.find((item) => item.id === transaction.category_id);
    const account = (accountId: string | null) => {
      const found = accountOf(accountId);
      return (
        <span className="inline-flex max-w-full items-center gap-1">
          {found && <Icon name={kindOf(found.kind).icon} size={16} />}
          <span className="min-w-0 wrap-anywhere">{found?.name ?? "?"}</span>
        </span>
      );
    };
    const rows: [string, React.ReactNode][] =
      transaction.kind === "transfer"
        ? [
            ["Dari akun", account(transaction.account_id)],
            ["Ke akun", account(transaction.to_account_id)],
          ]
        : [
            [
              "Kategori",
              <span key="kategori" className="inline-flex max-w-full items-center gap-1 rounded-full bg-lavender px-2 py-1 text-xs">
                <Icon name={category?.icon ?? "category"} size={16} />
                <span className="min-w-0 wrap-anywhere">{category?.name ?? "Tanpa kategori"}</span>
              </span>,
            ],
            ["Akun", account(transaction.account_id)],
          ];
    const type = TYPES.find((item) => item.value === transaction.kind)!;
    const badge = transaction.adjustment ? "bg-blue" : { income: "bg-income text-white", expense: "bg-expense text-white", transfer: "bg-blue" }[transaction.kind];
    const fullDate = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${transaction.date}T00:00:00Z`),
    );
    // Penyesuaian tidak bisa diubah: arsipkan, lalu sesuaikan lagi.
    const editable = canEdit && !transaction.adjustment;
    detail = {
      title: "Detail transaksi",
      editLabel: editable ? "Ubah transaksi" : undefined,
      body: (
        <>
          <div className="flex flex-col items-center gap-1 rounded-card bg-bg p-4 text-center">
            <p className={`flex items-center gap-1 rounded-full px-4 py-1 text-xs font-semibold ${badge}`}>
              <Icon name={transaction.adjustment ? "settings" : type.icon} size={16} />
              {transaction.adjustment ? "Penyesuaian saldo" : type.label}
            </p>
            <p className="font-display text-2xl font-bold tabular-nums wrap-anywhere">{amountText(transaction)}</p>
            <p className="text-sm text-muted">{fullDate}</p>
          </div>
          <dl className="flex flex-col divide-y divide-lavender rounded-tile border border-lavender px-4 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex min-h-11 items-center justify-between gap-4 py-2">
                <dt className="shrink-0 text-xs text-muted">{label}</dt>
                <dd className="flex min-w-0 justify-end text-right font-semibold">{value}</dd>
              </div>
            ))}
            <div className="flex flex-col gap-1 py-2">
              <dt className="text-xs text-muted">Catatan</dt>
              <dd className="wrap-anywhere">{transaction.note || "-"}</dd>
            </div>
          </dl>
          {(!canEdit || !canArchive) && <p className="text-xs text-muted">Buat {!canEdit && !canArchive ? "ubah atau arsipkan" : !canEdit ? "ubah" : "arsipkan"}, minta izin ke owner space-nya.</p>}
        </>
      ),
    };
    const row = rowText(transaction, accounts, categories);
    // Saldo tiap akun kalau transaksi ini tidak dihitung lagi.
    const impact = [transaction.account_id, transaction.to_account_id].flatMap((accountId) => {
      const found = seen.find((a) => a.id === accountId);
      return found ? [{ account: found, after: balanceAfter(found, transaction, { ...transaction, amount: 0 }) }] : [];
    });
    if (canArchive)
      archive = {
        label: "Arsipkan transaksi",
        title: "Arsipkan transaksi ini?",
        body: (
          <>
            <div className="flex items-center gap-4 rounded-tile border border-lavender bg-bg p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender">
                <Icon name={row.icon} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{row.title}</span>
                <span className="block text-xs text-muted">
                  {row.account}, {longDate(transaction.date)}
                </span>
              </span>
              <span className={`shrink-0 font-semibold tabular-nums ${AMOUNT_COLOR[transaction.kind]}`}>{amountText(transaction)}</span>
            </div>
            {impact.length > 0 && (
              <div className="flex flex-col gap-2 rounded-tile bg-blue p-4">
                <p className="font-semibold">Dampak ke saldo</p>
                {impact.map(({ account, after }) => (
                  <p key={account.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-full bg-white px-4 py-2 text-xs">
                    <span>Saldo {account.name}</span>
                    <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                      <span className="text-muted">{formatRupiah(account.balance)}</span>
                      <Icon name="arrow_forward" size={16} />
                      <span className="sr-only">jadi</span>
                      <span className={after < 0 ? "text-expense-strong" : ""}>{formatRupiah(after)}</span>
                    </span>
                  </p>
                ))}
              </div>
            )}
            <p className="text-xs text-muted">
              Kalau berubah pikiran, pulihkan dari Diarsipkan di halaman Transaksi, bulan {monthLabel(monthOf(transaction.date))}.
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
                label={`Nominal ${TYPES.find((type) => type.value === kind)!.label.toLowerCase()}`}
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
              <div role="group" aria-label="Tambah nominal cepat" className="-mt-2 grid grid-cols-4 gap-2 lg:flex lg:flex-wrap">
                {QUICK_AMOUNTS[kind].map((more) => (
                  <button
                    key={more}
                    type="button"
                    onClick={(event) => addAmount(event, more)}
                    className="h-11 cursor-pointer rounded-full bg-lavender text-xs lg:h-8 lg:px-3 font-semibold tabular-nums transition-[background-color,scale] duration-(--dur-press) ease-out hover:bg-blue active:scale-[0.97] active:bg-blue"
                  >
                    <span className="lg:hidden">+{shortAmount(more)}</span>
                    <span className="hidden lg:inline">+{formatRupiah(more)}</span>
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
                          className={`relative flex h-11 shrink-0 lg:h-9 cursor-pointer items-center gap-1 rounded-full border px-4 text-xs transition-[background-color,border-color,scale] duration-(--dur-press) ease-out has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary active:scale-[0.97] ${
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
              {kind === "transfer" ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="flex flex-col gap-4 lg:col-span-2 lg:gap-2">
                    {accountSelect("Dari akun", "akun", from, setFrom)}
                    <span aria-hidden="true" className="hidden size-8 items-center justify-center self-center rounded-full bg-lavender lg:flex">
                      <Icon name="arrow_downward" size={16} />
                    </span>
                    {accountSelect("Ke akun", "tujuan", to, setTo)}
                  </div>
                  {preview && <div className="lg:col-span-2">{preview}</div>}
                  {dateInput}
                  {noteInput}
                </div>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {accountSelect(kind === "income" ? "Akun tujuan" : "Akun sumber", "akun", from, setFrom)}
                  {dateInput}
                  <div className="lg:col-span-2">{noteInput}</div>
                  {preview && <div className="lg:col-span-2">{preview}</div>}
                </div>
              )}
            </>
          )}
        </>
      )}
    </FormSheet>
  );
}
