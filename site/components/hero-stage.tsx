"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { Film, PageSubtitle, Strip } from "@/components/film";
import { ArrowLeftIcon, BackToTabIcon, CloseIcon, MoveIcon, PauseIcon, PlayIcon } from "@/components/icons";
import { setPlaying, usePlaying } from "@/lib/subtitles";

type Mode = "tab" | "pip" | "closed";
type Tab = "player" | "mail";
type Rect = { x: number; y: number; w: number; h: number };

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * A small desktop: a browser plays a show with subtitles drawn on the page.
 * Switching to the Mail tab pops the video into picture-in-picture, where the
 * Undertitle strip takes over. One video element travels between the two spots.
 */
export function HeroStage({ title }: { title?: ReactNode }) {
  const [mode, setMode] = useState<Mode>("tab");
  const [tab, setTab] = useState<Tab>("player");
  const [ut, setUt] = useState(true);
  const [dragged, setDragged] = useState(false);
  const [showUi, setShowUi] = useState(false);
  const [dragging, setDragging] = useState(false);
  const playing = usePlaying();

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const tabPlayerRef = useRef<HTMLButtonElement>(null);
  const tabMailRef = useRef<HTMLButtonElement>(null);
  const pipPos = useRef<{ x: number; y: number } | null>(null);
  const drag = useRef<{ ox: number; oy: number; sx: number; sy: number; moved: boolean } | null>(null);

  const rectIn = useCallback((el: Element): Rect => {
    const s = stageRef.current!.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
  }, []);

  const pipRect = useCallback((): Rect => {
    const s = stageRef.current!.getBoundingClientRect();
    const w = s.width * (s.width < 560 ? 0.56 : 0.38);
    const h = (w * 9) / 16;
    const m = s.width * 0.03;
    const x = pipPos.current ? pipPos.current.x : s.width - w - m;
    const y = pipPos.current ? pipPos.current.y : s.height - h - m;
    return { x: clamp(x, 6, s.width - w - 6), y: clamp(y, 6, s.height - h - 6), w, h };
  }, []);

  /**
   * Puts the video where the current mode wants it. With `animate`, the move is a
   * FLIP: jump to the final box, then play a transform from wherever the video
   * visually is right now (mid-flight included), so it never animates layout.
   */
  const place = useCallback(
    (animate = false) => {
      const stage = stageRef.current, video = videoRef.current, slot = slotRef.current, hint = hintRef.current;
      if (!stage || !video || !slot || !hint) return;
      const r = mode === "tab" ? rectIn(slot) : pipRect();

      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const from = animate && !reduce && video.offsetWidth > 0 ? rectIn(video) : null;
      video.getAnimations().forEach((a) => a.cancel());
      delete stage.dataset.landing;
      // Position with transform (dragging never touches layout); size only changes between modes.
      const at = `translate(${r.x}px, ${r.y}px)`;
      video.style.transform = at;
      video.style.width = `${r.w}px`;
      video.style.height = `${r.h}px`;
      if (from && (Math.abs(from.x - r.x) > 1 || Math.abs(from.w - r.w) > 1)) {
        const flight = video.animate(
          [{ transform: `translate(${from.x}px, ${from.y}px) scale(${from.w / r.w})` }, { transform: at }],
          { duration: 640, easing: "cubic-bezier(.77, 0, .175, 1)" },
        );
        if (mode === "pip") {
          // Hold the strip back until the window has landed; a cancelled flight leaves cleanup to the next place().
          stage.dataset.landing = "";
          flight.finished.then(() => delete stage.dataset.landing).catch(() => {});
        }
      }

      const s = stage.getBoundingClientRect();
      const hw = hint.offsetWidth;
      let x: number, y: number, dir = "left";
      if (mode === "pip") {
        x = r.x;
        y = r.y - 40;
      } else {
        const t = rectIn((mode === "tab" ? tabMailRef : tabPlayerRef).current!);
        x = t.x + t.w + 8;
        y = t.y + t.h / 2 - 15;
        if (x + hw > s.width - 8) {
          // No room beside the tab on narrow screens: sit under it instead.
          x = t.x + t.w / 2 - hw / 2;
          y = t.y + t.h + 8;
          dir = "up";
        }
      }
      hint.dataset.dir = dir;
      hint.style.transform = `translate(${clamp(x, 8, s.width - hw - 8)}px, ${clamp(y, 8, s.height - 40)}px)`;
    },
    [mode, rectIn, pipRect],
  );

  // Place without animating: first paint, resizes and font swaps.
  const placeInstantly = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.classList.add("no-anim");
    place();
    requestAnimationFrame(() => stage.classList.remove("no-anim"));
  }, [place]);

  const firstPlace = useRef(true);
  useLayoutEffect(() => {
    if (firstPlace.current) {
      firstPlace.current = false;
      placeInstantly();
    } else {
      place(true);
    }
  }, [place, placeInstantly]);

  // Subscribe once; a fresh subscription on every mode change would fire immediately and cancel the move.
  const placeInstantlyRef = useRef(placeInstantly);
  useLayoutEffect(() => {
    placeInstantlyRef.current = placeInstantly;
  }, [placeInstantly]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let width = stage.offsetWidth;
    const ro = new ResizeObserver(() => {
      if (stage.offsetWidth === width) return;
      width = stage.offsetWidth;
      placeInstantlyRef.current();
    });
    ro.observe(stage);
    document.fonts?.ready.then(() => placeInstantlyRef.current());
    return () => ro.disconnect();
  }, []);

  const goPip = () => {
    setTab("mail");
    if (mode === "tab") {
      setMode("pip");
      setPlaying(true);
    }
  };
  const goTab = () => {
    setTab("player");
    setMode("tab");
    setPlaying(true);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (mode !== "pip" || (e.target as Element).closest("button")) return;
    const r = pipRect();
    const s = stageRef.current!.getBoundingClientRect();
    drag.current = { ox: e.clientX - s.left - r.x, oy: e.clientY - s.top - r.y, sx: e.clientX, sy: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
      setDragged(true);
    }
    const s = stageRef.current!.getBoundingClientRect();
    pipPos.current = { x: e.clientX - s.left - d.ox, y: e.clientY - s.top - d.oy };
    place();
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moved && e.pointerType !== "mouse") setShowUi((v) => !v);
    drag.current = null;
    setDragging(false);
  };

  const status =
    mode === "tab"
      ? "Playing in the tab · subtitles on the page"
      : mode === "closed"
        ? "Picture-in-picture closed"
        : ut
          ? "Picture-in-picture · Undertitle on"
          : "Picture-in-picture · no subtitles";

  const hintText =
    mode === "tab" ? "Switch to Mail" : mode === "pip" ? "Drag it. Point at it." : "Open Night Train to bring it back";
  const hintGone = mode === "pip" && dragged;

  return (
    <>
      <div className="stage-wrap">
        <div
          className="stage"
          ref={stageRef}
          data-mode={mode}
          data-tab={tab}
          data-ut={ut ? "on" : "off"}
        >
          <i className="blob b1" aria-hidden="true" />
          <i className="blob b2" aria-hidden="true" />
          <div className="win" aria-label="A browser window">
            <div className="win-bar">
              <span className="lights" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <div role="tablist" aria-label="Browser tabs" style={{ display: "flex", gap: 4 }}>
                <button className="tab" role="tab" ref={tabPlayerRef} aria-selected={tab === "player"} onClick={goTab}>
                  <span className="dot" aria-hidden="true" />
                  Night Train
                </button>
                <button className="tab" role="tab" ref={tabMailRef} aria-selected={tab === "mail"} onClick={goPip}>
                  <span className="dot" aria-hidden="true" />
                  Mail
                </button>
              </div>
            </div>
            <div className="win-page">
              <div className="pg pg-player">
                <div id="slot" ref={slotRef} />
                <span className="meta">Night Train · S1:E3 · The Last Platform</span>
              </div>
              <div className="pg pg-mail" aria-hidden="true">
                <i className="t" />
                <i style={{ width: "88%" }} />
                <i style={{ width: "80%" }} />
                <i style={{ width: "84%" }} />
                <i style={{ width: "62%" }} />
                <i className="box" />
                <i style={{ width: "70%" }} />
              </div>
            </div>
          </div>

          <div
            className={["video", dragging && "dragging", showUi && "show-ui"].filter(Boolean).join(" ")}
            ref={videoRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <Film rain />
            <PageSubtitle />
            <Strip />
            <div className="pip-ui">
              <button
                className="p-close"
                aria-label="Close picture-in-picture"
                onClick={() => {
                  setMode("closed");
                  setPlaying(false);
                }}
              >
                <CloseIcon />
              </button>
              <button className="p-back" aria-label="Back to tab" onClick={goTab}>
                <BackToTabIcon />
              </button>
              <button className="p-play" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying(!playing)}>
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
            </div>
          </div>

          <div className={hintGone ? "hint glass gone" : "hint glass"} ref={hintRef} aria-hidden="true">
            {mode === "pip" ? <MoveIcon /> : <ArrowLeftIcon />}
            <span>{hintText}</span>
          </div>
        </div>
      </div>

      {title}

      <div className="under">
        <div className="seg glass" role="group" aria-label="Compare">
          <button
            aria-pressed={ut}
            onClick={() => {
              setUt(true);
              if (mode === "tab") goPip();
            }}
          >
            With Undertitle
          </button>
          <button
            aria-pressed={!ut}
            onClick={() => {
              setUt(false);
              if (mode === "tab") goPip();
            }}
          >
            Without
          </button>
        </div>
        <p className="status" aria-live="polite">
          {status}
        </p>
        <p className="lead">
          When a show pops out into picture-in-picture, many streaming sites leave its subtitles behind on the page.
          Undertitle lays a Liquid Glass strip over the floating window with the same line the player is showing.
        </p>
      </div>
    </>
  );
}
