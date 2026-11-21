// Content script, shared by every reader. It:
//
// 1. waits for the player's <video> (players mount and unmount as the site
//    navigates without reloading) and keeps a port to the service worker
//    open for as long as there is one;
// 2. clears `disablePictureInPicture` on it and keeps it cleared;
// 3. follows picture-in-picture: enter, leave, window resize;
// 4. while, and only while, the video is in picture-in-picture, watches the
//    reader's subtitle element and reports each change.
//
// This script holds the truth about its tab. When the service worker is
// restarted, the port drops, and the state is sent again on reconnect.

import { PORT_NAME, PROBE_EVENT, PROBE_WHATS, TOGGLE_HOOK, type ProbeNote, type ToggleResult } from './messages.ts';
import {
  debugFrame,
  line,
  pipOff,
  pipOn,
  type DebugCause,
  type DebugEvent,
  type DebugFrame,
  type TabFrame,
} from './protocol.ts';
import type { SubtitleReader } from './readers/reader.ts';

const DISABLE_ATTRIBUTE = 'disablepictureinpicture';
const PIP_ACTION = 'enterpictureinpicture' as MediaSessionAction;
/** Debug builds: how often to report while in picture-in-picture. */
const DEBUG_TICK_MS = 15_000;

export function runPlayerContent(reader: SubtitleReader): void {
  let stopped = false;
  let video: HTMLVideoElement | null = null;
  let port: chrome.runtime.Port | null = null;
  let portOpenedAt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  let pipWindow: PictureInPictureWindow | null = null;
  let lineRoot: HTMLElement | null = null;
  let lastLine: string | null = null;
  let debugTimer: ReturnType<typeof setInterval> | null = null;
  let debugSize = '';

  // ------------------------------------------------------------------ port

  function send(frame: TabFrame | DebugFrame): void {
    try {
      port?.postMessage(frame);
    } catch {
      // The port is closing; onDisconnect follows and state is resent.
    }
  }

  function sendState(): void {
    if (!pipWindow || !video) return;
    send(pipOn(pipWindow.width, pipWindow.height));
    send(line(lastLine ?? '', video.currentTime));
  }

  /**
   * After the extension is updated, reloaded or removed, this copy of the
   * script is cut off: `chrome.runtime.id` goes away and every extension call
   * throws. An update puts a fresh copy in the tab (see background.ts).
   */
  const orphaned = (): boolean => {
    try {
      return !chrome.runtime?.id;
    } catch {
      return true;
    }
  };

  function openPort(): void {
    reconnectTimer = null;
    if (port || !video || stopped) return;
    if (orphaned()) {
      stop(true);
      return;
    }
    try {
      const opened = chrome.runtime.connect({ name: PORT_NAME });
      opened.onDisconnect.addListener(() => {
        port = null;
        if (!video || stopped) return;
        if (orphaned()) {
          stop(true);
          return;
        }
        // The service worker was stopped. Reconnecting starts it again; pause
        // first if the last port died young, so a broken worker can't spin.
        const delay = Date.now() - portOpenedAt < 1000 ? 1000 : 0;
        reconnectTimer = setTimeout(openPort, delay);
      });
      port = opened;
    } catch {
      // Cut off between the check and the call.
      port = null;
      stop(true);
      return;
    }
    portOpenedAt = Date.now();
    sendState();
  }

  function closePort(): void {
    if (reconnectTimer !== null) clearTimeout(reconnectTimer);
    reconnectTimer = null;
    try {
      port?.disconnect();
    } catch {
      // Already cut off.
    }
    port = null;
  }

  // ------------------------------------------------------- subtitle line

  const lineObserver = new MutationObserver(reportLine);

  function reportLine(): void {
    if (!pipWindow || !video) return;
    const text = lineRoot?.isConnected ? reader.readLine(lineRoot) : '';
    if (text === lastLine) return;
    lastLine = text;
    send(line(text, video.currentTime));
  }

  /** Finds the subtitle element again if it was never there or was replaced. */
  function watchLineRoot(): void {
    if (lineRoot?.isConnected) return;
    lineObserver.disconnect();
    lineRoot = reader.findLineRoot(document);
    if (lineRoot) lineObserver.observe(lineRoot, { childList: true, subtree: true, characterData: true });
    reportLine();
  }

  function unwatchLineRoot(): void {
    lineObserver.disconnect();
    lineRoot = null;
    lastLine = null;
  }

  // ------------------------------------------------------- debug builds

  /** What the browser and the page look like right now. Debug builds only. */
  function debug(event: DebugEvent, cause: DebugCause | null = null, note?: ProbeNote): void {
    if (!__DEBUG__) return;
    const inPip = document.pictureInPictureElement;
    send(
      debugFrame({
        event,
        cause,
        pip: !inPip ? 'none' : inPip === video ? 'ours' : 'other',
        videos: document.getElementsByTagName('video').length,
        hidden: document.visibilityState === 'hidden',
        width: pipWindow?.width ?? 0,
        height: pipWindow?.height ?? 0,
        ...note,
      }),
    );
  }

  /** Notes from the page-world probe (debug builds only), passed on as `page` events. */
  function onProbe(event: Event): void {
    const detail = (event as CustomEvent<unknown>).detail;
    if (typeof detail !== 'string') return;
    let note: Partial<ProbeNote>;
    try {
      note = JSON.parse(detail);
    } catch {
      return;
    }
    if (!(PROBE_WHATS as readonly unknown[]).includes(note.what)) return;
    debug('page', null, {
      what: note.what as ProbeNote['what'],
      ms: typeof note.ms === 'number' ? note.ms : null,
      during: note.during === true,
    });
  }

  /** While in picture-in-picture: a tick, and whether the size moved without a resize event. */
  function startDebugTicks(): void {
    if (!__DEBUG__) return;
    stopDebugTicks();
    debugSize = pipWindow ? `${pipWindow.width}x${pipWindow.height}` : '';
    debugTimer = setInterval(() => {
      if (!pipWindow) return;
      const size = `${pipWindow.width}x${pipWindow.height}`;
      debug(size === debugSize ? 'tick' : 'size-drift');
      debugSize = size;
    }, DEBUG_TICK_MS);
  }

  function stopDebugTicks(): void {
    if (debugTimer !== null) clearInterval(debugTimer);
    debugTimer = null;
  }

  // ------------------------------------------------- picture-in-picture

  function allowPictureInPicture(target: HTMLVideoElement): void {
    if (target.hasAttribute(DISABLE_ATTRIBUTE)) target.removeAttribute(DISABLE_ATTRIBUTE);
  }

  // The property reflects the attribute, so this sees both ways of setting it.
  const disableObserver = new MutationObserver(() => video && allowPictureInPicture(video));

  function onResize(): void {
    if (!pipWindow) return;
    send(pipOn(pipWindow.width, pipWindow.height));
    debug('resize');
    debugSize = `${pipWindow.width}x${pipWindow.height}`;
  }

  function onEnter(event: Event): void {
    const entered = (event as PictureInPictureEvent).pictureInPictureWindow;
    if (!entered) return;
    pipWindow?.removeEventListener('resize', onResize);
    pipWindow = entered;
    pipWindow.addEventListener('resize', onResize);
    send(pipOn(pipWindow.width, pipWindow.height));
    debug('enter');
    startDebugTicks();
    lastLine = null;
    lineRoot = null;
    watchLineRoot();
  }

  function onLeave(cause: DebugCause): void {
    if (!pipWindow) return;
    debug('leave', cause);
    stopDebugTicks();
    pipWindow.removeEventListener('resize', onResize);
    pipWindow = null;
    unwatchLineRoot();
    send(pipOff());
  }

  const onLeaveEvent = (): void => onLeave('leave-event');

  async function toggle(): Promise<ToggleResult> {
    sync();
    if (!video) return 'no-player';
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
        return 'left';
      }
      allowPictureInPicture(video);
      await video.requestPictureInPicture();
      return 'entered';
    } catch {
      return 'failed';
    }
  }

  // Lets the browser's automatic picture-in-picture (on tab switch) use this
  // video, in browsers that support the action. See the README.
  function setAutoPip(target: HTMLVideoElement | null): void {
    if (!__AUTO_PIP__) return;
    try {
      navigator.mediaSession.setActionHandler(
        PIP_ACTION,
        target &&
          (() => {
            allowPictureInPicture(target);
            target.requestPictureInPicture().catch(() => {});
          }),
      );
    } catch {
      // This browser doesn't know the action.
    }
  }

  // ---------------------------------------------------- player lifecycle

  function attach(target: HTMLVideoElement): void {
    video = target;
    allowPictureInPicture(target);
    disableObserver.observe(target, { attributes: true, attributeFilter: [DISABLE_ATTRIBUTE] });
    target.addEventListener('enterpictureinpicture', onEnter);
    target.addEventListener('leavepictureinpicture', onLeaveEvent);
    setAutoPip(target);
    openPort();
    debug('attach');
  }

  /** `keepSession`: leave the page's media session alone; a fresh copy of this script may own it now. */
  function detach(cause: DebugCause, keepSession = false): void {
    if (!video) return;
    onLeave(cause);
    disableObserver.disconnect();
    video.removeEventListener('enterpictureinpicture', onEnter);
    video.removeEventListener('leavepictureinpicture', onLeaveEvent);
    if (!keepSession) setAutoPip(null);
    video = null;
    closePort();
  }

  function sync(): void {
    if (stopped) return;
    const found = reader.isPlayerPage(location) ? reader.findVideo(document) : null;
    if (found !== video) {
      detach(found ? 'video-swapped' : 'no-player');
      if (found) attach(found);
    }
    if (pipWindow) watchLineRoot();
  }

  const pageObserver = new MutationObserver(sync);

  /** For good: the extension is gone, or a fresh copy of this script has taken over (`orphan`). */
  function stop(orphan = false): void {
    stopped = true;
    pageObserver.disconnect();
    detach('stopped', orphan);
  }

  if (__DEBUG__) document.addEventListener(PROBE_EVENT, onProbe);
  pageObserver.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('pagehide', () => detach('pagehide'));
  window.addEventListener('pageshow', sync);
  (globalThis as Record<string, unknown>)[TOGGLE_HOOK] = toggle;
  sync();
}
