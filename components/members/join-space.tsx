"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { joinSpace, peekInvite, type InvitePreview } from "@/lib/members-actions";
import { SPACE_KINDS } from "@/lib/spaces";
import { useAuthForm } from "../auth/use-auth-form";
import { FormSheet, run } from "../form-sheet";
import { BottomSheet } from "../ui/bottom-sheet";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Input } from "../ui/input";

const MESSAGES = { invalid: "Kodenya nggak berlaku: salah ketik, udah dipakai, atau udah lewat 7 hari.", full: "Space Shared itu udah penuh." };

/** Gabung pakai kode atau tautan: cek dulu space-nya, baru gabung. */
export function JoinSheet({ initial, open, onClose }: { initial: string; open: boolean; onClose: () => void }) {
  const formId = useId();
  const router = useRouter();
  const [text, setText] = useState(initial);
  const [preview, setPreview] = useState<InvitePreview>();
  const [joined, setJoined] = useState(false);

  const { form, field, failure, busy } = useAuthForm({ kode: ({ kode }) => (kode.trim() ? undefined : "Isi kode atau tautannya dulu, ya.") }, async () => {
    const error = await run(async () => {
      if (preview) return joinSpace(text);
      const result = await peekInvite(text);
      if ("result" in result) return result.result;
      setPreview(result);
      return "ok";
    }, MESSAGES);
    if (error) return { text: error };
    if (!preview) return;
    setJoined(true);
    router.replace("/lainnya/spaces");
  }, true);
  const expired = failure?.text === MESSAGES.invalid;

  // Server sudah membuka space barunya waktu gabung.
  if (joined && preview)
    return (
      <BottomSheet
        center
        open={open}
        onClose={onClose}
        title="Berhasil gabung"
        focusTitle
        footer={
          <div className="flex flex-col gap-2 md:flex-row md:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Ke My Spaces
            </Button>
            <Button iconRight="arrow_forward" onClick={() => router.push("/")}>
              Buka space
            </Button>
          </div>
        }
      >
        <div role="status" className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-blue text-income">
            <Icon name="check_circle" size={32} />
          </span>
          <p className="font-display text-lg font-semibold wrap-anywhere">Selamat datang di {preview.space_name}</p>
          <p className="text-sm text-muted">
            {preview.member ? "Kamu memang udah jadi anggota space ini." : `Kamu sekarang member di space yang diundang ${preview.inviter}: bisa lihat dan catat transaksi.`}
          </p>
        </div>
      </BottomSheet>
    );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      onClosed={() => {}}
      title="Gabung space"
      formId={formId}
      form={form}
      failure={expired ? undefined : failure?.text}
      busy={busy}
      dirty={false}
      submitLabel={preview ? "Gabung" : "Cek kode"}
    >
      {expired && (
        <div role="alert" className="flex gap-2 rounded-card border border-warning bg-bg p-4 text-sm">
          <span className="flex text-warning">
            <Icon name="error" />
          </span>
          <div>
            <p className="font-semibold">Undangan nggak berlaku</p>
            <p className="text-xs text-muted">Salah ketik, udah dipakai, atau udah lewat 7 hari. Minta owner bikin undangan baru.</p>
          </div>
        </div>
      )}
      <Input
        label="Kode atau tautan undangan"
        autoComplete="off"
        autoCapitalize="characters"
        {...field("kode")}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setPreview(undefined);
          field("kode").onChange(event);
        }}
      />
      {preview && (
        <div role="status" className="flex flex-col gap-1 rounded-card bg-lavender p-4">
          <p className="text-xs text-muted">Space {SPACE_KINDS[preview.kind]}</p>
          <p className="font-display text-xl font-bold">{preview.space_name}</p>
          <p className="text-sm">Diundang oleh {preview.inviter}</p>
          <p className="text-sm">{preview.member ? "Kamu udah jadi anggota space ini." : "Kamu gabung sebagai member: bisa lihat dan catat transaksi."}</p>
        </div>
      )}
    </FormSheet>
  );
}
