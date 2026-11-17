import { describe, expect, it, vi } from "vitest";
import { isPwnedPassword } from "./pwned";

// SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
const PREFIX = "5BAA6";
const SUFFIX = "1E4C9B93F3F0682250B6CF8331B7EE68FD8";

function respond(body: string, ok = true) {
  return vi.fn(async () => new Response(body, { status: ok ? 200 : 503 })) as unknown as typeof fetch;
}

describe("breached password check", () => {
  it("sends only the 5-character hash prefix", async () => {
    const fetchMock = respond("");
    await isPwnedPassword("password", fetchMock);
    const url = String((fetchMock as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(url).toBe(`https://api.pwnedpasswords.com/range/${PREFIX}`);
    expect(url).not.toContain(SUFFIX);
  });

  it("flags a password whose suffix is listed", async () => {
    expect(await isPwnedPassword("password", respond(`0018A45C4D1DEF81644B54AB7F969B88D65:1\r\n${SUFFIX}:9659365`))).toBe(true);
  });

  it("ignores padding rows with a count of 0", async () => {
    expect(await isPwnedPassword("password", respond(`${SUFFIX}:0`))).toBe(false);
  });

  it("fails open when the service errors or is unreachable", async () => {
    expect(await isPwnedPassword("password", respond("", false))).toBe(false);
    const broken = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await isPwnedPassword("password", broken)).toBe(false);
  });
});
