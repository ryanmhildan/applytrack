import { STATUS_META, type Status } from "@/lib/domain";

// 24×24 stroke icons, one per pipeline stage.
const PATHS: Record<Status, React.ReactNode> = {
  // Bookmark: saved for later
  WISHLIST: <path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />,
  // Paper plane: application sent
  APPLIED: (
    <>
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4z" />
    </>
  ),
  // Chat bubbles: talking with the company
  INTERVIEW: (
    <>
      <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.9-.9L3 21l1.9-4.9A8.4 8.4 0 1 1 21 11.5z" />
      <path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01" />
    </>
  ),
  // Trophy: got the offer
  OFFER: (
    <>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
    </>
  ),
  // Circled cross: rejected
  REJECTED: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15 9-6 6M9 9l6 6" />
    </>
  ),
};

/** Status icon on a soft tile in the status colour. Decorative: always shown next to the status label. */
export function StatusIcon({ status, className = "size-7 rounded-lg" }: { status: Status; className?: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center ${STATUS_META[status].badge} ${className}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-[58%]">
        {PATHS[status]}
      </svg>
    </span>
  );
}
