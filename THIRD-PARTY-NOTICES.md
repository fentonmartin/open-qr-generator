# Third-party notices

## QR Code generator library: Project Nayuki (MIT)

`src/lib/qrcodegen.ts` is the TypeScript implementation from <https://www.nayuki.io/page/qr-code-generator-library>,
Copyright (c) Project Nayuki, MIT License (full notice kept in the file header).

**Only modification:** the last lines add `export default qrcodegen;` so the namespace can be imported as an ES module.
The algorithm code is unchanged.

## Fonts (SIL Open Font License 1.1)

Self-hosted Latin subsets in `public/fonts/`: **Plus Jakarta Sans** (400/500/600/700, Latin static files) and **Inter** (variable, Latin)
(via Fontsource). Licensed under the OFL; no attribution string is required to appear in the UI.

## Dev-only dependencies

Astro, esbuild, node-html-parser, jsQR (independent decoder used by the tests) and their licences
(MIT / Apache-2.0) are listed in `package-lock.json`. None of them ship in `dist/` except Astro's tiny runtime helpers.

## Trademarks

"QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
