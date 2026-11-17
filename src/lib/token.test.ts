import { describe, expect, it } from "vitest";
import { decryptSession, encryptSession } from "./token";

const SECRET = "test-secret-that-is-at-least-32-characters";
const later = () => new Date(Date.now() + 60_000).toISOString();

describe("session tokens", () => {
  it("round-trips the user id", async () => {
    const token = await encryptSession({ userId: "u1", expiresAt: later(), version: 0 }, SECRET);
    expect((await decryptSession(token, SECRET))?.userId).toBe("u1");
  });

  it("rejects tokens signed with another secret", async () => {
    const token = await encryptSession({ userId: "u1", expiresAt: later(), version: 0 }, SECRET);
    expect(await decryptSession(token, SECRET.replace("test", "evil"))).toBeNull();
  });

  it("rejects expired, tampered, or missing tokens", async () => {
    const expired = await encryptSession(
      { userId: "u1", expiresAt: new Date(Date.now() - 1000).toISOString(), version: 0 },
      SECRET,
    );
    expect(await decryptSession(expired, SECRET)).toBeNull();

    const token = await encryptSession({ userId: "u1", expiresAt: later(), version: 0 }, SECRET);
    expect(await decryptSession(token.slice(0, -2) + "xx", SECRET)).toBeNull();
    expect(await decryptSession(undefined, SECRET)).toBeNull();
  });

  it("carries the session version, treating old tokens as version 0", async () => {
    const token = await encryptSession({ userId: "u1", expiresAt: later(), version: 3 }, SECRET);
    expect((await decryptSession(token, SECRET))?.version).toBe(3);

    const { SignJWT } = await import("jose");
    const legacy = await new SignJWT({ userId: "u1", expiresAt: later() })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("1m")
      .sign(new TextEncoder().encode(SECRET));
    expect((await decryptSession(legacy, SECRET))?.version).toBe(0);
  });

  it("refuses to sign with a weak secret", async () => {
    await expect(encryptSession({ userId: "u1", expiresAt: later(), version: 0 }, "short")).rejects.toThrow();
  });
});
