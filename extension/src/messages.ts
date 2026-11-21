// Names shared by the service worker and the content script.

/** Port a player tab keeps open to the service worker while it has a player. */
export const PORT_NAME = 'player';

/** Global the content script installs in its world for the toolbar button. */
export const TOGGLE_HOOK = '__undertitleTogglePictureInPicture';

export type ToggleResult = 'entered' | 'left' | 'no-player' | 'failed';

// ------------------------------------------------------------ debug builds

/** DOM event the page-world probe uses to reach the content script. */
export const PROBE_EVENT = '__undertitleProbe';

/** What the probe saw. Fixed names only. `session-*`: the browser called the page's media session handler (a button on the floating window, a media key). */
export const PROBE_WHATS = [
  'hidden',
  'visible',
  'page-exit-pip',
  'page-request-pip',
  'page-pause-pip-video',
  'page-pause-video',
  'page-set-auto-pip',
  'session-play',
  'session-pause',
  'session-stop',
  'video-pause',
  'video-emptied',
  'video-abort',
  'video-ended',
  'video-loadstart',
  'video-leave-pip',
  'video-enter-pip',
] as const;
export type ProbeWhat = (typeof PROBE_WHATS)[number];

/** `ms`: since the tab was hidden, or null while it's visible. `during`: inside the page's visibilitychange handlers. */
export type ProbeNote = { what: ProbeWhat; ms: number | null; during: boolean };
