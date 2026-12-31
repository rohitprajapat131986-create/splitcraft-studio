# Credits — Third-Party Open-Source Libraries

All third-party code reused in SplitCraft Studio is loaded client-side from a pinned CDN version (never copied from closed-source sites) under a permissive license.

| Library | Version | License | Repository | Used for |
|---|---|---|---|---|
| JSZip | 3.10.1 | MIT (dual-licensed MIT OR GPL-3.0-or-later; used under MIT) | https://github.com/Stuk/jszip | ZIP export of split tiles + `photo-full.jpg` (`index.html`) |
| jsPDF | 2.5.1 | MIT | https://github.com/parallax/jsPDF | Multi-sheet poster PDF export (`index.html`) |
| cropperjs | 1.6.2 | MIT | https://github.com/fengyuanchen/cropperjs | Pro Cropper (`tools/image-batch-2.html`) |
| color-thief | 2.3.2 | MIT | https://github.com/lokesh/color-thief | Palette Extractor (`tools/image-batch-2.html`) |
| browser-image-compression | 2.0.2 | MIT | https://github.com/Donaldcwl/browser-image-compression | Batch Compressor (`tools/image-batch-2.html`) |
| exifr | 7.1.3 | MIT | https://github.com/MikeKovarik/exifr | EXIF Reader (`tools/image-batch-2.html`) |
| heic2any | 0.0.4 | MIT | https://github.com/alexcorvi/heic2any | HEIC to JPG/PNG (`tools/image-batch-2.html`) |
| Inter (Google Fonts) | pinned via Google Fonts CSS | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Inter | UI font |
| JetBrains Mono (Google Fonts) | pinned via Google Fonts CSS | SIL Open Font License 1.1 | https://fonts.google.com/specimen/JetBrains+Mono | Monospace font |

Loaded in `index.html` via:
- `https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js`
- `https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js`
