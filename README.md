<p align="center">
  <a href="https://vauth.github.io/asciium/"><img src="assets/img/favicon.svg" alt="Asciium logo" width="96" height="96"></a>
</p>

<h1 align="center">Asciium</h1>

<p align="center">
  <img src="https://img.shields.io/badge/live-vauth.github.io%2Fasciium-d4a437?style=flat&labelColor=14171c" alt="Live at vauth.github.io/asciium">
  <img src="https://img.shields.io/badge/build-none-d4a437?style=flat&labelColor=14171c" alt="No build step">
  <img src="https://img.shields.io/badge/dependencies-none-d4a437?style=flat&labelColor=14171c" alt="No dependencies">
  <img src="https://img.shields.io/badge/runs-100%25%20local-d4a437?style=flat&labelColor=14171c" alt="Runs 100% locally">
</p>

<p align="center"><b>Medieval ASCII Software.</b> Forge images and video into glyph art, right in your browser.</p>

<p align="center">
  <a href="https://vauth.github.io/asciium/"><img src="assets/img/screenshot.png" alt="Asciium on laptop and Android — a castle forged in Elder Runes" width="100%"></a>
</p>

## Features

- **48 character sets across 11 categories** — runes, braille, blocks, cards, languages, Unicode and more, with live glyph previews, category filter and search
- **Image and video import** — open, drag and drop, or paste; video is forged frame by frame, live
- **Full tuning** — depth (tonal steps), cell size, character offset, brightness, contrast and invert
- **Custom glyph injection** — forge up to 10 of your own characters into the active ramp
- **Colour modes** — 10 built-in palettes, single ink, or the original colours, with a proper custom colour picker (saturation area, hue, hex, RGB, HSL, swatches, recent colours)
- **Transparent or custom background** — real alpha is preserved end to end, including in exports
- **8-effect post-processing stack** — toggle, intensity and reorder
- **Presets** — built-in presets plus your own, saved in the browser, exportable and importable as a file
- **Export** — PNG (with scale), true character-grid TXT, copy TXT to clipboard, and WebM recording
- **Uniform desktop and Android UI** — same layout, order and controls everywhere; on narrow screens the canvas stays sticky while settings scroll, so changes are visible live
- **Private by design** — everything runs locally in your browser. No uploads, no accounts, no tracking

## How to use

1. **Import** — open an image or video, drop it anywhere on the page, or paste it. (`Ctrl O`)
2. **Glyphs** — pick a character set, or inject your own custom glyphs.
3. **Tune** — set depth, cell size, offset, brightness and contrast until the tones sit right.
4. **Colour** — choose a palette, a single ink, or the original colours, and set the background.
5. **Effects** — stack post-processing effects and reorder them.
6. **Export** — download PNG, TXT or WebM, or copy the character grid. (`Ctrl E` exports PNG)

## How to run

Open the [live demo](https://vauth.github.io/asciium/), or run it locally:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

No build step and no dependencies. GitHub Pages, Cloudflare Pages and any static file host work as is.

## Tech stack

- **HTML5** — semantic markup, Canvas 2D rendering
- **CSS3** — one shared design-token system, fluid responsive layout, no framework
- **Vanilla JavaScript** — no libraries, no bundler, no build step
- **Web APIs** — File, Drag and Drop, Clipboard, MediaRecorder (WebM/MP4 export), localStorage (presets and recent colours)

## Limits

- Supported input formats depend on your browser. PNG, JPG and WebP images and MP4/WebM video work in current Chrome, Edge, Firefox and Safari.
- WebM recording depends on `MediaRecorder` support; where WebM is unavailable the export falls back to MP4, and some browsers cannot record at all.
- Very large images and high-resolution video are heavier to forge live; smaller cell sizes increase the glyph count and the render cost.
- TXT export is a true character grid; view it in a monospace font to keep the artwork aligned.
- Presets and recent colours are stored in your browser's localStorage, so they do not sync between devices. Use preset export/import to move them.
- Page zoom is intentionally disabled so the editor behaves like an app on touch devices.
