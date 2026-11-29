import test from 'node:test';
import assert from 'node:assert/strict';
import { makeQr, toSvg, ECC_LEVELS } from '../qr.js';

test('makeQr: returns a QR code of a valid version size', () => {
  const qr = makeQr('https://example.com');
  assert.ok(qr.size >= 21 && qr.size % 4 === 1, `unexpected size ${qr.size}`);
});

test('makeQr: higher error correction gives a larger or equal symbol', () => {
  const low = makeQr('hello world', 'low').size;
  const high = makeQr('hello world', 'high').size;
  assert.ok(high >= low);
});

test('makeQr: rejects empty input, unknown level and text that is too long', () => {
  assert.throws(() => makeQr(''), /Enter some text/);
  assert.throws(() => makeQr('x', 'ultra'), /Unknown error correction level/);
  assert.throws(() => makeQr('a'.repeat(5000)), /too long/);
});

test('ECC_LEVELS covers all four levels', () => {
  assert.deepEqual(Object.keys(ECC_LEVELS).sort(), ['high', 'low', 'medium', 'quartile']);
});

test('toSvg: produces an SVG with the requested colours and quiet zone', () => {
  const qr = makeQr('test', 'medium');
  const svg = toSvg(qr, { scale: 4, border: 4, dark: '#111111', light: '#eeeeee' });
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(svg, new RegExp(`viewBox="0 0 ${qr.size + 8} ${qr.size + 8}"`));
  assert.ok(svg.includes('fill="#111111"'));
  assert.ok(svg.includes('fill="#eeeeee"'));
});
