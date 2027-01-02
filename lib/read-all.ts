type Page<Row> = { data: Row[] | null; error: { code: string } | null; count: number | null };

/** Baca semua baris bertahap: API membatasi baris per permintaan. `page` wajib memakai urutan tetap dan count "exact". */
export async function readAll<Row>(page: (from: number, to: number) => PromiseLike<Page<Row>>): Promise<Page<Row>> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error, count } = await page(rows.length, rows.length + 999);
    if (error || !data) return { data: null, error, count };
    rows.push(...data);
    if (!data.length || rows.length >= (count ?? 0)) return { data: rows, error: null, count };
  }
}
