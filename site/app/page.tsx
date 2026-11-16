import { Details } from "@/components/details";
import { FaqItem } from "@/components/faq-item";
import { HeroStage } from "@/components/hero-stage";
import { HowItWorks } from "@/components/how-it-works";
import { GitHubIcon, UndertitleIcon } from "@/components/icons";
import { PageEffects } from "@/components/page-effects";
import { TravelLog } from "@/components/travel-log";
import { SITE } from "@/lib/site";

const REPO = SITE.repo;

const FAQ = [
  {
    q: "Why do subtitles disappear in picture-in-picture?",
    a: "Many streaming sites draw subtitles as text on the web page, not inside the video. When the video pops out into picture-in-picture, the floating window takes the picture and leaves the words behind. Undertitle reads the line from the page and lays it back under the video.",
  },
  {
    q: "Which streaming services does it work with?",
    a: "Supported services will be listed here at launch. Each one gets its own small subtitle reader, so the list can grow without changing the app.",
  },
  {
    q: "Which browsers?",
    a: "Chrome, Dia, Arc, Brave and Edge, through one extension. Safari draws its picture-in-picture window differently and may come later.",
  },
  {
    q: "Will the strip cover the video's controls?",
    a: "No. It fades out while your cursor is over the window, and clicks always pass straight through to the browser.",
  },
  {
    q: "What language are the subtitles in?",
    a: "Whatever the player is showing. Undertitle mirrors the line on the page; it never translates or adds its own.",
  },
  {
    q: "Why macOS 26?",
    a: "The strip uses Apple's Liquid Glass material, which arrived in macOS 26. There is no fallback look.",
  },
  {
    q: "Is Undertitle made by a streaming service?",
    a: "No. It's an independent app and isn't affiliated with or endorsed by any streaming service.",
  },
];

/** What search engines and answer engines read: the app, its price, and the questions above. */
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
      offers: {
        "@type": "Offer",
        price: SITE.price,
        priceCurrency: SITE.currency,
        availability: "https://schema.org/PreOrder",
      },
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
    <>
      <script
        type="application/ld+json"
        // Escape "<" so no string in the payload can close the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c") }}
      />
      <PageEffects />

      <nav className="menubar" aria-label="Sections">
        <a className="home" href="#top" aria-label="Undertitle, back to top">
          <UndertitleIcon />
          Undertitle
        </a>
        <a href="#how">How it works</a>
        <a className="opt" href="#details">
          Details
        </a>
        <a className="opt" href="#private">
          Private
        </a>
        <a href="#price">Price</a>
        <span className="spacer" />
        <a className="ext opt" href={REPO} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
      </nav>

      <main id="top">
        <header className="hero wrap">
          <p className="voice">Subtitles that stay with the picture.</p>
          <HeroStage
            title={
              <h1 className="wordmark" aria-label="Undertitle">
                undertitle
              </h1>
            }
          />
        </header>

        <section className="block wrap" id="how" aria-labelledby="how-h">
          <div className="block-head">
            <span className="eyebrow">How it works</span>
            <h2 id="how-h">Four quiet steps, all on your Mac.</h2>
          </div>
          <HowItWorks />
        </section>

        <section className="block wrap" id="details" aria-labelledby="details-h">
          <div className="block-head">
            <span className="eyebrow">Details</span>
            <h2 id="details-h">Small on purpose.</h2>
            <p className="voice">One job, done in one typeface, from the menu bar.</p>
          </div>
          <Details />
        </section>

        <section className="block" id="private" aria-labelledby="private-h">
          <div className="wrap block-head">
            <span className="eyebrow">Private</span>
            <h2 id="private-h">Nothing leaves your Mac.</h2>
            <p className="voice">This is everything the extension sends, as it sends it.</p>
          </div>
          <div className="wrap">
            <TravelLog />
          </div>
          <div className="wrap private-copy">
            <p>
              Subtitle lines travel from the extension to the app over a local connection. There is no account to make
              and no server in between.
            </p>
            <p>
              Undertitle only reads the subtitle line while a video from a supported site is in picture-in-picture.
              Everywhere else, it does nothing.
            </p>
          </div>
        </section>

        <section className="block wrap" id="price" aria-labelledby="price-h">
          <div className="price">
            <div style={{ display: "grid", gap: 18 }}>
              <span className="eyebrow">Price</span>
              <h2 id="price-h">
                Free for seven days.
                <br />
                Then once, for good.
              </h2>
              <div className="big">
                $4.99<small>one time</small>
              </div>
            </div>
            <ul className="glass">
              <li>
                <span>Where</span>
                <span>Mac App Store</span>
              </li>
              <li>
                <span>Trial</span>
                <span>7 days from first launch</span>
              </li>
              <li>
                <span>After that</span>
                <span>One in-app unlock</span>
              </li>
              <li>
                <span>Subscription</span>
                <span>None</span>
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
            <span className="eyebrow">Questions</span>
            <h2 id="faq-h">Asked, answered.</h2>
          </div>
          <div className="faq">
            {FAQ.map(({ q, a }, i) => (
              <FaqItem key={q} question={q} answer={a} defaultOpen={i === 0} />
            ))}
          </div>
        </section>

        <section className="end wrap" id="end" aria-labelledby="end-h">
          <p className="voice" style={{ fontSize: "clamp(19px, 2.2vw, 24px)", color: "var(--muted)" }}>
            the words stay, even after the tab is gone.
          </p>
          <h2 id="end-h">Keep the words with the picture.</h2>
          <div className="actions">
            <a className="btn dark" href="#price">
              Coming to the Mac App Store
            </a>
            <a className="btn ghost" href={REPO} target="_blank" rel="noopener noreferrer">
              <GitHubIcon />
              Follow on GitHub
            </a>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div className="foot">
            <div>
              <b>Undertitle</b>
              <a href="#how">How it works</a>
              <a href="#details">Details</a>
              <a href="#private">Private</a>
            </div>
            <div>
              <b>Buy</b>
              <a href="#price">Price</a>
              <a href="#faq">Questions</a>
            </div>
            <div>
              <b>Project</b>
              <a href={REPO} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </div>
            <div>
              <b>Status</b>
              <span>Early exploration</span>
            </div>
          </div>
          <p className="fine">
            Undertitle is an independent app, not affiliated with any streaming service. © 2026 Undertitle.
          </p>
        </div>
      </footer>

      <a className="cta-strip" href="#price">
        Coming to the Mac App Store
        <span className="sub">Free for 7 days, then $4.99 once</span>
      </a>
    </>
  );
}
