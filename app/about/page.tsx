import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/LegalPage";
import { CARD_STYLES } from "@/lib/card-data";

export const metadata: Metadata = {
  title: "About",
  description:
    "Sunglow is a small, free tool that turns a song and a short lyric line into a moving card.",
};

export default function AboutPage() {
  return (
    <LegalPage
      kicker="About Sunglow"
      title={<>A small home for the lines <em>you keep.</em></>}
      lede="Sunglow is a free, quiet tool for the words that stay with you. Type a song and a line or two. Get a moving card you can share with one link or keep as an image."
    >
      <h2>Why it exists</h2>
      <p>
        Not every feeling needs a video, a feed, or a long post. Sometimes a
        song title and one line are enough. Sunglow gives those few words a
        little space, a little motion, and a little light.
      </p>

      <h2>What it does</h2>
      <ul>
        <li>Makes one card from a song, an optional artist, and one or two short lines.</li>
        <li>Plays the card live in {CARD_STYLES.length} different styles.</li>
        <li>Offers a quiet instrumental loop you can turn on while viewing a card.</li>
        <li>Gives every saved card a private link that opens on any phone.</li>
        <li>Makes a 1080 × 1350 post image or a 1080 × 1920 story image in your browser.</li>
      </ul>

      <h2>What it does not do</h2>
      <p>
        There are no accounts, no email lists, no comments, no likes, and no
        search. A card is never on the public wall unless its maker adds it, and
        cards open for people who have the link. Sunglow does not stream the
        featured song or use album art.
      </p>

      <div className="prose-page__note">
        Sunglow is a small independent project. It is free to use, and it is
        built to stay simple.
      </div>

      <div className="prose-page__actions">
        <Link href="/make" className="btn">
          Make a lyric card
        </Link>
        <Link href="/privacy" className="btn btn--quiet">
          Read the privacy note
        </Link>
      </div>
    </LegalPage>
  );
}
