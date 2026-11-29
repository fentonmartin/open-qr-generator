// UI wiring for QR Generator. All logic lives in qr.js.
import { makeQr, toSvg } from './qr.js';

const input = document.getElementById('text');
const level = document.getElementById('level');
const sizeSel = document.getElementById('size');
const preview = document.getElementById('preview');
const errorBox = document.getElementById('error');
const btnPng = document.getElementById('download-png');
const btnSvg = document.getElementById('download-svg');

let current = null; // last valid QR code

function render() {
  errorBox.hidden = true;
  try {
    current = makeQr(input.value, level.value);
    preview.innerHTML = toSvg(current, { scale: 8 });
    btnPng.disabled = false;
    btnSvg.disabled = false;
  } catch (err) {
    current = null;
    preview.innerHTML = '';
    btnPng.disabled = true;
    btnSvg.disabled = true;
    if (input.value) {
      errorBox.textContent = err.message;
      errorBox.hidden = false;
    }
  }
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

btnSvg.addEventListener('click', () => {
  if (!current) return;
  const svg = toSvg(current, { scale: Number(sizeSel.value) / (current.size + 8) });
  download(new Blob([svg], { type: 'image/svg+xml' }), 'qr-code.svg');
});

btnPng.addEventListener('click', () => {
  if (!current) return;
  const px = Number(sizeSel.value);
  const svg = toSvg(current, { scale: px / (current.size + 8) });
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = px;
    canvas.height = px;
    canvas.getContext('2d').drawImage(img, 0, 0, px, px);
    canvas.toBlob((blob) => download(blob, 'qr-code.png'), 'image/png');
  };
  img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
});

input.addEventListener('input', render);
level.addEventListener('change', render);
render();
