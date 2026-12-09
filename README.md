# QR Generator

[![Release](https://img.shields.io/github/v/release/fentonmartin/open-qr-generator?style=flat-square&color=111111)](https://github.com/fentonmartin/open-qr-generator/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-111111?style=flat-square)](LICENSE)
[![CI](https://github.com/fentonmartin/open-qr-generator/actions/workflows/test.yml/badge.svg)](https://github.com/fentonmartin/open-qr-generator/actions/workflows/test.yml)
![Node](https://img.shields.io/badge/node-%3E%3D22.23.4-339933?style=flat-square&logo=node.js&logoColor=white)
![Astro](https://img.shields.io/badge/Astro-7-BC52EE?style=flat-square&logo=astro&logoColor=white)
[![Live](https://img.shields.io/badge/live-lab.fen.my.id%2Fqr--generator-111111?style=flat-square)](https://lab.fen.my.id/qr-generator)

A simple tool designed for **browser (web) users**: create QR codes for 12 kinds of content, entirely on the device. No account, no tracking, no server.

**Live:** https://lab.fen.my.id/qr-generator

![QR Generator](docs/screenshot.png)

Part of **open-\***, a collection of free, open source tools by Fenton Martin. Use, modify and share them under the [MIT License](LICENSE).

> Codes are generated in your browser. The page loads nothing from other origins (CSP `connect-src 'self'`), and works offline after one visit.

## Features

- **12 content types**, in this order: link, text, email, event (vEvent), Instagram, LinkedIn, location, phone, SMS, vCard, WhatsApp, Wi-Fi — each with the correct syntax and escaping.
- **Style and logo.** Code and background colours, dot and eye shapes, quiet zone, and a centre logo (which locks error correction to H).
- **Scan safety net.** Warnings for low contrast, inverted colours, a small quiet zone and very dense codes; `javascript:` and `data:` URLs are refused.
- **Export.** PNG (256–2048 px), vector SVG, copy, native share and print; the preview and the downloaded file come from the same geometry.
- **Saved codes.** Every valid code is saved automatically (with its style) into a list you can reuse or delete, kept in this browser only.
- **Disclaimer on first use**, reopenable from the saved-codes section.
- **Bilingual** Indonesian/English, installable PWA, fully offline.

## Quick start

```bash
git clone https://github.com/fentonmartin/open-qr-generator.git
cd open-qr-generator
npm install
npm run dev        # http://localhost:4321/qr-generator/
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with live reload (no service worker) |
| `npm test` | Unit tests: payloads, renderer geometry, decoder round-trip (jsQR) |
| `npm run build` | Astro build + postbuild (sitemap, service worker, `build.json`) → `dist/` |
| `npm run qa` | Static checks on `dist/`: links, ids, alt text, manifest, precache, branding |
| `npm run check` | `test` + `build` + `qa` |

Requires **Node 22.23.4+** (Astro 7).

## How it works

```
src/lib/qrcodegen.ts    QR engine (Project Nayuki, MIT), pure TypeScript, no dependencies
src/lib/payload.ts      builds and validates the 12 payload types (unit tested)
src/lib/render.ts       matrix → one SVG path, shared by the preview and the PNG export
src/lib/color.ts        contrast and inversion checks
src/scripts/app.ts      the UI: form, live preview, exports, saved codes
src/pages/              index, 404, offline
src/styles/             global.css is the shared chrome; app.css is this page
scripts/postbuild.mjs   base-path links, sitemap, service worker, build.json
public/.htaccess        clean URLs, CSP, caching, 404 for Apache/cPanel
```

The app is served under `/qr-generator`; `BASE` in `src/data/site.mjs` must match `base` in `astro.config.mjs`.

## Privacy

Everything is computed on the device, and no cookie, analytics or third-party script is used. Saved codes live in this browser's `localStorage` (`qr-history`, `qr-ack`); the theme and language use `fen-theme` and `tools-lang`.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; AI coding agents should read [AGENTS.md](AGENTS.md).

## Security

To report a vulnerability, see [SECURITY.md](SECURITY.md). Please do not open a public issue for security problems.

## Credits

QR engine © [Project Nayuki](https://www.nayuki.io/page/qr-code-generator-library) (MIT), see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Fenton Martin.
