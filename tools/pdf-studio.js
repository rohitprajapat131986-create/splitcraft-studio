(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const { PDFDocument, StandardFonts, degrees, rgb } = PDFLib;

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

  const buf = (file) => file.arrayBuffer();

  function parseList(str, max) {
    // "1-3,5" -> [0,1,2,4] (0-based)
    const out = [];
    String(str || "").split(",").forEach((part) => {
      const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!m) return;
      const a = parseInt(m[1], 10);
      const b = m[2] ? parseInt(m[2], 10) : a;
      for (let n = Math.min(a, b); n <= Math.max(a, b); n++) {
        if (n >= 1 && n <= max) out.push(n - 1);
      }
    });
    return [...new Set(out)];
  }

  async function loadPdfDoc(file) {
    return PDFDocument.load(await buf(file), { ignoreEncryption: true });
  }

  let pdfjsReady = false;
  function initPdfJs() {
    if (pdfjsReady) return;
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
      pdfjsReady = true;
    }
  }

  // ----------------------------------------------------------------
  const TOOLS = [];
  const add = (id, name, desc, html, init) => TOOLS.push({ id, name, desc, html, init });

  // 1. Merge PDFs
  add("merge", "Merge PDFs", "Kai PDFs ko ek single PDF me jodo (pdf-lib).", `
    <input type="file" id="mgFiles" accept="application/pdf" multiple class="file-input" />
    <button class="btn btn-primary" id="mgBtn">Merge → Download PDF</button>
    <div class="muted" id="mgStatus"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#mgBtn").addEventListener("click", async () => {
      const files = Array.from(q("#mgFiles").files || []);
      if (files.length < 2) return toast("Choose 2+ PDFs");
      try {
        const out = await PDFDocument.create();
        for (const f of files) {
          const src = await loadPdfDoc(f);
          const pages = await out.copyPages(src, src.getPageIndices());
          pages.forEach((p) => out.addPage(p));
        }
        const bytes = await out.save();
        downloadBlob(new Blob([bytes], { type: "application/pdf" }), "merged.pdf");
        q("#mgStatus").textContent = "Done ✓";
      } catch (e) { toast("Merge failed — koi PDF encrypted ho sakta hai"); }
    });
  });

  // 2. Extract pages (range)
  add("extract", "Extract Pages", "PDF me se selected pages (jaise 1-3,5) ko naya PDF banao.", `
    <input type="file" id="exFile" accept="application/pdf" class="file-input" />
    <input type="text" id="exPages" class="file-input" placeholder="Pages: 1-3,5" />
    <button class="btn btn-primary" id="exBtn">Extract → Download PDF</button>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#exBtn").addEventListener("click", async () => {
      const f = q("#exFile").files[0]; if (!f) return toast("Choose a PDF");
      try {
        const src = await loadPdfDoc(f);
        const idx = parseList(q("#exPages").value, src.getPageCount());
        if (!idx.length) return toast("Enter pages like 1-3,5");
        const out = await PDFDocument.create();
        const pages = await out.copyPages(src, idx);
        pages.forEach((p) => out.addPage(p));
        downloadBlob(new Blob([await out.save()], { type: "application/pdf" }), "extracted.pdf");
      } catch (e) { toast("Could not extract pages"); }
    });
  });

  // 3. Split all pages into single-page PDFs (ZIP)
  add("splitall", "Split All Pages", "Har page ko alag PDF me todо aur ZIP me download karo.", `
    <input type="file" id="saFile" accept="application/pdf" class="file-input" />
    <button class="btn btn-primary" id="saBtn">Split All → ZIP</button>
    <div class="muted" id="saStatus"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#saBtn").addEventListener("click", async () => {
      const f = q("#saFile").files[0]; if (!f) return toast("Choose a PDF");
      try {
        const src = await loadPdfDoc(f);
        const n = src.getPageCount();
        const zip = new JSZip();
        for (let i = 0; i < n; i++) {
          const out = await PDFDocument.create();
          const [p] = await out.copyPages(src, [i]);
          out.addPage(p);
          zip.file(`page-${i + 1}.pdf`, await out.save());
        }
        downloadBlob(await zip.generateAsync({ type: "blob" }), "split-pages.zip");
        q("#saStatus").textContent = `Done ✓ ${n} pages`;
      } catch (e) { toast("Split failed"); }
    });
  });

  // 4. Rotate pages
  add("rotate", "Rotate PDF", "Sab pages ko 90 / 180 / 270 degree rotate karo.", `
    <input type="file" id="rtFile" accept="application/pdf" class="file-input" />
    <div class="row">
      <select id="rtDeg" class="sel"><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select>
      <button class="btn btn-primary" id="rtBtn">Rotate → Download</button>
    </div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#rtBtn").addEventListener("click", async () => {
      const f = q("#rtFile").files[0]; if (!f) return toast("Choose a PDF");
      try {
        const doc = await loadPdfDoc(f);
        const d = Number(q("#rtDeg").value);
        doc.getPages().forEach((p) => p.setRotation(degrees((p.getRotation().angle + d) % 360)));
        downloadBlob(new Blob([await doc.save()], { type: "application/pdf" }), "rotated.pdf");
      } catch (e) { toast("Rotate failed"); }
    });
  });

  // 5. Delete pages
  add("delete", "Delete Pages", "Selected pages (jaise 2,5-7) hata do.", `
    <input type="file" id="dlFile" accept="application/pdf" class="file-input" />
    <input type="text" id="dlPages" class="file-input" placeholder="Delete pages: 2,5-7" />
    <button class="btn btn-primary" id="dlBtn">Delete → Download PDF</button>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#dlBtn").addEventListener("click", async () => {
      const f = q("#dlFile").files[0]; if (!f) return toast("Choose a PDF");
      try {
        const src = await loadPdfDoc(f);
        const n = src.getPageCount();
        const del = new Set(parseList(q("#dlPages").value, n));
        const keep = [];
        for (let i = 0; i < n; i++) if (!del.has(i)) keep.push(i);
        if (!keep.length) return toast("Sab pages delete ho jaate — kuch to chhodo");
        const out = await PDFDocument.create();
        const pages = await out.copyPages(src, keep);
        pages.forEach((p) => out.addPage(p));
        downloadBlob(new Blob([await out.save()], { type: "application/pdf" }), "deleted-pages.pdf");
      } catch (e) { toast("Delete failed"); }
    });
  });

  // 6. Reorder pages
  add("reorder", "Reorder Pages", "Naya page order do (jaise 3,1,2) aur PDF banao.", `
    <input type="file" id="roFile" accept="application/pdf" class="file-input" />
    <input type="text" id="roOrder" class="file-input" placeholder="New order: 3,1,2" />
    <button class="btn btn-primary" id="roBtn">Reorder → Download PDF</button>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#roBtn").addEventListener("click", async () => {
      const f = q("#roFile").files[0]; if (!f) return toast("Choose a PDF");
      try {
        const src = await loadPdfDoc(f);
        const n = src.getPageCount();
        const order = parseList(q("#roOrder").value, n);
        if (!order.length) return toast("Enter order like 3,1,2");
        const out = await PDFDocument.create();
        const pages = await out.copyPages(src, order);
        pages.forEach((p) => out.addPage(p));
        downloadBlob(new Blob([await out.save()], { type: "application/pdf" }), "reordered.pdf");
      } catch (e) { toast("Reorder failed"); }
    });
  });

  // 7. PDF → Images (ZIP)
  add("toimg", "PDF → PNG/JPG", "Har PDF page ko image banao aur ZIP me download karo (pdf.js).", `
    <input type="file" id="tiFile" accept="application/pdf" class="file-input" />
    <div class="row">
      <select id="tiFmt" class="sel"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option></select>
      <label>Scale <input type="number" id="tiScale" min="1" max="3" step="0.5" value="1.5" class="num" /></label>
      <button class="btn btn-primary" id="tiBtn">Convert Pages → ZIP</button>
    </div>
    <div class="muted" id="tiStatus"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#tiBtn").addEventListener("click", async () => {
      const f = q("#tiFile").files[0]; if (!f) return toast("Choose a PDF");
      if (!window.pdfjsLib) return toast("pdf.js still loading");
      initPdfJs();
      const fmt = q("#tiFmt").value;
      const ext = fmt === "image/png" ? "png" : "jpg";
      const scale = Math.max(1, Math.min(3, Number(q("#tiScale").value) || 1.5));
      try {
        const doc = await window.pdfjsLib.getDocument({ data: await buf(f) }).promise;
        const zip = new JSZip();
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const vp = page.getViewport({ scale });
          const c = document.createElement("canvas");
          c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
          const ctx = c.getContext("2d");
          if (fmt === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          const blob = await new Promise((res) => c.toBlob(res, fmt, 0.92));
          zip.file(`page-${i}.${ext}`, blob);
          q("#tiStatus").textContent = `${i}/${doc.numPages}…`;
        }
        downloadBlob(await zip.generateAsync({ type: "blob" }), "pdf-pages.zip");
        q("#tiStatus").textContent = `Done ✓ ${doc.numPages} pages`;
      } catch (e) { toast("PDF render failed"); }
    });
  });

  // 8. Images → PDF
  add("fromimg", "Images → PDF", "Ek ya kai images ko single PDF me daalo (pdf-lib).", `
    <input type="file" id="fiFiles" accept="image/*" multiple class="file-input" />
    <button class="btn btn-primary" id="fiBtn">Create PDF → Download</button>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#fiBtn").addEventListener("click", async () => {
      const files = Array.from(q("#fiFiles").files || []);
      if (!files.length) return toast("Choose images first");
      try {
        const doc = await PDFDocument.create();
        for (const f of files) {
          let bytes = await buf(f);
          let img;
          const t = f.type || "";
          if (t === "image/jpeg") img = await doc.embedJpg(bytes);
          else if (t === "image/png") img = await doc.embedPng(bytes);
          else {
            // convert other formats via canvas
            const url = URL.createObjectURL(f);
            const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
            const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
            c.getContext("2d").drawImage(im, 0, 0);
            const jb = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.92));
            URL.revokeObjectURL(url);
            img = await doc.embedJpg(await jb.arrayBuffer());
          }
          const page = doc.addPage([img.width, img.height]);
          page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
        }
        downloadBlob(new Blob([await doc.save()], { type: "application/pdf" }), "images.pdf");
      } catch (e) { toast("Image to PDF failed"); }
    });
  });

  // 9. Watermark
  add("watermark", "Watermark PDF", "Har page pe text watermark lagao (pdf-lib).", `
    <input type="file" id="wmFile" accept="application/pdf" class="file-input" />
    <input type="text" id="wmText" class="file-input" value="CONFIDENTIAL" />
    <div class="row">
      <label>Opacity <input type="range" id="wmOp" min="10" max="80" value="25" /></label>
      <label>Size <input type="number" id="wmSize" min="10" max="120" value="42" class="num" /></label>
      <button class="btn btn-primary" id="wmBtn">Watermark → Download</button>
    </div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#wmBtn").addEventListener("click", async () => {
      const f = q("#wmFile").files[0]; if (!f) return toast("Choose a PDF");
      try {
        const doc = await loadPdfDoc(f);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const text = q("#wmText").value || "CONFIDENTIAL";
        const size = Math.max(10, Number(q("#wmSize").value) || 42);
        const opacity = Math.max(0.1, (Number(q("#wmOp").value) || 25) / 100);
        doc.getPages().forEach((p) => {
          const { width, height } = p.getSize();
          p.drawText(text, { x: width * 0.12, y: height * 0.45, size, font, opacity, color: rgb(0.5, 0.5, 0.5) });
        });
        downloadBlob(new Blob([await doc.save()], { type: "application/pdf" }), "watermarked.pdf");
      } catch (e) { toast("Watermark failed"); }
    });
  });

  // 10. Page numbers
  add("pagenum", "Add Page Numbers", "Har page ke neeche page number add karo.", `
    <input type="file" id="pnFile" accept="application/pdf" class="file-input" />
    <button class="btn btn-primary" id="pnBtn">Add Numbers → Download</button>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#pnBtn").addEventListener("click", async () => {
      const f = q("#pnFile").files[0]; if (!f) return toast("Choose a PDF");
      try {
        const doc = await loadPdfDoc(f);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        doc.getPages().forEach((p, i) => {
          const { width } = p.getSize();
          const label = `${i + 1} / ${doc.getPageCount()}`;
          p.drawText(label, { x: width / 2 - 20, y: 18, size: 10, font, color: rgb(0.3, 0.3, 0.3) });
        });
        downloadBlob(new Blob([await doc.save()], { type: "application/pdf" }), "numbered.pdf");
      } catch (e) { toast("Page numbers failed"); }
    });
  });

  // 11. Metadata inspector & editor
  add("metadata", "PDF Info & Metadata", "PDF ke title/author/page count dekho aur naya title/author save karo.", `
    <input type="file" id="mdFile" accept="application/pdf" class="file-input" />
    <div class="code-box" id="mdInfo">Choose a PDF to inspect.</div>
    <div class="row">
      <input type="text" id="mdTitle" class="file-input" placeholder="New title" style="max-width:220px" />
      <input type="text" id="mdAuthor" class="file-input" placeholder="New author" style="max-width:220px" />
      <button class="btn btn-primary" id="mdBtn">Save Metadata → Download</button>
    </div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#mdFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const doc = await loadPdfDoc(f);
        const p0 = doc.getPage(0);
        const { width, height } = p0.getSize();
        q("#mdInfo").textContent =
          `Pages: ${doc.getPageCount()}\nTitle: ${doc.getTitle() || "—"}\nAuthor: ${doc.getAuthor() || "—"}\n` +
          `Creator: ${doc.getCreator() || "—"}\nProducer: ${doc.getProducer() || "—"}\nPage 1 size: ${Math.round(width)}×${Math.round(height)} pt`;
      } catch { q("#mdInfo").textContent = "Could not read metadata."; }
    });
    q("#mdBtn").addEventListener("click", async () => {
      const f = q("#mdFile").files[0]; if (!f) return toast("Choose a PDF");
      try {
        const doc = await loadPdfDoc(f);
        if (q("#mdTitle").value.trim()) doc.setTitle(q("#mdTitle").value.trim());
        if (q("#mdAuthor").value.trim()) doc.setAuthor(q("#mdAuthor").value.trim());
        downloadBlob(new Blob([await doc.save()], { type: "application/pdf" }), "metadata-updated.pdf");
      } catch (e) { toast("Metadata save failed"); }
    });
  });

  // 12. Extract text
  add("text", "Extract Text", "PDF ka text nikaalo aur .txt me download karo (pdf.js).", `
    <input type="file" id="txFile" accept="application/pdf" class="file-input" />
    <button class="btn btn-primary" id="txBtn">Extract Text</button>
    <pre id="txOut" class="code-box">Choose a PDF to extract text.</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#txBtn").addEventListener("click", async () => {
      const f = q("#txFile").files[0]; if (!f) return toast("Choose a PDF");
      if (!window.pdfjsLib) return toast("pdf.js still loading");
      initPdfJs();
      try {
        const doc = await window.pdfjsLib.getDocument({ data: await buf(f) }).promise;
        let text = "";
        for (let i = 1; i <= doc.numPages; i++) {
          const page = await doc.getPage(i);
          const tc = await page.getTextContent();
          text += tc.items.map((it) => it.str).join(" ") + "\n\n";
        }
        q("#txOut").textContent = text.slice(0, 8000);
        downloadBlob(new Blob([text], { type: "text/plain" }), "extracted-text.txt");
      } catch (e) { toast("Text extract failed"); }
    });
  });

  // ----------------------------------------------------------------
  const nav = $("toolNav");
  const root = $("toolRoot");

  function select(id) {
    const t = TOOLS.find((x) => x.id === id) || TOOLS[0];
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
