(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const toastEl = $("toast");
  let toastTimer = null;

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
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

  function fmtBytes(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(2) + " MB";
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = (e) => {
        URL.revokeObjectURL(url);
        reject(e);
      };
      img.src = url;
    });
  }

  function createDemoCanvas(w = 1200, h = 1200) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#1e1b4b");
    g.addColorStop(0.5, "#312e81");
    g.addColorStop(1, "#0e7490");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc((i + 1) * w / 7, h * (0.28 + 0.1 * Math.sin(i)), w * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(34,211,238,${0.12 + i * 0.03})`;
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.font = "800 84px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SPLITCRAFT", w / 2, h * 0.44);
    ctx.fillStyle = "#67e8f9";
    ctx.font = "600 34px Inter, sans-serif";
    ctx.fillText("DRAG RED LINES TO ADJUST CUTS", w / 2, h * 0.52);

    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, w - 96, h - 96);
    return c;
  }

  function demoImageObj() {
    return new Promise((resolve) => {
      const c = createDemoCanvas(1200, 1200);
      c.toBlob((blob) => {
        const file = new File([blob], "splitcraft_demo.png", { type: "image/png" });
        const img = new Image();
        img.onload = () => resolve({ img, file, name: "splitcraft_demo", w: img.width, h: img.height });
        img.src = URL.createObjectURL(blob);
      }, "image/png");
    });
  }

  // ---- Navigation ----
  const TOOL_META = {
    splitter: ["Image Splitter Pro", "Grid, draggable crop border, 0–200px gap fill, draggable guides, batch ZIP with photo-full.jpg & poster PDF."],
    resizer: ["Image Resizer", "Exact px or % scaling with aspect lock and social media presets."],
    compressor: ["Image Compressor", "Shrink file size live with WebP/JPG/PNG quality control."],
    cropper: ["Crop & Circle Avatar", "Rectangle, rounded corners or circular transparent PNG export."],
    transform: ["Rotate, Border & Shadow", "Quick flips, rotations, opacity, custom frames & drop shadows."],
    collage: ["Merge & Collage Grid", "Combine multiple photos horizontally, vertically or in a neat grid."],
    watermark: ["Add Text & Watermark", "Place styled text watermarks with custom opacity, size and angle."],
    pixelart: ["Pixel Art & Halftone", "Convert any photo into retro mosaic pixels or comic halftone dots."],
    calculator: ["Aspect Ratio & DPI Calc", "Instant GCD aspect ratio and print size in cm/inches."],
    metadata: ["Metadata Inspector & Stripper", "Check image details and download a clean EXIF-free copy."]
  };

  function switchTool(id) {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.tool === id));
    document.querySelectorAll(".tool-view").forEach((v) => v.classList.toggle("active", v.id === "view-" + id));
    const [t, s] = TOOL_META[id] || ["SplitCraft", ""];
    $("pageTitle").textContent = t;
    $("pageSub").textContent = s;
    $("sidebar").classList.remove("open");
    $("backdrop").classList.remove("show");
  }

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => switchTool(btn.dataset.tool));
  });
  $("openSidebar").addEventListener("click", () => {
    $("sidebar").classList.add("open");
    $("backdrop").classList.add("show");
  });
  $("closeSidebar").addEventListener("click", () => {
    $("sidebar").classList.remove("open");
    $("backdrop").classList.remove("show");
  });
  $("backdrop").addEventListener("click", () => {
    $("sidebar").classList.remove("open");
    $("backdrop").classList.remove("show");
  });

  // =========================================================================
  // TOOL 1: IMAGE SPLITTER PRO (Grid Maker v1.1 — crop border + gap)
  // =========================================================================
  const splitState = {
    images: [], // { img, file, name, w, h }
    activeIdx: 0,
    cols: 3,
    rows: 3,
    xGuides: [1 / 3, 2 / 3], // normalized 0..1 inside the crop area
    yGuides: [1 / 3, 2 / 3],
    crop: { x: 0, y: 0, w: 1, h: 1 }, // normalized 0..1 on the image
    gap: 0, // px, 0..200
    gapColor: "#ffffff",
    gapTransparent: false,
    zoom: 1,
    results: [], // { folder, name, blob, url }
    fullExports: [] // { folder, blob } -> photo-full.jpg in ZIP
  };

  function evenGuides(cols, rows) {
    splitState.xGuides = [];
    splitState.yGuides = [];
    for (let i = 1; i < cols; i++) splitState.xGuides.push(i / cols);
    for (let j = 1; j < rows; j++) splitState.yGuides.push(j / rows);
  }

  function currentSplitImg() {
    return splitState.images[splitState.activeIdx] || null;
  }

  async function addSplitFiles(fileList) {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/")).slice(0, 50);
    if (!files.length) return toast("No valid images selected");
    for (const file of files) {
      if (splitState.images.length >= 50) break;
      try {
        const img = await loadImageFromFile(file);
        const base = file.name.replace(/\.[^.]+$/, "") || "image";
        splitState.images.push({ img, file, name: base, w: img.width, h: img.height });
      } catch {
        toast("Skipped unreadable file: " + file.name);
      }
    }
    if (splitState.activeIdx >= splitState.images.length) splitState.activeIdx = 0;
    renderThumbStrip();
    renderSplitPreview();
    updatePdfInfo();
    toast(`${files.length} image${files.length > 1 ? "s" : ""} loaded`);
  }

  function renderThumbStrip() {
    const strip = $("splitThumbStrip");
    if (splitState.images.length <= 1) {
      strip.classList.add("hidden");
      strip.innerHTML = "";
      return;
    }
    strip.classList.remove("hidden");
    strip.innerHTML = "";
    splitState.images.forEach((item, idx) => {
      const div = document.createElement("div");
      div.className = "thumb-item" + (idx === splitState.activeIdx ? " active" : "");
      const im = document.createElement("img");
      im.src = item.img.src;
      const rm = document.createElement("button");
      rm.className = "thumb-rm";
      rm.textContent = "✕";
      rm.onclick = (e) => {
        e.stopPropagation();
        splitState.images.splice(idx, 1);
        if (splitState.activeIdx >= splitState.images.length) splitState.activeIdx = Math.max(0, splitState.images.length - 1);
        renderThumbStrip();
        renderSplitPreview();
        updatePdfInfo();
      };
      div.onclick = () => {
        splitState.activeIdx = idx;
        renderThumbStrip();
        renderSplitPreview();
        updatePdfInfo();
      };
      div.append(im, rm);
      strip.appendChild(div);
    });
  }

  // Positions the crop box and the guides inside the current crop area
  function updateOverlayPositions() {
    const layer = $("guidesLayer");
    const c = splitState.crop;
    const box = layer.querySelector(".crop-box");
    if (box) {
      box.style.left = (c.x * 100) + "%";
      box.style.top = (c.y * 100) + "%";
      box.style.width = (c.w * 100) + "%";
      box.style.height = (c.h * 100) + "%";
    }
    layer.querySelectorAll(".guide-v").forEach((el) => {
      const idx = Number(el.dataset.idx);
      el.style.left = ((c.x + splitState.xGuides[idx] * c.w) * 100) + "%";
    });
    layer.querySelectorAll(".guide-h").forEach((el) => {
      const idx = Number(el.dataset.idx);
      el.style.top = ((c.y + splitState.yGuides[idx] * c.h) * 100) + "%";
    });
  }

  function attachCropDrag(box) {
    box.addEventListener("pointerdown", (e) => {
      if (e.target.classList.contains("crop-handle")) return;
      e.preventDefault();
      box.setPointerCapture(e.pointerId);
      const wrapRect = $("splitStageWrap").getBoundingClientRect();
      const start = { px: e.clientX, py: e.clientY, x: splitState.crop.x, y: splitState.crop.y };
      const onMove = (ev) => {
        const dx = (ev.clientX - start.px) / wrapRect.width;
        const dy = (ev.clientY - start.py) / wrapRect.height;
        const c = splitState.crop;
        c.x = Math.max(0, Math.min(1 - c.w, start.x + dx));
        c.y = Math.max(0, Math.min(1 - c.h, start.y + dy));
        updateOverlayPositions();
      };
      const onUp = () => {
        box.removeEventListener("pointermove", onMove);
        box.removeEventListener("pointerup", onUp);
      };
      box.addEventListener("pointermove", onMove);
      box.addEventListener("pointerup", onUp);
    });
  }

  function attachCropHandleDrag(handle, dir) {
    handle.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      handle.setPointerCapture(e.pointerId);
      const wrapRect = $("splitStageWrap").getBoundingClientRect();
      const start = { px: e.clientX, py: e.clientY, ...splitState.crop };
      const onMove = (ev) => {
        const dx = (ev.clientX - start.px) / wrapRect.width;
        const dy = (ev.clientY - start.py) / wrapRect.height;
        const MIN = 0.05;
        let x = start.x, y = start.y, w = start.w, h = start.h;
        if (dir.includes("w")) {
          const nx = Math.max(0, Math.min(start.x + start.w - MIN, start.x + dx));
          w = start.w + (start.x - nx);
          x = nx;
        }
        if (dir.includes("e")) {
          w = Math.max(MIN, Math.min(1 - start.x, start.w + dx));
        }
        if (dir.includes("n")) {
          const ny = Math.max(0, Math.min(start.y + start.h - MIN, start.y + dy));
          h = start.h + (start.y - ny);
          y = ny;
        }
        if (dir.includes("s")) {
          h = Math.max(MIN, Math.min(1 - start.y, start.h + dy));
        }
        splitState.crop = { x, y, w, h };
        updateOverlayPositions();
      };
      const onUp = () => {
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
      };
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onUp);
    });
  }

  function renderSplitPreview() {
    const item = currentSplitImg();
    const canvas = $("splitPreviewCanvas");
    const ctx = canvas.getContext("2d");
    const layer = $("guidesLayer");
    layer.innerHTML = "";

    if (!item) {
      canvas.width = 480; canvas.height = 300;
      ctx.fillStyle = "#101019"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#6e7191"; ctx.font = "600 15px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Upload an image or click Load Demo Scene", canvas.width / 2, canvas.height / 2);
      $("splitDims").textContent = "—";
      return;
    }

    const maxBaseW = Math.min(760, $("splitStageScroll").clientWidth - 40 || 640);
    const scale = (maxBaseW / item.w) * splitState.zoom;
    const dw = Math.max(80, Math.round(item.w * scale));
    const dh = Math.max(80, Math.round(item.h * scale));
    canvas.width = dw;
    canvas.height = dh;
    ctx.drawImage(item.img, 0, 0, dw, dh);
    $("splitDims").textContent = `${item.w}×${item.h}px`;

    // Draggable crop border (v1.1)
    const box = document.createElement("div");
    box.className = "crop-box";
    box.title = "Drag to move crop · drag handles to resize";
    attachCropDrag(box);
    ["nw", "ne", "sw", "se", "n", "s", "w", "e"].forEach((dir) => {
      const hd = document.createElement("div");
      hd.className = "crop-handle " + dir;
      attachCropHandleDrag(hd, dir);
      box.appendChild(hd);
    });
    layer.appendChild(box);

    // Draggable vertical guides
    splitState.xGuides.forEach((pos, idx) => {
      const el = document.createElement("div");
      el.className = "guide-v";
      el.dataset.idx = String(idx);
      el.title = "Drag to adjust cut";
      attachGuideDrag(el, "x", idx, dw, dh);
      layer.appendChild(el);
    });
    // Draggable horizontal guides
    splitState.yGuides.forEach((pos, idx) => {
      const el = document.createElement("div");
      el.className = "guide-h";
      el.dataset.idx = String(idx);
      el.title = "Drag to adjust cut";
      attachGuideDrag(el, "y", idx, dw, dh);
      layer.appendChild(el);
    });

    updateOverlayPositions();
  }

  function attachGuideDrag(el, axis, idx, dw, dh) {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);
      const wrapRect = $("splitStageWrap").getBoundingClientRect();
      const onMove = (ev) => {
        const c = splitState.crop;
        if (axis === "x") {
          const min = idx > 0 ? splitState.xGuides[idx - 1] + 0.02 : 0.02;
          const max = idx < splitState.xGuides.length - 1 ? splitState.xGuides[idx + 1] - 0.02 : 0.98;
          let r = ((ev.clientX - wrapRect.left) / wrapRect.width - c.x) / c.w;
          r = Math.max(min, Math.min(max, r));
          splitState.xGuides[idx] = r;
          el.style.left = ((c.x + r * c.w) * 100) + "%";
        } else {
          const min = idx > 0 ? splitState.yGuides[idx - 1] + 0.02 : 0.02;
          const max = idx < splitState.yGuides.length - 1 ? splitState.yGuides[idx + 1] - 0.02 : 0.98;
          let r = ((ev.clientY - wrapRect.top) / wrapRect.height - c.y) / c.h;
          r = Math.max(min, Math.min(max, r));
          splitState.yGuides[idx] = r;
          el.style.top = ((c.y + r * c.h) * 100) + "%";
        }
      };
      const onUp = () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", onUp);
      };
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
    });
  }

  function syncGridInputs(cols, rows, autoIg = false) {
    splitState.cols = Math.max(1, Math.min(20, parseInt(cols, 10) || 1));
    splitState.rows = Math.max(1, Math.min(20, parseInt(rows, 10) || 1));
    $("splitCols").value = splitState.cols;
    $("splitRows").value = splitState.rows;
    if (autoIg && splitState.cols === 3 && splitState.rows === 3) {
      $("splitOrder").value = "instagram";
    }
    evenGuides(splitState.cols, splitState.rows);
    renderSplitPreview();
  }

  // Dropzone events
  const dz = $("splitDropzone");
  dz.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    $("splitFileInput").click();
  });
  $("btnSplitBrowse").addEventListener("click", () => $("splitFileInput").click());
  $("splitFileInput").addEventListener("change", (e) => addSplitFiles(e.target.files));
  ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("dragover"); }));
  ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("dragover"); }));
  dz.addEventListener("drop", (e) => addSplitFiles(e.dataTransfer.files));

  async function loadSampleEverywhere() {
    const sample = await demoImageObj();
    splitState.images = [sample];
    splitState.activeIdx = 0;
    renderThumbStrip();
    renderSplitPreview();
    updatePdfInfo();
    toast("Demo scene loaded!");
  }
  $("btnSplitSample").addEventListener("click", loadSampleEverywhere);
  $("btnSampleGlobal").addEventListener("click", () => {
    switchTool("splitter");
    loadSampleEverywhere();
  });

  document.querySelectorAll("[data-cols][data-rows]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-cols][data-rows]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      syncGridInputs(btn.dataset.cols, btn.dataset.rows, true);
    });
  });

  $("splitCols").addEventListener("change", () => syncGridInputs($("splitCols").value, $("splitRows").value));
  $("splitRows").addEventListener("change", () => syncGridInputs($("splitCols").value, $("splitRows").value));
  $("btnResetGuides").addEventListener("click", () => { evenGuides(splitState.cols, splitState.rows); renderSplitPreview(); });
  $("btnResetCrop").addEventListener("click", () => { splitState.crop = { x: 0, y: 0, w: 1, h: 1 }; updateOverlayPositions(); });
  $("splitZoom").addEventListener("input", (e) => {
    splitState.zoom = Number(e.target.value) / 100;
    $("splitZoomVal").textContent = e.target.value + "%";
    renderSplitPreview();
  });
  $("splitQuality").addEventListener("input", (e) => $("splitQualityVal").textContent = e.target.value + "%");

  // Grid Maker v1.1: gap controls
  $("splitGap").addEventListener("input", (e) => {
    splitState.gap = Math.max(0, Math.min(200, Number(e.target.value) || 0));
    $("splitGapVal").textContent = splitState.gap + "px";
  });
  $("splitGapColor").addEventListener("input", (e) => { splitState.gapColor = e.target.value; });
  $("splitGapTransparent").addEventListener("change", (e) => {
    splitState.gapTransparent = e.target.checked;
    $("splitGapColor").disabled = e.target.checked;
  });

  $("btnApplyPxSplit").addEventListener("click", () => {
    const item = currentSplitImg();
    if (!item) return toast("Upload an image first");
    const tw = parseInt($("tileWidthPx").value, 10);
    const th = parseInt($("tileHeightPx").value, 10);
    if (!tw && !th) return toast("Enter tile width or height in px");

    const c = splitState.crop;
    const cwPx = Math.max(1, Math.round(item.w * c.w));
    const chPx = Math.max(1, Math.round(item.h * c.h));
    splitState.xGuides = [];
    if (tw && tw < cwPx) {
      for (let x = tw; x < cwPx; x += tw) splitState.xGuides.push(x / cwPx);
    }
    splitState.yGuides = [];
    if (th && th < chPx) {
      for (let y = th; y < chPx; y += th) splitState.yGuides.push(y / chPx);
    }
    splitState.cols = splitState.xGuides.length + 1;
    splitState.rows = splitState.yGuides.length + 1;
    $("splitCols").value = splitState.cols;
    $("splitRows").value = splitState.rows;
    renderSplitPreview();
    toast(`Pixel grid applied: ${splitState.cols}×${splitState.rows}`);
  });

  $("btnSplitReset").addEventListener("click", () => {
    splitState.images = [];
    splitState.results = [];
    splitState.fullExports = [];
    splitState.activeIdx = 0;
    splitState.crop = { x: 0, y: 0, w: 1, h: 1 };
    splitState.gap = 0;
    splitState.gapTransparent = false;
    $("splitGap").value = 0;
    $("splitGapVal").textContent = "0px";
    $("splitGapTransparent").checked = false;
    $("splitGapColor").disabled = false;
    $("tileWidthPx").value = "";
    $("tileHeightPx").value = "";
    $("splitResultsPanel").classList.add("hidden");
    $("btnDownloadZip").classList.add("hidden");
    syncGridInputs(3, 3, true);
    renderThumbStrip();
    updatePdfInfo();
  });

  // Execute Split
  $("btnRunSplit").addEventListener("click", async () => {
    if (!splitState.images.length) return toast("Add at least one image first");
    const fmt = $("splitFormat").value;
    const ext = fmt === "jpeg" ? "jpg" : fmt;
    const mime = "image/" + fmt;
    const quality = Number($("splitQuality").value) / 100;
    const order = $("splitOrder").value;
    const crop = splitState.crop;
    const gap = Math.max(0, Math.min(200, splitState.gap || 0));
    const gapHalf = gap / 2;
    const gapColor = splitState.gapColor;
    const gapTransparent = splitState.gapTransparent;

    splitState.results.forEach((r) => URL.revokeObjectURL(r.url));
    splitState.results = [];
    splitState.fullExports = [];

    const grid = $("splitTilesGrid");
    grid.innerHTML = "";

    const totalImages = splitState.images.length;
    for (const item of splitState.images) {
      const cx0 = crop.x * item.w;
      const cy0 = crop.y * item.h;
      const cw = crop.w * item.w;
      const ch = crop.h * item.h;
      const xs = [Math.round(cx0), ...splitState.xGuides.map((r) => Math.round(cx0 + r * cw)), Math.round(cx0 + cw)];
      const ys = [Math.round(cy0), ...splitState.yGuides.map((r) => Math.round(cy0 + r * ch)), Math.round(cy0 + ch)];
      const cols = xs.length - 1;
      const rows = ys.length - 1;

      const coords = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          coords.push({
            r, c,
            x: xs[c], y: ys[r],
            w: Math.max(1, xs[c + 1] - xs[c]),
            h: Math.max(1, ys[r + 1] - ys[r]),
            firstCol: c === 0, lastCol: c === cols - 1,
            firstRow: r === 0, lastRow: r === rows - 1
          });
        }
      }
      if (order === "instagram") coords.reverse();

      let postNum = 1;
      for (const cell of coords) {
        const insetL = cell.firstCol ? 0 : Math.round(gapHalf);
        const insetR = cell.lastCol ? 0 : Math.round(gapHalf);
        const insetT = cell.firstRow ? 0 : Math.round(gapHalf);
        const insetB = cell.lastRow ? 0 : Math.round(gapHalf);
        const innerW = Math.max(1, cell.w - insetL - insetR);
        const innerH = Math.max(1, cell.h - insetT - insetB);

        const out = document.createElement("canvas");
        out.width = cell.w;
        out.height = cell.h;
        const octx = out.getContext("2d");
        if (fmt === "jpeg") {
          octx.fillStyle = gap > 0 && !gapTransparent ? gapColor : "#ffffff";
          octx.fillRect(0, 0, cell.w, cell.h);
        } else if (gap > 0 && !gapTransparent) {
          octx.fillStyle = gapColor;
          octx.fillRect(0, 0, cell.w, cell.h);
        }
        octx.drawImage(item.img, cell.x + insetL, cell.y + insetT, innerW, innerH, insetL, insetT, innerW, innerH);

        const blob = await new Promise((res) => out.toBlob(res, mime, quality));
        const fname = order === "instagram"
          ? `post_${postNum}.${ext}`
          : `split_${cell.r}_${cell.c}.${ext}`;
        const label = order === "instagram"
          ? `Post #${postNum} (${cell.w}×${cell.h})`
          : `R${cell.r} C${cell.c} (${cell.w}×${cell.h})`;
        const url = URL.createObjectURL(blob);

        splitState.results.push({ folder: totalImages > 1 ? item.name : "", name: fname, blob, url });

        const card = document.createElement("div");
        card.className = "tile-card";
        card.innerHTML = `<img src="${url}" alt="${fname}" /><div class="tile-meta"><span class="tile-label" title="${item.name}/${fname}">${totalImages > 1 ? item.name + " · " : ""}${label}</span><button class="tile-dl">↓</button></div>`;
        card.querySelector(".tile-dl").onclick = () => downloadBlob(blob, totalImages > 1 ? `${item.name}_${fname}` : fname);
        grid.appendChild(card);
        postNum++;
      }

      // Grid Maker v1.1: also export the cropped full picture as photo-full.jpg
      const full = document.createElement("canvas");
      full.width = Math.max(1, Math.round(cw));
      full.height = Math.max(1, Math.round(ch));
      full.getContext("2d").drawImage(item.img, Math.round(cx0), Math.round(cy0), Math.round(cw), Math.round(ch), 0, 0, full.width, full.height);
      const fullBlob = await new Promise((res) => full.toBlob(res, "image/jpeg", 0.92));
      splitState.fullExports.push({ folder: totalImages > 1 ? item.name : "", blob: fullBlob });
    }

    $("splitCountBadge").textContent = splitState.results.length;
    $("splitBatchNote").textContent = (totalImages > 1 ? `${totalImages} images batched into folders inside ZIP` : `${splitState.cols}×${splitState.rows} tiles ready`) + " · + photo-full.jpg in ZIP";
    $("splitResultsPanel").classList.remove("hidden");
    $("btnDownloadZip").classList.remove("hidden");
    toast(`Split complete: ${splitState.results.length} pieces`);
  });

  $("btnDownloadZip").addEventListener("click", async () => {
    if (!splitState.results.length) return;
    if (typeof JSZip === "undefined") return toast("ZIP library still loading, retry in a second");
    const zip = new JSZip();
    for (const r of splitState.results) {
      const path = r.folder ? `${r.folder}/${r.name}` : r.name;
      zip.file(path, r.blob);
    }
    for (const f of splitState.fullExports) {
      const path = f.folder ? `${f.folder}/photo-full.jpg` : "photo-full.jpg";
      zip.file(path, f.blob);
    }
    const zipBlob = await zip.generateAsync({ type: "blob" });
    downloadBlob(zipBlob, "splitcraft_tiles.zip");
    toast("ZIP downloaded!");
  });

  // Poster PDF Generator
  const PAPER_MM = {
    "a4-p": [210, 297], "a4-l": [297, 210],
    "a3-p": [297, 420], "a3-l": [420, 297],
    "letter-p": [215.9, 279.4], "letter-l": [279.4, 215.9]
  };

  function getPosterPlan() {
    const item = currentSplitImg();
    if (!item) return null;
    const key = $("pdfPaper").value;
    const [pw, ph] = PAPER_MM[key];
    const margin = 8;
    const overlap = $("pdfOverlap").checked ? 10 : 0;
    const usableW = pw - margin * 2;
    const usableH = ph - margin * 2;
    const cols = parseInt($("pdfCols").value, 10) || 2;
    const stepW = usableW - overlap;
    const stepH = usableH - overlap;
    const totalW = stepW * cols + overlap;
    const totalH = totalW * (item.h / item.w);
    const rows = Math.max(1, Math.ceil((totalH - overlap) / stepH));
    const dpi = Math.round((item.w / (totalW / 25.4)));
    return { item, key, pw, ph, margin, overlap, usableW, usableH, cols, rows, stepW, stepH, totalW, totalH, dpi };
  }

  function updatePdfInfo() {
    const p = getPosterPlan();
    if (!p) {
      $("pdfInfo").textContent = "Upload an image to see finished poster size & DPI check.";
      return;
    }
    const warn = p.dpi < 100 ? " ⚠ Low DPI for large print." : " ✓ Crisp print quality.";
    $("pdfInfo").textContent = `${p.cols}×${p.rows} sheets (${p.cols * p.rows} pages) · ~${(p.totalW / 10).toFixed(0)}×${(p.totalH / 10).toFixed(0)} cm · ~${p.dpi} DPI.${warn}`;
  }
  ["pdfPaper", "pdfCols", "pdfOverlap"].forEach((id) => $(id).addEventListener("change", updatePdfInfo));

  $("btnMakePosterPdf").addEventListener("click", () => {
    const p = getPosterPlan();
    if (!p) return toast("Upload an image first");
    if (!window.jspdf || !window.jspdf.jsPDF) return toast("PDF library still loading, retry in a moment");
    const orientation = p.pw > p.ph ? "landscape" : "portrait";
    const fmt = p.key.split("-")[0];
    const doc = new window.jspdf.jsPDF({ orientation, unit: "mm", format: fmt });

    let page = 0;
    for (let r = 0; r < p.rows; r++) {
      for (let c = 0; c < p.cols; c++) {
        if (page > 0) doc.addPage(fmt, orientation);
        const srcXmm = c * p.stepW;
        const srcYmm = r * p.stepH;
        const drawWmm = Math.min(p.usableW, p.totalW - srcXmm);
        const drawHmm = Math.min(p.usableH, p.totalH - srcYmm);
        const sx = (srcXmm / p.totalW) * p.item.w;
        const sy = (srcYmm / p.totalH) * p.item.h;
        const sw = (drawWmm / p.totalW) * p.item.w;
        const sh = (drawHmm / p.totalH) * p.item.h;

        const tile = document.createElement("canvas");
        tile.width = Math.max(1, Math.round(sw));
        tile.height = Math.max(1, Math.round(sh));
        tile.getContext("2d").drawImage(p.item.img, sx, sy, sw, sh, 0, 0, tile.width, tile.height);
        const dataUrl = tile.toDataURL("image/jpeg", 0.92);

        doc.addImage(dataUrl, "JPEG", p.margin, p.margin, drawWmm, drawHmm);
        doc.setDrawColor(160);
        doc.setLineWidth(0.25);
        doc.rect(p.margin, p.margin, drawWmm, drawHmm);
        const label = String.fromCharCode(65 + c) + (r + 1);
        doc.setFontSize(8);
        doc.setTextColor(80);
        doc.text(`${label} · Print at 100% Actual Size`, p.margin, p.margin - 2.2);
        page++;
      }
    }
    doc.save(`${p.item.name}_poster_${p.cols}x${p.rows}.pdf`);
    toast(`Poster PDF saved (${page} pages)!`);
  });

  // =========================================================================
  // TOOL 2: IMAGE RESIZER
  // =========================================================================
  let rzImg = null;
  function renderResizer() {
    if (!rzImg) return;
    const w = Math.max(1, parseInt($("rzW").value, 10) || rzImg.width);
    const h = Math.max(1, parseInt($("rzH").value, 10) || rzImg.height);
    const c = $("rzCanvas");
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(rzImg, 0, 0, w, h);
    $("rzMeta").textContent = `${rzImg.width}×${rzImg.height} → ${w}×${h}px`;
  }
  $("resizeFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    rzImg = await loadImageFromFile(f);
    $("rzW").value = rzImg.width; $("rzH").value = rzImg.height;
    $("rzPct").value = 100; $("rzPctVal").textContent = "100%";
    renderResizer();
  });
  $("rzW").addEventListener("input", () => {
    if (rzImg && $("rzLock").checked) $("rzH").value = Math.max(1, Math.round((Number($("rzW").value) || 1) * rzImg.height / rzImg.width));
    renderResizer();
  });
  $("rzH").addEventListener("input", () => {
    if (rzImg && $("rzLock").checked) $("rzW").value = Math.max(1, Math.round((Number($("rzH").value) || 1) * rzImg.width / rzImg.height));
    renderResizer();
  });
  $("rzPct").addEventListener("input", (e) => {
    $("rzPctVal").textContent = e.target.value + "%";
    if (!rzImg) return;
    const s = Number(e.target.value) / 100;
    $("rzW").value = Math.max(1, Math.round(rzImg.width * s));
    $("rzH").value = Math.max(1, Math.round(rzImg.height * s));
    renderResizer();
  });
  document.querySelectorAll(".rz-preset").forEach((b) => {
    b.addEventListener("click", () => {
      $("rzW").value = b.dataset.w; $("rzH").value = b.dataset.h;
      renderResizer();
    });
  });
  $("btnRzDownload").addEventListener("click", () => {
    if (!rzImg) return toast("Upload an image first");
    const fmt = $("rzFmt").value;
    $("rzCanvas").toBlob((blob) => downloadBlob(blob, `resized.${fmt === "jpeg" ? "jpg" : fmt}`), "image/" + fmt, 0.92);
  });

  // =========================================================================
  // TOOL 3: IMAGE COMPRESSOR
  // =========================================================================
  let cmpImg = null, cmpOrigBytes = 0, cmpBlob = null;
  function renderCompressor() {
    if (!cmpImg) return;
    const maxW = parseInt($("cmpScale").value, 10);
    const w = maxW && maxW < cmpImg.width ? maxW : cmpImg.width;
    const h = Math.round(w * (cmpImg.height / cmpImg.width));
    const c = $("cmpCanvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(cmpImg, 0, 0, w, h);
    const fmt = $("cmpFmt").value;
    const q = Number($("cmpQuality").value) / 100;
    c.toBlob((blob) => {
      cmpBlob = blob;
      const saved = cmpOrigBytes ? Math.round((1 - blob.size / cmpOrigBytes) * 100) : 0;
      $("cmpStats").textContent = `Original: ${fmtBytes(cmpOrigBytes)} → Compressed: ${fmtBytes(blob.size)} (${saved >= 0 ? saved + "% smaller" : Math.abs(saved) + "% larger"})`;
      $("cmpMeta").textContent = `${w}×${h}px · ${fmt.toUpperCase()}`;
    }, "image/" + fmt, q);
  }
  $("cmpFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    cmpOrigBytes = f.size; cmpImg = await loadImageFromFile(f);
    renderCompressor();
  });
  $("cmpFmt").addEventListener("change", renderCompressor);
  $("cmpQuality").addEventListener("input", (e) => { $("cmpQualityVal").textContent = e.target.value + "%"; renderCompressor(); });
  $("cmpScale").addEventListener("input", renderCompressor);
  $("btnCmpDownload").addEventListener("click", () => {
    if (!cmpBlob) return toast("Upload an image first");
    const fmt = $("cmpFmt").value;
    downloadBlob(cmpBlob, `compressed.${fmt === "jpeg" ? "jpg" : fmt}`);
  });

  // =========================================================================
  // TOOL 4: CROP & CIRCLE
  // =========================================================================
  let cropImg = null;
  function renderCrop() {
    if (!cropImg) return;
    const aspect = Number($("cropAspect").value) || 1;
    const outW = 900, outH = Math.round(outW / aspect);
    const c = $("cropCanvas"); c.width = outW; c.height = outH;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, outW, outH);
    ctx.save();

    const shape = $("cropShape").value;
    if (shape === "circle") {
      const r = Math.min(outW, outH) / 2;
      ctx.beginPath(); ctx.arc(outW / 2, outH / 2, r, 0, Math.PI * 2); ctx.clip();
    } else if (shape === "rounded") {
      const r = Math.min(Number($("cropRadius").value), outW / 2, outH / 2);
      ctx.beginPath(); ctx.roundRect(0, 0, outW, outH, r); ctx.clip();
    }

    const baseScale = Math.max(outW / cropImg.width, outH / cropImg.height);
    const zoom = Number($("cropZoom").value) / 100;
    const dw = cropImg.width * baseScale * zoom;
    const dh = cropImg.height * baseScale * zoom;
    const px = Number($("cropX").value) / 100;
    const py = Number($("cropY").value) / 100;
    const dx = (outW - dw) / 2 + px * (dw - outW);
    const dy = (outH - dh) / 2 + py * (dh - outH);
    ctx.drawImage(cropImg, dx, dy, dw, dh);
    ctx.restore();
  }
  $("cropFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    cropImg = await loadImageFromFile(f); renderCrop();
  });
  ["cropShape", "cropAspect", "cropX", "cropY"].forEach((id) => $(id).addEventListener("input", renderCrop));
  $("cropRadius").addEventListener("input", (e) => { $("cropRadiusVal").textContent = e.target.value + "px"; renderCrop(); });
  $("cropZoom").addEventListener("input", (e) => { $("cropZoomVal").textContent = e.target.value + "%"; renderCrop(); });
  $("btnCropDownload").addEventListener("click", () => {
    if (!cropImg) return toast("Upload an image first");
    $("cropCanvas").toBlob((blob) => downloadBlob(blob, "cropped.png"), "image/png");
  });

  // =========================================================================
  // TOOL 5: ROTATE, BORDER & SHADOW
  // =========================================================================
  let trImg = null, trRot = 0, trFlipH = 1, trFlipV = 1;
  function renderTransform() {
    if (!trImg) return;
    const border = parseInt($("trBorder").value, 10) || 0;
    const pad = parseInt($("trPad").value, 10) || 0;
    const blur = parseInt($("trShadow").value, 10) || 0;
    const rot90 = Math.abs(trRot % 180) === 90;
    const iw = rot90 ? trImg.height : trImg.width;
    const ih = rot90 ? trImg.width : trImg.height;
    const cw = iw + border * 2 + pad * 2;
    const ch = ih + border * 2 + pad * 2;
    const c = $("trCanvas"); c.width = cw; c.height = ch;
    const ctx = c.getContext("2d");
    ctx.fillStyle = $("trBg").value; ctx.fillRect(0, 0, cw, ch);

    ctx.save();
    ctx.globalAlpha = Number($("trOpacity").value) / 100;
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = blur ? Math.round(blur * 0.25) : 0;
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate(trRot * Math.PI / 180);
    ctx.scale(trFlipH, trFlipV);
    if (border > 0) {
      ctx.fillStyle = $("trBorderColor").value;
      ctx.fillRect(-trImg.width / 2 - border, -trImg.height / 2 - border, trImg.width + border * 2, trImg.height + border * 2);
      ctx.shadowBlur = 0;
    }
    ctx.drawImage(trImg, -trImg.width / 2, -trImg.height / 2);
    ctx.restore();
  }
  $("trFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    trImg = await loadImageFromFile(f); trRot = 0; trFlipH = 1; trFlipV = 1; renderTransform();
  });
  $("btnTrRotL").addEventListener("click", () => { trRot = (trRot - 90) % 360; renderTransform(); });
  $("btnTrRotR").addEventListener("click", () => { trRot = (trRot + 90) % 360; renderTransform(); });
  $("btnTrFlipH").addEventListener("click", () => { trFlipH *= -1; renderTransform(); });
  $("btnTrFlipV").addEventListener("click", () => { trFlipV *= -1; renderTransform(); });
  $("trOpacity").addEventListener("input", (e) => { $("trOpacityVal").textContent = e.target.value + "%"; renderTransform(); });
  ["trBorder", "trBorderColor", "trPad", "trShadow", "trBg"].forEach((id) => $(id).addEventListener("input", renderTransform));
  $("btnTrDownload").addEventListener("click", () => {
    if (!trImg) return toast("Upload an image first");
    $("trCanvas").toBlob((blob) => downloadBlob(blob, "styled.png"), "image/png");
  });

  // =========================================================================
  // TOOL 6: MERGE & COLLAGE
  // =========================================================================
  let colImgs = [];
  function renderCollage() {
    if (!colImgs.length) return;
    const layout = $("colLayout").value;
    const gap = parseInt($("colGap").value, 10) || 0;
    const cell = 420;
    let cols = layout === "horizontal" ? colImgs.length : layout === "vertical" ? 1 : Math.max(1, parseInt($("colCols").value, 10) || 2);
    const rows = Math.ceil(colImgs.length / cols);
    const c = $("colCanvas");
    c.width = cols * cell + gap * (cols + 1);
    c.height = rows * cell + gap * (rows + 1);
    const ctx = c.getContext("2d");
    ctx.fillStyle = $("colBg").value; ctx.fillRect(0, 0, c.width, c.height);

    colImgs.forEach((img, i) => {
      const r = Math.floor(i / cols);
      const col = i % cols;
      const x = gap + col * (cell + gap);
      const y = gap + r * (cell + gap);
      const sc = Math.max(cell / img.width, cell / img.height);
      const sw = cell / sc, sh = cell / sc;
      const sx = (img.width - sw) / 2, sy = (img.height - sh) / 2;
      ctx.drawImage(img, sx, sy, sw, sh, x, y, cell, cell);
    });
    $("colMeta").textContent = `${colImgs.length} images · ${c.width}×${c.height}px`;
  }
  $("colFiles").addEventListener("change", async (e) => {
    colImgs = [];
    for (const f of Array.from(e.target.files).slice(0, 20)) colImgs.push(await loadImageFromFile(f));
    renderCollage();
  });
  ["colLayout", "colCols", "colGap", "colBg"].forEach((id) => $(id).addEventListener("input", renderCollage));
  $("btnColDownload").addEventListener("click", () => {
    if (!colImgs.length) return toast("Upload images first");
    $("colCanvas").toBlob((blob) => downloadBlob(blob, "collage.png"), "image/png");
  });

  // =========================================================================
  // TOOL 7: WATERMARK
  // =========================================================================
  let wmImg = null;
  function renderWm() {
    if (!wmImg) return;
    const c = $("wmCanvas"); c.width = wmImg.width; c.height = wmImg.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(wmImg, 0, 0);
    ctx.save();
    const x = wmImg.width * (Number($("wmX").value) / 100);
    const y = wmImg.height * (Number($("wmY").value) / 100);
    ctx.translate(x, y);
    ctx.rotate(Number($("wmAngle").value) * Math.PI / 180);
    ctx.globalAlpha = Number($("wmOpacity").value) / 100;
    ctx.font = `800 ${Number($("wmSize").value) || 40}px Inter, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 12;
    ctx.fillStyle = $("wmColor").value;
    ctx.fillText($("wmText").value, 0, 0);
    ctx.restore();
  }
  $("wmFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    wmImg = await loadImageFromFile(f); renderWm();
  });
  $("wmOpacity").addEventListener("input", (e) => { $("wmOpacityVal").textContent = e.target.value + "%"; renderWm(); });
  ["wmText", "wmSize", "wmColor", "wmX", "wmY", "wmAngle"].forEach((id) => $(id).addEventListener("input", renderWm));
  $("btnWmDownload").addEventListener("click", () => {
    if (!wmImg) return toast("Upload an image first");
    $("wmCanvas").toBlob((blob) => downloadBlob(blob, "watermarked.png"), "image/png");
  });

  // =========================================================================
  // TOOL 8: PIXEL ART & HALFTONE
  // =========================================================================
  let pxImg = null;
  function renderPx() {
    if (!pxImg) return;
    const block = Math.max(4, parseInt($("pxSize").value, 10) || 12);
    const mode = $("pxMode").value;
    const gray = $("pxGray").checked;
    const c = $("pxCanvas"); c.width = pxImg.width; c.height = pxImg.height;
    const ctx = c.getContext("2d");

    if (mode === "pixel") {
      const sw = Math.max(1, Math.floor(pxImg.width / block));
      const sh = Math.max(1, Math.floor(pxImg.height / block));
      const tmp = document.createElement("canvas"); tmp.width = sw; tmp.height = sh;
      const tctx = tmp.getContext("2d");
      tctx.drawImage(pxImg, 0, 0, sw, sh);
      if (gray) {
        const d = tctx.getImageData(0, 0, sw, sh);
        for (let i = 0; i < d.data.length; i += 4) {
          const g = Math.round(0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2]);
          d.data[i] = d.data[i + 1] = d.data[i + 2] = g;
        }
        tctx.putImageData(d, 0, 0);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, c.width, c.height);
    } else {
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, c.width, c.height);
      const tmp = document.createElement("canvas"); tmp.width = c.width; tmp.height = c.height;
      const tctx = tmp.getContext("2d"); tctx.drawImage(pxImg, 0, 0);
      const data = tctx.getImageData(0, 0, c.width, c.height).data;
      for (let y = block / 2; y < c.height; y += block) {
        for (let x = block / 2; x < c.width; x += block) {
          const idx = (Math.floor(y) * c.width + Math.floor(x)) * 4;
          const r = data[idx], g = data[idx + 1], b = data[idx + 2];
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const rad = ((1 - lum) * block) / 1.9;
          ctx.beginPath();
          ctx.arc(x, y, Math.max(0.5, rad), 0, Math.PI * 2);
          ctx.fillStyle = gray ? "#111111" : `rgb(${r},${g},${b})`;
          ctx.fill();
        }
      }
    }
  }
  $("pxFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    pxImg = await loadImageFromFile(f); renderPx();
  });
  $("pxSize").addEventListener("input", (e) => { $("pxSizeVal").textContent = e.target.value + "px"; renderPx(); });
  ["pxMode", "pxGray"].forEach((id) => $(id).addEventListener("change", renderPx));
  $("btnPxDownload").addEventListener("click", () => {
    if (!pxImg) return toast("Upload an image first");
    $("pxCanvas").toBlob((blob) => downloadBlob(blob, "effect.png"), "image/png");
  });

  // =========================================================================
  // TOOL 9: RATIO & DPI CALCULATOR
  // =========================================================================
  function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }
  function renderCalc() {
    const w = Math.max(1, parseInt($("calcW").value, 10) || 1);
    const h = Math.max(1, parseInt($("calcH").value, 10) || 1);
    const dpi = Math.max(10, parseInt($("calcDpi").value, 10) || 300);
    const d = gcd(w, h);
    const mp = ((w * h) / 1e6).toFixed(2);
    const inW = (w / dpi).toFixed(2), inH = (h / dpi).toFixed(2);
    const cmW = (inW * 2.54).toFixed(1), cmH = (inH * 2.54).toFixed(1);
    $("calcResult").innerHTML = `<strong>Ratio:</strong> ${w / d}:${h / d} (${(w / h).toFixed(3)})<br><strong>Megapixels:</strong> ${mp} MP<br><strong>Print Size @ ${dpi} DPI:</strong> ${inW} × ${inH} in (${cmW} × ${cmH} cm)`;
  }
  ["calcW", "calcH", "calcDpi"].forEach((id) => $(id).addEventListener("input", renderCalc));
  renderCalc();

  // =========================================================================
  // TOOL 10: METADATA INSPECTOR & STRIPPER
  // =========================================================================
  let metaImg = null, metaName = "clean";
  $("metaFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    metaImg = await loadImageFromFile(f);
    metaName = f.name.replace(/\.[^.]+$/, "");
    const c = $("metaCanvas"); c.width = metaImg.width; c.height = metaImg.height;
    c.getContext("2d").drawImage(metaImg, 0, 0);
    const d = gcd(metaImg.width, metaImg.height);
    $("metaInfo").innerHTML = `<strong>File:</strong> ${f.name}<br><strong>Type:</strong> ${f.type || "unknown"}<br><strong>Size:</strong> ${fmtBytes(f.size)}<br><strong>Dimensions:</strong> ${metaImg.width} × ${metaImg.height} px (${((metaImg.width * metaImg.height) / 1e6).toFixed(2)} MP)<br><strong>Aspect Ratio:</strong> ${metaImg.width / d}:${metaImg.height / d}<br><em>Re-encoding via Canvas removes EXIF, GPS location, camera model &amp; hidden tags.</em>`;
  });
  $("btnMetaClean").addEventListener("click", () => {
    if (!metaImg) return toast("Upload an image first");
    $("metaCanvas").toBlob((blob) => {
      downloadBlob(blob, `${metaName}_clean.png`);
      toast("Clean metadata-free PNG downloaded!");
    }, "image/png");
  });

  // Initial empty canvas draw
  renderSplitPreview();
  window.addEventListener("resize", () => { if (splitState.images.length) renderSplitPreview(); });
})();
