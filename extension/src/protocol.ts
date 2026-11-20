// Protocol v1: the frames in docs/protocol.md, and nothing else. Every frame
// that leaves the extension is built here, field by field, so nothing about
// the page can ride along.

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
