import type { Metadata } from "next";
import { WaitlistForm } from "@/components/waitlist-form";
import { SITE } from "@/lib/site";

const DESCRIPTION =
  "Subtitles are part of the picture. Why Undertitle exists, and the small rules it keeps.";

export const metadata: Metadata = {
  title: "Manifesto",
  description: DESCRIPTION,
  alternates: { canonical: "/manifesto" },
  openGraph: {
    type: "article",
    url: "/manifesto",
    siteName: SITE.name,
    title: "The Undertitle manifesto",
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: { card: "summary_large_image", title: "The Undertitle manifesto", description: DESCRIPTION },
};

const PARTS = [
  {
    n: "I",
    title: "Subtitles are not a setting.",
    body: [
      "For a lot of people, they are how a show is heard at all. People who are deaf or hard of hearing. People watching in their second or third language. People watching late, with the sound low, next to someone asleep. People who simply follow better when they can read along.",
      "Turning them on is a choice about how you take something in. It should hold, wherever the picture goes.",
    ],
  },
  {
    n: "II",
    title: "Then the picture moves, and the words stay behind.",
    body: [
      "Picture-in-picture is a lovely idea: the show floats in a corner while you answer an email or cook from a recipe.",
      "But many players draw their subtitles on the page, not inside the video. Pop the video out and the line stays in the tab you just left. The picture keeps going. The words don't follow.",
    ],
  },
  {
    n: "III",
    title: "Software can be small and know its place.",
    body: [
      "Undertitle does one thing. It carries the line the player is already showing to the window you are actually watching. It doesn't translate, summarise or add lines of its own.",
      "It lives in the menu bar, steps aside when you reach for the controls, and sends nothing anywhere. If it ever gets between you and the show, it has failed.",
    ],
  },
  {
    n: "IV",
    title: "Readable comes first.",
    body: [
      "Every line is set in Atkinson Hyperlegible Next, a typeface drawn for readers with low vision, on glass that keeps it legible over a bright sky or a dark room. Long lines wrap instead of shrinking, and you choose the size.",
      "Nothing about it should make you squint, wait or wonder where the words went.",
    ],
  },
];

export default function Manifesto() {
  return (
    <main id="top" className="prose-page manifesto">
      <header className="wrap prose-head">
        <span className="eyebrow">Manifesto</span>
        <h1>The words are part of the picture.</h1>
      </header>

      <div className="wrap prose">
        {PARTS.map((part) => (
          <section key={part.n} aria-labelledby={`part-${part.n}`}>
            <span className="numeral" aria-hidden="true">
              {part.n}
            </span>
            <h2 id={`part-${part.n}`}>{part.title}</h2>
            {part.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}

        <section className="coda" aria-label="Closing">
          <p className="strip-look">the words stay, even after the tab is gone.</p>
        </section>
      </div>

      <section className="end wrap" id="end" aria-labelledby="end-h">
        <h2 id="end-h">Keep the words with the picture.</h2>
        <WaitlistForm />
      </section>
    </main>
  );
}
