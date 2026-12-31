// Logika murni navbar dan bottom sheet (tanpa DOM) supaya bisa dites dengan `node --test`.

export type Box = { x: number; y: number; width: number; height: number; border: number };

/** Indeks menu untuk sebuah rute; -1 kalau rutenya bukan salah satu menu. */
export function activeIndex(pathname: string, hrefs: readonly string[]) {
  return hrefs.findIndex((href) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)));
}

/** Kelas geser isi (DESIGN.md 8.3). "" = tanpa animasi: rute di luar daftar atau tidak pindah. */
export function slideClass(from: number, to: number) {
  if (from < 0 || to < 0 || from === to) return "";
  return to > from ? "geser-maju" : "geser-mundur";
}

const center = (box: Box) => box.x + box.width / 2;

export function nearestIndex(x: number, boxes: readonly Box[]) {
  let best = 0;
  boxes.forEach((box, i) => {
    if (Math.abs(center(box) - x) < Math.abs(center(boxes[best]) - x)) best = i;
  });
  return best;
}

/** Kotak indikator saat pusatnya di `x`: dibatasi item pertama sampai terakhir, diinterpolasi di antaranya. */
export function boxAt(x: number, boxes: readonly Box[]): Box {
  const clamped = Math.min(center(boxes[boxes.length - 1]), Math.max(center(boxes[0]), x));
  const next = Math.max(1, boxes.findIndex((box) => center(box) >= clamped));
  const a = boxes[next - 1];
  const b = boxes[next];
  const t = (clamped - center(a)) / (center(b) - center(a));
  const mix = (from: number, to: number) => from + (to - from) * t;
  const width = mix(a.width, b.width);
  return {
    x: clamped - width / 2,
    y: mix(a.y, b.y),
    width,
    height: mix(a.height, b.height),
    border: mix(a.border, b.border),
  };
}

/** Geseran horizontal di bawah 8px masih dianggap tap. */
export const isDrag = (deltaX: number) => Math.abs(deltaX) >= 8;

/** Sheet ditutup kalau ditarik lebih dari 96px, atau dilempar ke bawah lebih cepat dari 0.5px/ms. */
export const shouldCloseSheet = (offset: number, velocity: number) => offset > 96 || (offset >= 8 && velocity > 0.5);
