(() => {
  'use strict';
  const { fmt, num, clamp } = window.B9_HELPERS;
  const T = window.B9_TOOLS;
  const add = (id, cat, name, desc, fields, run) => T.push({ id, group: 'dev', cat, name, desc, fields, run });

  const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
  const splitIdent = (s) => String(s || '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-./]+/g, ' ')
    .trim().split(/\s+/).filter(Boolean).map((w) => w.toLowerCase());

  // --- Text Transforms & Cleanup (20) ---
  add('t9-title-case', 'text', 'Title Case Converter', 'Convert text to smart Title Case.', [
    { k: 't', label: 'Text', type: 'textarea', val: 'the quick brown fox jumps over the lazy dog' }
  ], (v) => {
    const small = new Set(['a','an','and','as','at','but','by','for','in','of','on','or','the','to','vs']);
    return String(v.t || '').replace(/\S+/g, (w, i) => {
      const lw = w.toLowerCase();
      return i > 0 && small.has(lw) ? lw : lw.charAt(0).toUpperCase() + lw.slice(1);
    });
  });

  add('t9-sentence-case', 'text', 'Sentence Case Converter', 'Capitalize the start of every sentence.', [
    { k: 't', label: 'Text', type: 'textarea', val: 'HELLO WORLD. how are you? THIS is nice!' }
  ], (v) => String(v.t || '').toLowerCase().replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase()));

  add('t9-camel-case', 'text', 'camelCase Converter', 'Convert phrases or identifiers into camelCase.', [
    { k: 't', label: 'Input', type: 'text', val: 'user_profile-first name' }
  ], (v) => {
    const p = splitIdent(v.t);
    return p.map((w, i) => i === 0 ? w : w[0].toUpperCase() + w.slice(1)).join('');
  });

  add('t9-pascal-case', 'text', 'PascalCase Converter', 'Convert phrases into PascalCase class names.', [
    { k: 't', label: 'Input', type: 'text', val: 'user_profile-first name' }
  ], (v) => splitIdent(v.t).map((w) => w[0].toUpperCase() + w.slice(1)).join(''));

  add('t9-snake-case', 'text', 'snake_case Converter', 'Convert camelCase or spaces to snake_case.', [
    { k: 't', label: 'Input', type: 'text', val: 'UserProfile FirstName' }
  ], (v) => splitIdent(v.t).join('_'));

  add('t9-kebab-case', 'text', 'kebab-case Converter', 'Convert phrases into URL-safe kebab-case.', [
    { k: 't', label: 'Input', type: 'text', val: 'SplitCraft Studio Tools v2' }
  ], (v) => splitIdent(v.t).join('-'));

  add('t9-const-case', 'text', 'CONSTANT_CASE Converter', 'Convert phrases to UPPER_SNAKE_CASE constants.', [
    { k: 't', label: 'Input', type: 'text', val: 'max retry count' }
  ], (v) => splitIdent(v.t).join('_').toUpperCase());

  add('t9-alternating-case', 'text', 'Alternating Case (aLtErNaTiNg)', 'Toggle uppercase and lowercase character by character.', [
    { k: 't', label: 'Text', type: 'text', val: 'hello splitcraft studio' }
  ], (v) => {
    let i = 0;
    return String(v.t || '').replace(/[a-zA-Z]/g, (c) => (i++ % 2 === 0 ? c.toLowerCase() : c.toUpperCase()));
  });

  add('t9-reverse-lines', 'text', 'Reverse Line Order', 'Flip the order of all lines from bottom to top.', [
    { k: 't', label: 'Lines', type: 'textarea', val: 'first\nsecond\nthird\nfourth' }
  ], (v) => String(v.t || '').split(/\r?\n/).reverse().join('\n'));

  add('t9-reverse-words', 'text', 'Reverse Words Order', 'Reverse word sequence while preserving each word.', [
    { k: 't', label: 'Text', type: 'textarea', val: 'one two three four five' }
  ], (v) => words(v.t).reverse().join(' '));

  add('t9-dedupe-lines', 'text', 'Remove Duplicate Lines', 'Keep only unique lines and report duplicates removed.', [
    { k: 't', label: 'Lines', type: 'textarea', val: 'apple\nbanana\napple\norange\nbanana' }
  ], (v) => {
    const lines = String(v.t || '').split(/\r?\n/);
    const uniq = Array.from(new Set(lines));
    return `Removed ${lines.length - uniq.length} duplicate(s) (${uniq.length} unique):\n\n` + uniq.join('\n');
  });

  add('t9-sort-lines', 'text', 'Sort Lines (A–Z / Length)', 'Sort text lines alphabetically or by length.', [
    { k: 't', label: 'Lines', type: 'textarea', val: 'pear\napple\nbanana\nkiwi' },
    { k: 'mode', label: 'Sort Mode', type: 'select', opts: ['A → Z', 'Z → A', 'Shortest First', 'Longest First'], val: 'A → Z' }
  ], (v) => {
    const lines = String(v.t || '').split(/\r?\n/);
    if (v.mode === 'Z → A') lines.sort((a, b) => b.localeCompare(a));
    else if (v.mode === 'Shortest First') lines.sort((a, b) => a.length - b.length);
    else if (v.mode === 'Longest First') lines.sort((a, b) => b.length - a.length);
    else lines.sort((a, b) => a.localeCompare(b));
    return lines.join('\n');
  });

  add('t9-strip-html', 'text', 'Strip HTML Tags', 'Extract clean plain text by stripping markup tags.', [
    { k: 't', label: 'HTML', type: 'textarea', val: '<h1>Hello</h1><p>Welcome to <b>SplitCraft</b>!</p>' }
  ], (v) => String(v.t || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

  add('t9-remove-extra-ws', 'text', 'Collapse Whitespace & Trim', 'Remove duplicate spaces, tabs, and blank lines.', [
    { k: 't', label: 'Text', type: 'textarea', val: '  hello    world  \n\n\n   foo   bar  ' }
  ], (v) => String(v.t || '').split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n'));

  add('t9-number-lines', 'text', 'Add Line Numbers', 'Prefix every line with a zero-padded or plain index.', [
    { k: 't', label: 'Lines', type: 'textarea', val: 'alpha\nbeta\ngamma' },
    { k: 'sep', label: 'Separator', type: 'text', val: '. ' }
  ], (v) => String(v.t || '').split(/\r?\n/).map((l, i) => `${i + 1}${v.sep || '. '}${l}`).join('\n'));

  add('t9-prefix-suffix', 'text', 'Add Prefix & Suffix to Lines', 'Wrap every line with custom prefix/suffix strings.', [
    { k: 't', label: 'Lines', type: 'textarea', val: 'item1\nitem2\nitem3' },
    { k: 'pre', label: 'Prefix', type: 'text', val: '"' },
    { k: 'suf', label: 'Suffix', type: 'text', val: '",' }
  ], (v) => String(v.t || '').split(/\r?\n/).map((l) => `${v.pre || ''}${l}${v.suf || ''}`).join('\n'));

  add('t9-word-freq', 'text', 'Word Frequency Counter', 'Rank top repeated words in a block of text.', [
    { k: 't', label: 'Text', type: 'textarea', val: 'code build ship code test ship code' }
  ], (v) => {
    const counts = {};
    for (const w of String(v.t || '').toLowerCase().match(/[a-z0-9]+/g) || []) counts[w] = (counts[w] || 0) + 1;
    const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 20);
    return rows.length ? rows.map(([w, c]) => `${w}: ${c}`).join('\n') : 'No words found.';
  });

  add('t9-extract-emails', 'text', 'Extract Emails from Text', 'Pull unique email addresses out of any pasted text.', [
    { k: 't', label: 'Source Text', type: 'textarea', val: 'Contact hello@example.com or support@airtap.ai (cc hello@example.com)' }
  ], (v) => {
    const m = Array.from(new Set(String(v.t || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []));
    return m.length ? `Found ${m.length} unique email(s):\n${m.join('\n')}` : 'No emails found.';
  });

  add('t9-extract-urls', 'text', 'Extract URLs from Text', 'Find unique HTTP/HTTPS links inside pasted text.', [
    { k: 't', label: 'Source Text', type: 'textarea', val: 'Docs: https://github.com and https://airtap.ai/help' }
  ], (v) => {
    const m = Array.from(new Set(String(v.t || '').match(/https?:\/\/[^\s"'<>)\]]+/gi) || []));
    return m.length ? `Found ${m.length} unique URL(s):\n${m.join('\n')}` : 'No URLs found.';
  });

  add('t9-extract-numbers', 'text', 'Extract Numbers & Sum', 'Pull all numbers out of text and calculate count, sum, and avg.', [
    { k: 't', label: 'Text', type: 'textarea', val: 'Order A: 450, Order B: 1200.50, Tax: 99.50' }
  ], (v) => {
    const m = (String(v.t || '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite);
    if (!m.length) return 'No numbers found.';
    const sum = m.reduce((a, b) => a + b, 0);
    return `Count: ${m.length}\nSum: ${fmt(sum, 4)}\nAvg: ${fmt(sum / m.length, 4)}\nValues: ${m.join(', ')}`;
  });

  // --- Encoding, Hashing & Formatting (15) ---
  add('d9-b64-enc', 'dev', 'Base64 Encode (UTF-8 Safe)', 'Encode any UTF-8 text to Base64 safely.', [
    { k: 't', label: 'Plain Text', type: 'textarea', val: 'Hello SplitCraft 🚀' }
  ], (v) => {
    const bytes = new TextEncoder().encode(String(v.t || ''));
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  });

  add('d9-b64-dec', 'dev', 'Base64 Decode (UTF-8 Safe)', 'Decode a Base64 string back to plain UTF-8 text.', [
    { k: 't', label: 'Base64', type: 'textarea', val: 'SGVsbG8gU3BsaXRDcmFmdA==' }
  ], (v) => {
    try {
      const bin = atob(String(v.t || '').trim().replace(/\s+/g, ''));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return new TextDecoder().decode(bytes);
    } catch { return 'Invalid Base64 string.'; }
  });

  add('d9-url-enc', 'dev', 'URL Encode / Decode', 'Percent-encode or decode URI components.', [
    { k: 't', label: 'Input', type: 'textarea', val: 'https://example.com/search?q=hello world&page=2' },
    { k: 'mode', label: 'Mode', type: 'select', opts: ['Encode Component', 'Decode Component'], val: 'Encode Component' }
  ], (v) => {
    try { return v.mode === 'Decode Component' ? decodeURIComponent(String(v.t || '')) : encodeURIComponent(String(v.t || '')); }
    catch { return 'Malformed URI sequence.'; }
  });

  add('d9-html-esc', 'dev', 'HTML Entity Escape / Unescape', 'Safely escape or unescape HTML special characters.', [
    { k: 't', label: 'Input', type: 'textarea', val: '<div class="x">A & B</div>' },
    { k: 'mode', label: 'Mode', type: 'select', opts: ['Escape', 'Unescape'], val: 'Escape' }
  ], (v) => {
    const s = String(v.t || '');
    if (v.mode === 'Unescape') return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  });

  add('d9-rot13', 'dev', 'ROT13 Cipher', 'Encode or decode text using ROT13 letter rotation.', [
    { k: 't', label: 'Text', type: 'textarea', val: 'Hello World!' }
  ], (v) => String(v.t || '').replace(/[a-zA-Z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  }));

  add('d9-caesar', 'dev', 'Caesar Cipher (Custom Shift)', 'Shift letters forward or backward by 1–25.', [
    { k: 't', label: 'Text', type: 'textarea', val: 'SplitCraft' },
    { k: 'shift', label: 'Shift (-25 to 25)', type: 'number', val: 3 }
  ], (v) => {
    const sh = ((Math.round(num(v.shift)) % 26) + 26) % 26;
    return String(v.t || '').replace(/[a-zA-Z]/g, (c) => {
      const base = c <= 'Z' ? 65 : 97;
      return String.fromCharCode(((c.charCodeAt(0) - base + sh) % 26) + base);
    });
  });

  add('d9-text-binary', 'dev', 'Text to Binary (UTF-8 Bytes)', 'Convert string into space-separated 8-bit binary bytes.', [
    { k: 't', label: 'Text', type: 'text', val: 'Hi!' }
  ], (v) => Array.from(new TextEncoder().encode(String(v.t || ''))).map((b) => b.toString(2).padStart(8, '0')).join(' '));

  add('d9-binary-text', 'dev', 'Binary to Text', 'Convert 8-bit space-separated binary back into text.', [
    { k: 't', label: 'Binary Bytes', type: 'textarea', val: '01001000 01101001 00100001' }
  ], (v) => {
    const toks = String(v.t || '').trim().split(/\s+/).filter(Boolean);
    if (!toks.length) return '';
    if (toks.some((t) => !/^[01]{1,8}$/.test(t))) return 'Enter space-separated 8-bit binary values.';
    return new TextDecoder().decode(Uint8Array.from(toks.map((t) => parseInt(t, 2))));
  });

  add('d9-text-hex', 'dev', 'Text to Hex (UTF-8)', 'Convert text into hexadecimal byte pairs.', [
    { k: 't', label: 'Text', type: 'text', val: 'Hello' }
  ], (v) => Array.from(new TextEncoder().encode(String(v.t || ''))).map((b) => b.toString(16).padStart(2, '0')).join(' '));

  add('d9-json-minify', 'dev', 'JSON Minify & Key Count', 'Validate JSON, strip whitespace, and report byte savings.', [
    { k: 't', label: 'JSON', type: 'textarea', val: '{\n  "name": "SplitCraft",\n  "tools": 527\n}' }
  ], (v) => {
    const s = String(v.t || '').trim();
    if (!s) return 'Paste JSON input.';
    try {
      const obj = JSON.parse(s);
      const min = JSON.stringify(obj);
      return `Valid JSON ✓ (${s.length}B → ${min.length}B)\n\n${min}`;
    } catch (e) { return 'Invalid JSON: ' + e.message; }
  });

  add('d9-json-pretty', 'dev', 'JSON Prettifier (2/4 Spaces)', 'Format and indent JSON cleanly.', [
    { k: 't', label: 'JSON', type: 'textarea', val: '{"a":1,"b":[2,3],"c":{"ok":true}}' },
    { k: 'sp', label: 'Indent', type: 'select', opts: ['2', '4'], val: '2' }
  ], (v) => {
    const s = String(v.t || '').trim();
    if (!s) return 'Paste JSON input.';
    try { return JSON.stringify(JSON.parse(s), null, num(v.sp, 2)); }
    catch (e) { return 'Invalid JSON: ' + e.message; }
  });

  add('d9-json-csv', 'dev', 'JSON Array to CSV', 'Convert an array of flat JSON objects into CSV rows.', [
    { k: 't', label: 'JSON Array', type: 'textarea', val: '[{"name":"Asha","score":92},{"name":"Ravi","score":88}]' }
  ], (v) => {
    try {
      const arr = JSON.parse(String(v.t || ''));
      if (!Array.isArray(arr) || !arr.length) return 'Provide a non-empty JSON array of objects.';
      const cols = Array.from(new Set(arr.flatMap((o) => (o && typeof o === 'object') ? Object.keys(o) : [])));
      const esc = (x) => `"${String(x ?? '').replace(/"/g, '""')}"`;
      return [cols.join(','), ...arr.map((o) => cols.map((c) => esc(o?.[c])).join(','))].join('\n');
    } catch (e) { return 'Invalid JSON: ' + e.message; }
  });

  add('d9-csv-json', 'dev', 'CSV to JSON Array', 'Parse simple comma-separated rows with header into JSON.', [
    { k: 't', label: 'CSV', type: 'textarea', val: 'name,role,city\nAsha,Dev,Jaipur\nRavi,Design,Pune' }
  ], (v) => {
    const lines = String(v.t || '').trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return 'Enter header line + at least 1 data row.';
    const headers = lines[0].split(',').map((h) => h.trim());
    const out = lines.slice(1).map((line) => {
      const cells = line.split(',').map((c) => c.trim());
      const obj = {};
      headers.forEach((h, i) => { obj[h] = cells[i] ?? ''; });
      return obj;
    });
    return JSON.stringify(out, null, 2);
  });

  add('d9-csv-tsv', 'dev', 'CSV ↔ TSV Converter', 'Switch between comma-separated and tab-separated data.', [
    { k: 't', label: 'Input', type: 'textarea', val: 'a,b,c\n1,2,3' },
    { k: 'mode', label: 'Mode', type: 'select', opts: ['CSV → TSV', 'TSV → CSV'], val: 'CSV → TSV' }
  ], (v) => v.mode === 'TSV → CSV' ? String(v.t || '').replace(/\t/g, ',') : String(v.t || '').replace(/,/g, '\t'));

  add('d9-fnv1a-hash', 'dev', 'FNV-1a 32-bit Fast Hash', 'Generate deterministic FNV-1a checksum in hex & decimal.', [
    { k: 't', label: 'Input String', type: 'textarea', val: 'splitcraft-studio' }
  ], (v) => {
    let h = 0x811c9dc5;
    for (const b of new TextEncoder().encode(String(v.t || ''))) {
      h ^= b;
      h = Math.imul(h, 0x01000193);
    }
    const u = h >>> 0;
    return `HEX: 0x${u.toString(16).padStart(8, '0').toUpperCase()}\nDEC: ${u}`;
  });

  // --- Color & CSS Utilities (10) ---
  add('d9-hex-rgb', 'dev', 'HEX to RGB & HSL', 'Convert #RRGGBB hex color into RGB and HSL values.', [
    { k: 'hex', label: 'HEX Color', type: 'text', val: '#6C5CE7' }
  ], (v) => {
    let h = String(v.hex || '').trim().replace(/^#/, '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return 'Enter valid 3 or 6-digit hex (e.g. #6C5CE7).';
    const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
    const rn = r/255, gn = g/255, bn = b/255, mx = Math.max(rn,gn,bn), mn = Math.min(rn,gn,bn);
    let hue = 0, sat = 0, lit = (mx + mn) / 2;
    if (mx !== mn) {
      const d = mx - mn;
      sat = lit > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === rn) hue = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (mx === gn) hue = (bn - rn) / d + 2;
      else hue = (rn - gn) / d + 4;
      hue *= 60;
    }
    return `HEX: #${h.toUpperCase()}\nRGB: rgb(${r}, ${g}, ${b})\nHSL: hsl(${fmt(hue,0)}, ${fmt(sat*100,1)}%, ${fmt(lit*100,1)}%)`;
  });

  add('d9-rgb-hex', 'dev', 'RGB to HEX Converter', 'Convert R, G, B (0–255) into #RRGGBB.', [
    { k: 'r', label: 'R (0–255)', type: 'number', val: 108 },
    { k: 'g', label: 'G (0–255)', type: 'number', val: 92 },
    { k: 'b', label: 'B (0–255)', type: 'number', val: 231 }
  ], (v) => {
    const r = clamp(Math.round(num(v.r)), 0, 255);
    const g = clamp(Math.round(num(v.g)), 0, 255);
    const b = clamp(Math.round(num(v.b)), 0, 255);
    const hex = '#' + [r,g,b].map((x) => x.toString(16).padStart(2,'0')).join('').toUpperCase();
    return `HEX: ${hex}\nCSS: rgb(${r}, ${g}, ${b})`;
  });

  add('d9-rgb-cmyk', 'dev', 'RGB to CMYK (Print Color)', 'Convert screen RGB to print CMYK percentages.', [
    { k: 'r', label: 'R', type: 'number', val: 255 },
    { k: 'g', label: 'G', type: 'number', val: 100 },
    { k: 'b', label: 'B', type: 'number', val: 50 }
  ], (v) => {
    const r = clamp(num(v.r),0,255)/255, g = clamp(num(v.g),0,255)/255, b = clamp(num(v.b),0,255)/255;
    const k = 1 - Math.max(r, g, b);
    if (k === 1) return 'CMYK: 0%, 0%, 0%, 100%';
    return `CMYK: ${fmt((1-r-k)/(1-k)*100,1)}%, ${fmt((1-g-k)/(1-k)*100,1)}%, ${fmt((1-b-k)/(1-k)*100,1)}%, ${fmt(k*100,1)}%`;
  });

  add('d9-wcag-contrast', 'dev', 'WCAG Color Contrast Checker', 'Check AA/AAA readability ratio between two hex colors.', [
    { k: 'fg', label: 'Foreground HEX', type: 'text', val: '#FFFFFF' },
    { k: 'bg', label: 'Background HEX', type: 'text', val: '#1E293B' }
  ], (v) => {
    const lum = (hex) => {
      let h = String(hex || '').trim().replace(/^#/, '');
      if (h.length === 3) h = h.split('').map((c) => c + c).join('');
      if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
      const ch = [0,2,4].map((i) => {
        const s = parseInt(h.slice(i,i+2),16) / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126*ch[0] + 0.7152*ch[1] + 0.0722*ch[2];
    };
    const l1 = lum(v.fg), l2 = lum(v.bg);
    if (l1 === null || l2 === null) return 'Enter valid hex colors.';
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    return `Contrast Ratio: ${fmt(ratio, 2)} : 1\nAA Normal (≥4.5): ${ratio >= 4.5 ? 'PASS ✓' : 'FAIL'}\nAA Large (≥3.0): ${ratio >= 3 ? 'PASS ✓' : 'FAIL'}\nAAA Normal (≥7.0): ${ratio >= 7 ? 'PASS ✓' : 'FAIL'}`;
  });

  add('d9-px-rem', 'dev', 'CSS px ↔ rem / em Converter', 'Convert pixel sizes to rem using base root font size.', [
    { k: 'px', label: 'Pixels (px)', type: 'number', val: 24 },
    { k: 'base', label: 'Root Font (px)', type: 'number', val: 16 }
  ], (v) => {
    const base = num(v.base, 16) || 16;
    const px = num(v.px);
    return `${fmt(px, 2)}px = ${fmt(px / base, 4)}rem\nReverse: ${fmt(px, 2)}rem = ${fmt(px * base, 2)}px`;
  });

  add('d9-css-clamp', 'dev', 'CSS Fluid clamp() Generator', 'Generate responsive typography clamp(min, preferred, max).', [
    { k: 'minPx', label: 'Min Size (px)', type: 'number', val: 18 },
    { k: 'maxPx', label: 'Max Size (px)', type: 'number', val: 42 },
    { k: 'minVw', label: 'Min Viewport (px)', type: 'number', val: 360 },
    { k: 'maxVw', label: 'Max Viewport (px)', type: 'number', val: 1280 }
  ], (v) => {
    const mn = num(v.minPx), mx = num(v.maxPx), v1 = num(v.minVw, 360), v2 = num(v.maxVw, 1280);
    if (v2 === v1) return 'Min and max viewports must differ.';
    const slope = ((mx - mn) / (v2 - v1)) * 100;
    const intercept = (mn - (slope / 100) * v1) / 16;
    return `font-size: clamp(${fmt(mn/16,3)}rem, ${fmt(intercept,3)}rem + ${fmt(slope,3)}vw, ${fmt(mx/16,3)}rem);`;
  });

  add('d9-css-gradient', 'dev', 'CSS Linear Gradient Snippet', 'Generate ready-to-copy CSS background gradient rule.', [
    { k: 'deg', label: 'Angle (deg)', type: 'number', val: 135 },
    { k: 'c1', label: 'Color 1', type: 'text', val: '#6C5CE7' },
    { k: 'c2', label: 'Color 2', type: 'text', val: '#00CEC9' }
  ], (v) => `background: linear-gradient(${fmt(num(v.deg),0)}deg, ${String(v.c1||'#6C5CE7').trim()}, ${String(v.c2||'#00CEC9').trim()});`);

  add('d9-aspect-ratio', 'dev', 'Aspect Ratio & Resize Calculator', 'Find simplified ratio and proportional resized height.', [
    { k: 'w', label: 'Original Width', type: 'number', val: 1920 },
    { k: 'h', label: 'Original Height', type: 'number', val: 1080 },
    { k: 'nw', label: 'Target Width', type: 'number', val: 1280 }
  ], (v) => {
    const w = Math.max(1, Math.round(num(v.w))), h = Math.max(1, Math.round(num(v.h))), nw = Math.max(0, num(v.nw));
    const g = window.B9_HELPERS.gcd(w, h);
    return `Ratio: ${w/g} : ${h/g}\nAt width ${nw} → height ${fmt(nw * (h / w), 1)}`;
  });

  add('d9-border-radius', 'dev', 'CSS Box Shadow & Radius Helper', 'Generate clean dark/light UI card elevation snippet.', [
    { k: 'y', label: 'Offset Y (px)', type: 'number', val: 10 },
    { k: 'blur', label: 'Blur (px)', type: 'number', val: 30 },
    { k: 'rad', label: 'Radius (px)', type: 'number', val: 14 }
  ], (v) => `border-radius: ${fmt(num(v.rad),0)}px;\nbox-shadow: 0 ${fmt(num(v.y),0)}px ${fmt(num(v.blur),0)}px rgba(0, 0, 0, 0.25);`);

  add('d9-specificity', 'dev', 'CSS Selector Specificity', 'Estimate (IDs, Classes, Elements) specificity score.', [
    { k: 'sel', label: 'CSS Selector', type: 'text', val: '#nav .item.active a:hover' }
  ], (v) => {
    const s = String(v.sel || '');
    const ids = (s.match(/#[a-zA-Z_-][\w-]*/g) || []).length;
    const cls = (s.match(/\.[a-zA-Z_-][\w-]*/g) || []).length + (s.match(/\[[^\]]+\]/g) || []).length + (s.match(/:(?!:)[a-zA-Z-]+/g) || []).length;
    const els = (s.replace(/[#.:[][^\s>+~)]*/g, '').match(/\b[a-zA-Z][\w-]*/g) || []).length;
    return `Specificity: (${ids}, ${cls}, ${els})\nIDs: ${ids} | Classes/Attrs/Pseudo: ${cls} | Elements: ${els}`;
  });

  // --- Network, Time, Regex & Reference (20) ---
  add('d9-unix-date', 'dev', 'Unix Timestamp ↔ Date', 'Convert epoch seconds or milliseconds to ISO & local time.', [
    { k: 'ts', label: 'Unix Timestamp', type: 'number', val: 1798761600 }
  ], (v) => {
    const raw = num(v.ts);
    const ms = Math.abs(raw) > 1e12 ? raw : raw * 1000;
    const d = new Date(ms);
    if (isNaN(d.getTime())) return 'Invalid timestamp.';
    return `Seconds: ${Math.floor(ms / 1000)}\nISO UTC: ${d.toISOString()}\nLocal:   ${d.toString()}`;
  });

  add('d9-date-unix', 'dev', 'ISO Date to Unix Timestamp', 'Convert YYYY-MM-DD HH:MM to epoch seconds & ms.', [
    { k: 'dt', label: 'Date / ISO String', type: 'text', val: '2027-01-01T00:00:00Z' }
  ], (v) => {
    const d = new Date(String(v.dt || '').trim());
    if (isNaN(d.getTime())) return 'Enter a valid date (e.g. 2027-01-01T00:00:00Z).';
    return `Seconds: ${Math.floor(d.getTime() / 1000)}\nMilliseconds: ${d.getTime()}\nISO: ${d.toISOString()}`;
  });

  add('d9-cidr-calc', 'dev', 'IPv4 CIDR Subnet Calculator', 'Compute subnet mask, network, broadcast, and usable hosts.', [
    { k: 'cidr', label: 'CIDR (e.g. 192.168.1.0/24)', type: 'text', val: '192.168.1.0/24' }
  ], (v) => {
    const m = String(v.cidr || '').trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
    if (!m) return 'Format: 192.168.1.0/24';
    const oct = m.slice(1,5).map(Number), p = Number(m[5]);
    if (oct.some((x) => x > 255) || p < 0 || p > 32) return 'Invalid IP or prefix (0–32).';
    const ip = (((oct[0]<<24)|(oct[1]<<16)|(oct[2]<<8)|oct[3]) >>> 0);
    const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
    const net = (ip & mask) >>> 0, bcast = (net | (~mask >>> 0)) >>> 0;
    const dot = (n) => [24,16,8,0].map((s) => (n >>> s) & 255).join('.');
    const total = Math.pow(2, 32 - p);
    const usable = p >= 31 ? total : Math.max(0, total - 2);
    return `Network:   ${dot(net)}\nBroadcast: ${dot(bcast)}\nMask:      ${dot(mask)}\nTotal IPs: ${fmt(total, 0)} (Usable: ${fmt(usable, 0)})`;
  });

  add('d9-http-status', 'dev', 'HTTP Status Code Lookup', 'Look up standard HTTP status meaning by code.', [
    { k: 'code', label: 'Status Code', type: 'number', val: 404 }
  ], (v) => {
    const map = {200:'OK',201:'Created',204:'No Content',301:'Moved Permanently',302:'Found',304:'Not Modified',400:'Bad Request',401:'Unauthorized',403:'Forbidden',404:'Not Found',405:'Method Not Allowed',408:'Request Timeout',409:'Conflict',422:'Unprocessable Entity',429:'Too Many Requests',500:'Internal Server Error',502:'Bad Gateway',503:'Service Unavailable',504:'Gateway Timeout'};
    const c = Math.floor(num(v.code));
    return map[c] ? `${c} ${map[c]}` : `${c}: Unknown/custom code (2xx=OK, 3xx=Redirect, 4xx=Client Err, 5xx=Server Err)`;
  });

  add('d9-port-lookup', 'dev', 'Common Network Port Lookup', 'Quick reference for standard TCP/UDP service ports.', [
    { k: 'port', label: 'Port Number', type: 'number', val: 443 }
  ], (v) => {
    const map = {20:'FTP Data',21:'FTP Control',22:'SSH',23:'Telnet',25:'SMTP',53:'DNS',80:'HTTP',110:'POP3',143:'IMAP',443:'HTTPS',465:'SMTPS',587:'SMTP Submission',993:'IMAPS',3000:'Dev Server (Node/React)',3306:'MySQL',5173:'Vite Dev Server',5432:'PostgreSQL',6379:'Redis',8000:'HTTP Alt / Python',8080:'HTTP Proxy / Alt',27017:'MongoDB'};
    const p = Math.floor(num(v.port));
    return map[p] ? `Port ${p}: ${map[p]}` : `Port ${p}: Registered/dynamic port (not in top-21 list).`;
  });

  add('d9-mime-lookup', 'dev', 'File Extension to MIME Type', 'Get the standard MIME Content-Type for common extensions.', [
    { k: 'ext', label: 'Extension (e.g. .json)', type: 'text', val: '.json' }
  ], (v) => {
    const k = String(v.ext || '').trim().toLowerCase().replace(/^\./, '');
    const map = {html:'text/html',css:'text/css',js:'application/javascript',mjs:'application/javascript',json:'application/json',xml:'application/xml',txt:'text/plain',csv:'text/csv',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',gif:'image/gif',pdf:'application/pdf',zip:'application/zip',mp3:'audio/mpeg',wav:'audio/wav',mp4:'video/mp4',webm:'video/webm',wasm:'application/wasm',woff2:'font/woff2'};
    return map[k] ? `.${k} → ${map[k]}` : `.${k || '?'} → application/octet-stream (fallback)`;
  });

  add('d9-cron-explain', 'dev', 'Cron Expression Explainer', 'Human-readable summary of a 5-field cron schedule.', [
    { k: 'expr', label: 'Cron (m h dom mon dow)', type: 'text', val: '0 9 * * 1-5' }
  ], (v) => {
    const p = String(v.expr || '').trim().split(/\s+/);
    if (p.length !== 5) return 'Enter 5 space-separated fields: min hour day month weekday';
    return `Minute:  ${p[0]}\nHour:    ${p[1]}\nDay:     ${p[2]}\nMonth:   ${p[3]}\nWeekday: ${p[4]}\nPattern: Runs at ${p[1]}:${p[0].padStart(2,'0')} | dom=${p[2]} mon=${p[3]} dow=${p[4]}`;
  });

  add('d9-regex-test', 'dev', 'Regex Match Tester', 'Test a regular expression pattern and list all matches.', [
    { k: 'pat', label: 'Pattern (no slashes)', type: 'text', val: '\\b[a-z]{5}\\b' },
    { k: 'flags', label: 'Flags', type: 'text', val: 'gi' },
    { k: 'text', label: 'Sample Text', type: 'textarea', val: 'Quick brown jumps over rocks and builds clean tools' }
  ], (v) => {
    try {
      const f = String(v.flags || 'g').includes('g') ? String(v.flags || 'g') : String(v.flags || '') + 'g';
      const re = new RegExp(String(v.pat || ''), f);
      const m = String(v.text || '').match(re) || [];
      return `Matches (${m.length}): ${m.slice(0, 40).join(', ') || 'None'}`;
    } catch (e) { return 'Regex error: ' + e.message; }
  });

  add('d9-chmod-calc', 'dev', 'Linux chmod Octal ↔ Symbolic', 'Convert permissions like 755 to rwxr-xr-x.', [
    { k: 'oct', label: 'Octal (e.g. 755)', type: 'text', val: '755' }
  ], (v) => {
    const s = String(v.oct || '').trim();
    if (!/^[0-7]{3}$/.test(s)) return 'Enter 3 octal digits (e.g. 644, 755, 700).';
    const tri = (d) => ((d&4)?'r':'-') + ((d&2)?'w':'-') + ((d&1)?'x':'-');
    const sym = s.split('').map((c) => tri(Number(c))).join('');
    return `Octal: ${s}\nSymbolic: ${sym}\nCommand: chmod ${s} <file>`;
  });

  add('d9-jwt-decode', 'dev', 'JWT Header & Payload Decoder', 'Decode Base64URL JWT segments locally (no verification).', [
    { k: 'tok', label: 'JWT Token', type: 'textarea', val: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NSIsIm5hbWUiOiJEaXNoYW50IiwiaWF0IjoxNzAwMDAwMDAwfQ.signature' }
  ], (v) => {
    const parts = String(v.tok || '').trim().split('.');
    if (parts.length < 2) return 'Paste a valid 3-part JWT.';
    const dec = (s) => {
      const b = s.replace(/-/g,'+').replace(/_/g,'/');
      const pad = b + '='.repeat((4 - b.length % 4) % 4);
      return JSON.stringify(JSON.parse(atob(pad)), null, 2);
    };
    try { return `HEADER:\n${dec(parts[0])}\n\nPAYLOAD:\n${dec(parts[1])}`; }
    catch { return 'Could not decode JWT payload.'; }
  });

  add('d9-uuid-gen', 'dev', 'UUID v4 Batch Generator', 'Generate fresh random RFC 4122 v4 UUIDs locally.', [
    { k: 'n', label: 'Count (1–20)', type: 'number', val: 5 }
  ], (v) => {
    const n = clamp(Math.floor(num(v.n, 5)), 1, 20);
    const make = () => (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = Math.random() * 16 | 0;
          return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
        });
    return Array.from({ length: n }, make).join('\n');
  });

  add('d9-slug-clean', 'dev', 'SEO URL Slug Generator', 'Create clean lowercase hyphenated URL slugs.', [
    { k: 't', label: 'Page Title', type: 'text', val: '10 Best Free Browser Tools in 2027!' }
  ], (v) => String(v.t || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, ''));

  add('d9-reading-time', 'text', 'Reading & Speaking Time', 'Estimate article read time and video script speaking time.', [
    { k: 't', label: 'Script / Article', type: 'textarea', val: 'Paste any paragraph here to estimate how long it takes to read silently or speak aloud on camera.' }
  ], (v) => {
    const w = words(v.t).length;
    const ch = String(v.t || '').length;
    return `Words: ${w} | Characters: ${ch}\nSilent Read (220 wpm): ${fmt(w / 220, 2)} min (${Math.ceil(w / 220 * 60)}s)\nSpeaking (140 wpm): ${fmt(w / 140, 2)} min (${Math.ceil(w / 140 * 60)}s)`;
  });

  add('d9-query-parser', 'dev', 'URL Query String Parser', 'Inspect URL query parameters as clean JSON.', [
    { k: 'url', label: 'URL or Query', type: 'text', val: 'https://example.com/?utm_source=yt&page=2&sort=new' }
  ], (v) => {
    const raw = String(v.url || '').trim();
    const qs = raw.includes('?') ? raw.split('?')[1].split('#')[0] : raw;
    const sp = new URLSearchParams(qs);
    const obj = {};
    for (const [k, val] of sp.entries()) obj[k] = val;
    return Object.keys(obj).length ? JSON.stringify(obj, null, 2) : 'No query parameters found.';
  });

  add('d9-download-time', 'dev', 'Download / Upload Time Estimator', 'Calculate transfer time for a file size at your internet speed.', [
    { k: 'mb', label: 'File Size (MB)', type: 'number', val: 1024 },
    { k: 'mbps', label: 'Speed (Mbps)', type: 'number', val: 100 }
  ], (v) => {
    const mb = Math.max(0, num(v.mb)), mbps = num(v.mbps);
    if (mbps <= 0) return 'Speed must be > 0 Mbps.';
    const sec = (mb * 8) / mbps;
    return `Throughput: ${fmt(mbps / 8, 2)} MB/s\nTime: ${fmt(sec, 1)} sec (${fmt(sec / 60, 2)} min)`;
  });

  add('d9-semver-bump', 'dev', 'SemVer Version Bumper', 'Preview next major, minor, and patch semantic versions.', [
    { k: 'ver', label: 'Current Version', type: 'text', val: '2.8.0' }
  ], (v) => {
    const m = String(v.ver || '').trim().replace(/^v/, '').match(/^(\d+)\.(\d+)\.(\d+)/);
    if (!m) return 'Enter version like 2.8.0';
    const [maj, min, pat] = m.slice(1).map(Number);
    return `Patch: ${maj}.${min}.${pat + 1}\nMinor: ${maj}.${min + 1}.0\nMajor: ${maj + 1}.0.0`;
  });

  add('d9-md-table', 'dev', 'CSV to Markdown Table', 'Turn CSV rows into a clean GitHub Markdown table.', [
    { k: 't', label: 'CSV Input', type: 'textarea', val: 'Tool,Group,Status\nSIP Calc,Finance,Live\nCIDR Calc,Dev,Live' }
  ], (v) => {
    const lines = String(v.t || '').trim().split(/\r?\n/).filter(Boolean);
    if (!lines.length) return 'Enter CSV rows.';
    const rows = lines.map((l) => l.split(',').map((c) => c.trim()));
    const header = '| ' + rows[0].join(' | ') + ' |';
    const sep = '| ' + rows[0].map(() => '---').join(' | ') + ' |';
    const body = rows.slice(1).map((r) => '| ' + r.join(' | ') + ' |').join('\n');
    return [header, sep, body].filter(Boolean).join('\n');
  });

  add('d9-lorem-gen', 'text', 'Placeholder Text Generator', 'Generate clean sample paragraphs for UI mockups.', [
    { k: 'n', label: 'Paragraphs (1–6)', type: 'number', val: 2 }
  ], (v) => {
    const n = clamp(Math.floor(num(v.n, 2)), 1, 6);
    const p = 'SplitCraft Studio runs directly in your browser with zero uploads, fast local computation, and clean modular tools built for everyday creators and developers.';
    return Array.from({ length: n }, (_, i) => `Paragraph ${i + 1}: ${p}`).join('\n\n');
  });

  add('d9-env-mask', 'dev', '.env Secret Masker', 'Mask values in .env files before sharing logs or screenshots.', [
    { k: 't', label: '.env Content', type: 'textarea', val: 'API_KEY=sk-1234567890\nPORT=3000\nDB_URL=postgres://user:pass@host/db' }
  ], (v) => String(v.t || '').split(/\r?\n/).map((line) => {
    if (!line.trim() || line.trim().startsWith('#')) return line;
    const idx = line.indexOf('=');
    return idx === -1 ? line : `${line.slice(0, idx + 1)}********`;
  }).join('\n'));

  add('d9-diff-lines', 'dev', 'Line Set Diff (A vs B)', 'Show lines only in A, only in B, and shared in both.', [
    { k: 'a', label: 'List A', type: 'textarea', val: 'alpha\nbeta\ngamma' },
    { k: 'b', label: 'List B', type: 'textarea', val: 'beta\ngamma\ndelta' }
  ], (v) => {
    const A = new Set(String(v.a || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
    const B = new Set(String(v.b || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean));
    const onlyA = [...A].filter((x) => !B.has(x));
    const onlyB = [...B].filter((x) => !A.has(x));
    const both = [...A].filter((x) => B.has(x));
    return `Only A (${onlyA.length}): ${onlyA.join(', ') || 'None'}\nOnly B (${onlyB.length}): ${onlyB.join(', ') || 'None'}\nIn Both (${both.length}): ${both.join(', ') || 'None'}`;
  });
})();
