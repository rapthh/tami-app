"use client";

import { useId, useState } from "react";
import { saveAccount, setArchived } from "@/lib/accounts-actions";
import { checkAccountName, checkBalance, groupDigits, KINDS, kindOf, parseRupiah, randomId, type Account, type Kind } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { ChoiceGroup } from "../ui/choice-group";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";

const MESSAGES = { inactive: "Akun ini udah nggak aktif. Tutup, lalu cek lagi daftarnya." };

type Props = {
  /** null = Tambah akun. */
  account: Account | null;
  open: boolean;
  onClose: () => void;
  onSaved: (message: string, focusId: string) => void;
  onClosed: () => void;
};

/** Tambah, Ubah, dan Arsipkan akun (DESIGN.md 10.6). Di-mount ulang tiap dibuka. */
export function AccountSheet({ account, open, onClose, onSaved, onClosed }: Props) {
  const formId = useId();
  // Sekali per sheet, supaya coba lagi sesudah koneksi putus tidak membuat akun dobel.
  const [id] = useState(() => account?.id ?? randomId());
  const [kind, setKind] = useState<Kind>(account?.kind ?? "bank");
  const [name, setName] = useState(account?.name ?? "");
  const [balance, setBalance] = useState(account ? groupDigits(String(account.opening_balance)) : "");

  const dirty = account
    ? kind !== account.kind || name !== account.name || parseRupiah(balance) !== account.opening_balance
    : name.trim() !== "" || balance !== "";

  const { form, field, failure, busy } = useAuthForm(
    {
      nama: ({ nama }) => checkAccountName(nama),
      saldo: ({ saldo }) => checkBalance(saldo),
    },
    async ({ nama, saldo }) => {
      if (account && !dirty) return void onClose();
      const trimmed = nama.trim();
      const input = { id, kind, name: trimmed, opening_balance: parseRupiah(saldo) };
      const error = await run(() => saveAccount(account ? "edit" : "add", input), MESSAGES);
      if (error) return { text: error };
      onSaved(`${trimmed} ${account ? "diubah" : "ditambahkan"}`, account ? `akun-${id}` : "tambah-akun");
    },
  );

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
                  Saldo {formatRupiah(account.balance)} nggak dihitung lagi di total saldo. Transaksinya tetap ada. Akunnya pindah ke
                  Diarsipkan dan bisa dipulihkan kapan aja.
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
      <RupiahInput
        label="Saldo awal"
        {...field("saldo")}
        value={balance}
        onValueChange={setBalance}
        hint={account ? "Kalau diubah, saldo akun ini ikut berubah." : "Isi uang yang ada sekarang. Kosong berarti Rp0."}
      />
    </FormSheet>
  );
}
