"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { moveApplication } from "@/actions/applications";
import { STATUSES, STATUS_META, isStatus, moveCard, type Status } from "@/lib/domain";
import { detectJobSource } from "@/lib/job-sources";
import { SourceLogo } from "./source-logo";
import { StatusIcon } from "./status-icon";
import { useI18n } from "@/i18n/client";

type BoardCard = {
  id: string;
  company: string;
  role: string;
  location: string | null;
  source: string | null;
  jobUrl: string | null;
  status: Status;
  position: number;
  updatedAt: string;
};

type DropTarget = { status: Status; index: number } | null;

/** The usual next step for a card; offers and rejections are final. */
const NEXT_STATUS: Partial<Record<Status, Status>> = {
  WISHLIST: "APPLIED",
  APPLIED: "INTERVIEW",
  INTERVIEW: "OFFER",
};

export function Board({ initial }: { initial: BoardCard[] }) {
  const { t } = useI18n();
  const params = useSearchParams();
  const [cards, setCards] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<DropTarget>(null);
  const [query, setQuery] = useState("");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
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
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, []);

  const commandSuggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const companies = [...new Set(cards.map((c) => c.company).filter(Boolean))]
      .filter((c) => !q || c.toLowerCase().includes(q))
      .slice(0, 6);
    const roles = [...new Set(cards.map((c) => c.role).filter(Boolean))]
      .filter((r) => !q || r.toLowerCase().includes(q))
      .slice(0, 5);
    const sourcesAndLocations = [
      ...new Set(
        cards
          .flatMap((c) => [c.source, c.location])
          .filter((v): v is string => Boolean(v && v.trim())),
      ),
    ]
      .filter((s) => !q || s.toLowerCase().includes(q))
      .slice(0, 6);
    return { companies, roles, sourcesAndLocations };
  }, [cards, query]);
  // Phone layout: one status at a time, chosen from the tabs (kept in ?status= so back/links work).
  const [tab, setTab] = useState<Status>(() => {
    const fromUrl = params.get("status");
    if (isStatus(fromUrl)) return fromUrl;
    return STATUSES.find((s) => initial.some((c) => c.status === s)) ?? "WISHLIST";
  });
  const [sheetCard, setSheetCard] = useState<BoardCard | null>(null);

  // Server is the source of truth: resync when revalidation sends new props.
  const [synced, setSynced] = useState(initial);
  if (synced !== initial) {
    setSynced(initial);
    setCards(initial);
  }

  const columns = useMemo(() => {
    const q = query.trim().toLowerCase();
    const visible = q
      ? cards.filter((c) => `${c.company} ${c.role} ${c.location ?? ""} ${c.source ?? ""}`.toLowerCase().includes(q))
      : cards;
    return Object.fromEntries(
      STATUSES.map((s) => [
        s,
        visible.filter((c) => c.status === s).sort((a, b) => a.position - b.position),
      ]),
    ) as Record<Status, BoardCard[]>;
  }, [cards, query]);

  /** Optimistic move with the same function the server uses; rolls back if saving fails. */
  function move(id: string, status: Status, index: number) {
    const before = cards;
    const changes = new Map(moveCard(cards, id, status, index).map((c) => [c.id, c]));
    setCards(cards.map((c) => ({ ...c, ...changes.get(c.id) })));

    startTransition(async () => {
      try {
        await moveApplication(id, status, index);
        setError(null);
      } catch {
        setCards(before);
        setNotice(null);
        setError(t.board.moveFailed);
      }
    });
  }

  function drop() {
    if (!dragId || !target) return reset();
    const id = dragId;
    const { status } = target;
    // The drop index counts the dragged card itself when moving inside one
    // column; moveCard expects the index in the column *without* it.
    const from = columns[status].findIndex((c) => c.id === id);
    const index = from !== -1 && from < target.index ? target.index - 1 : target.index;
    reset();
    move(id, status, index);
  }

  /** Phone: send a card to the end of another status column. */
  function moveTo(card: BoardCard, status: Status) {
    setSheetCard(null);
    if (card.status === status) return;
    const end = cards.filter((c) => c.status === status).length;
    move(card.id, status, end);
    setNotice(t.board.moved(card.company, STATUS_META[status].label));
  }

  function reset() {
    setDragId(null);
    setTarget(null);
  }

  function selectTab(status: Status) {
    setTab(status);
    setNotice(null);
    const url = new URL(window.location.href);
    url.searchParams.set("status", status);
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="relative w-full sm:max-w-xs" ref={searchBoxRef}>
          <div className="relative flex items-center">
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onFocus={() => setCommandPaletteOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setCommandPaletteOpen(true);
              }}
              placeholder={t.board.search}
              className="input pr-12"
              aria-label={t.board.searchLabel}
            />
            <kbd
              aria-hidden
              title={t.board.commandPalette.hint}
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
            (commandSuggestions.companies.length > 0 ||
              commandSuggestions.roles.length > 0 ||
              commandSuggestions.sourcesAndLocations.length > 0) && (
              <div
                role="listbox"
                aria-label={t.board.searchLabel}
                className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-72 space-y-3 overflow-y-auto rounded-xl border border-line bg-surface p-3 shadow-lift"
              >
                {commandSuggestions.companies.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      {t.board.commandPalette.companies}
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
                          className="rounded-lg bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-ink transition hover:bg-accent hover:text-on-ink"
                        >
                          {comp}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {commandSuggestions.roles.length > 0 && (
                  <div className={commandSuggestions.companies.length > 0 ? "border-t border-line pt-2.5" : ""}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      {t.board.commandPalette.roles}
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

                {commandSuggestions.sourcesAndLocations.length > 0 && (
                  <div
                    className={
                      commandSuggestions.companies.length > 0 || commandSuggestions.roles.length > 0
                        ? "border-t border-line pt-2.5"
                        : ""
                    }
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                      {t.board.commandPalette.sources}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {commandSuggestions.sourcesAndLocations.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => {
                            setQuery(item);
                            setCommandPaletteOpen(false);
                          }}
                          className="rounded-lg border border-line bg-surface-muted/60 px-2.5 py-1 text-xs font-medium text-ink-secondary transition hover:border-line-hover hover:text-ink-strong"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
        </div>
        {query && <p className="hidden text-xs text-ink-muted md:block">{t.board.dragDisabled}</p>}
        {pending && <span className="text-xs text-ink-muted">{t.board.saving}</span>}
        {error && <span role="alert" className="text-xs text-error">{error}</span>}
      </div>

      {/* Phone: status tabs + one list, no sideways scrolling. Tabs stick just below the floating pill header. */}
      <div className="md:hidden">
        <div role="tablist" aria-label={t.board.tabsLabel} className="sticky top-16 z-10 -mx-4 grid grid-cols-5 gap-1 border-b border-line bg-page/95 px-4 py-2 backdrop-blur">
          {STATUSES.map((status) => {
            const active = status === tab;
            return (
              <button
                key={status}
                type="button"
                role="tab"
                id={`tab-${status}`}
                aria-selected={active}
                aria-controls="board-panel"
                onClick={() => selectTab(status)}
                className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors ${
                  active ? "bg-surface shadow-soft ring-1 ring-line" : "hover:bg-surface-muted"
                }`}
              >
                <span className="flex items-center gap-1">
                  <StatusIcon status={status} className="size-5 rounded-md" />
                  <span className={`text-sm font-semibold tabular-nums ${active ? "text-ink-strong" : "text-ink-secondary"}`}>{columns[status].length}</span>
                </span>
                <span className={`max-w-full truncate text-[11px] leading-none ${active ? "font-medium text-ink-strong" : "text-ink-muted"}`}>
                  {STATUS_META[status].label}
                </span>
              </button>
            );
          })}
        </div>

        <p aria-live="polite" className="sr-only">
          {notice}
        </p>
        {notice && <p className="mt-3 rounded-lg bg-accent-soft px-3 py-2 text-xs font-medium text-accent-ink">{notice}</p>}

        <ol id="board-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="mt-3 space-y-2.5">
          {columns[tab].map((card) => {
            const next = NEXT_STATUS[card.status];
            return (
              <li key={card.id} className="rounded-xl border border-line bg-surface shadow-soft">
                <div className="flex items-start gap-2 p-3.5 pb-2">
                  <Link href={`/applications/${card.id}`} className="min-w-0 flex-1">
                    <p className="font-medium leading-snug text-ink-strong">{card.company}</p>
                    <p className="text-sm text-ink-secondary">{card.role}</p>
                    {card.location && <p className="mt-1 text-xs text-ink-muted">{card.location}</p>}
                  </Link>
                  <CardSource source={card.source} jobUrl={card.jobUrl} />
                </div>
                <div className="flex items-center gap-2 border-t border-line px-3.5 py-2">
                  {next ? (
                    <button
                      type="button"
                      onClick={() => moveTo(card, next)}
                      className="inline-flex min-h-10 flex-1 items-center gap-2 rounded-lg px-2 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-soft"
                    >
                      <StatusIcon status={next} className="size-6 rounded-md" />
                      {t.board.moveTo(STATUS_META[next].label)}
                    </button>
                  ) : (
                    <span className="flex-1 px-2 text-xs text-ink-muted">{t.board.finalStage}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSheetCard(card)}
                    aria-label={t.board.changeStatusFor(card.company)}
                    className="inline-flex size-10 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink-strong"
                  >
                    <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="currentColor">
                      <circle cx="5" cy="12" r="1.8" />
                      <circle cx="12" cy="12" r="1.8" />
                      <circle cx="19" cy="12" r="1.8" />
                    </svg>
                  </button>
                </div>
              </li>
            );
          })}
          {columns[tab].length === 0 && (
            <li className="rounded-xl border border-dashed border-line-strong p-8 text-center text-sm text-ink-muted">
              {query ? t.board.noMatches : t.board.emptyStatus(STATUS_META[tab].label)}
            </li>
          )}
        </ol>

        <StatusSheet card={sheetCard} onPick={moveTo} onClose={() => setSheetCard(null)} />
      </div>

      {/* Tablet and up: the kanban board with drag and drop. */}
      <div className="hidden auto-cols-[minmax(210px,1fr)] grid-flow-col gap-4 overflow-x-auto pb-4 md:grid">
        {STATUSES.map((status) => {
          const list = columns[status];
          const isTarget = target?.status === status;
          return (
            <section
              key={status}
              aria-label={STATUS_META[status].label}
              onDragOver={(e) => {
                if (!dragId) return;
                e.preventDefault();
                // Dropping on empty space in a column puts the card at the end.
                // Cards handle their own dragover (and stop propagation).
                setTarget({ status, index: list.length });
              }}
              onDrop={(e) => {
                e.preventDefault();
                drop();
              }}
              className={`flex min-h-[60vh] flex-col rounded-2xl border border-line/60 p-2.5 transition duration-200 ${
                isTarget ? "bg-surface-drop" : "bg-surface-muted/80"
              }`}
            >
              <header className="flex items-center gap-2.5 px-1.5 py-1.5 text-sm font-semibold text-ink-strong">
                <StatusIcon status={status} />
                {STATUS_META[status].label}
                <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs tabular-nums text-ink-muted">{list.length}</span>
              </header>

              <ol className="flex flex-1 flex-col gap-2">
                {list.map((card, i) => (
                  <li
                    key={card.id}
                    draggable={!query}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      setDragId(card.id);
                    }}
                    onDragEnd={reset}
                    onDragOver={(e) => {
                      if (!dragId) return;
                      e.preventDefault();
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const after = e.clientY > rect.top + rect.height / 2;
                      setTarget({ status, index: after ? i + 1 : i });
                    }}
                    className={`group relative ${dragId === card.id ? "opacity-40" : ""}`}
                  >
                    {isTarget && target.index === i && <DropLine />}
                    <Link
                      href={`/applications/${card.id}`}
                      draggable={false}
                      className="block rounded-xl border border-line bg-surface p-3.5 shadow-soft transition duration-200 hover:-translate-y-0.5 hover:border-line-hover hover:shadow-lift"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 font-medium leading-snug text-ink-strong">{card.company}</p>
                        <CardSource source={card.source} jobUrl={card.jobUrl} />
                      </div>
                      <p className="text-sm text-ink-secondary">{card.role}</p>
                      {card.location && <p className="mt-1 text-xs text-ink-muted">{card.location}</p>}
                    </Link>
                    {isTarget && target.index === list.length && i === list.length - 1 && <DropLine bottom />}
                  </li>
                ))}
                {list.length === 0 && (
                  <li className="rounded-xl border border-dashed border-line-strong p-5 text-center text-xs text-ink-muted">
                    {isTarget ? t.board.dropHere : t.board.empty}
                  </li>
                )}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** Bottom sheet listing every status, for moving a card on a phone. */
function StatusSheet({ card, onPick, onClose }: { card: BoardCard | null; onPick: (card: BoardCard, status: Status) => void; onClose: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (card && !dialog.open) dialog.showModal();
    if (!card && dialog.open) dialog.close();
  }, [card]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // A tap on the backdrop lands on the dialog element itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="status-sheet-title"
      className="m-0 mt-auto w-full max-w-none rounded-t-2xl border-t border-line bg-surface p-0 text-ink backdrop:bg-black/40 open:animate-sheet-up"
    >
      {card && (
        <div className="px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <div aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-full bg-line-strong" />
          <h2 id="status-sheet-title" className="text-base font-semibold text-ink-strong">
            {t.board.sheetTitle}
          </h2>
          <p className="truncate text-sm text-ink-secondary">
            {card.company} · {card.role}
          </p>
          <ul className="mt-3 space-y-1">
            {STATUSES.map((status) => {
              const current = status === card.status;
              return (
                <li key={status}>
                  <button
                    type="button"
                    onClick={() => onPick(card, status)}
                    aria-current={current || undefined}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition-colors ${
                      current ? "bg-surface-muted font-medium text-ink-strong" : "text-ink hover:bg-surface-muted"
                    }`}
                  >
                    <StatusIcon status={status} />
                    {STATUS_META[status].label}
                    {current && <span className="ml-auto text-xs text-ink-muted">{t.board.current}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={onClose} className="btn-ghost mt-3 w-full py-3">
            {t.board.cancel}
          </button>
        </div>
      )}
    </dialog>
  );
}

function CardSource({ source, jobUrl }: { source: string | null; jobUrl: string | null }) {
  const detected = detectJobSource(source, jobUrl);
  return detected ? <SourceLogo source={detected} /> : null;
}

function DropLine({ bottom = false }: { bottom?: boolean }) {
  return (
    <div
      className={`absolute inset-x-0 h-0.5 rounded bg-accent ${bottom ? "-bottom-1.5" : "-top-1.5"}`}
    />
  );
}
