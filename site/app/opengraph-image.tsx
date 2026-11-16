import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const alt = "Undertitle: a Liquid Glass subtitle strip under a picture-in-picture video on a Mac";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The share card mirrors the page: a floating video with its subtitle strip, and the name set under it like a subtitle. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(160deg, #e4e6e9 0%, #b9bdc2 100%)",
          color: "#121315",
        }}
      >
        <div
          style={{
            width: 640,
            height: 360,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "center",
            borderRadius: 22,
            padding: 26,
            background: "linear-gradient(150deg, #4c4e52 0%, #26282b 45%, #0b0b0c 100%)",
            boxShadow: "0 30px 70px rgba(18, 19, 21, 0.35), 0 0 0 1px rgba(18, 19, 21, 0.12)",
          }}
        >
          <div
            style={{
              display: "flex",
              padding: "14px 26px",
              borderRadius: 18,
              background: "rgba(255, 255, 255, 0.16)",
              border: "1px solid rgba(255, 255, 255, 0.34)",
              color: "#ffffff",
              fontSize: 28,
              letterSpacing: "-0.01em",
            }}
          >
            I left the light on, in case you came back.
          </div>
        </div>
        <div style={{ display: "flex", marginTop: 34, fontSize: 88, letterSpacing: "-0.04em", lineHeight: 1 }}>
          undertitle
        </div>
        <div style={{ display: "flex", marginTop: 14, fontSize: 30, color: "#3a3c40" }}>{SITE.tagline}</div>
      </div>
    ),
    size,
  );
}
