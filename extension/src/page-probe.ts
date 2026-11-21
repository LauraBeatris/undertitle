// Debug builds only (UNDERTITLE_DEBUG=1); a release has no such file.
//
// Runs in the page's own world, before the player's scripts, because the
// content script's isolated world can't see the player's own calls. It notes
// what the page does to its video around the tab being hidden: calls to exit
// or enter picture-in-picture, pauses, and the video's own lifecycle events.
// Each note is a fixed name and a timing, handed to the content script as a
// DOM event; this script sends nothing anywhere itself.

import { PROBE_EVENT, type ProbeNote, type ProbeWhat } from './messages.ts';

let hiddenAt: number | null = document.visibilityState === 'hidden' ? performance.now() : null;
/** True while the page's own visibilitychange listeners run. */
let inVisibilityHandlers = false;

function note(what: ProbeWhat): void {
  const detail: ProbeNote = {
    what,
    ms: hiddenAt === null ? null : Math.round(performance.now() - hiddenAt),
    during: inVisibilityHandlers,
  };
  // A string, because objects don't cross from the page's world to the content script's.
  document.dispatchEvent(new CustomEvent(PROBE_EVENT, { detail: JSON.stringify(detail) }));
}

// visibilitychange bubbles from document to window: the capturing listener on
// window runs before any of the page's, the bubbling one after them all.
window.addEventListener(
  'visibilitychange',
  () => {
    hiddenAt = document.visibilityState === 'hidden' ? performance.now() : null;
    note(hiddenAt === null ? 'visible' : 'hidden');
    inVisibilityHandlers = true;
    setTimeout(() => (inVisibilityHandlers = false), 0); // in case the page stops propagation
  },
  true,
);
window.addEventListener('visibilitychange', () => (inVisibilityHandlers = false));

function wrap<T extends object>(target: T, name: keyof T, what: (self: unknown, args: unknown[]) => ProbeWhat | null): void {
  const original = target[name];
  if (typeof original !== 'function') return;
  Object.defineProperty(target, name, {
    configurable: true,
    writable: true,
    value: function (this: unknown, ...args: unknown[]) {
      const which = what(this, args);
      if (which) note(which);
      return (original as (...a: unknown[]) => unknown).apply(this, args);
    },
  });
}

wrap(Document.prototype, 'exitPictureInPicture', () => 'page-exit-pip');
wrap(HTMLVideoElement.prototype, 'requestPictureInPicture', () => 'page-request-pip');
wrap(HTMLMediaElement.prototype, 'pause', (self) =>
  self === document.pictureInPictureElement ? 'page-pause-pip-video' : self instanceof HTMLVideoElement ? 'page-pause-video' : null,
);
// The page's media session handlers: noting when the browser calls them tells
// a press on the floating window's buttons apart from the page acting alone.
const SESSION_ACTIONS: Record<string, ProbeWhat> = { play: 'session-play', pause: 'session-pause', stop: 'session-stop' };
if ('mediaSession' in navigator) {
  const original = MediaSession.prototype.setActionHandler;
  Object.defineProperty(MediaSession.prototype, 'setActionHandler', {
    configurable: true,
    writable: true,
    value: function (this: MediaSession, action: MediaSessionAction, handler: MediaSessionActionHandler | null) {
      if ((action as string) === 'enterpictureinpicture') note('page-set-auto-pip');
      const what = SESSION_ACTIONS[action];
      const wrapped =
        what && handler
          ? function (this: unknown, details: MediaSessionActionDetails) {
              note(what);
              return handler.call(this, details);
            }
          : handler;
      return original.call(this, action, wrapped);
    },
  });
}

// The video's own events, seen on their way down to it.
const VIDEO_EVENTS: Record<string, ProbeWhat> = {
  pause: 'video-pause',
  emptied: 'video-emptied',
  abort: 'video-abort',
  ended: 'video-ended',
  loadstart: 'video-loadstart',
  leavepictureinpicture: 'video-leave-pip',
  enterpictureinpicture: 'video-enter-pip',
};
for (const [type, what] of Object.entries(VIDEO_EVENTS)) {
  document.addEventListener(type, (event) => event.target instanceof HTMLVideoElement && note(what), true);
}
