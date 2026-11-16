# ApplyTrack

Aplikasi web untuk melacak lamaran kerja, dari lowongan yang baru disimpan sampai offer. Lamaran ditampilkan sebagai kartu di board Kanban, setiap perubahan status tercatat di timeline, dan dashboard menunjukkan seberapa efektif proses melamar kamu.

> Akun demo setelah `npm run setup`: `demo@applytrack.dev` / `demo1234`

## Fitur

- **Autentikasi**: daftar, masuk, dan keluar dengan password yang di-hash (bcrypt) atau sekali klik lewat **Google**, dengan sesi JWT di cookie `httpOnly`.
- **Board Kanban**: lima kolom (Wishlist → Applied → Interview → Offer / Rejected). Kartu bisa digeser antar kolom dan diurutkan ulang, dengan update optimistis dan rollback kalau server gagal. Ada juga pencarian.
- **Detail lamaran**: edit data, catat gaji dalam rupiah, simpan link lowongan, tambah catatan, dan jadwalkan interview. Status otomatis pindah ke *Interview* saat interview dijadwalkan.
- **Timeline aktivitas**: setiap lamaran dibuat, berubah status, diberi catatan, atau dijadwalkan interview, semuanya tercatat.
- **Dashboard**: total lamaran, *response rate*, *interview rate*, jumlah offer, grafik lamaran per minggu, interview mendatang, dan daftar lamaran yang perlu di-follow-up (status *Applied* tanpa kabar ≥ 14 hari, bisa diatur per akun).
- **Profil & pengaturan**: foto profil (diunggah, dipotong 256×256 dan di-encode ulang ke WebP oleh `sharp`, atau foto Google), ganti nama, buat/ganti password, atur pengingat follow-up, dan hapus akun.
- **Paket akun Free / Plus / Pro**: batas jumlah lamaran per paket (30 / 200 / tanpa batas), badge paket, dan halaman perbandingan. Harga dan batas diatur di `src/lib/plans.ts`. Belum ada pembayaran, jadi paket hanya bisa diganti di mode development.
- **Bahasa & tema**: antarmuka bahasa Inggris (default) dan Indonesia, serta mode terang/gelap. Pilihan disimpan di cookie sehingga server langsung merender bahasa dan tema yang benar; tanpa pilihan, tema mengikuti pengaturan OS. Semua teks ada di `src/i18n/dictionaries/` (`en.ts` dan `id.ts`).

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
│   ├── auth/google/       # route handler login Google (redirect + callback)
│   └── page.tsx           # landing page
├── actions/               # Server Actions (semua mutasi data)
├── components/            # Client Components (board, form)
├── lib/
│   ├── domain.ts          # logika bisnis murni: statistik, follow-up, urutan kartu
│   ├── validation.ts      # schema Zod untuk semua input
│   ├── token.ts           # tanda tangan & verifikasi JWT sesi
│   ├── session.ts         # baca/tulis cookie sesi
│   ├── google-oauth.ts    # login Google (OAuth + PKCE, verifikasi ID token)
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

### Login dengan Google (opsional)

1. Buka [Google Cloud Console](https://console.cloud.google.com), buat project, lalu di **Google Auth Platform** isi *Branding* dan pilih audience **External** (tambahkan Gmail kamu sebagai *test user* selama masih testing).
2. Di **Clients**, buat client bertipe **Web application** dengan *Authorized redirect URI* `http://localhost:3100/auth/google/callback` (sesuaikan port, dan tambahkan URL produksi saat deploy).
3. Isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di `.env`, lalu restart `npm run dev`.

Akun Google dengan email yang sama dengan akun password yang sudah ada otomatis digabung (hanya untuk email yang sudah diverifikasi Google). Di belakang reverse proxy, set `APP_URL` agar redirect URI-nya benar.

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
| `npm run db:seed-account -- <email>` | isi akun yang sudah ada (mis. akun Google) dengan data lamaran contoh |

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
- login Google (URL otorisasi dengan state/nonce/PKCE, cookie transaksi, redirect URI)
- pengenalan sumber lowongan untuk logo di board

## Rencana pengembangan

- Test end-to-end dengan Playwright untuk alur login → board → detail
- PostgreSQL untuk deployment (cukup ganti `provider` dan adapter Prisma)
- Pengingat interview lewat email
- Import lowongan dari URL
