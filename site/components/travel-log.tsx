"use client";

import { useLayoutEffect, useRef } from "react";
import { useLog } from "@/lib/subtitles";

/**
 * Everything that leaves the streaming tab, live: each subtitle line as the extension
 * hands it to the app. New rows push the list up by one row (a FLIP on the list),
 * so older lines never jump.
 */
export function TravelLog() {
  const rows = useLog();
  const listRef = useRef<HTMLOListElement>(null);
  const lastId = rows[rows.length - 1]?.id;
  const seenId = useRef(lastId);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || seenId.current === lastId) return;
    seenId.current = lastId;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rowHeight = list.lastElementChild?.getBoundingClientRect().height ?? 0;
    list.animate([{ transform: `translateY(${rowHeight}px)` }, { transform: "none" }], {
      duration: 360,
      easing: "cubic-bezier(.23, 1, .32, 1)",
    });
    list.lastElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease" });
  }, [lastId]);

  return (
    <div className="log">
      <div className="log-head">
        <span>Extension → Undertitle</span>
        <code>ws://localhost</code>
      </div>
      <div className="log-rows">
        <ol className="log-list" ref={listRef} aria-label="Subtitle lines sent to the app">
          {rows.map((r) => (
            <li key={r.id}>
              <span className="tc">{r.timecode}</span>
              <span className="ar" aria-hidden="true">
                →
              </span>
              <span className="tx">“{r.text}”</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="log-foot">That&apos;s all of it: one line of text, to an app on the same Mac.</p>
    </div>
  );
}
