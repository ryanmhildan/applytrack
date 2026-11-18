"use client";

import { useEffect, useRef, useState } from "react";
import { bookmarkletHref } from "@/lib/bookmarklet";
import { useI18n } from "@/i18n/client";

/** Collapsible "Save from any job page" help with a draggable bookmarklet button. */
export function BookmarkletInstall() {
  const { t } = useI18n();
  const copy = t.application.import.bookmarklet;
  const link = useRef<HTMLAnchorElement>(null);
  const [nudge, setNudge] = useState(false);

  // React refuses javascript: URLs in href, so the bookmark target is set on the element directly.
  useEffect(() => {
    link.current?.setAttribute("href", bookmarkletHref(window.location.origin));
  }, []);

  return (
    <details className="group mt-3 text-sm">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 font-medium text-accent-ink hover:underline [&::-webkit-details-marker]:hidden">
        <svg aria-hidden viewBox="0 0 24 24" className="size-4 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 6 6 6-6 6" />
        </svg>
        {copy.summary}
      </summary>
      <div className="mt-3 space-y-3 rounded-xl border border-line bg-surface p-4">
        <p className="text-ink-secondary">{copy.body}</p>
        <ol className="list-decimal space-y-1 pl-5 text-ink-secondary">
          <li>{copy.step1}</li>
          <li>{copy.step2}</li>
        </ol>
        <div className="flex flex-wrap items-center gap-3">
          <a
            ref={link}
            // Dragged to the bookmarks bar, not clicked here.
            onClick={(e) => {
              e.preventDefault();
              setNudge(true);
            }}
            className="inline-flex cursor-grab items-center gap-2 rounded-xl border border-dashed border-accent/60 bg-accent-soft px-4 py-2 font-semibold text-accent-ink active:cursor-grabbing"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
            {copy.button}
          </a>
          <span aria-live="polite" className={`text-xs ${nudge ? "text-status-interview-ink" : "text-ink-muted"}`}>
            {nudge ? copy.dragNotClick : copy.desktopOnly}
          </span>
        </div>
      </div>
    </details>
  );
}
