import { describe, expect, it } from "vitest";
import { EMAIL_RULE, lockRemaining, minutesLeft, recordFailure, type ThrottleState } from "./rate-limit";

const at = (minutes: number) => new Date(Date.UTC(2026, 0, 1, 12, minutes));

function fail(times: number, start: ThrottleState | null = null, minute = 0) {
  let state = start;
  for (let i = 0; i < times; i++) state = recordFailure(state, EMAIL_RULE, at(minute));
  return state!;
}

describe("login rate limit", () => {
  it("allows sign-in until the failure limit is reached", () => {
    const four = fail(4);
    expect(four.failures).toBe(4);
    expect(lockRemaining(four, at(0))).toBe(0);
  });

  it("locks for 15 minutes on the fifth failure", () => {
    const five = fail(5);
    expect(lockRemaining(five, at(0))).toBe(15 * 60_000);
    expect(lockRemaining(five, at(10))).toBe(5 * 60_000);
    expect(lockRemaining(five, at(15))).toBe(0);
  });

  it("starts a fresh window once the old one has passed", () => {
    const old = fail(4, null, 0);
    const later = recordFailure(old, EMAIL_RULE, at(20));
    expect(later.failures).toBe(1);
    expect(lockRemaining(later, at(20))).toBe(0);
  });

  it("counts from scratch after a lock has run out", () => {
    const locked = fail(5, null, 0);
    const after = recordFailure(locked, EMAIL_RULE, at(16));
    expect(after.failures).toBe(1);
    expect(after.lockedUntil).toBeNull();
  });

  it("rounds the remaining time up to whole minutes", () => {
    expect(minutesLeft(1)).toBe(1);
    expect(minutesLeft(60_000)).toBe(1);
    expect(minutesLeft(60_001)).toBe(2);
  });
});
