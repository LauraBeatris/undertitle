import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  // next/font has no metric overrides for this family yet; the CSS stack falls back to Atkinson Hyperlegible, then system UI.
  adjustFontFallback: false,
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Undertitle",
  description:
    "Netflix subtitles that stay with the picture. A Liquid Glass subtitle strip over the browser's picture-in-picture window, for macOS.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eceef0" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0e0f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-playing="true"
      className={`${atkinson.variable} ${instrument.variable} ${geistMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
