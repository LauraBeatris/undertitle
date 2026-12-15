import { Details } from "@/components/details";
import { FaqItem } from "@/components/faq-item";
import { HeroStage } from "@/components/hero-stage";
import { HowItWorks } from "@/components/how-it-works";
import { DownloadIcon, LockIcon, QuestionIcon, StepsIcon, TextSizeIcon } from "@/components/icons";
import { BrewCommand } from "@/components/brew-command";
import { Closing, SectionTile } from "@/components/site-chrome";
import { TravelLog } from "@/components/travel-log";
import { SITE } from "@/lib/site";

const FAQ = [
  {
    q: "Why do subtitles disappear in picture-in-picture?",
    a: "Many streaming sites draw subtitles as text on the web page, not inside the video. When the video pops out into picture-in-picture, the floating window takes the picture and leaves the words behind. Undertitle reads the line from the page and lays it back under the video.",
  },
  {
    q: "How is this different from picture-in-picture extensions?",
    a: "Most of them move the player into a small browser window of their own, then add features on top, like translation or AI captions. Undertitle leaves your browser's picture-in-picture as it is and only carries the line the player is already showing. It's made for reading, in a typeface drawn for low-vision readers, and nothing leaves your Mac.",
  },
  {
    q: "Which streaming services does it work with?",
    a: "One so far. Each service gets its own small subtitle reader, so the list can grow without changing the app.",
  },
  {
    q: "Why macOS 26?",
    a: "The strip uses Apple's Liquid Glass material, which arrived in macOS 26. There is no fallback look.",
  },
  {
    q: "Is Undertitle open source?",
    a: "Yes. The Mac app, the browser extension and this site are public on GitHub under the MIT license, so you can read exactly what the extension sends, or build the app yourself.",
  },
  {
    q: "How do I install Undertitle?",
    a: `With Homebrew: ${SITE.brew}. Or build it from the source on GitHub; the repository has the steps. The Mac app works with the browser extension, which is in the Chrome Web Store.`,
  },
];

/* The plain facts under the picture. The "Get it" card further down says the same things at more length. */
const FACTS = ["Free", "Open source", "macOS 26+"];

/** What search engines and answer engines read: the app and the questions above. */
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      url: SITE.url,
      name: SITE.name,
      description: SITE.description,
      inLanguage: "en",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE.url}/#app`,
      name: SITE.name,
      description: SITE.description,
      url: SITE.url,
      image: `${SITE.url}/opengraph-image`,
      applicationCategory: "MultimediaApplication",
      operatingSystem: SITE.requires,
      license: "https://opensource.org/license/mit",
      sameAs: [SITE.repo],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE.url}/#faq`,
      mainEntity: FAQ.map(({ q, a }) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ],
};

export default function Home() {
  return (
    <main id="top">
      <script
        type="application/ld+json"
        // Escape "<" so no string in the payload can close the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c") }}
      />
      <header className="hero wrap">
        <p className="voice">Subtitles that stay with the picture.</p>
        <HeroStage />
        <h1 className="wordmark" aria-label="Undertitle">
          undertitle
        </h1>
        <p className="lead">
          When a show pops out into picture-in-picture, many streaming sites leave its subtitles behind on the page.
          Undertitle lays a Liquid Glass strip over the floating window with the same line the player is showing.
        </p>
        <ul className="facts" aria-label="At a glance">
          {FACTS.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <BrewCommand />
      </header>

      <section className="block wrap" id="how" aria-labelledby="how-h">
        <div className="block-head">
          <SectionTile>
            <StepsIcon />
          </SectionTile>
          <span className="eyebrow">How it works</span>
          <h2 id="how-h">Four quiet steps, all on your Mac.</h2>
        </div>
        <HowItWorks />
      </section>

      <section className="block wrap" id="details" aria-labelledby="details-h">
        <div className="block-head">
          <SectionTile>
            <TextSizeIcon />
          </SectionTile>
          <span className="eyebrow">Details</span>
          <h2 id="details-h">Small on purpose.</h2>
          <p className="voice">One job, done in one typeface, from the menu bar.</p>
        </div>
        <Details />
      </section>

      <section className="block" id="private" aria-labelledby="private-h">
        <div className="wrap block-head">
          <SectionTile>
            <LockIcon />
          </SectionTile>
          <span className="eyebrow">Private</span>
          <h2 id="private-h">Nothing leaves your Mac.</h2>
          <p className="voice">This is everything the extension sends, as it sends it.</p>
        </div>
        <div className="wrap">
          <TravelLog />
        </div>
        <div className="wrap">
          <p className="private-copy">
            Undertitle only reads the subtitle line while a video from a supported site is in picture-in-picture.
            Everywhere else, it does nothing. The source is open, so you can <a href={SITE.repo}>read the code</a>{" "}
            and see for yourself.
          </p>
        </div>
      </section>

      <section className="block wrap" id="get" aria-labelledby="get-h">
        <div className="get">
          <div className="get-copy">
            <SectionTile>
              <DownloadIcon />
            </SectionTile>
            <span className="eyebrow">Get it</span>
            <h2 id="get-h">
              Free,
              <br />
              and open.
            </h2>
            <p className="voice">
              Install it with Homebrew, or build it from <a href={SITE.repo}>the source</a>.
            </p>
            <BrewCommand />
          </div>
          <ul className="glass">
            <li>
              <span>Price</span>
              <span>Free</span>
            </li>
            <li>
              <span>License</span>
              <span>MIT</span>
            </li>
            <li>
              <span>Install</span>
              <span>Homebrew or source</span>
            </li>
            <li>
              <span>Requires</span>
              <span>macOS 26 or later</span>
            </li>
          </ul>
        </div>
      </section>

      <section className="block wrap" id="faq" aria-labelledby="faq-h">
        <div className="block-head">
          <SectionTile>
            <QuestionIcon />
          </SectionTile>
          <span className="eyebrow">Questions</span>
          <h2 id="faq-h">Asked, answered.</h2>
        </div>
        <div className="faq">
          {FAQ.map(({ q, a }, i) => (
            <FaqItem key={q} question={q} answer={a} defaultOpen={i === 0} />
          ))}
        </div>
        <p className="faq-more">
          Something else? Write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.
        </p>
      </section>

      <Closing />
    </main>
  );
}
