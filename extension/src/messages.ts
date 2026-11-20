// Names shared by the service worker and the content script.

/** Port a player tab keeps open to the service worker while it has a player. */
export const PORT_NAME = 'player';

/** Global the content script installs in its world for the toolbar button. */
export const TOGGLE_HOOK = '__undertitleTogglePictureInPicture';

export type ToggleResult = 'entered' | 'left' | 'no-player' | 'failed';
