// Spec-following Uint8Array.fromBase64 / toBase64 / toHex for runtimes that lack them.
//
// Why this exists: PDF.js (through unpdf) installs its own versions when they are
// missing, and those ignore the `alphabet: "base64url"` and `omitPadding` options.
// jose uses these methods whenever they exist, so after the first PDF was read the
// server could no longer verify Google ID tokens or sign sessions correctly.
// Imported before unpdf, so PDF.js finds these and leaves them alone.

type Alphabet = "base64" | "base64url";

declare global {
  interface Uint8ArrayConstructor {
    fromBase64?(input: string, options?: { alphabet?: Alphabet; lastChunkHandling?: string }): Uint8Array<ArrayBuffer>;
  }
  interface Uint8Array {
    toBase64?(options?: { alphabet?: Alphabet; omitPadding?: boolean }): string;
    toHex?(): string;
  }
}

function alphabetOf(options: { alphabet?: unknown } | undefined): Alphabet {
  const alphabet = options?.alphabet ?? "base64";
  if (alphabet !== "base64" && alphabet !== "base64url") throw new TypeError(`Unknown alphabet: ${String(alphabet)}`);
  return alphabet;
}

if (typeof Uint8Array.fromBase64 !== "function") {
  Object.defineProperty(Uint8Array, "fromBase64", {
    value(input: unknown, options?: { alphabet?: Alphabet }) {
      if (typeof input !== "string") throw new TypeError("Uint8Array.fromBase64 expects a string");
      const alphabet = alphabetOf(options);
      // Each alphabet refuses the other's two special characters.
      if (alphabet === "base64url" ? /[+/]/.test(input) : /[-_]/.test(input)) {
        throw new SyntaxError(`Invalid character for the ${alphabet} alphabet`);
      }
      const standard = alphabet === "base64url" ? input.replace(/-/g, "+").replace(/_/g, "/") : input;
      // atob is the "forgiving" decoder: padding is optional and whitespace is skipped.
      const binary = atob(standard);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return bytes;
    },
    writable: true,
    configurable: true,
  });
}

if (typeof Uint8Array.prototype.toBase64 !== "function") {
  Object.defineProperty(Uint8Array.prototype, "toBase64", {
    value(this: Uint8Array, options?: { alphabet?: Alphabet; omitPadding?: boolean }) {
      const alphabet = alphabetOf(options);
      let binary = "";
      for (let i = 0; i < this.length; i += 0x8000) binary += String.fromCharCode(...this.subarray(i, i + 0x8000));
      let encoded = btoa(binary);
      if (alphabet === "base64url") encoded = encoded.replace(/\+/g, "-").replace(/\//g, "_");
      return options?.omitPadding ? encoded.replace(/=+$/, "") : encoded;
    },
    writable: true,
    configurable: true,
  });
}

if (typeof Uint8Array.prototype.toHex !== "function") {
  Object.defineProperty(Uint8Array.prototype, "toHex", {
    value(this: Uint8Array) {
      let hex = "";
      for (const byte of this) hex += byte.toString(16).padStart(2, "0");
      return hex;
    },
    writable: true,
    configurable: true,
  });
}

export {};
