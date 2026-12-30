# tami-app
TAMI: aplikasi catat keuangan open source untuk personal, couple, dan group. Mobile-first.

## Menjalankan

Butuh Node.js 22.18 atau lebih baru.

1. Salin `.env.example` jadi `.env.local`, lalu isi URL project dan key publik (publishable atau anon) dari dashboard Supabase. Jangan pakai secret atau service_role key.
2. Jalankan:

```bash
npm install
npm run dev     # buka http://localhost:3000 (kalau port dipakai, lihat alamat di terminal)
```

| Perintah | Gunanya |
| --- | --- |
| `npm test` | tes logika navbar dan akun |
| `npm run lint` | cek aturan penulisan kode |
| `npm run build` lalu `npm start` | versi production |

Semua halaman butuh login. Kalau env belum diisi, aplikasi menampilkan pesan "TAMI belum tersambung ke Supabase". Sesudah mengubah env, jalankan atau build ulang.

Di Supabase, alamat `/password-baru` harus masuk daftar Redirect URLs supaya link ganti password jalan.

Saat `npm run dev`, halaman `/komponen` menampilkan semua komponen dasar untuk dicoba (perlu login). Di production halaman itu 404.

Aturan tampilan ada di [DESIGN.md](DESIGN.md).
