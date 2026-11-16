"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { moveApplication } from "@/actions/applications";
import { STATUSES, STATUS_META, moveCard, type Status } from "@/lib/domain";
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

export function Board({ initial }: { initial: BoardCard[] }) {
  const { t } = useI18n();
  const [cards, setCards] = useState(initial);
  const [dragId, setDragId] = useState<string | null>(null);
  const [target, setTarget] = useState<DropTarget>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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

  function drop() {
    if (!dragId || !target) return reset();
    const id = dragId;
    const { status } = target;
    // The drop index counts the dragged card itself when moving inside one
    // column; moveCard expects the index in the column *without* it.
    const from = columns[status].findIndex((c) => c.id === id);
    const index = from !== -1 && from < target.index ? target.index - 1 : target.index;
    const before = cards;
    // Optimistic update with the same function the server uses.
    const changes = new Map(moveCard(cards, id, status, index).map((c) => [c.id, c]));
    setCards(cards.map((c) => ({ ...c, ...changes.get(c.id) })));
    reset();

    startTransition(async () => {
      try {
        await moveApplication(id, status, index);
        setError(null);
      } catch {
        setCards(before);
        setError(t.board.moveFailed);
      }
    });
  }

  function reset() {
    setDragId(null);
    setTarget(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.board.search}
          className="input sm:max-w-xs"
          aria-label={t.board.searchLabel}
        />
        {query && <p className="text-xs text-ink-muted">{t.board.dragDisabled}</p>}
        {pending && <span className="text-xs text-ink-muted">{t.board.saving}</span>}
        {error && <span role="alert" className="text-xs text-error">{error}</span>}
      </div>

      <div className="grid grid-flow-col auto-cols-[minmax(210px,1fr)] gap-4 overflow-x-auto pb-4">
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
