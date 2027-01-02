import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { ButtonLink } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";

export const metadata: Metadata = { title: { absolute: "TAMI · Catat keuangan sendiri atau bersama" } };

// Semua angka dan nama di halaman ini contoh, bukan data siapa pun.
const WALLETS = [
  { label: "Bank/Debit", amount: "Rp12.200.000", look: "bg-akun-bank -rotate-1" },
  { label: "E-wallet", amount: "Rp1.800.000", look: "bg-akun-ewallet rotate-1" },
  { label: "Tunai", amount: "Rp550.000", look: "bg-akun-tunai -rotate-1" },
];

/** Halaman depan untuk pengunjung yang belum login (yang sudah login dialihkan proxy.ts). */
export default function Mulai() {
  return (
    <div className="min-h-dvh pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <header className="sticky top-0 z-20 bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Logo variant="public" />
          <ButtonLink href="/masuk" className="shrink-0 bg-surface text-ink! shadow-card">
            Masuk
          </ButtonLink>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pt-2 sm:px-6 lg:gap-4 lg:pt-1">
        <section className="grid items-center gap-6 lg:grid-cols-2">
          <div className="flex flex-col items-start gap-3">
            <p className="flex items-center gap-2 rounded-full bg-lavender px-3 py-1 text-xs font-medium">
              <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
              One Input. Multiple Insights.
            </p>
            <h1 className="font-display text-2xl font-bold text-balance sm:text-3xl lg:text-[46px] lg:leading-[55px]">
              Kelola uang kamu dengan tenang, <span className="text-primary">sendiri atau bersama</span>
            </h1>
            <p className="max-w-lg text-sm text-pretty text-muted">
              Catat pemasukan dan pengeluaran sekali saja. TAMI merapikan dompet, memisahkan space pribadi dan bersama, serta menjaga target tabungan
              kamu tetap terarah.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2 sm:gap-4">
              <ButtonLink href="/daftar" variant="brand" className="h-13! px-7! text-base!">
                Yuk Mulai
                <Icon name="arrow_forward" />
              </ButtonLink>
              <ButtonLink href="/masuk">Masuk ke akun kamu</ButtonLink>
            </div>
          </div>

          <Preview />
        </section>

        <section aria-labelledby="kenapa" className="flex flex-col gap-2">
          <h2 id="kenapa" className="font-display text-base font-bold">
            Kenapa pakai TAMI
          </h2>
          <div className="grid gap-3 md:grid-cols-3">
            <Benefit icon="receipt_long" title="Catat sekali" text="Satu catatan langsung memperbarui saldo dompet dan ringkasan pemasukan serta pengeluaran." tone="bg-lavender" iconTone="bg-surface">
              <div aria-hidden="true" className="flex gap-3 rounded-tile bg-surface p-3">
                {[
                  ["Masuk", "text-income", "bg-lavender", "h-5 bg-income"],
                  ["Keluar", "text-expense", "bg-blue", "h-3 bg-expense"],
                ].map(([label, text, track, fill]) => (
                  <div key={label} className="flex flex-1 flex-col items-center gap-1">
                    <span className={`text-xs font-medium ${text}`}>{label}</span>
                    <span className={`flex h-8 w-full items-end rounded-full p-1 ${track}`}>
                      <span className={`batang isi-naik w-full rounded-full ${fill}`} />
                    </span>
                  </div>
                ))}
              </div>
            </Benefit>

            <Benefit icon="group" title="Space pribadi & bersama" text="Pisahkan uang pribadi dari uang bersama, dengan peran Owner dan Member yang jelas." tone="bg-surface shadow-card" iconTone="bg-blue">
              <ul aria-label="Contoh space" className="flex flex-col gap-2">
                {[
                  ["Keuangan Pribadi", "Personal", "bg-blue"],
                  ["Rumah Bersama", "Shared", "bg-lavender"],
                ].map(([name, kind, look]) => (
                  <li key={name} className="flex items-center justify-between gap-2 rounded-tile bg-bg px-3 py-2">
                    <span className="truncate text-sm font-semibold">{name}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${look}`}>{kind}</span>
                  </li>
                ))}
              </ul>
            </Benefit>

            <Benefit icon="flag" title="Goals & jadwal" text="Pantau progres tabungan lewat tabung isi, dan tandai jadwal menabung rutin kamu." tone="bg-blue" iconTone="bg-surface">
              <div aria-hidden="true" className="flex flex-col gap-2">
                <div className="flex items-center gap-3 rounded-tile bg-surface px-3 py-2 shadow-card">
                  <span className="flex h-8 w-6 shrink-0 items-end overflow-hidden rounded-full border border-line/50 bg-lavender p-0.5">
                    <span className="isi-naik h-3/5 w-full rounded-full bg-primary" />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold">Staycation</span>
                    <span className="text-xs font-medium text-muted tabular-nums">60% • Rp6.000.000</span>
                  </span>
                </div>
                <div className="flex items-center gap-3 rounded-tile bg-surface px-3 py-2 shadow-card">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-lavender">
                    <Icon name="event_repeat" size={16} />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-sm font-semibold">Jadwal</span>
                    <span className="text-xs font-medium text-income tabular-nums">Rp500.000 • Selesai</span>
                  </span>
                </div>
              </div>
            </Benefit>
          </div>
        </section>
      </main>
    </div>
  );
}

/** Gambaran kartu saldo. Hiasan, jadi dibacakan sebagai satu kalimat saja. */
function Preview() {
  return (
    <div role="img" aria-label="Contoh kartu saldo TAMI dengan dompet Bank, E-wallet, dan Tunai" className="latar-header relative isolate flex flex-col gap-3 overflow-hidden rounded-card p-4 text-white shadow-card">
      <span className="absolute -top-12 -right-10 -z-10 size-44 rounded-full bg-white/10" />
      <span className="absolute -bottom-16 left-1/4 -z-10 size-40 rounded-full bg-white/10" />
      <svg viewBox="0 0 600 40" preserveAspectRatio="none" className="absolute bottom-0 left-0 -z-10 h-5 w-full fill-white/10">
        <path d="M0,22 C140,42 260,2 420,24 C500,34 560,18 600,14 L600,40 L0,40 Z" />
      </svg>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium">Keuangan Pribadi • Total Saldo</p>
          <p className="font-display text-2xl font-bold tabular-nums">Rp14.850.000</p>
        </div>
        <div className="relative flex size-16 shrink-0 items-center justify-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="38" fill="none" strokeWidth="11" className="stroke-white/25" />
            <circle cx="50" cy="50" r="38" pathLength="100" fill="none" strokeWidth="11" strokeLinecap="round" strokeDasharray="65 100" className="cincin stroke-white" />
          </svg>
          <span className="text-xs font-semibold tabular-nums">65%</span>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {WALLETS.map((wallet) => (
          <div key={wallet.label} className={`min-w-0 rounded-tile px-1.5 py-2 text-ink sm:p-3 ${wallet.look}`}>
            <p className="text-xs font-medium">{wallet.label}</p>
            <p className="text-xs font-semibold tabular-nums sm:text-sm">{wallet.amount}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Benefit({ icon, title, text, tone, iconTone, children }: { icon: IconName; title: string; text: string; tone: string; iconTone: string; children: React.ReactNode }) {
  return (
    <article className={`angkat flex flex-col justify-between gap-3 rounded-card p-4 ${tone}`}>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className={`flex size-8 shrink-0 items-center justify-center rounded-full ${iconTone}`}>
            <Icon name={icon} size={16} />
          </span>
          <h3 className="font-display text-base font-bold">{title}</h3>
        </div>
        <p className="text-sm text-pretty">{text}</p>
      </div>
      {children}
    </article>
  );
}
