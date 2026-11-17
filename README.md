<div align="center">

# ApplyTrack

**Lacak setiap lamaran kerja, dari lowongan pertama sampai offer.**

Board Kanban, timeline aktivitas, dan dashboard insight dalam satu aplikasi web yang rapi.

[![CI](https://github.com/ryanmhildan/applytrack/actions/workflows/ci.yml/badge.svg)](https://github.com/ryanmhildan/applytrack/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7-4169E1?logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

[Fitur](#fitur) · [Tech stack](#tech-stack) · [Memulai](#memulai) · [Arsitektur](#arsitektur) · [Testing](#testing)

</div>

---

## Tentang

ApplyTrack menggantikan spreadsheet lamaran kerja yang berantakan. Setiap lamaran menjadi kartu di board Kanban, setiap perubahan tercatat otomatis di timeline, dan dashboard menunjukkan seberapa efektif proses melamarmu: berapa yang dibalas, berapa yang lanjut ke interview, dan mana yang perlu di-follow-up.

> **Coba langsung.** Setelah `npm run setup`, masuk dengan akun demo `demo@applytrack.dev` / `demo1234`.

## Fitur

### Mengelola lamaran

- **Board Kanban** dengan lima kolom: Wishlist → Applied → Interview → Offer / Rejected. Kartu bisa digeser antar kolom dan diurutkan ulang, dengan update optimistis dan rollback otomatis bila server gagal.
- **Logo sumber lowongan.** Link dari LinkedIn, JobStreet, Glints, Indeed, dan 11 job board lain dikenali, lalu logonya ditampilkan di kartu.
- **Detail lamaran:** gaji dalam rupiah, link lowongan, catatan, dan jadwal interview. Status otomatis pindah ke *Interview* saat interview dijadwalkan.
- **Timeline aktivitas.** Lamaran dibuat, status berubah, catatan ditambah, interview dijadwalkan: semuanya tercatat.
- **Pencarian** lamaran langsung dari board.

### Insight

- **Dashboard:** total lamaran, *response rate*, *interview rate*, jumlah offer, grafik lamaran per minggu, dan distribusi pipeline.
- **Interview mendatang** dan **pengingat follow-up** untuk lamaran *Applied* yang belum ada kabar (default 14 hari, bisa diatur per akun).

### Akun

- **Autentikasi** dengan email dan password (bcrypt) atau **Google** (OAuth + PKCE), menggunakan sesi JWT di cookie `httpOnly`.
- **Profil dan pengaturan:** foto profil (dipotong 256×256 dan di-encode ulang ke WebP dengan `sharp`, atau memakai foto Google), ganti nama, buat atau ganti password, dan hapus akun.
- **Paket Free / Plus / Pro** dengan batas 30 / 200 / tanpa batas lamaran. Harga dan batas diatur di [`src/lib/plans.ts`](src/lib/plans.ts). Pembayaran belum tersedia, jadi paket hanya bisa diganti di mode development.

### Pengalaman pengguna

- **Bahasa Inggris dan Indonesia**, serta **mode terang dan gelap**. Pilihan disimpan di cookie supaya server langsung merender bahasa dan tema yang tepat tanpa kedipan. Tanpa pilihan, tema mengikuti pengaturan sistem.
- **Animasi yang terukur:** count-up KPI, grafik yang tumbuh, latar interaktif yang mengikuti kursor, dan footer *curtain reveal*. Semuanya berhenti saat pengguna mengaktifkan *reduce motion*.
- **Responsif** dari ponsel sampai desktop.

## Tech stack

| Lapisan | Teknologi |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Server Components, Server Actions) |
| UI | React 19, [Tailwind CSS 4](https://tailwindcss.com), [GSAP](https://gsap.com) |
| Bahasa | TypeScript (strict) |
| Database | PostgreSQL melalui [Prisma 7](https://www.prisma.io) (`@prisma/adapter-pg`) |
| Validasi | [Zod 4](https://zod.dev), dijalankan di server |
| Autentikasi | `bcryptjs`, JWT dengan [`jose`](https://github.com/panva/jose), Google OAuth 2.0 + PKCE |
| Gambar | [`sharp`](https://sharp.pixelplumbing.com) |
| Testing | [Vitest](https://vitest.dev) |
| CI | GitHub Actions: lint, typecheck, test, migrate, build |

## Memulai

### Prasyarat

- Node.js 22 atau lebih baru
- PostgreSQL. Bisa memakai `prisma dev` (tanpa instalasi), Docker, Neon, Supabase, atau layanan lain.

### Instalasi

```bash
# 1. Install dependensi
npm install

# 2. Jalankan Postgres lokal (lewati jika sudah punya database sendiri)
npx prisma dev --name applytrack --detach

# 3. Siapkan environment
cp .env.example .env    # isi DATABASE_URL dan SESSION_SECRET

# 4. Migrasi database dan isi data demo
npm run setup

# 5. Jalankan server development
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variabel | Wajib | Keterangan |
| --- | :---: | --- |
| `DATABASE_URL` | ✓ | Connection string PostgreSQL. |
| `SESSION_SECRET` | ✓ | Kunci penanda tangan JWT sesi, minimal 32 karakter acak. |
| `SHADOW_DATABASE_URL` | | Hanya untuk `prisma migrate dev` dengan `prisma dev`. |
| `GOOGLE_CLIENT_ID` | | Client ID untuk login Google. |
| `GOOGLE_CLIENT_SECRET` | | Client secret untuk login Google. |
| `APP_URL` | | URL publik aplikasi saat berjalan di belakang reverse proxy. |

Membuat `SESSION_SECRET` acak:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Login dengan Google (opsional)

1. Di [Google Cloud Console](https://console.cloud.google.com), buat project. Lalu di **Google Auth Platform**, lengkapi *Branding* dan pilih audience **External**. Selama tahap testing, tambahkan akun Gmail-mu sebagai *test user*.
2. Di **Clients**, buat client bertipe **Web application** dengan *Authorized redirect URI* `http://localhost:3000/auth/google/callback`. Sesuaikan port, dan tambahkan URL produksi saat deploy.
3. Isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di `.env`, lalu restart `npm run dev`.

Akun Google digabung otomatis dengan akun password yang memakai email sama, asalkan email tersebut sudah diverifikasi oleh Google.

## Script

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server development |
| `npm run build` | Build untuk produksi |
| `npm start` | Menjalankan hasil build produksi |
| `npm test` | Menjalankan unit test |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm run lint` | ESLint |
| `npm run setup` | Migrasi database dan isi data demo |
| `npm run db:migrate` | Membuat atau menjalankan migrasi Prisma |
| `npm run db:seed` | Reset akun demo beserta datanya |
| `npm run db:seed-account -- <email>` | Mengisi akun yang sudah ada dengan data lamaran contoh |

## Arsitektur

```
src/
├── app/
│   ├── (auth)/              # /login, /signup
│   ├── (app)/               # halaman yang wajib login: dashboard, board, applications, profile, settings
│   ├── auth/google/         # route handler login Google (redirect + callback)
│   └── page.tsx             # landing page
├── actions/                 # Server Actions, satu-satunya jalur mutasi data
├── components/              # komponen UI (board, form, avatar, ...)
│   └── landing/             # komponen khusus landing page
├── i18n/                    # kamus EN/ID dan helper bahasa
├── lib/
│   ├── domain.ts            # logika bisnis murni: statistik, follow-up, urutan kartu
│   ├── validation.ts        # schema Zod untuk semua input
│   ├── plans.ts             # paket akun dan batasnya
│   ├── job-sources.ts       # pengenalan job board dari URL lowongan
│   ├── token.ts             # tanda tangan dan verifikasi JWT sesi
│   ├── session.ts           # baca/tulis cookie sesi
│   ├── google-oauth.ts      # OAuth Google + PKCE, verifikasi ID token
│   ├── dal.ts               # Data Access Layer: sesi → user, cek kepemilikan data
│   └── db.ts                # Prisma client
└── proxy.ts                 # redirect cepat berbasis cookie (Next.js 16 Proxy)
prisma/
├── schema.prisma            # User, Application, Activity
├── migrations/
└── seed.ts                  # data demo
```

### Keputusan desain

- **Logika bisnis terpisah dari framework.** `lib/domain.ts` tidak mengimpor Next.js maupun Prisma sehingga bisa di-unit-test langsung. Fungsi `moveCard` dipakai di browser untuk update optimistis dan di server di dalam transaksi database, sehingga urutan kartu di layar selalu sama dengan yang tersimpan.
- **Otorisasi berlapis.** `proxy.ts` hanya melakukan redirect cepat berdasarkan cookie. Pemeriksaan sebenarnya ada di Data Access Layer (`requireUser`, `assertOwned`). Setiap query difilter dengan `userId`, sehingga data milik pengguna lain menghasilkan 404.
- **Validasi di server.** Semua input diparse dengan Zod di Server Action. Link lowongan dibatasi ke `http(s)` untuk mencegah link `javascript:`. Saat validasi gagal, nilai yang sudah diketik dikembalikan ke form.
- **Tidak membocorkan akun.** Email yang tidak terdaftar dan password yang salah menghasilkan pesan yang sama.
- **Render dinamis per request.** Hampir semua halaman bergantung pada sesi pengguna, sehingga Cache Components dimatikan demi kesederhanaan tanpa mengorbankan kecepatan.

## Testing

```bash
npm test
```

Unit test mencakup:

- Statistik dashboard dan pengelompokan per minggu
- Aturan follow-up
- Pemindahan dan pengurutan kartu board (antar kolom, dalam kolom yang sama, index di luar batas)
- Validasi form (field kosong, konversi angka/tanggal, rentang gaji, link `javascript:`)
- Token sesi (round-trip, secret salah, token kedaluwarsa atau dimodifikasi, secret lemah)
- Login Google (URL otorisasi dengan state/nonce/PKCE, cookie transaksi, redirect URI)
- Pengenalan sumber lowongan, paket akun, dan kelengkapan kamus EN/ID

Setiap push ke `main` dan setiap pull request menjalankan lint, typecheck, test, migrasi, dan build di GitHub Actions dengan PostgreSQL 17.

## Roadmap

- [ ] Test end-to-end dengan Playwright untuk alur login → board → detail
- [ ] Pengingat interview lewat email
- [ ] Import lowongan langsung dari URL
- [ ] Pembayaran untuk paket Plus dan Pro
