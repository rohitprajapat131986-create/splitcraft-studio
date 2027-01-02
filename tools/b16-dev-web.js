(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, itemsList, linesList } = window.B16_HELPERS;
  const add = window.B16_ADD;
  const G = 'Dev & Web';

  const pad = (s, n, ch = '0') => String(s).padStart(n, ch);
  const clamp255 = (x) => clamp(Math.round(x), 0, 255);
  const hex2 = (x) => pad(clamp255(x).toString(16).toUpperCase(), 2);

  const hexToRgb = (h) => {
    const c = String(h || '').trim().replace(/^#/, '');
    if (c.length === 3) return [parseInt(c[0]+c[0],16), parseInt(c[1]+c[1],16), parseInt(c[2]+c[2],16)];
    if (c.length === 6) return [parseInt(c.slice(0,2),16), parseInt(c.slice(2,4),16), parseInt(c.slice(4,6),16)];
    return [59, 130, 246];
  };
  const rgbToHsl = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0, s = 0, l = (mx + mn) / 2;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (mx === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
  };
  const rgbToHsv = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0, s = mx === 0 ? 0 : d / mx, v = mx;
    if (d !== 0) {
      if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (mx === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return [Math.round(h * 360), Math.round(s * 100), Math.round(v * 100)];
  };
  const rgbToCmyk = (r, g, b) => {
    const rp = r / 255, gp = g / 255, bp = b / 255;
    const k = 1 - Math.max(rp, gp, bp);
    if (k >= 1) return [0, 0, 0, 100];
    return [
      Math.round(((1 - rp - k) / (1 - k)) * 100),
      Math.round(((1 - gp - k) / (1 - k)) * 100),
      Math.round(((1 - bp - k) / (1 - k)) * 100),
      Math.round(k * 100)
    ];
  };
  const ipToInt = (ip) => {
    const parts = String(ip || '').trim().split('.').map(Number);
    if (parts.length !== 4 || parts.some((x) => !Number.isInteger(x) || x < 0 || x > 255)) return null;
    return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
  };
  const intToIp = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  const fnv1a32 = (str) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  const murmur3_32 = (str, seed = 0) => {
    let h = seed >>> 0, k = 0;
    for (let i = 0; i < str.length; i++) {
      k = str.charCodeAt(i);
      k = Math.imul(k, 0xcc9e2d51);
      k = (k << 15) | (k >>> 17);
      k = Math.imul(k, 0x1b873593);
      h ^= k;
      h = (h << 13) | (h >>> 19);
      h = (Math.imul(h, 5) + 0xe6546b64) >>> 0;
    }
    h ^= str.length;
    h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return (h >>> 0).toString(16).padStart(8, '0');
  };
  const crc32 = (str) => {
    let c = 0xffffffff;
    for (let i = 0; i < str.length; i++) {
      c ^= str.charCodeAt(i);
      for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
  };
  const djb2 = (str) => {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
    return h.toString(16).padStart(8, '0');
  };
  const b64Enc = (s) => {
    const bytes = encodeURIComponent(s).replace(/%([0-9A-F]{2})/g, (_, p) => String.fromCharCode(parseInt(p, 16)));
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let out = '', i = 0;
    while (i < bytes.length) {
      const a = bytes.charCodeAt(i++), b = i < bytes.length ? bytes.charCodeAt(i++) : NaN, c = i < bytes.length ? bytes.charCodeAt(i++) : NaN;
      const n = (a << 16) | ((isNaN(b) ? 0 : b) << 8) | (isNaN(c) ? 0 : c);
      out += chars[(n >> 18) & 63] + chars[(n >> 12) & 63] + (isNaN(b) ? '=' : chars[(n >> 6) & 63]) + (isNaN(c) ? '=' : chars[n & 63]);
    }
    return out;
  };
  const b64Dec = (input) => {
    const s = String(input || '').replace(/[^A-Za-z0-9+/=]/g, '');
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let bytes = '', i = 0;
    while (i < s.length) {
      const a = chars.indexOf(s[i++]), b = chars.indexOf(s[i++]);
      const c = s[i] === '=' ? -1 : chars.indexOf(s[i]); i++;
      const d = s[i] === '=' ? -1 : chars.indexOf(s[i]); i++;
      if (a < 0 || b < 0) break;
      bytes += String.fromCharCode((a << 2) | (b >> 4));
      if (c >= 0) bytes += String.fromCharCode(((b & 15) << 4) | (c >> 2));
      if (d >= 0) bytes += String.fromCharCode(((c & 3) << 6) | d);
    }
    try { return decodeURIComponent(bytes.split('').map((ch) => '%' + ch.charCodeAt(0).toString(16).padStart(2,'0')).join('')); }
    catch { return bytes; }
  };

  // 1-10: Number bases & bitwise
  add({
    id: 'b16-binary-arithmetic', group: G, cat: 'dev', name: 'Binary Arithmetic Calculator',
    desc: 'Add, subtract, multiply, or divide two binary numbers with decimal and hex output.',
    fields: [
      { k: 'a', l: 'Binary A', t: 'text', v: '101101' },
      { k: 'b', l: 'Binary B', t: 'text', v: '1011' },
      { k: 'op', l: 'Operation', t: 'select', v: 'add', opts: ['add','sub','mul','div'] }
    ],
    run: (v) => {
      const a = parseInt(String(v.a).replace(/[^01]/g,'') || '0', 2);
      const b = parseInt(String(v.b).replace(/[^01]/g,'') || '0', 2);
      let r = 0;
      if (v.op === 'add') r = a + b;
      else if (v.op === 'sub') r = a - b;
      else if (v.op === 'mul') r = a * b;
      else r = b === 0 ? 0 : Math.floor(a / b);
      return `A (dec): ${a}\nB (dec): ${b}\nResult (bin): ${(r < 0 ? '-' : '') + Math.abs(r).toString(2)}\nResult (dec): ${r}\nResult (hex): ${(r < 0 ? '-' : '') + '0x' + Math.abs(r).toString(16).toUpperCase()}`;
    }
  });

  add({
    id: 'b16-binary-to-gray', group: G, cat: 'dev', name: 'Binary to Gray Code Converter',
    desc: 'Convert binary values to reflected Gray code and back with step details.',
    fields: [
      { k: 'val', l: 'Input Bits', t: 'text', v: '10110' },
      { k: 'dir', l: 'Direction', t: 'select', v: 'b2g', opts: [{v:'b2g',l:'Binary to Gray'},{v:'g2b',l:'Gray to Binary'}] }
    ],
    run: (v) => {
      const s = String(v.val).replace(/[^01]/g, '') || '0';
      if (v.dir === 'b2g') {
        let g = s[0];
        for (let i = 1; i < s.length; i++) g += String(Number(s[i-1]) ^ Number(s[i]));
        return `Binary: ${s}\nGray Code: ${g}\nDecimal: ${parseInt(s, 2)}`;
      }
      let b = s[0];
      for (let i = 1; i < s.length; i++) b += String(Number(b[i-1]) ^ Number(s[i]));
      return `Gray Code: ${s}\nBinary: ${b}\nDecimal: ${parseInt(b, 2)}`;
    }
  });

  add({
    id: 'b16-hex-arithmetic', group: G, cat: 'dev', name: 'Hexadecimal Arithmetic Calculator',
    desc: 'Compute +, -, *, / on hexadecimal integers with binary and decimal views.',
    fields: [
      { k: 'a', l: 'Hex A', t: 'text', v: '1A3F' },
      { k: 'b', l: 'Hex B', t: 'text', v: '2B0' },
      { k: 'op', l: 'Operation', t: 'select', v: 'add', opts: ['add','sub','mul','div'] }
    ],
    run: (v) => {
      const a = parseInt(String(v.a).replace(/^0x/i,'').replace(/[^0-9a-f]/gi,'') || '0', 16);
      const b = parseInt(String(v.b).replace(/^0x/i,'').replace(/[^0-9a-f]/gi,'') || '0', 16);
      const r = v.op === 'add' ? a+b : v.op === 'sub' ? a-b : v.op === 'mul' ? a*b : (b ? Math.floor(a/b) : 0);
      return `Hex: ${(r<0?'-':'')}0x${Math.abs(r).toString(16).toUpperCase()}\nDec: ${r}\nBin: ${(r<0?'-':'')}${Math.abs(r).toString(2)}\nOct: ${(r<0?'-':'')}${Math.abs(r).toString(8)}`;
    }
  });

  add({
    id: 'b16-octal-converter', group: G, cat: 'dev', name: 'Octal Multi-Base Converter',
    desc: 'Convert octal numbers to binary, decimal, and hexadecimal instantly.',
    fields: [{ k: 'oct', l: 'Octal Number', t: 'text', v: '755' }],
    run: (v) => {
      const clean = String(v.oct).replace(/[^0-7]/g, '') || '0';
      const d = parseInt(clean, 8);
      return `Octal: ${clean}\nDecimal: ${d}\nBinary: ${d.toString(2)}\nHex: 0x${d.toString(16).toUpperCase()}`;
    }
  });

  add({
    id: 'b16-base-any', group: G, cat: 'dev', name: 'Any-Base Converter (Base 2 to 36)',
    desc: 'Convert integers between any radix from base 2 up to base 36.',
    fields: [
      { k: 'val', l: 'Value', t: 'text', v: '255' },
      { k: 'from', l: 'From Base (2-36)', t: 'number', v: 10 },
      { k: 'to', l: 'To Base (2-36)', t: 'number', v: 16 }
    ],
    run: (v) => {
      const f = clamp(Math.round(num(v.from, 10)), 2, 36);
      const t = clamp(Math.round(num(v.to, 16)), 2, 36);
      const n = parseInt(String(v.val).trim(), f);
      if (!Number.isFinite(n)) return 'Invalid input for source base ' + f;
      return `Base ${f}: ${String(v.val).trim()}\nBase 10: ${n}\nBase ${t}: ${n.toString(t).toUpperCase()}`;
    }
  });

  add({
    id: 'b16-bitwise-calc', group: G, cat: 'dev', name: 'Bitwise Logic & Shift Calculator',
    desc: 'Run AND, OR, XOR, NOT, left shift, and right shift on 32-bit integers.',
    fields: [
      { k: 'a', l: 'Integer A', t: 'number', v: 42 },
      { k: 'b', l: 'Integer B / Shift', t: 'number', v: 15 }
    ],
    run: (v) => {
      const a = num(v.a) | 0, b = num(v.b) | 0;
      return [
        `A      = ${a} (${(a>>>0).toString(2).padStart(8,'0')})`,
        `B      = ${b} (${(b>>>0).toString(2).padStart(8,'0')})`,
        `A & B  = ${a & b} (${((a&b)>>>0).toString(2).padStart(8,'0')})`,
        `A | B  = ${a | b} (${((a|b)>>>0).toString(2).padStart(8,'0')})`,
        `A ^ B  = ${a ^ b} (${((a^b)>>>0).toString(2).padStart(8,'0')})`,
        `~A     = ${~a} (0x${((~a)>>>0).toString(16).toUpperCase()})`,
        `A << B = ${a << (b & 31)}`,
        `A >> B = ${a >> (b & 31)}`
      ].join('\n');
    }
  });

  add({
    id: 'b16-twos-complement', group: G, cat: 'dev', name: "Two's Complement Converter",
    desc: 'Encode signed decimal integers into 8, 16, or 32-bit two’s complement binary and hex.',
    fields: [
      { k: 'val', l: 'Signed Integer', t: 'number', v: -42 },
      { k: 'bits', l: 'Bit Width', t: 'select', v: '8', opts: ['8','16','32'] }
    ],
    run: (v) => {
      const bits = parseInt(v.bits, 10) || 8;
      const n = Math.trunc(num(v.val));
      const mask = bits === 32 ? 0xffffffff : ((1 << bits) - 1);
      const u = (n & mask) >>> 0;
      return `Signed Decimal: ${n}\nUnsigned (${bits}-bit): ${u}\nBinary: ${u.toString(2).padStart(bits, '0')}\nHex: 0x${u.toString(16).toUpperCase().padStart(bits/4, '0')}`;
    }
  });

  add({
    id: 'b16-endian-swap', group: G, cat: 'dev', name: 'Endianness Byte Swapper',
    desc: 'Convert hex values between Big-Endian and Little-Endian byte ordering.',
    fields: [{ k: 'hex', l: 'Hex Bytes (e.g. 12345678)', t: 'text', v: '12345678' }],
    run: (v) => {
      let c = String(v.hex).replace(/^0x/i,'').replace(/[^0-9a-f]/gi,'').toUpperCase();
      if (c.length % 2 === 1) c = '0' + c;
      const bytes = c.match(/.{2}/g) || ['00'];
      const rev = [...bytes].reverse();
      return `Input Bytes: ${bytes.join(' ')}\nSwapped Bytes: ${rev.join(' ')}\nCompact: 0x${rev.join('')}\nUnsigned Int: ${parseInt(rev.join(''), 16)}`;
    }
  });

  add({
    id: 'b16-ieee754-float', group: G, cat: 'dev', name: 'IEEE 754 Float32 Inspector',
    desc: 'Break a decimal number into its 32-bit sign, exponent, and mantissa bits.',
    fields: [{ k: 'val', l: 'Decimal Number', t: 'number', v: -13.625 }],
    run: (v) => {
      const buf = new ArrayBuffer(4);
      const dv = new DataView(buf);
      dv.setFloat32(0, num(v.val), false);
      const u = dv.getUint32(0, false);
      const bin = u.toString(2).padStart(32, '0');
      const exp = parseInt(bin.slice(1, 9), 2);
      return `Value: ${dv.getFloat32(0, false)}\nHex: 0x${u.toString(16).toUpperCase().padStart(8,'0')}\nSign: ${bin[0]}\nExponent: ${bin.slice(1,9)} (raw ${exp}, unbiased ${exp - 127})\nMantissa: ${bin.slice(9)}`;
    }
  });

  add({
    id: 'b16-chmod-calc', group: G, cat: 'dev', name: 'Linux Chmod Permission Calculator',
    desc: 'Convert octal chmod permissions (like 755) into symbolic rwx notation and command.',
    fields: [{ k: 'mode', l: 'Octal Mode (e.g. 755)', t: 'text', v: '755' }],
    run: (v) => {
      const m = String(v.mode).replace(/[^0-7]/g,'').padStart(3,'0').slice(-3);
      const sym = (d) => ((d&4)?'r':'-')+((d&2)?'w':'-')+((d&1)?'x':'-');
      const [o,g,w] = m.split('').map(Number);
      return `Octal: ${m}\nSymbolic: ${sym(o)}${sym(g)}${sym(w)}\nOwner: ${sym(o)} (${o})\nGroup: ${sym(g)} (${g})\nOthers: ${sym(w)} (${w})\nCommand: chmod ${m} filename`;
    }
  });

  // 11-20: Networking & IP
  add({
    id: 'b16-ip-subnet-calc', group: G, cat: 'dev', name: 'IPv4 Subnet & CIDR Calculator',
    desc: 'Calculate network address, broadcast, subnet mask, wildcard, and usable host range.',
    fields: [{ k: 'cidr', l: 'IPv4 / CIDR', t: 'text', v: '192.168.1.45/24' }],
    run: (v) => {
      const [ipStr, prefStr] = String(v.cidr).trim().split('/');
      const ip = ipToInt(ipStr);
      const p = clamp(parseInt(prefStr ?? '24', 10), 0, 32);
      if (ip === null) return 'Invalid IPv4 address. Example: 192.168.1.45/24';
      const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
      const wild = (~mask) >>> 0;
      const net = (ip & mask) >>> 0;
      const bcast = (net | wild) >>> 0;
      const total = Math.pow(2, 32 - p);
      const usable = p >= 31 ? total : Math.max(0, total - 2);
      const first = p >= 31 ? net : (net + 1) >>> 0;
      const last = p >= 31 ? bcast : (bcast - 1) >>> 0;
      return `Network: ${intToIp(net)}/${p}\nSubnet Mask: ${intToIp(mask)}\nWildcard: ${intToIp(wild)}\nBroadcast: ${intToIp(bcast)}\nUsable Range: ${intToIp(first)} - ${intToIp(last)}\nTotal IPs: ${fmt(total, 0)} (Usable: ${fmt(usable, 0)})`;
    }
  });

  add({
    id: 'b16-ip-to-binary', group: G, cat: 'dev', name: 'IPv4 to Binary & Hex Converter',
    desc: 'Convert a dotted IPv4 address into 32-bit binary, hexadecimal, and integer forms.',
    fields: [{ k: 'ip', l: 'IPv4 Address', t: 'text', v: '192.168.0.1' }],
    run: (v) => {
      const n = ipToInt(v.ip);
      if (n === null) return 'Invalid IPv4 address.';
      const octs = String(v.ip).trim().split('.').map(Number);
      return `IPv4: ${v.ip}\nBinary: ${octs.map((o) => o.toString(2).padStart(8,'0')).join('.')}\nHex: 0x${n.toString(16).toUpperCase().padStart(8,'0')}\nInteger: ${n}`;
    }
  });

  add({
    id: 'b16-ipv6-expand', group: G, cat: 'dev', name: 'IPv6 Expander & Subnet Info',
    desc: 'Expand compressed IPv6 addresses to full 8-group notation and show prefix size.',
    fields: [{ k: 'ip6', l: 'IPv6 / Prefix', t: 'text', v: '2001:db8::1/64' }],
    run: (v) => {
      const [addr, prefStr] = String(v.ip6).trim().split('/');
      const pref = clamp(parseInt(prefStr ?? '64', 10), 0, 128);
      let groups = [];
      if (addr.includes('::')) {
        const [left, right] = addr.split('::');
        const l = left ? left.split(':') : [];
        const r = right ? right.split(':') : [];
        const miss = Math.max(0, 8 - l.length - r.length);
        groups = [...l, ...Array(miss).fill('0'), ...r];
      } else {
        groups = addr.split(':');
      }
      if (groups.length !== 8) return 'Invalid IPv6 format.';
      const full = groups.map((g) => g.padStart(4, '0').toLowerCase()).join(':');
      return `Expanded: ${full}\nPrefix: /${pref}\nHost Bits: ${128 - pref}\n/64 Subnets in /${pref}: ${pref <= 64 ? '2^' + (64 - pref) : '0 (smaller than /64)'}`;
    }
  });

  add({
    id: 'b16-http-status-lookup', group: G, cat: 'dev', name: 'HTTP Status Code Reference',
    desc: 'Look up meaning, class, and typical usage for any HTTP status code.',
    fields: [{ k: 'code', l: 'HTTP Status Code', t: 'number', v: 429 }],
    run: (v) => {
      const map = {
        100:'Continue',101:'Switching Protocols',200:'OK',201:'Created',202:'Accepted',204:'No Content',206:'Partial Content',
        301:'Moved Permanently',302:'Found (Temp Redirect)',304:'Not Modified',307:'Temporary Redirect',308:'Permanent Redirect',
        400:'Bad Request',401:'Unauthorized',403:'Forbidden',404:'Not Found',405:'Method Not Allowed',408:'Request Timeout',
        409:'Conflict',410:'Gone',413:'Payload Too Large',415:'Unsupported Media Type',418:"I'm a teapot",422:'Unprocessable Entity',
        429:'Too Many Requests',500:'Internal Server Error',501:'Not Implemented',502:'Bad Gateway',503:'Service Unavailable',504:'Gateway Timeout'
      };
      const c = Math.trunc(num(v.code));
      const cls = c < 200 ? '1xx Informational' : c < 300 ? '2xx Success' : c < 400 ? '3xx Redirection' : c < 500 ? '4xx Client Error' : '5xx Server Error';
      return `Status: ${c} ${map[c] || 'Custom / Uncommon'}\nClass: ${cls}\nRetryable: ${[408,425,429,500,502,503,504].includes(c) ? 'Yes (with backoff)' : 'Usually no'}`;
    }
  });

  add({
    id: 'b16-crontab-builder', group: G, cat: 'dev', name: 'Crontab Expression Builder',
    desc: 'Build a valid 5-field cron expression with a plain-English schedule summary.',
    fields: [
      { k: 'min', l: 'Minute (0-59 or *)', t: 'text', v: '0' },
      { k: 'hr', l: 'Hour (0-23 or *)', t: 'text', v: '9' },
      { k: 'dom', l: 'Day of Month (1-31 or *)', t: 'text', v: '*' },
      { k: 'mon', l: 'Month (1-12 or *)', t: 'text', v: '*' },
      { k: 'dow', l: 'Day of Week (0-6 or *)', t: 'text', v: '1-5' }
    ],
    run: (v) => {
      const expr = `${v.min.trim()||'*'} ${v.hr.trim()||'*'} ${v.dom.trim()||'*'} ${v.mon.trim()||'*'} ${v.dow.trim()||'*'}`;
      const dowDesc = v.dow === '*' ? 'every day' : v.dow === '1-5' ? 'weekdays (Mon-Fri)' : `day-of-week ${v.dow}`;
      return `Cron: ${expr}\nSummary: At minute ${v.min}, hour ${v.hr}, day ${v.dom}, month ${v.mon}, on ${dowDesc}\nLinux Example:\n${expr} /usr/bin/node /srv/job.js`;
    }
  });

  add({
    id: 'b16-curl-builder', group: G, cat: 'dev', name: 'cURL Command Builder',
    desc: 'Generate a clean cURL command with method, headers, bearer token, and JSON body.',
    fields: [
      { k: 'method', l: 'HTTP Method', t: 'select', v: 'POST', opts: ['GET','POST','PUT','PATCH','DELETE'] },
      { k: 'url', l: 'Endpoint URL', t: 'text', v: 'https://api.example.com/v1/items' },
      { k: 'token', l: 'Bearer Token (optional)', t: 'text', v: 'YOUR_TOKEN' },
      { k: 'body', l: 'JSON Body', t: 'textarea', v: '{"name":"SplitCraft","active":true}' }
    ],
    run: (v) => {
      const lines = [`curl -X ${v.method} "${v.url.trim()}"`];
      lines.push(`  -H "Accept: application/json"`);
      if (v.token.trim()) lines.push(`  -H "Authorization: Bearer ${v.token.trim()}"`);
      if (['POST','PUT','PATCH'].includes(v.method) && v.body.trim()) {
        lines.push(`  -H "Content-Type: application/json"`);
        lines.push(`  -d '${v.body.trim().replace(/'/g, "'\\''")}'`);
      }
      return lines.join(' \\\n');
    }
  });

  add({
    id: 'b16-semver-compare', group: G, cat: 'dev', name: 'SemVer Version Comparator',
    desc: 'Compare two semantic versions (major.minor.patch) and show bump type.',
    fields: [
      { k: 'a', l: 'Version A', t: 'text', v: '1.4.2' },
      { k: 'b', l: 'Version B', t: 'text', v: '2.0.0' }
    ],
    run: (v) => {
      const p = (s) => String(s).replace(/^v/i,'').split('-')[0].split('.').map((x) => parseInt(x, 10) || 0);
      const A = p(v.a), B = p(v.b);
      let cmp = 0;
      for (let i = 0; i < 3; i++) { if ((A[i]||0) !== (B[i]||0)) { cmp = (A[i]||0) > (B[i]||0) ? 1 : -1; break; } }
      const diff = A[0]!==B[0] ? 'MAJOR' : A[1]!==B[1] ? 'MINOR' : A[2]!==B[2] ? 'PATCH' : 'NONE';
      return `${v.a} vs ${v.b}\nComparison: ${cmp > 0 ? 'A > B' : cmp < 0 ? 'A < B' : 'A == B'}\nChange Level: ${diff}`;
    }
  });

  add({
    id: 'b16-bandwidth-transfer', group: G, cat: 'dev', name: 'File Download / Transfer Time Calc',
    desc: 'Estimate transfer duration for a file size over any network speed in Mbps or Gbps.',
    fields: [
      { k: 'size', l: 'File Size', t: 'number', v: 25 },
      { k: 'sUnit', l: 'Size Unit', t: 'select', v: 'GB', opts: ['MB','GB','TB'] },
      { k: 'speed', l: 'Link Speed', t: 'number', v: 100 },
      { k: 'spUnit', l: 'Speed Unit', t: 'select', v: 'Mbps', opts: ['Mbps','Gbps','MBps'] }
    ],
    run: (v) => {
      const bytes = num(v.size) * (v.sUnit === 'TB' ? 1e12 : v.sUnit === 'GB' ? 1e9 : 1e6);
      const bps = num(v.speed) * (v.spUnit === 'Gbps' ? 1e9 : v.spUnit === 'MBps' ? 8e6 : 1e6);
      const secs = safeDiv(bytes * 8, bps);
      const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = Math.round(secs % 60);
      return `Effective Rate: ${fmt(bps / 8e6, 2)} MB/s\nEstimated Time: ${h}h ${m}m ${s}s\nTotal Seconds: ${fmt(secs, 1)}s`;
    }
  });

  add({
    id: 'b16-uri-parser', group: G, cat: 'dev', name: 'URL Component & Query Parser',
    desc: 'Split a URL into protocol, host, port, pathname, hash, and query parameters.',
    fields: [{ k: 'url', l: 'URL', t: 'text', v: 'https://example.com:8080/search?q=splitcraft&page=2#results' }],
    run: (v) => {
      try {
        const u = new URL(v.url.trim());
        const q = [];
        u.searchParams.forEach((val, key) => q.push(`  ${key} = ${val}`));
        return `Protocol: ${u.protocol}\nHost: ${u.hostname}\nPort: ${u.port || '(default)'}\nPath: ${u.pathname}\nHash: ${u.hash || '(none)'}\nQuery Params (${q.length}):\n${q.join('\n') || '  (none)'}`;
      } catch {
        return 'Invalid URL. Include https:// or http://';
      }
    }
  });

  add({
    id: 'b16-query-to-json', group: G, cat: 'dev', name: 'Query String to JSON Converter',
    desc: 'Parse URL query parameters into formatted JSON key-value pairs.',
    fields: [{ k: 'qs', l: 'Query String', t: 'text', v: 'utm_source=google&utm_medium=cpc&page=3&sort=price' }],
    run: (v) => {
      const clean = String(v.qs).replace(/^\?/, '').trim();
      const obj = {};
      if (clean) clean.split('&').forEach((pair) => {
        const [k, ...rest] = pair.split('=');
        if (k) obj[decodeURIComponent(k)] = decodeURIComponent(rest.join('=') || '');
      });
      return JSON.stringify(obj, null, 2);
    }
  });

  // 21-30: Colors
  add({
    id: 'b16-color-all-formats', group: G, cat: 'dev', name: 'Color Code Converter (All Formats)',
    desc: 'Convert a HEX color into RGB, HSL, HSV, CMYK, and CSS variables.',
    fields: [{ k: 'hex', l: 'HEX Color', t: 'text', v: '#3B82F6' }],
    run: (v) => {
      const [r, g, b] = hexToRgb(v.hex);
      const [h, s, l] = rgbToHsl(r, g, b);
      const [hv, sv, vv] = rgbToHsv(r, g, b);
      const [c, m, y, k] = rgbToCmyk(r, g, b);
      const hex = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
      return `HEX: ${hex}\nRGB: rgb(${r}, ${g}, ${b})\nHSL: hsl(${h}, ${s}%, ${l}%)\nHSV: hsv(${hv}, ${sv}%, ${vv}%)\nCMYK: cmyk(${c}%, ${m}%, ${y}%, ${k}%)`;
    }
  });

  add({
    id: 'b16-cmyk-to-hex', group: G, cat: 'dev', name: 'CMYK to HEX & RGB Converter',
    desc: 'Translate print CMYK percentages into screen-ready HEX and RGB color codes.',
    fields: [
      { k: 'c', l: 'Cyan (%)', t: 'number', v: 76 },
      { k: 'm', l: 'Magenta (%)', t: 'number', v: 47 },
      { k: 'y', l: 'Yellow (%)', t: 'number', v: 0 },
      { k: 'k', l: 'Key / Black (%)', t: 'number', v: 4 }
    ],
    run: (v) => {
      const c = clamp(num(v.c)/100,0,1), m = clamp(num(v.m)/100,0,1), y = clamp(num(v.y)/100,0,1), k = clamp(num(v.k)/100,0,1);
      const r = clamp255(255*(1-c)*(1-k)), g = clamp255(255*(1-m)*(1-k)), b = clamp255(255*(1-y)*(1-k));
      return `HEX: #${hex2(r)}${hex2(g)}${hex2(b)}\nRGB: rgb(${r}, ${g}, ${b})`;
    }
  });

  add({
    id: 'b16-color-inverter', group: G, cat: 'dev', name: 'Color Inverter & Complement',
    desc: 'Find the RGB inverted negative and complementary opposite of any HEX color.',
    fields: [{ k: 'hex', l: 'HEX Color', t: 'text', v: '#1E293B' }],
    run: (v) => {
      const [r, g, b] = hexToRgb(v.hex);
      const ir = 255 - r, ig = 255 - g, ib = 255 - b;
      return `Original: #${hex2(r)}${hex2(g)}${hex2(b)} (rgb(${r}, ${g}, ${b}))\nInverted: #${hex2(ir)}${hex2(ig)}${hex2(ib)} (rgb(${ir}, ${ig}, ${ib}))`;
    }
  });

  add({
    id: 'b16-color-mixer', group: G, cat: 'dev', name: 'Two-Color Mixer & Gradient Steps',
    desc: 'Blend two HEX colors by weight and list 5 smooth intermediate stops.',
    fields: [
      { k: 'c1', l: 'Color 1 (HEX)', t: 'text', v: '#3B82F6' },
      { k: 'c2', l: 'Color 2 (HEX)', t: 'text', v: '#EC4899' }
    ],
    run: (v) => {
      const a = hexToRgb(v.c1), b = hexToRgb(v.c2);
      const stops = [0, 0.25, 0.5, 0.75, 1].map((t) => {
        const r = Math.round(a[0] + (b[0] - a[0]) * t);
        const g = Math.round(a[1] + (b[1] - a[1]) * t);
        const bl = Math.round(a[2] + (b[2] - a[2]) * t);
        return `${Math.round(t*100)}%: #${hex2(r)}${hex2(g)}${hex2(bl)}  rgb(${r},${g},${bl})`;
      });
      return stops.join('\n');
    }
  });

  add({
    id: 'b16-wcag-contrast', group: G, cat: 'dev', name: 'WCAG Color Contrast Checker',
    desc: 'Compute contrast ratio and AA/AAA pass status for foreground and background hex.',
    fields: [
      { k: 'fg', l: 'Foreground HEX', t: 'text', v: '#FFFFFF' },
      { k: 'bg', l: 'Background HEX', t: 'text', v: '#0F172A' }
    ],
    run: (v) => {
      const lum = ([r, g, b]) => {
        const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const l1 = lum(hexToRgb(v.fg)), l2 = lum(hexToRgb(v.bg));
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      return `Contrast Ratio: ${fmt(ratio, 2)}:1\nAA Normal (4.5:1): ${ratio >= 4.5 ? 'PASS' : 'FAIL'}\nAA Large (3.0:1): ${ratio >= 3 ? 'PASS' : 'FAIL'}\nAAA Normal (7.0:1): ${ratio >= 7 ? 'PASS' : 'FAIL'}`;
    }
  });

  add({
    id: 'b16-color-shades', group: G, cat: 'dev', name: 'Color Tints & Shades Scale',
    desc: 'Generate a 9-step lighter-to-darker swatch scale from one base HEX color.',
    fields: [{ k: 'hex', l: 'Base HEX', t: 'text', v: '#10B981' }],
    run: (v) => {
      const [r, g, b] = hexToRgb(v.hex);
      const steps = [100,200,300,400,500,600,700,800,900];
      return steps.map((st) => {
        const t = (500 - st) / 500;
        const mix = (c) => t >= 0 ? Math.round(c + (255 - c) * t * 0.88) : Math.round(c * (1 + t * 0.82));
        return `${st}: #${hex2(mix(r))}${hex2(mix(g))}${hex2(mix(b))}`;
      }).join('\n');
    }
  });

  // 31-42: CSS & Layout Generators
  add({
    id: 'b16-css-box-shadow', group: G, cat: 'dev', name: 'CSS Box Shadow Generator',
    desc: 'Generate clean CSS box-shadow declarations with offset, blur, spread, and opacity.',
    fields: [
      { k: 'x', l: 'Offset X (px)', t: 'number', v: 0 },
      { k: 'y', l: 'Offset Y (px)', t: 'number', v: 12 },
      { k: 'blur', l: 'Blur (px)', t: 'number', v: 28 },
      { k: 'spread', l: 'Spread (px)', t: 'number', v: -4 },
      { k: 'alpha', l: 'Opacity (0-1)', t: 'number', v: 0.35 }
    ],
    run: (v) => {
      const val = `${num(v.x)}px ${num(v.y)}px ${num(v.blur)}px ${num(v.spread)}px rgba(0, 0, 0, ${clamp(num(v.alpha),0,1)})`;
      return `box-shadow: ${val};\n-webkit-box-shadow: ${val};`;
    }
  });

  add({
    id: 'b16-css-grid-gen', group: G, cat: 'dev', name: 'CSS Grid Layout Generator',
    desc: 'Produce responsive CSS grid container rules from columns, rows, and gap size.',
    fields: [
      { k: 'cols', l: 'Columns', t: 'number', v: 3 },
      { k: 'rows', l: 'Rows', t: 'number', v: 2 },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 16 }
    ],
    run: (v) => `.grid-box {\n  display: grid;\n  grid-template-columns: repeat(${Math.max(1,Math.trunc(num(v.cols)))}, minmax(0, 1fr));\n  grid-template-rows: repeat(${Math.max(1,Math.trunc(num(v.rows)))}, auto);\n  gap: ${num(v.gap)}px;\n}`
  });

  add({
    id: 'b16-css-flexbox-gen', group: G, cat: 'dev', name: 'CSS Flexbox Snippet Generator',
    desc: 'Output a ready-to-paste CSS Flexbox container rule for any alignment combination.',
    fields: [
      { k: 'dir', l: 'Direction', t: 'select', v: 'row', opts: ['row','column','row-reverse','column-reverse'] },
      { k: 'jc', l: 'Justify Content', t: 'select', v: 'space-between', opts: ['flex-start','center','flex-end','space-between','space-around','space-evenly'] },
      { k: 'ai', l: 'Align Items', t: 'select', v: 'center', opts: ['stretch','flex-start','center','flex-end','baseline'] },
      { k: 'gap', l: 'Gap (px)', t: 'number', v: 12 }
    ],
    run: (v) => `.flex-box {\n  display: flex;\n  flex-direction: ${v.dir};\n  justify-content: ${v.jc};\n  align-items: ${v.ai};\n  gap: ${num(v.gap)}px;\n}`
  });

  add({
    id: 'b16-css-clamp-type', group: G, cat: 'dev', name: 'CSS Fluid Typography clamp() Calc',
    desc: 'Calculate a responsive CSS clamp() formula between mobile and desktop font sizes.',
    fields: [
      { k: 'minPx', l: 'Min Font (px)', t: 'number', v: 18 },
      { k: 'maxPx', l: 'Max Font (px)', t: 'number', v: 42 },
      { k: 'minVw', l: 'Min Viewport (px)', t: 'number', v: 360 },
      { k: 'maxVw', l: 'Max Viewport (px)', t: 'number', v: 1280 }
    ],
    run: (v) => {
      const slope = safeDiv(num(v.maxPx) - num(v.minPx), num(v.maxVw) - num(v.minVw));
      const intercept = num(v.minPx) - slope * num(v.minVw);
      return `font-size: clamp(${fmt(num(v.minPx)/16, 3)}rem, ${fmt(intercept/16, 3)}rem + ${fmt(slope*100, 3)}vw, ${fmt(num(v.maxPx)/16, 3)}rem);`;
    }
  });

  add({
    id: 'b16-px-rem-em', group: G, cat: 'dev', name: 'PX / REM / EM / PT Converter',
    desc: 'Convert CSS pixel sizes into rem, em, pt, and viewport percentage equivalents.',
    fields: [
      { k: 'px', l: 'Size in PX', t: 'number', v: 24 },
      { k: 'base', l: 'Root Font Size (px)', t: 'number', v: 16 }
    ],
    run: (v) => {
      const px = num(v.px), b = Math.max(1, num(v.base, 16));
      return `px: ${px}px\nrem: ${fmt(px / b, 4)}rem\nem: ${fmt(px / b, 4)}em\npt: ${fmt(px * 0.75, 2)}pt\npc: ${fmt(px / 16, 3)}pc`;
    }
  });

  add({
    id: 'b16-css-border-radius', group: G, cat: 'dev', name: 'CSS Border Radius & Squircle Helper',
    desc: 'Generate shorthand CSS border-radius rules for all four corners.',
    fields: [
      { k: 'tl', l: 'Top Left (px)', t: 'number', v: 20 },
      { k: 'tr', l: 'Top Right (px)', t: 'number', v: 20 },
      { k: 'br', l: 'Bottom Right (px)', t: 'number', v: 8 },
      { k: 'bl', l: 'Bottom Left (px)', t: 'number', v: 8 }
    ],
    run: (v) => `border-radius: ${num(v.tl)}px ${num(v.tr)}px ${num(v.br)}px ${num(v.bl)}px;`
  });

  add({
    id: 'b16-css-gradient-gen', group: G, cat: 'dev', name: 'CSS Linear & Radial Gradient Builder',
    desc: 'Build clean CSS gradient syntax with angle and two HEX color stops.',
    fields: [
      { k: 'type', l: 'Type', t: 'select', v: 'linear', opts: ['linear','radial'] },
      { k: 'angle', l: 'Angle (deg)', t: 'number', v: 135 },
      { k: 'c1', l: 'Start Color', t: 'text', v: '#6366F1' },
      { k: 'c2', l: 'End Color', t: 'text', v: '#06B6D4' }
    ],
    run: (v) => v.type === 'radial'
      ? `background: radial-gradient(circle, ${v.c1.trim()} 0%, ${v.c2.trim()} 100%);`
      : `background: linear-gradient(${num(v.angle)}deg, ${v.c1.trim()} 0%, ${v.c2.trim()} 100%);`
  });

  add({
    id: 'b16-css-beautifier', group: G, cat: 'dev', name: 'CSS Beautifier & Minifier',
    desc: 'Format minified CSS with indentation or compress CSS into a single line.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'beautify', opts: ['beautify','minify'] },
      { k: 'css', l: 'CSS Input', t: 'textarea', v: '.card{display:flex;gap:12px;color:#fff;background:#111}' }
    ],
    run: (v) => {
      const s = String(v.css || '').trim();
      if (v.mode === 'minify') {
        return s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ').replace(/\s*([{}:;,])\s*/g,'$1').replace(/;}/g,'}');
      }
      return s.replace(/\s+/g,' ').replace(/\{/g,' {\n  ').replace(/;/g,';\n  ').replace(/\}/g,'\n}\n').replace(/\n  \n\}/g,'\n}').trim();
    }
  });

  add({
    id: 'b16-html-beautifier', group: G, cat: 'dev', name: 'HTML Indenter / Minifier',
    desc: 'Pretty-print compact HTML tags or strip whitespace for lightweight payloads.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'beautify', opts: ['beautify','minify'] },
      { k: 'html', l: 'HTML Input', t: 'textarea', v: '<div class="card"><h1>Hello</h1><p>World</p></div>' }
    ],
    run: (v) => {
      const s = String(v.html || '').trim();
      if (v.mode === 'minify') return s.replace(/<!--[\s\S]*?-->/g,'').replace(/>\s+</g,'><').replace(/\s+/g,' ').trim();
      return s.replace(/></g, '>\n<').split('\n').reduce((acc, line) => {
        const l = line.trim();
        if (/^<\//.test(l)) acc.depth = Math.max(0, acc.depth - 1);
        acc.out.push('  '.repeat(acc.depth) + l);
        if (/^<[^/!][^>]*[^/]>$/.test(l) && !/<\/[^>]+>$/.test(l)) acc.depth++;
        return acc;
      }, { depth: 0, out: [] }).out.join('\n');
    }
  });

  add({
    id: 'b16-html-escape', group: G, cat: 'dev', name: 'HTML Entity Escape / Unescape',
    desc: 'Safely escape special HTML characters or decode HTML entities back to text.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'escape', opts: ['escape','unescape'] },
      { k: 'text', l: 'Text / HTML', t: 'textarea', v: '<script>alert("hi & bye")</script>' }
    ],
    run: (v) => {
      const s = String(v.text || '');
      if (v.mode === 'escape') return s.replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      return s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
    }
  });

  // 43-58: Hashing, Encoding, Data Formats
  add({
    id: 'b16-base64-codec', group: G, cat: 'dev', name: 'Base64 UTF-8 Encoder / Decoder',
    desc: 'Encode Unicode strings to Base64 or decode Base64 strings cleanly.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'encode', opts: ['encode','decode'] },
      { k: 'text', l: 'Input Text', t: 'textarea', v: 'SplitCraft Studio 2027' }
    ],
    run: (v) => v.mode === 'encode' ? b64Enc(v.text) : b64Dec(v.text)
  });

  add({
    id: 'b16-fnv1a-hash', group: G, cat: 'dev', name: 'FNV-1a 32-bit Hash Generator',
    desc: 'Compute fast non-cryptographic FNV-1a 32-bit hex checksum for any text.',
    fields: [{ k: 'text', l: 'Input String', t: 'textarea', v: 'splitcraft-studio' }],
    run: (v) => {
      const h = fnv1a32(v.text);
      return `FNV-1a (hex): 0x${h.toUpperCase()}\nUnsigned Int: ${parseInt(h, 16)}`;
    }
  });

  add({
    id: 'b16-murmur3-hash', group: G, cat: 'dev', name: 'MurmurHash3 (32-bit) Generator',
    desc: 'Generate a seeded 32-bit MurmurHash3 digest useful for hash tables and sharding.',
    fields: [
      { k: 'text', l: 'Input String', t: 'textarea', v: 'hello world' },
      { k: 'seed', l: 'Seed (uint32)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const h = murmur3_32(v.text, num(v.seed));
      return `MurmurHash3 (hex): 0x${h.toUpperCase()}\nUnsigned Int: ${parseInt(h, 16)}\nSeed: ${num(v.seed) >>> 0}`;
    }
  });

  add({
    id: 'b16-crc32-checksum', group: G, cat: 'dev', name: 'CRC32 & DJB2 Checksum Tool',
    desc: 'Calculate CRC32 and DJB2 32-bit checksums simultaneously for integrity checks.',
    fields: [{ k: 'text', l: 'Input String', t: 'textarea', v: 'verify-payload-123' }],
    run: (v) => {
      const c = crc32(v.text), d = djb2(v.text);
      return `CRC32: 0x${c.toUpperCase()} (${parseInt(c, 16)})\nDJB2:  0x${d.toUpperCase()} (${parseInt(d, 16)})\nFNV1a: 0x${fnv1a32(v.text).toUpperCase()}`;
    }
  });

  add({
    id: 'b16-uuid-batch', group: G, cat: 'dev', name: 'UUID v4 Batch Generator',
    desc: 'Generate up to 20 random RFC 4122 v4 UUIDs with optional uppercase formatting.',
    fields: [
      { k: 'count', l: 'Count (1-20)', t: 'number', v: 5 },
      { k: 'upper', l: 'Uppercase?', t: 'select', v: 'no', opts: ['no','yes'] }
    ],
    run: (v) => {
      const n = clamp(Math.trunc(num(v.count, 5)), 1, 20);
      const out = [];
      for (let i = 0; i < n; i++) {
        const u = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = Math.random() * 16 | 0;
          return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
        });
        out.push(v.upper === 'yes' ? u.toUpperCase() : u);
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b16-jwt-inspector', group: G, cat: 'dev', name: 'JWT Header & Payload Decoder',
    desc: 'Decode Base64URL JSON Web Token headers and claims locally (no signature check).',
    fields: [{ k: 'jwt', l: 'JWT Token', t: 'textarea', v: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkRpc2hhbnQiLCJyb2xlIjoiZGV2In0.signature' }],
    run: (v) => {
      const parts = String(v.jwt || '').trim().split('.');
      if (parts.length < 2) return 'Invalid JWT (expected header.payload.signature).';
      const dec = (p) => b64Dec(p.replace(/-/g,'+').replace(/_/g,'/'));
      return `HEADER:\n${dec(parts[0])}\n\nPAYLOAD:\n${dec(parts[1])}\n\nSIGNATURE PRESENT: ${parts[2] ? 'Yes' : 'No'}`;
    }
  });

  add({
    id: 'b16-json-escape', group: G, cat: 'dev', name: 'JSON String Escape / Unescape',
    desc: 'Escape raw text into a valid JSON string literal or unescape it back.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'escape', opts: ['escape','unescape'] },
      { k: 'text', l: 'Input Text', t: 'textarea', v: 'Line 1\n"Quoted" \\ path' }
    ],
    run: (v) => {
      if (v.mode === 'escape') return JSON.stringify(String(v.text || ''));
      try { return String(JSON.parse('"' + String(v.text || '').replace(/^"|"$/g,'') + '"')); }
      catch { return 'Invalid escaped JSON string.'; }
    }
  });

  add({
    id: 'b16-json-to-yaml', group: G, cat: 'dev', name: 'JSON to YAML Converter',
    desc: 'Transform valid JSON objects and arrays into clean indented YAML.',
    fields: [{ k: 'json', l: 'JSON Input', t: 'textarea', v: '{"app":"SplitCraft","version":3.6,"tags":["dev","math"]}' }],
    run: (v) => {
      try {
        const obj = JSON.parse(v.json);
        const toY = (val, indent = 0) => {
          const sp = '  '.repeat(indent);
          if (Array.isArray(val)) return val.map((x) => `${sp}- ${typeof x === 'object' && x !== null ? '\n' + toY(x, indent + 1) : String(x)}`).join('\n');
          if (typeof val === 'object' && val !== null) {
            return Object.entries(val).map(([k, x]) => (typeof x === 'object' && x !== null) ? `${sp}${k}:\n${toY(x, indent + 1)}` : `${sp}${k}: ${x}`).join('\n');
          }
          return `${sp}${val}`;
        };
        return toY(obj);
      } catch (e) { return 'Invalid JSON: ' + e.message; }
    }
  });

  add({
    id: 'b16-json-schema-gen', group: G, cat: 'dev', name: 'JSON Schema Draft Generator',
    desc: 'Infer a JSON Schema object (types, properties, required fields) from sample JSON.',
    fields: [{ k: 'json', l: 'Sample JSON', t: 'textarea', v: '{"id":42,"title":"Batch 16","live":true,"tags":["a","b"]}' }],
    run: (v) => {
      try {
        const infer = (val) => {
          if (val === null) return { type: 'null' };
          if (Array.isArray(val)) return { type: 'array', items: val.length ? infer(val[0]) : {} };
          if (typeof val === 'object') {
            const props = {};
            Object.entries(val).forEach(([k, x]) => { props[k] = infer(x); });
            return { type: 'object', properties: props, required: Object.keys(val) };
          }
          if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' };
          return { type: typeof val };
        };
        return JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...infer(JSON.parse(v.json)) }, null, 2);
      } catch (e) { return 'Invalid JSON: ' + e.message; }
    }
  });

  add({
    id: 'b16-csv-to-markdown', group: G, cat: 'dev', name: 'CSV to Markdown Table Generator',
    desc: 'Convert comma-separated rows into an aligned GitHub-flavored Markdown table.',
    fields: [{ k: 'csv', l: 'CSV Input', t: 'textarea', v: 'Name,Category,Status\nGST Calc,Finance,Live\nSubnet Calc,Dev,Live' }],
    run: (v) => {
      const rows = linesList(v.csv).map((l) => l.trim()).filter(Boolean).map((l) => l.split(',').map((c) => c.trim()));
      if (!rows.length) return 'No CSV rows.';
      const hdr = '| ' + rows[0].join(' | ') + ' |';
      const sep = '| ' + rows[0].map(() => '---').join(' | ') + ' |';
      const body = rows.slice(1).map((r) => '| ' + rows[0].map((_, i) => r[i] || '').join(' | ') + ' |');
      return [hdr, sep, ...body].join('\n');
    }
  });

  add({
    id: 'b16-csv-to-sql', group: G, cat: 'dev', name: 'CSV to SQL INSERT Generator',
    desc: 'Turn CSV rows into ready-to-run SQL INSERT INTO statements.',
    fields: [
      { k: 'table', l: 'Table Name', t: 'text', v: 'tools' },
      { k: 'csv', l: 'CSV Rows', t: 'textarea', v: 'id,name,live\n1,GST Calc,1\n2,Regex Tester,1' }
    ],
    run: (v) => {
      const rows = linesList(v.csv).map((l) => l.trim()).filter(Boolean).map((l) => l.split(',').map((c) => c.trim()));
      if (rows.length < 2) return 'Provide a header row and at least one data row.';
      const tbl = String(v.table || 'my_table').replace(/[^a-zA-Z0-9_]/g,'');
      const cols = rows[0].join(', ');
      return rows.slice(1).map((r) => {
        const vals = r.map((x) => /^-?\d+(\.\d+)?$/.test(x) ? x : `'${x.replace(/'/g,"''")}'`).join(', ');
        return `INSERT INTO ${tbl} (${cols}) VALUES (${vals});`;
      }).join('\n');
    }
  });

  add({
    id: 'b16-sql-formatter', group: G, cat: 'dev', name: 'SQL Query Beautifier',
    desc: 'Break SQL statements onto readable lines with uppercase keywords.',
    fields: [{ k: 'sql', l: 'SQL Query', t: 'textarea', v: 'select id, name from tools where live = 1 order by name limit 10;' }],
    run: (v) => {
      let s = String(v.sql || '').replace(/\s+/g, ' ').trim();
      const kws = ['select','from','where','inner join','left join','right join','join','on','group by','having','order by','limit','union','values','set','into'];
      kws.forEach((k) => {
        s = s.replace(new RegExp('\\b' + k.replace(' ','\\s+') + '\\b', 'gi'), '\n' + k.toUpperCase());
      });
      return s.trim();
    }
  });

  add({
    id: 'b16-diff-checker', group: G, cat: 'dev', name: 'Line-by-Line Text Diff Checker',
    desc: 'Compare two blocks of text or code and highlight added, removed, and changed lines.',
    fields: [
      { k: 'a', l: 'Original Text', t: 'textarea', v: 'alpha\nbeta\ngamma\ndelta' },
      { k: 'b', l: 'Modified Text', t: 'textarea', v: 'alpha\nBETA\ngamma\nepsilon' }
    ],
    run: (v) => {
      const la = linesList(v.a), lb = linesList(v.b);
      const max = Math.max(la.length, lb.length);
      const out = [];
      let diffs = 0;
      for (let i = 0; i < max; i++) {
        if (la[i] === lb[i]) out.push(`  ${i+1}: ${la[i] ?? ''}`);
        else {
          diffs++;
          if (la[i] !== undefined) out.push(`- ${i+1}: ${la[i]}`);
          if (lb[i] !== undefined) out.push(`+ ${i+1}: ${lb[i]}`);
        }
      }
      return `Differences: ${diffs}\n${out.join('\n')}`;
    }
  });

  add({
    id: 'b16-list-diff', group: G, cat: 'dev', name: 'List Set Difference & Intersection',
    desc: 'Compute A only, B only, intersection, and union for two lists.',
    fields: [
      { k: 'a', l: 'List A (comma/newline)', t: 'textarea', v: 'react, vue, svelte, solid' },
      { k: 'b', l: 'List B (comma/newline)', t: 'textarea', v: 'vue, angular, solid, astro' }
    ],
    run: (v) => {
      const A = new Set(itemsList(v.a)), B = new Set(itemsList(v.b));
      const onlyA = [...A].filter((x) => !B.has(x));
      const onlyB = [...B].filter((x) => !A.has(x));
      const both = [...A].filter((x) => B.has(x));
      return `Only in A (${onlyA.length}): ${onlyA.join(', ') || 'none'}\nOnly in B (${onlyB.length}): ${onlyB.join(', ') || 'none'}\nBoth (${both.length}): ${both.join(', ') || 'none'}\nUnion (${new Set([...A,...B]).size}): ${[...new Set([...A,...B])].join(', ')}`;
    }
  });

  // 59-68: Miscellaneous Practical Dev Tools
  add({
    id: 'b16-regex-tester', group: G, cat: 'dev', name: 'Regex Match Tester & Extractor',
    desc: 'Run a JavaScript regular expression against sample text and inspect all matches.',
    fields: [
      { k: 'pattern', l: 'Regex Pattern', t: 'text', v: '\\b[a-z]+@\\w+\\.\\w+\\b' },
      { k: 'flags', l: 'Flags', t: 'text', v: 'gi' },
      { k: 'text', l: 'Test String', t: 'textarea', v: 'Reach us at hi@example.com or dev@splitcraft.app today.' }
    ],
    run: (v) => {
      try {
        const re = new RegExp(v.pattern, v.flags || 'g');
        const matches = String(v.text || '').match(re) || [];
        return `Matches Found: ${matches.length}\n${matches.map((m, i) => `${i+1}. ${m}`).join('\n') || '(none)'}`;
      } catch (e) { return 'Invalid regex: ' + e.message; }
    }
  });

  add({
    id: 'b16-password-entropy', group: G, cat: 'dev', name: 'Password Strength & Entropy Tester',
    desc: 'Estimate password entropy bits, charset pool size, and brute-force crack time.',
    fields: [{ k: 'pw', l: 'Password', t: 'text', v: 'Split#Craft!2027' }],
    run: (v) => {
      const s = String(v.pw || '');
      let pool = 0;
      if (/[a-z]/.test(s)) pool += 26;
      if (/[A-Z]/.test(s)) pool += 26;
      if (/[0-9]/.test(s)) pool += 10;
      if (/[^a-zA-Z0-9]/.test(s)) pool += 33;
      const bits = s.length * (pool > 0 ? Math.log2(pool) : 0);
      const label = bits < 40 ? 'Weak' : bits < 60 ? 'Moderate' : bits < 80 ? 'Strong' : 'Very Strong';
      const yrs = Math.pow(2, bits) / (1e10 * 31557600);
      return `Length: ${s.length} chars\nPool Size: ${pool}\nEntropy: ${fmt(bits, 1)} bits (${label})\nEst. @ 10B guesses/sec: ${yrs > 1e6 ? yrs.toExponential(2) : fmt(yrs, 2)} years`;
    }
  });

  add({
    id: 'b16-xor-cipher', group: G, cat: 'dev', name: 'XOR Cipher Encoder / Decoder',
    desc: 'Apply repeating-key XOR cipher to text and view hexadecimal output.',
    fields: [
      { k: 'text', l: 'Plaintext', t: 'text', v: 'SplitCraft' },
      { k: 'key', l: 'Key', t: 'text', v: 'K9' }
    ],
    run: (v) => {
      const k = String(v.key || 'a');
      const hex = [];
      for (let i = 0; i < v.text.length; i++) {
        hex.push((v.text.charCodeAt(i) ^ k.charCodeAt(i % k.length)).toString(16).padStart(2, '0'));
      }
      return `XOR Hex: ${hex.join(' ').toUpperCase()}\nKey Length: ${k.length}`;
    }
  });

  add({
    id: 'b16-unicode-inspector', group: G, cat: 'dev', name: 'Unicode Code Point Inspector',
    desc: 'List UTF-16 code units, Unicode U+XXXX code points, and HTML entities for each character.',
    fields: [{ k: 'text', l: 'Text', t: 'text', v: 'Hello 🚀' }],
    run: (v) => Array.from(String(v.text || '')).map((ch) => {
      const cp = ch.codePointAt(0);
      return `${ch}  U+${cp.toString(16).toUpperCase().padStart(4,'0')}  dec=${cp}  &#${cp};`;
    }).join('\n')
  });

  add({
    id: 'b16-url-codec', group: G, cat: 'dev', name: 'URL Encode / Decode Component',
    desc: 'Percent-encode query strings and paths or decode encoded URLs safely.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'encode', opts: ['encode','decode'] },
      { k: 'text', l: 'Text / URL', t: 'textarea', v: 'https://example.com/search?q=hello world&tag=a+b' }
    ],
    run: (v) => {
      try { return v.mode === 'encode' ? encodeURIComponent(v.text) : decodeURIComponent(v.text); }
      catch { return 'Malformed percent-encoding.'; }
    }
  });

  add({
    id: 'b16-json-compare', group: G, cat: 'dev', name: 'JSON Key & Value Comparator',
    desc: 'Compare two JSON objects and report added, removed, and changed top-level keys.',
    fields: [
      { k: 'a', l: 'JSON A', t: 'textarea', v: '{"name":"App","ver":1,"live":true}' },
      { k: 'b', l: 'JSON B', t: 'textarea', v: '{"name":"App","ver":2,"beta":false}' }
    ],
    run: (v) => {
      try {
        const A = JSON.parse(v.a), B = JSON.parse(v.b);
        const keys = [...new Set([...Object.keys(A), ...Object.keys(B)])];
        const lines = [];
        keys.forEach((k) => {
          if (!(k in A)) lines.push(`+ ${k}: ${JSON.stringify(B[k])}`);
          else if (!(k in B)) lines.push(`- ${k}: ${JSON.stringify(A[k])}`);
          else if (JSON.stringify(A[k]) !== JSON.stringify(B[k])) lines.push(`~ ${k}: ${JSON.stringify(A[k])} -> ${JSON.stringify(B[k])}`);
          else lines.push(`= ${k}: ${JSON.stringify(A[k])}`);
        });
        return lines.join('\n');
      } catch (e) { return 'Invalid JSON: ' + e.message; }
    }
  });

  add({
    id: 'b16-env-to-json', group: G, cat: 'dev', name: '.env File to JSON Converter',
    desc: 'Convert KEY=VALUE environment variable lines into a JSON object.',
    fields: [{ k: 'env', l: '.env Content', t: 'textarea', v: 'PORT=8080\nNODE_ENV=production\n# comment\nAPI_URL=https://api.example.com' }],
    run: (v) => {
      const obj = {};
      linesList(v.env).forEach((l) => {
        const t = l.trim();
        if (!t || t.startsWith('#')) return;
        const idx = t.indexOf('=');
        if (idx > 0) obj[t.slice(0, idx).trim()] = t.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      });
      return JSON.stringify(obj, null, 2);
    }
  });

  add({
    id: 'b16-ascii-table', group: G, cat: 'dev', name: 'Text to ASCII Decimal / Hex / Bin',
    desc: 'Translate any ASCII string into decimal, hexadecimal, and 8-bit binary codes.',
    fields: [{ k: 'text', l: 'ASCII Text', t: 'text', v: 'Hi!' }],
    run: (v) => {
      const arr = Array.from(String(v.text || '')).map((c) => c.charCodeAt(0));
      return `DEC: ${arr.join(' ')}\nHEX: ${arr.map((x) => x.toString(16).toUpperCase().padStart(2,'0')).join(' ')}\nBIN: ${arr.map((x) => x.toString(2).padStart(8,'0')).join(' ')}`;
    }
  });

  add({
    id: 'b16-regex-escape', group: G, cat: 'dev', name: 'Regex Special Character Escaper',
    desc: 'Escape a literal string so it matches verbatim inside a regular expression.',
    fields: [{ k: 'text', l: 'Literal String', t: 'text', v: 'price is $19.99 (save 20%)+' }],
    run: (v) => `Escaped:\n${String(v.text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`
  });

  add({
    id: 'b16-unix-epoch-batch', group: G, cat: 'dev', name: 'Unix Timestamp Converter (Sec / Ms)',
    desc: 'Convert between Unix epoch timestamps and ISO/UTC/local date strings.',
    fields: [{ k: 'ts', l: 'Unix Timestamp (s or ms)', t: 'text', v: '1767312000' }],
    run: (v) => {
      const raw = Number(String(v.ts).trim());
      if (!Number.isFinite(raw)) return 'Invalid timestamp.';
      const ms = Math.abs(raw) > 1e12 ? raw : raw * 1000;
      const d = new Date(ms);
      return `Seconds: ${Math.floor(ms / 1000)}\nMilliseconds: ${Math.floor(ms)}\nISO 8601: ${d.toISOString()}\nUTC: ${d.toUTCString()}`;
    }
  });
})();

