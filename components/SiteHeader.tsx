import Link from "next/link";

import { Wordmark } from "@/components/Wordmark";

interface SiteHeaderProps {
  variant?: "home" | "maker" | "page";
}

export function SiteHeader({ variant = "page" }: SiteHeaderProps) {
  return (
    <header className={`site-header site-header--${variant}`}>
      <div className="container site-header__inner">
        <Wordmark />

        {variant === "home" ? (
          <nav className="site-nav" aria-label="Main">
            <a href="#styles" className="site-nav__link">
              Styles
            </a>
            <a href="#how" className="site-nav__link">
              How it works
            </a>
            <a href="#faq" className="site-nav__link">
              FAQ
            </a>
            <Link href="/wall" className="site-nav__link">
              Wall
            </Link>
            <Link href="/make" className="btn btn--small">
              Make a lyric card
            </Link>
          </nav>
        ) : null}

        {variant === "maker" ? (
          <nav className="site-nav" aria-label="Main">
            <Link href="/" className="site-nav__link">
              Home
            </Link>
            <a href="/#styles" className="site-nav__link site-nav__link--wide">
              Styles
            </a>
            <Link href="/wall" className="site-nav__link">
              Wall
            </Link>
          </nav>
        ) : null}

        {variant === "page" ? (
          <nav className="site-nav" aria-label="Main">
            <Link href="/wall" className="site-nav__link">
              Wall
            </Link>
            <Link href="/make" className="btn btn--small">
              Make a lyric card
            </Link>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
