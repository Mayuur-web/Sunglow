import type { ReactNode } from "react";

import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

interface LegalPageProps {
  kicker: string;
  title: ReactNode;
  lede: string;
  children: ReactNode;
}

export function LegalPage({ kicker, title, lede, children }: LegalPageProps) {
  return (
    <>
      <SiteHeader variant="page" />
      <main id="main" className="prose-page">
        <div className="container">
          <article className="prose-page__inner">
            <p className="eyebrow prose-page__kicker">{kicker}</p>
            <h1 className="prose-page__title">{title}</h1>
            <p className="prose-page__lede">{lede}</p>
            <div className="prose-page__body">{children}</div>
          </article>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
