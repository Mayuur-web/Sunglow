"use client";

import { Fragment, type CSSProperties, type ReactNode } from "react";

import {
  BG_MAP,
  FONT_MAP,
  HOLD_MS,
  TEMPO_MS,
  TEXT_MAP,
  charCount,
  wordsOf,
  type CardData,
  type FontId,
  type SoftFields,
} from "@/lib/card-data";
import { usePrefersReducedMotion, useSequence } from "@/lib/useSequence";

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

interface CardProps {
  data: CardData;
  soft?: Partial<SoftFields>;
  /** When false, the card shows its finished state. */
  playing?: boolean;
  loop?: boolean;
  /** Change this number to restart playback. */
  token?: number;
  exporting?: boolean;
  /** Full-viewport layout for the share page. */
  screen?: boolean;
  decorative?: boolean;
  className?: string;
}

interface ViewProps {
  data: CardData;
  soft: SoftFields;
  active: boolean;
  loop: boolean;
  token: number;
}

const NO_SOFT: SoftFields = {
  song: false,
  artist: false,
  line1: false,
  line2: false,
};

function factors(font: FontId): number {
  if (font === "mono") return 0.6;
  if (font === "sans") return 0.53;
  return 0.5;
}

function stackFit(maxLen: number, font: FontId): number {
  const factor = factors(font);
  if (maxLen <= 26) return Math.min(13.5, 84 / (Math.max(1, maxLen) * factor));
  return font === "mono" ? 4.7 : 6;
}

function threadFit(maxLen: number, font: FontId): number {
  const factor = factors(font);
  if (maxLen <= 25) return Math.min(9.2, 72 / (Math.max(1, maxLen) * factor));
  return font === "mono" ? 4.4 : 5;
}

function codeFit(maxLen: number, font: FontId): number {
  const factor = factors(font);
  if (maxLen <= 24) return Math.min(8.2, 66 / (Math.max(1, maxLen) * factor));
  return font === "mono" ? 4.3 : font === "sans" ? 4.6 : 4.4;
}

function posterFit(maxLen: number, font: FontId): number {
  const factor = factors(font);
  if (maxLen <= 24) return Math.min(15, 86 / (Math.max(1, maxLen) * factor));
  return font === "mono" ? 4.8 : 6.2;
}

function threadTypingMs(wordCount: number, tempoMs: number): number {
  return Math.max(450, Math.min(950, Math.round(wordCount * tempoMs * 0.85)));
}

function useWordSequence(
  data: CardData,
  active: boolean,
  loop: boolean,
  token: number,
) {
  const words1 = wordsOf(data.line1);
  const words2 = wordsOf(data.line2);
  const all = [...words1, ...words2];
  const steps = all.map(() => TEMPO_MS[data.tempo]);
  const step = useSequence(steps, active, loop, HOLD_MS, token);
  return { words1, words2, all, step };
}

function CardFooter({ data, soft }: { data: CardData; soft: SoftFields }) {
  return (
    <div className="card-footer">
      <span className={`card-footer__song${soft.song ? " is-soft" : ""}`}>
        {data.song}
      </span>
      {data.artist ? (
        <>
          <span className="card-footer__dot" aria-hidden="true" />
          <span className={`card-footer__artist${soft.artist ? " is-soft" : ""}`}>
            {data.artist}
          </span>
        </>
      ) : null}
    </div>
  );
}

function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`sparkle ${className}`.trim()}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M20 0c1.2 11.6 8.4 18.8 20 20-11.6 1.2-18.8 8.4-20 20C18.8 28.4 11.6 21.2 0 20 11.6 18.8 18.8 11.6 20 0Z"
        fill="currentColor"
      />
    </svg>
  );
}

function WordSpans({
  words,
  offset,
  litCount,
  soft,
  active,
  currentClass = "is-current",
  className = "word",
  onlyLit = false,
}: {
  words: string[];
  offset: number;
  litCount: number;
  soft: boolean;
  active: boolean;
  currentClass?: string;
  className?: string;
  onlyLit?: boolean;
}): ReactNode {
  const visibleCount = Math.max(0, Math.min(words.length, litCount - offset));
  const list = onlyLit ? words.slice(0, visibleCount) : words;
  return list.map((word, i) => {
    const index = offset + i;
    const lit = index < litCount;
    const current = active && lit && index === litCount - 1;
    const classes = [
      className,
      lit ? "is-lit" : "",
      current ? currentClass : "",
      soft ? "is-soft" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return (
      <Fragment key={`${index}-${word}`}>
        <span className={classes}>{word}</span>
        {i < list.length - 1 ? " " : null}
      </Fragment>
    );
  });
}

/* ------------------------------------------------------------------ */
/* 01 · Stack                                                          */
/* ------------------------------------------------------------------ */

function StackView({ data, soft, active, loop, token }: ViewProps) {
  const { words1, words2, step } = useWordSequence(data, active, loop, token);
  const maxLen = Math.max(1, charCount(data.line1), charCount(data.line2));
  const fit = stackFit(maxLen, data.font);

  return (
    <div
      className={`stack${active ? " is-animating" : ""}`}
      style={{ "--fit": `${fit}cqw` } as CSSVars}
    >
      <span className="stack__dot" aria-hidden="true" />
      <div className="stack__inner" aria-hidden="true">
        {words1.length > 0 ? (
          <p className="stack__line">
            <WordSpans
              words={words1}
              offset={0}
              litCount={step}
              soft={soft.line1}
              active={active}
            />
          </p>
        ) : null}
        {words2.length > 0 ? (
          <p className="stack__line stack__line--two">
            <WordSpans
              words={words2}
              offset={words1.length}
              litCount={step}
              soft={soft.line2}
              active={active}
            />
          </p>
        ) : null}
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 02 · Thread                                                         */
/* ------------------------------------------------------------------ */

function ThreadView({ data, soft, active, loop, token }: ViewProps) {
  const lines = [
    { text: data.line1, soft: soft.line1 },
    ...(data.line2 ? [{ text: data.line2, soft: soft.line2 }] : []),
  ];
  const steps = lines.map((line) =>
    threadTypingMs(wordsOf(line.text).length, TEMPO_MS[data.tempo]),
  );
  const step = useSequence(steps, active, loop, HOLD_MS, token);
  const shown = Math.min(step, lines.length);
  const typingIndex = step < lines.length ? step : -1;
  const maxLen = Math.max(1, charCount(data.line1), charCount(data.line2));
  const fit = threadFit(maxLen, data.font);
  const single = lines.length === 1;
  const bubbleText = data.bgColor === "amber" ? "var(--bg)" : "#1A1714";

  return (
    <div
      className={`thread${active ? " is-animating" : ""}${single ? " thread--single" : ""}`}
      style={
        {
          "--fit": `${fit}cqw`,
          "--bubble-strong-bg": "var(--accent)",
          "--bubble-strong-text": bubbleText,
        } as CSSVars
      }
    >
      <div className="thread__head" aria-hidden="true">
        <span className="thread__avatar" />
        <span className="thread__label">a little note</span>
        <span className="thread__bars">
          <i />
          <i />
          <i />
        </span>
      </div>

      <div className="thread__bubbles" aria-hidden="true">
        {lines.slice(0, shown).map((line, index) => {
          const side = single ? "single" : index === 0 ? "left" : "right";
          return (
            <div
              key={`${index}-${line.text}`}
              className={`bubble bubble--${side}${index === 1 ? " bubble--strong" : ""}${line.soft ? " is-soft" : ""}`}
            >
              <span className="bubble__text">{line.text}</span>
            </div>
          );
        })}
        {typingIndex >= 0 ? (
          <div
            className={`bubble bubble--typing bubble--${single ? "single" : typingIndex === 0 ? "left" : "right"}`}
          >
            <span className="typing">
              <span className="typing__dot" />
              <span className="typing__dot" />
              <span className="typing__dot" />
            </span>
          </div>
        ) : null}
      </div>

      <CardFooter data={data} soft={soft} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 03 · Code                                                           */
/* ------------------------------------------------------------------ */

function Cursor() {
  return <span className="code__cursor" aria-hidden="true" />;
}

function CodeView({ data, soft, active, loop, token }: ViewProps) {
  const { words1, words2, all, step } = useWordSequence(data, active, loop, token);
  const maxLen = Math.max(1, charCount(data.line1), charCount(data.line2));
  const fit = codeFit(maxLen, data.font);

  const cursorOnLine1 = !words2.length || step <= words1.length;
  const cursorOnLine2 = words2.length > 0 && step > words1.length;

  return (
    <div
      className={`code${active ? " is-animating" : ""}`}
      style={{ "--fit": `${fit}cqw` } as CSSVars}
    >
      <div className="code__window" aria-hidden="true">
        <div className="code__bar">
          <span className="code__dots">
            <i />
            <i />
            <i />
          </span>
          <span className="code__file">lyric.txt</span>
          <span className="code__lang">plain text</span>
        </div>
        <div className="code__body">
          <div className="code__row">
            <span className="code__num">1</span>
            <p className={`code__text${soft.line1 ? " is-soft" : ""}`}>
              <WordSpans
                words={words1}
                offset={0}
                litCount={step}
                soft={soft.line1}
                active={active}
                className="code-word"
                onlyLit
              />
              {cursorOnLine1 ? <Cursor /> : null}
            </p>
          </div>
          {words2.length > 0 ? (
            <div className="code__row">
              <span className="code__num">2</span>
              <p className={`code__text${soft.line2 ? " is-soft" : ""}`}>
                <WordSpans
                  words={words2}
                  offset={words1.length}
                  litCount={step}
                  soft={soft.line2}
                  active={active}
                  className="code-word"
                  onlyLit
                />
                {cursorOnLine2 ? <Cursor /> : null}
              </p>
            </div>
          ) : null}
        </div>
        <div className="code__status">
          <span>utf-8</span>
          <span>
            {all.length} {all.length === 1 ? "word" : "words"}
          </span>
        </div>
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 04 · Receipt                                                        */
/* ------------------------------------------------------------------ */

interface ReceiptItem {
  word: string;
  soft: boolean;
}

function ReceiptView({ data, soft, active, loop, token }: ViewProps) {
  const items: ReceiptItem[] = [
    ...wordsOf(data.line1).map((word) => ({ word, soft: soft.line1 })),
    ...wordsOf(data.line2).map((word) => ({ word, soft: soft.line2 })),
  ];
  const steps = items.map(() => TEMPO_MS[data.tempo]);
  const step = useSequence(steps, active, loop, HOLD_MS, token);

  const count = Math.max(1, items.length);
  const columns = count > 63 ? 4 : count > 30 ? 3 : count > 14 ? 2 : 1;
  const rows = Math.ceil(count / columns);
  const itemFit = Math.min(4 * (data.size / 100), 43 / (rows * 1.55));
  const total = items.reduce((sum, item) => sum + charCount(item.word), 0);
  const darkBg =
    data.bgColor === "ink" || data.bgColor === "dusk" || data.bgColor === "moss";
  const paper = darkBg
    ? "color-mix(in srgb, var(--bg) 80%, white 9%)"
    : "color-mix(in srgb, var(--bg) 58%, white 42%)";

  return (
    <div
      className={`receipt${active ? " is-animating" : ""}`}
      style={{ "--paper": paper, "--item-fit": `${itemFit}cqh` } as CSSVars}
    >
      <div className="receipt__paper" aria-hidden="true">
        <div className="receipt__head">
          <div className="receipt__brand">Sunglow Receipt</div>
          <div className="receipt__sub">a small song, itemized</div>
        </div>
        <div className="receipt__rule" />
        <div className="receipt__labels">
          <span>{columns > 1 ? `${columns} columns` : "item"}</span>
          <span>letters</span>
        </div>
        <div
          className="receipt__items"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {items.map((item, index) => (
            <div
              key={`${index}-${item.word}`}
              className={`receipt__item${index < step ? " is-shown" : ""}${item.soft ? " is-soft" : ""}`}
            >
              <span className="receipt__word">{item.word}</span>
              <span className="receipt__dots" />
              <span className="receipt__qty">{charCount(item.word)}</span>
            </div>
          ))}
        </div>
        <div className="receipt__rule receipt__rule--thick" />
        <div className={`receipt__total${step >= items.length ? " is-shown" : ""}`}>
          <div className="receipt__total-copy">
            <span className="receipt__total-label">Total</span>
            <span className="receipt__total-note">song length · letters</span>
          </div>
          <span className="receipt__total-value">{total}</span>
        </div>
        <div className="receipt__barcode" />
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 05 · Poster                                                         */
/* ------------------------------------------------------------------ */

function PosterView({ data, soft, active, loop, token }: ViewProps) {
  const { words1, words2, step } = useWordSequence(data, active, loop, token);
  const maxLen = Math.max(1, charCount(data.line1), charCount(data.line2));
  const fit = posterFit(maxLen, data.font);

  return (
    <div
      className={`poster${active ? " is-animating" : ""}`}
      style={{ "--fit": `${fit}cqw` } as CSSVars}
    >
      <div className="poster__top" aria-hidden="true">
        <span>Sunglow presents</span>
        <span className="poster__rule" />
        <span>Lyric card</span>
      </div>
      <Sparkle className="poster__spark" />
      <div className="poster__center" aria-hidden="true">
        <div className="poster__lines">
          {words1.length > 0 ? (
            <p className="poster__line poster__line--one">
              <WordSpans
                words={words1}
                offset={0}
                litCount={step}
                soft={soft.line1}
                active={active}
                className="poster__word"
                currentClass="is-fresh"
              />
            </p>
          ) : null}
          {words2.length > 0 ? (
            <p className="poster__line poster__line--two">
              <WordSpans
                words={words2}
                offset={words1.length}
                litCount={step}
                soft={soft.line2}
                active={active}
                className="poster__word"
                currentClass="is-fresh"
              />
            </p>
          ) : null}
        </div>
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 06 · Marquee                                                        */
/* ------------------------------------------------------------------ */

function MarqueeView({ data, soft, active, token }: ViewProps) {
  const line1 = data.line1 || " ";
  const line2 = data.line2 || "";
  const totalWords = Math.max(1, wordsOf(data.line1).length + wordsOf(data.line2).length);
  const duration = Math.min(
    18,
    Math.max(6, (totalWords * TEMPO_MS[data.tempo]) / 1000 * 2.2 + 3),
  );
  const factor = factors(data.font);

  const rowDefs = [
    { text: line1, soft: soft.line1, outline: false, reverse: false },
    {
      text: line2 || line1,
      soft: line2 ? soft.line2 : soft.line1,
      outline: true,
      reverse: true,
    },
    { text: line1, soft: soft.line1, outline: true, reverse: true },
    {
      text: line2 || line1,
      soft: line2 ? soft.line2 : soft.line1,
      outline: false,
      reverse: false,
    },
  ];

  return (
    <div
      className={`marquee${active ? "" : " is-paused"}`}
      style={{ "--dur": `${duration}s` } as CSSVars}
    >
      <div className="marquee__rows" aria-hidden="true" key={token}>
        {rowDefs.map((row, rowIndex) => {
          const estimate = charCount(row.text) * 12.4 * factor;
          const copies = Math.max(
            2,
            Math.min(18, Math.ceil(118 / Math.max(1, estimate + 4))),
          );
          const items = Array.from({ length: copies }, (_, index) => index);
          const group = (
            <div className="marquee__group">
              {items.map((item) => (
                <Fragment key={item}>
                  <span className="marquee__text">{row.text.trim()}</span>
                  <span className="marquee__dot" />
                </Fragment>
              ))}
            </div>
          );
          return (
            <div
              key={rowIndex}
              className={`marquee__row${row.outline ? " marquee__row--outline" : ""}${row.reverse ? " marquee__row--reverse" : ""}${row.soft ? " is-soft" : ""}`}
            >
              <div className="marquee__track">
                {group}
                {group}
              </div>
            </div>
          );
        })}
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

function FeatureLyrics({ data, soft, active, words1, words2, step }:
  Pick<ViewProps, "data" | "soft" | "active"> &
  Pick<ReturnType<typeof useWordSequence>, "words1" | "words2" | "step">
) {
  const fit = Math.min(11, stackFit(Math.max(charCount(data.line1), charCount(data.line2)), data.font));

  return (
    <div className="feature-lyrics" style={{ "--fit": `${fit}cqw` } as CSSVars}>
      {[words1, words2].map((words, index) => words.length > 0 ? (
        <p className="feature-lyrics__line" key={index}>
          <WordSpans
            words={words}
            offset={index === 0 ? 0 : words1.length}
            litCount={step}
            soft={index === 0 ? soft.line1 : soft.line2}
            active={active}
            className="feature-lyrics__word"
          />
        </p>
      ) : null)}
    </div>
  );
}

function VinylView({ data, soft, active, loop, token }: ViewProps) {
  const sequence = useWordSequence(data, active, loop, token);
  const spinning = active && sequence.step < sequence.all.length;

  return (
    <div className="feature-card vinyl">
      <div className="feature-card__body" aria-hidden="true">
        <div className="vinyl__eyebrow"><span>Side A</span><span>33 ⅓ RPM</span></div>
        <div className="vinyl__layout">
          <svg
            key={token}
            className={`vinyl__disc${spinning ? " is-spinning" : ""}`}
            style={{ "--spin-duration": `${TEMPO_MS[data.tempo] * 12}ms` } as CSSVars}
            viewBox="0 0 120 120"
            fill="none"
          >
            <circle cx="60" cy="60" r="59" className="vinyl__surface" />
            <g stroke="currentColor" opacity="0.32">
              <circle cx="60" cy="60" r="55" />
              <circle cx="60" cy="60" r="49" />
              <circle cx="60" cy="60" r="43" />
              <circle cx="60" cy="60" r="36" />
              <circle cx="60" cy="60" r="30" />
            </g>
            <path d="M60 9a51 51 0 0 1 42 22M60 111a51 51 0 0 1-42-22" stroke="currentColor" strokeWidth="2" opacity="0.65" />
            <circle cx="60" cy="60" r="22" className="vinyl__label" />
            <path d="M40 53h40M40 67h40" className="vinyl__label-lines" opacity="0.5" />
            <circle cx="60" cy="60" r="3" className="vinyl__surface" />
          </svg>
          <FeatureLyrics data={data} soft={soft} active={active} {...sequence} />
        </div>
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

function SubtitlesView({ data, soft, active, loop, token }: ViewProps) {
  const lines = [
    { text: data.line1, soft: soft.line1 },
    { text: data.line2, soft: soft.line2 },
  ].filter((line) => line.text);
  const beat = TEMPO_MS[data.tempo];
  const step = useSequence(
    lines.map((_, index) => index === 0 ? beat : beat * Math.max(2, wordsOf(lines[index - 1].text).length)),
    active,
    loop,
    HOLD_MS,
    token,
  );
  const fit = Math.min(9, stackFit(Math.max(charCount(data.line1), charCount(data.line2)), data.font));

  return (
    <div className="feature-card subtitles">
      <div className="feature-card__body" aria-hidden="true">
        <div className="subtitles__eyebrow"><span>Scene 01</span><span className="subtitles__cc">CC</span></div>
        <div className="subtitles__frame">
          <svg className="subtitles__scene" viewBox="0 0 240 100" preserveAspectRatio="xMidYMax slice">
            <circle cx="160" cy="44" r="25" fill="currentColor" opacity="0.44" />
            <path d="M0 81 47 44l30 21 34-11 32 19 54-35 43 27v35H0Z" fill="currentColor" opacity="0.24" />
            <path d="M0 100V81l55-9 27-6 58 17 44-7 56 13v11Z" fill="currentColor" opacity="0.42" />
          </svg>
          <div className="feature-lyrics subtitles__captions" style={{ "--fit": `${fit}cqw` } as CSSVars}>
            {lines.map((line, index) => (
              <p className={`feature-lyrics__line${!active || index < step ? " is-lit" : ""}${line.soft ? " is-soft" : ""}`} key={index}>
                <span>{line.text}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

function PostcardView({ data, soft, active, loop, token }: ViewProps) {
  const sequence = useWordSequence(data, active, loop, token);

  return (
    <div className="feature-card postcard">
      <div className="feature-card__body" aria-hidden="true">
        <div className="postcard__header">
          <span>Post card</span>
          <svg className="postcard__postmark" viewBox="0 0 66 29" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M3 9c8-7 15 7 23 0s15 7 23 0M3 14.5c8-7 15 7 23 0s15 7 23 0M3 20c8-7 15 7 23 0s15 7 23 0" />
          </svg>
          <svg className="postcard__stamp" viewBox="0 0 32 36" fill="none" stroke="currentColor" strokeWidth="1">
            <rect x="1" y="1" width="30" height="34" strokeDasharray="1.8 1.2" />
            <rect x="4" y="4" width="24" height="28" />
            <path d="M8 22h16m-15-2a7 7 0 0 1 14 0m-11 5h8" />
          </svg>
        </div>
        <FeatureLyrics data={data} soft={soft} active={active} {...sequence} />
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

function DaybreakView({ data, soft, active, loop, token }: ViewProps) {
  const sequence = useWordSequence(data, active, loop, token);

  return (
    <div className="feature-card daybreak" data-revealed={!active || sequence.step > 0}>
      <div className="feature-card__body" aria-hidden="true">
        <div className="field-note"><span>First light</span><span>01 / AM</span></div>
        <FeatureLyrics data={data} soft={soft} active={active} {...sequence} />
        <svg className="daybreak__scene" viewBox="0 0 360 144" preserveAspectRatio="xMidYMax slice">
          <circle className="daybreak__sun" cx="257" cy="68" r="37" fill="currentColor" />
          <path d="M0 106c47-31 90-38 141-24s83 40 121 30c35-9 65-25 98-25v57H0Z" fill="var(--bg)" />
          <path d="M0 106c47-31 90-38 141-24s83 40 121 30c35-9 65-25 98-25v57H0Z" fill="currentColor" opacity=".12" />
          <path d="M0 128c53 6 111 5 178-14s115-28 182 0v30H0Z" fill="currentColor" opacity=".22" />
          <path d="M0 106c47-31 90-38 141-24s83 40 121 30c35-9 65-25 98-25M0 128c53 6 111 5 178-14s115-28 182 0" fill="none" stroke="currentColor" opacity=".4" />
        </svg>
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

const STAR_POINTS = [[24, 93], [73, 52], [139, 72], [202, 29], [264, 60], [301, 40]] as const;

function ConstellationView({ data, soft, active, loop, token }: ViewProps) {
  const sequence = useWordSequence(data, active, loop, token);
  const revealed = active ? Math.ceil(sequence.step * STAR_POINTS.length / Math.max(1, sequence.all.length)) : STAR_POINTS.length;

  return (
    <div className="feature-card constellation">
      <div className="feature-card__body" aria-hidden="true">
        <div className="field-note"><span>Night sky</span><span>Chart No. 11</span></div>
        <svg className="constellation__chart" viewBox="0 0 324 120" fill="none">
          <path d="M10 63Q162-34 314 63M10 103Q162 8 314 103M162 10v100" stroke="currentColor" strokeDasharray="1 5" opacity=".3" />
          {STAR_POINTS.map(([x, y], index) => (
            <g className="constellation__point" data-lit={index < revealed} key={x}>
              {index > 0 ? (
                <line x1={STAR_POINTS[index - 1][0]} y1={STAR_POINTS[index - 1][1]} x2={x} y2={y} stroke="currentColor" opacity=".52" />
              ) : null}
              <circle cx={x} cy={y} r={index === 3 ? 4 : 2.5} fill="currentColor" />
            </g>
          ))}
        </svg>
        <FeatureLyrics data={data} soft={soft} active={active} {...sequence} />
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

function WildflowerView({ data, soft, active, loop, token }: ViewProps) {
  const sequence = useWordSequence(data, active, loop, token);

  return (
    <div className="feature-card wildflower" data-revealed={!active || sequence.step > 0}>
      <div className="feature-card__body" aria-hidden="true">
        <div className="field-note"><span>Field notes</span><span>Plate XII</span></div>
        <FeatureLyrics data={data} soft={soft} active={active} {...sequence} />
        <svg className="wildflower__sprig" viewBox="0 0 116 153" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 149c26-29 43-64 53-107M48 113c7-24 1-42-15-57m24 38c15-10 29-14 44-13M35 132c-3-15-9-24-21-31" />
          <path d="M47 94C27 87 21 69 23 49c17 7 28 21 24 45Zm18-8c8-18 24-24 44-20-12 15-27 22-44 20ZM32 121c-17 1-26-9-29-23 15 3 24 10 29 23Zm19-6c12-15 26-17 40-12-10 12-23 17-40 12Z" fill="currentColor" fillOpacity=".12" />
          <path d="M70 36c-13 4-26-5-25-12 1-6 11-6 23 0-10-9-11-19-4-21 6-2 12 7 13 19 2-12 9-18 15-15 6 4 2 13-9 19 13-5 23-1 22 5-1 7-14 8-23 3 8 7 10 16 3 18-7 2-13-6-12-16-5 12-12 16-16 11-3-4 4-9 13-11Z" fill="currentColor" fillOpacity=".21" />
          <circle cx="76" cy="29" r="4" fill="currentColor" />
        </svg>
      </div>
      <CardFooter data={data} soft={soft} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

export function Card({
  data,
  soft,
  playing = false,
  loop = true,
  token = 0,
  exporting = false,
  screen = false,
  decorative = false,
  className = "",
}: CardProps) {
  const reducedMotion = usePrefersReducedMotion();
  const active = playing && !exporting && !reducedMotion;
  const softFields: SoftFields = { ...NO_SOFT, ...soft };

  const bg = BG_MAP[data.bgColor].hex;
  const text = TEXT_MAP[data.textColor].hex;
  const accent = data.bgColor === "amber" ? "var(--text)" : "#F2A93B";

  const style = {
    "--bg": bg,
    "--text": text,
    "--accent": accent,
    "--card-font": FONT_MAP[data.font].css,
    "--size-scale": data.size / 100,
  } as CSSVars;

  const label = [
    `${data.song}${data.artist ? ` by ${data.artist}` : ""}.`,
    data.line1,
    data.line2,
  ]
    .filter(Boolean)
    .join(" ");

  const shared: ViewProps = {
    data,
    soft: softFields,
    active,
    loop,
    token,
  };

  return (
    <div
      className={`card card--${data.style}${screen ? " card--screen" : ""} ${className}`.trim()}
      style={style}
      data-style={data.style}
      data-font={data.font}
      data-bg={data.bgColor}
      data-playing={active ? "true" : "false"}
      data-exporting={exporting ? "true" : "false"}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
    >
      {data.style === "stack" ? <StackView {...shared} /> : null}
      {data.style === "thread" ? <ThreadView {...shared} /> : null}
      {data.style === "code" ? <CodeView {...shared} /> : null}
      {data.style === "receipt" ? <ReceiptView {...shared} /> : null}
      {data.style === "poster" ? <PosterView {...shared} /> : null}
      {data.style === "marquee" ? <MarqueeView {...shared} /> : null}
      {data.style === "vinyl" ? <VinylView {...shared} /> : null}
      {data.style === "subtitles" ? <SubtitlesView {...shared} /> : null}
      {data.style === "postcard" ? <PostcardView {...shared} /> : null}
      {data.style === "daybreak" ? <DaybreakView {...shared} /> : null}
      {data.style === "constellation" ? <ConstellationView {...shared} /> : null}
      {data.style === "wildflower" ? <WildflowerView {...shared} /> : null}
    </div>
  );
}
