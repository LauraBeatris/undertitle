// End-to-end test. Loads the built extension into a throwaway Chromium
// profile, points it at a fake player page and a fake app (both on loopback,
// on free ports), and checks the exact frames the app receives.
//
// It never touches the real player, the real app's port or a real browser
// profile. Run with `npm run test:e2e`.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { FakeApp } from './fake-app.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const temp = mkdtempSync(join(tmpdir(), 'undertitle-e2e-'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const bundled = chromium.executablePath();
  if (existsSync(bundled)) return bundled;
  // Any Chromium that Playwright downloaded earlier will do.
  const cache = join(homedir(), 'Library/Caches/ms-playwright');
  const builds = existsSync(cache) ? readdirSync(cache).filter((name) => /^chromium-\d+$/.test(name)).sort().reverse() : [];
  for (const build of builds) {
    for (const arch of ['chrome-mac-arm64', 'chrome-mac-x64', 'chrome-mac']) {
      const exe = join(cache, build, arch, 'Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
      if (existsSync(exe)) return exe;
    }
  }
  throw new Error('No Chromium found. Run `npx playwright-core install chromium`, or set CHROMIUM_PATH.');
}

// ------------------------------------------------------------------ set-up

const app = new FakeApp();
await app.start();

const extension = join(temp, 'extension');
execFileSync(process.execPath, [join(root, 'build.mjs')], {
  env: { ...process.env, UNDERTITLE_OUT: extension, UNDERTITLE_APP_PORT: String(app.port), UNDERTITLE_MATCH: 'http://127.0.0.1/*' },
  stdio: ['ignore', 'ignore', 'inherit'],
});

const playerHtml = readFileSync(join(here, 'player.html'));
const site = createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'text/html' });
  response.end(request.url.startsWith('/watch') ? playerHtml : '<!doctype html><title>Browse</title><p>Nothing playing.</p>');
});
await new Promise((resolve) => site.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${site.address().port}`;

// The extension is loaded through the DevTools protocol, not --load-extension.
// Since Chrome 157, an extension loaded from the command line is gone for good
// after a reload, so the update below couldn't be simulated that way.
// Playwright passes --disable-extensions unless told not to.
const browser = await chromium.launchPersistentContext(join(temp, 'profile'), {
  executablePath: findChromium(),
  headless: true,
  ignoreDefaultArgs: ['--disable-extensions'],
  args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-extension-debugging'],
});

/** Loads the unpacked extension, or loads it again over itself (an update). */
async function loadExtension() {
  const cdp = await browser.browser().newBrowserCDPSession();
  const { id } = await cdp.send('Extensions.loadUnpacked', { path: extension });
  await cdp.detach();
  return id;
}
const extensionId = await loadExtension();

// ----------------------------------------------------------------- helpers

const worker = () => browser.serviceWorkers()[0] ?? browser.waitForEvent('serviceworker');
const page = browser.pages()[0] ?? (await browser.newPage());
const player = (script) => page.evaluate(script);
const inPip = () => player('!!document.pictureInPictureElement');

let clickedWith = '';
/** Presses the extension's toolbar button on the player tab. */
async function clickToolbarButton() {
  try {
    const cdp = await browser.browser().newBrowserCDPSession();
    const { targetInfos } = await cdp.send('Target.getTargets', { filter: [{ type: 'tab' }] });
    const tabs = targetInfos.filter((target) => target.type === 'tab');
    assert.equal(tabs.length, 1, 'one tab is open');
    await cdp.send('Extensions.triggerAction', { id: extensionId, targetId: tabs[0].targetId });
    await cdp.detach();
    clickedWith = 'a real toolbar click (DevTools protocol)';
  } catch (error) {
    // Older Chromium: fire the click event by hand. This checks the wiring
    // but not that the click's user activation reaches the page.
    await (await worker()).evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true });
      chrome.action.onClicked.dispatch(tab);
    });
    clickedWith = `a dispatched click event (${String(error).split('\n')[0].slice(0, 120)})`;
  }
}

async function until(check, what, timeout = 10_000) {
  const deadline = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}.\nConnections: ${JSON.stringify(app.connections, null, 1)}`);
    await sleep(25);
  }
}

// Sizes and media times vary run to run: check their shape, then mask them.
function masked(frame) {
  const copy = { ...frame };
  if (copy.type === 'pip' && copy.active) {
    assert.ok(Number.isInteger(copy.width) && copy.width > 0 && Number.isInteger(copy.height) && copy.height > 0, 'pip size');
    copy.width = 'W';
    copy.height = 'H';
  }
  if (copy.type === 'line') {
    assert.ok(typeof copy.t === 'number' && copy.t >= 0, 'line time');
    copy.t = 'T';
  }
  return copy;
}

const framesOf = (index) => (app.connections[index]?.frames ?? []).filter((frame) => frame.type !== 'ping').map(masked);

/** Waits until connection `index` has received exactly `expected`, and nothing more shortly after. */
async function expectFrames(index, expected, step) {
  await until(() => framesOf(index).length >= expected.length, `${expected.length} frames on connection ${index} (${step})`);
  await sleep(250);
  assert.deepEqual(framesOf(index), expected, step);
  console.log(`✔ ${step}`);
}

const VERSION = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8')).version;
const HELLO = { type: 'hello', protocol: 1, extension: VERSION };
const PIP = { type: 'pip', active: true, width: 'W', height: 'H' };
const PIP_OFF = { type: 'pip', active: false };
const line = (text) => ({ type: 'line', text, t: 'T' });

// -------------------------------------------------------------------- test

let failed = false;
try {
  await page.goto(`${base}/browse`);
  await sleep(700);
  assert.equal(app.connections.length, 0);
  console.log('✔ no connection while no player is open');

  await page.goto(`${base}/watch/1`);
  await expectFrames(0, [HELLO], 'a player tab connects and says hello');

  assert.equal(await player('document.querySelector("video").disablePictureInPicture'), false);
  await player('fakePlayer.disablePictureInPicture()');
  await until(() => player('!document.querySelector("video").disablePictureInPicture'), 'picture-in-picture to be allowed again');
  console.log('✔ disablePictureInPicture is cleared, and cleared again when the player sets it back');

  await player('fakePlayer.show(["Already showing."])');
  await expectFrames(0, [HELLO], 'no line leaves the tab before picture-in-picture');

  await clickToolbarButton();
  await until(inPip, 'picture-in-picture');
  const first = [HELLO, PIP, line('Already showing.')];
  await expectFrames(0, first, `entering picture-in-picture with ${clickedWith} sends pip, then the current line`);

  await player('fakePlayer.show(["Hello."])');
  await player('fakePlayer.show(["- Who is it?", "- It’s me."])');
  await player('fakePlayer.clear()');
  await player('fakePlayer.show(["  Again.  "])');
  first.push(line('Hello.'), line('- Who is it?\n- It’s me.'), line(''), line('Again.'));
  await expectFrames(0, first, 'lines, a two-row line and a clear arrive in order');

  await clickToolbarButton();
  await until(async () => !(await inPip()), 'picture-in-picture to end');
  first.push(PIP_OFF);
  await expectFrames(0, first, 'leaving picture-in-picture sends pip false');

  await player('fakePlayer.show(["After."])');
  await expectFrames(0, first, 'no line leaves the tab after picture-in-picture');

  await clickToolbarButton();
  await until(inPip, 'picture-in-picture');
  await player('fakePlayer.show(["Still here."])');
  first.push(PIP, line('After.'), line('Still here.'));
  await expectFrames(0, first, 'picture-in-picture can be entered again');

  await app.stop();
  await until(() => !app.connections[0].open, 'the first connection to drop');
  await player('fakePlayer.show(["While you were away."])');
  await sleep(1200);
  await app.start();
  await expectFrames(1, [HELLO, PIP, line('While you were away.')], 'after the app restarts mid picture-in-picture: hello, pip, the current line');

  const cdp = await browser.newCDPSession(page);
  await cdp.send('ServiceWorker.enable');
  await cdp.send('ServiceWorker.stopAllWorkers');
  await expectFrames(2, [HELLO, PIP, line('While you were away.')], 'after the service worker is stopped mid picture-in-picture: reconnects and resends');
  assert.equal(app.connections[1].open, false);

  await player('fakePlayer.show(["Back."])');
  await expectFrames(2, [HELLO, PIP, line('While you were away.'), line('Back.')], 'lines keep flowing through the restarted service worker');

  await page.goto(`${base}/browse`);
  await expectFrames(2, [HELLO, PIP, line('While you were away.'), line('Back.'), PIP_OFF], 'navigating away mid picture-in-picture sends pip false');
  await until(() => !app.connections[2].open, 'the connection to close');
  await sleep(700);
  assert.equal(app.connections.length, 3);
  console.log('✔ the connection closes once no player tab is left, and stays closed');

  // An update while a player tab is open: the copy of the
  // content script already in the tab loses the extension. The new service
  // worker must put a fresh copy in, and the old one must go quietly.
  const errors = [];
  const pageCdp = await browser.newCDPSession(page);
  pageCdp.on('Runtime.exceptionThrown', ({ exceptionDetails }) =>
    errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text),
  );
  await pageCdp.send('Runtime.enable');
  await page.goto(`${base}/watch/1`);
  await expectFrames(3, [HELLO], 'the player tab connects again');
  await clickToolbarButton();
  await until(inPip, 'picture-in-picture');
  await player('fakePlayer.show(["Before the update."])');
  await expectFrames(3, [HELLO, PIP, line(''), line('Before the update.')], 'in picture-in-picture before the update');

  // The update: a higher version in the same folder, loaded over the old one,
  // as the store would. The code is the same build, so hello still carries
  // the version it was built with.
  const manifestPath = join(extension, 'manifest.json');
  const built = JSON.parse(readFileSync(manifestPath, 'utf8'));
  writeFileSync(manifestPath, JSON.stringify({ ...built, version: `${built.version}.1` }, null, 2));
  assert.equal(await loadExtension(), extensionId, 'the update keeps the extension id');
  await until(() => !app.connections[3].open, 'the old connection to drop with the old service worker');
  await expectFrames(4, [HELLO], 'after an update, the open player tab reconnects without a reload');
  await sleep(1500); // the old copy's reconnect attempt happens in here
  assert.deepEqual(errors, [], 'no uncaught errors from the old copy');
  console.log('✔ the old copy of the content script goes quietly');

  // The new copy can't learn the size of a window that was open before it
  // arrived (see Known gaps), so it speaks from the next picture-in-picture on.
  await clickToolbarButton();
  await until(async () => !(await inPip()), 'picture-in-picture to end');
  await clickToolbarButton();
  await until(inPip, 'picture-in-picture');
  await expectFrames(4, [HELLO, PIP, line('Before the update.')], 'the new copy reports the next picture-in-picture');
  await player('fakePlayer.show(["After the update."])');
  await expectFrames(4, [HELLO, PIP, line('Before the update.'), line('After the update.')], 'lines flow after the update');

  assert.deepEqual(app.rejected, [], 'every connection carried a chrome-extension:// origin');
  for (const connection of app.connections) {
    const times = connection.frames.filter((frame) => frame.type === 'line').map((frame) => frame.t);
    assert.deepEqual(times, [...times].sort((a, b) => a - b), 'media time never goes backwards');
  }
  console.log('\nEnd-to-end test passed (fake player, fake app).');
} catch (error) {
  failed = true;
  console.error(`\n✖ ${error.stack ?? error}`);
} finally {
  await browser.close().catch(() => {});
  site.close();
  await app.stop();
  rmSync(temp, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
