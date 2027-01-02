import assert from "node:assert/strict";
import { test } from "node:test";
import {
  checkAccountName,
  checkBalance,
  editRupiah,
  groupByKind,
  groupDigits,
  parseAccountInput,
  isUuid,
  parseRupiah,
  pastedDigits,
  randomId,
  totalBalance,
  type Account,
} from "./accounts.ts";

test("ketik rupiah: titik ribuan, nol depan dan selain angka dibuang", () => {
  assert.equal(groupDigits("1500000"), "1.500.000");
  assert.equal(editRupiah("", "007", 3).text, "7");
  assert.equal(editRupiah("", "0", 1).text, "0");
  assert.equal(editRupiah("1", "1a", 2).text, "1");
  assert.equal(editRupiah("5", "-5,", 3).text, "5");
  // Hapus satu angka tidak boleh dianggap desimal.
  assert.equal(editRupiah("1.500", "1.50", 4, "deleteContentBackward").text, "150");
  // Angka kepanjangan tidak dipotong atau dibulatkan.
  assert.equal(groupDigits("12345678901234567890"), "12.345.678.901.234.567.890");
});

test("ketik rupiah: kursor tetap di antara angka yang sama", () => {
  // Sisip 9 sesudah "1": "19.500" -> kursor sesudah 9.
  assert.deepEqual(editRupiah("1.500", "19.500", 2), { text: "19.500", caret: 2 });
  // Backspace tepat sesudah titik menghapus angka sebelum titik.
  assert.deepEqual(editRupiah("12.500", "12500", 2, "deleteContentBackward"), { text: "1.500", caret: 1 });
  // Delete tepat sebelum titik menghapus angka sesudah titik.
  assert.deepEqual(editRupiah("12.500", "12500", 2, "deleteContentForward"), { text: "1.200", caret: 3 });
  assert.deepEqual(editRupiah("1.000", ".000", 0, "deleteContentBackward"), { text: "0", caret: 0 });
});

test("tempel rupiah dan batas saldo", () => {
  assert.equal(pastedDigits("Rp 1.500.000,00"), "1500000");
  assert.equal(pastedDigits(" 1,500,000.00 "), "1500000");
  assert.equal(pastedDigits("1.500"), "1500");
  assert.equal(parseRupiah(""), 0);
  assert.equal(checkBalance("99.999.999.999"), undefined);
  assert.match(checkBalance("100.000.000.000")!, /Kegedean/);
});

test("nama akun", () => {
  assert.match(checkAccountName("   ")!, /Kasih nama/);
  assert.equal(checkAccountName("a".repeat(40)), undefined);
  assert.equal(checkAccountName("😀".repeat(40)), undefined);
  assert.match(checkAccountName("a".repeat(41))!, /40 karakter/);
});

test("server menolak isian yang tidak sah", () => {
  assert.ok(isUuid(randomId()));
  assert.notEqual(randomId(), randomId());
  const good = { id: "11111111-1111-4111-8111-111111111111", kind: "bank", name: " BCA ", shares: [{ space_id: "00000000-0000-4000-8000-000000000009", share: 1000 }] };
  assert.deepEqual(parseAccountInput(good), { ...good, name: "BCA" });
  for (const bad of [
    null,
    { ...good, id: "1" },
    { ...good, kind: "emoney" },
    { ...good, name: " " },
    { ...good, shares: [] },
    { ...good, shares: [{ space_id: good.id, share: -1 }] },
    { ...good, shares: [{ space_id: good.id, share: 1.5 }] },
    { ...good, shares: [{ space_id: "x", share: 1 }] },
    { ...good, shares: [good.shares[0], good.shares[0]] },
    { ...good, shares: [{ space_id: good.id, share: 100_000_000_000 }] },
  ]) {
    assert.equal(parseAccountInput(bad), null);
  }
});

test("total hanya akun aktif, grup sesuai urutan jenis", () => {
  const account = (kind: Account["kind"], opening_balance: number, archived = false): Account => ({
    id: kind,
    kind,
    name: kind,
    opening_balance: 0,
    balance: opening_balance,
    created_at: "2026-12-31T00:00:00Z",
    archived_at: archived ? "2026-12-31T01:00:00Z" : null,
  });
  const accounts = [account("cash", 50_000), account("bank", 1_000_000), account("ewallet", 7, true)];
  assert.equal(totalBalance(accounts), 1_050_000);
  assert.equal(totalBalance([]), 0);
  assert.deepEqual(
    groupByKind(accounts).map((group) => group.value),
    ["bank", "ewallet", "cash"],
  );
});
