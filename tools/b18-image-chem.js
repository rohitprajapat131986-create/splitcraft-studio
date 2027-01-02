(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B18_HELPERS;
  const add = window.B18_ADD;
  const GI = 'Image Studio Calc & Specs (B18)';
  const GC = 'Chemistry Lab (B18)';

  /* ------------------------------------------------------------------ */
  /* local utilities                                                     */
  /* ------------------------------------------------------------------ */
  const fin = (x) => typeof x === 'number' && Number.isFinite(x);
  const N = (v, d = 0) => {
    const n = num(v, d);
    return fin(n) ? n : d;
  };
  const S = (v, d = '') => {
    const t = v === undefined || v === null ? '' : String(v).trim();
    return t || d;
  };
  const fx = (x, d = 2) => {
    if (!fin(x)) return 'n/a';
    const p = Math.pow(10, d);
    return String(Math.round(x * p) / p);
  };
  const ui = (x) => (fin(x) ? String(Math.round(x)) : 'n/a');
  const padR = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : t + ' '.repeat(n - t.length);
  };
  const padL = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : ' '.repeat(n - t.length) + t;
  };
  const table = (heads, rows) => {
    const H = heads.map((h) => String(h));
    const R = rows.map((r) => r.map((c) => (c === undefined || c === null ? '' : String(c))));
    const w = H.map((h, i) => Math.max(h.length, R.reduce((m, r) => Math.max(m, (r[i] || '').length), 0)));
    const line = (r) => r.map((c, i) => padR(c || '', w[i])).join('  ').replace(/\s+$/, '');
    return [line(H), w.map((n) => '-'.repeat(n)).join('  ')].concat(R.map(line)).join('\n');
  };
  const gcd = (a, b) => {
    let x = Math.abs(Math.round(fin(a) ? a : 0)), y = Math.abs(Math.round(fin(b) ? b : 0));
    while (y) { const t = y; y = x % y; x = t; }
    return x || 1;
  };
  const aspect = (w, h) => {
    const g = gcd(w, h);
    return Math.round(w / g) + ':' + Math.round(h / g);
  };
  const humanKB = (kb) => {
    const k = fin(kb) ? Math.max(0, kb) : 0;
    if (k >= 1024) return fx(k / 1024, 2) + ' MB';
    return fx(k, k < 10 ? 2 : 0) + ' KB';
  };
  const hex2rgb = (h) => {
    let s = String(h === undefined || h === null ? '' : h).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(s)) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-f]{6}$/i.test(s)) s = '808080';
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  };
  const c255 = (x) => clamp(Math.round(fin(x) ? x : 0), 0, 255);
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((x) => c255(x).toString(16).padStart(2, '0')).join('').toUpperCase();
  const rgb2hsl = (r, g, b) => {
    const R = c255(r) / 255, G = c255(g) / 255, B = c255(b) / 255;
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
    let h = 0;
    if (d > 0) {
      if (mx === R) h = ((G - B) / d) % 6;
      else if (mx === G) h = (B - R) / d + 2;
      else h = (R - G) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    const l = (mx + mn) / 2;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    return [h, s * 100, l * 100];
  };
  const hsl2rgb = (h, s, l) => {
    const H = ((fin(h) ? h : 0) % 360 + 360) % 360;
    const Ss = clamp(fin(s) ? s : 0, 0, 100) / 100;
    const Ll = clamp(fin(l) ? l : 0, 0, 100) / 100;
    const c = (1 - Math.abs(2 * Ll - 1)) * Ss;
    const x = c * (1 - Math.abs(((H / 60) % 2) - 1));
    const m = Ll - c / 2;
    let rr = 0, gg = 0, bb = 0;
    if (H < 60) { rr = c; gg = x; }
    else if (H < 120) { rr = x; gg = c; }
    else if (H < 180) { gg = c; bb = x; }
    else if (H < 240) { gg = x; bb = c; }
    else if (H < 300) { rr = x; bb = c; }
    else { rr = c; bb = x; }
    return [c255((rr + m) * 255), c255((gg + m) * 255), c255((bb + m) * 255)];
  };
  const rgb2cmyk = (r, g, b) => {
    const R = c255(r) / 255, G = c255(g) / 255, B = c255(b) / 255;
    const k = 1 - Math.max(R, G, B);
    const f = (v) => (k >= 1 ? 0 : (1 - v - k) / (1 - k));
    return [f(R) * 100, f(G) * 100, f(B) * 100, k * 100];
  };
  const lin = (v) => {
    const c = c255(v) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const rgb2lab = (r, g, b) => {
    const R = lin(r), G = lin(g), B = lin(b);
    const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    const Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
    const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const a = f(X), bb = f(Y), c = f(Z);
    return [116 * bb - 16, 500 * (a - bb), 200 * (bb - c)];
  };
  const relLum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const contrast = (r1, g1, b1, r2, g2, b2) => {
    const a = relLum(r1, g1, b1), b = relLum(r2, g2, b2);
    const hi = Math.max(a, b), lo = Math.min(a, b);
    return safeDiv(hi + 0.05, lo + 0.05, 1);
  };
  const deltaE = (l1, a1, b1, l2, a2, b2) => Math.sqrt(Math.pow(l1 - l2, 2) + Math.pow(a1 - a2, 2) + Math.pow(b1 - b2, 2));
  const namedColours = [
    ['black', '#000000'], ['white', '#FFFFFF'], ['gray', '#808080'], ['silver', '#C0C0C0'],
    ['red', '#FF0000'], ['maroon', '#800000'], ['orange', '#FFA500'], ['gold', '#FFD700'],
    ['yellow', '#FFFF00'], ['olive', '#808000'], ['lime', '#00FF00'], ['green', '#008000'],
    ['teal', '#008080'], ['cyan', '#00FFFF'], ['skyblue', '#87CEEB'], ['navy', '#000080'],
    ['blue', '#0000FF'], ['indigo', '#4B0082'], ['purple', '#800080'], ['violet', '#EE82EE'],
    ['magenta', '#FF00FF'], ['pink', '#FFC0CB'], ['brown', '#A52A2A'], ['tan', '#D2B48C'],
    ['beige', '#F5F5DC'], ['ivory', '#FFFFF0'], ['coral', '#FF7F50'], ['salmon', '#FA8072']
  ];
  const nearestName = (r, g, b) => {
    let best = namedColours[0], bd = Infinity;
    const lab = rgb2lab(r, g, b);
    for (let i = 0; i < namedColours.length; i++) {
      const c = hex2rgb(namedColours[i][1]);
      const lb = rgb2lab(c[0], c[1], c[2]);
      const d = deltaE(lab[0], lab[1], lab[2], lb[0], lb[1], lb[2]);
      if (d < bd) { bd = d; best = namedColours[i]; }
    }
    return best[0] + ' (' + best[1] + ', dE ' + fx(bd, 1) + ')';
  };
  const mm2px = (mm, dpi) => Math.round(safeDiv(mm * dpi, 25.4, 0));
  const px2mm = (px, dpi) => safeDiv(px * 25.4, dpi, 0);

  /* ------------------------------------------------------------------ */
  /* 1. compression planner                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-compress', group: GI, cat: 'image',
    name: 'Compression Planner',
    desc: 'Estimate encoded size and pick a quality that fits a kilobyte budget.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 3000 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 2000 },
      { k: 'fmt', l: 'Format', t: 'select', v: 'jpeg', opts: ['jpeg', 'webp', 'avif', 'png'] },
      { k: 'q', l: 'Quality (1-100)', t: 'number', v: 80 },
      { k: 'detail', l: 'Content type', t: 'select', v: 'photo', opts: ['photo', 'graphic', 'screenshot'] },
      { k: 'maxkb', l: 'Size budget (KB)', t: 'number', v: 500 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 3000)));
      const h = Math.max(1, Math.round(N(v.h, 2000)));
      const f = S(v.fmt, 'jpeg').toLowerCase();
      const q = clamp(Math.round(N(v.q, 80)), 1, 100);
      const detail = S(v.detail, 'photo');
      const budget = Math.max(1, N(v.maxkb, 500));
      const df = detail === 'graphic' ? 0.78 : detail === 'screenshot' ? 0.55 : 1;
      const bppOf = (ff, qq) => {
        if (ff === 'png') return (0.65 + 3.1 * df) * (0.65 + qq / 300);
        const base = 0.0045 * Math.pow(qq, 1.4) * df;
        if (ff === 'webp') return base * 0.7;
        if (ff === 'avif') return base * 0.52;
        return base;
      };
      const kbOf = (ff, qq, ww, hh) => ww * hh * bppOf(ff, qq) / 8192;
      const mp = w * h / 1e6;
      const out = [];
      out.push('COMPRESSION PLAN');
      out.push('Source      : ' + w + ' x ' + h + ' px  (' + fx(mp, 2) + ' MP, ' + aspect(w, h) + ')');
      out.push('Target      : ' + f.toUpperCase() + ' at q' + q + ', ' + detail + ' content');
      out.push('Estimate    : ' + fx(bppOf(f, q), 3) + ' bits/px -> ' + humanKB(kbOf(f, q, w, h)));
      out.push('Per megapixel: ' + fx(kbOf(f, q, 1000, 1000), 0) + ' KB/MP at this setting');
      out.push('');
      out.push('QUALITY LADDER');
      out.push(table(['quality', 'bits/px', 'est. size', 'budget check'], [30, 40, 50, 60, 70, 80, 90].map((qq) => {
        const k = kbOf(f, qq, w, h);
        return [qq, fx(bppOf(f, qq), 3), humanKB(k), k <= budget ? 'fits' : 'over by ' + humanKB(k - budget)];
      })));
      let best = 0;
      for (let qq = 20; qq <= 95; qq++) if (kbOf(f, qq, w, h) <= budget) best = qq;
      out.push('');
      out.push('RECOMMENDATION');
      if (best >= 20) {
        out.push('Highest quality that fits ' + humanKB(budget) + ': q' + best + '  (~' + humanKB(kbOf(f, best, w, h)) + ')');
        if (f === 'jpeg') out.push('Add progressive scan and 4:2:0 chroma to save a further 8-12% at this quality.');
      } else {
        const scale = Math.sqrt(safeDiv(budget, kbOf(f, 30, w, h), 1));
        const nw = Math.max(1, Math.round(w * scale)), nh = Math.max(1, Math.round(h * scale));
        out.push('Even q30 lands at ' + humanKB(kbOf(f, 30, w, h)) + ', above the budget.');
        out.push('Resize to ' + nw + ' x ' + nh + ' px then export at q70: ~' + humanKB(kbOf(f, 70, nw, nh)) + '.');
      }
      out.push('Shorter edge for light boxes: ' + Math.round(Math.max(w, h) * 0.6) + ' px at q75 usually reads fine.');
      out.push('Rule of thumb: ' + fx(safeDiv(w * h, 1e6, 0), 2) + ' MP needs about ' + humanKB(kbOf(f, 82, w, h)) + ' on the web.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 2. format conversion spec                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-convert', group: GI, cat: 'image',
    name: 'Format Conversion Advisor',
    desc: 'Compare format handling for alpha, animation and expected file size.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 1920 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 1080 },
      { k: 'src', l: 'Source format', t: 'select', v: 'png', opts: ['png', 'jpeg', 'webp', 'avif', 'gif', 'tiff'] },
      { k: 'target', l: 'Preferred target', t: 'select', v: 'webp', opts: ['jpeg', 'png', 'webp', 'avif', 'gif'] },
      { k: 'alpha', l: 'Transparency needed', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'frames', l: 'Frames (1 = still)', t: 'number', v: 1 },
      { k: 'q', l: 'Quality', t: 'number', v: 82 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 1920)));
      const h = Math.max(1, Math.round(N(v.h, 1080)));
      const src = S(v.src, 'png').toLowerCase();
      const target = S(v.target, 'webp').toLowerCase();
      const alpha = S(v.alpha, 'yes') === 'yes';
      const frames = Math.max(1, Math.round(N(v.frames, 1)));
      const q = clamp(Math.round(N(v.q, 82)), 1, 100);
      const caps = {
        jpeg: { alpha: false, anim: false, lossy: true, kb: 0.0045 * Math.pow(q, 1.4) },
        png: { alpha: true, anim: false, lossy: false, kb: 2.1 },
        webp: { alpha: true, anim: true, lossy: true, kb: 0.0045 * Math.pow(q, 1.4) * 0.7 },
        avif: { alpha: true, anim: true, lossy: true, kb: 0.0045 * Math.pow(q, 1.4) * 0.52 },
        gif: { alpha: false, anim: true, lossy: false, kb: 1.25 },
        tiff: { alpha: true, anim: false, lossy: false, kb: 6.0 }
      };
      const order = ['jpeg', 'png', 'webp', 'avif', 'gif', 'tiff'];
      const rows = order.map((k) => {
        const c = caps[k];
        const kb = w * h * c.kb / 8192 * frames;
        return [k.toUpperCase(), c.alpha ? 'yes' : 'no', c.anim ? 'yes' : 'no', c.lossy ? 'lossy' : 'lossless', humanKB(kb), k === target ? '<- target' : ''];
      });
      const out = [];
      out.push('FORMAT CONVERSION SPEC');
      out.push('Image: ' + w + ' x ' + h + ' px, ' + aspect(w, h) + ', ' + frames + ' frame(s), alpha ' + (alpha ? 'required' : 'not needed'));
      out.push('Route: ' + src.toUpperCase() + ' -> ' + target.toUpperCase());
      out.push('');
      out.push(table(['format', 'alpha', 'anim', 'type', 'est. total', 'choice'], rows));
      const sc = caps[src] || caps.png;
      const tc = caps[target] || caps.webp;
      out.push('');
      out.push('DECISION');
      if (alpha && !tc.alpha) out.push('Blocked: ' + target.toUpperCase() + ' cannot store transparency. Use WebP or PNG, or flatten onto a known background colour.');
      if (frames > 1 && !tc.anim) out.push('Blocked: ' + target.toUpperCase() + ' is single frame. Use WebP, AVIF or GIF for ' + frames + ' frames.');
      if (!(alpha && !tc.alpha) && !(frames > 1 && !tc.anim)) out.push('Route is valid. Export at q' + q + ', embedded sRGB profile, and strip metadata afterwards.');
      out.push('Estimated target size: ' + humanKB(w * h * tc.kb / 8192 * frames) + ' against ' + humanKB(w * h * sc.kb / 8192 * frames) + ' for the source.');
      out.push('');
      out.push('CHECKS BEFORE EXPORT');
      out.push('1. Confirm ' + (alpha ? 'alpha is premultiplied-free and edges are not matted' : 'no stray alpha channel is carried') + '.');
      out.push('2. Keep resolution at ' + w + ' x ' + h + '; never upscale in the conversion step.');
      out.push('3. Convert colour to sRGB, 8-bit per channel, before encoding.');
      out.push('4. ' + (frames > 1 ? 'Set a ' + Math.round(1000 / 24) + ' ms frame delay and loop forever.' : 'Embed the ICC profile or omit it deliberately.'));
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 3. stitch / join images                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-stitch', group: GI, cat: 'image',
    name: 'Stitch & Join Planner',
    desc: 'Work out canvas size and tile coordinates for joined images.',
    fields: [
      { k: 'n', l: 'Number of images', t: 'number', v: 6 },
      { k: 'orient', l: 'Layout', t: 'select', v: 'grid', opts: ['grid', 'horizontal', 'vertical'] },
      { k: 'tw', l: 'Tile width (px)', t: 'number', v: 1080 },
      { k: 'th', l: 'Tile height (px)', t: 'number', v: 1080 },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 16 },
      { k: 'bg', l: 'Background', t: 'text', v: '#ffffff' }
    ],
    run: (v) => {
      const n = clamp(Math.round(N(v.n, 6)), 1, 144);
      const orient = S(v.orient, 'grid');
      const tw = Math.max(1, Math.round(N(v.tw, 1080)));
      const th = Math.max(1, Math.round(N(v.th, 1080)));
      const gap = Math.max(0, Math.round(N(v.gap, 16)));
      const bg = S(v.bg, '#ffffff');
      let cols = n, rows = 1;
      if (orient === 'vertical') { cols = 1; rows = n; }
      else if (orient === 'grid') { cols = Math.ceil(Math.sqrt(n)); rows = Math.ceil(n / cols); }
      const W = cols * tw + (cols - 1) * gap;
      const H = rows * th + (rows - 1) * gap;
      const out = [];
      out.push('STITCH PLAN');
      out.push('Inputs      : ' + n + ' tiles of ' + tw + ' x ' + th + ' px');
      out.push('Layout      : ' + cols + ' columns x ' + rows + ' rows (' + orient + ')');
      out.push('Canvas      : ' + W + ' x ' + H + ' px  (' + fx(W * H / 1e6, 2) + ' MP, ' + aspect(W, H) + ')');
      out.push('Empty cells : ' + (cols * rows - n) + ' of ' + cols * rows);
      out.push('Background  : ' + bg);
      out.push('');
      out.push('TILE COORDINATES');
      const rowsOut = [];
      for (let i = 0; i < n; i++) {
        const c = i % cols, r = Math.floor(i / cols);
        rowsOut.push(['#' + (i + 1), r + 1, c + 1, c * (tw + gap), r * (th + gap), (c * (tw + gap)) + tw, (r * (th + gap)) + th]);
      }
      out.push(table(['tile', 'row', 'col', 'x', 'y', 'x2', 'y2'], rowsOut));
      out.push('');
      out.push('CSS');
      out.push('display: grid; grid-template-columns: repeat(' + cols + ', ' + tw + 'px); gap: ' + gap + 'px; background: ' + bg + '; width: ' + W + 'px;');
      out.push('');
      out.push('CHECK');
      out.push('Longest edge ' + Math.max(W, H) + ' px; at 300 DPI that prints ' + fx(px2mm(Math.max(W, H), 300) / 10, 2) + ' cm wide.');
      out.push('Memory as RGBA: ' + fx(W * H * 4 / 1048576, 1) + ' MB - keep under 120 MB for mobile canvases.');
      out.push('Tip: ' + (gap > 0 ? 'export a flat background layer so the gap colour matches ' + bg + '.' : 'with zero gap, seams are invisible only if tiles share edge pixels.'));
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 4. background removal                                               */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-remove-bg', group: GI, cat: 'image',
    name: 'Background Removal Setup',
    desc: 'Derive a colour-key threshold, feather and spill settings from a backdrop colour.',
    fields: [
      { k: 'bg', l: 'Backdrop colour', t: 'text', v: '#ffffff' },
      { k: 'tol', l: 'Tolerance (0-255)', t: 'number', v: 42 },
      { k: 'feather', l: 'Feather (px)', t: 'number', v: 2 },
      { k: 'edge', l: 'Edge complexity', t: 'select', v: 'hair', opts: ['clean', 'hair', 'fabric', 'motion'] },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 1600 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 2000 }
    ],
    run: (v) => {
      const bg = S(v.bg, '#ffffff');
      const br = hex2rgb(bg);
      const tol = clamp(Math.round(N(v.tol, 42)), 0, 255);
      const feather = clamp(N(v.feather, 2), 0, 40);
      const edge = S(v.edge, 'hair');
      const w = Math.max(1, Math.round(N(v.w, 1600)));
      const h = Math.max(1, Math.round(N(v.h, 2000)));
      const edgeBoost = edge === 'hair' ? 1.35 : edge === 'fabric' ? 1.15 : edge === 'motion' ? 1.5 : 1;
      const ramp = Math.max(1, tol * 0.45 * edgeBoost);
      const alphaAt = (d) => Math.round(clamp((d - tol) / ramp, 0, 1) * 255);
      const out = [];
      out.push('BACKGROUND KEY PLAN');
      out.push('Backdrop RGB : ' + br[0] + ', ' + br[1] + ', ' + br[2] + '  (' + bg + ')');
      out.push('Luminance    : ' + fx(relLum(br[0], br[1], br[2]) * 100, 1) + '% relative');
      out.push('Tolerance    : ' + tol + ' / 255 colour distance');
      out.push('Feather ramp : ' + fx(ramp, 1) + ' distance units, blur ' + fx(feather, 1) + ' px');
      out.push('Working size : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP)');
      out.push('');
      out.push('PER-PIXEL ALPHA CURVE');
      out.push(table(['pixel distance', 'alpha', 'result'], [0, tol * 0.5, tol, tol + ramp * 0.5, tol + ramp, tol + ramp * 2].map((d) => [fx(d, 1), alphaAt(d), alphaAt(d) === 0 ? 'fully keyed out' : alphaAt(d) === 255 ? 'fully kept' : 'partial edge'])));
      out.push('');
      out.push('ALGORITHM');
      out.push('const d = Math.hypot(r - ' + br[0] + ', g - ' + br[1] + ', b - ' + br[2] + ');');
      out.push('a = clamp((d - ' + tol + ') / ' + fx(ramp, 1) + ', 0, 1);      // 0 = backdrop, 1 = subject');
      out.push('spill = (1 - a) * 0.85;                           // desaturate edge pixels toward backdrop');
      out.push('');
      out.push('EDGE HANDLING');
      out.push(edge === 'hair' ? 'Hair: matte at 2x then downsample; use a 3 px matte blur, and expect about 60% of strand detail to survive a single pass.' :
        edge === 'fabric' ? 'Fabric: raise tolerance by 10 and add a 1 px erode before feathering to kill halo on woven edges.' :
          edge === 'motion' ? 'Motion: raise tolerance by 15, prefer two passes rather than one wide pass, and accept a 2-3 px halo.' :
            'Clean edges: tolerance under 30 is enough; skip the erode step and keep feather at 1-2 px.');
      out.push('Review at 200% on a checkerboard, then on a dark and a light background.');
      out.push('For a soft studio backdrop, set tolerance to ' + Math.round(tol * 0.7) + ' and add a luminance gate at ' + Math.round(relLum(br[0], br[1], br[2]) * 255) + '.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 5. crop box                                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-crop', group: GI, cat: 'image',
    name: 'Crop Box Calculator',
    desc: 'Turn a source image and a target ratio into an exact crop rectangle.',
    fields: [
      { k: 'w', l: 'Source width (px)', t: 'number', v: 4032 },
      { k: 'h', l: 'Source height (px)', t: 'number', v: 3024 },
      { k: 'ratio', l: 'Target ratio', t: 'select', v: '1:1', opts: ['1:1', '4:5', '3:2', '16:9', '9:16', '2:3', 'custom'] },
      { k: 'cw', l: 'Custom width part', t: 'number', v: 5 },
      { k: 'ch', l: 'Custom height part', t: 'number', v: 4 },
      { k: 'anchor', l: 'Anchor', t: 'select', v: 'center', opts: ['center', 'top', 'bottom', 'left', 'right', 'top-left'] },
      { k: 'trim', l: 'Trim all edges (px)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 4032)));
      const h = Math.max(1, Math.round(N(v.h, 3024)));
      const trim = clamp(Math.round(N(v.trim, 0)), 0, Math.min(w, h) / 3);
      const rk = S(v.ratio, '1:1');
      let ax = 5, ay = 4;
      if (rk !== 'custom') {
        const parts = rk.split(':');
        ax = Math.max(1, N(parts[0], 1));
        ay = Math.max(1, N(parts[1], 1));
      } else {
        ax = Math.max(1, N(v.cw, 5));
        ay = Math.max(1, N(v.ch, 4));
      }
      const uw = w - 2 * trim, uh = h - 2 * trim;
      const targetRatio = ax / ay;
      let cw = uw, ch = uh;
      if (uw / uh > targetRatio) cw = uh * targetRatio; else ch = uw / targetRatio;
      cw = Math.max(1, Math.floor(cw));
      ch = Math.max(1, Math.floor(ch));
      const anchor = S(v.anchor, 'center');
      let x = trim + (uw - cw) / 2, y = trim + (uh - ch) / 2;
      if (anchor === 'top' || anchor === 'top-left') y = trim;
      if (anchor === 'bottom') y = trim + (uh - ch);
      if (anchor === 'left' || anchor === 'top-left') x = trim;
      if (anchor === 'right') x = trim + (uw - cw);
      x = Math.round(x);
      y = Math.round(y);
      const posX = clamp(safeDiv(x, w - cw, 0), 0, 1) * 100;
      const posY = clamp(safeDiv(y, h - ch, 0), 0, 1) * 100;
      const out = [];
      out.push('CROP BOX');
      out.push('Source : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP, ' + aspect(w, h) + ')');
      out.push('Target : ' + (rk === 'custom' ? fx(ax, 2) + ':' + fx(ay, 2) : rk) + '  (aspect ' + fx(targetRatio, 3) + ':1)');
      out.push('Trim   : ' + trim + ' px per edge -> usable ' + uw + ' x ' + uh + ' px');
      out.push('');
      out.push('RECTANGLE');
      out.push('x=' + x + '  y=' + y + '  w=' + cw + '  h=' + ch);
      out.push('Percent: x ' + fx(x / w * 100, 2) + '%, y ' + fx(y / h * 100, 2) + '%, width ' + fx(cw / w * 100, 2) + '%, height ' + fx(ch / h * 100, 2) + '%');
      out.push('Right/bottom edge: ' + (x + cw) + ', ' + (y + ch) + ' (margins ' + (w - x - cw) + ' / ' + (h - y - ch) + ' px)');
      out.push('Result: ' + fx(cw * ch / 1e6, 2) + ' MP, ' + aspect(cw, ch) + ', ' + fx(safeDiv(cw * ch, w * h, 0) * 100, 1) + '% of the frame kept');
      out.push('');
      out.push('CSS');
      out.push('object-fit: cover; object-position: ' + fx(posX, 1) + '% ' + fx(posY, 1) + '%;');
      out.push('aspect-ratio: ' + fx(ax, 2) + ' / ' + fx(ay, 2) + ';');
      out.push('');
      out.push('COMMAND');
      out.push('magick input.jpg -crop ' + cw + 'x' + ch + '+' + x + '+' + y + ' +repage output.jpg');
      out.push('Print at 300 DPI: ' + fx(px2mm(cw, 300) / 10, 2) + ' x ' + fx(px2mm(ch, 300) / 10, 2) + ' cm.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 6. tone adjustment                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-adjust', group: GI, cat: 'image',
    name: 'Tone Adjustment Mapper',
    desc: 'Build a tone curve lookup table and matching CSS filter chain.',
    fields: [
      { k: 'b', l: 'Brightness (-100..100)', t: 'number', v: 8 },
      { k: 'c', l: 'Contrast (-100..100)', t: 'number', v: 12 },
      { k: 's', l: 'Saturation (%)', t: 'number', v: 105 },
      { k: 'g', l: 'Gamma (0.2-3)', t: 'number', v: 1.0 },
      { k: 'temp', l: 'Warmth (-100..100)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const b = clamp(N(v.b, 8), -100, 100);
      const c = clamp(N(v.c, 12), -100, 100);
      const s = clamp(N(v.s, 105), 0, 300);
      const g = clamp(N(v.g, 1), 0.2, 3);
      const temp = clamp(N(v.temp, 5), -100, 100);
      const cf = (259 * (c + 255)) / (255 * (259 - c));
      const map = (x) => {
        let t = Math.pow(clamp(x, 0, 255) / 255, 1 / g) * 255;
        t = cf * (t - 128) + 128;
        return clamp(t + b * 1.28, 0, 255);
      };
      const levels = [0, 32, 64, 96, 128, 160, 192, 224, 255];
      const rows = levels.map((x) => {
        const y = map(x);
        return [x, fx(y, 1), ui(clamp(128 + (y - 128) * (s / 100), 0, 255)), fx(y / 2.55, 1) + '%'];
      });
      const rGain = 1 + temp / 400, bGain = 1 - temp / 400;
      const out = [];
      out.push('TONE MAP');
      out.push('Brightness ' + fx(b, 1) + ' | contrast ' + fx(c, 1) + ' (factor ' + fx(cf, 3) + ') | saturation ' + fx(s, 1) + '% | gamma ' + fx(g, 2));
      out.push('Warmth ' + fx(temp, 1) + ' -> red gain x' + fx(rGain, 3) + ', blue gain x' + fx(bGain, 3));
      out.push('Black point ' + fx(map(0), 0) + ', midtone 128 -> ' + fx(map(128), 0) + ', white point ' + fx(map(255), 0));
      out.push('Contrast slope across midtones: ' + fx(safeDiv(map(192) - map(64), 128, 0), 2));
      out.push('');
      out.push('LOOKUP TABLE');
      out.push(table(['input', 'tone out', 'after saturation', 'percent'], rows));
      out.push('');
      out.push('CSS FILTER');
      out.push('filter: brightness(' + fx(1 + b / 250, 3) + ') contrast(' + fx(1 + c / 200, 3) + ') saturate(' + fx(s / 100, 3) + ') sepia(' + fx(Math.abs(temp) / 400, 3) + ') hue-rotate(' + fx(temp > 0 ? -6 : 6, 1) + 'deg);');
      out.push('');
      out.push('GRADIENT MAP (SVG)');
      out.push('<feComponentTransfer><feFuncR type="gamma" amplitude="' + fx(rGain, 2) + '" exponent="' + fx(1 / g, 3) + '" offset="0"/>');
      out.push('<feFuncG type="gamma" amplitude="1" exponent="' + fx(1 / g, 3) + '" offset="0"/>');
      out.push('<feFuncB type="gamma" amplitude="' + fx(bGain, 2) + '" exponent="' + fx(1 / g, 3) + '" offset="0"/></feComponentTransfer>');
      out.push('');
      out.push('Watch: ' + (map(255) < 250 ? 'highlights clip below white (' + fx(map(255), 0) + '); pull contrast back before export.' : 'highlights still reach white; shadow lift is safe.'));
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 7. rounded corners                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-round-corner', group: GI, cat: 'image',
    name: 'Rounded Corner Builder',
    desc: 'Produce CSS and SVG for rounded corners plus the area removed.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 1200 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 800 },
      { k: 'r', l: 'Radius (px)', t: 'number', v: 48 },
      { k: 'unit', l: 'Sizing mode', t: 'select', v: 'px', opts: ['px', 'percent'] }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 1200)));
      const h = Math.max(1, Math.round(N(v.h, 800)));
      const mode = S(v.unit, 'px');
      const rIn = Math.max(0, N(v.r, 48));
      const r = mode === 'percent' ? min2(rIn / 100 * Math.min(w, h), Math.min(w, h) / 2) : Math.min(rIn, Math.min(w, h) / 2);
      const removed = 4 * r * r * (1 - Math.PI / 4);
      const out = [];
      out.push('ROUNDED CORNERS');
      out.push('Box    : ' + w + ' x ' + h + ' px');
      out.push('Radius : ' + fx(r, 1) + ' px' + (mode === 'percent' ? ' (from ' + fx(rIn, 2) + '% of the short edge)' : '') + ', max allowed ' + fx(Math.min(w, h) / 2, 1) + ' px');
      out.push('Corner cut area: ' + fx(removed, 0) + ' px2 total (' + fx(safeDiv(removed, w * h, 0) * 100, 2) + '% of the image)');
      out.push('');
      out.push('CSS');
      out.push('width: ' + w + 'px; height: ' + h + 'px;');
      out.push('border-radius: ' + fx(r, 2) + 'px; overflow: hidden;');
      out.push('/* percentage form */ border-radius: ' + fx(safeDiv(r, Math.min(w, h), 0) * 100, 2) + '%;');
      out.push('');
      out.push('SVG');
      out.push('<clipPath id="rc"><path d="' + roundedPath(w, h, r) + '"/></clipPath>');
      out.push('<image width="' + w + '" height="' + h + '" clip-path="url(#rc)" href="photo.jpg"/>');
      out.push('');
      out.push('NOTES');
      out.push('Inner stroke inset at least ' + fx(Math.max(1, r / 24), 1) + ' px so the border follows the curve.');
      out.push('At 300 DPI this radius prints as ' + fx(px2mm(r, 300), 2) + ' mm.');
      out.push('For a pill shape set the radius to ' + fx(Math.min(w, h) / 2, 1) + ' px.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 8. photo grid                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-grid', group: GI, cat: 'image',
    name: 'Photo Grid Calculator',
    desc: 'Size grid cells, total height and per-cell coordinates for a collage.',
    fields: [
      { k: 'w', l: 'Container width (px)', t: 'number', v: 1200 },
      { k: 'cols', l: 'Columns', t: 'number', v: 3 },
      { k: 'rows', l: 'Rows', t: 'number', v: 3 },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 12 },
      { k: 'ar', l: 'Cell aspect (w/h)', t: 'number', v: 1 },
      { k: 'pad', l: 'Container padding (px)', t: 'number', v: 16 }
    ],
    run: (v) => {
      const W = Math.max(1, Math.round(N(v.w, 1200)));
      const cols = clamp(Math.round(N(v.cols, 3)), 1, 12);
      const rows = clamp(Math.round(N(v.rows, 3)), 1, 12);
      const gap = Math.max(0, Math.round(N(v.gap, 12)));
      const ar = clamp(N(v.ar, 1), 0.1, 10);
      const pad = Math.max(0, Math.round(N(v.pad, 16)));
      const inner = Math.max(1, W - 2 * pad);
      const cw = (inner - gap * (cols - 1)) / cols;
      const ch = cw / ar;
      const H = 2 * pad + rows * ch + gap * (rows - 1);
      const out = [];
      out.push('GRID LAYOUT');
      out.push('Container : ' + W + ' px wide, padding ' + pad + ' px, inner ' + inner + ' px');
      out.push('Cells     : ' + cols + ' x ' + rows + ' = ' + cols * rows + ' cells, ' + fx(cw, 1) + ' x ' + fx(ch, 1) + ' px each');
      out.push('Total size: ' + W + ' x ' + fx(H, 1) + ' px (' + fx(W * H / 1e6, 2) + ' MP)');
      out.push('Image area: ' + fx(safeDiv(cols * cw * rows * ch, W * H, 0) * 100, 1) + '% of the container');
      out.push('');
      out.push('CELL MAP (first ' + Math.min(cols * rows, 12) + ')');
      const rr = [];
      for (let i = 0; i < Math.min(cols * rows, 12); i++) {
        const c = i % cols, r = Math.floor(i / cols);
        rr.push([i + 1, r + 1, c + 1, fx(pad + c * (cw + gap), 1), fx(pad + r * (ch + gap), 1)]);
      }
      out.push(table(['cell', 'row', 'col', 'x', 'y'], rr));
      out.push('');
      out.push('CSS');
      out.push('display: grid; grid-template-columns: repeat(' + cols + ', 1fr); gap: ' + gap + 'px; padding: ' + pad + 'px;');
      out.push('grid-auto-rows: ' + fx(ch, 2) + 'px; /* or aspect-ratio: ' + fx(ar, 2) + ' on each cell */');
      out.push('');
      out.push('EXPORT');
      out.push('Render at 2x for retina: ' + W * 2 + ' x ' + Math.round(H * 2) + ' px.');
      out.push('Each cell at 2x is ' + Math.round(cw * 2) + ' x ' + Math.round(ch * 2) + ' px - crop sources with object-fit: cover.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 9. EXIF removal                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-remove-exif', group: GI, cat: 'image',
    name: 'Metadata Strip Planner',
    desc: 'List the EXIF fields to remove, what to keep and the likely byte savings.',
    fields: [
      { k: 'mb', l: 'File size (MB)', t: 'number', v: 4.2 },
      { k: 'gps', l: 'Location embedded', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'model', l: 'Camera model embedded', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'thumb', l: 'Embedded thumbnail', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'keepdate', l: 'Keep capture date', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'keepcolour', l: 'Keep ICC profile', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const mb = Math.max(0.01, N(v.mb, 4.2));
      const gps = S(v.gps, 'yes') === 'yes';
      const model = S(v.model, 'yes') === 'yes';
      const thumb = S(v.thumb, 'yes') === 'yes';
      const keepDate = S(v.keepdate, 'yes') === 'yes';
      const keepIcc = S(v.keepcolour, 'yes') === 'yes';
      const rows = [];
      const addRow = (tag, bytes, action, note) => rows.push([tag, bytes, action, note]);
      addRow('GPSLatitude / GPSLongitude', gps ? 96 : 0, 'remove', gps ? 'exact home or client location' : 'not present');
      addRow('GPSAltitude / GPSTimeStamp', gps ? 48 : 0, 'remove', gps ? 'links photo to a timestamp' : 'not present');
      addRow('Make / Model / LensModel', model ? 118 : 0, 'remove', model ? 'device fingerprint' : 'not present');
      addRow('SerialNumber / OwnerName', 64, 'remove', 'direct identifier when set');
      addRow('Software / ProcessingSoftware', 52, 'remove', 'reveals editor and version');
      addRow('DateTimeOriginal', keepDate ? 26 : 0, keepDate ? 'keep' : 'remove', keepDate ? 'sorting and archives' : 'removed for privacy');
      addRow('ExifIFD thumbnail', thumb ? 8192 : 0, 'remove', thumb ? 'full preview of the original framing' : 'not present');
      addRow('ICC profile', keepIcc ? 3144 : 0, keepIcc ? 'keep' : 'remove', keepIcc ? 'colour accuracy' : 'may shift colours');
      addRow('XMP / IPTC block', 640, 'remove', 'author, keywords, edit history');
      addRow('Orientation', 4, 'bake-in', 'apply rotation to pixels first');
      const stripBytes = rows.filter((r) => r[2] === 'remove').reduce((a, r) => a + r[1], 0);
      const out = [];
      out.push('METADATA STRIP PLAN');
      out.push('File: ' + fx(mb, 2) + ' MB, EXIF profile about ' + fx(stripBytes / 1024, 1) + ' KB');
      out.push('Removing ' + rows.filter((r) => r[2] === 'remove').length + ' tag groups saves roughly ' + fx(safeDiv(stripBytes, mb * 1048576, 0) * 100, 2) + '% of the file');
      out.push('');
      out.push(table(['tag group', 'bytes', 'action', 'reason'], rows));
      out.push('');
      out.push('COMMANDS');
      out.push('exiftool -all= -tagsfromfile @ -Orientation -ColorSpaceTags -DateTimeOriginal out.jpg');
      out.push('magick in.jpg -strip out.jpg   # blunt: drops ICC too');
      out.push('');
      out.push('AFTER STRIPPING');
      out.push('1. Pixels must carry the rotation, or the image flips in viewers.');
      out.push('2. ' + (keepIcc ? 'Keep the sRGB ICC tag so browsers do not re-interpret colours.' : 'Without ICC data, assume sRGB and check skin tones.'));
      out.push('3. Re-open in two viewers and confirm no location map appears.');
      out.push('4. Publish a fresh filename so cached copies with old metadata are not reused.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 10. colour picker maths                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-color-picker', group: GI, cat: 'image',
    name: 'Colour Value Converter',
    desc: 'Convert a colour between hex, RGB, HSL, CMYK and Lab with contrast checks.',
    fields: [
      { k: 'hex', l: 'Colour', t: 'text', v: '#3B82F6' },
      { k: 'alpha', l: 'Alpha (0-1)', t: 'number', v: 1 },
      { k: 'step', l: 'Tint/shade steps', t: 'number', v: 4 }
    ],
    run: (v) => {
      const hex = S(v.hex, '#3B82F6');
      const rgb = hex2rgb(hex);
      const a = clamp(N(v.alpha, 1), 0, 1);
      const steps = clamp(Math.round(N(v.step, 4)), 1, 10);
      const hsl = rgb2hsl(rgb[0], rgb[1], rgb[2]);
      const cmyk = rgb2cmyk(rgb[0], rgb[1], rgb[2]);
      const lab = rgb2lab(rgb[0], rgb[1], rgb[2]);
      const max = Math.max(rgb[0], rgb[1], rgb[2]), minV = Math.min(rgb[0], rgb[1], rgb[2]);
      const hsvS = max === 0 ? 0 : (max - minV) / max * 100;
      const cw = contrast(rgb[0], rgb[1], rgb[2], 255, 255, 255);
      const cb = contrast(rgb[0], rgb[1], rgb[2], 0, 0, 0);
      const out = [];
      out.push('COLOUR VALUES');
      out.push('Source : ' + hex.toUpperCase());
      out.push(table(['space', 'values'], [
        ['HEX', rgb2hex(rgb[0], rgb[1], rgb[2])],
        ['RGB', rgb[0] + ', ' + rgb[1] + ', ' + rgb[2]],
        ['RGBA', rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + fx(a, 2)],
        ['HSL', fx(hsl[0], 0) + ' deg, ' + fx(hsl[1], 1) + '%, ' + fx(hsl[2], 1) + '%'],
        ['HSV', fx(hsl[0], 0) + ' deg, ' + fx(hsvS, 1) + '%, ' + fx(max / 2.55, 1) + '%'],
        ['CMYK', fx(cmyk[0], 0) + ', ' + fx(cmyk[1], 0) + ', ' + fx(cmyk[2], 0) + ', ' + fx(cmyk[3], 0)],
        ['CIELAB', fx(lab[0], 1) + ', ' + fx(lab[1], 1) + ', ' + fx(lab[2], 1)],
        ['Relative luminance', fx(relLum(rgb[0], rgb[1], rgb[2]) * 100, 2) + '%']
      ]));
      out.push('');
      out.push('CONTRAST (WCAG 2.1)');
      out.push('On white: ' + fx(cw, 2) + ':1 ' + (cw >= 4.5 ? '- passes body text' : cw >= 3 ? '- large text only' : '- fails text'));
      out.push('On black: ' + fx(cb, 2) + ':1 ' + (cb >= 4.5 ? '- passes body text' : cb >= 3 ? '- large text only' : '- fails text'));
      out.push('Nearest CSS colour name: ' + nearestName(rgb[0], rgb[1], rgb[2]));
      out.push('');
      out.push('TINTS AND SHADES');
      const ramp = [];
      for (let i = steps; i >= 1; i--) {
        const l = clamp(hsl[2] + (100 - hsl[2]) * (i / (steps + 1)), 0, 100);
        const c = hsl2rgb(hsl[0], hsl[1], l);
        ramp.push([rgb2hex(c[0], c[1], c[2]), fx(l, 1), fx(contrast(c[0], c[1], c[2], 0, 0, 0), 2)]);
      }
      ramp.push([rgb2hex(rgb[0], rgb[1], rgb[2]), fx(hsl[2], 1), fx(cb, 2)]);
      for (let i = 1; i <= steps; i++) {
        const l = clamp(hsl[2] * (1 - i / (steps + 1)), 0, 100);
        const c = hsl2rgb(hsl[0], hsl[1], l);
        ramp.push([rgb2hex(c[0], c[1], c[2]), fx(l, 1), fx(contrast(c[0], c[1], c[2], 0, 0, 0), 2)]);
      }
      out.push(table(['swatch', 'lightness %', 'vs black'], ramp));
      out.push('');
      out.push('CSS');
      out.push('color: ' + rgb2hex(rgb[0], rgb[1], rgb[2]) + ';');
      out.push('background: rgba(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ', ' + fx(a, 2) + ');');
      out.push('--tone: hsl(' + fx(hsl[0], 0) + ' ' + fx(hsl[1], 0) + '% ' + fx(hsl[2], 0) + '%);');
      return out.join('\n');
    }
  });

  /* small helpers used by later tools */
  function min2(a, b) { return a < b ? a : b; }
  function roundedPath(w, h, r) {
    const x = Math.max(0, w), y = Math.max(0, h), rad = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    return 'M ' + fx(rad, 1) + ',0 H ' + fx(x - rad, 1) + ' A ' + fx(rad, 1) + ',' + fx(rad, 1) + ' 0 0 1 ' + fx(x, 1) + ',' + fx(rad, 1) +
      ' V ' + fx(y - rad, 1) + ' A ' + fx(rad, 1) + ',' + fx(rad, 1) + ' 0 0 1 ' + fx(x - rad, 1) + ',' + fx(y, 1) +
      ' H ' + fx(rad, 1) + ' A ' + fx(rad, 1) + ',' + fx(rad, 1) + ' 0 0 1 0,' + fx(y - rad, 1) +
      ' V ' + fx(rad, 1) + ' A ' + fx(rad, 1) + ',' + fx(rad, 1) + ' 0 0 1 ' + fx(rad, 1) + ',0 Z';
  }

  /* ------------------------------------------------------------------ */
  /* 11. base64 size estimator                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-base64', group: GI, cat: 'image',
    name: 'Base64 Size Estimator',
    desc: 'Predict data-URI length from pixel size and check it against a request budget.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 512 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 512 },
      { k: 'fmt', l: 'Format', t: 'select', v: 'png', opts: ['png', 'jpeg', 'webp'] },
      { k: 'q', l: 'Quality', t: 'number', v: 80 },
      { k: 'budget', l: 'HTML/CSS budget (KB)', t: 'number', v: 100 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 512)));
      const h = Math.max(1, Math.round(N(v.h, 512)));
      const f = S(v.fmt, 'png');
      const q = clamp(Math.round(N(v.q, 80)), 1, 100);
      const budget = Math.max(1, N(v.budget, 100));
      const bpp = f === 'png' ? 2.4 : f === 'webp' ? 0.0045 * Math.pow(q, 1.4) * 0.7 : 0.0045 * Math.pow(q, 1.4);
      const bytes = Math.max(1, Math.round(w * h * bpp / 8));
      const b64 = Math.ceil(bytes / 3) * 4;
      const prefix = 'data:image/' + f + ';base64,';
      const uri = b64 + prefix.length;
      const out = [];
      out.push('BASE64 / DATA URI SIZE');
      out.push('Image      : ' + w + ' x ' + h + ' px, ' + f.toUpperCase() + (f === 'png' ? ' lossless' : ' q' + q));
      out.push('Raw bytes  : ' + fx(bytes / 1024, 1) + ' KB');
      out.push('Base64 body: ' + b64.toLocaleString('en-IN') + ' chars (adds 33.3% + padding)');
      out.push('Data URI   : ' + uri.toLocaleString('en-IN') + ' chars, prefix ' + prefix.length + ' chars');
      out.push('Gzip note  : base64 compresses poorly; budget about ' + fx(uri * 0.78 / 1024, 1) + ' KB after transfer compression');
      out.push('');
      out.push('BUDGET CHECK (' + fx(budget, 0) + ' KB)');
      const fits = uri / 1024 <= budget;
      out.push(fits ? 'Inline form fits: ' + fx(budget - uri / 1024, 1) + ' KB left for markup.' : 'Inline form is over by ' + fx(uri / 1024 - budget, 1) + ' KB. Use a file URL instead.');
      out.push('At this size you can inline ' + Math.max(0, Math.floor(budget * 1024 / uri)) + ' copies of the image.');
      out.push('');
      out.push('SNIPPETS');
      out.push('<img src="' + prefix + '...' + '" width="' + w + '" height="' + h + '" alt="">');
      out.push('background-image: url("' + prefix + '...");');
      out.push('.icon { background-size: ' + w + 'px ' + h + 'px; }');
      out.push('');
      out.push('TRADE-OFFS');
      out.push('Base64 costs 33% more bytes and blocks CSS parsing; it saves one request.');
      out.push('Below ' + fx(2, 1) + ' KB inline is worthwhile; above 10 KB prefer a cached asset.');
      out.push('Decoded memory is ' + fx(w * h * 4 / 1048576, 2) + ' MB per copy on the page.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 12. favicon set                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-favicon', group: GI, cat: 'image',
    name: 'Favicon Set Builder',
    desc: 'Generate every icon size, the HTML tags and maskable safe-zone maths.',
    fields: [
      { k: 'brand', l: 'Brand initials', t: 'text', v: 'SC' },
      { k: 'bg', l: 'Background colour', t: 'text', v: '#4F46E5' },
      { k: 'fg', l: 'Mark colour', t: 'text', v: '#FFFFFF' },
      { k: 'shape', l: 'Shape', t: 'select', v: 'rounded', opts: ['square', 'rounded', 'circle'] },
      { k: 'size', l: 'Source square (px)', t: 'number', v: 1024 }
    ],
    run: (v) => {
      const brand = S(v.brand, 'SC').slice(0, 3).toUpperCase();
      const bg = S(v.bg, '#4F46E5');
      const fg = S(v.fg, '#FFFFFF');
      const shape = S(v.shape, 'rounded');
      const size = clamp(Math.round(N(v.size, 1024)), 16, 4096);
      const b = hex2rgb(bg), f2 = hex2rgb(fg);
      const ratio = contrast(b[0], b[1], b[2], f2[0], f2[1], f2[2]);
      const rows = [
        ['favicon.ico', '16, 32, 48', 'browser tab, legacy'],
        ['favicon-32.png', '32', 'taskbar shortcuts'],
        ['favicon-48.png', '48', 'Windows site icon'],
        ['apple-touch-icon.png', '180', 'iOS home screen'],
        ['icon-192.png', '192', 'Android home screen'],
        ['icon-512.png', '512', 'PWA splash'],
        ['maskable-512.png', '512', 'Android adaptive, 40% padding'],
        ['og-icon.png', '1200', 'social card fallback']
      ];
      const out = [];
      out.push('FAVICON SET');
      out.push('Mark   : "' + brand + '" on ' + bg + ' in ' + fg + ' (' + shape + ')');
      out.push('Master : ' + size + ' x ' + size + ' px; letter colour contrast ' + fx(ratio, 2) + ':1 ' + (ratio >= 4.5 ? '(good)' : '(raise contrast for 16 px legibility)'));
      out.push('');
      out.push('FILES TO EXPORT');
      out.push(table(['file', 'px', 'purpose'], rows));
      out.push('');
      out.push('MASKABLE SAFE ZONE');
      out.push('Canvas 512 px, safe circle diameter 409.6 px (80%), inner content ' + fx(512 * 0.6, 0) + ' px centred.');
      out.push('Keep the mark inside a ' + fx(512 * 0.8, 0) + ' px square before the circular mask crops it.');
      out.push('');
      out.push('HTML');
      out.push('<link rel="icon" href="/favicon.ico" sizes="any">');
      out.push('<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">');
      out.push('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">');
      out.push('<link rel="manifest" href="/site.webmanifest">');
      out.push('<meta name="theme-color" content="' + bg + '">');
      out.push('');
      out.push('SIZING NOTES');
      out.push('At 16 px the mark has ' + fx(size / 16, 1) + ' source pixels per output pixel; drop thin strokes below 2 px at master scale.');
      out.push('Set border radius to ' + (shape === 'circle' ? '50%' : shape === 'rounded' ? fx(22, 0) + '%' : '0') + ' so the tab icon matches the brand tile.');
      out.push('Rasterise the .ico with 16, 32 and 48 frames - one bitmap does not scale cleanly.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 13. ID photo specs                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-id-photo', group: GI, cat: 'image',
    name: 'ID Photo Spec Sheet',
    desc: 'Exact millimetre, pixel and head-height figures for common ID photos.',
    fields: [
      { k: 'doc', l: 'Document', t: 'select', v: 'in-passport', opts: ['in-passport', 'us-passport', 'schengen', 'in-pan', 'in-visa', 'uk-passport', 'custom'] },
      { k: 'cw', l: 'Custom width (mm)', t: 'number', v: 35 },
      { k: 'ch', l: 'Custom height (mm)', t: 'number', v: 45 },
      { k: 'dpi', l: 'DPI', t: 'number', v: 300 },
      { k: 'head', l: 'Head height (% of frame)', t: 'number', v: 75 },
      { k: 'sheet', l: 'Print sheet', t: 'select', v: '4x6', opts: ['4x6', 'A4', 'Letter'] }
    ],
    run: (v) => {
      const docs = {
        'in-passport': [35, 45, 'India passport / OCI'],
        'us-passport': [51, 51, 'US passport 2 x 2 in'],
        'schengen': [35, 45, 'Schengen visa'],
        'in-pan': [25, 35, 'India PAN card'],
        'in-visa': [51, 51, 'India visa 2 x 2 in'],
        'uk-passport': [35, 45, 'UK passport']
      };
      const key = S(v.doc, 'in-passport');
      let wmm = 35, hmm = 45, label = 'Custom';
      if (key !== 'custom' && docs[key]) { wmm = docs[key][0]; hmm = docs[key][1]; label = docs[key][2]; }
      else { wmm = clamp(N(v.cw, 35), 5, 300); hmm = clamp(N(v.ch, 45), 5, 300); }
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const headPct = clamp(N(v.head, 75), 30, 95);
      const sheet = S(v.sheet, '4x6');
      const sheetMM = sheet === 'A4' ? [210, 297] : sheet === 'Letter' ? [215.9, 279.4] : [101.6, 152.4];
      const wp = mm2px(wmm, dpi), hp = mm2px(hmm, dpi);
      const headPx = Math.round(hp * headPct / 100);
      const eyeLine = Math.round(hp * 0.42);
      const marginMM = 3;
      const perRow = Math.max(0, Math.floor((sheetMM[0] - marginMM) / (wmm + marginMM)));
      const perCol = Math.max(0, Math.floor((sheetMM[1] - marginMM) / (hmm + marginMM)));
      const out = [];
      out.push('ID PHOTO SPEC');
      out.push('Document : ' + label + ' (' + fx(wmm, 1) + ' x ' + fx(hmm, 1) + ' mm)');
      out.push('Pixels   : ' + wp + ' x ' + hp + ' px at ' + fx(dpi, 0) + ' DPI');
      out.push('Ratio    : ' + aspect(wp, hp) + '; head height ' + fx(headPct, 0) + '% = ' + headPx + ' px');
      out.push('Eye line : about ' + eyeLine + ' px from the top (' + fx(eyeLine / hp * 100, 1) + '%)');
      out.push('Face crop: keep the face centred within ' + Math.round(wp * 0.62) + ' px wide, chin above ' + Math.round(hp * 0.88) + ' px.');
      out.push('');
      out.push('PRINT SHEET (' + sheet + ', ' + fx(sheetMM[0], 0) + ' x ' + fx(sheetMM[1], 0) + ' mm)');
      out.push('Grid   : ' + perRow + ' across x ' + perCol + ' down = ' + perRow * perCol + ' copies per sheet');
      out.push('Sheet px at ' + fx(dpi, 0) + ' DPI: ' + mm2px(sheetMM[0], dpi) + ' x ' + mm2px(sheetMM[1], dpi));
      out.push('Cut gap: ' + marginMM + ' mm white border between photos');
      out.push('');
      out.push('CHECKS');
      out.push('Background ' + (key === 'us-passport' || key === 'in-visa' ? 'plain white, no shadows' : 'plain white or very light') + '.');
      out.push('No glasses glare, no head covering except religious, neutral expression, both ears visible where required.');
      out.push('File size limits for uploads are commonly 20 KB to 1 MB; export JPEG q' + (hp > 600 ? '85' : '90') + '.');
      out.push('Colour: sRGB, 24-bit, no filters, no beauty retouching that changes skin texture.');
      out.push('Keep a full-resolution master plus this cropped copy; reprints at 600 DPI need ' + mm2px(wmm, 600) + ' x ' + mm2px(hmm, 600) + ' px.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 14. compress to a target size                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-compress-to-size', group: GI, cat: 'image',
    name: 'Compress To Target Size',
    desc: 'Solve the bits-per-pixel budget and quality ladder for a hard size limit.',
    fields: [
      { k: 'kb', l: 'Target size (KB)', t: 'number', v: 200 },
      { k: 'w', l: 'Width (px)', t: 'number', v: 2400 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 1600 },
      { k: 'fmt', l: 'Format', t: 'select', v: 'jpeg', opts: ['jpeg', 'webp', 'avif'] },
      { k: 'minq', l: 'Minimum quality', t: 'number', v: 45 }
    ],
    run: (v) => {
      const kb = Math.max(1, N(v.kb, 200));
      const w = Math.max(1, Math.round(N(v.w, 2400)));
      const h = Math.max(1, Math.round(N(v.h, 1600)));
      const f = S(v.fmt, 'jpeg');
      const minq = clamp(Math.round(N(v.minq, 45)), 1, 90);
      const fMult = f === 'webp' ? 0.7 : f === 'avif' ? 0.52 : 1;
      const bppOf = (q) => 0.0045 * Math.pow(q, 1.4) * fMult;
      const kbOf = (q, ww, hh) => ww * hh * bppOf(q) / 8192;
      const neededBpp = safeDiv(kb * 8192, w * h, 0);
      const impliedQ = Math.pow(safeDiv(neededBpp, 0.0045 * fMult, 0), 1 / 1.4);
      let fitQ = 0;
      for (let q = 1; q <= 99; q++) if (kbOf(q, w, h) <= kb) fitQ = q;
      const scale = Math.sqrt(safeDiv(kb, kbOf(80, w, h), 1));
      const nw = Math.max(1, Math.round(w * Math.min(1, scale)));
      const nh = Math.max(1, Math.round(h * Math.min(1, scale)));
      const out = [];
      out.push('TARGET SIZE SOLVER');
      out.push('Goal   : ' + humanKB(kb) + ' from ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP) as ' + f.toUpperCase());
      out.push('Budget : ' + fx(neededBpp, 3) + ' bits/px; this corresponds to about q' + fx(impliedQ, 0) + ' on the model.');
      out.push('');
      out.push('QUALITY LADDER');
      const rows = [];
      [minq, 55, 65, 75, 85, 92].map((q) => clamp(q, 1, 99)).forEach((q) => {
        const k = kbOf(q, w, h);
        rows.push(['q' + q, fx(bppOf(q), 3), humanKB(k), k <= kb ? 'fits' : 'over by ' + humanKB(k - kb)]);
      });
      out.push(table(['setting', 'bits/px', 'size', 'verdict'], rows));
      out.push('');
      out.push('PLAN A - SAME PIXELS');
      out.push(fitQ >= minq ? 'Use q' + fitQ + ' (~' + humanKB(kbOf(fitQ, w, h)) + '). Keep resolution, accept slightly softer detail.' :
        'No quality at full size fits above the floor of q' + minq + '. Smallest possible is ' + humanKB(kbOf(minq, w, h)) + ' at q' + minq + '.');
      out.push('');
      out.push('PLAN B - RESIZE');
      out.push('At q80, shrink to ' + nw + ' x ' + nh + ' px (' + fx(safeDiv(nw, w, 0) * 100, 1) + '% scale) for ~' + humanKB(kbOf(80, nw, nh)) + '.');
      out.push('Sharpen after resize with radius 0.6-0.8 px, amount 60-90%.');
      out.push('');
      out.push('ITERATION LOOP');
      out.push('1. Export q' + fitQ + ' and read the real byte count.');
      out.push('2. If over, drop quality 5 points and re-check; below 3 rounds the model is within tolerance.');
      out.push('3. If still over after q' + minq + ', cut linear dimensions by ' + fx(Math.sqrt(safeDiv(kb, kbOf(minq, w, h), 1)) * 100, 1) + '% and repeat.');
      out.push('Always compare at 100% zoom - the numbers do not judge banding in skies.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 15. white background removal                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-remove-white', group: GI, cat: 'image',
    name: 'White Background Key',
    desc: 'Compute a clean white-to-alpha curve while keeping pale detail.',
    fields: [
      { k: 'thr', l: 'White threshold (0-255)', t: 'number', v: 235 },
      { k: 'soft', l: 'Softness', t: 'number', v: 18 },
      { k: 'ink', l: 'Keep ink darker than', t: 'number', v: 90 },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 2000 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 2000 }
    ],
    run: (v) => {
      const thr = clamp(Math.round(N(v.thr, 235)), 1, 255);
      const soft = clamp(Math.round(N(v.soft, 18)), 1, 120);
      const ink = clamp(Math.round(N(v.ink, 90)), 0, 255);
      const w = Math.max(1, Math.round(N(v.w, 2000)));
      const h = Math.max(1, Math.round(N(v.h, 2000)));
      const lo = Math.max(0, thr - soft);
      const alphaAt = (g) => c255(clamp((thr - g) / Math.max(1, thr - lo), 0, 1) * 255);
      const out = [];
      out.push('WHITE TO ALPHA KEY');
      out.push('Image      : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP)');
      out.push('White point: ' + thr + ', fully clear below grey ' + lo + ' (softness ' + soft + ')');
      out.push('Ink floor  : anything darker than ' + ink + ' stays fully opaque');
      out.push('Gamma      : alpha = ((thr - g) / ' + Math.max(1, thr - lo) + ') ^ 1.0, clamped to 0..1');
      out.push('');
      out.push('SAMPLE MAPPING');
      out.push(table(['input grey', 'alpha', 'what happens'], [255, 250, 245, thr, Math.round((thr + lo) / 2), lo, 128, 64].map((g) => {
        const a = alphaAt(g);
        return [g, a, a === 0 ? 'background removed' : a === 255 ? 'detail kept' : 'partial edge'];
      })));
      out.push('');
      out.push('PIXEL LOOP');
      out.push('const g = Math.min(r, gCh, b);            // min channel kills colour fringes');
      out.push('const a = clamp((' + thr + ' - g) / ' + Math.max(1, thr - lo) + ', 0, 1);');
      out.push('out.a = a * 255; out.r = r; out.g = gCh; out.b = b;');
      out.push('');
      out.push('CLEAN-UP');
      out.push('Erode the mask 1 px then feather 1 px to remove the light halo on scanned edges.');
      out.push('Raise threshold to ' + Math.min(255, thr + 8) + ' if paper texture remains; lower softness to ' + Math.max(1, soft - 8) + ' if pale strokes vanish.');
      out.push('Check on a mid-grey background: any grey fringe means the matte should be premultiplied.');
      out.push('Output ' + w + ' x ' + h + ' PNG with alpha; estimated size ' + humanKB(w * h * 1.6 / 8192) + '.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 16. collage layout                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-collage', group: GI, cat: 'image',
    name: 'Collage Layout Engine',
    desc: 'Plan a grid, mosaic or strip collage with exact box geometry.',
    fields: [
      { k: 'n', l: 'Photos', t: 'number', v: 5 },
      { k: 'style', l: 'Style', t: 'select', v: 'mosaic', opts: ['grid', 'mosaic', 'strip'] },
      { k: 'w', l: 'Canvas width (px)', t: 'number', v: 1600 },
      { k: 'ar', l: 'Canvas aspect (w/h)', t: 'number', v: 1.25 },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 14 },
      { k: 'pad', l: 'Outer padding (px)', t: 'number', v: 24 }
    ],
    run: (v) => {
      const n = clamp(Math.round(N(v.n, 5)), 1, 20);
      const style = S(v.style, 'mosaic');
      const W = Math.max(1, Math.round(N(v.w, 1600)));
      const ar = clamp(N(v.ar, 1.25), 0.2, 5);
      const gap = Math.max(0, Math.round(N(v.gap, 14)));
      const pad = Math.max(0, Math.round(N(v.pad, 24)));
      const H = Math.round(W / ar);
      const innerW = Math.max(1, W - 2 * pad), innerH = Math.max(1, H - 2 * pad);
      const boxes = [];
      if (style === 'strip') {
        const cw = (innerW - gap * (n - 1)) / n;
        for (let i = 0; i < n; i++) boxes.push([pad + i * (cw + gap), pad, cw, innerH]);
      } else if (style === 'grid') {
        const cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols);
        const cw = (innerW - gap * (cols - 1)) / cols, ch = (innerH - gap * (rows - 1)) / rows;
        for (let i = 0; i < n; i++) {
          const c = i % cols, r = Math.floor(i / cols);
          boxes.push([pad + c * (cw + gap), pad + r * (ch + gap), cw, ch]);
        }
      } else {
        const heroW = (innerW - gap) * 0.62;
        boxes.push([pad, pad, heroW, innerH]);
        const rest = n - 1;
        const colW = innerW - gap - heroW;
        const rowsR = Math.max(1, rest <= 2 ? rest : Math.ceil(rest / 2));
        const colsR = rest <= 2 ? 1 : 2;
        const cw = (colW - gap * (colsR - 1)) / colsR;
        const ch = (innerH - gap * (rowsR - 1)) / rowsR;
        for (let i = 0; i < rest; i++) {
          const c = i % colsR, r = Math.floor(i / colsR);
          boxes.push([pad + heroW + gap + c * (cw + gap), pad + r * (ch + gap), cw, ch]);
        }
      }
      const rows = boxes.slice(0, 10).map((b, i) => [i + 1, Math.round(b[0]), Math.round(b[1]), Math.round(b[2]), Math.round(b[3]), aspect(Math.round(b[2]), Math.round(b[3]))]);
      const coverage = boxes.reduce((s, b) => s + b[2] * b[3], 0) / (W * H);
      const out = [];
      out.push('COLLAGE PLAN');
      out.push('Canvas : ' + W + ' x ' + H + ' px (' + fx(W * H / 1e6, 2) + ' MP, ' + aspect(W, H) + ')');
      out.push('Style  : ' + style + ', ' + n + ' photos, gap ' + gap + ' px, padding ' + pad + ' px');
      out.push('Fill   : ' + fx(coverage * 100, 1) + '% of the canvas, ' + fx((1 - coverage) * 100, 1) + '% gaps and margins');
      out.push('');
      out.push('BOXES (x, y, w, h)');
      out.push(table(['#', 'x', 'y', 'w', 'h', 'ratio'], rows));
      if (boxes.length > 10) out.push('... ' + (boxes.length - 10) + ' more boxes follow the same pattern');
      out.push('');
      out.push('HTML/CSS SHELL');
      out.push('<div class="collage">');
      for (let i = 0; i < Math.min(boxes.length, 4); i++) {
        const b = boxes[i];
        out.push('<img src="p' + (i + 1) + '.jpg" style="left:' + Math.round(b[0]) + 'px;top:' + Math.round(b[1]) + 'px;width:' + Math.round(b[2]) + 'px;height:' + Math.round(b[3]) + 'px">');
      }
      if (boxes.length > 4) out.push('<!-- ... ' + (boxes.length - 4) + ' more -->');
      out.push('</div>');
      out.push('.collage { position: relative; width: ' + W + 'px; height: ' + H + 'px; background: #fff; }');
      out.push('.collage img { position: absolute; object-fit: cover; border-radius: 6px; }');
      out.push('');
      out.push('EXPORT');
      out.push('2x render: ' + W * 2 + ' x ' + H * 2 + ' px. Each photo should arrive at least ' + Math.round(boxes[0][2] * 2) + ' px wide on its long edge.');
      out.push('Print: at 300 DPI the canvas is ' + fx(px2mm(W, 300) / 10, 1) + ' x ' + fx(px2mm(H, 300) / 10, 1) + ' cm.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 17. screenshot presentation                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-screenshot-beautify', group: GI, cat: 'image',
    name: 'Screenshot Beautifier Spec',
    desc: 'Frame a raw screenshot with padding, radius, shadow and gradient backdrop.',
    fields: [
      { k: 'sw', l: 'Screenshot width (px)', t: 'number', v: 1280 },
      { k: 'sh', l: 'Screenshot height (px)', t: 'number', v: 800 },
      { k: 'pad', l: 'Padding (px)', t: 'number', v: 64 },
      { k: 'r', l: 'Corner radius (px)', t: 'number', v: 18 },
      { k: 'bg1', l: 'Gradient start', t: 'text', v: '#6366F1' },
      { k: 'bg2', l: 'Gradient end', t: 'text', v: '#0EA5E9' },
      { k: 'shadow', l: 'Shadow strength (0-1)', t: 'number', v: 0.35 },
      { k: 'scale', l: 'Export scale', t: 'number', v: 2 }
    ],
    run: (v) => {
      const sw = Math.max(1, Math.round(N(v.sw, 1280)));
      const sh = Math.max(1, Math.round(N(v.sh, 800)));
      const pad = clamp(Math.round(N(v.pad, 64)), 0, 400);
      const r = clamp(Math.round(N(v.r, 18)), 0, 200);
      const bg1 = S(v.bg1, '#6366F1'), bg2 = S(v.bg2, '#0EA5E9');
      const sh2 = clamp(N(v.shadow, 0.35), 0, 1);
      const scale = clamp(N(v.scale, 2), 1, 4);
      const W = sw + pad * 2, H = sh + pad * 2;
      const blur = Math.round(40 + 60 * sh2);
      const yOff = Math.round(18 + 26 * sh2);
      const alpha = fx(0.18 + 0.35 * sh2, 2);
      const c1 = hex2rgb(bg1), c2 = hex2rgb(bg2);
      const mid = rgb2hex((c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2, (c1[2] + c2[2]) / 2);
      const out = [];
      out.push('SCREENSHOT PRESENTATION');
      out.push('Canvas  : ' + W + ' x ' + H + ' px, padding ' + pad + ' px on every side');
      out.push('Export  : ' + W * scale + ' x ' + H * scale + ' px at ' + fx(scale, 1) + 'x');
      out.push('Window  : ' + sw + ' x ' + sh + ' px at (' + pad + ', ' + pad + '), radius ' + r + ' px');
      out.push('Backdrop: linear-gradient(135deg, ' + bg1 + ', ' + bg2 + '), midpoint ' + mid);
      out.push('Shadow  : 0 ' + yOff + 'px ' + blur + 'px rgba(2, 6, 23, ' + alpha + ')');
      out.push('Pixel share of the screenshot: ' + fx(safeDiv(sw * sh, W * H, 0) * 100, 1) + '%');
      out.push('');
      out.push('CSS');
      out.push('.shot { width: ' + W + 'px; height: ' + H + 'px; display: grid; place-items: center;');
      out.push('  background: linear-gradient(135deg, ' + bg1 + ', ' + bg2 + '); }');
      out.push('.shot img { width: ' + sw + 'px; height: auto; border-radius: ' + r + 'px;');
      out.push('  box-shadow: 0 ' + yOff + 'px ' + blur + 'px rgba(2, 6, 23, ' + alpha + '), 0 0 0 1px rgba(255,255,255,.12) inset; }');
      out.push('');
      out.push('SOCIAL PRESETS');
      out.push(table(['use', 'target px', 'fit'], [
        ['Open Graph', '1200 x 630', fx(safeDiv(W, H, 0), 2) + ' vs 1.91 - ' + (W / H > 1.9 ? 'crop sides' : 'add backdrop')],
        ['Instagram square', '1080 x 1080', 'pad the frame to 1:1'],
        ['Story', '1080 x 1920', 'place the shot in the upper third']
      ]));
      out.push('');
      out.push('TIPS');
      out.push('Keep the shadow alpha under 0.45 or the screenshot looks detached from the page.');
      out.push('Add a 1 px inner highlight border to separate dark screenshots from dark gradients.');
      out.push('Export PNG for flat UI, WebP q88 if the file must stay small.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 18. pencil sketch settings                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-sketch', group: GI, cat: 'image',
    name: 'Sketch Filter Settings',
    desc: 'Derive edge, blur and dodge values for a pencil-sketch look.',
    fields: [
      { k: 'px', l: 'Working long edge (px)', t: 'number', v: 2000 },
      { k: 'strength', l: 'Line strength (1-10)', t: 'number', v: 6 },
      { k: 'detail', l: 'Detail (1-10)', t: 'number', v: 5 },
      { k: 'paper', l: 'Paper tint', t: 'text', v: '#F7F3E8' }
    ],
    run: (v) => {
      const px = clamp(Math.round(N(v.px, 2000)), 200, 8000);
      const strength = clamp(N(v.strength, 6), 1, 10);
      const detail = clamp(N(v.detail, 5), 1, 10);
      const paper = S(v.paper, '#F7F3E8');
      const blur = Math.max(1, Math.round(0.6 + (10 - detail) * 0.45));
      const threshold = Math.round(180 - strength * 10);
      const dodge = fx(0.55 + strength * 0.045, 2);
      const ops = px * px * (blur * 2 + 3) * 2;
      const out = [];
      out.push('PENCIL SKETCH SETTINGS');
      out.push('Canvas     : ' + px + ' x ' + px + ' px working space');
      out.push('Line weight: strength ' + fx(strength, 1) + '/10 -> edge gain ' + threshold + ', dodge ' + dodge);
      out.push('Grain      : detail ' + fx(detail, 1) + '/10 -> blur radius ' + blur + ' px before division');
      out.push('Paper      : ' + paper + ' (' + rgb2hex.apply(null, hex2rgb(paper)) + ')');
      out.push('Work       : about ' + fx(ops / 1e6, 1) + ' million pixel passes');
      out.push('');
      out.push('PIPELINE');
      out.push('1. Desaturate with 0.30 R + 0.59 G + 0.11 B.');
      out.push('2. Duplicate, invert, blur radius ' + blur + ' px.');
      out.push('3. Colour dodge: base / (255 - blurred), scale by ' + dodge + '.');
      out.push('4. Multiply the result over the paper colour and clip at ' + threshold + ' for ink.');
      out.push('');
      out.push('SVG FILTER');
      out.push('<filter id="pencil"><feColorMatrix type="saturate" values="0"/>');
      out.push('<feGaussianBlur stdDeviation="' + fx(blur / 2, 1) + '"/><feComposite operator="arithmetic" k1="0" k2="1.9" k3="-1" k4="0"/></filter>');
      out.push('');
      out.push('LINE BEHAVIOUR');
      out.push(table(['strength', 'edge gain', 'dodge', 'look'], [3, 5, 7, 9].map((s) => [s, 180 - s * 10, fx(0.55 + s * 0.045, 2), s <= 3 ? 'faint underdrawing' : s <= 5 ? 'graphite study' : s <= 7 ? 'illustration ink' : 'heavy charcoal'])));
      out.push('');
      out.push('Notes: sharpen 0.5 px after the dodge step; keep the paper tint below 6% saturation so it does not read as yellow.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 19. background blur optics                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-blur-background', group: GI, cat: 'image',
    name: 'Background Blur Estimator',
    desc: 'Convert aperture, focal length and distances into blur-disc and pixel blur.',
    fields: [
      { k: 'f', l: 'Focal length (mm)', t: 'number', v: 50 },
      { k: 'ap', l: 'Aperture f-number', t: 'number', v: 1.8 },
      { k: 's', l: 'Focus distance (m)', t: 'number', v: 2.5 },
      { k: 'db', l: 'Background distance (m)', t: 'number', v: 8 },
      { k: 'sensor', l: 'Sensor', t: 'select', v: 'ff', opts: ['ff', 'apsc', 'mft', 'one-inch', 'phone'] },
      { k: 'ph', l: 'Image height (px)', t: 'number', v: 4000 }
    ],
    run: (v) => {
      const f = clamp(N(v.f, 50), 4, 800);
      const ap = clamp(N(v.ap, 1.8), 0.7, 32);
      const s = clamp(N(v.s, 2.5), 0.1, 1000) * 1000;
      const db = clamp(N(v.db, 8), 0.1, 5000) * 1000;
      const sensor = S(v.sensor, 'ff');
      const sh = sensor === 'apsc' ? 15.6 : sensor === 'mft' ? 13 : sensor === 'one-inch' ? 8.8 : sensor === 'phone' ? 5.6 : 24;
      const ph = clamp(Math.round(N(v.ph, 4000)), 100, 12000);
      const coc = (f * f) / (ap * Math.max(0.1, s - f)) * Math.max(0, (db - s)) / Math.max(1, db);
      const px = coc / sh * ph;
      const dofNear = (s * f * f) / (f * f + ap * 0.03 * (s - f));
      const dofFar = (s * f * f) / (f * f - ap * 0.03 * (s - f));
      const out = [];
      out.push('DEPTH OF FIELD / BLUR');
      out.push('Lens       : ' + fx(f, 0) + ' mm at f/' + fx(ap, 1) + ' on a ' + fx(sh, 1) + ' mm tall sensor');
      out.push('Focus at   : ' + fx(s / 1000, 2) + ' m, background at ' + fx(db / 1000, 2) + ' m');
      out.push('Blur disc  : ' + fx(coc * 1000, 1) + ' micrometres at the background = ' + fx(px, 1) + ' px in a ' + ph + ' px tall frame');
      out.push('Depth of field: ' + fx(Math.max(0, (dofNear)) / 1000, 2) + ' m to ' + fx(dofFar / 1000, 2) + ' m (about ' + fx(Math.abs(dofFar - dofNear) / 1000, 2) + ' m deep)');
      out.push('Verdict    : ' + (px > 18 ? 'background melts away' : px > 8 ? 'clearly separated' : px > 3 ? 'mild separation' : 'almost everything sharp'));
      out.push('');
      out.push('APERTURE SWEEP');
      out.push(table(['f-number', 'blur disc (um)', 'blur px', 'separation'], [1.4, 1.8, 2.8, 4, 5.6, 8, 11].map((a) => {
        const c = (f * f) / (a * Math.max(0.1, s - f)) * Math.max(0, (db - s)) / Math.max(1, db);
        const p = c / sh * ph;
        return ['f/' + a, fx(c * 1000, 1), fx(p, 1), p > 18 ? 'strong' : p > 8 ? 'clear' : p > 3 ? 'mild' : 'flat'];
      })));
      out.push('');
      out.push('MATCHING A SOFTWARE BLUR');
      out.push('CSS backdrop-filter: blur(' + fx(px / 2, 1) + 'px) approximates the optical result in a 1x screenshot.');
      out.push('At ' + fx(ph / 1000, 1) + 'k pixel height use about ' + fx(px / 2, 1) + ' px; double it for 2x exports.');
      out.push('Add a 0.3 px noise layer after blurring so the background does not look plastic.');
      out.push('');
      out.push('Levers, in order of effect: background distance (' + fx(safeDiv(db - s, db, 0) * 100, 0) + '% of the depth), then aperture, then focal length.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 20. before/after comparison                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-compare', group: GI, cat: 'image',
    name: 'Before/After Slider Spec',
    desc: 'Generate the geometry and markup for an image comparison slider.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 1200 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 800 },
      { k: 'gap', l: 'Divider width (px)', t: 'number', v: 3 },
      { k: 'labelA', l: 'Left label', t: 'text', v: 'Before' },
      { k: 'labelB', l: 'Right label', t: 'text', v: 'After' },
      { k: 'accent', l: 'Handle colour', t: 'text', v: '#F8FAFC' },
      { k: 'pos', l: 'Start position (%)', t: 'number', v: 50 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 1200)));
      const h = Math.max(1, Math.round(N(v.h, 800)));
      const gap = clamp(Math.round(N(v.gap, 3)), 1, 20);
      const la = S(v.labelA, 'Before');
      const lb = S(v.labelB, 'After');
      const accent = S(v.accent, '#F8FAFC');
      const pos = clamp(N(v.pos, 50), 0, 100);
      const handle = Math.max(24, Math.round(Math.min(w, h) * 0.055));
      const out = [];
      out.push('COMPARISON SLIDER');
      out.push('Frame   : ' + w + ' x ' + h + ' px (' + aspect(w, h) + '), divider ' + gap + ' px');
      out.push('Start   : ' + fx(pos, 0) + '% -> clip at ' + Math.round(w * pos / 100) + ' px from the left');
      out.push('Handle  : ' + handle + ' px circle, ' + (handle + 8) + ' px hit area, colour ' + accent);
      out.push('Labels  : "' + la + '" left, "' + lb + '" right, pill padding 6 x 12 px, 12 px uppercase text');
      out.push('');
      out.push('MARKUP');
      out.push('<div class="cmp"><img src="before.jpg" alt="' + la + '">');
      out.push('  <div class="cmp-top"><img src="after.jpg" alt="' + lb + '"></div>');
      out.push('  <input class="cmp-range" type="range" min="0" max="100" value="' + fx(pos, 0) + '" aria-label="Reveal amount">');
      out.push('  <span class="cmp-handle" aria-hidden="true"></span></div>');
      out.push('');
      out.push('CSS');
      out.push('.cmp { position: relative; width: ' + w + 'px; height: ' + h + 'px; overflow: hidden; touch-action: pan-y; }');
      out.push('.cmp img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }');
      out.push('.cmp-top { position: absolute; inset: 0; clip-path: inset(0 0 0 ' + fx(pos, 0) + '%); }');
      out.push('.cmp-range { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: ew-resize; }');
      out.push('.cmp-handle { position: absolute; top: 50%; left: ' + fx(pos, 0) + '%; width: ' + handle + 'px; height: ' + handle + 'px;');
      out.push('  margin: -' + Math.round(handle / 2) + 'px 0 0 -' + Math.round(handle / 2) + 'px; border-radius: 50%;');
      out.push('  background: ' + accent + '; box-shadow: 0 0 0 ' + gap + 'px rgba(15,23,42,.35); pointer-events: none; }');
      out.push('');
      out.push('BEHAVIOUR');
      out.push('Keyboard: arrow keys step 2%, Home/End jump to 0/100. Announce the current percentage.');
      out.push('Drive the clip-path from the range value so both images stay pixel aligned - never resize them.');
      out.push('Use identical crops and export sizes for both frames (' + w + ' x ' + h + ' px).');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 21. QR code print spec                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-qr-scan', group: GI, cat: 'image',
    name: 'QR Print & Scan Spec',
    desc: 'Pick a QR version from payload length and size it for a scan distance.',
    fields: [
      { k: 'len', l: 'Payload length (characters)', t: 'number', v: 120 },
      { k: 'ec', l: 'Error correction', t: 'select', v: 'M', opts: ['L', 'M', 'Q', 'H'] },
      { k: 'dist', l: 'Scan distance (cm)', t: 'number', v: 40 },
      { k: 'dpi', l: 'Print DPI', t: 'number', v: 300 },
      { k: 'minmod', l: 'Min module (mm)', t: 'number', v: 0.4 }
    ],
    run: (v) => {
      const len = clamp(Math.round(N(v.len, 120)), 1, 2900);
      const ec = S(v.ec, 'M').toUpperCase();
      const dist = clamp(N(v.dist, 40), 5, 2000);
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const minmod = clamp(N(v.minmod, 0.4), 0.1, 10);
      const cap = {
        1: [17, 14, 11, 7], 2: [32, 26, 20, 14], 3: [53, 42, 32, 24], 4: [78, 62, 46, 34],
        5: [106, 84, 60, 44], 6: [134, 106, 74, 58], 7: [154, 122, 86, 64], 8: [192, 152, 108, 84],
        9: [230, 180, 130, 98], 10: [271, 213, 151, 119], 15: [520, 412, 292, 224],
        20: [858, 666, 482, 382], 25: [1273, 1000, 724, 568], 30: [1732, 1370, 982, 742],
        35: [2208, 1750, 1270, 970], 40: [2953, 2331, 1663, 1273]
      };
      const idx = ec === 'L' ? 0 : ec === 'Q' ? 2 : ec === 'H' ? 3 : 1;
      let version = 40;
      const keys = Object.keys(cap).map(Number).sort((a, b) => a - b);
      for (let i = 0; i < keys.length; i++) {
        if (cap[keys[i]][idx] >= len) { version = keys[i]; break; }
      }
      const modules = 21 + 4 * (version - 1);
      const totalMods = modules + 8;
      const widthDist = dist * 2;
      const printWidth = Math.max(totalMods * minmod, widthDist);
      const moduleMM = printWidth / totalMods;
      const px = Math.round(printWidth / 25.4 * dpi);
      const modulePx = Math.max(1, Math.round(moduleMM / 25.4 * dpi));
      const out = [];
      out.push('QR CODE SPEC');
      out.push('Payload    : ' + len + ' characters, ' + ec + ' error correction');
      out.push('Version    : ' + version + ' (' + modules + ' x ' + modules + ' modules, ' + (cap[version] ? cap[version][idx] : 'n/a') + ' byte capacity)');
      out.push('Quiet zone : 4 modules each side -> ' + totalMods + ' module footprint');
      out.push('Scan range : ' + fx(dist, 0) + ' cm design distance');
      out.push('');
      out.push('PRINT SIZE');
      out.push('Module     : ' + fx(moduleMM, 2) + ' mm (' + fx(moduleMM / 25.4 * dpi, 1) + ' px at ' + fx(dpi, 0) + ' DPI)');
      out.push('Code width : ' + fx(printWidth, 1) + ' mm = ' + px + ' px at ' + fx(dpi, 0) + ' DPI');
      out.push('Rule check : ' + fx(safeDiv(dist * 10, printWidth, 0), 1) + ':1 distance-to-width ratio (5:1 rule needs ' + fx(widthDist, 0) + ' mm); ' + (printWidth >= widthDist ? 'comfortable' : 'too small, enlarge'));
      out.push('Minimum module floor (' + fx(minmod, 2) + ' mm) ' + (moduleMM >= minmod ? 'is met.' : 'is NOT met - enlarge the print.'));
      out.push('');
      out.push('CAPACITY BY VERSION (' + ec + ')');
      out.push(table(['version', 'modules', 'bytes', 'print mm at ' + fx(minmod, 1) + ' mm/module'], [1, 5, 10, 15, 20, 25, 30, 35, 40].map((k) => {
        const c = cap[k] ? cap[k][idx] : 0;
        return [k, 21 + 4 * (k - 1), c, fx((21 + 4 * (k - 1) + 8) * minmod, 1)];
      })));
      out.push('');
      out.push('PRODUCTION NOTES');
      out.push('Keep contrast above 4:1; never invert unless the scanner supports it.');
      out.push('Leave ' + fx(moduleMM * 4, 1) + ' mm of quiet zone free of text and borders.');
      out.push('Export PNG at ' + Math.max(px, 256) + ' px square, nearest-neighbour scaling, no anti-aliasing.');
      out.push('Test at the real distance under dim light before the print run.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 22. DPI and print size                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-dpi', group: GI, cat: 'image',
    name: 'DPI & Print Size',
    desc: 'Convert pixels to physical print size and check viewing sharpness.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 4000 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 3000 },
      { k: 'dpi', l: 'Print DPI', t: 'number', v: 300 },
      { k: 'view', l: 'Viewing distance (cm)', t: 'number', v: 30 },
      { k: 'target', l: 'Desired print width (cm)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 4000)));
      const h = Math.max(1, Math.round(N(v.h, 3000)));
      const dpi = clamp(N(v.dpi, 300), 30, 2400);
      const view = clamp(N(v.view, 30), 5, 1000);
      const target = clamp(N(v.target, 30), 1, 1000);
      const inW = w / dpi, inH = h / dpi;
      const ppiNeeded = 3438 / (view / 2.54);
      const scaleForTarget = target / (inW * 2.54);
      const out = [];
      out.push('DPI / PRINT SIZE');
      out.push('Pixels     : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP, ' + aspect(w, h) + ')');
      out.push('At ' + fx(dpi, 0) + ' DPI: ' + fx(inW, 2) + ' x ' + fx(inH, 2) + ' in  =  ' + fx(inW * 2.54, 1) + ' x ' + fx(inH * 2.54, 1) + ' cm');
      out.push('Effective at ' + fx(target, 1) + ' cm wide: ' + fx(safeDiv(w, target / 2.54, 0), 0) + ' PPI (' + (safeDiv(w, target / 2.54, 0) >= 300 ? 'excellent' : safeDiv(w, target / 2.54, 0) >= 200 ? 'good' : safeDiv(w, target / 2.54, 0) >= 120 ? 'acceptable' : 'soft') + ')');
      out.push('');
      out.push('SHARPNESS FOR THE EYE');
      out.push('At ' + fx(view, 0) + ' cm viewing distance the eye resolves about ' + fx(ppiNeeded, 0) + ' PPI (1 arcminute rule).');
      out.push('Required pixels for this print width: ' + Math.round(target / 2.54 * ppiNeeded) + ' px wide.');
      out.push('You have ' + (w >= target / 2.54 * ppiNeeded ? 'a surplus of ' + Math.round(w - target / 2.54 * ppiNeeded) + ' px' : 'a shortfall of ' + Math.round(target / 2.54 * ppiNeeded - w) + ' px') + '; resize factor ' + fx(scaleForTarget, 3) + 'x.');
      out.push('');
      out.push('VIEWING DISTANCE TABLE');
      out.push(table(['view distance', 'PPI needed', 'your width prints'], [20, 30, 50, 100, 200, 400].map((d) => {
        const need = 3438 / (d / 2.54);
        return [d + ' cm', fx(need, 0), fx(safeDiv(w, need, 0) * 2.54, 1) + ' cm'];
      })));
      out.push('');
      out.push('DPI PRESETS');
      out.push(table(['use', 'DPI', 'print width here'], [
        ['fine art / photo lab', 300, fx(w / 300 * 2.54, 1) + ' cm'],
        ['magazine', 300, fx(w / 300 * 2.54, 1) + ' cm'],
        ['newspaper', 200, fx(w / 200 * 2.54, 1) + ' cm'],
        ['large banner (1 m+)', 150, fx(w / 150 * 2.54, 1) + ' cm'],
        ['billboard', 30, fx(w / 30 * 2.54, 1) + ' cm'],
        ['screen 1x', 96, fx(w / 96 * 2.54, 1) + ' cm']
      ]));
      out.push('');
      out.push('Note: changing the DPI tag does not add pixels. Resample first, then set the tag.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 23. OCR preparation                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-ocr', group: GI, cat: 'image',
    name: 'OCR Prep Planner',
    desc: 'Set scale, threshold and deskew values so text recognition has a chance.',
    fields: [
      { k: 'long', l: 'Source long edge (px)', t: 'number', v: 1600 },
      { k: 'xheight', l: 'Lowercase height (px)', t: 'number', v: 14 },
      { k: 'contrast', l: 'Contrast (0-100)', t: 'number', v: 55 },
      { k: 'skew', l: 'Skew (degrees)', t: 'number', v: 1.5 },
      { k: 'noise', l: 'Noise (0-100)', t: 'number', v: 25 },
      { k: 'lang', l: 'Script', t: 'select', v: 'latin', opts: ['latin', 'devanagari', 'arabic', 'cjk'] }
    ],
    run: (v) => {
      const longEdge = clamp(Math.round(N(v.long, 1600)), 200, 12000);
      const xh = clamp(N(v.xheight, 14), 2, 200);
      const contrastV = clamp(N(v.contrast, 55), 1, 100);
      const skew = clamp(N(v.skew, 1.5), -15, 15);
      const noise = clamp(N(v.noise, 25), 0, 100);
      const lang = S(v.lang, 'latin');
      const targetX = lang === 'cjk' ? 32 : 24;
      const scale = clamp(targetX / xh, 1, 6);
      const targetLong = Math.round(longEdge * scale);
      const mid = Math.round(255 * (0.5 - contrastV / 500));
      const blur = noise > 60 ? 1.2 : noise > 30 ? 0.8 : 0.4;
      const out = [];
      out.push('OCR PREPARATION');
      out.push('Source     : ' + longEdge + ' px long edge, lowercase height ' + fx(xh, 1) + ' px');
      out.push('Target     : lowercase height about ' + targetX + ' px -> upscale ' + fx(scale, 2) + 'x to ' + targetLong + ' px');
      out.push('Threshold  : ' + mid + ' (Otsu estimate from ' + fx(contrastV, 0) + '% contrast), binarise after denoise');
      out.push('Deskew     : rotate ' + fx(-skew, 2) + ' degrees; anything past 5 degrees needs manual check');
      out.push('Denoise    : bilateral ' + fx(blur, 1) + ' px, preserve edges; never median above 3 px on small text');
      out.push('');
      out.push('PIPELINE');
      const steps = [
        ['1. convert', 'grayscale, gamma 1.0, no autocontrast on scans with fading'],
        ['2. upscale', fx(scale, 2) + 'x with Lanczos, then unsharp mask 0.8 px at 60%'],
        ['3. deskew', fx(-skew, 2) + ' deg rotation, white fill, crop to content'],
        ['4. denoise', 'bilateral filter preserving ' + (lang === 'cjk' ? 'thin strokes' : 'letter stems')],
        ['5. binarise', 'global threshold at ' + mid + ' or Sauvola window 25 for uneven light'],
        ['6. layout', lang === 'cjk' ? 'vertical text detection on' : 'page segmentation: auto, single column'],
        ['7. dictionary', lang === 'devanagari' ? 'Hindi + English word lists' : lang === 'arabic' ? 'Arabic + English' : lang === 'cjk' ? 'Chinese/Japanese + English' : 'English + expected domain terms']
      ];
      out.push(table(['step', 'setting'], steps));
      out.push('');
      out.push('EXPECTED QUALITY');
      const score = clamp(100 - Math.abs(24 - xh) * 1.6 - Math.abs(skew) * 4 - noise * 0.35 - Math.max(0, 40 - contrastV) * 0.6, 5, 98);
      out.push('Readiness score ' + fx(score, 0) + '/100. ' + (score > 80 ? 'Run directly.' : score > 55 ? 'Pre-process first, expect a few fixes.' : 'Rescan at higher resolution; post-processing will not recover this.'));
      out.push('Minimum useful resolution for ' + lang + ' text: 300 DPI at the original page size (' + Math.round(scale * 100) + '% of the current file).');
      out.push('Output: ' + targetLong + ' px long edge TIFF or PNG, then feed the engine; keep the colour original for verification.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 24. ID card copy sheet                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-id-card-copy', group: GI, cat: 'image',
    name: 'ID Card Copy Sheet',
    desc: 'Lay out card fronts and backs on a page at true physical size.',
    fields: [
      { k: 'card', l: 'Card standard', t: 'select', v: 'aadhaar', opts: ['aadhaar', 'credit', 'pan', 'dl', 'custom'] },
      { k: 'cw', l: 'Custom card width (mm)', t: 'number', v: 85.6 },
      { k: 'ch', l: 'Custom card height (mm)', t: 'number', v: 54 },
      { k: 'paper', l: 'Paper', t: 'select', v: 'A4', opts: ['A4', 'Letter', 'A5'] },
      { k: 'sides', l: 'Include back side', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'margin', l: 'Page margin (mm)', t: 'number', v: 10 },
      { k: 'gap', l: 'Gap (mm)', t: 'number', v: 4 },
      { k: 'dpi', l: 'DPI', t: 'number', v: 300 }
    ],
    run: (v) => {
      const presets = { aadhaar: [85.6, 54], credit: [85.6, 54], pan: [85.6, 54], dl: [85.6, 54] };
      const key = S(v.card, 'aadhaar');
      const pre = presets[key] || presets.aadhaar;
      const cw = key === 'custom' ? clamp(N(v.cw, 85.6), 20, 300) : pre[0];
      const ch = key === 'custom' ? clamp(N(v.ch, 54), 20, 300) : pre[1];
      const paper = S(v.paper, 'A4');
      const pw = paper === 'Letter' ? 215.9 : paper === 'A5' ? 148 : 210;
      const ph = paper === 'Letter' ? 279.4 : paper === 'A5' ? 210 : 297;
      const sides = S(v.sides, 'yes') === 'yes' ? 2 : 1;
      const margin = clamp(N(v.margin, 10), 0, 40);
      const gap = clamp(N(v.gap, 4), 0, 40);
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const cols = Math.max(0, Math.floor((pw - 2 * margin + gap) / (cw + gap)));
      const rows = Math.max(0, Math.floor((ph - 2 * margin + gap) / (ch + gap)));
      const perPage = cols * rows;
      const out = [];
      out.push('ID CARD COPY SHEET');
      out.push('Card   : ' + fx(cw, 1) + ' x ' + fx(ch, 1) + ' mm at ' + fx(dpi, 0) + ' DPI = ' + mm2px(cw, dpi) + ' x ' + mm2px(ch, dpi) + ' px');
      out.push('Paper  : ' + paper + ' ' + fx(pw, 0) + ' x ' + fx(ph, 0) + ' mm, margin ' + fx(margin, 0) + ' mm, gap ' + fx(gap, 0) + ' mm');
      out.push('Layout : ' + cols + ' across x ' + rows + ' down = ' + perPage + ' card images per page');
      out.push('Order  : ' + (sides === 2 ? 'front and back side by side, then repeat' : 'front side only'));
      out.push('Pages  : 1 page holds ' + Math.floor(perPage / sides) + ' complete card' + (Math.floor(perPage / sides) === 1 ? '' : 's'));
      out.push('');
      out.push('CARD POSITIONS (mm from top-left margin)');
      const pos = [];
      for (let i = 0; i < Math.min(perPage, 8); i++) {
        const c = i % cols, r = Math.floor(i / cols);
        pos.push([i + 1, fx(margin + c * (cw + gap), 1), fx(margin + r * (ch + gap), 1), sides === 2 ? (i % 2 === 0 ? 'front' : 'back') : 'front']);
      }
      out.push(pos.length ? table(['slot', 'x', 'y', 'side'], pos) : 'No slot fits - reduce the margin or gap.');
      out.push('');
      out.push('SCALING');
      out.push('Print at 100% scale. Disable "fit to page" - a 2% shrink breaks physical size checks.');
      out.push('Verification: the card must measure ' + fx(cw, 1) + ' x ' + fx(ch, 1) + ' mm with a ruler after printing.');
      out.push('Page bitmap at ' + fx(dpi, 0) + ' DPI: ' + mm2px(pw, dpi) + ' x ' + mm2px(ph, dpi) + ' px.');
      out.push('');
      out.push('PRIVACY');
      out.push('Mask the ID number to the last 4 digits if the copy leaves your hands.');
      out.push('Use a watermark line such as "For KYC only, <date>" across the sheet.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 25. upscale planner                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-upscale', group: GI, cat: 'image',
    name: 'Upscale Planner',
    desc: 'Plan a resample or AI upscale with tile counts and sharpening.',
    fields: [
      { k: 'w', l: 'Source width (px)', t: 'number', v: 1200 },
      { k: 'h', l: 'Source height (px)', t: 'number', v: 800 },
      { k: 'factor', l: 'Scale factor', t: 'number', v: 2 },
      { k: 'method', l: 'Method', t: 'select', v: 'ai', opts: ['ai', 'lanczos', 'bicubic', 'nearest'] },
      { k: 'tile', l: 'AI tile (MP)', t: 'number', v: 1 },
      { k: 'dpi', l: 'Print DPI', t: 'number', v: 300 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 1200)));
      const h = Math.max(1, Math.round(N(v.h, 800)));
      const factor = clamp(N(v.factor, 2), 1, 8);
      const method = S(v.method, 'ai');
      const tile = clamp(N(v.tile, 1), 0.25, 8);
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const tw = Math.round(w * factor), th = Math.round(h * factor);
      const mp = tw * th / 1e6;
      const tiles = Math.ceil(mp / tile);
      const sharpen = factor <= 1.5 ? 0.5 : factor <= 2 ? 0.7 : factor <= 4 ? 0.9 : 1.2;
      const out = [];
      out.push('UPSCALE PLAN');
      out.push('Source : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP)');
      out.push('Target : ' + tw + ' x ' + th + ' px (' + fx(mp, 2) + ' MP), factor ' + fx(factor, 2) + 'x');
      out.push('Method : ' + method.toUpperCase() + ' - ' + (method === 'ai' ? 'detail invented, check faces and text' : method === 'nearest' ? 'hard pixels, no blur, use for pixel art' : 'interpolated, keeps existing detail'));
      out.push('Print  : ' + fx(px2mm(tw, dpi) / 10, 1) + ' x ' + fx(px2mm(th, dpi) / 10, 1) + ' cm at ' + fx(dpi, 0) + ' DPI');
      if (method === 'ai') {
        out.push('Tiling : ' + tiles + ' tile(s) of ' + fx(tile, 2) + ' MP with 32 px overlap');
        out.push('Memory : about ' + fx(tile * 32, 1) + ' MB working set per tile; ' + fx(mp * 4 * 1.35, 0) + ' MB for the final RGBA');
      }
      out.push('');
      out.push('FACTOR TABLE');
      out.push(table(['factor', 'pixels', 'MP', 'print cm', 'sharpening'], [1.5, 2, 3, 4, 6].map((f2) => {
        const a = Math.round(w * f2), b = Math.round(h * f2);
        return [fx(f2, 1) + 'x', a + ' x ' + b, fx(a * b / 1e6, 2), fx(px2mm(a, dpi) / 10, 1) + ' x ' + fx(px2mm(b, dpi) / 10, 1), fx(f2 <= 1.5 ? 0.5 : f2 <= 2 ? 0.7 : f2 <= 4 ? 0.9 : 1.2, 1) + ' px'];
      })));
      out.push('');
      out.push('WORKFLOW');
      out.push('1. Crop and straighten at native size, then remove noise before scaling.');
      out.push('2. Upscale in one pass, not repeated 1.5x steps.');
      out.push('3. Apply unsharp mask radius ' + fx(sharpen, 1) + ' px, amount ' + (factor > 2 ? 90 : 70) + '%, threshold 2.');
      out.push('4. Review text edges and specular highlights at 100% - that is where artefacts appear.');
      out.push('5. Add grain of ' + fx(0.6 / factor, 2) + ' strength if the result looks waxy.');
      out.push('');
      out.push('Reality check: a ' + fx(w * h / 1e6, 2) + ' MP source cannot gain real detail beyond ' + fx(w * h / 1e6 * 1.4, 1) + ' MP; treat the rest as print-friendly interpolation.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 26. document scan spec                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-scan', group: GI, cat: 'image',
    name: 'Document Scan Spec',
    desc: 'Compute scan pixels, colour depth and file sizes for archive or print.',
    fields: [
      { k: 'paper', l: 'Paper', t: 'select', v: 'A4', opts: ['A4', 'A5', 'Letter', 'Legal', 'photo-4x6'] },
      { k: 'dpi', l: 'Scan DPI', t: 'number', v: 300 },
      { k: 'mode', l: 'Colour mode', t: 'select', v: 'color', opts: ['color', 'gray', 'bitonal'] },
      { k: 'bits', l: 'Bits per channel', t: 'number', v: 8 },
      { k: 'pages', l: 'Pages', t: 'number', v: 5 }
    ],
    run: (v) => {
      const papers = { A4: [210, 297], A5: [148, 210], Letter: [215.9, 279.4], Legal: [215.9, 355.6], 'photo-4x6': [101.6, 152.4] };
      const key = S(v.paper, 'A4');
      const p = papers[key] || papers.A4;
      const dpi = clamp(N(v.dpi, 300), 72, 2400);
      const mode = S(v.mode, 'color');
      const bits = clamp(Math.round(N(v.bits, 8)), 1, 16);
      const pages = clamp(Math.round(N(v.pages, 5)), 1, 500);
      const w = mm2px(p[0], dpi), h = mm2px(p[1], dpi);
      const channels = mode === 'color' ? 3 : 1;
      const bpp = mode === 'bitonal' ? 1 : channels * bits;
      const rawMB = w * h * bpp / 8 / 1048576;
      const tiffMB = rawMB * 0.55;
      const jpegMB = mode === 'bitonal' ? rawMB * 0.08 : mode === 'gray' ? rawMB * 0.18 : rawMB * 0.3;
      const pdfMB = mode === 'bitonal' ? rawMB * 0.05 : rawMB * 0.16;
      const out = [];
      out.push('DOCUMENT SCAN SPEC');
      out.push('Paper  : ' + key + ' (' + fx(p[0], 1) + ' x ' + fx(p[1], 1) + ' mm) at ' + fx(dpi, 0) + ' DPI');
      out.push('Pixels : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP), ' + mode + ' ' + bpp + ' bit');
      out.push('Pages  : ' + pages + ' -> ' + fx(w * h * bpp / 8 * pages / 1048576, 1) + ' MB of raw pixel data');
      out.push('');
      out.push('FILE FORMATS (per page / total)');
      out.push(table(['format', 'per page', 'all pages'], [
        ['TIFF LZW', fx(tiffMB, 2) + ' MB', fx(tiffMB * pages, 1) + ' MB'],
        ['JPEG q85', fx(jpegMB, 2) + ' MB', fx(jpegMB * pages, 1) + ' MB'],
        ['PDF image', fx(pdfMB, 2) + ' MB', fx(pdfMB * pages, 1) + ' MB'],
        ['PNG lossless', fx(rawMB * 0.75, 2) + ' MB', fx(rawMB * 0.75 * pages, 1) + ' MB']
      ]));
      out.push('');
      out.push('SETTINGS BY PURPOSE');
      out.push(table(['purpose', 'DPI', 'mode', 'note'], [
        ['legal / archive', 300, 'color 24-bit', 'keep full page, no crop'],
        ['OCR text', 300, 'gray 8-bit', 'deskew under 1 deg'],
        ['email attachment', 150, 'gray 8-bit', 'keep under 2 MB per page'],
        ['line art / forms', 400, 'bitonal 1-bit', 'threshold at 165'],
        ['photo reprint', 600, 'color 48-bit', 'dust removal off']
      ]));
      out.push('');
      out.push('NEXT STEPS');
      out.push('Deskew tolerance 0.3 degrees, crop to the page edge plus 2 mm.');
      out.push('Name files scan_' + key.toLowerCase() + '_' + fx(dpi, 0) + 'dpi_p001.tif and zero-pad page numbers.');
      out.push('Keep a master TIFF and derive a compressed PDF for sharing.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 27. watermark removal plan                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-remove-watermark', group: GI, cat: 'image',
    name: 'Watermark Cleanup Planner',
    desc: 'Map a watermark mask, inpaint radius and clone offsets from its geometry.',
    fields: [
      { k: 'type', l: 'Watermark layout', t: 'select', v: 'corner', opts: ['corner', 'center', 'tiled', 'band'] },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 3000 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 2000 },
      { k: 'ww', l: 'Mark width (% of image)', t: 'number', v: 22 },
      { k: 'wh', l: 'Mark height (%)', t: 'number', v: 8 },
      { k: 'pos', l: 'Position', t: 'select', v: 'bottom-right', opts: ['bottom-right', 'bottom-left', 'top-right', 'top-left'] },
      { k: 'opacity', l: 'Mark opacity (0-1)', t: 'number', v: 0.6 }
    ],
    run: (v) => {
      const type = S(v.type, 'corner');
      const W = Math.max(1, Math.round(N(v.w, 3000)));
      const H = Math.max(1, Math.round(N(v.h, 2000)));
      const mw = Math.max(1, Math.round(W * clamp(N(v.ww, 22), 1, 100) / 100));
      const mh = Math.max(1, Math.round(H * clamp(N(v.wh, 8), 1, 100) / 100));
      const pos = S(v.pos, 'bottom-right');
      const op = clamp(N(v.opacity, 0.6), 0.05, 1);
      let x = pos.indexOf('right') >= 0 ? W - mw - 12 : 12;
      let y = pos.indexOf('bottom') >= 0 ? H - mh - 12 : 12;
      if (type === 'center') { x = Math.round((W - mw) / 2); y = Math.round((H - mh) / 2); }
      if (type === 'band') { x = 0; y = Math.round(H * 0.4); }
      const bw = type === 'band' ? W : mw, bh = type === 'band' ? mh : mh;
      const pad = Math.max(2, Math.round(Math.min(bw, bh) * 0.08));
      const radius = Math.max(2, Math.round(Math.min(bw, bh) / 28));
      const cloneX = x + bw + radius * 3 <= W ? x + bw + radius * 2 : Math.max(0, x - bw - radius * 2);
      const cloneY = y;
      const coverage = safeDiv(bw * bh, W * H, 0);
      const score = clamp(100 - coverage * 900 - op * 35 - (type === 'tiled' ? 20 : 0), 5, 98);
      const out = [];
      out.push('WATERMARK CLEANUP PLAN');
      out.push('Image : ' + W + ' x ' + H + ' px (' + fx(W * H / 1e6, 2) + ' MP)');
      out.push('Layout: ' + type + ', mark about ' + mw + ' x ' + mh + ' px at (' + x + ', ' + y + ')');
      out.push('Mask  : x ' + Math.max(0, x - pad) + ', y ' + Math.max(0, y - pad) + ', w ' + Math.min(W, bw + pad * 2) + ', h ' + Math.min(H, bh + pad * 2) + ' (pad ' + pad + ' px)');
      out.push('Inpaint radius ' + radius + ' px, clone source (' + cloneX + ', ' + cloneY + ')');
      out.push('Feasibility: ' + fx(score, 0) + '/100 - ' + (score > 75 ? 'likely clean after 2 passes' : score > 50 ? 'workable, texture will soften' : 'high risk of visible smudge'));
      out.push('');
      if (type === 'tiled') {
        out.push('TILE GRID');
        const rows = Math.max(1, Math.round(H / Math.max(40, mh * 2)));
        const cols = Math.max(1, Math.round(W / Math.max(40, mw * 2)));
        out.push('About ' + cols + ' x ' + rows + ' = ' + cols * rows + ' marks; removing all of them is rarely worth it.');
        out.push('Clean one tile, then offset-duplicate the patch across the grid at (' + mw + ', ' + mh + ') spacing.');
      }
      out.push('STEPS');
      out.push('1. Duplicate the layer; select the mask box and feather ' + pad + ' px inward.');
      out.push('2. Sample the clone source from a flat, similar-texture area at (' + cloneX + ', ' + cloneY + ').');
      out.push('3. Heal in 8-12 px strokes along the mark edges, not in one fill.');
      out.push('4. For pale marks at ' + fx(op, 2) + ' opacity, first invert-blend: result = base + (base - mark) * ' + fx(op, 2) + '.');
      out.push('5. Match grain: add noise ' + fx(1.5 + op, 1) + '% on the repaired area only.');
      out.push('');
      out.push('AFTER');
      out.push('Check at 100% and 200%, then on a phone screen. Areas with straight edges (text, railings) show repeats first.');
      out.push('Keep the original file: repeated healing degrades the whole frame.');
      out.push('Only remove marks from images you own or are licensed to edit - removing a credit line can breach the licence.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 28. colour replacement                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-replace-color', group: GI, cat: 'image',
    name: 'Colour Replacement Math',
    desc: 'Measure the distance between two colours and build a replacement ramp.',
    fields: [
      { k: 'src', l: 'Source colour', t: 'text', v: '#C2410C' },
      { k: 'dst', l: 'Replacement colour', t: 'text', v: '#1D4ED8' },
      { k: 'tol', l: 'Tolerance (0-100)', t: 'number', v: 18 },
      { k: 'soft', l: 'Edge softness (0-100)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const src = hex2rgb(S(v.src, '#C2410C'));
      const dst = hex2rgb(S(v.dst, '#1D4ED8'));
      const tol = clamp(N(v.tol, 18), 0, 100);
      const soft = clamp(N(v.soft, 30), 1, 100);
      const l1 = rgb2lab(src[0], src[1], src[2]), l2 = rgb2lab(dst[0], dst[1], dst[2]);
      const dE = deltaE(l1[0], l1[1], l1[2], l2[0], l2[1], l2[2]);
      const h1 = rgb2hsl(src[0], src[1], src[2]), h2 = rgb2hsl(dst[0], dst[1], dst[2]);
      let dh = h2[0] - h1[0];
      if (dh > 180) dh -= 360;
      if (dh < -180) dh += 360;
      const radius = tol * 0.45;
      const out = [];
      out.push('COLOUR REPLACEMENT');
      out.push('Source : ' + rgb2hex(src[0], src[1], src[2]) + '  RGB ' + src.join(', '));
      out.push('Target : ' + rgb2hex(dst[0], dst[1], dst[2]) + '  RGB ' + dst.join(', '));
      out.push('Distance: dE76 ' + fx(dE, 1) + (dE < 8 ? ' (visually similar)' : dE < 25 ? ' (clearly different)' : ' (strong shift)'));
      out.push('Hue turn: ' + fx(dh, 0) + ' deg, saturation ' + fx(h1[1], 0) + '% -> ' + fx(h2[1], 0) + '%, lightness ' + fx(h1[2], 0) + '% -> ' + fx(h2[2], 0) + '%');
      out.push('');
      out.push('MASK');
      out.push('Match radius: ' + fx(radius, 1) + ' dE units; feather to ' + fx(radius + soft * 0.3, 1) + ' dE');
      out.push('Pixels within ' + fx(radius, 1) + ' of the source become fully replaced; blend completes at ' + fx(radius + soft * 0.3, 1) + '.');
      out.push('Use Lab distance, not RGB: the same RGB distance looks far larger in dark tones.');
      out.push('');
      out.push('SHADE RAMP');
      const rows = [];
      [-24, -12, 0, 12, 24].forEach((d) => {
        const s1 = hsl2rgb(h1[0], h1[1], clamp(h1[2] + d, 0, 100));
        const s2 = hsl2rgb(h2[0], h2[1], clamp(h2[2] + d, 0, 100));
        rows.push([rgb2hex(s1[0], s1[1], s1[2]), rgb2hex(s2[0], s2[1], s2[2]), fx(d, 0) + '% light']);
      });
      out.push(table(['source shade', 'replacement', 'offset'], rows));
      out.push('');
      out.push('SELECTIVE STEP');
      out.push('1. Duplicate the layer and apply a mask from the colour range selection.');
      out.push('2. Fill the layer with ' + rgb2hex(dst[0], dst[1], dst[2]) + ' in Colour blend mode to keep luminance; switch to Normal for a flat logo recolour.');
      out.push('3. Despill edges by ' + fx(soft * 0.4, 0) + '% toward the replacement hue.');
      out.push('4. Check the result in greyscale - a good replacement keeps the same tonal weight (dE luminance ' + fx(l2[0] - l1[0], 1) + ').');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 29. palette generator                                               */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-palette', group: GI, cat: 'image',
    name: 'Palette Generator',
    desc: 'Build a harmony palette with CSS variables and contrast ratings.',
    fields: [
      { k: 'base', l: 'Base colour', t: 'text', v: '#2563EB' },
      { k: 'scheme', l: 'Harmony', t: 'select', v: 'analogous', opts: ['analogous', 'complementary', 'triadic', 'tetradic', 'monochrome', 'split'] },
      { k: 'count', l: 'Colours', t: 'number', v: 5 },
      { k: 'spread', l: 'Hue spread (deg)', t: 'number', v: 30 },
      { k: 'sat', l: 'Saturation shift (%)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const base = hex2rgb(S(v.base, '#2563EB'));
      const scheme = S(v.scheme, 'analogous');
      const count = clamp(Math.round(N(v.count, 5)), 2, 12);
      const spread = clamp(N(v.spread, 30), 5, 90);
      const satShift = clamp(N(v.sat, 0), -60, 60);
      const hsl = rgb2hsl(base[0], base[1], base[2]);
      const hues = [];
      if (scheme === 'complementary') hues.push(0, 180);
      else if (scheme === 'triadic') hues.push(0, 120, 240);
      else if (scheme === 'tetradic') hues.push(0, 90, 180, 270);
      else if (scheme === 'split') hues.push(0, 150, 210);
      else if (scheme === 'monochrome') hues.push(0);
      else hues.push(-spread, -spread / 2, 0, spread / 2, spread);
      const cols = [];
      for (let i = 0; i < count; i++) {
        const bucket = hues[i % hues.length];
        const cycle = Math.floor(i / hues.length);
        const hue = hsl[0] + bucket;
        const light = scheme === 'monochrome' ? clamp(hsl[2] + (i - (count - 1) / 2) * 12, 8, 92) : clamp(hsl[2] + (cycle % 2 === 0 ? 0 : 10), 8, 92);
        const sat = clamp(hsl[1] + satShift + (cycle % 2 === 0 ? 0 : -8), 4, 100);
        const c = hsl2rgb(hue, sat, light);
        cols.push({ hex: rgb2hex(c[0], c[1], c[2]), rgb: c, h: ((hue % 360) + 360) % 360, s: sat, l: light });
      }
      const rows = cols.map((c, i) => [i + 1, c.hex, fx(c.h, 0) + ' deg', fx(c.s, 0) + '%', fx(c.l, 0) + '%', fx(contrast(c.rgb[0], c.rgb[1], c.rgb[2], 255, 255, 255), 2), fx(contrast(c.rgb[0], c.rgb[1], c.rgb[2], 0, 0, 0), 2)]);
      const out = [];
      out.push('PALETTE');
      out.push('Base   : ' + rgb2hex(base[0], base[1], base[2]) + ' (' + fx(hsl[0], 0) + ' deg, ' + fx(hsl[1], 0) + '%, ' + fx(hsl[2], 0) + '%)');
      out.push('Scheme : ' + scheme + ', ' + cols.length + ' colours, spread ' + fx(spread, 0) + ' deg');
      out.push('');
      out.push(table(['#', 'hex', 'hue', 'sat', 'light', 'on white', 'on black'], rows));
      out.push('');
      out.push('CSS VARIABLES');
      out.push(':root {');
      cols.forEach((c, i) => { out.push('  --c' + (i + 1) + ': ' + c.hex + ';'); });
      out.push('}');
      out.push('');
      out.push('ACCESSIBILITY');
      const safeDark = cols.filter((c) => contrast(c.rgb[0], c.rgb[1], c.rgb[2], 255, 255, 255) >= 4.5).length;
      out.push(safeDark + ' of ' + cols.length + ' colours pass 4.5:1 against white text; ' + (cols.length - safeDark) + ' need dark text instead.');
      let pairA = cols[0], pairB = cols[1], pairC = 0;
      for (let i = 0; i < cols.length; i++) {
        for (let j = i + 1; j < cols.length; j++) {
          const cc = contrast(cols[i].rgb[0], cols[i].rgb[1], cols[i].rgb[2], cols[j].rgb[0], cols[j].rgb[1], cols[j].rgb[2]);
          if (cc > pairC) { pairC = cc; pairA = cols[i]; pairB = cols[j]; }
        }
      }
      const light = pairA.l >= pairB.l ? pairA : pairB;
      const dark = light === pairA ? pairB : pairA;
      out.push('Best text pair in this set: ' + dark.hex + ' text on ' + light.hex + ' (' + fx(pairC, 2) + ':1).');
      out.push('Gradient stops: ' + cols[0].hex + ' 0%, ' + cols[Math.floor(cols.length / 2)].hex + ' 55%, ' + cols[cols.length - 1].hex + ' 100%.');
      out.push('Keep at least one neutral: ' + rgb2hex(base[0] * 0.25 + 63.75, base[1] * 0.25 + 63.75, base[2] * 0.25 + 63.75) + '.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 30. print layout                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-print-layout', group: GI, cat: 'image',
    name: 'Print Sheet Layout',
    desc: 'Fit photo copies on a sheet with bleed-safe margins and exact counts.',
    fields: [
      { k: 'pw', l: 'Photo width (mm)', t: 'number', v: 90 },
      { k: 'ph', l: 'Photo height (mm)', t: 'number', v: 130 },
      { k: 'paper', l: 'Paper', t: 'select', v: 'A4', opts: ['A4', 'A3', 'Letter', 'A5'] },
      { k: 'margin', l: 'Margin (mm)', t: 'number', v: 8 },
      { k: 'gap', l: 'Gap (mm)', t: 'number', v: 4 },
      { k: 'dpi', l: 'DPI', t: 'number', v: 300 },
      { k: 'rot', l: 'Allow rotation', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const papers = { A4: [210, 297], A3: [297, 420], Letter: [215.9, 279.4], A5: [148, 210] };
      const key = S(v.paper, 'A4');
      const p = papers[key] || papers.A4;
      const pw0 = clamp(N(v.pw, 90), 5, 500), ph0 = clamp(N(v.ph, 130), 5, 500);
      const margin = clamp(N(v.margin, 8), 0, 50);
      const gap = clamp(N(v.gap, 4), 0, 30);
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const rot = S(v.rot, 'yes') === 'yes';
      const fit = (a, b) => Math.max(0, Math.floor((p[0] - 2 * margin + gap) / (a + gap))) * Math.max(0, Math.floor((p[1] - 2 * margin + gap) / (b + gap)));
      const normal = fit(pw0, ph0);
      const rotated = rot ? fit(ph0, pw0) : 0;
      const useRot = rotated > normal;
      const w = useRot ? ph0 : pw0, h = useRot ? pw0 : ph0;
      const cols = Math.max(0, Math.floor((p[0] - 2 * margin + gap) / (w + gap)));
      const rows = Math.max(0, Math.floor((p[1] - 2 * margin + gap) / (h + gap)));
      const count = cols * rows;
      const coverage = safeDiv(count * w * h, p[0] * p[1], 0);
      const out = [];
      out.push('PRINT SHEET LAYOUT');
      out.push('Photo  : ' + fx(pw0, 1) + ' x ' + fx(ph0, 1) + ' mm' + (useRot ? ' (rotated 90 deg)' : ''));
      out.push('Paper  : ' + key + ' ' + fx(p[0], 1) + ' x ' + fx(p[1], 1) + ' mm, margin ' + fx(margin, 1) + ' mm, gap ' + fx(gap, 1) + ' mm');
      out.push('Grid   : ' + cols + ' x ' + rows + ' = ' + count + ' copies per sheet');
      out.push('Coverage: ' + fx(coverage * 100, 1) + '%, waste ' + fx((1 - coverage) * 100, 1) + '%');
      out.push('Scale  : 100% (no fit-to-page). Photo bitmap ' + mm2px(pw0, dpi) + ' x ' + mm2px(ph0, dpi) + ' px at ' + fx(dpi, 0) + ' DPI');
      out.push('');
      out.push('COPY POSITIONS (mm)');
      const pos = [];
      for (let i = 0; i < Math.min(count, 8); i++) {
        const c = i % Math.max(1, cols), r = Math.floor(i / Math.max(1, cols));
        pos.push([i + 1, fx(margin + c * (w + gap), 1), fx(margin + r * (h + gap), 1)]);
      }
      out.push(pos.length ? table(['copy', 'x', 'y'], pos) : 'Nothing fits - reduce margin, gap or photo size.');
      out.push('');
      out.push('ALTERNATIVES');
      out.push('Rotation ' + (rot ? 'tested: ' + rotated + ' copies' : 'disabled'));
      out.push('Largest photo that still fits ' + Math.max(1, cols) + ' across: ' + fx(safeDiv(p[0] - 2 * margin - (Math.max(1, cols) - 1) * gap, Math.max(1, cols), 0), 1) + ' mm wide.');
      out.push('Cut marks: add 3 mm ticks at each grid intersection, outside the trim edge.');
      out.push('Bleed: add 3 mm on every side of the artwork if the photo reaches the paper edge.');
      out.push('');
      out.push('PDF page size: ' + mm2px(p[0], dpi) + ' x ' + mm2px(p[1], dpi) + ' px at ' + fx(dpi, 0) + ' DPI (' + fx(p[0] / 25.4, 2) + ' x ' + fx(p[1] / 25.4, 2) + ' in).');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 31. social media sizes                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-social-size', group: GI, cat: 'image',
    name: 'Social Size Reference',
    desc: 'Exact pixel sizes, safe zones and limits for each social placement.',
    fields: [
      { k: 'platform', l: 'Platform', t: 'select', v: 'instagram', opts: ['instagram', 'youtube', 'x', 'linkedin', 'facebook', 'pinterest', 'whatsapp'] },
      { k: 'dpi', l: 'Reference print DPI', t: 'number', v: 300 }
    ],
    run: (v) => {
      const platform = S(v.platform, 'instagram');
      const dpi = clamp(N(v.dpi, 72), 36, 600);
      const data = {
        instagram: [
          ['feed portrait', 1080, 1350, '4:5, 8% bottom UI safe'],
          ['feed square', 1080, 1080, '1:1 classic'],
          ['story / reel', 1080, 1920, '9:16, keep 250 px top and bottom clear'],
          ['profile photo', 320, 320, '1:1, displayed 110 px'],
          ['carousel', 1080, 1350, 'up to 20 cards']
        ],
        youtube: [
          ['thumbnail', 1280, 720, '16:9, under 2 MB, text inside 5% margin'],
          ['channel banner', 2560, 1440, 'safe area 1546 x 423 centred'],
          ['profile photo', 800, 800, '1:1'],
          ['video 1080p', 1920, 1080, '16:9'],
          ['video 4K', 3840, 2160, '16:9']
        ],
        x: [
          ['in-stream image', 1600, 900, '16:9 recommended'],
          ['header', 1500, 500, '3:1'],
          ['profile photo', 400, 400, '1:1'],
          ['card image', 1200, 628, '1.91:1']
        ],
        linkedin: [
          ['feed image', 1200, 627, '1.91:1'],
          ['square post', 1080, 1080, '1:1'],
          ['banner', 1584, 396, '4:1, safe centre 1128 x 191'],
          ['profile photo', 400, 400, '1:1']
        ],
        facebook: [
          ['feed image', 1200, 630, '1.91:1'],
          ['story', 1080, 1920, '9:16'],
          ['cover', 851, 315, '2.7:1'],
          ['event', 1920, 1005, '1.91:1']
        ],
        pinterest: [
          ['standard pin', 1000, 1500, '2:3'],
          ['long pin', 1000, 2100, '1:2.1'],
          ['square pin', 1000, 1000, '1:1'],
          ['board cover', 600, 600, '1:1']
        ],
        whatsapp: [
          ['status', 1080, 1920, '9:16, 30 s video max'],
          ['profile photo', 640, 640, '1:1'],
          ['chat image', 1600, 1200, 'resized to 1600 px long edge']
        ]
      };
      const rows = data[platform] || data.instagram;
      const out = [];
      out.push('SOCIAL SIZE REFERENCE: ' + platform.toUpperCase());
      out.push(table(['placement', 'pixels', 'aspect', 'notes'], rows.map((r) => {
        const g = gcd(r[1], r[2]);
        return [r[0], r[1] + ' x ' + r[2], (r[1] / g) + ':' + (r[2] / g), r[3]];
      })));
      out.push('');
      out.push('EXPORT RULES');
      const first = rows[0];
      out.push('Master export: ' + first[1] + ' x ' + first[2] + ' px, sRGB, JPEG q85 or PNG if text-heavy.');
      out.push('Print size of that master at ' + fx(dpi, 0) + ' DPI: ' + fx(px2mm(first[1], dpi) / 10, 1) + ' x ' + fx(px2mm(first[2], dpi) / 10, 1) + ' cm (screen use is unaffected).');
      out.push('Keep text at least ' + Math.round(first[1] * 0.055) + ' px tall (' + fx(5.5, 1) + '% of width) so it survives in-feed scaling.');
      out.push('Leave ' + Math.round(first[1] * 0.05) + ' px clear at each edge for platform cropping.');
      out.push('Upload the largest allowed size; platforms downscale, they do not upscale.');
      out.push('Avoid 1 px borders - they alias into dotted lines after resizing.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 32. text to image prompt spec                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-text-to-image', group: GI, cat: 'image',
    name: 'Text-to-Image Settings',
    desc: 'Turn a prompt into resolution, guidance, step and seed settings.',
    fields: [
      { k: 'prompt', l: 'Prompt', t: 'textarea', v: 'a brass mechanical owl on a workbench, warm rim light, shallow depth of field' },
      { k: 'aspect', l: 'Aspect', t: 'select', v: '3:2', opts: ['1:1', '3:2', '2:3', '16:9', '9:16', '4:5'] },
      { k: 'mp', l: 'Target megapixels', t: 'number', v: 1 },
      { k: 'style', l: 'Style', t: 'select', v: 'photo', opts: ['photo', 'illustration', '3d', 'flat-vector', 'anime'] },
      { k: 'steps', l: 'Sampling steps', t: 'number', v: 30 },
      { k: 'seed', l: 'Seed', t: 'number', v: 1234567 }
    ],
    run: (v) => {
      const prompt = S(v.prompt, 'a brass mechanical owl on a workbench');
      const aspectK = S(v.aspect, '3:2');
      const mp = clamp(N(v.mp, 1), 0.25, 16);
      const style = S(v.style, 'photo');
      const steps = clamp(Math.round(N(v.steps, 30)), 4, 150);
      const seed = Math.round(N(v.seed, 1234567));
      const parts = aspectK.split(':');
      const ar = Math.max(0.1, N(parts[0], 3) / Math.max(1, N(parts[1], 2)));
      const h0 = Math.sqrt(mp * 1e6 / ar);
      const w = Math.max(64, Math.round(ar * h0 / 64) * 64);
      const h = Math.max(64, Math.round(h0 / 64) * 64);
      const words = prompt.split(/\s+/).filter(Boolean).length;
      const guidance = style === 'photo' ? 5.5 : style === 'illustration' ? 7 : style === 'anime' ? 8 : style === '3d' ? 6.5 : 4.5;
      const negatives = style === 'photo'
        ? 'blurry, oversaturated, plastic skin, text, watermark, extra fingers'
        : style === 'flat-vector'
          ? 'gradients, texture, drop shadow, clutter, photographic detail'
          : 'low contrast, muddy colours, cropped head, deformed hands, watermark';
      const out = [];
      out.push('IMAGE GENERATION SETTINGS');
      out.push('Prompt  : "' + prompt.slice(0, 120) + (prompt.length > 120 ? '...' : '') + '"');
      out.push('Length  : ' + words + ' words' + (words < 8 ? ' (add material, light and lens detail)' : words > 45 ? ' (trim; long prompts dilute weight)' : ' (good detail density)'));
      out.push('Output  : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP, ' + aspectK + ')');
      out.push('Steps   : ' + steps + ' - about ' + fx(steps * w * h / 1e6 * 0.35, 1) + ' s at 1 it/s per MP on a mid GPU');
      out.push('Guidance: ' + fx(guidance, 1) + ' (CFG); seed ' + seed);
      out.push('Style   : ' + style);
      out.push('');
      out.push('PROMPT STRUCTURE');
      out.push('1. Subject: ' + prompt.split(/[,;]/)[0].trim());
      out.push('2. Context: ' + (prompt.split(/[,;]/)[1] || 'add a setting and time of day').trim());
      out.push('3. Light: ' + (style === 'photo' ? 'soft key from camera left, warm rim, 4300 K' : 'single shadow direction, flat ambient'));
      out.push('4. Capture: ' + (style === 'photo' ? '50 mm, f/2.0, eye level, shallow depth of field' : 'centred composition, generous negative space'));
      out.push('5. Finish: ' + (style === 'photo' ? 'natural grain, true-to-life colour' : 'clean edges, 6-8 flat colours'));
      out.push('');
      out.push('NEGATIVE PROMPT');
      out.push(negatives);
      out.push('');
      out.push('ASPECT TABLE (1 MP)');
      out.push(table(['aspect', 'pixels', 'use'], [['1:1', '1024 x 1024', 'avatar, icon'], ['3:2', '1216 x 832', 'web hero, print 4x6'], ['2:3', '832 x 1216', 'portrait print'], ['16:9', '1344 x 768', 'video still, slide'], ['9:16', '768 x 1344', 'story, wallpaper'], ['4:5', '928 x 1152', 'feed post']]));
      out.push('');
      out.push('AFTER GENERATION');
      out.push('Upscale 1.5-2x for print; keep the seed to re-roll small variations.');
      out.push('Check hands, text and background symmetry at 100% before publishing.');
      out.push('At ' + fx(w * h / 1e6, 2) + ' MP this file prints ' + fx(px2mm(w, 300) / 10, 1) + ' x ' + fx(px2mm(h, 300) / 10, 1) + ' cm at 300 DPI.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 33. app icon exports                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-app-icon', group: GI, cat: 'image',
    name: 'App Icon Export Set',
    desc: 'Generate iOS, Android and web icon sizes with safe-area geometry.',
    fields: [
      { k: 'master', l: 'Master size (px)', t: 'number', v: 1024 },
      { k: 'platform', l: 'Platform', t: 'select', v: 'all', opts: ['ios', 'android', 'web', 'all'] },
      { k: 'radius', l: 'Corner radius (%)', t: 'number', v: 22 },
      { k: 'bg', l: 'Tile colour', t: 'text', v: '#0F172A' }
    ],
    run: (v) => {
      const master = clamp(Math.round(N(v.master, 1024)), 192, 4096);
      const platform = S(v.platform, 'all');
      const radius = clamp(N(v.radius, 22), 0, 50);
      const bg = S(v.bg, '#0F172A');
      const ios = [1024, 180, 167, 152, 120, 87, 80, 76, 60, 58, 40, 29, 20];
      const android = [512, 192, 144, 96, 72, 48];
      const web = [512, 384, 192, 180, 152, 144, 128, 96, 72, 48, 32, 16];
      const pick = platform === 'ios' ? ios : platform === 'android' ? android : platform === 'web' ? web : [1024, 512, 192, 180, 167, 152, 144, 128, 120, 96, 87, 80, 76, 72, 60, 58, 48, 40, 32, 29, 20, 16];
      const rows = pick.map((s) => [s + ' x ' + s, fx(s / master * 100, 1) + '%', fx(s * radius / 100, 1) + ' px', platform === 'android' && s >= 192 ? 'adaptive foreground' : s === 180 ? 'apple-touch' : s <= 32 ? 'favicon' : 'app icon']);
      const out = [];
      out.push('APP ICON SET');
      out.push('Master : ' + master + ' x ' + master + ' px, tile ' + bg + ', radius ' + fx(radius, 0) + '% (' + fx(master * radius / 100, 0) + ' px at master)');
      out.push('Count  : ' + pick.length + ' raster sizes for ' + platform);
      out.push('');
      out.push(table(['size', 'scale of master', 'corner radius', 'role'], rows));
      out.push('');
      out.push('SAFE AREAS');
      out.push('iOS: artwork may fill the square; the system applies its own mask. Keep glyphs inside ' + fx(0.8, 1) + ' of the width (' + Math.round(master * 0.8) + ' px at master).');
      out.push('Android adaptive: 108 dp canvas with a 72 dp visible circle, so keep content within ' + fx(72 / 108 * 100, 0) + '% of the tile and put the background on its own layer.');
      out.push('Maskable web icons: 80% safe circle, 40% padding around the glyph.');
      out.push('');
      out.push('FILES');
      out.push('icon-' + master + '.png  (store master, no alpha for iOS)');
      out.push('icon-192.png, icon-512.png  (PWA manifest)');
      out.push('android/mipmap-xxxhdpi/ic_launcher.png = 192 px; adaptive foreground at 432 px.');
      out.push('favicon.ico = 16 + 32 + 48 frames.');
      out.push('');
      out.push('CHECKS');
      out.push('Rasterise with a single downscale from the master; repeated resizes soften edges.');
      out.push('Test the 16 px version: glyph strokes thinner than ' + fx(master / 16 / 8, 2) + ' master px disappear.');
      out.push('Keep one monochrome variant for notification and tinted contexts.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 34. GIF / animation plan                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-gif-edit', group: GI, cat: 'image',
    name: 'GIF & Frame Planner',
    desc: 'Frame counts, delays, palette depth and size estimates for animation.',
    fields: [
      { k: 'fps', l: 'Frames per second', t: 'number', v: 15 },
      { k: 'dur', l: 'Duration (s)', t: 'number', v: 3 },
      { k: 'w', l: 'Width (px)', t: 'number', v: 480 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 480 },
      { k: 'colors', l: 'Palette colours', t: 'number', v: 128 },
      { k: 'loop', l: 'Loop', t: 'select', v: 'forever', opts: ['forever', 'once', '3-times'] }
    ],
    run: (v) => {
      const fps = clamp(Math.round(N(v.fps, 15)), 1, 60);
      const dur = clamp(N(v.dur, 3), 0.1, 120);
      const w = Math.max(8, Math.round(N(v.w, 480)));
      const h = Math.max(8, Math.round(N(v.h, 480)));
      const colors = clamp(Math.round(N(v.colors, 128)), 2, 256);
      const loop = S(v.loop, 'forever');
      const frames = Math.max(1, Math.round(fps * dur));
      const delay = Math.round(100 / fps);
      const bits = Math.max(1, Math.ceil(Math.log(colors) / Math.LN2));
      const raw = w * h * bits / 8;
      const compressed = raw * 0.48 * frames + 800;
      const out = [];
      out.push('ANIMATION PLAN');
      out.push('Timing : ' + fps + ' fps for ' + fx(dur, 2) + ' s -> ' + frames + ' frames at ' + delay + ' cs each (' + fx(delay * 10, 0) + ' ms)');
      out.push('Canvas : ' + w + ' x ' + h + ' px, palette ' + colors + ' colours (' + bits + ' bits/px)');
      out.push('Loop   : ' + loop);
      out.push('Estimate: ' + humanKB(compressed) + ' (raw frames would be ' + humanKB(raw * frames) + ')');
      out.push('');
      out.push('DELAY TABLE');
      out.push(table(['fps', 'delay cs', 'frames for ' + fx(dur, 1) + ' s', 'feel'], [8, 10, 12, 15, 24, 30].map((f) => [f, Math.round(100 / f), Math.round(f * dur), f <= 8 ? 'choppy, tiny file' : f <= 12 ? 'cartoon' : f <= 15 ? 'web loop' : f <= 24 ? 'smooth' : 'video-like, heavy'])));
      out.push('');
      out.push('OPTIMISATION');
      out.push('1. Reduce to ' + w + ' x ' + h + '; every 10% cut in each dimension saves about 19% of pixels.');
      out.push('2. Drop to ' + Math.max(2, Math.round(colors / 2)) + ' colours if banding is tolerable: ' + humanKB(compressed * 0.82) + '.');
      out.push('3. Diff frames: store only changed rectangles; motion on a still background compresses to a fraction.');
      out.push('4. Cut ' + Math.max(1, Math.round(frames * 0.2)) + ' frames by easing instead of trimming duration.');
      out.push('5. Prefer WebP or MP4 for anything over 2 MB; support is now near-universal.');
      out.push('');
      out.push('QUALITY RISKS');
      out.push('GIF has 1-bit alpha: soft shadows will fringe. Composite onto a flat background colour first.');
      out.push('Dithering hides banding but inflates the file; test ' + Math.min(100, Math.round(colors * 0.6)) + '% diffusion.');
      out.push('Export at ' + delay + ' cs, not ms - browsers round sub-centisecond delays unpredictably.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 35. signature extraction                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-signature', group: GI, cat: 'image',
    name: 'Signature Cutout Spec',
    desc: 'Extract a scanned signature to transparent ink at a print size.',
    fields: [
      { k: 'dpi', l: 'Scan DPI', t: 'number', v: 600 },
      { k: 'sw', l: 'Scan width (px)', t: 'number', v: 2400 },
      { k: 'sh', l: 'Scan height (px)', t: 'number', v: 1000 },
      { k: 'ink', l: 'Ink colour', t: 'text', v: '#1B2A6B' },
      { k: 'paper', l: 'Paper colour', t: 'text', v: '#FDFDF8' },
      { k: 'thr', l: 'Ink threshold (0-255)', t: 'number', v: 170 },
      { k: 'printmm', l: 'Print width (mm)', t: 'number', v: 40 }
    ],
    run: (v) => {
      const dpi = clamp(N(v.dpi, 600), 72, 2400);
      const sw = Math.max(10, Math.round(N(v.sw, 2400)));
      const sh = Math.max(10, Math.round(N(v.sh, 1000)));
      const ink = hex2rgb(S(v.ink, '#1B2A6B'));
      const paper = hex2rgb(S(v.paper, '#FDFDF8'));
      const thr = clamp(Math.round(N(v.thr, 170)), 1, 254);
      const printmm = clamp(N(v.printmm, 40), 5, 200);
      const inkLum = relLum(ink[0], ink[1], ink[2]) * 255;
      const paperLum = relLum(paper[0], paper[1], paper[2]) * 255;
      const contrastV = contrast(ink[0], ink[1], ink[2], paper[0], paper[1], paper[2]);
      const trimW = Math.round(sw * 0.82), trimH = Math.round(sh * 0.45);
      const printPx = mm2px(printmm, 600);
      const out = [];
      out.push('SIGNATURE CUTOUT');
      out.push('Scan   : ' + sw + ' x ' + sh + ' px at ' + fx(dpi, 0) + ' DPI (' + fx(sw / dpi * 25.4, 1) + ' x ' + fx(sh / dpi * 25.4, 1) + ' mm)');
      out.push('Ink    : ' + rgb2hex(ink[0], ink[1], ink[2]) + ' (luminance ' + fx(inkLum, 0) + ') on ' + rgb2hex(paper[0], paper[1], paper[2]) + ' (luminance ' + fx(paperLum, 0) + ')');
      out.push('Contrast: ' + fx(contrastV, 2) + ':1 - ' + (contrastV > 7 ? 'clean separation' : 'lift the scan contrast before keying'));
      out.push('Threshold: grey ' + thr + ' -> alpha = clamp((' + thr + ' - grey) / ' + Math.max(1, thr - 40) + ', 0, 1)');
      out.push('');
      out.push('EXTRACTION');
      out.push('1. Crop to the ink bounding box: expect about ' + trimW + ' x ' + trimH + ' px after trimming empty margins.');
      out.push('2. Normalise paper to white, then convert to alpha with the threshold above.');
      out.push('3. Recolour the alpha to ' + rgb2hex(ink[0], ink[1], ink[2]) + ' so the signature prints in the brand ink.');
      out.push('4. Remove specks under ' + Math.max(2, Math.round(sh / 300)) + ' px and close gaps under 2 px.');
      out.push('');
      out.push('PRINT & PLACEMENT');
      out.push('Width ' + fx(printmm, 1) + ' mm needs ' + printPx + ' px at 600 DPI; current crop has ' + trimW + ' px (' + fx(safeDiv(trimW, printPx, 0), 2) + 'x of what is needed).');
      out.push('On an A4 page at 25 mm from the left and 60 mm from the bottom, place a ' + printPx + ' x ' + Math.round(printPx * safeDiv(trimH, trimW, 1)) + ' px PNG.');
      out.push('Keep the stroke weight above 0.25 mm in print, or it fades at 300 DPI.');
      out.push('');
      out.push('OUTPUT');
      out.push('PNG-24 with alpha, ' + trimW + ' x ' + trimH + ' px, estimated ' + humanKB(trimW * trimH * 1.1 / 8192) + '.');
      out.push('Also keep a 1-bit TIFF for archival and a black SVG trace at 2 px stroke for embossing.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 36. sprite sheet                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-sprite', group: GI, cat: 'image',
    name: 'Sprite Sheet Coordinates',
    desc: 'Sheet geometry, per-frame offsets and a CSS background-position map.',
    fields: [
      { k: 'fw', l: 'Frame width (px)', t: 'number', v: 64 },
      { k: 'fh', l: 'Frame height (px)', t: 'number', v: 64 },
      { k: 'cols', l: 'Columns', t: 'number', v: 8 },
      { k: 'rows', l: 'Rows', t: 'number', v: 2 },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 0 },
      { k: 'pad', l: 'Sheet padding (px)', t: 'number', v: 0 },
      { k: 'count', l: 'Frames used', t: 'number', v: 14 }
    ],
    run: (v) => {
      const fw = Math.max(1, Math.round(N(v.fw, 64)));
      const fh = Math.max(1, Math.round(N(v.fh, 64)));
      const cols = clamp(Math.round(N(v.cols, 8)), 1, 64);
      const rows = clamp(Math.round(N(v.rows, 2)), 1, 64);
      const gap = Math.max(0, Math.round(N(v.gap, 0)));
      const pad = Math.max(0, Math.round(N(v.pad, 0)));
      const count = clamp(Math.round(N(v.count, 14)), 1, cols * rows);
      const W = pad * 2 + cols * fw + (cols - 1) * gap;
      const H = pad * 2 + rows * fh + (rows - 1) * gap;
      const out = [];
      out.push('SPRITE SHEET');
      out.push('Frames : ' + fw + ' x ' + fh + ' px, ' + cols + ' x ' + rows + ' grid, ' + count + ' used');
      out.push('Sheet  : ' + W + ' x ' + H + ' px (' + fx(W * H / 1048576, 2) + ' MP), gap ' + gap + ', padding ' + pad);
      out.push('Unused : ' + (cols * rows - count) + ' cells');
      out.push('');
      out.push('FRAME MAP (first 10)');
      const pos = [];
      for (let i = 0; i < Math.min(count, 10); i++) {
        const c = i % cols, r = Math.floor(i / cols);
        pos.push([i, c, r, pad + c * (fw + gap), pad + r * (fh + gap)]);
      }
      out.push(table(['frame', 'col', 'row', 'x', 'y'], pos));
      out.push('');
      out.push('CSS');
      out.push('.sprite { width: ' + fw + 'px; height: ' + fh + 'px; background-image: url(sheet.png); background-size: ' + W + 'px ' + H + 'px; }');
      out.push('.sprite[data-f="0"] { background-position: 0 0; }');
      out.push('.sprite[data-f="1"] { background-position: -' + (fw + gap) + 'px 0; }');
      out.push('.sprite[data-f="' + cols + '"] { background-position: 0 -' + (fh + gap) + 'px; }');
      out.push('');
      out.push('ATLAS JSON');
      out.push('{ "frames": { "f0": { "x": ' + pad + ', "y": ' + pad + ', "w": ' + fw + ', "h": ' + fh + ' },');
      out.push('  "f1": { "x": ' + (pad + fw + gap) + ', "y": ' + pad + ', "w": ' + fw + ', "h": ' + fh + ' } },');
      out.push('  "meta": { "size": { "w": ' + W + ', "h": ' + H + ' }, "scale": "1" } }');
      out.push('');
      out.push('NOTES');
      out.push('Keep frames on integer pixel boundaries; half pixels blur on non-retina screens.');
      out.push('For retina sheets double the frame size and set background-size to the CSS size.');
      out.push('Power-of-two sheets (' + Math.pow(2, Math.ceil(Math.log2(W))) + ' x ' + Math.pow(2, Math.ceil(Math.log2(H))) + ') help older GPUs but are no longer required.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 37. filter preset                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-filter', group: GI, cat: 'image',
    name: 'Filter Preset Generator',
    desc: 'Translate a look into CSS filter values, channel gains and an SVG matrix.',
    fields: [
      { k: 'preset', l: 'Look', t: 'select', v: 'warm-film', opts: ['warm-film', 'cool-cinema', 'noir', 'faded', 'vivid', 'sepia'] },
      { k: 'strength', l: 'Strength (%)', t: 'number', v: 100 },
      { k: 'exp', l: 'Exposure (-2..2)', t: 'number', v: 0.1 },
      { k: 'temp', l: 'Temperature (-100..100)', t: 'number', v: 15 }
    ],
    run: (v) => {
      const preset = S(v.preset, 'warm-film');
      const st = clamp(N(v.strength, 100), 0, 200) / 100;
      const exp = clamp(N(v.exp, 0.1), -2, 2);
      const temp = clamp(N(v.temp, 15), -100, 100);
      const base = {
        'warm-film': { sat: 108, con: 112, bri: 103, sep: 18, hue: -4, r: 1.05, g: 1.0, b: 0.93 },
        'cool-cinema': { sat: 92, con: 118, bri: 97, sep: 4, hue: 8, r: 0.94, g: 1.0, b: 1.07 },
        'noir': { sat: 0, con: 132, bri: 98, sep: 0, hue: 0, r: 1, g: 1, b: 1 },
        'faded': { sat: 78, con: 88, bri: 108, sep: 12, hue: -2, r: 1.02, g: 1.0, b: 1.02 },
        'vivid': { sat: 138, con: 118, bri: 102, sep: 0, hue: 0, r: 1.03, g: 1.0, b: 0.97 },
        'sepia': { sat: 40, con: 105, bri: 102, sep: 72, hue: -8, r: 1.08, g: 1.0, b: 0.9 }
      }[preset] || { sat: 100, con: 100, bri: 100, sep: 0, hue: 0, r: 1, g: 1, b: 1 };
      const mix = (target) => fx(100 + (target - 100) * st, 1);
      const sat = N(mix(base.sat), 100);
      const con = N(mix(base.con), 100);
      const bri = N(mix(base.bri + exp * 8), 100);
      const sep = N(mix(base.sep), 0);
      const hue = fx(base.hue * st, 1);
      const rG = base.r + temp / 800, bG = base.b - temp / 800;
      const out = [];
      out.push('FILTER PRESET: ' + preset.toUpperCase());
      out.push('Strength ' + fx(st * 100, 0) + '%, exposure ' + fx(exp, 2) + ', temperature ' + fx(temp, 0));
      out.push(table(['channel', 'gain', 'note'], [['red', 'x' + fx(rG, 3), temp > 0 ? 'warm push' : 'cool pull'], ['green', 'x1.000', 'anchor'], ['blue', 'x' + fx(bG, 3), temp > 0 ? 'cool pull' : 'warm push']]));
      out.push('');
      out.push('CSS');
      out.push('filter: brightness(' + fx(bri / 100, 3) + ') contrast(' + fx(con / 100, 3) + ') saturate(' + fx(sat / 100, 3) + ') sepia(' + fx(sep / 100, 3) + ') hue-rotate(' + hue + 'deg);');
      out.push('');
      out.push('CHANNEL MATHS');
      out.push("r' = clamp(r * " + fx(rG, 3) + ' * ' + fx(bri / 100, 3) + ')');
      out.push("g' = clamp(g * " + fx(bri / 100, 3) + ')');
      out.push("b' = clamp(b * " + fx(bG, 3) + ' * ' + fx(bri / 100, 3) + ')');
      out.push('then contrast: out = (in - 128) * ' + fx(con / 100, 3) + ' + 128');
      out.push('');
      out.push('SVG MATRIX');
      out.push('<feColorMatrix type="matrix" values="');
      out.push(fx(0.213 + 0.787 * sat / 100, 3) + ' ' + fx(0.715 - 0.715 * sat / 100, 3) + ' ' + fx(0.072 - 0.072 * sat / 100, 3) + ' 0 0');
      out.push(fx(0.213 - 0.213 * sat / 100, 3) + ' ' + fx(0.715 + 0.285 * sat / 100, 3) + ' ' + fx(0.072 - 0.072 * sat / 100, 3) + ' 0 0');
      out.push(fx(0.213 - 0.213 * sat / 100, 3) + ' ' + fx(0.715 - 0.715 * sat / 100, 3) + ' ' + fx(0.072 + 0.928 * sat / 100, 3) + ' 0 0');
      out.push('0 0 0 1 0"/>');
      out.push('');
      out.push('LOOK NOTES');
      out.push(preset === 'noir' ? 'Desaturate fully, then dodge highlights +8%; add grain 3% at final size.' :
        preset === 'faded' ? 'Lift blacks to 18/255 and drop the white point to 242/255 for the matte look.' :
          preset === 'vivid' ? 'Watch skin tones: saturate under 140% or faces go orange.' :
            preset === 'sepia' ? 'Keep sepia under 75% or detail in shadows disappears.' :
              preset === 'cool-cinema' ? 'Teal shadows pair with warm skin; split-tone after the base filter.' :
                'Halation on highlights sells the film look; keep it under 3 px at 1080p.');
      out.push('Apply once at full resolution; stacking the filter twice doubles the contrast drift.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 38. camera framing overlay                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-camera-frame', group: GI, cat: 'image',
    name: 'Camera Frame Overlay',
    desc: 'Generate an SVG framing guide with exact line coordinates.',
    fields: [
      { k: 'w', l: 'Frame width (px)', t: 'number', v: 1920 },
      { k: 'h', l: 'Frame height (px)', t: 'number', v: 1080 },
      { k: 'type', l: 'Guide', t: 'select', v: 'thirds', opts: ['thirds', 'golden', 'grid4', 'crosshair', 'center-box'] },
      { k: 'lw', l: 'Line width (px)', t: 'number', v: 2 },
      { k: 'colour', l: 'Line colour', t: 'text', v: '#FFFFFF' },
      { k: 'opacity', l: 'Opacity', t: 'number', v: 0.55 }
    ],
    run: (v) => {
      const w = Math.max(16, Math.round(N(v.w, 1920)));
      const h = Math.max(16, Math.round(N(v.h, 1080)));
      const type = S(v.type, 'thirds');
      const lw = clamp(N(v.lw, 2), 0.5, 20);
      const colour = S(v.colour, '#FFFFFF');
      const op = clamp(N(v.opacity, 0.55), 0.05, 1);
      const lines = [];
      const phi = 0.618;
      if (type === 'thirds') {
        [1 / 3, 2 / 3].forEach((f) => { lines.push(['v', Math.round(w * f)]); lines.push(['h', Math.round(h * f)]); });
      } else if (type === 'golden') {
        [phi, 1 - phi].forEach((f) => { lines.push(['v', Math.round(w * f)]); lines.push(['h', Math.round(h * f)]); });
      } else if (type === 'grid4') {
        [0.25, 0.5, 0.75].forEach((f) => { lines.push(['v', Math.round(w * f)]); lines.push(['h', Math.round(h * f)]); });
      } else if (type === 'crosshair') {
        lines.push(['v', Math.round(w / 2)]); lines.push(['h', Math.round(h / 2)]);
      }
      const box = Math.min(w, h) * 0.5;
      const out = [];
      out.push('FRAMING OVERLAY');
      out.push('Frame : ' + w + ' x ' + h + ' px (' + aspect(w, h) + '), guide ' + type);
      out.push('Style : ' + lw + ' px lines in ' + colour + ' at ' + fx(op * 100, 0) + '% opacity');
      out.push('');
      const rows = lines.map((l, i) => [i + 1, l[0] === 'v' ? 'vertical' : 'horizontal', l[1], fx(l[1] / (l[0] === 'v' ? w : h) * 100, 2) + '%']);
      out.push(rows.length ? table(['#', 'direction', 'position px', 'percent'], rows) : 'Box guide only');
      out.push('');
      out.push('SVG');
      out.push('<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" fill="none">');
      lines.forEach((l) => {
        if (l[0] === 'v') out.push('<line x1="' + l[1] + '" y1="0" x2="' + l[1] + '" y2="' + h + '" stroke="' + colour + '" stroke-width="' + lw + '" opacity="' + op + '"/>');
        else out.push('<line x1="0" y1="' + l[1] + '" x2="' + w + '" y2="' + l[1] + '" stroke="' + colour + '" stroke-width="' + lw + '" opacity="' + op + '"/>');
      });
      if (type === 'center-box') out.push('<rect x="' + Math.round((w - box) / 2) + '" y="' + Math.round((h - box) / 2) + '" width="' + Math.round(box) + '" height="' + Math.round(box) + '" stroke="' + colour + '" stroke-width="' + lw + '" opacity="' + op + '"/>');
      out.push('</svg>');
      out.push('');
      out.push('COMPOSITION CUES');
      const rows2 = [];
      [['top-left power point', Math.round(w / 3), Math.round(h / 3)], ['top-right', Math.round(w * 2 / 3), Math.round(h / 3)], ['bottom-left', Math.round(w / 3), Math.round(h * 2 / 3)], ['bottom-right', Math.round(w * 2 / 3), Math.round(h * 2 / 3)]].forEach((p) => rows2.push([p[0], p[1] + ', ' + p[2]]));
      out.push(table(['power point', 'x, y'], rows2));
      out.push('Centre box: ' + Math.round(box) + ' px square (' + fx(box / w * 100, 1) + '% of width) for a safe subject placement.');
      out.push('Horizon guidance: keep it on a guide line, never within 5% of the exact centre.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 39. dithering spec                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-dither', group: GI, cat: 'image',
    name: 'Dithering Matrix Builder',
    desc: 'Produce threshold matrices, diffusion weights and output depth.',
    fields: [
      { k: 'method', l: 'Method', t: 'select', v: 'bayer8', opts: ['bayer4', 'bayer8', 'floyd', 'atkinson'] },
      { k: 'levels', l: 'Output levels', t: 'number', v: 2 },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 1200 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 900 }
    ],
    run: (v) => {
      const method = S(v.method, 'bayer8');
      const levels = clamp(Math.round(N(v.levels, 2)), 2, 16);
      const w = Math.max(1, Math.round(N(v.w, 1200)));
      const h = Math.max(1, Math.round(N(v.h, 900)));
      const bayer = (n) => {
        if (n <= 1) return [[0]];
        const p = bayer(n / 2);
        const s = p.length;
        const outM = [];
        for (let y = 0; y < s * 2; y++) outM.push(new Array(s * 2).fill(0));
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const a = p[y][x] * 4;
            outM[y][x] = a;
            outM[y][x + s] = a + 2;
            outM[y + s][x] = a + 3;
            outM[y + s][x + s] = a + 1;
          }
        }
        return outM;
      };
      const size = method === 'bayer4' ? 4 : 8;
      const mat = bayer(size);
      const rows = [];
      if (method === 'bayer4' || method === 'bayer8') {
        for (let y = 0; y < size; y++) {
          rows.push(mat[y].map((x) => padL(String(x).padStart(1), 2)));
        }
      }
      const out = [];
      out.push('DITHERING SPEC');
      out.push('Method : ' + method + ', ' + levels + ' output levels' + (levels === 2 ? ' (1-bit)' : ''));
      out.push('Image  : ' + w + ' x ' + h + ' px, threshold matrix repeats every ' + (method === 'bayer4' || method === 'bayer8' ? size : 1) + ' px');
      out.push('Quant  : step ' + fx(255 / (levels - 1), 2) + ' grey levels, error ' + fx(255 / (levels - 1) / 2, 2) + ' max per pixel');
      out.push('Output : ' + (levels === 2 ? 'PNG 1-bit' : 'PNG 4-bit indexed') + ', estimate ' + humanKB(w * h * (levels === 2 ? 0.12 : 0.35) / 8192));
      out.push('');
      if (rows.length) {
        out.push('THRESHOLD MATRIX (' + size + ' x ' + size + ', 0-' + (size * size - 1) + ')');
        out.push(rows.map((r) => r.join(' ')).join('\n'));
        out.push('Normalised threshold: (value + 0.5) / ' + (size * size) + ' -> 0.0 to 1.0');
        out.push('Pixel rule: on = luma / 255 > threshold, where threshold = (value + 0.5) / ' + (size * size));
      } else if (method === 'floyd') {
        out.push('ERROR DIFFUSION (Floyd-Steinberg, divisor 16)');
        out.push('       X   7');
        out.push('  3   5   1');
        out.push('Kernel: right 7/16, down-left 3/16, down 5/16, down-right 1/16');
        out.push('Scan left to right, top to bottom; serpentine scan reduces worm artefacts.');
      } else {
        out.push('ERROR DIFFUSION (Atkinson, divisor 8)');
        out.push('       X   1   1');
        out.push('   1   1   1');
        out.push('       1');
        out.push('Kernel: 1/8 to six neighbours; 25% of the error is discarded, giving higher contrast.');
      }
      out.push('');
      out.push('PARAMETERS');
      out.push(table(['setting', 'value'], [
        ['levels', levels],
        ['matrix cell', (method === 'bayer4' || method === 'bayer8' ? size : 1) + ' px'],
        ['error carried', '+/- ' + fx(255 / (levels - 1) / 2, 1) + ' levels'],
        ['contrast pre-boost', method === 'floyd' ? '1.0' : '1.08'],
        ['gamma', '1.0 (apply before dithering, never after)']
      ]));
      out.push('');
      out.push('RIBBONING CHECK');
      out.push('Ordered dithering shows a crosshatch at ' + fx(1 / size * 100, 1) + '% of image height; viewed at 100% it reads as texture, not banding.');
      out.push('Diffusion hides structure but produces worm trails in smooth gradients - add grain of 2% first.');
      out.push('For print, use 4 levels at 600 DPI; for screens, 2 levels at 1x and never upscale the result.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 40. face blur / redaction                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-blur-faces', group: GI, cat: 'image',
    name: 'Face Redaction Planner',
    desc: 'Size blur or pixelation so faces cannot be recovered, with box coordinates.',
    fields: [
      { k: 'n', l: 'Faces', t: 'number', v: 3 },
      { k: 'fw', l: 'Face width (px)', t: 'number', v: 180 },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 3000 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 2000 },
      { k: 'method', l: 'Method', t: 'select', v: 'gaussian', opts: ['gaussian', 'pixelate', 'solid'] },
      { k: 'margin', l: 'Box margin (%)', t: 'number', v: 20 }
    ],
    run: (v) => {
      const n = clamp(Math.round(N(v.n, 3)), 1, 200);
      const fw = Math.max(8, Math.round(N(v.fw, 180)));
      const W = Math.max(1, Math.round(N(v.w, 3000)));
      const H = Math.max(1, Math.round(N(v.h, 2000)));
      const method = S(v.method, 'gaussian');
      const marginP = clamp(N(v.margin, 20), 0, 100);
      const fh = Math.round(fw * 1.3);
      const bw = Math.round(fw * (1 + marginP / 100));
      const bh = Math.round(fh * (1 + marginP / 100));
      const sigma = Math.max(4, Math.round(fw / 14));
      const block = Math.max(4, Math.round(fw / 10));
      const cols = Math.max(1, Math.ceil(n / 3));
      const rowsN = Math.max(1, Math.ceil(n / cols));
      const out = [];
      out.push('FACE REDACTION PLAN');
      out.push('Image  : ' + W + ' x ' + H + ' px (' + fx(W * H / 1e6, 2) + ' MP), ' + n + ' face' + (n === 1 ? '' : 's') + ' of about ' + fw + ' x ' + fh + ' px');
      out.push('Boxes  : ' + bw + ' x ' + bh + ' px each (includes ' + fx(marginP, 0) + '% margin)');
      out.push('Method : ' + method + (method === 'gaussian' ? ' with sigma ' + sigma + ' px (>= face width / 14)' : method === 'pixelate' ? ' with ' + block + ' px blocks (>= face width / 10)' : ' with flat fill'));
      out.push('Strength check: ' + (method === 'gaussian' ? sigma >= fw / 16 : method === 'pixelate' ? block >= fw / 12 : true) ? 'meets the irreversibility floor' : 'below the floor - increase strength');
      out.push('');
      out.push('BOX GRID (auto-placed, adjust to the real faces)');
      const pos = [];
      for (let i = 0; i < Math.min(n, 9); i++) {
        const c = i % cols, r = Math.floor(i / cols);
        const x = Math.round((W / cols) * c + (W / cols - bw) / 2);
        const y = Math.round((H / rowsN) * r + (H / rowsN - bh) / 2);
        pos.push(['face ' + (i + 1), Math.max(0, x), Math.max(0, y), bw, bh]);
      }
      out.push(table(['face', 'x', 'y', 'w', 'h'], pos));
      out.push('');
      out.push('IMPLEMENTATION');
      if (method === 'gaussian') {
        out.push('ctx.filter = "blur(' + sigma + 'px)"; ctx.drawImage(src, x, y, bw, bh, x, y, bw, bh);');
        out.push('Blur the copy, not the original, and feather the box edge by ' + Math.round(sigma / 2) + ' px.');
      } else if (method === 'pixelate') {
        out.push('Downscale the box to ' + Math.round(bw / block) + ' x ' + Math.round(bh / block) + ' px, then upscale with imageSmoothingEnabled = false.');
      } else {
        out.push('Fill the box with #111827 at 100% opacity; add a 2 px border so the redaction reads as deliberate.');
      }
      out.push('');
      out.push('VERIFY');
      out.push('Rotate the image 15 degrees and look for residual facial structure - blur that survives rotation is safe.');
      out.push('Check reflections, windows and screens in the frame for a second copy of the face.');
      out.push('Strip metadata afterwards: it can carry a name that defeats the visual redaction.');
      out.push('Keep an unredacted master offline and publish only the redacted export.');
      return out.join('\n');
    }
  });

  const rng = (seed) => {
    let s = (Math.round(fin(seed) ? seed : 1) >>> 0) || 1;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };

  /* ------------------------------------------------------------------ */
  /* 41. auto enhance                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-auto-enhance', group: GI, cat: 'image',
    name: 'Auto Enhance Estimator',
    desc: 'Derive levels, white balance and gamma from histogram figures.',
    fields: [
      { k: 'black', l: 'Black point (0-255)', t: 'number', v: 12 },
      { k: 'white', l: 'White point (0-255)', t: 'number', v: 243 },
      { k: 'median', l: 'Median luminance', t: 'number', v: 96 },
      { k: 'clipS', l: 'Shadow clipping (%)', t: 'number', v: 1.2 },
      { k: 'clipH', l: 'Highlight clipping (%)', t: 'number', v: 0.4 },
      { k: 'wb', l: 'Cast', t: 'select', v: 'neutral', opts: ['neutral', 'warm', 'cool', 'green'] }
    ],
    run: (v) => {
      const black = clamp(N(v.black, 12), 0, 254);
      const white = clamp(N(v.white, 243), black + 1, 255);
      const median = clamp(N(v.median, 96), 1, 254);
      const clipS = clamp(N(v.clipS, 1.2), 0, 100);
      const clipH = clamp(N(v.clipH, 0.4), 0, 100);
      const cast = S(v.wb, 'neutral');
      const norm = clamp((median - black) / (white - black), 0.01, 0.99);
      const gamma = clamp(Math.log(0.5) / Math.log(norm), 0.35, 3.2);
      const map = (x) => {
        const t = clamp((x - black) / (white - black), 0, 1);
        return Math.pow(t, gamma) * 255;
      };
      const gains = cast === 'warm' ? [1.06, 1.0, 0.94] : cast === 'cool' ? [0.94, 1.0, 1.06] : cast === 'green' ? [1.0, 0.95, 0.97] : [1, 1, 1];
      const out = [];
      out.push('AUTO ENHANCE');
      out.push('Histogram: black ' + black + ', white ' + white + ', median ' + median + ', clipping ' + fx(clipS, 1) + '% / ' + fx(clipH, 1) + '%');
      out.push('Levels  : in ' + black + '-' + white + ', gamma ' + fx(gamma, 2) + ' (maps median to 128)');
      out.push('Cast    : ' + cast + ' -> gains R' + fx(gains[0], 2) + ' G' + fx(gains[1], 2) + ' B' + fx(gains[2], 2));
      out.push('');
      out.push('TRANSFER TABLE');
      out.push(table(['input', 'after levels', 'contrast at 128'], [0, 32, 64, 96, 128, 160, 192, 224, 255].map((x) => {
        const y = map(x);
        return [x, fx(y, 0), fx(y, 0) <= 250 ? 'within range' : 'clipped'];
      })));
      out.push('');
      out.push('SETTINGS');
      out.push(table(['control', 'value'], [
        ['input black', black],
        ['input white', white],
        ['midtone gamma', fx(gamma, 2)],
        ['output black', clipS > 2 ? 6 : 0],
        ['output white', clipH > 1.5 ? 249 : 255],
        ['shadow recovery', '-' + fx(clamp(clipS * 4, 0, 40), 0) + '%'],
        ['highlight recovery', '-' + fx(clamp(clipH * 6, 0, 50), 0) + '%'],
        ['clarity', '+' + fx(clipS > 1 ? 12 : 6, 0)]
      ]));
      out.push('');
      out.push('NOTES');
      out.push(clipS > 3 ? 'Shadows are crushed: raise exposure +' + fx(clipS / 3, 1) + '/3 EV and recover instead of lifting black.' : 'Shadow detail is intact; a small black lift is safe.');
      out.push(median < 80 ? 'Scene is underexposed by about ' + fx(Math.log2(128 / Math.max(1, median)), 1) + ' stops.' : median > 165 ? 'Scene is bright; pull highlights before adding contrast.' : 'Median is close to mid-grey; light touch only.');
      out.push('Apply white balance before levels, and sharpen last.');
      out.push('Export a before/after pair for review; auto settings are a starting point, not a verdict.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 42. oil paint                                                       */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-oil-paint', group: GI, cat: 'image',
    name: 'Oil Paint Filter Budget',
    desc: 'Size the brush kernel and estimate the cost of a painterly filter.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 2400 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 1600 },
      { k: 'r', l: 'Brush radius (px)', t: 'number', v: 5 },
      { k: 'levels', l: 'Intensity bins', t: 'number', v: 20 },
      { k: 'passes', l: 'Passes', t: 'number', v: 1 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 2400)));
      const h = Math.max(1, Math.round(N(v.h, 1600)));
      const r = clamp(Math.round(N(v.r, 5)), 1, 40);
      const levels = clamp(Math.round(N(v.levels, 20)), 2, 64);
      const passes = clamp(Math.round(N(v.passes, 1)), 1, 5);
      const kernel = (2 * r + 1) * (2 * r + 1);
      const ops = w * h * kernel * passes;
      const secs = ops / 60e6;
      const bins = levels;
      const out = [];
      out.push('OIL PAINT FILTER');
      out.push('Canvas : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP)');
      out.push('Brush  : radius ' + r + ' px -> ' + kernel + ' px kernel');
      out.push('Bins   : ' + bins + ' intensity levels (' + fx(256 / bins, 1) + ' grey per bin)');
      out.push('Passes : ' + passes + ' -> ' + fx(ops / 1e6, 1) + ' million kernel reads, about ' + fx(secs, 1) + ' s at 60 M/s');
      out.push('Memory : ' + fx(w * h * (4 + bins * 4) / 1048576, 1) + ' MB for pixels plus histogram bins');
      out.push('');
      out.push('PARAMETER GUIDE');
      out.push(table(['radius', 'kernel', 'look', 'relative cost'], [1, 3, 5, 8, 12].map((rr) => {
        const k = (2 * rr + 1) * (2 * rr + 1);
        return [rr + ' px', k, rr <= 1 ? 'subtle smear' : rr <= 3 ? 'soft brush' : rr <= 5 ? 'classic oil' : rr <= 8 ? 'heavy impasto' : 'poster smear', fx(k / 9, 1) + 'x'];
      })));
      out.push('');
      out.push('PIPELINE');
      out.push('1. Pre-blur with sigma ' + fx(r / 3, 1) + ' px so the kernel picks a dominant colour instead of noise.');
      out.push('2. For each pixel find the most frequent intensity bin in the window and take the mean colour of that bin.');
      out.push('3. Mix ' + fx(65, 0) + '% filtered with 35% original to keep edges readable.');
      out.push('4. Add canvas texture at 6-10% overlay; a flat result looks like plastic.');
      out.push('');
      out.push('SHORTCUTS');
      out.push('Downscale to ' + Math.round(w * 0.5) + ' x ' + Math.round(h * 0.5) + ', filter, then upscale: 4x faster, similar look at normal viewing.');
      out.push('With radius ' + r + ' the finest usable detail is about ' + (2 * r + 1) + ' px; do not judge it at 400% zoom.');
      out.push('Use ' + fx(passes + 1, 0) + ' passes for a posterised mural, one pass for photography.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 43. tilt shift                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-tilt-shift', group: GI, cat: 'image',
    name: 'Tilt-Shift Mask Builder',
    desc: 'Compute the sharp band, blur falloff and gradient stops for miniature look.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 3000 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 2000 },
      { k: 'centre', l: 'Focus band centre (%)', t: 'number', v: 55 },
      { k: 'band', l: 'Band height (%)', t: 'number', v: 18 },
      { k: 'blur', l: 'Max blur (px)', t: 'number', v: 14 },
      { k: 'falloff', l: 'Falloff (%)', t: 'number', v: 22 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 3000)));
      const h = Math.max(1, Math.round(N(v.h, 2000)));
      const centre = clamp(N(v.centre, 55), 0, 100);
      const band = clamp(N(v.band, 18), 2, 90);
      const blur = clamp(N(v.blur, 14), 1, 80);
      const fall = clamp(N(v.falloff, 22), 1, 90);
      const bandH = h * band / 100;
      const y0 = clamp(centre / 100 * h - bandH / 2, 0, h);
      const y1 = clamp(y0 + bandH, 0, h);
      const fh = h * fall / 100;
      const out = [];
      out.push('TILT-SHIFT MASK');
      out.push('Canvas   : ' + w + ' x ' + h + ' px');
      out.push('Sharp    : y ' + Math.round(y0) + ' to ' + Math.round(y1) + ' px (' + fx(band, 0) + '% band centred at ' + fx(centre, 0) + '%)');
      out.push('Falloff  : ' + fx(fall, 0) + '% = ' + Math.round(fh) + ' px each side');
      out.push('Max blur : ' + blur + ' px, reached at y ' + Math.max(0, Math.round(y0 - fh)) + ' and y ' + Math.min(h, Math.round(y1 + fh)));
      out.push('Sharp area: ' + fx(safeDiv(bandH * w, w * h, 0) * 100, 1) + '% of the frame');
      out.push('');
      out.push('GRADIENT STOPS (top to bottom)');
      out.push(table(['stop', 'position', 'blur px'], [
        ['blur full', '0%', blur],
        ['fade start', fx(clamp(y0 - fh, 0, h) / h * 100, 1) + '%', blur],
        ['sharp start', fx(y0 / h * 100, 1) + '%', 0],
        ['sharp end', fx(y1 / h * 100, 1) + '%', 0],
        ['fade end', fx(clamp(y1 + fh, 0, h) / h * 100, 1) + '%', blur],
        ['blur full', '100%', blur]
      ]));
      out.push('');
      out.push('SVG MASK');
      out.push('<linearGradient id="ts" x1="0" y1="0" x2="0" y2="1">');
      out.push('<stop offset="0" stop-color="#fff"/><stop offset="' + fx(clamp(y0 - fh, 0, h) / h, 3) + '" stop-color="#fff"/>');
      out.push('<stop offset="' + fx(y0 / h, 3) + '" stop-color="#000"/><stop offset="' + fx(y1 / h, 3) + '" stop-color="#000"/>');
      out.push('<stop offset="' + fx(clamp(y1 + fh, 0, h) / h, 3) + '" stop-color="#fff"/><stop offset="1" stop-color="#fff"/></linearGradient>');
      out.push('<mask id="m"><rect width="' + w + '" height="' + h + '" fill="url(#ts)"/></mask>');
      out.push('<!-- white = blurred layer, black = sharp original -->');
      out.push('');
      out.push('CSS');
      out.push('.sharp { position: relative; }');
      out.push('.blurred { filter: blur(' + blur + 'px); mask-image: linear-gradient(to bottom, #000 0%, #000 ' + fx(clamp(y0 - fh, 0, h) / h * 100, 1) + '%, transparent ' + fx(y0 / h * 100, 1) + '%, transparent ' + fx(y1 / h * 100, 1) + '%, #000 ' + fx(clamp(y1 + fh, 0, h) / h * 100, 1) + '%, #000 100%); }');
      out.push('');
      out.push('LOOK');
      out.push('Shoot from above at 30-45 degrees and keep one subject plane parallel to the sensor.');
      out.push('Saturate +' + fx(12, 0) + '% and raise contrast slightly; miniature scenes read as vivid.');
      out.push('Keep the sharp band over the subject' + (band < 10 ? ' - narrow bands need a very precise centre.' : '.'));
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 44. LSB steganography capacity                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-steganography', group: GI, cat: 'image',
    name: 'Steganography Capacity',
    desc: 'Work out hidden payload capacity and quality impact in LSB channels.',
    fields: [
      { k: 'w', l: 'Cover width (px)', t: 'number', v: 1920 },
      { k: 'h', l: 'Cover height (px)', t: 'number', v: 1080 },
      { k: 'ch', l: 'Channels used', t: 'number', v: 3 },
      { k: 'bits', l: 'Bits per channel', t: 'number', v: 1 },
      { k: 'msg', l: 'Message length (chars)', t: 'number', v: 500 },
      { k: 'header', l: 'Header bytes', t: 'number', v: 8 }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 1920)));
      const h = Math.max(1, Math.round(N(v.h, 1080)));
      const ch = clamp(Math.round(N(v.ch, 3)), 1, 4);
      const bits = clamp(Math.round(N(v.bits, 1)), 1, 4);
      const msg = clamp(Math.round(N(v.msg, 500)), 0, 1000000);
      const header = clamp(Math.round(N(v.header, 8)), 0, 1024);
      const pixels = w * h;
      const capacityBits = pixels * ch * bits;
      const capacityBytes = Math.floor(capacityBits / 8);
      const usable = Math.max(0, capacityBytes - header);
      const needBytes = msg * 1;
      const images = needBytes > usable ? Math.ceil((needBytes + header) / Math.max(1, capacityBytes)) : 1;
      const mse = (Math.pow(2, bits) - 1) * (Math.pow(2, bits) - 1) / 12;
      const psnr = mse > 0 ? 20 * Math.log10(255 / Math.sqrt(mse)) : 99;
      const fillPct = safeDiv(needBytes + header, capacityBytes, 0) * 100;
      const out = [];
      out.push('LSB STEGANOGRAPHY CAPACITY');
      out.push('Cover    : ' + w + ' x ' + h + ' px (' + fx(pixels / 1e6, 2) + ' MP), ' + ch + ' channel(s), ' + bits + ' bit(s) each');
      out.push('Raw      : ' + capacityBits.toLocaleString('en-IN') + ' bits = ' + capacityBytes.toLocaleString('en-IN') + ' bytes');
      out.push('After ' + header + '-byte header: ' + usable.toLocaleString('en-IN') + ' usable bytes (' + fx(usable / 1024, 1) + ' KB)');
      out.push('Message  : ' + msg.toLocaleString('en-IN') + ' chars -> ' + fx(fillPct, 2) + '% of capacity');
      out.push('Files    : ' + images + ' cover image(s) needed; ' + (needBytes <= usable ? 'one image is enough' : 'payload must be split'));
      out.push('');
      out.push('DETECTABILITY');
      out.push('Embedding distortion: mean square error ' + fx(mse, 3) + ', PSNR about ' + fx(clamp(psnr, 0, 99), 1) + ' dB');
      out.push(table(['bits/ch', 'capacity', 'PSNR est.', 'survives'], [
        [1, Math.floor(pixels * ch / 8).toLocaleString('en-IN') + ' B', '51-58 dB', 'PNG, mild JPEG q90'],
        [2, Math.floor(pixels * ch * 2 / 8).toLocaleString('en-IN') + ' B', '45-50 dB', 'PNG only'],
        [3, Math.floor(pixels * ch * 3 / 8).toLocaleString('en-IN') + ' B', '40-45 dB', 'PNG, visible noise in flat sky'],
        [4, Math.floor(pixels * ch * 4 / 8).toLocaleString('en-IN') + ' B', '36-40 dB', 'detectable by eye in gradients']
      ]));
      out.push('');
      out.push('RULES');
      out.push('Always save as PNG or a lossless format; any JPEG pass destroys LSB data.');
      out.push('Reserve the 4th channel only for opaque images; alpha edits break the payload.');
      out.push('Embed into a pseudo-random pixel order seeded by a passphrase so the pattern is not a horizontal band.');
      out.push('Keep fill under 25% of capacity: ' + fx(25, 0) + '% is the point where statistical tests start to win.');
      out.push('Capacity is a hard limit. ' + (needBytes > usable ? 'This message needs ' + images + ' carriers.' : 'This message fits with ' + fx(safeDiv(usable - needBytes, usable, 0) * 100, 1) + '% headroom.'));
      out.push('This is a technical capacity estimate; do not use it to hide data you have no right to carry.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 45. halftone screen                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-halftone', group: GI, cat: 'image',
    name: 'Halftone Screen Setup',
    desc: 'Convert print resolution and screen frequency into dot geometry.',
    fields: [
      { k: 'dpi', l: 'Output DPI', t: 'number', v: 1200 },
      { k: 'lpi', l: 'Screen frequency (LPI)', t: 'number', v: 85 },
      { k: 'wmm', l: 'Print width (mm)', t: 'number', v: 200 },
      { k: 'hmm', l: 'Print height (mm)', t: 'number', v: 150 },
      { k: 'shape', l: 'Dot shape', t: 'select', v: 'round', opts: ['round', 'ellipse', 'square', 'line'] }
    ],
    run: (v) => {
      const dpi = clamp(N(v.dpi, 1200), 72, 4800);
      const lpi = clamp(N(v.lpi, 85), 10, 300);
      const wmm = clamp(N(v.wmm, 200), 5, 2000);
      const hmm = clamp(N(v.hmm, 150), 5, 2000);
      const shape = S(v.shape, 'round');
      const cell = dpi / lpi;
      const W = mm2px(wmm, dpi), H = mm2px(hmm, dpi);
      const dotsX = Math.round(wmm / 25.4 * lpi), dotsY = Math.round(hmm / 25.4 * lpi);
      const angles = { round: '45 / 15 / 75 / 0', ellipse: '60 / 30 / 0', square: '0 / 45', line: '90' };
      const angleText = angles[shape] || angles.round;
      const out = [];
      out.push('HALFTONE SCREEN');
      out.push('Print  : ' + fx(wmm, 1) + ' x ' + fx(hmm, 1) + ' mm at ' + fx(dpi, 0) + ' DPI = ' + W + ' x ' + H + ' px');
      out.push('Screen : ' + fx(lpi, 0) + ' LPI -> cell ' + fx(cell, 2) + ' px, ' + fx(safeDiv(dpi, lpi, 0), 2) + ' device pixels per dot');
      out.push('Dots   : ' + dotsX + ' x ' + dotsY + ' = ' + (dotsX * dotsY).toLocaleString('en-IN') + ' dots');
      out.push('Shape  : ' + shape + ', screen angles ' + angleText + ' deg');
      out.push('Dot area range: 2% to 98% (' + fx(cell * cell * 0.02, 1) + ' to ' + fx(cell * cell * 0.98, 1) + ' px2)');
      out.push('');
      out.push('QUALITY CHECK');
      out.push(table(['dpi:lpi', 'cell px', 'verdict'], [1, 1.5, 2, 2.5, 3].map((ratio) => {
        const l = dpi / ratio;
        return [fx(ratio, 1) + ':1', fx(ratio, 2), ratio >= 2 ? 'printable, quantisation ' + fx(100 / (ratio * ratio), 1) + '%' : 'too coarse - raise DPI or lower LPI'];
      })));
      out.push('');
      out.push('PIXEL GENERATION');
      out.push('For each cell centre (cx, cy) compute coverage = 1 - luma/255, then radius r = ' + fx(cell / 2, 2) + ' * sqrt(coverage).');
      if (shape === 'ellipse') out.push('Ellipse: rx = r * 1.15, ry = r * 0.87, rotated 45 deg.');
      if (shape === 'square') out.push('Square: side = ' + fx(cell, 2) + ' * sqrt(coverage), axis aligned.');
      if (shape === 'line') out.push('Line: width = ' + fx(cell, 2) + ' * coverage, full cell height, angled 90 deg.');
      out.push('Rotate the grid by ' + (shape === 'round' ? '45' : '0') + ' deg to hide the screen direction; keep the same angle for all plates.');
      out.push('');
      out.push('NOTES');
      out.push('At ' + fx(lpi, 0) + ' LPI, minimum reproducible dot is ' + fx(safeDiv(1, lpi), 3) + ' in = ' + fx(25.4 / lpi, 3) + ' mm.');
      out.push('Viewing distance for this screen: ' + fx(300 / lpi * 2.54, 0) + ' cm before dots merge visually.');
      out.push('Export 1-bit PNG at the device resolution; never resample a halftone after generating it.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 46. glitch effect                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-glitch', group: GI, cat: 'image',
    name: 'Glitch Effect Builder',
    desc: 'Generate slice offsets, RGB shift and CSS keyframes deterministically.',
    fields: [
      { k: 'intensity', l: 'Intensity (0-100)', t: 'number', v: 55 },
      { k: 'slices', l: 'Slices', t: 'number', v: 7 },
      { k: 'shift', l: 'RGB shift (px)', t: 'number', v: 6 },
      { k: 'block', l: 'Block height (px)', t: 'number', v: 40 },
      { k: 'seed', l: 'Seed', t: 'number', v: 42 },
      { k: 'w', l: 'Width (px)', t: 'number', v: 1080 }
    ],
    run: (v) => {
      const intensity = clamp(N(v.intensity, 55), 0, 100);
      const slices = clamp(Math.round(N(v.slices, 7)), 1, 40);
      const shift = clamp(N(v.shift, 6), 0, 60);
      const block = clamp(N(v.block, 40), 2, 400);
      const seed = Math.round(N(v.seed, 42));
      const w = Math.max(1, Math.round(N(v.w, 1080)));
      const rand = rng(seed);
      const rows = [];
      for (let i = 0; i < slices; i++) {
        const y = Math.round(rand() * 100);
        const hgt = Math.round(1 + rand() * block / 4);
        const off = Math.round((rand() - 0.5) * 2 * shift * intensity / 50);
        rows.push([i + 1, y + '%', hgt + ' px', off + ' px', (rand() > 0.7 ? 'channel split' : 'shift only')]);
      }
      const out = [];
      out.push('GLITCH BUILDER');
      out.push('Params : intensity ' + fx(intensity, 0) + ', ' + slices + ' slices, RGB shift ' + shift + ' px, block ' + block + ' px, seed ' + seed);
      out.push('Canvas : ' + w + ' px wide');
      out.push('');
      out.push('SLICE MAP');
      out.push(table(['slice', 'top', 'height', 'x offset', 'effect'], rows));
      out.push('');
      out.push('CSS');
      out.push('.glitch { position: relative; overflow: hidden; }');
      out.push('.glitch::before, .glitch::after { content: ""; position: absolute; inset: 0; background: inherit; mix-blend-mode: screen; }');
      out.push('.glitch::before { transform: translateX(-' + shift + 'px); filter: hue-rotate(-25deg) saturate(1.4); animation: gl' + seed + ' .9s steps(2) infinite; }');
      out.push('.glitch::after { transform: translateX(' + shift + 'px); filter: hue-rotate(25deg) saturate(1.4); animation: gl' + seed + ' 1.1s steps(2) infinite reverse; }');
      out.push('@keyframes gl' + seed + ' { 0%,100% { clip-path: inset(0 0 92% 0); } 50% { clip-path: inset(' + Math.round(intensity * 0.5) + '% 0 20% 0); } }');
      out.push('');
      out.push('SVG DISPLACEMENT');
      out.push('<filter id="glitch"><feTurbulence type="fractalNoise" baseFrequency="0.' + Math.max(1, Math.round(intensity / 10)) + ' 0.0' + Math.max(1, Math.round(intensity / 20)) + '" numOctaves="2" seed="' + (seed % 100) + '" result="n"/>');
      out.push('<feDisplacementMap in="SourceGraphic" in2="n" scale="' + fx(shift * 2, 0) + '" xChannelSelector="R" yChannelSelector="G"/></filter>');
      out.push('');
      out.push('GUIDANCE');
      out.push('Keep slices under 3% of frame height for a digital look; bigger bands read as corruption.');
      out.push('Animate at 8-12 fps and hold each state for ' + Math.round(1000 / 10) + ' ms; continuous motion looks like noise.');
      out.push('Reset to a clean frame every 1.5-2 s so the subject stays legible.');
      out.push('Run the effect at final resolution: scaling a glitched image blurs the sharp channel splits.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 47. double exposure                                                 */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-double-exposure', group: GI, cat: 'image',
    name: 'Double Exposure Blend',
    desc: 'Fit two frames, pick a blend formula and get the CSS composite.',
    fields: [
      { k: 'bw', l: 'Base width (px)', t: 'number', v: 3000 },
      { k: 'bh', l: 'Base height (px)', t: 'number', v: 2000 },
      { k: 'ow', l: 'Overlay width (px)', t: 'number', v: 2400 },
      { k: 'oh', l: 'Overlay height (px)', t: 'number', v: 3200 },
      { k: 'mode', l: 'Blend mode', t: 'select', v: 'screen', opts: ['screen', 'multiply', 'overlay', 'soft-light', 'lighten'] },
      { k: 'opacity', l: 'Overlay opacity (0-1)', t: 'number', v: 0.55 },
      { k: 'mask', l: 'Mask', t: 'select', v: 'linear', opts: ['linear', 'radial', 'none'] }
    ],
    run: (v) => {
      const bw = Math.max(1, Math.round(N(v.bw, 3000)));
      const bh = Math.max(1, Math.round(N(v.bh, 2000)));
      const ow = Math.max(1, Math.round(N(v.ow, 2400)));
      const oh = Math.max(1, Math.round(N(v.oh, 3200)));
      const mode = S(v.mode, 'screen');
      const op = clamp(N(v.opacity, 0.55), 0, 1);
      const mask = S(v.mask, 'linear');
      const scale = Math.max(bw / ow, bh / oh);
      const fw = Math.round(ow * scale), fh = Math.round(oh * scale);
      const left = Math.round((bw - fw) / 2), top = Math.round((bh - fh) / 2);
      const formulas = {
        screen: 'out = 255 - (255-a)(255-b)/255',
        multiply: 'out = a*b/255',
        overlay: 'out = a < 128 ? 2ab/255 : 255 - 2(255-a)(255-b)/255',
        'soft-light': 'out = a + (2b-255)(sqrt(a/255) - a/255)*255',
        lighten: 'out = max(a, b)'
      };
      const out = [];
      out.push('DOUBLE EXPOSURE');
      out.push('Base   : ' + bw + ' x ' + bh + ' px (' + aspect(bw, bh) + ')');
      out.push('Overlay: ' + ow + ' x ' + oh + ' px (' + aspect(ow, oh) + ')');
      out.push('Fit    : cover at ' + fx(scale, 3) + 'x -> ' + fw + ' x ' + fh + ' px, crop offsets left ' + Math.abs(Math.min(0, left)) + ', top ' + Math.abs(Math.min(0, top)) + ' px');
      out.push('Mode   : ' + mode + ' at ' + fx(op * 100, 0) + '% opacity, mask ' + mask);
      out.push('Formula: ' + (formulas[mode] || formulas.screen));
      out.push('');
      out.push('EXPOSURE CHECK');
      out.push(table(['base luma', 'overlay luma', 'blended'], [0, 64, 128, 192, 255].map((a) => {
        const b = 128;
        let o;
        if (mode === 'multiply') o = a * b / 255;
        else if (mode === 'screen') o = 255 - (255 - a) * (255 - b) / 255;
        else if (mode === 'overlay') o = a < 128 ? 2 * a * b / 255 : 255 - 2 * (255 - a) * (255 - b) / 255;
        else if (mode === 'lighten') o = Math.max(a, b);
        else o = a + (2 * b - 255) * (Math.sqrt(a / 255) - a / 255) * 255;
        return [a, b, fx(clamp(o, 0, 255), 0)];
      })));
      out.push('');
      out.push('CSS');
      out.push('.dx { position: relative; width: ' + bw + 'px; height: ' + bh + 'px; overflow: hidden; background: #000; }');
      out.push('.dx .base, .dx .over { position: absolute; inset: 0; object-fit: cover; }');
      out.push('.dx .over { width: ' + fw + 'px; height: ' + fh + 'px; left: ' + left + 'px; top: ' + top + 'px;');
      out.push('  mix-blend-mode: ' + mode + '; opacity: ' + fx(op, 2) + ';' + (mask === 'linear' ? ' mask-image: linear-gradient(to bottom, #000, transparent 85%);' : mask === 'radial' ? ' mask-image: radial-gradient(circle at 50% 45%, #000 38%, transparent 72%);' : '') + ' }');
      out.push('');
      out.push('RECIPE');
      out.push('1. Choose a silhouette base with clean sky or backdrop - busy bases turn to mush.');
      out.push('2. Overlay a texture or landscape at ' + fx(scale, 2) + 'x cover, then lower opacity until the subject outline survives.');
      out.push('3. Add a curves layer: lift blacks 8, hold midtones, compress highlights 4.');
      out.push('4. ' + (mask === 'linear' ? 'Fade the overlay toward the bottom so the base subject stays anchored.' : mask === 'radial' ? 'Keep the face inside the sharp centre of the radial mask.' : 'Without a mask, rely on tone separation alone.'));
      out.push('5. Finish with a subtle ' + fx(2, 0) + '% grain and a 3 px vignette.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 48. sticker / die-cut                                               */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-sticker', group: GI, cat: 'image',
    name: 'Sticker Die-Cut Spec',
    desc: 'Build the outline, shadow and bleed for a printable die-cut sticker.',
    fields: [
      { k: 'sw', l: 'Subject width (px)', t: 'number', v: 900 },
      { k: 'sh', l: 'Subject height (px)', t: 'number', v: 900 },
      { k: 'border', l: 'White border (mm)', t: 'number', v: 2 },
      { k: 'shadow', l: 'Shadow (px)', t: 'number', v: 6 },
      { k: 'dpi', l: 'Print DPI', t: 'number', v: 300 },
      { k: 'bleed', l: 'Bleed (mm)', t: 'number', v: 1.5 }
    ],
    run: (v) => {
      const sw = Math.max(1, Math.round(N(v.sw, 900)));
      const sh = Math.max(1, Math.round(N(v.sh, 900)));
      const borderMM = clamp(N(v.border, 2), 0, 20);
      const shadow = clamp(N(v.shadow, 6), 0, 60);
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const bleedMM = clamp(N(v.bleed, 1.5), 0, 10);
      const borderPx = Math.round(borderMM / 25.4 * dpi);
      const bleedPx = Math.round(bleedMM / 25.4 * dpi);
      const pad = borderPx + bleedPx + shadow;
      const cw = sw + pad * 2, ch = sh + pad * 2;
      const printW = px2mm(cw, dpi) / 10, printH = px2mm(ch, dpi) / 10;
      const out = [];
      out.push('DIE-CUT STICKER');
      out.push('Subject: ' + sw + ' x ' + sh + ' px, printed ' + fx(px2mm(sw, dpi) / 10, 1) + ' x ' + fx(px2mm(sh, dpi) / 10, 1) + ' cm at ' + fx(dpi, 0) + ' DPI');
      out.push('Border : ' + fx(borderMM, 1) + ' mm white outline = ' + borderPx + ' px');
      out.push('Bleed  : ' + fx(bleedMM, 1) + ' mm = ' + bleedPx + ' px, shadow ' + shadow + ' px');
      out.push('Canvas : ' + cw + ' x ' + ch + ' px = ' + fx(printW, 1) + ' x ' + fx(printH, 1) + ' cm');
      out.push('Cut file: vector outline offset ' + fx(borderPx / dpi * 25.4, 2) + ' mm outside the subject');
      out.push('');
      out.push('LAYERS');
      out.push(table(['layer', 'offset', 'purpose'], [
        ['bleed', '+' + bleedPx + ' px', 'extends artwork past the cut'],
        ['white border', '+' + borderPx + ' px', 'die-cut margin'],
        ['shadow', bhShadow(shadow), 'lift off the surface'],
        ['artwork', '0', 'subject pixels']
      ]));
      out.push('');
      out.push('SVG');
      out.push('<svg width="' + cw + '" height="' + ch + '" viewBox="0 0 ' + cw + ' ' + ch + '">');
      out.push('<defs><filter id="lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="' + Math.round(shadow / 2) + '" stdDeviation="' + fx(shadow / 2, 1) + '" flood-opacity="0.28"/></filter></defs>');
      out.push('<circle cx="' + Math.round(cw / 2) + '" cy="' + Math.round(ch / 2) + '" r="' + Math.round(Math.min(sw, sh) / 2 + borderPx) + '" fill="#fff" filter="url(#lift)"/>');
      out.push('<image x="' + Math.round((cw - sw) / 2) + '" y="' + Math.round((ch - sh) / 2) + '" width="' + sw + '" height="' + sh + '" href="art.png"/>');
      out.push('</svg>');
      out.push('');
      out.push('PRODUCTION');
      out.push('Send a cut path on its own spot-colour layer named "CutContour" at 100% magenta.');
      out.push('Keep text at least ' + fx(borderMM + 1, 1) + ' mm inside the cut line.');
      out.push('Kiss-cut spacing on a sheet: ' + Math.round(printW + 3) + ' mm between stickers.');
      out.push('Laminate matte for handling, gloss for colour pop; both add about 0.1 mm thickness.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 49. straighten / horizon                                            */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-straighten', group: GI, cat: 'image',
    name: 'Straighten & Crop Solver',
    desc: 'Rotate to level a horizon and find the largest clean crop that remains.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 4000 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 3000 },
      { k: 'angle', l: 'Angle to correct (deg)', t: 'number', v: 2.5 },
      { k: 'keep', l: 'Keep ratio', t: 'select', v: 'original', opts: ['original', '1:1', '4:5', '16:9'] }
    ],
    run: (v) => {
      const w = Math.max(1, Math.round(N(v.w, 4000)));
      const h = Math.max(1, Math.round(N(v.h, 3000)));
      const angle = clamp(N(v.angle, 2.5), -45, 45);
      const keep = S(v.keep, 'original');
      const rad = Math.abs(angle) * Math.PI / 180;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      const bw = w * cos + h * sin;
      const bh = w * sin + h * cos;
      let ratio = w / h;
      if (keep === '1:1') ratio = 1;
      else if (keep === '4:5') ratio = 0.8;
      else if (keep === '16:9') ratio = 16 / 9;
      let cw = w * cos - h * sin;
      let ch = h * cos - w * sin;
      if (!(cw > 0 && ch > 0)) { cw = Math.min(w, h) * 0.6; ch = cw / ratio; }
      if (cw / ch > ratio) cw = ch * ratio; else ch = cw / ratio;
      const scaleNeeded = Math.max(1, Math.min(w / cw, h / ch));
      const out = [];
      out.push('STRAIGHTEN & CROP');
      out.push('Source : ' + w + ' x ' + h + ' px (' + aspect(w, h) + ')');
      out.push('Rotate : ' + fx(angle, 2) + ' deg to level');
      out.push('Bounding box after rotation: ' + Math.round(bw) + ' x ' + Math.round(bh) + ' px (grows ' + fx((bw / w - 1) * 100, 1) + '% wide)');
      out.push('Clean crop: ' + Math.round(cw) + ' x ' + Math.round(ch) + ' px, ratio ' + fx(ratio, 3) + ', ' + fx(safeDiv(cw * ch, w * h, 0) * 100, 1) + '% of the frame');
      out.push('Scale back to source size: ' + fx(scaleNeeded, 3) + 'x (upscaling ' + (scaleNeeded > 1.001 ? 'required' : 'not needed') + ')');
      out.push('');
      out.push('STEPS');
      out.push('1. Rotate by ' + fx(angle, 2) + ' deg with bicubic interpolation, fill transparent or white.');
      out.push('2. Crop to ' + Math.round(cw) + ' x ' + Math.round(ch) + ' px centred: offset x ' + Math.round((w - cw) / 2) + ', y ' + Math.round((h - ch) / 2) + '.');
      out.push('3. If the crop is smaller than the target, upscale ' + fx(scaleNeeded, 3) + 'x and sharpen 0.6 px.');
      out.push('4. Check corners at 200% for resampling smears.');
      out.push('');
      out.push('COMMAND');
      out.push('magick in.jpg -rotate ' + fx(-angle, 2) + ' -crop ' + Math.round(cw) + 'x' + Math.round(ch) + '+' + Math.round((w - cw) / 2) + '+' + Math.round((h - ch) / 2) + ' +repage out.jpg');
      out.push('');
      out.push('CSS');
      out.push('transform: rotate(' + fx(angle, 2) + 'deg) scale(' + fx(scaleNeeded, 3) + '); overflow: hidden;');
      out.push('');
      out.push('Angle limit: beyond 10 degrees the clean crop drops below ' + fx(safeDiv((w * Math.cos(10 * Math.PI / 180) - h * Math.sin(10 * Math.PI / 180)) / w, 0) * 100, 0) + '% of the frame - reshoot instead.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 50. photo mosaic                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-photo-mosaic', group: GI, cat: 'image',
    name: 'Photo Mosaic Planner',
    desc: 'Count tiles, reuse and print size for a mosaic of many small photos.',
    fields: [
      { k: 'w', l: 'Output width (px)', t: 'number', v: 6000 },
      { k: 'h', l: 'Output height (px)', t: 'number', v: 4000 },
      { k: 'tw', l: 'Tile width (px)', t: 'number', v: 60 },
      { k: 'th', l: 'Tile height (px)', t: 'number', v: 60 },
      { k: 'unique', l: 'Unique source photos', t: 'number', v: 400 },
      { k: 'mp', l: 'Source megapixels', t: 'number', v: 12 },
      { k: 'dpi', l: 'Print DPI', t: 'number', v: 300 }
    ],
    run: (v) => {
      const W = Math.max(50, Math.round(N(v.w, 6000)));
      const H = Math.max(50, Math.round(N(v.h, 4000)));
      const tw = Math.max(4, Math.round(N(v.tw, 60)));
      const th = Math.max(4, Math.round(N(v.th, 60)));
      const unique = clamp(Math.round(N(v.unique, 400)), 1, 100000);
      const mp = clamp(N(v.mp, 12), 0.1, 200);
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const cols = Math.ceil(W / tw), rows = Math.ceil(H / th);
      const tiles = cols * rows;
      const reuse = safeDiv(tiles, unique, 0);
      const neededPx = tw * tw;
      const sourcePx = mp * 1e6;
      const feasible = sourcePx >= neededPx * 1.2;
      const out = [];
      out.push('PHOTO MOSAIC PLAN');
      out.push('Output : ' + W + ' x ' + H + ' px (' + fx(W * H / 1e6, 2) + ' MP), tiles ' + tw + ' x ' + th + ' px');
      out.push('Grid   : ' + cols + ' x ' + rows + ' = ' + tiles.toLocaleString('en-IN') + ' tiles (last row/column may be partial)');
      out.push('Library: ' + unique.toLocaleString('en-IN') + ' photos -> each used about ' + fx(reuse, 2) + ' times');
      out.push('Tile src: ' + Math.round(Math.sqrt(neededPx)) + ' px square minimum; your ' + fx(mp, 1) + ' MP files provide ' + Math.round(Math.sqrt(sourcePx)) + ' px, ' + (feasible ? 'enough' : 'short - downscale tiles'));
      out.push('Print  : ' + fx(px2mm(W, dpi) / 10, 1) + ' x ' + fx(px2mm(H, dpi) / 10, 1) + ' cm at ' + fx(dpi, 0) + ' DPI');
      out.push('');
      out.push('TILE PITCH & OFFSETS');
      out.push(table(['metric', 'value'], [
        ['tile pitch', tw + ' x ' + th + ' px'],
        ['tile count', tiles.toLocaleString('en-IN')],
        ['memory (RGB tiles)', fx(W * H * 3 / 1048576, 0) + ' MB'],
        ['thumbnail cache', fx(unique * 64 * 64 * 3 / 1048576, 1) + ' MB'],
        ['unique needed for no repeat', tiles.toLocaleString('en-IN')]
      ]));
      out.push('');
      out.push('MATCHING');
      out.push('1. Build ' + Math.min(4096, unique) + ' thumbnails at ' + tw + ' x ' + th + ' px and store mean Lab colour for each.');
      out.push('2. For each cell take the target mean colour from the downscaled source image.');
      out.push('3. Pick the nearest thumbnail by dE; ' + (reuse > 3 ? 'add a rotation/flip variant to hide repeats.' : 'repeats will be rare at this ratio.'));
      out.push('4. Blend ' + fx(18, 0) + '% of the target colour back over each tile to lock the big picture.');
      out.push('');
      out.push('OUTPUT');
      out.push('Render the mosaic flat, then save a PNG master and a JPEG q90 copy.');
      out.push('For a wall print at ' + fx(dpi, 0) + ' DPI, keep viewing distance above ' + fx(px2mm(W, dpi) / 10 * 1.5, 0) + ' cm so individual tiles merge.');
      out.push('Zoom file for social: crop a ' + Math.round(W * 0.35) + ' px square region around the subject.');
      return out.join('\n');
    }
  });

  function bhShadow(s) {
    return '0 ' + Math.round(s / 2) + ' px ' + Math.round(s) + ' px blur';
  }

  /* ------------------------------------------------------------------ */
  /* 51. bead pattern                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-bead-pattern', group: GI, cat: 'image',
    name: 'Bead Pattern Planner',
    desc: 'Convert a pixel pattern into bead counts, boards and physical size.',
    fields: [
      { k: 'cols', l: 'Pattern width (beads)', t: 'number', v: 58 },
      { k: 'rows', l: 'Pattern height (beads)', t: 'number', v: 58 },
      { k: 'bead', l: 'Bead size (mm)', t: 'number', v: 5 },
      { k: 'board', l: 'Board size (beads)', t: 'number', v: 29 },
      { k: 'colors', l: 'Palette colours', t: 'number', v: 12 },
      { k: 'counts', l: 'Colour counts (optional)', t: 'text', v: '' }
    ],
    run: (v) => {
      const cols = clamp(Math.round(N(v.cols, 58)), 1, 400);
      const rows = clamp(Math.round(N(v.rows, 58)), 1, 400);
      const bead = clamp(N(v.bead, 5), 2, 15);
      const boardN = clamp(Math.round(N(v.board, 29)), 5, 100);
      const colours = clamp(Math.round(N(v.colors, 12)), 1, 200);
      const total = cols * rows;
      const boards = Math.ceil(cols / boardN) * Math.ceil(rows / boardN);
      const weight = total * 0.25;
      const countsGiven = numList(S(v.counts, ''));
      const out = [];
      out.push('BEAD PATTERN');
      out.push('Pattern: ' + cols + ' x ' + rows + ' beads = ' + total.toLocaleString('en-IN') + ' beads');
      out.push('Bead   : ' + fx(bead, 1) + ' mm -> finished ' + fx(cols * bead / 10, 1) + ' x ' + fx(rows * bead / 10, 1) + ' cm');
      out.push('Boards : ' + boards + ' of ' + boardN + ' x ' + boardN + ' (pattern spans ' + Math.ceil(cols / boardN) + ' x ' + Math.ceil(rows / boardN) + ')');
      out.push('Weight : about ' + fx(weight / 1000, 2) + ' kg of beads; buy ' + Math.ceil(weight / 1000 * 1.15) + ' kg with wastage');
      out.push('Time   : roughly ' + fx(total / 45 / 60, 1) + ' hours at 45 beads per minute');
      out.push('');
      if (countsGiven.length) {
        const sum = countsGiven.reduce((a, b) => a + b, 0);
        out.push('COLOUR COUNTS (given)');
        out.push(table(['#', 'beads', 'share', 'bags of 1000'], countsGiven.map((c, i) => [i + 1, Math.round(c), fx(safeDiv(c, sum, 0) * 100, 1) + '%', Math.max(1, Math.ceil(c / 1000))])));
        out.push('Sum check: ' + Math.round(sum) + ' vs pattern ' + total + ' -> ' + (Math.abs(sum - total) < 1 ? 'exact' : Math.abs(sum - total) + ' beads difference'));
      } else {
        out.push('COLOUR BUDGET (even split)');
        const per = Math.ceil(total / colours);
        out.push(table(['palette', 'beads each', 'bags of 1000'], [['even split', per, Math.max(1, Math.ceil(per / 1000))]]));
        out.push('Adjust with a real count from the pixel palette; solid backgrounds dominate.');
      }
      out.push('');
      out.push('IRONING');
      out.push('Cover with baking paper, iron 10-15 s at medium heat in circles, press flat while cooling.');
      out.push('Large panels: iron each board, join with a overlap of one bead row, then iron the seams.');
      out.push('Bead ' + fx(bead, 1) + ' mm shrinks about 4-6% after fusing; cut mounts after fusing, not before.');
      out.push('');
      out.push('IMAGE PREP');
      out.push('Downsample to exactly ' + cols + ' x ' + rows + ' px, quantise to ' + colours + ' colours, then map each to the nearest physical bead (Lab distance).');
      out.push('Use a 1 bead gap between similar tones or the pattern reads flat at a distance.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 52. curves                                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-curves', group: GI, cat: 'image',
    name: 'Curve & Levels Builder',
    desc: 'Turn three control points into a monotone tone curve and SVG tables.',
    fields: [
      { k: 'shadow', l: 'Black output (0-255)', t: 'number', v: 10 },
      { k: 'midin', l: 'Midtone input', t: 'number', v: 120 },
      { k: 'midout', l: 'Midtone output', t: 'number', v: 136 },
      { k: 'high', l: 'White output (0-255)', t: 'number', v: 248 },
      { k: 'step', l: 'Table step', t: 'number', v: 16 }
    ],
    run: (v) => {
      const sh = clamp(N(v.shadow, 10), 0, 254);
      const mi = clamp(N(v.midin, 120), sh + 1, 254);
      const mo = clamp(N(v.midout, 136), sh + 1, 255);
      const hi = clamp(N(v.high, 248), Math.max(mo, sh + 1), 255);
      const step = clamp(Math.round(N(v.step, 16)), 1, 64);
      const pts = [[0, sh], [mi, mo], [255, hi]];
      const curve = (x) => {
        const t = clamp(x, 0, 255);
        let y = sh;
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
          if (t <= x1 || i === pts.length - 1) {
            const u = clamp(safeDiv(t - x0, x1 - x0, 0), 0, 1);
            const s = u * u * (3 - 2 * u);
            y = y0 + (y1 - y0) * s;
            break;
          }
        }
        return clamp(y, 0, 255);
      };
      const vals = [];
      for (let x = 0; x <= 255; x += step) vals.push(Math.round(curve(x)));
      const out = [];
      out.push('TONE CURVE');
      out.push('Points : (0, ' + sh + ')  (' + mi + ', ' + mo + ')  (255, ' + hi + ')');
      out.push('Mid slope: ' + fx(safeDiv(mo - sh, mi - 0, 0), 3) + ' before the midpoint, ' + fx(safeDiv(hi - mo, 255 - mi, 0), 3) + ' after');
      out.push('Contrast in midtones: ' + fx(safeDiv((curve(160) - curve(96)), 64, 0), 3) + 'x (1.0 = unchanged)');
      out.push('Black lift ' + sh + ', white compression ' + (255 - hi) + ' -> range ' + (hi - sh) + ' levels');
      out.push('');
      out.push('LOOKUP TABLE');
      out.push(table(['input', 'output', 'percent'], vals.map((y, i) => {
        const x = i * step;
        return [x, y, fx(y / 2.55, 1) + '%'];
      })));
      out.push('');
      out.push('SVG feComponentTransfer');
      out.push('<feComponentTransfer><feFuncR type="table" tableValues="' + vals.map((y) => fx(y / 255, 3)).join(' ') + '"/></feComponentTransfer>');
      out.push('Apply the same table to R, G and B for a neutral curve; use separate tables for a colour grade.');
      out.push('');
      out.push('NOTES');
      out.push(sh > 24 ? 'A black lift above 24 looks milky; pair it with +' + fx(sh / 3, 0) + '% saturation to keep depth.' : 'Black level is restrained - safe for print.');
      out.push(hi < 240 ? 'Highlights end at ' + hi + '; add a highlight rolloff or highlights will look grey.' : 'White point preserved.');
      out.push('If the midpoint sits more than 25 levels from the input, check the histogram again - the curve is not the right tool for exposure.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 53. 3D LUT                                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-lut', group: GI, cat: 'image',
    name: '3D LUT Generator',
    desc: 'Design a .cube look and see entry counts, memory and sample mappings.',
    fields: [
      { k: 'size', l: 'LUT size', t: 'select', v: '33', opts: ['17', '25', '33', '65'] },
      { k: 'contrast', l: 'Contrast (0.5-2)', t: 'number', v: 1.12 },
      { k: 'lift', l: 'Lift (-0.2..0.2)', t: 'number', v: 0.02 },
      { k: 'gamma', l: 'Gamma (0.5-2)', t: 'number', v: 0.95 },
      { k: 'sat', l: 'Saturation (0-2)', t: 'number', v: 1.1 },
      { k: 'temp', l: 'Temperature (-1..1)', t: 'number', v: 0.08 }
    ],
    run: (v) => {
      const size = clamp(Math.round(N(v.size, 33)), 2, 129);
      const con = clamp(N(v.contrast, 1.12), 0.2, 3);
      const lift = clamp(N(v.lift, 0.02), -0.5, 0.5);
      const gamma = clamp(N(v.gamma, 0.95), 0.2, 3);
      const sat = clamp(N(v.sat, 1.1), 0, 3);
      const temp = clamp(N(v.temp, 0.08), -1, 1);
      const tf = (rgb) => {
        let c = rgb.slice();
        c = c.map((x) => Math.pow(clamp(x, 0, 1), gamma));
        c = c.map((x) => clamp((x - 0.5) * con + 0.5 + lift, 0, 1));
        const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
        c = c.map((x) => clamp(l + (x - l) * sat, 0, 1));
        c[0] = clamp(c[0] * (1 + temp * 0.15), 0, 1);
        c[2] = clamp(c[2] * (1 - temp * 0.15), 0, 1);
        return c;
      };
      const entries = size * size * size;
      const bytes = entries * 3 * 4;
      const samples = [[0, 0, 0], [1, 1, 1], [0.5, 0.5, 0.5], [1, 0, 0], [0, 1, 0], [0, 0, 1], [0.8, 0.6, 0.4]];
      const out = [];
      out.push('3D LUT');
      out.push('Size   : ' + size + '^3 = ' + entries.toLocaleString('en-IN') + ' entries, 3 floats each (' + fx(bytes / 1048576, 2) + ' MB in memory)');
      out.push('Look   : contrast ' + fx(con, 2) + ', lift ' + fx(lift, 2) + ', gamma ' + fx(gamma, 2) + ', sat ' + fx(sat, 2) + ', temp ' + fx(temp, 2));
      out.push('File   : about ' + fx(entries * 30 / 1024, 0) + ' KB as text .cube');
      out.push('');
      out.push('SAMPLE MAPPINGS');
      out.push(table(['input', 'output', 'hex'], samples.map((s) => {
        const o = tf(s);
        return [s.map((x) => fx(x, 2)).join(' '), o.map((x) => fx(x, 3)).join(' '), rgb2hex(o[0] * 255, o[1] * 255, o[2] * 255)];
      })));
      out.push('');
      out.push('.CUBE FILE');
      out.push('TITLE "SplitCraft Look ' + size + '"');
      out.push('LUT_3D_SIZE ' + size);
      out.push('DOMAIN_MIN 0.0 0.0 0.0');
      out.push('DOMAIN_MAX 1.0 1.0 1.0');
      samples.slice(0, 3).forEach((s) => {
        out.push(tf(s).map((x) => fx(x, 6)).join(' '));
      });
      out.push('... ' + (entries - 3).toLocaleString('en-IN') + ' more lines');
      out.push('');
      out.push('WHY THIS SIZE');
      out.push(table(['size', 'entries', 'use'], [['17', (17 * 17 * 17).toLocaleString('en-IN'), 'mobile GPU, subtle grades'], ['25', (25 * 25 * 25).toLocaleString('en-IN'), 'web preview'], ['33', (33 * 33 * 33).toLocaleString('en-IN'), 'standard delivery, banding-safe'], ['65', (65 * 65 * 65).toLocaleString('en-IN'), 'heavy grades, film emulation']]));
      out.push('');
      out.push('CHECK');
      out.push('Neutral test: a 50% grey patch should stay neutral. Current midpoint output ' + fx(tf([0.5, 0.5, 0.5])[0] * 255, 0) + ' with channel spread ' + fx(Math.abs(tf([0.5, 0.5, 0.5])[0] - tf([0.5, 0.5, 0.5])[2]) * 255, 1) + ' levels.');
      out.push('Clamp at 0 and 1 flattens highlights; if the top patch hits 255, reduce contrast or lift.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 54. colour blindness                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-color-blind', group: GI, cat: 'image',
    name: 'Colour Vision Simulator',
    desc: 'Simulate protan, deutan and tritan perception and flag risky pairs.',
    fields: [
      { k: 'hex', l: 'Colour', t: 'text', v: '#D97706' },
      { k: 'type', l: 'Vision type', t: 'select', v: 'deuteranopia', opts: ['protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'] },
      { k: 'severity', l: 'Severity (%)', t: 'number', v: 100 },
      { k: 'pair', l: 'Compare with', t: 'text', v: '#2563EB' }
    ],
    run: (v) => {
      const hex = S(v.hex, '#D97706');
      const type = S(v.type, 'deuteranopia');
      const sev = clamp(N(v.severity, 100), 0, 100) / 100;
      const pair = S(v.pair, '#2563EB');
      const mats = {
        protanopia: [[0.567, 0.433, 0], [0.558, 0.442, 0], [0, 0.242, 0.758]],
        deuteranopia: [[0.625, 0.375, 0], [0.7, 0.3, 0], [0, 0.3, 0.7]],
        tritanopia: [[0.95, 0.05, 0], [0, 0.433, 0.567], [0, 0.475, 0.525]],
        achromatopsia: [[0.299, 0.587, 0.114], [0.299, 0.587, 0.114], [0.299, 0.587, 0.114]]
      };
      const m = mats[type] || mats.deuteranopia;
      const sim = (c) => {
        const base = c.map((x) => clamp(x, 0, 255));
        return [0, 1, 2].map((i) => c255(base[0] * m[i][0] + base[1] * m[i][1] + base[2] * m[i][2]));
      };
      const src = hex2rgb(hex), other = hex2rgb(pair);
      const s1 = sim(src), s2 = sim(other);
      const mix = (a, b) => a.map((x, i) => c255(x + (b[i] - x) * sev));
      const v1 = mix(src, s1), v2 = mix(other, s2);
      const dBefore = deltaE.apply(null, rgb2lab(src[0], src[1], src[2]).concat(rgb2lab(other[0], other[1], other[2])));
      const l1 = rgb2lab(v1[0], v1[1], v1[2]), l2 = rgb2lab(v2[0], v2[1], v2[2]);
      const dAfter = deltaE(l1[0], l1[1], l1[2], l2[0], l2[1], l2[2]);
      const out = [];
      out.push('COLOUR VISION SIMULATION');
      out.push('Original : ' + rgb2hex(src[0], src[1], src[2]) + ' vs ' + rgb2hex(other[0], other[1], other[2]) + ' (dE ' + fx(dBefore, 1) + ')');
      out.push('Vision   : ' + type + ' at ' + fx(sev * 100, 0) + '% severity');
      out.push('Simulated: ' + rgb2hex(v1[0], v1[1], v1[2]) + ' vs ' + rgb2hex(v2[0], v2[1], v2[2]) + ' (dE ' + fx(dAfter, 1) + ')');
      out.push('Pair risk: ' + (dAfter < 8 ? 'COLLAPSES - these two become nearly identical' : dAfter < 20 ? 'weak - distinguishable but not obvious' : 'safe separation'));
      out.push('');
      out.push('COLOUR VALUES');
      out.push(table(['state', 'hex', 'RGB', 'luminance'], [
        ['original', rgb2hex(src[0], src[1], src[2]), src.join(', '), fx(relLum(src[0], src[1], src[2]) * 100, 1) + '%'],
        ['simulated', rgb2hex(v1[0], v1[1], v1[2]), v1.join(', '), fx(relLum(v1[0], v1[1], v1[2]) * 100, 1) + '%'],
        ['contrast on white', '', '', fx(contrast(v1[0], v1[1], v1[2], 255, 255, 255), 2) + ':1'],
        ['contrast on black', '', '', fx(contrast(v1[0], v1[1], v1[2], 0, 0, 0), 2) + ':1']
      ]));
      out.push('');
      out.push('DESIGN FIXES');
      out.push('1. Add a shape or pattern difference, not just colour: ' + (dAfter < 20 ? 'required here.' : 'optional here.'));
      out.push('2. Push lightness apart: target at least 30 levels of luminance difference between functional colours.');
      out.push('3. For charts, use a colour-blind-safe ramp (blue to orange) instead of red to green.');
      out.push('4. Test the whole palette, not one pair; simulate at 100% and check labels in greyscale too.');
      out.push('');
      out.push('Roughly 1 in 12 men and 1 in 200 women have some red-green deficiency; tritan defects are far rarer.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 55. jigsaw                                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-jigsaw', group: GI, cat: 'image',
    name: 'Jigsaw Puzzle Generator',
    desc: 'Cut an image into interlocking pieces with tab geometry and print size.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: 3000 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 2000 },
      { k: 'cols', l: 'Pieces across', t: 'number', v: 8 },
      { k: 'rows', l: 'Pieces down', t: 'number', v: 6 },
      { k: 'tab', l: 'Tab size (% of piece)', t: 'number', v: 22 },
      { k: 'dpi', l: 'Print DPI', t: 'number', v: 300 }
    ],
    run: (v) => {
      const w = Math.max(100, Math.round(N(v.w, 3000)));
      const h = Math.max(100, Math.round(N(v.h, 2000)));
      const cols = clamp(Math.round(N(v.cols, 8)), 2, 40);
      const rows = clamp(Math.round(N(v.rows, 6)), 2, 40);
      const tabP = clamp(N(v.tab, 22), 5, 40);
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const pw = w / cols, ph = h / rows;
      const tab = Math.min(pw, ph) * tabP / 100;
      const pieces = cols * rows;
      const out = [];
      out.push('JIGSAW CUT');
      out.push('Image : ' + w + ' x ' + h + ' px (' + aspect(w, h) + ') -> ' + fx(px2mm(w, dpi) / 10, 1) + ' x ' + fx(px2mm(h, dpi) / 10, 1) + ' cm at ' + fx(dpi, 0) + ' DPI');
      out.push('Grid  : ' + cols + ' x ' + rows + ' = ' + pieces + ' pieces');
      out.push('Piece : ' + fx(pw, 1) + ' x ' + fx(ph, 1) + ' px (' + fx(px2mm(pw, dpi) / 10, 1) + ' x ' + fx(px2mm(ph, dpi) / 10, 1) + ' cm)');
      out.push('Tab   : ' + fx(tab, 1) + ' px neck, ' + fx(tab * 1.35, 1) + ' px bulb, offset ' + fx(tab * 0.55, 1) + ' px from centre');
      out.push('Cuts  : ' + ((cols - 1) * rows + (rows - 1) * cols) + ' internal edges, ' + (2 * (cols + rows)) + ' border edges');
      out.push('');
      out.push('SVG PIECE (top-left, tabs right and down)');
      out.push(piecePath(pw, ph, tab));
      out.push('');
      out.push('GENERATION RULES');
      out.push('1. Lay a grid of ' + cols + ' x ' + rows + ' cells; each internal edge gets one tab and the neighbour gets the matching blank.');
      out.push('2. Tab depth ' + fx(tabP, 0) + '% of the short edge; below 12% the pieces do not hold, above 32% they tear.');
      out.push('3. Randomise tab direction per edge with a fixed seed for a reproducible cut.');
      out.push('4. Keep a 3 mm border without tabs on the outer edge.');
      out.push('5. Line width 0.2 mm for cutting, plus a 2 mm bleed and drop shadow for previews.');
      out.push('');
      out.push('MATERIALS');
      out.push('Board thickness 2 mm for ' + pieces + ' pieces; below 1.5 mm the tabs bend.');
      out.push('Print the sheet at 100% scale; a 2% shrink makes the tabs too loose.');
      out.push('Reference preview: 1 sheet at ' + Math.round(w / 4) + ' x ' + Math.round(h / 4) + ' px with cut lines at 30% opacity.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 56. avatar                                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-avatar', group: GI, cat: 'image',
    name: 'Initials Avatar Builder',
    desc: 'Generate initials, sizing and SVG markup for a profile avatar.',
    fields: [
      { k: 'name', l: 'Name', t: 'text', v: 'Ananya Rao' },
      { k: 'size', l: 'Size (px)', t: 'number', v: 256 },
      { k: 'shape', l: 'Shape', t: 'select', v: 'circle', opts: ['circle', 'rounded', 'square'] },
      { k: 'bg', l: 'Background', t: 'text', v: '#1E293B' },
      { k: 'fg', l: 'Text colour', t: 'text', v: '#F8FAFC' },
      { k: 'weight', l: 'Font weight', t: 'number', v: 600 }
    ],
    run: (v) => {
      const name = S(v.name, 'Ananya Rao');
      const size = clamp(Math.round(N(v.size, 256)), 16, 2048);
      const shape = S(v.shape, 'circle');
      const bg = hex2rgb(S(v.bg, '#1E293B'));
      const fg = hex2rgb(S(v.fg, '#F8FAFC'));
      const weight = clamp(Math.round(N(v.weight, 600)), 100, 900);
      const parts = name.split(/\s+/).filter(Boolean);
      const initials = ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
      const fontSize = Math.round(size * (initials.length > 2 ? 0.3 : 0.4));
      const radius = shape === 'circle' ? size / 2 : shape === 'rounded' ? Math.round(size * 0.22) : 0;
      const cr = contrast(fg[0], fg[1], fg[2], bg[0], bg[1], bg[2]);
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
        '<rect width="' + size + '" height="' + size + '" rx="' + radius + '" fill="' + rgb2hex(bg[0], bg[1], bg[2]) + '"/>' +
        '<text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="' + weight + '" font-size="' + fontSize + '" fill="' + rgb2hex(fg[0], fg[1], fg[2]) + '">' + initials + '</text></svg>';
      const out = [];
      out.push('AVATAR');
      out.push('Name    : ' + name);
      out.push('Initials: ' + initials + ' (' + parts.length + ' word' + (parts.length === 1 ? '' : 's') + ')');
      out.push('Size    : ' + size + ' x ' + size + ' px, ' + shape + ', radius ' + radius + ' px, font ' + fontSize + ' px at weight ' + weight);
      out.push('Contrast: ' + fx(cr, 2) + ':1 ' + (cr >= 4.5 ? '(passes AA)' : cr >= 3 ? '(large text only)' : '(FAILS - change colours)'));
      out.push('');
      out.push('SVG');
      out.push(svg);
      out.push('');
      out.push('CSS');
      out.push('.avatar { width: ' + size + 'px; height: ' + size + 'px; border-radius: ' + (shape === 'circle' ? '50%' : radius + 'px') + ';');
      out.push('  background: ' + rgb2hex(bg[0], bg[1], bg[2]) + '; color: ' + rgb2hex(fg[0], fg[1], fg[2]) + ';');
      out.push('  display: grid; place-items: center; font: ' + weight + ' ' + fontSize + 'px/1 Inter, system-ui, sans-serif; letter-spacing: .02em; }');
      out.push('');
      out.push('EXPORT SIZES');
      out.push(table(['use', 'px'], [['list row', 40], ['comment', 48], ['profile', 128], ['retina profile', 256], ['og fallback', 512]].map((r) => [r[0], Math.min(size, r[1])])));
      out.push('');
      out.push('Notes: the SVG is ' + svg.length + ' bytes as markup; a data URI adds about ' + Math.round(svg.length * 1.34) + ' chars.');
      out.push('At a 40 px avatar the same ratio needs a ' + Math.round(40 * 0.4) + ' px font; rebuild the SVG at that size rather than scaling a large file.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 57. CSS background generator                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-background-generator', group: GI, cat: 'image',
    name: 'CSS Background Generator',
    desc: 'Build gradient or mesh backgrounds with contrast-checked text colours.',
    fields: [
      { k: 'colours', l: 'Colours', t: 'text', v: '#0F172A, #312E81, #0EA5E9' },
      { k: 'type', l: 'Type', t: 'select', v: 'mesh', opts: ['linear', 'radial', 'conic', 'mesh'] },
      { k: 'angle', l: 'Angle (deg)', t: 'number', v: 135 },
      { k: 'text', l: 'Overlay text colour', t: 'text', v: '#FFFFFF' }
    ],
    run: (v) => {
      const list = itemsList(S(v.colours, '#0F172A, #312E81, #0EA5E9')).slice(0, 6);
      const cols = (list.length ? list : ['#0F172A']).map((h) => hex2rgb(h));
      const type = S(v.type, 'mesh');
      const angle = clamp(N(v.angle, 135), 0, 360);
      const txt = hex2rgb(S(v.text, '#FFFFFF'));
      const avg = [0, 1, 2].map((i) => Math.round(cols.reduce((s, c) => s + c[i], 0) / cols.length));
      const stops = cols.map((c, i) => rgb2hex(c[0], c[1], c[2]) + ' ' + fx(i / Math.max(1, cols.length - 1) * 100, 1) + '%');
      let css = '';
      if (type === 'linear') css = 'linear-gradient(' + fx(angle, 0) + 'deg, ' + stops.join(', ') + ')';
      else if (type === 'conic') css = 'conic-gradient(from ' + fx(angle, 0) + 'deg, ' + stops.join(', ') + ')';
      else if (type === 'radial') css = 'radial-gradient(circle at 30% 20%, ' + rgb2hex(cols[0][0], cols[0][1], cols[0][2]) + ' 0%, ' + rgb2hex(avg[0], avg[1], avg[2]) + ' 55%, ' + rgb2hex(cols[cols.length - 1][0], cols[cols.length - 1][1], cols[cols.length - 1][2]) + ' 100%)';
      else {
        const layers = cols.map((c, i) => 'radial-gradient(circle at ' + (18 + i * 26) + '% ' + (22 + (i % 3) * 24) + '%, ' + rgb2hex(c[0], c[1], c[2]) + 'cc 0%, transparent 55%)');
        css = layers.join(', ') + ', ' + rgb2hex(avg[0], avg[1], avg[2]);
        css = css.replace('cc 0%', ' 0%');
      }
      const cAvg = contrast(txt[0], txt[1], txt[2], avg[0], avg[1], avg[2]);
      const worst = Math.min.apply(null, cols.map((c) => contrast(txt[0], txt[1], txt[2], c[0], c[1], c[2])));
      const out = [];
      out.push('CSS BACKGROUND');
      out.push('Colours : ' + cols.map((c) => rgb2hex(c[0], c[1], c[2])).join(', '));
      out.push('Average : ' + rgb2hex(avg[0], avg[1], avg[2]) + ' (luminance ' + fx(relLum(avg[0], avg[1], avg[2]) * 100, 1) + '%)');
      out.push('Text    : ' + rgb2hex(txt[0], txt[1], txt[2]) + ' -> ' + fx(cAvg, 2) + ':1 on average, ' + fx(worst, 2) + ':1 at the worst stop');
      out.push('Verdict : ' + (worst >= 4.5 ? 'safe everywhere' : worst >= 3 ? 'large text only over the darkest stop' : 'add a scrim behind the text'));
      out.push('');
      out.push('CSS');
      out.push('background: ' + css + ';');
      out.push('background-attachment: fixed; /* optional parallax */');
      out.push('');
      out.push('FALLBACK');
      out.push('background-color: ' + rgb2hex(avg[0], avg[1], avg[2]) + ';');
      out.push('@supports not (background: conic-gradient(red, blue)) { background: ' + rgb2hex(cols[0][0], cols[0][1], cols[0][2]) + '; }');
      out.push('');
      out.push('STOPS');
      out.push(table(['stop', 'hex', 'position', 'vs text'], cols.map((c, i) => [i + 1, rgb2hex(c[0], c[1], c[2]), fx(i / Math.max(1, cols.length - 1) * 100, 1) + '%', fx(contrast(txt[0], txt[1], txt[2], c[0], c[1], c[2]), 2) + ':1'])));
      out.push('');
      out.push('TIPS');
      out.push('Keep hue distance under 60 degrees for calm, over 120 for energetic.');
      out.push('Add a 1 px inner border at rgba(255,255,255,.12) on cards sitting on the gradient.');
      out.push('For mesh looks, keep the base colour in the same family as the lightest blob.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 58. cartoon                                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-cartoon', group: GI, cat: 'image',
    name: 'Cartoon Filter Settings',
    desc: 'Balance posterisation, smoothing and ink edges for a cartoon look.',
    fields: [
      { k: 'levels', l: 'Colour levels', t: 'number', v: 8 },
      { k: 'edge', l: 'Edge strength (0-100)', t: 'number', v: 65 },
      { k: 'smooth', l: 'Smoothing (px)', t: 'number', v: 4 },
      { k: 'w', l: 'Width (px)', t: 'number', v: 1800 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 1200 }
    ],
    run: (v) => {
      const levels = clamp(Math.round(N(v.levels, 8)), 2, 32);
      const edge = clamp(N(v.edge, 65), 0, 100);
      const smooth = clamp(Math.round(N(v.smooth, 4)), 1, 20);
      const w = Math.max(1, Math.round(N(v.w, 1800)));
      const h = Math.max(1, Math.round(N(v.h, 1200)));
      const ops = w * h * ((2 * smooth + 1) * (2 * smooth + 1) + 9);
      const out = [];
      out.push('CARTOON SETTINGS');
      out.push('Canvas : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP)');
      out.push('Colour : ' + levels + ' levels per channel = ' + (levels * levels * levels).toLocaleString('en-IN') + ' possible colours, step ' + fx(255 / (levels - 1), 1));
      out.push('Smooth : bilateral radius ' + smooth + ' px, sigma colour ' + Math.round(30 + 8 * levels) + ', sigma space ' + smooth);
      out.push('Edges  : Sobel gain ' + fx(edge / 50, 2) + ', threshold ' + Math.round(200 - edge * 1.2) + ', ink opacity ' + fx(edge / 100, 2));
      out.push('Cost   : about ' + fx(ops / 1e6, 1) + ' million operations, ' + fx(ops / 80e6, 1) + ' s at 80 M/s');
      out.push('');
      out.push('LEVEL GUIDE');
      out.push(table(['levels', 'step', 'look', 'use'], [4, 6, 8, 12, 16].map((l) => [l, fx(255 / (l - 1), 1), l <= 4 ? 'poster' : l <= 6 ? 'flat comic' : l <= 8 ? 'animated series' : l <= 12 ? 'soft toon' : 'illustration', l <= 6 ? 'print, strong shapes' : l <= 8 ? 'web hero' : 'portrait cartoons'])));
      out.push('');
      out.push('PIPELINE');
      out.push('1. Bilateral smooth at radius ' + smooth + ' px (three passes of 2 px if the radius is large).');
      out.push('2. Quantise each channel to ' + levels + ' steps; dithering off.');
      out.push('3. Build edges from the smoothed luminance: |Sobel| > ' + Math.round(200 - edge * 1.2) + '.');
      out.push('4. Draw edges in a dark tone of the local colour, not pure black, at ' + fx(edge / 100, 2) + ' opacity.');
      out.push('5. Add ' + fx(2, 0) + '% paper grain to stop flat areas looking vector-flat.');
      out.push('');
      out.push('CSS/SVG QUICK VERSION');
      out.push('filter: saturate(1.25) contrast(1.12) url(#posterise);');
      out.push('<filter id="posterise"><feComponentTransfer><feFuncR type="discrete" tableValues="' + Array.from({ length: levels }, (_, i) => fx((i + 0.5) / levels, 3)).join(' ') + '"/></feComponentTransfer></filter>');
      out.push('');
      out.push('Keep line thickness at least ' + Math.max(1, Math.round(Math.max(w, h) / 900)) + ' px at final size; thin lines vanish when the image is scaled down.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 59. annotate                                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-annotate', group: GI, cat: 'image',
    name: 'Annotation Layout',
    desc: 'Position callouts, arrows and labels with measured text boxes.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: 1600 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 900 },
      { k: 'text', l: 'Callout text', t: 'text', v: 'Faster than the old workflow' },
      { k: 'x', l: 'Callout centre X (%)', t: 'number', v: 26 },
      { k: 'y', l: 'Callout centre Y (%)', t: 'number', v: 22 },
      { k: 'tx', l: 'Arrow target X (%)', t: 'number', v: 62 },
      { k: 'ty', l: 'Arrow target Y (%)', t: 'number', v: 68 },
      { k: 'fs', l: 'Font size (px)', t: 'number', v: 28 }
    ],
    run: (v) => {
      const w = Math.max(100, Math.round(N(v.w, 1600)));
      const h = Math.max(100, Math.round(N(v.h, 900)));
      const text = S(v.text, 'Faster than the old workflow');
      const xp = clamp(N(v.x, 26), 0, 100), yp = clamp(N(v.y, 22), 0, 100);
      const txp = clamp(N(v.tx, 62), 0, 100), typ = clamp(N(v.ty, 68), 0, 100);
      const fs = clamp(N(v.fs, 28), 8, 200);
      const padX = Math.round(fs * 0.7), padY = Math.round(fs * 0.45);
      const charW = fs * 0.55;
      const boxW = Math.ceil(text.length * charW + padX * 2);
      const boxH = Math.ceil(fs * 1.35 + padY * 2);
      const cx = Math.round(w * xp / 100), cy = Math.round(h * yp / 100);
      const bx = clamp(Math.round(cx - boxW / 2), 0, Math.max(0, w - boxW));
      const by = clamp(Math.round(cy - boxH / 2), 0, Math.max(0, h - boxH));
      const tipX = Math.round(w * txp / 100), tipY = Math.round(h * typ / 100);
      const anchors = [
        [bx, by + boxH / 2], [bx + boxW, by + boxH / 2], [bx + boxW / 2, by], [bx + boxW / 2, by + boxH]
      ];
      let best = anchors[0], bd = Infinity;
      anchors.forEach((a) => {
        const d = Math.hypot(a[0] - tipX, a[1] - tipY);
        if (d < bd) { bd = d; best = a; }
      });
      const out = [];
      out.push('ANNOTATION LAYOUT');
      out.push('Canvas : ' + w + ' x ' + h + ' px (' + aspect(w, h) + ')');
      out.push('Text   : "' + text + '" (' + text.length + ' chars, ' + text.split(/\s+/).filter(Boolean).length + ' words)');
      out.push('Box    : ' + boxW + ' x ' + boxH + ' px at (' + bx + ', ' + by + '), padding ' + padX + ' x ' + padY + ' px');
      out.push('Font   : ' + fs + ' px, line height ' + fx(fs * 1.35, 0) + ' px, estimated weight 600');
      out.push('Arrow  : from (' + Math.round(best[0]) + ', ' + Math.round(best[1]) + ') to (' + tipX + ', ' + tipY + '), length ' + Math.round(bd) + ' px');
      out.push('Legible: text height is ' + fx(fs / h * 100, 2) + '% of frame height (' + (fs / h > 0.025 ? 'fine on mobile' : 'small - raise to ' + Math.round(h * 0.03) + ' px') + ')');
      out.push('');
      out.push('SVG');
      out.push('<g font-family="Inter, system-ui, sans-serif" font-size="' + fs + '" font-weight="600">');
      out.push('<rect x="' + bx + '" y="' + by + '" width="' + boxW + '" height="' + boxH + '" rx="' + Math.round(fs * 0.5) + '" fill="#0F172A" opacity="0.92"/>');
      out.push('<text x="' + (bx + padX) + '" y="' + Math.round(by + padY + fs * 0.95) + '" fill="#F8FAFC">' + escHtml(text) + '</text>');
      out.push('<line x1="' + Math.round(best[0]) + '" y1="' + Math.round(best[1]) + '" x2="' + tipX + '" y2="' + tipY + '" stroke="#F8FAFC" stroke-width="' + Math.max(2, Math.round(fs / 10)) + '"/>');
      out.push('<circle cx="' + tipX + '" cy="' + tipY + '" r="' + Math.max(4, Math.round(fs / 5)) + '" fill="#F8FAFC"/>');
      out.push('</g>');
      out.push('');
      out.push('SAFETY');
      out.push('Callout margins: left ' + bx + ', top ' + by + ', right ' + (w - bx - boxW) + ', bottom ' + (h - by - boxH) + ' px.');
      if (bx < 12 || by < 12 || w - bx - boxW < 12 || h - by - boxH < 12) out.push('WARNING: the box is almost off-frame - move it inward by at least 24 px.');
      out.push('Keep the arrow under ' + Math.round(Math.min(w, h) * 0.45) + ' px long so the eye connects box to target in one jump.');
      out.push('Export at 2x for retina; the SVG above scales without re-layout.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 60. EXIF editor                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-exif-edit', group: GI, cat: 'image',
    name: 'EXIF Writer Spec',
    desc: 'Compose camera, lens, exposure and GPS tags with their EXIF field types.',
    fields: [
      { k: 'make', l: 'Camera make', t: 'text', v: 'Canon' },
      { k: 'model', l: 'Camera model', t: 'text', v: 'EOS R6' },
      { k: 'lens', l: 'Lens', t: 'text', v: 'RF 50mm F1.8 STM' },
      { k: 'focal', l: 'Focal length (mm)', t: 'number', v: 50 },
      { k: 'ap', l: 'Aperture', t: 'number', v: 1.8 },
      { k: 'shutter', l: 'Shutter (1/x s)', t: 'number', v: 250 },
      { k: 'iso', l: 'ISO', t: 'number', v: 400 },
      { k: 'date', l: 'Capture date', t: 'text', v: '2026-11-18 16:42:07' },
      { k: 'lat', l: 'Latitude', t: 'number', v: 25.3399 },
      { k: 'lon', l: 'Longitude', t: 'number', v: 74.645 }
    ],
    run: (v) => {
      const make = S(v.make, 'Canon'), model = S(v.model, 'EOS R6'), lens = S(v.lens, 'RF 50mm F1.8 STM');
      const focal = clamp(N(v.focal, 50), 1, 2000);
      const ap = clamp(N(v.ap, 1.8), 0.7, 64);
      const shutter = clamp(Math.round(N(v.shutter, 250)), 1, 32000);
      const iso = clamp(Math.round(N(v.iso, 400)), 25, 409600);
      const date = S(v.date, '2026-11-18 16:42:07');
      const lat = clamp(N(v.lat, 25.3399), -90, 90);
      const lon = clamp(N(v.lon, 74.645), -180, 180);
      const dms = (val) => {
        const a = Math.abs(val);
        const d = Math.floor(a);
        const m = Math.floor((a - d) * 60);
        const s = ((a - d) * 60 - m) * 60;
        return d + ' deg ' + m + "' " + fx(s, 2) + '" ' + (val >= 0 ? 'N' : 'S');
      };
      const rows = [
        ['0x010F', 'Make', 'ASCII', make],
        ['0x0110', 'Model', 'ASCII', model],
        ['0x0131', 'Software', 'ASCII', 'SplitCraft Studio'],
        ['0x0132', 'DateTime', 'ASCII', date],
        ['0x829A', 'ExposureTime', 'RATIONAL', '1/' + shutter],
        ['0x829D', 'FNumber', 'RATIONAL', 'f/' + fx(ap, 2)],
        ['0x8827', 'ISOSpeedRatings', 'SHORT', iso],
        ['0x920A', 'FocalLength', 'RATIONAL', fx(focal, 1) + ' mm'],
        ['0xA434', 'LensModel', 'ASCII', lens],
        ['0x9003', 'DateTimeOriginal', 'ASCII', date],
        ['0x9004', 'DateTimeDigitized', 'ASCII', date],
        ['0x0001', 'GPSLatitudeRef', 'ASCII', lat >= 0 ? 'N' : 'S'],
        ['0x0002', 'GPSLatitude', 'RATIONAL', dms(lat)],
        ['0x0003', 'GPSLongitudeRef', 'ASCII', lon >= 0 ? 'E' : 'W'],
        ['0x0004', 'GPSLongitude', 'RATIONAL', dms(lon).replace(/N$/, 'E').replace(/S$/, 'W')],
        ['0xA002', 'PixelXDimension', 'LONG', 'matches output width'],
        ['0x0112', 'Orientation', 'SHORT', '1 (normal)']
      ];
      const asciiBytes = rows.filter((r) => r[2] === 'ASCII').reduce((a, r) => a + String(r[3]).length + 1, 0);
      const rationalBytes = rows.filter((r) => r[2] === 'RATIONAL').length * 8;
      const app1 = 2 + 12 * rows.length + asciiBytes + rationalBytes + 128;
      const out = [];
      out.push('EXIF WRITE PLAN');
      out.push('Camera : ' + make + ' ' + model + ' with ' + lens);
      out.push('Exposure: ' + fx(focal, 1) + ' mm, f/' + fx(ap, 2) + ', 1/' + shutter + ' s, ISO ' + iso);
      out.push('Capture: ' + date + ' at ' + dms(lat) + ', ' + dms(lon).replace('N', 'E') + ' (rounded)');
      out.push('Distance for this framing at f/' + fx(ap, 2) + ': hyperfocal about ' + fx(focal * focal / (ap * 0.03) / 1000, 1) + ' m.');
      out.push('');
      out.push('TAGS');
      out.push(table(['tag', 'name', 'type', 'value'], rows));
      out.push('');
      out.push('SIZE');
      out.push('APP1 payload about ' + app1 + ' bytes (' + fx(app1 / 1024, 2) + ' KB) for ' + rows.length + ' tags; thumbnail adds up to 8 KB.');
      out.push('Keep the block under 64 KB - some viewers truncate larger EXIF segments.');
      out.push('');
      out.push('COMMANDS');
      out.push('exiftool -Make="' + make + '" -Model="' + model + '" -LensModel="' + lens + '" -FNumber=' + fx(ap, 1) + ' -ExposureTime="1/' + shutter + '" -ISO=' + iso + ' photo.jpg');
      out.push('exiftool -GPSLatitude=' + fx(Math.abs(lat), 6) + ' -GPSLatitudeRef=' + (lat >= 0 ? 'N' : 'S') + ' -GPSLongitude=' + fx(Math.abs(lon), 6) + ' -GPSLongitudeRef=' + (lon >= 0 ? 'E' : 'W') + ' photo.jpg');
      out.push('');
      out.push('CAUTION');
      out.push('GPS coordinates are personal data. Strip them before publishing unless the place is the point.');
      out.push('Do not invent exposure values on someone else\'s photo; keep provenance honest.');
      out.push('Write EXIF before resizing, then re-check that Orientation stays 1 after rotation.');
      return out.join('\n');
    }
  });

  function piecePath(pw, ph, tab) {
    const mid = pw / 2, midY = ph / 2, r = tab;
    return 'M0,0 H' + fx(mid - r, 1) + ' C' + fx(mid - r, 1) + ',' + fx(-r, 1) + ' ' + fx(mid + r, 1) + ',' + fx(-r, 1) + ' ' + fx(mid + r, 1) + ',0 H' + fx(pw, 1) +
      ' V' + fx(midY - r, 1) + ' C' + fx(pw + r, 1) + ',' + fx(midY - r, 1) + ' ' + fx(pw + r, 1) + ',' + fx(midY + r, 1) + ' ' + fx(pw, 1) + ',' + fx(midY + r, 1) +
      ' V' + fx(ph, 1) + ' H0 Z';
  }

  /* ------------------------------------------------------------------ */
  /* 61. placeholder image                                               */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-placeholder', group: GI, cat: 'image',
    name: 'Placeholder Generator',
    desc: 'Emit an SVG placeholder and estimate its raster and data-URI cost.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: 1200 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 800 },
      { k: 'bg', l: 'Background', t: 'text', v: '#E2E8F0' },
      { k: 'fg', l: 'Text colour', t: 'text', v: '#475569' },
      { k: 'text', l: 'Label', t: 'text', v: '1200 x 800' },
      { k: 'radius', l: 'Corner radius (px)', t: 'number', v: 12 }
    ],
    run: (v) => {
      const w = clamp(Math.round(N(v.w, 1200)), 8, 6000);
      const h = clamp(Math.round(N(v.h, 800)), 8, 6000);
      const bg = S(v.bg, '#E2E8F0'), fg = S(v.fg, '#475569');
      const label = S(v.text, w + ' x ' + h);
      const radius = clamp(Math.round(N(v.radius, 12)), 0, Math.min(w, h) / 2);
      const b = hex2rgb(bg), f = hex2rgb(fg);
      const fs = Math.max(10, Math.round(Math.min(w, h) * 0.08));
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
        '<rect width="' + w + '" height="' + h + '" rx="' + radius + '" fill="' + rgb2hex(b[0], b[1], b[2]) + '"/>' +
        '<text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="' + fs + '" fill="' + rgb2hex(f[0], f[1], f[2]) + '">' + escHtml(label) + '</text></svg>';
      const out = [];
      out.push('PLACEHOLDER');
      out.push('Size   : ' + w + ' x ' + h + ' px (' + aspect(w, h) + ', ' + fx(w * h / 1e6, 2) + ' MP), radius ' + radius + ' px');
      out.push('Colours: ' + rgb2hex(b[0], b[1], b[2]) + ' background, ' + rgb2hex(f[0], f[1], f[2]) + ' text (' + fx(contrast(f[0], f[1], f[2], b[0], b[1], b[2]), 2) + ':1)');
      out.push('Label  : "' + label + '" at ' + fs + ' px');
      out.push('');
      out.push('SVG');
      out.push(svg);
      out.push('');
      out.push('COST');
      out.push('SVG markup: ' + svg.length + ' bytes; as a data URI about ' + Math.round(svg.length * 1.34) + ' chars.');
      out.push('Raster PNG: about ' + humanKB(w * h * 0.25 / 8192) + '; JPEG q80: about ' + humanKB(w * h * 0.6 / 8192) + '.');
      out.push('Use the SVG inline: it costs no request and scales to any DPR.');
      out.push('');
      out.push('CSS');
      out.push('.ph { aspect-ratio: ' + w + ' / ' + h + '; background: ' + rgb2hex(b[0], b[1], b[2]) + '; border-radius: ' + radius + 'px; display: grid; place-items: center; color: ' + rgb2hex(f[0], f[1], f[2]) + '; font: 600 ' + fs + 'px Inter, system-ui, sans-serif; }');
      out.push('');
      out.push('Snippet for a card grid: set width 100%, keep aspect-ratio, and let the label stay ' + Math.round(fs * 0.6) + ' px or larger on mobile.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 62. panorama                                                        */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-panorama', group: GI, cat: 'image',
    name: 'Panorama Capture Plan',
    desc: 'Field of view, frame count and output pixels for a stitched panorama.',
    fields: [
      { k: 'n', l: 'Frames', t: 'number', v: 7 },
      { k: 'focal', l: 'Focal length (35mm equiv, mm)', t: 'number', v: 24 },
      { k: 'overlap', l: 'Overlap (%)', t: 'number', v: 30 },
      { k: 'orient', l: 'Orientation', t: 'select', v: 'landscape', opts: ['landscape', 'portrait'] },
      { k: 'oh', l: 'Output height (px)', t: 'number', v: 4000 }
    ],
    run: (v) => {
      const n = clamp(Math.round(N(v.n, 7)), 2, 100);
      const focal = clamp(N(v.focal, 24), 5, 800);
      const overlap = clamp(N(v.overlap, 30), 5, 70);
      const orient = S(v.orient, 'landscape');
      const oh = clamp(Math.round(N(v.oh, 4000)), 100, 20000);
      const fovH = 2 * Math.atan(36 / (2 * focal)) * 180 / Math.PI;
      const fovV = 2 * Math.atan(24 / (2 * focal)) * 180 / Math.PI;
      const effH = orient === 'portrait' ? fovV : fovH;
      const effV = orient === 'portrait' ? fovH : fovV;
      const advance = effH * (1 - overlap / 100);
      const total = effH + (n - 1) * advance;
      const pxPerDeg = oh / effV;
      const ow = Math.round(total * pxPerDeg);
      const frames360 = Math.ceil(360 / advance);
      const out = [];
      out.push('PANORAMA PLAN');
      out.push('Lens    : ' + fx(focal, 0) + ' mm equiv -> ' + fx(fovH, 1) + ' deg horizontal, ' + fx(fovV, 1) + ' deg vertical per frame');
      out.push('Frames  : ' + n + ' at ' + fx(overlap, 0) + '% overlap -> ' + fx(advance, 1) + ' deg rotation between shots');
      out.push('Coverage: ' + fx(total, 1) + ' deg of the scene');
      out.push('Output  : ' + ow + ' x ' + oh + ' px (' + fx(ow * oh / 1e6, 2) + ' MP) at ' + fx(pxPerDeg, 1) + ' px per degree');
      out.push('Aspect  : ' + fx(safeDiv(ow, oh, 0), 2) + ':1');
      out.push('Full 360: ' + frames360 + ' frames at this overlap');
      out.push('');
      out.push('SHUTTER / SETTINGS');
      out.push('Manual exposure, manual white balance, fixed focus. Lock the first frame and do not touch it.');
      out.push('Aperture f/8-f/11 for depth; shutter fast enough to freeze motion across frames.');
      out.push('Turn the camera around the lens nodal point, not your body, or near objects will not align.');
      out.push('');
      out.push('PARALLAX & FILL');
      out.push('Parallax risk: ' + (focal < 20 ? 'high with nearby objects' : focal < 35 ? 'moderate' : 'low') + '. Keep foreground beyond ' + fx(focal / 24 * 1.5, 1) + ' m.');
      out.push('Overlap ' + fx(overlap, 0) + '% gives ' + Math.round(effH * overlap / 100) + ' deg of shared field - enough for lens distortion correction.');
      out.push('Shoot one extra frame at each end so the stitch can trim.');
      out.push('');
      out.push('STITCHING');
      out.push('Projection: cylindrical for wide scenes, rectilinear under 90 deg, spherical for a full panorama.');
      out.push('Blend seams with a 15% feather; enable exposure compensation across the set.');
      out.push('Crop the wavy top and bottom edges; expect to lose ' + fx(8 + (100 - overlap) / 8, 0) + '% of the height.');
      out.push('Final print at 300 DPI: ' + fx(px2mm(ow, 300) / 10, 1) + ' x ' + fx(px2mm(oh, 300) / 10, 1) + ' cm.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 63. handwriting                                                     */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-handwriting', group: GI, cat: 'image',
    name: 'Handwriting Renderer Spec',
    desc: 'Add natural per-letter jitter, slant and baseline drift to text.',
    fields: [
      { k: 'text', l: 'Text', t: 'text', v: 'Approved for release' },
      { k: 'fs', l: 'Font size (px)', t: 'number', v: 54 },
      { k: 'slant', l: 'Slant (deg)', t: 'number', v: 8 },
      { k: 'jitter', l: 'Jitter (px)', t: 'number', v: 3 },
      { k: 'ink', l: 'Ink colour', t: 'text', v: '#1E3A8A' },
      { k: 'seed', l: 'Seed', t: 'number', v: 7 },
      { k: 'x', l: 'Start X (px)', t: 'number', v: 80 },
      { k: 'y', l: 'Baseline Y (px)', t: 'number', v: 160 }
    ],
    run: (v) => {
      const text = S(v.text, 'Approved for release');
      const fs = clamp(N(v.fs, 54), 8, 300);
      const slant = clamp(N(v.slant, 8), -30, 30);
      const jitter = clamp(N(v.jitter, 3), 0, 20);
      const ink = hex2rgb(S(v.ink, '#1E3A8A'));
      const seed = Math.round(N(v.seed, 7));
      const x0 = Math.max(0, Math.round(N(v.x, 80)));
      const y0 = Math.max(0, Math.round(N(v.y, 160)));
      const rand = rng(seed);
      const chars = text.split('');
      const cw = fs * 0.52;
      const rows = [];
      let cursor = x0;
      chars.forEach((ch, i) => {
        const jx = (rand() - 0.5) * jitter * 2;
        const jy = (rand() - 0.5) * jitter;
        const rot = (rand() - 0.5) * jitter;
        rows.push([ch === ' ' ? '(space)' : ch, fx(cursor, 1), fx(jy, 2), fx(rot, 2)]);
        cursor += cw * (0.85 + rand() * 0.3) + (ch === ' ' ? fs * 0.2 : 0);
      });
      const width = Math.round(cursor - x0);
      const out = [];
      out.push('HANDWRITING SPEC');
      out.push('Text   : "' + text + '" (' + chars.length + ' characters, ' + text.split(/\s+/).filter(Boolean).length + ' words)');
      out.push('Metrics: ' + fs + ' px, slant ' + fx(slant, 0) + ' deg, jitter ' + fx(jitter, 1) + ' px, width about ' + width + ' px');
      out.push('Ink    : ' + rgb2hex(ink[0], ink[1], ink[2]) + ', baseline (' + x0 + ', ' + y0 + ')');
      out.push('Seed   : ' + seed + ' (same seed reproduces the same wobble)');
      out.push('');
      out.push('LETTER OFFSETS (first 12)');
      out.push(table(['char', 'dx', 'dy', 'rotate'], rows.slice(0, 12)));
      out.push('');
      out.push('SVG');
      out.push('<text x="' + x0 + '" y="' + y0 + '" font-family="Segoe Script, Caveat, cursive" font-size="' + fs + '" fill="' + rgb2hex(ink[0], ink[1], ink[2]) + '" transform="rotate(' + fx(slant * -0.35, 2) + ' ' + x0 + ' ' + y0 + ')">');
      out.push('  <tspan dx="0" dy="0">' + escHtml(text.slice(0, 18)) + '...</tspan>');
      out.push('</text>');
      out.push('Per-letter: wrap each glyph in <tspan dx="' + fx(cw, 1) + '" dy="' + fx(jitter / 2, 1) + '" transform="rotate(1.2)">.');
      out.push('');
      out.push('REALISM');
      out.push('Vary stroke width ' + fx(0.8, 1) + ' to ' + fx(1.2, 1) + ' across the line; perfectly even pressure reads as a font.');
      out.push('Drift the baseline down ' + fx(fs * 0.01, 1) + ' px per 10 characters to mimic hand fatigue.');
      out.push('Increase spacing after ' + text.indexOf(' ') + ' characters where the first word ends; real writers pause between words.');
      out.push('Blend the ink at ' + fx(88, 0) + '% opacity over paper with a slight multiply so fibres show through.');
      out.push('');
      out.push('Canvas needed: at least ' + (width + x0 * 2) + ' x ' + (y0 + fs * 2) + ' px.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 64. retouch                                                         */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-retouch', group: GI, cat: 'image',
    name: 'Retouch Brush Planner',
    desc: 'Size healing brushes and sampling offsets from blemish and image scale.',
    fields: [
      { k: 'bw', l: 'Blemish width (px)', t: 'number', v: 40 },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 4000 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 3000 },
      { k: 'method', l: 'Method', t: 'select', v: 'heal', opts: ['heal', 'clone', 'patch'] },
      { k: 'count', l: 'Blemishes', t: 'number', v: 12 },
      { k: 'strength', l: 'Strength (%)', t: 'number', v: 80 }
    ],
    run: (v) => {
      const bw = clamp(N(v.bw, 40), 1, 2000);
      const w = Math.max(1, Math.round(N(v.w, 4000)));
      const h = Math.max(1, Math.round(N(v.h, 3000)));
      const method = S(v.method, 'heal');
      const count = clamp(Math.round(N(v.count, 12)), 1, 500);
      const strength = clamp(N(v.strength, 80), 10, 100);
      const brush = Math.round(bw * 1.25);
      const hardness = method === 'heal' ? 60 : method === 'clone' ? 45 : 80;
      const sampleDx = Math.round(bw * 1.6), sampleDy = Math.round(bw * 0.3);
      const out = [];
      out.push('RETOUCH PLAN');
      out.push('Image   : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP), blemish ' + fx(bw, 1) + ' px');
      out.push('Method  : ' + method + ', brush ' + brush + ' px (' + fx(brush / w * 100, 2) + '% of width), hardness ' + hardness + '%');
      out.push('Strength: ' + fx(strength, 0) + '% at edges, 100% in the centre');
      out.push('Sample  : offset +' + sampleDx + ', +' + sampleDy + ' px from the blemish centre');
      out.push('Work    : ' + count + ' blemishes, about ' + fx(count * 25 / 60, 1) + ' minutes at 25 s each');
      out.push('');
      out.push('STEPS');
      out.push('1. Duplicate the layer and work non-destructively on the copy.');
      out.push('2. Set the brush to ' + brush + ' px, hardness ' + hardness + '%, spacing 25%.');
      out.push('3. ' + (method === 'heal' ? 'Sample from ' + sampleDx + ' px to the side in a flat area; heal blends texture automatically.' : method === 'clone' ? 'Alt-click the sample point, then paint with short strokes aligned to the texture direction.' : 'Select a clean patch of ' + Math.round(bw * 2) + ' px and feather it 40% before pasting.'));
      out.push('4. Dab once per spot; repeated passes smear the grain.');
      out.push('5. Restore grain over retouched areas at ' + fx(60, 0) + '% of the original noise.');
      out.push('');
      out.push('COORDINATES (sample spots)');
      out.push(table(['#', 'x', 'y', 'brush', 'sample at'], [1, 2, 3].map((i) => [i, Math.round(w * 0.2 * i), Math.round(h * 0.25 * i), brush, (Math.round(w * 0.2 * i) + sampleDx) + ', ' + (Math.round(h * 0.25 * i) + sampleDy)])));
      out.push('');
      out.push('SCALE NOTE');
      out.push('Judge blemishes at 100%: at 25% zoom a 2 px spot looks like 0.5 px and gets missed.');
      out.push('Brush sizes should account for the ' + fx(bw / w * 100, 2) + '% footprint; on a 12 MP file that is ' + Math.round(bw * 1.25 * 4000 / w) + ' px.');
      out.push('Save before and after crops of the same 400 x 400 region to check for smudging.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 65. text behind subject                                             */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-text-behind', group: GI, cat: 'image',
    name: 'Text Behind Subject',
    desc: 'Place headline text behind a masked subject with depth and z-order.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: 2400 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 3000 },
      { k: 'bx', l: 'Subject mask x (%)', t: 'number', v: 30 },
      { k: 'by', l: 'Subject mask y (%)', t: 'number', v: 18 },
      { k: 'bw', l: 'Subject width (%)', t: 'number', v: 42 },
      { k: 'bh', l: 'Subject height (%)', t: 'number', v: 72 },
      { k: 'text', l: 'Headline', t: 'text', v: 'BEYOND THE FRAME' },
      { k: 'fs', l: 'Font size (px)', t: 'number', v: 220 },
      { k: 'ty', l: 'Text baseline (%)', t: 'number', v: 45 }
    ],
    run: (v) => {
      const w = Math.max(100, Math.round(N(v.w, 2400)));
      const h = Math.max(100, Math.round(N(v.h, 3000)));
      const bx = Math.round(w * clamp(N(v.bx, 30), 0, 100) / 100);
      const by = Math.round(h * clamp(N(v.by, 18), 0, 100) / 100);
      const bw = Math.round(w * clamp(N(v.bw, 42), 1, 100) / 100);
      const bh = Math.round(h * clamp(N(v.bh, 72), 1, 100) / 100);
      const text = S(v.text, 'BEYOND THE FRAME');
      const fs = clamp(N(v.fs, 220), 8, 1200);
      const ty = Math.round(h * clamp(N(v.ty, 45), 0, 100) / 100);
      const overlaps = ty > by && ty < by + bh;
      const out = [];
      out.push('TEXT BEHIND SUBJECT');
      out.push('Canvas : ' + w + ' x ' + h + ' px (' + aspect(w, h) + ')');
      out.push('Subject: mask ' + bw + ' x ' + bh + ' px at (' + bx + ', ' + by + ') = ' + fx(safeDiv(bw * bh, w * h, 0) * 100, 1) + '% of frame');
      out.push('Text   : "' + text + '" at ' + fx(fs, 0) + ' px, baseline y ' + ty + ' px (' + fx(ty / h * 100, 0) + '%)');
      out.push('Overlap: ' + (overlaps ? 'text crosses the subject, which creates the depth cue' : 'no overlap - move the baseline into the subject band (y ' + by + '-' + (by + bh) + ')'));
      out.push('');
      out.push('LAYER ORDER');
      out.push(table(['layer', 'z-index', 'content'], [['background', '0', 'gradient or scene'], ['headline', '10', 'text'], ['subject cutout', '20', 'transparent PNG'], ['grade', '30', 'grain and vignette']]));
      out.push('');
      out.push('SVG / CSS');
      out.push('<div class="tbs" style="position:relative;width:' + w + 'px;height:' + h + 'px">');
      out.push('  <h2 style="position:absolute;left:0;right:0;top:' + (ty - Math.round(fs * 0.78)) + 'px;margin:0;font:900 ' + fx(fs, 0) + 'px/0.9 Inter,sans-serif;text-align:center;letter-spacing:-0.02em;z-index:1">' + escHtml(text) + '</h2>');
      out.push('  <img src="subject.png" alt="" style="position:absolute;left:' + bx + 'px;top:' + by + 'px;width:' + bw + 'px;z-index:2">');
      out.push('</div>');
      out.push('');
      out.push('MASK NOTES');
      out.push('Cut the subject with a 2 px feather; a hard mask edge shows against the text.');
      out.push('If the subject is dark, add a 0.35 opacity shadow behind the letters for separation.');
      out.push('Text width estimate: ' + Math.round(text.length * fs * 0.58) + ' px - ' + (text.length * fs * 0.58 > w ? 'wider than the canvas, reduce to ' + Math.round(fs * w / (text.length * 0.58)) + ' px' : 'fits with ' + Math.round(w - text.length * fs * 0.58) + ' px spare'));
      out.push('Depth trick: blur the far background 2-4 px so the sharp text sits between it and the subject.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 66. duplicates                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-duplicates', group: GI, cat: 'image',
    name: 'Duplicate Photo Finder',
    desc: 'Plan perceptual hashing and threshold tuning for a photo library.',
    fields: [
      { k: 'n', l: 'Photos', t: 'number', v: 12000 },
      { k: 'mb', l: 'Average size (MB)', t: 'number', v: 4.5 },
      { k: 'hash', l: 'Hash', t: 'select', v: 'dhash', opts: ['ahash', 'dhash', 'phash'] },
      { k: 'bits', l: 'Hash bits', t: 'number', v: 64 },
      { k: 'threshold', l: 'Max Hamming distance', t: 'number', v: 6 },
      { k: 'dupes', l: 'Expected duplicate rate (%)', t: 'number', v: 8 }
    ],
    run: (v) => {
      const n = clamp(Math.round(N(v.n, 12000)), 2, 1000000);
      const mb = clamp(N(v.mb, 4.5), 0.01, 500);
      const hash = S(v.hash, 'dhash');
      const bits = clamp(Math.round(N(v.bits, 64)), 8, 256);
      const thr = clamp(Math.round(N(v.threshold, 6)), 0, 64);
      const rate = clamp(N(v.dupes, 8), 0, 100);
      const pairs = n * (n - 1) / 2;
      const dupes = Math.round(n * rate / 100);
      const saved = dupes * mb;
      const fpRate = Math.pow(0.5, thr) * bits;
      const timeMin = n * (hash === 'phash' ? 0.04 : 0.02) / 60;
      const out = [];
      out.push('DUPLICATE FINDER PLAN');
      out.push('Library : ' + n.toLocaleString('en-IN') + ' photos averaging ' + fx(mb, 2) + ' MB = ' + fx(n * mb / 1024, 1) + ' GB');
      out.push('Hash    : ' + hash + ' ' + bits + '-bit at 8 x 8 greyscale' + (hash === 'phash' ? ' plus DCT' : ''));
      out.push('Compare : ' + pairs.toLocaleString('en-IN') + ' pairs if brute force; bucket by first ' + Math.max(8, Math.round(bits / 4)) + ' bits to cut that to about ' + Math.round(pairs / Math.pow(2, Math.round(bits / 4)) * n / 1000).toLocaleString('en-IN') + ' candidates');
      out.push('Threshold: <= ' + thr + ' differing bits (' + fx(thr / bits * 100, 1) + '% of the hash)');
      out.push('Time    : about ' + fx(timeMin, 0) + ' minutes to hash, plus ' + fx(n / 60000, 1) + ' minutes to compare');
      out.push('Bulk    : expect ' + dupes.toLocaleString('en-IN') + ' duplicates and recover ' + fx(saved / 1024, 1) + ' GB');
      out.push('');
      out.push('THRESHOLD GUIDE');
      out.push(table(['distance', 'means', 'false pairs'], [
        ['0-2', 'identical or re-saved', 'negligible'],
        ['3-6', 'same shot, slight crop or edit', 'low'],
        ['7-10', 'burst frames or similar scene', 'moderate'],
        ['11-16', 'same subject, different angle', 'high'],
        ['17+', 'unrelated images', 'very high']
      ]));
      out.push('Estimated false-positive rate at this threshold: about ' + fx(clamp(fpRate, 0, 100), 2) + ' in ' + bits + ' pairs.');
      out.push('');
      out.push('PIPELINE');
      out.push('1. Extract ' + (hash === 'phash' ? '32 x 32' : '9 x 8') + ' greyscale thumbnails; never hash the full file.');
      out.push('2. Hash every file, store hash plus path and size.');
      out.push('3. Group by Hamming distance, then verify with a real visual diff on the top candidates.');
      out.push('4. Keep the largest or earliest file in each group; move the rest to a review folder.');
      out.push('5. Re-run monthly; new imports are the only thing to hash.');
      out.push('');
      out.push('CAUTION');
      out.push('Perceptual hashes ignore colour: a recoloured edit can land within ' + thr + ' bits. Check colour histograms before deleting.');
      out.push('Never auto-delete on a hash match alone; keep a review step and a backup.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 67. HDR bracketing                                                  */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-hdr', group: GI, cat: 'image',
    name: 'HDR Bracket Planner',
    desc: 'Compute exposure brackets, captured range and merge settings.',
    fields: [
      { k: 'base', l: 'Base shutter (1/x s)', t: 'number', v: 250 },
      { k: 'ev', l: 'Steps each side', t: 'number', v: 3 },
      { k: 'stops', l: 'Stop interval', t: 'number', v: 2 },
      { k: 'ap', l: 'Aperture', t: 'number', v: 8 },
      { k: 'iso', l: 'ISO', t: 'number', v: 100 },
      { k: 'dr', l: 'Scene dynamic range (stops)', t: 'number', v: 14 },
      { k: 'frames', l: 'Frames shot', t: 'number', v: 7 }
    ],
    run: (v) => {
      const base = clamp(Math.round(N(v.base, 250)), 1, 32000);
      const steps = clamp(Math.round(N(v.ev, 3)), 0, 9);
      const interval = clamp(N(v.stops, 2), 0.5, 6);
      const ap = clamp(N(v.ap, 8), 0.7, 32);
      const iso = clamp(Math.round(N(v.iso, 100)), 25, 102400);
      const dr = clamp(N(v.dr, 14), 4, 30);
      const framesShot = clamp(Math.round(N(v.frames, 7)), 1, 30);
      const list = [];
      for (let i = -steps; i <= steps; i++) list.push({ ev: i * interval, shutter: Math.round(base * Math.pow(2, -i * interval)) });
      const totalStops = framesShot > 1 ? (framesShot - 1) * interval : 0;
      const sensorDR = 11.5;
      const out = [];
      out.push('HDR BRACKET PLAN');
      out.push('Setup : f/' + fx(ap, 1) + ', ISO ' + iso + ', base 1/' + base + ' s');
      out.push('Bracket: ' + list.length + ' frames at ' + fx(interval, 1) + '-stop intervals = ' + fx(totalStops, 1) + ' stops of coverage');
      out.push('Scene : needs ' + fx(dr, 1) + ' stops; sensor gives about ' + fx(sensorDR, 1) + ' -> ' + (totalStops + sensorDR >= dr ? 'bracket is sufficient' : 'add ' + Math.ceil((dr - sensorDR - totalStops) / interval) + ' more frames'));
      out.push('Frames shot: ' + framesShot + ' (' + (framesShot === list.length ? 'matches the plan' : framesShot < list.length ? 'fewer than planned' : 'more than planned') + ')');
      out.push('');
      out.push('EXPOSURES (shutter only; keep aperture and ISO fixed)');
      out.push(table(['EV offset', 'shutter', 'relative light'], list.map((f) => [(f.ev >= 0 ? '+' : '') + fx(f.ev, 1), '1/' + f.shutter + ' s', fx(Math.pow(2, f.ev), 2) + 'x'])));
      out.push('');
      out.push('MERGE SETTINGS');
      out.push(table(['setting', 'value', 'why'], [
        ['deghost', 'on, ' + fx(interval * 2, 0) + ' px tolerance', 'moving leaves and people'],
        ['alignment', 'handheld or auto', 'micro-shake between frames'],
        ['tone curve', 'highlight recovery ' + fx(30 + dr, 0) + '%', 'compress the extra range'],
        ['local contrast', '+18', 'stop the flat HDR look'],
        ['saturation', '95%', 'HDR tends to oversaturate'],
        ['white balance', 'as shot, not auto', 'auto varies per frame']
      ]));
      out.push('');
      out.push('NOTES');
      out.push('Longest exposure 1/' + list[list.length - 1].shutter + ' s; on a tripod enable a 2 s delay to kill shutter shake.');
      out.push('Keep the histogram of the middle frame centred; the darkest frame should show highlight detail, the brightest shadow detail.');
      out.push('Shoot RAW: 14-bit files leave room to merge 3 frames instead of 7.');
      out.push('Check for clipped highlights in the darkest frame before leaving the scene.');
      out.push('Merge result: 16-bit TIFF, then a gentle S-curve. Avoid the halo look - local contrast under +25.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 68. film negative                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-negative', group: GI, cat: 'image',
    name: 'Film Negative Converter',
    desc: 'Invert a colour negative with orange-mask compensation per channel.',
    fields: [
      { k: 'film', l: 'Film type', t: 'select', v: 'c41', opts: ['c41', 'bw', 'e6'] },
      { k: 'maskR', l: 'Mask R (0-255)', t: 'number', v: 232 },
      { k: 'maskG', l: 'Mask G (0-255)', t: 'number', v: 168 },
      { k: 'maskB', l: 'Mask B (0-255)', t: 'number', v: 108 },
      { k: 'exp', l: 'Exposure offset (stops)', t: 'number', v: 0.3 },
      { k: 'gamma', l: 'Output gamma', t: 'number', v: 1.0 }
    ],
    run: (v) => {
      const film = S(v.film, 'c41');
      const mr = clamp(N(v.maskR, 232), 1, 255);
      const mg = clamp(N(v.maskG, 168), 1, 255);
      const mb = clamp(N(v.maskB, 108), 1, 255);
      const exp = clamp(N(v.exp, 0.3), -3, 3);
      const gamma = clamp(N(v.gamma, 1), 0.3, 2.5);
      const gain = Math.pow(2, exp);
      const mask = [mr, mg, mb];
      const inv = (val, i) => clamp(Math.pow(clamp(1 - (val / 255) / (mask[i] / 255), 0, 1), 1 / gamma) * gain * 255, 0, 255);
      const out = [];
      out.push('FILM NEGATIVE CONVERSION');
      out.push('Film   : ' + film.toUpperCase() + (film === 'c41' ? ' colour negative' : film === 'e6' ? ' slide (already positive)' : ' black and white'));
      out.push('Mask   : R' + mr + ' G' + mg + ' B' + mb + ' (sampled from unexposed film edge)');
      out.push('Formula: out = ((1 - in/mask) ^ 1/' + fx(gamma, 2) + ') * ' + fx(gain, 2) + ' * 255');
      out.push('Gains  : R ' + fx(gain, 3) + ', G ' + fx(gain, 3) + ', B ' + fx(gain, 3) + ' before per-channel normalisation');
      out.push('');
      out.push('SAMPLE CONVERSION');
      out.push(table(['negative in', 'red out', 'green out', 'blue out'], [0, 32, 64, 96, 128, 160, 192, 224, 255].map((x) => [x, fx(inv(x, 0), 0), fx(inv(x, 1), 0), fx(inv(x, 2), 0)])));
      out.push('');
      out.push('CHANNEL NORMALISATION');
      const ro = inv(255, 0), go = inv(255, 1), bo = inv(255, 2);
      const target = Math.max(ro, go, bo);
      out.push('Film base (255 input) maps to R' + fx(ro, 0) + ' G' + fx(go, 0) + ' B' + fx(bo, 0) + '; multiply R by ' + fx(safeDiv(target, ro, 1), 3) + ', G by ' + fx(safeDiv(target, go, 1), 3) + ', B by ' + fx(safeDiv(target, bo, 1), 3) + ' to neutralise the cast.');
      out.push('');
      out.push('STEPS');
      out.push('1. Sample the orange mask from an unexposed frame edge; do not guess it from the darkest image area.');
      out.push('2. Invert each channel independently, then equalise the film base to neutral grey.');
      out.push('3. Set the black point where the densest highlight reads about 250, and white where shadow detail appears.');
      out.push('4. Apply a gentle S-curve; negative scans usually need -8 shadows and +6 highlights.');
      out.push('5. Remove dust with a soft clone, not a global blur.');
      out.push('');
      out.push('CSS QUICK INVERT');
      out.push('filter: invert(' + fx(film === 'e6' ? 0 : 100, 0) + '%) sepia(' + fx(film === 'c41' ? 8 : 0, 0) + '%) hue-rotate(180deg) saturate(' + fx(film === 'c41' ? 120 : 100, 0) + '%);');
      out.push('');
      out.push('Notes: ' + (film === 'c41' ? 'C-41 masks vary with film stock and age; re-sample per roll.' : film === 'e6' ? 'E-6 slides need no inversion - just curves and dust removal.' : 'B&W negatives invert cleanly with a single channel; ignore mask values.'));
      out.push('Work in 16-bit: inversion stretches shadow data and 8-bit files band quickly.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 69. pixel sort                                                      */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-pixel-sort', group: GI, cat: 'image',
    name: 'Pixel Sort Parameters',
    desc: 'Choose luminance thresholds, direction and run lengths for pixel sorting.',
    fields: [
      { k: 'low', l: 'Sort pixels brighter than', t: 'number', v: 90 },
      { k: 'high', l: 'And darker than', t: 'number', v: 235 },
      { k: 'dir', l: 'Direction', t: 'select', v: 'vertical', opts: ['horizontal', 'vertical', 'diagonal'] },
      { k: 'run', l: 'Max run length (px)', t: 'number', v: 300 },
      { k: 'random', l: 'Randomness (%)', t: 'number', v: 15 },
      { k: 'w', l: 'Width (px)', t: 'number', v: 2000 },
      { k: 'h', l: 'Height (px)', t: 'number', v: 1500 },
      { k: 'seed', l: 'Seed', t: 'number', v: 11 }
    ],
    run: (v) => {
      const low = clamp(N(v.low, 90), 0, 254);
      const high = clamp(N(v.high, 235), low + 1, 255);
      const dir = S(v.dir, 'vertical');
      const run = clamp(Math.round(N(v.run, 300)), 1, 5000);
      const randP = clamp(N(v.random, 15), 0, 100);
      const w = Math.max(1, Math.round(N(v.w, 2000)));
      const h = Math.max(1, Math.round(N(v.h, 1500)));
      const seed = Math.round(N(v.seed, 11));
      const rnd = rng(seed);
      const rows = [1, 2, 3, 4].map((i) => {
        const start = Math.round(rnd() * w);
        const len = Math.round(20 + rnd() * run);
        return ['run ' + i, dir === 'horizontal' ? 'y ' + Math.round(rnd() * h) : 'x ' + start, len, fx(rnd() * 100, 0) + '%'];
      });
      const band = (high - low) / 255;
      const affected = clamp(band * 62, 3, 92);
      const out = [];
      out.push('PIXEL SORT');
      out.push('Image  : ' + w + ' x ' + h + ' px (' + fx(w * h / 1e6, 2) + ' MP)');
      out.push('Threshold: luminance ' + low + ' to ' + high + ' (' + fx(band * 100, 1) + '% of the range)');
      out.push('Direction: ' + dir + ', max run ' + run + ' px, randomness ' + fx(randP, 0) + '%, seed ' + seed);
      out.push('Coverage : about ' + fx(affected, 0) + '% of pixels inside a sorted run, ' + fx(w * h * affected / 100 / 1e6, 2) + ' M pixels');
      out.push('Runs     : approx ' + (dir === 'horizontal' ? h : w) + ' lines, each up to ' + Math.min(run, dir === 'horizontal' ? w : h) + ' px');
      out.push('');
      out.push('SAMPLE RUNS');
      out.push(table(['run', 'line', 'length', 'jitter'], rows));
      out.push('');
      out.push('ALGORITHM');
      out.push('for each ' + (dir === 'horizontal' ? 'row' : dir === 'vertical' ? 'column' : 'diagonal') + ':');
      out.push('  walk pixels; when luma is in [' + low + ', ' + high + '] collect a run;');
      out.push('  sort the run by luma ' + (randP > 0 ? 'with ' + fx(randP / 100, 2) + ' random tie-break' : 'ascending') + '; write back up to ' + run + ' px.');
      out.push('  on exit from the band, flush the run and continue.');
      out.push('');
      out.push('TUNING');
      out.push('Narrow bands (' + low + '-' + Math.min(255, low + 40) + ') produce thin streaks; wide bands smear whole areas.');
      out.push('Runs longer than ' + Math.round(h / 4) + ' px read as motion blur, not glitch.');
      out.push('Sort descending for a melted look, ascending for smoke.');
      out.push('Mask the subject before sorting or faces will dissolve; keep skin out of the threshold band.');
      out.push('Apply at full resolution - sorting a resized copy then scaling up kills the pixel structure.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 70. drawing grid                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-drawing-grid', group: GI, cat: 'image',
    name: 'Drawing Grid Overlay',
    desc: 'Overlay a proportional drawing grid with labelled coordinates.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: 2400 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 1800 },
      { k: 'cells', l: 'Grid cells across', t: 'number', v: 12 },
      { k: 'sub', l: 'Subdivisions', t: 'number', v: 2 },
      { k: 'colour', l: 'Line colour', t: 'text', v: '#F43F5E' },
      { k: 'dpi', l: 'Print DPI', t: 'number', v: 300 }
    ],
    run: (v) => {
      const w = Math.max(10, Math.round(N(v.w, 2400)));
      const h = Math.max(10, Math.round(N(v.h, 1800)));
      const cells = clamp(Math.round(N(v.cells, 12)), 2, 100);
      const sub = clamp(Math.round(N(v.sub, 2)), 1, 10);
      const colour = S(v.colour, '#F43F5E');
      const dpi = clamp(N(v.dpi, 300), 72, 1200);
      const cw = w / cells, ch = h / cells;
      const sw = cw / sub, sh = ch / sub;
      const vertical = [], horizontal = [];
      for (let i = 1; i < cells; i++) vertical.push(Math.round(i * cw));
      for (let i = 1; i < cells; i++) horizontal.push(Math.round(i * ch));
      const out = [];
      out.push('DRAWING GRID');
      out.push('Image : ' + w + ' x ' + h + ' px, ' + cells + ' cells across');
      out.push('Cell  : ' + fx(cw, 1) + ' x ' + fx(ch, 1) + ' px, subdivisions ' + fx(sw, 1) + ' x ' + fx(sh, 1) + ' px');
      out.push('Lines : ' + (cells - 1) + ' vertical, ' + (cells - 1) + ' horizontal, plus ' + ((cells - 1) * (sub - 1) * 2) + ' faint sub-lines');
      out.push('Print : ' + fx(px2mm(cw, dpi) / 10, 2) + ' x ' + fx(px2mm(ch, dpi) / 10, 2) + ' cm cells at ' + fx(dpi, 0) + ' DPI');
      out.push('');
      out.push('SVG');
      out.push('<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">');
      out.push('<g stroke="' + colour + '" stroke-width="2" opacity="0.75">');
      vertical.slice(0, 4).forEach((x) => out.push('<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + h + '"/>'));
      horizontal.slice(0, 4).forEach((y) => out.push('<line x1="0" y1="' + y + '" x2="' + w + '" y2="' + y + '"/>'));
      if (cells > 5) out.push('<!-- ... ' + (vertical.length - 4 + horizontal.length - 4) + ' more major lines -->');
      out.push('</g></svg>');
      out.push('');
      out.push('LABELS');
      const labels = [];
      for (let i = 1; i <= Math.min(cells, 6); i++) labels.push([String.fromCharCode(64 + i), Math.round((i - 0.5) * cw), 'column']);
      for (let i = 1; i <= Math.min(cells, 6); i++) labels.push([String(i), Math.round((i - 0.5) * ch), 'row']);
      out.push(table(['label', 'centre px', 'axis'], labels));
      out.push('');
      out.push('USE');
      out.push('Number columns A, B, C across the top and rows 1, 2, 3 down the side.');
      out.push('To scale the drawing, multiply each measured cell coordinate by ' + fx(cw, 1) + ' px (or by the new sheet cell size).');
      out.push('Keep the grid on a separate layer at ' + fx(55, 0) + '% opacity; export a clean copy without it.');
      out.push('For a 1:1 transfer, match the canvas aspect ' + aspect(w, h) + ' on the drawing paper.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 71. texture generator                                               */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-texture', group: GI, cat: 'image',
    name: 'Texture Generator',
    desc: 'Derive turbulence, grain and blend values for paper, canvas or wood.',
    fields: [
      { k: 'type', l: 'Texture', t: 'select', v: 'paper', opts: ['paper', 'canvas', 'noise', 'wood', 'marble'] },
      { k: 'tile', l: 'Tile size (px)', t: 'number', v: 512 },
      { k: 'scale', l: 'Base frequency', t: 'number', v: 0.04 },
      { k: 'oct', l: 'Octaves', t: 'number', v: 4 },
      { k: 'opacity', l: 'Opacity (%)', t: 'number', v: 18 },
      { k: 'blend', l: 'Blend mode', t: 'select', v: 'multiply', opts: ['multiply', 'overlay', 'soft-light', 'screen'] }
    ],
    run: (v) => {
      const type = S(v.type, 'paper');
      const tile = clamp(Math.round(N(v.tile, 512)), 16, 4096);
      const scale = clamp(N(v.scale, 0.04), 0.001, 1);
      const oct = clamp(Math.round(N(v.oct, 4)), 1, 8);
      const op = clamp(N(v.opacity, 18), 1, 100);
      const blend = S(v.blend, 'multiply');
      const preset = {
        paper: ['fractalNoise', 0.9, '0.008 0.012'],
        canvas: ['fractalNoise', 1.1, '0.02 0.03'],
        noise: ['fractalNoise', 1.6, '0.65 0.65'],
        wood: ['turbulence', 0.8, '0.006 0.09'],
        marble: ['turbulence', 0.55, '0.01 0.012']
      }[type] || ['fractalNoise', 1, '0.04 0.04'];
      const out = [];
      out.push('TEXTURE');
      out.push('Type   : ' + type + ', ' + tile + ' x ' + tile + ' px tile, base frequency ' + fx(scale, 3) + ', ' + oct + ' octaves');
      out.push('Blend  : ' + blend + ' at ' + fx(op, 0) + '% opacity');
      out.push('Colour : ' + (type === 'paper' ? 'warm off-white #F5EFE2' : type === 'canvas' ? 'linen #E8E2D4' : type === 'wood' ? 'oak #B07C4A' : type === 'marble' ? 'marble #EDEDEA' : 'neutral #9CA3AF'));
      out.push('');
      out.push('SVG FILTER');
      out.push('<filter id="tex" x="0" y="0" width="100%" height="100%">');
      out.push('<feTurbulence type="' + preset[0] + '" baseFrequency="' + preset[2] + '" numOctaves="' + oct + '" seed="7" stitchTiles="stitch"/>');
      out.push('<feColorMatrix type="saturate" values="0"/>');
      out.push('<feComponentTransfer><feFuncA type="linear" slope="' + fx(op / 100, 2) + '"/></feComponentTransfer>');
      out.push('<feBlend in="SourceGraphic" mode="' + blend + '"/></filter>');
      out.push('');
      out.push('CSS');
      out.push('.tex { position: relative; }');
      out.push('.tex::after { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: ' + fx(op / 100, 2) + '; mix-blend-mode: ' + blend + ';');
      out.push('  background-image: url("texture-' + type + '-' + tile + '.png"); background-size: ' + tile + 'px ' + tile + 'px; }');
      out.push('');
      out.push('RASTER NOTES');
      out.push('Seed the noise, then tile it: stitchTiles="stitch" keeps the seams invisible.');
      out.push('PNG estimate: ' + humanKB(tile * tile * (type === 'noise' ? 2.2 : 1.1) / 8192) + ' for a ' + tile + ' px tile.');
      out.push('Render at 2x and downsample for a softer grain; native-resolution noise looks digital.');
      out.push('');
      out.push('TUNING');
      out.push(table(['texture', 'frequency', 'octaves', 'look'], [
        ['paper', '0.008 0.012', '3-4', 'fine fibre'],
        ['canvas', '0.02 0.03', '4-5', 'woven weave'],
        ['noise', '0.65 0.65', '1-2', 'per-pixel grain'],
        ['wood', '0.006 0.09', '4-6', 'long grain lines'],
        ['marble', '0.01 0.012', '5-7', 'veined stone']
      ]));
      out.push('Keep opacity under 25% on photos; textures above that read as a filter, not a material.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 72. mockup                                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-mockup', group: GI, cat: 'image',
    name: 'Device Mockup Fitter',
    desc: 'Fit artwork into a device screen with exact cover-crop coordinates.',
    fields: [
      { k: 'device', l: 'Device', t: 'select', v: 'phone', opts: ['phone', 'laptop', 'tablet', 'square', 'custom'] },
      { k: 'sw', l: 'Custom screen width', t: 'number', v: 1440 },
      { k: 'sh', l: 'Custom screen height', t: 'number', v: 900 },
      { k: 'aw', l: 'Artwork width (px)', t: 'number', v: 1600 },
      { k: 'ah', l: 'Artwork height (px)', t: 'number', v: 1000 },
      { k: 'scale', l: 'Export scale', t: 'number', v: 2 },
      { k: 'bg', l: 'Backdrop', t: 'text', v: '#E2E8F0' }
    ],
    run: (v) => {
      const dev = S(v.device, 'phone');
      const screens = { phone: [1179, 2556], laptop: [2880, 1800], tablet: [2048, 2732], square: [1080, 1080] };
      const s = dev === 'custom' ? [clamp(Math.round(N(v.sw, 1440)), 50, 10000), clamp(Math.round(N(v.sh, 900)), 50, 10000)] : (screens[dev] || screens.phone);
      const sw = s[0], sh = s[1];
      const aw = Math.max(1, Math.round(N(v.aw, 1600)));
      const ah = Math.max(1, Math.round(N(v.ah, 1000)));
      const scale = clamp(N(v.scale, 2), 1, 4);
      const bg = S(v.bg, '#E2E8F0');
      const cover = Math.max(sw / aw, sh / ah);
      const rw = Math.round(aw * cover), rh = Math.round(ah * cover);
      const left = Math.round((sw - rw) / 2), top = Math.round((sh - rh) / 2);
      const out = [];
      out.push('DEVICE MOCKUP FIT');
      out.push('Device  : ' + dev + ', screen ' + sw + ' x ' + sh + ' px (' + aspect(sw, sh) + ')');
      out.push('Artwork : ' + aw + ' x ' + ah + ' px (' + aspect(aw, ah) + ')');
      out.push('Cover   : scale ' + fx(cover, 3) + 'x -> ' + rw + ' x ' + rh + ' px, offset left ' + left + ', top ' + top);
      out.push('Cropped : ' + fx(safeDiv(rw - sw, rw, 0) * 100, 1) + '% width, ' + fx(safeDiv(rh - sh, rh, 0) * 100, 1) + '% height lost');
      out.push('Screen share of artwork: ' + fx(safeDiv(sw * sh, rw * rh, 0) * 100, 1) + '%');
      out.push('Export  : ' + sw * scale + ' x ' + sh * scale + ' px at ' + fx(scale, 1) + 'x');
      out.push('');
      out.push('CSS');
      out.push('.screen { width: ' + sw + 'px; height: ' + sh + 'px; overflow: hidden; background: ' + bg + '; position: relative; border-radius: ' + (dev === 'phone' ? Math.round(sw * 0.09) : dev === 'laptop' ? 12 : 24) + 'px; }');
      out.push('.screen img { position: absolute; width: ' + rw + 'px; height: ' + rh + 'px; left: ' + left + 'px; top: ' + top + 'px; object-fit: cover; }');
      out.push('');
      out.push('LAYOUT');
      out.push(table(['element', 'value'], [
        ['screen', sw + ' x ' + sh],
        ['artwork box', rw + ' x ' + rh],
        ['x offset', left],
        ['y offset', top],
        ['device bezel', Math.round(sw * 0.035) + ' px'],
        ['shadow', '0 ' + Math.round(sh * 0.02) + 'px ' + Math.round(sh * 0.045) + 'px rgba(15,23,42,.30)']
      ]));
      out.push('');
      out.push('CHECKS');
      out.push('Keep the artwork safe area 8% inside the screen so the notch or rounded corner does not cut content.');
      out.push('If the artwork ratio is ' + fx(safeDiv(aw, ah, 0), 2) + ' against a screen ratio of ' + fx(safeDiv(sw, sh, 0), 2) + ', expect ' + fx(Math.abs(1 - safeDiv(safeDiv(aw, ah, 1), safeDiv(sw, sh, 1), 1)) * 100, 1) + '% distortion of framing - not pixels, because cover preserves aspect.');
      out.push('Export at ' + fx(scale, 0) + 'x and compress as WebP q90 for the landing page.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 73. sprite animation                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-sprite-animate', group: GI, cat: 'image',
    name: 'Sprite Animation Timing',
    desc: 'Frame delays, sheet geometry and CSS steps() keyframes.',
    fields: [
      { k: 'fw', l: 'Frame width (px)', t: 'number', v: 128 },
      { k: 'fh', l: 'Frame height (px)', t: 'number', v: 128 },
      { k: 'n', l: 'Frames', t: 'number', v: 12 },
      { k: 'fps', l: 'FPS', t: 'number', v: 12 },
      { k: 'cols', l: 'Columns', t: 'number', v: 6 },
      { k: 'loop', l: 'Loop mode', t: 'select', v: 'loop', opts: ['loop', 'alternate', 'once'] }
    ],
    run: (v) => {
      const fw = Math.max(1, Math.round(N(v.fw, 128)));
      const fh = Math.max(1, Math.round(N(v.fh, 128)));
      const n = clamp(Math.round(N(v.n, 12)), 2, 200);
      const fps = clamp(N(v.fps, 12), 1, 60);
      const cols = clamp(Math.round(N(v.cols, 6)), 1, 50);
      const loop = S(v.loop, 'loop');
      const rows = Math.ceil(n / cols);
      const W = cols * fw, H = rows * fh;
      const dur = n / fps;
      const out = [];
      out.push('SPRITE ANIMATION');
      out.push('Frames : ' + n + ' of ' + fw + ' x ' + fh + ' px at ' + fx(fps, 1) + ' fps');
      out.push('Sheet  : ' + cols + ' x ' + rows + ' = ' + W + ' x ' + H + ' px (' + (cols * rows - n) + ' empty cells)');
      out.push('Duration: ' + fx(dur, 2) + ' s per cycle, ' + fx(1000 / fps, 1) + ' ms per frame');
      out.push('Loop   : ' + loop);
      out.push('Memory : ' + fx(W * H * 4 / 1048576, 2) + ' MB as RGBA, ' + humanKB(W * H * 1.4 / 8192) + ' as WebP');
      out.push('');
      out.push('CSS');
      out.push('.anim { width: ' + fw + 'px; height: ' + fh + 'px; background: url(sheet.png) 0 0 / ' + W + 'px ' + H + 'px no-repeat;');
      out.push('  animation: play' + n + ' ' + fx(dur, 3) + 's steps(' + n + ') ' + (loop === 'loop' ? 'infinite' : loop === 'alternate' ? 'infinite alternate' : '1 forwards') + '; }');
      out.push('@keyframes play' + n + ' { from { background-position: 0 0; } to { background-position: -' + W + 'px 0; } }');
      out.push('');
      out.push('FRAME TIMING');
      out.push(table(['frame', 'start (ms)', 'row', 'x', 'y'], [0, 1, 2, 3, 4, 5].map((i) => {
        const c = i % cols, r = Math.floor(i / cols);
        return [i, fx(i * 1000 / fps, 1), r, c * fw, r * fh];
      })));
      out.push('');
      out.push('NOTES');
      out.push('steps(' + n + ') jumps the full sheet in ' + n + ' equal jumps - the keyframe must move exactly ' + W + ' px.');
      out.push('If the sheet has empty cells, pad the row so steps() does not expose them.');
      out.push('Alternate playback needs a second reversed sheet or a separate animation direction.');
      out.push('Use WebP or PNG-8; animated GIF would be ' + fx(n * fw * fh * 0.5 / 1024, 0) + ' KB and lose alpha edges.');
      out.push('Pause on hover with animation-play-state: paused, and respect prefers-reduced-motion.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 74. logo specification                                              */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-logo', group: GI, cat: 'image',
    name: 'Logo Construction Spec',
    desc: 'Set clear space, minimum sizes and SVG geometry for a wordmark.',
    fields: [
      { k: 'brand', l: 'Brand name', t: 'text', v: 'SplitCraft' },
      { k: 'mark', l: 'Mark type', t: 'select', v: 'wordmark', opts: ['wordmark', 'monogram', 'icon-lockup'] },
      { k: 'caps', l: 'Cap height (px)', t: 'number', v: 64 },
      { k: 'space', l: 'Clear space (x cap height)', t: 'number', v: 0.5 },
      { k: 'colour', l: 'Primary colour', t: 'text', v: '#111827' }
    ],
    run: (v) => {
      const brand = S(v.brand, 'SplitCraft');
      const mark = S(v.mark, 'wordmark');
      const cap = clamp(N(v.caps, 64), 4, 400);
      const space = clamp(N(v.space, 0.5), 0.1, 2);
      const colour = hex2rgb(S(v.colour, '#111827'));
      const textW = Math.round(brand.length * cap * 0.62);
      const clear = Math.round(cap * space);
      const w = textW + clear * 2, h = cap + clear * 2;
      const minDigital = Math.max(16, Math.round(cap * 0.28));
      const minPrint = Math.max(4, Math.round(cap * 0.09));
      const out = [];
      out.push('LOGO SPEC');
      out.push('Brand : ' + brand + ' (' + brand.length + ' characters), ' + mark);
      out.push('Cap   : ' + cap + ' px cap height, advance width about ' + textW + ' px');
      out.push('Space : ' + fx(space, 2) + 'x cap height = ' + clear + ' px clear space on all sides');
      out.push('Canvas: ' + w + ' x ' + h + ' px including clear space');
      out.push('Colour: ' + rgb2hex(colour[0], colour[1], colour[2]) + ' on white (' + fx(contrast(colour[0], colour[1], colour[2], 255, 255, 255), 2) + ':1)');
      out.push('');
      out.push('SVG');
      out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + escHtml(brand) + '">');
      out.push('<text x="' + clear + '" y="' + (clear + cap) + '" font-family="Inter, system-ui, sans-serif" font-weight="700" font-size="' + cap + '" letter-spacing="-0.02em" fill="' + rgb2hex(colour[0], colour[1], colour[2]) + '">' + escHtml(brand) + '</text>');
      out.push('</svg>');
      out.push('');
      out.push('MINIMUM SIZES');
      out.push(table(['context', 'height', 'rule'], [
        ['app icon', Math.round(cap * 0.5) + ' px', 'mark only, no wordmark'],
        ['favicon', 16 + ' px', 'monogram, 1-2 letters'],
        ['web header', Math.max(24, minDigital) + ' px', 'keep clear space'],
        ['print', minPrint + ' mm', 'cap height at least ' + minPrint + ' mm'],
        ['billboard', Math.round(cap * 12) + ' px', 'increase clear space to ' + fx(space * 1.5, 2) + 'x']
      ]));
      out.push('');
      out.push('VARIANTS');
      out.push('Primary: ' + rgb2hex(colour[0], colour[1], colour[2]) + ' on white. Reverse: white on ' + rgb2hex(colour[0], colour[1], colour[2]) + '.');
      out.push('Monochrome: 100% black and 100% white only, no greys.');
      out.push('Monogram: first letter at ' + Math.round(cap * 1.2) + ' px, same stroke weight as the wordmark.');
      out.push('');
      out.push('RULES');
      out.push('Never stretch, outline, add shadow, or rotate the mark.');
      out.push('Keep clear space free of text, images and page edges - ' + clear + ' px at this size.');
      out.push('Test at 16 px: if the wordmark is unreadable, switch to the monogram.');
      out.push('Contrast must stay above 3:1 against any background; add a container if it does not.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 75. poster print                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-poster-print', group: GI, cat: 'image',
    name: 'Poster Print Setup',
    desc: 'Size a poster with bleed, safe area and crop marks at print resolution.',
    fields: [
      { k: 'preset', l: 'Size', t: 'select', v: 'A2', opts: ['A3', 'A2', 'A1', 'A0', 'custom'] },
      { k: 'pw', l: 'Custom width (mm)', t: 'number', v: 420 },
      { k: 'ph', l: 'Custom height (mm)', t: 'number', v: 594 },
      { k: 'dpi', l: 'DPI', t: 'number', v: 150 },
      { k: 'bleed', l: 'Bleed (mm)', t: 'number', v: 3 },
      { k: 'safe', l: 'Safe margin (mm)', t: 'number', v: 10 },
      { k: 'view', l: 'Viewing distance (m)', t: 'number', v: 2 }
    ],
    run: (v) => {
      const presets = { A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
      const key = S(v.preset, 'A2');
      const p = key === 'custom' ? [clamp(N(v.pw, 420), 50, 5000), clamp(N(v.ph, 594), 50, 5000)] : (presets[key] || presets.A2);
      const dpi = clamp(N(v.dpi, 150), 30, 600);
      const bleed = clamp(N(v.bleed, 3), 0, 20);
      const safe = clamp(N(v.safe, 10), 0, 100);
      const view = clamp(N(v.view, 2), 0.2, 50);
      const fullW = p[0] + 2 * bleed, fullH = p[1] + 2 * bleed;
      const W = mm2px(fullW, dpi), H = mm2px(fullH, dpi);
      const reqPPI = 3438 / (view * 100 / 2.54);
      const actualPPI = safeDiv(p[0], fullW * 25.4, 0) / 25.4;
      const ppiAtSize = safeDiv(W, fullW / 25.4, 0);
      const out = [];
      out.push('POSTER PRINT SETUP');
      out.push('Trim   : ' + fx(p[0], 0) + ' x ' + fx(p[1], 0) + ' mm (' + fx(p[0] / 25.4, 1) + ' x ' + fx(p[1] / 25.4, 1) + ' in)');
      out.push('With bleed: ' + fx(fullW, 1) + ' x ' + fx(fullH, 1) + ' mm = ' + W + ' x ' + H + ' px at ' + fx(dpi, 0) + ' DPI');
      out.push('Safe area : ' + fx(p[0] - 2 * safe, 0) + ' x ' + fx(p[1] - 2 * safe, 0) + ' mm (' + safe + ' mm margin)');
      out.push('File size : about ' + fx(W * H * 3 / 1048576 * 0.28, 1) + ' MB flattened TIFF, ' + fx(W * H * 3 / 1048576 * 0.06, 1) + ' MB JPEG q85');
      out.push('Resolution: ' + fx(ppiAtSize, 0) + ' PPI at trim size; eye needs about ' + fx(reqPPI, 0) + ' PPI at ' + fx(view, 1) + ' m');
      out.push('Verdict   : ' + (ppiAtSize >= reqPPI ? 'sharp at the intended distance' : 'soft - view from ' + fx(view * reqPPI / Math.max(1, ppiAtSize), 1) + ' m or raise DPI'));
      out.push('');
      out.push('CROP MARKS');
      const markLen = Math.round(bleed * dpi / 25.4) + 20;
      out.push('Offset ' + fx(bleed, 1) + ' mm outside the trim box; length ' + markLen + ' px; 0.25 pt weight.');
      out.push('Trim box origin: (' + mm2px(bleed, dpi) + ', ' + mm2px(bleed, dpi) + ') px in the full canvas.');
      out.push('');
      out.push('COLOUR');
      out.push('Convert to CMYK for offset, keep sRGB for inkjet or a digital press that accepts RGB.');
      out.push('Total ink limit 300%; rich black 60/50/40/100 for large dark areas.');
      out.push('');
      out.push('SCALE FROM A SMALLER MASTER');
      out.push('An A4 design at 300 DPI scales to A2 at ' + fx(300 * 210 / 420, 0) + ' DPI before any resampling - ' + (300 * 0.5 >= reqPPI ? 'usable.' : 'below the eye limit, re-export from vectors.'));
      out.push('Always request a proof strip at 100% for colour and a scaled proof for layout.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 76. shape collage                                                   */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-shape-collage', group: GI, cat: 'image',
    name: 'Shape Collage Builder',
    desc: 'Fill a circle, heart or letter silhouette with a photo grid.',
    fields: [
      { k: 'shape', l: 'Silhouette', t: 'select', v: 'heart', opts: ['circle', 'heart', 'hexagon', 'letter'] },
      { k: 'letter', l: 'Letter (if letter)', t: 'text', v: 'S' },
      { k: 'w', l: 'Canvas width (px)', t: 'number', v: 2000 },
      { k: 'h', l: 'Canvas height (px)', t: 'number', v: 2000 },
      { k: 'n', l: 'Photos', t: 'number', v: 25 },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 8 }
    ],
    run: (v) => {
      const shape = S(v.shape, 'heart');
      const letter = S(v.letter, 'S').slice(0, 1).toUpperCase();
      const W = Math.max(100, Math.round(N(v.w, 2000)));
      const H = Math.max(100, Math.round(N(v.h, 2000)));
      const n = clamp(Math.round(N(v.n, 25)), 1, 400);
      const gap = clamp(Math.round(N(v.gap, 8)), 0, 40);
      const cols = Math.ceil(Math.sqrt(n));
      const rows = Math.ceil(n / cols);
      const cw = (W - gap * (cols - 1)) / cols, ch = (H - gap * (rows - 1)) / rows;
      let inside = 0;
      for (let i = 0; i < n; i++) {
        const c = i % cols, r = Math.floor(i / cols);
        const x = (c + 0.5) / cols * 2 - 1, y = (r + 0.5) / rows * 2 - 1;
        if (shape === 'circle') { if (x * x + y * y <= 0.92) inside++; }
        else if (shape === 'heart') { const yy = -y; if (Math.pow(x * x + yy * yy - 1, 3) - x * x * yy * yy * yy <= 0) inside++; }
        else if (shape === 'hexagon') { if (Math.abs(x) <= 0.92 && Math.abs(y) <= 0.8 && Math.abs(x) + Math.abs(y) * 0.577 <= 0.92) inside++; }
        else { inside += (Math.abs(x) < 0.7 && Math.abs(y) < 0.85) ? 1 : 0; }
      }
      const coverage = safeDiv(inside, n, 0);
      const out = [];
      out.push('SHAPE COLLAGE');
      out.push('Shape  : ' + (shape === 'letter' ? 'letter "' + letter + '"' : shape) + ' on ' + W + ' x ' + H + ' px');
      out.push('Grid   : ' + cols + ' x ' + rows + ' = ' + cols * rows + ' cells, ' + n + ' photos used');
      out.push('Cell   : ' + fx(cw, 1) + ' x ' + fx(ch, 1) + ' px, gap ' + gap + ' px');
      out.push('Inside : ' + inside + ' cells fall inside the silhouette (' + fx(coverage * 100, 0) + '%); the rest are masked out');
      out.push('Photos : use ' + inside + ' distinct images for a full fill, or ' + Math.max(1, Math.round(inside / 2)) + ' with repeats');
      out.push('');
      out.push('SVG MASK');
      if (shape === 'circle') {
        out.push('<clipPath id="shape"><circle cx="' + W / 2 + '" cy="' + H / 2 + '" r="' + Math.round(Math.min(W, H) * 0.48) + '"/></clipPath>');
      } else if (shape === 'heart') {
        out.push('<clipPath id="shape"><path d="M' + (W / 2) + ',' + Math.round(H * 0.86) + ' C' + Math.round(W * 0.05) + ',' + Math.round(H * 0.55) + ' ' + Math.round(W * 0.1) + ',' + Math.round(H * 0.18) + ' ' + Math.round(W * 0.3) + ',' + Math.round(H * 0.18) + ' C' + Math.round(W * 0.42) + ',' + Math.round(H * 0.18) + ' ' + (W / 2) + ',' + Math.round(H * 0.3) + ' ' + (W / 2) + ',' + Math.round(H * 0.38) + ' C' + (W / 2) + ',' + Math.round(H * 0.3) + ' ' + Math.round(W * 0.58) + ',' + Math.round(H * 0.18) + ' ' + Math.round(W * 0.7) + ',' + Math.round(H * 0.18) + ' C' + Math.round(W * 0.9) + ',' + Math.round(H * 0.18) + ' ' + Math.round(W * 0.95) + ',' + Math.round(H * 0.55) + ' ' + (W / 2) + ',' + Math.round(H * 0.86) + ' Z"/></clipPath>');
      } else if (shape === 'hexagon') {
        const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.48;
        const pts = [];
        for (let i = 0; i < 6; i++) {
          const a = Math.PI / 6 + i * Math.PI / 3;
          pts.push(Math.round(cx + R * Math.cos(a)) + ',' + Math.round(cy + R * Math.sin(a)));
        }
        out.push('<clipPath id="shape"><polygon points="' + pts.join(' ') + '"/></clipPath>');
      } else {
        out.push('<clipPath id="shape"><text x="50%" y="50%" dy=".35em" text-anchor="middle" font-family="Inter, sans-serif" font-weight="900" font-size="' + Math.round(H * 0.95) + '">' + letter + '</text></clipPath>');
      }
      out.push('');
      out.push('HTML');
      out.push('<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><g clip-path="url(#shape)">');
      out.push('  <!-- ' + inside + ' <image> tiles of ' + fx(cw, 0) + ' x ' + fx(ch, 0) + ' px -->');
      out.push('</g></svg>');
      out.push('');
      out.push('EXPORT');
      out.push('Transparent PNG at ' + W + ' x ' + H + ' px, ' + fx(W * H / 1e6, 1) + ' MP; white-background JPEG for sharing.');
      out.push('Tile resolution: each photo needs at least ' + Math.round(cw * 1.5) + ' px on the short edge for a crisp print.');
      out.push('Print at 300 DPI: ' + fx(px2mm(W, 300) / 10, 1) + ' x ' + fx(px2mm(H, 300) / 10, 1) + ' cm.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 77. batch processing                                                */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-batch', group: GI, cat: 'image',
    name: 'Batch Job Estimator',
    desc: 'Estimate throughput, output naming and storage for a batch run.',
    fields: [
      { k: 'n', l: 'Files', t: 'number', v: 500 },
      { k: 'mp', l: 'Average megapixels', t: 'number', v: 12 },
      { k: 'steps', l: 'Steps per file', t: 'textarea', v: 'resize, watermark, compress, rename' },
      { k: 'sec', l: 'Seconds per megapixel', t: 'number', v: 0.35 },
      { k: 'workers', l: 'Parallel workers', t: 'number', v: 4 },
      { k: 'mb', l: 'Average output size (MB)', t: 'number', v: 1.8 },
      { k: 'prefix', l: 'Output prefix', t: 'text', v: 'web' }
    ],
    run: (v) => {
      const n = clamp(Math.round(N(v.n, 500)), 1, 1000000);
      const mp = clamp(N(v.mp, 12), 0.01, 500);
      const steps = itemsList(S(v.steps, 'resize, watermark, compress, rename'));
      const perMP = clamp(N(v.sec, 0.35), 0.001, 60);
      const workers = clamp(Math.round(N(v.workers, 4)), 1, 64);
      const mb = clamp(N(v.mb, 1.8), 0.001, 500);
      const prefix = S(v.prefix, 'web');
      const stepList = steps.length ? steps : ['process'];
      const perFile = mp * perMP * Math.max(1, stepList.length / 2);
      const totalSec = perFile * n / workers;
      const out = [];
      out.push('BATCH JOB ESTIMATE');
      out.push('Input  : ' + n.toLocaleString('en-IN') + ' files at ' + fx(mp, 1) + ' MP (' + fx(n * mp / 1000, 1) + ' gigapixels total)');
      out.push('Steps  : ' + stepList.join(' -> '));
      out.push('Timing : ' + fx(perFile, 2) + ' s per file per worker -> ' + fx(totalSec / 60, 1) + ' min with ' + workers + ' worker(s)');
      out.push('Output : about ' + fx(n * mb / 1024, 1) + ' GB + ' + fx(n * mb * 1.1 / 1024, 1) + ' GB scratch space');
      out.push('');
      out.push('STEP PLAN');
      out.push(table(['step', 'action', 'share of time'], stepList.map((s, i) => [i + 1, s, fx(1 / stepList.length * 100, 0) + '%'])));
      out.push('');
      out.push('NAMING');
      out.push('Pattern: ' + prefix + '-{index:04d}-{slug}.jpg');
      out.push('Examples: ' + prefix + '-0001-hero.jpg, ' + prefix + '-0002-detail.jpg');
      out.push('Keep the original name in the EXIF description so files stay traceable.');
      out.push('');
      out.push('THROUGHPUT');
      out.push(table(['workers', 'time', 'note'], [1, 2, 4, 8].map((w2) => [w2, fx(perFile * n / w2 / 60, 1) + ' min', w2 > 4 && mp > 20 ? 'memory bound' : 'linear scaling'])));
      out.push('');
      out.push('SAFETY');
      out.push('Dry run on ' + Math.min(10, n) + ' files, verify dimensions, naming and colour before the full run.');
      out.push('Write to a new folder; never overwrite originals in place.');
      out.push('Log every file with input size, output size and status so failures can be retried.');
      out.push('Check for colour-profile stripping: batch tools often drop ICC data unless told otherwise.');
      out.push('Resume support matters at ' + n.toLocaleString('en-IN') + ' files; a crash without a log costs the whole run.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 78. seal / stamp                                                    */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-image-seal', group: GI, cat: 'image',
    name: 'Seal & Stamp Builder',
    desc: 'Lay out a round or oval seal with arc text and exact print geometry.',
    fields: [
      { k: 'org', l: 'Organisation', t: 'text', v: 'SplitCraft Studio' },
      { k: 'sub', l: 'Subtitle', t: 'text', v: 'Approved' },
      { k: 'shape', l: 'Shape', t: 'select', v: 'round', opts: ['round', 'oval', 'rect'] },
      { k: 'size', l: 'Diameter / width (mm)', t: 'number', v: 40 },
      { k: 'dpi', l: 'DPI', t: 'number', v: 600 },
      { k: 'ink', l: 'Ink colour', t: 'text', v: '#1D4ED8' },
      { k: 'stars', l: 'Stars', t: 'number', v: 2 }
    ],
    run: (v) => {
      const org = S(v.org, 'SplitCraft Studio');
      const sub = S(v.sub, 'Approved');
      const shape = S(v.shape, 'round');
      const sizeMM = clamp(N(v.size, 40), 10, 200);
      const dpi = clamp(N(v.dpi, 600), 150, 2400);
      const ink = hex2rgb(S(v.ink, '#1D4ED8'));
      const stars = clamp(Math.round(N(v.stars, 2)), 0, 8);
      const size = mm2px(sizeMM, dpi);
      const W = shape === 'oval' ? size : size;
      const H = shape === 'oval' ? Math.round(size * 0.66) : shape === 'rect' ? Math.round(size * 0.55) : size;
      const cx = W / 2, cy = H / 2;
      const outer = Math.min(W, H) / 2 - Math.round(size * 0.02);
      const ring = Math.round(outer * 0.94);
      const inner = Math.round(ring * 0.72);
      const chars = org.toUpperCase().split('');
      const arcRadius = Math.round((ring + inner) / 2);
      const span = 220;
      const stepA = chars.length > 1 ? span / chars.length : 0;
      const ang0 = -90 - span / 2;
      const rows = chars.slice(0, 10).map((ch, i) => {
        const a = (ang0 + stepA * (i + 0.5)) * Math.PI / 180;
        return [ch === ' ' ? '(space)' : ch, Math.round(cx + arcRadius * Math.cos(a)), Math.round(cy + arcRadius * Math.sin(a)), fx(ang0 + stepA * (i + 0.5) + 90, 1)];
      });
      const out = [];
      out.push('SEAL / STAMP');
      out.push('Shape  : ' + shape + ', ' + fx(sizeMM, 1) + ' mm -> ' + W + ' x ' + H + ' px at ' + fx(dpi, 0) + ' DPI');
      out.push('Rings  : outer ' + Math.round(outer) + ' px radius, text ring ' + arcRadius + ' px, inner ' + inner + ' px');
      out.push('Ring weight: ' + Math.max(2, Math.round(outer * 0.035)) + ' px outer, ' + Math.max(1, Math.round(outer * 0.012)) + ' px inner');
      out.push('Text   : "' + org + '" on a ' + span + ' deg arc, ' + fx(stepA, 2) + ' deg per character, ' + Math.round(outer * 0.11) + ' px size');
      out.push('Subtitle: "' + sub + '" centred at ' + Math.round(cy + inner * 0.28) + ' px');
      out.push('Ink    : ' + rgb2hex(ink[0], ink[1], ink[2]) + ' at 88% opacity');
      out.push('');
      out.push('CHARACTER POSITIONS (first 10)');
      out.push(table(['char', 'x', 'y', 'rotate'], rows));
      out.push('');
      out.push('SVG');
      out.push('<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" font-family="Inter, serif">');
      out.push('<g fill="none" stroke="' + rgb2hex(ink[0], ink[1], ink[2]) + '" stroke-width="' + Math.max(2, Math.round(outer * 0.035)) + '">');
      out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.round(outer) + '"/>');
      out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + inner + '"/>');
      out.push('</g>');
      out.push('<path id="arcTop" d="M ' + Math.round(cx - arcRadius) + ',' + cy + ' A ' + arcRadius + ',' + arcRadius + ' 0 0 1 ' + Math.round(cx + arcRadius) + ',' + cy + '" fill="none"/>');
      out.push('<text font-size="' + Math.round(outer * 0.11) + '" fill="' + rgb2hex(ink[0], ink[1], ink[2]) + '" font-weight="600"><textPath href="#arcTop" startOffset="50%" text-anchor="middle">' + escHtml(org.toUpperCase()) + '</textPath></text>');
      out.push('<text x="' + cx + '" y="' + Math.round(cy + inner * 0.28) + '" font-size="' + Math.round(outer * 0.1) + '" fill="' + rgb2hex(ink[0], ink[1], ink[2]) + '" text-anchor="middle">' + escHtml(sub) + '</text>');
      out.push('</svg>');
      out.push('');
      out.push('STARS');
      out.push(stars > 0 ? stars + ' star(s) placed on the horizontal axis at the inner ring edge.' : 'No stars selected.');
      out.push('');
      out.push('PRINT');
      out.push('Export PNG with transparent background at ' + W + ' x ' + H + ' px; physical size stays ' + fx(sizeMM, 1) + ' mm.');
      out.push('Rubber-stamp look: add 3% rotation and 6% opacity variance, and break the ink with 2% noise.');
      out.push('At ' + fx(dpi, 0) + ' DPI a ' + fx(sizeMM, 1) + ' mm seal needs this exact pixel size to print at true scale.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* 79. chemistry: periodic table quiz round                            */
  /* ------------------------------------------------------------------ */
  const ELEMENTS = [
    ['H', 'Hydrogen', 1, 'nonmetal', 1, 1, 1.008, 'gas'],
    ['He', 'Helium', 2, 'noble gas', 18, 1, 4.0026, 'gas'],
    ['Li', 'Lithium', 3, 'alkali metal', 1, 2, 6.94, 'solid'],
    ['Be', 'Beryllium', 4, 'alkaline earth', 2, 2, 9.0122, 'solid'],
    ['B', 'Boron', 5, 'metalloid', 13, 2, 10.81, 'solid'],
    ['C', 'Carbon', 6, 'nonmetal', 14, 2, 12.011, 'solid'],
    ['N', 'Nitrogen', 7, 'nonmetal', 15, 2, 14.007, 'gas'],
    ['O', 'Oxygen', 8, 'nonmetal', 16, 2, 15.999, 'gas'],
    ['F', 'Fluorine', 9, 'halogen', 17, 2, 18.998, 'gas'],
    ['Ne', 'Neon', 10, 'noble gas', 18, 2, 20.18, 'gas'],
    ['Na', 'Sodium', 11, 'alkali metal', 1, 3, 22.99, 'solid'],
    ['Mg', 'Magnesium', 12, 'alkaline earth', 2, 3, 24.305, 'solid'],
    ['Al', 'Aluminium', 13, 'post-transition metal', 13, 3, 26.982, 'solid'],
    ['Si', 'Silicon', 14, 'metalloid', 14, 3, 28.085, 'solid'],
    ['P', 'Phosphorus', 15, 'nonmetal', 15, 3, 30.974, 'solid'],
    ['S', 'Sulfur', 16, 'nonmetal', 16, 3, 32.06, 'solid'],
    ['Cl', 'Chlorine', 17, 'halogen', 17, 3, 35.45, 'gas'],
    ['Ar', 'Argon', 18, 'noble gas', 18, 3, 39.948, 'gas'],
    ['K', 'Potassium', 19, 'alkali metal', 1, 4, 39.098, 'solid'],
    ['Ca', 'Calcium', 20, 'alkaline earth', 2, 4, 40.078, 'solid'],
    ['Sc', 'Scandium', 21, 'transition metal', 3, 4, 44.956, 'solid'],
    ['Ti', 'Titanium', 22, 'transition metal', 4, 4, 47.867, 'solid'],
    ['V', 'Vanadium', 23, 'transition metal', 5, 4, 50.942, 'solid'],
    ['Cr', 'Chromium', 24, 'transition metal', 6, 4, 51.996, 'solid'],
    ['Mn', 'Manganese', 25, 'transition metal', 7, 4, 54.938, 'solid'],
    ['Fe', 'Iron', 26, 'transition metal', 8, 4, 55.845, 'solid'],
    ['Co', 'Cobalt', 27, 'transition metal', 9, 4, 58.933, 'solid'],
    ['Ni', 'Nickel', 28, 'transition metal', 10, 4, 58.693, 'solid'],
    ['Cu', 'Copper', 29, 'transition metal', 11, 4, 63.546, 'solid'],
    ['Zn', 'Zinc', 30, 'transition metal', 12, 4, 65.38, 'solid'],
    ['Ga', 'Gallium', 31, 'post-transition metal', 13, 4, 69.723, 'solid'],
    ['Ge', 'Germanium', 32, 'metalloid', 14, 4, 72.63, 'solid'],
    ['As', 'Arsenic', 33, 'metalloid', 15, 4, 74.922, 'solid'],
    ['Se', 'Selenium', 34, 'nonmetal', 16, 4, 78.971, 'solid'],
    ['Br', 'Bromine', 35, 'halogen', 17, 4, 79.904, 'liquid'],
    ['Kr', 'Krypton', 36, 'noble gas', 18, 4, 83.798, 'gas'],
    ['Rb', 'Rubidium', 37, 'alkali metal', 1, 5, 85.468, 'solid'],
    ['Sr', 'Strontium', 38, 'alkaline earth', 2, 5, 87.62, 'solid'],
    ['Y', 'Yttrium', 39, 'transition metal', 3, 5, 88.906, 'solid'],
    ['Zr', 'Zirconium', 40, 'transition metal', 4, 5, 91.224, 'solid'],
    ['Nb', 'Niobium', 41, 'transition metal', 5, 5, 92.906, 'solid'],
    ['Mo', 'Molybdenum', 42, 'transition metal', 6, 5, 95.95, 'solid'],
    ['Tc', 'Technetium', 43, 'transition metal', 7, 5, 98, 'solid'],
    ['Ru', 'Ruthenium', 44, 'transition metal', 8, 5, 101.07, 'solid'],
    ['Rh', 'Rhodium', 45, 'transition metal', 9, 5, 102.906, 'solid'],
    ['Pd', 'Palladium', 46, 'transition metal', 10, 5, 106.42, 'solid'],
    ['Ag', 'Silver', 47, 'transition metal', 11, 5, 107.868, 'solid'],
    ['Cd', 'Cadmium', 48, 'transition metal', 12, 5, 112.414, 'solid'],
    ['In', 'Indium', 49, 'post-transition metal', 13, 5, 114.818, 'solid'],
    ['Sn', 'Tin', 50, 'post-transition metal', 14, 5, 118.71, 'solid'],
    ['Sb', 'Antimony', 51, 'metalloid', 15, 5, 121.76, 'solid'],
    ['Te', 'Tellurium', 52, 'metalloid', 16, 5, 127.6, 'solid'],
    ['I', 'Iodine', 53, 'halogen', 17, 5, 126.904, 'solid'],
    ['Xe', 'Xenon', 54, 'noble gas', 18, 5, 131.293, 'gas'],
    ['Cs', 'Caesium', 55, 'alkali metal', 1, 6, 132.905, 'solid'],
    ['Ba', 'Barium', 56, 'alkaline earth', 2, 6, 137.327, 'solid'],
    ['La', 'Lanthanum', 57, 'lanthanide', 3, 6, 138.905, 'solid'],
    ['Ce', 'Cerium', 58, 'lanthanide', 3, 6, 140.116, 'solid'],
    ['Nd', 'Neodymium', 60, 'lanthanide', 3, 6, 144.242, 'solid'],
    ['Eu', 'Europium', 63, 'lanthanide', 3, 6, 151.964, 'solid'],
    ['Gd', 'Gadolinium', 64, 'lanthanide', 3, 6, 157.25, 'solid'],
    ['Hf', 'Hafnium', 72, 'transition metal', 4, 6, 178.49, 'solid'],
    ['Ta', 'Tantalum', 73, 'transition metal', 5, 6, 180.948, 'solid'],
    ['W', 'Tungsten', 74, 'transition metal', 6, 6, 183.84, 'solid'],
    ['Re', 'Rhenium', 75, 'transition metal', 7, 6, 186.207, 'solid'],
    ['Os', 'Osmium', 76, 'transition metal', 8, 6, 190.23, 'solid'],
    ['Ir', 'Iridium', 77, 'transition metal', 9, 6, 192.217, 'solid'],
    ['Pt', 'Platinum', 78, 'transition metal', 10, 6, 195.084, 'solid'],
    ['Au', 'Gold', 79, 'transition metal', 11, 6, 196.967, 'solid'],
    ['Hg', 'Mercury', 80, 'transition metal', 12, 6, 200.592, 'liquid'],
    ['Tl', 'Thallium', 81, 'post-transition metal', 13, 6, 204.38, 'solid'],
    ['Pb', 'Lead', 82, 'post-transition metal', 14, 6, 207.2, 'solid'],
    ['Bi', 'Bismuth', 83, 'post-transition metal', 15, 6, 208.98, 'solid'],
    ['Po', 'Polonium', 84, 'post-transition metal', 16, 6, 209, 'solid'],
    ['At', 'Astatine', 85, 'halogen', 17, 6, 210, 'solid'],
    ['Rn', 'Radon', 86, 'noble gas', 18, 6, 222, 'gas'],
    ['Fr', 'Francium', 87, 'alkali metal', 1, 7, 223, 'solid'],
    ['Ra', 'Radium', 88, 'alkaline earth', 2, 7, 226, 'solid'],
    ['Ac', 'Actinium', 89, 'actinide', 3, 7, 227, 'solid'],
    ['Th', 'Thorium', 90, 'actinide', 3, 7, 232.038, 'solid'],
    ['U', 'Uranium', 92, 'actinide', 3, 7, 238.029, 'solid']
  ].map((r) => ({ sym: r[0], name: r[1], z: r[2], cat: r[3], group: r[4], period: r[5], mass: r[6], state: r[7] }));

  add({
    id: 'b18-qt-chemistry-element-quiz', group: GC, cat: 'chemistry',
    name: 'Periodic Table Quiz Round',
    desc: 'Generate a reproducible element quiz round with four options and an answer key.',
    fields: [
      { k: 'level', l: 'Level', t: 'select', v: 'school', opts: ['starter', 'school', 'advanced'] },
      { k: 'count', l: 'Questions', t: 'number', v: 8 },
      { k: 'focus', l: 'Focus', t: 'select', v: 'all', opts: ['all', 'metals', 'nonmetals', 'transition', 'noble', 'alkali'] },
      { k: 'seed', l: 'Seed', t: 'number', v: 5018 },
      { k: 'key', l: 'Show answer key', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const level = S(v.level, 'school');
      const count = clamp(Math.round(N(v.count, 8)), 3, 12);
      const focus = S(v.focus, 'all');
      const seed = Math.round(N(v.seed, 5018));
      const showKey = S(v.key, 'yes') === 'yes';
      const rand = rng(seed);
      const shuffle = (arr) => {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          const t = a[i];
          a[i] = a[j];
          a[j] = t;
        }
        return a;
      };
      let pool = ELEMENTS.slice();
      if (level === 'starter') pool = pool.filter((e) => e.z <= 20);
      if (focus === 'metals') pool = pool.filter((e) => e.cat.indexOf('metal') >= 0);
      else if (focus === 'nonmetals') pool = pool.filter((e) => e.cat === 'nonmetal' || e.cat === 'halogen' || e.cat === 'noble gas');
      else if (focus === 'transition') pool = pool.filter((e) => e.cat === 'transition metal');
      else if (focus === 'noble') pool = pool.filter((e) => e.cat === 'noble gas');
      else if (focus === 'alkali') pool = pool.filter((e) => e.cat === 'alkali metal');
      if (pool.length < 8) pool = ELEMENTS.slice();
      const picks = shuffle(pool).slice(0, count);
      const out = [];
      out.push('PERIODIC TABLE QUIZ');
      out.push('Level  : ' + level + ', focus ' + focus + ', ' + picks.length + ' questions, seed ' + seed);
      out.push('Format : four options per question, one correct. 1 point each; 70% is a pass.');
      out.push('Source : real element data - symbol, atomic number, group, period, category, state.');
      out.push('');
      const answers = [];
      picks.forEach((el, idx) => {
        const type = (idx + (level === 'advanced' ? 1 : 0)) % 4;
        let q = '';
        let correct = '';
        let opts = [];
        const others = shuffle(ELEMENTS.filter((e) => e.name !== el.name && e.sym !== el.sym));
        if (type === 0) {
          q = 'Which element has the symbol ' + el.sym + '?';
          correct = el.name;
          opts = [el.name].concat(others.slice(0, 3).map((e) => e.name));
        } else if (type === 1) {
          q = 'What is the chemical symbol for ' + el.name + '?';
          correct = el.sym;
          opts = [el.sym].concat(others.slice(0, 3).map((e) => e.sym));
        } else if (type === 2) {
          q = 'Which symbol belongs to the element with atomic number ' + el.z + '?';
          correct = el.sym;
          opts = [el.sym].concat(others.slice(0, 3).map((e) => e.sym));
        } else {
          q = 'Which of these elements is a ' + el.cat + '?';
          correct = el.name;
          const diff = shuffle(ELEMENTS.filter((e) => e.cat !== el.cat));
          opts = [el.name].concat(diff.slice(0, 3).map((e) => e.name));
        }
        opts = opts.filter((x, i, a) => a.indexOf(x) === i).slice(0, 4);
        let fill = 0;
        while (opts.length < 4) {
          const cand = type === 1 || type === 2 ? others[fill].sym : others[fill].name;
          fill++;
          if (opts.indexOf(cand) < 0) opts.push(cand);
          if (fill > 200) break;
        }
        const mixed = shuffle(opts);
        const letters = ['a', 'b', 'c', 'd'];
        out.push((idx + 1) + '. ' + q);
        out.push('   ' + mixed.map((o, i) => '(' + letters[i] + ') ' + o).join('   '));
        out.push('');
        answers.push({ n: idx + 1, letter: letters[mixed.indexOf(correct)], correct: correct, el: el });
      });
      out.push('SCORE SHEET');
      out.push(table(['question', 'points', 'answer'], answers.map((a) => [a.n, 1, '___'])));
      out.push('Total available: ' + answers.length + ' points. Pass mark: ' + Math.ceil(answers.length * 0.7) + ' of ' + answers.length + '.');
      if (showKey) {
        out.push('');
        out.push('ANSWER KEY');
        out.push(table(['#', 'option', 'answer', 'element data'], answers.map((a) => [
          a.n, a.letter, a.correct,
          a.el.sym + ' Z=' + a.el.z + ', ' + a.el.cat + ', period ' + a.el.period + ', group ' + a.el.group + ', ' + fx(a.el.mass, 3) + ' u, ' + a.el.state
        ])));
      } else {
        out.push('');
        out.push('ANSWER KEY HIDDEN');
        out.push('Switch "Show answer key" to yes to print the answers, or keep the round as a handout.');
      }
      out.push('');
      out.push('HOW TO RUN THE ROUND');
      out.push('1. Read each question aloud once, then give 15 seconds; allow 30 seconds for category questions.');
      out.push('2. Collect answers on the score sheet, then swap papers for marking.');
      out.push('3. Same seed reproduces this exact round; change it for a fresh set.');
      out.push('4. Time: about ' + Math.round(answers.length * 0.75) + ' minutes plus marking.');
      return out.join('\n');
    }
  });
})();
