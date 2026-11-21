import Link from "next/link";
import type { ReactNode } from "react";
import { UndertitleIcon } from "@/components/icons";
import { EXTENSION, MANIFESTO, PIP_GUIDE } from "@/lib/routes";
import { SITE } from "@/lib/site";

/* Shared by every page. Section links point at the home page, so they work from the manifesto and guides too. */

export function MenuBar() {
  return (
    <nav className="menubar" aria-label="Site">
      <Link className="home" href="/#top" aria-label="Undertitle, back to top">
        <UndertitleIcon />
        Undertitle
      </Link>
      <Link href="/#how">How it works</Link>
      <Link className="opt" href="/#details">
        Details
      </Link>
      <Link className="opt" href="/#private">
        Private
      </Link>
      <Link href="/#price">Price</Link>
      <Link className="opt" href={MANIFESTO}>
        Manifesto
      </Link>
      <span className="spacer" />
      <Link className="ext opt" href="/#end">
        Join the waitlist
      </Link>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer id="site-footer">
      <div className="wrap">
        <div className="foot">
          <div>
            <b>Undertitle</b>
            <Link href="/#how">How it works</Link>
            <Link href="/#details">Details</Link>
            <Link href="/#private">Private</Link>
            <a className="mail" href={`mailto:${SITE.email}`}>
              {SITE.email}
            </a>
          </div>
          <div>
            <b>Buy</b>
            <Link href="/#price">Price</Link>
            <Link href="/#faq">Questions</Link>
            <Link href="/#end">Waitlist</Link>
          </div>
          <div>
            <b>Read</b>
            <Link href={MANIFESTO}>Manifesto</Link>
            <Link href={PIP_GUIDE}>Subtitles in picture-in-picture</Link>
            <Link href={EXTENSION}>Browser extension</Link>
          </div>
          <div>
            <b>Status</b>
            <span>Early exploration</span>
            <span>Coming to the Mac App Store</span>
          </div>
        </div>
        <p className="fine">
          Undertitle is an independent app, not affiliated with any streaming service. © 2026 Undertitle.
        </p>
      </div>
      {/* the end credits: the name again, fading out the way the page started */}
      <div className="foot-mark" aria-hidden="true">
        undertitle
      </div>
    </footer>
  );
}

export function CtaStrip() {
  return (
    <Link className="cta-strip" href="/#end">
      Join the waitlist
      <span className="sub">Coming to the Mac App Store</span>
    </Link>
  );
}

/** A small dark film tile that opens a section, the way an app icon opens a window. */
export function SectionTile({ children }: { children: ReactNode }) {
  return (
    <span className="tile" aria-hidden="true">
      {children}
    </span>
  );
}
