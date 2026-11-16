import type { Metadata } from "next";
import Link from "next/link";
import { Film, Strip } from "@/components/film";
import { UndertitleIcon } from "@/components/icons";
import { WaitlistForm } from "@/components/waitlist-form";
import { SITE } from "@/lib/site";

const TITLE = "Join the waitlist";
const SHARE_TITLE = `Join the ${SITE.name} waitlist`;
/** Under 160 characters, so search results and share cards don't cut it off. */
const DESCRIPTION =
  "Leave your email and get one note on the day Undertitle, the subtitle strip for picture-in-picture on your Mac, reaches the Mac App Store.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/waitlist" },
  openGraph: {
    type: "website",
    url: "/waitlist",
    siteName: SITE.name,
    title: SHARE_TITLE,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: SHARE_TITLE, description: DESCRIPTION },
};

/** The page a shared link lands on: one picture, one line of what this is, and the form. */
export default function Waitlist() {
  return (
    <>
      <nav className="menubar" aria-label="Site">
        <Link className="home" href="/" aria-label="Undertitle, home">
          <UndertitleIcon />
          Undertitle
        </Link>
        <span className="spacer" />
        <Link href="/#how">How it works</Link>
        <a className="ext opt" href={SITE.repo} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
      </nav>

      <main className="wl wrap">
        <div className="demo">
          <Film>
            <Strip />
          </Film>
        </div>
        <p className="voice">{SITE.tagline}</p>
        <h1>Join the waitlist.</h1>
        <p className="lede">
          Undertitle is a quiet Mac app that puts subtitles back under your browser&apos;s picture-in-picture window, on
          a strip of Liquid Glass. It&apos;s on its way to the Mac App Store.
        </p>
        <WaitlistForm />
        <Link className="btn ghost" href="/">
          See how it works
        </Link>
      </main>

      <footer>
        <div className="wrap">
          <p className="fine" style={{ marginTop: 0 }}>
            Undertitle is an independent app, not affiliated with any streaming service. © 2026 Undertitle.
          </p>
        </div>
      </footer>
    </>
  );
}
