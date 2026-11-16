"use client";

import { useEffect, useRef, useState } from "react";
import { Film, PageSubtitle, Strip } from "@/components/film";
import { ExtensionIcon, UndertitleIcon } from "@/components/icons";

const STEPS = [
  {
    title: "The extension reads the subtitles",
    body: "When the video enters picture-in-picture, a small browser extension starts reading each subtitle line from the streaming page.",
  },
  {
    title: "A local connection carries them",
    body: "Each line goes to the Undertitle app over a connection that never leaves your Mac.",
  },
  {
    title: "The app finds the floating window",
    body: "Undertitle looks for the browser's picture-in-picture window, the small one floating above the rest, and follows it as it moves.",
  },
  {
    title: "Glass settles over the picture",
    body: "A Liquid Glass strip sits where subtitles belong. It fades when your cursor arrives, and clicks always pass through.",
  },
];

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const stepRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    if (!matchMedia("(min-width: 901px)").matches) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.i));
        }),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    stepRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="how">
      <ol className="steps">
        {STEPS.map((step, i) => (
          <li
            key={step.title}
            className={i === active ? "step on" : "step"}
            data-i={i}
            ref={(el) => {
              stepRefs.current[i] = el;
            }}
          >
            <button onClick={() => setActive(i)} aria-pressed={i === active}>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              <span className="t">{step.title}</span>
              <span className="d">{step.body}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="viz-panel" aria-hidden="true">
        <div className={active === 0 ? "viz on" : "viz"}>
          <div className="chips">
            <span className="tag glass">enterpictureinpicture</span>
            <span className="tag glass">leavepictureinpicture</span>
          </div>
          <div className="mini">
            <Film />
            <PageSubtitle />
            <div className="mark" />
          </div>
        </div>
        <div className={active === 1 ? "viz on" : "viz"}>
          <div className="link-row">
            <div className="node glass">
              <ExtensionIcon />
              Extension
            </div>
            <div className="wire">
              <i />
            </div>
            <div className="node glass">
              <UndertitleIcon />
              Undertitle
            </div>
          </div>
          <span className="tag glass under-cap">localhost · on this Mac only</span>
        </div>
        <div className={active === 2 ? "viz on" : "viz"}>
          <div className="desk">
            <div className="w a" />
            <div className="w b" />
            <div className="pipw">
              <Film />
            </div>
            <div className="ring" />
          </div>
          <span className="tag glass" style={{ left: "50%", top: "9%", transform: "translateX(-50%)" }}>
            picture-in-picture window · found
          </span>
        </div>
        <div className={active === 3 ? "viz on" : "viz"}>
          <div className="mini">
            <Film rain />
            <Strip />
          </div>
        </div>
      </div>
    </div>
  );
}
