import Link from "next/link";

import { SunMark } from "@/components/SunMark";
import { SiteHeader } from "@/components/SiteHeader";

interface UnavailableProps {
  title: string;
  copy?: string;
  homeLabel?: string;
}

export function Unavailable({
  title,
  copy = "Check the link, or make a new card of your own.",
  homeLabel = "Back to home",
}: UnavailableProps) {
  return (
    <div className="unavailable">
      <SiteHeader variant="page" />
      <main id="main" className="unavailable__main">
        <div className="container">
          <div className="unavailable__card">
            <SunMark className="unavailable__sun" />
            <h1 className="unavailable__title">{title}</h1>
            <p className="unavailable__copy">{copy}</p>
            <div className="unavailable__actions">
              <Link href="/" className="btn">
                {homeLabel}
              </Link>
              <Link href="/make" className="btn btn--quiet">
                Make a card
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
