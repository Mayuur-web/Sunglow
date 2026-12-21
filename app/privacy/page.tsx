import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "What Sunglow stores, what stays on your device, and who can see a lyric card.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      kicker="Privacy"
      title={<>Short, plain, and <em>careful.</em></>}
      lede="Sunglow is built to know as little about you as possible. No account is needed, and there is nothing to sign up for."
    >
      <h2>The short version</h2>
      <ul>
        <li>Sunglow does not ask for your name, email address, or phone number.</li>
        <li>Sunglow does not use advertising, tracking pixels, or analytics.</li>
        <li>Your edit key stays in this browser. Other people never see it.</li>
        <li>A card can be opened by anyone who has its link.</li>
      </ul>

      <h2>What a card stores</h2>
      <p>
        When you save a card, Sunglow stores the card text (song, artist, and
        your one or two lines), the chosen style and colors, a random card ID,
        a random edit key, a report count, a hidden flag, and the date it was
        made. That is the whole card record. There is no public list and no
        search.
      </p>

      <h2>What stays on your device</h2>
      <p>
        After you save a card, your browser keeps its edit key in local storage.
        This is how Sunglow knows to show the Edit button only to you, on this
        device. Clearing your browser data removes the key, and editing is no
        longer possible from that browser. The key is not added to the share
        link.
      </p>

      <h2>Who can see a card</h2>
      <p>
        Anyone with the card link can open it. The link is not listed anywhere
        on Sunglow, and share pages ask search engines not to index them. When
        a link is pasted into a chat or social app, that app may fetch the
        card&apos;s title, description, and preview image to build a link card.
      </p>

      <h2>Reports</h2>
      <p>
        The Report link on a share page is anonymous. A report adds one to the
        card&apos;s report count. When the count reaches three, the card is
        hidden and its link shows only &ldquo;This card is not available.&rdquo;
      </p>

      <h2>Hosting and logs</h2>
      <p>
        Sunglow runs on a third-party hosting provider and database provider.
        Like most web services, they may keep basic technical logs such as IP
        address, browser type, and request time for security and operation.
        Sunglow does not combine those logs with card records.
      </p>

      <h2>Your choices</h2>
      <p>
        You can report a card to hide it, clear your browser storage to remove
        your edit keys, or ask for a card to be removed. For a removal request,{" "}
        <Link href="/contact">contact Sunglow</Link> and include the card link.
      </p>

      <div className="prose-page__note">
        Last updated: December 2026. If this note changes, the new version will
        appear on this page.
      </div>
    </LegalPage>
  );
}
