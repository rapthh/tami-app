# tami-app
TAMI: aplikasi catat keuangan open source untuk personal, couple, dan group. Mobile-first.

## Menjalankan

Butuh Node.js 22.18 atau lebih baru.

```bash
npm install
npm run dev     # buka http://localhost:3000 (kalau port dipakai, lihat alamat di terminal)
```

| Perintah | Gunanya |
| --- | --- |
| `npm test` | tes logika navbar |
| `npm run lint` | cek aturan penulisan kode |
| `npm run build` lalu `npm start` | versi production |

Saat `npm run dev`, halaman `/komponen` menampilkan semua komponen dasar untuk dicoba. Di production halaman itu 404.

Aturan tampilan ada di [DESIGN.md](DESIGN.md).
