# DESIGN.md TAMI: kerangka aplikasi

Sumber nilai tunggal untuk warna, ukuran, radius, dan komponen. Kalau butuh nilai yang belum ada di sini, tambahkan di sini dulu, jangan di komponen.

Cakupan sekarang: token, komponen dasar, navbar, sidebar, dan halaman kosong. Belum ada login, data, atau Scan.

Arah: lavender-blue kalem, mobile-first (375px), tema terang saja (`color-scheme: light`). Variasi layout sedang, gerak secukupnya dan hanya sebagai respons.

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

  --radius-*: initial;
  --radius-card: 16px;
  --radius-sheet: 24px;
  /* pil: rounded-full */

  --shadow-*: initial;
  --shadow-card: 0 12px 36px -8px rgb(100 108 145 / 0.16);
  --shadow-float: 0 16px 40px -10px rgb(100 108 145 / 0.24), inset 0 1px 1px rgb(255 255 255 / 0.95);

  --font-display: var(--font-jakarta), sans-serif;
  --font-sans: var(--font-instrument), sans-serif;

  --text-*: initial;
  --text-xs: 12px;   --text-xs--line-height: 16px;
  --text-sm: 14px;   --text-sm--line-height: 20px;
  --text-base: 16px; --text-base--line-height: 24px;
  --text-lg: 18px;   --text-lg--line-height: 24px;
  --text-xl: 22px;   --text-xl--line-height: 28px;
  --text-2xl: 28px;  --text-2xl--line-height: 36px;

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

Google Fonts lewat `next/font/google` (lisensi SIL OFL): **Plus Jakarta Sans** 600, 700 (`variable: "--font-jakarta"`) untuk judul, **Instrument Sans** 400, 500, 600 (`variable: "--font-instrument"`) untuk isi. Pasang kedua kelas `variable` di `<html>`. Dipilih karena sama dengan acuan `design_system/`.

| Peran | Kelas |
|---|---|
| Judul halaman (H1) | `font-display text-xl font-bold lg:text-2xl` |
| Judul bagian (H2), judul sheet | `font-display text-lg font-semibold` |
| Judul card, judul empty state | `font-display text-base font-semibold` |
| Teks isi | `text-sm` (400) |
| Teks input | `text-base` (400), jangan lebih kecil supaya iOS tidak zoom |
| Tombol, label input | `text-sm font-semibold` |
| Keterangan, badge | `text-xs font-medium` |
| Label navbar | `text-xs font-medium`, aktif `font-semibold`, `leading-4` |

Ukuran terkecil 12px. Angka uang nanti pakai `tabular-nums`.

### 1.3 Jarak, radius, bayangan

- Padding, margin, gap hanya **4, 8, 16, 24, 32px** = kelas Tailwind `1, 2, 4, 6, 8` (contoh `p-4`, `gap-2`). Tinggi dan lebar komponen mengikuti angka di dokumen ini.
- Radius: card, input, skeleton blok = `rounded-card` (16). Bottom sheet = `rounded-t-sheet` (24). Tombol, chip, navbar, badge = `rounded-full`.
- Bayangan: `shadow-card` untuk card, `shadow-float` untuk navbar, sheet, dan lingkaran Beranda. Selain itu rata.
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
https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=account_balance_wallet,apps,bar_chart,close,error,event_repeat,flag,group,home,progress_activity,receipt_long,settings,upload_file,workspaces&display=block
```

Komponen `<Icon name size={24} filled />`: `span.material-symbols-outlined`, `aria-hidden="true"`, `font-size` = size, kotak `width/height` = size dengan `overflow:hidden` (cegah loncat saat font belum termuat), `filled` = `font-variation-settings: 'FILL' 1`. Ukuran: 24 (standar), 16 (di dalam tombol).

### 1.6 Kontras (WCAG AA: teks 4.5:1, teks besar dan garis kontrol 3:1)

| Pasangan | Rasio | Hasil |
|---|---|---|
| ink di bg / white / lavender / blue | 11.5 / 12.3 / 9.8 / 9.6 | lolos |
| muted `#545A7E` di bg / white / lavender / blue | 6.3 / 6.7 / 5.3 / 5.2 | lolos |
| putih di primary, primary di white / bg | 5.1 / 5.1 / 4.8 | lolos |
| income / warning / expense di white | 4.9 / 4.9 / 5.5 | lolos |
| income / warning / expense di bg | 4.6 / 4.6 / 5.1 | lolos |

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

Satu ukuran: tinggi 44, `px-6`, `rounded-full`, `text-sm font-semibold`, ikon opsional 16 dengan `gap-2`. Lebar mengikuti isi; `fullWidth` untuk footer sheet. Label diawali kata kerja ("Simpan transaksi", "Coba lagi").

| Varian | Default | Hover | Ditekan |
|---|---|---|---|
| primary | `bg-primary text-white` | `bg-muted` | `bg-ink` |
| secondary | `bg-lavender text-ink` | `bg-blue` | `bg-blue` |
| tertiary | `bg-transparent text-primary`, `px-4` | `bg-lavender text-ink` | `bg-lavender text-ink` |
| destructive | `bg-expense text-white` | `bg-expense-strong` | `bg-expense-strong` |

- Ditekan (semua): `scale(0.97)`, 120ms.
- Fokus: outline global.
- Nonaktif: `disabled`, `opacity-45`, tanpa hover dan scale, `cursor-not-allowed`.
- Loading: ikon `progress_activity` 16 berputar (1 detik per putaran) menggantikan ikon kiri, label tetap, `aria-busy="true"`, klik diabaikan, lebar tidak berubah (sediakan ruang spinner dengan menumpuk di atas label yang `opacity-0` bila tidak ada ikon).

### 2.2 Input

Susunan: label (`text-sm font-semibold`), `gap-2`, field, `gap-1`, pesan bantu atau error (`text-xs`). Field: tinggi 44, lebar penuh, `px-4`, `rounded-card`, `bg-white border border-control text-base`. Placeholder `text-muted`, hanya contoh format, bukan pengganti label.

| Keadaan | Tampilan |
|---|---|
| Hover | `border-primary` |
| Fokus | `border-primary` + outline global |
| Error | `border-expense`, pesan `text-expense` dengan ikon `error` 16, `aria-invalid`, `aria-describedby`. Cek saat blur, hilang begitu diketik benar |
| Nonaktif | `bg-bg text-muted opacity-45`, `disabled` |
| Loading | tidak ada; saat form menyimpan, field `readOnly` dan tombol yang loading |
| Ditekan | sama dengan fokus |

### 2.3 Card

`bg-surface rounded-card p-4 shadow-card border border-line/40`. Judul card opsional, isi `gap-2`. Jangan menaruh card di dalam card.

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
- Tutup lewat tombol, Escape, atau ketuk latar. Kalau form sudah diisi, geser dan ketuk latar tidak menutup, hanya tombol tutup (konfirmasinya dibuat saat ada form).
- Fokus masuk ke field pertama (kalau tidak ada, tombol tutup) dan kembali ke pemicu saat ditutup. Halaman di belakang tidak bisa di-scroll.
- Keyboard HP: tinggi maksimal dihitung dari `visualViewport.height`, sheet digeser sebesar tinggi keyboard supaya field aktif dan tombol simpan tetap terlihat.
- Loading: header tampil, body Skeleton. Error: pesan + tombol "Coba lagi" di body.

### 2.5 Skeleton

`bg-lavender rounded-card` (baris teks: `rounded-full`, tinggi 16 atau 12; lingkaran: `rounded-full`). Kilau menyapu kiri ke kanan (8.6), mati saat reduced motion. Bentuk dan ukuran meniru isi asli. Bungkus `role="status"` dengan teks `sr-only` "Memuat". Tidak bisa difokus atau ditekan. Tampilkan hanya kalau muat lebih dari 300ms (8.6).

### 2.6 Empty state

Di dalam Card, rata tengah, `p-8`, `gap-2`:

1. Kotak ikon 48x48 `rounded-card bg-lavender text-ink`, ikon 24.
2. Judul (`text-base`).
3. Penjelasan `text-sm text-muted`, maksimal lebar 280.
4. Badge opsional "Segera hadir": `rounded-full bg-blue text-ink text-xs px-2 py-1`.
5. Tombol opsional (satu). Hanya kalau aksinya benar-benar jalan.

Varian error: ikon `error` warna `expense-strong`, judul dan penjelasan error, tombol "Coba lagi".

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
| 768 sampai 1023 (`md`) | rail kiri 80 | maks 640, di tengah, `px-6` |
| 1024 ke atas (`lg`) | sidebar kiri 256 | maks 960, di tengah, `px-8` |

Rail dan sidebar: `fixed` setinggi `100dvh`, `bg-surface`, garis kanan `lavender`, `overflow-y-auto`. Tidak ada tombol ciutkan; lebarnya mengikuti layar. Urutan: Beranda, Transaksi, Jadwal, Goals, Lainnya (tanpa geser).

- Sidebar: teks "TAMI" (`font-display text-lg font-bold text-ink`, `p-4`), lalu item tinggi 44, `px-4 gap-2 rounded-full`, ikon 24 + label `text-sm`, jarak antar item 8, padding sisi 16.
- Rail: item 64x56, ikon di atas label `text-xs`, rata tengah.
- Aktif: `bg-lavender text-ink font-semibold`, ikon terisi, `aria-current`. Lainnya `text-muted`. Hover `bg-bg text-ink`, tekan `scale(0.97)`, fokus outline global.

### Header halaman (semua ukuran)

`header.on-header`: gradasi `linear-gradient(135deg, #646C91, #6B7398)`, teks putih, `rounded-b-sheet`, isi hanya H1, `px` sama dengan kolom konten, `pt-[calc(env(safe-area-inset-top)+24px)] pb-6`, isi H1 sejajar dengan kolom konten. Ikut ter-scroll (tidak sticky).

Di bawahnya `main`: `py-4`, jarak antar blok 16.

Struktur yang disarankan: `app/(app)/layout.tsx` (navigasi + main), satu `page.tsx` per rute, `loading.tsx` dan `error.tsx` di `(app)` supaya navbar tetap ada. Komponen `PageHeader` dipakai semua halaman; untuk lima menu dirender oleh layout, bukan oleh halaman (8.2).

## 5. Halaman kosong

Pola halaman: Beranda = dashboard (baru keadaan kosong), Transaksi, Jadwal, Goals = list (baru keadaan kosong), Lainnya = menu list.

### 5.1 Keadaan yang sama di semua halaman

| Keadaan | Isi |
|---|---|
| Loading (`loading.tsx`) | header asli tetap (judul menu, bukan Skeleton), isi: satu Skeleton card setinggi 224. Lainnya: 6 baris Skeleton 72. Aturan tampil di 8.6 |
| Error (`error.tsx`) | Empty state varian error. Judul "Halaman gagal dibuka". Teks "Cek koneksi kamu, lalu coba lagi." Tombol primary "Coba lagi" memanggil `retry()` (isi diambil ulang dari server; `reset()` hanya menggambar ulang), loading sampai selesai |
| Sukses | halaman di bawah ini tampil; belum ada aksi simpan, jadi tidak ada toast |

Selama belum ada data, halaman **tidak** menampilkan saldo, angka, nama, atau contoh apa pun.

### 5.2 Beranda, Transaksi, Jadwal, Goals

Urutan: PageHeader, lalu satu Empty state. Tanpa tombol (fiturnya belum ada). Lebar card mengikuti kolom konten.

| Halaman | H1 | Ikon | Judul | Penjelasan | Badge |
|---|---|---|---|---|---|
| Beranda | Beranda | `home` | Masih kosong nih | Ringkasan uang kamu nanti muncul di sini. | tidak ada |
| Transaksi | Transaksi | `receipt_long` | Belum ada transaksi | Semua uang masuk dan keluar bakal tercatat di sini. | tidak ada |
| Jadwal | Jadwal | `event_repeat` | Jadwal nabung lagi disiapin | Nanti kamu bisa bikin checklist biar rajin nabung. | Segera hadir |
| Goals | Goals | `flag` | Goals lagi disiapin | Nanti kamu bisa pasang target buat tabungan kamu. | Segera hadir |

Sentuhan: hanya navigasi (bagian 3 dan 4). Scroll biasa. Empty state tidak bereaksi.

### 5.3 Lainnya

Urutan: PageHeader "Lainnya", grup "Kelola keuangan", grup "Space dan preferensi". Judul grup H2 `text-sm font-semibold text-muted`, `gap-2` ke daftarnya. Tiap grup satu Card `p-0` berisi baris yang dipisah garis `lavender`. Di `lg` dua grup berdampingan (2 kolom, `gap-6`).

Baris: tinggi minimal 72, `p-4 gap-4`; kotak ikon 40x40 `rounded-full bg-lavender`; judul `text-sm font-semibold` + keterangan `text-xs text-muted` (`min-w-0`); badge "Segera hadir" di kanan (`shrink-0`).

| Grup | Judul | Keterangan | Ikon |
|---|---|---|---|
| Kelola keuangan | My Wallet | Bank, e-wallet, sama dompet tunai | `account_balance_wallet` |
| Kelola keuangan | Analytics | Cek arus kas dan kategori | `bar_chart` |
| Kelola keuangan | Import | Masukin file mutasi | `upload_file` |
| Space dan preferensi | My Spaces | Pindah atau bikin space baru | `workspaces` |
| Space dan preferensi | Members | Atur akses pasangan atau grup | `group` |
| Space dan preferensi | Settings | Atur akun dan tampilan | `settings` |

Semua baris belum bisa dibuka: elemen `li` biasa (bukan link atau tombol), tanpa chevron, tanpa hover, tekan, atau fokus. Teks tetap warna penuh supaya terbaca. Saat fiturnya jadi: baris jadi `Link`, badge diganti chevron, hover `bg-bg`, ditekan `bg-lavender`, fokus outline ke dalam (`-outline-offset-2`).

## 6. Cek sebelum dianggap selesai

- 320, 375, 768, 1024, 1280px: tidak ada scroll samping, tidak ada isi tertutup navbar.
- Navbar: tap, geser ke tiap item, back browser, buka URL langsung, keyboard Tab, reduced motion.
- Tidak ada nilai warna, radius, atau jarak di komponen selain token dan ukuran di dokumen ini.

## 7. Layar akun

Acuan: `all_design/stitch_tami_ui_ux_design_system/tami_masuk`, `tami_daftar`, `tami_lupa_password`. Susunan dan isinya diambil dari sana; bentuk, ukuran, dan warna ikut bagian 1 dan 2 (tanpa gelombang, lingkaran hiasan, ikon di dalam input, dan panah di tombol).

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

1. Header: `header.on-header`, gradasi dan `rounded-b-sheet` seperti bagian 4. Isinya baris merek (logo 32 + "TAMI" `font-display text-lg font-bold`, `gap-2`), `gap-4`, lalu H1. Rata tengah.
2. `main`: `p-4`, `gap-4`. Isi: satu Card, lalu baris tautan bawah (di luar card, rata tengah).

- Kolom isi header dan `main`: `max-w-100` (400px), di tengah. Latar halaman `bg`, tinggi minimal `100dvh`, bawah ditambah `env(safe-area-inset-bottom)`.
- 768px ke atas (tablet dan desktop): sama, satu kolom 400px di tengah; header selebar layar; Card jadi `p-8`. Tidak ada panel samping.
- Halaman ikut ter-scroll. Saat keyboard HP muncul, field aktif dan tombol kirim harus bisa dicapai dengan scroll.
- Logo: empat elips dari `code.html` acuan sebagai SVG inline 32px, warna `white`, `blue`, `lavender`, `white`, `aria-hidden`.

Isi Card, urut: kalimat pengantar (`text-sm text-muted`), pesan form (hanya saat ada), field, tombol utama. Jarak antar blok `gap-4`.

### 7.3 Komponen

Card (statis), Input, Button primary `fullWidth`, Icon, EmptyState, Skeleton, BottomSheet. Tambahan hanya:

- **Input password**: `Input` yang sama, plus tombol 44x44 di ujung kanan field (ikon `visibility` / `visibility_off`, `aria-label` "Tampilkan password" / "Sembunyikan password", `aria-pressed`). Field `pr-12`. Tombol tidak mencuri fokus dari field (`preventDefault` di `pointerdown`), supaya validasi blur tidak terpicu. Hover `bg-bg`, ditekan `bg-lavender scale(0.97)`, fokus outline ke dalam. Tiap field punya tombolnya sendiri.
- **Pesan form** (`FormAlert`), untuk error yang bukan milik satu field: `flex gap-2 rounded-card bg-lavender p-4 text-sm text-ink`, ikon `error` 16 `text-expense-strong`, `role="alert"`, `tabindex="-1"`. Muncul di bawah kalimat pengantar, difokus dan digulir ke tampilan. Hilang saat form dikirim lagi.
- **Tautan**: `Link` bergaya Button tertiary (tinggi 44, `text-sm font-semibold`). Yang berupa aksi utama di keadaan sukses/error bergaya Button primary.
- Ikon baru: `check_circle`, `logout`, `mail`, `visibility`, `visibility_off`. Daftar `icon_names` jadi: `account_balance_wallet,apps,bar_chart,check_circle,close,error,event_repeat,flag,group,home,logout,mail,progress_activity,receipt_long,settings,upload_file,visibility,visibility_off,workspaces`.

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

- Selagi link diperiksa: Card berisi Skeleton 2 field + 1 tombol (tinggi 44).
- Link kedaluwarsa, sudah dipakai, atau tidak sah: EmptyState varian error. Judul "Link-nya udah nggak berlaku". Teks "Minta link baru, lalu buka dari browser yang sama." Tombol primary **Minta link baru** ke `/lupa-password`, juga saat masih login (7.1). Tautan bawah "Balik ke Masuk" (kalau masih ada sesi: "Ke Beranda").
- Sesi habis saat menyimpan: ganti ke keadaan yang sama.
- Sama dengan password lama (`same_password`): pesan di bawah field "Pakai password yang beda dari sebelumnya." `weak_password`: seperti 7.6.
- Sukses: Card diganti EmptyState (ikon `check_circle`), fokus ke judulnya. Judul "Password sudah diganti". Teks "Lain kali masuk pakai password yang baru." Tombol primary **Lanjut ke Beranda**.

### 7.9 Keluar (di Lainnya)

Melengkapi 5.3. Posisi: **paling bawah**, sesudah grup "Space dan preferensi", `gap-4`; di `lg` di bawah kedua kolom, selebar kolom konten. Tidak ada di navbar atau sidebar.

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

  - Fokus pindah ke judul. Tombol tutup, Escape, geser, dan ketuk latar menjalankan hal yang sama dengan **Ke halaman Masuk**; tidak pernah kembali ke Lainnya seolah masih login.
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
  PageHeader / header akun     <- judul dari pathname, tidak ikut animasi, tidak di-mount ulang
  div.geser-* key={pathname}   <- hanya ini yang bergerak
    children (loading.tsx, lalu halaman, atau error.tsx)
  navbar / rail / sidebar (tetap)
```

- `page.tsx` dan `loading.tsx` tidak lagi merender header. `(auth)` butuh `layout.tsx` baru; kerangka `AuthPage` (tinggi minimal, header merek, H1) pindah ke sana. Tampilan tidak berubah.
- Judul menu = `label` di `nav-items.ts`. Judul akun = kolom H1 di 7.1. Rute di luar kedua daftar (misalnya `/komponen`) tetap merender header sendiri dan tidak dianimasikan.
- Satu pembungkus per rute: pergantian skeleton ke isi asli **di dalamnya** tidak mengulang geseran.
- `main` diberi `overflow-x: clip` supaya tidak muncul scroll samping.

### 8.3 Arah

Bandingkan posisi rute lama dan baru di daftar. Naik = **maju** (isi masuk dari kanan), turun = **mundur** (masuk dari kiri). Disimpan sebagai state di komponen layout, dihitung saat render.

| Kelompok | Urutan |
|---|---|
| Lima menu | Transaksi, Jadwal, Beranda, Goals, Lainnya |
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

Tanpa geser dan tanpa kilau: isi langsung berganti (aturan global di 1.1 sudah membuat durasi 0ms), skeleton diam (`.kilau::after { display: none; }` di dalam blok `prefers-reduced-motion`). Tunda 300ms tetap berlaku.

### 8.8 Cek sebelum selesai

- 375px: tiap pasangan menu maju dan mundur; back dan forward browser; empat layar akun.
- Header, navbar, rail tidak bergeser atau berkedip sedikit pun.
- Ketuk lima menu secepat mungkin, geser indikator, lalu batalkan geser.
- Scroll ke bawah lalu pindah menu: header terlihat di halaman tujuan.
- Jaringan diperlambat (skeleton berkilau) dan jaringan cepat (tidak ada kedip). Nilai rasa cepatnya di build produksi: mode dev meng-compile dan tidak prefetch, jadi terasa lebih lambat.
- Reduced motion.
