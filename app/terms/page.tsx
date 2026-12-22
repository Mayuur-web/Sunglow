import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "The simple rules for making and sharing lyric cards on Sunglow.",
};

export default function TermsPage() {
  return (
    <LegalPage
      kicker="Terms of use"
      title={<>A few simple <em>ground rules.</em></>}
      lede="Sunglow is free to use. By making or sharing a card, you agree to these short terms."
    >
      <h2>Your cards</h2>
      <p>
        The words you type are yours. You give Sunglow permission to store
        them and show them to anyone who opens your card link. You can edit a
        card from the browser where you made it, or report it to hide it.
      </p>

      <h2>Use words you have the right to share</h2>
      <ul>
        <li>Song titles and short lyric lines are fine for a personal card.</li>
        <li>Do not paste full lyrics or long passages you do not own.</li>
        <li>Sunglow does not accept song files, audio, or cover art.</li>
      </ul>

      <h2>Keep it kind</h2>
      <p>
        Do not use Sunglow to harass or threaten someone, to share private
        information about another person, or to post illegal, hateful, or
        sexually explicit content. Cards that break these rules may be removed.
      </p>

      <h2>The public wall</h2>
      <p>
        The public wall is opt-in only. Your card is never listed there unless
        you add it. Once you add a card, anyone can see it on the public wall
        and open its link. You can remove it from the wall in the save window,
        or later through Edit on the same browser and device where you made it.
        A card that is hidden leaves the wall. Sunglow stores a wall flag in the
        card record to remember this choice.
      </p>

      <h2>Reports and hiding</h2>
      <p>
        Every share page has an anonymous Report link. A card hides itself
        after three reports. A hidden card also leaves the public wall. Sunglow
        may also hide a card or remove content when needed to keep the service
        safe.
      </p>

      <h2>No account, no recovery</h2>
      <p>
        Editing works only on the browser and device that hold the card&apos;s
        edit key. If you clear that browser or switch devices, you can still
        open and share the card, but you cannot edit it.
      </p>

      <h2>The service</h2>
      <p>
        Sunglow is provided as-is, with no guarantee that it will always be
        available or free of errors. The service may change or stop. To the
        fullest extent allowed by law, Sunglow is not liable for losses that
        come from using it.
      </p>

      <h2>Questions</h2>
      <p>
        Read the <Link href="/privacy">privacy note</Link>, or{" "}
        <Link href="/contact">contact Sunglow</Link> with any question about
        these terms.
      </p>

      <div className="prose-page__note">
        Last updated: December 2026. If these terms change, the new version
        will appear on this page.
      </div>
    </LegalPage>
  );
}
