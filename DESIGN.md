# DESIGN.md TAMI: kerangka aplikasi

Sumber nilai tunggal untuk warna, ukuran, radius, dan komponen. Kalau butuh nilai yang belum ada di sini, tambahkan di sini dulu, jangan di komponen.

Cakupan sekarang: token, komponen dasar, navbar, sidebar, layar akun, lima menu, akun uang (bagian 10), transaksi, transfer, kategori (bagian 11), dan profil (bagian 12). Belum ada Scan.

Acuan gambar: `all_design/stitch_tami_ui_ux_design_system/<layar>/screen.png` (disebut di tiap layar). Kalau gambar dan dokumen ini berbeda, dokumen ini yang dipakai.

Arah: lavender-blue kalem, mobile-first (375px), tema terang saja (`color-scheme: light`). Variasi layout sedang, gerak secukupnya dan hanya sebagai respons. Hiasan hanya ada di header (gradasi, dua lingkaran, gelombang); latar halaman di bawahnya polos `bg`.

Stack: Next.js (App Router), Tailwind CSS v4, TypeScript.

## 1. Token

### 1.1 `app/globals.css`

```css
@import "tailwindcss";

@theme {
  --color-*: initial;
  --color-white: #FFFFFF;
  --color-transparent: transparent;
  --color-bg: #F8F7FC;          /* latar halaman */
  --color-surface: #FFFFFF;     /* card, sidebar */
  --color-lavender: #E9E3F5;    /* yang dipilih */
  --color-blue: #D9E4F2;        /* biru muda */
  --color-line: #A9B8D0;        /* garis hiasan saja */
  --color-control: #7884A3;     /* garis input dan kontrol */
  --color-primary: #646C91;     /* tombol, aktif, fokus */
  --color-ink: #2F3350;         /* teks utama */
  --color-muted: #545A7E;       /* teks pendukung */
  --color-income: #3F7D5C;
  --color-warning: #9A6700;
  --color-expense: #B4443C;     /* juga bahaya */
  --color-income-strong: #346B4E;   /* di atas lavender atau blue */
  --color-warning-strong: #855900;  /* di atas lavender atau blue */
  --color-expense-strong: #A03B34;  /* di atas lavender/blue, dan tekan destructive */
  --color-header-end: #6B7398;
  /* warna jenis akun uang, hanya untuk itu (10.2) */
  --color-akun-bank: #D9E4F2;     /* = blue */
  --color-akun-ewallet: #E9E3F5;  /* = lavender */
  --color-akun-tunai: #FFFFFF;
  --color-akun-custom: #DCEBE8;

  --radius-*: initial;
  --radius-card: 24px;
  --radius-tile: 16px;          /* kotak logo kecil */
  --radius-sheet: 24px;
  /* pil: rounded-full */

  --shadow-*: initial;
  --shadow-card: 0 12px 36px -8px rgb(100 108 145 / 0.16);
  --shadow-float: 0 16px 40px -10px rgb(100 108 145 / 0.24), inset 0 1px 1px rgb(255 255 255 / 0.95);
  --shadow-button: 0 8px 20px -8px rgb(100 108 145 / 0.48);   /* Button primary saja */

  --font-display: var(--font-jakarta), sans-serif;
  --font-sans: var(--font-jakarta), sans-serif;

  --text-*: initial;
  --text-xs: 12px;   --text-xs--line-height: 16px;
  --text-sm: 14px;   --text-sm--line-height: 20px;
  --text-base: 16px; --text-base--line-height: 24px;
  --text-lg: 18px;   --text-lg--line-height: 24px;
  --text-xl: 22px;   --text-xl--line-height: 28px;
  --text-2xl: 28px;  --text-2xl--line-height: 36px;
  --text-3xl: 36px;  --text-3xl--line-height: 44px;

  --ease-enter: cubic-bezier(0.2, 0, 0, 1);
  --ease-exit: cubic-bezier(0.3, 0, 1, 1);
}

:root {
  color-scheme: light;
  --dur-press: 120ms;
  --dur-enter: 220ms;
  --dur-exit: 150ms;
}

body { background: var(--color-bg); color: var(--color-ink); font-family: var(--font-sans); }

:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px; }
.on-header :focus-visible { outline-color: #FFFFFF; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: 0ms !important;
    animation-duration: 0ms !important;
    animation-iteration-count: 1 !important;
  }
  /* spinner tetap tampil, hanya diam. Teks "Memuat" tetap ada untuk pembaca layar. */
}
```

### 1.2 Huruf

Google Fonts lewat `next/font/google` (lisensi SIL OFL): **Plus Jakarta Sans** 400, 500, 600, 700 (`variable: "--font-jakarta"`) untuk judul dan isi. Pasang kelas `variable` di `<html>`. Sama dengan desain desktop (bagian 13).

| Peran | Kelas |
|---|---|
| Judul halaman (H1) lima menu | `font-display text-xl font-bold` |
| Judul halaman (H1) layar akun | `font-display text-2xl font-bold` |
| Angka utama di header | `font-display text-3xl font-bold tabular-nums` |
| Angka di card | `font-display text-lg font-semibold tabular-nums` |
| Judul bagian (H2), judul sheet | `font-display text-lg font-semibold` |
| Judul card, judul empty state | `font-display text-base font-semibold` |
| Teks isi | `text-sm` (400) |
| Teks input | `text-base` (400), jangan lebih kecil supaya iOS tidak zoom |
| Tombol, label input | `text-sm font-semibold` |
| Keterangan, badge | `text-xs font-medium` |
| Label navbar | `text-xs font-medium`, aktif `font-semibold`, `leading-4` |

Ukuran terkecil 12px. Format uang: `Rp0`, `Rp14.850.000` (tanpa spasi, titik ribuan). Angka utama lebih dari 5 karakter turun ke `text-2xl`, lebih dari 12 karakter ke `text-xl`, lebih dari 15 karakter ke `text-lg`, supaya muat di lingkaran saldo.

### 1.3 Jarak, radius, bayangan

- Padding, margin, gap hanya **4, 8, 16, 24, 32px** = kelas Tailwind `1, 2, 4, 6, 8` (contoh `p-4`, `gap-2`). Tinggi dan lebar komponen mengikuti angka di dokumen ini.
- Radius: card, pesan form, skeleton blok = `rounded-card` (24). Bottom sheet = `rounded-t-sheet` (24). Input, tombol, chip, navbar, badge, lingkaran ikon = `rounded-full`. Kotak logo: 40px = `rounded-tile` (16), 64px = `rounded-card`.
- Bayangan: `shadow-card` untuk card, `shadow-float` untuk navbar, sheet, dan lingkaran Beranda, `shadow-button` untuk Button primary yang tidak nonaktif. Selain itu rata, termasuk isi header.
- Efek kaca **hanya** navbar bawah dan bottom sheet: `bg-white/90 backdrop-blur-xl border border-white` (sheet `bg-white/95`).

### 1.4 Gerak

| Token | Nilai | Untuk |
|---|---|---|
| press | 120ms ease-out | tekan, hover, ganti warna |
| enter | 220ms `ease-enter` | sheet masuk, indikator navbar pindah, isi halaman masuk (bagian 8) |
| exit | 150ms `ease-exit` | sheet keluar, navbar sembunyi |

Hanya `transform`, `opacity`, warna (dan `width`/`height` khusus indikator navbar). Tidak ada animasi berulang selain spinner dan kilau skeleton saat memuat.

### 1.5 Ikon

**Material Symbols Outlined** (Google, Apache 2.0), sama dengan acuan. Muat subset saja di `<head>` root layout (nama ikon wajib urut abjad; ikon baru ditambahkan ke daftar ini):

```
https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=account_balance,account_balance_wallet,add,apps,arrow_back,arrow_downward,arrow_forward,arrow_outward,arrow_upward,bar_chart,calendar_today,category,check_circle,chevron_left,chevron_right,close,computer,cottage,directions_car,document_scanner,error,event_repeat,expand_more,family_restroom,flag,group,home,lock,logout,mail,medical_services,movie,payments,percent,person,progress_activity,receipt_long,redeem,restaurant,savings,school,send,settings,shopping_bag,smartphone,storefront,swap_horiz,upload_file,visibility,visibility_off,workspaces&display=block
```

Komponen `<Icon name size={24} filled />`: `span.material-symbols-outlined`, `aria-hidden="true"`, `font-size` = size, kotak `width/height` = size dengan `overflow:hidden` (cegah loncat saat font belum termuat), `filled` = `font-variation-settings: 'FILL' 1`. Ukuran: 24 (standar), 16 (di dalam tombol, chip, dan card kecil Beranda), 32 (EmptyState).

### 1.6 Kontras (WCAG AA: teks 4.5:1, teks besar dan garis kontrol 3:1)

| Pasangan | Rasio | Hasil |
|---|---|---|
| ink di bg / white / lavender / blue | 11.5 / 12.3 / 9.8 / 9.6 | lolos |
| muted `#545A7E` di bg / white / lavender / blue | 6.3 / 6.7 / 5.3 / 5.2 | lolos |
| ink / muted di `akun-custom` | 10.0 / 5.4 | lolos |
| putih di primary, primary di white / bg | 5.1 / 5.1 / 4.8 | lolos |
| income / warning / expense di white | 4.9 / 4.9 / 5.5 | lolos |
| income / warning / expense di bg | 4.6 / 4.6 / 5.1 | lolos |
| putih di header, titik paling terang `#6B7398` | 4.6 | lolos |
| putih di chip header dan avatar (`ink/25`), juga di atas lingkaran hiasan | 4.75 ke atas | lolos |
| putih di lingkaran hiasan (`white/10`) | 3.8 sampai 4.2 | **hanya teks besar** (H1 dan angka utama) |
| ink di `line` (lingkaran ikon) | 6.1 | lolos |
| `control` di bg (garis input) | 3.5 | lolos |

Warna acuan yang tidak lolos dan penggantinya (karakter warna tetap, hanya digelapkan):

| Acuan | Masalah | Pakai |
|---|---|---|
| primary `#646C91` sebagai teks di lavender / blue | 4.1 / 4.0 | `muted` atau `ink` |
| income / warning di lavender atau blue | 3.8 sampai 3.9 | `*-strong` (4.8 sampai 5.0) |
| expense di lavender atau blue | 4.4 / 4.3 | `expense-strong` (5.3 / 5.2) |
| putih di ujung gradasi header `#7F87AE` | 3.5 | ujung `#6B7398` (4.6) |
| garis `#A9B8D0` sebagai batas input | 2.0 | `control` `#7884A3` (3.7 di putih, 3.5 di bg). `line` tetap untuk garis hiasan |
| putih transparan (80%) di primary | 4.0 | putih penuh |

Status uang selalu ditandai tanda `+`/`-` atau kata, tidak warna saja.

## 2. Komponen dasar (`components/ui/`)

Aturan bersama: area sentuh minimal 44x44, jarak antar target minimal 8 (kecuali slot navbar dan baris daftar yang memang menempel), `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`. Respons tekan muncul di `:active` tanpa menunggu server. Hover hanya di `@media (hover:hover)`.

### 2.1 Button

Satu ukuran: tinggi 48, `px-6`, `rounded-full`, `text-sm font-semibold`, ikon opsional 16 di kiri **atau** kanan label dengan `gap-2`. Ikon kanan hanya untuk tombol kirim layar akun (7.3). Lebar mengikuti isi; `fullWidth` untuk footer sheet. Label diawali kata kerja ("Simpan transaksi", "Coba lagi").

| Varian | Default | Hover | Ditekan |
|---|---|---|---|
| primary | `bg-ink text-white shadow-button` | `bg-muted` | `bg-muted` |
| brand (hanya layar akun) | `bg-primary text-white shadow-button` | `bg-muted` | `bg-ink` |
| secondary | `bg-lavender text-ink` | `bg-blue` | `bg-blue` |
| tertiary | `bg-transparent text-primary`, `px-4` | `bg-lavender text-ink` | `bg-lavender text-ink` |
| destructive | `bg-expense text-white` | `bg-expense-strong` | `bg-expense-strong` |

- Ditekan (semua): `scale(0.97)`, 120ms.
- Fokus: outline global.
- Nonaktif: `disabled`, `opacity-45`, tanpa hover dan scale, `cursor-not-allowed`.
- Loading: ikon `progress_activity` 16 berputar (1 detik per putaran) menggantikan ikon kiri, label tetap (ikon kanan: spinner di tengah, label dan ikon `opacity-0`), `aria-busy="true"`, klik diabaikan, lebar tidak berubah (sediakan ruang spinner dengan menumpuk di atas label yang `opacity-0` bila tidak ada ikon).

### 2.2 Input

Susunan: label (`text-sm font-semibold`), `gap-2`, field, `gap-1`, pesan bantu atau error (`text-xs`). Field: tinggi 48, lebar penuh, `px-4`, `rounded-full`, `bg-bg border border-control text-base`. Ikon kiri opsional 24 `text-muted`, 16 dari tepi, `pointer-events-none`, field jadi `pl-12`; ikon tidak berubah warna saat error. Pesan sejajar dengan label, bukan dengan teks di dalam field. Placeholder `text-muted`, hanya contoh format, bukan pengganti label.

| Keadaan | Tampilan |
|---|---|
| Hover | `border-primary` |
| Fokus | `bg-white border-primary` + outline global |
| Error | `border-expense`, pesan `text-expense` dengan ikon `error` 16, `aria-invalid`, `aria-describedby`. Cek saat blur, hilang begitu diketik benar |
| Nonaktif | `bg-bg text-muted opacity-45`, `disabled` |
| Loading | tidak ada; saat form menyimpan, field `readOnly` dan tombol yang loading |
| Ditekan | sama dengan fokus |

### 2.3 Card

`bg-surface rounded-card p-4 shadow-card border border-line/40`. Judul card opsional, isi `gap-2`. Jangan menaruh card di dalam card. Varian warna: `bg-blue` (My Wallet di Beranda saat kosong) dan warna jenis akun (10.2).

- Statis (default): tanpa hover atau tekan.
- Interaktif (seluruh card adalah `Link` atau `button`): hover `border-primary`, ditekan `scale(0.98) bg-bg`, fokus outline global.
- Nonaktif: `opacity-45`, bukan link.
- Loading: ganti isi dengan Skeleton berukuran sama.

### 2.4 Bottom sheet

Pakai `<dialog>` + `showModal()` (fokus terkurung dan Escape sudah bawaan).

- Mobile: nempel bawah, lebar penuh, `rounded-t-sheet`, kaca, tinggi mengikuti isi, maksimal `88dvh`. Langsung terbuka penuh, tidak ada posisi setengah.
- 768px ke atas: di tengah, lebar 480, `rounded-sheet`, maksimal `85dvh`, tanpa handle dan tanpa geser.
- Isi urut: handle 40x4 `bg-line rounded-full` (area geser setinggi 24); header (H2 + tombol tutup 44x44 ikon `close`, `aria-label="Tutup"`); body `px-4 overflow-y-auto overscroll-contain`; footer menempel dengan `p-4` dan `pb-[max(16px,env(safe-area-inset-bottom))]`.
- Latar: `backdrop:bg-ink/40`.
- Buka: geser dari bawah 220ms `ease-enter`. Tutup: 150ms `ease-exit`.
- Geser: hanya dari handle dan header, sheet ikut jari ke bawah (tidak bisa ke atas). Lepas lebih dari 96px atau kecepatan di atas 0.5px/ms = tutup, selain itu kembali.
- Tutup lewat tombol, Escape, atau ketuk latar. Kalau form sudah diisi, geser dan ketuk latar tidak menutup, hanya tombol tutup, lewat konfirmasi "Buang isian ini?" (10.6).
- Fokus masuk ke field pertama (kalau tidak ada, tombol tutup) dan kembali ke pemicu saat ditutup. Halaman di belakang tidak bisa di-scroll.
- Keyboard HP: tinggi maksimal dihitung dari `visualViewport.height`, sheet digeser sebesar tinggi keyboard supaya field aktif dan tombol simpan tetap terlihat.
- Loading: header tampil, body Skeleton. Error: pesan + tombol "Coba lagi" di body.

### 2.5 Skeleton

`bg-lavender rounded-card` (baris teks: `rounded-full`, tinggi 16 atau 12; lingkaran: `rounded-full`). Kilau menyapu kiri ke kanan (8.6), mati saat reduced motion. Bentuk dan ukuran meniru isi asli. Bungkus `role="status"` dengan teks `sr-only` "Memuat". Tidak bisa difokus atau ditekan. Tampilkan hanya kalau muat lebih dari 300ms (8.6).

### 2.6 Empty state

Di dalam Card, rata tengah, `p-8`, `gap-2`:

1. Lingkaran ikon 64x64 `rounded-full bg-lavender text-ink`, ikon 32.
2. Judul (`text-base`).
3. Penjelasan `text-sm text-muted`, maksimal lebar 280.
4. Badge opsional "Segera hadir": `rounded-full bg-blue text-ink text-xs px-2 py-1`.
5. Tombol opsional (satu). Hanya kalau aksinya benar-benar jalan.

Varian error: ikon `error` warna `expense-strong`, judul dan penjelasan error, tombol "Coba lagi".

Untuk bagian kecil di Beranda, keadaan kosong memakai Card berisi satu `MenuRow` (2.9), bukan EmptyState.

### 2.7 Logo

Satu komponen `Logo` untuk semua tempat, supaya ganti logo cukup di satu file. Gambar: logo "Wadah Bersama" (dua koin di atas wadah). Di latar gelap: koin kiri `line`, koin kanan `amber` (#E0A458, hanya untuk logo), wadah putih. File ikon: `app/icon.svg`, `app/apple-icon.png`, `app/favicon.ico`, `public/icon-*.png`.

```html
<svg viewBox="24 28 208 208" aria-hidden="true">
  <circle cx="80"  cy="76" r="36" class="fill-line" />
  <circle cx="176" cy="76" r="36" class="fill-amber" />
  <path d="M24 128H232A104 96 0 0 1 24 128Z" class="fill-white" />
</svg>
```

| Tempat | Kotak | Simbol | Kotaknya |
|---|---|---|---|
| Header lima menu | 40, `rounded-tile` | 24 | `bg-white/15 border border-white/30` |
| Header layar akun | 40, `rounded-tile` | 24 | sama |
| Rail dan sidebar | 40, `rounded-tile` | 24 | `bg-ink`, tanpa garis |

Tanpa blur dan bayangan. Wordmark: teks "TAMI" `font-display font-bold`, `text-lg` di samping kotak (`gap-2`); di layar akun `text-base` di bawah kotak. Logo bukan link.

### 2.8 Avatar

Lingkaran berisi inisial user yang sedang login. Bukan tombol: tanpa hover, tekan, fokus; `aria-hidden`, karena namanya sudah tertulis di Beranda, Lainnya, dan Profil. Pintu ke Profil adalah Card akun di Lainnya (5.3).

| Tempat | Ukuran | Tampilan |
|---|---|---|
| Header lima menu | 40 | `bg-ink/25 border border-white/35 text-white text-xs font-semibold` |
| Card akun di Lainnya | 56 | `bg-primary text-white font-display text-lg font-semibold` |
| Header Profil (12.2) | 56 | warna dan garis seperti header lima menu, huruf seperti Card akun |

Data dari sesi (`getClaims`): `user_metadata.full_name` dan `email`. Inisial huruf besar: huruf pertama kata pertama dan kata terakhir; satu kata = dua huruf pertamanya; tanpa nama = huruf pertama email.

### 2.9 MenuRow

Baris yang sudah ada (5.3): lingkaran ikon 40, judul `text-sm font-semibold`, keterangan `text-xs text-muted`, badge opsional, `gap-4`. Tambahan: warna lingkaran `lavender` (default), `blue`, `line`, atau `white` (di card biru); ikon selalu `ink`. Dipakai di Lainnya, catatan di Jadwal dan Goals, dan bagian kosong di Beranda.

## 3. Navbar bawah (di bawah 768px)

Urutan tetap:

| # | Label | Rute | Ikon |
|---|---|---|---|
| 1 | Transaksi | `/transaksi` | `receipt_long` |
| 2 | Jadwal | `/jadwal` | `event_repeat` |
| 3 | **Beranda** | `/` | `home` |
| 4 | Goals | `/goals` | `flag` |
| 5 | Lainnya | `/lainnya` | `apps` |

### 3.1 Ukuran

- Wadah: `fixed`, kiri-kanan 16, `max-w-96 mx-auto`, `bottom: max(16px, calc(env(safe-area-inset-bottom) + 8px))`, z-30.
- Bar: tinggi 56, `p-1`, `rounded-full`, kaca, `shadow-float`.
- 5 slot sama lebar (`flex-1 min-w-0`, tanpa gap). Di 375px tiap slot 67, di 320px 56.
- Item biasa: tinggi 48, ikon 24 di atas label.
- Beranda: lingkaran 64x64 di tengah slot, naik 16 di atas tepi atas bar, `bg-white border border-line shadow-float`, ikon 24 + label.
- Set `export const viewport = { viewportFit: "cover" }` supaya safe area terbaca.
- Ruang konten: `main` diberi `padding-bottom: calc(max(16px, env(safe-area-inset-bottom) + 8px) + 88px)`.

### 3.2 Indikator adaptif

Satu elemen `bg-lavender rounded-full`. Urutan lapisan: latar lingkaran Beranda, indikator, lalu ikon dan label.

| Aktif | Indikator |
|---|---|
| Item biasa | selebar slot x 48, pas di item |
| Beranda | 64x64 dengan `border-4 border-white`, pas di lingkaran |

Posisi dan ukuran dibaca dari elemen aslinya (`getBoundingClientRect`, hitung ulang dengan `ResizeObserver`). Pindah 220ms `ease-enter` (posisi, lebar, tinggi). Render pertama tanpa animasi.

Aktif ditentukan **rute** (`usePathname`), jadi benar juga saat tombol back atau buka link. Item aktif: `text-ink font-semibold`, ikon terisi, `aria-current="page"`. Lainnya: `text-muted`.

### 3.3 Sentuhan

**Tekan:** `scale(0.95)` 120ms pada item (Beranda juga). Indikator dan rute pindah saat itu juga (optimistis, jangan tunggu halaman jadi). Menekan menu yang sedang aktif: scroll ke atas.

**Hover (mouse):** item non-aktif `text-ink`.

**Fokus:** Tab berurutan 1 sampai 5, outline global mengikuti bentuk item, Enter membuka. Elemen: `<nav aria-label="Menu utama">` berisi `Link` dengan `draggable={false}`.

**Geser:**
1. `pointerdown` pada item yang sedang aktif (tempat indikator berada). Simpan posisi X.
2. Selama geseran horizontal kurang dari **8px**, anggap tap (klik link biasa).
3. Lewat 8px: `setPointerCapture`, masuk mode geser. Indikator mengikuti jari tanpa transisi, dibatasi dari pusat item 1 sampai pusat item 5. Lebar, tinggi, dan posisi vertikal diinterpolasi antara dua item yang diapit, jadi membesar mulus saat mendekati Beranda. Item terdekat ikut bergaya aktif.
4. `pointerup`: snap 220ms ke item terdekat, lalu `router.push` **sekali**. Batalkan event `click` sesudah geser supaya tidak pindah dua kali.
5. `pointercancel` atau Escape: kembali ke item asal, tidak pindah.

`touch-action: none` pada elemen nav supaya geser tidak berubah jadi scroll. Geser hanya tambahan; semua menu tetap bisa ditekan.

### 3.4 Keyboard dan reduced motion

- Keyboard HP muncul (fokus di input/textarea dan `window.innerHeight - visualViewport.height > 150`): navbar turun keluar layar 150ms, diberi `inert`. Kembali saat keyboard tutup.
- Bottom sheet terbuka: navbar tertutup latar `dialog`, tidak perlu logika tambahan.
- Reduced motion: indikator langsung loncat, tanpa scale dan geser sembunyi. Saat digeser indikator tetap ikut jari (gerak langsung dari user).

## 4. Tablet, desktop, dan kerangka halaman

| Lebar | Navigasi | Kolom konten |
|---|---|---|
| < 768 | navbar bawah | penuh, `px-4` |
| 768 sampai 1023 (`md`) | rail kiri 80 | maks 448 (`max-w-112`), di tengah, `px-4` |
| 1024 ke atas (`lg`) | sidebar kiri 256 | maks 448, di tengah, `px-4` |

Tablet dan desktop **sementara** memakai susunan mobile di satu kolom tengah. Desain khususnya menyusul.

Rail dan sidebar: `fixed` setinggi `100dvh`, `bg-surface`, garis kanan `lavender`, `overflow-y-auto`. Tidak ada tombol ciutkan; lebarnya mengikuti layar. Urutan: Beranda, Transaksi, Jadwal, Goals, Lainnya (tanpa geser).

- Sidebar: Logo 40 + "TAMI" (2.7, `text-ink`, `p-4`), lalu item tinggi 44, `px-4 gap-2 rounded-full`, ikon 24 + label `text-sm`, jarak antar item 8, padding sisi 16.
- Rail: Logo 40 di atas, lalu item 64x56, ikon di atas label `text-xs`, rata tengah.
- Aktif: `bg-lavender text-ink font-semibold`, ikon terisi, `aria-current`. Lainnya `text-muted`. Hover `bg-bg text-ink`, tekan `scale(0.97)`, fokus outline global.

### Header (semua ukuran)

Acuan: `tami_dashboard_rancangan_ulang`, `tami_transaksi_rancangan_ulang`, `tami_goals`. Satu komponen latar header untuk lima menu dan layar akun.

**Latar**, dari belakang ke depan. Semua `aria-hidden` dan `pointer-events-none`:

1. Gradasi `linear-gradient(135deg, #646C91, #6B7398)`, selebar layar (di `md` ke atas: selebar area di kanan rail/sidebar). Tanpa sudut bulat bawah.
2. Gelombang di tepi bawah gradasi: tinggi 28, lebar penuh, `bottom: -1px` (mencegah garis tipis), `fill` = `bg`:

   ```html
   <svg viewBox="0 0 390 28" preserveAspectRatio="none"><path d="M0,12 C100,28 210,-4 390,14 L390,28 L0,28 Z" /></svg>
   ```
3. Dua lingkaran `bg-white/10`, posisinya sama di semua layar dan tidak pernah bergerak. Lapisannya mulai dari `top: env(safe-area-inset-top)`:

   | | Diameter | Posisi |
   |---|---|---|
   | Kanan atas | 176 | `top: -48px; right: -48px` |
   | Kiri | 112 | `top: 88px; left: -56px` |

Header `relative isolate overflow-x-clip on-header text-white`. Isinya di atas semua lapisan itu. Teks kecil tidak boleh menyentuh lingkaran (1.6), kecuali di dalam chip atau avatar.

**Isi header lima menu**, di kolom konten, mulai `env(safe-area-inset-top) + 16px`:

| Baris | Tinggi | Isi |
|---|---|---|
| 1 | 40 | kiri Logo + "TAMI"; kanan Avatar |
| jarak | 8 | |
| 2 | 48 | kiri H1 (`min-w-0 truncate`); kanan chip bulan, hanya di Beranda dan Transaksi (`shrink-0`) |
| jarak | 8 (Beranda 16) | |
| 3 | 64 (Beranda 240) | angka utama, lingkaran saldo di Beranda (5.2), atau identitas di Profil (12.2) |

- Tinggi header tetap, ditambah `env(safe-area-inset-top)`: **220** untuk Transaksi, Jadwal, Goals, Lainnya, My Wallet, Kategori, Profil; **420** untuk Beranda.
- Baris 1 dan 2 menempati posisi yang sama persis di lima menu.
- Angka utama, rata tengah: label `text-sm font-medium`, lalu angka (1.2).
- Chip bulan: `rounded-full bg-ink/25 border border-white/25 px-2 py-1 gap-1 text-xs font-medium`, ikon `calendar_today` 16, bulan berjalan ("Desember 2026", `id-ID`, zona `Asia/Jakarta`); di Transaksi: bulan yang sedang dipilih (11.2). Keterangan, bukan tombol: tanpa panah, hover, tekan, atau fokus.
- Pemilih space dan lonceng notifikasi tidak ditampilkan sampai fiturnya ada. Pemilih space nanti menggantikan teks "TAMI" di baris 1.
- Rute di luar lima menu (`/komponen`): latar yang sama, hanya baris 1 dan 2, tinggi 156.

Header ikut ter-scroll (tidak sticky).

**Isi halaman** naik menimpa gelombang: `relative z-10 -mt-6` (layar akun `-mt-8`), jarak antar blok 16, bawah `pb-4`. Blok pertama selalu Card atau Skeleton, jangan teks langsung, karena separuhnya berada di atas header.

Struktur yang disarankan: `app/(app)/layout.tsx` (navigasi + main), satu `page.tsx` per rute, `loading.tsx` dan `error.tsx` di `(app)` supaya navbar tetap ada. Untuk lima menu header dirender oleh layout, bukan oleh halaman (8.2).

## 5. Lima menu (keadaan kosong)

Pola halaman: Beranda = dashboard, Transaksi, Jadwal, Goals = list, Lainnya = menu list.

### 5.1 Keadaan yang sama di semua halaman

| Keadaan | Isi |
|---|---|
| Loading (`loading.tsx`) | header asli tetap (judul menu, bukan Skeleton), isi: Skeleton 88 lalu Skeleton 224. Lainnya: Skeleton 96 (card akun), 288, lalu 144 (dua grup). Aturan tampil di 8.6 |
| Error (`error.tsx`) | Empty state varian error. Judul "Halaman gagal dibuka". Teks "Cek koneksi kamu, lalu coba lagi." Tombol primary "Coba lagi" memanggil `retry()` (isi diambil ulang dari server; `reset()` hanya menggambar ulang), loading sampai selesai |
| Sukses | halaman di bawah ini tampil; belum ada aksi simpan, jadi tidak ada toast |

**Aturan isi selama belum ada data.** Yang boleh tampil: saldo asli dari akun uang (bagian 10), angka dari transaksi asli (bagian 11), `Rp0` untuk angka yang fiturnya belum ada, nama dan email user yang login, bulan berjalan. Dilarang: angka, nama, akun uang, transaksi, atau persentase contoh. Fitur yang belum ada ditiadakan, atau ditandai "Segera hadir" tanpa bentuk tombol. `Rp0` dikirim sebagai nilai (prop), bukan teks tetap di komponen, supaya tinggal diganti data asli.

### 5.2 Beranda, Transaksi, Jadwal, Goals

#### Beranda (`/`), acuan `tami_dashboard_rancangan_ulang/screen.png`

Header: H1 dua baris, "Hai," `text-sm font-normal` lalu "{nama depan}!" `text-xl font-bold truncate` (satu elemen `h1`, terbaca "Hai, {nama depan}!"). Tanpa nama: "Hai!". `<title>` tetap "Beranda". Chip bulan di kanan.

Lingkaran saldo 240x240, rata tengah:

- Cincin: lingkaran jari-jari 115, garis 10, `line` 55%. Cincin putih (porsi pengeluaran, `stroke-linecap="round"`, mulai dari atas) belum digambar (11.7).
- Piringan dalam: diameter 208, `bg-ink/15 border border-white/30`, tanpa blur.
- Isi rata tengah: "Total saldo" `text-sm font-medium`; total saldo sebagai angka utama; lalu tombol **Catat** (11.3).

Isi, urut:

1. **Empat card ringkas**, `flex flex-wrap gap-2`, tiap card `flex-1 basis-[calc(50%-4px)]`: normalnya dua per baris. Nominal tidak pernah dipotong atau turun baris (`whitespace-nowrap`), jadi card yang nominalnya tidak muat di setengah baris mengambil satu baris penuh. Card berikutnya mengisi baris sesudahnya, dan yang tersisa sendirian juga selebar penuh. Urutan tetap. Tiap card = Card interaktif `href` (2.3), `p-4`, `gap-2`: baris atas lingkaran ikon 32 (ikon 16) di kiri dan `arrow_outward` 16 `text-muted` di kanan; label `text-sm text-muted`; nilai.

   | Card | Tujuan | Ikon, lingkaran | Nilai |
   |---|---|---|---|
   | Pemasukan | `/transaksi?jenis=income` | `arrow_downward` `income-strong`, lavender | bulan ini (11.7) |
   | Pengeluaran | `/transaksi?jenis=expense` | `arrow_upward` `expense-strong`, lavender | bulan ini (11.7) |
   | Goals | `/goals` | `flag` `ink`, blue | "Segera hadir" `text-xs text-muted` |
   | Jadwal | `/jadwal` | `event_repeat` `ink`, blue | "Segera hadir" `text-xs text-muted` |

2. **My Wallet**: H2, `gap-2`, Card. Isinya di 10.3.
3. **Transaksi terbaru**: H2, `gap-2`, Card. Isinya di 11.7.

`?jenis=` hanya jadi isi awal "Tampilkan" di Transaksi (nilai lain = Semua), bulannya bulan berjalan. Ganti saringan tidak mengubah URL; navbar membuka Semua.

Jarak antar tiga bagian 24. Perpindahan lewat card memakai geseran dan indikator navbar yang sama dengan menekan menu; `prefetch={true}` seperti navbar.

#### Transaksi (`/transaksi`), acuan `tami_transaksi_rancangan_ulang/screen.png`

Isi lengkapnya di 11.2.

#### Jadwal (`/jadwal`), acuan `tami_jadwal_menabung/screen.png`

Header: H1 "Jadwal", angka utama "Total tabungan" `Rp0`.

1. Card berisi MenuRow `event_repeat` (blue): "Cuma catatan", "Centang jadwal nggak mengubah saldo kamu."
2. EmptyState `event_repeat`: "Jadwal nabung lagi disiapin", "Nanti kamu bisa bikin checklist biar rajin nabung.", badge "Segera hadir".

#### Goals (`/goals`), acuan `tami_goals/screen.png`

Header: H1 "Goals", angka utama "Dialokasikan ke goals" `Rp0`.

1. Card berisi MenuRow `account_balance_wallet` (lavender): "Bagian dari saldo", "Goal itu bagian dari saldo kamu, bukan uang tambahan."
2. EmptyState `flag`: "Goals lagi disiapin", "Nanti kamu bisa pasang target buat tabungan kamu.", badge "Segera hadir".

#### Sentuhan

| Elemen | Tekan | Geser | Fokus |
|---|---|---|---|
| Card ringkas Beranda | `scale(0.98) bg-bg`, lalu pindah | scroll halaman | outline global |
| Header, avatar, chip, Card lain, EmptyState | tidak bereaksi | scroll halaman | tidak bisa difokus |
| Navbar | bagian 3 | bagian 3 | bagian 3 |

### Halaman tidak ketemu (`app/not-found.tsx`)

Untuk yang sudah login (yang belum tetap diarahkan ke Masuk). Latar dan kolom sama dengan layar akun: `AuthHeader` "Nggak ketemu", satu `EmptyState` `-mt-8` di kolom 448: ikon `error` (bukan varian error), "Halamannya nggak ada", "Alamatnya salah, atau halamannya udah dipindah.", `ButtonLink` primary **Ke Beranda** ke `/`. `<title>` "Nggak ketemu". Tidak ada keadaan loading, kosong, atau gagal.

### 5.3 Lainnya

Acuan: `tami_lainnya/screen.png`. Header: H1 "Lainnya", angka utama "Total saldo" `Rp0`.

Urutan: Card akun, grup "Kelola keuangan", grup "Space". Keluar ada di Profil (7.9).

Card akun: `flex-row items-center gap-4`, Avatar 56, lalu nama `font-display text-lg font-semibold` dan email `text-sm text-muted`, keduanya `truncate` di wadah `min-w-0 flex-1`, lalu "Nama, password, dan keluar" `text-xs text-muted`. Tanpa nama: baris nama tidak ada. Seluruh Card satu `Link` ke `/lainnya/profil` (Card interaktif 2.3), diawali teks `sr-only` "Profil:", dengan `chevron_right` 24 `text-muted` di kanan.

Judul grup H2 `text-sm font-semibold text-muted`, `gap-2` ke daftarnya. Tiap grup satu Card `p-0` berisi baris yang dipisah garis `lavender`. Satu kolom di semua ukuran.

Baris: tinggi minimal 72, `p-4 gap-4`; lingkaran ikon 40x40 (warna per baris: lavender, blue, line, lalu lavender lagi); judul `text-sm font-semibold` + keterangan `text-xs text-muted` (`min-w-0`); badge "Segera hadir" di kanan (`shrink-0`).

| Grup | Judul | Keterangan | Ikon |
|---|---|---|---|
| Kelola keuangan | My Wallet | Bank, e-wallet, sama dompet tunai | `account_balance_wallet` |
| Kelola keuangan | Kategori | Kelompok uang masuk dan keluar | `category` |
| Kelola keuangan | Analytics | Cek arus kas dan kategori | `bar_chart` |
| Kelola keuangan | Import | Masukin file mutasi | `upload_file` |
| Space | My Spaces | Pindah atau bikin space baru | `workspaces` |
| Space | Members | Atur akses pasangan atau grup | `group` |

Baris Settings tidak ditampilkan: urusan akunnya sudah di Profil, sisanya belum ada.

Baris My Wallet dan Kategori sudah bisa dibuka: `Link` ke `/lainnya/wallet` dan `/lainnya/kategori` dengan chevron `chevron_right` 24 `text-muted`, tanpa badge. Baris lain belum bisa dibuka: elemen `li` biasa (bukan link atau tombol), tanpa chevron, tanpa hover, tekan, atau fokus. Teks tetap warna penuh supaya terbaca. Saat fiturnya jadi: baris jadi `Link`, badge diganti chevron, hover `bg-bg`, ditekan `bg-lavender`, fokus outline ke dalam (`-outline-offset-2`).

## 6. Cek sebelum dianggap selesai

Bagian 13 (desktop) menang atas bagian 4, 5, dan "Tablet dan desktop" di bagian lain kalau bertentangan.

- 320, 375, 768, 1024, 1280px: tidak ada scroll samping, tidak ada isi tertutup navbar.
- Navbar: tap, geser ke tiap item, back browser, buka URL langsung, keyboard Tab, reduced motion.
- Tidak ada nilai warna, radius, atau jarak di komponen selain token dan ukuran di dokumen ini.

## 7. Layar akun

Acuan: `all_design/stitch_tami_ui_ux_design_system/tami_masuk`, `tami_daftar`, `tami_lupa_password`. Susunan dan isinya diambil dari sana; bentuk, ukuran, dan warna ikut bagian 1, 2, dan header di bagian 4. `/password-baru` tidak punya acuan sendiri, jadi mengikuti `tami_lupa_password`. Tagline bahasa Inggris, pil "Balik ke Login" di header, dan judul kedua di card dari acuan tidak dipakai.

### 7.1 Rute dan pengalihan

| Rute | H1 | `<title>` |
|---|---|---|
| `/masuk` | Masuk | Masuk |
| `/daftar` | Daftar | Daftar |
| `/lupa-password` | Lupa password | Lupa password |
| `/password-baru` | Buat password baru | Password baru |

- Keempatnya di route group `app/(auth)/` dengan layout sendiri: **tanpa** navbar bawah, rail, dan sidebar.
- Belum login lalu membuka rute di `(app)` (termasuk `/`): diarahkan ke `/masuk` sebelum halaman tampil, tanpa sekilas isi aplikasi. Tidak ada halaman Landing.
- Sudah login lalu membuka `/masuk` atau `/daftar`: diarahkan ke `/`. `/lupa-password` **boleh** dibuka saat login (dipakai tombol "Minta link baru" di 7.8).
- `/password-baru` dibuka dari link di email. Tanpa sesi yang sah, atau link membawa error: tampil keadaan "link kedaluwarsa" (7.8), bukan dialihkan.
- Pindah sesudah masuk, daftar, dan keluar pakai `replace`, supaya tombol back tidak balik ke form.
- Verifikasi email dimatikan sementara: daftar berhasil = langsung masuk. Tidak ada layar "cek email" sesudah daftar.

### 7.2 Layout

Mobile (375px), urut dari atas:

1. Header: latar bagian 4, tinggi tetap 288 + `env(safe-area-inset-top)`, sama di empat layar. Isi rata tengah mulai 16 dari atas, `gap-2`: baris merek (Logo 40 + "TAMI" `text-lg` + tagline `text-xs` "One Input. Multiple Insights."), maskot, lalu H1 `text-2xl`.
   - Maskot: `components/auth/maskot.webp` (burung hantu dengan koin dan toples), lingkaran 144 `border-white/25 bg-white/15 p-2`, di 1024 ke atas 256.
   - Maskot bisa dipencet (`button`, `aria-label` "Pencet maskot TAMI, keluar koin"): memantul 320ms dan menyemburkan 12 koin `bg-amber` bertuliskan "Rp" selama 900ms, paling banyak tiga semburan sekaligus. Reduced motion: tanpa gerak.
2. `main`: `px-4 pb-4 -mt-8 relative z-10`, `gap-4`. Isi: satu Card `p-6` yang menimpa gelombang, lalu tautan bawah di dalam pil, rata tengah.

- Pil tautan bawah: `inline-flex items-center rounded-full bg-surface border border-line/40 shadow-card text-sm text-muted`, tinggi 48. Teks diberi `pl-4`, tautan tetap Button tertiary.

- Kolom isi header dan `main`: `max-w-112` (448px) termasuk `px-4`, di tengah, sama dengan lima menu. Latar halaman `bg`, tinggi minimal `100dvh`, bawah ditambah `env(safe-area-inset-bottom)`.
- 768 sampai 1023: sama, satu kolom di tengah; header selebar layar.
- 1024 ke atas (acuan `Login/` di folder TAMI 2): dua card berdampingan di tengah layar, `max-w-5xl gap-4 p-8`. Kiri panel gradasi (`rounded-card`, minimal 480): merek di kiri atas, maskot di tengah, gelombang `white/10`. Kanan card putih: H1 dan pengantar rata kiri, form, tautan bawah tanpa bayangan.
- Halaman ikut ter-scroll. Saat keyboard HP muncul, field aktif dan tombol kirim harus bisa dicapai dengan scroll.
- Logo: 2.7.

Isi Card, urut: kalimat pengantar (`text-sm text-muted`, rata tengah), pesan form (hanya saat ada), field, tombol utama. Jarak antar blok `gap-4`.

### 7.3 Komponen

Card (statis), Input, Button primary `fullWidth`, Icon, EmptyState, Skeleton, BottomSheet. Tambahan hanya:

- **Input password**: `Input` yang sama, plus tombol 44x44 `rounded-full` di ujung kanan field (2px dari tepi) (ikon `visibility` / `visibility_off`, `aria-label` "Tampilkan password" / "Sembunyikan password", `aria-pressed`). Field `pr-12`. Tombol tidak mencuri fokus dari field (`preventDefault` di `pointerdown`), supaya validasi blur tidak terpicu. Hover `bg-lavender`, ditekan `bg-lavender scale(0.97)`, fokus outline ke dalam. Tiap field punya tombolnya sendiri.
- **Pesan form** (`FormAlert`), untuk error yang bukan milik satu field: `flex gap-2 rounded-card bg-lavender p-4 text-sm text-ink`, ikon `error` 16 `text-expense-strong`, `role="alert"`, `tabindex="-1"`. Muncul di bawah kalimat pengantar, difokus dan digulir ke tampilan. Hilang saat form dikirim lagi.
- **Ikon kiri field**: Nama `person`, Email `mail`, semua password `lock`.
- **Ikon kanan tombol kirim**: Masuk dan Daftar `arrow_forward`, Kirim link `send`. Simpan password dan tombol lain tanpa ikon.
- **Tautan**: `Link` bergaya Button tertiary (tinggi 48, `text-sm font-semibold`). Yang berupa aksi utama di keadaan sukses/error bergaya Button primary.
- Ikon: daftar lengkap di 1.5.

### 7.4 Perilaku form (semua layar akun)

- `<form noValidate>`. Enter mengirim. Tombol kirim **tidak pernah** `disabled`.
- Field yang belum pernah ditinggalkan tidak pernah ditandai error selagi diketik. Cek pertama saat blur; error hilang begitu isian sudah benar (perilaku `Input` sekarang).
- Tekan kirim saat ada yang salah: semua field dicek, tiap field salah menampilkan pesannya (lewat prop `error`, yang juga harus hilang begitu isian benar), fokus ke field salah pertama. Tidak ada request ke server.
- Saat mengirim: tombol `loading`, semua field `readOnly`, kirim kedua diabaikan.
- Gagal dari server atau jaringan: semua isian tetap ada, `FormAlert` tampil, tombol kembali normal.
- Field tidak difokus otomatis saat halaman dibuka (keyboard HP jangan langsung muncul).
- Tidak ada placeholder nama atau email contoh. Placeholder hanya yang tertulis di tabel.

| Field | Atribut | Cek | Pesan |
|---|---|---|---|
| Nama lengkap | `autoComplete="name"`, `autoCapitalize="words"` | kosong sesudah di-trim | Isi nama kamu dulu, ya. |
| | | lebih dari 80 karakter | Kepanjangan, maksimal 80 karakter. |
| Email | `type="email"`, `autoComplete="email"`, `autoCapitalize="none"`, `spellCheck={false}`, placeholder `nama@email.com` | kosong | Isi email kamu dulu, ya. |
| | | bukan bentuk `x@y.z` (sesudah di-trim) | Tulis email lengkap, contoh nama@email.com. |
| Password (Masuk) | `autoComplete="current-password"` | kosong | Isi password kamu dulu, ya. |
| Password (Daftar, Password baru) | `autoComplete="new-password"`, hint "Minimal 8 karakter." | kosong | Bikin password dulu, ya. |
| | | kurang dari 8 karakter | Tambahin lagi, minimal 8 karakter. |
| | | lebih dari 72 **byte** | Kepanjangan. Maksimal 72 huruf biasa; huruf beraksen dan emoji dihitung lebih. |
| Konfirmasi password | `autoComplete="new-password"` | kosong | Ulangi password kamu, ya. |
| | | beda dengan password | Belum sama dengan password di atas. |

Kalau password diubah sesudah konfirmasi terisi, konfirmasi dicek ulang. Password tidak di-trim.

Panjang password dihitung sama dengan server: minimal per karakter (`[...v].length`), maksimal per byte UTF-8 (`new TextEncoder().encode(v).length`), karena bcrypt berhenti di 72 byte (`supabase/auth`, `internal/api/password.go`). Field tidak memakai `maxLength`. Minimal password di setelan Supabase juga 8.

Pesan form yang dipakai bersama:

| Kejadian | Teks |
|---|---|
| Jaringan putus atau request tidak sampai | Nggak bisa nyambung. Cek internet kamu, lalu coba lagi. |
| Terlalu banyak percobaan (`over_request_rate_limit`) | Kebanyakan nyoba. Tunggu beberapa menit, lalu coba lagi. |
| Lainnya (tak dikenal) | Ada yang nggak beres di kami. Coba lagi sebentar lagi, ya. |

Teks error mentah dari server tidak pernah ditampilkan.

Loading halaman: form tampil langsung, tidak pakai Skeleton (kecuali `/password-baru`, 7.8). Keadaan kosong: form belum diisi, tidak ada tampilan khusus. Halaman gagal dibuka: `error.tsx` seperti 5.1.

### 7.5 Masuk (`/masuk`)

| Urut | Isi |
|---|---|
| Pengantar | Lanjut catat keuangan kamu. |
| Field | Email; Password |
| Tautan | "Lupa password?" rata kanan, tepat di bawah field password |
| Tombol | **Masuk** |
| Bawah | Belum punya akun? [Daftar] |

- Email atau password salah (`invalid_credentials`), `FormAlert`: "Email atau password-nya belum cocok. Cek lagi, atau pakai Lupa password." Tidak menyebut mana yang salah; kedua field tidak diberi garis merah.
- Sukses: tombol tetap loading sampai pindah ke `/`. Tanpa toast.

### 7.6 Daftar (`/daftar`)

| Urut | Isi |
|---|---|
| Pengantar | Bikin akun buat mulai catat keuangan kamu. |
| Field | Nama lengkap; Email; Password; Konfirmasi password |
| Tombol | **Daftar** |
| Bawah | Sudah punya akun? [Masuk] |

- Email sudah dipakai (`user_already_exists`), `FormAlert`: "Email ini udah terdaftar." diikuti tautan "Masuk aja" ke `/masuk` (email tidak ditaruh di URL).
- Password ditolak server (`weak_password`): pesan di bawah field password "Password-nya gampang ditebak. Coba yang lain."
- Sukses: tombol tetap loading sampai pindah ke `/`. Nama lengkap ikut tersimpan di akun.

### 7.7 Lupa password (`/lupa-password`)

| Urut | Isi |
|---|---|
| Pengantar | Tulis email akun kamu, nanti kami kirim link buat ganti password. |
| Field | Email |
| Tombol | **Kirim link** |
| Bawah | [Balik ke Masuk]; kalau sedang login: [Ke Beranda] ke `/` |

- Sukses: Card form diganti EmptyState (ikon `mail`), fokus ke judulnya. Judul "Cek email kamu". Teks "Kalau {email} terdaftar, link ganti password sudah dikirim ke sana. Cek folder spam juga." Tombol secondary **Kirim ulang**. Tautan bawah tetap. Pesannya sama untuk email terdaftar atau tidak.
- **Kirim ulang**: jeda 60 detik sejak kirim terakhir. Tombol tetap bisa ditekan; selama jeda labelnya "Kirim ulang (45 dtk)" dan ketukan tidak mengirim apa-apa. Pembaca layar tidak dibacakan tiap detik. Sesudah terkirim ulang, teks tambahan "Sudah dikirim lagi." (`role="status"`).
- Batas kirim email (`over_email_send_rate_limit`): "Email belum bisa dikirim lagi. Tunggu dulu, paling lama sekitar satu jam, lalu coba lagi." Tampil sebagai `FormAlert` di form, atau di atas EmptyState kalau dari **Kirim ulang**.
- Gagal kirim ulang karena jaringan: `FormAlert` yang sama seperti 7.4, di atas EmptyState.

### 7.8 Buat password baru (`/password-baru`)

| Urut | Isi |
|---|---|
| Pengantar | Bikin password baru buat akun kamu. |
| Field | Password baru (aturan Password Daftar); Konfirmasi password |
| Tombol | **Simpan password** |
| Bawah | tidak ada |

- Selagi link diperiksa: Card berisi Skeleton 2 field + 1 tombol (tinggi 48, `rounded-full`).
- Link kedaluwarsa, sudah dipakai, atau tidak sah: EmptyState varian error. Judul "Link-nya udah nggak berlaku". Teks "Minta link baru, lalu buka dari browser yang sama." Tombol primary **Minta link baru** ke `/lupa-password`, juga saat masih login (7.1). Tautan bawah "Balik ke Masuk" (kalau masih ada sesi: "Ke Beranda").
- Sesi habis saat menyimpan: ganti ke keadaan yang sama.
- Sama dengan password lama (`same_password`): pesan di bawah field "Pakai password yang beda dari sebelumnya." `weak_password`: seperti 7.6.
- Sukses: Card diganti EmptyState (ikon `check_circle`), fokus ke judulnya. Judul "Password sudah diganti". Teks "Lain kali masuk pakai password yang baru." Tombol primary **Lanjut ke Beranda**.

### 7.9 Keluar (di Profil)

Posisi: **paling bawah** di halaman Profil (12.2), jarak 16, selebar kolom konten. Hanya di sana; tidak ada di Lainnya, navbar, atau sidebar.

Bentuk: Card `p-0` tanpa judul grup, satu baris `button` selebar card: tinggi minimal 72, `p-4 gap-4`, kotak ikon 40 `bg-lavender` berisi `logout`, judul "Keluar" `text-sm font-semibold`, keterangan "Keluar dari akun di perangkat ini" `text-xs text-muted`, rata kiri, tanpa chevron dan badge. Hover `bg-bg`, ditekan `bg-lavender`, fokus outline ke dalam.

Konfirmasi: `BottomSheet`.

| Bagian | Isi |
|---|---|
| Judul | Keluar dari TAMI? |
| Body | Buat lihat catatan kamu lagi di perangkat ini, kamu perlu masuk ulang. |
| Footer (menumpuk, `gap-2`) | Button destructive `fullWidth` **Ya, keluar**, lalu Button secondary `fullWidth` **Batal** |

- Batal, tombol tutup, Escape, geser, atau ketuk latar: sheet tutup, fokus balik ke baris Keluar.
- **Ya, keluar**: loading; selama itu sheet tidak bisa ditutup dan Batal diabaikan. Hanya sesi di perangkat ini yang diakhiri (`scope: "local"`).
- Sukses: pindah ke `/masuk`.
- Kalau `signOut` mengembalikan error, periksa sesi lokal (`getSession`). `scope: "local"` menghapus sesi di perangkat **sebelum** menghubungi server, jadi biasanya sudah hilang.
- Sesi lokal **sudah hilang** (misalnya internet putus): user sudah keluar, jangan bilang gagal. Sheet yang sama berganti isi (jangan langsung pindah halaman, karena saat offline yang muncul halaman error browser):

| Bagian | Isi |
|---|---|
| Judul | Kamu udah keluar di sini |
| Body | Sesi di perangkat ini sudah dihapus. Server belum sempat dikasih tahu karena koneksinya bermasalah. |
| Footer | Button primary `fullWidth` **Ke halaman Masuk** (tidak ada Batal) |

  - Fokus pindah ke judul. Tombol tutup, Escape, geser, dan ketuk latar menjalankan hal yang sama dengan **Ke halaman Masuk**; tidak pernah kembali ke Profil seolah masih login.
  - **Ke halaman Masuk**: kalau `navigator.onLine` false, tetap di sheet dan tampilkan `FormAlert` "Internet masih putus. Sambungin dulu, lalu coba lagi." Selain itu `location.replace("/masuk")`, tombol loading.
- Sesi lokal **masih ada**: sheet tetap terbuka, `FormAlert` di body: "Belum berhasil keluar. Cek internet kamu, lalu coba lagi."

### 7.10 Sentuhan dan akses

| Elemen | Tekan | Geser | Fokus |
|---|---|---|---|
| Input | 2.2 | scroll halaman biasa | 2.2 |
| Button, tautan | 2.1 | tidak ada | outline global; di header putih |
| Tombol lihat password | 7.3 | tidak ada | outline ke dalam |
| Baris Keluar | 7.9 | scroll halaman biasa | outline ke dalam |
| Sheet Keluar | 2.4 | 2.4 | 2.4 |

Urutan Tab mengikuti urutan visual: field, tombol lihat password milik field itu, "Lupa password?", tombol kirim, tautan bawah.

Cek tambahan: empat rute di 320, 375, 768, 1280px; keyboard HP terbuka; kirim form kosong; mode offline; link reset lama; tombol back sesudah masuk dan keluar.

## 8. Gerak antar layar

Standar untuk semua layar: yang bergerak hanya **isi**, header dan navigasi diam, arahnya mengikuti urutan.

### 8.1 Teknik

CSS `@keyframes` pada **isi yang baru masuk** saja (`transform` dan `opacity`). Isi lama langsung hilang. Tanpa library dan tanpa API browser khusus, jalan di semua browser, dan ikut jalan saat tombol back.

View Transitions bawaan React (`<ViewTransition>` + `transitionTypes`, ada di Next 16.5) **tidak dipakai**: dokumentasi Next (`node_modules/next/dist/docs/app/guides/view-transitions.md`, "Browser history navigation") menyatakan back/forward browser dan `router.back()` tidak dianimasikan.

### 8.2 Kerangka

Berlaku untuk `(app)` (lima menu) dan `(auth)` (empat layar akun), dengan satu komponen client yang sama di layout masing-masing:

```
layout (tetap)
  header menu / header akun    <- judul dari pathname, tidak ikut animasi, tidak di-mount ulang
  div.geser-* key={pathname}   <- hanya ini yang bergerak
    children (loading.tsx, lalu halaman, atau error.tsx)
  navbar / rail / sidebar (tetap)
```

- **Header diam**: baris 1 dan 2, lingkaran hiasan, dan navigasi tidak bergerak sama sekali. Di antara Transaksi, Jadwal, Goals, Lainnya, dan di antara empat layar akun, tinggi header sama, jadi hanya teksnya yang berganti.
- **Satu pengecualian, ke dan dari Beranda** (420 dan 220): tinggi `header` di alur halaman berganti seketika; gradasi + gelombang (satu lapisan setinggi 420 + safe area) meluncur dengan `transition: transform var(--dur-enter) var(--ease-enter)`, `translateY(0)` di Beranda dan `translateY(-200px)` di empat menu lain. Jangan menganimasikan `height`. Lapisan ini tidak di-mount ulang, jadi ketukan cepat melanjutkan dari posisi terakhir. Lingkaran saldo memudar masuk dengan `muncul` 150ms (tanpa tunda), hanya saat datang dari menu lain. Isi halaman (`z-10`) selalu di atas lapisan ini.
- `page.tsx` dan `loading.tsx` tidak lagi merender header. `(auth)` butuh `layout.tsx` baru; kerangka `AuthPage` (tinggi minimal, header merek, H1) pindah ke sana.
- Judul menu = `label` di `nav-items.ts`, kecuali Beranda (sapaan, 5.2). Judul akun = kolom H1 di 7.1. Rute di luar kedua daftar (misalnya `/komponen`) tetap merender header sendiri dan tidak dianimasikan.
- Satu pembungkus per rute: pergantian skeleton ke isi asli **di dalamnya** tidak mengulang geseran.
- `main` diberi `overflow-x: clip` supaya tidak muncul scroll samping.

### 8.3 Arah

Bandingkan posisi rute lama dan baru di daftar. Naik = **maju** (isi masuk dari kanan), turun = **mundur** (masuk dari kiri). Disimpan sebagai state di komponen layout, dihitung saat render.

| Kelompok | Urutan |
|---|---|
| Lima menu | Transaksi, Jadwal, Beranda, Goals, Lainnya, My Wallet (`/lainnya/wallet`), Kategori (`/lainnya/kategori`), Profil (`/lainnya/profil`) |
| Akun | Masuk, Daftar, Lupa password, Password baru |

- Back dan forward browser memakai aturan yang sama, jadi back otomatis berlawanan dengan perpindahan sebelumnya. `replace` juga sama.
- Lompat lebih dari satu menu: jarak dan durasi tetap, hanya sekali gerak.
- Tanpa animasi: buka pertama atau muat ulang, pindah antara `(auth)` dan `(app)` (masuk, daftar, keluar), rute di luar daftar, dan perubahan di dalam satu rute (error, sukses, sheet).
- Rail dan sidebar memakai arah yang sama (urutan navbar bawah). Belum ada desain gerak khusus desktop.

### 8.4 Nilai

```css
/* globals.css */
.geser-maju   { --geser: 32px;  animation: geser-masuk var(--dur-enter) var(--ease-enter) backwards; }
.geser-mundur { --geser: -32px; animation: geser-masuk var(--dur-enter) var(--ease-enter) backwards; }
@keyframes geser-masuk { from { opacity: 0; transform: translateX(var(--geser)); } }
```

Durasi 220ms (`--dur-enter`), easing `--ease-enter`, jarak 32px. Pakai `backwards`, jangan `forwards` atau `both`, supaya `transform` tidak tertinggal sesudah selesai.

### 8.5 Sentuhan

| Kejadian | Respons |
|---|---|
| Tekan menu atau tautan | Respons tekan dan indikator seperti 3.3, seketika. Isi bergerak saat halaman barunya tiba (dengan `loading.tsx`: skeleton yang masuk) |
| Tekan berturut-turut | Tidak ada antrean dan tidak ada kunci. Animasi yang sedang jalan dibuang, isi tujuan **terakhir** mulai dari awal. Arah dihitung dari halaman yang terakhir tampil. Kembali ke halaman asal sebelum pindah terjadi: tidak ada gerak |
| Menekan menu aktif | Scroll ke atas saja (3.3), tanpa geser |
| Geser indikator navbar | Selama jari menempel hanya indikator yang bergerak, isi diam. Dilepas di menu lain: satu kali geser isi dari menu asal ke tujuan. Batal atau dilepas di menu asal: tidak ada gerak |
| Menyentuh isi saat masih bergerak | Langsung bereaksi; animasi tidak menghalangi sentuhan |
| Usap pada isi | Scroll biasa. Tidak ada usap untuk pindah menu |
| Fokus keyboard | Tidak dipindahkan oleh animasi; urutan Tab tetap |

Sesudah pindah menu, halaman mulai dari atas dengan header terlihat (back browser: posisi scroll dipulihkan seperti biasa).

### 8.6 Loading

| Lama muat | Tampilan |
|---|---|
| di bawah 300ms | tidak ada skeleton; area isi kosong lalu isi tampil |
| 300ms ke atas | skeleton memudar masuk 150ms, lalu berkilau sampai isi datang |

- Isi asli menggantikan skeleton seketika di posisi yang sama, tanpa geser ulang. Tidak ada waktu tampil minimum yang menahan data; pudar masuk sudah mencegah kedip.
- Tunda dan pudar dipasang di **pembungkus** (`muat-tunda`), kilau di **tiap blok**. Jangan keduanya di satu elemen: properti `animation` saling menimpa (terjadi sekarang di `(app)/loading.tsx`, denyutnya tidak jalan).
- Loading tombol tetap seperti 2.1.

```css
.muat-tunda { animation: muncul var(--dur-exit) ease-out 300ms both; }
@keyframes muncul { from { opacity: 0; visibility: hidden; } }

.kilau { position: relative; overflow: hidden; }   /* semua Skeleton, ganti animate-denyut */
.kilau::after {
  content: ""; position: absolute; inset: 0; transform: translateX(-100%);
  background: linear-gradient(90deg, var(--color-transparent), color-mix(in srgb, var(--color-white) 60%, transparent), var(--color-transparent));
  animation: kilau 1.5s ease-in-out infinite;
}
@keyframes kilau { to { transform: translateX(100%); } }
```

### 8.7 Reduced motion

Tanpa geser, tanpa luncuran latar header, dan tanpa kilau: isi langsung berganti (aturan global di 1.1 sudah membuat durasi 0ms), skeleton diam (`.kilau::after { display: none; }` di dalam blok `prefers-reduced-motion`). Tunda 300ms tetap berlaku.

### 8.8 Cek sebelum selesai

- 375px: tiap pasangan menu maju dan mundur; back dan forward browser; empat layar akun.
- Header, navbar, rail tidak bergeser atau berkedip sedikit pun, selain tepi bawah header ke dan dari Beranda (8.2).
- Ketuk lima menu secepat mungkin, geser indikator, lalu batalkan geser.
- Scroll ke bawah lalu pindah menu: header terlihat di halaman tujuan.
- Jaringan diperlambat (skeleton berkilau) dan jaringan cepat (tidak ada kedip). Nilai rasa cepatnya di build produksi: mode dev meng-compile dan tidak prefetch, jadi terasa lebih lambat.
- Reduced motion.

## 9. Daftar cek tampilan (lulus/gagal)

Diukur di browser pada 375x812 kecuali disebut lain. Satu poin gagal = tampilan belum lulus. Uji pakai akun tes, bukan akun asli.

| # | Cek | Lulus kalau |
|---|---|---|
| 1 | Latar header | Sembilan layar punya gradasi, dua lingkaran, dan gelombang 28px; tidak ada garis tipis di bawah gelombang; tidak ada sudut bulat bawah |
| 2 | Tinggi header (safe area 0) | Beranda 420, empat menu lain 220, empat layar akun 288 |
| 3 | Posisi tetap | Kotak Logo, Avatar, dan baris 2 punya koordinat sama di lima menu saat scroll 0 |
| 4 | Card pertama | Mulai di y 396 (Beranda), 196 (menu lain), 256 (layar akun), menimpa gelombang |
| 5 | Logo | Wadah Bersama, kotak 40 di menu dan layar akun; sidebar dan rail memakai kotak `ink` |
| 6 | Avatar | Inisial cocok dengan nama akun tes; akun tanpa nama memakai huruf pertama email |
| 7 | Radius | Card 24, input dan tombol pil, sheet 24 |
| 8 | Input dan tombol | Tinggi 48; ikon kiri sesuai 7.3; field `bg`, jadi putih saat fokus; tombol lihat password 44x44 |
| 9 | Isi jujur | Semua angka berasal dari akun uang dan transaksi asli akun tes; yang fiturnya belum ada Rp0; tidak ada nama, akun uang, transaksi, atau persentase contoh |
| 10 | Tanpa tombol palsu | Tidak ada pemilih space, lonceng, atau kolom cari. Yang "Segera hadir" tidak bisa difokus Tab dan tidak berubah saat ditekan atau di-hover |
| 11 | Card ringkas Beranda | Empat-empatnya bisa ditekan, menuju rute di 5.2, navbar ikut pindah |
| 12 | Isi tiap layar | Urutan, teks, dan ikon sama dengan 5.2, 5.3, dan 7.5 sampai 7.8 |
| 13 | Kontras | Teks kecil 4.5 ke atas, teks besar dan garis kontrol 3 ke atas. Teks kecil di header tidak menyentuh lingkaran hiasan di 320 dan 375 |
| 14 | Lebar | 320, 375, 768, 1024, 1280: tidak ada scroll samping, teks keluar card, atau isi terakhir yang tertutup navbar |
| 15 | Teks panjang | Nama 80 karakter dan email panjang dipotong "...", chip dan avatar tidak gepeng |
| 16 | Tablet dan desktop | Satu kolom maks 448 di tengah area konten, header selebar area itu, rail atau sidebar tetap |
| 17 | Geser antar menu | Hanya isi yang bergeser. Ke dan dari Beranda, tepi bawah header meluncur tanpa kedip, juga saat lima menu diketuk cepat |
| 18 | Reduced motion | Semua berganti seketika, tidak ada yang tertinggal di posisi salah |
| 19 | Alur | Masuk, daftar, lupa password, password baru, dan keluar berjalan sama seperti sebelumnya (bagian 7) |
| 20 | Loading dan error | Skeleton dan "Halaman gagal dibuka" menimpa header seperti Card pertama; header tetap utuh |

## 10. Akun uang dan saldo awal

Acuan: `tami_akun_keuangan`, `tami_tambah_akun`, `tami_dashboard_rancangan_ulang`. Tidak dipakai dari acuan: chip saring, "Sesuaikan", tombol cepat 100rb/500rb/1jt, Tanggal, Catatan, label "Utama", header gelombang di dalam sheet, dan geser samping di Beranda.

Istilah: tempatnya **My Wallet**, isinya **akun**. "Hapus" di TAMI = **Arsipkan**; tidak ada hapus permanen. Space Personal dibuat otomatis dan tidak disebut di layar.

### 10.1 Rute dan navigasi

- Satu rute baru: `/lainnya/wallet`, `<title>` dan H1 "My Wallet". Tidak ada menu navbar baru; Lainnya tetap aktif di navbar, rail, dan sidebar. Menekan Lainnya dari sini membuka `/lainnya`, bukan cuma scroll ke atas.
- Pintu masuk: baris My Wallet di Lainnya (5.3) dan Card My Wallet di Beranda (10.3).
- Header 220 seperti menu lain, angka utama "Total saldo". Baris 2 diawali tombol kembali: `Link` ke `/lainnya`, 44x44 `rounded-full -ml-2`, ikon `arrow_back` 24 putih, `aria-label="Balik ke Lainnya"`, hover dan ditekan `bg-white/15`, ditekan juga `scale(0.97)`. H1 di kanannya, `gap-2`.
- Tambah, ubah, dan arsipkan memakai satu `BottomSheet` di halaman ini, bukan rute sendiri.

### 10.2 Jenis akun

Urutan tetap, dipakai di semua tempat:

| Jenis | Label | Ikon | Token warna | Contoh di field nama |
|---|---|---|---|---|
| Bank/Debit | Bank / Debit | `account_balance` | `akun-bank` #D9E4F2 | Contoh: BCA |
| E-wallet | E-wallet | `smartphone` | `akun-ewallet` #E9E3F5 | Contoh: GoPay |
| Cash/Tunai | Tunai | `payments` | `akun-tunai` #FFFFFF | Contoh: Dompet harian |
| Custom | Custom | `category` | `akun-custom` #DCEBE8 | Contoh: Celengan |

**Warna jenis.** Bank, e-wallet, dan tunai diambil dari `tami_akun_keuangan` dan `tami_dashboard_rancangan_ulang`. Di gambar, Custom sama putihnya dengan Tunai; hijau kebiruan pucat ini pilihan sendiri supaya bisa dibedakan.

| Tempat | Pemakaian |
|---|---|
| My Wallet, grup akun (10.4) | Seluruh Card berwarna jenisnya. Garis pemisah `white` (Tunai: `lavender`) |
| My Wallet di Beranda (10.3) | Tiap baris jenis berwarna jenisnya |
| Diarsipkan (10.7) | Hanya lingkaran ikonnya yang berwarna jenis |
| Select akun di form transaksi (11.8) | Lingkaran ikon akun yang sedang terpilih |

- Lingkaran ikon di atas warna jenis: `white`. Lingkaran yang putih di atas putih (Tunai) diberi `border border-line`.
- Teks tetap `ink` dan `muted`. Warna selalu ditemani ikon dan nama jenis atau judul grup, tidak pernah sendirian.
- Baris akun di atas warna jenis: hover `bg-ink/5`, ditekan `bg-ink/10` (menggantikan `bg-bg` dan `bg-lavender` di 10.8, yang tidak kelihatan di Card e-wallet).
- **Tidak** dipakai di pilihan Jenis akun (10.6), karena lavender di sana berarti terpilih, dan di daftar transaksi, karena lingkarannya milik kategori dan nama akun sudah tertulis.

### 10.3 Total saldo dan Beranda

- Total saldo = jumlah saldo semua akun **aktif**. Sama persis di Beranda, Lainnya, dan My Wallet, dan ikut berubah begitu tambah, ubah, arsip, atau pulihkan berhasil, tanpa muat ulang. Saldo negatif: `-Rp250.000`, tanpa tanda tambahan di Beranda dan Lainnya.
- Total gagal dibaca: angka diganti teks "Belum kebaca" `text-xl font-bold`. Jangan tampilkan `Rp0`, karena itu angka yang salah.
- Saldo akun = saldo awal + pemasukan - pengeluaran + transfer masuk - transfer keluar (11.1). Semua kata "saldo" di bagian 10 berarti angka ini, kecuali field "Saldo awal".

**Card My Wallet di Beranda**: seluruh Card satu `Link` ke `/lainnya/wallet` (Card interaktif 2.3; `bg-blue` saat kosong, `surface` saat ada akun).

| Keadaan | Isi |
|---|---|
| Belum ada akun aktif | `p-4`, MenuRow `account_balance_wallet` (white): "Belum ada akun", "Tambah bank, e-wallet, atau dompet tunai kamu.", `chevron_right` di kanan |
| Ada akun | `p-0`, satu baris per **jenis** yang ada isinya (paling banyak 4), garis pemisah `white`. Baris terakhir: "Kelola akun" `text-sm font-semibold` di kiri, `chevron_right` di kanan, tinggi 48, `px-4` |

Baris jenis: tinggi minimal 72, `p-4 gap-4`, latar warna jenis (10.2) yang ikut sudut Card, MenuRow (white), judul = label jenis, keterangan = nama akunnya kalau cuma satu (`truncate`), selain itu "3 akun". Kanan: jumlah saldo jenis itu, `text-sm font-semibold tabular-nums shrink-0`.

### 10.4 Halaman My Wallet

Urutan isi, jarak antar blok 16:

1. **Card Tambah akun** (Card interaktif, `p-4`): MenuRow `add` (lavender), "Tambah akun", "Bank, e-wallet, tunai, atau custom". Membuka sheet Tambah.
2. **Satu grup per jenis** yang ada isinya, urutan 10.2: H2 bergaya judul grup 5.3, `gap-2`, Card `p-0` berwarna jenis berisi `ul` (10.2). Di dalam grup, akun lama di atas.
3. **Diarsipkan** (10.7), hanya kalau ada isinya.

Baris akun = satu `button` selebar Card, tinggi minimal 72, `p-4 gap-4`, rata kiri: lingkaran ikon 40; nama `text-sm font-semibold truncate`, di bawahnya saldo `font-display text-lg font-semibold tabular-nums`; `chevron_right` 24 `text-muted` di kanan. Saldo tidak pernah dipotong. Menekan baris membuka sheet Ubah.

Akun yang sudah terlanjur minus (data lama): di bawah saldonya ikon `error` 16 `expense-strong` + "Saldonya minus, perlu dibetulin" `text-xs text-ink`, `gap-1` (teks tetap `ink` supaya kontrasnya cukup saat ditekan). Hilang sendiri begitu saldo nol ke atas.

| Keadaan | Tampilan |
|---|---|
| Kosong, belum pernah punya | Blok 1 dan 2 diganti EmptyState `account_balance_wallet`: "Belum ada akun", "Tambah tempat uang kamu dulu, nanti saldonya dijumlahin di sini.", Button primary ikon `add` "Tambah akun" |
| Kosong, semua diarsipkan | Sama, judul "Nggak ada akun aktif", teks "Tambah akun baru, atau pulihkan yang ada di bawah." Diikuti blok 3 |
| Loading | `loading.tsx` sendiri: Skeleton 72, lalu Skeleton 144 (aturan 8.6). Header tetap |
| Error | `error.tsx` (5.1). "Coba lagi" juga membaca ulang total di header |
| Sukses | Sheet tutup, daftar dan total sudah berisi data baru. Tanpa toast. Perubahannya dibacakan lewat `role="status"` `sr-only`: "{nama} ditambahkan" / "diubah" / "diarsipkan" / "dipulihkan" |

### 10.5 Komponen baru (`components/ui/`)

**RupiahInput**: tampilan dan validasi sama dengan `Input` (2.2), ditambah awalan "Rp" `text-base text-muted` di tempat ikon kiri (16 dari tepi, `aria-hidden`), field `pl-12 tabular-nums`. `type="text" inputMode="numeric" autoComplete="off"`, placeholder `0`.

- Titik ribuan muncul selagi mengetik: ketik `1500000`, tampil `1.500.000`. Selain angka diabaikan, nol di depan dibuang (`007` jadi `7`).
- Kursor tetap di antara angka yang sama saat mengedit di tengah. Backspace tepat sesudah titik menghapus angka sebelum titik itu.
- **Tempel** saja: buang akhiran desimal (`[.,]` + 1 sampai 2 angka di ujung), lalu buang semua selain angka. `Rp 1.500.000,00` dan `1,500,000.00` jadi `1.500.000`. Aturan desimal jangan dijalankan saat mengetik, karena menghapus satu angka dari `1.500` menghasilkan `1.50`.
- Nilai yang disimpan integer; kosong = 0. Kelebihan angka tidak dipotong diam-diam, tapi jadi error.

**ChoiceGroup** (pilih satu): `fieldset` + `legend` bergaya label, `grid grid-cols-2 gap-2`. Tiap pilihan `label` berisi radio asli yang disembunyikan secara visual, tinggi 48, `rounded-full border px-4 gap-2 text-sm`, ikon 16 + teks, rata tengah.

| Keadaan | Tampilan |
|---|---|
| Default | `bg-bg border-control text-ink`, hover `border-primary` |
| Terpilih | `bg-lavender border-primary font-semibold`, ikon terisi |
| Ditekan | `scale(0.97)` 120ms |
| Fokus | outline global di `label` (`has-[:focus-visible]`); panah kiri/kanan/atas/bawah pindah pilihan |
| Menyimpan | pilihan tidak bisa diganti, tampilan tetap |

### 10.6 Sheet Tambah dan Ubah

| | Tambah | Ubah |
|---|---|---|
| Judul | Tambah akun | Ubah akun |
| 1. Jenis akun | ChoiceGroup, awalnya Bank / Debit | sesuai data |
| 2. Nama akun | Input, placeholder ikut jenis (10.2) | sesuai data |
| 3. Saldo awal | RupiahInput, hint "Isi uang yang ada sekarang. Kosong berarti Rp0, jadi belum bisa dipakai bayar." | sesuai data, hint "Saldo sekarang {saldo}. Ikut berubah kalau saldo awal diganti." Saldo minus: "Saldo sekarang -{x}. Naikin saldo awal, atau catat pemasukan yang kelewat." |
| Footer | primary `fullWidth` **Simpan akun** | primary `fullWidth` **Simpan perubahan**, lalu secondary `fullWidth` **Arsipkan akun** (`gap-2`) |

Perilaku form mengikuti 7.4 (tombol tidak pernah `disabled`, cek saat blur, fokus ke field salah pertama, isian aman saat gagal). Enter menyimpan. Fokus awal di Jenis akun, jadi keyboard HP tidak langsung muncul. Mengganti jenis tidak menghapus isian lain.

| Field | Cek | Pesan |
|---|---|---|
| Nama akun (di-trim, `autoComplete="off"`, `autoCapitalize="words"`) | kosong | Kasih nama akunnya dulu, ya. |
| | lebih dari 40 karakter (`[...v].length`) | Kepanjangan, maksimal 40 karakter. |
| Saldo awal | lebih dari 99.999.999.999 | Kegedean, maksimal Rp99.999.999.999. |

- Nama boleh sama dengan akun lain. Saldo awal tidak bisa minus. Batas yang sama dicek lagi di server.
- **Batas saldo awal** (Ubah) = saldo awal tersimpan - saldo sekarang (minus dihitung 0). Isian di bawah batas: sesudah field ditinggalkan muncul pesan error "Paling kecil {batas}, soalnya uangnya udah kepakai."; tombol simpan tetap mengirim. Ditolak database (11.1): `FormAlert` "Belum disimpan. Saldo {akun} bakal minus {x}. Naikin saldo awalnya."
- Menyimpan: tombol `loading`, field `readOnly`, sheet tidak bisa ditutup. Sheet baru tutup sesudah daftar dan total berisi data baru.
- Ubah tanpa ada yang berubah: **Simpan perubahan** langsung menutup sheet.
- Gagal: `FormAlert` paling atas di body, teks jaringan dan "lainnya" dari 7.4. Mencoba lagi sesudah jaringan putus **tidak boleh** membuat akun dobel (id dibuat sekali saat sheet dibuka, lalu dipakai lagi).
- Akun sudah diubah atau diarsipkan di perangkat lain sehingga tidak bisa disimpan: `FormAlert` "Akun ini udah nggak aktif. Tutup, lalu cek lagi daftarnya."
- **Buang isian**: ada isian yang belum disimpan (Tambah: nama atau saldo terisi; Ubah: ada yang beda dari data), lalu tombol tutup ditekan. Isi sheet berganti: judul "Buang isian ini?", teks "Yang barusan kamu isi belum disimpan.", destructive **Ya, buang**, secondary **Lanjut ngisi** (isian kembali utuh). Geser, latar, dan Escape tidak menutup (2.4).

**Arsipkan**: isi sheet yang sama berganti, fokus ke judul. Jangan membuka sheet kedua.

| Bagian | Isi |
|---|---|
| Judul | Arsipkan {nama}? |
| Body | Saldo {saldo akun} nggak dihitung lagi di total saldo. Transaksinya tetap ada. Akunnya pindah ke Diarsipkan dan bisa dipulihkan kapan aja. |
| Footer | destructive **Ya, arsipkan**, lalu secondary **Batal** |

- Batal, tombol tutup, Escape, geser, latar: balik ke form Ubah dengan isian terakhir. **Ya, arsipkan** tidak menyimpan perubahan form.
- Gagal: tetap di konfirmasi, `FormAlert` di atas body. Sukses: sheet tutup, fokus ke Card Tambah akun (atau judul EmptyState), karena baris pemicunya sudah tidak ada.

### 10.7 Diarsipkan

Card `p-0`, awalnya tertutup. Baris atas `button aria-expanded`, tinggi minimal 72, `p-4`: "Diarsipkan" `text-sm font-semibold`, "2 akun" `text-xs text-muted`, `expand_more` 24 di kanan (berputar 180 derajat saat terbuka, 120ms). Isi muncul seketika di bawahnya, dipisah garis `lavender`, yang terakhir diarsipkan di atas.

Baris akun arsip: elemen `li`, `p-4 gap-4`: ikon jenis (lingkaran warna jenis, 10.2), nama `truncate`, keterangan "{jenis}, {saldo}" `text-xs text-muted`, kanan Button tertiary **Pulihkan** (`aria-label="Pulihkan {nama}"`). Barisnya sendiri tidak bisa ditekan; akun arsip tidak bisa diubah sebelum dipulihkan.

- Pulihkan jalan langsung tanpa konfirmasi: tombol `loading`, lalu akun kembali ke grup jenisnya, total bertambah, fokus dan scroll ke baris akun itu. Kalau itu yang terakhir, blok Diarsipkan hilang.
- Gagal: `FormAlert` di bawah baris atas, teks sesuai sebabnya: jaringan dan "lainnya" dari 7.4; saldo kurang dari 11.6.

### 10.8 Sentuhan

| Elemen | Tekan | Geser | Fokus |
|---|---|---|---|
| Card Beranda, Card Tambah akun | 2.3 | scroll halaman | outline global |
| Baris akun | 10.2 | scroll halaman | outline ke dalam |
| Baris Diarsipkan | `bg-lavender`, hover `bg-bg` | scroll halaman | outline ke dalam |
| Tombol kembali | 10.1 | tidak ada | outline putih |
| Sheet | 2.4 | 2.4 | kembali ke baris atau tombol pemicu |

Tablet dan desktop: kolom 448 yang sama, sheet jadi dialog 480 di tengah (2.4). Tidak ada susunan khusus.

### 10.9 Daftar cek QC

375x812 kecuali disebut lain, pakai akun tes.

| # | Cek | Lulus kalau |
|---|---|---|
| 1 | Akun baru dan akun lama | Bisa langsung menambah akun, tanpa layar pilih space. Keadaan kosong di Beranda dan My Wallet sesuai 10.3 dan 10.4 |
| 2 | Tambah empat jenis | Masuk ke grup yang benar dengan urutan dan ikon 10.2; saldo akun baru sama dengan saldo awalnya |
| 3 | Total | Angka di Beranda, Lainnya, dan My Wallet sama dan cocok dengan hitungan manual sesudah tambah, ubah, arsip, pulihkan, tanpa muat ulang; tetap sama sesudah muat ulang |
| 4 | Ketik Rupiah | `1500000` tampil `1.500.000`; `007` jadi `7`; huruf, koma, dan minus tidak masuk; hapus dan sisip di tengah tidak melempar kursor; keyboard HP angka |
| 5 | Tempel Rupiah | `Rp 1.500.000,00` dan `1,500,000.00` jadi `1.500.000` |
| 6 | Batas saldo | Kosong tersimpan Rp0; 99.999.999.999 diterima; 100.000.000.000 ditolak dengan pesan 10.6 |
| 7 | Batas nama | Kosong dan spasi saja ditolak; 40 karakter diterima, 41 ditolak; nama panjang jadi "..." di daftar, saldo tetap utuh |
| 8 | Ubah | Isian awal sesuai data; perubahan langsung tampil; simpan tanpa perubahan menutup sheet |
| 9 | Arsip | Konfirmasi menyebut nama dan saldo; Batal kembali ke form; sesudah arsip, akun hilang dari grup dan total, muncul di Diarsipkan |
| 10 | Pulihkan | Kembali ke grupnya dengan saldo sama; blok Diarsipkan hilang kalau kosong; mengarsipkan semua akun memunculkan "Nggak ada akun aktif" |
| 11 | Tutup form terisi | Geser, latar, Escape tidak menutup; tombol tutup menanyakan "Buang isian ini?"; Lanjut ngisi mengembalikan semua isian |
| 12 | Offline | Tambah, ubah, arsip, pulihkan menampilkan pesan, isian tetap ada, coba lagi berhasil, tidak ada akun dobel; tekan Simpan berkali-kali hanya membuat satu |
| 13 | Gagal baca | Tidak pernah tampil Rp0 atau "Belum ada akun" saat data gagal dibaca |
| 14 | Data terpisah | Akun tes A tidak bisa melihat atau mengubah akun uang milik akun tes B, juga lewat API langsung |
| 15 | Navigasi | Lainnya aktif di `/lainnya/wallet`; tombol kembali, menu Lainnya, dan back browser benar; arah geser: masuk maju, keluar mundur |
| 16 | Keyboard | Semua bisa dipakai dengan Tab, panah, Enter, Escape; fokus selalu terlihat dan kembali sesuai 10.6 sampai 10.8 |
| 17 | Keyboard HP | Field aktif dan tombol simpan bisa dicapai di 375x667 saat keyboard terbuka |
| 18 | Lebar | 320, 375, 768, 1024, 1280 dengan nama 40 karakter dan saldo 99.999.999.999: tidak ada scroll samping atau angka terpotong; total 12 digit muat di lingkaran Beranda |
| 19 | Reduced motion | Sheet, panah Diarsipkan, dan pindah halaman berganti seketika |
| 20 | Regresi | Daftar cek bagian 9 tetap lulus, dan baris "Segera hadir" lain di Lainnya tetap tidak bisa ditekan |
| 21 | Warna jenis | Latar grup di My Wallet dan baris di Beranda: Bank #D9E4F2, E-wallet #E9E3F5, Tunai #FFFFFF, Custom #DCEBE8. Lingkaran di Diarsipkan sama. Hover dan tekan terlihat di keempatnya |
| 22 | Bukan warna saja | Dalam mode abu-abu, tiap jenis tetap dikenali dari ikon dan tulisannya; teks di atas keempat warna kontras 4.5 ke atas |

## 11. Transaksi, transfer, dan kategori

Acuan: `tami_transaksi_rancangan_ulang`, `tami_tambah_transaksi` (juga `_pemasukan` dan `_transfer`), `tami_dashboard_rancangan_ulang`. Tidak dipakai dari acuan: kolom cari, Scan, Laporan, nominal cepat, alokasi anggota, "Detail tambahan", header gelombang di dalam sheet, dan pratinjau "Nanti jadi".

Yang tidak ditulis di sini mengikuti bagian 10: perilaku form dan simpan (10.6), Diarsipkan (10.7), sentuhan (10.8).

### 11.1 Aturan angka

- Tiga jenis: **Pemasukan**, **Pengeluaran**, **Transfer**. Nominal selalu positif; jenisnya yang menentukan tambah atau kurang.
- **Arus kas** = pemasukan - pengeluaran. Transfer tidak pernah masuk pemasukan, pengeluaran, arus kas, atau jumlah harian.
- Transaksi yang diarsipkan tidak dihitung di mana pun.
- Transaksi milik akun arsip tetap tampil dan tetap masuk hitungan bulanan; saldo akunnya saja yang tidak masuk total.
- **Saldo kurang**: perubahan ditolak kalau membuat saldo sebuah akun **turun** dan hasilnya di bawah Rp0 (pas Rp0 boleh). Berlaku untuk catat, ubah, arsipkan, pulihkan, dan menurunkan saldo awal, di akun aktif maupun arsip. Yang menaikkan atau tidak mengubah saldo selalu boleh, juga kalau akunnya sudah minus. Yang dicek saldo sekarang, bukan per tanggal. **Database yang memutuskan**; peringatan di layar hanya memberi tahu dan tidak menghalangi kirim. Semua penolakan: isian utuh, tidak ada yang tersimpan, saldo di layar disegarkan. Akunnya sedang diarsipkan: kalimat terakhir diganti "Akunnya lagi diarsipkan, pulihkan dulu di My Wallet."
- Sesudah simpan, arsip, atau pulihkan, semua angka (Beranda, Transaksi, Lainnya, My Wallet) langsung cocok tanpa muat ulang.

| Tampilan nominal | Tanda | Warna |
|---|---|---|
| Pemasukan | `+Rp500.000` | `income-strong` |
| Pengeluaran | `-Rp125.000` | `expense-strong` |
| Transfer | `Rp1.500.000` | `ink` |

Arus kas dan jumlah harian: `+` kalau lebih dari nol, `-` kalau kurang, tanpa tanda kalau `Rp0`.

### 11.2 Halaman Transaksi (`/transaksi`)

Header 220: H1 "Transaksi", chip bulan yang dipilih, angka utama "Arus kas" bulan itu. Gagal dibaca: "Belum kebaca" (10.3).

Bulan yang dipilih ada di URL (`?bulan=2026-11`), ditulis dengan `replace` supaya tombol back tidak menelusuri bulan. Tanpa nilai atau nilainya ngawur: bulan berjalan.

Urutan isi, jarak antar blok 16:

1. **Card Catat transaksi** (`p-4`, `gap-4`): judul card, lalu tiga `button` sama lebar (`grid grid-cols-3 gap-2`): lingkaran 48 + label `text-xs font-medium`, `gap-2`, rata tengah. Pemasukan `arrow_downward` lavender, Pengeluaran `arrow_upward` lavender, Transfer `swap_horiz` blue. Membuka sheet 11.4 dengan jenis itu terpilih. Hover lingkaran `border border-primary`, ditekan `scale(0.97)`, fokus outline global (`rounded-tile`). Scan dan Laporan ditambahkan saat fiturnya ada.
2. **Card Pilih bulan** (`p-4`, `gap-4`):
   - Baris bulan, tinggi 44: tombol `chevron_left` di kiri ("Bulan sebelumnya"), nama bulan di tengah `text-sm font-semibold` (`aria-live="polite"`), tombol `chevron_right` di kanan ("Bulan berikutnya"). Tombol 44x44 `rounded-full`, hover dan ditekan `bg-lavender`, ditekan juga `scale(0.97)`.
   - `Select` (11.8) berlabel "Tampilkan": Semua transaksi, Pemasukan, Pengeluaran, Transfer. Disembunyikan kalau bulan itu tidak punya transaksi.
   - Batas: paling awal Januari 2000; paling akhir bulan berjalan atau bulan transaksi terbaru, mana yang lebih baru. Di ujungnya tombol `disabled` (`opacity-45`).
   - Pilihan "Tampilkan" bertahan saat ganti bulan, kembali ke Semua saat pindah halaman. Tidak mengubah angka di header.
3. **Satu grup per tanggal**, terbaru di atas: baris judul (`justify-between`, `text-sm font-semibold text-muted`): kiri H2 "Hari ini, 31 Des", "Kemarin, 30 Des", selain itu "Sel, 29 Des"; kanan jumlah hari itu dari baris yang tampil (`tabular-nums`), tidak ada kalau isinya cuma transfer. `gap-2`, lalu Card `p-0` berisi `ul` bergaris `lavender`. Di hari yang sama, yang terakhir dicatat di atas.
4. **Diarsipkan** (11.6), hanya kalau ada isinya di bulan itu.

**Baris transaksi** = satu `button` selebar Card, tinggi minimal 72, `p-4 gap-4`, tanpa chevron. MenuRow di kiri, nominal di kanan (`text-sm font-semibold tabular-nums shrink-0`, tidak pernah dipotong; judul dan keterangan yang `truncate`). Menekan baris membuka sheet Ubah.

| | Judul | Keterangan | Ikon |
|---|---|---|---|
| Ada catatan | catatan | "{kategori}, {akun}" | ikon kategori, lavender |
| Tanpa catatan | nama kategori | "{akun}" | ikon kategori, lavender |
| Tanpa kategori | catatan, atau "Tanpa kategori" | "{akun}" | `category`, lavender |
| Transfer | catatan, atau "Transfer" | "{akun asal} ke {akun tujuan}" | `swap_horiz`, blue |

| Keadaan | Tampilan (menggantikan blok 3) |
|---|---|
| Belum pernah mencatat | EmptyState `receipt_long`: "Belum ada transaksi", "Mulai dari satu pengeluaran hari ini, yang kecil juga boleh.", tanpa tombol karena Card Catat ada di atasnya |
| Bulan ini kosong | EmptyState `receipt_long`: "Bulan ini masih kosong", "Nggak ada transaksi di {November 2026}." |
| Saringan kosong | EmptyState `receipt_long`: "Nggak ada {pemasukan}", "Nggak ada {pemasukan} di {November 2026}.", Button secondary **Lihat semua** (mengembalikan saringan) |
| Loading, buka halaman | `loading.tsx` sendiri: Skeleton 144, 168, lalu 224 (aturan 8.6) |
| Loading, ganti bulan | Nama bulan dan chip langsung berganti; header menampilkan Skeleton di tempat angka; blok 3 dan 4 jadi satu Skeleton 224 (aturan 8.6). Ketuk cepat berkali-kali: hanya bulan terakhir yang tampil |
| Gagal, buka halaman | `error.tsx` (5.1) |
| Gagal, ganti bulan | Blok 3 jadi EmptyState varian error 5.1 dengan "Coba lagi"; Card di atasnya tetap bisa dipakai |

### 11.3 Membuka form

| Dari | Cara | Jenis awal |
|---|---|---|
| Beranda | Tombol **Catat** di lingkaran saldo, sheet terbuka di Beranda | Pengeluaran |
| Navbar | Tekan Transaksi, lalu salah satu dari tiga tombol di Card Catat | sesuai tombol |

Navbar tidak diubah: tetap lima menu, tanpa tombol melayang.

Tombol Catat: Button secondary (2.1), ikon kiri `add`, teks "Catat", `aria-label="Catat transaksi"`, 8 di bawah angka. Label, angka, dan tombol rata tengah di lingkaran.

### 11.4 Sheet Catat dan Ubah

Satu `BottomSheet` yang sama di Beranda dan Transaksi.

| Urut | Field | Komponen | Isi awal (Catat) |
|---|---|---|---|
| 1 | Jenis | ChoiceGroup tiga kolom (11.8) | 11.3 |
| 2 | Nominal | RupiahInput | kosong |
| 3 | Akun; saat Transfer jadi **Dari akun** lalu **Ke akun** | Select | Akun / Dari akun: akun yang terakhir dipakai mencatat kalau masih aktif, selain itu akun aktif pertama. Ke akun: akun satunya kalau pas ada dua, selain itu "Pilih akun" |
| 4 | Kategori (tidak ada saat Transfer) | Select | "Tanpa kategori" |
| 5 | Tanggal | Input `type="date"` | hari ini |
| 6 | Catatan (opsional) | Input, `autoComplete="off"`, `autoCapitalize="sentences"` | kosong |

- Judul: "Catat transaksi" / "Ubah transaksi". Footer Catat: primary `fullWidth` **Simpan transaksi**. Ubah: primary **Simpan perubahan**, lalu secondary **Arsipkan transaksi** (`gap-2`).
- Isi pilihan akun: "{nama} ({saldo})", dikelompokkan per jenis dengan `optgroup` (label dan urutan 10.2), hanya yang aktif. Akun terpilih ditandai lingkaran warna jenisnya (11.8). Isi pilihan kategori: "Tanpa kategori", lalu kategori aktif jenis itu, urutan 11.5.
- Transaksi lama yang akun atau kategorinya sudah diarsipkan: pilihan itu tetap ada dengan akhiran "(diarsipkan)" dan boleh dipertahankan. Yang arsip lainnya tidak muncul.
- Ganti jenis: nominal, tanggal, dan catatan tetap; Akun dan Dari akun berbagi isi; kategori diingat per jenis. Jenis juga boleh diganti saat Ubah.
- "Hari ini" memakai tanggal perangkat, bukan Asia/Jakarta, supaya benar di WITA dan WIT lewat tengah malam. Server memberi kelonggaran satu hari.

| Field | Cek | Pesan |
|---|---|---|
| Nominal | kosong atau 0 | Isi nominalnya dulu, ya. |
| | lebih dari 99.999.999.999 | Kegedean, maksimal Rp99.999.999.999. |
| Ke akun | belum dipilih | Pilih akun tujuannya dulu, ya. |
| | sama dengan Dari akun | Pilih akun yang beda dari asalnya. |
| Tanggal | kosong atau tidak lengkap | Pilih tanggalnya dulu, ya. |
| | sesudah hari ini | Belum bisa buat tanggal nanti. Paling akhir hari ini. |
| | sebelum 1 Januari 2000 | Kelamaan. Paling awal 1 Januari 2000. |
| Catatan (di-trim) | lebih dari 80 karakter (`[...v].length`) | Kepanjangan, maksimal 80 karakter. |

Kalau Dari akun diganti, Ke akun yang sudah terisi dicek ulang.

**Peringatan saldo kurang** (11.1): pesan error di bawah Nominal, hanya Pengeluaran dan Transfer, untuk Akun / Dari akun: "Saldo {akun} kurang {x}. Kecilin nominalnya, ganti akun, atau catat pemasukan dulu." Dihitung dari saldo sekarang - pengaruh lama transaksi ini + pengaruh baru. Muncul pertama kali saat Nominal ditinggalkan, atau akun/jenis diganti sesudah nominal terisi; sesudah itu ikut isian. Pesan cek di tabel didahulukan. Ditolak database: `FormAlert` "Belum disimpan. Saldo {akun} bakal minus {x}. Cek nominal dan akunnya, atau catat pemasukan dulu."

| Keadaan | Tampilan |
|---|---|
| Belum ada akun aktif | Body hanya EmptyState `account_balance_wallet`: "Belum ada akun aktif", "Transaksi perlu tempat uangnya. Tambah atau pulihkan satu akun dulu.", primary **Buka My Wallet** (`Link` ke `/lainnya/wallet`). Tanpa footer |
| Transfer, akun aktif cuma satu | Jenis tetap di atas, di bawahnya EmptyState `swap_horiz`: "Butuh dua akun", "Transfer itu mindahin uang antar akun kamu. Tambah satu akun lagi, ya.", tombol yang sama. Tanpa footer. Tidak berlaku saat mengubah transfer lama |
| Menyimpan | 10.6: tombol `loading`, isian tidak bisa diubah, sheet tidak bisa ditutup |
| Gagal | `FormAlert` 10.6, isian utuh, coba lagi tidak membuat transaksi dobel |
| Transaksi sudah diarsipkan di tempat lain | `FormAlert` "Transaksi ini udah diarsipkan. Tutup, lalu cek lagi daftarnya." |
| Akun atau kategori baru saja diarsipkan di tempat lain | `FormAlert` "Akun atau kategorinya udah nggak aktif. Tutup, lalu coba lagi." |
| Sukses di Transaksi | Sheet tutup. Pindah ke bulan transaksi itu kalau beda, saringan kembali ke Semua kalau menyembunyikannya, lalu fokus dan scroll ke barisnya |
| Sukses di Beranda | Sheet tutup, tetap di Beranda, fokus kembali ke pemicu |

Tanpa toast; hasilnya dibacakan lewat `role="status"` `sr-only`: "Transaksi disimpan" / "diubah" / "diarsipkan" / "dipulihkan". **Buang isian** (10.6) berlaku kalau ada isian selain Jenis yang beda dari isi awal.

### 11.5 Kategori (`/lainnya/kategori`)

Pintu masuk: baris Kategori di Lainnya, tepat di bawah My Wallet (5.3). Header dan tombol kembali sama dengan My Wallet (10.1); H1 dan `<title>` "Kategori", angka utama "Kategori aktif" (bilangan biasa, tanpa Rp). Lainnya tetap aktif di navigasi.

Isi: Card **Tambah kategori** (MenuRow `add`, "Buat uang masuk atau keluar"), grup **Pengeluaran**, grup **Pemasukan**, lalu **Diarsipkan**. Grup dan baris sama dengan 10.4, tanpa saldo: ikon 40 lavender, nama `truncate`, `chevron_right`.

Kategori bawaan, dibuat untuk tiap space baru dan space yang sudah ada, urut:

| Pengeluaran | Ikon | Pemasukan | Ikon |
|---|---|---|---|
| Makan & minum | `restaurant` | Gaji | `payments` |
| Belanja | `shopping_bag` | Usaha | `storefront` |
| Transportasi | `directions_car` | Freelance | `computer` |
| Tagihan & pulsa | `receipt_long` | Uang saku | `savings` |
| Rumah | `cottage` | Bonus & hadiah | `redeem` |
| Kesehatan | `medical_services` | Lainnya | `category` |
| Hiburan | `movie` | | |
| Pendidikan | `school` | | |
| Keluarga | `family_restroom` | | |
| Sedekah & hadiah | `redeem` | | |
| Biaya admin | `percent` | | |
| Lainnya | `category` | | |

Buatan user selalu berikon `category` dan diletakkan sesudah yang bawaan, yang lama di atas. Yang bawaan boleh diubah namanya dan diarsipkan juga.

| Sheet | Tambah kategori | Ubah kategori |
|---|---|---|
| 1. Jenis | ChoiceGroup dua kolom: Pengeluaran (awal), Pemasukan | tidak ada; keterangan `text-sm text-muted` "Kategori pengeluaran" |
| 2. Nama kategori | Input, placeholder "Contoh: Jajan" / "Contoh: Komisi" ikut jenis | sesuai data, hint "Transaksi lama ikut pakai nama baru." |
| Footer | primary **Simpan kategori** | primary **Simpan perubahan**, secondary **Arsipkan kategori** |

- Nama di-trim. Kosong: "Kasih nama kategorinya dulu, ya." Lebih dari 40 karakter: "Kepanjangan, maksimal 40 karakter." Nama boleh sama.
- Arsipkan, isi sheet berganti: judul "Arsipkan {nama}?", body "Nggak muncul lagi waktu nyatat. Transaksi lama tetap pakai kategori ini, dan bisa dipulihkan kapan aja.", destructive **Ya, arsipkan**, secondary **Batal**.
- Sudah diarsipkan di tempat lain: `FormAlert` "Kategori ini udah nggak aktif. Tutup, lalu cek lagi daftarnya."
- Diarsipkan: sama dengan 10.7, "3 kategori", keterangan baris = jenisnya.

| Keadaan | Tampilan |
|---|---|
| Satu jenis kosong | Grup itu tidak tampil |
| Semua diarsipkan | Card Tambah dan grup diganti EmptyState `category`: "Nggak ada kategori aktif", "Tambah yang baru, atau pulihkan yang ada di bawah.", primary **Tambah kategori** |
| Loading | Skeleton 72, lalu Skeleton 224 |
| Gagal, sukses | sama dengan 10.4 |

### 11.6 Arsipkan dan batalkan transaksi

Arsipkan memakai konfirmasi di sheet yang sama, dengan perilaku 10.6:

| Bagian | Isi |
|---|---|
| Judul | Arsipkan transaksi ini? |
| Body | "{judul baris}, {nominal dengan tanda}, {31 Des 2026}." lalu "Saldo akun dihitung ulang tanpa transaksi ini. Kalau berubah pikiran, pulihkan dari Diarsipkan di halaman Transaksi, bulan {November 2026}." |
| Footer | destructive **Ya, arsipkan**, secondary **Batal** |

- Sukses: sheet tutup, baris hilang, angka dihitung ulang. Fokus ke baris berikutnya, kalau tidak ada ke baris sebelumnya, kalau tidak ada juga ke tombol Pengeluaran di Card Catat (di Beranda: tombol Catat).
- **Membatalkan**: blok Diarsipkan (10.7) di bawah daftar, berisi arsip bulan yang dipilih, "2 transaksi", tidak ikut saringan. Baris: judul dan ikon 11.2 (lingkaran line), keterangan "{nominal dengan tanda}, {31 Des}", tombol **Pulihkan** (`aria-label="Pulihkan {judul}, {nominal}"`). Tidak ada batas waktu dan tidak ada hapus permanen.
- Pulihkan: saldo kembali seperti semula, fokus dan scroll ke barisnya (saringan kembali ke Semua kalau menyembunyikannya). Berhasil juga kalau akun atau kategorinya sudah diarsipkan, asal saldonya cukup.
- Ditolak karena saldo (11.1), arsip: `FormAlert` di konfirmasi "Belum bisa diarsipkan. Uangnya udah kepakai, saldo {akun} bakal minus {x}. Betulin pengeluarannya, atau catat pemasukan penggantinya dulu." Pulihkan: `FormAlert` di Card Diarsipkan "Belum bisa dipulihkan. Saldo {akun} bakal minus {x}. Catat pemasukan dulu, lalu coba lagi."

### 11.7 Beranda

- Lingkaran saldo: "Total saldo", angka, tombol **Catat**. Cincin pengeluaran belum digambar.
- Card Pemasukan dan Pengeluaran: jumlah bulan berjalan, tanpa tanda, warna `ink`. Tetap membuka `/transaksi`.
- **Transaksi terbaru**: lima transaksi terakhir menurut tanggal lalu waktu dicatat, dari bulan mana pun. Card `p-0`, baris 11.2 dengan keterangan "{akun}, {30 Des}" (transfer: "{asal} ke {tujuan}, {30 Des}"). Menekan baris membuka sheet Ubah di Beranda. Baris terakhir `Link` ke `/transaksi`: "Lihat semua", bentuknya sama dengan "Kelola akun" (10.3), garis pemisah `lavender`.
- Kosong: Card `p-4`, MenuRow `receipt_long`: "Belum ada transaksi", "Tekan Catat di atas buat mulai."
- Loading dan gagal: 5.1. Gagal dibaca tidak pernah tampil sebagai Rp0 atau "Belum ada transaksi".

### 11.8 Komponen

**Select** (baru, `components/ui/`): `<select>` asli, jadi pemilihnya bawaan HP. Label, field, pesan, dan semua keadaan sama dengan Input (2.2); `appearance-none pl-4 pr-12 truncate`, ikon `expand_more` 24 `text-muted` 16 dari tepi kanan, `pointer-events-none`. Saat menyimpan: perubahan diabaikan dan tampilan tetap (`readOnly` tidak berlaku untuk select). Khusus pilihan akun: lingkaran 32 berwarna jenis (10.2) dengan ikon jenis 16 `ink` di kiri, 8 dari tepi, `aria-hidden`, `pointer-events-none`, field `pl-12`. Selama "Pilih akun": tanpa lingkaran, `pl-4`. Daftar pilihannya sendiri milik HP, jadi tidak diwarnai.

**ChoiceGroup tiga kolom** (tambahan pada 10.5): `grid-cols-3 gap-2`, tinggi 56, `px-1`, ikon 16 di atas label `text-xs`. Warna dan keadaan tetap. Ikon: Pemasukan `arrow_downward`, Pengeluaran `arrow_upward`, Transfer `swap_horiz`.

**Input tanggal**: Input biasa, ditambah `appearance-none min-w-0` supaya di iOS tidak keluar dari kolom dan tetap setinggi 48.

| Elemen | Tekan | Geser | Fokus |
|---|---|---|---|
| Tombol di Card Catat, tombol bulan | 11.2 | scroll halaman, tidak mengganti bulan | outline global |
| Baris transaksi, baris kategori | `bg-lavender`, hover `bg-bg` | scroll halaman, tanpa usap untuk hapus | outline ke dalam |
| Tombol Catat | 2.1 | scroll halaman | outline putih |
| Select, tanggal | membuka pemilih bawaan | tidak ada | 2.2 |

Tablet dan desktop: kolom 448 yang sama, sheet jadi dialog 480 (2.4).

### 11.9 Daftar cek QC

375x812 kecuali disebut lain, pakai akun tes dengan minimal dua akun uang.

| # | Cek | Lulus kalau |
|---|---|---|
| 1 | Buka form | Catat di Beranda membuka Pengeluaran; tiga tombol di Transaksi membuka jenisnya masing-masing; navbar tetap lima menu |
| 2 | Pemasukan dan pengeluaran | Tersimpan dengan tanda, warna, ikon, dan tanggal yang benar; saldo akun naik atau turun tepat sebesar nominal |
| 3 | Transfer | Akun asal turun, tujuan naik, total saldo tetap; pemasukan, pengeluaran, arus kas, dan jumlah harian tidak berubah |
| 4 | Hitungan | Saldo awal 1.000.000, masuk 500.000, keluar 125.000, transfer keluar 200.000 = 1.175.000; akun tujuan bertambah 200.000. Sama di Beranda, Lainnya, My Wallet, sebelum dan sesudah muat ulang |
| 5 | Saldo kurang | Pengeluaran atau transfer melebihi saldo ditolak (juga lewat API langsung), isian utuh, saldo tetap; pas Rp0 boleh |
| 6 | Batas isian | Semua pesan di tabel 11.4 muncul pada nilai batasnya: 0; 99.999.999.999 dan 100.000.000.000; akun sama; besok; 31 Des 1999; catatan 80 dan 81 karakter |
| 7 | Isian minimum | Cukup nominal: tersimpan hari ini, akun awal, "Tanpa kategori" |
| 8 | Ganti jenis | Nominal, tanggal, catatan tetap; pilihan kategori ikut jenis; kembali ke jenis awal mengembalikan kategorinya |
| 9 | Ubah | Isian sesuai data; mengganti nominal, akun, jenis, atau tanggal membetulkan saldo semua akun terkait; simpan tanpa perubahan menutup sheet |
| 10 | Arsip | Konfirmasi menyebut transaksinya; Batal kembali ke form; sesudahnya hilang dari daftar, Beranda, dan semua angka |
| 11 | Batalkan arsip | Ada di Diarsipkan bulannya, juga sesudah muat ulang; Pulihkan mengembalikan saldo persis; tetap bisa kalau akunnya sudah diarsipkan; ditolak dengan pesan saldo kalau uangnya tidak cukup |
| 12 | Daftar | Urut tanggal terbaru; "Hari ini" dan "Kemarin" benar; jumlah harian cocok; isi baris sesuai 11.2 |
| 13 | Ganti bulan | Daftar, chip, dan arus kas ikut; tombol mati di ujung; ketuk cepat berakhir di bulan yang benar; muat ulang tetap di bulan itu; back keluar dari halaman, bukan mundur bulan |
| 14 | Tanggal bulan lain | Mencatat tanggal bulan lalu dari Transaksi memindahkan ke bulan itu dan menyorot barisnya; Pemasukan dan Pengeluaran di Beranda tidak berubah |
| 15 | Saringan | Tiap pilihan hanya menampilkan jenisnya; angka header tetap; keadaan kosong punya "Lihat semua" yang bekerja |
| 16 | Kategori bawaan | Akun lama dan akun baru punya 12 pengeluaran dan 6 pemasukan sesuai 11.5, tidak dobel |
| 17 | Kelola kategori | Tambah muncul di form; ubah nama ikut di transaksi lama; arsip hilang dari form tapi tetap di transaksi lama; pulihkan mengembalikan; batas 40 dan 41 karakter |
| 18 | Akun kurang | Tanpa akun aktif dan transfer dengan satu akun menampilkan keadaan 11.4, tombolnya membuka My Wallet |
| 19 | Akun arsip | Transaksinya tetap tampil dan bisa diubah tanpa mengganti akun; akun arsip lain tidak bisa dipilih |
| 20 | Offline | Simpan, arsip, pulihkan menampilkan pesan dan isian utuh; coba lagi berhasil tanpa dobel; tekan Simpan berkali-kali hanya membuat satu |
| 21 | Tutup form terisi | Sama dengan cek 11 di 10.9 |
| 22 | Gagal baca | Tidak pernah tampil Rp0 atau "Belum ada" saat data gagal dibaca |
| 23 | Data terpisah | Akun tes A tidak bisa membaca atau mengubah transaksi dan kategori B, atau memakai akun uang dan kategori B di transaksinya, juga lewat API langsung |
| 24 | Zona waktu | Perangkat di WITA pukul 00.30: tanggal awal benar dan bisa disimpan |
| 25 | Keyboard dan fokus | Semua bisa dengan Tab, panah, Enter, Escape. Escape saat pemilih Select atau tanggal terbuka hanya menutup pemilihnya. Fokus kembali sesuai 11.4 dan 11.6 |
| 26 | Keyboard HP | Tiap field dan tombol simpan bisa dicapai di 375x667 saat keyboard terbuka |
| 27 | Lebar | 320, 375, 768, 1024, 1280 dengan catatan 80 karakter, nama 40 karakter, nominal 99.999.999.999: tidak ada scroll samping, nominal utuh, label jenis tidak terpotong, tombol Catat tetap di dalam lingkaran |
| 28 | Reduced motion | Sheet dan pindah halaman berganti seketika |
| 29 | Regresi | Bagian 9 dan 10.9 tetap lulus |
| 30 | Warna akun di form | Lingkaran di field Akun, Dari akun, dan Ke akun langsung ikut warna dan ikon jenis saat pilihan diganti; pilihan terkelompok per jenis |

## 12. Profil dan menu Lainnya

Acuan: `tami_profil`, `tami_lainnya`. Tidak dipakai dari acuan: ganti email, Tema, lonceng, pemilih space, chip "Akun Aktif", dan tombol Keluar merah (pakai baris 7.9).

Tidak ada komponen baru. Perilaku form mengikuti 7.4, ikon field 7.3.

### 12.1 Menu Lainnya

Isi dan urutan di 5.3. Yang berubah: Card akun membuka Profil, Settings hilang, grup kedua bernama "Space", Keluar pindah ke Profil. Yang belum jadi (Analytics, Import, My Spaces, Members) tetap berbadge "Segera hadir" dan tidak bisa ditekan.

### 12.2 Halaman Profil (`/lainnya/profil`)

H1 dan `<title>` "Profil". Header 220 dengan tombol kembali (10.1); Lainnya tetap aktif di navigasi.

Baris 3 header, rata kiri, `gap-4`, tengah vertikal: Avatar 56 (2.8), lalu nama `font-display text-lg font-semibold` dan email `text-sm`, keduanya putih dan `truncate` di wadah `min-w-0`. Tanpa nama: hanya email.

Isi, jarak antar blok 16:

1. **Card Info akun** (12.3)
2. **Card Password** (12.4)
3. **Keluar** (7.9)

Kedua Card: `p-4 gap-4`, diawali lingkaran ikon 40 (`ink`) + H2 `font-display text-lg font-semibold`, `gap-2`. Info akun: `person`, blue. Password: `lock`, lavender. Keduanya `<form>` terpisah: mengirim yang satu tidak mengubah isian yang lain. Tombol `fullWidth`.

### 12.3 Ubah nama

| Urut | Isi |
|---|---|
| 1 | Input "Nama lengkap", isi awal nama sekarang (kosong kalau belum ada). Atribut, cek, dan pesan sama dengan Daftar (7.4) |
| 2 | Email, teks biasa, bukan Input: label "Email" `text-sm font-semibold`, alamat lengkap `text-base wrap-anywhere`, lalu "Dipakai buat masuk. Belum bisa diganti." `text-xs text-muted` |
| 3 | Button primary **Simpan nama** |

- Nama disimpan sesudah di-trim, di `user_metadata.full_name` (tempat yang sama dengan Daftar).
- Tidak ada yang berubah: tidak ada request, tampil "Namanya masih sama."
- Sukses: "Nama sudah disimpan.", field berisi nama yang sudah di-trim, dan semua tempat di 12.5 sudah memakai nama baru.
- **Token perlu diperbarui.** Header membaca nama dari token sesi (`getClaims`), dan token lama masih berisi nama lama. Sesudah `updateUser` berhasil: `refreshSession`, lalu `router.refresh()`. Kalau hanya langkah pembaruan ini yang gagal, nama **sudah** tersimpan, jadi jangan bilang gagal: "Nama sudah disimpan. Di layar lain mungkin baru ikut sebentar lagi."

### 12.4 Ganti password

| Urut | Isi |
|---|---|
| 1 | "Password sekarang", `autoComplete="current-password"` |
| 2 | Tautan "Lupa password?" rata kanan, tepat di bawahnya, ke `/lupa-password` |
| 3 | "Password baru", aturan Password Daftar (7.4) |
| 4 | "Konfirmasi password" (7.4) |
| 5 | Button secondary **Ganti password** |

Sertakan input `autoComplete="username"` tersembunyi berisi email (`readOnly`, `tabIndex={-1}`, `aria-hidden`) supaya pengelola password memperbarui akun yang benar.

| Kejadian | Tampilan |
|---|---|
| Password sekarang kosong | di bawah field: "Isi password kamu dulu, ya." |
| Password sekarang salah | di bawah field: "Belum cocok. Cek lagi, atau pakai Lupa password." Password **tidak** diganti |
| Baru sama dengan lama, atau gampang ditebak | di bawah Password baru, teks 7.8 dan 7.6 |
| Sukses | "Password sudah diganti." Ketiga field kosong dan kembali tersembunyi, tetap login di perangkat ini |

Password sekarang **wajib benar-benar diperiksa server** sebelum diganti. Jangan hanya mengandalkan `current_password` di `updateUser`: menurut tipe di `auth-js`, itu untuk proyek yang setelannya mewajibkannya. Cara yang tidak bergantung setelan: `signInWithPassword` dengan email sesi, lalu `updateUser`.

### 12.5 Pemakaian nama

| Tempat | Isi | Tanpa nama |
|---|---|---|
| Sapaan Beranda (5.2) | "Hai, {kata pertama}!" | "Hai!" |
| Avatar di header, Card akun, Profil | inisial (2.8) | huruf pertama email |
| Card akun di Lainnya, header Profil | nama lengkap, `truncate` | hanya email |

Sumbernya satu: `sessionUser`. Sesudah disimpan, semua ikut berubah tanpa muat ulang. Perangkat lain ikut saat token sesinya diperbarui.

### 12.6 Keadaan

| Keadaan | Tampilan |
|---|---|
| Loading halaman | `loading.tsx` sendiri: Skeleton 320, lalu 480 (8.6). Header tetap |
| Gagal dibuka | `error.tsx` (5.1). Tanpa sesi: ke `/masuk` (7.1) |
| Kosong | Tanpa nama: field kosong, tidak ditandai error sebelum disentuh |
| Menyimpan | Tombol form itu `loading`, fieldnya `readOnly`, kirim kedua diabaikan |
| Sukses | Pesan di bawah tombol, `role="status"`: ikon `check_circle` 16 `income`, teks `text-sm text-ink`, `gap-2`. Hilang saat form itu diketik atau dikirim lagi, atau halaman ditinggalkan. Fokus tetap di tombol. Pesan "Namanya masih sama." tanpa ikon |
| Gagal | `FormAlert` di bawah judul Card yang bersangkutan, teks 7.4 (jaringan, kebanyakan nyoba, lainnya). Semua isian tetap ada, tombol normal lagi |
| Sesi habis saat menyimpan | `FormAlert` "Sesi kamu udah habis. Masuk lagi dulu, ya." dan tautan **Masuk lagi** (gaya "Masuk aja" di 7.6). Tautan ini menghapus sesi di perangkat dulu, baru ke `/masuk`; kalau tidak, `/masuk` bisa melempar balik ke Beranda. Jangan pakai teks "Link-nya udah nggak berlaku" |

Meninggalkan halaman saat ada isian: isian hilang tanpa bertanya.

### 12.7 Sentuhan

| Elemen | Tekan | Geser | Fokus |
|---|---|---|---|
| Card akun di Lainnya | 2.3, lalu geser maju ke Profil | scroll halaman | outline global |
| Tombol kembali | 10.1 | tidak ada | outline putih |
| Field, tombol lihat password | 2.2, 7.3 | scroll halaman | 2.2, 7.3 |
| Tombol, "Lupa password?" | 2.1 | tidak ada | outline global |
| Identitas di header, email | tidak bereaksi (teks email bisa diseleksi) | scroll halaman | tidak bisa difokus |
| Baris dan sheet Keluar | 7.9 | 7.10 | 7.10 |

Tablet dan desktop: kolom 448 yang sama, tanpa susunan khusus.

### 12.8 Daftar cek QC

375x812 kecuali disebut lain, pakai akun tes.

| # | Cek | Lulus kalau |
|---|---|---|
| 1 | Menu Lainnya | Isi dan urutan sesuai 5.3; Card akun, My Wallet, dan Kategori bisa dibuka; empat baris "Segera hadir" tidak bisa difokus atau ditekan; tidak ada Settings dan Keluar |
| 2 | Navigasi | Lainnya aktif di `/lainnya/profil`; tombol kembali, menu Lainnya, dan back browser benar; masuk geser maju, keluar mundur |
| 3 | Ubah nama | Sapaan, semua avatar, Card akun, dan header Profil berubah tanpa muat ulang; tetap sama sesudah muat ulang serta keluar lalu masuk lagi |
| 4 | Batas nama | Kosong dan spasi saja ditolak; 80 karakter diterima, 81 ditolak; spasi di ujung dibuang; nama sama tidak mengirim request |
| 5 | Tanpa nama | Akun tanpa nama: "Hai!", inisial dari email, tidak ada baris kosong; bisa mengisi nama |
| 6 | Ganti password | Password lama ditolak dan yang baru diterima saat masuk; tetap login sesudah mengganti; field kosong lagi |
| 7 | Password sekarang salah | Pesan di field yang benar, dan password lama masih bisa dipakai masuk |
| 8 | Batas password | Pesan 7.4 pada 7 dan 8 karakter, 72 dan 73 byte, konfirmasi beda, dan sama dengan yang lama |
| 9 | Gagal | Offline: `FormAlert` di Card yang benar, isian utuh, coba lagi berhasil; tekan berkali-kali hanya mengirim satu. Sesi dicabut: "Masuk lagi" sampai di `/masuk` |
| 10 | Dua form | Menyimpan nama tidak menghapus isian password, dan sebaliknya; Enter mengirim form tempat kursor berada |
| 11 | Keluar | Semua keadaan 7.9 jalan dari Profil |
| 12 | Lebar | 320, 375, 768, 1024, 1280 dengan nama 80 karakter dan email panjang: tidak ada scroll samping; email di Card Info akun tampil lengkap; teks kecil di header tidak menyentuh lingkaran hiasan |
| 13 | Keyboard | Urutan Tab sesuai urutan visual, fokus selalu terlihat; di 375x667 dengan keyboard HP terbuka, field dan tombol bisa dicapai |
| 14 | Card ringkas Beranda | Nominal pendek: dua per baris. 99.999.999.999 di 320 dan 375: utuh, card melebar bila tidak muat, tanpa scroll samping |
| 15 | Rahasia | Password tidak muncul di URL, log, atau pesan; tidak ada teks error mentah dari server |
| 16 | Regresi | Bagian 9, 10.9, dan 11.9 tetap lulus; reduced motion berganti seketika |

## 13. Desktop (1024 ke atas)

Acuan: `stitch_tami_desktop_finance_dashboard/` di folder TAMI 2. Yang ditulis di sini menang atas bagian lain. HP (di bawah 768) dan rail (768 sampai 1023) tetap susunan lama, kecuali warna rail.

- **Rail dan sidebar:** latar `ink`, teks `white/80`, aktif `bg-lavender text-ink`, hover `bg-white/10`, outline fokus putih. Logo memakai kotak `bg-white/15 border border-white/30`.
- **Isi sidebar (lg):** grup "Utama" (Beranda, Transaksi, Jadwal, Goals), grup "Kelola" (My Wallet, Kategori), dan kartu profil di bawah (`bg-white/10 rounded-card`) yang membuka Profil. Lainnya tidak tampil di sidebar, tapi tetap ada di rail. Hanya halaman yang sudah jalan yang masuk sidebar.
- **Header:** tanpa gradasi penuh, lingkaran, logo, avatar, dan tombol kembali. Judul `text-2xl` di latar `bg`; chip bulan `bg-surface border-line/40`. Angka utama jadi card "hero" (gradasi header, `rounded-card p-6`, rata kiri, teks putih). Lingkaran saldo Beranda tanpa cincin.
- **Lebar:** Beranda, Transaksi, dan Profil `max-w-5xl px-8`; halaman lain tetap `max-w-112`.
- **Beranda:** empat card ringkas sebaris; di bawahnya My Wallet (5/12) dan Transaksi terbaru (7/12).
- **Transaksi:** card Catat dan card bulan berdampingan, daftar selebar penuh.
- **Profil:** dua kolom: nama dan password di kiri, Keluar di kanan.
- **Sheet:** jadi panel kanan lebar 480, jarak 16 dari tepi, masuk dari kanan. Konfirmasi pendek (`center`, misalnya Keluar) tetap di tengah.
- **Pilihan aktif tiga kolom** (jenis transaksi), semua ukuran: `bg-ink border-ink text-white`.

Belum ada: layout desktop My Wallet dan Kategori (ditahan bersama space), kalender dan linimasa Beranda, tabel transaksi, cari dan saringan tambahan.

## 14. Transaksi mengikuti desktop (semua ukuran)

Menang atas 11.2 dan 11.4 kalau bertentangan.

- **Detail dulu:** menekan baris membuka "Detail transaksi" (jenis, nominal `text-2xl`, tanggal, kategori atau akun asal dan tujuan, akun, catatan). Footer: primary **Ubah transaksi**, secondary **Arsipkan transaksi**. Batal arsip kembali ke tampilan asalnya.
- **Nominal cepat:** empat tombol pil 44 `bg-lavender text-xs` di bawah Nominal, menambah nominal. Pemasukan 50rb, 100rb, 500rb, 1jt; Pengeluaran 10rb, 25rb, 50rb, 100rb; Transfer 50rb, 100rb, 250rb, 500rb.
- **Pratinjau saldo:** di bawah Catatan kalau nominal terisi, kotak `bg-blue rounded-card p-4`: "Saldo {akun} nanti" dan "Sekarang {saldo}", transfer menampilkan dua akun. Di bawah Rp0 teksnya `expense-strong`.
- **Cari dan saring:** Card sendiri di bawah Card bulan (hanya kalau bulan itu ada transaksinya): Cari, Tampilkan, Kategori, Akun; di 1024 ke atas sebaris. Hanya mencari di bulan yang dipilih; pilihan Kategori dan Akun cuma yang dipakai bulan itu. Sedang menyaring: "{n} dari {m} transaksi". Tidak ada yang cocok: "Nggak ada yang cocok", tombol **Lihat semua**. Sesudah menyimpan atau memulihkan, saringan dilepas.

## 15. Sidebar lipat, ganti email, Goals

- **Sidebar (1024 ke atas), mengganti lebar di 13:** lebar 80, hanya ikon dan logo; melebar ke 256 di atas isi (`shadow-float`) saat kursor di atasnya atau ada fokus keyboard. Teks muncul lewat opacity, ikon tidak bergeser. Isi halaman selalu `pl-20`.
- **Ganti email (Profil):** card "Email" di bawah Info akun: "Email baru", "Password kamu", Button secondary **Ganti email**. Password diperiksa server dulu. Email berganti sesudah link di email diklik.
- **Goals (`/goals`)**, menggantikan stub di 5.2. Angka header "Dialokasikan ke goals".
  - Card ringkasan: Total saldo, Tabungan Bebas (= total saldo akun aktif - terkumpul semua goal aktif; minus = `expense-strong` + ajakan membetulkan), bar, dan catatan "bagian dari saldo".
  - Tombol **Buat goal**; kartu per goal: tabung isi, nama, status (Tercapai, Lewat target, Sesuai rencana, Perlu dikejar), terkumpul, target, tanggal. Di 1024 ke atas dua kolom.
  - Buat dan ubah: Nama, Target nominal, Tanggal mulai, Tanggal target (semua wajib), Alokasi awal (opsional, hanya saat buat).
  - Detail (sheet): progres, Tambah kontribusi, fakta, riwayat dengan **Batalkan** (tekan dua kali: "Yakin?"), lalu Ubah goal dan Arsipkan goal.
  - Kontribusi tidak boleh melebihi Tabungan Bebas (dijaga database). Pengeluaran boleh membuatnya minus.
  - Beranda: card Goals berisi total dialokasikan; kalau ada goal aktif, bagian "Goals" menampilkan dua pertama.
- Belum ada: menghubungkan transaksi ke goal, anggota goal, urusan goal di space bersama.

## 16. Susunan desktop mengikuti acuan, dan loading-nya

Menang atas 13 sampai 15 untuk 1024 ke atas. Acuan: `design_dekstop/` di folder TAMI 2.

- Header: judul dua warna, tanggal di bawahnya, avatar di kanan; tanpa card angka di header.
- Beranda: hero dengan cincin "Tersisa", panel My Wallet, Pemasukan dan Pengeluaran, panel Goals, transaksi terbaru berupa kotak dua kolom; 1280 ke atas ada kalender dan linimasa hari ini.
- Transaksi: hero Arus kas (Tambah, Transfer), card Pemasukan vs Pengeluaran, lalu satu card berisi bulan, saringan, dan tabel.
- Goals: banner proporsi Dialokasikan dan Tabungan Bebas, card toples. Profil: dua kolom, card "Sesi akun".
- Form transaksi: jenis berupa tab pil, kategori berupa tombol pil, footer Batal dan Simpan di kanan.
- **Loading** meniru susunan halamannya: tiap rute punya `loading.tsx` dengan jumlah kolom yang sama.
- **Sidebar (1024 ke atas), mengganti isi di 13 dan 15:** sepuluh menu. "Utama": Beranda, My Spaces, Transaksi, Jadwal, Goals, Analytics. "Kelola": My Wallet, Import, Anggota, Pengaturan. Kategori dibuka dari Pengaturan. Menu yang fiturnya belum jadi membuka halaman "Segera hadir". Tetap lipat jadi ikon. Tagline "Keuangan tenang", sudut kanan bulat, penanda aktif di tepi kiri item.
- **Navbar HP tetap lima menu**; semua menu desktop lain ada di Lainnya (plus Kategori), dan semuanya bisa dibuka. Yang belum jadi berbadge "Segera hadir". Halaman barunya ada di bawah `/lainnya/`, jadi menu Lainnya ikut aktif.
- **Sidebar mengambang (1024 ke atas):** tingginya mengikuti isi (maksimal setinggi layar), menempel di atas kiri, sudut kanan atas dan bawah bulat. Tidak mentok sampai bawah.

## 17. UX dan gerak desktop (1024 ke atas)

Alur desktop mengikuti desain dan tidak diubah; yang boleh hanya memperhalus. Pengecualian yang diminta: sidebar lipat; transaksi tetap "Arsipkan".

- **Detail goal** adalah halaman (Kembali ke daftar goals, Tambah kontribusi, Edit), bukan panel. Edit dan kontribusi tetap panel kanan.
- **Bulan transaksi** dipilih lewat dropdown.
- **Gerak:** card yang bisa disorot terangkat 4px (180ms); toples membesar 1.03; bar dan cincin terisi saat tampil (600 sampai 700ms); bar berkilap saat disorot; panel masuk 280ms; konfirmasi muncul dari 0.94 sambil memudar. Hover hanya untuk perangkat ber-mouse, semuanya mati saat reduced motion.

## 18. Space dan akun banyak space

Acuan: `my_wallet/` dan `design_dekstop/.../my_spaces` di folder TAMI 2. Menang atas 10 kalau bertentangan.

- **Space aktif:** semua layar (Beranda, Transaksi, Goals, Kategori) menampilkan space yang sedang dibuka; pilihannya disimpan di cookie. Chip nama space di header membuka My Spaces.
- **My Spaces:** card per space (jenis, jumlah akun, total jatah), tombol **Buka**, dan **Buat space** (nama; Shared atau Group). Personal dibuat otomatis, satu. Undang anggota belum ada.
- **Akun:** bisa dipakai di satu atau beberapa space ("Digunakan di space", hanya tampil kalau punya lebih dari satu space). Lebih dari satu: isi jatah saldo awal tiap space, totalnya tampil. Saldo tiap space = jatah + transaksi space itu; jumlah semua space = saldo akun.
- Di dalam sebuah space, saldo akun yang tampil (total, pilihan di form, peringatan) adalah jatah space itu. Jatah tidak boleh minus.
- **My Wallet:** semua akun lintas space, angka header "Total semua space", saringan per space, "Dipakai di N space". Menekan akun membuka detail di halaman yang sama: saldo, **Alokasi per space** dan totalnya, Perhitungan saldo, Riwayat, tombol Edit (Arsipkan ada di dalamnya).
- Space yang sudah punya transaksi dari sebuah akun tidak bisa dilepas.
- Belum ada: Sesuaikan saldo, undang anggota, pengaturan space, panel transfer otomatis (dibatalkan).

## 19. Tabungan dan jadwal (`/jadwal`)

Keputusan pemilik: semua setoran **manual** dengan sumber dan tujuan; transfer otomatis dibatalkan. Menang atas acuan `jadwal_nabung`.

- Tabungan: nama, satu atau lebih akun tujuan, jadwal opsional (harian, mingguan, bulanan + nominal + tanggal mulai).
- Setor: sumber, tujuan (salah satu akun tujuan), nominal, tanggal. Beda akun = transaksi transfer; sama = cuma ditandai. Total saldo tetap.
- Yang ditandai di sebuah akun tidak boleh melebihi saldonya saat menyetor. Tabungan mengurangi Tabungan Bebas di Goals.
- Status periode berjalan: "Sudah nabung" atau "Belum nabung". Kalender bulan ini menandai hari yang ada setoran.
- Batalkan setoran (dua tekan) mengarsipkan transfernya juga. Transfer setoran tidak bisa diubah dari Transaksi.
- Belum ada: pengingat, anggota per jadwal.

### 19.1 Goal dan tabungan (menang atas 15 kalau bertentangan)

- Form goal punya **Sambung ke tabungan (opsional)**. Satu tabungan cuma untuk satu goal aktif.
- **Tambah kontribusi** dan Alokasi awal selalu pakai sumber dan tujuan. Beda akun = transfer; sama = cuma ditandai. Bawaan tanpa tabungan: akun yang sama.
- Goal tersambung: tujuan dibatasi akun tabungannya, setorannya tercatat sebagai setoran tabungan (muncul juga di Jadwal), dan terkumpul = setoran tabungan + kontribusi lama goal.
- Yang ditandai di sebuah akun (tabungan + goal) tidak boleh melebihi saldonya saat menyetor.
- Ringkasan Goals: Dialokasikan = total terkumpul goal aktif; tabungan yang tidak disambung tampil sebagai "Tabungan lain".

## 20. Jadwal, My Wallet, dan My Spaces di desktop

Menang atas 18 dan 19 kalau bertentangan.

- **Jadwal:** banner pengingat kalau ada jadwal yang belum disetor periode ini; kartu tabungan (kepala gradasi di 1024 ke atas) dengan check-in 5 periode terakhir; kalender bisa ganti bulan dan pilih tanggal, di bawahnya daftar setoran tanggal itu. Tidak ada Jeda, Ingatkan, atau status Gagal.
- **My Wallet (1024 ke atas):** tombol Tambah akun kanan atas, legend persen, saringan jenis, grid kartu per akun. HP tetap daftar per jenis.
- **My Spaces (1024 ke atas):** kolom Personal, Shared, Group; kotak putus-putus "Buat space" di Shared dan Group.
- **Beranda:** judul Transaksi terbaru punya "Lihat semua".

## 21. Anggota, izin, dan pengaturan space

Acuan: `anggota`, `izin_member`, `pengaturan_space`, `gabung_space`. Menang atas 18 kalau bertentangan.

- **Undang:** kode 12 karakter atau tautan `/lainnya/spaces?gabung=KODE`, sekali pakai, 7 hari, hanya owner. Tidak ada undangan email dan anggota tanpa akun.
- **Gabung:** My Spaces, "Gabung pakai kode": Cek kode (nama space, jenis, pengundang), lalu Gabung.
- **Izin member:** lihat dan catat selalu boleh. Tambahan: ubah transaksi, arsipkan/pulihkan, tambah dompet sendiri, pengaturan (space, kategori, goals, tabungan). Dompet hanya bisa diubah dan diarsipkan pemiliknya.
- **Dompet orang lain:** anggota hanya melihat nama, jenis, dan bagian space itu.
- **Keluar/dikeluarkan:** dua tekan. Riwayat tetap; dompetnya ditutup di space itu, sisa bagiannya pulang ke Personal. Owner harus serah kepemilikan dulu.
- Belum ada: hapus space, kategori di dalam halaman Pengaturan (masih tautan).

## 22. Sesuaikan saldo, Analytics, Notifikasi

- **Sesuaikan saldo** (detail dompet, hanya pemilik): isi saldo sebenarnya, tanggal, alasan wajib. Selisihnya jadi transaksi bertanda penyesuaian: mengubah saldo, tidak dihitung pemasukan atau pengeluaran, tidak bisa diubah (arsipkan lalu sesuaikan lagi). Saldo awal tetap bisa diubah lewat Edit.
- **Analytics** (`/lainnya/analytics`): saringan bulan dan akun, donat kategori, masuk vs keluar, tren 6 bulan, progres goals, ringkasan per pencatat untuk space bersama.
- **Notifikasi** (`/lainnya/notifikasi`, lonceng di header): dihitung dari data space yang dibuka (jadwal belum disetor, goal tercapai/lewat/tinggal 7 hari, catatan dan anggota baru 14 hari terakhir). Tanda dibaca disimpan di perangkat. Belum ada dropdown di lonceng.

## 23. Desain final (menang atas semua bagian sebelumnya kalau bertentangan)

Acuan sekarang `dekstop_final/` dan `maskot/` di folder TAMI 2 (menggantikan `design_dekstop/`).

- Maskot robot SVG menggantikan burung hantu (bagian 7): `components/auth/mascot.tsx`, ukuran sm, md, auth.
- Landing publik di `/mulai`; yang belum login membuka `/` diarahkan ke sana.
- Konfirmasi memakai dialog, bukan tombol "Yakin?" (menggantikan 20 dan 21); My Wallet desktop satu kolom per jenis.
- Lonceng membuka dropdown di 1024 ke atas (menggantikan 22).
- Transaksi tetap "Arsipkan"; tidak ada Import, anggaran, transfer otomatis, undangan email, anggota tanpa akun, atau hapus space.
