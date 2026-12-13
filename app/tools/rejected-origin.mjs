#!/usr/bin/env node
// Checks that the app turns away a web page. Connects with a web origin, then with none
// at all; both must fail the handshake. Exits 0 when both are refused.
//
//   node tools/rejected-origin.mjs             against a debug build
//   node tools/rejected-origin.mjs --release   against a release, which must also refuse
//                                              every extension but the one in the store

const args = process.argv.slice(2);
const release = args.includes('--release');
const url = args.find(arg => !arg.startsWith('--')) ?? 'ws://127.0.0.1:38917';
const STORE_EXTENSION = 'chrome-extension://hbjhlndglkflmnnjmkkcdjlfchlnpccb';
const OTHER_EXTENSION = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop';

function attempt(label, headers) {
  return new Promise(resolve => {
    const socket = new WebSocket(url, { headers });
    const done = refused => {
      console.log(`${refused ? 'ok  ' : 'FAIL'} ${label}: ${refused ? 'refused' : 'accepted'}`);
      socket.close();
      resolve(refused);
    };
    socket.addEventListener('open', () => done(false));
    socket.addEventListener('error', () => done(true));
  });
}

const results = [
  await attempt('Origin: https://example.com', { Origin: 'https://example.com' }),
  await attempt('Origin: http://localhost:3000', { Origin: 'http://localhost:3000' }),
  await attempt('no Origin header', {}),
];
// A debug build lets an unpacked extension in, whatever its id.
if (release) results.push(await attempt(`Origin: ${OTHER_EXTENSION} (another extension)`, { Origin: OTHER_EXTENSION }));
// Tell "refused" apart from "the app isn't running": the store extension must get in.
const reachable = await new Promise(resolve => {
  const socket = new WebSocket(url, { headers: { Origin: STORE_EXTENSION } });
  socket.addEventListener('open', () => { socket.close(); resolve(true); });
  socket.addEventListener('error', () => resolve(false));
});
console.log(`${reachable ? 'ok  ' : 'FAIL'} Origin: ${STORE_EXTENSION}: ${reachable ? 'accepted' : 'refused or app not running'}`);
process.exit(results.every(Boolean) && reachable ? 0 : 1);
