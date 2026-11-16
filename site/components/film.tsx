"use client";

import type { CSSProperties, ReactNode } from "react";
import { useCue } from "@/lib/subtitles";

/** An abstract, always-dark scene standing in for the video. */
export function Film({ rain = false, children }: { rain?: boolean; children?: ReactNode }) {
  return (
    <div className="film" aria-hidden="true">
      <i className="l1" />
      <i className="l2" />
      <i className="fig" />
      {rain && <i className="rain" />}
      <i className="floor" />
      {children}
    </div>
  );
}

/** The Undertitle glass strip. Shows the live cue unless given its own content. */
export function Strip({
  enabled = true,
  children,
  style,
}: {
  enabled?: boolean;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const cue = useCue();
  const content = children ?? (enabled ? cue : "");
  return (
    <div className={content ? "strip" : "strip is-empty"} style={style} aria-hidden="true">
      {content}
    </div>
  );
}

/** The subtitle as a website draws it: plain text on the page. */
export function PageSubtitle() {
  const cue = useCue();
  return (
    <div className="pagesub" aria-hidden="true">
      {cue}
    </div>
  );
}
