import { describe, expect, it } from "vitest";
import { buildHeatmap, heatLevel } from "./activity-heatmap";

const JAKARTA = "Asia/Jakarta";
// Thursday 2026-11-19, 10:00 in Jakarta.
const NOW = new Date("2026-11-19T03:00:00Z");

describe("activity heatmap", () => {
  it("ends on the current week, Monday first, with the rest of the week marked future", () => {
    const map = buildHeatmap([], NOW, JAKARTA, 2);
    expect(map.weeks).toHaveLength(2);
    const last = map.weeks.at(-1)!;
    expect(last[0].date).toBe("2026-11-16"); // Monday
    expect(last[3]).toMatchObject({ date: "2026-11-19", future: false });
    expect(last[4]).toMatchObject({ date: "2026-11-20", future: true });
    expect(map.weeks[0][0].date).toBe("2026-11-09");
  });

  it("counts by the user's calendar day, not UTC", () => {
    // 18:00 UTC on the 17th is already the 18th in Jakarta.
    const map = buildHeatmap([new Date("2026-11-17T18:00:00Z"), new Date("2026-11-18T01:00:00Z")], NOW, JAKARTA, 1);
    const days = Object.fromEntries(map.weeks[0].map((d) => [d.date, d.count]));
    expect(days["2026-11-17"]).toBe(0);
    expect(days["2026-11-18"]).toBe(2);
  });

  it("sums totals, active days and the longest streak, ignoring anything outside the window", () => {
    const at = (date: string, n = 1) => Array.from({ length: n }, () => new Date(`${date}T03:00:00Z`));
    const map = buildHeatmap(
      [...at("2026-11-10"), ...at("2026-11-11", 3), ...at("2026-11-12"), ...at("2026-11-17"), ...at("2025-01-01")],
      NOW,
      JAKARTA,
      2,
    );
    expect(map.total).toBe(6);
    expect(map.activeDays).toBe(4);
    expect(map.longestStreak).toBe(3);
    // The busiest day gets the top level.
    expect(map.weeks[0].find((d) => d.date === "2026-11-11")!.level).toBe(4);
  });

  it("scales levels to the busiest day", () => {
    expect(heatLevel(0, 8)).toBe(0);
    expect(heatLevel(1, 8)).toBe(1);
    expect(heatLevel(4, 8)).toBe(2);
    expect(heatLevel(8, 8)).toBe(4);
    expect(heatLevel(1, 1)).toBe(4);
  });
});
