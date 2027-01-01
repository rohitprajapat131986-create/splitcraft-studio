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

  function loadVideo(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const v = document.createElement("video");
      v.preload = "metadata";
      v.muted = true;
      v.playsInline = true;
      v.onloadedmetadata = () => resolve({ video: v, url });
      v.onerror = () => { URL.revokeObjectURL(url); reject(new Error("video")); };
      v.src = url;
    });
  }

  function seek(video, t) {
    return new Promise((resolve) => {
      const done = () => { video.removeEventListener("seeked", done); resolve(); };
      video.addEventListener("seeked", done);
      video.currentTime = Math.max(0, t);
    });
  }

  function fmtDur(s) {
    if (!isFinite(s)) return "—";
    const m = Math.floor(s / 60);
    const sec = (s % 60).toFixed(1);
    return `${m}m ${sec}s`;
  }

  function bestMime() {
    const opts = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"];
    for (const m of opts) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
    }
    return "";
  }

  // Re-encode a video segment (or whole) through canvas + MediaRecorder.
  async function recordSegment(file, start, end, opts) {
    const { video, url } = await loadVideo(file);
    const mime = bestMime();
    if (!mime) throw new Error("no recorder");

    const outW = opts && opts.width ? opts.width : video.videoWidth;
    const outH = opts && opts.height ? opts.height : video.videoHeight;
    const scale = opts && opts.scale ? opts.scale : 1;
    const w = Math.max(2, Math.round(outW * scale / 2) * 2);
    const h = Math.max(2, Math.round(outH * scale / 2) * 2);

    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");

    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise((res) => { rec.onstop = () => res(new Blob(chunks, { type: mime })); });

    await seek(video, start);
    rec.start();
    video.playbackRate = (opts && opts.rate) || 1;
    await video.play();

    await new Promise((resolve) => {
      const tick = () => {
        if (video.ended || video.currentTime >= end) { resolve(); return; }
        ctx.drawImage(video, 0, 0, w, h);
        requestAnimationFrame(tick);
      };
      tick();
    });

    video.pause();
    rec.stop();
    const blob = await stopped;
    URL.revokeObjectURL(url);
    return { blob, mime };
  }

  // ----------------------------------------------------------------
  const TOOLS = [];
  const add = (id, name, desc, html, init) => TOOLS.push({ id, name, desc, html, init });

  // 1. Video info
  add("info", "Video Inspector", "Duration, resolution, aspect ratio aur file size dekho.", `
    <input type="file" id="viFile" accept="video/*" class="file-input" />
    <pre id="viOut" class="code-box">Choose a video to inspect.</pre>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#viFile").addEventListener("change", async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const { video, url } = await loadVideo(f);
        const w = video.videoWidth, h = video.videoHeight;
        const g = (a, b) => { const x = a, y = b; return y ? (x / y).toFixed(3) : "—"; };
        q("#viOut").textContent =
          `File: ${f.name}\nType: ${f.type || "unknown"}\nSize: ${(f.size / 1048576).toFixed(2)} MB\n` +
          `Duration: ${fmtDur(video.duration)}\nResolution: ${w}×${h}\nAspect: ${g(w, h)}\n` +
          `Ratio guess: ${w === h ? "1:1" : w > h ? "landscape" : "portrait"}`;
        URL.revokeObjectURL(url);
      } catch { q("#viOut").textContent = "Could not read this video"; }
    });
  });

  // 2. Trim
  add("trim", "Video Trimmer", "Start/end seconds daal ke clip kaat lo (WebM output).", `
    <input type="file" id="vtFile" accept="video/*" class="file-input" />
    <div class="row">
      <label>Start (s) <input type="number" id="vtStart" value="0" min="0" step="0.1" class="num" /></label>
      <label>End (s) <input type="number" id="vtEnd" value="5" min="0.1" step="0.1" class="num" /></label>
      <button class="btn btn-primary" id="vtBtn">Trim → WebM</button>
    </div>
    <div class="muted" id="vtInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#vtBtn").addEventListener("click", async () => {
      const f = q("#vtFile").files[0]; if (!f) return toast("Choose a video first");
      const start = Math.max(0, Number(q("#vtStart").value) || 0);
      const end = Number(q("#vtEnd").value) || start + 5;
      if (end <= start) return toast("End start se bada hona chahiye");
      q("#vtInfo").textContent = "Trimming… (real-time, video jitna lamba utna time)";
      try {
        const { blob } = await recordSegment(f, start, end, {});
        downloadBlob(blob, "trimmed.webm");
        q("#vtInfo").textContent = `Done ✓ ${(blob.size / 1048576).toFixed(2)} MB`;
      } catch { q("#vtInfo").textContent = "Trim failed in this browser"; }
    });
  });

  // 3. Speed change
  add("speed", "Video Speed", "Video ko tez ya slow karo (0.5x–2x) aur naya clip download karo.", `
    <input type="file" id="vsFile" accept="video/*" class="file-input" />
    <div class="row">
      <label>Speed <input type="range" id="vsRate" min="0.5" max="2" step="0.25" value="1.5" /></label>
      <span class="muted" id="vsVal">1.5x</span>
      <button class="btn btn-primary" id="vsBtn">Render → WebM</button>
    </div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#vsRate").addEventListener("input", () => { q("#vsVal").textContent = q("#vsRate").value + "x"; });
    q("#vsBtn").addEventListener("click", async () => {
      const f = q("#vsFile").files[0]; if (!f) return toast("Choose a video first");
      const rate = Number(q("#vsRate").value) || 1;
      try {
        const probe = await loadVideo(f);
        const dur = probe.video.duration;
        URL.revokeObjectURL(probe.url);
        const { blob } = await recordSegment(f, 0, dur, { rate });
        downloadBlob(blob, `speed-${rate}x.webm`);
      } catch { toast("Speed render failed"); }
    });
  });

  // 4. Resize / compress
  add("resize", "Video Resize", "Chhota resolution pe re-render karke size kam karo (720p/480p).", `
    <input type="file" id="vrFile" accept="video/*" class="file-input" />
    <div class="row">
      <select id="vrScale" class="sel">
        <option value="0.75">75%</option><option value="0.5" selected>50%</option><option value="0.35">35%</option>
      </select>
      <button class="btn btn-primary" id="vrBtn">Resize → WebM</button>
    </div>
    <div class="muted" id="vrInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#vrBtn").addEventListener("click", async () => {
      const f = q("#vrFile").files[0]; if (!f) return toast("Choose a video first");
      const scale = Number(q("#vrScale").value) || 0.5;
      q("#vrInfo").textContent = "Rendering… real-time chalega";
      try {
        const probe = await loadVideo(f);
        const dur = probe.video.duration;
        URL.revokeObjectURL(probe.url);
        const { blob } = await recordSegment(f, 0, dur, { scale });
        downloadBlob(blob, "resized.webm");
        q("#vrInfo").textContent = `Done ✓ ${(blob.size / 1048576).toFixed(2)} MB (original ${(f.size / 1048576).toFixed(2)} MB)`;
      } catch { q("#vrInfo").textContent = "Resize failed"; }
    });
  });

  // 5. Frames → ZIP
  add("frames", "Frames Extractor", "Video se har N second pe frame nikaal ke ZIP me do (PNG).", `
    <input type="file" id="frFile" accept="video/*" class="file-input" />
    <div class="row">
      <label>Every (s) <input type="number" id="frEvery" value="1" min="0.1" step="0.1" class="num" /></label>
      <label>Max frames <input type="number" id="frMax" value="30" min="1" max="200" class="num" /></label>
      <button class="btn btn-primary" id="frBtn">Extract → ZIP</button>
    </div>
    <div class="muted" id="frInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#frBtn").addEventListener("click", async () => {
      const f = q("#frFile").files[0]; if (!f) return toast("Choose a video first");
      if (typeof JSZip === "undefined") return toast("ZIP library loading");
      const every = Math.max(0.1, Number(q("#frEvery").value) || 1);
      const max = Math.max(1, Math.min(200, Number(q("#frMax").value) || 30));
      try {
        const { video, url } = await loadVideo(f);
        const zip = new JSZip();
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        let i = 0;
        for (let t = 0; t < video.duration && i < max; t += every, i++) {
          await seek(video, t);
          ctx.drawImage(video, 0, 0);
          const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
          zip.file(`frame-${String(i + 1).padStart(3, "0")}.png`, blob);
          q("#frInfo").textContent = `${i + 1} frames…`;
        }
        URL.revokeObjectURL(url);
        downloadBlob(await zip.generateAsync({ type: "blob" }), "video-frames.zip");
        q("#frInfo").textContent = `Done ✓ ${i} frames`;
      } catch { q("#frInfo").textContent = "Frame extract failed"; }
    });
  });

  // 6. Thumbnail
  add("thumb", "Thumbnail Grabber", "Kisi bhi second ka frame PNG me download karo.", `
    <input type="file" id="thFile" accept="video/*" class="file-input" />
    <div class="row">
      <label>Time (s) <input type="number" id="thTime" value="1" min="0" step="0.1" class="num" /></label>
      <button class="btn btn-primary" id="thBtn">Grab → PNG</button>
    </div>
    <canvas id="thCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#thBtn").addEventListener("click", async () => {
      const f = q("#thFile").files[0]; if (!f) return toast("Choose a video first");
      try {
        const { video, url } = await loadVideo(f);
        await seek(video, Number(q("#thTime").value) || 0);
        const c = q("#thCanvas");
        c.width = video.videoWidth; c.height = video.videoHeight;
        c.getContext("2d").drawImage(video, 0, 0);
        const blob = await new Promise((res) => c.toBlob(res, "image/png"));
        downloadBlob(blob, "thumbnail.png");
        URL.revokeObjectURL(url);
      } catch { toast("Thumbnail failed"); }
    });
  });

  // 7. Images → slideshow video
  add("slideshow", "Images → Video", "Images ka slideshow video banao (WebM), har image 2s.", `
    <input type="file" id="ssFiles" accept="image/*" multiple class="file-input" />
    <div class="row">
      <label>Sec per image <input type="number" id="ssSec" value="2" min="0.5" max="10" step="0.5" class="num" /></label>
      <button class="btn btn-primary" id="ssBtn">Make Video → WebM</button>
    </div>
    <div class="muted" id="ssInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#ssBtn").addEventListener("click", async () => {
      const files = Array.from(q("#ssFiles").files || []);
      if (!files.length) return toast("Choose images first");
      const mime = bestMime();
      if (!mime) return toast("MediaRecorder not supported");
      const sec = Math.max(0.5, Number(q("#ssSec").value) || 2);
      q("#ssInfo").textContent = "Rendering…";
      const imgs = [];
      for (const f of files) {
        const url = URL.createObjectURL(f);
        const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
        imgs.push(img);
      }
      const W = Math.max(...imgs.map((i) => i.width));
      const H = Math.max(...imgs.map((i) => i.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(W / 2) * 2; canvas.height = Math.round(H / 2) * 2;
      const ctx = canvas.getContext("2d");
      const stream = canvas.captureStream(30);
      const rec = new MediaRecorder(stream, { mimeType: mime });
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      const stopped = new Promise((res) => { rec.onstop = () => res(new Blob(chunks, { type: mime })); });
      rec.start();
      for (const img of imgs) {
        const t0 = performance.now();
        await new Promise((resolve) => {
          const tick = () => {
            ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
            const sc = Math.min(canvas.width / img.width, canvas.height / img.height);
            const w = img.width * sc, h = img.height * sc;
            ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
            if (performance.now() - t0 > sec * 1000) resolve();
            else requestAnimationFrame(tick);
          };
          tick();
        });
      }
      rec.stop();
      const blob = await stopped;
      downloadBlob(blob, "slideshow.webm");
      q("#ssInfo").textContent = `Done ✓ ${(blob.size / 1048576).toFixed(2)} MB`;
    });
  });

  // 8. Extract audio track
  add("audio", "Extract Audio", "Video ka audio nikaal ke WAV me download karo.", `
    <input type="file" id="eaFile" accept="video/*" class="file-input" />
    <button class="btn btn-primary" id="eaBtn">Extract → WAV</button>
    <div class="muted" id="eaInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#eaBtn").addEventListener("click", async () => {
      const f = q("#eaFile").files[0]; if (!f) return toast("Choose a video first");
      try {
        const ACtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new ACtx();
        const buf = await ctx.decodeAudioData(await f.arrayBuffer());
        const chans = [];
        for (let c = 0; c < buf.numberOfChannels; c++) chans.push(buf.getChannelData(c));
        const numCh = chans.length, len = chans[0].length;
        const ab = new ArrayBuffer(44 + len * numCh * 2);
        const dv = new DataView(ab);
        const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
        w(0, "RIFF"); dv.setUint32(4, 36 + len * numCh * 2, true); w(8, "WAVE");
        w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
        dv.setUint16(22, numCh, true); dv.setUint32(24, buf.sampleRate, true);
        dv.setUint32(28, buf.sampleRate * numCh * 2, true); dv.setUint16(32, numCh * 2, true);
        dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, len * numCh * 2, true);
        let off = 44;
        for (let i = 0; i < len; i++) {
          for (let c = 0; c < numCh; c++) {
            let s = chans[c][i];
            s = Math.max(-1, Math.min(1, s));
            dv.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
            off += 2;
          }
        }
        try { ctx.close(); } catch { /* ignore */ }
        downloadBlob(new Blob([ab], { type: "audio/wav" }), "video-audio.wav");
        q("#eaInfo").textContent = `Done ✓ ${fmtDur(buf.duration)}`;
      } catch { q("#eaInfo").textContent = "Audio extract failed (codec support)"; }
    });
  });

  // 9. Mute video
  add("mute", "Mute Video", "Video ka audio hata do aur naya clip download karo.", `
    <input type="file" id="muFile" accept="video/*" class="file-input" />
    <button class="btn btn-primary" id="muBtn">Mute → WebM</button>
    <div class="muted" id="muInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#muBtn").addEventListener("click", async () => {
      const f = q("#muFile").files[0]; if (!f) return toast("Choose a video first");
      q("#muInfo").textContent = "Rendering…";
      try {
        const probe = await loadVideo(f);
        const dur = probe.video.duration;
        URL.revokeObjectURL(probe.url);
        const { blob } = await recordSegment(f, 0, dur, {});
        downloadBlob(blob, "muted.webm");
        q("#muInfo").textContent = "Done ✓ (audio track ke bina)";
      } catch { q("#muInfo").textContent = "Mute failed"; }
    });
  });

  // 10. Rotate / flip
  add("rotate", "Rotate / Flip Video", "Video ko 90/180/270 ghuma do ya mirror karo.", `
    <input type="file" id="roFile" accept="video/*" class="file-input" />
    <div class="row">
      <select id="roMode" class="sel">
        <option value="90">Rotate 90°</option><option value="180">Rotate 180°</option>
        <option value="270">Rotate 270°</option><option value="flip">Flip horizontal</option>
      </select>
      <button class="btn btn-primary" id="roBtn">Render → WebM</button>
    </div>
    <div class="muted" id="roInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#roBtn").addEventListener("click", async () => {
      const f = q("#roFile").files[0]; if (!f) return toast("Choose a video first");
      const mode = q("#roMode").value;
      const mime = bestMime();
      if (!mime) return toast("MediaRecorder not supported");
      q("#roInfo").textContent = "Rendering…";
      try {
        const { video, url } = await loadVideo(f);
        const vw = video.videoWidth, vh = video.videoHeight;
        const swap = mode === "90" || mode === "270";
        const canvas = document.createElement("canvas");
        canvas.width = swap ? vh : vw;
        canvas.height = swap ? vw : vh;
        const ctx = canvas.getContext("2d");
        const stream = canvas.captureStream(30);
        const rec = new MediaRecorder(stream, { mimeType: mime });
        const chunks = [];
        rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        const stopped = new Promise((res) => { rec.onstop = () => res(new Blob(chunks, { type: mime })); });
        rec.start();
        video.play();
        await new Promise((resolve) => {
          const tick = () => {
            if (video.ended) { resolve(); return; }
            ctx.save();
            if (mode === "90") { ctx.translate(canvas.width, 0); ctx.rotate(Math.PI / 2); }
            else if (mode === "180") { ctx.translate(canvas.width, canvas.height); ctx.rotate(Math.PI); }
            else if (mode === "270") { ctx.translate(0, canvas.height); ctx.rotate(-Math.PI / 2); }
            else { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
            ctx.drawImage(video, 0, 0, vw, vh);
            ctx.restore();
            requestAnimationFrame(tick);
          };
          tick();
        });
        rec.stop();
        const blob = await stopped;
        URL.revokeObjectURL(url);
        downloadBlob(blob, `rotated-${mode}.webm`);
        q("#roInfo").textContent = "Done ✓";
      } catch { q("#roInfo").textContent = "Rotate failed"; }
    });
  });

  // 11. Video to GIF
  add("gif", "Video → GIF", "Video ke frames se animated GIF banao (5–20 frames).", `
    <input type="file" id="gfFile" accept="video/*" class="file-input" />
    <div class="row">
      <label>Frames <input type="number" id="gfN" value="10" min="3" max="20" class="num" /></label>
      <label>Width <input type="number" id="gfW" value="320" min="80" max="640" class="num" /></label>
      <label>FPS <input type="number" id="gfFps" value="8" min="2" max="20" class="num" /></label>
      <button class="btn btn-primary" id="gfBtn">Make GIF</button>
    </div>
    <div class="muted" id="gfInfo"></div>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#gfBtn").addEventListener("click", async () => {
      const f = q("#gfFile").files[0]; if (!f) return toast("Choose a video first");
      if (typeof GIF === "undefined") return toast("GIF library still loading");
      const n = Math.max(3, Math.min(20, Number(q("#gfN").value) || 10));
      const outW = Math.max(80, Math.min(640, Number(q("#gfW").value) || 320));
      const fps = Math.max(2, Math.min(20, Number(q("#gfFps").value) || 8));
      q("#gfInfo").textContent = "Rendering frames…";
      try {
        const { video, url } = await loadVideo(f);
        const ratio = video.videoHeight / video.videoWidth;
        const outH = Math.round(outW * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = outW; canvas.height = outH;
        const ctx = canvas.getContext("2d");
        const gif = new GIF({ workers: 2, quality: 10, width: outW, height: outH, workerScript: "https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.worker.js" });
        const step = video.duration / n;
        for (let i = 0; i < n; i++) {
          await seek(video, i * step);
          ctx.drawImage(video, 0, 0, outW, outH);
          gif.addFrame(ctx, { copy: true, delay: 1000 / fps });
          q("#gfInfo").textContent = `Frame ${i + 1}/${n}…`;
        }
        URL.revokeObjectURL(url);
        gif.on("finished", (blob) => {
          downloadBlob(blob, "video.gif");
          q("#gfInfo").textContent = `Done ✓ ${(blob.size / 1024).toFixed(0)} KB`;
        });
        q("#gfInfo").textContent = "Encoding GIF…";
        gif.render();
      } catch { q("#gfInfo").textContent = "GIF failed"; }
    });
  });

  // 12. Video storyboard
  add("storyboard", "Storyboard Sheet", "Video ke 12 frames ka contact sheet PNG banao.", `
    <input type="file" id="sbFile" accept="video/*" class="file-input" />
    <button class="btn btn-primary" id="sbBtn">Make Storyboard → PNG</button>
    <canvas id="sbCanvas" class="preview-canvas"></canvas>
  `, (root) => {
    const q = (s) => root.querySelector(s);
    q("#sbBtn").addEventListener("click", async () => {
      const f = q("#sbFile").files[0]; if (!f) return toast("Choose a video first");
      try {
        const { video, url } = await loadVideo(f);
        const cols = 4, rows = 3, cellW = 320, cellH = Math.round(cellW * (video.videoHeight / video.videoWidth));
        const c = q("#sbCanvas");
        c.width = cols * cellW; c.height = rows * cellH;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#000"; ctx.fillRect(0, 0, c.width, c.height);
        const step = video.duration / (cols * rows);
        const tmp = document.createElement("canvas");
        tmp.width = cellW; tmp.height = cellH;
        const tctx = tmp.getContext("2d");
        for (let i = 0; i < cols * rows; i++) {
          await seek(video, i * step);
          tctx.drawImage(video, 0, 0, cellW, cellH);
          const x = (i % cols) * cellW, y = Math.floor(i / cols) * cellH;
          ctx.drawImage(tmp, x, y);
          ctx.fillStyle = "rgba(0,0,0,.6)";
          ctx.fillRect(x + 4, y + 4, 58, 20);
          ctx.fillStyle = "#fff"; ctx.font = "13px sans-serif";
          ctx.fillText(`${(i * step).toFixed(1)}s`, x + 10, y + 19);
        }
        URL.revokeObjectURL(url);
        const blob = await new Promise((res) => c.toBlob(res, "image/png"));
        downloadBlob(blob, "storyboard.png");
      } catch { toast("Storyboard failed"); }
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
