// Core logic for QR Generator. No DOM and no network calls.
// Runs in the browser and in Node for tests.
import qrcodegen from './vendor/qrcodegen.js';

const { QrCode } = qrcodegen;

export const ECC_LEVELS = {
  low: QrCode.Ecc.LOW,
  medium: QrCode.Ecc.MEDIUM,
  quartile: QrCode.Ecc.QUARTILE,
  high: QrCode.Ecc.HIGH,
};

// Build a QR code from text. Throws Error with a readable message on bad input.
export function makeQr(text, level = 'medium') {
  const value = String(text ?? '');
  if (!value) throw new Error('Enter some text or a URL.');
  const ecc = ECC_LEVELS[level];
  if (!ecc) throw new Error(`Unknown error correction level: ${level}`);
  try {
    return QrCode.encodeText(value, ecc);
  } catch {
    throw new Error('The text is too long for a QR code at this error correction level.');
  }
}

// Render a QR code as an SVG string. `scale` is pixels per module, `border` is the quiet zone in modules.
export function toSvg(qr, { scale = 8, border = 4, dark = '#000000', light = '#ffffff' } = {}) {
  const n = qr.size + border * 2;
  const size = n * scale;
  const parts = [];
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.getModule(x, y)) {
        parts.push(`M${x + border},${y + border}h1v1h-1z`);
      }
    }
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">` +
    `<rect width="${n}" height="${n}" fill="${light}"/>` +
    `<path fill="${dark}" d="${parts.join('')}"/>` +
    `</svg>`
  );
}
