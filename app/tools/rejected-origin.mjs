#!/usr/bin/env node
// Checks that the app turns away a web page. Connects with a web origin, then with none
// at all; both must fail the handshake. Exits 0 when both are refused.

const url = process.argv[2] ?? 'ws://127.0.0.1:38917';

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
// Tell "refused" apart from "the app isn't running": an extension origin must get in.
const reachable = await new Promise(resolve => {
  const socket = new WebSocket(url, { headers: { Origin: 'chrome-extension://test' } });
  socket.addEventListener('open', () => { socket.close(); resolve(true); });
  socket.addEventListener('error', () => resolve(false));
});
console.log(`${reachable ? 'ok  ' : 'FAIL'} Origin: chrome-extension://test: ${reachable ? 'accepted' : 'refused or app not running'}`);
process.exit(results.every(Boolean) && reachable ? 0 : 1);
