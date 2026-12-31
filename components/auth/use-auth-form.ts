"use client";

import { useState } from "react";
import { explainError, type Failure } from "@/lib/auth-logic";

type Values<N extends string> = Record<N, string>;

/**
 * Perilaku form akun (DESIGN.md 7.4). Isian tetap di DOM dan dibaca saat perlu, jadi isian otomatis browser ikut terbaca.
 * `rules` ditulis sesuai urutan field di layar. `send` mengembalikan Failure kalau gagal; kalau sukses tombol tetap
 * loading sampai pemanggilnya pindah halaman, kecuali `staysOnPage`.
 */
export function useAuthForm<N extends string>(
  rules: Record<N, (values: Values<N>) => string | undefined>,
  send: (values: Values<N>, form: HTMLFormElement) => Promise<Failure | undefined>,
  staysOnPage = false,
) {
  const [errors, setErrors] = useState<Partial<Values<N>>>({});
  const [failure, setFailure] = useState<Failure>();
  const [busy, setBusy] = useState(false);

  const names = Object.keys(rules) as N[];
  const read = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Values<N>;
  const focus = (form: HTMLFormElement, name: string) => (form.elements.namedItem(name) as HTMLElement).focus();
  // Isian yang bergantung ikut dicek: konfirmasi pada password, akun tujuan pada akun asal.
  const DEPENDS: Record<string, string> = { konfirmasi: "password", tujuan: "akun" };
  const affectedBy = (name: N, values: Values<N>) =>
    names.filter((other) => other === name || (DEPENDS[other] === name && values[other]));

  const field = (name: N) => ({
    name,
    error: errors[name],
    readOnly: busy,
    onBlur(event: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) {
      // Fokus pindah karena tautan atau tombol sedang ditekan: pesan baru akan menggesernya dan ketukannya hilang.
      if (event.relatedTarget?.matches(":active")) return;
      const values = read(event.currentTarget.form!);
      // Hanya menambah: error dari server tidak hilang cuma karena field ditinggalkan.
      // Fungsional: memindahkan fokus sesudah kirim juga memicu blur, sebelum error barunya sempat dirender.
      setErrors((current) => {
        const next = { ...current };
        for (const other of affectedBy(name, values)) next[other] = rules[other](values) ?? next[other];
        return next;
      });
    },
    onChange(event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
      const values = read(event.currentTarget.form!);
      setErrors((current) => {
        const next = { ...current };
        for (const other of affectedBy(name, values)) if (!rules[other](values)) delete next[other];
        return next;
      });
    },
  });

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = read(form);
    const found: Partial<Values<N>> = {};
    for (const name of names) found[name] = rules[name](values);
    setErrors(found);
    setFailure(undefined);
    const firstWrong = names.find((name) => found[name]);
    if (firstWrong) return focus(form, firstWrong);

    setBusy(true);
    const result = await send(values, form).catch(explainError);
    if (!result && !staysOnPage) return;
    setBusy(false);
    if (!result) return;
    if (result.field) {
      setErrors({ [result.field]: result.text } as Partial<Values<N>>);
      focus(form, result.field);
    } else {
      setFailure(result);
    }
  }

  // method="post": kalau form terkirim sebelum JavaScript siap, password tidak masuk ke URL.
  return { form: { noValidate: true, method: "post", onSubmit } as const, field, failure, busy };
}
