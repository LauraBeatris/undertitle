// Builds the unpacked extension into dist/ (or UNDERTITLE_OUT).
//
// Test-only overrides, used by test/e2e/run.mjs so the real app's port and
// the real player are never touched:
//   UNDERTITLE_OUT      output folder
//   UNDERTITLE_APP_PORT port of the fake app
//   UNDERTITLE_MATCH    match pattern of the fake player page
//
// Hand tests only:
//   UNDERTITLE_DEBUG=1  also send `debug` frames (see src/protocol.ts). Never
//                       for a release; the real app ignores them.
//   UNDERTITLE_NO_AUTO_PIP=1  don't register the automatic picture-in-picture
//                       handler, to tell its effects apart in a hand test.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.UNDERTITLE_OUT || join(root, 'dist'));
const port = Number(process.env.UNDERTITLE_APP_PORT || 38917);
const match = process.env.UNDERTITLE_MATCH;
const debug = process.env.UNDERTITLE_DEBUG === '1';
const autoPip = process.env.UNDERTITLE_NO_AUTO_PIP !== '1';

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
if (match) {
  manifest.host_permissions = [match];
  for (const script of manifest.content_scripts) script.matches = [match];
}

// Debug builds also run the probe in the page's own world (src/page-probe.ts).
if (debug) {
  manifest.content_scripts.push({
    matches: manifest.content_scripts[0].matches,
    js: ['page-probe.js'],
    run_at: 'document_start',
    world: 'MAIN',
  });
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: {
    background: join(root, 'src/background.ts'),
    content: join(root, 'src/content.ts'),
    ...(debug ? { 'page-probe': join(root, 'src/page-probe.ts') } : {}),
  },
  outdir: out,
  bundle: true,
  format: 'iife',
  target: 'chrome116',
  define: {
    __APP_URL__: JSON.stringify(`ws://127.0.0.1:${port}`),
    __EXTENSION_VERSION__: JSON.stringify(manifest.version),
    __DEBUG__: JSON.stringify(debug),
    __AUTO_PIP__: JSON.stringify(autoPip),
  },
  logLevel: 'warning',
});

writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
cpSync(join(root, 'icons'), join(out, 'icons'), { recursive: true });
console.log(`Built Undertitle ${manifest.version}${debug ? ' (debug frames on)' : ''}${autoPip ? '' : ' (automatic picture-in-picture off)'} into ${out}`);
