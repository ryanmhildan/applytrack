"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

export type ApplicationTab = { id: string; label: string; panel: ReactNode };

/**
 * The sections of the application page. The chosen tab is kept in `?tab=` so a
 * link or a reload opens the same one; panels stay mounted (only hidden) so a
 * half-filled form survives a look at another tab. Each tab is a real link to
 * its `?tab=`, so it still works before the page's JavaScript has loaded.
 */
export function ApplicationTabs({ tabs, initial, label }: { tabs: ApplicationTab[]; initial: string; label: string }) {
  const [active, setActive] = useState(tabs.some((tab) => tab.id === initial) ? initial : tabs[0].id);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);

  function select(id: string) {
    setActive(id);
    const url = new URL(window.location.href);
    if (id === tabs[0].id) url.searchParams.delete("tab");
    else url.searchParams.set("tab", id);
    // null lets Next fold the new address into its router, so a later refresh keeps it.
    window.history.replaceState(null, "", url);
  }

  // Arrow keys move between tabs (and select them), Home and End jump to the ends.
  // A plain click switches in place; Ctrl/Cmd/Shift-click still opens the link elsewhere.
  function onClick(e: MouseEvent<HTMLAnchorElement>, id: string) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    select(id);
  }

  function onKeyDown(e: KeyboardEvent<HTMLAnchorElement>, index: number) {
    const last = tabs.length - 1;
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(tabs[next].id);
    links.current[next]?.focus();
  }

  return (
    <div className="space-y-5">
      {/* The base line is an inset shadow, not a border: the tabs' own 2px underline then sits on it without overflowing (which made a scrollbar appear). */}
      <div role="tablist" aria-label={label} className="flex gap-1 overflow-x-auto shadow-[inset_0_-1px_0_var(--color-line)]">
        {tabs.map((tab, i) => {
          const selected = tab.id === active;
          return (
            <a
              key={tab.id}
              ref={(el) => {
                links.current[i] = el;
              }}
              href={`?tab=${tab.id}`}
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={(e) => onClick(e, tab.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`shrink-0 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition sm:px-4 ${
                selected ? "border-accent text-ink-strong" : "border-transparent text-ink-muted hover:border-line-strong hover:text-ink-strong"
              }`}
            >
              {tab.label}
            </a>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} role="tabpanel" id={`panel-${tab.id}`} aria-labelledby={`tab-${tab.id}`} hidden={tab.id !== active}>
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
