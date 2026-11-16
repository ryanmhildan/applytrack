import { describe, expect, it } from "vitest";
import {
  computeStats,
  formatSalary,
  moveCard,
  needsFollowUp,
  startOfWeek,
  type Card,
  type Status,
} from "./domain";

const NOW = new Date("2026-11-15T12:00:00"); // a Sunday
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);

describe("needsFollowUp", () => {
  const app = (status: Status, idleDays: number) => ({
    status,
    appliedAt: daysAgo(idleDays),
    updatedAt: daysAgo(idleDays),
  });

  it("flags APPLIED items idle for 14+ days", () => {
    expect(needsFollowUp(app("APPLIED", 14), NOW)).toBe(true);
    expect(needsFollowUp(app("APPLIED", 13), NOW)).toBe(false);
  });

  it("uses the user's own threshold when given", () => {
    expect(needsFollowUp(app("APPLIED", 7), NOW, 7)).toBe(true);
    expect(needsFollowUp(app("APPLIED", 6), NOW, 7)).toBe(false);
    expect(needsFollowUp(app("APPLIED", 20), NOW, 30)).toBe(false);
  });

  it("ignores other statuses no matter how old", () => {
    for (const s of ["WISHLIST", "INTERVIEW", "OFFER", "REJECTED"] as const) {
      expect(needsFollowUp(app(s, 60), NOW)).toBe(false);
    }
  });
});

describe("startOfWeek", () => {
  it("returns Monday 00:00 of the same week", () => {
    const monday = startOfWeek(NOW);
    expect(monday.getDay()).toBe(1);
    expect(monday.getDate()).toBe(9);
    expect(monday.getHours()).toBe(0);
  });
});

describe("computeStats", () => {
  it("returns zeros for an empty list without dividing by zero", () => {
    const s = computeStats([], NOW);
    expect(s.total).toBe(0);
    expect(s.responseRate).toBe(0);
    expect(s.weekly).toHaveLength(8);
  });

  it("calculates funnel rates against submitted applications only", () => {
    const make = (status: Status) => ({ status, appliedAt: daysAgo(1), updatedAt: NOW });
    const s = computeStats(
      [
        make("WISHLIST"),
        make("WISHLIST"),
        make("APPLIED"),
        make("APPLIED"),
        make("INTERVIEW"),
        make("OFFER"),
        make("REJECTED"),
        make("REJECTED"),
      ],
      NOW,
    );
    expect(s.total).toBe(8);
    expect(s.submitted).toBe(6);
    expect(s.responseRate).toBe(67); // 4 of 6 heard back
    expect(s.interviewRate).toBe(33); // 2 of 6
    expect(s.offerRate).toBe(17); // 1 of 6
  });

  it("buckets applications into the right week and drops old ones", () => {
    const s = computeStats(
      [
        { status: "APPLIED", appliedAt: daysAgo(0), updatedAt: NOW },
        { status: "APPLIED", appliedAt: daysAgo(3), updatedAt: NOW },
        { status: "APPLIED", appliedAt: daysAgo(7), updatedAt: NOW },
        { status: "APPLIED", appliedAt: daysAgo(400), updatedAt: NOW },
        { status: "WISHLIST", appliedAt: null, updatedAt: NOW },
      ],
      NOW,
    );
    expect(s.weekly.at(-1)!.count).toBe(2);
    expect(s.weekly.at(-2)!.count).toBe(1);
    expect(s.weekly.reduce((n, w) => n + w.count, 0)).toBe(3);
  });
});

describe("moveCard", () => {
  const board: Card[] = [
    { id: "a", status: "WISHLIST", position: 0 },
    { id: "b", status: "WISHLIST", position: 1 },
    { id: "c", status: "WISHLIST", position: 2 },
    { id: "x", status: "APPLIED", position: 0 },
    { id: "y", status: "APPLIED", position: 1 },
  ];

  /** Applies the returned changes and lists ids per column in order. */
  function apply(changes: Card[]) {
    const byId = new Map(board.map((c) => [c.id, c]));
    for (const c of changes) byId.set(c.id, c);
    const col = (s: Status) =>
      [...byId.values()]
        .filter((c) => c.status === s)
        .sort((p, q) => p.position - q.position)
        .map((c) => c.id);
    return { wishlist: col("WISHLIST"), applied: col("APPLIED") };
  }

  it("moves a card into another column at the given index", () => {
    const result = apply(moveCard(board, "b", "APPLIED", 1));
    expect(result.wishlist).toEqual(["a", "c"]);
    expect(result.applied).toEqual(["x", "b", "y"]);
  });

  it("reorders within the same column", () => {
    expect(apply(moveCard(board, "a", "WISHLIST", 2)).wishlist).toEqual(["b", "c", "a"]);
    expect(apply(moveCard(board, "c", "WISHLIST", 0)).wishlist).toEqual(["c", "a", "b"]);
  });

  it("clamps out-of-range indexes to the end", () => {
    expect(apply(moveCard(board, "a", "APPLIED", 99)).applied).toEqual(["x", "y", "a"]);
  });

  it("returns only cards that actually changed", () => {
    const changes = moveCard(board, "c", "APPLIED", 2);
    expect(changes.map((c) => c.id)).toEqual(["c"]);
  });

  it("returns nothing when dropped where it already is", () => {
    expect(moveCard(board, "b", "WISHLIST", 1)).toEqual([]);
  });

  it("throws for unknown cards", () => {
    expect(() => moveCard(board, "nope", "APPLIED", 0)).toThrow();
  });
});

describe("formatSalary", () => {
  it("formats ranges and open-ended values in rupiah", () => {
    expect(formatSalary(10_000_000, 15_000_000)).toMatch(/10\.000\.000.*15\.000\.000/);
    expect(formatSalary(10_000_000, null)).toMatch(/^≥/);
    expect(formatSalary(null, 15_000_000)).toMatch(/^≤/);
    expect(formatSalary(null, null)).toBeNull();
  });
});
