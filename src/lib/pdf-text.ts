import "server-only";
// Must come before unpdf: PDF.js would otherwise install base64 helpers that break jose (see the file).
import "./base64-polyfill";
import { extractText, getDocumentProxy } from "unpdf";

/** Longer files are not read: a CV past this many pages is almost certainly something else. */
const MAX_PAGES = 10;

/**
 * The text of a PDF, in reading order, or "" when there is none to read
 * (a scanned CV is only images) or the file cannot be parsed.
 * PDF.js handles compressed streams and embedded font encodings, which is
 * what Word, Google Docs and Canva produce.
 */
export async function readPdfText(bytes: Uint8Array): Promise<string> {
  try {
    // PDF.js takes ownership of the buffer it is given, so hand it a copy.
    const pdf = await getDocumentProxy(bytes.slice());
    if (pdf.numPages > MAX_PAGES) return "";
    const { text } = await extractText(pdf, { mergePages: true });
    return text.replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}
