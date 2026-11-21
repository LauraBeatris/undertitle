// Protocol v1: the frames in docs/protocol.md, and nothing else. Every frame
// that leaves the extension is built here, field by field, so nothing about
// the page can ride along.

import { PROBE_WHATS, type ProbeWhat } from './messages.ts';

export const PROTOCOL_VERSION = 1;
export const PING_INTERVAL_MS = 20_000;

export type HelloFrame = { type: 'hello'; protocol: number; extension: string };
export type PipOnFrame = { type: 'pip'; active: true; width: number; height: number };
export type PipOffFrame = { type: 'pip'; active: false };
export type PipFrame = PipOnFrame | PipOffFrame;
export type LineFrame = { type: 'line'; text: string; t: number };
export type PingFrame = { type: 'ping' };

/** The frames a player tab hands to the service worker. */
export type TabFrame = PipFrame | LineFrame;

export type WelcomeFrame = { type: 'welcome'; protocol: number; app: string };
export type PongFrame = { type: 'pong' };
export type AppFrame = WelcomeFrame | PongFrame;

export function hello(extension: string): HelloFrame {
  return { type: 'hello', protocol: PROTOCOL_VERSION, extension };
}

export function pipOn(width: number, height: number): PipOnFrame {
  return { type: 'pip', active: true, width: Math.round(width), height: Math.round(height) };
}

export function pipOff(): PipOffFrame {
  return { type: 'pip', active: false };
}

/** `t` is media time in seconds, kept to the millisecond. */
export function line(text: string, t: number): LineFrame {
  return { type: 'line', text, t: Number.isFinite(t) ? Math.round(t * 1000) / 1000 : 0 };
}

export function ping(): PingFrame {
  return { type: 'ping' };
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isSize = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;

/**
 * Rebuilds a frame that came from a content script, keeping only the fields
 * the protocol names. Returns null for anything else.
 */
export function sanitizeTabFrame(value: unknown): TabFrame | null {
  if (!isRecord(value)) return null;
  if (value.type === 'pip') {
    if (value.active === false) return pipOff();
    if (value.active === true && isSize(value.width) && isSize(value.height)) return pipOn(value.width, value.height);
    return null;
  }
  if (value.type === 'line' && typeof value.text === 'string' && typeof value.t === 'number') {
    return line(value.text, value.t);
  }
  return null;
}

/** Parses a frame from the app. Unknown types and anything malformed are ignored (null). */
export function parseAppFrame(data: unknown): AppFrame | null {
  if (typeof data !== 'string') return null;
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return null;
  }
  if (!isRecord(value)) return null;
  if (value.type === 'pong') return { type: 'pong' };
  if (value.type === 'welcome') {
    return {
      type: 'welcome',
      protocol: typeof value.protocol === 'number' ? value.protocol : 0,
      app: typeof value.app === 'string' ? value.app : '',
    };
  }
  return null;
}

// ------------------------------------------------------------ debug builds
//
// Not part of protocol v1. Only a build made with UNDERTITLE_DEBUG=1 creates
// these frames, and only a relay built that way lets them through, so a
// release never sends one. They carry the extension's own view of
// picture-in-picture for hand tests, built from fixed values and counts:
// nothing about the page (no URLs, titles, ids or text).

export type DebugEvent = 'enter' | 'leave' | 'attach' | 'tick' | 'resize' | 'size-drift' | 'page';
export type DebugCause = 'leave-event' | 'video-swapped' | 'no-player' | 'pagehide' | 'stopped';
/** Which element the browser has in picture-in-picture, against the one we follow. */
export type DebugPip = 'none' | 'ours' | 'other';

export type DebugFrame = {
  type: 'debug';
  event: DebugEvent;
  cause: DebugCause | null;
  pip: DebugPip;
  videos: number;
  hidden: boolean;
  width: number;
  height: number;
  /** For `page` events: what the page-world probe saw, ms since the tab was hidden, and whether it was inside the page's visibilitychange handlers. */
  what: ProbeWhat | null;
  ms: number | null;
  during: boolean;
};

const DEBUG_EVENTS: readonly string[] = ['enter', 'leave', 'attach', 'tick', 'resize', 'size-drift', 'page'];
const DEBUG_CAUSES: readonly string[] = ['leave-event', 'video-swapped', 'no-player', 'pagehide', 'stopped'];
const DEBUG_PIPS: readonly string[] = ['none', 'ours', 'other'];
const count = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;

type DebugFields = Omit<DebugFrame, 'type' | 'what' | 'ms' | 'during'> & Partial<Pick<DebugFrame, 'what' | 'ms' | 'during'>>;

export function debugFrame(fields: DebugFields): DebugFrame {
  return {
    type: 'debug',
    event: fields.event,
    cause: fields.cause,
    pip: fields.pip,
    videos: count(fields.videos),
    hidden: fields.hidden,
    width: count(fields.width),
    height: count(fields.height),
    what: fields.what ?? null,
    ms: fields.ms == null ? null : count(fields.ms),
    during: fields.during === true,
  };
}

/** Rebuilds a debug frame from a content script, or null if it isn't one. */
export function sanitizeDebugFrame(value: unknown): DebugFrame | null {
  if (!isRecord(value) || value.type !== 'debug') return null;
  if (typeof value.event !== 'string' || !DEBUG_EVENTS.includes(value.event)) return null;
  if (typeof value.pip !== 'string' || !DEBUG_PIPS.includes(value.pip)) return null;
  const cause = typeof value.cause === 'string' && DEBUG_CAUSES.includes(value.cause) ? (value.cause as DebugCause) : null;
  return debugFrame({
    event: value.event as DebugEvent,
    cause,
    pip: value.pip as DebugPip,
    videos: count(value.videos),
    hidden: value.hidden === true,
    width: count(value.width),
    height: count(value.height),
    what: typeof value.what === 'string' && (PROBE_WHATS as readonly string[]).includes(value.what) ? (value.what as ProbeWhat) : null,
    ms: typeof value.ms === 'number' ? value.ms : null,
    during: value.during === true,
  });
}
