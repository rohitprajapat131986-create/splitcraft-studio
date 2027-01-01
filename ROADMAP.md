# SplitCraft All-in-One Studio — Build Roadmap (`2,011 LIVE` ✅)

Target: Grow **SplitCraft Studio** into a modular, 100% browser-side, zero-backend All-in-One Studio inspired by the full catalogs of `qilingtools.com/en` (796 tools) and `miniwebtool.com` (2,080+ tools).

## Live Right Now: 2,011 Working Browser-Side Tools (Batches 1–14 Complete)

- **Math & Finance:** 1,066 live tools
- **Dev Studio:** 252 live tools
- **Text & Productivity:** 251 live tools
- **Physics & Sims:** 243 live tools
- **Chemistry Lab:** 111 live tools
- **Image Studio:** 52 live tools
- **PDF Studio:** 12 live tools
- **Audio Studio:** 12 live tools
- **Video Studio:** 12 live tools
- **Queued:** 6 tools (`2,017` total catalog entries)

### Recent Milestone Batches (Batches 8–14)
- **Batch 8 (`mega-suite.js`):** +100 tools (227 live)
- **Batch 9 (`mega-suite-b9.js`):** +300 tools (527 live)
- **Batch 10 (`mega-suite-b10.js`):** +94 tools (621 live)
- **Batch 11 (`hub-catalog-b11*.js`):** +126 tools (747 live)
- **Batch 12 (`hub-catalog-b12.js`):** Multi-page hash-routed site + Obsidian Precision Bento UI upgrade
- **Batch 13 (`hub-catalog-b13.js`):** Expansion pack pushing past 1,011 live
- **Batch 14 (`mega-suite-b14.js` + `b14-*.js`):** +1,000 new browser-side tools (**2,011 LIVE**, 2,000+ milestone achieved ✅)

---

## Original Modular Architecture & Batches 1–7 History

### Batch 1 — Grid Maker v1.1 Upgrade (`index.html`) — ✅ Done
Reference: `https://qilingtools.com/en/image/grid`
- Draggable crop border ✅
- Gap slider (`0–200 px`) + transparent/custom gap fill color ✅
- Quick presets (`3x1`, `2x3`, `3x2`, `2x2`, `3x3`, `4x4`) ✅
- Export `photo-full.jpg` alongside individual grid slices in ZIP ✅
- Keep existing v1.0 tools intact ✅

### Batch 2 — Image Studio Expansion (`tools/image-batch-2.html`, Part 1: 16 live) — ✅ Done
Done: color transfer, palette extractor, eyedropper, line art / sketch extractor, background tint remover, jigsaw puzzle maker, rounded mask, passport photo maker, HEIC converter, SVG converter, batch compressor, pro cropper, EXIF reader, photo filters, vignette, format converter.

### Batch 3 — PDF Studio Pack (`tools/pdf-studio.html`, 12 live) — ✅ Done
Client-side libs: `pdf-lib` 1.17.1 (MIT), `pdf.js` 3.11.174 (Apache-2.0) — zero upload
Done: merge, extract pages, split all, rotate, delete, reorder, PDF to PNG/JPG, images to PDF, watermark, page numbers, metadata, extract text.

### Batch 4 — Audio Studio Pack (`tools/audio-studio.html`, 12 live) — ✅ Done
Client-side: Web Audio API
Done: trimmer, audio to WAV, volume booster, speed changer, reverse, fade in/out, merge, tone generator, metronome, BPM tapper, waveform image, noise generator.

### Batch 5 — Video Studio Pack (`tools/video-studio.html`, 12 live) — ✅ Done
Client-side libs: Canvas/MediaRecorder, `gif.js` 0.2.0 (MIT)
Done: trim, crop, resize, speed change, mute/extract audio, video to GIF, frame snapshot extractor, storyboard.

### Batch 6 — Physics & Sims Pack (`tools/physics-studio.html`, expanded to 243 live) — ✅ Done
Done: projectile motion, pendulum, spring-mass, wave interference, optics, circuits, mechanics, thermodynamics, electromagnetism formula solvers.

### Batch 7 — Chemistry Lab Pack (`tools/chemistry-studio.html`, expanded to 111 live) — ✅ Done
Done: chemical equation balancer, molar mass calculator, interactive periodic table, pH, buffer, dilution (`M1V1 = M2V2`), titration, ideal gas law, stoichiometry.

## Architecture Rules

1. **Single source of truth:** Register every live or queued tool in `hub-catalog*.js`.
2. **Modular packs:** Put new tool packs under `tools/<category>.html` using shared `hub-styles.css`.
3. **Never break existing tools:** Do not overwrite or remove working tools when adding new batches.
4. **Zero backend:** All processing happens locally in the browser using Canvas, Web Crypto, Web Audio, PDF.js/pdf-lib, or WASM.
5. **Syntax check required:** Verify JS syntax (`node --check`) on every modified script before pushing/opening a PR.
6. **Reuse open-source first (Rule 7):** Search GitHub first for a mature, permissively licensed (MIT/Apache-2.0/BSD/ISC) library — prefer high-star (100+★) repos, reuse it, and only build from scratch when nothing suitable exists; pin CDN versions and list them in `CREDITS.md`.
