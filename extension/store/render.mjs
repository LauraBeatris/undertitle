// Renders the Chrome Web Store images into this folder: three screenshots
// (1280×800) and the small promo tile (440×280). They are restaged from the
// site's own sections, so they look like the site, show only the invented show
// "Night Train", and change when it does.
//
// Needs the site's dev server:
//   npm --prefix site run dev -- --port 3217
// Then, from extension/:
//   node store/render.mjs            all four
//   node store/render.mjs floating   one (floating, how, private, tile)
// SITE_URL points it elsewhere; CHROMIUM_PATH picks the browser.
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const OUT = dirname(fileURLToPath(import.meta.url));
const SITE = process.env.SITE_URL || 'http://localhost:3217/';
const only = process.argv[2];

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

const browser = await chromium.launch({ executablePath: findChromium() });

const CSS = `
  nextjs-portal, .menubar, .cta-strip, #site-footer { display: none !important; }
  #shot { position: fixed; inset: 0; z-index: 2147483000; background: var(--bg); overflow: hidden;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 34px; }
  #shot .shot-head { text-align: center; }
  #shot .shot-head h1 { font: 500 46px/1.06 var(--f-display); letter-spacing: -.03em; margin: 0; color: var(--ink); }
  #shot .shot-head p { font: 400 21px/1.4 var(--f-display); letter-spacing: -.01em; margin: 10px 0 0; color: var(--muted); }
  #shot .shot-body { position: relative; }
`;

async function open(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto(SITE, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: CSS });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** Moves `selector` into a full-viewport stage under a headline, scaled to fit what's left. */
async function stage(page, { selector, title, sub, width, maxHeight }) {
  await page.evaluate(({ selector, title, sub, width, maxHeight }) => {
    const shot = document.createElement('div');
    shot.id = 'shot';
    shot.innerHTML = `<div class="shot-head"><h1></h1>${sub ? '<p></p>' : ''}</div><div class="shot-body"></div>`;
    shot.querySelector('h1').textContent = title;
    if (sub) shot.querySelector('p').textContent = sub;
    document.body.append(shot);
    const body = shot.querySelector('.shot-body');
    const node = document.querySelector(selector);
    body.append(node);
    node.style.width = `${width}px`;
    node.style.margin = '0';
    const h = node.getBoundingClientRect().height;
    if (h > maxHeight) node.style.zoom = String(maxHeight / h);
    window.dispatchEvent(new Event('resize'));
  }, { selector, title, sub, width, maxHeight });
}

const shots = {
  async floating() {
    const page = await open(1280, 800);
    await page.getByRole('tab', { name: /Mail/ }).click();
    await page.waitForTimeout(1500);
    await page.addStyleTag({ content: '.stage .hint { display: none !important; } .stage-wrap { padding: 0 !important; }' });
    await stage(page, {
      selector: '.stage-wrap',
      title: 'Subtitles that stay with the picture.',
      sub: 'Pop a video out, and each line follows it onto a glass strip.',
      width: 960,
      maxHeight: 600,
    });
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/screenshot-1-floating.png` });
  },

  async how() {
    const page = await open(1280, 800);
    // Show the second step's picture (extension → app over localhost), whatever step is active.
    await page.addStyleTag({ content: `
      #shot .viz-panel { position: relative !important; top: 0 !important; }
      #shot .viz { opacity: 0 !important; transform: none !important; }
      #shot .viz:nth-child(2) { opacity: 1 !important; }
      #shot .viz:nth-child(2) * { animation-play-state: running !important; }` });
    await stage(page, {
      selector: '.viz-panel',
      title: 'The extension hands each line to the app.',
      sub: 'Over a local connection that never leaves your Mac.',
      width: 720,
      maxHeight: 580,
    });
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${OUT}/screenshot-2-how.png` });
  },

  async private() {
    const page = await open(1280, 800);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await stage(page, {
      selector: '#private .log',
      title: 'Nothing leaves your Mac.',
      sub: 'This is everything the extension sends, as it sends it.',
      width: 820,
      maxHeight: 560,
    });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: `${OUT}/screenshot-3-private.png` });
  },

  async tile() {
    const page = await open(440, 280);
    await page.evaluate(() => {
      const shot = document.createElement('div');
      shot.id = 'shot';
      shot.style.cssText = 'padding:0;gap:0;background:#0b0b0c';
      const film = document.querySelector('#details .film').cloneNode(true);
      film.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border-radius:0';
      film.querySelectorAll('.strip, .pagesub').forEach((el) => el.remove());
      const strip = document.createElement('div');
      strip.className = 'strip';
      strip.textContent = 'undertitle';
      strip.style.cssText = 'font-size:44px;letter-spacing:-.02em;bottom:16%;opacity:1;padding:.22em .7em .3em';
      shot.append(film, strip);
      document.body.append(shot);
    });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/promo-tile.png` });
  },
};

for (const [name, run] of Object.entries(shots)) {
  if (only && only !== name) continue;
  await run();
  console.log(`rendered ${name}`);
}
await browser.close();
