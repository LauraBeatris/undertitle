"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { Film, Strip } from "@/components/film";
import { BackToTabIcon, CloseIcon, LockIcon, PauseIcon } from "@/components/icons";

const SIZES = [
  { label: "Small", value: 0.82, glyph: 11 },
  { label: "Medium", value: 1, glyph: 14 },
  { label: "Large", value: 1.24, glyph: 18 },
];

function SizeCard() {
  const [size, setSize] = useState(1);
  return (
    <article className="card w4">
      <div className="row">
        <span className="eyebrow">Text size</span>
        <div className="sizes" role="group" aria-label="Text size">
          {SIZES.map((s) => (
            <button
              key={s.label}
              aria-label={s.label}
              aria-pressed={size === s.value}
              style={{ fontSize: s.glyph }}
              onClick={() => setSize(s.value)}
            >
              A
            </button>
          ))}
        </div>
      </div>
      <div className="demo" style={{ "--ut-size": size } as CSSProperties}>
        <Film>
          <Strip />
        </Film>
      </div>
      <p>
        Small, medium or large, set in Atkinson Hyperlegible Next, a typeface drawn for readers with low vision. Long
        lines wrap to two instead of shrinking.
      </p>
    </article>
  );
}

function MenuCard() {
  const [on, setOn] = useState(true);
  return (
    <article className="card">
      <span className="eyebrow">Menu bar only</span>
      <div className="menu-stage">
        <div className="menu glass">
          <div className="mi">
            <div>
              <b style={{ fontWeight: 600 }}>Undertitle</b>
              <div className="sub">{on ? "Showing subtitles · Dia" : "Paused · turn on to show subtitles"}</div>
            </div>
            <button
              className="switch"
              role="switch"
              aria-checked={on}
              aria-label={on ? "Undertitle on" : "Undertitle off"}
              onClick={() => setOn(!on)}
            >
              <span className="tr" />
            </button>
          </div>
          <hr />
          <div className="mi">
            <span>Text size</span>
            <span className="k">A A A</span>
          </div>
          <hr />
          <div className="mi">
            <span className="k" style={{ fontSize: 12 }}>
              6 days left in your trial
            </span>
          </div>
          <div className="mi hl">
            <span>Unlock Undertitle</span>
            <span className="k">$4.99</span>
          </div>
          <hr />
          <div className="mi">
            <span>Settings…</span>
            <span className="k">⌘ ,</span>
          </div>
        </div>
      </div>
      <p>No Dock icon and no window. It only does something while a video floats.</p>
    </article>
  );
}

function MirrorCard() {
  const [playerOn, setPlayerOn] = useState(true);
  return (
    <article className="card w3">
      <div className="row">
        <span className="eyebrow">Mirrors the player</span>
        <button className="switch" role="switch" aria-checked={playerOn} onClick={() => setPlayerOn(!playerOn)}>
          <span className="tr" />
          <span>Player subtitles</span>
        </button>
      </div>
      <div className="demo">
        <Film>
          <Strip enabled={playerOn} />
        </Film>
      </div>
      <p>
        {playerOn
          ? "The same line, in the language the player is set to. Turn the player's subtitles off and nothing shows."
          : "The player's subtitles are off, so the strip stays away. It never adds a line of its own."}
      </p>
    </article>
  );
}

export function Details() {
  return (
    <div className="bento">
      <SizeCard />
      <MenuCard />
      <article className="card w3">
        <span className="eyebrow">Out of the way</span>
        <div className="demo hoverdemo" tabIndex={0} aria-label="Hover to see the strip fade">
          <Film>
            <Strip />
          </Film>
          <div className="pip-ui">
            <span className="c">
              <CloseIcon />
            </span>
            <span className="b">
              <BackToTabIcon />
            </span>
            <span className="p">
              <PauseIcon />
            </span>
          </div>
        </div>
        <p>
          Point at the window and the strip steps aside, so the browser&apos;s own play, skip and close controls stay in
          reach. Try it above.
        </p>
      </article>
      <MirrorCard />
      <article className="card w3">
        <span className="eyebrow">Your browser</span>
        <div className="names">
          {["Chrome", "Dia", "Arc", "Brave", "Edge"].map((name) => (
            <span key={name}>{name}</span>
          ))}
        </div>
        <p>One extension covers the Chromium family. Safari keeps its own picture-in-picture window and may come later.</p>
      </article>
      <article className="card w3">
        <span className="eyebrow">After the trial</span>
        <div className="demo">
          <Film>
            <Strip style={{ "--ut-size": 0.9 } as CSSProperties}>
              <LockIcon className="lock" />
              Unlock Undertitle to keep subtitles here
            </Strip>
          </Film>
        </div>
        <p>Picture-in-picture still opens. The strip says what happened, so the app never looks broken.</p>
      </article>
    </div>
  );
}
