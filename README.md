<div align="center">

# SplitCraft Studio

**750+ free browser tools. Zero backend, zero uploads, zero sign-up, zero ads.**

[![Live Hub](https://img.shields.io/badge/Open%20Studio-Hub-6366f1?style=for-the-badge)](https://rohitprajapat131986-create.github.io/splitcraft-studio/hub.html)
[![Tools](https://img.shields.io/badge/tools-747%2B%20live-22c55e?style=for-the-badge)](#whats-inside)
[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)
[![No Backend](https://img.shields.io/badge/backend-none-0ea5e9?style=for-the-badge)](#why-it-is-different)

[**Open the Hub →**](https://rohitprajapat131986-create.github.io/splitcraft-studio/hub.html)

</div>

## Why it is different

- Everything runs **inside your browser** — files never leave your device
- **No server, no database, no API keys, no tracking script**
- Works from a static host (GitHub Pages) as plain HTML/CSS/JS
- MIT licensed, free forever

## What's inside

| Studio | Tools | Examples |
|---|---|---|
| 🖼️ Image | 27+ | Grid splitter, batch compress, background remover, passport photo, cropper |
| 💻 Dev | 92+ | JSON / SQL / YAML / XML formatters, JWT, regex, curl→fetch, UUID, hex dump |
| ⚡ Text | 64+ | Case converters, SEO meta tags, SRT tools, CSV↔JSON, word cloud |
| 📐 Math & Finance | 400+ | Unit converters, GST, EMI/SIP, tax regimes, GPA, health & medical calculators |
| 📄 PDF | 12+ | Merge, split, rotate, watermark, images→PDF, extract text |
| 🎵 Audio | 12+ | Trim, WAV convert, speed, fade, waveform, BPM tapper |
| 🎬 Video | 12+ | Trim, speed, frames, GIF, rotate, storyboard |
| ⚛️ Physics | 18+ | Projectile, pendulum, lens, Ohm's law, orbital speed, simulations |
| 🧪 Chemistry | 16+ | Periodic table, molar mass, balancer, pH, titration, half-life |

Counts update automatically from the catalog (`hub-catalog*.js`).

## Open the hub

1. Go to **https://rohitprajapat131986-create.github.io/splitcraft-studio/hub.html**
2. Search or pick a category, hit *Open*
3. Everything runs locally — bookmark it, works offline once cached by your browser

## Repo layout

```
hub.html              # all-in-one hub that lists every tool
hub-catalog*.js       # per-batch tool catalog (id, category, name, url)
tools/                # each studio page + its engine and data files
index.html, app.js    # original image splitter studio
ROADMAP.md            # batch plan toward 2,000+ tools
CREDITS.md            # open-source libraries and licenses
```

## Build rules

- 100% client-side · no backend · no network calls with your data
- One feature branch + PR per batch; existing tools are never removed
- Open-source first: permissive licenses only (MIT, Apache-2.0, BSD, ISC)
- Every new JS file is syntax-checked, every tool tested with zero/empty/negative input

## Roadmap

See [ROADMAP.md](ROADMAP.md). Current target: **2,000+ tools** across image, dev, text, math, pdf, audio, video, physics, chemistry.

## Credits

Third-party libraries (JSZip, jsPDF, pdf-lib, pdf.js, cropperjs, gif.js and others) are listed with versions and licenses in [CREDITS.md](CREDITS.md).

## License

[MIT](LICENSE) © SplitCraft Studio
