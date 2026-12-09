# Changelog

## v26.0.3

First public release of the current QR Generator, in sync with the live tool at <https://lab.fen.my.id/qr-generator>.

- 12 content types: link, text, email, event (vEvent), Instagram, LinkedIn, location, phone, SMS, vCard, WhatsApp, Wi-Fi.
- Style and logo (colours, dot and eye shapes, quiet zone, centre logo) with scan warnings for low contrast, inversion and dense codes.
- Export PNG (256–2048 px) or SVG, copy, share and print; one geometry for preview and export.
- Disclaimer on first use, then every valid code is saved automatically (fields plus style) into a list you can reuse or delete.
- Installable and offline (service worker), bilingual Indonesian/English, ASTRO static build with a strict CSP.
- Shared chrome with the other `open-*` tools; self-hosted fonts; QR engine © Project Nayuki (MIT).
