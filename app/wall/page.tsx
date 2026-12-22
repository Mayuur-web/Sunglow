import type { Metadata } from "next";
import Link from "next/link";

import { Card } from "@/components/Card";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { STYLE_MAP, utcWeekNumber } from "@/lib/card-data";
import { getWallCards } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Public wall",
  description:
    "A small, opt-in wall of lyric cards that their makers chose to share with everyone.",
};

export default async function WallPage() {
  let cards: Awaited<ReturnType<typeof getWallCards>> = [];
  try {
    cards = await getWallCards();
  } catch (error) {
    console.error("Load wall failed", error);
  }

  const count = cards.length;
  const weekIndex = count > 0 ? ((utcWeekNumber() % count) + count) % count : -1;
  const featured = weekIndex >= 0 ? cards[weekIndex] : null;
  const rest = featured ? cards.filter((card) => card.id !== featured.id) : [];

  return (
    <>
      <SiteHeader variant="page" />
      <main id="main" className="wall-page">
        <div className="container">
          <div className="wall-head">
            <p className="eyebrow">
              <span className="eyebrow__dot" aria-hidden="true" />
              Public wall
            </p>
            <h1 className="wall-title">
              Cards shared with <em>everyone.</em>
            </h1>
            <p className="wall-lede">
              Only cards their makers add show up here. Open any card to see it
              full screen.
            </p>
          </div>

          {!featured ? (
            <div className="wall-empty">
              <span className="wall-empty__dot" aria-hidden="true" />
              <h2>No cards on the wall yet.</h2>
              <p>
                Make a card, then choose &ldquo;Add to the public wall&rdquo; in
                the save window to put it here.
              </p>
              <Link href="/make" className="btn">
                Make a lyric card
              </Link>
            </div>
          ) : (
            <>
              <section className="wall-feature" aria-labelledby="wall-week-title">
                <div className="wall-feature__copy">
                  <p className="eyebrow">Card of the week</p>
                  <h2 id="wall-week-title" className="section-title">
                    This week&apos;s <em>pick.</em>
                  </h2>
                  <p className="wall-feature__meta">
                    {featured.data.song}
                    {featured.data.artist ? ` — ${featured.data.artist}` : ""} ·{" "}
                    {STYLE_MAP[featured.data.style].name}
                  </p>
                  <Link href={`/c/${featured.id}`} className="btn">
                    Open the card{" "}
                    <span className="btn__arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
                <div className="wall-feature__frame card-frame">
                  <Card data={featured.data} playing loop />
                </div>
              </section>

              {rest.length > 0 ? (
                <section className="wall-more" aria-labelledby="wall-more-title">
                  <div className="section-head">
                    <div>
                      <p className="eyebrow">More from the wall</p>
                      <h2 id="wall-more-title" className="section-title">
                        Fresh <em>cards.</em>
                      </h2>
                    </div>
                    <p className="section-lede">
                      The newest cards on the wall. Tap one to open its own page.
                    </p>
                  </div>
                  <div className="wall-grid">
                    {rest.map((card) => (
                      <Link
                        key={card.id}
                        href={`/c/${card.id}`}
                        className="wall-item"
                        aria-label={`Open the card for ${card.data.song}${card.data.artist ? ` by ${card.data.artist}` : ""}`}
                      >
                        <div className="wall-item__frame card-frame">
                          <Card data={card.data} playing={false} decorative />
                        </div>
                        <span className="wall-item__caption" aria-hidden="true">
                          <span className="wall-item__song">{card.data.song}</span>
                          {card.data.artist ? (
                            <span className="wall-item__artist">{card.data.artist}</span>
                          ) : null}
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}
            </>
          )}

          <p className="wall-foot">
            Want your card here?{" "}
            <Link href="/make" className="text-link">
              Make a lyric card
            </Link>{" "}
            and add it from the save window.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
