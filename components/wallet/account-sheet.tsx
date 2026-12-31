"use client";

import { useEffect, useId, useRef, useState } from "react";
import { saveAccount, setArchived, type SaveResult } from "@/lib/accounts-actions";
import { checkAccountName, checkBalance, groupDigits, KINDS, kindOf, parseRupiah, randomId, type Account, type Kind } from "@/lib/accounts";
import { formatRupiah } from "@/lib/format";
import { useAuthForm } from "../auth/use-auth-form";
import { BottomSheet } from "../ui/bottom-sheet";
import { Button } from "../ui/button";
import { ChoiceGroup } from "../ui/choice-group";
import { FormAlert } from "../ui/form-alert";
import { Input } from "../ui/input";
import { RupiahInput } from "../ui/rupiah-input";

const NETWORK = "Nggak bisa nyambung. Cek internet kamu, lalu coba lagi.";
const FAILED = "Ada yang nggak beres di kami. Coba lagi sebentar lagi, ya.";
const INACTIVE = "Akun ini udah nggak aktif. Tutup, lalu cek lagi daftarnya.";

/** Jalankan server action; kembalikan pesan error, atau undefined kalau berhasil. */
async function run(action: () => Promise<SaveResult>) {
  if (!navigator.onLine) return NETWORK;
  try {
    const result = await action();
    if (result !== "ok") return result === "inactive" ? INACTIVE : FAILED;
  } catch (error) {
    // fetch yang tidak sampai melempar TypeError.
    return error instanceof TypeError ? NETWORK : FAILED;
  }
}

type Props = {
  /** null = Tambah akun. */
  account: Account | null;
  open: boolean;
  onClose: () => void;
  onSaved: (message: string, focusId: string) => void;
  onClosed: () => void;
};

/** Satu sheet untuk Tambah, Ubah, Arsipkan, dan Buang isian (DESIGN.md 10.6). Di-mount ulang tiap dibuka. */
export function AccountSheet({ account, open, onClose, onSaved, onClosed }: Props) {
  const formId = useId();
  // Sekali per sheet, supaya coba lagi sesudah koneksi putus tidak membuat akun dobel.
  const [id] = useState(() => account?.id ?? randomId());
  const [kind, setKind] = useState<Kind>(account?.kind ?? "bank");
  const [name, setName] = useState(account?.name ?? "");
  const [balance, setBalance] = useState(account ? groupDigits(String(account.opening_balance)) : "");
  const [view, setView] = useState<"form" | "discard" | "archive">("form");
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string>();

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
      const error = await run(() => saveAccount(account ? "edit" : "add", input));
      if (error) return { text: error };
      onSaved(`${trimmed} ${account ? "diubah" : "ditambahkan"}`, account ? `akun-${id}` : "tambah-akun");
    },
  );
  const saving = busy || archiving;

  // Kembali dari konfirmasi: fokus ke dalam form lagi (radio tidak memunculkan keyboard HP).
  const wasConfirming = useRef(false);
  const backAt = useRef(0);
  useEffect(() => {
    if (view !== "form") wasConfirming.current = true;
    else if (wasConfirming.current) {
      backAt.current = Date.now();
      document.getElementById(formId)?.querySelector<HTMLElement>("input:checked")?.focus();
    }
  }, [view, formId]);

  async function archive() {
    if (archiving) return;
    setArchiving(true);
    setArchiveError(undefined);
    const error = await run(() => setArchived(id, true));
    // Sukses: tetap loading sampai sheet tertutup.
    if (!error) return onSaved(`${account!.name} diarsipkan`, "tambah-akun");
    setArchiving(false);
    setArchiveError(error);
  }

  const close = () => {
    if (saving) return;
    if (view !== "form") return setView("form");
    if (dirty) return setView("discard");
    onClose();
  };

  const title = {
    form: account ? "Ubah akun" : "Tambah akun",
    discard: "Buang isian ini?",
    archive: `Arsipkan ${account?.name}?`,
  }[view];

  // key: tombol tidak boleh dipakai ulang antar tampilan (klik "Batal" bisa berubah jadi submit).
  const footer = (
    <div key={view} className="flex flex-col gap-2">
      {view === "form" && (
        <>
          <Button
            type="submit"
            form={formId}
            fullWidth
            loading={busy}
            // Ketuk ganda "Lanjut ngisi": ketukan kedua jatuh di tombol ini, jangan sampai menyimpan.
            onClick={(event) => {
              if (Date.now() - backAt.current < 500) event.preventDefault();
            }}
          >
            {account ? "Simpan perubahan" : "Simpan akun"}
          </Button>
          {account && (
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                if (saving) return;
                setArchiveError(undefined);
                setView("archive");
              }}
            >
              Arsipkan akun
            </Button>
          )}
        </>
      )}
      {view === "discard" && (
        <>
          <Button variant="destructive" fullWidth onClick={onClose}>
            Ya, buang
          </Button>
          <Button variant="secondary" fullWidth onClick={() => setView("form")}>
            Lanjut ngisi
          </Button>
        </>
      )}
      {view === "archive" && (
        <>
          <Button variant="destructive" fullWidth loading={archiving} onClick={archive}>
            Ya, arsipkan
          </Button>
          <Button variant="secondary" fullWidth onClick={close}>
            Batal
          </Button>
        </>
      )}
    </div>
  );

  return (
    <BottomSheet
      open={open}
      onClose={close}
      onClosed={onClosed}
      // Geser, latar, dan Escape: tidak menutup form terisi, konfirmasi buang, atau saat menyimpan.
      dirty={saving || view === "discard" || (view === "form" && dirty)}
      title={title}
      focusTitle={view !== "form"}
      footer={footer}
    >
      {view === "form" && (
        <>
          {failure && <FormAlert>{failure.text}</FormAlert>}
          <form id={formId} {...form} className="flex flex-col gap-4">
            <ChoiceGroup
              legend="Jenis akun"
              name="jenis"
              options={KINDS}
              value={kind}
              onChange={(value) => !saving && setKind(value)}
            />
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
          </form>
        </>
      )}
      {view === "discard" && <p className="text-sm">Yang barusan kamu isi belum disimpan.</p>}
      {view === "archive" && (
        <>
          {archiveError && <FormAlert>{archiveError}</FormAlert>}
          <p className="text-sm wrap-anywhere">
            Saldo {formatRupiah(account!.opening_balance)} nggak dihitung lagi di total saldo. Akunnya pindah ke Diarsipkan
            dan bisa dipulihkan kapan aja.
          </p>
        </>
      )}
    </BottomSheet>
  );
}
