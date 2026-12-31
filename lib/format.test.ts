import assert from "node:assert/strict";
import { test } from "node:test";
import { amountSize, firstName, formatRupiah, initials } from "./format.ts";

test("rupiah: titik ribuan, tanpa spasi, mengecil kalau panjang", () => {
  assert.equal(formatRupiah(0), "Rp0");
  assert.equal(formatRupiah(14850000), "Rp14.850.000");
  assert.equal(formatRupiah(-250000), "-Rp250.000");
  assert.equal(amountSize("Rp0"), "text-3xl");
  assert.equal(amountSize("Rp1.000"), "text-2xl");
  assert.equal(amountSize("Rp1.850.000"), "text-2xl");
  assert.equal(amountSize("Rp14.850.000"), "text-2xl");
  assert.equal(amountSize("Rp114.850.000"), "text-xl");
  assert.equal(amountSize("Rp99.999.999.999"), "text-lg");
});

test("nama depan dan inisial", () => {
  assert.equal(firstName("  Sasa Putri "), "Sasa");
  assert.equal(firstName("   "), "");
  assert.equal(initials("sasa putri ayu", "x@y.z"), "SA");
  assert.equal(initials("Ripat", "x@y.z"), "RI");
  assert.equal(initials("", "budi@y.z"), "B");
  assert.equal(initials("😀 Putri", "x@y.z"), "😀P");
});
