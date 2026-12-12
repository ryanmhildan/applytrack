<div align="center">

[English](README.md) · **Bahasa Indonesia**

<img src="public/brand/atra-icon.svg" alt="" width="72" />

# Atra

**Lacak setiap lamaran kerja, dari lowongan pertama sampai offer.**

Board Kanban, timeline aktivitas, dashboard insight, dan surat lamaran yang ditulis AI dari CV-mu, dalam satu aplikasi web yang rapi.

[![CI](https://github.com/ryanmhildan/applytrack/actions/workflows/ci.yml/badge.svg)](https://github.com/ryanmhildan/applytrack/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_7-4169E1?logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

[Tangkapan layar](#tangkapan-layar) · [Fitur](#fitur) · [Tech stack](#tech-stack) · [Memulai](#memulai) · [Arsitektur](#arsitektur) · [Testing](#testing) · [Design system](DESIGN.md)

<br />

<img src="docs/screenshots/dashboard-id.png" alt="Dashboard Atra: kalender aktivitas, KPI lamaran, grafik per minggu, pipeline, interview mendatang, dan pengingat follow-up" width="900" />

</div>

---

## Tentang

Atra menggantikan spreadsheet lamaran kerja yang berantakan. Setiap lamaran menjadi kartu di board Kanban, setiap perubahan tercatat otomatis di timeline, dan dashboard menunjukkan seberapa efektif proses melamarmu: berapa yang dibalas, berapa yang lanjut ke interview, dan mana yang perlu di-follow-up. Saat siap melamar, Atra membaca deskripsi lowongan dari link-nya dan menulis draf surat lamaran dengan Google Gemini dari CV yang kamu pilih, sementara analisis CV dan JobFinder membantu menemukan posisi yang cocok dengan skill-mu.

> **Coba langsung.** Setelah `npm run setup`, masuk dengan akun demo `demo@applytrack.dev` / `demo1234`. Akun demo berpaket Plus dan sudah berisi 23 lamaran serta 2 versi CV, jadi semua fitur langsung terlihat.

## Tangkapan layar

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/board-id.png" alt="Board Kanban dengan lima kolom status" /></td>
    <td width="50%"><img src="docs/screenshots/application-id.png" alt="Detail lamaran: tab Aktivitas dengan form jadwal interview dan catatan di samping timeline" /></td>
  </tr>
  <tr>
    <td align="center"><b>Board Kanban</b>: geser kartu antar status, lengkap dengan logo sumber lowongan.</td>
    <td align="center"><b>Detail lamaran</b>: tab Aktivitas, Detail, dan Surat lamaran.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/cover-letter-id.png" alt="Tab Surat lamaran: pilihan CV dan bahasa, deskripsi lowongan, dan surat yang ditulis Gemini" /></td>
    <td><img src="docs/screenshots/import-id.png" alt="Form lamaran baru yang terisi dari halaman JobStreet yang ditempel" /></td>
  </tr>
  <tr>
    <td align="center"><b>Surat lamaran AI</b>: Gemini menulis draf dari CV dan deskripsi lowongan, lalu bisa diedit, disalin, atau diunduh.</td>
    <td align="center"><b>Impor lowongan</b>: tempel link, atau salin-tempel halaman JobStreet, lalu form terisi sendiri.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/insights-id.png" alt="Response rate, interview rate, dan offer per job board" /></td>
    <td><img src="docs/screenshots/resumes-id.png" alt="Halaman CV dengan response rate per versi CV" /></td>
  </tr>
  <tr>
    <td align="center"><b>Insight per job board</b>: sumber mana yang paling sering membalas.</td>
    <td align="center"><b>Versi CV</b>: simpan PDF tiap versi, pilih per lamaran, dan bandingkan response rate-nya.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/reminder-email-id.png" alt="Contoh email pengingat harian" /></td>
    <td><img src="docs/screenshots/settings-id.png" alt="Halaman Pengaturan: pengingat follow-up, zona waktu, pengingat email, dan alamat email" /></td>
  </tr>
  <tr>
    <td align="center"><b>Pengingat email harian</b>: interview hari ini dan besok, serta follow-up yang jatuh tempo.</td>
    <td align="center"><b>Pengaturan</b>: pengingat follow-up, zona waktu, dan pengingat email; di bawahnya ganti email, password, dan keluar dari semua perangkat.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/jobs-id.png" alt="JobFinder: daftar lowongan dengan filter dan skor kecocokan skill CV" /></td>
    <td><img src="docs/screenshots/resume-analyzer-id.png" alt="Analisis CV: skill yang terbaca dan posisi yang cocok" /></td>
  </tr>
  <tr>
    <td align="center"><b>JobFinder</b>: saring lowongan contoh per lokasi, gaji, dan level, lengkap dengan skor kecocokan CV.</td>
    <td align="center"><b>Analisis CV</b>: baca skill dari PDF, dengan email dan nomor HP disensor.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/board-palette-id.png" alt="Palet pencarian board yang terbuka setelah menekan garis miring" /></td>
    <td><img src="docs/screenshots/dashboard-dark-id.png" alt="Dashboard dalam mode gelap" /></td>
  </tr>
  <tr>
    <td align="center"><b>Palet perintah board</b>: tekan <kbd>/</kbd> atau <kbd>Ctrl</kbd>+<kbd>K</kbd>, lalu pilih perusahaan, posisi, sumber, atau lokasi.</td>
    <td align="center"><b>Mode gelap</b>, tersedia di semua halaman.</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/landing-id.png" alt="Landing page Atra" /></td>
    <td><img src="docs/screenshots/login-id.png" alt="Halaman masuk dengan logo job board yang mengorbit" /></td>
  </tr>
  <tr>
    <td align="center"><b>Landing page</b> dengan pratinjau produk interaktif.</td>
    <td align="center"><b>Halaman masuk</b>: email/password atau Google.</td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/dashboard-mobile-id.png" alt="Dashboard di ponsel" width="260" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/board-mobile-id.png" alt="Board di ponsel dengan tab status" width="260" />
</p>
<p align="center"><b>Di ponsel</b>, menu pindah ke tab bar di bawah layar, dan board berubah menjadi tab status sehingga tidak perlu menggeser layar ke samping.</p>

## Fitur

### Mengelola lamaran

- **Board Kanban** dengan lima kolom: Wishlist → Applied → Interview → Offer / Rejected. Kartu bisa digeser antar kolom dan diurutkan ulang, dengan update optimistis dan rollback otomatis bila server gagal.
- **Board ramah ponsel.** Di layar kecil, kolom diganti tab status beserta jumlahnya. Kartu dipindah dengan tombol *Pindah ke tahap berikutnya* atau lewat bottom sheet berisi semua status, karena drag & drop tidak berjalan di layar sentuh.
- **Impor dari link lowongan.** Tempel link LinkedIn, Glints, Kalibrr, atau job board lain, lalu perusahaan, posisi, lokasi, dan gaji terisi otomatis dari data terstruktur halamannya (`JobPosting` schema.org), dengan judul halaman sebagai cadangan. Deskripsi lowongannya ikut dibaca (HTML diubah menjadi teks, butir daftar menjadi "- …") dan disimpan di lamaran untuk menulis surat lamaran; dari halaman JobStreet yang disalin-tempel, teks iklan di antara tombol lamar dan bagian akhir halaman ikut diambil. Permintaan ke URL pengguna dilindungi dari SSRF: hanya alamat publik yang boleh diakses, termasuk setelah redirect dan saat koneksi dibuat.
- **Salin-tempel halaman JobStreet.** JobStreet tidak bisa dibaca dari link, jadi pengguna cukup menekan Ctrl+A lalu Ctrl+C di halaman lowongannya dan menempelkannya di kotak impor. Posisi, perusahaan, lokasi, gaji, dan teks iklannya dibaca dari teks itu langsung di browser.
- **Bookmarklet "Simpan ke Atra"** (opsional) untuk situs yang memblokir impor dari server, seperti JobStreet. Bookmarklet membaca halaman lowongan yang sedang dibuka di browser pengguna, lalu membuka form lamaran baru yang sudah terisi. Bila pengguna belum login, mereka kembali ke form itu setelah login (`?next=` yang dibatasi ke path di situs sendiri).
- **Versi CV per lamaran.** Unggah CV dalam PDF (maks. 2 MB) di halaman *CV*, lalu pilih CV yang dikirim di setiap lamaran. CV itu bisa diunduh lagi dari halaman detail lamaran. Hanya file berawalan tanda tangan `%PDF-` yang diterima, dan unduhan dikirim sebagai lampiran dengan CSP `sandbox` supaya file tidak pernah dirender di domain aplikasi. Free menyimpan 2 CV, Plus 10, Pro tanpa batas.
- **CV mana yang membawamu ke interview.** Halaman CV membandingkan setiap versi CV dengan semua lamaran yang sudah dikirim: tahapan per CV (offer, interview, ditolak, belum ada kabar), interview rate, response rate, jumlah offer, dan median berapa hari sampai perusahaan membalas, dihitung dari timeline aktivitas. CV dengan kurang dari 5 lamaran terkirim ditandai "data masih sedikit" dan tidak ikut dibandingkan. Semua paket melihat satu kalimat insight tentang CV terbaik; rinciannya untuk Plus dan Pro.
- **Impor dan ekspor CSV.** Pindahkan spreadsheet lamaran yang sudah ada ke Atra: unggah CSV dari Excel atau Google Sheets, lalu lihat pratinjaunya sebelum disimpan. Kolom dikenali otomatis dalam bahasa Indonesia atau Inggris (Perusahaan/Company, Posisi/Role, Tanggal lamar, Gaji, Catatan, …), begitu juga status ("dilamar", "wawancara", "ditolak"), tanggal (20/11/2026, 2026-11-20, serial Excel), dan gaji ("15-22 jt", "Rp 15.000.000"). Pemisah koma, titik koma, atau tab sama-sama terbaca, dan nilai yang tidak terbaca dibuang dengan peringatan. Lamaran yang sudah ada dilewati, dan batas paket tetap berlaku. Ekspor menghasilkan CSV UTF-8 yang bisa diimpor kembali tanpa perubahan, dengan sel yang diawali `=`, `+`, `-`, atau `@` dinetralkan supaya tidak dijalankan sebagai rumus (*CSV injection*).
- **Logo sumber lowongan.** Link dari LinkedIn, JobStreet, Glints, Indeed, dan 11 job board lain dikenali, lalu logonya ditampilkan di kartu.
- **Detail lamaran** dalam tiga tab: *Aktivitas* (catat jadwal interview dan catatan di samping timeline, dibuka pertama karena paling sering dipakai), *Detail* (gaji dalam rupiah, link lowongan, status, CV yang dikirim, dan hapus lamaran), serta *Surat lamaran*. Tab yang dipilih tersimpan di alamat (`?tab=details`), bisa dipindah dengan tombol panah, dan isian yang belum disimpan tidak hilang saat berpindah tab. Status otomatis pindah ke *Interview* saat interview dijadwalkan.
- **Kalender interview.** Tampilan bulanan semua jadwal interview beserta agenda bulan itu. Setiap interview bisa ditambahkan ke Google Calendar dengan satu klik atau diunduh sebagai file `.ics` (Outlook, Apple Calendar). Semua interview mendatang juga bisa diekspor sekaligus.
- **Zona waktu per pengguna.** Zona waktu dideteksi otomatis dari browser (WIB, WITA, WIT, atau zona mana pun di dunia) dan bisa diganti di Pengaturan. Jam interview di form, dashboard, kalender, dan email pengingat, termasuk arti "hari ini" dan "besok", mengikuti zona itu, sementara database tetap menyimpan UTC. Akun demo bersama dikunci di WIB.
- **Timeline aktivitas.** Lamaran dibuat, status berubah, catatan ditambah, interview dijadwalkan: semuanya tercatat.
- **Pencarian dan palet perintah di board.** Tekan `/` atau `Ctrl`+`K` untuk membuka kotak pencarian beserta saran perusahaan, posisi, sumber, dan lokasi dari kartu yang ada.
- **Tombol kembali yang mengikuti asal halaman.** Form lamaran baru kembali ke halaman tempat pengguna datang (`?from=/dashboard`, `/jobs`, `/calendar`, …), dengan path yang dibatasi ke situs sendiri.

### JobFinder, analisis CV, dan surat lamaran

- **JobFinder** (`/jobs`, Plus dan Pro; menampilkan *Segera hadir* sampai lowongan asli tersedia, diatur oleh `JOBFINDER_READY` di [`src/lib/features.ts`](src/lib/features.ts)): katalog lowongan contoh yang bisa disaring berdasarkan kata kunci, 38 provinsi, jenis pekerjaan, rentang gaji, level pengalaman, dan platform (JobStreet, Glints, LinkedIn, Indeed). Setiap lowongan diberi skor kecocokan skill terhadap CV yang dipilih, dan bisa disimpan ke board sebagai *Wishlist* atau *Applied* dengan satu klik tanpa menduplikasi lamaran yang sudah ada. Katalog yang sama tersedia (terlipat) di bawah form lamaran baru untuk mengisi form secara otomatis. Katalog ini **data contoh** yang ditulis di [`src/lib/jobfinder.ts`](src/lib/jobfinder.ts), dan halamannya mengatakan begitu: nama perusahaannya fiktif, gajinya perkiraan, dan tidak ada tanggal posting. Setiap kartu menautkan ke pencarian posisi yang sama di JobStreet, Glints, LinkedIn, atau Indeed, supaya pengguna bisa menemukan lowongan asli lalu menambahkannya lewat impor link.
- **Analisis CV** di halaman *CV* (Plus dan Pro): pilih CV tersimpan atau tarik-lepas PDF baru, lalu skill, ringkasan, dan posisi yang cocok dibaca dari isinya. Teks PDF dibaca dengan [PDF.js](https://mozilla.github.io/pdf.js/) (lewat `unpdf`), jadi PDF terkompresi dari Word, Google Docs, dan Canva ikut terbaca. CV hasil scan yang hanya berisi gambar diberi tahu apa adanya, tanpa skill tebakan. Hasilnya disimpan di database saat CV diunggah atau dianalisis, sehingga halaman CV dan JobFinder tidak perlu memuat ulang file PDF. File dicek dulu di browser (tanda tangan `%PDF-` dan batas 2 MB) sebelum diunggah. Analisis hanya berjalan setelah pengguna menyetujui pemrosesan, dan email serta nomor HP disensor sebelum teks diproses. Bila Gemini aktif, teks persetujuannya menyebut bahwa teks CV dikirim ke Google. PDF yang diunggah di sini hanya disimpan ke daftar CV kalau pengguna mencentang pilihannya (dan batas paket masih cukup); selain itu file hanya dianalisis. Bila `GEMINI_API_KEY` diisi, teks yang sudah disensor dikirim ke Google Gemini; tanpa itu, skill dicocokkan secara lokal.
- **Surat lamaran dengan AI** di halaman detail lamaran (Free 3 surat per bulan, Plus dan Pro tanpa batas bulanan): pilih CV untuk lamaran itu, bahasa surat (Indonesia atau Inggris), dan boleh tempel deskripsi lowongannya. Gemini membaca teks CV (email dan nomor HP disensor dulu) lalu menulis surat 250–350 kata yang hanya memakai fakta dari CV, tanpa mengarang pengalaman atau angka. Surat disimpan per lamaran dan bisa diedit, disalin, atau diunduh sebagai `.txt`. CV yang dipilih ikut dipasang ke lamaran tersebut. CV baru bisa diunggah langsung dari tab itu ("+ Unggah CV baru" di samping pilihan CV) dan langsung terpilih, tanpa pindah ke halaman CV; kalau daftar CV paket sudah penuh, tautannya diganti keterangan dan tautan ke halaman CV. Surat hanya ditulis setelah pengguna menyetujui pengiriman CV ke Google, dan dibatasi 15 surat per jam per akun supaya kuota Gemini tidak dihabiskan satu akun. Jatah Free dihitung per bulan kalender WIB, diambil secara atomik (dua permintaan bersamaan tidak bisa melewati batas), dan dikembalikan bila Gemini gagal menulis. Kartu menampilkan sisa jatah; saat habis, kartu menyebut tanggal jatah bertambah lagi. Kotak deskripsi lowongan terisi sendiri dari deskripsi yang tersimpan saat impor; untuk lamaran yang punya link tapi belum punya deskripsi, tombol "Ambil dari link lowongan" membacanya lewat jalur impor yang sama (perlindungan SSRF dan batas impor ikut berlaku), dan JobStreet yang memblokir pembacaan dari server diberi petunjuk untuk menempel iklannya. Fitur ini butuh `GEMINI_API_KEY`; tanpa itu, kartunya menjelaskan bahwa penulisan dengan AI belum aktif.

### Insight

- **Dashboard:** kalender aktivitas beberapa bulan terakhir (satu kotak per hari, makin terang makin sibuk) di samping jumlah lamaran minggu ini dan interview, lalu total lamaran, *response rate*, *interview rate*, jumlah offer, grafik lamaran per minggu, dan distribusi pipeline.
- **Job board yang paling sering membalas:** response rate, interview rate, dan offer per sumber lowongan (LinkedIn, Glints, JobStreet, referral, website perusahaan, dan lainnya), dikenali dari isian sumber atau link lowongan. Sumber dengan kurang dari 5 lamaran terkirim ditandai "data masih sedikit" dan tidak dibandingkan. Semua paket melihat satu kalimat insight tentang sumber terbaik; tabel lengkapnya untuk Plus dan Pro.
- **Interview mendatang** dan **pengingat follow-up** untuk lamaran *Applied* yang belum ada kabar (default 14 hari, bisa diatur per akun).
- **Pengingat email harian** sekitar pukul 07.00 WIB: interview hari ini dan besok, serta lamaran yang baru jatuh tempo follow-up (lalu diulang seminggu sekali, bukan setiap hari). Email hanya dikirim kalau ada yang perlu diingatkan, dalam bahasa yang dipakai pengguna, dengan link berhenti langganan satu klik. Bisa dimatikan atau dites dari Pengaturan. Pengingat hanya dikirim ke alamat yang sudah diverifikasi. Pengingat WhatsApp untuk Plus dan Pro menyusul.

### Akun dan keamanan

- **Autentikasi** dengan email dan password (bcrypt) atau **Google** (OAuth + PKCE), menggunakan sesi JWT di cookie `httpOnly`.
- **Pembatasan percobaan login.** Setelah 5 kali gagal, email dikunci selama 15 menit. Ada juga batas 20 kali gagal per alamat IP. Password salah saat mengganti password atau email di Pengaturan ikut dihitung, jadi menebak password lewat Pengaturan tidak lebih mudah daripada lewat halaman masuk. Penghitungnya disimpan di database, jadi tetap berlaku di banyak instance server.
- **Cek password bocor** lewat [Have I Been Pwned](https://haveibeenpwned.com/Passwords) saat daftar dan ganti password. Hanya 5 karakter awal hash SHA-1 yang dikirim (*k-anonymity*). Jika layanan tidak bisa dihubungi, pendaftaran tetap jalan.
- **Lupa password.** Link reset dikirim lewat email, berlaku 30 menit dan hanya sekali pakai. Jawaban formulirnya sama untuk email terdaftar maupun tidak, jadi tidak bisa dipakai untuk mengecek siapa yang punya akun. Permintaan dibatasi 3 kali per email dan 10 kali per alamat IP dalam 15 menit. Setelah password baru disimpan, pengguna langsung masuk dan semua sesi lain berakhir.
- **Verifikasi email.** Setelah daftar, link verifikasi (berlaku 24 jam) dikirim ke email. Akun langsung bisa dipakai; banner di atas aplikasi mengingatkan sampai email terverifikasi, dan link bisa dikirim ulang sekali per menit. Database hanya menyimpan hash SHA-256 dari setiap token. Link di email memakai `APP_URL` (atau domain produksi Vercel), bukan header request, supaya tidak bisa dibelokkan ke situs lain.
- **Akun Google digabung dengan aman.** Login Google ke email yang sudah punya akun password akan menggabungkan keduanya. Kalau email akun password itu belum pernah diverifikasi, password-nya dihapus dan semua sesinya diakhiri, karena bisa saja dibuat orang lain yang mendaftar memakai email tersebut.
- **Ganti email dari Pengaturan.** Email baru hanya dipakai setelah link konfirmasi yang dikirim ke alamat itu dibuka (berlaku 60 menit, sekali pakai). Akun yang punya password harus memasukkan password saat ini, dan tebakan yang salah ikut dihitung dalam batas percobaan login. Selama menunggu, perubahan bisa dibatalkan. Setelah diganti, alamat lama menerima pemberitahuan, dan link reset atau verifikasi yang dikirim ke sana tidak berlaku lagi.
- **Keluar dari semua perangkat.** Setiap token sesi membawa versi sesi pengguna. Menaikkan versi itu, lewat tombol di Pengaturan atau saat ganti password, langsung membatalkan semua sesi lama.
- **Profil dan pengaturan:** foto profil (dipotong 256×256 dan di-encode ulang ke WebP dengan `sharp`, atau memakai foto Google), ganti nama, ganti email, buat atau ganti password, dan hapus akun.
- **Paket Free / Plus / Pro** dengan batas 30 / 200 / tanpa batas lamaran dan 3 / tanpa batas / tanpa batas surat lamaran AI per bulan, ditampilkan di landing page dengan pilihan tagihan bulanan atau tahunan (hemat 20%). Harga dan batas diatur di [`src/lib/plans.ts`](src/lib/plans.ts). Setiap paket punya halaman sendiri (`/plans`) yang merinci isinya. Pembayaran belum tersedia, jadi paket diganti di mode development atau dengan `npm run db:set-plan`.

### Pengalaman pengguna

- **Bahasa Inggris dan Indonesia**, serta **mode terang dan gelap**. Pilihan disimpan di cookie supaya server langsung merender bahasa dan tema yang tepat tanpa kedipan. Tanpa pilihan, tema mengikuti pengaturan sistem.
- **Animasi yang terukur:** count-up KPI, grafik yang tumbuh, logo job board yang mengorbit di halaman masuk, latar interaktif yang mengikuti kursor, dan footer *curtain reveal*. Semuanya berhenti saat pengguna mengaktifkan *reduce motion*.
- **Navigasi melayang.** Di desktop, menu berada di header berbentuk pil yang selalu terlihat dan sedikit lebih tegas saat halaman di-scroll. Di ponsel, menu pindah ke tab bar di bawah layar supaya mudah dijangkau dengan satu tangan.
- **Responsif** dari ponsel sampai desktop, tanpa scroll horizontal di ponsel.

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
| PDF | [`unpdf`](https://github.com/unjs/unpdf) (PDF.js) untuk membaca teks CV |
| AI (opsional) | [Google Gemini API](https://ai.google.dev) untuk analisis CV dan menulis surat lamaran |
| Testing | [Vitest](https://vitest.dev) untuk unit test, [Playwright](https://playwright.dev) untuk test end-to-end |
| CI | GitHub Actions: lint, typecheck, unit test, migrasi, build, dan test end-to-end |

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
| `APP_URL` | | URL publik aplikasi, misalnya `https://applytrack.example.com`. Dipakai untuk link di email (pengingat, reset password, verifikasi, ganti email). Di Vercel, domain produksi dipakai bila ini kosong; di server lain wajib diisi di produksi. |
| `RESEND_API_KEY` | | API key [Resend](https://resend.com) untuk semua email: pengingat harian, lupa password, verifikasi email, dan ganti email. Tanpa ini, email dicetak ke log server saat development; di produksi email-email itu gagal terkirim, jadi isi sebelum aplikasi dipakai orang lain. |
| `EMAIL_FROM` | | Alamat pengirim di domain yang sudah diverifikasi di Resend. |
| `CRON_SECRET` | | Rahasia untuk memanggil `/api/cron/reminders`. |
| `GEMINI_API_KEY` | | API key [Google AI Studio](https://aistudio.google.com/apikey) untuk analisis CV dan surat lamaran. Tanpa ini, skill dicocokkan secara lokal dan surat lamaran tidak tersedia. |
| `DEMO_MODE` | | Siapa yang bisa memakai akun demo `demo@applytrack.dev`. `public` (default): landing page menawarkannya dengan password `demo1234`. `private`: hanya `DEMO_PASSWORD` yang bisa membukanya dan landing page menyembunyikannya. `off`: tidak ada akun demo. Setiap deploy dan cron harian `/api/cron/demo` membangun ulang akun itu sesuai mode ini. |
| `DEMO_PASSWORD` | | Hanya dibaca saat `DEMO_MODE=private`: rahasia panjang supaya hanya kamu yang bisa masuk ke demo untuk testing. Tanpa ini, demo private tidak punya akun. Demo public tidak pernah memakainya. |
| `GEMINI_MODEL` | | Model Gemini yang dipakai. Default `gemini-3.5-flash-lite`. Bila Gemini gagal (key ditolak, model tidak ada, kuota habis), alasannya tampil di hasil analisis atau di kartu surat lamaran, dan tercatat di log server dengan awalan `[gemini]`. |

Membuat `SESSION_SECRET` acak:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Email (Resend)

1. Buat akun di [Resend](https://resend.com), verifikasi domain pengirim, lalu isi `RESEND_API_KEY`, `EMAIL_FROM`, dan `APP_URL`. Ini dibutuhkan untuk email akun (lupa password, verifikasi, ganti email) maupun pengingat.
2. Untuk pengingat harian, isi juga `CRON_SECRET` dengan string acak, lalu panggil route ini sekali sehari pukul 00.00 UTC (07.00 WIB). Di Vercel, `vercel.json` sudah menjadwalkannya; di server lain, pakai cron:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://applytrack.example.com/api/cron/reminders
```

Setiap pengguna ditandai untuk tanggal hari itu sebelum email dikirim, jadi pemanggilan ganda tidak mengirim dua kali.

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
| `npm run test:watch` | Unit test dalam mode watch |
| `npm run test:e2e` | Test end-to-end dengan Playwright (lihat [Testing](#testing)) |
| `npm run typecheck` | Pemeriksaan tipe TypeScript |
| `npm run lint` | ESLint |
| `npm run setup` | Migrasi database dan isi data demo |
| `npm run db:migrate` | Membuat atau menjalankan migrasi Prisma |
| `npm run db:seed` | Reset akun demo beserta datanya |
| `npm run db:seed-account -- <email>` | Mengisi akun yang sudah ada dengan data lamaran contoh |
| `npm run vercel-build` | Dipakai Vercel saat deploy: menjalankan migrasi, me-reset akun demo ke data contoh, lalu build. Akun lain tidak tersentuh. |
| `npm run db:set-plan -- <email> <FREE|PLUS|PRO>` | Mengganti paket sebuah akun selama pembayaran belum ada. Memakai `DATABASE_URL`, jadi arahkan ke database produksi untuk mengubah akun di situs live. |

## Arsitektur

```
src/
├── app/
│   ├── (auth)/              # /login, /signup, /forgot-password, /reset-password, /email-verified
│   ├── (app)/               # halaman yang wajib login: dashboard, board, jobs, calendar, resumes, applications, plans, profile, settings
│   ├── auth/google/         # route handler login Google (redirect + callback)
│   ├── verify-email/        # route handler link verifikasi email
│   ├── confirm-email-change/ # route handler link konfirmasi email baru
│   └── page.tsx             # landing page
├── actions/                 # Server Actions, satu-satunya jalur mutasi data
├── components/              # komponen UI (board, form, avatar, ...)
│   └── landing/             # komponen khusus landing page
├── i18n/                    # kamus EN/ID dan helper bahasa
├── lib/
│   ├── domain.ts            # logika bisnis murni: statistik, follow-up, urutan kartu
│   ├── validation.ts        # schema Zod untuk semua input
│   ├── plans.ts             # paket akun dan batasnya
│   ├── source-insights.ts   # statistik per job board (murni, mudah dites)
│   ├── resumes.ts           # validasi PDF, nama unduhan, statistik per CV
│   ├── jobfinder.ts         # katalog lowongan contoh, filter, skill dari teks CV, sensor data pribadi
│   ├── pdf-text.ts          # baca teks PDF (PDF.js lewat unpdf)
│   ├── base64-polyfill.ts   # base64 Uint8Array sesuai spesifikasi, dipasang sebelum PDF.js (lihat Keputusan desain)
│   ├── gemini.ts            # satu panggilan ke Google Gemini, dipakai analisis CV dan surat lamaran
│   ├── cover-letter.ts      # prompt surat lamaran dan pembersihan hasilnya (murni, mudah dites)
│   ├── resume-profile.ts    # simpan dan ambil hasil analisis per CV
│   ├── activity-heatmap.ts  # kalender aktivitas dashboard (murni, mudah dites)
│   ├── calendar.ts          # kalender interview, file .ics, dan link Google Calendar (murni, mudah dites)
│   ├── interviews.ts        # ambil jadwal interview untuk kalender dan ekspor .ics
│   ├── time-zone.ts         # jam dan tanggal di zona waktu pengguna (murni, mudah dites)
│   ├── csv.ts               # baca dan tulis CSV (RFC 4180)
│   ├── application-csv.ts   # impor dan ekspor lamaran lewat CSV: kenali kolom, rapikan nilai
│   ├── job-sources.ts       # pengenalan job board dari URL lowongan
│   ├── job-import.ts        # baca detail dan deskripsi lowongan dari HTML (JSON-LD, og:title) atau teks tempelan
│   ├── job-fetch.ts         # ambil halaman lowongan dengan aman (anti-SSRF, retry)
│   ├── net.ts               # cek alamat privat/lokal
│   ├── bookmarklet.ts       # kode bookmarklet Simpan ke Atra
│   ├── return-to.ts         # tujuan aman setelah login (?next=)
│   ├── token.ts             # JWT sesi dan link berhenti langganan
│   ├── auth-token.ts        # aturan link sekali pakai: token acak, hash, masa berlaku (murni, mudah dites)
│   ├── auth-token-store.ts  # simpan, cek, dan pakai token link di database
│   ├── auth-emails.ts       # isi email reset password, verifikasi, dan ganti email
│   ├── auth-mail.ts         # kirim email reset password, verifikasi, dan ganti email
│   ├── reminders.ts         # isi dan jadwal pengingat email (murni, mudah dites)
│   ├── reminder-run.ts      # kirim pengingat harian dan email tes
│   ├── mailer.ts            # kirim email lewat Resend
│   ├── session.ts           # baca/tulis cookie sesi
│   ├── rate-limit.ts        # aturan pembatasan login (murni, mudah dites)
│   ├── login-throttle.ts    # penyimpanan penghitung login gagal di database
│   ├── pwned.ts             # cek password bocor (Have I Been Pwned, k-anonymity)
│   ├── google-oauth.ts      # OAuth Google + PKCE, verifikasi ID token
│   ├── avatar.ts            # olah foto profil dengan sharp (256×256 WebP)
│   ├── avatar-url.ts        # alamat foto profil: unggahan, foto Google, atau tidak ada
│   ├── cron-auth.ts         # cek CRON_SECRET untuk route /api/cron
│   ├── demo.ts              # akun demo bersama dan aksi yang dikunci untuknya
│   ├── dal.ts               # Data Access Layer: sesi → user, cek kepemilikan data
│   └── db.ts                # Prisma client
└── proxy.ts                 # redirect cepat berbasis cookie (Next.js 16 Proxy)
prisma/
├── schema.prisma            # User, Avatar, Application, Activity, CoverLetter, Resume, ResumeFile, AuthToken, LoginThrottle
├── migrations/
├── seed.ts                  # reset akun demo (npm run db:seed)
├── demo-data.ts             # data lamaran dan CV contoh untuk akun demo
├── seed-account.ts          # isi akun yang sudah ada dengan data contoh
└── set-plan.ts              # ganti paket sebuah akun (npm run db:set-plan)
```

### Keputusan desain

- **Logika bisnis terpisah dari framework.** `lib/domain.ts` tidak mengimpor Next.js maupun Prisma sehingga bisa di-unit-test langsung. Fungsi `moveCard` dipakai di browser untuk update optimistis dan di server di dalam transaksi database, sehingga urutan kartu di layar selalu sama dengan yang tersimpan.
- **Otorisasi berlapis.** `proxy.ts` hanya melakukan redirect cepat berdasarkan cookie. Pemeriksaan sebenarnya ada di Data Access Layer (`requireUser`, `assertOwned`). Setiap query difilter dengan `userId`, sehingga data milik pengguna lain menghasilkan 404.
- **Validasi di server.** Semua input diparse dengan Zod di Server Action. Link lowongan dibatasi ke `http(s)` untuk mencegah link `javascript:`. Saat validasi gagal, nilai yang sudah diketik dikembalikan ke form.
- **Tidak membocorkan akun.** Email yang tidak terdaftar dan password yang salah menghasilkan pesan yang sama.
- **Sesi bisa dicabut tanpa tabel sesi.** JWT tetap *stateless*, tetapi DAL sudah membaca user di setiap request. Membandingkan `sessionVersion` di token dengan di database tidak menambah query, dan cukup untuk mencabut semua sesi sekaligus.
- **Polyfill base64 sendiri sebelum PDF.js.** PDF.js memasang `Uint8Array.fromBase64`/`toBase64` versinya sendiri yang mengabaikan opsi `base64url`, padahal `jose` memakai fungsi itu untuk memverifikasi token Google dan menandatangani sesi. `base64-polyfill.ts` dimuat lebih dulu dengan versi yang sesuai spesifikasi, dan ada unit test yang memastikan sesi tetap valid setelah PDF dibaca.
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
- Token sesi (round-trip, secret salah, token kedaluwarsa atau dimodifikasi, secret lemah, token lama tanpa versi)
- Link reset, verifikasi, dan ganti email (token acak, hanya hash yang disimpan, masa berlaku, jeda kirim ulang) dan isi email-nya (link di HTML dan teks, nama di-escape, pemberitahuan ke alamat lama tanpa tautan)
- Pembatasan login (batas gagal, durasi kunci, jendela waktu baru) dan cek password bocor (hanya prefix hash yang dikirim, fail-open)
- Login Google (URL otorisasi dengan state/nonce/PKCE, cookie transaksi, redirect URI)
- Impor lowongan (JSON-LD, judul halaman, konversi gaji, deskripsi lowongan dari HTML dan dari halaman JobStreet tempelan) dan pemblokiran alamat privat
- Pengenalan sumber lowongan, paket akun (termasuk jatah surat lamaran per bulan WIB), dan kelengkapan kamus EN/ID
- Salin-tempel halaman JobStreet, jadwal pengingat (hari WIB, follow-up mingguan), isi email dan link berhenti langganan
- Insight per job board, validasi file CV, nama unduhan yang aman, dan batas impor per akun
- Kalender aktivitas (minggu mulai Senin, zona waktu pengguna, streak terpanjang)
- JobFinder: filter lowongan, skor kecocokan skill, tautan pencarian per job board, dan sensor email serta nomor HP
- Surat lamaran: isi prompt (data lowongan, bahasa, larangan mengarang fakta, instruksi di CV diabaikan), pembersihan markdown dan placeholder, serta nama file unduhan yang aman
- Baca teks PDF terkompresi, CV tanpa teks tidak diberi skill tebakan, dan profil tersimpan yang rusak dianggap belum dianalisis

Test end-to-end (Playwright, memakai Chrome yang terpasang):

```bash
npm run test:e2e
```

Perintah ini menjalankan `next dev` di port 3100 bila belum ada server, lalu menguji alur nyata di browser:

- daftar, keluar, dan kembali ke halaman asal setelah masuk;
- lupa password: jawaban sama untuk email apa pun, link sekali pakai, dan password lama tidak berlaku lagi;
- verifikasi email: banner sampai link dibuka, jeda kirim ulang, dan link hanya sekali pakai;
- ganti email: password salah ditolak, email lama tetap dipakai sampai link dibuka, link hanya sekali pakai, perubahan bisa dibatalkan, lalu login memakai email baru;
- JobFinder: label lowongan contoh, tautan pencarian ke job board, dan simpan ke board tanpa link lowongan palsu;
- analisis CV: file unggahan hanya disimpan bila dicentang;
- surat lamaran: sisa jatah Free dan tampilan saat jatah habis (bila Gemini aktif), penjelasan bila Gemini belum aktif, lalu edit, simpan, dan unduh surat;
- unggah CV dari tab surat lamaran: CV baru langsung terpilih, dan batas CV paket Free tetap berlaku;
- password salah dan `?next=` ke situs luar;
- halaman terlindungi, route cron, dan link unsubscribe palsu;
- tambah, edit, dan validasi lamaran;
- pindah kartu di board ponsel;
- salin-tempel JobStreet (termasuk deskripsi lowongan yang ikut tersimpan) dan pemblokiran alamat internal;
- pengaturan dan email tes pengingat;
- insight job board versi Free;
- unggah, pasang, unduh, batas, dan hapus CV.

Setiap test memakai akun baru `e2e-…@example.test`, yang dihapus setelah test selesai.

Setiap push ke `main` dan setiap pull request menjalankan lint, typecheck, unit test, migrasi, build, dan test end-to-end di GitHub Actions dengan PostgreSQL 17.

## Roadmap

- [x] Lupa password dan verifikasi email
- [x] Ganti email dengan konfirmasi ke alamat baru
- [x] Surat lamaran dengan AI dari CV yang dipilih
- [ ] Unduh semua data akun (lamaran, catatan, CV)
- [ ] Pengingat lewat WhatsApp (Plus dan Pro)
- [ ] Pembayaran untuk paket Plus dan Pro
