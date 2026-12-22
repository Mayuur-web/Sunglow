"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import { Card } from "@/components/Card";
import { MusicToggle } from "@/components/MusicToggle";
import { Unavailable } from "@/components/Unavailable";
import {
  BG_MAP,
  TEXT_MAP,
  luminance,
  type CardData,
} from "@/lib/card-data";
import { getEditKey } from "@/lib/device";

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

interface ShareViewProps {
  card: {
    id: string;
    data: CardData;
  };
}

function ReplayIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M13.2 8a5.2 5.2 0 1 1-1.52-3.68M13.2 2.4v2.9h-2.9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function legacyCopy(text: string): boolean {
  let area: HTMLTextAreaElement | null = null;
  try {
    area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "-9999px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area?.remove();
  }
}

export function ShareView({ card }: ShareViewProps) {
  const [token, setToken] = useState(0);
  const [canEdit, setCanEdit] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const [reportError, setReportError] = useState("");
  const [hidden, setHidden] = useState(false);
  const [pageUrl, setPageUrl] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | null>(null);
  const reportButtonRef = useRef<HTMLButtonElement>(null);

  const bgHex = BG_MAP[card.data.bgColor].hex;
  const textHex = TEXT_MAP[card.data.textColor].hex;
  const darkBg = luminance(bgHex) < 0.32;

  const style = {
    "--bg": bgHex,
    "--text": textHex,
    "--share-danger": darkBg ? "#FFB4A8" : "#9E2F1F",
  } as CSSVars;

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3600);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  /* Build share links from the address in the browser bar. */
  useEffect(() => {
    setPageUrl(window.location.href);
  }, [card.id]);

  /* Show Edit only when this browser holds the matching key. */
  useEffect(() => {
    const key = getEditKey(card.id);
    if (!key) return;
    let cancelled = false;
    fetch(`/api/cards/${encodeURIComponent(card.id)}/edit`, {
      headers: { "x-edit-key": key },
      cache: "no-store",
    })
      .then((response) => {
        if (!cancelled) setCanEdit(response.ok);
      })
      .catch(() => {
        if (!cancelled) setCanEdit(false);
      });
    return () => {
      cancelled = true;
    };
  }, [card.id]);

  useEffect(() => {
    if (!reportOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setReportOpen(false);
        reportButtonRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [reportOpen]);

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      showToast("Link copied.");
      return;
    } catch {
      // Clipboard access can be blocked; try the older copy method.
    }
    if (legacyCopy(url)) {
      showToast("Link copied.");
    } else {
      showToast("Could not copy. Copy the link from the address bar.");
    }
  };

  const handleReport = async () => {
    if (reporting || reported) return;
    setReporting(true);
    setReportError("");
    try {
      const response = await fetch(
        `/api/cards/${encodeURIComponent(card.id)}/report`,
        { method: "POST" },
      );
      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        setReportError(
          typeof body?.error === "string"
            ? body.error
            : "Could not send the report. Please try again.",
        );
        setReporting(false);
        return;
      }
      if (body?.hidden === true || body?.available === false) {
        setHidden(true);
        setReporting(false);
        return;
      }
      setReporting(false);
      setReportOpen(false);
      setReported(true);
      showToast("Thanks. We will take a look.");
    } catch {
      setReportError("Could not send the report. Check your connection and try again.");
      setReporting(false);
    }
  };

  if (hidden) {
    return (
      <Unavailable
        title="This card is not available."
        copy="It was hidden after reports."
        homeLabel="Back to home"
      />
    );
  }

  return (
    <div className="share-root" style={style}>
      <Card
        data={card.data}
        playing
        loop={false}
        token={token}
        screen
      />

      <div className="share-ui" style={style}>
        <div className="share-top">
          {canEdit ? (
            <Link
              href={`/make?edit=${encodeURIComponent(card.id)}`}
              className="share-glass share-pill share-edit"
            >
              Edit
            </Link>
          ) : null}
          <MusicToggle key={card.id} className="share-glass share-pill share-music" />
        </div>

        {toast ? (
          <div className="share-glass share-toast" role="status">
            {toast}
          </div>
        ) : null}

        {reportOpen && !reported ? (
          <div
            className="share-glass share-report-pop"
            role="dialog"
            aria-labelledby="report-title"
          >
            <h2 id="report-title" className="share-report-pop__title">
              Report this card?
            </h2>
            <p className="share-report-pop__copy">
              A card hides itself after three reports. Reports are anonymous.
            </p>
            {reportError ? (
              <p className="share-report-pop__error" role="alert">
                {reportError}
              </p>
            ) : null}
            <div className="share-report-pop__actions">
              <button
                type="button"
                className="share-glass share-pill share-report-pop__cancel"
                onClick={() => {
                  setReportOpen(false);
                  setReportError("");
                }}
                disabled={reporting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => void handleReport()}
                disabled={reporting}
              >
                {reporting ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    Sending…
                  </>
                ) : (
                  "Report card"
                )}
              </button>
            </div>
          </div>
        ) : null}

        <div className="share-links">
          <button
            type="button"
            className="share-glass share-pill share-share-btn"
            onClick={() => void handleCopyLink()}
          >
            Copy link
          </button>
          {pageUrl ? (
            <>
              <a
                className="share-glass share-pill share-share-btn"
                href={`https://wa.me/?text=${encodeURIComponent(pageUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
              <a
                className="share-glass share-pill share-share-btn"
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${card.data.song} — a lyric card on Sunglow`)}&url=${encodeURIComponent(pageUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                X
              </a>
            </>
          ) : null}
        </div>

        <div className="share-bottom">
          <Link href="/make" className="btn btn--small share-make">
            Make your own
          </Link>
          <button
            type="button"
            className="share-glass share-pill share-replay"
            onClick={() => setToken((value) => value + 1)}
            aria-label="Replay card"
          >
            <ReplayIcon />
            Replay
          </button>
          <button
            ref={reportButtonRef}
            type="button"
            className="share-glass share-pill share-report"
            onClick={() => {
              setReportError("");
              setReportOpen((value) => !value);
            }}
            disabled={reported}
            aria-expanded={reportOpen}
          >
            {reported ? "Reported" : "Report"}
          </button>
        </div>
      </div>
    </div>
  );
}
