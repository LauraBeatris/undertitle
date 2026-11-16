import { Details } from "@/components/details";
import { FaqItem } from "@/components/faq-item";
import { HeroStage } from "@/components/hero-stage";
import { HowItWorks } from "@/components/how-it-works";
import { GitHubIcon, UndertitleIcon } from "@/components/icons";
import { PageEffects } from "@/components/page-effects";

const REPO = "https://github.com/LauraBeatris/undertitle";

const PRIVACY_A: [string, boolean][] = [
  ["Runs on your Mac", true],
  ["Sends subtitles to a server", false],
  ["Needs an account", false],
  ["Local connection only", true],
  ["Reads other websites", false],
  ["Ads", false],
];
const PRIVACY_B: [string, boolean][] = [
  ["Tracking", false],
  ["Keeps a log of what you watched", false],
  ["Analytics on what you watch", false],
  ["Fades for your cursor", true],
  ["Sells your data", false],
  ["Mirrors Netflix exactly", true],
];

function PrivacyTrack({ items, reverse = false }: { items: [string, boolean][]; reverse?: boolean }) {
  // Rendered twice so the loop is seamless; the copy is hidden from assistive tech.
  const pills = (copy: boolean) =>
    items.map(([label, on]) => (
      <span key={`${label}-${copy}`} className={on ? "pill on" : "pill"} aria-hidden={copy || undefined}>
        {label}
        <span className="st">
          {on ? "On" : "Off"}
          <i />
        </span>
      </span>
    ));
  return (
    <div className={reverse ? "track rev" : "track"}>
      {pills(false)}
      {pills(true)}
    </div>
  );
}

const FAQ = [
  {
    q: "Which streaming services does it work with?",
    a: "Netflix, to start. The subtitle reader is built per service, so Max, Prime Video and YouTube can follow.",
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
    a: "Whatever Netflix is showing. Undertitle mirrors the line on the page; it never translates or adds its own.",
  },
  {
    q: "Why macOS 26?",
    a: "The strip uses Apple's Liquid Glass material, which arrived in macOS 26. There is no fallback look.",
  },
  {
    q: "Is Undertitle made by Netflix?",
    a: "No. It's an independent app and isn't affiliated with or endorsed by Netflix.",
  },
];

export default function Home() {
  return (
    <>
      <PageEffects />

      <nav className="nav glass" data-shine aria-label="Sections">
        <a className="home" href="#top" aria-label="Undertitle, back to top">
          <UndertitleIcon />
          undertitle
        </a>
        <a href="#how">How it works</a>
        <a className="opt" href="#details">
          Details
        </a>
        <a href="#price">Price</a>
        <a className="opt" href="#faq">
          FAQ
        </a>
      </nav>
      <a className="side-pill glass" data-shine href={REPO} target="_blank" rel="noopener noreferrer">
        Follow on GitHub
      </a>

      <main id="top">
        <header className="hero wrap">
          <p className="voice">Netflix subtitles that stay with the picture.</p>
          <h1 className="wordmark" aria-label="Undertitle">
            undertitle
          </h1>
          <HeroStage />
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
          </div>
          <div className="marquee" aria-label="What Undertitle does and doesn't do">
            <PrivacyTrack items={PRIVACY_A} />
            <PrivacyTrack items={PRIVACY_B} reverse />
          </div>
          <div className="wrap private-copy">
            <p>
              Subtitle lines travel from the extension to the app over a local connection. There is no account to make
              and no server in between.
            </p>
            <p>
              Undertitle only reads the subtitle line while a Netflix video is in picture-in-picture. On other sites, it
              does nothing.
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
          <p className="voice" style={{ fontSize: "clamp(22px, 2.6vw, 30px)", color: "var(--muted)" }}>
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
            Netflix is a trademark of Netflix, Inc. Undertitle is an independent app and is not affiliated with Netflix.
            © 2026 Undertitle.
          </p>
        </div>
      </footer>

      <div className="horizon" aria-hidden="true" />
      <div className="dock">
        <a className="btn dark" href="#price">
          Coming to the Mac App Store
        </a>
        <small>Free for 7 days, then $4.99 once · macOS 26 or later</small>
      </div>
    </>
  );
}
