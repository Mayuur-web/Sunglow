import "server-only";

export const NO_STORE = { "Cache-Control": "no-store" };

const MAX_JSON_BYTES = 16 * 1024;

export type JsonReadResult =
  | { ok: true; body: unknown }
  | { ok: false; status: 400 | 413; error: string };

/** Reject browser requests that come from another site. */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")?.trim();
  if (!host) return false;

  try {
    return new URL(origin).host.toLowerCase() === host.toLowerCase();
  } catch {
    return false;
  }
}

/** Read a small JSON body with a hard byte cap. */
export async function readJson(request: Request): Promise<JsonReadResult> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_JSON_BYTES) {
    return { ok: false, status: 413, error: "The request is too large." };
  }
  if (!request.body) {
    return { ok: false, status: 400, error: "Send the card as JSON." };
  }

  const reader = request.body.getReader();
  const chunks: Buffer[] = [];
  let total = 0;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > MAX_JSON_BYTES) {
        await reader.cancel().catch(() => undefined);
        return { ok: false, status: 413, error: "The request is too large." };
      }
      chunks.push(Buffer.from(value));
    }
  } catch {
    return { ok: false, status: 400, error: "Send the card as JSON." };
  }

  try {
    return {
      ok: true,
      body: JSON.parse(Buffer.concat(chunks, total).toString("utf8")),
    };
  } catch {
    return { ok: false, status: 400, error: "Send the card as JSON." };
  }
}
