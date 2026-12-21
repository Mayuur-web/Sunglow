const STORAGE_KEY = "sunglow:edit-keys:v1";
const MAX_KEYS = 100;

function readEditKeys(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: Record<string, string> = {};
    for (const [id, key] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof key === "string" && key.length > 0) result[id] = key;
    }
    return result;
  } catch {
    return {};
  }
}

export function getEditKey(id: string): string | null {
  return readEditKeys()[id] ?? null;
}

export function rememberEditKey(id: string, editKey: string): void {
  if (typeof window === "undefined") return;
  try {
    const keys = readEditKeys();
    keys[id] = editKey;
    const ids = Object.keys(keys);
    for (const oldId of ids.slice(0, Math.max(0, ids.length - MAX_KEYS))) {
      delete keys[oldId];
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  } catch {
    // Private browsing or full storage: editing stays unavailable on this device.
  }
}
