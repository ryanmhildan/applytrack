import { deflateSync } from "node:zlib";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { readPdfText } = await import("./pdf-text");

/** A one-page PDF whose text stream is Flate-compressed, like the ones Word and Google Docs write. */
function compressedPdf(lines: string[]) {
  const content = deflateSync(
    Buffer.from(`BT /F1 12 Tf 72 760 Td 14 TL ${lines.map((l) => `(${l}) Tj T*`).join(" ")} ET`, "latin1"),
  );
  const parts: (string | Buffer)[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (chunk: string | Buffer) => {
    parts.push(chunk);
    length += typeof chunk === "string" ? Buffer.byteLength(chunk, "latin1") : chunk.length;
  };
  const object = (n: number, body: (string | Buffer)[]) => {
    offsets[n] = length;
    push(`${n} 0 obj\n`);
    body.forEach(push);
    push("\nendobj\n");
  };
  push("%PDF-1.4\n");
  object(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  object(2, ["<< /Type /Pages /Kids [3 0 R] /Count 1 >>"]);
  object(3, ["<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>"]);
  object(4, [`<< /Length ${content.length} /Filter /FlateDecode >>\nstream\n`, content, "\nendstream"]);
  object(5, ["<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]);
  const xref = length;
  push(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Uint8Array(Buffer.concat(parts.map((p) => (typeof p === "string" ? Buffer.from(p, "latin1") : p))));
}

describe("readPdfText", () => {
  it("reads text from compressed content streams", async () => {
    const text = await readPdfText(compressedPdf(["Backend Engineer", "Go, PostgreSQL, Docker"]));
    expect(text).toContain("Backend Engineer");
    expect(text).toContain("Go, PostgreSQL, Docker");
  });

  it("returns an empty string for a file it cannot parse", async () => {
    expect(await readPdfText(new TextEncoder().encode("%PDF-1.4 not really a pdf"))).toBe("");
  });
});
