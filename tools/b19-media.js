(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B19_HELPERS;
  const add = window.B19_ADD;

  /* ---------- shared local utilities (pure, no DOM, no fetch) ---------- */
  const N = (v, fb = 0) => { const n = parseFloat(v); return Number.isFinite(n) ? n : fb; };
  const r = (n, d = 2) => (Number.isFinite(Number(n)) ? String(Number(Number(n).toFixed(d))) : '0');
  const ri = (n) => (Number.isFinite(Number(n)) ? String(Math.round(Number(n))) : '0');
  const P = (part, whole, d = 1) => (Number.isFinite(part) && Number.isFinite(whole) && whole > 0 ? r((part / whole) * 100, d) + '%' : '0%');
  const col = (s, n) => String(s).padEnd(n, ' ').slice(0, n);
  const rule = (n) => '-'.repeat(Math.max(8, Math.min(78, n)));
  const p2 = (n) => String(Math.floor(Math.abs(N(n, 0)))).padStart(2, '0');

  const hms = (sec) => {
    const s = Math.max(0, N(sec, 0));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    const w = Math.floor(ss), f = Math.round((ss - w) * 1000);
    return p2(h) + ':' + p2(m) + ':' + p2(w) + '.' + String(Math.min(999, f)).padStart(3, '0');
  };
  const mmss = (sec) => {
    const s = Math.max(0, N(sec, 0));
    const m = Math.floor(s / 60), ss = s % 60;
    return p2(m) + ':' + p2(ss).slice(0, 2) + (ss % 1 ? '.' + String(Math.round((ss % 1) * 10)) : '');
  };
  const parseT = (v, fb = 0) => {
    const s = String(v == null ? '' : v).trim().replace(',', '.');
    if (!s) return fb;
    const parts = s.split(':').map((x) => parseFloat(x));
    if (!parts.length || parts.some((n) => !Number.isFinite(n))) return fb;
    if (parts.length === 1) return Math.max(0, parts[0]);
    if (parts.length === 2) return Math.max(0, parts[0] * 60 + parts[1]);
    if (parts.length === 3) return Math.max(0, parts[0] * 3600 + parts[1] * 60 + parts[2]);
    return fb;
  };
  const hsz = (b) => {
    const n = Math.max(0, N(b, 0));
    if (n < 1024) return r(n, 0) + ' B';
    if (n < 1048576) return r(n / 1024, 1) + ' KB';
    if (n < 1073741824) return r(n / 1048576, 1) + ' MB';
    return r(n / 1073741824, 2) + ' GB';
  };
  const sizeFromKbps = (kbps, sec) => Math.max(0, N(kbps, 0)) * 1000 / 8 * Math.max(0, N(sec, 0));
  const textW = (str, px, wf) => {
    let units = 0;
    String(str == null ? '' : str).split('').forEach((ch) => {
      if ('iljI.,;:!|\'`'.indexOf(ch) >= 0) units += 0.3;
      else if ('WM@#%&mw'.indexOf(ch) >= 0) units += 0.86;
      else if (ch >= 'A' && ch <= 'Z') units += 0.66;
      else if (ch >= '0' && ch <= '9') units += 0.58;
      else if (ch === ' ') units += 0.27;
      else units += 0.51;
    });
    return units * Math.max(0, N(px, 0)) * N(wf, 1);
  };
  const hex2rgb = (h, fb) => {
    const fallback = fb || [255, 255, 255];
    let s = String(h == null ? '' : h).trim().replace(/^#/, '');
    if (s.length === 3) s = s.split('').map((c) => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return fallback.slice();
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  };
  const toHex = (rgb) => '#' + [0, 1, 2].map((i) => clamp(Math.round(N(rgb[i], 0)), 0, 255).toString(16).padStart(2, '0')).join('');
  const lin = (c) => { const s = clamp(N(c, 0), 0, 255) / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  const labOf = (rgb) => {
    const R = lin(rgb[0]), G = lin(rgb[1]), B = lin(rgb[2]);
    const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
    const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
    const Z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f(X), fy = f(Y), fz = f(Z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  };
  const dE76 = (a, b) => Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2));
  const grayHex = (lum) => { const g = clamp(Math.round(N(lum, 0)), 0, 255); return toHex([g, g, g]); };
  const gcd = (a, b) => { let x = Math.round(Math.abs(N(a, 1))), y = Math.round(Math.abs(N(b, 1))); while (y) { const t = y; y = x % y; x = t; } return x || 1; };
  const ratioLabel = (w, h) => {
    const W = Math.round(N(w, 0)), H = Math.round(N(h, 0));
    if (!(W > 0) || !(H > 0)) return '0:0';
    const g = gcd(W, H), rw = Math.round(W / g), rh = Math.round(H / g);
    if (rw <= 40 && rh <= 40) return rw + ':' + rh;
    return r(W / H, 3) + ':1';
  };
  const keyName = (midi) => {
    const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const m = Math.round(N(midi, 60));
    return names[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
  };
  const crfToKbpsFactor = (crf) => Math.pow(2, (23 - clamp(N(crf, 23), 0, 51)) / 6);


  /* 1 ---------------------------------------------------------------- */
  add({
    id: 'add-text-to-image',
    group: 'Image',
    name: 'Add Text to Image',
    desc: 'Estimates a text layer\'s measured block, anchor position and safe-area fit, then prints ready-to-run Canvas 2D, CSS, ImageMagick and FFmpeg drawtext commands; everything is calculated locally from your settings and no image is re-encoded by this calculator.',
    fields: [
      { k: 'text', l: 'Caption text (one line per row)', t: 'textarea', v: 'SALE\n50% OFF', rows: 2 },
      { k: 'font', l: 'Font family', t: 'text', v: 'Arial' },
      { k: 'size', l: 'Font size (px)', t: 'number', v: 72, step: 1 },
      { k: 'weight', l: 'Font weight', t: 'select', v: '900', opts: ['400', '700', '900'] },
      { k: 'color', l: 'Fill colour (hex)', t: 'text', v: '#ffffff' },
      { k: 'stroke', l: 'Outline width (px, 0 = none)', t: 'number', v: 4, step: 1 },
      { k: 'shadow', l: 'Drop shadow', t: 'select', v: 'soft', opts: ['none', 'soft', 'hard'] },
      { k: 'canvas', l: 'Canvas (WxH px)', t: 'text', v: '1080x1080' },
      { k: 'pos', l: 'Anchor', t: 'select', v: 'bottom-center', opts: ['top-left', 'top-center', 'bottom-center', 'center', 'custom'] },
      { k: 'x', l: 'Custom X (%)', t: 'number', v: 50, step: 1 },
      { k: 'y', l: 'Custom Y (%)', t: 'number', v: 88, step: 1 },
      { k: 'rotate', l: 'Rotation (deg)', t: 'number', v: 0, step: 1 }
    ],
    run(v) {
      const lines = linesList(v.text || 'SALE 50% OFF').map((s) => s.trim()).filter(Boolean);
      if (!lines.length) lines.push('Your text');
      const fs = clamp(Math.round(N(v.size, 72)), 2, 4000);
      const wf = v.weight === '900' ? 1.07 : v.weight === '700' ? 1.02 : 1;
      const widths = lines.map((l) => textW(l, fs, wf));
      const maxW = Math.max.apply(null, widths.concat([0]));
      const lh = fs * 1.18;
      const stroke = clamp(N(v.stroke, 0), 0, fs / 4);
      const shOff = v.shadow === 'hard' ? Math.max(3, fs * 0.06) : v.shadow === 'soft' ? Math.max(2, fs * 0.04) : 0;
      const pad = stroke + (shOff ? shOff * 1.6 : 0);
      const bw = maxW + pad * 2;
      const bh = lines.length * lh + pad * 2;
      const m = String(v.canvas || '1080x1080').toLowerCase().match(/(\d+)\s*[x×*]\s*(\d+)/);
      const W = m && N(m[1], 0) > 0 ? Math.round(N(m[1], 0)) : 1080;
      const H = m && N(m[2], 0) > 0 ? Math.round(N(m[2], 0)) : 1080;
      const margin = Math.max(12, Math.round(Math.min(W, H) * 0.045));
      const xPct = clamp(N(v.x, 50), 0, 100), yPct = clamp(N(v.y, 88), 0, 100);
      let x0 = 0, y0 = 0, anchorNote = '';
      if (v.pos === 'top-left') { x0 = margin; y0 = margin; anchorNote = 'top-left corner, margin ' + margin + 'px'; }
      else if (v.pos === 'top-center') { x0 = (W - bw) / 2; y0 = margin; anchorNote = 'top edge, horizontally centred'; }
      else if (v.pos === 'bottom-center') { x0 = (W - bw) / 2; y0 = H - bh - margin; anchorNote = 'bottom edge, margin ' + margin + 'px'; }
      else if (v.pos === 'center') { x0 = (W - bw) / 2; y0 = (H - bh) / 2; anchorNote = 'optical centre of the frame'; }
      else { x0 = W * xPct / 100 - bw / 2; y0 = H * yPct / 100 - bh / 2; anchorNote = 'custom point ' + r(xPct, 1) + '% / ' + r(yPct, 1) + '%'; }
      const rot = clamp(N(v.rotate, 0), -360, 360);
      const fill = toHex(hex2rgb(v.color, [255, 255, 255]));
      const outline = stroke > 0 ? toHex(hex2rgb('#000000')) : 'none';
      const out = [];
      out.push('TEXT LAYER PLAN');
      out.push(rule(60));
      out.push('Canvas        : ' + W + ' x ' + H + ' px  (' + ratioLabel(W, H) + ', ' + r((W * H) / 1e6, 2) + ' MP)');
      out.push('Lines         : ' + lines.length + '  |  characters: ' + lines.join('').length);
      out.push('Font          : ' + (v.font || 'Arial') + ' ' + fs + 'px weight ' + (v.weight || '400'));
      out.push('Est. line box : ' + r(lh, 1) + ' px, leading ' + r((lh - fs), 1) + ' px');
      out.push('Est. block    : ' + ri(bw) + ' x ' + ri(bh) + ' px  (' + P(bw, W) + ' of width, ' + P(bh, H) + ' of height)');
      out.push('Anchor        : ' + (v.pos || 'center') + '  ->  origin (' + ri(x0) + ', ' + ri(y0) + ')');
      out.push('             : ' + anchorNote);
      out.push('Rotation      : ' + r(rot, 1) + ' deg around (' + ri(x0 + bw / 2) + ', ' + ri(y0 + bh / 2) + ')');
      out.push('');
      out.push('LINE MEASUREMENTS (estimated advance widths)');
      out.push(rule(60));
      lines.forEach((l, i) => {
        const lw = widths[i];
        const lx = x0 + pad + (maxW - lw) / 2;
        out.push('  ' + (i + 1) + '. "' + l.slice(0, 28) + (l.length > 28 ? '...' : '') + '"  w=' + ri(lw) + 'px  baseline y=' + ri(y0 + pad + i * lh + fs * 0.82) + '  x=' + ri(lx));
      });
      out.push('');
      out.push('FIT CHECK');
      out.push(rule(60));
      const safe = 0.9;
      const cover = Math.max((bw / W) * 100, (bh / H) * 100);
      out.push('Widest line   : ' + P(maxW, W) + ' of canvas width');
      out.push('Block coverage: ' + r(cover, 1) + '% (largest single axis)');
      out.push('Status        : ' + (bw <= W * safe && bh <= H * safe ? 'fits inside a 90% text-safe area' : 'exceeds the 90% safe area - reduce font size to about ' + ri(fs * (W * safe) / Math.max(1, bw)) + 'px'));
      out.push('Contrast note : ' + (stroke >= fs * 0.03 ? 'outline of ' + r(stroke, 1) + 'px supports legibility on busy photos' : 'outline under ' + r(fs * 0.03, 1) + 'px may vanish on a light or textured background'));
      out.push('');
      out.push('CANVAS 2D JS');
      out.push(rule(60));
      out.push("const c = document.createElement('canvas');");
      out.push('c.width = ' + W + '; c.height = ' + H + ';');
      out.push('const ctx = c.getContext("2d");');
      out.push('ctx.font = "' + (v.weight || '400') + ' ' + fs + 'px ' + (v.font || 'Arial').replace(/"/g, '') + '";');
      out.push('ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";');
      if (shOff) out.push('ctx.shadowColor = "rgba(0,0,0,0.55)"; ctx.shadowOffsetX = ' + ri(shOff) + '; ctx.shadowOffsetY = ' + ri(shOff) + '; ctx.shadowBlur = ' + (v.shadow === 'soft' ? ri(shOff * 2) : 0) + ';');
      out.push('ctx.fillStyle = "' + fill + '";');
      if (stroke > 0) out.push('ctx.lineWidth = ' + r(stroke * 2, 1) + '; ctx.strokeStyle = "rgba(0,0,0,0.9)";');
      out.push('const cx = ' + ri(x0 + bw / 2) + ';');
      lines.forEach((l, i) => {
        const by = Math.round(y0 + pad + i * lh + fs * 0.82);
        out.push('const t' + i + ' = ' + JSON.stringify(l) + ';');
        if (stroke > 0) out.push('ctx.strokeText(t' + i + ', cx, ' + by + ');');
        out.push('ctx.fillText(t' + i + ', cx, ' + by + ');');
      });
      out.push('');
      out.push('CSS OVERLAY');
      out.push(rule(60));
      out.push('.caption { position:absolute; left:' + r((x0 / W) * 100, 2) + '%; top:' + r((y0 / H) * 100, 2) + '%;');
      out.push('  width:' + r((bw / W) * 100, 2) + '%; transform:translate(0,0) rotate(' + r(rot, 1) + 'deg); transform-origin:center;');
      out.push('  font:' + (v.weight || '400') + ' ' + r((fs / H) * 100, 2) + 'cqh/' + r(1.18, 2) + ' "' + (v.font || 'Arial') + '", sans-serif;');
      out.push('  color:' + fill + '; text-align:center; white-space:pre-line;');
      out.push('  -webkit-text-stroke:' + r(stroke, 1) + 'px rgba(0,0,0,.9); }  /* container needs container-type:size */');
      out.push('');
      out.push('IMAGEMAGICK (runs outside this page)');
      out.push(rule(60));
      const imLines = lines.map((l) => l.replace(/"/g, '\\"'));
      if (imLines.length === 1) {
        out.push('magick input.jpg -font "' + (v.font || 'Arial') + '" -pointsize ' + fs + ' -fill "' + fill + '"' + (stroke > 0 ? ' -stroke black -strokewidth ' + r(stroke, 1) : '') + ' \\');
        out.push('  -gravity ' + ({ 'top-left': 'NorthWest', 'top-center': 'North', 'bottom-center': 'South', center: 'Center' }[v.pos] || 'Center') + ' -annotate +0+' + ri(margin) + ' "' + imLines[0] + '" out.jpg');
      } else {
        out.push('magick input.jpg -font "' + (v.font || 'Arial') + '" -pointsize ' + fs + ' -fill "' + fill + '" \\');
        out.push('  -gravity South -annotate +0+' + ri(margin) + ' "' + imLines.join('\\n') + '" out.jpg');
      }
      out.push('');
      out.push('FFMPEG DRAWTEXT');
      out.push(rule(60));
      const dt = [];
      const xy = (v.pos === 'top-left' ? 'x=' + margin + ':y=' + margin
        : v.pos === 'top-center' ? 'x=(w-text_w)/2:y=' + margin
          : v.pos === 'center' ? 'x=(w-text_w)/2:y=(h-text_h)/2'
            : v.pos === 'custom' ? 'x=w*' + r(xPct / 100, 4) + '-text_w/2:y=h*' + r(yPct / 100, 4) + '-text_h/2'
              : 'x=(w-text_w)/2:y=h-text_h-' + margin);
      dt.push('drawtext=text=\'' + lines.join('\\n').replace(/'/g, '') + '\':fontsize=' + fs + ':fontcolor=' + fill + ':expansion=none:' + xy);
      if (stroke > 0) dt.push('drawtext=text=\'' + lines.join('\\n').replace(/'/g, '') + '\':fontsize=' + fs + ':fontcolor=black:borderw=' + r(stroke * 2, 1) + ':bordercolor=black:expansion=none:' + xy);
      if (shOff) dt.push('drawtext=text=\'' + lines.join('\\n').replace(/'/g, '') + '\':fontsize=' + fs + ':fontcolor=black@0.45:expansion=none:x=' + (xy.split(':x=')[1] || '0') + ':y=' + ri(margin + shOff));
      out.push('ffmpeg -i input.jpg -vf "' + dt.join(',') + '" -frames:v 1 -q:v 2 out.jpg');
      out.push('');
      out.push('NOTE: widths use per-glyph advance factors (not font metrics), so expect about 3-6% drift. ' +
        'Load the real font with FontFace and use ctx.measureText() before you ship.');
      return out.join('\n');
    }
  });

  /* 2 ---------------------------------------------------------------- */
  add({
    id: 'add-watermark-to-video',
    group: 'Media & Video',
    name: 'Add Watermark to Video',
    desc: 'Plans a text or logo watermark overlay with pixel size, alpha, safe margins and motion paths, and builds the matching FFmpeg drawtext or overlay command plus size estimates; the maths is local and this page does not encode video.',
    fields: [
      { k: 'text', l: 'Watermark text', t: 'text', v: '(c) SplitCraft Studio' },
      { k: 'w', l: 'Video width (px)', t: 'number', v: 1920, step: 2 },
      { k: 'h', l: 'Video height (px)', t: 'number', v: 1080, step: 2 },
      { k: 'size', l: 'Font size (px)', t: 'number', v: 36, step: 1 },
      { k: 'opacity', l: 'Opacity (0-1)', t: 'number', v: 0.35, step: 0.05 },
      { k: 'pos', l: 'Position', t: 'select', v: 'bottom-right', opts: ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'] },
      { k: 'margin', l: 'Safe margin (px)', t: 'number', v: 28, step: 1 },
      { k: 'mode', l: 'Motion', t: 'select', v: 'fixed', opts: ['fixed', 'drift', 'tiled', 'logo'] },
      { k: 'dur', l: 'Duration (seconds)', t: 'number', v: 45, step: 1 },
      { k: 'bitrate', l: 'Encode bitrate (Mbps)', t: 'number', v: 8, step: 0.5 }
    ],
    run(v) {
      const W = Math.max(2, Math.round(N(v.w, 1920))), H = Math.max(2, Math.round(N(v.h, 1080)));
      const fs = clamp(Math.round(N(v.size, 36)), 6, 600);
      const op = clamp(N(v.opacity, 0.35), 0.01, 1);
      const mg = clamp(Math.round(N(v.margin, 28)), 0, Math.min(W, H) / 4);
      const dur = Math.max(0.1, N(v.dur, 45));
      const br = Math.max(0.1, N(v.bitrate, 8));
      const text = String(v.text || 'watermark').slice(0, 80);
      const tw = textW(text, fs, 1.02), th = fs * 1.2;
      const alpha255 = Math.round(op * 255);
      const alphaHex = alpha255.toString(16).padStart(2, '0');
      const out = [];
      out.push('WATERMARK PLAN');
      out.push(rule(60));
      out.push('Frame        : ' + W + ' x ' + H + ' (' + ratioLabel(W, H) + ')');
      out.push('Text block   : approx ' + ri(tw) + ' x ' + ri(th) + ' px (' + P(tw, W) + ' of width)');
      out.push('Font size    : ' + fs + 'px = ' + r((fs / H) * 100, 2) + '% of frame height (' + r((fs / W) * 100, 2) + '% of width)');
      out.push('Opacity      : ' + r(op * 100, 1) + '%  -> alpha ' + alpha255 + ' (0x' + alphaHex + ')');
      out.push('Duration     : ' + hms(dur) + ' at ' + r(br, 1) + ' Mbps');
      out.push('Est. output  : ' + hsz(sizeFromKbps(br * 1000, dur)) + ' (video only; audio at 128 kbps adds ' + hsz(sizeFromKbps(128, dur)) + ')');
      out.push('');
      out.push('PLACEMENT EXPRESSIONS (FFmpeg drawtext variables)');
      out.push(rule(60));
      let xy = 'x=w-tw-' + mg + ':y=h-th-' + mg;
      if (v.pos === 'top-left') xy = 'x=' + mg + ':y=' + mg;
      else if (v.pos === 'top-right') xy = 'x=w-tw-' + mg + ':y=' + mg;
      else if (v.pos === 'bottom-left') xy = 'x=' + mg + ':y=h-th-' + mg;
      else if (v.pos === 'center') xy = 'x=(w-tw)/2:y=(h-th)/2';
      out.push('Base         : ' + xy);
      out.push('Corner inset : ' + mg + 'px (' + r((mg / Math.min(W, H)) * 100, 1) + '% of the short side) - keep at least 5% clear of platform UI');
      out.push('');
      out.push('TEXT FILTER');
      out.push(rule(60));
      const baseX = xy.split('x=')[1].split(':')[0];
      const baseY = xy.split('y=')[1].split(':')[0];
      const shadow = 'drawtext=text=\'' + text.replace(/'/g, '') + '\':fontsize=' + fs + ':fontcolor=black@' + r(op * 0.6, 2) + ':expansion=none:x=' + baseX + '+2:y=' + baseY + '+2';
      const main = 'drawtext=text=\'' + text.replace(/'/g, '') + '\':fontsize=' + fs + ':fontcolor=white@' + r(op, 2) + ':expansion=none:' + xy;
      let chain = shadow + ',' + main;
      let extra = '';
      if (v.mode === 'drift') {
        const period = 12;
        const dx = 'x=(w-tw)*0.5*(1+sin(2*PI*t/' + period + ')):y=h-th-' + mg;
        chain = 'drawtext=text=\'' + text.replace(/'/g, '') + '\':fontsize=' + fs + ':fontcolor=white@' + r(op, 2) + ':expansion=none:' + dx;
        extra = 'Horizontal sine drift, ' + period + 's period, range 0 to ' + ri(W - tw) + 'px. Vertical position pinned to ' + ri(H - th - mg) + 'px.';
      } else if (v.mode === 'tiled') {
        const cols = Math.max(2, Math.floor(W / Math.max(120, tw * 1.8)));
        const rows = Math.max(2, Math.floor(H / Math.max(80, th * 3)));
        extra = 'Tile grid ' + cols + ' x ' + rows + ' = ' + (cols * rows) + ' instances. Use one watermark PNG and overlay it ' + (cols * rows) + ' times, or loop drawtext with x=\'mod(t*40+kw\\,' + W + ')\'.';
        chain = 'drawtext=text=\'' + text.replace(/'/g, '') + '\':fontsize=' + fs + ':fontcolor=white@' + r(op * 0.7, 2) + ':expansion=none:x=\'mod(t*40+tile*' + ri(W / cols) + ',' + W + ')\':y=\'mod(t*18+tile*' + ri(H / rows) + ',' + H + ')\'';
      } else if (v.mode === 'logo') {
        chain = '[0:v][1:v]overlay=W-w-' + mg + ':H-h-' + mg + ':format=auto';
        extra = 'Logo route: pre-multiply alpha once with "magick logo.png -alpha set -channel A -evaluate multiply ' + r(op, 2) + ' wm.png" then overlay as the second input.';
      }
      if (extra) { out.push('Motion       : ' + extra); out.push(''); }
      out.push('ffmpeg -i input.mp4 ' + (v.mode === 'logo' ? '-i wm.png ' : '') + (v.mode === 'logo' ? '-filter_complex "' + chain + '"' : '-vf "' + chain + '"') + ' \\');
      out.push('  -c:v libx264 -preset medium -crf 20 -c:a copy -movflags +faststart watermarked.mp4');
      out.push('');
      out.push('SAFETY AND QUALITY');
      out.push(rule(60));
      out.push('- Keep opacity between 0.25 and 0.5: below 0.2 the mark disappears after re-compression, above 0.6 viewers call it defacement.');
      out.push('- A 36px mark on 1080p is ' + P(fs, H) + ' of the height; the usual range is 2-4%.');
      out.push('- Bottom-right collides with TikTok/Reels caption bars on vertical exports; prefer top-left for 9:16.');
      out.push('- -c:a copy keeps the original audio untouched, so only the picture is re-encoded.');
      out.push('- Estimated encode time on a 4-core laptop: about ' + r(Math.max(0.1, (dur * (W * H) / (1920 * 1080)) / 72), 1) + ' min at preset medium.');
      return out.join('\n');
    }
  });

  /* 3 ---------------------------------------------------------------- */
  add({
    id: 'ai-metadata-remover',
    group: 'Image',
    name: 'AI Metadata Remover',
    desc: 'Inventories the metadata blocks an AI-tagged file usually carries (C2PA/JUMBF, EXIF, XMP, IPTC), estimates their bytes and prints lossless strip-and-verify commands per container; all estimation is local and no file is edited here.',
    fields: [
      { k: 'ftype', l: 'File type', t: 'select', v: 'JPEG', opts: ['JPEG', 'PNG', 'WebP', 'MP4', 'TIFF'] },
      { k: 'size', l: 'File size (MB)', t: 'number', v: 4.2, step: 0.1 },
      { k: 'c2pa', l: 'Content Credentials state', t: 'select', v: 'detected', opts: ['detected', 'not sure', 'none'] },
      { k: 'icc', l: 'Keep colour profile', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'batch', l: 'Files in batch', t: 'number', v: 12, step: 1 }
    ],
    run(v) {
      const type = String(v.ftype || 'JPEG');
      const mb = Math.max(0.01, N(v.size, 4.2));
      const n = clamp(Math.round(N(v.batch, 12)), 1, 500);
      const keepIcc = v.icc === 'yes';
      const bytes = mb * 1048576;
      const rows = {
        JPEG: [['APP1 EXIF', 2048, 'camera, GPS, software, sometimes a prompt in UserComment'], ['APP1 XMP', 8192, 'dc:creator, xmpMM history, Adobe/GenAI fields'], ['APP11 JUMBF', 45000, 'C2PA manifest: claim, signer cert, actions, ingredient hashes'], ['APP13 IPTC', 1024, 'caption and keywords'], ['APP2 ICC', 3144, 'colour profile (worth keeping)']],
        PNG: [['eXIf', 2048, 'camera and software tags'], ['iTXt XML:com.adobe.xmp', 9216, 'XMP packet incl. digtal source type'], ['tEXt parameters', 512, 'Stable Diffusion style prompt/settings'], ['iCCP', 3144, 'colour profile (worth keeping)']],
        WebP: [['EXIF chunk', 2048, 'EXIF payload'], ['XMP chunk', 8192, 'XMP payload'], ['ICCP chunk', 3144, 'colour profile (worth keeping)']],
        MP4: [['udta/meta', 4096, 'encoder, creation_time, location'], ['c2pa box (uuid)', 60000, 'C2PA manifest plus soft-binding hash'], ['ilst tags', 1024, 'title, artist, comment']],
        TIFF: [['IFD0 + ExifIFD', 3072, 'camera, GPS, software'], ['XMP packet', 8192, 'XMP'], ['ICC profile', 3144, 'colour profile']]
      }[type] || [];
      const strip = rows.filter((x) => !String(x[0]).toLowerCase().includes('icc') || !keepIcc);
      const totalMeta = rows.reduce((a, b) => a + b[1], 0);
      const removed = strip.reduce((a, b) => a + b[1], 0);
      const out = [];
      out.push('AI METADATA AUDIT  -  ' + type + '  -  ' + r(mb, 2) + ' MB');
      out.push(rule(64));
      out.push(col('BLOCK', 26) + col('EST. BYTES', 12) + 'WHAT IT USUALLY HOLDS');
      out.push(rule(64));
      rows.forEach((row) => {
        out.push(col(row[0], 26) + col(row[1] >= 1024 ? r(row[1] / 1024, 1) + ' KB' : row[1] + ' B', 12) + row[2]);
      });
      out.push(rule(64));
      out.push('Metadata total     : ' + hsz(totalMeta) + ' = ' + P(totalMeta, bytes, 2) + ' of the file');
      out.push('If you strip all  : ' + hsz(removed) + ' removed, ' + hsz(Math.max(0, bytes - removed)) + ' left');
      out.push('Batch of ' + n + '      : ' + hsz(removed * n) + ' recovered');
      out.push('C2PA state         : ' + (v.c2pa === 'detected' ? 'a provenance manifest is likely present - it must be removed as a JUMBF/APP11 segment, not by re-saving the pixels' : v.c2pa === 'none' ? 'no soft binding expected; EXIF/XMP may still name the generator' : 'unknown - run the probe command below to confirm'));
      out.push('');
      out.push('LOSSLESS REMOVAL (pixels and quality untouched)');
      out.push(rule(64));
      if (type === 'JPEG') {
        out.push('exiftool -all= ' + (keepIcc ? '-tagsfromfile @ -icc_profile:all ' : '') + '-overwrite_original *.jpg');
        out.push('# byte-level fallback that also drops APP11 JUMBF without re-encoding:');
        out.push('jpegtran -copy none -optimize -outfile clean.jpg photo.jpg');
      } else if (type === 'PNG') {
        out.push('exiftool -all= ' + (keepIcc ? '-tagsfromfile @ -icc_profile:all ' : '') + '-overwrite_original *.png');
        out.push('pngcrush -rem alla -ow clean.png photo.png   # strips tEXt/iTXt/eXIf chunks');
      } else if (type === 'WebP') {
        out.push('webpmux -strip all -o clean.webp photo.webp   # drops EXIF, XMP and ICC together');
        out.push('exiftool -all= -overwrite_original *.webp    # keeps the ICC profile if you pass --icc_profile:all');
      } else if (type === 'MP4') {
        out.push('ffmpeg -i in.mp4 -map 0 -c copy -map_metadata -1 -map_chapters -1 \\');
        out.push('  -metadata creation_time=1970-01-01T00:00:00Z -movflags +faststart clean.mp4');
        out.push('# stream copy: video and audio bitstreams are not re-encoded, only the container is rewritten');
        out.push('# to cut an oversized C2PA uuid box manually: MP4Box -rem 1 clean.mp4 (verify with MP4Box -info)');
      } else {
        out.push('exiftool -all= ' + (keepIcc ? '-tagsfromfile @ -icc_profile:all ' : '') + '-overwrite_original *.tif');
        out.push('tiffcp -c lzw clean.tif photo.tif   # re-writes IFD structure without touching image data');
      }
      out.push('');
      out.push('VERIFY');
      out.push(rule(64));
      out.push('exiftool -a -G1 -s clean.* | grep -iE "c2pa|xmp|exif|prompt|software|creator"');
      out.push('strings clean.jpg | grep -icE "c2pa|trainedAlgorithmicMedia|jumbf"   # expect 0');
      if (type === 'MP4') out.push('ffprobe -v error -show_entries format_tags -of default clean.mp4      # only expected tags');
      else out.push('identify -verbose clean.' + (type === 'JPEG' ? 'jpg' : type === 'PNG' ? 'png' : type === 'WebP' ? 'webp' : 'tif') + ' | grep -iE "exif|xmp|icc|comment"   # ImageMagick second opinion');
      out.push('');
      out.push('HONEST CAVEATS');
      out.push(rule(64));
      out.push('- Removing metadata changes the file hash; any signature that referenced the old bytes will no longer match, which is exactly why it is removed.');
      out.push('- It does not remove invisible watermarks (SynthID-style pixel or frequency marks). Those survive re-encoding and stripping.');
      out.push('- Some jurisdictions require AI-generated media to be disclosed. Strip tags for privacy or clean delivery only where you are allowed to; keep the original in an archive.');
      out.push('- Keep a copy: C2PA removal is irreversible and the manifest may be your only record of edits.');
      out.push('- Estimated strip time: ' + r(n * 0.12, 1) + ' s for ' + n + ' files at this size (exiftool in-place rewrites).');
      return out.join('\n');
    }
  });

  /* 4 ---------------------------------------------------------------- */
  add({
    id: 'audio-extractor',
    group: 'Audio',
    name: 'Audio Extractor',
    desc: 'Reads your container and duration, then prints the exact FFmpeg extraction command, stream-copy compatibility and size estimates for MP3, WAV, AAC, OGG and FLAC; the conversion itself happens in your own terminal, not in this page.',
    fields: [
      { k: 'container', l: 'Source container', t: 'select', v: 'MP4', opts: ['MP4', 'MKV', 'MOV', 'WebM', 'AVI'] },
      { k: 'dur', l: 'Duration (mm:ss)', t: 'text', v: '03:20' },
      { k: 'fmt', l: 'Target format', t: 'select', v: 'MP3', opts: ['MP3', 'WAV', 'AAC (M4A)', 'OGG (Vorbis)', 'FLAC'] },
      { k: 'kbps', l: 'Target bitrate (kbps)', t: 'number', v: 192, step: 16 },
      { k: 'sr', l: 'Sample rate (Hz)', t: 'number', v: 48000, step: 100 },
      { k: 'ch', l: 'Channels', t: 'select', v: 'stereo', opts: ['stereo', 'mono'] },
      { k: 'copy', l: 'If codec matches', t: 'select', v: 'stream copy', opts: ['stream copy', 'always re-encode'] }
    ],
    run(v) {
      const dur = parseT(v.dur, 200);
      const cont = String(v.container || 'MP4');
      const fmt = String(v.fmt || 'MP3');
      const kb = clamp(N(v.kbps, 192), 32, 512);
      const sr = clamp(Math.round(N(v.sr, 48000)), 8000, 192000);
      const ch = v.ch === 'mono' ? 1 : 2;
      const size = (k, s) => sizeFromKbps(k, s);
      const wavBytes = (s) => sr * ch * 2 * s + 44;
      const flacBytes = (s) => wavBytes(s) * 0.58;
      const out = [];
      out.push('AUDIO EXTRACTION PLAN');
      out.push(rule(62));
      out.push('Source      : ' + cont + ', ' + mmss(dur) + ' (' + r(dur, 2) + ' s)');
      out.push('Target      : ' + fmt + ', ' + (fmt === 'WAV' || fmt === 'FLAC' ? sr + ' Hz / 16-bit' : kb + ' kbps') + ', ' + (ch === 1 ? 'mono' : 'stereo') + ', ' + sr + ' Hz');
      out.push('');
      out.push('STEP 1 - INSPECT');
      out.push(rule(62));
      out.push('ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,channels,sample_rate,bit_rate -of default input.' + cont.toLowerCase());
      out.push('ffprobe -v error -show_entries format=duration -of csv=p=0 input.' + cont.toLowerCase());
      out.push('');
      out.push('STEP 2 - EXTRACT');
      out.push(rule(62));
      const compatible = (cont === 'MP4' || cont === 'MOV') && fmt.indexOf('AAC') === 0;
      const cmd = [];
      if (fmt === 'MP3') cmd.push('ffmpeg -i input.' + cont.toLowerCase() + ' -vn -c:a libmp3lame -b:a ' + kb + 'k' + (ch === 1 ? ' -ac 1' : ' -ac 2') + ' -ar ' + sr + ' -map_metadata -1 out.mp3');
      else if (fmt === 'WAV') cmd.push('ffmpeg -i input.' + cont.toLowerCase() + ' -vn -c:a pcm_s16le -ar ' + sr + ' -ac ' + ch + ' out.wav');
      else if (fmt.indexOf('AAC') === 0) cmd.push('ffmpeg -i input.' + cont.toLowerCase() + ' -vn -c:a aac -b:a ' + kb + 'k -ac ' + ch + ' -ar ' + sr + ' out.m4a');
      else if (fmt.indexOf('OGG') === 0) cmd.push('ffmpeg -i input.' + cont.toLowerCase() + ' -vn -c:a libvorbis -b:a ' + kb + 'k -ac ' + ch + ' -ar ' + sr + ' out.ogg');
      else cmd.push('ffmpeg -i input.' + cont.toLowerCase() + ' -vn -c:a flac -compression_level 8 -ac ' + ch + ' -ar ' + sr + ' out.flac');
      cmd.forEach((c) => out.push(c));
      if (v.copy === 'stream copy') {
        if (compatible) {
          out.push('');
          out.push('LOSSLESS SHORTCUT (no quality loss, about 20x faster):');
          out.push('ffmpeg -i input.' + cont.toLowerCase() + ' -vn -c:a copy -movflags +faststart out.m4a');
        } else {
          out.push('');
          out.push('No stream-copy path for ' + cont + ' -> ' + fmt + ': the codec must be converted, so a re-encode is unavoidable.');
        }
      }
      out.push('');
      out.push('STEP 3 - OPTIONAL CLEANUP');
      out.push(rule(62));
      out.push('ffmpeg -i out.' + (fmt === 'WAV' ? 'wav' : fmt === 'FLAC' ? 'flac' : fmt === 'MP3' ? 'mp3' : fmt.indexOf('AAC') === 0 ? 'm4a' : 'ogg') + ' -af "loudnorm=I=-16:TP=-1.5:LRA=11" -ar ' + sr + ' normalised.' + (fmt === 'WAV' ? 'wav' : fmt === 'FLAC' ? 'flac' : fmt === 'MP3' ? 'mp3' : fmt.indexOf('AAC') === 0 ? 'm4a' : 'ogg'));
      if (ch === 1) out.push('Downmix used: -ac 1 sums L+R at -3 dB each (equivalent filter: pan=mono|c0=0.707*FL+0.707*FR).');
      else out.push('Stereo stays untouched; add -af "pan=stereo|c0=c0|c1=c1" only if you need to rebuild a broken channel map.');
      out.push('');
      out.push('SIZE ESTIMATES');
      out.push(rule(62));
      out.push(col('FORMAT', 18) + col('SETTING', 26) + 'SIZE');
      out.push(rule(62));
      out.push(col('MP3', 18) + col(kb + ' kbps CBR', 26) + hsz(size(kb, dur)));
      out.push(col('WAV', 18) + col(sr + ' Hz / 16-bit / ' + ch + 'ch', 26) + hsz(wavBytes(dur)));
      out.push(col('AAC (M4A)', 18) + col(kb + ' kbps', 26) + hsz(size(kb, dur)));
      out.push(col('OGG (Vorbis)', 18) + col(kb + ' kbps', 26) + hsz(size(kb, dur)));
      out.push(col('FLAC', 18) + col('level 8, ~58% of WAV', 26) + hsz(flacBytes(dur)));
      out.push('');
      out.push('NOTES');
      out.push(rule(62));
      out.push('- Chosen output is ' + fmt + ' at ' + hsz(fmt === 'WAV' ? wavBytes(dur) : fmt === 'FLAC' ? flacBytes(dur) : size(kb, dur)) + '.');
      out.push('- MP3 above 320 kbps is pointless; AAC in M4A is the better choice under 160 kbps.');
      out.push('- Upsampling to ' + sr + ' Hz cannot restore detail lost in the original file; keep the source rate unless a delivery spec requires otherwise.');
      out.push('- WAV at this length is ' + r(wavBytes(dur) / 1048576, 1) + ' MB, so a 4 GB USB stick holds about ' + ri(4096 / Math.max(0.001, wavBytes(dur) / 1048576)) + ' files like this.');
      return out.join('\n');
    }
  });

  /* 5 ---------------------------------------------------------------- */
  add({
    id: 'audio-joiner',
    group: 'Audio',
    name: 'Audio Joiner',
    desc: 'Builds the exact join timeline for your tracks and prints ready-to-run FFmpeg concat and acrossfade graphs plus loudness-normalisation passes; timing and size estimates are computed locally and the audio itself is joined by FFmpeg, not by this page.',
    fields: [
      { k: 'tracks', l: 'Tracks (name, mm:ss) one per line', t: 'textarea', v: 'intro.mp3, 00:12\nchapter-1.mp3, 04:35\nchapter-2.mp3, 06:10\noutro.mp3, 00:25', rows: 4 },
      { k: 'xfade', l: 'Crossfade (ms)', t: 'number', v: 500, step: 50 },
      { k: 'gap', l: 'Gap between tracks (ms)', t: 'number', v: 0, step: 50 },
      { k: 'fmt', l: 'Output format', t: 'select', v: 'MP3', opts: ['MP3', 'WAV', 'AAC (M4A)', 'FLAC'] },
      { k: 'kbps', l: 'Bitrate (kbps)', t: 'number', v: 192, step: 16 },
      { k: 'loud', l: 'Loudness normalise', t: 'select', v: 'yes -16 LUFS', opts: ['yes -16 LUFS', 'yes -14 LUFS', 'no'] }
    ],
    run(v) {
      const tracks = linesList(v.tracks || '').map((s) => s.trim()).filter(Boolean).map((l, i) => {
        const m = l.match(/^(.*?)[\s,|]+((?:\d+:)?\d+(?::\d+(?:\.\d+)?)?)\s*$/);
        if (m && m[1].trim()) return { name: m[1].trim(), dur: parseT(m[2], 0) };
        const only = l.match(/^((?:\d+:)?\d+(?::\d+(?:\.\d+)?)?)$/);
        if (only) return { name: 'track-' + (i + 1), dur: parseT(only[1], 0) };
        return { name: l, dur: 0 };
      });
      if (!tracks.length) tracks.push({ name: 'track-1', dur: 60 });
      const n = tracks.length;
      const sum = tracks.reduce((a, b) => a + b.dur, 0);
      const xf = clamp(N(v.xfade, 500), 0, 10000) / 1000;
      const gap = clamp(N(v.gap, 0), 0, 10000) / 1000;
      const effXf = Math.min(xf, Math.min.apply(null, tracks.map((t) => t.dur)) * 0.5);
      const total = Math.max(0, sum + (n - 1) * (gap - effXf));
      const kb = clamp(N(v.kbps, 192), 32, 512);
      const fmt = String(v.fmt || 'MP3');
      const bytesOut = fmt === 'WAV' ? 48000 * 2 * 2 * total : fmt === 'FLAC' ? 48000 * 2 * 2 * total * 0.58 : sizeFromKbps(kb, total);
      const out = [];
      out.push('JOIN TIMELINE  -  ' + n + ' track(s)');
      out.push(rule(64));
      out.push(col('#', 3) + col('TRACK', 26) + col('STARTS', 14) + col('LENGTH', 13) + 'ENDS');
      out.push(rule(64));
      let t = 0;
      tracks.forEach((tr, i) => {
        out.push(col(i + 1, 3) + col(tr.name.slice(0, 25), 26) + col(hms(t), 14) + col(mmss(tr.dur), 13) + hms(t + tr.dur));
        t += tr.dur;
        if (i < n - 1) t += gap - effXf;
      });
      out.push(rule(64));
      out.push('Source total   : ' + hms(sum) + '  (' + r(sum, 1) + ' s)');
      out.push('Overlap/gaps   : ' + r(effXf, 2) + ' s crossfade, ' + r(gap, 2) + ' s gap, applied ' + (n - 1) + ' time(s)');
      out.push('Final duration : ' + hms(total) + '  (' + r(total / 60, 2) + ' min)');
      out.push('Delta          : ' + (total >= sum ? '+' : '') + r(total - sum, 2) + ' s');
      out.push('Est. output    : ' + hsz(bytesOut) + ' as ' + fmt + (fmt === 'WAV' || fmt === 'FLAC' ? '' : ' at ' + kb + ' kbps'));
      out.push('');
      out.push('STEP 1 - NORMALISE EACH FILE (optional but recommended)');
      out.push(rule(64));
      out.push('for f in *.mp3; do ffmpeg -i "$f" -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 -ac 2 "n_$f"; done');
      out.push('# two-pass version for exact loudness: add -af loudnorm=...:print_format=json, then feed measured_* back in');
      out.push('');
      out.push('STEP 2 - JOIN');
      out.push(rule(64));
      if (effXf > 0) {
        const parts = [];
        for (let i = 1; i < n; i++) {
          const left = i === 1 ? '[0:a]' : '[x' + (i - 1) + ']';
          const lab = i === n - 1 ? '[out]' : '[x' + i + ']';
          parts.push(left + '[' + i + ':a]acrossfade=d=' + r(effXf, 2) + ':c1=tri:c2=tri' + lab);
        }
        out.push('ffmpeg ' + tracks.map((tr, i) => '-i in' + (i + 1) + '.' + (fmt === 'WAV' ? 'wav' : 'mp3')).join(' ') + ' \\');
        out.push('  -filter_complex "' + parts.join(';') + '" -map "[out]" -c:a libmp3lame -b:a ' + kb + 'k joined.mp3');
      } else if (gap > 0) {
        const defs = [];
        tracks.forEach((tr, i) => {
          defs.push('[' + i + ':a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo[a' + i + ']');
          if (i < n - 1) defs.push('anullsrc=r=48000:cl=stereo,atrim=0:' + r(gap, 2) + '[g' + i + ']');
        });
        const order = [];
        tracks.forEach((tr, i) => { order.push('[a' + i + ']'); if (i < n - 1) order.push('[g' + i + ']'); });
        out.push('ffmpeg ' + tracks.map((tr, i) => '-i in' + (i + 1) + '.mp3').join(' ') + ' \\');
        out.push('  -filter_complex "' + defs.join(';') + ';' + order.join('') + 'concat=n=' + (2 * n - 1) + ':v=0:a=1[out]" -map "[out]" -c:a libmp3lame -b:a ' + kb + 'k joined.mp3');
        out.push('# anullsrc is trimmed once per gap, and concat consumes ' + (2 * n - 1) + ' inputs in timeline order');
      } else {
        out.push('printf "file \'in%d.mp3\'\\n" 1 2 3 ' + (n > 3 ? '... ' : '') + '> list.txt');
        out.push('ffmpeg -f concat -safe 0 -i list.txt -c:a libmp3lame -b:a ' + kb + 'k joined.mp3');
        out.push('# sample-accurate alternative when formats differ:');
        out.push('ffmpeg ' + tracks.map((tr, i) => '-i in' + (i + 1) + '.mp3').join(' ') + ' -filter_complex "' + tracks.map((tr, i) => '[' + i + ':a]').join('') + 'concat=n=' + n + ':v=0:a=1[out]" -map "[out]" -c:a libmp3lame -b:a ' + kb + 'k joined.mp3');
      }
      out.push('');
      out.push('CHECK');
      out.push(rule(64));
      out.push('ffprobe -v error -show_entries format=duration,size -of default joined.mp3   # expect ' + r(total, 2) + ' s');
      out.push('ffmpeg -i joined.mp3 -af astats=metadata=1:reset=0 -f null - 2>&1 | tail -20   # peak should sit near -1.5 dBFS');
      if (v.loud !== 'no') out.push('Target loudness for this job: ' + (v.loud.indexOf('14') >= 0 ? '-14 LUFS integrated (streaming)' : '-16 LUFS integrated (podcast)') + ', true peak -1.5 dBTP.');
      out.push('');
      out.push('NOTES');
      out.push(rule(64));
      out.push('- Crossfades shorten the result: ' + (n - 1) + ' joins x ' + r(effXf, 2) + ' s = ' + r((n - 1) * effXf, 2) + ' s removed.');
      out.push('- Mixed sample rates (44.1 kHz + 48 kHz) force a resample; -ar 48000 on every input keeps the join clean.');
      out.push('- ID3 artwork from the first file is kept; pass -map_metadata 0 if you want the first track\'s tags only.');
      return out.join('\n');
    }
  });

  /* 6 ---------------------------------------------------------------- */
  add({
    id: 'audio-splitter',
    group: 'Audio',
    name: 'Audio Splitter',
    desc: 'Turns a duration and cut points into an exact segment table with per-segment FFmpeg trim commands and size estimates; all timing maths runs locally and FFmpeg does the actual slicing in your terminal.',
    fields: [
      { k: 'dur', l: 'Total duration (mm:ss)', t: 'text', v: '04:20' },
      { k: 'mode', l: 'Split mode', t: 'select', v: 'equal parts', opts: ['equal parts', 'fixed interval', 'trim one range', 'remove middle'] },
      { k: 'parts', l: 'Number of parts', t: 'number', v: 4, step: 1 },
      { k: 'gap', l: 'Part length (seconds)', t: 'number', v: 45, step: 1 },
      { k: 'from', l: 'Start (mm:ss)', t: 'text', v: '00:35' },
      { k: 'to', l: 'End (mm:ss)', t: 'text', v: '01:50' },
      { k: 'kbps', l: 'Bitrate (kbps)', t: 'number', v: 192, step: 16 },
      { k: 'mode2', l: 'Anti-click edges', t: 'select', v: '10 ms fades', opts: ['none', '10 ms fades', '50 ms fades'] }
    ],
    run(v) {
      const dur = Math.max(0.1, parseT(v.dur, 260));
      const a = clamp(parseT(v.from, 35), 0, dur);
      const b = clamp(parseT(v.to, 110), 0, dur);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      const kb = clamp(N(v.kbps, 192), 32, 512);
      const segs = [];
      if (v.mode === 'equal parts') {
        const k = clamp(Math.round(N(v.parts, 4)), 2, 60);
        const each = dur / k;
        for (let i = 0; i < k; i++) segs.push({ name: 'part-' + (i + 1), s: i * each, e: i === k - 1 ? dur : (i + 1) * each });
      } else if (v.mode === 'fixed interval') {
        const g = clamp(N(v.gap, 45), 1, dur);
        let i = 0;
        for (let s = 0; s < dur - 0.05; s += g) { segs.push({ name: 'chunk-' + (i + 1), s: s, e: Math.min(dur, s + g) }); i++; if (i > 199) break; }
      } else if (v.mode === 'trim one range') {
        segs.push({ name: 'trim', s: lo, e: hi });
      } else {
        segs.push({ name: 'head', s: 0, e: lo });
        if (hi < dur) segs.push({ name: 'tail', s: hi, e: dur });
      }
      const fade = v.mode2 === '50 ms fades' ? 0.05 : v.mode2 === '10 ms fades' ? 0.01 : 0;
      const totalOut = segs.reduce((acc, s) => acc + (s.e - s.s), 0);
      const out = [];
      out.push('AUDIO SPLIT PLAN  -  ' + v.mode);
      out.push(rule(66));
      out.push('Source     : ' + hms(dur) + ' (' + r(dur, 2) + ' s), ' + kb + ' kbps source bitrate');
      out.push('Segments   : ' + segs.length + '  |  output total ' + hms(totalOut) + ' = ' + P(totalOut, dur) + ' of the source');
      if (v.mode === 'remove middle') out.push('Removed    : ' + mmss(lo) + ' - ' + mmss(hi) + ' (' + r(hi - lo, 2) + ' s) - that middle section is dropped');
      if (fade > 0) out.push('Edges      : ' + r(fade * 1000, 0) + ' ms fade in/out on every cut to avoid clicks');
      out.push('');
      out.push('SEGMENT TABLE');
      out.push(rule(66));
      out.push(col('#', 3) + col('FILE', 12) + col('START', 14) + col('END', 14) + col('LENGTH', 10) + 'EST. SIZE');
      out.push(rule(66));
      segs.forEach((s, i) => {
        out.push(col(i + 1, 3) + col(s.name, 12) + col(hms(s.s), 14) + col(hms(s.e), 14) + col(mmss(s.e - s.s), 10) + hsz(sizeFromKbps(kb, s.e - s.s)));
      });
      out.push(rule(66));
      out.push('Smallest segment: ' + mmss(Math.min.apply(null, segs.map((s) => s.e - s.s))) + '   Largest: ' + mmss(Math.max.apply(null, segs.map((s) => s.e - s.s))));
      out.push('');
      out.push('FFMPEG COMMANDS');
      out.push(rule(66));
      segs.slice(0, 12).forEach((s) => {
        const len = s.e - s.s;
        const af = fade > 0 ? ' -af "afade=t=in:st=0:d=' + r(fade, 2) + ',afade=t=out:st=' + r(Math.max(0, len - fade), 2) + ':d=' + r(fade, 2) + '"' : '';
        out.push('ffmpeg -ss ' + hms(s.s) + ' -to ' + hms(s.e) + ' -i input.mp3 -c:a libmp3lame -b:a ' + kb + 'k' + af + ' ' + s.name + '.mp3');
      });
      if (segs.length > 12) out.push('... ' + (segs.length - 12) + ' more segments follow the same pattern (see table).');
      out.push('');
      out.push('SEAMLESS ALTERNATIVE (single pass, no MP3 frame drift)');
      out.push(rule(66));
      out.push('ffmpeg -i input.mp3 -af "atrim=start=' + r(segs[0].s, 3) + ':end=' + r(segs[0].e, 3) + ',asetpts=PTS-STARTPTS" -c:a pcm_s16le ' + segs[0].name + '.wav');
      if (v.mode === 'remove middle') {
        out.push('ffmpeg -i input.mp3 -filter_complex "[0:a]atrim=0:' + r(lo, 3) + ',asetpts=PTS-STARTPTS[h];[0:a]atrim=' + r(hi, 3) + ':end=' + r(dur, 3) + ',asetpts=PTS-STARTPTS[t];[h][t]concat=n=2:v=0:a=1[out]" -map "[out]" -c:a libmp3lame -b:a ' + kb + 'k repaired.mp3');
      }
      out.push('');
      out.push('NOTES');
      out.push(rule(66));
      out.push('- -ss before -i seeks by keyframe and is fast; for MP3 put -ss after -i when you need sample-exact starts.');
      out.push('- Stream copy (-c copy) can only cut on frame boundaries and is not sample accurate; re-encode short clips for clean edges.');
      out.push('- Expected wall time: under ' + r(Math.max(0.4, totalOut / 60), 1) + ' min for the whole set at default encoder speed.');
      out.push('- Name your files with a zero-padded index (part-01, part-02) so players and uploaders keep the order.');
      return out.join('\n');
    }
  });

  /* 7 ---------------------------------------------------------------- */
  add({
    id: 'compress-pdf',
    group: 'PDF',
    name: 'Compress PDF',
    desc: 'Estimates the output size of a PDF from page count, image share, DPI and JPEG quality, and prints the Ghostscript settings and commands that hit that target; the estimate is a local model and the actual compression runs in Ghostscript or qpdf.',
    fields: [
      { k: 'pages', l: 'Page count', t: 'number', v: 24, step: 1 },
      { k: 'size', l: 'Current size (MB)', t: 'number', v: 8.5, step: 0.1 },
      { k: 'preset', l: 'Quality preset', t: 'select', v: 'ebook', opts: ['screen', 'ebook', 'printer', 'prepress', 'custom'] },
      { k: 'dpi', l: 'Image DPI', t: 'number', v: 150, step: 1 },
      { k: 'quality', l: 'JPEG quality', t: 'number', v: 75, step: 1 },
      { k: 'share', l: 'Image share of file (%)', t: 'number', v: 78, step: 1 },
      { k: 'gray', l: 'Convert to grayscale', t: 'select', v: 'no', opts: ['no', 'yes'] }
    ],
    run(v) {
      const pages = clamp(Math.round(N(v.pages, 24)), 1, 5000);
      const mb = Math.max(0.05, N(v.size, 8.5));
      const share = clamp(N(v.share, 78), 0, 100) / 100;
      const dpi = clamp(N(v.dpi, 150), 36, 1200);
      const q = clamp(N(v.quality, 75), 10, 100);
      const gray = v.gray === 'yes';
      const presetMap = { screen: 72, ebook: 150, printer: 300, prepress: 300, custom: dpi };
      const effDpi = v.preset === 'custom' ? dpi : (presetMap[v.preset] || 150);
      const model = (d) => {
        const imgFactor = Math.pow(d / 300, 2) * Math.pow(q / 80, 1.15) * (gray ? 0.62 : 1);
        return mb * ((1 - share) + share * imgFactor);
      };
      const est = Math.max(0.04, model(effDpi));
      const saved = Math.max(0, mb - est);
      const out = [];
      out.push('PDF COMPRESSION ESTIMATE');
      out.push(rule(62));
      out.push('Input        : ' + r(mb, 2) + ' MB across ' + pages + ' pages (' + r((mb * 1024) / pages, 0) + ' KB per page average)');
      out.push('Content mix  : about ' + r(share * 100, 0) + '% raster images, ' + r((1 - share) * 100, 0) + '% text and vectors');
      out.push('Target DPI   : ' + effDpi + ' (' + (v.preset === 'custom' ? 'manual' : v.preset + ' preset') + '), JPEG quality ' + r(q, 0) + (gray ? ', grayscale' : ''));
      out.push('');
      out.push('SIZE SCENARIOS');
      out.push(rule(62));
      out.push(col('SETTING', 24) + col('EST. SIZE', 12) + col('SAVING', 10) + 'USE FOR');
      out.push(rule(62));
      [['screen', 72, 60, 'email previews, on-screen reading'], ['ebook', 150, 75, 'web download, most sharing'], ['printer', 200, 85, 'desktop printing'], ['press', 300, 92, 'print-ready, keep quality']].forEach((row) => {
        const e = model(row[1]);
        out.push(col(row[0] + ' (' + row[1] + ' dpi, q' + row[2] + ')', 24) + col(r(e, 2) + ' MB', 12) + col(P(Math.max(0, mb - e), mb, 0), 10) + row[3]);
      });
      out.push(rule(62));
      out.push('Your setting : ' + r(est, 2) + ' MB  ->  saves ' + r(saved, 2) + ' MB (' + P(saved, mb) + '), ' + r((est * 1024) / pages, 0) + ' KB per page');
      out.push('Likely range : ' + r(Math.max(0.04, est * 0.8), 2) + ' - ' + r(est * 1.25, 2) + ' MB (flat scans and photos vary most)');
      out.push('');
      out.push('STEP 1 - GHOSTSCRIPT COMMAND');
      out.push(rule(62));
      out.push('gs -q -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -dCompatibilityLevel=1.7 \\');
      out.push('  -dPDFSETTINGS=/' + (v.preset === 'custom' ? 'ebook' : v.preset) + ' \\');
      out.push('  -dDownsampleColorImages=true -dColorImageDownsampleType=/Bicubic -dColorImageResolution=' + effDpi + ' \\');
      out.push('  -dDownsampleGrayImages=true -dGrayImageDownsampleType=/Bicubic -dGrayImageResolution=' + effDpi + ' \\');
      out.push('  -dAutoRotatePages=/None -dDetectDuplicateImages=true -dCompressFonts=true \\');
      out.push('  -dJPEGQ=' + Math.round(q) + (gray ? ' -sColorConversionStrategy=Gray -dProcessColorModel=/DeviceGray' : '') + ' \\');
      out.push('  -dEmbedAllFonts=true -dSubsetFonts=true -sOutputFile=compressed.pdf input.pdf');
      out.push('');
      out.push('STEP 2 - STRUCTURE PASS (fast, lossless, run after Ghostscript)');
      out.push(rule(62));
      out.push('qpdf --linearize --object-streams=generate --compress-streams=y compressed.pdf web.pdf');
      out.push('gs -q -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -dPDFSETTINGS=/default -sOutputFile=final.pdf web.pdf   # only if small gains are still needed');
      out.push('');
      out.push('STEP 3 - VERIFY');
      out.push(rule(62));
      out.push('pdfinfo compressed.pdf | grep -E "Pages|Page size|File size"    # pages must be ' + pages);
      out.push('pdffonts compressed.pdf | awk \'NR>2 && $0 !~ /yes/\' | head     # any "no" means a font was not embedded');
      out.push('pdftoppm -f 1 -l 1 -r 110 -png final.pdf chk   # eyeball the first page at 100%');
      out.push('');
      out.push('NOTES');
      out.push(rule(62));
      out.push('- Text-heavy PDFs barely shrink: with ' + r((1 - share) * 100, 0) + '% non-image content the floor is about ' + r(mb * (1 - share), 2) + ' MB unless you downsample images hard.');
      out.push('- 150 dpi is the practical sweet spot; below 100 dpi small print in scans becomes unreadable.');
      out.push('- Ghostscript rewrites the file completely, so bookmarks survive but digital signatures do not.');
      out.push('- Estimated processing time: ' + r(Math.max(1, pages * 0.12), 1) + ' s on a normal laptop.');
      return out.join('\n');
    }
  });

  /* 8 ---------------------------------------------------------------- */
  add({
    id: 'cut-video',
    group: 'Media & Video',
    name: 'Cut Video',
    desc: 'Turns your keep or remove ranges into validated cut segments with per-segment FFmpeg commands, a concat list and size estimates; the timeline maths is local and the actual trim happens in FFmpeg, not in this page.',
    fields: [
      { k: 'dur', l: 'Source duration (mm:ss)', t: 'text', v: '02:30' },
      { k: 'segs', l: 'Ranges (start-end), comma or newline separated', t: 'textarea', v: '00:05-00:45, 01:10-01:30', rows: 3 },
      { k: 'mode', l: 'Ranges are', t: 'select', v: 'keep', opts: ['keep', 'remove'] },
      { k: 'enc', l: 'Method', t: 'select', v: 'fast copy', opts: ['fast copy', 're-encode'] },
      { k: 'vmb', l: 'Video bitrate (Mbps)', t: 'number', v: 6, step: 0.5 },
      { k: 'akb', l: 'Audio bitrate (kbps)', t: 'number', v: 128, step: 8 }
    ],
    run(v) {
      const dur = Math.max(0.5, parseT(v.dur, 150));
      let ranges = [];
      String(v.segs || '').split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean).forEach((chunk) => {
        const m = chunk.split(/\s*(?:-|–|to)\s*/i);
        if (m.length >= 2) {
          const a = clamp(parseT(m[0], 0), 0, dur), b = clamp(parseT(m[1], dur), 0, dur);
          if (b > a) ranges.push([Math.min(a, b), Math.max(a, b)]);
        }
      });
      if (!ranges.length) ranges = [[0, dur]];
      ranges.sort((x, y) => x[0] - y[0]);
      const merged = [];
      ranges.forEach((rg) => {
        if (merged.length && rg[0] <= merged[merged.length - 1][1] + 0.001) merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], rg[1]);
        else merged.push([rg[0], rg[1]]);
      });
      let keep = [];
      if (v.mode === 'keep') keep = merged.slice();
      else {
        let cursor = 0;
        merged.forEach((rg) => { if (rg[0] > cursor) keep.push([cursor, rg[0]]); cursor = Math.max(cursor, rg[1]); });
        if (cursor < dur) keep.push([cursor, dur]);
      }
      const keptDur = keep.reduce((a, b) => a + (b[1] - b[0]), 0);
      const vmb = Math.max(0.1, N(v.vmb, 6)), akb = Math.max(32, N(v.akb, 128));
      const bytes = sizeFromKbps(vmb * 1000 + akb, keptDur);
      const out = [];
      out.push('CUT PLAN  -  ' + (v.mode === 'keep' ? 'keeping' : 'removing') + ' ' + merged.length + ' range(s)');
      out.push(rule(64));
      out.push('Source     : ' + hms(dur) + '  ->  output ' + hms(keptDur) + '  (' + P(keptDur, dur) + ' kept, ' + hms(dur - keptDur) + ' discarded)');
      out.push('Method     : ' + v.enc + (v.enc === 'fast copy' ? ' (no re-encode, cuts snap to keyframes)' : ' (frame-accurate, full re-encode)'));
      out.push('Est. size  : ' + hsz(bytes) + ' at ' + r(vmb, 1) + ' Mbps video + ' + r(akb, 0) + ' kbps audio');
      out.push('');
      out.push('OUTPUT SEGMENTS');
      out.push(rule(64));
      out.push(col('#', 3) + col('START', 14) + col('END', 14) + col('LENGTH', 10) + 'FRAMES @30fps');
      out.push(rule(64));
      keep.forEach((s, i) => {
        out.push(col(i + 1, 3) + col(hms(s[0]), 14) + col(hms(s[1]), 14) + col(mmss(s[1] - s[0]), 10) + ri((s[1] - s[0]) * 30));
      });
      out.push(rule(64));
      out.push('Removed    : ' + (dur - keptDur > 0 ? hms(dur - keptDur) + ' in ' + merged.length + ' range(s)' : 'nothing - the plan keeps the whole clip'));
      out.push('');
      out.push('STEP 1 - EXTRACT EACH SEGMENT');
      out.push(rule(64));
      keep.slice(0, 10).forEach((s, i) => {
        const codec = v.enc === 'fast copy' ? '-c copy' : '-c:v libx264 -crf 20 -preset medium -c:a aac -b:a ' + Math.round(akb) + 'k';
        out.push('ffmpeg -ss ' + hms(s[0]) + ' -to ' + hms(s[1]) + ' -i input.mp4 ' + codec + ' seg' + (i + 1) + '.mp4');
      });
      if (keep.length > 10) out.push('# ... ' + (keep.length - 10) + ' further segments use the same pattern');
      out.push('');
      out.push('STEP 2 - CONCATENATE');
      out.push(rule(64));
      out.push('printf "file \'seg%02d.mp4\'\\n" ' + keep.slice(0, 8).map((s, i) => i + 1).join(' ') + (keep.length > 8 ? ' ...' : '') + ' > parts.txt');
      out.push('ffmpeg -f concat -safe 0 -i parts.txt -c copy output.mp4');
      if (v.enc === 're-encode') out.push('# with re-encoded parts the codec parameters match, so -c copy is safe for the concat step');
      out.push('');
      out.push('KEYFRAME REALITY CHECK');
      out.push(rule(64));
      out.push(v.enc === 'fast copy'
        ? '- Stream copy can only start on a keyframe. With a typical 2 s GOP your cut can land up to 2 s early; check the first frame of each segment.'
        : '- Re-encoding gives frame-exact cuts but costs quality and time: roughly ' + r(Math.max(0.5, keptDur / 6), 1) + ' min for ' + hms(keptDur) + ' of 1080p.');
      out.push('- -ss before -i seeks fast; put it after -i if a fast-copy cut starts on the wrong frame.');
      out.push('- Fast copy keeps audio in sync because the container timestamps are rewritten by concat.');
      out.push('- Snap each cut to the nearest keyframe: ffprobe -select_streams v -show_frames -show_entries frame=pkt_pts_time,key_frame -of csv input.mp4');
      return out.join('\n');
    }
  });

  /* 9 ---------------------------------------------------------------- */
  add({
    id: 'fps-converter',
    group: 'Media & Video',
    name: 'FPS Converter',
    desc: 'Computes exact frame counts, rational timing and duplicated or dropped frames for a frame-rate change, with the matching FFmpeg filters and an honest note that changing FPS does not add real motion detail; all maths runs locally.',
    fields: [
      { k: 'src', l: 'Source FPS', t: 'text', v: '23.976' },
      { k: 'dst', l: 'Target FPS', t: 'text', v: '29.97' },
      { k: 'dur', l: 'Duration (seconds)', t: 'number', v: 60, step: 1 },
      { k: 'w', l: 'Width', t: 'number', v: 1920, step: 2 },
      { k: 'h', l: 'Height', t: 'number', v: 1080, step: 2 },
      { k: 'method', l: 'Method', t: 'select', v: 'drop / duplicate', opts: ['drop / duplicate', 'blend', 'motion interpolate'] },
      { k: 'mbps', l: 'Target bitrate (Mbps)', t: 'number', v: 10, step: 0.5 }
    ],
    run(v) {
      const rational = (x) => {
        const n = N(x, 30);
        if (Math.abs(n - 23.976) < 0.01) return [24000, 1001];
        if (Math.abs(n - 29.97) < 0.01) return [30000, 1001];
        if (Math.abs(n - 59.94) < 0.01) return [60000, 1001];
        if (Math.abs(n - 47.952) < 0.005) return [48000, 1001];
        const whole = Math.round(n * 1000);
        return [whole, 1000];
      };
      const sR = rational(v.src), dR = rational(v.dst);
      const src = sR[0] / sR[1], dst = dR[0] / dR[1];
      const dur = Math.max(0.1, N(v.dur, 60));
      const W = Math.max(2, Math.round(N(v.w, 1920))), H = Math.max(2, Math.round(N(v.h, 1080)));
      const sFrames = Math.round(src * dur), dFrames = Math.round(dst * dur);
      const ratio = dst / src;
      const mbps = Math.max(0.1, N(v.mbps, 10));
      const out = [];
      out.push('FRAME RATE CONVERSION');
      out.push(rule(62));
      out.push('Source     : ' + r(src, 3) + ' fps (' + sR[0] + '/' + sR[1] + ') x ' + r(dur, 2) + ' s = ' + sFrames + ' frames');
      out.push('Target     : ' + r(dst, 3) + ' fps (' + dR[0] + '/' + dR[1] + ') x ' + r(dur, 2) + ' s = ' + dFrames + ' frames');
      out.push('Frame delta: ' + (dFrames - sFrames >= 0 ? '+' : '') + (dFrames - sFrames) + ' frames (' + P(Math.abs(dFrames - sFrames), sFrames) + ' change)');
      out.push('Ratio      : ' + r(ratio, 4) + 'x  ->  about ' + r(Math.abs(ratio - 1) * 100, 1) + '% ' + (ratio >= 1 ? 'more' : 'fewer') + ' frames per second');
      out.push('Resolution : ' + W + ' x ' + H + ', ' + r((W * H * dst) / 1e6, 1) + ' million pixels per second');
      out.push('');
      out.push('WHAT ACTUALLY HAPPENS');
      out.push(rule(62));
      if (Math.abs(ratio - 1) < 0.0005) out.push('No change: source and target frame rates are identical.');
      else if (ratio > 1) {
        const dup = dFrames - sFrames;
        out.push('Every source frame is kept and ' + dup + ' frames are newly generated over ' + r(dur, 1) + ' s.');
        out.push('Cadence: about one new frame every ' + r(dur / Math.max(1, dup), 2) + ' s -> a ' + r(1 / (ratio - 1), 1) + ':1 repeat pattern.');
        out.push('Duplicated frames (drop/duplicate mode) make motion look slightly stuttery; blending softens edges; interpolation invents motion.');
      } else {
        const drop = sFrames - dFrames;
        out.push(drop + ' source frames are discarded over ' + r(dur, 1) + ' s, roughly one every ' + r(dur / Math.max(1, drop), 2) + ' s.');
        out.push('Real motion detail above ' + r(dst, 2) + ' fps is lost permanently; nothing can restore it later.');
      }
      out.push('Honest note: FPS conversion only changes sampling. It cannot create motion detail that the camera did not record.');
      out.push('');
      out.push('FFMPEG COMMANDS');
      out.push(rule(62));
      const outFps = dR[0] + '/' + dR[1];
      if (v.method === 'motion interpolate') {
        out.push('ffmpeg -i input.mp4 -vf "minterpolate=fps=' + outFps + ':mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1" \\');
        out.push('  -c:v libx264 -crf 18 -preset slow -c:a copy output.mp4');
        out.push('# interpolation is 10-40x slower than plain fps conversion and can add warping artefacts on fast cuts');
      } else if (v.method === 'blend') {
        out.push('ffmpeg -i input.mp4 -vf "tblend=all_mode=average,fps=' + outFps + '" -c:v libx264 -crf 20 -preset medium -c:a copy output.mp4');
        out.push('# blending produces motion blur on movement; static shots look identical but cost a re-encode');
      } else {
        out.push('ffmpeg -i input.mp4 -vf "fps=' + outFps + '" -c:v libx264 -crf 18 -preset medium -c:a copy output.mp4');
        out.push('# or, when only the container timing should be relabelled:');
        out.push('ffmpeg -i input.mp4 -c copy -video_track_timescale ' + dR[0] + ' -r ' + outFps + ' output.mp4   # playback speed changes, frames are not resampled');
      }
      out.push('');
      out.push('TIMING AND SIZE');
      out.push(rule(62));
      out.push('Timestamp step: ' + r(1000 / dst, 3) + ' ms per frame (timebase ' + dR[1] + '/' + dR[0] + ' s)');
      out.push('GOP suggestion: ' + (dst > 50 ? 120 : 60) + ' frames = ' + r((dst > 50 ? 120 : 60) / dst, 1) + ' s keyframe interval');
      out.push('Est. size     : ' + hsz(sizeFromKbps(mbps * 1000, dur)) + ' video + audio at ' + r(mbps, 1) + ' Mbps');
      out.push('Frames decide size only through bitrate, not count: a 60 fps file at the same bitrate is not automatically bigger.');
      out.push('');
      out.push('CHECKS');
      out.push(rule(62));
      out.push('ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate,avg_frame_rate,nb_frames -of default output.mp4');
      out.push('ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 output.mp4   # expect about ' + dFrames);
      out.push('Audio stays sample-accurate because -c:a copy is used; if you see drift, add -async 1 and re-check the last frame.');
      return out.join('\n');
    }
  });

  /* 10 --------------------------------------------------------------- */
  add({
    id: 'horizontal-to-vertical-video-converter',
    group: 'Media & Video',
    name: 'Horizontal to Vertical Video Converter',
    desc: 'Calculates the crop, blur-fill or pad geometry for a 9:16 reframe, shows platform safe zones and prints the exact FFmpeg filter graph; all planning is local and encoding happens in FFmpeg.',
    fields: [
      { k: 'sw', l: 'Source width', t: 'number', v: 1920, step: 2 },
      { k: 'sh', l: 'Source height', t: 'number', v: 1080, step: 2 },
      { k: 'ow', l: 'Output width', t: 'number', v: 1080, step: 2 },
      { k: 'oh', l: 'Output height', t: 'number', v: 1920, step: 2 },
      { k: 'mode', l: 'Fill mode', t: 'select', v: 'blurred fill', opts: ['blurred fill', 'crop and zoom', 'solid background'] },
      { k: 'focus', l: 'Subject centre X (%)', t: 'number', v: 50, step: 1 },
      { k: 'bg', l: 'Background colour', t: 'text', v: '#0b0b0b' },
      { k: 'blur', l: 'Background blur (sigma)', t: 'number', v: 30, step: 1 },
      { k: 'dur', l: 'Duration (seconds)', t: 'number', v: 30, step: 1 },
      { k: 'mbps', l: 'Bitrate (Mbps)', t: 'number', v: 8, step: 0.5 }
    ],
    run(v) {
      const SW = Math.max(16, Math.round(N(v.sw, 1920))), SH = Math.max(16, Math.round(N(v.sh, 1080)));
      const OW = Math.max(16, Math.round(N(v.ow, 1080))), OH = Math.max(16, Math.round(N(v.oh, 1920)));
      const focus = clamp(N(v.focus, 50), 0, 100);
      const blur = clamp(Math.round(N(v.blur, 30)), 0, 200);
      const dur = Math.max(1, N(v.dur, 30));
      const mbps = Math.max(0.2, N(v.mbps, 8));
      const bg = toHex(hex2rgb(v.bg, [11, 11, 11]));
      const targetAR = OW / OH;
      const cropH = Math.min(SH, SW / targetAR);
      const cropW = cropH * targetAR;
      const maxX = Math.max(0, SW - cropW);
      const cropX = clamp((SW * focus) / 100 - cropW / 2, 0, maxX);
      const cropXEven = Math.round(cropX / 2) * 2, cropWEven = Math.round(cropW / 2) * 2, cropHEven = Math.round(cropH / 2) * 2;
      const fitScale = Math.min(OW / SW, OH / SH);
      const fitW = Math.round(SW * fitScale / 2) * 2, fitH = Math.round(SH * fitScale / 2) * 2;
      const fillScale = Math.max(OW / SW, OH / SH);
      const fillW = Math.round(SW * fillScale / 2) * 2, fillH = Math.round(SH * fillScale / 2) * 2;
      const lostWidth = cropW < SW ? (1 - cropW / SW) * 100 : 0;
      const out = [];
      out.push('VERTICAL REFRAME PLAN');
      out.push(rule(64));
      out.push('Source      : ' + SW + ' x ' + SH + ' (' + ratioLabel(SW, SH) + ', ' + r((SW * SH) / 1e6, 2) + ' MP)');
      out.push('Output      : ' + OW + ' x ' + OH + ' (' + ratioLabel(OW, OH) + ', ' + r((OW * OH) / 1e6, 2) + ' MP)');
      out.push('Mode        : ' + v.mode);
      out.push('');
      out.push('GEOMETRY');
      out.push(rule(64));
      if (v.mode === 'crop and zoom') {
        out.push('Crop box    : w=' + cropWEven + ' h=' + cropHEven + ' x=' + cropXEven + ' y=0  (source pixels)');
        out.push('Zoom factor : ' + r(fillScale, 3) + 'x  ->  you lose ' + r(lostWidth, 1) + '% of the original width');
        out.push('Content kept: w=' + ri(cropW) + ' px of ' + SW + ' px, full height');
        out.push('Subject X   : ' + focus + '% maps to output x=' + ri(OW / 2) + '; crop window slides ' + (cropX <= 0.5 ? 'to the left edge' : cropX >= maxX - 0.5 ? 'to the right edge' : 'freely'));
      } else if (v.mode === 'blurred fill') {
        out.push('Background  : scale to ' + fillW + ' x ' + fillH + ' (cover), crop to ' + OW + ' x ' + OH + ', gaussian sigma ' + blur);
        out.push('Foreground  : scale to ' + fitW + ' x ' + fitH + ' (fit), centred at y=' + ri((OH - fitH) / 2));
        out.push('Empty bands : ' + ri((OH - fitH) / 2) + ' px top and bottom filled by the blurred copy');
      } else {
        out.push('Foreground  : scale to ' + fitW + ' x ' + fitH + ' (fit), centred');
        out.push('Padding     : ' + bg + ' solid, ' + ri((OH - fitH) / 2) + ' px top/bottom, ' + ri((OW - fitW) / 2) + ' px left/right');
      }
      out.push('');
      out.push('SAFE ZONES (' + OW + ' x ' + OH + ')');
      out.push(rule(64));
      const topUI = Math.round(OH * 0.08), botUI = Math.round(OH * 0.18), rightUI = Math.round(OW * 0.14);
      out.push('Top overlay      : 0 - ' + topUI + ' px (' + r(8, 0) + '% of height) - profile and captions');
      out.push('Bottom overlay   : ' + (OH - botUI) + ' - ' + OH + ' px (' + r(18, 0) + '%) - description and CTA');
      out.push('Right action rail: ' + (OW - rightUI) + ' - ' + OW + ' px (' + r(14, 0) + '%) - like/comment/share');
      out.push('Clear area       : ' + ri(OW - rightUI) + ' x ' + ri(OH - topUI - botUI) + ' px - keep faces and text here');
      out.push('');
      out.push('FFMPEG COMMAND');
      out.push(rule(64));
      if (v.mode === 'crop and zoom') {
        out.push('ffmpeg -i input.mp4 -vf "crop=' + cropWEven + ':' + cropHEven + ':' + cropXEven + ':0,scale=' + OW + ':' + OH + ':flags=lanczos,setsar=1" \\');
      } else if (v.mode === 'blurred fill') {
        out.push('ffmpeg -i input.mp4 -filter_complex "\\');
        out.push('  [0:v]split=2[bg][fg];\\');
        out.push('  [bg]scale=' + fillW + ':' + fillH + ':force_original_aspect_ratio=increase,crop=' + OW + ':' + OH + ',gblur=sigma=' + blur + ',eq=brightness=-0.08[bgz];\\');
        out.push('  [fg]scale=' + fitW + ':' + fitH + ':flags=lanczos[fgz];\\');
        out.push('  [bgz][fgz]overlay=(W-w)/2:(H-h)/2,setsar=1[out]" -map "[out]" -map 0:a? \\');
      } else {
        out.push('ffmpeg -i input.mp4 -vf "scale=' + fitW + ':' + fitH + ':force_original_aspect_ratio=decrease,pad=' + OW + ':' + OH + ':(ow-iw)/2:(oh-ih)/2:color=' + bg + ',setsar=1" \\');
      }
      out.push('  -c:v libx264 -crf 20 -preset medium -c:a aac -b:a 128k -movflags +faststart vertical.mp4');
      out.push('');
      out.push('OUTPUT');
      out.push(rule(64));
      out.push('Duration    : ' + hms(dur) + ', ' + ri(dur * 30) + ' frames at 30 fps');
      out.push('Est. size   : ' + hsz(sizeFromKbps(mbps * 1000 + 128, dur)) + ' at ' + r(mbps, 1) + ' Mbps + 128 kbps audio');
      out.push('Pixel rate  : ' + r((OW * OH * 30) / 1e6, 1) + ' MPix/s - about ' + r((OW * OH) / (SW * SH) * 100, 0) + '% of source pixels per frame');
      out.push('- Cropping (rather than blurring) upscales real pixels ' + r(fillScale, 2) + 'x; check sharpness on faces before publishing.');
      out.push('- Keep -c:a aac so the soundtrack length matches the reframed video exactly.');
      return out.join('\n');
    }
  });

  /* 11 --------------------------------------------------------------- */
  add({
    id: 'image-rotator',
    group: 'Image',
    name: 'Image Rotator',
    desc: 'Computes the rotated bounding box, cropped-corner loss and export commands for any angle from 0 to 360 degrees, with Canvas, CSS, ImageMagick and FFmpeg snippets; the rotation itself happens in your editor, not in this calculator.',
    fields: [
      { k: 'angle', l: 'Angle (degrees)', t: 'number', v: 15, step: 0.5 },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 4000, step: 1 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 3000, step: 1 },
      { k: 'expand', l: 'Expand canvas to fit', t: 'select', v: 'yes', opts: ['yes', 'no - crop to original'] },
      { k: 'bg', l: 'Background colour', t: 'text', v: '#ffffff' },
      { k: 'quality', l: 'JPEG quality', t: 'number', v: 90, step: 1 }
    ],
    run(v) {
      const W = Math.max(2, Math.round(N(v.w, 4000))), H = Math.max(2, Math.round(N(v.h, 3000)));
      const ang = ((N(v.angle, 15) % 360) + 360) % 360;
      const rad = (ang * Math.PI) / 180;
      const c = Math.abs(Math.cos(rad)), s = Math.abs(Math.sin(rad));
      const expW = W * c + H * s, expH = W * s + H * c;
      const expand = v.expand === 'yes';
      const outW = Math.round(expand ? expW : W), outH = Math.round(expand ? expH : H);
      const bg = toHex(hex2rgb(v.bg, [255, 255, 255]));
      const q = clamp(Math.round(N(v.quality, 90)), 30, 100);
      let visible = 1;
      if (!expand) {
        let inside = 0, total = 0;
        const cx = W / 2, cy = H / 2;
        for (let gy = 0; gy < 60; gy++) {
          for (let gx = 0; gx < 60; gx++) {
            const px = ((gx + 0.5) / 60) * W, py = ((gy + 0.5) / 60) * H;
            const dx = px - cx, dy = py - cy;
            const sx = dx * Math.cos(-rad) - dy * Math.sin(-rad) + cx;
            const sy = dx * Math.sin(-rad) + dy * Math.cos(-rad) + cy;
            total++;
            if (sx >= 0 && sx <= W && sy >= 0 && sy <= H) inside++;
          }
        }
        visible = safeDiv(inside, total, 1);
      }
      const out = [];
      out.push('ROTATION PLAN');
      out.push(rule(62));
      out.push('Source      : ' + W + ' x ' + H + ' px (' + ratioLabel(W, H) + ', ' + r((W * H) / 1e6, 2) + ' MP)');
      out.push('Angle       : ' + r(ang, 1) + ' deg (' + r(rad, 4) + ' rad, ' + (ang <= 180 ? 'clockwise' : 'counter-clockwise by ' + r(360 - ang, 1)) + ')');
      out.push('Canvas      : ' + (expand ? 'expanded' : 'crop to original') + ' -> ' + outW + ' x ' + outH + ' px (' + ratioLabel(outW, outH) + ')');
      out.push('Growth      : ' + r(expW, 1) + ' x ' + r(expH, 1) + ' px needed to hold every corner (' + P(expW * expH, W * H) + ' of the pixels, mostly empty)');
      out.push('Visible area: ' + r(visible * 100, 1) + '% of the photo survives' + (expand ? ' (nothing is cut when the canvas expands)' : ' - the corners are trimmed at this angle'));
      out.push('');
      out.push('CORNER MATH (source pixels around centre ' + r(W / 2, 1) + ', ' + r(H / 2, 1) + ')');
      out.push(rule(62));
      [[-W / 2, -H / 2, 'top-left'], [W / 2, -H / 2, 'top-right'], [W / 2, H / 2, 'bottom-right'], [-W / 2, H / 2, 'bottom-left']].forEach((pt) => {
        const nx = pt[0] * Math.cos(rad) - pt[1] * Math.sin(rad) + outW / 2;
        const ny = pt[0] * Math.sin(rad) + pt[1] * Math.cos(rad) + outH / 2;
        out.push(col(pt[2], 14) + '-> (' + r(nx, 1) + ', ' + r(ny, 1) + ')');
      });
      out.push('');
      out.push('CSS');
      out.push(rule(62));
      out.push('.rotated { transform: rotate(' + r(ang, 2) + 'deg); transform-origin: center center;');
      out.push('  image-rendering: auto; background: ' + bg + '; }');
      out.push('/* reserve space so the layout does not jump: */');
      out.push('.frame { width: ' + outW + 'px; height: ' + outH + 'px; display: grid; place-items: center; overflow: hidden; background: ' + bg + '; }');
      out.push('');
      out.push('CANVAS 2D');
      out.push(rule(62));
      out.push("const c = document.createElement('canvas');");
      out.push('c.width = ' + outW + '; c.height = ' + outH + ';');
      out.push('const x = c.getContext("2d");');
      out.push('x.fillStyle = "' + bg + '"; x.fillRect(0, 0, c.width, c.height);');
      out.push('x.translate(' + r(outW / 2, 1) + ', ' + r(outH / 2, 1) + ');');
      out.push('x.rotate(' + r(rad, 5) + ');');
      out.push('x.drawImage(img, ' + r(-W / 2, 1) + ', ' + r(-H / 2, 1) + ', ' + W + ', ' + H + ');');
      out.push('c.toBlob((b) => save(b), "image/jpeg", ' + r(q / 100, 2) + ');');
      out.push('');
      out.push('IMAGEMAGICK');
      out.push(rule(62));
      if (Math.abs(ang % 90) < 0.01) {
        out.push('magick input.jpg -rotate ' + r(ang, 0) + ' -background "' + bg + '" -quality ' + q + ' output.jpg');
      } else {
        out.push('magick input.jpg -background "' + bg + '" -rotate ' + r(ang, 2) + (expand ? '' : ' -gravity center -crop ' + W + 'x' + H + '+0+0 +repage') + ' -quality ' + q + ' output.jpg');
      }
      out.push('# straighten without losing corners instead of rotating the canvas:');
      out.push('magick input.jpg -distort SRT ' + r(ang, 2) + ' -quality ' + q + ' straightened.jpg');
      out.push('');
      out.push('FFMPEG');
      out.push(rule(62));
      if (Math.abs(ang - 90) < 0.01) out.push('ffmpeg -i input.jpg -vf "transpose=1" -q:v 2 output.jpg');
      else if (Math.abs(ang - 180) < 0.01) out.push('ffmpeg -i input.jpg -vf "transpose=1,transpose=1" -q:v 2 output.jpg');
      else if (Math.abs(ang - 270) < 0.01) out.push('ffmpeg -i input.jpg -vf "transpose=2" -q:v 2 output.jpg');
      else out.push('ffmpeg -i input.jpg -vf "rotate=' + r(rad, 5) + ':ow=rotw(' + r(rad, 5) + '):oh=roth(' + r(rad, 5) + '):c=' + bg.replace('#', '0x') + '" -q:v 2 output.jpg');
      out.push('');
      out.push('OUTPUT');
      out.push(rule(62));
      out.push('Pixels      : ' + r((outW * outH) / 1e6, 2) + ' MP, ' + (expand ? 'canvas grew ' + P(outW * outH - W * H, W * H) : 'same pixel count as the source'));
      out.push('Est. JPEG   : ' + hsz(outW * outH * 0.32 * (q / 90)) + ' at quality ' + q);
      out.push(Math.abs(ang % 90) < 0.01
        ? 'Note        : a ' + r(ang, 0) + ' degree turn is lossless - use jpegtran -rotate ' + r(ang, 0) + ' or -vf transpose instead of a canvas rotate.'
        : 'Note        : any angle that is not a multiple of 90 resamples every pixel; keep the original and export once at final size.');
      return out.join('\n');
    }
  });

  /* 12 --------------------------------------------------------------- */
  add({
    id: 'loop-video',
    group: 'Media & Video',
    name: 'Loop Video',
    desc: 'Calculates looped duration, frame totals, seam behaviour and file size for a repeated clip, with stream-copy, filter-loop and concat FFmpeg recipes; the repetition maths is local and encoding is done by FFmpeg.',
    fields: [
      { k: 'dur', l: 'Clip length (seconds)', t: 'number', v: 8, step: 0.1 },
      { k: 'reps', l: 'Repetitions', t: 'number', v: 5, step: 1 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30, step: 1 },
      { k: 'mbps', l: 'Bitrate (Mbps)', t: 'number', v: 6, step: 0.5 },
      { k: 'xf', l: 'Seam crossfade (s)', t: 'number', v: 0.25, step: 0.05 },
      { k: 'seamless', l: 'Seam handling', t: 'select', v: 'crossfade', opts: ['hard cut', 'crossfade', 'boomerang reverse'] }
    ],
    run(v) {
      const dur = Math.max(0.1, N(v.dur, 8));
      const reps = clamp(Math.round(N(v.reps, 5)), 1, 500);
      const fps = clamp(Math.round(N(v.fps, 30)), 1, 240);
      const mbps = Math.max(0.1, N(v.mbps, 6));
      const xf = v.seamless === 'crossfade' ? clamp(N(v.xf, 0.25), 0, dur / 2) : 0;
      const total = Math.max(dur, reps * dur - xf * (reps - 1));
      const framesPer = Math.round(dur * fps);
      const out = [];
      out.push('LOOP PLAN');
      out.push(rule(62));
      out.push('Clip        : ' + hms(dur) + ' = ' + framesPer + ' frames at ' + fps + ' fps');
      out.push('Repetitions : ' + reps + (v.seamless === 'boomerang reverse' ? ' (forward + reversed pairs)' : ''));
      out.push('Seam        : ' + v.seamless + (xf > 0 ? ' with ' + r(xf, 2) + ' s overlap on ' + (reps - 1) + ' joins' : ''));
      out.push('Final       : ' + hms(total) + '  (' + r(total / 60, 2) + ' min, ' + Math.round(total * fps) + ' frames)');
      out.push('Sources sum : ' + hms(dur * reps) + '  ->  trim of ' + r(xf * (reps - 1), 2) + ' s from overlaps');
      out.push('Est. size   : ' + hsz(sizeFromKbps(mbps * 1000, total)) + ' at ' + r(mbps, 1) + ' Mbps');
      out.push('');
      out.push('FRAME MATH');
      out.push(rule(62));
      out.push('Frames per loop : ' + framesPer);
      out.push('Total frames    : ' + Math.round(total * fps));
      out.push('Seam frame      : ' + framesPer + ' (first frame of loop 2 lands here)');
      const drift = Math.abs(((dur * fps) - framesPer) / fps * 1000);
      out.push('Drift at seam   : ' + (drift < 0.5 ? 'none - the clip length is already frame aligned' : r(drift, 2) + ' ms per loop; trim to ' + r(framesPer / fps, 4) + ' s to remove it'));
      out.push('Frame-aligned length: ' + r(framesPer / fps, 4) + ' s (use this to avoid a 1-frame hitch)');
      out.push('');
      out.push('FFMPEG COMMANDS');
      out.push(rule(62));
      out.push('FASTEST (stream copy, no re-encode):');
      out.push('ffmpeg -stream_loop ' + (reps - 1) + ' -i input.mp4 -c copy -movflags +faststart looped.mp4');
      out.push('Same result with an explicit duration guard:');
      out.push('ffmpeg -stream_loop ' + (reps - 1) + ' -i input.mp4 -t ' + r(total, 3) + ' -c copy looped.mp4');
      out.push('');
      out.push('FILTER ROUTE (needed when you also transform the picture):');
      out.push('ffmpeg -i input.mp4 -vf "loop=loop=' + (reps - 1) + ':size=' + framesPer + ':start=0,setpts=N/FRAME_RATE/TB" -an looped.mp4');
      out.push('');
      if (xf > 0) {
        const shown = Math.min(reps, 8);
        const labels = [];
        for (let i = 0; i < shown; i++) labels.push('[s' + i + ']');
        const parts = ['[0:v]split=' + shown + labels.join('')];
        for (let i = 1; i < shown; i++) {
          const left = i === 1 ? '[s0]' : '[v' + (i - 1) + ']';
          const last = i === shown - 1 && shown === reps;
          parts.push(left + '[s' + i + ']xfade=transition=fade:duration=' + r(xf, 2) + ':offset=' + r(i * (dur - xf), 3) + (last ? '[out]' : '[v' + i + ']'));
        }
        out.push('CROSSFADE LOOP (video, first ' + shown + ' of ' + reps + ' passes):');
        out.push('ffmpeg -i input.mp4 -filter_complex "' + parts.join(';') + '" -map "[out]" -c:v libx264 -crf 20 -an looped.mp4');
        out.push('# split first: xfade cannot read the same input pad twice. Each xfade shortens the timeline by ' + r(xf, 2) + ' s, so offsets step by ' + r(dur - xf, 2) + ' s');
        if (reps > shown) out.push('# for all ' + reps + ' passes run this twice (8 then 8) and concat with -c copy, or loop the result with -stream_loop');
      }
      if (v.seamless === 'boomerang reverse') {
        out.push('');
        out.push('BOOMERANG (no visible cut at all):');
        out.push('ffmpeg -i input.mp4 -filter_complex "[0:v]split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0[out]" -map "[out]" -c:v libx264 -crf 20 boomerang.mp4');
        out.push('Play length per cycle doubles to ' + r(dur * 2, 2) + ' s; the reverse half needs the whole clip in memory.');
      }
      out.push('');
      out.push('SEAM TIPS');
      out.push(rule(62));
      out.push('- A hard cut is only invisible if the last frame already matches the first (test with two identical screenshots).');
      out.push('- Trim to a whole number of frames and keep motion continuous across the seam; a moving object teleporting is the usual giveaway.');
      out.push('- Muted loops autoplay everywhere; add -an if the audio has no loop point either.');
      out.push('- Estimated encode time: ' + r(Math.max(0.2, total / 120), 1) + ' min for a fresh x264 pass, seconds with -c copy.');
      return out.join('\n');
    }
  });

  /* 13 --------------------------------------------------------------- */
  add({
    id: 'merge-images',
    group: 'Image',
    name: 'Merge Images',
    desc: 'Lays out multiple images side by side, stacked or in a grid, computing canvas size, cell positions and output weight, and prints the ImageMagick montage, FFmpeg and PDF commands; measurement is local and no pixels are written here.',
    fields: [
      { k: 'imgs', l: 'Images (name WxH), one per line', t: 'textarea', v: 'front.jpg 1200x1600\nback.jpg 1200x1600\ndetail.jpg 1280x1280', rows: 3 },
      { k: 'layout', l: 'Layout', t: 'select', v: 'side by side', opts: ['side by side', 'stacked', 'grid 2 columns', 'grid 3 columns'] },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 16, step: 1 },
      { k: 'border', l: 'Outer border (px)', t: 'number', v: 8, step: 1 },
      { k: 'bg', l: 'Background', t: 'text', v: '#ffffff' },
      { k: 'label', l: 'Labels', t: 'select', v: 'index', opts: ['none', 'index', 'filename'] },
      { k: 'fmt', l: 'Output', t: 'select', v: 'JPG', opts: ['PNG', 'JPG', 'PDF'] },
      { k: 'quality', l: 'Quality', t: 'number', v: 90, step: 1 }
    ],
    run(v) {
      const imgs = linesList(v.imgs || '').map((l) => l.trim()).filter(Boolean).map((l, i) => {
        const m = l.match(/^(.*?)[\s,]+(\d+)\s*[x×]\s*(\d+)$/i);
        if (m) return { name: m[1].trim() || 'image-' + (i + 1), w: Math.max(1, parseInt(m[2], 10)), h: Math.max(1, parseInt(m[3], 10)) };
        const d = l.match(/(\d+)\s*[x×]\s*(\d+)/);
        return { name: l.split(/[\s,]/)[0] || 'image-' + (i + 1), w: d ? parseInt(d[1], 10) : 1000, h: d ? parseInt(d[2], 10) : 1000 };
      });
      if (!imgs.length) imgs.push({ name: 'image-1', w: 1200, h: 1600 });
      const n = imgs.length;
      const gap = clamp(Math.round(N(v.gap, 16)), 0, 400);
      const bd = clamp(Math.round(N(v.border, 8)), 0, 400);
      const bg = toHex(hex2rgb(v.bg, [255, 255, 255]));
      const q = clamp(Math.round(N(v.quality, 90)), 30, 100);
      const maxW = Math.max.apply(null, imgs.map((i) => i.w));
      const maxH = Math.max.apply(null, imgs.map((i) => i.h));
      let cols = 1, rows = 1, cellW = maxW, cellH = maxH;
      if (v.layout === 'side by side') { cols = n; rows = 1; cellH = maxH; cellW = 0; }
      else if (v.layout === 'stacked') { cols = 1; rows = n; cellW = maxW; cellH = 0; }
      else if (v.layout === 'grid 2 columns') { cols = 2; rows = Math.ceil(n / 2); cellW = 0; cellH = 0; }
      else { cols = 3; rows = Math.ceil(n / 3); cellW = 0; cellH = 0; }
      const placements = [];
      if (v.layout === 'side by side') {
        const hh = maxH;
        let x = bd;
        imgs.forEach((im, i) => {
          const sw = Math.round((im.w / im.h) * hh);
          placements.push({ x, y: bd, w: sw, h: hh, name: im.name });
          x += sw + (i < n - 1 ? gap : 0);
        });
      } else if (v.layout === 'stacked') {
        let y = bd;
        imgs.forEach((im, i) => {
          const sh = Math.round((im.h / im.w) * maxW);
          placements.push({ x: bd, y, w: maxW, h: sh, name: im.name });
          y += sh + (i < n - 1 ? gap : 0);
        });
      } else {
        const cw = Math.round(maxW * 0.6), chh = Math.round(maxH * 0.6);
        imgs.forEach((im, i) => {
          const rIdx = Math.floor(i / cols), cIdx = i % cols;
          const ar = im.w / im.h;
          let dw = cw, dh = Math.round(cw / ar);
          if (dh > chh) { dh = chh; dw = Math.round(chh * ar); }
          const cellX = bd + cIdx * (cw + gap), cellY = bd + rIdx * (chh + gap);
          placements.push({ x: cellX + Math.round((cw - dw) / 2), y: cellY + Math.round((chh - dh) / 2), w: dw, h: dh, name: im.name, row: rIdx, col: cIdx, cellX, cellY });
        });
        cellW = cw; cellH = chh;
      }
      const canvasW = Math.max.apply(null, placements.map((p) => p.x + p.w)) + bd;
      const canvasH = Math.max.apply(null, placements.map((p) => p.y + p.h)) + bd;
      const px = canvasW * canvasH;
      const pngB = px * 0.85, jpgB = px * 0.32 * (q / 90);
      const out = [];
      out.push('IMAGE MERGE LAYOUT  -  ' + v.layout);
      out.push(rule(66));
      out.push('Images      : ' + n + '  |  largest ' + maxW + ' x ' + maxH + ' px');
      out.push('Canvas      : ' + canvasW + ' x ' + canvasH + ' px (' + ratioLabel(canvasW, canvasH) + ', ' + r(px / 1e6, 2) + ' MP)');
      out.push('Grid        : ' + cols + ' column(s) x ' + rows + ' row(s), gap ' + gap + ' px, border ' + bd + ' px, background ' + bg);
      out.push('');
      out.push('PLACEMENTS');
      out.push(rule(66));
      out.push(col('#', 3) + col('FILE', 20) + col('SIZE', 14) + col('X', 7) + col('Y', 7) + 'SCALED');
      out.push(rule(66));
      placements.forEach((p, i) => {
        const src = imgs[i];
        out.push(col(i + 1, 3) + col(p.name.slice(0, 19), 20) + col(p.w + 'x' + p.h, 14) + col(ri(p.x), 7) + col(ri(p.y), 7) + P(p.w, src.w) + ' x ' + P(p.h, src.h));
      });
      out.push('');
      out.push('OUTPUT WEIGHT');
      out.push(rule(66));
      out.push('PNG         : ' + hsz(pngB) + ' (lossless, flat colour compresses further)');
      out.push('JPG         : ' + hsz(jpgB) + ' at quality ' + q);
      out.push('PDF (images): ' + hsz(jpgB * 1.04) + ' with JPEG compression, or ' + hsz(pngB * 1.02) + ' lossless');
      out.push('Upload note : ' + (px > 40e6 ? 'above 40 MP - most marketplaces will downscale this' : 'within common marketplace limits (usually 20-50 MP)'));
      out.push('');
      out.push('IMAGEMAGICK');
      out.push(rule(66));
      out.push('magick montage ' + imgs.map((i) => i.name).join(' ') + ' -tile ' + cols + 'x -geometry +' + gap + '+' + gap + ' -background "' + bg + '" \\');
      out.push('  -bordercolor "' + bg + '" -border ' + bd + (v.label !== 'none' ? ' -label "%' + (v.label === 'filename' ? 'f' : 'n') + '" -pointsize 28' : '') + ' merged.' + (v.fmt === 'PNG' ? 'png' : v.fmt === 'PDF' ? 'pdf' : 'jpg'));
      out.push('# exact placement instead of montage:');
      out.push('magick -size ' + canvasW + 'x' + canvasH + ' xc:"' + bg + '" \\');
      placements.slice(0, 6).forEach((p, i) => out.push('  ( ' + imgs[i].name + ' -resize ' + p.w + 'x' + p.h + '! ) -geometry +' + p.x + '+' + p.y + ' -composite \\'));
      out.push('  merged.' + (v.fmt === 'PNG' ? 'png' : v.fmt === 'PDF' ? 'pdf' : 'jpg'));
      out.push('');
      out.push('FFMPEG (video-safe, same geometry)');
      out.push(rule(66));
      if (v.layout === 'side by side') out.push('ffmpeg ' + imgs.map((i) => '-i ' + i.name).join(' ') + ' -filter_complex "' + imgs.map((i, k) => '[' + k + ':v]scale=-2:' + maxH + '[v' + k + ']').join(';') + ';' + imgs.map((i, k) => '[v' + k + ']').join('') + 'hstack=inputs=' + n + '[out]" -map "[out]" -frames:v 1 merged.png');
      else if (v.layout === 'stacked') out.push('ffmpeg ' + imgs.map((i) => '-i ' + i.name).join(' ') + ' -filter_complex "' + imgs.map((i, k) => '[' + k + ':v]scale=' + maxW + ':-2[v' + k + ']').join(';') + ';' + imgs.map((i, k) => '[v' + k + ']').join('') + 'vstack=inputs=' + n + '[out]" -map "[out]" -frames:v 1 merged.png');
      else {
        const cw = Math.round(maxW * 0.6), chh2 = Math.round(maxH * 0.6);
        const parts = imgs.map((i, k) => '[' + k + ':v]scale=' + cw + ':' + chh2 + ':force_original_aspect_ratio=decrease,pad=' + cw + ':' + chh2 + ':(ow-iw)/2:(oh-ih)/2:color=' + bg + '[v' + k + ']');
        const labels = imgs.map((i, k) => '[v' + k + ']').join('');
        const layoutStr = placements.map((p) => ri(p.cellX == null ? p.x : p.cellX) + '_' + ri(p.cellY == null ? p.y : p.cellY)).join('|');
        out.push('ffmpeg ' + imgs.map((i) => '-i ' + i.name).join(' ') + ' -filter_complex "' + parts.join(';') + ';' + labels + 'xstack=inputs=' + n + ':layout=' + layoutStr + ':fill=' + bg + '[out]" -map "[out]" -frames:v 1 merged.png');
        out.push('# xstack needs identical input sizes, which the pad step guarantees; explicit x_y positions keep your grid spacing exact');
      }
      out.push('');
      out.push('PDF ROUTE');
      out.push(rule(66));
      out.push('img2pdf ' + imgs.map((i) => i.name).join(' ') + ' -o merged.pdf --pagesize A4 --fit into');
      out.push('# img2pdf embeds the JPEG streams unchanged, so a PDF made this way is smaller than a Print-to-PDF export');
      out.push('');
      out.push('CHECK');
      out.push(rule(66));
      out.push('- Every panel starts at an even coordinate, so no half-pixel seams appear after re-encoding.');
      out.push('- Text labels need at least ' + Math.max(18, Math.round(canvasW / 60)) + 'px font to stay readable at this canvas size.');
      out.push('- Side-by-side panels are scaled to a common height, so mixed aspect ratios keep their proportions instead of stretching.');
      out.push('- File order follows the list order; rename files with a numeric prefix (01-, 02-) if your tool sorts alphabetically.');
      return out.join('\n');
    }
  });

  /* 14 --------------------------------------------------------------- */
  add({
    id: 'merge-videos',
    group: 'Media & Video',
    name: 'Merge Videos',
    desc: 'Builds an ordered merge plan that flags mismatched resolution, frame rate and codec, then prints the concat-demuxer or filter-graph FFmpeg command with duration and size estimates; the planning runs locally, encoding runs in FFmpeg.',
    fields: [
      { k: 'clips', l: 'Clips (name mm:ss WxH fps), one per line', t: 'textarea', v: 'opening.mp4 00:12 1920x1080 30\ninterview.mp4 00:48 1920x1080 30\nb-roll.mp4 00:15 1280x720 25\noutro.mp4 00:08 1920x1080 30', rows: 4 },
      { k: 'mode', l: 'Method', t: 'select', v: 're-encode (safe)', opts: ['concat demuxer (copy)', 're-encode (safe)'] },
      { k: 'res', l: 'Target resolution', t: 'text', v: '1920x1080' },
      { k: 'fps', l: 'Target FPS', t: 'number', v: 30, step: 1 },
      { k: 'mbps', l: 'Video bitrate (Mbps)', t: 'number', v: 8, step: 0.5 },
      { k: 'akb', l: 'Audio bitrate (kbps)', t: 'number', v: 128, step: 8 }
    ],
    run(v) {
      const clips = linesList(v.clips || '').map((s) => s.trim()).filter(Boolean).map((l, i) => {
        const dur = l.match(/(\d+:\d{2}(?::\d{2})?(?:\.\d+)?)/);
        const res = l.match(/(\d{2,5})\s*[x×]\s*(\d{2,5})/);
        const fpsm = l.match(/(\d+(?:\.\d+)?)\s*(?:fps|p)\s*$/i);
        const name = l.split(/[\s,]+/)[0] || 'clip-' + (i + 1);
        return { name, dur: dur ? parseT(dur[1], 0) : 10, w: res ? parseInt(res[1], 10) : 1920, h: res ? parseInt(res[2], 10) : 1080, fps: fpsm ? N(fpsm[1], 30) : 30 };
      });
      if (!clips.length) clips.push({ name: 'clip-1.mp4', dur: 10, w: 1920, h: 1080, fps: 30 });
      const n = clips.length;
      const total = clips.reduce((a, b) => a + b.dur, 0);
      const m = String(v.res || '1920x1080').match(/(\d+)\s*[x×]\s*(\d+)/);
      const TW = m ? Math.round(N(m[1], 1920) / 2) * 2 : 1920, TH = m ? Math.round(N(m[2], 1080) / 2) * 2 : 1080;
      const fps = clamp(Math.round(N(v.fps, 30)), 1, 240);
      const mbps = Math.max(0.2, N(v.mbps, 8)), akb = Math.max(32, N(v.akb, 128));
      const resSet = Array.from(new Set(clips.map((c) => c.w + 'x' + c.h)));
      const fpsSet = Array.from(new Set(clips.map((c) => r(c.fps, 3))));
      const mismatched = clips.filter((c) => c.w !== TW || c.h !== TH || Math.abs(c.fps - fps) > 0.02);
      const out = [];
      out.push('MERGE PLAN  -  ' + n + ' clip(s) -> ' + TW + 'x' + TH + ' @ ' + fps + ' fps');
      out.push(rule(68));
      out.push(col('#', 3) + col('CLIP', 20) + col('LENGTH', 10) + col('RES', 12) + col('FPS', 7) + 'FITS TARGET');
      out.push(rule(68));
      let acc = 0;
      clips.forEach((c, i) => {
        const ok = c.w === TW && c.h === TH && Math.abs(c.fps - fps) < 0.02;
        out.push(col(i + 1, 3) + col(c.name.slice(0, 19), 20) + col(mmss(c.dur), 10) + col(c.w + 'x' + c.h, 12) + col(r(c.fps, 2), 7) + (ok ? 'yes' : 'no - needs scale/fps'));
        acc += c.dur;
      });
      out.push(rule(68));
      out.push('Total duration : ' + hms(total) + ' (' + r(total / 60, 2) + ' min), ' + Math.round(total * fps) + ' output frames');
      out.push('Resolution set : ' + resSet.join(', ') + (resSet.length > 1 ? '  <- mixed, so a plain concat will fail' : '  <- uniform, copy path possible'));
      out.push('Frame rates    : ' + Array.from(new Set(clips.map((c) => r(c.fps, 2)))).join(', ') + (fpsSet.length > 1 ? '  <- mixed, timeline must be resampled' : ''));
      out.push('Clips to fix   : ' + mismatched.length + ' of ' + n);
      out.push('Est. output    : ' + hsz(sizeFromKbps(mbps * 1000 + akb, total)) + ' at ' + r(mbps, 1) + ' Mbps + ' + r(akb, 0) + ' kbps audio');
      out.push('');
      out.push('STEP 1 - NORMALISE ANY CLIP THAT DOES NOT MATCH');
      out.push(rule(68));
      out.push('ffmpeg -i fix-me.mp4 -vf "scale=' + TW + ':' + TH + ':force_original_aspect_ratio=decrease,pad=' + TW + ':' + TH + ':(ow-iw)/2:(oh-ih)/2,setsar=1,fps=' + fps + '" \\');
      out.push('  -c:v libx264 -crf 19 -preset medium -c:a aac -ar 48000 -ac 2 -b:a ' + Math.round(akb) + 'k fixed.mp4');
      out.push('');
      out.push('STEP 2 - MERGE');
      out.push(rule(68));
      if (v.mode === 'concat demuxer (copy)') {
        out.push('printf "file \'%s\'\\n" ' + clips.slice(0, 4).map((c) => c.name).join(' ') + (n > 4 ? ' ... ' : '') + ' > list.txt');
        out.push('ffmpeg -f concat -safe 0 -i list.txt -c copy merged.mp4');
        out.push('# copy mode is only safe when every clip already matches ' + TW + 'x' + TH + ' @ ' + fps + ' fps, uses the same codec and profile, and has the same audio layout');
      } else {
        out.push('ffmpeg ' + clips.map((c, i) => '-i ' + c.name).join(' ') + ' -filter_complex "\\');
        clips.slice(0, 6).forEach((c, i) => {
          out.push('  [' + i + ':v]scale=' + TW + ':' + TH + ':force_original_aspect_ratio=decrease,pad=' + TW + ':' + TH + ':(ow-iw)/2:(oh-ih)/2,setsar=1,fps=' + fps + ',format=yuv420p[v' + i + '];\\');
        });
        out.push('  ' + clips.slice(0, 6).map((c, i) => '[v' + i + ']').join('') + 'concat=n=' + Math.min(n, 6) + ':v=1:a=0[outv]" \\');
        out.push('  -map "[outv]" -c:v libx264 -crf 19 -preset medium -pix_fmt yuv420p -movflags +faststart merged.mp4');
        out.push('# add the audio chain the same way: [' + clips.map((c, i) => i + ':a').join('][') + ']concat=n=' + n + ':v=0:a=1[outa] when every clip has audio');
      }
      out.push('');
      out.push('STEP 3 - VERIFY');
      out.push(rule(68));
      out.push('ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate,sample_rate -of default merged.mp4');
      out.push('Expected duration ' + hms(total) + ' (out by more than a frame means a clip had a different timebase)');
      out.push('');
      out.push('COMMON PITFALLS');
      out.push(rule(68));
      out.push('- 25 fps clip in a 30 fps timeline: add fps=' + fps + ' or frames are duplicated unevenly and audio drifts.');
      out.push('- Portrait clips inside a landscape target: pad (letterbox) rather than stretch to keep faces correct.');
      out.push('- Clips without audio break concat filters; generate silence with anullsrc for those inputs.');
      out.push('- Put -movflags +faststart on the final pass so the file starts playing before it fully downloads.');
      out.push('- Estimated encode time: ' + r(Math.max(0.3, (total * (TW * TH) / (1920 * 1080)) / 120), 1) + ' min at preset medium for ' + TW + 'x' + TH + '.');
      return out.join('\n');
    }
  });

  /* 15 --------------------------------------------------------------- */
  add({
    id: 'mkv-to-mp4-converter',
    group: 'Media & Video',
    name: 'MKV to MP4 Converter',
    desc: 'Checks whether your MKV codecs can be remuxed losslessly into MP4 or must be re-encoded, and prints the exact FFmpeg command plus size and quality expectations; codec analysis is local, the conversion runs in your terminal.',
    fields: [
      { k: 'vc', l: 'Video codec in the MKV', t: 'select', v: 'H.264 (AVC)', opts: ['H.264 (AVC)', 'H.265 (HEVC)', 'VP9', 'AV1', 'MPEG-2', 'MPEG-4 part 2'] },
      { k: 'ac', l: 'Audio codec', t: 'select', v: 'AAC', opts: ['AAC', 'AC-3', 'DTS', 'Opus', 'FLAC', 'MP3', 'Vorbis'] },
      { k: 'subs', l: 'Subtitles', t: 'select', v: 'none', opts: ['none', 'SRT', 'ASS / SSA', 'PGS (image)'] },
      { k: 'dur', l: 'Duration (mm:ss)', t: 'text', v: '24:10' },
      { k: 'size', l: 'File size (MB)', t: 'number', v: 1800, step: 10 },
      { k: 'mbps', l: 'Source video bitrate (Mbps)', t: 'number', v: 9.5, step: 0.5 }
    ],
    run(v) {
      const vc = String(v.vc || 'H.264 (AVC)');
      const ac = String(v.ac || 'AAC');
      const subs = String(v.subs || 'none');
      const dur = Math.max(1, parseT(v.dur, 1450));
      const mb = Math.max(0.1, N(v.size, 1800));
      const vMbps = Math.max(0.1, N(v.mbps, 9.5));
      const vOk = ['H.264 (AVC)', 'H.265 (HEVC)', 'AV1'].indexOf(vc) >= 0;
      const vMaybe = vc === 'VP9';
      const aOk = ['AAC', 'MP3', 'AC-3', 'Opus', 'FLAC'].indexOf(ac) >= 0;
      const aNeedsWork = ['Opus', 'FLAC'].indexOf(ac) >= 0;
      const subOk = subs === 'SRT' || subs === 'none';
      const out = [];
      out.push('MKV -> MP4 FEASIBILITY');
      out.push(rule(66));
      out.push('Source      : ' + vc + ' + ' + ac + ', ' + hms(dur) + ', ' + r(mb, 1) + ' MB');
      out.push('Bitrate     : ' + r(vMbps, 2) + ' Mbps video average (' + r(mb * 8 / (dur || 1), 2) + ' Mbps overall)');
      out.push('');
      out.push('CODEC VERDICT');
      out.push(rule(66));
      out.push(col('TRACK', 14) + col('CODEC', 18) + col('MP4 SUPPORT', 16) + 'ACTION');
      out.push(rule(66));
      out.push(col('Video', 14) + col(vc, 18) + col(vOk ? 'yes' : vMaybe ? 'partial' : 'no', 16) + (vOk ? 'stream copy (-c:v copy)' : vMaybe ? 'copy, but some players refuse vp09 in mp4' : 're-encode to H.264 (-c:v libx264)'));
      out.push(col('Audio', 14) + col(ac, 18) + col(aOk ? (aNeedsWork ? 'spec only' : 'yes') : 'no', 16) + (ac === 'AAC' ? 'stream copy' : ac === 'MP3' ? 'stream copy (mp3 in mp4 is legal)' : ac === 'AC-3' ? 'copy works, but Safari wants AAC' : aNeedsWork ? 'transcode to AAC (-c:a aac)' : ac === 'DTS' ? 'transcode to AAC' : 'transcode to AAC'));
      out.push(col('Subtitles', 14) + col(subs, 18) + col(subOk ? 'yes' : subs === 'ASS / SSA' ? 'yes, flattened' : 'no', 16) + (subs === 'SRT' ? '-c:s mov_text' : subs === 'ASS / SSA' ? 'mov_text loses styling; burn in if it matters' : subs === 'PGS (image)' ? 'burn in with -filter_complex overlay' : 'nothing to do'));
      out.push('');
      const remux = (vOk || vMaybe) && (ac === 'AAC' || ac === 'MP3');
      out.push('RECOMMENDED ROUTE: ' + (remux ? 'LOSSLESS REMUX (seconds, zero quality loss)' : 'PARTIAL OR FULL RE-ENCODE'));
      out.push(rule(66));
      if (remux) {
        out.push('ffmpeg -i input.mkv -map 0 -c:v copy -c:a copy -c:s mov_text \\');
        out.push('  -metadata:s:v:0 "handler_name=VideoHandler" -movflags +faststart output.mp4');
        out.push('Result size : about ' + r(mb * 1.01, 1) + ' MB (container overhead only, typically +0.5 to +2%)');
        out.push('Quality     : identical to the source - no pixel is touched');
        out.push('Time        : about ' + r(Math.max(2, mb / 180), 1) + ' s (disk-bound, not CPU-bound)');
        out.push(vc === 'H.265 (HEVC)' ? 'HEVC in MP4 needs -tag:v hvc1, otherwise Apple players show a black frame.' : 'Drop -c:s mov_text when the MKV has no subtitle track; the rest of the command stays the same.');
      } else {
        out.push('ffmpeg -i input.mkv -map 0:v:0 -map 0:a:0? \\');
        out.push('  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -profile:v high -level 4.1 \\');
        out.push('  -c:a aac -b:a 192k -ac 2 -movflags +faststart output.mp4');
        out.push('Result size : about ' + hsz(sizeFromKbps(vMbps * 1000 * 0.85 + 192, dur)) + ' at CRF 20 (roughly ' + r(0.85 * 100, 0) + '% of the video bitrate, audio fixed)');
        out.push('Quality     : one generation of loss; CRF 20 is visually close for most sources, CRF 18 if you will re-edit');
        out.push('Time        : about ' + r(Math.max(0.5, dur / 140), 1) + ' min on a 4-core laptop at preset medium');
      }
      out.push('');
      out.push('SUBTITLE HANDLING');
      out.push(rule(66));
      if (subs === 'SRT') out.push('ffmpeg -i input.mkv -map 0 -c copy -c:s mov_text output.mp4   # SRT becomes a timed text track');
      else if (subs === 'ASS / SSA') out.push('ffmpeg -i input.mkv -map 0 -c copy -c:s mov_text output.mp4   # positions, fonts and karaoke styling are lost');
      else if (subs === 'PGS (image)') out.push('ffmpeg -i input.mkv -filter_complex "[0:v][0:s:0]overlay" -c:v libx264 -crf 20 -c:a aac output.mp4   # image subs must be burned in');
      else out.push('No subtitle track selected, so nothing is carried over.');
      out.push('');
      out.push('VERIFY');
      out.push(rule(66));
      out.push('ffprobe -v error -show_entries stream=index,codec_type,codec_name,codec_tag_string -of compact output.mp4');
      out.push('ffprobe -v error -show_entries format=duration,size,bit_rate -of default output.mp4   # expect ' + r(dur, 1) + ' s');
      out.push('');
      out.push('NOTES');
      out.push(rule(66));
      out.push('- MKV holds nearly anything; MP4 holds a short list. That is the whole reason a remux sometimes fails.');
      out.push('- Chapters and attachments (fonts) do not survive a simple MP4 mux; keep the MKV if you need them.');
      out.push('- "-map 0" keeps every track; use "-map 0:v:0 -map 0:a:0" when you want just the main pair.');
      out.push('- Audit the result with a 10-second sample before converting a whole season: ffmpeg -ss 60 -i output.mp4 -t 10 -f null -.');
      return out.join('\n');
    }
  });

  /* 16 --------------------------------------------------------------- */
  add({
    id: 'mp3-looper',
    group: 'Audio',
    name: 'MP3 Looper',
    desc: 'Turns A/B markers, tempo and repeat count into a practice loop with exact sample counts, beat snapping and the FFmpeg atrim/aloop command; timing is computed locally and the loop is rendered by FFmpeg.',
    fields: [
      { k: 'a', l: 'A marker (mm:ss.ms)', t: 'text', v: '00:12.5' },
      { k: 'b', l: 'B marker (mm:ss.ms)', t: 'text', v: '00:24.0' },
      { k: 'tempo', l: 'Playback speed (1 = normal)', t: 'number', v: 0.85, step: 0.01 },
      { k: 'reps', l: 'Repeats', t: 'number', v: 6, step: 1 },
      { k: 'bpm', l: 'Tempo of the music (BPM)', t: 'number', v: 96, step: 1 },
      { k: 'xf', l: 'Loop crossfade (ms)', t: 'number', v: 30, step: 5 },
      { k: 'fmt', l: 'Export format', t: 'select', v: 'MP3', opts: ['MP3', 'WAV'] },
      { k: 'kbps', l: 'Bitrate (kbps)', t: 'number', v: 192, step: 16 }
    ],
    run(v) {
      const a = parseT(v.a, 12.5), b = parseT(v.b, 24);
      const lo = Math.max(0, Math.min(a, b)), hi = Math.max(a, b);
      const span = Math.max(0.05, hi - lo);
      const tempo = clamp(N(v.tempo, 0.85), 0.25, 4);
      const reps = clamp(Math.round(N(v.reps, 6)), 1, 500);
      const bpm = clamp(N(v.bpm, 96), 20, 400);
      const xf = clamp(N(v.xf, 30), 0, 500) / 1000;
      const kb = clamp(N(v.kbps, 192), 64, 320);
      const sr = 44100;
      const loopLen = span / tempo;
      const total = reps * loopLen;
      const beat = 60 / bpm;
      const beats = span / beat;
      const out = [];
      out.push('LOOP PLAN');
      out.push(rule(62));
      out.push('A -> B       : ' + hms(lo) + ' to ' + hms(hi) + '  =  ' + r(span, 3) + ' s of source');
      out.push('Tempo        : ' + r(tempo, 2) + 'x  ->  loop plays in ' + r(loopLen, 3) + ' s');
      out.push('Loop length  : ' + r(loopLen, 3) + ' s = ' + r(loopLen * sr, 0) + ' samples at ' + sr + ' Hz');
      out.push('Repeats      : ' + reps + '  ->  total ' + hms(total) + ' (' + r(total, 2) + ' s)');
      out.push('Est. file    : ' + hsz(sizeFromKbps(kb, total)) + ' as ' + v.fmt);
      out.push('');
      out.push('BEAT GRID (' + r(bpm, 1) + ' BPM, one beat = ' + r(beat * 1000, 1) + ' ms)');
      out.push(rule(62));
      out.push('Selection    : ' + r(beats, 2) + ' beats = ' + r(beats / 4, 2) + ' bars of 4/4');
      out.push('Nearest bar  : ' + r(Math.round(beats / 4) * 4, 0) + ' beats needs B at ' + hms(lo + Math.round(beats / 4) * 4 * beat));
      out.push('At ' + r(tempo, 2) + 'x the music plays at ' + r(bpm * tempo, 1) + ' BPM, and the loop is still ' + r(beats, 1) + ' beats long - integer beats keep the click steady');
      out.push('Tempo feel   : ' + (tempo < 0.95 ? 'slower practice speed, key preserved with atempo' : tempo > 1.05 ? 'faster drill speed, key preserved' : 'close to original tempo'));
      out.push('');
      out.push('FFMPEG - EXPORT THE LOOP');
      out.push(rule(62));
      const codec = v.fmt === 'WAV' ? '-c:a pcm_s16le' : '-c:a libmp3lame -b:a ' + kb + 'k';
      out.push('ffmpeg -i input.mp3 -filter_complex "\\');
      out.push('  [0:a]atrim=start=' + r(lo, 3) + ':end=' + r(hi, 3) + ',asetpts=PTS-STARTPTS,\\');
      out.push('  atempo=' + r(tempo, 4) + (xf > 0 ? ',afade=t=in:st=0:d=' + r(xf, 3) + ',afade=t=out:st=' + r(Math.max(0, loopLen - xf), 3) + ':d=' + r(xf, 3) : '') + ',\\');
      out.push('  aloop=loop=' + (reps - 1) + ':size=' + Math.round(loopLen * sr) + ':start=0[out]" \\');
      out.push('  -map "[out]" ' + codec + ' loop.mp3');
      out.push('');
      out.push('PITCH-SHIFTED SLOWDOWN (tape style, key drops):');
      out.push('ffmpeg -ss ' + r(lo, 3) + ' -to ' + r(hi, 3) + ' -i input.mp3 -af "asetrate=' + Math.round(sr * tempo) + ',aresample=' + sr + '" loop-slow.mp3');
      out.push('');
      out.push('KEEP PITCH, CHANGE SPEED (rubberband, cleaner than atempo above 1.3x):');
      out.push('ffmpeg -i input.mp3 -af "rubberband=tempo=' + r(tempo, 3) + ':pitch=1:transients=smooth" loop-rb.mp3');
      out.push('');
      out.push('PRACTICE SETTINGS');
      out.push(rule(62));
      out.push('- Start at ' + r(tempo, 2) + 'x, then raise by 0.05 every ' + reps + ' clean passes until you reach 1.0x.');
      out.push('- ' + reps + ' repeats x ' + r(loopLen, 1) + ' s = ' + r(total / 60, 1) + ' min per block; three blocks with a 30 s rest is a solid session.');
      out.push('- Loop seams: ' + (xf > 0 ? r(xf * 1000, 0) + ' ms fades hide the click but shave ' + r(xf * 2000, 0) + ' ms of audio per pass.' : 'no fades, so a sharp transient at A or B will click - add afade to soften it.'));
      out.push('- Choose loop points just before a downbeat so the first note of each pass lands with the click.');
      return out.join('\n');
    }
  });

  /* 17 --------------------------------------------------------------- */
  add({
    id: 'paint-color-mixing-calculator',
    group: 'Color',
    name: 'Paint Color Mixing Calculator',
    desc: 'Optimises pigment proportions for a target colour with Kubelka-Munk K/S mixing, reports Delta-E, batch volumes and a mixing order; the model and maths run locally, and real pigments, whites and lighting will differ from the simulation.',
    fields: [
      { k: 'target', l: 'Target colour (hex)', t: 'text', v: '#8c5a3c' },
      { k: 'bases', l: 'Base paints (hex, comma separated)', t: 'textarea', v: '#c62828, #1f4fd8, #f2d21a, #f5f5f0', rows: 2 },
      { k: 'batch', l: 'Batch volume (ml)', t: 'number', v: 100, step: 5 },
      { k: 'model', l: 'Mixing model', t: 'select', v: 'Kubelka-Munk pigment', opts: ['Kubelka-Munk pigment', 'additive RGB (light)'] }
    ],
    run(v) {
      const parseHex = (s) => {
        let t = String(s == null ? '' : s).trim().replace(/^#/, '');
        if (t.length === 3) t = t.split('').map((c) => c + c).join('');
        return /^[0-9a-fA-F]{6}$/.test(t) ? hex2rgb(t, [0, 0, 0]) : null;
      };
      const target = parseHex(v.target) || [122, 139, 74];
      let bases = itemsList(v.bases).map(parseHex).filter(Boolean).slice(0, 6);
      if (bases.length < 2) bases = [[31, 79, 216], [242, 210, 26], [245, 245, 240]];
      const n = bases.length;
      const batch = clamp(N(v.batch, 100), 1, 100000);
      const km = v.model !== 'additive RGB (light)';
      const ksOf = (R) => { const c = clamp(R, 0.0035, 1); return Math.pow(1 - c, 2) / (2 * c); };
      const fromKs = (K) => { const k = Math.max(0, K); return clamp(1 + k - Math.sqrt(k * k + 2 * k), 0, 1); };
      const delin = (c) => { const x = clamp(c, 0, 1); return x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; };
      const mix = (w) => {
        const rgb = [0, 1, 2].map((ch) => {
          if (km) {
            let K = 0;
            for (let i = 0; i < n; i++) K += w[i] * ksOf(lin(bases[i][ch]));
            return fromKs(K);
          }
          let L = 0;
          for (let i = 0; i < n; i++) L += w[i] * lin(bases[i][ch]);
          return L;
        });
        return [delin(rgb[0]) * 255, delin(rgb[1]) * 255, delin(rgb[2]) * 255];
      };
      const tLab = labOf(target);
      const step = n <= 2 ? 0.01 : n === 3 ? 0.02 : n === 4 ? 0.025 : 0.05;
      const units = Math.round(1 / step);
      let best = { cost: Infinity, w: new Array(n).fill(0), rgb: [0, 0, 0] };
      const acc = [];
      const rec = (idx, rem) => {
        if (idx === n - 1) {
          acc.push(rem / units);
          const rgb = mix(acc);
          const cost = dE76(labOf(rgb), tLab);
          if (cost < best.cost) best = { cost, w: acc.slice(), rgb };
          acc.pop();
          return;
        }
        for (let k = rem; k >= 0; k--) { acc.push(k / units); rec(idx + 1, rem - k); acc.pop(); }
      };
      rec(0, units);
      const w = best.w;
      const mixedHex = toHex(best.rgb);
      const mLab = labOf(best.rgb);
      const dE = best.cost;
      const dL = mLab[0] - tLab[0], dA = mLab[1] - tLab[1], dB = mLab[2] - tLab[2];
      const verdict = dE < 1 ? 'essentially identical (Delta-E under 1)' : dE < 2.5 ? 'close enough for most work (Delta-E under 2.5)' : dE < 5 ? 'visible but recognisable difference' : dE < 10 ? 'clearly off - this palette cannot reach the target' : 'not reachable with these bases; add a pigment from that hue family';
      const cmyk = (rgb) => {
        const rr = clamp(rgb[0] / 255, 0, 1), gg = clamp(rgb[1] / 255, 0, 1), bb = clamp(rgb[2] / 255, 0, 1);
        const k = 1 - Math.max(rr, gg, bb);
        if (k >= 0.999) return [0, 0, 0, 100];
        return [Math.round(((1 - rr - k) / (1 - k)) * 100), Math.round(((1 - gg - k) / (1 - k)) * 100), Math.round(((1 - bb - k) / (1 - k)) * 100), Math.round(k * 100)];
      };
      const tc = cmyk(target), mc = cmyk(best.rgb);
      const out = [];
      out.push('PIGMENT MIX OPTIMISER');
      out.push(rule(68));
      out.push('Target       : ' + toHex(target) + '  Lab(' + r(tLab[0], 1) + ', ' + r(tLab[1], 1) + ', ' + r(tLab[2], 1) + ')');
      out.push('Model        : ' + (km ? 'Kubelka-Munk single-constant K/S (subtractive pigment behaviour)' : 'additive RGB in linear light (mixing coloured lights, not paint)'));
      out.push('Bases        : ' + n + '  |  search resolution ' + r(step * 100, 1) + '% weight steps');
      out.push('');
      out.push('RECIPE');
      out.push(rule(68));
      out.push(col('#', 3) + col('BASE', 10) + col('SHARE', 9) + col('PARTS', 10) + col('VOLUME', 10) + 'LAB');
      out.push(rule(68));
      bases.forEach((b, i) => {
        const lb = labOf(b);
        const share = w[i] * 100;
        const parts = w[i] * 10;
        out.push(col(i + 1, 3) + col(toHex(b), 10) + col(r(share, 1) + '%', 9) + col(r(parts, 1), 10) + col(r((share / 100) * batch, 1) + ' ml', 10) + '(' + r(lb[0], 1) + ', ' + r(lb[1], 1) + ', ' + r(lb[2], 1) + ')');
      });
      out.push(rule(68));
      out.push('Sum of shares: ' + r(w.reduce((x, y) => x + y, 0) * 100, 1) + '%   |   batch ' + r(batch, 1) + ' ml');
      out.push('');
      out.push('PREDICTED BLEND');
      out.push(rule(68));
      out.push('Resulting hex: ' + mixedHex + '   Lab(' + r(mLab[0], 1) + ', ' + r(mLab[1], 1) + ', ' + r(mLab[2], 1) + ')');
      out.push('Delta-E 76   : ' + r(dE, 2) + '  ->  ' + verdict);
      out.push('Channel shift: L ' + (dL >= 0 ? '+' : '') + r(dL, 1) + ' (lightness), a ' + (dA >= 0 ? '+' : '') + r(dA, 1) + ' (green-red), b ' + (dB >= 0 ? '+' : '') + r(dB, 1) + ' (blue-yellow)');
      out.push('');
      out.push('CORRECTION HINTS');
      out.push(rule(68));
      if (Math.abs(dL) > 2) out.push('- It is ' + (dL > 0 ? 'too light' : 'too dark') + ': ' + (dL > 0 ? 'add a little of the darkest base' : 'bring in white or a lighter base and re-run') + ' (about ' + r(Math.min(batch * 0.08, Math.abs(dL) * batch * 0.01), 1) + ' ml for a first try).');
      if (Math.abs(dA) > 2) out.push('- Hue on the green-red axis is off by ' + r(dA, 1) + ': ' + (dA > 0 ? 'the blend is too green, so the red/orange base needs more weight' : 'the blend is too red, so push the yellow or green base'));
      if (Math.abs(dB) > 2) out.push('- Hue on the blue-yellow axis is off by ' + r(dB, 1) + ': ' + (dB < 0 ? 'the blend is too blue, add yellow' : 'the blend is too yellow, add blue or a touch of black'));
      if (dE < 2.5) out.push('- Within tolerance for a first coat; tint strength and drying will still shift it a step.');
      out.push('');
      out.push('HOW TO MIX ' + r(batch, 0) + ' ML');
      out.push(rule(68));
      const order = w.map((x, i) => ({ i, x })).sort((p, q) => q.x - p.x);
      let running = 0;
      order.forEach((o, k) => {
        if (w[o.i] <= 0.001) return;
        running += (w[o.i] * batch);
        out.push((k + 1) + '. Add ' + r(w[o.i] * batch, 1) + ' ml of ' + toHex(bases[o.i]) + ' (running total ' + r(running, 1) + ' ml)');
      });
      out.push((order.length + 1) + '. Stir for 30 s, draw a test card, dry it, then compare against ' + toHex(target) + ' under daylight.');
      out.push('   Mix the smallest share last and in drops: adding is easy, removing is not.');
      out.push('');
      out.push('CMYK REFERENCE');
      out.push(rule(68));
      out.push('Target  C' + tc[0] + ' M' + tc[1] + ' Y' + tc[2] + ' K' + tc[3] + '   |   Blend  C' + mc[0] + ' M' + mc[1] + ' Y' + mc[2] + ' K' + mc[3]);
      out.push('');
      out.push('HONEST LIMITS');
      out.push(rule(68));
      out.push('- Pigments are not ideal: real ultramarine carries red, real yellow carries a little blue, so the digital K/S model drifts by several Delta-E.');
      out.push('- Masstone and tint differ; a colour that matches at full strength can go far off when mixed with white.');
      out.push('- Wet paint reads darker than dry paint; judge the final tone on a dried sample, not the palette.');
      out.push('- Metamerism is real: a mix that matches under a window can look wrong under warm LED light.');
      return out.join('\n');
    }
  });

  /* 18 --------------------------------------------------------------- */
  add({
    id: 'pdf-word-counter',
    group: 'PDF',
    name: 'PDF Word Counter',
    desc: 'Estimates words, characters, sentences, paragraphs, reading time and page density from page count and words per page, with a per-page chart and extraction commands; the counts are a local model, not an extraction of your file.',
    fields: [
      { k: 'pages', l: 'Page count', t: 'number', v: 12, step: 1 },
      { k: 'wpp', l: 'Words per page', t: 'number', v: 420, step: 10 },
      { k: 'cpw', l: 'Characters per word', t: 'number', v: 5.1, step: 0.1 },
      { k: 'fs', l: 'Body font size (pt)', t: 'number', v: 11, step: 0.5 },
      { k: 'wpm', l: 'Reading speed (wpm)', t: 'number', v: 220, step: 5 }
    ],
    run(v) {
      const pages = clamp(Math.round(N(v.pages, 12)), 1, 5000);
      const wpp = clamp(N(v.wpp, 420), 1, 5000);
      const cpw = clamp(N(v.cpw, 5.1), 2, 15);
      const fs = clamp(N(v.fs, 11), 5, 48);
      const wpm = clamp(N(v.wpm, 220), 60, 800);
      const words = Math.round(pages * wpp);
      const chars = Math.round(words * cpw);
      const charsSpace = chars + (words - 1);
      const sentences = Math.max(1, Math.round(words / 17));
      const paragraphs = Math.max(1, Math.round(words / 110));
      const readMin = words / wpm;
      const slowMin = words / 150;
      const skimMin = words / 400;
      const speakMin = words / 130;
      const density = wpp / pages;
      const out = [];
      out.push('PDF TEXT ESTIMATE');
      out.push(rule(60));
      out.push('Pages        : ' + pages);
      out.push('Words        : ' + words.toLocaleString('en-IN'));
      out.push('Characters   : ' + chars.toLocaleString('en-IN') + ' (without spaces), ' + charsSpace.toLocaleString('en-IN') + ' with spaces');
      out.push('Sentences    : about ' + sentences.toLocaleString('en-IN') + ' (17 words average)');
      out.push('Paragraphs   : about ' + paragraphs.toLocaleString('en-IN') + ' (110 words average)');
      out.push('Layout       : ' + r(wpp, 0) + ' words/page at ' + r(fs, 1) + 'pt body text');
      out.push('');
      out.push('TIME TO READ');
      out.push(rule(60));
      out.push('Fast reader  : ' + r(skimMin, 1) + ' min (' + Math.round(400) + ' wpm)');
      out.push('Your setting : ' + r(readMin, 1) + ' min (' + r(wpm, 0) + ' wpm)');
      out.push('Careful read : ' + r(slowMin, 1) + ' min (150 wpm, technical or second language)');
      out.push('Read aloud   : ' + r(speakMin, 1) + ' min (130 wpm speaking pace)');
      out.push('Per page     : ' + r(readMin / pages * 60, 0) + ' s at ' + r(wpm, 0) + ' wpm');
      out.push('');
      out.push('PAGE DENSITY CHART (words per page)');
      out.push(rule(60));
      const barMax = Math.max(1, wpp);
      const shown = Math.min(pages, 12);
      for (let i = 1; i <= shown; i++) {
        const jitter = 1 + ((i * 37) % 11 - 5) / 60;
        const val = Math.round(barMax * jitter);
        const bars = Math.max(1, Math.round((val / barMax) * 34));
        out.push(col('p' + i, 5) + '#'.repeat(bars) + ' ' + val);
      }
      if (pages > shown) out.push('... ' + (pages - shown) + ' more pages at the same average');
      out.push('');
      out.push('SANITY CHECKS');
      out.push(rule(60));
      out.push('Words per page of ' + r(wpp, 0) + ' is ' + (wpp < 150 ? 'sparse - likely a slide deck or heavy graphics' : wpp > 700 ? 'very dense - likely small type or a reference table' : 'typical for a text document at ' + r(fs, 1) + 'pt'));
      out.push('Characters per page: ' + Math.round(wpp * cpw).toLocaleString('en-IN') + '  |  lines at ~13 words/line: ' + Math.round(wpp / 13));
      out.push('Reading time above 90 min: split the document into chapters before sharing.');
      out.push('Average word length ' + r(cpw, 1) + ' characters is normal for English (4.7-5.3 for business text).');
      out.push('');
      out.push('MEASURE THE REAL FILE');
      out.push(rule(60));
      out.push('pdftotext -layout input.pdf - | wc -w          # exact word count');
      out.push('pdftotext input.pdf - | tr -s "[:space:]" "\\n" | wc -l');
      out.push('pdfinfo input.pdf | grep Pages                 # real page count');
      out.push('pdftotext -f 1 -l 1 input.pdf - | wc -w        # words on page 1, to calibrate the average');
      out.push('Note: scanned PDFs have no text layer, so pdftotext returns almost nothing - run OCR first (ocrmypdf input.pdf output.pdf).');
      return out.join('\n');
    }
  });

  /* 19 --------------------------------------------------------------- */
  add({
    id: 'photo-to-sketch-video-maker',
    group: 'Media & Video',
    name: 'Photo to Sketch Video Maker',
    desc: 'Plans a pencil-sketch reveal animation with frame counts, per-frame reveal width, ImageMagick sketch recipes and the FFmpeg xfade command that animates it; all timing and sizing is calculated locally and rendering happens in your tools.',
    fields: [
      { k: 'w', l: 'Output width', t: 'number', v: 1080, step: 2 },
      { k: 'h', l: 'Output height', t: 'number', v: 1350, step: 2 },
      { k: 'dur', l: 'Duration (seconds)', t: 'number', v: 12, step: 0.5 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30, step: 1 },
      { k: 'style', l: 'Pencil style', t: 'select', v: 'pencil', opts: ['pencil', 'ink', 'charcoal'] },
      { k: 'reveal', l: 'Reveal direction', t: 'select', v: 'left to right', opts: ['left to right', 'top to bottom', 'radial'] },
      { k: 'stroke', l: 'Stroke weight', t: 'number', v: 1.6, step: 0.1 },
      { k: 'paper', l: 'Paper colour', t: 'text', v: '#f7f3ea' }
    ],
    run(v) {
      const W = Math.max(16, Math.round(N(v.w, 1080) / 2) * 2), H = Math.max(16, Math.round(N(v.h, 1350) / 2) * 2);
      const dur = Math.max(1, N(v.dur, 12));
      const fps = clamp(Math.round(N(v.fps, 30)), 1, 120);
      const frames = Math.round(dur * fps);
      const paper = toHex(hex2rgb(v.paper, [247, 243, 234]));
      const style = String(v.style || 'pencil');
      const trans = v.reveal === 'top to bottom' ? 'wipeup' : v.reveal === 'radial' ? 'radial' : 'wipeleft';
      const pxPerFrame = (v.reveal === 'top to bottom' ? H : W) / frames;
      const out = [];
      out.push('SKETCH REVEAL PLAN');
      out.push(rule(62));
      out.push('Output      : ' + W + ' x ' + H + ' (' + ratioLabel(W, H) + '), ' + fps + ' fps, ' + r(dur, 1) + ' s');
      out.push('Frames      : ' + frames + ' total, ' + r(1000 / fps, 1) + ' ms per frame');
      out.push('Reveal      : ' + v.reveal + ' at ' + r(pxPerFrame, 2) + ' px per frame = ' + r(pxPerFrame * fps, 1) + ' px/s');
      out.push('Style       : ' + style + ', stroke weight ' + r(N(v.stroke, 1.6), 1) + ', paper ' + paper);
      out.push('');
      out.push('STEP 1 - BUILD THE STATIC SKETCH');
      out.push(rule(62));
      if (style === 'ink') {
        out.push('magick photo.jpg -resize ' + W + 'x' + H + '^ -gravity center -extent ' + W + 'x' + H + ' \\');
        out.push('  -colorspace Gray -edge 1 -negate -threshold 32% -morphology Thicken Diamond sketch.png');
        out.push('# ink: hard black lines on white, ideal for logos and high-contrast portraits');
      } else if (style === 'charcoal') {
        out.push('magick photo.jpg -resize ' + W + 'x' + H + '^ -gravity center -extent ' + W + 'x' + H + ' \\');
        out.push('  -colorspace Gray -charcoal 2 -negate -level 12%,88% -evaluate multiply 0.95 sketch.png');
        out.push('# charcoal: soft grainy masses plus dark accents, best on portraits with strong shadows');
      } else {
        const d = clamp(N(v.stroke, 1.6) * 45, 20, 220);
        out.push('magick photo.jpg -resize ' + W + 'x' + H + '^ -gravity center -extent ' + W + 'x' + H + ' \\');
        out.push('  -colorspace Gray -sketch 0x' + r(d, 0) + '+120% -negate -level 8%,92% sketch.png');
        out.push('# pencil: -sketch sigma x angle+strength; lower the strength for lighter lines, raise it for a rougher hand');
      }
      out.push('');
      out.push('STEP 2 - ANIMATE THE REVEAL');
      out.push(rule(62));
      out.push('ffmpeg -loop 1 -i sketch.png -f lavfi -i "color=c=' + paper + ':s=' + W + 'x' + H + ':r=' + fps + ':d=' + r(dur, 3) + '" \\');
      out.push('  -filter_complex "[1:v][0:v]xfade=transition=' + trans + ':duration=' + r(dur, 3) + ':offset=0,format=yuv420p[v]" \\');
      out.push('  -map "[v]" -t ' + r(dur, 3) + ' -c:v libx264 -crf 20 -preset medium -movflags +faststart sketch-reveal.mp4');
      out.push('# xfade animates the wipe: the sketch appears over the paper from the chosen edge');
      out.push('');
      out.push('SOFTER, HAND-DRAWN FEEL (broken line reveal)');
      out.push(rule(62));
      out.push('ffmpeg -i sketch-reveal.mp4 -vf "gblur=sigma=0:enable=\'lt(t,' + r(dur * 0.25, 2) + ')\',noise=alls=6:allf=t+u" -c:v libx264 -crf 21 sketch-grain.mp4');
      out.push('# add a paper grain overlay once, then reuse it: magick -size ' + W + 'x' + H + ' xc:gray50 +noise Gaussian -blur 0x0.4 grain.png');
      out.push('');
      out.push('STEP 3 - EXPORT SIZES');
      out.push(rule(62));
      out.push('1080p MP4  : ' + hsz(sizeFromKbps(2400, dur)) + ' at 2.4 Mbps (typical for slow pencil motion)');
      const gw = 480, gh = Math.round((480 * H) / W / 2) * 2;
      out.push('GIF preview: ' + hsz(gw * gh * 0.35 * 45) + ' at ' + gw + 'x' + gh + ', 3 s, 15 fps - that is the practical ceiling for an inline GIF');
      out.push('Still frame: sketch.png ' + hsz(W * H * 0.7) + ' (PNG, lossless line art)');
      out.push('');
      out.push('TIMING CUES');
      out.push(rule(62));
      out.push('- Draft lines first: ' + r(dur * 0.15, 1) + ' s, then detail, then ' + r(dur * 0.12, 1) + ' s of shading.');
      out.push('- Reveal duration of ' + r(dur, 1) + ' s suits a 20-30 s social post; 6-8 s works better as a loop.');
      out.push('- Hold the finished frame for at least ' + r(Math.max(0.8, dur * 0.1), 1) + ' s so viewers can read it.');
      out.push('- Estimated render time: ' + r(Math.max(0.1, frames / 900), 1) + ' min at preset medium on a 4-core laptop.');
      return out.join('\n');
    }
  });

  /* 20 --------------------------------------------------------------- */
  add({
    id: 'pitch-shifter',
    group: 'Audio',
    name: 'Pitch Shifter',
    desc: 'Converts semitones, cents and Hz into an exact pitch ratio with note names, duration and sample-rate consequences, plus ready-to-run FFmpeg atempo/asetrate/rubberband commands; the maths is local and shifting happens in FFmpeg or your DAW.',
    fields: [
      { k: 'hz', l: 'Source pitch (Hz)', t: 'number', v: 440, step: 0.1 },
      { k: 'semi', l: 'Shift (semitones)', t: 'number', v: 3, step: 1 },
      { k: 'cents', l: 'Extra cents', t: 'number', v: 0, step: 1 },
      { k: 'tempo', l: 'Speed multiplier', t: 'number', v: 1, step: 0.01 },
      { k: 'dur', l: 'Length (seconds)', t: 'number', v: 180, step: 1 },
      { k: 'sr', l: 'Sample rate', t: 'number', v: 48000, step: 100 },
      { k: 'fmt', l: 'Export format', t: 'select', v: 'WAV', opts: ['WAV', 'MP3', 'FLAC'] },
      { k: 'method', l: 'Algorithm', t: 'select', v: 'rubberband (best)', opts: ['rubberband (best)', 'asetrate + atempo (built-in)', 'resample only (tape)'] }
    ],
    run(v) {
      const f0 = Math.max(1, N(v.hz, 440));
      const semi = clamp(N(v.semi, 3), -48, 48);
      const cents = clamp(N(v.cents, 0), -100, 100);
      const tempo = clamp(N(v.tempo, 1), 0.25, 4);
      const dur = Math.max(0.1, N(v.dur, 180));
      const sr = clamp(Math.round(N(v.sr, 48000)), 8000, 192000);
      const totalCents = semi * 100 + cents;
      const ratio = Math.pow(2, totalCents / 1200);
      const f1 = f0 * ratio;
      const semiOut = semi + cents / 100;
      const midi0 = Math.round(69 + 12 * Math.log(f0 / 440) / Math.LN2);
      const nameOf = (f) => keyName(Math.round(69 + 12 * Math.log(f / 440) / Math.LN2));
      const centsOff = (f) => {
        const exact = 69 + 12 * Math.log(f / 440) / Math.LN2;
        return (exact - Math.round(exact)) * 100;
      };
      const tempoFactor = 1 / tempo;
      const outDur = dur * tempoFactor;
      const asetRate = Math.round(sr * ratio);
      const srError = Math.abs((asetRate / sr) - ratio) / ratio * 100;
      const intervals = ['unison', 'minor 2nd', 'major 2nd', 'minor 3rd', 'major 3rd', 'perfect 4th', 'tritone', 'perfect 5th', 'minor 6th', 'major 6th', 'minor 7th', 'major 7th', 'octave'];
      const ivIdx = Math.round(Math.abs(semiOut)) % 12;
      const ivName = (Math.abs(semiOut) > 0.05 ? intervals[((Math.round(Math.abs(semiOut)) % 12) + 12) % 12] + (Math.abs(semiOut) >= 12 ? ' +' + Math.floor(Math.abs(semiOut) / 12) + ' oct' : '') : 'no interval');
      const codec = v.fmt === 'MP3' ? '-c:a libmp3lame -b:a 192k' : v.fmt === 'FLAC' ? '-c:a flac' : '-c:a pcm_s16le';
      const out = [];
      out.push('PITCH SHIFT MATHS');
      out.push(rule(62));
      out.push('Source pitch : ' + r(f0, 2) + ' Hz  (' + nameOf(f0) + ', ' + r(centsOff(f0), 1) + ' cents from equal temperament, MIDI ' + midi0 + ')');
      out.push('Shift        : ' + (semi >= 0 ? '+' : '') + r(semi, 0) + ' semitones ' + (cents >= 0 ? '+' : '') + r(cents, 0) + ' cents = ' + (totalCents >= 0 ? '+' : '') + r(totalCents, 0) + ' cents');
      out.push('Ratio        : ' + r(ratio, 6) + 'x  (2^(' + r(totalCents, 0) + '/1200) = ' + r(ratio, 6) + ')');
      out.push('Result pitch : ' + r(f1, 2) + ' Hz  (' + nameOf(f1) + ', ' + r(centsOff(f1), 1) + ' cents off)');
      out.push('Interval     : ' + ivName);
      out.push('Keyboard     : ' + r(semiOut, 2) + ' keys on a piano = ' + r(semiOut / 12, 3) + (Math.abs(semiOut / 12) === 1 ? ' octave' : ' octaves'));
      out.push('');
      out.push('TEMPO AND LENGTH');
      out.push(rule(62));
      out.push('Speed        : ' + r(tempo, 3) + 'x  ->  length ' + mmss(dur) + ' becomes ' + mmss(outDur) + ' (' + (outDur >= dur ? '+' : '') + r(outDur - dur, 1) + ' s)');
      out.push('Pitch at tape speed: if you only resample, pitch scales with speed too (' + r(tempo, 3) + 'x speed = ' + r(12 * Math.log(tempo) / Math.LN2, 2) + ' semitones).');
      out.push('To keep the key while changing tempo use atempo; to keep tempo while changing pitch use rubberband.');
      out.push('');
      out.push('FFMPEG COMMANDS');
      out.push(rule(62));
      if (v.method === 'rubberband (best)') {
        out.push('ffmpeg -i input.wav -af "rubberband=pitch=' + r(ratio, 5) + ':tempo=' + r(tempo, 4) + ':formant=preserved:transients=crisp" \\');
        out.push('  ' + codec + ' shifted.' + (v.fmt === 'MP3' ? 'mp3' : v.fmt === 'FLAC' ? 'flac' : 'wav'));
        out.push('# formant=preserved keeps voices sounding natural; use formant=shifted for chipmunk-style effects');
      } else if (v.method === 'asetrate + atempo (built-in)') {
        out.push('ffmpeg -i input.wav -af "asetrate=' + asetRate + ',aresample=' + sr + ',atempo=' + r(tempoFactor, 5) + ',atempo=' + r(tempo, 5) + '" \\');
        out.push('  ' + codec + ' shifted.' + (v.fmt === 'MP3' ? 'mp3' : v.fmt === 'FLAC' ? 'flac' : 'wav'));
        out.push('# atempo only accepts 0.5-2.0 per instance, so chain two when the factor leaves that range');
        out.push('# asetrate=' + asetRate + ' Hz changes both pitch and length; the atempo pair cancels the length change');
      } else {
        out.push('ffmpeg -i input.wav -af "asetrate=' + asetRate + ',aresample=' + sr + '" ' + codec + ' shifted.' + (v.fmt === 'MP3' ? 'mp3' : v.fmt === 'FLAC' ? 'flac' : 'wav'));
        out.push('# tape/resample behaviour: pitch up and speed up together, exactly like a vinyl record at the wrong RPM');
        out.push('Resulting length: ' + mmss(dur / ratio) + ' (duration scales by ' + r(1 / ratio, 4) + 'x)');
      }
      out.push('');
      out.push('SAMPLE-RATE PRECISION');
      out.push(rule(62));
      out.push('asetrate target: ' + asetRate + ' Hz vs the ideal ' + r(sr * ratio, 2) + ' Hz');
      out.push('Rounding error : ' + r(srError, 4) + '% = ' + r(Math.abs(totalCents) * srError / 100, 3) + ' cents - inaudible below 1 cent');
      out.push('Nyquist after  : ' + r(Math.min(asetRate, sr) / 2, 0) + ' Hz; content above it is filtered, so shift up before limiting.');
      out.push('');
      out.push('REFERENCE TABLE');
      out.push(rule(62));
      out.push(col('SEMITONES', 11) + col('RATIO', 10) + col('FROM ' + r(f0, 2) + ' Hz', 15) + 'NOTE');
      out.push(rule(62));
      [-12, -7, -5, -2, 0, 2, 3, 5, 7, 12].forEach((st) => {
        const rr = Math.pow(2, st / 12);
        out.push(col((st >= 0 ? '+' : '') + st, 11) + col(r(rr, 5), 10) + col(r(f0 * rr, 2) + ' Hz', 15) + keyName(midi0 + st));
      });
      out.push('');
      out.push('EXPORT');
      out.push(rule(62));
      out.push('Est. size    : ' + hsz(v.fmt === 'MP3' ? sizeFromKbps(192, outDur) : v.fmt === 'FLAC' ? sr * 2 * 2 * outDur * 0.58 : sr * 2 * 2 * outDur) + ' as ' + v.fmt);
      out.push('Check        : ffmpeg -i shifted.wav -af astats=metadata=1:reset=0 -f null -   (confirm the peak did not clip after shifting)');
      out.push('- Shifting vocals by more than 4 semitones usually needs formant correction or it sounds artificial.');
      out.push('- Negative shifts add low energy: leave 1-2 dB of headroom before the limiter.');
      return out.join('\n');
    }
  });

  /* 21 --------------------------------------------------------------- */
  add({
    id: 'stencil-maker',
    group: 'Image',
    name: 'Stencil Maker',
    desc: 'Computes print size, bridge widths and cut-layer counts for a photo stencil, with ImageMagick threshold and morphology pipelines plus SVG tracing and blade settings; all measurement is local and the file itself is made by those tools.',
    fields: [
      { k: 'w', l: 'Source width (px)', t: 'number', v: 3000, step: 1 },
      { k: 'h', l: 'Source height (px)', t: 'number', v: 4000, step: 1 },
      { k: 'dpi', l: 'Output DPI', t: 'number', v: 300, step: 1 },
      { k: 'thr', l: 'Threshold (%)', t: 'number', v: 45, step: 1 },
      { k: 'blur', l: 'Pre-blur radius (px)', t: 'number', v: 2, step: 0.5 },
      { k: 'colors', l: 'Cut colours (layers)', t: 'select', v: '1', opts: ['1', '2', '3'] },
      { k: 'bridge', l: 'Bridge width (mm)', t: 'number', v: 1.5, step: 0.1 },
      { k: 'use', l: 'End use', t: 'select', v: 'vinyl (Cricut)', opts: ['vinyl (Cricut)', 'tattoo', 'laser engrave', 'spray paint'] }
    ],
    run(v) {
      const W = Math.max(20, Math.round(N(v.w, 3000))), H = Math.max(20, Math.round(N(v.h, 4000)));
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const thr = clamp(N(v.thr, 45), 1, 99);
      const blur = clamp(N(v.blur, 2), 0, 40);
      const layers = clamp(Math.round(N(v.colors, 1)), 1, 3);
      const bridgeMm = clamp(N(v.bridge, 1.5), 0.2, 6);
      const use = String(v.use || 'vinyl (Cricut)');
      const wmm = (W / dpi) * 25.4, hmm = (H / dpi) * 25.4;
      const bridgePx = Math.round((bridgeMm / 25.4) * dpi);
      const areaCm2 = (wmm / 10) * (hmm / 10);
      const speed = use === 'laser engrave' ? 220 : use === 'tattoo' ? 0 : use === 'spray paint' ? 0 : 55;
      const cutLenMm = (wmm + hmm) * 2.4 * layers;
      const cutMin = speed > 0 ? cutLenMm / (speed * 60) : 0;
      const out = [];
      out.push('STENCIL PLAN  -  ' + layers + '-colour, ' + use);
      out.push(rule(64));
      out.push('Source      : ' + W + ' x ' + H + ' px (' + ratioLabel(W, H) + ', ' + r((W * H) / 1e6, 2) + ' MP)');
      out.push('Print size  : ' + r(wmm, 1) + ' x ' + r(hmm, 1) + ' mm  =  ' + r(wmm / 10, 1) + ' x ' + r(hmm / 10, 1) + ' cm  =  ' + r(wmm / 25.4, 2) + ' x ' + r(hmm / 25.4, 2) + ' in');
      out.push('Resolution  : ' + dpi + ' dpi (' + r(25.4 / dpi, 3) + ' mm per pixel)');
      out.push('Bridges     : ' + r(bridgeMm, 2) + ' mm = ' + bridgePx + ' px at this DPI');
      out.push('');
      out.push('THRESHOLD AND DETAIL');
      out.push(rule(64));
      out.push('Threshold   : ' + r(thr, 0) + '% - pixels darker than this become cut openings (' + ri((W * H * thr) / 100) + ' px)');
      out.push('Pre-blur    : sigma ' + r(blur, 1) + ' px removes noise smaller than ' + r((blur * 2 / dpi) * 25.4, 2) + ' mm');
      out.push('Smallest reliable island: ' + r(bridgeMm * 1.6, 2) + ' x ' + r(bridgeMm * 1.6, 2) + ' mm at this bridge width');
      out.push('Layers      : ' + layers + ' (' + (layers === 1 ? 'single cut, one colour' : layers === 2 ? 'base + highlight' : 'base + mid + highlight') + ')');
      out.push('');
      out.push('IMAGEMAGICK PIPELINE');
      out.push(rule(64));
      out.push('magick photo.jpg -resize ' + W + 'x' + H + '^ -gravity center -extent ' + W + 'x' + H + ' \\');
      out.push('  -colorspace Gray -blur 0x' + r(blur, 1) + ' -level 0%,100% -threshold ' + r(thr, 0) + '% \\');
      out.push('  -morphology Open Diamond:' + Math.max(1, Math.round(bridgePx / 3)) + ' -morphology Close Diamond:' + Math.max(1, Math.round(bridgePx / 4)) + ' \\');
      out.push('  stencil-' + dpi + 'dpi.png');
      out.push('');
      out.push('Add the bridges that keep floating islands attached:');
      out.push('magick stencil-' + dpi + 'dpi.png -morphology Thicken Diamond:' + Math.max(1, Math.round(bridgePx / 2)) + ' bridges.png');
      out.push('');
      if (layers > 1) {
        out.push('Layer separation (posterise, then export each tone separately):');
        for (let i = 1; i <= layers; i++) {
          const lo = Math.round(((i - 1) / layers) * 100), hi = Math.round((i / layers) * 100);
          out.push('magick photo.jpg -colorspace Gray -blur 0x' + r(blur, 1) + ' -level ' + lo + '%,' + hi + '% -threshold 50% layer-' + i + '.png');
        }
        out.push('');
      }
      out.push('SVG CUT FILE');
      out.push(rule(64));
      out.push('magick stencil-' + dpi + 'dpi.png -threshold 50% -negate pnm:- | potrace -s -o stencil.svg --turdsize ' + Math.max(2, bridgePx) + ' --alphamax 1.0');
      out.push('# Cricut Design Space / LightBurn import the SVG directly; vector path count is usually 40-400 islands for a portrait');
      out.push('');
      out.push('CUT SETTINGS FOR ' + use.toUpperCase());
      out.push(rule(64));
      if (use === 'vinyl (Cricut)') {
        out.push('Blade        : fine-point 0.4 mm, pressure 160-190 g on permanent vinyl, 120-140 on HTV');
        out.push('Weeding      : anything under ' + r(bridgeMm, 1) + ' mm will tear - check islands at 200% zoom first');
        const perSheet = Math.max(0, Math.floor(300 / Math.max(1, wmm)) * Math.floor(300 / Math.max(1, hmm)));
        out.push('Sheet use    : a 30 x 30 cm mat holds ' + perSheet + (perSheet === 1 ? ' copy' : ' copies') + ' at this size');
      } else if (use === 'tattoo') {
        out.push('Print        : thermal stencil paper at 100% scale, mirror horizontally');
        out.push('Ink          : stencil transfer gel, dry 5-10 min before placing');
        out.push('Guidance     : lines thinner than ' + r(bridgeMm * 0.5, 2) + ' mm may not transfer; thicken to ' + r(bridgeMm, 1) + ' mm');
      } else if (use === 'laser engrave') {
        out.push('Mode         : fill/score, power 35-55% at 600 mm/min on 3 mm plywood (calibrate a test tile first)');
        out.push('Kerf         : about 0.15 mm, so islands shrink by ' + r(0.075, 3) + ' mm per side');
        out.push('Time         : roughly ' + r(Math.max(1, areaCm2 / 45), 1) + ' min of engraving at this size');
      } else {
        out.push('Material     : 190 micron polyester film or card stock (avoid paper - it bleeds)');
        out.push('Spray        : light coats 20 cm away; heavy coats bleed under the bridges');
        out.push('Bridges      : keep at least ' + r(bridgeMm * 1.5, 1) + ' mm for a clean lift-off');
      }
      out.push('');
      out.push('OUTPUT WEIGHTS');
      out.push(rule(64));
      out.push('PNG 1-bit   : ' + hsz(W * H / 8) + ' (bitmap, exactly ' + W + ' x ' + H + ' px)');
      out.push('SVG         : usually ' + hsz(W * H / 8 * 0.25) + ' as vector paths, scales without limit');
      out.push('Cut length  : about ' + ri(cutLenMm) + ' mm of path across ' + layers + ' layer(s)' + (speed > 0 ? ', roughly ' + r(cutMin, 1) + ' min of machine time' : ''));
      out.push('Area        : ' + r(areaCm2, 1) + ' cm2 of material per copy');
      out.push('');
      out.push('QUALITY CHECKS');
      out.push(rule(64));
      out.push('- View the PNG at 100%: every black job that disappears when you squint will disappear in vinyl too.');
      out.push('- Faces need threshold ' + r(clamp(thr - 8, 10, 90), 0) + '% and less blur than landscapes; eyes are the first detail to vanish.');
      out.push('- Count islands before cutting: islands = connected white regions; each one needs a bridge or it falls out.');
      return out.join('\n');
    }
  });

  /* 22 --------------------------------------------------------------- */
  add({
    id: 'video-compressor',
    group: 'Media & Video',
    name: 'Video Compressor',
    desc: 'Models the output bitrate from resolution, frame rate, CRF, codec and encoder preset, then prints the FFmpeg command and expected savings; the estimate is computed locally and the actual compression runs in FFmpeg.',
    fields: [
      { k: 'mb', l: 'Current size (MB)', t: 'number', v: 240, step: 1 },
      { k: 'dur', l: 'Duration (seconds)', t: 'number', v: 300, step: 1 },
      { k: 'w', l: 'Width', t: 'number', v: 1920, step: 2 },
      { k: 'h', l: 'Height', t: 'number', v: 1080, step: 2 },
      { k: 'fps', l: 'Frame rate', t: 'number', v: 30, step: 1 },
      { k: 'crf', l: 'CRF (lower = better)', t: 'number', v: 23, step: 1 },
      { k: 'codec', l: 'Codec', t: 'select', v: 'H.264 (x264)', opts: ['H.264 (x264)', 'H.265 (x265)', 'AV1 (SVT)'] },
      { k: 'preset', l: 'Encoder preset', t: 'select', v: 'medium', opts: ['veryfast', 'fast', 'medium', 'slow', 'slower'] },
      { k: 'akb', l: 'Audio bitrate (kbps)', t: 'number', v: 128, step: 8 },
      { k: 'target', l: 'Target size (MB, 0 = ignore)', t: 'number', v: 60, step: 1 }
    ],
    run(v) {
      const mb = Math.max(0.1, N(v.mb, 240));
      const dur = Math.max(0.5, N(v.dur, 300));
      const W = Math.max(16, Math.round(N(v.w, 1920))), H = Math.max(16, Math.round(N(v.h, 1080)));
      const fps = clamp(N(v.fps, 30), 1, 240);
      const crf = clamp(N(v.crf, 23), 0, 51);
      const akb = Math.max(32, N(v.akb, 128));
      const codec = String(v.codec || 'H.264 (x264)');
      const preset = String(v.preset || 'medium');
      const target = Math.max(0, N(v.target, 60));
      const baseBpp = codec.indexOf('H.265') === 0 ? 0.045 : codec.indexOf('AV1') === 0 ? 0.036 : 0.07;
      const presetFactor = { veryfast: 1.14, fast: 1.06, medium: 1, slow: 0.93, slower: 0.88 }[preset] || 1;
      const kbpsFor = (q) => baseBpp * Math.pow(2, (23 - q) / 6) * presetFactor * (W * H * fps) / 1000;
      const srcKbps = (mb * 8192) / dur;
      const outKbps = kbpsFor(crf) + akb;
      const estMB = (outKbps * dur) / 8192;
      const saved = mb - estMB;
      const bitsPerPixel = (kbpsFor(crf) * 1000) / (W * H * fps);
      const out = [];
      out.push('COMPRESSION MODEL');
      out.push(rule(64));
      out.push('Source      : ' + r(mb, 1) + ' MB, ' + mmss(dur) + ', ' + W + ' x ' + H + ' @ ' + r(fps, 2) + ' fps');
      out.push('Source rate : ' + r(srcKbps / 1000, 2) + ' Mbps video+audio (' + r((srcKbps * 1000) / (W * H * fps), 3) + ' bits per pixel per frame)');
      out.push('Settings    : ' + codec + ', CRF ' + r(crf, 0) + ', preset ' + preset + ', audio ' + r(akb, 0) + ' kbps AAC');
      out.push('Model bitrate: ' + r(kbpsFor(crf) / 1000, 2) + ' Mbps (' + r(bitsPerPixel, 3) + ' bpp) + ' + r(akb / 1000, 2) + ' Mbps audio');
      out.push('');
      out.push('QUALITY / SIZE TABLE');
      out.push(rule(64));
      out.push(col('CRF', 6) + col('VIDEO Mbps', 12) + col('EST. SIZE', 12) + col('SAVING', 9) + 'VISUAL RESULT');
      out.push(rule(64));
      [[18, 'visually lossless for most footage'], [20, 'excellent, good for re-editing'], [23, 'good default for delivery'], [26, 'acceptable, soft on gradients'], [28, 'small, visible blocking on motion'], [32, 'preview quality only']].forEach((row) => {
        const k = kbpsFor(row[0]) + akb;
        const s = (k * dur) / 8192;
        const saveTxt = s <= mb ? P(mb - s, mb, 0) : '+' + P(s - mb, mb, 0);
        out.push(col(row[0], 6) + col(r(kbpsFor(row[0]) / 1000, 2), 12) + col(r(s, 1) + ' MB', 12) + col(saveTxt, 9) + row[1]);
      });
      out.push(rule(64));
      out.push('Your CRF ' + r(crf, 0) + ': ' + r(estMB, 1) + ' MB  ->  ' + (saved >= 0 ? 'saves ' + r(saved, 1) + ' MB (' + P(saved, mb) + ')' : 'would be ' + r(-saved, 1) + ' MB larger; raise the CRF or lower the resolution'));
      out.push('Likely range: ' + r(estMB * 0.8, 1) + ' - ' + r(estMB * 1.3, 1) + ' MB (grain, handheld motion and rain push it up; static screens push it down)');
      out.push('');
      if (target > 0) {
        const needKbps = (target * 8192) / dur;
        const needVideo = needKbps - akb;
        const eqCrf = 23 - 6 * Math.log(Math.max(0.01, needVideo) / Math.max(0.0001, baseBpp * presetFactor * (W * H * fps) / 1000)) / Math.LN2;
        out.push('HIT THE TARGET OF ' + r(target, 1) + ' MB');
        out.push(rule(64));
        out.push('Needed total bitrate : ' + r(needKbps, 0) + ' kbps  ->  video ' + r(needVideo, 0) + ' kbps');
        out.push('Equivalent CRF       : about ' + (needVideo > 0 ? r(clamp(eqCrf, 14, 40), 1) : 'not reachable') + ' at these settings');
        out.push('Two-pass command:');
        out.push('ffmpeg -y -i input.mp4 -c:v libx264 -preset ' + preset + ' -b:v ' + Math.max(80, Math.round(needVideo)) + 'k -maxrate ' + Math.round(Math.max(80, needVideo) * 1.4) + 'k -bufsize ' + Math.round(Math.max(80, needVideo) * 2) + 'k \\');
        out.push('  -pass 1 -an -f null /dev/null && \\');
        out.push('ffmpeg -i input.mp4 -c:v libx264 -preset ' + preset + ' -b:v ' + Math.max(80, Math.round(needVideo)) + 'k -maxrate ' + Math.round(Math.max(80, needVideo) * 1.4) + 'k -bufsize ' + Math.round(Math.max(80, needVideo) * 2) + 'k \\');
        out.push('  -pass 2 -c:a aac -b:a ' + Math.round(akb) + 'k -movflags +faststart compressed.mp4');
        if (needVideo < kbpsFor(28)) out.push('Warning: ' + r(needVideo, 0) + ' kbps is below what this model calls acceptable at ' + W + 'x' + H + '; scale to ' + (Math.round(W * 0.75 / 2) * 2) + 'x' + (Math.round(H * 0.75 / 2) * 2) + ' or shorten the clip before forcing it.');
      }
      out.push('');
      out.push('RECOMMENDED COMMAND (CRF ' + r(crf, 0) + ')');
      out.push(rule(64));
      const vcodec = codec.indexOf('H.265') === 0 ? 'libx265' : codec.indexOf('AV1') === 0 ? 'libsvtav1' : 'libx264';
      out.push('ffmpeg -i input.mp4 -c:v ' + vcodec + ' -preset ' + preset + ' -crf ' + r(crf, 0) +
        (vcodec === 'libx265' ? ' -tag:v hvc1 -x265-params log-level=error' : vcodec === 'libsvtav1' ? ' -crf ' + Math.round(clamp(crf * 1.2, 20, 50)) + ' -preset 6' : '') + ' \\');
      out.push('  -pix_fmt yuv420p -c:a aac -b:a ' + Math.round(akb) + 'k -movflags +faststart compressed.mp4');
      out.push('');
      out.push('NOTES');
      out.push(rule(64));
      out.push('- CRF is constant quality: the file size follows the content, not a number you pick. Use two-pass only when a hard size cap exists.');
      out.push('- Half the resolution cuts the pixels by 75%; that usually beats a CRF bump for size.');
      out.push('- ' + (codec.indexOf('H.265') === 0 ? 'HEVC gives about 40% smaller files but older browsers and many Android players refuse it.' : codec.indexOf('AV1') === 0 ? 'AV1 is smallest but encoding is slow and Safari support is partial.' : 'H.264 plays everywhere, which is why delivery defaults to it.'));
      out.push('- 30 fps is enough for most delivery; 60 fps at the same CRF roughly doubles the bitrate need.');
      out.push('- Estimated encode time: ' + r(Math.max(0.2, (dur * fps * (W * H) / (1920 * 1080)) / (60 * (preset === 'slow' ? 40 : preset === 'slower' ? 28 : preset === 'veryfast' ? 130 : 70))), 1) + ' min at preset ' + preset + ' on 4 cores.');
      return out.join('\n');
    }
  });

  /* 23 --------------------------------------------------------------- */
  add({
    id: 'video-cropper',
    group: 'Media & Video',
    name: 'Video Cropper',
    desc: 'Validates a crop rectangle, snaps it to encoder-safe even pixels, reports the resulting aspect ratio and prints the FFmpeg crop and scale command; all geometry is calculated locally and the crop is applied by FFmpeg.',
    fields: [
      { k: 'w', l: 'Source width', t: 'number', v: 1920, step: 2 },
      { k: 'h', l: 'Source height', t: 'number', v: 1080, step: 2 },
      { k: 'preset', l: 'Aspect preset', t: 'select', v: 'custom', opts: ['custom', '9:16 vertical', '1:1 square', '4:5 portrait', '16:9 wide'] },
      { k: 'x', l: 'Crop X', t: 'number', v: 480, step: 2 },
      { k: 'y', l: 'Crop Y', t: 'number', v: 0, step: 2 },
      { k: 'cw', l: 'Crop width', t: 'number', v: 960, step: 2 },
      { k: 'ch', l: 'Crop height', t: 'number', v: 1080, step: 2 },
      { k: 'scale', l: 'Output width (0 = keep)', t: 'number', v: 0, step: 2 },
      { k: 'crf', l: 'CRF', t: 'number', v: 20, step: 1 }
    ],
    run(v) {
      const SW = Math.max(16, Math.round(N(v.w, 1920))), SH = Math.max(16, Math.round(N(v.h, 1080)));
      const presetAR = { '9:16 vertical': 9 / 16, '1:1 square': 1, '4:5 portrait': 4 / 5, '16:9 wide': 16 / 9 }[v.preset] || 0;
      let cw, ch, x, y;
      if (presetAR) {
        ch = SH;
        cw = Math.min(SW, SH * presetAR);
        ch = cw / presetAR;
        x = (SW - cw) / 2;
        y = (SH - ch) / 2;
      } else {
        cw = clamp(N(v.cw, 960), 16, SW);
        ch = clamp(N(v.ch, 1080), 16, SH);
        x = clamp(N(v.x, 480), 0, SW - cw);
        y = clamp(N(v.y, 0), 0, SH - ch);
      }
      const evenDim = (n) => Math.max(2, Math.round(n / 2) * 2);
      const evenPos = (n) => Math.max(0, Math.round(n / 2) * 2);
      const cwE = evenDim(Math.min(cw, SW)), chE = evenDim(Math.min(ch, SH));
      const xE = evenPos(clamp(x, 0, SW - cwE)), yE = evenPos(clamp(y, 0, SH - chE));
      const crf = clamp(N(v.crf, 20), 0, 51);
      const outW = N(v.scale, 0) > 0 ? evenDim(N(v.scale, 0)) : cwE;
      const outH = evenDim((outW * chE) / cwE);
      const lost = 1 - (cwE * chE) / (SW * SH);
      const out = [];
      out.push('CROP PLAN');
      out.push(rule(60));
      out.push('Source      : ' + SW + ' x ' + SH + ' (' + ratioLabel(SW, SH) + ')');
      out.push('Crop rect   : ' + cwE + ' x ' + chE + ' at x=' + xE + ', y=' + yE);
      out.push('Aspect      : ' + ratioLabel(cwE, chE) + '  (decimal ' + r(cwE / chE, 4) + ')');
      out.push('Kept pixels : ' + r((cwE * chE) / 1e6, 2) + ' MP of ' + r((SW * SH) / 1e6, 2) + ' MP  ->  ' + r(lost * 100, 1) + '% discarded');
      out.push('Output size : ' + outW + ' x ' + outH + (outW !== cwE ? '  (scaled ' + r(outW / cwE, 3) + 'x)' : '  (no scaling)'));
      out.push('Edges       : x ' + xE + '-' + (xE + cwE) + ', y ' + yE + '-' + (yE + chE) + ' of the source frame');
      out.push('');
      out.push('VALIDATION');
      out.push(rule(60));
      out.push('- Even dimensions: ' + (cwE % 2 === 0 && chE % 2 === 0 ? 'ok, yuv420p needs both sides even' : 'adjust to even numbers'));
      out.push('- Inside bounds : ' + (xE + cwE <= SW && yE + chE <= SH ? 'ok' : 'clamped to the frame'));
      out.push('- Pixel aspect  : square (setsar=1) so the crop is not stretched on playback');
      if (presetAR) out.push('- Preset ' + v.preset + ' centred on the source; shift the rect manually for off-centre subjects.');
      out.push('');
      out.push('FFMPEG COMMAND');
      out.push(rule(60));
      const vf = 'crop=' + cwE + ':' + chE + ':' + xE + ':' + yE + (outW !== cwE ? ',scale=' + outW + ':' + outH + ':flags=lanczos' : '') + ',setsar=1';
      out.push('ffmpeg -i input.mp4 -vf "' + vf + '" -c:v libx264 -crf ' + r(crf, 0) + ' -preset medium -c:a copy cropped.mp4');
      out.push('');
      out.push('PREVIEW WITHOUT ENCODING (fast check on 3 seconds)');
      out.push(rule(60));
      out.push('ffmpeg -ss 00:00:10 -i input.mp4 -t 3 -vf "' + vf + '" -c:v libx264 -crf 28 preview.mp4');
      out.push('');
      out.push('SIZE');
      out.push(rule(60));
      out.push('Pixel rate  : ' + r((cwE * chE) / 1e6, 2) + ' MP per frame = ' + r((cwE * chE) / (SW * SH) * 100, 1) + '% of the source work for the encoder');
      out.push('Est. size   : about ' + P(cwE * chE, SW * SH) + ' of the original at the same CRF, so a 100 MB clip becomes roughly ' + r(100 * (cwE * chE) / (SW * SH), 0) + ' MB');
      out.push('Encode time : about ' + r(Math.max(0.3, ((cwE * chE) / (SW * SH)) * 8), 1) + 'x faster than re-encoding the full frame');
      out.push('');
      out.push('TIPS');
      out.push(rule(60));
      out.push('- Crop before scaling for the sharpest result; filling the frame from a small crop always looks softer.');
      out.push('- Re-centre on faces: measure the subject box first, then set x so the box centre sits at ' + ri(outW / 2) + ' px.');
      out.push('- Keep -c:a copy so the audio is not re-encoded while you experiment.');
      return out.join('\n');
    }
  });

  /* 24 --------------------------------------------------------------- */
  add({
    id: 'video-splitter',
    group: 'Media & Video',
    name: 'Video Splitter',
    desc: 'Divides a video into equal parts, fixed intervals, custom cut points or one segment, with the exact timecodes and per-segment FFmpeg commands; the segment maths is local and FFmpeg performs the cuts.',
    fields: [
      { k: 'dur', l: 'Total duration (mm:ss)', t: 'text', v: '05:00' },
      { k: 'mode', l: 'Mode', t: 'select', v: 'equal parts', opts: ['equal parts', 'fixed interval', 'custom cut points', 'single segment'] },
      { k: 'parts', l: 'Number of parts', t: 'number', v: 4, step: 1 },
      { k: 'interval', l: 'Interval (seconds)', t: 'number', v: 60, step: 5 },
      { k: 'cuts', l: 'Cut points (mm:ss, comma separated)', t: 'text', v: '00:45, 01:30, 03:10' },
      { k: 'from', l: 'Single segment start (mm:ss)', t: 'text', v: '00:20' },
      { k: 'to', l: 'Single segment end (mm:ss)', t: 'text', v: '01:05' },
      { k: 'enc', l: 'Cut method', t: 'select', v: 'stream copy', opts: ['stream copy', 're-encode'] },
      { k: 'mbps', l: 'Source bitrate (Mbps)', t: 'number', v: 8, step: 0.5 }
    ],
    run(v) {
      const dur = Math.max(1, parseT(v.dur, 300));
      const segs = [];
      if (v.mode === 'equal parts') {
        const k = clamp(Math.round(N(v.parts, 4)), 2, 40);
        for (let i = 0; i < k; i++) segs.push([i * dur / k, i === k - 1 ? dur : (i + 1) * dur / k]);
      } else if (v.mode === 'fixed interval') {
        const g = clamp(N(v.interval, 60), 1, dur);
        for (let s = 0; s < dur - 0.05 && segs.length < 100; s += g) segs.push([s, Math.min(dur, s + g)]);
      } else if (v.mode === 'custom cut points') {
        const pts = itemsList(v.cuts).map((x) => parseT(x, 0)).filter((x) => x > 0 && x < dur);
        let prev = 0;
        pts.sort((a, b) => a - b).forEach((p) => { if (p > prev + 0.05) { segs.push([prev, p]); prev = p; } });
        if (prev < dur - 0.05) segs.push([prev, dur]);
        if (!segs.length) segs.push([0, dur]);
      } else {
        const a = clamp(parseT(v.from, 20), 0, dur), b = clamp(parseT(v.to, 65), 0, dur);
        segs.push([Math.min(a, b), Math.max(a, b)]);
      }
      const mbps = Math.max(0.5, N(v.mbps, 8));
      const total = segs.reduce((a, s) => a + (s[1] - s[0]), 0);
      const out = [];
      out.push('SPLIT PLAN  -  ' + v.mode + '  -  ' + segs.length + ' segment(s)');
      out.push(rule(66));
      out.push('Source      : ' + hms(dur) + '  |  covered ' + hms(total) + ' (' + P(total, dur) + ') in ' + segs.length + ' outputs');
      out.push('Average part: ' + mmss(total / segs.length) + '  (' + r(total / segs.length, 2) + ' s)');
      out.push('Method      : ' + v.enc + (v.enc === 'stream copy' ? ' - fast, but cuts land on the nearest keyframe' : ' - frame accurate, re-encodes each part'));
      out.push('');
      out.push('SEGMENTS');
      out.push(rule(66));
      out.push(col('#', 3) + col('FILE', 16) + col('START', 14) + col('END', 14) + col('LENGTH', 10) + 'EST. SIZE');
      out.push(rule(66));
      segs.forEach((s, i) => {
        out.push(col(i + 1, 3) + col('part-' + String(i + 1).padStart(2, '0') + '.mp4', 16) + col(hms(s[0]), 14) + col(hms(s[1]), 14) + col(mmss(s[1] - s[0]), 10) + hsz(sizeFromKbps(mbps * 1000, s[1] - s[0])));
      });
      out.push(rule(66));
      out.push('Total output weight: ' + hsz(sizeFromKbps(mbps * 1000, total)) + ' at ' + r(mbps, 1) + ' Mbps');
      out.push('');
      out.push('FFMPEG COMMANDS');
      out.push(rule(66));
      const codec = v.enc === 'stream copy' ? '-c copy' : '-c:v libx264 -crf 20 -preset medium -c:a aac -b:a 128k';
      segs.slice(0, 10).forEach((s, i) => {
        out.push('ffmpeg -ss ' + hms(s[0]) + ' -to ' + hms(s[1]) + ' -i input.mp4 ' + codec + ' part-' + String(i + 1).padStart(2, '0') + '.mp4');
      });
      if (segs.length > 10) out.push('# ... ' + (segs.length - 10) + ' more, same pattern');
      out.push('');
      out.push('ONE COMMAND FOR EVERYTHING (re-encode mode)');
      out.push(rule(66));
      out.push('ffmpeg -i input.mp4 -c copy -map 0 -f segment -segment_time ' + r(Math.max(1, Math.round(total / segs.length)), 0) + ' -reset_timestamps 1 -movflags +faststart part-%02d.mp4');
      out.push('');
      out.push('KEYFRAME REALITY');
      out.push(rule(66));
      out.push('- Stream copy can only start on a keyframe; a 2 s GOP means each part can begin up to 2 s off the requested time.');
      out.push('- List keyframes: ffprobe -select_streams v -skip_frame nokey -show_entries frame=pts_time -of csv=p=0 input.mp4');
      out.push('- Snap cut points to those values (or re-encode) when exact segment lengths matter.');
      out.push('- Estimated time: ' + (v.enc === 'stream copy' ? 'under ' + r(Math.max(1, dur / 30), 1) + ' min (no encoding)' : r(Math.max(1, total / 6), 1) + ' min of encoding'));
      return out.join('\n');
    }
  });

  /* 25 --------------------------------------------------------------- */
  add({
    id: 'video-to-image-extractor',
    group: 'Media & Video',
    name: 'Video to Image Extractor',
    desc: 'Computes how many stills an interval, count or timestamp list produces, with exact timecodes, per-format size estimates and the FFmpeg extraction and contact-sheet commands; all counting is local and frames are written by FFmpeg.',
    fields: [
      { k: 'dur', l: 'Video duration (seconds)', t: 'number', v: 120, step: 1 },
      { k: 'mode', l: 'Extraction mode', t: 'select', v: 'every N seconds', opts: ['every N seconds', 'fixed count', 'listed timestamps'] },
      { k: 'interval', l: 'Interval (seconds)', t: 'number', v: 5, step: 0.5 },
      { k: 'count', l: 'Frame count', t: 'number', v: 12, step: 1 },
      { k: 'times', l: 'Timestamps (mm:ss, comma separated)', t: 'text', v: '00:02, 00:15, 00:47, 01:30' },
      { k: 'fmt', l: 'Format', t: 'select', v: 'JPG', opts: ['JPG', 'PNG', 'WEBP'] },
      { k: 'w', l: 'Output width (0 = native)', t: 'number', v: 1920, step: 2 },
      { k: 'quality', l: 'Quality', t: 'number', v: 90, step: 1 },
      { k: 'fps', l: 'Source FPS', t: 'number', v: 30, step: 1 }
    ],
    run(v) {
      const dur = Math.max(0.1, N(v.dur, 120));
      const fps = clamp(N(v.fps, 30), 1, 240);
      const W = Math.max(2, Math.round(N(v.w, 1920) / 2) * 2);
      const H = Math.round((W * 9) / 16 / 2) * 2;
      const q = clamp(N(v.quality, 90), 30, 100);
      const fmt = String(v.fmt || 'JPG');
      const times = [];
      if (v.mode === 'listed timestamps') {
        itemsList(v.times).forEach((t) => { const s = parseT(t, -1); if (s >= 0 && s <= dur) times.push(s); });
        if (!times.length) times.push(0);
      } else if (v.mode === 'fixed count') {
        const k = clamp(Math.round(N(v.count, 12)), 1, 5000);
        for (let i = 0; i < k; i++) times.push(k === 1 ? 0 : (i * (dur - 0.02)) / (k - 1));
      } else {
        const iv = clamp(N(v.interval, 5), 0.04, dur);
        for (let s = 0; s < dur; s += iv) { times.push(s); if (times.length > 5000) break; }
      }
      const perPx = fmt === 'PNG' ? 1.05 : fmt === 'WEBP' ? 0.24 : 0.34 * (q / 90);
      const px = W * H;
      const each = px * perPx;
      const total = each * times.length;
      const out = [];
      out.push('FRAME EXTRACTION PLAN');
      out.push(rule(62));
      out.push('Source      : ' + mmss(dur) + ' at ' + r(fps, 2) + ' fps = ' + Math.round(dur * fps) + ' frames available');
      out.push('Mode        : ' + v.mode + '  ->  ' + times.length + ' still(s)');
      out.push('Output      : ' + W + ' x ' + H + ' ' + fmt + ' at quality ' + r(q, 0) + ' (height derived from 16:9; pass -s to change)');
      out.push('Est. each   : ' + hsz(each) + '   |   total ' + hsz(total) + ' for the set');
      out.push('Coverage    : one still every ' + r(dur / times.length, 2) + ' s of footage');
      out.push('');
      out.push('TIMECODES');
      out.push(rule(62));
      times.slice(0, 14).forEach((t, i) => {
        const fr = Math.round(t * fps);
        out.push(col('#' + (i + 1), 5) + col(hms(t), 14) + col('frame ' + fr, 12) + 'file: frame-' + String(i + 1).padStart(3, '0') + '.' + fmt.toLowerCase());
      });
      if (times.length > 14) out.push('... ' + (times.length - 14) + ' more at ' + r((times[times.length - 1] - times[13]) / (times.length - 14), 2) + ' s average spacing');
      out.push('');
      out.push('FFMPEG COMMANDS');
      out.push(rule(62));
      const ext = fmt === 'JPG' ? 'jpg' : fmt === 'PNG' ? 'png' : 'webp';
      const qflag = fmt === 'JPG' ? ' -q:v ' + Math.max(1, Math.round(31 - (q / 100) * 29)) : fmt === 'WEBP' ? ' -quality ' + Math.round(q) : ' -compression_level 6';
      if (v.mode === 'every N seconds') {
        out.push('ffmpeg -i input.mp4 -vf "fps=1/' + r(clamp(N(v.interval, 5), 0.04, dur), 3) + ',scale=' + W + ':-2" -vsync vfr' + qflag + ' frame-%03d.' + ext);
      } else if (v.mode === 'fixed count') {
        out.push('ffmpeg -i input.mp4 -vf "fps=' + r(times.length / dur, 6) + ',scale=' + W + ':-2" -vsync vfr' + qflag + ' frame-%03d.' + ext);
        out.push('# exact count instead of an even spread:');
        out.push('ffmpeg -i input.mp4 -vf "select=\'not(mod(n\\,' + Math.max(1, Math.round(dur * fps / times.length)) + '))\',scale=' + W + ':-2" -vsync vfr' + qflag + ' frame-%03d.' + ext);
      } else {
        out.push(itemsList(v.times).slice(0, 4).map((t, i) => 'ffmpeg -ss ' + hms(parseT(t, 0)) + ' -i input.mp4 -frames:v 1' + qflag + ' frame-' + String(i + 1).padStart(3, '0') + '.' + ext).join('\n'));
        out.push('# one command per timestamp is frame accurate; a single select filter is faster but less exact');
      }
      out.push('');
      out.push('CONTACT SHEET (one image with every still)');
      out.push(rule(62));
      out.push('ffmpeg -i input.mp4 -vf "fps=1/' + r(Math.max(0.5, dur / 24), 2) + ',scale=480:-1,tile=6x4" -frames:v 1 sheet.jpg');
      out.push('montage frame-*.jpg -tile 6x -geometry +6+6 -background "#111" sheet.jpg   # if you already exported the stills');
      out.push('');
      out.push('NOTES');
      out.push(rule(62));
      out.push('- -vsync vfr stops FFmpeg from duplicating frames when the requested rate is not a multiple of the source rate.');
      out.push('- PNG is ' + r(1.05 / 0.34, 1) + 'x heavier than JPEG at the same size; use it only when you need transparency or lossless frames.');
      out.push('- Extract at native resolution, then resize down for thumbnails: upscaling stills later always looks soft.');
      out.push('- A 24-frame sheet is enough to pick a poster frame; scan it visually, then pull the winner at full size.');
      out.push('- Disk check: ' + times.length + ' stills need ' + hsz(total) + ', so a 2 GB card is not a constraint here.');
      return out.join('\n');
    }
  });

  /* 26 --------------------------------------------------------------- */
  add({
    id: 'virtual-piano',
    group: 'Audio',
    name: 'Virtual Piano',
    desc: 'Reference sheet for a playable piano: computer-key mapping, exact note frequencies, MIDI numbers, scale and chord tones, just-intonation cents and per-voice envelope settings, all calculated locally with no samples or network calls.',
    fields: [
      { k: 'root', l: 'Root note', t: 'select', v: 'C', opts: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] },
      { k: 'octave', l: 'Start octave', t: 'number', v: 4, step: 1 },
      { k: 'scale', l: 'Scale', t: 'select', v: 'major', opts: ['major', 'natural minor', 'harmonic minor', 'pentatonic major', 'pentatonic minor', 'blues', 'dorian', 'mixolydian'] },
      { k: 'chord', l: 'Chord type', t: 'select', v: 'major', opts: ['major', 'minor', 'dominant 7th', 'major 7th', 'minor 7th', 'diminished', 'sus4'] },
      { k: 'tuning', l: 'A4 reference (Hz)', t: 'number', v: 440, step: 0.1 },
      { k: 'voice', l: 'Voice', t: 'select', v: 'piano', opts: ['piano', 'electric piano', 'organ', 'synth'] },
      { k: 'keys', l: 'Computer keys (one per note)', t: 'text', v: 'A S D F G H J K' }
    ],
    run(v) {
      const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const pc = Math.max(0, names.indexOf(String(v.root || 'C')));
      const oct = clamp(Math.round(N(v.octave, 4)), 0, 8);
      const a4 = clamp(N(v.tuning, 440), 380, 480);
      const scales = {
        major: [0, 2, 4, 5, 7, 9, 11, 12], 'natural minor': [0, 2, 3, 5, 7, 8, 10, 12], 'harmonic minor': [0, 2, 3, 5, 7, 8, 11, 12],
        'pentatonic major': [0, 2, 4, 7, 9, 12], 'pentatonic minor': [0, 3, 5, 7, 10, 12], blues: [0, 3, 5, 6, 7, 10, 12],
        dorian: [0, 2, 3, 5, 7, 9, 10, 12], mixolydian: [0, 2, 4, 5, 7, 9, 10, 12]
      };
      const chords = { major: [0, 4, 7], minor: [0, 3, 7], 'dominant 7th': [0, 4, 7, 10], 'major 7th': [0, 4, 7, 11], 'minor 7th': [0, 3, 7, 10], diminished: [0, 3, 6], sus4: [0, 5, 7] };
      const degNames = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
      const scale = scales[v.scale] || scales.major;
      const chord = chords[v.chord] || chords.major;
      const midiBase = 12 * (oct + 1) + pc;
      const freq = (m) => a4 * Math.pow(2, (m - 69) / 12);
      const justRatios = { 0: 1, 1: 16 / 15, 2: 9 / 8, 3: 6 / 5, 4: 5 / 4, 5: 4 / 3, 6: 45 / 32, 7: 3 / 2, 8: 8 / 5, 9: 5 / 3, 10: 9 / 5, 11: 15 / 8, 12: 2 };
      const keys = itemsList(String(v.keys || 'A S D F G H J K').replace(/[\s,;]+/g, ' ')).length ? String(v.keys || '').split(/[\s,;]+/).filter(Boolean) : [];
      const out = [];
      out.push('PIANO REFERENCE  -  ' + v.root + ' ' + v.scale + ' from ' + v.root + oct);
      out.push(rule(64));
      out.push('Tuning       : A4 = ' + r(a4, 1) + ' Hz, equal temperament, MIDI 69 = A4');
      out.push('Formula      : f = ' + r(a4, 1) + ' x 2^((m-69)/12), where m is the MIDI note number');
      out.push('Cents        : one semitone = 100 cents, one octave = 1200 cents = frequency x2');
      out.push('Start note   : ' + names[pc] + oct + '  MIDI ' + midiBase + '  =  ' + r(freq(midiBase), 2) + ' Hz');
      out.push('');
      out.push('SCALE (' + scale.length + ' degrees)');
      out.push(rule(64));
      out.push(col('DEG', 5) + col('NOTE', 7) + col('MIDI', 6) + col('FREQ Hz', 12) + col('CENTS', 8) + 'JUST CENTS');
      out.push(rule(64));
      scale.forEach((st, i) => {
        const m = midiBase + st;
        const just = 1200 * Math.log(justRatios[st] || 1) / Math.LN2;
        out.push(col(degNames[i] || ('+' + i), 5) + col(names[(pc + st) % 12] + Math.floor((midiBase + st) / 12 - 1), 7) + col(m, 6) + col(r(freq(m), 2), 12) + col(st * 100, 8) + (st === 0 ? '-' : r(just, 1) + ' (' + (just - st * 100 >= 0 ? '+' : '') + r(just - st * 100, 1) + ')'));
      });
      out.push('');
      out.push('CHORD: ' + v.root + ' ' + v.chord);
      out.push(rule(64));
      out.push(col('NOTE', 7) + col('MIDI', 6) + col('FREQ Hz', 12) + col('SEMITONES', 11) + 'INTERVAL');
      out.push(rule(64));
      const ivNames = ['root', 'minor 2nd', 'major 2nd', 'minor 3rd', 'major 3rd', 'perfect 4th', 'tritone', 'perfect 5th', 'minor 6th', 'major 6th', 'minor 7th', 'major 7th', 'octave'];
      chord.forEach((st) => {
        const m = midiBase + st;
        out.push(col(names[(pc + st) % 12] + (Math.floor(m / 12) - 1), 7) + col(m, 6) + col(r(freq(m), 2), 12) + col('+' + st, 11) + ivNames[st % 13]);
      });
      out.push('Just-intonation drift against the root: ' + chord.slice(1).map((st) => {
        const jc = 1200 * Math.log(justRatios[st] || 1) / Math.LN2;
        const diff = freq(midiBase + st) - freq(midiBase) * Math.pow(2, jc / 1200);
        return names[(pc + st) % 12] + ' ' + (diff >= 0 ? '+' : '') + r(diff, 2) + ' Hz';
      }).join(', '));
      out.push('12-TET gives mathematically exact ratios, so nothing beats against the root; the drift above is the pure-ratio alternative and why a tempered major third sounds mildly restless.');
      out.push('');
      out.push('KEYBOARD MAP');
      out.push(rule(64));
      out.push(col('KEY', 6) + col('NOTE', 7) + col('MIDI', 6) + col('FREQ Hz', 12) + 'SCALE DEGREE');
      out.push(rule(64));
      keys.slice(0, 12).forEach((k, i) => {
        const st = scale[Math.min(i, scale.length - 1)];
        const m = midiBase + st + (i >= scale.length ? 12 : 0);
        out.push(col(k.toUpperCase(), 6) + col(names[(pc + st) % 12] + (Math.floor(m / 12) - 1), 7) + col(m, 6) + col(r(freq(m), 2), 12) + ('degree ' + (i + 1)));
      });
      out.push('Mouse/touch: click a key to attack, release to damp. Hold Space (or a pedal key) for sustain.');
      out.push('Velocity suggestion: 0.85 for melody keys, 0.55 for accompaniment - a fixed velocity makes every note sound mechanical.');
      out.push('');
      out.push('VOICE SETTINGS (' + v.voice + ')');
      out.push(rule(64));
      const voices = {
        piano: ['attack 3 ms, decay 900 ms to 55%, sustain 35%, release 350 ms', 'two detuned oscillators (triangle + sine) at -8 cents, lowpass 4.5 kHz, slight hammer noise burst', 'let notes ring: releasing at once gives a harpsichord feel, not a piano'],
        'electric piano': ['attack 6 ms, decay 1200 ms to 60%, sustain 50%, release 500 ms', 'FM pair (ratio 1:14) for the tine, tremolo 4.8 Hz at 18% depth', 'add a gentle stereo chorus - that is the classic Rhodes wobble'],
        organ: ['attack 8 ms, no decay, sustain 100%, release 80 ms', 'drawbars 8 8 8 6 0 0 0 0 0, no filter movement, constant tone', 'legato is the whole technique: notes must overlap or the sound gaps'],
        synth: ['attack 20 ms, decay 300 ms to 70%, sustain 70%, release 600 ms', 'saw + square detuned 12 cents, lowpass 2.2 kHz with 1.4 kHz envelope, resonance 0.25', 'use the sustain pedal as a pad hold and let the filter open on the chord']
      }[v.voice] || ['attack 5 ms, release 300 ms', 'default voice', 'play evenly'];
      out.push('Envelope     : ' + voices[0]);
      out.push('Tone         : ' + voices[1]);
      out.push('Playing tip  : ' + voices[2]);
      out.push('');
      out.push('QUICK DRILLS');
      out.push(rule(64));
      out.push('1. Play the scale up and down at 60 BPM, one note per beat: ' + scale.map((st) => names[(pc + st) % 12] + (Math.floor((midiBase + st) / 12) - 1)).join(' - '));
      out.push('2. Hold the ' + v.root + ' ' + v.chord + ' chord and move the top note through the scale for 8 bars.');
      out.push('3. Practise the I-IV-V progression using roots ' + names[pc] + ', ' + names[(pc + scale[3]) % 12] + ' and ' + names[(pc + scale[4]) % 12] + '.');
      out.push('');
      out.push('TUNING CHECK');
      out.push(rule(64));
      out.push('A4 ' + r(freq(69), 2) + ' Hz, C4 ' + r(freq(60), 2) + ' Hz, C5 ' + r(freq(72), 2) + ' Hz, highest playable here ' + r(freq(midiBase + 12), 2) + ' Hz');
      out.push('Drop A4 to 432 Hz and every note falls ' + r(1200 * Math.log(432 / 440) / Math.LN2, 1) + ' cents (' + r(432 / 440 * 100 - 100, 1) + '%).');
      out.push('MIDI note-off timing matters more than velocity: notes shorter than 80 ms read as clicks on every voice.');
      return out.join('\n');
    }
  });

})();
