"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { quickSaveCatalogJob } from "@/actions/jobfinder";
import { formatSalary, type Status } from "@/lib/domain";
import {
  ALL_INDONESIA_LOCATIONS,
  ALL_JOB_TYPES,
  CURATED_JOBS,
  JOBFINDER_PLATFORMS,
  computeSkillMatch,
  filterJobs,
  getMatchedSkills,
  jobSearchUrl,
  jobToImportedJob,
  type CVProfile,
  type CatalogJob,
  type ExperienceFilter,
  type JobFinderTab,
  type SalaryRangeFilter,
} from "@/lib/jobfinder";
import type { ImportedJob } from "@/lib/job-import";
import { detectJobSource } from "@/lib/job-sources";
import type { PlanId } from "@/lib/plans";
import { useI18n } from "@/i18n/client";
import { SourceLogo } from "./source-logo";

export type AnalyzedResumeItem = {
  id: string;
  name: string;
  profile: CVProfile;
};

export type ExistingBoardApp = {
  id: string;
  company: string;
  role: string;
  status: Status;
};

export function JobFinderExplorer({
  plan,
  resumes,
  existingApps = [],
  mode = "full",
  onSelectForForm,
}: {
  plan: PlanId;
  resumes: AnalyzedResumeItem[];
  existingApps?: ExistingBoardApp[];
  /** `full` on `/jobs`, `embedded` on `/applications/new`. */
  mode?: "full" | "embedded";
  onSelectForForm?: (job: ImportedJob, resumeId?: string | null) => void;
}) {
  const { locale, t } = useI18n();
  const copy = t.jobfinder;
  const unlocked = plan !== "FREE";

  const [activeResumeId, setActiveResumeId] = useState<string>(() => resumes[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [locationText, setLocationText] = useState("");
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [selectedJobTypes, setSelectedJobTypes] = useState<string[]>([]);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceFilter>("all");
  const [salaryRange, setSalaryRange] = useState<SalaryRangeFilter>("all");
  // Whether the desktop search bar is stuck under the header: then the strip above it is
  // covered with the page background, so cards don't scroll past in the gap.
  const searchBarRef = useRef<HTMLDivElement>(null);
  const [searchStuck, setSearchStuck] = useState(false);
  useEffect(() => {
    let frame = 0;
    function check() {
      frame = 0;
      const el = searchBarRef.current;
      setSearchStuck(Boolean(el && window.matchMedia("(min-width: 64rem)").matches && el.getBoundingClientRect().top <= 64.5));
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  const [customSalaryMinInput, setCustomSalaryMinInput] = useState("");
  const [customSalaryMaxInput, setCustomSalaryMaxInput] = useState("");
  const [salaryDropdownOpen, setSalaryDropdownOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([...JOBFINDER_PLATFORMS]);
  const [activeTab, setActiveTab] = useState<JobFinderTab>("all");
  const [locationDropdownOpen, setLocationDropdownOpen] = useState(false);
  const [cvDropdownOpen, setCvDropdownOpen] = useState(false);
  const [cvSearchQuery, setCvSearchQuery] = useState("");
  const [selectedJob, setSelectedJob] = useState<CatalogJob | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Map catalog job IDs to their saved application status on the user's Kanban board
  const [boardMap, setBoardMap] = useState<Record<string, { appId: string; status: Status }>>(() => {
    const map: Record<string, { appId: string; status: Status }> = {};
    for (const job of CURATED_JOBS) {
      const found = existingApps.find(
        (a) =>
          a.company.toLowerCase() === job.company.toLowerCase() &&
          a.role.toLowerCase() === job.title.toLowerCase(),
      );
      if (found) map[job.id] = { appId: found.id, status: found.status };
    }
    return map;
  });

  const locationBoxRef = useRef<HTMLDivElement>(null);
  const cvDropdownRef = useRef<HTMLDivElement>(null);
  const salaryDropdownRef = useRef<HTMLDivElement>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (locationBoxRef.current && !locationBoxRef.current.contains(e.target as Node)) {
        setLocationDropdownOpen(false);
      }
      if (cvDropdownRef.current && !cvDropdownRef.current.contains(e.target as Node)) {
        setCvDropdownOpen(false);
      }
      if (salaryDropdownRef.current && !salaryDropdownRef.current.contains(e.target as Node)) {
        setSalaryDropdownOpen(false);
      }
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setCommandPaletteOpen(false);
      }
    }
    function handleGlobalKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const inEditable =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if ((e.key === "/" && !inEditable) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setCommandPaletteOpen(true);
      } else if (e.key === "Escape") {
        setCommandPaletteOpen(false);
        setLocationDropdownOpen(false);
        setSalaryDropdownOpen(false);
        setCvDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeResume = useMemo(
    () => resumes.find((r) => r.id === activeResumeId) ?? resumes[0] ?? null,
    [resumes, activeResumeId],
  );
  const activeProfile = activeResume?.profile ?? null;

  const filteredResumes = useMemo(() => {
    const q = cvSearchQuery.trim().toLowerCase();
    if (!q) return resumes;
    return resumes.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.profile.skills.some((s) => s.toLowerCase().includes(q)),
    );
  }, [resumes, cvSearchQuery]);

  const locationSuggestions = useMemo(() => {
    const needle = locationText.trim().toLowerCase();
    if (!needle) {
      return [
        "Kota Adm. Jakarta Selatan",
        "Kota Adm. Jakarta Pusat",
        "Kota Adm. Jakarta Barat",
        "Kota Bandung",
        "Kota Surabaya",
        "Kota Yogyakarta",
        "Kota Denpasar",
        "Kota Medan",
        "Kota Makassar",
        "Remote Friendly / Work from Anywhere",
      ];
    }
    return ALL_INDONESIA_LOCATIONS.filter((item) => item.toLowerCase().includes(needle)).slice(0, 12);
  }, [locationText]);

  const savedJobIds = useMemo(() => Object.keys(boardMap), [boardMap]);

  const allCount = CURATED_JOBS.length;
  const recommendedCount = useMemo(
    () =>
      CURATED_JOBS.filter((j) =>
        activeProfile ? getMatchedSkills(j, activeProfile).length > 0 : true,
      ).length,
    [activeProfile],
  );

  const parsedCustomMin = useMemo(() => {
    const num = Number(customSalaryMinInput.replace(/\D/g, ""));
    return num > 0 ? num : null;
  }, [customSalaryMinInput]);

  const parsedCustomMax = useMemo(() => {
    const num = Number(customSalaryMaxInput.replace(/\D/g, ""));
    return num > 0 ? num : null;
  }, [customSalaryMaxInput]);

  const commandSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const roles = [...new Set(CURATED_JOBS.map((j) => j.title))]
      .filter((r) => !q || r.toLowerCase().includes(q))
      .slice(0, 4);
    const skills = (activeProfile?.skills.length ? activeProfile.skills : ["React", "TypeScript", "Go", "Python", "Figma", "SQL", "Next.js", "Docker"])
      .filter((s) => !q || s.toLowerCase().includes(q))
      .slice(0, 6);
    const companies = [...new Set(CURATED_JOBS.map((j) => j.company))]
      .filter((c) => !q || c.toLowerCase().includes(q))
      .slice(0, 4);
    return { roles, skills, companies };
  }, [query, activeProfile]);

  const salaryButtonLabel = useMemo(() => {
    if (parsedCustomMin || parsedCustomMax) {
      return formatSalary(parsedCustomMin, parsedCustomMax) ?? copy.salaryAll;
    }
    return {
      all: copy.salaryAll,
      lt5m: copy.salaryLt5,
      "5mTo10m": copy.salary5To10,
      "10mTo20m": copy.salary10To20,
      gt20m: copy.salaryGt20,
    }[salaryRange];
  }, [parsedCustomMin, parsedCustomMax, salaryRange, copy]);

  const filteredJobs = useMemo(
    () =>
      filterJobs(CURATED_JOBS, {
        query,
        locationText,
        selectedLocations,
        selectedJobTypes,
        experienceLevel,
        salaryRange,
        customSalaryMin: parsedCustomMin,
        customSalaryMax: parsedCustomMax,
        selectedPlatforms,
        activeTab,
        savedJobIds,
        profile: activeProfile,
      }),
    [
      query,
      locationText,
      selectedLocations,
      selectedJobTypes,
      experienceLevel,
      salaryRange,
      parsedCustomMin,
      parsedCustomMax,
      selectedPlatforms,
      activeTab,
      savedJobIds,
      activeProfile,
    ],
  );

  function addLocation(loc: string) {
    if (!loc) return;
    setSelectedLocations((prev) => (prev.includes(loc) ? prev : [...prev, loc]));
    setLocationText("");
    setLocationDropdownOpen(false);
  }

  function removeLocation(loc: string) {
    setSelectedLocations((prev) => prev.filter((item) => item !== loc));
  }

  function toggleJobType(type: string) {
    setSelectedJobTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type],
    );
  }

  function togglePlatform(platform: string) {
    setSelectedPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform],
    );
  }

  function resetAllFilters() {
    setQuery("");
    setLocationText("");
    setSelectedLocations([]);
    setSelectedJobTypes([]);
    setExperienceLevel("all");
    setSalaryRange("all");
    setCustomSalaryMinInput("");
    setCustomSalaryMaxInput("");
    setSelectedPlatforms([...JOBFINDER_PLATFORMS]);
    setActiveTab("all");
  }

  function handleQuickSave(job: CatalogJob, status: "WISHLIST" | "APPLIED") {
    setSavingId(job.id);
    startTransition(async () => {
      const res = await quickSaveCatalogJob(job.id, status, activeResume?.id ?? null);
      setSavingId(null);
      if (!res.ok) {
        setToast(res.error);
        return;
      }
      setBoardMap((prev) => ({
        ...prev,
        [job.id]: { appId: res.applicationId, status: res.status },
      }));
      setToast(`${job.company} (${job.title}) → ${res.status}`);
    });
  }

  function handlePrefill(job: CatalogJob) {
    if (!onSelectForForm) return;
    onSelectForForm(jobToImportedJob(job), activeResume?.id ?? null);
    setToast(copy.card.prefilledToast(job.title, job.company));
  }

  if (!unlocked) {
    return (
      <section className="card p-5 sm:p-6" aria-labelledby={mode === "embedded" ? undefined : "jobfinder-locked-heading"}>
        {/* Embedded on the new-application page, the fold above already carries this title. */}
        {mode !== "embedded" && (
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-linear-to-br from-accent to-accent-2 text-white shadow-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </span>
          <div>
            <h2 id="jobfinder-locked-heading" className="section-title">
              {copy.locked.title}
            </h2>
            <p className="text-xs text-ink-muted">
              {copy.subtitle}
            </p>
          </div>
        </div>
        )}

        <div className={`relative overflow-hidden rounded-xl border border-line ${mode === "embedded" ? "" : "mt-4"}`}>
          {/* Placeholder cards only: no live catalog action for Free plan */}
          <div aria-hidden className="space-y-3 p-4 opacity-60 blur-[2px]">
            {CURATED_JOBS.slice(0, 3).map((sample) => (
              <div key={sample.id} className="flex items-center justify-between gap-4 rounded-xl border border-line bg-surface p-3.5">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink-strong">{sample.title}</span>
                    <span className="rounded-full bg-status-offer-soft px-2 py-0.5 text-[11px] font-semibold tabular-nums text-status-offer-ink">
                      92% match
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary">{sample.company} · {sample.location}</p>
                </div>
                <span className="text-xs font-medium tabular-nums text-ink-strong">
                  {formatSalary(sample.salaryMin, sample.salaryMax)}
                </span>
              </div>
            ))}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/75 p-4 text-center backdrop-blur-[1px]">
            <p className="max-w-md text-sm text-ink-secondary">{copy.locked.body}</p>
            <Link href="/plans" className="btn-primary px-4 py-1.5 text-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
                <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              {copy.locked.upgrade}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5" aria-label={copy.title}>
      <p className="flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 size-4 shrink-0" aria-hidden>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8h.01M11 12h1v4h1" />
        </svg>
        <span>{copy.sampleNotice}</span>
      </p>

      {/* Active CV Skill Matching Banner */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-accent to-accent-2 text-white shadow-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
              <path d="M12 3v3m0 12v3M3 12h3m12 0h3m-2.6-6.4-2.1 2.1M8.7 15.3l-2.1 2.1m0-10.8 2.1 2.1m6.6 6.6 2.1 2.1" />
            </svg>
          </span>
          {activeResume && activeProfile ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink-strong">
                {copy.cvBanner.activeTitle(activeResume.name, activeProfile.skills.length)}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {activeProfile.skills.slice(0, 8).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-ink"
                  >
                    {skill}
                  </span>
                ))}
                {activeProfile.skills.length > 8 && (
                  <span className="rounded-md bg-surface-muted px-2 py-0.5 text-[11px] tabular-nums text-ink-muted">
                    +{activeProfile.skills.length - 8}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-secondary">{copy.cvBanner.noCvTitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {resumes.length > 0 && (
            <div className="flex items-center gap-2.5" ref={cvDropdownRef}>
              <span className="shrink-0 whitespace-nowrap text-xs font-medium text-ink-muted">
                {copy.cvBanner.switchCv}
              </span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCvDropdownOpen((prev) => !prev)}
                  aria-haspopup="listbox"
                  aria-expanded={cvDropdownOpen}
                  className="inline-flex h-9 min-w-48 items-center justify-between gap-2.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink-strong transition hover:border-line-hover focus:border-accent focus:ring-4 focus:ring-accent/15"
                >
                  <span className="truncate">{activeResume?.name}</span>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`size-3.5 shrink-0 text-ink-muted transition-transform ${cvDropdownOpen ? "rotate-180" : ""}`}
                    aria-hidden
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>

                {cvDropdownOpen && (
                  <div className="absolute right-0 top-full z-30 mt-1.5 w-64 rounded-xl border border-line bg-surface p-2 shadow-lift">
                    <input
                      type="search"
                      value={cvSearchQuery}
                      onChange={(e) => setCvSearchQuery(e.target.value)}
                      placeholder={copy.cvBanner.searchCvPlaceholder}
                      aria-label={copy.cvBanner.searchCvPlaceholder}
                      autoFocus
                      className="input mb-1.5 py-1.5 text-xs"
                    />
                    <ul role="listbox" className="max-h-60 space-y-0.5 overflow-y-auto">
                      {filteredResumes.length === 0 ? (
                        <li className="px-3 py-2.5 text-xs text-ink-muted">{copy.cvBanner.noCvFound}</li>
                      ) : (
                        filteredResumes.map((r) => {
                          const isSelected = r.id === activeResume?.id;
                          return (
                            <li key={r.id} role="option" aria-selected={isSelected}>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveResumeId(r.id);
                                  setCvDropdownOpen(false);
                                  setCvSearchQuery("");
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs transition ${
                                  isSelected
                                    ? "bg-accent-soft font-medium text-accent-ink"
                                    : "text-ink hover:bg-surface-muted"
                                }`}
                              >
                                <div className="min-w-0">
                                  <p className="truncate">{r.name}</p>
                                  <p className="truncate text-[11px] tabular-nums text-ink-muted">
                                    {r.profile.skills.slice(0, 3).join(", ")}
                                  </p>
                                </div>
                                {isSelected && <span aria-hidden className="shrink-0">✓</span>}
                              </button>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
          <Link href="/resumes" className="btn-ghost h-9 px-3.5 py-2 text-xs">
            {activeResume ? copy.cvBanner.manageCv : copy.cvBanner.noCvCta}
          </Link>
        </div>
      </div>

      {/* Search bar: stays under the floating header on desktop. On phones it scrolls away, since three stacked fields would cover most of the screen. */}
      <div ref={searchBarRef} className="relative z-20 lg:sticky lg:top-16 lg:pt-2">
        {searchStuck && <div aria-hidden className="page-backdrop absolute inset-x-0 -top-16 h-[4.75rem]" />}
        <div className="card relative bg-surface/95 p-4 backdrop-blur-md sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            {/* Keyword Search with `/` shortcut & Command Palette */}
            <div className="relative md:col-span-5" ref={searchBoxRef}>
              <label htmlFor="jf-search" className="sr-only">
                {copy.searchPlaceholder}
              </label>
              <div className="relative flex items-center">
                <input
                  ref={searchInputRef}
                  id="jf-search"
                  type="search"
                  value={query}
                  onFocus={() => setCommandPaletteOpen(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setCommandPaletteOpen(true);
                  }}
                  placeholder={copy.searchPlaceholder}
                  className="input pr-12"
                />
                <kbd
                  aria-hidden
                  title={copy.commandPalette.hint}
                  onClick={() => {
                    searchInputRef.current?.focus();
                    setCommandPaletteOpen(true);
                  }}
                  className="pointer-events-auto absolute right-2.5 inline-flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-md border border-line-strong bg-surface-muted px-1.5 font-mono text-[11px] font-medium text-ink-muted"
                >
                  /
                </kbd>
              </div>

              {commandPaletteOpen &&
                (commandSuggestions.roles.length > 0 ||
                  commandSuggestions.skills.length > 0 ||
                  commandSuggestions.companies.length > 0) && (
                  <div
                    role="listbox"
                    aria-label={copy.searchPlaceholder}
                    className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-72 space-y-3 overflow-y-auto rounded-xl border border-line bg-surface p-3 shadow-lift"
                  >
                    {commandSuggestions.skills.length > 0 && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                          {copy.commandPalette.skills}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {commandSuggestions.skills.map((skill) => (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => {
                                setQuery(skill);
                                setCommandPaletteOpen(false);
                              }}
                              className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-ink transition hover:bg-accent hover:text-on-ink"
                            >
                              {skill}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {commandSuggestions.roles.length > 0 && (
                      <div className="border-t border-line pt-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                          {copy.commandPalette.roles}
                        </p>
                        <ul className="mt-1 space-y-0.5">
                          {commandSuggestions.roles.map((role) => (
                            <li key={role}>
                              <button
                                type="button"
                                onClick={() => {
                                  setQuery(role);
                                  setCommandPaletteOpen(false);
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-ink transition hover:bg-surface-muted"
                              >
                                <span className="truncate font-medium text-ink-strong">{role}</span>
                                <span className="font-mono text-[10px] text-ink-muted">↵</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {commandSuggestions.companies.length > 0 && (
                      <div className="border-t border-line pt-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                          {copy.commandPalette.companies}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {commandSuggestions.companies.map((comp) => (
                            <button
                              key={comp}
                              type="button"
                              onClick={() => {
                                setQuery(comp);
                                setCommandPaletteOpen(false);
                              }}
                              className="rounded-lg border border-line bg-surface-muted/60 px-2.5 py-1 text-xs font-medium text-ink-secondary transition hover:border-line-hover hover:text-ink-strong"
                            >
                              {comp}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
            </div>

            {/* 38-Province Location Autocomplete */}
            <div className="relative md:col-span-4" ref={locationBoxRef}>
              <label htmlFor="jf-location" className="sr-only">
                {copy.locationsTitle}
              </label>
              <input
                id="jf-location"
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-controls="jf-location-listbox"
                aria-expanded={locationDropdownOpen}
                value={locationText}
                onChange={(e) => {
                  setLocationText(e.target.value);
                  setLocationDropdownOpen(true);
                }}
                onFocus={() => setLocationDropdownOpen(true)}
                placeholder={
                  selectedLocations.length > 0
                    ? copy.locationSelected(selectedLocations.length)
                    : copy.locationPlaceholder
                }
                className="input"
              />
              {locationDropdownOpen && (
                <ul
                  id="jf-location-listbox"
                  role="listbox"
                  className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-lift"
                >
                  {locationSuggestions.length === 0 ? (
                    <li className="px-3 py-2 text-xs text-ink-muted">{copy.noLocationMatch}</li>
                  ) : (
                    locationSuggestions.map((loc) => {
                      const isSelected = selectedLocations.includes(loc);
                      return (
                        <li key={loc} role="option" aria-selected={isSelected}>
                          <button
                            type="button"
                            onClick={() => addLocation(loc)}
                            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition ${
                              isSelected
                                ? "bg-accent-soft font-medium text-accent-ink"
                                : "text-ink hover:bg-surface-muted"
                            }`}
                          >
                            <span className="truncate">{loc}</span>
                            {isSelected && <span aria-hidden>✓</span>}
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              )}
            </div>

            {/* Salary Filter Dropdown with Preset Ranges + Manual Min/Max Input */}
            <div className="relative md:col-span-3" ref={salaryDropdownRef}>
              <button
                type="button"
                onClick={() => setSalaryDropdownOpen((prev) => !prev)}
                aria-haspopup="dialog"
                aria-expanded={salaryDropdownOpen}
                className="input flex items-center justify-between gap-2 text-left"
              >
                <span className="truncate tabular-nums">{salaryButtonLabel}</span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`size-4 shrink-0 text-ink-muted transition-transform ${salaryDropdownOpen ? "rotate-180" : ""}`}
                  aria-hidden
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {salaryDropdownOpen && (
                <div
                  role="dialog"
                  aria-label={copy.salaryTitle}
                  className="absolute right-0 top-full z-30 mt-1.5 w-72 space-y-3 rounded-xl border border-line bg-surface p-3 shadow-lift"
                >
                  <ul className="space-y-0.5">
                    {(
                      [
                        { id: "all", label: copy.salaryAll },
                        { id: "lt5m", label: copy.salaryLt5 },
                        { id: "5mTo10m", label: copy.salary5To10 },
                        { id: "10mTo20m", label: copy.salary10To20 },
                        { id: "gt20m", label: copy.salaryGt20 },
                      ] as const
                    ).map((opt) => {
                      const isSelected = !parsedCustomMin && !parsedCustomMax && salaryRange === opt.id;
                      return (
                        <li key={opt.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setSalaryRange(opt.id);
                              setCustomSalaryMinInput("");
                              setCustomSalaryMaxInput("");
                              setSalaryDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs tabular-nums transition ${
                              isSelected
                                ? "bg-accent-soft font-medium text-accent-ink"
                                : "text-ink hover:bg-surface-muted"
                            }`}
                          >
                            <span>{opt.label}</span>
                            {isSelected && <span aria-hidden>✓</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="space-y-2 border-t border-line pt-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      {copy.salaryCustomLabel}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="jf-salary-min" className="sr-only">
                          {copy.salaryMinPlaceholder}
                        </label>
                        <input
                          id="jf-salary-min"
                          type="number"
                          min={0}
                          step={500000}
                          value={customSalaryMinInput}
                          onChange={(e) => setCustomSalaryMinInput(e.target.value)}
                          placeholder={copy.salaryMinPlaceholder}
                          className="input px-2.5 py-1.5 text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="jf-salary-max" className="sr-only">
                          {copy.salaryMaxPlaceholder}
                        </label>
                        <input
                          id="jf-salary-max"
                          type="number"
                          min={0}
                          step={500000}
                          value={customSalaryMaxInput}
                          onChange={(e) => setCustomSalaryMaxInput(e.target.value)}
                          placeholder={copy.salaryMaxPlaceholder}
                          className="input px-2.5 py-1.5 text-xs tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      {(customSalaryMinInput || customSalaryMaxInput) && (
                        <button
                          type="button"
                          onClick={() => {
                            setCustomSalaryMinInput("");
                            setCustomSalaryMaxInput("");
                          }}
                          className="btn-ghost px-2.5 py-1 text-xs"
                        >
                          {copy.salaryClear}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSalaryDropdownOpen(false)}
                        className="btn-primary px-3 py-1 text-xs"
                      >
                        {copy.salaryApply}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Selected Location & Job Type Filter Chips */}
          {(selectedLocations.length > 0 ||
            selectedJobTypes.length > 0 ||
            query ||
            experienceLevel !== "all" ||
            salaryRange !== "all" ||
            Boolean(parsedCustomMin) ||
            Boolean(parsedCustomMax)) && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
              {selectedLocations.map((loc) => (
                <span
                  key={loc}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-ink"
                >
                  {loc}
                  <button
                    type="button"
                    onClick={() => removeLocation(loc)}
                    aria-label={`Remove ${loc}`}
                    className="hover:text-ink-strong"
                  >
                    ×
                  </button>
                </span>
              ))}
              {selectedJobTypes.map((type) => (
                <span
                  key={type}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-surface-muted px-2.5 py-1 text-xs font-medium text-ink-secondary"
                >
                  {type}
                  <button
                    type="button"
                    onClick={() => toggleJobType(type)}
                    aria-label={`Remove ${type}`}
                    className="hover:text-ink-strong"
                  >
                    ×
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={resetAllFilters}
                className="ml-auto text-xs font-medium text-accent-ink hover:underline"
              >
                {copy.resetFilters}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Toast message */}
      {toast && (
        <p role="status" aria-live="polite" className="rounded-xl bg-accent-soft px-4 py-2.5 text-sm font-medium text-accent-ink">
          {toast}
        </p>
      )}

      {/* Main Layout: Sidebar Filters + Listings */}
      <div className={mode === "full" ? "grid items-start gap-6 lg:grid-cols-12" : "space-y-4"}>
        {/* Left Sidebar Filters (Full Page Mode - Sticky on Desktop) */}
        {mode === "full" && (
          <aside className="space-y-4 lg:sticky lg:top-[10.25rem] lg:col-span-3 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto">
            <div className="card space-y-5 p-5">
              <div className="flex items-center justify-between">
                <h2 className="section-title">{copy.filtersTitle}</h2>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-medium text-accent-ink hover:underline"
                >
                  {copy.resetFilters}
                </button>
              </div>

              {/* Platforms */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {copy.platformsTitle}
                </h3>
                <div className="mt-2.5 space-y-2">
                  {JOBFINDER_PLATFORMS.map((plat) => {
                    const source = detectJobSource(plat);
                    const count = CURATED_JOBS.filter(
                      (j) => j.sourcePlatform === plat || j.availablePlatforms.includes(plat),
                    ).length;
                    return (
                      <label key={plat} className="flex cursor-pointer items-center justify-between gap-2 text-sm text-ink">
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedPlatforms.includes(plat)}
                            onChange={() => togglePlatform(plat)}
                            className="size-4 rounded border-line-strong accent-accent"
                          />
                          {source && <SourceLogo source={source} />}
                          <span>{plat}</span>
                        </span>
                        <span className="text-xs tabular-nums text-ink-muted">{count}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Employment Types */}
              <div className="border-t border-line pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {copy.jobTypesTitle}
                </h3>
                <div className="mt-2.5 space-y-2">
                  {ALL_JOB_TYPES.map((type) => (
                    <label key={type} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        checked={selectedJobTypes.includes(type)}
                        onChange={() => toggleJobType(type)}
                        className="size-4 rounded border-line-strong accent-accent"
                      />
                      <span className="truncate">{type}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Experience Level */}
              <div className="border-t border-line pt-4">
                <label htmlFor="jf-experience" className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  {copy.experienceTitle}
                </label>
                <select
                  id="jf-experience"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as ExperienceFilter)}
                  className="input mt-2"
                >
                  <option value="all">{copy.experienceAll}</option>
                  <option value="Fresh Graduate">{copy.experienceFresh}</option>
                  <option value="Junior">{copy.experienceJunior}</option>
                  <option value="Mid-Senior">{copy.experienceMid}</option>
                  <option value="Senior">{copy.experienceSenior}</option>
                </select>
              </div>
            </div>
          </aside>
        )}

        {/* Center Listings Column */}
        <div className={mode === "full" ? "space-y-4 lg:col-span-9" : "space-y-4"}>
          {/* Tabs and quick type pills. Not sticky: a second floating bar let the cards show through the gap under the search bar. */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-line/80 bg-surface p-1 shadow-soft" role="tablist">
              {(
                [
                  { id: "all", label: copy.tabs.all(allCount) },
                  { id: "recommended", label: copy.tabs.recommended(recommendedCount) },
                  { id: "saved", label: copy.tabs.saved(savedJobIds.length) },
                ] as const
              ).map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition ${
                      active
                        ? "bg-accent-soft text-accent-ink"
                        : "text-ink-muted hover:text-ink-strong"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {mode === "embedded" && (
              <div className="flex flex-wrap gap-1">
                {["Full Time", "Part Time", "Remote / WFH", "Internship / Magang"].map((type) => {
                  const active = selectedJobTypes.includes(type);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => toggleJobType(type)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? "border-accent bg-accent-soft text-accent-ink"
                          : "border-line bg-surface text-ink-muted hover:border-line-hover hover:text-ink-strong"
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Job Cards */}
          {filteredJobs.length === 0 ? (
            <div className="card p-8 text-center">
              <h3 className="text-base font-semibold text-ink-strong">{copy.empty.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{copy.empty.body}</p>
              <button type="button" onClick={resetAllFilters} className="btn-ghost mt-4 px-4 py-2 text-xs">
                {copy.resetFilters}
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredJobs.map((job) => {
                const matchedSkills = getMatchedSkills(job, activeProfile);
                const matchPct = computeSkillMatch(job, activeProfile);
                const savedEntry = boardMap[job.id];
                const primarySource = detectJobSource(job.sourcePlatform, job.url);
                const salaryStr = formatSalary(job.salaryMin, job.salaryMax);
                const isSavingThis = pending && savingId === job.id;

                return (
                  <li
                    key={job.id}
                    className="card p-4 transition duration-200 hover:border-line-hover hover:shadow-lift sm:p-5"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div className="flex min-w-0 flex-1 items-start gap-3.5">
                        {primarySource ? (
                          <SourceLogo source={primarySource} />
                        ) : (
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-surface-muted text-xs font-bold text-ink-secondary">
                            {job.company[0]}
                          </span>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedJob(job)}
                              className="text-left text-base font-semibold tracking-tight text-ink-strong hover:text-accent-ink hover:underline"
                            >
                              {job.title}
                            </button>
                            {activeProfile && matchPct > 0 && (
                              <span className="rounded-full bg-status-offer-soft px-2.5 py-0.5 text-xs font-semibold tabular-nums text-status-offer-ink">
                                {copy.card.matchBadge(matchPct)}
                              </span>
                            )}
                            {savedEntry && (
                              <Link
                                href={`/applications/${savedEntry.appId}`}
                                className="rounded-full bg-status-applied-soft px-2.5 py-0.5 text-xs font-medium text-status-applied-ink hover:underline"
                              >
                                {copy.card.savedOnBoard(savedEntry.status)}
                              </Link>
                            )}
                          </div>

                          <p className="mt-0.5 text-sm font-medium text-ink-secondary">
                            {job.company} · <span className="text-ink-muted">{job.location}</span>
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="rounded-md bg-surface-muted px-2 py-0.5 font-medium text-ink-secondary">
                              {job.type}
                            </span>
                            <span className="rounded-md bg-surface-muted px-2 py-0.5 font-medium text-ink-secondary">
                              {job.arrangement}
                            </span>
                            <span className="rounded-md bg-surface-muted px-2 py-0.5 font-medium tabular-nums text-ink-muted">
                              {job.experience}
                            </span>
                          </div>

                          <p className="mt-2.5 line-clamp-2 text-sm text-ink-secondary">
                            {job.description[locale]}
                          </p>

                          {/* Skills Row with highlighted CV matches */}
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {job.skills.map((skill) => {
                              const isMatched = matchedSkills.some(
                                (ms) => ms.toLowerCase() === skill.toLowerCase(),
                              );
                              return (
                                <span
                                  key={skill}
                                  className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                                    isMatched
                                      ? "bg-accent-soft text-accent-ink ring-1 ring-accent/30"
                                      : "bg-surface-muted text-ink-muted"
                                  }`}
                                >
                                  {isMatched ? `✓ ${skill}` : skill}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-row items-center justify-between gap-2 sm:flex-col sm:items-end">
                        <p className="text-sm font-semibold tabular-nums text-ink-strong">
                          {salaryStr ?? copy.card.negotiable}
                        </p>
                        {salaryStr && <p className="text-xs text-ink-muted">{copy.card.estimate}</p>}
                      </div>
                    </div>

                    {/* Footer: Available Platforms + Actions */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                        <span>{copy.card.searchOn}</span>
                        {job.availablePlatforms.map((plat) => {
                          const src = detectJobSource(plat);
                          return (
                            <a
                              key={plat}
                              href={jobSearchUrl(plat, job.title, job.location)}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={copy.card.searchRole(job.title, plat)}
                              className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-muted/60 px-2 py-0.5 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink-strong"
                            >
                              {src && <SourceLogo source={src} />}
                              {plat}
                            </a>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedJob(job)}
                          className="btn-ghost px-3 py-1.5 text-xs"
                        >
                          {copy.card.viewDetails}
                        </button>

                        {onSelectForForm && (
                          <button
                            type="button"
                            onClick={() => handlePrefill(job)}
                            className="btn-ghost border-accent/40 bg-accent-soft/60 px-3 py-1.5 text-xs font-medium text-accent-ink hover:bg-accent-soft"
                          >
                            {copy.card.prefillForm}
                          </button>
                        )}

                        {!savedEntry && (
                          <>
                            <button
                              type="button"
                              disabled={isSavingThis}
                              onClick={() => handleQuickSave(job, "WISHLIST")}
                              className="btn-ghost px-3 py-1.5 text-xs"
                            >
                              {isSavingThis ? copy.card.saving : copy.card.saveWishlist}
                            </button>
                            <button
                              type="button"
                              disabled={isSavingThis}
                              onClick={() => handleQuickSave(job, "APPLIED")}
                              className="btn-primary px-3 py-1.5 text-xs"
                            >
                              {isSavingThis ? copy.card.saving : copy.card.saveApplied}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Job Details Modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-ink-strong/40 p-4 backdrop-blur-xs"
          onClick={() => setSelectedJob(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="jf-modal-title"
            className="card max-h-[90vh] w-full max-w-lg overflow-y-auto p-5 shadow-lift sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {detectJobSource(selectedJob.sourcePlatform, selectedJob.url) && (
                  <SourceLogo source={detectJobSource(selectedJob.sourcePlatform, selectedJob.url)!} />
                )}
                <div>
                  <h2 id="jf-modal-title" className="text-lg font-semibold tracking-tight text-ink-strong">
                    {selectedJob.title}
                  </h2>
                  <p className="text-sm text-ink-secondary">
                    {selectedJob.company} · {selectedJob.location}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                aria-label={copy.modal.close}
                className="inline-flex size-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink-strong"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
              <span className="rounded-md bg-surface-muted px-2.5 py-1 font-medium text-ink-secondary">
                {selectedJob.type}
              </span>
              <span className="rounded-md bg-surface-muted px-2.5 py-1 font-medium text-ink-secondary">
                {selectedJob.arrangement}
              </span>
              <span className="rounded-md bg-surface-muted px-2.5 py-1 font-medium tabular-nums text-ink-muted">
                {selectedJob.experience}
              </span>
            </div>

            <div className="mt-4 rounded-xl bg-surface-muted p-3.5">
              <p className="text-xs text-ink-muted">{copy.modal.salaryLabel}</p>
              <p className="mt-0.5 text-base font-semibold tabular-nums text-ink-strong">
                {formatSalary(selectedJob.salaryMin, selectedJob.salaryMax) ?? copy.card.negotiable}
              </p>
            </div>

            <div className="mt-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {copy.modal.descriptionTitle}
              </h3>
              <p className="text-sm leading-relaxed text-ink">{selectedJob.description[locale]}</p>
            </div>

            <div className="mt-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {copy.modal.skillsTitle}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {selectedJob.skills.map((skill) => {
                  const matched = getMatchedSkills(selectedJob, activeProfile).some(
                    (ms) => ms.toLowerCase() === skill.toLowerCase(),
                  );
                  return (
                    <span
                      key={skill}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                        matched
                          ? "bg-accent-soft text-accent-ink ring-1 ring-accent/30"
                          : "bg-surface-muted text-ink-secondary"
                      }`}
                    >
                      {matched ? `✓ ${skill}` : skill}
                    </span>
                  );
                })}
              </div>
              {activeProfile && <p className="text-xs text-ink-muted">{copy.modal.matchedHint}</p>}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
              {onSelectForForm && (
                <button
                  type="button"
                  onClick={() => {
                    handlePrefill(selectedJob);
                    setSelectedJob(null);
                  }}
                  className="btn-ghost text-xs"
                >
                  {copy.card.prefillForm}
                </button>
              )}
              {!boardMap[selectedJob.id] && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleQuickSave(selectedJob, "WISHLIST");
                      setSelectedJob(null);
                    }}
                    className="btn-ghost text-xs"
                  >
                    {copy.card.saveWishlist}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleQuickSave(selectedJob, "APPLIED");
                      setSelectedJob(null);
                    }}
                    className="btn-primary text-xs"
                  >
                    {copy.card.saveApplied}
                  </button>
                </>
              )}
              <a
                href={selectedJob.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost text-xs"
              >
                {copy.card.searchRole(selectedJob.title, selectedJob.sourcePlatform)} ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
