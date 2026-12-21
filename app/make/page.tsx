import type { Metadata } from "next";
import { Suspense } from "react";

import { Maker } from "@/components/Maker";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Make a lyric card",
  description:
    "Type a song and a short lyric line. Pick a style, font, color, and tempo. Share the card with one link or save it as an image.",
};

function MakerFallback() {
  return (
    <div className="maker-page">
      <SiteHeader variant="maker" />
      <main id="main" className="container maker-shell">
        <p className="maker-loading" role="status">
          Opening the maker…
        </p>
      </main>
    </div>
  );
}

export default function MakePage() {
  return (
    <Suspense fallback={<MakerFallback />}>
      <Maker />
    </Suspense>
  );
}
