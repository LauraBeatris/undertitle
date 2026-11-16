import type { Metadata } from "next";
import { WaitlistForm } from "@/components/waitlist-form";
import { SITE } from "@/lib/site";

const DESCRIPTION =
  "Why subtitles often disappear when a video pops out into picture-in-picture in Chrome, Arc, Brave, Edge or Dia on a Mac, and what you can do about it.";

export const metadata: Metadata = {
  title: "How to keep subtitles in picture-in-picture on a Mac",
  description: DESCRIPTION,
  alternates: { canonical: "/guides/subtitles-in-picture-in-picture" },
  openGraph: {
    type: "article",
    url: "/guides/subtitles-in-picture-in-picture",
    siteName: SITE.name,
    title: "How to keep subtitles in picture-in-picture on a Mac",
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: "How to keep subtitles in picture-in-picture on a Mac", description: DESCRIPTION },
};

export default function PipSubtitlesGuide() {
  return (
    <main id="top" className="prose-page guide">
      <header className="wrap prose-head">
        <span className="eyebrow">Guide</span>
        <h1>How to keep subtitles in picture-in-picture on a Mac</h1>
        <p className="voice">
          You turn subtitles on, pop the video out, and the floating window plays without them. Here is why, and what
          helps.
        </p>
      </header>

      <article className="wrap prose">
        <section aria-labelledby="why">
          <h2 id="why">Why the subtitles disappear</h2>
          <p>
            A browser&apos;s picture-in-picture window shows one thing: the video itself. Anything drawn on the page
            around or on top of the video stays behind in the tab.
          </p>
          <p>
            Some sites put their captions inside the video as a text track, and those can travel with it. Many streaming
            players don&apos;t. They draw each subtitle line as part of the page, positioned over the picture, so they
            can style it and move it around. That looks identical while you watch in the tab, but the moment the video
            floats, the line is left on a page you are no longer looking at.
          </p>
          <p>
            Nothing is broken, and turning subtitles off and on again won&apos;t bring them back. The window simply has
            no subtitles to show.
          </p>
        </section>

        <section aria-labelledby="try">
          <h2 id="try">What to try first</h2>
          <ol className="tries">
            <li>
              <p>
                <b>Look for the player&apos;s own mini player.</b> Some players have a small in-page player, separate
                from the browser&apos;s picture-in-picture button. It is still part of the page, so its subtitles stay.
                It won&apos;t float over other apps, though.
              </p>
            </li>
            <li>
              <p>
                <b>See if the site floats more than the video.</b> Chromium browsers support a newer kind of
                picture-in-picture where a site can float a whole piece of its page, subtitles included. Only a few
                players use it, but if yours offers a pop-out with its own controls, try that first.
              </p>
            </li>
            <li>
              <p>
                <b>Give the tab its own small window.</b> Drag the tab out, shrink the window, and keep it beside your
                work. You keep the subtitles, but it won&apos;t stay on top when you click into another app.
              </p>
            </li>
          </ol>
        </section>

        <section aria-labelledby="undertitle">
          <h2 id="undertitle">What Undertitle does</h2>
          <p>
            Undertitle is a small Mac app with a browser extension. When a video from a supported site goes into
            picture-in-picture, the extension reads the subtitle line the player is showing and hands it to the app over
            a local connection. The app lays it on a Liquid Glass strip at the bottom of the floating window, and
            follows the window as you move it.
          </p>
          <p>
            It mirrors the player, so the line is in whatever language you picked, and nothing shows if the
            player&apos;s subtitles are off. It works in Chrome, Dia, Arc, Brave and Edge on macOS 26, and nothing
            leaves your Mac.
          </p>
          <p>
            Undertitle isn&apos;t out yet. It is coming to the Mac App Store; leave your email below and you&apos;ll
            hear once, on the day it ships.
          </p>
        </section>

        <section aria-labelledby="safari">
          <h2 id="safari">What about Safari?</h2>
          <p>
            Safari draws its picture-in-picture window differently from Chromium browsers, so Undertitle doesn&apos;t
            cover it yet. It may come later.
          </p>
        </section>
      </article>

      <section className="end wrap" id="end" aria-labelledby="end-h">
        <h2 id="end-h">Keep the words with the picture.</h2>
        <WaitlistForm />
      </section>
    </main>
  );
}
