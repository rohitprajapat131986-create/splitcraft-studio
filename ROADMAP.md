# SplitCraft All-in-One Studio — Build Roadmap (`v2.0` -> Full Catalog)

Target: Grow **SplitCraft Studio** into a modular, 100% browser-side, zero-backend All-in-One Studio inspired by the full catalogs of `qilingtools.com/en` (796 tools across 9 categories) and `miniwebtool.com` (2,080+ tools).

## Live Right Now: 81 Working Browser-Side Tools

- **Game-Style Studio Hub (`hub.html`)** — `Ctrl+K` quick search, category chips, category summary cards, `Live Only` toggle, `Favorites Only` toggle, `Random Live Tool` launcher, and `localStorage` XP/Level explorer progress tracker.
- **Image Studio (`index.html`, 10 live v1.0 tools + Grid Maker v1.1)** — Image Splitter Pro, Grid Maker v1.1 (draggable crop border, 0–200px gap fill with color/transparent, gap presets, `photo-full.jpg` in ZIP), Image Resizer, Image Compressor, Crop & Circle Avatar, Rotate/Border/Shadow, Merge & Collage Grid, Add Text & Watermark, Pixel Art & Halftone, Aspect Ratio & DPI Calc, Metadata Inspector & Stripper.
- **Image Studio Batch 2 (`tools/image-batch-2.html`, 16 live v2.1 tools)** — Palette Extractor, Eyedropper, HEIC to JPG/PNG, SVG to PNG, EXIF Reader, Pro Cropper, Batch Compressor, Color Transfer, Line Art Extractor, Background Remover, Rounded Mask, Passport Photo, Photo Filters, Vignette, Jigsaw Pieces, Format Converter.
- **PDF Studio Batch 3 (`tools/pdf-studio.html`, 12 live v2.2 tools)** — Merge PDFs, Extract Pages, Split All Pages, Rotate PDF, Delete Pages, Reorder Pages, PDF to PNG/JPG, Images to PDF, Watermark PDF, Add Page Numbers, PDF Info & Metadata, Extract Text.
- **Audio Studio Batch 4 (`tools/audio-studio.html`, 12 live v2.3 tools)** — Audio Trimmer, Audio to WAV, Volume Booster, Speed Changer, Reverse Audio, Fade In/Out, Merge Audio, Tone Generator, Metronome, BPM Tapper, Waveform Image, Noise Generator.
- **Dev Studio (`tools/dev-studio.html`, 10 live v2.0 tools)** — JSON Formatter & Validator, Base64 Encode/Decode, URL Encode/Decode, JWT Decoder, SHA-256/SHA-1 Hash, UUID v4 Generator, Password Generator, Regex Live Tester, Timestamp Converter, Color Converter (HEX/RGB/HSL).
- **Text & Productivity (`tools/text-productivity.html`, 10 live v2.0 tools)** — Word & Character Counter, Case Converter, Text Diff Checker, Sort/Dedupe & Clean Lines, Find & Replace, Markdown Live Preview, QR Code Generator, Stopwatch & Timer, Random Name Picker Wheel, Slug & Word Frequency.
- **Math, Finance & Science (`tools/math-science.html`, 10 live v2.0 tools)** — Scientific Calculator, Percentage & Discount Calc, EMI/Loan Calculator, SIP & Compound Interest, Quadratic Equation Solver, Fraction Simplifier & GCD/LCM, BMI & BMR Calculator, Unit Converter, Number Base Converter, Age & Date Difference.

## Queued Modular Batches (For Pally / Contributor PRs)

Build one batch at a time in its own branch/PR. Every new tool must be **100% client-side** (no uploads, no backend), pass `node --check`, and be registered in `hub-catalog.js` with `status: "live"`.

### Batch 1 — Grid Maker v1.1 Upgrade (`index.html`) — ✅ Done
Reference: `https://qilingtools.com/en/image/grid`
- Draggable crop border ✅
- Gap slider (`0–200 px`) + transparent/custom gap fill color ✅
- Quick presets (`3x1`, `2x3`, `3x2`, `2x2`, `3x3`, `4x4`) ✅
- Export `photo-full.jpg` alongside individual grid slices in ZIP ✅
- Keep existing v1.0 tools intact ✅

### Batch 2 — Image Studio Expansion (`tools/image-batch-2.html`, target: 110+ more tools) — 🚧 In progress (Part 1: 16 live)
Done in Part 1: color transfer ✅, palette extractor ✅, eyedropper ✅, line art / sketch extractor ✅, background tint remover ✅, jigsaw puzzle maker ✅, rounded mask ✅, passport photo maker ✅, HEIC converter ✅, SVG converter ✅, batch compressor ✅, pro cropper ✅, EXIF reader ✅, photo filters ✅, vignette ✅, format converter ✅
Still queued: collage templates, seal/stamp extractor, AVIF/WebP converter extras, and the rest of the 110+ list

### Batch 3 — PDF Studio Pack (`tools/pdf-studio.html`, target: 74 tools) — 🚧 In progress (Part 1: 12 live)
Client-side libs: `pdf-lib` 1.17.1 (MIT), `pdf.js` 3.11.174 (Apache-2.0) — zero upload
Done in Part 1: merge ✅, extract pages ✅, split all ✅, rotate ✅, delete ✅, reorder ✅, PDF to PNG/JPG ✅, images to PDF ✅, watermark ✅, page numbers ✅, metadata ✅, extract text ✅
Still queued: basic compress, grayscale flatten, booklet/N-up, deskew, page crop/resize, forms and the rest of the 74 list

### Batch 4 — Audio Studio Pack (`tools/audio-studio.html`, target: 54 tools) — 🚧 In progress (Part 1: 12 live)
Client-side: Web Audio API (no extra lib needed for Part 1; howler.js 25.5k★ MIT, Tone.js 15.2k★ MIT, wavesurfer.js 10.5k★ BSD-3 found for later parts)
Done in Part 1: trimmer ✅, audio to WAV ✅, volume booster ✅, speed changer ✅, reverse ✅, fade in/out ✅, merge ✅, tone generator ✅, metronome ✅, BPM tapper ✅, waveform image ✅, noise generator ✅
Still queued: audio converter MP3, pitch shifter, silence trimmer, voice recorder, spectrogram, and the rest of the 54 list

### Batch 5 — Video Studio Pack (`tools/video-studio.html`, target: 53 tools)
Client-side libs: Canvas/MediaRecorder, optional `ffmpeg.wasm` 18.1k★ MIT
- Trim, crop, resize, speed change, mute/extract audio
- Video to GIF / frame snapshot extractor
- Side-by-side compare player & loop preview
- Image slideshow to video exporter

### Batch 6 — Physics & Sims Pack (`tools/physics-studio.html`, target: 196 tools)
Client-side libs found: matter-js 18.9k★ MIT, mathjs 15.1k★ Apache-2.0, KaTeX 20.7k★ MIT
- Projectile motion, pendulum, spring-mass, wave interference
- Optics lens/mirror ray diagrams
- Circuit Ohm's law / RC / divider calculators & oscilloscope demo
- Mechanics, thermodynamics, electromagnetism formula solvers

### Batch 7 — Chemistry Lab Pack (`tools/chemistry-studio.html`, target: 70 tools)
- Chemical equation balancer & molar mass calculator
- Interactive periodic table with element lookup
- pH, buffer, dilution (`M1V1 = M2V2`), and titration calculators
- Ideal gas law, stoichiometry, and unit conversion pack

## Architecture Rules

1. **Single source of truth:** Register every live or queued tool in `hub-catalog.js`.
2. **Modular packs:** Put new tool packs under `tools/<category>.html` using shared `hub-styles.css`.
3. **Never break existing tools:** Do not overwrite or remove working v1.0/v2.0 tools when adding new batches.
4. **Zero backend:** All processing happens locally in the browser using Canvas, Web Crypto, Web Audio, PDF.js/pdf-lib, or WASM.
5. **Syntax check required:** Verify JS syntax (`node --check`) on every modified script before pushing/opening a PR.
6. **Reuse open-source first (Rule 7):** Search GitHub first for a mature, permissively licensed (MIT/Apache-2.0/BSD/ISC) library — prefer high-star (100+★) repos, reuse it, and only build from scratch when nothing suitable exists; pin CDN versions and list them in `CREDITS.md`.
