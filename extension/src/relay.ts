// Owns the WebSocket to the Mac app. Knows nothing about chrome.* so it can be
// unit-tested: the service worker feeds it player tabs and their frames.
//
// - The socket exists only while at least one player tab does.
// - A lost connection is retried with a short backoff.
// - The tab that most recently entered picture-in-picture is the active one.
//   Only its frames reach the app, and its state is replayed after `hello`
//   on every (re)connect.

import { reconnectDelay } from './backoff.ts';
import {
  PING_INTERVAL_MS,
  hello,
  parseAppFrame,
  ping,
  pipOff,
  sanitizeDebugFrame,
  sanitizeTabFrame,
  type LineFrame,
  type PipOnFrame,
} from './protocol.ts';

export interface SocketLike {
  send(data: string): void;
  close(): void;
  onopen: ((event: any) => void) | null;
  onclose: ((event: any) => void) | null;
  onmessage: ((event: any) => void) | null;
}

/**
 * idle: no player tab, no socket. connecting: first attempt since idle.
 * connected: socket open. unreachable: the last attempt failed; retrying.
 */
export type RelayStatus = 'idle' | 'connecting' | 'connected' | 'unreachable';

export interface RelayState {
  status: RelayStatus;
  /** The app's version from `welcome`, once it has answered. */
  app: string | null;
}

export interface RelayOptions {
  url: string;
  extensionVersion: string;
  createSocket(url: string): SocketLike;
  onState?(state: RelayState): void;
  /** Let `debug` frames through. Only debug builds set this. */
  debug?: boolean;
}

interface TabState {
  pip: PipOnFrame | null;
  line: LineFrame | null;
}

export class Relay {
  private readonly options: RelayOptions;
  private readonly tabs = new Map<number, TabState>();
  private activeTab: number | null = null;
  private socket: SocketLike | null = null;
  private open = false;
  private attempt = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private state: RelayState = { status: 'idle', app: null };

  constructor(options: RelayOptions) {
    this.options = options;
  }

  getState(): RelayState {
    return this.state;
  }

  /** A player tab appeared. */
  addTab(id: number): void {
    if (!this.tabs.has(id)) this.tabs.set(id, { pip: null, line: null });
    if (!this.socket && this.retryTimer === null) {
      this.setState('connecting');
      this.connect();
    }
  }

  /** A player tab closed, navigated away or lost its player. */
  removeTab(id: number): void {
    if (!this.tabs.delete(id)) return;
    if (this.activeTab === id) {
      this.activeTab = null;
      this.send(pipOff());
    }
    if (this.tabs.size === 0) this.shutDown();
  }

  /** A frame from a player tab's content script. */
  tabFrame(id: number, raw: unknown): void {
    const tab = this.tabs.get(id);
    if (this.options.debug) {
      const debug = sanitizeDebugFrame(raw);
      if (debug) {
        if (tab) this.send(debug);
        return;
      }
    }
    const frame = sanitizeTabFrame(raw);
    if (!tab || !frame) return;

    if (frame.type === 'pip' && frame.active) {
      if (this.activeTab !== id) tab.line = null;
      tab.pip = frame;
      this.activeTab = id;
      this.send(frame);
    } else if (frame.type === 'pip') {
      tab.pip = null;
      tab.line = null;
      // A tab that lost picture-in-picture to another tab reports its leave
      // after the other tab's enter. That must not hide the strip.
      if (this.activeTab !== id) return;
      this.activeTab = null;
      this.send(frame);
    } else {
      if (this.activeTab !== id || !tab.pip) return;
      tab.line = frame;
      this.send(frame);
    }
  }

  private connect(): void {
    this.retryTimer = null;
    if (this.socket || this.tabs.size === 0) return;
    let socket: SocketLike;
    try {
      socket = this.options.createSocket(this.options.url);
    } catch {
      this.lost();
      return;
    }
    this.socket = socket;

    socket.onopen = () => {
      if (this.socket !== socket) return;
      this.open = true;
      this.attempt = 0;
      this.send(hello(this.options.extensionVersion));
      const active = this.activeTab === null ? undefined : this.tabs.get(this.activeTab);
      if (active?.pip) {
        this.send(active.pip);
        if (active.line) this.send(active.line);
      }
      this.pingTimer = setInterval(() => this.send(ping()), PING_INTERVAL_MS);
      this.setState('connected');
    };

    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      const frame = parseAppFrame(event?.data);
      if (frame?.type === 'welcome') this.setState('connected', frame.app || null);
    };

    socket.onclose = () => {
      if (this.socket !== socket) return;
      this.dropSocket();
      this.lost();
    };
  }

  private lost(): void {
    if (this.tabs.size === 0) return;
    this.setState('unreachable');
    this.retryTimer = setTimeout(() => this.connect(), reconnectDelay(this.attempt));
    this.attempt += 1;
  }

  private shutDown(): void {
    if (this.retryTimer !== null) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.attempt = 0;
    const socket = this.socket;
    this.dropSocket();
    try {
      socket?.close();
    } catch {
      // Already closed.
    }
    this.setState('idle');
  }

  private dropSocket(): void {
    if (this.pingTimer !== null) clearInterval(this.pingTimer);
    this.pingTimer = null;
    this.socket = null;
    this.open = false;
  }

  private send(frame: object): void {
    if (!this.socket || !this.open) return;
    try {
      this.socket.send(JSON.stringify(frame));
    } catch {
      // The close event follows and starts the retry.
    }
  }

  private setState(status: RelayStatus, app: string | null = null): void {
    if (this.state.status === status && this.state.app === app) return;
    this.state = { status, app };
    this.options.onState?.(this.state);
  }
}
