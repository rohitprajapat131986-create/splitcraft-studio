(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);

  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  function loadImageFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
      img.src = url;
    });
  }

  function canvasBlob(canvas, type = "image/png", quality) {
    return new Promise((res) => canvas.toBlob(res, type, quality));
  }

  function hex(r, g, b) {
    return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
  }

  function capSize(w, h, max) {
    const m = Math.max(w, h);
    if (m <= max) return [w, h];
    const s = max / m;
    return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))];
  }

  function toCanvas(img, max = 1400) {
    const [w, h] = capSize(img.width, img.height, max);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(img, 0, 0, w, h);
    return c;
  }

  function readFileText(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result));
      fr.onerror = rej;
      fr.readAsText(file);
    });
  }

  // ----------------------------------------------------------------
  // TOOLS
  // ----------------------------------------------------------------
  const TOOLS = [];
  const add = (id, name, desc, html, init) => TOOLS.push({ id, name, desc, html, init });

  // 1. Palette Extractor (color-thief)
  add("palette", "Palette Extractor", "Image se dominant colors palette nikalo (color-thief).", `
    <input type="file" id="palFile" accept="image/*" class="file-input" />
    <div class="row"><label>Colors <input type="number" id="palCount" min="2" max="10" value="6" class="num" /></label></div>
    <div id="palSwatches" class="swatches"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#palFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (typeof ColorThief === "undefined") return toast("Palette library still loading");
      const img = await loadImageFile(f);
      const count = Math.max(2, Math.min(10, Number(q("#palCount").value) || 6));
      const ct = new ColorThief();
      let palette = [];
      try { palette = ct.getPalette(img, count) || []; } catch { palette = []; }
      const box = q("#palSwatches");
      box.innerHTML = "";
      palette.forEach((c) => {
        const d = document.createElement("div");
        d.className = "swatch";
        d.style.background = `rgb(${c[0]},${c[1]},${c[2]})`;
        d.innerHTML = `<span>${hex(c[0], c[1], c[2])}</span>`;
        box.appendChild(d);
      });
      if (!palette.length) toast("Could not read colors");
    });
  });

  // 2. Eyedropper
  add("eyedropper", "Eyedropper", "Image pe click karke exact pixel color aur hex lo.", `
    <input type="file" id="eyeFile" accept="image/*" class="file-input" />
    <canvas id="eyeCanvas" class="preview-canvas"></canvas>
    <div class="row"><span id="eyeChip" class="chip-chip"></span><span id="eyeHex" class="mono">Click the image to pick a color</span></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    const cv = q("#eyeCanvas");
    const store = { ready: false, w: 0, h: 0 };
    q("#eyeFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      const img = await loadImageFile(f);
      const [w, h] = capSize(img.width, img.height, 900);
      cv.width = w; cv.height = h;
      cv.getContext("2d").drawImage(img, 0, 0, w, h);
      store.ready = true; store.w = w; store.h = h;
    });
    cv.addEventListener("click", (ev) => {
      if (!store.ready) return;
      const r = cv.getBoundingClientRect();
      const x = Math.floor((ev.clientX - r.left) * (cv.width / r.width));
      const y = Math.floor((ev.clientY - r.top) * (cv.height / r.height));
      const d = cv.getContext("2d").getImageData(x, y, 1, 1).data;
      const hx = hex(d[0], d[1], d[2]);
      q("#eyeChip").style.background = hx;
      q("#eyeHex").textContent = `${hx} · rgb(${d[0]},${d[1]},${d[2]})`;
    });
  });

  // 3. HEIC to JPG/PNG (heic2any)
  add("heic", "HEIC → JPG/PNG", "iPhone HEIC/HEIF photos ko browser me convert karo (heic2any).", `
    <input type="file" id="heicFile" accept=".heic,.heif,image/heic,image/heif" class="file-input" />
    <div class="row">
      <select id="heicFmt" class="sel"><option value="image/jpeg">JPG</option><option value="image/png">PNG</option></select>
      <button class="btn btn-primary" id="heicBtn">Convert &amp; Download</button>
    </div>
    <div id="heicStatus" class="muted"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#heicBtn").addEventListener("click", async () => {
      const f = q("#heicFile").files[0];
      if (!f) return toast("Choose a HEIC file first");
      if (typeof heic2any === "undefined") return toast("HEIC library still loading");
      q("#heicStatus").textContent = "Converting…";
      try {
        const fmt = q("#heicFmt").value;
        let out = await heic2any({ blob: f, toType: fmt, quality: 0.92 });
        if (Array.isArray(out)) out = out[0];
        downloadBlob(out, f.name.replace(/\.[^.]+$/, "") + (fmt === "image/jpeg" ? ".jpg" : ".png"));
        q("#heicStatus").textContent = "Done ✓";
      } catch (err) {
        q("#heicStatus").textContent = "Conversion failed on this file.";
        toast("HEIC conversion failed");
      }
    });
  });

  // 4. SVG → PNG
  add("svg", "SVG → PNG", "SVG file ko PNG me rasterize karo (pure browser Canvas).", `
    <input type="file" id="svgFile" accept=".svg,image/svg+xml" class="file-input" />
    <div class="row"><label>Scale <input type="number" id="svgScale" min="1" max="4" value="2" class="num" /></label>
    <button class="btn btn-primary" id="svgBtn">Convert &amp; Download</button></div>
    <div id="svgStatus" class="muted"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#svgBtn").addEventListener("click", async () => {
      const f = q("#svgFile").files[0];
      if (!f) return toast("Choose an SVG file first");
      const text = await readFileText(f);
      const blob = new Blob([text], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = async () => {
        const scale = Math.max(1, Math.min(4, Number(q("#svgScale").value) || 2));
        const w = img.naturalWidth || 1024, h = img.naturalHeight || 1024;
        const c = document.createElement("canvas");
        c.width = Math.round(w * scale); c.height = Math.round(h * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const out = await canvasBlob(c, "image/png");
        downloadBlob(out, f.name.replace(/\.[^.]+$/, "") + ".png");
        URL.revokeObjectURL(url);
        q("#svgStatus").textContent = `Done ✓ (${c.width}×${c.height})`;
      };
      img.onerror = () => { URL.revokeObjectURL(url); toast("Could not render this SVG"); };
      img.src = url;
    });
  });

  // 5. EXIF Reader (exifr)
  add("exif", "EXIF Reader", "Photo ke EXIF/GPS metadata dekho (exifr).", `
    <input type="file" id="exifFile" accept="image/*" class="file-input" />
    <pre id="exifOut" class="code-box">Choose a photo to read its metadata.</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#exifFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (typeof exifr === "undefined") return toast("EXIF library still loading");
      try {
        const data = await exifr.parse(f, true);
        if (!data) { q("#exifOut").textContent = "No EXIF metadata found in this file."; return; }
        const txt = JSON.stringify(data, (k, v) => (v instanceof Date ? v.toISOString() : v), 2);
        q("#exifOut").textContent = txt.slice(0, 6000);
      } catch {
        q("#exifOut").textContent = "Could not read EXIF from this file.";
      }
    });
  });

  // 6. Pro Cropper (cropperjs)
  add("cropper", "Pro Cropper", "Aspect-ratio crop with zoom & rotate (cropperjs).", `
    <input type="file" id="crFile" accept="image/*" class="file-input" />
    <div class="row">
      <select id="crAspect" class="sel">
        <option value="0">Free</option><option value="1">1:1 Square</option>
        <option value="0.8">4:5 Portrait</option><option value="1.7778">16:9 Wide</option>
      </select>
      <button class="btn btn-primary" id="crBtn">Crop &amp; Download</button>
    </div>
    <div class="crop-stage"><img id="crImg" alt="crop source" /></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let cropper = null;
    q("#crFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (typeof Cropper === "undefined") return toast("Cropper library still loading");
      const img = q("#crImg");
      if (cropper) { cropper.destroy(); cropper = null; }
      img.src = URL.createObjectURL(f);
      const ar = Number(q("#crAspect").value);
      cropper = new Cropper(img, { viewMode: 1, autoCropArea: 0.9, aspectRatio: ar || NaN });
    });
    q("#crAspect").addEventListener("change", () => {
      if (!cropper) return;
      const ar = Number(q("#crAspect").value);
      cropper.setAspectRatio(ar || NaN);
    });
    q("#crBtn").addEventListener("click", async () => {
      if (!cropper) return toast("Load an image first");
      const c = cropper.getCroppedCanvas();
      if (!c) return toast("Crop area is empty");
      const blob = await canvasBlob(c, "image/png");
      downloadBlob(blob, "cropped.png");
    });
  });

  // 7. Batch Compressor (browser-image-compression + JSZip)
  add("compress", "Batch Compressor", "Ek saath kai images compress karke ZIP me download karo (browser-image-compression).", `
    <input type="file" id="bcFiles" accept="image/*" multiple class="file-input" />
    <div class="row">
      <label>Quality <input type="number" id="bcQual" min="10" max="100" value="80" class="num" /></label>
      <select id="bcFmt" class="sel"><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option><option value="image/png">PNG</option></select>
    </div>
    <button class="btn btn-primary" id="bcBtn">Compress All → ZIP</button>
    <div id="bcStatus" class="muted"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#bcBtn").addEventListener("click", async () => {
      const files = Array.from(q("#bcFiles").files || []);
      if (!files.length) return toast("Choose images first");
      if (typeof imageCompression === "undefined" || typeof JSZip === "undefined") return toast("Libraries still loading");
      const qv = Math.max(10, Math.min(100, Number(q("#bcQual").value) || 80)) / 100;
      const fmt = q("#bcFmt").value;
      const ext = fmt === "image/jpeg" ? "jpg" : fmt === "image/png" ? "png" : "webp";
      const zip = new JSZip();
      let done = 0;
      for (const f of files) {
        try {
          const out = await imageCompression(f, { useWebWorker: true, initialQuality: qv, fileType: fmt });
          zip.file(f.name.replace(/\.[^.]+$/, "") + "." + ext, out);
          done++;
        } catch { /* skip */ }
        q("#bcStatus").textContent = `${done}/${files.length} processed…`;
      }
      if (!done) { q("#bcStatus").textContent = "Nothing compressed."; return; }
      const blob = await zip.generateAsync({ type: "blob" });
      downloadBlob(blob, "compressed-images.zip");
      q("#bcStatus").textContent = `Done ✓ ${done} file(s) in ZIP`;
    });
  });

  // 8. Color Transfer
  add("colortransfer", "Color Transfer", "Ek photo ka color mood dusri photo pe apply karo (Reinhard mean/std transfer).", `
    <div class="row">
      <div><label class="lbl">Style (color source)</label><input type="file" id="ctSrc" accept="image/*" class="file-input" /></div>
      <div><label class="lbl">Target photo</label><input type="file" id="ctTgt" accept="image/*" class="file-input" /></div>
    </div>
    <button class="btn btn-primary" id="ctBtn">Transfer Colors</button>
    <canvas id="ctCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    const st = { src: null, tgt: null };
    q("#ctSrc").addEventListener("change", async (e) => { if (e.target.files[0]) st.src = await loadImageFile(e.target.files[0]); });
    q("#ctTgt").addEventListener("change", async (e) => {
      if (!e.target.files[0]) return;
      st.tgt = await loadImageFile(e.target.files[0]);
      const c = toCanvas(st.tgt, 1200);
      q("#ctCanvas").width = c.width; q("#ctCanvas").height = c.height;
      q("#ctCanvas").getContext("2d").drawImage(c, 0, 0);
    });
    function stats(img) {
      const c = toCanvas(img, 200);
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      const n = d.length / 4;
      const mean = [0, 0, 0], sd = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) mean[k] += d[i + k];
      for (let k = 0; k < 3; k++) mean[k] /= n;
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) { const v = d[i + k] - mean[k]; sd[k] += v * v; }
      for (let k = 0; k < 3; k++) sd[k] = Math.sqrt(sd[k] / n) || 1;
      return { mean, sd };
    }
    q("#ctBtn").addEventListener("click", () => {
      if (!st.src || !st.tgt) return toast("Choose both images first");
      const ms = stats(st.src), mt = stats(st.tgt);
      const c = toCanvas(st.tgt, 1200);
      const ctx = c.getContext("2d");
      const im = ctx.getImageData(0, 0, c.width, c.height);
      const d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        for (let k = 0; k < 3; k++) {
          let v = (d[i + k] - mt.mean[k]) / mt.sd[k] * ms.sd[k] + ms.mean[k];
          d[i + k] = Math.max(0, Math.min(255, v));
        }
      }
      ctx.putImageData(im, 0, 0);
      const out = q("#ctCanvas"); out.width = c.width; out.height = c.height;
      out.getContext("2d").drawImage(c, 0, 0);
      out._blob = null;
      canvasBlob(out, "image/png").then((b) => { out._blob = b; });
    });
    q("#ctCanvas").addEventListener("click", async () => {
      const cv = q("#ctCanvas");
      if (!cv.width || !cv._blob) return;
      downloadBlob(cv._blob, "color-transfer.png");
    });
  });

  // 9. Line Art / Sketch Extractor
  add("lineart", "Line Art Extractor", "Photo ko pencil sketch / line art me badlo (Canvas sketch filter).", `
    <input type="file" id="laFile" accept="image/*" class="file-input" />
    <div class="row"><label>Strength <input type="range" id="laAmt" min="1" max="8" value="3" /></label>
      <button class="btn btn-primary" id="laBtn">Download PNG</button></div>
    <canvas id="laCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let img = null;
    function blurGray(data, w, h, r) {
      const out = new Float32Array(w * h);
      const tmp = new Float32Array(w * h);
      for (let y = 0; y < h; y++) {
        let sum = 0, cnt = 0;
        for (let x = 0; x < w; x++) {
          // simple horizontal box
          sum = 0; cnt = 0;
          for (let k = -r; k <= r; k++) {
            const xx = x + k;
            if (xx >= 0 && xx < w) { sum += data[y * w + xx]; cnt++; }
          }
          tmp[y * w + x] = sum / cnt;
        }
      }
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) {
          let sum = 0, cnt = 0;
          for (let k = -r; k <= r; k++) {
            const yy = y + k;
            if (yy >= 0 && yy < h) { sum += tmp[yy * w + x]; cnt++; }
          }
          out[y * w + x] = sum / cnt;
        }
      }
      return out;
    }
    function render() {
      if (!img) return;
      const c = toCanvas(img, 1100);
      const w = c.width, h = c.height;
      const ctx = c.getContext("2d");
      const src = ctx.getImageData(0, 0, w, h);
      const d = src.data;
      const gray = new Float32Array(w * h);
      for (let i = 0, p = 0; i < d.length; i += 4, p++) {
        gray[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      }
      const r = Math.max(1, Math.min(8, Number(q("#laAmt").value) || 3)) + 1;
      const b = blurGray(gray, w, h, r);
      for (let i = 0, p = 0; i < d.length; i += 4, p++) {
        const v = Math.min(255, (gray[p] * 255) / (b[p] + 1));
        d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
      }
      ctx.putImageData(src, 0, 0);
      const out = q("#laCanvas"); out.width = w; out.height = h;
      out.getContext("2d").drawImage(c, 0, 0);
      out._blob = null;
      canvasBlob(out, "image/png").then((bl) => { out._blob = bl; });
    }
    q("#laFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      img = await loadImageFile(f);
      render();
    });
    q("#laAmt").addEventListener("input", render);
    q("#laBtn").addEventListener("click", () => {
      const cv = q("#laCanvas");
      if (!cv._blob) return toast("Load an image first");
      downloadBlob(cv._blob, "line-art.png");
    });
  });

  // 10. Background Remover (color-based)
  add("bgremove", "Background Remover", "Top-left corner ke background color ko tolerance ke andar transparent karo.", `
    <input type="file" id="bgrFile" accept="image/*" class="file-input" />
    <div class="row"><label>Tolerance <input type="range" id="bgrTol" min="5" max="140" value="45" /></label>
      <button class="btn btn-primary" id="bgrBtn">Remove &amp; Download PNG</button></div>
    <canvas id="bgrCanvas" class="preview-canvas checker"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let img = null;
    function render() {
      if (!img) return;
      const c = toCanvas(img, 1100);
      const ctx = c.getContext("2d");
      const im = ctx.getImageData(0, 0, c.width, c.height);
      const d = im.data;
      const bg = [d[0], d[1], d[2]];
      const tol = Math.max(5, Math.min(140, Number(q("#bgrTol").value) || 45));
      for (let i = 0; i < d.length; i += 4) {
        const dist = (Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2])) / 3;
        if (dist <= tol) d[i + 3] = 0;
      }
      ctx.putImageData(im, 0, 0);
      const out = q("#bgrCanvas"); out.width = c.width; out.height = c.height;
      out.getContext("2d").drawImage(c, 0, 0);
      out._blob = null;
      canvasBlob(out, "image/png").then((b) => { out._blob = b; });
    }
    q("#bgrFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      img = await loadImageFile(f);
      render();
    });
    q("#bgrTol").addEventListener("input", render);
    q("#bgrBtn").addEventListener("click", () => {
      const cv = q("#bgrCanvas");
      if (!cv._blob) return toast("Load an image first");
      downloadBlob(cv._blob, "background-removed.png");
    });
  });

  // 11. Rounded Mask
  add("rounded", "Rounded Mask", "Image ko rounded corners ke saath transparent PNG banao.", `
    <input type="file" id="rmFile" accept="image/*" class="file-input" />
    <div class="row"><label>Radius % <input type="range" id="rmRad" min="0" max="50" value="18" /></label>
      <button class="btn btn-primary" id="rmBtn">Download PNG</button></div>
    <canvas id="rmCanvas" class="preview-canvas checker"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let img = null;
    function render() {
      if (!img) return;
      const c = toCanvas(img, 1100);
      const w = c.width, h = c.height;
      const pct = Math.max(0, Math.min(50, Number(q("#rmRad").value) || 0));
      const r = (Math.min(w, h) * pct) / 100;
      const out = q("#rmCanvas"); out.width = w; out.height = h;
      const ctx = out.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(0, 0, w, h, r); else ctx.rect(0, 0, w, h);
      ctx.clip();
      ctx.drawImage(c, 0, 0);
      ctx.restore();
      out._blob = null;
      canvasBlob(out, "image/png").then((b) => { out._blob = b; });
    }
    q("#rmFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      img = await loadImageFile(f);
      render();
    });
    q("#rmRad").addEventListener("input", render);
    q("#rmBtn").addEventListener("click", () => {
      const cv = q("#rmCanvas");
      if (!cv._blob) return toast("Load an image first");
      downloadBlob(cv._blob, "rounded-mask.png");
    });
  });

  // 12. Passport Photo Maker
  add("passport", "Passport Photo", "Passport-size photo crop (35×45mm, 2×2in etc.) 300 DPI me.", `
    <input type="file" id="ppFile" accept="image/*" class="file-input" />
    <div class="row">
      <select id="ppSize" class="sel">
        <option value="413x531">35×45 mm @300dpi (413×531)</option>
        <option value="600x600">2×2 in @300dpi (600×600)</option>
        <option value="390x567">33×48 mm @300dpi (390×567)</option>
      </select>
      <button class="btn btn-primary" id="ppBtn">Download JPG</button>
    </div>
    <canvas id="ppCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let img = null;
    function render() {
      if (!img) return;
      const [tw, th] = q("#ppSize").value.split("x").map(Number);
      const out = q("#ppCanvas"); out.width = tw; out.height = th;
      const ctx = out.getContext("2d");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, tw, th);
      const sc = Math.max(tw / img.width, th / img.height);
      const sw = tw / sc, sh = th / sc;
      const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
    }
    q("#ppFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      img = await loadImageFile(f);
      render();
    });
    q("#ppSize").addEventListener("change", render);
    q("#ppBtn").addEventListener("click", async () => {
      if (!img) return toast("Load an image first");
      const blob = await canvasBlob(q("#ppCanvas"), "image/jpeg", 0.95);
      downloadBlob(blob, "passport-photo.jpg");
    });
  });

  // 13. Photo Filters
  add("filters", "Photo Filters", "Brightness, contrast, saturation, hue, sepia aur grayscale live adjust karo.", `
    <input type="file" id="fltFile" accept="image/*" class="file-input" />
    <div class="row">
      <label>Brightness <input type="range" id="fltB" min="-50" max="50" value="0" /></label>
      <label>Contrast <input type="range" id="fltC" min="-50" max="50" value="0" /></label>
      <label>Saturate <input type="range" id="fltS" min="0" max="200" value="100" /></label>
      <label>Hue <input type="range" id="fltH" min="-180" max="180" value="0" /></label>
      <label>Grayscale <input type="range" id="fltG" min="0" max="100" value="0" /></label>
      <label>Sepia <input type="range" id="fltSp" min="0" max="100" value="0" /></label>
    </div>
    <button class="btn btn-primary" id="fltBtn">Download PNG</button>
    <canvas id="fltCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let img = null;
    function render() {
      if (!img) return;
      const c = toCanvas(img, 1100);
      const out = q("#fltCanvas"); out.width = c.width; out.height = c.height;
      const ctx = out.getContext("2d");
      ctx.filter = `brightness(${100 + Number(q("#fltB").value)}%) contrast(${100 + Number(q("#fltC").value)}%) saturate(${Number(q("#fltS").value)}%) hue-rotate(${Number(q("#fltH").value)}deg) grayscale(${Number(q("#fltG").value)}%) sepia(${Number(q("#fltSp").value)}%)`;
      ctx.drawImage(c, 0, 0);
      out._blob = null;
      canvasBlob(out, "image/png").then((b) => { out._blob = b; });
    }
    q("#fltFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      img = await loadImageFile(f);
      render();
    });
    ["fltB", "fltC", "fltS", "fltH", "fltG", "fltSp"].forEach((id) => q("#" + id).addEventListener("input", render));
    q("#fltBtn").addEventListener("click", () => {
      const cv = q("#fltCanvas");
      if (!cv._blob) return toast("Load an image first");
      downloadBlob(cv._blob, "filtered.png");
    });
  });

  // 14. Vignette
  add("vignette", "Vignette", "Photo ke edges dark karo classical vignette effect se.", `
    <input type="file" id="vigFile" accept="image/*" class="file-input" />
    <div class="row"><label>Strength <input type="range" id="vigAmt" min="0" max="100" value="60" /></label>
      <button class="btn btn-primary" id="vigBtn">Download PNG</button></div>
    <canvas id="vigCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    let img = null;
    function render() {
      if (!img) return;
      const c = toCanvas(img, 1100);
      const w = c.width, h = c.height;
      const out = q("#vigCanvas"); out.width = w; out.height = h;
      const ctx = out.getContext("2d");
      ctx.drawImage(c, 0, 0);
      const amt = Math.max(0, Math.min(100, Number(q("#vigAmt").value) || 0)) / 100;
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${amt})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      out._blob = null;
      canvasBlob(out, "image/png").then((b) => { out._blob = b; });
    }
    q("#vigFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      img = await loadImageFile(f);
      render();
    });
    q("#vigAmt").addEventListener("input", render);
    q("#vigBtn").addEventListener("click", () => {
      const cv = q("#vigCanvas");
      if (!cv._blob) return toast("Load an image first");
      downloadBlob(cv._blob, "vignette.png");
    });
  });

  // 15. Jigsaw Puzzle Pieces
  add("jigsaw", "Jigsaw Pieces", "Image ko interlocking jigsaw pieces me todo aur ZIP me download karo.", `
    <input type="file" id="jsFile" accept="image/*" class="file-input" />
    <div class="row">
      <label>Cols <input type="number" id="jsCols" min="2" max="8" value="3" class="num" /></label>
      <label>Rows <input type="number" id="jsRows" min="2" max="8" value="3" class="num" /></label>
      <button class="btn btn-primary" id="jsBtn">Make Jigsaw → ZIP</button>
    </div>
    <div id="jsStatus" class="muted"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#jsBtn").addEventListener("click", async () => {
      const f = q("#jsFile").files[0];
      if (!f) return toast("Choose an image first");
      if (typeof JSZip === "undefined") return toast("ZIP library still loading");
      const img = await loadImageFile(f);
      const cols = Math.max(2, Math.min(8, Number(q("#jsCols").value) || 3));
      const rows = Math.max(2, Math.min(8, Number(q("#jsRows").value) || 3));
      const W = img.width, H = img.height;
      const cw = W / cols, ch = H / rows;
      const r = Math.min(cw, ch) * 0.18;
      const pad = Math.ceil(r) + 2;
      const zip = new JSZip();
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * cw, y = row * ch;
          const c = document.createElement("canvas");
          c.width = Math.ceil(cw) + pad * 2; c.height = Math.ceil(ch) + pad * 2;
          const ctx = c.getContext("2d");
          ctx.translate(pad - x, pad - y);
          ctx.beginPath();
          ctx.moveTo(x, y);
          // top edge
          if (row > 0) { ctx.lineTo(x + cw / 2 - r, y); ctx.arc(x + cw / 2, y, r, Math.PI, 0, true); ctx.lineTo(x + cw, y); }
          else ctx.lineTo(x + cw, y);
          // right edge
          if (col < cols - 1) { ctx.lineTo(x + cw, y + ch / 2 - r); ctx.arc(x + cw, y + ch / 2, r, -Math.PI / 2, Math.PI / 2, false); ctx.lineTo(x + cw, y + ch); }
          else ctx.lineTo(x + cw, y + ch);
          // bottom edge
          if (row < rows - 1) { ctx.lineTo(x + cw / 2 + r, y + ch); ctx.arc(x + cw / 2, y + ch, r, 0, Math.PI, false); ctx.lineTo(x, y + ch); }
          else ctx.lineTo(x, y + ch);
          // left edge
          if (col > 0) { ctx.lineTo(x, y + ch / 2 + r); ctx.arc(x, y + ch / 2, r, Math.PI / 2, -Math.PI / 2, true); ctx.lineTo(x, y); }
          else ctx.lineTo(x, y);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(img, 0, 0);
          const blob = await canvasBlob(c, "image/png");
          zip.file(`piece_${row + 1}_${col + 1}.png`, blob);
        }
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, "jigsaw-pieces.zip");
      q("#jsStatus").textContent = `Done ✓ ${rows * cols} pieces`;
    });
  });

  // 16. Format Converter
  add("convert", "Format Converter", "PNG / JPG / WebP me batch convert karo aur ZIP me download karo.", `
    <input type="file" id="fcFiles" accept="image/*" multiple class="file-input" />
    <div class="row">
      <select id="fcFmt" class="sel"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select>
      <label>Quality <input type="range" id="fcQual" min="10" max="100" value="92" /></label>
      <button class="btn btn-primary" id="fcBtn">Convert All → ZIP</button>
    </div>
    <div id="fcStatus" class="muted"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#fcBtn").addEventListener("click", async () => {
      const files = Array.from(q("#fcFiles").files || []);
      if (!files.length) return toast("Choose images first");
      if (typeof JSZip === "undefined") return toast("ZIP library still loading");
      const fmt = q("#fcFmt").value;
      const ext = fmt === "image/jpeg" ? "jpg" : fmt === "image/png" ? "png" : "webp";
      const qv = Math.max(10, Math.min(100, Number(q("#fcQual").value) || 92)) / 100;
      const zip = new JSZip();
      let done = 0;
      for (const f of files) {
        try {
          const img = await loadImageFile(f);
          const c = toCanvas(img, 2400);
          const blob = await canvasBlob(c, fmt, qv);
          zip.file(f.name.replace(/\.[^.]+$/, "") + "." + ext, blob);
          done++;
        } catch { /* skip */ }
        q("#fcStatus").textContent = `${done}/${files.length} converted…`;
      }
      if (!done) { q("#fcStatus").textContent = "Nothing converted."; return; }
      const zb = await zip.generateAsync({ type: "blob" });
      downloadBlob(zb, "converted-images.zip");
      q("#fcStatus").textContent = `Done ✓ ${done} file(s)`;
    });
  });

  // ----------------------------------------------------------------
  // UI wiring
  // ----------------------------------------------------------------
  const nav = $("toolNav");
  const root = $("toolRoot");
  let current = null;

  function select(id) {
    const t = TOOLS.find((x) => x.id === id) || TOOLS[0];
    current = t;
    nav.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.id === t.id));
    root.innerHTML = `<div class="tool-head"><h2>${t.name}</h2><p>${t.desc}</p></div>` + t.html;
    try { t.init(root); } catch (err) { toast("Could not start tool: " + t.id); }
    try { history.replaceState(null, "", "#" + t.id); } catch { /* ignore */ }
  }

  TOOLS.forEach((t) => {
    const b = document.createElement("button");
    b.className = "nav-btn";
    b.dataset.id = t.id;
    b.textContent = t.name;
    b.addEventListener("click", () => select(t.id));
    nav.appendChild(b);
  });

  const initial = (location.hash || "").replace("#", "");
  select(initial && TOOLS.some((t) => t.id === initial) ? initial : TOOLS[0].id);
})();
