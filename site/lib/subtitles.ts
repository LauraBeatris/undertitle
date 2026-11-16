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

let elapsed = 0;
let playing = true;
let cue = CUES[0];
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

export function usePlaying() {
  return useSyncExternalStore(subscribe, () => playing, () => true);
}
