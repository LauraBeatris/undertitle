import type { Metadata } from "next";
import { WaitlistForm } from "@/components/waitlist-form";
import { EXTENSION } from "@/lib/routes";
import { SITE } from "@/lib/site";

/**
 * The Mac app's setup window sends people here for the extension. While it isn't listed anywhere, this page says
 * so. Once EXTENSION_STORE_URL in lib/site.ts is set, next.config.ts redirects this path to the store and the page
 * is never shown.
 */

const TITLE = "The Undertitle browser extension";
/** Under 160 characters, so search results and share cards don't cut it off. */
const DESCRIPTION =
  "The small extension for Chrome, Dia, Arc, Brave and Edge that hands the player's subtitles to the Undertitle Mac app. It isn't in a store yet.";

export const metadata: Metadata = {
  title: "Browser extension",
  description: DESCRIPTION,
  alternates: { canonical: EXTENSION },
  openGraph: {
    type: "article",
    url: EXTENSION,
    siteName: SITE.name,
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function Extension() {
  return (
    <main id="top" className="prose-page extension">
      <header className="wrap prose-head">
        <span className="eyebrow">Browser extension</span>
        <h1>The other half of Undertitle.</h1>
        <p className="voice">
          The Mac app draws the strip. A small browser extension tells it what to say.
        </p>
      </header>

      <article className="wrap prose">
        <section aria-labelledby="what">
          <h2 id="what">What the extension does</h2>
          <p>
            The extension works in Chrome, Dia, Arc, Brave and Edge. While a video from a supported site plays, it reads
            the subtitle line the player is showing and hands it to the Undertitle app over a local connection on your
            Mac. The app sets that line on the glass strip under the picture-in-picture window.
          </p>
          <p>
            It only passes along the line already on screen, in the language you picked, and nothing leaves your Mac.
            Without it, the app has no words to show.
          </p>
        </section>

        <section aria-labelledby="when">
          <h2 id="when">It isn&apos;t in the store yet</h2>
          <p>
            The extension isn&apos;t listed in an extension store yet. It arrives on launch day, together with the app on
            the Mac App Store, and from then on this page takes you straight to it.
          </p>
          <p>Leave your email below and you&apos;ll hear once, on the day it ships.</p>
        </section>
      </article>

      <section className="end wrap" id="end" aria-labelledby="end-h">
        <h2 id="end-h">Keep the words with the picture.</h2>
        <WaitlistForm />
      </section>
    </main>
  );
}
