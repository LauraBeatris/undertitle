// Service worker. Owns the socket (through Relay), relays frames from player
// tabs, toggles picture-in-picture from the toolbar button, and shows whether
// the Mac app is reachable.
//
// Nothing here is persisted. The browser may stop this worker at any time;
// when it does, every player tab's port disconnects, the content script
// reconnects (which starts the worker again) and resends its state.

import { PORT_NAME, TOGGLE_HOOK, type ToggleResult } from './messages.ts';
import { Relay, type RelayState } from './relay.ts';

const relay = new Relay({
  url: __APP_URL__,
  extensionVersion: __EXTENSION_VERSION__,
  createSocket: (url) => new WebSocket(url),
  onState: render,
  debug: __DEBUG__,
});

let nextPortId = 1;

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== PORT_NAME) return;
  const id = nextPortId++;
  relay.addTab(id);
  port.onMessage.addListener((message) => relay.tabFrame(id, message));
  port.onDisconnect.addListener(() => relay.removeTab(id));
});

// After an install or an update, player tabs that were already open have no
// working content script: the browser only adds it to pages loaded from now
// on, and a copy left from before an update is cut off from the extension. Put
// a fresh copy in each open player tab, so it works without a reload.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install' || reason === 'update') void injectIntoOpenTabs();
});

async function injectIntoOpenTabs(): Promise<void> {
  type Script = { matches?: string[]; js?: string[]; world?: string };
  for (const script of (chrome.runtime.getManifest().content_scripts ?? []) as Script[]) {
    if (!script.matches?.length || !script.js?.length) continue;
    const tabs = await chrome.tabs.query({ url: script.matches }).catch(() => []);
    for (const tab of tabs) {
      if (tab.id === undefined || tab.discarded) continue;
      chrome.scripting
        .executeScript({
          target: { tabId: tab.id },
          files: script.js,
          world: script.world === 'MAIN' ? 'MAIN' : 'ISOLATED',
        })
        .catch(() => {
          // The tab closed or navigated meanwhile; its next page gets the script anyway.
        });
    }
  }
}

// The toolbar button and the keyboard command (which triggers the button)
// both land here, carrying the user activation picture-in-picture needs.
chrome.action.onClicked.addListener((tab) => {
  if (tab.id === undefined) return;
  chrome.scripting
    .executeScript({ target: { tabId: tab.id }, func: toggleInPage, args: [TOGGLE_HOOK] })
    .catch(() => {
      // Not a player page: the extension has no access there. Nothing to do.
    });
});

// Runs in the content script's world, where the hook lives. Self-contained.
function toggleInPage(hook: string): Promise<ToggleResult> | ToggleResult {
  const toggle = (globalThis as Record<string, unknown>)[hook];
  return typeof toggle === 'function' ? (toggle as () => Promise<ToggleResult>)() : 'no-player';
}

function render(state: RelayState): void {
  const { status, app } = state;
  if (status === 'unreachable') {
    void chrome.action.setBadgeBackgroundColor({ color: '#B45309' });
    void chrome.action.setBadgeText({ text: '!' });
    void chrome.action.setTitle({ title: "Undertitle can't reach the Mac app. Is it running?" });
  } else if (status === 'connected') {
    void chrome.action.setBadgeText({ text: '' });
    void chrome.action.setTitle({
      title: `Undertitle is connected to the Mac app${app ? ` (${app})` : ''}. Click for picture-in-picture.`,
    });
  } else if (status === 'idle') {
    void chrome.action.setBadgeText({ text: '' });
    void chrome.action.setTitle({ title: 'Undertitle: open a video, then click for picture-in-picture.' });
  }
  // 'connecting' resolves within moments on loopback; leaving the badge as it
  // is avoids a flicker each time this worker restarts.
}

render(relay.getState());
