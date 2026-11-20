import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizeLine } from '../src/readers/reader.ts';

test('a single row is trimmed', () => {
  assert.equal(normalizeLine('  Hello there.  '), 'Hello there.');
});

test('rows stay separate, joined by a newline', () => {
  assert.equal(normalizeLine('- Where is he?\n- Gone.'), '- Where is he?\n- Gone.');
  assert.equal(normalizeLine('one\r\ntwo'), 'one\ntwo');
});

test('empty rows and stray whitespace between rows are dropped', () => {
  assert.equal(normalizeLine('\n one \n\n  \n two\n'), 'one\ntwo');
});

test('non-breaking spaces and runs of spaces collapse', () => {
  assert.equal(normalizeLine('a  b \t c'), 'a b c');
});

test('nothing showing is the empty string', () => {
  assert.equal(normalizeLine(''), '');
  assert.equal(normalizeLine(' \n \n'), '');
});
