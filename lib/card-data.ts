export const LIMITS = {
  song: 60,
  artist: 60,
  line1: 60,
  line2: 60,
} as const;

export const SAMPLE_LINE = "wait another minute";

export const CARD_STYLES = [
  {
    id: "stack",
    name: "Stack",
    index: "01",
    blurb: "Words brighten one by one in the center.",
    font: "serif",
  },
  {
    id: "thread",
    name: "Thread",
    index: "02",
    blurb: "Lines arrive as chat bubbles after typing dots.",
    font: "sans",
  },
  {
    id: "code",
    name: "Code",
    index: "03",
    blurb: "The line types out with a blinking cursor.",
    font: "mono",
  },
  {
    id: "receipt",
    name: "Receipt",
    index: "04",
    blurb: "Every word is a line item. The total is the song length.",
    font: "mono",
  },
  {
    id: "poster",
    name: "Poster",
    index: "05",
    blurb: "Big serif words drop in and stay.",
    font: "serif",
  },
  {
    id: "marquee",
    name: "Marquee",
    index: "06",
    blurb: "The line glides across the card in a loop.",
    font: "sans",
  },
  {
    id: "vinyl",
    name: "Vinyl",
    index: "07",
    blurb: "A record turns as each word comes into focus.",
    font: "serif",
  },
  {
    id: "subtitles",
    name: "Subtitles",
    index: "08",
    blurb: "The lyrics appear one line at a time, like captions in a film.",
    font: "sans",
  },
  {
    id: "postcard",
    name: "Postcard",
    index: "09",
    blurb: "Words fade onto a stamped note, one at a time.",
    font: "serif",
  },
  {
    id: "daybreak",
    name: "Daybreak",
    index: "10",
    blurb: "Words rise with the sun over a quiet hillside.",
    font: "serif",
  },
  {
    id: "constellation",
    name: "Constellation",
    index: "11",
    blurb: "Stars connect as the words come into view.",
    font: "sans",
  },
  {
    id: "wildflower",
    name: "Wildflower",
    index: "12",
    blurb: "Words unfurl beside a hand-drawn sprig.",
    font: "serif",
  },
] as const;

export type StyleId = (typeof CARD_STYLES)[number]["id"];

const STYLES: StyleId[] = CARD_STYLES.map((item) => item.id);

export const STYLE_MAP = Object.fromEntries(
  CARD_STYLES.map((item) => [item.id, item]),
) as Record<StyleId, (typeof CARD_STYLES)[number]>;

export const CARD_FONTS = [
  {
    id: "serif",
    name: "Serif",
    sample: "Aa",
    css: "var(--font-serif), Georgia, serif",
  },
  {
    id: "sans",
    name: "Sans",
    sample: "Aa",
    css: "var(--font-sans), system-ui, sans-serif",
  },
  {
    id: "mono",
    name: "Mono",
    sample: "Aa",
    css: "var(--font-mono), ui-monospace, monospace",
  },
] as const;

export type FontId = (typeof CARD_FONTS)[number]["id"];

const FONTS: FontId[] = CARD_FONTS.map((item) => item.id);

export const FONT_MAP = Object.fromEntries(
  CARD_FONTS.map((item) => [item.id, item]),
) as Record<FontId, (typeof CARD_FONTS)[number]>;

export const TEMPO_OPTIONS = [
  { id: "slow", name: "Slow", ms: 700 },
  { id: "medium", name: "Medium", ms: 450 },
  { id: "fast", name: "Fast", ms: 250 },
] as const;

type TempoId = (typeof TEMPO_OPTIONS)[number]["id"];
const TEMPOS: TempoId[] = TEMPO_OPTIONS.map((item) => item.id);
export const TEMPO_MS: Record<TempoId, number> = {
  slow: 700,
  medium: 450,
  fast: 250,
};

export const HOLD_MS = 2000;
export const SIZE_MIN = 80;
export const SIZE_MAX = 130;
export const SIZE_STEP = 2;

export const BG_COLORS = [
  { id: "cream", name: "Cream", hex: "#FAF6EF" },
  { id: "ink", name: "Ink", hex: "#141210" },
  { id: "amber", name: "Amber", hex: "#F2A93B" },
  { id: "blush", name: "Blush", hex: "#F2D7CB" },
  { id: "dusk", name: "Dusk", hex: "#352C3F" },
  { id: "moss", name: "Moss", hex: "#2F4338" },
] as const;

export type BgColorId = (typeof BG_COLORS)[number]["id"];
const BG_IDS: BgColorId[] = BG_COLORS.map((item) => item.id);

export const TEXT_COLORS = [
  { id: "ink", name: "Ink", hex: "#1A1714" },
  { id: "cocoa", name: "Cocoa", hex: "#5A3825" },
  { id: "cream", name: "Cream", hex: "#FAF6EF" },
  { id: "amber", name: "Amber", hex: "#F2A93B" },
  { id: "rose", name: "Rose", hex: "#F3C4BE" },
  { id: "sky", name: "Sky", hex: "#B8D6E6" },
] as const;

export type TextColorId = (typeof TEXT_COLORS)[number]["id"];
const TEXT_IDS: TextColorId[] = TEXT_COLORS.map((item) => item.id);

export const BG_MAP = Object.fromEntries(
  BG_COLORS.map((item) => [item.id, item]),
) as Record<BgColorId, (typeof BG_COLORS)[number]>;

export const TEXT_MAP = Object.fromEntries(
  TEXT_COLORS.map((item) => [item.id, item]),
) as Record<TextColorId, (typeof TEXT_COLORS)[number]>;

export interface CardData {
  song: string;
  artist: string;
  line1: string;
  line2: string;
  style: StyleId;
  font: FontId;
  size: number;
  textColor: TextColorId;
  bgColor: BgColorId;
  tempo: TempoId;
}

export const DEFAULT_CARD: CardData = {
  song: "",
  artist: "",
  line1: "",
  line2: "",
  style: "stack",
  font: "serif",
  size: 100,
  textColor: "ink",
  bgColor: "cream",
  tempo: "medium",
};

function channelToLinear(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string): number {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (
    0.2126 * channelToLinear(r) +
    0.7152 * channelToLinear(g) +
    0.0722 * channelToLinear(b)
  );
}

function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

export function isContrastOk(text: TextColorId, bg: BgColorId): boolean {
  return contrastRatio(TEXT_MAP[text].hex, BG_MAP[bg].hex) >= 4.5;
}

export function allowedTextColors(bg: BgColorId): TextColorId[] {
  return TEXT_IDS.filter((id) => isContrastOk(id, bg));
}

export function defaultTextFor(bg: BgColorId): TextColorId {
  const allowed = allowedTextColors(bg);
  const preferLight = luminance(BG_MAP[bg].hex) < 0.32;
  const preferred: TextColorId[] = preferLight
    ? ["cream", "amber", "rose", "sky", "ink", "cocoa"]
    : ["ink", "cocoa", "sky", "rose", "amber", "cream"];
  return preferred.find((id) => allowed.includes(id)) ?? allowed[0] ?? "ink";
}

export function isStyleId(value: unknown): value is StyleId {
  return typeof value === "string" && (STYLES as string[]).includes(value);
}

function isFontId(value: unknown): value is FontId {
  return typeof value === "string" && (FONTS as string[]).includes(value);
}

function isTempoId(value: unknown): value is TempoId {
  return typeof value === "string" && (TEMPOS as string[]).includes(value);
}

function isBgColorId(value: unknown): value is BgColorId {
  return typeof value === "string" && (BG_IDS as string[]).includes(value);
}

function isTextColorId(value: unknown): value is TextColorId {
  return typeof value === "string" && (TEXT_IDS as string[]).includes(value);
}

/**
 * Keep text plain: no control characters, no repeated spaces, trimmed,
 * and cut to the character limit. React escapes the text on output.
 */
export function normalizeText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const clean = value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(clean).slice(0, max).join("").trim();
}

export function charCount(value: string): number {
  return Array.from(value).length;
}

type ParseResult =
  | { ok: true; data: CardData }
  | { ok: false; errors: Record<string, string> };

export function parseCardData(raw: unknown): ParseResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: { form: "Card data is missing." } };
  }

  const input = raw as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const song = normalizeText(input.song, LIMITS.song);
  const artist = normalizeText(input.artist, LIMITS.artist);
  const line1 = normalizeText(input.line1, LIMITS.line1);
  const line2 = normalizeText(input.line2, LIMITS.line2);

  if (!song) errors.song = "Add a song title.";
  if (!line1) errors.line1 = "Add a first line.";

  if (!isStyleId(input.style)) errors.style = "Pick a style.";
  if (!isFontId(input.font)) errors.font = "Pick a font.";
  if (!isTempoId(input.tempo)) errors.tempo = "Pick a tempo.";
  if (!isBgColorId(input.bgColor)) errors.bgColor = "Pick a background.";
  if (!isTextColorId(input.textColor)) errors.textColor = "Pick a text color.";

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const style = input.style as StyleId;
  const font = input.font as FontId;
  const tempo = input.tempo as TempoId;
  const bgColor = input.bgColor as BgColorId;
  const textColor = input.textColor as TextColorId;

  if (!isContrastOk(textColor, bgColor)) {
    errors.textColor = "Pick a text color with more contrast.";
    return { ok: false, errors };
  }

  const rawSize = Number(input.size);
  const size = Number.isFinite(rawSize)
    ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(rawSize / SIZE_STEP) * SIZE_STEP))
    : 100;

  return {
    ok: true,
    data: {
      song,
      artist,
      line1,
      line2,
      style,
      font,
      size,
      textColor,
      bgColor,
      tempo,
    },
  };
}

export function cleanCard(data: CardData): CardData {
  return {
    song: normalizeText(data.song, LIMITS.song),
    artist: normalizeText(data.artist, LIMITS.artist),
    line1: normalizeText(data.line1, LIMITS.line1),
    line2: normalizeText(data.line2, LIMITS.line2),
    style: data.style,
    font: data.font,
    size: Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(data.size / SIZE_STEP) * SIZE_STEP)),
    textColor: data.textColor,
    bgColor: data.bgColor,
    tempo: data.tempo,
  };
}

export function isCardReady(data: CardData): boolean {
  return Boolean(normalizeText(data.song, LIMITS.song) && normalizeText(data.line1, LIMITS.line1));
}

export interface SoftFields {
  song: boolean;
  artist: boolean;
  line1: boolean;
  line2: boolean;
}

interface PreviewSpec {
  data: CardData;
  soft: SoftFields;
}

/**
 * Preview text uses soft placeholders when fields are empty.
 * Optional fields keep their real empty state so line two can center line one.
 */
export function previewCard(data: CardData): PreviewSpec {
  const song = normalizeText(data.song, LIMITS.song);
  const artist = normalizeText(data.artist, LIMITS.artist);
  const line1 = normalizeText(data.line1, LIMITS.line1);
  const line2 = normalizeText(data.line2, LIMITS.line2);
  const blankLyrics = !line1 && !line2;

  return {
    data: {
      ...data,
      song: song || "Your song title",
      artist: artist || (blankLyrics ? "your artist" : ""),
      line1: line1 || (blankLyrics ? "your first line here" : "your first line"),
      line2: line2 || (blankLyrics ? "your second line here" : ""),
    },
    soft: {
      song: !song,
      artist: !artist && blankLyrics,
      line1: !line1,
      line2: !line2 && blankLyrics,
    },
  };
}

const SAMPLE_PRESETS: Record<
  StyleId,
  Pick<CardData, "textColor" | "bgColor" | "size" | "tempo">
> = {
  stack: { textColor: "ink", bgColor: "cream", size: 100, tempo: "medium" },
  thread: { textColor: "cream", bgColor: "dusk", size: 100, tempo: "medium" },
  code: { textColor: "cream", bgColor: "ink", size: 100, tempo: "medium" },
  receipt: { textColor: "ink", bgColor: "cream", size: 100, tempo: "medium" },
  poster: { textColor: "ink", bgColor: "amber", size: 100, tempo: "medium" },
  marquee: { textColor: "cream", bgColor: "moss", size: 100, tempo: "medium" },
  vinyl: { textColor: "rose", bgColor: "dusk", size: 100, tempo: "medium" },
  subtitles: { textColor: "sky", bgColor: "ink", size: 100, tempo: "medium" },
  postcard: { textColor: "cocoa", bgColor: "blush", size: 100, tempo: "medium" },
  daybreak: { textColor: "cocoa", bgColor: "blush", size: 100, tempo: "medium" },
  constellation: { textColor: "sky", bgColor: "dusk", size: 100, tempo: "medium" },
  wildflower: { textColor: "cream", bgColor: "moss", size: 100, tempo: "medium" },
};

export function sampleCard(style: StyleId): CardData {
  return {
    song: "Porch Light",
    artist: "Mara Vale",
    line1: SAMPLE_LINE,
    line2: "",
    style,
    font: STYLE_MAP[style].font,
    ...SAMPLE_PRESETS[style],
  };
}

export const HERO_SAMPLE: CardData = {
  song: "Tangerine Sky",
  artist: "Nova Lane",
  line1: "leave the porch light on",
  line2: "we can take our time",
  style: "stack",
  font: "serif",
  size: 100,
  textColor: "cream",
  bgColor: "dusk",
  tempo: "medium",
};

/* Eight sample cards for the daily card on the home page. */
export const DAILY_CARDS: CardData[] = [
  {
    song: "Paper Moons",
    artist: "Ivy Shore",
    line1: "hang your coat by the door",
    line2: "stay for the slow part",
    style: "stack",
    font: "serif",
    size: 100,
    textColor: "ink",
    bgColor: "cream",
    tempo: "medium",
  },
  {
    song: "Slow Comet",
    artist: "The Junipers",
    line1: "meet me where the road bends",
    line2: "bring the cheap coffee",
    style: "thread",
    font: "sans",
    size: 100,
    textColor: "cream",
    bgColor: "dusk",
    tempo: "medium",
  },
  {
    song: "Neon Kitchen",
    artist: "Ada Lin",
    line1: "two spoons in the sink",
    line2: "radio on low",
    style: "code",
    font: "mono",
    size: 100,
    textColor: "sky",
    bgColor: "ink",
    tempo: "fast",
  },
  {
    song: "Corner Store",
    artist: "Milo Hart",
    line1: "your name in my notebook",
    line2: "",
    style: "receipt",
    font: "mono",
    size: 100,
    textColor: "ink",
    bgColor: "cream",
    tempo: "medium",
  },
  {
    song: "Sunday Static",
    artist: "The Low Tides",
    line1: "turn it up",
    line2: "we are almost home",
    style: "poster",
    font: "serif",
    size: 100,
    textColor: "ink",
    bgColor: "amber",
    tempo: "medium",
  },
  {
    song: "Blue Hour Bus",
    artist: "Nia Rowan",
    line1: "keep the window cracked",
    line2: "let the night come in",
    style: "marquee",
    font: "sans",
    size: 100,
    textColor: "cream",
    bgColor: "moss",
    tempo: "medium",
  },
  {
    song: "Velvet Morning",
    artist: "June & The Pines",
    line1: "coffee going cold",
    line2: "your laugh in the hallway",
    style: "vinyl",
    font: "serif",
    size: 100,
    textColor: "rose",
    bgColor: "dusk",
    tempo: "slow",
  },
  {
    song: "First Light",
    artist: "Wren & Oak",
    line1: "the kettle starts to sing",
    line2: "morning finds us here",
    style: "daybreak",
    font: "serif",
    size: 100,
    textColor: "cocoa",
    bgColor: "blush",
    tempo: "medium",
  },
];

/** Whole days since 1970-01-01 in UTC. */
export function utcDayNumber(now: Date = new Date()): number {
  return Math.floor(now.getTime() / 86_400_000);
}

/** The same sample card for everyone on the same UTC date. */
export function dailyCard(now: Date = new Date()): CardData {
  const day = utcDayNumber(now);
  const index = ((day % DAILY_CARDS.length) + DAILY_CARDS.length) % DAILY_CARDS.length;
  return DAILY_CARDS[index];
}

/** Whole weeks since 1970-01-01 in UTC. */
export function utcWeekNumber(now: Date = new Date()): number {
  return Math.floor(utcDayNumber(now) / 7);
}

export function defaultFontForStyle(style: StyleId): FontId {
  return STYLE_MAP[style].font;
}

export function wordsOf(text: string): string[] {
  const clean = text.trim();
  return clean ? clean.split(/\s+/) : [];
}

export function isCardId(value: string): boolean {
  return /^[a-z0-9]{8}$/.test(value);
}
