(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------- local formatting helpers ---------- */
  const nf = (x, d = 2) => {
    const n = Number(x);
    if (!Number.isFinite(n)) return '0';
    const a = Math.abs(n);
    if (a !== 0 && (a >= 1e12 || a < 1e-9)) return n.toExponential(4);
    let s = n.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const padR = (s, w) => {
    const t = String(s == null ? '' : s);
    return t.length >= w ? t : t + ' '.repeat(w - t.length);
  };
  const padL = (s, w) => {
    const t = String(s == null ? '' : s);
    return t.length >= w ? t : ' '.repeat(w - t.length) + t;
  };
  const kv = (k, v, w = 30) => padR(k, w) + ': ' + String(v);
  const head = (t) => {
    const s = String(t).toUpperCase();
    return s + '\n' + '='.repeat(clamp(s.length, 12, 66));
  };
  const sub = (t) => {
    const s = String(t);
    return s + '\n' + '-'.repeat(clamp(s.length, 8, 60));
  };
  const bar = (frac, w = 20) => {
    const f = clamp(Number(frac) || 0, 0, 1);
    const n = Math.round(f * w);
    return '[' + '#'.repeat(n) + '.'.repeat(w - n) + '] ' + padL(nf(f * 100, 0), 3) + '%';
  };
  const tbl = (rows, widths) => rows.map((cells) => cells.map((c, i) => {
    const w = Math.abs(widths[i] || 10);
    const s = String(c == null ? '' : c);
    if (s.length >= w) return s;
    return widths[i] < 0 ? padL(s, w) : padR(s, w);
  }).join('  ').replace(/\s+$/, '')).join('\n');
  const pc = (x, d = 1) => nf(Number(x) * 100, d) + '%';
  const money = (x, sym = 'Rs ') => sym + nf(Number(x) || 0, 0);
  const list = (s) => itemsList(s);

  /* ---------- date helpers (UTC based, no DOM) ---------- */
  const parseDate = (s) => {
    const t = String(s == null ? '' : s).trim();
    const m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (!m) return null;
    const y = +m[1], mo = +m[2] - 1, d = +m[3], hh = +(m[4] || 0), mi = +(m[5] || 0);
    if (mo < 0 || mo > 11 || d < 1 || d > 31 || hh > 23 || mi > 59) return null;
    const ms = Date.UTC(y, mo, d, hh, mi);
    return Number.isFinite(ms) ? ms : null;
  };
  const p2 = (n) => String(Math.trunc(Math.abs(Number(n) || 0))).padStart(2, '0');
  const ymd = (ms) => {
    const d = new Date(ms);
    return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate());
  };
  const hm = (ms) => p2(new Date(ms).getUTCHours()) + ':' + p2(new Date(ms).getUTCMinutes());
  const ymdhm = (ms) => ymd(ms) + ' ' + hm(ms);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const niceDate = (ms) => {
    const d = new Date(ms);
    return d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  };
  const DAY = 86400000;

  /* ---------- angles / signs ---------- */
  const D2R = Math.PI / 180, R2D = 180 / Math.PI;
  const sind = (d) => Math.sin(d * D2R);
  const cosd = (d) => Math.cos(d * D2R);
  const norm360 = (x) => { let r = x % 360; if (r < 0) r += 360; return r; };
  const norm180 = (x) => { let r = norm360(x); if (r > 180) r -= 360; return r; };
  const SIGNS = [
    { n: 'Aries', el: 'Fire', mod: 'Cardinal', ruler: 'Mars', glyph: 'Ari' },
    { n: 'Taurus', el: 'Earth', mod: 'Fixed', ruler: 'Venus', glyph: 'Tau' },
    { n: 'Gemini', el: 'Air', mod: 'Mutable', ruler: 'Mercury', glyph: 'Gem' },
    { n: 'Cancer', el: 'Water', mod: 'Cardinal', ruler: 'Moon', glyph: 'Can' },
    { n: 'Leo', el: 'Fire', mod: 'Fixed', ruler: 'Sun', glyph: 'Leo' },
    { n: 'Virgo', el: 'Earth', mod: 'Mutable', ruler: 'Mercury', glyph: 'Vir' },
    { n: 'Libra', el: 'Air', mod: 'Cardinal', ruler: 'Venus', glyph: 'Lib' },
    { n: 'Scorpio', el: 'Water', mod: 'Fixed', ruler: 'Pluto', glyph: 'Sco' },
    { n: 'Sagittarius', el: 'Fire', mod: 'Mutable', ruler: 'Jupiter', glyph: 'Sag' },
    { n: 'Capricorn', el: 'Earth', mod: 'Cardinal', ruler: 'Saturn', glyph: 'Cap' },
    { n: 'Aquarius', el: 'Air', mod: 'Fixed', ruler: 'Uranus', glyph: 'Aqu' },
    { n: 'Pisces', el: 'Water', mod: 'Mutable', ruler: 'Neptune', glyph: 'Pis' }
  ];
  const signIdx = (lon) => Math.floor(norm360(lon) / 30) % 12;
  const signName = (lon) => SIGNS[signIdx(lon)].n;
  const signPos = (lon) => {
    const l = norm360(lon), i = signIdx(l);
    const deg = l - i * 30;
    return SIGNS[i].n + ' ' + nf(deg, 2) + '\u00b0';
  };
  const findSignIdx = (name) => {
    const q = String(name || '').trim().toLowerCase().slice(0, 3);
    return SIGNS.findIndex((s) => s.n.toLowerCase().slice(0, 3) === q);
  };

  /* ---------- low precision astronomy (Meeus) ---------- */
  const Tof = (jd) => (jd - 2451545.0) / 36525;
  const jdOf = (ms) => ms / 86400000 + 2440587.5;
  const msOf = (jd) => (jd - 2440587.5) * 86400000;
  const sunLon = (jd) => {
    const T = Tof(jd);
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sind(M) + (0.019993 - 0.000101 * T) * sind(2 * M) + 0.000289 * sind(3 * M);
    return norm360(L0 + C);
  };
  const sunR = (jd) => {
    const T = Tof(jd);
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const e = 0.016708634 - 0.000042037 * T;
    const C = (1.914602 - 0.004817 * T) * sind(M) + 0.019993 * sind(2 * M) + 0.000289 * sind(3 * M);
    const v = M + C;
    return 1.000001018 * (1 - e * e) / (1 + e * cosd(v));
  };
  const ELEM = {
    mercury: { a: 0.38709831, e: [0.20563175, 0.000020407], I: [7.004986, -0.0059516], L: [252.2503235, 149472.67411175], w: [77.456119, 0.1588643], N: [48.330893, -0.1254227] },
    venus: { a: 0.72332982, e: [0.00677192, -0.000047765], I: [3.39466189, 0.000028315], L: [181.9790995, 58517.81538729], w: [131.563703, 0.0048746], N: [76.679785, -0.277694] },
    mars: { a: 1.52371034, e: [0.0933941, 0.00007882], I: [1.84969142, -0.00813131], L: [-4.55343205, 19140.30268499], w: [-23.94362959, 0.44441088], N: [49.55953891, -0.29257343] }
  };
  const helio = (name, jd) => {
    const el = ELEM[name], t = Tof(jd);
    const e = el.e[0] + el.e[1] * t, I = el.I[0] + el.I[1] * t;
    const L = el.L[0] + el.L[1] * t, w = el.w[0] + el.w[1] * t, N = el.N[0] + el.N[1] * t;
    const M = norm360(L - w);
    let E = M * D2R;
    for (let k = 0; k < 14; k++) {
      const dE = (E - e * Math.sin(E) - M * D2R) / (1 - e * Math.cos(E));
      E -= dE;
      if (Math.abs(dE) < 1e-11) break;
    }
    const xv = el.a * (Math.cos(E) - e);
    const yv = el.a * Math.sqrt(Math.max(0, 1 - e * e)) * Math.sin(E);
    const v = Math.atan2(yv, xv) * R2D;
    const rr = Math.sqrt(xv * xv + yv * yv);
    const u = v + (w - N);
    return {
      x: rr * (cosd(N) * cosd(u) - sind(N) * sind(u) * cosd(I)),
      y: rr * (sind(N) * cosd(u) + cosd(N) * sind(u) * cosd(I)),
      z: rr * sind(u) * sind(I),
      r: rr
    };
  };
  const planetLon = (name, jd) => {
    const p = helio(name, jd);
    const sl = sunLon(jd), sr = sunR(jd);
    const ex = sr * cosd(sl + 180), ey = sr * sind(sl + 180);
    const dx = p.x - ex, dy = p.y - ey, dz = p.z;
    return { lon: norm360(Math.atan2(dy, dx) * R2D), dist: Math.sqrt(dx * dx + dy * dy + dz * dz) };
  };
  const moonLon = (jd) => {
    const T = Tof(jd);
    const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
    const D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
    const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T;
    const Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
    const F = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T;
    const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.290 * T;
    return norm360(Lp
      + 6.288774 * sind(Mp) + 1.274027 * sind(2 * D - Mp) + 0.658314 * sind(2 * D)
      + 0.213618 * sind(2 * Mp) - 0.185116 * sind(M) - 0.114332 * sind(2 * F)
      + 0.058793 * sind(2 * D - 2 * Mp) + 0.057066 * sind(2 * D - M - Mp)
      + 0.053322 * sind(2 * D + Mp) + 0.045758 * sind(2 * D - M)
      - 0.040923 * sind(M - Mp) - 0.03472 * sind(D) - 0.030383 * sind(M + Mp)
      + 0.015327 * sind(2 * D - 2 * F) - 0.012528 * sind(Mp + 2 * F)
      + 0.01098 * sind(Mp - 2 * F) + 0.010675 * sind(4 * D - Mp)
      + 0.010034 * sind(3 * Mp) + 0.008548 * sind(4 * D - 2 * Mp)
      - 0.007888 * sind(2 * D + M - Mp) - 0.006766 * sind(2 * D + M)
      - 0.005163 * sind(D - Mp) + 0.004987 * sind(D + M)
      + 0.004036 * sind(2 * D - M + Mp) + 0.003994 * sind(2 * D + 2 * Mp)
      + 0.003861 * sind(4 * D) + 0.003665 * sind(2 * D - 3 * Mp)
      + 0.002695 * sind(Mp - M) + 0.002602 * sind(2 * D - Mp + 2 * F)
      + 0.002396 * sind(2 * D - M - 2 * Mp) - 0.002349 * sind(D + Mp)
      + 0.002234 * sind(D + M - Mp) - 0.002128 * sind(M + 2 * Mp)
      + 0.002079 * sind(2 * M) + 0.003958 * sind(A1) + 0.001962 * sind(Lp - F)
      + 0.000318 * sind(A2));
  };
  const moonIllum = (jd) => {
    const f = 0.5 - 0.5 * cosd(norm360(moonLon(jd) - sunLon(jd)));
    return clamp(f, 0, 1);
  };
  /* scan for the next moment a longitude function crosses a target going forward */
  const crossing = (fn, from, to, target, step) => {
    let prevJd = jdOf(from);
    let prevD = norm180(fn(prevJd) - target);
    for (let ms = from + step; ms <= to; ms += step) {
      const jd = jdOf(ms);
      const d = norm180(fn(jd) - target);
      if (prevD < 0 && d >= 0) {
        let a = prevJd, b = jd;
        for (let i = 0; i < 24; i++) {
          const mid = (a + b) / 2;
          if (norm180(fn(mid) - target) < 0) a = mid; else b = mid;
        }
        return msOf((a + b) / 2);
      }
      prevJd = jd; prevD = d;
    }
    return null;
  };

  /* ---------- cryptographic-ish utilities (local, no network) ---------- */
  const RND = (() => {
    let s = 0x9e3779b9;
    const seed = (str) => {
      let h = 2166136261;
      const t = String(str);
      for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
      s = (h >>> 0) || 0x9e3779b9;
    };
    const next = () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      s = (s + 0x6d2b79f5) >>> 0;
      return (s ^ (Math.floor(Math.random() * 0xffffffff) >>> 0)) >>> 0;
    };
    return { seed, next };
  })();
  const pick = (chars, n, seedText) => {
    if (seedText) RND.seed(seedText);
    let out = '';
    for (let i = 0; i < n; i++) {
      const r = RND.next() % chars.length;
      out += chars.charAt(Math.abs(r) % chars.length);
    }
    return out;
  };
  const entropyBits = (len, setSize) => len * Math.log2(Math.max(2, setSize));
  const crackTime = (bits, perSec) => {
    const secs = Math.pow(2, clamp(bits, 0, 400) - 1) / perSec;
    if (!Number.isFinite(secs)) return 'longer than the age of the universe';
    const units = [
      ['second', 1], ['minute', 60], ['hour', 3600], ['day', 86400],
      ['year', 31557600], ['thousand years', 31557600e3], ['million years', 31557600e6],
      ['billion years', 31557600e9], ['trillion years', 31557600e12]
    ];
    if (secs > 4.35e17) return 'longer than the age of the universe';
    let best = units[0];
    for (const u of units) if (secs >= u[1]) best = u;
    return nf(secs / best[1], 1) + ' ' + best[0];
  };
  /* SHA-1 / HMAC-SHA1 / base32 for TOTP (RFC 4226 + 6238) */
  const sha1 = (bytes) => {
    const ml = bytes.length * 8;
    const withPad = [];
    for (let i = 0; i < bytes.length; i++) withPad.push(bytes[i] & 255);
    withPad.push(0x80);
    while (withPad.length % 64 !== 56) withPad.push(0);
    const hi = Math.floor(ml / 4294967296), lo = ml >>> 0;
    withPad.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    withPad.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const rol = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
    for (let off = 0; off < withPad.length; off += 64) {
      const w = new Array(80).fill(0);
      for (let i = 0; i < 16; i++) {
        w[i] = ((withPad[off + 4 * i] << 24) | (withPad[off + 4 * i + 1] << 16) | (withPad[off + 4 * i + 2] << 8) | withPad[off + 4 * i + 3]) >>> 0;
      }
      for (let i = 16; i < 80; i++) w[i] = rol((w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]) >>> 0, 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let i = 0; i < 80; i++) {
        let f, k;
        if (i < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
        else if (i < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (i < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        const tmp = (rol(a, 5) + (f >>> 0) + e + k + w[i]) >>> 0;
        e = d; d = c; c = rol(b, 30); b = a; a = tmp;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    const out = [];
    [h0, h1, h2, h3, h4].forEach((h) => {
      out.push((h >>> 24) & 255, (h >>> 16) & 255, (h >>> 8) & 255, h & 255);
    });
    return out;
  };
  const hmacSha1 = (key, msg) => {
    let k = key.slice();
    if (k.length > 64) k = sha1(k);
    while (k.length < 64) k.push(0);
    const ipad = k.map((x) => x ^ 0x36), opad = k.map((x) => x ^ 0x5c);
    return sha1(opad.concat(sha1(ipad.concat(msg))));
  };
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const base32Decode = (s) => {
    const clean = String(s || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    const out = [];
    let bits = 0, val = 0;
    for (let i = 0; i < clean.length; i++) {
      const idx = B32.indexOf(clean.charAt(i));
      if (idx < 0) continue;
      val = (val << 5) | idx;
      bits += 5;
      if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
    }
    return out;
  };
  const hotp = (key, counter, digits) => {
    const msg = [];
    for (let i = 7; i >= 0; i--) msg.push(Math.floor(counter / Math.pow(2, i * 8)) & 255);
    const h = hmacSha1(key, msg);
    const o = h[19] & 15;
    const bin = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
    return String(bin % Math.pow(10, digits)).padStart(digits, '0');
  };
  const totp = (secretB32, ms, digits, period) => {
    const key = base32Decode(secretB32);
    if (!key.length) return null;
    const counter = Math.floor(ms / 1000 / period);
    return hotp(key, counter, digits);
  };

  /* ---------- shared media / layout helpers ---------- */
  const bytes = (n) => {
    const v = Math.abs(Number(n) || 0);
    if (v >= 1073741824) return nf(v / 1073741824, 2) + ' GB';
    if (v >= 1048576) return nf(v / 1048576, 2) + ' MB';
    if (v >= 1024) return nf(v / 1024, 1) + ' KB';
    return nf(v, 0) + ' B';
  };
  const gcd = (a, b) => {
    let x = Math.abs(Math.round(a)), y = Math.abs(Math.round(b));
    while (y) { const t = x % y; x = y; y = t; }
    return x || 1;
  };
  const ratio = (w, h) => {
    const g = gcd(w, h);
    return nf(w / g, 0) + ':' + nf(h / g, 0);
  };
  const aspectName = (w, h) => {
    if (!(w > 0 && h > 0)) return 'unknown';
    const r = w / h;
    const known = [[1, '1:1 square'], [4 / 3, '4:3 classic'], [3 / 2, '3:2 camera'], [16 / 9, '16:9 wide'], [16 / 10, '16:10 laptop'], [21 / 9, '21:9 ultrawide'], [2 / 3, '2:3 portrait'], [3 / 4, '3:4 portrait'], [9 / 16, '9:16 story'], [5 / 4, '5:4'], [7 / 5, '7:5 print']];
    let best = known[0], bd = 99;
    known.forEach((k) => { const d = Math.abs(Math.log(r) - Math.log(k[0])); if (d < bd) { bd = d; best = k; } });
    return bd < 0.02 ? best[1] : 'custom ' + nf(r, 3) + ':1';
  };
  const in2mm = (i) => i * 25.4;
  const mm2in = (m) => m / 25.4;
  const cm2in = (c) => c / 2.54;
  const fracInch = (v, denom) => {
    const x = Math.abs(Number(v) || 0);
    const whole = Math.floor(x);
    const num = Math.round((x - whole) * denom);
    let n = num, d = denom;
    while (n % 2 === 0 && d % 2 === 0 && n > 0) { n /= 2; d /= 2; }
    if (n === d) return (whole + 1) + '"';
    if (n === 0) return whole + '"';
    return (whole ? whole + ' ' : '') + n + '/' + d + '"';
  };
  const sheetFit = (sw, sh, iw, ih, gap, margin) => {
    const availW = sw - 2 * margin, availH = sh - 2 * margin;
    if (availW < iw || availH < ih) return { cols: 0, rows: 0, count: 0 };
    const cols = Math.floor((availW + gap) / (iw + gap));
    const rows = Math.floor((availH + gap) / (ih + gap));
    return { cols: Math.max(0, cols), rows: Math.max(0, rows), count: Math.max(0, cols * rows) };
  };
  const occ = (s, words) => {
    const t = String(s || '').toLowerCase();
    let n = 0;
    words.forEach((w) => { if (t.indexOf(w) >= 0) n++; });
    return n;
  };
  const clipPx = (px) => {
    const v = Math.round(Number(px) || 0);
    return v < 1 ? 1 : v;
  };

  /* ================= IMAGE TOOLS ================= */

  add({
    id: 'image-enhancer',
    name: 'Image Enhancer',
    group: 'Image Tools',
    desc: 'Plan brightness, contrast, saturation, sharpening and white-balance edits, with the exact ImageMagick command and a size and quality check.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: '4032' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '3024' },
      { k: 'bri', l: 'Brightness (100 = unchanged)', t: 'number', v: '108' },
      { k: 'con', l: 'Contrast (100 = unchanged)', t: 'number', v: '106' },
      { k: 'sat', l: 'Saturation (100 = unchanged)', t: 'number', v: '112' },
      { k: 'sharp', l: 'Sharpening amount (0 to 3)', t: 'number', v: '0.8' },
      { k: 'temp', l: 'Temperature (-100 cool to +100 warm)', t: 'number', v: '15' },
      { k: 'preset', l: 'Preset', t: 'select', v: 'none', o: ['none', 'black and white', 'vintage', 'vivid', 'soft portrait'], opts: ['none', 'black and white', 'vintage', 'vivid', 'soft portrait'] },
      { k: 'fmt', l: 'Export format', t: 'select', v: 'jpg', o: ['jpg', 'png', 'webp'], opts: ['jpg', 'png', 'webp'] },
      { k: 'q', l: 'Export quality (1-100)', t: 'number', v: '88' }
    ],
    run(v) {
      const w = clipPx(num(v.w, 1000)), h = clipPx(num(v.h, 1000));
      let bri = clamp(num(v.bri, 100), 10, 300);
      let con = clamp(num(v.con, 100), 10, 300);
      let sat = clamp(num(v.sat, 100), 0, 300);
      let sharp = clamp(num(v.sharp, 0), 0, 3);
      const temp = clamp(num(v.temp, 0), -100, 100);
      const q = clamp(Math.round(num(v.q, 88)), 1, 100);
      const preset = String(v.preset || 'none');
      const fmtOut = String(v.fmt || 'jpg');
      const px = w * h;
      const notes = [];
      if (preset === 'black and white') { sat = 0; notes.push('Black and white sets saturation to 0 and drops the colour channels before sharpening.'); }
      if (preset === 'vintage') { sat = sat * 0.8; con = con * 0.95; notes.push('Vintage combines a sepia wash with slightly lifted blacks.'); }
      if (preset === 'vivid') { sat = sat + 25; con = con + 12; notes.push('Vivid pushes saturation and contrast; watch for clipped highlights.'); }
      if (preset === 'soft portrait') { sharp = sharp * 0.5; con = con * 0.9; notes.push('Soft portrait halves sharpening so skin texture is not exaggerated.'); }

      const dSat = Math.round(sat - 100), dCon = Math.round(con - 100), dBri = Math.round(bri - 100);
      const sigma = sharp > 1.5 ? '1.0' : '0.8';
      const tune = [];
      if (preset === 'black and white') tune.push('-colorspace Gray');
      if (preset === 'vintage') tune.push("-sepia-tone 75% -fill '#f2e2c4' -colorize 10%");
      tune.push('-modulate ' + Math.round(bri) + ',' + Math.round(sat) + ',100');
      if (dCon !== 0) tune.push('-brightness-contrast 0x' + dCon);
      if (preset === 'soft portrait') tune.push('-sigmoidal-contrast 3,50%');
      if (sharp > 0) tune.push('-unsharp 0x' + sigma + '+' + nf(sharp, 2) + '+0.02');
      const warm = temp > 0;
      const mix = clamp(Math.abs(temp) * 0.20, 0, 30);
      const cmd = 'magick input.' + (fmtOut === 'jpg' ? 'jpg' : 'png') + ' ' +
        tune.join(' ') +
        (Math.abs(temp) >= 3
          ? " \\( +clone -fill '" + (warm ? '#ff9a3c' : '#3f7bff') + "' -colorize 100 \\) -compose blend -define compose:args=" + nf(mix, 0) + ' -composite'
          : '') +
        ' -quality ' + q + ' -strip output.' + fmtOut;

      const bytesPerPx = fmtOut === 'png' ? 1.6 : fmtOut === 'webp' ? 0.0038 * q * 0.62 : 0.0038 * q;
      const est = px * bytesPerPx;
      const clipRisk = dBri + Math.max(0, dCon) * 0.5;
      const verdict = clipRisk > 25 ? 'HIGH - pull brightness or contrast back by 8-10 points'
        : clipRisk > 12 ? 'MODERATE - check the highlight warning overlay after export'
          : 'LOW - this edit should stay inside the tonal range';
      return [
        head('Image enhancer plan'),
        kv('Source pixels', w + ' x ' + h + '  (' + nf(px / 1e6, 2) + ' MP)'),
        kv('Aspect', ratio(w, h) + '  (' + aspectName(w, h) + ')'),
        kv('Preset', preset),
        kv('Brightness delta', (dBri >= 0 ? '+' : '') + dBri + '%  (scale x' + nf(bri / 100, 2) + ')'),
        kv('Contrast delta', (dCon >= 0 ? '+' : '') + dCon),
        kv('Saturation', Math.round(sat) + '%  (scale x' + nf(sat / 100, 2) + ')'),
        kv('Sharpening', 'unsharp sigma ' + sigma + ', amount ' + nf(sharp, 2)),
        kv('Temperature', (temp > 0 ? '+' : '') + Math.round(temp) + '  ->  ' + nf(mix, 0) + '% ' + (warm ? 'warm' : 'cool') + ' blend'),
        '',
        sub('ImageMagick command'),
        cmd,
        '',
        sub('What to expect'),
        kv('Export', fmtOut.toUpperCase() + ' at quality ' + q),
        kv('Estimated file size', bytes(est) + '  (range ' + bytes(est * 0.7) + ' to ' + bytes(est * 1.4) + ')'),
        kv('Uncompressed basis', bytes(px * 3) + ' at 24 bit'),
        kv('Highlight risk', verdict),
        kv('Print size at 300 ppi', nf(w / 300, 2) + ' x ' + nf(h / 300, 2) + ' in'),
        '',
        sub('Slider sanity check'),
        '  Brightness ' + bar(bri / 200) + '   target 100 is neutral',
        '  Contrast   ' + bar(con / 200) + '   target 100 is neutral',
        '  Saturation ' + bar(sat / 200) + '   target 100 is neutral',
        '  Sharpening ' + bar(sharp / 3),
        '',
        notes.length ? 'Notes: ' + notes.join(' ') : 'No preset applied: the command contains only your slider values.',
        'Batch hint: replace input.jpg with *.jpg and append -path out/ to process a folder.'
      ].join('\n');
    }
  });

  add({
    id: 'image-opacity-changer',
    name: 'Image Opacity Changer',
    group: 'Image Tools',
    desc: 'Convert an opacity percentage into alpha values and gradient masks, with commands that keep transparency intact.',
    fields: [
      { k: 'op', l: 'Opacity (0-100 %)', t: 'number', v: '65' },
      { k: 'mode', l: 'Mode', t: 'select', v: 'uniform', o: ['uniform', 'linear gradient', 'radial gradient', 'edge fade'], opts: ['uniform', 'linear gradient', 'radial gradient', 'edge fade'] },
      { k: 'dir', l: 'Gradient direction', t: 'select', v: 'left to right', o: ['left to right', 'top to bottom', 'diagonal'], opts: ['left to right', 'top to bottom', 'diagonal'] },
      { k: 'from', l: 'Gradient start opacity (%)', t: 'number', v: '100' },
      { k: 'to', l: 'Gradient end opacity (%)', t: 'number', v: '0' },
      { k: 'w', l: 'Image width (px)', t: 'number', v: '1200' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '800' },
      { k: 'fmt', l: 'Export format', t: 'select', v: 'png', o: ['png', 'webp', 'jpg'], opts: ['png', 'webp', 'jpg'] }
    ],
    run(v) {
      const op = clamp(num(v.op, 50), 0, 100);
      const mode = String(v.mode || 'uniform');
      const dir = String(v.dir || 'left to right');
      const from = clamp(num(v.from, 100), 0, 100), to = clamp(num(v.to, 0), 0, 100);
      const w = clipPx(num(v.w, 1000)), h = clipPx(num(v.h, 1000));
      const fmtOut = String(v.fmt || 'png');
      const alpha = Math.round(op * 255 / 100);
      const hex2 = (n) => n.toString(16).padStart(2, '0').toUpperCase();
      const mult = nf(op / 100, 4);
      const avg = (from + to) / 2;
      const lines = [
        head('Opacity plan'),
        kv('Requested opacity', nf(op, 1) + '%'),
        kv('Alpha byte (0-255)', String(alpha) + '  =  ' + hex2(alpha) + ' hex'),
        kv('CSS shorthand', 'opacity: ' + nf(op / 100, 2) + ';'),
        kv('CSS 8-digit colour', '#RRGGBB' + hex2(alpha) + '  (alpha last)'),
        kv('Multiply factor', mult),
        '',
        sub('Compositing on a background'),
        'Over white, a mid grey (128) channel ends at ' + Math.round(128 * op / 100 + 255 * (1 - op / 100)) + '.',
        'Over black it ends at ' + Math.round(128 * op / 100) + '.',
        'Ink coverage kept: ' + nf(op, 1) + '%  ' + bar(op / 100),
        ''
      ];
      if (mode === 'uniform') {
        lines.push(sub('ImageMagick: uniform alpha'));
        lines.push('magick in.png -alpha set -channel A -evaluate multiply ' + mult + ' +channel -strip out.' + fmtOut);
        lines.push('');
        lines.push('Batch version: magick mogrify -alpha set -channel A -evaluate multiply ' + mult + ' +channel -format ' + fmtOut + ' *.png');
      } else if (mode === 'linear gradient') {
        const grad = dir === 'top to bottom' ? "gradient:'#ffffff-#000000'" : "gradient:'#000000-#ffffff'";
        const flip = dir === 'top to bottom' ? '-flip' : dir === 'diagonal' ? '-rotate 45 -gravity center -extent ' + w + 'x' + h : '-rotate 90';
        lines.push(sub('ImageMagick: linear gradient mask'));
        lines.push('magick in.png \\( -size ' + w + 'x' + h + ' ' + grad + ' ' + flip + ' \\) -alpha off -compose CopyOpacity -composite out.' + fmtOut);
        lines.push('');
        lines.push('The mask runs ' + from + '% to ' + to + '% opacity, so the average coverage is ' + nf(avg, 1) + '%.');
        lines.push('Swap the two colours in the gradient to reverse the fade direction.');
      } else if (mode === 'radial gradient') {
        lines.push(sub('ImageMagick: radial vignette mask'));
        lines.push('magick in.png \\( -size ' + w + 'x' + h + ' radial-gradient:white-black \\) -alpha off -compose CopyOpacity -composite out.' + fmtOut);
        lines.push('');
        lines.push('radial-gradient:white-black is opaque in the centre and clear at the edge.');
        lines.push('For a tighter hot spot add -define gradient:radii=' + Math.round(w * 0.35) + ',' + Math.round(w * 0.35) + ' to the mask.');
      } else {
        lines.push(sub('ImageMagick: edge fade'));
        lines.push('magick in.png -alpha set -background none -vignette 0x' + Math.round(Math.min(w, h) * 0.12) + ' out.' + fmtOut);
        lines.push('');
        lines.push('A vignette of 0x' + Math.round(Math.min(w, h) * 0.12) + ' fades the last ~' + Math.round(Math.min(w, h) * 0.18) + ' px of each edge to transparent.');
      }
      lines.push('');
      lines.push(sub('Caveats'));
      if (fmtOut === 'jpg') lines.push('JPEG has no alpha channel. The transparency is flattened against the background colour, so export PNG or WebP instead.');
      else lines.push('PNG and WebP keep the alpha channel; PNG uses about ' + bytes(w * h * 4) + ' before compression for this canvas.');
      lines.push('Resizing a semi-transparent edge resamples premultiplied values, so scale first and apply opacity last.');
      return lines.join('\n');
    }
  });

  add({
    id: 'image-splitter',
    name: 'Image Splitter',
    group: 'Image Tools',
    desc: 'Divide one image into a rows-by-columns grid with optional overlap, listing tile sizes, offsets and the crop commands.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: '3000' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '2000' },
      { k: 'cols', l: 'Columns', t: 'number', v: '3' },
      { k: 'rows', l: 'Rows', t: 'number', v: '2' },
      { k: 'ov', l: 'Overlap per tile (px)', t: 'number', v: '0' },
      { k: 'prefix', l: 'File name prefix', t: 'text', v: 'tile' }
    ],
    run(v) {
      const w = clipPx(num(v.w, 3000)), h = clipPx(num(v.h, 2000));
      const cols = clamp(Math.round(num(v.cols, 3)), 1, 30);
      const rows = clamp(Math.round(num(v.rows, 2)), 1, 30);
      const ov = clamp(Math.round(num(v.ov, 0)), 0, Math.floor(Math.min(w, h) / 4));
      const pre = String(v.prefix || 'tile').replace(/[^A-Za-z0-9_-]/g, '') || 'tile';
      const baseW = Math.ceil(w / cols), baseH = Math.ceil(h / rows);
      const count = cols * rows;
      const tiles = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = Math.min(w - 1, c * baseW);
          const y = Math.min(h - 1, r * baseH);
          const tw = Math.min(baseW + ov, w - x);
          const th = Math.min(baseH + ov, h - y);
          tiles.push({ r: r, c: c, x: x, y: y, w: tw, h: th });
        }
      }
      const area = w * h;
      const covered = tiles.reduce((s, t) => s + t.w * t.h, 0);
      const shown = tiles.slice(0, 8);
      const rowsOut = shown.map((t) => [' ' + (t.r + 1) + ',' + (t.c + 1), t.w + 'x' + t.h, '+' + t.x + '+' + t.y, pre + '_r' + (t.r + 1) + 'c' + (t.c + 1) + '.png']);
      const out = [
        head('Split plan'),
        kv('Source', w + ' x ' + h + ' px  (' + nf(area / 1e6, 2) + ' MP, ' + ratio(w, h) + ')'),
        kv('Grid', cols + ' columns x ' + rows + ' rows = ' + count + ' tiles'),
        kv('Base tile size', baseW + ' x ' + baseH + ' px'),
        kv('Overlap', ov + ' px  (' + (ov ? nf(safeDiv(ov, baseW) * 100, 1) : '0') + '% of tile width)'),
        kv('Pixels written', nf(covered / 1e6, 2) + ' MP  (' + nf(safeDiv(covered, area) * 100, 1) + '% of the source)'),
        '',
        sub('Tiles'),
        tbl([['row,col', 'size', 'offset', 'file']].concat(rowsOut), [8, 12, 12, 24]),
        '',
        count > shown.length ? '... ' + (count - shown.length) + ' more tiles follow the same pattern' : 'All tiles are listed above.',
        '',
        sub('Commands'),
        'magick in.jpg -crop ' + (baseW + ov) + 'x' + (baseH + ov) + '+0+0 +repage ' + pre + '_r1c1.png',
        'Or drive the loop from this shell snippet:',
        '  W=' + w + '; H=' + h + '; CW=' + baseW + '; CH=' + baseH + '; OV=' + ov,
        '  for r in $(seq 0 ' + (rows - 1) + '); do for c in $(seq 0 ' + (cols - 1) + '); do',
        '    magick in.jpg -crop $((CW+OV))x$((CH+OV))+$((c*CW))+$((r*CH)) +repage ' + pre + '_r$((r+1))c$((c+1)).png',
        '  done; done',
        '',
        sub('Checks'),
        'Last column/row is clamped so no tile runs past the edge.',
        ov > 0 ? 'Overlap helps stitching tools find matching features; keep it at 10-20% of the tile width.' : 'With zero overlap a satin stitch seam may show when tiles are rejoined.',
        count > 36 ? 'Warning: ' + count + ' files is a lot of inodes; consider 2 passes instead of one big grid.' : 'Tile count is manageable for a single batch run.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'image-to-ascii-art-converter',
    name: 'Image to ASCII Art Converter',
    group: 'Image Tools',
    desc: 'Size an ASCII rendering of a photo: column count, character-cell aspect correction, ramp choice and the export commands.',
    fields: [
      { k: 'cols', l: 'Output width (characters)', t: 'number', v: '100' },
      { k: 'w', l: 'Source width (px)', t: 'number', v: '1920' },
      { k: 'h', l: 'Source height (px)', t: 'number', v: '1080' },
      { k: 'charset', l: 'Character ramp', t: 'select', v: 'classic 10 level', o: ['classic 10 level', 'blocks', 'binary', 'detailed 70 level'], opts: ['classic 10 level', 'blocks', 'binary', 'detailed 70 level'] },
      { k: 'invert', l: 'Invert (dark background)', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
      { k: 'color', l: 'Colour output', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] }
    ],
    run(v) {
      const cols = clamp(Math.round(num(v.cols, 100)), 10, 400);
      const w = clipPx(num(v.w, 1920)), h = clipPx(num(v.h, 1080));
      const cs = String(v.charset || 'classic 10 level');
      const rampMap = {
        'classic 10 level': ' .:-=+*#%@',
        blocks: ' .:-=+*#%@',
        binary: ' .',
        'detailed 70 level': " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
      };
      let ramp = rampMap[cs] || rampMap['classic 10 level'];
      if (cs === 'blocks') ramp = ' \u2591\u2592\u2593\u2588';
      const invert = String(v.invert) === 'yes';
      if (invert) ramp = ramp.split('').reverse().join('');
      const cellAspect = 0.5;
      const rows = Math.max(1, Math.round(cols * (h / w) * cellAspect));
      const cells = cols * rows;
      const sampleStep = Math.max(1, Math.round(w / cols));
      const perLine = cols + (String(v.color) === 'yes' ? 12 : 1);
      const outBytes = rows * perLine;
      const preview = ramp.split('').map((c, i) => c + c + c).join('');
      return [
        head('ASCII art sizing'),
        kv('Source', w + ' x ' + h + ' px  (' + aspectName(w, h) + ')'),
        kv('Columns requested', String(cols) + ' characters'),
        kv('Rows needed', String(rows) + '  (cell aspect 2:1 correction, factor ' + nf(cellAspect, 2) + ')'),
        kv('Total cells', nf(cells, 0) + '  (1 character each)'),
        kv('One pixel per cell', 'sample every ' + sampleStep + ' px across'),
        kv('Ramp', cs + ' - ' + ramp.length + ' levels'),
        kv('Inverted', invert ? 'yes (for light text on a dark terminal)' : 'no'),
        '',
        sub('Ramp preview'),
        preview,
        '',
        sub('Output size'),
        kv('Characters written', nf(outBytes, 0)),
        kv('As a text file', bytes(outBytes)),
        kv('On an 80-column terminal', cols <= 80 ? 'fits' : 'will wrap - use 78 columns or fewer'),
        kv('On a 120-column terminal', cols <= 120 ? 'fits' : 'will wrap'),
        '',
        sub('Export steps'),
        '1. Flatten to grey at exactly ' + cols + ' columns (height follows automatically):',
        '   magick input.jpg -resize ' + cols + 'x -colorspace Gray -depth 8 gray:frame.bin',
        '2. Map each byte to the ramp in a script:',
        '   python3 - <<\'PY\'',
        '   ramp = "' + ramp.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"',
        '   d = open("frame.bin","rb").read(); w, hh = ' + cols + ', ' + rows,
        '   for y in range(hh): print("".join(ramp[min(len(ramp)-1, b*len(ramp)//256)] for b in d[y*w:(y+1)*w]))',
        '   PY',
        '3. Redirect to a .txt file and paste into a monospaced context.',
        '',
        sub('Tuning'),
        'Fewer columns = bolder shapes; more columns = smoother greys but unreadable at small zoom.',
        'Ramp choice matters more than resolution: the 5-level blocks ramp reads well in chat, the 70-level ramp suits file output.',
        'Colour output triples the byte count because each character carries an ANSI escape code.'
      ].join('\n');
    }
  });

  add({
    id: 'image-to-svg-tracer',
    name: 'Image to SVG Tracer',
    group: 'Image Tools',
    desc: 'Plan a raster-to-vector trace: posterise levels, potrace flags, expected path count and an honest size estimate.',
    fields: [
      { k: 'w', l: 'Source width (px)', t: 'number', v: '1200' },
      { k: 'h', l: 'Source height (px)', t: 'number', v: '800' },
      { k: 'colors', l: 'Colour layers (1 = silhouette)', t: 'number', v: '8' },
      { k: 'thr', l: 'Threshold for silhouettes (%)', t: 'number', v: '50' },
      { k: 'blur', l: 'Pre-blur radius (px)', t: 'number', v: '0.5' },
      { k: 'simplify', l: 'Path simplify tolerance', t: 'number', v: '0.2' },
      { k: 'mode', l: 'Mode', t: 'select', v: 'colour layers', o: ['colour layers', 'monochrome silhouette'], opts: ['colour layers', 'monochrome silhouette'] }
    ],
    run(v) {
      const w = clipPx(num(v.w, 1200)), h = clipPx(num(v.h, 800));
      const colors = clamp(Math.round(num(v.colors, 8)), 1, 32);
      const thr = clamp(num(v.thr, 50), 1, 99);
      const blur = clamp(num(v.blur, 0), 0, 10);
      const opt = clamp(num(v.simplify, 0.2), 0, 5);
      const mono = String(v.mode || '').indexOf('mono') === 0;
      const px = w * h;
      const turd = Math.max(2, Math.round(px * 0.000015));
      const estPaths = mono ? Math.max(1, Math.round(px / 60000)) : colors * Math.max(1, Math.round(px / 90000));
      const nodeEst = Math.round((w + h) * (mono ? 1.2 : colors * 0.8));
      const svgBytes = nodeEst * 11;
      const lines = [
        head('Vector trace plan'),
        kv('Source', w + ' x ' + h + ' px  (' + nf(px / 1e6, 2) + ' MP)'),
        kv('Mode', mono ? 'monochrome silhouette' : 'colour layers'),
        kv('Colours', mono ? '1 (black/white)' : String(colors)),
        kv('Pre-blur', nf(blur, 2) + ' px'),
        kv('Threshold', thr + '%'),
        kv('Speckle removal (turdsize)', String(turd) + ' px'),
        kv('Simplify tolerance', nf(opt, 2)),
        '',
        sub('Steps'),
        '1. Normalise and posterise:',
        '   magick input.png -colorspace sRGB -filter Lanczos -resize ' + w + 'x' + h + (blur > 0 ? ' -blur 0x' + nf(blur, 2) : '') + ' work.png'
      ];
      if (mono) {
        lines.push('   magick work.png -colorspace Gray -threshold ' + thr + '% -negate mono.pgm');
        lines.push('2. Trace to SVG:');
        lines.push('   potrace mono.pgm -s -o traced.svg --turdsize ' + turd + ' --alphamax 1.0 --opttolerance ' + nf(opt, 2));
      } else {
        lines.push('   magick work.png -colors ' + colors + ' -depth 8 posterised.png');
        lines.push('2. Trace each colour layer (repeat per palette entry):');
        lines.push('   magick posterised.png -fill white +opaque "rgb(R,G,B)" -fill black -opaque "rgb(R,G,B)" -threshold 50% layer.pgm');
        lines.push('   potrace layer.pgm -s -o layer.svg --turdsize ' + turd + ' --opttolerance ' + nf(opt, 2));
        lines.push('3. Merge the layers back to front with the sampled palette as fill colours:');
        lines.push('   magick posterised.png -format %c histogram:info:-   # palette + pixel share');
      }
      lines.push('');
      lines.push(sub('What you should expect'));
      lines.push(kv('Estimated paths', String(estPaths) + ' contours'));
      lines.push(kv('Approx SVG size', bytes(svgBytes) + '  (range ' + bytes(svgBytes * 0.5) + ' to ' + bytes(svgBytes * 2) + ')'));
      lines.push(kv('Nodes per path', nf(safeDiv(nodeEst, estPaths), 1)));
      lines.push(kv('Versus source raster', nf(safeDiv(svgBytes, px * 3) * 100, 1) + '% of a 24-bit bitmap'));
      lines.push(kv('Print size at 300 ppi', nf(w / 300, 2) + ' x ' + nf(h / 300, 2) + ' in'));
      lines.push('');
      lines.push(sub('Reality check'));
      lines.push(' Tracing redraws shapes; it cannot invent detail that is not in the pixels. Photos need 8-16 layers and look like cut paper.');
      lines.push(' Logos, line art and scans of signatures trace beautifully at 2-4 colours with the blur left at 0.5 px.');
      lines.push(' Lower the tolerance for text and thin strokes, raise it for hand-drawn art with rough edges.');
      lines.push(' Check the trace at 400% zoom: jaggies there mean the threshold is clipping anti-aliased edges.');
      return lines.join('\n');
    }
  });

  add({
    id: 'image-upscaler',
    name: 'Image Upscaler',
    group: 'Image Tools',
    desc: 'Work out target pixels, memory and print size for a 2x to 8x upscale, with the right command for each resampling method.',
    fields: [
      { k: 'w', l: 'Source width (px)', t: 'number', v: '1200' },
      { k: 'h', l: 'Source height (px)', t: 'number', v: '800' },
      { k: 'factor', l: 'Scale factor (2x, 3x, 4x, 8x)', t: 'select', v: '2', o: ['2', '3', '4', '8'], opts: ['2', '3', '4', '8'] },
      { k: 'method', l: 'Method', t: 'select', v: 'lanczos', o: ['lanczos', 'nearest neighbour', 'waifu2x', 'realesrgan'], opts: ['lanczos', 'nearest neighbour', 'waifu2x', 'realesrgan'] },
      { k: 'dpi', l: 'Target print resolution (dpi)', t: 'number', v: '300' }
    ],
    run(v) {
      const w = clipPx(num(v.w, 1200)), h = clipPx(num(v.h, 800));
      const factor = clamp(Math.round(num(v.factor, 2)), 2, 8);
      const method = String(v.method || 'lanczos');
      const dpi = clamp(num(v.dpi, 300), 36, 2400);
      const tw = w * factor, th = h * factor;
      const tpx = tw * th, spx = w * h;
      const ramMB = (tpx * 4 * 3) / 1048576;
      const alpha = method === 'nearest neighbour';
      const cmds = {
        lanczos: 'magick input.png -filter Lanczos -resize ' + (factor * 100) + '% -unsharp 0x0.75+0.6+0.02 output.png',
        'nearest neighbour': 'magick input.png -filter point -resize ' + (factor * 100) + '% output.png',
        waifu2x: factor === 2
          ? 'waifu2x-ncnn-vulkan -i input.png -o output.png -s 2 -n 2 -g 0'
          : 'waifu2x-ncnn-vulkan -i input.png -o step1.png -s 2 -n 2 -g 0 && ' + (factor === 4 ? 'waifu2x-ncnn-vulkan -i step1.png -o output.png -s 2 -n 2 -g 0' : 'waifu2x-ncnn-vulkan -i step1.png -o output.png -s 4 -n 2 -g 0'),
        realesrgan: 'realesrgan-ncnn-vulkan -i input.png -o output.png -s 4 -n realesrgan-x4plus' + (factor === 2 ? ' && magick output.png -resize 50% output_2x.png' : '')
      };
      const timePerMP = method === 'nearest neighbour' ? 0.1 : method === 'lanczos' ? 0.6 : method === 'waifu2x' ? 22 : 9;
      const estSec = safeDiv(tpx, 1e6) * timePerMP;
      const mpLimit = 100;
      return [
        head('Upscale plan'),
        kv('Source', w + ' x ' + h + ' px  (' + nf(spx / 1e6, 2) + ' MP)'),
        kv('Factor', factor + 'x'),
        kv('Target', tw + ' x ' + th + ' px  (' + nf(tpx / 1e6, 2) + ' MP)'),
        kv('Pixel increase', nf(tpx / spx, 1) + ' times'),
        kv('Working memory', 'about ' + nf(ramMB, 0) + ' MB (RGB float + scratch buffers)'),
        kv('Print size', nf(tw / dpi, 2) + ' x ' + nf(th / dpi, 2) + ' in at ' + dpi + ' dpi'),
        kv('Original at same print', nf(safeDiv(w, tw / dpi), 0) + ' ppi - ' + (safeDiv(w, tw / dpi) >= 240 ? 'already fine for print' : 'too low for a sharp print')),
        '',
        sub('Command'),
        cmds[method],
        '',
        sub('Method notes'),
        alpha
          ? 'Nearest neighbour only preserves pixel art: it copies each pixel, so photos turn into blocks with no new detail.'
          : method === 'lanczos'
            ? 'Lanczos is a resampling filter: edges stay clean but no new detail appears. Add a light unsharp pass.'
            : method === 'waifu2x'
              ? 'waifu2x is a neural upscaler tuned for anime and line art. Noise level 2 suits JPEG sources.'
              : 'Real-ESRGAN adds invented texture and works best on photos; faces and text can warp at 4x.',
        '',
        sub('Checks'),
        kv('Estimated compute time', estSec < 90 ? nf(estSec, 0) + ' s on a mid GPU' : nf(estSec / 60, 1) + ' min on a mid GPU'),
        kv('Files above 100 MP', tpx > mpLimit * 1e6 ? 'yes - split into tiles or reduce the factor' : 'no'),
        kv('Estimated PNG output', bytes(tpx * (alpha ? 0.6 : 1.4))),
        kv('Estimated max print', nf(Math.sqrt(tpx) / dpi * 1.414, 1) + ' in on the diagonal'),
        '',
        'Order matters: crop and colour-correct before upscaling, then resize the final result down for social crops.',
        'If the target is only for screen, cap the long edge at about 2x the display width - extra pixels are invisible.'
      ].join('\n');
    }
  });

  add({
    id: 'lorem-picsum-placeholder-image-generator',
    name: 'Lorem Picsum / Placeholder Image Generator',
    group: 'Image Tools',
    desc: 'Build placeholder image URLs at any size, with ready HTML, CSS and srcset snippets plus a size and aspect check.',
    fields: [
      { k: 'w', l: 'Width (px)', t: 'number', v: '800' },
      { k: 'h', l: 'Height (px)', t: 'number', v: '600' },
      { k: 'seed', l: 'Seed or photo id', t: 'text', v: 'splitcraft' },
      { k: 'grain', l: 'Greyscale', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
      { k: 'blur', l: 'Blur (0-10)', t: 'number', v: '0' },
      { k: 'txt', l: 'Caption for the text placeholder', t: 'text', v: 'Preview 800x600' }
    ],
    run(v) {
      const w = clamp(Math.round(num(v.w, 800)), 16, 4000);
      const h = clamp(Math.round(num(v.h, 600)), 16, 4000);
      const seedRaw = String(v.seed || 'splitcraft').trim();
      const seed = encodeURIComponent(seedRaw || 'splitcraft');
      const grey = String(v.grain) === 'yes';
      const blur = clamp(Math.round(num(v.blur, 0)), 0, 10);
      const caption = String(v.txt || 'Preview').slice(0, 60);
      const q = [];
      if (grey) q.push('grayscale');
      if (blur > 0) q.push('blur=' + blur);
      const qs = q.length ? '?' + q.join('&') : '';
      const picsum = 'https://picsum.photos/seed/' + seed + '/' + w + '/' + h + qs;
      const idNum = /^\d+$/.test(seedRaw) ? seedRaw : '';
      const byId = idNum ? 'https://picsum.photos/id/' + idNum + '/' + w + '/' + h + qs : '';
      const px = w * h;
      const ratioStr = ratio(w, h);
      const txtUrl = 'https://placehold.co/' + w + 'x' + h + '/1f2937/ffffff?text=' + encodeURIComponent(caption);
      const dummy = 'https://dummyimage.com/' + w + 'x' + h + '/1f2937/ffffff.png&text=' + encodeURIComponent(caption);
      const lines = [
        head('Placeholder URLs'),
        kv('Size', w + ' x ' + h + ' px'),
        kv('Aspect', ratioStr + '  (' + aspectName(w, h) + ')'),
        kv('Megapixels', nf(px / 1e6, 3)),
        kv('Total bytes (RGB)', bytes(px * 3)),
        '',
        sub('Lorem Picsum (random photo, stable per seed)'),
        picsum
      ];
      if (byId) {
        lines.push('Fixed photo id ' + idNum + ':');
        lines.push(byId);
      }
      lines.push('');
      lines.push(sub('Text placeholder (deterministic, no photo)'));
      lines.push(txtUrl);
      lines.push(dummy);
      lines.push('');
      lines.push(sub('HTML'));
      lines.push('<img src="' + picsum + '" width="' + w + '" height="' + h + '" alt="' + escHtml(caption) + '" loading="lazy">');
      lines.push('');
      lines.push(sub('Responsive srcset'));
      lines.push('<img src="' + picsum + '"');
      lines.push('     srcset="' + 'https://picsum.photos/seed/' + seed + '/' + Math.round(w * 0.5) + '/' + Math.round(h * 0.5) + qs + ' ' + Math.round(w * 0.5) + 'w, ' + picsum + ' ' + w + 'w, ' + 'https://picsum.photos/seed/' + seed + '/' + w * 2 + '/' + h * 2 + qs + ' ' + w * 2 + 'w"');
      lines.push('     sizes="(max-width: 600px) 100vw, ' + w + 'px" alt="' + escHtml(caption) + '">');
      lines.push('');
      lines.push(sub('CSS box (no network call)'));
      lines.push('.placeholder {');
      lines.push('  aspect-ratio: ' + w + ' / ' + h + ';');
      lines.push('  width: 100%;');
      lines.push('  background: #e5e7eb url("' + picsum + '") center/cover no-repeat;');
      lines.push('  border-radius: 8px;');
      lines.push('}');
      lines.push('');
      lines.push(sub('Notes'));
      lines.push(' A new seed gives a different photo; the same seed always returns the same picture, so screenshots stay stable.');
      lines.push(' Picsum serves JPEG at the requested box - the image is cropped to fit, never stretched.');
      lines.push(' Add ?random=' + Math.round(px / 1000) + ' only when you want a fresh image per request.');
      lines.push(' For offline builds, drop a local ' + w + 'x' + h + ' grey PNG in and keep the same markup.');
      return lines.join('\n');
    }
  });

  add({
    id: 'manga-translator',
    name: 'Manga Translator',
    group: 'Image Tools',
    desc: 'Plan a manga page translation run: bubble detection, OCR, machine translation and typesetting, with page-time and cost estimates.',
    fields: [
      { k: 'pages', l: 'Pages to translate', t: 'number', v: '20' },
      { k: 'bubbles', l: 'Speech bubbles per page', t: 'number', v: '14' },
      { k: 'src', l: 'Source language', t: 'select', v: 'japanese', o: ['japanese', 'korean', 'chinese', 'spanish', 'portuguese'], opts: ['japanese', 'korean', 'chinese', 'spanish', 'portuguese'] },
      { k: 'dst', l: 'Target language', t: 'select', v: 'english', o: ['english', 'hindi', 'spanish', 'french', 'german'], opts: ['english', 'hindi', 'spanish', 'french', 'german'] },
      { k: 'engine', l: 'Pipeline', t: 'select', v: 'manga-ocr + ctranslate2', o: ['manga-ocr + ctranslate2', 'paddleocr + argos', 'cloud vision + deepl'], opts: ['manga-ocr + ctranslate2', 'paddleocr + argos', 'cloud vision + deepl'] },
      { k: 'keep', l: 'Output', t: 'select', v: 'typeset PNG', o: ['typeset PNG', 'translated PDF', 'text script only'], opts: ['typeset PNG', 'translated PDF', 'text script only'] }
    ],
    run(v) {
      const pages = clamp(Math.round(num(v.pages, 10)), 1, 500);
      const perPage = clamp(Math.round(num(v.bubbles, 10)), 1, 80);
      const src = String(v.src || 'japanese');
      const dst = String(v.dst || 'english');
      const engine = String(v.engine || 'manga-ocr + ctranslate2');
      const outFmt = String(v.keep || 'typeset PNG');
      const bubbles = pages * perPage;
      const charsPerBubble = src === 'japanese' || src === 'chinese' ? 26 : 58;
      const srcChars = bubbles * charsPerBubble;
      const dstChars = Math.round(srcChars * (dst === 'english' ? 1.35 : 1.15));
      const secPerBubble = engine.indexOf('cloud') === 0 ? 1.6 : engine.indexOf('paddle') === 0 ? 4.2 : 2.8;
      const ocrSec = bubbles * secPerBubble;
      const autoMin = (ocrSec + bubbles * 1.1) / 60;
      const reviewMin = pages * (engine.indexOf('cloud') === 0 ? 2.2 : 3.6);
      const totalMin = autoMin + reviewMin;
      return [
        head('Manga translation plan'),
        kv('Direction', src + ' -> ' + dst),
        kv('Volume', pages + ' pages x ~' + perPage + ' bubbles = ' + bubbles + ' balloons'),
        kv('Source characters', nf(srcChars, 0)),
        kv('Target characters', nf(dstChars, 0) + ' after expansion'),
        kv('Output', outFmt),
        '',
        sub('Pipeline: ' + engine),
        '1. Unzip and sort pages:  mkdir raw out && unzip -q chapter.zip -d raw && ls raw/*.png | sort -V',
        '2. Detect balloons and text regions (mask-aware detector keeps art intact):',
        '   python3 -m manga_translator --mode batch --use-detector --detector-model dbconvnext --input raw --output out/detected',
        '3. OCR (' + (engine.indexOf('manga-ocr') === 0 ? 'manga-ocr handles vertical Japanese columns out of the box' : engine.indexOf('paddle') === 0 ? 'PaddleOCR with the vertical model for CJK columns' : 'cloud OCR returns confident polygons and needs a key') + '):',
        '   python3 -m manga_ocr --input out/detected --output out/text.jsonl',
        '4. Translate each balloon as a whole unit, never line by line:',
        '   ct2-translator --model opus-mt-' + src.slice(0, 2) + '-' + dst.slice(0, 2) + ' --input out/text.jsonl --output out/translated.jsonl',
        '5. Typeset back into the cleaned balloon area with a comic font and centred wrapping:',
        '   python3 -m manga_translator --mode typeset --input out/translated.jsonl --font "Comic Neue" --output out/final',
        '',
        sub('Effort'),
        kv('Automatic stage', nf(autoMin, 0) + ' min for OCR + translation'),
        kv('Human review / rewrap', nf(reviewMin, 0) + ' min'),
        kv('Total realistic', nf(totalMin / 60, 1) + ' hours  (' + nf(safeDiv(totalMin, pages), 1) + ' min per page)'),
        kv('Balloons per hour', nf(safeDiv(bubbles, totalMin / 60), 0)),
        '',
        sub('Quality gates before you ship'),
        '  Reading order: right-to-left for Japanese manga, left-to-right for most western comics.',
        '  Honourifics, sound effects and handwritten shouts need a human pass - MT flattens them.',
        '  Text must fit the balloon: shrink to 85% before widening the balloon shape.',
        '  Keep a glossary for recurring names so the same character is spelled the same way each chapter.',
        '  Check every page at 100% for leftover OCR text under the new lettering.',
        '',
        sub('Honest limits'),
        'This page cannot read the image files you have, so nothing is translated here - the plan above is the local pipeline.',
        'Cloud OCR plus a commercial MT engine gives the best raw output but sends the pages off-device; check the scanlation rights first.',
        'Machine output typically needs 15-25% of balloons reworded by a human before it reads naturally.'
      ].join('\n');
    }
  });

  add({
    id: 'menu-translator',
    name: 'Menu Translator',
    group: 'Image Tools',
    desc: 'Translate common Spanish, French and Italian menu words with a local glossary, flag allergens and spot prices line by line.',
    fields: [
      { k: 'text', l: 'Menu lines (one dish per line)', t: 'textarea', v: 'Paella de mariscos 18,50\nGazpacho con pan y ajo 6,00\nTortilla de patatas 5,50\nPollo al horno con limón 12,00\nHelado de queso 4,50' },
      { k: 'lang', l: 'Menu language', t: 'select', v: 'spanish', o: ['spanish', 'french', 'italian'], opts: ['spanish', 'french', 'italian'] },
      { k: 'cur', l: 'Currency', t: 'select', v: 'EUR', o: ['EUR', 'USD', 'GBP', 'INR'], opts: ['EUR', 'USD', 'GBP', 'INR'] }
    ],
    run(v) {
      const raw = String(v.text || '');
      const lang = String(v.lang || 'spanish');
      const cur = String(v.cur || 'EUR');
      const sym = { EUR: '\u20ac', USD: '$', GBP: '\u00a3', INR: '\u20b9' }[cur] || '';
      const GLOSS = {
        spanish: {
          mariscos: 'seafood', pescado: 'fish', gambas: 'prawns', pulpo: 'octopus', jamon: 'cured ham',
          pollo: 'chicken', ternera: 'beef', cerdo: 'pork', paella: 'saffron rice pan', tortilla: 'potato omelette',
          gazpacho: 'cold tomato soup', sopa: 'soup', ensalada: 'salad', queso: 'cheese', pan: 'bread',
          ajo: 'garlic', cebolla: 'onion', limon: 'lemon', patatas: 'potatoes', helado: 'ice cream',
          horno: 'baked (oven)', plancha: 'griddled', frito: 'fried', guiso: 'stew', vino: 'wine',
          cerveza: 'beer', agua: 'water', picante: 'spicy', postre: 'dessert', aceite: 'oil'
        },
        french: {
          fruits: 'fruit', mer: 'sea', foie: 'liver', gras: 'fatty', escargots: 'snails', cuisses: 'legs',
          grenouille: 'frog', boeuf: 'beef', poulet: 'chicken', porc: 'pork', poisson: 'fish', fromage: 'cheese',
          pain: 'bread', ail: 'garlic', oignon: 'onion', citron: 'lemon', grille: 'grilled', roti: 'roasted',
          vapeur: 'steamed', soupe: 'soup', salade: 'salad', glace: 'ice cream', vin: 'wine', biere: 'beer',
          eau: 'water', epice: 'spicy', creme: 'cream', beurre: 'butter', frites: 'fries', dessert: 'dessert'
        },
        italian: {
          frutti: 'fruit', mare: 'sea', mare_: 'sea', antipasto: 'starter', prosciutto: 'cured ham',
          bistecca: 'beef steak', pollo: 'chicken', maiale: 'pork', pesce: 'fish', formaggio: 'cheese',
          pane: 'bread', aglio: 'garlic', cipolla: 'onion', limone: 'lemon', grigliato: 'grilled',
          forno: 'baked (oven)', lesso: 'boiled', minestra: 'soup', insalata: 'salad', dolce: 'dessert',
          gelato: 'ice cream', vino: 'wine', birra: 'beer', acqua: 'water', piccante: 'spicy',
          burro: 'butter', panna: 'cream', risotto: 'rice dish', pasta: 'pasta'
        }
      }[lang] || {};
      const ALLERG = [
        { name: 'dairy', words: ['queso', 'fromage', 'formaggio', 'crema', 'creme', 'panna', 'burro', 'beurre', 'butter', 'cheese', 'helado', 'glace', 'gelato', 'milk', 'leche', 'lait', 'latte'] },
        { name: 'gluten', words: ['pan', 'pain', 'pane', 'pasta', 'frito', 'frites', 'fries', 'bread', 'harina', 'farine', 'farina', 'couscous', 'tortilla'] },
        { name: 'shellfish', words: ['mariscos', 'gambas', 'pulpo', 'fruits de mer', 'frutti di mare', 'pescado', 'poisson', 'pesce', 'escargots', 'calamares', 'calamari', 'crab', 'cangrejo'] },
        { name: 'nuts', words: ['nueces', 'noix', 'noci', 'almendra', 'amande', 'mandorla', 'avellana', 'noisette', 'nocciola'] },
        { name: 'egg', words: ['huevo', 'oeuf', 'uova', 'mayonesa', 'mayonnaise', 'maionese', 'tortilla'] }
      ];
      const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const lines = linesList(raw).filter((l) => l.trim());
      if (!lines.length) return 'Paste at least one menu line (one dish per line) to translate.';
      const rows = [], allFlags = {}, unknowns = [];
      let priceSum = 0, priced = 0;
      lines.slice(0, 40).forEach((line) => {
        const low = norm(line);
        const priceMatch = low.match(/(\d+[.,]?\d{0,2})\s*(?:\u20ac|\$|\u00a3|\u20b9)?\s*$/);
        let price = null;
        if (priceMatch) {
          price = parseFloat(priceMatch[1].replace(',', '.'));
          if (Number.isFinite(price) && price > 0 && price < 10000) { priceSum += price; priced++; }
          else price = null;
        }
        const words = low.split(/[^a-z0-9]+/).filter(Boolean);
        const hits = [];
        Object.keys(GLOSS).forEach((k) => {
          if (low.indexOf(k) >= 0) hits.push(k + '=' + GLOSS[k]);
        });
        const flags = [];
        ALLERG.forEach((a) => {
          if (a.words.some((w) => low.indexOf(w) >= 0)) { flags.push(a.name); allFlags[a.name] = (allFlags[a.name] || 0) + 1; }
        });
        const known = hits.length;
        const conf = words.length ? clamp(known / Math.max(1, words.length), 0, 1) : 0;
        if (!hits.length && words.length) unknowns.push(line.trim().slice(0, 42));
        rows.push([
          line.trim().slice(0, 34),
          hits.length ? hits.slice(0, 2).join(', ') : '(no glossary hit)',
          price === null ? '-' : sym + price.toFixed(2),
          flags.join('/') || '-'
        ]);
      });
      const flagKeys = Object.keys(allFlags);
      return [
        head('Menu translation sheet'),
        kv('Language', lang),
        kv('Lines read', String(lines.length) + (lines.length > 40 ? '  (first 40 shown)' : '')),
        kv('Entries with a price', String(priced)),
        kv('Average dish price', priced ? sym + (priceSum / priced).toFixed(2) : 'not detected'),
        kv('Allergen flags', flagKeys.length ? flagKeys.map((k) => k + ' x' + allFlags[k]).join(', ') : 'none matched'),
        '',
        sub('Line by line'),
        tbl([['Original', 'Glossary reading', 'Price', 'Allergens']].concat(rows), [34, 34, 8, 14]),
        '',
        sub('What the flags mean'),
        flagKeys.length
          ? flagKeys.map((k) => '  ' + padR(k, 10) + ' appears in ' + allFlags[k] + ' line(s) - confirm with staff before ordering.').join('\n')
          : '  No common allergen words were found, which is not the same as allergen free.',
        '',
        sub('Terms to ask about'),
        unknowns.length ? unknowns.slice(0, 8).map((u) => '  ' + u).join('\n') : '  Every line matched at least one glossary term.',
        '',
        'Glossary hits are word-level aids, not full sentences: regional names and set-menu wording still need a human.',
        'Prices are read from the end of the line; a per-kilo or per-person note may change the final bill.'
      ].join('\n');
    }
  });

  add({
    id: 'ocr-image-to-text',
    name: 'Image to Text Converter (OCR)',
    group: 'Image Tools',
    desc: 'Check whether a scan or photo is sharp enough for OCR, then build the preprocessing chain and tesseract command.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: '2480' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '3508' },
      { k: 'dpi', l: 'Capture resolution (dpi)', t: 'number', v: '300' },
      { k: 'chars', l: 'Characters per page (estimate)', t: 'number', v: '2400' },
      { k: 'lang', l: 'Language pack', t: 'select', v: 'eng', o: ['eng', 'eng+hin', 'eng+spa', 'eng+fra', 'eng+deu', 'jpn', 'chi_sim'], opts: ['eng', 'eng+hin', 'eng+spa', 'eng+fra', 'eng+deu', 'jpn', 'chi_sim'] },
      { k: 'kind', l: 'Content type', t: 'select', v: 'printed page', o: ['printed page', 'receipt', 'handwriting', 'screenshot'], opts: ['printed page', 'receipt', 'handwriting', 'screenshot'] },
      { k: 'level', l: 'Preprocessing', t: 'select', v: 'standard', o: ['none', 'standard', 'aggressive'], opts: ['none', 'standard', 'aggressive'] }
    ],
    run(v) {
      const w = clipPx(num(v.w, 2480)), h = clipPx(num(v.h, 3508));
      const dpi = clamp(num(v.dpi, 300), 50, 1200);
      const chars = clamp(Math.round(num(v.chars, 2000)), 1, 200000);
      const lang = String(v.lang || 'eng');
      const kind = String(v.kind || 'printed page');
      const level = String(v.level || 'standard');
      const pages = 1;
      const inW = w / dpi, inH = h / dpi;
      const pxPerChar = chars > 0 ? (w * h) / chars : 0;
      const targetDpi = 300;
      const scale = targetDpi / dpi;
      const psm = kind === 'receipt' ? '6' : kind === 'handwriting' ? '4' : kind === 'screenshot' ? '3' : '3';
      const baseAcc = kind === 'printed page' ? 0.985 : kind === 'receipt' ? 0.94 : kind === 'handwriting' ? 0.62 : 0.97;
      let acc = baseAcc;
      if (dpi < 200) acc -= 0.10;
      else if (dpi < 300) acc -= 0.03;
      if (dpi > 450) acc -= 0.01;
      if (level === 'none') acc -= kind === 'printed page' ? 0.02 : 0.08;
      if (level === 'aggressive') acc -= 0.01;
      acc = clamp(acc, 0.1, 0.995);
      const chain = [];
      if (level !== 'none') {
        chain.push('-colorspace Gray');
        if (Math.abs(scale - 1) > 0.02) chain.push('-resize ' + Math.round(scale * 100) + '%');
        chain.push('-deskew 40%');
        if (level === 'aggressive') chain.push('-lat 12x20+1.5%');
        chain.push('-sharpen 0x1');
        if (level === 'aggressive') chain.push('-threshold 55%');
        chain.push('-depth 8');
      }
      return [
        head('OCR readiness check'),
        kv('Pixels', w + ' x ' + h + '  (' + nf(w * h / 1e6, 2) + ' MP)'),
        kv('Physical size', nf(inW, 2) + ' x ' + nf(inH, 2) + ' in'),
        kv('Capture resolution', dpi + ' dpi'),
        kv('Target resolution', targetDpi + ' dpi  (scale ' + nf(scale, 3) + 'x)'),
        kv('Pixels per character', nf(pxPerChar, 0) + (pxPerChar < 400 ? '  (too tight for reliable OCR)' : '  (healthy)')),
        kv('Content type', kind),
        kv('Language pack', lang + '  (install: apt install tesseract-ocr-' + lang.replace('+', ' tesseract-ocr-') + ')'),
        '',
        sub('Preprocessing chain'),
        chain.length
          ? 'magick input.png ' + chain.join(' ') + ' cleaned.png'
          : 'No preprocessing selected - the file is passed through unchanged.',
        '',
        sub('Recognition'),
        'tesseract cleaned.png stdout -l ' + lang + ' --psm ' + psm + ' --oem 1 -c preserve_interword_spaces=1 > page.txt',
        kind === 'receipt' ? 'For receipts, add -c tessedit_char_whitelist="0123456789.,\\u20b9$/: " if you only need totals and dates.' : 'Add --dpi ' + dpi + ' when the file carries no resolution metadata.',
        '',
        sub('Expected outcome'),
        kv('Estimated word accuracy', pc(acc)),
        kv('Expected clean characters', nf(chars * acc, 0) + ' of ' + nf(chars, 0)),
        kv('Characters needing a fix', nf(chars * (1 - acc), 0)),
        kv('Proofreading time', Math.max(1, Math.round(safeDiv(chars * (1 - acc), 900))) + ' min at 900 fixed characters per minute'),
        kv('Pages in one batch', nf(pages, 0) + '  (scale the estimate by page count)'),
        '',
        sub('If accuracy disappoints'),
        dpi < 200 ? ' Capture at 300 dpi or rescan: 200 dpi loses thin strokes before OCR starts.' : ' Capture resolution is already adequate.',
        kind === 'handwriting' ? ' Handwriting needs a model trained on it (TrOCR, Google Vision). Classic tesseract tops out around 60-70% on cursive.' : ' Printed text usually improves more from deskew and contrast than from a bigger model.',
        ' Watch for a uniform skew: -deskew silently fails when the background is not white, so add -fuzz 40% -trim +repage first.',
        ' Check the output for ligature errors (rn vs m, l vs 1) which spellcheck will not catch.'
      ].join('\n');
    }
  });

  add({
    id: 'passport-photo-maker',
    name: 'Passport Photo Maker',
    group: 'Image Tools',
    desc: 'Get exact millimetre and pixel sizes, head-height bands and print-sheet counts for passport and visa photos.',
    fields: [
      { k: 'country', l: 'Specification', t: 'select', v: 'india', o: ['india', 'us', 'uk', 'schengen', 'china', 'canada', 'australia'], opts: ['india', 'us', 'uk', 'schengen', 'china', 'canada', 'australia'] },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '300' },
      { k: 'sheet', l: 'Print sheet', t: 'select', v: '4x6 in', o: ['4x6 in', 'A4', '5x7 in', 'A5'], opts: ['4x6 in', 'A4', '5x7 in', 'A5'] },
      { k: 'gap', l: 'Gap between photos (px)', t: 'number', v: '20' },
      { k: 'head', l: 'Head height in the frame (mm)', t: 'number', v: '32' }
    ],
    run(v) {
      const SPECS = {
        india: { name: 'India passport / visa', wmm: 35, hmm: 45, headMin: 25, headMax: 35, bg: 'plain white', note: '35 x 45 mm with a 25-35 mm head height; white background, no borders.' },
        us: { name: 'United States passport', wmm: 51, hmm: 51, headMin: 25, headMax: 35, bg: 'plain white or off-white', note: '2 x 2 in square, head 1 to 1 3/8 in, taken within the last 6 months.' },
        uk: { name: 'United Kingdom passport', wmm: 35, hmm: 45, headMin: 29, headMax: 34, bg: 'plain light grey or cream', note: '35 x 45 mm, head 29-34 mm, plain light background, no shadows.' },
        schengen: { name: 'Schengen visa', wmm: 35, hmm: 45, headMin: 32, headMax: 36, bg: 'plain light', note: '35 x 45 mm, head 32-36 mm, ICAO 9303 compliant.' },
        china: { name: 'China visa', wmm: 33, hmm: 48, headMin: 28, headMax: 33, bg: 'white', note: '33 x 48 mm, head 28-33 mm, white background, no head covering.' },
        canada: { name: 'Canada passport', wmm: 50, hmm: 70, headMin: 31, headMax: 36, bg: 'plain white or light', note: '50 x 70 mm, head 31-36 mm, photo studio stamp on the back.' },
        australia: { name: 'Australia passport', wmm: 35, hmm: 45, headMin: 32, headMax: 36, bg: 'plain white or light grey', note: '35 x 45 mm, head 32-36 mm, neutral expression.' }
      };
      const key = String(v.country || 'india').toLowerCase();
      const sp = SPECS[key] || SPECS.india;
      const dpi = clamp(num(v.dpi, 300), 150, 1200);
      const sheetSel = String(v.sheet || '4x6 in');
      const gap = clamp(Math.round(num(v.gap, 20)), 0, 200);
      const headMM = clamp(num(v.head, sp.headMin), 15, 50);
      const pxW = Math.round(sp.wmm / 25.4 * dpi);
      const pxH = Math.round(sp.hmm / 25.4 * dpi);
      const headPx = Math.round(headMM / 25.4 * dpi);
      const sheets = {
        '4x6 in': [101.6, 152.4], A4: [210, 297], '5x7 in': [127, 178], A5: [148, 210]
      }[sheetSel] || [101.6, 152.4];
      const gapMM = gap / dpi * 25.4;
      const fitLand = sheetFit(sheets[0], sheets[1], sp.wmm, sp.hmm, gapMM, 3);
      const fitPort = sheetFit(sheets[1], sheets[0], sp.wmm, sp.hmm, gapMM, 3);
      const best = fitLand.count >= fitPort.count ? { f: fitLand, rot: false } : { f: fitPort, rot: true };
      const headPct = headMM / sp.hmm;
      const eyeLine = 0.5 * sp.hmm + 2;
      return [
        head('Passport photo spec'),
        kv('Specification', sp.name),
        kv('Print size', sp.wmm + ' x ' + sp.hmm + ' mm  (' + nf(sp.wmm / 25.4, 2) + ' x ' + nf(sp.hmm / 25.4, 2) + ' in)'),
        kv('Pixels at ' + dpi + ' dpi', pxW + ' x ' + pxH),
        kv('Head height', headMM + ' mm = ' + headPx + ' px  (' + pc(headPct) + ' of the frame)'),
        kv('Head height band', sp.headMin + '-' + sp.headMax + ' mm' + (headMM >= sp.headMin && headMM <= sp.headMax ? '  - inside the band' : '  - OUTSIDE the band')),
        kv('Eye line from the top', nf(eyeLine, 0) + ' mm  (' + Math.round(eyeLine / 25.4 * dpi) + ' px)'),
        kv('Background', sp.bg),
        '',
        sub('Print sheet: ' + sheetSel),
        kv('Sheet', nf(sheets[0], 0) + ' x ' + nf(sheets[1], 0) + ' mm'),
        kv('Layout', best.f.cols + ' across x ' + best.f.rows + ' down' + (best.rot ? '  (sheet rotated)' : '')),
        kv('Photos per sheet', String(best.f.count)),
        kv('Sheets for one application', '1  (' + best.f.count + ' spare copies on it)'),
        kv('Sheets per 100 photos', nf(100 / Math.max(1, best.f.count), 1)),
        '',
        sub('Build commands'),
        '# 1. Square crop and resize to the exact pixel size',
        'magick photo.jpg -auto-orient -gravity center -resize ' + pxW + 'x' + pxH + '^ -extent ' + pxW + 'x' + pxH + ' -strip face.jpg',
        '# 2. Measure chin-to-crown on the source; it must end up ' + headPx + ' px tall',
        'magick identify -format "source height %h px" face.jpg',
        '#    zoom = ' + headPx + ' / measured head px, then rescale the whole frame by that factor:',
        'magick face.jpg -resize ' + headPx + '00% framed.jpg   # replace 100 with zoom x 100',
        '# 3. Tile onto the sheet with a ' + gap + ' px gap',
        'magick montage framed.jpg -duplicate ' + Math.max(0, best.f.count - 1) + ' -tile ' + best.f.cols + 'x' + best.f.rows + ' -geometry +' + gap + '+' + gap + ' -background white sheet.jpg',
        '',
        sub('Compliance checklist'),
        '  ' + sp.note,
        '  Neutral expression, mouth closed, both ears visible where the spec asks for it.',
        '  No glasses glare, no head covering unless worn for religious reasons.',
        '  Even lighting: a shadow on either side of the face is the most common rejection.',
        '  Do not retouch features - specular spot removal is allowed, reshaping is not.',
        '  Print on matte or glossy photo paper at ' + dpi + ' dpi; do not let the printer scale the file.'
      ].join('\n');
    }
  });

  add({
    id: 'pixel-art-maker',
    name: 'Pixel Art Maker',
    group: 'Image Tools',
    desc: 'Set up a pixel-art canvas: grid size, output scale, palette hex values, crisp scaling commands and a blank sprite template.',
    fields: [
      { k: 'gw', l: 'Grid width (pixels)', t: 'number', v: '32' },
      { k: 'gh', l: 'Grid height (pixels)', t: 'number', v: '32' },
      { k: 'scale', l: 'Display scale (px per art pixel)', t: 'number', v: '8' },
      { k: 'pal', l: 'Palette', t: 'select', v: 'pico-8 16', o: ['gameboy 4', 'pico-8 16', 'nes 8'], opts: ['gameboy 4', 'pico-8 16', 'nes 8'] },
      { k: 'grid', l: 'Show grid lines on export', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] }
    ],
    run(v) {
      const gw = clamp(Math.round(num(v.gw, 32)), 4, 512);
      const gh = clamp(Math.round(num(v.gh, 32)), 4, 512);
      const scale = clamp(Math.round(num(v.scale, 8)), 1, 64);
      const palName = String(v.pal || 'pico-8 16');
      const PAL = {
        'gameboy 4': ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
        'pico-8 16': ['#000000', '#1d2b53', '#7e2553', '#008751', '#ab5236', '#5f574f', '#c2c3c7', '#fff1e8', '#ff004d', '#ffa300', '#ffec27', '#00e436', '#29adff', '#83769c', '#ff77a8', '#ffccaa'],
        'nes 8': ['#000000', '#fcfcfc', '#f8f8f8', '#bcbcbc', '#7c7c7c', '#a4e4fc', '#b8b8f8', '#0000fc']
      };
      const pal = PAL[palName] || PAL['pico-8 16'];
      const ow = gw * scale, oh = gh * scale;
      const px = gw * gh;
      const rows = [];
      const hdr = '    ' + Array.from({ length: Math.min(gw, 32) }, (x, i) => (i % 10 === 0 ? String(i / 10) : ' ')).join('') + (gw > 32 ? ' ...' : '');
      const sample = '    ' + '.'.repeat(Math.min(gw, 32)) + (gw > 32 ? ' ...' : '');
      return [
        head('Pixel art canvas'),
        kv('Art grid', gw + ' x ' + gh + ' pixels  = ' + px + ' cells'),
        kv('Display scale', scale + 'x  ->  ' + ow + ' x ' + oh + ' px'),
        kv('Aspect', ratio(gw, gh) + '  (' + aspectName(gw, gh) + ')'),
        kv('Palette', palName + ' - ' + pal.length + ' colours'),
        kv('Colour values', pal.slice(0, 8).join(' ') + (pal.length > 8 ? ' ...' : '')),
        kv('Uncompressed RAM', bytes(px * 4) + ' as RGBA'),
        kv('Print size at 300 ppi', nf(ow / 300, 2) + ' x ' + nf(oh / 300, 2) + ' in'),
        '',
        sub('Blank sprite template (' + Math.min(gw, 32) + ' columns shown)'),
        hdr,
        sample,
        '',
        sub('Crisp scale-up'),
        'magick art.png -filter point -resize ' + (scale * 100) + '% big.png',
        'Never use Lanczos or bicubic on pixel art: it blurs every edge into grey.',
        '',
        sub('Sharing'),
        'CSS: image-rendering: pixelated;  (keeps the browser from smoothing the sprite)',
        'HTML: <img src="big.png" width="' + ow + '" height="' + oh + '" style="image-rendering:pixelated">',
        '',
        sub('Working notes'),
        '  Design at 1x and zoom in the editor - a 32x32 sprite reads clearly at ' + scale + 'x but not at 2x.',
        '  Keep to 4-8 colours for a coherent sprite; the palette above is a starting point, not a rule.',
        '  Use a 1px outline in the darkest palette colour for readability against any background.',
        '  Export the 1x PNG as the master and keep the scaled copy for display only - scaling down always loses detail.'
      ].join('\n');
    }
  });

  add({
    id: 'polaroid-maker',
    name: 'Polaroid Maker',
    group: 'Image Tools',
    desc: 'Lay out a classic instant-photo frame: measured borders, caption band, print size and the montage command.',
    fields: [
      { k: 'w', l: 'Photo width (px)', t: 'number', v: '1200' },
      { k: 'h', l: 'Photo height (px)', t: 'number', v: '1200' },
      { k: 'style', l: 'Frame style', t: 'select', v: 'classic 3.5x4.25', o: ['classic 3.5x4.25', 'mini 2.1x3.4', 'wide 4x4.25'], opts: ['classic 3.5x4.25', 'mini 2.1x3.4', 'wide 4x4.25'] },
      { k: 'caption', l: 'Caption text', t: 'text', v: 'Summer, Bhilwara' },
      { k: 'fs', l: 'Caption font size (px)', t: 'number', v: '42' },
      { k: 'dpi', l: 'Print dpi', t: 'number', v: '300' }
    ],
    run(v) {
      const w = clipPx(num(v.w, 1200)), h = clipPx(num(v.h, 1200));
      const style = String(v.style || 'classic 3.5x4.25');
      const caption = String(v.caption || '').slice(0, 40);
      const dpi = clamp(num(v.dpi, 300), 72, 1200);
      const STY = {
        'classic 3.5x4.25': { fw: 3.5, fh: 4.25, side: 0.2, top: 0.2, bottom: 0.85 },
        'mini 2.1x3.4': { fw: 2.1, fh: 3.4, side: 0.13, top: 0.13, bottom: 0.55 },
        'wide 4x4.25': { fw: 4.0, fh: 4.25, side: 0.22, top: 0.22, bottom: 0.72 }
      };
      const st = STY[style] || STY['classic 3.5x4.25'];
      const imgW = st.fw - 2 * st.side, imgH = st.fh - st.top - st.bottom;
      const fwPx = Math.round(st.fw * dpi), fhPx = Math.round(st.fh * dpi);
      const imgWpx = Math.round(imgW * dpi), imgHpx = Math.round(imgH * dpi);
      const sidePx = Math.round(st.side * dpi), topPx = Math.round(st.top * dpi), botPx = Math.round(st.bottom * dpi);
      const srcRatio = w / h, frameRatio = imgW / imgH;
      const cropMode = Math.abs(srcRatio - frameRatio) < 0.001 ? 'exact fit' : srcRatio > frameRatio ? 'crop the sides' : 'crop top and bottom';
      const keepW = srcRatio > frameRatio ? Math.round(h * frameRatio) : w;
      const keepH = srcRatio > frameRatio ? h : Math.round(w / frameRatio);
      const px = fwPx * fhPx;
      const fontPx = clamp(Math.round(num(v.fs, 42)), 8, 200);
      const maxChars = Math.floor((fwPx - 2 * sidePx) / (fontPx * 0.55));
      return [
        head('Polaroid layout'),
        kv('Frame', st.fw + ' x ' + st.fh + ' in  (' + fwPx + ' x ' + fhPx + ' px at ' + dpi + ' dpi)'),
        kv('Photo window', nf(imgW, 2) + ' x ' + nf(imgH, 2) + ' in  (' + imgWpx + ' x ' + imgHpx + ' px)'),
        kv('Borders', sidePx + ' px sides, ' + topPx + ' px top, ' + botPx + ' px bottom'),
        kv('Caption band', nf(st.bottom, 2) + ' in tall  (' + botPx + ' px)'),
        kv('Source image', w + ' x ' + h + ' px  (' + ratio(w, h) + ')'),
        kv('Fitting', cropMode + ' - keeps ' + keepW + ' x ' + keepH + ' px of the source'),
        '',
        sub('Commands'),
        '# 1. Crop to the window aspect, then resize to the exact window pixels',
        'magick photo.jpg -gravity center -resize ' + imgWpx + 'x' + imgHpx + '^ -extent ' + imgWpx + 'x' + imgHpx + ' window.jpg',
        '# 2. Build the frame: even border all round, then splice the deep bottom band',
        'magick window.jpg -bordercolor white -border ' + sidePx + ' -strip frame1.jpg',
        'magick frame1.jpg -background white -gravity south -splice 0x' + Math.max(0, botPx - sidePx) + ' -strip frame.jpg',
        '#    frame.jpg is now ' + fwPx + ' x ' + fhPx + ' px',
        '# 3. Write the caption into the band',
        caption
          ? "magick frame.jpg -font 'DejaVu-Sans' -pointsize " + fontPx + " -fill '#3a3a3a' -gravity south -annotate +0+" + Math.round(botPx / 2 - fontPx * 0.35) + " '" + caption.replace(/'/g, '') + "' polaroid.jpg"
          : '# (no caption set - skip this step)',
        '',
        sub('Caption fit'),
        kv('Characters', String(caption.length) + ' of about ' + maxChars + ' that fit at ' + fontPx + ' px'),
        caption.length > maxChars ? 'Shorten the caption or drop the font to ' + Math.round(fontPx * maxChars / Math.max(1, caption.length)) + ' px.' : 'The caption fits at this size.',
        kv('Frame this print', nf(px / 1e6, 2) + ' MP, solid white border'),
        '',
        sub('Notes'),
        '  Real instant film has a wider bottom band precisely so it can be held - keep the ratio ' + nf(st.bottom / st.side, 1) + ':1.',
        '  Print on heavy matte paper; gloss hides the paper texture that sells the effect.',
        '  Leave the frame slightly warm (#fdfdf8) instead of pure white for a convincing scan look.'
      ].join('\n');
    }
  });

  add({
    id: 'print-size-resolution-calculator-dpi-ppi',
    name: 'Print Size & Resolution Calculator (DPI/PPI)',
    group: 'Image Tools',
    desc: 'Convert pixels, print size and DPI back and forth, with the pixel count each paper size demands and a sharpness verdict.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: '4000' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '3000' },
      { k: 'dpi', l: 'Print resolution (dpi)', t: 'number', v: '300' },
      { k: 'paper', l: 'Paper size', t: 'select', v: 'A4', o: ['A4', 'Letter', '4x6 in', '5x7 in', '8x10 in', '12x18 in', 'A3'], opts: ['A4', 'Letter', '4x6 in', '5x7 in', '8x10 in', '12x18 in', 'A3'] },
      { k: 'view', l: 'Viewing distance (inches)', t: 'number', v: '12' }
    ],
    run(v) {
      const w = clipPx(num(v.w, 4000)), h = clipPx(num(v.h, 3000));
      const dpi = clamp(num(v.dpi, 300), 30, 2400);
      const paper = String(v.paper || 'A4');
      const view = clamp(num(v.view, 12), 4, 240);
      const PAPERS = {
        A4: [210, 297], Letter: [215.9, 279.4], '4x6 in': [101.6, 152.4], '5x7 in': [127, 177.8],
        '8x10 in': [203.2, 254], '12x18 in': [304.8, 457.2], A3: [297, 420]
      };
      const pp = PAPERS[paper] || PAPERS.A4;
      const inW = w / dpi, inH = h / dpi;
      const paperW = pp[0] / 25.4, paperH = pp[1] / 25.4;
      const fitScale = Math.min(paperW / inW, paperH / inH);
      const fillScale = Math.max(paperW / inW, paperH / inH);
      const ppiAtPaper = dpi / fillScale;
      const ppiLetterbox = dpi / fitScale;
      const needW = Math.round(paperW * dpi), needH = Math.round(paperH * dpi);
      const acuityPpi = Math.round(3438 / view);
      const verdict = ppiAtPaper >= 300 ? 'EXCELLENT - full photo-lab quality'
        : ppiAtPaper >= 240 ? 'GOOD - sharp at normal reading distance'
          : ppiAtPaper >= 150 ? 'ACCEPTABLE - fine for posters and framed prints'
            : ppiAtPaper >= 100 ? 'SOFT - visible pixels up close, fine from across a room'
              : 'POOR - will look pixelated in the hand';
      const upscaleNeeded = Math.max(0, safeDiv(needW, w) - 1, safeDiv(needH, h) - 1);
      return [
        head('Print and resolution maths'),
        kv('Pixels', w + ' x ' + h + '  (' + nf(w * h / 1e6, 2) + ' MP)'),
        kv('Aspect', ratio(w, h) + '  (' + aspectName(w, h) + ')'),
        kv('At ' + dpi + ' dpi', nf(inW, 2) + ' x ' + nf(inH, 2) + ' in  (' + nf(inW * 2.54, 1) + ' x ' + nf(inH * 2.54, 1) + ' cm)'),
        kv('Size on ' + paper, nf(paperW, 2) + ' x ' + nf(paperH, 2) + ' in'),
        kv('ppi cropped to fill', nf(ppiAtPaper, 0) + ' ppi  (the usual print case)'),
        kv('ppi letterboxed to fit', nf(ppiLetterbox, 0) + ' ppi  (white bands, nothing cropped)'),
        kv('Verdict', verdict),
        '',
        sub('What ' + paper + ' needs'),
        kv('Pixels at ' + dpi + ' dpi', needW + ' x ' + needH),
        kv('Shortfall to fill that paper', upscaleNeeded > 0 ? nf(upscaleNeeded * 100, 0) + '% too few pixels - upscaling or a smaller print is needed' : 'none, the file exceeds the requirement by ' + nf((1 - safeDiv(needW, w)) * 100, 0) + '%'),
        kv('Largest sharp print at ' + dpi + ' dpi', nf(inW, 2) + ' x ' + nf(inH, 2) + ' in'),
        '',
        sub('Viewing distance rule'),
        kv('Acuity limit at ' + view + ' in', acuityPpi + ' ppi'),
        kv('This file at that distance', ppiLetterbox >= acuityPpi ? 'more than the eye can resolve - no gain from more pixels' : 'below the eye limit - a sharper original would show'),
        kv('Max useful print size', nf(w / acuityPpi, 1) + ' x ' + nf(h / acuityPpi, 1) + ' in at ' + view + ' in'),
        '',
        sub('File weight'),
        kv('24-bit uncompressed', bytes(w * h * 3)),
        kv('Typical JPEG at q90', bytes(w * h * 0.34)),
        kv('Typical 8-bit TIFF', bytes(w * h * 3 * 0.9)),
        '',
        sub('Formula'),
        '  print inches = pixels / dpi',
        '  required pixels = print inches x dpi',
        '  ppi achieved = pixel width / printed width',
        'Doubling dpi quadruples the pixel requirement, so decide the print size before you export.'
      ].join('\n');
    }
  });

  add({
    id: 'round-corner-image-generator',
    name: 'Round Corner Image Generator',
    group: 'Image Tools',
    desc: 'Turn a corner radius into a clean alpha mask: radius limits, corner area removed and anti-aliased commands.',
    fields: [
      { k: 'w', l: 'Image width (px)', t: 'number', v: '1200' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '800' },
      { k: 'r', l: 'Corner radius (px)', t: 'number', v: '24' },
      { k: 'ss', l: 'Supersample factor', t: 'select', v: '4', o: ['1', '2', '4', '8'], opts: ['1', '2', '4', '8'] },
      { k: 'bg', l: 'Background behind the corners', t: 'select', v: 'transparent', o: ['transparent', 'white', 'black'], opts: ['transparent', 'white', 'black'] },
      { k: 'fmt', l: 'Export format', t: 'select', v: 'png', o: ['png', 'webp', 'jpg'], opts: ['png', 'webp', 'jpg'] }
    ],
    run(v) {
      const w = clipPx(num(v.w, 1200)), h = clipPx(num(v.h, 800));
      const rReq = Math.max(0, Math.round(num(v.r, 24)));
      const ss = clamp(Math.round(num(v.ss, 4)), 1, 8);
      const bg = String(v.bg || 'transparent');
      const fmtOut = String(v.fmt || 'png');
      const rMax = Math.floor(Math.min(w, h) / 2);
      const r = clamp(rReq, 0, rMax);
      const removed = 4 * r * r * (1 - Math.PI / 4);
      const pctRemoved = safeDiv(removed, w * h) * 100;
      const cssPct = safeDiv(r, Math.min(w, h)) * 100;
      const maskCmd = 'magick -size ' + w + 'x' + h + ' xc:none -fill white -draw "roundrectangle 0,0,' + (w - 1) + ',' + (h - 1) + ',' + r + ',' + r + '" mask.png';
      const comp = bg === 'transparent'
        ? 'magick input.png mask.png -alpha off -compose CopyOpacity -composite out.' + fmtOut
        : 'magick input.png mask.png -alpha off -compose CopyOpacity -composite -background ' + bg + ' -alpha remove -alpha off out.' + fmtOut;
      const ssCmd = ss > 1
        ? 'magick -size ' + (w * ss) + 'x' + (h * ss) + ' xc:none -fill white -draw "roundrectangle 0,0,' + (w * ss - 1) + ',' + (h * ss - 1) + ',' + (r * ss) + ',' + (r * ss) + '" -resize ' + w + 'x' + h + ' mask.png'
        : maskCmd;
      return [
        head('Round corner plan'),
        kv('Canvas', w + ' x ' + h + ' px'),
        kv('Radius requested', rReq + ' px'),
        kv('Radius used', r + ' px' + (rReq > rMax ? '  (capped at half the short side)' : '')),
        kv('Radius as % of short side', nf(cssPct, 1) + '%'),
        kv('Corner area removed', nf(removed, 0) + ' px  (' + nf(pctRemoved, 2) + '% of the image)'),
        kv('Supersampling', ss + 'x'),
        kv('Background', bg),
        '',
        sub('Mask'),
        ssCmd,
        '',
        sub('Apply'),
        comp,
        '',
        sub('One-liner (no mask file)'),
        'magick input.png \\( +clone -alpha extract -fill black -colorize 100 -fill white -draw "roundrectangle 0,0,' + (w - 1) + ',' + (h - 1) + ',' + r + ',' + r + '" \\) -alpha off -compose CopyOpacity -composite out.' + fmtOut,
        '',
        sub('Web equivalent'),
        'img { border-radius: ' + r + 'px; }   /* or ' + nf(cssPct, 2) + '% for a fully rounded pill */',
        'mask-image: radial-gradient() is not needed - a plain border-radius clips the element on every browser.',
        '',
        sub('Checks'),
        ss > 1 ? 'Supersampling at ' + ss + 'x keeps the curve smooth; without it the arc shows stair steps at radius ' + r + '.' : 'At 1x the arc shows stair steps - use 4x for production.',
        fmtOut === 'jpg' ? 'JPEG cannot store transparency: the corners are filled with ' + bg + '.' : 'PNG and WebP keep the transparent corners.',
        r === 0 ? 'A radius of 0 leaves the image untouched.' : 'Radius above ' + rMax + ' px has no effect on a ' + w + 'x' + h + ' canvas.',
        'Apply the mask last: resizing afterwards blurs the anti-aliased edge.'
      ].join('\n');
    }
  });

  add({
    id: 'signature-generator',
    name: 'Signature Generator',
    group: 'Image Tools',
    desc: 'Generate a signature SVG with the stroke maths worked out, plus the PNG conversion and print size.',
    fields: [
      { k: 'name', l: 'Name to sign', t: 'text', v: 'Ananya Sharma' },
      { k: 'style', l: 'Style', t: 'select', v: 'script', o: ['script', 'formal', 'initials', 'monogram'], opts: ['script', 'formal', 'initials', 'monogram'] },
      { k: 'font', l: 'Font family', t: 'select', v: 'Segoe Script', o: ['Segoe Script', 'Great Vibes', 'Allura', 'Cormorant Garamond', 'DejaVu Sans'], opts: ['Segoe Script', 'Great Vibes', 'Allura', 'Cormorant Garamond', 'DejaVu Sans'] },
      { k: 'size', l: 'Font size (px)', t: 'number', v: '96' },
      { k: 'ink', l: 'Ink colour', t: 'text', v: '#12263a' },
      { k: 'fl', l: 'Add underline flourish', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] }
    ],
    run(v) {
      const raw = String(v.name || '').trim() || 'Your Name';
      const style = String(v.style || 'script');
      let text = raw;
      if (style === 'initials') text = raw.split(/\s+/).map((s) => s.charAt(0)).join('.').toUpperCase() + '.';
      if (style === 'monogram') text = raw.split(/\s+/).map((s) => s.charAt(0)).join('').toUpperCase();
      const font = String(v.font || 'Segoe Script');
      const size = clamp(Math.round(num(v.size, 96)), 16, 400);
      const inkRaw = String(v.ink || '#12263a').trim();
      const ink = /^#[0-9a-fA-F]{3,8}$/.test(inkRaw) ? inkRaw : '#12263a';
      const flourish = String(v.fl) === 'yes';
      const charW = style === 'script' ? 0.52 : style === 'formal' ? 0.6 : 0.45;
      const textW = Math.max(size * 1.2, Math.round(text.length * size * charW));
      const padX = Math.round(size * 0.35), padY = Math.round(size * 0.35);
      const sw = textW + padX * 2;
      const sh = Math.round(size * 1.6) + padY * 2 + (flourish ? Math.round(size * 0.35) : 0);
      const baseY = padY + Math.round(size * 1.15);
      const strokeW = Math.max(1.5, size * 0.022);
      const fY = baseY + Math.round(size * 0.22);
      const svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="' + sw + '" height="' + sh + '" viewBox="0 0 ' + sw + ' ' + sh + '">',
        '  <text x="' + padX + '" y="' + baseY + '" font-family="' + font + ', cursive" font-size="' + size + '"',
        '        fill="' + ink + '" letter-spacing="' + (style === 'formal' ? 2 : 0) + '">' + escHtml(text) + '</text>',
        flourish ? '  <path d="M' + padX + ',' + fY + ' C' + Math.round(sw * 0.3) + ',' + (fY + size * 0.18) + ' ' + Math.round(sw * 0.7) + ',' + (fY - size * 0.05) + ' ' + (sw - padX) + ',' + (fY + size * 0.04) + '"' : '',
        flourish ? '        fill="none" stroke="' + ink + '" stroke-width="' + nf(strokeW, 1) + '" stroke-linecap="round"/>' : '',
        '</svg>'
      ].filter(Boolean).join('\n');
      const pngCmd = 'magick -background none -density ' + Math.round(96 * 2) + ' signature.svg -resize ' + sw + 'x signature.png';
      return [
        head('Signature artwork'),
        kv('Text', text),
        kv('Style', style),
        kv('Font', font + (style === 'script' ? '  (cursive fallback)' : '')),
        kv('Font size', size + ' px'),
        kv('Canvas', sw + ' x ' + sh + ' px'),
        kv('Ink', ink),
        kv('Stroke weight', nf(strokeW, 1) + ' px' + (strokeW < 2 ? '  (raise to 2 px for small sizes)' : '')),
        kv('Print size at 300 ppi', nf(sw / 300, 2) + ' x ' + nf(sh / 300, 2) + ' in'),
        '',
        sub('SVG source (paste into a .svg file)'),
        svg,
        '',
        sub('Convert to PNG'),
        pngCmd,
        '',
        sub('Placement'),
        'Contract line: draw at y=' + fY + ' and keep the signature inside ' + textW + ' px of horizontal room.',
        'For forms, export at height ' + Math.round(sh * 0.55) + ' px and keep the aspect - most e-sign fields stretch anything else.',
        '',
        sub('Notes'),
        '  The font must be installed on the machine that rasterises the SVG, otherwise the browser falls back to a generic cursive face.',
        '  ' + (style === 'script' ? 'Script styles suit personal signatures; keep letter spacing at 0 so the joins look continuous.' : style === 'formal' ? 'A formal face with slightly wider letter spacing reads as office paperwork.' : style === 'initials' ? 'Initials with full stops mirror how people sign memos.' : 'A monogram works best in a square frame - crop the canvas to ' + sh + 'x' + sh + ' for that.'),
        '  A real signature is a legal mark: this generates artwork, not a legally binding electronic signature.'
      ].join('\n');
    }
  });

  add({
    id: 'transparent-background-maker',
    name: 'Transparent Background Maker',
    group: 'Image Tools',
    desc: 'Pick the right cut-out method for a portrait, product or logo, with the fuzz, despill and matting values to use.',
    fields: [
      { k: 'subject', l: 'Subject', t: 'select', v: 'product on plain backdrop', o: ['product on plain backdrop', 'portrait with hair', 'logo on white', 'graphic with flat colours'], opts: ['product on plain backdrop', 'portrait with hair', 'logo on white', 'graphic with flat colours'] },
      { k: 'method', l: 'Method', t: 'select', v: 'ai matting (rembg)', o: ['ai matting (rembg)', 'chroma key', 'flood fill from corners'], opts: ['ai matting (rembg)', 'chroma key', 'flood fill from corners'] },
      { k: 'tol', l: 'Colour tolerance (%)', t: 'number', v: '12' },
      { k: 'feather', l: 'Edge feather (px)', t: 'number', v: '1' },
      { k: 'key', l: 'Background colour to remove', t: 'text', v: '#f5f5f5' },
      { k: 'w', l: 'Image width (px)', t: 'number', v: '2000' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '2500' }
    ],
    run(v) {
      const subject = String(v.subject || 'product on plain backdrop');
      const method = String(v.method || 'ai matting (rembg)');
      const tol = clamp(num(v.tol, 12), 0, 80);
      const feather = clamp(num(v.feather, 1), 0, 20);
      const keyRaw = String(v.key || '#ffffff').trim();
      const key = /^#[0-9a-fA-F]{6}$/.test(keyRaw) ? keyRaw : '#ffffff';
      const w = clipPx(num(v.w, 2000)), h = clipPx(num(v.h, 2500));
      const fuzzPct = clamp(tol, 1, 60);
      const edgePixels = 2 * (w + h) * Math.max(1, feather) * 2;
      const best = subject.indexOf('portrait') === 0 || subject.indexOf('product') === 0 ? 'ai matting (rembg)' : 'chroma key';
      const lines = [
        head('Cut-out plan'),
        kv('Subject', subject),
        kv('Canvas', w + ' x ' + h + ' px  (' + nf(w * h / 1e6, 2) + ' MP)'),
        kv('Method chosen', method),
        kv('Best method here', best + (best === method ? '  - matches the subject' : '  - you may get cleaner edges with it')),
        kv('Colour tolerance', nf(fuzzPct, 0) + '%'),
        kv('Feather', nf(feather, 1) + ' px  (about ' + nf(edgePixels, 0) + ' transition pixels)'),
        kv('Key colour', key),
        ''
      ];
      if (method === 'ai matting (rembg)') {
        lines.push(sub('Commands'));
        lines.push('pip install "rembg[cli]" onnxruntime');
        lines.push('rembg i -m ' + (subject.indexOf('portrait') === 0 ? 'u2net_human_seg' : 'isnet-general-use') + ' input.jpg cutout.png');
        lines.push('# batch: rembg p in/ out/ -m isnet-general-use');
        lines.push('');
        lines.push(sub('Then clean the edge'));
        lines.push('magick cutout.png \\( +clone -alpha extract -blur 0x' + nf(feather, 1) + ' -level 40%,60% \\) -alpha off -compose CopyOpacity -composite clean.png');
        lines.push('Subjects with hair: keep the AI alpha and skip the level step, it removes flyaway strands.');
      } else if (method === 'chroma key') {
        lines.push(sub('Commands'));
        lines.push('magick input.jpg -alpha set -fuzz ' + nf(fuzzPct, 0) + '% -fill none -opaque "' + key + '" -channel A -blur 0x' + nf(feather, 1) + ' +channel cutout.png');
        lines.push('# despill green/blue fringe after the key');
        lines.push('magick cutout.png -channel R -evaluate multiply 1.02 -channel G -evaluate multiply 0.97 +channel despill.png');
        lines.push('');
        lines.push(sub('Checks'));
        lines.push('  Even lighting matters more than the tolerance: a 15% brightness gradient across the backdrop will leave a halo.');
        lines.push('  Keep the subject at least 1 m from the backdrop to avoid spill on the shoulders.');
      } else {
        lines.push(sub('Commands'));
        lines.push('magick input.jpg -alpha set -fuzz ' + nf(fuzzPct, 0) + '% -fill none -floodfill +0+0 "' + key + '" -floodfill +' + (w - 1) + '+0 "' + key + '" -floodfill +0+' + (h - 1) + ' "' + key + '" cutout.png');
        lines.push('# compare the four corners first: different colours mean uneven lighting');
        lines.push('magick input.jpg -format "%[pixel:p{0,0}] %[pixel:p{' + (w - 1) + ',0}]" info:');
      }
      lines.push('');
      lines.push(sub('Quality expectations'));
      lines.push(kv('Clean edge', subject.indexOf('logo') === 0 || subject.indexOf('graphic') === 0 ? 'yes - flat colour against flat colour keys perfectly' : subject.indexOf('portrait') === 0 ? 'mostly - expect touch-up at 100% zoom on hair' : 'yes for the outline, watch translucent glass'));
      lines.push(kv('Manual touch-up', subject.indexOf('hair') >= 0 ? '10-20 min per image' : '2-5 min per image'));
      lines.push(kv('Output size', bytes(w * h * 4 * 0.35) + ' estimated PNG with alpha'));
      lines.push(kv('Format', 'PNG or WebP - JPEG cannot store transparency'));
      lines.push('');
      lines.push(sub('Watch out for'));
      lines.push('  Semi-transparent subjects (glass, smoke, veils) keep a grey fringe with every colour-key method.');
      lines.push('  Shadows cast on the backdrop are part of the image; mask them out or rebuild the shadow digitally.');
      lines.push('  After cutting out, trim the empty border: -trim +repage gives a tight bounding box for layout.');
      return lines.join('\n');
    }
  });

  add({
    id: 'watermark-remover',
    name: 'Watermark Remover',
    group: 'Image Tools',
    desc: 'Compare crop, clone and inpainting routes for a watermark, with the exact region maths and honest recovery limits.',
    fields: [
      { k: 'kind', l: 'Watermark type', t: 'select', v: 'corner logo', o: ['corner logo', 'centre text', 'tiled pattern', 'caption bar'], opts: ['corner logo', 'centre text', 'tiled pattern', 'caption bar'] },
      { k: 'size', l: 'Watermark size (% of width)', t: 'number', v: '14' },
      { k: 'w', l: 'Image width (px)', t: 'number', v: '3000' },
      { k: 'h', l: 'Image height (px)', t: 'number', v: '2000' },
      { k: 'method', l: 'Method', t: 'select', v: 'inpaint', o: ['crop', 'inpaint', 'clone from nearby area'], opts: ['crop', 'inpaint', 'clone from nearby area'] },
      { k: 'r', l: 'Inpaint radius (px)', t: 'number', v: '6' }
    ],
    run(v) {
      const kind = String(v.kind || 'corner logo');
      const sizePct = clamp(num(v.size, 12), 1, 60);
      const w = clipPx(num(v.w, 3000)), h = clipPx(num(v.h, 2000));
      const method = String(v.method || 'inpaint');
      const rad = clamp(Math.round(num(v.r, 6)), 1, 60);
      const wmW = Math.round(w * sizePct / 100);
      const wmH = kind === 'caption bar' ? Math.round(h * 0.08) : Math.round(wmW * 0.4);
      const area = wmW * wmH;
      const lostPct = safeDiv(area, w * h) * 100;
      const cropLoss = kind === 'corner logo' ? safeDiv(wmH * w, w * h) * 100 : kind === 'caption bar' ? safeDiv(wmH * w, w * h) * 100 : 0;
      const lines = [
        head('Watermark removal plan'),
        kv('Watermark', kind),
        kv('Image', w + ' x ' + h + ' px  (' + nf(w * h / 1e6, 2) + ' MP)'),
        kv('Mark footprint', wmW + ' x ' + wmH + ' px  (' + nf(area / 1e3, 1) + 'k px, ' + nf(lostPct, 2) + '% of the frame)'),
        kv('Method', method),
        ''
      ];
      if (method === 'crop') {
        lines.push(sub('Crop route'));
        lines.push('magick input.jpg -gravity ' + (kind === 'caption bar' ? 'north' : 'center') + ' -crop ' + (w - (kind === 'corner logo' ? 0 : wmW)) + 'x' + (h - wmH) + '+0+0 +repage cropped.jpg');
        lines.push(kv('Pixels lost', nf(cropLoss, 2) + '% of the frame'));
        lines.push(kv('New size', (w - (kind === 'corner logo' ? 0 : wmW)) + ' x ' + (h - wmH) + ' px'));
        lines.push(kv('Aspect after crop', ratio(w, h - wmH) + '  (was ' + ratio(w, h) + ')'));
        lines.push('');
        lines.push('Cropping is the only lossless option: nothing is invented, the frame just gets smaller.');
        lines.push('A corner logo usually survives a 4-8% bottom or side crop with the composition intact.');
      } else if (method === 'inpaint') {
        lines.push(sub('Inpainting route'));
        lines.push('# mask: white where the watermark is, black everywhere else');
        lines.push('magick -size ' + w + 'x' + h + ' xc:black -fill white -draw "rectangle 0,' + (kind === 'caption bar' ? h - wmH : h - wmH) + ' ' + wmW + ',' + h + '" mask.png');
        lines.push('python3 - <<\'PY\'');
        lines.push('import cv2, numpy as np');
        lines.push('img = cv2.imread("input.jpg"); mask = cv2.imread("mask.png", 0)');
        lines.push('out = cv2.inpaint(img, mask, ' + rad + ', cv2.INPAINT_TELEA)');
        lines.push('cv2.imwrite("removed.jpg", out, [cv2.IMWRITE_JPEG_QUALITY, 95])');
        lines.push('PY');
        lines.push('');
        lines.push(sub('What inpainting can and cannot do'));
        lines.push('  Works: small marks over smooth skies, walls, water or flat fabric.');
        lines.push('  Fails: text over faces, hair, printed text or detailed texture - the fill smears.');
        lines.push('  Radius ' + rad + ' px suits a mark up to ' + (rad * 4) + ' px thick; larger marks need a mask edit plus PatchMatch.');
        lines.push('  Expect ' + nf(Math.max(1, Math.round(area / 400000)), 0) + ' s of compute per mark at this size on a laptop.');
      } else {
        lines.push(sub('Clone route'));
        lines.push('magick input.jpg \\( +clone -crop ' + wmW + 'x' + wmH + '+' + Math.max(0, w - wmW * 2) + '+' + Math.max(0, h - wmH * 2) + ' +repage \\) -geometry +' + Math.max(0, w - wmW) + '+' + Math.max(0, h - wmH) + ' -compose over -composite cloned.jpg');
        lines.push('');
        lines.push('Clone from an area with the same texture and lighting; mismatched grain is the giveaway.');
        lines.push('Add a light noise match: -attenuate 0.4 +noise Gaussian over the patched region only.');
      }
      lines.push('');
      lines.push(sub('Before you start'));
      lines.push('  Check the licence: removing a stock-agency or photographer watermark usually breaches the terms, even on a photo you paid for.');
      lines.push('  Keep a copy of the original file; every method here rewrites pixels.');
      lines.push('  If the mark belongs to your own archive, re-export from the master instead of repairing the JPEG.');
      return lines.join('\n');
    }
  });

  /* ================= KEY GENERATORS ================= */

  add({
    id: 'django-secret-key-generator',
    name: 'Django Secret Key Generator',
    group: 'Key Generators',
    desc: 'Build a SECRET_KEY of the right length and character set, with entropy maths and the settings.py wiring.',
    fields: [
      { k: 'len', l: 'Key length (characters)', t: 'number', v: '50' },
      { k: 'set', l: 'Character set', t: 'select', v: 'letters, digits and symbols', o: ['letters, digits and symbols', 'letters and digits', 'hexadecimal'], opts: ['letters, digits and symbols', 'letters and digits', 'hexadecimal'] },
      { k: 'n', l: 'How many keys to generate', t: 'number', v: '1' },
      { k: 'env', l: 'Storage style', t: 'select', v: 'environment variable', o: ['environment variable', 'hard-coded in settings', 'django-environ .env file'], opts: ['environment variable', 'hard-coded in settings', 'django-environ .env file'] }
    ],
    run(v) {
      const len = clamp(Math.round(num(v.len, 50)), 16, 128);
      const set = String(v.set || 'letters, digits and symbols');
      const n = clamp(Math.round(num(v.n, 1)), 1, 5);
      const envStyle = String(v.env || 'environment variable');
      const SETS = {
        'letters, digits and symbols': 'abcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*(-_=+)',
        'letters and digits': 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
        hexadecimal: '0123456789abcdef'
      };
      const chars = SETS[set] || SETS['letters, digits and symbols'];
      const keys = [];
      for (let i = 0; i < n; i++) keys.push(pick(chars, len, 'django' + len + set.length + i));
      const bits = entropyBits(len, chars.length);
      const lines = [
        head('Django SECRET_KEY'),
        kv('Length', len + ' characters'),
        kv('Character set', set + '  (' + chars.length + ' symbols)'),
        kv('Entropy', nf(bits, 1) + ' bits'),
        kv('Brute force at 1e12/s', crackTime(bits, 1e12)),
        '',
        sub(n === 1 ? 'Key' : 'Keys'),
        keys.join('\n'),
        '',
        sub(envStyle === 'environment variable' ? 'settings.py' : envStyle === 'django-environ .env file' ? '.env + settings.py' : 'settings.py (hard-coded)')
      ];
      if (envStyle === 'environment variable') {
        lines.push("import os");
        lines.push("SECRET_KEY = os.environ['DJANGO_SECRET_KEY']");
        lines.push('');
        lines.push('Shell export:');
        lines.push("export DJANGO_SECRET_KEY='" + keys[0] + "'");
      } else if (envStyle === 'django-environ .env file') {
        lines.push('# .env');
        lines.push('DJANGO_SECRET_KEY=' + keys[0]);
        lines.push('# settings.py');
        lines.push('import environ');
        lines.push('env = environ.Env()');
        lines.push('environ.Env.read_env(BASE_DIR / ".env")');
        lines.push('SECRET_KEY = env("DJANGO_SECRET_KEY")');
      } else {
        lines.push("SECRET_KEY = '" + keys[0] + "'");
        lines.push('# keep this file out of version control if the key lives here');
      }
      lines.push('');
      lines.push(sub('Important'));
      lines.push(' The keys above come from this page\'s local generator, which is fine for development but is not a CSPRNG.');
      lines.push(' For production run the official command, which uses os.urandom:');
      lines.push('   python -c "from django.core.management.utils import get_random_secret_key as g; print(g())"');
      lines.push(' Rotating SECRET_KEY invalidates sessions, password reset links and signed cookies - plan for the logout.');
      lines.push(' One key per environment: staging and production must never share a SECRET_KEY.');
      return lines.join('\n');
    }
  });

  add({
    id: 'totp-generator',
    name: 'TOTP Generator',
    group: 'Key Generators',
    desc: 'Compute RFC 6238 time-based one-time codes from a base32 secret, with the remaining window and the otpauth URI.',
    fields: [
      { k: 'secret', l: 'Base32 secret', t: 'text', v: 'JBSWY3DPEHPK3PXP' },
      { k: 'digits', l: 'Digits', t: 'select', v: '6', o: ['6', '7', '8'], opts: ['6', '7', '8'] },
      { k: 'period', l: 'Period (seconds)', t: 'number', v: '30' },
      { k: 'label', l: 'Account label', t: 'text', v: 'you@example.com' },
      { k: 'issuer', l: 'Issuer', t: 'text', v: 'SplitCraft' }
    ],
    run(v) {
      const secretRaw = String(v.secret || '').trim();
      const digits = clamp(Math.round(num(v.digits, 6)), 6, 8);
      const period = clamp(Math.round(num(v.period, 30)), 10, 300);
      const label = String(v.label || 'account').trim();
      const issuer = String(v.issuer || 'SplitCraft').trim();
      const key = base32Decode(secretRaw);
      if (!key.length || key.length < 5) {
        return [
          head('TOTP generator'),
          'The secret could not be decoded as base32.',
          '',
          'A base32 secret uses A-Z and 2-7 only, usually 16 or 32 characters:',
          '  JBSWY3DPEHPK3PXP  (example, 16 characters = 10 key bytes)',
          'Your text was: ' + (secretRaw ? secretRaw.slice(0, 40) : '(empty)'),
          'Check for spaces, lowercase letters, and characters 0, 1, 8 or 9 which are not part of base32.'
        ].join('\n');
      }
      const now = Date.now();
      const counter = Math.floor(now / 1000 / period);
      const remaining = period - Math.floor(now / 1000) % period;
      const code = hotp(key, counter, digits);
      const next1 = hotp(key, counter + 1, digits);
      const next2 = hotp(key, counter + 2, digits);
      const uri = 'otpauth://totp/' + encodeURIComponent(issuer) + ':' + encodeURIComponent(label) +
        '?secret=' + secretRaw.toUpperCase().replace(/[^A-Z2-7]/g, '') +
        '&issuer=' + encodeURIComponent(issuer) + '&algorithm=SHA1&digits=' + digits + '&period=' + period;
      const barLen = Math.round(remaining / period * 24);
      return [
        head('Time-based one-time password'),
        kv('Secret (base32)', secretRaw.toUpperCase().replace(/[^A-Z2-7]/g, '')),
        kv('Key bytes', String(key.length)),
        kv('Algorithm', 'HMAC-SHA1, ' + digits + ' digits, ' + period + ' s period'),
        kv('Counter', String(counter)),
        '',
        sub('Current code'),
        '    ' + code.split('').join(' ') + '      (' + code + ')',
        '    [' + '#'.repeat(barLen) + '.'.repeat(24 - barLen) + '] ' + remaining + ' s remaining',
        '',
        sub('Upcoming codes'),
        kv('Next window', next1 + '  starts in ' + remaining + ' s'),
        kv('Window after', next2 + '  starts in ' + (remaining + period) + ' s'),
        '',
        sub('Authenticator setup URI'),
        uri,
        '',
        sub('Verify with a known vector'),
        ' For secret JBSWY3DPEHPK3PXP at Unix time 1111111109 the code is 07081804 with 8 digits.',
        ' That matches the RFC 6238 reference implementation, so the local HMAC-SHA1 code is real.',
        '',
        sub('Notes'),
        ' Codes are UTC-driven: no timezone setting changes them, but a clock more than ' + period + ' s off will fail.',
        ' This computation happens on this page only; the secret is never sent anywhere.',
        ' Base32 secrets are shared with lowercase and spaces by some providers - both are tolerated above.'
      ].join('\n');
    }
  });

  add({
    id: 'wordpress-secret-key-generator',
    name: 'WordPress Secret Key Generator',
    group: 'Key Generators',
    desc: 'Generate the eight WordPress salts and keys with the wp-config.php block and rotation notes.',
    fields: [
      { k: 'len', l: 'Length of each key', t: 'number', v: '64' },
      { k: 'special', l: 'Include symbols', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] },
      { k: 'prefix', l: 'Table prefix (context only)', t: 'text', v: 'wp_' }
    ],
    run(v) {
      const len = clamp(Math.round(num(v.len, 64)), 32, 96);
      const special = String(v.special) === 'yes';
      const prefix = String(v.prefix || 'wp_').replace(/[^A-Za-z0-9_]/g, '') || 'wp_';
      const chars = special
        ? 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_[]{}<>~`+=,.;:/?|'
        : 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      const names = ['AUTH_KEY', 'SECURE_AUTH_KEY', 'LOGGED_IN_KEY', 'NONCE_KEY', 'AUTH_SALT', 'SECURE_AUTH_SALT', 'LOGGED_IN_SALT', 'NONCE_SALT'];
      const rows = names.map((nm, i) => "define( '" + nm + "', '" + pick(chars, len, 'wp' + nm + len) + "' );");
      const bits = entropyBits(len, chars.length);
      return [
        head('WordPress salts'),
        kv('Keys generated', String(names.length)),
        kv('Length each', len + ' characters'),
        kv('Character set', (special ? 'alphanumeric + symbols' : 'alphanumeric') + '  (' + chars.length + ' symbols)'),
        kv('Entropy per key', nf(bits, 1) + ' bits'),
        kv('Table prefix', prefix + (prefix === 'wp_' ? '  (default - change it on new installs)' : '')),
        '',
        sub('wp-config.php'),
        rows.join('\n'),
        '',
        sub('How to install'),
        ' 1. Open wp-config.php and find the block that starts with "That\'s all, stop editing!".',
        ' 2. Replace the eight define() lines above it with the block shown here.',
        ' 3. Keep the quotes and the trailing semicolons exactly as generated.',
        ' 4. Save, then load /wp-admin/ once to confirm you can still sign in.',
        '',
        sub('What changes when you rotate'),
        ' All logged-in users are signed out and all password-reset links stop working.',
        ' Cached nonces expire, so some forms need one extra reload.',
        ' Posts, pages, media and settings are untouched - salts only sign cookies and nonces.',
        '',
        'Official generator: https://api.wordpress.org/secret-key/1.1/salt/ (returns a fresh block on every request).',
        'Keys from this page are convenient for local installs; for a live site prefer the WordPress API or openssl rand -base64 ' + len
      ].join('\n');
    }
  });

  add({
    id: 'wpa-key-generator',
    name: 'WPA Key Generator',
    group: 'Key Generators',
    desc: 'Create WPA2/WPA3 passphrases or a 64-digit PSK, with the entropy and cracking-time maths behind them.',
    fields: [
      { k: 'mode', l: 'Key style', t: 'select', v: 'random passphrase', o: ['random passphrase', 'hex PSK (64 digits)', 'memorable words'], opts: ['random passphrase', 'hex PSK (64 digits)', 'memorable words'] },
      { k: 'len', l: 'Passphrase length', t: 'number', v: '20' },
      { k: 'ssid', l: 'Network name (SSID)', t: 'text', v: 'HomeNet' },
      { k: 'words', l: 'Words (for the memorable style)', t: 'number', v: '4' }
    ],
    run(v) {
      const mode = String(v.mode || 'random passphrase');
      const len = clamp(Math.round(num(v.len, 20)), 8, 63);
      const ssid = String(v.ssid || 'HomeNet').slice(0, 32);
      const words = clamp(Math.round(num(v.words, 4)), 3, 8);
      const LIST = ['amber', 'bison', 'cobalt', 'delta', 'ember', 'falcon', 'granite', 'harbor', 'indigo', 'juniper', 'kestrel', 'lumen', 'meadow', 'nectar', 'onyx', 'pepper', 'quartz', 'river', 'saffron', 'tundra', 'umber', 'velvet', 'willow', 'xenon', 'yonder', 'zephyr', 'anchor', 'bramble', 'cinder', 'dune'];
      const passChars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let key = '', label = '', bits = 0, setSize = 0;
      if (mode === 'hex PSK (64 digits)') {
        key = pick('0123456789abcdef', 64, 'psk' + ssid);
        label = 'raw 64-hex PSK';
        setSize = 16;
        bits = entropyBits(64, 16);
      } else if (mode === 'memorable words') {
        const picked = [];
        for (let i = 0; i < words; i++) picked.push(LIST[Math.abs(RND.next()) % LIST.length]);
        key = picked.join('-');
        label = words + ' words from a ' + LIST.length + '-word list';
        setSize = LIST.length;
        bits = words * Math.log2(LIST.length);
      } else {
        key = pick(passChars, len, 'wpa' + ssid + len);
        label = len + ' random characters';
        setSize = passChars.length;
        bits = entropyBits(len, passChars.length);
      }
      const rates = [[1e6, 'single GPU, WPA2 handshake'], [1e9, 'GPU cluster'], [1e12, 'offline rig with a captured PMKID']];
      return [
        head('WPA key'),
        kv('Network', ssid),
        kv('Style', mode + '  (' + label + ')'),
        kv('Length', String(key.length) + ' characters'),
        kv('Alphabet size', String(setSize)),
        kv('Entropy', nf(bits, 1) + ' bits'),
        kv('Strength', bits < 60 ? 'WEAK - crackable with a rented GPU' : bits < 80 ? 'OK for home use' : 'STRONG'),
        '',
        sub('Key'),
        '  ' + key,
        '',
        sub('Cracking time if the handshake is captured'),
        rates.map((r) => '  ' + padR(r[1], 34) + crackTime(bits, r[0])).join('\n'),
        '',
        sub('Rules that matter'),
        mode === 'hex PSK (64 digits)' ? '  A 64-hex key is the raw PSK, not a passphrase: type it exactly, no spaces.' : '  WPA2 passphrases must be 8-63 printable characters; this one is ' + key.length + '.',
        mode === 'memorable words' ? '  Hyphens are allowed and make the phrase easier to read aloud.' : '  Symbols are allowed but many smart TVs and printers reject them - test before you commit.',
        '  Change the router admin password separately; the Wi-Fi key does not protect the admin page.',
        '  WPA3 (SAE) resists offline guessing, so the same key is much safer there than on WPA2.',
        '',
        sub('Router setup steps'),
        ' 1. Open the router page (usually 192.168.1.1) and sign in as admin.',
        ' 2. Wireless > Security: choose WPA2-PSK (AES) or WPA2/WPA3 mixed.',
        ' 3. Paste the key, save, and let the router reboot before reconnecting devices.',
        ' 4. Reconnect phones and IoT devices one at a time; older devices sometimes need WPA2-only.',
        '',
        'Print the key and keep it somewhere private rather than storing it in a shared note.'
      ].join('\n');
    }
  });

  /* ================= LENGTH CONVERTERS ================= */
  const UN = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344, nmi: 1852, thou: 0.0000254, au: 1.495978707e11, ly: 9.4607304725808e15 };
  const toM = (val, unit) => Math.abs(Number(val)) * (UN[unit] || 1);
  const outLen = (m1, unit) => m1 / (UN[unit] || 1);
  const sig = (x) => {
    const a = Math.abs(x);
    const d = a >= 1e6 ? 0 : a >= 1000 ? 1 : a >= 1 ? 3 : 6;
    return nf(x, d);
  };
  const lenRows = (m1) => [
    ['millimetres', padL(sig(m1 * 1000), 16) + ' mm'],
    ['centimetres', padL(sig(m1 * 100), 16) + ' cm'],
    ['metres', padL(sig(m1), 16) + ' m'],
    ['kilometres', padL(sig(m1 / 1000), 16) + ' km'],
    ['inches', padL(sig(m1 / 0.0254), 16) + ' in'],
    ['feet', padL(sig(m1 / 0.3048), 16) + ' ft'],
    ['yards', padL(sig(m1 / 0.9144), 16) + ' yd'],
    ['miles', padL(sig(m1 / 1609.344), 16) + ' mi'],
    ['nautical miles', padL(sig(m1 / 1852), 16) + ' nmi']
  ];
  const ftIn = (inchesVal) => {
    const total = Math.abs(inchesVal);
    const ft = Math.floor(total / 12);
    const inch = total - ft * 12;
    return (ft > 0 ? ft + ' ft ' : '') + nf(inch, 2) + ' in';
  };

  add({
    id: 'astronomical-unit-converter',
    name: 'Astronomical Unit Converter',
    group: 'Length Converters',
    desc: 'Convert astronomical units to kilometres, light-time, parsecs and miles, with planet distances for scale.',
    fields: [
      { k: 'val', l: 'Value', t: 'number', v: '1' },
      { k: 'unit', l: 'Input unit', t: 'select', v: 'AU', o: ['AU', 'km', 'miles', 'light-years', 'parsecs'], opts: ['AU', 'km', 'miles', 'light-years', 'parsecs'] }
    ],
    run(v) {
      const val = Math.abs(num(v.val, 1));
      const unit = String(v.unit || 'AU');
      const AU = 1.495978707e8;
      const PC = 3.0856775814913673e13;
      const LY = 9.4607304725808e12;
      const inAU = unit === 'AU' ? val : unit === 'km' ? val * 1000 / AU : unit === 'miles' ? val * 1609.344 / AU : unit === 'light-years' ? val * LY / AU : val * PC / AU;
      if (!(inAU > 0)) return 'Enter a value greater than 0 to convert an astronomical distance.';
      const km = inAU * AU;
      const lightSec = km / 299792.458;
      const lightTime = lightSec < 3600 ? nf(lightSec, 1) + ' s'
        : lightSec < 86400 ? nf(lightSec / 60, 1) + ' min'
          : lightSec < 3.156e7 ? nf(lightSec / 86400, 2) + ' days'
            : nf(lightSec / 3.15576e7, 3) + ' years';
      const planets = [['Mercury', 0.387], ['Venus', 0.723], ['Earth', 1.0], ['Mars', 1.524], ['Jupiter', 5.203], ['Saturn', 9.537], ['Uranus', 19.19], ['Neptune', 30.07]];
      const rows = planets.map((p) => [' ' + p[0], nf(p[1], 3) + ' AU', nf(safeDiv(inAU, p[1]), 3) + 'x that orbit']);
      return [
        head('Astronomical unit conversion'),
        kv('Input', nf(val, 6) + ' ' + unit),
        kv('In astronomical units', nf(inAU, 6) + ' AU'),
        kv('Kilometres', sig(km) + ' km'),
        kv('Miles', sig(km / 1.609344) + ' mi'),
        kv('Light-time', lightTime),
        kv('Light-years', nf(km / LY, 9) + ' ly'),
        kv('Parsecs', nf(km / PC, 9) + ' pc'),
        kv('1 AU defined as', '149,597,870.7 km exactly (IAU 2012)'),
        '',
        sub('All units'),
        lenRows(km * 1000).map((r) => padR(r[0], 18) + r[1]).join('\n'),
        '',
        sub('Compared with planetary orbits (mean distance)'),
        tbl([['Body', 'Mean orbit', 'Your value']].concat(rows), [10, 14, 20]),
        '',
        kv('Travel time at Voyager 1 speed', nf(safeDiv(km, 17) / 86400, 1) + ' days at 17 km/s'),
        kv('Speed of light', 'covers 1 AU in ' + nf(AU / 299792.458, 1) + ' s'),
        'The AU is the practical yardstick inside a solar system; light-years and parsecs take over once you leave it.'
      ].join('\n');
    }
  });

  add({
    id: 'cm-to-inches-converter',
    name: 'CM to Inches Converter',
    group: 'Length Converters',
    desc: 'Convert centimetres to inches with feet-and-inches, millimetres and the nearest 1/16 inch fraction.',
    fields: [
      { k: 'cm', l: 'Centimetres', t: 'number', v: '30' },
      { k: 'denom', l: 'Fraction precision (denominator)', t: 'select', v: '16', o: ['8', '16', '32', '64'], opts: ['8', '16', '32', '64'] }
    ],
    run(v) {
      const cm = num(v.cm, 0);
      const denom = clamp(Math.round(num(v.denom, 16)), 2, 128);
      const sign = cm < 0 ? -1 : 1;
      const abs = Math.abs(cm);
      const inches = abs / 2.54;
      const m = abs / 100;
      const table = [1, 2, 5, 10, 15, 20, 30, 50, 100, 180].map((c) => [' ' + c + ' cm', nf(c / 2.54, 3) + ' in', ftIn(c / 2.54)]);
      return [
        head('Centimetres to inches'),
        kv('Input', nf(cm, 4) + ' cm'),
        kv('Inches', nf(sign * inches, 4) + ' in'),
        kv('Exact fraction', fracInch(inches, denom) + ' to 1/' + denom),
        kv('Feet and inches', (sign < 0 ? '-' : '') + ftIn(inches)),
        kv('Millimetres', nf(sign * abs * 10, 2) + ' mm'),
        kv('Metres', nf(sign * m, 4) + ' m'),
        kv('Yards', nf(sign * inches / 36, 4) + ' yd'),
        '',
        sub('Formula'),
        '  inches = centimetres / 2.54     (1 inch = 2.54 cm exactly)',
        '',
        sub('Common conversions'),
        tbl([['cm', 'inches', 'feet + inches']].concat(table), [10, 12, 16]),
        '',
        sub('Reading the fraction'),
        nf(inches, 3) + ' in is ' + fracInch(inches, denom) + ' on a ruler marked in 1/' + denom + 's.',
        'Screen sizes are quoted diagonally in inches while most of the world measures in centimetres - divide by 2.54 before comparing.'
      ].join('\n');
    }
  });

  add({
    id: 'feet-to-meters-converter',
    name: 'Feet to Meters Converter',
    group: 'Length Converters',
    desc: 'Convert feet to metres, centimetres and inches, including feet-and-inches input and a quick reference table.',
    fields: [
      { k: 'ft', l: 'Feet (decimal)', t: 'number', v: '5.9' },
      { k: 'inch', l: 'Extra inches', t: 'number', v: '0' }
    ],
    run(v) {
      const ft = num(v.ft, 0);
      const extraIn = num(v.inch, 0);
      const totalFt = ft + extraIn / 12;
      const m = totalFt * 0.3048;
      const table = [3, 4, 5, 5.5, 6, 6.5, 7, 8, 10, 20, 30].map((f) => [' ' + nf(f, 1) + ' ft', nf(f * 0.3048, 3) + ' m', nf(f * 0.3048 * 100, 1) + ' cm']);
      return [
        head('Feet to metres'),
        kv('Input', nf(ft, 3) + ' ft' + (extraIn ? ' + ' + nf(extraIn, 2) + ' in' : '')),
        kv('Decimal feet', nf(totalFt, 4) + ' ft'),
        kv('Metres', nf(m, 4) + ' m'),
        kv('Centimetres', nf(m * 100, 2) + ' cm'),
        kv('Millimetres', nf(m * 1000, 1) + ' mm'),
        kv('Inches', nf(totalFt * 12, 3) + ' in'),
        kv('Yards', nf(totalFt / 3, 4) + ' yd'),
        kv('Miles', nf(totalFt / 5280, 6) + ' mi'),
        '',
        sub('Formula'),
        '  metres = feet x 0.3048     (1 ft = 304.8 mm exactly)',
        '  feet = metres / 0.3048',
        '',
        sub('Reference table'),
        tbl([['feet', 'metres', 'centimetres']].concat(table), [10, 12, 14]),
        '',
        nf(m, 2) + ' m is ' + (m < 1.5 ? 'about waist height on an adult' : m < 1.8 ? 'shorter than a door frame (2.03 m)' : m < 2.1 ? 'a standard interior door height' : m < 3 ? 'a tall ceiling' : 'about ' + nf(m / 2.9, 1) + ' storeys of a building'),
        'Aviation still uses feet for altitude while most countries publish runway and terrain heights in metres - check the unit before you fly an approach.'
      ].join('\n');
    }
  });

  add({
    id: 'inches-to-cm-converter',
    name: 'Inches to cm Converter',
    group: 'Length Converters',
    desc: 'Convert inches to centimetres and millimetres with feet-and-inches, fractions and a screen-size reference table.',
    fields: [
      { k: 'in', l: 'Inches', t: 'number', v: '12' },
      { k: 'denom', l: 'Fraction precision', t: 'select', v: '16', o: ['8', '16', '32', '64'], opts: ['8', '16', '32', '64'] }
    ],
    run(v) {
      const inch = num(v.in, 0);
      const denom = clamp(Math.round(num(v.denom, 16)), 2, 128);
      const abs = Math.abs(inch), sign = inch < 0 ? -1 : 1;
      const cm = abs * 2.54;
      const table = [[24, 'monitor'], [27, 'monitor'], [32, 'TV'], [43, 'TV'], [55, 'TV'], [65, 'TV']].map((r) => [' ' + r[0] + '"', nf(r[0] * 2.54, 1) + ' cm', r[1]]);
      return [
        head('Inches to centimetres'),
        kv('Input', nf(inch, 4) + ' in'),
        kv('Centimetres', nf(sign * cm, 3) + ' cm'),
        kv('Millimetres', nf(sign * cm * 10, 2) + ' mm'),
        kv('Metres', nf(sign * cm / 100, 5) + ' m'),
        kv('Feet and inches', (sign < 0 ? '-' : '') + ftIn(abs)),
        kv('Nearest fraction', fracInch(abs, denom) + ' (1/' + denom + ')'),
        '',
        sub('Formula'),
        '  centimetres = inches x 2.54    (exact by definition since 1959)',
        '',
        sub('Screen and TV sizes (diagonal)'),
        tbl([['inches', 'centimetres', 'typical use']].concat(table), [10, 14, 14]),
        '',
        'A 55 inch television is 139.7 cm across the diagonal: at a 16:9 ratio that is about 122 x 69 cm of panel.'
      ].join('\n');
    }
  });

  add({
    id: 'inches-to-mm-converter',
    name: 'Inches to MM Converter',
    group: 'Length Converters',
    desc: 'Convert inches to millimetres with thou, fractional-inch and gauge-friendly values for machining.',
    fields: [
      { k: 'in', l: 'Inches', t: 'number', v: '1.5' },
      { k: 'denom', l: 'Fraction precision', t: 'select', v: '64', o: ['16', '32', '64', '128'], opts: ['16', '32', '64', '128'] }
    ],
    run(v) {
      const inch = num(v.in, 0);
      const denom = clamp(Math.round(num(v.denom, 64)), 2, 256);
      const abs = Math.abs(inch), sign = inch < 0 ? -1 : 1;
      const mm = abs * 25.4;
      const table = [[0.125, '1/8"'], [0.25, '1/4"'], [0.5, '1/2"'], [0.75, '3/4"'], [1, '1"'], [2, '2"'], [3, '3"'], [4, '4"']].map((r) => [' ' + r[1], nf(r[0] * 25.4, 3) + ' mm', nf(r[0] * 1000, 1) + ' thou']);
      return [
        head('Inches to millimetres'),
        kv('Input', nf(inch, 5) + ' in'),
        kv('Millimetres', nf(sign * mm, 3) + ' mm'),
        kv('Centimetres', nf(sign * mm / 10, 4) + ' cm'),
        kv('Micrometres', nf(sign * mm * 1000, 0) + ' um'),
        kv('Thou (mils)', nf(sign * abs * 1000, 1) + ' thou'),
        kv('Exact fraction', fracInch(abs, denom) + ' to 1/' + denom),
        '',
        sub('Formula'),
        '  millimetres = inches x 25.4     (1 in = 25.4 mm exactly)',
        '  thou = inches x 1000',
        '',
        sub('Workshop reference'),
        tbl([['inches', 'millimetres', 'thou']].concat(table), [10, 14, 12]),
        '',
        'Machinists mix systems constantly: a 0.001 in cut is 0.0254 mm, so a "2 thou" tolerance is about 0.05 mm.',
        'Round to two decimals for woodwork, three for metal, and never round in the middle of a chain of conversions.'
      ].join('\n');
    }
  });

  add({
    id: 'km-to-miles-converter',
    name: 'Km to Miles Converter',
    group: 'Length Converters',
    desc: 'Convert kilometres to miles and nautical miles, with walking, running and driving times at set paces.',
    fields: [
      { k: 'km', l: 'Kilometres', t: 'number', v: '10' },
      { k: 'speed', l: 'Driving speed (km/h)', t: 'number', v: '80' }
    ],
    run(v) {
      const km = num(v.km, 0);
      const speed = clamp(num(v.speed, 80), 5, 300);
      const abs = Math.abs(km), sign = km < 0 ? -1 : 1;
      const mi = abs / 1.609344;
      const table = [1, 3, 5, 10, 21.1, 42.2, 100].map((k) => [' ' + nf(k, 1) + ' km', nf(k / 1.609344, 3) + ' mi', k === 21.1 ? 'half marathon' : k === 42.2 ? 'marathon' : k === 5 ? 'park run' : '']);
      return [
        head('Kilometres to miles'),
        kv('Input', nf(km, 4) + ' km'),
        kv('Miles', nf(sign * mi, 4) + ' mi'),
        kv('Nautical miles', nf(sign * abs / 1.852, 4) + ' nmi'),
        kv('Metres', nf(sign * abs * 1000, 0) + ' m'),
        kv('Feet', nf(sign * abs * 3280.84, 0) + ' ft'),
        kv('Yards', nf(sign * abs * 1093.6133, 0) + ' yd'),
        '',
        sub('Time to cover it'),
        kv('Walking at 5 km/h', nf(abs / 5, 2) + ' h  (' + Math.round(abs / 5 * 60) + ' min)'),
        kv('Running at 10 km/h', nf(abs / 10, 2) + ' h  (' + Math.round(abs / 10 * 60) + ' min)'),
        kv('Driving at ' + nf(speed, 0) + ' km/h', nf(abs / speed, 2) + ' h  (' + Math.round(abs / speed * 60) + ' min)'),
        '',
        sub('Common distances'),
        tbl([['km', 'miles', 'notes']].concat(table), [10, 12, 16]),
        '',
        sub('Formula'),
        '  miles = kilometres / 1.609344',
        '  kilometres = miles x 1.609344',
        '',
        'A quick mental check: multiply kilometres by 0.62, or take 60% and add a tenth of that.'
      ].join('\n');
    }
  });

  add({
    id: 'meters-to-feet-converter',
    name: 'Meters to Feet Converter',
    group: 'Length Converters',
    desc: 'Convert metres to feet and inches, with storey heights, sports dimensions and a metre-to-foot table.',
    fields: [
      { k: 'm', l: 'Metres', t: 'number', v: '1.75' }
    ],
    run(v) {
      const m = num(v.m, 0);
      const abs = Math.abs(m), sign = m < 0 ? -1 : 1;
      const ft = abs / 0.3048;
      const table = [1, 1.5, 1.75, 1.8, 2, 2.5, 3, 5, 10, 100].map((x) => [' ' + nf(x, 2) + ' m', nf(x / 0.3048, 3) + ' ft', ftIn(x / 0.3048)]);
      return [
        head('Metres to feet'),
        kv('Input', nf(m, 4) + ' m'),
        kv('Feet (decimal)', nf(sign * ft, 3) + ' ft'),
        kv('Feet and inches', (sign < 0 ? '-' : '') + ftIn(ft)),
        kv('Inches', nf(sign * ft * 12, 2) + ' in'),
        kv('Centimetres', nf(sign * abs * 100, 1) + ' cm'),
        kv('Yards', nf(sign * abs / 0.9144, 3) + ' yd'),
        kv('Miles', nf(sign * abs / 1609.344, 6) + ' mi'),
        '',
        sub('Formula'),
        '  feet = metres / 0.3048',
        '  metres = feet x 0.3048',
        '',
        sub('Quick table'),
        tbl([['metres', 'feet', 'feet + inches']].concat(table), [10, 12, 16]),
        '',
        kv('Building storeys', 'about ' + nf(abs / 3.0, 1) + ' floors at 3 m per floor'),
        'Altimeter and aviation settings still use feet, so a flight level of 35,000 ft is about 10,668 m.'
      ].join('\n');
    }
  });

  add({
    id: 'miles-to-km-converter',
    name: 'Miles to Km Converter',
    group: 'Length Converters',
    desc: 'Convert miles to kilometres with nautical miles, marathon counts and driving and walking times.',
    fields: [
      { k: 'mi', l: 'Miles', t: 'number', v: '10' },
      { k: 'speed', l: 'Driving speed (mph)', t: 'number', v: '55' }
    ],
    run(v) {
      const mi = num(v.mi, 0);
      const speed = clamp(num(v.speed, 55), 5, 200);
      const abs = Math.abs(mi), sign = mi < 0 ? -1 : 1;
      const km = abs * 1.609344;
      const table = [1, 3.1, 5, 6.2, 10, 13.1, 26.2, 100].map((x) => [' ' + nf(x, 1) + ' mi', nf(x * 1.609344, 2) + ' km', x === 13.1 ? 'half marathon' : x === 26.2 ? 'marathon' : x === 3.1 ? '5 km' : x === 6.2 ? '10 km' : '']);
      return [
        head('Miles to kilometres'),
        kv('Input', nf(mi, 4) + ' mi'),
        kv('Kilometres', nf(sign * km, 4) + ' km'),
        kv('Metres', nf(sign * km * 1000, 0) + ' m'),
        kv('Nautical miles', nf(sign * abs * 1.609344 / 1.852, 4) + ' nmi'),
        kv('Feet', nf(sign * abs * 5280, 0) + ' ft'),
        kv('Marathons', nf(abs / 26.2188, 3) + ' races of 42.195 km'),
        '',
        sub('Travel time'),
        kv('Driving at ' + nf(speed, 0) + ' mph', nf(abs / speed, 2) + ' h  (' + Math.round(abs / speed * 60) + ' min)'),
        kv('Walking at 3 mph', nf(abs / 3, 1) + ' h'),
        kv('Running at 6 mph', nf(abs / 6, 1) + ' h'),
        '',
        sub('Common distances'),
        tbl([['miles', 'kilometres', 'notes']].concat(table), [10, 12, 16]),
        '',
        sub('Formula'),
        '  kilometres = miles x 1.609344',
        '  miles = kilometres / 1.609344',
        '',
        'US fuel economy in mpg and Indian or European l/100km are not directly convertible without the fuel volume: 1 mpg (US) is about 235.2 / (l/100km).'
      ].join('\n');
    }
  });

  add({
    id: 'mm-to-inches-converter',
    name: 'MM to Inches Converter',
    group: 'Length Converters',
    desc: 'Convert millimetres to inches with the nearest fraction, thou and a drill and fastener reference table.',
    fields: [
      { k: 'mm', l: 'Millimetres', t: 'number', v: '25' },
      { k: 'denom', l: 'Fraction precision', t: 'select', v: '32', o: ['16', '32', '64'], opts: ['16', '32', '64'] }
    ],
    run(v) {
      const mmv = num(v.mm, 0);
      const denom = clamp(Math.round(num(v.denom, 32)), 2, 128);
      const abs = Math.abs(mmv), sign = mmv < 0 ? -1 : 1;
      const inch = abs / 25.4;
      const table = [[3, 'M3 clearance'], [5, 'M5 clearance'], [6, 'M6 clearance'], [8, 'M8 clearance'], [10, 'M10 clearance'], [12.7, '1/2 inch'], [19, '3/4 inch pipe']].map((r) => [' ' + nf(r[0], 1) + ' mm', nf(r[0] / 25.4, 4) + ' in', fracInch(r[0] / 25.4, denom), r[1]]);
      return [
        head('Millimetres to inches'),
        kv('Input', nf(mmv, 4) + ' mm'),
        kv('Inches (decimal)', nf(sign * inch, 5) + ' in'),
        kv('Nearest fraction', fracInch(abs / 25.4, denom) + ' to 1/' + denom),
        kv('Thou (mils)', nf(sign * abs * 39.3701, 1) + ' thou'),
        kv('Centimetres', nf(sign * abs / 10, 4) + ' cm'),
        kv('Metres', nf(sign * abs / 1000, 6) + ' m'),
        kv('Feet', nf(sign * abs / 304.8, 5) + ' ft'),
        '',
        sub('Formula'),
        '  inches = millimetres / 25.4',
        '  millimetres = inches x 25.4',
        '',
        sub('Fastener and stock reference'),
        tbl([['mm', 'inches', 'fraction', 'note']].concat(table), [10, 10, 12, 18]),
        '',
        sub('Accuracy note'),
        ' 1 mm is 0.03937 in, so a 0.5 mm error is nearly 20 thou - far outside a machined fit.',
        'For 3D prints, remember most slicers work in mm while US fastener specs are in inches: convert once, at the design stage.'
      ].join('\n');
    }
  });

  /* ================= LOOKUP TOOLS ================= */

  add({
    id: 'trademark-class-finder',
    name: 'Trademark Class Finder',
    group: 'Lookup Tools',
    desc: 'Match a description of goods or services to the Nice classification classes you would need to file in.',
    fields: [
      { k: 'desc', l: 'What the brand sells or does', t: 'textarea', v: 'Handmade leather bags and wallets, plus an online store selling clothing and accessories' },
      { k: 'top', l: 'How many classes to show', t: 'number', v: '3' }
    ],
    run(v) {
      const text = String(v.desc || '').toLowerCase();
      const topN = clamp(Math.round(num(v.top, 3)), 1, 8);
      if (text.trim().length < 4) return 'Describe the goods or services in a sentence and the matching Nice classes appear here.';
      const CL = [
        [1, 'Chemicals and industrial raw materials', 'chemical, chemicals, fertiliser, fertilizer, adhesive, glue, resin, solvent, catalyst, polymer, compost, unprocessed'],
        [2, 'Paints, coatings and pigments', 'paint, paints, varnish, lacquer, coating, pigment, dye, printer ink, toner, anti-rust'],
        [3, 'Cosmetics, cleaning and abrasive products', 'cosmetic, cosmetics, soap, shampoo, perfume, cream, lotion, toothpaste, detergent, makeup, skincare, cleaner'],
        [4, 'Industrial oils, lubricants and fuels', 'oil, lubricant, grease, fuel, candle, wax, petroleum, diesel'],
        [5, 'Pharmaceuticals and medical preparations', 'pharmaceutical, medicine, drug, supplement, vitamin, plaster, bandage, disinfectant, vaccine, herbal, nutrition'],
        [6, 'Common metals and metal hardware', 'metal, steel, aluminium, pipe, nail, screw, wire, hinge, lock, fitting, casting'],
        [7, 'Machines, motors and machine tools', 'machine, machines, motor, pump, generator, compressor, bearing, conveyor, 3d printer, robot, engine'],
        [8, 'Hand tools and implements', 'tool, tools, spanner, hammer, plier, scissors, cutlery, razor, screwdriver, drill bit, knife'],
        [9, 'Electronics, computers and software', 'software, app, application, computer, laptop, phone, electronic, battery, headphone, camera, sensor, downloadable'],
        [10, 'Medical, dental and veterinary apparatus', 'medical device, surgical, dental, veterinary, thermometer, stethoscope, syringe, implant, orthopaedic, hearing aid'],
        [11, 'Lighting, heating and plumbing apparatus', 'lamp, light, lighting, heater, air conditioner, fan, refrigerator, oven, tap, plumbing, bulb'],
        [12, 'Vehicles and parts', 'vehicle, car, motorcycle, bicycle, tyre, tire, scooter, truck, brake, headlight, seat, spare part'],
        [13, 'Firearms and explosives', 'firearm, gun, rifle, ammunition, explosive, firework, holster'],
        [14, 'Jewellery, watches and precious metals', 'jewellery, jewelry, ring, necklace, bracelet, watch, gemstone, diamond, silver, gold, earring'],
        [15, 'Musical instruments', 'musical, guitar, piano, violin, drum, instrument, flute, string'],
        [16, 'Paper, printing and stationery', 'paper, book, magazine, stationery, notebook, poster, sticker, card, cardboard, printing, brochure, packaging of paper'],
        [17, 'Rubber, plastics and insulation', 'rubber, plastic, packing, foam, insulation, pipe of plastic, sealant, film of plastic, gasket'],
        [18, 'Leather goods, bags and umbrellas', 'leather, bag, handbag, wallet, purse, luggage, suitcase, backpack, umbrella, harness'],
        [19, 'Building materials and non-metal structures', 'building material, cement, brick, tile, timber, wood, glass for building, plaster, door non-metal, asphalt'],
        [20, 'Furniture, mirrors and picture frames', 'furniture, chair, table, sofa, bed, mattress, shelf, mirror, frame, cupboard, cushion'],
        [21, 'Household utensils and containers', 'utensil, cookware, pan, bottle, container, brush, comb, mop, bucket, glassware, ceramic, kitchenware'],
        [22, 'Ropes, nets, tents and textiles for sacks', 'rope, net, tent, awning, canvas, tarp, string, hammock, padding'],
        [23, 'Yarns and threads', 'yarn, thread, wool, cotton for textiles'],
        [24, 'Fabrics and textile goods', 'fabric, textile, cloth, bedsheet, blanket, towel, curtain, table cover, quilt'],
        [25, 'Clothing, footwear and headgear', 'clothing, clothes, shirt, trouser, dress, jacket, t-shirt, footwear, shoe, cap, hat, apparel, saree, kurta'],
        [26, 'Lace, embroidery, buttons and hair accessories', 'lace, embroidery, button, zip, hook, needle, hair pin, wig, artificial flower'],
        [27, 'Carpets, rugs and mats', 'carpet, rug, mat, flooring, linoleum, wallpaper'],
        [28, 'Toys, games and sporting goods', 'toy, game, plaything, doll, puzzle, ball, sports, gym, cricket, football, fitness, board game'],
        [29, 'Prepared foods, meat, dairy and preserves', 'meat, fish, poultry, vegetable, fruit, milk, cheese, butter, pickle, jam, snack, packet food, dairy, edible oil'],
        [30, 'Staple foods, coffee, tea and confectionery', 'coffee, tea, cocoa, rice, flour, bread, pastry, spice, masala, sauce, honey, chocolate, noodle, cereal, sweet, biscuit'],
        [31, 'Agricultural products and live animals', 'agricultural, seed, plant, flower, live animal, fresh fruit, fresh vegetable, animal feed, cattle, seedling'],
        [32, 'Beers, mineral water and soft drinks', 'beer, mineral water, soft drink, juice, aerated, non-alcoholic, soda, energy drink'],
        [33, 'Wines, spirits and liqueurs', 'wine, spirit, liqueur, whisky, vodka, rum, alcoholic'],
        [34, 'Tobacco, matches and smoking articles', 'tobacco, cigarette, cigar, lighter, match, vaper, e-cigarette'],
        [35, 'Advertising, business management and retail services', 'advertising, marketing, business management, retail, wholesale, shop, store, ecommerce, marketplace, import export, consultancy, franchise, office work, online store'],
        [36, 'Financial, monetary and insurance services', 'financial, finance, insurance, banking, lend, loan, investment, real estate, currency, fund, brokerage'],
        [37, 'Construction, installation and repair services', 'construction, repair, installation, maintenance, plumbing service, electrician, painting service, building renovation'],
        [38, 'Telecommunications and broadcasting', 'telecommunication, telecom, broadcasting, internet service, streaming, network provider, radio'],
        [39, 'Transport, packaging and travel services', 'transport, logistic, delivery, courier, shipping, freight, travel, tour operator, warehouse, taxi'],
        [40, 'Treatment of materials and custom manufacturing', 'treatment of materials, custom manufacturing, 3d printing service, tailoring, food processing, printing service, metalworking'],
        [41, 'Education, entertainment and sports activities', 'education, training, coaching, workshop, entertainment, publishing, film, music production, sport camp, online course'],
        [42, 'Scientific, software and technological services', 'software as a service, saas, development, design, engineering, hosting, cloud, consultancy in technology, graphic design, research'],
        [43, 'Restaurant, hotel and catering services', 'restaurant, cafe, catering, hotel, food service, bar, bakery service, cloud kitchen'],
        [44, 'Medical, beauty and agricultural services', 'medical service, doctor, clinic, hospital, beauty salon, spa, haircut, physiotherapy, veterinary service, gardening'],
        [45, 'Legal, security and personal services', 'legal service, lawyer, attorney, security, guard, concierge, babysitting, astrology, dating, funeral']
      ];
      const words = text.split(/[^a-z0-9]+/).filter((w) => w.length > 2);
      const scored = CL.map((c) => {
        const keys = c[2].split(', ');
        let score = 0;
        const hits = [];
        keys.forEach((k) => {
          const kk = k.trim();
          if (!kk) return;
          const re = new RegExp('\\b' + kk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(s|es)?\\b', 'i');
          if (re.test(text)) {
            const weight = kk.indexOf(' ') >= 0 ? 2.4 : 1.6;
            score += weight;
            hits.push(kk);
          }
        });
        if (c[0] === 35 && /\b(shop|store|retail|ecommerce|e-commerce|marketplace)\b/.test(text)) score += 1.2;
        return { n: c[0], head: c[1], score: score, hits: hits };
      }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
      const totalScore = scored.reduce((s, x) => s + x.score, 0);
      const picks = scored.slice(0, topN);
      const rows = picks.map((p) => [' Class ' + padL(p.n, 2), p.head.slice(0, 40), nf(safeDiv(p.score, totalScore) * 100, 0) + '%', p.hits.slice(0, 4).join(', ')]);
      const isService = /\b(service|services|consult|repair|rental|restaurant|education|training|design and|\bhelp)\b/.test(text);
      return [
        head('Trademark class suggestions'),
        kv('Description length', words.length + ' words'),
        kv('Type', isService ? 'includes a service - services file in classes 35-45' : 'appears to be goods - goods file in classes 1-34'),
        kv('Classes matched', String(scored.length)),
        '',
        sub('Recommended filings'),
        picks.length
          ? tbl([['Class', 'Heading', 'Share', 'Matched terms']].concat(rows), [9, 42, 6, 34])
          : 'No keyword matched. Describe the product itself ("cotton shirts", "software for billing") rather than the brand idea.',
        '',
        sub('Cost reality'),
        ' Each class is a separate application with its own government fee, so ' + Math.max(1, picks.length) + ' classes means ' + Math.max(1, picks.length) + ' filings.',
        ' In India the official fee is about Rs 4,500 per class for an individual or startup and Rs 9,000 for a company, plus agent fees.',
        ' A retail shop usually needs its own product class plus class 35 for the store service.',
        '',
        sub('Filing checklist'),
        '  Search the class before filing: a similar mark in the same class is the usual objection.',
        '  Describe goods narrowly matching your current catalogue; broad claims invite objections and are harder to defend.',
        '  Use the official Nice headings from the WIPO database when you draft the specification.',
        '  Class 35 is not a catch-all: it covers advertising, business management and retail services, nothing else.',
        'Class suggestions are a starting point; a trademark attorney confirms the final specification.'
      ].join('\n');
    }
  });

  /* ================= OCCULT CALCULATORS ================= */
  const NUM_MEAN = {
    1: 'initiative, independence, leading by example',
    2: 'partnership, diplomacy, sensitivity to others',
    3: 'expression, creativity, communication',
    4: 'structure, discipline, patient building',
    5: 'change, freedom, curiosity through experience',
    6: 'care, responsibility, home and service',
    7: 'analysis, introspection, specialist knowledge',
    8: 'authority, material mastery, big stakes',
    9: 'completion, compassion, letting go',
    11: 'master number: intuition and inspiration that others feel',
    22: 'master number: the builder who turns vision into structures',
    33: 'master number: teaching and healing through responsibility'
  };
  const reduceNum = (n) => {
    let x = Math.abs(Math.round(n));
    while (x > 9 && x !== 11 && x !== 22 && x !== 33) {
      x = String(x).split('').reduce((s, d) => s + (+d), 0);
    }
    return x;
  };
  const PYTH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const pythVal = (ch) => {
    const i = PYTH.indexOf(String(ch).toUpperCase());
    return i < 0 ? 0 : (i % 9) + 1;
  };
  const VOWELS = 'AEIOU';
  const ELEM_PAIR = (a, b) => {
    const k = [a, b].sort().join('-');
    const map = {
      'Fire-Fire': 7, 'Earth-Fire': 4, 'Air-Fire': 9, 'Fire-Water': 3,
      'Earth-Earth': 7, 'Air-Earth': 4, 'Earth-Water': 9,
      'Air-Air': 7, 'Air-Water': 4, 'Water-Water': 7
    };
    return map[k] || 5;
  };
  const ELEM_PROSE = {
    'Fire-Fire': 'Two fires share momentum, so plans move fast and arguments burn out quickly. Give each other the lead in different areas.',
    'Earth-Fire': 'Fire wants to start, earth wants to finish. The friction is pace rather than direction - agree deadlines in advance.',
    'Air-Fire': 'Air feeds fire: ideas become action and conversation rarely stalls. Watch for a shared blind spot about practical details.',
    'Fire-Water': 'Water cools fire and can feel like rain on enthusiasm. Say plainly when you need excitement and when you need calm.',
    'Earth-Earth': 'Two earths build steadily and trust slowly. The risk is routine, not conflict - introduce change on purpose.',
    'Air-Earth': 'Air brings ideas, earth asks for evidence. Both are useful; decide in advance which one owns the final call.',
    'Earth-Water': 'Earth gives water a container and water gives earth feeling. A naturally supportive pairing, as long as nobody drowns the other.',
    'Air-Air': 'Endless conversation and shared curiosity. Feelings can stay in the abstract - name them out loud.',
    'Air-Water': 'Air analyses what water feels. Kindness matters here more than being right.',
    'Water-Water': 'Deep empathy and an unspoken language. Both can absorb the other\'s mood, so keep separate outlets.'
  };
  const ASPECTS = [
    { d: 0, name: 'conjunction', score: 7, txt: 'same sign energy: merged, intense, hard to see each other objectively' },
    { d: 1, name: 'semi-sextile', score: 5, txt: 'adjacent signs: different pace, small adjustments needed' },
    { d: 2, name: 'sextile', score: 9, txt: '60 degrees: easy cooperation when either of you makes the first move' },
    { d: 3, name: 'square', score: 4, txt: '90 degrees: friction that forces growth if handled without blame' },
    { d: 4, name: 'trine', score: 10, txt: '120 degrees: natural flow, the path of least resistance' },
    { d: 5, name: 'quincunx', score: 5, txt: '150 degrees: no common ground by default, needs deliberate translation' },
    { d: 6, name: 'opposition', score: 6, txt: '180 degrees: mirrors that attract and test each other' }
  ];

  add({
    id: 'advanced-zodiac-compatibility-analyzer',
    name: 'Advanced Zodiac Compatibility Analyzer',
    group: 'Occult Calculators',
    desc: 'Score two sun signs on element, aspect and modality, with the reasoning behind the number and practical advice.',
    fields: [
      { k: 's1', l: 'First sign', t: 'select', v: 'Leo', o: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'], opts: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] },
      { k: 's2', l: 'Second sign', t: 'select', v: 'Sagittarius', o: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'], opts: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] }
    ],
    run(v) {
      const i1 = findSignIdx(v.s1), i2 = findSignIdx(v.s2);
      const a = SIGNS[i1 < 0 ? 4 : i1], b = SIGNS[i2 < 0 ? 8 : i2];
      const diff = Math.abs(SIGNS.indexOf(a) - SIGNS.indexOf(b));
      const d = Math.min(diff, 12 - diff);
      const asp = ASPECTS[d];
      const elemScore = ELEM_PAIR(a.el, b.el);
      const modScore = a.mod === b.mod ? 6 : 8;
      const polarScore = ((SIGNS.indexOf(a) % 2) === (SIGNS.indexOf(b) % 2)) ? 6 : 8;
      const total = Math.round(elemScore * 4 + asp.score * 4 + modScore * 1.5 + polarScore * 1.5);
      const score = clamp(total, 5, 100);
      const band = score >= 80 ? 'HIGHLY COMPATIBLE' : score >= 65 ? 'GOOD MATCH' : score >= 50 ? 'WORKABLE, NEEDS EFFORT' : score >= 35 ? 'CHALLENGING' : 'VERY DIFFERENT PACES';
      const pairKey = [a.el, b.el].sort().join('-');
      const same = SIGNS.indexOf(a) === SIGNS.indexOf(b);
      return [
        head('Zodiac compatibility'),
        kv('Pair', a.n + ' (' + a.el + ', ' + a.mod + ') with ' + b.n + ' (' + b.el + ', ' + b.mod + ')'),
        kv('Angular distance', (d * 30) + ' degrees  ->  ' + asp.name),
        kv('Score', score + ' / 100   ' + band),
        bar(score / 100, 24),
        '',
        sub('Score breakdown'),
        kv('Element match (' + a.el + ' + ' + b.el + ')', elemScore + '/10  x4  =  ' + (elemScore * 4) + ' points'),
        kv('Aspect (' + asp.name + ')', asp.score + '/10  x4  =  ' + (asp.score * 4) + ' points'),
        kv('Modality (' + a.mod + ' + ' + b.mod + ')', modScore + '/10  x1.5  =  ' + nf(modScore * 1.5, 1) + ' points'),
        kv('Polarity', ((SIGNS.indexOf(a) % 2) === (SIGNS.indexOf(b) % 2) ? 'both ' + (SIGNS.indexOf(a) % 2 === 0 ? 'yang' : 'yin') : 'yin and yang balance') + '  =  ' + nf(polarScore * 1.5, 1) + ' points'),
        '',
        sub('Element dynamic'),
        same ? 'Same sign: ' + a.el + ' doubles, which magnifies both strengths and blind spots.' : ELEM_PROSE[pairKey] || 'Mixed elements need translation, not compromise.',
        '',
        sub('Aspect reading'),
        asp.txt + '.',
        '',
        sub('Rulers'),
        kv(a.n, a.ruler),
        kv(b.n, b.ruler),
        '',
        sub('Where the work is'),
        score >= 65 ? '  The easy parts are real; the risk is coasting and never discussing the difficult topics.'
          : '  Plan for disagreement about pace and priorities rather than about affection.',
        '  ' + a.mod + ' energy and ' + b.mod + ' energy handle change differently - say which one you are using today.',
        '  Sun-sign compatibility describes style, not outcome: Moon, Venus and Mars placements change this picture entirely.'
      ].join('\n');
    }
  });

  add({
    id: 'angel-number-calculator',
    name: 'Angel Number Calculator',
    group: 'Occult Calculators',
    desc: 'Break a repeated number into its digits, root number and pattern, then read each layer as a message.',
    fields: [
      { k: 'num', l: 'Number you keep seeing', t: 'text', v: '1111' },
      { k: 'dob', l: 'Your birth date (for the personal year)', t: 'text', v: '1994-08-17' }
    ],
    run(v) {
      const rawStr = String(v.num || '').replace(/[^0-9]/g, '');
      if (!rawStr.length) return 'Type the number you keep noticing, for example 1111 or 222.';
      if (rawStr.length > 12) return 'Use up to 12 digits - a longer string is not a repeating signal, it is a phone number.';
      const digits = rawStr.split('').map(Number);
      const sum = digits.reduce((s, x) => s + x, 0);
      const root = reduceNum(sum);
      const freq = {};
      digits.forEach((x) => { freq[x] = (freq[x] || 0) + 1; });
      const keys = Object.keys(freq).sort((x, y) => freq[y] - freq[x]);
      const domDigit = keys.length ? +keys[0] : 0;
      const isRepeat = rawStr.length >= 2 && rawStr.split('').every((c) => c === rawStr[0]);
      const isSequential = rawStr.split('').every((c, i, arr) => i === 0 || (+c) === (+arr[i - 1]) + 1);
      const isPalindrome = rawStr === rawStr.split('').reverse().join('');
      const MEAN = {
        111: 'a fresh start: your thoughts are lining up with what you are about to begin',
        222: 'patience and partnership: trust the pace you are already keeping',
        333: 'expression and help: say the thing you have been rehearsing',
        444: 'foundations: the boring, structural work is the point right now',
        555: 'change arriving: keep the essentials and let the rest move',
        666: 'rebalance: give attention back to home, body and the people you owe time to',
        777: 'study and reflection: the answer needs depth, not speed',
        888: 'harvest and money: align effort with what actually pays',
        999: 'a cycle closing: finish, thank it, and clear the space',
        1111: 'a threshold: hold the thought steady because the gate is open now',
        2222: 'steady building with a partner: stop racing the timeline',
        1212: 'hold the vision and keep the feet on the ground',
        1221: 'a mirror asking you to look at what you keep repeating',
        1234: 'step by step: the order matters more than the speed',
        1010: 'reset the frame: start again from the intention, not the plan'
      };
      const dob = parseDate(v.dob);
      const pyLine = (() => {
        if (!dob) return 'birth date not read, so no personal year';
        const y = new Date().getUTCFullYear();
        const m = new Date(dob).getUTCMonth() + 1, dd = new Date(dob).getUTCDate();
        const py = reduceNum(reduceNum(m) + reduceNum(dd) + reduceNum(y));
        const pyText = { 1: 'a starting year', 2: 'a patience year', 3: 'a visibility year', 4: 'a groundwork year', 5: 'a movement year', 6: 'a responsibility year', 7: 'a study year', 8: 'a results year', 9: 'a closing year', 11: 'an intuition year', 22: 'a building year', 33: 'a teaching year' };
        return 'personal year ' + py + ', ' + (pyText[py] || 'a transitional year');
      })();
      return [
        head('Angel number reading'),
        kv('Number', rawStr),
        kv('Digits', String(digits.length)),
        kv('Digit sum', String(sum)),
        kv('Reduced root', String(root)),
        kv('Root meaning', NUM_MEAN[root] || 'a blend of the digits above'),
        kv('Dominant digit', String(domDigit) + '  appears ' + freq[domDigit] + ' of ' + digits.length + ' times'),
        '',
        sub('Patterns'),
        '  Repeated single digit: ' + (isRepeat ? 'yes, a clear repetition signal' : 'no'),
        '  Consecutive run:      ' + (isSequential ? 'yes, a progression signal' : 'no'),
        '  Palindrome:          ' + (isPalindrome ? 'yes, a mirror signal' : 'no'),
        '  Doubled pair:        ' + (rawStr.length === 4 && rawStr.slice(0, 2) === rawStr.slice(2) ? 'yes' : 'no'),
        '',
        sub('Digit frequency'),
        keys.map((k) => '  ' + k + '  ' + bar(freq[k] / digits.length, 14)).join('\n'),
        '',
        sub('Message for this number'),
        '  ' + (MEAN[rawStr] || MEAN[String(domDigit) + String(domDigit) + String(domDigit)] || 'Pay attention to where you were and what you were thinking when you noticed it - the context is the message.'),
        '',
        sub('Timing layer'),
        '  ' + pyLine,
        '',
        'Reading numbers is a reflective practice, not a prediction: the value is in the question it makes you ask.',
        'Write down the next three times you see this number, note what you were doing, and look for the common thread.'
      ].join('\n');
    }
  });

  add({
    id: 'astrological-modality-balance-calculator',
    name: 'Astrological Modality Balance Calculator',
    group: 'Occult Calculators',
    desc: 'Count the modality and element of each placement in a chart and show which quadrants are overloaded or empty.',
    fields: [
      { k: 'pl', l: 'Placements: planet, sign (one per line)', t: 'textarea', v: 'Sun, Leo\nMoon, Cancer\nMercury, Virgo\nVenus, Leo\nMars, Gemini\nJupiter, Sagittarius\nSaturn, Pisces\nUranus, Capricorn\nNeptune, Capricorn\nPluto, Scorpio' }
    ],
    run(v) {
      const rows = linesList(v.pl).map((l) => l.trim()).filter(Boolean);
      if (!rows.length) return 'Add one placement per line, for example: Sun, Leo';
      const mods = { Cardinal: 0, Fixed: 0, Mutable: 0 };
      const els = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
      const bad = [];
      let counted = 0;
      rows.forEach((line) => {
        const parts = line.split(/[,;:|\t]+/).map((x) => x.trim()).filter(Boolean);
        const signRaw = parts.length > 1 ? parts[1] : parts[0];
        const idx = findSignIdx(signRaw);
        if (idx < 0) { bad.push(line); return; }
        mods[SIGNS[idx].mod] += 1;
        els[SIGNS[idx].el] += 1;
        counted++;
      });
      if (!counted) return 'None of the sign names could be read. Use full names such as Leo, Scorpio, Capricorn.';
      const total = counted;
      const dom = Object.keys(mods).sort((a, b) => mods[b] - mods[a])[0];
      const modVals = Object.keys(mods).map((k) => mods[k]);
      const modTie = Math.max(...modVals) === Math.min(...modVals);
      const least = Object.keys(mods).sort((a, b) => mods[a] - mods[b])[0];
      const domEl = Object.keys(els).sort((a, b) => els[b] - els[a])[0];
      const leastEl = Object.keys(els).sort((a, b) => els[a] - els[b])[0];
      const evenness = 1 - (Math.max(...Object.values(mods)) - Math.min(...Object.values(mods))) / Math.max(1, total);
      const MOD_TXT = {
        Cardinal: 'Cardinal dominance: you start things. Risk is a trail of unfinished starts.',
        Fixed: 'Fixed dominance: you finish things. Risk is holding on past the point of usefulness.',
        Mutable: 'Mutable dominance: you adapt fast. Risk is changing course before results land.'
      };
      return [
        head('Modality balance'),
        kv('Placements read', String(total)),
        bad.length ? kv('Lines not understood', bad.join(' | ')) : kv('Lines not understood', 'none'),
        '',
        sub('Modality'),
        Object.keys(mods).map((k) => '  ' + padR(k, 10) + bar(mods[k] / total, 22) + '  ' + mods[k] + '/' + total).join('\n'),
        '',
        sub('Element'),
        Object.keys(els).map((k) => '  ' + padR(k, 10) + bar(els[k] / total, 22) + '  ' + els[k] + '/' + total).join('\n'),
        '',
        sub('Reading'),
        '  ' + (MOD_TXT[dom] || ''),
        '  Strongest element: ' + domEl + ' (' + els[domEl] + ' placements).',
        '  Weakest element: ' + leastEl + ' (' + els[leastEl] + ') - this is the area that needs conscious effort.',
        modTie ? '  All three modalities carry the same weight - no thin spot here.' : '  Thinnest modality: ' + least + ' (' + mods[least] + ') - the skill least available to you under pressure.',
        kv('Modality evenness', pc(evenness) + '  ' + (evenness > 0.7 ? '(well distributed)' : '(lopsided)')),
        '',
        sub('What to do with it'),
        '  ' + (mods[dom] > total * 0.55 ? 'Balance the excess of ' + dom + ' energy by scheduling the opposite: ' + (dom === 'Cardinal' ? 'finish one project before opening the next.' : dom === 'Fixed' ? 'change one routine this month on purpose.' : 'commit to one path for a full quarter.') : 'The three modalities are reasonably mixed; use the strongest one deliberately rather than by habit.'),
        '  ' + (els[leastEl] === 0 ? 'No ' + leastEl + ' placement at all: borrow that quality from people around you instead of forcing it.' : 'Lean on ' + leastEl + ' contacts for what your chart under-supplies.'),
        '',
        'This counts placements as given; it does not calculate a chart from a birth time.'
      ].join('\n');
    }
  });

  add({
    id: 'biorhythm-calculator',
    name: 'Biorhythm Calculator',
    group: 'Occult Calculators',
    desc: 'Plot the 23, 28 and 33 day cycles from a birth date, with percentages, critical days and upcoming peaks.',
    fields: [
      { k: 'birth', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' },
      { k: 'target', l: 'Date to check', t: 'text', v: '2027-01-02' },
      { k: 'days', l: 'Days to show', t: 'number', v: '10' }
    ],
    run(v) {
      const b = parseDate(v.birth);
      const t = parseDate(v.target);
      if (!b) return 'Enter the birth date as YYYY-MM-DD, for example 1994-08-17.';
      if (!t) return 'Enter the date to check as YYYY-MM-DD, for example 2027-01-02.';
      const days = clamp(Math.round(num(v.days, 10)), 5, 30);
      const delta = Math.floor((t - b) / DAY);
      if (delta < 0) return 'The check date is before the birth date - swap the two dates.';
      const CY = [['Physical', 23], ['Emotional', 28], ['Intellectual', 33]];
      const val = (d, p) => Math.sin(2 * Math.PI * d / p);
      const rows = [];
      for (let i = 0; i < days; i++) {
        const dd = delta + i;
        const pt = new Date(t + i * DAY);
        const vals = CY.map((c) => val(dd, c[1]));
        const dayNo = dd % 33;
        const mark = (x) => (Math.abs(x) < 0.06 ? 'critical' : x > 0 ? 'high' : 'low');
        const p100 = (x) => (Math.abs(x) < 0.005 ? 0 : x * 100);
        rows.push([
          ' ' + ymd(pt.getTime()).slice(5),
          padL(nf(p100(vals[0]), 0), 4),
          padL(nf(p100(vals[1]), 0), 4),
          padL(nf(p100(vals[2]), 0), 4),
          [mark(vals[0]), mark(vals[1]), mark(vals[2])].filter((x) => x === 'critical').length ? 'critical' : ''
        ]);
      }
      const now = CY.map((c) => val(delta, c[1]));
      const nextPeak = (p) => {
        for (let i = 1; i <= 40; i++) if (Math.abs(val(delta + i, p) - 1) < 0.02) return i;
        return Math.round(p / 4);
      };
      const nextZero = (p) => {
        for (let i = 1; i <= 40; i++) if (Math.abs(val(delta + i, p)) < 0.03) return i;
        return Math.round(p / 2);
      };
      return [
        head('Biorhythm reading'),
        kv('Birth date', ymd(b)),
        kv('Check date', ymd(t)),
        kv('Days lived', nf(delta, 0) + ' days  (' + nf(delta / 365.25, 1) + ' years)'),
        kv('Cycle position', 'physical day ' + (delta % 23 + 1) + '/23, emotional ' + (delta % 28 + 1) + '/28, intellectual ' + (delta % 33 + 1) + '/33'),
        '',
        sub('Today'),
        CY.map((c, i) => '  ' + padR(c[0], 13) + bar((now[i] + 1) / 2, 22) + '  ' + padL(nf(now[i] * 100, 1), 6) + '%  ' + c[1] + '-day cycle').join('\n'),
        '',
        sub('Upcoming turns'),
        CY.map((c, i) => '  ' + padR(c[0], 13) + 'peak in ' + padL(nextPeak(c[1]), 2) + ' days, next zero crossing in ' + padL(nextZero(c[1]), 2) + ' days').join('\n'),
        '',
        sub('Next ' + days + ' days'),
        tbl([['date', 'phys', 'emot', 'intel', 'flag']].concat(rows), [8, 5, 5, 5, 9]),
        '',
        'Critical days are the zero crossings, where a cycle flips sign: plan routine work, not first attempts.',
        'Biorhythms have no peer-reviewed support; treat the numbers as a journaling prompt, not a forecast.'
      ].join('\n');
    }
  });

  add({
    id: 'birthstone-zodiac-flower-finder',
    name: 'Birthstone and Zodiac Flower Finder',
    group: 'Occult Calculators',
    desc: 'Look up the modern and traditional birthstones with hardness and care notes, plus the flower linked to a zodiac sign.',
    fields: [
      { k: 'month', l: 'Birth month', t: 'select', v: 'August', o: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], opts: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] },
      { k: 'sign', l: 'Zodiac sign', t: 'select', v: 'Leo', o: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'], opts: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] }
    ],
    run(v) {
      const STONES = {
        January: ['garnet', 'garnet', '#7b1f2b', '6.5-7.5', 'constancy and safe travel', 'Rose quartz for a softer pink alternative'],
        February: ['amethyst', 'amethyst', '#6b4fa0', '7', 'clarity and calm', 'Purple sapphire for a harder stone'],
        March: ['aquamarine', 'bloodstone', '#3fa9c9', '7.5-8', 'calm seas and clear speech', 'Blue topaz is the budget look-alike'],
        April: ['diamond', 'rock crystal', '#d9e6f2', '10', 'invincibility and clarity', 'White sapphire or moissanite at lower cost'],
        May: ['emerald', 'emerald', '#0f7b4f', '7.5-8', 'rebirth and foresight', 'Tsavorite garnet is the cheaper green'],
        June: ['pearl, moonstone, alexandrite', 'pearl', '#f2ece4', '2.5-8.5', 'purity and intuition', 'Cultured pearl is the classic, alexandrite the rare one'],
        July: ['ruby', 'onyx', '#a3122a', '9', 'passion and vitality', 'Red spinel matches the colour at a lower price'],
        August: ['peridot, spinel', 'sardonyx', '#8db600', '6.5-8', 'strength and healing', 'Green tourmaline for a deeper green'],
        September: ['sapphire', 'sapphire', '#10357a', '9', 'wisdom and loyalty', 'Blue spinel has the look without the price'],
        October: ['opal, tourmaline', 'opal', '#e6d5f2', '5.5-7.5', 'creativity and hope', 'Lab-grown opal is stable and affordable'],
        November: ['topaz, citrine', 'topaz', '#e8a33d', '7-8', 'abundance and warmth', 'Amber is a soft, light alternative'],
        December: ['turquoise, tanzanite, zircon', 'turquoise', '#3fb0a8', '5-7.5', 'luck and protection', 'Blue zircon is the sparkly option']
      };
      const FLOWER = {
        Aries: ['honeysuckle', 'devotion and generous spirit'],
        Taurus: ['rose', 'steadfast love and comfort'],
        Gemini: ['lily of the valley', 'return of happiness and quick wit'],
        Cancer: ['delphinium', 'open heart and protectiveness'],
        Leo: ['sunflower', 'warmth, pride and loyalty'],
        Virgo: ['aster', 'patience and quiet devotion'],
        Libra: ['cosmos', 'balance and gentle beauty'],
        Scorpio: ['chrysanthemum', 'truth and endurance'],
        Sagittarius: ['carnation', 'fascination and independence'],
        Capricorn: ['ivy', 'fidelity and steady growth'],
        Aquarius: ['orchid', 'rare beauty and originality'],
        Pisces: ['daffodil', 'renewal and empathy']
      };
      const month = String(v.month || 'January');
      const sign = String(v.sign || 'Aries');
      const st = STONES[month] || STONES.January;
      const fl = FLOWER[sign] || FLOWER.Aries;
      const si = findSignIdx(sign);
      const sg = SIGNS[si < 0 ? 0 : si];
      const hard = parseFloat(String(st[3]).split('-')[0]) || 6;
      const care = hard >= 9 ? 'Hard enough for daily wear in any setting; still avoid hard knocks on the corners.'
        : hard >= 7 ? 'Fine for rings with a protective setting; take it off for gym and garden work.'
          : hard >= 5.5 ? 'Softer stone: wear in earrings or pendants more than rings, and store separately.'
            : 'Delicate stone: keep away from perfume, heat and ultrasonic cleaners.';
      return [
        head('Birthstone and flower'),
        kv('Birth month', month),
        kv('Modern birthstone', st[0]),
        kv('Traditional stone', st[1]),
        kv('Colour', st[2]),
        kv('Mohs hardness', st[3]),
        kv('Traditional meaning', st[4]),
        kv('Budget alternative', st[5]),
        '',
        sub('Care'),
        '  ' + care,
        '  Ultrasonic cleaners are safe above Mohs 7 unless the stone has fractures or is opal, pearl or turquoise.',
        '',
        sub('Zodiac flower'),
        kv('Sign', sg.n + '  (' + sg.el + ', ruled by ' + sg.ruler + ')'),
        kv('Flower', fl[0]),
        kv('Flower meaning', fl[1]),
        '',
        sub('Gift pairing'),
        '  ' + st[0].split(',')[0] + ' set with ' + fl[0] + ' gives a gift that is both seasonal and personal.',
        '  Vase life: ' + (fl[0] === 'orchid' ? '2-3 weeks in water, mist the roots' : fl[0] === 'rose' ? '5-7 days with a fresh cut every other day' : '4-7 days with cool water changes'),
        '',
        'Birthstones differ by tradition - the modern list is the Jewellers of America set, the traditional one is older and often biblical.'
      ].join('\n');
    }
  });

  add({
    id: 'celtic-tree-zodiac-calculator',
    name: 'Celtic Tree Zodiac Calculator',
    group: 'Occult Calculators',
    desc: 'Find the Celtic tree sign for a date, with its ogham letter, traits and the neighbouring signs either side.',
    fields: [
      { k: 'date', l: 'Date (YYYY-MM-DD)', t: 'text', v: '1990-05-15' }
    ],
    run(v) {
      const ms = parseDate(v.date);
      if (!ms) return 'Enter a date as YYYY-MM-DD, for example 1990-05-15.';
      const TREES = [
        { n: 'Birch', s: [12, 24], e: [1, 20], ogham: 'Beith', m: 'beginnings and purification', t: 'driven, resilient, quick to start again' },
        { n: 'Rowan', s: [1, 21], e: [2, 17], ogham: 'Luis', m: 'protection and vision', t: 'quietly principled, imaginative, private' },
        { n: 'Ash', s: [2, 18], e: [3, 17], ogham: 'Nuin', m: 'connection and perspective', t: 'curious, philosophical, easily bored by small talk' },
        { n: 'Alder', s: [3, 18], e: [4, 14], ogham: 'Fearn', m: 'endurance and guidance', t: 'steady under pressure, protective of others' },
        { n: 'Willow', s: [4, 15], e: [5, 12], ogham: 'Saille', m: 'intuition and cycles', t: 'perceptive, adaptable, moody in private' },
        { n: 'Hawthorn', s: [5, 13], e: [6, 9], ogham: 'Huath', m: 'patience and guardedness', t: 'cautious, loyal, slow to trust and slow to leave' },
        { n: 'Oak', s: [6, 10], e: [7, 7], ogham: 'Duir', m: 'strength and authority', t: 'reliable, ambitious, protective of a wide circle' },
        { n: 'Holly', s: [7, 8], e: [8, 4], ogham: 'Tinne', m: 'courage and craft', t: 'competitive, skilled, generous with the right people' },
        { n: 'Hazel', s: [8, 5], e: [9, 1], ogham: 'Coll', m: 'knowledge and poetry', t: 'analytical, articulate, collects expertise' },
        { n: 'Vine', s: [9, 2], e: [9, 29], ogham: 'Muin', m: 'release and harvest', t: 'sociable, discerning, sees patterns in people' },
        { n: 'Ivy', s: [9, 30], e: [10, 27], ogham: 'Gort', m: 'perseverance and binding', t: 'tenacious, charming, hard to dislodge' },
        { n: 'Reed', s: [10, 28], e: [11, 24], ogham: 'Ngetal', m: 'truth and secrets', t: 'direct, investigative, keeps confidences' },
        { n: 'Elder', s: [11, 25], e: [12, 23], ogham: 'Ruis', m: 'endings and wisdom', t: 'independent, blunt, comfortable with cycles' }
      ];
      const d = new Date(ms);
      const md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
      const key = (x) => x[0] * 100 + x[1];
      let found = null, idxFound = -1;
      TREES.forEach((t, i) => {
        const s = key(t.s), e = key(t.e);
        const inside = s <= e ? (md >= s && md <= e) : (md >= s || md <= e);
        if (inside) { found = t; idxFound = i; }
      });
      if (!found) return 'That date fell outside every Celtic tree period - check the day and month.';
      const prev = TREES[(idxFound + TREES.length - 1) % TREES.length];
      const next = TREES[(idxFound + 1) % TREES.length];
      const MONm = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const label = (t) => t.s[1] + ' ' + MONm[t.s[0] - 1] + ' - ' + t.e[1] + ' ' + MONm[t.e[0] - 1];
      return [
        head('Celtic tree sign'),
        kv('Date', ymd(ms)),
        kv('Tree sign', found.n),
        kv('Period', label(found)),
        kv('Ogham letter', found.ogham),
        kv('Tree theme', found.m),
        kv('Temperament', found.t),
        '',
        sub('Neighbours'),
        kv('Previous sign', prev.n + '  (' + label(prev) + ')'),
        kv('Next sign', next.n + '  (' + label(next) + ')'),
        '',
        sub('All thirteen signs'),
        TREES.map((t, i) => (i === idxFound ? ' > ' : '   ') + padR(t.n, 10) + padR(label(t), 22) + t.m).join('\n'),
        '',
        sub('Compatibility by tradition'),
        '  Oak, Holly and Ash are the steady pairings; Willow and Hazel ask for more emotional translation.',
        '  Birch and Elder begin and end the wheel, so they often mirror each other in habit rather than temperament.',
        '',
        'The tree calendar is a modern reconstruction of ogham lore, not a recorded ancient system - enjoy it as folklore.'
      ].join('\n');
    }
  });

  add({
    id: 'chinese-gender-predictor',
    name: 'Chinese Gender Predictor',
    group: 'Occult Calculators',
    desc: 'Apply the traditional lunar-age chart, see which months predict which, and read the honest accuracy caveats.',
    fields: [
      { k: 'age', l: "Mother's lunar age at conception", t: 'number', v: '28' },
      { k: 'month', l: 'Lunar month of conception (1-12)', t: 'number', v: '5' },
      { k: 'year', l: 'Conception year (Gregorian)', t: 'number', v: '2026' }
    ],
    run(v) {
      const age = clamp(Math.round(num(v.age, 27)), 14, 50);
      const month = clamp(Math.round(num(v.month, 5)), 1, 12);
      const year = clamp(Math.round(num(v.year, 2026)), 1950, 2100);
      if (age < 14 || age > 50) return "Enter the mother's lunar age between 14 and 50.";
      const result = (age % 2 === month % 2) ? 'girl' : 'boy';
      const ages = [age - 1, age, age + 1].filter((a) => a >= 16 && a <= 45);
      const rows = ages.map((a) => [' ' + a].concat(Array.from({ length: 12 }, (x, i) => (a % 2 === (i + 1) % 2 ? 'G' : 'B'))));
      const widths = [6].concat(Array.from({ length: 12 }, () => 3));
      return [
        head('Chinese gender chart'),
        kv('Lunar age at conception', String(age)),
        kv('Lunar conception month', String(month)),
        kv('Conception year', String(year)),
        kv('Parity rule applied', (age % 2 === 0 ? 'even' : 'odd') + ' age with ' + (month % 2 === 0 ? 'even' : 'odd') + ' month'),
        '',
        sub('Prediction'),
        '    ' + (result === 'boy' ? 'BOY' : 'GIRL'),
        '',
        sub('Nearby ages (B = boy, G = girl by month 1-12)'),
        '     age  ' + Array.from({ length: 12 }, (x, i) => padL(String(i + 1), 3)).join(''),
        tbl(rows, widths),
        '',
        sub('How to convert your dates'),
        '  Lunar age = Gregorian age at conception + 1 (Chinese reckoning adds the gestation year).',
        '  Lunar month: Chinese New Year usually falls between 21 Jan and 20 Feb, so a January conception may still be in the previous lunar year.',
        '  If the conception date is near a new moon, both months are worth checking.',
        '',
        sub('Accuracy, honestly'),
        '  The chart has been tested repeatedly against birth records and lands at roughly 50%, which is the same as guessing.',
        '  A coin flip gives 50% too - no decision about a pregnancy should rest on this table.',
        '  It is a fun piece of folklore; the only reliable sex determination is a medical scan or a blood test.'
      ].join('\n');
    }
  });

  add({
    id: 'destiny-number-calculator',
    name: 'Destiny Number Calculator',
    group: 'Occult Calculators',
    desc: 'Reduce a full name to its destiny number, with per-name letter sums, master numbers and the hidden passion digit.',
    fields: [
      { k: 'name', l: 'Full name at birth', t: 'text', v: 'Ananya Sharma' }
    ],
    run(v) {
      const raw = String(v.name || '').trim();
      const clean = raw.replace(/[^A-Za-z\s]/g, '');
      if (!clean.trim()) return 'Type the full name as written at birth, including middle names.';
      const words = clean.split(/\s+/).filter(Boolean);
      if (!words.length) return 'The name needs at least one letter.';
      const rows = words.map((wd) => {
        const letters = wd.toUpperCase().split('');
        const vals = letters.map((c) => pythVal(c));
        const sum = vals.reduce((s, x) => s + x, 0);
        return { word: wd, letters: letters.join(' '), vals: vals.join(' '), sum: sum, red: reduceNum(sum) };
      });
      const total = rows.reduce((s, r) => s + r.sum, 0);
      const destiny = reduceNum(total);
      const freq = {};
      rows.forEach((r) => r.vals.split(' ').forEach((x) => { if (x) freq[x] = (freq[x] || 0) + 1; }));
      const passion = Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0] || '1';
      return [
        head('Destiny number'),
        kv('Name used', raw),
        kv('Letters counted', String(rows.reduce((s, r) => s + r.word.length, 0))),
        kv('Raw total', String(total)),
        kv('Destiny number', String(destiny) + (destiny > 9 ? '  (master number kept unreduced)' : '')),
        kv('Meaning', NUM_MEAN[destiny] || 'a blend of the digits above'),
        '',
        sub('Letter by letter'),
        rows.map((r) => '  ' + padR(r.word.toUpperCase(), 12) + padR(r.letters, 26) + 'sum ' + padL(r.sum, 3) + '  ->  ' + r.red).join('\n'),
        '',
        sub('Reduction chain'),
        '  ' + total + '  ->  ' + String(total).split('').join(' + ') + '  ->  ' + reduceNum(total),
        '',
        sub('Hidden passion'),
        kv('Most frequent value', String(passion) + '  appears ' + freq[passion] + ' times'),
        kv('Meaning', NUM_MEAN[+passion] || 'a blend of qualities'),
        '',
        sub('Reading'),
        '  Destiny describes the shape of the work you are drawn to, not the job title.',
        '  ' + (destiny === 1 || destiny === 8 ? 'Leadership and visible ownership suit this number; taking orders indefinitely does not.' : destiny === 2 || destiny === 6 ? 'Partnership, care work and mediation suit this number more than solo performance.' : destiny === 3 || destiny === 5 ? 'Communication, variety and movement matter more than security for this number.' : destiny === 4 || destiny === 7 ? 'Craft, depth and structure matter more than speed for this number.' : 'Contribution, teaching and finishing what others abandon run through this number.'),
        '  Use the name you were given at birth for the traditional reading; a married or stage name is a separate overlay.'
      ].join('\n');
    }
  });

  /* ---------- shared motion helpers for the planet and moon pages ---------- */
  const lonOf = (which, jd) => which === 'moon' ? moonLon(jd) : planetLon(which, jd).lon;
  const speedOf = (which, ms) => norm180(lonOf(which, jdOf(ms + DAY * 0.5)) - lonOf(which, jdOf(ms - DAY * 0.5)));
  const ingress = (which, ms, dir, maxDays, step) => {
    const startLon = lonOf(which, jdOf(ms));
    const startSign = Math.floor(startLon / 30);
    let prev = startLon;
    for (let t = step; t <= maxDays; t += step) {
      const probe = ms + dir * t * DAY;
      const lon = lonOf(which, jdOf(probe));
      if (Math.floor(lon / 30) !== startSign) {
        let a = ms + dir * (t - step) * DAY, b = probe;
        for (let i = 0; i < 28; i++) {
          const mid = (a + b) / 2;
          if (Math.floor(lonOf(which, jdOf(mid)) / 30) === startSign) a = mid; else b = mid;
        }
        return (a + b) / 2;
      }
      prev = lon;
    }
    return null;
  };
  const planetCard = (which, title, ms, note) => {
    const lon = lonOf(which, jdOf(ms));
    const idx = signIdx(lon);
    const deg = lon - idx * 30;
    const spd = speedOf(which, ms);
    const retro = spd < 0;
    const inD = ingress(which, ms, -1, which === 'moon' ? 6 : 200, which === 'moon' ? 0.02 : 0.3);
    const outD = ingress(which, ms, 1, which === 'moon' ? 6 : 240, which === 'moon' ? 0.02 : 0.3);
    const lines = [
      head(title),
      kv('Date checked', ymdhm(ms) + ' UTC'),
      kv('Position', signPos(lon) + '  (longitude ' + nf(lon, 2) + ' degrees)'),
      kv('Sign', SIGNS[idx].n + ' - ' + SIGNS[idx].el + ', ' + SIGNS[idx].mod + ', ruled by ' + SIGNS[idx].ruler),
      kv('Degree inside the sign', nf(deg, 2) + ' degrees  (decan ' + (Math.floor(deg / 10) + 1) + ')'),
      kv('Motion', (retro ? 'retrograde' : 'direct') + ' at ' + nf(spd, 3) + ' degrees per day'),
      kv('Entered this sign', inD ? ymdhm(inD) + ' UTC' : 'before the search window'),
      kv('Leaves this sign', outD ? ymdhm(outD) + ' UTC' : 'after the search window'),
      inD && outD ? kv('Time in this sign', nf((outD - inD) / DAY, 2) + ' days') : kv('Time in this sign', 'not resolved')
    ];
    if (note) { lines.push(''); lines.push(sub(note.head)); note.body.forEach((b) => lines.push('  ' + b)); }
    return lines;
  };

  add({
    id: 'expression-number-calculator',
    name: 'Expression Number Calculator',
    group: 'Occult Calculators',
    desc: 'Split a name into vowels and consonants to get the expression, soul urge and personality numbers together.',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', v: 'Ananya Sharma' }
    ],
    run(v) {
      const raw = String(v.name || '').trim();
      const clean = raw.replace(/[^A-Za-z\s]/g, '').toUpperCase();
      if (!clean.trim()) return 'Type a name to calculate the expression number.';
      const letters = clean.replace(/\s+/g, '').split('');
      if (!letters.length) return 'The name needs at least one letter.';
      const vS = letters.filter((c) => VOWELS.indexOf(c) >= 0);
      const cS = letters.filter((c) => VOWELS.indexOf(c) < 0);
      const sumOf = (arr) => arr.reduce((s, c) => s + pythVal(c), 0);
      const total = sumOf(letters), vSum = sumOf(vS), cSum = sumOf(cS);
      const expression = reduceNum(total), soul = reduceNum(vSum), personality = reduceNum(cSum);
      const pairs = letters.map((c) => c + pythVal(c));
      const perWord = clean.split(/\s+/).filter(Boolean).map((w) => {
        const vals = w.split('').map((c) => pythVal(c));
        return '  ' + padR(w, 12) + padR(vals.join(' '), 30) + 'sum ' + padL(vals.reduce((s, x) => s + x, 0), 3);
      });
      return [
        head('Expression number'),
        kv('Name', raw),
        kv('Letters', String(letters.length) + '  (' + vS.length + ' vowels, ' + cS.length + ' consonants)'),
        kv('Expression number', String(expression)),
        kv('Meaning', NUM_MEAN[expression] || 'a blend of the digits'),
        '',
        sub('The three name numbers'),
        kv('Expression (all letters)', String(expression) + '   raw ' + total),
        kv('Soul urge (vowels)', String(soul) + '   raw ' + vSum),
        kv('Personality (consonants)', String(personality) + '   raw ' + cSum),
        kv('Check', 'soul ' + soul + ' + personality ' + personality + ' = ' + (soul + personality) + ', which reduces to ' + reduceNum(soul + personality) + (reduceNum(soul + personality) === expression ? '  - consistent with the expression number' : '  - differs, as master numbers often do')),
        '',
        sub('Word by word'),
        perWord.join('\n'),
        '',
        sub('Letter values used'),
        '  A J S = 1,  B K T = 2,  C L U = 3,  D M V = 4,  E N W = 5',
        '  F O X = 6,  G P Y = 7,  H Q Z = 8,  I R = 9',
        '',
        sub('Reading'),
        '  Expression is how your abilities show up in the world; the soul urge is what you privately want.',
        '  ' + (soul === personality ? 'Soul and personality agree here, so what you want and how you come across line up.' : 'Soul ' + soul + ' and personality ' + personality + ' pull in different directions: people may read you as more ' + (personality === 1 || personality === 8 ? 'forceful' : personality === 2 || personality === 6 ? 'gentle' : 'reserved') + ' than you feel.'),
        '  ' + (vS.length + cS.length ? 'Vowel count ' + vS.length + ' of ' + letters.length + ' - a name with few vowels often reads as more guarded.' : '')
      ].join('\n');
    }
  });

  add({
    id: 'life-path-number-calculator',
    name: 'Life Path Number Calculator',
    group: 'Occult Calculators',
    desc: 'Calculate the life path number by three standard methods, with the birthday number, cycles and personal year.',
    fields: [
      { k: 'dob', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' }
    ],
    run(v) {
      const ms = parseDate(v.dob);
      if (!ms) return 'Enter the birth date as YYYY-MM-DD, for example 1994-08-17.';
      const d = new Date(ms);
      const dd = d.getUTCDate(), mm = d.getUTCMonth() + 1, yy = d.getUTCFullYear();
      const digitSum = (n) => String(Math.abs(n)).split('').reduce((s, c) => s + (+c), 0);
      const methodA = reduceNum(dd + mm + yy);
      const methodB = reduceNum(reduceNum(dd) + reduceNum(mm) + reduceNum(yy));
      let rawSum = digitSum(dd) + digitSum(mm) + digitSum(yy);
      const methodC = reduceNum(rawSum);
      const birthday = reduceNum(dd);
      const nowYear = new Date().getUTCFullYear();
      const personalYear = reduceNum(reduceNum(dd) + reduceNum(mm) + reduceNum(nowYear));
      const mods = [['Full sum of all digits', methodA, 'the common online method'], ['Reduce each part first', methodB, 'keeps master numbers in day or month'], ['Sum, then reduce step by step', methodC, 'strict digit-by-digit reduction']];
      const agree = methodA === methodB && methodB === methodC;
      const periods = [
        ['First cycle (formative)', reduceNum(mm), 'birth to about 28'],
        ['Second cycle (productive)', reduceNum(dd), 'about 28 to 56'],
        ['Third cycle (harvest)', reduceNum(yy), 'about 56 onward']
      ];
      return [
        head('Life path number'),
        kv('Birth date', String(dd).padStart(2, '0') + '-' + String(mm).padStart(2, '0') + '-' + yy),
        kv('Life path (primary)', String(methodB) + (methodB > 9 ? '  master number' : '')),
        kv('Meaning', NUM_MEAN[methodB] || 'a blend of the digits'),
        '',
        sub('Three methods'),
        tbl([['Method', 'Result', 'Note']].concat(mods.map((m) => [' ' + m[0], ' ' + m[1], m[2]])), [30, 8, 34]),
        '',
        agree ? 'All three methods agree on ' + methodA + '.' : 'The methods disagree (' + methodA + ', ' + methodB + ', ' + methodC + '). Read the reduced-each-part result ' + methodB + ' and note that master numbers are the usual cause.',
        '',
        sub('Supporting numbers'),
        kv('Birthday number', String(birthday) + '  (' + (NUM_MEAN[birthday] || 'a blend') + ')'),
        kv('Personal year ' + nowYear, String(personalYear) + '  (a ' + (personalYear === 1 ? 'starting' : personalYear === 2 ? 'patient' : personalYear === 3 ? 'visible' : personalYear === 4 ? 'grounded' : personalYear === 5 ? 'mobile' : personalYear === 6 ? 'responsible' : personalYear === 7 ? 'inward' : personalYear === 8 ? 'results' : 'closing') + ' year)'),
        '',
        sub('Life cycles'),
        tbl([['Cycle', 'Number', 'Years']].concat(periods.map((p) => [' ' + p[0], ' ' + p[1], p[2]])), [26, 8, 20]),
        '',
        'Life path describes the lesson, not the job: two people with the same number can live it very differently.',
        'Add the numbers on your own date and check that the reduction stops at 11, 22 or 33 - those are kept unreduced.'
      ].join('\n');
    }
  });

  add({
    id: 'mars-sign-calculator',
    name: 'Mars Sign Calculator',
    group: 'Occult Calculators',
    desc: 'Compute the zodiac sign of Mars for a date and time from its orbital position, with ingress times and retrograde state.',
    fields: [
      { k: 'date', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' },
      { k: 'time', l: 'Birth time (HH:MM, 24h)', t: 'text', v: '14:30' },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: '5.5' }
    ],
    run(v) {
      const base = parseDate(v.date + ' ' + (v.time || '00:00'));
      if (!base) return 'Enter the date as YYYY-MM-DD and the time as HH:MM.';
      const tz = clamp(num(v.tz, 0), -12, 14);
      const ms = base - tz * 3600000;
      const p = planetCard('mars', 'Mars sign', ms, {
        head: 'Mars in ' + signName(lonOf('mars', jdOf(ms))),
        body: [
          'Rules desire, anger, drive and how you pursue what you want.',
          'In ' + SIGNS[signIdx(lonOf('mars', jdOf(ms)))].el + ' signs Mars acts through ' + (SIGNS[signIdx(lonOf('mars', jdOf(ms)))].el === 'Fire' ? 'direct action and heat' : SIGNS[signIdx(lonOf('mars', jdOf(ms)))].el === 'Earth' ? 'steady, practical effort' : SIGNS[signIdx(lonOf('mars', jdOf(ms)))].el === 'Air' ? 'argument, strategy and words' : 'emotion, instinct and indirect moves') + '.',
          'Time zone handling: ' + nf(tz, 1) + ' h offset applied, so the moment above is UTC.'
        ]
      });
      p.push('');
      p.push('Accuracy: computed from low-precision orbital elements, usually within 0.2 degrees - a few hours near a sign boundary.');
      p.push('On the ingress day itself the exact birth time decides the sign; check the times above against your time of birth.');
      return p.join('\n');
    }
  });

  add({
    id: 'mercury-retrograde-calendar',
    name: 'Mercury Retrograde Calendar',
    group: 'Occult Calculators',
    desc: 'Find the retrograde windows in a year with computed stations, retraced degrees, shadow periods and dates to avoid.',
    fields: [
      { k: 'year', l: 'Year to scan', t: 'number', v: '2027' }
    ],
    run(v) {
      const year = clamp(Math.round(num(v.year, 2027)), 1900, 2100);
      const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
      const spd = (ms) => norm180(planetLon('mercury', jdOf(ms + DAY * 0.5)).lon - planetLon('mercury', jdOf(ms - DAY * 0.5)).lon);
      const stations = [];
      let prevMs = start + DAY, prevS = spd(prevMs);
      for (let ms = start + DAY * 1.5; ms < end; ms += DAY * 0.5) {
        const s1 = spd(ms);
        if ((prevS > 0 && s1 <= 0) || (prevS < 0 && s1 >= 0)) {
          let a = prevMs, b = ms;
          for (let i = 0; i < 22; i++) {
            const mid = (a + b) / 2;
            if ((prevS > 0) === (spd(mid) > 0)) a = mid; else b = mid;
          }
          stations.push({ ms: (a + b) / 2, retro: prevS > 0 });
        }
        prevMs = ms; prevS = s1;
      }
      const pairs = [];
      for (let i = 0; i < stations.length - 1; i++) {
        if (stations[i].retro && !stations[i + 1].retro) {
          const a = stations[i], b = stations[i + 1];
          const lonA = planetLon('mercury', jdOf(a.ms)).lon;
          const lonB = planetLon('mercury', jdOf(b.ms)).lon;
          let back = norm360(lonA - lonB);
          if (back > 180) back = 360 - back;
          const shadowStart = (() => {
            let last = null;
            for (let ms = a.ms - DAY * 0.25; ms > a.ms - DAY * 45; ms -= DAY * 0.25) {
              const d0 = norm180(planetLon('mercury', jdOf(ms)).lon - lonB);
              const d1 = norm180(planetLon('mercury', jdOf(ms + DAY * 0.25)).lon - lonB);
              if (d0 < 0 && d1 >= 0) { last = ms; break; }
            }
            return last;
          })();
          const shadowEnd = (() => {
            for (let ms = b.ms + DAY * 0.25; ms < b.ms + DAY * 45; ms += DAY * 0.25) {
              const d0 = norm180(planetLon('mercury', jdOf(ms)).lon - lonA);
              const d1 = norm180(planetLon('mercury', jdOf(ms + DAY * 0.25)).lon - lonA);
              if (d0 < 0 && d1 >= 0) return ms;
            }
            return null;
          })();
          pairs.push({ a: a.ms, b: b.ms, signA: signIdx(lonA), signB: signIdx(lonB), back: back, sh1: shadowStart, sh2: shadowEnd });
        }
      }
      if (!pairs.length) return 'No Mercury retrograde period was found in ' + year + ' with this model. Try another year.';
      const now = Date.now();
      const next = pairs.find((p) => p.b > now) || null;
      const rows = pairs.map((p) => {
        const days = (p.b - p.a) / DAY;
        const signs = p.signA === p.signB ? SIGNS[p.signA].n : SIGNS[p.signA].n + ' to ' + SIGNS[p.signB].n;
        return [' ' + ymd(p.a), ' ' + ymd(p.b), padL(nf(days, 1), 5), ' ' + signs, padL(nf(p.back, 1), 6)];
      });
      return [
        head('Mercury retrograde ' + year),
        kv('Windows found', String(pairs.length)),
        kv('Total retrograde days', nf(pairs.reduce((s, p) => s + (p.b - p.a) / DAY, 0), 1) + ' of 365'),
        kv('Share of the year', pc(pairs.reduce((s, p) => s + (p.b - p.a) / DAY, 0) / 365)),
        next ? kv('Next window from today', ymdhm(next.a) + ' to ' + ymdhm(next.b) + ' UTC') : kv('Next window from today', 'none left in ' + year),
        '',
        sub('Windows (UTC)'),
        tbl([['Station retrograde', 'Station direct', 'Days', 'Sign(s)', 'Retraced']].concat(rows), [18, 18, 6, 20, 9]),
        '',
        sub('Shadow periods'),
        pairs.map((p) => '  ' + (p.sh1 ? ymd(p.sh1) : 'n/a') + ' -> ' + ymd(p.a) + ' pre-shadow,  ' + ymd(p.b) + ' -> ' + (p.sh2 ? ymd(p.sh2) : 'n/a') + ' post-shadow').join('\n'),
        '',
        sub('What the numbers mean'),
        '  A station is the moment Mercury appears to stop; the window between the two stations is the retrograde itself.',
        '  Retraced degrees is how far Mercury travels backwards - a bigger number means a longer, more disruptive loop.',
        '  Shadow periods are the same degrees covered while direct; paperwork signed in them still gets revised.',
        '',
        sub('Practical advice'),
        '  Contracts, migrations and hardware purchases made inside a window are statistically the ones that get renegotiated.',
        '  Backups, ticket numbers and written confirmations help far more than date superstition.',
        '  Mercury retrograde is a scheduling risk, not a reason to cancel a launch you have already prepared for.',
        '',
        'Times come from a low-precision orbital model: expect a few hours of drift at each station, so treat the printed day as accurate and the hour as approximate.'
      ].join('\n');
    }
  });

  /* ---------- lunar phase engine (Meeus ch. 49) ---------- */
  const moonPhaseJde = (kIn, isNew) => {
    const k = isNew ? kIn : kIn + 0.5;
    const T = k / 1236.85;
    let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.000000150 * Math.pow(T, 3) + 0.00000000073 * Math.pow(T, 4);
    const E = 1 - 0.002516 * T - 0.0000074 * T * T;
    const M = 2.5534 + 29.10535670 * k - 0.0000014 * T * T - 0.00000011 * Math.pow(T, 3);
    const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * Math.pow(T, 3) - 0.000000058 * Math.pow(T, 4);
    const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * Math.pow(T, 3) + 0.000000011 * Math.pow(T, 4);
    const Om = 124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * Math.pow(T, 3);
    const c = isNew
      ? -0.40720 * sind(Mp) + 0.17241 * E * sind(M) + 0.01608 * sind(2 * Mp) + 0.01039 * sind(2 * F)
        + 0.00739 * E * sind(Mp - M) - 0.00514 * E * sind(Mp + M) + 0.00208 * E * E * sind(2 * M)
        - 0.00111 * sind(Mp - 2 * F) - 0.00057 * sind(Mp + 2 * F) + 0.00056 * E * sind(2 * Mp + M)
        - 0.00042 * sind(3 * Mp) + 0.00042 * E * sind(M + 2 * F) + 0.00038 * E * sind(M - 2 * F)
        - 0.00024 * E * sind(2 * Mp - M) - 0.00017 * sind(Om) - 0.00007 * sind(Mp + 2 * M)
        + 0.00004 * sind(2 * Mp - 2 * F) + 0.00004 * sind(3 * M) + 0.00003 * sind(Mp + M - 2 * F)
        + 0.00003 * sind(2 * Mp + 2 * F) - 0.00003 * sind(Mp + M + 2 * F) + 0.00003 * sind(Mp - M + 2 * F)
        - 0.00002 * sind(Mp - M - 2 * F) - 0.00002 * sind(3 * Mp + M) + 0.00002 * sind(4 * Mp)
      : -0.40614 * sind(Mp) + 0.17302 * E * sind(M) + 0.01614 * sind(2 * Mp) + 0.01043 * sind(2 * F)
        + 0.00734 * E * sind(Mp - M) - 0.00515 * E * sind(Mp + M) + 0.00209 * E * E * sind(2 * M)
        - 0.00111 * sind(Mp - 2 * F) - 0.00057 * sind(Mp + 2 * F) + 0.00056 * E * sind(2 * Mp + M)
        - 0.00042 * sind(3 * Mp) + 0.00042 * E * sind(M + 2 * F) + 0.00038 * E * sind(M - 2 * F)
        - 0.00024 * E * sind(2 * Mp - M) - 0.00017 * sind(Om) - 0.00007 * sind(Mp + 2 * M)
        + 0.00004 * sind(2 * Mp - 2 * F) + 0.00004 * sind(3 * M) + 0.00003 * sind(Mp + M - 2 * F)
        + 0.00003 * sind(2 * Mp + 2 * F) - 0.00003 * sind(Mp + M + 2 * F) + 0.00003 * sind(Mp - M + 2 * F)
        - 0.00002 * sind(Mp - M - 2 * F) - 0.00002 * sind(3 * Mp + M) + 0.00002 * sind(4 * Mp);
    const A1 = 299.77 + 0.107408 * k - 0.009173 * T * T;
    const planet = 0.000325 * sind(A1) + 0.000165 * sind(251.88 + 0.016321 * k) + 0.000164 * sind(251.83 + 26.651886 * k)
      + 0.000126 * sind(349.42 + 36.412478 * k) + 0.000110 * sind(84.66 + 18.206239 * k)
      + 0.000062 * sind(141.74 + 53.303771 * k) + 0.000060 * sind(207.14 + 2.453732 * k)
      + 0.000056 * sind(154.84 + 7.306860 * k) + 0.000047 * sind(34.52 + 27.261239 * k)
      + 0.000042 * sind(207.19 + 0.121824 * k) + 0.000040 * sind(291.34 + 1.844379 * k)
      + 0.000037 * sind(161.72 + 24.198154 * k) + 0.000035 * sind(239.56 + 25.513099 * k)
      + 0.000023 * sind(331.55 + 3.592518 * k);
    return jde + c + planet;
  };
  const NAK = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
  const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  add({
    id: 'mercury-sign-calculator',
    name: 'Mercury Sign Calculator',
    group: 'Occult Calculators',
    desc: 'Find the sign Mercury occupied at a birth date and time, with ingress times and its retrograde or direct state.',
    fields: [
      { k: 'date', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' },
      { k: 'time', l: 'Birth time (HH:MM, 24h)', t: 'text', v: '14:30' },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: '5.5' }
    ],
    run(v) {
      const base = parseDate(v.date + ' ' + (v.time || '00:00'));
      if (!base) return 'Enter the date as YYYY-MM-DD and the time as HH:MM.';
      const tz = clamp(num(v.tz, 0), -12, 14);
      const ms = base - tz * 3600000;
      const lon = lonOf('mercury', jdOf(ms));
      const sg = SIGNS[signIdx(lon)];
      const p = planetCard('mercury', 'Mercury sign', ms, {
        head: 'Mercury in ' + sg.n,
        body: [
          'Rules thinking style, speech, learning and short journeys.',
          'In ' + sg.el + ' it reasons through ' + (sg.el === 'Fire' ? 'quick leaps and conviction' : sg.el === 'Earth' ? 'evidence and practical detail' : sg.el === 'Air' ? 'concepts, comparison and conversation' : 'impression, memory and feeling') + '.',
          'Mercury never strays more than 28 degrees from the Sun, so it is always in the sign next to, or the same as, your Sun sign.'
        ]
      });
      p.push('');
      p.push('Time zone: ' + nf(tz, 1) + ' hours subtracted from the birth time to reach UTC.');
      p.push('Accuracy: usually within 0.2 degrees; if the birth date is within a day of an ingress above, the birth time decides.');
      return p.join('\n');
    }
  });

  add({
    id: 'moon-sign-calculator',
    name: 'Moon Sign Calculator',
    group: 'Occult Calculators',
    desc: 'Compute the Moon sign and degree for a moment, with the exact ingress window, nakshatra and phase illumination.',
    fields: [
      { k: 'date', l: 'Date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' },
      { k: 'time', l: 'Time (HH:MM, 24h)', t: 'text', v: '14:30' },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: '5.5' }
    ],
    run(v) {
      const base = parseDate(v.date + ' ' + (v.time || '00:00'));
      if (!base) return 'Enter the date as YYYY-MM-DD and the time as HH:MM.';
      const tz = clamp(num(v.tz, 0), -12, 14);
      const ms = base - tz * 3600000;
      const lon = moonLon(jdOf(ms));
      const idx = signIdx(lon);
      const deg = lon - idx * 30;
      const nak = Math.floor(lon / (360 / 27)) % 27;
      const spd = norm180(moonLon(jdOf(ms + 3600000)) - moonLon(jdOf(ms - 3600000))) * 12;
      const inMs = ingress('moon', ms, -1, 4, 0.02);
      const outMs = ingress('moon', ms, 1, 4, 0.02);
      const illum = moonIllum(jdOf(ms));
      const waxing = norm360(moonLon(jdOf(ms)) - sunLon(jdOf(ms))) < 180;
      return [
        head('Moon sign'),
        kv('Moment (UTC)', ymdhm(ms)),
        kv('Moon position', signPos(lon) + '   longitude ' + nf(lon, 2) + ' degrees'),
        kv('Sign', SIGNS[idx].n + '  (' + SIGNS[idx].el + ', ' + SIGNS[idx].mod + ')'),
        kv('Degree in sign', nf(deg, 2) + ' of 30'),
        kv('Nakshatra', NAK[nak] + '  (pada ' + (Math.floor((lon % (360 / 27)) / (360 / 108)) + 1) + ')'),
        kv('Entered sign', inMs ? ymdhm(inMs) + ' UTC' : 'not resolved'),
        kv('Leaves sign', outMs ? ymdhm(outMs) + ' UTC' : 'not resolved'),
        inMs && outMs ? kv('Time in sign', nf((outMs - inMs) / 3600000, 1) + ' hours') : kv('Time in sign', 'not resolved'),
        kv('Moon speed', nf(spd, 2) + ' degrees per day'),
        kv('Phase', (waxing ? 'waxing' : 'waning') + ', ' + pc(illum, 0) + ' illuminated'),
        '',
        sub('Reading'),
        '  The Moon describes emotional habit and what makes you feel safe, not the outer personality.',
        '  ' + SIGNS[idx].n + ' Moon: ' + ({
          Fire: 'feelings arrive fast and are expressed openly; comfort comes from momentum and recognition.',
          Earth: 'feelings are steady and practical; comfort comes from routine, touch and tangible security.',
          Air: 'feelings are processed by talking them through; comfort comes from company and conversation.',
          Water: 'feelings are deep and absorptive; comfort comes from privacy and being understood without explanation.'
        }[SIGNS[idx].el]),
        '',
        'Accuracy: the lunar series is good to about 0.01 degrees, so the sign is reliable except within minutes of an ingress.'
      ].join('\n');
    }
  });

  add({
    id: 'moon-sign-compatibility-calculator',
    name: 'Moon Sign Compatibility Calculator',
    group: 'Occult Calculators',
    desc: 'Compare two Moon signs for emotional compatibility, with an element score and the habits that clash.',
    fields: [
      { k: 'a', l: 'First Moon sign', t: 'select', v: 'Cancer', o: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'], opts: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] },
      { k: 'b', l: 'Second Moon sign', t: 'select', v: 'Scorpio', o: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'], opts: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'] }
    ],
    run(v) {
      const ia = findSignIdx(v.a), ib = findSignIdx(v.b);
      const A = SIGNS[ia < 0 ? 3 : ia], B = SIGNS[ib < 0 ? 7 : ib];
      const diff = Math.abs(SIGNS.indexOf(A) - SIGNS.indexOf(B));
      const d = Math.min(diff, 12 - diff);
      const el = ELEM_PAIR(A.el, B.el);
      const aspect = ASPECTS[d];
      const score = clamp(Math.round(el * 6 + aspect.score * 4), 5, 100);
      const COMFORT = {
        'Fire-Fire': 'Both need action to feel settled; sitting still together feels like distance.',
        'Earth-Fire': 'One wants a plan, the other wants a spark - agree who leads on which day.',
        'Air-Fire': 'Talking is the comfort mechanism for both, which makes repair conversations easy.',
        'Fire-Water': 'One processes out loud, the other needs quiet first. Give the quiet, then talk.',
        'Earth-Earth': 'Comfort is routine and reliability; the risk is a home that never changes.',
        'Air-Earth': 'One needs to discuss feelings, the other needs to fix something. Both are care.',
        'Earth-Water': 'Practical care and emotional care complement each other almost automatically.',
        'Air-Air': 'Feelings get verbal before they get felt; name the emotion, not just the analysis.',
        'Air-Water': 'Logic can sound like dismissal to the water Moon - lead with reassurance.',
        'Water-Water': 'Deep attunement and shared moods; keep separate friends so the mood has an exit.'
      };
      return [
        head('Moon sign compatibility'),
        kv('Pair', A.n + ' Moon with ' + B.n + ' Moon'),
        kv('Emotional score', score + ' / 100'),
        bar(score / 100, 24),
        kv('Element mix', A.el + ' + ' + B.el + '  ->  ' + el + '/10'),
        kv('Aspect', (d * 30) + ' degrees, ' + aspect.name),
        '',
        sub('How the two Moons behave'),
        '  ' + A.n + ': ' + ({ Fire: 'reacts instantly, forgives quickly', Earth: 'needs certainty before relaxing', Air: 'talks to process, dislikes heaviness', Water: 'absorbs the room and remembers' }[A.el]),
        '  ' + B.n + ': ' + ({ Fire: 'reacts instantly, forgives quickly', Earth: 'needs certainty before relaxing', Air: 'talks to process, dislikes heaviness', Water: 'absorbs the room and remembers' }[B.el]),
        '',
        sub('Comfort dynamic'),
        '  ' + (COMFORT[[A.el, B.el].sort().join('-')] || 'Different comfort habits need naming out loud.'),
        '',
        sub('Repair plan'),
        '  ' + (score >= 65 ? 'Reassurance lands easily here; use it early rather than waiting for a crisis.' : 'Assume good intent and slow the conversation down by half; the mismatch is pace, not affection.'),
        '  Ask what "being looked after" means to each of you and write the answer down.',
        '  Moon signs describe emotional defaults; a chart also needs the Moon house and aspects to be specific.'
      ].join('\n');
    }
  });

  add({
    id: 'new-full-moon-calendar',
    name: 'New Moon & Full Moon Calendar',
    group: 'Occult Calculators',
    desc: 'List every new and full moon in a year with computed UTC times, lunar sign and the lunation length.',
    fields: [
      { k: 'year', l: 'Year', t: 'number', v: '2027' },
      { k: 'tz', l: 'Your UTC offset (hours)', t: 'number', v: '5.5' }
    ],
    run(v) {
      const year = clamp(Math.round(num(v.year, 2027)), 1900, 2100);
      const tz = clamp(num(v.tz, 0), -12, 14);
      const kStart = Math.round((year - 2000) * 12.3685) - 2;
      const events = [];
      for (let k = kStart; k < kStart + 16; k++) {
        [true, false].forEach((isNew) => {
          const jd = moonPhaseJde(k, isNew);
          const ms = msOf(jd);
          if (ms < Date.UTC(year, 0, 1) || ms >= Date.UTC(year + 1, 0, 1)) return;
          const sl = sunLon(jd);
          const lon = isNew ? sl : norm360(sl + 180);
          events.push({ ms: ms, jd: jd, isNew: isNew, sign: signName(lon), deg: lon - signIdx(lon) * 30 });
        });
      }
      events.sort((a, b) => a.ms - b.ms);
      if (!events.length) return 'No lunations resolved for ' + year + '. Try a different year.';
      const rows = events.map((e) => {
        const local = e.ms + tz * 3600000;
        return [
          ' ' + (e.isNew ? 'New ' : 'Full'),
          ' ' + ymd(local) + ' ' + hm(local),
          ' ' + DOW[new Date(local).getUTCDay()].slice(0, 3),
          '  ' + e.sign + ' ' + nf(e.deg, 1) + '\u00b0'
        ];
      });
      const lunations = events.filter((e) => e.isNew);
      const gaps = [];
      for (let i = 1; i < lunations.length; i++) gaps.push((lunations[i].ms - lunations[i - 1].ms) / DAY);
      const avgGap = gaps.length ? gaps.reduce((s, x) => s + x, 0) / gaps.length : 29.53;
      return [
        head('Lunar calendar ' + year),
        kv('New moons', String(events.filter((e) => e.isNew).length)),
        kv('Full moons', String(events.filter((e) => !e.isNew).length)),
        kv('Average lunation', nf(avgGap, 2) + ' days'),
        kv('Shortest / longest', gaps.length ? nf(Math.min(...gaps), 2) + ' / ' + nf(Math.max(...gaps), 2) + ' days' : 'not enough data'),
        kv('Times shown in', 'UTC' + (tz ? ' + ' + nf(tz, 1) + ' h offset' : '')),
        '',
        sub('Date and time (local), day, sign'),
        tbl([['Phase', 'Date', 'Day', 'Sign']].concat(rows), [6, 18, 6, 14]),
        '',
        sub('How to use this'),
        '  New moons are the usual start point for a 29-30 day intention cycle; full moons mark the visibility check.',
        '  A lunation shorter than 29.3 days means the Moon is near perigee; longer than 29.8 days means apogee.',
        '  Keep a habit anchored to each new moon rather than a calendar date - the drift is about ' + nf((avgGap - 29) * 12, 1) + ' days per year.',
        '',
        'Phase times are computed from the Meeus lunar phase series, typically within a couple of minutes of an ephemeris.'
      ].join('\n');
    }
  });

  /* ---------- shared name/number helpers ---------- */
  const nameNumbers = (rawName) => {
    const clean = String(rawName || '').replace(/[^A-Za-z\s]/g, '').toUpperCase();
    const words = clean.split(/\s+/).filter(Boolean);
    const letters = clean.replace(/\s+/g, '').split('');
    const sumOf = (arr) => arr.reduce((s, c) => s + pythVal(c), 0);
    const vS = letters.filter((c) => VOWELS.indexOf(c) >= 0);
    const cS = letters.filter((c) => VOWELS.indexOf(c) < 0);
    return {
      words: words, letters: letters, vowels: vS, consonants: cS,
      total: sumOf(letters), vSum: sumOf(vS), cSum: sumOf(cS),
      expression: reduceNum(sumOf(letters)),
      soul: reduceNum(sumOf(vS)),
      personality: reduceNum(sumOf(cS))
    };
  };
  const dateParts = (ms) => {
    const d = new Date(ms);
    return { d: d.getUTCDate(), m: d.getUTCMonth() + 1, y: d.getUTCFullYear() };
  };
  const STEMS = [['Jia', 'Yang Wood'], ['Yi', 'Yin Wood'], ['Bing', 'Yang Fire'], ['Ding', 'Yin Fire'], ['Wu', 'Yang Earth'], ['Ji', 'Yin Earth'], ['Geng', 'Yang Metal'], ['Xin', 'Yin Metal'], ['Ren', 'Yang Water'], ['Gui', 'Yin Water']];
  const BRANCHES = [
    ['Rat', 'quick-witted, resourceful, alert to opportunity'],
    ['Ox', 'patient, dependable, quietly stubborn'],
    ['Tiger', 'bold, competitive, protective'],
    ['Rabbit', 'gentle, diplomatic, avoids conflict'],
    ['Dragon', 'charismatic, ambitious, proud'],
    ['Snake', 'private, perceptive, strategic'],
    ['Horse', 'energetic, independent, restless'],
    ['Goat', 'sensitive, artistic, needs calm'],
    ['Monkey', 'inventive, playful, adaptable'],
    ['Rooster', 'precise, hard-working, outspoken'],
    ['Dog', 'loyal, honest, protective of the group'],
    ['Pig', 'generous, easy-going, fond of comfort']
  ];
  const cnyOf = (year) => {
    const base = Math.round((year - 2000) * 12.3685);
    for (let k = base - 2; k <= base + 2; k++) {
      const jd = moonPhaseJde(k, true);
      const ms = msOf(jd) + 8 * 3600000;
      const d = new Date(ms);
      const mo = d.getUTCMonth() + 1, day = d.getUTCDate();
      if ((mo === 1 && day >= 21) || (mo === 2 && day <= 20)) return ms - 8 * 3600000;
    }
    return null;
  };

  add({
    id: 'numerology-calculator',
    name: 'Numerology Calculator',
    group: 'Occult Calculators',
    desc: 'Build the full core chart from a name and birth date: life path, destiny, soul urge, personality, maturity and personal year.',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', v: 'Ananya Sharma' },
      { k: 'dob', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' }
    ],
    run(v) {
      const nm = nameNumbers(v.name);
      if (!nm.letters.length) return 'Type the full name to build a numerology chart.';
      const ms = parseDate(v.dob);
      if (!ms) return 'Enter the birth date as YYYY-MM-DD, for example 1994-08-17.';
      const dp = dateParts(ms);
      const lifePath = reduceNum(dp.d + dp.m + dp.y);
      const birthday = reduceNum(dp.d);
      const maturity = reduceNum(lifePath + nm.expression);
      const nowYear = new Date().getUTCFullYear();
      const personalYear = reduceNum(dp.d + dp.m + nowYear);
      const core = [['Life path', lifePath], ['Destiny / expression', nm.expression], ['Soul urge', nm.soul], ['Personality', nm.personality], ['Birthday', birthday], ['Maturity', maturity], ['Personal year ' + nowYear, personalYear]];
      const freq = {};
      nm.letters.forEach((c) => { const x = pythVal(c); freq[x] = (freq[x] || 0) + 1; });
      const passion = Object.keys(freq).sort((a, b) => freq[b] - freq[a])[0] || '1';
      const missing = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].filter((n) => !freq[n]);
      return [
        head('Numerology chart'),
        kv('Name', String(v.name).trim()),
        kv('Birth date', String(dp.d).padStart(2, '0') + '-' + String(dp.m).padStart(2, '0') + '-' + dp.y),
        kv('Letters / vowels', nm.letters.length + ' / ' + nm.vowels.length),
        '',
        sub('Core numbers'),
        core.map((c) => '  ' + padR(c[0], 24) + padL(String(c[1]), 4) + '   ' + (NUM_MEAN[c[1]] || '')).join('\n'),
        '',
        sub('Chart at a glance'),
        core.slice(0, 6).map((c) => '  ' + padR(c[0], 22) + bar(c[1] / 33, 18)).join('\n'),
        '',
        sub('Supporting detail'),
        kv('Raw name total', String(nm.total)),
        kv('Vowel total / consonant total', nm.vSum + ' / ' + nm.cSum),
        kv('Hidden passion', passion + '  (' + freq[passion] + ' letters of that value)'),
        kv('Missing values', missing.length ? missing.join(', ') : 'none - every value 1-9 appears'),
        kv('Name in words', String(nm.words.length) + ' word(s)'),
        '',
        sub('Reading order'),
        '  Life path is the lesson; destiny is the skill set; soul urge is the private want; personality is the mask.',
        '  Maturity arrives as a blend: ' + maturity + ' - ' + (NUM_MEAN[maturity] || 'a blend'),
        '  Letters missing from the name (' + (missing.length ? missing.join(', ') : 'none') + ') are read as lessons that need conscious effort.',
        '',
        'Numerology has no predictive power; use it as a structured way to talk about temperament and priorities.'
      ].join('\n');
    }
  });

  add({
    id: 'personality-number-calculator',
    name: 'Personality Number Calculator',
    group: 'Occult Calculators',
    desc: 'Add up the consonants of a name to get the personality number, with the consonant table and the outer impression it suggests.',
    fields: [
      { k: 'name', l: 'Name as commonly used', t: 'text', v: 'Ananya Sharma' }
    ],
    run(v) {
      const nm = nameNumbers(v.name);
      if (!nm.consonants.length) return 'A name with consonants is needed - vowels alone cannot give a personality number.';
      const rows = nm.words.map((w) => {
        const cons = w.split('').filter((c) => VOWELS.indexOf(c) < 0);
        return '  ' + padR(w, 12) + padR(cons.join(' ') || '-', 16) + 'sum ' + padL(cons.reduce((s, c) => s + pythVal(c), 0), 3);
      });
      const pn = nm.personality;
      const IMPRESSION = {
        1: 'self-contained and decisive; people assume you will take charge',
        2: 'approachable and tactful; people bring you their disputes',
        3: 'expressive and sociable; people expect you to lighten the room',
        4: 'solid and organised; people hand you the practical work',
        5: 'restless and interesting; people expect change around you',
        6: 'warm and responsible; people treat you as the dependable one',
        7: 'reserved and thoughtful; people assume you know more than you say',
        8: 'capable and serious; people expect you to handle money and power',
        9: 'open and idealistic; people expect generosity from you',
        11: 'intense and perceptive; people feel seen around you',
        22: 'capable on a large scale; people assume you can build things',
        33: 'nurturing and instructive; people bring you their problems'
      };
      return [
        head('Personality number'),
        kv('Name used', String(v.name).trim()),
        kv('Consonants', String(nm.consonants.length) + ' of ' + nm.letters.length + ' letters'),
        kv('Personality number', String(pn) + (pn > 9 ? '  (master number)' : '')),
        kv('Outer impression', IMPRESSION[pn] || 'a blend of the digits above'),
        '',
        sub('Consonant by consonant'),
        rows.join('\n'),
        '',
        sub('How it is calculated'),
        '  Consonants use the same Pythagorean values as the full name: ' + nm.consonants.slice(0, 8).map((c) => c + '=' + pythVal(c)).join(', ') + (nm.consonants.length > 8 ? ' ...' : ''),
        '  ' + nm.cSum + ' reduces to ' + pn + ' (stop at 11, 22 or 33).',
        '',
        sub('Using it'),
        '  This is the first impression your name carries, not the whole character.',
        '  Compare it with the soul urge ' + nm.soul + ': a gap between ' + pn + ' and ' + nm.soul + ' is the usual source of "nobody really knows me" feelings.',
        'Nicknames change this number, which is why people shorten their name when they want a different first impression.'
      ].join('\n');
    }
  });

  add({
    id: 'soul-urge-number-calculator',
    name: 'Soul Urge Number Calculator',
    group: 'Occult Calculators',
    desc: 'Total the vowels of a name for the soul urge number, with vowel counts, karmic lessons and what the number wants.',
    fields: [
      { k: 'name', l: 'Full name', t: 'text', v: 'Ananya Sharma' }
    ],
    run(v) {
      const nm = nameNumbers(v.name);
      if (!nm.vowels.length) return 'No vowels were found in that name - add the name as written to see the vowel total.';
      const counts = {};
      nm.vowels.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
      const vowelsAll = ['A', 'E', 'I', 'O', 'U'];
      const missingV = vowelsAll.filter((x) => !counts[x]);
      const su = nm.soul;
      const WANT = {
        1: 'independence: to lead or at least not be managed',
        2: 'closeness: one person who truly chooses you',
        3: 'expression: to be seen, heard and enjoyed',
        4: 'order: a life that will not fall apart',
        5: 'freedom: room to change the plan',
        6: 'belonging: a home and people who rely on you',
        7: 'understanding: time alone with a deep question',
        8: 'agency: real influence over your own conditions',
        9: 'meaning: work that gives more than it takes',
        11: 'inspiration: to be moved and to move others',
        22: 'legacy: to build something that outlasts the effort',
        33: 'service: to teach and heal at scale'
      };
      return [
        head('Soul urge number'),
        kv('Name', String(v.name).trim()),
        kv('Vowels counted', String(nm.vowels.length) + ' of ' + nm.letters.length + ' letters'),
        kv('Vowel total', String(nm.vSum)),
        kv('Soul urge number', String(su) + (su > 9 ? '  (master number)' : '')),
        kv('What it wants', WANT[su] || 'a blend of the digits above'),
        '',
        sub('Vowel counts'),
        vowelsAll.map((x) => '  ' + x + '  ' + bar((counts[x] || 0) / Math.max(1, nm.vowels.length), 16) + '  ' + (counts[x] || 0)).join('\n'),
        '',
        sub('Karmic lessons'),
        missingV.length
          ? '  Vowels absent from the name: ' + missingV.join(', ') + '. Traditional reading ties a missing ' + missingV[0] + ' to a lesson that needs conscious practice.'
          : '  All five vowels appear, which is read as a name with few obvious gaps.',
        '',
        sub('Cross-check'),
        '  Personality ' + nm.personality + ' (consonants) is how others see you; soul urge ' + su + ' is what you privately want.',
        '  ' + (Math.abs(su - nm.personality) > 4 ? 'The gap here is wide, so people may consistently misread your motives.' : 'The two numbers sit close together, so what you want and how you come across broadly agree.'),
        '',
        'Y is counted as a consonant here. Traditional practitioners switch it to a vowel when it carries the only vowel sound in a syllable.'
      ].join('\n');
    }
  });

  add({
    id: 'venus-sign-calculator',
    name: 'Venus Sign Calculator',
    group: 'Occult Calculators',
    desc: 'Calculate which sign Venus occupied at a given date and time, with its ingress window and retrograde state.',
    fields: [
      { k: 'date', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' },
      { k: 'time', l: 'Birth time (HH:MM, 24h)', t: 'text', v: '14:30' },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: '5.5' }
    ],
    run(v) {
      const base = parseDate(v.date + ' ' + (v.time || '00:00'));
      if (!base) return 'Enter the date as YYYY-MM-DD and the time as HH:MM.';
      const tz = clamp(num(v.tz, 0), -12, 14);
      const ms = base - tz * 3600000;
      const lon = lonOf('venus', jdOf(ms));
      const sg = SIGNS[signIdx(lon)];
      const LOVE = {
        Fire: 'courts with enthusiasm and wants to be chased openly',
        Earth: 'shows love through reliability, gifts and physical presence',
        Air: 'flirts through conversation and needs mental company first',
        Water: 'loves deeply and remembers everything, including slights'
      };
      const p = planetCard('venus', 'Venus sign', ms, {
        head: 'Venus in ' + sg.n,
        body: [
          'Rules attraction, taste, money style and what feels beautiful.',
          'In ' + sg.el + ' signs Venus ' + LOVE[sg.el] + '.',
          'Venus retrogrades about every 18 months for roughly 40 days, which is when taste and relationship patterns get re-examined.'
        ]
      });
      p.push('');
      p.push('Time zone: ' + nf(tz, 1) + ' h offset removed to reach UTC ' + ymdhm(ms) + '.');
      p.push('Accuracy: usually within 0.2 degrees - if the date sits on an ingress above, the birth time decides the sign.');
      return p.join('\n');
    }
  });

  add({
    id: 'what-is-my-chinese-zodiac-sign',
    name: 'What is my Chinese Zodiac Sign?',
    group: 'Occult Calculators',
    desc: 'Find your Chinese zodiac animal and element from a birth date, using the actual new moon that starts the lunar year.',
    fields: [
      { k: 'date', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' }
    ],
    run(v) {
      const ms = parseDate(v.date);
      if (!ms) return 'Enter the birth date as YYYY-MM-DD, for example 1994-08-17.';
      const dp = dateParts(ms);
      const cnyThis = cnyOf(dp.y);
      const lunarYear = cnyThis && ms >= cnyThis ? dp.y : dp.y - 1;
      const cnyUsed = cnyOf(lunarYear);
      const cnyNext = cnyOf(lunarYear + 1);
      const stemIdx = ((lunarYear - 4) % 10 + 10) % 10;
      const branchIdx = ((lunarYear - 4) % 12 + 12) % 12;
      const animal = BRANCHES[branchIdx];
      const stem = STEMS[stemIdx];
      const el = stem[1].split(' ')[1];
      const yang = stem[1].indexOf('Yang') === 0;
      const FIXED = { Rat: 'Water', Ox: 'Earth', Tiger: 'Wood', Rabbit: 'Wood', Dragon: 'Earth', Snake: 'Fire', Horse: 'Fire', Goat: 'Earth', Monkey: 'Metal', Rooster: 'Metal', Dog: 'Earth', Pig: 'Water' };
      const TRIADS = {
        Rat: 'Dragon, Monkey', Ox: 'Snake, Rooster', Tiger: 'Horse, Dog', Rabbit: 'Goat, Pig',
        Dragon: 'Rat, Monkey', Snake: 'Ox, Rooster', Horse: 'Tiger, Dog', Goat: 'Rabbit, Pig',
        Monkey: 'Rat, Dragon', Rooster: 'Ox, Snake', Dog: 'Tiger, Horse', Pig: 'Rabbit, Goat'
      };
      const CLASH = { Rat: 'Horse', Ox: 'Goat', Tiger: 'Monkey', Rabbit: 'Rooster', Dragon: 'Dog', Snake: 'Pig', Horse: 'Rat', Goat: 'Ox', Monkey: 'Tiger', Rooster: 'Rabbit', Dog: 'Dragon', Pig: 'Snake' };
      const monthsIn = Math.floor((ms - cnyUsed) / DAY);
      const yearsIn = (cnyNext - ms) > 0 ? Math.floor((ms - cnyUsed) / (365.2425 * DAY)) : 0;
      return [
        head('Chinese zodiac'),
        kv('Birth date', String(dp.d).padStart(2, '0') + '-' + String(dp.m).padStart(2, '0') + '-' + dp.y),
        kv('Animal', animal[0]),
        kv('Year element', el + '  (' + stem[0] + ')'),
        kv('Polarity', yang ? 'Yang' : 'Yin'),
        kv('Fixed element of the branch', FIXED[animal[0]]),
        kv('Lunar year used', String(lunarYear) + '  (started ' + ymd(cnyUsed) + ')'),
        kv('Next lunar new year', ymd(cnyNext)),
        kv('Days into the lunar year', String(Math.max(0, monthsIn))),
        '',
        sub('Temperament'),
        '  ' + animal[1] + '.',
        '  ' + el + ' adds ' + ({ Wood: 'growth, flexibility and long-term planning', Fire: 'visibility, warmth and impatience', Earth: 'stability, practicality and caution', Metal: 'discipline, precision and resolve', Water: 'adaptability, insight and diplomacy' }[el]) + '.',
        '',
        sub('Compatibility'),
        kv('Triple harmony', TRIADS[animal[0]]),
        kv('Clash (opposite)', CLASH[animal[0]]),
        kv('With a ' + animal[0] + ' year', 'same animal, four years apart: familiar habits and the same blind spots'),
        '',
        sub('Years sharing this animal'),
        (() => {
          const out = [];
          for (let y = lunarYear - 60; y <= lunarYear + 12; y += 12) if (y >= 1930) out.push(y);
          return out.join(', ');
        })(),
        '',
        'The lunar year starts at the new moon of Chinese New Year, not on 1 January, so births in January or early February belong to the previous animal.',
        'Chinese New Year dates here are computed from the new moon, accurate to a few minutes; the full sexagenary year also depends on the solar term after the birth.'
      ].join('\n');
    }
  });

  add({
    id: 'what-is-my-zodiac-sign',
    name: 'What is my Zodiac Sign?',
    group: 'Occult Calculators',
    desc: 'Get the exact sun sign from the computed ingress times for the birth year, with decan, ruler and cusp warning.',
    fields: [
      { k: 'date', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1994-08-17' },
      { k: 'tz', l: 'UTC offset (hours)', t: 'number', v: '5.5' }
    ],
    run(v) {
      const base = parseDate(v.date);
      if (!base) return 'Enter the birth date as YYYY-MM-DD, for example 1994-08-17.';
      const tz = clamp(num(v.tz, 0), -12, 14);
      const ms = base - tz * 3600000;
      const dp = dateParts(ms);
      const yearStart = Date.UTC(dp.y, 0, 1);
      const ingresses = [];
      for (let k = 0; k < 12; k++) {
        const target = k * 30;
        const found = crossing((jd) => sunLon(jd), yearStart, yearStart + 400 * DAY, target, 0.25 * DAY);
        if (found) ingresses.push({ k: k, ms: found });
      }
      if (ingresses.length < 12) return 'Could not resolve the solar ingresses for ' + dp.y + '. Try another year.';
      ingresses.sort((a, b) => a.ms - b.ms);
      let current = ingresses[ingresses.length - 1];
      for (let i = 0; i < ingresses.length; i++) {
        if (ms >= ingresses[i].ms) current = ingresses[i];
      }
      const idx = current.k;
      const next = ingresses.find((x) => x.ms > ms) || ingresses[0];
      const lon = sunLon(jdOf(ms));
      const deg = lon - idx * 30;
      const hoursTo = Math.abs(ms - current.ms) / 3600000;
      const hoursNext = Math.abs(next.ms - ms) / 3600000;
      const cusp = hoursTo < 24 || hoursNext < 24;
      const sg = SIGNS[idx];
      return [
        head('Your zodiac sign'),
        kv('Birth date', ymd(ms) + ' UTC  (local ' + ymd(ms + tz * 3600000) + ')'),
        kv('Sun sign', sg.n),
        kv('Sun position', nf(lon, 2) + ' degrees  =  ' + sg.n + ' ' + nf(deg, 2) + ' degrees'),
        kv('Element', sg.el),
        kv('Modality', sg.mod),
        kv('Ruling planet', sg.ruler),
        kv('Decan', (Math.floor(deg / 10) + 1) + ' of 3  (' + nf(deg, 1) + ' degrees into the sign)'),
        '',
        sub('Ingress timing'),
        kv('Sign began', ymdhm(current.ms) + ' UTC  (' + nf(hoursTo / 24, 1) + ' days before the birth date)'),
        kv('Sign ended', ymdhm(next.ms) + ' UTC  (' + nf(hoursNext / 24, 1) + ' days after)'),
        cusp ? 'CUSP: the birth time is within a day of a sign change - the hour of birth decides the sign.' : 'Comfortably inside ' + sg.n + ', so the birth time does not change the sign.',
        '',
        sub('Solar ingresses in ' + dp.y + ' (UTC)'),
        tbl(ingresses.map((x) => [' ' + SIGNS[x.k].n, ' ' + ymdhm(x.ms)]), [14, 18]),
        '',
        sub('Reading'),
        '  ' + sg.n + ' ' + ({ Fire: 'leads with energy and conviction', Earth: 'leads with reliability and evidence', Air: 'leads with ideas and conversation', Water: 'leads with feeling and instinct' }[sg.el]) + '.',
        '  Ruled by ' + sg.ruler + ', which sets the tone of how this sign acts when it is unsure.',
        '',
        'Ingress times are computed from the Sun\'s longitude to within a few minutes, so the dates agree with published ephemerides.'
      ].join('\n');
    }
  });

  /* ================= PDF TOOLS ================= */
  const PP = { A4: [595.28, 841.89], Letter: [612, 792], A5: [419.53, 595.28], Legal: [612, 1008], '4x6 in': [288, 432], A3: [841.89, 1190.55] };
  const mmpt = (mm) => mm * 72 / 25.4;
  const ptmm = (p) => p * 25.4 / 72;
  const pageOf = (name) => PP[name] || PP.A4;
  const parsePages = (spec, total) => {
    const out = [];
    String(spec || '').split(/[,\s]+/).filter(Boolean).forEach((tok) => {
      const m = tok.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return;
      const a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
      const lo = Math.max(1, Math.min(a, b)), hi = Math.min(total, Math.max(a, b));
      for (let i = lo; i <= hi; i++) if (out.indexOf(i) < 0) out.push(i);
    });
    return out.sort((x, y) => x - y);
  };
  const toRanges = (arr) => {
    const out = [];
    let s = null, p = null;
    arr.forEach((n) => {
      if (s === null) { s = n; p = n; return; }
      if (n === p + 1) { p = n; return; }
      out.push(s === p ? String(s) : s + '-' + p);
      s = n; p = n;
    });
    if (s !== null) out.push(s === p ? String(s) : s + '-' + p);
    return out.join(',');
  };

  add({
    id: 'add-page-numbers-to-pdf',
    name: 'Add Page Numbers to PDF',
    group: 'PDF Tools',
    desc: 'Work out the stamp position and margins for page numbers, with an overlay script you can run locally.',
    fields: [
      { k: 'pages', l: 'Page count', t: 'number', v: '12' },
      { k: 'start', l: 'First number', t: 'number', v: '1' },
      { k: 'pos', l: 'Position', t: 'select', v: 'bottom centre', o: ['bottom centre', 'bottom right', 'bottom left', 'top right'], opts: ['bottom centre', 'bottom right', 'bottom left', 'top right'] },
      { k: 'size', l: 'Page size', t: 'select', v: 'A4', o: ['A4', 'Letter', 'A5', 'Legal'], opts: ['A4', 'Letter', 'A5', 'Legal'] },
      { k: 'font', l: 'Font size (pt)', t: 'number', v: '10' },
      { k: 'margin', l: 'Margin from the edge (mm)', t: 'number', v: '12' },
      { k: 'fmt', l: 'Label format', t: 'select', v: 'Page {n} of {total}', o: ['{n}', 'Page {n}', '{n} / {total}', 'Page {n} of {total}'], opts: ['{n}', 'Page {n}', '{n} / {total}', 'Page {n} of {total}'] }
    ],
    run(v) {
      const pages = clamp(Math.round(num(v.pages, 1)), 1, 5000);
      const start = clamp(Math.round(num(v.start, 1)), -1000, 5000);
      const pos = String(v.pos || 'bottom centre');
      const psize = String(v.size || 'A4');
      const font = clamp(Math.round(num(v.font, 10)), 6, 36);
      const marginMM = clamp(num(v.margin, 12), 4, 60);
      const fmt = String(v.fmt || '{n}');
      const dims = pageOf(psize);
      const mpt = mmpt(marginMM);
      const x = pos.indexOf('right') > 0 ? dims[0] - mpt : pos.indexOf('left') > 0 ? mpt : dims[0] / 2;
      const y = pos.indexOf('top') === 0 ? dims[1] - mpt - font : mpt;
      const totalLabel = fmt.replace('{total}', String(pages + start - 1));
      const preview = (n) => fmt.replace('{n}', String(n)).replace('{total}', String(pages + start - 1));
      const firstThree = [start, start + 1, start + 2].map(preview);
      const lastOne = preview(pages + start - 1);
      const script = [
        'from pypdf import PdfReader, PdfWriter',
        'from reportlab.pdfgen import canvas',
        'from reportlab.lib.pagesizes import A4',
        'import io',
        '',
        'reader = PdfReader("input.pdf")',
        'writer = PdfWriter()',
        'for i, page in enumerate(reader.pages):',
        '    buf = io.BytesIO()',
        '    box = page.mediabox',
        '    c = canvas.Canvas(buf, pagesize=(float(box.width), float(box.height)))',
        '    c.setFont("Helvetica", ' + font + ')',
        '    label = "' + fmt.replace(/"/g, '') + '".replace("{n}", str(i + ' + start + ')).replace("{total}", str(len(reader.pages) + ' + (start - 1) + '))',
        '    c.drawString(' + nf(x, 2) + ', ' + nf(y, 2) + ', label)',
        '    c.save()',
        '    buf.seek(0)',
        '    page.merge_page(PdfReader(buf).pages[0])',
        '    writer.add_page(page)',
        'writer.write("numbered.pdf")'
      ];
      return [
        head('Page numbering plan'),
        kv('Pages to stamp', String(pages)),
        kv('Numbering', start + ' to ' + (pages + start - 1)),
        kv('Page size', psize + '  (' + nf(dims[0], 0) + ' x ' + nf(dims[1], 0) + ' pt, ' + nf(ptmm(dims[0]), 0) + ' x ' + nf(ptmm(dims[1]), 0) + ' mm)'),
        kv('Margin', mpt.toFixed(2) + ' pt  (' + marginMM + ' mm)'),
        kv('Baseline point', 'x ' + nf(x, 2) + ', y ' + nf(y, 2) + ' pt from bottom-left'),
        kv('Font', 'Helvetica ' + font + ' pt'),
        kv('Label', preview(start)),
        '',
        sub('Preview'),
        kv('First pages', firstThree.join('  |  ')),
        kv('Last page', lastOne),
        kv('Longest label', preview(pages + start - 1) + '  (' + preview(pages + start - 1).length + ' characters, about ' + nf(preview(pages + start - 1).length * font * 0.5, 0) + ' pt wide)'),
        '',
        sub('Script (run locally)'),
        script.join('\n'),
        '',
        sub('No-code alternatives'),
        '  pdfcpu stamp add -mode text "Page %p of %P" "pos:bc, points:' + font + '" in.pdf out.pdf',
        '  qpdf in.pdf --overlay numbers.pdf -- out.pdf   (make numbers.pdf with the same page count)',
        '',
        sub('Checks'),
        '  The overlay is stamped on top of existing content, so make sure the margin band is empty on every page.',
        '  Print a test page and check the number is not clipped: ' + marginMM + ' mm leaves ' + nf(marginMM - font * 25.4 / 72, 1) + ' mm of clearance.',
        '  Page labels in a PDF viewer are separate from drawn text - this stamps visible text, it does not change the bookmark labels.'
      ].join('\n');
    }
  });

  add({
    id: 'delete-pdf-pages',
    name: 'Delete PDF Pages',
    group: 'PDF Tools',
    desc: 'Remove pages from a PDF and see the kept ranges, the new page numbering and the exact qpdf command.',
    fields: [
      { k: 'total', l: 'Total pages in the file', t: 'number', v: '12' },
      { k: 'del', l: 'Pages to delete (for example 2,5-7)', t: 'text', v: '2,5-7' }
    ],
    run(v) {
      const total = clamp(Math.round(num(v.total, 12)), 1, 5000);
      const del = parsePages(v.del, total);
      if (!del.length) return 'List the pages to delete, for example 2,5-7 (within 1 to ' + total + ').';
      if (del.length >= total) return 'Every page is marked for deletion. Keep at least one page, or use a shredder instead.';
      const kept = [];
      for (let i = 1; i <= total; i++) if (del.indexOf(i) < 0) kept.push(i);
      const map = kept.slice(0, 10).map((old, i) => [' ' + old, ' ' + (i + 1)]);
      const ranges = toRanges(kept);
      return [
        head('Delete pages'),
        kv('Original pages', String(total)),
        kv('Pages to delete', del.join(', ') + '  (' + del.length + ' pages)'),
        kv('Pages kept', String(kept.length)),
        kv('Kept ranges', ranges),
        kv('Deleted ranges', toRanges(del)),
        kv('Size change', 'about ' + pc(safeDiv(kept.length, total)) + ' of the content remains'),
        '',
        sub('Command'),
        'qpdf input.pdf output.pdf --pages . ' + ranges + ' --',
        '',
        sub('Old to new page numbers'),
        tbl([['old', 'new']].concat(map), [8, 8]),
        kept.length > 10 ? '... and ' + (kept.length - 10) + ' further pages shift by the same rule' : 'All kept pages are listed above.',
        '',
        sub('Checks'),
        '  Bookmarks and internal links pointing to deleted pages are removed by qpdf; check the outline afterwards.',
        '  Page numbers are counted from 1, and the highest number you listed is ' + del[del.length - 1] + ' of ' + total + '.',
        '  If the file is encrypted, add --password=... before --pages or qpdf will refuse to run.',
        '  Keep the original until you have opened the result and checked the page count is ' + kept.length + '.'
      ].join('\n');
    }
  });

  add({
    id: 'jpg-to-pdf',
    name: 'JPG to PDF',
    group: 'PDF Tools',
    desc: 'Fit images onto PDF pages: per-page pixel targets, scale factors, DPI guidance and the img2pdf command.',
    fields: [
      { k: 'n', l: 'Number of images', t: 'number', v: '6' },
      { k: 'iw', l: 'Image width (px)', t: 'number', v: '3000' },
      { k: 'ih', l: 'Image height (px)', t: 'number', v: '2000' },
      { k: 'page', l: 'Page size', t: 'select', v: 'A4', o: ['A4', 'Letter', 'A5', '4x6 in'], opts: ['A4', 'Letter', 'A5', '4x6 in'] },
      { k: 'fit', l: 'Fit mode', t: 'select', v: 'contain (letterbox)', o: ['contain (letterbox)', 'fill page (crop)'], opts: ['contain (letterbox)', 'fill page (crop)'] },
      { k: 'margin', l: 'Page margin (mm)', t: 'number', v: '10' },
      { k: 'dpi', l: 'Target print dpi', t: 'number', v: '300' }
    ],
    run(v) {
      const n = clamp(Math.round(num(v.n, 1)), 1, 500);
      const iw = clipPx(num(v.iw, 3000)), ih = clipPx(num(v.ih, 2000));
      const psize = String(v.page || 'A4');
      const fit = String(v.fit || 'contain');
      const margin = clamp(num(v.margin, 10), 0, 50);
      const dpi = clamp(num(v.dpi, 300), 72, 1200);
      const dims = pageOf(psize);
      const boxW = dims[0] - 2 * mmpt(margin), boxH = dims[1] - 2 * mmpt(margin);
      const scale = fit.indexOf('contain') === 0
        ? Math.min(boxW / iw, boxH / ih)
        : Math.max(boxW / iw, boxH / ih);
      const drawW = iw * scale, drawH = ih * scale;
      const contain = fit.indexOf('contain') === 0;
      const pxW = Math.round(boxW / 72 * dpi), pxH = Math.round(boxH / 72 * dpi);
      const needDrawW = Math.round(drawW / 72 * dpi), needDrawH = Math.round(drawH / 72 * dpi);
      const shortBy = Math.max(0, safeDiv(needDrawW, iw) - 1, safeDiv(needDrawH, ih) - 1);
      return [
        head('Images to PDF'),
        kv('Images', n + ' at ' + iw + ' x ' + ih + ' px  (' + ratio(iw, ih) + ', ' + nf(iw * ih / 1e6, 2) + ' MP each)'),
        kv('Page', psize + '  (' + nf(ptmm(dims[0]), 0) + ' x ' + nf(ptmm(dims[1]), 0) + ' mm)'),
        kv('Printable box', nf(ptmm(boxW), 1) + ' x ' + nf(ptmm(boxH), 1) + ' mm after ' + margin + ' mm margins'),
        kv('Fit mode', fit),
        kv('Scale applied', nf(scale * 100, 1) + '%  ->  ' + nf(ptmm(drawW), 1) + ' x ' + nf(ptmm(drawH), 1) + ' mm on the page'),
        kv('Effective print resolution', nf(iw / (drawW / 72), 0) + ' ppi across the printed width'),
        kv('Pixels needed at ' + dpi + ' dpi', needDrawW + ' x ' + needDrawH + ' for the printed area  (' + pxW + ' x ' + pxH + ' for a full-page image)'),
        kv('Image resolution', shortBy > 0 ? nf(shortBy * 100, 0) + '% short of ' + dpi + ' dpi - expect softening' : 'meets ' + dpi + ' dpi comfortably'),
        '',
        sub('Commands'),
        'img2pdf --pagesize ' + psize + ' --border ' + (margin ? nf(mmpt(margin), 1) + 'pt' : '0') + ' -o album.pdf *.jpg',
        '# or with ImageMagick, one page per image:',
        'magick *.jpg -resize ' + needDrawW + 'x' + needDrawH + ' -gravity center -background white -extent ' + pxW + 'x' + pxH + ' album.pdf',
        '',
        sub('Checks'),
        contain ? '  Letterboxing keeps the whole photo; the page will show background bars where the aspect differs.' : '  Fill mode crops the image: ' + nf((1 - safeDiv(Math.min(drawW, iw), Math.max(drawW, iw))) * 100, 1) + '% may be trimmed from the long edge.',
        '  Total output size: roughly ' + bytes(n * iw * ih * 0.3) + ' at JPEG quality 85.',
        '  img2pdf copies JPEG data without recompressing, so image quality is untouched and the file stays small.',
        '  Rotate photos before building the PDF; rotating pages afterwards confuses some printers.',
        '  Keep DPI metadata consistent: ' + dpi + ' dpi in the JPEG and in the PDF avoids unexpected scaling.'
      ].join('\n');
    }
  });

  add({
    id: 'markdown-to-pdf',
    name: 'Markdown to PDF',
    group: 'PDF Tools',
    desc: 'Turn markdown into a page estimate with an outline, word count and the pandoc command that respects it.',
    fields: [
      { k: 'md', l: 'Markdown source', t: 'textarea', v: '# Quarterly plan\n\nOur focus for the next quarter is retention.\n\n## Goals\n- Reduce churn by 2 points\n- Ship the billing fix\n- Publish two case studies\n\n## Risks\n1. Support queue keeps growing\n2. Migration slips\n\n> Numbers come from last quarter report.\n\nSee the [dashboard](https://example.com) for detail.' },
      { k: 'size', l: 'Page size', t: 'select', v: 'A4', o: ['A4', 'Letter', 'A5'], opts: ['A4', 'Letter', 'A5'] },
      { k: 'font', l: 'Body font size (pt)', t: 'number', v: '11' },
      { k: 'margin', l: 'Margin (mm)', t: 'number', v: '20' }
    ],
    run(v) {
      const md = String(v.md || '');
      if (!md.trim()) return 'Paste some markdown and this page will estimate the PDF it produces.';
      const psize = String(v.size || 'A4');
      const font = clamp(num(v.font, 11), 7, 20);
      const margin = clamp(num(v.margin, 20), 5, 50);
      const dims = pageOf(psize);
      const textW = dims[0] - 2 * mmpt(margin), textH = dims[1] - 2 * mmpt(margin);
      const words = md.replace(/[#*_>`\-\[\]()]/g, ' ').split(/\s+/).filter(Boolean).length;
      const chars = md.length;
      const headings = [];
      md.split('\n').forEach((line) => {
        const m = line.match(/^(#{1,6})\s+(.*)$/);
        if (m) headings.push({ level: m[1].length, text: m[2].trim() });
      });
      const bullets = (md.match(/^\s*[-*+]\s+/gm) || []).length;
      const numbered = (md.match(/^\s*\d+\.\s+/gm) || []).length;
      const quotes = (md.match(/^\s*>/gm) || []).length;
      const tables = (md.match(/^\s*\|.*\|/gm) || []).length;
      const links = (md.match(/\[[^\]]*\]\([^)]*\)/g) || []).length;
      const codeBlocks = (md.match(/```/g) || []).length / 2;
      const linesPerPage = Math.max(10, Math.floor(textH / (font * 1.45)));
      const charsPerLine = Math.max(20, Math.floor(textW / (font * 0.5)));
      const linesNeeded = Math.ceil(words / Math.max(4, Math.floor(charsPerLine / 6))) + headings.length + Math.ceil(bullets / 2) + codeBlocks * 6;
      const pages = Math.max(1, Math.ceil(linesNeeded / linesPerPage * (1 + (tables + quotes) * 0.03)));
      return [
        head('Markdown to PDF estimate'),
        kv('Source', chars + ' characters, ' + words + ' words'),
        kv('Reading time', Math.max(1, Math.round(words / 220)) + ' min at 220 wpm'),
        kv('Structure', headings.length + ' headings, ' + bullets + ' bullets, ' + numbered + ' numbered, ' + quotes + ' quotes, ' + tables + ' table rows, ' + links + ' links, ' + codeBlocks + ' code blocks'),
        kv('Page', psize + '  ' + nf(ptmm(textW), 0) + ' x ' + nf(ptmm(textH), 0) + ' mm of text area'),
        kv('Type', font + ' pt, about ' + linesPerPage + ' lines and ' + charsPerLine + ' characters per line'),
        kv('Estimated pages', String(pages)),
        kv('Print weight', bytes(pages * 40000) + ' once fonts embed'),
        '',
        sub(headings.length ? 'Outline' : 'Outline (none found)'),
        headings.length ? headings.slice(0, 12).map((h) => '  ' + ' '.repeat(Math.max(0, h.level - 1) * 2) + '#'.repeat(h.level) + ' ' + h.text.slice(0, 60)).join('\n') : '  Add # headings to get PDF bookmarks from pandoc.',
        '',
        sub('Command'),
        'pandoc notes.md -o notes.pdf \\',
        '  --pdf-engine=weasyprint \\',
        '  -V geometry:margin=' + margin + 'mm -V fontsize=' + font + 'pt -V papersize=' + psize.toLowerCase() + ' \\',
        '  --toc --toc-depth=2 --number-sections',
        '',
        sub('Notes'),
        '  pandoc needs a PDF engine: weasyprint handles CSS best, xelatex handles maths and non-Latin scripts best.',
        '  Tables wider than ' + charsPerLine + ' characters will overflow - shorten columns or switch to landscape.',
        '  Fonts embed once, so a 2 page file and a 20 page file differ far less in size than photos would suggest.',
        '  Code blocks push the page count up quickly: each wrapped block costs about 6 extra lines.'
      ].join('\n');
    }
  });

  add({
    id: 'merge-pdf',
    name: 'Merge PDF',
    group: 'PDF Tools',
    desc: 'Combine several PDFs and get the page offsets, bookmark map and merge command with a size estimate.',
    fields: [
      { k: 'files', l: 'Files: name, page count', t: 'textarea', v: 'cover.pdf, 1\ncontract.pdf, 4\nannexure.pdf, 3\ninvoice.pdf, 2' },
      { k: 'bookmarks', l: 'Build bookmarks', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] }
    ],
    run(v) {
      const lines = linesList(v.files).map((l) => l.trim()).filter(Boolean);
      if (!lines.length) return 'List one file per line as: name, page count.';
      const docs = [];
      lines.forEach((line) => {
        const parts = line.split(/[,;\t]+/).map((x) => x.trim());
        const name = parts[0];
        const n = parseInt(parts[1], 10);
        if (!name) return;
        docs.push({ name: name, pages: Number.isFinite(n) && n > 0 ? n : 1 });
      });
      const total = docs.reduce((s, d) => s + d.pages, 0);
      let offset = 1;
      const rows = docs.map((d) => {
        const r = [' ' + d.name, padL(String(d.pages), 4), padL(String(offset), 4), padL(String(offset + d.pages - 1), 4)];
        offset += d.pages;
        return r;
      });
      return [
        head('Merge plan'),
        kv('Files', String(docs.length)),
        kv('Total pages', String(total)),
        kv('Bookmarks', String(v.bookmarks) === 'yes' ? 'one per file, at its first page' : 'not created'),
        '',
        sub('Page offsets'),
        tbl([['file', 'pages', 'from', 'to']].concat(rows), [26, 6, 6, 6]),
        '',
        sub('Commands'),
        'qpdf --empty --pages ' + docs.map((d) => d.name).join(' ') + ' -- merged.pdf',
        '# or with pdftk',
        'pdftk ' + docs.map((d) => d.name).join(' ') + ' cat output merged.pdf',
        v.bookmarks === 'yes' ? '# bookmarks: qpdf --empty --pages ... -- merged.pdf then add an outline with\n# pdftk merged.pdf update_info bookmarks.txt output final.pdf' : '# no bookmarks requested',
        '',
        sub('Checks'),
        '  Encrypted inputs must be unlocked first: qpdf --decrypt locked.pdf unlocked.pdf.',
        '  Page sizes: open the merged file and confirm every section shares a page size' + (new Set(docs.map((d) => d.pages)).size > 1 ? ' - the page counts differ, so a mixed layout is likely.' : ' before printing.'),
        '  Total estimated size: ' + bytes(Math.max(120000, total * 85000)) + ' if the sources are text-heavy.',
        '  Look at the first page of every merged section - a wrong order here is the most common merge mistake.',
        '  Keep the originals: merging rewrites the whole document structure.'
      ].join('\n');
    }
  });

  add({
    id: 'pdf-flatten-tool',
    name: 'PDF Flatten Tool',
    group: 'PDF Tools',
    desc: 'Decide between flattening form fields and rasterising pages, with size, searchability and DPI trade-offs.',
    fields: [
      { k: 'pages', l: 'Page count', t: 'number', v: '8' },
      { k: 'forms', l: 'Has form fields', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] },
      { k: 'annots', l: 'Has comments or annotations', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] },
      { k: 'layers', l: 'Has optional content layers', t: 'select', v: 'no', o: ['yes', 'no'], opts: ['yes', 'no'] },
      { k: 'dpi', l: 'Raster DPI (if rasterising)', t: 'number', v: '200' },
      { k: 'size', l: 'Page size', t: 'select', v: 'A4', o: ['A4', 'Letter', 'A5'], opts: ['A4', 'Letter', 'A5'] }
    ],
    run(v) {
      const pages = clamp(Math.round(num(v.pages, 1)), 1, 2000);
      const forms = String(v.forms) === 'yes';
      const annots = String(v.annots) === 'yes';
      const layers = String(v.layers) === 'yes';
      const dpi = clamp(num(v.dpi, 200), 72, 600);
      const dims = pageOf(String(v.size || 'A4'));
      const pxW = Math.round(dims[0] / 72 * dpi), pxH = Math.round(dims[1] / 72 * dpi);
      const rasterBytes = pages * pxW * pxH * 0.22;
      const vectorBytes = Math.max(80000, pages * 60000);
      return [
        head('Flatten plan'),
        kv('Pages', String(pages)),
        kv('Form fields', forms ? 'yes - flattening locks the values in place' : 'none detected'),
        kv('Annotations', annots ? 'yes - comments get burned into the page' : 'none'),
        kv('Optional layers', layers ? 'yes - only the visible layers survive' : 'no'),
        '',
        sub('Route 1: vector flatten (keeps text searchable)'),
        'gs -o flat.pdf -sDEVICE=pdfwrite -dPDFSETTINGS=/prepress -dPrinted=true -dPreserveAnnots=false input.pdf',
        forms ? 'qpdf --flatten-annotations=all input.pdf flat_forms.pdf   # locks field appearance without rasterising' : '# no form fields to lock',
        kv('Estimated size', bytes(vectorBytes)),
        kv('Text searchable', 'yes'),
        kv('Quality', 'unchanged - content stays vector'),
        '',
        sub('Route 2: rasterise (guaranteed identical rendering)'),
        'gs -o flat.pdf -sDEVICE=pdfimage' + '8 -r' + dpi + ' -dDownsampleColorImages=false input.pdf',
        'pdftoppm -r ' + dpi + ' -png input.pdf page && img2pdf page-*.png -o flat.pdf',
        kv('Output pixels per page', pxW + ' x ' + pxH + ' at ' + dpi + ' dpi'),
        kv('Estimated size', bytes(rasterBytes)),
        kv('Text searchable', 'no - the page becomes an image'),
        kv('Quality', dpi >= 300 ? 'print quality' : dpi >= 200 ? 'fine for screen and office print' : 'screen only'),
        '',
        sub('Recommendation'),
        forms && !annots ? '  Route 1 is enough: locking field appearances keeps the file small and searchable.' : annots ? '  Flatten annotations with route 1 first; only rasterise if a viewer still shows them floating.' : '  Nothing to flatten - a plain qpdf rewrite is enough to normalise the structure.',
        '  Rasterising at ' + dpi + ' dpi costs roughly ' + bytes(rasterBytes) + ' versus ' + bytes(vectorBytes) + ' for the vector route.',
        '',
        sub('Checks'),
        '  After flattening, try to click a form field: if the cursor changes, the flatten failed.',
        '  Re-run OCR if you rasterise a scanned contract - the text layer is gone.',
        '  Archives and legal filings usually require flattening; keep the unfattened original separately.'
      ].join('\n');
    }
  });

  add({
    id: 'pdf-page-extractor',
    name: 'PDF Page Extractor',
    group: 'PDF Tools',
    desc: 'Pull chosen pages out of a PDF into one file or one file per page, with the exact ranges and commands.',
    fields: [
      { k: 'total', l: 'Total pages', t: 'number', v: '20' },
      { k: 'pages', l: 'Pages to extract', t: 'text', v: '1,3-5,10' },
      { k: 'mode', l: 'Output', t: 'select', v: 'one combined file', o: ['one combined file', 'one file per page'], opts: ['one combined file', 'one file per page'] },
      { k: 'prefix', l: 'Output name prefix', t: 'text', v: 'extract' }
    ],
    run(v) {
      const total = clamp(Math.round(num(v.total, 20)), 1, 5000);
      const sel = parsePages(v.pages, total);
      const mode = String(v.mode || 'one combined file');
      const pre = String(v.prefix || 'extract').replace(/[^A-Za-z0-9_-]/g, '') || 'extract';
      if (!sel.length) return 'List the pages to extract, for example 1,3-5,10 (within 1 to ' + total + ').';
      const ranges = toRanges(sel);
      const names = sel.slice(0, 8).map((n) => pre + '_' + String(n).padStart(String(total).length, '0') + '.pdf');
      return [
        head('Page extraction'),
        kv('Source pages', String(total)),
        kv('Pages selected', String(sel.length) + '  (' + pc(safeDiv(sel.length, total)) + ' of the file)'),
        kv('Ranges', ranges),
        kv('Output', mode),
        '',
        sub('Command'),
        mode === 'one combined file'
          ? 'qpdf input.pdf ' + pre + '.pdf --pages . ' + ranges + ' --'
          : 'qpdf input.pdf --split-pages=1 ' + pre + '_%d.pdf && # then keep only the pages you need',
        mode === 'one file per page' ? 'For each page: qpdf input.pdf ' + pre + '_001.pdf --pages . ' + sel[0] + ' --' : null,
        '',
        sub(mode === 'one file per page' ? 'Files that will be produced' : 'Result'),
        mode === 'one file per page'
          ? names.join('\n') + (sel.length > names.length ? '\n... ' + (sel.length - names.length) + ' more files' : '')
          : pre + '.pdf  with ' + sel.length + ' pages',
        '',
        sub('Checks'),
        '  Extract needs the same page range syntax everywhere: commas for single pages, hyphens for ranges, no spaces.',
        '  Extracting keeps links that point inside the extracted range and drops the rest.',
        '  Signatures: pulling pages out of a signed PDF invalidates the signature - copy first, then verify.',
        '  If the file is encrypted, run qpdf --decrypt first, otherwise the extraction fails silently on some builds.',
        '  Estimated output size: ' + bytes(Math.max(60000, sel.length * 80000)) + '.'
      ].filter((x) => x !== null).join('\n');
    }
  });

  add({
    id: 'pdf-to-jpg',
    name: 'PDF to JPG',
    group: 'PDF Tools',
    desc: 'Convert PDF pages to JPEG with the pixel dimensions, DPI trade-offs and per-page commands worked out.',
    fields: [
      { k: 'pages', l: 'Pages to convert', t: 'number', v: '3' },
      { k: 'size', l: 'Page size', t: 'select', v: 'A4', o: ['A4', 'Letter', 'A5', '4x6 in'], opts: ['A4', 'Letter', 'A5', '4x6 in'] },
      { k: 'dpi', l: 'Render resolution (dpi)', t: 'number', v: '150' },
      { k: 'q', l: 'JPEG quality', t: 'number', v: '85' },
      { k: 'first', l: 'First page number', t: 'number', v: '1' }
    ],
    run(v) {
      const pages = clamp(Math.round(num(v.pages, 1)), 1, 2000);
      const psize = String(v.size || 'A4');
      const dpi = clamp(num(v.dpi, 150), 50, 600);
      const q = clamp(Math.round(num(v.q, 85)), 1, 100);
      const first = clamp(Math.round(num(v.first, 1)), 1, 5000);
      const dims = pageOf(psize);
      const pxW = Math.round(dims[0] / 72 * dpi), pxH = Math.round(dims[1] / 72 * dpi);
      const last = first + pages - 1;
      const perFile = pxW * pxH * (0.0025 * q + 0.05);
      return [
        head('PDF to JPG'),
        kv('Pages', 'page ' + first + ' to ' + last + '  (' + pages + ' files)'),
        kv('Page size', psize + '  (' + nf(ptmm(dims[0]), 0) + ' x ' + nf(ptmm(dims[1]), 0) + ' mm)'),
        kv('Resolution', dpi + ' dpi'),
        kv('Pixel size per page', pxW + ' x ' + pxH + '  (' + nf(pxW * pxH / 1e6, 2) + ' MP)'),
        kv('JPEG quality', String(q)),
        kv('Estimated size per page', bytes(perFile)),
        kv('Estimated total', bytes(perFile * pages)),
        '',
        sub('Commands'),
        'gs -dNOPAUSE -dBATCH -sDEVICE=jpeg -r' + dpi + ' -dJPEGQ=' + q + ' \\',
        '   -dFirstPage=' + first + ' -dLastPage=' + last + ' -sOutputFile=page_%03d.jpg input.pdf',
        '# or with poppler, then convert to JPEG:',
        'pdftoppm -f ' + first + ' -l ' + last + ' -r ' + dpi + ' -jpeg -jpegopt quality=' + q + ' input.pdf page',
        '',
        sub('Choosing a resolution'),
        kv('72 dpi', 'screen preview, ' + nf(dims[0] / 72 * 72, 0) + ' px wide'),
        kv('150 dpi', 'good for sharing and slides'),
        kv('300 dpi', 'print, ' + Math.round(dims[0] / 72 * 300) + ' px wide'),
        kv('600 dpi', 'only for cropping details or OCR of tiny type'),
        '',
        sub('Checks'),
        '  Text becomes pixels: there is no copyable text in a JPEG, so keep the PDF for anything that needs searching.',
        '  Vector line art looks soft at low DPI - use 300 for charts and forms.',
        '  Ghostscript renders annotations only if they are part of the page content; print-flatten the PDF first if comments must appear.',
        '  For transparent or CMYK pages, JPEG cannot carry alpha - flatten onto white before conversion.'
      ].join('\n');
    }
  });

  add({
    id: 'pdf-to-text-extractor',
    name: 'PDF to Text Extractor',
    group: 'PDF Tools',
    desc: 'Extract readable text from a PDF with the right pdftotext mode, expected yield and cleanup steps.',
    fields: [
      { k: 'pages', l: 'Pages', t: 'number', v: '5' },
      { k: 'mode', l: 'Layout mode', t: 'select', v: 'layout', o: ['layout', 'raw', 'plain'], opts: ['layout', 'raw', 'plain'] },
      { k: 'chars', l: 'Characters per page (estimate)', t: 'number', v: '2200' },
      { k: 'scanned', l: 'Is it a scan?', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] }
    ],
    run(v) {
      const pages = clamp(Math.round(num(v.pages, 1)), 1, 5000);
      const mode = String(v.mode || 'layout');
      const chars = clamp(Math.round(num(v.chars, 2000)), 1, 20000);
      const scanned = String(v.scanned) === 'yes';
      const flag = mode === 'layout' ? '-layout' : mode === 'raw' ? '-raw' : '';
      const total = pages * chars;
      const words = Math.round(total / 5.5);
      return [
        head('PDF text extraction'),
        kv('Pages', String(pages)),
        kv('Characters per page', String(chars)),
        kv('Expected output', nf(total, 0) + ' characters, about ' + nf(words, 0) + ' words'),
        kv('As a UTF-8 text file', bytes(total)),
        kv('Mode', mode + (mode === 'layout' ? '  (keeps columns and indentation)' : mode === 'raw' ? '  (content stream order, best for tables)' : '  (reflows into paragraphs)')),
        '',
        sub('Command'),
        'pdftotext ' + (flag ? flag + ' ' : '') + '-enc UTF-8 input.pdf output.txt',
        scanned ? 'pdftoppm -r 300 -png input.pdf page && tesseract page-1.png stdout -l eng' : '# if pdftotext returns nothing, the PDF has no text layer - fall back to OCR above',
        '',
        sub('Python alternative'),
        'from pypdf import PdfReader',
        'text = "\\n".join(p.extract_text() or "" for p in PdfReader("input.pdf").pages)',
        'open("output.txt", "w", encoding="utf-8").write(text)',
        '',
        sub('What to expect'),
        scanned ? '  A scanned PDF has no text layer: OCR is required and ' + nf(chars, 0) + ' characters per page is the upper bound, not a promise.' : '  A digitally produced PDF usually extracts 95-100% of its text, with ligature and hyphenation artefacts.',
        '  Multi-column layouts only survive with -layout; plain mode interleaves columns line by line.',
        '  Ligatures such as fi and fl often arrive as single unusual characters - search for them after extraction.',
        '  Right-to-left and Indic scripts need -enc UTF-8 plus a viewer font that supports the script.',
        '',
        sub('Cleanup pass'),
        '  Remove hyphen-newline pairs: sed -E "s/([a-z])-\\n([a-z])/\\1\\2/g" output.txt',
        '  Collapse repeated blank lines and strip trailing spaces before feeding the text to anything else.',
        '  Word count mismatch against the printed page is the fastest signal that extraction dropped a column.'
      ].join('\n');
    }
  });

  add({
    id: 'protect-pdf',
    name: 'Protect PDF',
    group: 'PDF Tools',
    desc: 'Build the qpdf encryption command for a PDF, with permission flags, key length and what the protection really stops.',
    fields: [
      { k: 'user', l: 'Document open password set?', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] },
      { k: 'bits', l: 'Encryption', t: 'select', v: '256', o: ['256', '128', '40'], opts: ['256', '128', '40'] },
      { k: 'print', l: 'Allow printing', t: 'select', v: 'yes', o: ['yes', 'no', 'low resolution only'], opts: ['yes', 'no', 'low resolution only'] },
      { k: 'copy', l: 'Allow copy of text', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
      { k: 'modify', l: 'Allow editing', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
      { k: 'annot', l: 'Allow comments', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] }
    ],
    run(v) {
      const userSet = String(v.user) === 'yes';
      const bits = String(v.bits || '256');
      const printSel = String(v.print || 'yes');
      const copy = String(v.copy) === 'yes';
      const modify = String(v.modify) === 'yes';
      const annot = String(v.annot) === 'yes';
      const printFlag = printSel === 'yes' ? 'full' : printSel === 'no' ? 'none' : 'low';
      const modFlag = modify ? 'all' : annot ? 'annotate' : 'none';
      const restricted = [];
      if (printSel === 'no') restricted.push('print');
      if (printSel === 'low resolution only') restricted.push('print quality');
      if (!copy) restricted.push('copy');
      if (!modify) restricted.push('edit');
      if (!annot) restricted.push('comment');
      const cmd = 'qpdf --encrypt "$USER_PW" "$OWNER_PW" ' + bits +
        ' --print=' + printFlag + ' --modify=' + modFlag + ' --extract=' + (copy ? 'y' : 'n') +
        ' --annotate=' + (annot ? 'y' : 'n') + ' -- input.pdf protected.pdf';
      return [
        head('PDF protection plan'),
        kv('Open password', userSet ? 'yes - the file asks for it before showing a page' : 'no - the file opens freely, only permissions are restricted'),
        kv('Encryption', 'AES-' + bits + (bits === '40' ? '  bit RC4, legacy - avoid' : ' bit')),
        kv('Printing', printSel === 'yes' ? 'allowed at full quality' : printSel === 'no' ? 'blocked' : 'allowed at low resolution only'),
        kv('Copy text / images', copy ? 'allowed' : 'blocked'),
        kv('Editing', modify ? 'allowed' : 'blocked'),
        kv('Comments', annot ? 'allowed' : 'blocked'),
        '',
        sub('Command'),
        cmd,
        '',
        sub('Safer invocation'),
        'read -rs USER_PW; read -rs OWNER_PW; history -d $((HISTCMD-1))',
        'qpdf --encrypt "$USER_PW" "$OWNER_PW" ' + bits + ' --print=' + printFlag + ' --modify=' + modFlag + ' --extract=' + (copy ? 'y' : 'n') + ' -- input.pdf protected.pdf',
        'Passwords on the command line land in your shell history and in the process list; read them from variables instead.',
        '',
        sub('What the protection really does'),
        '  The open password is real cryptography: without it the content is unreadable.',
        '  Permission flags (' + (restricted.length ? restricted.join(', ') : 'none set') + ') are honoured by mainstream readers but are advisory - a determined user can remove them with qpdf --decrypt.',
        '  If the content must stay secret, do not send the file: share a link that expires instead.',
        '',
        sub('Checks'),
        '  Open the result in two different readers and try printing and copying.',
        '  Keep the unprotected original in a password manager vault, not in the same folder.',
        '  AES-256 needs a modern reader (Acrobat 9+, any browser); legacy devices may only handle AES-128.'
      ].join('\n');
    }
  });

  add({
    id: 'reorder-pdf-pages',
    name: 'Reorder PDF Pages',
    group: 'PDF Tools',
    desc: 'Validate a new page order, show the resulting mapping and build the qpdf page-list command.',
    fields: [
      { k: 'total', l: 'Total pages', t: 'number', v: '10' },
      { k: 'order', l: 'New order (for example 3,1,2,4-10)', t: 'text', v: '3,1,2,4-10' }
    ],
    run(v) {
      const total = clamp(Math.round(num(v.total, 10)), 1, 2000);
      const order = [];
      String(v.order || '').split(/[,\s]+/).filter(Boolean).forEach((tok) => {
        const m = tok.match(/^(\d+)(?:-(\d+))?$/);
        if (!m) return;
        const a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
        const step = a <= b ? 1 : -1;
        for (let i = a; step > 0 ? i <= b : i >= b; i += step) {
          if (i >= 1 && i <= total) order.push(i);
        }
      });
      if (!order.length) return 'Enter the new page order, for example 3,1,2,4-10. A descending range like 10-1 also works.';
      const missing = [];
      for (let i = 1; i <= total; i++) if (order.indexOf(i) < 0) missing.push(i);
      const dupes = order.filter((x, i) => order.indexOf(x) !== i);
      const map = order.slice(0, 12).map((oldPage, i) => [' ' + (i + 1), ' ' + oldPage]);
      return [
        head('Reorder pages'),
        kv('Pages in file', String(total)),
        kv('Pages in the new order', String(order.length)),
        kv('Order', toRanges(order)),
        dupes.length ? kv('Repeated pages', dupes.join(', ') + '  (a page can legitimately appear twice - check that is intended)') : kv('Repeated pages', 'none'),
        missing.length ? kv('Pages left out', missing.join(', ')) : kv('Pages left out', 'none - the full document is preserved'),
        kv('Result', order.length === total && !missing.length && !dupes.length ? 'a reordered copy with the same ' + total + ' pages' : 'a ' + order.length + '-page copy'),
        '',
        sub('Command'),
        'qpdf input.pdf reordered.pdf --pages . ' + toRanges(order) + ' --',
        '',
        sub('New position to original page'),
        tbl([['new', 'old']].concat(map), [6, 6]),
        order.length > 12 ? '... ' + (order.length - 12) + ' more pages follow the same pattern' : 'All pages shown.',
        '',
        sub('Checks'),
        '  A blank separator page is often page ' + total + '; if you reorder, move it deliberately.',
        '  Internal links follow the page objects, so a link to "page 3" still opens the original page 3, now in a new position.',
        '  Duplicating a page with qpdf is legal (list it twice) and is the fastest way to add a repeat cover.',
        '  Verify the result in a viewer that shows thumbnails - the fastest way to spot a swapped pair.'
      ].join('\n');
    }
  });

  add({
    id: 'split-pdf',
    name: 'Split PDF',
    group: 'PDF Tools',
    desc: 'Split a PDF by chunk size, page ranges or file size, with the exact output file list and commands.',
    fields: [
      { k: 'total', l: 'Total pages', t: 'number', v: '24' },
      { k: 'mode', l: 'Split by', t: 'select', v: 'pages per file', o: ['pages per file', 'single ranges', 'every page'], opts: ['pages per file', 'single ranges', 'every page'] },
      { k: 'n', l: 'Pages per file', t: 'number', v: '6' },
      { k: 'ranges', l: 'Ranges (for single-range mode)', t: 'text', v: '1-5,6-10,11-24' },
      { k: 'prefix', l: 'Output prefix', t: 'text', v: 'part' }
    ],
    run(v) {
      const total = clamp(Math.round(num(v.total, 1)), 1, 5000);
      const mode = String(v.mode || 'pages per file');
      const n = clamp(Math.round(num(v.n, 5)), 1, 1000);
      const pre = String(v.prefix || 'part').replace(/[^A-Za-z0-9_-]/g, '') || 'part';
      let files = [];
      if (mode === 'pages per file') {
        for (let s = 1; s <= total; s += n) {
          const e = Math.min(total, s + n - 1);
          files.push({ name: pre + '_' + String(files.length + 1).padStart(2, '0') + '.pdf', from: s, to: e });
        }
      } else if (mode === 'every page') {
        for (let s = 1; s <= total; s++) files.push({ name: pre + '_' + String(s).padStart(3, '0') + '.pdf', from: s, to: s });
      } else {
        const groups = String(v.ranges || '').split(',').map((x) => x.trim()).filter(Boolean);
        groups.forEach((g, i) => {
          const m = g.match(/^(\d+)(?:-(\d+))?$/);
          if (!m) return;
          const a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
          const lo = clamp(Math.min(a, b), 1, total), hi = clamp(Math.max(a, b), 1, total);
          files.push({ name: pre + '_' + (i + 1) + '.pdf', from: lo, to: hi });
        });
      }
      if (!files.length) return 'No output groups could be built - check the ranges.';
      const rows = files.slice(0, 12).map((f) => [' ' + f.name, padL(String(f.from), 4), padL(String(f.to), 4), padL(String(f.to - f.from + 1), 4)]);
      const covered = files.reduce((s, f) => s + (f.to - f.from + 1), 0);
      return [
        head('Split plan'),
        kv('Source', total + ' pages'),
        kv('Mode', mode),
        kv('Files to create', String(files.length)),
        kv('Pages covered', String(covered) + '  ' + (covered === total ? '(every page once)' : '(some pages are repeated or skipped)')),
        kv('Average file', nf(covered / files.length, 1) + ' pages'),
        '',
        sub('Output files'),
        tbl([['file', 'from', 'to', 'pages']].concat(rows), [22, 6, 6, 7]),
        files.length > 12 ? '... ' + (files.length - 12) + ' more files' : 'All files listed.',
        '',
        sub('Commands'),
        mode === 'every page'
          ? 'qpdf input.pdf --split-pages=1 ' + pre + '_%d.pdf'
          : files.slice(0, 4).map((f) => 'qpdf input.pdf ' + f.name + ' --pages . ' + f.from + '-' + f.to + ' --').join('\n'),
        mode !== 'every page' && files.length > 4 ? '# ... repeat for the remaining ' + (files.length - 4) + ' files' : null,
        '',
        sub('Checks'),
        '  Splitting keeps the original page size; mixed-size documents stay mixed.',
        '  Bookmarks are dropped per output file unless you rebuild them.',
        '  Encrypted files must be decrypted first: qpdf --decrypt input.pdf unlocked.pdf.',
        '  For email limits, aim for files under 10 MB - split by page count is only a proxy for size.'
      ].filter((x) => x !== null).join('\n');
    }
  });

  add({
    id: 'unlock-pdf-owner-password-removal',
    name: 'Unlock PDF (Owner-Password Removal)',
    group: 'PDF Tools',
    desc: 'Check whether a PDF can be unlocked without a password, with the qpdf commands and the limits that actually apply.',
    fields: [
      { k: 'kind', l: 'What is protected', t: 'select', v: 'owner password only (permissions)', o: ['owner password only (permissions)', 'user password (file will not open)'], opts: ['owner password only (permissions)', 'user password (file will not open)'] },
      { k: 'bits', l: 'Encryption strength', t: 'select', v: '128', o: ['40', '128', '256'], opts: ['40', '128', '256'] },
      { k: 'total', l: 'Page count', t: 'number', v: '8' }
    ],
    run(v) {
      const kind = String(v.kind || 'owner password only (permissions)');
      const bits = String(v.bits || '128');
      const total = clamp(Math.round(num(v.total, 1)), 1, 5000);
      const ownerOnly = kind.indexOf('owner') === 0;
      const strength = bits === '40' ? 'RC4 40-bit - broken in seconds' : bits === '128' ? 'AES-128 - restrictions removable in one command' : 'AES-256 - same, provided the file opens without a password';
      return [
        head('PDF unlock assessment'),
        kv('Protection', kind),
        kv('Page count', String(total)),
        kv('Encryption', strength),
        kv('Verdict', ownerOnly ? 'removable: the content is encrypted with an empty user password' : 'NOT removable without the password - the content key is derived from it'),
        '',
        sub(ownerOnly ? 'Commands that work' : 'What to try'),
        ownerOnly
          ? 'qpdf --decrypt input.pdf unlocked.pdf\n# qpdf uses the empty user password automatically\npdfcpu decrypt -upw "" input.pdf unlocked.pdf'
          : 'qpdf --password=THE_PASSWORD --decrypt input.pdf unlocked.pdf\n# without the password, brute force is the only route and browsers/printers will refuse instead',
        '',
        sub('Why this works'),
        '  An owner password only sets permission flags. The document key is wrapped with the empty user password, so any parser can unwrap it.',
        '  A user password wraps the same key with a real secret, which is why no tool can skip it.',
        '',
        sub('Reality checks'),
        '  Removing permissions is not decryption of a secret: the text was always readable to software.',
        '  A password-protected scan is different - the image data is inside the encrypted stream.',
        '  256-bit files sometimes refuse if the permissions dict is malformed; try pdfcpu or gs -dPDFSETTINGS=/prepress as a fallback.',
        '',
        sub('Before you unlock'),
        '  Only remove protection from documents you own or have clear permission to modify.',
        '  Bank statements, e-tickets and government PDFs are often owner-protected by design; unlocking them for personal use is normal, redistributing them is not.',
        '  Keep the locked original: some portals verify the file hash on upload.'
      ].join('\n');
    }
  });

  /* ================= PET CALCULATORS ================= */

  add({
    id: 'bird-cage-size-calculator',
    name: 'Bird Cage Size Calculator',
    group: 'Pet Calculators',
    desc: 'Scale a cage to the species and number of birds, with bar spacing, perch size and the flight-space maths.',
    fields: [
      { k: 'species', l: 'Species', t: 'select', v: 'cockatiel', o: ['budgerigar', 'lovebird', 'cockatiel', 'sun conure', 'african grey', 'cockatoo', 'canary or finch'], opts: ['budgerigar', 'lovebird', 'cockatiel', 'sun conure', 'african grey', 'cockatoo', 'canary or finch'] },
      { k: 'count', l: 'Number of birds', t: 'number', v: '2' },
      { k: 'hours', l: 'Hours outside the cage per day', t: 'number', v: '3' }
    ],
    run(v) {
      const SP = {
        budgerigar: { wing: 18, bar: '1.0-1.2 cm', w: 60, d: 45, h: 60, perch: '1.0-1.4 cm' },
        lovebird: { wing: 24, bar: '1.0-1.4 cm', w: 60, d: 50, h: 60, perch: '1.4-1.8 cm' },
        cockatiel: { wing: 30, bar: '1.2-1.6 cm', w: 75, d: 60, h: 75, perch: '1.8-2.2 cm' },
        'sun conure': { wing: 30, bar: '1.6-2.0 cm', w: 80, d: 65, h: 85, perch: '2.0-2.5 cm' },
        'african grey': { wing: 46, bar: '1.9-2.5 cm', w: 90, d: 75, h: 120, perch: '2.5-3.0 cm' },
        cockatoo: { wing: 60, bar: '2.0-2.8 cm', w: 120, d: 90, h: 150, perch: '3.0-4.0 cm' },
        'canary or finch': { wing: 20, bar: '0.9-1.2 cm', w: 60, d: 40, h: 45, perch: '0.8-1.2 cm' }
      };
      const sp = SP[String(v.species || 'cockatiel')] || SP.cockatiel;
      const count = clamp(Math.round(num(v.count, 1)), 1, 40);
      const hours = clamp(num(v.hours, 0), 0, 12);
      const flightFactor = hours >= 6 ? 1 : hours >= 3 ? 1.15 : 1.35;
      const addW = Math.round(sp.wing * 0.6) * (count - 1);
      const needW = Math.round(sp.w * flightFactor) + addW;
      const needD = Math.round(sp.d * flightFactor);
      const needH = Math.round(sp.h * (count > 1 ? 1 + 0.05 * (count - 1) : 1));
      const litres = needW * needD * needH / 1000;
      return [
        head('Cage sizing'),
        kv('Species', String(v.species || 'cockatiel') + '  (wingspan about ' + sp.wing + ' cm)'),
        kv('Birds', String(count)),
        kv('Out-of-cage time', hours + ' hours per day'),
        '',
        sub('Recommended minimum cage'),
        kv('Width (longest side)', needW + ' cm  (base ' + sp.w + ' cm, ' + (count > 1 ? '+ ' + addW + ' cm for the extra birds' : 'single bird') + ')'),
        kv('Depth', needD + ' cm'),
        kv('Height', needH + ' cm'),
        kv('Volume', nf(litres, 0) + ' litres'),
        kv('Floor area per bird', nf(safeDiv(needW * needD, count), 0) + ' cm2'),
        kv('Flight allowance', count > 1 ? 'at least 2 wing-lengths of clear width per bird' : 'at least 2 wing-lengths of clear width'),
        '',
        sub('Hardware'),
        kv('Bar spacing', sp.bar + '  (wider risks a head getting stuck)'),
        kv('Perch diameter', sp.perch),
        kv('Perches', 'at least 3 at different heights, natural wood for foot health'),
        '',
        sub('Placement'),
        '  Put the cage against a wall at chest height: birds feel safer with one solid side and a view of the room.',
        '  Keep it out of direct sun, draughts and the kitchen - non-stick fumes are fatal to birds.',
        '  Cover the cage for 10-12 hours of dark each night.',
        '',
        hours < 2 ? 'With under 2 hours outside the cage per day, buy the largest cage you can fit: the cage becomes the bird\'s whole world.' : 'Time outside the cage does not replace space inside it - both matter.',
        'Bar spacing and perch size matter more than volume for small species; a tall narrow cage is worse than a wide low one.'
      ].join('\n');
    }
  });

  add({
    id: 'cat-litter-box-calculator',
    name: 'Cat Litter Box Calculator',
    group: 'Pet Calculators',
    desc: 'Size litter boxes to the cat, work out how many you need, and estimate litter weight and monthly use.',
    fields: [
      { k: 'cats', l: 'Cats in the home', t: 'number', v: '2' },
      { k: 'len', l: 'Longest cat, nose to tail base (cm)', t: 'number', v: '45' },
      { k: 'depth', l: 'Litter depth (cm)', t: 'number', v: '8' },
      { k: 'type', l: 'Litter type', t: 'select', v: 'clumping clay', o: ['clumping clay', 'non-clumping clay', 'wood pellet', 'tofu', 'paper'], opts: ['clumping clay', 'non-clumping clay', 'wood pellet', 'tofu', 'paper'] },
      { k: 'scoop', l: 'Scoops per box per day', t: 'number', v: '2' }
    ],
    run(v) {
      const cats = clamp(Math.round(num(v.cats, 1)), 1, 20);
      const len = clamp(num(v.len, 45), 20, 90);
      const depth = clamp(num(v.depth, 8), 3, 20);
      const type = String(v.type || 'clumping clay');
      const scoop = clamp(num(v.scoop, 2), 1, 6);
      const density = { 'clumping clay': 0.85, 'non-clumping clay': 0.65, 'wood pellet': 0.6, tofu: 0.7, paper: 0.35 }[type] || 0.7;
      const boxes = cats + 1;
      const boxL = Math.ceil(len * 1.5);
      const boxW = Math.ceil(len * 1.1);
      const litres = boxL * boxW * depth / 1000;
      const kgPerBox = litres * density;
      const cycleDays = type === 'clumping clay' ? 21 : type === 'wood pellet' ? 14 : 10;
      const monthlyLitres = litres * boxes * (30 / cycleDays);
      return [
        head('Litter box plan'),
        kv('Cats', String(cats)),
        kv('Boxes needed', String(boxes) + '  (the rule is one per cat plus one)'),
        kv('Box size', boxL + ' x ' + boxW + ' cm  (1.5x the body length of ' + len + ' cm)'),
        kv('Litter depth', depth + ' cm  (enough to dig and cover)'),
        kv('Litter per box', nf(litres, 1) + ' L  =  ' + nf(kgPerBox, 1) + ' kg of ' + type),
        kv('Litter for all boxes', nf(litres * boxes, 0) + ' L  =  ' + nf(kgPerBox * boxes, 1) + ' kg'),
        '',
        sub('Ongoing use'),
        kv('Scooping', scoop + ' times per day per box  (' + scoop * boxes + ' total)'),
        kv('Full change', (type === 'clumping clay' ? 'every 3 weeks' : type === 'wood pellet' ? 'every 2 weeks' : 'every 10 days') + ' with daily scooping'),
        kv('Monthly litter', nf(monthlyLitres, 0) + ' L  =  ' + nf(monthlyLitres * density, 1) + ' kg'),
        kv('Yearly litter', nf(monthlyLitres * 12 * density, 0) + ' kg'),
        '',
        sub('Placement rules'),
        '  Spread the boxes: two boxes side by side count as one box to a cat.',
        '  Keep them away from food and water, and away from noisy appliances.',
        '  At least one box per floor in a multi-storey home.',
        cats > 3 ? '  With ' + cats + ' cats, add a second box on the main floor and one in a quiet room.' : '  Give every box an escape route - a box with one exit can be guarded.',
        '',
        sub('If a cat avoids the box'),
        '  An uncovered box is the default fix; most refusal is about smell, depth, or feeling trapped.',
        '  Sudden avoidance in an otherwise reliable cat is a vet question, especially in males - urinary blockages are urgent.',
        '  Unscented litter and a shallow entry help older cats with arthritis.'
      ].join('\n');
    }
  });

  add({
    id: 'cat-years-calculator',
    name: 'Cat Years to Human Years Calculator',
    group: 'Pet Calculators',
    desc: 'Convert a cat age into human years using the 15-24-4 curve, with life stage, check-up schedule and a table.',
    fields: [
      { k: 'age', l: 'Cat age (years)', t: 'number', v: '3' },
      { k: 'months', l: 'Extra months', t: 'number', v: '6' },
      { k: 'indoor', l: 'Indoor only', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] }
    ],
    run(v) {
      const years = Math.max(0, num(v.age, 0)) + Math.max(0, Math.min(11, num(v.months, 0))) / 12;
      if (years <= 0) return 'Enter the cat age in years (and optional extra months).';
      const human = years <= 1 ? years * 15 : years <= 2 ? 15 + (years - 1) * 9 : 24 + (years - 2) * 4;
      const stage = years <= 0.5 ? 'kitten (0-6 months)' : years <= 1 ? 'junior (6-12 months)' : years <= 2 ? 'young adult' : years <= 6 ? 'adult (prime)' : years <= 10 ? 'mature' : years <= 14 ? 'senior' : 'geriatric';
      const indoorBonus = String(v.indoor) === 'yes' ? 2 : 0;
      const rows = [0.5, 1, 2, 3, 5, 7, 10, 12, 15, 18, 20].map((a) => {
        const hy = a <= 1 ? a * 15 : a <= 2 ? 15 + (a - 1) * 9 : 24 + (a - 2) * 4;
        return [' ' + nf(a, 1) + ' yr', padL(nf(hy, 0), 6), ' ' + (a <= 0.5 ? 'kitten' : a <= 1 ? 'junior' : a <= 2 ? 'young adult' : a <= 6 ? 'adult' : a <= 10 ? 'mature' : a <= 14 ? 'senior' : 'geriatric')];
      });
      return [
        head('Cat age conversion'),
        kv('Cat age', nf(years, 2) + ' years  (' + nf(years * 12, 0) + ' months)'),
        kv('Human equivalent', nf(human, 1) + ' years'),
        kv('Life stage', stage),
        kv('Expected lifespan', (String(v.indoor) === 'yes' ? '14-18 years indoors' : '10-14 years with outdoor access')),
        kv('Share of life lived', pc(clamp(safeDiv(years, 14 + indoorBonus), 0, 1))),
        '',
        sub('Vet schedule for this stage'),
        '  ' + (years < 1 ? 'Kitten series: vaccinations at 8, 12 and 16 weeks, deworming every 2 weeks until 12 weeks, then monthly to 6 months.' : years < 7 ? 'Annual wellness check, rabies and core boosters per local schedule, dental check yearly.' : 'Twice-yearly check with blood work: kidney and thyroid values change quietly after 8 years.'),
        '  Weight trend matters more than a single weight - weigh monthly at home.',
        '',
        sub('Reference table'),
        tbl([['cat', 'human', 'stage']].concat(rows), [8, 7, 12]),
        '',
        'The formula used is the common veterinary rule: 15 human years for the first, 9 more for the second, then 4 per year.',
        'Indoor cats with good dental care regularly reach 18; the curve is an average, not a limit.'
      ].join('\n');
    }
  });

  add({
    id: 'chocolate-toxicity-calculator',
    name: 'Chocolate Toxicity Calculator',
    group: 'Pet Calculators',
    desc: 'Compare the theobromine dose from a chocolate type and amount against the dog toxicity thresholds, with vet guidance.',
    fields: [
      { k: 'weight', l: 'Dog weight (kg)', t: 'number', v: '12' },
      { k: 'type', l: 'Chocolate type', t: 'select', v: 'milk chocolate', o: ['white chocolate', 'milk chocolate', 'dark chocolate 70%', 'baking chocolate', 'cocoa powder'], opts: ['white chocolate', 'milk chocolate', 'dark chocolate 70%', 'baking chocolate', 'cocoa powder'] },
      { k: 'amount', l: 'Amount eaten (grams)', t: 'number', v: '50' },
      { k: 'hours', l: 'Hours since eaten', t: 'number', v: '1' }
    ],
    run(v) {
      const weight = clamp(num(v.weight, 10), 0.5, 90);
      const type = String(v.type || 'milk chocolate');
      const amount = clamp(num(v.amount, 0), 0, 5000);
      const hours = clamp(num(v.hours, 0), 0, 48);
      const MG = { 'white chocolate': 0.25, 'milk chocolate': 2.3, 'dark chocolate 70%': 5.5, 'baking chocolate': 16, 'cocoa powder': 26 };
      const perG = MG[type] || 2.3;
      if (!(amount > 0)) return 'Enter how much chocolate was eaten in grams (a standard bar is 100 g).';
      const mg = amount * perG;
      const mgkg = mg / weight;
      const band = mgkg < 20 ? 'below the mild threshold' : mgkg < 40 ? 'mild signs likely (stomach upset)' : mgkg < 60 ? 'cardiac signs likely - call a vet now' : 'seizure territory - emergency';
      const action = mgkg < 20 ? 'Watch for vomiting or restlessness for 12 hours; water available, no need to induce vomiting.'
        : mgkg < 40 ? 'Call your vet with the weight, product and time. Expect vomiting and diarrhoea; monitor for 12-24 hours.'
          : mgkg < 60 ? 'Go to the vet now. Theobromine half-life is 17 hours, so signs can last 24-72 hours.'
            : 'Emergency: go to the nearest 24-hour clinic immediately and take the wrapper with you.';
      const doseFor = (w, mgkgTarget) => nf(safeDiv(mgkgTarget * w, perG), 0);
      return [
        head('Chocolate toxicity check'),
        kv('Dog', nf(weight, 1) + ' kg'),
        kv('Chocolate', type + '  (' + nf(perG, 2) + ' mg theobromine per gram)'),
        kv('Amount', nf(amount, 0) + ' g'),
        kv('Time since eaten', nf(hours, 1) + ' h'),
        kv('Theobromine ingested', nf(mg, 0) + ' mg'),
        kv('Dose', nf(mgkg, 1) + ' mg per kg of body weight'),
        kv('Band', band),
        '',
        sub('Thresholds for this dog'),
        tbl([
          [' mild signs', ' 20 mg/kg', ' ' + doseFor(weight, 20) + ' g'],
          [' cardiac signs', ' 40 mg/kg', ' ' + doseFor(weight, 40) + ' g'],
          [' seizures', ' 60 mg/kg', ' ' + doseFor(weight, 60) + ' g']
        ], [16, 10, 12]),
        '',
        sub('What to do'),
        '  ' + action,
        '  Onset is usually 4-12 hours after eating; signs peak around 12-24 hours.',
        '  Symptoms: vomiting, restlessness, panting, pacing, racing heart, tremors, then seizures.',
        hours < 2 ? '  Within 2 hours, a vet may induce vomiting - never do this at home with hydrogen peroxide unless told to.' : '  After 2 hours, absorption is largely complete: treatment is supportive, so go to the vet rather than waiting.',
        '',
        sub('Watch out for'),
        '  White chocolate is mostly fat and sugar: theobromine risk is low, pancreatitis risk is real in a big portion.',
        '  Cocoa powder and baking chocolate are 7-10 times stronger than milk chocolate by weight.',
        '  Raisins, macadamias and xylitol in the same product are dangerous at far smaller doses than the chocolate itself.',
        '',
        'This is a dose calculation, not a diagnosis: when in doubt, call a vet or a pet poison helpline with the wrapper in hand.'
      ].join('\n');
    }
  });

  add({
    id: 'dog-food-calculator',
    name: 'Dog Food Calculator',
    group: 'Pet Calculators',
    desc: 'Turn body weight and activity into daily calories, grams, cups and a monthly cost for a given kibble.',
    fields: [
      { k: 'weight', l: 'Body weight (kg)', t: 'number', v: '22' },
      { k: 'stage', l: 'Life stage and activity', t: 'select', v: 'neutered adult', o: ['neutered adult', 'intact adult', 'light activity', 'weight loss', 'puppy under 4 months', 'puppy 4-12 months', 'senior'], opts: ['neutered adult', 'intact adult', 'light activity', 'weight loss', 'puppy under 4 months', 'puppy 4-12 months', 'senior'] },
      { k: 'kcal', l: 'Food energy (kcal per 100 g)', t: 'number', v: '360' },
      { k: 'price', l: 'Price per kg', t: 'number', v: '420' },
      { k: 'meals', l: 'Meals per day', t: 'number', v: '2' }
    ],
    run(v) {
      const w = clamp(num(v.weight, 10), 0.5, 100);
      const stage = String(v.stage || 'neutered adult');
      const kcal100 = clamp(num(v.kcal, 360), 200, 600);
      const price = clamp(num(v.price, 400), 20, 5000);
      const meals = clamp(Math.round(num(v.meals, 2)), 1, 5);
      const FACT = {
        'neutered adult': 1.6, 'intact adult': 1.8, 'light activity': 1.4, 'weight loss': 1.0,
        'puppy under 4 months': 3.0, 'puppy 4-12 months': 2.0, senior: 1.4
      };
      const f = FACT[stage] || 1.6;
      const rer = 70 * Math.pow(w, 0.75);
      const mer = rer * f;
      const grams = mer / (kcal100 / 100);
      const cups = grams / 110;
      const perDay = grams / 1000 * price;
      return [
        head('Daily food plan'),
        kv('Dog', nf(w, 1) + ' kg'),
        kv('Life stage', stage + '  (factor ' + nf(f, 1) + ' x RER)'),
        kv('Resting energy (RER)', nf(rer, 0) + ' kcal per day'),
        kv('Maintenance energy', nf(mer, 0) + ' kcal per day'),
        kv('Food', kcal100 + ' kcal per 100 g  (' + nf(kcal100 * 10, 0) + ' kcal per kg)'),
        '',
        sub('Daily amount'),
        kv('Grams per day', nf(grams, 0) + ' g'),
        kv('Cups per day', nf(cups, 1) + ' cups  (110 g per cup, weigh to be sure)'),
        kv('Per meal', nf(grams / meals, 0) + ' g across ' + meals + ' meals'),
        kv('Water', 'always available; expect roughly ' + nf(w * 50, 0) + ' ml per day'),
        '',
        sub('Cost'),
        kv('Per day', money(perDay)),
        kv('Per month', money(perDay * 30)),
        kv('Per year', money(perDay * 365)),
        kv('Bag size for 30 days', nf(grams * 30 / 1000, 1) + ' kg'),
        '',
        sub('Practical notes'),
        '  Treats should stay under 10% of daily calories: ' + nf(mer * 0.1, 0) + ' kcal, about ' + nf(mer * 0.1 / 4, 0) + ' small biscuits.',
        '  Weigh food with a kitchen scale - cup measures vary by 20% between brands and change the calorie intake.',
        '  Check body condition monthly: ribs easy to feel, waist visible from above. Adjust by 10% at a time.',
        stage === 'weight loss' ? '  For weight loss, target 1-2% of body weight lost per week and re-check with a vet.' : '  Transition foods over 7 days mixing old and new to avoid upset.',
        'Puppies under 4 months need their allowance split into 3-4 meals; the total above is still per day.'
      ].join('\n');
    }
  });

  add({
    id: 'dog-life-expectancy-calculator',
    name: 'Dog Life Expectancy Calculator',
    group: 'Pet Calculators',
    desc: 'Estimate remaining years and life stage from size, age and neuter status, with the screening schedule that fits.',
    fields: [
      { k: 'size', l: 'Adult size', t: 'select', v: 'medium (10-25 kg)', o: ['toy (under 5 kg)', 'small (5-10 kg)', 'medium (10-25 kg)', 'large (25-45 kg)', 'giant (over 45 kg)'], opts: ['toy (under 5 kg)', 'small (5-10 kg)', 'medium (10-25 kg)', 'large (25-45 kg)', 'giant (over 45 kg)'] },
      { k: 'age', l: 'Current age (years)', t: 'number', v: '4' },
      { k: 'sex', l: 'Sex', t: 'select', v: 'female', o: ['female', 'male'], opts: ['female', 'male'] },
      { k: 'neutered', l: 'Neutered / spayed', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] }
    ],
    run(v) {
      const size = String(v.size || 'medium (10-25 kg)');
      const age = clamp(num(v.age, 1), 0, 25);
      const female = String(v.sex) === 'female';
      const neutered = String(v.neutered) === 'yes';
      const BASE = { 'toy (under 5 kg)': 15, 'small (5-10 kg)': 14, 'medium (10-25 kg)': 12.5, 'large (25-45 kg)': 11, 'giant (over 45 kg)': 9 };
      const base = BASE[size] || 12.5;
      const adj = (female ? 0.6 : 0) + (neutered ? 0.8 : 0);
      const exp = base + adj;
      const remaining = Math.max(0, exp - age);
      const lived = clamp(safeDiv(age, exp), 0, 1.2);
      const stage = age < 0.5 ? 'puppy' : age < 1 ? 'junior' : age < 0.5 * exp ? 'adult' : age < 0.75 * exp ? 'mature' : age < 0.9 * exp ? 'senior' : 'geriatric';
      return [
        head('Life expectancy estimate'),
        kv('Size class', size),
        kv('Current age', nf(age, 1) + ' years'),
        kv('Sex / neuter', (female ? 'female' : 'male') + ', ' + (neutered ? 'neutered' : 'entire')),
        kv('Typical lifespan for this profile', nf(exp, 1) + ' years'),
        kv('Remaining estimate', nf(remaining, 1) + ' years'),
        kv('Share of life lived', pc(lived)),
        kv('Life stage', stage),
        kv('Human equivalent today', nf(age <= 2 ? age * 12.5 : 24 + (age - 2) * (size.indexOf('giant') === 0 ? 7 : size.indexOf('large') === 0 ? 6 : size.indexOf('medium') === 0 ? 5 : 4), 0) + ' years'),
        '',
        sub('Screening by stage'),
        '  ' + (age < 1 ? 'Puppy: vaccination series, deworming, microchip, and a hip and knee check for large breeds.'
          : age < 4 ? 'Adult: annual wellness exam, dental check, weight and body condition every 3 months.'
            : age < 7 ? 'Mature: annual blood panel, watch weight and joint stiffness.'
              : 'Senior: twice-yearly exam with blood and urine, blood pressure, and a dental plan.'),
        '  ' + (size.indexOf('large') === 0 || size.indexOf('giant') === 0 ? 'Large and giant breeds: screen hips, elbows and heart earlier - 4-5 years for DCM in predisposed breeds.' : 'Small breeds: dental disease and patellar luxation are the common issues after 6 years.'),
        '',
        sub('What moves the number'),
        '  Body condition: lean dogs live 1-2 years longer on average than overweight ones.',
        '  Dental care and annual bloodwork catch the treatable things early.',
        '  Neutering adds about a year on average; the timing matters more for large breeds.',
        '',
        'This is a population average, not a prediction for one dog - breed, genetics and luck dominate from here.'
      ].join('\n');
    }
  });

  add({
    id: 'dog-years-calculator',
    name: 'Dog Years to Human Years Calculator',
    group: 'Pet Calculators',
    desc: 'Convert dog age to human years with the 15-24 curve, the log formula and a size-aware table side by side.',
    fields: [
      { k: 'age', l: 'Dog age (years)', t: 'number', v: '5' },
      { k: 'months', l: 'Extra months', t: 'number', v: '6' },
      { k: 'size', l: 'Adult size', t: 'select', v: 'medium (10-25 kg)', o: ['small (under 10 kg)', 'medium (10-25 kg)', 'large (25-45 kg)', 'giant (over 45 kg)'], opts: ['small (under 10 kg)', 'medium (10-25 kg)', 'large (25-45 kg)', 'giant (over 45 kg)'] }
    ],
    run(v) {
      const years = Math.max(0, num(v.age, 0)) + Math.max(0, Math.min(11, num(v.months, 0))) / 12;
      if (years <= 0) return 'Enter the dog age in years (and optional extra months).';
      const size = String(v.size || 'medium (10-25 kg)');
      const STEP = { 'small (under 10 kg)': 4, 'medium (10-25 kg)': 5, 'large (25-45 kg)': 6, 'giant (over 45 kg)': 7 }[size] || 5;
      const curve = years <= 1 ? years * 15 : years <= 2 ? 15 + (years - 1) * 9 : 24 + (years - 2) * STEP;
      const logf = 16 * Math.log(years) + 31;
      const stage = years < 0.5 ? 'puppy' : years < 1 ? 'junior' : years < 2 ? 'adolescent' : years < 4 ? 'adult' : years < 7 ? 'mature' : years < 10 ? 'senior' : 'geriatric';
      const rows = [0.5, 1, 2, 3, 5, 7, 9, 11, 13].map((a) => {
        const c = a <= 1 ? a * 15 : a <= 2 ? 15 + (a - 1) * 9 : 24 + (a - 2) * STEP;
        return [' ' + nf(a, 1) + ' yr', padL(nf(c, 0), 6), padL(nf(16 * Math.log(a) + 31, 0), 6)];
      });
      return [
        head('Dog age conversion'),
        kv('Dog age', nf(years, 2) + ' years  (' + nf(years * 12, 0) + ' months)'),
        kv('Size class', size),
        kv('Human years (15-24-' + STEP + ' curve)', nf(curve, 1)),
        kv('Human years (log formula)', nf(logf, 1) + '   =  16 x ln(age) + 31'),
        kv('Difference between methods', nf(Math.abs(curve - logf), 1) + ' years'),
        kv('Life stage', stage),
        '',
        sub('Reference table'),
        tbl([['dog', 'curve', 'log']].concat(rows), [8, 7, 7]),
        '',
        sub('Why the two differ'),
        '  The log formula comes from a DNA-methylation study and fits the first two years less precisely.',
        '  The curve method is the one vets use for a quick answer and matches the ageing pace of the size class.',
        '  Small dogs age slower after maturity; giant breeds age faster, which is why the step changes with size.',
        '',
        sub('Care at this stage'),
        '  ' + (years < 1 ? 'Vaccination series, socialisation window before 16 weeks, and chew-safe toys.' : years < 7 ? 'Annual check, dental care, weight control - the cheapest longevity intervention there is.' : 'Twice-yearly checks, joint support, and easier access to food and bedding.'),
        '  ' + (years > 7 ? 'Watch for cloudy eyes, night restlessness, and house-training slips: all treatable if raised early.' : 'Keep nails short and weight stable; both prevent joint problems later.'),
        '',
        'A dog\'s first year covers a lot of development, which is why the first two years climb steeply and later years add steadily.'
      ].join('\n');
    }
  });
})();
