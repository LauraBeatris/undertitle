"use client";

import { useSyncExternalStore } from "react";

/** Invented lines from an invented show. Every strip on the page shows the same cue at the same time. */
export const CUES = [
  "I left the light on, in case you came back.",
  "— Did you hear that?\n— It’s only the rain.",
  "The last train leaves at a quarter past.",
  "Then stay. The kettle’s almost ready.",
  "We can talk about it in the morning.",
  "[rain against the window]",
];

const SHOW_MS = 2900;
const GAP_MS = 320;

/** One row of the privacy log: a line the extension handed to the app. */
export type LogRow = { id: number; timecode: string; text: string };

const LOG_START_S = 41 * 60 + 7; // the invented episode is 41:07 in
const LOG_STEP_S = 3.22;
const LOG_LENGTH = 6;

function timecode(n: number) {
  const t = Math.round(LOG_START_S + n * LOG_STEP_S);
  const pad = (v: number) => String(v).padStart(2, "0");
  return `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`;
}

function row(n: number, text: string): LogRow {
  return { id: n, timecode: timecode(n), text: text.replace(/\n/g, " ") };
}

// Seeded so the first frame (and the server render) already shows a full log, ending on the line on screen.
const SEED_LOG: LogRow[] = [2, 3, 4, 5, 0].map((cueIndex, i) => row(i - 4, CUES[cueIndex]));

let elapsed = 0;
let playing = true;
let cue = CUES[0];
let log = SEED_LOG;
let logCount = 0;
let started = false;
let last = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function loop(now: number) {
  const dt = Math.min(now - last, 100);
  last = now;
  if (playing) {
    elapsed += dt;
    const period = SHOW_MS + GAP_MS;
    const index = Math.floor(elapsed / period) % CUES.length;
    const next = elapsed % period > SHOW_MS ? "" : CUES[index];
    if (next !== cue) {
      cue = next;
      if (next && row(0, next).text !== log[log.length - 1]?.text) {
        logCount += 1;
        log = [...log.slice(1 - LOG_LENGTH), row(logCount, next)];
      }
      emit();
    }
  }
  requestAnimationFrame(loop);
}

function subscribe(listener: () => void) {
  if (!started && typeof window !== "undefined") {
    started = true;
    last = performance.now();
    requestAnimationFrame(loop);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setPlaying(next: boolean) {
  playing = next;
  document.documentElement.dataset.playing = String(next);
  emit();
}

export function useCue() {
  return useSyncExternalStore(subscribe, () => cue, () => CUES[0]);
}

export function useLog() {
  return useSyncExternalStore(subscribe, () => log, () => SEED_LOG);
}

export function usePlaying() {
  return useSyncExternalStore(subscribe, () => playing, () => true);
}
