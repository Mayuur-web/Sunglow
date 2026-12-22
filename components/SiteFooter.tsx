import Link from "next/link";

import { SunMark } from "@/components/SunMark";
import { Wordmark } from "@/components/Wordmark";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Wordmark />
            <p>Small cards for the lines you keep.</p>
          </div>
          <nav className="site-footer__links" aria-label="Footer">
            <Link href="/wall">Wall</Link>
            <Link href="/about">About</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/contact">Contact</Link>
          </nav>
          <SunMark className="site-footer__sun" />
        </div>
        <div className="site-footer__bottom">
          <span>© {new Date().getFullYear()} Sunglow</span>
          <span>Made for small feelings and long drives.</span>
        </div>
      </div>
    </footer>
  );
}
