import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Contact",
  description: "How to reach the person behind Sunglow.",
};

const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "mayurb1507@gmail.com";

export default function ContactPage() {
  return (
    <LegalPage
      kicker="Contact"
      title={<>Say hello, or ask for <em>help.</em></>}
      lede="Questions, ideas, or a card you want removed? Write a short note. A real person reads it."
    >
      <h2>Email</h2>
      <p>
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>

      <h2>Want a card removed?</h2>
      <p>
        First use the Report link on the card. Three reports hide a card right
        away. If you still need help, write to the address above and include
        the card link.
      </p>

      <h2>What to expect</h2>
      <p>
        Sunglow is a small independent project, so a reply can take a few days.
        Your email address is used only to answer your note. It is not added to
        a list and not shared.
      </p>

      <h2>Common questions</h2>
      <p>
        The <Link href="/#faq">FAQ</Link> covers free use, accounts, song
        choices, editing, and Instagram. The{" "}
        <Link href="/privacy">privacy note</Link> explains what Sunglow stores.
      </p>

      <div className="prose-page__actions">
        <a href={`mailto:${CONTACT_EMAIL}`} className="btn">
          Email Sunglow <span className="btn__arrow" aria-hidden="true">→</span>
        </a>
        <Link href="/make" className="btn btn--quiet">
          Make a lyric card
        </Link>
      </div>
    </LegalPage>
  );
}
