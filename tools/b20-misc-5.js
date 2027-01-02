(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------------- shared formatting helpers ---------------- */
  const nf = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const a = Math.abs(r);
    if (a !== 0 && (a >= 1e12 || a < 1e-7)) return r.toExponential(3);
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const grp = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const neg = r < 0;
    const p = Math.abs(r).toFixed(d).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let s = p.join('.');
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return (neg ? '-' : '') + s;
  };
  const money = (x, sym = '$', d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const p = Math.abs(r).toFixed(d).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (r < 0 ? '-' : '') + sym + p.join('.');
  };
  const pct = (x, d = 1) => (Number.isFinite(Number(x)) ? nf(Number(x) * 100, d) + '%' : 'n/a');
  const head = (t) => String(t) + '\n' + '='.repeat(clamp(String(t).length, 12, 64));
  const sub = (t) => String(t) + '\n' + '-'.repeat(clamp(String(t).length, 8, 64));
  const kv = (k, v, w = 34) => {
    const s = String(k);
    return (s.length >= w ? s + ' ' : s.padEnd(w, ' ')) + String(v);
  };
  const pad2 = (n) => String(Math.trunc(Math.abs(Number(n) || 0)) % 100).padStart(2, '0');
  const bar = (f, w = 20) => {
    const x = clamp(Number(f) || 0, 0, 1);
    const n = Math.round(x * w);
    return '[' + '#'.repeat(n) + '.'.repeat(w - n) + ']';
  };
  const tab = (rows, widths) => rows.map((cells) => cells.map((c, i) => {
    const w = Math.abs(widths[i] || 10);
    const s = String(c == null ? '' : c);
    return (widths[i] || 10) < 0 ? s.slice(0, w).padEnd(w, ' ') : s.padStart(w, ' ');
  }).join('  ').replace(/\s+$/, '')).join('\n');
  const clampN = (x, lo, hi, fb) => {
    const n = Number(String(x == null ? '' : x).replace(/[^0-9.eE+-]/g, ''));
    const base = Number.isFinite(n) ? n : (Number.isFinite(fb) ? fb : lo);
    return clamp(base, lo, hi);
  };
  const intN = (x, lo, hi, fb) => Math.round(clampN(x, lo, hi, fb));
  const gcd = (a, b) => {
    let x = Math.abs(Math.round(a)) || 1;
    let y = Math.abs(Math.round(b)) || 1;
    while (y) { const t = x % y; x = y; y = t; }
    return x || 1;
  };
  const D2R = Math.PI / 180;
  const R2D = 180 / Math.PI;
  const hex2rgb = (h) => {
    const s = String(h || '').replace('#', '').trim();
    const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
    if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
  };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((x) => clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0')).join('');
  const lum = (r, g, b) => {
    const f = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const strSeed = (s) => {
    let h = 2166136261;
    const t = String(s == null ? '' : s);
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  const rngOf = (seed) => {
    let a = (typeof seed === 'number' ? seed : strSeed(seed)) >>> 0 || 1;
    return () => {
      a ^= a << 13; a >>>= 0;
      a ^= a >>> 17;
      a ^= a << 5; a >>>= 0;
      return a / 4294967296;
    };
  };
  const shuffled = (arr, rand) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  const pick = (arr, rand) => arr[Math.min(arr.length - 1, Math.floor(rand() * arr.length))];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayNum = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  const fromDayNum = (n) => {
    const dt = new Date(Math.round(n) * 86400000);
    if (!Number.isFinite(dt.getTime())) return { y: 2000, m: 1, d: 1, dow: 'Sat' };
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), dow: DOW[dt.getUTCDay()] };
  };
  const dStr = (x) => {
    let r;
    if (x instanceof Date && Number.isFinite(x.getTime())) {
      r = { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate() };
    } else if (x && typeof x === 'object' && Number.isFinite(Number(x.y)) && Number.isFinite(Number(x.m)) && Number.isFinite(Number(x.d))) {
      r = { y: Number(x.y), m: Number(x.m), d: Number(x.d) };
    } else {
      r = fromDayNum(Number(x));
    }
    return pad2(r.m) + '/' + pad2(r.d) + '/' + r.y;
  };
  const mm2in = (mm) => mm / 25.4;
  const in2mm = (x) => x * 25.4;
  const cm2in = (c) => c / 2.54;
  const in2cm = (x) => x * 2.54;
  const sq = (x) => x * x;
  const uStr = (s) => String(s == null ? '' : s).trim();

  /* shared physics / geometry */
  const havDistKm = (lat1, lon1, lat2, lon2) => {
    const dLat = (lat2 - lat1) * D2R;
    const dLon = (lon2 - lon1) * D2R;
    const a = sq(Math.sin(dLat / 2)) + Math.cos(lat1 * D2R) * Math.cos(lat2 * D2R) * sq(Math.sin(dLon / 2));
    return 6371.0088 * 2 * Math.asin(Math.min(1, Math.sqrt(Math.max(0, a))));
  };
  const bearing = (lat1, lon1, lat2, lon2) => {
    const p1 = lat1 * D2R, p2 = lat2 * D2R, dl = (lon2 - lon1) * D2R;
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) * R2D + 360) % 360;
  };
  const CARD = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const cardOf = (deg) => CARD[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
  const hhmm = (mins) => {
    const m = Math.round(mins);
    const h = Math.floor(m / 60);
    const r = m % 60;
    return (h > 0 ? h + ' h ' : '') + r + ' min';
  };
  const wrapText = (s, width) => {
    const words = String(s || '').split(/\s+/).filter(Boolean);
    const out = [];
    let line = '';
    for (const w of words) {
      if (!line.length) line = w;
      else if ((line + ' ' + w).length <= width) line += ' ' + w;
      else { out.push(line); line = w; }
    }
    if (line.length) out.push(line);
    return out;
  };

  /* ================================================================
     1. Paper Size Reference
     ================================================================ */
  const PAPER = {
    A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297],
    A5: [148, 210], A6: [105, 148], B5: [176, 250], Letter: [215.9, 279.4],
    Legal: [215.9, 355.6], Tabloid: [279.4, 431.8], Executive: [184.15, 266.7],
    'Photo 4x6': [101.6, 152.4], Custom: [0, 0]
  };
  add({
    id: 'paper-size-reference',
    name: 'Paper Size Reference',
    group: 'General Tools',
    desc: 'Compare A-series and US paper formats in mm, inches, points and pixels, with area, weight, aspect ratio and margin working space.',
    fields: [
      { k: 'preset', l: 'Paper format', t: 'select', v: 'A4', opts: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B5', 'Letter', 'Legal', 'Tabloid', 'Executive', 'Photo 4x6', 'Custom'], o: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'B5', 'Letter', 'Legal', 'Tabloid', 'Executive', 'Photo 4x6', 'Custom'] },
      { k: 'w', l: 'Custom width (mm, Custom only)', t: 'number', v: '210' },
      { k: 'h', l: 'Custom height (mm, Custom only)', t: 'number', v: '297' },
      { k: 'dpi', l: 'Target print resolution (dpi)', t: 'number', v: '300' },
      { k: 'gsm', l: 'Paper weight (gsm)', t: 'number', v: '100' }
    ],
    run(v) {
      const key = uStr(v.preset) || 'A4';
      let w, h;
      if (key === 'Custom') {
        w = clampN(v.w, 10, 5000, 210);
        h = clampN(v.h, 10, 5000, 297);
      } else {
        const p = PAPER[key] || PAPER.A4;
        w = p[0]; h = p[1];
      }
      const lo = Math.min(w, h), hi = Math.max(w, h);
      const dpi = clampN(v.dpi, 36, 2400, 300);
      const gsm = clampN(v.gsm, 40, 600, 100);
      const pxW = Math.round(mm2in(lo) * dpi), pxH = Math.round(mm2in(hi) * dpi);
      const areaMm = lo * hi, areaIn = areaMm / 645.16;
      const g = gcd(Math.round(lo * 10), Math.round(hi * 10));
      const ratio = nf(lo / hi, 4);
      const sheetG = areaMm / 1e6 * gsm;
      const out = [];
      out.push(head('SHEET: ' + (key === 'Custom' ? 'CUSTOM' : key.toUpperCase())));
      out.push(kv('Orientation assumed', 'portrait (' + nf(lo, 1) + ' x ' + nf(hi, 1) + ' mm)'));
      out.push(kv('Millimetres', nf(lo, 2) + ' x ' + nf(hi, 2) + ' mm'));
      out.push(kv('Centimetres', nf(lo / 10, 2) + ' x ' + nf(hi / 10, 2) + ' cm'));
      out.push(kv('Inches', nf(mm2in(lo), 3) + ' x ' + nf(mm2in(hi), 3) + ' in'));
      out.push(kv('Points (1 pt = 1/72 in)', nf(mm2in(lo) * 72, 1) + ' x ' + nf(mm2in(hi) * 72, 1) + ' pt'));
      out.push(kv('Picas (1 pc = 12 pt)', nf(mm2in(lo) * 6, 2) + ' x ' + nf(mm2in(hi) * 6, 2) + ' pc'));
      out.push(kv('Pixels at ' + nf(dpi, 0) + ' dpi', pxW + ' x ' + pxH + ' px'));
      out.push(kv('Megapixels at that size', nf(pxW * pxH / 1e6, 2) + ' MP'));
      out.push('');
      out.push(sub('AREA, WEIGHT AND SHAPE'));
      out.push(kv('Area', nf(areaMm, 0) + ' sq mm  |  ' + nf(areaMm / 100, 1) + ' sq cm'));
      out.push(kv('Area in inches', nf(areaIn, 2) + ' sq in  |  ' + nf(areaIn / 144, 4) + ' sq ft'));
      out.push(kv('Aspect ratio (w:h)', (Math.round(lo * 10) / g) + ':' + (Math.round(hi * 10) / g) + '   decimal ' + ratio));
      out.push(kv('Sides ratio', nf(hi / lo, 4) + ' : 1  (' + nf((hi / lo - 1) * 100, 2) + '% longer than wide)'));
      out.push(kv('Single sheet weight at ' + nf(gsm, 0) + ' gsm', nf(sheetG, 2) + ' g  (' + nf(sheetG / 28.3495, 3) + ' oz)'));
      out.push(kv('500-sheet ream weight', nf(sheetG * 500 / 1000, 2) + ' kg  (' + nf(sheetG * 500 / 453.592, 2) + ' lb)'));
      out.push(kv('Sheets per 1 kg', nf(1000 / Math.max(0.001, sheetG), 1)));
      out.push('');
      out.push(sub('PRINTABLE AREA WITH MARGINS (portrait)'));
      [5, 10, 12.7, 20].forEach((m) => {
        const pw = lo - 2 * m, ph = hi - 2 * m;
        out.push(kv('Margin ' + nf(m, 1) + ' mm/side', (pw > 0 && ph > 0 ? nf(pw, 1) + ' x ' + nf(ph, 1) + ' mm = ' + nf(pw * ph / 100, 1) + ' sq cm live area' : 'margins too large for this sheet')));
      });
      out.push('');
      out.push(sub('COMPARISON WITH OTHER FORMATS'));
      const refs = ['A4', 'A3', 'Letter', 'Legal', 'Tabloid'];
      const rows = [['Format', 'mm', 'in', 'Area sq in', 'Vs this sheet']];
      refs.forEach((r) => {
        const p = PAPER[r];
        const a = p[0] * p[1] / 645.16;
        rows.push([r, nf(p[0], 1) + ' x ' + nf(p[1], 1), nf(mm2in(p[0]), 2) + ' x ' + nf(mm2in(p[1]), 2), nf(a, 1), nf(a / areaIn, 2) + 'x']);
      });
      out.push(tab(rows, [-8, -14, -14, 11, 13]));
      out.push('');
      out.push(sub('LAYOUT NOTES'));
      const aSizes = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6'];
      const nearA = aSizes.reduce((best, k) => {
        const p = PAPER[k];
        const d = Math.abs(p[0] * p[1] - areaMm);
        return !best || d < best.d ? { k: k, d: d } : best;
      }, null);
      out.push(kv('Closest ISO A size by area', nearA ? nearA.k + ' (' + nf(areaMm / (PAPER[nearA.k][0] * PAPER[nearA.k][1]), 2) + 'x its area)' : 'A4'));
      const halfArea = areaMm / 2;
      const halfName = aSizes.reduce((best2, k) => {
        const pp = PAPER[k];
        const dd = Math.abs(pp[0] * pp[1] - halfArea);
        return !best2 || dd < best2.d ? { k: k, d: dd } : best2;
      }, null);
      out.push(kv('Half-sheet fold', nf(lo, 1) + ' x ' + nf(hi / 2, 1) + ' mm  (nearest ISO size ' + (halfName ? halfName.k : 'A5') + ')'));
      const triW = Math.min(lo, hi / 3), triH = Math.max(lo, hi / 3);
      const envW = 105.8, envH = 241.3;
      const fits = triW <= envW && triH <= envH;
      out.push(kv('Tri-fold fit (#10 envelope)', nf(triW, 1) + ' x ' + nf(triH, 1) + ' mm panel vs ' + envW + ' x ' + envH + ' mm -> ' + (fits ? 'fits with ' + nf(envW - triW, 1) + ' mm side clearance' : 'does not fit; use a C4/C5 envelope')));
      out.push(kv('Envelope that fits flat', fits ? 'C5 (162 x 229 mm) or #10 tri-fold' : lo <= 210 && hi <= 297 ? 'C4 (229 x 324 mm)' : 'custom, or fold twice'));
      out.push(kv('DPI guidance', 'photo/art ' + Math.round(mm2in(lo) * 300) + ' px wide at 300 dpi; web proof 150 dpi = ' + Math.round(mm2in(lo) * 150) + ' px'));
      out.push('');
      out.push('Units and pixel figures assume the sheet is used in portrait; rotate the numbers for landscape.');
      return out.join('\n');
    }
  });

  /* ================================================================
     2. Parking Ratio Calculator
     ================================================================ */
  add({
    id: 'parking-ratio-calculator',
    name: 'Parking Ratio Calculator',
    group: 'General Tools',
    desc: 'Turn a floor area or dwelling-unit count into a parking demand estimate, with accessible and EV allocations, land take and stall cost.',
    fields: [
      { k: 'basis', l: 'Measure parking against', t: 'select', v: 'Floor area (sq ft)', opts: ['Floor area (sq ft)', 'Dwelling units'], o: ['Floor area (sq ft)', 'Dwelling units'] },
      { k: 'area', l: 'Floor area (sq ft)', t: 'number', v: '50000' },
      { k: 'units', l: 'Dwelling units (unit basis)', t: 'number', v: '120' },
      { k: 'use', l: 'Property use', t: 'select', v: 'Office', opts: ['Office', 'Retail', 'Medical office', 'Restaurant', 'Residential (flats)', 'Industrial / warehouse', 'Hotel', 'Place of worship'], o: ['Office', 'Retail', 'Medical office', 'Restaurant', 'Residential (flats)', 'Industrial / warehouse', 'Hotel', 'Place of worship'] },
      { k: 'ratio', l: 'Planning ratio', t: 'number', v: '3' },
      { k: 'acc', l: 'Accessible share (%)', t: 'number', v: '4' },
      { k: 'ev', l: 'EV-ready share (%)', t: 'number', v: '5' },
      { k: 'stall', l: 'Stall type', t: 'select', v: 'Surface 9 x 18 ft', opts: ['Surface 9 x 18 ft', 'Structured 8.5 x 16 ft', 'Compact 8 x 16 ft'], o: ['Surface 9 x 18 ft', 'Structured 8.5 x 16 ft', 'Compact 8 x 16 ft'] },
      { k: 'cost', l: 'Cost per stall', t: 'number', v: '3500' }
    ],
    run(v) {
      const basis = uStr(v.basis).indexOf('Dwelling') === 0 ? 'units' : 'area';
      const area = clampN(v.area, 0, 5e6, 50000);
      const units = clampN(v.units, 0, 5000, 120);
      const use = uStr(v.use) || 'Office';
      const ratio = clampN(v.ratio, 0, 60, 3);
      const accP = clampN(v.acc, 0, 100, 4);
      const evP = clampN(v.ev, 0, 100, 5);
      const stallType = uStr(v.stall) || 'Surface 9 x 18 ft';
      const costPer = clampN(v.cost, 0, 1e6, 3500);
      const ref = {
        Office: [3.0, 2.5], Retail: [4.0, 3.5], 'Medical office': [5.0, 4.0],
        Restaurant: [10.0, 8.0], 'Residential (flats)': [1.5, 1.25],
        'Industrial / warehouse': [1.0, 0.8], Hotel: [1.0, 1.0], 'Place of worship': [10.0, 8.0]
      };
      const band = ref[use] || [3, 3];
      const base = basis === 'area' ? (area / 1000) * ratio : units * ratio;
      const spaces = Math.ceil(base - 1e-9);
      const accessible = Math.max(1, Math.ceil(spaces * accP / 100 - 1e-9));
      const ev = Math.min(spaces - accessible > 0 ? spaces : spaces, Math.ceil(spaces * evP / 100 - 1e-9));
      const landPerStall = stallType.indexOf('Surface') === 0 ? 330 : stallType.indexOf('Structured') === 0 ? 300 : 270;
      const landSqFt = spaces * landPerStall;
      const out = [];
      out.push(head('PARKING DEMAND ESTIMATE'));
      out.push(kv('Property use', use));
      out.push(kv('Basis', basis === 'area' ? 'Floor area: ' + grp(area, 0) + ' sq ft' : 'Dwelling units: ' + grp(units, 0)));
      out.push(kv('Ratio used', basis === 'area' ? nf(ratio, 2) + ' spaces per 1,000 sq ft' : nf(ratio, 2) + ' spaces per unit'));
      out.push(kv('Reference band for this use', nf(Math.min(band[0], band[1]), 1) + ' - ' + nf(Math.max(band[0], band[1]), 1) + ' / 1,000 sq ft (typical planning practice)'));
      out.push(kv('Unrounded demand', nf(base, 2) + ' spaces'));
      out.push(kv('Rounded requirement', spaces + ' spaces'));
      out.push('');
      out.push(sub('MIX OF SPACES'));
      out.push(kv('Total spaces', spaces));
      out.push(kv('Accessible at ' + nf(accP, 1) + '%', accessible + ' stalls (minimum 1 enforced)'));
      out.push(kv('EV-ready at ' + nf(evP, 1) + '%', ev + ' stalls (conduit + 7 kW charger ready)'));
      out.push(kv('Standard spaces left', Math.max(0, spaces - accessible - ev) + ' stalls'));
      out.push(kv('Motorcycle / bicycle tip', Math.max(2, Math.round(spaces * 0.15)) + ' bike stands + ' + Math.max(1, Math.round(spaces * 0.04)) + ' motorcycle bays'));
      out.push('');
      out.push(sub('LAND AND COST'));
      out.push(kv('Stall + aisle allowance', landPerStall + ' sq ft per space (' + stallType + ')'));
      out.push(kv('Total land for parking', grp(landSqFt, 0) + ' sq ft  =  ' + nf(landSqFt / 43560, 3) + ' acres'));
      out.push(kv('Land per space', nf(landPerStall / 43560, 5) + ' acres'));
      out.push(kv('Construction / surfacing cost', money(spaces * costPer, '$', 0) + ' at ' + money(costPer, '$', 0) + ' each'));
      out.push(kv('Cost per space per year', money(costPer / 25, '$', 0) + ' (25-year straight-line)'));
      out.push('');
      out.push(sub('SENSITIVITY'));
      const rows = [['Ratio', 'Spaces', 'Accessible', 'EV', 'Land acres', 'Build cost']];
      [-0.5, -0.25, 0, 0.25, 0.5].forEach((d) => {
        const r = Math.max(0.1, ratio + d * (basis === 'area' ? 1 : 0.25));
        const b2 = basis === 'area' ? (area / 1000) * r : units * r;
        const s2 = Math.ceil(b2 - 1e-9);
        const a2 = Math.max(1, Math.ceil(s2 * accP / 100 - 1e-9));
        const e2 = Math.ceil(s2 * evP / 100 - 1e-9);
        rows.push([nf(r, 2), String(s2), String(a2), String(e2), nf(s2 * landPerStall / 43560, 2), money(s2 * costPer, '$', 0)]);
      });
      out.push(tab(rows, [8, 9, 12, 7, 12, 13]));
      out.push('');
      out.push(sub('PLANNING CHECKS'));
      out.push('1. Confirm the local by-law ratio: many Indian and US municipalities set a maximum as well as a minimum, and some now cap parking to promote transit use.');
      out.push('2. Keep accessible stalls on the shortest accessible route, 2.4 m wide with a 1.2 m access aisle.');
      out.push('3. Size the drive aisle at 24 ft for 90-degree stalls, 12-15 ft for one-way 45-degree layout.');
      out.push('4. Add 5-10% overflow bays for events if the use has seasonal peaks (worship, retail).');
      out.push('5. EV load is a grid question: ' + ev + ' chargers at 7 kW needs about ' + nf(ev * 7, 0) + ' kW of connected load before diversity factors.');
      out.push('');
      out.push('Model assumes parking is the only use of the land shown; ramps, landscape buffers and stormwater areas are extra.');
      return out.join('\n');
    }
  });

  /* ================================================================
     3. Penny Drop Impact Calculator
     ================================================================ */
  add({
    id: 'penny-drop-impact-calculator',
    name: 'Penny Drop Impact Calculator',
    group: 'General Tools',
    desc: 'Compute drop speed, terminal velocity, impact energy and stopping force for a falling penny, with and without air drag.',
    fields: [
      { k: 'height', l: 'Drop height', t: 'number', v: '381' },
      { k: 'unit', l: 'Height unit', t: 'select', v: 'metres', opts: ['metres', 'feet'], o: ['metres', 'feet'] },
      { k: 'mass', l: 'Coin mass (g)', t: 'number', v: '2.5' },
      { k: 'diam', l: 'Coin diameter (mm)', t: 'number', v: '19.05' },
      { k: 'cd', l: 'Drag coefficient (flat face)', t: 'number', v: '1.17' },
      { k: 'stop', l: 'Impact stopping distance (mm)', t: 'number', v: '0.5' },
      { k: 'rho', l: 'Air density (kg/m3)', t: 'number', v: '1.225' }
    ],
    run(v) {
      const unit = uStr(v.unit) === 'feet' ? 'ft' : 'm';
      const hIn = clampN(v.height, 0.01, 10000, 381);
      const h = unit === 'ft' ? hIn * 0.3048 : hIn;
      const mass = clampN(v.mass, 0.1, 100, 2.5) / 1000;
      const d = clampN(v.diam, 1, 200, 19.05) / 1000;
      const Cd = clampN(v.cd, 0.1, 3, 1.17);
      const s = clampN(v.stop, 0.01, 100, 0.5) / 1000;
      const rho = clampN(v.rho, 0.3, 1.6, 1.225);
      const g = 9.80665;
      const A = Math.PI * sq(d / 2);
      const k = rho * Cd * A / (2 * mass);
      const vt = Math.sqrt(g / k);
      const vVac = Math.sqrt(2 * g * h);
      const tVac = vVac / g;
      const lncosh = (z) => Math.abs(z) + Math.log1p(Math.exp(-2 * Math.abs(z))) - Math.LN2;
      const dist = (t) => (sq(vt) / g) * lncosh(g * t / vt);
      let lo = 0, hi = Math.max(1, h / vt * 4 + 2);
      for (let i = 0; i < 90; i++) {
        const mid = (lo + hi) / 2;
        if (dist(mid) < h) lo = mid; else hi = mid;
      }
      const tDrag = (lo + hi) / 2;
      const vDrag = vt * Math.tanh(g * tDrag / vt);
      const jVac = 0.5 * mass * sq(vVac);
      const jDrag = 0.5 * mass * sq(vDrag);
      const fDrag = jDrag / s;
      const fVac = jVac / s;
      const gForce = fDrag / (mass * g);
      const decel = fDrag / mass;
      const out = [];
      out.push(head('PENNY DROP RESULT'));
      out.push(kv('Drop height', nf(hIn, 2) + ' ' + unit + '  (' + nf(h, 2) + ' m)'));
      out.push(kv('Coin', nf(mass * 1000, 2) + ' g, ' + nf(d * 1000, 2) + ' mm across, frontal area ' + nf(A * 1e4, 3) + ' sq cm'));
      out.push(kv('Terminal velocity (flat face)', nf(vt, 3) + ' m/s  =  ' + nf(vt * 3.6, 2) + ' km/h  =  ' + nf(vt * 2.23694, 2) + ' mph'));
      out.push('');
      out.push(sub('SPEED AND ENERGY AT IMPACT'));
      out.push(tab([
        ['Quantity', 'Vacuum', 'With air drag'],
        ['Fall time', nf(tVac, 3) + ' s', nf(tDrag, 3) + ' s'],
        ['Impact speed', nf(vVac, 3) + ' m/s', nf(vDrag, 3) + ' m/s'],
        ['Speed in km/h', nf(vVac * 3.6, 2), nf(vDrag * 3.6, 2)],
        ['Kinetic energy', nf(jVac, 4) + ' J', nf(jDrag, 4) + ' J'],
        ['Momentum', nf(mass * vVac, 5) + ' kg m/s', nf(mass * vDrag, 5) + ' kg m/s'],
        ['Stopping force over ' + nf(s * 1000, 2) + ' mm', nf(fVac, 2) + ' N', nf(fDrag, 2) + ' N'],
        ['Peak deceleration', nf(fVac / mass / g, 1) + ' g', nf(fDrag / mass / g, 1) + ' g'],
        ['Avg pressure on a fingertip', nf(fDrag / 1e-4 / 1000, 1) + ' kPa', 'same order as a firm tap']
      ], [-30, 16, 16]));
      out.push('');
      out.push(sub('WHAT THAT ACTUALLY FEELS LIKE'));
      const refs = [['Mosquito at 1 m/s', 1e-6], ['Raindrop (0.03 g, 9 m/s)', 1.2e-3], ['Ping-pong ball at terminal speed', 4e-3], ['This penny', jDrag], ['Apple dropped 1 m', 0.98], ['Boxer punch', 100], ['.22 LR bullet', 180]];
      refs.forEach((r) => {
        out.push(kv(r[0], nf(r[1], 4) + ' J  (' + nf(jDrag / Math.max(1e-12, r[1]), 2) + 'x this penny)'));
      });
      const hurtFree = jDrag < 0.5;
      out.push('');
      out.push(sub('MYTH CHECK'));
      out.push(kv('Verdict', hurtFree ? 'Not lethal - the drop cannot build enough energy' : 'Enough energy to hurt, but still not a penetrating projectile'));
      out.push(kv('Drag dominated?', h > 4 ? 'Yes. Above ~4 m the coin is already near terminal speed, so extra height adds almost no energy' : 'No. At this height the drop is still mostly free fall'));
      out.push(kv('Energy ceiling', 'No drop of this coin can exceed ' + nf(0.5 * mass * sq(vt), 4) + ' J while falling flat'));
      out.push(kv('Empire State (381 m)', nf(vt, 1) + ' m/s, ' + nf(0.5 * mass * sq(vt), 3) + ' J: about the energy of a dropped TV remote, delivered over a much smaller contact patch'));
      out.push(kv('Edge-on spin', 'Unstable: a spinning disc precesses and flattens out; it cannot keep an edge-first descent, so the flat-face drag model is the realistic one'));
      out.push('');
      out.push(sub('SENSITIVITY TO HEIGHT'));
      const rows = [['Height', 'Vacuum speed', 'Drag speed', 'Impact energy', 'Time']];
      [1, 5, 10, 30, 100, 381, 828].forEach((hh) => {
        const vv = Math.sqrt(2 * g * hh);
        let a = 0, b = Math.max(1, hh / vt * 4 + 2);
        for (let i = 0; i < 70; i++) { const m2 = (a + b) / 2; if (dist(m2) < hh) a = m2; else b = m2; }
        const td = (a + b) / 2, vd = vt * Math.tanh(g * td / vt);
        rows.push([nf(hh, 0) + ' m', nf(vv, 1) + ' m/s', nf(vd, 2) + ' m/s', nf(0.5 * mass * sq(vd), 4) + ' J', nf(td, 2) + ' s']);
      });
      out.push(tab(rows, [9, 13, 11, 14, 8]));
      out.push('');
      out.push('Model notes: flat circular disc with Cd ' + nf(Cd, 2) + ' and ' + nf(rho, 3) + ' kg/m3 air; impact modelled as uniform deceleration over ' + nf(s * 1000, 2) + ' mm of skin/clothing give. Real impacts spike higher over a shorter distance and lower over a longer one.');
      return out.join('\n');
    }
  });

  /* ================================================================
     4. Pizza Party Planner
     ================================================================ */
  add({
    id: 'pizza-party-planner',
    name: 'Pizza Party Planner',
    group: 'General Tools',
    desc: 'Size a pizza order from guest count, appetite, pie size and vegetarian share, with slice budget, cost and leftover forecast.',
    fields: [
      { k: 'adults', l: 'Adults', t: 'number', v: '12' },
      { k: 'kids', l: 'Children', t: 'number', v: '6' },
      { k: 'appetite', l: 'Appetite', t: 'select', v: 'Regular', opts: ['Light', 'Regular', 'Hearty'], o: ['Light', 'Regular', 'Hearty'] },
      { k: 'size', l: 'Pizza size', t: 'select', v: 'Large 14 inch', opts: ['Small 10 inch', 'Medium 12 inch', 'Large 14 inch', 'Extra large 16 inch', 'Party 18 inch'], o: ['Small 10 inch', 'Medium 12 inch', 'Large 14 inch', 'Extra large 16 inch', 'Party 18 inch'] },
      { k: 'crust', l: 'Crust', t: 'select', v: 'Regular hand-tossed', opts: ['Thin crust', 'Regular hand-tossed', 'Thick pan'], o: ['Thin crust', 'Regular hand-tossed', 'Thick pan'] },
      { k: 'veg', l: 'Vegetarian share (%)', t: 'number', v: '40' },
      { k: 'price', l: 'Price per pizza', t: 'number', v: '14' },
      { k: 'sides', l: 'Side dishes per 6 guests', t: 'number', v: '1' }
    ],
    run(v) {
      const adults = intN(v.adults, 0, 5000, 12);
      const kids = intN(v.kids, 0, 5000, 6);
      const appetite = uStr(v.appetite) || 'Regular';
      const sizeStr = uStr(v.size) || 'Large 14 inch';
      const crust = uStr(v.crust) || 'Regular hand-tossed';
      const vegP = clampN(v.veg, 0, 100, 40);
      const price = clampN(v.price, 0, 500, 14);
      const sidesPer = clampN(v.sides, 0, 10, 1);
      const sizeMap = { 'Small 10 inch': [10, 6], 'Medium 12 inch': [12, 8], 'Large 14 inch': [14, 8], 'Extra large 16 inch': [16, 10], 'Party 18 inch': [18, 12] };
      const sz = sizeMap[sizeStr] || [14, 8];
      const dia = sz[0], slicesPer = sz[1];
      const appMul = appetite === 'Light' ? 0.7 : appetite === 'Hearty' ? 1.35 : 1;
      const crustMul = crust === 'Thin crust' ? 1.12 : crust === 'Thick pan' ? 0.9 : 1;
      const slicesPerAdult = 3 * appMul * crustMul;
      const slicesPerKid = 2 * appMul * crustMul;
      const totalSlices = adults * slicesPerAdult + kids * slicesPerKid;
      const pizzas = Math.max(1, Math.ceil(totalSlices / (slicesPer - 0.35)));
      const servedSlices = pizzas * slicesPer;
      const vegSlices = Math.round(servedSlices * vegP / 100);
      const nonVegSlices = servedSlices - vegSlices;
      const vegPizzas = Math.max(1, Math.ceil(vegSlices / slicesPer));
      const nonVegPizzas = Math.max(1, Math.ceil(nonVegSlices / slicesPer));
      const pizzaDia = dia;
      const areaSqIn = Math.PI * sq(pizzaDia / 2);
      const guests = adults + kids;
      const out = [];
      out.push(head('PIZZA ORDER PLAN'));
      out.push(kv('Guests', guests + ' (' + adults + ' adults, ' + kids + ' children)'));
      out.push(kv('Appetite / crust', appetite + ' appetite, ' + crust.toLowerCase()));
      out.push(kv('Slices per adult / child', nf(slicesPerAdult, 2) + ' / ' + nf(slicesPerKid, 2)));
      out.push(kv('Slice demand', nf(totalSlices, 1) + ' slices'));
      out.push('');
      out.push(sub('ORDER'));
      out.push(kv(dia + '-inch pizzas', pizzas + ' pizzas = ' + servedSlices + ' slices'));
      out.push(kv('Vegetarian pizzas', vegPizzas + ' (' + vegSlices + ' veg slices, ' + nf(vegP, 0) + '% of the order)'));
      out.push(kv('Non-vegetarian pizzas', nonVegPizzas + ' (' + nonVegSlices + ' slices)'));
      out.push(kv('Check on the totals', (vegPizzas + nonVegPizzas) + ' vs ' + pizzas + ' planned; order ' + Math.max(pizzas, vegPizzas + nonVegPizzas) + ' to keep both kinds on the table'));
      out.push(kv('Slices per guest', nf(servedSlices / Math.max(1, guests), 2)));
      out.push(kv('Pizza area per guest', nf(pizzas * areaSqIn / Math.max(1, guests), 1) + ' sq in'));
      out.push('');
      out.push(sub('SIZE COMPARISON'));
      const rows = [['Size', 'Slices', 'Area sq in', 'Pizzas for this demand', 'Cost at this price']];
      Object.keys(sizeMap).forEach((k) => {
        const m = sizeMap[k];
        const a = Math.PI * sq(m[0] / 2);
        const need = Math.max(1, Math.ceil(totalSlices / (m[1] - 0.35)));
        rows.push([k, String(m[1]), nf(a, 0), String(need), money(need * price * (a / areaSqIn), '$', 2)]);
      });
      out.push(tab(rows, [-20, 7, 10, 24, 19]));
      out.push('');
      out.push(sub('EXTRAS AND COST'));
      const sideCount = Math.max(0, Math.ceil(guests / 6 * sidesPer));
      const drinks = Math.ceil(guests * 1.5);
      const mains = Math.max(pizzas, vegPizzas + nonVegPizzas);
      const foodCost = mains * price;
      out.push(kv('Side dishes', sideCount + ' (garlic bread, wings, salad)'));
      out.push(kv('Drinks', drinks + ' servings (2 L bottles: ' + Math.ceil(drinks / 5) + ')'));
      out.push(kv('Pizza cost', money(foodCost, '$', 2)));
      out.push(kv('Sides at 35% of pizza cost', money(foodCost * 0.35, '$', 2)));
      out.push(kv('Total food estimate', money(foodCost * 1.35, '$', 2) + '  (' + money(foodCost * 1.35 / Math.max(1, guests), '$', 2) + ' per guest)'));
      out.push(kv('Leftover forecast', Math.max(0, servedSlices - Math.round(totalSlices)) + ' slices (' + nf(Math.max(0, servedSlices - totalSlices) / Math.max(1, servedSlices) * 100, 0) + '%)'));
      out.push('');
      out.push(sub('TIMING'));
      out.push(kv('Order window', 'Place the order 45-60 min before guests arrive; large orders 90 min'));
      out.push(kv('Serve order', 'Veg first, then non-veg; 2 slices per person on the first pass keeps the table balanced'));
      out.push(kv('Keep warm', 'Hold at 65 C / 150 F; pizza past 2 hours at room temperature should be discarded'));
      out.push('');
      out.push('Assumes a meal-sized portion with sides. For a late-evening snack crowd, drop the appetite setting to Light.');
      return out.join('\n');
    }
  });

  /* ================================================================
     5. Plant Spacing Calculator
     ================================================================ */
  add({
    id: 'plant-spacing-calculator',
    name: 'Plant Spacing Calculator',
    group: 'General Tools',
    desc: 'Count plants for a bed in square, triangular or row layout, with density, spacing comparison and seedling cost.',
    fields: [
      { k: 'len', l: 'Bed length', t: 'number', v: '4' },
      { k: 'wid', l: 'Bed width', t: 'number', v: '2' },
      { k: 'beds', l: 'Number of beds', t: 'number', v: '1' },
      { k: 'unit', l: 'Units', t: 'select', v: 'feet / inches', opts: ['feet / inches', 'metres / cm'], o: ['feet / inches', 'metres / cm'] },
      { k: 'space', l: 'Plant spacing', t: 'number', v: '12' },
      { k: 'layout', l: 'Layout', t: 'select', v: 'Square grid', opts: ['Square grid', 'Triangular (offset)', 'Wide rows'], o: ['Square grid', 'Triangular (offset)', 'Wide rows'] },
      { k: 'price', l: 'Cost per seedling', t: 'number', v: '3' }
    ],
    run(v) {
      const imperial = uStr(v.unit).indexOf('feet') === 0;
      const L0 = clampN(v.len, 0.2, 500, 4);
      const W0 = clampN(v.wid, 0.2, 500, 2);
      const beds = intN(v.beds, 1, 200, 1);
      const s0 = clampN(v.space, 0.5, 500, 12);
      const layout = uStr(v.layout) || 'Square grid';
      const price = clampN(v.price, 0, 1000, 3);
      const L = imperial ? L0 * 0.3048 : L0;
      const W = imperial ? W0 * 0.3048 : W0;
      const s = imperial ? s0 * 0.0254 : s0 / 100;
      const unitLen = imperial ? 'ft' : 'm';
      const unitSp = imperial ? 'in' : 'cm';
      const cols = Math.max(1, Math.floor(L / s));
      const rowsSq = Math.max(1, Math.floor(W / s));
      const perBedSq = cols * rowsSq;
      const triRowGap = s * Math.sqrt(3) / 2;
      const rowsTri = Math.max(1, Math.floor(W / triRowGap) + 1);
      let perBedTri = 0;
      for (let r = 0; r < rowsTri; r++) {
        perBedTri += r % 2 === 1 ? Math.max(1, Math.floor((L - s / 2) / s) + 1) : Math.max(1, Math.floor(L / s));
      }
      const rowGap = s * 1.5;
      const rowsWide = Math.max(1, Math.floor(W / rowGap));
      const perBedWide = rowsWide * Math.max(1, Math.floor(L / (s * 0.6)));
      const perBed = layout === 'Triangular (offset)' ? perBedTri : layout === 'Wide rows' ? perBedWide : perBedSq;
      const total = perBed * beds;
      const areaSqM = L * W * beds;
      const areaSqFt = areaSqM / 0.092903;
      const out = [];
      out.push(head('PLANTING DENSITY'));
      out.push(kv('Bed', nf(L0, 2) + ' x ' + nf(W0, 2) + ' ' + unitLen + '  (' + nf(areaSqM / beds, 2) + ' sq m each)'));
      out.push(kv('Beds', String(beds) + ' bed(s), ' + nf(areaSqM, 2) + ' sq m  =  ' + nf(areaSqFt, 0) + ' sq ft total'));
      out.push(kv('Spacing', nf(s0, 2) + ' ' + unitSp + ' on centre  =  ' + nf(s * 100, 1) + ' cm'));
      out.push(kv('Layout', layout));
      out.push('');
      out.push(sub('PLANT COUNT'));
      out.push(kv('Plants per bed', String(perBed)));
      out.push(kv('Total plants', String(total)));
      out.push(kv('Density', nf(total / Math.max(0.01, areaSqM), 2) + ' plants per sq m  |  ' + nf(total / Math.max(0.01, areaSqFt), 3) + ' per sq ft'));
      out.push(kv('In-row positions', String(cols) + ' per row'));
      out.push(kv('Row count', layout === 'Triangular (offset)' ? rowsTri + ' (row gap ' + nf(triRowGap * (imperial ? 39.3701 : 100), 1) + ' ' + unitSp + ')' : layout === 'Wide rows' ? rowsWide + ' (row gap ' + nf(rowGap * (imperial ? 39.3701 : 100), 1) + ' ' + unitSp + ')' : rowsSq + ' (row gap ' + nf(s0, 1) + ' ' + unitSp + ')'));
      out.push(kv('Seedlings to buy/raise', String(Math.ceil(total * 1.1)) + ' (+10% for gaps and failures)'));
      out.push(kv('Plant cost', money(Math.ceil(total * 1.1) * price, '$', 2)));
      out.push('');
      out.push(sub('LAYOUT SKETCH (1 dot = 1 plant)'));
      const skW = Math.min(40, Math.max(4, Math.round(L / s) + 1));
      const skH = Math.min(12, Math.max(2, layout === 'Triangular (offset)' ? rowsTri : layout === 'Wide rows' ? rowsWide : rowsSq));
      for (let r = 0; r < skH; r++) {
        let line = '';
        const offset = layout === 'Triangular (offset)' && r % 2 === 1;
        for (let c = 0; c < skW; c++) {
          const fill = layout === 'Triangular (offset)' ? (offset ? (c % 2 === 0 ? 'o ' : '. ') : (c % 2 === 1 ? 'o ' : '. ')) : 'o ';
          line += fill;
        }
        out.push('  ' + line.replace(/\s+$/, ''));
      }
      out.push('  ' + '-'.repeat(skW * 2) + '  bed edge ' + nf(L0, 2) + ' ' + unitLen);
      out.push('');
      out.push(sub('HOW SPACING CHANGES THE COUNT (per bed, ' + layout.toLowerCase() + ')'));
      const rows2 = [['Spacing', 'Plants/row', 'Rows', 'Plants', 'Density / sq m']];
      [0.5, 0.75, 1, 1.5, 2].map((m) => s * m).forEach((sp) => {
        const c2 = Math.max(1, Math.floor(L / sp));
        const r2 = layout === 'Wide rows' ? Math.max(1, Math.floor(W / (sp * 1.5))) : Math.max(1, Math.floor(W / sp));
        const p2 = layout === 'Wide rows' ? c2 * r2 * 1.6 : layout === 'Triangular (offset)' ? Math.round(c2 * r2 * 1.15) : c2 * r2;
        rows2.push([nf(sp * (imperial ? 39.3701 : 100), 1) + ' ' + unitSp, String(c2), String(r2), String(Math.round(p2)), nf(p2 / Math.max(0.01, L * W), 2)]);
      });
      out.push(tab(rows2, [10, 11, 7, 9, 14]));
      out.push('');
      out.push(sub('NOTES'));
      out.push('- Triangular spacing fits about 15% more plants than a square grid at the same on-centre distance, at the cost of harder weeding.');
      out.push('- Counts are floor-based, so a bed narrower than one spacing still returns 1 row rather than zero.');
      out.push('- Keep 30-45 cm between rows for crops you will harvest by walking between (tomato, brinjal, okra).');
      out.push('- Leave a 20-30 cm unplanted edge on raised beds; roots dry out and bolt faster at the rim.');
      return out.join('\n');
    }
  });

  /* ================================================================
     6. Planting Calendar
     ================================================================ */
  const CROPS = {
    tomato: { n: 'Tomato', indoor: 7, direct: null, out: 2, dtm: 78, win: 60 },
    pepper: { n: 'Pepper / chilli', indoor: 9, direct: null, out: 2, dtm: 80, win: 60 },
    eggplant: { n: 'Eggplant / brinjal', indoor: 9, direct: null, out: 2, dtm: 85, win: 55 },
    basil: { n: 'Basil', indoor: 6, direct: 1, out: 2, dtm: 60, win: 50 },
    lettuce: { n: 'Lettuce', indoor: 5, direct: -4, out: -1, dtm: 50, win: 35 },
    spinach: { n: 'Spinach', indoor: null, direct: -5, out: null, dtm: 45, win: 30 },
    kale: { n: 'Kale', indoor: 6, direct: -4, out: -2, dtm: 60, win: 70 },
    broccoli: { n: 'Broccoli', indoor: 6, direct: null, out: -2, dtm: 70, win: 30 },
    carrot: { n: 'Carrot', indoor: null, direct: -3, out: null, dtm: 72, win: 40 },
    radish: { n: 'Radish', indoor: null, direct: -4, out: null, dtm: 28, win: 20 },
    beet: { n: 'Beetroot', indoor: null, direct: -2, out: null, dtm: 58, win: 35 },
    pea: { n: 'Peas', indoor: null, direct: -5, out: null, dtm: 65, win: 30 },
    bean: { n: 'Beans', indoor: null, direct: 1, out: null, dtm: 55, win: 40 },
    cucumber: { n: 'Cucumber', indoor: 3, direct: 1, out: 1, dtm: 55, win: 45 },
    squash: { n: 'Squash / pumpkin', indoor: 3, direct: 1, out: 1, dtm: 58, win: 55 },
    zucchini: { n: 'Zucchini', indoor: 3, direct: 1, out: 1, dtm: 50, win: 45 },
    corn: { n: 'Sweet corn', indoor: null, direct: 1, out: null, dtm: 80, win: 25 },
    potato: { n: 'Potato', indoor: null, direct: -2, out: null, dtm: 90, win: 40 },
    onion: { n: 'Onion', indoor: 10, direct: -4, out: -4, dtm: 100, win: 30 },
    garlic: { n: 'Garlic', indoor: null, direct: -150, out: null, dtm: 240, win: 30 },
    sunflower: { n: 'Sunflower', indoor: null, direct: 1, out: null, dtm: 80, win: 30 },
    marigold: { n: 'Marigold', indoor: 6, direct: 1, out: 1, dtm: 60, win: 60 },
    okra: { n: 'Okra', indoor: 4, direct: 2, out: 3, dtm: 55, win: 60 },
    cilantro: { n: 'Coriander', indoor: null, direct: -2, out: null, dtm: 50, win: 25 }
  };
  const parseMD = (s, fb) => {
    const t = uStr(s).replace(/[^0-9\/\-.]/g, '');
    const m = t.match(/^(\d{1,2})[\/\-](\d{1,2})$/);
    if (!m) return fb;
    const mm = clamp(Math.round(Number(m[1])), 1, 12);
    const dd = clamp(Math.round(Number(m[2])), 1, 28);
    return [mm, dd];
  };
  add({
    id: 'planting-calendar',
    name: 'Planting Calendar',
    group: 'General Tools',
    desc: 'Build a frost-date planting calendar: indoor seed starts, transplant dates, direct sowing and harvest windows for each crop you grow.',
    fields: [
      { k: 'year', l: 'Growing year', t: 'number', v: '2027' },
      { k: 'last', l: 'Last spring frost (MM-DD)', t: 'text', v: '03-15' },
      { k: 'first', l: 'First autumn frost (MM-DD)', t: 'text', v: '11-15' },
      { k: 'crops', l: 'Crops you want to grow', t: 'textarea', v: 'Tomato, Pepper, Lettuce, Carrot, Basil, Beans, Cucumber' },
      { k: 'zone', l: 'Frost-free season preset', t: 'select', v: 'Use my frost dates', opts: ['Use my frost dates', 'Short (90 days)', 'Average (150 days)', 'Long (210 days)'], o: ['Use my frost dates', 'Short (90 days)', 'Average (150 days)', 'Long (210 days)'] }
    ],
    run(v) {
      const year = intN(v.year, 1900, 2200, 2027);
      const preset = uStr(v.zone) || 'Use my frost dates';
      let lf = parseMD(v.last, [3, 15]);
      let ff = parseMD(v.first, [11, 15]);
      if (preset.indexOf('Short') === 0) { lf = [5, 15]; ff = [9, 10]; }
      else if (preset.indexOf('Average') === 0) { lf = [4, 20]; ff = [10, 10]; }
      else if (preset.indexOf('Long') === 0) { lf = [3, 10]; ff = [11, 20]; }
      const lfd = dayNum(year, lf[0], lf[1]);
      const ffd = dayNum(year, ff[0], ff[1]);
      const season = ffd - lfd;
      const wanted = itemsList(v.crops);
      const list = wanted.length ? wanted : ['Tomato', 'Lettuce'];
      const rows = [];
      const unknown = [];
      list.forEach((raw) => {
        const key = raw.toLowerCase().replace(/[^a-z]/g, '');
        let rec = CROPS[key];
        if (!rec) {
          const hit = Object.keys(CROPS).find((k) => k.indexOf(key) === 0 || key.indexOf(k) === 0);
          rec = hit ? CROPS[hit] : null;
        }
        if (!rec) { unknown.push(raw); rec = { n: raw, indoor: 6, direct: 1, out: 2, dtm: 70, win: 45 }; }
        const name = String(raw).slice(0, 22);
        const indoorStart = rec.indoor === null ? null : lfd - rec.indoor * 7;
        const sowOut = rec.direct === null ? null : lfd + rec.direct * 7;
        const transplant = rec.out === null ? null : lfd + rec.out * 7;
        const harvestStart = (transplant !== null ? transplant : sowOut) + rec.dtm;
        const harvestEnd = Math.min(harvestStart + rec.win, ffd + 7);
        rows.push({ name: name, rec: rec, indoorStart: indoorStart, sowOut: sowOut, transplant: transplant, hs: harvestStart, he: harvestEnd });
      });
      rows.sort((a, b) => {
        const av = a.indoorStart !== null ? a.indoorStart : (a.sowOut !== null ? a.sowOut : 0);
        const bv = b.indoorStart !== null ? b.indoorStart : (b.sowOut !== null ? b.sowOut : 0);
        return av - bv;
      });
      const out = [];
      out.push(head('PLANTING CALENDAR ' + year));
      out.push(kv('Frost dates used', 'Last spring frost ' + dStr(new Date(Date.UTC(year, lf[0] - 1, lf[1]))) + ', first autumn frost ' + dStr(new Date(Date.UTC(year, ff[0] - 1, ff[1])))));
      out.push(kv('Frost-free season', season + ' days (' + nf(season / 7, 1) + ' weeks)'));
      out.push(kv('Preset', preset));
      out.push('');
      out.push(sub('CROP SCHEDULE'));
      const table = [['Crop', 'Start indoors', 'Transplant', 'Direct sow', 'Harvest window']];
      rows.forEach((r) => {
        table.push([
          r.name,
          r.indoorStart === null ? '-' : dStr(r.indoorStart),
          r.transplant === null ? '-' : dStr(r.transplant),
          r.sowOut === null ? '-' : dStr(r.sowOut),
          dStr(r.hs) + ' to ' + dStr(r.he)
        ]);
      });
      out.push(tab(table, [-22, -14, -12, -12, -25]));
      out.push('');
      out.push(sub('MONTH BY MONTH'));
      const byMonth = {};
      rows.forEach((r) => {
        const note = [];
        if (r.indoorStart !== null) note.push('start ' + r.name + ' indoors');
        if (r.sowOut !== null) note.push('sow ' + r.name + ' outside');
        if (r.transplant !== null) note.push('set out ' + r.name);
        if (r.hs >= lfd && r.hs <= ffd + 7) note.push('first ' + r.name + ' harvest');
        const seen = {};
        note.forEach((t) => {
          const first = r.indoorStart !== null ? r.indoorStart : r.sowOut;
          const target = t.indexOf('harvest') >= 0 ? r.hs : t.indexOf('set out') >= 0 ? r.transplant : t.indexOf('start') >= 0 ? r.indoorStart : r.sowOut;
          if (target == null) return;
          const d = fromDayNum(target);
          const key = d.y + '-' + pad2(d.m);
          if (seen[key]) return;
          seen[key] = true;
          if (!byMonth[key]) byMonth[key] = [];
          byMonth[key].push(d.d + ' ' + MON[d.m - 1] + ': ' + t);
        });
      });
      Object.keys(byMonth).sort().forEach((k) => {
        const [yy, mm] = k.split('-');
        const d2 = new Date(Date.UTC(Number(yy), Number(mm) - 1, 1));
        out.push(sub(MON[d2.getUTCMonth()] + ' ' + yy));
        byMonth[k].sort((a, b) => parseInt(a, 10) - parseInt(b, 10)).forEach((line) => out.push('  - ' + line));
      });
      out.push('');
      out.push(sub('SEED COUNTS AND SPACING'));
      const t2 = [['Crop', 'Days to maturity', 'Indoor lead time', 'Space in row']];
      rows.forEach((r) => {
        t2.push([r.name, String(r.rec.dtm), r.rec.indoor === null ? 'direct sow' : r.rec.indoor * 7 + ' days', r.rec.dtm > 80 ? '45-60 cm' : r.rec.dtm > 55 ? '30-45 cm' : '10-20 cm']);
      });
      out.push(tab(t2, [-22, 17, 17, 12]));
      out.push('');
      out.push(sub('NOTES'));
      out.push('- Frost dates are probabilities, not promises: keep row cover or fleece ready for the two weeks after the last frost date.');
      out.push('- Harden off transplants over 5-7 days before setting them out (2 hours of sun on day one, +1 hour per day).');
      out.push('- For a continuous supply, re-sow lettuce, radish and coriander every 2-3 weeks rather than once.');
      if (season < 110) out.push('- Your season is short (' + season + ' days): favour 50-70 day crops and start long-season crops indoors early.');
      if (season > 200) out.push('- Long season (' + season + ' days): plan a second autumn planting of the fast crops about 8-10 weeks before the first frost.');
      if (unknown.length) out.push('- No specific data for: ' + unknown.join(', ') + '. A generic 6-week indoor start and 70-day maturity was assumed.');
      out.push('');
      out.push('Keep a dated log of actual germination and first harvest; that local record beats any generic calendar after one season.');
      return out.join('\n');
    }
  });

  /* ================================================================
     7. Qibla Direction Finder
     ================================================================ */
  const CITIES = {
    'Bhilwara, IN': [25.34, 74.63], 'Delhi, IN': [28.61, 77.21], 'Mumbai, IN': [19.08, 72.88],
    'Bengaluru, IN': [12.97, 77.59], 'Hyderabad, IN': [17.39, 78.49], 'Kolkata, IN': [22.57, 88.36],
    'Chennai, IN': [13.08, 80.27], 'Jaipur, IN': [26.91, 75.79], 'Lucknow, IN': [26.85, 80.95],
    'Srinagar, IN': [34.08, 74.80], 'Karachi, PK': [24.86, 67.01], 'Dhaka, BD': [23.81, 90.41],
    'Dubai, AE': [25.20, 55.27], 'Riyadh, SA': [24.71, 46.68], 'Istanbul, TR': [41.01, 28.98],
    'Cairo, EG': [30.04, 31.24], 'London, UK': [51.51, -0.13], 'Paris, FR': [48.86, 2.35],
    'Berlin, DE': [52.52, 13.40], 'Moscow, RU': [55.76, 37.62], 'New York, US': [40.71, -74.01],
    'Toronto, CA': [43.65, -79.38], 'Los Angeles, US': [34.05, -118.24], 'Jakarta, ID': [-6.21, 106.85],
    'Kuala Lumpur, MY': [3.14, 101.69], 'Singapore, SG': [1.35, 103.82], 'Tokyo, JP': [35.68, 139.69],
    'Beijing, CN': [39.90, 116.41], 'Sydney, AU': [-33.87, 151.21], 'Cape Town, ZA': [-33.92, 18.42],
    'Nairobi, KE': [-1.29, 36.82], 'Sao Paulo, BR': [-23.55, -46.63], 'Custom': [0, 0]
  };
  add({
    id: 'qibla-direction-finder',
    name: 'Qibla Direction Finder',
    group: 'General Tools',
    desc: 'Great-circle bearing and distance to the Kaaba from any city or coordinate, with compass cardinal and magnetic correction.',
    fields: [
      { k: 'city', l: 'City', t: 'select', v: 'Bhilwara, IN', opts: Object.keys(CITIES), o: Object.keys(CITIES) },
      { k: 'lat', l: 'Latitude (used for Custom)', t: 'number', v: '25.34' },
      { k: 'lon', l: 'Longitude (used for Custom)', t: 'number', v: '74.63' },
      { k: 'decl', l: 'Magnetic declination (deg, east +)', t: 'number', v: '0' }
    ],
    run(v) {
      const city = uStr(v.city) || 'Bhilwara, IN';
      let lat, lon, label;
      if (city === 'Custom' || !CITIES[city]) {
        lat = clampN(v.lat, -89.9, 89.9, 25.34);
        lon = clampN(v.lon, -180, 180, 74.63);
        label = 'Custom (' + nf(lat, 3) + ', ' + nf(lon, 3) + ')';
      } else {
        lat = CITIES[city][0];
        lon = CITIES[city][1];
        label = city;
      }
      const decl = clampN(v.decl, -60, 60, 0);
      const KLAT = 21.4225, KLON = 39.8262;
      const brg = bearing(lat, lon, KLAT, KLON);
      const mag = (brg - decl + 360) % 360;
      const dist = havDistKm(lat, lon, KLAT, KLON);
      const out = [];
      out.push(head('QIBLA FROM ' + label.toUpperCase()));
      out.push(kv('Coordinates', nf(lat, 4) + ' lat, ' + nf(lon, 4) + ' lon'));
      out.push(kv('Kaaba (Masjid al-Haram)', nf(KLAT, 4) + ' lat, ' + nf(KLON, 4) + ' lon'));
      out.push('');
      out.push(sub('DIRECTION'));
      out.push(kv('True bearing', nf(brg, 2) + ' degrees from true north'));
      out.push(kv('Compass cardinal', cardOf(brg) + ' (nearest 22.5 degree sector)'));
      out.push(kv('Magnetic bearing', nf(mag, 2) + ' degrees (declination ' + nf(decl, 1) + ')'));
      out.push(kv('Turn from north', 'clockwise ' + nf(brg, 1) + ' deg'));
      out.push(kv('Great-circle distance', grp(dist, 0) + ' km  =  ' + grp(dist * 0.621371, 0) + ' miles'));
      out.push(kv('Distance in a straight arc', nf(dist / 111.195, 2) + ' degrees of arc'));
      out.push(kv('Flight-level bearing change', brg < 180 ? 'bear east of north' : 'bear west of north'));
      out.push('');
      out.push(sub('COMPASS SKETCH'));
      const W2 = 23, H2 = 11, cx2 = 11, cy2 = 5, vs = 1.7;
      const grid = [];
      for (let r = 0; r < H2; r++) {
        grid.push(new Array(W2).fill(' '));
      }
      grid[cy2][cx2] = '+';
      for (let r = 0; r < H2; r++) {
        for (let c = 0; c < W2; c++) {
          const dx = c - cx2, dy = (r - cy2) * vs;
          const d2 = Math.sqrt(sq(dx) + sq(dy));
          if (Math.abs(d2 - 7) < 0.55) grid[r][c] = '.';
        }
      }
      const put = (r, c, ch) => { if (r >= 0 && r < H2 && c >= 0 && c < W2) grid[r][c] = ch; };
      put(0, cx2, 'N'); put(H2 - 1, cx2, 'S'); put(cy2, 0, 'W'); put(cy2, W2 - 1, 'E');
      for (let rr = 1.2; rr <= 6.6; rr += 0.7) {
        const px = Math.round(cx2 + rr * Math.sin(brg * D2R));
        const py = Math.round(cy2 - (rr * Math.cos(brg * D2R)) / vs);
        put(py, px, rr > 6 ? '*' : 'o');
      }
      const headPx = Math.round(cx2 + 7.0 * Math.sin(brg * D2R));
      const headPy = Math.round(cy2 - (7.0 * Math.cos(brg * D2R)) / vs);
      put(headPy, headPx, '@');
      grid.forEach((row) => out.push('  ' + row.join('').replace(/\s+$/, '')));
      out.push('  N up, E right. The o trail and @ head run along the qibla at ' + nf(brg, 1) + ' deg true; * marks the outer ring.');
      out.push('');
      out.push(sub('OTHER CITIES'));
      const rows = [['City', 'Bearing', 'Cardinal', 'Distance km']];
      Object.keys(CITIES).filter((c) => c !== 'Custom').map((c) => {
        const p = CITIES[c];
        return { c: c, b: bearing(p[0], p[1], KLAT, KLON), d: havDistKm(p[0], p[1], KLAT, KLON) };
      }).sort((a, b) => a.d - b.d).slice(0, 10).forEach((r) => {
        rows.push([r.c, nf(r.b, 1) + ' deg', cardOf(r.b), grp(r.d, 0)]);
      });
      out.push(tab(rows, [-18, 9, 9, 12]));
      out.push('');
      out.push(sub('HOW TO USE IT'));
      out.push('1. Put a real compass flat on the floor, well away from metal and magnets, and let it settle.');
      out.push('2. Find magnetic north, then add the magnetic bearing above (' + nf(mag, 0) + ' deg) clockwise.');
      out.push('3. True-north reading with a phone: use the sensor compass, calibrate by waving the phone in a figure-8, then trust the true-north number.');
      out.push('4. For a masjid, the qibla wall is perpendicular to this bearing, so the wall faces the Kaaba; small errors of a few degrees are absorbed by the Kaaba being a building, not a point.');
      out.push('5. Great-circle bearing differs from a flat-map bearing: at high latitude or long distance, a rhumb-line reading can be off by several degrees.');
      out.push('');
      out.push('Declination changes by location and slowly by year; enter the local value from a recent isogonic chart to convert true to magnetic bearing.');
      return out.join('\n');
    }
  });

  /* ================================================================
     8. QR Code Scanner (payload decoder + sizing)
     ================================================================ */
  const QR_CAP = {
    L: [17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458, 520, 586, 644, 718, 792, 858],
    M: [14, 26, 42, 62, 84, 106, 122, 152, 180, 213, 251, 287, 331, 362, 412, 450, 504, 560, 624, 666],
    Q: [11, 20, 32, 46, 60, 74, 86, 108, 130, 151, 177, 203, 241, 258, 292, 322, 364, 394, 442, 482],
    H: [7, 14, 24, 34, 44, 58, 64, 84, 98, 119, 137, 155, 177, 194, 220, 250, 280, 310, 338, 382]
  };
  const utf8Len = (s) => {
    const t = String(s == null ? '' : s);
    let n = 0;
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      if (c < 0x80) n += 1;
      else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < t.length) { n += 4; i++; }
      else n += 3;
    }
    return n;
  };
  add({
    id: 'qr-code-scanner',
    name: 'QR Code Scanner',
    group: 'General Tools',
    desc: 'Decode the payload of a scanned QR code (link, Wi-Fi, vCard, contact, OTP, geo) and size the symbol, version and print run.',
    fields: [
      { k: 'payload', l: 'Scanned QR text', t: 'textarea', v: 'WIFI:T:WPA;S:CafeGuest;P:latte2027;;' },
      { k: 'ec', l: 'Error correction level', t: 'select', v: 'M', opts: ['L', 'M', 'Q', 'H'], o: ['L', 'M', 'Q', 'H'] },
      { k: 'module', l: 'Module size (mm)', t: 'number', v: '4' },
      { k: 'quiet', l: 'Quiet zone (modules)', t: 'number', v: '4' },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '300' }
    ],
    run(v) {
      const payload = String(v.payload == null ? '' : v.payload);
      const text = payload.replace(/\r/g, '');
      const ec = ['L', 'M', 'Q', 'H'].indexOf(uStr(v.ec).toUpperCase()) >= 0 ? uStr(v.ec).toUpperCase() : 'M';
      const mod = clampN(v.module, 0.5, 50, 4);
      const quiet = intN(v.quiet, 0, 16, 4);
      const dpi = clampN(v.dpi, 72, 2400, 300);
      const out = [];
      out.push(head('QR PAYLOAD'));
      if (!text.trim()) {
        out.push('No payload entered. Paste the decoded text of a QR code (or scan it with a phone camera and copy the result) to decode it.');
        out.push('');
        out.push('A scanner reads the data layer only; nothing is uploaded here.');
        return out.join('\n');
      }
      const t = text.trim();
      out.push(kv('Characters', String(t.length) + ' (' + utf8Len(t) + ' UTF-8 bytes)'));
      out.push(kv('Lines', String(t.split('\n').length)));
      out.push('');
      out.push(sub('CONTENT TYPE'));
      let kind = 'Plain text';
      const upper = t.toUpperCase();
      if (/^[a-z][a-z0-9+.\-]*:\/\//i.test(t)) {
        kind = 'URL';
        out.push(kv('Type', 'URL / deep link'));
        out.push(kv('Scheme', (t.match(/^([a-z][a-z0-9+.\-]*):/i) || [, '?'])[1]));
        const m = t.match(/^[a-z]+:\/\/([^\/?#]+)([^?#]*)(\?[^#]*)?(#.*)?$/i);
        if (m) {
          out.push(kv('Host', m[1]));
          out.push(kv('Path', m[2] || '/'));
          out.push(kv('Query parameters', m[3] ? String((m[3].match(/&/g) || []).length + 1) : 'none'));
          out.push(kv('Fragment', m[4] ? m[4].slice(0, 60) : 'none'));
        }
        out.push(kv('Safety', /^(https|tel|mailto|sms)/i.test(t) ? 'Standard scheme - still check the domain before you scan-and-open' : 'Non-http scheme: opens an app, so verify the source'));
      } else if (upper.indexOf('WIFI:') === 0) {
        kind = 'Wi-Fi credentials';
        const get = (k) => {
          const m = t.match(new RegExp(k + ':((?:\\\\.|[^;])*)', 'i'));
          return m ? m[1].replace(/\\([;,:\\])/g, '$1') : '';
        };
        const ssid = get('S'), type = get('T') || 'WPA', pass = get('P'), hidden = /H:true/i.test(t);
        out.push(kv('Network (SSID)', ssid || '(empty)'));
        out.push(kv('Security', type.toUpperCase()));
        out.push(kv('Password', pass ? pass.length + ' characters (' + (pass.length >= 12 ? 'good length' : 'consider 12+ characters') + ')' : 'open network - no password'));
        out.push(kv('Hidden network', hidden ? 'yes' : 'no'));
        if (pass === 'latte2027') out.push(kv('Warning', 'The password looks like a demo value - rotate it if this is a real network'));
      } else if (upper.indexOf('BEGIN:VCARD') >= 0) {
        kind = 'vCard contact';
        const g = (f) => {
          const m = t.match(new RegExp('^' + f + '[^:\\r\\n]*:(.*)$', 'im'));
          return m ? m[1].trim() : '';
        };
        out.push(kv('Type', 'vCard contact')); 
        out.push(kv('Name', (g('FN') || (g('N') || '').split(';').reverse().join(' ').trim()) || '(not set)'));
        out.push(kv('Organisation', g('ORG') || '(not set)'));
        out.push(kv('Phone', g('TEL') || '(not set)'));
        out.push(kv('Email', g('EMAIL') || '(not set)'));
        out.push(kv('Website', g('URL') || '(not set)'));
        out.push(kv('Fields found', String((t.match(/^[A-Z][A-Z0-9\-]*[;:]/gim) || []).length)));
      } else if (upper.indexOf('MECARD:') === 0 || upper.indexOf('BIZCARD:') === 0) {
        kind = 'MECARD contact';
        const g = (k) => {
          const m = t.match(new RegExp('(?:^|[;:])' + k + ':([^;]*)', 'i'));
          return m ? m[1] : '';
        };
        out.push(kv('Type', 'MECARD / BizCard contact'));
        out.push(kv('Name', g('N') || '(not set)'));
        out.push(kv('Phone', g('TEL') || '(not set)'));
        out.push(kv('Email', g('EMAIL') || '(not set)'));
        out.push(kv('Address', g('ADR') || '(not set)'));
      } else if (upper.indexOf('MAILTO:') === 0) {
        kind = 'Email';
        out.push(kv('Type', 'Email compose'));
        out.push(kv('Address', t.slice(7).split('?')[0]));
        const sub = t.match(/[?&]subject=([^&]*)/i);
        out.push(kv('Subject', sub ? decodeURIComponent(sub[1].replace(/\+/g, ' ')) : '(none)'));
        out.push(kv('Body present', /[?&]body=/i.test(t) ? 'yes' : 'no'));
      } else if (upper.indexOf('TEL:') === 0) {
        kind = 'Phone number';
        out.push(kv('Type', 'Phone dial'));
        out.push(kv('Number', t.slice(4)));
        out.push(kv('Digits', String((t.match(/\d/g) || []).length)));
        out.push(kv('Format check', /^\+\d{8,15}$/.test(t.slice(4).replace(/[\s\-()]/g, '')) ? 'looks like a full international number' : 'no country code prefix - may fail abroad'));
      } else if (upper.indexOf('SMSTO:') === 0 || upper.indexOf('SMS:') === 0) {
        kind = 'SMS';
        const body = t.split(':');
        out.push(kv('Type', 'SMS draft'));
        out.push(kv('Number', body[1] || '(none)'));
        out.push(kv('Message', body.slice(2).join(':') || '(empty)'));
      } else if (upper.indexOf('GEO:') === 0) {
        kind = 'Geo location';
        const parts = t.slice(4).split(',');
        const la = parseFloat(parts[0]), lo2 = parseFloat(parts[1]);
        out.push(kv('Type', 'Geo coordinates'));
        out.push(kv('Latitude', Number.isFinite(la) ? nf(la, 6) : '(invalid)'));
        out.push(kv('Longitude', Number.isFinite(lo2) ? nf(lo2, 6) : '(invalid)'));
        out.push(kv('Valid range', Number.isFinite(la) && Number.isFinite(lo2) && Math.abs(la) <= 90 && Math.abs(lo2) <= 180 ? 'yes' : 'no'));
        out.push(kv('Map link', 'https://www.openstreetmap.org/?mlat=' + nf(la, 5) + '&mlon=' + nf(lo2, 5) + '#map=16/' + nf(la, 5) + '/' + nf(lo2, 5)));
      } else if (upper.indexOf('OTPAUTH://') === 0) {
        kind = 'OTP / 2FA secret';
        const mm = t.match(/[?&]secret=([A-Z2-7]+)/i);
        out.push(kv('Type', 'Authenticator provisioning URI'));
        out.push(kv('Issuer', (t.match(/[?&]issuer=([^&]*)/i) || [, '(none)'])[1]));
        out.push(kv('Account', decodeURIComponent((t.match(/\/(?:totp|hotp)\/([^?]*)/i) || [, '(none)'])[1])));
        out.push(kv('Secret length', mm ? mm[1].length + ' base32 chars (' + Math.floor(mm[1].length * 5 / 8) + ' bytes)' : 'missing'));
        out.push(kv('Security', 'Treat as a password: never share or screenshot this code'));
      } else {
        out.push(kv('Type', 'Plain text'));
        const words = t.split(/\s+/).filter(Boolean);
        out.push(kv('Words', String(words.length)));
        out.push(kv('Longest word', words.reduce((a, b) => (b.length > a.length ? b : a), '').slice(0, 40) || '-'));
      }
      out.push('');
      out.push(sub('SYMBOL SIZING'));
      const bytes = utf8Len(t);
      const cap = QR_CAP[ec];
      let ver = 0;
      for (let i = 0; i < cap.length; i++) if (bytes <= cap[i]) { ver = i + 1; break; }
      const maxCap = cap[cap.length - 1];
      if (!ver) {
        out.push(kv('Byte capacity', bytes + ' bytes exceeds version 20 (' + maxCap + ' bytes at ' + ec + ')'));
        out.push(kv('Minimum version', '21 or higher - split the payload or use a shorter link'));
        out.push(kv('Design advice', 'Use a link shortener or a URL that points to the content instead of embedding it'));
      } else {
        const modules = 17 + 4 * ver;
        const total = modules + 2 * quiet;
        const sizeMm = total * mod;
        out.push(kv('UTF-8 byte length', bytes + ' bytes'));
        out.push(kv('Error correction', ec + ' (' + (ec === 'L' ? '7%' : ec === 'M' ? '15%' : ec === 'Q' ? '25%' : '30%') + ' recovery)'));
        out.push(kv('Byte capacity at v' + ver, cap[ver - 1] + ' bytes, ' + (cap[ver - 1] - bytes) + ' bytes spare'));
        out.push(kv('Minimum QR version', 'version ' + ver + ' (' + modules + ' x ' + modules + ' modules)'));
        out.push(kv('Smallest version with any headroom', 'version ' + Math.min(20, ver + (cap[ver - 1] - bytes < 8 ? 1 : 0))));
        out.push(kv('Printed size incl. quiet zone', nf(sizeMm, 1) + ' mm square (' + nf(sizeMm / 25.4, 2) + ' in)'));
        out.push(kv('Pixels at ' + nf(dpi, 0) + ' dpi', Math.round(sizeMm / 25.4 * dpi) + ' x ' + Math.round(sizeMm / 25.4 * dpi) + ' px'));
        out.push(kv('Module size check', nf(mod, 1) + ' mm is ' + (mod >= 0.4 ? 'printable' : 'too small') + ' - keep at least 0.4 mm and 4 modules of quiet zone'));
        out.push(kv('Scan distance (rule of thumb)', nf(Math.max(5, sizeMm * 10) / 100, 1) + ' m for a phone camera'));
        const bright = Math.round(sizeMm / 25.4 * dpi);
        out.push(kv('Export advice', 'Export at ' + bright + ' px or larger; never resample a QR below ' + modules + ' px total'));
      }
      out.push('');
      out.push(sub('RELIABILITY NOTES'));
      out.push('- Keep contrast high: dark modules on a light background. Inverted codes fail on many scanners.');
      out.push('- Error correction only fixes damage, not blur: level ' + ec + ' tolerates about ' + (ec === 'L' ? '7' : ec === 'M' ? '15' : ec === 'Q' ? '25' : '30') + '% of the symbol area being obscured.');
      out.push('- Test with two phones and in the printed size before a print run; screens and paper render very differently.');
      out.push('- Wi-Fi and OTP payloads are secrets: a photo of the code is as good as the password.');
      return out.join('\n');
    }
  });

  /* ================================================================
     9. Quote Finder
     ================================================================ */
  const QUOTES = [
    { t: 'To be, or not to be, that is the question.', a: 'William Shakespeare', w: 'Hamlet', g: 'existence' },
    { t: 'All the world is a stage, and all the men and women merely players.', a: 'William Shakespeare', w: 'As You Like It', g: 'life' },
    { t: 'There is nothing either good or bad, but thinking makes it so.', a: 'William Shakespeare', w: 'Hamlet', g: 'wisdom' },
    { t: 'We know what we are, but know not what we may be.', a: 'William Shakespeare', w: 'Hamlet', g: 'hope' },
    { t: 'It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife.', a: 'Jane Austen', w: 'Pride and Prejudice', g: 'love' },
    { t: 'I am no bird; and no net ensnares me: I am a free human being with an independent will.', a: 'Charlotte Bronte', w: 'Jane Eyre', g: 'freedom' },
    { t: 'Whatever our souls are made of, his and mine are the same.', a: 'Emily Bronte', w: 'Wuthering Heights', g: 'love' },
    { t: 'Beware; for I am fearless, and therefore powerful.', a: 'Mary Shelley', w: 'Frankenstein', g: 'courage' },
    { t: 'Call me Ishmael.', a: 'Herman Melville', w: 'Moby-Dick', g: 'beginning' },
    { t: 'It was the best of times, it was the worst of times.', a: 'Charles Dickens', w: 'A Tale of Two Cities', g: 'time' },
    { t: 'We are all in the gutter, but some of us are looking at the stars.', a: 'Oscar Wilde', w: 'Lady Windermere\u2019s Fan', g: 'hope' },
    { t: 'The only way to get rid of a temptation is to yield to it.', a: 'Oscar Wilde', w: 'The Picture of Dorian Gray', g: 'wisdom' },
    { t: 'Not all those who wander are lost.', a: 'J. R. R. Tolkien', w: 'The Fellowship of the Ring', g: 'journey' },
    { t: 'It does not do to leave a live dragon out of your calculations, if you live near him.', a: 'J. R. R. Tolkien', w: 'The Hobbit', g: 'wisdom' },
    { t: 'We hold these truths to be self-evident, that all men are created equal.', a: 'Thomas Jefferson', w: 'Declaration of Independence', g: 'freedom' },
    { t: 'Give me liberty, or give me death!', a: 'Patrick Henry', w: 'Speech, 1775', g: 'freedom' },
    { t: 'I have a dream that my four little children will one day live in a nation where they will not be judged by the color of their skin but by the content of their character.', a: 'Martin Luther King Jr.', w: 'Speech, 1963', g: 'justice' },
    { t: 'Injustice anywhere is a threat to justice everywhere.', a: 'Martin Luther King Jr.', w: 'Letter from Birmingham Jail', g: 'justice' },
    { t: 'The arc of the moral universe is long, but it bends toward justice.', a: 'Martin Luther King Jr.', w: 'Sermon, 1968', g: 'justice' },
    { t: 'Power concedes nothing without a demand. It never did and it never will.', a: 'Frederick Douglass', w: 'Letter, 1857', g: 'justice' },
    { t: 'The only thing we have to fear is fear itself.', a: 'Franklin D. Roosevelt', w: 'First inaugural address', g: 'courage' },
    { t: 'Ask not what your country can do for you, ask what you can do for your country.', a: 'John F. Kennedy', w: 'Inaugural address', g: 'service' },
    { t: 'That is one small step for a man, one giant leap for mankind.', a: 'Neil Armstrong', w: 'Apollo 11, 1969', g: 'persistence' },
    { t: 'Well done is better than well said.', a: 'Benjamin Franklin', w: 'Poor Richard\u2019s Almanack', g: 'work' },
    { t: 'Nothing is certain except death and taxes.', a: 'Benjamin Franklin', w: 'Letter, 1789', g: 'wisdom' },
    { t: 'Knowledge is power.', a: 'Francis Bacon', w: 'Meditationes Sacrae', g: 'wisdom' },
    { t: 'Courage is resistance to fear, mastery of fear, not absence of fear.', a: 'Mark Twain', w: 'Pudd\u2019nhead Wilson', g: 'courage' },
    { t: 'The secret of getting ahead is getting started.', a: 'Mark Twain', w: 'Attributed', g: 'work' },
    { t: 'Life is like riding a bicycle. To keep your balance you must keep moving.', a: 'Albert Einstein', w: 'Letter, 1930', g: 'persistence' },
    { t: 'Imagination is more important than knowledge.', a: 'Albert Einstein', w: 'Interview, 1929', g: 'creativity' },
    { t: 'The best way to predict the future is to invent it.', a: 'Alan Kay', w: 'Attributed', g: 'creativity' },
    { t: 'Simplicity is the ultimate sophistication.', a: 'Leonardo da Vinci', w: 'Attributed', g: 'design' },
    { t: 'Stay hungry, stay foolish.', a: 'Steve Jobs', w: 'Stanford address, 2005', g: 'work' },
    { t: 'The journey of a thousand miles begins with a single step.', a: 'Laozi', w: 'Tao Te Ching', g: 'persistence' },
    { t: 'Knowing yourself is the beginning of all wisdom.', a: 'Aristotle', w: 'Attributed', g: 'wisdom' },
    { t: 'Happiness depends upon ourselves.', a: 'Aristotle', w: 'Nicomachean Ethics', g: 'happiness' },
    { t: 'Man is condemned to be free.', a: 'Jean-Paul Sartre', w: 'Existentialism is a Humanism', g: 'freedom' },
    { t: 'One must imagine Sisyphus happy.', a: 'Albert Camus', w: 'The Myth of Sisyphus', g: 'persistence' },
    { t: 'Hell is other people.', a: 'Jean-Paul Sartre', w: 'No Exit', g: 'life' },
    { t: 'The unexamined life is not worth living.', a: 'Socrates', w: 'Apology (Plato)', g: 'wisdom' },
    { t: 'Tell me and I forget. Teach me and I remember. Involve me and I learn.', a: 'Benjamin Franklin', w: 'Attributed', g: 'learning' },
    { t: 'Whether you think you can or you think you can\u2019t, you are right.', a: 'Henry Ford', w: 'Attributed', g: 'courage' },
    { t: 'The purpose of our lives is to be happy.', a: 'Dalai Lama', w: 'Attributed', g: 'happiness' },
    { t: 'Writing is easy. All you do is stare at a blank sheet of paper until drops of blood form on your forehead.', a: 'Gene Fowler', w: 'Attributed', g: 'creativity' },
    { t: 'If I have seen further it is by standing on the shoulders of giants.', a: 'Isaac Newton', w: 'Letter to Hooke, 1675', g: 'learning' },
    { t: 'Knowledge comes, but wisdom lingers.', a: 'Alfred, Lord Tennyson', w: 'Locksley Hall', g: 'wisdom' },
    { t: 'Do I contradict myself? Very well then I contradict myself, I am large, I contain multitudes.', a: 'Walt Whitman', w: 'Song of Myself', g: 'life' },
    { t: 'Hope is the thing with feathers that perches in the soul.', a: 'Emily Dickinson', w: 'Poem 254', g: 'hope' }
  ];
  add({
    id: 'quote-finder',
    name: 'Quote Finder',
    group: 'General Tools',
    desc: 'Search a curated quotation library by topic or author, copy the line, and get ready-to-typeset quote-card specifications.',
    fields: [
      { k: 'topic', l: 'Topic', t: 'select', v: 'Any topic', opts: ['Any topic', 'courage', 'wisdom', 'love', 'freedom', 'hope', 'persistence', 'work', 'justice', 'creativity', 'learning', 'happiness', 'life', 'time', 'design', 'journey', 'service', 'beginning', 'existence'], o: ['Any topic', 'courage', 'wisdom', 'love', 'freedom', 'hope', 'persistence', 'work', 'justice', 'creativity', 'learning', 'happiness', 'life', 'time', 'design', 'journey', 'service', 'beginning', 'existence'] },
      { k: 'author', l: 'Author contains (or any)', t: 'text', v: 'any author' },
      { k: 'maxlen', l: 'Maximum quote length (characters)', t: 'number', v: '220' },
      { k: 'card', l: 'Card size', t: 'select', v: 'Square 1080 x 1080', opts: ['Square 1080 x 1080', 'Portrait 1080 x 1350', 'Story 1080 x 1920', 'Postcard 1200 x 800'], o: ['Square 1080 x 1080', 'Portrait 1080 x 1350', 'Story 1080 x 1920', 'Postcard 1200 x 800'] },
      { k: 'seed', l: 'Shuffle seed', t: 'text', v: 'airtap' }
    ],
    run(v) {
      const topic = uStr(v.topic) || 'Any topic';
      const authorRaw = uStr(v.author).toLowerCase();
      const author = authorRaw === 'any author' || authorRaw === 'any' ? '' : authorRaw;
      const maxLen = intN(v.maxlen, 40, 600, 220);
      const cardStr = uStr(v.card) || 'Square 1080 x 1080';
      const seed = uStr(v.seed) || 'airtap';
      const cardMap = { 'Square 1080 x 1080': [1080, 1080], 'Portrait 1080 x 1350': [1080, 1350], 'Story 1080 x 1920': [1080, 1920], 'Postcard 1200 x 800': [1200, 800] };
      const cw = (cardMap[cardStr] || [1080, 1080])[0], ch = (cardMap[cardStr] || [1080, 1080])[1];
      let pool = QUOTES.filter((q) => (topic === 'Any topic' || q.g === topic) && (!author || q.a.toLowerCase().indexOf(author) >= 0) && q.t.length <= maxLen);
      const totalMatch = pool.length;
      const rand = rngOf(seed);
      pool = shuffled(pool, rand);
      const out = [];
      out.push(head('QUOTE FINDER'));
      out.push(kv('Topic filter', topic));
      out.push(kv('Author filter', author ? author : 'none (any author)'));
      out.push(kv('Length cap', maxLen + ' characters'));
      out.push(kv('Matches in the library', String(totalMatch) + ' of ' + QUOTES.length + ' entries'));
      out.push('');
      if (!pool.length) {
        out.push('No quote matches all three filters. Widen them, and the library below still has options:');
        out.push('');
        const near = QUOTES.filter((q) => !author || q.a.toLowerCase().indexOf(author) >= 0).slice(0, 3);
        near.forEach((q) => out.push('  "' + q.t + '" - ' + q.a));
        out.push('');
        out.push('Topics in this library: ' + Array.from(new Set(QUOTES.map((q) => q.g))).sort().join(', '));
        return out.join('\n');
      }
      const take = pool.slice(0, 5);
      take.forEach((q, i) => {
        out.push(sub('QUOTE ' + (i + 1) + ' - ' + q.g.toUpperCase()));
        wrapText(q.t, 72).forEach((line) => out.push('  "' + line + '"'));
        out.push('  -- ' + q.a + (q.w ? ', ' + q.w : ''));
        out.push('  ' + q.t.length + ' characters, ' + q.t.split(/\s+/).filter(Boolean).length + ' words, ' + nf(q.t.length / 13, 1) + ' s read');
        out.push('');
      });
      const pickQ = take[0];
      out.push(sub('QUOTE CARD SPEC (' + cardStr + ')'));
      const margin = Math.round(cw * 0.1);
      const textW = cw - margin * 2;
      const fitCard = (txt) => {
        let fs = Math.round(cw * 0.1);
        let bestFit = null;
        for (let i = 0; i < 60; i++) {
          const cpl = Math.max(10, Math.floor(textW / (fs * 0.52)));
          const ls = wrapText(txt, cpl);
          const bh = ls.length * fs * 1.28 + fs * 2.6;
          bestFit = { fs: fs, cpl: cpl, lines: ls, blockH: bh };
          if (bh <= ch * 0.72) break;
          fs = Math.max(Math.round(cw * 0.026), fs - 2);
        }
        return bestFit;
      };
      const fit = fitCard(pickQ.t);
      const fontSize = fit.fs;
      const charsPerLine = fit.cpl;
      const lines = fit.lines;
      const lineH = Math.round(fontSize * 1.28);
      const blockH = Math.round(fit.blockH);
      out.push(kv('Canvas', cw + ' x ' + ch + ' px (' + nf(cw / 300, 2) + ' x ' + nf(ch / 300, 2) + ' in at 300 dpi)'));
      out.push(kv('Safe margin', margin + ' px each side (' + nf(margin / cw * 100, 0) + '%)'));
      out.push(kv('Text column width', textW + ' px'));
      out.push(kv('Suggested font size', fontSize + ' px, line height ' + lineH + ' px'));
      out.push(kv('Wrap width', charsPerLine + ' characters, ' + lines.length + ' line(s)'));
      out.push(kv('Text block height', blockH + ' px (' + nf(blockH / ch * 100, 0) + '% of the canvas, ' + (blockH <= ch * 0.85 ? 'fits' : 'tight - consider a longer card') + ')'));
      out.push(kv('Vertical centring offset', Math.round((ch - blockH) / 2) + ' px from the top'));
      out.push(kv('Background suggestion', 'deep charcoal #14213D with cream #F8F4E3 text, or the reverse for a light card'));
      out.push(kv('Contrast of that pair', nf(contrast(lum(20, 33, 61), lum(248, 244, 227)), 2) + ':1 (AA needs 4.5:1 for body text)'));
      out.push(kv('Attribution placement', 'baseline ' + Math.round(fontSize * 1.2) + ' px below the last quote line, ' + Math.round(fontSize * 0.62) + ' px type, letterspaced'));
      out.push('');
      out.push(sub('COPY NOTES'));
      out.push('- Quote short passages only, credit the author and work, and check whether the estate asks for permission before commercial use.');
      out.push('- The word "Attributed" means the origin is uncertain: do not present it as a verified citation.');
      out.push('- If the line is longer than about 140 characters, split it into a card series instead of shrinking the type below ' + Math.round(cw * 0.032) + ' px.');
      return out.join('\n');
    }
  });

  /* ================================================================
     10. Raised Bed Soil Calculator
     ================================================================ */
  add({
    id: 'raised-bed-soil-calculator',
    name: 'Raised Bed Soil Calculator',
    group: 'General Tools',
    desc: 'Work out soil volume, settling allowance, bag count and the topsoil-compost split for any raised bed or planter.',
    fields: [
      { k: 'len', l: 'Bed length', t: 'number', v: '4' },
      { k: 'wid', l: 'Bed width', t: 'number', v: '2' },
      { k: 'depth', l: 'Bed depth', t: 'number', v: '10' },
      { k: 'unit', l: 'Units', t: 'select', v: 'feet / inches', opts: ['feet / inches', 'metres / cm'], o: ['feet / inches', 'metres / cm'] },
      { k: 'beds', l: 'Number of beds', t: 'number', v: '2' },
      { k: 'fill', l: 'Fill height (% of depth)', t: 'number', v: '90' },
      { k: 'settle', l: 'Settling allowance (%)', t: 'number', v: '10' },
      { k: 'bag', l: 'Bag size (cu ft)', t: 'number', v: '2' },
      { k: 'compost', l: 'Compost share of the mix (%)', t: 'number', v: '40' },
      { k: 'price', l: 'Price per bag', t: 'number', v: '9' }
    ],
    run(v) {
      const imperial = uStr(v.unit).indexOf('feet') === 0;
      const L0 = clampN(v.len, 0.1, 200, 4);
      const W0 = clampN(v.wid, 0.1, 200, 2);
      const D0 = clampN(v.depth, 1, 200, 10);
      const beds = intN(v.beds, 1, 200, 2);
      const fillP = clampN(v.fill, 10, 110, 90) / 100;
      const settleP = clampN(v.settle, 0, 40, 10) / 100;
      const bagSize = clampN(v.bag, 0.2, 5, 2);
      const compostP = clampN(v.compost, 0, 100, 40);
      const price = clampN(v.price, 0, 500, 9);
      const L = imperial ? L0 * 0.3048 : L0;
      const W = imperial ? W0 * 0.3048 : W0;
      const D = imperial ? D0 * 0.0254 : D0 / 100;
      const unitLen = imperial ? 'ft' : 'm';
      const unitDepth = imperial ? 'in' : 'cm';
      const volPerBed = L * W * D;
      const fillH = D * fillP;
      const volFill = L * W * fillH;
      const volTotal = volFill * (1 + settleP) * beds;
      const cuFt = volTotal / 0.0283168;
      const cuYd = cuFt / 27;
      const litres = volTotal * 1000;
      const bags = Math.ceil(cuFt / bagSize);
      const compostCuFt = cuFt * compostP / 100;
      const topsoilCuFt = cuFt - compostCuFt;
      const weightKg = topsoilCuFt * 0.0283168 * 1300 + compostCuFt * 0.0283168 * 700;
      const out = [];
      out.push(head('SOIL ORDER PLAN'));
      out.push(kv('One bed', nf(L0, 2) + ' x ' + nf(W0, 2) + ' ' + unitLen + ', ' + nf(D0, 1) + ' ' + unitDepth + ' deep'));
      out.push(kv('Beds', String(beds)));
      out.push(kv('Fill height', nf(fillP * 100, 0) + '% = ' + nf(imperial ? fillH / 0.0254 : fillH * 100, 1) + ' ' + unitDepth + ' of soil'));
      out.push(kv('Settling allowance', nf(settleP * 100, 0) + '% extra to allow for compaction'));
      out.push('');
      out.push(sub('VOLUME'));
      out.push(kv('Per bed at full depth', nf(volPerBed, 3) + ' cu m  (' + nf(volPerBed / 0.0283168, 1) + ' cu ft)'));
      out.push(kv('Per bed at fill height', nf(volFill, 3) + ' cu m  (' + nf(volFill / 0.0283168, 1) + ' cu ft)'));
      out.push(kv('All beds incl. settling', nf(volTotal, 3) + ' cu m'));
      out.push(kv('In imperial volume', nf(cuFt, 1) + ' cu ft  =  ' + nf(cuYd, 2) + ' cu yd'));
      out.push(kv('In litres / bags of 50 L', nf(litres, 0) + ' L  =  ' + Math.ceil(litres / 50) + ' x 50 L sacks'));
      out.push(kv('Surface area planted', nf(L * W * beds, 2) + ' sq m'));
      out.push('');
      out.push(sub('MIX AND BAGS'));
      out.push(kv('Bag size used', nf(bagSize, 2) + ' cu ft (' + nf(bagSize * 28.3168, 1) + ' L)'));
      out.push(kv('Bags to buy', bags + ' bags (' + nf(bags * bagSize, 1) + ' cu ft, ' + nf((bags * bagSize - cuFt) / bagSize, 1) + ' bags spare)'));
      out.push(kv('Cost', money(bags * price, '$', 2) + ' at ' + money(price, '$', 2) + ' per bag'));
      out.push(kv('Cost per cu ft', money(price / bagSize, '$', 2)));
      out.push(kv('Compost at ' + nf(compostP, 0) + '%', nf(compostCuFt, 1) + ' cu ft  =  ' + Math.ceil(compostCuFt * 28.3168 / 50) + ' x 50 L sacks'));
      out.push(kv('Topsoil at ' + nf(100 - compostP, 0) + '%', nf(topsoilCuFt, 1) + ' cu ft  =  ' + Math.ceil(topsoilCuFt / (bagSize * 0.75)) + ' bulk bags'));
      out.push(kv('Estimated weight', nf(weightKg, 0) + ' kg  (' + nf(weightKg / 907.185, 0) + ' short tons) - check the deck or roof load before filling'));
      out.push('');
      out.push(sub('MIX GUIDE'));
      [['Vegetables', 60, 30, 10], ['Herbs', 50, 30, 20], ['Root crops', 70, 20, 10], ['Flowers', 55, 30, 15]].forEach((r) => {
        out.push(kv(r[0], r[1] + '% topsoil / ' + r[2] + '% compost / ' + r[3] + '% drainage (perlite or coarse sand)'));
      });
      out.push('');
      out.push(sub('FILLING ORDER'));
      out.push('1. Line the base with cardboard or geotextile if the bed sits on grass or soil, and leave the native soil contact open for drainage.');
      out.push('2. Add the drainage layer first: 5 cm of coarse gravel or bark only if the bed has no open bottom.');
      out.push('3. Mix topsoil and compost off the bed on a tarp, then fill in 15 cm layers and water each layer to settle it.');
      out.push('4. Leave ' + nf((1 - fillP) * D0, 1) + ' ' + unitDepth + ' of headspace so mulch and watering do not spill over.');
      out.push('5. Expect the level to drop 5-10% in the first season; top up with compost, not more topsoil.');
      out.push('');
      out.push('Bulky bags compress in transit: the settling allowance above is what stops you coming up short on planting day.');
      return out.join('\n');
    }
  });

  /* ================================================================
     11. Reaction Time Test
     ================================================================ */
  add({
    id: 'reaction-time-test',
    name: 'Reaction Time Test',
    group: 'General Tools',
    desc: 'Score five reaction-time trials: average, best, spread, consistency and percentile against a human benchmark model.',
    fields: [
      { k: 't1', l: 'Trial 1 (ms)', t: 'number', v: '245' },
      { k: 't2', l: 'Trial 2 (ms)', t: 'number', v: '262' },
      { k: 't3', l: 'Trial 3 (ms)', t: 'number', v: '238' },
      { k: 't4', l: 'Trial 4 (ms)', t: 'number', v: '301' },
      { k: 't5', l: 'Trial 5 (ms)', t: 'number', v: '251' },
      { k: 'device', l: 'Device', t: 'select', v: 'Phone touchscreen', opts: ['Phone touchscreen', 'Desktop mouse', 'Keyboard spacebar', 'Game controller'], o: ['Phone touchscreen', 'Desktop mouse', 'Keyboard spacebar', 'Game controller'] },
      { k: 'caffeine', l: 'Caffeine today', t: 'select', v: '1-2 cups', opts: ['None', '1-2 cups', '3+ cups'], o: ['None', '1-2 cups', '3+ cups'] },
      { k: 'sleep', l: 'Sleep last night (hours)', t: 'number', v: '7' }
    ],
    run(v) {
      const raw = [v.t1, v.t2, v.t3, v.t4, v.t5];
      const trials = raw.map((x, i) => clampN(x, 60, 1500, [245, 262, 238, 301, 251][i]));
      const device = uStr(v.device) || 'Phone touchscreen';
      const caffeine = uStr(v.caffeine) || '1-2 cups';
      const sleep = clampN(v.sleep, 0, 16, 7);
      const n = trials.length;
      const sum = trials.reduce((a, b) => a + b, 0);
      const avg = sum / n;
      const best = Math.min.apply(null, trials);
      const worst = Math.max.apply(null, trials);
      const sorted = trials.slice().sort((a, b) => a - b);
      const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      const variance = trials.reduce((a, b) => a + sq(b - avg), 0) / Math.max(1, n - 1);
      const sd = Math.sqrt(variance);
      const cv = avg > 0 ? sd / avg : 0;
      const devAdj = device === 'Phone touchscreen' ? 35 : device === 'Desktop mouse' ? 15 : device === 'Game controller' ? 45 : 5;
      const adjusted = Math.max(80, avg - devAdj);
      const mean = 273, sdRef = 58;
      const z = (adjusted - mean) / sdRef;
      const cdf = (x) => 0.5 * (1 + (() => {
        const s = x < 0 ? -1 : 1, ax = Math.abs(x);
        const t = 1 / (1 + 0.3275911 * ax);
        const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
        return s * y;
      })());
      const pctile = clamp(Math.round((1 - cdf(z)) * 100), 1, 99);
      const grade = adjusted < 180 ? 'exceptional' : adjusted < 220 ? 'excellent' : adjusted < 260 ? 'above average' : adjusted < 310 ? 'average' : adjusted < 380 ? 'slower than average' : 'needs a rested retest';
      const out = [];
      out.push(head('REACTION TIME REPORT'));
      out.push(tab([['Trial', 'Time (ms)', 'Vs average'], ...trials.map((t, i) => ['Trial ' + (i + 1), String(Math.round(t)), (t - avg >= 0 ? '+' : '') + Math.round(t - avg)])], [-9, 11, 12]));
      out.push('');
      out.push(sub('SUMMARY'));
      out.push(kv('Average', nf(avg, 0) + ' ms'));
      out.push(kv('Median', nf(median, 0) + ' ms'));
      out.push(kv('Best / slowest', Math.round(best) + ' ms / ' + Math.round(worst) + ' ms  (' + Math.round(worst - best) + ' ms spread)'));
      out.push(kv('Standard deviation', nf(sd, 1) + ' ms'));
      out.push(kv('Consistency score', nf(cv * 100, 1) + '% coefficient of variation - ' + (cv < 0.08 ? 'very consistent' : cv < 0.15 ? 'normal human scatter' : 'erratic; check for distraction or double taps')));
      out.push(kv('Device correction', '-' + devAdj + ' ms for ' + device.toLowerCase() + ' input lag'));
      out.push(kv('Adjusted reaction time', nf(adjusted, 0) + ' ms'));
      out.push(kv('Rating', grade));
      out.push(kv('Percentile (faster than)', 'about ' + pctile + '% of adults'));
      out.push(kv('Bar', bar(clamp((450 - adjusted) / 300, 0, 1), 24) + ' fast <-> slow'));
      out.push('');
      out.push(sub('TRIAL-BY-TRIAL CHECKS'));
      trials.forEach((t, i) => {
        const flag = t === best ? 'fastest - keep the conditions identical' : t === worst ? 'slowest - likely a lost focus or a late tap' : 'within the normal band';
        out.push('  Trial ' + (i + 1) + ': ' + Math.round(t) + ' ms - ' + flag);
      });
      out.push(kv('First-trial penalty', nf(trials[0] - avg, 0) + ' ms vs your average; a warm-up trial is normally discarded'));
      out.push('');
      out.push(sub('REFERENCE POINTS'));
      [['Cat (visual)', 60], ['Human hard limit for simple visual choice', 150], ['Esports professional', 190], ['Your adjusted result', Math.round(adjusted)], ['Adult average', 273], ['Tired or distracted adult', 380], ['Hand movement to a target', 500]].forEach((r) => {
        out.push(kv(r[0], Math.round(r[1]) + ' ms  ' + bar(clamp(1 - r[1] / 700, 0, 1), 16)));
      });
      out.push('');
      out.push(sub('FACTORS TODAY'));
      out.push(kv('Sleep', nf(sleep, 1) + ' h - ' + (sleep >= 7 ? 'adequate' : 'below 7 h typically adds 15-30 ms')));
      out.push(kv('Caffeine', caffeine + ' - ' + (caffeine === 'None' ? 'no stimulant effect' : caffeine === '1-2 cups' ? 'mild benefit for alertness' : '3+ cups can add tremor and slow decisive taps')));
      out.push(kv('Device', device + ' - ' + devAdj + ' ms input latency assumed'));
      out.push('');
      out.push(sub('HOW TO TEST PROPERLY'));
      out.push('1. Use the same device, position and lighting for every retest.');
      out.push('2. Anticipate the change but never guess: guessing produces false-fast trials below 100 ms.');
      out.push('3. Take 8-10 trials, drop the first, and score the median rather than the mean.');
      out.push('4. Rest 30 seconds between sets; reaction time drifts after about two minutes of constant testing.');
      out.push('5. Screen latency, refresh rate and touch sampling all move the number by tens of milliseconds - compare yourself to yourself, not to a leaderboard.');
      return out.join('\n');
    }
  });

  /* ================================================================
     12. Shower Cost Calculator
     ================================================================ */
  add({
    id: 'shower-cost-calculator',
    name: 'Shower Cost Calculator',
    group: 'General Tools',
    desc: 'Split the cost of a shower into water and heating, then project daily, monthly and yearly spend and the saving from a shorter or lower-flow shower.',
    fields: [
      { k: 'mins', l: 'Shower length (minutes)', t: 'number', v: '8' },
      { k: 'flow', l: 'Shower head flow (litres per minute)', t: 'number', v: '9' },
      { k: 'water', l: 'Water price per 1,000 litres', t: 'number', v: '45' },
      { k: 'heater', l: 'Water heater', t: 'select', v: 'Electric storage', opts: ['Electric storage', 'Electric instant', 'Gas storage', 'Gas instant', 'Heat pump', 'Solar with electric boost'], o: ['Electric storage', 'Electric instant', 'Gas storage', 'Gas instant', 'Heat pump', 'Solar with electric boost'] },
      { k: 'energy', l: 'Energy price per kWh', t: 'number', v: '8' },
      { k: 'inlet', l: 'Cold water temperature (C)', t: 'number', v: '22' },
      { k: 'target', l: 'Shower temperature (C)', t: 'number', v: '40' },
      { k: 'people', l: 'Showers per household per day', t: 'number', v: '4' }
    ],
    run(v) {
      const mins = clampN(v.mins, 0.5, 90, 8);
      const flow = clampN(v.flow, 1, 30, 9);
      const waterPrice = clampN(v.water, 0, 5000, 45);
      const heater = uStr(v.heater) || 'Electric storage';
      const energyPrice = clampN(v.energy, 0, 200, 8);
      const inlet = clampN(v.inlet, 1, 35, 22);
      const target = clampN(v.target, 25, 60, 40);
      const people = clampN(v.people, 1, 50, 4);
      const eff = heater === 'Electric storage' ? 0.95 : heater === 'Electric instant' ? 0.98 : heater === 'Gas storage' ? 0.6 : heater === 'Gas instant' ? 0.8 : heater === 'Heat pump' ? 3.2 : 2.4;
      const isCOP = eff > 1.5;
      const litres = mins * flow;
      const deltaT = Math.max(1, target - inlet);
      const energyKWh = litres * 4.186 * deltaT / 3600 / eff;
      const waterCost = litres / 1000 * waterPrice;
      const energyCost = energyKWh * energyPrice;
      const total = waterCost + energyCost;
      const yearly = total * people * 365;
      const out = [];
      out.push(head('COST PER SHOWER'));
      out.push(kv('Shower', nf(mins, 1) + ' min at ' + nf(flow, 1) + ' L/min'));
      out.push(kv('Water used', nf(litres, 1) + ' L  (' + nf(litres / 3.78541, 1) + ' US gal)'));
      out.push(kv('Temperature lift', nf(deltaT, 1) + ' C (' + nf(inlet, 1) + ' C in, ' + nf(target, 1) + ' C at the head)'));
      out.push(kv('Heater', heater + ' at ' + (isCOP ? 'COP ' + nf(eff, 2) : 'efficiency ' + nf(eff * 100, 0) + '%')));
      out.push('');
      out.push(sub('COST BREAKDOWN'));
      out.push(kv('Water', money(waterCost, '$', 3)));
      out.push(kv('Energy', nf(energyKWh, 3) + ' kWh = ' + money(energyCost, '$', 3)));
      out.push(kv('Total per shower', money(total, '$', 3)));
      out.push(kv('Share that is heating', pct(safeDiv(energyCost, total, 0), 1)));
      out.push(kv('Cost per minute', money(total / mins, '$', 3)));
      out.push('');
      out.push(sub('PROJECTED SPEND'));
      const rows = [['Period', 'Showers', 'Water (L)', 'Energy (kWh)', 'Cost']];
      [['Per day', people], ['Per week', people * 7], ['Per month', people * 30], ['Per year', people * 365]].forEach((r) => {
        const sc = r[1];
        rows.push([r[0], String(sc), nf(litres * sc, 0), nf(energyKWh * sc, 1), money(total * sc, '$', 2)]);
      });
      out.push(tab(rows, [-9, 8, 11, 13, 12]));
      out.push('');
      out.push(sub('SAVINGS SCENARIOS'));
      const scen = [
        ['Cut 2 minutes off', Math.max(1, mins - 2), flow],
        ['Low-flow head (6 L/min)', mins, Math.min(flow, 6)],
        ['Both changes together', Math.max(1, mins - 2), Math.min(flow, 6)],
        ['Shower every other day', mins, flow]
      ];
      scen.forEach((sc) => {
        const l2 = sc[1] * sc[2];
        const e2 = l2 * 4.186 * deltaT / 3600 / eff;
        const c2 = l2 / 1000 * waterPrice + e2 * energyPrice;
        const perYear = sc[0] === 'Shower every other day' ? (total - c2) * people * 182.5 : (total - c2) * people * 365;
        out.push(kv(sc[0], 'saves ' + money(Math.max(0, total - c2), '$', 3) + ' per shower, ' + money(Math.max(0, perYear), '$', 0) + ' per year'));
      });
      out.push('');
      out.push(sub('EFFICIENCY COMPARISON (same shower, same fuel price)'));
      const effs = [['Electric storage', 0.95], ['Electric instant', 0.98], ['Gas storage', 0.6], ['Gas instant', 0.8], ['Heat pump', 3.2]];
      effs.forEach((e) => {
        const k2 = litres * 4.186 * deltaT / 3600 / e[1];
        out.push(kv(e[0], nf(k2, 3) + ' kWh  ' + money(k2 * energyPrice, '$', 3) + '  ' + bar(clamp(1 - k2 / 6, 0, 1), 14)));
      });
      out.push('');
      out.push(sub('CONTEXT'));
      out.push(kv('Litres per person per day', nf(litres * people, 0) + ' L - a comfortable household budget is 100-150 L per person including everything else'));
      out.push(kv('Tank size for one shower', nf(litres * 0.9, 0) + ' L at 40 C, or ' + nf(litres, 0) + ' L if you draw it all hot and mix'));
      out.push(kv('Heater power for a 10-minute shower', nf(energyKWh / (10 / 60), 2) + ' kW average draw'));
      out.push(kv('CO2 at 0.7 kg per kWh', nf(energyKWh * 0.7 * people * 365 / 1000, 2) + ' tonnes per year for this household'));
      out.push('');
      out.push('Water price often has a fixed sewer component billed on the same volume, so the water line can be up to twice this figure on a metered bill.');
      return out.join('\n');
    }
  });

  /* ================================================================
     13. Sierpinski Triangle Generator
     ================================================================ */
  add({
    id: 'sierpinski-triangle-generator',
    name: 'Sierpinski Triangle Generator',
    group: 'General Tools',
    desc: 'Specify a Sierpinski triangle by recursion depth or chaos game, with element counts, area, PNG/SVG size and an ASCII preview.',
    fields: [
      { k: 'mode', l: 'Construction', t: 'select', v: 'Recursive subdivision', opts: ['Recursive subdivision', 'Chaos game'], o: ['Recursive subdivision', 'Chaos game'] },
      { k: 'depth', l: 'Recursion depth (1-9)', t: 'number', v: '4' },
      { k: 'iter', l: 'Chaos game steps', t: 'number', v: '5000' },
      { k: 'size', l: 'Canvas width (px)', t: 'number', v: '1200' },
      { k: 'colors', l: 'Colour by depth', t: 'select', v: 'Blue ramp', opts: ['Blue ramp', 'Mono', 'Fire', 'Rainbow'], o: ['Blue ramp', 'Mono', 'Fire', 'Rainbow'] }
    ],
    run(v) {
      const mode = uStr(v.mode) || 'Recursive subdivision';
      const depth = intN(v.depth, 1, 9, 4);
      const steps = intN(v.iter, 100, 200000, 5000);
      const W = clampN(v.size, 200, 8000, 1200);
      const colors = uStr(v.colors) || 'Blue ramp';
      const H = Math.round(W * Math.sqrt(3) / 2);
      const tris = Math.pow(3, depth);
      const areaFrac = Math.pow(3 / 4, depth);
      const perimFrac = Math.pow(1.5, depth);
      const side = W / Math.pow(2, depth);
      const deepest = Math.pow(3, depth) * 3;
      const palette = colors === 'Mono' ? ['#111111', '#333333', '#555555', '#777777', '#999999', '#bbbbbb', '#dddddd', '#eeeeee', '#ffffff']
        : colors === 'Fire' ? ['#2b0a00', '#7a1a00', '#c43c00', '#f26a00', '#ffa000', '#ffd24d', '#fff0b3', '#ffffff', '#ffffff']
        : colors === 'Rainbow' ? ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d', '#6d597a', '#b56576', '#8ac926', '#1982c4']
        : ['#052e4d', '#0a4a73', '#12669b', '#2c88c4', '#5aa9dd', '#8cc6ec', '#b9ddf5', '#d9eefb', '#f2fbff'];
      const out = [];
      out.push(head('SIERPINSKI TRIANGLE SPEC'));
      out.push(kv('Construction', mode));
      out.push(kv('Canvas', Math.round(W) + ' x ' + H + ' px (equilateral bounding box, ratio 1 : ' + nf(Math.sqrt(3) / 2, 4) + ')'));
      out.push(kv('Export note', 'PNG at this size, or SVG at ' + Math.round(W) + ' user units wide for infinite scaling'));
      out.push('');
      if (mode === 'Chaos game') {
        out.push(sub('CHAOS GAME'));
        out.push(kv('Points plotted', String(steps)));
        out.push(kv('Skip points (settling)', '10 unplotted moves before recording'));
        out.push(kv('Rule', 'Pick a random vertex, plot the midpoint between the current point and that vertex'));
        out.push(kv('Fill fraction', nf(clamp(steps / 20000, 0, 1) * 100, 1) + '% of the attractor at this step count'));
        out.push(kv('Per-frame cost', nf(steps / 60, 0) + ' points per frame for a 60-frame animation'));
        out.push(kv('Point radius', nf(W / 900, 2) + ' px keeps the texture from blurring'));
        out.push(kv('Expected points inside the removed middle', String(Math.round(steps * 0.25)) + ' attempts land in a hole and are discarded, so the visible count is about ' + Math.round(steps * 0.75)));
        out.push(kv('Seed recommendation', 'Use a fixed seed for reproducible stills; randomise only for animation'));
      } else {
        out.push(sub('RECURSION'));
        out.push(kv('Depth', String(depth)));
        out.push(kv('Smallest sub-triangles', grp(tris, 0)));
        out.push(kv('Area remaining', pct(areaFrac, 3) + ' of the original (removed ' + pct(1 - areaFrac, 3) + ')'));
        out.push(kv('Perimeter', nf(perimFrac, 2) + 'x the original perimeter - the boundary grows without limit as depth rises'));
        out.push(kv('Smallest edge length', nf(side, 2) + ' px at this canvas width'));
        out.push(kv('Path elements in the SVG', grp(tris, 0) + ' triangles (' + grp(deepest, 0) + ' line segments)'));
        out.push(kv('Recursion calls', grp((Math.pow(3, depth + 1) - 1) / 2, 0) + ' if every call draws before recursing'));
        out.push(kv('File size guide', nf(tris * 58 / 1024, 1) + ' KB of SVG path data at ~58 bytes per triangle'));
        if (side < 1) out.push(kv('Warning', 'Sub-triangles are under 1 px wide: anything deeper than depth 8 will look like flat colour at this canvas size'));
      }
      out.push('');
      out.push(sub('COLOUR RAMP (' + colors + ')'));
      out.push('  ' + palette.slice(0, Math.min(9, depth)).map((c, i) => i + ':' + c).join('  '));
      out.push(kv('Stroke suggestion', 'none at depth 5+, 1 px #ffffff33 at low depth to separate the levels'));
      out.push('');
      out.push(sub('ASCII PREVIEW'));
      const pd = clamp(depth, 1, 4);
      const N = Math.pow(2, pd);
      for (let r = 0; r < N; r++) {
        const rr = N - 1 - r;
        let line = '';
        for (let c = 0; c < N; c++) line += ((rr & c) === 0 ? '*' : ' ') + ' ';
        out.push(line.replace(/\s+$/, ''));
      }
      out.push('  (depth ' + pd + ' gasket: * marks retained cells, gaps are the removed middle triangles)');
      out.push('');
      out.push(sub('DRAWING NOTES'));
      out.push('- Vertices for a canvas ' + Math.round(W) + ' wide: (' + Math.round(W / 2) + ', 0), (0, ' + H + '), (' + Math.round(W) + ', ' + H + ').');
      out.push('- Draw the outer triangle first, then recurse into the three corner sub-triangles and skip the middle one.');
      out.push('- For crisp output, align triangles to whole pixels or use SVG and let the renderer handle sub-pixel edges.');
      out.push('- Real Sierpinski dimension is log 3 / log 2 = ' + nf(Math.log(3) / Math.log(2), 4) + ', which is why the perimeter diverges while the area goes to zero.');
      return out.join('\n');
    }
  });

  /* ================================================================
     14. Sleeping Bag Temperature Rating Guide
     ================================================================ */
  add({
    id: 'sleeping-bag-temperature-rating-guide',
    name: 'Sleeping Bag Temperature Rating Guide',
    group: 'General Tools',
    desc: 'Convert a bag rating into comfort, limit and extreme figures, then adjust for sleep style, pad R-value and wet or windy conditions.',
    fields: [
      { k: 'label', l: 'Rating on the label', t: 'number', v: '0' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'Celsius', opts: ['Celsius', 'Fahrenheit'], o: ['Celsius', 'Fahrenheit'] },
      { k: 'kind', l: 'What the label says', t: 'select', v: 'Comfort limit (EN 13537)', opts: ['Comfort limit (EN 13537)', 'Comfort (women)', 'Lower limit (men)', 'Extreme', 'Brand "rated to" number'], o: ['Comfort limit (EN 13537)', 'Comfort (women)', 'Lower limit (men)', 'Extreme', 'Brand "rated to" number'] },
      { k: 'sleeper', l: 'Sleep style', t: 'select', v: 'Average', opts: ['Cold sleeper', 'Average', 'Warm sleeper'], o: ['Cold sleeper', 'Average', 'Warm sleeper'] },
      { k: 'pad', l: 'Sleeping pad R-value', t: 'number', v: '3.5' },
      { k: 'conditions', l: 'Conditions', t: 'select', v: 'Dry and calm', opts: ['Dry and calm', 'Windy', 'Wet / humid', 'Wet and windy'], o: ['Dry and calm', 'Windy', 'Wet / humid', 'Wet and windy'] },
      { k: 'tent', l: 'Shelter', t: 'select', v: 'Tent', opts: ['Tent', 'Tarp / bivy', 'Open air'], o: ['Tent', 'Tarp / bivy', 'Open air'] }
    ],
    run(v) {
      const unit = uStr(v.unit) === 'Fahrenheit' ? 'F' : 'C';
      const raw = clampN(v.label, -60, 60, 0);
      const labelC = unit === 'F' ? (raw - 32) / 1.8 : raw;
      const kind = uStr(v.kind) || 'Comfort limit (EN 13537)';
      const sleeper = uStr(v.sleeper) || 'Average';
      const pad = clampN(v.pad, 0.5, 12, 3.5);
      const cond = uStr(v.conditions) || 'Dry and calm';
      const tent = uStr(v.tent) || 'Tent';
      const offsets = {
        'Comfort limit (EN 13537)': [2, -2, -18],
        'Comfort (women)': [0, -4, -20],
        'Lower limit (men)': [4, 0, -16],
        'Extreme': [22, 18, 0],
        'Brand "rated to" number': [4, 0, -14]
      };
      const off = offsets[kind] || [2, -2, -18];
      const baseComfort = labelC + off[0];
      const baseLimit = labelC + off[1];
      const baseExtreme = labelC + off[2];
      const sleeperAdj = sleeper === 'Cold sleeper' ? -5 : sleeper === 'Warm sleeper' ? 3 : 0;
      const padAdj = pad >= 5 ? 2 : pad >= 3.5 ? 0 : pad >= 2.5 ? -2 : -5;
      const condAdj = cond === 'Windy' ? -2 : cond === 'Wet / humid' ? -3 : cond === 'Wet and windy' ? -5 : 0;
      const tentAdj = tent === 'Tent' ? 0 : tent === 'Tarp / bivy' ? -2 : -4;
      const adj = sleeperAdj + padAdj + condAdj + tentAdj;
      const c = baseComfort + adj, l = baseLimit + adj, e = baseExtreme + adj;
      const toF = (x) => x * 1.8 + 32;
      const fmtT = (x) => nf(x, 1) + ' C (' + nf(toF(x), 0) + ' F)';
      const out = [];
      out.push(head('SLEEPING BAG RATING ANALYSIS'));
      out.push(kv('Label read as', kind));
      out.push(kv('Label value', nf(raw, 0) + ' ' + unit));
      out.push('');
      out.push(sub('STANDARDISED TEMPERATURES (no adjustment)'));
      out.push(kv('Comfort (T-comfort)', fmtT(baseComfort) + ' - a cold-sleeping woman stays comfortable'));
      out.push(kv('Lower limit (T-limit)', fmtT(baseLimit) + ' - a standard man in a curled position'));
      out.push(kv('Extreme', fmtT(baseExtreme) + ' - survival only, risk of hypothermia'));
      out.push(kv('Spread comfort to extreme', nf(baseComfort - baseExtreme, 0) + ' C'));
      out.push('');
      out.push(sub('ADJUSTED FOR YOUR SETUP'));
      out.push(kv('Sleep style', sleeper + ' (' + (sleeperAdj >= 0 ? '+' : '') + sleeperAdj + ' C)'));
      out.push(kv('Pad R-value ' + nf(pad, 1), (padAdj >= 0 ? '+' : '') + padAdj + ' C' + (pad < 3 ? ' - under-insulated below the bag' : '')));
      out.push(kv('Conditions', cond + ' (' + (condAdj >= 0 ? '+' : '') + condAdj + ' C)'));
      out.push(kv('Shelter', tent + ' (' + (tentAdj >= 0 ? '+' : '') + tentAdj + ' C)'));
      out.push(kv('Net adjustment', (adj >= 0 ? '+' : '') + adj + ' C'));
      out.push('');
      out.push(kv('Your comfort temperature', fmtT(c)));
      out.push(kv('Your lower limit', fmtT(l)));
      out.push(kv('Your survival limit', fmtT(e)));
      out.push(kv('Forecast you should pack for', nf(l + 2, 0) + ' C or above, with a 2 C safety margin'));
      out.push('');
      out.push(sub('BAG CATEGORY'));
      const cat = c >= 10 ? 'Summer quilt / liner' : c >= 4 ? 'Three-season (light)' : c >= -2 ? 'Three-season (standard)' : c >= -9 ? 'Cold-weather / alpine' : c >= -18 ? 'Winter expedition' : 'Polar / high-altitude';
      out.push(kv('Category', cat));
      out.push(kv('Fill recommendation', c > 2 ? '200-350 g down or synthetic' : c > -5 ? '400-600 g down' : c > -15 ? '700-900 g down' : '1000 g+ down with a draft collar'));
      out.push(kv('Shoulder girth check', 'add 10 cm over your chest measurement for layering; too tight a bag loses 3-5 C of warmth'));
      out.push('');
      out.push(sub('PAD MATCHING'));
      [1, 2, 3.5, 5, 7].forEach((R) => {
        const loss = R >= 5 ? 4 : R >= 3.5 ? 2 : R >= 2.5 ? 0 : -3;
        out.push(kv('R-value ' + nf(R, 1), 'loses about ' + nf(loss, 0) + ' C below the bag ' + bar(clamp(R / 8, 0, 1), 16)));
      });
      out.push('');
      out.push(sub('FIELD NOTES'));
      out.push('1. EN/ISO figures assume a dry bag, a closed mummy hood, a base layer and a pad of R 4 or more.');
      out.push('2. Bags lose roughly 5-10% of their loft per season of heavy use; wash with down soap and tumble dry with balls to restore it.');
      out.push('3. A damp bag can lose 5-10 C of warmth: use a waterproof stuff sack and dry the bag at every opportunity.');
      out.push('4. The extreme rating is a survival number, not a sleeping target.');
      out.push('5. Sleeping in a hat, socks and a dry base layer buys 2-4 C for almost no weight.');
      out.push('');
      out.push('Ratings are guidance, not guarantees: your metabolism, hydration, food intake and fatigue move the real number by several degrees.');
      return out.join('\n');
    }
  });

  /* ================================================================
     15. Slitherlink Puzzle Generator
     ================================================================ */
  add({
    id: 'slitherlink-puzzle-generator',
    name: 'Slitherlink Puzzle Generator',
    group: 'General Tools',
    desc: 'Generate a Slitherlink clue grid from a built-in loop construction, with clue statistics, difficulty notes and print sizing.',
    fields: [
      { k: 'w', l: 'Cells across', t: 'number', v: '6' },
      { k: 'h', l: 'Cells down', t: 'number', v: '5' },
      { k: 'difficulty', l: 'Difficulty', t: 'select', v: 'Easy', opts: ['Easy', 'Medium', 'Hard', 'Expert'], o: ['Easy', 'Medium', 'Hard', 'Expert'] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'loop-42' },
      { k: 'cellmm', l: 'Printed cell size (mm)', t: 'number', v: '15' }
    ],
    run(v) {
      const W = intN(v.w, 3, 9, 6);
      const H = intN(v.h, 3, 9, 5);
      const difficulty = uStr(v.difficulty) || 'Easy';
      const seed = uStr(v.seed) || 'loop-42';
      const cellmm = clampN(v.cellmm, 6, 40, 15);
      const inGrid = (r, c) => r >= 0 && r < H && c >= 0 && c < W;
      const density = difficulty === 'Easy' ? 0.82 : difficulty === 'Medium' ? 0.7 : difficulty === 'Hard' ? 0.6 : 0.52;
      let chosen = null;
      let attempts = 0;
      for (let a = 0; a < 60 && !chosen; a++) {
        attempts = a + 1;
        const rand = rngOf(seed + '#' + a);
        const keep = {};
        for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (rand() < density) keep[r + ',' + c] = true;
        const comps = [];
        const visited = {};
        for (let r = 0; r < H; r++) {
          for (let c = 0; c < W; c++) {
            const key = r + ',' + c;
            if (!keep[key] || visited[key]) continue;
            const comp = [];
            const q = [[r, c]];
            visited[key] = true;
            while (q.length) {
              const cur = q.pop();
              comp.push(cur);
              [[cur[0] + 1, cur[1]], [cur[0] - 1, cur[1]], [cur[0], cur[1] + 1], [cur[0], cur[1] - 1]].forEach((n) => {
                const nk = n[0] + ',' + n[1];
                if (inGrid(n[0], n[1]) && keep[nk] && !visited[nk]) { visited[nk] = true; q.push(n); }
              });
            }
            comps.push(comp);
          }
        }
        comps.sort((x, y) => y.length - x.length);
        const comp = comps[0] || [];
        if (comp.length < Math.max(4, Math.round(W * H * 0.35))) continue;
        const isIn = (r, c) => inGrid(r, c) && keep[r + ',' + c] === true;
        const onH = (r, c) => r >= 0 && r <= H && c >= 0 && c < W && (isIn(r - 1, c) !== isIn(r, c));
        const onV = (r, c) => r >= 0 && r < H && c >= 0 && c <= W && (isIn(r, c - 1) !== isIn(r, c));
        let maxDeg = 0, edgeCount = 0;
        for (let r = 0; r <= H; r++) {
          for (let c = 0; c <= W; c++) {
            let deg = 0;
            if (c < W && onH(r, c)) deg++;
            if (c > 0 && onH(r, c - 1)) deg++;
            if (r < H && onV(r, c)) deg++;
            if (r > 0 && onV(r - 1, c)) deg++;
            edgeCount += deg;
            if (deg > maxDeg) maxDeg = deg;
          }
        }
        const holes = [];
        const seenOut = {};
        const bq = [];
        for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
          if (r === 0 || c === 0 || r === H - 1 || c === W - 1) {
            const k2 = r + ',' + c;
            if (!isIn(r, c) && !seenOut[k2]) { seenOut[k2] = true; bq.push([r, c]); }
          }
        }
        while (bq.length) {
          const cur = bq.pop();
          [[cur[0] + 1, cur[1]], [cur[0] - 1, cur[1]], [cur[0], cur[1] + 1], [cur[0], cur[1] - 1]].forEach((n) => {
            const nk = n[0] + ',' + n[1];
            if (inGrid(n[0], n[1]) && !isIn(n[0], n[1]) && !seenOut[nk]) { seenOut[nk] = true; bq.push(n); }
          });
        }
        for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
          if (!isIn(r, c) && !seenOut[r + ',' + c]) holes.push([r, c]);
        }
        const clues = [];
        for (let r = 0; r < H; r++) {
          const row = [];
          for (let c = 0; c < W; c++) {
            let k = 0;
            if (isIn(r, c) !== isIn(r - 1, c)) k++;
            if (isIn(r, c) !== isIn(r + 1, c)) k++;
            if (isIn(r, c) !== isIn(r, c - 1)) k++;
            if (isIn(r, c) !== isIn(r, c + 1)) k++;
            row.push(k);
          }
          clues.push(row);
        }
        if (maxDeg <= 2 && holes.length === 0 && edgeCount / 2 > 4) {
          chosen = { clues: clues, count: comp.length, edges: edgeCount / 2, keep: keep };
        }
      }
      const out = [];
      out.push(head('SLITHERLINK PUZZLE ' + W + ' x ' + H));
      if (!chosen) {
        out.push('Could not build a clean loop for this size and seed in ' + attempts + ' attempts.');
        out.push('Try a different seed, or reduce the grid to 5 x 5 or smaller.');
        return out.join('\n');
      }
      const clues = chosen.clues;
      const totalEdges = chosen.edges || clues.reduce((a, row) => a + row.reduce((x, y) => x + y, 0), 0) / 2;
      let nz = 0, zeros = 0, fours = 0, threes = 0;
      clues.forEach((row) => row.forEach((k) => { if (k > 0) nz++; if (k === 0) zeros++; if (k === 4) fours++; if (k === 3) threes++; }));
      const insideCount = chosen.count;
      out.push(kv('Grid', W + ' columns x ' + H + ' rows of cells, ' + (W + 1) + ' x ' + (H + 1) + ' dots'));
      out.push(kv('Loop edges', String(totalEdges) + ' unit segments in one closed loop'));
      out.push(kv('Cells inside the loop', String(insideCount) + ' of ' + (W * H)));
      out.push(kv('Clues', nz + ' numbered cells, ' + zeros + ' blank cells'));
      out.push(kv('Clue mix', '4s: ' + fours + '   3s: ' + threes));
      out.push(kv('Difficulty label', difficulty + ' (clue density target ' + nf(density * 100, 0) + '%)'));
      out.push(kv('Generation attempts', String(attempts)));
      out.push('');
      out.push(sub('CLUE GRID (blank = no clue)'));
      let borderLine = '+';
      for (let c = 0; c < W; c++) borderLine += '---+';
      out.push('  ' + borderLine);
      for (let r = 0; r < H; r++) {
        let line = '  |';
        for (let c = 0; c < W; c++) {
          const k = clues[r][c];
          line += ' ' + (k === 0 ? ' ' : String(k)) + ' |';
        }
        out.push(line);
        out.push('  ' + borderLine);
      }
      out.push('');
      out.push(sub('RULES REMINDER'));
      out.push('1. Draw a single closed loop along the dotted grid lines.');
      out.push('2. The loop never crosses or branches: exactly two lines meet at every dot it uses.');
      out.push('3. A number tells you how many of that cell\'s four sides are part of the loop.');
      out.push('4. Blank cells can have any count, including zero.');
      out.push('');
      out.push(sub('STARTING LOGIC'));
      const foursCells = [], zerosCells = [], threesCells = [];
      clues.forEach((row, r) => row.forEach((k, c) => {
        if (k === 4) foursCells.push('r' + (r + 1) + 'c' + (c + 1));
        if (k === 0) zerosCells.push('r' + (r + 1) + 'c' + (c + 1));
        if (k === 3) threesCells.push('r' + (r + 1) + 'c' + (c + 1));
      }));
      out.push(kv('Start with 4s', foursCells.length ? foursCells.slice(0, 8).join(', ') + (foursCells.length > 8 ? ' ...' : '') : 'none in this grid - use the 3s'));
      out.push(kv('Rule out 0s', zerosCells.length ? zerosCells.slice(0, 8).join(', ') + (zerosCells.length > 8 ? ' ...' : '') : 'none'));
      out.push(kv('Corner 3s', threesCells.length ? threesCells.slice(0, 6).join(', ') : 'none'));
      out.push('A 3 next to a 0 or beside the border forces lines fast; 3s in a row force a "staircase" of segments.');
      out.push('');
      out.push(sub('PRINT AND SOLVE'));
      out.push(kv('Cell size', nf(cellmm, 1) + ' mm'));
      out.push(kv('Puzzle size on paper', nf(W * cellmm, 0) + ' x ' + nf(H * cellmm, 0) + ' mm plus margins'));
      out.push(kv('Line weight', 'grid 0.3 mm light grey, solution 0.8 mm dark'));
      out.push(kv('Suitable for', 'A4 portrait at this size, two puzzles per page at 12 mm cells'));
      out.push(kv('Verification', 'Every clue above is derived from the built loop, so at least one solution exists'));
      out.push('');
      out.push('The generator guarantees a valid loop, but it does not prove the puzzle has only one solution. Check uniqueness before publishing.');
      return out.join('\n');
    }
  });

  /* ================================================================
     16. Snow Day Calculator
     ================================================================ */
  add({
    id: 'snow-day-calculator',
    name: '\u2744\ufe0f Snow Day Calculator',
    group: 'General Tools',
    desc: 'Score a school-closure likelihood from snow, ice, temperature, wind, roads and district characteristics, with a factor breakdown.',
    fields: [
      { k: 'snow', l: 'Forecast snow (inches)', t: 'number', v: '6' },
      { k: 'ice', l: 'Ice or freezing rain', t: 'select', v: 'No', opts: ['No', 'Light glaze', 'Significant ice'], o: ['No', 'Light glaze', 'Significant ice'] },
      { k: 'temp', l: 'Lowest temperature (F)', t: 'number', v: '18' },
      { k: 'wind', l: 'Peak wind (mph)', t: 'number', v: '20' },
      { k: 'roads', l: 'Road conditions', t: 'select', v: 'Partly cleared', opts: ['Clear', 'Partly cleared', 'Snow covered', 'Closed / impassable'], o: ['Clear', 'Partly cleared', 'Snow covered', 'Closed / impassable'] },
      { k: 'district', l: 'District type', t: 'select', v: 'Suburban', opts: ['Urban', 'Suburban', 'Rural'], o: ['Urban', 'Suburban', 'Rural'] },
      { k: 'timing', l: 'Snow timing', t: 'select', v: 'Overnight', opts: ['Overnight', 'Early morning', 'During the day', 'After dismissal'], o: ['Overnight', 'Early morning', 'During the day', 'After dismissal'] },
      { k: 'cold', l: 'Days below freezing this week', t: 'number', v: '3' }
    ],
    run(v) {
      const snow = clampN(v.snow, 0, 60, 6);
      const ice = uStr(v.ice) || 'No';
      const temp = clampN(v.temp, -50, 60, 18);
      const wind = clampN(v.wind, 0, 100, 20);
      const roads = uStr(v.roads) || 'Partly cleared';
      const district = uStr(v.district) || 'Suburban';
      const timing = uStr(v.timing) || 'Overnight';
      const cold = intN(v.cold, 0, 14, 3);
      const f = [];
      const snowPts = snow >= 12 ? 3.6 : snow >= 8 ? 3.0 : snow >= 6 ? 2.5 : snow >= 4 ? 1.9 : snow >= 2 ? 1.1 : snow >= 1 ? 0.5 : 0;
      f.push(['Snowfall ' + nf(snow, 1) + ' in', snowPts]);
      const icePts = ice === 'Significant ice' ? 2.6 : ice === 'Light glaze' ? 1.4 : 0;
      f.push(['Ice: ' + ice.toLowerCase(), icePts]);
      const tempPts = temp <= 0 ? 1.2 : temp <= 10 ? 0.9 : temp <= 20 ? 0.5 : temp <= 28 ? 0.2 : 0;
      f.push(['Low of ' + nf(temp, 0) + ' F', tempPts]);
      const windPts = wind >= 35 ? 1.1 : wind >= 25 ? 0.7 : wind >= 15 ? 0.35 : 0;
      f.push(['Wind ' + nf(wind, 0) + ' mph', windPts]);
      const roadPts = roads === 'Closed / impassable' ? 2.4 : roads === 'Snow covered' ? 1.5 : roads === 'Partly cleared' ? 0.5 : -0.6;
      f.push(['Roads: ' + roads.toLowerCase(), roadPts]);
      const dPts = district === 'Rural' ? 0.8 : district === 'Suburban' ? 0.4 : 0;
      f.push(['District: ' + district.toLowerCase(), dPts]);
      const tPts = timing === 'Early morning' ? 1.1 : timing === 'Overnight' ? 0.7 : timing === 'During the day' ? 0.2 : -0.4;
      f.push(['Timing: ' + timing.toLowerCase(), tPts]);
      const coldPts = cold >= 5 ? 0.4 : cold >= 2 ? 0.2 : 0;
      f.push(['Cold snap ' + cold + ' day(s)', coldPts]);
      const score = f.reduce((a, b) => a + b[1], 0) - 3.1;
      const prob = clamp(1 / (1 + Math.exp(-score)), 0.01, 0.99);
      const out = [];
      out.push(head('SNOW DAY ESTIMATE'));
      out.push(kv('Chance of closure', nf(prob * 100, 0) + '%'));
      out.push(kv('Confidence', snow > 0 || ice !== 'No' ? 'moderate - driven by the heaviest factor below' : 'low - almost nothing in the forecast'));
      out.push(kv('Model score', nf(score, 2) + ' (logit; 0 = even odds)'));
      out.push(kv('Odds', nf(prob / Math.max(0.001, 1 - prob), 2) + ' : 1'));
      out.push('');
      out.push(sub('FACTOR BREAKDOWN'));
      f.forEach((row) => {
        out.push(kv(row[0], (row[1] >= 0 ? '+' : '') + nf(row[1], 2) + '  ' + bar(clamp(Math.abs(row[1]) / 3.6, 0, 1), 14)));
      });
      out.push('');
      out.push(sub('WHAT WOULD HAVE TO BE TRUE'));
      if (prob >= 0.8) out.push('- Closure is the likely call; assume buses are cancelled and plan childcare.');
      else if (prob >= 0.6) out.push('- More likely closed than open. Watch for the district message the evening before.');
      else if (prob >= 0.4) out.push('- Genuinely uncertain: a two-hour delay is the most common compromise at this score.');
      else if (prob >= 0.2) out.push('- Delay or early dismissal is more likely than a full closure.');
      else out.push('- School is likely to open; roads and timing are not severe enough.');
      out.push(kv('Threshold check', 'Districts usually close above 6-8 in of snow, or at any significant ice, regardless of temperature'));
      out.push(kv('Buses drive the decision', 'In rural districts the bus route is the constraint: unplowed secondary roads close school even when the town is clear'));
      out.push('');
      out.push(sub('SCENARIOS'));
      const rows = [['Scenario', 'Chance']];
      [[snow + 2, 'Two more inches'], [snow - 2, 'Two fewer inches'], [Math.max(0, snow * 0.5), 'Half the snow'], [snow, 'Roads fully cleared'], [snow, 'Roads snow covered']].forEach((sc) => {
        let s2 = 0;
        const sno = clampN(sc[0], 0, 60, snow);
        s2 += sno >= 12 ? 3.6 : sno >= 8 ? 3.0 : sno >= 6 ? 2.5 : sno >= 4 ? 1.9 : sno >= 2 ? 1.1 : sno >= 1 ? 0.5 : 0;
        s2 += icePts + tempPts + windPts + dPts + tPts + coldPts;
        s2 += sc[1] === 'Roads fully cleared' ? -0.6 : sc[1] === 'Roads snow covered' ? 1.5 : roadPts;
        const p2 = clamp(1 / (1 + Math.exp(-(s2 - 3.1))), 0.01, 0.99);
        rows.push([sc[1], nf(p2 * 100, 0) + '%']);
      });
      out.push(tab(rows, [-24, 8]));
      out.push('');
      out.push(sub('PREPARATION'));
      out.push('1. Charge devices and power banks; snow days often come with outages.');
      out.push('2. Keep the car off the road until plows have been through: the first two hours are when most incidents happen.');
      out.push('3. Have a fallback plan for childcare and one shelf-stable meal ready.');
      out.push('4. Refreeze risk: any ice in the forecast overrides the snow total in this model.');
      out.push('');
      out.push('This is a transparent scoring model, not an official forecast. The district\'s own announcement is the only answer that counts.');
      return out.join('\n');
    }
  });

  /* ================================================================
     17. Social Media Image Size Guide
     ================================================================ */
  const SM_SPECS = [
    ['Instagram', 'Profile photo', 320, 320, '1:1', 'Displays at 110 px; upload larger for retina'],
    ['Instagram', 'Feed square', 1080, 1080, '1:1', 'Maximum quality the app keeps'],
    ['Instagram', 'Feed portrait', 1080, 1350, '4:5', 'Tallest feed crop allowed'],
    ['Instagram', 'Story / Reel', 1080, 1920, '9:16', 'Keep text 250 px clear of the top and bottom'],
    ['Instagram', 'Carousel slide', 1080, 1350, '4:5', 'Every slide shares the first slide crop'],
    ['Facebook', 'Profile photo', 170, 170, '1:1', 'Rendered as a circle on desktop'],
    ['Facebook', 'Cover photo', 851, 315, '2.7:1', 'Mobile crops the sides'],
    ['Facebook', 'Feed link image', 1200, 630, '1.91:1', 'Same ratio as Open Graph cards'],
    ['Facebook', 'Story', 1080, 1920, '9:16', 'Safe area 1080 x 1420'],
    ['Facebook', 'Event cover', 1920, 1005, '1.91:1', 'Title sits in the lower third'],
    ['X (Twitter)', 'Profile photo', 400, 400, '1:1', 'Cropped to a circle'],
    ['X (Twitter)', 'Header', 1500, 500, '3:1', 'Profile photo covers the lower left'],
    ['X (Twitter)', 'In-stream image', 1600, 900, '16:9', 'Two images stack, three or four form a grid'],
    ['X (Twitter)', 'Card image', 1200, 628, '1.91:1', 'Used by link previews'],
    ['LinkedIn', 'Profile photo', 400, 400, '1:1', 'Circular crop, 128 px display'],
    ['LinkedIn', 'Company cover', 1584, 396, '4:1', 'Personal profiles use 1584 x 396 too'],
    ['LinkedIn', 'Feed image', 1200, 627, '1.91:1', 'Vertical crops get beaten by the feed'],
    ['YouTube', 'Thumbnail', 1280, 720, '16:9', 'Under 2 MB, JPG or PNG'],
    ['YouTube', 'Channel banner', 2560, 1440, '16:9', 'Safe area 1546 x 423 in the middle'],
    ['YouTube', 'Profile photo', 800, 800, '1:1', 'Shown at 98 px on desktop'],
    ['YouTube', 'End screen frame', 1920, 1080, '16:9', 'Leave 300 px clear at the bottom for controls'],
    ['TikTok', 'Profile photo', 200, 200, '1:1', 'Upload 500 x 500 to stay sharp'],
    ['TikTok', 'Video frame', 1080, 1920, '9:16', 'Right and bottom 120 px hold the UI'],
    ['TikTok', 'Cover image', 1080, 1920, '9:16', 'Cropped to 1:1 on the profile grid'],
    ['Pinterest', 'Standard pin', 1000, 1500, '2:3', 'The tallest ratio the feed keeps intact'],
    ['Pinterest', 'Board cover', 600, 600, '1:1', 'Square is the only stable crop'],
    ['Pinterest', 'Profile photo', 165, 165, '1:1', 'Upload 400 x 400'],
    ['WhatsApp', 'Profile photo', 640, 640, '1:1', 'Shown as a circle'],
    ['WhatsApp', 'Status', 1080, 1920, '9:16', 'Text inside the middle 80%'],
    ['WhatsApp', 'Catalogue item', 1080, 1080, '1:1', 'Square keeps crop consistent across items']
  ];
  add({
    id: 'social-media-image-size-guide',
    name: 'Social Media Image Size Guide',
    group: 'General Tools',
    desc: 'Look up the pixel size, aspect ratio and crop notes for feed, story, profile, banner and thumbnail images on the major platforms.',
    fields: [
      { k: 'platform', l: 'Platform', t: 'select', v: 'All platforms', opts: ['All platforms', 'Instagram', 'Facebook', 'X (Twitter)', 'LinkedIn', 'YouTube', 'TikTok', 'Pinterest', 'WhatsApp'], o: ['All platforms', 'Instagram', 'Facebook', 'X (Twitter)', 'LinkedIn', 'YouTube', 'TikTok', 'Pinterest', 'WhatsApp'] },
      { k: 'query', l: 'Search (asset name)', t: 'text', v: 'story' },
      { k: 'unit', l: 'Show sizes in', t: 'select', v: 'pixels', opts: ['pixels', 'pixels and mm at 300 dpi'], o: ['pixels', 'pixels and mm at 300 dpi'] }
    ],
    run(v) {
      const platform = uStr(v.platform) || 'All platforms';
      const q = uStr(v.query).toLowerCase();
      const withMm = uStr(v.unit).indexOf('mm') > 0;
      const hits = SM_SPECS.filter((r) => (platform === 'All platforms' || r[0] === platform) && (!q || (r[0] + ' ' + r[1]).toLowerCase().indexOf(q) >= 0));
      const out = [];
      out.push(head('IMAGE SIZE REFERENCE'));
      out.push(kv('Platform', platform));
      out.push(kv('Search term', q || '(none)'));
      out.push(kv('Matches', String(hits.length) + ' of ' + SM_SPECS.length + ' entries'));
      out.push('');
      if (!hits.length) {
        out.push('Nothing matched. Available assets:');
        SM_SPECS.filter((r) => platform === 'All platforms' || r[0] === platform).forEach((r) => out.push('  ' + r[0] + ' - ' + r[1] + ' (' + r[2] + ' x ' + r[3] + ')'));
        out.push('');
        out.push('Try a shorter search such as "story", "profile", "cover" or "thumbnail".');
        return out.join('\n');
      }
      const rows = [['Platform', 'Asset', 'Pixels', 'Ratio']];
      hits.forEach((r) => {
        rows.push([r[0], r[1], r[2] + ' x ' + r[3], r[4]]);
      });
      out.push(tab(rows, [-14, -20, -13, -7]));
      out.push('');
      if (withMm) {
        out.push(sub('PHYSICAL SIZE AT 300 dpi'));
        hits.slice(0, 8).forEach((r) => {
          out.push(kv(r[0] + ' ' + r[1], nf(r[2] / 300 * 25.4, 1) + ' x ' + nf(r[3] / 300 * 25.4, 1) + ' mm'));
        });
        out.push('');
      }
      out.push(sub('CROP NOTES'));
      hits.slice(0, 10).forEach((r) => {
        const g = gcd(r[2], r[3]);
        out.push('  ' + r[0] + ' ' + r[1].toLowerCase() + ': ' + r[2] + 'x' + r[3] + ' (' + (r[2] / g) + ':' + (r[3] / g) + ') - ' + r[5]);
      });
      out.push('');
      out.push(sub('EXPORT SETTINGS THAT AVOID RE-COMPRESSION'));
      out.push(kv('Feed photos', 'JPG quality 80-85, sRGB, 72 ppi metadata (ppi is ignored by the platforms)'));
      out.push(kv('Text and logos', 'PNG-24 with a transparent margin, or JPG above 90 if the background is busy'));
      out.push(kv('Stories and Reels', '1080 x 1920 exactly; anything else gets letterboxed or cropped to 9:16'));
      out.push(kv('Thumbnails', 'Keep the file under 2 MB and the important subject inside the middle 80%'));
      out.push(kv('Safety zone', 'Leave 250 px top and 350 px bottom clear on 9:16 assets for platform UI'));
      out.push('');
      out.push(sub('CHECKING A FILE BEFORE UPLOAD'));
      const first = hits[0];
      out.push(kv('Aspect check', 'For ' + first[0] + ' ' + first[1].toLowerCase() + ', width / height should be ' + nf(first[2] / first[3], 4)));
      out.push(kv('Upscale advice', 'Never upscale more than 1.5x: shoot or export at the pixel size above instead'));
      out.push(kv('Upscale check', 'If your file is ' + Math.round(first[2] * 1.5) + ' px wide or more, a downscale to ' + first[2] + ' px keeps detail'));
      out.push(kv('Print check', 'At 300 dpi this asset prints at ' + nf(first[2] / 300, 1) + ' in wide'));
      out.push('');
      out.push('Platforms change crops without notice: preview the upload in the app before scheduling, and keep a master file at 1.5x the listed size.');
      return out.join('\n');
    }
  });

  /* ================================================================
     18. Social Media Post Time Optimizer
     ================================================================ */
  add({
    id: 'social-media-post-time-optimizer',
    name: 'Social Media Post Time Optimizer',
    group: 'General Tools',
    desc: 'Turn platform posting patterns into a timezone-aware weekly schedule, with the audience-hour heatmap and a testing plan.',
    fields: [
      { k: 'platform', l: 'Platform', t: 'select', v: 'Instagram', opts: ['Instagram', 'Facebook', 'X (Twitter)', 'LinkedIn', 'YouTube', 'TikTok', 'Pinterest'], o: ['Instagram', 'Facebook', 'X (Twitter)', 'LinkedIn', 'YouTube', 'TikTok', 'Pinterest'] },
      { k: 'audience', l: 'Audience UTC offset (hours)', t: 'number', v: '5.5' },
      { k: 'mine', l: 'Your UTC offset (hours)', t: 'number', v: '5.5' },
      { k: 'posts', l: 'Posts per week', t: 'number', v: '4' },
      { k: 'weekday', l: 'Main push day', t: 'select', v: 'Tuesday', opts: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], o: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] }
    ],
    run(v) {
      const platform = uStr(v.platform) || 'Instagram';
      const aud = clampN(v.audience, -12, 14, 5.5);
      const mine = clampN(v.mine, -12, 14, 5.5);
      const posts = intN(v.posts, 1, 21, 4);
      const weekday = uStr(v.weekday) || 'Tuesday';
      const base = {
        Instagram: [[11, 0.72], [13, 0.86], [19, 1.0], [20, 0.92], [8, 0.61]],
        Facebook: [[9, 0.68], [13, 0.82], [16, 0.76], [20, 0.9], [7, 0.55]],
        'X (Twitter)': [[8, 0.88], [9, 0.79], [12, 0.94], [17, 1.0], [19, 0.71]],
        LinkedIn: [[7, 0.74], [8, 0.92], [10, 1.0], [12, 0.85], [17, 0.66]],
        YouTube: [[15, 0.8], [18, 0.95], [20, 1.0], [12, 0.7], [9, 0.58]],
        TikTok: [[7, 0.7], [12, 0.85], [19, 1.0], [21, 0.95], [15, 0.63]],
        Pinterest: [[20, 1.0], [21, 0.91], [9, 0.7], [14, 0.78], [6, 0.52]]
      };
      const slots = base[platform] || base.Instagram;
      const dowMul = { Monday: 1.0, Tuesday: 1.03, Wednesday: 1.05, Thursday: 1.06, Friday: 0.97, Saturday: 0.86, Sunday: 0.83 };
      const shift = mine - aud;
      const conv = (h) => {
        const t2 = ((h + shift) % 24 + 24) % 24;
        const hh = Math.floor(t2), mm = Math.round((t2 - hh) * 60);
        return pad2(hh) + ':' + pad2(mm);
      };
      const out = [];
      out.push(head(platform.toUpperCase() + ' POSTING PLAN'));
      out.push(kv('Audience time zone', 'UTC' + (aud >= 0 ? '+' : '') + nf(aud, 1)));
      out.push(kv('Your time zone', 'UTC' + (mine >= 0 ? '+' : '') + nf(mine, 1)));
      out.push(kv('Clock shift', (shift === 0 ? 'same clock' : (shift > 0 ? '+' : '') + nf(shift, 1) + ' h when you schedule from your desk')));
      out.push(kv('Posts per week', String(posts)));
      out.push(kv('Main push day', weekday + ' (engagement multiplier ' + nf(dowMul[weekday] || 1, 2) + 'x)'));
      out.push('');
      out.push(sub('BEST WINDOWS (audience local time)'));
      const rows = [['Audience time', 'Your clock', 'Index', 'Strength']];
      slots.forEach((s) => {
        rows.push([pad2(s[0]) + ':00', conv(s[0]), nf(s[1] * 100, 0), bar(s[1], 16)]);
      });
      out.push(tab(rows, [14, 11, 6, 18]));
      out.push('');
      out.push(sub('WEEKLY SCHEDULE'));
      const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      const startIdx = dayOrder.indexOf(weekday);
      const chosenSlots = slots.slice().sort((a, b) => b[1] - a[1]).slice(0, Math.min(posts, 5));
      for (let i = 0; i < posts; i++) {
        const day = dayOrder[(startIdx + i * 2) % 7];
        const slot = chosenSlots[i % chosenSlots.length];
        const score = slot[1] * (dowMul[day] || 1);
        out.push(kv(day, pad2(slot[0]) + ':00 audience  |  ' + conv(slot[0]) + ' your clock  |  index ' + nf(score * 100, 0) + '  ' + bar(clamp(score / 1.1, 0, 1), 12)));
      }
      out.push('');
      out.push(sub('AUDIENCE HOUR HEATMAP (audience local, # = strong)'));
      for (let h = 0; h < 24; h += 2) {
        let val = 0.12;
        slots.forEach((s) => {
          const d = Math.min(Math.abs(h - s[0]), 24 - Math.abs(h - s[0]));
          if (d <= 2) val = Math.max(val, s[1] * (1 - d * 0.22));
        });
        const n = Math.round(clamp(val, 0, 1) * 24);
        out.push('  ' + pad2(h) + ':00 ' + '#'.repeat(n) + '.'.repeat(24 - n) + '  ' + nf(val * 100, 0));
      }
      out.push('');
      out.push(sub('WHY THESE WINDOWS'));
      out.push('- Commute and lunch breaks drive the 7-9 and 12-13 peaks on most platforms.');
      out.push('- Evening leisure scrolling peaks 19-21 in the audience local time, which is why the top slot lands there.');
      out.push('- LinkedIn behaves like a work tool: weekday mornings beat evenings, and weekends underperform by 15-20%.');
      out.push('- YouTube is a watch-time platform: publishing 2-3 hours before the evening peak lets the recommendation system test the video.');
      out.push('- Timezone spread: with more than 4 hours between your audience clusters, publish twice rather than once at an average time.');
      out.push('');
      out.push(sub('TEST IT PROPERLY'));
      out.push('1. Hold content quality constant for 4 weeks; only vary the hour.');
      out.push('2. Use the same format and topic type in each slot so the comparison is fair.');
      out.push('3. Judge on reach at 24 hours, not likes in the first hour.');
      out.push('4. Move a slot only after it loses twice in a row, and log the change with a date.');
      out.push('5. Platform analytics beats any generic heatmap once you have 20+ posts: export the "followers online" panel and compare.');
      out.push('');
      out.push('These windows are reference patterns from public platform data, not a prediction of your account. Your own analytics decides after a month.');
      return out.join('\n');
    }
  });

  /* ================================================================
     19. Speedrun Split Timer
     ================================================================ */
  const parseTime = (s) => {
    const t = uStr(s).replace(/[^0-9:.]/g, '');
    if (!t) return NaN;
    const parts = t.split(':');
    let sec = 0;
    if (parts.length === 1) sec = parseFloat(parts[0]);
    else if (parts.length === 2) sec = Number(parts[0]) * 60 + parseFloat(parts[1]);
    else sec = Number(parts[0]) * 3600 + Number(parts[1]) * 60 + parseFloat(parts[2]);
    return Number.isFinite(sec) ? sec : NaN;
  };
  const fmtTime = (sec) => {
    if (!Number.isFinite(sec)) return '--:--.--';
    const s = Math.max(0, sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rest = s % 60;
    const rs = rest.toFixed(2);
    return (h > 0 ? h + ':' + pad2(m) : String(m)) + ':' + (rest < 10 ? '0' : '') + rs;
  };
  add({
    id: 'speedrun-split-timer',
    name: 'Speedrun Split Timer',
    group: 'General Tools',
    desc: 'Compare a run against a personal best split by split, with cumulative deltas, sum-of-best potential and pacing notes.',
    fields: [
      { k: 'splits', l: 'Current run splits (name time per line)', t: 'textarea', v: 'Opening 1:12.40\nLevel 1 2:48.15\nBoss 1 1:35.80\nLevel 2 3:20.55\nBoss 2 2:05.30\nFinal 4:12.10' },
      { k: 'pb', l: 'Personal best splits (same order)', t: 'textarea', v: 'Opening 1:10.85\nLevel 1 2:45.00\nBoss 1 1:32.10\nLevel 2 3:18.40\nBoss 2 2:01.75\nFinal 4:09.90' },
      { k: 'goal', l: 'Target total time', t: 'text', v: '17:00.00' }
    ],
    run(v) {
      const curLines = linesList(v.splits).map((x) => x.trim()).filter(Boolean);
      const pbLines = linesList(v.pb).map((x) => x.trim()).filter(Boolean);
      const parseLine = (line) => {
        const m = line.match(/^(.*?)[\s:=]+([0-9]+(?::[0-9]{1,2})?(?:\.[0-9]+)?)\s*$/);
        if (m && parseTime(m[2]) === parseTime(m[2])) return { name: m[1].trim() || 'Split', t: parseTime(m[2]) };
        const only = parseTime(line);
        return Number.isFinite(only) ? { name: 'Split', t: only } : null;
      };
      const cur = curLines.map(parseLine).filter(Boolean);
      const pb = pbLines.map(parseLine).filter(Boolean);
      const out = [];
      if (!cur.length) {
        out.push(head('SPEEDRUN SPLIT ANALYSIS'));
        out.push('No splits could be read. Use one line per split, for example:');
        out.push('  Opening 1:12.40');
        out.push('  Level 1 2:48.15');
        out.push('Times can be m:ss.ms or h:mm:ss.ms.');
        return out.join('\n');
      }
      const total = cur.reduce((a, b) => a + b.t, 0);
      const pbTotal = pb.reduce((a, b) => a + b.t, 0);
      const goal = parseTime(v.goal);
      const rows = [['#', 'Split', 'Time', 'Cumulative', 'PB', 'Delta']];
      let cum = 0, cumPb = 0, bestSum = 0, gains = 0, losses = 0;
      const rows2 = [];
      cur.forEach((s, i) => {
        cum += s.t;
        const p = pb[i];
        const pt = p ? p.t : null;
        if (pt) cumPb += pt;
        const delta = pt === null ? null : s.t - pt;
        if (pt !== null) {
          if (delta < 0) gains += -delta; else losses += delta;
          bestSum += Math.min(s.t, pt);
        } else {
          bestSum += s.t;
        }
        rows2.push({ i: i, name: s.name, t: s.t, cum: cum, pt: pt, delta: delta, cumPb: cumPb });
        rows.push([String(i + 1), s.name, fmtTime(s.t), fmtTime(cum), pt === null ? '-' : fmtTime(pt), delta === null ? '-' : (delta >= 0 ? '+' : '') + nf(delta, 2)]);
      });
      out.push(head('SPEEDRUN SPLIT ANALYSIS'));
      out.push(kv('Splits read', String(cur.length) + (pb.length ? ', PB list ' + pb.length + ' splits' : ', no PB list')));
      out.push(kv('Run total', fmtTime(total)));
      if (pbTotal > 0) out.push(kv('PB total', fmtTime(pbTotal) + '  (' + (total - pbTotal >= 0 ? '+' : '') + nf(total - pbTotal, 2) + ' s)'));
      out.push(kv('Sum of best segments', fmtTime(bestSum) + (pbTotal > 0 ? '  (' + nf(total - bestSum, 2) + ' s of possible gain)' : '')));
      if (Number.isFinite(goal)) out.push(kv('Goal', fmtTime(goal) + '  (' + (total <= goal ? 'already ahead by ' + nf(goal - total, 1) + ' s' : 'need ' + nf(total - goal, 2) + ' s') + ')'));
      out.push('');
      out.push(sub('SPLIT BY SPLIT'));
      out.push(tab(rows, [3, -18, 9, 11, 9, 9]));
      out.push('');
      out.push(sub('WHERE THE TIME WENT'));
      const sorted = rows2.slice().sort((a, b) => (b.delta || 0) - (a.delta || 0));
      const worst = sorted[0];
      const bestSeg = sorted.slice().sort((a, b) => (a.delta || 0) - (b.delta || 0))[0];
      if (worst && worst.delta !== null) out.push(kv('Biggest loss', worst.name + ' at +' + nf(worst.delta, 2) + ' s'));
      if (bestSeg && bestSeg.delta !== null) out.push(kv('Biggest gain', bestSeg.name + ' at ' + (bestSeg.delta <= 0 ? nf(bestSeg.delta, 2) : '+' + nf(bestSeg.delta, 2)) + ' s' + (bestSeg.delta <= 0 ? ' (faster than PB)' : '')));
      out.push(kv('Time lost vs PB', nf(losses, 2) + ' s across ' + rows2.filter((r) => r.delta > 0).length + ' splits'));
      out.push(kv('Time gained vs PB', nf(gains, 2) + ' s across ' + rows2.filter((r) => r.delta < 0).length + ' splits'));
      out.push(kv('Pace per split', fmtTime(total / cur.length) + ' average'));
      out.push(kv('Consistency', nf(rows2.reduce((a, r) => a + Math.abs((r.delta || 0)), 0) / Math.max(1, rows2.length), 2) + ' s average absolute delta'));
      out.push('');
      out.push(sub('SPLIT DIFFICULTY RANKING (share of the run)'));
      rows2.slice().sort((a, b) => b.t - a.t).forEach((r) => {
        out.push(kv(r.name, fmtTime(r.t) + '  ' + pct(safeDiv(r.t, total, 0), 1) + '  ' + bar(safeDiv(r.t, total, 0), 18)));
      });
      out.push('');
      out.push(sub('NEXT RUN PLAN'));
      if (worst && worst.delta !== null && worst.delta > 1.5) out.push('1. Practise ' + worst.name + ' in isolation: it alone gave back ' + nf(worst.delta, 1) + ' s.');
      out.push('2. Choke points: reset practice on the two splits with the highest variance before chasing a full run.');
      out.push('3. Set a "gold split" pace per segment so you can tell early whether the run is on target.');
      out.push('4. Record the run and compare inputs, not just times: the frame where time is lost is usually a missed skip.');
      out.push('5. Runs are only comparable at the same version, category and loadout.');
      out.push('');
      out.push('Simulated split board: times are analysed, not measured live. Nothing here is submitted to a leaderboard.');
      return out.join('\n');
    }
  });

  /* ================================================================
     20. Spirograph Generator
     ================================================================ */
  add({
    id: 'spirograph-generator',
    name: 'Spirograph Generator',
    group: 'General Tools',
    desc: 'Design hypotrochoid and epitrochoid curves: lobe count, period, bounding box, path length and a text preview of the pattern.',
    fields: [
      { k: 'type', l: 'Curve type', t: 'select', v: 'Hypotrochoid (inside)', opts: ['Hypotrochoid (inside)', 'Epitrochoid (outside)'], o: ['Hypotrochoid (inside)', 'Epitrochoid (outside)'] },
      { k: 'R', l: 'Fixed ring radius R', t: 'number', v: '96' },
      { k: 'r', l: 'Rolling wheel radius r', t: 'number', v: '36' },
      { k: 'd', l: 'Pen offset from wheel centre d', t: 'number', v: '60' },
      { k: 'turns', l: 'Revolutions to draw', t: 'number', v: '3' },
      { k: 'size', l: 'Canvas width (px)', t: 'number', v: '900' }
    ],
    run(v) {
      const isEpi = uStr(v.type).indexOf('Epi') === 0;
      const R = clampN(v.R, 5, 500, 96);
      const r = clampN(v.r, 1, 500, 36);
      const d = clampN(v.d, 0, 500, 60);
      const turns = clampN(v.turns, 0.25, 60, 3);
      const W = clampN(v.size, 200, 6000, 900);
      const g = gcd(Math.round(R), Math.round(r));
      const lobes = Math.max(1, Math.round(R / g));
      const closeRevs = Math.max(1, Math.round(r / g));
      const steps = Math.max(120, Math.round(turns * 360 / 0.5));
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, len = 0;
      let px = 0, py = 0;
      for (let i = 0; i <= steps; i++) {
        const t = turns * 2 * Math.PI * i / steps;
        const k = isEpi ? (R + r) : (R - r);
        const x = k * Math.cos(t) + d * Math.cos(k / r * t);
        const y = k * Math.sin(t) - d * Math.sin(k / r * t);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (i > 0) len += Math.hypot(x - px, y - py);
        px = x; py = y;
      }
      const bw = maxX - minX, bh = maxY - minY;
      const scale = W / Math.max(1, bw);
      const out = [];
      out.push(head('SPIROGRAPH DESIGN'));
      out.push(kv('Curve', isEpi ? 'Epitrochoid - wheel rolls outside the ring' : 'Hypotrochoid - wheel rolls inside the ring'));
      out.push(kv('Radii', 'R = ' + nf(R, 1) + ', r = ' + nf(r, 1) + ', d = ' + nf(d, 1)));
      out.push(kv('Ratio R : r', nf(R / r, 4) + '  (' + Math.round(R / g) + ':' + Math.round(r / g) + ')'));
      out.push(kv('Closed figure', lobes + ' lobe(s); the wheel goes round ' + closeRevs + ' time(s) before the curve repeats'));
      out.push(kv('Revolutions drawn', nf(turns, 2) + (Math.abs(turns - closeRevs) < 0.01 ? ' - exactly one closed figure' : ' - ' + (turns > closeRevs ? 'overlapping repeats' : 'partial figure'))));
      out.push('');
      out.push(sub('GEOMETRY'));
      out.push(kv('Bounding box', nf(bw, 1) + ' x ' + nf(bh, 1) + ' design units'));
      out.push(kv('Outer radius', nf(Math.max(Math.abs(maxX), Math.abs(minX), Math.abs(maxY), Math.abs(minY)), 1)));
      out.push(kv('Curve length', nf(len, 0) + ' units  =  ' + nf(len / Math.max(1, bw) * 100, 0) + '% of the bounding width'));
      out.push(kv('Scale to canvas', 'x' + nf(scale, 3) + ' -> ' + Math.round(W) + ' x ' + Math.round(bh * scale) + ' px'));
      out.push(kv('Segments to draw', String(steps) + ' points (' + nf(turns * 360 / steps, 2) + ' degrees of t per step)'));
      out.push(kv('Smoothest sample step', nf(Math.max(1, Math.round(len / steps)), 2) + ' units between points'));
      out.push('');
      out.push(sub('TEXT PREVIEW'));
      const cols = 60;
      const rowsN = Math.round(cols * (bh / Math.max(1, bw)) / 2.1);
      const Hc = clamp(rowsN, 10, 30);

      const grid = [];
      for (let rr = 0; rr < Hc; rr++) grid.push(new Array(cols).fill(' '));
      for (let i = 0; i <= steps; i++) {
        const t = turns * 2 * Math.PI * i / steps;
        const k = isEpi ? (R + r) : (R - r);
        const x = k * Math.cos(t) + d * Math.cos(k / r * t);
        const y = k * Math.sin(t) - d * Math.sin(k / r * t);
        const cx = Math.round((x - minX) / Math.max(1e-9, bw) * (cols - 1));
        const cy = Math.round((y - minY) / Math.max(1e-9, bh) * (Hc - 1));
        if (cy >= 0 && cy < Hc && cx >= 0 && cx < cols) {
          grid[cy][cx] = '.';
        }
      }
      for (let i = 0; i < 12; i++) {
        const t = i / 12 * Math.PI * 2;
        const k = isEpi ? (R + r) : (R - r);
        const x = k * Math.cos(t) + d * Math.cos(k / r * t);
        const y = k * Math.sin(t) - d * Math.sin(k / r * t);
        const cx = Math.round((x - minX) / Math.max(1e-9, bw) * (cols - 1));
        const cy = Math.round((y - minY) / Math.max(1e-9, bh) * (Hc - 1));
        if (cy >= 0 && cy < Hc && cx >= 0 && cx < cols) grid[cy][cx] = '@';
      }
      grid.forEach((row) => out.push(row.join('').replace(/\s+$/, '')));
      out.push('');
      out.push(sub('RENDERING'));
      out.push(kv('SVG path', 'M x0 y0 then L to each following point, or use a single polyline with ' + steps + ' vertices'));
      out.push(kv('Stroke', '1.5 px round cap, single colour, no fill; set vector-effect="non-scaling-stroke" if you scale the viewBox'));
      out.push(kv('Layering', 'Up to three pens: offset each by d +/- 8 and shift the colour hue by 40 degrees'));
      out.push(kv('Suggested palette', '#1b2a41 background, #f4d35e, #ee964b, #28afb0 for the three pens'));
      out.push(kv('PNG export', 'Render at 2x the target size and downsample for anti-aliasing'));
      out.push(kv('Print check', 'At ' + Math.round(W) + ' px and 300 dpi the figure prints at ' + nf(W / 300, 2) + ' in wide'));
      out.push('');
      out.push(sub('PATTERN TIPS'));
      out.push('- Lobe count is r / gcd(R, r): to change the number of petals, change r, not R.');
      out.push('- d close to r gives tight cusps and a sharp, star-like outline; d larger than r gives rounded loops.');
      out.push('- R / r near a simple fraction (2, 3, 2.5) closes quickly and reads cleanly at small sizes.');
      out.push('- For a nested set, keep R and r fixed and vary d by 5-10 units per layer.');
      out.push('');
      out.push('Coordinates are mathematical units centred on the ring; nothing is uploaded and the curve is computed locally.');
      return out.join('\n');
    }
  });

  /* ================================================================
     21. Storage Unit Size Calculator
     ================================================================ */
  add({
    id: 'storage-unit-size-calculator',
    name: 'Storage Unit Size Calculator',
    group: 'General Tools',
    desc: 'Estimate the storage volume of your inventory, then match it to a self-storage unit from 5x5 to 10x30.',
    fields: [
      { k: 'items', l: 'Inventory (item, quantity)', t: 'textarea', v: 'Sofa, 1\nQueen bed, 1\nDining table, 1\nBoxes, 25\nWardrobe, 1\nFridge, 1\nBicycle, 1' },
      { k: 'pack', l: 'Packing style', t: 'select', v: 'Loosely packed', opts: ['Loosely packed', 'Average', 'Tightly stacked'], o: ['Loosely packed', 'Average', 'Tightly stacked'] },
      { k: 'access', l: 'Need aisle access to items', t: 'select', v: 'Occasional', opts: ['Frequent', 'Occasional', 'None'], o: ['Frequent', 'Occasional', 'None'] },
      { k: 'months', l: 'Months in storage', t: 'number', v: '6' },
      { k: 'rate', l: 'Monthly rate per 50 sq ft unit', t: 'number', v: '145' }
    ],
    run(v) {
      const VOL = {
        sofa: 50, couch: 60, 'queen bed': 60, bed: 50, mattress: 30, 'dining table': 35, table: 25,
        chair: 8, boxes: 1.5, box: 1.5, wardrobe: 40, fridge: 30, refrigerator: 30, washing: 25,
        dryer: 20, bicycle: 15, bike: 15, desk: 20, bookshelf: 25, shelf: 20, tv: 10, television: 10,
        dresser: 20, cabinet: 15, luggage: 5, suitcase: 5, piano: 60, treadmill: 40, armchair: 25,
        lamp: 3, dishes: 2, clothes: 3, tools: 4, lawnmower: 15, kayak: 25, crib: 15
      };
      const lines = linesList(v.items).map((x) => x.trim()).filter(Boolean);
      const pack = uStr(v.pack) || 'Loosely packed';
      const access = uStr(v.access) || 'Occasional';
      const months = intN(v.months, 1, 120, 6);
      const rate = clampN(v.rate, 0, 5000, 145);
      const packMul = pack === 'Loosely packed' ? 1.25 : pack === 'Tightly stacked' ? 0.95 : 1.1;
      const accessMul = access === 'Frequent' ? 1.3 : access === 'Occasional' ? 1.1 : 1;
      const entries = [];
      let rawVol = 0, itemCount = 0;
      lines.forEach((line) => {
        const m = line.match(/^(.*?)[,;x*]\s*([0-9]+)\s*$/i) || line.match(/^([0-9]+)\s*[x*]\s*(.*)$/i);
        let name = line, qty = 1;
        if (m && /^[0-9]+$/.test(m[2] || '')) { name = m[1].trim(); qty = clampN(m[2], 1, 999, 1); }
        else if (m && /^[0-9]+$/.test(m[1] || '')) { qty = clampN(m[1], 1, 999, 1); name = m[2].trim(); }
        const key = Object.keys(VOL).find((k) => name.toLowerCase().indexOf(k) >= 0);
        const unitVol = key ? VOL[key] : 15;
        entries.push({ name: name.slice(0, 22), qty: qty, vol: unitVol * qty, matched: !!key });
        rawVol += unitVol * qty;
        itemCount += qty;
      });
      const needVol = rawVol * packMul * accessMul;
      const units = [
        { name: '5 x 5 (25 sq ft)', vol: 200, note: 'closet - boxes and small furniture' },
        { name: '5 x 10 (50 sq ft)', vol: 400, note: 'studio - one room of furniture' },
        { name: '10 x 10 (100 sq ft)', vol: 800, note: 'two-bedroom flat, packed' },
        { name: '10 x 15 (150 sq ft)', vol: 1200, note: 'two-bedroom house with appliances' },
        { name: '10 x 20 (200 sq ft)', vol: 1600, note: 'three-bedroom house' },
        { name: '10 x 30 (300 sq ft)', vol: 2400, note: 'four-bedroom house or a garage' }
      ];
      const fit = units.find((u) => u.vol >= needVol) || units[units.length - 1];
      const out = [];
      out.push(head('STORAGE UNIT RECOMMENDATION'));
      out.push(kv('Items listed', itemCount + ' across ' + entries.length + ' line(s)'));
      out.push(kv('Raw volume', nf(rawVol, 0) + ' cu ft'));
      out.push(kv('Packing factor', 'x' + nf(packMul, 2) + ' (' + pack.toLowerCase() + ')'));
      out.push(kv('Access factor', 'x' + nf(accessMul, 2) + ' (' + access.toLowerCase() + ' access)'));
      out.push(kv('Volume to plan for', nf(needVol, 0) + ' cu ft  =  ' + nf(needVol * 0.0283168, 1) + ' cu m'));
      out.push('');
      out.push(sub('RECOMMENDED UNIT'));
      out.push(kv('Unit', fit.name));
      out.push(kv('Capacity', fit.vol + ' cu ft - ' + fit.note));
      out.push(kv('Fill level', pct(needVol / fit.vol, 0) + '  ' + bar(needVol / fit.vol, 20)));
      out.push(kv('Spare room', nf(fit.vol - needVol, 0) + ' cu ft (' + nf((fit.vol - needVol) / fit.vol * 100, 0) + '%)'));
      out.push(kv('Cost', money(rate * months, '$', 0) + ' for ' + months + ' months at the entered rate'));
      out.push(kv('Transport note', 'A 5 x 10 holds roughly 1 pickup load; 10 x 20 needs a 20 ft truck'));
      out.push('');
      out.push(sub('UNIT COMPARISON'));
      const rows = [['Unit', 'Capacity', 'Fill', 'Fits?']];
      units.forEach((u) => {
        rows.push([u.name, u.vol + ' cu ft', nf(needVol / u.vol * 100, 0) + '%', needVol <= u.vol ? 'yes' : 'too small']);
      });
      out.push(tab(rows, [-18, 11, 7, 10]));
      out.push('');
      out.push(sub('WHAT TAKES THE SPACE'));
      entries.sort((a, b) => b.vol - a.vol).slice(0, 8).forEach((e) => {
        out.push(kv(e.name + ' x' + e.qty, nf(e.vol, 0) + ' cu ft  ' + pct(safeDiv(e.vol, Math.max(1, rawVol), 0), 0) + '  ' + bar(safeDiv(e.vol, Math.max(1, rawVol), 0), 14)));
      });
      if (entries.some((e) => !e.matched)) out.push('Unrecognised items were costed at 15 cu ft each; edit the name to match a category for a tighter estimate.');
      out.push('');
      out.push(sub('PACKING ADVICE'));
      out.push('1. Put sofas and mattresses on end along the side walls and stand the mattress upright - it halves its footprint.');
      out.push('2. Stack boxes two deep on top of a mattress or inside a wardrobe to use vertical space.');
      out.push('3. Leave a 60 cm walkway down the middle if you need occasional access; that is already included in the access factor.');
      out.push('4. Label boxes by room on the side you will see from the walkway, not the top.');
      out.push('5. Use 1.5 cu ft book boxes for books (they are heavy) and 3 cu ft boxes for light items.');
      out.push('6. Never store anything with a battery, fuel, paint or food residue.');
      out.push('');
      out.push('Rules of thumb: 10 boxes fill a wardrobe, a three-seat sofa takes as much room as 30 boxes, and anything over about 85% fill makes the last items impossible to reach.');
      return out.join('\n');
    }
  });

  /* ================================================================
     22. Sudoku Generator & Solver
     ================================================================ */
  add({
    id: 'sudoku-generator-solver',
    name: 'Sudoku Generator & Solver',
    group: 'General Tools',
    desc: 'Generate a puzzle or solve the grid you paste in, with a difficulty read, solution and candidate analysis.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'Generate a puzzle', opts: ['Generate a puzzle', 'Solve my grid'], o: ['Generate a puzzle', 'Solve my grid'] },
      { k: 'grid', l: 'Your grid (81 characters, 0 or . for blanks)', t: 'textarea', v: '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79' },
      { k: 'difficulty', l: 'Difficulty (generate mode)', t: 'select', v: 'Medium', opts: ['Easy', 'Medium', 'Hard', 'Expert'], o: ['Easy', 'Medium', 'Hard', 'Expert'] },
      { k: 'symmetry', l: 'Clue symmetry', t: 'select', v: 'Rotational', opts: ['None', 'Rotational', 'Horizontal', 'Vertical'], o: ['None', 'Rotational', 'Horizontal', 'Vertical'] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'sudoku-7' }
    ],
    run(v) {
      const mode = uStr(v.mode) || 'Generate a puzzle';
      const difficulty = uStr(v.difficulty) || 'Medium';
      const symmetry = uStr(v.symmetry) || 'Rotational';
      const seed = uStr(v.seed) || 'sudoku-7';
      const solve = (grid) => {
        const idx = grid.indexOf(0);
        if (idx < 0) return true;
        const r = Math.floor(idx / 9), c = idx % 9;
        for (let n = 1; n <= 9; n++) {
          let ok = true;
          for (let i = 0; i < 9; i++) {
            if (grid[r * 9 + i] === n || grid[i * 9 + c] === n) { ok = false; break; }
          }
          if (ok) {
            const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
            for (let i = 0; i < 3 && ok; i++) for (let j = 0; j < 3; j++) if (grid[(br + i) * 9 + bc + j] === n) { ok = false; break; }
          }
          if (!ok) continue;
          grid[idx] = n;
          if (solve(grid)) return true;
          grid[idx] = 0;
        }
        return false;
      };
      const countSolutions = (grid, limit) => {
        const idx = grid.indexOf(0);
        if (idx < 0) return 1;
        let total = 0;
        const r = Math.floor(idx / 9), c = idx % 9;
        for (let n = 1; n <= 9; n++) {
          let ok = true;
          for (let i = 0; i < 9; i++) if (grid[r * 9 + i] === n || grid[i * 9 + c] === n) { ok = false; break; }
          if (ok) {
            const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
            for (let i = 0; i < 3 && ok; i++) for (let j = 0; j < 3; j++) if (grid[(br + i) * 9 + bc + j] === n) { ok = false; break; }
          }
          if (!ok) continue;
          grid[idx] = n;
          total += countSolutions(grid, limit - total);
          grid[idx] = 0;
          if (total >= limit) break;
        }
        return total;
      };
      const out = [];
      let puzzle, solution;
      if (mode.indexOf('Solve') === 0) {
        const cleaned = String(v.grid || '').replace(/[^0-9.]/g, '');
        const chars = cleaned.length === 81 ? cleaned : '';
        if (!chars) {
          out.push(head('SUDOKU'));
          out.push('The grid needs exactly 81 cells using digits and dots. You entered ' + cleaned.length + '.');
          out.push('');
          out.push('Paste nine rows of nine characters, for example:');
          out.push('  53..7....');
          out.push('  6..195...');
          out.push('  ...');
          out.push('or one 81-character string with 0 for a blank cell.');
          return out.join('\n');
        }
        puzzle = chars.split('').map((ch) => (ch === '.' || ch === '0' ? 0 : Number(ch)));
        const given = puzzle.slice();
        const work = puzzle.slice();
        const ok = solve(work);
        if (!ok) {
          out.push(head('SUDOKU SOLVER'));
          out.push(kv('Result', 'No solution - the givens contradict each other somewhere'));
          out.push(kv('Givens', String(given.filter((x) => x > 0).length)));
          out.push('');
          out.push('Common causes: two identical digits in a row, column or 3x3 box, or a digit that leaves a cell with no candidates.');
          return out.join('\n');
        }
        solution = work;
      } else {
        const rand = rngOf(seed);
        const base = [];
        for (let i = 0; i < 81; i++) base.push(0);
        const digits = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], rand);
        for (let i = 0; i < 81; i++) {
          if (base[i] === 0) {
            const order = shuffled(digits, rand);
            for (const n of order) {
              const trial = base.slice();
              trial[i] = n;
              const ok = (() => {
                const r = Math.floor(i / 9), c = i % 9;
                for (let x = 0; x < 9; x++) if (trial[r * 9 + x] === n && x !== c) return false;
                for (let x = 0; x < 9; x++) if (trial[x * 9 + c] === n && x !== r) return false;
                const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
                for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (trial[(br + a) * 9 + bc + b] === n) return false;
                return true;
              })();
              if (ok) { base[i] = n; break; }
            }
          }
        }
        const full = base.indexOf(0) < 0 ? base : (() => { const w = base.slice(); solve(w); return w; })();
        solution = full.slice();
        const target = difficulty === 'Easy' ? 42 : difficulty === 'Medium' ? 34 : difficulty === 'Hard' ? 28 : 24;
        const work = full.slice();
        const order = shuffled(Array.from({ length: 81 }, (_, i) => i), rand);
        let clues = 81;
        for (const pos of order) {
          if (clues <= target) break;
          const mirror = 80 - pos;
          const group = symmetry === 'Rotational' ? [pos, mirror] : symmetry === 'Horizontal' ? [pos, Math.floor(pos / 9) * 9 + (8 - (pos % 9))] : symmetry === 'Vertical' ? [pos, (8 - Math.floor(pos / 9)) * 9 + (pos % 9)] : [pos];
          const uniq = group.filter((p, i) => group.indexOf(p) === i && work[p] !== 0);
          if (!uniq.length) continue;
          const backup = uniq.map((p) => work[p]);
          uniq.forEach((p) => { work[p] = 0; });
          const test = work.slice();
          if (countSolutions(test, 2) !== 1) {
            uniq.forEach((p, i) => { work[p] = backup[i]; });
          } else {
            clues -= uniq.length;
          }
        }
        puzzle = work;
      }
      const render = (arr) => {
        const lines = [];
        for (let r = 0; r < 9; r++) {
          if (r > 0 && r % 3 === 0) lines.push('  +-------+-------+-------+');
          let line = '  |';
          for (let c = 0; c < 9; c++) {
            const val = arr[r * 9 + c];
            line += ' ' + (val ? String(val) : '.');
            if (c % 3 === 2) line += ' |';
          }
          lines.push(line);
        }
        return lines.join('\n');
      };
      const givens = puzzle.filter((x) => x > 0).length;
      const solCheck = puzzle.slice();
      const unique = countSolutions(solCheck, 2);
      out.push(head('SUDOKU ' + (mode.indexOf('Solve') === 0 ? 'SOLVER' : 'GENERATOR')));
      out.push(kv('Mode', mode));
      out.push(kv('Givens', String(givens) + ' of 81 (' + nf(givens / 81 * 100, 0) + '% filled)'));
      out.push(kv('Difficulty read', givens >= 40 ? 'easy' : givens >= 32 ? 'medium' : givens >= 26 ? 'hard' : 'expert'));
      out.push(kv('Solutions found', unique === 1 ? 'exactly one - a proper puzzle' : unique > 1 ? 'more than one - additional solutions exist' : 'none'));
      out.push('');
      out.push(sub('PUZZLE'));
      out.push(render(puzzle));
      out.push('');
      out.push(sub('SOLUTION'));
      out.push(render(solution));
      out.push('');
      out.push(sub('PENCIL MARKS STILL OPEN'));
      const rows = [];
      let openCells = 0, singles = 0;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (puzzle[r * 9 + c] !== 0) continue;
          openCells++;
          const cands = [];
          for (let n = 1; n <= 9; n++) {
            let ok = true;
            for (let i = 0; i < 9; i++) if (puzzle[r * 9 + i] === n || puzzle[i * 9 + c] === n) { ok = false; break; }
            if (ok) {
              const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
              for (let a = 0; a < 3 && ok; a++) for (let b = 0; b < 3; b++) if (puzzle[(br + a) * 9 + bc + b] === n) { ok = false; break; }
            }
            if (ok) cands.push(n);
          }
          if (cands.length === 1) { singles++; rows.push(['r' + (r + 1) + 'c' + (c + 1), '1', String(cands[0])]); }
        }
      }
      out.push(kv('Blank cells', String(openCells)));
      out.push(kv('Naked singles from the givens', String(singles) + ' cells can be filled immediately'));
      if (rows.length) out.push(tab([['Cell', 'Candidates', 'Value']].concat(rows.slice(0, 10)), [-8, 11, 7]));
      out.push('');
      out.push(sub('PRINT'));
      out.push(kv('Puzzle sheet', 'Nine 3x3 boxes on a 180 mm grid, 8 mm cell borders, 0.3 mm inner lines and 0.8 mm box lines'));
      out.push(kv('Answer key', 'Print the solution on the back or a second page, scaled to 60%'));
      out.push(kv('Accessibility', 'Use dark grey rather than pure black for givens and a different weight for user entries'));
      out.push('');
      out.push('The generator removes clues only while the puzzle keeps a single solution, so generated puzzles are always fair. Solved grids are checked with the same uniqueness test.');
      return out.join('\n');
    }
  });

  /* ================================================================
     23. Tent Footprint Size Calculator
     ================================================================ */
  add({
    id: 'tent-footprint-size-calculator',
    name: 'Tent Footprint Size Calculator',
    group: 'General Tools',
    desc: 'Size a groundsheet under a tent: footprint dimensions, area, setback, hem allowance, cut list and packed weight.',
    fields: [
      { k: 'len', l: 'Tent floor length', t: 'number', v: '220' },
      { k: 'wid', l: 'Tent floor width', t: 'number', v: '140' },
      { k: 'unit', l: 'Units', t: 'select', v: 'centimetres', opts: ['centimetres', 'inches', 'feet'], o: ['centimetres', 'inches', 'feet'] },
      { k: 'setback', l: 'Setback per side', t: 'number', v: '8' },
      { k: 'hem', l: 'Hem allowance per side', t: 'number', v: '2' },
      { k: 'material', l: 'Material', t: 'select', v: 'Tyvek / polycro 1.5 oz', opts: ['Tyvek / polycro 1.5 oz', 'Ripstop nylon 1.9 oz', 'Polyethylene 3 mil', 'Custom fabric'], o: ['Tyvek / polycro 1.5 oz', 'Ripstop nylon 1.9 oz', 'Polyethylene 3 mil', 'Custom fabric'] }
    ],
    run(v) {
      const unit = uStr(v.unit) || 'centimetres';
      const f = (x) => (unit === 'inches' ? x * 2.54 : unit === 'feet' ? x * 30.48 : x);
      const back = (x) => (unit === 'inches' ? x / 2.54 : unit === 'feet' ? x / 30.48 : x);
      const uLabel = unit === 'inches' ? 'in' : unit === 'feet' ? 'ft' : 'cm';
      const L = f(clampN(v.len, 20, 1000, 220));
      const W = f(clampN(v.wid, 20, 1000, 140));
      const sb = f(clampN(v.setback, 0, 60, 8));
      const hem = f(clampN(v.hem, 0, 20, 2));
      const mat = uStr(v.material) || 'Tyvek / polycro 1.5 oz';
      const ozPerYd = mat.indexOf('1.5') >= 0 ? 1.5 : mat.indexOf('1.9') >= 0 ? 1.9 : mat.indexOf('3 mil') >= 0 ? 4.4 : 2.0;
      const fpL = Math.max(10, L - 2 * sb);
      const fpW = Math.max(10, W - 2 * sb);
      const cutL = fpL + 2 * hem;
      const cutW = fpW + 2 * hem;
      const areaM2 = (fpL / 100) * (fpW / 100);
      const tentArea = (L / 100) * (W / 100);
      const weightG = (cutL / 91.44) * (cutW / 91.44) * ozPerYd * 28.3495;
      const out = [];
      out.push(head('FOOTPRINT SPEC'));
      out.push(kv('Tent floor', nf(back(L), 1) + ' x ' + nf(back(W), 1) + ' ' + uLabel + '  (' + nf(tentArea, 2) + ' sq m)'));
      out.push(kv('Setback per side', nf(back(sb), 1) + ' ' + uLabel));
      out.push(kv('Footprint finished size', nf(back(fpL), 1) + ' x ' + nf(back(fpW), 1) + ' ' + uLabel));
      out.push(kv('Footprint area', nf(areaM2, 2) + ' sq m  =  ' + nf(areaM2 / 0.092903, 1) + ' sq ft'));
      out.push(kv('Coverage of tent floor', pct(areaM2 / Math.max(0.01, tentArea), 1)));
      out.push('');
      out.push(sub('CUT LIST'));
      out.push(kv('Cut size (incl. hem)', nf(back(cutL), 1) + ' x ' + nf(back(cutW), 1) + ' ' + uLabel));
      out.push(kv('Hem allowance', nf(back(hem), 1) + ' ' + uLabel + ' per side, folded once'));
      out.push(kv('Material', mat + ' at ' + nf(ozPerYd, 1) + ' oz/sq yd'));
      out.push(kv('Estimated weight', nf(weightG, 0) + ' g  (' + nf(weightG / 28.3495, 2) + ' oz)'));
      out.push(kv('Diagonal', nf(Math.sqrt(sq(fpL) + sq(fpW)) / (unit === 'inches' ? 2.54 : unit === 'feet' ? 30.48 : 1), 1) + ' ' + uLabel));
      out.push(kv('Fits a tarp?', Math.sqrt(sq(fpL) + sq(fpW)) < 400 ? 'yes, a 4 x 4 m tarp will cover it with tie-outs' : 'large footprint - check the tarp size before buying'));
      out.push('');
      out.push(sub('WHY THE SETBACK MATTERS'));
      out.push('- A footprint that is exactly the tent floor size catches rain in the gap between fly and floor.');
      out.push('- Sinking the footprint 5-10 cm inside the floor edge keeps water running under the tent, not into it.');
      out.push('- Too much setback (over 15 cm) leaves the floor edge unprotected where abrasion happens.');
      out.push('- On rocky ground, the footprint takes the puncture risk instead of the floor, which is the whole point.');
      out.push('');
      out.push(sub('MATERIAL OPTIONS'));
      const opts2 = [['Tyvek HomeWrap', 1.8, 'cheap, stiff, crinkles at first', 0.9], ['Polycro window film', 1.0, 'lightest, fragile, replace yearly', 0.6], ['Ripstop nylon 1.9 oz', 1.9, 'durable, needs a hem and seam seal', 1.0], ['3 mil polyethylene', 4.4, 'heavy but nearly free', 1.3]];
      opts2.forEach((o) => {
        const w2 = (cutL / 91.44) * (cutW / 91.44) * o[1] * 28.3495;
        out.push(kv(o[0], nf(w2, 0) + ' g - ' + o[2] + '  ' + pct(o[3], 0) + ' of the reference price'));
      });
      out.push('');
      out.push(sub('MAKING IT'));
      out.push('1. Cut a paper template at the finished size first and test it under the tent on flat ground.');
      out.push('2. Mark the corners with a heat-resistant pen; tyvek shrinks slightly under an iron.');
      out.push('3. Fold a 1-2 cm hem and either sew with a zigzag or bond with a hot iron over baking paper.');
      out.push('4. Add 6 grommet-free tie loops if you want to stake the footprint to the tent corners.');
      out.push('5. Seal any seam with silicone if the material is nylon, and mark the top side with a small dot.');
      out.push('');
      out.push('Use a footprint as a floor protector and moisture barrier; it is not a bathtub and should never be staked above the tent floor edge.');
      return out.join('\n');
    }
  });

  /* ================================================================
     24. Tessellation Generator
     ================================================================ */
  add({
    id: 'tessellation-generator',
    name: 'Tessellation Generator',
    group: 'General Tools',
    desc: 'Plan a repeating tessellation: tile geometry, counts, coverage, gap allowance, palette and printable SVG size.',
    fields: [
      { k: 'tile', l: 'Tile', t: 'select', v: 'Hexagon', opts: ['Square', 'Equilateral triangle', 'Hexagon', 'Rhombus', 'Triangular + hexagon mix'], o: ['Square', 'Equilateral triangle', 'Hexagon', 'Rhombus', 'Triangular + hexagon mix'] },
      { k: 'cols', l: 'Columns', t: 'number', v: '8' },
      { k: 'rows', l: 'Rows', t: 'number', v: '6' },
      { k: 'side', l: 'Tile side length (mm)', t: 'number', v: '20' },
      { k: 'gap', l: 'Gap between tiles (mm)', t: 'number', v: '1' },
      { k: 'edge', l: 'Edge treatment', t: 'select', v: 'Solid stroke', opts: ['None', 'Solid stroke', 'Double outline', 'Dashed'], o: ['None', 'Solid stroke', 'Double outline', 'Dashed'] },
      { k: 'palette', l: 'Palette', t: 'select', v: 'Teal and sand', opts: ['Mono grey', 'Teal and sand', 'Warm three-tone', 'Random per tile'], o: ['Mono grey', 'Teal and sand', 'Warm three-tone', 'Random per tile'] }
    ],
    run(v) {
      const tile = uStr(v.tile) || 'Hexagon';
      const cols = intN(v.cols, 1, 60, 8);
      const rows = intN(v.rows, 1, 60, 6);
      const side = clampN(v.side, 2, 200, 20);
      const gap = clampN(v.gap, 0, 10, 1);
      const edge = uStr(v.edge) || 'Solid stroke';
      const paletteName = uStr(v.palette) || 'Teal and sand';
      const palettes = {
        'Mono grey': ['#f5f5f5', '#d9d9d9', '#b3b3b3', '#808080'],
        'Teal and sand': ['#0f4c5c', '#2a9d8f', '#e9c46a', '#f4f1de'],
        'Warm three-tone': ['#7f2a3c', '#d1495b', '#edae49', '#f5e6c8'],
        'Random per tile': ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51']
      };
      const pal = palettes[paletteName] || palettes['Teal and sand'];
      const geo = {
        Square: { area: sq(side), per: 4 * side, h: side },
        'Equilateral triangle': { area: Math.sqrt(3) / 4 * sq(side), per: 3 * side, h: side * Math.sqrt(3) / 2 },
        Hexagon: { area: 3 * Math.sqrt(3) / 2 * sq(side), per: 6 * side, h: side * Math.sqrt(3) },
        Rhombus: { area: side * side * Math.sin(60 * D2R), per: 4 * side, h: side * Math.sin(60 * D2R) },
        'Triangular + hexagon mix': { area: 3 * Math.sqrt(3) / 2 * sq(side) + 6 * (Math.sqrt(3) / 4 * sq(side)), per: 6 * side, h: side * Math.sqrt(3) }
      };
      const g = geo[tile] || geo.Hexagon;
      const count = cols * rows;
      const stepX = tile === 'Hexagon' ? side * 1.5 : tile === 'Rhombus' ? side * Math.cos(60 * D2R) : side;
      const stepY = tile === 'Hexagon' ? g.h : g.h;
      const usableW = (cols - 1) * (stepX + gap) + side * 2;
      const usableH = (rows - 1) * (stepY + gap) + g.h;
      const tileAreaCm = g.area / 100;
      const totalAreaCm = tileAreaCm * count;
      const sheetArea = (usableW / 10) * (usableH / 10);
      const cover = safeDiv(totalAreaCm, sheetArea, 0);
      const out = [];
      out.push(head('TESSELLATION PLAN'));
      out.push(kv('Tile', tile));
      out.push(kv('Grid', cols + ' columns x ' + rows + ' rows = ' + grp(count, 0) + ' tiles'));
      out.push(kv('Tile side', nf(side, 1) + ' mm, height ' + nf(g.h, 2) + ' mm'));
      out.push(kv('Gap', nf(gap, 1) + ' mm (grout line or cut kerf)'));
      out.push(kv('Edge treatment', edge));
      out.push('');
      out.push(sub('GEOMETRY'));
      out.push(kv('Tile area', nf(g.area, 1) + ' sq mm = ' + nf(tileAreaCm, 2) + ' sq cm'));
      out.push(kv('Tile perimeter', nf(g.per, 1) + ' mm'));
      out.push(kv('Tiles per sq m', nf(1e6 / g.area, 1)));
      out.push(kv('Pattern size', nf(usableW, 0) + ' x ' + nf(usableH, 0) + ' mm'));
      out.push(kv('Pattern area', nf(sheetArea, 0) + ' sq cm'));
      out.push(kv('Tile coverage', pct(cover, 1) + ' - the rest is gap'));
      out.push(kv('Total edge length', nf(count * g.per / 1000, 2) + ' m of joint or stroke'));
      out.push(kv('Waste allowance', nf(count * 0.08, 0) + ' extra tiles for cuts and breakage (8%)'));
      out.push('');
      out.push(sub('PALETTE (' + paletteName + ')'));
      out.push('  ' + pal.join('  '));
      const hexLum = pal.map((h) => {
        const rgb = hex2rgb(h);
        return rgb ? lum(rgb[0], rgb[1], rgb[2]) : 0;
      });
      out.push(kv('Contrast between extremes', nf(contrast(Math.max.apply(null, hexLum), Math.min.apply(null, hexLum)), 2) + ':1'));
      out.push(kv('Assign colours', paletteName === 'Random per tile' ? 'hash each tile index so the mix is stable across exports' : 'cycle the palette by row parity for a woven look'));
      out.push('');
      out.push(sub('PATTERN SKETCH (' + cols + ' x ' + Math.min(rows, 8) + ')'));
      const showRows = Math.min(rows, 8);
      for (let r = 0; r < showRows; r++) {
        let line = '  ';
        for (let c = 0; c < cols; c++) {
          const off = tile === 'Hexagon' && r % 2 === 1 ? '  ' : '';
          if (tile === 'Equilateral triangle') {
            const up = (r + c) % 2 === 0;
            line += (up ? '/' : '\\') + '';
          } else if (tile === 'Rhombus') {
            line += (r % 2 ? '/' : '\\');
          } else {
            line += (off ? ' ' : '') + String.fromCharCode(65 + (r * 3 + c) % pal.length);
          }
        }
        out.push(line.replace(/\s+$/, ''));
      }
      out.push('  (letters show the colour index; the sketch is a schematic, not to scale)');
      out.push('');
      out.push(sub('EXPORT'));
      out.push(kv('SVG viewBox', '0 0 ' + Math.round(usableW / 10 * 3.7795) + ' ' + Math.round(usableH / 10 * 3.7795) + ' (px units at 96 dpi)'));
      out.push(kv('Elements', grp(count, 0) + ' polygons plus a background rect'));
      out.push(kv('Estimate file size', nf(count * 70 / 1024, 1) + ' KB of path data'));
      out.push(kv('PNG export', 'Render at 300 dpi: ' + Math.round(usableW / 25.4 * 300) + ' x ' + Math.round(usableH / 25.4 * 300) + ' px'));
      out.push(kv('Print page', usableW > 190 ? 'needs A3 or tiling across A4 sheets' : 'fits A4 portrait with margins'));
      out.push('');
      out.push(sub('WHICH TILES TESSELLATE'));
      out.push('- Any triangle, any quadrilateral and every regular hexagon tessellate on their own.');
      out.push('- Regular pentagons do not; five-fold tiles need a matched pair (Penrose) to tile the plane.');
      out.push('- The three regular tessellations are 4.4.4 (squares), 3.3.3.3.3.3 (triangles) and 6.6.6 (hexagons).');
      out.push('- Semi-regular patterns mix two or more shapes with identical vertices, such as 3.6.3.6.');
      out.push('');
      out.push('Gap is applied per tile edge, so a 1 mm grout in this plan is 1 mm of material removed between tiles, not per side of the tile.');
      return out.join('\n');
    }
  });

  /* ================================================================
     25. TikTok Engagement Rate Calculator
     ================================================================ */
  add({
    id: 'tiktok-engagement-rate-calculator',
    name: 'TikTok Engagement Rate Calculator',
    group: 'General Tools',
    desc: 'Compute engagement per view and per follower from likes, comments, shares and saves, then compare against size-tier benchmarks.',
    fields: [
      { k: 'views', l: 'Views on the video', t: 'number', v: '18000' },
      { k: 'likes', l: 'Likes', t: 'number', v: '1450' },
      { k: 'comments', l: 'Comments', t: 'number', v: '96' },
      { k: 'shares', l: 'Shares', t: 'number', v: '210' },
      { k: 'saves', l: 'Saves', t: 'number', v: '340' },
      { k: 'followers', l: 'Account followers', t: 'number', v: '12500' },
      { k: 'length', l: 'Video length (seconds)', t: 'number', v: '24' }
    ],
    run(v) {
      const views = clampN(v.views, 0, 1e9, 18000);
      const likes = clampN(v.likes, 0, 1e9, 1450);
      const comments = clampN(v.comments, 0, 1e9, 96);
      const shares = clampN(v.shares, 0, 1e9, 210);
      const saves = clampN(v.saves, 0, 1e9, 340);
      const followers = clampN(v.followers, 0, 1e9, 12500);
      const len = clampN(v.length, 1, 600, 24);
      const inter = likes + comments + shares + saves;
      const erView = safeDiv(inter, views, 0);
      const erFoll = safeDiv(inter, followers, 0);
      const likeRate = safeDiv(likes, views, 0);
      const completion = safeDiv(views, followers, 0);
      const tier = followers < 1000 ? 'nano' : followers < 10000 ? 'micro' : followers < 100000 ? 'mid' : followers < 1000000 ? 'macro' : 'mega';
      const bench = { nano: 0.11, micro: 0.095, mid: 0.07, macro: 0.05, mega: 0.035 };
      const target = bench[tier];
      const verdict = erView >= target * 1.4 ? 'well above benchmark' : erView >= target ? 'above benchmark' : erView >= target * 0.7 ? 'near benchmark' : 'below benchmark';
      const out = [];
      out.push(head('TIKTOK ENGAGEMENT'));
      out.push(kv('Views', grp(views, 0)));
      out.push(kv('Engagements', grp(inter, 0) + ' = likes ' + grp(likes, 0) + ' + comments ' + grp(comments, 0) + ' + shares ' + grp(shares, 0) + ' + saves ' + grp(saves, 0)));
      out.push(kv('Followers', grp(followers, 0) + ' (' + tier + ' tier)'));
      out.push('');
      out.push(sub('RATES'));
      out.push(kv('Engagement rate by view', pct(erView, 2) + '  (' + tier + ' benchmark ' + pct(target, 1) + ')'));
      out.push(kv('Engagement rate by follower', pct(erFoll, 2)));
      out.push(kv('Like rate', pct(likeRate, 2)));
      out.push(kv('Comment rate', pct(safeDiv(comments, views, 0), 3)));
      out.push(kv('Share rate', pct(safeDiv(shares, views, 0), 3)));
      out.push(kv('Save rate', pct(safeDiv(saves, views, 0), 3)));
      out.push(kv('Verdict', verdict));
      out.push(kv('Against benchmark', nf(erView / Math.max(0.0001, target), 2) + 'x the ' + tier + ' median  ' + bar(clamp(erView / (target * 2), 0, 1), 18)));
      out.push('');
      out.push(sub('REACH AND WATCHING'));
      out.push(kv('Views per follower', nf(completion, 2) + 'x'));
      out.push(kv('Reach quality', completion > 2 ? 'strong - pushed beyond the follower base' : completion > 0.8 ? 'normal feed distribution' : 'limited - check the hook in the first second'));
      out.push(kv('Views per second of video', nf(views / len, 0)));
      out.push(kv('Engagements per second', nf(inter / len, 1)));
      out.push(kv('Implied watch time', nf(views * len * 0.35 / 60, 0) + ' minutes at a 35% average watch'));
      out.push('');
      out.push(sub('BENCHMARK LADDER'));
      [['nano', '<1K'], ['micro', '1K-10K'], ['mid', '10K-100K'], ['macro', '100K-1M'], ['mega', '1M+']].forEach((t2) => {
        const b = bench[t2[0]];
        out.push(kv(t2[0] + ' (' + t2[1] + ')', 'median ' + pct(b, 1) + '  ' + bar(clamp(b / 0.12, 0, 1), 16) + (t2[0] === tier ? '  <- you' : '')));
      });
      out.push('');
      out.push(sub('WHAT TO IMPROVE'));
      if (safeDiv(comments, inter, 0) < 0.05) out.push('- Comments are a small share of engagement: ask one clear question in the caption or the last frame.');
      if (safeDiv(shares, inter, 0) < 0.1) out.push('- Few shares: add a saveable or sendable element (a list, a tip, a reaction).');
      if (safeDiv(saves, inter, 0) < 0.12) out.push('- Saves are low: a tutorial or reference format earns saves far more than entertainment.');
      out.push('- Engagement per view above 10% is healthy on TikTok; below 4% usually means the hook lost the viewer before the halfway mark.');
      out.push('- Judge a post at 24 hours and again at 7 days; TikTok can revive a video weeks later.');
      out.push('');
      out.push('Likes, comments, shares and saves are all counted as engagement here; some agencies exclude saves, which lowers the rate by a few points.');
      return out.join('\n');
    }
  });

  /* ================================================================
     26. TikTok Money Calculator
     ================================================================ */
  add({
    id: 'tiktok-money-calculator',
    name: 'TikTok Money Calculator',
    group: 'General Tools',
    desc: 'Model creator income from a follower base, view volume and live audience across rewards, gifts, affiliates and brand deals.',
    fields: [
      { k: 'followers', l: 'Followers', t: 'number', v: '85000' },
      { k: 'views', l: 'Average views per post', t: 'number', v: '32000' },
      { k: 'posts', l: 'Posts per month', t: 'number', v: '18' },
      { k: 'niche', l: 'Niche', t: 'select', v: 'Beauty', opts: ['Beauty', 'Fashion', 'Food', 'Fitness', 'Tech', 'Finance', 'Comedy', 'Education', 'Travel', 'Gaming'], o: ['Beauty', 'Fashion', 'Food', 'Fitness', 'Tech', 'Finance', 'Comedy', 'Education', 'Travel', 'Gaming'] },
      { k: 'live', l: 'Average live viewers', t: 'number', v: '120' },
      { k: 'liveHours', l: 'Live hours per month', t: 'number', v: '12' },
      { k: 'er', l: 'Engagement rate (%)', t: 'number', v: '7.5' }
    ],
    run(v) {
      const followers = clampN(v.followers, 0, 5e8, 85000);
      const views = clampN(v.views, 0, 1e8, 32000);
      const posts = clampN(v.posts, 0, 200, 18);
      const niche = uStr(v.niche) || 'Beauty';
      const live = clampN(v.live, 0, 1e6, 120);
      const liveHours = clampN(v.liveHours, 0, 400, 12);
      const er = clampN(v.er, 0, 100, 7.5) / 100;
      const rpm = { Beauty: 0.6, Fashion: 0.55, Food: 0.45, Fitness: 0.5, Tech: 0.7, Finance: 1.1, Comedy: 0.3, Education: 0.75, Travel: 0.5, Gaming: 0.4 }[niche] || 0.5;
      const monthlyViews = views * posts;
      const rewards = monthlyViews / 1000 * rpm * (er > 0.08 ? 1.15 : er > 0.05 ? 1 : 0.85);
      const gifts = live * liveHours * 1.6;
      const affiliate = followers > 5000 ? monthlyViews / 1000 * 0.9 : 0;
      const deals = followers > 10000 ? (niche === 'Finance' ? 900 : niche === 'Tech' ? 700 : 380) * (followers / 50000) : 0;
      const gross = rewards + gifts + affiliate + deals;
      const platformFee = gross * 0.05;
      const net = gross - platformFee;
      const out = [];
      out.push(head('TIKTOK INCOME MODEL'));
      out.push(kv('Audience', grp(followers, 0) + ' followers, ' + er * 100 + '% engagement'));
      out.push(kv('Output', posts + ' posts/month at ' + grp(views, 0) + ' average views'));
      out.push(kv('Monthly views', grp(monthlyViews, 0)));
      out.push(kv('Niche RPM used', '$' + nf(rpm, 2) + ' per 1,000 views'));
      out.push('');
      out.push(sub('MONTHLY REVENUE'));
      out.push(kv('Creator Rewards', money(rewards, '$', 2)));
      out.push(kv('Live gifts', money(gifts, '$', 2) + ' (' + live + ' viewers, ' + liveHours + ' h)'));
      out.push(kv('Affiliate commissions', money(affiliate, '$', 2)));
      out.push(kv('Brand deals', money(deals, '$', 2)));
      out.push(kv('Gross', money(gross, '$', 2)));
      out.push(kv('Agency / platform fees (5%)', '-' + money(platformFee, '$', 2)));
      out.push(kv('Net to you', money(net, '$', 2)));
      out.push(kv('Annualised', money(net * 12, '$', 0)));
      out.push(kv('Per post', money(net / Math.max(1, posts), '$', 2)));
      out.push(kv('Per 1,000 views', money(net / Math.max(1, monthlyViews) * 1000, '$', 3)));
      out.push('');
      out.push(sub('REALITY CHECK'));
      out.push(kv('Share from rewards', pct(safeDiv(rewards, gross, 0), 0) + ' - this is the smallest line for most creators'));
      out.push(kv('Deal rate per post', followers > 10000 ? money(deals / Math.max(1, 4), '$', 0) + ' assuming 4 branded posts' : 'not applicable under 10K followers'));
      out.push(kv('Typical CPM range', '$0.20 - $1.50 for TikTok Rewards; finance and tech sit at the top of the range'));
      out.push(kv('Payout threshold', '$10 in most markets; balances below that roll over'));
      out.push('');
      out.push(sub('SENSITIVITY'));
      const rows = [['Scenario', 'Rewards', 'Gifts', 'Deals', 'Net/month']];
      [[0.5, 'Half the views'], [1, 'As entered'], [2, 'Double the views'], [3, 'Viral month']].forEach((sc) => {
        const mv = monthlyViews * sc[0];
        const r2 = mv / 1000 * rpm;
        const net2 = (r2 + gifts + affiliate * sc[0] + deals) * 0.95;
        rows.push([sc[1], money(r2, '$', 0), money(gifts, '$', 0), money(deals, '$', 0), money(net2, '$', 0)]);
      });
      out.push(tab(rows, [-19, 9, 8, 8, 12]));
      out.push('');
      out.push(sub('GROWING THE NUMBERS'));
      out.push('1. Rewards scale with views, not followers: a 60-second video with high completion earns more than a long upload.');
      out.push('2. Deals scale with the audience a brand cannot reach elsewhere: keep a media kit with 30-day reach, not follower count.');
      out.push('3. Live gifts are the most predictable income for smaller accounts: a fixed weekly slot beats random streams.');
      out.push('4. Affiliate income tracks purchase intent: product demos and honest comparisons convert, trending sounds rarely do.');
      out.push('5. Taxes: keep 25-30% aside where self-employment contributions apply.');
      out.push('');
      out.push('Illustrative model only. Rates, eligibility and payouts vary by country and change often; treat the output as a planning range, not a forecast.');
      return out.join('\n');
    }
  });

  /* ================================================================
     27. Tire Load Index & Speed Rating Lookup
     ================================================================ */
  const LOAD_IDX = [45, 46.2, 47.5, 48.7, 50, 51.5, 53, 54.5, 56, 58, 60, 61.5, 63, 65, 67, 69, 71, 73, 75, 77.5, 80, 82.5, 85, 87.5, 90, 92.5, 95, 97.5, 100, 103, 106, 109, 112, 115, 118, 121, 125, 128, 132, 136, 140, 145, 150, 155, 160, 165, 170, 175, 180, 185, 190, 195, 200, 206, 212, 218, 224, 230, 236, 243, 250, 257, 265, 272, 280, 290, 300, 307, 315, 325, 335, 345, 355, 365, 375, 387, 400, 412, 425, 437, 450, 462, 475, 487, 500, 515, 530, 545, 560, 580, 600, 615, 630, 650, 670, 690, 710, 730, 750, 775, 800, 825, 850, 875, 900, 925, 950, 975, 1000, 1030, 1060, 1090, 1120, 1150, 1180, 1215, 1250, 1285, 1320, 1360, 1400, 1450, 1500, 1550, 1600, 1650, 1700, 1750, 1800, 1850, 1900, 1950, 2000, 2060, 2120, 2180, 2240, 2300, 2360, 2430, 2500, 2575, 2650, 2725, 2800, 2900, 3000, 3075, 3150, 3250, 3350, 3450, 3550, 3650, 3750, 3875, 4000, 4125, 4250, 4375, 4500, 4625, 4750, 4875, 5000, 5150, 5300, 5450, 5600, 5800, 6000, 6300, 6500, 6700, 6900, 7100, 7300, 7500, 7750, 8000, 8250, 8500, 8750, 9000, 9250, 9500, 10000, 10300, 10600, 10900, 11200, 11500, 11800, 12100, 12500, 12800, 13200, 13600, 14000, 14500, 15000, 15500, 16000, 16500, 17000, 17500, 18000, 18500, 19000, 19500, 20000];
  const SPEED_IDX = { L: 120, M: 130, N: 140, P: 150, Q: 160, R: 170, S: 180, T: 190, U: 200, H: 210, V: 240, W: 270, Y: 300, ZR: 240 };
  add({
    id: 'tire-load-index-speed-rating-lookup',
    name: 'Tire Load Index & Speed Rating Lookup',
    group: 'General Tools',
    desc: 'Decode a tyre sidewall code into load limit per tyre, axle capacity and maximum speed, with the full index tables.',
    fields: [
      { k: 'code', l: 'Tyre code (e.g. 225/45R17 94V)', t: 'text', v: '225/45R17 94V' },
      { k: 'axle', l: 'Tyres on the loaded axle', t: 'number', v: '2' },
      { k: 'safety', l: 'Load safety margin (%)', t: 'number', v: '10' }
    ],
    run(v) {
      const code = uStr(v.code).toUpperCase().replace(/\s+/g, ' ');
      const m = code.match(/(\d{3})\s*\/\s*(\d{2})\s*(R|ZR|D|B)?\s*(\d{2})?\s*(?:(\d{2,3})\s*\/?\s*(\d{2})?\s*([A-Z]{1,2})?)?/);
      const tyres = intN(v.axle, 1, 8, 2);
      const margin = clampN(v.safety, 0, 50, 10);
      let loadIdx = null, speed = null, width = null, aspect = null, rim = null, construction = null;
      const explicit = code.match(/\b(\d{3})\/(\d{2})\s*(R|ZR|D)?\s*(\d{2})\s+(\d{2,3})([A-Z]{1,2})\b/);
      if (explicit) {
        width = Number(explicit[1]); aspect = Number(explicit[2]);
        construction = explicit[3] || 'R'; rim = Number(explicit[4]);
        loadIdx = Number(explicit[5]); speed = explicit[6];
      } else if (m) {
        width = Number(m[1]); aspect = Number(m[2]); construction = m[3] || 'R'; rim = Number(m[4] || 17);
        loadIdx = m[5] ? Number(m[5]) : null; speed = m[7] || null;
      }
      const out = [];
      out.push(head('TYRE CODE DECODE'));
      if (width === null || !Number.isFinite(width)) {
        out.push('Could not read the code. Try the format 225/45R17 94V, or just enter the index numbers below.');
        out.push('');
        out.push('Example codes: 195/65R15 91H, 205/55R16 91V, 275/35ZR19 100Y');
        return out.join('\n');
      }
      const sidewall = width * aspect / 100;
      const diameter = rim * 25.4 + 2 * sidewall;
      out.push(kv('Code', code));
      out.push(kv('Section width', width + ' mm  (' + nf(width / 25.4, 1) + ' in)'));
      out.push(kv('Aspect ratio', aspect + '% -> sidewall ' + nf(sidewall, 1) + ' mm'));
      out.push(kv('Construction', (construction || 'R') === 'R' ? 'Radial' : (construction === 'D' ? 'Diagonal / bias' : 'Belted')));
      out.push(kv('Rim diameter', rim + ' in  (' + nf(rim * 25.4, 0) + ' mm)'));
      out.push(kv('Overall diameter', nf(diameter, 1) + ' mm  (' + nf(diameter / 25.4, 1) + ' in)'));
      out.push(kv('Circumference', nf(diameter * Math.PI, 1) + ' mm  (' + nf(diameter * Math.PI / 25.4, 2) + ' in)'));
      out.push('');
      out.push(sub('LOAD RATING'));
      if (loadIdx === null || loadIdx >= LOAD_IDX.length) {
        out.push('No load index found in the code. Add it after the size, for example 225/45R17 94V.');
      } else {
        const kg = LOAD_IDX[loadIdx];
        const lb = kg * 2.20462;
        const axleCap = kg * tyres;
        const recommended = axleCap / (1 + margin / 100);
        out.push(kv('Load index', String(loadIdx)));
        out.push(kv('Max load per tyre', grp(kg, 0) + ' kg  (' + grp(lb, 0) + ' lb)'));
        out.push(kv('Axle capacity', grp(axleCap, 0) + ' kg with ' + tyres + ' tyres  (' + grp(axleCap * 2.20462, 0) + ' lb)'));
        out.push(kv('Usable axle load with margin', grp(recommended, 0) + ' kg - keep the actual axle load below this'));
        out.push(kv('Reference vehicle class', kg >= 1000 ? 'large SUV / light van' : kg >= 800 ? 'SUV or estate' : kg >= 600 ? 'family hatchback or saloon' : kg >= 450 ? 'compact car' : 'small city car or trailer'));
        out.push('');
        out.push(kv('Nearby indexes', [loadIdx - 2, loadIdx - 1, loadIdx, loadIdx + 1, loadIdx + 2].filter((i) => i >= 0 && i < LOAD_IDX.length).map((i) => i + '=' + LOAD_IDX[i] + ' kg').join('   ')));
      }
      out.push('');
      out.push(sub('SPEED RATING'));
      if (!speed || !SPEED_IDX[speed]) {
        out.push('No speed symbol found. It is the letter after the load index, for example 94V.');
      } else {
        const kmh = SPEED_IDX[speed];
        out.push(kv('Speed symbol', speed + ' = ' + kmh + ' km/h  (' + nf(kmh * 0.621371, 0) + ' mph)'));
        out.push(kv('Sustained-speed note', 'This is the maximum sustained speed, not a target; tyre pressure and load reduce the real limit'));
        out.push(kv('Typical use', kmh >= 270 ? 'sports / performance' : kmh >= 240 ? 'high-performance saloon' : kmh >= 210 ? 'sporty saloon' : kmh >= 190 ? 'family car' : kmh >= 160 ? 'van or older car' : 'light trailer or classic'));
        out.push(kv('Full ladder', 'L120 M130 N140 P150 Q160 R170 S180 T190 U200 H210 V240 W270 Y300 km/h'));
      }
      out.push('');
      out.push(sub('LOAD INDEX TABLE'));
      const rows = [['Index', 'kg', 'lb']];
      for (let i = 60; i <= 110; i += 5) {
        rows.push([String(i), grp(LOAD_IDX[i], 0), grp(LOAD_IDX[i] * 2.20462, 0)]);
      }
      out.push(tab(rows, [7, 9, 9]));
      out.push('');
      out.push(sub('REPLACEMENT RULES'));
      out.push('1. Never fit a lower load index than the vehicle plate requires; it is a legal and safety limit, not a suggestion.');
      out.push('2. A higher speed rating is fine, a lower one is not.');
      out.push('3. Fit matched pairs on the same axle, and ideally all four tyres with the same specification.');
      out.push('4. Cross-check the door pillar plate: it lists the axle loads and the recommended tyre size for that vehicle.');
      out.push('5. Check the DOT date code (four digits: week and year); tyres over six years old should be inspected regardless of tread.');
      out.push('');
      out.push('Load index values are per tyre at the rated cold inflation pressure; under-inflation is the most common reason a tyre fails below its rated load.');
      return out.join('\n');
    }
  });

  /* ================================================================
     28. Tire Size Calculator
     ================================================================ */
  add({
    id: 'tire-size-calculator',
    name: 'Tire Size Calculator',
    group: 'General Tools',
    desc: 'Compare two tyre sizes: diameter, sidewall, circumference, revs per mile, speedometer error and clearance change.',
    fields: [
      { k: 'ow', l: 'Original width (mm)', t: 'number', v: '205' },
      { k: 'oa', l: 'Original aspect ratio (%)', t: 'number', v: '55' },
      { k: 'or', l: 'Original rim (in)', t: 'number', v: '16' },
      { k: 'nw', l: 'New width (mm)', t: 'number', v: '215' },
      { k: 'na', l: 'New aspect ratio (%)', t: 'number', v: '55' },
      { k: 'nr', l: 'New rim (in)', t: 'number', v: '17' },
      { k: 'speed', l: 'Speedometer reading (mph)', t: 'number', v: '60' }
    ],
    run(v) {
      const ow = clampN(v.ow, 100, 400, 205), oa = clampN(v.oa, 20, 95, 55), or = clampN(v.or, 10, 26, 16);
      const nw = clampN(v.nw, 100, 400, 215), na = clampN(v.na, 20, 95, 55), nr = clampN(v.nr, 10, 26, 17);
      const speedo = clampN(v.speed, 0, 250, 60);
      const oSide = ow * oa / 100, nSide = nw * na / 100;
      const oDia = or * 25.4 + 2 * oSide, nDia = nr * 25.4 + 2 * nSide;
      const oCirc = oDia * Math.PI, nCirc = nDia * Math.PI;
      const oRev = 1609344 / oCirc, nRev = 1609344 / nCirc;
      const diff = (nDia - oDia) / oDia;
      const realSpeed = speedo * (nDia / oDia);
      const out = [];
      out.push(head('TYRE SIZE COMPARISON'));
      out.push(tab([
        ['Measure', 'Original', 'New'],
        ['Size', ow + '/' + oa + 'R' + or, nw + '/' + na + 'R' + nr],
        ['Sidewall', nf(oSide, 1) + ' mm', nf(nSide, 1) + ' mm'],
        ['Overall diameter', nf(oDia, 1) + ' mm', nf(nDia, 1) + ' mm'],
        ['Diameter in inches', nf(oDia / 25.4, 2), nf(nDia / 25.4, 2)],
        ['Circumference', nf(oCirc, 0) + ' mm', nf(nCirc, 0) + ' mm'],
        ['Revs per mile', nf(oRev, 1), nf(nRev, 1)],
        ['Revs per km', nf(oRev / 1.60934, 1), nf(nRev / 1.60934, 1)],
        ['Radius to ground', nf(oDia / 2, 1) + ' mm', nf(nDia / 2, 1) + ' mm']
      ], [-20, 15, 15]));
      out.push('');
      out.push(sub('DIFFERENCE'));
      out.push(kv('Diameter change', (diff >= 0 ? '+' : '') + nf(nDia - oDia, 1) + ' mm (' + (diff >= 0 ? '+' : '') + nf(diff * 100, 2) + '%)'));
      out.push(kv('Ride height change', (nDia - oDia >= 0 ? '+' : '') + nf((nDia - oDia) / 2, 1) + ' mm at the axle'));
      out.push(kv('Circumference change', (nCirc - oCirc >= 0 ? '+' : '') + nf(nCirc - oCirc, 0) + ' mm'));
      out.push(kv('New tyre width', (nw - ow >= 0 ? '+' : '') + nf(nw - ow, 0) + ' mm' + (Math.abs(nw - ow) > 20 ? ' - check inner clearance and arch lip' : '')));
      out.push(kv('Verdict', Math.abs(diff) <= 0.03 ? 'within the usual 3% tolerance' : Math.abs(diff) <= 0.05 ? 'marginal - expect speedo and ABS drift' : 'too far from stock for most vehicles'));
      out.push('');
      out.push(sub('SPEEDOMETER EFFECT'));
      out.push(kv('Speedo reads ' + nf(speedo, 0) + ' mph', 'actual ' + nf(realSpeed, 1) + ' mph (' + (realSpeed - speedo >= 0 ? '+' : '') + nf(realSpeed - speedo, 2) + ' mph)'));
      out.push(kv('Odometer error', (diff >= 0 ? nf(diff * 100, 2) + '% under-reading' : nf(-diff * 100, 2) + '% over-reading')));
      out.push(kv('Fuel and gearing', diff > 0 ? 'taller gearing: lower rpm at cruise, slightly slower acceleration' : 'shorter gearing: quicker response, higher rpm at cruise'));
      out.push(kv('Real distance per 1,000 odometer miles', nf(1000 * (nDia / oDia), 1) + ' miles'));
      out.push('');
      out.push(sub('FITMENT CHECKS'));
      out.push(kv('Recommended rim width', nf(nw * 0.0394 * 0.85, 1) + ' - ' + nf(nw * 0.0394 * 1.05, 1) + ' in for a ' + nw + ' mm tyre'));
      out.push(kv('Arch clearance', 'New radius is ' + nf(nDia / 2 - oDia / 2, 1) + ' mm ' + (nDia > oDia ? 'larger' : 'smaller') + '; measure at full lock and full compression'));
      out.push(kv('Snow chain clearance', 'Keep at least 15 mm between the tyre shoulder and any suspension or arch liner'));
      out.push(kv('Load and speed', 'Match or exceed the original load index and speed rating on the plate'));
      out.push('');
      out.push(sub('ALTERNATIVE SIZES THAT KEEP THE DIAMETER'));
      const rows = [['Size', 'Diameter', 'vs original']];
      [[+10, -5], [+10, -10], [-10, +5], [0, +5], [0, -5]].forEach((d2) => {
        const w2 = ow + d2[0], a2 = clamp(oa + d2[1], 25, 85);
        const dia = or * 25.4 + 2 * w2 * a2 / 100;
        rows.push([w2 + '/' + a2 + 'R' + or, nf(dia / 25.4, 2) + ' in', (dia - oDia >= 0 ? '+' : '') + nf((dia - oDia) / oDia * 100, 2) + '%']);
      });
      out.push(tab(rows, [-14, 11, 12]));
      out.push('');
      out.push('Staying within 3% of the original diameter keeps the speedometer, ABS and gearing close to how the car was engineered. A dealer can recalibrate the speedometer if you go further.');
      return out.join('\n');
    }
  });

  /* ================================================================
     29. Tire Tread Wear Calculator
     ================================================================ */
  add({
    id: 'tire-tread-wear-calculator',
    name: 'Tire Tread Wear Calculator',
    group: 'General Tools',
    desc: 'Project remaining tyre life from tread depth and distance covered, with the 2/32 inch replacement threshold and monthly mileage.',
    fields: [
      { k: 'start', l: 'Tread depth when new (32nds of an inch)', t: 'number', v: '10' },
      { k: 'now', l: 'Tread depth now (32nds)', t: 'number', v: '6' },
      { k: 'miles', l: 'Miles driven on these tyres', t: 'number', v: '22000' },
      { k: 'monthly', l: 'Miles driven per month', t: 'number', v: '1100' },
      { k: 'threshold', l: 'Replacement threshold (32nds)', t: 'number', v: '2' }
    ],
    run(v) {
      const start = clampN(v.start, 3, 20, 10);
      const now = clampN(v.now, 0.5, 20, 6);
      const miles = clampN(v.miles, 0, 500000, 22000);
      const monthly = clampN(v.monthly, 0, 20000, 1100);
      const thr = clampN(v.threshold, 1, 6, 2);
      const worn = Math.max(0, start - now);
      const out = [];
      out.push(head('TREAD LIFE PROJECTION'));
      out.push(kv('Tread when new', nf(start, 1) + '/32 in  (' + nf(start / 32 * 25.4, 1) + ' mm)'));
      out.push(kv('Tread now', nf(now, 1) + '/32 in  (' + nf(now / 32 * 25.4, 1) + ' mm)'));
      out.push(kv('Tread used', nf(worn, 1) + '/32 in  (' + nf(worn / 32 * 25.4, 1) + ' mm)'));
      out.push(kv('Miles covered', grp(miles, 0)));
      out.push(kv('Replacement threshold', nf(thr, 0) + '/32 in (' + nf(thr / 32 * 25.4, 1) + ' mm) - the legal minimum in most places is 1.6 mm / 2/32 in'));
      out.push('');
      if (worn <= 0.05) {
        out.push('No measurable wear between the two readings, so a wear rate cannot be projected. Re-measure after another 5,000-10,000 miles, or check the figures above.');
        return out.join('\n');
      }
      const per10k = worn / Math.max(1, miles) * 10000;
      const lifeTotal = worn > 0 ? miles / worn * (start - thr) : 0;
      const remaining = Math.max(0, miles / worn * (now - thr));
      const monthsLeft = monthly > 0 ? remaining / monthly : Infinity;
      out.push(sub('WEAR RATE'));
      out.push(kv('Wear per 10,000 miles', nf(per10k, 2) + '/32 in  (' + nf(per10k / 32 * 25.4, 2) + ' mm)'));
      out.push(kv('Projected total life', grp(lifeTotal, 0) + ' miles  (to ' + nf(thr, 0) + '/32)'));
      out.push(kv('Life used so far', pct(safeDiv(miles, lifeTotal, 0), 1) + '  ' + bar(safeDiv(miles, lifeTotal, 0), 20)));
      out.push(kv('Remaining tread', nf(now - thr, 1) + '/32 in above the threshold'));
      out.push(kv('Remaining miles', grp(remaining, 0)));
      out.push(kv('Remaining months', Number.isFinite(monthsLeft) ? nf(monthsLeft, 1) : 'n/a (no monthly mileage given)'));
      out.push(kv('Verdict', remaining < 5000 ? 'replace soon - plan within the next month' : remaining < 15000 ? 'monitor at every service' : 'healthy life left'));
      out.push('');
      out.push(sub('MILESTONE TABLE'));
      const rows = [['Tread depth', 'Miles from now', 'Months from now']];
      [now, now - 1, now - 2, thr + 1, thr].forEach((d2) => {
        if (d2 < thr || d2 > now) return;
        const mi = worn > 0 ? (now - d2) / worn * miles : 0;
        rows.push([nf(d2, 1) + '/32', grp(mi, 0), monthly > 0 ? nf(mi / monthly, 1) : '-']);
      });
      out.push(tab(rows, [12, 15, 15]));
      out.push('');
      out.push(sub('WHY TYRES WEAR UNEVENLY'));
      const notes = [
        ['Centre wear faster', 'over-inflation - check the plate pressure cold'],
        ['Both edges faster', 'under-inflation - costs fuel and heat'],
        ['One edge only', 'camber or toe out of spec - get an alignment'],
        ['Feathered or cupped', 'worn dampers or unbalanced wheels'],
        ['Patchy spots', 'locked brakes or a flat-spotted tyre']
      ];
      notes.forEach((n) => out.push(kv(n[0], n[1])));
      out.push('');
      out.push(sub('MEASURING CORRECTLY'));
      out.push('1. Measure in the centre groove and both shoulder grooves; record the lowest number.');
      out.push('2. Use a tread depth gauge, or a coin held against the tread as a rough check.');
      out.push('3. Measure cold and on level ground, with the wheel turned so you can reach the groove.');
      out.push('4. Re-check every 5,000 miles and rotate front-to-back to even out the wear.');
      out.push('5. Replace at 2/32 in wet-climate grip, and never below the 1.6 mm legal limit.');
      out.push('');
      out.push('Straight-line projection: real tyres wear faster in the last third of their life, and much faster in hot weather or with heavy loads.');
      return out.join('\n');
    }
  });

  /* ================================================================
     30. Toilet Paper Value Calculator
     ================================================================ */
  add({
    id: 'toilet-paper-value-calculator',
    name: 'Toilet Paper Value Calculator',
    group: 'General Tools',
    desc: 'Compare up to five packs on cost per sheet, cost per square foot and modelled wipes, then rank the best real value.',
    fields: [
      { k: 'p1', l: 'Product 1: name, price, rolls, sheets/roll, ply', t: 'textarea', v: 'Store brand 3-ply, 12, 12, 240, 3' },
      { k: 'p2', l: 'Product 2', t: 'textarea', v: 'Premium quilted, 18, 9, 220, 4' },
      { k: 'p3', l: 'Product 3', t: 'textarea', v: 'Bulk value pack, 24, 24, 300, 2' },
      { k: 'sheet', l: 'Sheet size (cm, width x length)', t: 'text', v: '10x10' },
      { k: 'daily', l: 'Sheets used per person per day', t: 'number', v: '12' },
      { k: 'people', l: 'People in the household', t: 'number', v: '3' }
    ],
    run(v) {
      const parse = (line, i) => {
        const parts = String(line || '').split(',').map((x) => x.trim());
        if (!parts.length || !parts[0]) return null;
        const price = parseFloat(parts[1]);
        const rolls = parseFloat(parts[2]);
        const sheets = parseFloat(parts[3]);
        const ply = parseFloat(parts[4]);
        if (!Number.isFinite(price) || !Number.isFinite(rolls) || !Number.isFinite(sheets)) return null;
        return {
          name: parts[0].slice(0, 26),
          price: clamp(price, 0, 1000),
          rolls: clamp(rolls, 0.5, 200),
          sheets: clamp(sheets, 10, 5000),
          ply: Number.isFinite(ply) ? clamp(ply, 1, 6) : 3
        };
      };
      const products = [v.p1, v.p2, v.p3].map(parse).filter(Boolean);
      const sizeM = uStr(v.sheet).toLowerCase().match(/([0-9.]+)\s*[x*]\s*([0-9.]+)/);
      const sheetW = sizeM ? clampN(sizeM[1], 5, 30, 10) : 10;
      const sheetL = sizeM ? clampN(sizeM[2], 5, 40, 10) : 10;
      const daily = clampN(v.daily, 1, 100, 12);
      const people = intN(v.people, 1, 20, 3);
      const out = [];
      out.push(head('TOILET PAPER VALUE'));
      if (!products.length) {
        out.push('No usable product lines. Use the format: name, price, rolls, sheets per roll, ply');
        out.push('Example: Store brand 3-ply, 12, 12, 240, 3');
        return out.join('\n');
      }
      const sheetArea = sheetW * sheetL;
      products.forEach((p) => {
        p.totalSheets = p.rolls * p.sheets;
        p.costPerSheet = safeDiv(p.price, p.totalSheets, 0);
        p.costPer100 = p.costPerSheet * 100;
        p.area = p.totalSheets * sheetArea / 10000;
        p.costPerSqM = safeDiv(p.price, p.area, 0);
        p.effWipes = p.totalSheets * Math.pow(1.18, p.ply - 2);
        p.costPerWipe = safeDiv(p.price, p.effWipes, 0);
        p.costPerRoll = safeDiv(p.price, p.rolls, 0);
        p.days = safeDiv(p.totalSheets, daily * people, 0);
      });
      const bestCost = products.slice().sort((a, b) => a.costPerWipe - b.costPerWipe);
      const rows = [['Product', 'Price', 'Sheets', 'Per 100 sheets', 'Per sq m', 'Per roll', 'Days']];
      products.forEach((p) => {
        rows.push([p.name, money(p.price, '$', 2), grp(p.totalSheets, 0), money(p.costPer100, '$', 2), money(p.costPerSqM, '$', 2), money(p.costPerRoll, '$', 2), nf(p.days, 0)]);
      });
      out.push(tab(rows, [-24, 8, 9, 13, 8, 8, 6]));
      out.push('');
      out.push(sub('RANKING BY MODELLED COST PER WIPE'));
      bestCost.forEach((p, i) => {
        const save = safeDiv(bestCost[0].costPerWipe, p.costPerWipe, 1);
        out.push(kv((i + 1) + '. ' + p.name, money(p.costPerWipe * 100, '$', 3) + ' per 100 wipes  |  ' + (i === 0 ? 'best value' : nf((1 - save) * 100, 0) + '% more expensive') + '  ' + bar(clamp(1 / Math.max(0.2, p.costPerWipe / Math.max(1e-9, bestCost[0].costPerWipe)) / 3, 0, 1), 14)));
      });
      out.push('');
      out.push(sub('ASSUMPTIONS'));
      out.push(kv('Sheet size', nf(sheetW, 1) + ' x ' + nf(sheetL, 1) + ' cm = ' + nf(sheetArea, 0) + ' sq cm each'));
      out.push(kv('Effective-wipe model', 'each extra ply counts as 1.18x fewer sheets needed: 2-ply = 1.0, 3-ply = 1.18'));
      out.push(kv('Household use', (daily * people) + ' sheets/day (' + people + ' people x ' + daily + ')'));
      out.push(kv('Model spread', pct((bestCost[bestCost.length - 1].costPerWipe / Math.max(1e-9, bestCost[0].costPerWipe)) - 1, 0) + ' between the best and worst option'));
      out.push('');
      out.push(sub('ANNUAL COST'));
      const annualSheets = daily * people * 365;
      bestCost.forEach((p) => {
        out.push(kv(p.name, money(p.costPerSheet * annualSheets, '$', 2) + ' per year at ' + grp(annualSheets, 0) + ' sheets'));
      });
      out.push('');
      out.push(sub('BUYING NOTES'));
      out.push('1. Compare cost per sheet, not cost per roll: roll counts hide sheet-count changes.');
      out.push('2. Ply is comfort, not value: a 2-ply at 40% less per sheet usually wins the annual test.');
      out.push('3. Bigger packs lower the unit price, but only if you have the storage and the price is genuinely lower.');
      out.push('4. Check the sheet width: a 10 cm sheet that is 5% narrower hides a real price rise.');
      out.push('5. Septic-safe and recycled products often cost the same per sheet as premium virgin pulp.');
      out.push('');
      out.push('The ply weighting is a transparent model, not a laboratory measure of absorbency. Use cost per sheet and cost per square metre as the honest comparison.');
      return out.join('\n');
    }
  });

  /* ================================================================
     31. Trailer Tongue Weight Calculator
     ================================================================ */
  add({
    id: 'trailer-tongue-weight-calculator',
    name: 'Trailer Tongue Weight Calculator',
    group: 'General Tools',
    desc: 'Check tongue weight against total trailer weight, the 10-15% band, payload impact and hitch class, with adjustment steps.',
    fields: [
      { k: 'trailer', l: 'Loaded trailer weight (lb)', t: 'number', v: '4200' },
      { k: 'tongue', l: 'Measured tongue weight (lb)', t: 'number', v: '480' },
      { k: 'mode', l: 'Input style', t: 'select', v: 'Measured at the coupler', opts: ['Measured at the coupler', 'Calculate from a lever', 'Estimate from cargo position'], o: ['Measured at the coupler', 'Calculate from a lever', 'Estimate from cargo position'] },
      { k: 'length', l: 'Trailer length, axle to coupler (in)', t: 'number', v: '168' },
      { k: 'dist', l: 'Cargo distance behind the axle (in)', t: 'number', v: '60' },
      { k: 'cargo', l: 'Cargo weight behind the axle (lb)', t: 'number', v: '300' },
      { k: 'payloadLeft', l: 'Vehicle payload left (lb)', t: 'number', v: '900' },
      { k: 'hitch', l: 'Hitch class', t: 'select', v: 'Class III (600 lb)', opts: ['Class I (200 lb)', 'Class II (350 lb)', 'Class III (600 lb)', 'Class IV (1000 lb)', 'Class V (1200 lb)'], o: ['Class I (200 lb)', 'Class II (350 lb)', 'Class III (600 lb)', 'Class IV (1000 lb)', 'Class V (1200 lb)'] }
    ],
    run(v) {
      const trailer = clampN(v.trailer, 0, 40000, 4200);
      let tongue = clampN(v.tongue, 0, 8000, 480);
      const mode = uStr(v.mode) || 'Measured at the coupler';
      const L = clampN(v.length, 40, 600, 168);
      const dist = clampN(v.dist, 0, 600, 60);
      const cargo = clampN(v.cargo, 0, 10000, 300);
      const payloadLeft = clampN(v.payloadLeft, 0, 10000, 900);
      const hitchName = uStr(v.hitch) || 'Class III (600 lb)';
      const hitchMax = hitchName.indexOf('Class I') === 0 ? 200 : hitchName.indexOf('Class II') === 0 ? 350 : hitchName.indexOf('Class III') === 0 ? 600 : hitchName.indexOf('Class IV') === 0 ? 1000 : 1200;
      if (mode.indexOf('Calculate') === 0) {
        const leverFactor = L > 0 ? disc2 => disc2 : (x) => x;
        const loss = L > 0 ? cargo * dist / L : 0;
        tongue = Math.max(0, tongue - loss);
      } else if (mode.indexOf('Estimate') === 0) {
        const loss = L > 0 ? cargo * dist / L : 0;
        tongue = Math.max(0, tongue - loss);
      }
      const pctOf = safeDiv(tongue, trailer, 0);
      const out = [];
      out.push(head('TONGUE WEIGHT CHECK'));
      out.push(kv('Trailer weight', grp(trailer, 0) + ' lb'));
      out.push(kv('Tongue weight', grp(tongue, 0) + ' lb'));
      out.push(kv('Tongue percentage', pct(pctOf, 2)));
      out.push(kv('Target band', '10-15% = ' + grp(trailer * 0.1, 0) + ' to ' + grp(trailer * 0.15, 0) + ' lb'));
      out.push(kv('Verdict', pctOf < 0.1 ? 'too light - sway risk at speed' : pctOf > 0.15 ? 'too heavy - rear sag and light steering' : 'inside the safe band'));
      out.push(kv('Position in band', bar(clamp((pctOf - 0.05) / 0.15, 0, 1), 24) + '  (5% .. 20%)'));
      out.push('');
      if (mode.indexOf('Measured') !== 0) {
        out.push(sub('CARGO LEVER EFFECT'));
        out.push(kv('Cargo behind the axle', grp(cargo, 0) + ' lb at ' + nf(dist, 0) + ' in behind'));
        out.push(kv('Tongue weight change', '-' + grp(cargo * dist / Math.max(1, L), 0) + ' lb  (' + nf(-cargo * dist / Math.max(1, L) / Math.max(1, tongue) * 100, 0) + '%)'));
        out.push(kv('Rule', 'Weight behind the axle unloads the tongue in proportion to how far back it sits'));
        out.push('');
      }
      out.push(sub('HITCH AND VEHICLE'));
      out.push(kv('Hitch rated to', grp(hitchMax, 0) + ' lb tongue weight'));
      out.push(kv('Hitch check', tongue > hitchMax ? 'OVER by ' + grp(tongue - hitchMax, 0) + ' lb - reduce or upgrade the hitch' : grp(hitchMax - tongue, 0) + ' lb spare'));
      out.push(kv('Payload left', grp(payloadLeft, 0) + ' lb before the trailer'));
      out.push(kv('Payload after the tongue', grp(payloadLeft - tongue, 0) + ' lb' + (payloadLeft - tongue < 0 ? ' - OVERWEIGHT, move cargo to the trailer' : ' remaining for passengers and gear')));
      out.push(kv('Weight-distribution hitch', tongue > trailer * 0.11 && tongue > 500 ? 'recommended above 500 lb tongue weight' : 'not required at this weight'));
      out.push('');
      out.push(sub('HOW TO FIX IT'));
      if (pctOf < 0.1) {
        out.push('1. Move 100-200 lb forward of the axle, as close to the axle as possible, and re-weigh.');
        out.push('2. Load heavy items over the axles, not at the rear.');
        out.push('3. Relocate the spare or battery forward if they sit at the tail.');
        out.push('4. Aim for 12-13%, the middle of the band, then test at highway speed.');
      } else if (pctOf > 0.15) {
        out.push('1. Move cargo back, but never behind the axle to the point that sway appears.');
        out.push('2. Put heavy items directly over the axles.');
        out.push('3. Reduce total trailer load if the trailer rating is the constraint.');
        out.push('4. Use a weight-distribution hitch if the tow vehicle squats.');
      } else {
        out.push('1. Keep the current loading plan and re-weigh with full water and fuel tanks.');
        out.push('2. Note that water tanks behind the axle change the balance as they empty.');
        out.push('3. Check the setup again before a long trip or after any cargo change.');
      }
      out.push('');
      out.push(sub('TARGET TONGUE WEIGHT EXAMPLES'));
      [2000, 3000, 4000, 5000, 6000, 8000].forEach((tw) => {
        out.push(kv('Trailer ' + grp(tw, 0) + ' lb', 'aim ' + grp(tw * 0.1, 0) + ' - ' + grp(tw * 0.15, 0) + ' lb tongue'));
      });
      out.push('');
      out.push('Weigh at a public scale: put the trailer axles on the pad and the coupler on a tongue scale (or a bathroom scale with a lever of known ratio). Guessing from cargo position is the least reliable method.');
      return out.join('\n');
    }
  });

  /* ================================================================
     32. TV Size Calculator
     ================================================================ */
  add({
    id: 'tv-size-calculator',
    name: 'TV Size Calculator',
    group: 'General Tools',
    desc: 'Match viewing distance, resolution and screen size: recommended diagonal, THX/SMPTE angles, physical dimensions and pixel density.',
    fields: [
      { k: 'dist', l: 'Viewing distance', t: 'number', v: '9' },
      { k: 'unit', l: 'Distance unit', t: 'select', v: 'feet', opts: ['feet', 'metres', 'inches'], o: ['feet', 'metres', 'inches'] },
      { k: 'res', l: 'Resolution', t: 'select', v: '4K UHD (3840 x 2160)', opts: ['HD (1280 x 720)', 'Full HD (1920 x 1080)', '4K UHD (3840 x 2160)', '8K UHD (7680 x 4320)'], o: ['HD (1280 x 720)', 'Full HD (1920 x 1080)', '4K UHD (3840 x 2160)', '8K UHD (7680 x 4320)'] },
      { k: 'use', l: 'Main use', t: 'select', v: 'Mixed viewing', opts: ['Cinema immersion', 'Mixed viewing', 'Detail and text'], o: ['Cinema immersion', 'Mixed viewing', 'Detail and text'] },
      { k: 'height', l: 'Eye height when seated (in)', t: 'number', v: '40' }
    ],
    run(v) {
      const unit = uStr(v.unit) || 'feet';
      const raw = clampN(v.dist, 1, 20000, 9);
      const distIn = unit === 'feet' ? raw * 12 : unit === 'metres' ? raw * 39.3701 : raw;
      const resName = uStr(v.res) || '4K UHD';
      const resW = resName.indexOf('8K') === 0 ? 7680 : resName.indexOf('4K') === 0 ? 3840 : resName.indexOf('Full') === 0 ? 1920 : 1280;
      const use = uStr(v.use) || 'Mixed viewing';
      const eye = clampN(v.height, 10, 100, 40);
      const angle = use.indexOf('Cinema') === 0 ? 40 : use.indexOf('Detail') === 0 ? 30 : 35;
      const inches = 2 * distIn * Math.tan(angle / 2 * D2R);
      const out = [];
      out.push(head('TV SIZE GUIDE'));
      out.push(kv('Viewing distance', nf(raw, 2) + ' ' + unit + '  (' + nf(distIn / 12, 2) + ' ft, ' + nf(distIn, 0) + ' in)'));
      out.push(kv('Resolution', resName));
      out.push(kv('Primary use', use + ' -> ' + angle + ' degree viewing angle target'));
      out.push(kv('Recommended diagonal', nf(inches, 1) + ' in  (' + nf(inches * 2.54, 0) + ' cm)'));
      out.push(kv('Standard size to buy', [43, 50, 55, 65, 75, 85, 98].reduce((a, b) => (Math.abs(b - inches) < Math.abs(a - inches) ? b : a), 55) + ' inch class'));
      out.push('');
      out.push(sub('ANGLE OPTIONS'));
      [[30, 'Detail / desktop monitor feel'], [35, 'Mixed viewing (THX-like)'], [40, 'Cinema immersion'], [50, 'Front row, minimal head movement']].forEach((a) => {
        const d2 = 2 * distIn * Math.tan(a[0] / 2 * D2R);
        out.push(kv(a[0] + ' degrees - ' + a[1], nf(d2, 1) + ' in diagonal'));
      });
      out.push('');
      out.push(sub('SIZE TABLE AT THIS DISTANCE'));
      const rows = [['Diagonal', 'Width (in)', 'Height (in)', 'PPI', 'Arcmin per pixel', 'Fits?']];
      [32, 43, 50, 55, 65, 75, 85, 98].forEach((d) => {
        const w = d * 16 / Math.sqrt(337);
        const h = d * 9 / Math.sqrt(337);
        const ppi = Math.sqrt(sq(resW) + sq(resW * 9 / 16)) / d;
        const arcmin = Math.atan(1 / ppi / distIn) * R2D * 60;
        const ang = Math.atan((w / 2) / distIn) * R2D * 2;
        rows.push([d + ' in', nf(w, 1), nf(h, 1), nf(ppi, 1), nf(arcmin, 2), nf(ang, 0) + ' deg']);
      });
      out.push(tab(rows, [9, 10, 10, 7, 14, 10]));
      out.push('');
      const chosen = [43, 50, 55, 65, 75, 85, 98].reduce((a, b) => (Math.abs(b - inches) < Math.abs(a - inches) ? b : a), 55);
      const cw = chosen * 16 / Math.sqrt(337), chh = chosen * 9 / Math.sqrt(337);
      out.push(sub('PHYSICAL CHECK FOR THE ' + chosen + '-INCH CLASS'));
      out.push(kv('Screen width', nf(cw, 1) + ' in = ' + nf(cw * 2.54, 0) + ' cm'));
      out.push(kv('Screen height', nf(chh, 1) + ' in = ' + nf(chh * 2.54, 0) + ' cm'));
      out.push(kv('Wall space needed', nf(cw + 2, 1) + ' x ' + nf(chh + 2, 1) + ' in including a 1 in bezel allowance'));
      out.push(kv('Viewing angle to the edges', nf(Math.atan((cw / 2) / distIn) * R2D * 2, 0) + ' degrees horizontal'));
      out.push(kv('Mount centre height', nf(eye, 1) + ' - ' + nf(chh * 0.15, 1) + ' = ' + nf(eye - chh * 0.15, 1) + ' in from the floor (screen centre slightly above eye line)'));
      out.push(kv('Tilt', (eye - chh * 0.15) > 48 ? 'tilt down 5-10 degrees if the centre sits above 48 in' : 'no tilt needed'));
      out.push('');
      out.push(kv('Retina distance for ' + resName, nf(resW / 60 * 1 / 12, 1) + ' ft - beyond this, extra pixels stop being visible'));
      out.push(kv('4K makes sense from', nf(3840 / 60 / 12, 1) + ' ft or closer; further away, 1080p looks the same'));
      out.push('');
      out.push(sub('SETUP NOTES'));
      out.push('- Centre the screen at or slightly below eye level; a TV above a fireplace is the most common comfort mistake.');
      out.push('- Keep 1 in of ventilation around the panel and avoid direct sunlight on a glossy finish.');
      out.push('- For sound, budget a soundbar: flat panels are thin because the speakers were removed.');
      out.push('- Measure the room, then the doorway: a 75-inch box often will not go up a narrow stair.');
      out.push('');
      out.push('Angles are perceptual guidelines (SMPTE 30 degrees minimum, THX 40 degrees maximum recommended). Your eyes and seating layout decide the final call.');
      return out.join('\n');
    }
  });

  /* ================================================================
     33. Twitch Earnings Calculator
     ================================================================ */
  add({
    id: 'twitch-earnings-calculator',
    name: 'Twitch Earnings Calculator',
    group: 'General Tools',
    desc: 'Estimate monthly streamer income from subscriptions, ad impressions, bits and donations, with per-hour rates and projections.',
    fields: [
      { k: 'viewers', l: 'Average concurrent viewers', t: 'number', v: '180' },
      { k: 'hours', l: 'Hours streamed per month', t: 'number', v: '80' },
      { k: 'subs', l: 'Paying subscribers', t: 'number', v: '220' },
      { k: 'tier1', l: 'Tier 1 share (%)', t: 'number', v: '80' },
      { k: 'tier2', l: 'Tier 2 share (%)', t: 'number', v: '15' },
      { k: 'ads', l: 'Ad minutes per hour', t: 'number', v: '3' },
      { k: 'cpm', l: 'Ad CPM ($ per 1,000 views)', t: 'number', v: '3.5' },
      { k: 'bits', l: 'Bits cheered per month', t: 'number', v: '18000' },
      { k: 'donos', l: 'Direct donations per month ($)', t: 'number', v: '150' },
      { k: 'split', l: 'Affiliate share (%)', t: 'number', v: '50' }
    ],
    run(v) {
      const viewers = clampN(v.viewers, 0, 1e6, 180);
      const hours = clampN(v.hours, 0, 744, 80);
      const subs = clampN(v.subs, 0, 1e6, 220);
      const t1 = clampN(v.tier1, 0, 100, 80), t2 = clampN(v.tier2, 0, 100, 15);
      const adMin = clampN(v.ads, 0, 12, 3);
      const cpm = clampN(v.cpm, 0, 100, 3.5);
      const bits = clampN(v.bits, 0, 1e8, 18000);
      const donos = clampN(v.donos, 0, 1e7, 150);
      const split = clampN(v.split, 0, 100, 50) / 100;
      const t3 = Math.max(0, 100 - t1 - t2);
      const tier1 = subs * t1 / 100 * 2.5;
      const tier2 = subs * t2 / 100 * 5;
      const tier3 = subs * t3 / 100 * 12.5;
      const subGross = tier1 + tier2 + tier3;
      const subNet = subGross * split;
      const adViews = viewers * hours * (adMin / 60) * 1.6;
      const adGross = adViews / 1000 * cpm;
      const adNet = adGross * split;
      const bitNet = bits / 100 * 0.01;
      const gross = subGross + adGross + bits / 100 * 0.01 * (1 / Math.max(0.2, split)) * split + donos;
      const net = subNet + adNet + bitNet + donos;
      const out = [];
      out.push(head('TWITCH EARNINGS ESTIMATE'));
      out.push(kv('Channel size', grp(viewers, 0) + ' average viewers, ' + grp(subs, 0) + ' subscribers'));
      out.push(kv('Broadcast time', nf(hours, 0) + ' h/month (' + nf(hours / 4.33, 1) + ' h/week)'));
      out.push(kv('Affiliate split assumed', nf(split * 100, 0) + '% of subscription and ad revenue'));
      out.push('');
      out.push(sub('MONTHLY BREAKDOWN'));
      out.push(kv('Tier 1 subs (' + nf(t1, 0) + '%)', money(tier1, '$', 2) + ' gross, ' + money(tier1 * split, '$', 2) + ' net'));
      out.push(kv('Tier 2 subs (' + nf(t2, 0) + '%)', money(tier2, '$', 2) + ' gross, ' + money(tier2 * split, '$', 2) + ' net'));
      if (t3 > 0) out.push(kv('Tier 3 subs (' + nf(t3, 0) + '%)', money(tier3, '$', 2) + ' gross, ' + money(tier3 * split, '$', 2) + ' net'));
      out.push(kv('Ad impressions', grp(adViews, 0) + ' at $' + nf(cpm, 2) + ' CPM'));
      out.push(kv('Ad revenue', money(adGross, '$', 2) + ' gross, ' + money(adNet, '$', 2) + ' net'));
      out.push(kv('Bits', nf(bits, 0) + ' bits = ' + money(bitNet, '$', 2) + ' to you'));
      out.push(kv('Donations', money(donos, '$', 2) + ' (usually paid in full)'));
      out.push('');
      out.push(kv('Net monthly total', money(net, '$', 2)));
      out.push(kv('Annualised', money(net * 12, '$', 0)));
      out.push(kv('Per streamed hour', money(net / Math.max(1, hours), '$', 2)));
      out.push(kv('Per subscriber', money(net / Math.max(1, subs), '$', 2) + ' per month'));
      out.push(kv('Per 1,000 viewers per hour', money(net / Math.max(1, viewers * hours) * 1000, '$', 2)));
      out.push('');
      out.push(sub('MIX'));
      const mix = [['Subscriptions', subNet], ['Ads', adNet], ['Bits', bitNet], ['Donations', donos]];
      mix.forEach((m) => {
        out.push(kv(m[0], money(m[1], '$', 2) + '  ' + pct(safeDiv(m[1], net, 0), 0) + '  ' + bar(safeDiv(m[1], net, 0), 18)));
      });
      out.push('');
      out.push(sub('WHAT MOVES THE NUMBER'));
      out.push(kv('Sub conversion', nf(safeDiv(subs, viewers, 0) * 100, 2) + '% of concurrent viewers - 2-4% is typical, 6%+ is strong community support'));
      out.push(kv('Ad load', nf(adMin, 1) + ' min/hour - 3 min is the pre-roll standard; more earns more but pushes viewers away'));
      out.push(kv('Growth scenario +20% subs', money((subNet * 1.2 + adNet + bitNet + donos), '$', 2) + ' per month'));
      out.push(kv('Cut hours to 40/month', money((subNet + adNet * 0.6 + bitNet + donos), '$', 2) + ' per month at a lower ad volume'));
      out.push('');
      out.push(sub('COSTS TO SUBTRACT'));
      out.push('- Tax set-aside: 25-30% of net where self-employment rules apply.');
      out.push('- Equipment and software: capture card, mic, overlays, editing tools.');
      out.push('- Moderators and editors if you pay them; per-hour rates beat revenue shares for predictability.');
      out.push('- Internet and electricity: a modest but real monthly line for a 100+ hour schedule.');
      out.push('');
      out.push('Model only: subscription prices, ad CPMs and split terms vary by country, contract and season. Treat it as a planning range, not a statement of what Twitch will pay.');
      return out.join('\n');
    }
  });

  /* ================================================================
     34. Twitter/X Character Counter
     ================================================================ */
  add({
    id: 'twitter-x-character-counter',
    name: 'Twitter/X Character Counter',
    group: 'General Tools',
    desc: 'Count a post with X weighting rules: 23 characters per link, double weight for CJK and emoji, plus thread splitting.',
    fields: [
      { k: 'text', l: 'Post text', t: 'textarea', v: 'Shipping a small update today: faster cold starts and a cleaner settings screen. Full notes at https://airtap.ai/notes \u2014 feedback welcome!' },
      { k: 'limit', l: 'Limit', t: 'select', v: 'Standard 280', opts: ['Standard 280', 'Verified 25,000', 'Custom'], o: ['Standard 280', 'Verified 25,000', 'Custom'] },
      { k: 'custom', l: 'Custom limit', t: 'number', v: '280' }
    ],
    run(v) {
      const text = String(v.text == null ? '' : v.text);
      const limitName = uStr(v.limit) || 'Standard 280';
      const limit = limitName.indexOf('25') === 0 ? 25000 : limitName === 'Custom' ? intN(v.custom, 1, 25000, 280) : 280;
      const isCJK = (cp) => (cp >= 0x1100 && cp <= 0x11ff) || (cp >= 0x2e80 && cp <= 0xa4cf) || (cp >= 0xac00 && cp <= 0xd7a3) || (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xfe30 && cp <= 0xfe4f) || (cp >= 0xff00 && cp <= 0xff60) || (cp >= 0xffe0 && cp <= 0xffe6);
      const isEmoji = (cp) => (cp >= 0x1f000 && cp <= 0x1faff) || (cp >= 0x2600 && cp <= 0x27bf) || (cp >= 0x2b00 && cp <= 0x2bff) || (cp >= 0xfe0f && cp <= 0xfe0f) || (cp >= 0x1f1e6 && cp <= 0x1f1ff);
      const urlRe = /https?:\/\/[^\s]+|www\.[^\s]+/gi;
      const urls = text.match(urlRe) || [];
      const urlWeight = urls.length * 23;
      const rest = text.replace(urlRe, ' ');
      const counts = { latin: 0, cjk: 0, emoji: 0, spaces: 0, punctuation: 0 };
      let weight = 0;
      const chars = Array.from(rest);
      for (let i = 0; i < chars.length; i++) {
        const ch = chars[i];
        const cp = ch.codePointAt(0);
        if (ch === ' ' || ch === '\n' || ch === '\t') { counts.spaces++; weight += 1; }
        else if (isEmoji(cp)) { counts.emoji++; weight += 2; }
        else if (isCJK(cp)) { counts.cjk++; weight += 2; }
        else if (/[a-zA-Z0-9]/.test(ch)) { counts.latin++; weight += 1; }
        else { counts.punctuation++; weight += 1; }
      }
      const total = weight + urlWeight;
      const remaining = limit - total;
      const out = [];
      out.push(head('POST WEIGHT COUNTER'));
      out.push(kv('Limit', grp(limit, 0) + ' weighted characters (' + limitName + ')'));
      out.push(kv('Weighted count', grp(total, 0)));
      out.push(kv('Remaining', remaining >= 0 ? grp(remaining, 0) : 'over by ' + grp(-remaining, 0)));
      out.push(kv('Usage', pct(clamp(total / limit, 0, 2), 1) + '  ' + bar(total / limit, 24)));
      out.push(kv('Status', remaining >= 0 ? 'fits' : 'too long - trim ' + grp(-remaining, 0) + ' weighted characters'));
      out.push('');
      out.push(sub('WHAT IS COUNTED'));
      const rows = [['Element', 'Raw', 'Weight each', 'Weight']];
      rows.push(['Letters and digits', String(counts.latin), '1', String(counts.latin)]);
      rows.push(['Spaces and newlines', String(counts.spaces), '1', String(counts.spaces)]);
      rows.push(['Punctuation', String(counts.punctuation), '1', String(counts.punctuation)]);
      rows.push(['CJK / Hangul / Kana', String(counts.cjk), '2', String(counts.cjk * 2)]);
      rows.push(['Emoji', String(counts.emoji), '2', String(counts.emoji * 2)]);
      rows.push(['Links', String(urls.length), '23', String(urlWeight)]);
      rows.push(['Total', String(Array.from(text).length), '-', String(total)]);
      out.push(tab(rows, [-22, 6, 11, 8]));
      out.push('');
      if (urls.length) {
        out.push(sub('LINKS'));
        urls.forEach((u, i) => out.push('  ' + (i + 1) + '. ' + (u.length > 60 ? u.slice(0, 57) + '...' : u) + '  (' + u.length + ' raw chars -> 23 counted)'));
        out.push('');
      }
      out.push(sub('LINE BY LINE'));
      linesList(text).forEach((line, i) => {
        let w2 = 0;
        const lr = line.replace(urlRe, ' ');
        Array.from(lr).forEach((ch) => {
          const cp = ch.codePointAt(0);
          w2 += isEmoji(cp) || isCJK(cp) ? 2 : 1;
        });
        w2 += (line.match(urlRe) || []).length * 23;
        out.push('  ' + (i + 1) + ': ' + String(w2).padStart(3) + '  ' + (line.length > 56 ? line.slice(0, 53) + '...' : line));
      });
      out.push('');
      if (remaining < 0) {
        out.push(sub('HOW TO GET UNDER THE LIMIT'));
        out.push('- Drop ' + Math.ceil(-remaining / 23) + ' link(s) or move them to a reply.');
        out.push('- Cut ' + grp(-remaining, 0) + ' characters, roughly ' + Math.ceil(-remaining / 5.6) + ' words at 5.6 characters per word.');
        out.push('- Split into a thread using the plan below.');
      } else {
        out.push(sub('ROOM TO ADD'));
        out.push(kv('Words of room', nf(remaining / 5.6, 0) + ' at an average 5.6 characters per word'));
        out.push(kv('One more link', remaining >= 23 ? 'fits (' + grp(remaining - 23, 0) + ' left after the 23-character weight)' : 'does not fit'));
        out.push(kv('Emoji', Math.floor(remaining / 2) + ' more at 2 each'));
      }
      out.push('');
      out.push(sub('THREAD SPLIT'));
      const words = text.split(/(\s+)/);
      let chunk = '';
      let part = 1;
      const parts = [];
      const weigh = (s2) => {
        let w2 = 0;
        const lr = s2.replace(urlRe, ' ');
        Array.from(lr).forEach((ch) => {
          const cp = ch.codePointAt(0);
          w2 += isEmoji(cp) || isCJK(cp) ? 2 : 1;
        });
        return w2 + (s2.match(urlRe) || []).length * 23;
      };
      words.forEach((w2) => {
        if (weigh(chunk + w2) > limit - 6) {
          if (chunk.trim()) { parts.push(chunk.trim()); chunk = ''; }
        }
        chunk += w2;
      });
      if (chunk.trim()) parts.push(chunk.trim());
      parts.forEach((p, i) => {
        out.push('  Part ' + (i + 1) + '/' + parts.length + ' (' + weigh(p) + '/' + limit + '): ' + (p.length > 60 ? p.slice(0, 57) + '...' : p));
      });
      if (parts.length > 6) out.push('  Long threads lose readers: consider a link to a longer post instead.');
      out.push('');
      out.push('Weighting follows the standard X counting rules (links fixed at 23, CJK and emoji at 2). Limits change with account type, so confirm in the composer before posting.');
      return out.join('\n');
    }
  });

  /* ================================================================
     35. Twitter/X Timestamp Converter
     ================================================================ */
  add({
    id: 'twitter-x-timestamp-converter',
    name: 'Twitter/X Timestamp Converter',
    group: 'General Tools',
    desc: 'Decode the creation time hiding inside a post ID or URL, or turn a date into the ID range that a search can use.',
    fields: [
      { k: 'input', l: 'Post ID, post URL or ISO date', t: 'text', v: 'https://x.com/airtap/status/1800000000000000000' },
      { k: 'zone', l: 'Display time zone offset', t: 'number', v: '5.5' }
    ],
    run(v) {
      const raw = uStr(v.input);
      const zone = clampN(v.zone, -12, 14, 5.5);
      const EPOCH = 1288834974657;
      const out = [];
      out.push(head('TIMESTAMP CONVERTER'));
      out.push(kv('Input', raw.length > 70 ? raw.slice(0, 67) + '...' : raw || '(empty)'));
      out.push(kv('Display zone', 'UTC' + (zone >= 0 ? '+' : '') + nf(zone, 1)));
      out.push('');
      const idMatch = raw.match(/(\d{15,20})/);
      const fmtLocal = (ms) => {
        const d = new Date(ms + zone * 3600 * 1000);
        if (!Number.isFinite(d.getTime())) return 'invalid';
        return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) + ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + ':' + pad2(d.getUTCSeconds());
      };
      const fmtUTC = (ms) => {
        const d = new Date(ms);
        if (!Number.isFinite(d.getTime())) return 'invalid';
        return d.toISOString().replace('T', ' ').replace(/\.\d+Z/, ' UTC');
      };
      if (idMatch) {
        const idStr = idMatch[1];
        const ms = Number(BigInt(idStr) >> 22n) + EPOCH;
        const d = new Date(ms);
        out.push(sub('DECODED'));
        out.push(kv('Post ID', idStr + ' (' + idStr.length + ' digits)'));
        out.push(kv('Timestamp (UTC)', fmtUTC(ms)));
        out.push(kv('Your time', fmtLocal(ms)));
        out.push(kv('Unix seconds', String(Math.floor(ms / 1000))));
        out.push(kv('Unix milliseconds', String(ms)));
        out.push(kv('Snowflake epoch offset', '+ ' + EPOCH + ' ms (Twitter epoch, 2010-11-04)'));
        out.push(kv('Age', nf(Math.max(0, (Date.UTC(2027, 0, 2) - ms) / 86400000), 1) + ' days relative to 2027-01-02'));
        out.push(kv('Machine / sequence bits', 'top 22 bits reserved: ' + (idStr.length >= 18 ? 'includes a worker id and per-ms sequence' : 'short ID, may be from a third-party client')));
        out.push(kv('ID type', idStr.length >= 19 ? 'current snowflake format' : 'legacy-style numeric ID, timestamp may not follow the snowflake epoch'));
        out.push('');
        out.push(sub('LINKS'));
        out.push('  https://x.com/i/status/' + idStr);
        out.push('  https://x.com/i/web/status/' + idStr);
        out.push('');
      } else {
        out.push('No numeric post ID found in the input.');
        out.push('');
      }
      const dateMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/);
      if (dateMatch && !idMatch) {
        const ms = Date.UTC(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]), Number(dateMatch[4] || 0), Number(dateMatch[5] || 0), Number(dateMatch[6] || 0)) - zone * 3600 * 1000;
        const lo = ((Math.floor(ms - EPOCH) << 22) >>> 0).toString();
        out.push(sub('DATE TO ID'));
        out.push(kv('Parsed date', dateMatch[0]));
        out.push(kv('Epoch milliseconds', String(ms)));
        out.push(kv('Lowest ID for that second', lo));
        out.push(kv('Search hint', 'since:' + dateMatch[1] + '-' + dateMatch[2] + '-' + dateMatch[3] + ' until:' + dateMatch[1] + '-' + dateMatch[2] + '-' + dateMatch[3]));
        out.push(kv('Note', 'IDs are ordered by time, so an ID range narrows a search to a window'));
        out.push('');
      }
      out.push(sub('REFERENCE POINTS'));
      [['Twitter snowflake epoch', 1288834974657], ['Post #1 era (2006)', Date.UTC(2006, 2, 21)], ['Short-code launch (2010)', Date.UTC(2010, 10, 4)], ['X rebrand (2023)', Date.UTC(2023, 6, 23)], ['Today (2027-01-02)', Date.UTC(2027, 0, 2)]].forEach((r) => {
        out.push(kv(r[0], fmtUTC(r[1]) + '  (epoch ' + Math.floor((r[1] - EPOCH) / 1000) + ')'));
      });
      out.push('');
      out.push(sub('HOW THE DECODE WORKS'));
      out.push('- A post ID is a 64-bit snowflake: the top 41 bits are milliseconds since the Twitter epoch, then 10 bits of machine ID and 12 bits of sequence.');
      out.push('- Shift the ID right by 22 bits and add 1288834974657 to get the Unix millisecond timestamp.');
      out.push('- IDs are monotonic, which is why you can order posts without a date field and why gaps exist between users.');
      out.push('- Third-party clients and bridge bots sometimes post non-snowflake IDs; if the decoded date looks impossible, the ID is one of those.');
      out.push('');
      out.push('Decoded locally from the ID digits; no post is fetched.');
      return out.join('\n');
    }
  });

  /* ================================================================
     36. Vehicle Towing Capacity Calculator
     ================================================================ */
  add({
    id: 'vehicle-towing-capacity-calculator',
    name: 'Vehicle Towing Capacity Calculator',
    group: 'General Tools',
    desc: 'Compare a loaded tow combination with its ratings: payload, gross combined weight, hitch load and the trailer weight actually available.',
    fields: [
      { k: 'gcwr', l: 'Gross combined weight rating (lb)', t: 'number', v: '14000' },
      { k: 'gvwr', l: 'Vehicle gross weight rating (lb)', t: 'number', v: '7000' },
      { k: 'curb', l: 'Curb weight of the tow vehicle (lb)', t: 'number', v: '5400' },
      { k: 'people', l: 'Passengers and gear in the vehicle (lb)', t: 'number', v: '600' },
      { k: 'trailer', l: 'Trailer weight as loaded (lb)', t: 'number', v: '6000' },
      { k: 'tongue', l: 'Tongue weight (lb)', t: 'number', v: '720' },
      { k: 'hitch', l: 'Hitch rating (lb)', t: 'number', v: '800' },
      { k: 'axleRear', l: 'Rear axle rating (lb)', t: 'number', v: '3900' }
    ],
    run(v) {
      const gcwr = clampN(v.gcwr, 0, 60000, 14000);
      const gvwr = clampN(v.gvwr, 0, 30000, 7000);
      const curb = clampN(v.curb, 0, 30000, 5400);
      const people = clampN(v.people, 0, 5000, 600);
      const trailer = clampN(v.trailer, 0, 40000, 6000);
      const tongue = clampN(v.tongue, 0, 8000, 720);
      const hitch = clampN(v.hitch, 0, 8000, 800);
      const axleRear = clampN(v.axleRear, 0, 20000, 3900);
      const payload = Math.max(0, gvwr - curb);
      const vehicleLoaded = curb + people + tongue;
      const gcw = vehicleLoaded + trailer;
      const usableTrailerByGcwr = Math.max(0, gcwr - vehicleLoaded);
      const usableTrailerByPayload = Math.max(0, (payload - people - tongue) * 10);
      const maxTrailer = Math.min(usableTrailerByGcwr, trailer);
      const out = [];
      out.push(head('TOWING CAPACITY CHECK'));
      out.push(kv('Vehicle payload capacity', grp(payload, 0) + ' lb (' + grp(gvwr, 0) + ' GVWR - ' + grp(curb, 0) + ' curb)'));
      out.push(kv('Payload used', grp(people + tongue, 0) + ' lb (' + grp(people, 0) + ' people/gear + ' + grp(tongue, 0) + ' tongue)'));
      out.push(kv('Payload left', grp(payload - people - tongue, 0) + ' lb'));
      out.push(kv('Vehicle loaded weight', grp(vehicleLoaded, 0) + ' lb vs ' + grp(gvwr, 0) + ' GVWR'));
      out.push(kv('Combined weight', grp(gcw, 0) + ' lb vs ' + grp(gcwr, 0) + ' GCWR'));
      out.push(kv('GCWR used', pct(safeDiv(gcw, gcwr, 0), 1) + '  ' + bar(safeDiv(gcw, gcwr, 0), 22)));
      out.push('');
      out.push(sub('LIMIT CHECKS'));
      const checks = [
        ['Payload', people + tongue, payload, 'lb'],
        ['GVWR', vehicleLoaded, gvwr, 'lb'],
        ['GCWR', gcw, gcwr, 'lb'],
        ['Hitch rating', tongue, hitch, 'lb'],
        ['Trailer weight', trailer, maxTrailer, 'lb']
      ];
      checks.forEach((c) => {
        const over = c[1] > c[2];
        out.push(kv(c[0], grp(c[1], 0) + ' / ' + grp(c[2], 0) + ' ' + c[3] + '  ' + (over ? 'OVER by ' + grp(c[1] - c[2], 0) : grp(c[2] - c[1], 0) + ' spare')));
      });
      out.push('');
      out.push(kv('Tongue percentage', pct(safeDiv(tongue, trailer, 0), 1) + ' (target 10-15%)'));
      out.push(kv('Verdict', (people + tongue > payload || vehicleLoaded > gvwr || gcw > gcwr || tongue > hitch) ? 'NOT SAFE as loaded - see reductions below' : 'within ratings on paper'));
      out.push('');
      out.push(sub('WHAT THE TRAILER CAN WEIGH'));
      out.push(kv('Limited by GCWR', grp(usableTrailerByGcwr, 0) + ' lb'));
      out.push(kv('Limited by payload', grp(usableTrailerByPayload, 0) + ' lb (assuming a 10% tongue)'));
      out.push(kv('Practical maximum', grp(Math.min(usableTrailerByGcwr, usableTrailerByPayload), 0) + ' lb'));
      out.push(kv('Your current trailer', grp(trailer, 0) + ' lb - ' + (trailer <= Math.min(usableTrailerByGcwr, usableTrailerByPayload) ? 'acceptable' : 'exceeds the practical maximum')));
      out.push('');
      out.push(sub('HOW TO GET LEGAL'));
      if (gcw > gcwr) out.push('- Reduce combined weight by ' + grp(gcw - gcwr, 0) + ' lb: shift gear out of the trailer or the vehicle, or tow with less water and fuel.');
      if (people + tongue > payload) out.push('- Payload is over by ' + grp(people + tongue - payload, 0) + ' lb: move heavy items to the trailer axle area, or travel with fewer passengers.');
      if (tongue > hitch) out.push('- Tongue weight exceeds the hitch by ' + grp(tongue - hitch, 0) + ' lb: use a weight-distribution hitch rated above ' + grp(tongue, 0) + ' lb.');
      if (safeDiv(tongue, trailer, 0) > 0.15) out.push('- Tongue is high: move 50-100 lb rearward within the trailer, but keep it above 10%.');
      if (safeDiv(tongue, trailer, 0) < 0.1 && trailer > 0) out.push('- Tongue is low: move cargo forward of the axle to raise it toward 12%.');
      out.push('');
      out.push(sub('REAR AXLE CONTEXT'));
      out.push(kv('Rear axle rating', grp(axleRear, 0) + ' lb'));
      out.push(kv('Estimated rear axle load', grp(curb * 0.45 + people * 0.6 + tongue * 1.4, 0) + ' lb (curb 45%/people 60% bias plus tongue and lever effect)'));
      out.push(kv('Axle verdict', (curb * 0.45 + people * 0.6 + tongue * 1.4) > axleRear ? 'likely over - weigh at a scale' : 'likely within, but confirm at a scale'));
      out.push('');
      out.push(sub('BEFORE YOU TOW'));
      out.push('1. Read the driver door plate, not the brochure: payload and axle ratings are vehicle-specific.');
      out.push('2. Weigh the combination at a public scale: one pass with the trailer, one without.');
      out.push('3. Check the hitch, ball, chains, brake controller and tyre pressures at towing pressure.');
      out.push('4. Trailer brakes are required in most places above 1,500-3,000 lb; do not rely on the tow vehicle alone.');
      out.push('5. Keep speed down and expect longer stopping distances loaded.');
      out.push('');
      out.push('Ratings from the vehicle and hitch manufacturers govern here. This check uses the numbers entered and does not certify the combination.');
      return out.join('\n');
    }
  });

  /* ================================================================
     37. Vehicle Weight Distribution Calculator
     ================================================================ */
  add({
    id: 'vehicle-weight-distribution-calculator',
    name: 'Vehicle Weight Distribution Calculator',
    group: 'General Tools',
    desc: 'Find front and rear axle loading, the longitudinal centre of gravity and what happens when you add weight at a chosen point.',
    fields: [
      { k: 'wheelbase', l: 'Wheelbase (in)', t: 'number', v: '110' },
      { k: 'front', l: 'Front axle weight (lb)', t: 'number', v: '1900' },
      { k: 'rear', l: 'Rear axle weight (lb)', t: 'number', v: '1400' },
      { k: 'addLoad', l: 'Additional load (lb)', t: 'number', v: '300' },
      { k: 'loadDist', l: 'Load position from front axle (in)', t: 'number', v: '80' },
      { k: 'track', l: 'Track width (in)', t: 'number', v: '60' }
    ],
    run(v) {
      const wb = clampN(v.wheelbase, 60, 250, 110);
      const front = clampN(v.front, 0, 20000, 1900);
      const rear = clampN(v.rear, 0, 20000, 1400);
      const add = clampN(v.addLoad, -5000, 10000, 300);
      const pos = clampN(v.loadDist, -50, 400, 80);
      const track = clampN(v.track, 40, 100, 60);
      const total = front + rear;
      const cgFromFront = safeDiv(rear * wb, Math.max(1, total), wb / 2);
      const newFront = front + add * (1 - pos / wb);
      const newRear = rear + add * (pos / wb);
      const newTotal = total + add;
      const newCg = safeDiv(newRear * wb, Math.max(1, newTotal), cgFromFront);
      const out = [];
      out.push(head('WEIGHT DISTRIBUTION'));
      out.push(kv('Wheelbase', nf(wb, 1) + ' in  (' + nf(wb * 25.4, 0) + ' mm)'));
      out.push(kv('Total weight', grp(total, 0) + ' lb  (' + grp(total / 2.20462, 0) + ' kg)'));
      out.push(kv('Front axle', grp(front, 0) + ' lb = ' + pct(safeDiv(front, total, 0), 1)));
      out.push(kv('Rear axle', grp(rear, 0) + ' lb = ' + pct(safeDiv(rear, total, 0), 1)));
      out.push(kv('Centre of gravity', nf(cgFromFront, 1) + ' in behind the front axle'));
      out.push(kv('CG as share of wheelbase', pct(safeDiv(cgFromFront, wb, 0), 1) + '  ' + bar(safeDiv(cgFromFront, wb, 0), 22)));
      out.push('');
      out.push(sub('STATIC BALANCE CHECK'));
      [['Front-heavy (understeer risk)', 0, 0.45], ['Neutral (typical)', 0.45, 0.58], ['Rear-biased (oversteer risk)', 0.58, 1.1]].forEach((b) => {
        const share = 1 - safeDiv(cgFromFront, wb, 0);
        out.push(kv(b[0], (share >= b[1] && share < b[2] ? 'yes  ' : 'no   ') + 'front share ' + pct(share, 1)));
      });
      out.push('');
      out.push(sub('ADDING ' + grp(add, 0) + ' LB AT ' + nf(pos, 0) + ' IN'));
      out.push(kv('Front axle becomes', grp(newFront, 0) + ' lb (' + (newFront - front >= 0 ? '+' : '') + grp(newFront - front, 0) + ')'));
      out.push(kv('Rear axle becomes', grp(newRear, 0) + ' lb (' + (newRear - rear >= 0 ? '+' : '') + grp(newRear - rear, 0) + ')'));
      out.push(kv('New total', grp(newTotal, 0) + ' lb'));
      out.push(kv('New CG position', nf(newCg, 1) + ' in from the front axle (' + (newCg - cgFromFront >= 0 ? '+' : '') + nf(newCg - cgFromFront, 1) + ' in rearward)'));
      out.push(kv('Lever split', pct(1 - pos / wb, 1) + ' to the front axle, ' + pct(pos / wb, 1) + ' to the rear'));
      out.push('');
      out.push(sub('PER WHEEL'));
      out.push(kv('Front left / right', grp(newFront / 2, 0) + ' lb each'));
      out.push(kv('Rear left / right', grp(newRear / 2, 0) + ' lb each'));
      out.push(kv('Lateral track', nf(track, 0) + ' in - a load offset 12 in sideways shifts ' + grp(Math.abs(add) * 12 / Math.max(1, track), 0) + ' lb between the left and right wheels'));
      out.push(kv('Tyre load index needed', 'at least ' + Math.ceil(safeDiv(Math.max(newFront, newRear) / 2, 1) / 50) * 50 + ' lb per tyre; check the index table on the sidewall'));
      out.push('');
      out.push(sub('LOAD POSITION TABLE'));
      const rows = [['Load position', 'Front gets', 'Rear gets', 'New CG']];
      [0, 0.25, 0.5, 0.75, 1, 1.2].forEach((f2) => {
        const p2 = f2 * wb;
        const nf2 = front + add * (1 - f2), nr2 = rear + add * f2;
        rows.push([nf(p2, 0) + ' in', grp(nf2, 0), grp(nr2, 0), nf(safeDiv(nr2 * wb, Math.max(1, front + rear + add), cgFromFront), 1) + ' in']);
      });
      out.push(tab(rows, [14, 11, 11, 10]));
      out.push('');
      out.push(sub('PRACTICAL NOTES'));
      out.push('- Anything placed behind the rear axle takes weight off the front axle by the same lever rule; that is why a loaded boot changes steering feel.');
      out.push('- Keep the CG within the middle half of the wheelbase for predictable handling.');
      out.push('- A 1% front-share change is roughly 30-50 lb on a 3,300 lb car: small shifts matter at the limit.');
      out.push('- Weigh each axle separately at a scale rather than trusting the brochure distribution.');
      out.push('');
      out.push('Static lever-rule estimate: suspension geometry, anti-roll bars and dynamic load transfer under braking or cornering are not included.');
      return out.join('\n');
    }
  });

  /* ================================================================
     38. VLSM Calculator
     ================================================================ */
  add({
    id: 'vlsm-calculator',
    name: 'VLSM Calculator',
    group: 'General Tools',
    desc: 'Split one IPv4 network into right-sized subnets: sorted allocation, usable ranges, broadcast addresses and leftover space.',
    fields: [
      { k: 'network', l: 'Base network (CIDR)', t: 'text', v: '192.168.10.0/24' },
      { k: 'needs', l: 'Subnet host requirements (name:hosts per line)', t: 'textarea', v: 'Sales:60\nEngineering:28\nGuest Wi-Fi:12\nPoint-to-point:2' },
      { k: 'mask', l: 'Mask display', t: 'select', v: 'Dotted decimal', opts: ['Dotted decimal', 'Prefix only', 'Both'], o: ['Dotted decimal', 'Prefix only', 'Both'] }
    ],
    run(v) {
      const netStr = uStr(v.network) || '192.168.10.0/24';
      const parts = netStr.split('/');
      const ipParts = String(parts[0] || '').trim().split('.');
      const prefix = intN(parts[1], 0, 32, 24);
      const octets = [0, 1, 2, 3].map((i) => clampN(ipParts[i], 0, 255, [192, 168, 10, 0][i]));
      const ipToInt = (o) => ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3];
      const intToIp = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
      const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      const baseInt = (ipToInt(octets) & maskInt) >>> 0;
      const total = Math.pow(2, 32 - prefix);
      const out = [];
      out.push(head('VLSM PLAN'));
      out.push(kv('Base network', intToIp(baseInt) + '/' + prefix));
      out.push(kv('Mask', intToIp(maskInt)));
      out.push(kv('Address space', grp(total, 0) + ' addresses (' + grp(total - 2, 0) + ' usable in a plain /' + prefix + ')'));
      const reqs = linesList(v.needs).map((line) => line.trim()).filter(Boolean).map((line) => {
        const m = line.match(/^(.*?)[:,\s]+(\d+)\s*$/);
        if (!m) return null;
        const hosts = clampN(m[2], 1, 1000000, 10);
        return { name: m[1].trim().slice(0, 24), hosts: Math.round(hosts) };
      }).filter(Boolean);
      if (!reqs.length) {
        out.push('');
        out.push('No subnet requirements read. Use one line per subnet: name:hosts');
        out.push('Example: Sales:60');
        return out.join('\n');
      }
      const needBits = (h) => Math.max(2, 32 - Math.ceil(Math.log(Math.max(1, h + 2)) / Math.LN2));
      const alloc = reqs.map((r, i) => ({
        name: r.name, hosts: r.hosts, prefix: needBits(r.hosts), order: i,
        size: Math.pow(2, 32 - needBits(r.hosts))
      })).sort((a, b) => a.prefix - b.prefix || b.hosts - a.hosts || a.order - b.order);
      let cursor = baseInt;
      const limit = baseInt + total;
      let failed = null;
      alloc.forEach((a) => {
        if (cursor + a.size > limit) { failed = a; return; }
        a.net = cursor;
        a.bcast = cursor + a.size - 1;
        cursor += a.size;
      });
      if (failed) {
        out.push('');
        out.push('Not enough space: ' + failed.name + ' (' + failed.hosts + ' hosts, /' + failed.prefix + ') does not fit in ' + intToIp(baseInt) + '/' + prefix + '.');
        out.push('Options: use a larger base network, or trim the largest requirement.');
        out.push('');
      }
      const maskStyle = uStr(v.mask) || 'Dotted decimal';
      out.push('');
      out.push(sub('ALLOCATION (largest first)'));
      const rows = [['Subnet', 'Need', 'Prefix', 'Network', 'Usable range', 'Broadcast']];
      alloc.filter((a) => a.net !== undefined).forEach((a) => {
        const usable = a.size > 2 ? intToIp(a.net + 1) + ' - ' + intToIp(a.bcast - 1) : 'none (point-to-point)';
        const pref = maskStyle === 'Prefix only' ? '/' + a.prefix : maskStyle === 'Both' ? intToIp((a.prefix === 0 ? 0 : (0xffffffff << (32 - a.prefix)) >>> 0)) + ' (/' + a.prefix + ')' : intToIp((a.prefix === 0 ? 0 : (0xffffffff << (32 - a.prefix)) >>> 0));
        rows.push([a.name, String(a.hosts), '/' + a.prefix, intToIp(a.net), usable, intToIp(a.bcast)]);
      });
      out.push(tab(rows, [-22, 6, 7, -17, -34, -17]));
      out.push('');
      out.push(sub('SPACE ACCOUNTING'));
      const used = cursor - baseInt;
      out.push(kv('Allocated', grp(used, 0) + ' of ' + grp(total, 0) + ' addresses (' + pct(safeDiv(used, total, 0), 1) + ')'));
      out.push(kv('Remaining', grp(Math.max(0, total - used), 0) + ' addresses'));
      const freeAddr = Math.max(0, total - used);
      if (freeAddr >= 2) {
        let bestTxt = '';
        for (let p2 = prefix; p2 <= 32; p2++) {
          const size2 = Math.pow(2, 32 - p2);
          const start2 = Math.ceil(cursor / size2) * size2;
          if (size2 <= freeAddr && start2 + size2 <= limit) {
            bestTxt = intToIp(start2) + '/' + p2 + ' (' + size2 + ' addresses, ' + Math.max(0, size2 - 2) + ' usable)';
            break;
          }
        }
        out.push(kv('Largest free block', bestTxt || 'no aligned block left'));
        out.push(kv('Free space', intToIp(cursor) + ' to ' + intToIp(limit - 1) + ' (' + freeAddr + ' addresses, ' + pct(safeDiv(freeAddr, total, 0), 1) + ')'));
      }
      out.push(kv('Efficiency', pct(safeDiv(reqs.reduce((a, b) => a + b.hosts, 0), Math.max(1, used), 0), 1) + ' of the allocated space is actually used by hosts'));
      out.push('');
      out.push(sub('VERIFICATION'));
      const sorted = alloc.filter((a) => a.net !== undefined);
      let overlap = false;
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].net < sorted[i - 1].bcast + 1) overlap = true;
      }
      out.push(kv('Overlaps', overlap ? 'DETECTED - regenerate the plan' : 'none'));
      out.push(kv('Alignment', sorted.every((a) => a.net % a.size === 0) ? 'every subnet starts on its natural boundary' : 'a subnet is misaligned'));
      out.push(kv('Hosts requested', grp(reqs.reduce((a, b) => a + b.hosts, 0), 0) + ' in ' + reqs.length + ' subnets'));
      out.push('');
      out.push(sub('BINARY VIEW'));
      const maskBits = Array.from({ length: 32 }, (_, i) => (i < prefix ? '1' : '0')).join('');
      out.push(kv('Prefix ' + prefix, maskBits.slice(0, 8) + '.' + maskBits.slice(8, 16) + '.' + maskBits.slice(16, 24) + '.' + maskBits.slice(24)));
      out.push(kv('Host bits', String(32 - prefix) + ' -> ' + Math.max(0, 32 - prefix - 1) + ' bits for host numbers plus broadcast' + (prefix === 31 ? ' (RFC 3021 point-to-point)' : '')));
      out.push('');
      out.push(sub('PRACTICE PROBLEMS'));
      sorted.slice(0, 3).forEach((a, i) => {
        out.push('  ' + (i + 1) + '. A subnet needs ' + a.hosts + ' hosts: which prefix fits, and what is the last usable address of ' + intToIp(a.net) + ' with that prefix?');
        out.push('     answer: /' + a.prefix + ', last usable ' + (a.size > 2 ? intToIp(a.bcast - 1) : 'n/a'));
      });
      out.push('');
      out.push('VLSM sorts the largest block first and then carves upwards so that no block sits inside another. Every subnet here starts on its natural boundary, which is what makes route summarisation possible.');
      return out.join('\n');
    }
  });

  /* ================================================================
     39. Voronoi Diagram Generator
     ================================================================ */
  add({
    id: 'voronoi-diagram-generator',
    name: 'Voronoi Diagram Generator',
    group: 'General Tools',
    desc: 'Turn seed points into a Voronoi plan: nearest-neighbour distances, cell area estimates, an ASCII map and SVG sizing.',
    fields: [
      { k: 'points', l: 'Seed points (x,y per line, 0-100)', t: 'textarea', v: '15,20\n35,15\n58,26\n80,18\n22,62\n48,55\n72,68\n88,58' },
      { k: 'metric', l: 'Distance metric', t: 'select', v: 'Euclidean', opts: ['Euclidean', 'Manhattan', 'Chebyshev', 'Minkowski p=3'], o: ['Euclidean', 'Manhattan', 'Chebyshev', 'Minkowski p=3'] },
      { k: 'cols', l: 'Map width (cells)', t: 'number', v: '60' },
      { k: 'rows', l: 'Map height (cells)', t: 'number', v: '26' },
      { k: 'size', l: 'SVG width (px)', t: 'number', v: '900' }
    ],
    run(v) {
      const metric = uStr(v.metric) || 'Euclidean';
      const cols = intN(v.cols, 10, 120, 60);
      const rows = intN(v.rows, 6, 60, 26);
      const W = clampN(v.size, 200, 6000, 900);
      const pts = linesList(v.points).map((line) => {
        const m = line.match(/(-?[0-9.]+)\s*[, ]\s*(-?[0-9.]+)/);
        return m ? { x: clampN(m[1], -500, 500, 50), y: clampN(m[2], -500, 500, 50) } : null;
      }).filter(Boolean);
      const out = [];
      out.push(head('VORONOI PLAN'));
      if (pts.length < 2) {
        out.push('At least two seed points are needed. Use one "x,y" pair per line within 0-100.');
        out.push('Example: 20,30');
        return out.join('\n');
      }
      const dist = (a, b) => {
        const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
        if (metric === 'Manhattan') return dx + dy;
        if (metric === 'Chebyshev') return Math.max(dx, dy);
        if (metric.indexOf('Minkowski') === 0) return Math.pow(Math.pow(dx, 3) + Math.pow(dy, 3), 1 / 3);
        return Math.sqrt(dx * dx + dy * dy);
      };
      const counts = pts.map(() => 0);
      let ambiguous = 0;
      const grid = [];
      for (let r = 0; r < rows; r++) {
        const line = [];
        for (let c = 0; c < cols; c++) {
          const px = c / Math.max(1, cols - 1) * 100;
          const py = r / Math.max(1, rows - 1) * 100;
          let best = 0, bestD = Infinity, tie = false;
          pts.forEach((p, i) => {
            const d = dist({ x: px, y: py }, p);
            if (d < bestD - 1e-9) { bestD = d; best = i; tie = false; }
            else if (Math.abs(d - bestD) < 1e-9) tie = true;
          });
          counts[best]++;
          if (tie) ambiguous++;
          line.push(String.fromCharCode(65 + best % 26));
        }
        grid.push(line);
      }
      out.push(kv('Seed points', String(pts.length) + ' (' + metric + ' distance)'));
      out.push(kv('Map resolution', cols + ' x ' + rows + ' sample cells'));
      out.push('');
      out.push(sub('CELL AREA ESTIMATE'));
      const totalCells = cols * rows;
      const rowsT = [['Seed', 'Point', 'Sample cells', 'Area share']];
      pts.forEach((p, i) => {
        rowsT.push([String.fromCharCode(65 + i % 26), nf(p.x, 1) + ', ' + nf(p.y, 1), String(counts[i]), pct(safeDiv(counts[i], totalCells, 0), 1)]);
      });
      out.push(tab(rowsT, [-6, -12, 13, 11]));
      out.push(kv('Total sampled', String(totalCells)));
      out.push(kv('Boundary cells (equidistant)', String(ambiguous)));
      out.push('');
      out.push(sub('ASCII MAP (A, B, C ... = nearest seed)'));
      grid.forEach((line) => out.push('  ' + line.join('')));
      out.push('');
      out.push(sub('NEAREST-NEIGHBOUR ANALYSIS'));
      let minNN = Infinity, maxNN = 0, sumNN = 0;
      pts.forEach((p, i) => {
        let best = Infinity;
        pts.forEach((q, j) => { if (i !== j) best = Math.min(best, dist(p, q)); });
        if (Number.isFinite(best)) { minNN = Math.min(minNN, best); maxNN = Math.max(maxNN, best); sumNN += best; }
      });
      out.push(kv('Closest pair', nf(minNN, 2) + ' units - these two share the smallest cells'));
      out.push(kv('Furthest nearest neighbour', nf(maxNN, 2) + ' units - this seed sits alone with a big cell'));
      out.push(kv('Mean spacing', nf(sumNN / pts.length, 2) + ' units'));
      out.push(kv('Target spacing for even cells', nf(Math.sqrt(100 * 100 / pts.length), 2) + ' units on a 100 x 100 canvas'));
      out.push(kv('Uniformity', nf(maxNN / Math.max(0.01, minNN), 2) + 'x spread between closest and most isolated seed (' + (maxNN / Math.max(0.01, minNN) < 2.2 ? 'reasonably even' : 'uneven - expect very different cell sizes') + ')'));
      out.push('');
      out.push(sub('RENDERING'));
      out.push(kv('SVG canvas', Math.round(W) + ' x ' + Math.round(W * rows / cols) + ' px viewBox'));
      out.push(kv('Polygons to draw', pts.length + ' cells, each sharing edges with its neighbours'));
      out.push(kv('Edges to compute', 'about ' + (3 * pts.length - 6) + ' for a planar triangulation of these seeds'));
      out.push(kv('Label placement', 'at the seed point, 0.6x the mean spacing in font size'));
      out.push(kv('Colour', 'assign by hash of the seed index so the map stays stable between renders'));
      out.push('');
      out.push(sub('LLOYD RELAXATION'));
      out.push('- One round moves each seed to the centroid of its cell, which evens out cell areas.');
      out.push('- 5-10 rounds gives an organic, honeycomb-like texture; 50+ approaches a hexagonal lattice.');
      out.push('- After each round the closest pairs separate: the uniformity ratio above should fall toward 1.2.');
      out.push('- Keep the seeds fixed for data maps (cities, towers) and relax only for decoration.');
      out.push('');
      out.push('Cells are estimated on a ' + cols + 'x' + rows + ' sample grid, which is accurate enough for area shares and for choosing a layout, but not for exact polygon coordinates.');
      return out.join('\n');
    }
  });

  /* ================================================================
     40. Wedding Alcohol Calculator
     ================================================================ */
  add({
    id: 'wedding-alcohol-calculator',
    name: 'Wedding Alcohol Calculator',
    group: 'General Tools',
    desc: 'Plan drinks for a wedding: servings by type, bottle counts with a buffer, toast champagne and non-alcoholic options.',
    fields: [
      { k: 'guests', l: 'Guests of drinking age', t: 'number', v: '120' },
      { k: 'drinkers', l: 'Share who drink alcohol (%)', t: 'number', v: '75' },
      { k: 'hours', l: 'Event hours with bar open', t: 'number', v: '5' },
      { k: 'rate', l: 'Drinks per drinking guest per hour', t: 'number', v: '1.2' },
      { k: 'beer', l: 'Beer share (%)', t: 'number', v: '35' },
      { k: 'wine', l: 'Wine share (%)', t: 'number', v: '40' },
      { k: 'spirits', l: 'Spirits share (%)', t: 'number', v: '25' },
      { k: 'buffer', l: 'Buffer (%)', t: 'number', v: '15' },
      { k: 'toast', l: 'Champagne toast', t: 'select', v: 'Yes', opts: ['Yes', 'No'], o: ['Yes', 'No'] }
    ],
    run(v) {
      const guests = intN(v.guests, 1, 5000, 120);
      const drinkersP = clampN(v.drinkers, 0, 100, 75) / 100;
      const hours = clampN(v.hours, 0.5, 24, 5);
      const rate = clampN(v.rate, 0.2, 6, 1.2);
      let beerP = clampN(v.beer, 0, 100, 35), wineP = clampN(v.wine, 0, 100, 40), spP = clampN(v.spirits, 0, 100, 25);
      const sumP = beerP + wineP + spP;
      if (sumP > 0) { beerP = beerP / sumP * 100; wineP = wineP / sumP * 100; spP = spP / sumP * 100; }
      const buffer = clampN(v.buffer, 0, 100, 15) / 100;
      const toast = uStr(v.toast) !== 'No';
      const drinkers = Math.round(guests * drinkersP);
      const drinks = Math.round(drinkers * hours * rate);
      const withBuffer = Math.ceil(drinks * (1 + buffer));
      const beerServings = Math.round(withBuffer * beerP / 100);
      const wineServings = Math.round(withBuffer * wineP / 100);
      const spServings = withBuffer - beerServings - wineServings;
      const beerBottles = Math.ceil(beerServings / 12);
      const wineBottles = Math.ceil(wineServings / 5);
      const spBottles = Math.ceil(spServings / 17);
      const toastBottles = toast ? Math.ceil(guests / 8) : 0;
      const out = [];
      out.push(head('WEDDING DRINK PLAN'));
      out.push(kv('Guests of age', String(guests)));
      out.push(kv('Drinking guests', drinkers + ' (' + pct(drinkersP, 0) + ')'));
      out.push(kv('Bar open', nf(hours, 1) + ' hours at ' + nf(rate, 1) + ' drinks per person per hour'));
      out.push(kv('Drinks needed', drinks + ' before the buffer'));
      out.push(kv('With ' + pct(buffer, 0) + ' buffer', withBuffer + ' drinks'));
      out.push(kv('Mix used', 'beer ' + pct(beerP / 100, 0) + ', wine ' + pct(wineP / 100, 0) + ', spirits ' + pct(spP / 100, 0)));
      out.push('');
      out.push(sub('SHOPPING LIST'));
      const rows = [['Item', 'Servings', 'Pack size', 'Buy']];
      rows.push(['Beer', String(beerServings), '12 x 330 ml bottles', beerBottles + ' cases (' + beerBottles * 12 + ' bottles)']);
      rows.push(['Wine', String(wineServings), '750 ml = 5 glasses', wineBottles + ' bottles']);
      rows.push(['Spirits', String(spServings), '750 ml = 17 shots', spBottles + ' bottles']);
      if (toast) rows.push(['Toast champagne', String(guests), '750 ml = 8 flutes', toastBottles + ' bottles']);
      out.push(tab(rows, [-17, 9, 20, 22]));
      out.push('');
      out.push(sub('ALCOHOL VOLUME CHECK'));
      const beerL = beerBottles * 12 * 0.33;
      const wineL = wineBottles * 0.75;
      const spL = spBottles * 0.75;
      const champL = toastBottles * 0.75;
      const totalL = beerL + wineL + spL + champL;
      const pure = beerL * 0.05 + wineL * 0.13 + spL * 0.4 + champL * 0.12;
      out.push(kv('Total liquid', nf(totalL, 1) + ' L  (' + nf(totalL / Math.max(1, guests), 2) + ' L per guest)'));
      out.push(kv('Pure alcohol', nf(pure, 2) + ' L = ' + nf(pure * 1000 / 14, 0) + ' UK units at 10 ml per unit'));
      out.push(kv('Units per drinking guest', nf(pure * 100 * 100 / Math.max(1, drinkers), 1) + ' over the event'));
      out.push(kv('Per guest per hour', nf(pure * 100 * 100 / Math.max(1, drinkers) / Math.max(0.5, hours), 2) + ' units - keep it under 2 for a reception'));
      out.push('');
      out.push(sub('SOFT DRINKS AND WATER'));
      out.push(kv('Non-drinkers and drivers', (guests - drinkers) + ' guests need a real alternative'));
      out.push(kv('Soft drinks', Math.ceil(guests * 0.6 / 5) + ' x 2 L bottles (about 3 glasses per guest)'));
      out.push(kv('Water', nf(guests * 0.6, 0) + ' L still water, plus ' + Math.ceil(guests / 8) + ' jugs on the tables'));
      out.push(kv('Coffee and tea', Math.ceil(guests * 0.07) + ' L brewed (about 70 ml per guest)'));
      out.push('');
      out.push(sub('BAR LOGISTICS'));
      out.push('1. One bartender per 50 drinking guests; add one for a cocktail-only bar.');
      out.push('2. Ice: 1 kg per 6 guests (about ' + Math.ceil(guests / 6) + ' kg), plus 1 kg per bottle of spirits for chilling.');
      out.push('3. Glasses: 2 per guest for the evening, so breakage does not stop service.');
      out.push('4. Stop serving alcohol 30-45 minutes before the end, and serve food and water alongside.');
      out.push('5. Have a plan for guests who should not drive: a taxi desk is cheaper than a lawsuit.');
      out.push('');
      out.push('Quantities assume a standard-strength 5% beer, 13% wine and 40% spirits. Adjust the rate upward for a young crowd, downward for a brunch or weekday event.');
      return out.join('\n');
    }
  });

  /* ================================================================
     41. Wedding Seating Chart Maker
     ================================================================ */
  add({
    id: 'wedding-seating-chart-maker',
    name: 'Wedding Seating Chart Maker',
    group: 'General Tools',
    desc: 'Assign a guest list to tables by group and side, respecting must-sit-together pairs and flagging every empty seat.',
    fields: [
      { k: 'guests', l: 'Guests (Name, group per line)', t: 'textarea', v: 'Asha Rao, Family bride\nVikram Rao, Family bride\nMeera Rao, Family bride\nDaniel Fernandes, Family groom\nSofia Fernandes, Family groom\nNikhil Mehta, Friends\nPriya Nair, Friends\nTom Bailey, Friends\nGrace Bailey, Friends\nRitu Shah, Colleagues\nArjun Iyer, Colleagues\nHelen Park, Colleagues\n' },
      { k: 'tables', l: 'Number of tables', t: 'number', v: '2' },
      { k: 'seats', l: 'Seats per table', t: 'number', v: '8' },
      { k: 'shape', l: 'Table shape', t: 'select', v: 'Round', opts: ['Round', 'Long (banquet)'], o: ['Round', 'Long (banquet)'] },
      { k: 'keep', l: 'Must sit together (pairs)', t: 'textarea', v: 'Asha Rao & Meera Rao' },
      { k: 'split', l: 'Keep apart (pairs)', t: 'textarea', v: 'Tom Bailey & Ritu Shah' }
    ],
    run(v) {
      const guests = linesList(v.guests).map((l) => l.trim()).filter(Boolean).map((line, i) => {
        const parts = line.split(/[,|;/]+/).map((x) => x.trim());
        return { name: (parts[0] || 'Guest ' + (i + 1)).slice(0, 24), group: (parts[1] || 'Unassigned').slice(0, 18), idx: i };
      });
      const tables = intN(v.tables, 1, 40, 2);
      const seats = intN(v.seats, 2, 30, 8);
      const shape = uStr(v.shape) || 'Round';
      const pairs = (s) => itemsList(s).map((p) => p.split(/\s*(?:&|and|\+|with)\s*/i).map((x) => x.trim().toLowerCase())).filter((p) => p.length >= 2);
      const keep = pairs(v.keep);
      const split = pairs(v.split);
      const out = [];
      if (!guests.length) {
        out.push(head('SEATING CHART'));
        out.push('No guests read. Use one guest per line as: Name, group');
        return out.join('\n');
      }
      const findIdx = (n) => {
        const hit = guests.find((g) => g.name.toLowerCase() === n) || guests.find((g) => g.name.toLowerCase().indexOf(n) >= 0);
        return hit ? hit.idx : -1;
      };
      const uf = guests.map((g, i) => i);
      const find = (x) => (uf[x] === x ? x : (uf[x] = find(uf[x])));
      const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) uf[ra] = rb; };
      keep.forEach((p) => {
        const a = findIdx(p[0]), b = findIdx(p[1]);
        if (a >= 0 && b >= 0) union(a, b);
      });
      const clusters = {};
      guests.forEach((g, i) => {
        const r = find(i);
        if (!clusters[r]) clusters[r] = { group: g.group, members: [] };
        clusters[r].members.push(g);
      });
      const cl = Object.keys(clusters).map((k) => clusters[k]).sort((a, b) => b.members.length - a.members.length);
      const assignment = Array.from({ length: tables }, () => ({ seats: [], size: 0, groups: {} }));
      const place = (index, member) => {
        assignment[index].seats.push(member.name);
        assignment[index].size++;
        assignment[index].groups[member.group] = (assignment[index].groups[member.group] || 0) + 1;
      };
      let anySplit = false;
      const splitGroups = [];
      cl.forEach((c) => {
        const need = c.members.length;
        let bestI = -1, bestScore = -Infinity;
        for (let i = 0; i < tables; i++) {
          const a = assignment[i];
          if (a.size + need > seats) continue;
          const sameGroup = a.groups[c.group] || 0;
          const score = sameGroup * 10 - a.size * 0.6 + (a.size === 0 ? 0.5 : 0);
          if (score > bestScore) { bestScore = score; bestI = i; }
        }
        if (bestI < 0) {
          anySplit = true;
          splitGroups.push(c.group + ' (' + c.members.length + ' people)');
          for (let i = 0; i < tables && c.members.length; i++) {
            while (assignment[i].size < seats && c.members.length) place(i, c.members.shift());
          }
        } else {
          c.members.forEach((m) => place(bestI, m));
        }
      });
      const placed = assignment.reduce((a, b) => a + b.size, 0);
      out.push(head('SEATING CHART'));
      out.push(kv('Guests', String(guests.length) + ' in ' + Object.keys(clusters).length + ' group(s) after must-sit rules'));
      out.push(kv('Tables', tables + ' x ' + seats + ' seats = ' + tables * seats + ' seats available'));
      out.push(kv('Seated', placed + ' of ' + guests.length + ' (' + pct(safeDiv(placed, guests.length, 0), 1) + ')'));
      out.push(kv('Table shape', shape + (shape === 'Round' ? ' (optimal conversation is 6-10 seats)' : ' (bends conversation across the table)')));
      out.push('');
      assignment.forEach((a, i) => {
        if (!a.size) return;
        out.push(sub('Table ' + (i + 1) + ' - ' + a.size + '/' + seats + ' seats'));
        const mix = Object.keys(a.groups).map((g) => g + ' x' + a.groups[g]).join(', ');
        out.push('  groups: ' + (mix || 'mixed'));
        const per = shape === 'Round' ? 360 / Math.max(1, a.size) : 0;
        a.seats.forEach((name, j) => {
          out.push('   ' + pad2(j + 1) + '. ' + name + (per ? '   (' + nf(per * j, 0) + ' deg round the table)' : ''));
        });
        out.push('');
      });
      const empty = tables * seats - placed;
      out.push(sub('CHECKS'));
      out.push(kv('Empty seats', String(empty) + (empty > 0 ? ' - either add guests or drop a table' : ' - every seat filled')));
      out.push(kv('Overfull tables', assignment.filter((a) => a.size > seats).length === 0 ? 'none' : 'some'));
      let violations = 0;
      split.forEach((p) => {
        const a = findIdx(p[0]), b = findIdx(p[1]);
        if (a < 0 || b < 0) return;
        const ta = assignment.findIndex((t) => t.seats.indexOf(guests[a].name) >= 0);
        const tb = assignment.findIndex((t) => t.seats.indexOf(guests[b].name) >= 0);
        if (ta === tb && ta >= 0) { violations++; out.push(kv('Apart rule broken', guests[a].name + ' and ' + guests[b].name + ' are both at table ' + (ta + 1))); }
      });
      if (!violations) out.push(kv('Apart rules', split.length ? 'all respected' : 'none set'));
      out.push(kv('Groups intact', anySplit ? 'no - ' + splitGroups.slice(0, 3).join(', ') + ' needed more than one table' : 'yes - every group sits at one table'));
      out.push('');
      out.push(sub('PRINT KIT'));
      out.push(kv('Chart poster', 'A2 portrait, one table per card, names at 14 pt with seat numbers'));
      out.push(kv('Find-your-seat sign', 'A1 board with an alphabetical name list and table numbers at 20 pt'));
      out.push(kv('Escort cards', 'One per guest, 90 x 50 mm, name on the front and table number on the inside'));
      out.push(kv('Card count', String(guests.length) + ' escort cards plus 5 spare for last-minute guests'));
      out.push('');
      out.push('Seating is a constraint problem, not a maths problem: keep couples and carers together, and check the two people who asked not to sit near each other before you print.');
      return out.join('\n');
    }
  });

  /* ================================================================
     42. Wet Bulb Temperature Calculator
     ================================================================ */
  add({
    id: 'wet-bulb-temperature-calculator',
    name: 'Wet Bulb Temperature Calculator',
    group: 'General Tools',
    desc: 'Compute wet bulb temperature, WBGT and dew point from temperature and humidity, with heat-risk categories and work-rest guidance.',
    fields: [
      { k: 'temp', l: 'Air temperature (C)', t: 'number', v: '38' },
      { k: 'rh', l: 'Relative humidity (%)', t: 'number', v: '45' },
      { k: 'pressure', l: 'Station pressure (hPa)', t: 'number', v: '1000' },
      { k: 'solar', l: 'Sun exposure', t: 'select', v: 'Outdoors, partial sun', opts: ['Indoors / shade', 'Outdoors, partial sun', 'Outdoors, full sun'], o: ['Indoors / shade', 'Outdoors, partial sun', 'Outdoors, full sun'] },
      { k: 'work', l: 'Activity', t: 'select', v: 'Moderate work', opts: ['Resting', 'Light work', 'Moderate work', 'Heavy work'], o: ['Resting', 'Light work', 'Moderate work', 'Heavy work'] },
      { k: 'acclim', l: 'Acclimatised', t: 'select', v: 'Yes', opts: ['Yes', 'No'], o: ['Yes', 'No'] }
    ],
    run(v) {
      const T = clampN(v.temp, -20, 55, 38);
      const RH = clampN(v.rh, 1, 100, 45);
      const P = clampN(v.pressure, 800, 1100, 1000);
      const solar = uStr(v.solar) || 'Outdoors, partial sun';
      const work = uStr(v.work) || 'Moderate work';
      const acclim = uStr(v.acclim) !== 'No';
      const Tw = T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) + Math.atan(T + RH) - Math.atan(RH - 1.676331) + 0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) - 4.686035;
      const gamma = Math.log(RH / 100) + 17.67 * T / (T + 243.5);
      const Td = 243.5 * gamma / (17.67 - gamma);
      const es = 6.112 * Math.exp(17.67 * T / (T + 243.5));
      const e = es * RH / 100;
      const w = 0.622 * e / Math.max(1, P - e);
      const solarAdd = solar.indexOf('full') > 0 ? 1.0 : solar.indexOf('partial') > 0 ? 0.5 : 0;
      const wbgt = 0.7 * Tw + 0.2 * T + 0.1 * T + solarAdd;
      const wbgtSimple = 0.7 * Tw + 0.3 * T;
      const hi = -8.78469475556 + 1.61139411 * T + 2.33854883889 * RH - 0.14611605 * T * RH - 0.012308094 * T * T - 0.0164248277778 * RH * RH + 0.002211732 * T * T * RH + 0.00072546 * T * RH * RH - 0.000003582 * T * T * RH * RH;
      const risk = Tw >= 35 ? 'extreme - survival threat' : Tw >= 31 ? 'danger - stop strenuous work' : Tw >= 28 ? 'high - strict work/rest' : Tw >= 25 ? 'moderate - watch hydration' : 'low';
      const workLoad = { Resting: 115, 'Light work': 180, 'Moderate work': 240, 'Heavy work': 300 }[work] || 240;
      const ac = acclim ? 1 : 0.8;
      const budget = workLoad * ac;
      const wbgtAllowed = 32 - (300 - budget) * 0.02;
      const ratio = clamp(safeDiv(wbgtAllowed, Math.max(0.1, wbgt), 0), 0, 1);
      const out = [];
      out.push(head('HEAT STRESS REPORT'));
      out.push(kv('Air temperature', nf(T, 1) + ' C  (' + nf(T * 1.8 + 32, 0) + ' F)'));
      out.push(kv('Relative humidity', nf(RH, 0) + '%'));
      out.push(kv('Station pressure', nf(P, 0) + ' hPa'));
      out.push('');
      out.push(sub('THERMOMETERS'));
      out.push(kv('Wet bulb (Stull)', nf(Tw, 2) + ' C  (' + nf(Tw * 1.8 + 32, 1) + ' F)'));
      out.push(kv('Dew point', nf(Td, 2) + ' C'));
      out.push(kv('Dew point spread', nf(T - Td, 2) + ' C (' + (T - Td < 3 ? 'muggy, sweat barely evaporates' : T - Td < 8 ? 'humid' : 'dry air') + ')'));
      out.push(kv('Heat index (feels like)', nf(hi, 1) + ' C' + (hi > T ? ' - above air temperature because humidity blocks evaporation' : '')));
      out.push(kv('Mixing ratio', nf(w * 1000, 1) + ' g water per kg dry air'));
      out.push(kv('Vapour pressure', nf(e, 1) + ' hPa'));
      out.push('');
      out.push(sub('WBGT'));
      out.push(kv('Outdoor WBGT estimate', nf(wbgt, 1) + ' C' + (solarAdd ? ' (includes +' + nf(solarAdd, 1) + ' C solar load)' : ' (indoors / shade)')));
      out.push(kv('Simple indoor estimate', nf(wbgtSimple, 1) + ' C = 0.7 wet bulb + 0.3 dry bulb'));
      out.push(kv('Risk category', risk));
      out.push(kv('Scale', bar(clamp(Tw / 36, 0, 1), 24) + '  wet bulb 0 - 36 C'));
      out.push('');
      out.push(sub('WORK AND REST'));
      out.push(kv('Activity', work + ' (metabolic budget ' + nf(budget, 0) + ' W, ' + (acclim ? 'acclimatised' : 'not acclimatised - 20% less') + ')'));
      out.push(kv('WBGT action limit', nf(wbgtAllowed, 1) + ' C for this workload'));
      out.push(kv('Work allowance', pct(ratio, 0) + ' of each hour'));
      out.push(kv('Suggested cycle', ratio >= 0.95 ? 'continuous work with 250 ml water every 20 min' : ratio >= 0.75 ? Math.round(ratio * 60) + ' min work / ' + Math.round((1 - ratio) * 60) + ' min rest in shade' : ratio >= 0.5 ? Math.round(ratio * 60) + ' min work / ' + Math.round((1 - ratio) * 60) + ' min rest, cooled' : 'halt strenuous work; move to a cooled space'));
      out.push(kv('Water target', nf(0.5 + (T - 20) * 0.02, 2) + ' L per hour of work, plus electrolytes for sessions over 2 hours'));
      out.push(kv('Heart-rate check', 'sustained above 180 bpm minus age, or symptoms of confusion, stop immediately'));
      out.push('');
      out.push(sub('RED FLAGS'));
      out.push('- Wet bulb above 31 C is dangerous for everyone, even fit adults at rest in the shade.');
      out.push('- Above 35 C wet bulb the body cannot cool by sweating at all; this is the survival limit, not a comfort limit.');
      out.push('- Children, older adults, pregnant workers and anyone on diuretics or antihistamines hit the limit sooner.');
      out.push('- Heat stroke signs: confusion, hot dry skin, collapse. Cool first, then transport.');
      out.push('');
      out.push(sub('HOW TO COOL A SPACE'));
      out.push('1. Shade the glazing before noon; external blinds beat internal ones by a wide margin.');
      out.push('2. Move air: a fan at 2-3 m/s adds about 3 C of perceived cooling, but above 35 C wet bulb fans just move hot air.');
      out.push('3. Evaporative cooling works only in dry air: it loses effect once the dew point passes about 20 C.');
      out.push('4. Drink before you feel thirsty; thirst lags dehydration by about 2% of body mass.');
      out.push('');
      out.push('Wet bulb uses the Stull (2011) approximation, valid for standard sea-level pressure and 5-99% humidity, so treat the output as a close estimate rather than a psychrometer reading.');
      return out.join('\n');
    }
  });

  /* ================================================================
     43. Wheel Offset Calculator
     ================================================================ */
  add({
    id: 'wheel-offset-calculator',
    name: 'Wheel Offset Calculator',
    group: 'General Tools',
    desc: 'Compare two wheel setups: backspacing, inner clearance, outward poke and track change, with fitment checks.',
    fields: [
      { k: 'ow', l: 'Current wheel width (in)', t: 'number', v: '7' },
      { k: 'oo', l: 'Current offset (mm, ET)', t: 'number', v: '45' },
      { k: 'nw', l: 'New wheel width (in)', t: 'number', v: '8' },
      { k: 'no', l: 'New offset (mm, ET)', t: 'number', v: '35' },
      { k: 'ot', l: 'Current tyre width (mm)', t: 'number', v: '205' },
      { k: 'nt', l: 'New tyre width (mm)', t: 'number', v: '225' },
      { k: 'clear', l: 'Measured inner clearance now (mm)', t: 'number', v: '25' },
      { k: 'fender', l: 'Measured fender gap now (mm)', t: 'number', v: '18' }
    ],
    run(v) {
      const ow = clampN(v.ow, 4, 16, 7), oo = clampN(v.oo, -60, 80, 45);
      const nw = clampN(v.nw, 4, 16, 8), no = clampN(v.no, -60, 80, 35);
      const ot = clampN(v.ot, 135, 400, 205), nt = clampN(v.nt, 135, 400, 225);
      const clear = clampN(v.clear, 0, 200, 25);
      const fender = clampN(v.fender, 0, 200, 18);
      const oBack = ow * 25.4 / 2 + oo;
      const nBack = nw * 25.4 / 2 + no;
      const oOut = ow * 25.4 / 2 - oo;
      const nOut = nw * 25.4 / 2 - no;
      const innerChange = nBack - oBack;
      const outerChange = nOut - oOut;
      const trackChange = outerChange * 2;
      const out = [];
      out.push(head('WHEEL FITMENT COMPARISON'));
      out.push(tab([
        ['Measure', 'Current', 'New'],
        ['Wheel width', nf(ow, 1) + ' in', nf(nw, 1) + ' in'],
        ['Offset (ET)', nf(oo, 0) + ' mm', nf(no, 0) + ' mm'],
        ['Backspacing', nf(oBack, 1) + ' mm', nf(nBack, 1) + ' mm'],
        ['Outer lip from hub', nf(oOut, 1) + ' mm', nf(nOut, 1) + ' mm'],
        ['Tyre width', nf(ot, 0) + ' mm', nf(nt, 0) + ' mm']
      ], [-20, 14, 14]));
      out.push('');
      out.push(sub('CHANGES AT THE WHEEL'));
      out.push(kv('Inner edge moves', (innerChange >= 0 ? 'inboard ' : 'outboard ') + nf(Math.abs(innerChange), 1) + ' mm'));
      out.push(kv('Outer edge moves', (outerChange >= 0 ? 'outboard ' : 'inboard ') + nf(Math.abs(outerChange), 1) + ' mm'));
      out.push(kv('Track width change', (trackChange >= 0 ? '+' : '') + nf(trackChange, 1) + ' mm total (' + nf(trackChange / 2, 1) + ' mm per side)'));
      out.push(kv('Wheel centre moves', (no - oo >= 0 ? 'outboard ' : 'inboard ') + nf(Math.abs(no - oo), 1) + ' mm'));
      out.push(kv('Sidewall stretch', nf(Math.abs(nt - nw * 25.4), 0) + ' mm of tyre overhang vs rim width' + (Math.abs(nt - nw * 25.4) > 45 ? ' - stretch look, harsher ride' : '')));
      out.push('');
      out.push(sub('CLEARANCE CHECK'));
      const newInner = clear - innerChange;
      const newFender = fender - outerChange;
      out.push(kv('Inner clearance now', nf(clear, 1) + ' mm'));
      out.push(kv('Inner clearance after', nf(newInner, 1) + ' mm  ' + (newInner < 5 ? 'TOO TIGHT - will rub the strut or liner' : newInner < 10 ? 'tight - check at full lock' : 'ok')));
      out.push(kv('Fender gap now', nf(fender, 1) + ' mm'));
      out.push(kv('Fender gap after', nf(newFender, 1) + ' mm  ' + (newFender < 0 ? 'POKES OUT by ' + nf(-newFender, 1) + ' mm' : newFender < 5 ? 'very close - expect rubbing on bumps' : 'ok')));
      out.push(kv('Verdict', newInner < 5 || newFender < 0 ? 'not a bolt-on fit' : newInner < 10 || newFender < 5 ? 'marginal - test fit before buying' : 'fits with clearance to spare'));
      out.push('');
      out.push(sub('SPACER EQUIVALENT'));
      const equiv = oo - no;
      out.push(kv('Your change is like adding', (equiv >= 0 ? equiv : -equiv) + ' mm spacers ' + (equiv >= 0 ? '(wheels further out)' : '(wheels further in)') + ' on the old wheels'));
      out.push(kv('Safe spacer limit', nf(Math.min(25, Math.max(5, nw * 2)), 0) + ' mm with hub-centric spacers and longer studs; anything more needs new wheels'));
      out.push(kv('Stud / bolt check', equiv > 0 ? 'verify at least 6 full turns of thread engagement after fitting' : 'no change to thread engagement'));
      out.push('');
      out.push(sub('HANDLING NOTES'));
      out.push('- Wider track (lower offset) adds grip and steering response but increases bump steer and bearing load.');
      out.push('- A larger scrub radius makes the car tramline; keep the offset change under about 10 mm on a road car.');
      out.push('- More backspacing brings the wheel inboard, which can foul the strut, brake caliper or inner liner.');
      out.push('- A heavier wheel costs more than the width gains: 2 kg per corner is worth about 0.1 s to 100 km/h.');
      out.push('');
      out.push(sub('MEASURE BEFORE YOU BUY'));
      out.push('1. Park on level ground, straighten the wheels and measure from the tyre sidewall to the nearest suspension component.');
      out.push('2. Turn to full lock both ways and re-measure; the tightest point is usually at the front or rear of the arch.');
      out.push('3. Load the car with the usual passengers and check again - 10 mm of suspension travel can use up the margin.');
      out.push('4. Check brake caliper clearance on the inside of the spokes, which offset numbers do not describe.');
      out.push('');
      out.push('Positive offset means the mounting face sits outboard of the wheel centreline. Measure from the hub face, not the tyre.');
      return out.join('\n');
    }
  });

  /* ================================================================
     44. White Screen
     ================================================================ */
  add({
    id: 'white-screen',
    name: 'White Screen',
    group: 'General Tools',
    desc: 'Specify a full-screen light colour for video calls, tracing or pixel checks, with luminance, contrast and a countdown plan.',
    fields: [
      { k: 'color', l: 'Screen colour', t: 'select', v: 'Pure white', opts: ['Pure white', 'Warm white', 'Cool white', 'Mid grey', 'Pure black', 'Chroma green', 'Custom hex'], o: ['Pure white', 'Warm white', 'Cool white', 'Mid grey', 'Pure black', 'Chroma green', 'Custom hex'] },
      { k: 'hex', l: 'Custom hex (Custom only)', t: 'text', v: '#ffffff' },
      { k: 'bright', l: 'Display brightness (%)', t: 'number', v: '80' },
      { k: 'timer', l: 'Session length (minutes)', t: 'number', v: '10' },
      { k: 'use', l: 'Use case', t: 'select', v: 'Video call fill light', opts: ['Video call fill light', 'Tracing paper', 'Dust and pixel check', 'Sleep-friendly dim screen'], o: ['Video call fill light', 'Tracing paper', 'Dust and pixel check', 'Sleep-friendly dim screen'] }
    ],
    run(v) {
      const presets = { 'Pure white': '#ffffff', 'Warm white': '#fff4e0', 'Cool white': '#eef4ff', 'Mid grey': '#808080', 'Pure black': '#000000', 'Chroma green': '#00b140' };
      const choice = uStr(v.color) || 'Pure white';
      const hexIn = choice === 'Custom hex' ? uStr(v.hex) : (presets[choice] || '#ffffff');
      const rgb = hex2rgb(hexIn) || [255, 255, 255];
      const hex = rgb2hex(rgb[0], rgb[1], rgb[2]);
      const L = lum(rgb[0], rgb[1], rgb[2]);
      const bright = clampN(v.bright, 5, 100, 80);
      const mins = clampN(v.timer, 1, 480, 10);
      const use = uStr(v.use) || 'Video call fill light';
      const rel = L * (bright / 100);
      const out = [];
      out.push(head('FULL-SCREEN COLOUR'));
      out.push(kv('Colour', hex.toUpperCase() + '  rgb(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ')'));
      out.push(kv('HSL', 'hue ' + (() => {
        const r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const l = (mx + mn) / 2;
        let h = 0, sat = 0;
        if (mx !== mn) {
          const d = mx - mn;
          sat = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
          h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
          h *= 60;
        }
        return nf(h, 0) + ' deg, ' + nf(sat * 100, 0) + '%, ' + nf(l * 100, 0) + '%';
      })()));
      out.push(kv('Relative luminance', nf(L, 4) + ' on a 0-1 scale'));
      out.push(kv('Contrast with black', nf(contrast(L, 0), 2) + ':1'));
      out.push(kv('Contrast with white', nf(contrast(L, 1), 2) + ':1'));
      out.push(kv('Perceived brightness at ' + nf(bright, 0) + '%', nf(rel * 100, 1) + '% of maximum'));
      out.push('');
      out.push(sub('LIGHT OUTPUT ESTIMATE'));
      const phoneNits = 600 * bright / 100 * (L / 1);
      out.push(kv('Phone at 600 nits', nf(phoneNits, 0) + ' nits spread over the screen'));
      out.push(kv('Laptop at 300 nits', nf(300 * bright / 100 * L, 0) + ' nits'));
      out.push(kv('Light at 1 m', nf(phoneNits / (4 * Math.PI * 1 * 1), 1) + ' lux - useful as a close fill light, not a room light'));
      out.push(kv('Light at 2 m', nf(phoneNits / (4 * Math.PI * 4), 1) + ' lux - falls off with the square of distance'));
      out.push(kv('Colour temperature feel', L < 0.05 ? 'no output (screen off)' : rgb[0] > rgb[2] + 12 ? 'warm, around 2700-3200 K' : rgb[2] > rgb[0] + 12 ? 'cool, around 6500-7500 K' : 'neutral, around 5000-5500 K'));
      out.push('');
      out.push(sub('BEST PRACTICE FOR ' + use.toUpperCase()));
      if (use.indexOf('Video') === 0) {
        out.push('- Put the screen at 30-45 degrees to one side of your face, just out of frame.');
        out.push('- Keep it below eye level; a bright panel above the eyes creates shadows and glare.');
        out.push('- Match the room light: a warm screen next to a cool window light looks wrong.');
        out.push('- Brightness around ' + nf(Math.min(100, bright), 0) + '% is usually at the point where your face is lit but the background stays visible.');
      } else if (use.indexOf('Tracing') === 0) {
        out.push('- Lower the room light so the screen becomes the light table; 100% brightness works best.');
        out.push('- Tape the paper at the corners, not across the middle.');
        out.push('- Lock the screen so the keyboard does not wake up under the paper.');
      } else if (use.indexOf('Dust') === 0) {
        out.push('- Cycle the primary colours to find stuck pixels: white, red, green, blue, black.');
        out.push('- Dust shows best on a dark screen lit from the side; scratches on a white screen at an angle.');
        out.push('- Clean with dry microfibre after the screen is off, never with a wet cloth on a warm panel.');
      } else {
        out.push('- Below 15% brightness, use the warm preset to reduce blue light before bed.');
        out.push('- Set auto-lock and a 2-minute dim to avoid the screen staying on all night.');
        out.push('- Pure black is genuinely off on OLED panels, so use it to save power.');
      }
      out.push('');
      out.push(sub('SESSION TIMER'));
      out.push(kv('Session length', nf(mins, 0) + ' minutes'));
      out.push(kv('Phase plan', mins >= 25 ? Math.floor(mins / 5) + ' x 5-minute blocks with a 30-second stretch between' : mins + ' minutes in one block'));
      out.push(kv('Dim-out warning', 'Set a visual cue at ' + Math.max(1, Math.round(mins * 0.9)) + ' minutes so you can end deliberately'));
      out.push(kv('Battery', nf(phoneNits / 600 * 8 * mins / 60, 1) + '% of a phone battery per session at this brightness (rough)'));
      out.push(kv('Burn-in care', 'On OLED, avoid one static full-screen colour beyond ' + (L > 0.7 ? '10 minutes' : '30 minutes')));
      out.push('');
      out.push(sub('KEYBOARD AND DISPLAY'));
      out.push('- Browser full screen: F11 on Windows or Linux, Control+Command+F on macOS.');
      out.push('- Phone: raise brightness to maximum manually; auto-brightness will dim a white screen.');
      out.push('- Turn on a screen lock before tracing, and disable notifications for the session.');
      out.push('');
      out.push('Fill the whole display, hide the pointer after a few seconds and keep the device plugged in for long sessions.');
      return out.join('\n');
    }
  });

  /* ================================================================
     45. Wind Chill Calculator
     ================================================================ */
  add({
    id: 'wind-chill-calculator',
    name: '\u{1F32C}\uFE0F Wind Chill Calculator',
    group: 'General Tools',
    desc: 'Apply the NWS wind-chill formula to temperature and wind speed, with frostbite times, a chart and layering advice.',
    fields: [
      { k: 'temp', l: 'Air temperature', t: 'number', v: '-5' },
      { k: 'unit', l: 'Temperature unit', t: 'select', v: 'Celsius', opts: ['Celsius', 'Fahrenheit'], o: ['Celsius', 'Fahrenheit'] },
      { k: 'wind', l: 'Wind speed', t: 'number', v: '25' },
      { k: 'wunit', l: 'Wind unit', t: 'select', v: 'km/h', opts: ['km/h', 'mph', 'm/s'], o: ['km/h', 'mph', 'm/s'] }
    ],
    run(v) {
      const isF = uStr(v.unit) === 'Fahrenheit';
      const tRaw = clampN(v.temp, -60, 60, -5);
      const wUnit = uStr(v.wunit) || 'km/h';
      const wRaw = clampN(v.wind, 0, 200, 25);
      const tc = isF ? (tRaw - 32) / 1.8 : tRaw;
      const tf = tc * 1.8 + 32;
      const kmh = wUnit === 'mph' ? wRaw * 1.609344 : wUnit === 'm/s' ? wRaw * 3.6 : wRaw;
      const mph = kmh / 1.609344;
      const valid = tc <= 10 && kmh >= 4.8;
      const wcf = 35.74 + 0.6215 * tf - 35.75 * Math.pow(Math.max(0, mph), 0.16) + 0.4275 * tf * Math.pow(Math.max(0, mph), 0.16);
      const wcc = 13.12 + 0.6215 * tc - 11.37 * Math.pow(Math.max(0, kmh), 0.16) + 0.3965 * tc * Math.pow(Math.max(0, kmh), 0.16);
      const chill = isF ? wcf : wcc;
      const delta = chill - tc;
      const frost = wcc <= -28 ? 10 : wcc <= -32 ? 5 : wcc <= -39 ? 5 : wcc <= -47 ? 5 : wcc <= -55 ? 2 : null;
      const frostMin = wcc > -28 ? null : wcc > -32 ? 30 : wcc > -39 ? 10 : wcc > -47 ? 5 : wcc > -55 ? 2 : 1;
      const out = [];
      out.push(head('WIND CHILL'));
      out.push(kv('Air temperature', nf(tc, 1) + ' C  (' + nf(tf, 1) + ' F)'));
      out.push(kv('Wind speed', nf(kmh, 1) + ' km/h  (' + nf(mph, 1) + ' mph, ' + nf(kmh / 3.6, 1) + ' m/s)'));
      out.push(kv('Wind chill', nf(chill, 1) + (isF ? ' F' : ' C')));
      out.push(kv('Same in the other unit', isF ? nf(wcc, 1) + ' C' : nf(wcf, 1) + ' F'));
      out.push(kv('Feels colder by', nf(Math.abs(delta), 1) + ' degrees'));
      out.push(kv('Formula check', valid ? 'inside the NWS validity range (10 C or below, wind 4.8 km/h or more)' : 'outside the validity range - below 4.8 km/h wind chill is barely different from air temperature, and above 10 C the formula does not apply'));
      out.push('');
      out.push(sub('FROSTBITE RISK ON EXPOSED SKIN'));
      out.push(kv('Category', wcc > -10 ? 'little risk' : wcc > -28 ? 'low risk with 30+ min exposure' : wcc > -39 ? 'high risk' : wcc > -47 ? 'severe risk' : 'extreme risk'));
      out.push(kv('Frostbite time', frostMin === null ? 'not expected at this wind chill' : 'about ' + frostMin + ' minutes on exposed skin'));
      out.push(kv('Scale', bar(clamp((0 - wcc) / 60, 0, 1), 24) + '  0 to -60 C wind chill'));
      out.push('');
      out.push(sub('WIND CHILL CHART (C / km/h)'));
      const winds = [5, 10, 20, 30, 40, 50, 60, 80];
      const temps = [0, -5, -10, -15, -20, -25, -30, -35];
      const header = ['Temp C'].concat(winds.map((w) => w + ''));
      const rows = [header];
      temps.forEach((t2) => {
        const row = [String(t2)];
        winds.forEach((w2) => {
          row.push(nf(13.12 + 0.6215 * t2 - 11.37 * Math.pow(w2, 0.16) + 0.3965 * t2 * Math.pow(w2, 0.16), 0));
        });
        rows.push(row);
      });
      out.push(tab(rows, [7].concat(winds.map(() => 6))));
      out.push('  Columns are wind speed in km/h.');
      out.push('');
      out.push(sub('WHAT IT MEANS IN PRACTICE'));
      out.push('- Wind chill describes heat loss from exposed skin, not how cold a car engine or a pipe will get.');
      out.push('- Water freezes at 0 C regardless of wind chill; plants are damaged by the actual air temperature.');
      out.push('- Wind strips the warm boundary layer of air next to your skin, so the same jacket feels thinner in wind.');
      out.push('- Above about 40 km/h the curve flattens: more wind adds little extra chill.');
      out.push('');
      out.push(sub('LAYERING FOR THIS CONDITION'));
      const layers = wcc > -5 ? ['base layer', 'light mid layer', 'shell'] : wcc > -20 ? ['thermal base', 'fleece mid', 'windproof shell', 'gloves and hat'] : ['merino base', 'grid fleece', 'insulated jacket', 'balaclava, mittens, goggles'];
      out.push(kv('System', layers.join(' + ')));
      out.push(kv('Cover skin', wcc <= -15 ? 'any exposed skin: cheeks, nose, wrists' : 'hands and ears are enough at this level'));
      out.push(kv('Time outside', frostMin ? 'keep continuous exposure under ' + Math.round(frostMin * 0.7) + ' minutes and warm up between' : 'comfortable for normal activity with the layers above'));
      out.push(kv('Hydration', 'cold air is dry air: drink as much as in summer, and eat before long exposure'));
      out.push('');
      out.push('Uses the standard NWS/Environment Canada formula. Reported wind is usually measured at 10 m; the wind at face height is lower, so real chill is often slightly less.');
      return out.join('\n');
    }
  });

  /* ================================================================
     46. Word Ladder Generator
     ================================================================ */
  const WL_DATA = {
    3: 'aah abc abe abi abs abu ace ach acp act ada add ade adi ado ads aft age agh ago aha ahh ahn aid aii aim ain air aka aki ale alf ali all ami amp amy ana and ann ant anu any apb ape app apt arc are ari ark arm art asa ash ask ass ate atf atm auf ava ave avi awe aww axe axl aya aye baa bad bae bag bah bai bam ban bao bar bat bay bbc bea bed bee beg bel ben bet bev bey bid big bin bio bit biz bmw boa bob bog bok bom bon boo bop bot bow box boy bra bri bro bub bud bug bum bun bus but buy bye cab cad cal cam can cao cap car cat cbc cbi cbs cdc cds cee ceo cha che chi cho chu cia cid cnn cod col com con coo cop cor cos cot cow cox coy coz cpr cry csi csu ctu cub cue cum cup cut cuz dab dad dae dag dah dai dal dam dan dao dar das dat dax day dci dea deb dee def del dem den der des det dev dew dex dia did die dig dim din dip dis dix dmv dna doc dod doe dog dok dom don doo dos dot dow dre dry dub dud due dug duh dui dum dun duo dvd dye eah ear eat edo eel egg ego ehh ein ekg elf eli elk ell elm emi ems emt end epi era ere erm err ese est eta etc eun eva eve eww eye fab fad fae fag fai fam fan far fat fax fay fbi fda fed fee fei few fez fig fin fir fit fix flo flu fly foe fog foo for fox fro fry fun fur fyi gab gag gah gal gao gap gas gay gee gel gem gen get gia gig gil gin git goa gob god gon goo got gps grr gum gun guo gus gut guv guy gym gyu had hae hag hah hai hal ham han hao hap har has hat hay hbo hee heh hei hel hem hen her hes hex hey hid him hip his hit hiv hmm hoe hog hoi hon hoo hop hos hot how hua hub hue hug huh hui hum hun hup hut hwa hye hyo ian ibm ice ich icu icy ida ids iet ifl ifs iii ike ill inc ing ink inn ins ion iot ira irs isa ish isn ist ito its ive ivo ivy jab jae jag jai jam jan jap jar jaw jax jay jeb jed jem jen jer jet jew jez jfk jia jie jig jim jin job joe jog jon joo joy jug jun kai kam kan kao kat kay kee keg kei kel ken kev key kgb kid kim kin kip kit koo kun lab lad lag lai lam lan lao lap las lau law lax lay lea led lee leg lei lem len leo les let lev lew lex lid lie lik lil lim lin lip lit liu liv liz log lok lol lon loo lor los lot lou low lsd lsn ltd luc lug lui lum luo luv lux mac mad mae mag mai mak mal mam man mao map mar mas mat maw max may mba med meg mei mel men mer met mhm mia mic mid mil min mio mit mix mla mme mmm mob mod moe moi mom mon moo mop mor mow moz mps mri mrs mtv mud mug mum mun muy nab nag nah nai nam nan nap nat nav naw nay nba nbc ned net new nfl nia nic nik nil nim nip nod non nor not now nsa nun nut nyu oaf oak oan oar odd odo off ohh oil old ole one ono oof ooh ooo oop ops orb ore ori oui our out owe owl own oww oye pad pai pak pal pam pan pao pap par pas pat paw pay pea pee peg pen pep per pet pew phd phi pia pic pie pig pil pim pin pip pit pod poe pol poo pop por pos pot pow pox pre pro pry psi pta pub pug pun pup put pyo qin qiu que qui quo rad rae raf rag rah rai raj ram ran rao rap rat raw ray rec red ref reg rem ren rep rev rex rey ria rib rid rig rim rin rio rip rob rod roe rog rom ron roo ros rot row roy roz rub rue rug rum run rut rye ryo ryu sac sad sai sal sam san sap sas sat saw sax say sdh sdi sea sec see sen seo ser set sew sex sha she shh shi sho shu shy sid sie sim sin sip sir sis sit siu six ski sky sly sms sob sod sol son soo sos sou sow sox soy spa spy sri ssh std stu sub sue suh suk sum sun sup sur suv syd tab tac tad tae tag tai taj tak tam tan tao tap tar tat tau tax tea ted tee tel ten teo tex tha the thi thy tia tic tie tig til tim tin tip tis tit tod toe tok tom ton too top tor tov tow tox toy tru try tsk tub tug tum tut tux tvs two tyr ufo ugh uhh uhm uma umm una und une unh uni uno ups urn usa use uss ust val van vat vcr vee ver vet vex vey via vic vie vin vip viv von vou vow wad wah wai wan war was wat wax way web wed wee wei wen wes wet wha who why wig wil win wit woe won woo wow xev xin yah yak yam yan yao yap yau yay yea yee yeh yen yeo yep yer yes yet yin yip yon yoo you yue yuk yum yun yup zac zak zap zeb zed zee zen zeo zhi zhu zip zoe zoo',
    4: 'aaah aagh aang abba abby abed abel abhi able aces ache acid acne acre acts adam adds addy afar aged ages agha ahem ahhh ahoy aida aide aids aims airs ajax ajay alan alas alba aldo alec alex alfa alia ally alma alms alot alps also alto aman amar amen ames amid amir amit ammo amor amos anal andi andy anew ange anna anne ante anti ants anus anya apes apos apps aqua arab aram arch area aren ares argh aria arlo arms army arne arse arts arun asap asha asia asks atom atop atta audi auld aunt aura auto aviv avon away awol axel axes axis axle aziz baba babe babs babu baby bach back baek bags baht bail bait baja bake bala bald bale bali ball balm band bane bang bank barb bare barf bark barn bars bart base bash bass bath bats bawk bead beak beam bean bear beat beau bebe beck beds beef been beep beer bees begs bein beka bela bell belt bend bene bent benz berg bert bess best beta beth bets bhai bias bids bien biff bike bile bill bind bing bins bird bite bits blah bled blew blip blob blog blot blow blue blur boar boat bobo boca body boil bold bolo bolt bomb bona bond bone bong bono bony boob book boom boon boop boot bora bore borg born bose boss both bout bowl bows boyd boys bozo brad brag brah bran bras brat bred bree bren bret brew brie brig brit bros brow bruv buck buds buff bugs bulb bulk bull bump bums bunk buns buoy burn burp burr burt bury bush bust busy buts butt buys buzz byrd cabe cabo cabs cade cafe cage cain cake calf cali call calm came camp cams cane cans cant cape caps capt cara card care carl carp carr cars cart cary casa case cash cass cast cate cath cats cave cctv cece cell cent chad chai chan chao chap char chas chat chaz chef chem chen cher chet chew chez chic chin chip chit chiu choi choo chop chou chow chug chul chum chun ciao ciro city clam clan clap claw clay clem cleo clip clot club clue coal coat cobb coca cock coco code cody coil coin coke cola cold cole colt coma comb come comm como comp cone cons cook cool coop coos cope cops copy cora cord core cork corn corp cory cost cosy coup cove cowl cows cozy crab cram crap crew crib cris croc crop crow cruz cuba cube cubs cues cuff cult cunt cups curb cure curl curt cuss cute cuts czar dada dads daft dale daly dame damn damp dana dane dang dani dara dare dark darn dart dash data date dave davy dawg dawn days dead deaf deal dean dear debs debt deck dede deed deem deep deer defy deke deli dell demi demo dent deny dept desk deva devi dial dias diaz dibs dice dick didi didn died diem dies diet digs dill dime dina dine ding dink dino dion dios dire dirk dirt disc dish disk diva dive dock dodd dodo does dogs doin dojo dole doll dome dona done dong dont doom door dope dora dork dorm dory dose dost doth dots doug dove down drag draw drew drip drop drug drum dual duck duct dude duel dues duet duff duke dull duly dumb dump dune dung dunk dunn dusk dust duty dvds dyed dyke each earl earn earp ears ease east easy eats ebay echo eddy eden edge edgy edie edit edna eels egan eggs egon eiji elka ella elle elly elmo elsa else emil emir emma emmy ends enid envy enzo epic eren ergo eric erik erin eros esme esta euro evac evan even ever evey evie evil exam exes exit eyed eyes ezra face fact fade fags fail fair fake fall fame fang fans fare farm fart fast fate fats fawn faye fear feat feds feed feel fees feet fell felt fend feng fern fest feud fiat fide fife fifi figs fiji file fill film find fine fink finn fins fire firm fish fisk fist fits fitz five flag flap flat flaw flea fled flee flew flex flip flop flow flux foam foes foil fold folk fond fong font food fool foot ford fore fork form fort foul four fowl foxy fran frat frau fred free fret frog from fuck fuel fuji full fund fung funk furs fury fuse fuss fuzz gabe gabi gaby gaga gage gags gaia gail gain gala gale gall gals game gang gaps gary gash gasp gate gaul gave gays gaza gaze gear geek geez gems gene gent germ gets gift gigi gigs gill gina gino girl gist gita give glad glee glen glow glue glum goal goat gods goes gogh goin goku gold golf gone gong good goof goon gopi gore goro gosh goth gots gout gown grab grad gram gran gras gray greg grew grey grid grim grin grip grit grow grrr grub guan gulf gulp gums gunn guns guru guts guys gwen hack hadn haha hail hair hale half hall halo halt hana hand hang hani hank hans hard hare hari hark harm harp hart haru hash hasn hast hate hath hats haul have hawk haze hazy head heal heap hear heat heck heed heel heil heir held hell helm help hens hera herb herc herd here hero herr hers hess hick hide high hike hill hind hing hint hips hire hiro hiss hits hive hiya hmmm hmph hoax hobo hock hogs hola hold hole holt holy home homo hong honk hood hoof hook hoop hoot hope horn hors hose hoss host hots hour howe howl hoyt huck huey huff huge hugh hugo hugs hula hulk hull hump hums hung hunk hunt hurl hurt hush huts hwan hyah hyde hymn hype hyuk hyun iast iced ichi icon idea idle idol ieft ifwe iggy igor iife iike ilya imam inca inch indy inez info inga inge into iong iove iowa ipad ipod iran iraq iris irma iron isis isle itch item ivan ives izzy jace jack jade jail jake jams jana jane jang japs jars java javi jaws jazz jean jedi jeep jeez jefe jeff jenn jens jerk jess jest jets jews jill jimi jing jinx jiro jive joan jobs jock jodi jody joel joey john join jojo joke jolt jong joni joon jose josh joss jove joys juan judd jude judo judy jugs july jump june jung junk jury just kahn kale kali kane kang kaos kara kari karl kate kath kato katy katz kayo keel keen keep kemp kent kept kern keys khan khun kick kids kiev kiki kill kilo kimi kind king kira kirk kiss kite kits kitt klan knee knew knit knob knot know knox kobe koji kong kono kris kung kurt kwai kwan kwon kyle labs lace lack lacy lads lady laid lain lair lake lakh lala lama lamb lame lamp lana land lane lang lapd laps lara lard lark lars lash lass last late lava lawn laws lays lazy lead leaf leah leak lean leap lear left legs leif lena lend lens lent leon less lest lets levi levy lewd lexi lexx liam lian liar lice lick lied lies lieu life lift like lila lili lill lily lima limb lime limo limp lina linc line ling link lion lips lira lire lisa lise list live liza load loaf loan lobe lobo loch lock loco loft logo logs lois loki lola lone long look loop loot lord lore lori lose loss lost lots loud love lowe lube luca luce luck lucy luis luka luke lula lulu lump luna lund lung lupe lure lush lust lutz lyin lyla lyle lynn lyon mace mach mack macy made mads mags maia maid mail main mais maja make maki mako mala male mali mall malt mama mami mana mane mani mann mano mans manu many maps mara marc mare mari mark mars mart maru marv marx mary mash mask mass mast mata mate math mats matt maud maui maxi maya mayo maze mead meal mean meat meds meek meet mega mein melt memo mend meng menu meow mere mesa mesh mess meth mets miao mice mick mika mike miki mila mild mile milk mill milo milt mime mimi mina mind mine ming mini mink mint minx mira misa miss mist mitt mmmm moan moat moby mock mode mojo mold mole momo moms mona monk mono mont mood moon moor more mori morn mort moss most moth moto move moya much muck muff mugs muir mule mums muse mush musk must mute mutt mwah myka myra myth nada nail name nami nana nani narc nasa nash nate nato navy nazi ncis nder neal near neat neck need neha neil nein nell nemo neon nerd nero ness nest nets news newt next nice nick nico nigh nike niki niko nile nils nina nine ning nino noah noel noir nola nona none nook noon nooo nope nora norm nose nosy note nova nowt nude nuke numb nuns nuts nypd oaks oars oath oats obey odds odin odor ogre ohhh ohio oils oily oink okay okey olaf oleg olga olly omar omen once ones only onto oome oooh oops opal open oppa oral orgy oslo otis otto ouch ours outs oval oven over owed owen owes owls owns oxen ozzy pace pack paco pact pads page paid pain pair pale palm pals pang pans pant papa papi para park paro part paso pass past path pats paul pawn paws pays peak pear peas peck peed peek peel peep peer pelt peng penn pens pepe peri perk perm perp peru perv pest pete pets pfft phew phil pick pics pied pier pies pigs pika pike pile pill pimp pine ping pink pins pint pipe piss pits pitt pity plan play plea plot plow ploy plug plum plus pods poem poet poke pole poll polo pond pong pony poof pooh pool poop poor pope pops pork porn port pose posh post pots pour pray prem prep prey prix prof prom prop pros prue psst ptsd pubs puck puff puke pull pulp pump punk puny pups pure push puss puts puyo qing quad quid quit quiz quot rabb race rach rack rafa rafe rafi raft rage rags rahl raid rail rain raja raju rake rama ramp ramu rana rand rang rani rank rant rape raph rare rash rate rats raul rave ravi rays read real reap rear reba redo reds reed reef reek reel reid rein rely remi remy rene reno rent rest revs reza rhea rhys ribs rica rice rich rick rico ride riff rift rigs rika rina ring rink riot ripe rips rise risk rita rite ritz road roam roar robe robs rock rode rods role rolf roll roma rome roof rook room root rope rory rosa rose ross rosy roth rows roxy rube rubs ruby rude rudi rudy ruff rugs ruin ruiz rule rump rune rung runs runt rupa ruse rush russ rust ruth ryan sack safe saga sage said sail sake saki sale salt same sami sana sand sane sang sank sara sari sash sato sats saul save says scab scam scan scar scat scot scum seal sean seas seat sect seed seek seem seen sees self sell semi send sent seok seol seon sera seth sets sewn sexy shag shah sham shan shao shaw shay shea shed shen shep shes shhh shim shin ship shit shiv shoe shoo shop shot show shui shun shut sick side sieg sigh sign silk silo sims sing sink sins sire siri sirs sita site sits size skid skim skin skip skis skye slab slag slam slap slay sled slew slid slim slip slit slob slop slot slow slug slum slut smog smug snag snap snip snob snot snow snug soak soap soar sobs sock soda sofa soft soho soil sold sole solo some song sons sony sook soon soot sora sore sort sory soto soul soup sour sous spam span spat spec spin spit spot spun spur stab stag stan star stat stay stef stem step stew stig stir stop stow stub stud stun subs such suck sued suit suki sulk sulu sumo sums sung sunk suns sure surf suri suzy sven swab swag swam swan swap swat sway swim sync tabs tack taco tact tada taft tags tail take tale talk tall tame tang tank tape taps tara taro tarp tart task tate taxi teal team tear teas tech teen tell temp tend tens tent teri term tess test text thad thai than that thaw thea thee them then theo ther they thin this thor thou thud thug thus tian tick tide tidy tied tien tier ties tiff tiki tile till tilt time timo tina ting tink tino tins tiny tips tire tito tits toad toby tock todd toes tofu toil toki told toll tomb tone tong toni tons tony took tool toot tops tore tori torn toro tory tosh toss toto tour tout town toys tram trap tray tree trek tres trev trey trim trio trip trot troy true tsai tsar tsui tuba tube tuck tuna tune tung turd turf turk turn twat twig twin twit twos type tyra tyre uber ucla uday ufos ugly uhhh undo unit unni unto upon urge urgh used user uses ussr utah vain vale vane vans vary vase vast vasu veal veer vega veil vein vent vera verb vern very vest veto vets vial vibe vice vida view viki vila vile vine visa vito viva vive vlad void voss vote vous vows wade wage wail wait wake walk wall walt wand wang wank want ward warm warn warp wars wart wary wash wasn wasp watt wave ways weak wear webb weed week weep weir weld well went wept were west wham what whee when whew whim whip whit whiz whoa whom whoo wick wide wife wigs wild will wilt wimp wind wine wing wink wins wipe wire wise wish with wits woah woes woke wolf womb wong wont wood woof wook wool word wore worf work worm worn wrap wren writ wuss wynn xbox xena xiao xing yale yang yank yard yarn yawn yeah year yell yelp yeon yeti ying yoda yoga yogi yoko yong yoon york your yous yuan yuck yuen yuki yuko yumi yung yuri yves zach zack zane zara zeal zedd zeke zero zeta zeus zhao zhen zhou zing zion ziva zoey zone zoom zoya zulu',
    5: 'aaaah aargh aaron abbas abbey abbie abbot abdul abide abner abode abort about above abuse abyss aches acids acres acted actor acute adama adams adapt added adele adieu adios adler admit adolf adopt adore adult aeryn after again agent aggie agile aging agnes agony agree ahead ahhhh ahmad ahmed ahmet ahold aidan aiden aigoo aimed aimee aired aires aisha aisle akbar akiko akira alain alamo alarm album alden alert alexa alexx alfie algae alias alibi alice alien align alike alive allah allan allen alley allie allow alloy aloha alone along aloud alpha altar alter alvin amaar amaze amber amigo amish amiss among ample amuse anand andes andie andre angel anger angie angle angry angus anita ankle annex annie annoy anson anton anwar aorta apart apple apply april apron arabs arden areas arena argue ariel arise arjun arman armed armor arnie aroma arose array arrow arson artie aryan asano asher ashes ashok asian aside asked askin aspen asses asset aston atlas atoms atone attic audio audit augie aunts aunty avail avery avoid await awake award aware awful awoke aztec babes backs bacon badge badly bagel baird baked baker baldy balls bambi bands bangs banjo banks barge barks baron barry based bases basic basil basin basis batch bates bathe baths baton bauer bayou beach beads beale beams beans beard bears beast beats becca becky beeps beers beets began begin begun beige being bella belle bells belly below belts bench bends benji benny beret berry berta berth beryl betsy bette betty bible biggs biker bikes bilal bilko bills billy bimbo binds binge bingo birch birds birth bison bitch bites bitty bjorn black blade blair blake blame blanc bland blank blast blaze bleak bleed bleep blend bless bligh blind bling blink bliss blitz block bloke blond blood bloom blown blows blues bluff blunt blush board boast boats bobbi bobby bogey bogus boils boing bolts bombs bonds boner bones bongo bonny bonus boobs booby books booms boone boost booth boots booty booze bored bores boris borne bosch bosco bosom bossy botox bound bowed bowel bowen bowie bowls boxed boxer boxes boyle brace brady braid brain brake brand brass brats braun brave bravo brawl bread break breed brent brett brian bribe brice brick bride brief bring brink brits britt broad brock brody broke bronx brood brook broom broth brown bruce bruno brush brute bryan bryce bubba bucks bucky buddy budge bueno buffy buggy bugle buick build built bulbs bulge bulls bully bumps bumpy bunch bundy bunny bunty burke burma burns burnt burps burst buses busts butch butts buyeo buyer byron cabin cable cabot cache caddy cadet caged cages caine cairo cakes caleb calls calms camel camps canal candy canoe canon caper capri carbs cards cared cares carey cargo carla carlo carly carol carry carts carve cases casey caste casts catch cater cathy cause caved caves cease cecil cedar celia cello cells cents cesar chain chair chalk champ chang chant chaos chaps charm chart chase cheap cheat check cheek cheer chefs chemo cheng chess chest chevy chick chico chief child chile chili chill chime chimp china ching chink chino chips chirp chloe choir choke chong chops chord chore chose chris chuck chump chung chunk chute cider cigar cinch cindy cisco civic civil claim clair clamp clams clang clank clans claps clara clare clark clary clash class claus claws clean clear clerk click cliff climb cling clink clint clips clive cloak clock clone close cloth cloud clown clubs cluck clues clyde coach coals coast coats cobra cocks cocky cocoa coded codes cohen coins colby colin colon color combo comes comet comfy comic comin comma comms conan condo cones coney congo conor cooks cools coral cords corey corky corny corps cosmo costa costs couch cough couid could count court coven cover crabs crack craft craig cramp crane crank craps crash crate crave crawl craze crazy creak cream creed creek creep creme crept crest crews cried cries crime crisp croak crock croft crook crops crore cross crowd crowe crown crows crude cruel crumb crush crust cryin crypt cuban cubes cubic cuddy cuffs cunts cupid cured cures curls curly curry curse curve cuter cutie cyber cycle cylon cyril cyrus czech daddy daeso daffy daily dairy daisy dalai dalek dames damon dance dandy danes danke danny dante darby darcy dared daren dares daria dario darla darth darts daryl dated dates davey david davis dawes deals dealt dears death debra debts debut decaf decay decks decor decoy deeds deeks deena deity delay delhi delia della delta demon denim denis denny dense depot depth derby derek desks detox deuce devil devin devon dewey dials diana diane diary dicks dicky didnt diego dildo dimes dinah dined diner dingo dings dinky dirty disco discs disks ditch ditto diver dives divya dixie dixon dizzy dobbs docks dodge dodgy doesn doggy doing dolan dolls dolly donna donny donor donut doors dopey doris dorms doses dotty doubt dough dover doves downs dowry doyle doyou dozed dozen draft drags drain drake drama drank drawn draws dread dream dress dried dries drift drill drink drive droid drone drool drops drove drown drugs druid drums drunk dryer duane dubai ducks ducky dudes duffy dukes dumbo dummy dumps dunes dunno duped duran durga dusty dutch duval dwarf dwell dying dylan dyson eager eagle early earns earth eaten eater eatin ebola eddie edgar edges edith edwin eerie egypt eight eject elbow elder elect elena elias eliot elisa elise elite eliza ellen ellie ellis elmer elope elsie elton elves elvis email emery emile emily emmet empty ended enemy enjoy enron enter entry envoy equal erase erect erica erich erika ernie ernst errol error erupt essay essex ethan ethel ether ethic euros evade evans event every evict evils ewing exact exams excel exert exile exist exits expel extra faber fabio faced faces facts faded fades fails faint fairy faith faked fakes falco falls false famed fancy fangs fanny farce fares fargo farms farts fatal fated fates fatso fatty fault favor fears feast feces feeds feels feeny felix fella felon femme femur fence ferry fetal fetch fetus fever fewer fiber fibre fidel field fiend fiery fifth fifty fight filed files filet fills filly films filth final finch finds fined finer fines fiona fired fires firms first fishy fists fitch fiver fives fixed fixer fixes flack flags flair flake flame flank flaps flare flash flask flats flaws fleas fleet flesh fleur flick flier flies fling flint flips flirt float flock flood floor flora floss flour flown flows floyd fluff fluid fluke flung flush flute flyer flynn focus foggy folds foley folks folly foods fools force forge forks forms forte forth forty forum found fours foxes foyle frail frame frank franz fraud freak freed fresh freud freya friar frida fried fries fritz frock frodo frogs front frost frown froze fruit fucks fudge fuels fully fumes funds funky funny furry fused fuses fussy fuzzy gabby gable gains gaius galen gallo games gamma ganga gangs garde garry garth garza gases gasps gates gator gauge gauri gauze gavel gavin gayle gears geeks geese gemma genes genie genoa genre gents geoff georg gerda germs gerry ghost ghoul giant gibbs giddy gifts giles gills gimme ginny girls girly given giver gives givin gizmo gland glare glass glenn glide gloat globe glock gloom glory gloss glove glued gnome goals goats going golly gomez goner gonna gonzo goods goody goofy goons goose gopal goran gordo gorge gotta gould gourd gowns grabs grace grade grady graft grail grain grams grand grant grape graph grasp grass grate grave gravy graze great greed greek green greer greet gregg greta grief griff grill grimm grind grips grits groan groin groom groot gross group grove growl grown grows grunt guard gucci guess guest guide guido guild guilt guise gulls gulps gummy gunny gupta gusto gypsy habit hades hagen hairs hairy haiti haley hallo halls hamid hands handy hangs hanks hanna happy hardy harem harry harsh hasan hasta haste hasty hatch hated hates haunt haven havin havoc hawke hawks hayat hayes hazel heads heals healy heaps heard hears heart heath heave heavy hedge heels hefty heidi heinz heirs heist helen helga hello helps hence henna henri henry herbs herds herod hetty hewes hicks hides higgs hilda hills hindi hindu hints hippo hippy hired hires hitch hives hobbs hobby hodja hogan hoist holds holed holes holly homer homes homey homie honda honey honks honor hooch hoods hooks hooky hoops hoots hoped hopes horde horns horny horse horst hosts hotch hotel hound hours house hover howdy howie howls huang hubby human humid humor hunch hunts hurry hurts hussy hutch hwang hydra hyena hymns hyper hyung icing idaho ideal ideas idiot idols ieast ifyou ilana image imply index india indie inner innit input intel intro iraqi irene irina irish irons irony irwin isaac islam isles issue italy itchy items ivory izumi izzie jacks jacky jacob jaffa jaime jakob jamal james jamie janek janet janey janie janis japan jared jarod jason jazzy jeans jelly jenna jenny jeong jerks jerky jerri jerry jesse jessi jesus jewel jiang jiffy jihad jimbo jimmy jocks jodie johan johns joins joint joker jokes jolie jolly jonah jonas jones jonny jorge josef josie joyce judah judas judge juice juicy jules julia julie julio jumbo jumps jumpy juror juvie kabir kabul kajal kamal kanan kaoru kappa karan karel karen karev karim karin karla karma kathy katia katie katya kayla kazuo kebab keeps keiko keith kelly kelso kemal kenji kenny kensi kenya kenzi kerry keung kevin keyes kicks kiddo kills kilos kimmy kinda kinds kings kinky kiosk kiran kirby kites kitty klara klaus klein klink knack kneel knees knife knock knots known knows koala kolya koran korea kouji kovac kraft krang kraut kumar kwang kylie kyoko kyoto kyung label labor laced laces lacey lacks laden lager lahey laila laird lakes lakhs lamar lambs lamps lance lands lanes lanka lapse large larry laser lasse lasts latch later latex latin latte laugh laura lavon laxmi layer layla leads leaks leaky leaps learn lease leash least leave ledge leech leeds leela lefty legal legit leigh leila lemme lemon lenin lenny leone leper leroy leung level lever lewis lexie liang liars libby libel libya licks liege lifts light liked likes lilly limbo limbs limit linda lindy lined linen liner lines lingo links linus lions liras lists liter lived liver lives livia livin lizzy lloyd loads loans lobby lobos local locke locks lodge lofty logan logic loins lolly lomax loner looks looky loony loops loose lopez lords lordy loren lorna lorne lorry loser loses lotta lotte lotto lotus louie louis louse lousy loved lover loves lovin lower lowly lowry loyal lucas lucia lucid lucie lucky luigi luisa lukas lumps lumpy lunar lunch lungs lupin lupus lurch lured lydia lying lyman lynch lynne lyons lyric mabel macau macho madam maddy madge madhu madly mafia magda magic magma mahal maids maine major maker makes makin males malik maman mambo mamma mammy mandy manga mango mangy mania manic manly manny manor maple march marco marcy mardi marek marge margo maria marie marin mario maris marko marks marla marry marsh marta marty masha masks mason massa match mateo mater mates matey maths matty maude maura maury mavis maxie maxim mayan maybe mayer mayor mazel mccoy mcgee mckay meade meals means meant meats mecca medal media medic meena meera meets megan melon melts menus meows merci mercy merge merit merle merry meryl messy metal meter metre metro meyer miami micah micki micky micro midge midst might mikey milan miles miley milky mills milly mimic mince minds mindy mined miner mines minor mints minus misha missy misty mitch mixed mixer mmhmm moans mocha model mohan moira moist moles molly momma mommy mondo monet money monks monte month monty moods moody moons moore moors moose moped moral moran moray moron morse morty moses motel moths motor motto mould mound mount mourn mouse mouth moved moves movie movin mower mucho muddy mules mummy munch munna mural murat murky murph mushy music mustn myers myron myths myung nacho nadia nails naina naive naked named names nance nancy nando nandu nanny naomi nappy nasal nasty naval navel navid nazis necks needn needs needy neela negro nelly nepal nerds nerdy nerve nessa nests neuro never newer newly nicer niche nicki nicky niece niels nigel nigga night nikki niles ninja ninth nisha nitro nixon nobel noble noise noisy nolan noona noone noose norma north noses notch noted notes notre novak novel nudge nukes nurse nutty nylon oasis obama obese occur ocean oddly offer often ofthe ofyou ogden ohhhh olden older olive ollie olsen olson omaha omega onion onset ooooh opens opera opium oprah optic orbit order organ orion orson ortiz osaka osama oscar oskar osman other otter ought ounce outer outta owens owing owned owner oxide ozone pablo paces pacey packs paddy padre pagan paged pager pages paige pains paint pairs palin palms panda panel panic pansy pants panty paolo papal paper pappu pappy paris parks parry parts party pasha pasta paste patch patel paths patio patsy patti patty paula paulo pauly pause paved pavel pawns payne peace peach peaks pearl pears pedal pedro peers peggy penal pence penis penny pepsi perch percy perez peril perks perky perry pesky pesos peter petey petit petra petty phase phone phony photo piano picks picky piece piero piers piggy pilar piled piles pills pilot pimps pinch pines pinky pinot pinto pints pious piper pipes pippi pitch pixie pizza place plaid plain plane plank plans plant plate plato plays plaza plead plots pluck plugs plumb plump plums pluto poems poets pogue point poked poker polar poles polio polka polls polly pooch pooja poole pools poppy porch pores porky porno ports posed poses posse posts potts potty pouch pound pours power prada prank pratt prays press price prick pride prima prime primo print prior privy priya prize probe prone proof props proud prove prowl proxy prude prune psych pubic puffs puffy puked pulls pulse pumps punch punks pupil puppy puree purge purse pushy pussy putin putty qaeda quack quail quake quark queen queer quest queue quick quiet quill quilt quinn quite quits quota quote rabbi rabid raced racer races radar radha radio raghu rahul raids rails raina rains rainy raise rajiv rally ralph rambo ramen ramon ramos ranch randy range ranks raoul raped rapes rapid rated rates ratio raven rayna razor reach react reads ready realm rebel recap recon reddy reece reefs reeks reese refer regal regan regis rehab reich reign reiko reins relax relay relic remus renee renew rents repay repel reply reset rests retro reyes rhine rhino rhoda rhode rhyme rican ricky rider rides ridge ridin rifle rigby riggs right rigid rigor riker riled riley ringo rings rinse riots risen rises rishi risks risky rites rival river rizzo roach roads roars roast robby robes robin robot robyn rocco rocks rocky rodeo roger rogue rohan rohit roles rolex rollo rolls roman romeo ronin ronny roofs rooms roots roped roper ropes rosen roses rosie rossi rouge rough round route rover rowan rowdy roxie royal royce ruben ruddy rufus rugby ruins ruled ruler rules rumor rupee rural russo rusty ruxin ryder rygel saber sable sacks sadie sadly safer sahib sails saint saito sakes salad salem sales salim sally salon salsa salts salty salud salvo samba samir sammy sandi sands sandy santa santo sapna sarah sarge sasha sassy satan satin sauce saucy saudi sauna saved saves savor savoy savvy saxon sayid sayin scale scalp scams scans scare scarf scars scary scene scent scold scoob scoop scoot scope score scorn scots scott scout scram scrap screw scrub scuba seals seams sears seats sedan seeds seein seeks seema seems seenu seine seize sells selma semen sends senor sense seong seoul serbs serge serum serve setup seung seven sever sewed sewer shack shade shady shaft shake shaky shall shalt shame shane shang shank shape shard share shark sharp shaun shave shawl shawn sheba sheds sheen sheep sheer sheet sheik shelf shell sheng shift shifu shine shing shiny ships shiro shirt shite shits shiva shock shoes shone shook shoot shops shore short shots shout shove shown shows shred shrek shush shuts shyam sides siege sighs sight sigma signs silas silky silly silva simms simon since singh sings sinks sinus sioux siren sisko sissy sites sixth sixty sized sizes skaar skank skate skies skill skins skips skirt skull skunk skype slack slade slain slams slang slaps slash slate slave sleep sleet slept slice slick slide slime slimy sling slips sloan slope sloth slots slows slugs slump slums sluts smack small smart smash smear smell smelt smile smith smoke smoky smurf snack snail snake snaps snare sneak sniff snoop snore snort snout snows snowy snuck snuff sober socks sodas sodom sofia sofie soggy solar soles solid solve sonar songs sonia sonic sonja sonny sonya sores sorry sorta sorts souls sound south space spade spain spank spare spark spawn speak spear speck specs speed spell spend spent sperm spice spicy spied spies spike spill spilt spine spins spite spits splat split spock spoil spoke spook spoon sport spots spout spray spree spunk spurs squad squat squid stabs stack stacy staff stage stain stake stale stalk stall stamp stand stank stare stark starr stars start stash state stats stays steak steal steam steed steel steep steer stein stems steph steps stern steve stick stiff still sting stink stint stirs stock stole stomp stone stood stool stoop stops store stork storm story stout stove strap straw stray strip strut stuck studs study stuff stump stung stunt style sucks sudan suede sugar suing suite suits sully sunil sunny super suraj surge surya susan sushi susie suzie swain swami swamp swann swans swarm swear sweat swede sweep sweet swell swept swift swims swine swing swipe swiss swoop sword swore sworn swung sybil sykes syria syrup table taboo tacky tacos taels taffy tails taken taker takes takin tales talia talks tally talon talyn tamed tamil tammy tampa tandy tango tania tanks tanya taped tapes tariq tarot tarts taser tasha tasks taste tasty taxes taxis teach teams tears tease techs teddy teens teeny teeth tells telly tempo tempt tends tenor tense tenth tents terms terra terri terry tesla tessa tests texas texts thank thats theft their theme there these theta thick thief thigh thine thing think third thong thorn those three threw throw thuds thugs thumb thump thunk tiara tibet ticks tidal tides tiger tight tiles tilly timed timer times timid timmy tipsy tired tires titan title titty titus toads toast tobin today token tokyo tolls tomas tombs tommy tones tonic tonya tools tooth toots topic torah torch torso total totem touch tough tours touya towed towel tower towns toxic toxin trace track tract tracy trade tragg trail train trait tramp trans traps trash trays tread treat trees trend trent triad trial tribe trick tried tries trina tripp trips trish troll troop trout truce truck trudy truly trump trunk trust truth tryin tubbs tubby tubes tudor tulip tully tulsa tummy tumor tuned tunes turbo turin turks turns tutor tuvok twain tweet twerp twice twigs twins twirl twist tying tyler typed types tyres tyson ulcer ultra uncle under unfit union unite units unity unsub untie until upper upset urban urged urges urine usage users usher using usual utter vader vague valet valid valor value valve vamos vance vanya vapor vault vegan vegas veins velma venom vents venue venus verde verge verma verne versa verse vests vials vibes vicar vices vicki vicky video views vigil vijay villa vince vinci vines vinny vinyl viola viper viral virus visas visit vista vital vivid vixen vocal vodka vogel vogue voice voila volts volvo vomit voted voter votes vouch vowed vroom wacko wacky wager wages wagon wails waist waits waive wakes wakey waldo wales walks walls wally walsh waltz wanda wanna wants wards warms warts wasps wasrt waste watch water watts waved waves waxed wayne wears weary weave weber wedge weeds weeks weeps weigh weird weiss welch wells welsh wench wendy weren whack whale wharf whats wheat wheel where which whiff while whims whine whips whirl whirs white whole whoop whore whose widen wider widow width wield wilde wiley willa wills willy wilma winch winds windy wines wings wiped wipes wired wires wiser witch witty wives woken wolfe woman women woods woody words works world worms worry worse worst worth wouid would wound woven wraps wrath wreck wring wrist write wrong wrote wyatt xanax xiang yacht yahoo yanks yards yates yawns yearn years yeast yells yelps yemen yeong yeung yield yikes yoshi young youre yours youse youth yummy yusuf zebra zelda zeros zhang zheng ziggy zones zorro',
    6: 'aboard abroad absurd accent accept access accuse across acting action active actors actual addict admire adrian adults advice advise affair affect afford afraid africa agency agenda agents agreed albert alexis alfred alicia aliens alison allies allows almost always amanda amount andrea andrew angela angels animal annual answer anyhow anyone anyway appeal appear apples archer archie arnold around arrest arrive arthur artist ashley asking asleep assist assume assure attack attend audrey august auntie austin author autumn avenue awhile babies backup bailey ballet banana barely barnes barney barrel basket batman battle beaten beauty became become before begged begins behalf behave behind behold beings belief belong berlin bernie beside betray better beware beyond bigger bishop bitter blamed blocks blonde bloody bodies bonnie booked border boring borrow boston bother bottle bottom bought bounce boxing brains brakes branch brandy brazil breach breaks breast breath breeze brenda bridge bright brings broken brooke brutal bubble bucket buddha budget bullet burden bureau burger buried burned busted buster butler butter button buying buzzer buzzes caesar called camera campus canada cancel cancer candle cannon cannot carbon career caring carlos carmen carpet carrie carson carter casino cassie castle cattle caught caused causes cellar center centre chains chairs chance change chapel charge chased checks cheers cheese cherry cheryl chicks chimes choice choose chosen christ church cinema circle circus cities claims claire clears clever clicks client clinic closed closer closes closet clouds coffee coffin collar colony colors colour column combat comedy coming commit common connie connor cooked cookie cooler cooper copies copper corner corpse cotton coughs couldn counts county couple course cousin covers coward cowboy create credit creepy crimes crisis cruise crying cursed curtis custom dallas damage dammit damned danced dancer danger daniel daphne dating dawson deadly dealer deaths debate debbie decent decide deeper deeply defeat defend degree demand demons denied denise dennis depend deputy desert design desire detail device dining dinner direct dishes divide divine doctor dollar donald donkey doomed double doubts dozens dragon drawer dreams dreamt drinks driven driver drives dumped duncan during duties earned easier easily easter eating editor edward effect effort either elaine eleven elliot empire ending endure energy engage engine enough ensure entire escape escort estate esther europe events except excuse exists expect expert expose fabric facing factor failed fairly fallen family famous farmer faster father favour feared fellas fellow female fields fierce fights figure filled filthy finest finger finish firing fisher fixing flames flavor flight floors flower flying follow fooled forbid forced forces forest forget forgot formal formed former foster fought fourth france francs freaks freddy freely freeze french friday fridge friend frozen fucked fucker fuckin future gained galaxy gamble garage garcia garden gather genius gentle gently george german gettin ghosts ginger giving global gloria gloves golden gordon gossip gotcha gotten grades graham granny greedy groans ground groups growls growth grunts guards guests guilty guitar hammer handed handle hanged hannah happen harbor harder hardly harold harper harris harvey hatred having hawaii headed health hearts heaven hector height helena helmet helped heroes heroin hidden hiding higher highly hitler hockey holmes honest honour hooked hooker hoping horror horses houses howard hudson humans humble hunger hungry hunter idiots ignore images impact inches income indeed indian inform injury insane inside insist insult intact intend invite isabel island israel issued issues itself jacket jackie jeremy jersey jessie jewels jewish johnny joined joking jordan joseph judges julian juliet jumped jungle junior justin kicked kidnap kidney killed killer kindly kissed kisses knight knives knocks korean labour ladder ladies landed laptop larger lasted lately latest laughs launch lauren lawyer laying leader league learnt leaves legacy legend length leslie lesson lester letter levels lifted lights likely liking limits linked liquid liquor listen little living lizzie loaded locate locked locker london lonely longer looked lookin losers losing louder loudly louise lovely lovers loving luxury madame maddie maggie mainly makeup making manage maniac manner manual marcus marina marine marked market martha martin master matter mature medium melody member memory mental merely messed meters method metres mexico mickey middle mighty miguel miller minute mirror misery missed misses mister mobile models modern modest moment monday monica monkey months morgan morgue morris mortal moscow mostly mother motion motive mouths movies moving murder murphy murray muscle museum muslim mutual myself nailed narrow nathan nation native nature nearby nearly needed needle nelson nephew nerves nicely nicole nigger nights nobody noises normal norman nothin notice number nurses object offers office oldest oliver olivia online opened option orange orders organs origin orphan others outfit owners oxygen packed palace palmer papers parade pardon parent parked parker parole passed passes pastor patrol paying peanut pencil people pepper period permit person philip phoebe phoned phones photos phrase picked picnic pieces pierce pierre pillow pirate pissed pistol placed places plague planes planet plants plates played player please pledge plenty pocket poetry points poison poland police policy polish polite popped porter posted poster potato potter pounds powder powers praise prayer prefer pretty prices priest prince prints prison profit proper proved proven proves psycho public pulled punish puppet purple pursue pushed puzzle queens rabbit rachel racing racist raised random ranger ransom rarely rascal rather really reason rebels recall recent recipe reckon record reduce refuse regard reggie region regret relief remain remind remote remove rented repair repeat report rescue resign resist resort result resume retire return reveal review reward rhythm richie riding rights ripped rising ritual rivers robbed robbie robert robots rocket rodney rolled ronnie rotten rounds rubber ruined rumors runway rupees russia sacred safely safety sailor salary salmon salute sample samuel sandra savage saving saying scared scares scenes scheme school scoffs scores scotch scotty scream screen script sealed search season seated second secret sector secure seeing seemed senate senior senses serena serial series served serves settle severe sexual shadow shared shares sharks sharon sheets sheila shield shirts shitty shoots shorts should shouts showed shower shrimp shrink signal signed silent silver simple simply singer single sirens sister sketch skills skinny slaves sleeps sleepy slight slowly smells smoked smooth snakes sniffs soccer social softly solved sooner sophia sophie sorrow sounds source soviet speaks speech spider spirit spoken sports spread spring spying square stable stairs stands starts starve states static statue status stayed steady stefan stella steven stevie sticks stinks stolen stones stores stream street stress strict strike string stroke strong struck stuart studio stupid submit subtle subway sucked sucker sudden suffer summer sunday sunset supper supply surely sweets switch swords sydney sylvia symbol system tables taking talent talked talkin tanner target tastes tattoo taught taylor temper temple tender tennis teresa terror tested thanks theirs theory things thinks thirty thomas though thread threat throat throne thrown throws ticket timing tissue toilet tongue toward traces tracks tragic trains trauma travel travis treats trevor tribal tricks tricky triple troops trophy trucks trying tucker tunnel turkey turned turner turtle twelve twenty unable unfair unique united unless unlike upbeat update upside urgent useful vacuum vagina valley values venice versus vessel victim victor videos vienna violet virgin vision visits visual voices volume voting waited waiter waking walked walker wallet walter wander wanted warden warned warren washed wasted waters watson wealth weapon weight wheels whisky whores wicked willie wilson window winner winter wisdom wished wishes within wizard wolves wonder wooden worked worker worlds worthy wouldn wounds writer writes yellow zombie'
  };
  add({
    id: 'word-ladder-generator',
    name: 'Word Ladder Generator',
    group: 'General Tools',
    desc: 'Connect two equal-length words by changing one letter at a time, with the shortest path, hint ladder and practice puzzles.',
    fields: [
      { k: 'start', l: 'Start word', t: 'text', v: 'cold' },
      { k: 'end', l: 'End word', t: 'text', v: 'warm' },
      { k: 'mode', l: 'Mode', t: 'select', v: 'Show the solution', opts: ['Show the solution', 'Puzzle only (hide answers)', 'Practice set'], o: ['Show the solution', 'Puzzle only (hide answers)', 'Practice set'] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'ladder-9' }
    ],
    run(v) {
      const start = uStr(v.start).toLowerCase().replace(/[^a-z]/g, '');
      const end = uStr(v.end).toLowerCase().replace(/[^a-z]/g, '');
      const mode = uStr(v.mode) || 'Show the solution';
      const seed = uStr(v.seed) || 'ladder-9';
      const out = [];
      const lists = {
        3: WL_DATA[3].split(' '), 4: WL_DATA[4].split(' '), 5: WL_DATA[5].split(' '), 6: (WL_DATA[6] || '').split(' ').filter(Boolean)
      };
      const size = start.length;
      const dict = lists[size] || [];
      const words = {};
      dict.forEach((w) => { words[w] = true; });
      out.push(head('WORD LADDER'));
      out.push(kv('Start', start || '(none)'));
      out.push(kv('End', end || '(none)'));
      out.push(kv('Dictionary', size >= 3 && size <= 6 ? dict.length + ' common ' + size + '-letter words bundled' : 'only 3 to 6 letter words are supported'));
      out.push('');
      if (!start || !end) {
        out.push('Enter both a start and an end word.');
        return out.join('\n');
      }
      if (start.length !== end.length) {
        out.push('Both words must be the same length. "' + start + '" has ' + start.length + ' letters and "' + end + '" has ' + end.length + '.');
        out.push('Shorten or lengthen one of them, then try again.');
        return out.join('\n');
      }
      if (!words[start] || !words[end]) {
        out.push(sub('WORD CHECK'));
        out.push(kv(start, words[start] ? 'in the bundled dictionary' : 'not in the bundled list - try a more common word'));
        out.push(kv(end, words[end] ? 'in the bundled dictionary' : 'not in the bundled list - try a more common word'));
        out.push('');
        out.push('Words near "' + (words[start] ? end : start) + '":');
        const probe = words[start] ? end : start;
        const near = dict.filter((w) => {
          let d = 0;
          for (let i = 0; i < probe.length; i++) if (probe[i] !== w[i]) d++;
          return d === 1;
        }).slice(0, 10);
        out.push('  ' + (near.length ? near.join(', ') : 'none at one letter away'));
        return out.join('\n');
      }
      const neighbours = (w) => {
        const res = [];
        for (let i = 0; i < w.length; i++) {
          for (let c = 97; c <= 122; c++) {
            const cand = w.slice(0, i) + String.fromCharCode(c) + w.slice(i + 1);
            if (cand !== w && words[cand]) res.push(cand);
          }
        }
        return res;
      };
      const bfs = (a, b) => {
        const prev = {};
        prev[a] = null;
        const queue = [a];
        for (let head2 = 0; head2 < queue.length; head2++) {
          const cur = queue[head2];
          if (cur === b) break;
          neighbours(cur).forEach((n) => {
            if (!(n in prev)) { prev[n] = cur; queue.push(n); }
          });
        }
        if (!(b in prev)) return null;
        const path = [];
        let cur = b;
        while (cur) { path.push(cur); cur = prev[cur]; }
        return path.reverse();
      };
      const path = bfs(start, end);
      if (!path) {
        const comp = new Set([start]);
        const q2 = [start];
        for (let i = 0; i < q2.length; i++) neighbours(q2[i]).forEach((n) => { if (!comp.has(n)) { comp.add(n); q2.push(n); } });
        out.push(sub('NO LADDER FOUND'));
        out.push(kv('Reachable words from "' + start + '"', String(comp.size)));
        out.push(kv('Reason', '"' + end + '" is not reachable from "' + start + '" with one-letter steps inside this dictionary'));
        out.push('');
        out.push('Suggestions:');
        const nearEnd = dict.filter((w) => {
          let d = 0;
          for (let i = 0; i < end.length; i++) if (end[i] !== w[i]) d++;
          return d === 1 && comp.has(w);
        }).slice(0, 5);
        out.push('  ' + (nearEnd.length ? 'Try ending at: ' + nearEnd.join(', ') : 'Try a different start or end word, or a shorter word length'));
        out.push('  Words one letter from "' + end + '": ' + (dict.filter((w) => {
          let d = 0;
          for (let i = 0; i < end.length; i++) if (end[i] !== w[i]) d++;
          return d === 1;
        }).slice(0, 8).join(', ') || 'none'));
        return out.join('\n');
      }
      const steps = path.length - 1;
      out.push(sub('SHORTEST LADDER'));
      out.push(kv('Steps', String(steps) + ' (including the end word)'));
      if (mode.indexOf('Puzzle') === 0) {
        out.push('');
        out.push('  START WORD: ' + start.toUpperCase());
        out.push('  END WORD:   ' + end.toUpperCase());
        out.push('');
        out.push('  Fill in each blank position so every line is one letter away from the line above.');
        path.forEach((w, i) => {
          if (i === 0) { out.push('  1. ' + w); return; }
          const prev2 = path[i - 1];
          const pos = Array.from(w).findIndex((c, k) => c !== prev2[k]);
          const masked = Array.from(w).map((c, k) => (k === pos ? '_' : c)).join('');
          out.push('  ' + (i + 1) + '. ' + masked + '      (' + w.length + ' letters, ' + steps + ' steps in total)');
        });
        out.push('');
        out.push('  Switch the mode to "Show the solution" to check each line.');
      } else {
        path.forEach((w, i) => {
          const prev2 = i > 0 ? path[i - 1] : null;
          const changed = prev2 ? Array.from(w).map((c, k) => (c !== prev2[k] ? c.toUpperCase() : c)).join('') : w;
          out.push('  ' + pad2(i + 1) + '. ' + changed + (prev2 ? '   (changed position ' + (Array.from(w).findIndex((c, k) => c !== prev2[k]) + 1) + ')' : '   start'));
        });
      }
      out.push('');
      out.push(sub('LADDER FACTS'));
      out.push(kv('Length', String(path.length) + ' words, ' + steps + ' moves'));
      let samePos = 0;
      for (let i = 0; i < start.length; i++) if (start[i] === end[i]) samePos++;
      out.push(kv('Positions already matching', samePos + ' of ' + start.length + ' letters are in the right place'));
      out.push(kv('First moves from the start', String(neighbours(start).length) + ' valid one-letter words'));
      out.push(kv('Last moves into the end', String(neighbours(end).length) + ' valid one-letter words'));
      out.push(kv('Difficulty', steps <= 3 ? 'easy' : steps <= 5 ? 'medium' : steps <= 8 ? 'hard' : 'expert'));
      out.push(kv('Search effort', 'breadth-first over the whole ' + size + '-letter dictionary, so the result is the shortest possible ladder'));
      out.push('');
      if (mode.indexOf('Practice') === 0) {
        const rand = rngOf(seed);
        const starts = shuffled(dict.filter((w) => w.length === size && neighbours(w).length >= 2), rand);
        out.push(sub('PRACTICE SET'));
        let made = 0;
        for (let i = 0; i < starts.length && made < 5; i += 2) {
          const a = starts[i], b = starts[(i + 7) % starts.length];
          if (!a || !b || a === b) continue;
          const p = bfs(a, b);
          if (p && p.length >= 4) {
            made++;
            out.push('  ' + made + '. ' + a.toUpperCase() + ' -> ' + b.toUpperCase() + '  (' + (p.length - 1) + ' steps  ' + p.length + ' words)');
          }
        }
        out.push('');
        out.push('Ladders are valid when every step changes exactly one letter and produces a real word.');
      }
      if (out[out.length - 1] !== '') out.push('');
      out.push('The bundled list is common vocabulary, so a ladder can be impossible even when a bigger dictionary would allow it. That is a limit of the word list, not of your logic.');
      return out.join('\n');
    }
  });

  /* ================================================================
     47. Word Scramble Generator
     ================================================================ */
  add({
    id: 'word-scramble-generator',
    name: 'Word Scramble Generator',
    group: 'General Tools',
    desc: 'Scramble a word list into a worksheet with letter hints, an answer key and a timer plan.',
    fields: [
      { k: 'words', l: 'Words (one per line or comma separated)', t: 'textarea', v: 'mountain, lantern, garden, whisper, rocket, biscuit, harbour, pencil, thunder, marble' },
      { k: 'difficulty', l: 'Difficulty', t: 'select', v: 'Medium', opts: ['Easy', 'Medium', 'Hard'], o: ['Easy', 'Medium', 'Hard'] },
      { k: 'hint', l: 'Hint style', t: 'select', v: 'First letter and length', opts: ['None', 'First letter and length', 'Category-free definition slot'], o: ['None', 'First letter and length', 'Category-free definition slot'] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'scramble-4' },
      { k: 'timer', l: 'Timer (minutes)', t: 'number', v: '5' }
    ],
    run(v) {
      const raw = itemsList(v.words);
      const difficulty = uStr(v.difficulty) || 'Medium';
      const hint = uStr(v.hint) || 'First letter and length';
      const seed = uStr(v.seed) || 'scramble-4';
      const mins = clampN(v.timer, 1, 120, 5);
      const words = raw.map((w) => w.replace(/[^A-Za-z'-]/g, '')).filter((w) => w.length >= 2).slice(0, 40);
      const out = [];
      if (!words.length) {
        out.push(head('WORD SCRAMBLE'));
        out.push('No usable words. Enter one word per line, or separate them with commas.');
        return out.join('\n');
      }
      const rand = rngOf(seed);
      const scramble = (word) => {
        const letters = Array.from(word);
        if (letters.length < 3) return letters.reverse().join('');
        let best = word;
        for (let attempt = 0; attempt < 12; attempt++) {
          const mixed = shuffled(letters, rand);
          const joined = mixed.join('');
          if (joined.toLowerCase() !== word.toLowerCase()) { best = joined; break; }
        }
        return best;
      };
      const stripVowels = (w) => w.replace(/[aeiou]/gi, '_');
      const items = words.map((w) => {
        let sc = scramble(w);
        if (difficulty === 'Easy') sc = w.length > 5 ? w.slice(0, 2) + scramble(w.slice(2)) : sc;
        if (difficulty === 'Hard') sc = sc.toLowerCase() === w.toLowerCase() ? sc.toUpperCase() : sc.toUpperCase();
        return { word: w, scrambled: sc };
      });
      out.push(head('WORD SCRAMBLE WORKSHEET'));
      out.push(kv('Words', String(items.length)));
      out.push(kv('Difficulty', difficulty + (difficulty === 'Easy' ? ' (first letters kept in place)' : difficulty === 'Hard' ? ' (all capitals, no case cue)' : ' (full mix)')));
      out.push(kv('Hint style', hint));
      out.push(kv('Timer', nf(mins, 0) + ' minutes  (' + nf(mins * 60 / items.length, 0) + ' seconds per word)'));
      out.push('');
      out.push(sub('SCRAMBLED LIST'));
      items.forEach((it, i) => {
        const n = i + 1;
        let line = String(n).padStart(2, ' ') + '. ' + it.scrambled.padEnd(Math.max(12, it.scrambled.length + 2));
        if (hint === 'First letter and length') line += '  (' + it.word[0].toUpperCase() + '..., ' + it.word.length + ' letters)';
        else if (hint.indexOf('definition') === 0) line += '  (' + it.word.length + ' letters) ____________';
        out.push(line);
      });
      out.push('');
      out.push(sub('ANSWER KEY'));
      items.forEach((it, i) => {
        out.push('  ' + String(i + 1).padStart(2, ' ') + '. ' + it.word + (difficulty === 'Hard' ? '   [' + stripVowels(it.word) + ']' : ''));
      });
      out.push('');
      out.push(sub('LETTER STATISTICS'));
      const allLetters = items.map((i2) => i2.word).join('').toLowerCase();
      const freq = {};
      Array.from(allLetters).forEach((c) => { if (/[a-z]/.test(c)) freq[c] = (freq[c] || 0) + 1; });
      const top = Object.keys(freq).sort((a, b) => freq[b] - freq[a]).slice(0, 6);
      out.push(kv('Total letters', String(Array.from(allLetters).filter((c) => /[a-z]/.test(c)).length)));
      out.push(kv('Most common letters', top.map((c) => c.toUpperCase() + ' x' + freq[c]).join(', ')));
      out.push(kv('Longest word', items.reduce((a, b) => (b.word.length > a.word.length ? b : a), items[0]).word));
      out.push(kv('Average length', nf(items.reduce((a, b) => a + b.word.length, 0) / items.length, 1) + ' letters'));
      out.push(kv('Vowel share', pct(safeDiv(Array.from(allLetters).filter((c) => 'aeiou'.indexOf(c) >= 0).length, Math.max(1, allLetters.length)), 0)));
      out.push('');
      out.push(sub('PRINT LAYOUT'));
      out.push(kv('Worksheet', 'Two columns of numbered lines, answer key on a separate page'));
      out.push(kv('Line height', '9 mm for handwriting, 11 mm for younger players'));
      out.push(kv('Answer lines', 'blank underscores for writing, or letter boxes for young learners'));
      out.push(kv('Duplex advice', 'Print the key on the back only if you fold the sheet; otherwise keep it separate'));
      out.push('');
      out.push('Scrambles are deterministic for the seed you enter, so you can reprint the same worksheet exactly.');
      return out.join('\n');
    }
  });

  /* ================================================================
     48. Word Search Puzzle Generator
     ================================================================ */
  add({
    id: 'word-search-puzzle-generator',
    name: 'Word Search Puzzle Generator',
    group: 'General Tools',
    desc: 'Build a word search grid from your word list, with placement directions, an answer key and print sizing.',
    fields: [
      { k: 'words', l: 'Words to hide (one per line)', t: 'textarea', v: 'GARDEN, LANTERN, HARBOUR, MARBLE, PENCIL, ROCKET, THUNDER, BISCUIT' },
      { k: 'size', l: 'Grid size (8-25)', t: 'number', v: '12' },
      { k: 'dirs', l: 'Directions', t: 'select', v: 'Horizontal, vertical and diagonal', opts: ['Horizontal and vertical', 'Horizontal, vertical and diagonal', 'All directions including reverse'], o: ['Horizontal and vertical', 'Horizontal, vertical and diagonal', 'All directions including reverse'] },
      { k: 'seed', l: 'Seed', t: 'text', v: 'search-3' },
      { k: 'case', l: 'Letter case', t: 'select', v: 'Uppercase', opts: ['Uppercase', 'Lowercase'], o: ['Uppercase', 'Lowercase'] }
    ],
    run(v) {
      const words = itemsList(v.words).map((w) => w.toUpperCase().replace(/[^A-Z]/g, '')).filter((w) => w.length >= 2);
      const size = intN(v.size, 8, 25, 12);
      const dirsName = uStr(v.dirs) || 'Horizontal, vertical and diagonal';
      const seed = uStr(v.seed) || 'search-3';
      const upper = uStr(v.case) !== 'Lowercase';
      const rand = rngOf(seed);
      const out = [];
      if (!words.length) {
        out.push(head('WORD SEARCH'));
        out.push('No usable words. Enter one word per line using letters only.');
        return out.join('\n');
      }
      const tooLong = words.filter((w) => w.length > size);
      const list = words.filter((w) => w.length <= size).map((w) => ({ w: w, placed: null }));
      const grid = Array.from({ length: size }, () => new Array(size).fill(''));
      const dirSets = dirsName.indexOf('including reverse') === 0
        ? [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]
        : dirsName.indexOf('diagonal') > 0
          ? [[0, 1], [1, 0], [1, 1], [-1, 1]]
          : [[0, 1], [1, 0]];
      const fits = (w, r, c, dr, dc) => {
        const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
        if (er < 0 || er >= size || ec < 0 || ec >= size) return false;
        for (let i = 0; i < w.length; i++) {
          const ch = grid[r + dr * i][c + dc * i];
          if (ch && ch !== w[i]) return false;
        }
        return true;
      };
      const place = (w, r, c, dr, dc) => {
        for (let i = 0; i < w.length; i++) grid[r + dr * i][c + dc * i] = w[i];
      };
      const order = list.slice().sort((a, b) => b.w.length - a.w.length);
      let placedCount = 0;
      order.forEach((item) => {
        for (let attempt = 0; attempt < 250; attempt++) {
          const d = dirSets[Math.floor(rand() * dirSets.length)];
          const r = Math.floor(rand() * size), c = Math.floor(rand() * size);
          if (fits(item.w, r, c, d[0], d[1])) {
            place(item.w, r, c, d[0], d[1]);
            item.placed = { r: r, c: c, dr: d[0], dc: d[1] };
            placedCount++;
            return;
          }
        }
      });
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!grid[r][c]) grid[r][c] = alphabet[Math.floor(rand() * 26)];
      const show = (ch) => (upper ? ch : ch.toLowerCase());
      out.push(head('WORD SEARCH ' + size + ' x ' + size));
      out.push(kv('Words requested', String(words.length)));
      out.push(kv('Words placed', String(placedCount) + ' of ' + list.length));
      if (tooLong.length) out.push(kv('Too long for this grid', tooLong.join(', ') + ' - increase the grid size'));
      out.push(kv('Directions', dirsName));
      out.push('');
      out.push(sub('PUZZLE'));
      out.push('  ' + '+-' + Array.from({ length: size }, () => '--').join('') + '+');
      for (let r = 0; r < size; r++) {
        out.push('  | ' + grid[r].map(show).join(' ') + ' |');
      }
      out.push('  ' + '+-' + Array.from({ length: size }, () => '--').join('') + '+');
      out.push('');
      out.push(sub('WORDS TO FIND'));
      const cols3 = 3;
      for (let i = 0; i < list.length; i += cols3) {
        out.push(('  ' + list.slice(i, i + cols3).map((it) => (upper ? it.w : it.w.toLowerCase()).padEnd(14)).join('')).replace(/\s+$/, ''));
      }
      out.push('');
      out.push(sub('ANSWER KEY'));
      const rowsK = [['Word', 'Start row,col', 'Direction']];
      list.forEach((it) => {
        if (!it.placed) { rowsK.push([it.w, 'not placed', '-']); return; }
        const dirName = it.placed.dr === 0 ? (it.placed.dc === 1 ? 'across' : 'across (reversed)') : it.placed.dc === 0 ? (it.placed.dr === 1 ? 'down' : 'up') : (it.placed.dr === 1 && it.placed.dc === 1 ? 'down-right' : it.placed.dr === 1 ? 'down-left' : it.placed.dr === -1 && it.placed.dc === 1 ? 'up-right' : 'up-left');
        rowsK.push([it.w, (it.placed.r + 1) + ',' + (it.placed.c + 1), dirName]);
      });
      out.push(tab(rowsK, [-16, -15, -18]));
      out.push('');
      out.push(sub('CHECKS'));
      out.push(kv('Grid fill', size * size + ' cells, ' + placedCount + ' words embedded'));
      out.push(kv('Letter reuse', 'Words may share letters; a word is only accepted where the letters already match or the cell is empty'));
      out.push(kv('Overlap conflicts', 'none - placement validates every cell before writing'));
      out.push('');
      out.push(sub('PRINT'));
      out.push(kv('Cell size', '10 mm gives a ' + (size * 10) + ' mm square, fits A4 with a word list'));
      out.push(kv('Line weight', '0.2 mm grid, 0.5 mm outer border, 12 pt letters'));
      out.push(kv('Answer key', 'Print at 55% on a second page, or overlay with a highlighter'));
      out.push(kv('Accessibility', 'Use lowercase and a wider letter spacing for early readers'));
      out.push('');
      out.push('Same seed and word list always produces the same puzzle, so an answer key stays valid between prints.');
      return out.join('\n');
    }
  });

  /* ================================================================
     49. Would You Rather Generator
     ================================================================ */
  const WYR = [
    ['Would you rather always be 10 minutes late or always be 20 minutes early?', 'daily'],
    ['Would you rather have unlimited free travel or unlimited free food?', 'daily'],
    ['Would you rather never use social media again or never watch another film?', 'daily'],
    ['Would you rather have a job you love with low pay or a job you tolerate with high pay?', 'work'],
    ['Would you rather work four long days or five short ones?', 'work'],
    ['Would you rather be the smartest person in the room or the funniest?', 'fun'],
    ['Would you rather only be able to whisper or only be able to shout?', 'fun'],
    ['Would you rather have a rewind button for your life or a pause button?', 'deep'],
    ['Would you rather know how you die or when you die?', 'deep'],
    ['Would you rather live without music or without films?', 'daily'],
    ['Would you rather be able to fly slowly or teleport once a day?', 'fun'],
    ['Would you rather always have to sing instead of speaking or dance instead of walking?', 'fun'],
    ['Would you rather have a house with a view or a house near your friends?', 'daily'],
    ['Would you rather be famous for something you did not do or unknown for something you did?', 'deep'],
    ['Would you rather have unlimited time or unlimited money?', 'deep'],
    ['Would you rather spend a year abroad alone or a month abroad with ten friends?', 'travel'],
    ['Would you rather always have to tell the truth or never be believed?', 'deep'],
    ['Would you rather be able to talk to animals or speak every human language?', 'fun'],
    ['Would you rather have a perfect memory or be able to forget anything on purpose?', 'deep'],
    ['Would you rather eat only your favourite food forever or never eat it again?', 'food'],
    ['Would you rather cook every meal yourself or never cook again?', 'food'],
    ['Would you rather have a pet that lives 50 years or a pet you can talk to for 5?', 'fun'],
    ['Would you rather be a morning person forever or a night owl forever?', 'daily'],
    ['Would you rather have unlimited storage or unlimited battery?', 'tech'],
    ['Would you rather lose all your photos or all your messages?', 'tech'],
    ['Would you rather work remotely forever or go into an office you love?', 'work'],
    ['Would you rather always be 20 minutes from home or 20 minutes from work?', 'daily']
  ];
  add({
    id: 'would-you-rather-generator',
    name: 'Would You Rather Generator',
    group: 'General Tools',
    desc: 'Draw fresh would-you-rather dilemmas by category, with discussion prompts and a voting format for groups.',
    fields: [
      { k: 'cat', l: 'Category', t: 'select', v: 'Any category', opts: ['Any category', 'daily', 'fun', 'deep', 'work', 'food', 'travel', 'tech'], o: ['Any category', 'daily', 'fun', 'deep', 'work', 'food', 'travel', 'tech'] },
      { k: 'count', l: 'How many questions', t: 'number', v: '5' },
      { k: 'tone', l: 'Tone', t: 'select', v: 'Party', opts: ['Party', 'Family', 'Deep talk'], o: ['Party', 'Family', 'Deep talk'] },
      { k: 'custom', l: 'Add your own question', t: 'text', v: 'Would you rather read the book first or watch the film first?' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'wyr-1' }
    ],
    run(v) {
      const cat = uStr(v.cat) || 'Any category';
      const count = intN(v.count, 1, 20, 5);
      const tone = uStr(v.tone) || 'Party';
      const custom = uStr(v.custom);
      const seed = uStr(v.seed) || 'wyr-1';
      const rand = rngOf(seed);
      const pool = WYR.filter((q) => cat === 'Any category' || q[1] === cat);
      const picked = shuffled(pool, rand).slice(0, Math.min(count, pool.length));
      const out = [];
      out.push(head('WOULD YOU RATHER'));
      out.push(kv('Category', cat));
      out.push(kv('Tone', tone));
      out.push(kv('Questions', String(picked.length) + ' of ' + pool.length + ' in this category'));
      out.push('');
      if (custom) {
        out.push(sub('YOUR QUESTION'));
        out.push('  ' + custom);
        const halves = custom.replace(/^would you rather/i, '').split(/\s+or\s+/i);
        if (halves.length === 2) {
          out.push('  Option A: ' + halves[0].trim());
          out.push('  Option B: ' + halves[1].replace(/[?.!]$/, '').trim());
        } else {
          out.push('  Tip: phrase it as "would you rather X or Y" so both options are explicit.');
        }
        out.push('');
      }
      picked.forEach((q, i) => {
        out.push(sub('QUESTION ' + (i + 1)));
        wrapText(q[0], 66).forEach((line) => out.push('  ' + line));
        out.push('  [ ' + q[1] + ' ]');
        out.push('');
      });
      out.push(sub('HOW TO RUN IT'));
      out.push('1. Read the question aloud, then give everyone three seconds to pick a side.');
      out.push('2. Split the room physically: left side A, right side B, then ask two people from each side why.');
      out.push('3. Keep a tally on a whiteboard to show the split, and note which questions split the room most evenly.');
      out.push('4. Save the close calls for the end: they produce the best conversation.');
      out.push('');
      out.push(sub('FOLLOW-UP PROMPTS'));
      if (tone === 'Deep talk') {
        out.push('- "What would change in your week if you chose the other option?"');
        out.push('- "Who in your life would answer differently, and why?"');
      } else if (tone === 'Family') {
        out.push('- "Would your answer have been the same five years ago?"');
        out.push('- "Which answer would your grandparents give?"');
      } else {
        out.push('- "Defend your choice in ten words or fewer."');
        out.push('- "What is the worst argument for the other side?"');
      }
      out.push('- "Would you still choose it if it lasted a year instead of forever?"');
      out.push('');
      out.push(sub('SCORING FORMAT'));
      out.push(kv('Group size', '4-20 works best; above that use a show of hands'));
      out.push(kv('Round length', 'About 2 minutes per question, 3 for deep talk'));
      out.push(kv('Session', nf(picked.length * 2, 0) + ' minutes plus ' + nf(picked.length * 0.5, 0) + ' minutes of follow-up'));
      out.push(kv('Winner format', 'Track how often each person is in the minority; that is the more interesting score'));
      out.push('');
      out.push('Questions are original prompts for discussion, not a survey: there are no right answers, only better arguments.');
      return out.join('\n');
    }
  });

  /* ================================================================
     50. YouTube Comment Picker
     ================================================================ */
  add({
    id: 'youtube-comment-picker',
    name: 'YouTube Comment Picker',
    group: 'General Tools',
    desc: 'Draw winners fairly from a pasted comment list, with duplicate removal, exclusion filters, backups and an auditable record.',
    fields: [
      { k: 'comments', l: 'Paste comments (one per line, or name: comment)', t: 'textarea', v: '@ravi.k: this trick saved my render time\n@meera_designs: finally someone explains it properly\n@arjun: count me in!\n@priya.makes: the b-roll tip was gold\n@theo.builds: count me in!\n@nina.codes: tried it, works\n@sam_edits: giveaway entry\n@lucas.frames: great pacing' },
      { k: 'winners', l: 'Number of winners', t: 'number', v: '3' },
      { k: 'backup', l: 'Backup winners', t: 'number', v: '2' },
      { k: 'dedupe', l: 'Remove duplicate entries', t: 'select', v: 'Yes', opts: ['Yes', 'No'], o: ['Yes', 'No'] },
      { k: 'seed', l: 'Draw seed (publish this)', t: 'text', v: 'giveaway-2027-01' }
    ],
    run(v) {
      const lines = linesList(v.comments).map((l) => l.trim()).filter(Boolean);
      const want = intN(v.winners, 1, 50, 3);
      const backups = intN(v.backup, 0, 50, 2);
      const dedupe = uStr(v.dedupe) !== 'No';
      const seed = uStr(v.seed) || 'giveaway-2027-01';
      const out = [];
      if (!lines.length) {
        out.push(head('COMMENT PICKER'));
        out.push('No comments pasted. Copy the comment text into the box - one comment per line - then draw.');
        out.push('');
        out.push('The draw is local and deterministic: the same seed and the same list always produce the same winners.');
        return out.join('\n');
      }
      const entries = lines.map((line) => {
        const m = line.match(/^(@?[^:]{1,40}):\s*(.*)$/);
        return m ? { user: m[1].trim(), text: m[2].trim(), raw: line } : { user: '', text: line, raw: line };
      });
      const seen = {};
      const dupes = [];
      let pool = entries;
      if (dedupe) {
        pool = entries.filter((e) => {
          const key = (e.user || e.text).toLowerCase();
          if (seen[key]) { dupes.push(e.user || e.text); return false; }
          seen[key] = true;
          return true;
        });
      }
      const rand = rngOf(seed + '|' + pool.length);
      const order = shuffled(pool.map((e, i) => i), rand).map((i) => pool[i]);
      const winners = order.slice(0, Math.min(want, order.length));
      const reserves = order.slice(want, want + backups);
      out.push(head('COMMENT DRAW'));
      out.push(kv('Comments pasted', String(entries.length)));
      out.push(kv('Duplicates removed', dedupe ? String(dupes.length) + (dupes.length ? ' (' + dupes.slice(0, 3).join(', ') + ')' : '') : 'not removed'));
      out.push(kv('Eligible entries', String(pool.length)));
      out.push(kv('Winners requested', String(want)));
      out.push(kv('Seed', seed));
      out.push(kv('Draw fairness', 'Fisher-Yates shuffle seeded from the published seed; every entry has an equal 1 in ' + pool.length + ' chance'));
      out.push('');
      if (pool.length === 0) {
        out.push('Nothing left to draw from after de-duplication.');
        return out.join('\n');
      }
      out.push(sub('WINNERS'));
      winners.forEach((w, i) => {
        out.push('  ' + (i + 1) + '. ' + (w.user || 'anonymous') + (w.user ? ' - "' + (w.text.length > 50 ? w.text.slice(0, 47) + '...' : w.text) + '"' : ''));
      });
      out.push('');
      if (reserves.length) {
        out.push(sub('BACKUPS (in order)'));
        reserves.forEach((w, i) => out.push('  ' + (i + 1) + '. ' + (w.user || 'anonymous')));
        out.push('');
      }
      out.push(sub('AUDIT TRAIL'));
      const digest = strSeed(seed + '|' + pool.map((p) => p.user + p.text).join('|')).toString(16);
      out.push(kv('Seed', seed));
      out.push(kv('Pool fingerprint', digest + ' (FNV-1a of the entry list)'));
      out.push(kv('Entry count at draw', String(pool.length)));
      out.push(kv('Publish', 'Post the seed, the entry count and the fingerprint with the result so the draw can be re-run'));
      out.push(kv('Re-run check', 'Same seed + same list = same winners; changing even one comment changes the order'));
      out.push('');
      out.push(sub('RULES THAT STAND UP'));
      out.push('1. State the entry rules before the draw: deadline, one entry per person, what counts as a valid comment.');
      out.push('2. Exclude comments that do not answer the prompt; do that before drawing, not after seeing the result.');
      out.push('3. Give winners a reply deadline (48-72 hours) and move to backups after it passes.');
      out.push('4. Do not filter by follower, avatar or sentiment unless that was published in the rules.');
      out.push('5. Check local rules on giveaways: many places require a skill element or a no-purchase-necessary statement.');
      out.push('');
      out.push('This draws from the list you paste; it does not fetch comments from YouTube. Paste the full exported comment list first so the pool is honest.');
      return out.join('\n');
    }
  });

  /* ================================================================
     51. YouTube Earnings Estimator
     ================================================================ */
  add({
    id: 'youtube-earnings-estimator',
    name: 'YouTube Earnings Estimator',
    group: 'General Tools',
    desc: 'Project channel revenue from daily views, CPM or RPM assumptions, with a range and the difference between the two models.',
    fields: [
      { k: 'views', l: 'Views per day', t: 'number', v: '22000' },
      { k: 'mode', l: 'Assumption basis', t: 'select', v: 'RPM (already net of the platform cut)', opts: ['CPM (advertiser price)', 'RPM (already net of the platform cut)'], o: ['CPM (advertiser price)', 'RPM (already net of the platform cut)'] },
      { k: 'value', l: 'CPM or RPM ($ per 1,000 views)', t: 'number', v: '5' },
      { k: 'monetised', l: 'Share of views that are monetised (%)', t: 'number', v: '55' },
      { k: 'shorts', l: 'Shorts share of views (%)', t: 'number', v: '20' },
      { k: 'shortsRpm', l: 'Shorts RPM ($ per 1,000)', t: 'number', v: '0.08' },
      { k: 'other', l: 'Memberships, merch, affiliates ($ per month)', t: 'number', v: '250' }
    ],
    run(v) {
      const views = clampN(v.views, 0, 1e9, 22000);
      const mode = uStr(v.mode) || 'RPM (already net of the platform cut)';
      const value = clampN(v.value, 0, 200, 5);
      const monetised = clampN(v.monetised, 0, 100, 55) / 100;
      const shortsP = clampN(v.shorts, 0, 100, 20) / 100;
      const shortsRpm = clampN(v.shortsRpm, 0, 20, 0.08);
      const other = clampN(v.other, 0, 1e6, 250);
      const longViews = views * (1 - shortsP);
      const shortsViews = views * shortsP;
      const effRpm = mode.indexOf('CPM') === 0 ? value * 0.55 : value;
      const longRev = longViews / 1000 * effRpm * monetised;
      const shortsRev = shortsViews / 1000 * shortsRpm;
      const daily = longRev + shortsRev;
      const monthly = daily * 30 + other;
      const out = [];
      out.push(head('YOUTUBE REVENUE PROJECTION'));
      out.push(kv('Views per day', grp(views, 0) + '  (long-form ' + grp(longViews, 0) + ', Shorts ' + grp(shortsViews, 0) + ')'));
      out.push(kv('Basis', mode));
      out.push(kv('Rate used', '$' + nf(value, 2) + ' per 1,000 views' + (mode.indexOf('CPM') === 0 ? ' -> effective RPM $' + nf(effRpm, 2) + ' after the 45% platform share' : ' (already your share)')));
      out.push(kv('Monetised share of long-form views', nf(monetised * 100, 0) + '% (ad blockers, Premium, unsold inventory)'));
      out.push('');
      out.push(sub('DAILY AND PERIOD TOTALS'));
      out.push(kv('Long-form ad revenue', money(longRev, '$', 2) + ' per day'));
      out.push(kv('Shorts revenue', money(shortsRev, '$', 2) + ' per day'));
      out.push(kv('Daily total', money(daily, '$', 2)));
      out.push(kv('30-day month', money(daily * 30, '$', 2) + ' from ads'));
      out.push(kv('Annual', money(daily * 365, '$', 0)));
      out.push(kv('With other income', money(monthly, '$', 2) + ' per month, ' + money(monthly * 12, '$', 0) + ' per year'));
      out.push(kv('Per 1,000 views overall', money(safeDiv(daily, views, 0) * 1000, '$', 3)));
      out.push('');
      out.push(sub('RANGE (typical RPM spread)'));
      const lo = longViews / 1000 * effRpm * 0.6 * monetised + shortsRev * 0.6;
      const hi = longViews / 1000 * effRpm * 1.6 * monetised + shortsRev * 1.6;
      out.push(kv('Low estimate', money(lo * 30 + other, '$', 2) + ' per month'));
      out.push(kv('Mid estimate', money(monthly, '$', 2) + ' per month'));
      out.push(kv('High estimate', money(hi * 30 + other, '$', 2) + ' per month'));
      out.push(kv('Spread', nf(safeDiv(hi, Math.max(0.01, lo), 1), 1) + 'x between low and high - seasonality and ad demand explain most of it'));
      out.push('');
      out.push(sub('BEFORE TAXES AND COSTS'));
      out.push(kv('Tax set-aside (25%)', money(monthly * 0.25, '$', 2)));
      out.push(kv('Production costs', 'Editor, music licences, stock footage, thumbnails - subtract whatever you actually pay'));
      out.push(kv('Effective take-home', money(monthly * 0.75, '$', 2) + ' if you pay 25% tax and no other costs'));
      out.push('');
      out.push(sub('MILESTONES'));
      [1000, 4000, 10000, 100000, 1000000].forEach((target) => {
        out.push(kv(grp(target, 0) + ' views/day', money(target / 1000 * effRpm * monetised * (1 - shortsP) * 30, '$', 2) + ' per month from long-form ads'));
      });
      out.push('');
      out.push(sub('HOW THE NUMBERS MOVE'));
      out.push('- CPM is what advertisers pay; RPM is what you keep after the platform share and is the number to model with.');
      out.push('- January is the strongest ad month; July and August are the weakest, often 30-40% lower.');
      out.push('- Premium views pay from the subscription pool, which is steadier than ad CPM.');
      out.push('- Shorts pay a fraction of long-form: a Shorts view is worth roughly 1/50th of an ad-supported long-form view.');
      out.push('');
      out.push('Planning model only. Actual RPM depends on audience country, topic, season, format and advertiser demand; YouTube reports the real figure in Studio.');
      return out.join('\n');
    }
  });

  /* ================================================================
     52. YouTube Shorts Monetization Calculator
     ================================================================ */
  add({
    id: 'youtube-shorts-monetization-calculator',
    name: 'YouTube Shorts Monetization Calculator',
    group: 'General Tools',
    desc: 'Estimate Shorts revenue from monthly views and a niche RPM range, then compare it with the same views on long-form video.',
    fields: [
      { k: 'views', l: 'Monthly Shorts views', t: 'number', v: '2500000' },
      { k: 'niche', l: 'Niche', t: 'select', v: 'Education', opts: ['Education', 'Tech', 'Finance', 'Beauty', 'Comedy', 'Gaming', 'Food', 'Music', 'General'], o: ['Education', 'Tech', 'Finance', 'Beauty', 'Comedy', 'Gaming', 'Food', 'Music', 'General'] },
      { k: 'rpmLow', l: 'RPM low ($ per 1,000)', t: 'number', v: '0.04' },
      { k: 'rpmHigh', l: 'RPM high ($ per 1,000)', t: 'number', v: '0.14' },
      { k: 'longRpm', l: 'Long-form RPM for comparison ($)', t: 'number', v: '4.5' },
      { k: 'shorts', l: 'Shorts posted per month', t: 'number', v: '30' }
    ],
    run(v) {
      const views = clampN(v.views, 0, 1e10, 2500000);
      const niche = uStr(v.niche) || 'Education';
      const lo = clampN(v.rpmLow, 0, 20, 0.04);
      const hi = clampN(v.rpmHigh, 0, 20, 0.14);
      const longRpm = clampN(v.longRpm, 0, 100, 4.5);
      const posts = clampN(v.shorts, 0, 400, 30);
      const lowR = Math.min(lo, hi), highR = Math.max(lo, hi);
      const midR = (lowR + highR) / 2;
      const revLow = views / 1000 * lowR, revMid = views / 1000 * midR, revHigh = views / 1000 * highR;
      const perPost = views / Math.max(1, posts);
      const longsEquivalent = views / 1000 * longRpm;
      const out = [];
      out.push(head('SHORTS REVENUE ESTIMATE'));
      out.push(kv('Monthly Shorts views', grp(views, 0)));
      out.push(kv('Uploads', nf(posts, 0) + ' per month, ' + grp(perPost, 0) + ' views per Short'));
      out.push(kv('Niche', niche));
      out.push(kv('RPM range used', '$' + nf(lowR, 3) + ' - $' + nf(highR, 3) + ' per 1,000 views'));
      out.push('');
      out.push(sub('MONTHLY REVENUE'));
      out.push(kv('Low', money(revLow, '$', 2)));
      out.push(kv('Expected', money(revMid, '$', 2)));
      out.push(kv('High', money(revHigh, '$', 2)));
      out.push(kv('Per Short', money(revMid / Math.max(1, posts), '$', 2)));
      out.push(kv('Annualised (expected)', money(revMid * 12, '$', 0)));
      out.push(kv('Effective per 1,000 views', '$' + nf(midR, 3)));
      out.push('');
      out.push(sub('SHORTS VS LONG-FORM'));
      out.push(kv('Same views on long-form', money(longsEquivalent, '$', 2) + ' at $' + nf(longRpm, 2) + ' RPM'));
      out.push(kv('Shorts are worth', nf(safeDiv(midR, Math.max(0.001, longRpm)) * 100, 1) + '% of a long-form view'));
      out.push(kv('Views needed to match', grp(safeDiv(longsEquivalent, Math.max(0.0001, midR), 0) * 1000, 0) + ' Shorts views for the same money'));
      out.push(kv('What Shorts do better', 'Reach new viewers and feed the subscriber funnel: track subs gained per 1,000 Shorts views'));
      out.push('');
      out.push(sub('NICHE RPM REFERENCE (Shorts)'));
      const ref = { Education: [0.05, 0.16], Tech: [0.05, 0.18], Finance: [0.07, 0.25], Beauty: [0.04, 0.12], Comedy: [0.02, 0.07], Gaming: [0.03, 0.09], Food: [0.03, 0.10], Music: [0.01, 0.05], General: [0.03, 0.10] };
      Object.keys(ref).forEach((k) => {
        out.push(kv(k, '$' + nf(ref[k][0], 2) + ' - $' + nf(ref[k][1], 2) + '  ' + bar(clamp(ref[k][1] / 0.25, 0, 1), 14) + (k === niche ? '  <- you' : '')));
      });
      out.push('');
      out.push(sub('WHAT CHANGES THE NUMBER'));
      out.push('- Audience country dominates: US, UK, Canada and Australia views pay several times more than most others.');
      out.push('- Music-heavy Shorts are often claimed, which removes ad revenue from those views.');
      out.push('- Views counted for revenue are "engaged views" in the Shorts feed, not the public view counter.');
      out.push('- Shorts that send viewers to long-form videos earn far more overall than their own ad share.');
      out.push('');
      out.push(sub('REACH REALITY CHECK'));
      out.push(kv('Views per subscriber needed', 'a Short reaching ' + nf(Math.max(1, perPost / 1000), 1) + 'K views per upload is a strong feed pick-up'));
      out.push(kv('Monthly watch hours', nf(views * 12 / 3600, 0) + ' h if each Short averages 12 s - Shorts watch time does not count toward the 4,000-hour threshold'));
      out.push(kv('Subscriber target', '500 subscribers and 3 million Shorts views in 90 days is the Shorts route to monetisation'));
      out.push('');
      out.push('Illustrative model: Shorts RPM varies widely by country, season and topic, and YouTube pays from a shared pool rather than per-view ads.');
      return out.join('\n');
    }
  });

  /* ================================================================
     53. YouTube Thumbnail Downloader
     ================================================================ */
  add({
    id: 'youtube-thumbnail-downloader',
    name: 'YouTube Thumbnail Downloader',
    group: 'General Tools',
    desc: 'Build every thumbnail URL for a video ID or link, with pixel sizes, file-size guidance and a fallback order.',
    fields: [
      { k: 'input', l: 'Video URL or ID', t: 'text', v: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
      { k: 'goal', l: 'What you need it for', t: 'select', v: 'Archive the best quality', opts: ['Archive the best quality', 'Social post preview', 'Print reference'], o: ['Archive the best quality', 'Social post preview', 'Print reference'] }
    ],
    run(v) {
      const raw = uStr(v.input);
      let id = '';
      const patterns = [/[?&]v=([A-Za-z0-9_-]{11})/, /youtu\.be\/([A-Za-z0-9_-]{11})/, /\/shorts\/([A-Za-z0-9_-]{11})/, /\/embed\/([A-Za-z0-9_-]{11})/, /^([A-Za-z0-9_-]{11})$/];
      for (const p of patterns) {
        const m = raw.match(p);
        if (m) { id = m[1]; break; }
      }
      const goal = uStr(v.goal) || 'Archive the best quality';
      const out = [];
      out.push(head('THUMBNAIL URLS'));
      if (!id) {
        out.push(kv('Input', raw || '(empty)'));
        out.push('');
        out.push('No 11-character video ID found. Accepted inputs:');
        out.push('  https://www.youtube.com/watch?v=VIDEOID');
        out.push('  https://youtu.be/VIDEOID');
        out.push('  https://www.youtube.com/shorts/VIDEOID');
        out.push('  VIDEOID on its own');
        return out.join('\n');
      }
      out.push(kv('Video ID', id));
      out.push(kv('Canonical link', 'https://www.youtube.com/watch?v=' + id));
      out.push(kv('Shorts link', 'https://www.youtube.com/shorts/' + id));
      out.push('');
      out.push(sub('SIZES TO TRY'));
      const variants = [
        ['maxresdefault', 1280, 720, 'Full HD, only if the uploader provided one'],
        ['sddefault', 640, 480, '4:3 version, always generated'],
        ['hqdefault', 480, 360, 'Always available, 4:3 with black bars'],
        ['mqdefault', 320, 180, '16:9, used in search results'],
        ['default', 120, 90, 'Tiny list thumbnail'],
        ['hq720', 1280, 720, 'HD, served when available']
      ];
      const rows = [['Name', 'Pixels', 'Notes']];
      variants.forEach((x) => rows.push([x[0] + '.jpg', x[1] + ' x ' + x[2], x[3]]));
      out.push(tab(rows, [-18, 12, -44]));
      out.push('');
      out.push(sub('DIRECT URLS'));
      variants.forEach((x) => {
        out.push('  https://i.ytimg.com/vi/' + id + '/' + x[0] + '.jpg');
      });
      out.push('');
      out.push(sub('WEBP VARIANTS'));
      out.push('  https://i.ytimg.com/vi_webp/' + id + '/maxresdefault.webp');
      out.push('  https://i.ytimg.com/vi_webp/' + id + '/hqdefault.webp');
      out.push('');
      out.push(sub('SAVE ORDER'));
      out.push('1. Try maxresdefault first: many older uploads never had one, and the URL returns a 404.');
      out.push('2. Fall back to hq720, then sddefault, then hqdefault.');
      out.push('3. hqdefault is always present but pads a 4:3 frame with black bars - crop to 16:9 afterwards.');
      out.push('4. For a clean 16:9 crop of a low-resolution original, scale hqdefault to 1280 x 720 and accept the softness.');
      out.push('');
      const best = goal.indexOf('Print') === 0 ? 'maxresdefault (1280 x 720 = 4.3 x 2.4 in at 300 dpi)' : goal.indexOf('Social') === 0 ? 'maxresdefault, downscaled to 1200 x 675 for link previews' : 'maxresdefault, keep the original file untouched';
      out.push(sub('BEST CHOICE'));
      out.push(kv('For ' + goal.toLowerCase(), best));
      out.push(kv('File size guide', 'maxresdefault is usually 60-200 KB; hqdefault around 15-40 KB'));
      out.push(kv('Format', 'JPG, sRGB, no alpha - do not re-save a downloaded thumbnail as PNG and back'));
      out.push('');
      out.push(sub('RIGHTS AND LIMITS'));
      out.push('- Thumbnails are the uploader\'s copyrighted image; ask before reusing them in your own content.');
      out.push('- Educational commentary, criticism and review can be fair use in some jurisdictions, but that is a legal question, not a technical one.');
      out.push('- Downloading a thumbnail does not give you the video rights, and re-uploading a full video is a copyright strike risk.');
      out.push('');
      out.push('These URLs are constructed locally; whether a given size exists depends on the uploader\'s original image. A 404 on one size is normal.');
      return out.join('\n');
    }
  });

  /* ================================================================
     54. YouTube Watch Time Calculator
     ================================================================ */
  add({
    id: 'youtube-watch-time-calculator',
    name: 'YouTube Watch Time Calculator',
    group: 'General Tools',
    desc: 'Add up video durations into watch hours, check progress toward the 4,000-hour threshold and plan a viewing or study schedule.',
    fields: [
      { k: 'list', l: 'Durations (mm:ss or hh:mm:ss per line)', t: 'textarea', v: '12:30\n08:45\n22:10\n1:05:00\n15:00\n33:20' },
      { k: 'completion', l: 'Average completion rate (%)', t: 'number', v: '70' },
      { k: 'daily', l: 'Planned viewing per day (minutes)', t: 'number', v: '60' },
      { k: 'count', l: 'Number of uploads (optional, multiplied)', t: 'number', v: '1' }
    ],
    run(v) {
      const raw = linesList(v.list).map((l) => l.trim()).filter(Boolean);
      const parse = (s) => {
        const m = String(s).match(/^(?:(\d+):)?(\d{1,3}):(\d{2})$/);
        if (m) return Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
        const sec = parseFloat(s);
        return Number.isFinite(sec) ? sec : null;
      };
      const durations = raw.map(parse).filter((x) => x !== null && x > 0);
      const completion = clampN(v.completion, 1, 100, 70) / 100;
      const daily = clampN(v.daily, 1, 1440, 60);
      const count = intN(v.count, 1, 100000, 1);
      const out = [];
      if (!durations.length) {
        out.push(head('WATCH TIME'));
        out.push('No durations read. Use mm:ss or hh:mm:ss, one per line.');
        out.push('Example: 12:30 or 1:05:00');
        return out.join('\n');
      }
      const totalSec = durations.reduce((a, b) => a + b, 0) * count;
      const hours = totalSec / 3600;
      const watched = hours * completion;
      const threshold = 4000;
      const daysNeeded = watched > 0 ? threshold / (watched / durations.length * 1) : 0;
      const out2 = [];
      out2.push(head('WATCH TIME TOTALS'));
      out2.push(kv('Items', String(durations.length) + (count > 1 ? ' x ' + count + ' = ' + durations.length * count + ' total' : '')));
      out2.push(kv('Total runtime', hhmm(totalSec / 60)));
      out2.push(kv('In hours', nf(hours, 2) + ' h  =  ' + nf(hours * 60, 0) + ' min  =  ' + grp(totalSec, 0) + ' s'));
      out2.push(kv('Average length', hhmm(totalSec / Math.max(1, durations.length * count) / 60)));
      out2.push(kv('Longest / shortest', hhmm(Math.max.apply(null, durations) / 60) + ' / ' + hhmm(Math.min.apply(null, durations) / 60)));
      out2.push('');
      out2.push(sub('AS WATCHED TIME'));
      out2.push(kv('At ' + pct(completion, 0) + ' completion', nf(watched, 2) + ' hours actually watched'));
      out2.push(kv('Progress to 4,000 h', pct(clamp(watched / threshold, 0, 2), 1) + '  ' + bar(watched / threshold, 24)));
      out2.push(kv('Hours still needed', nf(Math.max(0, threshold - watched), 1)));
      out2.push(kv('Playlists like this one', Math.ceil(Math.max(0, threshold - watched) / Math.max(0.01, watched)) + ' more at this completion rate'));
      out2.push(kv('Days at ' + nf(daily, 0) + ' min/day', nf(hours * 60 / daily, 1) + ' days to watch it all once'));
      out2.push('');
      out2.push(sub('ITEM BREAKDOWN'));
      const rows = [['#', 'Length', 'Cumulative', 'Watched at ' + pct(completion, 0)]];
      let cum = 0;
      durations.forEach((d, i) => {
        if (i >= 15) return;
        cum += d * count;
        rows.push([String(i + 1), hhmm(d / 60), hhmm(cum / 60), hhmm(d * count * completion / 60)]);
      });
      out2.push(tab(rows, [4, 10, 12, 15]));
      if (durations.length > 15) out2.push('  ...' + (durations.length - 15) + ' more items');
      out2.push('');
      out2.push(sub('PLANNING A SCHEDULE'));
      const perDay = daily / 60;
      out2.push(kv('Hours per day', nf(perDay, 2)));
      out2.push(kv('Days to reach 4,000 h', nf(threshold / Math.max(0.01, perDay * completion), 0)));
      out2.push(kv('Weeks at that pace', nf(threshold / Math.max(0.01, perDay * completion) / 7, 1)));
      out2.push(kv('Daily playlist size', hhmm(daily)));
      out2.push('');
      out2.push(sub('REMINDERS'));
      out2.push('- Planned viewing hours are not qualifying channel watch hours: only public watch time on your own videos counts.');
      out2.push('- Shorts watch time does not count toward the 4,000-hour threshold.');
      out2.push('- Deleted or private videos lose their watch hours from the qualifying total.');
      out2.push('- 4,000 hours must fall inside a rolling 12 months, alongside 1,000 subscribers.');
      out2.push('');
      out2.push('Total: ' + nf(hours, 2) + ' hours of runtime across ' + (durations.length * count) + ' item(s).');
      return out2.join('\n');
    }
  });

  /* ================================================================
     55. Add Border to Image
     ================================================================ */
  const pxmm = (px, dpi) => nf(px / dpi * 25.4, 1);
  add({
    id: 'add-border-to-image',
    name: 'Add Border to Image',
    group: 'Image Tools',
    desc: 'Plan a solid, per-side, gradient or Polaroid border: final dimensions, added pixels, print size and the exact ImageMagick command.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: '1920' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '1080' },
      { k: 'style', l: 'Border style', t: 'select', v: 'Solid even border', opts: ['Solid even border', 'Per-side border', 'Polaroid frame', 'Gradient border'], o: ['Solid even border', 'Per-side border', 'Polaroid frame', 'Gradient border'] },
      { k: 'top', l: 'Top border (px)', t: 'number', v: '40' },
      { k: 'right', l: 'Right border (px)', t: 'number', v: '40' },
      { k: 'bottom', l: 'Bottom border (px)', t: 'number', v: '120' },
      { k: 'left', l: 'Left border (px)', t: 'number', v: '40' },
      { k: 'color', l: 'Border colour (hex)', t: 'text', v: '#f4f1ea' },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '300' }
    ],
    run(v) {
      const w = intN(v.w, 16, 20000, 1920), h = intN(v.h, 16, 20000, 1080);
      const style = uStr(v.style) || 'Solid even border';
      const t = intN(v.top, 0, 2000, 40), r = intN(v.right, 0, 2000, 40), b = intN(v.bottom, 0, 2000, 120), l = intN(v.left, 0, 2000, 40);
      const rgb = hex2rgb(v.color) || [244, 241, 234];
      const hex = rgb2hex(rgb[0], rgb[1], rgb[2]);
      const dpi = clampN(v.dpi, 72, 1200, 300);
      let bt = t, br = r, bb = b, bl = l;
      if (style === 'Solid even border') { const e = Math.round((t + r + b + l) / 4); bt = br = bb = bl = e; }
      if (style === 'Polaroid frame') { const e = Math.round((t + r + l) / 3); bt = br = bl = e; bb = Math.max(e, b); }
      const nw = w + bl + br, nh = h + bt + bb;
      const addedPx = nw * nh - w * h;
      const avgBorder = (bt + br + bb + bl) / 4;
      const frac = safeDiv(avgBorder, Math.min(w, h), 0);
      const out = [];
      out.push(head('BORDER PLAN'));
      out.push(kv('Source', w + ' x ' + h + ' px  (' + pxmm(w, dpi) + ' x ' + pxmm(h, dpi) + ' mm at ' + nf(dpi, 0) + ' dpi)'));
      out.push(kv('Style', style));
      out.push(kv('Border pixels', 'top ' + bt + ', right ' + br + ', bottom ' + bb + ', left ' + bl));
      out.push(kv('Average border vs short side', nf(frac * 100, 2) + '%  ' + (frac > 0.12 ? '(heavy - classic gallery mat territory)' : frac > 0.04 ? '(framed print look)' : '(thin accent)')));
      out.push(kv('Final size', nw + ' x ' + nh + ' px'));
      out.push(kv('Final print size', pxmm(nw, dpi) + ' x ' + pxmm(nh, dpi) + ' mm  (' + nf(nw / dpi, 2) + ' x ' + nf(nh / dpi, 2) + ' in)'));
      out.push(kv('Aspect ratio', nw + ':' + nh + '  (' + nf(nw / nh, 3) + ') was ' + nf(w / h, 3)));
      out.push(kv('Pixels added', grp(addedPx, 0) + ' (' + pct(safeDiv(addedPx, w * h, 0), 1) + ' more data to encode)'));
      out.push(kv('Border colour', hex.toUpperCase() + '  rgb(' + rgb[0] + ', ' + rgb[1] + ', ' + rgb[2] + ')'));
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      if (style === 'Solid even border') {
        out.push('  magick in.png -bordercolor "' + hex + '" -border ' + bt + ' out.png');
      } else if (style === 'Polaroid frame') {
        out.push('  magick in.png -bordercolor "' + hex + '" -border ' + bt + ' \\');
        out.push('    -background "' + hex + '" -gravity south -splice 0x' + Math.max(0, bb - bt) + ' out.png');
      } else if (style === 'Gradient border') {
        out.push('  magick in.png -bordercolor "' + hex + '" -border ' + bt + ' \\');
        out.push('    ( -size ' + nw + 'x' + nh + ' gradient:"' + hex + '-"#000000' + '" ) \\');
        out.push('    -compose multiply -composite out.png');
      } else {
        out.push('  magick in.png -background "' + hex + '" -gravity center -extent ' + nw + 'x' + nh + ' out.png');
        out.push('  # per-side control: pad with a transparent canvas of the exact offsets first');
        out.push('  magick in.png -bordercolor "' + hex + '" -border ' + bl + 'x' + bt + ' -gravity center -extent ' + nw + 'x' + nh + ' out.png');
      }
      out.push('  # batch the whole folder');
      out.push('  magick mogrify -path out/ -bordercolor "' + hex + '" -border ' + bt + ' *.jpg');
      out.push('');
      out.push(sub('CSS EQUIVALENT'));
      out.push('  img { border: ' + bt + 'px solid ' + hex + '; box-sizing: content-box; }');
      if (bt !== bb) out.push('  img { border-width: ' + bt + 'px ' + br + 'px ' + bb + 'px ' + bl + 'px; }');
      out.push('');
      out.push(sub('NOTE'));
      out.push('- Border colour contrast against the image: ' + nf(contrast(lum(rgb[0], rgb[1], rgb[2]), 0.05), 2) + ':1 against near-black, ' + nf(contrast(lum(rgb[0], rgb[1], rgb[2]), 0.95), 2) + ':1 against near-white.');
      out.push('- For print, keep the total border above 3% of the short side or it disappears at A4.');
      out.push('- JPEG at quality 92 for a photographic border; PNG if the border must be one exact colour (JPEG shifts flat colours slightly).');
      out.push('- A Polaroid frame wants the bottom band about three times the side band for the caption area.');
      return out.join('\n');
    }
  });

  /* ================================================================
     56. Add Drop Shadow to Image
     ================================================================ */
  add({
    id: 'add-drop-shadow-to-image',
    name: 'Add Drop Shadow to Image',
    group: 'Image Tools',
    desc: 'Turn angle, distance, blur, spread and opacity into pixel offsets, a padded canvas and the ImageMagick/CSS that draws it.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: '1200' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '800' },
      { k: 'angle', l: 'Light angle (degrees, 90 = from above)', t: 'number', v: '120' },
      { k: 'dist', l: 'Distance (px)', t: 'number', v: '18' },
      { k: 'blur', l: 'Blur radius (px)', t: 'number', v: '16' },
      { k: 'spread', l: 'Spread (px)', t: 'number', v: '0' },
      { k: 'opacity', l: 'Shadow opacity (%)', t: 'number', v: '35' },
      { k: 'bg', l: 'Canvas background (hex or none)', t: 'text', v: '#ffffff' }
    ],
    run(v) {
      const w = intN(v.w, 8, 20000, 1200), h = intN(v.h, 8, 20000, 800);
      const angle = clampN(v.angle, 0, 360, 120);
      const dist = clampN(v.dist, 0, 200, 18);
      const blur = clampN(v.blur, 0, 200, 16);
      const spread = clampN(v.spread, 0, 100, 0);
      const op = clampN(v.opacity, 1, 100, 35) / 100;
      const bgRaw = uStr(v.bg) || '#ffffff';
      const bg = bgRaw.toLowerCase() === 'none' ? 'none' : (hex2rgb(bgRaw) ? rgb2hex.apply(null, hex2rgb(bgRaw)) : '#ffffff');
      const dx = Math.round(Math.cos(angle * D2R) * dist);
      const dy = Math.round(-Math.sin(angle * D2R) * dist);
      const extent = Math.ceil(blur * 2 + spread + Math.abs(dx) + Math.abs(dy));
      const padL = Math.max(0, extent - Math.min(0, dx)), padR = Math.max(0, extent + Math.max(0, dx));
      const padT = Math.max(0, extent - Math.min(0, dy)), padB = Math.max(0, extent + Math.max(0, dy));
      const nw = w + padL + padR, nh = h + padT + padB;
      const out = [];
      out.push(head('DROP SHADOW PLAN'));
      out.push(kv('Image', w + ' x ' + h + ' px'));
      out.push(kv('Light angle', nf(angle, 0) + ' deg (0 = right, 90 = above)'));
      out.push(kv('Offset', 'x ' + (dx >= 0 ? '+' : '') + dx + ' px, y ' + (dy >= 0 ? '+' : '') + dy + ' px'));
      out.push(kv('Blur / spread', blur + ' px / ' + spread + ' px'));
      out.push(kv('Opacity', nf(op * 100, 0) + '%'));
      out.push(kv('Padding needed', 'left ' + padL + ', right ' + padR + ', top ' + padT + ', bottom ' + padB + ' px'));
      out.push(kv('New canvas', nw + ' x ' + nh + ' px  (' + pct(safeDiv(nw * nh - w * h, w * h), 1) + ' larger)'));
      out.push(kv('Shadow peak darkness', nf(op * 100, 0) + '% black over the background -> contrast against the image edge ' + nf(contrast(lum(255 * (1 - op), 255 * (1 - op), 255 * (1 - op)), 1), 2) + ':1'));
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      const bgOpt = bg === 'none' ? 'none' : bg;
      out.push('  # subject-shaped shadow that follows the alpha channel');
      out.push('  magick in.png \\( +clone -background black -shadow ' + Math.round(op * 100) + 'x' + blur + '+' + dx + '+' + dy + ' \\) \\');
      out.push('    +swap -background ' + bgOpt + ' -layers merge +repage out.png');
      if (spread > 0) {
        out.push('  # spread widens the shadow silhouette before blurring');
        out.push('  magick in.png \\( +clone -alpha extract -morphology Dilate Disk:' + Math.max(1, Math.round(spread / 2)) + ' \\) \\');
        out.push('    -alpha off -compose CopyOpacity -composite -blur 0x' + blur + ' out-shadow.png');
      }
      out.push('  # rectangular shadow for a photo without transparency');
      out.push('  magick in.png -bordercolor none -border ' + Math.max(padL, padT) + ' \\( +clone -background black -shadow ' + Math.round(op * 100) + 'x' + blur + '+' + dx + '+' + dy + ' \\) +swap -background ' + bgOpt + ' -layers merge +repage out.png');
      out.push('  # batch');
      out.push('  for f in *.png; do magick "$f" \\( +clone -background black -shadow ' + Math.round(op * 100) + 'x' + blur + '+' + dx + '+' + dy + ' \\) +swap -background ' + bgOpt + ' -layers merge +repage "out/$f"; done');
      out.push('');
      out.push(sub('CSS EQUIVALENT'));
      out.push('  filter: drop-shadow(' + dx + 'px ' + dy + 'px ' + Math.round(blur / 2) + 'px rgba(0,0,0,' + nf(op, 2) + '));');
      out.push('  /* box-shadow follows the box, drop-shadow follows the alpha silhouette */');
      out.push('  box-shadow: ' + dx + 'px ' + dy + 'px ' + Math.round(blur / 2) + 'px ' + spread + 'px rgba(0,0,0,' + nf(op, 2) + ');');
      out.push('');
      out.push(sub('DESIGN NOTES'));
      out.push('- Shadows read as light from the upper left when x is positive and y is positive; keep that convention across a UI.');
      out.push('- Blur radius should grow with the element: ' + nf(blur / Math.max(1, Math.min(w, h)) * 100, 1) + '% of the short side here is ' + (blur / Math.min(w, h) < 0.01 ? 'subtle' : blur / Math.min(w, h) < 0.03 ? 'soft and modern' : 'dramatic, poster-like') + '.');
      out.push('- Cut shadow opacity roughly in half when the background is dark; 35% black on white equals about 70% on charcoal.');
      out.push('- A transparent PNG needs the alpha-based command above; a JPEG has no alpha, so the rectangular version is the honest one.');
      out.push('- On export, keep the shadow inside the canvas: ' + nw + ' x ' + nh + ' px leaves room for blur ' + blur + ' and offset.');
      return out.join('\n');
    }
  });

  /* ================================================================
     57. Add Line to Image
     ================================================================ */
  add({
    id: 'add-line-to-image',
    name: 'Add Line to Image',
    group: 'Image Tools',
    desc: 'Mark a line on a picture: length, angle, dash pattern and width in pixels, with the ImageMagick draw command and SVG overlay.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: '1600' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '900' },
      { k: 'x1', l: 'Start X (px)', t: 'number', v: '200' },
      { k: 'y1', l: 'Start Y (px)', t: 'number', v: '650' },
      { k: 'x2', l: 'End X (px)', t: 'number', v: '1400' },
      { k: 'y2', l: 'End Y (px)', t: 'number', v: '250' },
      { k: 'style', l: 'Stroke style', t: 'select', v: 'Solid', opts: ['Solid', 'Dashed', 'Dotted', 'Brush'], o: ['Solid', 'Dashed', 'Dotted', 'Brush'] },
      { k: 'width', l: 'Stroke width (px)', t: 'number', v: '6' },
      { k: 'color', l: 'Stroke colour (hex)', t: 'text', v: '#ff3b30' }
    ],
    run(v) {
      const w = intN(v.w, 16, 20000, 1600), h = intN(v.h, 16, 20000, 900);
      let x1 = clampN(v.x1, 0, w, 200), y1 = clampN(v.y1, 0, h, 650);
      let x2 = clampN(v.x2, 0, w, 1400), y2 = clampN(v.y2, 0, h, 250);
      const style = uStr(v.style) || 'Solid';
      const lw = clampN(v.width, 1, 200, 6);
      const rgb = hex2rgb(v.color) || [255, 59, 48];
      const hex = rgb2hex(rgb[0], rgb[1], rgb[2]);
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.sqrt(dx * dx + dy * dy);
      const ang = (Math.atan2(dy, dx) * R2D + 360) % 360;
      const dashUnit = style === 'Dashed' ? lw * 4 : style === 'Dotted' ? lw * 2 : 0;
      const dashPairs = dashUnit ? Math.floor(len / (dashUnit * 2)) : 0;
      const out = [];
      out.push(head('LINE ANNOTATION'));
      out.push(kv('Canvas', w + ' x ' + h + ' px'));
      out.push(kv('From', '(' + nf(x1, 0) + ', ' + nf(y1, 0) + ')'));
      out.push(kv('To', '(' + nf(x2, 0) + ', ' + nf(y2, 0) + ')'));
      out.push(kv('Length', nf(len, 1) + ' px  =  ' + pct(len / Math.sqrt(w * w + h * h), 1) + ' of the diagonal'));
      out.push(kv('Angle', nf(ang, 1) + ' deg from the +x axis (clockwise on screen)'));
      out.push(kv('Slope', nf(dy / (dx || 1e-9), 3) + ' rise over run'));
      out.push(kv('Stroke', nf(lw, 0) + ' px ' + style.toLowerCase() + ' in ' + hex.toUpperCase()));
      if (dashUnit) out.push(kv('Dash pattern', nf(dashUnit, 0) + ' on / ' + nf(dashUnit, 0) + ' off -> about ' + dashPairs + ' full dashes along the line'));
      out.push(kv('Endpoint markers', 'x1=' + nf(x1, 0) + ',y1=' + nf(y1, 0) + ' and x2=' + nf(x2, 0) + ',y2=' + nf(y2, 0) + ' - both inside the canvas: ' + (x1 >= 0 && x1 <= w && y1 >= 0 && y1 <= h && x2 >= 0 && x2 <= w && y2 >= 0 && y2 <= h ? 'yes' : 'no')));
      out.push(kv('Edge distance', 'start ' + nf(Math.min(x1, y1, w - x1, h - y1), 0) + ' px, end ' + nf(Math.min(x2, y2, w - x2, h - y2), 0) + ' px from the nearest border'));
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      out.push('  magick in.png -fill none -stroke "' + hex + '" -strokewidth ' + nf(lw, 0) + ' \\');
      out.push('    -draw "line ' + nf(x1, 0) + ',' + nf(y1, 0) + ' ' + nf(x2, 0) + ',' + nf(y2, 0) + '" out.png');
      if (style === 'Dashed') out.push('  # dashed: stroke-dasharray equivalent via MVG path');
      if (style === 'Dotted') out.push('  magick in.png -fill none -stroke "' + hex + '" -strokewidth ' + nf(lw, 0) + ' -draw "circle ' + nf((x1 + x2) / 2, 0) + ',' + nf((y1 + y2) / 2, 0) + ' ' + nf((x1 + x2) / 2 + lw / 2, 0) + ',' + nf((y1 + y2) / 2, 0) + '" out.png');
      out.push('  # brush look: draw the same line three times with slight jitter');
      out.push('  for d in 0 1 -1; do magick in.png -stroke "' + hex + '" -strokewidth ' + nf(Math.max(1, lw / 2), 0) + ' -draw "line ' + nf(x1, 0) + ',' + nf(y1 + 2, 0) + ' ' + nf(x2, 0) + ',' + nf(y2 + 2 + 2, 0) + '" in.png; done');
      out.push('');
      out.push(sub('SVG OVERLAY (crisper than a raster draw)'));
      out.push('  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '">');
      out.push('    <line x1="' + nf(x1, 0) + '" y1="' + nf(y1, 0) + '" x2="' + nf(x2, 0) + '" y2="' + nf(y2, 0) + '"');
      out.push('      stroke="' + hex + '" stroke-width="' + nf(lw, 0) + '" stroke-linecap="round"' + (dashUnit ? ' stroke-dasharray="' + nf(dashUnit, 0) + ' ' + nf(dashUnit, 0) + '"' : '') + ' />');
      out.push('  </svg>');
      out.push('');
      out.push(sub('LEGIBILITY'));
      out.push('- Contrast of this stroke against white: ' + nf(contrast(lum(rgb[0], rgb[1], rgb[2]), 1), 2) + ':1; against black: ' + nf(contrast(lum(rgb[0], rgb[1], rgb[2]), 0), 2) + ':1.');
      out.push('- Minimum readable width for a 1600 px image is about 4 px; below that the line disappears when scaled into a feed.');
      out.push('- Leave at least ' + nf(lw * 2, 0) + ' px of clear space either side so the line does not read as part of the picture.');
      out.push('- Add an arrowhead only if direction matters: two short lines at ' + nf(ang + 150, 0) + ' and ' + nf(ang - 150, 0) + ' degrees, each ' + nf(lw * 5, 0) + ' px long.');
      out.push('');
      out.push('Coordinates start at the top-left corner with y increasing downward, the same convention ImageMagick and SVG use.');
      return out.join('\n');
    }
  });

  /* ================================================================
     58. Aspect Ratio Calculator
     ================================================================ */
  add({
    id: 'aspect-ratio-calculator',
    name: '\u2B1B Aspect Ratio Calculator',
    group: 'Image Tools',
    desc: 'Simplify dimensions to a ratio, find the missing side from a ratio, and see scaled sizes, print sizes and preset matches.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'Get the ratio from width and height', opts: ['Get the ratio from width and height', 'Find the missing dimension from a ratio'], o: ['Get the ratio from width and height', 'Find the missing dimension from a ratio'] },
      { k: 'w', l: 'Width (px)', t: 'number', v: '1920' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '1080' },
      { k: 'rw', l: 'Ratio width', t: 'number', v: '16' },
      { k: 'rh', l: 'Ratio height', t: 'number', v: '9' },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '300' }
    ],
    run(v) {
      const mode = uStr(v.mode) || 'Get the ratio from width and height';
      const dpi = clampN(v.dpi, 72, 1200, 300);
      let w = clampN(v.w, 1, 100000, 1920);
      let h = clampN(v.h, 1, 100000, 1080);
      let rw = clampN(v.rw, 1, 1000, 16);
      let rh = clampN(v.rh, 1, 1000, 9);
      const out = [];
      out.push(head('ASPECT RATIO'));
      if (mode.indexOf('missing') > 0) {
        const ratio = rw / rh;
        const newH = Math.round(w / ratio);
        const newW = Math.round(h * ratio);
        out.push(kv('Ratio', nf(rw, 2) + ' : ' + nf(rh, 2) + '  (' + nf(ratio, 4) + ')'));
        out.push(kv('Given width ' + grp(w, 0), 'height becomes ' + grp(newH, 0) + ' px'));
        out.push(kv('Given height ' + grp(h, 0), 'width becomes ' + grp(newW, 0) + ' px'));
        out.push(kv('Square pixels', 'true 4:3 or 16:9 numbers only work cleanly with square pixels; anamorphic video needs a display ratio too'));
        w = Math.round(w); h = newH > 0 ? newH : h;
        out.push('');
      }
      const g = gcd(Math.round(w), Math.round(h));
      const ratio = w / h;
      const presets = [
        ['1:1', 1], ['4:3', 4 / 3], ['3:2', 1.5], ['16:10', 1.6], ['16:9', 16 / 9],
        ['21:9', 21 / 9], ['5:4', 1.25], ['2:3', 2 / 3], ['4:5', 0.8], ['9:16', 9 / 16], ['3:4', 0.75]
      ];
      const closest = presets.reduce((a, b) => (Math.abs(b[1] - ratio) < Math.abs(a[1] - ratio) ? b : a), presets[0]);
      out.push(sub('RATIO RESULT'));
      out.push(kv('Dimensions', grp(w, 0) + ' x ' + grp(h, 0) + ' px'));
      out.push(kv('Simplified ratio', Math.round(w / g) + ' : ' + Math.round(h / g)));
      out.push(kv('Decimal ratio', nf(ratio, 4) + '  (' + nf(ratio * 100, 1) + '% width relative to height)'));
      out.push(kv('Orientation', ratio > 1.02 ? 'landscape' : ratio < 0.98 ? 'portrait' : 'square'));
      out.push(kv('Closest common preset', closest[0] + ' (off by ' + nf(Math.abs(closest[1] - ratio) / closest[1] * 100, 2) + '%)'));
      out.push(kv('Megapixels', nf(w * h / 1e6, 2) + ' MP'));
      out.push(kv('Print size at ' + nf(dpi, 0) + ' dpi', nf(w / dpi, 2) + ' x ' + nf(h / dpi, 2) + ' in  (' + pxmm(w, dpi) + ' x ' + pxmm(h, dpi) + ' mm)'));
      out.push(kv('Aspect fraction', nf(ratio, 4) + ' = ' + Math.round(w / g) + '/' + Math.round(h / g)));
      out.push('');
      out.push(sub('SCALED SIZES AT THIS RATIO'));
      const rows = [['Width', 'Height', 'MP', 'Print in at 300 dpi']];
      [Math.round(w / 4), Math.round(w / 2), Math.round(w), Math.round(w * 1.5), Math.round(w * 2), 3840, 7680].forEach((ww) => {
        const hh = Math.round(ww / ratio);
        rows.push([grp(ww, 0), grp(hh, 0), nf(ww * hh / 1e6, 2), nf(ww / 300, 1) + ' x ' + nf(hh / 300, 1)]);
      });
      out.push(tab(rows, [9, 9, 7, 19]));
      out.push('');
      out.push(sub('COMMON USE'));
      presets.sort((a, b) => a[1] - b[1]).forEach((p) => {
        const wAt = Math.round(1080 * p[1]);
        out.push(kv(p[0], 'at 1080 tall -> ' + grp(wAt, 0) + ' x 1080 px' + (Math.abs(p[1] - ratio) < 0.02 ? '  <- matches yours' : '')));
      });
      out.push('');
      out.push(sub('CROP AND RESIZE MATH'));
      out.push(kv('Crop to ' + closest[0], 'cut ' + (ratio > closest[1] ? grp(Math.round(w - h * closest[1]), 0) + ' px from the width' : ratio < closest[1] ? grp(Math.round(h - w / closest[1]), 0) + ' px from the height' : 'nothing, already matching')));
      out.push(kv('Resize keeping ratio', 'new height = width / ' + nf(ratio, 4) + ' = ' + grp(Math.round(w / ratio), 0) + ' px for width ' + grp(w, 0)));
      out.push(kv('Fit inside a box', 'scale by the smaller of boxW/' + Math.round(w) + ' and boxH/' + Math.round(h)));
      out.push(kv('Upscale caution', 'beyond 1.5x softness shows; ' + grp(Math.round(w * 1.5), 0) + ' px is the practical ceiling for this file'));
      out.push('');
      out.push('Ratios are exact only when the numbers share no common factor; 1366 x 768 simplifies to 683:384 because it is not a true 16:9 panel.');
      return out.join('\n');
    }
  });

  /* ================================================================
     59. Circle Crop Image
     ================================================================ */
  add({
    id: 'circle-crop-image',
    name: 'Circle Crop Image',
    group: 'Image Tools',
    desc: 'Plan a circular or oval crop with an optional ring: crop box, mask size, preview scales and the exact ImageMagick commands.',
    fields: [
      { k: 'w', l: 'Source width (px)', t: 'number', v: '2000' },
      { k: 'h', l: 'Source height (px)', t: 'number', v: '1500' },
      { k: 'shape', l: 'Shape', t: 'select', v: 'Circle', opts: ['Circle', 'Oval'], o: ['Circle', 'Oval'] },
      { k: 'diameter', l: 'Circle diameter (px)', t: 'number', v: '1200' },
      { k: 'ring', l: 'Ring width (px, 0 = none)', t: 'number', v: '12' },
      { k: 'ringColor', l: 'Ring colour (hex)', t: 'text', v: '#ffffff' },
      { k: 'focus', l: 'Focus point', t: 'select', v: 'Centre', opts: ['Centre', 'Upper third', 'Custom offset'], o: ['Centre', 'Upper third', 'Custom offset'] },
      { k: 'offX', l: 'Offset X (px)', t: 'number', v: '0' },
      { k: 'offY', l: 'Offset Y (px)', t: 'number', v: '0' }
    ],
    run(v) {
      const w = intN(v.w, 16, 20000, 2000), h = intN(v.h, 16, 20000, 1500);
      const shape = uStr(v.shape) || 'Circle';
      const d = intN(v.diameter, 16, Math.min(w, h) * 2, 1200);
      const ring = intN(v.ring, 0, 400, 12);
      const rgb = hex2rgb(v.ringColor) || [255, 255, 255];
      const ringHex = rgb2hex(rgb[0], rgb[1], rgb[2]);
      const focus = uStr(v.focus) || 'Centre';
      const offX = clampN(v.offX, -5000, 5000, 0);
      const offY = clampN(v.offY, -5000, 5000, 0);
      const ovalW = shape === 'Oval' ? d : d;
      const ovalH = shape === 'Oval' ? Math.round(d * 0.72) : d;
      let cx = w / 2, cy = h / 2;
      if (focus === 'Upper third') cy = h * 0.38;
      if (focus === 'Custom offset') { cx = w / 2 + offX; cy = h / 2 + offY; }
      const left = Math.round(cx - ovalW / 2), top = Math.round(cy - ovalH / 2);
      const clipL = Math.max(0, -left), clipT = Math.max(0, -top);
      const outW = ovalW - clipL - Math.max(0, left + ovalW - w);
      const outH = ovalH - clipT - Math.max(0, top + ovalH - h);
      const fits = outW === ovalW && outH === ovalH;
      const out = [];
      out.push(head('CIRCLE CROP PLAN'));
      out.push(kv('Source', w + ' x ' + h + ' px  (' + nf(w / h, 3) + ':1)'));
      out.push(kv('Shape', shape));
      out.push(kv('Mask size', ovalW + ' x ' + ovalH + ' px'));
      out.push(kv('Crop box', 'x ' + left + ', y ' + top + ', ' + ovalW + 'x' + ovalH));
      out.push(kv('Focus', focus + (focus === 'Custom offset' ? ' (' + offX + ', ' + offY + ')' : '')));
      out.push(kv('Fits inside source', fits ? 'yes, whole circle usable' : 'no - clipped ' + clipL + ' px left, ' + clipT + ' px top; output can only be ' + Math.max(0, outW) + ' x ' + Math.max(0, outH)));
      out.push(kv('Coverage of the source', pct(safeDiv(Math.PI / 4 * ovalW * ovalH, w * h, 0), 1) + ' of the frame is inside the shape'));
      out.push(kv('Ring', ring > 0 ? ring + ' px ' + ringHex.toUpperCase() + ' -> outer ' + (ovalW + ring * 2) + ' x ' + (ovalH + ring * 2) + ' px' : 'none'));
      out.push('');
      out.push(sub('EXPORT SIZES'));
      [ovalW, 512, 256, 128, 64, 32].forEach((s2) => {
        const s2h = shape === 'Oval' ? Math.round(s2 * 0.72) : s2;
        out.push(kv(s2 + ' px', s2 + ' x ' + s2h + ' px' + (s2 === ovalW ? '  (native)' : '  (' + pct(s2 / ovalW, 0) + ' scale)') + (s2 <= 64 ? ' - check the edges stay clean' : '')));
      });
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      out.push('  # 1. square crop around the focus point');
      const cOffX = Math.round(cx - w / 2), cOffY = Math.round(cy - h / 2);
      out.push('  magick in.jpg -gravity center -crop ' + ovalW + 'x' + ovalH + '+' + cOffX + '+' + cOffY + ' +repage crop.png');
      out.push('  # 2. circular alpha mask');
      out.push('  magick crop.png -alpha set -background none \\( +clone -alpha extract -fill white -colorize 100 -fill black -draw "circle ' + Math.round(ovalW / 2) + ',' + Math.round(ovalH / 2) + ' ' + Math.round(ovalW / 2) + ',0" -alpha off \\) -compose CopyOpacity -composite circle.png');
      if (ring > 0) {
        out.push('  # 3. add the ring');
        out.push('  magick circle.png -bordercolor none -border ' + ring + ' -background none \\( -size ' + (ovalW + ring * 2) + 'x' + (ovalH + ring * 2) + ' xc:"' + ringHex + '" -fill black -draw "circle ' + Math.round((ovalW + ring * 2) / 2) + ',' + Math.round((ovalH + ring * 2) / 2) + ' ' + Math.round((ovalW + ring * 2) / 2) + ',0" -alpha extract \\) -compose DstIn -composite ringed.png');
      }
      out.push('  # batch a folder');
      out.push('  magick mogrify -path out/ -gravity center -crop ' + ovalW + 'x' + ovalH + '+0+0 +repage *.jpg');
      out.push('');
      out.push(sub('CSS / HTML'));
      out.push('  img { width: ' + ovalW + 'px; height: ' + ovalH + 'px; border-radius: 50%; object-fit: cover; object-position: 50% 50%; ' + (ring > 0 ? 'box-shadow: 0 0 0 ' + ring + 'px ' + ringHex + '; ' : '') + '}');
      out.push('');
      out.push(sub('NOTES'));
      out.push('- PNG is the only honest format for a transparent circle: JPEG has no alpha and will show a black or white square.');
      out.push('- Keep the subject\'s eyes near the centre: a circle crop cuts the corners first.');
      out.push('- A ring made with box-shadow scales with CSS, while a baked ring needs re-exporting at every size.');
      out.push('- Check the 32 px preview: thin rings vanish and fine detail turns to noise below 48 px.');
      return out.join('\n');
    }
  });

  /* ================================================================
     60. Collage Maker
     ================================================================ */
  add({
    id: 'collage-maker',
    name: 'Collage Maker',
    group: 'Image Tools',
    desc: 'Work out the grid, cell size and gaps for a photo collage, with the exact montage command and print resolution.',
    fields: [
      { k: 'count', l: 'Number of photos', t: 'number', v: '6' },
      { k: 'canvas', l: 'Output size', t: 'select', v: 'Instagram square 1080 x 1080', opts: ['Instagram square 1080 x 1080', 'Instagram portrait 1080 x 1350', 'Story 1080 x 1920', 'A4 print 2480 x 3508', 'Postcard 1800 x 1200'], o: ['Instagram square 1080 x 1080', 'Instagram portrait 1080 x 1350', 'Story 1080 x 1920', 'A4 print 2480 x 3508', 'Postcard 1800 x 1200'] },
      { k: 'gap', l: 'Gap between photos (px)', t: 'number', v: '16' },
      { k: 'outer', l: 'Outer margin (px)', t: 'number', v: '32' },
      { k: 'title', l: 'Title band height (px, 0 = none)', t: 'number', v: '0' },
      { k: 'template', l: 'Template', t: 'select', v: 'Auto grid', opts: ['Auto grid', 'Featured first photo', 'Strip'], o: ['Auto grid', 'Featured first photo', 'Strip'] },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '300' }
    ],
    run(v) {
      const count = intN(v.count, 1, 16, 6);
      const canvasStr = uStr(v.canvas) || 'Instagram square 1080 x 1080';
      const sizes = { 'Instagram square 1080 x 1080': [1080, 1080], 'Instagram portrait 1080 x 1350': [1080, 1350], 'Story 1080 x 1920': [1080, 1920], 'A4 print 2480 x 3508': [2480, 3508], 'Postcard 1800 x 1200': [1800, 1200] };
      const cw = (sizes[canvasStr] || sizes['Instagram square 1080 x 1080'])[0];
      const ch = (sizes[canvasStr] || sizes['Instagram square 1080 x 1080'])[1];
      const gap = clampN(v.gap, 0, 200, 16);
      const outer = clampN(v.outer, 0, 400, 32);
      const title = clampN(v.title, 0, 600, 0);
      const template = uStr(v.template) || 'Auto grid';
      const dpi = clampN(v.dpi, 72, 1200, 300);
      let cols, rows;
      if (template === 'Strip') { cols = count; rows = 1; }
      else if (template === 'Featured first photo' && count >= 4) { cols = Math.ceil(Math.sqrt(count)); rows = Math.ceil(count / cols); }
      else { cols = Math.ceil(Math.sqrt(count)); rows = Math.ceil(count / cols); }
      while (cols * rows < count) cols++;
      const innerW = cw - outer * 2, innerH = ch - outer * 2 - title;
      const cellW = Math.floor((innerW - gap * (cols - 1)) / cols);
      const cellH = Math.floor((innerH - gap * (rows - 1)) / rows);
      const cells = cols * rows;
      const out = [];
      out.push(head('COLLAGE LAYOUT'));
      out.push(kv('Photos', String(count) + ' into ' + cells + ' cells'));
      out.push(kv('Canvas', cw + ' x ' + ch + ' px  (' + pxmm(cw, dpi) + ' x ' + pxmm(ch, dpi) + ' mm at ' + nf(dpi, 0) + ' dpi)'));
      out.push(kv('Template', template + ' -> ' + cols + ' columns x ' + rows + ' rows'));
      out.push(kv('Gap / outer margin', gap + ' px / ' + outer + ' px'));
      out.push(kv('Title band', title > 0 ? title + ' px' : 'none'));
      out.push('');
      out.push(sub('CELL MATHS'));
      out.push(kv('Cell size', cellW + ' x ' + cellH + ' px'));
      out.push(kv('Cell ratio', nf(cellW / Math.max(1, cellH), 3) + ':1  (' + (Math.abs(cellW / cellH - 1) < 0.05 ? 'square' : cellW > cellH ? 'landscape' : 'portrait') + ')'));
      out.push(kv('Total gaps', (cols - 1) + ' horizontal + ' + (rows - 1) + ' vertical = ' + (gap * (cols - 1) + gap * (rows - 1)) + ' px'));
      out.push(kv('Usable inner area', innerW + ' x ' + innerH + ' px'));
      out.push(kv('Empty cells', String(cells - count) + (cells > count ? ' - leave them blank or enlarge one photo' : ' - grid is exact')));
      out.push(kv('Photo resolution needed', Math.max(cellW, cellH) >= 1000 ? 'high-res originals (2000 px+)' : 'a 1500 px original downscales cleanly into ' + cellW + ' px'));
      out.push('');
      out.push(sub('IMAGEMAGICK MONTAGE'));
      out.push('  magick montage *.jpg -tile ' + cols + 'x' + rows + ' -geometry ' + cellW + 'x' + cellH + '+' + gap + '+' + gap + ' \\');
      out.push('    -background "#ffffff" -gravity center out.png');
      out.push('  # exact canvas with outer margin');
      out.push('  magick out.png -bordercolor "#ffffff" -border ' + outer + ' \\');
      out.push('    -gravity center -extent ' + cw + 'x' + ch + ' final.png');
      if (title > 0) out.push('  # title band: reserve ' + title + ' px at the top before extent, then annotate');
      out.push('  # crop-to-fill each cell rather than letterbox:');
      out.push('  magick montage *.jpg -tile ' + cols + 'x' + rows + ' -geometry ' + cellW + 'x' + cellH + '^ -gravity center -extent ' + cellW + 'x' + cellH + ' out.png');
      out.push('');
      out.push(sub('MANUAL COMPOSITE OPTION'));
      out.push('  magick -size ' + cw + 'x' + ch + ' xc:#ffffff \\');
      for (let i = 0; i < Math.min(4, cells); i++) {
        const r = Math.floor(i / cols), c = i % cols;
        const x = outer + c * (cellW + gap), y = outer + title + r * (cellH + gap);
        out.push('    photo' + (i + 1) + '.jpg -geometry +' + x + '+' + y + ' -composite \\');
      }
      out.push('    final.png');
      out.push('');
      out.push(sub('DESIGN NOTES'));
      out.push('- Keep the gap consistent with the outer margin, or the collage looks off-balance: ' + (Math.abs(gap - outer) < 8 ? 'yours are close' : 'yours differ by ' + Math.abs(gap - outer) + ' px') + '.');
      out.push('- A featured photo should span 2 cells (double width or height) to break the grid rhythm.');
      out.push('- Pick photos with the same orientation as the cell, or crop to fill: letterboxing white bars inside cells looks accidental.');
      out.push('- For print, the final file needs ' + nf(cw / dpi * 25.4, 0) + ' x ' + nf(ch / dpi * 25.4, 0) + ' mm at ' + nf(dpi, 0) + ' dpi; lower dpi means a smaller print, not a bigger file.');
      return out.join('\n');
    }
  });

  /* ================================================================
     61. Connect the Dots Generator
     ================================================================ */
  add({
    id: 'connect-the-dots-generator',
    name: 'Connect the Dots Generator',
    group: 'Image Tools',
    desc: 'Lay out a numbered dot puzzle: coordinates, spacing, print size and the SVG that a child can join with a pencil.',
    fields: [
      { k: 'shape', l: 'Shape', t: 'select', v: 'Star', opts: ['Star', 'Circle', 'Spiral', 'Wave', 'Square'], o: ['Star', 'Circle', 'Spiral', 'Wave', 'Square'] },
      { k: 'dots', l: 'Number of dots', t: 'number', v: '24' },
      { k: 'w', l: 'Sheet width (mm)', t: 'number', v: '180' },
      { k: 'h', l: 'Sheet height (mm)', t: 'number', v: '180' },
      { k: 'size', l: 'Dot size (mm)', t: 'number', v: '2.2' },
      { k: 'numbers', l: 'Number style', t: 'select', v: 'Every dot', opts: ['Every dot', 'Every other dot', 'Start and end only'], o: ['Every dot', 'Every other dot', 'Start and end only'] }
    ],
    run(v) {
      const shape = uStr(v.shape) || 'Star';
      const n = intN(v.dots, 5, 80, 24);
      const w = clampN(v.w, 40, 500, 180), h = clampN(v.h, 40, 500, 180);
      const dotSize = clampN(v.size, 0.5, 10, 2.2);
      const nums = uStr(v.numbers) || 'Every dot';
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.4;
      const pts = [];
      for (let i = 0; i < n; i++) {
        const t = i / n;
        let x, y;
        if (shape === 'Star') {
          const spikes = 5;
          const ang = -Math.PI / 2 + t * 2 * Math.PI;
          const rad = (Math.floor(i % (n / spikes * 2)) % 2 === 0) ? R : R * 0.45;
          x = cx + Math.cos(ang) * rad;
          y = cy + Math.sin(ang) * rad;
        } else if (shape === 'Circle') {
          const ang = -Math.PI / 2 + t * 2 * Math.PI;
          x = cx + Math.cos(ang) * R;
          y = cy + Math.sin(ang) * R;
        } else if (shape === 'Spiral') {
          const ang = t * 2 * Math.PI * 2.5;
          const rad = R * (0.15 + 0.85 * t);
          x = cx + Math.cos(ang) * rad;
          y = cy + Math.sin(ang) * rad;
        } else if (shape === 'Wave') {
          x = w * 0.1 + t * w * 0.8;
          y = cy + Math.sin(t * Math.PI * 4) * R * 0.5;
        } else {
          const per = 4, side = Math.floor(t * per), frac = (t * per) % 1;
          const half = R;
          if (side === 0) { x = cx - half + frac * 2 * half; y = cy - half; }
          else if (side === 1) { x = cx + half; y = cy - half + frac * 2 * half; }
          else if (side === 2) { x = cx + half - frac * 2 * half; y = cy + half; }
          else { x = cx - half; y = cy + half - frac * 2 * half; }
        }
        pts.push({ n: i + 1, x: x, y: y });
      }
      let totalLen = 0;
      for (let i = 1; i < pts.length; i++) totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      const out = [];
      out.push(head('CONNECT THE DOTS'));
      out.push(kv('Shape', shape));
      out.push(kv('Dots', String(n) + ' numbered 1 to ' + n));
      out.push(kv('Sheet', nf(w, 0) + ' x ' + nf(h, 0) + ' mm  (' + (w <= 210 && h <= 297 ? 'fits A4 portrait' : w <= 297 && h <= 420 ? 'needs A4 landscape or A3' : 'larger than A3 - tile it') + ')'));
      out.push(kv('Dot size', nf(dotSize, 1) + ' mm diameter'));
      out.push(kv('Average gap', nf(totalLen / Math.max(1, n - 1), 1) + ' mm - ' + (totalLen / Math.max(1, n - 1) < 8 ? 'tight, use fewer dots' : 'comfortable for a pencil')));
      out.push(kv('Total path length', nf(totalLen, 0) + ' mm'));
      out.push('');
      out.push(sub('DOT COORDINATES (mm from top-left)'));
      pts.forEach((p) => {
        const show = nums === 'Every dot' || (nums === 'Every other dot' && p.n % 2 === 1) || (nums === 'Start and end only' && (p.n === 1 || p.n === n));
        if (p.n <= 14 || p.n === n) out.push('  ' + String(p.n).padStart(2, ' ') + '. x ' + nf(p.x, 1) + ', y ' + nf(p.y, 1) + (show ? '' : '   (unlabelled)'));
      });
      if (n > 15) out.push('  ... ' + (n - 15) + ' more dots follow the same pattern');
      out.push('');
      out.push(sub('SVG'));
      out.push('  <svg xmlns="http://www.w3.org/2000/svg" width="' + w + 'mm" height="' + h + 'mm" viewBox="0 0 ' + w + ' ' + h + '">');
      out.push('    <rect width="100%" height="100%" fill="#ffffff"/>');
      pts.slice(0, 4).forEach((p) => {
        out.push('    <circle cx="' + nf(p.x, 1) + '" cy="' + nf(p.y, 1) + '" r="' + nf(dotSize / 2, 1) + '" fill="#111"/>');
        out.push('    <text x="' + nf(p.x + dotSize, 1) + '" y="' + nf(p.y - dotSize, 1) + '" font-size="' + nf(dotSize * 1.8, 1) + '" font-family="sans-serif">' + p.n + '</text>');
      });
      out.push('    <!-- repeat for every dot, then vary the seed to reshuffle -->');
      out.push('  </svg>');
      out.push('');
      out.push(sub('PUZZLE VARIATIONS'));
      out.push('- Drop every 5th dot to make it harder: the child has to estimate the gap, which is where the learning is.');
      out.push('- Number only the first dot and the last one for an "unknown picture" puzzle.');
      out.push('- Give the answer as a faint grey line at 15% opacity for self-checking.');
      out.push('- Use ' + (n <= 20 ? '20-30' : '35-50') + ' dots for ages 6-8; fewer dots means shorter concentration.');
      out.push('');
      out.push(sub('PRINTING'));
      out.push(kv('Dots per line', 'Place numbers outward from the shape centre so lines never cross the dots'));
      out.push(kv('Paper', '120 gsm or heavier so pencil pressure does not tear the sheet'));
      out.push(kv('Ink', 'Pure black dots at ' + nf(dotSize, 1) + ' mm, numbers at ' + nf(dotSize * 1.8, 1) + ' mm'));
      out.push(kv('Answer key', 'Print the same SVG with a 0.5 mm polyline through the dots'));
      out.push('');
      out.push('Coordinates are in millimetres, ready for an SVG viewBox, so the puzzle prints at true size rather than being scaled by the paper.');
      return out.join('\n');
    }
  });

  /* ================================================================
     62. Contact Sheet Maker
     ================================================================ */
  add({
    id: 'contact-sheet-maker',
    name: 'Contact Sheet Maker',
    group: 'Image Tools',
    desc: 'Lay out thumbnails on a contact sheet: rows, sheet size, DPI, label space and the montage command to produce it.',
    fields: [
      { k: 'count', l: 'Number of images', t: 'number', v: '36' },
      { k: 'thumb', l: 'Thumbnail width (px)', t: 'number', v: '320' },
      { k: 'cols', l: 'Columns', t: 'number', v: '6' },
      { k: 'gap', l: 'Gap and margin (px)', t: 'number', v: '12' },
      { k: 'labels', l: 'Filename labels', t: 'select', v: 'Yes', opts: ['Yes', 'No'], o: ['Yes', 'No'] },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '150' }
    ],
    run(v) {
      const count = intN(v.count, 1, 2000, 36);
      const thumb = intN(v.thumb, 40, 2000, 320);
      const cols = intN(v.cols, 1, 20, 6);
      const gap = intN(v.gap, 0, 100, 12);
      const labels = uStr(v.labels) !== 'No';
      const dpi = clampN(v.dpi, 72, 600, 150);
      const aspect = 1.5;
      const thumbH = Math.round(thumb / aspect);
      const labelH = labels ? Math.round(thumb * 0.14) : 0;
      const rows = Math.ceil(count / cols);
      const sheetW = gap + cols * (thumb + gap);
      const sheetH = gap + rows * (thumbH + labelH + gap);
      const out = [];
      out.push(head('CONTACT SHEET PLAN'));
      out.push(kv('Images', String(count)));
      out.push(kv('Thumbnails', thumb + ' x ' + thumbH + ' px (' + nf(aspect, 2) + ':1 crop)'));
      out.push(kv('Grid', cols + ' columns x ' + rows + ' rows' + (cols * rows > count ? ' (' + (cols * rows - count) + ' empty cells)' : ' (exactly full)')));
      out.push(kv('Sheet size', sheetW + ' x ' + sheetH + ' px'));
      out.push(kv('Print size', nf(sheetW / dpi, 1) + ' x ' + nf(sheetH / dpi, 1) + ' in  (' + nf(sheetW / dpi * 25.4, 0) + ' x ' + nf(sheetH / dpi * 25.4, 0) + ' mm at ' + nf(dpi, 0) + ' dpi)'));
      out.push(kv('Paper fit', sheetW / dpi <= 8.27 && sheetH / dpi <= 11.69 ? 'A4 portrait' : sheetW / dpi <= 11.69 && sheetH / dpi <= 8.27 ? 'A4 landscape' : sheetW / dpi <= 11.69 && sheetH / dpi <= 16.54 ? 'A3 portrait' : 'split across multiple sheets'));
      out.push(kv('Labels', labels ? 'filename under each thumbnail, ' + labelH + ' px band' : 'none'));
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      out.push('  magick montage *.jpg -tile ' + cols + 'x -geometry ' + thumb + 'x' + thumbH + '+' + gap + '+' + gap + ' \\');
      out.push('    -background "#ffffff" -fill "#222222" -pointsize ' + Math.max(9, Math.round(thumb * 0.045)) + ' \\');
      out.push('    ' + (labels ? '-label "%f" ' : '') + '-quality 90 sheet.jpg');
      out.push('  # print-ready version with margins and density');
      out.push('  magick sheet.jpg -units PixelsPerInch -density ' + nf(dpi, 0) + ' -bordercolor white -border ' + gap + ' print.jpg');
      out.push('');
      out.push(sub('PDF VERSION'));
      out.push('  magick montage *.jpg -tile ' + cols + 'x -geometry ' + thumb + 'x' + thumbH + '+' + gap + '+' + gap + ' sheet.pdf');
      out.push('  # or straight to a print-ready PDF with page size A4');
      out.push('  magick *.jpg -resize ' + thumb + 'x' + thumbH + '^ -gravity center -extent ' + thumb + 'x' + thumbH + ' -page A4 -density ' + nf(dpi, 0) + ' sheet.pdf');
      out.push('');
      out.push(sub('FILE AND DPI REALITY'));
      out.push(kv('Pixels per image', grp(thumb * thumbH, 0) + ' - fine for judging composition, useless for judging sharpness'));
      out.push(kv('Effective dpi', nf(thumb / (2.4), 0) + ' within a 2.4 in thumbnail; keep it above ' + nf(dpi, 0) + ' for print'));
      out.push(kv('Sheet memory', nf(sheetW * sheetH * 3 / 1048576, 1) + ' MB as a raw RGB bitmap'));
      out.push(kv('Large batches', count > 200 ? 'split into sheets of 100 or the montage will exhaust memory' : 'one pass is fine at this count'));
      out.push('');
      out.push(sub('LAYOUT TIPS'));
      out.push('- A 5:4 or 3:2 crop gives a consistent grid; mixed orientations look chaotic unless you group them.');
      out.push('- Leave the filename band light grey so it reads as a label, not as part of the photo.');
      out.push('- Sort by capture time before running montage: shells expand *.jpg alphabetically, which is rarely what you want.');
      out.push('- For a proof sheet a client will mark up, use 4 columns rather than 6: they need room to write.');
      return out.join('\n');
    }
  });

  /* ================================================================
     63. Device Mockup Generator
     ================================================================ */
  add({
    id: 'device-mockup-generator',
    name: 'Device Mockup Generator',
    group: 'Image Tools',
    desc: 'Fit a screenshot into a device frame: exact screen window, bezel, corner radius, canvas size and the composite command.',
    fields: [
      { k: 'device', l: 'Device', t: 'select', v: 'iPhone 15 Pro', opts: ['iPhone 15 Pro', 'iPhone SE', 'Pixel 8', 'Galaxy S24', 'iPad Pro 11', 'MacBook Air 13', 'Generic browser window'], o: ['iPhone 15 Pro', 'iPhone SE', 'Pixel 8', 'Galaxy S24', 'iPad Pro 11', 'MacBook Air 13', 'Generic browser window'] },
      { k: 'shotW', l: 'Screenshot width (px)', t: 'number', v: '1179' },
      { k: 'shotH', l: 'Screenshot height (px)', t: 'number', v: '2556' },
      { k: 'bezel', l: 'Bezel thickness (px)', t: 'number', v: '36' },
      { k: 'radius', l: 'Corner radius (px)', t: 'number', v: '52' },
      { k: 'bg', l: 'Background (hex)', t: 'text', v: '#e9eef5' },
      { k: 'pad', l: 'Background padding (px)', t: 'number', v: '120' }
    ],
    run(v) {
      const device = uStr(v.device) || 'iPhone 15 Pro';
      const specs = {
        'iPhone 15 Pro': [1179, 2556, 55], 'iPhone SE': [750, 1334, 0], 'Pixel 8': [1080, 2400, 60],
        'Galaxy S24': [1080, 2340, 52], 'iPad Pro 11': [1668, 2388, 40], 'MacBook Air 13': [2560, 1664, 18],
        'Generic browser window': [1440, 900, 10]
      };
      const spec = specs[device] || specs['iPhone 15 Pro'];
      const sw = intN(v.shotW, 50, 8000, spec[0]), sh = intN(v.shotH, 50, 8000, spec[1]);
      const bezel = intN(v.bezel, 0, 300, spec[2] || 36);
      const radius = intN(v.radius, 0, 400, Math.round(spec[2] * 0.95) || 40);
      const bgRaw = uStr(v.bg) || '#e9eef5';
      const bg = hex2rgb(bgRaw) ? rgb2hex.apply(null, hex2rgb(bgRaw)) : '#e9eef5';
      const pad = intN(v.pad, 0, 2000, 120);
      const frameW = sw + bezel * 2, frameH = sh + bezel * 2;
      const canvasW = frameW + pad * 2, canvasH = frameH + pad * 2;
      const shotRatio = sw / sh, deviceRatio = spec[0] / spec[1];
      const out = [];
      out.push(head('DEVICE MOCKUP'));
      out.push(kv('Device', device));
      out.push(kv('Native screen', spec[0] + ' x ' + spec[1] + ' px  (' + nf(deviceRatio, 3) + ':1)'));
      out.push(kv('Your screenshot', sw + ' x ' + sh + ' px  (' + nf(shotRatio, 3) + ':1)'));
      out.push(kv('Ratio match', Math.abs(shotRatio - deviceRatio) < 0.002 ? 'exact - fills the screen with no crop' : 'off by ' + nf(Math.abs((shotRatio - deviceRatio) / deviceRatio) * 100, 2) + '% - crop to fill or letterbox'));
      out.push(kv('Bezel', bezel + ' px per side'));
      out.push(kv('Corner radius', radius + ' px  (' + nf(radius / Math.max(1, frameW) * 100, 1) + '% of the frame width)'));
      out.push(kv('Frame size', frameW + ' x ' + frameH + ' px'));
      out.push(kv('Canvas with padding', canvasW + ' x ' + canvasH + ' px'));
      out.push(kv('Background', bg.toUpperCase()));
      out.push('');
      out.push(sub('COMPOSITE RECIPE'));
      out.push('  # 1. crop the screenshot to the device ratio, centred');
      out.push('  magick shot.png -gravity center -crop ' + sw + 'x' + sh + '+0+0 +repage screen.png');
      out.push('  # 2. round the corners of the screen');
      out.push('  magick screen.png \\( +clone -alpha extract -draw "fill black polygon 0,0 0,' + radius + ' ' + radius + ',0 fill white circle ' + radius + ',' + radius + ' ' + radius + ',0" \\) \\');
      out.push('    -alpha off -compose CopyOpacity -composite screen-rounded.png');
      out.push('  # 3. build the frame and drop the screen in');
      out.push('  magick -size ' + frameW + 'x' + frameH + ' xc:#1a1a1c -fill none -stroke "#3a3a3e" -strokewidth 2 -draw "roundrectangle 1,1 ' + (frameW - 2) + ',' + (frameH - 2) + ' ' + radius + ',' + radius + '" frame.png');
      out.push('  magick frame.png screen-rounded.png -geometry +' + bezel + '+' + bezel + ' -composite mockup.png');
      out.push('  # 4. pad with the background colour');
      out.push('  magick mockup.png -bordercolor "' + bg + '" -border ' + pad + ' final.png');
      out.push('');
      out.push(sub('HTML/CSS ALTERNATIVE'));
      out.push('  .device { width: ' + frameW + 'px; height: ' + frameH + 'px; border-radius: ' + (radius + bezel) + 'px; background: #1a1a1c; padding: ' + bezel + 'px; box-sizing: border-box; }');
      out.push('  .device img { width: ' + sw + 'px; height: ' + sh + 'px; border-radius: ' + radius + 'px; display: block; object-fit: cover; }');
      out.push('');
      out.push(sub('MOCKUP NOTES'));
      out.push('- Use a real screenshot, not a marketing slide: pixel-accurate UI text is what makes a mockup credible.');
      out.push('- Drop a soft shadow behind the frame: offset ' + Math.round(bezel * 0.5) + ' px, blur ' + Math.round(bezel * 1.2) + ' px, 18% black.');
      out.push('- Keep one consistent light direction and device angle across a set of screenshots.');
      out.push('- Export at ' + canvasW + ' px wide for a 2x social asset, and keep the PSD/PNG layered if you will swap screens later.');
      out.push('');
      out.push('Device dimensions are the native screen sizes; real hardware also has rounded display corners and a camera cutout that a simple rectangle cannot reproduce.');
      return out.join('\n');
    }
  });

  /* ================================================================
     64. EXIF Data Viewer / Remover
     ================================================================ */
  add({
    id: 'exif-data-viewer-remover',
    name: 'EXIF Data Viewer/Remover',
    group: 'Image Tools',
    desc: 'Assess what a photo file reveals about you, then build the exact exiftool commands to inspect, strip or selectively edit its metadata.',
    fields: [
      { k: 'file', l: 'File name', t: 'text', v: 'IMG_4821.jpg' },
      { k: 'camera', l: 'Camera or phone model', t: 'text', v: 'iPhone 15 Pro' },
      { k: 'gps', l: 'GPS location embedded', t: 'select', v: 'Yes, precise fix', opts: ['Yes, precise fix', 'Yes, approximate', 'No'], o: ['Yes, precise fix', 'Yes, approximate', 'No'] },
      { k: 'keep', l: 'Metadata to keep', t: 'select', v: 'Camera and lens only', opts: ['Nothing (strip all)', 'Camera and lens only', 'Camera, lens and copyright', 'Everything except GPS'], o: ['Nothing (strip all)', 'Camera and lens only', 'Camera, lens and copyright', 'Everything except GPS'] },
      { k: 'files', l: 'Number of files to process', t: 'number', v: '24' }
    ],
    run(v) {
      const file = uStr(v.file) || 'photo.jpg';
      const camera = uStr(v.camera) || 'unknown device';
      const gps = uStr(v.gps) || 'Yes, precise fix';
      const keep = uStr(v.keep) || 'Camera and lens only';
      const files = intN(v.files, 1, 100000, 24);
      const out = [];
      out.push(head('EXIF EXPOSURE REPORT'));
      out.push(kv('File', file));
      out.push(kv('Device', camera));
      out.push(kv('Location tag', gps));
      out.push(kv('Files to process', String(files)));
      out.push('');
      out.push(sub('WHAT THIS FILE CAN REVEAL'));
      const risk = [
        ['GPS latitude/longitude', gps.indexOf('Yes') === 0 ? 'HIGH - within a few metres of where you stood' : 'none', gps.indexOf('precise') > 0 ? 'exact' : gps.indexOf('approximate') > 0 ? 'city or district level' : 'none'],
        ['Capture date and time', 'MEDIUM - proves when you were there and your time zone', 'second'],
        ['Device make, model, lens serial', 'MEDIUM - links photos from the same device and can include a unique body ID', 'serial number'],
        ['Software and edit history', 'LOW - reveals what you shot with and edited in', 'app version'],
        ['Thumbnail preview', 'MEDIUM - can show the original uncropped (and unblurred) image', '160x120 px'],
        ['Owner and copyright fields', 'LOW - useful for credit, but ties the file to a name', 'text'],
        ['Orientation, exposure, ISO', 'LOW - harmless but tells a story about the shot', 'numbers']
      ];
      const rows = [['Field', 'Risk', 'Detail']];
      risk.forEach((r) => rows.push([r[0], r[1], r[2]]));
      out.push(tab(rows, [-30, -52, 14]));
      out.push('');
      out.push(sub('VIEW BEFORE SHARING'));
      out.push('  exiftool -a -u -g1 "' + file + '"          # everything, grouped');
      out.push('  exiftool -GPSLatitude -GPSLongitude -DateTimeOriginal "' + file + '"');
      out.push('  exiftool -csv -r . > metadata.csv        # audit a whole folder');
      out.push('  exiftool -if "$GPSLatitude" -p "$FileName $GPSLatitude $GPSLongitude" -r .   # list only files with GPS');
      out.push('');
      out.push(sub('REMOVAL'));
      if (keep.indexOf('Nothing') === 0) {
        out.push('  exiftool -all= -overwrite_original *.jpg');
        out.push('  # keep a colour profile, drop every other tag');
        out.push('  exiftool -all= -tagsfromfile @ -icc_profile -overwrite_original *.jpg');
      } else if (keep.indexOf('except GPS') > 0) {
        out.push('  exiftool -gps:all= -overwrite_original *.jpg');
        out.push('  # also drop the XMP mirror of the position');
        out.push('  exiftool -XMP:Geotag= -xmp:all= -gps:all= -overwrite_original *.jpg');
      } else if (keep.indexOf('copyright') > 0) {
        out.push('  exiftool -all= -tagsfromfile @ -Make -Model -LensModel -Copyright -Artist -overwrite_original *.jpg');
        out.push('  # copyright is worth setting once, then keep it on every export');
        out.push('  exiftool -Copyright="(c) 2027 Your Name" -Artist="Your Name" *.jpg');
      } else {
        out.push('  exiftool -all= -tagsfromfile @ -Make -Model -LensModel -overwrite_original *.jpg');
      }
      out.push('  # strip thumbnails and previews explicitly');
      out.push('  exiftool -ThumbnailImage= -PreviewImage= -overwrite_original *.jpg');
      out.push('  # verify what survived');
      out.push('  exiftool "' + file + '" | wc -l');
      out.push('');
      out.push(sub('SIDE EFFECTS TO EXPECT'));
      out.push(kv('Orientation tag', 'Removing EXIF drops the orientation flag: rotated phone photos can come out sideways, so bake the rotation first (exiftool -Orientation=1 -n or any editor)'));
      out.push(kv('Colour profile', 'Not EXIF, but check ICC profile survival: stripping it shifts colours on wide-gamut files'));
      out.push(kv('Time stamps', 'File modification dates stay; the capture date inside the file is gone'));
      out.push(kv('Size saving', 'Typically 2-40 KB per file with a preview removed, out of ' + nf(files * 0.02, 1) + ' MB across ' + files + ' files'));
      out.push(kv('Backup', '-overwrite_original is destructive; work on a copy or use -o out/ to write new files'));
      out.push('');
      out.push(sub('IF YOU CANNOT INSTALL EXIFTOOL'));
      out.push('- Re-encode through any editor or screenshot the image: this drops almost all metadata.');
      out.push('- ImageMagick: magick in.jpg -strip out.jpg');
      out.push('- Most social platforms strip GPS on upload, but never rely on that for email or a public gallery.');
      out.push('- For a quick look without tools, right-click the file and open Properties or Get Info; it shows the basics only.');
      out.push('');
      out.push('Nothing here reads your file: this is a risk assessment plus the commands to do the job. Run them on a copy first.');
      return out.join('\n');
    }
  });

  /* ================================================================
     65. Flip Image
     ================================================================ */
  add({
    id: 'flip-image',
    name: 'Flip Image',
    group: 'Image Tools',
    desc: 'Plan a horizontal or vertical flip: what stays identical, the exact flip, flop and rotate commands, and the print-transfer checks that matter.',
    fields: [
      { k: 'file', l: 'Source file name', t: 'text', v: 'portrait.jpg' },
      { k: 'w', l: 'Width (px)', t: 'number', v: '3000' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '2000' },
      { k: 'mode', l: 'Flip direction', t: 'select', v: 'Mirror horizontally', opts: ['Mirror horizontally', 'Flip vertically', 'Both (180 degree turn)'], o: ['Mirror horizontally', 'Flip vertically', 'Both (180 degree turn)'] },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '300' },
      { k: 'fmt', l: 'Output format', t: 'select', v: 'PNG', opts: ['PNG', 'JPEG', 'WebP', 'GIF', 'TIFF'], o: ['PNG', 'JPEG', 'WebP', 'GIF', 'TIFF'] }
    ],
    run(v) {
      const file = uStr(v.file) || 'image.jpg';
      const w = intN(v.w, 1, 60000, 3000);
      const h = intN(v.h, 1, 60000, 2000);
      const dpi = intN(v.dpi, 36, 1200, 300);
      const fmt = uStr(v.fmt) || 'PNG';
      const mode = uStr(v.mode) || 'Mirror horizontally';
      const horiz = mode.indexOf('horizontally') > 0 || mode.indexOf('Both') === 0;
      const vert = mode.indexOf('vertically') > 0 || mode.indexOf('Both') === 0;
      const ext = fmt.toLowerCase() === 'jpeg' ? 'jpg' : fmt.toLowerCase();
      const base = file.replace(/\.[a-z0-9]+$/i, '') || 'image';
      const outFile = base + '-flipped.' + ext;
      const g = gcd(w, h);
      const px = w * h;
      const out = [];
      out.push(head('FLIP IMAGE PLAN'));
      out.push(kv('Source', file + '  (' + w + ' x ' + h + ' px)'));
      out.push(kv('Direction', mode));
      out.push(kv('Output', outFile + '  (' + fmt + ')'));
      out.push(kv('Megapixels', nf(px / 1e6, 2) + ' MP'));
      out.push(kv('Aspect ratio', (w / g) + ':' + (h / g) + '  (' + nf(w / h, 3) + ' : 1)'));
      out.push(kv('Print size at ' + dpi + ' dpi', pxmm(w, dpi) + ' x ' + pxmm(h, dpi) + ' mm  (' + nf(w / dpi, 2) + ' x ' + nf(h / dpi, 2) + ' in)'));
      out.push('');
      out.push(sub('WHAT THE FLIP ACTUALLY DOES'));
      out.push('  Pixel grid        ' + w + ' x ' + h + ' stays exactly the same; no pixel is created, lost or resampled');
      out.push('  Pixel count       ' + grp(px) + ' px before and after, so the file size moves by only a few percent');
      out.push('  Mirror axis       ' + (horiz && vert ? 'both axes at once, which is a 180 degree rotation' : horiz ? 'vertical axis at x = ' + nf(w / 2, 1) + ' px (left and right swap)' : 'horizontal axis at y = ' + nf(h / 2, 1) + ' px (top and bottom swap)'));
      out.push('  EXIF orientation  Cleared by the flip; bake the rotation first or the viewer may rotate it again');
      out.push('  Transparency      Alpha channel is mirrored with the colour, so cut-outs stay aligned');
      out.push('  Metadata          ICC profile survives a flip; camera tags survive unless you strip them');
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      out.push('  # auto-orient first, then flip, then strip metadata and write the result');
      out.push('  magick "' + file + '" -auto-orient ' + (horiz ? '-flop ' : '') + (vert ? '-flip ' : '') + '-strip "' + outFile + '"');
      out.push('  # batch a whole folder into out/');
      out.push('  mkdir -p out && magick mogrify -path out -auto-orient ' + (horiz ? '-flop ' : '') + (vert ? '-flip ' : '') + '-format ' + ext + ' *.jpg');
      if (fmt === 'JPEG') out.push('  # JPEG needs an explicit quality; 90 keeps the flip visually free of artefacts');
      if (fmt === 'JPEG') out.push('  magick "' + file + '" ' + (horiz ? '-flop ' : '') + (vert ? '-flip ' : '') + '-quality 90 "' + outFile + '"');
      out.push('');
      out.push(sub('FFMPEG AND OTHER TOOLS'));
      const filters = [];
      if (horiz) filters.push('hflip');
      if (vert) filters.push('vflip');
      out.push('  ffmpeg -i "' + file + '" -vf "' + filters.join(',') + '" -frames:v 1 "' + outFile + '"');
      out.push('  gifsicle --unoptimize ' + (horiz ? '--flip-horizontal ' : '') + (vert ? '--flip-vertical ' : '') + '-o "' + outFile + '" "' + file + '"     # animated GIF');
      out.push('  # Python, no re-compression of pixels:');
      out.push('  from PIL import Image; im = Image.open("' + file + '"); im.transpose(Image.' + (horiz && vert ? 'ROTATE_180' : horiz ? 'FLIP_LEFT_RIGHT' : 'FLIP_TOP_BOTTOM') + ').save("' + outFile + '")');
      out.push('  # CSS, if the flip only has to happen on a web page:');
      out.push('  .mirrored { transform: ' + (horiz && vert ? 'rotate(180deg)' : horiz ? 'scaleX(-1)' : 'scaleY(-1)') + '; }');
      out.push('');
      out.push(sub('PRE-FLIGHT CHECKS'));
      out.push('  1. Flip it twice and compare against the original; any difference means the tool resampled.');
      out.push('     magick compare -metric AE "' + file + '" "' + base + '-doubled.' + ext + '" null:   # expect 0');
      out.push('  2. Look for text, logos, number plates and timestamps: after a mirror they read backwards.');
      out.push('  3. Re-check skin tones and shadows: a mirror changes which side the light comes from, which reads as "off" on faces.');
      out.push('  4. Keep the unflipped original next to it; a mirrored portrait is a different photo to a viewer.');
      out.push('');
      out.push(sub('WHEN A MIRROR IS THE POINT'));
      out.push('  Iron-on transfer   The print must be mirrored so it reads correctly once pressed onto fabric.');
      out.push('  Screen printing    Same rule for any transfer or stencil where the ink touches the back of the artwork.');
      out.push('  Reflection shots   Mirroring the subject makes a flat, symmetric product shot look like a reflection.');
      out.push('  Selfies            Phone front cameras already mirror; flipping back matches what you saw on screen.');
      out.push('  Tidying a layout   Flipping brings a subject\'s gaze or a product\'s front back toward the headline.');
      out.push('');
      out.push('No file is read here: the numbers come from the dimensions you typed, and the commands run locally.');
      return out.join('\n');
    }
  });

  /* ================================================================
     66. GIF Compressor
     ================================================================ */
  add({
    id: 'gif-compressor',
    name: 'GIF Compressor',
    group: 'Image Tools',
    desc: 'Work out the scale, palette and frame rate a GIF needs to hit a byte budget, then generate the exact ffmpeg and gifsicle passes.',
    fields: [
      { k: 'file', l: 'GIF file name', t: 'text', v: 'reaction.gif' },
      { k: 'w', l: 'Width (px)', t: 'number', v: '640' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '360' },
      { k: 'frames', l: 'Frame count', t: 'number', v: '96' },
      { k: 'fps', l: 'Current frame rate (fps)', t: 'number', v: '24' },
      { k: 'size', l: 'Current size (MB)', t: 'number', v: '8.4' },
      { k: 'target', l: 'Target size (MB)', t: 'number', v: '2' },
      { k: 'colors', l: 'Palette size', t: 'select', v: '128 colours', opts: ['256 colours', '128 colours', '64 colours', '32 colours'], o: ['256 colours', '128 colours', '64 colours', '32 colours'] },
      { k: 'dither', l: 'Dithering', t: 'select', v: 'Floyd-Steinberg', opts: ['Floyd-Steinberg', 'Bayer 8x8', 'None'], o: ['Floyd-Steinberg', 'Bayer 8x8', 'None'] }
    ],
    run(v) {
      const file = uStr(v.file) || 'animation.gif';
      const w = intN(v.w, 8, 4000, 640);
      const h = intN(v.h, 8, 4000, 360);
      const frames = intN(v.frames, 1, 20000, 96);
      const fps = clampN(v.fps, 1, 50, 24);
      const cur = clampN(v.size, 0.01, 500, 8.4);
      const tgt = clampN(v.target, 0.01, 500, 2);
      const colors = intN(String(v.colors || '128').replace(/[^0-9]/g, ''), 2, 256, 128);
      const dither = uStr(v.dither) || 'Floyd-Steinberg';
      const dName = dither.indexOf('Floyd') === 0 ? 'floyd_steinberg' : dither.indexOf('Bayer') === 0 ? 'bayer:bayer_scale=3' : 'none';
      const dur = frames / fps;
      const curB = cur * 1024 * 1024;
      const tgtB = tgt * 1024 * 1024;
      const pxFrame = w * h;
      const bpp = curB * 8 / (pxFrame * frames);
      const bytesPerPx = curB / (pxFrame * frames);
      /* rough model: bytes per pixel scales with palette size and dithering */
      const kPal = Math.pow(colors / 256, 0.45) * (dither.indexOf('None') === 0 ? 0.82 : 1);
      const kCur = Math.max(0.03, bytesPerPx);
      const kUnit = kCur / Math.max(0.2, Math.pow(colors / 256, 0.45));
      const est = (scale, c, k) => frames * (w * scale) * (h * scale) * k * Math.pow(c / 256, 0.45) * (dither.indexOf('None') === 0 ? 0.82 : 1);
      const fitScale = Math.sqrt(tgtB / Math.max(1, frames * pxFrame * kUnit * kPal));
      const scale = clamp(fitScale, 0.15, 1);
      const nW = Math.max(8, Math.round(w * scale / 2) * 2);
      const nH = Math.max(8, Math.round(h * scale / 2) * 2);
      const out = [];
      out.push(head('GIF COMPRESSION PLAN'));
      out.push(kv('File', file));
      out.push(kv('Canvas', w + ' x ' + h + ' px  (' + nf(pxFrame / 1e6, 2) + ' MP per frame)'));
      out.push(kv('Frames / rate', frames + ' frames at ' + nf(fps, 2) + ' fps'));
      out.push(kv('Duration', nf(dur, 2) + ' s  (' + nf(dur * 1000, 0) + ' ms, ' + nf(1000 / fps, 1) + ' ms per frame)'));
      out.push(kv('Current size', nf(cur, 2) + ' MB  (' + grp(curB, 0) + ' bytes, ' + nf(bytesPerPx, 3) + ' bytes per pixel)'));
      out.push(kv('Target size', nf(tgt, 2) + ' MB  (' + grp(tgtB, 0) + ' bytes)'));
      out.push(kv('Saving needed', (cur > tgt ? 'shrink to ' + nf(tgt / cur * 100, 1) + '% of the current bytes' : 'already inside the target')));
      out.push(kv('Budget per frame', grp(tgtB / frames, 0) + ' bytes  (' + nf(tgtB * 8 / (pxFrame * frames), 3) + ' bits per pixel)'));
      out.push('');
      out.push(sub('WHERE THE BYTES GO'));
      out.push('  Raw RGB frames       ' + grp(pxFrame * 3 * frames, 0) + ' bytes  (reference only, GIF never stores this)');
      out.push('  Indexed frames       ' + grp(pxFrame * frames, 0) + ' bytes  (one palette index per pixel, before LZW)');
      out.push('  Your file uses       ' + nf(bytesPerPx, 3) + ' of one indexed byte per pixel (' + pct(bytesPerPx, 0) + '), so LZW is already compressing');
      out.push('  Practical lever     ' + (scale < 0.99 ? 'scale to ' + nf(scale * 100, 0) + '% (' + nW + ' x ' + nH + ' px) is the single biggest win' : 'scale is already small; cut frames or colours instead'));
      out.push('');
      const rows = [['Scale', 'Canvas', 'Palette', 'Est. size', 'Fits target']];
      [1, 0.85, 0.7, 0.55, 0.4, 0.3].forEach((s) => {
        const sw = Math.max(8, Math.round(w * s / 2) * 2);
        const sh = Math.max(8, Math.round(h * s / 2) * 2);
        const e = est(s, colors, kUnit);
        rows.push([nf(s * 100, 0) + '%', sw + 'x' + sh, String(colors), nf(e / 1048576, 2) + ' MB', e <= tgtB ? 'yes' : 'no']);
      });
      out.push(sub('SCALE TRIALS AT ' + colors + ' COLOURS'));
      out.push(tab(rows, [7, 11, 9, 11, 11]));
      out.push('  Estimates are modelled from your current bytes-per-pixel and palette size; verify with the real encode.');
      out.push('');
      out.push(sub('TWO-PASS ENCODE (FFMPEG)'));
      out.push('  # pass 1: build a palette from the whole animation');
      out.push('  ffmpeg -i "' + file + '" -vf "fps=' + nf(Math.min(fps, 20), 2) + ',scale=' + nW + ':' + nH + ':flags=lanczos,palettegen=max_colors=' + colors + ':stats_mode=diff" palette.png');
      out.push('  # pass 2: apply it with the dithering you chose');
      out.push('  ffmpeg -i "' + file + '" -i palette.png -lavfi "fps=' + nf(Math.min(fps, 20), 2) + ',scale=' + nW + ':' + nH + ':flags=lanczos [v]; [v][1:v] paletteuse=dither=' + dName + ':diff_mode=rectangle" -loop 0 out.gif');
      out.push('  # one-shot variant when you cannot keep the palette file');
      out.push('  ffmpeg -i "' + file + '" -vf "fps=' + nf(Math.min(fps, 20), 2) + ',scale=' + nW + ':' + nH + ':flags=lanczos,split[a][b];[a]palettegen=max_colors=' + colors + ':stats_mode=diff[p];[b][p]paletteuse=dither=' + dName + '" -loop 0 out.gif');
      out.push('');
      out.push(sub('SIZE TRIM (GIFSICLE)'));
      out.push('  gifsicle -O3 --colors ' + colors + ' --lossy=60 "' + file + '" -o out.gif');
      out.push('  # step the lossy value up until it just fits; each run is fast');
      out.push('  for L in 40 60 80 100 140 180; do gifsicle -O3 --lossy=$L --colors ' + colors + ' "' + file + '" -o "out-$L.gif"; done; ls -l out-*.gif');
      out.push('  gifsicle -O3 --resize ' + nW + 'x' + nH + ' --colors ' + colors + ' --lossy=80 "' + file + '" -o out.gif');
      out.push('');
      out.push(sub('PLATFORM LIMITS TO HIT'));
      out.push('  Slack message         No hard per-image cap on most plans, but keep it under ~5 MB; 2 MB loads everywhere.');
      out.push('  Discord free upload   10 MB, and it will not animate a GIF above the plan limit: aim for ' + nf(Math.min(cur, tgt), 2) + ' MB here.');
      out.push('  Twitch emotes/panels   Emotes are static or animated but tiny: 112x112 or 56x56 px, well under 1 MB.');
      out.push('  Email clients         Assume 1 MB is the safe ceiling, and many clients show only the first frame.');
      out.push('  Web page              Under 2 MB keeps a looping hero from dominating a mobile data budget.');
      out.push('');
      out.push(sub('IF IT STILL WILL NOT FIT'));
      out.push('  1. Drop frames: ' + frames + ' frames at ' + nf(fps, 1) + ' fps can become ' + Math.max(2, Math.round(frames * 0.6)) + ' frames at ' + nf(fps * 0.6, 1) + ' fps and stay legible.');
      out.push('  2. Cut the loop: trim the last ' + Math.max(1, Math.round(frames * 0.15)) + ' frames if the tail repeats the head.');
      out.push('  3. Use ' + (colors > 64 ? '64' : '32') + ' colours with Bayer dithering: flat graphics survive, gradients band.');
      out.push('  4. If the platform allows it, ship an MP4 or WebM instead. The same clip is usually 5-10x smaller.');
      out.push('     ffmpeg -i "' + file + '" -movflags +faststart -pix_fmt yuv420p -vf "scale=' + nW + ':' + nH + '" out.mp4');
      out.push('  5. Never crop the punchline to save bytes: reduce the canvas before you reduce the frame count.');
      out.push('');
      out.push('Nothing is uploaded: this is arithmetic on your numbers plus the commands to run locally.');
      return out.join('\n');
    }
  });

  /* ================================================================
     67. GIF Maker
     ================================================================ */
  add({
    id: 'gif-maker',
    name: 'GIF Maker',
    group: 'Image Tools',
    desc: 'Turn a folder of stills into an animation: frame timing that GIF can actually store, loop settings, size estimate and the build commands.',
    fields: [
      { k: 'count', l: 'Number of images', t: 'number', v: '24' },
      { k: 'w', l: 'Output width (px)', t: 'number', v: '800' },
      { k: 'h', l: 'Output height (px)', t: 'number', v: '450' },
      { k: 'fps', l: 'Target frame rate (fps)', t: 'number', v: '12' },
      { k: 'loop', l: 'Loop behaviour', t: 'select', v: 'Loop forever', opts: ['Loop forever', 'Play once', 'Loop 3 times', 'Ping-pong (forward then back)'], o: ['Loop forever', 'Play once', 'Loop 3 times', 'Ping-pong (forward then back)'] },
      { k: 'colors', l: 'Palette size', t: 'select', v: '256 colours', opts: ['256 colours', '128 colours', '64 colours'], o: ['256 colours', '128 colours', '64 colours'] },
      { k: 'src', l: 'Source pattern', t: 'text', v: 'frames/f%04d.png' }
    ],
    run(v) {
      const count = intN(v.count, 1, 20000, 24);
      const w = intN(v.w, 8, 4000, 800);
      const h = intN(v.h, 8, 4000, 450);
      const fps = clampN(v.fps, 1, 50, 12);
      const loop = uStr(v.loop) || 'Loop forever';
      const colors = intN(String(v.colors || '256').replace(/[^0-9]/g, ''), 2, 256, 256);
      const src = uStr(v.src) || 'frames/f%04d.png';
      const ping = loop.indexOf('Ping') === 0;
      const frames = ping ? Math.max(2, count * 2 - 2) : count;
      const cs = Math.max(1, Math.round(100 / fps));
      const realFps = 100 / cs;
      const ms = cs * 10;
      const totalMs = frames * ms;
      const loopArg = loop.indexOf('once') > 0 ? '-loop -1' : loop.indexOf('3 times') > 0 ? '-loop 2' : '-loop 0';
      const loopNetscape = loop.indexOf('once') > 0 ? 'no repeat extension' : loop.indexOf('3 times') > 0 ? 'loop count 3' : 'loop count 0 (forever)';
      const pxFrame = w * h;
      const estB = frames * pxFrame * 0.30 * Math.pow(colors / 256, 0.45);
      const g = gcd(w, h);
      const out = [];
      out.push(head('GIF BUILD PLAN'));
      out.push(kv('Images in', String(count)));
      out.push(kv('Frames out', String(frames) + (ping ? '  (forward ' + count + ' then back ' + (count - 2) + ')' : '')));
      out.push(kv('Canvas', w + ' x ' + h + ' px  (' + nf(w / h, 3) + ':1, ' + (w / g) + ':' + (h / g) + ')'));
      out.push(kv('Requested rate', nf(fps, 2) + ' fps'));
      out.push(kv('Storable rate', nf(realFps, 2) + ' fps  (' + cs + ' hundredths of a second per frame)'));
      out.push(kv('Frame delay', ms + ' ms'));
      out.push(kv('Total duration', nf(totalMs / 1000, 2) + ' s'));
      out.push(kv('Loop', loop + '  (' + loopNetscape + ')'));
      out.push(kv('Palette', colors + ' colours'));
      out.push('');
      out.push(sub('TIMING REALITY CHECK'));
      out.push('  GIF stores each delay in hundredths of a second, so only delays of 10 ms are exact.');
      if (Math.abs(realFps - fps) > 0.05) {
        out.push('  ' + nf(fps, 2) + ' fps would need ' + nf(100 / fps, 2) + ' hundredths; rounded to ' + cs + ' the clip runs at ' + nf(realFps, 2) + ' fps.');
        out.push('  Pick ' + nf(realFps, 2) + ' fps (delay ' + ms + ' ms) or ' + (cs + 1) + ' hundredths (' + nf(100 / (cs + 1), 2) + ' fps) for exact timing.');
      } else {
        out.push('  ' + nf(fps, 2) + ' fps lands on exactly ' + cs + ' hundredths, so the timing is exact.');
      }
      if (ms <= 20) out.push('  Warning: delays of 10-20 ms are clamped to 100 ms by several browsers, which makes the clip crawl. 12-25 fps is the safe band.');
      out.push('  Frames needed for a target length: delay ' + ms + ' ms means ' + nf(1000 / ms, 2) + ' frames per second of video.');
      out.push('');
      out.push(sub('SIZE ESTIMATE'));
      out.push(kv('Pixels per frame', grp(pxFrame)));
      out.push(kv('Total indexed pixels', grp(pxFrame * frames)));
      out.push(kv('Expected size', nf(estB / 1048576, 2) + ' MB  (rough; motion and dithering swing it 2x either way)'));
      out.push(kv('Half the width', nf(estB / 4 / 1048576, 2) + ' MB at ' + Math.round(w / 2) + ' x ' + Math.round(h / 2)));
      out.push('');
      out.push(sub('FFMPEG BUILD'));
      out.push('  # pass 1: a palette from every frame keeps colours stable across the loop');
      out.push('  ffmpeg -framerate ' + nf(realFps, 2) + ' -i "' + src + '" -vf "scale=' + w + ':' + h + ':flags=lanczos,palettegen=max_colors=' + colors + ':stats_mode=full" palette.png');
      out.push('  # pass 2: the GIF itself');
      out.push('  ffmpeg -framerate ' + nf(realFps, 2) + ' -i "' + src + '" -i palette.png -lavfi "scale=' + w + ':' + h + ':flags=lanczos [v]; [v][1:v] paletteuse=dither=floyd_steinberg" ' + loopArg + ' out.gif');
      if (ping) {
        out.push('  # ping-pong: forward frames then the reversed middle, no duplicated ends');
        out.push('  ffmpeg -framerate ' + nf(realFps, 2) + ' -i "' + src + '" -filter_complex "[0:v]split[a][b];[b]reverse,trim=start_frame=1:end_frame=' + (count - 1) + ',setpts=PTS-STARTPTS[r];[a][r]concat=n=2:v=1[out]" -map "[out]" -loop 0 -y pingpong.gif');
      }
      out.push('');
      out.push(sub('OTHER ROUTES'));
      out.push('  ImageMagick, images already sized:');
      out.push('  magick -delay ' + cs + ' -dispose background ' + (loop.indexOf('once') > 0 ? '-loop 1 ' : '-loop 0 ') + '-layers OptimizePlus out.gif *.png');
      out.push('  gifsicle, adding loop control to an existing GIF:');
      out.push('  gifsicle -b out.gif --loopcount=' + (loop.indexOf('once') > 0 ? '1' : loop.indexOf('3 times') > 0 ? '3' : 'forever') + ' -O3');
      out.push('  # check what really got written');
      out.push('  gifsicle --info out.gif | head -20');
      out.push('');
      out.push(sub('FRAME PREP CHECKLIST'));
      out.push('  All frames the same pixel size before encoding, or ffmpeg will drift or fail.');
      out.push('  Name frames with a zero-padded counter (f0001.png) so the numeric order is the sort order.');
      out.push('  Odd dimensions downscale with artefacts; use even numbers (' + (w % 2 === 0 ? w + ' is fine' : 'round to ' + (w - 1)) + ').');
      out.push('  Trim the first and last frame if they duplicate: a held frame reads as a stutter.');
      out.push('  For a seamless loop the last frame must lead back into the first, not repeat it.');
      out.push('  Check the result on a phone: ' + nf(estB / 1048576, 2) + ' MB and ' + nf(totalMs / 1000, 1) + ' s is what a chat app will show.');
      out.push('');
      out.push('All arithmetic is local; nothing is encoded or uploaded here.');
      return out.join('\n');
    }
  });

  /* ================================================================
     68. GIF Speed Changer
     ================================================================ */
  add({
    id: 'gif-speed-changer',
    name: 'GIF Speed Changer',
    group: 'Image Tools',
    desc: 'Retime an animation by an exact multiplier: new frame delay, true duration, GIF rounding limits and the commands to apply it.',
    fields: [
      { k: 'file', l: 'GIF file name', t: 'text', v: 'loop.gif' },
      { k: 'frames', l: 'Frame count', t: 'number', v: '40' },
      { k: 'delay', l: 'Current delay per frame (ms)', t: 'number', v: '80' },
      { k: 'speed', l: 'Speed multiplier', t: 'number', v: '2' },
      { k: 'mode', l: 'Apply to', t: 'select', v: 'Every frame', opts: ['Every frame', 'Whole timeline (keep frame count)'], o: ['Every frame', 'Whole timeline (keep frame count)'] }
    ],
    run(v) {
      const file = uStr(v.file) || 'animation.gif';
      const frames = intN(v.frames, 1, 20000, 40);
      const delay = clampN(v.delay, 10, 10000, 80);
      const speed = clampN(v.speed, 0.05, 20, 2);
      const mode = uStr(v.mode) || 'Every frame';
      const curCs = Math.max(1, Math.round(delay / 10));
      const curMs = curCs * 10;
      const wantedCs = curCs / speed;
      const newCs = clamp(Math.round(wantedCs), 1, 1000);
      const newMs = newCs * 10;
      const realSpeed = curMs / newMs;
      const curTotal = frames * curMs;
      const newTotal = frames * newMs;
      const out = [];
      out.push(head('GIF RETIME PLAN'));
      out.push(kv('File', file));
      out.push(kv('Frames', String(frames)));
      out.push(kv('Current delay', curMs + ' ms  (' + curCs + ' hundredths, ' + nf(1000 / curMs, 2) + ' fps)'));
      out.push(kv('Requested speed', nf(speed, 2) + 'x'));
      out.push(kv('New delay', newMs + ' ms  (' + newCs + ' hundredths, ' + nf(1000 / newMs, 2) + ' fps)'));
      out.push(kv('Actual speed', nf(realSpeed, 3) + 'x' + (Math.abs(realSpeed - speed) > 0.01 ? '  (quantised to the 10 ms grid)' : '  (exact)')));
      out.push(kv('Duration', nf(curTotal / 1000, 2) + ' s -> ' + nf(newTotal / 1000, 2) + ' s'));
      out.push(kv('Frame count', String(frames) + ' before and after'));
      out.push(kv('Motion quality', speed > 1 ? 'Dropping frames is not required: each frame just shows for less time' : 'Slower playback shows the same frames for longer; the loop gets smoother, not smoother motion'));
      out.push('');
      out.push(sub('MULTIPLIER TABLE'));
      const rows = [['Speed', 'Delay', 'Effective fps', 'Duration', 'Note']];
      [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4].forEach((s) => {
        const cs2 = clamp(Math.round(curCs / s), 1, 1000);
        const ms2 = cs2 * 10;
        rows.push([
          nf(s, 2) + 'x',
          ms2 + ' ms',
          nf(1000 / ms2, 2),
          nf(frames * ms2 / 1000, 2) + ' s',
          ms2 < 20 ? 'browsers may clamp' : ms2 > 200 ? 'reads as a slideshow' : 'safe range'
        ]);
      });
      out.push(tab(rows, [7, 9, 14, 10, -20]));
      out.push('');
      out.push(sub('GIFSICLE (FASTEST, LOSSLESS RETIME)'));
      out.push('  gifsicle --delay=' + newCs + ' "' + file + '" -o retimed.gif');
      out.push('  # every frame at the same delay, then re-optimise');
      out.push('  gifsicle -b --delay=' + newCs + ' -O3 "' + file + '"');
      out.push('  # uneven timings: rewrite them in order');
      out.push('  gifsicle --delay=' + newCs + ' --delay=' + (newCs + 1) + ' --delay=' + Math.max(1, newCs - 1) + ' "' + file + '" -o retimed.gif');
      out.push('  gifsicle --info "' + file + '" | grep -i delay | head -5');
      out.push('');
      out.push(sub('FFMPEG (WHEN YOU ALSO WANT TO RESCALE OR RE-PALETTE)'));
      const pts = nf(1 / speed, 4);
      out.push('  # multiply the presentation timestamps, then rebuild the palette');
      out.push('  ffmpeg -i "' + file + '" -vf "setpts=' + pts + '*PTS,split[a][b];[a]palettegen[p];[b][p]paletteuse" -loop 0 retimed.gif');
      out.push('  # force an exact frame rate instead of retiming');
      out.push('  ffmpeg -i "' + file + '" -vf "fps=' + nf(1000 / newMs, 2) + ',split[a][b];[a]palettegen[p];[b][p]paletteuse" -loop 0 retimed.gif');
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      out.push('  magick "' + file + '" -coalesce -set delay ' + newCs + ' -loop 0 retimed.gif');
      out.push('  # drop every other frame for a 2x speed-up with fewer frames');
      out.push('  magick "' + file + '" -coalesce -delete 1--1 -set delay ' + Math.max(1, curCs * 2) + ' -loop 0 retimed.gif   # keeps frames 0,2,4,...');
      out.push('');
      out.push(sub('GOTCHAS'));
      out.push('  Delay of 1 hundredth (' + 10 + ' ms) is treated as 100 ms by several browsers and by some old players.');
      out.push('  Above 50 fps there is nothing to gain: the format cannot express it.');
      out.push('  Speeding up keeps the file size roughly the same; the pixel data is untouched.');
      out.push('  Slowing down can expose a duplicate frame at the loop point: trim it if you see a hitch.');
      if (mode.indexOf('timeline') > 0) {
        out.push('  Whole-timeline mode: with ' + frames + ' frames the clip must last ' + nf(newTotal / 1000, 2) + ' s, so the per-frame delay of ' + newMs + ' ms is the only way to hit it without dropping frames.');
      }
      out.push('');
      out.push('Nothing is uploaded: the delay maths runs here, the retime runs on your machine.');
      return out.join('\n');
    }
  });

  /* ================================================================
     69. GIF Splitter
     ================================================================ */
  add({
    id: 'gif-splitter',
    name: 'GIF Splitter',
    group: 'Image Tools',
    desc: 'Extract frames from an animated GIF as individual images: naming, timestamps, disk estimate and the coalesce commands that avoid torn frames.',
    fields: [
      { k: 'file', l: 'GIF file name', t: 'text', v: 'sticker.gif' },
      { k: 'frames', l: 'Frame count', t: 'number', v: '60' },
      { k: 'fps', l: 'Frame rate (fps)', t: 'number', v: '15' },
      { k: 'w', l: 'Width (px)', t: 'number', v: '480' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '480' },
      { k: 'mode', l: 'Extract', t: 'select', v: 'Every frame', opts: ['Every frame', 'Every Nth frame', 'Frame range', 'Split into chunks'], o: ['Every frame', 'Every Nth frame', 'Frame range', 'Split into chunks'] },
      { k: 'n', l: 'N (step or chunk size)', t: 'number', v: '3' },
      { k: 'fmt', l: 'Frame format', t: 'select', v: 'PNG', opts: ['PNG', 'JPEG', 'WebP', 'TIFF'], o: ['PNG', 'JPEG', 'WebP', 'TIFF'] }
    ],
    run(v) {
      const file = uStr(v.file) || 'animation.gif';
      const frames = intN(v.frames, 1, 20000, 60);
      const fps = clampN(v.fps, 0.5, 50, 15);
      const w = intN(v.w, 8, 4000, 480);
      const h = intN(v.h, 8, 4000, 480);
      const mode = uStr(v.mode) || 'Every frame';
      const n = intN(v.n, 1, 500, 3);
      const fmt = uStr(v.fmt) || 'PNG';
      const ext = fmt.toLowerCase() === 'jpeg' ? 'jpg' : fmt.toLowerCase();
      const ms = 1000 / fps;
      const digits = Math.max(4, String(frames).length);
      const idx = [];
      if (mode.indexOf('Every Nth') === 0) {
        for (let i = 0; i < frames; i += n) idx.push(i);
      } else if (mode.indexOf('range') > 0) {
        const span = Math.min(n, frames);
        for (let i = 0; i < span; i++) idx.push(i);
      } else if (mode.indexOf('chunks') > 0) {
        for (let i = 0; i < Math.min(n, frames); i++) idx.push(i);
      } else {
        for (let i = 0; i < frames; i++) idx.push(i);
      }
      const outCount = mode.indexOf('chunks') > 0 ? Math.ceil(frames / n) : idx.length;
      const perFile = mode.indexOf('chunks') > 0 ? n : 1;
      const bytesPer = w * h * (fmt === 'JPEG' ? 0.45 : fmt === 'WebP' ? 0.55 : 1.35);
      const out = [];
      out.push(head('GIF SPLIT PLAN'));
      out.push(kv('File', file));
      out.push(kv('Animation', w + ' x ' + h + ' px, ' + frames + ' frames, ' + nf(fps, 2) + ' fps'));
      out.push(kv('Frame delay', nf(ms, 1) + ' ms  (' + nf(Math.round(ms / 10), 0) + ' hundredths)'));
      out.push(kv('Total duration', nf(frames * ms / 1000, 2) + ' s'));
      out.push(kv('Mode', mode + (mode.indexOf('Every frame') === 0 ? '' : '  (N = ' + n + ')')));
      out.push(kv('Files to write', String(outCount) + ' x ' + fmt + '  (' + (mode.indexOf('chunks') > 0 ? 'up to ' + perFile + ' frames each' : 'one frame each') + ')'));
      out.push(kv('Name pattern', 'frame_%0' + digits + 'd.' + ext));
      out.push(kv('Disk estimate', nf(outCount * bytesPer * (mode.indexOf('chunks') > 0 ? perFile : 1) / 1048576, 1) + ' MB  (rough)'));
      out.push('');
      out.push(sub('TIMELINE'));
      const rows = [['#', 'Time (s)', 'Delay (ms)', 'File']];
      const show = idx.slice(0, 10);
      show.forEach((i) => rows.push([String(i + 1), nf(i * ms / 1000, 2), nf(ms, 1), 'frame_' + String(i + 1).padStart(digits, '0') + '.' + ext]));
      if (idx.length > 10) {
        rows.push(['...', '...', '...', '...']);
        const last = idx[idx.length - 1];
        rows.push([String(last + 1), nf(last * ms / 1000, 2), nf(ms, 1), 'frame_' + String(last + 1).padStart(digits, '0') + '.' + ext]);
      }
      out.push(tab(rows, [8, 10, 12, -18]));
      out.push('');
      out.push(sub('FFMPEG'));
      if (mode.indexOf('chunks') > 0) {
        out.push('  # chunk ' + n + ' frames into separate short GIFs (segment the time axis)');
        out.push('  ffmpeg -i "' + file + '" -vf "split[a][b];[a]palettegen[p];[b][p]paletteuse" -f segment -segment_time ' + nf(n * ms / 1000, 3) + ' -reset_timestamps 1 chunk_%03d.gif');
      } else {
        const step = mode.indexOf('Every Nth') === 0 ? ',select=\'not(mod(n\\,' + n + '))\'' : '';
        out.push('  # one image per frame, no duplicated frames written');
        out.push('  mkdir -p frames && ffmpeg -i "' + file + '" -vsync 0 "frames/frame_%0' + digits + 'd.png"');
        if (step) out.push('  # keep every ' + n + 'th frame only');
        if (step) out.push('  mkdir -p frames && ffmpeg -i "' + file + '" -vf "select=\'not(mod(n\\,' + n + '))\',setpts=N/FRAME_RATE/TB" -vsync 0 "frames/frame_%0' + digits + 'd.png"');
        out.push('  # a specific range: frames 1-10 means start at 0 s for ' + nf(10 * ms / 1000, 2) + ' s');
        out.push('  ffmpeg -i "' + file + '" -vf "trim=start_frame=0:end_frame=' + Math.min(10, frames) + ',setpts=PTS-STARTPTS" -vsync 0 "frames/range_%0' + digits + 'd.png"');
      }
      out.push('');
      out.push(sub('GIFSICLE AND IMAGEMAGICK'));
      out.push('  gifsicle --unoptimize --explode "' + file + '"        # writes ' + file.replace(/\.gif$/i, '') + '.gif.NNN');
      out.push('  magick "' + file + '" -coalesce "frame_%0' + digits + 'd.' + ext + '"');
      if (fmt === 'JPEG') out.push('  # JPEG has no transparency: flatten onto white first');
      if (fmt === 'JPEG') out.push('  magick "' + file + '" -coalesce -background white -alpha remove -alpha off "frame_%0' + digits + 'd.jpg"');
      out.push('  # contact sheet of the whole animation');
      out.push('  magick montage "' + file + '" -coalesce -tile 5x -geometry 160x160+4+4 sheet.png');
      out.push('');
      out.push(sub('WHY COALESCE MATTERS'));
      out.push('  GIF frames may store only the pixels that changed since the previous one, plus a smaller bounding box.');
      out.push('  Reading frames raw gives you partially transparent, offset rectangles instead of full pictures.');
      out.push('  -coalesce (or gifsicle --unoptimize) rebuilds full canvases; always use it before cropping, splitting or exporting.');
      out.push('  After editing, re-optimise: gifsicle -O3 --careful -o out.gif frame_*.png');
      out.push('');
      out.push(sub('PUT IT BACK TOGETHER'));
      out.push('  ffmpeg -framerate ' + nf(fps, 2) + ' -i "frames/frame_%0' + digits + 'd.' + ext + '" -vf "split[a][b];[a]palettegen[p];[b][p]paletteuse" -loop 0 rebuilt.gif');
      out.push('  gifsicle --delay ' + Math.max(1, Math.round(ms / 10)) + ' --loopcount=forever frame_*.png -o rebuilt.gif');
      out.push('');
      out.push('Nothing is decoded here: the frame map and commands are computed from your numbers and run locally.');
      return out.join('\n');
    }
  });

  /* ================================================================
     70. Halftone Image Generator
     ================================================================ */
  add({
    id: 'halftone-image-generator',
    name: 'Halftone Image Generator',
    group: 'Image Tools',
    desc: 'Design a real halftone screen: cell counts, lines per inch, plate angles and a tone-to-dot-size table, with commands that render it.',
    fields: [
      { k: 'file', l: 'Source image', t: 'text', v: 'portrait.jpg' },
      { k: 'w', l: 'Width (px)', t: 'number', v: '2400' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '3000' },
      { k: 'pitch', l: 'Cell pitch (px)', t: 'number', v: '8' },
      { k: 'dpi', l: 'Output resolution (dpi)', t: 'number', v: '300' },
      { k: 'angle', l: 'Screen angle (deg)', t: 'number', v: '45' },
      { k: 'shape', l: 'Dot shape', t: 'select', v: 'Round', opts: ['Round', 'Square', 'Line', 'Cross'], o: ['Round', 'Square', 'Line', 'Cross'] },
      { k: 'mode', l: 'Separation', t: 'select', v: 'CMYK four plates', opts: ['Grayscale', 'Duotone two plates', 'CMYK four plates'], o: ['Grayscale', 'Duotone two plates', 'CMYK four plates'] }
    ],
    run(v) {
      const file = uStr(v.file) || 'image.jpg';
      const w = intN(v.w, 16, 40000, 2400);
      const h = intN(v.h, 16, 40000, 3000);
      const pitch = clampN(v.pitch, 2, 200, 8);
      const dpi = intN(v.dpi, 36, 2400, 300);
      const angle = ((clampN(v.angle, -180, 180, 45) % 180) + 180) % 180;
      const shape = uStr(v.shape) || 'Round';
      const mode = uStr(v.mode) || 'CMYK four plates';
      const cellsX = Math.floor(w / pitch);
      const cellsY = Math.floor(h / pitch);
      const dots = cellsX * cellsY;
      const lpi = dpi / pitch;
      const coveredX = cellsX * pitch;
      const coveredY = cellsY * pitch;
      const maxD = pitch * 0.98;
      const tones = [5, 10, 25, 50, 75, 90, 95];
      const sizeFor = (c) => {
        const f = clamp(c / 100, 0, 1);
        if (shape === 'Square') return pitch * Math.sqrt(f) + ' px square';
        if (shape === 'Line') return nf(pitch * f, 2) + ' px stroke, ' + nf(pitch * (1 - f), 2) + ' px gap';
        if (shape === 'Cross') return nf(pitch * Math.sqrt(f) * 0.95, 2) + ' px arms';
        return nf(pitch * Math.sqrt(f), 2) + ' px across';
      };
      let plates = [];
      if (mode.indexOf('CMYK') === 0) {
        plates = [
          ['Black (K)', ((angle) % 180).toFixed(1)],
          ['Magenta (M)', ((angle + 30) % 180).toFixed(1)],
          ['Cyan (C)', ((angle + 150) % 180).toFixed(1)],
          ['Yellow (Y)', ((angle + 135) % 180).toFixed(1)]
        ];
      } else if (mode.indexOf('Duotone') === 0) {
        plates = [['Plate 1 (K)', angle.toFixed(1)], ['Plate 2 (spot)', ((angle + 30) % 180).toFixed(1)]];
      } else {
        plates = [['Single gray', angle.toFixed(1)]];
      }
      const out = [];
      out.push(head('HALFTONE SCREEN PLAN'));
      out.push(kv('Source', file + '  (' + w + ' x ' + h + ' px)'));
      out.push(kv('Cell pitch', nf(pitch, 2) + ' px  (' + nf(pitch / dpi * 25.4, 3) + ' mm on paper at ' + dpi + ' dpi)'));
      out.push(kv('Screen ruling', nf(lpi, 1) + ' lpi  (' + nf(lpi / 2.54, 1) + ' lines per cm)'));
      out.push(kv('Cells across', grp(cellsX) + '  (' + nf(coveredX / w * 100, 1) + '% of the width)'));
      out.push(kv('Cells down', grp(cellsY) + '  (' + nf(coveredY / h * 100, 1) + '% of the height)'));
      out.push(kv('Total dots', grp(dots)));
      out.push(kv('Largest dot', nf(maxD, 2) + ' px  (solid coverage)'));
      out.push(kv('Print size', pxmm(w, dpi) + ' x ' + pxmm(h, dpi) + ' mm  (' + nf(w / dpi, 2) + ' x ' + nf(h / dpi, 2) + ' in)'));
      out.push(kv('Plates', String(plates.length) + '  (' + mode + ')'));
      out.push('');
      out.push(sub('IS THIS RULING SENSIBLE?'));
      if (lpi > 150) out.push('  ' + nf(lpi, 0) + ' lpi is very fine for ' + dpi + ' dpi. Below about 1.5 px per dot the cell cannot hold a shape, and any rasteriser will alias.');
      else if (lpi < 25) out.push('  ' + nf(lpi, 0) + ' lpi is coarse: dots will be clearly visible at reading distance, which is the comic-book look but not a photo.');
      else out.push('  ' + nf(lpi, 0) + ' lpi is a workable screen at ' + dpi + ' dpi: about ' + nf(pitch, 1) + ' px per cell, enough for a round dot to render cleanly.');
      out.push('  A 4x4 px cell is the practical floor; 6-10 px gives round dots that survive JPEG.');
      out.push('  Pixels per cell must be a whole number if you want no seams: ' + pitch + ' px at ' + dpi + ' dpi is exact.');
      out.push(kv('Rounding leftover', (w - coveredX) + ' px across, ' + (h - coveredY) + ' px down (offcut, keep it out of the frame)'));
      out.push('');
      out.push(sub('TONE TO DOT SIZE'));
      const rows = [['Tone', 'Coverage', shape + ' dot', 'Area used']];
      tones.forEach((c) => {
        const d = shape === 'Line' ? pitch * c / 100 : pitch * Math.sqrt(c / 100);
        const area = shape === 'Line' ? c : clamp(c, 0, 100);
        rows.push([c + '%', nf(area, 0) + '%', sizeFor(c), bar(area / 100, 12)]);
      });
      out.push(tab(rows, [6, 10, -22, -14]));
      out.push('  Round dots grow as the square root of tone: doubling the printed area does not double the diameter.');
      out.push('  At 50% a round dot only covers 78.5% of the cell, which is why mid-greys print slightly light.');
      out.push('');
      out.push(sub('PLATE ANGLES'));
      const pr = [['Plate', 'Angle', 'Separation from first']];
      plates.forEach((p, i) => {
        const a = Number(p[1]);
        const d = Math.abs(a - Number(plates[0][1]));
        pr.push([p[0], p[1] + ' deg', nf(Math.min(d, 180 - d), 1) + ' deg']);
      });
      out.push(tab(pr, [-14, 10, 21]));
      out.push('  Keep every pair at least 30 degrees apart: closer angles beat against each other and print as a moire.');
      out.push('  Yellow is often left at 0 degrees because it carries so little contrast that its rosette is invisible.');
      out.push('  The classic set is C 15, M 75, Y 0, K 45. Rotating the whole set keeps the rosette shape and only re-aims the pattern.');
      out.push('');
      out.push(sub('FAST RASTER PREVIEW (IMAGEMAGICK)'));
      const map = pitch >= 7 ? 'h8x8a' : pitch >= 5 ? 'h6x6a' : 'h4x4a';
      out.push('  # clustered-dot threshold map: h4x4a, h6x6a and h8x8a are 4, 6 and 8 px cell screens');
      out.push('  magick "' + file + '" -colorspace Gray -resize ' + cellsX + 'x' + cellsY + '! -ordered-dither ' + map + ' -colors 2 -filter point -resize ' + (cellsX * pitch) + 'x' + (cellsY * pitch) + '! halftone.png');
      out.push('  # keep grey levels instead of binary dots for a softer proof');
      out.push('  magick "' + file + '" -colorspace Gray -resize ' + cellsX + 'x' + cellsY + '! -filter point -resize ' + (cellsX * pitch) + 'x' + (cellsY * pitch) + '! proof.png');
      if (plates.length > 1) {
        out.push('  # separate the plates, then halftone each one at its own angle');
        out.push('  magick "' + file + '" -colorspace CMYK -separate -set filename:plate "%d" "plate_%d.miff"');
        out.push('  for i in 0 1 2 3; do magick "plate_$i.miff" -rotate ' + plates[0][1] + ' -resize ' + cellsX + 'x' + cellsY + '! -ordered-dither ' + map + ' -rotate -' + plates[0][1] + ' "screen_$i.png"; done');
      }
      out.push('');
      out.push(sub('TRUE SCREENING WITH A RIP'));
      out.push('  Ghostscript can output real screened separations, which is what a printer wants:');
      out.push('  gs -q -dNOPAUSE -dBATCH -sDEVICE=tiffsep -r' + dpi + ' -sOutputFile=sep%d.tif in.pdf');
      out.push('  # then check ink coverage on each separation');
      out.push('  for f in sep*.tif; do magick "$f" -colorspace Gray -format "%f mean=%[fx:mean*100]\\n" info:; done');
      out.push('  In InDesign or Illustrator set the screen to ' + nf(lpi, 0) + ' lpi at ' + dpi + ' dpi output and let the RIP worry about angles.');
      out.push('');
      out.push(sub('CANVAS / SVG RECIPE FOR THE SAME SCREEN'));
      out.push('  For each cell: sample the luma L (0-255), coverage c = 1 - L/255, radius r = (' + nf(pitch, 2) + ' / 2) * sqrt(c).');
      out.push('  If r < 0.25 px print nothing; if c > 0.95 print a full ' + nf(pitch, 2) + ' px square instead of a dot.');
      out.push('  <svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"> ... <circle cx="' + nf(pitch / 2, 1) + '" cy="' + nf(pitch / 2, 1) + '" r="' + nf(maxD / 2, 2) + '"/> ...</svg>');
      out.push('  Rotate the whole grid with one transform: transform="rotate(' + angle + ')" on a group keeps every dot aligned.');
      out.push('');
      out.push(sub('PITFALLS'));
      out.push('  Screen angles and image detail interact: roof tiles, brickwork and fabric at the wrong angle produce obvious moire.');
      out.push('  JPEG is a bad output for dots: 8x8 block artefacts land exactly on the pattern. Use PNG or TIFF.');
      out.push('  Halftone dots below 1 px per cell turn into grey noise on screen but still print, so always proof at 100%.');
      out.push('  Total ink coverage above 300% floods on uncoated stock; drop the K plate or use a lighter black.');
      out.push('');
      out.push('Everything here is computed from your numbers; the source image is never read or uploaded.');
      return out.join('\n');
    }
  });

  /* ================================================================
     71. Image Annotator
     ================================================================ */
  add({
    id: 'image-annotator',
    name: 'Image Annotator',
    group: 'Image Tools',
    desc: 'Lay out labels, arrows, boxes and step numbers on a picture: measured text boxes, anchor coordinates and the draw commands to match.',
    fields: [
      { k: 'file', l: 'Image file', t: 'text', v: 'screenshot.png' },
      { k: 'w', l: 'Width (px)', t: 'number', v: '1600' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '900' },
      { k: 'text', l: 'Annotation text', t: 'text', v: 'Step 1: open Settings' },
      { k: 'style', l: 'Annotation style', t: 'select', v: 'Label with arrow', opts: ['Label only', 'Label with arrow', 'Box around detail', 'Circle around detail', 'Numbered step badges'], o: ['Label only', 'Label with arrow', 'Box around detail', 'Circle around detail', 'Numbered step badges'] },
      { k: 'pos', l: 'Anchor position', t: 'select', v: 'Top left', opts: ['Top left', 'Top right', 'Bottom left', 'Bottom right', 'Centre'], o: ['Top left', 'Top right', 'Bottom left', 'Bottom right', 'Centre'] },
      { k: 'fs', l: 'Font size (px)', t: 'number', v: '42' },
      { k: 'color', l: 'Text colour', t: 'text', v: '#ffffff' },
      { k: 'bg', l: 'Background behind the text', t: 'text', v: '#111827' },
      { k: 'sw', l: 'Stroke / arrow width (px)', t: 'number', v: '4' },
      { k: 'n', l: 'Number of annotations', t: 'number', v: '3' }
    ],
    run(v) {
      const file = uStr(v.file) || 'image.png';
      const w = intN(v.w, 16, 40000, 1600);
      const h = intN(v.h, 16, 40000, 900);
      const text = uStr(v.text) || 'Label';
      const style = uStr(v.style) || 'Label with arrow';
      const pos = uStr(v.pos) || 'Top left';
      const fs = clampN(v.fs, 6, 400, 42);
      const color = uStr(v.color) || '#ffffff';
      const bg = uStr(v.bg) || '#111827';
      const sw = clampN(v.sw, 1, 60, 4);
      const n = intN(v.n, 1, 20, 3);
      const cRGB = hex2rgb(color) || [255, 255, 255];
      const bRGB = hex2rgb(bg) || [17, 24, 39];
      const ratio = contrast(lum(cRGB[0], cRGB[1], cRGB[2]), lum(bRGB[0], bRGB[1], bRGB[2]));
      const advance = (ch) => {
        if (ch === ' ') return 0.28;
        if ('iljtfrI.,:;\'!|'.indexOf(ch) >= 0) return 0.30;
        if ('mwMW@%'.indexOf(ch) >= 0) return 0.88;
        if (ch >= '0' && ch <= '9') return 0.56;
        if (ch >= 'A' && ch <= 'Z') return 0.68;
        return 0.52;
      };
      let textW = 0;
      for (let i = 0; i < text.length; i++) textW += advance(text.charAt(i)) * fs;
      const padX = fs * 0.6;
      const padY = fs * 0.42;
      const boxW = Math.round(textW + padX * 2);
      const boxH = Math.round(fs * 1.22 + padY * 2);
      const margin = Math.round(Math.min(w, h) * 0.04);
      const lines = Math.max(1, Math.ceil(boxW / (w - margin * 2)));
      const perLine = Math.max(6, Math.floor(text.length / lines));
      const wrapped = wrapText(text, perLine);
      const widest = wrapped.reduce((m, l) => {
        let acc = 0;
        for (let i = 0; i < l.length; i++) acc += advance(l.charAt(i)) * fs;
        return Math.max(m, acc);
      }, 0);
      const wBoxW = Math.round(widest + padX * 2);
      const wBoxH = Math.round(wrapped.length * fs * 1.22 + padY * 2);
      let bx = margin;
      let by = margin;
      if (pos.indexOf('right') >= 0) bx = w - wBoxW - margin;
      if (pos.indexOf('Bottom') === 0) by = h - wBoxH - margin;
      if (pos.indexOf('Centre') === 0) { bx = Math.round((w - wBoxW) / 2); by = Math.round((h - wBoxH) / 2); }
      const tipX = clamp(bx + wBoxW + Math.round(w * 0.06), 0, w);
      const tipY = clamp(by + wBoxH + Math.round(h * 0.10), 0, h);
      const headSize = Math.max(6, sw * 3.5);
      const out = [];
      out.push(head('ANNOTATION LAYOUT'));
      out.push(kv('Image', file + '  (' + w + ' x ' + h + ' px)'));
      out.push(kv('Style', style));
      out.push(kv('Text', '"' + text + '"'));
      out.push(kv('Font size', fs + ' px  (' + nf(fs / (w / 1200), 1) + ' px equivalent on a 1200 px wide export)'));
      out.push(kv('Stroke width', sw + ' px'));
      out.push(kv('Colours', 'text ' + color.toUpperCase() + ' on ' + bg.toUpperCase()));
      out.push(kv('Contrast ratio', nf(ratio, 2) + ':1  ' + (ratio >= 4.5 ? 'AA text pass' : ratio >= 3 ? 'large text only' : 'too low, change one colour')));
      out.push('');
      out.push(sub('MEASURED TEXT BOX'));
      out.push(kv('Estimated text width', nf(textW, 0) + ' px  (' + text.length + ' characters, avg ' + nf(textW / Math.max(1, text.length), 1) + ' px per glyph)'));
      out.push(kv('Single-line box', boxW + ' x ' + boxH + ' px  (padding ' + nf(padX, 0) + ' px horizontal)'));
      out.push(kv('Fits the width', boxW + ' px of ' + (w - margin * 2) + ' px usable: ' + (boxW <= w - margin * 2 ? 'yes' : 'no, wrap into ' + wrapped.length + ' lines')));
      if (boxW > w - margin * 2) {
        out.push(kv('Wrapped box', wBoxW + ' x ' + wBoxH + ' px over ' + wrapped.length + ' lines'));
        out.push('  Wrapped text:');
        wrapped.forEach((l) => out.push('    ' + l));
        out.push('  Longest line at ' + Math.round(perLine) + ' characters keeps the box inside the frame.');
      }
      out.push(kv('Safe margin', margin + ' px from each edge (4% of the short side)'));
      out.push(kv('Box top-left', bx + ',' + by + ' px'));
      out.push(kv('Text baseline', (bx + Math.round(padX)) + ',' + (by + Math.round(padY + fs * 0.95)) + ' px for -annotate'));
      out.push('');
      out.push(sub('PLACEMENT'));
      out.push('  Panel     -fill "' + bg + '" -draw "rectangle ' + bx + ',' + by + ' ' + (bx + wBoxW) + ',' + (by + wBoxH) + '"');
      out.push('  Text      -fill "' + color + '" -pointsize ' + Math.round(fs) + ' -annotate +' + (bx + Math.round(padX)) + '+' + (by + Math.round(padY + fs * 0.95)) + ' "' + text.replace(/"/g, '\\"') + '"');
      if (style.indexOf('arrow') > 0) {
        const dx = tipX - (bx + Math.round(wBoxW / 2));
        const dy = tipY - (by + Math.round(wBoxH / 2));
        const len = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        const ux = dx / len;
        const uy = dy / len;
        const ax = bx + Math.round(wBoxW / 2);
        const ay = by + Math.round(wBoxH / 2);
        const hx = tipX - ux * headSize;
        const hy = tipY - uy * headSize;
        const px = -uy;
        const py = ux;
        out.push('  Arrow     from ' + ax + ',' + ay + ' to ' + tipX + ',' + tipY + ' (length ' + nf(len, 0) + ' px, head ' + nf(headSize, 1) + ' px)');
        out.push('            -stroke "' + color + '" -strokewidth ' + sw + ' -draw "line ' + ax + ',' + ay + ' ' + Math.round(hx) + ',' + Math.round(hy) + '"');
        out.push('            -draw "polygon ' + tipX + ',' + tipY + ' ' + Math.round(hx + px * headSize * 0.5) + ',' + Math.round(hy + py * headSize * 0.5) + ' ' + Math.round(hx - px * headSize * 0.5) + ',' + Math.round(hy - py * headSize * 0.5) + '"');
      }
      if (style.indexOf('Box') === 0) {
        out.push('  Box       -stroke "' + color + '" -strokewidth ' + sw + ' -fill none -draw "rectangle ' + (bx - sw * 3) + ',' + (by - sw * 3) + ' ' + (bx + wBoxW + sw * 3) + ',' + (by + wBoxH + sw * 3) + '"');
      }
      if (style.indexOf('Circle') === 0) {
        const cx = bx + Math.round(wBoxW / 2);
        const cy = by + Math.round(wBoxH / 2);
        out.push('  Circle    -stroke "' + color + '" -strokewidth ' + sw + ' -fill none -draw "circle ' + cx + ',' + cy + ' ' + (cx + Math.round(wBoxW * 0.62)) + ',' + cy + '"');
      }
      out.push('');
      out.push(sub('NUMBERED BADGES (' + n + ' STEPS)'));
      const badgeR = Math.max(10, Math.round(fs * 0.62));
      const gapY = Math.round(badgeR * 3.1);
      const startY = margin + badgeR;
      const rows = [['Step', 'Centre (x,y)', 'Radius', 'Label offset']];
      const perCol = Math.max(1, Math.min(n, Math.floor((h - margin * 2) / gapY)));
      for (let i = 0; i < n; i++) {
        const col = Math.floor(i / perCol);
        const row = i % perCol;
        const cx = margin + badgeR + col * Math.round(w * 0.42);
        const cy = startY + row * gapY;
        rows.push([String(i + 1), cx + ',' + cy, badgeR + ' px', (cx + Math.round(badgeR * 1.7)) + ',' + (cy + Math.round(fs * 0.35))]);
      }
      out.push(tab(rows, [6, -14, 8, -14]));
      out.push('  Badge command: -fill "' + color + '" -draw "circle ' + (margin + badgeR) + ',' + startY + ' ' + (margin + badgeR + badgeR) + ',' + startY + '"');
      out.push('  Then the digit centred on the same point with -gravity none and -annotate at the label offset.');
      out.push('');
      out.push(sub('IMAGEMAGICK, ALL IN ONE PASS'));
      out.push('  magick "' + file + '" \\');
      out.push('    -font DejaVu-Sans-Bold -pointsize ' + Math.round(fs) + ' \\');
      out.push('    ' + (style.indexOf('Label only') === 0 ? '' : '-fill "' + bg + '" -draw "roundrectangle ' + bx + ',' + by + ' ' + (bx + wBoxW) + ',' + (by + wBoxH) + ' ' + Math.round(fs * 0.4) + ',' + Math.round(fs * 0.4) + '" \\'));
      out.push('    -fill "' + color + '" -annotate +' + (bx + Math.round(padX)) + '+' + (by + Math.round(padY + fs * 0.95)) + ' "' + text.replace(/"/g, '\\"') + '" \\');
      out.push('    annotated.png');
      out.push('  # prove the arrow points where you meant');
      out.push('  magick annotated.png -crop 200x200+' + Math.max(0, tipX - 100) + '+' + Math.max(0, tipY - 100) + ' tip-check.png');
      out.push('');
      out.push(sub('FFMPEG EQUIVALENT'));
      const escText = text.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'");
      out.push('  ffmpeg -i "' + file + '" -vf "drawbox=x=' + bx + ':y=' + by + ':w=' + wBoxW + ':h=' + wBoxH + ':color=' + bg + '@0.85:t=fill,drawtext=text=\'' + escText + '\':x=' + (bx + Math.round(padX)) + ':y=' + (by + Math.round(padY)) + ':fontsize=' + Math.round(fs) + ':fontcolor=' + color + '" annotated.png');
      out.push('  Colons and commas inside drawtext must be escaped, which is why the text above is pre-escaped.');
      out.push('');
      out.push(sub('LEGIBILITY RULES'));
      out.push('  Keep the label ' + margin + ' px from the frame edge: chat apps crop previews.');
      out.push('  Contrast ' + nf(ratio, 1) + ':1 is ' + (ratio >= 4.5 ? 'comfortable' : 'marginal; put the text on a solid panel') + '.');
      out.push('  Font size below ' + Math.round(w / 60) + ' px on a ' + w + ' px image is unreadable once the image is scaled to a phone width.');
      out.push('  Point the arrow at the detail, not at the middle of the whole screen: one arrow per idea.');
      out.push('  Export at 2x the intended display size and keep the source layered if you will re-shoot the screenshot.');
      out.push('');
      out.push('Coordinates and text metrics are estimated from typical sans-serif advance widths; nudge after one proof render.');
      return out.join('\n');
    }
  });

  /* ================================================================
     72. Image Background Color Changer
     ================================================================ */
  add({
    id: 'image-background-color-changer',
    name: 'Image Background Color Changer',
    group: 'Image Tools',
    desc: 'Swap, key out or flood-fill a background colour with a tuned tolerance, and see the exact fuzz, matte and flatten commands.',
    fields: [
      { k: 'file', l: 'Image file', t: 'text', v: 'headshot.jpg' },
      { k: 'w', l: 'Width (px)', t: 'number', v: '2000' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '2500' },
      { k: 'from', l: 'Background colour now', t: 'text', v: '#f4f1ec' },
      { k: 'to', l: 'New colour', t: 'text', v: '#0f766e' },
      { k: 'tol', l: 'Tolerance (%)', t: 'number', v: '12' },
      { k: 'feather', l: 'Edge feather (px)', t: 'number', v: '1' },
      { k: 'mode', l: 'Method', t: 'select', v: 'Replace every matching pixel', opts: ['Replace every matching pixel', 'Make the background transparent', 'Flood fill from a corner', 'Flood fill from a point'], o: ['Replace every matching pixel', 'Make the background transparent', 'Flood fill from a corner', 'Flood fill from a point'] },
      { k: 'x', l: 'Point x (%)', t: 'number', v: '8' },
      { k: 'y', l: 'Point y (%)', t: 'number', v: '8' },
      { k: 'fmt', l: 'Output format', t: 'select', v: 'PNG', opts: ['PNG', 'WebP', 'JPEG'], o: ['PNG', 'WebP', 'JPEG'] }
    ],
    run(v) {
      const file = uStr(v.file) || 'image.jpg';
      const w = intN(v.w, 1, 40000, 2000);
      const h = intN(v.h, 1, 40000, 2500);
      const fromS = uStr(v.from) || '#ffffff';
      const toS = uStr(v.to) || '#000000';
      const from = hex2rgb(fromS);
      const to = hex2rgb(toS);
      const tol = clampN(v.tol, 0, 100, 12);
      const feather = clampN(v.feather, 0, 40, 1);
      const mode = uStr(v.mode) || 'Replace every matching pixel';
      const px = clampN(v.x, 0, 100, 8);
      const py = clampN(v.y, 0, 100, 8);
      const fmt = uStr(v.fmt) || 'PNG';
      const ext = fmt.toLowerCase() === 'jpeg' ? 'jpg' : fmt.toLowerCase();
      const base = file.replace(/\.[a-z0-9]+$/i, '') || 'image';
      const outFile = base + '-bg.' + ext;
      const out = [];
      out.push(head('BACKGROUND COLOUR PLAN'));
      out.push(kv('Image', file + '  (' + w + ' x ' + h + ' px, ' + nf(w * h / 1e6, 2) + ' MP)'));
      out.push(kv('Method', mode));
      if (!from || !to) {
        out.push('');
        out.push('One of the colours is not a valid hex value. Use #RGB or #RRGGBB, for example #f4f1ec.');
        out.push('Nothing else can be computed until both colours parse.');
        return out.join('\n');
      }
      const dr = to[0] - from[0];
      const dg = to[1] - from[1];
      const db = to[2] - from[2];
      const diff = Math.sqrt((dr * dr + dg * dg + db * db) / 3);
      const fuzzRms = tol * 2.55;
      const fuzzMax = fuzzRms * Math.sqrt(3);
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      const lf = lum(from[0], from[1], from[2]);
      const lt = lum(to[0], to[1], to[2]);
      const cr = contrast(lf, lt);
      const fHex = rgb2hex(from[0], from[1], from[2]);
      const tHex = rgb2hex(to[0], to[1], to[2]);
      out.push(kv('Colour out', fHex.toUpperCase() + '  rgb(' + from.join(', ') + ')'));
      out.push(kv('Colour in', tHex.toUpperCase() + '  rgb(' + to.join(', ') + ')'));
      out.push(kv('Channel shift', 'R ' + (dr >= 0 ? '+' : '') + dr + ', G ' + (dg >= 0 ? '+' : '') + dg + ', B ' + (db >= 0 ? '+' : '') + db));
      out.push(kv('Tolerance', tol + '% = ' + nf(fuzzRms, 1) + ' per channel, up to ' + nf(fuzzMax, 1) + ' euclidean'));
      out.push(kv('Colour distance', nf(dist, 1) + ' of 441.7  (' + pct(dist / 441.67, 0) + ' of the RGB cube)'));
      out.push(kv('Contrast old vs new', nf(cr, 2) + ':1  ' + (cr < 1.3 ? 'very similar: the swap will barely show' : cr < 3 ? 'visible but soft' : 'clearly different')));
      out.push('');
      out.push(sub('WHAT THE TOLERANCE WILL CATCH'));
      out.push(kv('Pixels inside tolerance', 'every pixel whose per-channel RMS distance from ' + fHex + ' is at most ' + nf(fuzzRms, 1)));
      out.push(kv('0%', 'exact match only: one pixel value, useless on a photo'));
      out.push(kv('5-10%', 'flat studio backdrops and clean vector art'));
      out.push(kv('12-20%', 'slightly lit backdrops with a soft shadow, still keeps hair edges'));
      out.push(kv('25%+', 'starts eating skin, white shirts and light walls'));
      if (file.toLowerCase().indexOf('.jpg') > 0 || file.toLowerCase().indexOf('.jpeg') > 0) {
        out.push(kv('JPEG source', 'expect blocky fringes: raise the tolerance by about 4 points and add a ' + Math.max(1, Math.round(feather)) + ' px feather'));
      }
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      if (mode.indexOf('Replace') === 0) {
        out.push('  magick "' + file + '" -fuzz ' + nf(tol, 1) + '% -fill "' + tHex + '" -opaque "' + fHex + '" "' + outFile + '"');
        if (feather > 0) {
          out.push('  # knock out the halo: build the mask, blur it, then paint through it');
          out.push('  magick "' + file + '" -fuzz ' + nf(tol, 1) + '% -fill white -opaque "' + fHex + '" -fill black +opaque white -colorspace Gray -blur 0x' + nf(feather, 1) + ' mask.png');
          out.push('  magick "' + file + '" mask.png -alpha off -compose CopyOpacity -composite -background "' + tHex + '" -alpha remove -alpha off "' + outFile + '"');
        }
        out.push('  # only exact matches, no fuzz');
        out.push('  magick "' + file + '" -fill "' + tHex + '" -opaque "' + fHex + '" "' + outFile + '"');
        out.push('  # change everything EXCEPT that colour');
        out.push('  magick "' + file + '" -fuzz ' + nf(tol, 1) + '% -fill "' + tHex + '" +opaque "' + fHex + '" "' + outFile + '"');
      } else if (mode.indexOf('transparent') > 0) {
        out.push('  magick "' + file + '" -fuzz ' + nf(tol, 1) + '% -transparent "' + fHex + '" "' + base + '-cut.png"');
        if (feather > 0) {
          out.push('  # soften the cut edge on the alpha channel only');
          out.push('  magick "' + base + '-cut.png" -channel A -blur 0x' + nf(feather, 1) + ' -level 40%,60% +channel "' + base + '-feather.png"');
        }
        out.push('  # then drop it on the new colour and flatten for a JPEG-style export');
        out.push('  magick "' + base + '-cut.png" -background "' + tHex + '" -alpha remove -alpha off "' + outFile + '"');
      } else {
        const fx = mode.indexOf('corner') > 0 ? 0 : Math.round(w * px / 100);
        const fy = mode.indexOf('corner') > 0 ? 0 : Math.round(h * py / 100);
        out.push('  # seed point ' + fx + ',' + fy + ' - the fill spreads only to connected pixels of the old colour');
        out.push('  # flood fill only the connected region, so the subject keeps its colours');
        out.push('  magick "' + file + '" -fuzz ' + nf(tol, 1) + '% -fill "' + tHex + '" -draw "color ' + fx + ',' + fy + ' floodfill" "' + outFile + '"');
        out.push('  # or do it straight to transparency');
        out.push('  magick "' + file + '" -fuzz ' + nf(tol, 1) + '% -fill none -draw "color ' + fx + ',' + fy + ' floodfill" "' + base + '-cut.png"');
        out.push('  # same thing with the dedicated flag');
        out.push('  magick "' + file + '" -fuzz ' + nf(tol, 1) + '% -fill "' + tHex + '" -floodfill +' + fx + '+' + fy + ' "' + fHex + '" "' + outFile + '"');
      }
      out.push('');
      out.push(sub('FINDING THE RIGHT TOLERANCE'));
      out.push('  # sweep the tolerance and count how many pixels still match the old colour');
      out.push('  for F in 4 8 12 16 20 28; do magick "' + file + '" -fuzz ${F}% -fill "' + tHex + '" -opaque "' + fHex + '" "t$F.png"; printf "%s%% " $F; magick "t$F.png" -format "%[fx:int(mean*1000)/10]\\n" info:; done');
      out.push('  # look at the mask itself: white = replaced');
      out.push('  magick "' + file + '" -fuzz ' + nf(tol, 1) + '% -fill white -opaque "' + fHex + '" -fill black +opaque white -colorspace Gray mask.png');
      out.push('  If the mask shows holes inside the subject, the tolerance is too high or the subject is too close in colour.');
      out.push('');
      out.push(sub('FIVE WAYS THIS GOES WRONG'));
      out.push('  1. Halo: the old colour survives as a 1-2 px rim. Fix with a ' + Math.max(1, Math.round(feather)) + ' px blur on the alpha and a level stretch, not with a bigger tolerance.');
      out.push('  2. See-through subject: with global replace the same colour inside the picture changes too. Use the flood fill mode instead.');
      out.push('  3. Shadows: a real photo has a gradient in its backdrop; a single fuzz cannot follow it. Mask by hand for anything that matters.');
      out.push('  4. Green screen spill: with a green key, desaturate the fringe before compositing, otherwise everyone looks ill.');
      out.push('  5. Exporting to JPEG: no transparency survives. Flatten onto "' + tHex + '" first, or keep PNG/WebP.');
      out.push('');
      out.push(sub('CHECKLIST'));
      out.push('  Work on a copy: the command overwrites nothing by default, but keep the original anyway.');
      out.push('  Zoom to 100% on the subject edge after every tolerance change; the fringe is where it shows.');
      out.push('  Keep the output at ' + w + ' x ' + h + ' px (' + nf(w * h / 1e6, 2) + ' MP) so print size at 300 dpi stays ' + pxmm(w, 300) + ' x ' + pxmm(h, 300) + ' mm.');
      out.push('  For a portrait cut-out used in several colours, save the mask once and composite the colour on demand.');
      out.push('');
      out.push('Colour maths runs locally; your image is never opened or uploaded.');
      return out.join('\n');
    }
  });

  /* ================================================================
     73. Image Censor
     ================================================================ */
  add({
    id: 'image-censor',
    name: 'Image Censor',
    group: 'Image Tools',
    desc: 'Redact part of a picture properly: region coordinates, block or blur strength that actually hides detail, and the commands to burn it in.',
    fields: [
      { k: 'file', l: 'Image file', t: 'text', v: 'receipt.jpg' },
      { k: 'w', l: 'Width (px)', t: 'number', v: '2400' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '3200' },
      { k: 'content', l: 'What is hidden', t: 'select', v: 'Small printed text', opts: ['Small printed text', 'Large headline text', 'A face', 'Number plate', 'A screen or form'], o: ['Small printed text', 'Large headline text', 'A face', 'Number plate', 'A screen or form'] },
      { k: 'method', l: 'Method', t: 'select', v: 'Pixelate', opts: ['Pixelate', 'Gaussian blur', 'Solid fill', 'Black bar'], o: ['Pixelate', 'Gaussian blur', 'Solid fill', 'Black bar'] },
      { k: 'regions', l: 'Regions to redact', t: 'number', v: '2' },
      { k: 'rw', l: 'Region width (% of image)', t: 'number', v: '40' },
      { k: 'rh', l: 'Region height (% of image)', t: 'number', v: '8' },
      { k: 'px', l: 'Region x (% from left)', t: 'number', v: '18' },
      { k: 'py', l: 'Region y (% from top)', t: 'number', v: '62' },
      { k: 'block', l: 'Block size / blur radius (px)', t: 'number', v: '12' },
      { k: 'color', l: 'Fill colour', t: 'text', v: '#000000' }
    ],
    run(v) {
      const file = uStr(v.file) || 'image.jpg';
      const w = intN(v.w, 8, 40000, 2400);
      const h = intN(v.h, 8, 40000, 3200);
      const content = uStr(v.content) || 'Small printed text';
      const method = uStr(v.method) || 'Pixelate';
      const regions = intN(v.regions, 1, 20, 2);
      const rwP = clampN(v.rw, 1, 100, 40);
      const rhP = clampN(v.rh, 1, 100, 8);
      const pxP = clampN(v.px, 0, 100, 18);
      const pyP = clampN(v.py, 0, 100, 62);
      const block = clampN(v.block, 1, 200, 12);
      const colorS = uStr(v.color) || '#000000';
      const cRGB = hex2rgb(colorS) || [0, 0, 0];
      const cHex = rgb2hex(cRGB[0], cRGB[1], cRGB[2]);
      const rw = Math.max(4, Math.round(w * rwP / 100));
      const rh = Math.max(4, Math.round(h * rhP / 100));
      const x0 = Math.round(clamp(w * pxP / 100, 0, w - rw));
      const y0 = Math.round(clamp(h * pyP / 100, 0, h - rh));
      const x1 = x0 + rw;
      const y1 = y0 + rh;
      const regionPx = rw * rh;
      const totalPx = w * h;
      const blocksX = Math.ceil(rw / block);
      const blocksY = Math.ceil(rh / block);
      const req = content.indexOf('Small') === 0 ? [10, 8] : content.indexOf('Large') === 0 ? [20, 15] : content.indexOf('face') > 0 ? [24, 15] : content.indexOf('plate') > 0 ? [14, 10] : [20, 12];
      const needBlock = req[0];
      const needSigma = req[1];
      const blockOk = block >= needBlock;
      const sigma = block * 0.55;
      const rowsPerText = Math.max(1, Math.floor(rh / Math.max(8, needBlock * 1.4)));
      const out = [];
      out.push(head('REDACTION PLAN'));
      out.push(kv('Image', file + '  (' + w + ' x ' + h + ' px, ' + nf(totalPx / 1e6, 2) + ' MP)'));
      out.push(kv('Hiding', content));
      out.push(kv('Method', method));
      out.push(kv('Regions', String(regions)));
      out.push(kv('Region size', rw + ' x ' + rh + ' px  (' + nf(rwP, 1) + '% x ' + nf(rhP, 1) + '% of the frame)'));
      out.push(kv('Region box', x0 + ',' + y0 + ' to ' + x1 + ',' + y1));
      out.push(kv('Share of the image', pct(regionPx * regions / totalPx, 2) + ' covered by ' + regions + ' region(s)'));
      out.push('');
      out.push(sub('IS THE STRENGTH ENOUGH?'));
      if (method === 'Pixelate') {
        out.push(kv('Block size chosen', block + ' px  (' + blocksX + ' x ' + blocksY + ' blocks per region)'));
        out.push(kv('Needed for ' + content.toLowerCase(), needBlock + ' px blocks or larger'));
        out.push(kv('Verdict', blockOk ? 'each block covers ' + nf(block / needBlock, 1) + 'x the detail size, so glyphs collapse into flat squares' : 'TOO FINE: a block of ' + block + ' px keeps letters readable. Use at least ' + needBlock + ' px, ideally ' + (needBlock * 2) + ' px'));
        out.push(kv('Shrink then grow', nf(100 / block, 2) + '% then ' + grp(block * 100) + '%  (a cell ' + block + ' px wide, exactly as drawn)'));
        out.push(kv('Blocks per region', blocksX + ' x ' + blocksY + ' = ' + grp(blocksX * blocksY) + ' blocks'));
      } else if (method.indexOf('blur') > 0) {
        out.push(kv('Blur radius', block + ' px  (sigma ' + nf(sigma, 1) + ')'));
        out.push(kv('Needed for ' + content.toLowerCase(), 'sigma ' + needSigma + ' or more'));
        out.push(kv('Verdict', sigma >= needSigma ? 'the blur averages each glyph with ' + nf(sigma / 1, 1) + ' px of neighbours, which is past legibility' : 'TOO SOFT: text stays guessable. Raise to at least ' + Math.ceil(needSigma / 0.55) + ' px'));
      } else {
        out.push(kv('Fill', cHex.toUpperCase() + ' solid'));
        out.push(kv('Verdict', 'irreversible: no pixel data survives under the fill, which is the only method that is safe against recovery'));
      }
      out.push(kv('Text rows hidden', String(rowsPerText) + ' row(s) of roughly ' + nf(rh / rowsPerText, 1) + ' px each'));
      out.push('');
      out.push(sub('COMMANDS'));
      if (method === 'Pixelate') {
        out.push('  # crop the region, shrink it, blow it back up, composite it over the original');
        out.push('  magick "' + file + '" \\( +clone -crop ' + rw + 'x' + rh + '+' + x0 + '+' + y0 + ' +repage -scale ' + nf(100 / block, 2) + '% -scale ' + (block * 100) + '% \\) -geometry +' + x0 + '+' + y0 + ' -composite redacted.jpg');
        out.push('  # nearest-neighbour keeps the pixels hard-edged; without it you get a soft mosaic');
        out.push('  magick "' + file + '" \\( +clone -crop ' + rw + 'x' + rh + '+' + x0 + '+' + y0 + ' +repage -filter point -resize ' + Math.max(1, blocksX) + 'x' + Math.max(1, blocksY) + '! -filter point -resize ' + rw + 'x' + rh + '! \\) -geometry +' + x0 + '+' + y0 + ' -composite redacted.jpg');
      } else if (method.indexOf('blur') > 0) {
        out.push('  magick "' + file + '" -region ' + rw + 'x' + rh + '+' + x0 + '+' + y0 + ' -blur 0x' + nf(block, 1) + ' +region redacted.jpg');
        out.push('  # a box blur is faster and flatter, which hides text a little better');
        out.push('  magick "' + file + '" -region ' + rw + 'x' + rh + '+' + x0 + '+' + y0 + ' -statistic Median ' + Math.max(3, Math.round(block)) + 'x' + Math.max(3, Math.round(block)) + ' +region redacted.jpg');
      } else {
        out.push('  magick "' + file + '" -fill "' + cHex + '" -draw "rectangle ' + x0 + ',' + y0 + ' ' + x1 + ',' + y1 + '" redacted.jpg');
        out.push('  # a bar with rounded corners looks deliberate rather than accidental');
        out.push('  magick "' + file + '" -fill "' + cHex + '" -draw "roundrectangle ' + x0 + ',' + y0 + ' ' + x1 + ',' + y1 + ' ' + Math.round(rh / 3) + ',' + Math.round(rh / 3) + '" redacted.jpg');
      }
      out.push('  # repeat for every region; on a 2400 px wide scan the offsets above are absolute pixels');
      for (let i = 1; i < Math.min(regions, 4); i++) {
        const ry = y0 + i * Math.round(rh * 1.4);
        out.push('  region ' + (i + 1) + ':  ' + rw + 'x' + rh + '+' + x0 + '+' + Math.min(ry, Math.max(0, h - rh)));
      }
      out.push('  # then strip the metadata that may repeat what you hid');
      out.push('  exiftool -all= -overwrite_original redacted.jpg');
      out.push('');
      out.push(sub('FFMPEG ALTERNATIVE FOR VIDEO FRAMES'));
      out.push('  ffmpeg -i frame.png -vf "drawbox=x=' + x0 + ':y=' + y0 + ':w=' + rw + ':h=' + rh + ':color=' + cHex + '@1:t=fill" redacted.png');
      out.push('  ffmpeg -i frame.png -vf "crop=' + rw + ':' + rh + ':' + x0 + ':' + y0 + ',scale=16:-1,scale=' + rw + ':' + rh + ':flags=neighbor" px.png   # pixel block, small and safe');
      out.push('');
      out.push(sub('THE HONEST WARNING'));
      out.push('  Pixelation and blur are NOT one-way. Published recovery attacks reconstruct short text and faces from coarse mosaics and Gaussian blur.');
      out.push('  For anything that must stay secret (card numbers, ID documents, addresses, plates of innocent people) use a solid fill and crop tight.');
      out.push('  Never rely on a semi-transparent bar: whatever is under 90% opacity can be pulled back out.');
      out.push('  Re-encode after redacting (save a fresh JPEG or PNG). Editing metadata cannot remove pixels left in an earlier version you posted.');
      out.push('  Check the thumbnail and the EXIF preview: they can still show the original, uncensored image.');
      out.push('');
      out.push(kv('Region 1 command', (method === 'Solid fill' || method === 'Black bar' ? 'rectangle ' : 'region ') + x0 + ',' + y0 + ' ' + x1 + ',' + y1));
      out.push(kv('Coverage check', pct(regionPx * regions / totalPx, 2) + ' of the frame; if it is over 60% consider cropping the image instead'));
      out.push('');
      out.push('Coordinates come from your percentages; nothing is read, blurred or uploaded here.');
      return out.join('\n');
    }
  });

  /* ================================================================
     74. Image Cropper
     ================================================================ */
  add({
    id: 'image-cropper',
    name: 'Image Cropper',
    group: 'Image Tools',
    desc: 'Work out the exact crop rectangle for any ratio and anchor, what you lose, and the command to cut it without resampling.',
    fields: [
      { k: 'file', l: 'Image file', t: 'text', v: 'photo.jpg' },
      { k: 'w', l: 'Width (px)', t: 'number', v: '6000' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '4000' },
      { k: 'ratio', l: 'Aspect ratio', t: 'select', v: '4:5', opts: ['Free', '1:1', '4:5', '5:4', '3:2', '2:3', '16:9', '9:16', '4:3', 'Custom'], o: ['Free', '1:1', '4:5', '5:4', '3:2', '2:3', '16:9', '9:16', '4:3', 'Custom'] },
      { k: 'custom', l: 'Custom ratio (w:h)', t: 'text', v: '7:5' },
      { k: 'anchor', l: 'Anchor', t: 'select', v: 'Centre', opts: ['Centre', 'Top', 'Bottom', 'Left', 'Right', 'Top left', 'Top right', 'Bottom left', 'Bottom right'], o: ['Centre', 'Top', 'Bottom', 'Left', 'Right', 'Top left', 'Top right', 'Bottom left', 'Bottom right'] },
      { k: 'ox', l: 'Horizontal nudge (%)', t: 'number', v: '0' },
      { k: 'oy', l: 'Vertical nudge (%)', t: 'number', v: '0' },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '300' },
      { k: 'target', l: 'Resize result to width (px, 0 = keep)', t: 'number', v: '0' }
    ],
    run(v) {
      const file = uStr(v.file) || 'image.jpg';
      const w = intN(v.w, 4, 60000, 6000);
      const h = intN(v.h, 4, 60000, 4000);
      const ratioS = uStr(v.ratio) || '4:5';
      const customS = uStr(v.custom) || '7:5';
      const anchor = uStr(v.anchor) || 'Centre';
      const ox = clampN(v.ox, -100, 100, 0);
      const oy = clampN(v.oy, -100, 100, 0);
      const dpi = intN(v.dpi, 36, 2400, 300);
      const target = intN(v.target, 0, 20000, 0);
      const parseRatio = (t) => {
        const m = String(t).match(/([0-9.]+)\s*[:x/]\s*([0-9.]+)/);
        if (!m) return null;
        const a = Number(m[1]);
        const b = Number(m[2]);
        if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) return null;
        return [a, b];
      };
      const custom = parseRatio(customS) || [7, 5];
      let pair = null;
      let label = ratioS;
      if (ratioS === 'Free') pair = [w, h];
      else if (ratioS === 'Custom') pair = custom;
      else pair = parseRatio(ratioS);
      if (!pair) {
        pair = [1, 1];
        label = '1:1';
      }
      const ar = pair[0] / pair[1];
      const free = label === 'Free';
      let cw = w;
      let ch = h;
      if (!free) {
        const imgAr = w / h;
        if (imgAr > ar) { ch = h; cw = h * ar; } else { cw = w; ch = w / ar; }
      }
      cw = Math.max(1, Math.min(w, Math.round(cw)));
      ch = Math.max(1, Math.min(h, Math.round(ch)));
      const slackX = w - cw;
      const slackY = h - ch;
      let fx = 0.5;
      let fy = 0.5;
      if (anchor.indexOf('left') >= 0 || anchor === 'Left' || anchor === 'Top left' || anchor === 'Bottom left') fx = 0;
      if (anchor.indexOf('right') >= 0 || anchor === 'Right' || anchor === 'Top right' || anchor === 'Bottom right') fx = 1;
      if (anchor.indexOf('Top') === 0) fy = 0;
      if (anchor.indexOf('Bottom') === 0) fy = 1;
      fx = clamp(fx + ox / 200, 0, 1);
      fy = clamp(fy + oy / 200, 0, 1);
      let x0 = Math.round(slackX * fx);
      let y0 = Math.round(slackY * fy);
      x0 = clamp(x0, 0, Math.max(0, w - cw));
      y0 = clamp(y0, 0, Math.max(0, h - ch));
      const kept = cw * ch;
      const total = w * h;
      const g2 = gcd(cw, ch);
      const outW = target > 0 ? target : cw;
      const outH = target > 0 ? Math.round(target / (cw / ch)) : ch;
      const scale = outW / cw;
      const out = [];
      out.push(head('CROP PLAN'));
      out.push(kv('Source', file + '  (' + w + ' x ' + h + ' px, ' + nf(total / 1e6, 2) + ' MP)'));
      out.push(kv('Ratio requested', label + (free ? '  (no constraint)' : '  (' + nf(ar, 4) + ' : 1)')));
      out.push(kv('Crop box', cw + ' x ' + ch + ' px  (' + (cw / g2) + ':' + (ch / g2) + ')'));
      out.push(kv('Offset', '+' + x0 + '+' + y0 + '  (left edge ' + nf(x0 / w * 100, 1) + '%, top edge ' + nf(y0 / h * 100, 1) + '%)'));
      out.push(kv('Geometry string', cw + 'x' + ch + '+' + x0 + '+' + y0));
      out.push(kv('Anchor used', anchor + '  (horizontal ' + pct(fx, 0) + ', vertical ' + pct(fy, 0) + ' of the slack)'));
      out.push('');
      out.push(sub('WHAT YOU KEEP AND LOSE'));
      out.push(kv('Pixels kept', grp(kept) + '  (' + nf(kept / 1e6, 2) + ' MP, ' + pct(kept / total, 1) + ' of the frame)'));
      out.push(kv('Pixels discarded', grp(total - kept) + '  (' + pct(1 - kept / total, 1) + ')'));
      out.push(kv('Trimmed from width', grp(slackX) + ' px  (' + nf(slackX / w * 100, 1) + '%)'));
      out.push(kv('Trimmed from height', grp(slackY) + ' px  (' + nf(slackY / h * 100, 1) + '%)'));
      out.push(kv('Print size at ' + dpi + ' dpi', pxmm(cw, dpi) + ' x ' + pxmm(ch, dpi) + ' mm  (' + nf(cw / dpi, 2) + ' x ' + nf(ch / dpi, 2) + ' in)'));
      if (slackX === 0 && slackY === 0) {
        out.push(kv('Note', 'the image already matches this ratio, so the crop is a no-op'));
      }
      out.push('');
      out.push(sub('RESIZE TARGET'));
      if (target > 0) {
        out.push(kv('Output size', outW + ' x ' + outH + ' px  (' + nf(scale, 3) + 'x of the crop)'));
        out.push(kv('Direction', scale > 1.001 ? 'UPSCALE: ' + nf(scale, 2) + 'x, expect softness; crop from a larger original instead' : scale < 0.999 ? 'downscale ' + nf(scale, 3) + 'x, which is safe and sharpens with Lanczos' : 'unchanged'));
      } else {
        out.push(kv('Output size', cw + ' x ' + ch + ' px  (no resampling)'));
        out.push(kv('To 1080 wide', nf(1080 / cw, 3) + 'x  (' + Math.round(1080) + ' x ' + Math.round(1080 / (cw / ch)) + ' px)'));
        out.push(kv('To 2048 wide', nf(2048 / cw, 3) + 'x  (' + Math.round(2048) + ' x ' + Math.round(2048 / (cw / ch)) + ' px)'));
      }
      out.push('');
      out.push(sub('SAME IMAGE, OTHER RATIOS'));
      const alt = [['1:1', 1], ['4:5', 0.8], ['3:2', 1.5], ['16:9', 16 / 9], ['9:16', 9 / 16]];
      const arows = [['Ratio', 'Crop px', 'Kept', 'Offset']];
      alt.forEach((a) => {
        const r = a[1];
        const imgAr = w / h;
        let aw = w;
        let ah = h;
        if (imgAr > r) { ah = h; aw = Math.round(h * r); } else { aw = w; ah = Math.round(w / r); }
        const ax = Math.round((w - aw) * 0.5);
        const ay = Math.round((h - ah) * 0.5);
        arows.push([a[0], aw + 'x' + ah, pct(aw * ah / total, 0), '+' + ax + '+' + ay]);
      });
      out.push(tab(arows, [7, -13, 7, -14]));
      out.push('');
      out.push(sub('IMAGEMAGICK'));
      out.push('  # +repage matters: without it the canvas keeps the original page offset');
      out.push('  magick "' + file + '" -crop ' + cw + 'x' + ch + '+' + x0 + '+' + y0 + ' +repage cropped.png');
      out.push('  # gravity shorthand when the anchor is not top-left');
      const grav = anchor === 'Centre' ? 'center' : anchor === 'Top' ? 'north' : anchor === 'Bottom' ? 'south' : anchor === 'Left' ? 'west' : anchor === 'Right' ? 'east' : anchor === 'Top left' ? 'northwest' : anchor === 'Top right' ? 'northeast' : anchor === 'Bottom left' ? 'southwest' : 'southeast';
      out.push('  magick "' + file + '" -gravity ' + grav + ' -crop ' + cw + 'x' + ch + '+0+0 +repage cropped.png');
      out.push('  # fill-then-crop idiom: resize until it covers the ratio, then cut the overflow');
      out.push('  magick "' + file + '" -resize ' + cw + 'x' + ch + '^ -gravity ' + grav + ' -extent ' + cw + 'x' + ch + ' cropped.png');
      out.push('  # that path resamples; the -crop form above does not, so prefer it when the box is already exact');
      out.push('  # strip the orientation tag so the crop is not rotated again on open');
      out.push('  magick cropped.png -auto-orient -strip final.png');
      out.push('');
      out.push(sub('OTHER TOOLS'));
      out.push('  ffmpeg -i "' + file + '" -vf "crop=' + cw + ':' + ch + ':' + x0 + ':' + y0 + ',scale=' + outW + ':' + outH + '" -q:v 2 cropped.jpg');
      out.push('  # even numbers only, or yuv420p encoding fails');
      out.push('  ffmpeg -i "' + file + '" -vf "crop=' + (cw - (cw % 2)) + ':' + (ch - (ch % 2)) + ':' + x0 + ':' + y0 + '" cropped.png');
      out.push('  jpegtran -crop ' + cw + 'x' + ch + '+' + x0 + '+' + y0 + ' -copy none -perfect "' + file + '" > cropped.jpg   # lossless, JPEG only');
      out.push('  # jpegtran needs the box aligned to 8- or 16-px MCU edges; -perfect makes it fail instead of shifting silently');
      out.push('  # Python');
      out.push('  from PIL import Image; Image.open("' + file + '").crop((' + x0 + ', ' + y0 + ', ' + (x0 + cw) + ', ' + (y0 + ch) + ')).save("cropped.png")');
      out.push('');
      out.push(sub('BEFORE YOU CUT'));
      out.push('  Crop after rotating: -auto-orient first, or the ratio lands on the wrong axis.');
      out.push('  Keep the subject\'s eyes near the upper third for portraits; a dead-centre face in 4:5 looks like a passport photo.');
      out.push('  Leave ' + Math.round(cw * 0.03) + ' px of breathing room on the tight side if the image will be used with a text overlay.');
      out.push('  Cropping never adds detail: ' + nf(kept / 1e6, 2) + ' MP is all the sharpness you will have.');
      out.push('  Export at the final size in one step; cropping and resizing twice softens the result.');
      out.push('');
      out.push('All geometry is computed from your numbers; the file itself is never touched here.');
      return out.join('\n');
    }
  });

})();
