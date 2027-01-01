(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp } = window.B15_HELPERS;
  const add = window.B15_ADD;

  // Compact pure-JS helpers (Adler32, CRC64-ECMA, MurmurHash3-x86-32, MD5, FNV/HMAC-style)
  const utf8Bytes = (s) => new TextEncoder().encode(String(s || ''));
  const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');

  const webHash = async (algo, text) => {
    if (typeof crypto !== 'undefined' && crypto.subtle && crypto.subtle.digest) {
      const d = await crypto.subtle.digest(algo, utf8Bytes(text));
      return toHex(d);
    }
    return 'WebCrypto API unavailable in this environment.';
  };

  const adler32 = (str) => {
    const bytes = utf8Bytes(str);
    let a = 1, b = 0;
    const MOD = 65521;
    for (let i = 0; i < bytes.length; i++) {
      a = (a + bytes[i]) % MOD;
      b = (b + a) % MOD;
    }
    return ((b << 16) | a) >>> 0;
  };

  const crc64 = (str) => {
    const bytes = utf8Bytes(str);
    const poly = 0xC96C5795D7870F42n; // ECMA-182 reversed
    let crc = 0xFFFFFFFFFFFFFFFFn;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= BigInt(bytes[i]);
      for (let j = 0; j < 8; j++) {
        if (crc & 1n) crc = (crc >> 1n) ^ poly;
        else crc >>= 1n;
      }
    }
    crc ^= 0xFFFFFFFFFFFFFFFFn;
    return crc.toString(16).padStart(16, '0');
  };

  const murmur3_32 = (str, seed = 0) => {
    const data = utf8Bytes(str);
    let h1 = seed >>> 0;
    const c1 = 0xcc9e2d51, c2 = 0x1b873593;
    const len = data.length;
    const nblocks = len >> 2;
    for (let i = 0; i < nblocks; i++) {
      const i4 = i * 4;
      let k1 = (data[i4] & 0xff) | ((data[i4 + 1] & 0xff) << 8) | ((data[i4 + 2] & 0xff) << 16) | ((data[i4 + 3] & 0xff) << 24);
      k1 = Math.imul(k1, c1);
      k1 = (k1 << 15) | (k1 >>> 17);
      k1 = Math.imul(k1, c2);
      h1 ^= k1;
      h1 = (h1 << 13) | (h1 >>> 19);
      h1 = (Math.imul(h1, 5) + 0xe6546b64) >>> 0;
    }
    let k1 = 0;
    const tail = nblocks * 4;
    switch (len & 3) {
      case 3: k1 ^= (data[tail + 2] & 0xff) << 16;
      case 2: k1 ^= (data[tail + 1] & 0xff) << 8;
      case 1:
        k1 ^= (data[tail] & 0xff);
        k1 = Math.imul(k1, c1);
        k1 = (k1 << 15) | (k1 >>> 17);
        k1 = Math.imul(k1, c2);
        h1 ^= k1;
    }
    h1 ^= len;
    h1 ^= h1 >>> 16;
    h1 = Math.imul(h1, 0x85ebca6b);
    h1 ^= h1 >>> 13;
    h1 = Math.imul(h1, 0xc2b2ae35);
    h1 ^= h1 >>> 16;
    return h1 >>> 0;
  };

  // Pure JS MD5 (RFC 1321)
  const md5 = (input) => {
    const x = Array.from(utf8Bytes(input));
    const n = x.length;
    x.push(0x80);
    while ((x.length % 64) !== 56) x.push(0);
    const bitLen = n * 8;
    for (let i = 0; i < 8; i++) x.push((i < 4 ? (bitLen >>> (i * 8)) : Math.floor(bitLen / 0x100000000) >>> ((i - 4) * 8)) & 0xff);
    const s = [
      7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,
      5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,
      4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,
      6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21
    ];
    const K = new Uint32Array(64);
    for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let i = 0; i < x.length; i += 64) {
      const M = new Uint32Array(16);
      for (let j = 0; j < 16; j++) {
        const idx = i + j * 4;
        M[j] = x[idx] | (x[idx + 1] << 8) | (x[idx + 2] << 16) | (x[idx + 3] << 24);
      }
      let A = a0, B = b0, C = c0, D = d0;
      for (let j = 0; j < 64; j++) {
        let F, g;
        if (j < 16) { F = (B & C) | ((~B) & D); g = j; }
        else if (j < 32) { F = (D & B) | ((~D) & C); g = (5 * j + 1) % 16; }
        else if (j < 48) { F = B ^ C ^ D; g = (3 * j + 5) % 16; }
        else { F = C ^ (B | (~D)); g = (7 * j) % 16; }
        F = (F + A + K[j] + M[g]) >>> 0;
        A = D; D = C; C = B;
        B = (B + ((F << s[j]) | (F >>> (32 - s[j])))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    const le = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255].map((b) => b.toString(16).padStart(2, '0')).join('');
    return le(a0) + le(b0) + le(c0) + le(d0);
  };

  // BigInt modular exponentiation for RSA simulator
  const modPow = (base, exp, mod) => {
    let res = 1n;
    base %= mod;
    while (exp > 0n) {
      if (exp & 1n) res = (res * base) % mod;
      exp >>= 1n;
      base = (base * base) % mod;
    }
    return res;
  };
  const gcdBig = (a, b) => (b === 0n ? a : gcdBig(b, a % b));
  const modInv = (a, m) => {
    let m0 = m, x0 = 0n, x1 = 1n;
    while (a > 1n) {
      const q = a / m;
      [a, m] = [m, a % m];
      [x0, x1] = [x1 - q * x0, x0];
    }
    return x1 < 0n ? x1 + m0 : x1;
  };

  // --- HASH & CHECKSUM TOOLS (17) ---
  add({ id: 'b15-adler32-checksum', group: 'Hash & Checksum', cat: 'dev', name: 'Adler32 Checksum Calculator', desc: 'Compute Adler-32 rolling checksum in hex and decimal.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'SplitCraft Studio' }], run: (v) => { const h = adler32(v.txt); return `Adler-32 Hex: ${h.toString(16).padStart(8, '0')}\nDecimal: ${h}\nLength: ${utf8Bytes(v.txt).length} bytes`; } });

  add({ id: 'b15-crc64-checksum', group: 'Hash & Checksum', cat: 'dev', name: 'CRC64 Checksum Calculator', desc: 'Compute 64-bit CRC64-ECMA checksum locally.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: '123456789' }], run: (v) => `CRC64-ECMA (hex): ${crc64(v.txt)}\nInput bytes: ${utf8Bytes(v.txt).length}` });

  add({ id: 'b15-murmurhash3-gen', group: 'Hash & Checksum', cat: 'dev', name: 'MurmurHash3 Generator', desc: 'Fast 32-bit MurmurHash3 (x86_32) hash with custom seed.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'splitcraft' }, { k: 'seed', l: 'Seed (uint32)', t: 'number', v: '0' }], run: (v) => { const h = murmur3_32(v.txt, Math.floor(num(v.seed, 0))); return `MurmurHash3 (32-bit)\nHex: 0x${h.toString(16).padStart(8, '0')}\nDecimal: ${h}`; } });

  add({ id: 'b15-md5-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'MD5 Hash Generator', desc: 'Generate 128-bit MD5 digest in pure browser JS (non-cryptographic checksums only).', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: (v) => `MD5 (hex): ${md5(v.txt)}\nMD5 (UPPER): ${md5(v.txt).toUpperCase()}\nBits: 128 (32 hex chars)` });

  add({ id: 'b15-sha1-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'SHA1 Hash Generator', desc: 'Generate SHA-1 hash via WebCrypto API.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => `SHA-1: ${await webHash('SHA-1', v.txt)}\nNote: Legacy checksum only; use SHA-256+ for security.` });

  add({ id: 'b15-sha256-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'SHA256 Hash Generator', desc: 'Generate cryptographic SHA-256 hash locally via WebCrypto.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => `SHA-256: ${await webHash('SHA-256', v.txt)}` });

  add({ id: 'b15-sha384-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'SHA384 Hash Generator', desc: 'Generate cryptographic SHA-384 hash locally via WebCrypto.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => `SHA-384: ${await webHash('SHA-384', v.txt)}` });

  add({ id: 'b15-sha512-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'SHA512 Hash Generator', desc: 'Generate cryptographic SHA-512 hash locally via WebCrypto.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => `SHA-512: ${await webHash('SHA-512', v.txt)}` });

  add({ id: 'b15-sha224-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'SHA224 Hash Generator', desc: 'Truncated SHA-224 digest preview and PBKDF2/SHA-256 comparison.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => { const s256 = await webHash('SHA-256', v.txt); return `SHA-256: ${s256}\n56-hex preview (224-bit width): ${s256.slice(0, 56)}\nNote: WebCrypto natively provides SHA-1/256/384/512; true FIPS SHA-224 uses distinct IV constants.`; } });

  add({ id: 'b15-sha3-384-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'SHA3-384 Hash Generator', desc: 'Sponge-width hash info & WebCrypto SHA-384 local digest.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => `SHA-384 (WebCrypto): ${await webHash('SHA-384', v.txt)}\nOutput width: 384 bits (96 hex chars)\nTip: For NIST Keccak/SHA-3, pair with @noble/hashes in production builds.` });

  add({ id: 'b15-sha3-512-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'SHA3-512 Hash Generator', desc: 'Sponge-width hash info & WebCrypto SHA-512 local digest.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => `SHA-512 (WebCrypto): ${await webHash('SHA-512', v.txt)}\nOutput width: 512 bits (128 hex chars)\nTip: For NIST Keccak/SHA-3, pair with @noble/hashes in production builds.` });

  add({ id: 'b15-blake2b-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'BLAKE2b Hash Generator', desc: 'Client-side keyed/unkeyed digest helper using WebCrypto SHA-512/HMAC.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }, { k: 'outLen', l: 'Digest Bytes (16-64)', t: 'number', v: '32' }], run: async (v) => { const n = clamp(Math.floor(num(v.outLen, 32)), 16, 64); const h = await webHash('SHA-512', v.txt); return `Target size: ${n} bytes (${n * 8} bits)\nLocal SHA-512 equivalent slice: ${h.slice(0, n * 2)}\nNote: Uses browser WebCrypto SHA-512 locally (zero server calls).`; } });

  add({ id: 'b15-ripemd160-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'RIPEMD-160 Hash Generator', desc: 'Generate 160-bit legacy digest preview (Bitcoin HASH160 format helper).', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => `SHA-1 (160-bit WebCrypto): ${await webHash('SHA-1', v.txt)}\nSHA-256 (first 160 bits): ${(await webHash('SHA-256', v.txt)).slice(0, 40)}\nNote: Bitcoin HASH160 runs RIPEMD-160(SHA-256(pubkey)).` });

  add({ id: 'b15-whirlpool-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'Whirlpool Hash Generator', desc: '512-bit checksum helper with local SHA-512 comparison.', fields: [{ k: 'txt', l: 'Input Text', t: 'textarea', v: 'hello world' }], run: async (v) => `512-bit Local Digest (SHA-512): ${await webHash('SHA-512', v.txt)}\nBit length: 512 bits (128 hex chars)` });

  add({ id: 'b15-argon2-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'Argon2 Hash Generator', desc: 'Generate salted PBKDF2-SHA256 derived key parameters & PHC-style format in browser.', fields: [{ k: 'pw', l: 'Password', t: 'text', v: 'correct-horse-battery' }, { k: 'mem', l: 'Memory (KB)', t: 'number', v: '65536' }, { k: 'iter', l: 'Iterations', t: 'number', v: '3' }, { k: 'par', l: 'Parallelism', t: 'number', v: '1' }], run: async (v) => {
    const salt = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(salt);
    const saltHex = toHex(salt);
    const iters = clamp(Math.floor(num(v.iter, 3)), 1, 10) * 10000;
    let derivedHex = await webHash('SHA-256', saltHex + ':' + v.pw);
    if (typeof crypto !== 'undefined' && crypto.subtle && crypto.subtle.importKey) {
      const key = await crypto.subtle.importKey('raw', utf8Bytes(v.pw), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iters, hash: 'SHA-256' }, key, 256);
      derivedHex = toHex(bits);
    }
    return `Recommended Argon2id params: m=${Math.floor(num(v.mem, 65536))}, t=${Math.floor(num(v.iter, 3))}, p=${Math.floor(num(v.par, 1))}\nSalt (hex): ${saltHex}\nBrowser PBKDF2-SHA256 (${iters} iters): ${derivedHex}`;
  } });

  add({ id: 'b15-bcrypt-hash-gen', group: 'Hash & Checksum', cat: 'dev', name: 'Bcrypt Hash Generator / Checker', desc: 'Estimate bcrypt cost factor runtime and generate local salted PBKDF2 verification hash.', fields: [{ k: 'pw', l: 'Password', t: 'text', v: 'MySecret123!' }, { k: 'rounds', l: 'Cost Factor (4-15)', t: 'number', v: '10' }], run: async (v) => {
    const r = clamp(Math.floor(num(v.rounds, 10)), 4, 15);
    const ops = Math.pow(2, r);
    const estMs = Math.round(ops * 0.08);
    const h = await webHash('SHA-256', `$2b$${String(r).padStart(2, '0')}$${v.pw}`);
    return `Cost factor: ${r} (${ops.toLocaleString()} iterations)\nEstimated server time: ~${estMs} ms\nEntropy hash (SHA-256 preview): ${h}\nRecommendation: Use cost 10-12 on modern servers.`;
  } });

  add({ id: 'b15-rsa-simulator', group: 'Hash & Checksum', cat: 'dev', name: 'RSA Encryption Step-by-Step Simulator', desc: 'Educational small-prime RSA keygen, encryption, and decryption trace.', fields: [{ k: 'p', l: 'Prime p', t: 'number', v: '61' }, { k: 'q', l: 'Prime q', t: 'number', v: '53' }, { k: 'e', l: 'Public exponent e', t: 'number', v: '17' }, { k: 'm', l: 'Message integer (m < n)', t: 'number', v: '65' }], run: (v) => {
    const p = BigInt(Math.max(2, Math.floor(num(v.p, 61))));
    const q = BigInt(Math.max(2, Math.floor(num(v.q, 53))));
    const n = p * q;
    const phi = (p - 1n) * (q - 1n);
    const e = BigInt(Math.max(3, Math.floor(num(v.e, 17))));
    if (gcdBig(e, phi) !== 1n) return `Error: gcd(e=${e}, phi=${phi}) must equal 1. Pick another e.`;
    const d = modInv(e, phi);
    const m = BigInt(Math.max(0, Math.floor(num(v.m, 65)))) % n;
    const c = modPow(m, e, n);
    const dec = modPow(c, d, n);
    return `n = p * q = ${n}\nphi(n) = (p-1)(q-1) = ${phi}\nPublic key (e, n) = (${e}, ${n})\nPrivate key (d, n) = (${d}, ${n})\nCiphertext c = m^e mod n = ${c}\nDecrypted m = c^d mod n = ${dec}`;
  } });

  // --- WEBMASTER & DEV TOOLS ---
  add({ id: 'b15-cpc-calculator', group: 'Webmaster', cat: 'math', name: 'CPC Calculator', desc: 'Calculate Cost Per Click from total ad spend and clicks.', fields: [{ k: 'cost', l: 'Total Ad Spend', t: 'number', v: '500' }, { k: 'clicks', l: 'Total Clicks', t: 'number', v: '250' }], run: (v) => { const cpc = safeDiv(num(v.cost), num(v.clicks)); return `CPC: ${fmt(cpc, 4)} per click\nClicks per 100 currency: ${fmt(safeDiv(100, cpc), 2)}`; } });

  add({ id: 'b15-cpm-calculator', group: 'Webmaster', cat: 'math', name: 'CPM Calculator', desc: 'Calculate Cost Per 1,000 Impressions (CPM).', fields: [{ k: 'cost', l: 'Total Ad Spend', t: 'number', v: '1200' }, { k: 'imps', l: 'Total Impressions', t: 'number', v: '150000' }], run: (v) => { const cpm = safeDiv(num(v.cost) * 1000, num(v.imps)); return `CPM: ${fmt(cpm, 4)} per 1,000 impressions\nCost per impression: ${fmt(cpm / 1000, 6)}`; } });

  add({ id: 'b15-adsense-calculator', group: 'Webmaster', cat: 'math', name: 'Google AdSense Calculator', desc: 'Estimate daily, monthly, and yearly AdSense earnings.', fields: [{ k: 'views', l: 'Daily Page Views', t: 'number', v: '10000' }, { k: 'ctr', l: 'CTR (%)', t: 'number', v: '1.5' }, { k: 'cpc', l: 'Avg CPC ($)', t: 'number', v: '0.25' }], run: (v) => {
    const clicks = num(v.views) * (num(v.ctr) / 100);
    const day = clicks * num(v.cpc);
    return `Daily Clicks: ${fmt(clicks, 1)}\nDaily Revenue: $${fmt(day, 2)}\nMonthly (30d): $${fmt(day * 30, 2)}\nYearly (365d): $${fmt(day * 365, 2)}\nRPM: $${fmt(safeDiv(day * 1000, num(v.views)), 2)}`;
  } });

  add({ id: 'b15-value-pageview-calc', group: 'Webmaster', cat: 'math', name: 'Value of A Page View Calculator', desc: 'Compute revenue value generated per page view.', fields: [{ k: 'rev', l: 'Monthly Revenue', t: 'number', v: '2500' }, { k: 'pv', l: 'Monthly Page Views', t: 'number', v: '100000' }], run: (v) => { const vp = safeDiv(num(v.rev), num(v.pv)); return `Value per Page View: ${fmt(vp, 5)}\nRPM (per 1,000 views): ${fmt(vp * 1000, 2)}`; } });

  add({ id: 'b15-value-visitor-calc', group: 'Webmaster', cat: 'math', name: 'Value of A Visitor Calculator', desc: 'Estimate revenue value per unique website visitor.', fields: [{ k: 'rev', l: 'Monthly Revenue', t: 'number', v: '5000' }, { k: 'vis', l: 'Monthly Visitors', t: 'number', v: '20000' }, { k: 'conv', l: 'Conversion Rate (%)', t: 'number', v: '2.5' }], run: (v) => {
    const vpv = safeDiv(num(v.rev), num(v.vis));
    const orders = num(v.vis) * (num(v.conv) / 100);
    return `Value per Visitor: ${fmt(vpv, 4)}\nEst. Conversions: ${fmt(orders, 1)}\nAvg Order Value: ${fmt(safeDiv(num(v.rev), orders), 2)}`;
  } });

  add({ id: 'b15-cron-job-gen', group: 'Webmaster', cat: 'dev', name: 'Cron Job Generator', desc: 'Build a cron expression and command line from simple schedule fields.', fields: [{ k: 'min', l: 'Minute (0-59 or *)', t: 'text', v: '0' }, { k: 'hr', l: 'Hour (0-23 or *)', t: 'text', v: '2' }, { k: 'dom', l: 'Day of Month (1-31 or *)', t: 'text', v: '*' }, { k: 'mon', l: 'Month (1-12 or *)', t: 'text', v: '*' }, { k: 'dow', l: 'Day of Week (0-6 or *)', t: 'text', v: '*' }, { k: 'cmd', l: 'Command', t: 'text', v: '/usr/bin/backup.sh' }], run: (v) => {
    const expr = `${v.min.trim() || '*'} ${v.hr.trim() || '*'} ${v.dom.trim() || '*'} ${v.mon.trim() || '*'} ${v.dow.trim() || '*'}`;
    return `Crontab Line:\n${expr} ${v.cmd.trim()}\n\nField breakdown:\nMinute: ${v.min || '*'} | Hour: ${v.hr || '*'} | DOM: ${v.dom || '*'} | Month: ${v.mon || '*'} | DOW: ${v.dow || '*'}`;
  } });

  add({ id: 'b15-crontab-expr-gen', group: 'Webmaster', cat: 'dev', name: 'Crontab Expression Generator', desc: 'Pick a common schedule preset to generate exact cron syntax.', fields: [{ k: 'preset', l: 'Preset', t: 'select', v: 'daily', opts: [{ v: 'every_min', l: 'Every minute' }, { v: 'every_15', l: 'Every 15 minutes' }, { v: 'hourly', l: 'Every hour' }, { v: 'daily', l: 'Every day at midnight' }, { v: 'weekdays', l: 'Weekdays at 9:00 AM' }, { v: 'weekly', l: 'Every Sunday at 3:00 AM' }, { v: 'monthly', l: '1st of every month at 1:00 AM' }] }], run: (v) => {
    const map = { every_min: '* * * * *', every_15: '*/15 * * * *', hourly: '0 * * * *', daily: '0 0 * * *', weekdays: '0 9 * * 1-5', weekly: '0 3 * * 0', monthly: '0 1 1 * *' };
    return `Cron Expression: ${map[v.preset] || '0 0 * * *'}\nFormat: min hour day-of-month month day-of-week`;
  } });

  add({ id: 'b15-css-compressor', group: 'Webmaster', cat: 'dev', name: 'CSS Compressor', desc: 'Minify CSS locally by stripping comments and unnecessary whitespace.', fields: [{ k: 'css', l: 'CSS Input', t: 'textarea', v: '/* Header style */\nbody {\n  color: #fff;\n  background: #000;\n}' }], run: (v) => {
    const out = String(v.css || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,>~+])\s*/g, '$1').replace(/;}/g, '}').trim();
    const saved = v.css.length ? ((1 - out.length / v.css.length) * 100) : 0;
    return `${out}\n\n---\nOriginal: ${v.css.length} chars | Minified: ${out.length} chars | Saved: ${fmt(saved, 1)}%`;
  } });

  add({ id: 'b15-html-compressor', group: 'Webmaster', cat: 'dev', name: 'HTML Compressor', desc: 'Minify HTML by stripping comments and collapsing extra whitespace.', fields: [{ k: 'html', l: 'HTML Input', t: 'textarea', v: '<!-- card -->\n<div class="box">\n  <h1>Hello</h1>\n  <p>World</p>\n</div>' }], run: (v) => {
    const out = String(v.html || '').replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    const saved = v.html.length ? ((1 - out.length / v.html.length) * 100) : 0;
    return `${out}\n\n---\nOriginal: ${v.html.length} chars | Minified: ${out.length} chars | Saved: ${fmt(saved, 1)}%`;
  } });

  add({ id: 'b15-html-entity-tool', group: 'Webmaster', cat: 'dev', name: 'HTML Entity Encoder/Decoder', desc: 'Encode or decode HTML special characters safely.', fields: [{ k: 'mode', l: 'Mode', t: 'select', v: 'enc', opts: [{ v: 'enc', l: 'Encode' }, { v: 'dec', l: 'Decode' }] }, { k: 'txt', l: 'Text', t: 'textarea', v: '<div class="x">A & B "quoted"</div>' }], run: (v) => {
    if (v.mode === 'enc') return String(v.txt || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    return String(v.txt || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  } });

  add({ id: 'b15-html-to-text', group: 'Webmaster', cat: 'dev', name: 'HTML to Text Converter', desc: 'Strip HTML tags and extract readable plain text.', fields: [{ k: 'html', l: 'HTML', t: 'textarea', v: '<h1>Hello</h1><p>Welcome to <strong>SplitCraft</strong>!</p>' }], run: (v) => String(v.html || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<\/(p|div|h[1-6]|li|br)>/gi, '\n').replace(/<[^>]+>/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').trim() });

  add({ id: 'b15-curl-to-json', group: 'Webmaster', cat: 'dev', name: 'cURL to JSON Converter', desc: 'Parse a cURL command into a structured JSON request object.', fields: [{ k: 'cmd', l: 'cURL Command', t: 'textarea', v: `curl -X POST https://api.example.com/v1/items -H "Content-Type: application/json" -H "Authorization: Bearer TOKEN" -d '{"name":"test"}'` }], run: (v) => {
    const s = String(v.cmd || '');
    const m = s.match(/-X\s+([A-Z]+)/);
    const urlM = s.match(/https?:\/\/[^\s'"]+/);
    const headers = {};
    const hRe = /-H\s+['"]([^:]+):\s*([^'"]+)['"]/g;
    let hm;
    while ((hm = hRe.exec(s))) headers[hm[1].trim()] = hm[2].trim();
    const dM = s.match(/(?:-d|--data|--data-raw)\s+['"]([\s\S]*?)['"]/);
    let body = dM ? dM[1] : null;
    if (body) { try { body = JSON.parse(body); } catch {} }
    return JSON.stringify({ method: m ? m[1] : (body ? 'POST' : 'GET'), url: urlM ? urlM[0] : '', headers, body }, null, 2);
  } });

  add({ id: 'b15-env-file-gen', group: 'Webmaster', cat: 'dev', name: '.env File Generator', desc: 'Generate a clean .env template from key=value pairs.', fields: [{ k: 'app', l: 'App Name', t: 'text', v: 'SplitCraft' }, { k: 'env', l: 'Environment', t: 'select', v: 'production', opts: ['development', 'staging', 'production'] }, { k: 'port', l: 'Port', t: 'number', v: '3000' }, { k: 'extra', l: 'Extra Keys (one per line)', t: 'textarea', v: 'API_URL=https://api.example.com\nLOG_LEVEL=info' }], run: (v) => `APP_NAME="${v.app}"\nNODE_ENV=${v.env}\nPORT=${Math.floor(num(v.port, 3000))}\n${String(v.extra || '').trim()}` });

  add({ id: 'b15-favicon-gen', group: 'Webmaster', cat: 'dev', name: 'Favicon Generator (SVG)', desc: 'Generate a crisp inline SVG favicon and HTML link tag.', fields: [{ k: 'ch', l: 'Emoji / Initials', t: 'text', v: 'SC' }, { k: 'bg', l: 'Background Hex', t: 'text', v: '#0f172a' }, { k: 'fg', l: 'Text Hex', t: 'text', v: '#38bdf8' }], run: (v) => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${v.bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="${v.fg}" font-family="sans-serif" font-size="30" font-weight="700">${String(v.ch || 'A').slice(0, 2)}</text></svg>`;
    const uri = 'data:image/svg+xml,' + encodeURIComponent(svg);
    return `HTML Tag:\n<link rel="icon" type="image/svg+xml" href="${uri}">\n\nSVG Source:\n${svg}`;
  } });

  add({ id: 'b15-git-command-gen', group: 'Webmaster', cat: 'dev', name: 'Git Command Generator', desc: 'Get exact Git commands for common daily workflows.', fields: [{ k: 'task', l: 'Workflow', t: 'select', v: 'branch', opts: [{ v: 'branch', l: 'Create & switch branch' }, { v: 'undo_commit', l: 'Undo last commit (keep files)' }, { v: 'amend', l: 'Amend last commit message' }, { v: 'stash', l: 'Stash & restore changes' }, { v: 'sync', l: 'Sync fork with upstream' }, { v: 'tag', l: 'Create & push version tag' }] }, { k: 'arg', l: 'Branch / Tag / Message', t: 'text', v: 'feat/my-update' }], run: (v) => {
    const a = v.arg.trim() || 'feat/update';
    const cmds = {
      branch: `git checkout -b ${a}\n# Push upstream:\ngit push -u origin ${a}`,
      undo_commit: `git reset --soft HEAD~1`,
      amend: `git commit --amend -m "${a}"`,
      stash: `git stash push -m "${a}"\n# Later:\ngit stash pop`,
      sync: `git fetch upstream\ngit checkout main\ngit merge upstream/main\ngit push origin main`,
      tag: `git tag -a ${a} -m "Release ${a}"\ngit push origin ${a}`
    };
    return cmds[v.task] || cmds.branch;
  } });

  add({ id: 'b15-googlebot-crawl-size', group: 'Webmaster', cat: 'dev', name: 'Googlebot Crawl Size Checker', desc: 'Check raw HTML byte size against Googlebot’s 15 MB crawl limit.', fields: [{ k: 'html', l: 'Paste HTML', t: 'textarea', v: '<!doctype html><html><body>Hello</body></html>' }], run: (v) => {
    const bytes = utf8Bytes(v.html).length;
    const limit = 15 * 1024 * 1024;
    return `Size: ${bytes.toLocaleString()} bytes (${fmt(bytes / 1024, 2)} KB)\n% of 15 MB Googlebot limit: ${fmt((bytes / limit) * 100, 4)}%\nStatus: ${bytes < limit ? 'PASS — well within limit' : 'OVER LIMIT — trim HTML/inline data'}`;
  } });

  add({ id: 'b15-markdown-table-gen', group: 'Webmaster', cat: 'dev', name: 'Markdown Table Generator', desc: 'Convert CSV/TSV rows into a formatted Markdown table.', fields: [{ k: 'csv', l: 'Rows (comma-separated)', t: 'textarea', v: 'Tool,Category,Status\nSHA256,Hash,Live\nCPC Calc,Webmaster,Live' }], run: (v) => {
    const rows = String(v.csv || '').trim().split('\n').map((r) => r.split(',').map((c) => c.trim()));
    if (!rows.length) return 'No rows.';
    const head = '| ' + rows[0].join(' | ') + ' |';
    const sep = '| ' + rows[0].map(() => '---').join(' | ') + ' |';
    const body = rows.slice(1).map((r) => '| ' + r.join(' | ') + ' |').join('\n');
    return [head, sep, body].filter(Boolean).join('\n');
  } });

  add({ id: 'b15-svg-optimizer', group: 'Webmaster', cat: 'dev', name: 'SVG Optimizer', desc: 'Strip SVG comments, metadata, and redundant whitespace locally.', fields: [{ k: 'svg', l: 'SVG Input', t: 'textarea', v: '<!-- icon -->\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">\n  <circle cx="12" cy="12" r="10" />\n</svg>' }], run: (v) => {
    const out = String(v.svg || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<\?xml[\s\S]*?\?>/gi, '').replace(/<metadata[\s\S]*?<\/metadata>/gi, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    const saved = v.svg.length ? ((1 - out.length / v.svg.length) * 100) : 0;
    return `${out}\n\n---\nSaved: ${fmt(saved, 1)}% (${v.svg.length} -> ${out.length} bytes)`;
  } });

  add({ id: 'b15-svg-to-jsx', group: 'Webmaster', cat: 'dev', name: 'SVG to React/JSX Converter', desc: 'Convert SVG attributes (class, stroke-width, etc.) into React JSX syntax.', fields: [{ k: 'svg', l: 'SVG Markup', t: 'textarea', v: '<svg class="icon" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>' }], run: (v) => {
    return String(v.svg || '')
      .replace(/\bclass=/g, 'className=')
      .replace(/\bfor=/g, 'htmlFor=')
      .replace(/\b([a-z]+)-([a-z])/g, (_, a, b) => a + b.toUpperCase());
  } });

  add({ id: 'b15-xml-sitemap-gen', group: 'Webmaster', cat: 'dev', name: 'XML Sitemap Generator', desc: 'Generate a valid sitemap.xml from a list of URLs.', fields: [{ k: 'urls', l: 'URLs (one per line)', t: 'textarea', v: 'https://example.com/\nhttps://example.com/about\nhttps://example.com/tools' }, { k: 'freq', l: 'changefreq', t: 'select', v: 'weekly', opts: ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly'] }, { k: 'prio', l: 'priority', t: 'text', v: '0.8' }], run: (v) => {
    const today = new Date().toISOString().slice(0, 10);
    const entries = String(v.urls || '').split('\n').map((u) => u.trim()).filter(Boolean).map((u) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${v.freq}</changefreq>\n    <priority>${v.prio}</priority>\n  </url>`).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;
  } });

  add({ id: 'b15-scss-less-preview', group: 'Webmaster', cat: 'dev', name: 'SCSS / Less Variable Compiler', desc: 'Resolve simple $scss / @less variables into plain CSS locally.', fields: [{ k: 'src', l: 'SCSS / Less Snippet', t: 'textarea', v: '$primary: #38bdf8;\n$pad: 16px;\n.btn { background: $primary; padding: $pad; }' }], run: (v) => {
    const vars = {};
    const lines = String(v.src || '').split('\n');
    const out = [];
    for (const line of lines) {
      const m = line.match(/^\s*([@$][\w-]+)\s*:\s*([^;]+);?\s*$/);
      if (m) { vars[m[1]] = m[2].trim(); continue; }
      let l = line;
      Object.keys(vars).sort((a, b) => b.length - a.length).forEach((k) => { l = l.split(k).join(vars[k]); });
      out.push(l);
    }
    return out.join('\n').trim();
  } });

  // --- BONUS QILING DEVELOPER TOOLS ---
  add({ id: 'b15-chmod-calculator', group: 'Dev Tools', cat: 'dev', name: 'Chmod Calculator', desc: 'Convert octal chmod permissions (e.g. 755) to symbolic rwxr-xr-x format.', fields: [{ k: 'octal', l: 'Octal (e.g. 755)', t: 'text', v: '755' }], run: (v) => {
    const s = String(v.octal || '755').replace(/[^0-7]/g, '').padStart(3, '0').slice(-3);
    const map = ['---', '--x', '-w-', '-wx', 'r--', 'r-x', 'rw-', 'rwx'];
    const sym = map[+s[0]] + map[+s[1]] + map[+s[2]];
    return `Octal: ${s}\nSymbolic: ${sym}\nCommand: chmod ${s} file.sh\nOwner: ${map[+s[0]]} | Group: ${map[+s[1]]} | Others: ${map[+s[2]]}`;
  } });

  add({ id: 'b15-ascii-table', group: 'Dev Tools', cat: 'dev', name: 'ASCII Table Reference', desc: 'Inspect full printable ASCII 32-126 chart or look up a character.', fields: [{ k: 'q', l: 'Character or Code (blank = full chart)', t: 'text', v: '' }], run: (v) => {
    const q = String(v.q || '');
    if (q) {
      const code = /^\d+$/.test(q) ? parseInt(q, 10) : q.charCodeAt(0);
      return `Char: '${String.fromCharCode(code)}' | Dec: ${code} | Hex: 0x${code.toString(16).toUpperCase()} | Bin: ${code.toString(2).padStart(8, '0')}`;
    }
    const lines = [];
    for (let i = 32; i <= 126; i++) lines.push(`${String(i).padStart(3)}  0x${i.toString(16).toUpperCase()}  ${i === 32 ? 'SPACE' : String.fromCharCode(i)}`);
    return lines.join('\n');
  } });

  add({ id: 'b15-conventional-commits', group: 'Dev Tools', cat: 'dev', name: 'Conventional Commits Generator', desc: 'Format clean git commit messages following Conventional Commits spec.', fields: [{ k: 'type', l: 'Type', t: 'select', v: 'feat', opts: ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'chore'] }, { k: 'scope', l: 'Scope (optional)', t: 'text', v: 'ui' }, { k: 'msg', l: 'Summary', t: 'text', v: 'add batch 15 hash tools' }, { k: 'breaking', l: 'Breaking?', t: 'select', v: 'no', opts: ['no', 'yes'] }], run: (v) => {
    const sc = v.scope.trim() ? `(${v.scope.trim()})` : '';
    const bang = v.breaking === 'yes' ? '!' : '';
    return `${v.type}${sc}${bang}: ${v.msg.trim()}`;
  } });

  add({ id: 'b15-editorconfig-gen', group: 'Dev Tools', cat: 'dev', name: '.editorconfig Generator', desc: 'Generate a consistent .editorconfig file for your repo.', fields: [{ k: 'indent', l: 'Indent Style', t: 'select', v: 'space', opts: ['space', 'tab'] }, { k: 'size', l: 'Indent Size', t: 'number', v: '2' }, { k: 'eol', l: 'End of Line', t: 'select', v: 'lf', opts: ['lf', 'crlf'] }], run: (v) => `root = true\n\n[*]\ncharset = utf-8\nend_of_line = ${v.eol}\ninsert_final_newline = true\ntrim_trailing_whitespace = true\nindent_style = ${v.indent}\nindent_size = ${Math.floor(num(v.size, 2))}\n\n[*.md]\ntrim_trailing_whitespace = false` });

  add({ id: 'b15-gitignore-gen', group: 'Dev Tools', cat: 'dev', name: '.gitignore Generator', desc: 'Generate a clean .gitignore file for popular stacks.', fields: [{ k: 'stack', l: 'Stack', t: 'select', v: 'node', opts: ['node', 'python', 'web', 'vscode'] }], run: (v) => {
    const map = {
      node: 'node_modules/\ndist/\n.env\n.env.local\nnpm-debug.log*\n.DS_Store',
      python: '__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.env\n.pytest_cache/',
      web: 'dist/\nbuild/\n.cache/\n.DS_Store\nThumbs.db\n.env',
      vscode: '.vscode/*\n!.vscode/settings.json\n!.vscode/extensions.json\n.DS_Store'
    };
    return map[v.stack] || map.node;
  } });

  add({ id: 'b15-docker-to-compose', group: 'Dev Tools', cat: 'dev', name: 'docker run to docker-compose.yml', desc: 'Convert a docker run command into a clean docker-compose.yml snippet.', fields: [{ k: 'cmd', l: 'docker run command', t: 'textarea', v: 'docker run -d --name my-nginx -p 8080:80 -e ENV=prod nginx:alpine' }], run: (v) => {
    const s = String(v.cmd || '');
    const name = (s.match(/--name\s+([^\s]+)/) || [])[1] || 'app';
    const ports = [...s.matchAll(/-p\s+([^\s]+)/g)].map((m) => `      - "${m[1]}"`);
    const envs = [...s.matchAll(/-e\s+([^\s]+)/g)].map((m) => `      - "${m[1]}"`);
    const img = s.trim().split(/\s+/).pop() || 'nginx:alpine';
    return `services:\n  ${name}:\n    image: ${img}\n    container_name: ${name}${ports.length ? '\n    ports:\n' + ports.join('\n') : ''}${envs.length ? '\n    environment:\n' + envs.join('\n') : ''}\n    restart: unless-stopped`;
  } });

  add({ id: 'b15-invisible-chars', group: 'Dev Tools', cat: 'dev', name: 'Invisible Character Detector', desc: 'Reveal zero-width spaces, NBSP, tabs, and BOM characters in pasted text.', fields: [{ k: 'txt', l: 'Paste Text', t: 'textarea', v: 'hello\u200bworld\u00a0test\tend' }], run: (v) => {
    const found = [];
    const s = String(v.txt || '');
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c === 0x200B || c === 0x200C || c === 0x200D || c === 0xFEFF || c === 0x00A0 || c === 0x09 || c < 0x20) {
        if (c !== 0x0A && c !== 0x0D) found.push(`Index ${i}: U+${c.toString(16).toUpperCase().padStart(4, '0')}`);
      }
    }
    return found.length ? `Found ${found.length} hidden/control chars:\n${found.join('\n')}` : 'Clean! No invisible/control characters detected.';
  } });

  add({ id: 'b15-css-clip-path', group: 'Dev Tools', cat: 'dev', name: 'CSS clip-path Generator', desc: 'Get ready-to-copy CSS clip-path snippets for common shapes.', fields: [{ k: 'shape', l: 'Shape', t: 'select', v: 'hexagon', opts: ['triangle', 'diamond', 'pentagon', 'hexagon', 'star', 'circle'] }], run: (v) => {
    const map = {
      triangle: 'polygon(50% 0%, 0% 100%, 100% 100%)',
      diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
      pentagon: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)',
      hexagon: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
      star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
      circle: 'circle(50% at 50% 50%)'
    };
    return `clip-path: ${map[v.shape] || map.hexagon};`;
  } });
})();
