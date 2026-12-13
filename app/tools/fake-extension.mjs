#!/usr/bin/env node
// A stand-in for the browser extension: connects to the app the way the extension's service
// worker does and plays protocol v1 frames. Needs Node 22 or later (built-in WebSocket).
//
//   node tools/fake-extension.mjs                     play the Night Train scene once
//   node tools/fake-extension.mjs --size 640x360      report a different window size
//   node tools/fake-extension.mjs --loop              keep replaying the scene
//   node tools/fake-extension.mjs --hold "A line"     show one line until Ctrl-C
//   node tools/fake-extension.mjs --no-pip            connect and ping, never float
//   node tools/fake-extension.mjs --silent 60         float, show a line, then send nothing
//                                                     for 60 s (the app should hide at 45 s)
//   node tools/fake-extension.mjs --origin https://example.com
//                                                     any origin; a web page's must be refused,
//                                                     and so must another extension's by a release
//
// Open a real picture-in-picture window first (see README), or the app has nothing to sit on.

const args = process.argv.slice(2);
const flag = name => args.includes(`--${name}`);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback;
};

const url = option('url', 'ws://127.0.0.1:38917');
// The extension's id in the Chrome Web Store: the one origin every build of the app lets in.
const origin = option('origin', 'chrome-extension://hbjhlndglkflmnnjmkkcdjlfchlnpccb');
const [width, height] = option('size', '382x215').split('x').map(Number);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const log = (...parts) => console.log(new Date().toISOString().slice(11, 23), ...parts);

// Lines from the invented show "Night Train": [seconds on screen, text]. "" is a gap.
const scene = [
  [2.5, 'The last train leaves at ten past two.'],
  [0.8, ''],
  [2.5, 'You kept the ticket?'],
  [2.5, '— Did you hear that?\n— It’s only the rain.'],
  [0.8, ''],
  [3.5, 'If we miss this one, there isn’t another until the morning.'],
  [2.0, '[rain against the window]'],
  [2.0, 'We can talk about it in the morning.'],
  [0.8, ''],
  [2.0, 'Who’s there?'],
];

// The Node client sets no Origin of its own, so this header is the whole test.
const socket = new WebSocket(url, { headers: { Origin: origin } });
let videoTime = 1200;
const send = frame => {
  log('→', JSON.stringify(frame));
  socket.send(JSON.stringify(frame));
};
const line = text => send({ type: 'line', text, t: Number(videoTime.toFixed(2)) });

socket.addEventListener('message', event => log('←', event.data));
let opened = false;
let started = Date.now();
// Node reports a dropped socket as an error and then a close; one handler covers both.
const ended = () => {
  if (!opened) {
    log(`refused or unreachable (origin ${origin})`);
    process.exit(2);
  }
  log(`closed by the app after ${((Date.now() - started) / 1000).toFixed(1)} s`);
  process.exit(flag('silent') ? 0 : 1);
};
socket.addEventListener('error', ended);
socket.addEventListener('close', ended);

socket.addEventListener('open', async () => {
  opened = true;
  started = Date.now();
  log(`connected as ${origin}`);
  send({ type: 'hello', protocol: 1, extension: '0.1.0' });
  const ping = setInterval(() => send({ type: 'ping' }), 20_000);
  const finish = () => {
    clearInterval(ping);
    send({ type: 'pip', active: false });
    setTimeout(() => process.exit(0), 300);
  };
  process.on('SIGINT', finish);

  if (flag('no-pip')) return;
  send({ type: 'pip', active: true, width, height });

  if (flag('silent')) {
    clearInterval(ping);
    line('Who’s there?');
    log(`silent for ${option('silent', '60')} s; the strip should hide after 45 s`);
    await sleep(Number(option('silent', '60')) * 1000);
    log('still connected: the app did not close the socket');
    process.exit(1);
  }

  const held = option('hold');
  if (held !== undefined) return line(held.replaceAll('\\n', '\n'));

  do {
    for (const [seconds, text] of scene) {
      line(text);
      await sleep(seconds * 1000);
      videoTime += seconds;
    }
  } while (flag('loop'));
  finish();
});
