"use client";

import { useState } from "react";
import { Avatar } from "@/components/avatar";
import { Logo } from "@/components/logo";
import { MenuRow } from "@/components/menu-row";
import { PageBody, PageHeader } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon, ICON_NAMES } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Skeleton, SkeletonStatus } from "@/components/ui/skeleton";

type Sheet = "form" | "panjang" | "memuat" | "error";

const required = (value: string) => (value.trim() ? undefined : "Isian ini wajib diisi.");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

function SkeletonDemo() {
  return (
    <SkeletonStatus>
      <Skeleton className="h-24" />
      <Skeleton round className="h-4 w-3/4" />
      <Skeleton round className="h-3 w-1/2" />
      <Skeleton round className="size-12" />
    </SkeletonStatus>
  );
}

export function Demo({ initials }: { initials: string }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [count, setCount] = useState(0);
  const [broken, setBroken] = useState(false);

  if (broken) throw new Error("Contoh error dari halaman komponen");

  const load = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 2000);
  };
  const close = () => {
    setSheet(null);
    setValue("");
  };

  return (
    <>
      <PageHeader title="Komponen" initials={initials} />
      <PageBody>
        {/* Blok pertama harus Card: separuhnya berada di atas header. */}
        <Card title="Logo, avatar, dan baris menu">
          <Logo variant="side" />
          <div className="flex items-center gap-4">
            <Avatar initials={initials} size="card" />
            <span className="rounded-full bg-primary p-1">
              <Avatar initials={initials} size="header" />
            </span>
          </div>
          {(["lavender", "blue", "line"] as const).map((tone) => (
            <div key={tone} className="flex items-center gap-4">
              <MenuRow icon="flag" tone={tone} title={`Baris ${tone}`} description="Keterangan singkat." />
            </div>
          ))}
        </Card>

        <Section title="Button">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setCount(count + 1)}>Tekan tombol</Button>
            <Button variant="secondary">Pilih opsi</Button>
            <Button variant="tertiary">Lihat detail</Button>
            <Button variant="destructive">Hapus contoh</Button>
            <Button icon="upload_file" variant="secondary">
              Pilih file
            </Button>
            <Button loading={loading} onClick={load} iconRight="arrow_forward">
              Lanjut contoh
            </Button>
            <Button disabled>Simpan nonaktif</Button>
            <Button loading={loading} onClick={load}>
              Simpan contoh
            </Button>
            <Button loading={loading} onClick={load} icon="upload_file">
              Kirim file
            </Button>
          </div>
          <Button fullWidth variant="secondary" onClick={load}>
            Muat selama dua detik
          </Button>
          <p className="text-xs font-medium text-muted" role="status">
            Tombol pertama ditekan {count} kali.
          </p>
        </Section>

        <Section title="Input">
          <Input label="Nama contoh" placeholder="Contoh: catatan" hint="Kosongkan lalu pindah untuk lihat error." validate={required} />
          <Input label="Isian berikon" icon="mail" />
          <Input label="Isian salah" defaultValue="abc" error="Format belum sesuai." />
          <Input label="Isian nonaktif" defaultValue="Tidak bisa diubah" disabled />
          <Input label="Isian password" type="password" autoComplete="off" />
          <Input label="Isian hanya baca" defaultValue="Sedang disimpan" readOnly />
        </Section>

        <Section title="Card">
          <Card title="Card statis">
            <p className="text-sm">Tidak bereaksi waktu ditekan.</p>
          </Card>
          <Card title="Card tautan" href="/komponen">
            <p className="text-sm">Seluruh card adalah tautan.</p>
          </Card>
          <Card title="Card tombol" onClick={() => setCount(count + 1)}>
            <p className="text-sm">Seluruh card adalah tombol.</p>
          </Card>
          <Card title="Card nonaktif" href="/komponen" disabled>
            <p className="text-sm">Bukan tautan.</p>
          </Card>
          <Card title="Card memuat">
            <SkeletonStatus>
              <Skeleton round className="h-4 w-3/4" />
              <Skeleton round className="h-3 w-1/2" />
            </SkeletonStatus>
          </Card>
        </Section>

        <Section title="Bottom sheet">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setSheet("form")}>Buka form</Button>
            <Button variant="secondary" onClick={() => setSheet("panjang")}>
              Buka isi panjang
            </Button>
            <Button variant="secondary" onClick={() => setSheet("memuat")}>
              Buka keadaan memuat
            </Button>
            <Button variant="secondary" onClick={() => setSheet("error")}>
              Buka keadaan error
            </Button>
          </div>
        </Section>

        <Section title="Skeleton">
          <SkeletonDemo />
        </Section>

        <Section title="Empty state">
          <EmptyState
            icon="flag"
            title="Contoh keadaan kosong"
            description="Penjelasan singkat tentang isi yang nanti muncul."
            badge="Segera hadir"
            action={<Button onClick={() => setCount(count + 1)}>Tambah contoh</Button>}
          />
          <EmptyState
            error
            title="Contoh keadaan error"
            description="Cek koneksi kamu, lalu coba lagi."
            action={
              <Button loading={loading} onClick={load}>
                Coba lagi
              </Button>
            }
          />
          <Button variant="destructive" onClick={() => setBroken(true)}>
            Picu error halaman
          </Button>
        </Section>

        <Section title="Badge dan ikon">
          <div>
            <Badge>Segera hadir</Badge>
          </div>
          <div className="flex flex-wrap gap-4">
            {ICON_NAMES.map((name) => (
              <span key={name} title={name}>
                <Icon name={name} />
              </span>
            ))}
          </div>
        </Section>
      </PageBody>

      <BottomSheet
        open={sheet === "form"}
        onClose={close}
        title="Contoh form"
        dirty={value !== ""}
        footer={
          <Button fullWidth onClick={close}>
            Simpan contoh
          </Button>
        }
      >
        <Input label="Judul contoh" value={value} onChange={(event) => setValue(event.target.value)} validate={required} />
        <p className="text-sm text-muted">Setelah diisi, hanya tombol tutup dan simpan yang menutup.</p>
      </BottomSheet>

      <BottomSheet open={sheet === "panjang"} onClose={close} title="Isi panjang">
        {Array.from({ length: 30 }, (_, i) => (
          <p key={i} className="text-sm">
            Baris contoh {i + 1}
          </p>
        ))}
      </BottomSheet>

      <BottomSheet open={sheet === "memuat"} onClose={close} title="Memuat contoh">
        <SkeletonDemo />
      </BottomSheet>

      <BottomSheet open={sheet === "error"} onClose={close} title="Contoh error">
        <p className="text-sm">Data gagal dimuat.</p>
        <div className="pb-4">
          <Button loading={loading} onClick={load}>
            Coba lagi
          </Button>
        </div>
      </BottomSheet>
    </>
  );
}
