# Credits — Third-Party Open-Source Libraries

All third-party code reused in SplitCraft Studio is loaded client-side from a pinned CDN version (never copied from closed-source sites) under a permissive license.

| Library | Version | License | Repository | Used for |
|---|---|---|---|---|
| JSZip | 3.10.1 | MIT (dual-licensed MIT OR GPL-3.0-or-later; used under MIT) | https://github.com/Stuk/jszip | ZIP exports (`index.html`, `image-batch-2.html`, `pdf-studio.html`, `video-studio.html`) |
| jsPDF | 2.5.1 | MIT | https://github.com/parallax/jsPDF | Multi-sheet poster PDF export (`index.html`) |
| cropperjs | 1.6.2 | MIT | https://github.com/fengyuanchen/cropperjs | Pro Cropper (`tools/image-batch-2.html`) |
| color-thief | 2.3.2 | MIT | https://github.com/lokesh/color-thief | Palette Extractor (`tools/image-batch-2.html`) |
| browser-image-compression | 2.0.2 | MIT | https://github.com/Donaldcwl/browser-image-compression | Batch Compressor (`tools/image-batch-2.html`) |
| exifr | 7.1.3 | MIT | https://github.com/MikeKovarik/exifr | EXIF Reader (`tools/image-batch-2.html`) |
| heic2any | 0.0.4 | MIT | https://github.com/alexcorvi/heic2any | HEIC to JPG/PNG (`tools/image-batch-2.html`) |
| pdf-lib | 1.17.1 | MIT | https://github.com/Hopding/pdf-lib | PDF Studio tools (`tools/pdf-studio.html`) |
| pdf.js (pdfjs-dist) | 3.11.174 | Apache-2.0 | https://github.com/mozilla/pdf.js | PDF rendering + text extraction (`tools/pdf-studio.html`) |
| gif.js | 0.2.0 | MIT | https://github.com/jnordberg/gif.js | Video to GIF (`tools/video-studio.html`) |
| Inter (Google Fonts) | pinned via Google Fonts CSS | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Inter | UI font |
| JetBrains Mono (Google Fonts) | pinned via Google Fonts CSS | SIL Open Font License 1.1 | https://fonts.google.com/specimen/JetBrains+Mono | Monospace font |

Loaded via jsDelivr in the tool pages:
- `https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js`
- `https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js`
- `https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js`
- `https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js`
- `https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.min.js`

Physics Studio (`tools/physics-studio.html`) uses plain Canvas 2D and standard formulas only, so it adds no third-party dependency.
