// One call to Google Gemini, shared by the CV analyzer and the cover letter writer.
import "server-only";

/** Stable model used when GEMINI_MODEL is not set. Google's replacement for gemini-2.5-flash. */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

/** Why Gemini gave no usable answer, so the page can say so instead of failing quietly. */
export type GeminiIssue = "unconfigured" | "noText" | "rejected" | "model" | "quota" | "unavailable" | "badOutput";

export type GeminiOutcome = { text: string } | { issue: GeminiIssue };

export const geminiConfigured = () => Boolean(process.env.GEMINI_API_KEY?.trim());

function issueFromStatus(status: number): GeminiIssue {
  if (status === 400 || status === 401 || status === 403) return "rejected";
  if (status === 404) return "model";
  if (status === 429) return "quota";
  return "unavailable";
}

/**
 * Sends one prompt and returns the answer text. Every failure is logged with
 * Google's reason (never the key) and returned as an issue.
 */
export async function askGemini(prompt: string, options: { json?: boolean; temperature?: number; timeoutMs?: number } = {}): Promise<GeminiOutcome> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return { issue: "unconfigured" };

  const model = (process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL).replace(/^models\//, "");
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) {
    console.warn("[gemini] GEMINI_MODEL is not a valid model id");
    return { issue: "model" };
  }

  let response: Response;
  try {
    response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          ...(options.json && { responseMimeType: "application/json" }),
          temperature: options.temperature ?? 0.1,
        },
      }),
      signal: AbortSignal.timeout(options.timeoutMs ?? 30_000),
    });
  } catch (error) {
    console.warn(`[gemini] request to ${model} failed: ${error instanceof Error ? error.name : "error"}`);
    return { issue: "unavailable" };
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: { status?: string; message?: string } } | null;
    console.warn(`[gemini] ${model} answered ${response.status} ${body?.error?.status ?? ""}: ${(body?.error?.message ?? "").slice(0, 300)}`);
    return { issue: issueFromStatus(response.status) };
  }

  const result = (await response.json().catch(() => null)) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
  } | null;
  const text = (result?.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => !part.thought)
    .map((part) => part.text || "")
    .join("")
    .trim();
  if (!text) {
    console.warn(`[gemini] ${model} gave an empty answer`);
    return { issue: "badOutput" };
  }
  return { text };
}
