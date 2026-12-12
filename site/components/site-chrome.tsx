import Link from "next/link";
import type { ReactNode } from "react";
import { GitHubIcon, UndertitleIcon } from "@/components/icons";
import { PIP_GUIDE, PRIVACY } from "@/lib/routes";
import { EXTENSION_LINK, SITE } from "@/lib/site";

/* Shared by every page. Section links point at the home page, so they work from the guides too. */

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
      <span className="spacer" />
      <a className="ext" href={SITE.repo} aria-label="Undertitle on GitHub">
        <GitHubIcon />
        <span className="opt">GitHub</span>
      </a>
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
          </div>
          <div>
            <b>Read</b>
            <Link href={PIP_GUIDE}>Subtitles in picture-in-picture</Link>
            <Link href={EXTENSION_LINK}>Browser extension</Link>
            <Link href={PRIVACY}>Privacy policy</Link>
            <a href={SITE.repo}>Source on GitHub</a>
          </div>
          <div>
            <b>Status</b>
            <span>Early exploration</span>
            <span>Coming to the Mac App Store</span>
            <span>Open source, MIT license</span>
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

/** The page's one call to action. Until there is a Mac App Store link to put here, it goes to the source. */
export function CtaStrip() {
  return (
    <a className="cta-strip" href={SITE.repo}>
      Source on GitHub
      <span className="sub">Coming to the Mac App Store</span>
    </a>
  );
}

/** How every page ends: the line once more, and the two things that can be had today. */
export function Closing() {
  return (
    <section className="end wrap" id="end" aria-labelledby="end-h">
      <h2 id="end-h">Keep the words with the picture.</h2>
      <div className="actions">
        <a className="btn dark" href={SITE.repo}>
          <GitHubIcon />
          Source on GitHub
        </a>
        <a className="btn ghost" href={EXTENSION_LINK}>
          Get the extension
        </a>
      </div>
      <p className="note">The Mac app is coming to the Mac App Store. Until then, you can build it from the source.</p>
    </section>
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
