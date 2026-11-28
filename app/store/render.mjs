// Renders the Mac App Store screenshots into this folder, at 2880×1800 (16:10, the largest size
// App Store Connect takes for a Mac app), flattened to RGB with no alpha channel, as it requires.
//
// Each shot is stage.html laid out around real captures of the app (capture/raw/, made by
// capture.sh), so the windows are the app's own and the picture is the invented show "Night Train".
//
//   node app/store/render.mjs              all five
//   node app/store/render.mjs hero         one (hero, follows, setup, menu, private)
//
// Needs playwright-core (borrowed from extension/node_modules: run `npm --prefix extension ci`
// once), a Chromium (CHROMIUM_PATH, or Playwright's), ffmpeg, and the network for the site's
// fonts from Google Fonts.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(OUT, '../../extension/package.json'));
const { chromium } = require('playwright-core');

// The order App Store Connect shows them in, and the files they become.
const SHOTS = [
  ['hero', 'screenshot-1-floating.png'],
  ['follows', 'screenshot-2-follows.png'],
  ['setup', 'screenshot-3-setup.png'],
  ['menu', 'screenshot-4-menu.png'],
  ['private', 'screenshot-5-private.png'],
];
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

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--allow-file-access-from-files', '--force-color-profile=srgb'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.error('page error:', e.message));

for (const [shot, file] of SHOTS) {
  if (only && only !== shot) continue;
  await page.goto(`file://${OUT}/stage.html?shot=${shot}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.ready);
  const tmp = join(OUT, `.${file}`);
  await page.screenshot({ path: tmp });
  // App Store Connect refuses images with an alpha channel: flatten to plain RGB.
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', tmp, '-pix_fmt', 'rgb24', join(OUT, file)]);
  rmSync(tmp);
  console.log(`rendered ${file}`);
}
await browser.close();
