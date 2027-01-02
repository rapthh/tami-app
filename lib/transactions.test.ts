import assert from "node:assert/strict";
import { test } from "node:test";
import type { Account } from "./accounts.ts";
import {
  matches,
  NO_FILTERS,
  shortAmount,
  type Filters,
  accountChoices,
  amountText,
  categoryChoices,
  checkAmount,
  checkDate,
  checkNote,
  checkToAccount,
  dayLabel,
  formatSigned,
  groupByDay,
  monthLabel,
  parseCategoryInput,
  parseMonth,
  parseTransactionInput,
  rowText,
  shiftMonth,
  type Category,
  type Transaction,
} from "./transactions.ts";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

const transaction = (over: Partial<Transaction>): Transaction => ({
  id: "t",
  kind: "expense",
  amount: 1000,
  date: "2026-12-31",
  account_id: A,
  to_account_id: null,
  category_id: null,
  adjustment: false,
  note: "",
  created_at: "2026-12-31T01:00:00Z",
  archived_at: null,
  ...over,
});

test("uang: tanda, arus kas, dan jumlah harian tanpa transfer", () => {
  assert.equal(amountText(transaction({ kind: "income", amount: 500_000 })), "+Rp500.000");
  assert.equal(amountText(transaction({ amount: 125_000 })), "-Rp125.000");
  assert.equal(amountText(transaction({ kind: "transfer", amount: 1_500_000 })), "Rp1.500.000");
  assert.equal(formatSigned(0), "Rp0");

  const days = groupByDay([
    transaction({ id: "lama", date: "2026-12-29", kind: "transfer", amount: 9 }),
    transaction({ id: "masuk", kind: "income", amount: 500 }),
    transaction({ id: "keluar", amount: 125, created_at: "2026-12-31T02:00:00Z" }),
    transaction({ id: "pindah", kind: "transfer", amount: 200 }),
  ]);
  assert.deepEqual(
    days.map((day) => [day.date, day.total]),
    [
      ["2026-12-31", 375],
      ["2026-12-29", null],
    ],
  );
  assert.equal(days[0].transactions[0].id, "keluar");
});

test("batas isian", () => {
  assert.match(checkAmount(0)!, /Isi nominalnya/);
  assert.equal(checkAmount(99_999_999_999), undefined);
  assert.match(checkAmount(100_000_000_000)!, /Kegedean/);
  assert.match(checkDate("", "2026-12-31")!, /Pilih tanggalnya/);
  assert.match(checkDate("2027-01-01", "2026-12-31")!, /tanggal nanti/);
  assert.match(checkDate("1999-12-31", "2026-12-31")!, /Kelamaan/);
  assert.equal(checkDate("2000-01-01", "2026-12-31"), undefined);
  assert.match(checkToAccount("", A)!, /tujuannya/);
  assert.match(checkToAccount(A, A)!, /beda/);
  assert.equal(checkToAccount(B, A), undefined);
  assert.equal(checkNote("a".repeat(80)), undefined);
  assert.match(checkNote("a".repeat(81))!, /80 karakter/);
});

test("server menolak transaksi dan kategori yang tidak sah", () => {
  // 20.00 UTC tanggal 31: di WIT sudah tanggal 1, jadi besok masih diterima, lusa tidak.
  const now = new Date("2026-12-31T20:00:00Z");
  const good = { id: A, kind: "expense", amount: 1, date: "2027-01-01", account_id: A, to_account_id: null, category_id: null, note: " x " };
  assert.deepEqual(parseTransactionInput(good, now), { ...good, note: "x" });
  const transfer = { ...good, kind: "transfer", to_account_id: B };
  assert.ok(parseTransactionInput(transfer, now));
  for (const bad of [
    null,
    { ...good, id: "1" },
    { ...good, kind: "penyesuaian" },
    { ...good, amount: 0 },
    { ...good, amount: -5 },
    { ...good, amount: 1.5 },
    { ...good, amount: "5" },
    { ...good, amount: 100_000_000_000 },
    { ...good, date: "2027-01-02" },
    { ...good, date: "2026-02-30" },
    { ...good, date: "1999-12-31" },
    { ...good, account_id: "x" },
    { ...good, to_account_id: B },
    { ...good, category_id: "x" },
    { ...good, note: "a".repeat(81) },
    { ...transfer, to_account_id: A },
    { ...transfer, to_account_id: null },
    { ...transfer, category_id: B },
  ]) {
    assert.equal(parseTransactionInput(bad, now), null, JSON.stringify(bad));
  }
  assert.deepEqual(parseCategoryInput({ id: A, kind: "income", name: " Komisi " }), { id: A, kind: "income", name: "Komisi" });
  assert.equal(parseCategoryInput({ id: A, kind: "transfer", name: "x" }), null);
  assert.equal(parseCategoryInput({ id: A, kind: "income", name: "a".repeat(41) }), null);
});

test("tanggal dan bulan", () => {
  assert.equal(dayLabel("2026-12-31", "2026-12-31"), "Hari ini, 31 Des");
  assert.equal(dayLabel("2026-12-31", "2027-01-01"), "Kemarin, 31 Des");
  assert.equal(dayLabel("2026-12-29", "2026-12-31"), "Sel, 29 Des");
  assert.equal(monthLabel("2026-11"), "November 2026");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2027-01", -1), "2026-12");
  assert.equal(parseMonth("2026-11", "2026-12", "2026-12"), "2026-11");
  for (const bad of [undefined, "2027-01", "1999-12", "2026-13", "abc", ["2026-11"]]) {
    assert.equal(parseMonth(bad, "2026-12", "2026-12"), "2026-12");
  }
});

test("isi baris dan pilihan form", () => {
  const account = (id: string, kind: Account["kind"], archived = false): Account => ({
    id,
    kind,
    name: id,
    opening_balance: 0,
    balance: 0,
    created_at: id,
    archived_at: archived ? "x" : null,
  });
  const accounts = [account("Dompet", "cash"), account("BCA", "bank"), account("Lama", "bank", true)];
  assert.deepEqual(accountChoices(accounts).map((a) => a.id), ["BCA", "Dompet"]);
  assert.deepEqual(accountChoices(accounts, ["Lama"]).map((a) => a.id), ["BCA", "Lama", "Dompet"]);

  const category = (id: string, sort: number, archived = false): Category => ({
    id,
    kind: "expense",
    name: id,
    icon: "movie",
    sort,
    created_at: id,
    archived_at: archived ? "x" : null,
  });
  const categories = [category("Jajan", 100), category("Makan", 1), category("Usang", 2, true)];
  assert.deepEqual(categoryChoices(categories, "expense").map((c) => c.id), ["Makan", "Jajan"]);
  assert.deepEqual(categoryChoices(categories, "expense", ["Usang"]).map((c) => c.id), ["Makan", "Usang", "Jajan"]);
  assert.deepEqual(categoryChoices(categories, "income"), []);

  const row = (over: Partial<Transaction>) => {
    const { title, description } = rowText(transaction({ account_id: "BCA", ...over }), accounts, categories);
    return [title, description];
  };
  assert.deepEqual(row({ note: "Bakso", category_id: "Makan" }), ["Bakso", "Makan, BCA"]);
  assert.deepEqual(row({ category_id: "Makan" }), ["Makan", "BCA"]);
  assert.deepEqual(row({}), ["Tanpa kategori", "BCA"]);
  assert.deepEqual(row({ kind: "transfer", to_account_id: "Lama" }), ["Transfer", "BCA ke Lama"]);
});

test("cari dan saring: catatan, kategori, akun asal atau tujuan", () => {
  const t = { kind: "transfer", note: "Isi saldo", account_id: "a", to_account_id: "b", category_id: null } as Transaction;
  const accounts = [{ id: "a", name: "BCA" }, { id: "b", name: "OVO" }] as Account[];
  const hit = (filters: Partial<Filters>) => matches(t, { ...NO_FILTERS, ...filters }, accounts, []);
  assert.ok(hit({ query: " saldo " }) && hit({ query: "ovo" }) && hit({ account: "b" }) && hit({ kind: "transfer" }));
  assert.ok(!hit({ query: "makan" }) && !hit({ account: "c" }) && !hit({ category: "x" }) && !hit({ kind: "income" }));
  assert.equal(shortAmount(50_000), "50rb");
  assert.equal(shortAmount(1_000_000), "1jt");
});
