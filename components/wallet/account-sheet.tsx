"use client";

import { useId, useState } from "react";
import { saveAccount, setArchived } from "@/lib/accounts-actions";
import { minOpening, rejection } from "@/lib/balance";
import {
  checkAccountName,
  checkBalance,
  groupDigits,
  KINDS,
  kindOf,
  MAX_BALANCE,
  parseRupiah,
  randomId,
  type Account,
  type Kind,
} from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { SPACE_KINDS, type Space } from "@/lib/spaces";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { ChoiceGroup } from "../ui/choice-group";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";

const MESSAGES = {
  inactive: "Akun ini udah nggak aktif. Tutup, lalu cek lagi daftarnya.",
  used: "Space yang dilepas udah punya transaksi dari akun ini, jadi nggak bisa dilepas.",
};

type Props = {
  /** null = Tambah akun. */
  account: Account | null;
  /** `account` menurut bacaan terbaru, untuk angka saldo. Isian tetap dibandingkan dengan `account`. */
  latest?: Account;
  spaces: Space[];
  /** Space yang sedang dibuka: pilihan awal akun baru. */
  activeId: string;
  open: boolean;
  onClose: () => void;
  onSaved: (message: string, focusId: string) => void;
  onClosed: () => void;
};

/** Tambah, Ubah, dan Arsipkan akun (DESIGN.md 10.6 dan 18). Di-mount ulang tiap dibuka. */
export function AccountSheet({ account, latest, spaces, activeId, open, onClose, onSaved, onClosed }: Props) {
  const formId = useId();
  // Sekali per sheet, supaya coba lagi sesudah koneksi putus tidak membuat akun dobel.
  const [id] = useState(() => account?.id ?? randomId());
  const [kind, setKind] = useState<Kind>(account?.kind ?? "bank");
  const [name, setName] = useState(account?.name ?? "");
  // Isian jatah per space yang dipilih; kunci yang ada = space tercentang.
  const [initial] = useState<Record<string, string>>(() =>
    account?.spaces ? Object.fromEntries(account.spaces.map((item) => [item.space_id, groupDigits(String(item.share))])) : { [activeId]: "" },
  );
  const [shares, setShares] = useState(initial);
  const chosen = spaces.filter((space) => space.id in shares);
  const total = chosen.reduce((sum, space) => sum + parseRupiah(shares[space.id]), 0);

  const current = latest ?? account;
  // Peringatan awal saldo awal hanya untuk akun satu space; selebihnya database yang memberi tahu.
  const [warned, setWarned] = useState(false);
  const floor = current && (current.spaces?.length ?? 1) === 1 ? minOpening(current) : 0;
  const low = floor > 0 && total < floor;

  const dirty = account
    ? kind !== account.kind ||
      name !== account.name ||
      chosen.length !== Object.keys(initial).length ||
      chosen.some((space) => parseRupiah(shares[space.id]) !== parseRupiah(initial[space.id] ?? "x") || !(space.id in initial))
    : name.trim() !== "" || total > 0;

  const { form, field, failure, busy } = useAuthForm(
    {
      nama: ({ nama }) => checkAccountName(nama),
      // Tidak ada saat jatahnya dibagi ke beberapa space.
      saldo: ({ saldo }) => (saldo === undefined ? undefined : checkBalance(saldo)),
    },
    async ({ nama }) => {
      if (account && !dirty) return void onClose();
      if (total > MAX_BALANCE) return { text: "Kegedean, totalnya maksimal Rp99.999.999.999." };
      const trimmed = nama.trim();
      const input = { id, kind, name: trimmed, shares: chosen.map((space) => ({ space_id: space.id, share: parseRupiah(shares[space.id]) })) };
      const error = await run(() => saveAccount(input), MESSAGES, rejection("akun"));
      if (error) return { text: error };
      onSaved(`${trimmed} ${account ? "diubah" : "ditambahkan"}`, account ? `akun-${id}` : "tambah-akun");
    },
  );

  const opening = field("saldo");
  const setShare = (space: string, value: string) => setShares((previous) => ({ ...previous, [space]: value }));

  function toggle(space: string) {
    if (busy) return;
    setShares((previous) => {
      if (!(space in previous)) return { ...previous, [space]: "" };
      if (Object.keys(previous).length === 1) return previous; // minimal satu space
      const next = { ...previous };
      delete next[space];
      return next;
    });
  }

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={onClosed}
      title={account ? "Ubah akun" : "Tambah akun"}
      formId={formId}
      form={form}
      failure={failure?.text}
      busy={busy}
      dirty={dirty}
      submitLabel={account ? "Simpan perubahan" : "Simpan akun"}
      archive={
        account
          ? {
              label: "Arsipkan akun",
              title: `Arsipkan ${account.name}?`,
              body: (
                <p>
                  Saldo {formatRupiah(current!.balance)} nggak dihitung lagi di total saldo, di semua space yang memakainya. Transaksinya
                  tetap ada. Akunnya pindah ke Diarsipkan dan bisa dipulihkan kapan aja.
                </p>
              ),
              run: async () => {
                const error = await run(() => setArchived(id, true), MESSAGES);
                if (!error) onSaved(`${account.name} diarsipkan`, "tambah-akun");
                return error;
              },
            }
          : undefined
      }
    >
      <ChoiceGroup legend="Jenis akun" name="jenis" options={KINDS} value={kind} onChange={(value) => !busy && setKind(value)} />
      <Input
        label="Nama akun"
        {...field("nama")}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          field("nama").onChange(event);
        }}
        placeholder={kindOf(kind).example}
        autoComplete="off"
        autoCapitalize="words"
      />
      {spaces.length > 1 && (
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-semibold">Digunakan di space</legend>
          <div className="flex flex-col gap-2">
            {spaces.map((space) => (
              <label
                key={space.id}
                className={`flex h-12 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
                  space.id in shares ? "border-primary bg-lavender font-semibold" : "border-control bg-bg"
                }`}
              >
                <input type="checkbox" checked={space.id in shares} onChange={() => toggle(space.id)} className="size-4 accent-primary" />
                <span className="min-w-0 flex-1 truncate">{space.name}</span>
                <span className="rounded-full bg-white px-2 py-1 text-xs font-medium">{SPACE_KINDS[space.kind]}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Satu akun bisa dipakai di satu atau beberapa space sekaligus.</p>
        </fieldset>
      )}
      {chosen.length > 1 ? (
        <>
          {chosen.map((space) => (
            <RupiahInput
              key={space.id}
              label={`Jatah ${space.name}`}
              name={`jatah-${space.id}`}
              readOnly={busy}
              value={shares[space.id]}
              onValueChange={(value) => setShare(space.id, value)}
            />
          ))}
          <p className="flex justify-between gap-4 rounded-card bg-blue p-4 text-sm">
            <span>Total saldo awal</span>
            <span className="font-semibold tabular-nums">{formatRupiah(total)}</span>
          </p>
        </>
      ) : (
        <RupiahInput
          label="Saldo awal"
          {...opening}
          value={shares[chosen[0]?.id] ?? ""}
          onValueChange={(value) => setShare(chosen[0].id, value)}
          error={opening.error ?? (warned && low ? `Paling kecil ${formatRupiah(floor)}, soalnya uangnya udah kepakai.` : undefined)}
          onBlur={(event) => {
            opening.onBlur(event);
            // Tombol yang sedang ditekan jangan sampai tergeser pesan baru.
            if (low && !event.relatedTarget?.matches("button:active, a:active")) setWarned(true);
          }}
          hint={
            !current
              ? "Isi uang yang ada sekarang. Kosong berarti Rp0, jadi belum bisa dipakai bayar."
              : current.balance < 0
                ? `Saldo sekarang ${formatRupiah(current.balance)}. Naikin saldo awal, atau catat pemasukan yang kelewat.`
                : `Saldo sekarang ${formatRupiah(current.balance)}. Ikut berubah kalau saldo awal diganti.`
          }
        />
      )}
    </FormSheet>
  );
}
