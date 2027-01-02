(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B18_HELPERS;
  const add = window.B18_ADD;
  const GP = 'PDF Studio Specs & Helpers (B18)';
  const GO = 'Hardware & Office Checks (B18)';
  // add({ id: 'b18-qt-pdf-<slug>', group: GP, cat: 'pdf', ... });
  // add({ id: 'b18-qt-office-<slug>', group: GO, cat: 'text', ... });

  /* ------------------------------------------------------------------ */
  /* shared toolkit                                                      */
  /* ------------------------------------------------------------------ */
  const R = 56;
  const rule = (ch) => (ch || '-').repeat(R);
  const nf = (x, d = 2) => {
    const n = Number(x);
    if (!Number.isFinite(n)) return 'n/a';
    const a = Math.abs(n);
    if (a !== 0 && (a >= 1e7 || a < 1e-4)) return n.toExponential(3);
    return String(Number(n.toFixed(d)));
  };
  const nn = (v, d = 0) => {
    const n = num(v, d);
    return Number.isFinite(n) ? n : d;
  };
  const iv = (v, d = 0) => Math.round(nn(v, d));
  const tt = (s, d = '') => {
    const t = String(s == null ? '' : s).trim();
    return t.length ? t : d;
  };
  const on = (v) => /^(1|y|yes|true|on|full)$/i.test(tt(v));
  const clampInt = (v, lo, hi, d) => {
    const n = Math.round(nn(v, d));
    return Math.max(lo, Math.min(hi, n));
  };
  const padR = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : t + ' '.repeat(n - t.length);
  };
  const padL = (s, n) => {
    const t = String(s);
    return t.length >= n ? t : ' '.repeat(n - t.length) + t;
  };
  const label = (k, val, w = 30) => padR(k, w) + ': ' + val;
  const pct = (x, d = 1) => {
    const n = Number(x);
    return Number.isFinite(n) ? nf(n * 100, d) + '%' : 'n/a';
  };
  const bytes = (b) => {
    const n = Number(b);
    if (!Number.isFinite(n) || n < 0) return 'n/a';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    let x = n;
    let i = 0;
    while (x >= 1024 && i < u.length - 1) {
      x /= 1024;
      i += 1;
    }
    return nf(x, x < 10 ? 2 : 1) + ' ' + u[i];
  };
  const PT_PER_IN = 72;
  const mmPt = (mm) => (Number(mm) * 72) / 25.4;
  const ptMm = (pt) => (Number(pt) * 25.4) / 72;
  const PAPER = {
    A3: [297, 420],
    A4: [210, 297],
    A5: [148, 210],
    A6: [105, 148],
    Letter: [215.9, 279.4],
    Legal: [215.9, 355.6],
    Tabloid: [279.4, 431.8],
    SRA3: [320, 450]
  };
  const paper = (key) => PAPER[tt(key, 'A4')] || PAPER.A4;
  const lines = (s) => {
    const raw = linesList(String(s == null ? '' : s));
    const arr = Array.isArray(raw) ? raw : [];
    return arr.map((x) => String(x).trim()).filter((x) => x.length > 0);
  };
  const list = (s) => itemsList(String(s == null ? '' : s)).map((x) => String(x).trim()).filter(Boolean);
  const nums = (s) => {
    const direct = numList(String(s == null ? '' : s));
    const arr = Array.isArray(direct) ? direct.filter((x) => Number.isFinite(x)) : [];
    if (arr.length) return arr;
    const cleaned = String(s == null ? '' : s).replace(/[^0-9eE+.\-]+/g, ' ').trim();
    if (!cleaned.length) return [];
    return cleaned.split(/\s+/).map((x) => Number(x)).filter((x) => Number.isFinite(x));
  };
  const cells = (line) => String(line == null ? '' : line).split(/[,;\t]+/).map((x) => x.trim());
  const wrap = (s, width) => {
    const w = Math.max(4, Math.round(width));
    const words = String(s == null ? '' : s).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const out = [];
    let cur = '';
    words.forEach((word) => {
      if (!cur.length) {
        cur = word;
        return;
      }
      if (cur.length + 1 + word.length <= w) cur += ' ' + word;
      else {
        out.push(cur);
        cur = word;
      }
    });
    if (cur.length) out.push(cur);
    return out.length ? out : [''];
  };
  const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  const roman = (n) => {
    let x = clamp(Math.round(Number(n) || 1), 1, 3999);
    let s = '';
    ROMAN.forEach((pair) => {
      while (x >= pair[0]) {
        s += pair[1];
        x -= pair[0];
      }
    });
    return s;
  };
  const alphaNum = (n) => {
    let x = Math.max(1, Math.round(Number(n) || 1));
    let s = '';
    while (x > 0) {
      const m = (x - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      x = Math.floor((x - 1) / 26);
    }
    return s;
  };
  const parseRange = (spec, max) => {
    const out = [];
    String(spec == null ? '' : spec).split(/[,\s]+/).filter(Boolean).forEach((part) => {
      const m = part.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        const a = parseInt(m[1], 10);
        const b = parseInt(m[2], 10);
        for (let i = Math.min(a, b); i <= Math.max(a, b); i += 1) {
          if (i >= 1 && (!max || i <= max)) out.push(i);
        }
      } else if (/^\d+$/.test(part)) {
        const n = parseInt(part, 10);
        if (n >= 1 && (!max || n <= max)) out.push(n);
      }
    });
    return out;
  };
  const uniq = (arr) => arr.filter((x, i) => arr.indexOf(x) === i);
  const hex = (n) => {
    const x = Math.round(clamp(Number(n) || 0, 0, 255));
    return (x < 16 ? '0' : '') + x.toString(16).toUpperCase();
  };
  const relLum = (r, g, b) => {
    const chan = (c) => {
      const s = clamp(Number(c) || 0, 0, 255) / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
  };
  const contrast = (l1, l2) => {
    const a = Math.max(l1, l2);
    const b = Math.min(l1, l2);
    return (a + 0.05) / (b + 0.05);
  };

  /* ------------------------------------------------------------------ */
  /* pdf tools                                                           */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-pdf-compress',
    group: GP,
    cat: 'pdf',
    name: 'PDF Compression Planner',
    desc: 'Models the file size at screen, ebook and press image settings, then writes the Ghostscript command for the preset that reaches your target.',
    fields: [
      { k: 'pages', l: 'Pages in the document', t: 'number', v: 24 },
      { k: 'size', l: 'Current size (MB)', t: 'number', v: 18 },
      { k: 'dpi', l: 'Current image resolution (dpi)', t: 'number', v: 300 },
      { k: 'imgs', l: 'Average images per page', t: 'number', v: 2 },
      { k: 'text', l: 'Mostly text?', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'target', l: 'Target size (MB, 0 to skip)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 50000, 24);
      const size = Math.max(0.1, nn(v.size, 18));
      const dpi = Math.max(72, nn(v.dpi, 300));
      const imgs = Math.max(0, nn(v.imgs, 2));
      const target = Math.max(0, nn(v.target, 0));
      const perPageKB = on(v.text) ? 30 : 10;
      const totalKB = size * 1024;
      const textKB = Math.min(totalKB * 0.92, pages * perPageKB);
      const imgKB = Math.max(0, totalKB - textKB);
      const out = [];
      out.push('PDF COMPRESSION PLANNER');
      out.push(rule('='));
      out.push(label('Pages', String(pages)));
      out.push(label('Current size', nf(size, 2) + ' MB'));
      out.push(label('Text, fonts and structure', bytes(textKB * 1024) + ' (' + pct(safeDiv(textKB, totalKB), 0) + ')'));
      out.push(label('Image payload', bytes(imgKB * 1024) + ' (' + pct(safeDiv(imgKB, totalKB), 0) + ')'));
      out.push(label('Images in play', nf(pages * imgs, 0) + ' at up to ' + nf(dpi, 0) + ' dpi'));
      out.push('');
      out.push(padR('PRESET', 10) + padR('RESAMPLE', 11) + padR('QUALITY', 9) + padR('ESTIMATE', 12) + 'CHANGE');
      const presets = [
        { k: 'screen', d: 72, q: 0.34, qq: 'low', gs: '/screen' },
        { k: 'ebook', d: 150, q: 0.55, qq: 'medium', gs: '/ebook' },
        { k: 'press', d: 300, q: 0.86, qq: 'high', gs: '/prepress' }
      ];
      const rows = presets.map((p) => {
        const scale = Math.pow(Math.min(p.d, dpi) / dpi, 2);
        const estKB = textKB + imgKB * clamp(scale * (p.q / 0.86), 0.04, 1.5);
        return { p, est: estKB / 1024 };
      });
      rows.forEach((r) => {
        const chg = r.est < size ? '-' + nf((1 - r.est / size) * 100, 0) + '%' : 'no gain';
        out.push(padR(r.p.k, 10) + padR(r.p.d + ' dpi', 11) + padR(r.p.qq, 9) + padR(nf(r.est, 2) + ' MB', 12) + chg);
      });
      const fits = target > 0 ? rows.filter((r) => r.est <= target) : [];
      const pick = fits.length ? fits[fits.length - 1] : target > 0 ? rows[0] : rows[1];
      const verdict = target > 0 && pick.est > target ? 'target missed at every preset - downsampling alone will not get there' : 'preset meets the target';
      out.push('');
      out.push('CHOSEN PRESET   : ' + pick.p.k + ' (' + pick.p.d + ' dpi, ' + nf(pick.est, 2) + ' MB, ' + pct(1 - pick.est / size, 0) + ' smaller)');
      out.push('TARGET CHECK    : ' + (target > 0 ? verdict : 'no target set, ebook is the usual balance'));
      out.push('PER PAGE AFTER  : ' + bytes((pick.est * 1024 * 1024) / pages));
      out.push('');
      out.push('COMMAND');
      out.push('  gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.7 -dPDFSETTINGS=' + pick.p.gs + ' \\');
      out.push('     -dDownsampleColorImages=true -dColorImageResolution=' + pick.p.d + ' \\');
      out.push('     -dDownsampleGrayImages=true -dGrayImageResolution=' + pick.p.d + ' \\');
      out.push('     -dAutoFilterColorImages=false -dColorImageFilter=/DCTEncode \\');
      out.push('     -dNOPAUSE -dBATCH -dQUIET -sOutputFile=compressed.pdf input.pdf');
      out.push('');
      out.push('NOTES');
      out.push('  - Vector text stays sharp at any preset; only sampled images lose detail.');
      out.push('  - Below 150 dpi small print starts to grey out on office laser printers.');
      out.push('  - If the estimate is still too large, strip duplicate fonts and object streams:');
      out.push('      qpdf --recompress-flate --object-streams=generate --compression-level=9 in.pdf out.pdf');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-organize',
    group: GP,
    cat: 'pdf',
    name: 'PDF Page Organizer',
    desc: 'Reorders, rotates and prunes pages from a range expression, reports skipped or repeated pages, and emits the qpdf and pdftk commands.',
    fields: [
      { k: 'pages', l: 'Total pages in the file', t: 'number', v: 32 },
      { k: 'order', l: 'Wanted order (1-4,9,5-8,10-32)', t: 'text', v: '1-4,9,5-8,10-32' },
      { k: 'rot', l: 'Rotations (page:angle, e.g. 3:90,7:180)', t: 'text', v: '' },
      { k: 'rev', l: 'Reverse the final order?', t: 'select', v: 'no', opts: ['no', 'yes'] }
    ],
    run: (v) => {
      const total = clampInt(v.pages, 1, 50000, 32);
      const spec = tt(v.order, '1-' + total);
      let order = parseRange(spec, total);
      const skipped = [];
      for (let i = 1; i <= total; i += 1) if (order.indexOf(i) === -1) skipped.push(i);
      const dup = order.filter((p, i) => order.indexOf(p) !== i);
      order = uniq(order);
      if (on(v.rev)) order = order.slice().reverse();
      const rot = {};
      list(v.rot).forEach((pair) => {
        const m = pair.match(/^(\d+)\s*:\s*(-?\d+)$/);
        if (!m) return;
        const p = parseInt(m[1], 10);
        if (p >= 1 && p <= total) rot[p] = ((parseInt(m[2], 10) % 360) + 360) % 360;
      });
      const out = [];
      out.push('PDF PAGE ORGANIZER');
      out.push(rule('='));
      out.push(label('Source pages', String(total)));
      out.push(label('Pages kept', String(order.length) + ' (' + pct(safeDiv(order.length, total), 0) + ' of the file)'));
      out.push(label('Pages dropped', skipped.length ? skipped.join(', ') : 'none'));
      out.push(label('Repeated in request', dup.length ? uniq(dup).join(', ') : 'none'));
      out.push(label('Rotated pages', Object.keys(rot).length ? Object.keys(rot).map((k) => k + ' -> ' + rot[k] + ' deg').join(', ') : 'none'));
      out.push('');
      const show = Math.min(order.length, 40);
      out.push('NEW -> OLD MAP (first ' + show + ' of ' + order.length + ')');
      const chunks = [];
      for (let i = 0; i < show; i += 1) chunks.push((i + 1) + ':' + order[i] + (rot[order[i]] ? '(r' + rot[order[i]] + ')' : ''));
      for (let i = 0; i < chunks.length; i += 5) out.push('  ' + chunks.slice(i, i + 5).join('   '));
      if (order.length > show) out.push('  ... ' + (order.length - show) + ' more pages');
      out.push('');
      const groups = [];
      let runStart = order[0];
      let prev = order[0];
      for (let i = 1; i <= order.length; i += 1) {
        const cur = order[i];
        if (cur === prev + 1) {
          prev = cur;
          continue;
        }
        groups.push(runStart === prev ? String(runStart) : runStart + '-' + prev);
        runStart = cur;
        prev = cur;
      }
      out.push('COMMANDS');
      out.push('  # keep the order, rebuild the file');
      out.push('  qpdf --empty --pages input.pdf ' + groups.join(',') + ' -- ordered.pdf');
      if (Object.keys(rot).length) {
        const rotGroups = Object.keys(rot).map((k) => k + ':' + rot[k]).join(', ');
        out.push('');
        out.push('  # rotations (' + rotGroups + '); 90 = clockwise, 270 = anticlockwise');
        const parts = order.map((p, i) => (rot[p] ? (i + 1) + ({ 90: 'east', 180: 'south', 270: 'west' }[rot[p]] || 'north') : String(i + 1)));
        out.push('  pdftk ordered.pdf cat ' + parts.join(' ') + ' output final.pdf');
        out.push('  # note: pdftk counts positions in ordered.pdf, not original page numbers');
      }
      out.push('');
      out.push('CHECKS');
      out.push('  - Open the last page and the first page after export to confirm the spine is intact.');
      out.push('  - Bookmarks and page labels follow the page objects, so verify the contents list.');
      out.push('  - A repeated page in the request is kept once; duplicated content needs a separate pass.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-cross-seal',
    group: GP,
    cat: 'pdf',
    name: 'Cross Seal Geometry',
    desc: 'Places a seal or signature that straddles the fold of a two-page spread, with millimetre and point boxes for each half.',
    fields: [
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'gutter', l: 'Gutter / spine allowance (mm)', t: 'number', v: 4 },
      { k: 'sw', l: 'Seal width (mm)', t: 'number', v: 90 },
      { k: 'sh', l: 'Seal height (mm)', t: 'number', v: 30 },
      { k: 'top', l: 'Seal top edge from page top (mm)', t: 'number', v: 60 },
      { k: 'margin', l: 'Content margin to keep clear (mm)', t: 'number', v: 15 }
    ],
    run: (v) => {
      const pw = Math.max(40, nn(v.pw, 210));
      const ph = Math.max(40, nn(v.ph, 297));
      const gut = Math.max(0, nn(v.gutter, 4));
      const sw = Math.max(10, Math.min(nn(v.sw, 90), pw));
      const sh = Math.max(5, Math.min(nn(v.sh, 30), ph));
      const top = Math.max(0, nn(v.top, 60));
      const marg = Math.max(0, nn(v.margin, 15));
      const half = sw / 2;
      const intoPage = Math.max(0, half - gut / 2);
      const yTop = top;
      const yBot = top + sh;
      const out = [];
      out.push('CROSS SEAL GEOMETRY');
      out.push(rule('='));
      out.push(label('Spread size', nf(pw * 2, 1) + ' x ' + nf(ph, 1) + ' mm (two pages plus ' + nf(gut, 1) + ' mm gutter)'));
      out.push(label('Seal', nf(sw, 1) + ' x ' + nf(sh, 1) + ' mm'));
      out.push(label('Reach onto each page', nf(intoPage, 1) + ' mm from the trimmed inner edge'));
      out.push(label('Vertical band', nf(yTop, 1) + ' mm to ' + nf(yBot, 1) + ' mm from the top'));
      out.push('');
      out.push('LEFT PAGE (verso) BOX, PDF points, origin bottom-left');
      out.push('  x1 = ' + nf(mmPt(pw - marg - intoPage), 1) + '   y1 = ' + nf(mmPt(ph - yBot), 1));
      out.push('  x2 = ' + nf(mmPt(pw), 1) + '   y2 = ' + nf(mmPt(ph - yTop), 1));
      out.push('  w  = ' + nf(mmPt(intoPage + marg), 1) + ' pt (' + nf(intoPage + marg, 1) + ' mm)');
      out.push('RIGHT PAGE (recto) BOX, PDF points, origin bottom-left');
      out.push('  x1 = 0   y1 = ' + nf(mmPt(ph - yBot), 1));
      out.push('  x2 = ' + nf(mmPt(intoPage + marg), 1) + '   y2 = ' + nf(mmPt(ph - yTop), 1));
      out.push('  w  = ' + nf(mmPt(intoPage + marg), 1) + ' pt (' + nf(intoPage + marg, 1) + ' mm)');
      out.push('');
      const clearTop = yTop - marg;
      const clearBot = ph - marg - yBot;
      out.push('CLEARANCE');
      out.push('  Above seal  : ' + nf(clearTop, 1) + ' mm ' + (clearTop >= 0 ? '[ok]' : '[!! seal enters the top margin]'));
      out.push('  Below seal  : ' + nf(clearBot, 1) + ' mm ' + (clearBot >= 0 ? '[ok]' : '[!! seal enters the bottom margin]'));
      out.push('  Seal covers : ' + pct(safeDiv(sw * sh, pw * ph * 2), 2) + ' of the printed spread area');
      out.push('  Fold share  : ' + pct(safeDiv(gut, sw), 1) + ' of the seal width sits over the gutter');
      if (intoPage <= 0) out.push('  [!!] The gutter is wider than the seal: both halves fall inside the trim, so nothing crosses the fold.');
      out.push('');
      out.push('APPLY');
      out.push('  # 1. build a one-page overlay the size of each half, seal art bled to the inner edge');
      out.push('  # 2. stamp it as a background so the seal sits under any later annotation');
      out.push('  pdftk doc.pdf multibackground seal-left.pdf output doc-sealed.pdf');
      out.push('  # 3. for both halves in one pass, use pdfjam on the spread and print at 100%');
      out.push('  pdfjam --nup 2x1 --landscape --outfile spread.pdf doc.pdf');
      out.push('');
      out.push('SIGNING RULES');
      out.push('  - Print at 100 percent, never "fit to page", or the two halves will not line up.');
      out.push('  - The seal is void if pages are reordered or the booklet is re-imposed afterwards.');
      out.push('  - Keep the seal box inside the margin band so no clause is obscured on either page.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-edit',
    group: GP,
    cat: 'pdf',
    name: 'PDF Text Edit Planner',
    desc: 'Breaks replacement text to the printable width, compares the block height with the space available and prints the text object to inject.',
    fields: [
      { k: 'text', l: 'Text to place', t: 'textarea', v: 'Payment is due within thirty days of the invoice date. Please quote the reference on every remittance.', rows: 4 },
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'margin', l: 'Margin all round (mm)', t: 'number', v: 20 },
      { k: 'size', l: 'Font size (pt)', t: 'number', v: 11 },
      { k: 'lead', l: 'Line height (multiple of size)', t: 'number', v: 1.35 },
      { k: 'cw', l: 'Average glyph width (em)', t: 'number', v: 0.5 },
      { k: 'x', l: 'Left edge of the text box (mm)', t: 'number', v: 20 },
      { k: 'y', l: 'Baseline of the first line from top (mm)', t: 'number', v: 40 }
    ],
    run: (v) => {
      const body = tt(v.text, 'Sample text');
      const pw = Math.max(40, nn(v.pw, 210));
      const ph = Math.max(40, nn(v.ph, 297));
      const marg = Math.max(0, nn(v.margin, 20));
      const size = clamp(nn(v.size, 11), 4, 72);
      const lead = clamp(nn(v.lead, 1.35), 0.9, 3);
      const cw = clamp(nn(v.cw, 0.5), 0.2, 1.2);
      const x0 = clamp(nn(v.x, marg), 0, pw);
      const y0 = clamp(nn(v.y, 40), 0, ph);
      const usableW = Math.max(10, pw - marg * 2);
      const boxW = Math.max(10, Math.min(pw - x0, pw - marg) );
      const glyphPt = size * cw;
      const perLine = Math.max(8, Math.floor(mmPt(boxW) / glyphPt));
      const wrapped = wrap(body, perLine);
      const lineH = size * lead;
      const blockPt = (wrapped.length - 1) * lineH + size;
      const blockMm = ptMm(blockPt);
      const availMm = ph - y0 - marg;
      const out = [];
      out.push('PDF TEXT EDIT PLANNER');
      out.push(rule('='));
      out.push(label('Printable width', nf(usableW, 1) + ' mm = ' + nf(mmPt(usableW), 1) + ' pt'));
      out.push(label('Glyph advance', nf(glyphPt, 2) + ' pt per character'));
      out.push(label('Characters per line', String(perLine)));
      out.push(label('Lines after wrapping', String(wrapped.length)));
      out.push(label('Block height', nf(blockMm, 1) + ' mm (' + nf(blockPt, 1) + ' pt)'));
      out.push(label('Room below start', nf(Math.max(0, availMm), 1) + ' mm'));
      out.push(label('Fits?', blockMm <= availMm ? 'yes, ' + nf(availMm - blockMm, 1) + ' mm spare' : 'NO, overflows by ' + nf(blockMm - availMm, 1) + ' mm'));
      out.push('');
      out.push('WRAPPED PREVIEW');
      wrapped.slice(0, 12).forEach((l) => out.push('  |' + l));
      if (wrapped.length > 12) out.push('  |... ' + (wrapped.length - 12) + ' more lines');
      out.push('');
      const baseY = ph - y0;
      out.push('CONTENT STREAM');
      out.push('  BT /F1 ' + nf(size, 1) + ' Tf ' + nf(lead * size, 1) + ' TL');
      out.push('  1 0 0 1 ' + nf(mmPt(x0), 1) + ' ' + nf(mmPt(baseY), 1) + ' Tm');
      wrapped.slice(0, 3).forEach((l) => out.push('  (' + l.replace(/([()\\])/g, '\\$1') + ') Tj T*'));
      if (wrapped.length > 3) out.push('  ... ' + (wrapped.length - 3) + ' further Tj lines');
      out.push('  ET');
      out.push('');
      out.push('EDITING NOTES');
      out.push('  - Removing original glyphs leaves a gap unless the old text is erased first; cover it with a white box at the same coordinates.');
      out.push('  - A replaced string that is longer than the original will collide with the next word; reflow the paragraph rather than the line.');
      out.push('  - If the page uses a subset font the new characters may not exist: embed the full face or switch to a base-14 font.');
      out.push('  - For a real reflow, export to DOCX, edit there and reprint rather than patching the content stream.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-n-up',
    group: GP,
    cat: 'pdf',
    name: 'N-up Imposition Calculator',
    desc: 'Fits source pages into a grid on each printed side, with the scale factor, blank slots, paper count and slot coordinates.',
    fields: [
      { k: 'pages', l: 'Source pages', t: 'number', v: 24 },
      { k: 'cols', l: 'Columns per side', t: 'number', v: 2 },
      { k: 'rows', l: 'Rows per side', t: 'number', v: 2 },
      { k: 'sheet', l: 'Sheet size', t: 'select', v: 'A4', opts: ['A4', 'A3', 'Letter', 'Legal', 'A5'] },
      { k: 'land', l: 'Sheet orientation', t: 'select', v: 'landscape', opts: ['portrait', 'landscape'] },
      { k: 'src', l: 'Source page size', t: 'select', v: 'A4', opts: ['A4', 'A5', 'Letter', 'Legal'] },
      { k: 'margin', l: 'Sheet margin (mm)', t: 'number', v: 10 },
      { k: 'gap', l: 'Gutter between slots (mm)', t: 'number', v: 5 },
      { k: 'duplex', l: 'Print double sided?', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 100000, 24);
      const cols = clampInt(v.cols, 1, 8, 2);
      const rows = clampInt(v.rows, 1, 8, 2);
      const ps = paper(v.sheet);
      const land = tt(v.land, 'landscape').toLowerCase() === 'landscape';
      const sw = land ? Math.max(ps[0], ps[1]) : Math.min(ps[0], ps[1]);
      const sh = land ? Math.min(ps[0], ps[1]) : Math.max(ps[0], ps[1]);
      const src = paper(v.src);
      const pw = src[0];
      const ph = src[1];
      const marg = clamp(nn(v.margin, 10), 0, Math.min(sw, sh) / 4);
      const gap = clamp(nn(v.gap, 5), 0, 40);
      const slots = cols * rows;
      const availW = sw - marg * 2 - gap * (cols - 1);
      const availH = sh - marg * 2 - gap * (rows - 1);
      const slotW = availW / cols;
      const slotH = availH / rows;
      const s1 = Math.min(slotW / pw, slotH / ph);
      const s2 = Math.min(slotW / ph, slotH / pw);
      const rot = s2 > s1;
      const scale = rot ? s2 : s1;
      const sides = Math.ceil(pages / slots);
      const sheetsPaper = on(v.duplex) ? Math.ceil(sides / 2) : sides;
      const blanks = sides * slots - pages;
      const out = [];
      out.push('N-UP IMPOSITION');
      out.push(rule('='));
      out.push(label('Grid', cols + ' x ' + rows + ' = ' + slots + ' pages per side'));
      out.push(label('Sheet', nf(sw, 1) + ' x ' + nf(sh, 1) + ' mm (' + tt(v.sheet, 'A4') + ', ' + (land ? 'landscape' : 'portrait') + ')'));
      out.push(label('Live area', nf(sw - marg * 2, 1) + ' x ' + nf(sh - marg * 2, 1) + ' mm'));
      out.push(label('Slot', nf(slotW, 1) + ' x ' + nf(slotH, 1) + ' mm'));
      out.push(label('Scale', pct(scale, 1) + (rot ? ' with 90 deg rotation' : ' as placed')));
      out.push(label('Placed size', nf((rot ? ph : pw) * scale, 1) + ' x ' + nf((rot ? pw : ph) * scale, 1) + ' mm'));
      out.push(label('Printed sides', String(sides)));
      out.push(label('Paper sheets', String(sheetsPaper) + (on(v.duplex) ? ' (duplex)' : ' (single sided)')));
      out.push(label('Blank slots', String(blanks) + (blanks ? ' on the last side' : ', none - a clean multiple')));
      out.push('');
      out.push('SLOT ORIGINS, millimetres from the top-left of the sheet');
      const colX = [];
      for (let c = 0; c < cols; c += 1) colX.push(marg + c * (slotW + gap));
      const rowY = [];
      for (let r = 0; r < rows; r += 1) rowY.push(marg + r * (slotH + gap));
      let k = 0;
      for (let r = 0; r < rows; r += 1) {
        const cellsOut = [];
        for (let c = 0; c < cols; c += 1) {
          const pageNo = k + 1;
          k += 1;
          cellsOut.push('p' + (pageNo <= pages ? pageNo : '-') + ' @ ' + nf(colX[c], 0) + ',' + nf(rowY[r], 0));
        }
        out.push('  ' + cellsOut.join('   '));
      }
      out.push('');
      out.push('IMPOSITION ORDER');
      const firstSide = [];
      for (let i = 1; i <= Math.min(slots, pages); i += 1) firstSide.push(i);
      out.push('  Side 1 : ' + firstSide.join(', '));
      if (sides > 1) {
        const second = [];
        for (let i = slots + 1; i <= Math.min(slots * 2, pages); i += 1) second.push(i);
        out.push('  Side 2 : ' + second.join(', '));
      }
      out.push('');
      out.push('COMMANDS');
      out.push('  pdfjam --nup ' + cols + 'x' + rows + ' --landscape --frame false \\');
      out.push('         --offset "' + nf(marg / 25.4, 2) + 'in 0in" --delta "' + nf(gap / 25.4, 2) + 'in ' + nf(gap / 25.4, 2) + 'in" \\');
      out.push('         --outfile nup.pdf input.pdf');
      out.push('  # single sheet size override: --paper a4paper (or a3paper, letterpaper)');
      out.push('');
      out.push('CHECKS');
      out.push('  - Scale below 60 percent is hard to read on paper; drop to 2-up or print A3.');
      out.push('  - Duplex flip on the short edge keeps the backs upright on a landscape sheet.');
      out.push('  - Confirm the printer driver is not also scaling; set it to actual size.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-crop',
    group: GP,
    cat: 'pdf',
    name: 'Crop Box Calculator',
    desc: 'Turns trim margins into a CropBox in points, checks the aspect ratio and shows the resolution left after the crop.',
    fields: [
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'l', l: 'Margin left (mm)', t: 'number', v: 10 },
      { k: 'r', l: 'Margin right (mm)', t: 'number', v: 10 },
      { k: 't', l: 'Margin top (mm)', t: 'number', v: 10 },
      { k: 'b', l: 'Margin bottom (mm)', t: 'number', v: 10 },
      { k: 'px', l: 'Raster width of the page (px)', t: 'number', v: 2480 },
      { k: 'py', l: 'Raster height of the page (px)', t: 'number', v: 3508 }
    ],
    run: (v) => {
      const pw = Math.max(20, nn(v.pw, 210));
      const ph = Math.max(20, nn(v.ph, 297));
      const ml = clamp(nn(v.l, 10), 0, pw / 2);
      const mr = clamp(nn(v.r, 10), 0, pw / 2);
      const mt = clamp(nn(v.t, 10), 0, ph / 2);
      const mb = clamp(nn(v.b, 10), 0, ph / 2);
      const cw = Math.max(5, pw - ml - mr);
      const ch = Math.max(5, ph - mt - mb);
      const px = Math.max(1, nn(v.px, 2480));
      const py = Math.max(1, nn(v.py, 3508));
      const inW0 = pw / 25.4;
      const inH0 = ph / 25.4;
      const dpiX = px / inW0;
      const dpiY = py / inH0;
      const cropInW = cw / 25.4;
      const cropInH = ch / 25.4;
      const keepX = safeDiv(cropInW, inW0);
      const keepY = safeDiv(cropInH, inH0);
      const out = [];
      out.push('CROP BOX CALCULATOR');
      out.push(rule('='));
      out.push(label('MediaBox', '0 0 ' + nf(mmPt(pw), 2) + ' ' + nf(mmPt(ph), 2) + ' pt'));
      out.push(label('CropBox', nf(mmPt(ml), 2) + ' ' + nf(mmPt(mb), 2) + ' ' + nf(mmPt(pw - mr), 2) + ' ' + nf(mmPt(ph - mt), 2) + ' pt'));
      out.push(label('Cropped size', nf(cw, 1) + ' x ' + nf(ch, 1) + ' mm (' + nf(mmPt(cw), 1) + ' x ' + nf(mmPt(ch), 1) + ' pt)'));
      out.push(label('Aspect ratio', nf(cw / ch, 3) + ' : 1' + (Math.abs(cw / ch - Math.SQRT2) < 0.02 ? ' (close to ISO A series)' : '')));
      out.push(label('Trim share', pct(safeDiv(cw * ch, pw * ph), 1) + ' of the original area'));
      out.push('');
      out.push('RESOLUTION');
      out.push('  ' + label('Source image', nf(dpiX, 0) + ' x ' + nf(dpiY, 0) + ' dpi'));
      out.push('  ' + label('Pixels kept', nf(px * keepX, 0) + ' x ' + nf(py * keepY, 0) + ' px'));
      out.push('  ' + label('Effective dpi after crop', nf(dpiX / keepX, 0) + ' x ' + nf(dpiY / keepY, 0) + ' dpi'));
      const eff = dpiX / keepX;
      out.push('  ' + label('Print verdict', eff >= 300 ? 'press ready' : eff >= 150 ? 'fine for office laser' : 'will look soft on paper'));
      out.push('');
      out.push('PYTHON, pikepdf');
      out.push('  import pikepdf');
      out.push('  pdf = pikepdf.open("input.pdf")');
      out.push('  for page in pdf.pages:');
      out.push('      page.CropBox = [' + nf(mmPt(ml), 2) + ', ' + nf(mmPt(mb), 2) + ', ' + nf(mmPt(pw - mr), 2) + ', ' + nf(mmPt(ph - mt), 2) + ']');
      out.push('  pdf.save("cropped.pdf")');
      out.push('');
      out.push('NOTES');
      out.push('  - CropBox only hides content; the data stays in the file and can be restored. Use pdfcrop or a redaction pass to remove it.');
      out.push('  - Keep the MediaBox generous if the file will be printed with bleed; trim marks live outside the CropBox.');
      if (keepX < 0.7 || keepY < 0.7) out.push('  - More than 30 percent of the page is being cut: check that headers and footers sit inside the new box.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-encrypt',
    group: GP,
    cat: 'pdf',
    name: 'PDF Encryption Planner',
    desc: 'Builds the permission bitmask, flags weak choices and writes the qpdf encryption command for the options you pick.',
    fields: [
      { k: 'algo', l: 'Cipher', t: 'select', v: 'AES-256', opts: ['AES-256', 'AES-128', 'RC4-128'] },
      { k: 'userpw', l: 'User password set?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'ownerpw', l: 'Owner password set?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'print', l: 'Printing', t: 'select', v: 'high', opts: ['none', 'low', 'high'] },
      { k: 'copy', l: 'Copy text and images', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'modify', l: 'Modify content', t: 'select', v: 'none', opts: ['none', 'limited', 'all'] },
      { k: 'annot', l: 'Add comments', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'forms', l: 'Fill in forms', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'access', l: 'Screen reader access', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const algo = tt(v.algo, 'AES-256');
      const print = tt(v.print, 'high').toLowerCase();
      const copy = on(v.copy);
      const modify = tt(v.modify, 'none').toLowerCase();
      const annot = on(v.annot);
      const forms = on(v.forms);
      const access = on(v.access);
      let mask = 0;
      const bits = [];
      if (print !== 'none') {
        mask |= 1 << 2;
        bits.push('bit 3 print');
      }
      if (modify !== 'none') {
        mask |= 1 << 3;
        bits.push('bit 4 modify');
      }
      if (copy) {
        mask |= 1 << 4;
        bits.push('bit 5 extract');
      }
      if (annot) {
        mask |= 1 << 5;
        bits.push('bit 6 annotate');
      }
      if (forms) {
        mask |= 1 << 8;
        bits.push('bit 9 fill forms');
      }
      if (access) {
        mask |= 1 << 9;
        bits.push('bit 10 accessibility');
      }
      if (modify === 'all') {
        mask |= 1 << 10;
        bits.push('bit 11 assemble');
      }
      if (print === 'high') {
        mask |= 1 << 11;
        bits.push('bit 12 high quality print');
      }
      const full = (mask | 0xFFFFF000) >>> 0;
      const out = [];
      out.push('PDF ENCRYPTION PLANNER');
      out.push(rule('='));
      out.push(label('Cipher', algo + (algo === 'RC4-128' ? ' (deprecated)' : '')));
      out.push(label('User password', on(v.userpw) ? 'set - required to open' : 'not set - opens freely'));
      out.push(label('Owner password', on(v.ownerpw) ? 'set - guards permissions' : 'MISSING - permissions can be stripped without it'));
      out.push(label('Permission bitmask', '0x' + full.toString(16).toUpperCase().padStart(8, '0') + ' (' + full + ')'));
      out.push(label('Bits allowed', bits.length ? bits.join(', ') : 'none'));
      const rank = (print === 'high' ? 2 : print === 'low' ? 1 : 0) + (modify === 'all' ? 2 : modify === 'limited' ? 1 : 0) + (copy ? 1 : 0) + (annot ? 1 : 0);
      out.push(label('Openness score', rank + '/6'));
      out.push('');
      out.push('QPDF COMMAND');
      const qp = ['  qpdf --encrypt "' + (on(v.userpw) ? 'USERPW' : '') + '" "' + (on(v.ownerpw) ? 'OWNERPW' : 'OWNERPW') + '" ' + (algo === 'AES-256' ? '256' : '128') + ' \\'];
      const flags = [];
      flags.push('--print=' + print);
      flags.push('--modify=' + (modify === 'none' ? 'none' : modify === 'limited' ? 'general' : 'all'));
      flags.push('--extract=' + (copy ? 'y' : 'n'));
      flags.push('--annotate=' + (annot ? 'y' : 'n'));
      flags.push('--form=' + (forms ? 'y' : 'n'));
      flags.push('--accessibility=' + (access ? 'y' : 'n'));
      qp.push('        ' + flags.slice(0, 3).join(' '));
      qp.push('        ' + flags.slice(3).join(' ') + ' \\');
      qp.push('        -- in.pdf out-encrypted.pdf');
      qp.forEach((l) => out.push(l));
      out.push('');
      out.push('WARNINGS');
      if (!on(v.ownerpw)) out.push('  [!!] Without an owner password many tools drop the restrictions in one step.');
      if (algo === 'RC4-128') out.push('  [!!] RC4 is broken for serious use; AES-256 needs PDF 1.7 extension level 8.');
      if (copy) out.push('  [!!] Allowing extraction means the text can be copied out wholesale.');
      out.push('  [i]  Permissions are a courtesy flag, not a lock: a viewer can always render the page.');
      out.push('  [i]  Encrypting after signing invalidates the signature; encrypt first, sign last.');
      out.push('');
      out.push('VERIFY');
      out.push('  qpdf --show-encryption out-encrypted.pdf');
      out.push('  # expect: R = 6, P = ' + full + ', AESV3, extract for accessibility ' + (access ? 'y' : 'n'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-decrypt',
    group: GP,
    cat: 'pdf',
    name: 'PDF Decryption Planner',
    desc: 'Steps through removing a password or the permission layer, notes what each route breaks and gives the command plus a size estimate.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 40 },
      { k: 'size', l: 'File size (MB)', t: 'number', v: 12 },
      { k: 'kind', l: 'What blocks you', t: 'select', v: 'open password', opts: ['open password', 'owner password only', 'certificate', 'unknown'] },
      { k: 'owner', l: 'Owner password known?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'signed', l: 'File carries a signature?', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'copy', l: 'Need a copyable text layer?', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 50000, 40);
      const size = Math.max(0.1, nn(v.size, 12));
      const kind = tt(v.kind, 'open password').toLowerCase();
      const owner = on(v.owner);
      const signed = on(v.signed);
      const needCopy = on(v.copy);
      const out = [];
      out.push('PDF DECRYPTION PLANNER');
      out.push(rule('='));
      out.push(label('Blocker', kind));
      out.push(label('Pages / size', pages + ' pages, ' + nf(size, 2) + ' MB'));
      out.push(label('Owner password', owner ? 'available' : 'not available'));
      out.push('');
      let route = '';
      if (kind === 'open password' && !owner) route = 'owner or user password needed - no shortcut exists';
      else if (kind === 'certificate') route = 'certificate decryption needs the private key, or print to a new PDF';
      else if (kind === 'unknown') route = 'probe with qpdf --show-encryption before choosing a route';
      else route = 'qpdf --decrypt removes the layer in one pass';
      out.push('ROUTE: ' + route);
      out.push('');
      out.push('STEPS');
      if (kind === 'owner password only' || owner) {
        out.push('  1. qpdf --show-encryption in.pdf   # confirm R, P and cipher');
        out.push('  2. qpdf --password="OWNERPW" --decrypt in.pdf clear.pdf');
        out.push('  3. qpdf --check clear.pdf          # expect no warnings');
      } else {
        out.push('  1. qpdf --show-encryption in.pdf   # confirm the file really is encrypted');
        out.push('  2. If only permissions are set (empty user password), step 2 works without a password.');
        out.push('  3. gs -sDEVICE=pdfwrite -dBATCH -dNOPAUSE -sOutputFile=clear.pdf in.pdf   # last resort, re-renders');
        out.push('  4. For a scanned original, print to PDF from a viewer at 300 dpi.');
      }
      out.push('');
      out.push('WHAT CHANGES');
      const growth = size * (needCopy ? 1.02 : 1.005);
      out.push('  ' + label('Expected size', nf(growth, 2) + ' MB (' + (growth >= size ? '+' : '') + nf((growth - size) / size * 100, 1) + '%)'));
      out.push('  ' + label('Permissions', 'removed - printing, copying and editing all allowed'));
      out.push('  ' + label('Signatures', signed ? 'INVALID after decryption - re-sign the clear copy' : 'none present'));
      out.push('  ' + label('Text layer', needCopy ? 'keep it: decrypt in place, never rasterise' : 'can be rasterised if the fonts are broken'));
      out.push('  ' + label('Metadata', 'kept by qpdf, stripped by gs'));
      out.push('');
      out.push('IF THE PASSWORD IS LOST');
      out.push('  - A user password is real encryption; recovering it means guessing, not a tool.');
      out.push('  - An owner password is often blank in files exported by scripted tools: try an empty string first.');
      out.push('  - Certificate-encrypted files can only be opened by the certificate holder.');
      out.push('');
      out.push('CHECK AFTER');
      out.push('  - Page count still ' + pages + '?');
      out.push('  - Bookmarks, links and form fields still present?');
      out.push('  - Text selection works and search finds a known phrase?');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-extract-images',
    group: GP,
    cat: 'pdf',
    name: 'PDF Image Extraction Planner',
    desc: 'Sizes the embedded image set, applies duplicate reuse, and picks the output format with the pdfimages or mutool command.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 30 },
      { k: 'per', l: 'Images per page (average)', t: 'number', v: 2 },
      { k: 'w', l: 'Average image width (px)', t: 'number', v: 1800 },
      { k: 'h', l: 'Average image height (px)', t: 'number', v: 2400 },
      { k: 'fmt', l: 'Output format', t: 'select', v: 'JPEG', opts: ['JPEG', 'PNG', 'TIFF'] },
      { k: 'q', l: 'JPEG quality', t: 'number', v: 85 },
      { k: 'dup', l: 'Repeated logos / backgrounds (%)', t: 'number', v: 15 }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 50000, 30);
      const per = Math.max(0, nn(v.per, 2));
      const w = clamp(nn(v.w, 1800), 16, 20000);
      const h = clamp(nn(v.h, 2400), 16, 20000);
      const fmt = tt(v.fmt, 'JPEG').toUpperCase();
      const q = clamp(nn(v.q, 85), 10, 100);
      const dupPct = clamp(nn(v.dup, 15), 0, 95);
      const total = Math.round(pages * per);
      const unique = Math.max(0, Math.round(total * (1 - dupPct / 100)));
      const px = w * h;
      let bpp = 0;
      if (fmt === 'JPEG') bpp = 0.6 + 1.7 * Math.pow(q / 100, 2);
      else if (fmt === 'PNG') bpp = 17.6;
      else bpp = 24;
      const each = (px * bpp) / 8;
      const out = [];
      out.push('PDF IMAGE EXTRACTION PLANNER');
      out.push(rule('='));
      out.push(label('Images to walk', String(total) + ' across ' + pages + ' pages'));
      out.push(label('Unique after dedupe', String(unique) + ' (' + nf(total - unique, 0) + ' repeats skipped)'));
      out.push(label('Nominal image', nf(w, 0) + ' x ' + nf(h, 0) + ' px = ' + nf(px / 1e6, 2) + ' MP'));
      out.push(label('Format', fmt + (fmt === 'JPEG' ? ' at q' + nf(q, 0) : fmt === 'PNG' ? ' (lossless)' : ' (uncompressed)')));
      out.push(label('Per image', bytes(each) + ' (' + nf(bpp, 2) + ' bits per pixel)'));
      out.push(label('Unique set', bytes(each * unique)));
      out.push(label('If repeats kept', bytes(each * total)));
      out.push(label('Saved by dedupe', bytes(each * (total - unique))));
      out.push('');
      out.push('COMMANDS');
      out.push('  # every image, numbered by page');
      out.push('  pdfimages -all -p input.pdf img');
      if (fmt === 'JPEG') {
        out.push('  # recompress to the chosen quality');
        out.push('  magick img-*.ppm -quality ' + nf(q, 0) + ' -sampling-factor 4:2:0 out-%03d.jpg');
      } else if (fmt === 'PNG') {
        out.push('  # lossless, strip metadata');
        out.push('  magick img-*.ppm -strip -define png:compression-level=9 out-%03d.png');
      } else {
        out.push('  # uncompressed archive masters');
        out.push('  magick img-*.ppm -compress none out-%03d.tif');
      }
      out.push('  # mutool alternative, keeps the original encoding');
      out.push('  mutool extract -r input.pdf');
      out.push('');
      out.push('NOMENCLATURE');
      out.push('  out-' + padL('1', 3) + '.jpg  ..  out-' + padL(String(unique), 3) + '.jpg  (pad to the width of the total)');
      out.push('');
      out.push('WATCH OUT');
      out.push('  - pdfimages writes a ppm/pbm/png next to the pdf; check the working directory first.');
      out.push('  - Mask images (soft edges) arrive as separate files; pair them by number before use.');
      out.push('  - An inline image smaller than a thumbnail is usually a bullet or rule, not artwork.');
      if (fmt === 'PNG' && unique > 40) out.push('  - ' + unique + ' PNGs at this size will need roughly ' + bytes(each * unique * 1.1) + ' on disk with thumbnails.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-flatten',
    group: GP,
    cat: 'pdf',
    name: 'PDF Flatten Check',
    desc: 'Estimates the size after form and annotation flattening, compares three flatten routes and lists what stops being editable.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 20 },
      { k: 'fields', l: 'Form fields', t: 'number', v: 60 },
      { k: 'annots', l: 'Annotations and comments', t: 'number', v: 12 },
      { k: 'size', l: 'Current size (MB)', t: 'number', v: 4.5 },
      { k: 'trans', l: 'Transparency in artwork?', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'need', l: 'What matters more', t: 'select', v: 'editability lost is fine', opts: ['editability lost is fine', 'keep text selectable'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 50000, 20);
      const fields = clampInt(v.fields, 0, 100000, 60);
      const annots = clampInt(v.annots, 0, 100000, 12);
      const size = Math.max(0.05, nn(v.size, 4.5));
      const trans = on(v.trans);
      const keepText = tt(v.need, '').toLowerCase().indexOf('selectable') >= 0;
      const fieldKB = fields * 1.8;
      const annotKB = annots * 32;
      const flatKB = size * 1024 + fieldKB * 0.55 + annotKB * 0.2;
      const rasterKB = pages * 300 * (keepText ? 0.12 : 1);
      const out = [];
      out.push('PDF FLATTEN CHECK');
      out.push(rule('='));
      out.push(label('Content to bake', fields + ' fields, ' + annots + ' annotations'));
      out.push(label('Appearance streams', bytes(fieldKB * 1024) + ' estimated'));
      out.push(label('Current size', nf(size, 2) + ' MB'));
      out.push('');
      out.push(padR('ROUTE', 26) + padR('SIZE', 12) + 'TEXT LAYER');
      out.push(padR('pdftk flatten', 26) + padR(nf(flatKB / 1024, 2) + ' MB', 12) + (keepText ? 'kept' : 'kept'));
      out.push(padR('qpdf (annotations off)', 26) + padR(nf((size * 0.99), 2) + ' MB', 12) + 'kept');
      out.push(padR('ghostscript 1.4', 26) + padR(nf((flatKB + rasterKB) / 1024, 2) + ' MB', 12) + (keepText ? 'kept if -dNoTransparency' : 'rasterised'));
      out.push('');
      out.push('COMMANDS');
      out.push('  # forms and comments only');
      out.push('  pdftk input.pdf output flat.pdf flatten');
      out.push('  # flatten form fields with pdf-lib style appearances, then strip the AcroForm');
      out.push('  qpdf --flatten-annotations=all input.pdf flat.pdf');
      if (trans) {
        out.push('  # transparency down to PDF 1.4 for older presses');
        out.push('  gs -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 \\');
        out.push('     -dHaveTransparency=false -sOutputFile=flat14.pdf input.pdf');
      }
      out.push('');
      out.push('WHAT STOPS WORKING');
      out.push('  - ' + fields + ' form fields become marks on the page; nobody can type into them again.');
      out.push('  - Comments lose their thread; replies and status disappear with the popup.');
      out.push('  - A signature field that is flattened can no longer be validated, only seen.');
      out.push('  - Links and bookmarks survive qpdf and pdftk, but not a ghostscript round trip.');
      out.push('');
      out.push('CHECK');
      out.push('  - Open the flattened file and try to click a former field: the cursor should stay an arrow.');
      out.push('  - Search for a word that was inside a field; if it is not found, the appearance was drawn as an image.');
      out.push('  - Compare page count (' + pages + ') and page size before and after.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-header-footer',
    group: GP,
    cat: 'pdf',
    name: 'Header and Footer Layout',
    desc: 'Resolves page tokens, measures the running line against the live area and prints baseline coordinates plus a stamping snippet.',
    fields: [
      { k: 'tmpl', l: 'Line template', t: 'text', v: 'Confidential - {page} of {total}' },
      { k: 'pages', l: 'Total pages', t: 'number', v: 40 },
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'margin', l: 'Side margin (mm)', t: 'number', v: 18 },
      { k: 'edge', l: 'Distance from paper edge (mm)', t: 'number', v: 12 },
      { k: 'size', l: 'Font size (pt)', t: 'number', v: 9 },
      { k: 'where', l: 'Placement', t: 'select', v: 'footer', opts: ['footer', 'header'] },
      { k: 'align', l: 'Alignment', t: 'select', v: 'center', opts: ['left', 'center', 'right'] },
      { k: 'first', l: 'First numbered page', t: 'number', v: 1 },
      { k: 'skip', l: 'Skip the first page?', t: 'select', v: 'no', opts: ['no', 'yes'] }
    ],
    run: (v) => {
      const tmpl = tt(v.tmpl, 'Page {page} of {total}');
      const pages = clampInt(v.pages, 1, 100000, 40);
      const pw = Math.max(40, nn(v.pw, 210));
      const ph = Math.max(40, nn(v.ph, 297));
      const marg = clamp(nn(v.margin, 18), 0, pw / 3);
      const edge = clamp(nn(v.edge, 12), 0, ph / 3);
      const size = clamp(nn(v.size, 9), 4, 24);
      const where = tt(v.where, 'footer').toLowerCase();
      const align = tt(v.align, 'center').toLowerCase();
      const first = clampInt(v.first, 0, 99999, 1);
      const skip = on(v.skip);
      const liveW = pw - marg * 2;
      const sample = tmpl.replace(/\{page\}/g, String(first)).replace(/\{total\}/g, String(first + pages - 1)).replace(/\{date\}/g, '2027-01-02');
      const sampleMax = tmpl.replace(/\{page\}/g, String(first + pages - 1)).replace(/\{total\}/g, String(first + pages - 1)).replace(/\{date\}/g, '2027-01-02');
      const charW = size * 0.5;
      const widthPt = Math.max(sample.length, sampleMax.length) * charW;
      const widthMm = ptMm(widthPt);
      const fits = widthMm <= liveW;
      const baseline = where === 'footer' ? ph - edge : edge + size / 2.835 * 0.35;
      const zoneTop = where === 'footer' ? ph - edge - size / 2.835 : edge - size / 2.835;
      const out = [];
      out.push('HEADER AND FOOTER LAYOUT');
      out.push(rule('='));
      out.push(label('Template', tmpl));
      out.push(label('Resolved, page 1', tmpl.replace(/\{page\}/g, String(first)).replace(/\{total\}/g, String(first + pages - 1))));
      out.push(label('Resolved, last page', sampleMax));
      out.push(label('Line width', nf(widthMm, 1) + ' mm (' + nf(widthPt, 0) + ' pt at ' + nf(charW, 2) + ' pt per glyph)'));
      out.push(label('Live width', nf(liveW, 1) + ' mm'));
      out.push(label('Fit', fits ? 'ok, ' + nf(liveW - widthMm, 1) + ' mm to spare' : 'TOO WIDE by ' + nf(widthMm - liveW, 1) + ' mm'));
      out.push(label('Baseline from bottom', nf(mmPt(baseline), 1) + ' pt'));
      out.push(label('Band', (where === 'footer' ? 'footer' : 'header') + ', ' + nf(edge, 1) + ' mm from the paper edge'));
      out.push('');
      out.push('X POSITION');
      let x = mmPt(marg);
      if (align === 'center') x = mmPt((pw - widthMm) / 2);
      if (align === 'right') x = mmPt(pw - marg - widthMm);
      out.push('  x = ' + nf(x, 1) + ' pt   y = ' + nf(mmPt(baseline), 1) + ' pt   (bottom-left origin)');
      out.push('');
      out.push('FIRST AND LAST PAGES');
      const list1 = [];
      for (let p = 1; p <= Math.min(pages, 3); p += 1) list1.push('p' + p + ' -> ' + tmpl.replace(/\{page\}/g, String(first + p - 1)).replace(/\{total\}/g, String(first + pages - 1)));
      list1.forEach((l) => out.push('  ' + l));
      if (pages > 3) {
        out.push('  p' + pages + ' -> ' + tmpl.replace(/\{page\}/g, String(first + pages - 1)).replace(/\{total\}/g, String(first + pages - 1)));
      }
      if (skip) out.push('  page 1 is stamped blank by design (cover page)');
      out.push('');
      out.push('STAMP EVERY PAGE, pikepdf + reportlab');
      out.push('  from pikepdf import Pdf');
      out.push('  from reportlab.pdfgen import canvas');
      out.push('  from reportlab.lib.pagesizes import A4');
      out.push('  from io import BytesIO');
      out.push('  src = Pdf.open("input.pdf"); out = Pdf.new()');
      out.push('  for i, page in enumerate(src.pages):');
      out.push('      buf = BytesIO(); c = canvas.Canvas(buf, pagesize=A4)');
      out.push('      c.setFont("Helvetica", ' + nf(size, 1) + ')');
      out.push('      c.drawString(' + nf(x, 1) + ', ' + nf(mmPt(baseline), 1) + ', "' + sample.replace(/"/g, '') + '")');
      out.push('      c.save(); buf.seek(0)');
      out.push('      page.add_overlay(Pdf.open(buf)); out.pages.append(page)');
      out.push('  out.save("stamped.pdf")');
      out.push('');
      out.push('NOTES');
      out.push('  - ' + (fits ? 'Text clears the margins.' : 'Shorten the template, drop to 7 pt, or widen the margins before stamping.'));
      out.push('  - Keep the band inside ' + nf(edge + 4, 0) + ' mm of the edge so a guillotine trim cannot cut it.');
      out.push('  - Stamp after any crop: a CropBox shift moves the origin and the line drifts off the page.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-insert',
    group: GP,
    cat: 'pdf',
    name: 'PDF Page Insert Planner',
    desc: 'Works out the page map after inserting, replacing or appending a second file, including bookmark and label shifts.',
    fields: [
      { k: 'a', l: 'Pages in the main file', t: 'number', v: 12 },
      { k: 'b', l: 'Pages in the inserted file', t: 'number', v: 8 },
      { k: 'at', l: 'Insert at page (before it)', t: 'number', v: 7 },
      { k: 'mode', l: 'Mode', t: 'select', v: 'insert', opts: ['insert', 'replace', 'append', 'prepend'] },
      { k: 'range', l: 'Pages to take from the second file', t: 'text', v: '1-8' },
      { k: 'shift', l: 'Main file uses page labels?', t: 'select', v: 'no', opts: ['no', 'yes'] }
    ],
    run: (v) => {
      const a = clampInt(v.a, 1, 50000, 12);
      const b = clampInt(v.b, 1, 50000, 8);
      const at = clampInt(v.at, 1, a + 1, 7);
      const mode = tt(v.mode, 'insert').toLowerCase();
      const take = parseRange(tt(v.range, '1-' + b), b);
      const k = take.length;
      let newTotal = a;
      let mapStart = 0;
      let replaced = 0;
      if (mode === 'insert') {
        newTotal = a + k;
        mapStart = at + k;
      } else if (mode === 'append') {
        newTotal = a + k;
        mapStart = a + k + 1;
      } else if (mode === 'prepend') {
        newTotal = a + k;
        mapStart = k + 1;
      } else {
        replaced = Math.min(k, a - at + 1);
        newTotal = a - replaced + k;
        mapStart = at + k;
      }
      const out = [];
      out.push('PDF PAGE INSERT PLANNER');
      out.push(rule('='));
      out.push(label('Main file', a + ' pages'));
      out.push(label('Incoming', k + ' pages, taken as ' + (take.length ? take.slice(0, 12).join(',') + (take.length > 12 ? '...' : '') : 'none')));
      out.push(label('Mode', mode + (mode === 'insert' ? ' before page ' + at : mode === 'replace' ? ' from page ' + at : '')));
      out.push(label('New total', newTotal + ' pages'));
      out.push('');
      out.push('PAGE MAP');
      const mapLines = [];
      for (let p = 1; p <= Math.min(a, 4); p += 1) mapLines.push('old ' + p + ' -> new ' + p);
      if (mode === 'prepend') {
        for (let p = 1; p <= Math.min(k, 3); p += 1) mapLines.push('new ' + p + ' = incoming ' + take[p - 1]);
      }
      if (mode === 'insert' || mode === 'replace' || mode === 'prepend') {
        mapLines.push('...');
        mapLines.push('old ' + at + ' -> new ' + mapStart);
        mapLines.push('old ' + Math.min(a, at + 1) + ' -> new ' + (mapStart + 1));
      }
      mapLines.push('old ' + a + ' -> new ' + newTotal);
      mapLines.forEach((l) => out.push('  ' + l));
      if (replaced) out.push('  ' + replaced + ' page(s) of the main file at position ' + at + ' are dropped');
      out.push('');
      if (on(v.shift)) {
        out.push('LABEL AND BOOKMARK SHIFT');
        out.push('  - Every destination pointing after old page ' + at + ' moves by ' + (k - (mode === 'replace' ? replaced : 0)) + ' pages.');
        out.push('  - Page labels with a numeric style restart numbering at the insert point; check /PageLabels.');
        out.push('  - Named destinations survive; bare integer destinations do not and must be rewritten.');
        out.push('  - Internal links across the seam need the same offset applied.');
        out.push('');
      }
      out.push('QPDF');
      if (mode === 'insert') {
        out.push('  qpdf --empty --pages main.pdf 1-' + (at - 1) + ' second.pdf ' + (k ? '1-' + k : '') + ' main.pdf ' + at + '-' + a + ' -- merged.pdf');
      } else if (mode === 'append') {
        out.push('  qpdf --empty --pages main.pdf 1-' + a + ' second.pdf 1-' + k + ' -- merged.pdf');
      } else if (mode === 'prepend') {
        out.push('  qpdf --empty --pages second.pdf 1-' + k + ' main.pdf 1-' + a + ' -- merged.pdf');
      } else {
        out.push('  qpdf --empty --pages main.pdf 1-' + (at - 1) + ' second.pdf 1-' + k + ' main.pdf ' + (at + replaced) + '-' + a + ' -- merged.pdf');
      }
      out.push('  # gather only the wanted pages first:');
      out.push('  qpdf second.pdf --pages . ' + (take.length ? take.join(',') : '1') + ' -- part.pdf');
      out.push('');
      out.push('CHECK');
      out.push('  - Page count is ' + newTotal + ' and the seam reads correctly at the join.');
      out.push('  - The inserted pages keep their own page size; mixed sizes print with a mismatch warning.');
      out.push('  - Bookmarks from the second file keep their titles but now point at offsets.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-redact',
    group: GP,
    cat: 'pdf',
    name: 'Redaction Term Audit',
    desc: 'Finds the terms you plan to redact in pasted page text, counts hits per line, and separates real removal from a black box.',
    fields: [
      { k: 'text', l: 'Pasted page text', t: 'textarea', v: 'Invoice 2027-0041\nAccount holder: A Sharma\nCard ending 4417, billed to 14 Nehru Road\nTotal due Rs. 45,200 by 28 February', rows: 6 },
      { k: 'terms', l: 'Terms to remove (comma separated)', t: 'text', v: 'A Sharma, 4417, Nehru Road, 45,200' },
      { k: 'case', l: 'Case sensitive?', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'whole', l: 'Whole words only?', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'pages', l: 'Pages in the document', t: 'number', v: 6 }
    ],
    run: (v) => {
      const body = tt(v.text, 'no text pasted');
      const terms = list(v.terms).filter((t) => t.length > 0);
      const cs = on(v.case);
      const whole = on(v.whole);
      const pages = clampInt(v.pages, 1, 50000, 6);
      const src = lines(body);
      const out = [];
      out.push('REDACTION TERM AUDIT');
      out.push(rule('='));
      out.push(label('Pasted text', src.length + ' lines, ' + body.length + ' characters, ' + list(body).length + ' words'));
      out.push(label('Terms to find', terms.length ? terms.join(', ') : 'none given'));
      out.push(label('Match mode', (cs ? 'case sensitive' : 'case insensitive') + ', ' + (whole ? 'whole words' : 'substring match')));
      out.push('');
      out.push(padR('TERM', 20) + padR('HITS', 7) + 'LINES');
      let totalHits = 0;
      const missing = [];
      terms.forEach((term) => {
        const flags = cs ? 'g' : 'gi';
        const body = whole ? '\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b' : term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const rx = new RegExp(body, flags);
        const hits = [];
        let count = 0;
        src.forEach((line, i) => {
          const m = line.match(rx);
          if (m) {
            count += m.length;
            hits.push(i + 1);
          }
        });
        if (!count) missing.push(term);
        totalHits += count;
        out.push(padR(term.length > 18 ? term.slice(0, 17) + '.' : term, 20) + padR(String(count), 7) + (hits.length ? hits.slice(0, 8).join(',') + (hits.length > 8 ? '...' : '') : '-'));
      });
      out.push('');
      out.push(label('Total hits', String(totalHits)));
      out.push(label('Estimated hits per page', nf(safeDiv(totalHits, pages), 1)));
      out.push(label('Share of pasted characters', pct(safeDiv(totalHits * 8, Math.max(1, body.length)), 1)));
      if (missing.length) out.push(label('Not found here', missing.join(', ') + ' (check other pages or a different spelling)'));
      out.push('');
      out.push('BEFORE YOU REDACT');
      out.push('  - A black rectangle drawn over the text leaves the string in the content stream; copy and search still find it.');
      out.push('  - Remove the underlying characters, then draw the box, then strip the original text object.');
      out.push('  - Metadata carries the author and often the original file name: clear it as well.');
      out.push('  - Thumbnails and hidden layers can keep a copy of the removed page.');
      out.push('');
      out.push('SAFE SEQUENCE');
      out.push('  1. pdftotext -layout input.pdf - | grep -n -i "' + (terms[0] || 'term') + '"   # find the pages');
      out.push('  2. Apply true redaction: qpdf --decrypt, then a redaction tool that rebuilds the content stream.');
      out.push('  3. exiftool -all= -overwrite_original redacted.pdf');
      out.push('  4. Verify: pdftotext redacted.pdf - | grep -i "' + (terms[0] || 'term') + '"   # must print nothing');
      out.push('  5. Re-run this audit on the exported text, not on the visible page.');
      out.push('');
      out.push('VERIFY');
      out.push('  pdftotext -layout redacted.pdf - | grep -c -i "' + (terms[0] || 'term') + '"');
      out.push('  # expect 0; a count above zero means the box was cosmetic');
      out.push('  pdfimages -list redacted.pdf   # no page scans that still show the text');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-to-long-image',
    group: GP,
    cat: 'pdf',
    name: 'Long Image Stitcher',
    desc: 'Adds up the stitched height and pixels of a full-document image, warns at the browser canvas limit and gives the append command.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 12 },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 1240 },
      { k: 'h', l: 'Page height at that width (px)', t: 'number', v: 1754 },
      { k: 'gap', l: 'Gap between pages (px)', t: 'number', v: 16 },
      { k: 'fmt', l: 'Format', t: 'select', v: 'PNG', opts: ['PNG', 'JPEG', 'WEBP'] },
      { k: 'q', l: 'Quality (JPEG / WEBP)', t: 'number', v: 82 }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 5000, 12);
      const w = clamp(nn(v.w, 1240), 50, 20000);
      const h = clamp(nn(v.h, 1754), 50, 20000);
      const gap = clamp(nn(v.gap, 16), 0, 400);
      const fmt = tt(v.fmt, 'PNG').toUpperCase();
      const q = clamp(nn(v.q, 82), 10, 100);
      const totalH = Math.round(pages * h + gap * (pages - 1));
      const mp = (w * totalH) / 1e6;
      const raw = w * totalH * 4;
      const pngB = w * totalH * 0.55;
      const jpgB = w * totalH * (0.35 + 1.2 * Math.pow(q / 100, 2)) / 3;
      const est = fmt === 'PNG' ? pngB : fmt === 'JPEG' ? jpgB : jpgB * 0.7;
      const chromeLimit = 268435456;
      const dimLimit = 65535;
      const out = [];
      out.push('LONG IMAGE STITCHER');
      out.push(rule('='));
      out.push(label('Page tiles', pages + ' x ' + nf(w, 0) + ' x ' + nf(h, 0) + ' px'));
      out.push(label('Final canvas', nf(w, 0) + ' x ' + nf(totalH, 0) + ' px'));
      out.push(label('Megapixels', nf(mp, 2) + ' MP'));
      out.push(label('Raw RGBA in memory', bytes(raw)));
      out.push(label('Estimated file', bytes(est) + ' as ' + fmt));
      out.push(label('Aspect ratio', nf(w / Math.max(1, totalH), 4) + ' : 1 (tall)'));
      out.push('');
      out.push('LIMITS');
      const areaOk = w * totalH <= chromeLimit;
      const dimOk = totalH <= dimLimit;
      out.push('  ' + label('Canvas area', (areaOk ? 'ok' : 'OVER') + ' at ' + nf((w * totalH) / 1e6, 1) + ' of 268.4 MP (Chrome, 64-bit)'));
      out.push('  ' + label('Single dimension', (dimOk ? 'ok' : 'OVER') + ' at ' + nf(totalH, 0) + ' of 65535 px'));
      out.push('  ' + label('Safari / older iOS', mp <= 16.7 ? 'ok' : 'will fail above 16.7 MP - split the job'));
      if (!areaOk || !dimOk) {
        const chunks = Math.ceil((w * totalH) / chromeLimit);
        out.push('');
        out.push('SPLIT PLAN: ' + chunks + ' images of about ' + nf(totalH / chunks, 0) + ' px tall each');
        for (let i = 0; i < Math.min(chunks, 5); i += 1) {
          out.push('  part-' + (i + 1) + '.png  rows ' + nf(i * (totalH / chunks), 0) + ' to ' + nf((i + 1) * (totalH / chunks), 0));
        }
      }
      out.push('');
      out.push('COMMANDS');
      out.push('  # render at a chosen dpi, then append vertically');
      out.push('  pdftoppm -png -r ' + nf((w / 8.27), 0) + ' input.pdf page');
      out.push('  magick page-*.png -background white -gravity center -splice 0x' + nf(gap, 0) + ' -append long.png');
      if (fmt === 'JPEG') out.push('  magick long.png -quality ' + nf(q, 0) + ' -sampling-factor 4:2:0 long.jpg');
      if (fmt === 'WEBP') out.push('  magick long.png -quality ' + nf(q, 0) + ' -define webp:method=6 long.webp');
      out.push('  # one step for a quick check');
      out.push('  pdftoppm -png -r 100 input.pdf p && magick p-*.png -append proof.png');
      out.push('');
      out.push('NOTES');
      out.push('  - A long image is read top to bottom on a phone; keep the width at 1080 px or less for that use.');
      out.push('  - Text rendered at ' + nf(w / 8.27, 0) + ' dpi stays crisp only if the reader can zoom the image.');
      out.push('  - PNG keeps line art clean; JPEG at q' + nf(q, 0) + ' is a third of the size for photo-heavy pages.');
      out.push('  - Add a 12 px gap so page boundaries do not look like a broken paragraph.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-booklet',
    group: GP,
    cat: 'pdf',
    name: 'Booklet Imposition Planner',
    desc: 'Pads to a multiple of four, splits into signatures and prints the front and back page pairs for saddle stitching with creep.',
    fields: [
      { k: 'pages', l: 'Content pages', t: 'number', v: 32 },
      { k: 'sig', l: 'Pages per signature', t: 'number', v: 16 },
      { k: 'sheet', l: 'Sheet size', t: 'select', v: 'A4', opts: ['A4', 'A3', 'Letter', 'Legal'] },
      { k: 'src', l: 'Finished page size', t: 'select', v: 'A5', opts: ['A5', 'A4', 'A6', 'Letter'] },
      { k: 'creep', l: 'Creep per sheet (mm)', t: 'number', v: 0.4 },
      { k: 'duplex', l: 'Duplex flip', t: 'select', v: 'short edge', opts: ['short edge', 'long edge'] }
    ],
    run: (v) => {
      const content = clampInt(v.pages, 4, 4000, 32);
      const sigWanted = clampInt(v.sig, 4, 64, 16);
      const sig = Math.max(4, Math.floor(sigWanted / 4) * 4);
      const padded = Math.ceil(content / sig) * sig;
      const padded4 = Math.ceil(padded / 4) * 4;
      const sigs = Math.ceil(padded4 / sig);
      const sheetsPerSig = sig / 4;
      const totalSheets = padded4 / 4;
      const blank = padded4 - content;
      const ps = paper(v.sheet);
      const ss = paper(v.src);
      const landscapeSheet = Math.max(ps[0], ps[1]);
      const scale = Math.min(landscapeSheet / 2 / ss[0], Math.min(ps[0], ps[1]) / ss[1]);
      const out = [];
      out.push('BOOKLET IMPOSITION PLANNER');
      out.push(rule('='));
      out.push(label('Content pages', String(content)));
      out.push(label('Signature', sig + ' pages (' + sheetsPerSig + ' sheets folded once)'));
      out.push(label('Padded to', String(padded4) + ' pages, ' + blank + ' blank at the back'));
      out.push(label('Signatures', String(sigs)));
      out.push(label('Printed sheets', String(totalSheets) + ' (each sheet has 2 sides)'));
      out.push(label('Half-sheet size', nf(landscapeSheet / 2, 1) + ' x ' + nf(Math.min(ps[0], ps[1]), 1) + ' mm'));
      out.push(label('Scale from ' + tt(v.src, 'A5'), pct(scale, 1) + (scale > 1 ? ' (enlarged)' : '')));
      out.push(label('Creep', nf(nn(v.creep, 0.4), 2) + ' mm per sheet, trimmed from the fore edge'));
      out.push(label('Printer duplex', tt(v.duplex, 'short edge')));
      out.push('');
      out.push('SHEET PLAN');
      out.push(padR('SIG', 5) + padR('SHEET', 7) + padR('SIDE 1 (left | right)', 30) + 'SIDE 2 (left | right)');
      let sigIndex = 0;
      let sheetInSig = 0;
      for (let s = 0; s < totalSheets; s += 1) {
        if (sheetInSig >= sheetsPerSig) {
          sigIndex += 1;
          sheetInSig = 0;
        }
        const base = sigIndex * sig + 1;
        const top = base + sig - 1;
        const fL = top - 2 * sheetInSig;
        const fR = base + 2 * sheetInSig;
        const bL = base + 2 * sheetInSig + 1;
        const bR = top - 2 * sheetInSig - 1;
        const fmtP = (n) => (n >= 1 && n <= content ? String(n) : 'blank');
        out.push(padR(String(sigIndex + 1), 5) + padR(String(s + 1), 7) + padR(fmtP(fL) + ' | ' + fmtP(fR), 30) + fmtP(bL) + ' | ' + fmtP(bR));
        sheetInSig += 1;
      }
      out.push('');
      out.push('CREEP PER SHEET');
      for (let i = 0; i < Math.min(sheetsPerSig, 8); i += 1) {
        const shift = (sheetsPerSig - 1 - i) * nn(v.creep, 0.4);
        out.push('  sheet ' + (i + 1) + ' of a signature: shift ' + nf(shift, 2) + ' mm toward the spine');
      }
      out.push('');
      out.push('COMMANDS');
      out.push('  # pdfjam produces the signatures directly');
      out.push('  pdfjam --booklet true --nup 2x1 --landscape --suffix booklet input.pdf');
      out.push('  # books with several signatures: split first, then impose each part');
      out.push('  qpdf input.pdf --pages . 1-' + sig + ' -- sig1.pdf');
      out.push('  pdfjam --booklet true --nup 2x1 --landscape sig1.pdf -o sig1-booklet.pdf');
      out.push('');
      out.push('PRINTING');
      out.push('  - Duplex on the ' + tt(v.duplex, 'short edge') + ' keeps both halves the same way up.');
      out.push('  - Print at 100 percent, then fold and staple through the spine before trimming.');
      out.push('  - ' + blank + ' blank page(s) are intentional: they make the last spread come out right.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-bookmarks',
    group: GP,
    cat: 'pdf',
    name: 'Bookmark Outline Builder',
    desc: 'Reads an indented outline with page numbers, checks the hierarchy and prints the outline array for the PDF.',
    fields: [
      { k: 'outline', l: 'Outline (indent 2 spaces per level, "| page")', t: 'textarea', v: 'Cover | 1\nIntroduction | 3\n  Scope | 4\n  Method | 6\nResults | 12\n  Table 1 | 13\n  Figure 2 | 15\nAppendix | 28', rows: 8 },
      { k: 'pages', l: 'Pages in the file', t: 'number', v: 30 },
      { k: 'indent', l: 'Spaces per level', t: 'number', v: 2 },
      { k: 'auto', l: 'Fill missing pages automatically?', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const raw = lines(v.outline);
      const pages = clampInt(v.pages, 1, 50000, 30);
      const per = Math.max(1, clampInt(v.indent, 1, 8, 2));
      const auto = on(v.auto);
      const entries = [];
      const problems = [];
      raw.forEach((line, i) => {
        const m = line.match(/^(\s*)(?:[-*]\s+)?(.*)$/);
        if (!m) return;
        const indentChars = m[1].replace(/\t/g, ' '.repeat(per)).length;
        let level = Math.floor(indentChars / per);
        let rest = m[2].trim();
        if (!rest.length) return;
        let page = null;
        const pm = rest.match(/^(.*?)\s*[|,;\t]\s*(\d+)\s*$/);
        if (pm) {
          rest = pm[1].trim();
          page = parseInt(pm[2], 10);
        }
        entries.push({ level, title: rest, page, line: i + 1 });
      });
      let prevPage = 1;
      entries.forEach((e, i) => {
        if (e.level > 0 && (i === 0 || entries[i - 1].level < e.level - 1)) {
          problems.push('line ' + e.line + ': level jumps from ' + (i === 0 ? 0 : entries[i - 1].level) + ' to ' + e.level);
        }
        if (e.page == null) {
          if (auto) {
            e.page = prevPage;
            e.filled = true;
          } else {
            problems.push('line ' + e.line + ': no page number');
            e.page = prevPage;
          }
        }
        if (e.page < 1 || e.page > pages) problems.push('line ' + e.line + ': page ' + e.page + ' is outside 1-' + pages);
        if (e.page < prevPage) problems.push('line ' + e.line + ': page ' + e.page + ' goes backwards from ' + prevPage);
        prevPage = e.page;
        if (!e.title.length) problems.push('line ' + e.line + ': empty title');
      });
      const depth = entries.reduce((m, e) => Math.max(m, e.level), 0) + 1;
      const out = [];
      out.push('BOOKMARK OUTLINE BUILDER');
      out.push(rule('='));
      out.push(label('Entries', String(entries.length)));
      out.push(label('Depth', depth + ' level' + (depth === 1 ? '' : 's')));
      out.push(label('Auto-filled pages', String(entries.filter((e) => e.filled).length)));
      out.push(label('Pages in file', String(pages)));
      out.push('');
      out.push('OUTLINE');
      entries.slice(0, 24).forEach((e) => {
        out.push('  ' + '  '.repeat(Math.min(e.level, 6)) + padL(String(e.page), 4) + '  ' + e.title + (e.filled ? '  [page inherited]' : ''));
      });
      if (entries.length > 24) out.push('  ... ' + (entries.length - 24) + ' more entries');
      out.push('');
      out.push('PROBLEMS');
      if (!problems.length) out.push('  none: levels step by one and pages never go backwards');
      else problems.slice(0, 12).forEach((p) => out.push('  [!!] ' + p));
      if (problems.length > 12) out.push('  ... ' + (problems.length - 12) + ' more');
      out.push('');
      out.push('OUTLINE ARRAY');
      out.push(JSON.stringify(entries.map((e) => ({ level: e.level, title: e.title, page: e.page })), null, 0));
      out.push('');
      out.push('APPLY');
      out.push('  # quick pass with pdftk, one entry per line of a simple text file');
      out.push('  # or with pikepdf:');
      out.push('  from pikepdf import Pdf, OutlineItem');
      out.push('  pdf = Pdf.open("input.pdf")');
      entries.slice(0, 3).forEach((e) => {
        out.push('  pdf.open_outline().root.append(OutlineItem(' + JSON.stringify(e.title) + ', ' + (e.page - 1) + '))');
      });
      out.push('  pdf.save("outlined.pdf")');
      out.push('');
      out.push('NOTES');
      out.push('  - Keep one top-level entry per chapter; a flat list of 40 siblings is unusable in a sidebar.');
      out.push('  - Page numbers are 1-based here and 0-based in most libraries; subtract one when coding.');
      out.push('  - Bookmarks survive reordering only if the pages are moved, not rebuilt.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-compare',
    group: GP,
    cat: 'pdf',
    name: 'PDF Text Version Compare',
    desc: 'Compares two pasted page texts line by line, reports added, removed and unchanged lines and scores how close the versions are.',
    fields: [
      { k: 'a', l: 'Version A (old)', t: 'textarea', v: 'Payment is due in 30 days.\nLate fee of 2 percent applies.\nGST at 18 percent is included.\nSupport: help@example.com', rows: 6 },
      { k: 'b', l: 'Version B (new)', t: 'textarea', v: 'Payment is due in 45 days.\nLate fee of 2 percent applies.\nGST at 18 percent is included.\nSupport: support@example.com\nReturns within 14 days.', rows: 6 },
      { k: 'case', l: 'Ignore case?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'pa', l: 'Pages in version A', t: 'number', v: 6 },
      { k: 'pb', l: 'Pages in version B', t: 'number', v: 7 }
    ],
    run: (v) => {
      const cs = on(v.case);
      const norm = (s) => (cs ? String(s) : String(s).toLowerCase());
      const A = lines(v.a);
      const B = lines(v.b);
      const pa = clampInt(v.pa, 1, 50000, 6);
      const pb = clampInt(v.pb, 1, 50000, 7);
      const count = (arr) => {
        const m = {};
        arr.forEach((l) => {
          const k = norm(l);
          m[k] = (m[k] || 0) + 1;
        });
        return m;
      };
      const ca = count(A);
      const cb = count(B);
      const common = Object.keys(ca).reduce((s, k) => s + Math.min(ca[k], cb[k] || 0), 0);
      const removed = A.length - common;
      const added = B.length - common;
      const sim = safeDiv(2 * common, A.length + B.length);
      const wordsA = Object.keys(count(list(v.a).map(norm)));
      const wordsB = Object.keys(count(list(v.b).map(norm)));
      const inter = wordsA.filter((w) => wordsB.indexOf(w) >= 0).length;
      const union = wordsA.length + wordsB.length - inter;
      const jac = safeDiv(inter, union);
      const out = [];
      out.push('PDF TEXT VERSION COMPARE');
      out.push(rule('='));
      out.push(label('Lines, A / B', A.length + ' / ' + B.length));
      out.push(label('Unchanged lines', String(common)));
      out.push(label('Removed in B', String(removed)));
      out.push(label('Added in B', String(added)));
      out.push(label('Line similarity', pct(sim, 1)));
      out.push(label('Word overlap (Jaccard)', pct(jac, 1)));
      out.push(label('Page delta', (pb - pa >= 0 ? '+' : '') + (pb - pa) + ' pages'));
      out.push('');
      out.push('REMOVED');
      const rem = A.filter((l) => {
        const k = norm(l);
        if (cb[k]) {
          cb[k] -= 1;
          return false;
        }
        return true;
      });
      if (!rem.length) out.push('  none');
      rem.slice(0, 8).forEach((l) => out.push('  - ' + l));
      const cb2 = count(B);
      const add = B.filter((l) => {
        const k = norm(l);
        if (ca[k]) {
          ca[k] -= 1;
          return false;
        }
        return true;
      });
      out.push('');
      out.push('ADDED');
      if (!add.length) out.push('  none');
      add.slice(0, 8).forEach((l) => out.push('  + ' + l));
      out.push('');
      out.push('READING');
      if (sim > 0.98) out.push('  Near identical: the change is a single clause or a contact detail.');
      else if (sim > 0.8) out.push('  Minor revision: commentary can quote the changed lines and ignore the rest.');
      else if (sim > 0.5) out.push('  Substantial rewrite: treat as a new version and re-read it in full.');
      else out.push('  Different documents: do not assume any clause carried over.');
      out.push('');
      out.push('COMMANDS FOR A REAL DIFF');
      out.push('  pdftotext -layout old.pdf a.txt && pdftotext -layout new.pdf b.txt');
      out.push('  diff -u a.txt b.txt | less');
      out.push('  # word level');
      out.push('  git diff --no-index --word-diff a.txt b.txt');
      out.push('');
      out.push('NOTE: this compares text only. A moved image, a changed logo or a swapped signature page will not appear.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-ocr',
    group: GP,
    cat: 'pdf',
    name: 'OCR Run Planner',
    desc: 'Checks scan resolution against the accuracy you need, estimates processing time and builds the render and tesseract pipeline.',
    fields: [
      { k: 'pages', l: 'Pages to recognise', t: 'number', v: 20 },
      { k: 'size', l: 'Page size', t: 'select', v: 'A4', opts: ['A4', 'A5', 'Letter', 'Legal'] },
      { k: 'dpi', l: 'Scan resolution (dpi)', t: 'number', v: 300 },
      { k: 'colour', l: 'Colour mode', t: 'select', v: 'gray', opts: ['bw', 'gray', 'colour'] },
      { k: 'lang', l: 'Language pack', t: 'text', v: 'eng' },
      { k: 'psm', l: 'Page layout', t: 'select', v: 'auto (psm 3)', opts: ['auto (psm 3)', 'single block (psm 6)', 'single line (psm 7)', 'sparse text (psm 11)'] },
      { k: 'density', l: 'Text on the page', t: 'select', v: 'normal', opts: ['sparse', 'normal', 'dense'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 20000, 20);
      const ps = paper(v.size);
      const dpi = clamp(nn(v.dpi, 300), 72, 1200);
      const colour = tt(v.colour, 'gray').toLowerCase();
      const lang = tt(v.lang, 'eng');
      const psm = tt(v.psm, 'auto (psm 3)');
      const psmNum = psm.indexOf('psm 6') >= 0 ? 6 : psm.indexOf('psm 7') >= 0 ? 7 : psm.indexOf('psm 11') >= 0 ? 11 : 3;
      const density = tt(v.density, 'normal').toLowerCase();
      const inW = ps[0] / 25.4;
      const inH = ps[1] / 25.4;
      const pxW = inW * dpi;
      const pxH = inH * dpi;
      const mp = (pxW * pxH) / 1e6;
      const bpp = colour === 'bw' ? 1 : colour === 'gray' ? 8 : 24;
      const pageBytes = (pxW * pxH * bpp) / 8;
      const secPerPage = mp * (density === 'dense' ? 2.4 : density === 'sparse' ? 0.9 : 1.5);
      const minutes = (secPerPage * pages) / 60;
      const accuracy = dpi >= 400 ? 'very high' : dpi >= 300 ? 'high' : dpi >= 220 ? 'usable' : dpi >= 160 ? 'poor' : 'unreliable';
      const out = [];
      out.push('OCR RUN PLANNER');
      out.push(rule('='));
      out.push(label('Pages', String(pages) + ' at ' + tt(v.size, 'A4')));
      out.push(label('Pixels per page', nf(pxW, 0) + ' x ' + nf(pxH, 0) + ' px = ' + nf(mp, 1) + ' MP'));
      out.push(label('Raster size per page', bytes(pageBytes) + ' at ' + bpp + ' bpp'));
      out.push(label('Whole job as images', bytes(pageBytes * pages)));
      out.push(label('Expected accuracy', accuracy + ' at ' + nf(dpi, 0) + ' dpi'));
      out.push(label('Recognition time', nf(minutes, 1) + ' min (' + nf(secPerPage, 2) + ' s per page on one core)'));
      out.push(label('Searchable PDF', nf(pages * (0.05 + mp * 0.012), 1) + ' MB estimated'));
      out.push('');
      out.push('DPI VERDICT');
      if (dpi < 200) out.push('  [!!] Below 200 dpi small print merges; rescan at 300 rather than upscale.');
      else if (dpi < 300) out.push('  [i] 220-299 dpi is workable for 10 pt body text, not for footnotes.');
      else if (dpi <= 450) out.push('  [ok] 300-450 dpi is the sweet spot: clean glyphs without huge files.');
      else out.push('  [i] Above 450 dpi adds time and no accuracy for normal print.');
      out.push('');
      out.push('PIPELINE');
      out.push('  # 1. render each page at the chosen resolution');
      out.push('  pdftoppm -r ' + nf(dpi, 0) + (colour === 'gray' ? ' -gray' : colour === 'bw' ? ' -mono' : ' -png') + ' -png input.pdf scan');
      out.push('  # 2. recognise, writing a searchable PDF plus a text sidecar');
      out.push('  for f in scan-*.png; do tesseract "$f" "${f%.png}" -l ' + lang + ' --psm ' + psmNum + ' pdf txt; done');
      out.push('  # 3. join the page PDFs');
      out.push('  qpdf --empty --pages scan-*.pdf -- searchable.pdf');
      out.push('  # 4. deskew first if the scan is tilted');
      out.push('  magick scan-01.png -deskew 40% -sharpen 0x1 clean-01.png');
      out.push('');
      out.push('TUNING');
      out.push('  - Language pack "' + lang + '": install the traineddata before the run (apt install tesseract-ocr-' + lang + ').');
      out.push('  - psm ' + psmNum + ' suits this layout; sparse text (11) finds headers and stamps on an otherwise blank page.');
      out.push('  - Two columns need -psm 1 or a crop per column; auto splits them mid-line.');
      out.push('  - Binarise to 1 bpp only after deskew, otherwise the speckle becomes hard edges.');
      out.push('  - Always proof ' + Math.min(pages, 5) + ' random pages against the image; OCR errors cluster in tables and stamps.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-overlay',
    group: GP,
    cat: 'pdf',
    name: 'Overlay and Stamp Placement',
    desc: 'Positions a stamp or letterhead on the page for any of nine anchors, with the rotated bounding box and the multistamp command.',
    fields: [
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'ow', l: 'Overlay width (mm)', t: 'number', v: 120 },
      { k: 'oh', l: 'Overlay height (mm)', t: 'number', v: 40 },
      { k: 'anchor', l: 'Anchor', t: 'select', v: 'center', opts: ['top left', 'top center', 'top right', 'center left', 'center', 'center right', 'bottom left', 'bottom center', 'bottom right'] },
      { k: 'margin', l: 'Margin from the edge (mm)', t: 'number', v: 12 },
      { k: 'rot', l: 'Rotation (degrees)', t: 'number', v: 0 },
      { k: 'op', l: 'Opacity (%)', t: 'number', v: 100 },
      { k: 'pages', l: 'Pages to stamp', t: 'number', v: 20 },
      { k: 'mode', l: 'Layer', t: 'select', v: 'background', opts: ['background', 'foreground'] }
    ],
    run: (v) => {
      const pw = Math.max(40, nn(v.pw, 210));
      const ph = Math.max(40, nn(v.ph, 297));
      const ow = clamp(nn(v.ow, 120), 5, pw * 2);
      const oh = clamp(nn(v.oh, 40), 5, ph * 2);
      const anchor = tt(v.anchor, 'center').toLowerCase();
      const marg = clamp(nn(v.margin, 12), 0, Math.min(pw, ph) / 3);
      const rot = ((nn(v.rot, 0) % 360) + 360) % 360;
      const op = clamp(nn(v.op, 100), 1, 100);
      const pages = clampInt(v.pages, 1, 50000, 20);
      const rad = (rot * Math.PI) / 180;
      const bw = Math.abs(ow * Math.cos(rad)) + Math.abs(oh * Math.sin(rad));
      const bh = Math.abs(ow * Math.sin(rad)) + Math.abs(oh * Math.cos(rad));
      let x = (pw - bw) / 2;
      let y = (ph - bh) / 2;
      if (anchor.indexOf('left') >= 0) x = marg;
      if (anchor.indexOf('right') >= 0) x = pw - marg - bw;
      if (anchor.indexOf('top') >= 0) y = marg;
      if (anchor.indexOf('bottom') >= 0) y = ph - marg - bh;
      if (anchor === 'center') {
        x = (pw - bw) / 2;
        y = (ph - bh) / 2;
      }
      const fits = x >= -0.01 && y >= -0.01 && x + bw <= pw + 0.01 && y + bh <= ph + 0.01;
      const out = [];
      out.push('OVERLAY AND STAMP PLACEMENT');
      out.push(rule('='));
      out.push(label('Page', nf(pw, 1) + ' x ' + nf(ph, 1) + ' mm'));
      out.push(label('Artwork', nf(ow, 1) + ' x ' + nf(oh, 1) + ' mm at ' + nf(rot, 0) + ' deg'));
      out.push(label('Bounding box after rotation', nf(bw, 1) + ' x ' + nf(bh, 1) + ' mm'));
      out.push(label('Anchor', anchor + ', ' + nf(marg, 1) + ' mm inset'));
      out.push(label('Opacity', nf(op, 0) + '%'));
      out.push(label('Layering', tt(v.mode, 'background')));
      out.push('');
      out.push('PLACEMENT, top-left origin in mm');
      out.push('  x = ' + nf(x, 1) + '   y = ' + nf(y, 1));
      out.push('  right edge = ' + nf(x + bw, 1) + '   bottom edge = ' + nf(y + bh, 1));
      out.push('');
      out.push('PLACEMENT, PDF points, bottom-left origin');
      out.push('  x = ' + nf(mmPt(x), 1) + '   y = ' + nf(mmPt(ph - y - bh), 1));
      out.push('  w = ' + nf(mmPt(bw), 1) + '   h = ' + nf(mmPt(bh), 1));
      out.push('  rotation origin = ' + nf(mmPt(x + bw / 2), 1) + ', ' + nf(mmPt(ph - y - bh / 2), 1) + ' (centre of the box)');
      out.push('');
      out.push('FIT');
      out.push('  ' + (fits ? '[ok] the rotated box sits inside the trim' : '[!!] the box crosses the trim: reduce the size or the inset'));
      out.push('  ' + label('Coverage', pct(safeDiv(bw * bh, pw * ph), 1) + ' of the page'));
      const textEst = Math.floor((bw - marg) / 3.2);
      out.push('  ' + label('Readable text on the stamp', 'about ' + Math.max(0, textEst) + ' characters per line at 8 pt'));
      out.push('');
      out.push('COMMANDS');
      out.push('  # one page overlay, repeated on the whole document');
      out.push('  pdftk input.pdf ' + (tt(v.mode, 'background') === 'foreground' ? 'multistamp' : 'multibackground') + ' overlay.pdf output stamped.pdf');
      out.push('  # build the overlay page at the right size');
      out.push('  gs -o overlay.pdf -sDEVICE=pdfwrite -g' + nf(mmPt(pw) * 4, 0) + 'x' + nf(mmPt(ph) * 4, 0) + ' -dFIXEDMEDIA -c "<</PageOffset [0 0]>> setpagedevice" -f art.pdf');
      out.push('  # qpdf route when the overlay is already page sized');
      out.push('  qpdf input.pdf --overlay overlay.pdf -- stamped.pdf');
      out.push('');
      out.push('NOTES');
      out.push('  - pdftk multistamp applies page 1 of the overlay to every page; a different overlay per page needs a loop.');
      out.push('  - A rotated stamp needs /Rotate 0 on the page or it comes out twice turned.');
      out.push('  - Keep a background stamp under the text so small print stays legible; foreground stamps need a low opacity.');
      out.push('  - ' + pages + ' pages will share the same overlay, so avoid a date on the stamp itself.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-dark-mode',
    group: GP,
    cat: 'pdf',
    name: 'Dark Mode Converter',
    desc: 'Inverts paper and ink sensibly, checks the resulting contrast against WCAG and warns about images and printing.',
    fields: [
      { k: 'fg', l: 'Text colour (hex)', t: 'text', v: '#111111' },
      { k: 'bg', l: 'Page colour (hex)', t: 'text', v: '#FFFFFF' },
      { k: 'mode', l: 'Conversion', t: 'select', v: 'invert', opts: ['invert', 'dim to grey', 'high contrast'] },
      { k: 'img', l: 'Images', t: 'select', v: 'dim', opts: ['keep', 'dim', 'invert'] },
      { k: 'pages', l: 'Pages', t: 'number', v: 40 },
      { k: 'size', l: 'Font size (pt)', t: 'number', v: 11 }
    ],
    run: (v) => {
      const hexOf = (s, fb) => {
        const raw = String(s == null ? '' : s).replace(/[^0-9a-fA-F]/g, '');
        if (raw.length === 3) return [parseInt(raw[0] + raw[0], 16), parseInt(raw[1] + raw[1], 16), parseInt(raw[2] + raw[2], 16)];
        if (raw.length >= 6) return [parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16)];
        return fb;
      };
      const fg = hexOf(v.fg, [17, 17, 17]);
      const bg = hexOf(v.bg, [255, 255, 255]);
      const mode = tt(v.mode, 'invert').toLowerCase();
      const img = tt(v.img, 'dim').toLowerCase();
      const pages = clampInt(v.pages, 1, 50000, 40);
      const size = clamp(nn(v.size, 11), 5, 36);
      const lumFg = relLum(fg[0], fg[1], fg[2]);
      const lumBg = relLum(bg[0], bg[1], bg[2]);
      const before = contrast(lumFg, lumBg);
      let nf2;
      let nb;
      if (mode === 'invert') {
        nf2 = [255 - fg[0], 255 - fg[1], 255 - fg[2]];
        nb = [255 - bg[0], 255 - bg[1], 255 - bg[2]];
      } else if (mode === 'dim to grey') {
        nf2 = [225, 225, 225];
        nb = [24, 24, 24];
      } else {
        nf2 = [255, 255, 255];
        nb = [0, 0, 0];
      }
      const after = contrast(relLum(nf2[0], nf2[1], nf2[2]), relLum(nb[0], nb[1], nb[2]));
      const hex2 = (c) => '#' + hex(c[0]) + hex(c[1]) + hex(c[2]);
      const out = [];
      out.push('DARK MODE CONVERTER');
      out.push(rule('='));
      out.push(label('Current pair', hex2(fg) + ' on ' + hex2(bg)));
      out.push(label('Contrast now', nf(before, 2) + ':1 ' + (before >= 4.5 ? '[ok]' : '[low for body text]')));
      out.push(label('Converted pair', hex2(nf2) + ' on ' + hex2(nb)));
      out.push(label('Contrast after', nf(after, 2) + ':1 ' + (after >= 4.5 ? '[ok]' : after >= 3 ? '[large text only]' : '[fails]')));
      out.push(label('Ink saved', pct(1 - relLum(nb[0], nb[1], nb[2]), 0) + ' of the page area goes dark'));
      out.push(label('Images', img));
      out.push('');
      out.push('WHY NOT A PLAIN NEGATE');
      out.push('  - A straight invert turns photographs into negatives and coloured logos into their opposite.');
      out.push('  - ' + (img === 'invert' ? 'Inverting images: expect unnatural skin tones and a heavy file after recompression.' : 'Keeping or dimming images avoids negative-looking photos.'));
      out.push('  - Pure black on pure white flips to pure white on pure black, which haloes badly on OLED at night.');
      out.push('  - A slightly lifted background (' + hex2([Math.min(255, nb[0] + 12), Math.min(255, nb[1] + 12), Math.min(255, nb[2] + 12)]) + ') reduces smearing when scrolling.');
      out.push('');
      out.push('READING SETTINGS');
      out.push('  ' + label('Font size', nf(size, 1) + ' pt is ' + (size >= 12 ? 'comfortable in the dark' : 'small for a dark screen; try 13-14 pt')));
      out.push('  ' + label('Line length', nf(clamp(66, 45, 90), 0) + ' characters is the readable band'));
      out.push('  ' + label('Pages affected', String(pages)));
      out.push('');
      out.push('COMMANDS');
      out.push('  # invert the page content, keep images as they are');
      out.push('  gs -sDEVICE=pdfwrite -dNOPAUSE -dBATCH -sOutputFile=dark.pdf \\');
      out.push('     -c "<</Install {1 1 1 setrgbcolor 0 0 1000 1000 rectfill}>> setpagedevice" -f input.pdf');
      out.push('  # raster route with real control over images');
      out.push('  magick -density 200 input.pdf -colorspace gray -negate -level 8%,92% dark-%03d.png');
      out.push('  magick dark-*.png -quality 85 dark.pdf');
      out.push('  # screen reading only, no file change');
      out.push('  /* CSS: filter: invert(1) hue-rotate(180deg); */');
      out.push('');
      out.push('WARNINGS');
      out.push('  - Never send a dark version to a printer: it uses a full page of toner per sheet.');
      out.push('  - Colour-coded charts lose meaning when hue is rotated; check any figure with a legend.');
      out.push('  - Scanned pages with a grey cast come out muddy after inversion; level the scan first.');
      out.push('  - Keep the original file: dark mode is a reading copy, not an archive copy.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-to-ppt',
    group: GP,
    cat: 'pdf',
    name: 'PDF to Slides Planner',
    desc: 'Fits each page onto a slide, reports the letterbox or crop, the pixels needed and the size of the finished deck.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 30 },
      { k: 'aspect', l: 'Slide size', t: 'select', v: '16:9', opts: ['16:9', '4:3'] },
      { k: 'pw', l: 'Source page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Source page height (mm)', t: 'number', v: 297 },
      { k: 'fit', l: 'Fit mode', t: 'select', v: 'contain', opts: ['contain', 'cover'] },
      { k: 'dpi', l: 'Image resolution (dpi)', t: 'number', v: 150 },
      { k: 'title', l: 'Add a title slide?', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 5000, 30);
      const aspect = tt(v.aspect, '16:9');
      const pw = Math.max(20, nn(v.pw, 210));
      const ph = Math.max(20, nn(v.ph, 297));
      const fit = tt(v.fit, 'contain').toLowerCase();
      const dpi = clamp(nn(v.dpi, 150), 72, 600);
      const sw = aspect === '4:3' ? 254 : 338.7;
      const sh = 190.5;
      const contain = Math.min(sw / pw, sh / ph);
      const cover = Math.max(sw / pw, sh / ph);
      const scale = fit === 'cover' ? cover : contain;
      const drawW = pw * scale;
      const drawH = ph * scale;
      const pxW = (sw / 25.4) * dpi;
      const pxH = (sh / 25.4) * dpi;
      const slideBytes = (pxW * pxH * 0.9) / 8;
      const slides = pages + (on(v.title) ? 1 : 0);
      const out = [];
      out.push('PDF TO SLIDES PLANNER');
      out.push(rule('='));
      out.push(label('Slide', aspect + ' = ' + nf(sw, 1) + ' x ' + nf(sh, 1) + ' mm (' + nf(sw / 25.4, 2) + ' x ' + nf(sh / 25.4, 2) + ' in)'));
      out.push(label('Source page', nf(pw, 1) + ' x ' + nf(ph, 1) + ' mm, ratio ' + nf(pw / ph, 3)));
      out.push(label('Fit mode', fit));
      out.push(label('Scale', pct(scale, 1)));
      out.push(label('Placed size', nf(drawW, 1) + ' x ' + nf(drawH, 1) + ' mm'));
      out.push(label('Letterbox', fit === 'cover' ? 'none, edges cropped' : nf(Math.max(0, sw - drawW), 1) + ' mm side bars, ' + nf(Math.max(0, sh - drawH), 1) + ' mm top and bottom'));
      out.push(label('Edge content lost', fit === 'cover' ? pct(1 - (sw * sh) / (drawW * drawH), 1) : 'none'));
      out.push(label('Pixels per slide', nf(pxW, 0) + ' x ' + nf(pxH, 0)));
      out.push(label('Image per slide', bytes(slideBytes)));
      out.push(label('Deck', slides + ' slides, ' + bytes(slideBytes * pages) + ' of images'));
      out.push('');
      out.push('LAYOUT');
      const x = (sw - drawW) / 2;
      const y = (sh - drawH) / 2;
      out.push('  left = ' + nf(x, 1) + ' mm   top = ' + nf(y, 1) + ' mm   width = ' + nf(drawW, 1) + ' mm   height = ' + nf(drawH, 1) + ' mm');
      out.push('  A portrait page on a widescreen slide is legible only above ' + nf(90 / scale, 0) + ' percent font size on the original.');
      out.push('');
      out.push('COMMANDS');
      out.push('  pdftoppm -jpeg -r ' + nf(dpi, 0) + ' -jpegopt quality=88 input.pdf slide');
      out.push('  # python-pptx, one page image per slide');
      out.push('  from pptx import Presentation');
      out.push('  from pptx.util import Emu');
      out.push('  prs = Presentation(); prs.slide_width = Emu(int(' + nf(sw / 25.4, 3) + ' * 914400)); prs.slide_height = Emu(int(' + nf(sh / 25.4, 3) + ' * 914400))');
      out.push('  for i in range(1, ' + (pages + 1) + '):');
      out.push('      s = prs.slides.add_slide(prs.slide_layouts[6])');
      out.push('      s.shapes.add_picture(f"slide-{i:02d}.jpg", Emu(0), Emu(0), width=prs.slide_width, height=prs.slide_height)');
      out.push('  prs.save("deck.pptx")');
      out.push('');
      out.push('NOTES');
      out.push('  - Slides built this way are pictures: nobody can edit the words, so keep the PDF as the master.');
      out.push('  - 150 dpi is fine for a projector; 200 dpi if the deck will be printed as a handout.');
      out.push('  - One page per slide is the only safe rule; 2-up makes body text unreadable at the back of a room.');
      out.push('  - Covers (' + pages + ' pages) at this resolution will make a roughly ' + bytes(slideBytes * pages + 300000) + ' file.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-to-word',
    group: GP,
    cat: 'pdf',
    name: 'PDF to Word Estimator',
    desc: 'Predicts how much of the text will come back editable, the repair time and the DOCX size before you run the conversion.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 25 },
      { k: 'size', l: 'PDF size (MB)', t: 'number', v: 6.5 },
      { k: 'cols', l: 'Columns per page', t: 'number', v: 1 },
      { k: 'tables', l: 'Tables on a typical page', t: 'number', v: 1 },
      { k: 'imgs', l: 'Images per page', t: 'number', v: 2 },
      { k: 'font', l: 'Fonts embedded?', t: 'select', v: 'yes', opts: ['yes', 'no', 'subset only'] },
      { k: 'kind', l: 'Where the PDF came from', t: 'select', v: 'Word export', opts: ['Word export', 'InDesign export', 'scanned', 'web print'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 5000, 25);
      const size = Math.max(0.05, nn(v.size, 6.5));
      const cols = clampInt(v.cols, 1, 4, 1);
      const tables = clamp(nn(v.tables, 1), 0, 20);
      const imgs = clamp(nn(v.imgs, 2), 0, 30);
      const font = tt(v.font, 'yes').toLowerCase();
      const kind = tt(v.kind, 'Word export').toLowerCase();
      let editable = kind === 'word export' ? 0.92 : kind === 'indesign export' ? 0.78 : kind === 'scanned' ? 0.05 : 0.7;
      editable -= (cols - 1) * 0.1;
      editable -= Math.min(0.3, tables * 0.04);
      editable -= Math.min(0.2, imgs * 0.01);
      if (font.indexOf('subset') >= 0) editable -= 0.08;
      if (font === 'no') editable -= 0.05;
      editable = clamp(editable, 0.02, 0.98);
      const minutes = (1 - editable) * pages * 5 + tables * pages * 0.6;
      const docxMB = size * (0.35 + editable * 0.3);
      const out = [];
      out.push('PDF TO WORD ESTIMATOR');
      out.push(rule('='));
      out.push(label('Source', tt(v.kind, 'Word export') + ', ' + pages + ' pages, ' + nf(size, 2) + ' MB'));
      out.push(label('Layout', cols + ' column(s), ' + nf(tables, 1) + ' tables, ' + nf(imgs, 1) + ' images per page'));
      out.push(label('Fonts', font));
      out.push('');
      out.push(label('Editable text recovery', pct(editable, 0)));
      out.push(label('Repair time', nf(minutes, 0) + ' min (about ' + nf(safeDiv(minutes, pages), 1) + ' min per page)'));
      out.push(label('DOCX size', nf(docxMB, 1) + ' MB'));
      out.push(label('Fidelity', editable > 0.85 ? 'high' : editable > 0.6 ? 'good, expect redrawn tables' : editable > 0.3 ? 'partial, plan a rebuild' : 'poor, you are retyping'));
      out.push('');
      out.push('WHAT SURVIVES');
      out.push('  ' + (editable > 0.5 ? '[ok]' : '[!!]') + ' Paragraphs become text boxes only if the source had real text objects.');
      out.push('  ' + (tables > 0 ? '[i] ' : '[ok] ') + (tables > 0 ? nf(tables * pages, 0) + ' tables: expect merged cells to split and borders to double.' : 'No tables to repair.'));
      out.push('  ' + (cols > 1 ? '[!!] ' + cols + ' columns usually reflow into one; check the reading order row by row.' : '[ok] Single column keeps its order.'));
      out.push('  ' + (imgs > 0 ? '[i] ' + nf(imgs * pages, 0) + ' images arrive as separate objects, often as PNG at screen dpi.' : '[ok] No images to relink.'));
      out.push('  [i] Headers, footers and page numbers land in the body text and must be moved into the real header.');
      out.push('');
      out.push('COMMAND');
      out.push('  soffice --headless --infilter="writer_pdf_import" --convert-to docx:"MS Word 2007 XML" input.pdf');
      out.push('  # keep the original name pattern and convert in a scratch directory');
      out.push('  mkdir -p out && soffice --headless --outdir out --convert-to docx input.pdf');
      out.push('');
      out.push('FIX ORDER');
      out.push('  1. Clear direct formatting and reapply styles; every paragraph is "Default" after import.');
      out.push('  2. Rebuild tables from the original data, not by patching the imported grid.');
      out.push('  3. Re-place images at their intended size, then re-check the resolution.');
      out.push('  4. Add real headers, footers and a page-number field.');
      out.push('  5. Compare against the PDF page by page before circulating.');
      out.push('');
      out.push('NOTE: for a scan, run OCR first; importing a picture page into Word gives an image and no text at all.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-annotate',
    group: GP,
    cat: 'pdf',
    name: 'Annotation Layout Planner',
    desc: 'Spaces review notes down the margin without overlap, checks they stay on the page and prints the rectangle list.',
    fields: [
      { k: 'count', l: 'Notes per page', t: 'number', v: 5 },
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'nw', l: 'Note width (mm)', t: 'number', v: 40 },
      { k: 'nh', l: 'Note height (mm)', t: 'number', v: 18 },
      { k: 'margin', l: 'Margin (mm)', t: 'number', v: 10 },
      { k: 'type', l: 'Annotation type', t: 'select', v: 'sticky note', opts: ['sticky note', 'highlight', 'stamp', 'comment box'] },
      { k: 'pages', l: 'Pages in the file', t: 'number', v: 12 }
    ],
    run: (v) => {
      const count = clampInt(v.count, 1, 40, 5);
      const pw = Math.max(50, nn(v.pw, 210));
      const ph = Math.max(50, nn(v.ph, 297));
      const nw = clamp(nn(v.nw, 40), 8, pw / 2);
      const nh = clamp(nn(v.nh, 18), 6, ph / 2);
      const marg = clamp(nn(v.margin, 10), 0, Math.min(pw, ph) / 4);
      const type = tt(v.type, 'sticky note');
      const pages = clampInt(v.pages, 1, 50000, 12);
      const usableH = ph - marg * 2;
      const perCol = Math.max(1, Math.floor((usableH + 2) / (nh + 2)));
      const columns = Math.ceil(count / perCol);
      const step = count > 1 ? Math.min(nh + 2, (usableH - nh) / Math.max(1, Math.min(count, perCol) - 1)) : 0;
      const out = [];
      out.push('ANNOTATION LAYOUT PLANNER');
      out.push(rule('='));
      out.push(label('Type', type));
      out.push(label('Notes', count + ' per page over ' + pages + ' pages = ' + count * pages + ' total'));
      out.push(label('Note size', nf(nw, 1) + ' x ' + nf(nh, 1) + ' mm'));
      out.push(label('Per column', String(perCol)));
      out.push(label('Columns needed', String(columns)));
      out.push(label('Vertical step', nf(step, 1) + ' mm'));
      out.push('');
      out.push('RECTANGLES, PDF points, bottom-left origin');
      for (let i = 0; i < Math.min(count, 12); i += 1) {
        const col = Math.floor(i / perCol);
        const row = i % perCol;
        const x = pw - marg - nw - col * (nw + 3);
        const y = marg + row * step;
        out.push('  note ' + padL(String(i + 1), 2) + ': [' + nf(mmPt(x), 1) + ', ' + nf(mmPt(y), 1) + ', ' + nf(mmPt(x + nw), 1) + ', ' + nf(mmPt(y + nh), 1) + ']');
      }
      if (count > 12) out.push('  ... ' + (count - 12) + ' more');
      const overflow = Math.max(0, count - perCol * Math.floor((pw - marg * 2 + 3) / (nw + 3)));
      out.push('');
      out.push('FIT');
      out.push('  ' + (overflow > 0 ? '[!!] ' + overflow + ' notes do not fit on the page: raise the count per column or shrink the note' : '[ok] every note fits inside the margins'));
      out.push('  ' + label('Coverage', pct(safeDiv(count * nw * nh, pw * ph), 1) + ' of the page'));
      out.push('  ' + label('Gutter left for text', nf(Math.max(0, pw - marg * 2 - columns * (nw + 3)), 1) + ' mm'));
      out.push('');
      out.push('COLOUR AND FLAGS');
      const flags = type === 'highlight' ? '/QuadPoints needed, no icon' : type === 'sticky note' ? '/Name /Comment, /Open false' : type === 'stamp' ? '/Name /Approved or /Draft' : '/BS border width 1';
      out.push('  ' + flags);
      out.push('  /F 4 keeps the annotation visible on screen and printable');
      out.push('  /C [1 0.85 0] for review notes, [1 0 0] for blockers');
      out.push('');
      out.push('APPLY');
      out.push('  from pikepdf import Pdf, Dictionary, Array, Name');
      out.push('  pdf = Pdf.open("input.pdf")');
      out.push('  annot = pdf.make_indirect(Dictionary(Type=Name.Annot, Subtype=Name.Text,');
      out.push('      Rect=Array([' + nf(mmPt(pw - marg - nw), 1) + ', ' + nf(mmPt(marg), 1) + ', ' + nf(mmPt(pw - marg), 1) + ', ' + nf(mmPt(marg + nh), 1) + ']),');
      out.push('      Contents="Review note", Name=Name.Comment, F=4, C=Array([1, 0.85, 0])))');
      out.push('  pdf.pages[0].Annots = Array([annot])');
      out.push('  pdf.save("annotated.pdf")');
      out.push('');
      out.push('NOTES');
      out.push('  - Keep notes off the text column: a callout over a paragraph hides the very words it comments on.');
      out.push('  - More than ' + perCol + ' notes in a column needs a numbered marker plus a separate comment list.');
      out.push('  - Flattening later bakes the notes into the page and loses the reply threads.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-attachments',
    group: GP,
    cat: 'pdf',
    name: 'PDF Attachment Budget',
    desc: 'Sizes a set of embedded files with base64 overhead, lists them for the attach command and builds a checksum manifest.',
    fields: [
      { k: 'files', l: 'Files to embed (name, KB per line)', t: 'textarea', v: 'terms.pdf, 480\nprice-list.xlsx, 220\nsite-plan.dwg, 3400\nphoto.jpg, 1450', rows: 5 },
      { k: 'pdfsize', l: 'Host PDF size (MB)', t: 'number', v: 2.4 },
      { k: 'compress', l: 'Compress inside the PDF?', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const rows = lines(v.files).map((l) => {
        const parts = cells(l);
        const name = tt(parts[0], 'file');
        const kb = Math.max(0, nn(parts[1], 0));
        return { name, kb };
      }).filter((r) => r.name.length > 0);
      const host = Math.max(0, nn(v.pdfsize, 2.4));
      const compress = on(v.compress);
      const rawKB = rows.reduce((s, r) => s + r.kb, 0);
      const embeddedKB = rawKB * (compress ? 1.02 : 1.37);
      const out = [];
      out.push('PDF ATTACHMENT BUDGET');
      out.push(rule('='));
      out.push(label('Files', String(rows.length)));
      out.push(label('Raw payload', bytes(rawKB * 1024)));
      out.push(label('Inside the PDF', bytes(embeddedKB * 1024) + (compress ? ' (deflated, 2% overhead)' : ' (stored, base64 37% overhead)')));
      out.push(label('Host PDF', nf(host, 2) + ' MB'));
      out.push(label('Result size', nf(host + embeddedKB / 1024, 2) + ' MB'));
      out.push(label('Growth', pct(safeDiv(embeddedKB / 1024, host), 0) + ' of the host'));
      out.push('');
      out.push(padR('FILE', 26) + padR('SIZE', 11) + 'SHARE');
      rows.slice(0, 15).forEach((r) => {
        out.push(padR(r.name.length > 24 ? r.name.slice(0, 23) + '.' : r.name, 26) + padR(bytes(r.kb * 1024), 11) + pct(safeDiv(r.kb, Math.max(1, rawKB)), 1));
      });
      if (rows.length > 15) out.push('  ... ' + (rows.length - 15) + ' more');
      const biggest = rows.slice().sort((a, b) => b.kb - a.kb)[0];
      out.push('');
      out.push('ATTENTION');
      if (biggest) out.push('  - Largest item: ' + biggest.name + ' at ' + bytes(biggest.kb * 1024) + (biggest.kb > 5000 ? ' - consider a link instead of an embed' : ''));
      if (host + embeddedKB / 1024 > 25) out.push('  [!!] Above 25 MB many mail gateways reject the file outright.');
      if (rows.some((r) => /\.(exe|js|vbs|bat)$/i.test(r.name))) out.push('  [!!] Executable attachments are stripped or quarantined by most mail filters.');
      out.push('  - Attachments are invisible in print and in most phone viewers.');
      out.push('');
      out.push('COMMANDS');
      out.push('  pdftk host.pdf attach_files ' + rows.slice(0, 4).map((r) => r.name).join(' ') + ' output packed.pdf');
      out.push('  # qpdf, one attachment per call');
      rows.slice(0, 3).forEach((r) => out.push('  qpdf packed.pdf --add-attachment "' + r.name + '" -- packed2.pdf'));
      out.push('  # list what is inside');
      out.push('  pdfdetach -list packed.pdf');
      out.push('  # extract them all again');
      out.push('  pdfdetach -saveall packed.pdf');
      out.push('');
      out.push('MANIFEST (sha256 after attaching)');
      rows.slice(0, 4).forEach((r) => out.push('  ' + r.name + '  ' + '0'.repeat(16) + '...  verify with: pdfdetach -save 1 -o out/' + r.name));
      out.push('');
      out.push('NOTES');
      out.push('  - Compression inside a PDF is applied per attachment; a JPEG will barely shrink.');
      out.push('  - Attachment names must be unique; a duplicate silently overwrites in some tools.');
      out.push('  - Keep the total under ' + nf(safeDiv(embeddedKB, 1024), 1) + ' MB and email the link for anything larger.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-sanitize',
    group: GP,
    cat: 'pdf',
    name: 'PDF Sanitizer Scorecard',
    desc: 'Scores what a PDF leaks before sharing, prices each removal in size and build the clean-up commands.',
    fields: [
      { k: 'meta', l: 'Document metadata (author, title, tool)', t: 'select', v: 'remove', opts: ['keep', 'remove'] },
      { k: 'xmp', l: 'XMP packet and edit history', t: 'select', v: 'remove', opts: ['keep', 'remove'] },
      { k: 'js', l: 'JavaScript and launch actions', t: 'select', v: 'remove', opts: ['keep', 'remove'] },
      { k: 'attach', l: 'Embedded files', t: 'select', v: 'remove', opts: ['keep', 'remove'] },
      { k: 'forms', l: 'Filled form values', t: 'select', v: 'remove', opts: ['keep', 'remove'] },
      { k: 'thumbs', l: 'Page thumbnails', t: 'select', v: 'remove', opts: ['keep', 'remove'] },
      { k: 'ocg', l: 'Hidden layers (OCG)', t: 'select', v: 'remove', opts: ['keep', 'remove'] },
      { k: 'size', l: 'File size (MB)', t: 'number', v: 7.8 },
      { k: 'pages', l: 'Pages', t: 'number', v: 18 }
    ],
    run: (v) => {
      const items = [
        { k: 'meta', label: 'Metadata dictionary', risk: 2, save: 0.001, why: 'author, company and original file path' },
        { k: 'xmp', label: 'XMP packet', risk: 2, save: 0.002, why: 'software versions and sometimes full edit history' },
        { k: 'js', label: 'JavaScript actions', risk: 4, save: 0.001, why: 'script that runs on open, blocked by most readers now' },
        { k: 'attach', label: 'Embedded files', risk: 3, save: 0.35, why: 'the source spreadsheet may be attached to the report' },
        { k: 'forms', label: 'Form field values', risk: 3, save: 0.001, why: 'answers stay readable in the field dictionary' },
        { k: 'thumbs', label: 'Page thumbnails', risk: 1, save: 0.06, why: 'low resolution copies of every page' },
        { k: 'ocg', label: 'Hidden layers', risk: 4, save: 0.02, why: 'content switched off but still in the file' }
      ];
      const size = Math.max(0.05, nn(v.size, 7.8));
      const pages = clampInt(v.pages, 1, 50000, 18);
      let riskBefore = 0;
      let riskAfter = 0;
      let saveKB = 0;
      const out = [];
      out.push('PDF SANITIZER SCORECARD');
      out.push(rule('='));
      out.push(label('File', pages + ' pages, ' + nf(size, 2) + ' MB'));
      out.push('');
      out.push(padR('ITEM', 26) + padR('ACTION', 9) + padR('RISK', 6) + 'SAVES');
      items.forEach((it) => {
        const act = tt(v[it.k], 'remove').toLowerCase();
        riskBefore += it.risk;
        if (act !== 'remove') riskAfter += it.risk;
        else saveKB += it.save * 1024 * size * 0.1;
        out.push(padR(it.label, 26) + padR(act, 9) + padR(act === 'remove' ? '-' : 'kept', 6) + (act === 'remove' ? bytes(it.save * 1024 * size * 0.1) : '-'));
      });
      out.push('');
      const scoreBefore = clamp(100 - riskBefore * 5, 0, 100);
      const scoreAfter = clamp(100 - riskAfter * 5, 0, 100);
      out.push(label('Exposure score', scoreBefore + '/100 before -> ' + scoreAfter + '/100 after'));
      out.push(label('Estimated new size', nf(Math.max(size * 0.9, size - saveKB / 1024), 2) + ' MB'));
      out.push(label('Remaining risks', riskAfter ? items.filter((i) => tt(v[i.k], 'remove').toLowerCase() !== 'remove').map((i) => i.label).join(', ') : 'none flagged'));
      out.push('');
      out.push('WHY EACH MATTERS');
      items.filter((i) => tt(v[i.k], 'remove').toLowerCase() !== 'remove').slice(0, 4).forEach((i) => out.push('  - ' + i.label + ': ' + i.why));
      if (!items.filter((i) => tt(v[i.k], 'remove').toLowerCase() !== 'remove').length) out.push('  - nothing left that commonly leaks; still read the visible page.');
      out.push('');
      out.push('COMMANDS');
      out.push('  # 1. rewrite the file without metadata, attachments, JS and thumbnails');
      out.push('  qpdf --linearize --object-streams=generate --remove-unreferenced-resources=yes \\');
      out.push('       --no-warn -- input.pdf clean1.pdf');
      out.push('  exiftool -all= -overwrite_original clean1.pdf');
      out.push('  # 2. drop every attachment');
      out.push('  pdfdetach -list clean1.pdf   # see what is there first');
      out.push('  pdftk clean1.pdf output clean2.pdf   # pdftk drops JS on rebuild');
      out.push('  # 3. flatten any live form');
      out.push('  pdftk clean2.pdf output clean3.pdf flatten');
      out.push('  # 4. remove hidden layers by rendering the visible state');
      out.push('  gs -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -sOutputFile=clean.pdf clean3.pdf');
      out.push('');
      out.push('VERIFY');
      out.push('  exiftool clean.pdf           # expect only a minimal set');
      out.push('  pdfdetach -list clean.pdf    # expect: 0 embedded files');
      out.push('  qpdf --check clean.pdf       # expect no syntax warnings');
      out.push('  strings clean.pdf | grep -i -E "javascript|/Launch|/RichMedia"');
      out.push('');
      out.push('NOTE: a ghostscript rebuild rasterises transparency and can drop tagged structure, so check accessibility after step 4.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-to-excel',
    group: GP,
    cat: 'pdf',
    name: 'PDF Table to Sheet',
    desc: 'Reads a pasted table, detects the delimiter and column types, and emits clean CSV plus column widths for the sheet.',
    fields: [
      { k: 'data', l: 'Paste the table (CSV, TSV or pipe separated)', t: 'textarea', v: 'Item,Qty,Rate,Amount\nPaper ream,12,240,2880\nToner,3,1850,5550\nStapler,5,320,1600\nFiles,20,95,1900', rows: 8 },
      { k: 'header', l: 'First row is a header?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'sheet', l: 'Sheet name', t: 'text', v: 'Extracted' }
    ],
    run: (v) => {
      const raw = lines(v.data);
      const first = raw.length ? raw[0] : '';
      const counts = [',', ';', '\t', '|'].map((d) => ({ d, n: first.split(d).length - 1 }));
      counts.sort((a, b) => b.n - a.n);
      const delim = counts[0].n > 0 ? counts[0].d : ',';
      const rows = raw.map((l) => l.split(delim).map((x) => x.trim()));
      const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);
      rows.forEach((r) => {
        while (r.length < cols) r.push('');
      });
      const header = on(v.header);
      const body = header ? rows.slice(1) : rows;
      const types = [];
      for (let c = 0; c < cols; c += 1) {
        const vals = body.map((r) => r[c]).filter((x) => x.length > 0);
        const allNum = vals.length > 0 && vals.every((x) => /^-?(?:[0-9]{1,3}(?:[ ,][0-9]{3})*|[0-9]+)(?:\.[0-9]+)?$/.test(x));
        const allDate = vals.length > 0 && vals.every((x) => /^\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}$/.test(x));
        const numVals = vals.map((x) => Number(String(x).replace(/[ ,]/g, ''))).filter((x) => Number.isFinite(x));
        types.push({
          c,
          name: header ? tt(rows[0][c], 'Column ' + (c + 1)) : 'Column ' + (c + 1),
          kind: allNum ? 'number' : allDate ? 'date' : 'text',
          count: vals.length,
          min: allNum && numVals.length ? Math.min.apply(null, numVals) : null,
          max: allNum && numVals.length ? Math.max.apply(null, numVals) : null,
          sum: allNum && numVals.length ? numVals.reduce((s, x) => s + x, 0) : null,
          width: clamp(Math.max.apply(null, vals.concat([header ? rows[0][c] : '']).map((x) => String(x).length)) + 3, 9, 42)
        });
      }
      const ragged = raw.filter((l) => l.split(delim).length !== cols).length;
      const out = [];
      out.push('PDF TABLE TO SHEET');
      out.push(rule('='));
      out.push(label('Delimiter', delim === '\t' ? 'tab' : '"' + delim + '"'));
      out.push(label('Shape', rows.length + ' rows x ' + cols + ' columns'));
      out.push(label('Header row', header ? rows[0].join(' | ') : 'none, generated names'));
      out.push(label('Sheet name', tt(v.sheet, 'Extracted')));
      out.push(label('Ragged rows', ragged ? ragged + ' (padded with blanks)' : 'none'));
      out.push('');
      out.push('COLUMNS');
      types.forEach((t) => {
        let extra = '';
        if (t.kind === 'number') extra = 'min ' + nf(t.min, 2) + ', max ' + nf(t.max, 2) + ', sum ' + nf(t.sum, 2);
        else extra = t.count + ' values';
        out.push('  ' + padR(t.name, 18) + padR(t.kind, 8) + padR('w=' + t.width, 6) + extra);
      });
      out.push('');
      out.push('CLEAN CSV');
      const csv = rows.map((r) => r.map((x) => (/[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x)).join(','));
      csv.slice(0, 8).forEach((l) => out.push('  ' + l));
      if (csv.length > 8) out.push('  ... ' + (csv.length - 8) + ' more rows');
      out.push('');
      out.push('SHEET BUILD, openpyxl');
      out.push('  from openpyxl import Workbook');
      out.push('  from openpyxl.styles import Font');
      out.push('  wb = Workbook(); ws = wb.active; ws.title = "' + tt(v.sheet, 'Extracted') + '"');
      out.push('  rows = [' + JSON.stringify(rows.slice(0, 3)) + ', ...]');
      out.push('  for r in rows: ws.append(r)');
      if (header) out.push('  for cell in ws[1]: cell.font = Font(bold=True)');
      types.forEach((t) => out.push('  ws.column_dimensions["' + alphaNum(t.c + 1) + '"].width = ' + t.width));
      out.push('  ws.freeze_panes = "A' + (header ? 2 : 1) + '"');
      out.push('  wb.save("extracted.xlsx")');
      out.push('');
      out.push('WARNINGS');
      out.push('  - A PDF table has no cells; text is placed word by word, so wrapped rows arrive split.');
      out.push('  - Numbers with a thousands separator stay text until you strip the comma or set a number format.');
      out.push('  - A row that merged two lines of a cell will appear as an extra row; delete by the blank key column.');
      out.push('  - Check the total: ' + (types.filter((t) => t.sum !== null).slice(-1)[0] ? 'last numeric column sums to ' + nf(types.filter((t) => t.sum !== null).slice(-1)[0].sum, 2) : 'no numeric column found'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-create-form',
    group: GP,
    cat: 'pdf',
    name: 'Fillable Form Spec Builder',
    desc: 'Turns a field list into laid out rectangles with tab order, flags and the JSON a form builder needs.',
    fields: [
      { k: 'fields', l: 'Fields (name | type | required)', t: 'textarea', v: 'full_name | text | yes\nemail | text | yes\ndepartment | dropdown | no\nstart_date | text | yes\nagree_terms | checkbox | yes\nsignature | signature | no', rows: 7 },
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'margin', l: 'Margin (mm)', t: 'number', v: 18 },
      { k: 'h', l: 'Field height (pt)', t: 'number', v: 22 },
      { k: 'gap', l: 'Gap between fields (pt)', t: 'number', v: 14 },
      { k: 'size', l: 'Font size (pt)', t: 'number', v: 10 }
    ],
    run: (v) => {
      const rows = lines(v.fields).map((l) => {
        const p = cells(l);
        return { name: tt(p[0], 'field'), type: tt(p[1], 'text').toLowerCase(), req: /^(y|yes|true|1)$/i.test(tt(p[2], 'no')) };
      }).filter((r) => r.name.length > 0);
      const pw = Math.max(60, nn(v.pw, 210));
      const ph = Math.max(60, nn(v.ph, 297));
      const marg = clamp(nn(v.margin, 18), 0, Math.min(pw, ph) / 3);
      const fh = clamp(nn(v.h, 22), 8, 80);
      const gap = clamp(nn(v.gap, 14), 0, 60);
      const size = clamp(nn(v.size, 10), 5, 24);
      const widthPt = mmPt(pw - marg * 2);
      const top = mmPt(ph - marg);
      const bottom = mmPt(marg);
      const usable = top - bottom;
      const step = fh + gap + size * 1.6;
      const perPage = Math.max(1, Math.floor(usable / step));
      const pages = Math.max(1, Math.ceil(rows.length / perPage));
      const names = rows.map((r) => r.name);
      const dup = names.filter((n, i) => names.indexOf(n) !== i);
      const invalid = names.filter((n) => !/^[A-Za-z][A-Za-z0-9_]*$/.test(n));
      const out = [];
      out.push('FILLABLE FORM SPEC BUILDER');
      out.push(rule('='));
      out.push(label('Fields', String(rows.length) + ' across ' + pages + ' page(s)'));
      out.push(label('Page', nf(pw, 1) + ' x ' + nf(ph, 1) + ' mm, margin ' + nf(marg, 1) + ' mm'));
      out.push(label('Field box', nf(fh, 1) + ' pt tall, ' + nf(ptMm(widthPt), 1) + ' mm wide'));
      out.push(label('Fields per page', String(perPage)));
      out.push(label('Required', String(rows.filter((r) => r.req).length)));
      out.push('');
      out.push('LAYOUT, PDF points, bottom-left origin');
      let pageNo = 1;
      let y = top - fh;
      rows.forEach((r, i) => {
        if (i > 0 && i % perPage === 0) {
          pageNo += 1;
          y = top - fh;
        }
        out.push('  ' + padR(r.name, 18) + padR(r.type, 11) + (r.req ? 'req  ' : '     ') + 'p' + pageNo + ' [' + nf(mmPt(marg), 1) + ', ' + nf(y, 1) + ', ' + nf(mmPt(pw - marg), 1) + ', ' + nf(y + fh, 1) + ']');
        y -= step;
      });
      out.push('');
      out.push('VALIDATION');
      out.push('  ' + (dup.length ? '[!!] duplicate names: ' + uniq(dup).join(', ') : '[ok] all names unique'));
      out.push('  ' + (invalid.length ? '[!!] names must start with a letter and use A-Z, 0-9, _: ' + invalid.join(', ') : '[ok] names are library safe'));
      out.push('  ' + (rows.length > 40 ? '[i] ' + rows.length + ' fields is above the comfortable limit for one screen' : '[ok] field count is manageable'));
      out.push('');
      out.push('FIELD SPEC JSON');
      out.push('[');
      rows.forEach((r, i) => {
        const spec = { name: r.name, type: r.type, required: r.req, order: i + 1, flags: (r.req ? 2 : 0) + (r.type === 'text' ? 4096 : 0) };
        out.push('  ' + JSON.stringify(spec) + (i < rows.length - 1 ? ',' : ''));
      });
      out.push(']');
      out.push('');
      out.push('pdf-lib SKELETON');
      out.push('  const form = pdfDoc.getForm();');
      rows.slice(0, 3).forEach((r) => {
        if (r.type === 'checkbox') out.push('  form.createCheckBox("' + r.name + '").addToPage(pdfDoc.getPage(0), { x: 51, y: 700, width: 14, height: 14 });');
        else if (r.type === 'dropdown') out.push('  const ' + r.name + ' = form.createDropdown("' + r.name + '"); ' + r.name + '.addOptions(["Sales", "Ops", "Finance"]);');
        else if (r.type === 'signature') out.push('  // signature fields are not built by pdf-lib: add them with Acrobat or pdfsign');
        else out.push('  form.createTextField("' + r.name + '").addToPage(pdfDoc.getPage(0), { x: 51, y: 700, width: 340, height: ' + nf(fh, 0) + ' });');
      });
      out.push('  form.updateFieldAppearances();');
      out.push('');
      out.push('NOTES');
      out.push('  - Every field needs a tooltip (/TU); screen readers announce it instead of the internal name.');
      out.push('  - Tab order follows the annotation array, so add fields top to bottom, not by importance.');
      out.push('  - A checkbox without an export value cannot be read by a script; set one explicitly.');
      out.push('  - Leave ' + nf(size * 1.6, 0) + ' pt above each box for its label or the two will collide when flattened.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-poster',
    group: GP,
    cat: 'pdf',
    name: 'Poster Tiling Calculator',
    desc: 'Enlarges a page to poster size, works out the tile grid with overlap and labels each sheet for assembly.',
    fields: [
      { k: 'pw', l: 'Source page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Source page height (mm)', t: 'number', v: 297 },
      { k: 'target', l: 'Wanted poster width (mm)', t: 'number', v: 900 },
      { k: 'tile', l: 'Printer sheet', t: 'select', v: 'A4', opts: ['A4', 'A3', 'Letter', 'Legal'] },
      { k: 'land', l: 'Sheet orientation', t: 'select', v: 'portrait', opts: ['portrait', 'landscape'] },
      { k: 'overlap', l: 'Overlap for gluing (mm)', t: 'number', v: 12 },
      { k: 'margin', l: 'Printer margin (mm)', t: 'number', v: 8 },
      { k: 'px', l: 'Source raster width (px, 0 if vector)', t: 'number', v: 2480 }
    ],
    run: (v) => {
      const pw = Math.max(20, nn(v.pw, 210));
      const ph = Math.max(20, nn(v.ph, 297));
      const target = clamp(nn(v.target, 900), 50, 20000);
      const ps = paper(v.tile);
      const land = tt(v.land, 'portrait').toLowerCase() === 'landscape';
      const sw = land ? Math.max(ps[0], ps[1]) : Math.min(ps[0], ps[1]);
      const sh = land ? Math.min(ps[0], ps[1]) : Math.max(ps[0], ps[1]);
      const overlap = clamp(nn(v.overlap, 12), 0, 40);
      const marg = clamp(nn(v.margin, 8), 0, 30);
      const px = Math.max(0, nn(v.px, 2480));
      const scale = target / pw;
      const fw = pw * scale;
      const fh = ph * scale;
      const tileW = sw - marg * 2;
      const tileH = sh - marg * 2;
      const stepX = tileW - overlap;
      const stepY = tileH - overlap;
      const cols = Math.max(1, Math.ceil((fw - overlap) / stepX));
      const rows = Math.max(1, Math.ceil((fh - overlap) / stepY));
      const tiles = cols * rows;
      const out = [];
      out.push('POSTER TILING CALCULATOR');
      out.push(rule('='));
      out.push(label('Enlargement', pct(scale, 0) + ' (' + nf(scale, 3) + 'x)'));
      out.push(label('Finished poster', nf(fw, 0) + ' x ' + nf(fh, 0) + ' mm (' + nf(fw / 1000, 2) + ' x ' + nf(fh / 1000, 2) + ' m)'));
      out.push(label('Sheet', tt(v.tile, 'A4') + (land ? ' landscape' : ' portrait') + ', live ' + nf(tileW, 1) + ' x ' + nf(tileH, 1) + ' mm'));
      out.push(label('Grid', cols + ' columns x ' + rows + ' rows = ' + tiles + ' sheets'));
      out.push(label('Overlap', nf(overlap, 1) + ' mm on every internal seam'));
      out.push(label('Advance per tile', nf(stepX, 1) + ' mm across, ' + nf(stepY, 1) + ' mm down'));
      if (px > 0) out.push(label('Effective resolution', nf(px * scale / (fw / 25.4), 0) + ' dpi after enlargement'));
      out.push(label('Wall area', nf((fw * fh) / 1e6, 2) + ' square metres'));
      out.push('');
      out.push('ASSEMBLY MAP, trim marks at each seam');
      const letters = 'ABCDEFGH';
      for (let r = 0; r < Math.min(rows, 8); r += 1) {
        const line = [];
        for (let c = 0; c < Math.min(cols, 8); c += 1) line.push(letters[r] + (c + 1));
        out.push('  ' + line.join('  '));
      }
      if (rows > 8 || cols > 8) out.push('  ... grid larger than 8x8, number the rest in the same pattern');
      out.push('');
      out.push('PRINT SETTINGS');
      out.push('  - Scale: 100 percent, no fit to page, no borderless scaling.');
      out.push('  - Orientation: ' + (land ? 'landscape' : 'portrait') + ', paper ' + tt(v.tile, 'A4') + '.');
      out.push('  - Print all ' + tiles + ' pages, single sided, on the same stock.');
      out.push('  - Keep the ' + nf(marg, 0) + ' mm printer margin: most lasers cannot print closer than 5 mm.');
      out.push('');
      out.push('COMMANDS');
      out.push('  # pdfposter handles the grid and the overlap');
      out.push('  pdfposter -s ' + nf(scale, 2) + ' -m ' + nf(marg, 0) + 'mm -p ' + (land ? 'a4r' : 'a4') + ' -o poster.pdf input.pdf');
      out.push('  # or split by hand with pdfjam');
      out.push('  pdfjam --nup ' + cols + 'x' + rows + ' --noautoscale false --scale ' + nf(scale, 2) + ' --outfile poster.pdf input.pdf');
      out.push('');
      out.push('NOTES');
      out.push('  - Overlap of ' + nf(overlap, 0) + ' mm is the minimum for a straight glue seam; ' + nf(overlap * 2, 0) + ' mm lets you tape and trim.');
      out.push('  - Trim the right and bottom edges of every tile before assembly, keeping the left and top overlap.');
      out.push('  - At ' + pct(scale, 0) + ' the raster source gives ' + (px > 0 ? nf(px * scale / (fw / 25.4), 0) + ' dpi' : 'vector edges, always sharp') + '; below 100 dpi text will look soft from a metre away.');
      out.push('  - Print one tile first and check a small font before running the whole set.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-to-markdown',
    group: GP,
    cat: 'pdf',
    name: 'PDF Text to Markdown',
    desc: 'Turns pasted page text into headings, lists and paragraphs, with a preview and a structure count.',
    fields: [
      { k: 'text', l: 'Pasted text', t: 'textarea', v: 'QUARTERLY OPERATIONS REPORT\n\nPrepared for the board, January 2027.\n\n1. HEADCOUNT\n\nTotal staff reached 48, up from 41.\n\n- Two engineers joined in October\n- One analyst left in November\n\n2. LOGISTICS\n\nDispatch times improved by 12 percent.\n\n3. NEXT STEPS\n\nApprove the warehouse lease.', rows: 12 },
      { k: 'style', l: 'Heading style', t: 'select', v: 'ATX (#)', opts: ['ATX (#)', 'setext (underline)'] },
      { k: 'bullets', l: 'Bullet marker', t: 'select', v: '-', opts: ['-', '*', '+'] }
    ],
    run: (v) => {
      const raw = lines(v.text);
      const style = tt(v.style, 'ATX (#)').toLowerCase();
      const bullet = tt(v.bullets, '-').charAt(0) || '-';
      const out = [];
      const md = [];
      let heads = 0;
      let items = 0;
      let paras = 0;
      let h2 = 0;
      raw.forEach((line) => {
        const t = line.trim();
        if (!t.length) {
          if (md.length && md[md.length - 1] !== '') md.push('');
          return;
        }
        const isCaps = t.length <= 60 && /[A-Z]{3,}/.test(t) && t === t.toUpperCase() && /[A-Z]/.test(t);
        const numHead = t.match(/^(\d+(?:\.\d+)*)\.?\s+([A-Z][^.]{2,60})$/);
        const isBullet = /^[-\u2022*\u00b7]\s+/.test(t);
        const isOrdered = /^\d+[.)]\s+/.test(t);
        if (isCaps) {
          heads += 1;
          if (style.indexOf('setext') >= 0 && heads === 1) {
            md.push(t, '='.repeat(Math.min(40, t.length)));
          } else {
            md.push('# ' + t.charAt(0) + t.slice(1).toLowerCase());
          }
        } else if (numHead && t.length < 70) {
          h2 += 1;
          heads += 1;
          md.push('## ' + numHead[2].replace(/\.$/, ''));
        } else if (isBullet) {
          items += 1;
          md.push(bullet + ' ' + t.replace(/^[-\u2022*\u00b7]\s+/, ''));
        } else if (isOrdered) {
          items += 1;
          md.push(t.replace(/^(\d+)[.)]\s+/, '$1. '));
        } else {
          paras += 1;
          let line2 = t.replace(/\s{2,}/g, ' ');
          if (/^[A-Z][a-z]+ [A-Z][a-z]+/.test(line2) && line2.length < 45) line2 = '**' + line2 + '**';
          md.push(line2, '');
        }
      });
      const mdText = md.join('\n').replace(/\n{3,}/g, '\n\n').trim();
      const words = list(v.text).length;
      out.push('PDF TEXT TO MARKDOWN');
      out.push(rule('='));
      out.push(label('Source', raw.length + ' lines, ' + words + ' words'));
      out.push(label('Headings found', String(heads) + (h2 ? ' (' + h2 + ' numbered)' : '')));
      out.push(label('List items', String(items)));
      out.push(label('Paragraph blocks', String(paras)));
      out.push(label('Output size', mdText.length + ' characters'));
      out.push('');
      out.push('MARKDOWN PREVIEW');
      mdText.split('\n').slice(0, 22).forEach((l) => out.push('  ' + l));
      if (mdText.split('\n').length > 22) out.push('  ... ' + (mdText.split('\n').length - 22) + ' further lines');
      out.push('');
      out.push('WHAT WAS GUESSED');
      out.push('  - A short line in capitals became a heading; a long one stayed a paragraph.');
      out.push('  - "1. TITLE" style lines became level 2 headings, because the numbering is a section cue.');
      out.push('  - Rows of data separated by spaces were not turned into tables; paste those through the table tool.');
      out.push('  - Bold on a two-word opening line is a guess; adjust after reading.');
      out.push('');
      out.push('NEXT');
      out.push('  pandoc extracted.md -o clean.docx --reference-doc=house-style.docx');
      out.push('  # or straight to HTML for a content system');
      out.push('  pandoc extracted.md -t html5 -s -o extracted.html');
      out.push('');
      out.push('NOTE: the structure comes from typography, not from the PDF outline. Compare with the contents page before trusting the heading levels.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-from-markdown',
    group: GP,
    cat: 'pdf',
    name: 'Markdown to Print HTML',
    desc: 'Converts markdown into styled HTML, counts the words and estimates the printed page count with a ready print stylesheet.',
    fields: [
      { k: 'md', l: 'Markdown', t: 'textarea', v: '# Site Visit Report\n\n**Client:** Northline Foods\n**Date:** 12 January 2027\n\n## Findings\n\n- Cold store held 3.1 C, within range\n- Loading bay door seal worn\n- Two extinguishers past service date\n\nSee the [maintenance log](https://example.com/log) for history.\n\n## Actions\n\n1. Replace the bay seal\n2. Book extinguisher service\n3. Re-check in 30 days', rows: 12 },
      { k: 'title', l: 'Document title', t: 'text', v: 'Site Visit Report' },
      { k: 'wpp', l: 'Words per printed page', t: 'number', v: 480 },
      { k: 'font', l: 'Body font size (pt)', t: 'number', v: 10.5 }
    ],
    run: (v) => {
      const md = String(v.md == null ? '' : v.md).replace(/\r\n/g, '\n');
      const esc = (s) => escHtml(s);
      const inline = (s) => {
        let t = esc(s);
        t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img alt="$1" src="$2">');
        t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
        t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
        t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        t = t.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
        t = t.replace(/~~([^~]+)~~/g, '<del>$1</del>');
        return t;
      };
      const blocks = md.split(/\n{2,}/);
      const html = [];
      let words = 0;
      let headings = 0;
      let lists = 0;
      let links = 0;
      blocks.forEach((block) => {
        const b = block.trim();
        if (!b.length) return;
        words += list(b.replace(/[#*`>\-\[\]()]/g, ' ')).length;
        links += (b.match(/\[[^\]]+\]\([^)]+\)/g) || []).length;
        const h = b.match(/^(#{1,6})\s+(.*)$/);
        if (h) {
          const lvl = h[1].length;
          headings += 1;
          html.push('<h' + lvl + '>' + inline(h[2]) + '</h' + lvl + '>');
          return;
        }
        if (/^(-{3,}|\*{3,})$/.test(b)) {
          html.push('<hr>');
          return;
        }
        if (/^>\s?/.test(b)) {
          html.push('<blockquote><p>' + inline(b.replace(/^>\s?/gm, '')) + '</p></blockquote>');
          return;
        }
        const ls = b.split('\n');
        if (ls.every((l) => /^\s*[-*+]\s+/.test(l))) {
          lists += 1;
          html.push('<ul>\n' + ls.map((l) => '  <li>' + inline(l.replace(/^\s*[-*+]\s+/, '')) + '</li>').join('\n') + '\n</ul>');
          return;
        }
        if (ls.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
          lists += 1;
          html.push('<ol>\n' + ls.map((l) => '  <li>' + inline(l.replace(/^\s*\d+[.)]\s+/, '')) + '</li>').join('\n') + '\n</ol>');
          return;
        }
        html.push('<p>' + ls.map((l) => inline(l)).join('<br>') + '</p>');
      });
      const wpp = clamp(nn(v.wpp, 480), 100, 1200);
      const size = clamp(nn(v.font, 10.5), 6, 20);
      const pages = Math.max(1, Math.ceil(words / wpp));
      const out = [];
      out.push('MARKDOWN TO PRINT HTML');
      out.push(rule('='));
      out.push(label('Title', tt(v.title, 'Untitled')));
      out.push(label('Words', String(words)));
      out.push(label('Blocks', html.length + ' elements'));
      out.push(label('Headings / lists / links', headings + ' / ' + lists + ' / ' + links));
      out.push(label('Reading time', nf(words / 220, 1) + ' min at 220 wpm'));
      out.push(label('Printed pages', String(pages) + ' at ' + nf(wpp, 0) + ' words per page'));
      out.push(label('Body size', nf(size, 1) + ' pt, ' + nf(66, 0) + ' characters per line target'));
      out.push('');
      out.push('HTML');
      out.push('<!doctype html><html lang="en"><head><meta charset="utf-8">');
      out.push('<title>' + escHtml(tt(v.title, 'Untitled')) + '</title>');
      out.push('<style>@page{size:A4;margin:18mm 16mm}body{font:400 ' + nf(size, 1) + 'pt/1.45 Georgia,serif;max-width:38em;margin:0 auto;color:#1a1a1a}h1{font-size:1.7em;margin:0 0 .4em}h2{font-size:1.25em;margin:1.4em 0 .3em;border-bottom:1px solid #ccc}li{margin:.15em 0}code{font-family:ui-monospace,monospace;background:#f2f2f2;padding:0 .2em}blockquote{border-left:3px solid #bbb;margin:1em 0;padding-left:1em;color:#444}</style>');
      out.push('</head><body>');
      html.slice(0, 12).forEach((h) => out.push(h));
      if (html.length > 12) out.push('<!-- ' + (html.length - 12) + ' more blocks -->');
      out.push('</body></html>');
      out.push('');
      out.push('COMMANDS');
      out.push('  pandoc report.md -o report.pdf --pdf-engine=weasyprint --css=print.css');
      out.push('  # or straight from this HTML');
      out.push('  weasyprint report.html report.pdf');
      out.push('  # check the print proof at 100 percent, not in a browser preview');
      out.push('');
      out.push('NOTES');
      out.push('  - ' + pages + ' pages at ' + nf(wpp, 0) + ' words assumes no figures; add half a page per image.');
      out.push('  - Set the page size in the stylesheet, or the reader will print at Letter and clip the right margin.');
      out.push('  - Long URLs break the line badly in print; shorten them or move them to footnotes.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-interleave',
    group: GP,
    cat: 'pdf',
    name: 'Interleave Two PDFs',
    desc: 'Merges two documents page by page, pads the shorter one and prints the resulting order with the qpdf command.',
    fields: [
      { k: 'a', l: 'Pages in file A (fronts)', t: 'number', v: 10 },
      { k: 'b', l: 'Pages in file B (backs)', t: 'number', v: 7 },
      { k: 'first', l: 'Which file starts', t: 'select', v: 'A', opts: ['A', 'B'] },
      { k: 'pad', l: 'Pad the shorter file', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'blank', l: 'Use blanks or repeat the last page', t: 'select', v: 'blank', opts: ['blank', 'repeat last'] }
    ],
    run: (v) => {
      const a = clampInt(v.a, 1, 20000, 10);
      const b = clampInt(v.b, 1, 20000, 7);
      const startsA = tt(v.first, 'A').toUpperCase() === 'A';
      const pad = on(v.pad);
      const blankMode = tt(v.blank, 'blank').toLowerCase();
      const first = startsA ? ['A', a] : ['B', b];
      const second = startsA ? ['B', b] : ['A', a];
      const maxN = Math.max(a, b);
      const seq = [];
      if (pad) {
        for (let i = 1; i <= maxN; i += 1) {
          seq.push({ f: 'A', p: Math.min(i, a), blank: i > a });
          seq.push({ f: 'B', p: Math.min(i, b), blank: i > b });
        }
      } else {
        let ia = 1;
        let ib = 1;
        let turn = startsA ? 'A' : 'B';
        while (ia <= a || ib <= b) {
          if (turn === 'A' && ia <= a) {
            seq.push({ f: 'A', p: ia });
            ia += 1;
            turn = 'B';
          } else if (turn === 'B' && ib <= b) {
            seq.push({ f: 'B', p: ib });
            ib += 1;
            turn = 'A';
          } else if (ia <= a) {
            seq.push({ f: 'A', p: ia });
            ia += 1;
          } else if (ib <= b) {
            seq.push({ f: 'B', p: ib });
            ib += 1;
          }
        }
      }
      const blanks = seq.filter((s) => s.blank).length;
      const out = [];
      out.push('INTERLEAVE TWO PDFS');
      out.push(rule('='));
      out.push(label('File A', a + ' pages'));
      out.push(label('File B', b + ' pages'));
      out.push(label('Starts with', startsA ? 'A' : 'B'));
      out.push(label('Padding', pad ? 'yes, ' + blankMode + ' (' + blanks + ' slots)' : 'no, the tail runs on'));
      out.push(label('Resulting pages', String(seq.length)));
      out.push(label('Balance', a === b ? 'equal, perfect alternation' : 'difference of ' + Math.abs(a - b) + ' pages'));
      out.push('');
      out.push('ORDER');
      const parts = [];
      seq.slice(0, 30).forEach((s, i) => {
        parts.push((i + 1) + ':' + s.f + (s.blank ? ' blank' : s.p));
      });
      for (let i = 0; i < parts.length; i += 5) out.push('  ' + parts.slice(i, i + 5).join('  '));
      if (seq.length > 30) out.push('  ... ' + (seq.length - 30) + ' more');
      out.push('');
      out.push('COMMAND');
      const pages = seq.slice(0, 6).map((s) => (s.blank ? 'A' : s.f === 'A' ? 'a.pdf ' + s.p : 'b.pdf ' + s.p)).join(' ');
      out.push('  qpdf --empty --pages ' + pages + ' ... -- interleaved.pdf');
      if (pad) {
        out.push('  # pad the short file first so both have ' + maxN + ' pages');
        out.push('  qpdf ' + (a < b ? 'a.pdf' : 'b.pdf') + ' --pages . 1-' + (a < b ? a : b) + ' ' + (a < b ? 'a.pdf' : 'b.pdf') + ' 1 -- padded.pdf');
      }
      out.push('  # scripted version');
      out.push('  python3 - <<PY');
      out.push('  from pypdf import PdfWriter, PdfReader');
      out.push('  wa, wb = PdfReader("a.pdf"), PdfReader("b.pdf"); out = PdfWriter()');
      out.push('  for i in range(' + maxN + '):');
      out.push('      if i < len(wa.pages): out.add_page(wa.pages[i])');
      out.push('      elif ' + (pad ? 'True' : 'False') + ': out.add_blank_page(' + nf(210 / 25.4, 2) + ' * 72, ' + nf(297 / 25.4, 2) + ' * 72)');
      out.push('      if i < len(wb.pages): out.add_page(wb.pages[i])');
      out.push('  out.write("interleaved.pdf")');
      out.push('  PY');
      out.push('');
      out.push('USES');
      out.push('  - Scans of the front and back of loose sheets, captured in two passes.');
      out.push('  - A translated document beside its original, read side by side.');
      out.push('  - Annotated overlay pages that must follow their content page.');
      out.push('');
      out.push('CHECK');
      out.push('  - Total is ' + seq.length + ' pages; an odd count means one side has a stray page.');
      out.push('  - Open at the join and confirm a front is followed by the matching back, not by the next front.');
      out.push('  - Duplex printing of an interleaved file gives a different reading order; print single sided.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-to-epub',
    group: GP,
    cat: 'pdf',
    name: 'PDF to EPUB Reflow Plan',
    desc: 'Checks how a fixed page will reflow on a small screen, with words per screen, reading time and the conversion command.',
    fields: [
      { k: 'pages', l: 'Print pages', t: 'number', v: 180 },
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 152 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 229 },
      { k: 'size', l: 'Body font size (pt)', t: 'number', v: 11 },
      { k: 'chars', l: 'Characters per print line', t: 'number', v: 68 },
      { k: 'imgs', l: 'Images per chapter', t: 'number', v: 2 },
      { k: 'chapters', l: 'Chapters', t: 'number', v: 12 },
      { k: 'screen', l: 'Phone screen', t: 'select', v: '6 inch', opts: ['5 inch', '6 inch', '7 inch', '10 inch'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 20000, 180);
      const pw = Math.max(30, nn(v.pw, 152));
      const ph = Math.max(30, nn(v.ph, 229));
      const size = clamp(nn(v.size, 11), 6, 24);
      const chars = clampInt(v.chars, 30, 120, 68);
      const imgs = clamp(nn(v.imgs, 2), 0, 60);
      const chapters = clampInt(v.chapters, 1, 500, 12);
      const screen = tt(v.screen, '6 inch');
      const sw = screen.indexOf('5') === 0 ? 62 : screen.indexOf('7') === 0 ? 90 : screen.indexOf('10') === 0 ? 130 : 72;
      const sh = screen.indexOf('5') === 0 ? 110 : screen.indexOf('7') === 0 ? 160 : screen.indexOf('10') === 0 ? 195 : 128;
      const charsPerScreen = Math.floor((sw - 10) / (size * 0.5 * 0.3528));
      const linesPerScreen = Math.floor((sh - 16) / (size * 1.4 * 0.3528));
      const wordsPerScreen = Math.round((charsPerScreen * linesPerScreen) / 5.9);
      const wordsTotal = Math.round(pages * chars * 1.2 / 5.9);
      const screens = Math.ceil(wordsTotal / Math.max(1, wordsPerScreen));
      const perChapter = Math.round(wordsTotal / chapters);
      const out = [];
      out.push('PDF TO EPUB REFLOW PLAN');
      out.push(rule('='));
      out.push(label('Print block', pages + ' pages, ' + chars + ' characters per line, ' + nf(size, 0) + ' pt'));
      out.push(label('Words estimated', nf(wordsTotal, 0)));
      out.push(label('Phone screen', screen + ' (' + nf(sw, 0) + ' x ' + nf(sh, 0) + ' mm live text area)'));
      out.push(label('Characters per screen line', String(charsPerScreen)));
      out.push(label('Lines per screen', String(linesPerScreen)));
      out.push(label('Words per screen', String(wordsPerScreen)));
      out.push(label('Screens to read', nf(screens, 0) + ' (about ' + nf(screens / 60, 1) + ' hours at one screen a minute)'));
      out.push(label('Print line vs screen', nf(safeDiv(charsPerScreen, chars), 2) + 'x, so every line rewraps'));
      out.push('');
      out.push('CHAPTERS');
      out.push('  ' + chapters + ' chapters, about ' + nf(perChapter, 0) + ' words each (' + nf(perChapter / wordsPerScreen, 1) + ' screens)');
      out.push('  ' + (imgs > 0 ? nf(imgs * chapters, 0) + ' images: at ' + nf(sw, 0) + ' mm wide they need ' + nf((sw / 25.4) * 150, 0) + ' px at 150 dpi' : 'text only, no image budget'));
      out.push('  Front matter, contents and cover add 3 to 5 screens');
      out.push('');
      out.push('WHAT SURVIVES AND WHAT BREAKS');
      out.push('  [ok]  Headings, bold, italics and links reflow cleanly.');
      out.push('  [!!]  Fixed tables become unreadable; convert each to a list or an image.');
      out.push('  [!!]  Multi-column layouts lose their order unless the text was extracted column by column.');
      out.push('  [!!]  Page references ("see page 42") stop meaning anything; switch to chapter references.');
      out.push('  [i]   Headers, footers and page numbers must be stripped before conversion.');
      out.push('  [i]   Scanned pages need OCR first; EPUB cannot hold a page image as text.');
      out.push('');
      out.push('COMMANDS');
      out.push('  # extract text, strip running heads, then convert');
      out.push('  pdftotext -layout input.pdf book.txt');
      out.push('  ebook-convert book.txt book.epub --output-profile=tablet \\');
      out.push('      --extra-css="body{font-family:serif;line-height:1.5;margin:0 5%}" \\');
      out.push('      --chapter="//h:h1" --page-breaks-before="//h:h1"');
      out.push('  # verify the package');
      out.push('  epubcheck book.epub');
      out.push('');
      out.push('EPUB CHECKS');
      out.push('  - Open at the smallest font on a phone: no horizontal scrolling and no clipped tables.');
      out.push('  - Every image has alt text, or the book fails accessibility review.');
      out.push('  - Metadata title, author, language and identifier are filled, not left as "Unknown".');
      out.push('  - ' + nf(wordsTotal, 0) + ' words is roughly ' + nf(wordsTotal / 250, 0) + ' print pages, so the file is a full book, not a leaflet.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-bates',
    group: GP,
    cat: 'pdf',
    name: 'Bates Numbering Planner',
    desc: 'Generates the label sequence, checks the stamp fits the margin and prints the per-document grouping with the stamping code.',
    fields: [
      { k: 'prefix', l: 'Prefix', t: 'text', v: 'ABC-' },
      { k: 'start', l: 'First number', t: 'number', v: 1 },
      { k: 'digits', l: 'Digits (zero padded)', t: 'number', v: 6 },
      { k: 'step', l: 'Increment per page', t: 'number', v: 1 },
      { k: 'suffix', l: 'Suffix', t: 'text', v: '' },
      { k: 'pages', l: 'Total pages', t: 'number', v: 240 },
      { k: 'perdoc', l: 'Pages per document', t: 'number', v: 40 },
      { k: 'size', l: 'Stamp font size (pt)', t: 'number', v: 9 },
      { k: 'margin', l: 'Margin available (mm)', t: 'number', v: 15 },
      { k: 'where', l: 'Position', t: 'select', v: 'bottom right', opts: ['bottom right', 'bottom left', 'bottom center', 'top right', 'top left'] }
    ],
    run: (v) => {
      const prefix = tt(v.prefix, '');
      const start = Math.max(0, iv(v.start, 1));
      const digits = clampInt(v.digits, 1, 12, 6);
      const step = Math.max(1, iv(v.step, 1));
      const suffix = tt(v.suffix, '');
      const pages = clampInt(v.pages, 1, 200000, 240);
      const perdoc = clampInt(v.perdoc, 1, 100000, 40);
      const size = clamp(nn(v.size, 9), 5, 24);
      const margin = clamp(nn(v.margin, 15), 5, 80);
      const batesLabel = (i) => prefix + String(start + i * step).padStart(digits, '0') + suffix;
      const last = batesLabel(pages - 1);
      const docs = Math.ceil(pages / perdoc);
      const widthPt = last.length * size * 0.6;
      const widthMm = ptMm(widthPt);
      const out = [];
      out.push('BATES NUMBERING PLANNER');
      out.push(rule('='));
      out.push(label('Label pattern', prefix + '0'.repeat(digits) + suffix));
      out.push(label('First / last', batesLabel(0) + '  ->  ' + last));
      out.push(label('Pages numbered', String(pages) + ' in steps of ' + step));
      out.push(label('Highest number used', String(start + (pages - 1) * step)));
      out.push(label('Stamp width', nf(widthMm, 1) + ' mm (' + nf(widthPt, 0) + ' pt in a monospaced face)'));
      out.push(label('Room in the margin', nf(margin, 1) + ' mm'));
      out.push(label('Fits?', widthMm <= margin ? 'yes, ' + nf(margin - widthMm, 1) + ' mm spare' : 'NO, ' + nf(widthMm - margin, 1) + ' mm too wide'));
      out.push(label('Documents', docs + ' at ' + perdoc + ' pages each'));
      out.push('');
      out.push('SEQUENCE, first pages of each document');
      for (let d = 0; d < Math.min(docs, 8); d += 1) {
        const i = d * perdoc;
        out.push('  doc ' + padL(String(d + 1), 2) + ': ' + batesLabel(i) + '  ..  ' + batesLabel(Math.min(pages - 1, i + perdoc - 1)));
      }
      if (docs > 8) out.push('  ... ' + (docs - 8) + ' more documents');
      out.push('');
      out.push('STAMP POSITION, PDF points');
      const where = tt(v.where, 'bottom right').toLowerCase();
      const x = where.indexOf('right') >= 0 ? 595 - widthPt - 42 : where.indexOf('center') >= 0 ? (595 - widthPt) / 2 : 42;
      const y = where.indexOf('top') >= 0 ? 842 - 42 : 36;
      out.push('  x = ' + nf(x, 1) + '   y = ' + nf(y, 1) + '   (A4: 595 x 842 pt, 15 mm margin)');
      out.push('  rotate the text 90 degrees on landscape pages or it will cross the trim');
      out.push('');
      out.push('PYTHON, pikepdf + reportlab');
      out.push('  from pikepdf import Pdf');
      out.push('  from reportlab.pdfgen import canvas');
      out.push('  from io import BytesIO');
      out.push('  src = Pdf.open("input.pdf"); out = Pdf.new()');
      out.push('  for i, page in enumerate(src.pages):');
      out.push('      buf = BytesIO(); c = canvas.Canvas(buf, pagesize=(page.MediaBox[2], page.MediaBox[3]))');
      out.push('      c.setFont("Courier", ' + nf(size, 0) + '); c.drawRightString(page.MediaBox[2] - 42, 36, "' + prefix + '" + str(' + start + ' + i * ' + step + ').zfill(' + digits + ') + "' + suffix + '")');
      out.push('      c.save(); buf.seek(0); page.add_overlay(Pdf.open(buf)); out.pages.append(page)');
      out.push('  out.save("bates.pdf")');
      out.push('');
      out.push('RULES');
      out.push('  - Never restart numbering inside a production; the whole set must run consecutively.');
      out.push('  - Keep the stamp outside the text block so it cannot be mistaken for content.');
      out.push('  - ' + (digits < String(start + (pages - 1) * step).length ? '[!!] ' + digits + ' digits cannot hold ' + String(start + (pages - 1) * step).length + ' digit numbers: raise the padding' : '[ok] padding holds every number in this run'));
      out.push('  - Record the first and last label in the index: ' + batesLabel(0) + ' to ' + last + '.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-cbz',
    group: GP,
    cat: 'pdf',
    name: 'Comic Archive Planner',
    desc: 'Packages page scans as a CBZ: checks aspect ratios, sorts spreads, names files for reading order and sizes the archive.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 180 },
      { k: 'w', l: 'Image width (px)', t: 'number', v: 1600 },
      { k: 'h', l: 'Image height (px)', t: 'number', v: 2400 },
      { k: 'fmt', l: 'Image format', t: 'select', v: 'JPEG', opts: ['JPEG', 'PNG', 'WEBP'] },
      { k: 'q', l: 'Quality', t: 'number', v: 85 },
      { k: 'spread', l: 'Double page spreads', t: 'number', v: 12 },
      { k: 'dir', l: 'Reading direction', t: 'select', v: 'left to right', opts: ['left to right', 'right to left (manga)'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 20000, 180);
      const w = clamp(nn(v.w, 1600), 100, 10000);
      const h = clamp(nn(v.h, 2400), 100, 10000);
      const fmt = tt(v.fmt, 'JPEG').toUpperCase();
      const q = clamp(nn(v.q, 85), 10, 100);
      const spread = clampInt(v.spread, 0, 5000, 12);
      const dir = tt(v.dir, 'left to right');
      const aspect = w / h;
      const bpp = fmt === 'JPEG' ? 0.6 + 1.7 * Math.pow(q / 100, 2) : fmt === 'PNG' ? 12 : 1.1;
      const single = (w * h * bpp) / 8;
      const spreadBytes = single * 2;
      const total = single * (pages - spread) + spreadBytes * spread;
      const screenW = 1620;
      const fitScale = Math.min(1, screenW / w);
      const out = [];
      out.push('COMIC ARCHIVE PLANNER');
      out.push(rule('='));
      out.push(label('Pages', String(pages) + ', of which ' + spread + ' are spreads'));
      out.push(label('Page image', nf(w, 0) + ' x ' + nf(h, 0) + ' px, ratio ' + nf(aspect, 2)));
      out.push(label('Aspect read', aspect > 1.15 ? 'landscape, treat as a double page' : aspect < 0.82 ? 'portrait page' : 'square-ish, check for cropping'));
      out.push(label('Per single page', bytes(single)));
      out.push(label('Archive', bytes(total) + ' as ' + fmt + (fmt === 'JPEG' ? ' q' + nf(q, 0) : '')));
      out.push(label('On a 1620 px wide screen', 'shown at ' + pct(fitScale, 0) + (fitScale < 1 ? ', downsampled' : ', upscaled and soft')));
      out.push(label('Reading direction', dir));
      out.push('');
      out.push('FILE NAMES');
      const pad = String(pages).length;
      out.push('  ' + '1'.padStart(pad, '0') + '.jpg  ...  ' + String(pages).padStart(pad, '0') + '.jpg');
      out.push('  ' + (dir.indexOf('right') >= 0 ? 'Manga order: keep the real page order, set ComicInfo.xml <Manga>Yes</Manga>' : 'Left to right: numeric names sort correctly in every reader'));
      out.push('');
      out.push('SPREAD CHECK');
      const spreadsList = [];
      for (let i = 0; i < Math.min(spread, 5); i += 1) spreadsList.push('p' + (10 + i) + ' (' + nf(w / h, 2) + ' ratio)');
      out.push('  ' + (spread ? 'Detected wide pages, for example ' + spreadsList.join(', ') : 'none declared: every page is single width'));
      out.push('  ' + (spread && aspect <= 1.15 ? '[!!] the declared spreads do not look wide in this page size' : '[ok] spread count matches the page ratio'));
      out.push('');
      out.push('PACKAGE');
      out.push('  # store without recompressing the images');
      out.push('  zip -0 -X -q comic.cbz *.jpg');
      out.push('  # add the metadata file first so readers see the series name');
      out.push('  zip -0 comic.cbz ComicInfo.xml');
      out.push('');
      out.push('ComicInfo.xml');
      out.push('  <?xml version="1.0" encoding="utf-8"?>');
      out.push('  <ComicInfo><Title>Series Title</Title><Series>Series</Series><Number>1</Number>');
      out.push('  <PageCount>' + pages + '</PageCount><LanguageISO>en</LanguageISO><Manga>' + (dir.indexOf('right') >= 0 ? 'YesAndRightToLeft' : 'No') + '</Manga></ComicInfo>');
      out.push('');
      out.push('NOTES');
      out.push('  - CBZ is a zip: keep the extension .cbz but the container plain deflate, no encryption.');
      out.push('  - Do not nest a folder inside the archive; some readers show an empty book.');
      out.push('  - ' + bytes(total) + ' is a comfortable size; above 400 MB some tablets stutter on page turns.');
      out.push('  - Name files with leading zeros, or page 10 sorts before page 2.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-deskew',
    group: GP,
    cat: 'pdf',
    name: 'Deskew Geometry',
    desc: 'Measures how far a tilted scan shifts at the corners, how much margin the rotation eats and the correction to apply.',
    fields: [
      { k: 'angle', l: 'Measured skew (degrees)', t: 'number', v: 1.4 },
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'dpi', l: 'Scan resolution (dpi)', t: 'number', v: 300 },
      { k: 'margin', l: 'Narrowest content margin (mm)', t: 'number', v: 10 },
      { k: 'dir', l: 'Tilt direction', t: 'select', v: 'clockwise', opts: ['clockwise', 'anticlockwise'] }
    ],
    run: (v) => {
      const angle = clamp(nn(v.angle, 1.4), -15, 15);
      const pw = Math.max(20, nn(v.pw, 210));
      const ph = Math.max(20, nn(v.ph, 297));
      const dpi = clamp(nn(v.dpi, 300), 72, 1200);
      const marg = clamp(nn(v.margin, 10), 0, Math.min(pw, ph) / 3);
      const dir = tt(v.dir, 'clockwise').toLowerCase();
      const rad = (Math.abs(angle) * Math.PI) / 180;
      const shiftX = ph * Math.sin(rad);
      const shiftY = pw * Math.sin(rad);
      const bw = pw * Math.cos(rad) + ph * Math.sin(rad);
      const bh = ph * Math.cos(rad) + pw * Math.sin(rad);
      const lossArea = (bw * bh - pw * ph) / (pw * ph);
      const extra = (bw - pw) / 2;
      const pxShift = (shiftX / 25.4) * dpi;
      const out = [];
      out.push('DESKEW GEOMETRY');
      out.push(rule('='));
      out.push(label('Skew', nf(Math.abs(angle), 2) + ' deg ' + dir + (angle < 0 ? ' (negative input)' : '')));
      out.push(label('Correction to apply', (dir.indexOf('anti') >= 0 ? '+' : '-') + nf(Math.abs(angle), 2) + ' deg'));
      out.push(label('Corner drift across the top', nf(shiftX, 1) + ' mm (' + nf(pxShift, 0) + ' px at ' + nf(dpi, 0) + ' dpi)'));
      out.push(label('Corner drift down the side', nf(shiftY, 1) + ' mm'));
      out.push(label('Bounding box after rotation', nf(bw, 1) + ' x ' + nf(bh, 1) + ' mm'));
      out.push(label('Blank wedges added', nf(extra, 1) + ' mm each side, ' + pct(lossArea, 1) + ' extra area'));
      out.push('');
      out.push('FIT CHECK');
      const after = marg - extra;
      out.push('  ' + (after >= 0 ? '[ok] ' + nf(after, 1) + ' mm of margin survives the rotation' : '[!!] rotation eats ' + nf(-after, 1) + ' mm of content margin; crop after deskewing'));
      out.push('  ' + label('Crop back to trim', 'turn the page by the angle, then crop to ' + nf(pw, 0) + ' x ' + nf(ph, 0) + ' mm'));
      out.push('  ' + label('Pixel loss at trim', nf(Math.tan(rad) * (ph / 25.4) * dpi, 0) + ' px of the edge is cut away'));
      out.push('');
      out.push('COMMANDS');
      out.push('  # ImageMagick, threshold 40 percent of the maximum skew it can find');
      out.push('  magick scan.png -background white -deskew 40% -sharpen 0x1 clean.png');
      out.push('  # apply a known angle exactly');
      out.push('  magick scan.png -background white -rotate ' + nf(-Math.abs(angle), 2) + ' -trim +repage clean.png');
      out.push('  # batch, then rebuild the PDF');
      out.push('  for f in page-*.png; do magick "$f" -deskew 40% "clean-$f"; done');
      out.push('  magick clean-*.png -compress jpeg -quality 90 deskewed.pdf');
      out.push('  # unpaper for a full clean-up chain');
      out.push('  unpaper --deskew-scan-deviation ' + nf(Math.abs(angle), 1) + ' in.png out.pnm');
      out.push('');
      out.push('NOTES');
      out.push('  - Above 3 degrees the white wedges are visible; crop to the text block afterwards.');
      out.push('  - Deskew before OCR: a 1 degree tilt costs several points of recognition accuracy.');
      out.push('  - Rotate the image, never the PDF page box; a /Rotate value turns the whole page including the crop.');
      out.push('  - Check a full page after the batch: auto deskew sometimes locks onto a table rule instead of the text baseline.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-page-labels',
    group: GP,
    cat: 'pdf',
    name: 'Page Label Composer',
    desc: 'Builds a label scheme from range expressions, validates the coverage and prints a label for every page range.',
    fields: [
      { k: 'spec', l: 'Ranges (1-4:i, 5-:1)', t: 'text', v: '1-4:i,5-:1' },
      { k: 'pages', l: 'Pages in the file', t: 'number', v: 40 },
      { k: 'style', l: 'Default style', t: 'select', v: 'decimal', opts: ['decimal', 'lower roman', 'upper roman', 'lower letters', 'upper letters'] },
      { k: 'start', l: 'Default start number', t: 'number', v: 1 }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 50000, 40);
      const spec = tt(v.spec, '1-' + pages + ':1');
      const defStyle = tt(v.style, 'decimal');
      const defStart = Math.max(1, iv(v.start, 1));
      const styleCode = (s) => {
        const t = String(s || '').toLowerCase();
        if (t === 'i') return 'roman lower';
        if (t === 'r' && t.length === 1) return 'roman lower';
        if (t === 'I') return 'roman upper';
        return t;
      };
      const mapStyle = (token) => {
        const t = String(token || '').trim().toLowerCase();
        if (t === 'i' || t === 'r') return 'roman lower';
        if (t === 'i'.toUpperCase() || t === 'R') return 'roman upper';
        if (t === 'a') return 'letters lower';
        if (t === 'A') return 'letters upper';
        if (t === '1' || t === 'd') return 'decimal';
        if (t === 'none' || t === 'n') return 'none';
        return 'decimal';
      };
      const segments = [];
      String(spec).split(',').map((s) => s.trim()).filter(Boolean).forEach((part) => {
        const bits = part.split(':');
        const range = parseRange(bits[0], pages);
        if (!range.length) return;
        const st = bits.length > 1 ? mapStyle(bits[1]) : mapStyle(defStyle.charAt(0));
        const num = bits.length > 2 ? Math.max(1, parseInt(bits[2], 10) || 1) : defStart;
        segments.push({ from: Math.min.apply(null, range), to: Math.max.apply(null, range), style: st, start: num });
      });
      if (!segments.length) segments.push({ from: 1, to: pages, style: 'decimal', start: defStart });
      const labelFor = (p) => {
        const seg = segments.filter((s) => p >= s.from && p <= s.to).slice(-1)[0];
        if (!seg) return '';
        const n = seg.start + (p - seg.from);
        if (seg.style === 'roman lower') return roman(n).toLowerCase();
        if (seg.style === 'roman upper') return roman(n);
        if (seg.style === 'letters lower') return alphaNum(n).toLowerCase();
        if (seg.style === 'letters upper') return alphaNum(n);
        if (seg.style === 'none') return '';
        return String(n);
      };
      const labels = [];
      for (let p = 1; p <= pages; p += 1) labels.push(labelFor(p));
      const gaps = [];
      labels.forEach((l, i) => {
        if (!l.length) gaps.push(i + 1);
      });
      const dup = labels.filter((l, i) => l.length && labels.indexOf(l) !== i);
      const out = [];
      out.push('PAGE LABEL COMPOSER');
      out.push(rule('='));
      out.push(label('Ranges given', String(segments.length)));
      segments.forEach((s) => out.push('  ' + padR('pages ' + s.from + '-' + s.to, 14) + s.style + ', starting at ' + s.start));
      out.push(label('Pages', String(pages)));
      out.push(label('Labelled', String(pages - gaps.length)));
      out.push(label('Unlabelled pages', gaps.length ? gaps.slice(0, 10).join(', ') + (gaps.length > 10 ? '...' : '') : 'none'));
      out.push(label('Duplicates', dup.length ? uniq(dup).slice(0, 8).join(', ') : 'none'));
      out.push('');
      out.push('LABELS, page -> label');
      const show = [];
      for (let p = 1; p <= Math.min(pages, 14); p += 1) show.push(p + ':' + (labels[p - 1] || '-'));
      for (let i = 0; i < show.length; i += 5) out.push('  ' + show.slice(i, i + 5).join('   '));
      if (pages > 14) out.push('  ... last page ' + pages + ':' + (labels[pages - 1] || '-'));
      out.push('');
      out.push('APPLY, pikepdf');
      out.push('  from pikepdf import Pdf, Dictionary, Array, String, Name');
      segments.slice(0, 3).forEach((s) => {
        const code = s.style === 'roman lower' ? 'r' : s.style === 'roman upper' ? 'R' : s.style === 'letters lower' ? 'a' : s.style === 'letters upper' ? 'A' : 'D';
        out.push('  # pages ' + s.from + '-' + s.to + ' as ' + s.style + ' from ' + s.start);
        out.push('  # /Nums [' + (s.from - 1) + ' << /S /' + code + ' /St ' + s.start + ' >>]');
      });
      out.push('  pdf.Root.PageLabels = pikepdf.Dictionary(Nums=[segment1, segment2])  # one entry per range above');
      out.push('');
      out.push('CHECK');
      out.push('  - A page label changes what the reader shows, not the physical page number.');
      out.push('  - Print references ("page 12") should use labels, so make sure the printed folio matches.');
      out.push('  - ' + (dup.length ? '[!!] duplicate labels make cross references ambiguous; adjust a start number.' : '[ok] every label is unique in this scheme.'));
      out.push('  - A cover page usually carries no label: use style none for page 1.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-read-aloud',
    group: GP,
    cat: 'pdf',
    name: 'Read Aloud Timing',
    desc: 'Converts a script into speaking time, marks chapter cues and writes the SSML and CLI commands for a synthetic voice.',
    fields: [
      { k: 'text', l: 'Text to read', t: 'textarea', v: 'Welcome to the quarterly briefing. Revenue grew by twelve percent across the northern region, while logistics costs held flat. Three new depots opened in October. The board will review the expansion plan in March.', rows: 6 },
      { k: 'wpm', l: 'Speaking rate (words per minute)', t: 'number', v: 155 },
      { k: 'pages', l: 'Source pages', t: 'number', v: 12 },
      { k: 'pause', l: 'Pause at a heading (seconds)', t: 'number', v: 0.8 },
      { k: 'headings', l: 'Headings in the script', t: 'number', v: 4 },
      { k: 'voice', l: 'Voice', t: 'select', v: 'en-IN female', opts: ['en-IN female', 'en-IN male', 'en-US female', 'en-GB male'] }
    ],
    run: (v) => {
      const body = tt(v.text, 'No text supplied');
      const wpm = clamp(nn(v.wpm, 155), 60, 400);
      const pages = clampInt(v.pages, 1, 50000, 12);
      const pause = clamp(nn(v.pause, 0.8), 0, 5);
      const headings = clampInt(v.headings, 0, 500, 4);
      const words = list(body).length;
      const minutes = words / wpm;
      const pauseSec = headings * pause;
      const total = minutes * 60 + pauseSec;
      const perPage = safeDiv(words, pages);
      const out = [];
      out.push('READ ALOUD TIMING');
      out.push(rule('='));
      out.push(label('Words', String(words)));
      out.push(label('Speaking rate', nf(wpm, 0) + ' wpm (' + nf(60 / wpm, 2) + ' s per word)'));
      out.push(label('Reading time', Math.floor(total / 60) + ' min ' + nf(total % 60, 0) + ' s'));
      out.push(label('Pauses', headings + ' headings x ' + nf(pause, 1) + ' s = ' + nf(pauseSec, 1) + ' s'));
      out.push(label('Per page', nf(perPage, 0) + ' words, about ' + nf((perPage / wpm) * 60, 0) + ' s'));
      out.push(label('Whole document', nf(total, 0) + ' s, covering ' + pages + ' pages of source'));
      out.push('');
      out.push('TIMELINE');
      let t = 0;
      out.push('  0:00  start, 3 s room tone');
      for (let h = 1; h <= Math.min(headings, 6); h += 1) {
        t += (words / Math.max(1, headings) / wpm) * 60 + pause;
        const mm = Math.floor(t / 60);
        const ss = Math.round(t % 60);
        out.push('  ' + mm + ':' + String(ss).padStart(2, '0') + '  heading ' + h + ' cue');
      }
      out.push('');
      out.push('SSML');
      out.push('  <speak version="1.0" xml:lang="en-IN">');
      out.push('    <prosody rate="' + nf(wpm / 175, 2) + '" pitch="+0st">');
      out.push('      ' + escHtml(body.slice(0, 140)) + (body.length > 140 ? '...' : ''));
      out.push('    </prosody>');
      out.push('    <break time="' + nf(pause * 1000, 0) + 'ms"/>');
      out.push('  </speak>');
      out.push('');
      out.push('COMMANDS');
      out.push('  # offline, espeak-ng at the chosen rate');
      out.push('  espeak-ng -v en-in -s ' + nf(wpm, 0) + ' -w speech.wav script.txt');
      out.push('  # piper, a natural voice, then join to the source');
      out.push('  cat script.txt | piper --model en_US-lessac-medium.onnx --length_scale ' + nf(175 / wpm, 2) + ' --output_file speech.wav');
      out.push('  ffmpeg -i speech.wav -ar 44100 -ac 1 -b:a 128k speech.mp3');
      out.push('');
      out.push('NOTES');
      out.push('  - ' + nf(wpm, 0) + ' wpm is a measured pace for instructions; 180 is brisk and 130 is deliberate.');
      out.push('  - Abbreviations and numbers need expanding first (Rs. 45,200 -> "forty five thousand two hundred rupees").');
      out.push('  - Screen readers ignore the PDF layout and read tag order, so fix the reading order before relying on it.');
      out.push('  - Leave 300 ms of silence between sections; long text with no breaks sounds robotic.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-to-html',
    group: GP,
    cat: 'pdf',
    name: 'PDF to HTML Fidelity Plan',
    desc: 'Scores how well a page converts to the web, counts the images and links, and produces a semantic HTML skeleton.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 30 },
      { k: 'cols', l: 'Columns per page', t: 'number', v: 1 },
      { k: 'imgs', l: 'Images per page', t: 'number', v: 3 },
      { k: 'links', l: 'Links per page', t: 'number', v: 4 },
      { k: 'tables', l: 'Tables per page', t: 'number', v: 1 },
      { k: 'kind', l: 'Source type', t: 'select', v: 'digital text', opts: ['digital text', 'scan with OCR', 'scan without OCR'] },
      { k: 'mode', l: 'Output', t: 'select', v: 'one page per HTML', opts: ['one page per HTML', 'single scrolling page'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 20000, 30);
      const cols = clampInt(v.cols, 1, 4, 1);
      const imgs = clamp(nn(v.imgs, 3), 0, 100);
      const links = clamp(nn(v.links, 4), 0, 500);
      const tables = clamp(nn(v.tables, 1), 0, 50);
      const kind = tt(v.kind, 'digital text').toLowerCase();
      const mode = tt(v.mode, 'one page per HTML');
      const hasText = kind.indexOf('without') < 0;
      const base = hasText ? 82 : 18;
      let score = base - (cols - 1) * 12 - Math.min(12, imgs * 0.8) - Math.min(10, tables * 4);
      if (kind.indexOf('ocr') >= 0) score -= 6;
      score = clamp(score, 5, 96);
      const nodes = pages * (hasText ? 220 : 12);
      const imageOut = Math.round(pages * imgs);
      const out = [];
      out.push('PDF TO HTML FIDELITY PLAN');
      out.push(rule('='));
      out.push(label('Source', pages + ' pages, ' + kind));
      out.push(label('Content per page', cols + ' column(s), ' + nf(tables, 1) + ' tables, ' + nf(imgs, 1) + ' images, ' + nf(links, 1) + ' links'));
      out.push(label('Reflow score', score + '/100 ' + (score > 75 ? '(good)' : score > 50 ? '(needs work)' : '(poor)')));
      out.push(label('DOM nodes', nf(nodes, 0) + ' elements'));
      out.push(label('Images to export', String(imageOut) + ' (' + bytes(imageOut * 90 * 1024) + ' at 90 KB each)'));
      out.push(label('Links to rewrite', String(Math.round(pages * links))));
      out.push(label('Output mode', mode));
      out.push('');
      out.push('WHAT SCORES IT DOWN');
      if (!hasText) out.push('  [!!] No text layer: the result is a page image and scores as an archive, not a web page.');
      if (cols > 1) out.push('  [!!] ' + cols + ' columns: extracted text interleaves unless each column is cropped first.');
      if (tables > 0.5) out.push('  [!!] Tables become div soup; they need real <table> markup by hand.');
      if (imgs > 4) out.push('  [i] ' + nf(imgs, 0) + ' images per page: budget alt text and lazy loading for each.');
      out.push('  [i] Headers and footers repeat in the extracted body and must be stripped by pattern.');
      out.push('');
      out.push('HTML SKELETON');
      out.push('  <!doctype html><html lang="en"><head><meta charset="utf-8">');
      out.push('  <meta name="viewport" content="width=device-width, initial-scale=1">');
      out.push('  <title>Document title</title></head><body>');
      out.push('  <main>');
      out.push('    <h1>Document title</h1>');
      out.push('    <section aria-labelledby="s1"><h2 id="s1">Section heading</h2>');
      out.push('      <p>Body paragraph, one per original paragraph.</p>');
      out.push('      <figure><img src="img/page-01-fig-1.png" alt="Describe the figure"><figcaption>Figure 1</figcaption></figure>');
      out.push('    </section>');
      out.push('  </main>');
      out.push('  <nav aria-label="Pages">' + (mode.indexOf('single') >= 0 ? 'in-page anchors' : '<a href="page-02.html">Next</a>') + '</nav>');
      out.push('  </body></html>');
      out.push('');
      out.push('COMMANDS');
      out.push('  # one HTML per page with images alongside');
      out.push('  pdftohtml -c -s -noframes -zoom 1.5 input.pdf output.html');
      out.push('  # single file, text first');
      out.push('  pdftohtml -s -i -noframes input.pdf output.html');
      out.push('  # complex layout, css positioned');
      out.push('  pdf2htmlEX --zoom 1.3 input.pdf');
      out.push('');
      out.push('CHECK');
      out.push('  - At 375 px wide the page must not scroll sideways; if it does, the columns survived as fixed widths.');
      out.push('  - Select a paragraph: the copy should not contain line breaks from the original column width.');
      out.push('  - Every one of the ' + imageOut + ' images needs an alt attribute, empty only if purely decorative.');
      out.push('  - Run a heading check: the page needs exactly one h1 and no skipped levels.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-scan-effect',
    group: GP,
    cat: 'pdf',
    name: 'Scan Effect Builder',
    desc: 'Makes a clean page look scanned: computes the pixel canvas, sets tone and rotation, and prices the file size.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: 8 },
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'dpi', l: 'Scan resolution (dpi)', t: 'number', v: 200 },
      { k: 'rot', l: 'Rotation (degrees)', t: 'number', v: 0.6 },
      { k: 'tone', l: 'Paper tone', t: 'select', v: 'warm cream', opts: ['white', 'warm cream', 'grey recycled', 'blue-grey'] },
      { k: 'noise', l: 'Grain strength (0-20)', t: 'number', v: 4 },
      { k: 'shadow', l: 'Edge shadow', t: 'select', v: 'soft', opts: ['none', 'soft', 'strong'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 5000, 8);
      const pw = Math.max(20, nn(v.pw, 210));
      const ph = Math.max(20, nn(v.ph, 297));
      const dpi = clamp(nn(v.dpi, 200), 72, 600);
      const rot = clamp(nn(v.rot, 0.6), -5, 5);
      const tone = tt(v.tone, 'warm cream').toLowerCase();
      const noise = clamp(nn(v.noise, 4), 0, 20);
      const shadow = tt(v.shadow, 'soft').toLowerCase();
      const pxW = Math.round((pw / 25.4) * dpi);
      const pxH = Math.round((ph / 25.4) * dpi);
      const mp = (pxW * pxH) / 1e6;
      const perPage = pxW * pxH * 0.28;
      const toneHex = tone.indexOf('cream') >= 0 ? '#FBF6E9' : tone.indexOf('grey') >= 0 ? '#EDEDEA' : tone.indexOf('blue') >= 0 ? '#E9EEF2' : '#FFFFFF';
      const out = [];
      out.push('SCAN EFFECT BUILDER');
      out.push(rule('='));
      out.push(label('Canvas per page', pxW + ' x ' + pxH + ' px (' + nf(mp, 1) + ' MP at ' + nf(dpi, 0) + ' dpi)'));
      out.push(label('Paper tone', tone + ' ' + toneHex));
      out.push(label('Rotation', nf(rot, 2) + ' deg, applied before the shadow'));
      out.push(label('Grain', nf(noise, 0) + '/20 (' + (noise < 3 ? 'subtle' : noise < 8 ? 'visible on a phone' : 'obvious') + ')'));
      out.push(label('Edge shadow', shadow));
      out.push(label('Size per page', bytes(perPage)));
      out.push(label('Whole run', bytes(perPage * pages)));
      out.push('');
      out.push('LOOK');
      out.push('  - ' + (tone === 'white' ? 'Pure white reads as a digital export, not a scan.' : 'A slight tone ' + toneHex + ' reads as paper without looking dirty.'));
      out.push('  - Rotation of ' + nf(rot, 2) + ' deg is enough to look hand fed; more than 2 deg looks careless.');
      out.push('  - Shadow belongs on one edge only; a full vignette reads as a phone photo, not a flatbed.');
      out.push('  - Keep the text black: greying the ink is what makes a fake scan obvious.');
      out.push('');
      out.push('IMAGEMAGICK CHAIN');
      out.push('  magick page.png \\');
      out.push('    -background "' + toneHex + '" -rotate ' + nf(rot, 2) + ' -gravity center -extent ' + pxW + 'x' + pxH + ' \\');
      out.push('    -colorspace sRGB -attenuate ' + nf(noise / 20, 2) + ' +noise Gaussian \\');
      if (shadow !== 'none') out.push('    -fill black -colorize 0% \\( +clone -blur 0x' + (shadow === 'strong' ? '24' : '12') + ' -level 0%,' + (shadow === 'strong' ? '70%' : '85%') + '% \\) -compose multiply -composite \\');
      out.push('    -quality 82 scan-' + '01' + '.jpg');
      out.push('  # assemble the pages');
      out.push('  magick scan-*.jpg -compress jpeg -quality 82 scanned.pdf');
      out.push('');
      out.push('CAUTION');
      out.push('  - Adding a scan look to a text PDF destroys the text layer: search, copy and accessibility are gone.');
      out.push('  - Never fake a scan of a signed or official document; the added noise can be read as tampering.');
      out.push('  - Shadow and grain raise the file size by ' + pct(safeDiv(perPage, pxW * pxH * 0.12), 0) + ' against a clean JPEG.');
      out.push('  - If the aim is a smaller file, use the compression tool instead: this one makes files bigger on purpose.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-split-spread',
    group: GP,
    cat: 'pdf',
    name: 'Spread Splitter Planner',
    desc: 'Splits scanned two-page spreads into single pages, with the crop boxes, resulting page order and the image command.',
    fields: [
      { k: 'pages', l: 'Spread images', t: 'number', v: 40 },
      { k: 'w', l: 'Spread width (px)', t: 'number', v: 3200 },
      { k: 'h', l: 'Spread height (px)', t: 'number', v: 2200 },
      { k: 'gutter', l: 'Gutter width (px)', t: 'number', v: 16 },
      { k: 'dpi', l: 'Scan resolution (dpi)', t: 'number', v: 300 },
      { k: 'every', l: 'Every image is a spread?', t: 'select', v: 'yes', opts: ['yes', 'no - only wide ones'] },
      { k: 'order', l: 'Page order after the split', t: 'select', v: 'left then right', opts: ['left then right', 'right then left'] }
    ],
    run: (v) => {
      const pages = clampInt(v.pages, 1, 20000, 40);
      const w = clamp(nn(v.w, 3200), 100, 30000);
      const h = clamp(nn(v.h, 2200), 100, 30000);
      const gut = clamp(nn(v.gutter, 16), 0, 400);
      const dpi = clamp(nn(v.dpi, 300), 72, 1200);
      const allSpreads = tt(v.every, 'yes').toLowerCase().indexOf('yes') === 0;
      const leftFirst = tt(v.order, 'left then right').toLowerCase().indexOf('left') === 0;
      const halfW = Math.floor((w - gut) / 2);
      const spreadCount = allSpreads ? pages : Math.max(1, Math.round(pages * 0.6));
      const singles = pages - spreadCount;
      const newPages = spreadCount * 2 + singles;
      const mmW = (halfW / dpi) * 25.4;
      const mmH = (h / dpi) * 25.4;
      const out = [];
      out.push('SPREAD SPLITTER PLANNER');
      out.push(rule('='));
      out.push(label('Input', pages + ' images at ' + w + ' x ' + h + ' px (' + nf(w / h, 2) + ' ratio)'));
      out.push(label('Halves', halfW + ' px wide after a ' + gut + ' px gutter'));
      out.push(label('Half page size', nf(mmW, 0) + ' x ' + nf(mmH, 0) + ' mm at ' + nf(dpi, 0) + ' dpi'));
      out.push(label('Spreads detected', spreadCount + ' of ' + pages + ' (ratio ' + (w / h > 1.2 ? 'looks like a spread' : 'is close to a single page') + ')'));
      out.push(label('Output pages', String(newPages)));
      out.push(label('Order', leftFirst ? 'left half, then right half' : 'right half, then left half'));
      out.push('');
      out.push('CROP BOXES, pixels, origin top-left');
      out.push('  left  : 0,0 -> ' + halfW + ',' + h);
      out.push('  right : ' + (halfW + gut) + ',0 -> ' + w + ',' + h);
      out.push('');
      out.push('PAGE MAP');
      const map = [];
      for (let i = 1; i <= Math.min(spreadCount, 3); i += 1) {
        const a = i * 2 - 1;
        const b = i * 2;
        map.push('img ' + i + ' -> p' + (leftFirst ? a : b) + ' (left), p' + (leftFirst ? b : a) + ' (right)');
      }
      map.forEach((m) => out.push('  ' + m));
      if (spreadCount > 3) out.push('  ... ' + (spreadCount - 3) + ' more spreads');
      out.push('');
      out.push('COMMANDS');
      out.push('  # split every spread, keeping a clean gutter');
      out.push('  magick spread-01.jpg -crop ' + halfW + 'x' + h + '+0+0 +repage left-01.jpg');
      out.push('  magick spread-01.jpg -crop ' + halfW + 'x' + h + '+' + (halfW + gut) + '+0 +repage right-02.jpg');
      out.push('  # or a single call over the folder');
      out.push('  for f in spread-*.jpg; do n=${f%.jpg}; magick "$f" -crop 2x1@ +repage -bordercolor white -border 0 "${n}-%d.jpg"; done');
      out.push('  # reassemble in reading order');
      out.push('  magick page-*.jpg -density ' + nf(dpi, 0) + ' split.pdf');
      out.push('');
      out.push('CHECKS');
      out.push('  - The gutter is discarded, not stretched: ' + gut + ' px is about ' + nf((gut / dpi) * 25.4, 1) + ' mm of spine shadow.');
      out.push('  - Each half should be portrait (' + nf(mmW, 0) + ' x ' + nf(mmH, 0) + ' mm); a landscape half means the split line was wrong.');
      out.push('  - ' + (newPages % 2 === 0 ? '[ok] ' + newPages + ' pages makes even signatures.' : '[i] ' + newPages + ' pages is odd: one blank is needed for duplex printing.'));
      out.push('  - Read the last spread first: that is where a missed detection shows up as a half page.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-fonts',
    group: GP,
    cat: 'pdf',
    name: 'PDF Font Audit',
    desc: 'Lists every face, flags the ones that are not embedded or are Type 3, and prices the embedding fix.',
    fields: [
      { k: 'fonts', l: 'Fonts (name | type | embedded | subset | KB)', t: 'textarea', v: 'Calibri | TrueType | yes | subset | 42\nArial | TrueType | no | no | 0\nTimes-Roman | Type1 | no | no | 0\nLogoGlyphs | Type3 | yes | no | 12\nCalibri-Bold | TrueType | yes | subset | 38', rows: 7 },
      { k: 'pages', l: 'Pages', t: 'number', v: 24 },
      { k: 'printer', l: 'Where it will be printed', t: 'select', v: 'office laser', opts: ['office laser', 'commercial press', 'screen only'] }
    ],
    run: (v) => {
      const rows = lines(v.fonts).map((l) => {
        const p = cells(l);
        return {
          name: tt(p[0], 'Unknown'),
          type: tt(p[1], 'TrueType'),
          emb: /^(y|yes|true|1)$/i.test(tt(p[2], 'no')),
          sub: /sub|yes/i.test(tt(p[3], 'no')),
          kb: Math.max(0, nn(p[4], 0))
        };
      }).filter((r) => r.name.length > 0);
      const pages = clampInt(v.pages, 1, 50000, 24);
      const where = tt(v.printer, 'office laser').toLowerCase();
      const missing = rows.filter((r) => !r.emb);
      const type3 = rows.filter((r) => /type\s*3/i.test(r.type));
      const subsets = rows.filter((r) => r.sub);
      const totalKB = rows.reduce((s, r) => s + r.kb, 0);
      const embedCost = missing.reduce((s, r) => s + (r.sub ? 28 : 180), 0);
      const out = [];
      out.push('PDF FONT AUDIT');
      out.push(rule('='));
      out.push(padR('FONT', 22) + padR('TYPE', 10) + padR('EMBED', 7) + padR('SUBSET', 8) + 'KB');
      rows.slice(0, 14).forEach((r) => {
        out.push(padR(r.name.length > 20 ? r.name.slice(0, 19) + '.' : r.name, 22) + padR(r.type, 10) + padR(r.emb ? 'yes' : 'NO', 7) + padR(r.sub ? 'yes' : 'no', 8) + nf(r.kb, 0));
      });
      if (rows.length > 14) out.push('  ... ' + (rows.length - 14) + ' more');
      out.push('');
      out.push(label('Faces used', String(rows.length)));
      out.push(label('Not embedded', missing.length ? missing.map((r) => r.name).join(', ') : 'none'));
      out.push(label('Subset', String(subsets.length) + ' of ' + rows.length));
      out.push(label('Type 3 (outline drawn)', type3.length ? type3.map((r) => r.name).join(', ') : 'none'));
      out.push(label('Font payload', bytes(totalKB * 1024)));
      out.push(label('Cost to embed the rest', bytes(embedCost * 1024) + ' (' + nf(safeDiv(embedCost, Math.max(1, totalKB)), 2) + 'x current font size)'));
      out.push('');
      out.push('RISK');
      const risk = missing.length === 0 ? 'low' : where.indexOf('press') >= 0 ? 'high' : where.indexOf('screen') >= 0 ? 'medium' : 'medium-high';
      out.push('  ' + label('Verdict', risk + ' for ' + where));
      if (missing.length) out.push('  [!!] An unembedded face is substituted by the reader: line breaks, spacing and page count can change.');
      if (type3.length) out.push('  [!!] Type 3 fonts are bitmaps or drawn outlines: they print jagged and fail most preflight profiles.');
      if (subsets.length === rows.length) out.push('  [i] Every face is subset, which is fine for print but breaks text edits later.');
      if (!missing.length && !type3.length) out.push('  [ok] All faces are embedded and none are Type 3.');
      out.push('');
      out.push('COMMANDS');
      out.push('  pdffonts input.pdf');
      out.push('  # embed missing faces by re-distilling with a font path');
      out.push('  gs -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -dEmbedAllFonts=true -dSubsetFonts=true \\');
      out.push('     -sFONTPATH=/usr/share/fonts/truetype -sOutputFile=embedded.pdf input.pdf');
      out.push('  # outline everything for a press PDF');
      out.push('  gs -dNOPAUSE -dBATCH -sDEVICE=pdfwrite -dNoOutputFonts -sOutputFile=outlined.pdf input.pdf');
      out.push('  # list which pages use which face');
      out.push('  mutool info -F input.pdf');
      out.push('');
      out.push('NOTES');
      out.push('  - ' + (rows.length > 6 ? rows.length + ' faces is a lot for one document: consolidate to three or four.' : 'A small font set keeps the file light and consistent.'));
      out.push('  - Outlining removes the text layer: do it last, on a copy, and keep the live-text master.');
      out.push('  - Check the licence before embedding: some faces forbid document embedding or subsetting.');
      out.push('  - At ' + pages + ' pages, a fully embedded set adds roughly ' + bytes(Math.max(embedCost, 1) * 1024) + ' to the file.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-optimize',
    group: GP,
    cat: 'pdf',
    name: 'PDF Optimisation Planner',
    desc: 'Prices each cleanup step against the file, stacks the savings in the best order and stops when the target is met.',
    fields: [
      { k: 'size', l: 'Current size (MB)', t: 'number', v: 24 },
      { k: 'pages', l: 'Pages', t: 'number', v: 60 },
      { k: 'dpi', l: 'Image resolution (dpi)', t: 'number', v: 400 },
      { k: 'imgshare', l: 'Image share of the file (%)', t: 'number', v: 78 },
      { k: 'fonts', l: 'Font files embedded', t: 'number', v: 6 },
      { k: 'target', l: 'Target size (MB)', t: 'number', v: 8 }
    ],
    run: (v) => {
      const size = Math.max(0.1, nn(v.size, 24));
      const pages = clampInt(v.pages, 1, 50000, 60);
      const dpi = clamp(nn(v.dpi, 400), 72, 1200);
      const imgShare = clamp(nn(v.imgshare, 78), 0, 99) / 100;
      const fonts = clampInt(v.fonts, 0, 200, 6);
      const target = Math.max(0, nn(v.target, 8));
      const imgMB = size * imgShare;
      const fontMB = Math.min(size * 0.2, fonts * 0.35);
      const otherMB = Math.max(0, size - imgMB - fontMB);
      const actions = [
        { name: 'Downsample images to 150 dpi', save: imgMB * (1 - Math.pow(Math.min(150, dpi) / dpi, 2)) * 0.9, note: 'biggest single win on a scan' },
        { name: 'Recompress colour images at q75', save: imgMB * 0.22, note: 'JPEG re-encode, keeps layout' },
        { name: 'Convert grey images to 1-bit', save: imgMB * 0.08, note: 'text scans only, check halftones' },
        { name: 'Subset and dedupe fonts', save: fontMB * 0.45, note: 'safe on every file' },
        { name: 'Remove duplicate resources', save: otherMB * 0.25, note: 'repeated logos and colour spaces' },
        { name: 'Strip metadata and thumbnails', save: otherMB * 0.05, note: 'small but free' },
        { name: 'Object streams and linearise', save: otherMB * 0.12, note: 'faster opening, slight gain' }
      ];
      let cur = size;
      actions.forEach((a) => {
        a.save = Math.max(0, Math.min(a.save, cur * 0.7));
        cur -= a.save;
        a.after = cur;
      });
      const out = [];
      out.push('PDF OPTIMISATION PLANNER');
      out.push(rule('='));
      out.push(label('File', nf(size, 2) + ' MB, ' + pages + ' pages'));
      out.push(label('Composition', 'images ' + bytes(imgMB * 1024 * 1024) + ', fonts ' + bytes(fontMB * 1024 * 1024) + ', other ' + bytes(otherMB * 1024 * 1024)));
      out.push(label('Target', target > 0 ? nf(target, 2) + ' MB' : 'not set'));
      out.push('');
      out.push(padR('STEP', 34) + padR('SAVES', 11) + padR('RUNNING', 11) + 'STATUS');
      let hit = false;
      actions.forEach((a) => {
        const met = target > 0 && a.after <= target;
        const ok = met && !hit ? 'target met' : '';
        if (met) hit = true;
        out.push(padR(a.name, 34) + padR('-' + nf(a.save, 1) + ' MB', 11) + padR(nf(a.after, 1) + ' MB', 11) + ok);
      });
      out.push('');
      out.push(label('Best case', nf(cur, 2) + ' MB (' + pct(1 - cur / size, 0) + ' smaller)'));
      out.push(label('Per page after', bytes((cur * 1024 * 1024) / pages)));
      out.push(label('Target reachable', target <= 0 ? 'no target set' : cur <= target ? 'yes' : 'no, still ' + nf(cur - target, 1) + ' MB over'));
      out.push('');
      out.push('ORDER THAT WORKS');
      out.push('  1. Remove duplicates and unused resources first: later steps then have less to chew on.');
      out.push('  2. Downsample once, to a single target dpi. Repeated re-encoding only adds artefacts.');
      out.push('  3. Recompress images, then subset fonts, then linearise last.');
      out.push('  4. Keep the master. Never overwrite the only copy with an optimised version.');
      out.push('');
      out.push('COMMANDS');
      out.push('  gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.7 -dPDFSETTINGS=/ebook \\');
      out.push('     -dDownsampleColorImages=true -dColorImageResolution=150 \\');
      out.push('     -dDownsampleGrayImages=true -dGrayImageResolution=150 \\');
      out.push('     -dSubsetFonts=true -dEmbedAllFonts=true -dCompressFonts=true \\');
      out.push('     -dNOPAUSE -dBATCH -sOutputFile=optimised.pdf input.pdf');
      out.push('  qpdf --linearize --object-streams=generate --recompress-flate optimised.pdf final.pdf');
      out.push('');
      out.push('WATCH');
      out.push('  - ' + (dpi > 300 ? 'The images sit at ' + nf(dpi, 0) + ' dpi: 150 is plenty for screen, 300 for print, below that text greys out.' : 'Images are already at ' + nf(dpi, 0) + ' dpi, so downsampling will not help much.'));
      out.push('  - Ghostscript re-renders transparency and can drop tags; check the accessible copy afterwards.');
      out.push('  - ' + (target > 0 && cur > target ? 'To reach ' + nf(target, 1) + ' MB, split the document or accept 120 dpi images.' : 'A smaller target needs structural changes, not more compression.'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-remove-watermark',
    group: GP,
    cat: 'pdf',
    name: 'Watermark Removal Planner',
    desc: 'Judges whether a watermark is a separate object or baked into the page, then gives the cheapest removal route.',
    fields: [
      { k: 'kind', l: 'Watermark type', t: 'select', v: 'text', opts: ['text', 'image', 'diagonal text', 'tiled'] },
      { k: 'opacity', l: 'Opacity (%)', t: 'number', v: 18 },
      { k: 'cover', l: 'Area covered (%)', t: 'number', v: 45 },
      { k: 'pages', l: 'Pages affected', t: 'number', v: 30 },
      { k: 'color', l: 'Colour', t: 'select', v: 'grey', opts: ['grey', 'coloured', 'white'] },
      { k: 'text', l: 'Watermark text (if known)', t: 'text', v: 'DRAFT' },
      { k: 'own', l: 'You hold the rights to this file?', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const kind = tt(v.kind, 'text').toLowerCase();
      const op = clamp(nn(v.opacity, 18), 1, 100);
      const cover = clamp(nn(v.cover, 45), 1, 100);
      const pages = clampInt(v.pages, 1, 50000, 30);
      const color = tt(v.color, 'grey').toLowerCase();
      const text = tt(v.text, 'DRAFT');
      const own = tt(v.own, 'yes').toLowerCase() === 'yes';
      let difficulty = 1;
      if (kind.indexOf('tiled') >= 0) difficulty += 3;
      if (kind.indexOf('image') >= 0) difficulty += 2;
      if (kind.indexOf('diagonal') >= 0) difficulty += 1;
      if (op < 15) difficulty += 1;
      if (color === 'white') difficulty += 1;
      if (cover > 60) difficulty += 1;
      difficulty = clamp(difficulty, 1, 8);
      const approach = kind.indexOf('image') >= 0 ? 'inpaint or patch the region' : difficulty <= 3 ? 'delete the marked content from the stream' : 'rebuild the page without the overlay';
      const out = [];
      out.push('WATERMARK REMOVAL PLANNER');
      out.push(rule('='));
      out.push(label('Watermark', kind + ', ' + nf(op, 0) + '% opacity, ' + nf(cover, 0) + '% of the page'));
      out.push(label('Pages', String(pages)));
      out.push(label('Difficulty', difficulty + '/8 ' + (difficulty <= 2 ? '(easy)' : difficulty <= 4 ? '(moderate)' : difficulty <= 6 ? '(awkward)' : '(effectively a rebuild)')));
      out.push(label('Best route', approach));
      out.push(label('Rights confirmed', own ? 'yes' : 'NO - do not proceed on a file you do not own'));
      out.push('');
      if (!own) {
        out.push('STOP: removing a watermark from a document you do not own is a licence breach in most cases.');
        out.push('Ask the issuing service for a clean copy instead.');
        return out.join('\n');
      }
      out.push('WHY THE TYPE MATTERS');
      out.push('  - A text stamp drawn as its own content stream object can be deleted in one step.');
      out.push('  - A stamp merged into the page content (printed or flattened) has no separate object: the pixels are gone.');
      out.push('  - A tiled pattern is usually a single XObject painted repeatedly; remove the reference and the tiles go.');
      out.push('  - A white watermark is invisible on screen but prints as a grey box on a laser; it is still an object.');
      out.push('  - A diagonal stamp at ' + nf(op, 0) + '% over body text cannot be erased without taking the text underneath.');
      out.push('');
      out.push('STEPS');
      out.push('  1. qpdf --qdf --object-streams=disable input.pdf unpacked.pdf');
      out.push('  2. grep -a -n "' + text + '" unpacked.pdf   # find the text object');
      out.push('  3. Edit the content stream, delete the BT..ET block that draws "' + text + '", keep the q/Q nesting balanced.');
      out.push('  4. fix-qdf unpacked.pdf > cleaned.pdf && qpdf --check cleaned.pdf');
      out.push('  5. Compare page 1 against the original at 100 percent, then the last page.');
      out.push('');
      out.push('COMMANDS');
      out.push('  # drop the stamp with pikepdf filter');
      out.push('  python3 - <<PY');
      out.push('  import pikepdf, re');
      out.push('  pdf = pikepdf.open("in.pdf")');
      out.push('  for page in pdf.pages:');
      out.push('      data = page.Contents.read_bytes()');
      out.push('      page.Contents.write(re.sub(rb"BT.*?' + 'STAMP' + '.*?ET", b"", data, flags=re.S))');
      out.push('  pdf.save("out.pdf")');
      out.push('  PY');
      out.push('  # rebuild a page from the visible content only');
      out.push('  mutool clean -gggg -d input.pdf clean.pdf');
      out.push('  # image watermark on a scan: patch the area');
      out.push('  magick scan.png -region ' + nf(cover, 0) + 'x' + nf(cover, 0) + '%+0+0 -blur 0x8 patch.png');
      out.push('');
      out.push('VERIFY');
      out.push('  pdftotext cleaned.pdf - | grep -c "' + text + '"   # expect 0');
      out.push('  # and check the page still renders: a broken q/Q balance turns the page blank');
      out.push('  pdftoppm -r 100 -f 1 -l 1 cleaned.pdf check');
      out.push('');
      out.push('NOTE: if the watermark is part of a fixed background image, removal means repainting that area, and a careful reader will see the patch.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-repair',
    group: GP,
    cat: 'pdf',
    name: 'PDF Repair Diagnoser',
    desc: 'Weighs the symptoms you can see, ranks the repair routes by likely success and gives the commands in the right order.',
    fields: [
      { k: 'open', l: 'Does it open at all?', t: 'select', v: 'yes, with warnings', opts: ['yes, cleanly', 'yes, with warnings', 'no'] },
      { k: 'xref', l: 'Cross reference errors?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'trunc', l: 'File was truncated or copied mid-download?', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'pages', l: 'Pages missing or blank?', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'imgs', l: 'Images grey or missing?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'size', l: 'File size (MB)', t: 'number', v: 9.4 },
      { k: 'enc', l: 'Encrypted?', t: 'select', v: 'no', opts: ['no', 'yes'] }
    ],
    run: (v) => {
      const open = tt(v.open, 'yes, with warnings').toLowerCase();
      const xref = on(v.xref);
      const trunc = on(v.trunc);
      const pages = on(v.pages);
      const imgs = on(v.imgs);
      const size = Math.max(0.01, nn(v.size, 9.4));
      const enc = on(v.enc);
      const routes = [
        { name: 'qpdf --check + rewrite', score: 0, why: 'fixes the cross reference table and object streams', cmd: 'qpdf --replace-input --object-streams=generate input.pdf' },
        { name: 'mutool clean -gggg', score: 0, why: 'rebuilds the file and decompresses damaged streams', cmd: 'mutool clean -gggg input.pdf repaired.pdf' },
        { name: 'Ghostscript re-distill', score: 0, why: 're-renders every page, loses some structure but almost always opens', cmd: 'gs -o repaired.pdf -sDEVICE=pdfwrite input.pdf' },
        { name: 'pdftk rebuild', score: 0, why: 'rewrites the catalogue, drops javascript and forms', cmd: 'pdftk input.pdf output repaired.pdf' }
      ];
      if (open.indexOf('no') === 0) routes[2].score += 45;
      if (xref) routes[0].score += 40;
      if (trunc) routes[0].score += 15;
      routes[1].score += 30;
      if (imgs || pages) routes[1].score += 15;
      if (imgs) routes[2].score += 25;
      if (pages) routes[3].score += 10;
      if (enc) {
        routes.forEach((r) => { r.score -= 20; });
        routes[2].score += 10;
      }
      routes.forEach((r) => { r.score = clamp(r.score, 1, 95); });
      routes.sort((a, b) => b.score - a.score);
      const out = [];
      out.push('PDF REPAIR DIAGNOSER');
      out.push(rule('='));
      out.push(label('Symptoms', [xref ? 'xref errors' : '', trunc ? 'truncated' : '', pages ? 'missing pages' : '', imgs ? 'broken images' : '', enc ? 'encrypted' : ''].filter(Boolean).join(', ') || 'none reported'));
      out.push(label('Opens', open));
      out.push(label('File', nf(size, 2) + ' MB'));
      out.push('');
      out.push(padR('ROUTE', 26) + padR('LIKELY', 9) + 'WHY');
      routes.forEach((r) => out.push(padR(r.name, 26) + padR(r.score + '%', 9) + r.why));
      out.push('');
      out.push('SEQUENCE');
      out.push('  1. Keep a byte copy: cp input.pdf input.orig.pdf');
      out.push('  2. ' + routes[0].cmd);
      out.push('  3. qpdf --check repaired.pdf   # read every warning, not just the exit code');
      out.push('  4. If pages are still blank, ' + routes[1].cmd);
      out.push('  5. Last resort: ' + routes[2].cmd);
      out.push('');
      out.push('WHAT YOU WILL LOSE');
      out.push('  - Ghostscript rebuild: bookmarks, form fields, tags and any signature.');
      out.push('  - pdftk rebuild: javascript, embedded files and sometimes the outline.');
      out.push('  - mutool clean: nothing usually, but it can drop unreferenced objects you wanted.');
      out.push('');
      out.push('DIAGNOSIS');
      if (xref) out.push('  - Xref errors usually mean the file was edited by a tool that did not rewrite the table; qpdf fixes this cleanly.');
      if (trunc) out.push('  - A truncated file has lost its tail: the xref and trailer are gone, so reconstruction is the only route.');
      if (pages) out.push('  - Blank pages point at a damaged content stream or a missing font; try gs before editing anything.');
      if (imgs) out.push('  - Grey or missing images mean the image streams are broken; gs will re-encode what it can read.');
      if (enc) out.push('  - Encrypted and damaged is the hard case: decrypt first with the owner password, then repair.');
      if (!xref && !trunc && !pages && !imgs) out.push('  - No structural symptom reported: the problem may be the viewer, not the file. Try a second reader before repairing.');
      out.push('');
      out.push('  ' + label('File weight', size < 1 ? 'small, likely one broken object' : size < 20 ? 'normal document' : 'image heavy, expect a long Ghostscript run'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-toc',
    group: GP,
    cat: 'pdf',
    name: 'Table of Contents Builder',
    desc: 'Lays out a contents page with dot leaders and right aligned folios, and checks every entry against the page count.',
    fields: [
      { k: 'entries', l: 'Entries (title | page)', t: 'textarea', v: 'Introduction | 3\nScope and method | 5\nSite conditions | 9\nFindings | 14\nCost summary | 22\nRecommendations | 27\nAppendix A | 31', rows: 8 },
      { k: 'pages', l: 'Pages in the document', t: 'number', v: 32 },
      { k: 'width', l: 'Text width (mm)', t: 'number', v: 170 },
      { k: 'size', l: 'Font size (pt)', t: 'number', v: 10.5 },
      { k: 'leader', l: 'Leader character', t: 'select', v: '.', opts: ['.', '-', '_', ' '] },
      { k: 'title', l: 'Contents heading', t: 'text', v: 'Contents' }
    ],
    run: (v) => {
      const rows = lines(v.entries).map((l) => {
        const p = l.split('|');
        return { title: tt(p[0], 'Untitled'), page: p.length > 1 ? Math.max(0, parseInt(p[1], 10) || 0) : 0 };
      }).filter((r) => r.title.length > 0);
      const pages = clampInt(v.pages, 1, 50000, 32);
      const width = clamp(nn(v.width, 170), 40, 400);
      const size = clamp(nn(v.size, 10.5), 6, 24);
      const leader = tt(v.leader, '.').charAt(0) || '.';
      const charW = size * 0.5;
      const cols = Math.max(20, Math.floor(mmPt(width) / charW));
      const out = [];
      out.push('TABLE OF CONTENTS BUILDER');
      out.push(rule('='));
      out.push(label('Heading', tt(v.title, 'Contents')));
      out.push(label('Entries', String(rows.length)));
      out.push(label('Line width', String(cols) + ' characters (' + nf(width, 0) + ' mm at ' + nf(size, 1) + ' pt)'));
      out.push('');
      out.push(tt(v.title, 'Contents').toUpperCase());
      rows.slice(0, 18).forEach((r) => {
        const pstr = String(r.page);
        const room = cols - r.title.length - pstr.length - 2;
        const dots = room > 0 ? leader.repeat(Math.min(room, 90)) : ' ';
        out.push('  ' + r.title + ' ' + dots + ' ' + pstr);
      });
      if (rows.length > 18) out.push('  ... ' + (rows.length - 18) + ' more entries');
      out.push('');
      const over = rows.filter((r) => r.title.length + String(r.page).length + 3 > cols);
      const backwards = rows.filter((r, i) => i > 0 && r.page < rows[i - 1].page);
      const outside = rows.filter((r) => r.page < 1 || r.page > pages);
      out.push('CHECKS');
      out.push('  ' + (over.length ? '[!!] ' + over.length + ' titles leave no room for a leader: ' + over.slice(0, 3).map((r) => r.title).join(', ') : '[ok] every title leaves room for the leader'));
      out.push('  ' + (outside.length ? '[!!] ' + outside.length + ' entries point outside 1-' + pages + ': ' + outside.map((r) => r.title + ' p' + r.page).join(', ') : '[ok] every page number is inside the document'));
      out.push('  ' + (backwards.length ? '[i] ' + backwards.length + ' entries go backwards; that is fine only inside appendices' : '[ok] page numbers never decrease'));
      out.push('  [i] Update this page last: any edit that shifts pagination invalidates every number here.');
      out.push('');
      out.push('BUILD IT');
      out.push('  # generate the bookmark tree and a contents page from the same list');
      out.push('  pandoc --toc --toc-depth=2 report.md -o report.pdf');
      out.push('  # or keep the folios live in LaTeX');
      out.push('  \\tableofcontents');
      out.push('');
      out.push('NOTES');
      out.push('  - Dot leaders are decoration; without them the eye loses the row on a wide page.');
      out.push('  - Keep titles under ' + (cols - 8) + ' characters so the folio never collides with the text.');
      out.push('  - A contents page that does not match the body is worse than none: regenerate it after the final edit.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-accessibility',
    group: GP,
    cat: 'pdf',
    name: 'PDF Accessibility Score',
    desc: 'Scores the tag structure, language, alt text and contrast, then names the three fixes that move the number most.',
    fields: [
      { k: 'tagged', l: 'Tagged PDF?', t: 'select', v: 'partial', opts: ['yes', 'partial', 'no'] },
      { k: 'lang', l: 'Language set?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'title', l: 'Document title in metadata?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'alt', l: 'Images with alt text (%)', t: 'number', v: 60 },
      { k: 'bm', l: 'Bookmarks present?', t: 'select', v: 'no', opts: ['yes', 'no'] },
      { k: 'order', l: 'Reading order checked?', t: 'select', v: 'no', opts: ['yes', 'no'] },
      { k: 'fg', l: 'Body text colour', t: 'text', v: '#333333' },
      { k: 'bg', l: 'Page background', t: 'text', v: '#FFFFFF' },
      { k: 'forms', l: 'Form fields labelled?', t: 'select', v: 'not applicable', opts: ['yes', 'no', 'not applicable'] },
      { k: 'tables', l: 'Tables have header rows?', t: 'select', v: 'partial', opts: ['yes', 'partial', 'no', 'not applicable'] }
    ],
    run: (v) => {
      const hexOf = (s, fb) => {
        const raw = String(s == null ? '' : s).replace(/[^0-9a-fA-F]/g, '');
        if (raw.length === 3) return [parseInt(raw[0] + raw[0], 16), parseInt(raw[1] + raw[1], 16), parseInt(raw[2] + raw[2], 16)];
        if (raw.length >= 6) return [parseInt(raw.slice(0, 2), 16), parseInt(raw.slice(2, 4), 16), parseInt(raw.slice(4, 6), 16)];
        return fb;
      };
      const tagged = tt(v.tagged, 'partial').toLowerCase();
      const lang = on(v.lang);
      const title = on(v.title);
      const alt = clamp(nn(v.alt, 60), 0, 100);
      const bm = on(v.bm);
      const order = on(v.order);
      const forms = tt(v.forms, 'not applicable').toLowerCase();
      const tables = tt(v.tables, 'partial').toLowerCase();
      const fg = hexOf(v.fg, [51, 51, 51]);
      const bg = hexOf(v.bg, [255, 255, 255]);
      const cr = contrast(relLum(fg[0], fg[1], fg[2]), relLum(bg[0], bg[1], bg[2]));
      const items = [];
      items.push({ name: 'Tagged structure', pts: tagged === 'yes' ? 25 : tagged === 'partial' ? 10 : 0, max: 25 });
      items.push({ name: 'Document language', pts: lang ? 8 : 0, max: 8 });
      items.push({ name: 'Title metadata', pts: title ? 7 : 0, max: 7 });
      items.push({ name: 'Image alt text', pts: Math.round((alt / 100) * 20), max: 20 });
      items.push({ name: 'Bookmarks', pts: bm ? 8 : 0, max: 8 });
      items.push({ name: 'Reading order', pts: order ? 12 : 0, max: 12 });
      items.push({ name: 'Text contrast', pts: cr >= 7 ? 10 : cr >= 4.5 ? 8 : cr >= 3 ? 4 : 0, max: 10 });
      items.push({ name: 'Form labels', pts: forms === 'not applicable' ? 5 : forms === 'yes' ? 5 : 0, max: 5 });
      items.push({ name: 'Table headers', pts: tables === 'not applicable' ? 5 : tables === 'yes' ? 5 : tables === 'partial' ? 2 : 0, max: 5 });
      const score = items.reduce((s, i) => s + i.pts, 0);
      const grade = score >= 90 ? 'A, close to PDF/UA' : score >= 75 ? 'B, usable with effort' : score >= 55 ? 'C, screen reader will struggle' : 'D, needs a rebuild';
      const gaps = items.filter((i) => i.pts < i.max).sort((a, b) => (b.max - b.pts) - (a.max - a.pts));
      const out = [];
      out.push('PDF ACCESSIBILITY SCORE');
      out.push(rule('='));
      items.forEach((i) => out.push('  ' + padR(i.name, 22) + padR(i.pts + '/' + i.max, 8) + '#'.repeat(Math.round((i.pts / i.max) * 24))));
      out.push('');
      out.push(label('Score', score + '/100, grade ' + grade));
      out.push(label('Contrast measured', nf(cr, 2) + ':1 ' + (cr >= 4.5 ? '(passes AA for body text)' : cr >= 3 ? '(large text only)' : '(fails)')));
      out.push('');
      out.push('TOP FIXES');
      gaps.slice(0, 3).forEach((g, i) => out.push('  ' + (i + 1) + '. ' + g.name + ' is worth ' + (g.max - g.pts) + ' points'));
      if (!gaps.length) out.push('  nothing left to score: verify with a real screen reader pass.');
      out.push('');
      out.push('STEPS');
      out.push('  - Tag: open in Acrobat, Add Tags to Document, then fix the reading order in the Tags panel.');
      out.push('  - Language: set /Lang on the document catalogue, and on each foreign phrase run.');
      out.push('  - Alt text: every figure needs a sentence describing its message, not its filename.');
      out.push('  - Reading order: check two-column pages, sidebars and captions, which are the usual failures.');
      out.push('  - Bookmarks: one per chapter, with a logical hierarchy.');
      out.push('');
      out.push('COMMANDS');
      out.push('  # automated checks');
      out.push('  verapdf --format text input.pdf');
      out.push('  # structure dump, to see what the tags actually say');
      out.push('  pdftotext -layout input.pdf - | head -40');
      out.push('  # fix a missing language and title with pikepdf');
      out.push('  python3 -c "import pikepdf; p=pikepdf.open(\'in.pdf\'); p.Root.Lang=pikepdf.String(\'en-IN\'); p.docinfo[\'/Title\']=\'Report title\'; p.save(\'out.pdf\')"');
      out.push('');
      out.push('NOTE: an automated score is a floor, not a pass. Read the document once with a screen reader before publishing.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-form-merge',
    group: GP,
    cat: 'pdf',
    name: 'Form Data Merge Planner',
    desc: 'Matches submitted data to form field names, lists what is missing and writes a valid FDF plus the fill command.',
    fields: [
      { k: 'data', l: 'Field data (name = value per line)', t: 'textarea', v: 'full_name = A Sharma\nemail = a.sharma@example.com\ndepartment = Finance\nstart_date = 2027-02-01\nagree_terms = Yes', rows: 7 },
      { k: 'required', l: 'Required fields', t: 'text', v: 'full_name, email, start_date' },
      { k: 'fields', l: 'Known field names (comma separated)', t: 'text', v: 'full_name, email, department, start_date, agree_terms, signature' },
      { k: 'pages', l: 'Pages', t: 'number', v: 4 },
      { k: 'flatten', l: 'Flatten after filling?', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const pairs = lines(v.data).map((l) => {
        const m = l.match(/^(.*?)\s*[=:]\s*(.*)$/);
        if (!m) return null;
        return { name: tt(m[1], ''), value: tt(m[2], '') };
      }).filter((p) => p && p.name.length);
      const required = list(v.required);
      const known = list(v.fields);
      const pages = clampInt(v.pages, 1, 5000, 4);
      const flat = on(v.flatten);
      const names = pairs.map((p) => p.name);
      const missing = required.filter((r) => names.indexOf(r) === -1);
      const unknown = names.filter((n) => known.length && known.indexOf(n) === -1);
      const empty = pairs.filter((p) => p.value.length === 0);
      const filled = pairs.length - empty.length;
      const out = [];
      out.push('FORM DATA MERGE PLANNER');
      out.push(rule('='));
      out.push(label('Data pairs', String(pairs.length) + ', ' + filled + ' with a value'));
      out.push(label('Known fields', known.length ? String(known.length) : 'not supplied'));
      out.push(label('Match rate', known.length ? pct(safeDiv(pairs.length - unknown.length, known.length), 0) : 'n/a'));
      out.push(label('Required missing', missing.length ? missing.join(', ') : 'none'));
      out.push(label('Unmatched names', unknown.length ? unknown.join(', ') : 'none'));
      out.push(label('Blank values', empty.length ? empty.map((p) => p.name).join(', ') : 'none'));
      out.push(label('After merge', String(pages) + ' pages' + (flat ? ', flattened' : ', still editable')));
      out.push('');
      out.push('FDF');
      out.push('  %FDF-1.2');
      out.push('  1 0 obj << /FDF << /Fields [');
      pairs.slice(0, 6).forEach((p) => {
        out.push('    << /T (' + p.name + ') /V (' + p.value.replace(/[()\\]/g, '\\$1') + ') >>');
      });
      if (pairs.length > 6) out.push('    % ... ' + (pairs.length - 6) + ' more fields');
      out.push('  ] >> >> endobj');
      out.push('  trailer << /Root 1 0 R >>');
      out.push('  %%EOF');
      out.push('');
      out.push('COMMANDS');
      out.push('  pdftk form.pdf fill_form data.fdf output filled.pdf' + (flat ? ' flatten' : ''));
      out.push('  # batch: one FDF per record, one output per record');
      out.push('  for f in records/*.fdf; do pdftk form.pdf fill_form "$f" output "out/$(basename "$f" .fdf).pdf" flatten; done');
      out.push('  # checkboxes need the export value, not "Yes", unless the field defines it');
      out.push('');
      out.push('CHECKS');
      out.push('  - ' + (missing.length ? '[!!] ' + missing.length + ' required field(s) have no data; the record will be incomplete.' : '[ok] every required field has a value.'));
      out.push('  - ' + (unknown.length ? '[!!] ' + unknown.length + ' name(s) do not exist in the form and will be ignored: ' + unknown.join(', ') : '[ok] every name matched a field.'));
      out.push('  - A name with a space or a slash breaks the FDF key; rename the field in the form instead of escaping it.');
      out.push('  - ' + (flat ? 'Flattening freezes the answers: keep an unflattened copy for corrections.' : 'Left editable: the recipient can still change every answer.'));
      out.push('  - Radio groups take the export value of the selected button, not its label.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-links',
    group: GP,
    cat: 'pdf',
    name: 'PDF Link Auditor',
    desc: 'Groups the links in a document by host and scheme, finds duplicates and broken shapes, and builds the retarget plan.',
    fields: [
      { k: 'urls', l: 'Links (one per line)', t: 'textarea', v: 'https://example.com/report\nhttps://example.com/report\nhttp://old.example.org/page\nmailto:help@example.com\n#page=12\nhttps://cdn.example.com/a.pdf?x=1', rows: 7 },
      { k: 'pages', l: 'Pages', t: 'number', v: 30 },
      { k: 'old', l: 'Old base to replace', t: 'text', v: 'http://old.example.org' },
      { k: 'new', l: 'New base', t: 'text', v: 'https://example.org' }
    ],
    run: (v) => {
      const urls = lines(v.urls);
      const pages = clampInt(v.pages, 1, 50000, 30);
      const oldBase = tt(v.old, '');
      const newBase = tt(v.new, '');
      const hosts = {};
      let internal = 0;
      let mailto = 0;
      let insecure = 0;
      let malformed = 0;
      const fixed = urls.map((u) => {
        if (u.indexOf('#') === 0) {
          internal += 1;
          return u;
        }
        if (/^mailto:/i.test(u)) {
          mailto += 1;
          return u;
        }
        if (!/^https?:\/\//i.test(u)) {
          malformed += 1;
          return u;
        }
        if (/^http:/i.test(u)) insecure += 1;
        const host = u.replace(/^https?:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
        hosts[host] = (hosts[host] || 0) + 1;
        return oldBase && newBase ? u.split(oldBase).join(newBase) : u;
      });
      const dup = urls.filter((u, i) => urls.indexOf(u) !== i);
      const hostRows = Object.keys(hosts).map((h) => ({ h, n: hosts[h] })).sort((a, b) => b.n - a.n);
      const out = [];
      out.push('PDF LINK AUDITOR');
      out.push(rule('='));
      out.push(label('Links found', String(urls.length) + ' across ' + pages + ' pages'));
      out.push(label('External hosts', String(hostRows.length)));
      out.push(label('Internal jumps', String(internal)));
      out.push(label('Mail links', String(mailto)));
      out.push(label('Plain http', String(insecure) + (insecure ? ' (browsers will warn)' : '')));
      out.push(label('Malformed', String(malformed)));
      out.push(label('Duplicates', String(dup.length) + (dup.length ? ' (' + uniq(dup).length + ' unique)' : '')));
      out.push('');
      out.push('BY HOST');
      hostRows.slice(0, 10).forEach((r) => out.push('  ' + padR(r.h, 32) + r.n));
      if (hostRows.length > 10) out.push('  ... ' + (hostRows.length - 10) + ' more hosts');
      out.push('');
      if (oldBase && newBase) {
        out.push('RETARGET');
        out.push('  ' + oldBase + ' -> ' + newBase);
        out.push('  affected links: ' + urls.filter((u) => u.indexOf(oldBase) >= 0).length);
        out.push('  qpdf --qdf in.pdf q.pdf && sed -i "' + 's|' + oldBase + '|' + newBase + '|g" q.pdf && fix-qdf q.pdf > out.pdf');
      }
      out.push('');
      out.push('PROBLEMS TO FIX');
      if (dup.length) out.push('  - ' + dup.length + ' duplicate link annotations point at the same target; harmless but noisy in an audit.');
      if (insecure) out.push('  - ' + insecure + ' http links will be blocked inline by most viewers.');
      if (malformed) out.push('  - ' + malformed + ' strings are not URLs and will not be clickable.');
      if (!dup.length && !insecure && !malformed) out.push('  - no structural problem found; still click a sample on each page.');
      out.push('  - Links live in annotations, so flattening or re-distilling the PDF removes them.');
      out.push('  - A link that points at page 12 breaks the moment the document is re-paginated.');
      out.push('');
      out.push('VERIFY');
      out.push('  qpdf --json input.pdf | grep -i "/URI" | head');
      out.push('  # or, for every link with its page:');
      out.push('  python3 -c "import pikepdf; p=pikepdf.open(\'in.pdf\'); [print(i+1, str(a.URI)) for i,pg in enumerate(p.pages) if pg.Annots for a in pg.Annots if a.get(\'/URI\')]"');
      out.push('  # follow each one');
      out.push('  while read u; do printf "%s " "$u"; curl -o /dev/null -s -w "%{http_code}\\n" -L "$u"; done < links.txt');
      out.push('');
      out.push('NOTE: ' + nf(safeDiv(urls.length, pages), 1) + ' links per page is dense for print; anything under 8 mm apart is hard to tap.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-word-count',
    group: GP,
    cat: 'pdf',
    name: 'PDF Text Statistics',
    desc: 'Counts words, sentences and syllables, scores readability and converts the totals into reading time and printed pages.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'The site inspection covered the cold store, the loading bay and the dispatch office. Temperatures held within the agreed range throughout the visit. Two extinguishers were past their service date and the bay door seal was worn. Both items were logged with the facilities team and are due for correction before the next audit.', rows: 6 },
      { k: 'wpm', l: 'Reading speed (words per minute)', t: 'number', v: 220 },
      { k: 'wpp', l: 'Words per printed page', t: 'number', v: 500 },
      { k: 'pages', l: 'Pages in the PDF', t: 'number', v: 8 }
    ],
    run: (v) => {
      const body = tt(v.text, 'No text');
      const words = body.replace(/[^A-Za-z0-9'\- ]/g, ' ').split(/\s+/).filter((w) => w.length > 0);
      const wpm = clamp(nn(v.wpm, 220), 60, 600);
      const wpp = clamp(nn(v.wpp, 500), 100, 1500);
      const pages = clampInt(v.pages, 1, 50000, 8);
      const sentences = Math.max(1, (body.match(/[.!?]+(\s|$)/g) || []).length);
      const paragraphs = Math.max(1, lines(body).length ? body.split(/\n\s*\n/).filter((p) => p.trim().length).length : 0);
      const syll = (w) => {
        const s = String(w).toLowerCase().replace(/[^a-z]/g, '');
        if (s.length <= 3) return 1;
        const groups = s.replace(/e$/, '').match(/[aeiouy]+/g);
        return Math.max(1, groups ? groups.length : 1);
      };
      const syllables = words.reduce((sum, w) => sum + syll(w), 0);
      const uniqWords = uniq(words.map((w) => w.toLowerCase()));
      const longest = words.slice().sort((a, b) => b.length - a.length)[0] || '';
      const asl = safeDiv(words.length, sentences);
      const asw = safeDiv(syllables, Math.max(1, words.length));
      const flesch = 206.835 - 1.015 * asl - 84.6 * asw;
      const ease = flesch > 80 ? 'very easy' : flesch > 60 ? 'plain English' : flesch > 45 ? 'fairly hard' : flesch > 30 ? 'difficult' : 'very difficult';
      const grade = 0.39 * asl + 11.8 * asw - 15.59;
      const out = [];
      out.push('PDF TEXT STATISTICS');
      out.push(rule('='));
      out.push(label('Words', String(words.length)));
      out.push(label('Characters', body.length + ' with spaces, ' + body.replace(/\s/g, '').length + ' without'));
      out.push(label('Sentences', String(sentences)));
      out.push(label('Paragraphs', String(paragraphs)));
      out.push(label('Unique words', String(uniqWords.length) + ' (' + pct(safeDiv(uniqWords.length, words.length), 0) + ' of the text)'));
      out.push(label('Average word', nf(safeDiv(words.join('').length, Math.max(1, words.length)), 2) + ' characters'));
      out.push(label('Longest word', longest + ' (' + longest.length + ')'));
      out.push(label('Syllables', String(syllables)));
      out.push('');
      out.push('READABILITY');
      out.push('  ' + label('Flesch reading ease', nf(flesch, 1) + ' (' + ease + ')'));
      out.push('  ' + label('Grade level', nf(grade, 1) + ' US school years'));
      out.push('  ' + label('Words per sentence', nf(asl, 1)));
      out.push('  ' + label('Syllables per word', nf(asw, 2)));
      out.push('');
      out.push('TIME AND PAGES');
      out.push('  ' + label('Silent reading', nf(words.length / wpm, 1) + ' min at ' + nf(wpm, 0) + ' wpm'));
      out.push('  ' + label('Read aloud', nf(words.length / 150, 1) + ' min at 150 wpm'));
      out.push('  ' + label('Printed pages', nf(safeDiv(words.length, wpp), 1) + ' at ' + nf(wpp, 0) + ' words per page'));
      out.push('  ' + label('Density if spread over the PDF', nf(safeDiv(words.length, pages), 0) + ' words per page'));
      out.push('  ' + label('Reading time for all pages', nf((words.length / pages) * pages / wpm, 0) + ' min'));
      out.push('');
      out.push('NOTES');
      out.push('  - ' + (asl > 25 ? 'Sentences average ' + nf(asl, 0) + ' words: split the long ones for clarity.' : 'Sentence length is comfortable for an adult reader.'));
      out.push('  - ' + (flesch < 50 ? 'The text is dense; a glossary or a shorter structure would help.' : 'Plain enough for a general business reader.'));
      out.push('  - ' + (words.length < 60 ? 'This sample is short; readability scores need at least 100 words to mean much.' : 'Sample size is adequate for the readability figures.'));
      out.push('  - These counts come from the pasted text, not from the PDF; run pdftotext to check the file itself.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-preflight',
    group: GP,
    cat: 'pdf',
    name: 'Print Preflight Check',
    desc: 'Tests trim, bleed, margins and image resolution against the press requirements and names every failing rule.',
    fields: [
      { k: 'w', l: 'Trim width (mm)', t: 'number', v: 210 },
      { k: 'h', l: 'Trim height (mm)', t: 'number', v: 297 },
      { k: 'bleed', l: 'Bleed all round (mm)', t: 'number', v: 3 },
      { k: 'safety', l: 'Safety margin (mm)', t: 'number', v: 10 },
      { k: 'dpi', l: 'Lowest image resolution (dpi)', t: 'number', v: 240 },
      { k: 'lpi', l: 'Screen ruling (lpi)', t: 'number', v: 175 },
      { k: 'colour', l: 'Colour space', t: 'select', v: 'CMYK', opts: ['CMYK', 'RGB', 'mixed'] },
      { k: 'fonts', l: 'All fonts embedded?', t: 'select', v: 'yes', opts: ['yes', 'no', 'unknown'] },
      { k: 'trans', l: 'Live transparency?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'pages', l: 'Pages', t: 'number', v: 64 }
    ],
    run: (v) => {
      const w = clamp(nn(v.w, 210), 20, 2000);
      const h = clamp(nn(v.h, 297), 20, 2000);
      const bleed = clamp(nn(v.bleed, 3), 0, 20);
      const safety = clamp(nn(v.safety, 10), 0, 60);
      const dpi = clamp(nn(v.dpi, 240), 30, 1200);
      const lpi = clamp(nn(v.lpi, 175), 60, 300);
      const colour = tt(v.colour, 'CMYK').toLowerCase();
      const fonts = tt(v.fonts, 'yes').toLowerCase();
      const trans = on(v.trans);
      const pages = clampInt(v.pages, 1, 5000, 64);
      const needDpi = Math.round(lpi * 2);
      const rows = [];
      rows.push({ rule: 'Trim size', got: nf(w, 1) + ' x ' + nf(h, 1) + ' mm', want: 'as ordered', ok: true });
      rows.push({ rule: 'Bleed', got: nf(bleed, 1) + ' mm', want: '>= 3 mm', ok: bleed >= 3 });
      rows.push({ rule: 'Safety margin', got: nf(safety, 1) + ' mm', want: '>= 4 mm', ok: safety >= 4 });
      rows.push({ rule: 'Image resolution', got: nf(dpi, 0) + ' dpi', want: '>= ' + needDpi + ' dpi for ' + lpi + ' lpi', ok: dpi >= needDpi });
      rows.push({ rule: 'Colour space', got: tt(v.colour, 'CMYK'), want: 'CMYK for process print', ok: colour === 'cmyk' });
      rows.push({ rule: 'Fonts', got: tt(v.fonts, 'yes'), want: 'all embedded', ok: fonts === 'yes' });
      rows.push({ rule: 'Transparency', got: trans ? 'live' : 'flattened', want: 'flattened for PDF/X-1a', ok: !trans });
      const fails = rows.filter((r) => !r.ok).length;
      const out = [];
      out.push('PRINT PREFLIGHT CHECK');
      out.push(rule('='));
      out.push(label('Page', nf(w, 1) + ' x ' + nf(h, 1) + ' mm, ' + pages + ' pages, ' + nf(w * h / 100, 0) + ' cm2 each'));
      out.push(label('Bleed box', nf(w + bleed * 2, 1) + ' x ' + nf(h + bleed * 2, 1) + ' mm'));
      out.push(label('Live text area', nf(w - safety * 2, 1) + ' x ' + nf(h - safety * 2, 1) + ' mm'));
      out.push('');
      out.push(padR('RULE', 20) + padR('FOUND', 20) + padR('NEEDED', 26) + 'RESULT');
      rows.forEach((r) => {
        out.push(padR(r.rule, 20) + padR(r.got, 20) + padR(r.want, 26) + (r.ok ? 'pass' : 'FAIL'));
      });
      out.push('');
      out.push(label('Verdict', fails === 0 ? 'ready for the press' : fails + ' rule(s) failing, ' + (fails <= 2 ? 'quick fixes' : 'send back for rework')));
      out.push(label('Screen ruling maths', 'a ' + lpi + ' lpi screen needs ' + needDpi + ' dpi at 2:1, ' + Math.round(lpi * 1.5) + ' dpi is the bare minimum'));
      out.push('');
      out.push('FAILURES IN DETAIL');
      rows.filter((r) => !r.ok).forEach((r) => {
        if (r.rule === 'Bleed') out.push('  - Add ' + nf(3 - bleed, 1) + ' mm of bleed: any element that touches the edge must run past it.');
        else if (r.rule === 'Image resolution') out.push('  - Images are ' + nf(dpi, 0) + ' dpi, ' + nf(needDpi - dpi, 0) + ' dpi short; replace them or accept visible softness.');
        else if (r.rule === 'Colour space') out.push('  - Convert RGB blacks to a rich CMYK black, or the press will print a dark grey.');
        else if (r.rule === 'Fonts') out.push('  - Embed or outline every face; substitution changes line breaks and page count.');
        else if (r.rule === 'Transparency') out.push('  - Flatten live transparency to PDF/X-1a before sending.');
        else out.push('  - ' + r.rule + ' is outside the usual range.');
      });
      if (!fails) out.push('  nothing failing on these checks');
      out.push('');
      out.push('COMMANDS');
      out.push('  # convert to PDF/X-4, the friendliest print profile');
      out.push('  gs -dPDFX -dBATCH -dNOPAUSE -sDEVICE=pdfwrite -dPDFSETTINGS=/prepress \\');
      out.push('     -sColorConversionStrategy=CMYK -sOutputFile=press.pdf input.pdf');
      out.push('  # verify the output intent and the boxes');
      out.push('  pdfinfo -box press.pdf | grep -E "MediaBox|BleedBox|TrimBox"');
      out.push('  verapdf --format text press.pdf | head -20');
      out.push('');
      out.push('NOTES');
      out.push('  - TrimBox must be the finished size; MediaBox holds the bleed and is cut away.');
      out.push('  - Total ink above 300 percent will set off on coated stock; check the darkest image.');
      out.push('  - ' + pages + ' pages of ' + nf(w, 0) + ' x ' + nf(h, 0) + ' mm is a booklet: confirm the binding allows the creep.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-qr-stamp',
    group: GP,
    cat: 'pdf',
    name: 'QR Stamp Sizer',
    desc: 'Picks the smallest QR version that holds your payload, sizes it for print and places it clear of the text.',
    fields: [
      { k: 'data', l: 'Content to encode', t: 'textarea', v: 'https://example.com/verify/ABC-2027-0041', rows: 3 },
      { k: 'ec', l: 'Error correction', t: 'select', v: 'M', opts: ['L', 'M', 'Q', 'H'] },
      { k: 'module', l: 'Module size (mm)', t: 'number', v: 0.8 },
      { k: 'quiet', l: 'Quiet zone (modules)', t: 'number', v: 4 },
      { k: 'place', l: 'Placement', t: 'select', v: 'bottom right', opts: ['bottom right', 'bottom left', 'top right', 'top left'] },
      { k: 'pw', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'ph', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'margin', l: 'Margin from the edge (mm)', t: 'number', v: 12 }
    ],
    run: (v) => {
      const data = tt(v.data, 'https://example.com');
      const ec = tt(v.ec, 'M').toUpperCase().charAt(0);
      const CAP = {
        L: [17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586, 644, 718, 792, 858, 929, 1003, 1091, 1171, 1273, 1367, 1465, 1528, 1628, 1732, 1840, 1952, 2068, 2188, 2303, 2431, 2563, 2699, 2809, 2953],
        M: [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666, 711, 779, 857, 911, 997, 1059, 1125, 1190, 1264, 1370, 1452, 1538, 1628, 1722, 1809, 1911, 1989, 2099, 2213, 2331],
        Q: [11, 20, 32, 46, 60, 74, 86, 108, 130, 151, 177, 203, 241, 258, 292, 322, 364, 394, 442, 482, 509, 565, 611, 661, 715, 751, 805, 868, 908, 982, 1030, 1112, 1168, 1228, 1283, 1351, 1423, 1499, 1579, 1663],
        H: [7, 14, 24, 34, 44, 58, 64, 84, 98, 119, 137, 155, 177, 194, 220, 250, 280, 310, 338, 382, 403, 439, 461, 511, 535, 593, 625, 658, 698, 742, 790, 842, 898, 958, 983, 1051, 1093, 1139, 1219, 1273]
      };
      const table = CAP[ec] || CAP.M;
      const bytesUsed = unescape(encodeURIComponent(data)).length;
      let version = 0;
      for (let i = 0; i < table.length; i += 1) {
        if (table[i] >= bytesUsed) {
          version = i + 1;
          break;
        }
      }
      const fits = version > 0;
      const modules = version ? 17 + 4 * version : 177;
      const moduleSize = clamp(nn(v.module, 0.8), 0.2, 5);
      const quiet = clampInt(v.quiet, 0, 10, 4);
      const sizeMm = (modules + quiet * 2) * moduleSize;
      const pw = Math.max(40, nn(v.pw, 210));
      const ph = Math.max(40, nn(v.ph, 297));
      const marg = clamp(nn(v.margin, 12), 0, Math.min(pw, ph) / 3);
      const place = tt(v.place, 'bottom right').toLowerCase();
      const x = place.indexOf('right') >= 0 ? pw - marg - sizeMm : marg;
      const y = place.indexOf('top') >= 0 ? marg : ph - marg - sizeMm;
      const scanDist = sizeMm / 25.4 * 10;
      const out = [];
      out.push('QR STAMP SIZER');
      out.push(rule('='));
      out.push(label('Payload', bytesUsed + ' bytes (' + data.length + ' characters)'));
      out.push(label('Error correction', ec + ' tolerates about ' + (ec === 'L' ? '7' : ec === 'M' ? '15' : ec === 'Q' ? '25' : '30') + '% damage'));
      out.push(label('Smallest version', fits ? 'version ' + version + ' (' + modules + ' x ' + modules + ' modules)' : 'does not fit in 40 versions'));
      out.push(label('Module size', nf(moduleSize, 2) + ' mm'));
      out.push(label('Printed size', nf(sizeMm, 1) + ' mm square including the ' + quiet + ' module quiet zone'));
      out.push(label('Comfortable scan distance', 'up to ' + nf(scanDist, 0) + ' cm'));
      out.push(label('Placement', place + ' at ' + nf(x, 1) + ', ' + nf(y, 1) + ' mm from the top left'));
      out.push(label('Coverage', pct(safeDiv(sizeMm * sizeMm, pw * ph), 2) + ' of the page'));
      out.push('');
      out.push('PRINT CHECK');
      out.push('  ' + (moduleSize >= 0.4 ? '[ok] modules are ' + nf(moduleSize, 2) + ' mm, above the 0.4 mm floor' : '[!!] modules below 0.4 mm fail on office printers; raise the module size'));
      out.push('  ' + (sizeMm >= 15 ? '[ok] at least 15 mm square, readable from a phone' : '[!!] under 15 mm is too small for a casual scan'));
      out.push('  ' + (x >= 0 && y >= 0 && x + sizeMm <= pw && y + sizeMm <= ph ? '[ok] the stamp sits inside the trim' : '[!!] the stamp crosses the trim'));
      out.push('  [i] Keep the stamp on white: a QR over artwork or a coloured panel often fails.');
      out.push('  [i] Leave the quiet zone empty; a rule or a border inside it breaks detection.');
      out.push('');
      out.push('BUILD');
      out.push('  qrencode -l ' + ec + ' -s ' + Math.max(2, Math.round(moduleSize * 12)) + ' -m ' + quiet + ' -o qr.png "' + data.slice(0, 60).replace(/"/g, '') + '"');
      out.push('  # place it with pdf-lib or pdftk');
      out.push('  pdftk input.pdf multistamp qr-page.pdf output stamped.pdf');
      out.push('');
      out.push('NOTES');
      out.push('  - Every extra character can push the payload into a bigger version: keep a URL short.');
      out.push('  - Version ' + (version || 40) + ' at ' + modules + ' modules is ' + (version > 25 ? 'very dense; check a proof print' : 'comfortable for laser printing') + '.');
      out.push('  - Test the printed stamp with two phones before the full run; screenshots of a QR do not prove print quality.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-signatures',
    group: GP,
    cat: 'pdf',
    name: 'Digital Signature Planner',
    desc: 'Sizes signature fields, reserves room for the cryptographic payload and orders multiple signing rounds.',
    fields: [
      { k: 'signers', l: 'Number of signers', t: 'number', v: 2 },
      { k: 'w', l: 'Signature box width (mm)', t: 'number', v: 60 },
      { k: 'h', l: 'Signature box height (mm)', t: 'number', v: 22 },
      { k: 'hash', l: 'Digest', t: 'select', v: 'SHA-256', opts: ['SHA-256', 'SHA-384', 'SHA-512'] },
      { k: 'tsa', l: 'Timestamp authority?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'ltv', l: 'Long term validation?', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'pages', l: 'Pages', t: 'number', v: 40 },
      { k: 'size', l: 'Document size (MB)', t: 'number', v: 8 }
    ],
    run: (v) => {
      const signers = clampInt(v.signers, 1, 20, 2);
      const w = clamp(nn(v.w, 60), 20, 200);
      const h = clamp(nn(v.h, 22), 10, 100);
      const hash = tt(v.hash, 'SHA-256');
      const tsa = on(v.tsa);
      const ltv = on(v.ltv);
      const pages = clampInt(v.pages, 1, 50000, 40);
      const size = Math.max(0.1, nn(v.size, 8));
      const perSig = 18 + (tsa ? 12 : 0) + (ltv ? 40 : 0);
      const totalKB = signers * perSig;
      const out = [];
      out.push('DIGITAL SIGNATURE PLANNER');
      out.push(rule('='));
      out.push(label('Signers', String(signers)));
      out.push(label('Field box', nf(w, 1) + ' x ' + nf(h, 1) + ' mm (' + nf(mmPt(w), 0) + ' x ' + nf(mmPt(h), 0) + ' pt)'));
      out.push(label('Digest', hash + ' (' + (hash === 'SHA-256' ? '32' : hash === 'SHA-384' ? '48' : '64') + ' byte digest)'));
      out.push(label('Timestamp', tsa ? 'yes, from a TSA' : 'no, signing time only'));
      out.push(label('Long term validation', ltv ? 'yes, embed the chain and revocation data' : 'no, validation needs the network later'));
      out.push(label('Reserved per signature', nf(perSig, 0) + ' KB'));
      out.push(label('Total overhead', nf(totalKB, 0) + ' KB on ' + nf(size, 1) + ' MB'));
      out.push(label('Final size', nf(size + totalKB / 1024, 2) + ' MB'));
      out.push('');
      out.push('SIGNING ORDER');
      for (let i = 1; i <= Math.min(signers, 6); i += 1) {
        out.push('  round ' + i + ': fields' + (i === 1 ? ' sign-1' : ' sign-' + i) + (i === 1 ? ' also carries the approval stamp' : ''));
      }
      if (signers > 6) out.push('  ... ' + (signers - 6) + ' more rounds');
      out.push('  Each later signature covers the previous one, so a signature added earlier cannot be invalidated by a later one.');
      out.push('  Reordering the rounds after the fact invalidates every signature above it.');
      out.push('');
      out.push('FIELD GEOMETRY');
      out.push('  ' + label('Box in points', nf(mmPt(w), 1) + ' x ' + nf(mmPt(h), 1)));
      out.push('  ' + label('Room for a visible name', nf(h / 3, 0) + ' mm line inside the box'));
      out.push('  ' + label('Pages', String(pages) + ', keep the field on the approval page, not the cover'));
      out.push('  ' + label('Widget flag', 'set the print flag, or the signature vanishes on paper'));
      out.push('');
      out.push('COMMANDS');
      out.push('  # pyhanko, one visible field, timestamped');
      out.push('  pyhanko sign addsig --field sign-1 --visible-rect "' + nf(mmPt(w), 0) + ',0,' + nf(mmPt(w), 0) + ',' + nf(mmPt(h), 0) + '" \\');
      out.push('     --timestamp-url http://tsa.example.com -- ' + (hash === 'SHA-512' ? '--digest-algo sha512' : '') + ' in.pdf out-signed.pdf pem:key.pem');
      out.push('  # validate afterwards');
      out.push('  pyhanko sign validate --no-revocation-check out-signed.pdf');
      out.push('  openssl pkcs12 -in identity.p12 -clcerts -nokeys -out cert.pem');
      out.push('');
      out.push('VALIDATION CHECKLIST');
      out.push('  - The certificate chain reaches a trusted root, and the signer identity matches the organisation.');
      out.push('  - The document is unmodified since signing: one byte changed and the digest fails.');
      out.push('  - ' + (tsa ? 'The timestamp is present and its token validates independently of the signer certificate.' : 'Without a timestamp, the signature proves nothing about when it was made.'));
      out.push('  - ' + (ltv ? 'Revocation data is embedded, so it validates after the certificate expires.' : 'Without embedded revocation data, validation depends on the network and on the CA still publishing CRLs.'));
      out.push('  - Permissions: the field is not set read-only after the first signature unless that is intended.');
      out.push('  - Encryption comes before signing, never after.');
      out.push('');
      out.push('NOTE: a scanned ink signature is an image, not a signature: it proves nothing and cannot detect a later edit.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-pdf-rename',
    group: GP,
    cat: 'pdf',
    name: 'PDF Batch Renamer',
    desc: 'Builds file names from title, date and sequence tokens, flags collisions and prints a dry-run rename script.',
    fields: [
      { k: 'docs', l: 'Documents (title | date | pages)', t: 'textarea', v: 'Site Visit Report | 2027-01-12 | 8\nCost Summary Q4 | 2026-12-31 | 4\nMaintenance Log | 2027-01-05 | 22\nSafety Audit / North | 2027-01-09 | 11', rows: 6 },
      { k: 'pattern', l: 'Name pattern', t: 'text', v: '{date}-{title}-{n}' },
      { k: 'start', l: 'First sequence number', t: 'number', v: 1 },
      { k: 'pad', l: 'Sequence digits', t: 'number', v: 3 },
      { k: 'lower', l: 'Case', t: 'select', v: 'lower', opts: ['lower', 'keep', 'upper'] },
      { k: 'limit', l: 'Maximum name length', t: 'number', v: 60 }
    ],
    run: (v) => {
      const rows = lines(v.docs).map((l) => {
        const p = l.split('|');
        return {
          title: tt(p[0], 'Untitled'),
          date: tt(p[1], '2027-01-01'),
          pages: p.length > 2 ? Math.max(0, parseInt(p[2], 10) || 0) : 0
        };
      }).filter((r) => r.title.length > 0);
      const pattern = tt(v.pattern, '{date}-{title}-{n}');
      const start = clampInt(v.start, 0, 99999, 1);
      const pad = clampInt(v.pad, 1, 8, 3);
      const lower = tt(v.lower, 'lower').toLowerCase();
      const limit = clamp(nn(v.limit, 60), 20, 200);
      const slug = (s, max) => {
        let t = String(s).replace(/[\\/:*?"<>|]+/g, ' ').replace(/[^\w\s.-]/g, ' ').replace(/\s+/g, ' ').trim().replace(/ /g, '-');
        t = t.replace(/-+/g, '-').replace(/^-|-$/g, '');
        if (lower === 'lower') t = t.toLowerCase();
        if (lower === 'upper') t = t.toUpperCase();
        return t.slice(0, Math.max(6, max));
      };
      const names = rows.map((r, i) => {
        const n = String(start + i).padStart(pad, '0');
        const raw = pattern
          .replace(/\{title\}/g, slug(r.title, limit - 12))
          .replace(/\{date\}/g, slug(r.date, 12))
          .replace(/\{n\}/g, n)
          .replace(/\{pages\}/g, String(r.pages));
        return slug(raw, limit) + '.pdf';
      });
      const dup = names.filter((n, i) => names.indexOf(n) !== i);
      const tooLong = names.filter((n) => n.length > limit + 4);
      const out = [];
      out.push('PDF BATCH RENAMER');
      out.push(rule('='));
      out.push(label('Documents', String(rows.length)));
      out.push(label('Pattern', pattern));
      out.push(label('Case', lower));
      out.push(label('Sequence', String(start) + ' with ' + pad + ' digits'));
      out.push(label('Name limit', limit + ' characters before .pdf'));
      out.push('');
      out.push('NEW NAMES');
      names.slice(0, 12).forEach((n, i) => out.push('  ' + padL(String(i + 1), 2) + '  ' + n + (n.length > limit + 4 ? '   [too long]' : '')));
      if (names.length > 12) out.push('  ... ' + (names.length - 12) + ' more');
      out.push('');
      out.push('CHECKS');
      out.push('  ' + (dup.length ? '[!!] collisions: ' + uniq(dup).join(', ') : '[ok] every generated name is unique'));
      out.push('  ' + (tooLong.length ? '[!!] ' + tooLong.length + ' names exceed ' + limit + ' characters' : '[ok] all names are within the limit'));
      out.push('  ' + (names.some((n) => /[\\/:*?"<>|]/.test(n)) ? '[!!] illegal characters remain' : '[ok] no characters that break Windows or SMB'));
      out.push('  [i] Windows reserves CON, PRN, AUX, NUL and COM1: avoid a title that becomes one of those.');
      out.push('');
      out.push('DRY RUN');
      out.push('  i=0');
      names.slice(0, 4).forEach((n, i) => {
        out.push('  mv "doc-' + (i + 1) + '.pdf" "' + n + '"');
      });
      out.push('  # generate the whole script without running it');
      out.push('  ls *.pdf | sort | nl -w1 -s" " > order.txt');
      out.push('');
      out.push('SCRIPT');
      out.push('  #!/usr/bin/env bash');
      out.push('  set -euo pipefail');
      out.push('  n=' + start);
      out.push('  for f in *.pdf; do');
      out.push('    printf -v seq "%0' + pad + 'd" "$n"');
      out.push('    base=$(basename "$f" .pdf)');
      out.push('    echo "mv -- \\"$f\\" \\"${base}-${seq}.pdf\\""');
      out.push('    n=$((n+1))');
      out.push('  done  # remove the echo to commit the rename');
      out.push('');
      out.push('NOTES');
      out.push('  - Rename a copy of the folder first; a bad pattern is easy to write and hard to undo.');
      out.push('  - ' + (rows.length ? 'First name: ' + names[0] : 'No documents listed'));
      out.push('  - Dates in the name should be ISO (YYYY-MM-DD) so a sort keeps chronological order.');
      return out.join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* office and hardware checks                                          */
  /* ------------------------------------------------------------------ */
  add({
    id: 'b18-qt-office-monitor-test',
    group: GO,
    cat: 'text',
    name: 'Monitor Test Planner',
    desc: 'Works out pixel density, dot pitch and the distance where pixels stop being visible, then lists the checks to run.',
    fields: [
      { k: 'diag', l: 'Diagonal (inches)', t: 'number', v: 27 },
      { k: 'w', l: 'Horizontal pixels', t: 'number', v: 2560 },
      { k: 'h', l: 'Vertical pixels', t: 'number', v: 1440 },
      { k: 'dist', l: 'Your viewing distance (cm)', t: 'number', v: 60 },
      { k: 'panel', l: 'Panel type', t: 'select', v: 'IPS', opts: ['IPS', 'VA', 'TN', 'OLED'] }
    ],
    run: (v) => {
      const diag = clamp(nn(v.diag, 27), 5, 120);
      const w = clamp(nn(v.w, 2560), 320, 16000);
      const h = clamp(nn(v.h, 1440), 200, 16000);
      const dist = clamp(nn(v.dist, 60), 15, 300);
      const panel = tt(v.panel, 'IPS');
      const ppi = Math.sqrt(w * w + h * h) / diag;
      const pitch = 25.4 / ppi;
      const widthCm = (w / ppi) * 2.54;
      const heightCm = (h / ppi) * 2.54;
      const retinaCm = (2 * 3438 / ppi) * 2.54;
      const acuityCm = (3438 / ppi) * 2.54;
      const arcmin = (pitch / 10 / dist) * (180 / Math.PI) * 60;
      const out = [];
      out.push('MONITOR TEST PLANNER');
      out.push(rule('='));
      out.push(label('Native resolution', nf(w, 0) + ' x ' + nf(h, 0) + ' (' + nf((w * h) / 1e6, 2) + ' MP, ' + nf(w / h, 2) + ':1)'));
      out.push(label('Panel diagonal', nf(diag, 1) + ' inch (' + nf(diag * 2.54, 0) + ' cm)'));
      out.push(label('Pixel density', nf(ppi, 1) + ' ppi'));
      out.push(label('Dot pitch', nf(pitch, 3) + ' mm'));
      out.push(label('Physical size', nf(widthCm, 1) + ' x ' + nf(heightCm, 1) + ' cm'));
      out.push(label('Panel type', panel + ' (' + (panel === 'TN' ? 'fast, poor angles' : panel === 'VA' ? 'deep blacks, slow dark transitions' : panel === 'OLED' ? 'true blacks, burn-in risk' : 'balanced colour and angles') + ')'));
      out.push('');
      out.push('SHARPNESS AT ' + nf(dist, 0) + ' CM');
      out.push('  ' + label('Pixel subtends', nf(arcmin, 2) + ' arc minutes'));
      out.push('  ' + label('Acuity limit', arcmin <= 1 ? 'pixels are below the eye limit: looks like print' : arcmin <= 2 ? 'just at the edge, most people see a smooth image' : 'pixels are visible, text edges look stepped'));
      out.push('  ' + label('Distance where pixels merge', nf(acuityCm, 0) + ' cm'));
      out.push('  ' + label('Distance for retina sharpness', nf(retinaCm, 0) + ' cm'));
      out.push('  ' + label('Verdict', dist >= acuityCm ? 'comfortable at this distance' : 'sit back to ' + nf(acuityCm, 0) + ' cm or scale the interface'));
      out.push('');
      out.push('CHECKS, in this order');
      out.push('  1. Dead pixels: full-screen red, green, blue, white and black; note any dot that never changes.');
      out.push('  2. Backlight uniformity: a 50 percent grey field in a dark room; look for bright corners.');
      out.push('  3. Banding: a smooth black to white gradient; count the visible steps.');
      out.push('  4. Colour: a neutral grey should not look pink or green; compare against a second screen.');
      out.push('  5. Response: a dark-to-light transition smears on VA, so test a scrolling dark page.');
      out.push('  6. Viewing angles: step 45 degrees off axis; IPS should hold colour, TN will shift.');
      out.push('  7. Text: at 100 percent scaling, check thin stems on a small serif face.');
      out.push('');
      out.push('SETUP NOTES');
      out.push('  - Run at native resolution and ' + (ppi > 160 ? '125 to 150 percent scaling (the interface would be tiny otherwise)' : ppi > 110 ? '100 percent scaling, text is comfortable' : '100 percent, consider a smaller panel for text work'));
      out.push('  - Eye level should be about 5 cm below the top bezel, at roughly ' + nf(heightCm * 1.6, 0) + ' cm from the panel.');
      out.push('  - ' + (panel === 'OLED' ? 'Avoid a static taskbar for hours: shift it or hide it.' : 'Leave a 24 px gap to the wall for the panel to breathe.'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-refresh-rate',
    group: GO,
    cat: 'text',
    name: 'Refresh Rate Analyser',
    desc: 'Converts refresh rate into frame time and bandwidth, checks judder for film and game content and lists what to test.',
    fields: [
      { k: 'w', l: 'Horizontal pixels', t: 'number', v: 1920 },
      { k: 'h', l: 'Vertical pixels', t: 'number', v: 1080 },
      { k: 'hz', l: 'Refresh rate (Hz)', t: 'number', v: 144 },
      { k: 'bits', l: 'Colour depth per channel', t: 'number', v: 8 },
      { k: 'drops', l: 'Dropped frames in a 60 s test', t: 'number', v: 3 },
      { k: 'content', l: 'Content frame rate', t: 'number', v: 24 }
    ],
    run: (v) => {
      const w = clamp(nn(v.w, 1920), 320, 16000);
      const h = clamp(nn(v.h, 1080), 200, 16000);
      const hz = clamp(nn(v.hz, 144), 24, 500);
      const bits = clamp(nn(v.bits, 8), 6, 16);
      const drops = clamp(nn(v.drops, 3), 0, 100000);
      const content = clamp(nn(v.content, 24), 1, 500);
      const frameMs = 1000 / hz;
      const gbps = (w * h * hz * bits * 3) / 1e9;
      const perFrameMB = (w * h * bits * 3) / 8 / 1e6;
      const ratio = hz / content;
      const pulldown = Math.abs(ratio - Math.round(ratio));
      const judder = pulldown < 0.02 ? 'none, ' + Math.round(ratio) + ':' + Math.round(ratio) + ' clean repeat' : 'visible: ' + nf(ratio, 2) + ' refreshes per content frame';
      const out = [];
      out.push('REFRESH RATE ANALYSER');
      out.push(rule('='));
      out.push(label('Mode', nf(w, 0) + ' x ' + nf(h, 0) + ' at ' + nf(hz, 0) + ' Hz, ' + bits + ' bit per channel'));
      out.push(label('Frame time', nf(frameMs, 2) + ' ms (' + nf(1000 / frameMs, 0) + ' frames per second)'));
      out.push(label('Frame size', nf(perFrameMB, 2) + ' MB uncompressed'));
      out.push(label('Link bandwidth', nf(gbps, 2) + ' Gbit/s before encoding overhead'));
      out.push(label('DisplayPort 1.4 headroom', nf(32.4 - gbps, 1) + ' Gbit/s of 32.4 (HBR3, 4 lanes)'));
      out.push(label('HDMI 2.1 headroom', nf(48 - gbps, 1) + ' Gbit/s of 48'));
      out.push('');
      out.push('CONTENT AT ' + nf(content, 0) + ' FPS');
      out.push('  ' + label('Judder', judder));
      out.push('  ' + label('3:2 pulldown needed?', Math.abs(hz / content - 2.5) < 0.05 ? 'yes, the classic film artefact' : 'no'));
      out.push('  ' + label('Smooth playback', hz % content === 0 ? 'exact multiple, frame pacing is even' : 'uneven: enable VRR or set the player to match the panel'));
      out.push('');
      out.push('FRAME DELIVERY');
      const measured = 60 / (60 + drops) * hz;
      out.push('  ' + label('Dropped frames', nf(drops, 0) + ' per minute'));
      out.push('  ' + label('Effective rate', nf(measured, 1) + ' Hz'));
      out.push('  ' + label('Stutter', drops === 0 ? 'none measured' : drops < 5 ? 'occasional, usually a driver hiccup' : drops < 30 ? 'noticeable in motion' : 'severe, investigate the cable or the frame pacing'));
      out.push('');
      out.push('TEST PROCEDURE');
      out.push('  1. Set the desktop to the panel native resolution and the highest refresh the cable supports.');
      out.push('  2. Open a frame-rate test pattern with a moving bar; it should show one solid bar per refresh.');
      out.push('  3. Photograph the screen at 1/1000 s; count the bars in the photo, not on the screen.');
      out.push('  4. Run a 60 s motion test and record dropped frames from the driver or the game overlay.');
      out.push('  5. Check the cable: ' + (gbps > 32 ? 'this mode needs DisplayPort 1.4 or HDMI 2.1, not a plain HDMI 2.0 lead' : 'a certified high speed cable is enough at this bandwidth'));
      out.push('  6. Test with the panel at 60 Hz too: if 60 Hz judders and 144 does not, it is pacing, not the panel.');
      out.push('');
      out.push('NOTES');
      out.push('  - ' + (hz >= 120 ? 'Above 120 Hz the gain is in motion clarity and input latency, not in reading comfort.' : 'At ' + nf(hz, 0) + ' Hz, scrolling text will smear slightly; that is normal persistence, not a fault.'));
      out.push('  - Refresh rate above the frame rate only helps with tearing; cap the frame rate just under the refresh.');
      out.push('  - Colour depth above ' + bits + ' bits costs bandwidth quickly: ' + nf(gbps * 1.33, 1) + ' Gbit/s at 10 bits.');
      out.push('  - A 24 fps film on a ' + nf(hz, 0) + ' Hz panel cannot be shown evenly: most players use 3:2 pulldown and it shows.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-keyboard-test',
    group: GO,
    cat: 'text',
    name: 'Keyboard Test Plan',
    desc: 'Covers every key with a repeatable matrix, checks rollover and repeat settings, and times a full diagnostic pass.',
    fields: [
      { k: 'layout', l: 'Layout', t: 'select', v: 'full size 104', opts: ['full size 104', 'tenkeyless 87', '75 percent', '65 percent', '60 percent'] },
      { k: 'roll', l: 'Key rollover', t: 'select', v: 'n-key', opts: ['n-key', '6-key', 'unknown'] },
      { k: 'repeat', l: 'Repeat delay (ms)', t: 'number', v: 250 },
      { k: 'rate', l: 'Repeat rate (keys per second)', t: 'number', v: 30 },
      { k: 'speed', l: 'Your typing speed (wpm)', t: 'number', v: 55 },
      { k: 'mech', l: 'Switch type', t: 'select', v: 'mechanical', opts: ['mechanical', 'membrane', 'scissor', 'optical'] }
    ],
    run: (v) => {
      const layout = tt(v.layout, 'full size 104');
      const count = layout.indexOf('104') >= 0 ? 104 : layout.indexOf('87') >= 0 ? 87 : layout.indexOf('75') >= 0 ? 84 : layout.indexOf('65') >= 0 ? 68 : 61;
      const roll = tt(v.roll, 'n-key').toLowerCase();
      const delay = clamp(nn(v.repeat, 250), 100, 1000);
      const rate = clamp(nn(v.rate, 30), 5, 100);
      const wpm = clamp(nn(v.speed, 55), 10, 200);
      const mech = tt(v.mech, 'mechanical').toLowerCase();
      const testSec = Math.ceil(count * 0.9 + 30);
      const keysPerMin = wpm * 5;
      const out = [];
      out.push('KEYBOARD TEST PLAN');
      out.push(rule('='));
      out.push(label('Layout', layout + ' (' + count + ' keys)'));
      out.push(label('Switch type', mech + ' (' + (mech === 'mechanical' ? 'test each switch for a consistent click' : mech === 'membrane' ? 'watch for mushy keys at the edges' : mech === 'scissor' ? 'check the corners of each key' : 'check for a clean optical break') + ')'));
      out.push(label('Rollover claim', roll));
      out.push(label('Repeat', nf(delay, 0) + ' ms delay, ' + nf(rate, 0) + ' keys per second'));
      out.push(label('Typing speed', nf(wpm, 0) + ' wpm = ' + nf(keysPerMin, 0) + ' keystrokes per minute'));
      out.push(label('Full pass time', 'about ' + testSec + ' s at one key per second'));
      out.push('');
      out.push('TEST MATRIX');
      const groups = [
        { g: 'Letter rows', keys: 26, check: 'hold three neighbouring keys: all three must register' },
        { g: 'Number row', keys: 10, check: 'shift plus each digit gives the right symbol' },
        { g: 'Function row', keys: 12, check: 'F1 to F12 reach the OS, not only the vendor layer' },
        { g: 'Modifiers', keys: 8, check: 'left and right shift, ctrl and alt are separate codes' },
        { g: 'Navigation', keys: 6, check: 'arrow cluster plus Home, End and Delete behave' },
        { g: 'Numpad', keys: 17, check: 'NumLock on and off, and the decimal separator' }
      ];
      groups.forEach((x) => out.push('  ' + padR(x.g, 14) + padR(x.keys + ' keys', 9) + x.check));
      out.push('');
      out.push('ROLLOVER TEST');
      out.push('  ' + (roll === 'n-key' ? 'Press and hold the whole home row, then type a letter elsewhere: every key should appear.' : 'Hold six keys then add a seventh; on a ' + roll + ' keyboard the extra key will vanish.'));
      out.push('  Ghosting shows up as a wrong character, not a missing one: type "the quick brown fox" while holding shift and ctrl.');
      out.push('  On USB, full n-key rollover needs the keyboard in boot-protocol-off mode; some hubs break it.');
      out.push('');
      out.push('SETTINGS TO CHECK');
      out.push('  - Repeat delay ' + nf(delay, 0) + ' ms and rate ' + nf(rate, 0) + '/s: at ' + nf(rate, 0) + ' per second a held key sends a key every ' + nf(1000 / rate, 0) + ' ms.');
      out.push('  - Sticky keys and filter keys must be off, or tests will look like hardware faults.');
      out.push('  - Test in a plain text field: browser shortcuts swallow some combinations before the page sees them.');
      out.push('  - ' + (count < 70 ? 'A ' + count + '-key board hides Home, End and arrows behind a layer: test the layer key too.' : 'Full size boards have a numpad; check it with NumLock in both states.'));
      out.push('');
      out.push('WHAT A PASS LOOKS LIKE');
      out.push('  ' + count + '/' + count + ' keys register once per press, no repeats on a single tap, no key sticks after release.');
      out.push('  Long-press test: hold a key for 10 s; the OS repeat must stop the moment you release.');
      out.push('  ' + (mech === 'mechanical' ? 'Listen for a scratchy or clicky outlier: it usually means a failing switch.' : 'Press every key at both edges: a membrane dome that only works in the centre is worn.'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-mouse-test',
    group: GO,
    cat: 'text',
    name: 'Mouse Sensitivity Check',
    desc: 'Converts DPI and in-game sensitivity into eDPI, cm per 360 and pixels per centimetre, with a jitter and click test.',
    fields: [
      { k: 'dpi', l: 'Mouse DPI', t: 'number', v: 1600 },
      { k: 'sens', l: 'In-application sensitivity', t: 'number', v: 0.6 },
      { k: 'yaw', l: 'Degrees per count (engine yaw)', t: 'number', v: 0.022 },
      { k: 'poll', l: 'Polling rate (Hz)', t: 'number', v: 1000 },
      { k: 'pad', l: 'Mouse pad width (mm)', t: 'number', v: 450 },
      { k: 'lift', l: 'Lift-off distance (mm)', t: 'number', v: 1.5 }
    ],
    run: (v) => {
      const dpi = clamp(nn(v.dpi, 1600), 100, 32000);
      const sens = clamp(nn(v.sens, 0.6), 0.01, 20);
      const yaw = clamp(nn(v.yaw, 0.022), 0.001, 1);
      const poll = clamp(nn(v.poll, 1000), 125, 8000);
      const padW = clamp(nn(v.pad, 450), 100, 2000);
      const lift = clamp(nn(v.lift, 1.5), 0.1, 10);
      const edpi = dpi * sens;
      const countsPer360 = 360 / (yaw * sens * dpi);
      const cm360 = countsPer360 * 2.54;
      const pxPerCm = dpi / 2.54;
      const pollMs = 1000 / poll;
      const padSwipes = (padW / 10) / cm360;
      const out = [];
      out.push('MOUSE SENSITIVITY CHECK');
      out.push(rule('='));
      out.push(label('Effective DPI (eDPI)', nf(edpi, 0) + ' (' + nf(dpi, 0) + ' dpi x ' + nf(sens, 2) + ')'));
      out.push(label('Counts for a full turn', nf(countsPer360, 0) + ' counts'));
      out.push(label('Distance per 360', nf(cm360, 1) + ' cm'));
      out.push(label('Pixels per centimetre', nf(pxPerCm, 0)));
      out.push(label('Polling interval', nf(pollMs, 2) + ' ms between reports'));
      out.push(label('Swipes across the pad', nf(padSwipes, 2) + ' full turns per ' + nf(padW, 0) + ' mm sweep'));
      out.push(label('Lift-off', nf(lift, 1) + ' mm ' + (lift <= 1.5 ? '(low, good for tracking)' : lift <= 3 ? '(average)' : '(high, the cursor will drift on lifts)')));
      out.push('');
      out.push('READING THE NUMBERS');
      out.push('  - ' + (edpi < 400 ? 'eDPI under 400 is a control setup: big arm sweeps, very stable aim.' : edpi < 1000 ? 'eDPI 400 to 1000 is the usual range for tactical shooters.' : edpi < 2000 ? 'eDPI 1000 to 2000 suits faster games and smaller pads.' : 'Above 2000 eDPI most players lose precision; useful only on a tiny desk.'));
      out.push('  - ' + (cm360 < 15 ? 'A 360 in under 15 cm is very fast: expect overshoot on small targets.' : cm360 < 40 ? 'A 360 in 15 to 40 cm is a balanced desktop and gaming range.' : 'A 360 over 40 cm needs room; check that the pad allows ' + nf(cm360, 0) + ' cm of travel.'));
      out.push('  - ' + (poll >= 1000 ? 'Polling at ' + nf(poll, 0) + ' Hz is smooth; above 1000 Hz expect higher CPU use for little gain.' : 'Polling at ' + nf(poll, 0) + ' Hz adds up to ' + nf(pollMs, 1) + ' ms of latency per report; 500 Hz or more is worth it.'));
      out.push('  - Total input latency is polling plus panel response: ' + nf(pollMs, 1) + ' ms plus the display frame time.');
      out.push('');
      out.push('JITTER AND CLICK TEST');
      out.push('  1. Draw slow straight lines in a paint app: they should be smooth, not stair-stepped or wobbly.');
      out.push('  2. Draw a long horizontal line at a steady speed; measure the vertical wander, anything over 2 px is sensor noise.');
      out.push('  3. Click 30 times at a fixed point; count the misses. More than two suggests a switch chatter or a double-click fault.');
      out.push('  4. Drag a window and release: a dropped drag means the button released early.');
      out.push('  5. Lift and place repeatedly over the same spot: the cursor should not jump (lift-off distance ' + nf(lift, 1) + ' mm).');
      out.push('  6. Test a slow and a fast flick: acceleration should be off, so the same travel gives the same distance.');
      out.push('');
      out.push('SETUP CHECK');
      out.push('  - Turn off pointer acceleration in the OS, or every measured distance is a lie.');
      out.push('  - Set the OS pointer speed to the middle notch (6 of 11 on Windows) so no scaling is applied.');
      out.push('  - ' + (padW < cm360 * 10 * 2 ? 'Your pad only holds ' + nf(padSwipes, 1) + ' turns: a wider pad or a slightly higher sensitivity would help.' : 'The pad holds ' + nf(padSwipes, 1) + ' full turns, which is comfortable.'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-webcam-test',
    group: GO,
    cat: 'text',
    name: 'Webcam Framing Check',
    desc: 'Works out how much of the room the lens covers at your seat, whether your head fills the frame and the bitrate to send.',
    fields: [
      { k: 'w', l: 'Capture width (px)', t: 'number', v: 1920 },
      { k: 'h', l: 'Capture height (px)', t: 'number', v: 1080 },
      { k: 'fov', l: 'Horizontal field of view (deg)', t: 'number', v: 78 },
      { k: 'dist', l: 'Distance from lens (cm)', t: 'number', v: 60 },
      { k: 'head', l: 'Head width (cm)', t: 'number', v: 16 },
      { k: 'lux', l: 'Light on your face (lux)', t: 'number', v: 320 },
      { k: 'up', l: 'Upload speed (Mbps)', t: 'number', v: 8 }
    ],
    run: (v) => {
      const w = clamp(nn(v.w, 1920), 320, 8000);
      const h = clamp(nn(v.h, 1080), 200, 8000);
      const fov = clamp(nn(v.fov, 78), 30, 170);
      const dist = clamp(nn(v.dist, 60), 20, 400);
      const head = clamp(nn(v.head, 16), 8, 40);
      const lux = clamp(nn(v.lux, 320), 1, 100000);
      const up = clamp(nn(v.up, 8), 0.1, 1000);
      const coverW = 2 * dist * Math.tan(((fov / 2) * Math.PI) / 180);
      const coverH = (coverW * h) / w;
      const headPct = (head / coverW) * 100;
      const headPctV = (23 / coverH) * 100;
      const need720 = 1.5;
      const need1080 = 3;
      const need4k = 12;
      const out = [];
      out.push('WEBCAM FRAMING CHECK');
      out.push(rule('='));
      out.push(label('Capture', nf(w, 0) + ' x ' + nf(h, 0) + ' (' + nf(w / h, 2) + ':1, ' + nf((w * h) / 1e6, 2) + ' MP)'));
      out.push(label('Lens', nf(fov, 0) + ' deg horizontal field of view'));
      out.push(label('At your seat', nf(coverW, 0) + ' cm wide x ' + nf(coverH, 0) + ' cm tall at ' + nf(dist, 0) + ' cm'));
      out.push(label('Head fills', nf(headPct, 0) + '% of the width, ' + nf(headPctV, 0) + '% of the height'));
      out.push('');
      out.push('FRAMING');
      const verdict = headPct < 15 ? 'too far: you will be a small figure in a wide room' : headPct > 45 ? 'too close: only your face fits, and the lens distorts' : 'well framed';
      out.push('  ' + label('Verdict', verdict));
      out.push('  ' + label('Ideal distance', nf((head / 0.33) / (2 * Math.tan((fov / 2) * Math.PI / 180)), 0) + ' cm for a third of the frame'));
      out.push('  ' + label('Shoulders', (23 / coverH * 100) > 60 ? 'cut off at the edges' : 'visible, which reads as relaxed'));
      out.push('  ' + label('Headroom', nf((100 - headPctV) / 2, 0) + '% above the head at this distance'));
      out.push('');
      out.push('LIGHT');
      out.push('  ' + label('Measured', nf(lux, 0) + ' lux ' + (lux < 100 ? '(too dark: expect grain and a slow shutter)' : lux < 200 ? '(dim, the camera will raise gain and noise)' : lux < 600 ? '(good for a normal room)' : '(bright, check for glare on glasses)')));
      out.push('  ' + label('Placement', 'light in front of you, never a window behind: backlight turns your face into a silhouette'));
      out.push('');
      out.push('BANDWIDTH');
      out.push('  ' + label('Upload available', nf(up, 1) + ' Mbps'));
      out.push('  ' + label('720p30 needs', nf(need720, 1) + ' Mbps ' + (up >= need720 * 2 ? 'ok' : 'tight')));
      out.push('  ' + label('1080p30 needs', nf(need1080, 1) + ' Mbps ' + (up >= need1080 * 2 ? 'ok' : 'not with headroom')));
      out.push('  ' + label('4K needs', nf(need4k, 1) + ' Mbps ' + (up >= need4k * 1.5 ? 'ok' : 'no, stay at 1080p')));
      out.push('  ' + label('Safe setting', up >= need4k * 1.5 ? '4K' : up >= need1080 * 2 ? '1080p' : up >= need720 * 2 ? '720p' : '540p with a still background'));
      out.push('');
      out.push('CHECKS');
      out.push('  1. Look at the frame at 100 percent: skin should show texture, not a watercolour smudge.');
      out.push('  2. Wave a hand quickly: motion blur or blocking means the encoder is starved.');
      out.push('  3. Check the background: a door, a mirror or a second screen says more than you intend.');
      out.push('  4. Read a page held up: text should be legible at 1080p from ' + nf(dist, 0) + ' cm, otherwise autofocus is hunting.');
      out.push('  5. Watch the first ten seconds after joining: many cameras take that long to settle exposure.');
      out.push('');
      out.push('NOTE: a 78 degree lens at ' + nf(dist, 0) + ' cm shows ' + nf(coverW, 0) + ' cm of room, so anything private within that width is on camera.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-mic-test',
    group: GO,
    cat: 'text',
    name: 'Microphone Gain Setup',
    desc: 'Sets a safe input level from a measured peak and noise floor, with the gain change, headroom and the command to record a test.',
    fields: [
      { k: 'peak', l: 'Measured speech peak (dBFS)', t: 'number', v: -22 },
      { k: 'noise', l: 'Room noise floor (dBFS)', t: 'number', v: -58 },
      { k: 'clip', l: 'Any clipping seen?', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'dist', l: 'Mouth to mic (cm)', t: 'number', v: 15 },
      { k: 'rate', l: 'Sample rate (kHz)', t: 'number', v: 48 },
      { k: 'bits', l: 'Bit depth', t: 'number', v: 24 },
      { k: 'target', l: 'Target peak (dBFS)', t: 'number', v: -12 }
    ],
    run: (v) => {
      const peak = clamp(nn(v.peak, -22), -60, 0);
      const noise = clamp(nn(v.noise, -58), -90, -10);
      const clip = on(v.clip);
      const dist = clamp(nn(v.dist, 15), 2, 100);
      const rate = clamp(nn(v.rate, 48), 8, 192);
      const bits = clamp(nn(v.bits, 24), 8, 32);
      const target = clamp(nn(v.target, -12), -30, -3);
      const gain = target - peak;
      const snr = peak - noise;
      const headroom = -peak;
      const dr = bits * 6.02;
      const out = [];
      out.push('MICROPHONE GAIN SETUP');
      out.push(rule('='));
      out.push(label('Measured speech peak', nf(peak, 1) + ' dBFS'));
      out.push(label('Noise floor', nf(noise, 1) + ' dBFS'));
      out.push(label('Signal to noise', nf(snr, 1) + ' dB ' + (snr >= 40 ? '[clean]' : snr >= 25 ? '[workable]' : '[noisy, treat the room]')));
      out.push(label('Headroom now', nf(headroom, 1) + ' dB ' + (headroom >= 12 ? '[safe]' : headroom >= 6 ? '[tight]' : '[too close to clipping]')));
      out.push(label('Target peak', nf(target, 1) + ' dBFS'));
      out.push(label('Gain change needed', (gain >= 0 ? '+' : '') + nf(gain, 1) + ' dB'));
      out.push(label('New noise floor', nf(noise + gain, 1) + ' dBFS'));
      out.push(label('New headroom', nf(-target, 1) + ' dB'));
      out.push(label('Format', nf(rate, 0) + ' kHz, ' + nf(bits, 0) + ' bit, dynamic range ' + nf(dr, 0) + ' dB'));
      out.push('');
      out.push('VERDICT');
      if (clip) out.push('  [!!] Clipping was seen: lower the gain by at least ' + nf(Math.abs(gain) + 6, 0) + ' dB and speak again, do not fix it in software.');
      out.push('  ' + (Math.abs(gain) < 2 ? '[ok] the level is already at target; do not touch the knob.' : '[i] move the gain by ' + nf(gain, 1) + ' dB, which is ' + nf(Math.abs(gain / 6), 1) + ' doubling steps in level.'));
      out.push('  ' + (noise + gain > -45 ? '[!!] the new noise floor lands at ' + nf(noise + gain, 0) + ' dBFS: audible hiss in quiet passages.' : '[ok] the noise floor stays below -45 dBFS after the change.'));
      out.push('  ' + (dist < 8 ? '[i] at ' + nf(dist, 0) + ' cm you get plosives and proximity bass; 12 to 20 cm is better.' : dist > 30 ? '[i] at ' + nf(dist, 0) + ' cm the room dominates; move closer before raising gain.' : '[ok] mouth distance is sensible.'));
      out.push('');
      out.push('PROCEDURE');
      out.push('  1. Set gain to minimum, speak at normal volume for 10 s, note the peak.');
      out.push('  2. Raise gain until speech peaks at ' + nf(target, 0) + ' dBFS, then leave it alone.');
      out.push('  3. Record 20 s of silence, measure the noise floor, and confirm the signal to noise.');
      out.push('  4. Say a sentence with "p" and "b" sounds close to the mic: watch for a peak above -3 dBFS.');
      out.push('  5. Listen on headphones: room echo and keyboard noise are the two things people notice first.');
      out.push('');
      out.push('COMMANDS');
      out.push('  # list inputs and capture a 10 s test');
      out.push('  arecord -l && arecord -f S' + nf(bits, 0) + '_LE -r ' + nf(rate * 1000, 0) + ' -d 10 test.wav');
      out.push('  # measure the peak and the noise floor');
      out.push('  sox test.wav -n stats 2>&1 | grep -E "Maximum amplitude|RMS amplitude"');
      out.push('  ffmpeg -i test.wav -af "volumedetect" -f null - 2>&1 | grep -E "max_volume|mean_volume"');
      out.push('  # apply exactly ' + nf(gain, 1) + ' dB when the interface has no knob');
      out.push('  ffmpeg -i in.wav -af "volume=' + nf(gain, 1) + 'dB" out.wav');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-speaker-test',
    group: GO,
    cat: 'text',
    name: 'Speaker Sweep Planner',
    desc: 'Checks the sweep range against the sample rate, spaces tones by octave and lists the frequencies worth listening for.',
    fields: [
      { k: 'rate', l: 'Sample rate (kHz)', t: 'number', v: 48 },
      { k: 'f1', l: 'Sweep from (Hz)', t: 'number', v: 40 },
      { k: 'f2', l: 'Sweep to (Hz)', t: 'number', v: 16000 },
      { k: 'dur', l: 'Seconds per tone', t: 'number', v: 1.5 },
      { k: 'steps', l: 'Tones per octave', t: 'number', v: 3 },
      { k: 'level', l: 'Playback level (dBFS)', t: 'number', v: -12 }
    ],
    run: (v) => {
      const rate = clamp(nn(v.rate, 48), 8, 384);
      const f1 = clamp(nn(v.f1, 40), 10, 20000);
      const f2 = clamp(nn(v.f2, 16000), 20, 40000);
      const dur = clamp(nn(v.dur, 1.5), 0.2, 10);
      const steps = clamp(nn(v.steps, 3), 1, 12);
      const level = clamp(nn(v.level, -12), -40, 0);
      const nyquist = (rate * 1000) / 2;
      const top = Math.min(f2, nyquist * 0.95);
      const octaves = Math.log(Math.max(top, f1) / f1) / Math.LN2;
      const tones = Math.max(1, Math.floor(octaves * steps) + 1);
      const total = tones * dur;
      const out = [];
      out.push('SPEAKER SWEEP PLANNER');
      out.push(rule('='));
      out.push(label('Sample rate', nf(rate, 0) + ' kHz'));
      out.push(label('Nyquist limit', nf(nyquist, 0) + ' Hz ' + (f2 > nyquist ? '[!!] sweep asks above it' : '[ok] sweep stays below it')));
      out.push(label('Sweep', nf(f1, 0) + ' Hz to ' + nf(top, 0) + ' Hz (' + nf(octaves, 1) + ' octaves)'));
      out.push(label('Tones', tones + ' at ' + nf(steps, 0) + ' per octave, ' + nf(dur, 1) + ' s each'));
      out.push(label('Total test', nf(total, 0) + ' s (' + nf(total / 60, 1) + ' min)'));
      out.push(label('Level', nf(level, 0) + ' dBFS ' + (level > -6 ? '[loud, easy to clip]' : level < -20 ? '[quiet, room noise hides faults]' : '[sensible]')));
      out.push('');
      out.push('FREQUENCIES');
      const freqs = [];
      for (let i = 0; i < tones; i += 1) {
        const f = f1 * Math.pow(2, i / steps);
        if (f > top * 1.01) break;
        freqs.push(f);
      }
      const show = freqs.slice(0, 24).map((f) => (f < 1000 ? nf(f, 0) : nf(f / 1000, 1) + 'k'));
      for (let i = 0; i < show.length; i += 8) out.push('  ' + show.slice(i, i + 8).join('   '));
      if (freqs.length > 24) out.push('  ... ' + (freqs.length - 24) + ' more tones');
      out.push('');
      out.push('WHAT EACH BAND TELLS YOU');
      out.push('  40-80 Hz    : port chuffing, rattle from the desk, and whether bass exists at all.');
      out.push('  80-250 Hz   : the muddy band; a boom here means the speaker sits in a corner.');
      out.push('  250-500 Hz  : boxiness on speech; a hollow note here makes voices sound nasal.');
      out.push('  1-3 kHz     : the presence band; a harsh peak makes voices fatiguing.');
      out.push('  4-8 kHz     : sibilance; too much and "s" sounds spit.');
      out.push('  10-16 kHz   : air; loss here is the first sign of a tired tweeter.');
      out.push('');
      out.push('COMMANDS');
      out.push('  # exponential sweep, 20 s, at a safe level');
      out.push('  sox -n -r ' + nf(rate * 1000, 0) + ' -c 1 sweep.wav synth 20 sine ' + nf(f1, 0) + ':' + nf(top, 0) + ' vol ' + nf(Math.pow(10, level / 20), 3));
      out.push('  # discrete tones, one file per step, easier to label');
      out.push('  ffmpeg -f lavfi -i "sine=frequency=' + nf(f1, 0) + ':duration=' + nf(dur, 1) + ':sample_rate=' + nf(rate * 1000, 0) + '" -af "volume=' + nf(level, 0) + 'dB" tone-1.wav');
      out.push('  # pink noise is better than a sweep for spotting rattles');
      out.push('  sox -n -r ' + nf(rate * 1000, 0) + ' pink.wav synth 30 pinknoise vol 0.2');
      out.push('');
      out.push('METHOD');
      out.push('  1. Set the system volume to about 50 percent and the player to ' + nf(level, 0) + ' dBFS.');
      out.push('  2. Play the sweep twice: once centred, once with your head at the listening position.');
      out.push('  3. Note any frequency where the tone disappears or buzzes; that is the useful output, not a pass or fail.');
      out.push('  4. Repeat at low volume: a rattle that only appears loud is a mechanical fault, not a tuning one.');
      out.push('  5. ' + (f2 > nyquist ? 'Above the Nyquist limit nothing can be reproduced: a tone there is aliasing, not treble.' : 'Every requested tone is inside the reproducible band.'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-controller-test',
    group: GO,
    cat: 'text',
    name: 'Controller Deadzone Check',
    desc: 'Turns stick travel and deadzone into an output curve, measures circularity and tells you what counts as drift.',
    fields: [
      { k: 'dz', l: 'Configured deadzone (%)', t: 'number', v: 12 },
      { k: 'mx', l: 'Max X reading (of 1.0)', t: 'number', v: 0.94 },
      { k: 'my', l: 'Max Y reading (of 1.0)', t: 'number', v: 0.99 },
      { k: 'drift', l: 'Resting drift (of 1.0)', t: 'number', v: 0.04 },
      { k: 'trig', l: 'Trigger range', t: 'number', v: 255 },
      { k: 'curve', l: 'Stick response', t: 'select', v: 'linear', opts: ['linear', 'radial', 'aggressive'] }
    ],
    run: (v) => {
      const dz = clamp(nn(v.dz, 12), 0, 50) / 100;
      const mx = clamp(nn(v.mx, 0.94), 0.05, 1.2);
      const my = clamp(nn(v.my, 0.99), 0.05, 1.2);
      const drift = clamp(nn(v.drift, 0.04), 0, 0.5);
      const trig = clamp(nn(v.trig, 255), 63, 1023);
      const curve = tt(v.curve, 'linear').toLowerCase();
      const outAtFull = curve === 'aggressive' ? Math.pow((1 - dz) / (1 - dz), 1.6) : (1 - dz) / (1 - dz);
      const circularity = (Math.abs(mx - my) / Math.max(mx, my)) * 100;
      const usable = Math.round((1 - dz) * 100);
      const steps = Math.round(usable * 1.27);
      const out = [];
      out.push('CONTROLLER DEADZONE CHECK');
      out.push(rule('='));
      out.push(label('Deadzone', nf(dz * 100, 1) + '% of full travel'));
      out.push(label('Stick travel', 'X ' + nf(mx * 100, 0) + '%, Y ' + nf(my * 100, 0) + '%'));
      out.push(label('Circularity error', nf(circularity, 1) + '% ' + (circularity < 3 ? '[round]' : circularity < 8 ? '[slightly oval]' : '[oval, the gate or the calibration is off]')));
      out.push(label('Resting drift', nf(drift * 100, 1) + '% ' + (drift < 0.02 ? '[none]' : drift < 0.08 ? '[within a normal deadzone]' : '[too high, raise the deadzone or replace the stick]')));
      out.push(label('Output at full push', nf(outAtFull * 100, 0) + '% of the usable range'));
      out.push(label('Useful travel', nf(usable, 0) + '% of the stick, about ' + steps + ' distinct steps'));
      out.push(label('Trigger resolution', nf(trig, 0) + ' levels, ' + nf(100 / Math.max(1, trig), 2) + '% per step'));
      out.push('');
      out.push('DEADZONE CURVE');
      const pts = [0, 0.25, 0.5, 0.75, 1];
      pts.forEach((p) => {
        let o;
        if (p <= dz) o = 0;
        else if (curve === 'aggressive') o = Math.pow((p - dz) / (1 - dz), 1.6);
        else if (curve === 'radial') o = Math.pow((p - dz) / (1 - dz), 1.15);
        else o = (p - dz) / (1 - dz);
        out.push('  stick ' + padL(nf(p * 100, 0) + '%', 5) + '  ->  output ' + padL(nf(o * 100, 0) + '%', 5) + '  ' + '#'.repeat(Math.round(o * 20)));
      });
      out.push('');
      out.push('VERDICT');
      out.push('  ' + (dz > 0.25 ? '[!!] A deadzone above 25 percent throws away a quarter of the stick before anything happens.' : dz < 0.03 ? '[i] A very small deadzone will show drift on a worn stick.' : '[ok] The deadzone is in a normal range.'));
      out.push('  ' + (circularity > 10 ? '[!!] X and Y disagree by more than 10 percent: the stick cannot trace a clean circle.' : '[ok] X and Y agree closely enough to trace a circle.'));
      out.push('  ' + (drift >= dz ? '[!!] Drift is at or beyond the deadzone: the stick will move on its own.' : '[ok] Drift stays inside the deadzone.'));
      out.push('');
      out.push('TEST SEQUENCE');
      out.push('  1. Release the stick and watch the axis readout for 30 s: it must return to the same value every time.');
      out.push('  2. Rotate the stick slowly around the rim: the reported magnitude should stay constant, not dip at the diagonals.');
      out.push('  3. Push to each of the eight compass points and note the magnitude; a diagonal more than 5 percent short is a gate issue.');
      out.push('  4. Pull the trigger slowly from 0 to full: the value should rise without jumps or a plateau at either end.');
      out.push('  5. Press every button ten times and watch for a double registration.');
      out.push('');
      out.push('CALIBRATION');
      out.push('  - Recalibrate with the sticks untouched and the controller flat; resting a thumb on the stick bakes in an offset.');
      out.push('  - If the software exposes it, set the deadzone to just above the measured drift: ' + nf(Math.max(drift * 100 + 1, 2), 0) + '% here.');
      out.push('  - Trigger range of ' + nf(trig, 0) + ' is ' + (trig >= 255 ? '8 bit, the normal pad resolution' : 'reduced, expect coarse throttle control') + '.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-touch-screen-test',
    group: GO,
    cat: 'text',
    name: 'Touch Screen Accuracy Test',
    desc: 'Sizes a tap target grid in pixels, counts the taps for a full pass and sets a tolerance for edge and multi-touch checks.',
    fields: [
      { k: 'diag', l: 'Screen diagonal (inches)', t: 'number', v: 6.5 },
      { k: 'w', l: 'Resolution width (px)', t: 'number', v: 2400 },
      { k: 'h', l: 'Resolution height (px)', t: 'number', v: 1080 },
      { k: 'target', l: 'Target size (mm)', t: 'number', v: 7 },
      { k: 'tol', l: 'Acceptable error (mm)', t: 'number', v: 1.5 },
      { k: 'points', l: 'Touch points supported', t: 'number', v: 10 }
    ],
    run: (v) => {
      const diag = clamp(nn(v.diag, 6.5), 2, 90);
      const w = clamp(nn(v.w, 2400), 240, 12000);
      const h = clamp(nn(v.h, 1080), 240, 12000);
      const target = clamp(nn(v.target, 7), 3, 30);
      const tol = clamp(nn(v.tol, 1.5), 0.2, 10);
      const points = clampInt(v.points, 1, 20, 10);
      const ppi = Math.sqrt(w * w + h * h) / diag;
      const pxPerMm = ppi / 25.4;
      const targetPx = target * pxPerMm;
      const tolPx = tol * pxPerMm;
      const cols = Math.max(3, Math.floor((w / pxPerMm) / target));
      const rows = Math.max(3, Math.floor((h / pxPerMm) / target));
      const taps = cols * rows;
      const out = [];
      out.push('TOUCH SCREEN ACCURACY TEST');
      out.push(rule('='));
      out.push(label('Screen', nf(w, 0) + ' x ' + nf(h, 0) + ' px at ' + nf(ppi, 0) + ' ppi'));
      out.push(label('Physical size', nf((w / ppi) * 25.4, 0) + ' x ' + nf((h / ppi) * 25.4, 0) + ' mm'));
      out.push(label('Pixels per mm', nf(pxPerMm, 1)));
      out.push(label('Target ' + nf(target, 0) + ' mm', nf(targetPx, 0) + ' px across'));
      out.push(label('Acceptable error ' + nf(tol, 1) + ' mm', nf(tolPx, 0) + ' px'));
      out.push(label('Grid', cols + ' x ' + rows + ' = ' + taps + ' targets'));
      out.push(label('Touch points', String(points) + (points >= 10 ? ' (full multi-touch)' : points >= 5 ? ' (pinch and rotate)' : ' (single touch only)')));
      out.push('');
      out.push('TAP GRID');
      out.push('  Centre spacing: ' + nf(target, 0) + ' mm, margin ' + nf(target / 2, 1) + ' mm from each edge');
      out.push('  A pass means every tap lands within ' + nf(tolPx, 0) + ' px of the drawn target centre.');
      out.push('  Failures cluster at edges and corners: test both, not just the middle.');
      out.push('');
      out.push('CHECKLIST');
      out.push('  1. Tap all ' + taps + ' targets at the centre: count the misses, anything over ' + Math.ceil(taps * 0.02) + ' is a fault.');
      out.push('  2. Tap with the pad of the finger and then with the very tip: a digitiser that only works one way is worn.');
      out.push('  3. Drag a finger slowly across the screen: the trace should be continuous, with no broken segments.');
      out.push('  4. Draw a straight diagonal: wobble over ' + nf(tolPx / 2, 0) + ' px is jitter in the digitiser.');
      out.push('  5. Place ' + points + ' fingers at once and drag: all points should track, none should drop.');
      out.push('  6. Test with a glove or a damp finger if those are real conditions; capacitive panels may refuse both.');
      out.push('  7. Leave the screen on a still image for 20 minutes, then check for retained marks.');
      out.push('');
      out.push('MEASUREMENT');
      out.push('  - Compare the reported touch coordinate with the drawn target: most systems expose it in developer options.');
      out.push('  - ' + (target < 7 ? '[!!] A ' + nf(target, 0) + ' mm target is below the 7 mm accessibility minimum: hard to hit while walking.' : '[ok] ' + nf(target, 0) + ' mm meets the usual 7 mm touch minimum.'));
      out.push('  - At ' + nf(ppi, 0) + ' ppi, one finger pad covers about ' + nf(9 * pxPerMm, 0) + ' px, so small targets cannot be resolved by touch alone.');
      out.push('  - Multi-touch beyond ' + points + ' points is rarely reported even when the panel supports it: test in the app you will actually use.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-white-screen',
    group: GO,
    cat: 'text',
    name: 'White Screen Test Runner',
    desc: 'Builds a full-screen colour cycle for dead pixels and projector checks, with timings and the exact CSS to run it.',
    fields: [
      { k: 'w', l: 'Screen width (px)', t: 'number', v: 1920 },
      { k: 'h', l: 'Screen height (px)', t: 'number', v: 1080 },
      { k: 'colors', l: 'Colours to cycle', t: 'text', v: 'white, red, green, blue, black, grey' },
      { k: 'secs', l: 'Seconds per colour', t: 'number', v: 10 },
      { k: 'cycle', l: 'Repeat the cycle', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'use', l: 'What you are checking', t: 'select', v: 'monitor dead pixels', opts: ['monitor dead pixels', 'projector alignment', 'phone touch digitiser', 'camera sensor dust'] }
    ],
    run: (v) => {
      const w = clamp(nn(v.w, 1920), 320, 12000);
      const h = clamp(nn(v.h, 1080), 200, 12000);
      const cols = list(v.colors).length ? list(v.colors) : ['white', 'red', 'green', 'blue', 'black'];
      const secs = clamp(nn(v.secs, 10), 1, 300);
      const use = tt(v.use, 'monitor dead pixels').toLowerCase();
      const total = cols.length * secs;
      const px = w * h;
      const out = [];
      out.push('WHITE SCREEN TEST RUNNER');
      out.push(rule('='));
      out.push(label('Screen', nf(w, 0) + ' x ' + nf(h, 0) + ' px (' + nf(px / 1e6, 2) + ' MP)'));
      out.push(label('Colours', cols.join(', ')));
      out.push(label('Timing', nf(secs, 0) + ' s each, ' + nf(total, 0) + ' s per full cycle'));
      out.push(label('Purpose', use));
      out.push('');
      out.push('SEQUENCE');
      cols.slice(0, 10).forEach((c, i) => {
        out.push('  ' + padL(String(i + 1), 2) + '  ' + padR(c, 10) + 'from ' + nf(i * secs, 0) + ' s to ' + nf((i + 1) * secs, 0) + ' s');
      });
      if (cols.length > 10) out.push('  ... ' + (cols.length - 10) + ' more colours');
      out.push('  ' + (on(v.cycle) ? 'The cycle repeats until you press Escape.' : 'The cycle stops on the last colour.'));
      out.push('');
      out.push('WHAT TO LOOK FOR');
      if (use.indexOf('dead') >= 0) out.push('  - Full white: any black dot is a dead subpixel or dust under the glass.');
      if (use.indexOf('dead') >= 0) out.push('  - Full black in a dark room: any bright dot is a stuck pixel; note its position before you lose it.');
      if (use.indexOf('projector') >= 0) out.push('  - White field: check keystone, focus at all four corners and even brightness.');
      if (use.indexOf('projector') >= 0) out.push('  - Blue and green fields show colour uniformity; a green cast at one edge is a lamp or filter issue.');
      if (use.indexOf('touch') >= 0) out.push('  - Each colour is a backdrop for tapping; a dead zone shows as a region where taps do nothing.');
      if (use.indexOf('camera') >= 0) out.push('  - Point the camera at a plain white screen, stop the lens down, and look for dark blobs (sensor dust).');
      out.push('  - Press Escape to exit, and turn the brightness down before switching back to a normal desktop.');
      out.push('');
      out.push('CSS YOU CAN PASTE');
      out.push('  <style>html,body{margin:0;height:100%;overflow:hidden;cursor:none}');
      out.push('  #t{position:fixed;inset:0;background:#fff}');
      out.push('  </style><div id="t"></div><script>');
      out.push('  const c=' + JSON.stringify(cols) + ', s=' + nf(secs * 1000, 0) + '; let i=0;');
      out.push('  const t=document.getElementById("t");');
      out.push('  const step=()=>{t.style.background=c[i%c.length];i++;};step();');
      out.push('  ' + (on(v.cycle) ? 'setInterval(step,s);' : 'const h=setInterval(()=>{if(i>=c.length){clearInterval(h);return;}step();},s);'));
      out.push('  addEventListener("keydown",e=>{if(e.key==="Escape")document.body.innerHTML="";});');
      out.push('  </script>');
      out.push('');
      out.push('NOTES');
      out.push('  - ' + nf(px, 0) + ' pixels at full brightness is a real heat load on an OLED phone: keep each colour under a minute.');
      out.push('  - A dead pixel near the centre is worth a warranty claim; one in a corner rarely qualifies.');
      out.push('  - For dust, use a grey field too: white hides faint marks that grey reveals.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-office-meeting-check',
    group: GO,
    cat: 'text',
    name: 'Meeting Readiness Check',
    desc: 'Scores bandwidth, latency, camera, microphone and light against the call you are about to join, with the fixes ranked.',
    fields: [
      { k: 'down', l: 'Download speed (Mbps)', t: 'number', v: 24 },
      { k: 'up', l: 'Upload speed (Mbps)', t: 'number', v: 5 },
      { k: 'ping', l: 'Latency (ms)', t: 'number', v: 38 },
      { k: 'jitter', l: 'Jitter (ms)', t: 'number', v: 12 },
      { k: 'res', l: 'Call quality', t: 'select', v: '1080p', opts: ['720p', '1080p', '4K'] },
      { k: 'people', l: 'People on the call', t: 'number', v: 8 },
      { k: 'cam', l: 'Camera', t: 'select', v: 'built in', opts: ['built in', 'external 1080p', 'none'] },
      { k: 'mic', l: 'Microphone', t: 'select', v: 'headset', opts: ['headset', 'laptop array', 'desk mic', 'none'] },
      { k: 'lux', l: 'Light on your face (lux)', t: 'number', v: 250 },
      { k: 'wired', l: 'Network connection', t: 'select', v: 'wired', opts: ['wired', 'wifi 5 GHz', 'wifi 2.4 GHz', 'mobile hotspot'] }
    ],
    run: (v) => {
      const down = clamp(nn(v.down, 24), 0.1, 10000);
      const up = clamp(nn(v.up, 5), 0.1, 10000);
      const ping = clamp(nn(v.ping, 38), 1, 2000);
      const jitter = clamp(nn(v.jitter, 12), 0, 500);
      const res = tt(v.res, '1080p');
      const people = clampInt(v.people, 1, 500, 8);
      const cam = tt(v.cam, 'built in').toLowerCase();
      const mic = tt(v.mic, 'headset').toLowerCase();
      const lux = clamp(nn(v.lux, 250), 0, 100000);
      const wired = tt(v.wired, 'wired').toLowerCase();
      const needUp = res === '4K' ? 12 : res === '1080p' ? 3 : 1.5;
      const needDown = needUp * 1.6 + Math.min(6, people * 0.35);
      const netFar = safeDiv(up, needUp);
      const score = [];
      score.push({ k: 'Upload', pts: Math.round(clamp(netFar / 2, 0, 1) * 30), max: 30, note: nf(up, 1) + ' Mbps against ' + nf(needUp, 1) + ' needed' });
      score.push({ k: 'Download', pts: Math.round(clamp(down / needDown, 0, 1) * 15), max: 15, note: nf(down, 1) + ' Mbps against ' + nf(needDown, 1) + ' needed' });
      score.push({ k: 'Latency', pts: ping < 30 ? 15 : ping < 60 ? 12 : ping < 100 ? 8 : ping < 200 ? 3 : 0, max: 15, note: nf(ping, 0) + ' ms' });
      score.push({ k: 'Jitter', pts: jitter < 5 ? 10 : jitter < 15 ? 8 : jitter < 30 ? 4 : 0, max: 10, note: nf(jitter, 0) + ' ms' });
      score.push({ k: 'Camera', pts: cam.indexOf('external') >= 0 ? 10 : cam === 'built in' ? 7 : 0, max: 10, note: cam });
      score.push({ k: 'Microphone', pts: mic.indexOf('headset') >= 0 ? 10 : mic.indexOf('desk') >= 0 ? 8 : mic.indexOf('laptop') >= 0 ? 4 : 0, max: 10, note: mic });
      score.push({ k: 'Lighting', pts: lux >= 400 ? 6 : lux >= 200 ? 4 : lux >= 80 ? 2 : 0, max: 6, note: nf(lux, 0) + ' lux' });
      score.push({ k: 'Connection', pts: wired === 'wired' ? 4 : wired.indexOf('5') >= 0 ? 3 : wired.indexOf('2.4') >= 0 ? 1 : 0, max: 4, note: wired });
      const total = score.reduce((s, x) => s + x.pts, 0);
      const out = [];
      out.push('MEETING READINESS CHECK');
      out.push(rule('='));
      out.push(label('Call', res + ', ' + people + ' people, ' + tt(v.wired, 'wired')));
      out.push(label('Needs about', nf(needUp, 1) + ' Mbps up, ' + nf(needDown, 1) + ' Mbps down'));
      out.push(label('Upload headroom', nf(netFar, 1) + 'x ' + (netFar >= 2 ? '[comfortable]' : netFar >= 1.2 ? '[tight]' : '[not enough]')));
      out.push('');
      score.forEach((s) => out.push('  ' + padR(s.k, 13) + padR(s.pts + '/' + s.max, 8) + padR(s.note, 30) + '#'.repeat(Math.round((s.pts / s.max) * 12))));
      out.push('');
      out.push(label('Score', total + '/100 ' + (total >= 85 ? 'join as planned' : total >= 65 ? 'join with one fix' : total >= 45 ? 'turn the camera off and fix the network' : 'dial in by phone instead')));
      out.push('');
      out.push('FIX FIRST');
      score.filter((s) => s.pts < s.max * 0.8).sort((a, b) => (b.max - b.pts) - (a.max - a.pts)).slice(0, 3).forEach((s, i) => {
        out.push('  ' + (i + 1) + '. ' + s.k + ': ' + (s.k === 'Upload' ? 'close other uploads or move to a wired link' : s.k === 'Latency' ? 'use a wired link, VPNs add 20 to 60 ms' : s.k === 'Lighting' ? 'put a lamp in front of you, not behind' : s.k === 'Microphone' ? 'use a headset, the laptop array picks up the room' : s.k === 'Camera' ? 'a 1080p external camera on a stand beats a built in one' : 'address ' + s.k.toLowerCase()));
      });
      out.push('');
      out.push('LAST FIVE MINUTES');
      out.push('  - Join the lobby early and check your own preview, not just the settings page.');
      out.push('  - Mute until you speak: ' + (mic.indexOf('laptop') >= 0 ? 'a laptop array carries every keystroke.' : 'background noise still reaches the call.'));
      out.push('  - Close anything that uploads: sync clients, backups and photo libraries compete for ' + nf(up, 1) + ' Mbps.');
      out.push('  - Test screen sharing before the call: it takes bandwidth on top of the video.');
      out.push('  - Have a dial-in number ready in case the network collapses.');
      out.push('');
      out.push('NOTES');
      out.push('  - At ' + nf(people, 0) + ' people the call server, not your link, decides the received quality; your upload still matters most.');
      out.push('  - Latency above 150 ms makes people talk over each other; announce when you start speaking.');
      out.push('  - ' + (lux < 200 ? 'At ' + nf(lux, 0) + ' lux the camera will raise gain and your face will look grainy.' : 'Light is adequate for a clean face image.'));
      return out.join('\n');
    }
  });
})();
