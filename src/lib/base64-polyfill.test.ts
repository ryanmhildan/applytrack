import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import "./base64-polyfill";

const fromBase64 = Uint8Array.fromBase64!;

describe("Uint8Array base64 helpers", () => {
  it("encode like Buffer in both alphabets, with and without padding", () => {
    for (let n = 0; n < 40; n++) {
      const bytes = new Uint8Array(randomBytes(n));
      const buf = Buffer.from(bytes);
      expect(bytes.toBase64!()).toBe(buf.toString("base64"));
      expect(bytes.toBase64!({ alphabet: "base64url", omitPadding: true })).toBe(buf.toString("base64url"));
      expect(bytes.toBase64!({ alphabet: "base64url" })).toBe(buf.toString("base64url").padEnd(Math.ceil(buf.length / 3) * 4, "="));
      expect(bytes.toHex!()).toBe(buf.toString("hex"));
    }
  });

  it("decode both alphabets, padded or not, back to the same bytes", () => {
    for (let n = 0; n < 40; n++) {
      const buf = randomBytes(n);
      expect(Buffer.from(fromBase64(buf.toString("base64")))).toEqual(buf);
      expect(Buffer.from(fromBase64(buf.toString("base64url"), { alphabet: "base64url" }))).toEqual(buf);
    }
  });

  it("refuse the other alphabet's characters", () => {
    expect(() => fromBase64("-_8", { alphabet: "base64" })).toThrow(SyntaxError);
    expect(() => fromBase64("+/8", { alphabet: "base64url" })).toThrow(SyntaxError);
    expect(() => fromBase64("AA", { alphabet: "nope" as "base64" })).toThrow(TypeError);
  });
});
