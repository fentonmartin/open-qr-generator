import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPayload, normalizeUrl, escapeWifi, whatsappNumber, normalizePhone } from '../src/lib/payload.ts';

const text = (r: ReturnType<typeof buildPayload>) => (r.ok ? r.text : `ERR:${r.error}`);

test('url: adds https, keeps schemes, blocks script schemes', () => {
  assert.equal(text(normalizeUrl('example.com/a?b=1')), 'https://example.com/a?b=1');
  assert.equal(text(normalizeUrl('http://example.com')), 'http://example.com');
  assert.equal(text(normalizeUrl('mailto:a@b.co')), 'mailto:a@b.co');
  assert.equal(text(normalizeUrl('localhost:3000/x')), 'https://localhost:3000/x');
  assert.equal(text(normalizeUrl('javascript:alert(1)')), 'ERR:unsafeUrl');
  assert.equal(text(normalizeUrl('  DATA:text/html,x ')), 'ERR:unsafeUrl');
  assert.equal(text(normalizeUrl('not a url')), 'ERR:badUrl');
  assert.equal(text(normalizeUrl('word')), 'ERR:badUrl');
  assert.equal(text(normalizeUrl('')), 'ERR:empty');
});

test('wifi: escapes delimiters, handles open networks and hidden flag', () => {
  assert.equal(escapeWifi('a;b,c:d"e\\f'), 'a\\;b\\,c\\:d\\"e\\\\f');
  assert.equal(text(buildPayload('wifi', { ssid: 'Home', password: 'pa;ss', security: 'WPA' })), 'WIFI:T:WPA;S:Home;P:pa\\;ss;;');
  assert.equal(text(buildPayload('wifi', { ssid: 'Coffee', security: 'nopass' })), 'WIFI:T:nopass;S:Coffee;;');
  assert.equal(text(buildPayload('wifi', { ssid: 'Net', password: 'x', security: 'WPA', hidden: '1' })), 'WIFI:T:WPA;S:Net;P:x;H:true;;');
  assert.equal(text(buildPayload('wifi', { ssid: 'abc123', password: 'deadbeef', security: 'WPA' })), 'WIFI:T:WPA;S:"abc123";P:"deadbeef";;');
  assert.equal(text(buildPayload('wifi', { ssid: '', password: 'x' })), 'ERR:needSsid');
  assert.equal(text(buildPayload('wifi', { ssid: 'A', password: '', security: 'WPA' })), 'ERR:needPassword');
});

test('vcard 3.0: required name, escaping, CRLF', () => {
  const r = buildPayload('vcard', { first: 'Ann', last: 'Lee', org: 'A, B; Co', phone: '+62 812-3456-7890', email: 'ann@x.io', url: 'x.io' });
  assert.ok(r.ok);
  const lines = r.text.split('\r\n');
  assert.equal(lines[0], 'BEGIN:VCARD');
  assert.equal(lines.at(-1), 'END:VCARD');
  assert.ok(lines.includes('N:Lee;Ann;;;'));
  assert.ok(lines.includes('FN:Ann Lee'));
  assert.ok(lines.includes('ORG:A\\, B\\; Co'));
  assert.ok(lines.includes('TEL;TYPE=CELL:+6281234567890'));
  assert.ok(lines.includes('URL:https://x.io'));
  assert.equal(text(buildPayload('vcard', {})), 'ERR:needName');
  assert.equal(text(buildPayload('vcard', { first: 'A', email: 'nope' })), 'ERR:badEmail');
});

test('email / phone / sms', () => {
  assert.equal(text(buildPayload('email', { to: 'a@b.co', subject: 'Hi there', body: 'x&y' })), 'mailto:a@b.co?subject=Hi%20there&body=x%26y');
  assert.equal(text(buildPayload('email', { to: 'a@b.co' })), 'mailto:a@b.co');
  assert.equal(text(buildPayload('email', { to: 'bad' })), 'ERR:badEmail');
  assert.equal(text(buildPayload('phone', { number: '+1 (555) 010-9999' })), 'tel:+15550109999');
  assert.equal(text(buildPayload('phone', { number: '12' })), 'ERR:badPhone');
  assert.equal(text(buildPayload('sms', { number: '081234567', message: 'Halo' })), 'SMSTO:081234567:Halo');
  assert.equal(normalizePhone('abc'), null);
});

test('whatsapp: local 0-prefixed numbers get the country code', () => {
  assert.equal(whatsappNumber('0812-3456-789', '62'), '628123456789');
  assert.equal(whatsappNumber('+62 812 3456 789', '62'), '628123456789');
  assert.equal(whatsappNumber('62812345678', '62'), '62812345678');
  assert.equal(whatsappNumber('0812345678', '+44'), '44812345678');
  assert.equal(whatsappNumber('123', '62'), null);
  assert.equal(text(buildPayload('whatsapp', { number: '08123456789', cc: '62', message: 'Halo kak' })), 'https://wa.me/628123456789?text=Halo%20kak');
  assert.equal(text(buildPayload('whatsapp', { number: '08123456789' })), 'https://wa.me/628123456789');
});

test('geo validates ranges', () => {
  assert.equal(text(buildPayload('geo', { lat: '-6.2', lng: '106,8' })), 'geo:-6.2,106.8');
  assert.equal(text(buildPayload('geo', { lat: '91', lng: '0' })), 'ERR:badGeo');
  assert.equal(text(buildPayload('geo', { lat: 'x', lng: '0' })), 'ERR:badGeo');
  assert.equal(text(buildPayload('geo', {})), 'ERR:empty');
});

test('text passes through untouched (incl. whitespace inside)', () => {
  assert.equal(text(buildPayload('text', { text: 'line1\nline2' })), 'line1\nline2');
  assert.equal(text(buildPayload('text', { text: '   ' })), 'ERR:empty');
});

test('event: vEvent with escaping, default one-hour end, date checks', () => {
  assert.equal(
    text(buildPayload('event', { title: 'Launch; v2', start: '2026-12-31T23:30', location: 'Jakarta, ID', notes: 'Bring\nbadge' })),
    'BEGIN:VEVENT\r\nSUMMARY:Launch\\; v2\r\nDTSTART:20261231T233000\r\nDTEND:20270101T003000\r\nLOCATION:Jakarta\\, ID\r\nDESCRIPTION:Bring\\nbadge\r\nEND:VEVENT',
  );
  assert.equal(text(buildPayload('event', { title: 'A', start: '2026-01-02T10:00', end: '2026-01-02T12:15' })), 'BEGIN:VEVENT\r\nSUMMARY:A\r\nDTSTART:20260102T100000\r\nDTEND:20260102T121500\r\nEND:VEVENT');
  assert.equal(text(buildPayload('event', { title: 'A', start: '2026-01-02T10:00', end: '2026-01-02T09:00' })), 'ERR:badDate');
  assert.equal(text(buildPayload('event', { title: 'A', start: '' })), 'ERR:badDate');
  assert.equal(text(buildPayload('event', { start: '2026-01-02T10:00' })), 'ERR:needTitle');
  assert.equal(text(buildPayload('event', {})), 'ERR:empty');
});

test('instagram and linkedin: handle, @handle or profile link', () => {
  assert.equal(text(buildPayload('instagram', { user: '@fenxm' })), 'https://instagram.com/fenxm');
  assert.equal(text(buildPayload('instagram', { user: 'https://www.instagram.com/fen.xm/?hl=id' })), 'https://instagram.com/fen.xm');
  assert.equal(text(buildPayload('instagram', { user: 'bad name' })), 'ERR:badUser');
  assert.equal(text(buildPayload('linkedin', { user: 'fentonmartin', page: 'in' })), 'https://www.linkedin.com/in/fentonmartin');
  assert.equal(text(buildPayload('linkedin', { user: 'acme-co', page: 'company' })), 'https://www.linkedin.com/company/acme-co');
  assert.equal(text(buildPayload('linkedin', { user: 'id.linkedin.com/company/acme/', page: 'in' })), 'https://www.linkedin.com/company/acme');
  assert.equal(text(buildPayload('linkedin', { user: 'a b' })), 'ERR:badUser');
  assert.equal(text(buildPayload('linkedin', { user: '' })), 'ERR:empty');
});