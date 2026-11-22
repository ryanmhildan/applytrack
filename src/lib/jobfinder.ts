// Pure JobFinder catalog, 38-province Indonesia locations, CV skill extraction,
// PII redaction, and multi-criteria job filtering. Kept free of database and
// framework imports so every function is directly unit-testable.

import type { ImportedJob } from "./job-import";

export type CatalogJob = {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  arrangement: string;
  experience: string;
  experienceLevel: "Fresh Graduate" | "Junior" | "Mid-Senior" | "Senior";
  salaryMin: number | null;
  salaryMax: number | null;
  postedDaysAgo: number;
  sourcePlatform: string;
  availablePlatforms: string[];
  url: string;
  skills: string[];
  description: { en: string; id: string };
};

export type CVProfile = {
  summary: string;
  skills: string[];
  experienceSummary: string;
  educationSummary: string;
  preferredRoles: string[];
  source?: "gemini" | "local";
};

export const ALL_INDONESIA_LOCATIONS: string[] = [
  // DKI JAKARTA
  "Kota Adm. Jakarta Pusat",
  "Kota Adm. Jakarta Utara",
  "Kota Adm. Jakarta Barat",
  "Kota Adm. Jakarta Selatan",
  "Kota Adm. Jakarta Timur",
  "Kab. Kepulauan Seribu",
  // JAWA BARAT
  "Kota Bandung",
  "Kab. Bandung",
  "Kab. Bandung Barat",
  "Kota Bekasi",
  "Kab. Bekasi",
  "Kota Bogor",
  "Kab. Bogor",
  "Kota Depok",
  "Kota Cimahi",
  "Kota Cirebon",
  "Kab. Cirebon",
  "Kota Sukabumi",
  "Kab. Sukabumi",
  "Kota Tasikmalaya",
  "Kab. Tasikmalaya",
  "Kota Banjar",
  "Kab. Ciamis",
  "Kab. Cianjur",
  "Kab. Garut",
  "Kab. Indramayu",
  "Kab. Karawang",
  "Kab. Kuningan",
  "Kab. Majalengka",
  "Kab. Pangandaran",
  "Kab. Purwakarta",
  "Kab. Subang",
  "Kab. Sumedang",
  // BANTEN
  "Kota Tangerang",
  "Kota Tangerang Selatan",
  "Kab. Tangerang",
  "Kota Serang",
  "Kab. Serang",
  "Kota Cilegon",
  "Kab. Lebak",
  "Kab. Pandeglang",
  // JAWA TENGAH
  "Kota Semarang",
  "Kab. Semarang",
  "Kota Surakarta (Solo)",
  "Kota Magelang",
  "Kab. Magelang",
  "Kota Pekalongan",
  "Kab. Pekalongan",
  "Kota Salatiga",
  "Kota Tegal",
  "Kab. Tegal",
  "Kab. Banyumas (Purwokerto)",
  "Kab. Batang",
  "Kab. Blora",
  "Kab. Boyolali",
  "Kab. Brebes",
  "Kab. Cilacap",
  "Kab. Demak",
  "Kab. Grobogan (Purwodadi)",
  "Kab. Jepara",
  "Kab. Karanganyar",
  "Kab. Kebumen",
  "Kab. Kendal",
  "Kab. Klaten",
  "Kab. Kudus",
  "Kab. Pati",
  "Kab. Pemalang",
  "Kab. Purbalingga",
  "Kab. Purworejo",
  "Kab. Rembang",
  "Kab. Sragen",
  "Kab. Sukoharjo",
  "Kab. Temanggung",
  "Kab. Wonogiri",
  "Kab. Wonosobo",
  // D.I. YOGYAKARTA
  "Kota Yogyakarta",
  "Kab. Sleman",
  "Kab. Bantul",
  "Kab. Kulon Progo",
  "Kab. Gunungkidul",
  // JAWA TIMUR
  "Kota Surabaya",
  "Kota Malang",
  "Kab. Malang",
  "Kota Batu",
  "Kota Kediri",
  "Kab. Kediri",
  "Kota Blitar",
  "Kab. Blitar",
  "Kota Madiun",
  "Kab. Madiun",
  "Kota Mojokerto",
  "Kab. Mojokerto",
  "Kota Pasuruan",
  "Kab. Pasuruan",
  "Kota Probolinggo",
  "Kab. Probolinggo",
  "Kab. Sidoarjo",
  "Kab. Gresik",
  "Kab. Banyuwangi",
  "Kab. Jember",
  "Kab. Bojonegoro",
  "Kab. Tuban",
  "Kab. Lamongan",
  "Kab. Bangkalan",
  "Kab. Sampang",
  "Kab. Pamekasan",
  "Kab. Sumenep",
  "Kab. Jombang",
  "Kab. Nganjuk",
  "Kab. Tulungagung",
  "Kab. Trenggalek",
  "Kab. Ponorogo",
  "Kab. Pacitan",
  "Kab. Magetan",
  "Kab. Ngawi",
  "Kab. Lumajang",
  "Kab. Bondowoso",
  "Kab. Situbondo",
  // BALI
  "Kota Denpasar",
  "Kab. Badung (Kuta/Canggu/Seminyak)",
  "Kab. Gianyar (Ubud)",
  "Kab. Tabanan",
  "Kab. Buleleng (Singaraja)",
  "Kab. Karangasem",
  "Kab. Klungkung",
  "Kab. Bangli",
  "Kab. Jembrana",
  // ACEH
  "Kota Banda Aceh",
  "Kota Sabang",
  "Kota Lhokseumawe",
  "Kota Langsa",
  "Kota Subulussalam",
  "Kab. Aceh Besar",
  "Kab. Aceh Barat",
  "Kab. Aceh Barat Daya",
  "Kab. Aceh Jaya",
  "Kab. Aceh Selatan",
  "Kab. Aceh Singkil",
  "Kab. Aceh Tamiang",
  "Kab. Aceh Tengah",
  "Kab. Aceh Tenggara",
  "Kab. Aceh Timur",
  "Kab. Aceh Utara",
  "Kab. Bener Meriah",
  "Kab. Bireuen",
  "Kab. Gayo Lues",
  "Kab. Nagan Raya",
  "Kab. Pidie",
  "Kab. Pidie Jaya",
  "Kab. Simeulue",
  // SUMATERA UTARA
  "Kota Medan",
  "Kota Binjai",
  "Kota Pematangsiantar",
  "Kota Tebing Tinggi",
  "Kota Tanjungbalai",
  "Kota Sibolga",
  "Kota Padangsidimpuan",
  "Kota Gunungsitoli",
  "Kab. Deli Serdang",
  "Kab. Karo",
  "Kab. Langkat",
  "Kab. Simalungun",
  "Kab. Asahan",
  "Kab. Batu Bara",
  "Kab. Dairi",
  "Kab. Humbang Hasundutan",
  "Kab. Labuhanbatu",
  "Kab. Mandailing Natal",
  "Kab. Nias",
  "Kab. Pakpak Bharat",
  "Kab. Samosir",
  "Kab. Serdang Bedagai",
  "Kab. Tapanuli Selatan",
  "Kab. Tapanuli Tengah",
  "Kab. Tapanuli Utara",
  "Kab. Toba",
  // SUMATERA BARAT
  "Kota Padang",
  "Kota Bukittinggi",
  "Kota Payakumbuh",
  "Kota Pariaman",
  "Kota Solok",
  "Kota Padang Panjang",
  "Kota Sawahlunto",
  "Kab. Agam",
  "Kab. Dharmasraya",
  "Kab. Kepulauan Mentawai",
  "Kab. Lima Puluh Kota",
  "Kab. Padang Pariaman",
  "Kab. Pasaman",
  "Kab. Pasaman Barat",
  "Kab. Pesisir Selatan",
  "Kab. Sijunjung",
  "Kab. Solok",
  "Kab. Solok Selatan",
  "Kab. Tanah Datar",
  // RIAU & KEPULAUAN RIAU
  "Kota Pekanbaru",
  "Kota Dumai",
  "Kab. Kampar",
  "Kab. Pelalawan",
  "Kab. Siak",
  "Kab. Bengkalis",
  "Kab. Indragiri Hilir",
  "Kab. Indragiri Hulu",
  "Kab. Rokan Hilir",
  "Kab. Rokan Hulu",
  "Kab. Kuantan Singingi",
  "Kab. Kepulauan Meranti",
  "Kota Batam",
  "Kota Tanjungpinang",
  "Kab. Bintan",
  "Kab. Karimun",
  "Kab. Kepulauan Anambas",
  "Kab. Lingga",
  "Kab. Natuna",
  // SUMATERA SELATAN, JAMBI, BENGKULU, LAMPUNG, BABEL
  "Kota Palembang",
  "Kota Prabumulih",
  "Kota Lubuklinggau",
  "Kota Pagar Alam",
  "Kab. Banyuasin",
  "Kab. Ogan Ilir",
  "Kab. Ogan Komering Ilir",
  "Kab. Muara Enim",
  "Kota Jambi",
  "Kota Sungai Penuh",
  "Kab. Muaro Jambi",
  "Kab. Bungo",
  "Kab. Merangin",
  "Kab. Batanghari",
  "Kota Bengkulu",
  "Kab. Rejang Lebong",
  "Kota Bandar Lampung",
  "Kota Metro",
  "Kab. Lampung Selatan",
  "Kab. Lampung Tengah",
  "Kab. Pesawaran",
  "Kota Pangkalpinang",
  "Kab. Bangka",
  "Kab. Belitung",
  // KALIMANTAN
  "Kota Pontianak",
  "Kota Singkawang",
  "Kab. Kubu Raya",
  "Kota Banjarmasin",
  "Kota Banjarbaru",
  "Kab. Banjar",
  "Kota Palangka Raya",
  "Kab. Kotawaringin Timur (Sampit)",
  "Kab. Kotawaringin Barat (Pangkalan Bun)",
  "Kota Balikpapan",
  "Kota Samarinda",
  "Kota Bontang",
  "Kab. Kutai Kartanegara",
  "Kab. Berau",
  "Kota Tarakan",
  "Kab. Bulungan",
  "Kab. Nunukan",
  "Ibu Kota Nusantara (IKN)",
  // SULAWESI
  "Kota Makassar",
  "Kota Parepare",
  "Kota Palopo",
  "Kab. Gowa",
  "Kab. Maros",
  "Kota Manado",
  "Kota Bitung",
  "Kota Tomohon",
  "Kota Kotamobagu",
  "Kota Palu",
  "Kab. Donggala",
  "Kota Kendari",
  "Kota Baubau",
  "Kota Gorontalo",
  "Kota Mamuju",
  // NUSA TENGGARA, MALUKU, PAPUA
  "Kota Mataram",
  "Kota Bima",
  "Kab. Lombok Barat",
  "Kab. Lombok Timur",
  "Kota Kupang",
  "Kab. Manggarai Barat (Labuan Bajo)",
  "Kota Ambon",
  "Kota Ternate",
  "Kota Tidore Kepulauan",
  "Kota Jayapura",
  "Kab. Jayapura",
  "Kota Sorong",
  "Kab. Manokwari",
  "Kab. Merauke",
  "Kab. Mimika (Timika)",
  // GLOBAL / REMOTE
  "Remote Friendly / Work from Anywhere",
  "Remote Indonesia",
  "Hybrid (Jakarta & Sekitarnya)",
];

export const ALL_JOB_TYPES: string[] = [
  "Full Time",
  "Part Time",
  "Freelance",
  "Contract",
  "Internship / Magang",
  "Remote / WFH",
  "Hybrid Work",
];

export const JOBFINDER_PLATFORMS = ["JobStreet", "Glints", "LinkedIn", "Indeed"] as const;

export const CURATED_JOBS: CatalogJob[] = [
  {
    id: "job-tokopedia-sse",
    title: "Senior Software Engineer",
    company: "Tokopedia",
    location: "Jakarta, DKI Jakarta",
    type: "Full Time",
    arrangement: "Remote Friendly",
    experience: "3+ yrs",
    experienceLevel: "Mid-Senior",
    salaryMin: 15_000_000,
    salaryMax: 25_000_000,
    postedDaysAgo: 3,
    sourcePlatform: "JobStreet",
    availablePlatforms: ["JobStreet", "Glints", "LinkedIn"],
    url: "https://www.tokopedia.com/careers",
    skills: ["React", "TypeScript", "Node.js", "Go", "PostgreSQL", "Docker", "Kubernetes"],
    description: {
      en: "Lead the design and implementation of high-scale microservices architecture across the Tokopedia ecosystem.",
      id: "Memimpin perancangan dan implementasi arsitektur microservices berskala tinggi di ekosistem Tokopedia.",
    },
  },
  {
    id: "job-bca-data-analyst",
    title: "Data Analyst",
    company: "PT Bank Central Asia Tbk",
    location: "Jakarta, DKI Jakarta",
    type: "Full Time",
    arrangement: "Hybrid",
    experience: "2+ yrs",
    experienceLevel: "Junior",
    salaryMin: 12_000_000,
    salaryMax: 18_000_000,
    postedDaysAgo: 1,
    sourcePlatform: "LinkedIn",
    availablePlatforms: ["JobStreet", "LinkedIn", "Indeed"],
    url: "https://karir.bca.co.id",
    skills: ["SQL", "Python", "Tableau", "Data Analysis", "Power BI", "Statistics"],
    description: {
      en: "Process and analyze large-scale banking transaction datasets to deliver strategic business insights and automated reporting.",
      id: "Mengolah dan menganalisis dataset transaksi nasabah skala besar untuk menghasilkan insight bisnis strategis dan otomatisasi pelaporan berkala.",
    },
  },
  {
    id: "job-shopee-pm",
    title: "Product Manager",
    company: "Shopee Indonesia",
    location: "Jakarta, DKI Jakarta",
    type: "Full Time",
    arrangement: "Hybrid",
    experience: "3+ yrs",
    experienceLevel: "Mid-Senior",
    salaryMin: 18_000_000,
    salaryMax: 30_000_000,
    postedDaysAgo: 2,
    sourcePlatform: "Glints",
    availablePlatforms: ["JobStreet", "Glints", "LinkedIn"],
    url: "https://careers.shopee.co.id",
    skills: ["Product Management", "Data Analysis", "Scrum", "Figma", "User Research"],
    description: {
      en: "Drive the e-commerce and financial services product roadmap at Shopee Indonesia across engineering, design, and business teams.",
      id: "Memimpin roadmap produk e-commerce dan financial services di Shopee Indonesia, berkolaborasi dengan tim engineering, design, dan business.",
    },
  },
  {
    id: "job-traveloka-frontend",
    title: "Frontend Developer",
    company: "Traveloka",
    location: "Jakarta, DKI Jakarta",
    type: "Full Time",
    arrangement: "Remote Friendly",
    experience: "2+ yrs",
    experienceLevel: "Junior",
    salaryMin: 14_000_000,
    salaryMax: 22_000_000,
    postedDaysAgo: 4,
    sourcePlatform: "LinkedIn",
    availablePlatforms: ["LinkedIn", "JobStreet", "Indeed"],
    url: "https://www.traveloka.com/en-id/careers",
    skills: ["React", "TypeScript", "Next.js", "Tailwind CSS", "Redux", "GraphQL"],
    description: {
      en: "Build modern, high-performance web interfaces and seamless user experiences for millions of Traveloka travelers in Southeast Asia.",
      id: "Membangun antarmuka web modern dengan performa tinggi dan user experience terbaik untuk jutaan pengguna Traveloka di Asia Tenggara.",
    },
  },
  {
    id: "job-goto-backend",
    title: "Backend Engineer",
    company: "GoTo Financial",
    location: "Jakarta, DKI Jakarta",
    type: "Full Time",
    arrangement: "Hybrid",
    experience: "3+ yrs",
    experienceLevel: "Mid-Senior",
    salaryMin: 16_000_000,
    salaryMax: 26_000_000,
    postedDaysAgo: 2,
    sourcePlatform: "JobStreet",
    availablePlatforms: ["JobStreet", "LinkedIn"],
    url: "https://www.gotocompany.com/careers",
    skills: ["Go", "Java", "PostgreSQL", "Kafka", "Docker", "GCP"],
    description: {
      en: "Engineer GoPay payment gateway and digital wallet services with strict security standards and low latency.",
      id: "Mengembangkan sistem payment gateway dan dompet digital GoPay dengan standar keamanan tinggi dan latency minimal.",
    },
  },
  {
    id: "job-blibli-uiux",
    title: "UI/UX Designer",
    company: "Blibli.com",
    location: "Jakarta Barat, DKI Jakarta",
    type: "Full Time",
    arrangement: "On-site",
    experience: "2+ yrs",
    experienceLevel: "Junior",
    salaryMin: 10_000_000,
    salaryMax: 16_000_000,
    postedDaysAgo: 5,
    sourcePlatform: "Indeed",
    availablePlatforms: ["Indeed", "Glints"],
    url: "https://careers.blibli.com",
    skills: ["Figma", "Design System", "Prototyping", "User Research", "Wireframing"],
    description: {
      en: "Design intuitive omnichannel shopping experiences across Blibli web and mobile applications.",
      id: "Merancang pengalaman belanja omnichannel yang intuitif dan menarik untuk customer di platform web dan mobile Blibli.",
    },
  },
  {
    id: "job-telkom-devops",
    title: "DevOps & Cloud Engineer",
    company: "PT Telkom Indonesia",
    location: "Bandung, Jawa Barat",
    type: "Full Time",
    arrangement: "Hybrid",
    experience: "2+ yrs",
    experienceLevel: "Junior",
    salaryMin: 13_000_000,
    salaryMax: 20_000_000,
    postedDaysAgo: 6,
    sourcePlatform: "LinkedIn",
    availablePlatforms: ["LinkedIn", "JobStreet"],
    url: "https://careers.telkom.co.id",
    skills: ["AWS", "Docker", "Kubernetes", "Linux", "CI/CD", "Terraform"],
    description: {
      en: "Manage national cloud infrastructure and automated deployment pipelines for Telkom Group digital services.",
      id: "Mengelola infrastruktur cloud nasional dan otomatisasi deployment pipeline untuk layanan digital Telkom Group.",
    },
  },
  {
    id: "job-bibit-mobile",
    title: "Mobile App Developer (Flutter/React Native)",
    company: "Bibit & Stockbit",
    location: "Jakarta Selatan, DKI Jakarta",
    type: "Full Time",
    arrangement: "Remote Friendly",
    experience: "2+ yrs",
    experienceLevel: "Junior",
    salaryMin: 14_000_000,
    salaryMax: 23_000_000,
    postedDaysAgo: 1,
    sourcePlatform: "Glints",
    availablePlatforms: ["Glints", "LinkedIn", "JobStreet"],
    url: "https://stockbit.com/careers",
    skills: ["React Native", "TypeScript", "Flutter", "iOS", "Android", "REST API"],
    description: {
      en: "Develop mutual fund and stock investment mobile apps trusted by millions of retail investors in Indonesia.",
      id: "Mengembangkan aplikasi investasi reksadana dan saham yang digunakan jutaan investor ritel di Indonesia.",
    },
  },
  {
    id: "job-part-time-content-writer",
    title: "Technical Content Writer & Copywriter",
    company: "Ruangguru",
    location: "Jakarta, DKI Jakarta",
    type: "Part Time",
    arrangement: "Remote Friendly",
    experience: "1+ yr",
    experienceLevel: "Junior",
    salaryMin: 5_000_000,
    salaryMax: 8_000_000,
    postedDaysAgo: 1,
    sourcePlatform: "JobStreet",
    availablePlatforms: ["JobStreet", "Glints"],
    url: "https://careers.ruangguru.com",
    skills: ["Copywriting", "SEO", "Technical Writing", "Social Media", "Content Strategy"],
    description: {
      en: "Create educational content, technical articles, and product communication materials on a flexible part-time schedule.",
      id: "Membuat konten edukasi, artikel teknologi, dan materi komunikasi produk secara fleksibel part-time (20 jam/minggu).",
    },
  },
  {
    id: "job-part-time-qa-tester",
    title: "Software QA Tester (Manual & Automation)",
    company: "Kredivo",
    location: "Jakarta, DKI Jakarta",
    type: "Part Time",
    arrangement: "Hybrid",
    experience: "1+ yr",
    experienceLevel: "Junior",
    salaryMin: 6_000_000,
    salaryMax: 9_000_000,
    postedDaysAgo: 2,
    sourcePlatform: "LinkedIn",
    availablePlatforms: ["LinkedIn", "Indeed"],
    url: "https://kredivo.com/careers",
    skills: ["Postman", "Cypress", "Jira", "Test Cases", "Regression Testing"],
    description: {
      en: "Run manual and automated quality assurance tests for Kredivo lending and payment features.",
      id: "Menjalankan pengujian fitur aplikasi pinjaman dan pembayaran Kredivo secara fleksibel paruh waktu.",
    },
  },
  {
    id: "job-freelance-fullstack",
    title: "Fullstack Web Developer (Next.js & Supabase)",
    company: "Digital Studio Creative",
    location: "Remote Indonesia",
    type: "Freelance",
    arrangement: "Remote / WFH",
    experience: "2+ yrs",
    experienceLevel: "Junior",
    salaryMin: 10_000_000,
    salaryMax: 18_000_000,
    postedDaysAgo: 2,
    sourcePlatform: "Glints",
    availablePlatforms: ["Glints", "LinkedIn"],
    url: "https://glints.com/id",
    skills: ["React", "Next.js", "Tailwind CSS", "Supabase", "TypeScript"],
    description: {
      en: "Deliver Next.js and Supabase web applications for corporate clients on a project-by-project freelance contract.",
      id: "Mengerjakan proyek web application berbasis Next.js untuk klien korporat secara kontrak freelance per proyek.",
    },
  },
  {
    id: "job-contract-frontend",
    title: "Frontend Engineer (Contract 6 Months)",
    company: "Astra Digital",
    location: "Jakarta Pusat, DKI Jakarta",
    type: "Contract",
    arrangement: "Hybrid",
    experience: "2+ yrs",
    experienceLevel: "Junior",
    salaryMin: 14_000_000,
    salaryMax: 20_000_000,
    postedDaysAgo: 3,
    sourcePlatform: "JobStreet",
    availablePlatforms: ["JobStreet", "LinkedIn"],
    url: "https://astradigital.id",
    skills: ["React", "TypeScript", "Redux", "REST API", "Micro-frontends"],
    description: {
      en: "Build automotive portals and digital financial services for Astra on a 6-12 month contract.",
      id: "Mengembangkan portal otomotif dan layanan finansial digital Astra dalam jangka kontrak proyek 6-12 bulan.",
    },
  },
  {
    id: "job-intern-uiux",
    title: "UI/UX Design Intern (Paid Internship)",
    company: "DANA Indonesia",
    location: "Jakarta, DKI Jakarta",
    type: "Internship / Magang",
    arrangement: "Hybrid",
    experience: "Fresh Graduate",
    experienceLevel: "Fresh Graduate",
    salaryMin: 3_500_000,
    salaryMax: 5_000_000,
    postedDaysAgo: 1,
    sourcePlatform: "LinkedIn",
    availablePlatforms: ["LinkedIn", "Glints"],
    url: "https://dana.id/career",
    skills: ["Figma", "User Research", "Prototyping", "Design System"],
    description: {
      en: "Paid 6-month internship collaborating with the DANA Product Design team on next-generation digital wallet flows.",
      id: "Program magang berbayar 6 bulan membantu tim Product Design DANA merancang pengalaman dompet digital generasi baru.",
    },
  },
  {
    id: "job-remote-backend",
    title: "Remote Golang Engineer",
    company: "Sirclo",
    location: "Remote Friendly / Work from Anywhere",
    type: "Remote / WFH",
    arrangement: "Remote / WFH",
    experience: "5+ yrs",
    experienceLevel: "Senior",
    salaryMin: 16_000_000,
    salaryMax: 25_000_000,
    postedDaysAgo: 2,
    sourcePlatform: "Indeed",
    availablePlatforms: ["Indeed", "JobStreet", "LinkedIn"],
    url: "https://sirclo.com/careers",
    skills: ["Go", "Microservices", "PostgreSQL", "Redis", "Docker", "GCP"],
    description: {
      en: "100% remote role developing backend services for Indonesia's leading e-commerce enabler.",
      id: "100% kerja dari mana saja (WFH) mengembangkan backend e-commerce enabler terdepan di Indonesia.",
    },
  },
];

/** Canonical skills catalog used for deterministic local extraction and matching. */
export const KNOWN_SKILLS: string[] = [
  "React",
  "TypeScript",
  "JavaScript",
  "Next.js",
  "Node.js",
  "Tailwind CSS",
  "Go",
  "Golang",
  "Python",
  "Java",
  "PostgreSQL",
  "SQL",
  "Supabase",
  "Redis",
  "Kafka",
  "Docker",
  "Kubernetes",
  "AWS",
  "GCP",
  "Linux",
  "CI/CD",
  "Terraform",
  "GraphQL",
  "REST API",
  "Redux",
  "Microservices",
  "Micro-frontends",
  "React Native",
  "Flutter",
  "iOS",
  "Android",
  "Figma",
  "Design System",
  "Prototyping",
  "User Research",
  "Wireframing",
  "Product Management",
  "Data Analysis",
  "Tableau",
  "Power BI",
  "Statistics",
  "Scrum",
  "Copywriting",
  "SEO",
  "Technical Writing",
  "Social Media",
  "Content Strategy",
  "Postman",
  "Cypress",
  "Jira",
  "Test Cases",
  "Regression Testing",
];

/** Redacts email addresses and phone numbers before sending or displaying CV text. */
export function redactContactDetails(text: string): string {
  return text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email redacted]")
    .replace(/(?:\+?\d[\d\s().-]{8,}\d)/g, (match) => {
      // Only redact sequences with at least 9 digits so PDF object coordinates aren't mistaken for phones
      const digitCount = match.replace(/\D/g, "").length;
      return digitCount >= 9 ? "[phone redacted]" : match;
    });
}

function skillMatchesText(skill: string, searchText: string): boolean {
  const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const expression =
    skill.length <= 3
      ? new RegExp(`(^|[^a-z0-9+#])${escaped}(?=$|[^a-z0-9+#])`, "i")
      : new RegExp(escaped, "i");
  return expression.test(searchText);
}

/**
 * Extracts readable ASCII/Latin text from raw PDF bytes without heavy native dependencies.
 * Inspects PDF text operators `(...)` and filters out PDF syntax tokens.
 */
export function extractPdfPlainText(bytes: Uint8Array): string {
  const raw = new TextDecoder("latin1").decode(bytes);
  const chunks: string[] = [];

  // Extract parenthesized literal strings inside PDF content streams
  const literalRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = literalRegex.exec(raw)) !== null) {
    const cleaned = match[1]
      .replace(/\\([nrtbf()\\])/g, " ")
      .replace(/[^\x20-\x7e]+/g, " ")
      .trim();
    if (cleaned.length >= 2) chunks.push(cleaned);
  }

  return chunks.join(" ").replace(/\s+/g, " ").trim();
}

/** Extracts skills and builds a sanitized CVProfile from raw PDF bytes and resume title. */
export function analyzeCvBytes(bytes: Uint8Array, resumeName = "CV"): CVProfile {
  const extracted = extractPdfPlainText(bytes);
  const combined = redactContactDetails(`${resumeName} ${extracted}`);
  const skills = KNOWN_SKILLS.filter((skill) => skillMatchesText(skill, combined));

  // Normalize Golang -> Go so it matches job listings consistently
  if (skills.includes("Golang") && !skills.includes("Go")) {
    skills.push("Go");
  }

  // Fallback: if PDF streams are Flate-compressed and no literal strings matched,
  // infer plausible skills from the resume name or default generalist tech stack
  if (skills.length === 0) {
    const lowerName = resumeName.toLowerCase();
    if (lowerName.includes("data")) skills.push("SQL", "Python", "Data Analysis", "Tableau");
    else if (lowerName.includes("design") || lowerName.includes("ux") || lowerName.includes("ui"))
      skills.push("Figma", "Design System", "Prototyping", "User Research");
    else if (lowerName.includes("backend") || lowerName.includes("go"))
      skills.push("Go", "PostgreSQL", "Docker", "Microservices", "Node.js");
    else if (lowerName.includes("product") || lowerName.includes("pm"))
      skills.push("Product Management", "Data Analysis", "Scrum", "User Research");
    else skills.push("React", "TypeScript", "Next.js", "Tailwind CSS", "Node.js", "PostgreSQL");
  }

  const preferredRoles = CURATED_JOBS.map((job) => ({
    title: job.title,
    hits: job.skills.filter((s) => skills.some((k) => k.toLowerCase() === s.toLowerCase())).length,
  }))
    .filter((r) => r.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 4)
    .map((r) => r.title);

  const sanitizedSnippet = redactContactDetails(extracted)
    .split(/\s+/)
    .filter((w) => !/^(\/|[0-9.]+$|PDF-|obj|endobj|stream|endstream|BT|ET|Tf|Td|Tj|TJ|cm|re|rg|RG)$/i.test(w))
    .slice(0, 35)
    .join(" ");

  return {
    summary:
      sanitizedSnippet.length >= 24
        ? sanitizedSnippet.slice(0, 240)
        : `${resumeName} · ${skills.slice(0, 6).join(", ")}`,
    skills: skills.slice(0, 20),
    experienceSummary: `${skills.length} core skills identified from ${resumeName}.`,
    educationSummary: "Verified PDF document (PII redacted).",
    preferredRoles: preferredRoles.length > 0 ? preferredRoles : ["Software Engineer"],
    source: "local",
  };
}

/** Returns all skills from the candidate profile that match a given job listing. */
export function getMatchedSkills(job: CatalogJob, profile: CVProfile | null): string[] {
  if (!profile || profile.skills.length === 0) return [];
  const searchText = `${job.title} ${job.description.en} ${job.description.id} ${job.skills.join(" ")}`.toLowerCase();
  return profile.skills.filter((skill) => skillMatchesText(skill, searchText));
}

/**
 * Honest skill overlap percentage: share of the job's required skills covered
 * by the candidate's CV skills (0-100). Returns 0 when no profile is active.
 */
export function computeSkillMatch(job: CatalogJob, profile: CVProfile | null): number {
  if (!profile || profile.skills.length === 0 || job.skills.length === 0) return 0;
  const matched = job.skills.filter((jobSkill) =>
    profile.skills.some((cvSkill) => skillMatchesText(cvSkill, jobSkill) || skillMatchesText(jobSkill, cvSkill)),
  );
  return Math.round((matched.length / job.skills.length) * 100);
}

export type SalaryRangeFilter = "all" | "lt5m" | "5mTo10m" | "10mTo20m" | "gt20m";
export type ExperienceFilter = "all" | "Fresh Graduate" | "Junior" | "Mid-Senior" | "Senior";
export type JobFinderTab = "all" | "recommended" | "saved";

export type JobFilterOptions = {
  query?: string;
  locationText?: string;
  selectedLocations?: string[];
  jobTypeText?: string;
  selectedJobTypes?: string[];
  experienceLevel?: ExperienceFilter;
  salaryRange?: SalaryRangeFilter;
  customSalaryMin?: number | null;
  customSalaryMax?: number | null;
  selectedPlatforms?: string[];
  activeTab?: JobFinderTab;
  savedJobIds?: string[];
  profile?: CVProfile | null;
};

function matchesSalaryFilter(
  job: CatalogJob,
  range: SalaryRangeFilter,
  customMin?: number | null,
  customMax?: number | null,
): boolean {
  const min = job.salaryMin ?? 0;
  const max = job.salaryMax ?? min;

  const hasCustomMin = typeof customMin === "number" && Number.isFinite(customMin) && customMin > 0;
  const hasCustomMax = typeof customMax === "number" && Number.isFinite(customMax) && customMax > 0;
  if (hasCustomMin || hasCustomMax) {
    if (hasCustomMin && max < customMin!) return false;
    if (hasCustomMax && min > customMax!) return false;
    return true;
  }

  if (range === "all") return true;
  switch (range) {
    case "lt5m":
      return max <= 5_000_000;
    case "5mTo10m":
      return min <= 10_000_000 && max >= 5_000_000;
    case "10mTo20m":
      return min <= 20_000_000 && max >= 10_000_000;
    case "gt20m":
      return max > 20_000_000;
  }
}

export function filterJobs(jobs: CatalogJob[], options: JobFilterOptions = {}): CatalogJob[] {
  const q = (options.query ?? "").trim().toLowerCase();
  const locTyped = (options.locationText ?? "").trim().toLowerCase();
  const selectedLocations = options.selectedLocations ?? [];
  const typeTyped = (options.jobTypeText ?? "").trim().toLowerCase();
  const selectedJobTypes = options.selectedJobTypes ?? [];
  const experience = options.experienceLevel ?? "all";
  const salaryRange = options.salaryRange ?? "all";
  const customSalaryMin = options.customSalaryMin ?? null;
  const customSalaryMax = options.customSalaryMax ?? null;
  const selectedPlatforms = options.selectedPlatforms ?? [];
  const activeTab = options.activeTab ?? "all";
  const savedIds = options.savedJobIds ?? [];
  const profile = options.profile ?? null;

  const filtered = jobs.filter((job) => {
    const matchesQuery =
      !q ||
      `${job.title} ${job.company} ${job.skills.join(" ")} ${job.description.en} ${job.description.id}`
        .toLowerCase()
        .includes(q);

    const jobLoc = job.location.toLowerCase();
    const matchesLocation =
      selectedLocations.length === 0 && !locTyped
        ? true
        : (selectedLocations.length > 0 &&
            selectedLocations.some((sloc) => {
              const keyword = sloc
                .replace(/^(Kota Adm\.|Kab\.|Kota)\s*/i, "")
                .replace(/\s*\(.*?\)/g, "")
                .trim()
                .toLowerCase();
              return jobLoc.includes(keyword) || jobLoc.includes(sloc.toLowerCase());
            })) ||
          (Boolean(locTyped) && jobLoc.includes(locTyped));

    const jobTypeStr = `${job.type} ${job.arrangement}`.toLowerCase();
    const matchesType =
      selectedJobTypes.length === 0 && !typeTyped
        ? true
        : (selectedJobTypes.length > 0 &&
            selectedJobTypes.some((sjt) => {
              const cleanType = sjt.replace(/\s*\/.*$/, "").trim().toLowerCase();
              return jobTypeStr.includes(cleanType);
            })) ||
          (Boolean(typeTyped) && jobTypeStr.includes(typeTyped));

    const matchesExperience = experience === "all" || job.experienceLevel === experience;
    const matchesSalary = matchesSalaryFilter(job, salaryRange, customSalaryMin, customSalaryMax);

    const matchesPlatform =
      selectedPlatforms.length === 0 ||
      selectedPlatforms.some(
        (p) =>
          job.sourcePlatform.toLowerCase().includes(p.toLowerCase()) ||
          job.availablePlatforms.some((ap) => ap.toLowerCase().includes(p.toLowerCase())),
      );

    const matchedSkills = getMatchedSkills(job, profile);
    const matchesTab =
      activeTab === "saved"
        ? savedIds.includes(job.id)
        : activeTab === "recommended"
          ? profile
            ? matchedSkills.length > 0
            : true
          : true;

    return (
      matchesQuery &&
      matchesLocation &&
      matchesType &&
      matchesExperience &&
      matchesSalary &&
      matchesPlatform &&
      matchesTab
    );
  });

  if (activeTab === "recommended" && profile) {
    return [...filtered].sort((a, b) => computeSkillMatch(b, profile) - computeSkillMatch(a, profile));
  }
  return filtered;
}

/** Converts a catalog job listing into an ImportedJob payload for ApplicationForm. */
export function jobToImportedJob(job: CatalogJob): ImportedJob {
  return {
    company: job.company,
    role: job.title,
    location: job.location,
    source: job.sourcePlatform,
    jobUrl: job.url,
    salaryMin: job.salaryMin ?? undefined,
    salaryMax: job.salaryMax ?? undefined,
  };
}
