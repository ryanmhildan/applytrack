# Catatan rilis dan rencana ke depan

Status per 13 Desember 2026. Perbarui file ini setiap kali ada yang selesai.

## Status sekarang

- Produksi: https://applytrack-eosin.vercel.app (Vercel Hobby, Prisma Postgres, region `sin1`).
- Akun demo **public**: landing page menawarkan `demo@applytrack.dev` / `demo1234`. Diatur oleh env `DEMO_MODE` (lihat README).
- JobFinder tampil **Segera hadir**. Diatur oleh `JOBFINDER_READY` di `src/lib/features.ts`.
- Email (verifikasi, lupa password, ganti email, pengingat harian) **belum jalan di produksi**, karena belum ada domain sendiri untuk Resend.
- Login Google sudah dikonfigurasi. Selama aplikasi OAuth di Google Cloud masih berstatus *Testing*, hanya akun test user yang bisa masuk; status ini belum dicek.

## Environment variables di Vercel

| Variable | Status | Catatan |
| --- | --- | --- |
| `DATABASE_URL`, `POSTGRES_URL`, `PRISMA_DATABASE_URL`, `DATABASE_URL_POOLED` | Ada | Dari integrasi Prisma Postgres. Production dan Preview memakai **database yang sama**. |
| `SESSION_SECRET`, `CRON_SECRET` | Ada | Production dan Preview. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GEMINI_API_KEY` | Ada | Production saja. |
| `DEMO_PASSWORD` | Ada | Production saja. Hanya dipakai saat `DEMO_MODE=private`. |
| `DEMO_MODE` | Belum | Kosong berarti `public`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Belum | Butuh domain sendiri. |
| `APP_URL` | Belum | Opsional di Vercel; isi setelah punya domain. |

## Sebelum rilis publik (butuh modal)

1. **Beli domain.** Hasil cek 13 Des 2026: `atra.id`, `getatra.app`, `atrajobs.com` masih belum terdaftar. `atra.com`, `atra.app`, `atra.io` sudah dipakai.
   - `atra.id`: registrar resmi PANDI (Domainesia, Rumahweb, IDCloudHost, Hostinger ID), wajib KTP.
   - `getatra.app`: bisa dibeli langsung di Vercel → Domains.
2. **Hubungkan domain ke Vercel:** Settings → Domains. Kalau beli di luar Vercel, arahkan nameserver ke `ns1.vercel-dns.com` dan `ns2.vercel-dns.com`.
3. **Resend:** daftar, tambahkan domain, masukkan record DNS (SPF, DKIM, MX) di Vercel → Domains → DNS, tunggu Verified, lalu buat API key (Sending access, khusus domain itu).
4. **Isi env di Vercel (Production):** `RESEND_API_KEY`, `EMAIL_FROM` = `Atra <noreply@domainmu>`, `APP_URL` = `https://domainmu`. Redeploy.
5. **Google Cloud:** tambahkan redirect URI `https://domainmu/auth/google/callback`, lalu ubah aplikasi OAuth dari *Testing* ke *In production*.
6. **Tes:** daftar akun baru (email verifikasi harus masuk), lupa password, dan kirim email tes pengingat dari Pengaturan.
7. **Demo jadi private (kalau mau):** set `DEMO_MODE=private` di Production **dan** Preview, pastikan `DEMO_PASSWORD` juga ada di keduanya (Preview memakai database yang sama, jadi build preview tanpa password akan menghapus akun demo). Redeploy.

## Disarankan

- Aktifkan 2FA di akun Vercel.
- Halaman Kebijakan Privasi dan Syarat Layanan (aplikasi menyimpan data pribadi dan CV).
- Cek kuota Gemini (gratis terbatas) sebelum pengguna banyak.
- Backup database berkala dan pantau log error (Vercel → Logs).
- Pastikan function berjalan di `sin1` (dekat pengguna Indonesia), sesuai `vercel.json`.
- Vercel menandai Cron Jobs sebagai *legacy*; nanti pertimbangkan pindah ke *Schedules*.
- Abaikan rekomendasi berbayar Vercel (Concurrent Builds, Skew Protection).

## JobFinder dengan lowongan asli

Sekarang JobFinder memakai katalog contoh (`src/lib/jobfinder.ts`) dan disembunyikan. Rencana:

- Sumber yang boleh dipakai: **Careerjet** (API partner, ada Indonesia), **Remotive** dan **Arbeitnow** (API publik lowongan remote).
- Adzuna tidak mendukung Indonesia.
- **Jangan scraping** JobStreet, Glints, atau LinkedIn: melanggar syarat layanan mereka.
- Setelah sumber asli tersambung dan dites, ubah `JOBFINDER_READY` menjadi `true`, lalu perbarui test e2e di `e2e/jobfinder.spec.ts`.

## Lain-lain

- Prisma 8 sudah tersedia (log build menyarankan upgrade). Upgrade mayor, lakukan di branch terpisah dengan panduan resmi.
