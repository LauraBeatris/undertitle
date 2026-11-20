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

import { PORT_NAME, TOGGLE_HOOK, type ToggleResult } from './messages.ts';
import { line, pipOff, pipOn, type TabFrame } from './protocol.ts';
import type { SubtitleReader } from './readers/reader.ts';

const DISABLE_ATTRIBUTE = 'disablepictureinpicture';
const PIP_ACTION = 'enterpictureinpicture' as MediaSessionAction;

export function runPlayerContent(reader: SubtitleReader): void {
  let stopped = false;
  let video: HTMLVideoElement | null = null;
  let port: chrome.runtime.Port | null = null;
  let portOpenedAt = 0;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  let pipWindow: PictureInPictureWindow | null = null;
  let lineRoot: HTMLElement | null = null;
  let lastLine: string | null = null;

  // ------------------------------------------------------------------ port

  function send(frame: TabFrame): void {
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

  function openPort(): void {
    reconnectTimer = null;
    if (port || !video || stopped) return;
    try {
      port = chrome.runtime.connect({ name: PORT_NAME });
    } catch {
      // The extension was reloaded or removed; this script is orphaned.
      stop();
      return;
    }
    portOpenedAt = Date.now();
    port.onDisconnect.addListener(() => {
      port = null;
      if (!video || stopped) return;
      // The service worker was stopped. Reconnecting starts it again; pause
      // first if the last port died young, so a broken worker can't spin.
      const delay = Date.now() - portOpenedAt < 1000 ? 1000 : 0;
      reconnectTimer = setTimeout(openPort, delay);
    });
    sendState();
  }

  function closePort(): void {
    if (reconnectTimer !== null) clearTimeout(reconnectTimer);
    reconnectTimer = null;
    port?.disconnect();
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

  // ------------------------------------------------- picture-in-picture

  function allowPictureInPicture(target: HTMLVideoElement): void {
    if (target.hasAttribute(DISABLE_ATTRIBUTE)) target.removeAttribute(DISABLE_ATTRIBUTE);
  }

  // The property reflects the attribute, so this sees both ways of setting it.
  const disableObserver = new MutationObserver(() => video && allowPictureInPicture(video));

  function onResize(): void {
    if (pipWindow) send(pipOn(pipWindow.width, pipWindow.height));
  }

  function onEnter(event: Event): void {
    const entered = (event as PictureInPictureEvent).pictureInPictureWindow;
    if (!entered) return;
    pipWindow?.removeEventListener('resize', onResize);
    pipWindow = entered;
    pipWindow.addEventListener('resize', onResize);
    send(pipOn(pipWindow.width, pipWindow.height));
    lastLine = null;
    lineRoot = null;
    watchLineRoot();
  }

  function onLeave(): void {
    if (!pipWindow) return;
    pipWindow.removeEventListener('resize', onResize);
    pipWindow = null;
    unwatchLineRoot();
    send(pipOff());
  }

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
    target.addEventListener('leavepictureinpicture', onLeave);
    setAutoPip(target);
    openPort();
  }

  function detach(): void {
    if (!video) return;
    onLeave();
    disableObserver.disconnect();
    video.removeEventListener('enterpictureinpicture', onEnter);
    video.removeEventListener('leavepictureinpicture', onLeave);
    setAutoPip(null);
    video = null;
    closePort();
  }

  function sync(): void {
    if (stopped) return;
    const found = reader.isPlayerPage(location) ? reader.findVideo(document) : null;
    if (found !== video) {
      detach();
      if (found) attach(found);
    }
    if (pipWindow) watchLineRoot();
  }

  const pageObserver = new MutationObserver(sync);

  function stop(): void {
    stopped = true;
    pageObserver.disconnect();
    detach();
  }

  pageObserver.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('pagehide', detach);
  window.addEventListener('pageshow', sync);
  (globalThis as Record<string, unknown>)[TOGGLE_HOOK] = toggle;
  sync();
}
