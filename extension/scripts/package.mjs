// Zips a release build of dist/ into release/undertitle-<version>.zip, the file
// the Chrome Web Store takes. Run it through `npm run package`, which builds
// first. Refuses a debug or test build, so neither can be uploaded by mistake.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');
const manifest = JSON.parse(readFileSync(join(dist, 'manifest.json'), 'utf8'));
const source = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));

const problems = [];
if (existsSync(join(dist, 'page-probe.js'))) problems.push('dist/ is a debug build (page-probe.js is in it)');
if (JSON.stringify(manifest.host_permissions) !== JSON.stringify(source.host_permissions))
  problems.push('dist/ was built with a test match pattern');
if (!readFileSync(join(dist, 'background.js'), 'utf8').includes('ws://127.0.0.1:38917'))
  problems.push("dist/ doesn't talk to the app's real port");
if (problems.length) {
  console.error(`Not packaging:\n- ${problems.join('\n- ')}\nRun \`npm run package\` with no UNDERTITLE_* variables set.`);
  process.exit(1);
}

const out = join(root, 'release');
mkdirSync(out, { recursive: true });
const zip = join(out, `undertitle-${manifest.version}.zip`);
rmSync(zip, { force: true });
execFileSync('zip', ['-r', '-X', '-q', zip, '.', '-x', '.*'], { cwd: dist });
console.log(`Packaged ${zip}`);
