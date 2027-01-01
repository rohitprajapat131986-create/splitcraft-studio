// SplitCraft All-in-One Studio Catalog (v2.0)
// Single source of truth for categories, live tools, and queued roadmap batches.
// Every "live" entry opens a real, working 100% browser-side tool.

window.STUDIO_CATEGORIES = [
  { id: "all", name: "All Categories", icon: "🎮", totalTarget: 796 },
  { id: "image", name: "Image Studio", icon: "🖼️", totalTarget: 122 },
  { id: "dev", name: "Dev Studio", icon: "💻", totalTarget: 97 },
  { id: "text", name: "Text & Productivity", icon: "⚡", totalTarget: 110 },
  { id: "math", name: "Math & Finance", icon: "📐", totalTarget: 93 },
  { id: "pdf", name: "PDF Studio", icon: "📄", totalTarget: 74 },
  { id: "audio", name: "Audio Studio", icon: "🎵", totalTarget: 54 },
  { id: "video", name: "Video Studio", icon: "🎬", totalTarget: 53 },
  { id: "physics", name: "Physics & Sims", icon: "⚛️", totalTarget: 196 },
  { id: "chemistry", name: "Chemistry Lab", icon: "🧪", totalTarget: 70 }
];

window.STUDIO_TOOLS = [
  // IMAGE STUDIO (11 LIVE in index.html + 16 LIVE Batch 2 in tools/image-batch-2.html)
  { id: "img-splitter", cat: "image", name: "Image Splitter Pro", desc: "Split photos into custom grids (2x2, 3x3, 4x4, 1x3, custom) and export ZIP/PDF.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-grid-maker-v11", cat: "image", name: "Grid Maker v1.1 (Gap + Crop)", desc: "Splitter upgrade: draggable crop border, 0-200px gap fill (color or transparent), 3x1/2x3/3x2 presets, photo-full.jpg in ZIP.", url: "index.html", status: "live", tag: "v1.1" },
  { id: "img-resizer", cat: "image", name: "Image Resizer", desc: "Resize images by px or percentage with aspect ratio lock.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-compressor", cat: "image", name: "Image Compressor", desc: "Shrink JPG, PNG, and WebP sizes directly in your browser.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-crop-avatar", cat: "image", name: "Crop & Circle Avatar", desc: "Square/ratio cropper plus crisp circular profile avatar export.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-rotate-border", cat: "image", name: "Rotate, Border & Shadow", desc: "Rotate, flip, add clean borders, rounded corners, and shadows.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-collage", cat: "image", name: "Merge & Collage Grid", desc: "Combine multiple images into a neat horizontal, vertical, or grid collage.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-watermark", cat: "image", name: "Add Text & Watermark", desc: "Stamp custom text overlays and tiled watermarks on photos.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-pixel-art", cat: "image", name: "Pixel Art & Halftone", desc: "Turn images into retro pixel art or dot halftone posters.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-dpi-calc", cat: "image", name: "Aspect Ratio & DPI Calc", desc: "Calculate exact aspect ratios, print sizes, and DPI scaling.", url: "index.html", status: "live", tag: "v1.0" },
  { id: "img-metadata", cat: "image", name: "Metadata Inspector & Stripper", desc: "Inspect file details and export clean images without EXIF metadata.", url: "index.html", status: "live", tag: "v1.0" },

  // IMAGE STUDIO BATCH 2 (16 LIVE in tools/image-batch-2.html)
  { id: "img-b2-palette", cat: "image", name: "Palette Extractor", desc: "Dominant color palette from any image (color-thief).", url: "tools/image-batch-2.html#palette", status: "live", tag: "v2.1" },
  { id: "img-b2-eyedropper", cat: "image", name: "Eyedropper", desc: "Click the image to grab the exact pixel color and hex.", url: "tools/image-batch-2.html#eyedropper", status: "live", tag: "v2.1" },
  { id: "img-b2-heic", cat: "image", name: "HEIC to JPG/PNG", desc: "Convert iPhone HEIC/HEIF photos in the browser (heic2any).", url: "tools/image-batch-2.html#heic", status: "live", tag: "v2.1" },
  { id: "img-b2-svg", cat: "image", name: "SVG to PNG", desc: "Rasterize SVG files to PNG at 1x-4x scale.", url: "tools/image-batch-2.html#svg", status: "live", tag: "v2.1" },
  { id: "img-b2-exif", cat: "image", name: "EXIF Reader", desc: "Read EXIF/GPS metadata from photos (exifr).", url: "tools/image-batch-2.html#exif", status: "live", tag: "v2.1" },
  { id: "img-b2-cropper", cat: "image", name: "Pro Cropper", desc: "Aspect-ratio crop with zoom and rotate (cropperjs).", url: "tools/image-batch-2.html#cropper", status: "live", tag: "v2.1" },
  { id: "img-b2-compress", cat: "image", name: "Batch Compressor", desc: "Compress many images at once and download a ZIP.", url: "tools/image-batch-2.html#compress", status: "live", tag: "v2.1" },
  { id: "img-b2-colortransfer", cat: "image", name: "Color Transfer", desc: "Apply one photo's color mood to another (mean/std transfer).", url: "tools/image-batch-2.html#colortransfer", status: "live", tag: "v2.1" },
  { id: "img-b2-lineart", cat: "image", name: "Line Art Extractor", desc: "Turn photos into pencil sketch / line art.", url: "tools/image-batch-2.html#lineart", status: "live", tag: "v2.1" },
  { id: "img-b2-bgremove", cat: "image", name: "Background Remover", desc: "Make the corner background color transparent by tolerance.", url: "tools/image-batch-2.html#bgremove", status: "live", tag: "v2.1" },
  { id: "img-b2-rounded", cat: "image", name: "Rounded Mask", desc: "Rounded-corner transparent PNG mask.", url: "tools/image-batch-2.html#rounded", status: "live", tag: "v2.1" },
  { id: "img-b2-passport", cat: "image", name: "Passport Photo", desc: "35x45mm, 2x2in, 33x48mm crops at 300 DPI.", url: "tools/image-batch-2.html#passport", status: "live", tag: "v2.1" },
  { id: "img-b2-filters", cat: "image", name: "Photo Filters", desc: "Brightness, contrast, saturation, hue, grayscale, sepia.", url: "tools/image-batch-2.html#filters", status: "live", tag: "v2.1" },
  { id: "img-b2-vignette", cat: "image", name: "Vignette", desc: "Darken photo edges with a radial vignette.", url: "tools/image-batch-2.html#vignette", status: "live", tag: "v2.1" },
  { id: "img-b2-jigsaw", cat: "image", name: "Jigsaw Pieces", desc: "Split an image into interlocking jigsaw pieces (ZIP).", url: "tools/image-batch-2.html#jigsaw", status: "live", tag: "v2.1" },
  { id: "img-b2-convert", cat: "image", name: "Format Converter", desc: "Batch convert PNG / JPG / WebP and download a ZIP.", url: "tools/image-batch-2.html#convert", status: "live", tag: "v2.1" },

  // PDF STUDIO BATCH 3 (12 LIVE in tools/pdf-studio.html)
  { id: "pdf-merge", cat: "pdf", name: "Merge PDFs", desc: "Combine several PDFs into one file (pdf-lib).", url: "tools/pdf-studio.html#merge", status: "live", tag: "v2.2" },
  { id: "pdf-extract", cat: "pdf", name: "Extract Pages", desc: "Keep selected pages (e.g. 1-3,5) as a new PDF.", url: "tools/pdf-studio.html#extract", status: "live", tag: "v2.2" },
  { id: "pdf-splitall", cat: "pdf", name: "Split All Pages", desc: "Split every page into its own PDF (ZIP).", url: "tools/pdf-studio.html#splitall", status: "live", tag: "v2.2" },
  { id: "pdf-rotate", cat: "pdf", name: "Rotate PDF", desc: "Rotate all pages 90/180/270 degrees.", url: "tools/pdf-studio.html#rotate", status: "live", tag: "v2.2" },
  { id: "pdf-delete", cat: "pdf", name: "Delete Pages", desc: "Remove selected pages from a PDF.", url: "tools/pdf-studio.html#delete", status: "live", tag: "v2.2" },
  { id: "pdf-reorder", cat: "pdf", name: "Reorder Pages", desc: "Rearrange pages in a custom order.", url: "tools/pdf-studio.html#reorder", status: "live", tag: "v2.2" },
  { id: "pdf-toimg", cat: "pdf", name: "PDF to PNG/JPG", desc: "Render PDF pages to images (ZIP, pdf.js).", url: "tools/pdf-studio.html#toimg", status: "live", tag: "v2.2" },
  { id: "pdf-fromimg", cat: "pdf", name: "Images to PDF", desc: "Combine images into one PDF (pdf-lib).", url: "tools/pdf-studio.html#fromimg", status: "live", tag: "v2.2" },
  { id: "pdf-watermark", cat: "pdf", name: "Watermark PDF", desc: "Stamp text watermark on every page.", url: "tools/pdf-studio.html#watermark", status: "live", tag: "v2.2" },
  { id: "pdf-pagenum", cat: "pdf", name: "Add Page Numbers", desc: "Add page numbers to the bottom of every page.", url: "tools/pdf-studio.html#pagenum", status: "live", tag: "v2.2" },
  { id: "pdf-metadata", cat: "pdf", name: "PDF Info & Metadata", desc: "Inspect and edit PDF title/author metadata.", url: "tools/pdf-studio.html#metadata", status: "live", tag: "v2.2" },
  { id: "pdf-text", cat: "pdf", name: "Extract Text", desc: "Pull text out of a PDF and download a .txt (pdf.js).", url: "tools/pdf-studio.html#text", status: "live", tag: "v2.2" },

  // AUDIO STUDIO BATCH 4 (12 LIVE in tools/audio-studio.html)
  { id: "aud-trim", cat: "audio", name: "Audio Trimmer", desc: "Cut audio by start/end seconds and download WAV.", url: "tools/audio-studio.html#trim", status: "live", tag: "v2.3" },
  { id: "aud-towav", cat: "audio", name: "Audio to WAV", desc: "Decode MP3/M4A/OGG in the browser and export WAV.", url: "tools/audio-studio.html#towav", status: "live", tag: "v2.3" },
  { id: "aud-gain", cat: "audio", name: "Volume Booster", desc: "Boost or lower audio volume by percentage.", url: "tools/audio-studio.html#gain", status: "live", tag: "v2.3" },
  { id: "aud-speed", cat: "audio", name: "Speed Changer", desc: "Speed up or slow audio 0.5x-2x.", url: "tools/audio-studio.html#speed", status: "live", tag: "v2.3" },
  { id: "aud-reverse", cat: "audio", name: "Reverse Audio", desc: "Play audio backwards and download WAV.", url: "tools/audio-studio.html#reverse", status: "live", tag: "v2.3" },
  { id: "aud-fade", cat: "audio", name: "Fade In / Out", desc: "Add fade-in and fade-out to audio.", url: "tools/audio-studio.html#fade", status: "live", tag: "v2.3" },
  { id: "aud-merge", cat: "audio", name: "Merge Audio", desc: "Join several audio files back to back (WAV).", url: "tools/audio-studio.html#merge", status: "live", tag: "v2.3" },
  { id: "aud-tone", cat: "audio", name: "Tone Generator", desc: "Sine/square/saw/triangle tone with play and WAV download.", url: "tools/audio-studio.html#tone", status: "live", tag: "v2.3" },
  { id: "aud-metronome", cat: "audio", name: "Metronome", desc: "Render a click-track WAV at any BPM.", url: "tools/audio-studio.html#metronome", status: "live", tag: "v2.3" },
  { id: "aud-bpmtap", cat: "audio", name: "BPM Tapper", desc: "Tap the beat to measure BPM.", url: "tools/audio-studio.html#bpmtap", status: "live", tag: "v2.3" },
  { id: "aud-waveform", cat: "audio", name: "Waveform Image", desc: "Render audio waveform to a PNG.", url: "tools/audio-studio.html#waveform", status: "live", tag: "v2.3" },
  { id: "aud-noise", cat: "audio", name: "Noise Generator", desc: "White, pink or brown noise generator (WAV).", url: "tools/audio-studio.html#noise", status: "live", tag: "v2.3" },

  // VIDEO STUDIO BATCH 5 (12 LIVE in tools/video-studio.html)
  { id: "vid-info", cat: "video", name: "Video Inspector", desc: "Duration, resolution, aspect ratio and file size.", url: "tools/video-studio.html#info", status: "live", tag: "v2.4" },
  { id: "vid-trim", cat: "video", name: "Video Trimmer", desc: "Cut a clip by start/end seconds (WebM).", url: "tools/video-studio.html#trim", status: "live", tag: "v2.4" },
  { id: "vid-speed", cat: "video", name: "Video Speed", desc: "Speed up or slow down a video 0.5x-2x.", url: "tools/video-studio.html#speed", status: "live", tag: "v2.4" },
  { id: "vid-resize", cat: "video", name: "Video Resize", desc: "Re-render at a smaller resolution to cut size.", url: "tools/video-studio.html#resize", status: "live", tag: "v2.4" },
  { id: "vid-frames", cat: "video", name: "Frames Extractor", desc: "Grab a frame every N seconds as PNGs in a ZIP.", url: "tools/video-studio.html#frames", status: "live", tag: "v2.4" },
  { id: "vid-thumb", cat: "video", name: "Thumbnail Grabber", desc: "Save any frame of a video as a PNG thumbnail.", url: "tools/video-studio.html#thumb", status: "live", tag: "v2.4" },
  { id: "vid-slideshow", cat: "video", name: "Images to Video", desc: "Turn images into a slideshow video (WebM).", url: "tools/video-studio.html#slideshow", status: "live", tag: "v2.4" },
  { id: "vid-audio", cat: "video", name: "Extract Audio", desc: "Pull the audio track out of a video as WAV.", url: "tools/video-studio.html#audio", status: "live", tag: "v2.4" },
  { id: "vid-mute", cat: "video", name: "Mute Video", desc: "Render a copy with the audio removed.", url: "tools/video-studio.html#mute", status: "live", tag: "v2.4" },
  { id: "vid-rotate", cat: "video", name: "Rotate / Flip Video", desc: "Rotate 90/180/270 or mirror a video.", url: "tools/video-studio.html#rotate", status: "live", tag: "v2.4" },
  { id: "vid-gif", cat: "video", name: "Video to GIF", desc: "Make an animated GIF from video frames (gif.js).", url: "tools/video-studio.html#gif", status: "live", tag: "v2.4" },
  { id: "vid-storyboard", cat: "video", name: "Storyboard Sheet", desc: "12-frame contact sheet PNG with timestamps.", url: "tools/video-studio.html#storyboard", status: "live", tag: "v2.4" },

  // DEV STUDIO (10 LIVE in tools/dev-studio.html)
  { id: "dev-json", cat: "dev", name: "JSON Formatter & Validator", desc: "Pretty print, minify, validate, and copy JSON instantly.", url: "tools/dev-studio.html#json", status: "live", tag: "v2.0" },
  { id: "dev-base64", cat: "dev", name: "Base64 Encode / Decode", desc: "UTF-8 safe Base64 encoder and decoder.", url: "tools/dev-studio.html#base64", status: "live", tag: "v2.0" },
  { id: "dev-url", cat: "dev", name: "URL Encode / Decode", desc: "Encode or decode query parameters and full URLs.", url: "tools/dev-studio.html#url", status: "live", tag: "v2.0" },
  { id: "dev-jwt", cat: "dev", name: "JWT Decoder", desc: "Inspect JWT header, payload JSON, and expiry status locally.", url: "tools/dev-studio.html#jwt", status: "live", tag: "v2.0" },
  { id: "dev-hash", cat: "dev", name: "SHA-256 / SHA-1 Hash", desc: "Generate cryptographic hashes via Web Crypto API.", url: "tools/dev-studio.html#hash", status: "live", tag: "v2.0" },
  { id: "dev-uuid", cat: "dev", name: "UUID v4 Generator", desc: "Generate 1 to 20 random UUIDs with one-click copy.", url: "tools/dev-studio.html#uuid", status: "live", tag: "v2.0" },
  { id: "dev-password", cat: "dev", name: "Password Generator", desc: "Strong random passwords with custom length and strength meter.", url: "tools/dev-studio.html#password", status: "live", tag: "v2.0" },
  { id: "dev-regex", cat: "dev", name: "Regex Live Tester", desc: "Test regular expressions with flags and inspect all matches.", url: "tools/dev-studio.html#regex", status: "live", tag: "v2.0" },
  { id: "dev-timestamp", cat: "dev", name: "Timestamp Converter", desc: "Convert Unix timestamps to readable local/UTC dates and back.", url: "tools/dev-studio.html#timestamp", status: "live", tag: "v2.0" },
  { id: "dev-color", cat: "dev", name: "Color Converter (HEX/RGB/HSL)", desc: "Live color swatch and instant conversion between HEX, RGB, and HSL.", url: "tools/dev-studio.html#color", status: "live", tag: "v2.0" },

  // TEXT & PRODUCTIVITY (10 LIVE in tools/text-productivity.html)
  { id: "txt-counter", cat: "text", name: "Word & Character Counter", desc: "Counts words, chars, sentences, paragraphs, and reading time.", url: "tools/text-productivity.html#counter", status: "live", tag: "v2.0" },
  { id: "txt-case", cat: "text", name: "Case Converter", desc: "Switch between UPPER, lower, Title, camelCase, snake_case, kebab-case.", url: "tools/text-productivity.html#case", status: "live", tag: "v2.0" },
  { id: "txt-diff", cat: "text", name: "Text Diff Checker", desc: "Compare two texts line by line and spot added or removed lines.", url: "tools/text-productivity.html#diff", status: "live", tag: "v2.0" },
  { id: "txt-sort", cat: "text", name: "Sort, Dedupe & Clean Lines", desc: "Sort A-Z/Z-A, remove duplicates, trim whitespace, drop blank lines.", url: "tools/text-productivity.html#sort", status: "live", tag: "v2.0" },
  { id: "txt-replace", cat: "text", name: "Find & Replace", desc: "Bulk replace text or regex patterns with match count.", url: "tools/text-productivity.html#replace", status: "live", tag: "v2.0" },
  { id: "txt-markdown", cat: "text", name: "Markdown Live Preview", desc: "Write Markdown and see clean rendered HTML side by side.", url: "tools/text-productivity.html#markdown", status: "live", tag: "v2.0" },
  { id: "txt-qr", cat: "text", name: "QR Code Generator", desc: "Create downloadable QR codes for links, text, or Wi-Fi.", url: "tools/text-productivity.html#qr", status: "live", tag: "v2.0" },
  { id: "txt-timer", cat: "text", name: "Stopwatch & Timer", desc: "Lap stopwatch plus countdown timer with instant sound alert.", url: "tools/text-productivity.html#timer", status: "live", tag: "v2.0" },
  { id: "txt-wheel", cat: "text", name: "Random Name Picker Wheel", desc: "Spin an animated canvas wheel to pick a fair winner.", url: "tools/text-productivity.html#wheel", status: "live", tag: "v2.0" },
  { id: "txt-slug", cat: "text", name: "Slug & Word Frequency", desc: "Generate SEO URL slugs and inspect top repeated words.", url: "tools/text-productivity.html#slug", status: "live", tag: "v2.0" },

  // MATH, FINANCE & SCIENCE (10 LIVE in tools/math-science.html)
  { id: "math-calc", cat: "math", name: "Scientific Calculator", desc: "Quick arithmetic, powers, roots, trig, logs, and constants.", url: "tools/math-science.html#calc", status: "live", tag: "v2.0" },
  { id: "math-percent", cat: "math", name: "Percentage & Discount Calc", desc: "Calculate discounts, tax, % change, and X% of Y.", url: "tools/math-science.html#percent", status: "live", tag: "v2.0" },
  { id: "math-emi", cat: "math", name: "EMI / Loan Calculator", desc: "Monthly EMI, total interest, and total payable breakdown.", url: "tools/math-science.html#emi", status: "live", tag: "v2.0" },
  { id: "math-sip", cat: "math", name: "SIP & Compound Interest", desc: "Estimate wealth growth for monthly SIP or lump sum compounding.", url: "tools/math-science.html#sip", status: "live", tag: "v2.0" },
  { id: "math-quad", cat: "math", name: "Quadratic Equation Solver", desc: "Solve ax² + bx + c = 0 with discriminant and step-by-step roots.", url: "tools/math-science.html#quad", status: "live", tag: "v2.0" },
  { id: "math-fraction", cat: "math", name: "Fraction Simplifier & GCD/LCM", desc: "Simplify fractions and compute GCD and LCM instantly.", url: "tools/math-science.html#fraction", status: "live", tag: "v2.0" },
  { id: "math-bmi", cat: "math", name: "BMI & BMR Calculator", desc: "Body mass index category and daily calorie estimate.", url: "tools/math-science.html#bmi", status: "live", tag: "v2.0" },
  { id: "math-unit", cat: "math", name: "Unit Converter", desc: "Convert Length, Weight, Temperature, Data Storage, and Speed.", url: "tools/math-science.html#unit", status: "live", tag: "v2.0" },
  { id: "math-base", cat: "math", name: "Number Base Converter", desc: "Convert between Binary, Octal, Decimal, and Hexadecimal.", url: "tools/math-science.html#base", status: "live", tag: "v2.0" },
  { id: "math-date", cat: "math", name: "Age & Date Difference", desc: "Exact years, months, days between any two dates.", url: "tools/math-science.html#date", status: "live", tag: "v2.0" },

  // QUEUED BATCHES (ROADMAP FOR PALLY PRs)
  { id: "q-img-batch", cat: "image", name: "Batch Image Tools (more coming)", desc: "Batch 2 in progress: 16 live in image-batch-2.html; remaining tools queued.", url: "ROADMAP.md", status: "queued", tag: "Batch 2" },
  { id: "q-pdf-pack", cat: "pdf", name: "PDF Studio Pack (in progress)", desc: "Batch 3 in progress: 12 live in pdf-studio.html; compress, deskew, booklet, forms etc. queued.", url: "ROADMAP.md", status: "queued", tag: "Batch 3" },
  { id: "q-audio-pack", cat: "audio", name: "Audio Studio Pack (in progress)", desc: "Batch 4 in progress: 12 live in audio-studio.html; more queued.", url: "ROADMAP.md", status: "queued", tag: "Batch 4" },
  { id: "q-video-pack", cat: "video", name: "Video Studio Pack (in progress)", desc: "Batch 5 in progress: 12 live in video-studio.html; more queued.", url: "ROADMAP.md", status: "queued", tag: "Batch 5" },
  { id: "q-physics-pack", cat: "physics", name: "Physics Sims Pack (196 tools)", desc: "Optics ray diagram, projectile motion, pendulum, oscilloscope, formula solvers.", url: "ROADMAP.md", status: "queued", tag: "Batch 6" },
  { id: "q-chem-pack", cat: "chemistry", name: "Chemistry Lab Pack (70 tools)", desc: "Equation balancer, molar mass, periodic table, pH & titration calculators.", url: "ROADMAP.md", status: "queued", tag: "Batch 7" }
];
