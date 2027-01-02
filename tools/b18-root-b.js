(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B18_HELPERS;
  const add = window.B18_ADD;
  const G = 'Dev & Web Utils B (B18)';

  /* ============================================================
     Local toolkit: small, dependency-free helpers used by the
     generators below. Everything runs in the page, nothing is
     fetched or uploaded.
     ============================================================ */

  const S = (x) => (x == null ? '' : String(x));
  const T = (x) => S(x).trim();
  const padTo = (s, w, ch) => {
    s = S(s);
    const fill = S(ch || ' ');
    return s.length >= w ? s : s + repeatStr(fill, w - s.length);
  };
  const padStartTo = (s, w, ch) => {
    s = S(s);
    const fill = S(ch || ' ');
    return s.length >= w ? s : repeatStr(fill, w - s.length) + s;
  };
  const repeatStr = (s, n) => {
    let o = '';
    for (let i = 0; i < Math.max(0, Math.floor(n)); i++) o += s;
    return o;
  };
  const cut = (s, n) => {
    s = S(s);
    if (n <= 0) return '';
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  };
  const rawLines = (s) => S(s).replace(/\r\n?/g, '\n').split('\n');
  const filled = (s) => rawLines(s).map((l) => l.trim()).filter(Boolean);
  const pipeRows = (s) => filled(s).map((l) => l.split('|').map((c) => c.trim()));
  const sumOf = (a) => a.reduce((x, y) => x + y, 0);
  const avgOf = (a) => (a.length ? sumOf(a) / a.length : 0);
  const uniq = (a) => Array.from(new Set(a));
  const one = (x) => (Number.isFinite(x) ? x : 0);
  const money = (x, cur) => {
    const v = one(x);
    const sign = v < 0 ? '-' : '';
    const body = Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
    return sign + S(cur || '₹') + body;
  };
  const pctOf = (x, d) => (Number.isFinite(x) ? x.toFixed(d == null ? 1 : d) : '0.0') + '%';
  const slug = (s) => T(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const table = (headRow, body) => {
    const rows = [headRow.map(S)].concat(body.map((r) => r.map(S)));
    const widths = headRow.map((_, i) => Math.max.apply(null, rows.map((r) => S(r[i]).length)));
    const line = (r) => r.map((c, i) => padTo(c, widths[i])).join('  ').replace(/\s+$/, '');
    return [line(rows[0]), widths.map((w) => repeatStr('-', Math.max(2, w))).join('  '),].concat(rows.slice(1).map(line)).join('\n');
  };
  const titleBlock = (t) => T(t).toUpperCase() + '\n' + repeatStr('=', Math.min(64, Math.max(8, T(t).length)));
  const bytesLen = (s) => utf8(S(s)).length;
  const kBytes = (n) => {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let v = Math.max(0, one(n));
    let i = 0;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return (i === 0 ? v.toFixed(0) : v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : 2)) + ' ' + units[i];
  };
  const clampInt = (x, lo, hi) => Math.round(clamp(num(x, lo), lo, hi));
  const asciiBar = (x, max, width) => {
    const w = Math.max(1, Math.floor(width || 18));
    const filledN = Math.round(clamp(safeDiv(one(x), one(max) || 1, 0), 0, 1) * w);
    return repeatStr('█', filledN) + repeatStr('·', w - filledN);
  };

  /* ---------- UTF-8 ---------- */
  const utf8 = (s) => {
    const out = [];
    const str = S(s);
    for (let i = 0; i < str.length; i++) {
      let c = str.codePointAt(i);
      if (c > 0xffff) i++;
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return new Uint8Array(out);
  };
  const fromUtf8 = (u8) => {
    let out = '';
    for (let i = 0; i < u8.length;) {
      const b = u8[i];
      if (b < 0x80) { out += String.fromCharCode(b); i++; }
      else if (b < 0xe0 && i + 1 < u8.length) { out += String.fromCharCode(((b & 31) << 6) | (u8[i + 1] & 63)); i += 2; }
      else if (b < 0xf0 && i + 2 < u8.length) { out += String.fromCharCode(((b & 15) << 12) | ((u8[i + 1] & 63) << 6) | (u8[i + 2] & 63)); i += 3; }
      else if (i + 3 < u8.length) {
        const cp = ((b & 7) << 18) | ((u8[i + 1] & 63) << 12) | ((u8[i + 2] & 63) << 6) | (u8[i + 3] & 63);
        out += String.fromCodePoint(cp);
        i += 4;
      } else { out += '?'; i = u8.length; }
    }
    return out;
  };

  /* ---------- base64 ---------- */
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const b64 = (u8) => {
    let out = '';
    for (let i = 0; i < u8.length; i += 3) {
      const a = u8[i];
      const b = i + 1 < u8.length ? u8[i + 1] : 0;
      const c = i + 2 < u8.length ? u8[i + 2] : 0;
      const trip = (a << 16) | (b << 8) | c;
      out += B64[(trip >> 18) & 63] + B64[(trip >> 12) & 63];
      out += i + 1 < u8.length ? B64[(trip >> 6) & 63] : '=';
      out += i + 2 < u8.length ? B64[trip & 63] : '=';
    }
    return out;
  };
  const unb64 = (str) => {
    const clean = S(str).replace(/[^A-Za-z0-9+/=]/g, '');
    const out = [];
    let buf = 0;
    let bits = 0;
    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === '=') break;
      const idx = B64.indexOf(ch);
      if (idx < 0) continue;
      buf = (buf << 6) | idx;
      bits += 6;
      if (bits >= 8) {
        bits -= 8;
        out.push((buf >> bits) & 255);
        buf &= (1 << bits) - 1;
      }
    }
    return new Uint8Array(out);
  };
  const catBytes = (list) => {
    const total = list.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    list.forEach((a) => { out.set(a, off); off += a.length; });
    return out;
  };
  const hexOf = (u8) => Array.prototype.map.call(u8, (b) => b.toString(16).padStart(2, '0')).join('');
  const bytesOfHex = (h) => {
    const clean = S(h).replace(/[^0-9a-fA-F]/g, '');
    const out = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.substr(i * 2, 2), 16);
    return out;
  };

  /* ---------- checksums ---------- */
  const CRC_T = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();
  const crc32 = (u8) => {
    let c = 0xffffffff;
    for (let i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const sha1 = (bytes) => {
    const bitLen = bytes.length * 8;
    const padLen = (((bytes.length + 9 + 63) >> 6) << 6);
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 4294967296));
    dv.setUint32(padLen - 4, bitLen >>> 0);
    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const w = new Uint32Array(80);
    for (let off = 0; off < buf.length; off += 64) {
      for (let j = 0; j < 16; j++) w[j] = dv.getUint32(off + j * 4);
      for (let j = 16; j < 80; j++) {
        const x = w[j - 3] ^ w[j - 8] ^ w[j - 14] ^ w[j - 16];
        w[j] = (x << 1) | (x >>> 31);
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let j = 0; j < 80; j++) {
        let f, k;
        if (j < 20) { f = (b & c) | (~b & d); k = 0x5a827999; }
        else if (j < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (j < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        const tmp = (((a << 5) | (a >>> 27)) + f + e + k + w[j]) >>> 0;
        e = d; d = c; c = ((b << 30) | (b >>> 2)) >>> 0; b = a; a = tmp;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    const out = new Uint8Array(20);
    const ov = new DataView(out.buffer);
    [h0, h1, h2, h3, h4].forEach((h, i) => ov.setUint32(i * 4, h));
    return out;
  };
  const K256 = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const sha256 = (bytes) => {
    const bitLen = bytes.length * 8;
    const padLen = (((bytes.length + 9 + 63) >> 6) << 6);
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 4294967296));
    dv.setUint32(padLen - 4, bitLen >>> 0);
    const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Uint32Array(64);
    const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;
    for (let off = 0; off < buf.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
        const s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
      for (let i = 0; i < 64; i++) {
        const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = ((e & f) ^ (~e & g)) >>> 0;
        const t1 = (k + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const t2 = (S0 + maj) >>> 0;
        k = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h[0] = (h[0] + a) >>> 0; h[1] = (h[1] + b) >>> 0; h[2] = (h[2] + c) >>> 0; h[3] = (h[3] + d) >>> 0;
      h[4] = (h[4] + e) >>> 0; h[5] = (h[5] + f) >>> 0; h[6] = (h[6] + g) >>> 0; h[7] = (h[7] + k) >>> 0;
    }
    const out = new Uint8Array(32);
    const ov = new DataView(out.buffer);
    h.forEach((x, i) => ov.setUint32(i * 4, x));
    return out;
  };
  const b64url = (u8) => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  /* ---------- colours ---------- */
  const hex2rgb = (h) => {
    let s = T(h).replace(/^#/, '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (!/^[0-9a-fA-F]{6}$/.test(s)) s = '4f46e5';
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map((x) => clamp(Math.round(one(x)), 0, 255).toString(16).padStart(2, '0')).join('');
  const rgb2hsl = (rgb) => {
    const r = rgb[0] / 255, g = rgb[1] / 255, b = rgb[2] / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const l = (mx + mn) / 2;
    let h = 0, s = 0;
    const d = mx - mn;
    if (d > 0) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s * 100, l * 100];
  };
  const hsl2rgb = (h, s, l) => {
    const hh = ((one(h) % 360) + 360) % 360;
    const ss = clamp(one(s), 0, 100) / 100;
    const ll = clamp(one(l), 0, 100) / 100;
    const c = (1 - Math.abs(2 * ll - 1)) * ss;
    const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
    const m = ll - c / 2;
    let r = 0, g = 0, b = 0;
    if (hh < 60) { r = c; g = x; }
    else if (hh < 120) { r = x; g = c; }
    else if (hh < 180) { g = c; b = x; }
    else if (hh < 240) { g = x; b = c; }
    else if (hh < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
  };
  const lumOf = (rgb) => {
    const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  };
  const contrastOf = (a, b) => {
    const l1 = lumOf(a), l2 = lumOf(b);
    const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return safeDiv(hi + 0.05, lo + 0.05, 1);
  };
  const mixHex = (h1, h2, t) => {
    const a = hex2rgb(h1), b = hex2rgb(h2);
    const k = clamp(one(t), 0, 1);
    return rgb2hex(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  };

  /* ---------- seeded random ---------- */
  const makeRng = (seed) => {
    let a = (Math.floor(Math.abs(num(seed, 1))) || 1) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];

  /* ---------- dates ---------- */
  const parseDT = (s) => {
    const m = S(s).match(/(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (!m) return null;
    const y = +m[1], mo = clamp(+m[2], 1, 12), d = clamp(+m[3], 1, 31);
    const h = clamp(+(m[4] || 0), 0, 23), mi = clamp(+(m[5] || 0), 0, 59);
    return { y, mo, d, h, mi, min: Math.floor(Date.UTC(y, mo - 1, d, h, mi) / 60000) };
  };
  const two = (n) => padStartTo(String(Math.floor(Math.abs(one(n)))), 2, '0');
  const utcStamp = (dt, offMin) => {
    const d = new Date(Date.UTC(dt.y, dt.mo - 1, dt.d, dt.h, dt.mi) - one(offMin) * 60000);
    return String(d.getUTCFullYear()) + two(d.getUTCMonth() + 1) + two(d.getUTCDate()) + 'T' +
      two(d.getUTCHours()) + two(d.getUTCMinutes()) + two(d.getUTCSeconds()) + 'Z';
  };
  const addMinutes = (dt, mins) => {
    const d = new Date(Date.UTC(dt.y, dt.mo - 1, dt.d, dt.h, dt.mi) + Math.round(one(mins)) * 60000);
    return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() };
  };
  const hhmm = (dt) => two(dt.h) + ':' + two(dt.mi);

  /* ---------- zip writer (store method) ---------- */
  const zipStore = (entries, dateObj) => {
    const dt = dateObj || { y: 2027, mo: 1, d: 2, h: 9, mi: 0 };
    const dosT = ((dt.h & 31) << 11) | ((dt.mi & 63) << 5) | 0;
    const dosD = (((dt.y - 1980) & 127) << 9) | ((dt.mo & 15) << 5) | (dt.d & 31);
    const local = [];
    const central = [];
    let offset = 0;
    entries.forEach((e) => {
      const nameBytes = utf8(e.name);
      const data = e.data instanceof Uint8Array ? e.data : utf8(S(e.data));
      const crc = crc32(data);
      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosT, true);
      lv.setUint16(12, dosD, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lh.set(nameBytes, 30);
      local.push(lh, data);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosT, true);
      cv.setUint16(14, dosD, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      central.push(ch);
      offset += lh.length + data.length;
    });
    const cd = catBytes(central);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cd.length, true);
    ev.setUint32(16, offset, true);
    return { bytes: catBytes(local.concat([cd, eocd])), central: cd, cdOffset: offset };
  };
  const zipRead = (u8) => {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let p = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65558); i--) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) { p = i; break; }
    }
    if (p < 0) return null;
    const total = dv.getUint16(p + 10, true);
    let off = dv.getUint32(p + 16, true);
    const list = [];
    for (let i = 0; i < total; i++) {
      if (off + 46 > u8.length || dv.getUint32(off, true) !== 0x02014b50) break;
      const method = dv.getUint16(off + 10, true);
      const crc = dv.getUint32(off + 16, true);
      const comp = dv.getUint32(off + 20, true);
      const raw = dv.getUint32(off + 24, true);
      const nl = dv.getUint16(off + 28, true);
      const el = dv.getUint16(off + 30, true);
      const cl = dv.getUint16(off + 32, true);
      const name = fromUtf8(u8.subarray(off + 46, off + 46 + nl));
      const lo = dv.getUint32(off + 42, true);
      let dataStart = -1;
      if (lo + 30 <= u8.length && dv.getUint32(lo, true) === 0x04034b50) {
        dataStart = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      }
      list.push({ name, method, crc, comp, raw, dataStart });
      off += 46 + nl + el + cl;
    }
    return list;
  };
  const zipExtract = (u8, entry) => {
    if (!entry || entry.method !== 0 || entry.dataStart < 0) return null;
    if (entry.dataStart + entry.comp > u8.length) return null;
    return u8.subarray(entry.dataStart, entry.dataStart + entry.comp);
  };

  /* ---------- tar writer (ustar) ---------- */
  const tarStore = (entries, mtimeMs) => {
    const octal = (n, len) => {
      const digits = Math.max(0, Math.floor(one(n))).toString(8);
      return padStartTo(digits, len - 1, '0') + '\0';
    };
    const chunks = [];
    entries.forEach((e) => {
      const data = e.data instanceof Uint8Array ? e.data : utf8(S(e.data));
      const header = new Uint8Array(512);
      const put = (str, off, len) => {
        const b = utf8(S(str)).subarray(0, len);
        header.set(b, off);
      };
      put(e.name, 0, 100);
      put(octal(420, 8), 100, 8);
      put(octal(0, 8), 108, 8);
      put(octal(0, 8), 116, 8);
      put(octal(data.length, 12), 124, 12);
      put(octal(mtimeMs / 1000, 12), 136, 12);
      header.fill(32, 148, 156);
      header[156] = 48;
      put('ustar', 257, 6);
      put('00', 263, 2);
      put(e.owner || 'studio', 265, 32);
      put(e.group || 'studio', 297, 32);
      put(octal(0, 8), 329, 8);
      put(octal(0, 8), 337, 8);
      let checksum = 0;
      for (let i = 0; i < 512; i++) checksum += header[i];
      put(padStartTo(checksum.toString(8), 6, '0') + '\0 ', 148, 8);
      chunks.push(header, data);
      const rem = data.length % 512;
      if (rem) chunks.push(new Uint8Array(512 - rem));
    });
    chunks.push(new Uint8Array(1024));
    return catBytes(chunks);
  };

  /* ---------- csv ---------- */
  const parseCsv = (text, delim) => {
    const d = S(delim || ',');
    const rows = [];
    let row = [];
    let cell = '';
    let quoted = false;
    const src = S(text).replace(/\r\n?/g, '\n');
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (quoted) {
        if (c === '"') {
          if (src[i + 1] === '"') { cell += '"'; i++; }
          else quoted = false;
        } else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === d) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => T(x) !== ''));
  };
  const csvEscape = (s) => {
    const v = S(s);
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };

  /* ---------- mini YAML (block maps, scalars, short lists) ---------- */
  const yamlLines = (text) => {
    const out = [];
    rawLines(text).forEach((line) => {
      const noComment = line.replace(/(^|\s)#.*$/, '');
      if (!T(noComment)) return;
      const indent = noComment.match(/^\s*/)[0].replace(/\t/g, '  ').length;
      out.push({ indent, text: T(noComment) });
    });
    return out;
  };
  const scalar = (raw) => {
    const v = T(raw);
    if (v === '' || v === '~' || /^null$/i.test(v)) return null;
    if (/^(true|yes|on)$/i.test(v)) return true;
    if (/^(false|no|off)$/i.test(v)) return false;
    if (/^-?\d+$/.test(v)) return parseInt(v, 10);
    if (/^-?\d*\.\d+$/.test(v)) return parseFloat(v);
    if (/^"(.*)"$/.test(v)) return v.slice(1, -1).replace(/\\"/g, '"');
    if (/^'(.*)'$/.test(v)) return v.slice(1, -1).replace(/''/g, "'");
    return v;
  };
  const parseYaml = (text) => {
    const rows = yamlLines(text);
    if (!rows.length) return {};
    let idx = 0;
    const parseBlock = (indent) => {
      if (idx >= rows.length) return null;
      if (rows[idx].text.charAt(0) === '-') {
        const arr = [];
        while (idx < rows.length && rows[idx].indent === indent && rows[idx].text.charAt(0) === '-') {
          const rest = T(rows[idx].text.slice(1));
          idx++;
          if (!rest) {
            if (idx < rows.length && rows[idx].indent > indent) arr.push(parseBlock(rows[idx].indent));
            else arr.push(null);
          } else if (rest.indexOf(':') > 0 && rest.indexOf(': ') > 0 || /^[^:\s]+:\s*$/.test(rest)) {
            const obj = {};
            const ci = rest.indexOf(':');
            const key = T(rest.slice(0, ci));
            const val = T(rest.slice(ci + 1));
            obj[key] = val ? scalar(val) : null;
            if (idx < rows.length && rows[idx].indent > indent) {
              const child = parseBlock(rows[idx].indent);
              if (child && typeof child === 'object' && !Array.isArray(child)) Object.assign(obj, child);
              else if (child !== null) obj[key] = child;
            }
            arr.push(obj);
          } else arr.push(scalar(rest));
        }
        return arr;
      }
      const obj = {};
      while (idx < rows.length && rows[idx].indent === indent && rows[idx].text.charAt(0) !== '-') {
        const line = rows[idx].text;
        const ci = line.indexOf(':');
        if (ci < 0) { idx++; continue; }
        const key = T(line.slice(0, ci));
        const rest = T(line.slice(ci + 1));
        idx++;
        if (rest === '' || rest === '|' || rest === '>') {
          if (idx < rows.length && rows[idx].indent > indent) obj[key] = parseBlock(rows[idx].indent);
          else obj[key] = rest === '' ? null : '';
        } else if (rest.charAt(0) === '[' && rest.charAt(rest.length - 1) === ']') {
          obj[key] = rest.slice(1, -1).split(',').map((x) => scalar(x)).filter((x) => x !== '');
        } else obj[key] = scalar(rest);
      }
      return obj;
    };
    return parseBlock(rows[0].indent);
  };
  const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const yamlDump = (val) => {
    const emit = (v, ind) => {
      const out = [];
      if (Array.isArray(v)) {
        if (!v.length) return [ind + '[]'];
        v.forEach((item) => {
          if ((isMap(item) && Object.keys(item).length) || (Array.isArray(item) && item.length)) {
            const child = emit(item, ind + '  ');
            out.push(ind + '- ' + child[0].slice(ind.length + 2));
            for (let i = 1; i < child.length; i++) out.push(child[i]);
          } else out.push(ind + '- ' + yamlScalar(item));
        });
        return out;
      }
      if (isMap(v)) {
        const keys = Object.keys(v);
        if (!keys.length) return [ind + '{}'];
        keys.forEach((k) => {
          const child = v[k];
          if ((isMap(child) && Object.keys(child).length) || (Array.isArray(child) && child.length)) {
            out.push(ind + yamlKey(k) + ':');
            emit(child, ind + '  ').forEach((l) => out.push(l));
          } else if (Array.isArray(child)) out.push(ind + yamlKey(k) + ': []');
          else out.push(ind + yamlKey(k) + ': ' + yamlScalar(child));
        });
        return out;
      }
      return [ind + yamlScalar(v)];
    };
    return emit(val, '').join('\n');
  };
  const yamlScalar = (v) => {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'boolean' || typeof v === 'number') return String(v);
    const s = S(v);
    if (s === '') return "''";
    if (/^-?\d+(\.\d+)?$/.test(s) || /^(true|false|null|yes|no|on|off)$/i.test(s)) return JSON.stringify(s);
    return /^[A-Za-z0-9_./@-]+$/.test(s) ? s : JSON.stringify(s);
  };
  const yamlKey = (k) => (/^[A-Za-z0-9_-]+$/.test(k) ? k : JSON.stringify(k));

  /* ---------- static sample payloads ---------- */
  const sampleSqliteHex = (() => {
    const b = new Uint8Array(100);
    b.set(utf8('SQLite format 3\0'), 0);
    const dv = new DataView(b.buffer);
    dv.setUint16(16, 4096);
    b[18] = 1; b[19] = 1; b[20] = 0; b[21] = 64; b[22] = 32; b[23] = 32;
    dv.setUint32(24, 7);
    dv.setUint32(28, 12);
    dv.setUint32(32, 0);
    dv.setUint32(36, 0);
    dv.setUint32(40, 3);
    dv.setUint32(44, 4);
    dv.setUint32(48, 0);
    dv.setUint32(52, 0);
    dv.setUint32(56, 1);
    dv.setUint32(60, 0);
    dv.setUint32(64, 0);
    dv.setUint32(68, 0);
    dv.setUint32(92, 7);
    dv.setUint32(96, 3045001);
    return hexOf(b);
  })();
  const sampleZipB64 = (() => {
    const z = zipStore([
      { name: 'readme.txt', data: 'SplitCraft Studio sample archive.\nEverything is stored, not compressed.\n' },
      { name: 'notes/todo.txt', data: 'review pull request\nship release 2.4\narchive old exports\n' },
      { name: 'data/rates.csv', data: 'item,price\noak plank,240\nbrass hinge,95\n' }
    ], { y: 2027, mo: 1, d: 2, h: 9, mi: 30 });
    return b64(z.bytes);
  })();
  const sampleEd25519Pub = (() => {
    const type = utf8('ssh-ed25519');
    const key = new Uint8Array(32);
    for (let i = 0; i < 32; i++) key[i] = (i * 37 + 11) & 255;
    const head = new Uint8Array(4);
    new DataView(head.buffer).setUint32(0, type.length);
    const klen = new Uint8Array(4);
    new DataView(klen.buffer).setUint32(0, key.length);
    return 'ssh-ed25519 ' + b64(catBytes([head, type, klen, key])) + ' studio@splitcraft';
  })();


  /* ---------- shared structural helpers ---------- */

  const hashStr = (s) => {
    let h = 2166136261;
    const str = S(s);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  const fromMins = (m) => two(Math.floor(one(m) / 60)) + ':' + two(Math.floor(one(m) % 60));

  const parseXmlLite = (text) => {
    const root = { name: '#root', attrs: {}, children: [], text: '', parent: null };
    const stack = [root];
    const tokens = S(text).replace(/<!--[\s\S]*?-->/g, '').match(/<[^>]+>|[^<]+/g) || [];
    tokens.forEach((tok) => {
      if (tok.slice(0, 2) === '<?' || tok.slice(0, 2) === '<!') return;
      if (tok.slice(0, 2) === '</') {
        if (stack.length > 1) stack.pop();
        return;
      }
      if (tok.charAt(0) === '<') {
        const selfClose = /\/>$/.test(tok);
        const body = tok.slice(1, selfClose ? -2 : -1);
        const nm = body.match(/^([^\s/>]+)/);
        if (!nm) return;
        const node = { name: nm[1], attrs: {}, children: [], text: '', parent: stack[stack.length - 1] };
        const attrRe = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        let m;
        while ((m = attrRe.exec(body))) node.attrs[m[1]] = m[2] !== undefined ? m[2] : m[3];
        stack[stack.length - 1].children.push(node);
        if (!selfClose) stack.push(node);
        return;
      }
      const txt = T(tok);
      if (txt) stack[stack.length - 1].text += (stack[stack.length - 1].text ? ' ' : '') + txt;
    });
    return root;
  };
  const deepText = (node) => {
    let out = node.text || '';
    node.children.forEach((c) => { const t = deepText(c); if (t) out += (out ? ' ' : '') + t; });
    return out;
  };
  const splitXPath = (p) => {
    const out = [];
    let cur = '';
    let depth = 0;
    let quote = '';
    for (let i = 0; i < p.length; i++) {
      const ch = p[i];
      if (quote) {
        cur += ch;
        if (ch === quote) quote = '';
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; cur += ch; continue; }
      if (ch === '[') depth++;
      if (ch === ']') depth = Math.max(0, depth - 1);
      if (ch === '/' && depth === 0) { if (cur) out.push(cur); cur = ''; continue; }
      cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  };
  const nodePath = (node) => {
    const parts = [];
    let n = node;
    while (n && n.name !== '#root') {
      const parent = n.parent;
      if (!parent) break;
      const same = parent.children.filter((c) => c.name === n.name);
      parts.unshift(n.name + (same.length > 1 ? '[' + (same.indexOf(n) + 1) + ']' : ''));
      n = parent;
    }
    return '/' + parts.join('/');
  };

  const gqlTokens = (src) => {
    const toks = [];
    const s = S(src);
    let i = 0;
    const punct = '{}()[]:=@!$|&';
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === ',') { toks.push(','); i++; continue; }
      if (c === '#') { while (i < s.length && s[i] !== '\n') i++; continue; }
      if (s.slice(i, i + 3) === '"""') {
        const end = s.indexOf('"""', i + 3);
        const stop = end < 0 ? s.length : end + 3;
        toks.push(s.slice(i, stop));
        i = stop;
        continue;
      }
      if (c === '"') {
        let j = i + 1;
        while (j < s.length && s[j] !== '"') { if (s[j] === '\\') j++; j++; }
        toks.push(s.slice(i, Math.min(s.length, j + 1)));
        i = j + 1;
        continue;
      }
      if (s.slice(i, i + 3) === '...') { toks.push('...'); i += 3; continue; }
      if (punct.indexOf(c) >= 0) { toks.push(c); i++; continue; }
      let j = i;
      while (j < s.length && !/[\s,{}()[\]:=@!$|&"#]/.test(s[j])) j++;
      if (j === i) { i++; continue; }
      toks.push(s.slice(i, j));
      i = j;
    }
    return toks;
  };
  const gqlJoin = (parts) => {
    let out = '';
    parts.forEach((t) => {
      if (t === ',') { out = out.replace(/\s+$/, '') + ', '; return; }
      if (t === ':') { out = out.replace(/\s+$/, '') + ': '; return; }
      if (t === ')' || t === ']') { out = out.replace(/\s+$/, '') + t; return; }
      if (t === '(' || t === '[') { out = out.replace(/\s+$/, '') + t; return; }
      if (t === '=') { out = out.replace(/\s+$/, '') + ' = '; return; }
      if (t === '!') { out = out.replace(/\s+$/, '') + '!'; return; }
      if (t === '$') { out += (out && !/[\s(:=[]$/.test(out) ? ' ' : '') + '$'; return; }
      if (t === '@') { out += (out ? ' ' : '') + '@'; return; }
      if (t === '...') { out += (out ? ' ' : '') + '...'; return; }
      out += (out && !/[\s([$@.]$/.test(out) ? ' ' : '') + t;
    });
    return out.replace(/\s+/g, ' ').trim();
  };
  const gqlFormat = (src, indentSize) => {
    const toks = gqlTokens(src);
    const pad = (n) => repeatStr(' ', n * indentSize);
    let i = 0;
    const isName = (t) => !!t && /^[A-Za-z_][A-Za-z0-9_]*$/.test(t);
    const collect = () => {
      if (toks[i] !== '(') return '';
      i++;
      const parts = [];
      let depth = 1;
      while (i < toks.length) {
        const t = toks[i++];
        if (t === '(') { depth++; parts.push(t); continue; }
        if (t === ')') { depth--; if (depth === 0) break; parts.push(t); continue; }
        parts.push(t);
      }
      return '(' + gqlJoin(parts) + ')';
    };
    const directives = () => {
      let out = '';
      while (toks[i] === '@') {
        i++;
        let d = '@' + (toks[i++] || '');
        if (toks[i] === '(') d += collect();
        out += ' ' + d;
      }
      return out;
    };
    const selection = (level) => {
      const lines = [];
      if (toks[i] !== '{') return lines;
      i++;
      while (i < toks.length && toks[i] !== '}') {
        if (toks[i] === ',') { i++; continue; }
        let head = '';
        if (toks[i] === '...') {
          i++;
          if (toks[i] === 'on') { i++; head = '... on ' + (toks[i++] || ''); }
          else if (isName(toks[i])) head = '...' + toks[i++];
          else head = '...';
        } else {
          const nm = toks[i++];
          if (toks[i] === ':') { i++; head = nm + ': ' + (toks[i++] || ''); }
          else head = nm;
        }
        if (toks[i] === '(') head += collect();
        head += directives();
        if (toks[i] === '{') {
          const inner = selection(level + 1);
          if (!inner.length) { lines.push(pad(level) + head + ' {}'); continue; }
          lines.push(pad(level) + head + ' {');
          inner.forEach((l) => lines.push(l));
          lines.push(pad(level) + '}');
        } else lines.push(pad(level) + head);
      }
      if (toks[i] === '}') i++;
      return lines;
    };
    const blocks = [];
    let fields = 0;
    let maxDepth = 0;
    let operations = 0;
    while (i < toks.length) {
      if (toks[i] === '{') {
        operations++;
        const lines = selection(0);
        maxDepth = Math.max(maxDepth, 1);
        blocks.push(lines.join('\n'));
        continue;
      }
      if (toks[i] === 'query' || toks[i] === 'mutation' || toks[i] === 'subscription') {
        operations++;
        let head = toks[i++];
        if (isName(toks[i])) head += ' ' + toks[i++];
        if (toks[i] === '(') head += collect();
        head += directives();
        if (toks[i] === '{') {
          const lines = selection(1);
          blocks.push(head + ' {\n' + lines.join('\n') + '\n}');
          maxDepth = Math.max(maxDepth, 1 + lines.filter((l) => /^\s{2}\S/.test(l)).length * 0);
        } else blocks.push(head);
        continue;
      }
      if (toks[i] === 'fragment') {
        operations++;
        let head = 'fragment ' + (toks[i++] || '') + ' on ' + (toks[i++] || '');
        head += directives();
        if (toks[i] === '{') {
          const lines = selection(1);
          blocks.push(head + ' {\n' + lines.join('\n') + '\n}');
        } else blocks.push(head);
        continue;
      }
      i++;
    }
    const text = blocks.join('\n\n');
    fields = (text.match(/^\s+[A-Za-z_][\w]*/gm) || []).length;
    maxDepth = Math.max(0, (text.match(/^\s*/gm) || []).reduce((m, sp) => Math.max(m, Math.floor(sp.length / indentSize)), 0));
    return { text, fields, depth: maxDepth, operations, tokens: toks.length };
  };

  const buildEpub = (opts) => {
    const title = S(opts.title) || 'Untitled';
    const author = S(opts.author) || 'Unknown';
    const lang = S(opts.lang) || 'en';
    const uuid = S(opts.uuid) || 'urn:uuid:00000000-0000-4000-8000-000000000000';
    const publisher = S(opts.publisher) || 'SplitCraft Studio';
    const date = S(opts.date) || '2027-01-02';
    const chapters = opts.chapters || [];
    const files = [];
    const xhtml = (t, body) => [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!DOCTYPE html>',
      '<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="' + lang + '">',
      '<head><meta charset="utf-8"/><title>' + escHtml(t) + '</title>',
      '<link rel="stylesheet" type="text/css" href="style.css"/></head>',
      '<body>',
      body,
      '</body></html>'
    ].join('\n');
    const css = 'body{font-family:Georgia,serif;line-height:1.6;margin:1.2em;} h1{font-size:1.5em;margin:1em 0 0.6em;} p{margin:0 0 0.8em;text-align:justify;}';
    files.push({ name: 'mimetype', data: 'application/epub+zip' });
    files.push({
      name: 'META-INF/container.xml',
      data: '<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">\n  <rootfiles>\n    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>\n  </rootfiles>\n</container>'
    });
    files.push({ name: 'OEBPS/style.css', data: css });
    chapters.forEach((ch, i) => {
      files.push({
        name: 'OEBPS/ch' + (i + 1) + '.xhtml',
        data: xhtml(ch.title, '<h1>' + escHtml(ch.title) + '</h1>\n' + ch.paras.map((p) => '<p>' + escHtml(p) + '</p>').join('\n'))
      });
    });
    const nav = [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<!DOCTYPE html>',
      '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">',
      '<head><meta charset="utf-8"/><title>Contents</title></head>',
      '<body><nav epub:type="toc" id="toc"><h1>Contents</h1><ol>',
      chapters.map((ch, i) => '  <li><a href="ch' + (i + 1) + '.xhtml">' + escHtml(ch.title) + '</a></li>').join('\n'),
      '</ol></nav></body></html>'
    ].join('\n');
    files.push({ name: 'OEBPS/nav.xhtml', data: nav });
    const manifest = chapters.map((ch, i) => '    <item id="ch' + (i + 1) + '" href="ch' + (i + 1) + '.xhtml" media-type="application/xhtml+xml"/>').join('\n');
    const spine = chapters.map((ch, i) => '    <itemref idref="ch' + (i + 1) + '"/>').join('\n');
    const opf = [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="' + lang + '">',
      '  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">',
      '    <dc:identifier id="bookid">' + escHtml(uuid) + '</dc:identifier>',
      '    <dc:title>' + escHtml(title) + '</dc:title>',
      '    <dc:creator>' + escHtml(author) + '</dc:creator>',
      '    <dc:language>' + escHtml(lang) + '</dc:language>',
      '    <dc:publisher>' + escHtml(publisher) + '</dc:publisher>',
      '    <dc:date>' + escHtml(date) + '</dc:date>',
      '    <meta property="dcterms:modified">' + escHtml(date) + 'T09:00:00Z</meta>',
      '  </metadata>',
      '  <manifest>',
      '    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
      '    <item id="css" href="style.css" media-type="text/css"/>',
      manifest,
      '  </manifest>',
      '  <spine>',
      spine,
      '  </spine>',
      '</package>'
    ].join('\n');
    files.push({ name: 'OEBPS/content.opf', data: opf });
    const ncx = [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">',
      '  <head><meta name="dtb:uid" content="' + escHtml(uuid) + '"/></head>',
      '  <docTitle><text>' + escHtml(title) + '</text></docTitle>',
      '  <navMap>',
      chapters.map((ch, i) => '    <navPoint id="np' + (i + 1) + '" playOrder="' + (i + 1) + '"><navLabel><text>' + escHtml(ch.title) + '</text></navLabel><content src="ch' + (i + 1) + '.xhtml"/></navPoint>').join('\n'),
      '  </navMap>',
      '</ncx>'
    ].join('\n');
    files.push({ name: 'OEBPS/toc.ncx', data: ncx });
    const z = zipStore(files, parseDT(date) || { y: 2027, mo: 1, d: 2, h: 9, mi: 0 });
    return { files, bytes: z.bytes, title, author };
  };

  /* ============================================================
     Tool implementations
     ============================================================ */

  const xmlEsc = (s) => S(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const flatPairs = (obj, prefix, acc) => {
    const out = acc || [];
    Object.keys(obj || {}).forEach((k) => {
      const val = obj[k];
      const key = prefix ? prefix + '.' + k : k;
      if (val && typeof val === 'object' && !Array.isArray(val)) flatPairs(val, key, out);
      else out.push([key, val]);
    });
    return out;
  };
  const parseEnv = (text) => {
    const root = {};
    filled(text).forEach((line) => {
      const clean = line.replace(/^export\s+/, '');
      const eq = clean.indexOf('=');
      if (eq < 1) return;
      const key = T(clean.slice(0, eq));
      let val = T(clean.slice(eq + 1));
      if (/^".*"$/.test(val)) val = val.slice(1, -1);
      const parts = key.split('.');
      let cur = root;
      parts.forEach((p, i) => {
        if (i === parts.length - 1) cur[p] = scalar(val);
        else cur = cur[p] = cur[p] && typeof cur[p] === 'object' ? cur[p] : {};
      });
    });
    return root;
  };
  const parseIni = (text) => {
    const root = {};
    let cur = root;
    filled(text).forEach((line) => {
      if (line.charAt(0) === ';' || line.charAt(0) === '#') return;
      const sec = line.match(/^\[(.+)\]$/);
      if (sec) {
        const name = T(sec[1]);
        cur = root[name] = root[name] && typeof root[name] === 'object' ? root[name] : {};
        return;
      }
      const eq = line.indexOf('=');
      if (eq < 1) return;
      const parts = T(line.slice(0, eq)).split('.');
      let node = cur;
      parts.forEach((p, i) => {
        if (i === parts.length - 1) node[p] = scalar(line.slice(eq + 1));
        else node = node[p] = node[p] && typeof node[p] === 'object' ? node[p] : {};
      });
    });
    return root;
  };
  const sortDeep = (v) => {
    if (Array.isArray(v)) return v.map(sortDeep);
    if (v && typeof v === 'object') {
      const out = {};
      Object.keys(v).sort().forEach((k) => { out[k] = sortDeep(v[k]); });
      return out;
    }
    return v;
  };
  const leafCount = (v) => {
    if (v && typeof v === 'object') return Object.keys(v).reduce((s, k) => s + leafCount(v[k]), 0);
    return 1;
  };
  const depthOf = (v) => {
    if (v && typeof v === 'object') {
      const keys = Object.keys(v);
      if (!keys.length) return 1;
      return 1 + Math.max.apply(null, keys.map((k) => depthOf(v[k])));
    }
    return 0;
  };
  const envDump = (root) => flatPairs(root).map((p) => {
    const key = String(p[0]).replace(/\./g, '_').replace(/[^A-Za-z0-9_]/g, '_').toUpperCase();
    const val = p[1];
    const str = val && typeof val === 'object' ? JSON.stringify(val) : S(val);
    return key + '=' + (/[\s#"']/.test(str) ? JSON.stringify(str) : str);
  }).join('\n');
  const iniDump = (root) => {
    const prim = [];
    const sections = [];
    Object.keys(root).forEach((k) => {
      const val = root[k];
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        sections.push('[' + k + ']\n' + flatPairs(val).map((p) => p[0] + '=' + S(p[1])).join('\n'));
      } else prim.push(k + '=' + (Array.isArray(val) ? val.join(',') : S(val)));
    });
    return (prim.length ? '[default]\n' + prim.join('\n') + '\n\n' : '') + sections.join('\n\n');
  };
  const configParse = (text, fmt) => {
    if (fmt === 'json') return { value: JSON.parse(text) };
    if (fmt === 'yaml') return { value: parseYaml(text) };
    if (fmt === 'env') return { value: parseEnv(text) };
    if (fmt === 'ini') return { value: parseIni(text) };
    return { value: parseYaml(text) };
  };


  add({
    id: 'b18-qt-root-config-convert',
    group: G,
    cat: 'dev',
    name: 'Config Format Converter',
    desc: 'Move a configuration block between JSON, YAML, .env and INI while keeping nesting and types intact.',
    fields: [
      { k: 'src', l: 'Configuration text', t: 'textarea', rows: 9, v: '{\n  "service": "billing-api",\n  "port": 8080,\n  "features": { "retries": 3, "audit": true },\n  "hosts": ["api.internal", "jobs.internal"]\n}' },
      { k: 'from', l: 'Input format', t: 'select', v: 'json', opts: ['json', 'yaml', 'env', 'ini'] },
      { k: 'to', l: 'Output format', t: 'select', v: 'yaml', opts: ['yaml', 'json', 'env', 'ini'] },
      { k: 'indent', l: 'JSON indent', t: 'number', v: 2 },
      { k: 'sort', l: 'Sort keys', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const from = T(v.from) || 'json';
      const to = T(v.to) || 'yaml';
      if (!T(v.src)) return 'Paste a configuration block first.\n\nTip: JSON objects, YAML maps and KEY=value lines are all accepted.';
      let parsed;
      try {
        parsed = configParse(v.src, from).value;
      } catch (err) {
        return 'Could not read the ' + from.toUpperCase() + ' input.\n\n' + (err && err.message ? err.message : 'Unknown parser error') +
          '\n\nChecks: commas between JSON members, balanced braces, two-space YAML indentation, one KEY=value per line.';
      }
      if (parsed === null || parsed === undefined) return 'The input parsed to an empty document, so there is nothing to convert.';
      const clean = T(v.sort) === 'yes' ? sortDeep(parsed) : parsed;
      const indent = clampInt(v.indent, 0, 8);
      let body = '';
      if (to === 'json') body = JSON.stringify(clean, null, indent);
      else if (to === 'yaml') body = yamlDump(clean);
      else if (to === 'env') body = envDump(clean);
      else body = iniDump(clean);
      if (!T(body)) body = '(empty document)';
      const leaves = leafCount(clean);
      return [
        'CONFIG CONVERSION  ' + from.toUpperCase() + '  ->  ' + to.toUpperCase(),
        repeatStr('=', 46),
        'Top-level keys : ' + (clean && typeof clean === 'object' ? Object.keys(clean).length : 0),
        'Leaf values    : ' + leaves,
        'Max nesting    : ' + depthOf(clean) + ' level(s)',
        'Output size    : ' + body.length + ' chars / ' + bytesLen(body) + ' bytes',
        '',
        repeatStr('-', 46),
        body,
        repeatStr('-', 46),
        to === 'env' ? 'Note: dotted keys become upper-case underscore names; arrays stay comma-separated.' : ''
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-flex-grid',
    group: G,
    cat: 'dev',
    name: 'Flex & Grid Snippet Builder',
    desc: 'Write a responsive card grid in CSS grid or flexbox, with the column maths shown alongside.',
    fields: [
      { k: 'layout', l: 'Layout engine', t: 'select', v: 'grid', opts: ['grid', 'flex'] },
      { k: 'cols', l: 'Columns on desktop', t: 'number', v: 3 },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 16 },
      { k: 'min', l: 'Minimum card width (px)', t: 'number', v: 220 },
      { k: 'bp', l: 'Mobile breakpoint (px)', t: 'number', v: 720 },
      { k: 'container', l: 'Container width (px)', t: 'number', v: 1200 },
      { k: 'align', l: 'Cross-axis alignment', t: 'select', v: 'stretch', opts: ['stretch', 'start', 'center', 'end'] },
      { k: 'cls', l: 'Class name', t: 'text', v: 'card-grid' }
    ],
    run: (v) => {
      const cls = T(v.cls).replace(/[^A-Za-z0-9_-]/g, '') || 'card-grid';
      const cols = clampInt(v.cols, 1, 12);
      const gap = clampInt(v.gap, 0, 80);
      const min = clampInt(v.min, 80, 600);
      const bp = clampInt(v.bp, 320, 1600);
      const container = clampInt(v.container, 320, 2400);
      const align = T(v.align) || 'stretch';
      const perRowWidth = safeDiv(container - gap * (cols - 1), cols, 0);
      const fits = Math.max(1, Math.floor(safeDiv(container + gap, min + gap, 1)));
      const css = [];
      if (T(v.layout) === 'flex') {
        css.push('.' + cls + ' {');
        css.push('  display: flex;');
        css.push('  flex-wrap: wrap;');
        css.push('  gap: ' + gap + 'px;');
        css.push('  align-items: ' + align + ';');
        css.push('}');
        css.push('.' + cls + ' > * {');
        css.push('  flex: 1 1 ' + perRowWidth.toFixed(1) + 'px;');
        css.push('  min-width: ' + min + 'px;');
        css.push('  max-width: calc(100% - ' + gap + 'px);');
        css.push('}');
      } else {
        css.push('.' + cls + ' {');
        css.push('  display: grid;');
        css.push('  grid-template-columns: repeat(' + cols + ', minmax(0, 1fr));');
        css.push('  gap: ' + gap + 'px;');
        css.push('  align-items: ' + align + ';');
        css.push('}');
        css.push('');
        css.push('/* fluid variant: fills as many ' + min + 'px tracks as fit */');
        css.push('.' + cls + '.is-fluid {');
        css.push('  grid-template-columns: repeat(auto-fit, minmax(' + min + 'px, 1fr));');
        css.push('}');
      }
      css.push('');
      css.push('@media (max-width: ' + bp + 'px) {');
      css.push('  .' + cls + ' {');
      css.push('    ' + (T(v.layout) === 'flex' ? 'flex-direction: column;' : 'grid-template-columns: 1fr;'));
      css.push('  }');
      css.push('  .' + cls + ' > * { max-width: none; }');
      css.push('}');
      const widths = [360, 768, 1024, 1440];
      const rows = widths.map((w) => {
        const fit = Math.max(1, Math.floor(safeDiv(w + gap, min + gap, 1)));
        const track = safeDiv(w - gap * (fit - 1), fit, 0);
        return [w + 'px', String(fit), track.toFixed(1) + 'px', track >= min ? 'ok' : 'below minimum'];
      });
      return [
        'CSS FOR .' + cls,
        repeatStr('=', 46),
        css.join('\n'),
        '',
        'COLUMN MATHS',
        repeatStr('-', 46),
        'Container ' + container + 'px / ' + cols + ' columns / ' + gap + 'px gaps',
        'Track width        : ' + perRowWidth.toFixed(1) + 'px',
        'Tracks that fit    : ' + fits + ' (minimum ' + min + 'px + gap)',
        'Total gap space    : ' + gap * (cols - 1) + 'px',
        'Card budget (max)  : ' + min + ' x ' + fits + ' = ' + min * fits + 'px',
        '',
        table(['Viewport', 'Fit', 'Track', 'Status'], rows),
        '',
        'If cards look cramped, raise the minimum width or drop a column below ' + bp + 'px.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-robots-sitemap',
    group: G,
    cat: 'dev',
    name: 'Robots.txt & Sitemap Builder',
    desc: 'Produce a matching robots.txt and sitemap.xml pair from one list of paths.',
    fields: [
      { k: 'domain', l: 'Site origin', t: 'text', v: 'https://example.com' },
      { k: 'allow', l: 'Allow paths (one per line)', t: 'textarea', rows: 3, v: '/' },
      { k: 'disallow', l: 'Disallow paths', t: 'textarea', rows: 4, v: '/admin/\n/cart/\n/search?\n/api/' },
      { k: 'pages', l: 'Sitemap paths with priority', t: 'textarea', rows: 5, v: '/|1.0\n/services|0.9\n/pricing|0.8\n/about|0.6\n/contact|0.5' },
      { k: 'delay', l: 'Crawl delay (seconds, 0 = omit)', t: 'number', v: 0 },
      { k: 'freq', l: 'Change frequency', t: 'select', v: 'weekly', opts: ['daily', 'weekly', 'monthly', 'yearly'] },
      { k: 'xml', l: 'Include sitemap.xml', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      let origin = T(v.domain) || 'https://example.com';
      if (!/^https?:\/\//i.test(origin)) origin = 'https://' + origin;
      origin = origin.replace(/\/+$/, '');
      const allow = filled(v.allow);
      const disallow = filled(v.disallow);
      const delay = Math.max(0, num(v.delay));
      const freq = T(v.freq) || 'weekly';
      const lines = ['# robots.txt for ' + origin, '# generated offline in SplitCraft Studio', 'User-agent: *'];
      allow.forEach((p) => lines.push('Allow: ' + p));
      disallow.forEach((p) => lines.push('Disallow: ' + (p === '/' ? '/' : p)));
      if (!disallow.length) lines.push('Disallow:');
      if (delay > 0) lines.push('Crawl-delay: ' + delay);
      lines.push('');
      lines.push('Sitemap: ' + origin + '/sitemap.xml');
      const robots = lines.join('\n');
      const rows = pipeRows(v.pages).map((r) => ({ path: r[0] || '/', prio: clamp(num(r[1], 0.5), 0, 1) }));
      const today = '2027-01-02';
      const urls = rows.map((r, i) => [
        '  <url>',
        '    <loc>' + xmlEsc(origin + (r.path.charAt(0) === '/' ? r.path : '/' + r.path)) + '</loc>',
        '    <lastmod>' + today + '</lastmod>',
        '    <changefreq>' + freq + '</changefreq>',
        '    <priority>' + r.prio.toFixed(1) + '</priority>',
        '  </url>'
      ].join('\n')).join('\n');
      const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '\n</urlset>';
      const out = [
        'ROBOTS + SITEMAP  ' + origin,
        repeatStr('=', 52),
        '--- robots.txt ---',
        robots,
        ''
      ];
      if (T(v.xml) === 'yes') {
        out.push('--- sitemap.xml ---', sitemap, '');
        out.push('URLs listed: ' + rows.length + ' / sitemap size ' + kBytes(bytesLen(sitemap)));
        out.push('Priority spread: ' + (rows.length ? Math.max.apply(null, rows.map((r) => r.prio)).toFixed(1) + ' down to ' + Math.min.apply(null, rows.map((r) => r.prio)).toFixed(1) : 'none'));
      } else out.push('sitemap.xml suppressed by setting.');
      out.push('');
      out.push('Warnings');
      out.push(repeatStr('-', 52));
      const warns = [];
      if (!rows.length) warns.push('No sitemap paths supplied, so the sitemap would only contain the homepage.');
      if (rows.length > 50000) warns.push('Over 50,000 URLs: split into a sitemap index.');
      if (disallow.indexOf('/') >= 0) warns.push('Disallow: / blocks the whole site, including pages you allow.');
      if (rows.some((r) => /\/admin|\/cart|\/api/.test(r.path))) warns.push('A private path is also listed in the sitemap. Remove it or protect it with a login.');
      if (!warns.length) warns.push('None. robots.txt and sitemap.xml agree with each other.');
      out.push(warns.map((w) => '- ' + w).join('\n'));
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-tailwind-palette',
    group: G,
    cat: 'dev',
    name: 'Tailwind Palette Ramp',
    desc: 'Turn one brand colour into a full 50-950 Tailwind ramp with contrast checks.',
    fields: [
      { k: 'base', l: 'Base colour', t: 'text', v: '#4f46e5' },
      { k: 'name', l: 'Palette name', t: 'text', v: 'brand' },
      { k: 'steps', l: 'Ramp size', t: 'select', v: '11', opts: [{ v: '11', l: '50 to 950 (11 steps)' }, { v: '9', l: '100 to 900 (9 steps)' }] },
      { k: 'format', l: 'Output style', t: 'select', v: 'config', opts: [{ v: 'config', l: 'Tailwind config' }, { v: 'vars', l: 'CSS custom properties' }, { v: 'both', l: 'Both' }] }
    ],
    run: (v) => {
      const base = hex2rgb(v.base);
      const hsl = rgb2hsl(base);
      const name = slug(v.name) || 'brand';
      const big = T(v.steps) !== '9';
      const keys = big ? ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950']
        : ['100', '200', '300', '400', '500', '600', '700', '800', '900'];
      const light = big ? [97, 94, 87, 78, 68, 58, 49, 40, 32, 25, 18] : [94, 87, 78, 68, 58, 49, 40, 32, 25];
      const satScale = big ? [0.5, 0.65, 0.8, 0.9, 0.97, 1, 1, 0.97, 0.92, 0.85, 0.75] : [0.65, 0.8, 0.9, 0.97, 1, 1, 0.97, 0.92, 0.85];
      const rows = keys.map((k, i) => {
        const rgb = hsl2rgb(hsl[0], clamp(hsl[1] * satScale[i], 0, 100), light[i]);
        const hex = rgb2hex(rgb[0], rgb[1], rgb[2]);
        const onWhite = contrastOf(rgb, [255, 255, 255]);
        const onBlack = contrastOf(rgb, [17, 24, 39]);
        return { key: k, hex, onWhite, onBlack };
      });
      const configLines = ['  ' + name + ': {'].concat(rows.map((r) => "    '" + r.key + "': '" + r.hex + "',")).concat(['  },']);
      const varLines = rows.map((r) => '  --' + name + '-' + r.key + ': ' + r.hex + ';');
      const out = [];
      out.push('TAILWIND RAMP  ' + name + '  (anchor ' + rgb2hex(base[0], base[1], base[2]).toUpperCase() + ')');
      out.push(repeatStr('=', 50));
      out.push('Hue ' + hsl[0].toFixed(0) + ' deg / saturation ' + hsl[1].toFixed(0) + '% / base lightness ' + hsl[2].toFixed(0) + '%');
      out.push('');
      if (T(v.format) !== 'vars') {
        out.push('tailwind.config.js');
        out.push(repeatStr('-', 50));
        out.push('module.exports = {\n  theme: {\n    extend: {\n      colors: {');
        out.push(configLines.join('\n'));
        out.push('      },\n    },\n  },\n};');
        out.push('');
      }
      if (T(v.format) !== 'config') {
        out.push('CSS variables');
        out.push(repeatStr('-', 50));
        out.push(':root {\n' + varLines.join('\n') + '\n}');
        out.push('');
      }
      out.push('Shade  Hex      On white  On dark  Normal text');
      out.push(rows.map((r) => [
        padTo(r.key, 5),
        padTo(r.hex.toUpperCase(), 8),
        padStartTo(r.onWhite.toFixed(1) + ':1', 9),
        padStartTo(r.onBlack.toFixed(1) + ':1', 8),
        r.onWhite >= 4.5 || r.onBlack >= 4.5 ? 'pass' : 'large text only'
      ].join(' ')).join('\n'));
      out.push('');
      out.push('Use ' + name + '-600 or darker for body copy on white, and ' + name + '-300 or lighter on dark surfaces.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-business-card',
    group: G,
    cat: 'dev',
    name: 'Business Card Spec Sheet',
    desc: 'Work out trim, bleed, safe area and pixel dimensions, then copy the print CSS and card markup.',
    fields: [
      { k: 'w', l: 'Trim width (mm)', t: 'number', v: 85 },
      { k: 'h', l: 'Trim height (mm)', t: 'number', v: 55 },
      { k: 'bleed', l: 'Bleed (mm, each edge)', t: 'number', v: 3 },
      { k: 'safe', l: 'Safe margin (mm)', t: 'number', v: 4 },
      { k: 'dpi', l: 'Export DPI', t: 'number', v: 300 },
      { k: 'sides', l: 'Printed sides', t: 'select', v: '2', opts: ['1', '2'] },
      { k: 'name', l: 'Full name', t: 'text', v: 'Meera Rathore' },
      { k: 'role', l: 'Job title', t: 'text', v: 'Studio Director' },
      { k: 'org', l: 'Organisation', t: 'text', v: 'SplitCraft Studio' },
      { k: 'email', l: 'Email', t: 'text', v: 'meera@splitcraft.example' },
      { k: 'phone', l: 'Phone', t: 'text', v: '+91 98290 44120' }
    ],
    run: (v) => {
      const w = clamp(num(v.w), 40, 120);
      const h = clamp(num(v.h), 30, 90);
      const bleed = clamp(num(v.bleed), 0, 10);
      const safe = clamp(num(v.safe), 0, 15);
      const dpi = clampInt(v.dpi, 72, 1200);
      const mm2px = (mm) => Math.round((mm / 25.4) * dpi);
      const area = w * h;
      const out = [];
      out.push('BUSINESS CARD  ' + w + ' x ' + h + ' mm');
      out.push(repeatStr('=', 48));
      out.push(table(['Measurement', 'Millimetres', 'Pixels @ ' + dpi + 'dpi'], [
        ['Trim width', w.toFixed(1), String(mm2px(w))],
        ['Trim height', h.toFixed(1), String(mm2px(h))],
        ['Bleed canvas', (w + bleed * 2).toFixed(1) + ' x ' + (h + bleed * 2).toFixed(1), mm2px(w + bleed * 2) + ' x ' + mm2px(h + bleed * 2)],
        ['Safe area', (w - safe * 2).toFixed(1) + ' x ' + (h - safe * 2).toFixed(1), mm2px(w - safe * 2) + ' x ' + mm2px(h - safe * 2)],
        ['Card area', area.toFixed(0) + ' mm2', String(mm2px(w) * mm2px(h))]
      ]));
      out.push('');
      out.push('Print CSS');
      out.push(repeatStr('-', 48));
      out.push([
        '@page { size: ' + (w + bleed * 2).toFixed(1) + 'mm ' + (h + bleed * 2).toFixed(1) + 'mm; margin: 0; }',
        '.card {',
        '  width: ' + w + 'mm; height: ' + h + 'mm;',
        '  padding: ' + safe + 'mm;',
        '  box-sizing: border-box;',
        '  position: relative;',
        '  background: #0f172a; color: #f8fafc;',
        '  font-family: "Inter", system-ui, sans-serif;',
        '  page-break-after: always;',
        '}',
        '.card .name { font-size: 4.2mm; font-weight: 700; letter-spacing: -0.01em; }',
        '.card .role { font-size: 2.6mm; letter-spacing: 0.14em; text-transform: uppercase; opacity: 0.75; }',
        '.card .meta { position: absolute; bottom: ' + safe + 'mm; font-size: 2.4mm; line-height: 1.5; }'
      ].join('\n'));
      out.push('');
      out.push('Front markup');
      out.push(repeatStr('-', 48));
      out.push([
        '<article class="card">',
        '  <p class="role">' + escHtml(v.role) + '</p>',
        '  <h1 class="name">' + escHtml(v.name) + '</h1>',
        '  <p class="role">' + escHtml(v.org) + '</p>',
        '  <address class="meta">',
        '    ' + escHtml(v.email) + '<br />',
        '    ' + escHtml(v.phone),
        '  </address>',
        '</article>'
      ].join('\n'));
      out.push('');
      out.push('Production notes');
      out.push(repeatStr('-', 48));
      out.push('- Keep every glyph at least ' + safe + 'mm from the trim edge.');
      out.push('- Extend background art into the full ' + bleed + 'mm bleed on all four sides.');
      out.push('- ' + (T(v.sides) === '2' ? 'Two-sided job: mirror the back panel horizontally for duplex printing.' : 'Single-sided job: leave the reverse blank.'));
      out.push('- Ask the press for ' + (mm2px(w + bleed * 2)) + ' x ' + mm2px(h + bleed * 2) + ' px at ' + dpi + 'dpi, CMYK, no crop marks inside the bleed.');
      out.push('- Minimum body size on a card is about 6.5pt, and 2.4mm type is already close to that floor.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-copybook',
    group: G,
    cat: 'text',
    name: 'Copybook Sheet Builder',
    desc: 'Lay out handwriting practice sheets with ruled guides, line counts and printable CSS.',
    fields: [
      { k: 'page', l: 'Paper size', t: 'select', v: 'A4', opts: ['A4', 'Letter', 'A5'] },
      { k: 'gap', l: 'Line spacing (mm)', t: 'number', v: 8 },
      { k: 'style', l: 'Guide style', t: 'select', v: 'four-line', opts: ['four-line', 'three-line', 'single'] },
      { k: 'margin', l: 'Page margin (mm)', t: 'number', v: 14 },
      { k: 'title', l: 'Sheet title', t: 'text', v: 'Copy practice - cursive joins' },
      { k: 'text', l: 'Model line to repeat', t: 'text', v: 'the quick brown fox jumps over the lazy dog' },
      { k: 'copies', l: 'Sheets to print', t: 'number', v: 2 }
    ],
    run: (v) => {
      const paper = { A4: [210, 297], Letter: [215.9, 279.4], A5: [148, 210] }[T(v.page)] || [210, 297];
      const gap = clamp(num(v.gap), 4, 20);
      const margin = clamp(num(v.margin), 5, 30);
      const usableW = paper[0] - margin * 2;
      const usableH = paper[1] - margin * 2 - 16;
      const linesPerPage = Math.max(1, Math.floor(usableH / gap));
      const charW = gap * 0.62;
      const charsPerLine = Math.max(8, Math.floor(usableW / charW));
      const model = T(v.text);
      const repeats = model ? Math.ceil(charsPerLine / Math.max(1, model.length)) : 0;
      const styleName = T(v.style);
      const guideColor = styleName === 'single' ? '#94a3b8' : '#c7d2e5';
      const midGuide = styleName === 'four-line'
        ? '\n    repeating-linear-gradient(to bottom, transparent 0 calc(var(--gap) / 2), #e2e8f0 calc(var(--gap) / 2) calc(var(--gap) / 2 + 0.2mm), transparent calc(var(--gap) / 2 + 0.2mm) var(--gap)),'
        : '';
      const css = [
        ':root { --gap: ' + gap + 'mm; }',
        '@page { size: ' + T(v.page) + '; margin: ' + margin + 'mm; }',
        '.copybook {',
        '  width: ' + usableW.toFixed(1) + 'mm;',
        '  min-height: ' + usableH.toFixed(1) + 'mm;',
        '  background-image:' + midGuide,
        '    repeating-linear-gradient(to bottom, ' + guideColor + ' 0 0.25mm, transparent 0.25mm var(--gap));',
        '  background-position: 0 0;',
        '}',
        '.copybook h1 { font-size: 5mm; margin: 0 0 4mm; font-family: "Segoe UI", system-ui, sans-serif; }',
        '.copybook .model {',
        '  font-family: "Comic Sans MS", "Segoe Print", cursive;',
        '  font-size: calc(var(--gap) * 0.62);',
        '  line-height: var(--gap);',
        '  color: #64748b;',
        '  margin: 0 0 var(--gap);',
        '}',
        '.copybook .practice { height: calc(var(--gap) * ' + Math.max(1, linesPerPage - 3) + '); }'
      ].join('\n');
      const html = [
        '<section class="copybook">',
        '  <h1>' + escHtml(v.title) + '</h1>',
        '  <p class="model">' + escHtml(model.repeat(Math.max(1, Math.min(3, repeats)))) + '</p>',
        '  <div class="practice"></div>',
        '</section>'
      ].join('\n');
      return [
        'COPYBOOK SHEET  ' + T(v.page) + ' / ' + styleName,
        repeatStr('=', 50),
        table(['Item', 'Value'], [
          ['Paper', paper[0] + ' x ' + paper[1] + ' mm'],
          ['Margins', margin + ' mm'],
          ['Writing width', usableW.toFixed(1) + ' mm'],
          ['Writing height', usableH.toFixed(1) + ' mm'],
          ['Line spacing', gap + ' mm'],
          ['Lines per sheet', String(linesPerPage)],
          ['Chars per line', String(charsPerLine)],
          ['Model repeats', String(repeats)],
          ['Sheets to print', String(clampInt(v.copies, 1, 200))]
        ]),
        '',
        'Print CSS',
        repeatStr('-', 50),
        css,
        '',
        'Markup',
        repeatStr('-', 50),
        html,
        '',
        'The four-line guide adds a dashed midline at half spacing; three-line keeps the baseline and header only. Sheets fit ' + linesPerPage + ' lines, which is ' + (linesPerPage * charsPerLine) + ' character cells in total.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-id-card',
    group: G,
    cat: 'dev',
    name: 'ID Card Print Layout',
    desc: 'Set up a CR80-style identity card at exact print size with photo, barcode strip and back panel.',
    fields: [
      { k: 'w', l: 'Card width (mm)', t: 'number', v: 85.6 },
      { k: 'h', l: 'Card height (mm)', t: 'number', v: 54 },
      { k: 'orient', l: 'Orientation', t: 'select', v: 'landscape', opts: ['landscape', 'portrait'] },
      { k: 'dpi', l: 'Export DPI', t: 'number', v: 300 },
      { k: 'name', l: 'Holder name', t: 'text', v: 'Arjun Deshmukh' },
      { k: 'role', l: 'Role / department', t: 'text', v: 'Workshop Supervisor' },
      { k: 'org', l: 'Organisation', t: 'text', v: 'SplitCraft Studio' },
      { k: 'id', l: 'Card number', t: 'text', v: 'SC-2027-0184' },
      { k: 'valid', l: 'Valid through', t: 'text', v: '2028-03-31' },
      { k: 'photo', l: 'Photo panel', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'barcode', l: 'Barcode strip', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      let w = clamp(num(v.w), 40, 120);
      let h = clamp(num(v.h), 30, 100);
      if (T(v.orient) === 'portrait' && w > h) { const t = w; w = h; h = t; }
      if (T(v.orient) === 'landscape' && h > w) { const t = w; w = h; h = t; }
      const dpi = clampInt(v.dpi, 150, 1200);
      const px = (mm) => Math.round((mm / 25.4) * dpi);
      const hasPhoto = T(v.photo) === 'yes';
      const hasBar = T(v.barcode) === 'yes';
      const bars = [];
      const code = T(v.id).replace(/[^A-Za-z0-9]/g, '');
      for (let i = 0; i < code.length; i++) {
        const c = code.charCodeAt(i);
        bars.push('<span style="width:' + (1 + (c % 3)) + 'px;background:#111"></span>');
      }
      const front = [
        '<div class="id-card front">',
        hasPhoto ? '  <div class="id-photo" role="img" aria-label="Holder portrait placeholder">PHOTO</div>' : '',
        '  <div class="id-body">',
        '    <p class="id-org">' + escHtml(v.org) + '</p>',
        '    <h2>' + escHtml(v.name) + '</h2>',
        '    <p class="id-role">' + escHtml(v.role) + '</p>',
        '    <dl>',
        '      <dt>ID</dt><dd>' + escHtml(v.id) + '</dd>',
        '      <dt>Valid</dt><dd>' + escHtml(v.valid) + '</dd>',
        '    </dl>',
        '  </div>',
        hasBar ? '  <div class="id-barcode">' + bars.join('') + '</div>' : '',
        '</div>'
      ].filter(Boolean).join('\n');
      const back = [
        '<div class="id-card back">',
        '  <p class="id-terms">This card remains the property of ' + escHtml(v.org) + '. Report loss to reception.</p>',
        '  <p class="id-serial">' + escHtml(v.id) + '</p>',
        '  <div class="id-stripe"></div>',
        '</div>'
      ].join('\n');
      return [
        'ID CARD  ' + w.toFixed(1) + ' x ' + h.toFixed(1) + ' mm / ' + T(v.orient),
        repeatStr('=', 50),
        table(['Measure', 'mm', 'px @ ' + dpi], [
          ['Trim', w.toFixed(1) + ' x ' + h.toFixed(1), px(w) + ' x ' + px(h)],
          ['Bleed-free safe line', (w - 6).toFixed(1) + ' x ' + (h - 6).toFixed(1), px(w - 6) + ' x ' + px(h - 6)],
          ['Photo panel', hasPhoto ? '22 x 28' : 'omitted', hasPhoto ? px(22) + ' x ' + px(28) : '0'],
          ['Barcode strip', hasBar ? '60 x 6' : 'omitted', hasBar ? px(60) + ' x ' + px(6) : '0']
        ]),
        'Card area: ' + (w * h).toFixed(0) + ' mm2 · aspect ' + (w / h).toFixed(2) + ':1',
        '',
        'Card CSS',
        repeatStr('-', 50),
        [
          '@page { size: ' + w.toFixed(1) + 'mm ' + h.toFixed(1) + 'mm; margin: 0; }',
          '.id-card { width: ' + w.toFixed(1) + 'mm; height: ' + h.toFixed(1) + 'mm; box-sizing: border-box;',
          '  padding: 4mm; background: #fff; color: #111827; position: relative; overflow: hidden;',
          '  font-family: "Inter", system-ui, sans-serif; border: 0.2mm solid #d1d5db; }',
          '.id-card.front { display: grid; grid-template-columns: ' + (hasPhoto ? '22mm' : '0') + ' 1fr; gap: 4mm; }',
          '.id-photo { width: 22mm; height: 28mm; background: #e5e7eb; display: grid; place-items: center; font-size: 2.4mm; color: #6b7280; }',
          '.id-card h2 { font-size: 4.4mm; margin: 1mm 0; }',
          '.id-org { font-size: 2.4mm; letter-spacing: 0.12em; text-transform: uppercase; color: #4f46e5; }',
          '.id-role { font-size: 3mm; color: #374151; }',
          '.id-card dl { display: grid; grid-template-columns: 8mm 1fr; font-size: 2.6mm; margin-top: 2mm; }',
          '.id-barcode { position: absolute; left: 4mm; right: 4mm; bottom: 3mm; height: 6mm; display: flex; gap: 1px; }',
          '.id-card.back { display: grid; align-content: space-between; font-size: 2.6mm; }',
          '.id-stripe { height: 9mm; background: #111827; }'
        ].join('\n'),
        '',
        'Front',
        repeatStr('-', 50),
        front,
        '',
        'Back',
        repeatStr('-', 50),
        back,
        '',
        'Press notes: print at 100% scale, never "fit to page"; use 0.5mm corner radius on the cutter; keep text 3mm inside the trim; laminate 250 micron pouches add about 0.4mm per side.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-label-print',
    group: G,
    cat: 'dev',
    name: 'Label Sheet Planner',
    desc: 'Check how many labels fit on a sheet, where each one lands and how much paper goes to waste.',
    fields: [
      { k: 'page', l: 'Sheet size', t: 'select', v: 'A4', opts: ['A4', 'Letter', 'A3'] },
      { k: 'lw', l: 'Label width (mm)', t: 'number', v: 63.5 },
      { k: 'lh', l: 'Label height (mm)', t: 'number', v: 38.1 },
      { k: 'gx', l: 'Horizontal gap (mm)', t: 'number', v: 2.5 },
      { k: 'gy', l: 'Vertical gap (mm)', t: 'number', v: 0 },
      { k: 'mx', l: 'Side margin (mm)', t: 'number', v: 8 },
      { k: 'my', l: 'Top/bottom margin (mm)', t: 'number', v: 10 },
      { k: 'count', l: 'Labels needed', t: 'number', v: 24 }
    ],
    run: (v) => {
      const pages = { A4: [210, 297], Letter: [215.9, 279.4], A3: [297, 420] }[T(v.page)] || [210, 297];
      const lw = clamp(num(v.lw), 10, 200);
      const lh = clamp(num(v.lh), 10, 200);
      const gx = clamp(num(v.gx), 0, 20);
      const gy = clamp(num(v.gy), 0, 20);
      const mx = clamp(num(v.mx), 0, 30);
      const my = clamp(num(v.my), 0, 40);
      const count = clampInt(v.count, 1, 5000);
      const cols = Math.max(0, Math.floor((pages[0] - mx * 2 + gx) / (lw + gx)));
      const rowsN = Math.max(0, Math.floor((pages[1] - my * 2 + gy) / (lh + gy)));
      const perPage = cols * rowsN;
      const usedPages = perPage ? Math.ceil(count / perPage) : 0;
      const usedArea = Math.min(count, perPage * Math.max(1, usedPages)) * lw * lh;
      const sheetArea = pages[0] * pages[1];
      const waste = clamp(100 - safeDiv(usedArea, sheetArea * Math.max(1, usedPages), 0) * 100, 0, 100);
      const positions = [];
      for (let r = 0; r < Math.min(rowsN, 3); r++) {
        for (let c = 0; c < Math.min(cols, 3); c++) {
          positions.push([String(r + 1), String(c + 1), (mx + c * (lw + gx)).toFixed(1), (my + r * (lh + gy)).toFixed(1)]);
        }
      }
      return [
        'LABEL SHEET PLAN  ' + T(v.page) + ' / ' + lw + ' x ' + lh + ' mm',
        repeatStr('=', 52),
        table(['Metric', 'Value'], [
          ['Sheet', pages[0] + ' x ' + pages[1] + ' mm'],
          ['Columns', String(cols)],
          ['Rows', String(rowsN)],
          ['Labels per sheet', String(perPage)],
          ['Labels needed', String(count)],
          ['Sheets required', String(usedPages)],
          ['Grid footprint', (cols * lw + Math.max(0, cols - 1) * gx).toFixed(1) + ' x ' + (rowsN * lh + Math.max(0, rowsN - 1) * gy).toFixed(1) + ' mm'],
          ['Paper waste', waste.toFixed(1) + '%']
        ]),
        '',
        cols && rowsN ? 'First positions (row, column, x mm, y mm)' : 'No labels fit with these measurements.',
        cols && rowsN ? table(['Row', 'Col', 'X', 'Y'], positions) : '',
        '',
        'CSS grid',
        repeatStr('-', 52),
        [
          '.label-sheet {',
          '  width: ' + pages[0] + 'mm; min-height: ' + pages[1] + 'mm;',
          '  padding: ' + my + 'mm ' + mx + 'mm;',
          '  display: grid;',
          '  grid-template-columns: repeat(' + Math.max(1, cols) + ', ' + lw + 'mm);',
          '  grid-auto-rows: ' + lh + 'mm;',
          '  column-gap: ' + gx + 'mm; row-gap: ' + gy + 'mm;',
          '  box-sizing: border-box;',
          '}',
          '.label { width: ' + lw + 'mm; height: ' + lh + 'mm; overflow: hidden; }'
        ].join('\n'),
        '',
        cols && rowsN
          ? 'Print ' + usedPages + ' sheet(s) for ' + count + ' labels; the last sheet uses ' + (count % perPage || perPage) + ' of ' + perPage + ' slots.'
          : 'Reduce the label size or the margins until at least one column and row fit.',
        'Always run one plain-paper test pass: printer feed shifts of 1-2mm are normal.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-qr-art',
    group: G,
    cat: 'dev',
    name: 'QR-Style Art Matrix',
    desc: 'Build a decorative QR-looking pixel block for posters and mockups. It is artwork, not a scannable code.',
    fields: [
      { k: 'text', l: 'Caption to encode visually', t: 'text', v: 'SPLITCRAFT 2027' },
      { k: 'modules', l: 'Grid size (odd, 21-41)', t: 'number', v: 25 },
      { k: 'border', l: 'Quiet border (modules)', t: 'number', v: 4 },
      { k: 'style', l: 'Module style', t: 'select', v: 'square', opts: ['square', 'rounded', 'dot'] },
      { k: 'color', l: 'Ink colour', t: 'text', v: '#0f172a' },
      { k: 'seed', l: 'Pattern seed', t: 'number', v: 17 }
    ],
    run: (v) => {
      let n = clampInt(v.modules, 21, 41);
      if (n % 2 === 0) n += 1;
      const border = clampInt(v.border, 0, 8);
      const style = T(v.style) || 'square';
      const ink = rgb2hex.apply(null, hex2rgb(v.color));
      const text = T(v.text) || 'SPLITCRAFT';
      const grid = [];
      const reserved = [];
      for (let r = 0; r < n; r++) {
        grid.push(new Array(n).fill(false));
        reserved.push(new Array(n).fill(false));
      }
      const finder = (r0, c0) => {
        for (let r = -1; r <= 7; r++) {
          for (let c = -1; c <= 7; c++) {
            const rr = r0 + r, cc = c0 + c;
            if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
            let dark = false;
            if (r >= 0 && r <= 6 && c >= 0 && c <= 6) {
              const edge = r === 0 || r === 6 || c === 0 || c === 6;
              const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
              dark = edge || core;
            }
            grid[rr][cc] = dark;
            reserved[rr][cc] = true;
          }
        }
      };
      finder(0, 0); finder(0, n - 7); finder(n - 7, 0);
      for (let i = 8; i < n - 8; i++) {
        if (!reserved[6][i]) { grid[6][i] = i % 2 === 0; reserved[6][i] = true; }
        if (!reserved[i][6]) { grid[i][6] = i % 2 === 0; reserved[i][6] = true; }
      }
      if (n >= 25) {
        const ar = n - 9, ac = n - 9;
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            if (ar + r < 0 || ac + c < 0 || ar + r >= n || ac + c >= n) continue;
            grid[ar + r][ac + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1;
            reserved[ar + r][ac + c] = true;
          }
        }
      }
      const rng = makeRng(hashStr(text) ^ Math.floor(Math.abs(num(v.seed, 1))));
      let darkCount = 0;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (reserved[r][c]) { if (grid[r][c]) darkCount++; continue; }
          grid[r][c] = rng() > 0.48;
          if (grid[r][c]) darkCount++;
        }
      }
      const lines = [];
      const quiet = repeatStr(' ', border * 2);
      for (let r = -border; r < n + border; r++) {
        let line = quiet;
        for (let c = -border; c < n + border; c++) {
          const inGrid = r >= 0 && c >= 0 && r < n && c < n;
          line += inGrid && grid[r][c] ? '██' : '  ';
        }
        lines.push(line);
      }
      const total = n + border * 2;
      let path = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!grid[r][c]) continue;
          path += 'M' + (c + border) + ' ' + (r + border) + 'h1v1h-1z';
        }
      }
      const svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="320" height="320" role="img" aria-label="Decorative QR-style block">',
        '  <rect width="' + total + '" height="' + total + '" fill="#ffffff"/>',
        style === 'square'
          ? '  <path d="' + path + '" fill="' + ink + '"/>'
          : '<g fill="' + ink + '">' + (() => {
            const cells = [];
            for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (grid[r][c]) {
              if (style === 'dot') cells.push('<circle cx="' + (c + border + 0.5) + '" cy="' + (r + border + 0.5) + '" r="0.42"/>');
              else cells.push('<rect x="' + (c + border) + '" y="' + (r + border) + '" width="1" height="1" rx="0.28"/>');
            }
            return cells.join('');
          })() + '</g>',
        '</svg>'
      ].join('\n');
      return [
        'QR-STYLE ART MATRIX  ' + n + ' x ' + n + ' modules',
        repeatStr('=', 52),
        'Caption      : ' + text,
        'Payload hash : ' + hashStr(text).toString(16).toUpperCase().padStart(8, '0'),
        'Quiet border : ' + border + ' modules',
        'Dark modules : ' + darkCount + ' / ' + (n * n) + ' (' + ((darkCount / (n * n)) * 100).toFixed(1) + '%)',
        'Print size   : ' + (total * 4) + 'mm square at 4mm modules',
        '',
        'ASCII PREVIEW',
        repeatStr('-', 52),
        lines.join('\n'),
        '',
        'SVG (paste into any HTML or design tool)',
        repeatStr('-', 52),
        svg,
        '',
        'This is decorative artwork with finder-like corners and a hashed fill. It will not scan, so pair it with a real code when a link is needed.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-seating-chart',
    group: G,
    cat: 'text',
    name: 'Seating Chart Planner',
    desc: 'Split a guest list across tables, number every seat and flag anyone left standing.',
    fields: [
      { k: 'guests', l: 'Guests (one per line or comma)', t: 'textarea', rows: 8, v: 'Meera Rathore\nArjun Deshmukh\nPriya Nair\nRohit Sethi\nKavya Iyer\nDaniel Fernandes\nSana Qureshi\nVikram Bose\nAnita Rao\nJoseph Mathew\nFarah Khan\nNikhil Jain' },
      { k: 'tables', l: 'Guest tables', t: 'number', v: 3 },
      { k: 'seats', l: 'Seats per table', t: 'number', v: 6 },
      { k: 'head', l: 'Reserve a head table', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'layout', l: 'Table shape', t: 'select', v: 'round', opts: ['round', 'long', 'cluster'] }
    ],
    run: (v) => {
      const names = [];
      rawLines(v.guests).forEach((l) => l.split(',').forEach((x) => { if (T(x)) names.push(T(x)); }));
      if (!names.length) return 'Add at least one guest name to build a chart.';
      const tablesN = clampInt(v.tables, 1, 40);
      const seats = clampInt(v.seats, 1, 20);
      const headOn = T(v.head) === 'yes';
      const headSize = headOn ? Math.min(seats, Math.max(2, Math.ceil(names.length * 0.15))) : 0;
      const headNames = headOn && names.length > headSize + 1 ? names.slice(0, headSize) : [];
      const rest = names.slice(headNames.length);
      const groups = [];
      let cursor = 0;
      for (let i = 0; i < tablesN; i++) {
        const slice = rest.slice(cursor, cursor + seats);
        cursor += slice.length;
        groups.push(slice);
      }
      const unseated = rest.slice(cursor);
      const totalSeats = tablesN * seats + headNames.length;
      const usedSeats = names.length - unseated.length;
      const rows = [];
      if (headNames.length) rows.push(['Head', headNames.length + '/' + headNames.length, '100%', headNames.join(', ')]);
      groups.forEach((g, i) => {
        rows.push(['T' + (i + 1), g.length + '/' + seats, (safeDiv(g.length, seats) * 100).toFixed(0) + '%', g.length ? g.join(', ') : '(open)']);
      });
      const csv = ['table,seat,guest'];
      if (headNames.length) headNames.forEach((nm, i) => csv.push('Head,' + (i + 1) + ',"' + nm.replace(/"/g, '""') + '"'));
      groups.forEach((g, i) => g.forEach((nm, j) => csv.push('T' + (i + 1) + ',' + (j + 1) + ',"' + nm.replace(/"/g, '""') + '"')));
      return [
        'SEATING CHART  ' + names.length + ' guests / ' + (tablesN + (headNames.length ? 1 : 0)) + ' tables',
        repeatStr('=', 54),
        table(['Table', 'Seats', 'Fill', 'Guests'], rows),
        '',
        'Summary',
        repeatStr('-', 54),
        'Seats available : ' + totalSeats,
        'Seats assigned  : ' + usedSeats + ' (' + pctOf(safeDiv(usedSeats, totalSeats, 0) * 100) + ')',
        'Empty seats     : ' + Math.max(0, totalSeats - usedSeats),
        'Unseated guests : ' + unseated.length + (unseated.length ? ' -> ' + unseated.join(', ') : ''),
        'Largest table   : ' + Math.max.apply(null, groups.map((g) => g.length).concat([headNames.length])) + ' people',
        'Shape           : ' + T(v.layout) + ' tables, ' + seats + ' covers each',
        '',
        'CSV EXPORT',
        repeatStr('-', 54),
        csv.join('\n'),
        '',
        unseated.length
          ? 'Add ' + Math.ceil(unseated.length / seats) + ' more table(s) or raise the seat count to place everyone.'
          : 'Everyone has a seat. Print the CSV as a name-card source and keep the head table nearest the entrance.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-htpasswd',
    group: G,
    cat: 'dev',
    name: 'Apache htpasswd Entry Maker',
    desc: 'Hash passwords into htpasswd lines using the SHA-1 scheme that Apache reads everywhere.',
    fields: [
      { k: 'users', l: 'user:password lines', t: 'textarea', rows: 6, v: 'meera:studio-lamp-42\narjun:press-proof-19\nops:night-shift-7' },
      { k: 'scheme', l: 'Hashing scheme', t: 'select', v: 'sha1', opts: [{ v: 'sha1', l: '{SHA} base64 SHA-1' }, { v: 'plain', l: 'Plain text (test only)' }] },
      { k: 'file', l: 'Target file name', t: 'text', v: '.htpasswd' },
      { k: 'realm', l: 'Auth name shown in the prompt', t: 'text', v: 'SplitCraft staging' }
    ],
    run: (v) => {
      const scheme = T(v.scheme) || 'sha1';
      const rowsIn = filled(v.users);
      if (!rowsIn.length) return 'Add at least one user:password line.\n\nFormat: username:password, one per line.';
      const out = [];
      const report = [];
      const warnings = [];
      rowsIn.forEach((line, i) => {
        const idx = line.indexOf(':');
        if (idx < 1) { warnings.push('Line ' + (i + 1) + ' has no colon, skipped.'); return; }
        const user = T(line.slice(0, idx));
        const pass = line.slice(idx + 1);
        if (!/^[A-Za-z0-9._-]{1,32}$/.test(user)) { warnings.push('Line ' + (i + 1) + ': "' + user + '" is not a safe user name, skipped.'); return; }
        if (!pass) { warnings.push('Line ' + (i + 1) + ': empty password for ' + user + ', skipped.'); return; }
        const hash = scheme === 'sha1' ? '{SHA}' + b64(sha1(utf8(pass))) : pass;
        out.push(user + ':' + hash);
        report.push([user, scheme === 'sha1' ? 'SHA-1' : 'plain', String(pass.length), String(hash.length)]);
        if (pass.length < 12) warnings.push('Password for ' + user + ' is only ' + pass.length + ' characters.');
      });
      if (!out.length) return 'No valid lines were produced.\n\n' + warnings.join('\n');
      return [
        'HTPASSWD  ' + T(v.file),
        repeatStr('=', 50),
        out.join('\n'),
        '',
        table(['User', 'Scheme', 'Pass len', 'Line len'], report),
        '',
        'Apache site config',
        repeatStr('-', 50),
        [
          '<Directory "/var/www/staging">',
          '  AuthType Basic',
          '  AuthName "' + T(v.realm) + '"',
          '  AuthUserFile /etc/apache2/' + T(v.file).replace(/^\./, ''),
          '  Require valid-user',
          '</Directory>'
        ].join('\n'),
        '',
        'Warnings',
        repeatStr('-', 50),
        warnings.length ? warnings.map((w) => '- ' + w).join('\n') : '- None.',
        '',
        'SHA-1 entries are portable but weak; prefer bcrypt ($2y$) for anything public. Generate bcrypt with: htpasswd -B -c ' + T(v.file) + ' username'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-openapi-viewer',
    group: G,
    cat: 'dev',
    name: 'OpenAPI Endpoint Viewer',
    desc: 'Read an OpenAPI 3 document and list every operation, tag and server without a spec viewer.',
    fields: [
      { k: 'spec', l: 'OpenAPI JSON or YAML', t: 'textarea', rows: 11, v: '{\n  "openapi": "3.0.3",\n  "info": { "title": "Workshop API", "version": "2.4.0" },\n  "servers": [{ "url": "https://api.splitcraft.example/v2" }],\n  "paths": {\n    "/orders": {\n      "get": { "operationId": "listOrders", "summary": "List orders", "tags": ["orders"] },\n      "post": { "operationId": "createOrder", "summary": "Create order", "tags": ["orders"] }\n    },\n    "/orders/{id}": {\n      "get": { "operationId": "getOrder", "summary": "Read one order", "tags": ["orders"] },\n      "delete": { "operationId": "cancelOrder", "summary": "Cancel order", "tags": ["orders"], "deprecated": true }\n    },\n    "/health": { "get": { "operationId": "health", "summary": "Liveness probe", "tags": ["ops"] } }\n  }\n}' },
      { k: 'method', l: 'Filter method', t: 'select', v: 'all', opts: ['all', 'get', 'post', 'put', 'patch', 'delete'] },
      { k: 'tag', l: 'Filter tag (blank = all)', t: 'text', v: '' },
      { k: 'desc', l: 'Show descriptions', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      if (!T(v.spec)) return 'Paste an OpenAPI 3 document (JSON or YAML) to see its endpoints.\n\nTip: the paths object is the only required part for this view.';
      let doc;
      try {
        doc = JSON.parse(v.spec);
      } catch (e1) {
        try { doc = parseYaml(v.spec); } catch (e2) { doc = null; }
      }
      if (!doc || typeof doc !== 'object') return 'That document could not be parsed as JSON or YAML.\n\nCheck for a missing brace, a stray tab, or an unquoted colon in a path key.';
      const info = doc.info || {};
      const paths = doc.paths && typeof doc.paths === 'object' ? doc.paths : {};
      const methods = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'];
      const wantMethod = T(v.method) || 'all';
      const wantTag = T(v.tag).toLowerCase();
      const ops = [];
      Object.keys(paths).forEach((p) => {
        const item = paths[p];
        if (!item || typeof item !== 'object') return;
        methods.forEach((m) => {
          const op = item[m];
          if (!op || typeof op !== 'object') return;
          const tags = Array.isArray(op.tags) ? op.tags : [];
          ops.push({
            method: m.toUpperCase(), path: p,
            summary: T(op.summary || op.description || '') || '(no summary)',
            id: T(op.operationId || '') || '—',
            tags: tags.length ? tags.join(', ') : '—',
            deprecated: !!op.deprecated
          });
        });
      });
      const filtered = ops.filter((o) => (wantMethod === 'all' || o.method.toLowerCase() === wantMethod) && (!wantTag || o.tags.toLowerCase().indexOf(wantTag) >= 0));
      const tagCounts = {};
      ops.forEach((o) => { o.tags.split(', ').forEach((t) => { if (t !== '—') tagCounts[t] = (tagCounts[t] || 0) + 1; }); });
      const servers = Array.isArray(doc.servers) ? doc.servers.map((s) => T(s && s.url)).filter(Boolean) : [];
      const schemes = doc.components && doc.components.securitySchemes ? Object.keys(doc.components.securitySchemes) : [];
      const out = [];
      out.push('OPENAPI VIEW  ' + (T(info.title) || 'untitled') + ' ' + (T(info.version) || ''));
      out.push(repeatStr('=', 54));
      out.push('Spec version : ' + (T(doc.openapi) || T(doc.swagger) || 'unknown'));
      out.push('Paths        : ' + Object.keys(paths).length);
      out.push('Operations   : ' + ops.length + ' (showing ' + filtered.length + ')');
      if (servers.length) out.push('Servers      : ' + servers.join(', '));
      if (schemes.length) out.push('Auth schemes : ' + schemes.join(', '));
      if (T(info.description)) out.push('About        : ' + cut(T(info.description), 120));
      out.push('');
      if (!ops.length) return out.join('\n') + 'No operations found under paths. Every path needs at least one method key.';
      const rows = filtered.map((o) => [o.method, o.path, cut(o.summary, 34), o.id, cut(o.tags, 20), o.deprecated ? 'yes' : '']);
      out.push(table(['Method', 'Path', 'Summary', 'Operation', 'Tags', 'Dep'], rows));
      out.push('');
      out.push('Tag load: ' + (Object.keys(tagCounts).length ? Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a]).map((t) => t + ' (' + tagCounts[t] + ')').join(', ') : 'untagged'));
      const missingIds = ops.filter((o) => o.id === '—').length;
      const dep = ops.filter((o) => o.deprecated).length;
      out.push('Doc hygiene: ' + missingIds + ' operation(s) without an operationId, ' + dep + ' deprecated.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-batch-rename',
    group: G,
    cat: 'dev',
    name: 'Batch Rename Planner',
    desc: 'Preview a token-based rename for a list of files and catch collisions before anything moves.',
    fields: [
      { k: 'files', l: 'File names (one per line)', t: 'textarea', rows: 7, v: 'IMG_0421.JPG\nIMG_0422.JPG\nIMG_0423.JPG\nsite draft final.txt\ninvoice (1).pdf' },
      { k: 'pattern', l: 'Rename pattern', t: 'text', v: '{date}-{kebab}-{pad}{ext}' },
      { k: 'start', l: 'Counter start', t: 'number', v: 1 },
      { k: 'pad', l: 'Counter digits', t: 'number', v: 3 },
      { k: 'date', l: 'Date token value', t: 'text', v: '2027-01-02' },
      { k: 'ext', l: 'Force extension (blank = keep)', t: 'text', v: '' }
    ],
    run: (v) => {
      const files = filled(v.files).map((f) => f.replace(/^.*[\\/]/, ''));
      if (!files.length) return 'Paste one file name per line to preview the rename.';
      const pattern = T(v.pattern) || '{name}{ext}';
      const start = Math.floor(num(v.start, 1));
      const digits = clampInt(v.pad, 1, 8);
      const dateVal = T(v.date) || '2027-01-02';
      const forced = T(v.ext).replace(/^\./, '');
      const rows = [];
      const targets = {};
      const warnings = [];
      const script = [];
      files.forEach((file, i) => {
        const dot = file.lastIndexOf('.');
        const base = dot > 0 ? file.slice(0, dot) : file;
        const ext = dot > 0 ? file.slice(dot + 1) : '';
        const n = start + i;
        let next = pattern
          .replace(/\{name\}/g, base)
          .replace(/\{ext\}/g, forced ? '.' + forced : (ext ? '.' + ext : ''))
          .replace(/\{kebab\}/g, slug(base) || 'file')
          .replace(/\{lower\}/g, base.toLowerCase())
          .replace(/\{upper\}/g, base.toUpperCase())
          .replace(/\{date\}/g, dateVal)
          .replace(/\{pad\}/g, String(n).padStart(digits, '0'))
          .replace(/\{n\}/g, String(n));
        if (forced) next = next.replace(/\.[A-Za-z0-9]+$/, '') + '.' + forced;
        if (!next) next = 'file-' + String(n).padStart(digits, '0');
        if (/[<>:"/\\|?*\u0000-\u001f]/.test(next)) warnings.push(next + ' contains a character that Windows rejects.');
        if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(next)) warnings.push(next + ' is a reserved Windows device name.');
        if (next.length > 120) warnings.push(next.slice(0, 30) + '… is longer than 120 characters.');
        const key = next.toLowerCase();
        if (targets[key] !== undefined) warnings.push('Collision: ' + file + ' and ' + targets[key] + ' both become ' + next + '.');
        targets[key] = file;
        rows.push([cut(file, 30), cut(next, 38), String(n), next === file ? 'unchanged' : 'rename']);
        script.push('mv -- ' + JSON.stringify(file) + ' ' + JSON.stringify(next));
      });
      const changed = rows.filter((r) => r[3] === 'rename').length;
      return [
        'BATCH RENAME PREVIEW  ' + files.length + ' file(s)',
        repeatStr('=', 56),
        'Pattern : ' + pattern,
        'Counter : ' + start + ' with ' + digits + ' digit(s)',
        '',
        table(['Current name', 'New name', 'No.', 'Action'], rows),
        '',
        'Summary: ' + changed + ' rename(s), ' + (files.length - changed) + ' untouched, ' + uniq(files.map((f) => f.toLowerCase())).length + ' unique inputs.',
        '',
        'Shell script (review before running)',
        repeatStr('-', 56),
        script.join('\n'),
        '',
        'Checks',
        repeatStr('-', 56),
        warnings.length ? warnings.map((w) => '- ' + w).join('\n') : '- No collisions, no illegal characters, all names unique.',
        'Tokens available: {name} {ext} {n} {pad} {date} {kebab} {lower} {upper}'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-graph-paper',
    group: G,
    cat: 'dev',
    name: 'Graph Paper Generator',
    desc: 'Generate a print-ready millimetre grid as SVG, with major lines and a clean margin.',
    fields: [
      { k: 'page', l: 'Paper size', t: 'select', v: 'A4', opts: ['A4', 'A5', 'Letter'] },
      { k: 'orient', l: 'Orientation', t: 'select', v: 'portrait', opts: ['portrait', 'landscape'] },
      { k: 'grid', l: 'Minor grid (mm)', t: 'number', v: 5 },
      { k: 'major', l: 'Major line every (cells)', t: 'number', v: 5 },
      { k: 'margin', l: 'Margin (mm)', t: 'number', v: 12 },
      { k: 'style', l: 'Grid style', t: 'select', v: 'lines', opts: ['lines', 'dots'] },
      { k: 'color', l: 'Line colour', t: 'text', v: '#94a3b8' }
    ],
    run: (v) => {
      const size = { A4: [210, 297], A5: [148, 210], Letter: [215.9, 279.4] }[T(v.page)] || [210, 297];
      const w = T(v.orient) === 'landscape' ? Math.max(size[0], size[1]) : Math.min(size[0], size[1]);
      const h = T(v.orient) === 'landscape' ? Math.min(size[0], size[1]) : Math.max(size[0], size[1]);
      const grid = clamp(num(v.grid), 1, 20);
      const major = clampInt(v.major, 2, 20);
      const margin = clamp(num(v.margin), 0, 40);
      const ink = rgb2hex.apply(null, hex2rgb(v.color));
      const usableW = Math.max(0, w - margin * 2);
      const usableH = Math.max(0, h - margin * 2);
      const cols = Math.floor(usableW / grid);
      const rows = Math.floor(usableH / grid);
      const majorStep = grid * major;
      const gridW = cols * grid;
      const gridH = rows * grid;
      const dots = T(v.style) === 'dots';
      let svg;
      if (dots) {
        svg = [
          '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + 'mm" height="' + h + 'mm" viewBox="0 0 ' + w + ' ' + h + '">',
          '  <defs>',
          '    <pattern id="dots" width="' + grid + '" height="' + grid + '" patternUnits="userSpaceOnUse">',
          '      <circle cx="' + grid + '" cy="' + grid + '" r="0.18" fill="' + ink + '"/>',
          '    </pattern>',
          '  </defs>',
          '  <rect width="' + w + '" height="' + h + '" fill="#ffffff"/>',
          '  <rect x="' + margin + '" y="' + margin + '" width="' + gridW + '" height="' + gridH + '" fill="url(#dots)"/>',
          '</svg>'
        ].join('\n');
      } else {
        svg = [
          '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + 'mm" height="' + h + 'mm" viewBox="0 0 ' + w + ' ' + h + '">',
          '  <defs>',
          '    <pattern id="minor" width="' + grid + '" height="' + grid + '" patternUnits="userSpaceOnUse">',
          '      <path d="M ' + grid + ' 0 L 0 0 0 ' + grid + '" fill="none" stroke="' + ink + '" stroke-width="0.12"/>',
          '    </pattern>',
          '    <pattern id="major" width="' + majorStep + '" height="' + majorStep + '" patternUnits="userSpaceOnUse">',
          '      <rect width="' + majorStep + '" height="' + majorStep + '" fill="url(#minor)"/>',
          '      <path d="M ' + majorStep + ' 0 L 0 0 0 ' + majorStep + '" fill="none" stroke="' + ink + '" stroke-width="0.35" opacity="0.75"/>',
          '    </pattern>',
          '  </defs>',
          '  <rect width="' + w + '" height="' + h + '" fill="#ffffff"/>',
          '  <rect x="' + margin + '" y="' + margin + '" width="' + gridW + '" height="' + gridH + '" fill="url(#major)"/>',
          '</svg>'
        ].join('\n');
      }
      return [
        'GRAPH PAPER  ' + T(v.page) + ' / ' + T(v.orient) + ' / ' + grid + 'mm',
        repeatStr('=', 50),
        table(['Property', 'Value'], [
          ['Sheet', w + ' x ' + h + ' mm'],
          ['Printable area', usableW.toFixed(1) + ' x ' + usableH.toFixed(1) + ' mm'],
          ['Minor grid', grid + ' mm'],
          ['Major grid', majorStep + ' mm'],
          ['Cells across', String(cols)],
          ['Cells down', String(rows)],
          ['Cells per sheet', String(cols * rows)],
          ['Style', dots ? 'dots' : 'lines']
        ]),
        '',
        'Print CSS',
        repeatStr('-', 50),
        '@page { size: ' + T(v.page) + ' ' + T(v.orient) + '; margin: 0; }\nbody { margin: 0; }\nsvg { display: block; }',
        '',
        'SVG',
        repeatStr('-', 50),
        svg,
        '',
        'Save the SVG as a file and print at 100% scale; browsers keep millimetre units exact, so the 5mm grid stays 5mm.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-planner',
    group: G,
    cat: 'text',
    name: 'Day Block Planner',
    desc: 'Fit a task list into fixed time blocks, insert breaks and show what genuinely fits today.',
    fields: [
      { k: 'start', l: 'Day starts at', t: 'text', v: '08:30' },
      { k: 'end', l: 'Day ends at', t: 'text', v: '18:00' },
      { k: 'block', l: 'Block length (minutes)', t: 'number', v: 30 },
      { k: 'tasks', l: 'Tasks (name | minutes)', t: 'textarea', rows: 7, v: 'Draft the launch spec | 90\nReview pull requests | 45\nClient call prep | 30\nClient call | 60\nInbox and admin | 30\nWrite release notes | 60\nFix layout bug | 60' },
      { k: 'breaks', l: 'Insert breaks', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'breakLen', l: 'Break length (minutes)', t: 'number', v: 15 },
      { k: 'buffer', l: 'End-of-day buffer (minutes)', t: 'number', v: 20 }
    ],
    run: (v) => {
      const parseHM = (s, fb) => {
        const m = S(s).match(/(\d{1,2}):(\d{2})/);
        if (!m) return fb;
        return clamp(+m[1], 0, 23) * 60 + clamp(+m[2], 0, 59);
      };
      const dayStart = parseHM(v.start, 510);
      const dayEnd = parseHM(v.end, 1080);
      if (dayEnd <= dayStart) return 'The day ends before it starts. Set an end time later than ' + fromMins(dayStart) + '.';
      const blockLen = clampInt(v.block, 10, 120);
      const breakLen = clampInt(v.breakLen, 5, 60);
      const buffer = clampInt(v.buffer, 0, 180);
      const workEnd = Math.max(dayStart, dayEnd - buffer);
      const taskList = pipeRows(v.tasks).map((r) => {
        const name = r[0] || 'Task';
        const mins = clamp(Math.round(num(r[1], 30)), 5, 600);
        return { name, mins, left: mins };
      }).filter((t) => T(t.name));
      if (!taskList.length) return 'Add at least one task as "name | minutes".';
      const blocks = [];
      let clock = dayStart;
      let sinceBreak = 0;
      let breaksTaken = 0;
      const unscheduled = [];
      taskList.forEach((task) => {
        while (task.left > 0) {
          if (clock >= workEnd) { unscheduled.push(task); return; }
          if (T(v.breaks) === 'yes' && sinceBreak >= 90 && clock + breakLen <= workEnd) {
            blocks.push({ s: clock, e: clock + breakLen, label: 'Break', kind: 'break' });
            clock += breakLen;
            sinceBreak = 0;
            breaksTaken++;
          }
          const room = Math.min(task.left, blockLen, workEnd - clock);
          if (room <= 0) { unscheduled.push(task); return; }
          blocks.push({ s: clock, e: clock + room, label: task.name, kind: task.left === room ? 'done' : 'part' });
          clock += room;
          task.left -= room;
          sinceBreak += room;
        }
      });
      const scheduledMin = blocks.filter((b) => b.kind !== 'break').reduce((s, b) => s + (b.e - b.s), 0);
      const totalMin = dayEnd - dayStart;
      const rows = blocks.map((b) => [fromMins(b.s), fromMins(b.e), String(b.e - b.s), b.label, b.kind === 'break' ? 'break' : b.kind === 'part' ? 'continued' : 'task']);
      const out = [];
      out.push('DAY PLAN  ' + fromMins(dayStart) + ' - ' + fromMins(dayEnd));
      out.push(repeatStr('=', 50));
      out.push(table(['From', 'To', 'Min', 'Block', 'Kind'], rows));
      out.push('');
      out.push('Totals');
      out.push(repeatStr('-', 50));
      out.push('Working time     : ' + scheduledMin + ' min of ' + (workEnd - dayStart) + ' min available');
      out.push('Breaks           : ' + breaksTaken + ' x ' + breakLen + ' min');
      out.push('Unused before buffer: ' + Math.max(0, workEnd - clock) + ' min');
      out.push('Buffer           : ' + buffer + ' min (ends ' + fromMins(dayEnd) + ')');
      out.push('Load             : ' + pctOf(safeDiv(scheduledMin, Math.max(1, workEnd - dayStart)) * 100));
      out.push('Day span         : ' + (totalMin / 60).toFixed(1) + ' h');
      out.push('');
      if (unscheduled.length) {
        out.push('Did not fit (' + unscheduled.length + ')');
        out.push(repeatStr('-', 50));
        out.push(unscheduled.map((t) => '- ' + t.name + ': ' + t.left + ' of ' + t.mins + ' min left').join('\n'));
        out.push('');
        out.push('Move ' + Math.ceil(unscheduled.reduce((s, t) => s + t.left, 0) / blockLen) + ' block(s) to tomorrow, or start ' +
          Math.ceil(unscheduled.reduce((s, t) => s + t.left, 0) / 60) + ' hour(s) earlier.');
      } else {
        out.push('Everything fits. The last task ends at ' + fromMins(clock) + ', leaving ' + Math.max(0, workEnd - clock) + ' min of slack before the buffer.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-word-puzzle',
    group: G,
    cat: 'text',
    name: 'Word Search Builder',
    desc: 'Place a word list into a letter grid with eight directions and an optional answer key.',
    fields: [
      { k: 'words', l: 'Words (comma or line separated)', t: 'textarea', rows: 5, v: 'SPLIT, CRAFT, STUDIO, GRID, PIXEL, CANVAS, LAYOUT, EXPORT' },
      { k: 'size', l: 'Grid size', t: 'number', v: 12 },
      { k: 'dirs', l: 'Directions', t: 'select', v: '8', opts: [{ v: '8', l: 'All eight' }, { v: '4', l: 'Four straight' }] },
      { k: 'seed', l: 'Puzzle seed', t: 'number', v: 23 },
      { k: 'answers', l: 'Include answer key', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const size = clampInt(v.size, 6, 24);
      const words = uniq(itemsList(v.words).map((w) => w.toUpperCase().replace(/[^A-Z]/g, '')).filter((w) => w.length >= 2 && w.length <= size));
      if (!words.length) return 'Add at least one word of 2-' + size + ' letters (A-Z only).';
      const dirSet = T(v.dirs) === '4'
        ? [[0, 1], [1, 0], [1, 1], [1, -1]]
        : [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      const grid = [];
      for (let r = 0; r < size; r++) grid.push(new Array(size).fill(''));
      const rng = makeRng(num(v.seed, 1));
      const placed = [];
      const skipped = [];
      words.slice().sort((a, b) => b.length - a.length).forEach((word) => {
        let ok = false;
        for (let attempt = 0; attempt < 240 && !ok; attempt++) {
          const dir = dirSet[Math.floor(rng() * dirSet.length) % dirSet.length];
          const r0 = Math.floor(rng() * size);
          const c0 = Math.floor(rng() * size);
          const rEnd = r0 + dir[0] * (word.length - 1);
          const cEnd = c0 + dir[1] * (word.length - 1);
          if (rEnd < 0 || cEnd < 0 || rEnd >= size || cEnd >= size) continue;
          let clash = false;
          for (let i = 0; i < word.length && !clash; i++) {
            const ch = grid[r0 + dir[0] * i][c0 + dir[1] * i];
            if (ch && ch !== word[i]) clash = true;
          }
          if (clash) continue;
          for (let i = 0; i < word.length; i++) grid[r0 + dir[0] * i][c0 + dir[1] * i] = word[i];
          placed.push({ word, r: r0, c: c0, dr: dir[0], dc: dir[1] });
          ok = true;
        }
        if (!ok) skipped.push(word);
      });
      const alphabet = 'EEEEAAAARRRIIOOTTNNSSLLCCDDMMPPUUGGBBFFHHVVWWYYKJXQZ';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!grid[r][c]) grid[r][c] = alphabet[Math.floor(rng() * alphabet.length) % alphabet.length];
        }
      }
      const dirName = (dr, dc) => {
        if (dr === 0 && dc === 1) return 'east';
        if (dr === 0 && dc === -1) return 'west';
        if (dr === 1 && dc === 0) return 'south';
        if (dr === -1 && dc === 0) return 'north';
        if (dr === 1 && dc === 1) return 'south-east';
        if (dr === 1 && dc === -1) return 'south-west';
        if (dr === -1 && dc === 1) return 'north-east';
        return 'north-west';
      };
      const puzzle = grid.map((row) => row.join(' ')).join('\n');
      const key = [];
      const keyGrid = grid.map((row) => row.map(() => '·'));
      placed.forEach((p) => {
        for (let i = 0; i < p.word.length; i++) keyGrid[p.r + p.dr * i][p.c + p.dc * i] = p.word[i];
      });
      placed.forEach((p) => key.push([p.word, String(p.r + 1), String(p.c + 1), dirName(p.dr, p.dc), String(p.word.length)]));
      const out = [];
      out.push('WORD SEARCH  ' + size + ' x ' + size + '  /  ' + placed.length + ' word(s) placed');
      out.push(repeatStr('=', 50));
      out.push(puzzle);
      out.push('');
      out.push(table(['Word', 'Row', 'Col', 'Direction', 'Len'], key));
      if (skipped.length) out.push('\nCould not place: ' + skipped.join(', ') + '. Try a larger grid or shorter words.');
      if (T(v.answers) === 'yes') {
        out.push('');
        out.push('ANSWER KEY');
        out.push(repeatStr('-', 50));
        out.push(keyGrid.map((row) => row.join(' ')).join('\n'));
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-security-headers',
    group: G,
    cat: 'dev',
    name: 'Security Header Generator',
    desc: 'Assemble a hardened response-header set and print it for nginx, Apache, Netlify or Express.',
    fields: [
      { k: 'server', l: 'Target server', t: 'select', v: 'nginx', opts: ['nginx', 'apache', 'netlify', 'express'] },
      { k: 'csp', l: 'Content-Security-Policy', t: 'select', v: 'strict', opts: [{ v: 'strict', l: 'Strict (self only)' }, { v: 'moderate', l: 'Moderate (inline styles allowed)' }, { v: 'off', l: 'Omit CSP' }] },
      { k: 'hsts', l: 'HSTS max-age (days)', t: 'number', v: 180 },
      { k: 'frame', l: 'Framing policy', t: 'select', v: 'DENY', opts: ['DENY', 'SAMEORIGIN'] },
      { k: 'referrer', l: 'Referrer policy', t: 'select', v: 'strict-origin-when-cross-origin', opts: ['no-referrer', 'strict-origin-when-cross-origin', 'same-origin'] },
      { k: 'permissions', l: 'Permissions-Policy', t: 'text', v: 'camera=(), microphone=(), geolocation=()' },
      { k: 'report', l: 'CSP report URI (optional)', t: 'text', v: '' }
    ],
    run: (v) => {
      const cspMode = T(v.csp) || 'strict';
      const hstsDays = clampInt(v.hsts, 0, 730);
      const frame = T(v.frame) === 'SAMEORIGIN' ? 'SAMEORIGIN' : 'DENY';
      const referrer = T(v.referrer) || 'strict-origin-when-cross-origin';
      const perms = T(v.permissions) || 'camera=(), microphone=(), geolocation=()';
      const report = T(v.report);
      const csp = [];
      if (cspMode !== 'off') {
        csp.push("default-src 'self'");
        csp.push("base-uri 'self'");
        csp.push("object-src 'none'");
        csp.push("frame-ancestors " + (frame === 'DENY' ? "'none'" : "'self'"));
        csp.push("form-action 'self'");
        csp.push("img-src 'self' data:");
        csp.push("font-src 'self'");
        if (cspMode === 'strict') {
          csp.push("script-src 'self'");
          csp.push("style-src 'self'");
          csp.push("connect-src 'self'");
        } else {
          csp.push("script-src 'self' 'unsafe-inline'");
          csp.push("style-src 'self' 'unsafe-inline'");
          csp.push("connect-src 'self' https:");
        }
        csp.push('upgrade-insecure-requests');
        if (report) csp.push('report-uri ' + report);
      }
      const headers = [];
      if (csp.length) headers.push(['Content-Security-Policy', csp.join('; ')]);
      if (hstsDays > 0) headers.push(['Strict-Transport-Security', 'max-age=' + hstsDays * 86400 + '; includeSubDomains']);
      headers.push(['X-Content-Type-Options', 'nosniff']);
      headers.push(['X-Frame-Options', frame]);
      headers.push(['Referrer-Policy', referrer]);
      headers.push(['Permissions-Policy', perms]);
      headers.push(['Cross-Origin-Opener-Policy', 'same-origin']);
      headers.push(['Cross-Origin-Resource-Policy', 'same-origin']);
      const server = T(v.server) || 'nginx';
      let snippet = '';
      if (server === 'nginx') {
        snippet = '# inside the server { } block\n' + headers.map((h) => 'add_header ' + h[0] + ' "' + h[1] + '" always;').join('\n');
      } else if (server === 'apache') {
        snippet = '# inside <VirtualHost> or .htaccess with mod_headers enabled\n' + headers.map((h) => 'Header always set ' + h[0] + ' "' + h[1] + '"').join('\n');
      } else if (server === 'netlify') {
        snippet = '/*\n' + headers.map((h) => '  ' + h[0] + ': ' + h[1]).join('\n');
      } else {
        snippet = [
          "const helmet = require('helmet');",
          'app.use((req, res, next) => {',
          headers.map((h) => "  res.setHeader(" + JSON.stringify(h[0]) + ', ' + JSON.stringify(h[1]) + ');').join('\n'),
          '  next();',
          '});'
        ].join('\n');
      }
      const checks = [
        ['CSP present', csp.length > 0],
        ['HSTS at least 180 days', hstsDays >= 180],
        ['No framing allowed', frame === 'DENY'],
        ['Referrer trimmed', referrer !== 'unsafe-url'],
        ['Sniffing blocked', true],
        ['Permissions limited', perms.indexOf('=') >= 0],
        ['COOP set', true],
        ['CORP set', true]
      ];
      const pass = checks.filter((c) => c[1]).length;
      const grade = pass >= 8 ? 'A' : pass >= 7 ? 'B' : pass >= 6 ? 'C' : pass >= 4 ? 'D' : 'F';
      return [
        'SECURITY HEADERS  ' + server + '  /  grade ' + grade + ' (' + pass + '/8)',
        repeatStr('=', 54),
        snippet,
        '',
        'Header set',
        repeatStr('-', 54),
        table(['Header', 'Value'], headers.map((h) => [h[0], cut(h[1], 58)])),
        '',
        'Audit',
        repeatStr('-', 54),
        checks.map((c) => (c[1] ? '[x] ' : '[ ] ') + c[0]).join('\n'),
        '',
        hstsDays > 0 && hstsDays < 365
          ? 'Note: preload lists expect max-age of at least 31536000 seconds (365 days).'
          : 'Note: submit the domain to the HSTS preload list only after every subdomain is HTTPS-ready.',
        cspMode === 'moderate' ? 'Moderate CSP keeps unsafe-inline, so treat it as a stepping stone, not the destination.' : '',
        report ? 'Violations are posted to ' + report + '; check that endpoint before enforcing.' : 'Add a report-uri first if you want to catch breakage before enforcing the policy.'
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-sorting-visualizer',
    group: G,
    cat: 'dev',
    name: 'Sorting Step Visualizer',
    desc: 'Watch a sort unfold as text: every comparison and swap, with counts and complexity.',
    fields: [
      { k: 'nums', l: 'Numbers to sort', t: 'text', v: '5, 3, 8, 1, 9, 2, 7, 4' },
      { k: 'algo', l: 'Algorithm', t: 'select', v: 'bubble', opts: [{ v: 'bubble', l: 'Bubble sort' }, { v: 'insertion', l: 'Insertion sort' }, { v: 'selection', l: 'Selection sort' }, { v: 'quick', l: 'Quick sort (Lomuto)' }, { v: 'merge', l: 'Merge sort' }] },
      { k: 'maxSteps', l: 'Steps to show', t: 'number', v: 24 },
      { k: 'arrays', l: 'Show array after each step', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      let arr = numList(v.nums).map((x) => Math.round(x));
      if (arr.length < 2) arr = [5, 3, 8, 1, 9, 2, 7, 4];
      if (arr.length > 60) arr = arr.slice(0, 60);
      const initial = arr.slice();
      const maxSteps = clampInt(v.maxSteps, 1, 200);
      const showArray = T(v.arrays) !== 'no';
      const steps = [];
      let comparisons = 0;
      let swaps = 0;
      const record = (label, snapshot, kind) => {
        if (steps.length < maxSteps) steps.push({ label, array: snapshot.join(' '), kind });
      };
      const algo = T(v.algo) || 'bubble';
      const a = arr.slice();
      if (algo === 'bubble') {
        for (let i = 0; i < a.length - 1; i++) {
          for (let j = 0; j < a.length - 1 - i; j++) {
            comparisons++;
            if (a[j] > a[j + 1]) {
              const t = a[j]; a[j] = a[j + 1]; a[j + 1] = t;
              swaps++;
              record('swap ' + a[j + 1] + ' and ' + a[j] + ' at [' + j + ',' + (j + 1) + ']', a, 'swap');
            } else record('compare ' + a[j] + ' <= ' + a[j + 1] + ' at [' + j + ',' + (j + 1) + ']', a, 'compare');
          }
        }
      } else if (algo === 'insertion') {
        for (let i = 1; i < a.length; i++) {
          const key = a[i];
          let j = i - 1;
          comparisons++;
          while (j >= 0 && a[j] > key) {
            a[j + 1] = a[j];
            swaps++;
            record('shift ' + a[j] + ' right of ' + key, a, 'swap');
            j--;
            comparisons++;
          }
          a[j + 1] = key;
          record('place ' + key + ' at index ' + (j + 1), a, 'place');
        }
      } else if (algo === 'selection') {
        for (let i = 0; i < a.length - 1; i++) {
          let min = i;
          for (let j = i + 1; j < a.length; j++) {
            comparisons++;
            if (a[j] < a[min]) min = j;
          }
          if (min !== i) {
            const t = a[i]; a[i] = a[min]; a[min] = t;
            swaps++;
            record('swap minimum ' + a[i] + ' into index ' + i, a, 'swap');
          } else record('index ' + i + ' already holds ' + a[i], a, 'compare');
        }
      } else if (algo === 'quick') {
        const qs = (lo, hi) => {
          if (lo >= hi) return;
          const pivot = a[hi];
          let i = lo;
          for (let j = lo; j < hi; j++) {
            comparisons++;
            if (a[j] < pivot) {
              if (i !== j) {
                const t = a[i]; a[i] = a[j]; a[j] = t;
                swaps++;
                record('move ' + a[i] + ' below pivot ' + pivot, a, 'swap');
              }
              i++;
            }
          }
          const t = a[i]; a[i] = a[hi]; a[hi] = t;
          if (i !== hi) { swaps++; record('pivot ' + pivot + ' to index ' + i, a, 'swap'); }
          qs(lo, i - 1);
          qs(i + 1, hi);
        };
        qs(0, a.length - 1);
      } else {
        const ms = (list) => {
          if (list.length <= 1) return list;
          const mid = Math.floor(list.length / 2);
          const left = ms(list.slice(0, mid));
          const right = ms(list.slice(mid));
          const merged = [];
          let i = 0, j = 0;
          while (i < left.length && j < right.length) {
            comparisons++;
            if (left[i] <= right[j]) merged.push(left[i++]);
            else { merged.push(right[j++]); swaps++; record('merge ' + merged[merged.length - 1] + ' across halves', a, 'merge'); }
          }
          while (i < left.length) merged.push(left[i++]);
          while (j < right.length) merged.push(right[j++]);
          return merged;
        };
        const sorted = ms(a.slice());
        for (let i = 0; i < a.length; i++) a[i] = sorted[i];
        record('final merge complete', a, 'merge');
      }
      const sortedOk = a.every((x, i) => i === 0 || a[i - 1] <= x);
      const complexity = { bubble: 'O(n^2) time, O(1) space, stable', insertion: 'O(n^2) time, O(1) space, stable', selection: 'O(n^2) time, O(1) space, unstable', quick: 'O(n log n) average, O(n^2) worst, in place', merge: 'O(n log n) time, O(n) space, stable' }[algo];
      return [
        'SORT TRACE  ' + algo,
        repeatStr('=', 52),
        'Input      : ' + initial.join(' '),
        'Output     : ' + a.join(' '),
        'Sorted     : ' + (sortedOk ? 'yes' : 'no'),
        'Comparisons: ' + comparisons,
        'Swaps/moves: ' + swaps,
        'Steps shown: ' + steps.length + (steps.length >= maxSteps ? ' (truncated)' : ''),
        '',
        'Complexity: ' + complexity,
        '',
        table(['#', 'Action', showArray ? 'Array' : ''].slice(0, showArray ? 3 : 2),
          steps.map((s, i) => [String(i + 1), s.label].concat(showArray ? [s.array] : []))),
        '',
        'Stability note: ' + (algo === 'selection' || algo === 'quick' ? 'equal keys may change order.' : 'equal keys keep their original order.')
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-xpath-tester',
    group: G,
    cat: 'dev',
    name: 'XPath Query Tester',
    desc: 'Run a practical XPath subset against pasted XML and inspect each matching node.',
    fields: [
      { k: 'xml', l: 'XML document', t: 'textarea', rows: 9, v: '<catalog owner="studio">\n  <book id="b1" stock="4">\n    <title>Binding Basics</title>\n    <price currency="INR">640</price>\n  </book>\n  <book id="b2" stock="0">\n    <title>Press Finishing</title>\n    <price currency="INR">980</price>\n  </book>\n  <book id="b3" stock="7">\n    <title>Paper Grains</title>\n    <price currency="USD">14</price>\n  </book>\n</catalog>' },
      { k: 'path', l: 'XPath expression', t: 'text', v: '//book[@stock>0]/title' },
      { k: 'limit', l: 'Maximum results', t: 'number', v: 8 }
    ],
    run: (v) => {
      if (!T(v.xml)) return 'Paste an XML document to query.';
      if (!T(v.path)) return 'Enter an XPath such as /catalog/book/title or //book[@id="b2"].';
      const root = parseXmlLite(v.xml);
      const rawPath = T(v.path);
      const deepFirst = rawPath.indexOf('//') === 0;
      const segs = splitXPath(rawPath.replace(/^\/+/, ''));
      if (!segs.length) return 'The expression has no path steps.';
      let current = [root];
      let firstStep = true;
      const trace = [];
      for (let si = 0; si < segs.length; si++) {
        const seg = segs[si];
        const nameMatch = seg.match(/^([^\[]*)/);
        let name = T(nameMatch ? nameMatch[1] : '');
        if (!name) name = '*';
        const preds = [];
        const pre = /\[([^\]]*)\]/g;
        let pm;
        while ((pm = pre.exec(seg))) preds.push(T(pm[1]));
        const deep = firstStep && deepFirst;
        const pool = [];
        current.forEach((node) => {
          const walk = (n, recurse) => {
            n.children.forEach((c) => {
              if (name === '*' || c.name === name) pool.push(c);
              if (recurse) walk(c, true);
            });
          };
          walk(node, deep);
        });
        let next = pool;
        preds.forEach((pred) => {
          if (/^\d+$/.test(pred)) {
            const idx = parseInt(pred, 10);
            next = next.filter((_, i) => i === idx - 1);
          } else if (pred === 'last()') {
            next = next.length ? [next[next.length - 1]] : [];
          } else if (/^@[\w:.-]+$/.test(pred)) {
            const key = pred.slice(1);
            next = next.filter((n) => Object.prototype.hasOwnProperty.call(n.attrs, key));
          } else if (/^@[\w:.-]+\s*=/.test(pred)) {
            const am = pred.match(/^@([\w:.-]+)\s*=\s*['"]?([^'"]*)['"]?$/);
            if (am) next = next.filter((n) => S(n.attrs[am[1]]) === am[2]);
          } else if (/^text\(\)\s*=/.test(pred)) {
            const tm = pred.match(/^text\(\)\s*=\s*['"]?([^'"]*)['"]?$/);
            if (tm) next = next.filter((n) => T(deepText(n)) === tm[1]);
          } else if (/^@[\w:.-]+[><]=?/.test(pred)) {
            const cm = pred.match(/^@([\w:.-]+)\s*([><]=?)\s*(-?\d+(?:\.\d+)?)$/);
            if (cm) {
              const key = cm[1], op = cm[2], val = parseFloat(cm[3]);
              next = next.filter((n) => {
                const nv = parseFloat(n.attrs[key]);
                if (!Number.isFinite(nv)) return false;
                return op === '>' ? nv > val : op === '<' ? nv < val : op === '>=' ? nv >= val : nv <= val;
              });
            }
          }
        });
        trace.push(seg + ' -> ' + next.length);
        current = next;
        firstStep = false;
        if (!current.length) break;
      }
      const limit = clampInt(v.limit, 1, 50);
      const shown = current.slice(0, limit);
      const totalLeaves = (() => {
        let n = 0;
        const walk = (node) => { node.children.forEach((c) => { n++; walk(c); }); };
        walk(root);
        return n;
      })();
      const out = [];
      out.push('XPATH TEST  ' + rawPath);
      out.push(repeatStr('=', 54));
      out.push(table(['Step', 'Matches'], trace.map((t, i) => [String(i + 1), t])));
      out.push('');
      out.push('Matched ' + current.length + ' node(s) in ' + totalLeaves + ' total elements');
      out.push('');
      out.push(table(['#', 'Path', 'Attributes', 'Text'], shown.map((n, i) => [
        String(i + 1),
        cut(nodePath(n), 34),
        cut(Object.keys(n.attrs).map((k) => k + '="' + n.attrs[k] + '"').join(' ') || '—', 28),
        cut(T(deepText(n)) || '(empty)', 34)
      ])));
      if (current.length > shown.length) out.push('… ' + (current.length - shown.length) + ' more');
      if (!current.length) {
        const sample = root.children.length ? root.children.map((c) => c.name).join(', ') : '(no elements)';
        out.push('No match. Root has: ' + sample + '.');
        out.push('Supported predicates: [n], [last()], [@attr], [@attr="value"], [@attr>0], [text()="value"], and leading //.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-decision-matrix',
    group: G,
    cat: 'text',
    name: 'Weighted Decision Matrix',
    desc: 'Score options against weighted criteria and see how stable the winner really is.',
    fields: [
      { k: 'criteria', l: 'Criteria (name | weight)', t: 'textarea', rows: 5, v: 'Setup speed | 5\nRunning cost | 4\nTeam familiarity | 3\nLong-term support | 2' },
      { k: 'options', l: 'Options (name: scores)', t: 'textarea', rows: 5, v: 'Build in-house: 6, 8, 9, 7\nBuy a platform: 9, 4, 6, 8\nHybrid: 7, 6, 8, 6' },
      { k: 'scale', l: 'Maximum score', t: 'number', v: 10 },
      { k: 'normalize', l: 'Show normalised %', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const crit = pipeRows(v.criteria).map((r) => ({ name: r[0] || 'Criterion', weight: Math.max(0, num(r[1], 1)) })).filter((c) => T(c.name));
      if (!crit.length) return 'Add at least one criterion as "Name | weight".';
      const scale = clamp(num(v.scale), 1, 100);
      const opts = [];
      filled(v.options).forEach((line) => {
        const idx = line.indexOf(':');
        if (idx < 1) return;
        const name = T(line.slice(0, idx));
        const scores = line.slice(idx + 1).split(',').map((x) => clamp(num(x, 0), 0, scale));
        opts.push({ name, scores });
      });
      if (!opts.length) return 'Add at least one option as "Name: score1, score2, ...".';
      const totalWeight = sumOf(crit.map((c) => c.weight)) || 1;
      opts.forEach((o) => {
        o.total = crit.reduce((s, c, i) => s + c.weight * (Number.isFinite(o.scores[i]) ? o.scores[i] : 0), 0);
        o.pct = safeDiv(o.total, totalWeight * scale, 0) * 100;
      });
      const ranked = opts.slice().sort((a, b) => b.total - a.total);
      const best = ranked[0];
      const runner = ranked[1];
      const rows = ranked.map((o, i) => [String(i + 1), cut(o.name, 22)].concat(crit.map((c, ci) => String(Number.isFinite(o.scores[ci]) ? o.scores[ci] : 0))).concat([
        o.total.toFixed(2), o.pct.toFixed(1) + '%'
      ]));
      const critBest = crit.map((c, i) => {
        const vals = opts.map((o) => (Number.isFinite(o.scores[i]) ? o.scores[i] : 0));
        return vals.indexOf(Math.max.apply(null, vals)) >= 0 ? opts[vals.indexOf(Math.max.apply(null, vals))].name : '—';
      });
      const sens = [];
      crit.forEach((c, i) => {
        if (c.weight <= 1) return;
        const alt = opts.map((o) => ({ name: o.name, total: crit.reduce((s, cc, j) => s + (j === i ? cc.weight - 1 : cc.weight) * (o.scores[j] || 0), 0) }));
        const w = alt.slice().sort((a, b) => b.total - a.total)[0];
        if (w.name !== best.name) sens.push('Dropping "' + c.name + '" by one weight point makes ' + w.name + ' the leader.');
      });
      return [
        'DECISION MATRIX  ' + opts.length + ' options / ' + crit.length + ' criteria',
        repeatStr('=', 56),
        'Weights: ' + crit.map((c) => c.name + ' ' + c.weight).join(' · ') + '  (total ' + totalWeight + ')',
        '',
        table(['#', 'Option'].concat(crit.map((c) => c.name + ' x' + c.weight)).concat(['Weighted', 'Of max']), rows),
        '',
        'Winner: ' + best.name + ' at ' + best.total.toFixed(2) + ' / ' + (totalWeight * scale).toFixed(0) + ' points (' + best.pct.toFixed(1) + '%)',
        runner ? 'Runner-up: ' + runner.name + ', ' + (best.total - runner.total).toFixed(2) + ' points behind (' + pctOf((safeDiv(best.total - runner.total, Math.max(1, best.total)) * 100)) + ').' : 'Only one option was scored.',
        ranked.filter((o, idx) => idx > 0 && o.total === runner.total && o !== runner).length ? 'Tied for second: ' + ranked.filter((o) => o.total === runner.total && o !== runner).map((o) => o.name).join(', ') + ' at the same total.' : '',
        '',
        'Strongest per criterion: ' + crit.map((c, i) => c.name + ' -> ' + critBest[i]).join(' · '),
        '',
        'Sensitivity',
        repeatStr('-', 56),
        sens.length ? sens.map((s) => '- ' + s).join('\n') : '- The winner holds even when any single weight drops by one point.',
        best.total === (runner ? runner.total : -1) ? '- The top two are tied; break the tie with a cost or risk check.' : '',
        '',
        'Scale used: 0-' + scale + '. Weighted score = sum(weight x score); the percentage divides by the maximum reachable score.'
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-expense-tracker',
    group: G,
    cat: 'text',
    name: 'Expense Ledger Analyzer',
    desc: 'Turn a dated expense list into category totals, daily burn, budget status and outliers.',
    fields: [
      { k: 'entries', l: 'Expenses (date | category | amount)', t: 'textarea', rows: 8, v: '2027-01-01 | Rent | 18000\n2027-01-01 | Groceries | 2400\n2027-01-02 | Transport | 320\n2027-01-02 | Coffee | 180\n2027-01-02 | Tools | 1650\n2027-01-01 | Utilities | 1450' },
      { k: 'budget', l: 'Monthly budget', t: 'number', v: 30000 },
      { k: 'cur', l: 'Currency symbol', t: 'text', v: '₹' },
      { k: 'days', l: 'Days in period', t: 'number', v: 31 }
    ],
    run: (v) => {
      const cur = T(v.cur) || '₹';
      const rows = filled(v.entries).map((line, i) => {
        const parts = line.split('|').map((x) => T(x));
        const amt = Math.abs(num(parts[2], 0));
        return { line: i + 1, date: parts[0] || '', cat: parts[1] || 'Uncategorised', amt, ok: /^\d{4}-\d{2}-\d{2}$/.test(parts[0] || '') && amt > 0 };
      });
      const valid = rows.filter((r) => r.ok);
      if (!valid.length) return 'Add rows in the format "YYYY-MM-DD | Category | amount".';
      const total = sumOf(valid.map((r) => r.amt));
      const byCat = {};
      valid.forEach((r) => { byCat[r.cat] = (byCat[r.cat] || 0) + r.amt; });
      const cats = Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a]);
      const budget = Math.max(0, num(v.budget));
      const days = clampInt(v.days, 1, 366);
      const dateSet = uniq(valid.map((r) => r.date)).sort();
      const first = dateSet[0], last = dateSet[dateSet.length - 1];
      const elapsed = (() => {
        const a = parseDT(first), b = parseDT(last);
        if (!a || !b) return days;
        return Math.max(1, Math.min(days, Math.round((b.min - a.min) / 1440) + 1));
      })();
      const dailyAvg = safeDiv(total, elapsed, 0);
      const projected = dailyAvg * days;
      const amounts = valid.map((r) => r.amt).sort((a, b) => a - b);
      const median = amounts.length % 2 ? amounts[(amounts.length - 1) / 2] : (amounts[amounts.length / 2 - 1] + amounts[amounts.length / 2]) / 2;
      const outliers = valid.filter((r) => r.amt > median * 2.5);
      const catRows = cats.map((c) => [c, money(byCat[c], cur), pctOf((byCat[c] / total) * 100), asciiBar(byCat[c], byCat[cats[0]], 16)]);
      const remaining = budget - total;
      const burn = budget > 0 ? (total / budget) * 100 : 0;
      const verdict = budget <= 0 ? 'No budget set.' : remaining >= 0 ? 'Within budget by ' + money(remaining, cur) + '.' : 'Over budget by ' + money(-remaining, cur) + '.';
      return [
        'EXPENSE LEDGER  ' + first + ' to ' + last,
        repeatStr('=', 56),
        'Entries      : ' + valid.length + ' valid / ' + rows.length + ' read',
        'Total spend  : ' + money(total, cur),
        'Largest      : ' + money(amounts[amounts.length - 1], cur),
        'Median entry : ' + money(median, cur),
        'Average entry: ' + money(safeDiv(total, valid.length), cur),
        'Days covered : ' + elapsed + ' of ' + days,
        'Daily burn   : ' + money(dailyAvg, cur),
        'Projected    : ' + money(projected, cur) + ' for ' + days + ' days' + (elapsed < 4 ? ' (early estimate)' : ''),
        '',
        'By category',
        repeatStr('-', 56),
        table(['Category', 'Spend', 'Share', 'Weight'], catRows),
        '',
        'Budget',
        repeatStr('-', 56),
        'Budget       : ' + money(budget, cur),
        'Used         : ' + pctOf(burn) + ' (' + money(total, cur) + ')',
        'Verdict      : ' + verdict,
        projected > budget && budget > 0 ? 'Pace alert   : at this rate you finish ' + money(projected - budget, cur) + ' over.' : 'Pace alert   : none.',
        '',
        'Outliers above 2.5x the median',
        repeatStr('-', 56),
        outliers.length ? outliers.map((r) => '- ' + r.date + ' · ' + r.cat + ' · ' + money(r.amt, cur)).join('\n') : '- None.',
        rows.some((r) => !r.ok) ? '\nSkipped lines: ' + rows.filter((r) => !r.ok).map((r) => r.line).join(', ') + ' (need a full date and a positive amount).' : ''
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-k8s-yaml',
    group: G,
    cat: 'dev',
    name: 'Kubernetes Manifest Builder',
    desc: 'Generate a Deployment, Service and optional Ingress with probes, resources and env wiring.',
    fields: [
      { k: 'name', l: 'Workload name', t: 'text', v: 'workshop-api' },
      { k: 'ns', l: 'Namespace', t: 'text', v: 'production' },
      { k: 'image', l: 'Image repository', t: 'text', v: 'ghcr.io/splitcraft/workshop-api' },
      { k: 'tag', l: 'Image tag', t: 'text', v: '2.4.1' },
      { k: 'replicas', l: 'Replicas', t: 'number', v: 3 },
      { k: 'port', l: 'Container port', t: 'number', v: 8080 },
      { k: 'env', l: 'Environment (KEY=value)', t: 'textarea', rows: 4, v: 'NODE_ENV=production\nLOG_LEVEL=info\nDB_POOL=12' },
      { k: 'cpuReq', l: 'CPU request', t: 'text', v: '100m' },
      { k: 'cpuLim', l: 'CPU limit', t: 'text', v: '500m' },
      { k: 'memReq', l: 'Memory request', t: 'text', v: '128Mi' },
      { k: 'memLim', l: 'Memory limit', t: 'text', v: '384Mi' },
      { k: 'health', l: 'Health path', t: 'text', v: '/healthz' },
      { k: 'svc', l: 'Service type', t: 'select', v: 'ClusterIP', opts: ['ClusterIP', 'NodePort', 'LoadBalancer'] },
      { k: 'ingress', l: 'Add Ingress', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'host', l: 'Ingress host', t: 'text', v: 'api.splitcraft.example' }
    ],
    run: (v) => {
      const name = slug(v.name) || 'app';
      const ns = slug(v.ns) || 'default';
      const tag = T(v.tag) || 'latest';
      const port = clampInt(v.port, 1, 65535);
      const replicas = clampInt(v.replicas, 1, 100);
      const labels = { app: name };
      const envList = filled(v.env).map((line) => {
        const eq = line.indexOf('=');
        return eq < 0 ? { name: line, value: '' } : { name: T(line.slice(0, eq)), value: T(line.slice(eq + 1)) };
      }).filter((e) => e.name);
      const container = {
        name,
        image: T(v.image) + ':' + tag,
        imagePullPolicy: tag === 'latest' ? 'Always' : 'IfNotPresent',
        ports: [{ containerPort: port, name: 'http' }],
        resources: { requests: { cpu: T(v.cpuReq) || '100m', memory: T(v.memReq) || '128Mi' }, limits: { cpu: T(v.cpuLim) || '500m', memory: T(v.memLim) || '384Mi' } },
        securityContext: { allowPrivilegeEscalation: false, runAsNonRoot: true, capabilities: { drop: ['ALL'] } }
      };
      if (envList.length) container.env = envList;
      const path = T(v.health) || '/healthz';
      container.readinessProbe = { httpGet: { path, port }, initialDelaySeconds: 5, periodSeconds: 10, timeoutSeconds: 2, failureThreshold: 3 };
      container.livenessProbe = { httpGet: { path, port }, initialDelaySeconds: 20, periodSeconds: 20, timeoutSeconds: 3, failureThreshold: 3 };
      const deploy = {
        apiVersion: 'apps/v1',
        kind: 'Deployment',
        metadata: { name, namespace: ns, labels },
        spec: {
          replicas,
          revisionHistoryLimit: 5,
          strategy: { type: 'RollingUpdate', rollingUpdate: { maxSurge: 1, maxUnavailable: 0 } },
          selector: { matchLabels: labels },
          template: {
            metadata: { labels },
            spec: {
              terminationGracePeriodSeconds: 30,
              securityContext: { seccompProfile: { type: 'RuntimeDefault' } },
              containers: [container]
            }
          }
        }
      };
      const service = {
        apiVersion: 'v1',
        kind: 'Service',
        metadata: { name, namespace: ns, labels },
        spec: {
          type: T(v.svc) || 'ClusterIP',
          selector: labels,
          ports: [{ name: 'http', port: 80, targetPort: port, protocol: 'TCP' }]
        }
      };
      const docs = [deploy, service];
      if (T(v.ingress) === 'yes') {
        docs.push({
          apiVersion: 'networking.k8s.io/v1',
          kind: 'Ingress',
          metadata: { name, namespace: ns, labels, annotations: { 'nginx.ingress.kubernetes.io/proxy-body-size': '8m' } },
          spec: {
            ingressClassName: 'nginx',
            rules: [{ host: T(v.host) || name + '.example.com', http: { paths: [{ path: '/', pathType: 'Prefix', backend: { service: { name, port: { number: 80 } } } }] } }],
            tls: [{ hosts: [T(v.host) || name + '.example.com'], secretName: name + '-tls' }]
          }
        });
      }
      const body = docs.map((d) => yamlDump(d)).join('\n---\n');
      const warnings = [];
      if (!/^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/.test(name) || name.length > 63) warnings.push('Name must be lower-case RFC 1123 (letters, digits, dashes), 63 characters or fewer.');
      if (tag === 'latest') warnings.push('Tag "latest" with imagePullPolicy Always makes rollbacks unpredictable; pin a digest or version.');
      if (replicas === 1) warnings.push('One replica means downtime during every rollout.');
      if (!T(v.cpuLim) || !T(v.memLim)) warnings.push('Missing limits lets one pod starve its neighbours.');
      if (!envList.length) warnings.push('No environment variables set; configuration will come from the image defaults.');
      return [
        'KUBERNETES MANIFEST  ' + name + ' @ ' + ns,
        repeatStr('=', 56),
        body,
        '',
        '---',
        'Checks',
        repeatStr('-', 56),
        warnings.length ? warnings.map((w) => '- ' + w).join('\n') : '- Looks production-ready.',
        '',
        'Apply with:',
        '  kubectl apply -f ' + name + '.yaml',
        '  kubectl -n ' + ns + ' rollout status deploy/' + name,
        '',
        'Objects: ' + docs.length + ' (' + docs.map((d) => d.kind).join(', ') + '), ' + replicas + ' pod(s), health checks on ' + path + '.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-license-picker',
    group: G,
    cat: 'dev',
    name: 'Open Source License Picker',
    desc: 'Match project intent to a license and read the obligations in plain language before you commit.',
    fields: [
      { k: 'kind', l: 'What are you releasing?', t: 'select', v: 'app', opts: [{ v: 'app', l: 'Application / tool' }, { v: 'library', l: 'Library or SDK' }, { v: 'service', l: 'Hosted service' }, { v: 'content', l: 'Writing or artwork' }] },
      { k: 'copyleft', l: 'Copyleft tolerance', t: 'select', v: 'avoid', opts: [{ v: 'avoid', l: 'Avoid copyleft' }, { v: 'weak', l: 'File-level is fine' }, { v: 'strong', l: 'Strong copyleft is fine' }] },
      { k: 'patent', l: 'Patent protection', t: 'select', v: 'prefer', opts: [{ v: 'need', l: 'Required' }, { v: 'prefer', l: 'Nice to have' }, { v: 'neutral', l: 'Do not care' }] },
      { k: 'attribution', l: 'Attribution burden', t: 'select', v: 'fine', opts: [{ v: 'fine', l: 'Attribution is fine' }, { v: 'prefer-none', l: 'Prefer minimal' }] },
      { k: 'mods', l: 'Will you accept outside changes?', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const kind = T(v.kind) || 'app';
      const copyleft = T(v.copyleft) || 'avoid';
      const patent = T(v.patent) || 'prefer';
      const attribution = T(v.attribution) || 'fine';
      let id = 'MIT';
      const reasons = [];
      if (copyleft === 'strong') {
        id = kind === 'service' ? 'AGPL-3.0' : 'GPL-3.0';
        reasons.push('You accepted strong copyleft, so derivative work keeps the same terms.');
        if (kind === 'service') reasons.push('A hosted service needs the network clause, which points at the AGPL.');
      } else if (copyleft === 'weak') {
        id = kind === 'library' ? 'LGPL-3.0' : 'MPL-2.0';
        reasons.push(kind === 'library' ? 'LGPL keeps your own linking code separate while sharing changes to the library itself.' : 'MPL shares changes at the file level, which suits mixed codebases.');
      } else if (patent === 'need') {
        id = 'Apache-2.0';
        reasons.push('You need an explicit patent grant, and Apache-2.0 supplies one with a retaliation clause.');
      } else if (attribution === 'prefer-none') {
        id = kind === 'library' ? '0BSD' : 'Unlicense';
        reasons.push('You want the smallest possible notice burden, so the license drops attribution.');
      } else {
        id = 'MIT';
        reasons.push('Permissive, short, and understood by every legal team that reads it.');
        if (patent === 'prefer') reasons.push('MIT has no patent clause; Apache-2.0 is the upgrade if that matters later.');
      }
      const meta = {
        'MIT': { name: 'MIT License', spdx: 'MIT', tag: 'permissive', patent: 'none', notice: 'yes', share: 'no' },
        'Apache-2.0': { name: 'Apache License 2.0', spdx: 'Apache-2.0', tag: 'permissive', patent: 'grant + retaliation', notice: 'NOTICE file', share: 'no' },
        'MPL-2.0': { name: 'Mozilla Public License 2.0', spdx: 'MPL-2.0', tag: 'weak copyleft', patent: 'grant', notice: 'yes', share: 'changed files' },
        'LGPL-3.0': { name: 'GNU Lesser General Public License 3.0', spdx: 'LGPL-3.0', tag: 'weak copyleft', patent: 'grant', notice: 'yes', share: 'library changes' },
        'GPL-3.0': { name: 'GNU General Public License 3.0', spdx: 'GPL-3.0', tag: 'strong copyleft', patent: 'grant', notice: 'yes', share: 'whole work' },
        'AGPL-3.0': { name: 'GNU Affero General Public License 3.0', spdx: 'AGPL-3.0', tag: 'network copyleft', patent: 'grant', notice: 'yes', share: 'whole work + network use' },
        'Unlicense': { name: 'The Unlicense', spdx: 'Unlicense', tag: 'public domain', patent: 'none', notice: 'no', share: 'no' },
        '0BSD': { name: 'Zero-Clause BSD', spdx: '0BSD', tag: 'permissive', patent: 'none', notice: 'no', share: 'no' }
      }[id];
      const obligations = [];
      if (meta.notice !== 'no') obligations.push('Keep the copyright line and license text with every copy.');
      if (meta.share !== 'no') obligations.push('Publish the source of ' + meta.share + ' under the same license.');
      if (meta.patent !== 'none' && meta.patent !== 'none') obligations.push('Patent peace: filing a patent suit over the code ends your grant.');
      if (id === 'Apache-2.0') obligations.push('State changed files and carry any NOTICE file forward.');
      if (id === 'MPL-2.0') obligations.push('Only modified MPL files must be published, not the surrounding app.');
      if (id === 'AGPL-3.0') obligations.push('Serving the software over a network counts as distribution.');
      if (id === 'Unlicense' || id === '0BSD') obligations.push('No attribution required; keep the disclaimer to stay risk-free.');
      if (!obligations.length) obligations.push('No conditions beyond keeping the notice.');
      const alternatives = ['MIT', 'Apache-2.0', 'MPL-2.0', 'GPL-3.0', 'AGPL-3.0', 'Unlicense'].filter((x) => x !== id).slice(0, 3);
      return [
        'LICENCE RECOMMENDATION',
        repeatStr('=', 52),
        meta.name + '  (' + meta.spdx + ')',
        '',
        'Why: ' + reasons.join(' '),
        '',
        table(['Property', 'Value'], [
          ['SPDX identifier', meta.spdx],
          ['Family', meta.tag],
          ['Patent language', meta.patent],
          ['Notice duty', meta.notice],
          ['Must share', meta.share],
          ['Outside contributions', T(v.mods) === 'yes' ? 'accepted under the same license' : 'closed to outside patches']
        ]),
        '',
        'Your obligations',
        repeatStr('-', 52),
        obligations.map((o) => '- ' + o).join('\n'),
        '',
        'How to apply',
        repeatStr('-', 52),
        '1. Add a LICENSE file containing the full ' + meta.spdx + ' text.',
        '2. Put "SPDX-License-Identifier: ' + meta.spdx + '" at the top of source files.',
        '3. Mention the license in README and in package metadata ("license": "' + meta.spdx + '").',
        id === 'Apache-2.0' ? '4. Create a NOTICE file listing contributors and third-party code.' : '4. Keep a contributors list so the copyright line stays accurate.',
        '',
        'Also consider: ' + alternatives.join(', ') + '.',
        'This is a planning aid, not legal advice; a lawyer should confirm anything commercial or contested.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-ssh-keygen',
    group: G,
    cat: 'dev',
    name: 'SSH Key Inspector & Setup',
    desc: 'Read an OpenSSH public key, fingerprint it, and print the exact keygen and config commands to use it.',
    fields: [
      { k: 'pub', l: 'Public key line', t: 'textarea', rows: 4, v: sampleEd25519Pub },
      { k: 'type', l: 'Key type to create', t: 'select', v: 'ed25519', opts: [{ v: 'ed25519', l: 'Ed25519 (recommended)' }, { v: 'rsa', l: 'RSA 4096' }] },
      { k: 'comment', l: 'Key comment', t: 'text', v: 'studio@laptop' },
      { k: 'alias', l: 'Host alias', t: 'text', v: 'workshop' },
      { k: 'host', l: 'Server name or IP', t: 'text', v: '203.0.113.24' },
      { k: 'user', l: 'Remote user', t: 'text', v: 'deploy' },
      { k: 'port', l: 'SSH port', t: 'number', v: 22 }
    ],
    run: (v) => {
      const type = T(v.type) === 'rsa' ? 'rsa' : 'ed25519';
      const alias = slug(v.alias) || 'workshop';
      const host = T(v.host) || '203.0.113.24';
      const user = T(v.user) || 'deploy';
      const port = clampInt(v.port, 1, 65535);
      const keyLine = T(v.pub);
      const config = [
        'Host ' + alias,
        '  HostName ' + host,
        '  User ' + user,
        '  Port ' + port,
        '  IdentityFile ~/.ssh/id_' + type,
        '  IdentitiesOnly yes',
        '  ServerAliveInterval 30',
        '  ServerAliveCountMax 3'
      ].join('\n');
      const commands = [
        'ssh-keygen -t ' + type + (type === 'rsa' ? ' -b 4096' : '') + ' -C "' + (T(v.comment) || 'studio@laptop') + '" -f ~/.ssh/id_' + type,
        'chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_' + type,
        'ssh-copy-id -i ~/.ssh/id_' + type + '.pub ' + user + '@' + host,
        'ssh -F ~/.ssh/config ' + alias
      ].join('\n');
      const out = [];
      out.push('SSH KEY REVIEW');
      out.push(repeatStr('=', 52));
      if (!keyLine) {
        out.push('Paste a public key line (ssh-ed25519 AAAA... comment) to inspect it.', '');
      } else {
        const parts = keyLine.split(/\s+/);
        const ktype = parts[0] || '';
        const b64Body = parts[1] || '';
        const comment = parts.slice(2).join(' ');
        const blob = unb64(b64Body);
        let parsed = null;
        if (blob.length > 8) {
          const view = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
          let off = 0;
          const readStr = () => {
            if (off + 4 > blob.length) return null;
            const len = view.getUint32(off);
            off += 4;
            if (len > blob.length - off) return null;
            const slice = blob.subarray(off, off + len);
            off += len;
            return slice;
          };
          const inner = readStr();
          const innerType = inner ? fromUtf8(inner) : '';
          if (!innerType) out.push('Key body is not a valid SSH wire blob.');
          else {
            const fp = 'SHA256:' + b64url(sha256(blob));
            let bits = 0;
            let detail = '';
            if (innerType === 'ssh-ed25519') {
              const k = readStr();
              bits = k ? k.length * 8 : 0;
              detail = 'Curve25519 public point';
            } else if (innerType === 'ssh-rsa') {
              readStr();
              const n = readStr();
              if (n && n.length) {
                const first = n[0] === 0 ? n[1] : n[0];
                bits = (n.length - (n[0] === 0 ? 1 : 0) - 1) * 8 + (first ? Math.floor(Math.log2(first)) + 1 : 0);
              }
              detail = 'RSA modulus';
            } else if (innerType.indexOf('ecdsa-sha2-') === 0) {
              detail = innerType.replace('ecdsa-sha2-', 'NIST curve ');
            } else if (innerType === 'ssh-dss') {
              bits = 1024;
              detail = 'Legacy DSA';
            } else {
              detail = 'Unrecognised key algorithm';
            }
            parsed = { ktype, innerType, comment, bits, fingerprint: fp, bytes: blob.length, detail };
            out.push(table(['Field', 'Value'], [
              ['Declared type', ktype || '—'],
              ['Wire algorithm', innerType],
              ['Key size', bits ? bits + ' bits' : 'variable'],
              ['Fingerprint', fp],
              ['Blob size', blob.length + ' bytes'],
              ['Comment', comment || '(none)'],
              ['Detail', detail]
            ]));
            if (innerType !== ktype) out.push('', 'Warning: the declared type and the wire algorithm disagree; the key may be edited or corrupted.');
            if (innerType === 'ssh-rsa') out.push('', 'Note: RSA keys still work, but Ed25519 is smaller, faster and not tied to SHA-1 history.');
          }
        } else {
          out.push('The key body is too short to decode. A valid line looks like:', '  ssh-ed25519 AAAAC3Nza... comment');
        }
        out.push('');
      }
      out.push('Create the key');
      out.push(repeatStr('-', 52));
      out.push(commands);
      out.push('');
      out.push('~/.ssh/config');
      out.push(repeatStr('-', 52));
      out.push(config);
      out.push('');
      out.push('First connection will ask you to confirm the host fingerprint; compare it against the provider console before typing yes.');
      out.push('Permissions matter: ssh refuses keys that are group- or world-readable.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-systemd-unit',
    group: G,
    cat: 'dev',
    name: 'systemd Unit Generator',
    desc: 'Write a service unit with restart policy, sandboxing and the install commands that follow it.',
    fields: [
      { k: 'name', l: 'Service name', t: 'text', v: 'workshop-api' },
      { k: 'desc', l: 'Description', t: 'text', v: 'Workshop API server' },
      { k: 'exec', l: 'ExecStart (absolute path)', t: 'text', v: '/opt/workshop/bin/server --port 8080' },
      { k: 'workdir', l: 'Working directory', t: 'text', v: '/opt/workshop' },
      { k: 'user', l: 'Run as user', t: 'text', v: 'workshop' },
      { k: 'group', l: 'Run as group', t: 'text', v: 'workshop' },
      { k: 'type', l: 'Service type', t: 'select', v: 'simple', opts: ['simple', 'exec', 'forking', 'oneshot', 'notify'] },
      { k: 'restart', l: 'Restart policy', t: 'select', v: 'on-failure', opts: ['no', 'always', 'on-failure', 'on-abnormal'] },
      { k: 'restartSec', l: 'Restart delay (seconds)', t: 'number', v: 5 },
      { k: 'env', l: 'Environment variables', t: 'textarea', rows: 4, v: 'NODE_ENV=production\nPORT=8080' },
      { k: 'after', l: 'Order after', t: 'text', v: 'network-online.target' },
      { k: 'wanted', l: 'WantedBy', t: 'text', v: 'multi-user.target' },
      { k: 'mem', l: 'MemoryMax', t: 'text', v: '512M' }
    ],
    run: (v) => {
      const raw = T(v.name) || 'workshop-api';
      const name = raw.replace(/[^A-Za-z0-9_.@-]/g, '-').replace(/\.service$/, '');
      const exec = T(v.exec) || '/usr/local/bin/app';
      const workdir = T(v.workdir) || '/opt/app';
      const user = T(v.user) || 'app';
      const group = T(v.group) || user;
      const type = T(v.type) || 'simple';
      const restart = T(v.restart) || 'on-failure';
      const restartSec = clampInt(v.restartSec, 0, 300);
      const env = filled(v.env).map((line) => {
        const eq = line.indexOf('=');
        const k = eq < 0 ? line : T(line.slice(0, eq));
        const val = eq < 0 ? '' : T(line.slice(eq + 1));
        return 'Environment="' + k + '=' + val + '"';
      });
      const after = T(v.after) || 'network-online.target';
      const wanted = T(v.wanted) || 'multi-user.target';
      const mem = T(v.mem) || '512M';
      const lines = [
        '[Unit]',
        'Description=' + (T(v.desc) || name),
        'After=' + after,
        'Wants=' + after,
        '',
        '[Service]',
        'Type=' + type,
        'User=' + user,
        'Group=' + group,
        'WorkingDirectory=' + workdir,
        'ExecStart=' + exec,
        'Restart=' + restart,
        'RestartSec=' + restartSec,
        'TimeoutStopSec=20',
        'KillSignal=SIGTERM',
        'Environment=NODE_ENV=production'
      ];
      const finalLines = [lines[0], lines[1], lines[2], lines[3], '', lines[5], lines[6], lines[7], lines[8], lines[9], lines[10], lines[11], lines[12], lines[13], lines[14]];
      if (env.length) finalLines.splice(finalLines.indexOf('Environment=NODE_ENV=production'), 1, env.join('\n'));
      finalLines.push(
        'NoNewPrivileges=yes',
        'PrivateTmp=yes',
        'ProtectSystem=strict',
        'ProtectHome=yes',
        'ReadWritePaths=' + workdir,
        'MemoryMax=' + mem,
        '',
        '[Install]',
        'WantedBy=' + wanted
      );
      const unit = finalLines.join('\n');
      const warnings = [];
      if (exec.charAt(0) !== '/') warnings.push('ExecStart must be an absolute path; systemd will reject a bare command.');
      if (type === 'oneshot' && restart === 'always') warnings.push('Type=oneshot with Restart=always loops forever; use on-failure.');
      if (user === 'root') warnings.push('Running as root defeats the sandboxing directives below.');
      if (restart === 'no') warnings.push('Restart=no means a crash leaves the service down until someone notices.');
      return [
        'SYSTEMD UNIT  ' + name + '.service',
        repeatStr('=', 54),
        unit,
        '',
        'Install',
        repeatStr('-', 54),
        [
          'sudo install -m 0644 /dev/stdin /etc/systemd/system/' + name + '.service <<\\UNIT',
          unit,
          'UNIT',
          'sudo systemctl daemon-reload',
          'sudo systemctl enable --now ' + name,
          'systemctl status ' + name + ' --no-pager',
          'journalctl -u ' + name + ' -f'
        ].join('\n'),
        '',
        'Checks',
        repeatStr('-', 54),
        warnings.length ? warnings.map((w) => '- ' + w).join('\n') : '- No obvious configuration mistakes.',
        '- Memory ceiling: ' + mem + '; the unit stops with OOM rather than starving the host.',
        '- Writes are limited to ' + workdir + '.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-invitation',
    group: G,
    cat: 'text',
    name: 'Invitation Copy Writer',
    desc: 'Draft a warm invitation in plain text plus a small HTML card, with RSVP details and a countdown.',
    fields: [
      { k: 'kind', l: 'Occasion', t: 'select', v: 'wedding', opts: ['wedding', 'birthday', 'corporate', 'housewarming', 'graduation'] },
      { k: 'host', l: 'Hosted by', t: 'text', v: 'The Rathore family' },
      { k: 'title', l: 'Event title', t: 'text', v: 'Meera and Arjun are getting married' },
      { k: 'date', l: 'Date', t: 'text', v: '2027-01-24' },
      { k: 'time', l: 'Time', t: 'text', v: '18:30' },
      { k: 'venue', l: 'Venue', t: 'text', v: 'Haveli Bagh Lawns' },
      { k: 'address', l: 'Address', t: 'text', v: 'Old Station Road, Bhilwara, Rajasthan' },
      { k: 'dress', l: 'Dress code', t: 'text', v: 'Festive Indian formal' },
      { k: 'rsvp', l: 'RSVP contact', t: 'text', v: 'Ritu +91 98290 44120' },
      { k: 'by', l: 'RSVP by', t: 'text', v: '2027-01-15' },
      { k: 'note', l: 'Extra note', t: 'text', v: 'Dinner follows the ceremony; valet parking at gate two.' }
    ],
    run: (v) => {
      const dt = parseDT(v.date) || { y: 2027, mo: 1, d: 24, h: 0, mi: 0 };
      const weekday = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(dt.y, dt.mo - 1, dt.d)).getUTCDay()];
      const monthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][dt.mo - 1];
      const dateText = weekday + ', ' + dt.d + ' ' + monthName + ' ' + dt.y;
      const today = new Date();
      const todayUTC = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
      const daysAway = Math.round((Date.UTC(dt.y, dt.mo - 1, dt.d) - todayUTC) / 86400000);
      const kind = T(v.kind) || 'wedding';
      const opener = {
        wedding: 'Together with their families, we invite you to celebrate the wedding of',
        birthday: 'You are warmly invited to celebrate a birthday with us',
        corporate: 'We request the pleasure of your company at',
        housewarming: 'Our doors are open and the kettle is on — join us for a housewarming',
        graduation: 'We are proud to invite you to a graduation celebration'
      }[kind];
      const width = 58;
      const centre = (s) => padStartTo(S(s), Math.floor((width + S(s).length) / 2));
      const plain = [
        centre(T(v.host)),
        centre(opener),
        centre(T(v.title).toUpperCase()),
        '',
        centre(dateText),
        centre('at ' + T(v.time)),
        '',
        centre(T(v.venue)),
        centre(T(v.address)),
        '',
        centre('Dress: ' + T(v.dress)),
        centre('RSVP by ' + T(v.by) + ' to ' + T(v.rsvp)),
        '',
        centre(T(v.note))
      ].join('\n');
      const html = [
        '<article class="invite">',
        '  <p class="host">' + escHtml(v.host) + '</p>',
        '  <p class="line">' + escHtml(opener) + '</p>',
        '  <h1>' + escHtml(v.title) + '</h1>',
        '  <p class="when">' + escHtml(dateText) + ' · ' + escHtml(v.time) + '</p>',
        '  <p class="where">' + escHtml(v.venue) + '<br />' + escHtml(v.address) + '</p>',
        '  <p class="dress">Dress code: ' + escHtml(v.dress) + '</p>',
        '  <p class="rsvp">Kindly reply by ' + escHtml(v.by) + ' to ' + escHtml(v.rsvp) + '</p>',
        '  <p class="note">' + escHtml(v.note) + '</p>',
        '</article>'
      ].join('\n');
      return [
        'INVITATION  ' + kind.toUpperCase(),
        repeatStr('=', 58),
        plain,
        '',
        'DETAILS',
        repeatStr('-', 58),
        table(['Item', 'Value'], [
          ['Host', T(v.host)],
          ['Date', dateText],
          ['Time', T(v.time)],
          ['Venue', T(v.venue)],
          ['Address', T(v.address)],
          ['Dress code', T(v.dress)],
          ['RSVP by', T(v.by)],
          ['RSVP to', T(v.rsvp)],
          ['Countdown', daysAway > 0 ? daysAway + ' day(s) to go' : daysAway === 0 ? 'Today' : Math.abs(daysAway) + ' day(s) ago']
        ]),
        '',
        'HTML CARD',
        repeatStr('-', 58),
        html,
        '',
        'Word count: ' + (plain.split(/\s+/).filter(Boolean).length) + '. Send the plain version in messaging apps and the HTML card as a single-file attachment.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-text-analyzer',
    group: G,
    cat: 'text',
    name: 'Text Analyzer & Readability',
    desc: 'Measure length, vocabulary, reading time and a Flesch score for any pasted passage.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', rows: 9, v: 'Clear writing is a craft, not a talent. A good sentence carries one idea, uses verbs that do real work, and stops before the reader gets tired. When a draft feels heavy, cut the throat-clearing at the start, split the longest sentence, and read the result aloud. The ear catches what the eye forgives.' },
      { k: 'top', l: 'Top words to show', t: 'number', v: 6 },
      { k: 'wpm', l: 'Reading speed (wpm)', t: 'number', v: 220 }
    ],
    run: (v) => {
      const text = S(v.text);
      if (!T(text)) return 'Paste a passage to analyse.';
      const words = text.match(/[A-Za-z0-9\u00C0-\u024F']+/g) || [];
      const sentences = text.split(/[.!?]+(?=\s|$)/).map((s) => T(s)).filter(Boolean);
      const paragraphs = text.split(/\n\s*\n/).map((s) => T(s)).filter(Boolean);
      const lower = words.map((w) => w.toLowerCase());
      const stop = new Set(('the a an and or but if while of to in on at for with from by as is are was were be been being it its this that these those i you he she they we not no so than then there here what which who whom how why do does did have has had can could should would will just into over under about after before').split(' '));
      const freq = {};
      lower.forEach((w) => {
        if (w.length < 3 || stop.has(w)) return;
        freq[w] = (freq[w] || 0) + 1;
      });
      const topWords = Object.keys(freq).sort((a, b) => freq[b] - freq[a] || a.localeCompare(b)).slice(0, clampInt(v.top, 1, 20));
      const syllablesOf = (w) => {
        const s = w.toLowerCase().replace(/[^a-z]/g, '');
        if (s.length <= 3) return 1;
        const groups = s.replace(/e$/, '').match(/[aeiouy]+/g);
        return Math.max(1, groups ? groups.length : 1);
      };
      const syllables = words.reduce((s, w) => s + syllablesOf(w), 0);
      const wps = safeDiv(words.length, Math.max(1, sentences.length), 0);
      const spw = safeDiv(syllables, Math.max(1, words.length), 0);
      const flesch = sentences.length ? 206.835 - 1.015 * wps - 84.6 * spw : 0;
      const gradeLevel = sentences.length ? 0.39 * wps + 11.8 * spw - 15.59 : 0;
      const reading = safeDiv(words.length, Math.max(1, num(v.wpm, 220)), 0);
      const timeText = reading < 1 ? Math.max(1, Math.round(reading * 60)) + ' sec' : reading.toFixed(1) + ' min';
      const unique = uniq(lower).length;
      const longest = words.slice().sort((a, b) => b.length - a.length)[0] || '—';
      const verdict = flesch >= 70 ? 'easy' : flesch >= 60 ? 'plain' : flesch >= 50 ? 'fairly hard' : flesch >= 30 ? 'hard' : 'very hard';
      return [
        'TEXT ANALYSIS',
        repeatStr('=', 52),
        table(['Metric', 'Value'], [
          ['Words', String(words.length)],
          ['Characters', String(text.length) + ' (' + String(text.replace(/\s/g, '').length) + ' without spaces)'],
          ['Sentences', String(sentences.length)],
          ['Paragraphs', String(paragraphs.length)],
          ['Average word length', safeDiv(lower.join('').length, Math.max(1, words.length), 0).toFixed(2) + ' chars'],
          ['Average sentence', wps.toFixed(1) + ' words'],
          ['Unique words', String(unique) + ' (' + pctOf(safeDiv(unique, Math.max(1, words.length)) * 100) + ' of tokens)'],
          ['Longest word', cut(longest, 24) + ' (' + longest.length + ')'],
          ['Syllables', String(syllables)],
          ['Reading time', timeText + ' at ' + num(v.wpm, 220) + ' wpm']
        ]),
        '',
        'Readability',
        repeatStr('-', 52),
        'Flesch reading ease : ' + flesch.toFixed(1) + ' (' + verdict + ')',
        'Flesch-Kincaid grade: ' + Math.max(0, gradeLevel).toFixed(1),
        'Words per sentence  : ' + wps.toFixed(1) + ' (aim for 15-20 in plain prose)',
        'Syllables per word  : ' + spw.toFixed(2),
        '',
        'Frequent words',
        repeatStr('-', 52),
        topWords.length ? table(['Word', 'Count', 'Share'], topWords.map((w) => [w, String(freq[w]), pctOf((freq[w] / Math.max(1, words.length)) * 100)])) : 'No words above three letters after stop-word removal.',
        '',
        sentences.length > 6 ? 'Longest sentence: ' + sentences.slice().sort((a, b) => b.length - a.length)[0].slice(0, 100) + '…' : ''
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-css-animation',
    group: G,
    cat: 'dev',
    name: 'CSS Keyframe Builder',
    desc: 'Generate an accessible keyframe animation with duration, easing, delay and a reduced-motion guard.',
    fields: [
      { k: 'preset', l: 'Motion preset', t: 'select', v: 'slideUp', opts: ['fadeIn', 'slideUp', 'pulse', 'bounce', 'spin', 'popIn', 'shake'] },
      { k: 'dur', l: 'Duration (ms)', t: 'number', v: 600 },
      { k: 'delay', l: 'Delay (ms)', t: 'number', v: 0 },
      { k: 'ease', l: 'Easing', t: 'select', v: 'cubic-bezier(0.22, 1, 0.36, 1)', opts: ['ease', 'ease-out', 'linear', 'cubic-bezier(0.22, 1, 0.36, 1)', 'steps(8, end)'] },
      { k: 'iter', l: 'Iterations', t: 'text', v: '1' },
      { k: 'dist', l: 'Travel distance (px)', t: 'number', v: 18 },
      { k: 'cls', l: 'Class name', t: 'text', v: 'reveal' }
    ],
    run: (v) => {
      const preset = T(v.preset) || 'slideUp';
      const dur = clampInt(v.dur, 50, 20000);
      const delay = clampInt(v.delay, 0, 10000);
      const ease = T(v.ease) || 'ease-out';
      const iter = /^\d+(\.\d+)?$/.test(T(v.iter)) ? T(v.iter) : 'infinite';
      const dist = clampInt(v.dist, 2, 200);
      const cls = T(v.cls).replace(/[^A-Za-z0-9_-]/g, '') || 'reveal';
      const name = 'kf-' + preset.toLowerCase() + '-' + dur;
      const frames = {
        fadeIn: ['  from { opacity: 0; }', '  to { opacity: 1; }'],
        slideUp: ['  from { opacity: 0; transform: translate3d(0, ' + dist + 'px, 0); }', '  to { opacity: 1; transform: translate3d(0, 0, 0); }'],
        pulse: ['  0%, 100% { transform: scale(1); }', '  50% { transform: scale(1.06); }'],
        bounce: ['  0% { transform: translateY(0); animation-timing-function: cubic-bezier(0.33, 0, 0.67, 1); }', '  45% { transform: translateY(-' + dist + 'px); }', '  70% { transform: translateY(0); }', '  85% { transform: translateY(-' + Math.round(dist / 3) + 'px); }', '  100% { transform: translateY(0); }'],
        spin: ['  from { transform: rotate(0deg); }', '  to { transform: rotate(360deg); }'],
        popIn: ['  0% { opacity: 0; transform: scale(0.82); }', '  60% { opacity: 1; transform: scale(1.03); }', '  100% { transform: scale(1); }'],
        shake: ['  0%, 100% { transform: translateX(0); }', '  20% { transform: translateX(-' + Math.round(dist / 2) + 'px); }', '  40% { transform: translateX(' + Math.round(dist / 2) + 'px); }', '  60% { transform: translateX(-' + Math.round(dist / 4) + 'px); }', '  80% { transform: translateX(' + Math.round(dist / 4) + 'px); }']
      }[preset] || ['  from { opacity: 0; transform: translate3d(0, ' + dist + 'px, 0); }', '  to { opacity: 1; transform: translate3d(0, 0, 0); }'];
      const css = [
        '@keyframes ' + name + ' {',
        frames.join('\n'),
        '}',
        '',
        '.' + cls + ' {',
        '  animation: ' + name + ' ' + dur + 'ms ' + ease + ' ' + delay + 'ms ' + iter + ' both;',
        '  will-change: ' + (preset === 'pulse' || preset === 'popIn' ? 'transform' : preset === 'fadeIn' ? 'opacity' : 'transform, opacity') + ';',
        '}',
        '',
        '@media (prefers-reduced-motion: reduce) {',
        '  .' + cls + ' { animation: none; opacity: 1; transform: none; }',
        '}'
      ].join('\n');
      return [
        'CSS ANIMATION  ' + preset + ' / ' + dur + 'ms',
        repeatStr('=', 52),
        css,
        '',
        'Usage',
        repeatStr('-', 52),
        '<div class="' + cls + '">Content that animates in</div>',
        '',
        'Notes',
        repeatStr('-', 52),
        '- Duration ' + dur + 'ms with ' + delay + 'ms delay; total ' + (dur + delay) + 'ms before the final state.',
        '- Easing ' + ease + '; iterations ' + iter + '.',
        '- Only transform and opacity animate, which keeps the work on the compositor.',
        '- The reduced-motion block is mandatory: motion-sensitive visitors get the final state immediately.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-graphql-format',
    group: G,
    cat: 'dev',
    name: 'GraphQL Query Formatter',
    desc: 'Re-indent a query, mutation or fragment, keep arguments readable and report its shape.',
    fields: [
      { k: 'q', l: 'GraphQL document', t: 'textarea', rows: 10, v: 'query OrderFeed($first: Int = 10, $status: OrderStatus) { orders(first: $first, status: $status) { edges { node { id total customer { name email } } } pageInfo { hasNextPage endCursor } } }' },
      { k: 'indent', l: 'Indent width', t: 'number', v: 2 }
    ],
    run: (v) => {
      if (!T(v.q)) return 'Paste a GraphQL document to format it.';
      const indent = clampInt(v.indent, 1, 8);
      let res;
      try {
        res = gqlFormat(v.q, indent);
      } catch (e) {
        return 'The document could not be formatted: ' + (e && e.message ? e.message : 'unexpected token') + '\n\nCheck that every { has a matching }.';
      }
      if (!T(res.text)) return 'No GraphQL operations were found. Start with query { ... } or mutation { ... }.';
      const opens = (v.q.match(/\{/g) || []).length;
      const closes = (v.q.match(/\}/g) || []).length;
      return [
        'GRAPHQL FORMAT  ' + res.operations + ' operation(s)',
        repeatStr('=', 52),
        res.text,
        '',
        'Shape',
        repeatStr('-', 52),
        'Fields           : ' + res.fields,
        'Brace depth      : ' + res.depth,
        'Tokens           : ' + res.tokens,
        'Brace balance    : ' + (opens === closes ? 'balanced' : opens + ' open vs ' + closes + ' close'),
        'Original size    : ' + bytesLen(v.q) + ' bytes -> ' + bytesLen(res.text) + ' bytes formatted'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-palette-generator',
    group: G,
    cat: 'dev',
    name: 'Harmony Palette Generator',
    desc: 'Derive analogous, complementary or triadic colours from one seed and check each against WCAG.',
    fields: [
      { k: 'base', l: 'Seed colour', t: 'text', v: '#0ea5e9' },
      { k: 'mode', l: 'Harmony', t: 'select', v: 'analogous', opts: [{ v: 'analogous', l: 'Analogous' }, { v: 'complementary', l: 'Complementary' }, { v: 'triadic', l: 'Triadic' }, { v: 'split', l: 'Split complementary' }, { v: 'tetradic', l: 'Tetradic' }, { v: 'monochrome', l: 'Monochrome' }] },
      { k: 'count', l: 'Colours', t: 'number', v: 5 },
      { k: 'format', l: 'Output', t: 'select', v: 'both', opts: [{ v: 'both', l: 'Table + CSS' }, { v: 'css', l: 'CSS only' }, { v: 'table', l: 'Table only' }] }
    ],
    run: (v) => {
      const base = hex2rgb(v.base);
      const hsl = rgb2hsl(base);
      const mode = T(v.mode) || 'analogous';
      const count = clampInt(v.count, 2, 10);
      const offsets = (() => {
        if (mode === 'analogous') {
          const out = [];
          for (let k = 0; k < count; k++) out.push(-32 + (64 * k) / Math.max(1, count - 1));
          return out;
        }
        if (mode === 'complementary') return [0, 180];
        if (mode === 'triadic') return [0, 120, 240];
        if (mode === 'split') return [0, 150, 210];
        if (mode === 'tetradic') return [0, 90, 180, 270];
        return [0];
      })();
      const used = {};
      const colors = [];
      for (let k = 0; k < count; k++) {
        const off = offsets[k % offsets.length];
        const key = Math.round(off);
        used[key] = (used[key] || 0) + 1;
        const cycle = used[key] - 1;
        const shift = mode === 'monochrome'
          ? (k - (count - 1) / 2) * (52 / Math.max(1, count - 1))
          : cycle * 11;
        const h = hsl[0] + off;
        const l = clamp(hsl[2] + shift, 14, 92);
        const s = clamp(hsl[1] - cycle * 4, 8, 100);
        const rgb = hsl2rgb(h, s, l);
        colors.push({ h: ((h % 360) + 360) % 360, s, l, rgb, hex: rgb2hex(rgb[0], rgb[1], rgb[2]) });
      }
      const rows = colors.map((c, k) => [
        String(k + 1),
        c.hex.toUpperCase(),
        'rgb(' + Math.round(c.rgb[0]) + ', ' + Math.round(c.rgb[1]) + ', ' + Math.round(c.rgb[2]) + ')',
        c.h.toFixed(0) + '° ' + c.s.toFixed(0) + '% ' + c.l.toFixed(0) + '%',
        contrastOf(c.rgb, [255, 255, 255]).toFixed(1) + ':1',
        contrastOf(c.rgb, [17, 24, 39]).toFixed(1) + ':1',
        (() => {
          const onW = contrastOf(c.rgb, [255, 255, 255]);
          const onD = contrastOf(c.rgb, [17, 24, 39]);
          return onW >= 4.5 && onD >= 4.5 ? 'either' : onW >= 4.5 ? 'on light' : onD >= 4.5 ? 'on dark' : 'decor only';
        })()
      ]);
      const css = ':root {\n' + colors.map((c, k) => '  --tone-' + (k + 1) + ': ' + c.hex + ';').join('\n') + '\n}';
      const out = [];
      out.push('HARMONY PALETTE  ' + mode + '  /  ' + count + ' colours');
      out.push(repeatStr('=', 56));
      out.push('Seed  ' + rgb2hex(base[0], base[1], base[2]).toUpperCase() + '  (hue ' + hsl[0].toFixed(0) + '°, sat ' + hsl[1].toFixed(0) + '%, light ' + hsl[2].toFixed(0) + '%)');
      out.push('Hue steps: ' + colors.map((c) => c.h.toFixed(0) + '°').join(' -> '));
      out.push('');
      if (T(v.format) !== 'css') {
        out.push(table(['#', 'Hex', 'RGB', 'HSL', 'On white', 'On dark', 'Use'], rows));
        out.push('');
      }
      if (T(v.format) !== 'table') {
        out.push('CSS');
        out.push(repeatStr('-', 56));
        out.push(css);
        out.push('');
      }
      const darkest = colors.slice().sort((a, b) => a.l - b.l)[0];
      const lightest = colors.slice().sort((a, b) => b.l - a.l)[0];
      out.push('Contrast pairs: ' + lightest.hex + ' on ' + darkest.hex + ' gives ' + contrastOf(lightest.rgb, darkest.rgb).toFixed(1) + ':1' +
        (contrastOf(lightest.rgb, darkest.rgb) >= 4.5 ? ' (body text passes)' : ' (headline only)'));
      out.push('Anchor the UI on the ' + (darkest.hex) + ' end and use ' + lightest.hex + ' for surfaces.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-svg-shapes',
    group: G,
    cat: 'dev',
    name: 'SVG Shape Generator',
    desc: 'Draw organic blobs, waves, stars and dot fields as clean, copy-ready SVG markup.',
    fields: [
      { k: 'shape', l: 'Shape', t: 'select', v: 'blob', opts: ['blob', 'wave', 'star', 'polygon', 'dots', 'arch'] },
      { k: 'w', l: 'Width', t: 'number', v: 320 },
      { k: 'h', l: 'Height', t: 'number', v: 240 },
      { k: 'points', l: 'Points / sides / periods', t: 'number', v: 7 },
      { k: 'fill', l: 'Fill', t: 'text', v: '#6366f1' },
      { k: 'stroke', l: 'Stroke', t: 'text', v: 'none' },
      { k: 'seed', l: 'Seed (blob only)', t: 'number', v: 9 }
    ],
    run: (v) => {
      const w = clampInt(v.w, 40, 2000);
      const h = clampInt(v.h, 40, 2000);
      const n = clampInt(v.points, 3, 24);
      const fill = rgb2hex.apply(null, hex2rgb(v.fill));
      const stroke = T(v.stroke) === 'none' || !T(v.stroke) ? 'none' : rgb2hex.apply(null, hex2rgb(v.stroke));
      const shape = T(v.shape) || 'blob';
      const rng = makeRng(num(v.seed, 1) * 97 + n);
      const parts = [];
      let stats = '';
      if (shape === 'blob') {
        const cx = w / 2, cy = h / 2;
        const rx = w * 0.38, ry = h * 0.38;
        const pts = [];
        for (let k = 0; k < n; k++) {
          const ang = (Math.PI * 2 * k) / n - Math.PI / 2;
          const wobble = 0.82 + rng() * 0.28;
          pts.push([cx + Math.cos(ang) * rx * wobble, cy + Math.sin(ang) * ry * wobble]);
        }
        let d = 'M' + ((pts[0][0] + pts[n - 1][0]) / 2).toFixed(1) + ' ' + ((pts[0][1] + pts[n - 1][1]) / 2).toFixed(1);
        for (let k = 0; k < n; k++) {
          const cur = pts[k];
          const nxt = pts[(k + 1) % n];
          d += ' Q' + cur[0].toFixed(1) + ' ' + cur[1].toFixed(1) + ' ' + ((cur[0] + nxt[0]) / 2).toFixed(1) + ' ' + ((cur[1] + nxt[1]) / 2).toFixed(1);
        }
        d += ' Z';
        parts.push('<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '"/>');
        stats = n + ' control points, organic quadratic outline';
      } else if (shape === 'wave') {
        const amp = h * 0.18;
        const periods = Math.max(1, n > 8 ? 3 : 2);
        const step = w / (periods * 2);
        let d = 'M0 ' + (h / 2).toFixed(1);
        for (let k = 0; k < periods * 2; k++) {
          const y = k % 2 === 0 ? h / 2 - amp : h / 2 + amp;
          d += ' Q' + (step * k + step / 2).toFixed(1) + ' ' + y.toFixed(1) + ' ' + (step * (k + 1)).toFixed(1) + ' ' + (h / 2).toFixed(1);
        }
        d += ' L' + w + ' ' + h + ' L0 ' + h + ' Z';
        parts.push('<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '"/>');
        stats = periods + ' wave period(s), amplitude ' + Math.round(amp) + 'px';
      } else if (shape === 'star') {
        const cx = w / 2, cy = h / 2;
        const outer = Math.min(w, h) * 0.46;
        const inner = outer * 0.48;
        const pts = [];
        for (let k = 0; k < n * 2; k++) {
          const r = k % 2 === 0 ? outer : inner;
          const ang = (Math.PI * k) / n - Math.PI / 2;
          pts.push((cx + Math.cos(ang) * r).toFixed(1) + ',' + (cy + Math.sin(ang) * r).toFixed(1));
        }
        parts.push('<polygon points="' + pts.join(' ') + '" fill="' + fill + '" stroke="' + stroke + '"/>');
        stats = n + ' points, inner radius ' + Math.round(inner) + 'px';
      } else if (shape === 'polygon') {
        const cx = w / 2, cy = h / 2;
        const r = Math.min(w, h) * 0.46;
        const pts = [];
        for (let k = 0; k < n; k++) {
          const ang = (Math.PI * 2 * k) / n - Math.PI / 2;
          pts.push((cx + Math.cos(ang) * r).toFixed(1) + ',' + (cy + Math.sin(ang) * r).toFixed(1));
        }
        parts.push('<polygon points="' + pts.join(' ') + '" fill="' + fill + '" stroke="' + stroke + '"/>');
        stats = 'regular ' + n + '-gon, radius ' + Math.round(r) + 'px';
      } else if (shape === 'dots') {
        const cols = Math.max(2, Math.floor(w / 32));
        const rows = Math.max(2, Math.floor(h / 32));
        const r = Math.max(1, Math.min(w, h) / Math.max(cols, rows) * 0.18);
        let count = 0;
        for (let ri = 0; ri < rows; ri++) {
          for (let ci = 0; ci < cols; ci++) {
            const x = ((ci + 0.5) * w) / cols;
            const y = ((ri + 0.5) * h) / rows;
            const rr = r * (0.6 + ((ci + ri) % 3) * 0.2);
            parts.push('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + rr.toFixed(1) + '"/>');
            count++;
          }
        }
        stats = count + ' dots in a ' + cols + ' x ' + rows + ' field';
      } else {
        const r = Math.min(w / 2, h * 0.42);
        const d = 'M0 ' + h + ' L0 ' + r.toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + w + ' ' + r.toFixed(1) + ' L' + w + ' ' + h + ' Z';
        parts.push('<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '"/>');
        stats = 'arch with radius ' + Math.round(r) + 'px';
      }
      const attr = shape === 'dots' ? 'fill="' + fill + '" stroke="none"' : '';
      const svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="' + shape + ' shape">',
        shape === 'dots' ? '<g ' + attr + '>' + parts.join('') + '</g>' : '  ' + parts.join('\n  '),
        '</svg>'
      ].join('\n');
      return [
        'SVG ' + shape.toUpperCase() + '  ' + w + ' x ' + h,
        repeatStr('=', 48),
        svg,
        '',
        table(['Property', 'Value'], [
          ['Shape', shape],
          ['Canvas', w + ' x ' + h],
          ['Fill', fill],
          ['Stroke', stroke],
          ['Detail', stats],
          ['Bytes', String(bytesLen(svg))]
        ]),
        '',
        'Paste directly into HTML, or save with a .svg extension. The viewBox keeps the drawing responsive when width and height are overridden in CSS.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-brain-tests',
    group: G,
    cat: 'text',
    name: 'Brain Warm-Up Test Set',
    desc: 'Generate a reproducible mental maths, sequence and recall set with an answer key and scoring bands.',
    fields: [
      { k: 'seed', l: 'Test seed', t: 'number', v: 31 },
      { k: 'difficulty', l: 'Difficulty', t: 'select', v: 'medium', opts: ['easy', 'medium', 'hard'] },
      { k: 'count', l: 'Maths questions', t: 'number', v: 6 },
      { k: 'answers', l: 'Show answer key', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const level = T(v.difficulty) || 'medium';
      const rng = makeRng(num(v.seed, 1));
      const maxN = level === 'easy' ? 12 : level === 'hard' ? 60 : 30;
      const count = clampInt(v.count, 3, 12);
      const maths = [];
      for (let k = 0; k < count; k++) {
        const a = 2 + Math.floor(rng() * maxN);
        const b = 2 + Math.floor(rng() * maxN);
        const op = ['+', '-', 'x'][Math.floor(rng() * 3) % 3];
        const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
        maths.push({ q: a + ' ' + op + ' ' + b, a: ans });
      }
      const seqs = [];
      for (let k = 0; k < 3; k++) {
        const start = 2 + Math.floor(rng() * 9);
        const step = 2 + Math.floor(rng() * (level === 'hard' ? 12 : 6));
        const len = 5;
        const terms = [];
        for (let j = 0; j < len; j++) terms.push(start + step * j);
        seqs.push({ q: terms.join(', ') + ', ?', a: start + step * len, step });
      }
      const wordPool = ['anchor', 'basket', 'cobalt', 'drum', 'ember', 'fabric', 'garnet', 'harbor', 'indigo', 'juniper', 'kettle', 'lantern', 'meadow', 'nickel', 'opal', 'pepper'];
      const recall = [];
      while (recall.length < 7) {
        const w = pick(rng, wordPool);
        if (recall.indexOf(w) < 0) recall.push(w);
      }
      const timePerItem = level === 'easy' ? 20 : level === 'hard' ? 10 : 15;
      const rows = maths.map((m, k) => [String(k + 1), m.q + ' =', level === 'easy' ? '' : '']);
      const out = [];
      out.push('BRAIN WARM-UP  ' + level.toUpperCase());
      out.push(repeatStr('=', 50));
      out.push('Suggested pace: ' + timePerItem + ' seconds per item, no calculator.');
      out.push('');
      out.push('A. Mental maths');
      out.push(repeatStr('-', 50));
      out.push(table(['#', 'Question', 'Answer'], rows));
      out.push('');
      out.push('B. Next number in the series');
      out.push(repeatStr('-', 50));
      out.push(seqs.map((s, k) => (k + 1) + '. ' + s.q).join('\n'));
      out.push('');
      out.push('C. Recall list — memorise for 60 seconds, then write from memory');
      out.push(repeatStr('-', 50));
      out.push(recall.join(' · '));
      out.push('');
      out.push('Scoring bands (12 points: 6 maths, 3 series, 3 for 7 recalled words)');
      out.push(repeatStr('-', 50));
      out.push('10-12  sharp — try the next difficulty up');
      out.push('7-9    solid — repeat the same level tomorrow');
      out.push('4-6    warming up — sleep and hydration matter more than practice');
      out.push('0-3    take a real break before the next attempt');
      if (T(v.answers) === 'yes') {
        out.push('');
        out.push('ANSWER KEY');
        out.push(repeatStr('-', 50));
        out.push('Maths: ' + maths.map((m, k) => (k + 1) + ') ' + m.a).join('  '));
        out.push('Series: ' + seqs.map((s, k) => (k + 1) + ') ' + s.a + ' (+' + s.step + ')').join('  '));
        out.push('Recall: ' + recall.join(', '));
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-reading-speed',
    group: G,
    cat: 'text',
    name: 'Reading Time Calculator',
    desc: 'Estimate silent and aloud reading time, plus the pace a deadline demands.',
    fields: [
      { k: 'text', l: 'Passage', t: 'textarea', rows: 8, v: 'A workshop is a promise about attention. The bench is cleared, the tools are within reach, and the next step is already laid out. When the room does its job, the maker spends their energy on the work instead of on finding the work.' },
      { k: 'wpm', l: 'Your silent speed (wpm)', t: 'number', v: 230 },
      { k: 'target', l: 'Deadline for this text (minutes, 0 = none)', t: 'number', v: 0 },
      { k: 'audience', l: 'Audience', t: 'select', v: 'adult', opts: ['adult', 'technical', 'child'] }
    ],
    run: (v) => {
      const text = S(v.text);
      const words = (text.match(/[A-Za-z0-9\u00C0-\u024F'-]+/g) || []).length;
      if (!words) return 'Paste a passage to estimate reading time.';
      const wpm = clamp(num(v.wpm, 230), 80, 600);
      const audience = T(v.audience) || 'adult';
      const factor = audience === 'technical' ? 0.75 : audience === 'child' ? 0.55 : 1;
      const effective = wpm * factor;
      const silent = words / effective;
      const aloud = words / 140;
      const target = Math.max(0, num(v.target));
      const needed = target > 0 ? words / target : 0;
      const fmtTime = (mins) => (mins < 1 ? Math.max(1, Math.round(mins * 60)) + ' sec' : mins < 60 ? mins.toFixed(1) + ' min' : (mins / 60).toFixed(1) + ' h');
      const out = [];
      out.push('READING TIME');
      out.push(repeatStr('=', 48));
      out.push(table(['Measure', 'Value'], [
        ['Words', String(words)],
        ['Characters', String(text.length)],
        ['Silent speed', wpm + ' wpm (audience factor ' + factor.toFixed(2) + ')'],
        ['Effective speed', Math.round(effective) + ' wpm'],
        ['Silent reading', fmtTime(silent)],
        ['Read aloud', fmtTime(aloud) + ' at 140 wpm'],
        ['Pages', (words / 500).toFixed(2) + ' at 500 words/page'],
        ['Speaking slots', fmtTime(words / 130) + ' at a conference pace']
      ]));
      out.push('');
      if (target > 0) {
        out.push('Deadline: ' + target + ' min requires ' + Math.round(needed) + ' wpm.');
        out.push(needed <= wpm ? 'That is ' + Math.round(wpm - needed) + ' wpm inside your comfortable pace.' : 'That is ' + Math.round(needed - wpm) + ' wpm faster than your comfortable pace; skim or cut ' + Math.max(1, Math.round(words - wpm * target)) + ' words.');
      } else {
        out.push('No deadline set. At 230 wpm a 1,000-word article takes 4.3 minutes; at 140 wpm aloud it takes 7.1.');
      }
      out.push('');
      out.push('Trim targets: cut 10% (' + Math.round(words * 0.1) + ' words) and you save about ' + fmtTime(words * 0.1 / effective) + '.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-json-graph',
    group: G,
    cat: 'dev',
    name: 'JSON to Graph',
    desc: 'Turn nested JSON into node and edge lists with Graphviz DOT and Mermaid output.',
    fields: [
      { k: 'json', l: 'JSON document', t: 'textarea', rows: 9, v: '{\n  "order": "SC-1042",\n  "customer": { "name": "Meera", "tier": "gold" },\n  "items": [\n    { "sku": "PLK-20", "qty": 4 },\n    { "sku": "HNG-08", "qty": 2 }\n  ],\n  "total": 1280\n}' },
      { k: 'format', l: 'Output', t: 'select', v: 'both', opts: [{ v: 'both', l: 'DOT + Mermaid' }, { v: 'dot', l: 'DOT only' }, { v: 'mermaid', l: 'Mermaid only' }] },
      { k: 'depth', l: 'Maximum depth', t: 'number', v: 4 },
      { k: 'arrays', l: 'Expand array items', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      if (!T(v.json)) return 'Paste a JSON document to turn it into a graph.';
      let data;
      try {
        data = JSON.parse(v.json);
      } catch (e) {
        return 'That JSON could not be parsed.\n\n' + (e && e.message ? e.message : 'Check for trailing commas or unquoted keys.');
      }
      const maxDepth = clampInt(v.depth, 1, 8);
      const expandArrays = T(v.arrays) !== 'no';
      const nodes = [];
      const edges = [];
      const walk = (val, parent, key, depth) => {
        const id = 'n' + nodes.length;
        const isArr = Array.isArray(val);
        const kind = isArr ? 'array' : val === null ? 'null' : typeof val;
        let label = key === '' ? 'root' : key;
        if (!isArr && val !== null && typeof val !== 'object') label += ': ' + (typeof val === 'string' ? val : String(val));
        else if (isArr) label += ' [' + val.length + ']';
        nodes.push({ id, label: cut(label, 34), kind });
        if (parent) edges.push([parent, id]);
        if (depth < maxDepth && val && typeof val === 'object') {
          if (isArr && !expandArrays) return;
          const keys = Object.keys(val).slice(0, 24);
          keys.forEach((k) => walk(val[k], id, isArr ? '[' + k + ']' : k, depth + 1));
          if (Object.keys(val).length > 24) nodes.push({ id: 'n' + nodes.length, label: '… ' + (Object.keys(val).length - 24) + ' more', kind: 'truncated' });
        }
      };
      walk(data, null, '', 0);
      const dot = ['digraph json {', '  rankdir=LR;', '  node [shape=box, style=rounded, fontname="Inter"];', '  edge [color="#94a3b8"];']
        .concat(nodes.map((n) => '  ' + n.id + ' [label="' + S(n.label).replace(/"/g, '\\"') + '"];'))
        .concat(edges.map((e) => '  ' + e[0] + ' -> ' + e[1] + ';'))
        .concat(['}']).join('\n');
      const mermaid = ['flowchart LR']
        .concat(nodes.map((n) => '  ' + n.id + '["' + S(n.label).replace(/"/g, '&quot;').replace(/[[\]]/g, '') + '"]'))
        .concat(edges.map((e) => '  ' + e[0] + ' --> ' + e[1]))
        .join('\n');
      const kinds = {};
      nodes.forEach((n) => { kinds[n.kind] = (kinds[n.kind] || 0) + 1; });
      const out = [];
      out.push('JSON GRAPH  ' + nodes.length + ' nodes / ' + edges.length + ' edges');
      out.push(repeatStr('=', 52));
      out.push('Kinds: ' + Object.keys(kinds).map((k) => k + ' ' + kinds[k]).join(' · '));
      out.push('');
      if (T(v.format) !== 'mermaid') {
        out.push('Graphviz DOT');
        out.push(repeatStr('-', 52));
        out.push(dot);
        out.push('');
      }
      if (T(v.format) !== 'dot') {
        out.push('Mermaid');
        out.push(repeatStr('-', 52));
        out.push(mermaid);
        out.push('');
      }
      out.push('Render with: dot -Tsvg graph.dot -o graph.svg  |  paste the Mermaid block into any Markdown viewer that supports it.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-doc-templates',
    group: G,
    cat: 'text',
    name: 'Document Draft Templates',
    desc: 'Fill a professional document skeleton — meeting notes, proposal, SOP and more — in Markdown.',
    fields: [
      { k: 'template', l: 'Template', t: 'select', v: 'meeting-notes', opts: [{ v: 'meeting-notes', l: 'Meeting notes' }, { v: 'proposal', l: 'Project proposal' }, { v: 'sop', l: 'Standard operating procedure' }, { v: 'press-release', l: 'Press release' }, { v: 'brief', l: 'Project brief' }, { v: 'invoice-letter', l: 'Invoice cover letter' }] },
      { k: 'title', l: 'Title / subject', t: 'text', v: 'Workshop scheduling rollout' },
      { k: 'author', l: 'Author', t: 'text', v: 'Meera Rathore' },
      { k: 'date', l: 'Date', t: 'text', v: '2027-01-02' },
      { k: 'audience', l: 'Audience', t: 'text', v: 'Studio leads and floor supervisors' },
      { k: 'points', l: 'Key points (one per line)', t: 'textarea', rows: 5, v: 'Move to a two-shift rota from 1 February\nPublish the rota every Thursday\nEscalate clashes to the studio lead\nReview the change after four weeks' }
    ],
    run: (v) => {
      const points = filled(v.points).map((p) => p.replace(/^[-*]\s*/, ''));
      const tpl = T(v.template) || 'meeting-notes';
      const title = T(v.title) || 'Untitled document';
      const author = T(v.author) || 'Author';
      const date = T(v.date) || '2027-01-02';
      const audience = T(v.audience) || 'Stakeholders';
      const bullets = points.length ? points : ['First point', 'Second point', 'Third point'];
      const templates = {
        'meeting-notes': [
          '# ' + title,
          '',
          '**Date:** ' + date + '  ',
          '**Chair:** ' + author + '  ',
          '**Attendees:** ' + audience,
          '',
          '## Purpose',
          'Align the team on ' + title.toLowerCase() + ' and agree the next actions.',
          '',
          '## Discussion',
          bullets.map((b) => '- ' + b).join('\n'),
          '',
          '## Decisions',
          '- Decision 1: agreed by consensus, owner to be named.',
          '- Decision 2: deferred pending cost review.',
          '',
          '## Actions',
          '| Action | Owner | Due |',
          '| --- | --- | --- |',
          '| Draft the updated rota | ' + author + ' | 2027-01-09 |',
          '| Confirm coverage for week one | Studio lead | 2027-01-12 |',
          '| Circulate notes | Secretariat | 2027-01-03 |',
          '',
          '## Next meeting',
          'Same agenda plus a review of the first rota cycle.'
        ],
        'proposal': [
          '# ' + title,
          '',
          '**Prepared by:** ' + author + '  ',
          '**Date:** ' + date + '  ',
          '**For:** ' + audience,
          '',
          '## Summary',
          'A short, concrete proposal to ' + title.toLowerCase() + ', with a four-week pilot and clear success measures.',
          '',
          '## The problem',
          'Current scheduling is manual, uneven across shifts, and hard to audit. The cost shows up as overtime and missed handovers.',
          '',
          '## What we propose',
          bullets.map((b, i) => (i + 1) + '. ' + b).join('\n'),
          '',
          '## Timeline',
          '- Week 1: baseline data and rota draft',
          '- Week 2: pilot with two teams',
          '- Week 3: adjust from feedback',
          '- Week 4: review against success measures',
          '',
          '## Investment',
          'Staff time only in the pilot; tooling costs to be confirmed after week 2.',
          '',
          '## Decision requested',
          'Approve the pilot and name a single owner for the rota.'
        ],
        'sop': [
          '# SOP: ' + title,
          '',
          '**Owner:** ' + author + '  ',
          '**Effective:** ' + date + '  ',
          '**Applies to:** ' + audience,
          '',
          '## Purpose',
          'Describe how ' + title.toLowerCase() + ' is carried out consistently and safely.',
          '',
          '## Scope',
          'All staff who plan, publish or change the rota.',
          '',
          '## Procedure',
          bullets.map((b, i) => (i + 1) + '. ' + b).join('\n'),
          '',
          '## Records',
          'Keep the published rota, change requests and sign-off for 24 months.',
          '',
          '## Exceptions',
          'Any deviation needs written approval from the studio lead before the shift starts.',
          '',
          '## Review',
          'Reviewed every six months, or after any incident.'
        ],
        'press-release': [
          '# ' + title,
          '',
          '**For immediate release — ' + date + '**',
          '',
          '**' + author + ' announces ' + title.toLowerCase() + '**',
          '',
          'A short lead paragraph answering who, what, when and where in two sentences.',
          '',
          bullets.map((b) => '- ' + b).join('\n'),
          '',
          '> "One sentence of quotation that sounds like a person, not a brochure." — ' + author,
          '',
          '**About the studio**',
          'One paragraph of boilerplate: what the studio makes, where it operates and how long it has run.',
          '',
          '**Media contact**',
          author + ' · press@example.com · +91 00000 00000'
        ],
        'brief': [
          '# Project brief: ' + title,
          '',
          '**Owner:** ' + author + '  ',
          '**Date:** ' + date + '  ',
          '**Audience:** ' + audience,
          '',
          '## Objective',
          'One sentence describing the change the project creates for the people who use it.',
          '',
          '## In scope',
          bullets.map((b) => '- ' + b).join('\n'),
          '',
          '## Out of scope',
          '- Anything not required to prove the objective in the first release.',
          '',
          '## Success measures',
          '- Measure one with a baseline and a target date.',
          '- Measure two with a named data source.',
          '',
          '## Constraints',
          'Budget, headcount and any fixed dates that cannot move.',
          '',
          '## First milestone',
          'A demonstrable version in four weeks, reviewed with ' + audience + '.'
        ],
        'invoice-letter': [
          '# ' + title,
          '',
          author + '  ',
          date,
          '',
          'Dear ' + audience + ',',
          '',
          'Please find the summary below for work completed. A formal invoice follows this letter.',
          '',
          bullets.map((b) => '- ' + b).join('\n'),
          '',
          'Payment is due within 14 days of the invoice date. If anything looks wrong, reply to this letter and we will correct it before the due date.',
          '',
          'Thank you for the work.',
          '',
          author
        ]
      };
      const blocks = templates[tpl] || templates['meeting-notes'];
      const md = blocks.join('\n');
      const words = (md.match(/\S+/g) || []).length;
      return [
        'DOCUMENT DRAFT  ' + tpl,
        repeatStr('=', 52),
        md,
        '',
        repeatStr('-', 52),
        'Words: ' + words + ' · Sections: ' + (md.match(/^## /gm) || []).length + ' · Lines: ' + md.split('\n').length,
        'Replace every placeholder before sending; the "owner" and "due" cells are the ones people check first.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-gift-ledger',
    group: G,
    cat: 'text',
    name: 'Gift Ledger & Balance',
    desc: 'Track gifts given and received, then see who is owed a thank-you or a return gift.',
    fields: [
      { k: 'entries', l: 'Entries (date | person | given/received | amount | note)', t: 'textarea', rows: 8, v: '2026-11-02 | Ravi Menon | received | 4500 | wedding\n2026-11-20 | Ravi Menon | given | 3000 | housewarming\n2026-12-12 | Sana Qureshi | given | 2200 | birthday\n2026-12-25 | Farah Khan | received | 1800 | Diwali\n2027-01-01 | Nikhil Jain | given | 1500 | new year\n2026-12-30 | Sana Qureshi | received | 2600 | anniversary' },
      { k: 'cur', l: 'Currency symbol', t: 'text', v: '₹' },
      { k: 'person', l: 'Focus person (blank = all)', t: 'text', v: '' }
    ],
    run: (v) => {
      const cur = T(v.cur) || '₹';
      const rows = filled(v.entries).map((line, i) => {
        const p = line.split('|').map((x) => T(x));
        const dirRaw = (p[2] || '').toLowerCase();
        const dir = /^(given|give|out|g)$/.test(dirRaw) ? 'given' : /^(received|receive|in|r)$/.test(dirRaw) ? 'received' : 'unknown';
        return { i: i + 1, date: p[0] || '', person: p[1] || 'Unknown', dir, amt: Math.abs(num(p[3], 0)), note: p[4] || '' };
      }).filter((r) => r.person !== 'Unknown' || r.amt > 0);
      if (!rows.length) return 'Add entries as date | person | given/received | amount | note.';
      const focus = T(v.person).toLowerCase();
      const valid = rows.filter((r) => r.dir !== 'unknown' && r.amt > 0);
      const given = sumOf(valid.filter((r) => r.dir === 'given').map((r) => r.amt));
      const received = sumOf(valid.filter((r) => r.dir === 'received').map((r) => r.amt));
      const people = {};
      valid.forEach((r) => {
        if (!people[r.person]) people[r.person] = { given: 0, received: 0, count: 0, last: '' };
        people[r.person][r.dir] += r.amt;
        people[r.person].count++;
        if (r.date > people[r.person].last) people[r.person].last = r.date;
      });
      const names = Object.keys(people).filter((n) => !focus || n.toLowerCase().indexOf(focus) >= 0).sort((a, b) => Math.abs(people[b].given - people[b].received) - Math.abs(people[a].given - people[a].received));
      const peopleRows = names.map((n) => {
        const p = people[n];
        const net = p.given - p.received;
        return [n, money(p.given, cur), money(p.received, cur), (net > 0 ? '+' : '') + money(net, cur), net > 0 ? 'they are ahead' : net < 0 ? 'you are ahead' : 'balanced', String(p.count)];
      });
      const focusRows = valid.filter((r) => !focus || r.person.toLowerCase().indexOf(focus) >= 0).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 12);
      const net = given - received;
      const ratio = safeDiv(given, Math.max(1, received), 0);
      return [
        'GIFT LEDGER  ' + valid.length + ' entries',
        repeatStr('=', 54),
        table(['Metric', 'Value'], [
          ['Given', money(given, cur)],
          ['Received', money(received, cur)],
          ['Net position', (net > 0 ? '+' : '') + money(net, cur)],
          ['Given / received', ratio.toFixed(2) + 'x'],
          ['People', String(Object.keys(people).length)],
          ['Average gift', money(safeDiv(given + received, Math.max(1, valid.length)), cur)]
        ]),
        '',
        'By person',
        repeatStr('-', 54),
        table(['Person', 'Given', 'Received', 'Net', 'Reads as', 'Gifts'], peopleRows),
        '',
        'Recent entries' + (focus ? ' for "' + T(v.person) + '"' : ''),
        repeatStr('-', 54),
        table(['Date', 'Person', 'Direction', 'Amount', 'Note'], focusRows.map((r) => [r.date, cut(r.person, 20), r.dir, money(r.amt, cur), cut(r.note, 20)])),
        '',
        ratio > 1.3 ? 'You are giving noticeably more than you receive; that is fine, but the list shows where the imbalance sits.'
          : ratio < 0.77 ? 'You have received more than you gave; the top row of the table is the person to thank next.'
            : 'Giving and receiving are roughly balanced across the ledger.',
        rows.length > valid.length ? '\nSkipped ' + (rows.length - valid.length) + ' row(s) with an unknown direction or zero amount.' : ''
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-shift-schedule',
    group: G,
    cat: 'text',
    name: 'Shift Rota Builder',
    desc: 'Rotate staff through shifts across the week, then check coverage, hours and fairness.',
    fields: [
      { k: 'staff', l: 'Staff names', t: 'textarea', rows: 4, v: 'Asha\nBikram\nChen\nDivya\nEsha\nFarid' },
      { k: 'days', l: 'Days to plan', t: 'number', v: 7 },
      { k: 'shifts', l: 'Shifts (comma separated)', t: 'text', v: 'Morning, Evening, Night' },
      { k: 'start', l: 'Start date', t: 'text', v: '2027-01-04' },
      { k: 'hours', l: 'Hours per shift', t: 'number', v: 8 },
      { k: 'maxHours', l: 'Weekly hour cap', t: 'number', v: 40 },
      { k: 'off', l: 'Days off per week', t: 'number', v: 1 },
      { k: 'pattern', l: 'Rotation', t: 'select', v: 'rotate', opts: [{ v: 'rotate', l: 'Rotate forward' }, { v: 'reverse', l: 'Rotate backward' }, { v: 'fixed', l: 'Fixed shifts' }] }
    ],
    run: (v) => {
      const staff = itemsList(v.staff);
      if (staff.length < 2) return 'Add at least two staff names, one per line.';
      const days = clampInt(v.days, 1, 31);
      const shifts = itemsList(v.shifts);
      if (!shifts.length) return 'Name at least one shift (for example Morning, Evening, Night).';
      const hours = clamp(num(v.hours), 1, 24);
      const cap = clamp(num(v.maxHours, 40), 1, 168);
      const offPerWeek = clampInt(v.off, 0, Math.max(0, days - 1));
      const start = parseDT(v.start) || { y: 2027, mo: 1, d: 4 };
      const pattern = T(v.pattern) || 'rotate';
      const dir = pattern === 'reverse' ? -1 : 1;
      const grid = [];
      const hoursBy = {};
      staff.forEach((name, si) => {
        hoursBy[name] = 0;
        const offDays = [];
        for (let k = 0; k < offPerWeek; k++) offDays.push((si * 2 + k * 3 + 1) % days);
        const cells = [];
        for (let d = 0; d < days; d++) {
          if (offDays.indexOf(d) >= 0) { cells.push('—'); continue; }
          const shift = pattern === 'fixed' ? shifts[si % shifts.length] : shifts[(((si + dir * d) % shifts.length) + shifts.length) % shifts.length];
          cells.push(shift);
          hoursBy[name] += hours;
        }
        grid.push({ name, cells });
      });
      const dayLabels = [];
      for (let d = 0; d < days; d++) {
        const dt = addMinutes({ y: start.y, mo: start.mo, d: start.d, h: 0, mi: 0 }, d * 1440);
        const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(Date.UTC(dt.y, dt.mo - 1, dt.d)).getUTCDay()];
        dayLabels.push(wd + ' ' + dt.d);
      }
      const rows = grid.map((g) => [cut(g.name, 12)].concat(g.cells.map((c) => cut(c, 9))).concat([hoursBy[g.name] + 'h']));
      const coverage = [];
      shifts.forEach((s) => {
        const counts = [];
        for (let d = 0; d < days; d++) counts.push(grid.filter((g) => g.cells[d] === s).length);
        coverage.push([s].concat(counts.map((c) => (c ? String(c) : '0'))));
      });
      const gaps = [];
      coverage.forEach((row) => row.slice(1).forEach((c, d) => { if (c === '0') gaps.push(row[0] + ' on ' + dayLabels[d]); }));
      const over = staff.filter((n) => hoursBy[n] > cap);
      const loads = staff.map((n) => hoursBy[n]);
      const spread = Math.max.apply(null, loads) - Math.min.apply(null, loads);
      return [
        'SHIFT ROTA  ' + staff.length + ' staff / ' + days + ' days',
        repeatStr('=', 58),
        table(['Name'].concat(dayLabels).concat(['Hours']), rows),
        '',
        'Coverage per shift',
        repeatStr('-', 58),
        table(['Shift'].concat(dayLabels), coverage),
        '',
        table(['Check', 'Result'], [
          ['Shift assignments', String(grid.reduce((s, g) => s + g.cells.filter((c) => c !== '—').length, 0))],
          ['Hours per person', [...new Set(loads)].sort((a, b) => a - b).join(' / ') + ' h'],
          ['Load spread', spread + ' h'],
          ['Hour cap', cap + ' h'],
          ['Coverage gaps', gaps.length ? String(gaps.length) : 'none'],
          ['Staff over cap', over.length ? over.join(', ') : 'none']
        ]),
        '',
        gaps.length ? 'Gaps to fill: ' + gaps.slice(0, 8).join('; ') + (gaps.length > 8 ? ' …' : '') : 'Every shift has someone on it every day.',
        over.length ? 'Move one shift away from: ' + over.join(', ') + '.' : 'No one exceeds the ' + cap + ' hour cap.',
        spread > hours ? 'Uneven load: a ' + spread + ' hour spread is more than one shift. Rebalance before publishing.'
          : 'Load is balanced within one shift length.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-zip',
    group: G,
    cat: 'dev',
    name: 'ZIP Archive Builder',
    desc: 'Pack text files into a real ZIP (stored, no compression) and hand you base64 ready to decode.',
    fields: [
      { k: 'files', l: 'Files (path | content, use \\n for newlines)', t: 'textarea', rows: 7, v: 'index.html | <!doctype html><meta charset="utf-8"><title>Workshop</title><h1>SplitCraft Studio</h1>\nreadme.txt | Built offline in the browser.\\nNo uploads, no server.\ndocs/notes.md | # Notes\\n- first item\\n- second item' },
      { k: 'stamp', l: 'Archive timestamp', t: 'text', v: '2027-01-02 09:30' },
      { k: 'manifest', l: 'Append manifest file', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const list = filled(v.files);
      if (!list.length) return 'Add at least one line as "path | content".';
      const dt = parseDT(v.stamp) || { y: 2027, mo: 1, d: 2, h: 9, mi: 30 };
      const entries = [];
      const bad = [];
      list.forEach((line) => {
        const idx = line.indexOf('|');
        if (idx < 1) { bad.push(line); return; }
        const name = T(line.slice(0, idx)).replace(/^\/+/, '');
        const content = line.slice(idx + 1).replace(/^ /, '').replace(/\\n/g, '\n');
        if (!name || /\.\./.test(name)) { bad.push(line); return; }
        entries.push({ name, data: content });
      });
      if (!entries.length) return 'No valid entries found. Each line needs a path, a pipe, then the content.';
      if (T(v.manifest) === 'yes') {
        entries.push({
          name: 'MANIFEST.txt',
          data: 'SplitCraft Studio archive\nCreated: ' + T(v.stamp) + '\nFiles: ' + entries.length + '\n\n' +
            entries.map((e) => e.name + '  ' + bytesLen(e.data) + ' bytes').join('\n') + '\n'
        });
      }
      const z = zipStore(entries, dt);
      const rows = entries.map((e) => [cut(e.name, 34), String(bytesLen(e.data)), crc32(utf8(e.data)).toString(16).padStart(8, '0')]);
      const totalData = sumOf(entries.map((e) => bytesLen(e.data)));
      return [
        'ZIP ARCHIVE  ' + entries.length + ' file(s)',
        repeatStr('=', 56),
        'Archive size : ' + z.bytes.length + ' bytes (' + kBytes(z.bytes.length) + ')',
        'Payload size : ' + totalData + ' bytes',
        'Overhead     : ' + (z.bytes.length - totalData) + ' bytes of headers and index',
        'Method       : stored (0) — every byte survives, nothing is compressed',
        'Central dir  : offset ' + z.cdOffset + ', ' + z.central.length + ' bytes',
        '',
        table(['Path', 'Bytes', 'CRC32'], rows),
        bad.length ? '\nSkipped lines without a valid "path | content": ' + bad.length : '',
        '',
        'BASE64 (decode to a .zip file)',
        repeatStr('-', 56),
        b64(z.bytes),
        '',
        'Decode with:  echo "<base64>" | base64 -d > bundle.zip',
        'Stored entries keep text readable and make the archive larger than a deflate ZIP would be; that is the trade for doing it with no libraries.'
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-unzip',
    group: G,
    cat: 'dev',
    name: 'ZIP Archive Reader',
    desc: 'List every entry in a ZIP and pull the text out of stored (uncompressed) members.',
    fields: [
      { k: 'b64', l: 'Archive as base64', t: 'textarea', rows: 6, v: sampleZipB64 },
      { k: 'preview', l: 'Show file contents', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'limit', l: 'Preview characters per file', t: 'number', v: 400 }
    ],
    run: (v) => {
      if (!T(v.b64)) return 'Paste a ZIP archive encoded as base64.';
      const bytes = unb64(v.b64);
      if (bytes.length < 22) return 'That is too short to be a ZIP archive (' + bytes.length + ' bytes after decoding).';
      const entries = zipRead(bytes);
      if (!entries) return 'No ZIP end-of-central-directory record was found.\n\nCheck that the base64 is complete and that the file really is a .zip (not a .tar.gz or .7z renamed).';
      const limit = clampInt(v.limit, 0, 4000);
      const rows = entries.map((e) => [
        cut(e.name, 40),
        e.method === 0 ? 'stored' : e.method === 8 ? 'deflate' : 'method ' + e.method,
        String(e.raw),
        String(e.comp),
        e.crc.toString(16).padStart(8, '0'),
        e.method === 0 ? 'yes' : 'no'
      ]);
      const out = [];
      out.push('ZIP CONTENTS  ' + entries.length + ' entr' + (entries.length === 1 ? 'y' : 'ies'));
      out.push(repeatStr('=', 58));
      out.push(table(['Name', 'Method', 'Raw', 'Stored', 'CRC32', 'Extract'], rows));
      const totalRaw = sumOf(entries.map((e) => e.raw));
      const totalComp = sumOf(entries.map((e) => e.comp));
      out.push('');
      out.push('Totals: ' + totalRaw + ' bytes raw, ' + totalComp + ' bytes in archive, ratio ' + (safeDiv(totalRaw, Math.max(1, totalComp), 0)).toFixed(2) + 'x');
      out.push('Compression methods: ' + Object.keys(entries.reduce((m, e) => { m[e.method] = 1; return m; }, {})).join(', '));
      if (T(v.preview) === 'yes') {
        const stored = entries.filter((e) => e.method === 0);
        out.push('');
        out.push('EXTRACTED TEXT' + (stored.length ? '' : ' — nothing to extract'));
        out.push(repeatStr('-', 58));
        if (!stored.length) out.push('Every member is deflated, so a plain browser cannot inflate it here. Re-save the archive with "store" compression or use a desktop unzip.');
        stored.forEach((e) => {
          const data = zipExtract(bytes, e);
          out.push('--- ' + e.name + ' ---');
          if (!data) { out.push('(could not read the local header)'); return; }
          const text = fromUtf8(data);
          out.push(text.length > limit ? text.slice(0, limit) + '\n… (' + (text.length - limit) + ' more characters)' : text);
        });
      }
      if (entries.some((e) => e.name === 'mimetype')) out.push('', 'This archive contains a mimetype entry, so it is likely an EPUB or ODF document.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-zip-password',
    group: G,
    cat: 'dev',
    name: 'Archive Password Planner',
    desc: 'Generate a passphrase for encrypted archives and see how long an attacker would need.',
    fields: [
      { k: 'mode', l: 'Generation mode', t: 'select', v: 'passphrase', opts: [{ v: 'passphrase', l: 'Word passphrase' }, { v: 'random', l: 'Random characters' }] },
      { k: 'words', l: 'Words (passphrase)', t: 'number', v: 4 },
      { k: 'len', l: 'Length (random)', t: 'number', v: 18 },
      { k: 'symbols', l: 'Add symbols', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'archive', l: 'Encryption', t: 'select', v: 'aes', opts: [{ v: 'aes', l: 'AES-256 (7-Zip / WinZip)' }, { v: 'zipcrypto', l: 'ZipCrypto (legacy)' }] },
      { k: 'rate', l: 'Guesses per second', t: 'number', v: 1000000000 },
      { k: 'seed', l: 'Seed', t: 'number', v: 7 }
    ],
    run: (v) => {
      const words = 'amber anchor basket beacon cedar copper ember fabric falcon garnet harbor indigo juniper kettle lantern maple nickel opal pepper quartz river saddle timber umber violet walnut yarrow zephyr almond birch cobalt dune elm fennel granite hickory ivory jade kelp linen meadow nectar onyx pine quill raven slate thistle ultramarine verdigris willow xenon yonder zinc aster bramble cinder drift elmwood flint grove heather inlet'.split(' ');
      const rng = makeRng(num(v.seed, 7));
      const mode = T(v.mode) || 'passphrase';
      let pass = '';
      let bits = 0;
      if (mode === 'random') {
        const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
        const sym = '!@#$%^&*-_=+?';
        const alphabet = T(v.symbols) === 'yes' ? letters + sym : letters;
        const len = clampInt(v.len, 8, 64);
        const chars = [];
        for (let i = 0; i < len; i++) chars.push(alphabet[Math.floor(rng() * alphabet.length) % alphabet.length]);
        pass = chars.join('');
        bits = len * Math.log2(alphabet.length);
      } else {
        const n = clampInt(v.words, 3, 8);
        const parts = [];
        for (let i = 0; i < n; i++) parts.push(pick(rng, words));
        pass = parts.join('-');
        bits = n * Math.log2(words.length);
        if (T(v.symbols) === 'yes') { pass += '!' + Math.floor(rng() * 90 + 10); bits += 6.5; }
      }
      const rate = clamp(num(v.rate, 1e9), 1, 1e15);
      const log10Space = bits * Math.log10(2);
      const log10Seconds = log10Space - Math.log10(rate);
      const describe = (() => {
        if (log10Seconds < 0) return 'under a second';
        if (log10Seconds < 1.7) return Math.round(Math.pow(10, log10Seconds)) + ' seconds';
        if (log10Seconds < 3.6) return Math.round(Math.pow(10, log10Seconds) / 60) + ' minutes';
        if (log10Seconds < 4.95) return Math.round(Math.pow(10, log10Seconds) / 3600) + ' hours';
        if (log10Seconds < 7.6) return Math.round(Math.pow(10, log10Seconds) / 86400) + ' days';
        if (log10Seconds < 9.9) return Math.round(Math.pow(10, log10Seconds) / 31557600) + ' years';
        return '10^' + Math.round(log10Seconds - 7.5) + ' years';
      })();
      const aes = T(v.archive) !== 'zipcrypto';
      return [
        'ARCHIVE PASSWORD PLAN',
        repeatStr('=', 52),
        'Generated password : ' + pass,
        'Entropy            : ' + bits.toFixed(1) + ' bits',
        'Search space       : 2^' + bits.toFixed(0) + ' (' + Math.round(bits * Math.log10(2)) + ' decimal digits)',
        'Attack rate        : ' + rate.toLocaleString('en-IN') + ' guesses/second',
        'Average crack time : ' + describe,
        '',
        'Guidance',
        repeatStr('-', 52),
        aes
          ? '- AES-256 archives keep the password as the only weak point; a 4-word passphrase plus a number is a sensible floor.'
          : '- ZipCrypto is broken against known-plaintext attacks; switch to AES-256 for anything private.',
        '- Write the passphrase down somewhere offline, or store it in a password manager. A lost archive password is unrecoverable.',
        '- Share the password over a different channel than the archive itself.',
        '- Test the archive before deleting the originals.',
        '',
        'Entropy maths: passphrase = words x log2(list size)' + (T(v.symbols) === 'yes' ? ' + 6.5 bits for the suffix' : '') + '; random = length x log2(alphabet size).'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-unarchive',
    group: G,
    cat: 'dev',
    name: 'Archive Format Detector',
    desc: 'Identify an unknown download from its magic bytes and get the right extraction command.',
    fields: [
      { k: 'data', l: 'File bytes (base64)', t: 'textarea', rows: 5, v: b64(new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x03])) },
      { k: 'format', l: 'Input encoding', t: 'select', v: 'base64', opts: ['base64', 'hex'] }
    ],
    run: (v) => {
      const raw = T(v.data);
      if (!raw) return 'Paste the first few bytes of the file as base64 or hex.';
      const bytes = T(v.format) === 'hex' ? bytesOfHex(raw) : unb64(raw);
      if (!bytes.length) return 'Those bytes could not be decoded. Check the encoding setting.';
      const at = (off, str) => {
        if (off + str.length > bytes.length) return false;
        for (let i = 0; i < str.length; i++) if (bytes[off + i] !== str.charCodeAt(i)) return false;
        return true;
      };
      const starts = (arr) => arr.every((b, i) => bytes[i] === b);
      const candidates = [];
      const addCand = (name, hit, kind, cmd) => { if (hit) candidates.push({ name, kind, cmd }); };
      addCand('ZIP', starts([0x50, 0x4b, 0x03, 0x04]) || starts([0x50, 0x4b, 0x05, 0x06]) || starts([0x50, 0x4b, 0x07, 0x08]), 'archive', 'unzip archive.zip -d out/');
      addCand('GZIP', starts([0x1f, 0x8b]), 'compressed', 'gzip -dk file.gz');
      addCand('BZIP2', starts([0x42, 0x5a, 0x68]), 'compressed', 'bzip2 -dk file.bz2');
      addCand('XZ', starts([0xfd, 0x37, 0x7a, 0x58, 0x5a, 0x00]), 'compressed', 'xz -dk file.xz');
      addCand('ZSTD', starts([0x28, 0xb5, 0x2f, 0xfd]), 'compressed', 'zstd -d file.zst');
      addCand('7-ZIP', starts([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]), 'archive', '7z x archive.7z');
      addCand('RAR', starts([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07]), 'archive', 'unrar x archive.rar');
      addCand('TAR', at(257, 'ustar'), 'archive', 'tar -xf archive.tar');
      addCand('PDF', starts([0x25, 0x50, 0x44, 0x46]), 'document', 'pdftotext file.pdf -');
      addCand('SQLite', at(0, 'SQLite format 3'), 'database', 'sqlite3 file.db ".tables"');
      addCand('PNG', starts([0x89, 0x50, 0x4e, 0x47]), 'image', 'identify file.png');
      addCand('JPEG', starts([0xff, 0xd8, 0xff]), 'image', 'identify file.jpg');
      const hexPreview = hexOf(bytes.subarray(0, 32)).replace(/(..)/g, '$1 ').trim();
      const ascii = Array.prototype.map.call(bytes.subarray(0, 16), (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
      const out = [];
      out.push('FORMAT DETECTOR');
      out.push(repeatStr('=', 52));
      out.push('Bytes read : ' + bytes.length);
      out.push('First bytes: ' + hexPreview);
      out.push('As ASCII   : ' + ascii);
      out.push('');
      if (!candidates.length) {
        out.push('No known container signature matched.');
        out.push('Try reading more bytes (at least 300 for TAR) or check whether the download is plain text.');
      } else {
        out.push(table(['Format', 'Kind', 'Extract with'], candidates.map((c) => [c.name, c.kind, c.cmd])));
        out.push('');
        out.push('Best guess: ' + candidates[0].name + ' (' + candidates[0].kind + ').');
        if (candidates[0].name === 'ZIP' && bytes.length > 30) {
          const entries = zipRead(bytes);
          if (entries) out.push('Central directory readable: ' + entries.length + ' entr' + (entries.length === 1 ? 'y' : 'ies') + ' inside.');
        }
      }
      out.push('');
      out.push('Magic bytes are a strong hint but not proof: a renamed file keeps its signature, while a truncated download may lose it.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-tar',
    group: G,
    cat: 'dev',
    name: 'TAR Archive Builder',
    desc: 'Create a ustar tape archive from text files, complete with header checksums and sizes.',
    fields: [
      { k: 'files', l: 'Files (path | content)', t: 'textarea', rows: 7, v: 'project/readme.md | # Workshop bundle\\nPackaged with SplitCraft Studio.\nproject/config.json | {"port": 8080, "mode": "production"}\nproject/run.sh | #!/bin/sh\\necho ready' },
      { k: 'owner', l: 'Owner name', t: 'text', v: 'studio' },
      { k: 'mtime', l: 'Modification time', t: 'text', v: '2027-01-02 09:30' },
      { k: 'group', l: 'Group name', t: 'text', v: 'studio' }
    ],
    run: (v) => {
      const list = filled(v.files);
      if (!list.length) return 'Add at least one line as "path | content".';
      const dt = parseDT(v.mtime) || { y: 2027, mo: 1, d: 2, h: 9, mi: 30 };
      const entries = [];
      const skipped = [];
      list.forEach((line) => {
        const idx = line.indexOf('|');
        if (idx < 1) { skipped.push(line); return; }
        const name = T(line.slice(0, idx)).replace(/^\/+/, '');
        if (!name || name.length > 99) { skipped.push(name || line); return; }
        entries.push({ name, data: line.slice(idx + 1).replace(/^ /, '').replace(/\\n/g, '\n'), owner: T(v.owner) || 'studio', group: T(v.group) || 'studio' });
      });
      if (!entries.length) return 'No usable entries. Paths must be 99 characters or fewer and include a pipe separator.';
      const mtimeMs = Date.UTC(dt.y, dt.mo - 1, dt.d, dt.h, dt.mi);
      const bytes = tarStore(entries, mtimeMs);
      const rows = entries.map((e) => [cut(e.name, 36), String(bytesLen(e.data)), kBytes(bytesLen(e.data)), crc32(utf8(e.data)).toString(16).padStart(8, '0')]);
      const payload = sumOf(entries.map((e) => bytesLen(e.data)));
      const padded = entries.reduce((s, e) => s + 512 + Math.ceil(bytesLen(e.data) / 512) * 512, 0);
      return [
        'TAR ARCHIVE  ' + entries.length + ' file(s), ustar format',
        repeatStr('=', 56),
        table(['Path', 'Bytes', 'Size', 'CRC32'], rows),
        skipped.length ? '\nSkipped: ' + skipped.join('; ') : '',
        '',
        table(['Metric', 'Value'], [
          ['Archive size', bytes.length + ' bytes (' + kBytes(bytes.length) + ')'],
          ['Payload', payload + ' bytes'],
          ['Header blocks', String(entries.length)],
          ['Padding', (padded - payload) + ' bytes'],
          ['End marker', '1024 zero bytes'],
          ['Timestamp', T(v.mtime)],
          ['Owner / group', (T(v.owner) || 'studio') + ' / ' + (T(v.group) || 'studio')]
        ]),
        '',
        'BASE64',
        repeatStr('-', 56),
        b64(bytes),
        '',
        'Extract with:  echo "<base64>" | base64 -d > bundle.tar && tar -xvf bundle.tar',
        'ustar limits: names up to 99 characters, single files under 8 GiB, ASCII headers only.'
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-split-file',
    group: G,
    cat: 'dev',
    name: 'File Split Planner',
    desc: 'Work out part counts, byte ranges and the exact split/join commands for a large file.',
    fields: [
      { k: 'size', l: 'Total file size', t: 'number', v: 4.2 },
      { k: 'unit', l: 'Size unit', t: 'select', v: 'GB', opts: ['MB', 'GB', 'TB'] },
      { k: 'part', l: 'Part size', t: 'number', v: 700 },
      { k: 'partUnit', l: 'Part unit', t: 'select', v: 'MB', opts: ['MB', 'GB'] },
      { k: 'base', l: 'File name', t: 'text', v: 'workshop-backup.tar.gz' },
      { k: 'digits', l: 'Part number digits', t: 'number', v: 2 }
    ],
    run: (v) => {
      const mult = { MB: 1024 * 1024, GB: 1024 * 1024 * 1024, TB: 1024 * 1024 * 1024 * 1024 };
      const totalBytes = Math.max(1, Math.round(num(v.size, 4.2) * mult[T(v.unit)] || mult.GB));
      const partBytes = Math.max(1, Math.round(num(v.part, 700) * mult[T(v.partUnit)] || mult.MB));
      const digits = clampInt(v.digits, 1, 5);
      const base = T(v.base) || 'archive.bin';
      const parts = Math.ceil(totalBytes / partBytes);
      const last = totalBytes - partBytes * (parts - 1);
      const rows = [];
      for (let i = 0; i < Math.min(parts, 6); i++) {
        const start = i * partBytes;
        const len = i === parts - 1 ? last : partBytes;
        rows.push([String(i + 1).padStart(digits, '0'), start.toLocaleString('en-IN'), (start + len - 1).toLocaleString('en-IN'), kBytes(len), base + '.' + String(i + 1).padStart(digits, '0')]);
      }
      const preview = parts > 6 ? rows.slice(0, 3) : rows;
      return [
        'SPLIT PLAN  ' + base,
        repeatStr('=', 58),
        table(['Metric', 'Value'], [
          ['Total size', kBytes(totalBytes) + ' (' + totalBytes.toLocaleString('en-IN') + ' bytes)'],
          ['Part size', kBytes(partBytes)],
          ['Parts', String(parts)],
          ['Last part', kBytes(last) + (last < partBytes ? ' (' + ((last / partBytes) * 100).toFixed(1) + '% full)' : ' (full)')],
          ['Overhead', String(digits + base.length + 1) + ' bytes per name'],
          ['SHA-256 per part', 'recommended']
        ]),
        '',
        table(['Part', 'Start byte', 'End byte', 'Size', 'Name'], preview),
        parts > 6 ? '… ' + (parts - 5) + ' more part(s); the last is ' + base + '.' + String(parts).padStart(digits, '0') : '',
        '',
        'Commands',
        repeatStr('-', 58),
        'split -b ' + (T(v.part) + T(v.partUnit)) + ' -d -a ' + digits + ' --additional-suffix=.part ' + base + ' ' + base + '.',
        'cat ' + base + '.* > ' + base + '.joined',
        'shasum -a 256 ' + base + ' > ' + base + '.sha256',
        'shasum -a 256 -c ' + base + '.sha256',
        '',
        parts > 1
          ? 'Verify after joining: the digest of ' + base + '.joined must match the original digest, and its size must be ' + totalBytes.toLocaleString('en-IN') + ' bytes.'
          : 'The file already fits in one part; no split is needed.',
        'Upload parts in order and keep the digest file alongside them; most storage services silently truncate very large single objects.'
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-excel-convert',
    group: G,
    cat: 'dev',
    name: 'Spreadsheet Table Converter',
    desc: 'Turn CSV or TSV into JSON, Markdown or an HTML table, with column types inferred.',
    fields: [
      { k: 'csv', l: 'CSV / TSV data', t: 'textarea', rows: 8, v: 'sku,item,qty,price,restock\nPLK-20,Oak plank,4,240,2027-02-01\nHNG-08,Brass hinge,2,95,2027-01-18\nGLD-11,Wood glue,6,180,2027-01-09' },
      { k: 'target', l: 'Output', t: 'select', v: 'json', opts: [{ v: 'json', l: 'JSON records' }, { v: 'markdown', l: 'Markdown table' }, { v: 'html', l: 'HTML table' }, { v: 'tsv', l: 'TSV' }] },
      { k: 'header', l: 'First row is a header', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'delim', l: 'Delimiter', t: 'select', v: 'auto', opts: [{ v: 'auto', l: 'Detect' }, { v: ',', l: 'Comma' }, { v: ';', l: 'Semicolon' }, { v: '\t', l: 'Tab' }] },
      { k: 'types', l: 'Convert numbers', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: (v) => {
      const text = S(v.csv);
      if (!T(text)) return 'Paste CSV or TSV data to convert.';
      const delim = (() => {
        if (T(v.delim) !== 'auto') return T(v.delim);
        const sample = rawLines(text).filter((l) => T(l))[0] || '';
        const counts = { ',': (sample.match(/,/g) || []).length, ';': (sample.match(/;/g) || []).length, '\t': (sample.match(/\t/g) || []).length };
        if (counts['\t'] >= counts[','] && counts['\t'] >= counts[';'] && counts['\t'] > 0) return '\t';
        if (counts[';'] > counts[',']) return ';';
        return ',';
      })();
      let rows = parseCsv(text, delim);
      if (!rows.length) return 'No rows were found. Check the delimiter setting.';
      const hasHeader = T(v.header) !== 'no';
      const head = hasHeader ? rows[0].map((h, i) => T(h) || 'column_' + (i + 1)) : rows[0].map((_, i) => 'column_' + (i + 1));
      const body = hasHeader ? rows.slice(1) : rows;
      const width = Math.max.apply(null, [head.length].concat(body.map((r) => r.length)));
      const ragged = body.filter((r) => r.length !== width).length;
      const padded = body.map((r) => {
        const copy = r.slice();
        while (copy.length < width) copy.push('');
        return copy.slice(0, width);
      });
      const types = head.map((_, ci) => {
        const vals = padded.map((r) => T(r[ci])).filter(Boolean);
        if (!vals.length) return 'empty';
        if (vals.every((x) => /^-?\d+(\.\d+)?$/.test(x))) return 'number';
        if (vals.every((x) => /^\d{4}-\d{2}-\d{2}$/.test(x))) return 'date';
        if (vals.every((x) => /^(true|false|yes|no)$/i.test(x))) return 'boolean';
        return 'text';
      });
      const cast = (raw, ci) => {
        const val = T(raw);
        if (T(v.types) === 'no' || types[ci] === 'text' || types[ci] === 'empty') return raw;
        if (types[ci] === 'number') return val === '' ? null : parseFloat(val);
        if (types[ci] === 'boolean') return /^(true|yes)$/i.test(val);
        return val;
      };
      let output = '';
      if (T(v.target) === 'json') {
        const records = padded.map((r) => {
          const obj = {};
          head.forEach((h, ci) => { obj[h] = cast(r[ci], ci); });
          return obj;
        });
        output = JSON.stringify(records, null, 2);
      } else if (T(v.target) === 'markdown') {
        const esc = (s) => S(s).replace(/\|/g, '\\|');
        output = ['| ' + head.map(esc).join(' | ') + ' |', '| ' + head.map((_, ci) => (types[ci] === 'number' ? '---:' : '---')).join(' | ') + ' |']
          .concat(padded.map((r) => '| ' + r.map(esc).join(' | ') + ' |')).join('\n');
      } else if (T(v.target) === 'html') {
        output = ['<table>', '  <thead><tr>' + head.map((h) => '<th>' + escHtml(h) + '</th>').join('') + '</tr></thead>', '  <tbody>']
          .concat(padded.map((r) => '    <tr>' + r.map((c, ci) => '<td' + (types[ci] === 'number' ? ' class="num"' : '') + '>' + escHtml(c) + '</td>').join('') + '</tr>'))
          .concat(['  </tbody>', '</table>']).join('\n');
      } else {
        output = [head].concat(padded).map((r) => r.map((c) => S(c).replace(/\t/g, ' ')).join('\t')).join('\n');
      }
      return [
        'TABLE CONVERSION  ' + body.length + ' rows x ' + width + ' columns  ->  ' + T(v.target).toUpperCase(),
        repeatStr('=', 56),
        output,
        '',
        'Column profile',
        repeatStr('-', 56),
        table(['Column', 'Type', 'Sample', 'Filled'], head.map((h, ci) => [
          cut(h, 18),
          types[ci],
          cut(T(padded[0] ? padded[0][ci] : ''), 20) || '—',
          String(padded.filter((r) => T(r[ci]) !== '').length) + '/' + padded.length
        ])),
        '',
        'Delimiter: ' + (delim === '\t' ? 'tab' : delim) + ' · Header row: ' + (hasHeader ? 'yes' : 'no') + ' · Ragged rows: ' + ragged,
        ragged ? 'Ragged rows were padded to ' + width + ' columns; check the source for stray delimiters.' : 'Every row has the same column count.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-word-convert',
    group: G,
    cat: 'dev',
    name: 'Word Document Writer',
    desc: 'Turn Markdown-style notes into an RTF file and a Word-friendly HTML document.',
    fields: [
      { k: 'title', l: 'Document title', t: 'text', v: 'Workshop Safety Notes' },
      { k: 'author', l: 'Author', t: 'text', v: 'Meera Rathore' },
      { k: 'body', l: 'Body (# heading, - bullet)', t: 'textarea', rows: 8, v: '# Bench rules\nKeep the bench clear before every cut.\n- Eye protection stays on\n- Dust extraction on before sanding\n\n## Finishing room\nVentilate for ten minutes before spraying.' },
      { k: 'target', l: 'Output', t: 'select', v: 'both', opts: [{ v: 'both', l: 'RTF + HTML' }, { v: 'rtf', l: 'RTF only' }, { v: 'html', l: 'HTML only' }] },
      { k: 'size', l: 'Body size (pt)', t: 'number', v: 11 },
      { k: 'page', l: 'Page size', t: 'select', v: 'A4', opts: ['A4', 'Letter'] }
    ],
    run: (v) => {
      const title = T(v.title) || 'Document';
      const author = T(v.author) || 'Author';
      const body = rawLines(v.body);
      const size = clampInt(v.size, 8, 18);
      const pg = T(v.page) === 'Letter' ? { w: 12240, h: 15840 } : { w: 11906, h: 16838 };
      const rtfEsc = (s) => S(s).replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}').replace(/[^\x09\x0a\x0d\x20-\x7e]/g, (c) => {
        let code = c.charCodeAt(0);
        if (code > 32767) code -= 65536;
        return '\\u' + code + '?';
      });
      const paras = [];
      paras.push('{\\pard\\qc\\b\\fs' + (size * 2 + 14) + ' ' + rtfEsc(title) + '\\par}');
      paras.push('{\\pard\\qc\\i\\fs' + (size * 2 - 2) + ' ' + rtfEsc(author) + '\\par}');
      paras.push('{\\pard\\par}');
      body.forEach((line) => {
        const t = T(line);
        if (!t) { paras.push('{\\pard\\par}'); return; }
        if (t.indexOf('## ') === 0) paras.push('{\\pard\\sb120\\b\\fs' + (size * 2 + 4) + ' ' + rtfEsc(t.slice(3)) + '\\par}');
        else if (t.indexOf('# ') === 0) paras.push('{\\pard\\sb180\\b\\fs' + (size * 2 + 8) + ' ' + rtfEsc(t.slice(2)) + '\\par}');
        else if (t.indexOf('- ') === 0) paras.push('{\\pard\\fi-360\\li720\\bullet\\tab ' + rtfEsc(t.slice(2)) + '\\par}');
        else paras.push('{\\pard ' + rtfEsc(t) + '\\par}');
      });
      const rtf = '{\\rtf1\\ansi\\ansicpg1252\\deff0\\nouicompat{\\fonttbl{\\f0 Calibri;}}\n' +
        '{\\*\\generator SplitCraft Studio;}\\viewkind4\\uc1\\paperw' + pg.w + '\\paperh' + pg.h + '\\margl1134\\margr1134\\margt1134\\margb1134\n' +
        '\\f0\\fs' + size * 2 + '\n' + paras.join('\n') + '\n}';
      const htmlBody = body.map((line) => {
        const t = T(line);
        if (!t) return '';
        if (t.indexOf('## ') === 0) return '  <h2>' + escHtml(t.slice(3)) + '</h2>';
        if (t.indexOf('# ') === 0) return '  <h1>' + escHtml(t.slice(2)) + '</h1>';
        if (t.indexOf('- ') === 0) return '  <li>' + escHtml(t.slice(2)) + '</li>';
        return '  <p>' + escHtml(t) + '</p>';
      }).filter(Boolean).join('\n').replace(/<li>(.*?)<\/li>/g, (m) => m);
      const html = [
        '<!DOCTYPE html>',
        '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">',
        '<head><meta charset="utf-8" /><title>' + escHtml(title) + '</title>',
        '<style>body{font-family:Calibri,Arial,sans-serif;font-size:' + size + 'pt;line-height:1.5;margin:2.5cm;} h1{font-size:' + (size + 7) + 'pt;} h2{font-size:' + (size + 3) + 'pt;} li{margin:4px 0;}</style>',
        '</head><body>',
        '  <h1 style="text-align:center">' + escHtml(title) + '</h1>',
        '  <p style="text-align:center"><em>' + escHtml(author) + '</em></p>',
        htmlBody,
        '</body></html>'
      ].join('\n');
      const out = [];
      out.push('WORD EXPORT  ' + title);
      out.push(repeatStr('=', 52));
      out.push('Paragraphs: ' + paras.length + ' · Body size: ' + size + 'pt · Page: ' + T(v.page));
      out.push('RTF bytes: ' + bytesLen(rtf) + ' · HTML bytes: ' + bytesLen(html));
      out.push('');
      if (T(v.target) !== 'html') {
        out.push('RTF — save as ' + slug(title) + '.rtf and open in Word, LibreOffice or Pages');
        out.push(repeatStr('-', 52));
        out.push(rtf);
        out.push('');
      }
      if (T(v.target) !== 'rtf') {
        out.push('HTML — save as ' + slug(title) + '.doc for Word, .html for the web');
        out.push(repeatStr('-', 52));
        out.push(html);
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-ppt-convert',
    group: G,
    cat: 'dev',
    name: 'Outline to Slide Plan',
    desc: 'Convert a heading-and-bullets outline into a slide-by-slide plan with timings and notes.',
    fields: [
      { k: 'outline', l: 'Outline (# slide, - bullet)', t: 'textarea', rows: 10, v: '# Rota rollout\n- Why the current system hurts\n- What changes on 1 February\n\n# Two shifts, one handover\n- Morning 07:00-15:00\n- Evening 15:00-23:00\n- 30 minute overlap\n\n# Publishing rhythm\n- Rota out every Thursday\n- Swap requests close Sunday\n- Review after four weeks' },
      { k: 'title', l: 'Deck title', t: 'text', v: 'Workshop scheduling rollout' },
      { k: 'ratio', l: 'Slide ratio', t: 'select', v: '16:9', opts: ['16:9', '4:3'] },
      { k: 'theme', l: 'Theme note', t: 'select', v: 'dark', opts: ['dark', 'light'] },
      { k: 'max', l: 'Maximum bullets per slide', t: 'number', v: 6 }
    ],
    run: (v) => {
      const lines = rawLines(v.outline);
      const maxBullets = clampInt(v.max, 2, 10);
      const slides = [];
      let current = null;
      lines.forEach((line) => {
        const t = T(line);
        if (!t) return;
        if (t.indexOf('# ') === 0) {
          current = { title: t.slice(2), bullets: [] };
          slides.push(current);
        } else if (t.indexOf('- ') === 0) {
          if (!current) { current = { title: 'Overview', bullets: [] }; slides.push(current); }
          current.bullets.push(t.slice(2));
        } else if (current) current.bullets.push(t);
      });
      if (!slides.length) return 'Add at least one slide heading starting with "# ".';
      const overflow = slides.filter((s) => s.bullets.length > maxBullets);
      const ratio = T(v.ratio) || '16:9';
      const dims = ratio === '4:3' ? '1024 x 768' : '1920 x 1080';
      const rows = slides.map((s, i) => [String(i + 1), cut(s.title, 34), String(s.bullets.length), s.bullets.length > maxBullets ? 'split' : 'ok']);
      const notes = slides.map((s, i) => {
        const mins = (1 + Math.max(0, s.bullets.length) * 0.4).toFixed(1);
        return [
          'Slide ' + (i + 1) + ' · ' + s.title + ' · ' + mins + ' min',
          s.bullets.map((b, k) => '  ' + (k + 1) + '. ' + b).join('\n') || '  (no bullets — use a single image or quote)',
          '  Speaker note: say the point in one sentence, then stop.'
        ].join('\n');
      });
      const total = slides.reduce((s, x) => s + 1 + x.bullets.length * 0.4, 0);
      return [
        'SLIDE PLAN  ' + (T(v.title) || 'Untitled deck'),
        repeatStr('=', 54),
        table(['#', 'Title', 'Bullets', 'Fit'], rows),
        '',
        'Deck: ' + slides.length + ' slides · ' + ratio + ' at ' + dims + ' · ' + T(v.theme) + ' theme · about ' + total.toFixed(0) + ' minutes',
        '',
        'SLIDE NOTES',
        repeatStr('-', 54),
        notes.join('\n\n'),
        '',
        overflow.length ? 'Split these slides: ' + overflow.map((s) => s.title + ' (' + s.bullets.length + ' bullets)').join(', ') : 'Every slide is within the ' + maxBullets + '-bullet limit.',
        'Layout suggestion: title top-left, bullets left column, one supporting image or chart on the right. Keep one idea per slide.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-txt-to-epub',
    group: G,
    cat: 'dev',
    name: 'Plain Text to EPUB',
    desc: 'Package a manuscript into a valid EPUB 3 container with chapters, navigation and metadata.',
    fields: [
      { k: 'title', l: 'Book title', t: 'text', v: 'Notes from the Workshop' },
      { k: 'author', l: 'Author', t: 'text', v: 'Meera Rathore' },
      { k: 'lang', l: 'Language code', t: 'text', v: 'en' },
      { k: 'text', l: 'Manuscript (# starts a chapter)', t: 'textarea', rows: 9, v: '# The bench\nA bench is a promise about attention. Clear it before every cut, and put back every tool the moment you finish with it.\n\n# The grain\nRead the grain before the blade. A cut across the grain is a decision, not an accident.' },
      { k: 'uuid', l: 'Identifier', t: 'text', v: 'urn:uuid:6f1d9a52-3c4b-4d8e-9f10-2a7b5c8d9e01' },
      { k: 'publisher', l: 'Publisher', t: 'text', v: 'SplitCraft Studio' },
      { k: 'date', l: 'Publication date', t: 'text', v: '2027-01-02' }
    ],
    run: (v) => {
      if (!T(v.text)) return 'Paste the manuscript first. Lines starting with "# " become chapter titles.';
      const raw = rawLines(v.text);
      const chapters = [];
      let current = null;
      raw.forEach((line) => {
        const t = T(line);
        if (t.indexOf('# ') === 0) {
          current = { title: t.slice(2), paras: [] };
          chapters.push(current);
        } else if (!t) {
          if (current && current.paras.length) current.paras.push('');
        } else {
          if (!current) { current = { title: 'Chapter 1', paras: [] }; chapters.push(current); }
          if (!current.paras.length || current.paras[current.paras.length - 1] === '') current.paras.push(t);
          else current.paras[current.paras.length - 1] += ' ' + t;
        }
      });
      chapters.forEach((ch) => { ch.paras = ch.paras.filter(Boolean); });
      if (!chapters.length) return 'No chapters were detected. Add a line starting with "# " before each section.';
      const built = buildEpub({ title: v.title, author: v.author, lang: v.lang, uuid: v.uuid, publisher: v.publisher, date: v.date, chapters });
      const words = chapters.reduce((s, ch) => s + ch.paras.join(' ').split(/\s+/).filter(Boolean).length, 0);
      const rows = built.files.map((f) => [cut(f.name, 30), String(bytesLen(f.data)), cut(f.data.split('\n')[0], 34)]);
      return [
        'EPUB BUILD  ' + (T(v.title) || 'Untitled'),
        repeatStr('=', 56),
        table(['Entry', 'Bytes', 'First line'], rows),
        '',
        'Archive: ' + built.bytes.length + ' bytes (' + kBytes(built.bytes.length) + ') · ' + chapters.length + ' chapter(s) · ' + words + ' words',
        'Spine order: ' + chapters.map((c, i) => (i + 1) + '. ' + cut(c.title, 24)).join(' → '),
        '',
        'BASE64 (decode to .epub)',
        repeatStr('-', 56),
        b64(built.bytes),
        '',
        'Decode with:  echo "<base64>" | base64 -d > book.epub',
        'The mimetype entry is written first and uncompressed, which is what readers check before opening the container.'
      ].join('\n');
    }
  });

  const sampleEpubB64 = b64(buildEpub({
    title: 'The Bench',
    author: 'Meera Rathore',
    lang: 'en',
    uuid: 'urn:uuid:6f1d9a52-3c4b-4d8e-9f10-2a7b5c8d9e01',
    publisher: 'SplitCraft Studio',
    date: '2027-01-02',
    chapters: [
      { title: 'The bench', paras: ['A bench is a promise about attention. Clear it before every cut.', 'Put every tool back the moment you finish with it.'] },
      { title: 'The grain', paras: ['Read the grain before the blade. A cut across it is a decision, not an accident.'] }
    ]
  }).bytes);
  const stripTags = (html) => S(html)
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  add({
    id: 'b18-qt-root-epub-convert',
    group: G,
    cat: 'dev',
    name: 'EPUB to Text',
    desc: 'Read an EPUB container, show its metadata and spine, and pull the chapters out as plain text.',
    fields: [
      { k: 'b64', l: 'EPUB as base64', t: 'textarea', rows: 6, v: sampleEpubB64 },
      { k: 'target', l: 'Extract as', t: 'select', v: 'markdown', opts: [{ v: 'markdown', l: 'Markdown' }, { v: 'text', l: 'Plain text' }] },
      { k: 'limit', l: 'Characters per chapter', t: 'number', v: 600 }
    ],
    run: (v) => {
      if (!T(v.b64)) return 'Paste an EPUB file encoded as base64.';
      const bytes = unb64(v.b64);
      const entries = zipRead(bytes);
      if (!entries) return 'That base64 is not a readable ZIP container, so it is not an EPUB.';
      const byName = {};
      entries.forEach((e) => { byName[e.name] = e; });
      if (!byName.mimetype) return 'The archive has no mimetype entry, so it is probably a DOCX, XLSX or plain ZIP rather than an EPUB.';
      const mime = fromUtf8(zipExtract(bytes, byName.mimetype) || new Uint8Array());
      const readText = (name) => {
        const e = byName[name];
        if (!e) return '';
        const data = zipExtract(bytes, e);
        return data ? fromUtf8(data) : '';
      };
      const container = readText('META-INF/container.xml');
      const rootMatch = container.match(/full-path\s*=\s*"([^"]+)"/i);
      const opfPath = rootMatch ? rootMatch[1] : Object.keys(byName).filter((n) => /\.opf$/i.test(n))[0];
      if (!opfPath) return 'No OPF package file was found inside the archive.';
      const opf = readText(opfPath);
      const pick = (tag) => {
        const m = opf.match(new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>', 'i'));
        return m ? stripTags(m[1]) : '';
      };
      const title = pick('dc:title') || '(untitled)';
      const creator = pick('dc:creator') || '(unknown)';
      const language = pick('dc:language') || '—';
      const publisher = pick('dc:publisher') || '—';
      const identifier = pick('dc:identifier') || '—';
      const date = pick('dc:date') || '—';
      const baseDir = opfPath.indexOf('/') >= 0 ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
      const manifest = {};
      const itemRe = /<item\b[^>]*>/gi;
      let im;
      while ((im = itemRe.exec(opf))) {
        const tag = im[0];
        const id = (tag.match(/id\s*=\s*"([^"]+)"/i) || [])[1];
        const href = (tag.match(/href\s*=\s*"([^"]+)"/i) || [])[1];
        const type = (tag.match(/media-type\s*=\s*"([^"]+)"/i) || [])[1];
        if (id && href) manifest[id] = { href, type };
      }
      const spine = [];
      const refRe = /<itemref\b[^>]*idref\s*=\s*"([^"]+)"[^>]*>/gi;
      let rm;
      while ((rm = refRe.exec(opf))) {
        const idref = rm[1];
        if (manifest[idref]) spine.push(manifest[idref]);
      }
      if (!spine.length && manifest.nav) spine.push(manifest.nav);
      const limit = clampInt(v.limit, 0, 5000);
      const chapters = [];
      spine.forEach((item) => {
        if (!/xhtml|html/i.test(item.type || '')) return;
        const path = baseDir + item.href;
        const raw = readText(path) || readText(decodeURIComponent(path));
        if (!raw) return;
        const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
        let bodyHtml = bodyMatch ? bodyMatch[1] : raw;
        const headingMatch = bodyHtml.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
        const heading = headingMatch ? stripTags(headingMatch[1]) : '';
        if (headingMatch) bodyHtml = bodyHtml.replace(headingMatch[0], '');
        const text = stripTags(bodyHtml);
        chapters.push({ path, heading, text });
      });
      const totalWords = chapters.reduce((s, c) => s + c.text.split(/\s+/).filter(Boolean).length, 0);
      const markdown = chapters.map((c) => '## ' + (c.heading || c.path) + '\n\n' + c.text).join('\n\n');
      const plain = chapters.map((c) => (c.heading ? c.heading + '\n\n' : '') + c.text).join('\n\n');
      const extracted = T(v.target) === 'text' ? plain : markdown;
      return [
        'EPUB READER  ' + title,
        repeatStr('=', 56),
        table(['Field', 'Value'], [
          ['Title', cut(title, 44)],
          ['Creator', cut(creator, 44)],
          ['Language', language],
          ['Publisher', cut(publisher, 44)],
          ['Identifier', cut(identifier, 44)],
          ['Date', date],
          ['Mimetype', mime || '(missing)'],
          ['Package', opfPath],
          ['Spine items', String(spine.length)],
          ['Chapters read', String(chapters.length)],
          ['Words', String(totalWords)],
          ['Entries in ZIP', String(entries.length)]
        ]),
        '',
        'Spine',
        repeatStr('-', 56),
        table(['#', 'File', 'Heading', 'Words'], chapters.map((c, i) => [String(i + 1), cut(c.path.replace(baseDir, ''), 26), cut(c.heading || '—', 26), String(c.text.split(/\s+/).filter(Boolean).length)])),
        '',
        'EXTRACTED (' + T(v.target) + ')' + (limit ? ', first ' + limit + ' chars per chapter' : ''),
        repeatStr('-', 56),
        chapters.length ? chapters.map((c) => '--- ' + (c.heading || c.path) + ' ---\n' + (limit ? cut(c.text, limit) : c.text)).join('\n\n') : 'No XHTML documents were listed in the spine.',
        '',
        extracted.length ? 'Full extraction: ' + extracted.length + ' characters, ' + extracted.split('\n').length + ' lines.' : '',
        spine.length > chapters.length ? 'Some spine entries are images or fonts; only XHTML was read.' : ''
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-epub-meta',
    group: G,
    cat: 'dev',
    name: 'EPUB Metadata Builder',
    desc: 'Compose a correct EPUB 3 metadata block with identifiers, refinements and modification date.',
    fields: [
      { k: 'title', l: 'Title', t: 'text', v: 'Notes from the Workshop' },
      { k: 'creator', l: 'Creator', t: 'text', v: 'Meera Rathore' },
      { k: 'lang', l: 'Language', t: 'text', v: 'en-IN' },
      { k: 'uuid', l: 'Unique identifier', t: 'text', v: 'urn:uuid:6f1d9a52-3c4b-4d8e-9f10-2a7b5c8d9e01' },
      { k: 'publisher', l: 'Publisher', t: 'text', v: 'SplitCraft Studio' },
      { k: 'date', l: 'Publication date', t: 'text', v: '2027-01-02' },
      { k: 'subjects', l: 'Subjects (comma separated)', t: 'text', v: 'Craft, Woodwork, Essays' },
      { k: 'desc', l: 'Description', t: 'textarea', rows: 3, v: 'Eight short essays on setting up a bench, reading grain and keeping a small workshop honest.' },
      { k: 'rights', l: 'Rights', t: 'text', v: '© 2027 Meera Rathore. All rights reserved.' }
    ],
    run: (v) => {
      const title = T(v.title) || 'Untitled';
      const uuid = T(v.uuid) || 'urn:uuid:00000000-0000-4000-8000-000000000000';
      const lang = T(v.lang) || 'en';
      const date = T(v.date) || '2027-01-02';
      const subjects = itemsList(v.subjects);
      const validLang = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(lang);
      const validUuid = /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid);
      const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
      const meta = [
        '  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">',
        '    <dc:identifier id="bookid">' + escHtml(uuid) + '</dc:identifier>',
        '    <dc:title id="title">' + escHtml(title) + '</dc:title>',
        T(v.creator) ? '    <dc:creator id="creator">' + escHtml(v.creator) + '</dc:creator>' : '',
        '    <dc:language>' + escHtml(lang) + '</dc:language>',
        T(v.publisher) ? '    <dc:publisher>' + escHtml(v.publisher) + '</dc:publisher>' : '',
        '    <dc:date>' + escHtml(date) + '</dc:date>',
        subjects.map((s) => '    <dc:subject>' + escHtml(s) + '</dc:subject>').join('\n'),
        T(v.desc) ? '    <dc:description>' + escHtml(v.desc) + '</dc:description>' : '',
        T(v.rights) ? '    <dc:rights>' + escHtml(v.rights) + '</dc:rights>' : '',
        '    <meta property="dcterms:modified">' + escHtml(date) + 'T09:00:00Z</meta>',
        '  </metadata>'
      ].filter(Boolean).join('\n');
      return [
        'EPUB METADATA',
        repeatStr('=', 52),
        meta,
        '',
        'Full package skeleton',
        repeatStr('-', 52),
        ['<?xml version="1.0" encoding="utf-8"?>', '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="' + escHtml(lang) + '">', meta, '  <manifest>', '    <!-- items -->', '  </manifest>', '  <spine>', '    <!-- itemrefs -->', '  </spine>', '</package>'].join('\n'),
        '',
        'Validation',
        repeatStr('-', 52),
        table(['Check', 'Result'], [
          ['Language tag', validLang ? 'valid (' + lang + ')' : 'invalid — use a BCP 47 tag such as en or en-IN'],
          ['Identifier', validUuid ? 'valid UUID URN' : 'not a urn:uuid — readers may collide'],
          ['Publication date', validDate ? 'ISO 8601 date' : 'use YYYY-MM-DD'],
          ['dcterms:modified', 'set to ' + date + 'T09:00:00Z (required in EPUB 3)'],
          ['Subjects', String(subjects.length) + ' listed'],
          ['Title length', title.length + ' characters']
        ]),
        '',
        'Every EPUB 3 package needs exactly one dcterms:modified value; missing it is the most common validation failure.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-sqlite',
    group: G,
    cat: 'dev',
    name: 'SQLite Header Inspector',
    desc: 'Decode the 100-byte SQLite header: page size, encoding, freelist and schema version.',
    fields: [
      { k: 'hex', l: 'Header bytes (hex, 100+ bytes)', t: 'textarea', rows: 4, v: sampleSqliteHex },
      { k: 'fileSize', l: 'Full file size (bytes, 0 = derive)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const bytes = bytesOfHex(v.hex);
      if (bytes.length < 100) return 'The header needs 100 bytes (200 hex characters). You supplied ' + bytes.length + '.';
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const magic = fromUtf8(bytes.subarray(0, 16));
      if (magic.indexOf('SQLite format 3') !== 0) return 'This is not a SQLite database header.\n\nExpected "SQLite format 3" at offset 0, found: ' + cut(magic.replace(/\0/g, '·'), 30);
      const pageSize = dv.getUint16(16) === 1 ? 65536 : dv.getUint16(16);
      const writeVer = bytes[18];
      const readVer = bytes[19];
      const reserved = bytes[20];
      const maxPayload = bytes[21];
      const minPayload = bytes[22];
      const leafPayload = bytes[23];
      const changeCounter = dv.getUint32(24);
      const pageCount = dv.getUint32(28);
      const freelistTrunk = dv.getUint32(32);
      const freelistCount = dv.getUint32(36);
      const schemaCookie = dv.getUint32(40);
      const schemaFormat = dv.getUint32(44);
      const cacheSize = dv.getInt32(48);
      const largestRoot = dv.getUint32(52);
      const encoding = dv.getUint32(56);
      const userVersion = dv.getUint32(60);
      const incremental = dv.getUint32(64);
      const appId = dv.getUint32(68);
      const versionValid = dv.getUint32(92);
      const sqliteVersion = dv.getUint32(96);
      const totalBytes = Math.max(0, num(v.fileSize)) || pageSize * (pageCount || versionValid);
      const encName = encoding === 1 ? 'UTF-8' : encoding === 2 ? 'UTF-16le' : encoding === 3 ? 'UTF-16be' : 'unknown (' + encoding + ')';
      const pageValid = pageSize >= 512 && pageSize <= 65536 && (pageSize & (pageSize - 1)) === 0;
      const ver = (n) => Math.floor(n / 1000000) + '.' + (Math.floor(n / 1000) % 1000) + '.' + (n % 1000);
      const journal = writeVer === 1 ? 'legacy rollback journal' : writeVer === 2 ? 'WAL (write-ahead log)' : 'unknown (' + writeVer + ')';
      const warnings = [];
      if (!pageValid) warnings.push('Page size ' + pageSize + ' is not a power of two between 512 and 65536; the file is likely corrupt.');
      if (writeVer !== readVer) warnings.push('Write and read format versions differ (' + writeVer + ' vs ' + readVer + '); the file may be mid-conversion.');
      if (pageCount === 0) warnings.push('Page count is zero, which happens in a hot journal or an empty database.');
      if (reserved > 32) warnings.push('Reserved bytes per page is unusually high (' + reserved + ').');
      return [
        'SQLITE HEADER',
        repeatStr('=', 54),
        table(['Field', 'Value'], [
          ['Signature', magic.replace(/\0.*$/, '')],
          ['Page size', pageSize + ' bytes' + (pageValid ? '' : ' (invalid)')],
          ['File format write / read', writeVer + ' / ' + readVer],
          ['Journal mode hint', journal],
          ['Reserved bytes per page', String(reserved)],
          ['Payload fractions', maxPayload + ' / ' + minPayload + ' / ' + leafPayload],
          ['Change counter', String(changeCounter)],
          ['Database size', pageCount + ' pages (' + kBytes(pageSize * pageCount) + ')'],
          ['Freelist', freelistCount + ' pages, first trunk ' + freelistTrunk],
          ['Freelist share', pctOf(safeDiv(freelistCount, Math.max(1, pageCount)) * 100)],
          ['Schema cookie', String(schemaCookie)],
          ['Schema format', String(schemaFormat)],
          ['Default cache', String(cacheSize) + ' pages'],
          ['Largest root page', String(largestRoot)],
          ['Text encoding', encName],
          ['User version', String(userVersion)],
          ['Incremental vacuum', incremental ? 'on' : 'off'],
          ['Application id', '0x' + appId.toString(16).padStart(8, '0')],
          ['Version valid for', String(versionValid)],
          ['Library version', ver(sqliteVersion)],
          ['File size', kBytes(totalBytes) + ' (' + totalBytes.toLocaleString('en-IN') + ' bytes)']
        ]),
        '',
        'Checks',
        repeatStr('-', 54),
        warnings.length ? warnings.map((w) => '- ' + w).join('\n') : '- Header is internally consistent.',
        '',
        'Useful PRAGMAs:',
        '  PRAGMA page_size; PRAGMA page_count; PRAGMA freelist_count;',
        '  PRAGMA encoding; PRAGMA journal_mode; PRAGMA integrity_check;',
        '',
        'The change counter increments on every write; if it is lower than the version-valid-for value, a rollback journal is probably still pending.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-p2p',
    group: G,
    cat: 'dev',
    name: 'Peer-to-Peer Transfer Plan',
    desc: 'Plan a direct browser transfer: chunk sizes, hashing, ICE settings and time on the wire.',
    fields: [
      { k: 'size', l: 'Payload size', t: 'number', v: 1.8 },
      { k: 'unit', l: 'Unit', t: 'select', v: 'GB', opts: ['MB', 'GB'] },
      { k: 'up', l: 'Upload (Mbps)', t: 'number', v: 40 },
      { k: 'down', l: 'Download (Mbps)', t: 'number', v: 120 },
      { k: 'chunk', l: 'Chunk size (MB)', t: 'number', v: 16 },
      { k: 'turn', l: 'TURN relay', t: 'select', v: 'yes', opts: ['yes', 'no'] },
      { k: 'expiry', l: 'Link expiry (hours)', t: 'number', v: 24 }
    ],
    run: (v) => {
      const mult = T(v.unit) === 'MB' ? 1024 * 1024 : 1024 * 1024 * 1024;
      const bytes = Math.max(1, Math.round(num(v.size, 1) * mult));
      const chunkMb = clamp(num(v.chunk, 16), 1, 256);
      const chunkBytes = Math.round(chunkMb * 1024 * 1024);
      const chunks = Math.ceil(bytes / chunkBytes);
      const up = clamp(num(v.up, 40), 1, 10000);
      const down = clamp(num(v.down, 120), 1, 10000);
      const bottleneck = Math.min(up, down) * 0.125;
      const rawSeconds = safeDiv(bytes / (1024 * 1024), bottleneck * 60, 0);
      const seconds = rawSeconds * 1.18;
      const hashBytes = chunks * 32;
      const ramBuffer = Math.min(chunkBytes, 64 * 1024 * 1024);
      const config = {
        iceServers: [
          { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }
        ].concat(T(v.turn) === 'yes' ? [{ urls: ['turns:relay.splitcraft.example:5349'], username: 'session', credential: 'short-lived-token' }] : []),
        bundlePolicy: 'max-bundle',
        iceTransportPolicy: T(v.turn) === 'yes' ? 'all' : 'all',
        chunkSize: chunkBytes,
        ordered: true,
        maxRetransmits: null
      };
      return [
        'P2P TRANSFER PLAN  ' + kBytes(bytes),
        repeatStr('=', 54),
        table(['Metric', 'Value'], [
          ['Payload', kBytes(bytes)],
          ['Chunk size', chunkMb + ' MB'],
          ['Chunks', chunks.toLocaleString('en-IN')],
          ['Manifest hashes', chunks + ' x SHA-256 (' + kBytes(hashBytes) + ')'],
          ['Bottleneck link', Math.min(up, down) + ' Mbps'],
          ['Ideal time', (rawSeconds / 60).toFixed(1) + ' min'],
          ['With 18% overhead', (seconds / 60).toFixed(1) + ' min'],
          ['Peak RAM buffer', kBytes(ramBuffer)],
          ['Link expiry', clampInt(v.expiry, 1, 720) + ' hours']
        ]),
        '',
        'WebRTC configuration',
        repeatStr('-', 54),
        JSON.stringify(config, null, 2),
        '',
        'Sequence',
        repeatStr('-', 54),
        '1. Sender creates a manifest: file name, total bytes, chunk count, SHA-256 per chunk.',
        '2. Both sides open the page; the signalling step swaps an offer and an answer (copy-paste or a tiny relay).',
        '3. Data channel opens with ordered delivery; receiver requests chunks by index and acknowledges each hash.',
        '4. Receiver writes chunks to disk (File System Access API) or keeps them in memory for small payloads.',
        '5. Final digest check, then the link expires after ' + clampInt(v.expiry, 1, 720) + ' hours.',
        '',
        'Turning off the TURN relay halves infrastructure but fails on symmetric NATs; keep it for mobile networks.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-ofd',
    group: G,
    cat: 'dev',
    name: 'OFD Document Packager',
    desc: 'Lay out an OFD fixed-page package: container, document, page content and resources.',
    fields: [
      { k: 'title', l: 'Document title', t: 'text', v: 'Dispatch Note 2027-01' },
      { k: 'author', l: 'Author', t: 'text', v: 'SplitCraft Studio' },
      { k: 'w', l: 'Page width (mm)', t: 'number', v: 210 },
      { k: 'h', l: 'Page height (mm)', t: 'number', v: 297 },
      { k: 'pages', l: 'Pages', t: 'number', v: 1 },
      { k: 'font', l: 'Font name', t: 'text', v: 'SimSun' },
      { k: 'text', l: 'Page text (one paragraph per line)', t: 'textarea', rows: 5, v: 'Dispatch note for order SC-1042\nFour cartons, two pallets\nChecked by the floor supervisor' }
    ],
    run: (v) => {
      const title = T(v.title) || 'Untitled';
      const w = clamp(num(v.w), 50, 1000);
      const h = clamp(num(v.h), 50, 1000);
      const pages = clampInt(v.pages, 1, 200);
      const font = T(v.font) || 'SimSun';
      const paras = filled(v.text);
      const textObjects = paras.map((p, i) => {
        const y = 25 + i * 8;
        return [
          '    <ofd:TextObject ID="' + (10 + i) + '" Boundary="20 ' + y + ' ' + (w - 40).toFixed(2) + ' 7" Font="1" Size="3.5">',
          '      <ofd:TextCode X="0" Y="3.2">' + xmlEsc(p) + '</ofd:TextCode>',
          '    </ofd:TextObject>'
        ].join('\n');
      }).join('\n');
      const ofdXml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<ofd:OFD xmlns:ofd="http://www.ofdspec.org/2016" Version="1.1" DocType="ofd">',
        '  <ofd:DocBody>',
        '    <ofd:DocInfo>',
        '      <ofd:DocID>' + hashStr(title).toString(16).padStart(8, '0') + '</ofd:DocID>',
        '      <ofd:Title>' + xmlEsc(title) + '</ofd:Title>',
        '      <ofd:Author>' + xmlEsc(v.author) + '</ofd:Author>',
        '    </ofd:DocInfo>',
        '    <ofd:DocRoot>Doc_0/Document.xml</ofd:DocRoot>',
        '  </ofd:DocBody>',
        '</ofd:OFD>'
      ].join('\n');
      const documentXml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<ofd:Document xmlns:ofd="http://www.ofdspec.org/2016">',
        '  <ofd:CommonData>',
        '    <ofd:MaxUnitID>' + (100 + paras.length) + '</ofd:MaxUnitID>',
        '    <ofd:PageArea>',
        '      <ofd:PhysicalBox>0 0 ' + w.toFixed(2) + ' ' + h.toFixed(2) + '</ofd:PhysicalBox>',
        '    </ofd:PageArea>',
        '  </ofd:CommonData>',
        '  <ofd:Pages>',
        '    <ofd:Page ID="1" BaseLoc="Pages/Page_0/Content.xml"/>',
        '  </ofd:Pages>',
        '  <ofd:PublicRes>PublicRes.xml</ofd:PublicRes>',
        '  <ofd:DocumentRes>DocumentRes.xml</ofd:DocumentRes>',
        '</ofd:Document>'
      ].join('\n');
      const contentXml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<ofd:Page xmlns:ofd="http://www.ofdspec.org/2016">',
        '  <ofd:Area>',
        '    <ofd:PhysicalBox>0 0 ' + w.toFixed(2) + ' ' + h.toFixed(2) + '</ofd:PhysicalBox>',
        '  </ofd:Area>',
        '  <ofd:Content>',
        '    <ofd:Layer ID="20">',
        textObjects,
        '    </ofd:Layer>',
        '  </ofd:Content>',
        '</ofd:Page>'
      ].join('\n');
      const publicRes = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<ofd:Res xmlns:ofd="http://www.ofdspec.org/2016">',
        '  <ofd:Fonts>',
        '    <ofd:Font ID="1" FontName="' + xmlEsc(font) + '" FamilyName="' + xmlEsc(font) + '"/>',
        '  </ofd:Fonts>',
        '</ofd:Res>'
      ].join('\n');
      return [
        'OFD PACKAGE  ' + title + '  (' + w + ' x ' + h + ' mm, ' + pages + ' page(s))',
        repeatStr('=', 58),
        'Container layout',
        repeatStr('-', 58),
        [
          'OFD.xml',
          'Doc_0/',
          '  Document.xml',
          '  DocumentRes.xml',
          '  PublicRes.xml',
          '  Pages/Page_0/Content.xml',
          '  Res/ (fonts, images if embedded)'
        ].join('\n'),
        '',
        'OFD.xml',
        repeatStr('-', 58),
        ofdXml,
        '',
        'Doc_0/Document.xml',
        repeatStr('-', 58),
        documentXml,
        '',
        'Doc_0/Pages/Page_0/Content.xml',
        repeatStr('-', 58),
        contentXml,
        '',
        'Doc_0/PublicRes.xml',
        repeatStr('-', 58),
        publicRes,
        '',
        'Notes',
        repeatStr('-', 58),
        'Units are millimetres with two decimals; page boxes use the form "x y width height".',
        'Package the tree as a ZIP and rename it to .ofd; the first entry does not need to be stored.',
        'Text objects reference the font ID declared in PublicRes.xml, so keep the two files in sync.',
        'Each page must have its own Content.xml under Pages/Page_' + (pages - 1) + '/ for a ' + pages + '-page document.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-mime-types',
    group: G,
    cat: 'dev',
    name: 'MIME Type Lookup',
    desc: 'Find media types by extension or trace a media type back to its usual extensions.',
    fields: [
      { k: 'query', l: 'Extensions or media types', t: 'textarea', rows: 3, v: 'json, mp4, .woff2, image/svg+xml, xlsx' },
      { k: 'mode', l: 'Search mode', t: 'select', v: 'auto', opts: [{ v: 'auto', l: 'Detect' }, { v: 'ext', l: 'By extension' }, { v: 'mime', l: 'By media type' }] }
    ],
    run: (v) => {
      const table_ = MIME_RAW.split(';').map((row) => {
        const p = row.split('|');
        return { ext: p[0], mime: p[1], kind: p[2] || 'other', note: p[3] || '' };
      });
      const queries = itemsList(v.query).map((q) => q.replace(/^\./, '').toLowerCase());
      const mode = T(v.mode);
      const results = [];
      const misses = [];
      const seen = {};
      queries.forEach((q) => {
        const byMime = mode === 'mime' || (mode === 'auto' && q.indexOf('/') >= 0);
        const hits = byMime
          ? table_.filter((r) => r.mime.toLowerCase().indexOf(q) >= 0)
          : table_.filter((r) => r.ext === q || (mode === 'auto' && r.mime.toLowerCase() === q));
        if (!hits.length) { misses.push(q); return; }
        hits.forEach((h) => {
          const key = h.ext + '|' + h.mime;
          if (seen[key]) return;
          seen[key] = 1;
          results.push([h.ext, h.mime, h.kind, h.note || '—', byMime ? 'media type' : 'extension']);
        });
      });
      const out = [];
      out.push('MIME LOOKUP  ' + queries.length + ' query item(s)');
      out.push(repeatStr('=', 54));
      if (!queries.length) {
        out.push('Showing a sample of the directory');
        table_.slice(0, 18).forEach((r) => results.push([r.ext, r.mime, r.kind, r.note || '—', 'sample']));
      }
      out.push(table(['Ext', 'Media type', 'Kind', 'Note', 'Matched by'], results.slice(0, 40)));
      if (results.length > 40) out.push('… ' + (results.length - 40) + ' more result(s)');
      if (misses.length) out.push('', 'Not found: ' + misses.join(', ') + '. Add the extension to your server map or check the spelling.');
      out.push('');
      out.push('Directory size: ' + table_.length + ' entries across ' + uniq(table_.map((r) => r.kind)).length + ' kinds.');
      out.push('Serve text types with charset=utf-8, and never let user uploads choose their own Content-Type.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-port-numbers',
    group: G,
    cat: 'dev',
    name: 'Port Number Directory',
    desc: 'Look up TCP and UDP ports by number or service name, with the range class explained.',
    fields: [
      { k: 'query', l: 'Ports or service names', t: 'text', v: '443, 5432, postgres, 8080, redis' },
      { k: 'proto', l: 'Protocol', t: 'select', v: 'all', opts: ['all', 'tcp', 'udp'] },
      { k: 'range', l: 'Range', t: 'select', v: 'all', opts: [{ v: 'all', l: 'All' }, { v: 'well', l: 'Well-known (0-1023)' }, { v: 'reg', l: 'Registered (1024-49151)' }, { v: 'dyn', l: 'Dynamic (49152-65535)' }] }
    ],
    run: (v) => {
      const all = PORT_RAW.split(';').map((row) => {
        const p = row.split('|');
        return { port: parseInt(p[0], 10), service: p[1], proto: p[2] || 'tcp', desc: p[3] || '' };
      });
      const q = itemsList(v.query).map((x) => x.toLowerCase());
      const proto = T(v.proto);
      const rng = T(v.range);
      const inRange = (p) => rng === 'all' || (rng === 'well' && p <= 1023) || (rng === 'reg' && p >= 1024 && p <= 49151) || (rng === 'dyn' && p >= 49152);
      const hits = [];
      const misses = [];
      const addHit = (row) => {
        if (proto !== 'all' && row.proto !== proto) return;
        if (!inRange(row.port)) return;
        if (hits.some((h) => h.port === row.port && h.proto === row.proto && h.service === row.service)) return;
        hits.push(row);
      };
      if (!q.length) {
        all.filter(inRange).slice(0, 16).forEach(addHit);
      } else {
        q.forEach((term) => {
          const asNum = /^\d+$/.test(term);
          let found = 0;
          all.forEach((row) => {
            const match = asNum ? row.port === parseInt(term, 10) : row.service.indexOf(term) >= 0 || row.desc.toLowerCase().indexOf(term) >= 0;
            if (match) { addHit(row); found++; }
          });
          if (!found) misses.push(term);
        });
      }
      hits.sort((a, b) => a.port - b.port || a.proto.localeCompare(b.proto));
      const cls = (p) => (p <= 1023 ? 'well-known' : p <= 49151 ? 'registered' : 'dynamic');
      const rows = hits.map((h) => [String(h.port), h.service, h.proto.toUpperCase(), cls(h.port), cut(h.desc, 40)]);
      return [
        'PORT DIRECTORY  ' + hits.length + ' match(es)',
        repeatStr('=', 58),
        table(['Port', 'Service', 'Proto', 'Class', 'Notes'], rows),
        misses.length ? '\nUnknown: ' + misses.join(', ') + '. Try a service name such as "postgres" or a number under 49152.' : '',
        '',
        'Ranges: 0-1023 well-known (root or CAP_NET_BIND_SERVICE), 1024-49151 registered with IANA, 49152-65535 ephemeral.',
        'Directory entries: ' + all.length + '. Ports only describe a convention; always confirm what is actually listening with:',
        '  ss -ltnup   |   lsof -nP -iTCP -sTCP:LISTEN'
      ].filter((x) => x !== '').join('\n');
    }
  });

  add({
    id: 'b18-qt-root-commit-message',
    group: G,
    cat: 'dev',
    name: 'Conventional Commit Builder',
    desc: 'Compose a Conventional Commit with scope, wrapped body and footers, then lint it.',
    fields: [
      { k: 'type', l: 'Type', t: 'select', v: 'feat', opts: ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'] },
      { k: 'scope', l: 'Scope', t: 'text', v: 'rota' },
      { k: 'subject', l: 'Subject', t: 'text', v: 'add weekly export endpoint' },
      { k: 'body', l: 'Body (one point per line)', t: 'textarea', rows: 4, v: 'Expose the published rota as CSV and JSON.\nReuse the existing shift serialiser instead of a second formatter.' },
      { k: 'breaking', l: 'Breaking change', t: 'select', v: 'no', opts: ['no', 'yes'] },
      { k: 'breakingNote', l: 'Breaking change note', t: 'text', v: '' },
      { k: 'issues', l: 'Issue references', t: 'text', v: '42, 57' }
    ],
    run: (v) => {
      const types = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'];
      const type = T(v.type) || 'feat';
      const scope = T(v.scope).replace(/[^a-z0-9-]/gi, '');
      const subject = T(v.subject).replace(/[.\s]+$/, '');
      const breaking = T(v.breaking) === 'yes';
      if (!subject) return 'Write a subject line first — one imperative phrase, no full stop.';
      const head = type + (scope ? '(' + scope + ')' : '') + (breaking ? '!' : '') + ': ' + subject;
      const wrap = (text, width) => {
        const words = S(text).split(/\s+/).filter(Boolean);
        const linesOut = [];
        let line = '';
        words.forEach((w) => {
          if ((line + ' ' + w).trim().length > width) { if (line) linesOut.push(line); line = w; }
          else line = (line ? line + ' ' : '') + w;
        });
        if (line) linesOut.push(line);
        return linesOut;
      };
      const bodyLines = filled(v.body).map((p) => wrap(p, 72).join('\n'));
      const issues = itemsList(v.issues).map((x) => x.replace(/^#?/, ''));
      const footers = [];
      if (breaking) footers.push('BREAKING CHANGE: ' + (T(v.breakingNote) || subject));
      if (issues.length) footers.push('Refs: ' + issues.map((i) => '#' + i).join(', '));
      const message = [head].concat(bodyLines.length ? ['', bodyLines.join('\n\n')] : []).concat(footers.length ? ['', footers.join('\n')] : []).join('\n');
      const imperative = /^(add|remove|fix|update|refactor|rename|move|bump|drop|introduce|support|allow|prevent|improve|simplify|document|test|split|merge|revert|replace|avoid|handle|export|use|make|ensure|skip|speed)\b/i.test(subject);
      const checks = [
        ['Header within 72 characters', head.length <= 72, head.length + ' chars'],
        ['Type is conventional', types.indexOf(type) >= 0, type],
        ['Scope is lower-case', !scope || scope === scope.toLowerCase(), scope || '(none)'],
        ['Subject has no trailing period', !/\.$/.test(T(v.subject)), ''],
        ['Subject reads as imperative', imperative, imperative ? 'verb first' : 'consider "add", "fix", "remove"'],
        ['Subject is not capitalised', !/^[A-Z]/.test(subject), ''],
        ['Body lines wrapped at 72', bodyLines.every((b) => b.split('\n').every((l) => l.length <= 72)), ''],
        ['Breaking change flagged', !breaking || footers.some((f) => f.indexOf('BREAKING CHANGE') === 0), breaking ? 'yes' : 'n/a']
      ];
      const passed = checks.filter((c) => c[1]).length;
      return [
        'COMMIT MESSAGE',
        repeatStr('=', 54),
        message,
        '',
        table(['Check', 'Result', 'Detail'], checks.map((c) => [c[0], c[1] ? 'pass' : 'fix', cut(c[2], 26)])),
        '',
        passed + '/' + checks.length + ' checks pass. Header ' + head.length + ' chars, total ' + message.length + ' chars.',
        '',
        'Changelog line:',
        '- ' + (breaking ? '**Breaking:** ' : '') + subject.charAt(0).toUpperCase() + subject.slice(1) + (scope ? ' (' + scope + ')' : '') + (issues.length ? ' — ' + issues.map((i) => '#' + i).join(', ') : ''),
        '',
        'One commit, one idea. If the body needs "and also", it is probably two commits.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-bitwise',
    group: G,
    cat: 'dev',
    name: 'Bitwise Calculator',
    desc: 'Run AND, OR, XOR, shifts and rotations at a chosen width, with binary and popcount views.',
    fields: [
      { k: 'a', l: 'Operand A', t: 'number', v: 42 },
      { k: 'b', l: 'Operand B', t: 'number', v: 15 },
      { k: 'width', l: 'Bit width', t: 'select', v: '8', opts: ['8', '16', '32', '64'] },
      { k: 'op', l: 'Operation', t: 'select', v: 'and', opts: [{ v: 'and', l: 'A AND B' }, { v: 'or', l: 'A OR B' }, { v: 'xor', l: 'A XOR B' }, { v: 'not', l: 'NOT A' }, { v: 'lshift', l: 'A << shift' }, { v: 'rshift', l: 'A >> shift' }, { v: 'rotl', l: 'Rotate A left' }, { v: 'rotr', l: 'Rotate A right' }] },
      { k: 'shift', l: 'Shift amount', t: 'number', v: 2 }
    ],
    run: (v) => {
      const width = [8, 16, 32, 64].indexOf(parseInt(v.width, 10)) >= 0 ? parseInt(v.width, 10) : 8;
      const bits = BigInt(width);
      const mask = (1n << bits) - 1n;
      const toWord = (x) => {
        const n = BigInt(Math.trunc(num(x, 0)));
        return ((n % (1n << bits)) + (1n << bits)) % (1n << bits);
      };
      const A = toWord(v.a);
      const B = toWord(v.b);
      const shift = BigInt(clampInt(v.shift, 0, width));
      const op = T(v.op) || 'and';
      let R = 0n;
      let label = '';
      if (op === 'and') { R = A & B; label = 'A AND B'; }
      else if (op === 'or') { R = A | B; label = 'A OR B'; }
      else if (op === 'xor') { R = A ^ B; label = 'A XOR B'; }
      else if (op === 'not') { R = (~A) & mask; label = 'NOT A'; }
      else if (op === 'lshift') { R = (A << shift) & mask; label = 'A << ' + shift; }
      else if (op === 'rshift') { R = A >> shift; label = 'A >> ' + shift; }
      else if (op === 'rotl') {
        const s = shift === 0n ? 0n : shift % bits;
        R = ((A << s) | (A >> (bits - s))) & mask;
        label = 'rotate A left by ' + shift;
      } else {
        const s = shift === 0n ? 0n : shift % bits;
        R = ((A >> s) | (A << (bits - s))) & mask;
        label = 'rotate A right by ' + shift;
      }
      const bin = (n) => n.toString(2).padStart(width, '0').replace(/(.{4})(?=.)/g, '$1 ');
      const hex = (n) => '0x' + n.toString(16).padStart(width / 4, '0');
      const popcount = (n) => n.toString(2).split('').filter((c) => c === '1').length;
      const signed = (n) => (n >= (1n << (bits - 1n)) ? n - (1n << bits) : n);
      const row = (name, n) => [name, n.toString(), signed(n).toString(), hex(n), bin(n), String(popcount(n))];
      const out = [];
      out.push('BITWISE  ' + label + '  /  ' + width + '-bit');
      out.push(repeatStr('=', 58));
      out.push(table(['Value', 'Unsigned', 'Signed', 'Hex', 'Binary', 'Bits'], [row('A', A), row('B', B), row('Result', R)]));
      out.push('');
      out.push(table(['Property', 'Value'], [
        ['Operation', label],
        ['Mask', hex(mask)],
        ['Result decimal', R.toString()],
        ['Result signed', signed(R).toString()],
        ['Bytes (hex)', width / 8 + ' (' + [0, 1, 2, 3, 4, 5, 6, 7].slice(0, width / 8).map((i) => ((R >> BigInt(8 * (width / 8 - 1 - i))) & 255n).toString(16).padStart(2, '0')).join(' ') + ')'],
        ['Popcount result', String(popcount(R))],
        ['Hamming distance A vs B', String(popcount(A ^ B))],
        ['Top bit set', R >= (1n << (bits - 1n)) ? 'yes (negative if signed)' : 'no'],
        ['Power of two', popcount(R) === 1 ? 'yes (2^' + (R.toString(2).length - 1) + ')' : 'no']
      ]));
      out.push('');
      out.push('Bit positions: ' + Array.from({ length: width }, (_, i) => String(width - 1 - i)).join('').slice(0, width).replace(/(.{4})(?=.)/g, '$1 '));
      out.push('Two\'s complement is used for the signed column; shifts are logical because the operand is masked first.');
      return out.join('\n');
    }
  });

  add({
    id: 'b18-qt-root-phone-check',
    group: G,
    cat: 'dev',
    name: 'Phone Number Validator',
    desc: 'Normalise a mobile or landline number, check its length rules and print E.164.',
    fields: [
      { k: 'number', l: 'Number as typed', t: 'text', v: '+91 98290 44120' },
      { k: 'country', l: 'Default country', t: 'select', v: 'IN', opts: [{ v: 'IN', l: 'India (91)' }, { v: 'US', l: 'United States (1)' }, { v: 'GB', l: 'United Kingdom (44)' }, { v: 'AE', l: 'United Arab Emirates (971)' }, { v: 'SG', l: 'Singapore (65)' }, { v: 'AU', l: 'Australia (61)' }, { v: 'CA', l: 'Canada (1)' }, { v: 'DE', l: 'Germany (49)' }, { v: 'BD', l: 'Bangladesh (880)' }, { v: 'LK', l: 'Sri Lanka (94)' }, { v: 'NP', l: 'Nepal (977)' }, { v: 'PK', l: 'Pakistan (92)' }] }
    ],
    run: (v) => {
      const countries = {
        IN: { name: 'India', code: '91', nsn: [10], trunk: '0', mobile: /^[6-9]/, groups: [5, 5] },
        US: { name: 'United States', code: '1', nsn: [10], trunk: '1', mobile: /^[2-9]/, groups: [3, 3, 4], nanp: true },
        CA: { name: 'Canada', code: '1', nsn: [10], trunk: '1', mobile: /^[2-9]/, groups: [3, 3, 4], nanp: true },
        GB: { name: 'United Kingdom', code: '44', nsn: [10], trunk: '0', mobile: /^7/, groups: [4, 3, 3] },
        AE: { name: 'United Arab Emirates', code: '971', nsn: [9], trunk: '0', mobile: /^5/, groups: [2, 3, 4] },
        SG: { name: 'Singapore', code: '65', nsn: [8], trunk: '', mobile: /^[89]/, groups: [4, 4] },
        AU: { name: 'Australia', code: '61', nsn: [9], trunk: '0', mobile: /^4/, groups: [3, 3, 3] },
        DE: { name: 'Germany', code: '49', nsn: [10, 11], trunk: '0', mobile: /^1[5-7]/, groups: [4, 4, 3] },
        BD: { name: 'Bangladesh', code: '880', nsn: [10], trunk: '0', mobile: /^1[3-9]/, groups: [4, 6] },
        LK: { name: 'Sri Lanka', code: '94', nsn: [9], trunk: '0', mobile: /^7/, groups: [3, 3, 3] },
        NP: { name: 'Nepal', code: '977', nsn: [10], trunk: '0', mobile: /^9[678]/, groups: [3, 3, 4] },
        PK: { name: 'Pakistan', code: '92', nsn: [10], trunk: '0', mobile: /^3/, groups: [3, 3, 4] }
      };
      const raw = T(v.number);
      const defKey = countries[T(v.country)] ? T(v.country) : 'IN';
      let digits = raw.replace(/[^\d+]/g, '');
      if (!digits) return 'Type a phone number, for example +91 98290 44120.';
      if (digits.indexOf('00') === 0 && digits.charAt(0) !== '+') digits = '+' + digits.slice(2);
      let intl = digits.charAt(0) === '+';
      let body = intl ? digits.slice(1) : digits;
      let key = defKey;
      if (intl) {
        const keys = Object.keys(countries).sort((a, b) => countries[b].code.length - countries[a].code.length);
        const found = keys.filter((k) => body.indexOf(countries[k].code) === 0)[0];
        if (found) { key = found; body = body.slice(countries[found].code.length); }
      } else if (body.charAt(0) === '0') {
        body = body.replace(/^0+/, '');
      } else {
        const code = countries[defKey].code;
        const maxNsn = Math.max.apply(null, countries[defKey].nsn);
        if (body.length > maxNsn && body.indexOf(code) === 0) body = body.slice(code.length);
      }
      const c = countries[key];
      const validLength = c.nsn.indexOf(body.length) >= 0;
      const reasons = [];
      if (!validLength) reasons.push('National number has ' + body.length + ' digits; ' + c.name + ' uses ' + c.nsn.join(' or ') + '.');
      if (c.nanp) {
        if (!/^[2-9]/.test(body)) reasons.push('Area code must start with 2-9.');
        if (body.length === 10 && !/^[2-9]/.test(body.slice(3, 4))) reasons.push('Exchange must start with 2-9.');
        if (/^(\d)\1{2}/.test(body.slice(0, 3))) reasons.push('Area code looks invalid (repeated digits).');
      }
      if (key === 'IN' && body.length === 10 && !/^[6-9]/.test(body)) reasons.push('Indian mobiles start with 6-9; this looks like a landline without its STD code.');
      if (key === 'GB' && body.length === 10 && body.charAt(0) === '0') reasons.push('Leading zero should be dropped in international format.');
      const type = (() => {
        if (c.mobile && c.mobile.test(body)) return 'mobile';
        if (key === 'IN') return 'fixed line / other';
        if (/^800|^1800|^000/.test(body)) return 'toll-free or special';
        return 'fixed line or unknown';
      })();
      const grouped = (() => {
        let pos = 0;
        const parts = [];
        c.groups.forEach((g) => { if (pos < body.length) { parts.push(body.slice(pos, pos + g)); pos += g; } });
        if (pos < body.length) parts.push(body.slice(pos));
        return parts.join(' ');
      })();
      const e164 = '+' + c.code + body;
      const valid = !reasons.length;
      return [
        'PHONE CHECK  ' + (valid ? 'VALID' : 'CHECK NEEDED'),
        repeatStr('=', 52),
        table(['Field', 'Value'], [
          ['Input', cut(raw, 40)],
          ['Country', c.name + ' (+' + c.code + ')'],
          ['National number', body || '—'],
          ['E.164', e164],
          ['National format', (c.trunk && c.trunk !== '1' ? c.trunk : '') + grouped],
          ['International', '+' + c.code + ' ' + grouped],
          ['Digits', String(body.length)],
          ['Line type', type],
          ['Valid', valid ? 'yes' : 'no']
        ]),
        '',
        valid ? 'No rule violations found.' : 'Issues:\n' + reasons.map((r) => '- ' + r).join('\n'),
        '',
        'tel: URI  ' + 'tel:' + e164,
        'wa.me     https://wa.me/' + c.code + body,
        '',
        'Length and prefix rules come from public numbering plans; carrier portability means the original operator cannot be inferred from the prefix alone.'
      ].join('\n');
    }
  });

  add({
    id: 'b18-qt-root-ics',
    group: G,
    cat: 'dev',
    name: 'ICS Calendar Generator',
    desc: 'Build a standards-compliant .ics file with time-zone offsets, alarms and folded lines.',
    fields: [
      { k: 'cal', l: 'Calendar name', t: 'text', v: 'Studio Schedule' },
      { k: 'events', l: 'Events (title | date time | minutes | location | notes)', t: 'textarea', rows: 7, v: 'Rota review | 2027-01-08 10:00 | 45 | Meeting room 2 | Bring the draft rota\nClient walkthrough | 2027-01-12 15:30 | 60 | Video call | Screen share the prototype\nStock count | 2027-01-15 08:00 | 90 | Warehouse | Count brass fittings first' },
      { k: 'tz', l: 'Event time zone', t: 'select', v: 'Asia/Kolkata', opts: [{ v: 'Asia/Kolkata', l: 'India (Asia/Kolkata)' }, { v: 'UTC', l: 'UTC' }, { v: 'Europe/London', l: 'UK (Europe/London)' }, { v: 'Europe/Paris', l: 'Central Europe (Europe/Paris)' }, { v: 'Asia/Dubai', l: 'Gulf (Asia/Dubai)' }, { v: 'Asia/Singapore', l: 'Singapore (Asia/Singapore)' }, { v: 'Asia/Tokyo', l: 'Japan (Asia/Tokyo)' }, { v: 'Australia/Sydney', l: 'Sydney (Australia/Sydney)' }, { v: 'America/New_York', l: 'US Eastern (America/New_York)' }, { v: 'America/Los_Angeles', l: 'US Pacific (America/Los_Angeles)' }] },
      { k: 'dur', l: 'Default duration (minutes)', t: 'number', v: 60 },
      { k: 'reminder', l: 'Alarm before (minutes, 0 = none)', t: 'number', v: 15 },
      { k: 'domain', l: 'UID domain', t: 'text', v: 'splitcraft.example' }
    ],
    run: (v) => {
      const rows = pipeRows(v.events);
      if (!rows.length) return 'Add at least one event line: title | 2027-01-08 10:00 | 45 | location | notes';
      const zone = T(v.tz) || 'Asia/Kolkata';
      const zoneOffset = (dt) => {
        try {
          const guess = Date.UTC(dt.y, dt.mo - 1, dt.d, dt.h, dt.mi);
          const dtf = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
          const wall = (ms) => {
            const parts = {};
            dtf.formatToParts(new Date(ms)).forEach((x) => { if (x.type !== 'literal') parts[x.type] = x.value; });
            return Date.UTC(+parts.year, +parts.month - 1, +parts.day, (+parts.hour) % 24, +parts.minute, +parts.second);
          };
          let off = (wall(guess) - guess) / 60000;
          off = (wall(guess - off * 60000) - (guess - off * 60000)) / 60000;
          return Math.round(off);
        } catch (e) {
          return 0;
        }
      };
      const defaultDur = clampInt(v.dur, 5, 720);
      const alarm = clampInt(v.reminder, 0, 1440);
      const domain = T(v.domain) || 'splitcraft.example';
      const now = new Date();
      const stamp = String(now.getUTCFullYear()) + two(now.getUTCMonth() + 1) + two(now.getUTCDate()) + 'T' + two(now.getUTCHours()) + two(now.getUTCMinutes()) + two(now.getUTCSeconds()) + 'Z';
      const escIcs = (s) => S(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
      const fold = (line) => {
        const chars = S(line).split('');
        const parts = [];
        let cur = '';
        let limit = 75;
        chars.forEach((ch) => {
          if (cur.length >= limit) { parts.push(cur); cur = ''; limit = 74; }
          cur += ch;
        });
        parts.push(cur);
        return parts.join('\n ');
      };
      const events = [];
      const problems = [];
      rows.forEach((r, i) => {
        const title = r[0] || 'Untitled event';
        const start = parseDT(r[1]);
        if (!start) { problems.push('Line ' + (i + 1) + ' has no readable date.'); return; }
        const mins = clamp(Math.round(num(r[2], defaultDur)), 5, 1440);
        const end = addMinutes(start, mins);
        events.push({
          title, start, end, mins, off: zoneOffset(start),
          location: r[3] || '',
          notes: r[4] || '',
          uid: hashStr(title + '|' + start.min).toString(16).padStart(8, '0') + '-' + (i + 1) + '@' + domain
        });
      });
      if (!events.length) return 'No event had a valid date.\n\nUse YYYY-MM-DD HH:MM in the second column.\n' + problems.join('\n');
      const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SplitCraft Studio//B18 ICS Builder//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + escIcs(v.cal), 'X-WR-TIMEZONE:' + zone];
      events.forEach((e) => {
        lines.push('BEGIN:VEVENT');
        lines.push('UID:' + e.uid);
        lines.push('DTSTAMP:' + stamp);
        lines.push('DTSTART:' + utcStamp(e.start, e.off));
        lines.push('DTEND:' + utcStamp(e.end, e.off));
        lines.push('SUMMARY:' + escIcs(e.title));
        if (e.location) lines.push('LOCATION:' + escIcs(e.location));
        if (e.notes) lines.push('DESCRIPTION:' + escIcs(e.notes));
        lines.push('STATUS:CONFIRMED');
        lines.push('TRANSP:OPAQUE');
        if (alarm > 0) {
          lines.push('BEGIN:VALARM');
          lines.push('ACTION:DISPLAY');
          lines.push('DESCRIPTION:' + escIcs(e.title));
          lines.push('TRIGGER:-PT' + alarm + 'M');
          lines.push('END:VALARM');
        }
        lines.push('END:VEVENT');
      });
      lines.push('END:VCALENDAR');
      const ics = lines.map(fold).join('\r\n') + '\r\n';
      const rowsOut = events.map((e, i) => [
        String(i + 1),
        cut(e.title, 24),
        e.start.y + '-' + two(e.start.mo) + '-' + two(e.start.d),
        hhmm(e.start) + '-' + hhmm(e.end),
        String(e.mins),
        cut(e.location || '—', 18)
      ]);
      return [
        'ICS CALENDAR  ' + events.length + ' event(s)',
        repeatStr('=', 56),
        table(['#', 'Event', 'Date', 'Local time', 'Min', 'Where'], rowsOut),
        '',
        'Zone: ' + zone + ' · UTC offset ' + uniq(events.map((e) => (e.off >= 0 ? '+' : '-') + two(Math.floor(Math.abs(e.off) / 60)) + ':' + two(Math.abs(e.off) % 60))).join(', ') + ' · alarm ' + (alarm ? alarm + ' min before' : 'none'),
        uniq(events.map((e) => e.off)).length > 1 ? 'Note: the events straddle a daylight-saving change, so each one carries its own offset.' : '',
        'File size: ' + bytesLen(ics) + ' bytes · ' + ics.split('\r\n').length + ' physical lines',
        '',
        '--- calendar.ics ---',
        ics,
        problems.length ? '\nSkipped: ' + problems.join(' ') : '',
        '',
        'Import by opening the file in any calendar app, or send it as an attachment. Times are stored in UTC so the event lands correctly in every time zone.'
      ].filter((x) => x !== '').join('\n');
    }
  });


  /* ---------- static directories used by the lookup tools ---------- */
  const MIME_RAW = 'html|text/html|text;htm|text/html|text;css|text/css|text;js|text/javascript|text;mjs|text/javascript|text;json|application/json|data;xml|application/xml|data;txt|text/plain|text;md|text/markdown|text;csv|text/csv|data;tsv|text/tab-separated-values|data;pdf|application/pdf|document;zip|application/zip|archive;gz|application/gzip|archive;tar|application/x-tar|archive;7z|application/x-7z-compressed|archive;rar|application/vnd.rar|archive;png|image/png|image;jpg|image/jpeg|image;jpeg|image/jpeg|image;gif|image/gif|image;webp|image/webp|image;avif|image/avif|image;svg|image/svg+xml|image;ico|image/vnd.microsoft.icon|image;bmp|image/bmp|image;tif|image/tiff|image;tiff|image/tiff|image;mp3|audio/mpeg|audio;wav|audio/wav|audio;ogg|audio/ogg|audio;flac|audio/flac|audio;aac|audio/aac|audio;m4a|audio/mp4|audio;mp4|video/mp4|video;webm|video/webm|video;mov|video/quicktime|video;avi|video/x-msvideo|video;mkv|video/x-matroska|video;woff|font/woff|font;woff2|font/woff2|font;ttf|font/ttf|font;otf|font/otf|font;eot|application/vnd.ms-fontobject|font;wasm|application/wasm|code;ics|text/calendar|data;vcf|text/vcard|data;doc|application/msword|document;docx|application/vnd.openxmlformats-officedocument.wordprocessingml.document|document;xls|application/vnd.ms-excel|document;xlsx|application/vnd.openxmlformats-officedocument.spreadsheetml.sheet|document;ppt|application/vnd.ms-powerpoint|document;pptx|application/vnd.openxmlformats-officedocument.presentationml.presentation|document;epub|application/epub+zip|document;mobi|application/x-mobipocket-ebook|document;apk|application/vnd.android.package-archive|binary;dmg|application/x-apple-diskimage|binary;exe|application/vnd.microsoft.portable-executable|binary;iso|application/x-iso9660-image|binary;rss|application/rss+xml|data;atom|application/atom+xml|data;yaml|application/yaml|data;yml|application/yaml|data;toml|application/toml|data;ini|text/plain|data;sh|application/x-sh|code;py|text/x-python|code;java|text/x-java-source|code;c|text/x-c|code;cpp|text/x-c++|code;h|text/x-c|code;rb|text/x-ruby|code;go|text/x-go|code;rs|text/rust|code;php|application/x-httpd-php|code;sql|application/sql|code;map|application/json|data;webmanifest|application/manifest+json|data;jsonld|application/ld+json|data;3gp|video/3gpp|video;m4v|video/x-m4v|video;flv|video/x-flv|video;wmv|video/x-ms-wmv|video';
  const PORT_RAW = '20|ftp-data|tcp|File Transfer Protocol data;21|ftp|tcp|File Transfer Protocol control;22|ssh|tcp|Secure Shell;23|telnet|tcp|Telnet (avoid);25|smtp|tcp|Simple Mail Transfer;53|dns|udp|Domain Name System;53|domain|tcp|DNS over TCP;67|dhcp|udp|DHCP server;68|dhcp|udp|DHCP client;69|tftp|udp|Trivial File Transfer;80|http|tcp|Hypertext Transfer;88|kerberos|tcp|Kerberos authentication;110|pop3|tcp|Post Office Protocol v3;119|nntp|tcp|Network News Transfer;123|ntp|udp|Network Time Protocol;135|msrpc|tcp|Microsoft RPC endpoint mapper;137|netbios-ns|udp|NetBIOS name service;139|netbios-ssn|tcp|NetBIOS session service;143|imap|tcp|Internet Message Access;161|snmp|udp|Simple Network Management;162|snmptrap|udp|SNMP traps;179|bgp|tcp|Border Gateway Protocol;194|irc|tcp|Internet Relay Chat;389|ldap|tcp|Lightweight Directory Access;443|https|tcp|HTTP over TLS;445|smb|tcp|Server Message Block;465|smtps|tcp|SMTP over TLS;500|isakmp|udp|IPsec key exchange;514|syslog|udp|System logging;515|lpd|tcp|Line Printer Daemon;548|afp|tcp|Apple Filing Protocol;587|submission|tcp|Mail submission with STARTTLS;631|ipp|tcp|Internet Printing Protocol;636|ldaps|tcp|LDAP over TLS;873|rsync|tcp|Rsync file transfer;989|ftps-data|tcp|FTP data over TLS;990|ftps|tcp|FTP control over TLS;993|imaps|tcp|IMAP over TLS;995|pop3s|tcp|POP3 over TLS;1080|socks|tcp|SOCKS proxy;1194|openvpn|udp|OpenVPN tunnel;1433|ms-sql|tcp|Microsoft SQL Server;1521|oracle|tcp|Oracle database listener;1723|pptp|tcp|Point-to-Point Tunnelling;1883|mqtt|tcp|MQTT message broker;2049|nfs|tcp|Network File System;2181|zookeeper|tcp|Apache ZooKeeper;2375|docker|tcp|Docker daemon (plain);2376|docker-tls|tcp|Docker daemon (TLS);3306|mysql|tcp|MySQL / MariaDB;3389|rdp|tcp|Remote Desktop Protocol;4444|kv-server|tcp|Common ad-hoc listener;5000|upnp|tcp|UPnP / dev server;5432|postgres|tcp|PostgreSQL;5601|kibana|tcp|Kibana dashboard;5672|amqp|tcp|RabbitMQ AMQP;5900|vnc|tcp|Virtual Network Computing;5984|couchdb|tcp|CouchDB HTTP API;6379|redis|tcp|Redis;6443|kube-api|tcp|Kubernetes API server;7474|neo4j|tcp|Neo4j HTTP;8000|http-alt|tcp|Alternate HTTP / dev server;8080|http-proxy|tcp|Common HTTP proxy or app port;8081|http-alt|tcp|Alternate HTTP;8443|https-alt|tcp|Alternate HTTPS;8888|http-alt|tcp|Notebook and admin UIs;9000|php-fpm|tcp|PHP-FPM / MinIO;9090|prometheus|tcp|Prometheus metrics;9200|elasticsearch|tcp|Elasticsearch HTTP;9300|es-transport|tcp|Elasticsearch transport;11211|memcached|tcp|Memcached;15672|rabbitmq-mgmt|tcp|RabbitMQ management UI;27017|mongodb|tcp|MongoDB;50000|db2|tcp|IBM DB2;51820|wireguard|udp|WireGuard VPN';
})();
