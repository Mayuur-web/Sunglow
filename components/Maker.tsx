"use client";

import { toPng } from "html-to-image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type RefObject,
} from "react";

import { Card } from "@/components/Card";
import { MusicToggle } from "@/components/MusicToggle";
import { SiteHeader } from "@/components/SiteHeader";
import {
  BG_COLORS,
  BG_MAP,
  CARD_FONTS,
  CARD_STYLES,
  DEFAULT_CARD,
  FONT_MAP,
  LIMITS,
  SIZE_MAX,
  SIZE_MIN,
  SIZE_STEP,
  STYLE_MAP,
  TEMPO_MS,
  TEMPO_OPTIONS,
  TEXT_COLORS,
  allowedTextColors,
  charCount,
  cleanCard,
  defaultFontForStyle,
  defaultTextFor,
  isCardReady,
  isContrastOk,
  isStyleId,
  luminance,
  normalizeText,
  parseCardData,
  previewCard,
  type BgColorId,
  type CardData,
  type StyleId,
  type TextColorId,
} from "@/lib/card-data";
import { getEditKey, rememberEditKey } from "@/lib/device";
import { useModal } from "@/lib/useModal";

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;
type DownloadFormat = "post" | "story";
type DownloadState = "idle" | "working" | "error";

const DOWNLOAD_SIZES: Record<DownloadFormat, { width: number; height: number }> = {
  post: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

const TEXT_KEY_SEP = String.fromCharCode(1);

function textKeyOf(card: CardData): string {
  return [card.song, card.artist, card.line1, card.line2].join(TEXT_KEY_SEP);
}

interface SavedCard {
  id: string;
  url: string;
  updated: boolean;
}

/* ------------------------------------------------------------------ */
/* Small icons                                                         */
/* ------------------------------------------------------------------ */

function PlayIcon() {
  return (
    <svg width="12" height="14" viewBox="0 0 12 14" fill="none" aria-hidden="true">
      <path d="M1.8 1.6v10.8a.6.6 0 0 0 .92.5l8.7-5.4a.6.6 0 0 0 0-1L2.72 1.1a.6.6 0 0 0-.92.5Z" fill="currentColor" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M8 1.8v8.4m0 0 3-3m-3 3-3-3M2.2 11.6v1.6c0 .55.45 1 1 1h9.6c.55 0 1-.45 1-1v-1.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Form parts                                                          */
/* ------------------------------------------------------------------ */

function TextField({
  id,
  label,
  optional = false,
  value,
  onChange,
  placeholder,
  inputRef,
}: {
  id: string;
  label: string;
  optional?: boolean;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const count = charCount(value);
  return (
    <div className="field">
      <div className="field__top">
        <label htmlFor={id}>
          {label}
          {optional ? <span className="field__optional">optional</span> : null}
        </label>
        <span className={`field__count${count >= LIMITS.song ? " is-full" : ""}`} aria-hidden="true">
          {count}/{LIMITS.song}
        </span>
      </div>
      <input
        ref={inputRef}
        id={id}
        className="field__input"
        type="text"
        value={value}
        onChange={(event) =>
          onChange(event.target.value.replace(/[\r\n]+/g, " ").slice(0, LIMITS.song))
        }
        placeholder={placeholder}
        maxLength={LIMITS.song}
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="next"
        aria-required={!optional}
      />
    </div>
  );
}

interface SongSuggestion {
  title: string;
  artist: string;
}

function SongField({
  value,
  onChange,
  onPick,
  enabled,
}: {
  value: string;
  onChange: (value: string) => void;
  onPick: (title: string, artist: string) => void;
  enabled: boolean;
}) {
  const [suggestions, setSuggestions] = useState<SongSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const pickedRef = useRef<string | null>(null);
  const typingRef = useRef(false);
  const count = charCount(value);

  useEffect(() => {
    const query = value.trim();
    if (!enabled || !typingRef.current || query.length < 2 || pickedRef.current === value) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/song-search?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) return { suggestions: [] };
          return response.json().catch(() => ({ suggestions: [] }));
        })
        .then((body: unknown) => {
          if (controller.signal.aborted) return;
          const raw =
            body && typeof body === "object" && "suggestions" in body
              ? (body as { suggestions?: unknown }).suggestions
              : [];
          const list = Array.isArray(raw)
            ? raw
                .filter((item): item is SongSuggestion => {
                  if (!item || typeof item !== "object") return false;
                  const row = item as Record<string, unknown>;
                  return typeof row.title === "string" && typeof row.artist === "string";
                })
                .slice(0, 5)
            : [];
          setSuggestions(list);
          setOpen(list.length > 0);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setSuggestions([]);
          setOpen(false);
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value, enabled]);

  const pick = (item: SongSuggestion) => {
    pickedRef.current = item.title;
    typingRef.current = false;
    setSuggestions([]);
    setOpen(false);
    onPick(item.title, item.artist);
  };

  return (
    <div className="field song-field">
      <div className="field__top">
        <label htmlFor="song">Song</label>
        <span className={`field__count${count >= LIMITS.song ? " is-full" : ""}`} aria-hidden="true">
          {count}/{LIMITS.song}
        </span>
      </div>
      <input
        id="song"
        className="field__input"
        type="text"
        value={value}
        onChange={(event) => {
          const next = event.target.value.replace(/[\r\n]+/g, " ").slice(0, LIMITS.song);
          if (next !== pickedRef.current) pickedRef.current = null;
          typingRef.current = true;
          onChange(next);
        }}
        placeholder="e.g. Golden Hour"
        maxLength={LIMITS.song}
        autoComplete="off"
        autoCorrect="off"
        enterKeyHint="next"
        aria-required="true"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls="song-suggestions"
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      />
      {open && suggestions.length > 0 ? (
        <ul
          id="song-suggestions"
          className="song-suggest"
          role="listbox"
          aria-label="Song suggestions"
        >
          {suggestions.map((item, index) => (
            <li key={`${item.title}-${item.artist}-${index}`} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected="false"
                className="song-suggest__btn"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => pick(item)}
              >
                <span className="song-suggest__title">{item.title}</span>
                {item.artist ? (
                  <span className="song-suggest__artist">{item.artist}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function StyleGlyph({ style }: { style: StyleId }) {
  if (style === "stack") {
    return (
      <span className="glyph glyph--stack" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    );
  }
  if (style === "thread") {
    return (
      <span className="glyph glyph--thread" aria-hidden="true">
        <i />
        <i />
      </span>
    );
  }
  if (style === "code") {
    return (
      <span className="glyph glyph--code" aria-hidden="true">
        &gt;_
      </span>
    );
  }
  if (style === "receipt") {
    return (
      <span className="glyph glyph--receipt" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    );
  }
  if (style === "poster") {
    return (
      <span className="glyph glyph--poster" aria-hidden="true">
        Aa
      </span>
    );
  }
  if (style !== "marquee") {
    return (
      <span className="glyph" aria-hidden="true">
        <svg width="29" height="24" viewBox="0 0 29 24" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
          {style === "vinyl" ? (
            <>
              <circle cx="13" cy="12" r="9" />
              <circle cx="13" cy="12" r="3.1" />
              <path d="M13 5.5a6.5 6.5 0 0 0-6.5 6.5M13 18.5a6.5 6.5 0 0 0 6.5-6.5" />
            </>
          ) : style === "subtitles" ? (
            <>
              <rect x="2" y="4.5" width="24" height="15" rx="2" />
              <path d="M7 14h7m3 0h4M10 16.5h8" />
            </>
          ) : style === "postcard" ? (
            <>
              <rect x="2" y="4.5" width="24" height="15" rx="1" />
              <path d="M6 12h8m-8 3h6m6-7h4v4h-4z" />
            </>
          ) : style === "daybreak" ? (
            <path d="M3 16c5-4 9-4 14-1s7 2 9 1M3 20h23M9 12a5.5 5.5 0 0 1 11 0m-5.5-9v2M6 7l1.5 1.5M23 7l-1.5 1.5" />
          ) : style === "constellation" ? (
            <path d="m4 17 7-9 6 5 8-8M4 15v4m-2-2h4m5-11v4m-2-2h4m4 3v4m-2-2h4m6-10v4m-2-2h4" />
          ) : (
            <path d="M6 21c7-3 10-9 12-15m-6 11c-5 0-7-3-8-7 5 0 8 2 8 7Zm3-4c2-4 5-5 9-4-1 3-4 5-9 4ZM18 6c-4 0-5-3-4-4 2-1 4 1 4 3 0-3 3-5 4-3 1 2-1 4-4 4Z" />
          )}
        </svg>
      </span>
    );
  }
  return (
    <span className="glyph glyph--marquee" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Maker                                                               */
/* ------------------------------------------------------------------ */

export function Maker() {
  const searchParams = useSearchParams();
  const editParam = searchParams.get("edit");

  const [draft, setDraft] = useState<CardData>(() => ({ ...DEFAULT_CARD }));
  const [token, setToken] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editKey, setEditKey] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    editParam ? "loading" : "ready",
  );
  const [loadError, setLoadError] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving">("idle");
  const [saveError, setSaveError] = useState("");
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);
  const [listed, setListed] = useState(false);
  const [wallBusy, setWallBusy] = useState(false);
  const [wallError, setWallError] = useState("");
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState<DownloadFormat>("post");
  const [downloadState, setDownloadState] = useState<DownloadState>("idle");
  const [downloadError, setDownloadError] = useState("");

  const line1Ref = useRef<HTMLInputElement>(null);
  const urlInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLElement>(null);
  const lastTextKey = useRef<string | null>(null);
  const queryApplied = useRef(false);
  const copyTimer = useRef<number | null>(null);
  const savedDialogRef = useRef<HTMLDivElement>(null);
  const downloadDialogRef = useRef<HTMLDivElement>(null);
  const exportRefs = useRef<Record<DownloadFormat, HTMLDivElement | null>>({
    post: null,
    story: null,
  });

  /* ----- Load a card for editing (this device only) ----- */
  useEffect(() => {
    if (!editParam) {
      setEditingId(null);
      setEditKey(null);
      setListed(false);
      setLoadState("ready");
      setLoadError("");
      return;
    }

    let cancelled = false;
    setLoadState("loading");
    setLoadError("");

    const key = getEditKey(editParam);
    if (!key) {
      setEditingId(null);
      setEditKey(null);
      setListed(false);
      setLoadState("error");
      setLoadError("You can only edit a card on the device where you made it.");
      return;
    }

    fetch(`/api/cards/${encodeURIComponent(editParam)}/edit`, {
      headers: { "x-edit-key": key },
      cache: "no-store",
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (response.ok && body?.card?.data) {
          const loaded: CardData = { ...DEFAULT_CARD, ...(body.card.data as CardData) };
          lastTextKey.current = textKeyOf(loaded);
          setDraft(loaded);
          setEditingId(editParam);
          setEditKey(key);
          setListed(body.card.listed === true);
          setLoadState("ready");
          setToken((value) => value + 1);
        } else {
          setEditingId(null);
          setEditKey(null);
          setListed(false);
          setLoadState("error");
          setLoadError(
            typeof body?.error === "string"
              ? body.error
              : "You can only edit a card on the device where you made it.",
          );
        }
      })
      .catch(() => {
        if (cancelled) return;
        setEditingId(null);
        setEditKey(null);
        setListed(false);
        setLoadState("error");
        setLoadError("Could not open this card. Check your connection and try again.");
      });

    return () => {
      cancelled = true;
    };
  }, [editParam]);

  /* ----- Fill from query params on first load (new card only) ----- */
  useEffect(() => {
    if (queryApplied.current) return;
    queryApplied.current = true;
    if (editParam) return;

    const next: CardData = { ...DEFAULT_CARD };
    const style = searchParams.get("style");
    if (isStyleId(style)) {
      next.style = style;
      next.font = defaultFontForStyle(style);
    }
    next.song = normalizeText(searchParams.get("song"), LIMITS.song);
    next.artist = normalizeText(searchParams.get("artist"), LIMITS.artist);
    next.line1 = normalizeText(searchParams.get("line1"), LIMITS.line1);
    next.line2 = normalizeText(searchParams.get("line2"), LIMITS.line2);
    lastTextKey.current = textKeyOf(next);
    setDraft(next);
  }, [editParam, searchParams]);

  /* ----- Restart preview after text stops changing ----- */
  const textKey = `${draft.song}\u0001${draft.artist}\u0001${draft.line1}\u0001${draft.line2}`;
  useEffect(() => {
    if (lastTextKey.current === textKey) return;
    const firstRun = lastTextKey.current === null;
    lastTextKey.current = textKey;
    if (firstRun) return;
    const timer = window.setTimeout(() => setToken((value) => value + 1), 520);
    return () => window.clearTimeout(timer);
  }, [textKey]);

  /* ----- Restart preview at once for look and pace changes ----- */
  useEffect(() => {
    setToken((value) => value + 1);
  }, [draft.style, draft.font, draft.textColor, draft.bgColor, draft.tempo]);

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    [],
  );

  useEffect(() => {
    setCopied(false);
    setCopyError("");
    setWallBusy(false);
    setWallError("");
  }, [savedCard]);

  const preview = useMemo(() => previewCard(draft), [draft]);
  const allowedTexts = useMemo(() => allowedTextColors(draft.bgColor), [draft.bgColor]);
  const exportData = useMemo(() => {
    const parsed = parseCardData(draft);
    return parsed.ok ? parsed.data : cleanCard(draft);
  }, [draft]);
  const ready = isCardReady(draft) && loadState !== "loading";
  const canSave = ready && saveState !== "saving";

  /* ----- Field helpers ----- */
  const update = <K extends keyof CardData>(key: K, value: CardData[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
  };

  const chooseStyle = (style: StyleId) => {
    setDraft((previous) => ({
      ...previous,
      style,
      font: defaultFontForStyle(style),
    }));
  };

  const chooseBackground = (bgColor: BgColorId) => {
    setDraft((previous) => ({
      ...previous,
      bgColor,
      textColor: isContrastOk(previous.textColor, bgColor)
        ? previous.textColor
        : defaultTextFor(bgColor),
    }));
  };

  const chooseTempo = (tempo: CardData["tempo"]) => update("tempo", tempo);

  const startNewCard = () => {
    lastTextKey.current = textKeyOf(DEFAULT_CARD);
    setDraft({ ...DEFAULT_CARD });
    setEditingId(null);
    setEditKey(null);
    setListed(false);
    setWallError("");
    setWallBusy(false);
    setLoadState("ready");
    setLoadError("");
    setSaveError("");
    setToken((value) => value + 1);
    window.history.replaceState(null, "", "/make");
  };

  /* ----- Preview actions ----- */
  const handlePlay = () => {
    setToken((value) => value + 1);
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 960px)").matches
    ) {
      previewRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  /* ----- Save and edit ----- */
  const handleSave = async () => {
    if (!ready || saveState === "saving") return;
    setSaveError("");
    setSaveState("saving");
    const data = cleanCard(draft);

    try {
      if (editingId && editKey) {
        const response = await fetch(`/api/cards/${encodeURIComponent(editingId)}/edit`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ editKey, data }),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          setSaveError(
            typeof body?.error === "string"
              ? body.error
              : "Could not save your changes. Please try again.",
          );
          setSaveState("idle");
          return;
        }
        setSavedCard({
          id: editingId,
          url: `${window.location.origin}/c/${editingId}`,
          updated: true,
        });
        if (typeof body?.card?.listed === "boolean") {
          setListed(body.card.listed);
        }
        setSaveState("idle");
        return;
      }

      const response = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || typeof body?.id !== "string" || typeof body?.editKey !== "string") {
        setSaveError(
          typeof body?.error === "string"
            ? body.error
            : "Could not save your card. Please try again.",
        );
        setSaveState("idle");
        return;
      }

      const id = body.id as string;
      const key = body.editKey as string;
      rememberEditKey(id, key);
      setEditingId(id);
      setEditKey(key);
      setListed(false);
      window.history.replaceState(null, "", `/make?edit=${id}`);
      setSavedCard({
        id,
        url: `${window.location.origin}/c/${id}`,
        updated: false,
      });
      setSaveState("idle");
    } catch {
      setSaveError(
        editingId
          ? "Could not save your changes. Check your connection and try again."
          : "Could not save your card. Check your connection and try again.",
      );
      setSaveState("idle");
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleSave();
  };

  /* ----- Dialogs ----- */
  const closeSaved = useCallback(() => setSavedCard(null), []);
  const closeDownload = useCallback(() => setDownloadOpen(false), []);
  useModal(Boolean(savedCard), closeSaved, savedDialogRef, "saved-copy");
  useModal(downloadOpen, closeDownload, downloadDialogRef, "download-post");

  const markCopied = () => {
    setCopied(true);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  const handleCopy = async () => {
    if (!savedCard) return;
    setCopyError("");
    try {
      await navigator.clipboard.writeText(savedCard.url);
      markCopied();
    } catch {
      const input = urlInputRef.current;
      if (input) {
        input.focus();
        input.select();
        try {
          if (document.execCommand("copy")) {
            markCopied();
          } else {
            setCopyError("Select the link and copy it.");
          }
        } catch {
          setCopyError("Select the link and copy it.");
        }
      } else {
        setCopyError("Select the link and copy it.");
      }
    }
  };

  const editFromSaved = () => {
    setSavedCard(null);
    window.setTimeout(() => {
      line1Ref.current?.focus({ preventScroll: true });
      line1Ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 90);
  };

  const handleWallToggle = async () => {
    if (!savedCard || wallBusy) return;
    const key = editKey ?? getEditKey(savedCard.id);
    if (!key) {
      setWallError("This device cannot edit this card.");
      return;
    }
    setWallBusy(true);
    setWallError("");
    try {
      const nextListed = !listed;
      const response = await fetch(`/api/cards/${encodeURIComponent(savedCard.id)}/wall`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey: key, listed: nextListed }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setWallError(
          typeof body?.error === "string"
            ? body.error
            : "Could not change the wall setting. Please try again.",
        );
        setWallBusy(false);
        return;
      }
      setListed(body?.listed === true);
      setWallBusy(false);
    } catch {
      setWallError("Could not change the wall setting. Check your connection and try again.");
      setWallBusy(false);
    }
  };

  const openDownloadDialog = () => {
    if (!ready) return;
    setDownloadFormat("post");
    setDownloadError("");
    setDownloadState("idle");
    setDownloadOpen(true);
  };

  const downloadFromSaved = () => {
    setSavedCard(null);
    setDownloadFormat("post");
    setDownloadError("");
    setDownloadState("idle");
    setDownloadOpen(true);
  };

  const handleDownload = async () => {
    if (downloadState === "working" || !isCardReady(draft)) return;
    const format = downloadFormat;
    const node = exportRefs.current[format];
    if (!node) {
      setDownloadState("error");
      setDownloadError("Could not find the export card. Please reload the page.");
      return;
    }

    setDownloadState("working");
    setDownloadError("");

    try {
      if (document.fonts?.ready) await document.fonts.ready;
      const { width, height } = DOWNLOAD_SIZES[format];
      const dataUrl = await toPng(node, {
        width,
        height,
        canvasWidth: width,
        canvasHeight: height,
        pixelRatio: 1,
        cacheBust: true,
        backgroundColor: BG_MAP[draft.bgColor].hex,
      });

      const slug =
        cleanCard(draft)
          .song.toLowerCase()
          .normalize("NFKD")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 32) || "card";
      const link = document.createElement("a");
      link.download = `sunglow-${slug}-${format}.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      link.remove();

      setDownloadState("idle");
      setDownloadOpen(false);
    } catch (error) {
      console.error("Download image failed", error);
      setDownloadState("error");
      setDownloadError("Could not make the image. Please try again.");
    }
  };

  const sizeFill = `${((draft.size - SIZE_MIN) / (SIZE_MAX - SIZE_MIN)) * 100}%`;

  return (
    <div className="maker-page">
      <SiteHeader variant="maker" />

      <main id="main" className="container maker-shell">
        <div className="maker-title">
          <div>
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              Maker
            </p>
            <h1>
              Make your <em>lyric card.</em>
            </h1>
          </div>
          <p className="maker-title__lede">
            Type it, pick a mood, and watch it play. It takes about a minute.
          </p>
        </div>

        <div className="maker-grid">
          <section className="maker-preview" ref={previewRef} aria-label="Live card preview">
            <div className="maker-preview__head">
              <span className="maker-preview__label">
                <span className="maker-preview__live" aria-hidden="true" />
                Live preview
              </span>
              <span className="maker-preview__meta">
                {STYLE_MAP[draft.style].name} · {draft.tempo} · {draft.size}%
              </span>
            </div>

            {loadState === "loading" ? (
              <div className="maker-preview__frame card-frame maker-preview__loading">
                <span>Opening your card…</span>
              </div>
            ) : (
              <div className="maker-preview__frame card-frame">
                <Card
                  data={preview.data}
                  soft={preview.soft}
                  playing
                  loop
                  token={token}
                />
              </div>
            )}

            <div className="maker-preview__foot">
              <div className="maker-preview__controls">
                <button
                  type="button"
                  className="btn btn--quiet btn--small"
                  onClick={handlePlay}
                  disabled={loadState === "loading"}
                >
                  <PlayIcon />
                  Play
                </button>
                {loadState !== "loading" ? <MusicToggle className="btn btn--quiet btn--small" /> : null}
              </div>
              <p className="maker-preview__hint">{STYLE_MAP[draft.style].blurb}</p>
            </div>
          </section>

          <form className="maker-form" onSubmit={handleSubmit} noValidate>
            {loadState === "error" ? (
              <div className="maker-alert" role="alert">
                <div>
                  <strong>This card can&apos;t be edited.</strong>
                  <p>{loadError}</p>
                </div>
                <button type="button" className="btn btn--quiet btn--small" onClick={startNewCard}>
                  Make a new card
                </button>
              </div>
            ) : null}

            <fieldset className="maker-fieldset" disabled={loadState === "loading"}>
              {editingId && loadState === "ready" ? (
                <div className="maker-editing">
                  <p>
                    You are editing a saved card. Saving again keeps the same link.
                  </p>
                  <button type="button" onClick={startNewCard}>
                    Start a new card
                  </button>
                </div>
              ) : null}

              <div className="field-row">
                <SongField
                  value={draft.song}
                  onChange={(value) => update("song", value)}
                  onPick={(title, artist) =>
                    setDraft((previous) => ({ ...previous, song: title, artist }))
                  }
                  enabled={!editingId && loadState === "ready"}
                />
                <TextField
                  id="artist"
                  label="Artist"
                  optional
                  value={draft.artist}
                  onChange={(value) => update("artist", value)}
                  placeholder="e.g. Kacey Musgraves"
                />
              </div>

              <TextField
                id="line1"
                label="Line 1"
                value={draft.line1}
                onChange={(value) => update("line1", value)}
                placeholder="Write the line you love"
                inputRef={line1Ref}
              />
              <TextField
                id="line2"
                label="Line 2"
                optional
                value={draft.line2}
                onChange={(value) => update("line2", value)}
                placeholder="Add a second line, or leave it empty"
              />

              <div className="control-group">
                <div className="control-label" id="style-label">
                  Style
                </div>
                <div className="style-pick" role="group" aria-labelledby="style-label">
                  {CARD_STYLES.map((style) => {
                    const active = draft.style === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        className={`style-pick__btn${active ? " is-active" : ""}`}
                        aria-pressed={active}
                        onClick={() => chooseStyle(style.id)}
                      >
                        <StyleGlyph style={style.id} />
                        <span>{style.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="control-group">
                <div className="control-label" id="font-label">
                  Font
                </div>
                <div className="segmented font-pick" role="group" aria-labelledby="font-label">
                  {CARD_FONTS.map((font) => {
                    const active = draft.font === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        className={`segmented__btn${active ? " is-active" : ""}`}
                        aria-pressed={active}
                        onClick={() => update("font", font.id)}
                      >
                        <span
                          className="font-pick__aa"
                          style={{ fontFamily: FONT_MAP[font.id].css }}
                          aria-hidden="true"
                        >
                          {font.sample}
                        </span>
                        {font.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="control-group">
                <div className="range-head">
                  <label className="control-label" htmlFor="size">
                    Text size
                  </label>
                  <output className="range__value" htmlFor="size">
                    {draft.size}%
                  </output>
                </div>
                <input
                  id="size"
                  className="range"
                  type="range"
                  min={SIZE_MIN}
                  max={SIZE_MAX}
                  step={SIZE_STEP}
                  value={draft.size}
                  onChange={(event) => update("size", Number(event.target.value))}
                  style={{ "--fill": sizeFill } as CSSVars}
                />
                <div className="range__ends" aria-hidden="true">
                  <span>Small</span>
                  <span>Big</span>
                </div>
              </div>

              <div className="control-group">
                <div className="control-label">Colors</div>
                <div className="color-rows">
                  <div className="color-row">
                    <span className="color-row__label" id="text-color-label">
                      Text
                    </span>
                    <div className="swatches" role="group" aria-labelledby="text-color-label">
                      {TEXT_COLORS.map((color) => {
                        const active = draft.textColor === color.id;
                        const allowed = allowedTexts.includes(color.id);
                        const lightSwatch = luminance(color.hex) > 0.45;
                        return (
                          <button
                            key={color.id}
                            type="button"
                            className={`swatch${active ? " is-active" : ""}`}
                            style={{ backgroundColor: color.hex } as CSSProperties}
                            aria-label={`${color.name} text`}
                            aria-pressed={active}
                            disabled={!allowed}
                            title={
                              allowed
                                ? `${color.name} text`
                                : `${color.name} has too little contrast on this background`
                            }
                            onClick={() => update("textColor", color.id as TextColorId)}
                          >
                            {active ? (
                              <span
                                className="swatch__tick"
                                style={{ color: lightSwatch ? "#1A1714" : "#FAF6EF" }}
                                aria-hidden="true"
                              >
                                ✓
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="color-row">
                    <span className="color-row__label" id="bg-color-label">
                      Background
                    </span>
                    <div className="swatches" role="group" aria-labelledby="bg-color-label">
                      {BG_COLORS.map((color) => {
                        const active = draft.bgColor === color.id;
                        return (
                          <button
                            key={color.id}
                            type="button"
                            className={`swatch${active ? " is-active" : ""}`}
                            style={{ backgroundColor: color.hex } as CSSProperties}
                            aria-label={`${color.name} background`}
                            aria-pressed={active}
                            title={`${color.name} background`}
                            onClick={() => chooseBackground(color.id)}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="control-group">
                <div className="control-label" id="tempo-label">
                  Tempo
                </div>
                <div className="segmented" role="group" aria-labelledby="tempo-label">
                  {TEMPO_OPTIONS.map((option) => {
                    const active = draft.tempo === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        className={`segmented__btn${active ? " is-active" : ""}`}
                        aria-pressed={active}
                        onClick={() => chooseTempo(option.id)}
                      >
                        {option.name}
                      </button>
                    );
                  })}
                </div>
                <p className="tempo-note">
                  One word every {TEMPO_MS[draft.tempo]} ms. Holds 2 seconds at the end.
                </p>
              </div>
            </fieldset>

            <p className="maker-note">
              Use your own words or a short line. Do not upload song files or
              cover art. Keep each line to {LIMITS.line1} characters or less.
            </p>

            {saveError ? (
              <p className="maker-error" role="alert">
                {saveError}
              </p>
            ) : null}

            <div className="maker-actions">
              <button
                type="button"
                className="btn btn--quiet maker-actions__play"
                onClick={handlePlay}
                disabled={loadState === "loading"}
                aria-label="Play the preview again"
              >
                <PlayIcon />
                <span>Play</span>
              </button>
              <button
                type="submit"
                className="btn maker-actions__save"
                disabled={!canSave}
                aria-label="Save and get link"
              >
                {saveState === "saving" ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    Saving…
                  </>
                ) : (
                  <>
                    <span className="label-full">Save and get link</span>
                    <span className="label-short">Save &amp; link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn--quiet maker-actions__download"
                onClick={openDownloadDialog}
                disabled={!ready}
                aria-label="Download image"
              >
                <DownloadIcon />
                <span className="label-full">Download image</span>
                <span className="label-short">Image</span>
              </button>
            </div>
          </form>
        </div>

        <p className="maker-foot">
          Your card stays out of sight until you share its link.{" "}
          <Link href="/privacy">Privacy</Link>
        </p>

        {/* Off-screen export cards at exact PNG sizes. */}
        <div className="export-stage" aria-hidden="true">
          <div
            className="export-frame export-frame--post"
            ref={(node) => {
              exportRefs.current.post = node;
            }}
          >
            <Card data={exportData} playing={false} loop={false} exporting decorative />
          </div>
          <div
            className="export-frame export-frame--story"
            ref={(node) => {
              exportRefs.current.story = node;
            }}
          >
            <Card data={exportData} playing={false} loop={false} exporting decorative />
          </div>
        </div>
      </main>

      {savedCard ? (
        <div
          className="dialog"
          ref={savedDialogRef}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeSaved();
          }}
        >
          <div
            className="dialog__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="saved-title"
            tabIndex={-1}
          >
            <div className="dialog__head">
              <span className="dialog__mark" aria-hidden="true" />
              <button
                type="button"
                className="dialog__close"
                onClick={closeSaved}
                aria-label="Close"
              >
                <CloseIcon />
              </button>
            </div>
            <h2 id="saved-title" className="dialog__title">
              {savedCard.updated ? "Card updated." : "Your card is ready."}
            </h2>
            <p className="dialog__copy">
              Anyone with this link can open your card. Keep it close, or send
              it somewhere bright.
            </p>

            <div className="copy-row">
              <input
                ref={urlInputRef}
                id="saved-url"
                className="copy-input"
                type="text"
                readOnly
                value={savedCard.url}
                onFocus={(event) => event.currentTarget.select()}
                aria-label="Share link"
              />
              <button
                id="saved-copy"
                type="button"
                className="btn copy-btn"
                onClick={() => void handleCopy()}
              >
                {copied ? "Copied!" : "Copy link"}
              </button>
            </div>
            {copyError ? (
              <p className="dialog__error" role="alert">
                {copyError}
              </p>
            ) : null}

            <div className="dialog__share">
              <a
                className="btn btn--quiet btn--small"
                href={`https://wa.me/?text=${encodeURIComponent(savedCard.url)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
              <a
                className="btn btn--quiet btn--small"
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent("A lyric card on Sunglow")}&url=${encodeURIComponent(savedCard.url)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                X
              </a>
            </div>

            <div className="wall-toggle">
              <h3 className="wall-toggle__title">Public wall</h3>
              <p className="wall-toggle__copy">
                Add this card to the public wall so anyone can see it on the Wall
                page. You can remove it here at any time.
              </p>
              {wallError ? (
                <p className="dialog__error" role="alert">
                  {wallError}
                </p>
              ) : null}
              <button
                type="button"
                className="btn btn--quiet btn--small wall-toggle__btn"
                onClick={() => void handleWallToggle()}
                disabled={wallBusy}
                aria-pressed={listed}
              >
                {wallBusy
                  ? "Saving…"
                  : listed
                    ? "Remove from wall"
                    : "Add to the public wall"}
              </button>
            </div>

            <div className="saved-actions">
              <button
                type="button"
                className="btn btn--quiet btn--small"
                onClick={downloadFromSaved}
              >
                <DownloadIcon />
                Download image
              </button>
              <button
                type="button"
                className="btn btn--quiet btn--small"
                onClick={editFromSaved}
              >
                Edit
              </button>
            </div>

            <a className="dialog__open" href={savedCard.url}>
              Open the card <span aria-hidden="true">↗</span>
            </a>
            <p className="dialog__fine">Edit works only on this browser and device.</p>
          </div>
        </div>
      ) : null}

      {downloadOpen ? (
        <div
          className="dialog"
          ref={downloadDialogRef}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDownload();
          }}
        >
          <div
            className="dialog__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="download-title"
            tabIndex={-1}
          >
            <div className="dialog__head">
              <span className="dialog__mark" aria-hidden="true" />
              <button
                type="button"
                className="dialog__close"
                onClick={closeDownload}
                aria-label="Close"
                disabled={downloadState === "working"}
              >
                <CloseIcon />
              </button>
            </div>
            <h2 id="download-title" className="dialog__title">
              Save your card.
            </h2>
            <p className="dialog__copy">
              Pick a size. The image is made in your browser and matches the
              card on screen.
            </p>

            <div className="download-options" role="group" aria-label="Image size">
              <button
                id="download-post"
                type="button"
                className={`download-option${downloadFormat === "post" ? " is-active" : ""}`}
                aria-pressed={downloadFormat === "post"}
                disabled={downloadState === "working"}
                onClick={() => setDownloadFormat("post")}
              >
                <span className="download-option__shape download-option__shape--post" aria-hidden="true" />
                <span className="download-option__text">
                  <strong>Post</strong>
                  <small>1080 × 1350</small>
                </span>
              </button>
              <button
                type="button"
                className={`download-option${downloadFormat === "story" ? " is-active" : ""}`}
                aria-pressed={downloadFormat === "story"}
                disabled={downloadState === "working"}
                onClick={() => setDownloadFormat("story")}
              >
                <span className="download-option__shape download-option__shape--story" aria-hidden="true" />
                <span className="download-option__text">
                  <strong>Story</strong>
                  <small>1080 × 1920</small>
                </span>
              </button>
            </div>

            {downloadError ? (
              <p className="dialog__error" role="alert">
                {downloadError}
              </p>
            ) : null}

            <button
              type="button"
              className="btn dialog__primary"
              onClick={() => void handleDownload()}
              disabled={downloadState === "working"}
            >
              {downloadState === "working" ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Making your image…
                </>
              ) : downloadState === "error" ? (
                "Try again"
              ) : (
                <>
                  <DownloadIcon />
                  Download PNG
                </>
              )}
            </button>
            <p className="dialog__fine">PNG · {DOWNLOAD_SIZES[downloadFormat].width} × {DOWNLOAD_SIZES[downloadFormat].height} px</p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
