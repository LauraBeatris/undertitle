"use client";

import { useRef } from "react";
import type { MouseEvent } from "react";

const EASE = "cubic-bezier(.23, 1, .32, 1)";
const DURATION = 200;

/**
 * A native <details> whose answer opens and closes with a measured height + opacity
 * animation (WAAPI), retargeting from wherever it is if clicked mid-flight.
 * Keyboard and screen readers get the normal <details> behaviour.
 */
export function FaqItem({ question, answer, defaultOpen = false }: { question: string; answer: string; defaultOpen?: boolean }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const running = useRef<Animation | null>(null);

  const onToggleClick = (e: MouseEvent<HTMLElement>) => {
    const details = detailsRef.current;
    const body = bodyRef.current;
    if (!details || !body) return;
    e.preventDefault();

    const closing = details.dataset.closing !== undefined;
    const opening = !details.open || closing;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = details.open ? body.getBoundingClientRect().height : 0;
    const fromOpacity = details.open ? Number(getComputedStyle(body).opacity) : 0;
    running.current?.cancel();

    if (opening) {
      delete details.dataset.closing;
      details.open = true;
      const to = body.scrollHeight;
      running.current = body.animate(
        reduce
          ? [{ opacity: fromOpacity }, { opacity: 1 }]
          : [
              { height: `${from}px`, opacity: fromOpacity },
              { height: `${to}px`, opacity: 1 },
            ],
        { duration: DURATION, easing: EASE },
      );
    } else {
      details.dataset.closing = "";
      const anim = body.animate(
        reduce
          ? [{ opacity: fromOpacity }, { opacity: 0 }]
          : [
              { height: `${from}px`, opacity: fromOpacity },
              { height: "0px", opacity: 0 },
            ],
        { duration: DURATION, easing: EASE, fill: "forwards" },
      );
      running.current = anim;
      anim.finished
        .then(() => {
          details.open = false;
          delete details.dataset.closing;
          anim.cancel();
        })
        .catch(() => {});
    }
  };

  return (
    <details ref={detailsRef} open={defaultOpen}>
      <summary onClick={onToggleClick}>{question}</summary>
      <div className="answer" ref={bodyRef}>
        <p>{answer}</p>
      </div>
    </details>
  );
}
