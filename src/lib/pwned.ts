// Checks a new password against Have I Been Pwned's list of leaked passwords
// using its k-anonymity range API: only the first 5 characters of the SHA-1
// hash leave the server, never the password or its full hash.
// https://haveibeenpwned.com/API/v3#PwnedPasswords

const RANGE_URL = "https://api.pwnedpasswords.com/range/";
const TIMEOUT_MS = 3000;

async function sha1Hex(text: string) {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

/**
 * True when the password appears in a known data breach. Fails open (returns
 * false) when the service is slow or unreachable, so sign-up never depends on it.
 */
export async function isPwnedPassword(password: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const hash = await sha1Hex(password);
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  try {
    const res = await fetchImpl(RANGE_URL + prefix, {
      // Padding hides how many matches the prefix has from anyone watching the traffic.
      headers: { "Add-Padding": "true" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) return false;
    const body = await res.text();
    return body.split("\n").some((line) => {
      const [candidate, count] = line.trim().split(":");
      // Padding rows have a count of 0.
      return candidate === suffix && Number(count) > 0;
    });
  } catch {
    return false;
  }
}
