// Fetches a job posting page for import, safely: the URL comes from the user,
// so every hop (redirects included) must resolve to a public address. The
// check runs inside the socket's DNS lookup, so a host can't pass a pre-check
// and then resolve to 127.0.0.1 when the connection is made (DNS rebinding).
import "server-only";
import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import { request as httpRequest, type IncomingMessage, type RequestOptions } from "node:http";
import { request as httpsRequest } from "node:https";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import type { Readable } from "node:stream";
import { isFetchableUrl, isPrivateAddress } from "./net";

// Some boards (Glints) now and then stall for 10s+ before answering; a quick retry usually gets through.
const ATTEMPT_TIMEOUT_MS = 4000;
const ATTEMPTS = 3;
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 4;
// Identifies the app like a link-preview bot; some boards serve less to unknown clients.
const USER_AGENT = "Mozilla/5.0 (compatible; ApplyTrack/1.0; job link preview)";

export type FetchFailure = "invalidUrl" | "blocked" | "unreachable" | "notHtml" | "denied";

export class JobFetchError extends Error {
  constructor(public reason: FetchFailure) {
    super(reason);
  }
}

class PrivateAddressError extends Error {}

const safeLookup: RequestOptions["lookup"] = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses: LookupAddress[]) => {
    if (error) return callback(error, "", 4);
    if (!addresses.length || addresses.some((a) => isPrivateAddress(a.address))) {
      return callback(new PrivateAddressError(hostname), "", 4);
    }
    if (options.all) return (callback as unknown as (e: null, a: LookupAddress[]) => void)(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

function decode(response: IncomingMessage): Readable {
  switch (String(response.headers["content-encoding"] ?? "").toLowerCase()) {
    case "gzip":
      return response.pipe(createGunzip());
    case "deflate":
      return response.pipe(createInflate());
    case "br":
      return response.pipe(createBrotliDecompress());
    default:
      return response;
  }
}

type Hop = { status: number; location?: string; contentType: string; body?: string };

function get(url: URL, deadline: AbortSignal): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const request = (url.protocol === "https:" ? httpsRequest : httpRequest)(
      url,
      {
        method: "GET",
        lookup: safeLookup,
        signal: deadline,
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          "accept-language": "id,en;q=0.8",
          "accept-encoding": "gzip, deflate, br",
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const contentType = String(response.headers["content-type"] ?? "");
        if (status >= 300 && status < 400) {
          response.resume();
          return resolve({ status, location: response.headers.location, contentType });
        }
        if (status !== 200 || !/html/i.test(contentType)) {
          response.resume();
          return resolve({ status, contentType });
        }
        const chunks: Buffer[] = [];
        let size = 0;
        const stream = decode(response);
        stream.on("data", (chunk: Buffer) => {
          size += chunk.length;
          // Job details sit in <head>; a truncated page is still useful.
          if (size > MAX_BYTES) return stream.destroy();
          chunks.push(chunk);
        });
        const finish = () => {
          const charset = contentType.match(/charset=([\w-]+)/i)?.[1] ?? "utf-8";
          let decoder: TextDecoder;
          try {
            decoder = new TextDecoder(charset);
          } catch {
            decoder = new TextDecoder("utf-8");
          }
          resolve({ status, contentType, body: decoder.decode(Buffer.concat(chunks)) });
        };
        stream.on("end", finish);
        stream.on("close", finish);
        stream.on("error", reject);
      },
    );
    request.on("error", reject);
    request.end();
  });
}

class TimedOut extends Error {}

/** One try: follows up to 4 redirects within ATTEMPT_TIMEOUT_MS. */
async function attempt(start: URL): Promise<{ url: string; html: string }> {
  let url = start;
  const deadline = AbortSignal.timeout(ATTEMPT_TIMEOUT_MS);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let result: Hop;
    try {
      result = await get(url, deadline);
    } catch (error) {
      if (error instanceof PrivateAddressError) throw new JobFetchError("blocked");
      if (deadline.aborted) throw new TimedOut();
      throw new JobFetchError("unreachable");
    }

    if (result.location) {
      let next: URL | null = null;
      try {
        next = isFetchableUrl(new URL(result.location, url).href);
      } catch {}
      if (!next) throw new JobFetchError("blocked");
      url = next;
      continue;
    }
    if (result.status === 401 || result.status === 403 || result.status === 429 || result.status === 503) {
      throw new JobFetchError("denied");
    }
    if (result.status !== 200) throw new JobFetchError("unreachable");
    if (result.body === undefined) throw new JobFetchError("notHtml");
    return { url: url.href, html: result.body };
  }
  throw new JobFetchError("unreachable");
}

/** HTML of a public job page; retries a stalled request up to 3 times. Throws JobFetchError. */
export async function fetchJobPage(raw: string): Promise<{ url: string; html: string }> {
  const url = isFetchableUrl(raw);
  if (!url) throw new JobFetchError("invalidUrl");
  for (let i = 1; ; i++) {
    try {
      return await attempt(url);
    } catch (error) {
      if (!(error instanceof TimedOut)) throw error;
      if (i === ATTEMPTS) throw new JobFetchError("unreachable");
    }
  }
}
