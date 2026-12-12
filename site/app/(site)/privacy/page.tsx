import type { Metadata } from "next";
import Link from "next/link";
import { PRIVACY } from "@/lib/routes";
import { EXTENSION_LINK, SITE } from "@/lib/site";

/**
 * The privacy policy. The browser extension's store listing links here, and its privacy answers in the store's
 * dashboard must say the same thing as this page, so change both together.
 */

const TITLE = "Undertitle privacy policy";
/** Under 160 characters, so search results and share cards don't cut it off. */
const DESCRIPTION =
  "What the Undertitle Mac app, its browser extension and this site do with your data: subtitle lines stay on your Mac, and the site no longer asks for email.";
const UPDATED = "12 December 2026";

export const metadata: Metadata = {
  title: "Privacy",
  description: DESCRIPTION,
  alternates: { canonical: PRIVACY },
  openGraph: {
    type: "article",
    url: PRIVACY,
    siteName: SITE.name,
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function Privacy() {
  return (
    <main id="top" className="prose-page privacy">
      <header className="wrap prose-head">
        <span className="eyebrow">Privacy</span>
        <h1>Nothing leaves your Mac.</h1>
        <p className="voice">
          What Undertitle reads, where it goes and what is kept, for the Mac app, the browser extension and this site.
          Last updated {UPDATED}.
        </p>
      </header>

      <article className="wrap prose">
        <section aria-labelledby="extension">
          <h2 id="extension">The browser extension</h2>
          <p>
            The <Link href={EXTENSION_LINK}>extension</Link> runs only on the pages of supported video sites. While a video
            from one of them is in picture-in-picture, it reads the subtitle line the player is showing and hands it to
            the Undertitle app over a local connection to your own Mac (<code>127.0.0.1</code>). Along with each line it
            sends the video&apos;s current time, and it says when picture-in-picture starts and ends and how big that
            window is.
          </p>
          <p>That is all it sends. It never sends web addresses, page titles, what you watch, or anything about you.</p>
          <p>
            Outside picture-in-picture it reads nothing. It sends nothing to us or to anyone else, keeps no history,
            stores nothing on your computer, and has no analytics or tracking. If the app isn&apos;t running, the lines
            go nowhere.
          </p>
        </section>

        <section aria-labelledby="app">
          <h2 id="app">The Mac app</h2>
          <p>
            The app listens for the extension on your Mac only, and accepts connections only from browser extensions. It
            holds the current subtitle line in memory just long enough to show it on the strip. It doesn&apos;t save
            lines, and it doesn&apos;t talk to the internet.
          </p>
          <p>
            It keeps your settings, such as the strip&apos;s size and whether it opens at login, on your Mac. It has no
            account, no analytics and no tracking.
          </p>
        </section>

        <section aria-labelledby="site">
          <h2 id="site">This site and the waitlist</h2>
          <p>
            The site is hosted on Vercel, which keeps standard server logs, such as IP addresses, to run and protect the
            service. The site sets no tracking cookies and runs no analytics, and it no longer asks for anything.
          </p>
          <p>
            The site used to have a waitlist. It is closed, and no new addresses are collected. If you joined it, we
            still keep your email address and the language your browser asked for, stored with Resend, the
            service that sends our email. We use them only to send you news of Undertitle, such as the note on the day
            it ships.
          </p>
          <p>
            To stop the emails, use the unsubscribe link in any of them. To have your address deleted, write to{" "}
            <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          </p>
        </section>

        <section aria-labelledby="never">
          <h2 id="never">What we never do</h2>
          <p>
            We don&apos;t sell or share your data, don&apos;t use it for advertising, and don&apos;t use it for anything
            except the features described here.
          </p>
        </section>

        <section aria-labelledby="source">
          <h2 id="source">Open source</h2>
          <p>
            The Mac app, the extension and this site are open source. Everything described here can be checked in{" "}
            <a href={SITE.repo}>the code on GitHub</a>.
          </p>
        </section>

        <section aria-labelledby="contact">
          <h2 id="contact">Questions</h2>
          <p>
            Write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. If this policy changes, this page will say so,
            with a new date at the top.
          </p>
        </section>
      </article>
    </main>
  );
}
