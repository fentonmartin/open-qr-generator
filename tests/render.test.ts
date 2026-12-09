import { test } from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import qrcodegen from '../src/lib/qrcodegen.ts';
import { buildGeometry, toSvg, MAX_LOGO_PCT, type StyleOptions } from '../src/lib/render.ts';
import { contrastRatio, isInverted } from '../src/lib/color.ts';

const { QrCode } = qrcodegen;
const base: StyleOptions = { fg: '#000000', bg: '#ffffff', transparent: false, margin: 4, moduleStyle: 'square', eyeStyle: 'square' };

/** Rasterise the raw module matrix and decode it with an independent decoder (jsQR). */
function roundTrip(text: string, ecl: (typeof QrCode.Ecc)[keyof typeof QrCode.Ecc], scale = 6): string | null {
  const qr = QrCode.encodeText(text, ecl);
  const m = 4;
  const dim = (qr.size + m * 2) * scale;
  const px = new Uint8ClampedArray(dim * dim * 4).fill(255);
  for (let y = 0; y < qr.size; y++)
    for (let x = 0; x < qr.size; x++)
      if (qr.getModule(x, y))
        for (let dy = 0; dy < scale; dy++)
          for (let dx = 0; dx < scale; dx++) {
            const i = (((y + m) * scale + dy) * dim + (x + m) * scale + dx) * 4;
            px[i] = px[i + 1] = px[i + 2] = 0;
          }
  return jsQR(px, dim, dim)?.data ?? null;
}

test('encoder output is decodable by an independent decoder (all ECC levels)', () => {
  const samples = ['hello', 'https://example.com/a?b=c&d=é', 'WIFI:T:WPA;S:Home;P:secret;;', 'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Ann\r\nEND:VCARD', '0123456789'.repeat(20)];
  for (const s of samples)
    for (const ecl of [QrCode.Ecc.LOW, QrCode.Ecc.MEDIUM, QrCode.Ecc.QUARTILE, QrCode.Ecc.HIGH])
      assert.equal(roundTrip(s, ecl), s, `${s.slice(0, 20)} @ ${ecl.ordinal}`);
});

test('version scales with data and throws when too long', () => {
  assert.equal(QrCode.encodeText('hi', QrCode.Ecc.LOW).version, 1);
  assert.ok(QrCode.encodeText('x'.repeat(500), QrCode.Ecc.LOW).version > 10);
  assert.throws(() => QrCode.encodeText('x'.repeat(8000), QrCode.Ecc.LOW));
});

test('geometry: path covers every style and the quiet zone', () => {
  const qr = QrCode.encodeText('https://example.com', QrCode.Ecc.MEDIUM);
  for (const moduleStyle of ['square', 'rounded', 'dots'] as const)
    for (const eyeStyle of ['square', 'rounded', 'circle'] as const) {
      const g = buildGeometry(qr, { ...base, moduleStyle, eyeStyle });
      assert.equal(g.total, qr.size + 8);
      assert.ok(g.d.startsWith('M') && g.d.length > 200, `${moduleStyle}/${eyeStyle}`);
      assert.ok(!/NaN|undefined|Infinity/.test(g.d));
    }
  assert.equal(buildGeometry(qr, { ...base, margin: 0 }).total, qr.size);
});

test('square style: path has the same dark-module area as the matrix', () => {
  const qr = QrCode.encodeText('area check', QrCode.Ecc.QUARTILE);
  const g = buildGeometry(qr, base);
  let area = 0;
  for (const m of g.d.matchAll(/M[\d.]+ [\d.]+h(\d+)v1h-\d+z/g)) area += Number(m[1]);
  let expected = 0;
  for (let y = 0; y < qr.size; y++)
    for (let x = 0; x < qr.size; x++) {
      const eye = (x < 7 && y < 7) || (x >= qr.size - 7 && y < 7) || (x < 7 && y >= qr.size - 7);
      if (!eye && qr.getModule(x, y)) expected++;
    }
  assert.equal(area, expected);
});

test('svg: transparent background, colours escaped, logo clamped', () => {
  const qr = QrCode.encodeText('x', QrCode.Ecc.HIGH);
  const g = buildGeometry(qr, base, { href: 'data:image/png;base64,AAAA', pct: 90 });
  assert.ok(g.logo);
  assert.ok(Math.abs(g.logo.image.w / g.total - MAX_LOGO_PCT / 100) < 1e-9);
  const svg = toSvg(g, { ...base, fg: '#123456"', transparent: true }, 512);
  assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
  assert.ok(!svg.includes('<rect width'), 'no background rect when transparent');
  assert.ok(svg.includes('&quot;') && svg.includes('width="512"') && svg.includes('<image'));
});

test('contrast helpers', () => {
  assert.ok(Math.abs(contrastRatio('#000', '#fff') - 21) < 0.01);
  assert.ok(contrastRatio('#777', '#888') < 1.5);
  assert.equal(contrastRatio('nope', '#fff'), 0);
  assert.equal(isInverted('#ffffff', '#000000'), true);
  assert.equal(isInverted('#000000', '#ffffff'), false);
});

test('alignment centres match the QR spec for known versions', async () => {
  const { alignmentCenters } = await import('../src/lib/render.ts');
  assert.deepEqual(alignmentCenters(1, 21), []);
  assert.deepEqual(alignmentCenters(2, 25), [6, 18]);
  assert.deepEqual(alignmentCenters(7, 45), [6, 22, 38]);
  assert.deepEqual(alignmentCenters(32, 145), [6, 34, 60, 86, 112, 138]);
  assert.deepEqual(alignmentCenters(40, 177), [6, 30, 58, 86, 114, 142, 170]);
});

test('dots style draws every module as a dot, no stray squares', () => {
  const qr = QrCode.encodeText('https://example.com/some/longer/path?to=force&a=bigger&version=2', QrCode.Ecc.MEDIUM);
  assert.ok(qr.version >= 2);
  const g = buildGeometry(qr, { ...base, moduleStyle: 'dots' });
  assert.ok(!/h1v1h-1z/.test(g.d), 'no 1x1 squares');
  assert.ok(g.d.includes('a0.45 0.45'), 'data dots present');
});

test('diamond, horizontal and vertical styles produce clean paths', () => {
  const qr = QrCode.encodeText('https://example.com/shapes', QrCode.Ecc.MEDIUM);
  for (const moduleStyle of ['diamond', 'hbar', 'vbar'] as const) {
    const g = buildGeometry(qr, { ...base, moduleStyle });
    assert.ok(!/NaN|undefined|Infinity/.test(g.d) && !/h1v1h-1z/.test(g.d), moduleStyle);
  }
  assert.ok(buildGeometry(qr, { ...base, moduleStyle: 'diamond' }).d.includes('L'));
});

test('logo clears the modules under it and clips the image to its shape', () => {
  const qr = QrCode.encodeText('logo clearing', QrCode.Ecc.HIGH);
  const plain = buildGeometry(qr, base);
  const g = buildGeometry(qr, base, { href: 'data:image/png;base64,AAAA', pct: 20, shape: 'circle', pad: 10, ring: true });
  assert.ok(g.d.length < plain.d.length, 'modules removed under the logo');
  const svg = toSvg(g, base);
  assert.ok(svg.includes('clip-path') && svg.includes('stroke-width'));
});
