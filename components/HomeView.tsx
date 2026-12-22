"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { Card } from "@/components/Card";
import { MusicToggle } from "@/components/MusicToggle";
import { SunMark } from "@/components/SunMark";
import { useModal } from "@/lib/useModal";
import {
  CARD_STYLES,
  HERO_SAMPLE,
  SAMPLE_LINE,
  STYLE_MAP,
  dailyCard,
  sampleCard,
  type CardData,
  type StyleId,
} from "@/lib/card-data";

const FAQS = [
  {
    question: "Is Sunglow free?",
    answer:
      "Yes. Making a card, sharing its link, and downloading an image cost nothing.",
  },
  {
    question: "Do I need an account?",
    answer:
      "No. There is no sign-up, no email, and no password. Your card gets a link as soon as you save it.",
  },
  {
    question: "Can I use any song?",
    answer:
      "Use any song title. For lyrics, use your own words or a short line, not the full lyrics. You are responsible for what you share.",
  },
  {
    question: "Will it post to Instagram?",
    answer:
      "No. Sunglow does not connect to Instagram or any social network. Download a post or story image and share it yourself.",
  },
  {
    question: "Can I edit a card later?",
    answer:
      "Yes, on the same browser and device where you made it. The edit key stays in that browser and is never shown to people who open your link.",
  },
  {
    question: "How do I remove a card?",
    answer:
      "Open the card and choose Report. A card hides itself after three reports. Reports are anonymous.",
  },
];

function makerHref(card: CardData): string {
  const params = new URLSearchParams({
    style: card.style,
    song: card.song,
    artist: card.artist,
    line1: card.line1,
    line2: card.line2,
  });
  return `/make?${params.toString()}`;
}

export function HomeView() {
  const [daily, setDaily] = useState<CardData | null>(null);
  const [openStyle, setOpenStyle] = useState<StyleId | null>(null);
  const [modalToken, setModalToken] = useState(0);
  const [tilesInView, setTilesInView] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  /* Pick the daily card after mount so server and client HTML match. */
  useEffect(() => {
    setDaily(dailyCard());
  }, []);

  useEffect(() => {
    const node = gridRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setTilesInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setTilesInView(entry.isIntersecting);
      },
      { threshold: 0.08 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const closeModal = useCallback(() => setOpenStyle(null), []);

  const openModal = useCallback((style: StyleId) => {
    setModalToken((value) => value + 1);
    setOpenStyle(style);
  }, []);

  const modalStyle = openStyle ? STYLE_MAP[openStyle] : null;
  useModal(Boolean(openStyle && modalStyle), closeModal, modalRef, "style-modal-close");

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              A little card for a line you love
            </p>
            <h1 className="hero__title">
              Give your words <em>some light<span className="hero__period">.</span></em>
            </h1>
            <p className="hero__lede">
              Turn a song and a line or two into a moving card you can share
              with one link.
            </p>
            <div className="hero__actions">
              <Link href="/make" className="btn btn--large">
                Make a lyric card <span className="btn__arrow" aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="hero__meta">
              <span>Free</span>
              <span>No account</span>
              <span>About a minute</span>
            </p>
          </div>

          <div className="hero__stage">
            <SunMark className="hero__sun" />
            <div className="hero__card-wrap">
              <div className="hero__card-glow" aria-hidden="true" />
              <div className="card-frame card-frame--hero">
                <Card data={HERO_SAMPLE} playing loop />
              </div>
              <div className="hero__badge hero__badge--top" aria-hidden="true">
                <span className="hero__live-dot" />
                Stack · playing live
              </div>
              <div className="hero__badge hero__badge--bottom" aria-hidden="true">
                One link. One little card.
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="daily-section" aria-labelledby="daily-title">
        <div className="container daily-grid">
          <div className="daily-copy">
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              Today&apos;s card
            </p>
            <h2 id="daily-title" className="section-title">
              One card, <em>every day.</em>
            </h2>
            <p className="section-lede daily-lede">
              A new sample card plays here each day. Everyone sees the same one.
            </p>
            {daily ? (
              <>
                <p className="daily-meta">
                  <span>{STYLE_MAP[daily.style].name}</span>
                  <span className="daily-meta__sep" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {daily.song}
                    {daily.artist ? ` — ${daily.artist}` : ""}
                  </span>
                </p>
                <div className="daily-actions">
                  <Link href={makerHref(daily)} className="btn">
                    Make this card yours{" "}
                    <span className="btn__arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                  <Link href={`/make?style=${daily.style}`} className="link-quiet">
                    Start blank
                  </Link>
                </div>
              </>
            ) : null}
          </div>
          <div className="daily-stage">
            <div className="card-frame daily-frame">
              {daily ? (
                <Card data={daily} playing loop />
              ) : (
                <div className="daily-placeholder" aria-hidden="true" />
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="styles" className="styles-section" aria-labelledby="styles-title">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">{CARD_STYLES.length} styles</p>
              <h2 id="styles-title" className="section-title">
                One line. <em>Different moods.</em>
              </h2>
            </div>
            <p className="section-lede">
              Every card plays on its own. Tap a style to see it big, then make
              it yours.
            </p>
          </div>

          <div className="styles-grid" ref={gridRef}>
            {CARD_STYLES.map((style) => (
              <article className="style-tile" key={style.id}>
                <div className="style-tile__frame card-frame">
                  <Card
                    data={sampleCard(style.id)}
                    playing={tilesInView}
                    loop
                    decorative
                  />
                  <span className="style-tile__open" aria-hidden="true">
                    Open big <span>↗</span>
                  </span>
                </div>
                <div className="style-tile__meta" aria-hidden="true">
                  <span className="style-tile__name">{style.name}</span>
                  <span className="style-tile__index">
                    {style.index} / {String(CARD_STYLES.length).padStart(2, "0")}
                  </span>
                </div>
                <Link
                  href={`/make?style=${style.id}`}
                  className="style-tile__make"
                >
                  Make it yours <span aria-hidden="true">→</span>
                </Link>
                <button
                  type="button"
                  className="style-tile__hit"
                  onClick={() => openModal(style.id)}
                  aria-label={`Open the ${style.name} style big`}
                  aria-haspopup="dialog"
                >
                  <span className="sr-only">Open {style.name}</span>
                </button>
              </article>
            ))}
          </div>

          <p className="styles-foot">
            Every style plays the line <span>“{SAMPLE_LINE}”</span> — the same words,
            a different feeling each time.
          </p>
        </div>
      </section>

      <section id="how" className="how-section" aria-labelledby="how-title">
        <div className="container">
          <div className="how-panel">
            <SunMark className="how-panel__sun" />
            <div className="how-panel__head">
              <p className="eyebrow eyebrow--light">How it works</p>
              <h2 id="how-title" className="section-title section-title--light">
                From a line to a little <em>light.</em>
              </h2>
            </div>
            <ol className="how-steps">
              <li>
                <span className="how-steps__num">01</span>
                <h3>Type the song and a line.</h3>
                <p>
                  Add one or two short lines — your own words or a favorite
                  lyric. Sixty characters each.
                </p>
              </li>
              <li>
                <span className="how-steps__num">02</span>
                <h3>Pick a mood.</h3>
                <p>
                  Choose a style, type, color, and tempo. The card plays as you
                  go.
                </p>
              </li>
              <li>
                <span className="how-steps__num">03</span>
                <h3>Share it or save it.</h3>
                <p>
                  Send one link, or download a post or story image for anywhere
                  else.
                </p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section id="faq" className="faq-section" aria-labelledby="faq-title">
        <div className="container faq-grid">
          <div className="faq-intro">
            <p className="eyebrow">FAQ</p>
            <h2 id="faq-title" className="section-title">
              Small questions, <em>short answers.</em>
            </h2>
            <p className="section-lede">
              Still curious? <Link href="/contact" className="text-link">Send a note.</Link>
            </p>
          </div>
          <div className="faq-list">
            {FAQS.map((item, index) => (
              <details className="faq-item" key={item.question} open={index === 0}>
                <summary>
                  <span>{item.question}</span>
                  <span className="faq-item__icon" aria-hidden="true" />
                </summary>
                <p className="faq-item__answer">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {openStyle && modalStyle ? (
        <div
          ref={modalRef}
          className="style-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="style-modal-title"
          tabIndex={-1}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="style-modal__panel">
            <div className="style-modal__head">
              <div>
                <span className="style-modal__index">
                  Style {modalStyle.index} / {String(CARD_STYLES.length).padStart(2, "0")}
                </span>
                <h2 id="style-modal-title" className="style-modal__title">
                  {modalStyle.name}
                </h2>
              </div>
              <button
                id="style-modal-close"
                type="button"
                className="style-modal__close"
                onClick={closeModal}
                aria-label="Close preview"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 3l10 10M13 3L3 13"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <div className="style-modal__frame card-frame">
              <Card
                key={`${openStyle}-${modalToken}`}
                data={sampleCard(openStyle)}
                playing
                loop
                token={modalToken}
              />
            </div>

            <div className="style-modal__foot">
              <p className="style-modal__blurb">{modalStyle.blurb}</p>
              <div className="style-modal__actions">
                <button
                  type="button"
                  className="modal-quiet"
                  onClick={() => setModalToken((value) => value + 1)}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M13.2 8a5.2 5.2 0 1 1-1.52-3.68M13.2 2.4v2.9h-2.9"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Replay
                </button>
                <MusicToggle className="modal-quiet" />
                <Link
                  href={`/make?style=${openStyle}`}
                  className="btn btn--small"
                >
                  Make it yours <span className="btn__arrow" aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
