# QR Generator

[![License: MIT](https://img.shields.io/badge/License-MIT-111111.svg)](LICENSE)
[![CI](https://github.com/fentonmartin/open-qr-generator/actions/workflows/test.yml/badge.svg)](https://github.com/fentonmartin/open-qr-generator/actions/workflows/test.yml)
![Node](https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)
[![Live](https://img.shields.io/badge/live-tools.fen.my.id-111111)](https://tools.fen.my.id/qr-generator)

Create QR codes for text and URLs, right in your browser. Download the result as PNG or SVG.

**Live:** https://tools.fen.my.id/qr-generator

Part of **open-\*** — a collection of free, open source tools by Fenton Martin. Use, modify, and share them under the [MIT License](LICENSE).

> Nothing you type leaves your browser. The page makes no network requests when you generate a code.

## Features

- Any text or URL, up to the capacity of a version 40 QR code.
- Four error correction levels: Low, Medium, Quartile, High.
- Live preview as you type.
- Download as **PNG** (256, 512, or 1024 px) or **SVG** (vector).
- No account, no tracking, no server.

## Quick start

No installation is needed to use the tool. To run it on your machine:

```bash
git clone https://github.com/fentonmartin/open-qr-generator.git
cd open-qr-generator
npm run serve
```

Open http://localhost:8080.

## Development

The project is plain HTML, CSS, and ES modules. There is no build step and no runtime dependency.

```bash
npm test     # run the unit tests (Node 18+)
```

## How it works

```
index.html     page markup
styles.css     styles (light and dark, follows the system setting)
app.js         UI wiring: reads inputs, renders the preview, handles downloads
qr.js          core logic: builds the QR matrix and renders SVG (no DOM)
vendor/        the QR code library, unchanged except for the module build
test/          unit tests (node:test)
```

The QR matrix comes from the Project Nayuki QR Code generator library (MIT). See [NOTICE.md](NOTICE.md).

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first. AI coding agents should read [AGENTS.md](AGENTS.md).

## Security

To report a vulnerability, see [SECURITY.md](SECURITY.md). Please do not open a public issue for security problems.

## Acknowledgements

- [Project Nayuki](https://www.nayuki.io/) for the QR Code generator library.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Fenton Martin.
