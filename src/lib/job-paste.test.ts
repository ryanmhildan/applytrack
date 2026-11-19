import { describe, expect, it } from "vitest";
import { jobFromPastedText } from "./job-import";

// Header blocks as Ctrl+A, Ctrl+C copies them from JobStreet job pages.
const ID_NO_SALARY = `Lewati ke konten
Jobstreet
Cari lowongan
Masuk
Untuk perusahaan
Software Engineer
PT Dwi Cermat Indonesia
3.3
Lihat semua lowongan kerja
Jakarta Raya (Hibrid)
Developer/Programmer (Teknologi Informasi & Komunikasi)
Full time
Masuk dan isi ekspektasi gaji untuk cek kecocokan
Diposting 3 hari yang lalu
Daftar
Simpan
Job Description
Work side-by-side with a mentor`;

const ID_SALARY = `Lewati ke konten
Jobstreet
Untuk perusahaan
Staff Administrasi Penjualan (Sales Admin)
PT Parna Raya 
Lihat semua lowongan kerja
Jakarta Utara, Jakarta Raya
Administrasi Klien & Penjualan (Administrasi & Dukungan Perkantoran)
Full time
Rp 6.000.000 – Rp 7.000.000 per month
Diposting 4 jam yang lalu
Lamaran Cepat`;

const EN_CONTRACT = `Skip to content
Jobstreet
Sign in
Employer site
ADMIN KEUANGAN (SITE)
PT NUSABARA ABAD SINERGI 
View all jobs
Kutai Kartanegara, East Kalimantan
Financial Accounting & Reporting (Accounting)
Contract/Temp
Rp 5.000.000 – Rp 5.500.000 per month
Posted 3h ago
Quick apply`;

describe("pasted job page text", () => {
  it("reads a JobStreet page without a salary", () => {
    expect(jobFromPastedText(ID_NO_SALARY)).toEqual({
      role: "Software Engineer",
      company: "PT Dwi Cermat Indonesia",
      location: "Jakarta Raya (Hibrid)",
      source: "JobStreet",
    });
  });

  it("reads the salary when the company shows it", () => {
    expect(jobFromPastedText(ID_SALARY)).toMatchObject({
      role: "Staff Administrasi Penjualan (Sales Admin)",
      company: "PT Parna Raya",
      location: "Jakarta Utara, Jakarta Raya",
      salaryMin: 6_000_000,
      salaryMax: 7_000_000,
    });
  });

  it("reads the English page", () => {
    expect(jobFromPastedText(EN_CONTRACT.replace(/\n/g, "\r\n"))).toMatchObject({
      role: "ADMIN KEUANGAN (SITE)",
      company: "PT NUSABARA ABAD SINERGI",
      location: "Kutai Kartanegara, East Kalimantan",
      salaryMin: 5_000_000,
      salaryMax: 5_500_000,
      source: "JobStreet",
    });
  });

  it("ignores text that isn't a job page", () => {
    expect(jobFromPastedText("halo, ini cuma catatan")).toBeNull();
    expect(jobFromPastedText("Diposting kemarin")).toBeNull();
  });
});
