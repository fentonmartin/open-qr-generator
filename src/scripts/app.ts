/**
 * Generator UI. Everything runs locally: no network calls, nothing leaves the device.
 * Flow: form → payload (lib/payload) → QR matrix (lib/qrcodegen) → geometry (lib/render)
 *       → live SVG preview, and PNG/SVG/clipboard/share/print export from the same geometry.
 */
import qrcodegen from '../lib/qrcodegen';
import { buildPayload, normalizeUrl, QR_TYPES, type ErrorCode, type Fields, type QrType } from '../lib/payload';
import { buildGeometry, plateColor, toSvg, MAX_LOGO_PCT, type EyeStyle, type Geometry, type LogoShape, type ModuleStyle, type StyleOptions } from '../lib/render';
import { contrastRatio, isInverted } from '../lib/color';

const { QrCode } = qrcodegen;
const ECC = { L: QrCode.Ecc.LOW, M: QrCode.Ecc.MEDIUM, Q: QrCode.Ecc.QUARTILE, H: QrCode.Ecc.HIGH } as const;
type EccKey = keyof typeof ECC;

/* ---------- i18n for dynamic strings (static labels are handled by Base.astro) ---------- */
const MSG = {
  id: {
    badUrl: 'Alamat web tidak valid. Contoh: example.com/halaman',
    unsafeUrl: 'Skema ini diblokir demi keamanan (javascript:, data:, file:). Gunakan jenis Teks bila memang diperlukan.',
    badEmail: 'Alamat email tidak valid.',
    badPhone: 'Nomor telepon tidak valid (5–15 digit).',
    badGeo: 'Koordinat tidak valid. Lintang −90…90, bujur −180…180.',
    needSsid: 'Isi nama jaringan (SSID).',
    needPassword: 'Isi sandi, atau pilih “Tanpa sandi”.',
    needName: 'Isi minimal nama atau perusahaan.',
    needTitle: 'Isi nama acara.',
    badDate: 'Isi waktu mulai; waktu selesai harus setelah mulai.',
    badUser: 'Nama pengguna tidak valid.',
    tooLong: 'Isi terlalu panjang untuk satu kode QR. Perpendek isi atau turunkan koreksi kesalahan.',
    lowContrast: 'Kontras warna rendah: kode bisa sulit dipindai. Gunakan latar yang jauh lebih terang/gelap dari warna kode.',
    inverted: 'Kode lebih terang dari latar (terbalik). Sebagian pemindai tidak membacanya; pakai kode gelap di latar terang.',
    transparent: 'Latar transparan: pastikan ditempatkan di atas latar yang terang dan polos.',
    margin: 'Tepi kosong kurang dari 4 modul; standar QR merekomendasikan minimal 4.',
    dense: 'Kode sangat padat. Cetak cukup besar (≥ 5 cm) atau persingkat isinya.',
    copied: 'Gambar disalin ke clipboard.',
    copyFail: 'Browser ini tidak mengizinkan salin gambar. Gunakan Unduh.',
    saved: 'Terunduh.',
    logoBad: 'Berkas logo tidak valid. Gunakan PNG, JPG, WebP, atau SVG (maks 3 MB).',
    typeNames: { url: 'Tautan', text: 'Teks', wifi: 'Wi-Fi', vcard: 'vCard', email: 'Email', phone: 'Telepon', sms: 'SMS', whatsapp: 'WhatsApp', geo: 'Lokasi', event: 'Acara', instagram: 'Instagram', linkedin: 'LinkedIn' },
    chars: 'karakter',
    useBtn: 'Gunakan',
    delBtn: 'Hapus',
  },
  en: {
    badUrl: 'Invalid web address. Example: example.com/page',
    unsafeUrl: 'This scheme is blocked for safety (javascript:, data:, file:). Use the Text type if you really need it.',
    badEmail: 'Invalid email address.',
    badPhone: 'Invalid phone number (5–15 digits).',
    badGeo: 'Invalid coordinates. Latitude −90…90, longitude −180…180.',
    needSsid: 'Enter the network name (SSID).',
    needPassword: 'Enter the password, or choose “No password”.',
    needName: 'Enter at least a name or a company.',
    needTitle: 'Enter the event name.',
    badDate: 'Enter a start time; the end must be after the start.',
    badUser: 'Invalid username.',
    tooLong: 'Too much content for a single QR code. Shorten it or lower the error correction.',
    lowContrast: 'Low colour contrast: the code may be hard to scan. Use a background much lighter/darker than the code.',
    inverted: 'Code is lighter than the background (inverted). Some scanners cannot read it; use dark code on a light background.',
    transparent: 'Transparent background: place it on a plain, light surface.',
    margin: 'Quiet zone is under 4 modules; the QR standard recommends at least 4.',
    dense: 'Very dense code. Print it large enough (≥ 5 cm) or shorten the content.',
    copied: 'Image copied to the clipboard.',
    copyFail: 'This browser does not allow copying images. Use Download.',
    saved: 'Downloaded.',
    logoBad: 'Invalid logo file. Use PNG, JPG, WebP or SVG (max 3 MB).',
    typeNames: { url: 'Link', text: 'Text', wifi: 'Wi-Fi', vcard: 'Contact', email: 'Email', phone: 'Phone', sms: 'SMS', whatsapp: 'WhatsApp', geo: 'Location', event: 'Event', instagram: 'Instagram', linkedin: 'LinkedIn' },
    chars: 'chars',
    useBtn: 'Use',
    delBtn: 'Delete',
  },
} as const;
const lang = () => ((window as any).qrLang?.() === 'en' ? 'en' : 'id') as 'id' | 'en';
const T = () => MSG[lang()];
const toast = (m: string) => (window as any).qrToast?.(m);

/* ---------- storage (always wrapped: private mode / blocked storage must not break the app) ---------- */
const store = {
  get(k: string): string | null {
    try { return localStorage.getItem(k); } catch { return null; }
  },
  set(k: string, v: string) {
    try { localStorage.setItem(k, v); } catch { /* ignore */ }
  },
  del(k: string) {
    try { localStorage.removeItem(k); } catch { /* ignore */ }
  },
};
const K = { style: 'qr-style', type: 'qr-type', hist: 'qr-history', ack: 'qr-ack' };

/* ---------- DOM helpers ---------- */
const $ = <E extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as E;
const $$ = <E extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as E[];

const els = {
  tabs: $$('.type-tab'),
  panels: $$('.type-panel'),
  fg: $<HTMLInputElement>('#o-fg'),
  bg: $<HTMLInputElement>('#o-bg'),
  transparent: $<HTMLInputElement>('#o-transparent'),
  ecc: $<HTMLSelectElement>('#o-ecc'),
  size: $<HTMLSelectElement>('#o-size'),
  margin: $<HTMLInputElement>('#o-margin'),
  marginV: $('#o-margin-v'),
  logo: $<HTMLInputElement>('#o-logo'),
  logoSize: $<HTMLInputElement>('#o-logo-size'),
  logoSizeV: $('#o-logo-size-v'),
  logoSizeRow: $('#logo-size-row'),
  logoOpts: $('#logo-opts'),
  logoPad: $<HTMLInputElement>('#o-logo-pad'),
  logoPadV: $('#o-logo-pad-v'),
  logoRing: $<HTMLInputElement>('#o-logo-ring'),
  logoClear: $('#logo-clear'),
  logoNote: $('#logo-note'),
  stage: $('#qr-stage'),
  empty: $('#qr-empty'),
  svg: $('#qr-svg'),
  msg: $('#qr-msg'),
  meta: $('#qr-meta'),
  warns: $('#qr-warns'),
  payloadBox: $<HTMLDetailsElement>('#payload-box'),
  payloadText: $('#payload-text'),
  png: $<HTMLButtonElement>('#dl-png'),
  svgBtn: $<HTMLButtonElement>('#dl-svg'),
  copy: $<HTMLButtonElement>('#dl-copy'),
  share: $<HTMLButtonElement>('#dl-share'),
  print: $<HTMLButtonElement>('#dl-print'),
  histList: $('#hist-list'),
  histEmpty: $('#hist-empty'),
  histClear: $('#hist-clear'),
  disclaimerLink: $('#disclaimer-link'),
  gate: $('#gate'),
  app: $('#app'),
  ack: $<HTMLInputElement>('#ack'),
  ackBtn: $<HTMLButtonElement>('#ack-btn'),
  reset: $('#reset-style'),
};
const radio = (name: string) => $$<HTMLInputElement>(`input[name="${name}"]`);

/* ---------- state ---------- */
interface Style {
  fg: string;
  bg: string;
  transparent: boolean;
  moduleStyle: ModuleStyle;
  eyeStyle: EyeStyle;
  margin: number;
  ecc: EccKey;
  size: number;
  logoPct: number;
  logoShape: LogoShape;
  logoPad: number;
  logoRing: boolean;
}
const DEFAULT_STYLE: Style = { fg: '#000000', bg: '#ffffff', transparent: false, moduleStyle: 'square', eyeStyle: 'square', margin: 4, ecc: 'M', size: 1024, logoPct: 18, logoShape: 'rounded', logoPad: 8, logoRing: false };
const MODULE_STYLES = ['square', 'rounded', 'dots', 'hbar', 'vbar', 'diamond'];

let type: QrType = 'url';
/** The user's own ECC choice (the select shows H and is locked while a logo is set). */
let userEcc: EccKey = 'M';
let logo: string | null = null;
let current: { payload: string; geo: Geometry; opts: StyleOptions; type: QrType } | null = null;

/* ---------- reading / writing the form ---------- */
const panel = (t: QrType) => $(`.type-panel[data-panel="${t}"]`);

function readFields(t: QrType): Fields {
  const f: Fields = {};
  $$<HTMLInputElement>('[data-field]', panel(t)).forEach((el) => {
    f[el.name] = el.type === 'checkbox' ? (el.checked ? '1' : '') : el.value;
  });
  return f;
}

function writeFields(t: QrType, f: Fields) {
  $$<HTMLInputElement>('[data-field]', panel(t)).forEach((el) => {
    if (!(el.name in f)) return;
    if (el.type === 'checkbox') el.checked = f[el.name] === '1';
    else el.value = f[el.name];
  });
}

function readStyle(): Style {
  const checked = (n: string) => radio(n).find((r) => r.checked)?.value;
  return {
    fg: els.fg.value,
    bg: els.bg.value,
    transparent: els.transparent.checked,
    moduleStyle: (checked('moduleStyle') as ModuleStyle) || 'square',
    eyeStyle: (checked('eyeStyle') as EyeStyle) || 'square',
    margin: Number(els.margin.value),
    ecc: userEcc,
    size: Number(els.size.value),
    logoPct: Number(els.logoSize.value),
    logoShape: (checked('logoShape') as LogoShape) || 'rounded',
    logoPad: Number(els.logoPad.value),
    logoRing: els.logoRing.checked,
  };
}

function writeStyle(s: Style) {
  els.fg.value = s.fg;
  els.bg.value = s.bg;
  els.transparent.checked = s.transparent;
  radio('moduleStyle').forEach((r) => (r.checked = r.value === s.moduleStyle));
  radio('eyeStyle').forEach((r) => (r.checked = r.value === s.eyeStyle));
  els.margin.value = String(s.margin);
  userEcc = s.ecc;
  els.ecc.value = s.ecc;
  els.size.value = String(s.size);
  els.logoSize.value = String(s.logoPct);
  radio('logoShape').forEach((r) => (r.checked = r.value === s.logoShape));
  els.logoPad.value = String(s.logoPad);
  els.logoRing.checked = s.logoRing;
}

function loadStyle(): Style {
  try {
    const raw = store.get(K.style);
    if (!raw) return { ...DEFAULT_STYLE };
    const p = JSON.parse(raw) as Partial<Style>;
    const s = { ...DEFAULT_STYLE, ...p };
    if (!/^#[0-9a-f]{6}$/i.test(s.fg) || !/^#[0-9a-f]{6}$/i.test(s.bg)) return { ...DEFAULT_STYLE };
    if (!MODULE_STYLES.includes(s.moduleStyle) || !['square', 'rounded', 'circle'].includes(s.eyeStyle)) return { ...DEFAULT_STYLE };
    if (!['square', 'rounded', 'circle'].includes(s.logoShape)) s.logoShape = 'rounded';
    s.logoPad = Math.max(0, Math.min(25, Number(s.logoPad) || 0));
    s.logoRing = !!s.logoRing;
    if (!(s.ecc in ECC)) s.ecc = 'M';
    s.margin = Math.max(0, Math.min(8, Math.round(Number(s.margin)) || 0));
    if (![256, 512, 1024, 2048].includes(Number(s.size))) s.size = 1024;
    s.logoPct = Math.max(10, Math.min(MAX_LOGO_PCT, Number(s.logoPct) || 18));
    return s;
  } catch {
    return { ...DEFAULT_STYLE };
  }
}

/* ---------- core update ---------- */
const FIELD_FOR_ERROR: Partial<Record<ErrorCode, string[]>> = {
  badUrl: ['url'], unsafeUrl: ['url'], badEmail: ['to', 'email'], badPhone: ['number', 'phone'], badGeo: ['lat', 'lng'],
  needSsid: ['ssid'], needPassword: ['password'], needName: ['first'], needTitle: ['title'], badDate: ['start', 'end'], badUser: ['user'],
};

function anyFilled(t: QrType): boolean {
  return $$<HTMLInputElement>('[data-field]', panel(t)).some((el) => el.type !== 'checkbox' && el.tagName !== 'SELECT' && el.name !== 'cc' && el.value.trim() !== '');
}

function setMessage(text: string | null) {
  els.msg.hidden = !text;
  els.msg.textContent = text ?? '';
}

function setActionsEnabled(on: boolean) {
  [els.png, els.svgBtn, els.copy, els.share, els.print].forEach((b) => (b.disabled = !on));
}

function showEmpty() {
  current = null;
  els.svg.hidden = true;
  els.svg.innerHTML = '';
  els.empty.hidden = false;
  els.meta.hidden = true;
  els.warns.hidden = true;
  els.payloadBox.hidden = true;
  setActionsEnabled(false);
}

function update() {
  const style = readStyle();
  const m = T();

  // Logo forces ECC H (it covers modules); remember the user's own pick.
  els.ecc.value = logo ? 'H' : style.ecc;
  els.ecc.disabled = !!logo;
  els.logoNote.hidden = !logo;
  els.logoSizeRow.hidden = !logo;
  els.logoClear.hidden = !logo;
  els.marginV.textContent = String(style.margin);
  els.logoSizeV.textContent = `${style.logoPct}%`;
  els.logoPadV.textContent = `${style.logoPad}%`;
  els.logoOpts.hidden = !logo;
  store.set(K.style, JSON.stringify(style));

  $$<HTMLInputElement>('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));

  const filled = anyFilled(type);
  if (!filled) {
    setMessage(null);
    showEmpty();
    return;
  }

  const r = buildPayload(type, readFields(type));
  if (!r.ok) {
    setMessage((m as any)[r.error] ?? r.error);
    (FIELD_FOR_ERROR[r.error] ?? []).forEach((n) => $<HTMLInputElement>(`[data-field="${n}"]`, panel(type))?.setAttribute('aria-invalid', 'true'));
    showEmpty();
    return;
  }

  const opts: StyleOptions = { fg: style.fg, bg: style.bg, transparent: style.transparent, margin: style.margin, moduleStyle: style.moduleStyle, eyeStyle: style.eyeStyle };
  let qr: InstanceType<typeof QrCode>;
  try {
    qr = QrCode.encodeText(r.text, ECC[logo ? 'H' : style.ecc]);
  } catch (e) {
    if (e instanceof RangeError) {
      setMessage(m.tooLong);
      showEmpty();
      return;
    }
    throw e;
  }
  setMessage(null);

  const geo = buildGeometry(qr, opts, logo ? { href: logo, pct: style.logoPct, shape: style.logoShape, pad: style.logoPad, ring: style.logoRing } : null);
  els.svg.innerHTML = toSvg(geo, opts);
  els.svg.hidden = false;
  els.empty.hidden = true;
  els.stage.classList.toggle('solid', !style.transparent);
  current = { payload: r.text, geo, opts, type };
  setActionsEnabled(true);

  // meta chips
  const eccLetter = (['L', 'M', 'Q', 'H'] as const)[qr.errorCorrectionLevel.ordinal];
  const bytes = new TextEncoder().encode(r.text).length;
  els.meta.innerHTML = '';
  [`v${qr.version}`, `${qr.size}×${qr.size}`, `ECC ${eccLetter}`, `${bytes} B`].forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    els.meta.append(li);
  });
  els.meta.hidden = false;

  // scannability warnings
  const warns: string[] = [];
  if (!style.transparent) {
    if (contrastRatio(style.fg, style.bg) < 3) warns.push(m.lowContrast);
    else if (isInverted(style.fg, style.bg)) warns.push(m.inverted);
  } else {
    warns.push(m.transparent);
  }
  if (style.margin < 4) warns.push(m.margin);
  if (qr.version >= 15) warns.push(m.dense);
  els.warns.innerHTML = '';
  warns.forEach((w) => {
    const li = document.createElement('li');
    li.textContent = w;
    els.warns.append(li);
  });
  els.warns.hidden = warns.length === 0;

  els.payloadText.textContent = r.text;
  els.payloadBox.hidden = false;

  rememberSoon();
}

// Debounce with a timer (not requestAnimationFrame): rAF is paused in background/occluded tabs.
let timer = 0;
const schedule = () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 30);
};

/* ---------- export ---------- */
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
const fileName = (ext: string) => `qr-${current?.type ?? 'code'}-${stamp()}.${ext}`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('image'));
    img.src = src;
  });
}

async function toCanvas(px: number): Promise<HTMLCanvasElement> {
  if (!current) throw new Error('empty');
  const { geo, opts } = current;
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d')!;
  const s = px / geo.total;
  if (!opts.transparent) {
    ctx.fillStyle = opts.bg;
    ctx.fillRect(0, 0, px, px);
  }
  ctx.save();
  ctx.scale(s, s);
  ctx.fillStyle = opts.fg;
  ctx.fill(new Path2D(geo.d));
  ctx.restore();
  if (geo.logo) {
    const { plate, image, href, plateR, imageR, ring } = geo.logo;
    const shape = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(x * s, y * s, w * s, h * s, r * s);
      else ctx.rect(x * s, y * s, w * s, h * s);
    };
    ctx.fillStyle = plateColor(opts);
    shape(plate.x, plate.y, plate.w, plate.h, plateR);
    ctx.fill();
    const img = await loadImage(href);
    ctx.save();
    shape(image.x, image.y, image.w, image.h, imageR);
    ctx.clip();
    ctx.drawImage(img, image.x * s, image.y * s, image.w * s, image.h * s);
    ctx.restore();
    if (ring) {
      ctx.strokeStyle = opts.fg;
      ctx.lineWidth = ring * s;
      shape(image.x + ring / 2, image.y + ring / 2, image.w - ring, image.h - ring, Math.max(0, imageR - ring / 2));
      ctx.stroke();
    }
  }
  return c;
}

const toBlob = (c: HTMLCanvasElement) => new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'));
const pngBlob = async () => toBlob(await toCanvas(readStyle().size));

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function guard(fn: () => Promise<void>) {
  try { await fn(); } catch { toast(T().copyFail); }
}

els.png.addEventListener('click', () => guard(async () => {
  download(await pngBlob(), fileName('png'));
  remember();
  toast(T().saved);
}));
els.svgBtn.addEventListener('click', () => {
  if (!current) return;
  const svg = toSvg(current.geo, current.opts, readStyle().size);
  download(new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svg}`], { type: 'image/svg+xml' }), fileName('svg'));
  remember();
  toast(T().saved);
});
els.copy.addEventListener('click', async () => {
  try {
    if (!('ClipboardItem' in window) || !navigator.clipboard?.write) throw new Error('unsupported');
    // Passing a promise keeps the user-gesture requirement satisfied on Safari.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob() })]);
    remember();
    toast(T().copied);
  } catch {
    toast(T().copyFail);
  }
});
els.print.addEventListener('click', () => {
  remember();
  window.print();
});
const canShareFiles = () => {
  try { return !!navigator.canShare?.({ files: [new File([''], 'q.png', { type: 'image/png' })] }); } catch { return false; }
};
if (canShareFiles()) els.share.hidden = false;
els.share.addEventListener('click', () => guard(async () => {
  const file = new File([await pngBlob()], fileName('png'), { type: 'image/png' });
  try {
    await navigator.share({ files: [file], title: 'QR code' });
    remember();
  } catch (e) {
    if ((e as DOMException).name !== 'AbortError') throw e;
  }
}));

/* ---------- logo upload (re-rasterised to PNG: bounded size, SVG scripts stripped) ---------- */
els.logo.addEventListener('change', async () => {
  const file = els.logo.files?.[0];
  els.logo.value = '';
  if (!file) return;
  if (!/^image\/(png|jpeg|webp|svg\+xml)$/.test(file.type) || file.size > 3 * 1024 * 1024) {
    toast(T().logoBad);
    return;
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const W = img.naturalWidth || 512;
    const H = img.naturalHeight || 512;
    const side = 512;
    const k = Math.min(side / W, side / H);
    const c = document.createElement('canvas');
    c.width = c.height = side;
    c.getContext('2d')!.drawImage(img, (side - W * k) / 2, (side - H * k) / 2, W * k, H * k);
    logo = c.toDataURL('image/png');
    schedule();
  } catch {
    toast(T().logoBad);
  } finally {
    URL.revokeObjectURL(url);
  }
});
els.logoClear.addEventListener('click', () => {
  logo = null;
  schedule();
});

/* ---------- tabs ---------- */
function selectType(t: QrType, focus = false) {
  type = t;
  store.set(K.type, t);
  els.tabs.forEach((b) => {
    const on = b.dataset.type === t;
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  });
  els.panels.forEach((p) => (p.hidden = p.dataset.panel !== t));
  schedule();
}
els.tabs.forEach((b, i) => {
  b.addEventListener('click', () => selectType(b.dataset.type as QrType));
  b.addEventListener('keydown', (e) => {
    const k = e.key;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(k)) return;
    e.preventDefault();
    const n = els.tabs.length;
    const next = k === 'Home' ? 0 : k === 'End' ? n - 1 : (i + (k === 'ArrowRight' ? 1 : -1) + n) % n;
    selectType(els.tabs[next].dataset.type as QrType, true);
  });
});

/* ---------- saved codes (automatic, local only) ----------
   Every time a valid code exists, it is kept here with its fields and style, newest first.
   One entry per content: editing the same fields updates the entry instead of adding another. */
interface HistItem { type: QrType; fields: Fields; style?: Style; at: number }
const HIST_MAX = 10;
const loadHist = (): HistItem[] => {
  try {
    const a = JSON.parse(store.get(K.hist) || '[]');
    return Array.isArray(a) ? a.filter((x) => x && QR_TYPES.includes(x.type) && x.fields).slice(0, HIST_MAX) : [];
  } catch {
    return [];
  }
};

/** Save after a short idle, so a code is stored once it is settled, not on every keystroke. */
const SAVE_IDLE_MS = 900;
/** While you keep refining the same kind of code, updates continue the newest entry instead of adding one. */
const CONTINUE_MS = 20000;

function remember() {
  if (!current) return;
  const now = Date.now();
  const item: HistItem = { type: current.type, fields: readFields(current.type), style: readStyle(), at: now };
  const prev = loadHist();
  const top = prev[0];
  const key = JSON.stringify([item.type, item.fields]);
  const sameAsTop = !!top && JSON.stringify([top.type, top.fields]) === key;
  const continuesTop = !!top && !sameAsTop && top.type === item.type && now - top.at < CONTINUE_MS;
  const list = sameAsTop || continuesTop
    ? [item, ...prev.slice(1)]
    : [item, ...prev.filter((h) => JSON.stringify([h.type, h.fields]) !== key)];
  store.set(K.hist, JSON.stringify(list.slice(0, HIST_MAX)));
  renderHist();
}

let saveTimer = 0;
const rememberSoon = () => {
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(remember, SAVE_IDLE_MS);
};

function histLabel(h: HistItem): string {
  if (h.type === 'wifi') return h.fields.ssid || '';
  if (h.type === 'vcard') return [h.fields.first, h.fields.last].filter(Boolean).join(' ') || h.fields.org || '';
  if (h.type === 'event') return h.fields.title || '';
  const r = buildPayload(h.type, h.fields);
  return (r.ok ? r.text : Object.values(h.fields).find(Boolean) || '').replace(/\s+/g, ' ').slice(0, 70);
}

/** Small SVG preview of a saved code, drawn with its own style (white plate if transparent). */
function histThumb(h: HistItem): string {
  try {
    const r = buildPayload(h.type, h.fields);
    if (!r.ok) return '';
    const s = { ...DEFAULT_STYLE, ...(h.style ?? {}) };
    const eccKey: EccKey = (['L', 'M', 'Q', 'H'] as const).includes(s.ecc as EccKey) ? (s.ecc as EccKey) : 'M';
    const qr = QrCode.encodeText(r.text, ECC[eccKey]);
    const opts: StyleOptions = { fg: s.fg, bg: s.bg, transparent: s.transparent, margin: s.margin, moduleStyle: s.moduleStyle, eyeStyle: s.eyeStyle };
    return toSvg(buildGeometry(qr, opts, null), opts, 104);
  } catch {
    return '';
  }
}

function useHist(h: HistItem) {
  selectType(h.type);
  writeFields(h.type, h.fields);
  if (h.style) writeStyle({ ...DEFAULT_STYLE, ...h.style });
  schedule();
  window.scrollTo({ top: $('#generator').offsetTop, behavior: 'smooth' });
}

function renderHist() {
  const list = loadHist();
  els.histList.innerHTML = '';
  els.histEmpty.hidden = list.length > 0;
  els.histClear.hidden = list.length === 0;
  list.forEach((h) => {
    const li = document.createElement('li');
    li.className = 'item';

    // left: the code itself; right: type, content, then the actions
    const thumb = document.createElement('div');
    thumb.className = 'thumb';
    thumb.innerHTML = histThumb(h);

    const body = document.createElement('div');
    body.className = 'item-body';
    const typeRow = document.createElement('strong');
    typeRow.className = 'item-type';
    typeRow.textContent = T().typeNames[h.type];
    const text = document.createElement('span');
    text.className = 'item-text';
    text.textContent = histLabel(h) || T().typeNames[h.type];
    const acts = document.createElement('div');
    acts.className = 'acts';
    const use = document.createElement('button');
    use.type = 'button';
    use.className = 'btn btn-primary btn-sm';
    use.textContent = T().useBtn;
    use.addEventListener('click', () => useHist(h));
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'btn btn-sm';
    del.textContent = T().delBtn;
    del.addEventListener('click', () => {
      store.set(K.hist, JSON.stringify(loadHist().filter((x) => x.at !== h.at)));
      renderHist();
    });
    acts.append(use, del);
    body.append(typeRow, text, acts);

    li.append(thumb, body);
    els.histList.append(li);
  });
}
els.histClear.addEventListener('click', () => {
  store.del(K.hist);
  renderHist();
});

/* ---------- wiring ---------- */
els.ecc.addEventListener('change', () => {
  if (!els.ecc.disabled) userEcc = els.ecc.value as EccKey;
});
$('#qr-form').addEventListener('input', schedule);
$('#qr-form').addEventListener('change', schedule);
els.reset.addEventListener('click', () => {
  logo = null;
  writeStyle({ ...DEFAULT_STYLE });
  schedule();
});
document.addEventListener('qr:lang', () => {
  renderHist();
  schedule();
});

/* ---------- disclaimer gate (accepted once, kept in this browser) ---------- */
function initGate() {
  let accepted = false;
  try {
    accepted = localStorage.getItem(K.ack) === 'yes';
  } catch {
    accepted = false;
  }
  const show = (on: boolean) => {
    els.gate.hidden = !on;
    els.app.hidden = on;
  };
  show(!accepted);
  els.ack.addEventListener('change', () => {
    els.ackBtn.disabled = !els.ack.checked;
  });
  els.ackBtn.addEventListener('click', () => {
    try {
      localStorage.setItem(K.ack, 'yes');
    } catch {
      /* ignore */
    }
    show(false);
    schedule();
  });
  // Transparency: the consent line can open the disclaimer again at any time.
  els.disclaimerLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (accepted || localStorage.getItem(K.ack) === 'yes') {
      els.ack.checked = true;
      els.ackBtn.disabled = false;
    }
    show(true);
    els.gate.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
}

/* ---------- init: saved style, deep links (?type=, ?url=, ?text=; also PWA share target) ---------- */
function init() {
  writeStyle(loadStyle());

  const saved = store.get(K.type) as QrType | null;
  if (saved && QR_TYPES.includes(saved)) type = saved;

  const q = new URLSearchParams(location.search);
  const qt = q.get('type') as QrType | null;
  const shared = (q.get('url') || q.get('text') || q.get('title') || '').trim();
  if (qt && QR_TYPES.includes(qt)) type = qt;
  if (shared) {
    const asUrl = !/\s/.test(shared) ? normalizeUrl(shared) : null;
    if (asUrl?.ok) {
      type = 'url';
      writeFields('url', { url: asUrl.text });
    } else {
      type = 'text';
      writeFields('text', { text: [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join('\n') });
    }
  }
  selectType(type);
  renderHist();
  initGate();
  if (location.search) history.replaceState(null, '', location.pathname + location.hash);
}
init();
