import { describe, expect, it } from "vitest";
import { decryptSession, encryptSession } from "./token";

const SECRET = "test-secret-that-is-at-least-32-characters";
const later = () => new Date(Date.now() + 60_000).toISOString();

describe("session tokens", () => {
  it("round-trips the user id", async () => {
    const token = await encryptSession({ userId: "u1", expiresAt: later() }, SECRET);
    expect((await decryptSession(token, SECRET))?.userId).toBe("u1");
  });

  it("rejects tokens signed with another secret", async () => {
    const token = await encryptSession({ userId: "u1", expiresAt: later() }, SECRET);
    expect(await decryptSession(token, SECRET.replace("test", "evil"))).toBeNull();
  });

  it("rejects expired, tampered, or missing tokens", async () => {
    const expired = await encryptSession(
      { userId: "u1", expiresAt: new Date(Date.now() - 1000).toISOString() },
      SECRET,
    );
    expect(await decryptSession(expired, SECRET)).toBeNull();

    const token = await encryptSession({ userId: "u1", expiresAt: later() }, SECRET);
    expect(await decryptSession(token.slice(0, -2) + "xx", SECRET)).toBeNull();
    expect(await decryptSession(undefined, SECRET)).toBeNull();
  });

  it("refuses to sign with a weak secret", async () => {
    await expect(encryptSession({ userId: "u1", expiresAt: later() }, "short")).rejects.toThrow();
  });
});
