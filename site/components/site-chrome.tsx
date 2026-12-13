import Link from "next/link";
import type { ReactNode } from "react";
import { BrewCommand } from "@/components/brew-command";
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
      <Link href="/#get">Get it</Link>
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
            <b>Get it</b>
            <Link href="/#get">Install</Link>
            <Link href="/#faq">Questions</Link>
          </div>
          <div>
            <b>Read</b>
            <Link href={PIP_GUIDE}>Subtitles in picture-in-picture</Link>
            <Link href={EXTENSION_LINK}>Browser extension</Link>
            <Link href={PRIVACY}>Privacy policy</Link>
          </div>
          <div>
            <b>Source</b>
            <a href={SITE.repo}>Code on GitHub</a>
            <a href={`${SITE.repo}/blob/main/LICENSE`}>MIT license</a>
            <a href={`${SITE.repo}/blob/main/CONTRIBUTING.md`}>Contributing</a>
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

/** The page's one call to action: the install, in the "Get it" section of the home page. */
export function CtaStrip() {
  return (
    <Link className="cta-strip" href="/#get">
      Install with Homebrew
      <span className="sub">Free and open source</span>
    </Link>
  );
}

/** How every page ends: the line once more, the install, and the other two ways in. */
export function Closing() {
  return (
    <section className="end wrap" id="end" aria-labelledby="end-h">
      <h2 id="end-h">Keep the words with the picture.</h2>
      <BrewCommand />
      <div className="actions">
        <a className="btn ghost" href={SITE.repo}>
          <GitHubIcon />
          Source on GitHub
        </a>
        <a className="btn ghost" href={EXTENSION_LINK}>
          Get the extension
        </a>
      </div>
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
