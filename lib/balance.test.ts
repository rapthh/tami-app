import assert from "node:assert/strict";
import { test } from "node:test";
import { balanceAfter, minOpening, rejection, shortageOf, shortfall } from "./balance.ts";

const X = { id: "x", balance: 100_000 };
const expense = (amount: number) => ({ kind: "expense" as const, amount, account_id: "x", to_account_id: null });

test("peringatan nominal: pas Rp0 boleh, lebih satu rupiah kurang", () => {
  assert.equal(shortfall(X, null, expense(100_000)), 0);
  assert.equal(shortfall(X, null, expense(100_001)), 1);
  assert.equal(shortfall(X, null, { kind: "transfer", amount: 125_000 }), 25_000);
  assert.equal(shortfall(X, null, { kind: "income", amount: 125_000 }), 0);
  assert.equal(shortfall(X, null, expense(0)), 0);
});

test("peringatan nominal saat ubah: pengaruh lama dibuang dulu", () => {
  // Saldo 20.000 sesudah pengeluaran 80.000: dinaikkan ke 100.000 boleh, 100.001 kurang Rp1.
  const after = { id: "x", balance: 20_000 };
  assert.equal(shortfall(after, expense(80_000), expense(100_000)), 0);
  assert.equal(shortfall(after, expense(80_000), expense(100_001)), 1);
  // Akun yang sudah minus: yang tidak menurunkan saldo boleh, yang menurunkan tidak.
  const minus = { id: "x", balance: -30_000 };
  assert.equal(shortfall(minus, expense(80_000), expense(80_000)), 0);
  assert.equal(shortfall(minus, expense(80_000), expense(70_000)), 0);
  assert.equal(shortfall(minus, expense(80_000), expense(80_001)), 30_001);
  // Akun asal yang baru tadinya tujuan transfer: uang masuk lama ikut dibuang.
  const old = { kind: "transfer" as const, amount: 50_000, account_id: "lain", to_account_id: "x" };
  assert.equal(shortfall({ id: "x", balance: 60_000 }, old, expense(20_000)), 10_000);
  // Pindah akun: pengaruh lama tidak menyentuh akun ini.
  assert.equal(shortfall(X, { ...expense(80_000), account_id: "lain" }, expense(100_001)), 1);
});

test("batas saldo awal: sebesar yang sudah terpakai; saldo minus dihitung 0", () => {
  assert.equal(minOpening({ opening_balance: 100_000, balance: 20_000 }), 80_000);
  assert.equal(minOpening({ opening_balance: 100_000, balance: -5_000 }), 100_000);
  assert.ok(minOpening({ opening_balance: 100_000, balance: 150_000 }) <= 0);
});

test("penolakan dari database jadi teks, juga untuk akun arsip", () => {
  const details = '{"akun" : "BCA", "kurang" : 25000, "arsip" : false}';
  const shortage = shortageOf({ message: "saldo_kurang", details })!;
  assert.deepEqual(shortage, { akun: "BCA", kurang: 25_000, arsip: false });
  assert.equal(shortageOf({ message: "pilihan_diarsipkan", details: null }), null);
  assert.equal(
    rejection("simpan")(shortage),
    "Belum disimpan. Saldo BCA bakal minus Rp25.000. Cek nominal dan akunnya, atau catat pemasukan dulu.",
  );
  assert.equal(
    rejection("arsip")({ ...shortage, arsip: true }),
    "Belum bisa diarsipkan. Uangnya udah kepakai, saldo BCA bakal minus Rp25.000. Akunnya lagi diarsipkan, pulihkan dulu di My Wallet.",
  );
});

test("pratinjau saldo: pengaruh lama dibuang, berlaku juga untuk akun tujuan", () => {
  const a = { id: "a", balance: 100_000 };
  const b = { id: "b", balance: 5_000 };
  const old = { kind: "expense", amount: 20_000, account_id: "a", to_account_id: null } as const;
  const move = { kind: "transfer", amount: 50_000, account_id: "a", to_account_id: "b" } as const;
  assert.equal(balanceAfter(a, old, move), 70_000);
  assert.equal(balanceAfter(b, old, move), 55_000);
  assert.equal(balanceAfter(a, null, { ...old, kind: "income" }), 120_000);
});
