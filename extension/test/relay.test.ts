import assert from 'node:assert/strict';
import { afterEach, beforeEach, test, type TestContext } from 'node:test';
import { Relay, type RelayState, type SocketLike } from '../src/relay.ts';

class FakeSocket implements SocketLike {
  sent: unknown[] = [];
  closed = false;
  onopen: ((event: any) => void) | null = null;
  onclose: ((event: any) => void) | null = null;
  onmessage: ((event: any) => void) | null = null;
  send(data: string) {
    this.sent.push(JSON.parse(data));
  }
  close() {
    this.closed = true;
  }
  /** The app accepted the connection. */
  accept() {
    this.onopen?.({});
  }
  /** The app went away, or was never there. */
  drop() {
    this.onclose?.({});
  }
  receive(frame: unknown) {
    this.onmessage?.({ data: typeof frame === 'string' ? frame : JSON.stringify(frame) });
  }
}

let sockets: FakeSocket[];
let states: RelayState[];
let relay: Relay;

const HELLO = { type: 'hello', protocol: 1, extension: '0.1.0' };
const PIP = { type: 'pip', active: true, width: 382, height: 215 };
const PIP_OFF = { type: 'pip', active: false };
const last = () => sockets.at(-1)!;

beforeEach(() => {
  sockets = [];
  states = [];
  relay = new Relay({
    url: 'ws://127.0.0.1:38917',
    extensionVersion: '0.1.0',
    createSocket: () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket;
    },
    onState: (state) => states.push(state),
  });
});

// Removing the tabs shuts the relay down, which clears its timers.
afterEach(() => {
  relay.removeTab(1);
  relay.removeTab(2);
});

const fakeTimers = (t: TestContext) => t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });

test('no socket until a player tab exists; hello is the first frame', () => {
  assert.equal(sockets.length, 0);
  relay.addTab(1);
  assert.equal(sockets.length, 1);
  relay.addTab(2);
  assert.equal(sockets.length, 1, 'one socket however many tabs');
  last().accept();
  assert.deepEqual(last().sent, [HELLO]);
  assert.deepEqual(states.map((s) => s.status), ['connecting', 'connected']);
});

test('welcome carries the app version into the state', () => {
  relay.addTab(1);
  last().accept();
  last().receive({ type: 'welcome', protocol: 1, app: '0.1.0' });
  assert.deepEqual(relay.getState(), { status: 'connected', app: '0.1.0' });
  last().receive({ type: 'pong' });
  last().receive({ type: 'something-new', x: 1 });
  last().receive('garbage');
  assert.deepEqual(relay.getState(), { status: 'connected', app: '0.1.0' });
});

test('relays pip and line frames in order, and lines only between pip true and false', () => {
  relay.addTab(1);
  last().accept();
  relay.tabFrame(1, { type: 'line', text: 'too early', t: 1 });
  relay.tabFrame(1, PIP);
  relay.tabFrame(1, { type: 'line', text: 'Hello', t: 2 });
  relay.tabFrame(1, { type: 'line', text: '', t: 3 });
  relay.tabFrame(1, PIP_OFF);
  relay.tabFrame(1, { type: 'line', text: 'too late', t: 4 });
  assert.deepEqual(last().sent, [
    HELLO,
    PIP,
    { type: 'line', text: 'Hello', t: 2 },
    { type: 'line', text: '', t: 3 },
    PIP_OFF,
  ]);
});

test('nothing but protocol fields reaches the socket', () => {
  relay.addTab(1);
  last().accept();
  relay.tabFrame(1, { ...PIP, url: 'https://example.com/watch/1' });
  relay.tabFrame(1, { type: 'line', text: 'Hi', t: 1, title: 'A film' });
  relay.tabFrame(1, { type: 'page', url: 'https://example.com' });
  assert.deepEqual(last().sent, [HELLO, PIP, { type: 'line', text: 'Hi', t: 1 }]);
});

test('pings every 20 s while connected, and stops when the socket closes', (t) => {
  fakeTimers(t);
  relay.addTab(1);
  last().accept();
  t.mock.timers.tick(19_999);
  assert.deepEqual(last().sent, [HELLO]);
  t.mock.timers.tick(1);
  t.mock.timers.tick(20_000);
  assert.deepEqual(last().sent, [HELLO, { type: 'ping' }, { type: 'ping' }]);
  const first = last();
  first.drop();
  t.mock.timers.tick(60_000);
  assert.equal(first.sent.length, 3);
});

test('retries with a backoff capped at 5 s while the app is away', (t) => {
  fakeTimers(t);
  relay.addTab(1);
  const waits = [500, 1000, 2000, 4000, 5000, 5000];
  for (const [i, wait] of waits.entries()) {
    last().drop();
    assert.equal(relay.getState().status, 'unreachable');
    t.mock.timers.tick(wait - 1);
    assert.equal(sockets.length, i + 1, `no attempt before ${wait} ms`);
    t.mock.timers.tick(1);
    assert.equal(sockets.length, i + 2, `attempt after ${wait} ms`);
  }
});

test('the backoff starts over after a successful connection', (t) => {
  fakeTimers(t);
  relay.addTab(1);
  last().drop();
  t.mock.timers.tick(500);
  last().drop();
  t.mock.timers.tick(1000);
  last().accept();
  last().drop();
  t.mock.timers.tick(500);
  assert.equal(sockets.length, 4);
});

test('on reconnect while in picture-in-picture: hello, pip, then the current line', (t) => {
  fakeTimers(t);
  relay.addTab(1);
  last().accept();
  relay.tabFrame(1, PIP);
  relay.tabFrame(1, { type: 'line', text: 'First', t: 1 });
  relay.tabFrame(1, { ...PIP, width: 500, height: 281 });
  relay.tabFrame(1, { type: 'line', text: 'Current', t: 2 });
  last().drop();
  relay.tabFrame(1, { type: 'line', text: 'While away', t: 3 });
  t.mock.timers.tick(500);
  last().accept();
  assert.deepEqual(last().sent, [
    HELLO,
    { ...PIP, width: 500, height: 281 },
    { type: 'line', text: 'While away', t: 3 },
  ]);
});

test('on reconnect outside picture-in-picture: hello only', (t) => {
  fakeTimers(t);
  relay.addTab(1);
  last().accept();
  relay.tabFrame(1, PIP);
  relay.tabFrame(1, { type: 'line', text: 'Hi', t: 1 });
  relay.tabFrame(1, PIP_OFF);
  last().drop();
  t.mock.timers.tick(500);
  last().accept();
  assert.deepEqual(last().sent, [HELLO]);
});

test('state sent before the socket opens is replayed once it does', () => {
  // This is what a restarted service worker sees: the tab reconnects and
  // resends its state while the socket is still connecting.
  relay.addTab(1);
  relay.tabFrame(1, PIP);
  relay.tabFrame(1, { type: 'line', text: 'Still here', t: 9 });
  last().accept();
  assert.deepEqual(last().sent, [HELLO, PIP, { type: 'line', text: 'Still here', t: 9 }]);
});

test('a tab that goes away while in picture-in-picture sends pip false', () => {
  relay.addTab(1);
  relay.addTab(2);
  last().accept();
  relay.tabFrame(1, PIP);
  relay.removeTab(1);
  assert.deepEqual(last().sent, [HELLO, PIP, PIP_OFF]);
  assert.equal(last().closed, false, 'another player tab is still open');
});

test('the latest pip true wins; the losing tab cannot hide the strip or send lines', () => {
  relay.addTab(1);
  relay.addTab(2);
  last().accept();
  relay.tabFrame(1, PIP);
  relay.tabFrame(1, { type: 'line', text: 'From one', t: 1 });
  relay.tabFrame(2, { ...PIP, width: 400, height: 225 });
  relay.tabFrame(1, PIP_OFF); // the browser closed tab 1's window for tab 2's
  relay.tabFrame(1, { type: 'line', text: 'Stale', t: 2 });
  relay.tabFrame(2, { type: 'line', text: 'From two', t: 3 });
  relay.removeTab(1);
  assert.deepEqual(last().sent, [
    HELLO,
    PIP,
    { type: 'line', text: 'From one', t: 1 },
    { ...PIP, width: 400, height: 225 },
    { type: 'line', text: 'From two', t: 3 },
  ]);
});

test('closes the socket and stops retrying when the last player tab goes', (t) => {
  fakeTimers(t);
  relay.addTab(1);
  last().accept();
  relay.removeTab(1);
  assert.equal(last().closed, true);
  assert.equal(relay.getState().status, 'idle');
  last().drop();
  t.mock.timers.tick(60_000);
  assert.equal(sockets.length, 1);

  relay.addTab(2);
  last().drop();
  relay.removeTab(2);
  t.mock.timers.tick(60_000);
  assert.equal(sockets.length, 2, 'the pending retry was cancelled');
});

const DEBUG = { type: 'debug', event: 'leave', cause: 'leave-event', pip: 'none', videos: 1, hidden: true, width: 0, height: 0, what: null, ms: null, during: false };

test('debug frames are dropped unless the relay is built for debugging', () => {
  relay.addTab(1);
  last().accept();
  relay.tabFrame(1, DEBUG);
  assert.deepEqual(last().sent, [HELLO]);
});

test('a debug relay sends debug frames from any known tab, whatever its picture-in-picture state', () => {
  relay.removeTab(1);
  const sent: FakeSocket[] = [];
  const debugRelay = new Relay({
    url: 'ws://127.0.0.1:38917',
    extensionVersion: '0.1.0',
    createSocket: () => {
      const socket = new FakeSocket();
      sent.push(socket);
      return socket;
    },
    debug: true,
  });
  debugRelay.addTab(1);
  sent[0]!.accept();
  debugRelay.tabFrame(1, { ...DEBUG, url: 'https://example.com' });
  debugRelay.tabFrame(9, DEBUG);
  debugRelay.tabFrame(1, PIP);
  assert.deepEqual(sent[0]!.sent, [HELLO, DEBUG, PIP]);
  debugRelay.removeTab(1);
});
