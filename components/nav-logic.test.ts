import assert from "node:assert/strict";
import { test } from "node:test";
import { activeIndex, boxAt, isDrag, nearestIndex, shouldCloseSheet, slideClass, type Box } from "./nav-logic.ts";

const hrefs = ["/transaksi", "/jadwal", "/", "/goals", "/lainnya"];
// Lima slot selebar 67; yang tengah lingkaran Beranda 64x64 yang naik ke atas.
const boxes: Box[] = [0, 1, 2, 3, 4].map((i) =>
  i === 2
    ? { x: i * 67 + 1.5, y: -17, width: 64, height: 64, border: 4 }
    : { x: i * 67, y: 3, width: 67, height: 48, border: 0 },
);

test("menu aktif mengikuti rute", () => {
  assert.equal(activeIndex("/", hrefs), 2);
  assert.equal(activeIndex("/goals", hrefs), 3);
  assert.equal(activeIndex("/goals/abc", hrefs), 3);
  assert.equal(activeIndex("/goalsku", hrefs), -1);
  assert.equal(activeIndex("/komponen", hrefs), -1);
});

test("arah geser isi mengikuti urutan", () => {
  assert.equal(slideClass(0, 4), "geser-maju");
  assert.equal(slideClass(3, 2), "geser-mundur");
  assert.equal(slideClass(2, 2), "");
  assert.equal(slideClass(-1, 2), "");
  assert.equal(slideClass(2, -1), "");
});

test("item terdekat dari posisi jari", () => {
  assert.equal(nearestIndex(-50, boxes), 0);
  assert.equal(nearestIndex(100, boxes), 1);
  assert.equal(nearestIndex(150, boxes), 2);
  assert.equal(nearestIndex(999, boxes), 4);
});

test("indikator dibatasi dan membesar mulus menuju Beranda", () => {
  assert.equal(boxAt(-50, boxes).x, 0);
  assert.equal(boxAt(999, boxes).x, 4 * 67);
  const half = boxAt((100.5 + 167.5) / 2, boxes);
  assert.deepEqual(half, { x: 134 - 65.5 / 2, y: -7, width: 65.5, height: 56, border: 2 });
});

test("ambang tap, geser, dan tutup sheet", () => {
  assert.equal(isDrag(7), false);
  assert.equal(isDrag(-8), true);
  assert.equal(shouldCloseSheet(96, 0), false);
  assert.equal(shouldCloseSheet(97, 0), true);
  assert.equal(shouldCloseSheet(20, 0.6), true);
  assert.equal(shouldCloseSheet(2, 0.6), false);
});
