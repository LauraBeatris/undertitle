// Checks the debug build (UNDERTITLE_DEBUG=1): that `debug` frames reach the
// app, and that the page-world probe reports the player's own calls. Same
// throwaway set-up as run.mjs: fake player, fake app, free ports.
//   npm run test:debug
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { FakeApp } from './fake-app.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const temp = mkdtempSync(join(tmpdir(), 'undertitle-debug-'));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findChromium() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  const bundled = chromium.executablePath();
  if (existsSync(bundled)) return bundled;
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

const app = new FakeApp();
await app.start();
const extension = join(temp, 'extension');
execFileSync(process.execPath, [join(root, 'build.mjs')], {
  env: {
    ...process.env,
    UNDERTITLE_OUT: extension,
    UNDERTITLE_APP_PORT: String(app.port),
    UNDERTITLE_MATCH: 'http://127.0.0.1/*',
    UNDERTITLE_DEBUG: '1',
  },
  stdio: ['ignore', 'ignore', 'inherit'],
});

const playerHtml = readFileSync(join(here, 'player.html'));
const site = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html' });
  response.end(playerHtml);
});
await new Promise((resolve) => site.listen(0, '127.0.0.1', resolve));

const browser = await chromium.launchPersistentContext(join(temp, 'profile'), {
  executablePath: findChromium(),
  headless: true,
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`, '--autoplay-policy=no-user-gesture-required'],
});

const frames = () => app.connections.flatMap((c) => c.frames);
const debugFrames = () => frames().filter((f) => f.type === 'debug');
const pageNotes = () => debugFrames().filter((f) => f.event === 'page').map((f) => f.what);
async function until(check, what, timeout = 10_000) {
  const deadline = Date.now() + timeout;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}.\nFrames: ${JSON.stringify(frames(), null, 1)}`);
    await sleep(25);
  }
}

try {
  const page = browser.pages()[0] ?? (await browser.newPage());
  await page.goto(`http://127.0.0.1:${site.address().port}/watch/1`);
  await until(() => frames().some((f) => f.type === 'hello'), 'hello');

  // The player itself enters picture-in-picture, pauses the video, then exits.
  await page.evaluate(() => document.querySelector('video').requestPictureInPicture());
  await until(() => debugFrames().some((f) => f.event === 'enter' && f.pip === 'ours'), 'debug enter');
  await page.evaluate(() => document.querySelector('video').pause());
  await page.evaluate(() => document.exitPictureInPicture());
  await until(() => debugFrames().some((f) => f.event === 'leave'), 'debug leave');
  await until(() => pageNotes().includes('video-leave-pip'), 'probe: leave event');

  const notes = pageNotes();
  for (const expected of ['page-request-pip', 'page-pause-pip-video', 'video-pause', 'page-exit-pip', 'video-leave-pip']) {
    assert.ok(notes.includes(expected), `probe saw ${expected}; saw ${notes.join(', ')}`);
  }
  assert.ok(notes.indexOf('page-exit-pip') < notes.indexOf('video-leave-pip'), 'the call comes before the event');
  const leave = debugFrames().find((f) => f.event === 'leave');
  assert.deepEqual([leave.cause, leave.pip], ['leave-event', 'none']);
  assert.ok(debugFrames().every((f) => f.ms === null && f.during === false), 'tab never hidden here');

  // Nothing about the page rides along: every debug frame has exactly these keys.
  const keys = 'type,event,cause,pip,videos,hidden,width,height,what,ms,during';
  for (const f of debugFrames()) assert.equal(Object.keys(f).join(','), keys);

  console.log(`Debug build test passed (${debugFrames().length} debug frames; probe saw: ${[...new Set(notes)].join(', ')}).`);
} finally {
  await browser.close();
  site.close();
  await app.stop?.();
  rmSync(temp, { recursive: true, force: true });
}
