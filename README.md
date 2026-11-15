# ApplyTrack

Aplikasi web untuk melacak lamaran kerja, dari lowongan yang baru disimpan sampai offer. Lamaran ditampilkan sebagai kartu di board Kanban, setiap perubahan status tercatat di timeline, dan dashboard menunjukkan seberapa efektif proses melamar kamu.

> Akun demo setelah `npm run setup`: `demo@applytrack.dev` / `demo1234`

## Fitur

- **Autentikasi**: daftar, masuk, dan keluar dengan password yang di-hash (bcrypt) dan sesi JWT di cookie `httpOnly`.
- **Board Kanban**: lima kolom (Wishlist → Applied → Interview → Offer / Rejected). Kartu bisa digeser antar kolom dan diurutkan ulang, dengan update optimistis dan rollback kalau server gagal. Ada juga pencarian.
- **Detail lamaran**: edit data, catat gaji dalam rupiah, simpan link lowongan, tambah catatan, dan jadwalkan interview. Status otomatis pindah ke *Interview* saat interview dijadwalkan.
- **Timeline aktivitas**: setiap lamaran dibuat, berubah status, diberi catatan, atau dijadwalkan interview, semuanya tercatat.
- **Dashboard**: total lamaran, *response rate*, *interview rate*, jumlah offer, grafik lamaran per minggu, interview mendatang, dan daftar lamaran yang perlu di-follow-up (status *Applied* tanpa kabar ≥ 14 hari).

## Tech stack

| Bagian | Pilihan |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Bahasa | TypeScript (strict) |
| Database | PostgreSQL melalui Prisma 7 (driver adapter `@prisma/adapter-pg`) |
| Validasi | Zod 4, dijalankan di server |
| Auth | `bcryptjs` + JWT (`jose`) |
| Styling | Tailwind CSS 4 |
| Testing | Vitest |
| CI | GitHub Actions: lint, typecheck, test, migrate, build |

## Arsitektur

```
src/
├── app/
│   ├── (auth)/            # /login, /signup
│   ├── (app)/             # halaman yang wajib login: dashboard, board, applications
│   └── page.tsx           # landing page
├── actions/               # Server Actions (semua mutasi data)
├── components/            # Client Components (board, form)
├── lib/
│   ├── domain.ts          # logika bisnis murni: statistik, follow-up, urutan kartu
│   ├── validation.ts      # schema Zod untuk semua input
│   ├── token.ts           # tanda tangan & verifikasi JWT sesi
│   ├── session.ts         # baca/tulis cookie sesi
│   ├── dal.ts             # Data Access Layer: sesi → user, cek kepemilikan data
│   └── db.ts              # Prisma client
└── proxy.ts               # redirect cepat berdasarkan cookie (Next 16 "Proxy")
prisma/
├── schema.prisma          # User, Application, Activity
├── migrations/
└── seed.ts                # data demo
```

Keputusan desain:

- **Logika bisnis dipisah dari framework.** `lib/domain.ts` tidak mengimpor Next.js atau Prisma, jadi bisa di-unit-test langsung. Fungsi `moveCard` dipakai di dua tempat: di browser untuk update optimistis, dan di server di dalam transaksi database. Dengan begitu urutan kartu di layar selalu sama dengan yang tersimpan.
- **Otorisasi berlapis.** `proxy.ts` hanya melakukan redirect cepat berdasarkan cookie. Pemeriksaan sebenarnya ada di Data Access Layer (`requireUser`, `assertOwned`). Semua query difilter dengan `userId`, sehingga user lain mendapat 404 saat membuka lamaran yang bukan miliknya.
- **Validasi di server.** Semua input form diparse dengan Zod di Server Action. Link lowongan hanya boleh `http(s)` supaya link `javascript:` tidak bisa disisipkan. Kalau validasi gagal, nilai yang sudah diketik dikembalikan ke form agar tidak hilang.
- **Pesan login yang sama** untuk email tidak terdaftar dan password salah, supaya tidak membocorkan email mana saja yang punya akun.
- **Cache Components dimatikan.** Hampir semua halaman bergantung pada sesi user, jadi render dinamis per request lebih sederhana dan tetap cepat untuk skala aplikasi ini.

## Menjalankan secara lokal

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npx prisma dev --name applytrack --detach   # Postgres lokal tanpa instalasi
cp .env.example .env       # sesuaikan DATABASE_URL dengan URL TCP di atas, ganti SESSION_SECRET
npm run setup              # migrasi database + isi data demo
npm run dev
```

Buka http://localhost:3000.

Sudah punya Postgres sendiri (Docker, Neon, Supabase, dll.)? Lewati `prisma dev` dan isi `DATABASE_URL` dengan connection string-nya.

Untuk membuat `SESSION_SECRET` acak:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## Script

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | server development |
| `npm run build` / `npm start` | build dan jalankan versi produksi |
| `npm test` | unit test (Vitest) |
| `npm run typecheck` | cek tipe TypeScript |
| `npm run lint` | ESLint |
| `npm run db:migrate` | buat/jalankan migrasi Prisma |
| `npm run db:seed` | reset akun demo beserta datanya |

## Testing

```bash
npm test
```

Unit test mencakup:

- perhitungan statistik dan pengelompokan per minggu
- aturan follow-up
- pemindahan dan pengurutan kartu board (antar kolom, dalam kolom yang sama, index di luar batas)
- validasi form (field kosong, angka/tanggal dari string, gaji min/max, link `javascript:`)
- token sesi (round-trip, secret salah, token kedaluwarsa atau dimodifikasi, secret lemah)

## Rencana pengembangan

- Test end-to-end dengan Playwright untuk alur login → board → detail
- PostgreSQL untuk deployment (cukup ganti `provider` dan adapter Prisma)
- Pengingat interview lewat email
- Import lowongan dari URL
