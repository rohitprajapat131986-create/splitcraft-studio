(() => {
  'use strict';
  const T = window.MEDIA_TOOLS || (window.MEDIA_TOOLS = []);
  const num = (v, fb = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : fb; };
  const hex = (h, fb) => {
    const m = String(h || '').replace('#', '');
    if (m.length !== 6 || /[^0-9a-f]/i.test(m)) return fb;
    return [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)];
  };
  const add = (o) => T.push(o);

  add({ id: 'b11m-duotone', name: 'Duotone Image', desc: 'Map brightness to two colours.', fields: [['dark', 'Dark colour', '#1e1b4b'], ['light', 'Light colour', '#22d3ee']], draw: (ctx, img, v, w, h) => {
    const d = ctx.getImageData(0, 0, w, h), p = d.data, a = hex(v.dark, [0, 0, 0]), b = hex(v.light, [255, 255, 255]);
    for (let i = 0; i < p.length; i += 4) {
      const lum = (0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]) / 255;
      p[i] = a[0] + (b[0] - a[0]) * lum; p[i + 1] = a[1] + (b[1] - a[1]) * lum; p[i + 2] = a[2] + (b[2] - a[2]) * lum;
    }
    ctx.putImageData(d, 0, 0);
  } });

  add({ id: 'b11m-mirror', name: 'Mirror Image', desc: 'Flip horizontal, vertical or both.', fields: [['mode', 'Mode', 'h', 'select', [['h', 'Horizontal'], ['v', 'Vertical'], ['b', 'Both']]]], draw: (ctx, img, v, w, h) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    if (v.mode === 'h' || v.mode === 'b') { x.save(); x.translate(w, 0); x.scale(-1, 1); x.drawImage(img, 0, 0, w, h); x.restore(); }
    if (v.mode === 'v') { x.save(); x.translate(0, h); x.scale(1, -1); x.drawImage(img, 0, 0, w, h); x.restore(); }
    if (v.mode === 'b') { x.save(); x.globalAlpha = 0.5; x.translate(0, h); x.scale(1, -1); x.drawImage(c, 0, 0, w, h); x.restore(); }
    ctx.clearRect(0, 0, w, h); ctx.drawImage(c, 0, 0);
  } });

  add({ id: 'b11m-sharpen', name: 'Sharpen & Denoise', desc: 'Simple convolution sharpen on the image.', fields: [['amt', 'Strength', 1]], draw: (ctx, img, v, w, h) => {
    const k = Math.max(0, Math.min(2, num(v.amt, 1)));
    const src = ctx.getImageData(0, 0, w, h), s = src.data, out = ctx.createImageData(w, h), o = out.data;
    const kern = [0, -k, 0, -k, 1 + 4 * k, -k, 0, -k, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        let sum = 0;
        for (let ky = -1; ky <= 1; ky++) for (let kx = -1; kx <= 1; kx++) {
          const px = Math.min(w - 1, Math.max(0, x + kx)), py = Math.min(h - 1, Math.max(0, y + ky));
          sum += s[(py * w + px) * 4 + c] * kern[(ky + 1) * 3 + (kx + 1)];
        }
        o[i + c] = Math.max(0, Math.min(255, sum));
      }
      o[i + 3] = s[i + 3];
    }
    ctx.putImageData(out, 0, 0);
  } });

  add({ id: 'b11m-cb', name: 'Colour-Blind Simulator', desc: 'Preview how the image looks with colour vision deficiency.', fields: [['type', 'Type', 'deut', 'select', [['prot', 'Protanopia'], ['deut', 'Deuteranopia'], ['trit', 'Tritanopia'], ['achro', 'Achromatopsia']]]], draw: (ctx, img, v, w, h) => {
    const M = { prot: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]], deut: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]], trit: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]], achro: [[0.299, 0.587, 0.114], [0.299, 0.587, 0.114], [0.299, 0.587, 0.114]] }[v.type];
    const d = ctx.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], g = p[i + 1], b = p[i + 2];
      p[i] = M[0][0] * r + M[0][1] * g + M[0][2] * b;
      p[i + 1] = M[1][0] * r + M[1][1] * g + M[1][2] * b;
      p[i + 2] = M[2][0] * r + M[2][1] * g + M[2][2] * b;
    }
    ctx.putImageData(d, 0, 0);
  } });

  add({ id: 'b11m-mosaic', name: 'Pixelate / Mosaic', desc: 'Blur blocks into a mosaic pattern.', fields: [['size', 'Block size (px)', 14]], draw: (ctx, img, v, w, h) => {
    const b = Math.max(2, Math.round(num(v.size, 14)));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w / b)); c.height = Math.max(1, Math.round(h / b));
    const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, w, h); ctx.drawImage(c, 0, 0, w, h); ctx.imageSmoothingEnabled = true;
  } });

  add({ id: 'b11m-meme', name: 'Meme Text Maker', desc: 'Add top and bottom caption text like a meme.', fields: [['top', 'Top text', 'WHEN THE CODE WORKS'], ['bottom', 'Bottom text', 'ON FIRST TRY'], ['size', 'Font size (% height)', 10]], draw: (ctx, img, v, w, h) => {
    const fs = Math.max(10, Math.round(h * num(v.size, 10) / 100));
    ctx.font = 'bold ' + fs + 'px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center'; ctx.lineWidth = Math.max(2, fs / 12); ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff';
    const show = (text, y) => { if (!text) return; ctx.strokeText(String(text).toUpperCase(), w / 2, y); ctx.fillText(String(text).toUpperCase(), w / 2, y); };
    show(v.top, fs * 1.2); show(v.bottom, h - fs * 0.5);
  } });

  add({ id: 'b11m-feed', name: 'Feed Grid Planner', desc: 'Overlay a 3×3 Instagram grid guide on your image.', fields: [['cols', 'Columns', 3]], draw: (ctx, img, v, w, h) => {
    const n = Math.max(2, Math.min(6, Math.round(num(v.cols, 3))));
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = Math.max(1, Math.round(w / 400));
    for (let i = 1; i < n; i++) { const x = w * i / n; const y = h * i / n; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  } });

  add({ id: 'b11m-seamless', name: 'Seamless Tile Maker', desc: 'Make a mirror-tiled 2×2 seamless pattern from the image.', fields: [['size', 'Tile size', '2', 'select', [['2', '2×2'], ['3', '3×3']]]], draw: (ctx, img, v, w, h) => {
    const n = Math.max(2, Math.min(3, Math.round(num(v.size, 2))));
    const cw = Math.round(w / n), ch = Math.round(h / n);
    const t = document.createElement('canvas'); t.width = cw; t.height = ch; t.getContext('2d').drawImage(img, 0, 0, cw, ch, 0, 0, cw, ch);
    ctx.clearRect(0, 0, w, h);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      ctx.save();
      ctx.translate(x * cw + (x % 2 ? cw : 0), y * ch + (y % 2 ? ch : 0));
      ctx.scale(x % 2 ? -1 : 1, y % 2 ? -1 : 1);
      ctx.drawImage(t, 0, 0, cw, ch);
      ctx.restore();
    }
  } });

  add({ id: 'b11m-bead', name: 'Bead / Cross-Stitch Grid', desc: 'Quantize into a labelled grid pattern for craft work.', fields: [['cell', 'Cell size (px)', 12], ['grid', 'Show grid', 1]], draw: (ctx, img, v, w, h) => {
    const csz = Math.max(4, Math.round(num(v.cell, 12)));
    const cw = Math.max(1, Math.round(w / csz)), ch = Math.max(1, Math.round(h / csz));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'); x.drawImage(img, 0, 0, cw, ch);
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, w, h); ctx.drawImage(c, 0, 0, w, h); ctx.imageSmoothingEnabled = true;
    if (num(v.grid, 1)) { ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; for (let i = 0; i <= cw; i++) { ctx.beginPath(); ctx.moveTo(i * csz, 0); ctx.lineTo(i * csz, h); ctx.stroke(); } for (let j = 0; j <= ch; j++) { ctx.beginPath(); ctx.moveTo(0, j * csz); ctx.lineTo(w, j * csz); ctx.stroke(); } }
  } });

  add({ id: 'b11m-frame', name: 'Screenshot Beautifier', desc: 'Add padded background and rounded corners.', fields: [['pad', 'Padding (px)', 40], ['bg', 'Background', '#111827'], ['radius', 'Corner radius (px)', 18]], draw: (ctx, img, v, w, h) => {
    const pad = Math.max(0, Math.round(num(v.pad, 40))), r = Math.max(0, Math.round(num(v.radius, 18)));
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = String(v.bg || '#111827'); ctx.fillRect(0, 0, w, h);
    ctx.save(); ctx.beginPath();
    const X = pad, Y = pad, W = Math.max(1, w - pad * 2), H = Math.max(1, h - pad * 2);
    ctx.moveTo(X + r, Y); ctx.lineTo(X + W - r, Y); ctx.quadraticCurveTo(X + W, Y, X + W, Y + r); ctx.lineTo(X + W, Y + H - r); ctx.quadraticCurveTo(X + W, Y + H, X + W - r, Y + H); ctx.lineTo(X + r, Y + H); ctx.quadraticCurveTo(X, Y + H, X, Y + H - r); ctx.lineTo(X, Y + r); ctx.quadraticCurveTo(X, Y, X + r, Y); ctx.closePath(); ctx.clip();
    ctx.drawImage(c, X, Y, W, H); ctx.restore();
  } });

  window.MEDIA_TOOLS = T;
  const el = (id) => document.getElementById(id);
  let activeId = null, img = null, qt = '';
  const list = () => T.filter((x) => !qt || (x.name + ' ' + x.desc + ' ' + x.id).toLowerCase().includes(qt.trim().toLowerCase()));

  function nav() {
    const n = el('toolNav'); if (!n) return;
    n.innerHTML = '';
    list().forEach((x) => {
      const b = document.createElement('button'); b.className = 'nav-btn' + (x.id === activeId ? ' active' : ''); b.textContent = x.name;
      b.onclick = () => { activeId = x.id; history.replaceState(null, '', '#' + x.id); nav(); render(); };
      n.appendChild(b);
    });
  }

  function render() {
    const root = el('toolRoot'); if (!root) return;
    const tool = T.find((x) => x.id === activeId) || T[0];
    root.innerHTML = '';
    const h2 = document.createElement('h2'); h2.textContent = tool.name; h2.style.fontSize = '16px'; h2.style.margin = '0 0 4px';
    const p = document.createElement('p'); p.textContent = tool.desc; p.style.cssText = 'font-size:12px;color:#989ab3;margin:0 0 12px';
    const drop = document.createElement('div'); drop.id = 'drop';
    drop.innerHTML = 'Click or drop an image here (JPG / PNG / WebP)';
    const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.style.display = 'none';
    drop.onclick = () => file.click();
    drop.ondragover = (e) => { e.preventDefault(); drop.style.borderColor = '#6366f1'; };
    drop.ondragleave = () => { drop.style.borderColor = '#3a3a55'; };
    drop.ondrop = (e) => { e.preventDefault(); drop.style.borderColor = '#3a3a55'; if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); };
    file.onchange = () => { if (file.files[0]) load(file.files[0]); };

    const grid = document.createElement('div'); grid.className = 'form-grid';
    const inputs = {};
    (tool.fields || []).forEach((f) => {
      const key = f[0], label = f[1], def = f[2], type = f[3] || 'text';
      const w = document.createElement('div'); w.className = 'field';
      const l = document.createElement('label'); l.textContent = label; w.appendChild(l);
      let inp;
      if (type === 'select') { inp = document.createElement('select'); (f[4] || []).forEach((o) => { const op = document.createElement('option'); op.value = String(o[0]); op.textContent = o[1]; inp.appendChild(op); }); inp.value = String(def); }
      else { inp = document.createElement('input'); inp.type = 'number'; inp.step = 'any'; inp.value = String(def == null ? '' : def); if (isNaN(parseFloat(def))) { inp.type = 'text'; } }
      w.appendChild(inp); grid.appendChild(w); inputs[key] = inp;
    });

    const actions = document.createElement('div');
    const dl = document.createElement('button'); dl.className = 'btn btn-primary'; dl.textContent = 'Download PNG';
    actions.appendChild(dl);

    const canvas = document.createElement('canvas');
    root.appendChild(h2); root.appendChild(p); root.appendChild(grid); root.appendChild(drop); root.appendChild(file); root.appendChild(actions); root.appendChild(canvas);

    const paint = () => {
      if (!img) return;
      const w = img.naturalWidth, h = img.naturalHeight;
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
      const vals = {}; Object.keys(inputs).forEach((k) => { vals[k] = inputs[k].value; });
      try { tool.draw(ctx, img, vals, w, h); } catch (e) { drop.textContent = 'Error: ' + (e && e.message ? e.message : e); }
    };
    Object.values(inputs).forEach((i) => { i.oninput = paint; i.onchange = paint; });
    dl.onclick = () => { if (!img) { drop.textContent = 'Add an image first'; return; } canvas.toBlob((b) => { const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = tool.id + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); }, 'image/png'); };
    function load(f) {
      const u = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => { img = im; drop.textContent = f.name + ' · ' + im.naturalWidth + '×' + im.naturalHeight; paint(); };
      im.onerror = () => { drop.textContent = 'Could not read that file'; };
      im.src = u;
    }
    if (img) paint();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const s = el('searchInput');
    if (s) s.oninput = () => { qt = s.value; nav(); };
    activeId = (location.hash || '').replace(/^#/, '') || T[0].id;
    nav(); render();
    window.addEventListener('hashchange', () => { activeId = (location.hash || '').replace(/^#/, '') || T[0].id; nav(); render(); });
  });
})();
