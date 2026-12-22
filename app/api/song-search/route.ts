import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const MAX_SUGGESTIONS = 5;
const MAX_QUERY_LENGTH = 80;
const TIMEOUT_MS = 3000;
const CACHE_MS = 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=60",
};
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

interface Suggestion {
  title: string;
  artist: string;
}

interface CacheEntry {
  expires: number;
  suggestions: Suggestion[];
}

type SearchGlobal = typeof globalThis & {
  __sunglowSongCache?: Map<string, CacheEntry>;
};

const searchGlobal = globalThis as SearchGlobal;

function getCache(): Map<string, CacheEntry> {
  if (!searchGlobal.__sunglowSongCache) {
    searchGlobal.__sunglowSongCache = new Map();
  }
  return searchGlobal.__sunglowSongCache;
}

function clip(value: unknown): string {
  if (typeof value !== "string") return "";
  return Array.from(value.replace(/\s+/g, " ").trim()).slice(0, 60).join("").trim();
}

function cleanSuggestions(
  rows: { title: unknown; artist: unknown }[],
): Suggestion[] {
  const seen = new Set<string>();
  const result: Suggestion[] = [];
  for (const row of rows) {
    const title = clip(row.title);
    const artist = clip(row.artist);
    if (!title) continue;
    const key = `${title.toLowerCase()}\u0001${artist.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ title, artist });
    if (result.length >= MAX_SUGGESTIONS) break;
  }
  return result;
}

async function searchItunes(query: string): Promise<Suggestion[]> {
  const url = `https://itunes.apple.com/search?media=music&entity=song&limit=8&term=${encodeURIComponent(query)}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return [];

  const data = (await response.json().catch(() => null)) as
    | { results?: unknown }
    | null;
  if (!Array.isArray(data?.results)) return [];

  return cleanSuggestions(
    data.results.map((item) => {
      const row = (item ?? {}) as Record<string, unknown>;
      return { title: row.trackName, artist: row.artistName };
    }),
  );
}

async function searchMusicBrainz(query: string): Promise<Suggestion[]> {
  const url = `https://musicbrainz.org/ws/2/recording?query=${encodeURIComponent(query)}&fmt=json&limit=8`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "User-Agent": "Sunglow/1.0 (mayurb1507@gmail.com)",
    },
  });
  if (!response.ok) return [];

  const data = (await response.json().catch(() => null)) as
    | { recordings?: unknown }
    | null;
  if (!Array.isArray(data?.recordings)) return [];

  return cleanSuggestions(
    data.recordings.map((item) => {
      const row = (item ?? {}) as Record<string, unknown>;
      const credits = Array.isArray(row["artist-credit"])
        ? row["artist-credit"]
        : [];
      const names = credits
        .map((credit) => {
          const entry = (credit ?? {}) as Record<string, unknown>;
          if (typeof entry.name === "string") return entry.name;
          const artist = entry.artist as Record<string, unknown> | undefined;
          return typeof artist?.name === "string" ? artist.name : "";
        })
        .filter((name) => name.length > 0);
      return { title: row.title, artist: names.join(", ") };
    }),
  );
}

async function findSuggestions(query: string): Promise<Suggestion[]> {
  let suggestions: Suggestion[] = [];
  try {
    suggestions = await searchItunes(query);
  } catch {
    suggestions = [];
  }
  if (suggestions.length === 0) {
    try {
      suggestions = await searchMusicBrainz(query);
    } catch {
      suggestions = [];
    }
  }
  return suggestions;
}

export async function GET(request: Request) {
  try {
    const raw = new URL(request.url).searchParams.get("q") ?? "";
    const query = Array.from(raw.replace(/\s+/g, " ").trim())
      .slice(0, MAX_QUERY_LENGTH)
      .join("")
      .trim();

    if (Array.from(query).length < 2) {
      return NextResponse.json(
        { suggestions: [] },
        { headers: NO_STORE_HEADERS },
      );
    }

    const key = query.toLowerCase();
    const cache = getCache();
    const now = Date.now();
    const cached = cache.get(key);
    if (cached && cached.expires > now) {
      return NextResponse.json(
        { suggestions: cached.suggestions },
        { headers: CACHE_HEADERS },
      );
    }

    const suggestions = await findSuggestions(query);
    cache.set(key, { expires: now + CACHE_MS, suggestions });
    for (const oldKey of cache.keys()) {
      if (cache.size <= MAX_CACHE_ENTRIES) break;
      cache.delete(oldKey);
    }

    return NextResponse.json({ suggestions }, { headers: CACHE_HEADERS });
  } catch {
    return NextResponse.json(
      { suggestions: [] },
      { headers: NO_STORE_HEADERS },
    );
  }
}
