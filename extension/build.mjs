// Builds the unpacked extension into dist/ (or UNDERTITLE_OUT).
//
// Test-only overrides, used by test/e2e/run.mjs so the real app's port and
// the real player are never touched:
//   UNDERTITLE_OUT      output folder
//   UNDERTITLE_APP_PORT port of the fake app
//   UNDERTITLE_MATCH    match pattern of the fake player page
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.UNDERTITLE_OUT || join(root, 'dist'));
const port = Number(process.env.UNDERTITLE_APP_PORT || 38917);
const match = process.env.UNDERTITLE_MATCH;

const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
if (match) {
  manifest.host_permissions = [match];
  for (const script of manifest.content_scripts) script.matches = [match];
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: { background: join(root, 'src/background.ts'), content: join(root, 'src/content.ts') },
  outdir: out,
  bundle: true,
  format: 'iife',
  target: 'chrome116',
  define: {
    __APP_URL__: JSON.stringify(`ws://127.0.0.1:${port}`),
    __EXTENSION_VERSION__: JSON.stringify(manifest.version),
  },
  logLevel: 'warning',
});

writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
cpSync(join(root, 'icons'), join(out, 'icons'), { recursive: true });
console.log(`Built Undertitle ${manifest.version} into ${out}`);
