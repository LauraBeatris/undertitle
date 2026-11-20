import Link from "next/link";
import { Details } from "@/components/details";
import { FaqItem } from "@/components/faq-item";
import { HeroStage } from "@/components/hero-stage";
import { HowItWorks } from "@/components/how-it-works";
import {
  ArrowRightIcon,
  BackToTabIcon,
  CloseIcon,
  CursorIcon,
  GlobeIcon,
  LockIcon,
  QuestionIcon,
  StepsIcon,
  SubtitlesOffIcon,
  SwitchOffIcon,
  TagIcon,
  TextSizeIcon,
} from "@/components/icons";
import { SectionTile } from "@/components/site-chrome";
import { TravelLog } from "@/components/travel-log";
import { WaitlistForm } from "@/components/waitlist-form";
import { MANIFESTO } from "@/lib/routes";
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

/* Every moment the strip gets out of the way. Each one is described elsewhere on the page; this row lets you scan them. */
const STEPS_ASIDE = [
  { icon: <CursorIcon />, label: "Your cursor is over the window" },
  { icon: <BackToTabIcon />, label: "The video goes back to its tab" },
  { icon: <CloseIcon />, label: "Picture-in-picture closes" },
  { icon: <SubtitlesOffIcon />, label: "The player's subtitles are off" },
  { icon: <GlobeIcon />, label: "The site isn't supported" },
  { icon: <SwitchOffIcon />, label: "You switch it off in the menu bar" },
];

/* Kept in one place so the hero and the price card never disagree. */
const FACTS = ["Mac App Store", "macOS 26+", `$${SITE.price} once`, "No account"];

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
        <Link className="pill glass" href={MANIFESTO}>
          <span className="pill-tag">Early exploration</span>
          <span>Read why it exists</span>
          <ArrowRightIcon />
        </Link>
        <p className="voice">Subtitles that stay with the picture.</p>
        <HeroStage
          title={
            <h1 className="wordmark" aria-label="Undertitle">
              undertitle
            </h1>
          }
        />
        <ul className="facts" aria-label="At a glance">
          {FACTS.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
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
        <div className="aside-row">
          <h3 className="aside-cap" id="aside-h">
            Steps aside when
          </h3>
          <ul className="aside-chips" aria-labelledby="aside-h">
            {STEPS_ASIDE.map(({ icon, label }) => (
              <li key={label}>
                <span className="ic" aria-hidden="true">
                  {icon}
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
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
          <div style={{ display: "grid", gap: 18, justifyItems: "start" }}>
            <SectionTile>
              <TagIcon />
            </SectionTile>
            <span className="eyebrow">Price</span>
            <h2 id="price-h">
              Pay once.
              <br />
              Keep it for good.
            </h2>
            <div className="big">
              ${SITE.price}
              <small>one time</small>
            </div>
          </div>
          <ul className="glass">
            <li>
              <span>Where</span>
              <span>Mac App Store</span>
            </li>
            <li>
              <span>Payment</span>
              <span>Once, when you download</span>
            </li>
            <li>
              <span>Subscription</span>
              <span>None</span>
            </li>
            <li>
              <span>In-app purchases</span>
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

      <section className="end wrap" id="end" aria-labelledby="end-h">
        <p className="voice" style={{ fontSize: "clamp(19px, 2.2vw, 24px)", color: "var(--muted)" }}>
          the words stay, even after the tab is gone.
        </p>
        <h2 id="end-h">Keep the words with the picture.</h2>
        <WaitlistForm />
        <div className="actions">
          <Link className="btn ghost" href={MANIFESTO}>
            Read the manifesto
          </Link>
        </div>
      </section>
    </main>
  );
}
