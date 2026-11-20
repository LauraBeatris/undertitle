import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reconnectDelay } from '../src/backoff.ts';
import { hello, line, parseAppFrame, ping, pipOff, pipOn, sanitizeTabFrame } from '../src/protocol.ts';

test('frames serialise exactly as the protocol writes them', () => {
  assert.equal(JSON.stringify(hello('0.1.0')), '{"type":"hello","protocol":1,"extension":"0.1.0"}');
  assert.equal(JSON.stringify(pipOn(382, 215)), '{"type":"pip","active":true,"width":382,"height":215}');
  assert.equal(JSON.stringify(pipOff()), '{"type":"pip","active":false}');
  assert.equal(JSON.stringify(line('Olá.\nTudo bem?', 1234.56)), '{"type":"line","text":"Olá.\\nTudo bem?","t":1234.56}');
  assert.equal(JSON.stringify(ping()), '{"type":"ping"}');
});

test('sizes are whole CSS pixels and media time is kept to the millisecond', () => {
  assert.deepEqual(pipOn(381.6, 214.4), { type: 'pip', active: true, width: 382, height: 214 });
  assert.equal(line('', 12.34567).t, 12.346);
  assert.equal(line('', Number.NaN).t, 0);
});

test('a tab frame keeps only the fields the protocol names', () => {
  assert.deepEqual(
    sanitizeTabFrame({ type: 'line', text: 'Hi', t: 2, url: 'https://example.com/watch/1', title: 'x' }),
    { type: 'line', text: 'Hi', t: 2 },
  );
  assert.deepEqual(sanitizeTabFrame({ type: 'pip', active: true, width: 400, height: 225, host: 'x' }), pipOn(400, 225));
  assert.deepEqual(sanitizeTabFrame({ type: 'pip', active: false, width: 1 }), pipOff());
});

test('malformed or foreign tab frames are dropped', () => {
  for (const bad of [
    null,
    'line',
    { type: 'hello' },
    { type: 'ping' },
    { type: 'line', text: 5, t: 1 },
    { type: 'line', text: 'x' },
    { type: 'pip', active: true },
    { type: 'pip', active: true, width: 0, height: 10 },
    { type: 'pip', active: 'yes' },
  ]) {
    assert.equal(sanitizeTabFrame(bad), null, JSON.stringify(bad));
  }
});

test('app frames: welcome and pong are read, the rest is ignored', () => {
  assert.deepEqual(parseAppFrame('{"type":"welcome","protocol":1,"app":"0.1.0","extra":true}'), {
    type: 'welcome',
    protocol: 1,
    app: '0.1.0',
  });
  assert.deepEqual(parseAppFrame('{"type":"pong"}'), { type: 'pong' });
  assert.equal(parseAppFrame('{"type":"style","size":20}'), null);
  assert.equal(parseAppFrame('not json'), null);
  assert.equal(parseAppFrame('[1]'), null);
  assert.equal(parseAppFrame(new ArrayBuffer(2)), null);
});

test('reconnect delay doubles from half a second and caps at five', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 50].map(reconnectDelay), [500, 1000, 2000, 4000, 5000, 5000, 5000]);
});
