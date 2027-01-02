(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------------- shared local helpers ---------------- */
  const nf = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const a = Math.abs(r);
    if (a !== 0 && (a >= 1e15 || a < 1e-9)) return r.toExponential(4);
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const grp = (x) => {
    const r = Math.round(Number(x));
    if (!Number.isFinite(r)) return '0';
    return String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };
  const dec = (x, d = 1) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return '0';
    const neg = r < 0;
    const parts = Math.abs(r).toFixed(d).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + parts.join('.');
  };
  const pct = (x, d = 1) => (Number.isFinite(Number(x)) ? nf(Number(x) * 100, d) + '%' : 'n/a');
  const row = (cells, widths) => cells.map((c, i) => {
    const w = Math.abs(widths[i] || 12);
    const s = String(c == null ? '' : c);
    return widths[i] < 0 ? s.padEnd(w).slice(0, w) : s.padStart(w);
  }).join('  ').replace(/\s+$/, '');
  const head = (t) => t + '\n' + '='.repeat(Math.max(12, Math.min(String(t).length, 64)));
  const sub = (t) => t + '\n' + '-'.repeat(Math.max(8, Math.min(String(t).length, 64)));
  const kv = (k, val, w = 32) => {
    const lab = String(k);
    return (lab.length >= w ? lab + '  ' : lab.padEnd(w)) + String(val);
  };
  const bar = (f, width = 22) => {
    const x = clamp(Number(f) || 0, 0, 1);
    const n = Math.round(x * width);
    return '[' + '#'.repeat(n) + '.'.repeat(Math.max(0, width - n)) + ']';
  };
  const secs = (s) => {
    const t = Math.max(0, Math.round(Number(s) || 0));
    const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), q = t % 60;
    if (h > 0) return h + 'h ' + m + 'm ' + q + 's';
    if (m > 0) return m + 'm ' + q + 's';
    return q + 's';
  };
  const clean = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n');
  const F = (k, l, v) => ({ k, l, t: 'number', v: String(v) });
  const X = (k, l, v) => ({ k, l, t: 'text', v: String(v) });
  const TA = (k, l, v) => ({ k, l, t: 'textarea', v: String(v) });
  const SEL = (k, l, opts, v) => ({ k, l, t: 'select', v: String(v), opts, o: opts });

  const LETTER = /[0-9A-Za-z\u00C0-\u024F\u0370-\u03FF\u0400-\u04FF\u0900-\u097F]/;
  const stripEdges = (w) => {
    let s = String(w == null ? '' : w);
    let a = 0, b = s.length;
    while (a < b && !LETTER.test(s[a])) a++;
    while (b > a && !LETTER.test(s[b - 1])) b--;
    return s.slice(a, b);
  };
  const wordsOf = (s) => String(s == null ? '' : s).split(/\s+/).map(stripEdges).filter(Boolean);
  const sylOf = (w) => {
    const word = String(w == null ? '' : w).toLowerCase().replace(/[^a-z]/g, '');
    if (!word) return 0;
    if (word.length <= 3) return 1;
    let s = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const m = s.match(/[aeiouy]{1,2}/g);
    const n = m ? m.length : 1;
    return Math.max(1, n);
  };
  const ABBR = /(?:^|[\s(\[])(?:mr|mrs|ms|dr|prof|sr|jr|st|vs|etc|inc|ltd|co|no|fig|dept|est|approx|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec|e\.g|i\.e|u\.s|a\.m|p\.m)\.$/i;
  const sentencesOf = (s) => {
    const t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (!t) return [];
    const out = [];
    let buf = '';
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      buf += ch;
      if (ch === '.' || ch === '!' || ch === '?' || ch === '\u2026') {
        let j = i + 1;
        while (j < t.length && /["'\u201d\u2019)\]]/.test(t[j])) { buf += t[j]; j++; }
        const trimmed = buf.trim();
        const tail = trimmed.replace(/["'\u201d\u2019)\]]+$/, '');
        if (/[.!?]$/.test(tail) && ABBR.test(tail)) { i = j - 1; continue; }
        out.push(trimmed);
        buf = '';
        i = j - 1;
      }
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  };
  const clampDepth = (x, d) => Math.min(Math.max(1, Math.round(Number(x) || d)), 500);
  const uniq = (arr) => arr.filter((x, i) => arr.indexOf(x) === i);
  const STOP = ('a an and are as at be but by for from had has have he her his i if in into is it its me my no not of on or our so that the their them then there these they this to too up us was we were what when where which who will with you your yes do does did can could should would just than very also more most such only own same any each few own other some over under again further once here all both about above below off out now').split(' ');
  const mulberry = (seed) => {
    let a = (Number(seed) || 1) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const trunc = (s, n) => {
    const str = String(s == null ? '' : s);
    return str.length > n ? str.slice(0, Math.max(0, n - 1)) + '\u2026' : str;
  };
  const block = (s, marker) => String(s).split('\n').map((ln) => (marker || '  ') + ln).join('\n');
  const fmtBytes = (n) => {
    const b = Number(n);
    if (!Number.isFinite(b) || b < 0) return '0 B';
    if (b < 1024) return Math.round(b) + ' B';
    if (b < 1048576) return nf(b / 1024, 1) + ' KB';
    return nf(b / 1048576, 2) + ' MB';
  };

  /* ======================= 1. Text to SQL List ======================= */
  add({
    id: 'text-to-sql-list-converter',
    name: 'Text to SQL List Converter',
    group: 'Text Modification Tools',
    desc: 'Turn one-item-per-line text into a safely quoted, escaped SQL IN-list with optional trimming, de-duplication, casing and sorting.',
    fields: [
      TA('text', 'Items (one per line)', "apple\nbanana\ncherry pie\nO'Brien\n42"),
      SEL('quote', 'Quoting style', ['single', 'double', 'none'], 'single'),
      SEL('trim', 'Trim each line', ['yes', 'no'], 'yes'),
      SEL('dedupe', 'Remove duplicates', ['yes', 'no'], 'yes'),
      SEL('casing', 'Case handling', ['none', 'lower', 'upper'], 'none'),
      SEL('sort', 'Sort items', ['none', 'asc', 'desc'], 'none'),
    ],
    run(v) {
      const q = String(v.quote || 'single');
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste one item per line to build an SQL IN-list.';
      let items = raw.split('\n')
        .map((s) => (v.trim === 'yes' ? s.trim() : s.replace(/\s+$/, '')))
        .filter((s) => s.length > 0);
      const before = items.length;
      if (v.casing === 'lower') items = items.map((s) => s.toLowerCase());
      if (v.casing === 'upper') items = items.map((s) => s.toUpperCase());
      const seen = new Set();
      const kept = [];
      items.forEach((s) => {
        const key = s.toLowerCase();
        if (v.dedupe === 'yes' && seen.has(key)) return;
        seen.add(key);
        kept.push(s);
      });
      items = kept;
      if (v.sort === 'asc') items = items.slice().sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
      if (v.sort === 'desc') items = items.slice().sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
      if (!items.length) return 'Nothing usable found - the input contained only whitespace.';
      const quoteOne = (s) => {
        if (q === 'single') return "'" + s.replace(/'/g, "''") + "'";
        if (q === 'double') return '"' + s.replace(/"/g, '""') + '"';
        return s;
      };
      const quoted = items.map(quoteOne);
      const risky = q === 'none' ? items.filter((s) => /[\s,'"()\\;]/.test(s)) : [];
      const numeric = items.filter((s) => /^-?\d+(?:\.\d+)?$/.test(s)).length;
      const listText = quoted.join(', ');
      const out = [];
      out.push(head('SQL IN-list'));
      out.push(kv('Lines read', grp(before)));
      out.push(kv('Items in list', grp(items.length)));
      if (before !== items.length) out.push(kv('Duplicates dropped', grp(before - items.length)));
      out.push(kv('Quoting', q === 'none' ? 'none (raw)' : q === 'single' ? "single quotes ''" : 'double quotes ""'));
      out.push(kv('Numeric-looking items', grp(numeric) + ' of ' + grp(items.length)));
      out.push(kv('List length', grp(listText.length) + ' characters'));
      out.push('');
      out.push(sub('Values'));
      items.slice(0, 25).forEach((s, i) => out.push(String(i + 1).padStart(3) + '. ' + trunc(quoteOne(s), 90)));
      if (items.length > 25) out.push('     ... ' + grp(items.length - 25) + ' more values');
      out.push('');
      out.push(sub('Ready to paste'));
      out.push('WHERE your_column IN (');
      if (listText.length <= 700) {
        out.push(block(listText, '  '));
      } else {
        const wrapped = [];
        let line = '';
        quoted.forEach((s) => {
          if (line.length + s.length + 2 > 70) { wrapped.push(line.replace(/,\s*$/, '')); line = ''; }
          line += s + ', ';
        });
        if (line) wrapped.push(line.replace(/,\s*$/, ''));
        wrapped.slice(0, 30).forEach((l, i) => out.push('  ' + l + (i === wrapped.length - 1 ? '' : ',')));
        if (wrapped.length > 30) out.push('  -- ... list truncated in this preview, ' + grp(wrapped.length - 30) + ' more lines');
      }
      out.push(');');
      out.push('');
      out.push(sub('Notes'));
      out.push('- Inner quotes are doubled, which is the SQL standard for escaping.');
      if (risky.length) {
        out.push('- ' + grp(risky.length) + ' raw value(s) contain spaces, commas or quotes and will break an unquoted list:');
        risky.slice(0, 5).forEach((s) => out.push('    ' + trunc(s, 60)));
      } else {
        out.push('- No raw values contain characters that would break the list.');
      }
      if (items.length > 1000) out.push('- Very large lists can hit query-size limits; consider a temporary table or VALUES join.');
      out.push('- Bind parameters are still safer for runtime values; use this list for scripts and ad-hoc queries.');
      return out.join('\n');
    },
  });

  /* ======================= 2. Upside Down Text ======================= */
  const UD = {
    a: '\u0250', b: 'q', c: '\u0254', d: 'p', e: '\u01dd', f: '\u025f', g: '\u0183', h: '\u0265',
    i: '\u1d09', j: '\u027e', k: '\u029e', l: 'l', m: '\u026f', n: 'u', o: 'o', p: 'd', q: 'b',
    r: '\u0279', s: 's', t: '\u0287', u: 'n', v: '\u028c', w: '\u028d', x: 'x', y: '\u028e', z: 'z',
    A: '\u2200', B: '\u10412', C: '\u0186', D: '\u25d6', E: '\u018e', F: '\u2132', G: '\u2141', H: 'H',
    I: 'I', J: '\u017f', K: '\u22ca', L: '\u02e5', M: 'W', N: 'N', O: 'O', P: '\u0500', Q: '\u038c',
    R: '\u1d1a', S: 'S', T: '\u22a5', U: '\u2229', V: '\u039b', W: 'M', X: 'X', Y: '\u2144', Z: 'Z',
    0: '0', 1: '\u0196', 2: '\u1105', 3: '\u0190', 4: '\u3123', 5: '\u03db', 6: '9', 7: '\u3125', 8: '8', 9: '6',
    '.': '\u02d9', ',': "'", '?': '\u00bf', '!': '\u00a1', "'": ',', '"': '\u201e', '(': ')', ')': '(',
    '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '&': '\u214b', '_': '\u203e',
    ';': '\u061b', '\u201c': '\u201e', '\u201d': ',', '\u2018': ',', '\u2019': ',', '\u00ab': '\u00bb', '\u00bb': '\u00ab',
  };
  const UD_REV = {};
  Object.keys(UD).forEach((k) => { if (UD_REV[UD[k]] === undefined) UD_REV[UD[k]] = k; });
  const udFlip = (s, reverse) => {
    const mapped = Array.from(s).map((c) => (UD[c] !== undefined ? UD[c] : c)).join('');
    return reverse ? Array.from(mapped).reverse().join('') : mapped;
  };
  add({
    id: 'upside-down-text-generator',
    name: 'Upside Down Text Generator',
    group: 'Text Modification Tools',
    desc: 'Flip text 180 degrees with Unicode look-alike characters, and turn flipped text back into normal English.',
    fields: [
      TA('text', 'Text', 'Hello World! Are you upside down yet?'),
      SEL('dir', 'Direction', ['text to flipped', 'flipped to text'], 'text to flipped'),
      SEL('rev', 'Reverse letter order', ['yes', 'no'], 'yes'),
    ],
    run(v) {
      const raw = clean(v.text);
      const src = raw.replace(/\n+$/, '');
      if (!src.trim()) return 'Type some text to flip upside down.';
      const reverse = v.rev !== 'no';
      let result;
      let converted = 0;
      if (v.dir === 'flipped to text') {
        result = Array.from(src).map((c) => {
          const back = UD_REV[c];
          if (back !== undefined) { converted++; return back; }
          return c;
        }).join('');
        if (reverse) result = Array.from(result).reverse().join('');
      } else {
        const mapped = Array.from(src).map((c) => {
          if (UD[c] !== undefined) { converted++; return UD[c]; }
          return c;
        }).join('');
        result = reverse ? Array.from(mapped).reverse().join('') : mapped;
      }
      const total = Array.from(src).filter((c) => c.trim()).length;
      const out = [];
      out.push(head('Upside down text'));
      out.push(kv('Direction', v.dir === 'flipped to text' ? 'flipped to normal' : 'normal to flipped'));
      out.push(kv('Letter order', reverse ? 'reversed' : 'kept as typed'));
      out.push(kv('Characters mapped', grp(converted) + ' of ' + grp(total)));
      out.push(kv('Coverage', pct(converted / Math.max(1, total))));
      out.push('');
      out.push(sub('Result'));
      out.push(result);
      out.push('');
      out.push(sub('Original'));
      out.push(src.length > 400 ? trunc(src, 400) : src);
      out.push('');
      out.push(sub('Notes'));
      out.push('- Flipping reverses the line order of a multi-line input when reversal is on.');
      if (converted === 0) out.push('- No flippable characters were found; try plain letters and digits.');
      out.push('- Some fonts render these Unicode look-alikes unevenly, so check on the target platform.');
      out.push('- Accounts that disallow unusual characters may reject the flipped version.');
      return out.join('\n');
    },
  });

  /* ======================= 3. Whitespace Visualizer ======================= */
  const WS_NAMES = {
    '\u200b': 'zero-width space', '\u200c': 'zero-width non-joiner', '\u200d': 'zero-width joiner',
    '\ufeff': 'byte-order mark', '\u2060': 'word joiner', '\u00ad': 'soft hyphen',
  };
  add({
    id: 'whitespace-visualizer',
    name: 'Whitespace Visualizer',
    group: 'Text Modification Tools',
    desc: 'Reveal spaces, tabs, line breaks, non-breaking spaces, zero-width characters and trailing whitespace line by line.',
    fields: [
      TA('text', 'Text', "Line one ends with spaces   \n\tTab indented line\nNon\u00a0breaking\u00a0space here\nZero\u200bwidth character\nDouble  space inside\n\nTrailing tab\t"),
      SEL('mode', 'Display mode', ['markers', 'escape codes'], 'markers'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim() && !/[\t\u00a0\u200b]/.test(raw)) return 'Paste text to see its hidden whitespace.';
      const lines = raw.split('\n');
      const shown = (ln) => {
        if (v.mode === 'escape codes') {
          return ln.replace(/[ \t\u00a0\u200b\u200c\u200d\ufeff]/g, (c) => ({ ' ': '\\s', '\t': '\\t', '\u00a0': '\\u00a0', '\u200b': '\\u200b', '\u200c': '\\u200c', '\u200d': '\\u200d', '\ufeff': '\\ufeff' }[c] || c));
        }
        return ln.replace(/[ \t\u00a0\u200b\u200c\u200d\ufeff]/g, (c) => ({
          ' ': '\u00b7', '\t': '\u2192', '\u00a0': '\u2423', '\u200b': '\u27e6ZW\u27e7',
          '\u200c': '\u27e6ZWNJ\u27e7', '\u200d': '\u27e6ZWJ\u27e7', '\ufeff': '\u27e6BOM\u27e7',
        }[c] || c));
      };
      const counts = { space: 0, tab: 0, nbsp: 0, zero: 0, trailing: 0, leading: 0, blank: 0, doubleSpace: 0 };
      const flagged = [];
      lines.forEach((ln, i) => {
        const sp = (ln.match(/ /g) || []).length;
        const tb = (ln.match(/\t/g) || []).length;
        const nb = (ln.match(/\u00a0/g) || []).length;
        const zw = (ln.match(/[\u200b\u200c\u200d\ufeff\u2060\u00ad]/g) || []).length;
        counts.space += sp;
        counts.tab += tb;
        counts.nbsp += nb;
        counts.zero += zw;
        if (sp > 1) counts.doubleSpace += (ln.match(/ {2,}/g) || []).length;
        if (!ln.trim()) counts.blank++;
        const trail = /[ \t\u00a0]+$/.test(ln) && ln.trim().length > 0;
        const lead = /^[ \t\u00a0]+/.test(ln) && ln.trim().length > 0;
        if (trail) counts.trailing++;
        if (lead) counts.leading++;
        if (trail || lead || zw || nb || tb) flagged.push(i + 1);
      });
      const out = [];
      out.push(head('Whitespace report'));
      out.push(kv('Lines', grp(lines.length)));
      out.push(kv('Normal spaces', grp(counts.space)));
      out.push(kv('Tabs', grp(counts.tab)));
      out.push(kv('Non-breaking spaces', grp(counts.nbsp)));
      out.push(kv('Zero-width / invisible marks', grp(counts.zero)));
      out.push(kv('Lines with trailing space', grp(counts.trailing)));
      out.push(kv('Lines with leading indent', grp(counts.leading)));
      out.push(kv('Blank lines', grp(counts.blank)));
      out.push(kv('Runs of 2+ spaces', grp(counts.doubleSpace)));
      out.push('');
      out.push(sub('Visible text (line end marked as \u00b6 or escapes)'));
      const limit = 60;
      lines.slice(0, limit).forEach((ln, i) => {
        out.push(String(i + 1).padStart(3) + ' | ' + shown(ln) + (v.mode === 'escape codes' ? '\\n' : '\u00b6'));
      });
      if (lines.length > limit) out.push('    | ... ' + grp(lines.length - limit) + ' more lines not shown');
      out.push('');
      out.push(sub('Lines needing attention'));
      if (!flagged.length) {
        out.push('None - no tabs, non-breaking spaces, zero-width marks, leading indent or trailing spaces.');
      } else {
        out.push('Line numbers: ' + flagged.slice(0, 40).join(', ') + (flagged.length > 40 ? ' ...' : ''));
        out.push('Typical causes: copied web text (non-breaking space), pasted code (tabs),');
        out.push('invisible characters left by rich-text editors or copy-protection tricks.');
      }
      out.push('');
      out.push(sub('Fix suggestions'));
      if (counts.trailing || counts.nbsp || counts.doubleSpace) out.push('- Run a trim + collapse-spaces pass before importing into a CMS or database.');
      if (counts.zero) out.push('- Strip zero-width characters before comparing strings or indexing in a search engine.');
      if (counts.tab) out.push('- Replace tabs with spaces if the destination uses fixed-width or CSS-based indentation.');
      if (!counts.trailing && !counts.zero && !counts.tab && !counts.nbsp) out.push('- Nothing urgent: the text is clean of invisible whitespace problems.');
      return out.join('\n');
    },
  });

  /* ======================= 6. Zalgo Text ======================= */
  const ZALGO = {
    up: [0x0300, 0x0301, 0x0302, 0x0303, 0x0304, 0x0305, 0x0306, 0x0307, 0x0308, 0x0309, 0x030a, 0x030b, 0x030c, 0x0311, 0x0313, 0x0316, 0x0317, 0x0318, 0x0319],
    down: [0x0316, 0x0317, 0x0318, 0x0319, 0x031a, 0x031c, 0x031d, 0x031e, 0x031f, 0x0320, 0x0324, 0x0325, 0x0326, 0x0329, 0x032a, 0x032b, 0x032c],
    mid: [0x0334, 0x0335, 0x0336, 0x0337, 0x0338, 0x0489],
  };

  /* ======================= 4. Wingdings Translator ======================= */
  const WD_KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
  const WD_PACKS = {
    dingbats: {
      label: 'classic dingbats',
      chars: ['\u2708', '\u2702', '\u260e', '\u2706', '\u2709', '\u270f', '\u2712', '\u270d', '\u261a', '\u261b',
        '\u261c', '\u261d', '\u261e', '\u261f', '\u263a', '\u263b', '\u2639', '\u270c', '\u270b', '\u270a',
        '\u270e', '\u2711', '\u2721', '\u2715', '\u2716', '\u2717'],
      digits: ['\u272a', '\u2733', '\u2734', '\u2735', '\u2736', '\u2737', '\u2738', '\u2739', '\u273a', '\u273b'],
    },
    shapes: {
      label: 'geometric shapes',
      chars: ['\u25b2', '\u25bc', '\u25c6', '\u25c7', '\u25a0', '\u25a1', '\u25cf', '\u25cb', '\u25d0', '\u25d1',
        '\u25d2', '\u25d3', '\u25d4', '\u25d5', '\u25d6', '\u25d7', '\u25e6', '\u25d8', '\u25d9', '\u25da',
        '\u25db', '\u25dc', '\u25dd', '\u25de', '\u25df', '\u25e0'],
      digits: ['\u2460', '\u2461', '\u2462', '\u2463', '\u2464', '\u2465', '\u2466', '\u2467', '\u2468', '\u2469'],
    },
  };
  const wdMap = (packKey) => {
    const pack = WD_PACKS[packKey] || WD_PACKS.dingbats;
    const map = {};
    WD_KEYS.forEach((k, i) => {
      map[k] = i < 26 ? pack.chars[i] : pack.digits[i - 26];
    });
    return map;
  };
  add({
    id: 'wingdings-translator',
    name: 'Wingdings Translator',
    group: 'Text Modification Tools',
    desc: 'Swap plain letters for a Wingdings-style symbol alphabet, read symbols back as English, and inspect the font codepoints.',
    fields: [
      TA('text', 'Text or symbols', 'Wingdings Secret Message 2027'),
      SEL('pack', 'Symbol alphabet', ['dingbats', 'shapes'], 'dingbats'),
      SEL('dir', 'Direction', ['text to symbols', 'symbols to text'], 'text to symbols'),
      SEL('style', 'Output style', ['symbols', 'font codepoints'], 'symbols'),
      SEL('chart', 'Show substitution chart', ['yes', 'no'], 'yes'),
    ],
    run(v) {
      const src = clean(v.text).replace(/\n+$/, '');
      if (!src.trim()) return 'Type a message to encode as symbols.';
      const packKey = WD_PACKS[v.pack] ? v.pack : 'dingbats';
      const map = wdMap(packKey);
      const rev = {};
      Object.keys(map).forEach((k) => { if (rev[map[k]] === undefined) rev[map[k]] = k; });
      const toText = v.dir === 'symbols to text';
      let converted = 0;
      let total = 0;
      const result = Array.from(src).map((c) => {
        if (!c.trim()) return c;
        total++;
        if (toText) {
          const back = rev[c];
          if (back !== undefined) { converted++; return back; }
          const upper = rev[String(c).toUpperCase()];
          if (upper !== undefined) { converted++; return upper.toLowerCase(); }
          return c;
        }
        const key = /[a-z]/.test(c) ? c.toUpperCase() : c;
        const sym = map[key];
        if (sym !== undefined) { converted++; return sym; }
        return c;
      }).join('');
      const codeStyle = v.style === 'font codepoints' && !toText;
      const codeLines = [];
      if (codeStyle) {
        const codes = Array.from(src).map((c) => {
          const cp = c.codePointAt(0);
          if (cp >= 0x20 && cp <= 0x7e) return 'U+' + (0xf000 + cp).toString(16).toUpperCase();
          return 'U+' + cp.toString(16).toUpperCase();
        });
        for (let i = 0; i < codes.length; i += 10) codeLines.push('  ' + codes.slice(i, i + 10).join(' '));
      }
      const out = [];
      out.push(head('Wingdings translator'));
      out.push(kv('Direction', toText ? 'symbols to text' : 'text to symbols'));
      out.push(kv('Alphabet', WD_PACKS[packKey].label));
      out.push(kv('Output', codeStyle ? 'font codepoints (Private Use Area)' : 'readable Unicode symbols'));
      out.push(kv('Characters swapped', grp(converted) + ' of ' + grp(total)));
      out.push(kv('Coverage', pct(converted / Math.max(1, total))));
      out.push('');
      if (codeStyle) {
        out.push(sub('Font codepoints (Wingdings encoding)'));
        out.push(codeLines.join('\n'));
        out.push('');
        out.push('Paste the original letters into Word or PowerPoint, select them and apply the');
        out.push('Wingdings font - each letter then shows the glyph stored at that codepoint.');
      } else {
        out.push(sub('Result'));
        out.push(result);
      }
      if (v.chart !== 'no') {
        out.push('');
        out.push(sub('Substitution chart'));
        const pack = WD_PACKS[packKey];
        const pairs = WD_KEYS.map((k, i) => k + ' ' + (i < 26 ? pack.chars[i] : pack.digits[i - 26]));
        for (let i = 0; i < pairs.length; i += 6) out.push('  ' + pairs.slice(i, i + 6).join('   '));
        out.push('');
        out.push('Font codepoint for a letter = U+F000 + its ASCII code, e.g. A (0x41) -> U+F041.');
      }
      out.push('');
      out.push(sub('Notes'));
      if (converted === 0) {
        out.push('- Nothing matched the alphabet: ' + (toText ? 'paste symbol characters from a Wingdings pack.' : 'use plain A-Z letters or digits 0-9.'));
      }
      out.push('- This is a fixed, documented symbol alphabet, not the byte output of the Microsoft font files.');
      out.push('- Symbols travel as ordinary Unicode text, so no font installation is needed to read them.');
      out.push('- For puzzles, print the chart as the decoder key.');
      return out.join('\n');
    },
  });

  /* ======================= 5. YAML Formatter / Validator ======================= */
  const yamlParse = (src) => {
    const errors = [];
    const warnings = [];
    const lines = [];
    clean(src).split('\n').forEach((ln, i) => {
      if (/^\s*$/.test(ln)) return;
      if (/^\s*#/.test(ln)) return;
      if (/^\t/.test(ln)) errors.push('Line ' + (i + 1) + ': tab character used for indentation (YAML requires spaces)');
      const m = ln.match(/^( *)/);
      const indent = m ? m[1].length : 0;
      const text = ln.slice(indent).replace(/\s+$/, '');
      if (!text) return;
      if (text === '---' || text === '...') return;
      lines.push({ indent, text, no: i + 1 });
    });
    if (!lines.length) return { errors: ['No YAML content found (only blank lines or comments).'], warnings, data: null };
    const expanded = [];
    lines.forEach((l) => {
      const mm = l.text.match(/^-\s+(?=[^\s#][^:]*:(\s|$))/);
      if (mm) {
        expanded.push({ indent: l.indent, text: '-', no: l.no });
        expanded.push({ indent: l.indent + 2, text: l.text.slice(mm[0].length), no: l.no });
      } else {
        expanded.push(l);
      }
    });
    const scalar = (s) => {
      const t = String(s).trim();
      if (!t) return '';
      if (/^'(.*)'$/.test(t)) return t.slice(1, -1).replace(/''/g, "'");
      if (/^"(.*)"$/.test(t)) {
        return t.slice(1, -1).replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
      }
      if (/^\[.*\]$/.test(t)) {
        const inner = t.slice(1, -1).trim();
        return inner ? inner.split(',').map((x) => scalar(x)).filter((x) => String(x).length > 0) : [];
      }
      if (/^\{.*\}$/.test(t)) {
        const obj = {};
        const inner = t.slice(1, -1).trim();
        if (inner) inner.split(',').forEach((p) => {
          const idx = p.indexOf(':');
          if (idx > 0) obj[p.slice(0, idx).trim()] = scalar(p.slice(idx + 1));
        });
        return obj;
      }
      if (/^(true|yes|on)$/i.test(t)) return true;
      if (/^(false|no|off)$/i.test(t)) return false;
      if (/^(null|~)$/i.test(t)) return null;
      if (/^-?\d+$/.test(t)) return parseInt(t, 10);
      if (/^-?(?:\d+\.\d*|\d*\.\d+)$/.test(t)) return parseFloat(t);
      return t.replace(/\s+#.*$/, '');
    };
    const isListLine = (l) => !!l && /^-(\s|$)/.test(l.text);
    let cur = 0;
    let keyCount = 0;
    let listCount = 0;
    let maxDepth = 0;
    const parseBlock = (minIndent, depth) => {
      if (cur >= expanded.length) return null;
      if (depth > 24) { errors.push('Nesting deeper than 24 levels near line ' + expanded[cur].no); return null; }
      const ind = expanded[cur].indent;
      if (ind < minIndent) return null;
      maxDepth = Math.max(maxDepth, depth);
      if (isListLine(expanded[cur])) {
        const arr = [];
        while (cur < expanded.length && expanded[cur].indent === ind && isListLine(expanded[cur])) {
          const rest = expanded[cur].text.replace(/^-\s?/, '');
          const no = expanded[cur].no;
          cur++;
          if (rest === '') {
            const nested = parseBlock(ind + 1, depth + 1);
            arr.push(nested === null ? null : nested);
          } else {
            arr.push(scalar(rest));
            while (cur < expanded.length && expanded[cur].indent > ind) {
              errors.push('Line ' + no + ': a list item cannot mix a scalar value with a nested block');
              cur++;
            }
          }
          listCount++;
        }
        return arr;
      }
      const obj = {};
      while (cur < expanded.length && expanded[cur].indent === ind && !isListLine(expanded[cur])) {
        const l = expanded[cur];
        const m = l.text.match(/^([^:#][^:]*):(?:[ ]+(.*))?$/);
        if (!m) {
          errors.push('Line ' + l.no + ': expected "key: value" but found "' + trunc(l.text, 40) + '"');
          cur++;
          continue;
        }
        const key = m[1].trim().replace(/^['"]|['"]$/g, '');
        const rest = m[2] === undefined ? '' : m[2];
        keyCount++;
        cur++;
        if (rest === '') {
          const nested = parseBlock(ind + 1, depth + 1);
          if (nested === null) { obj[key] = null; warnings.push('Line ' + l.no + ': key "' + trunc(key, 24) + '" has no value, stored as null'); }
          else obj[key] = nested;
        } else {
          obj[key] = scalar(rest);
          while (cur < expanded.length && expanded[cur].indent > ind) {
            warnings.push('Line ' + expanded[cur].no + ': deeper content after an inline value was ignored');
            cur++;
          }
        }
      }
      if (ind > minIndent && cur < expanded.length && expanded[cur].indent === ind) {
        // no-op guard
      }
      return obj;
    };
    const indentSeen = {};
    expanded.forEach((l) => { indentSeen[l.indent] = true; });
    const steps = Object.keys(indentSeen).map(Number).sort((a, b) => a - b);
    const gaps = [];
    for (let i = 1; i < steps.length; i++) if (steps[i] - steps[i - 1] !== steps[1] && steps[i] - steps[i - 1] > 1) gaps.push(steps[i] - steps[i - 1]);
    if (gaps.length) warnings.push('Inconsistent indentation widths detected (' + uniq(gaps).join(', ') + ' spaces in places)');
    const data = parseBlock(0, 1);
    if (cur < expanded.length) {
      errors.push('Line ' + expanded[cur].no + ': unexpected indentation - this line does not belong to the block above');
    }
    const outstanding = expanded.length - cur;
    if (outstanding > 0) warnings.push(grp(outstanding) + ' line(s) could not be attached to the structure');
    return { errors, warnings, data, keyCount, listCount, maxDepth: maxDepth };
  };
  const yamlScalarOut = (val) => {
    if (val === null || val === undefined) return 'null';
    if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'null';
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    const s = String(val);
    if (s === '') return "''";
    if (/^[\s]|[\s]$/.test(s) || /[:#\[\]{}&*!|>'"%@`]/.test(s) || /^(true|false|null|yes|no|on|off|~)$/i.test(s) || /^-?\d/.test(s)) {
      return "'" + s.replace(/'/g, "''") + "'";
    }
    return s;
  };
  const yamlEmit = (val, indent, step, lines, depth) => {
    const pad = ' '.repeat(indent);
    if (depth > 26) { lines.push(pad + '# nesting truncated'); return; }
    if (Array.isArray(val)) {
      if (!val.length) { lines.push(pad + '[]'); return; }
      val.forEach((item) => {
        if (item && typeof item === 'object') {
          if (Array.isArray(item) && !item.length) { lines.push(pad + '- []'); return; }
          if (!Array.isArray(item) && !Object.keys(item).length) { lines.push(pad + '- {}'); return; }
          lines.push(pad + '-');
          yamlEmit(item, indent + step, step, lines, depth + 1);
        } else {
          lines.push(pad + '- ' + yamlScalarOut(item));
        }
      });
      return;
    }
    if (val && typeof val === 'object') {
      const keys = Object.keys(val);
      if (!keys.length) { lines.push(pad + '{}'); return; }
      keys.forEach((k) => {
        const inner = val[k];
        if (inner && typeof inner === 'object' && (Array.isArray(inner) ? inner.length : Object.keys(inner).length)) {
          lines.push(pad + k + ':');
          yamlEmit(inner, indent + step, step, lines, depth + 1);
        } else if (inner && typeof inner === 'object') {
          lines.push(pad + k + ': ' + (Array.isArray(inner) ? '[]' : '{}'));
        } else {
          lines.push(pad + k + ': ' + yamlScalarOut(inner));
        }
      });
      return;
    }
    lines.push(pad + yamlScalarOut(val));
  };
  add({
    id: 'yaml-formatter-validator',
    name: 'YAML Formatter/Validator',
    group: 'Text Modification Tools',
    desc: 'Check pasted YAML for indentation and syntax problems, reformat it with a chosen indent, or convert it to JSON.',
    fields: [
      TA('text', 'YAML', "service:\n  name: splitcraft\n  ports:\n    - 8080\n    - 8443\n  env:\n    DEBUG: false\n    REGION: 'ap-south-1'\nreplicas: 3"),
      SEL('mode', 'Output', ['format', 'validate only', 'convert to JSON'], 'format'),
      SEL('indent', 'Indent width', ['2', '4'], '2'),
      SEL('sort', 'Sort keys', ['no', 'yes'], 'no'),
    ],
    run(v) {
      const src = clean(v.text);
      if (!src.trim()) return 'Paste YAML to validate or reformat.';
      const step = v.indent === '4' ? 4 : 2;
      const res = yamlParse(src);
      const out = [];
      out.push(head('YAML check'));
      out.push(kv('Status', res.errors.length ? 'INVALID - ' + res.errors.length + ' error(s)' : 'VALID'));
      out.push(kv('Keys', grp(res.keyCount || 0)));
      out.push(kv('List items', grp(res.listCount || 0)));
      out.push(kv('Maximum nesting', grp(res.maxDepth || 0) + ' level(s)'));
      out.push(kv('Non-blank content lines', grp(src.split('\n').filter((l) => l.trim()).length)));
      if (res.errors.length) {
        out.push('');
        out.push(sub('Errors'));
        res.errors.slice(0, 12).forEach((e) => out.push('- ' + e));
        if (res.errors.length > 12) out.push('- ... ' + grp(res.errors.length - 12) + ' more');
      }
      if (res.warnings.length) {
        out.push('');
        out.push(sub('Warnings'));
        res.warnings.slice(0, 10).forEach((w) => out.push('- ' + w));
        if (res.warnings.length > 10) out.push('- ... ' + grp(res.warnings.length - 10) + ' more');
      }
      out.push('');
      if (!res.data || typeof res.data !== 'object') {
        out.push(sub('Parsed result'));
        out.push(res.data === null ? 'Nothing could be parsed from this input.' : yamlScalarOut(res.data));
        out.push('');
        out.push('Fix the errors above and run again to see formatted output.');
        return out.join('\n');
      }
      const sortDeep = (obj) => {
        if (Array.isArray(obj)) return obj.map(sortDeep);
        if (obj && typeof obj === 'object') {
          const o = {};
          Object.keys(obj).sort().forEach((k) => { o[k] = sortDeep(obj[k]); });
          return o;
        }
        return obj;
      };
      const data = v.sort === 'yes' ? sortDeep(res.data) : res.data;
      if (v.mode === 'validate only') {
        out.push(sub('Structure summary'));
        out.push('Top-level keys: ' + (Array.isArray(data) ? 'root is a list with ' + data.length + ' item(s)' : Object.keys(data).join(', ')));
        out.push('Validation complete - switch the output option to format or convert to JSON.');
        return out.join('\n');
      }
      if (v.mode === 'convert to JSON') {
        let json;
        try { json = JSON.stringify(data, null, 2); } catch (e) { json = '// JSON conversion failed: ' + e.message; }
        out.push(sub('JSON'));
        out.push(json);
        return out.join('\n');
      }
      const lines = [];
      yamlEmit(data, 0, step, lines, 1);
      out.push(sub('Formatted YAML (' + step + '-space indent)'));
      out.push(lines.join('\n'));
      out.push('');
      out.push(sub('Notes'));
      if (JSON.stringify(data) !== JSON.stringify(yamlParse(lines.join('\n')).data)) {
        out.push('- Re-parsing the formatted output produced a different structure; check unusual quoting or multi-line strings.');
      } else {
        out.push('- Round-trip check passed: the formatted output parses back to the same structure.');
      }
      if (res.warnings.some((w) => /deeper|indentation/.test(w))) out.push('- Block scalars (| and >) and anchors are kept as plain text by this formatter.');
      out.push('- Tabs are never valid for YAML indentation; use spaces only.');
      return out.join('\n');
    },
  });
  add({
    id: 'zalgo-text-generator',
    name: 'Zalgo Text Generator',
    group: 'Text Modification Tools',
    desc: 'Add glitchy combining marks above, below and through letters at four intensity levels, with a reproducible seed.',
    fields: [
      TA('text', 'Text', 'Glitch mode engaged'),
      SEL('level', 'Intensity', ['light', 'medium', 'heavy', 'nightmare'], 'medium'),
      SEL('above', 'Marks above', ['yes', 'no'], 'yes'),
      SEL('below', 'Marks below', ['yes', 'no'], 'yes'),
      SEL('through', 'Marks through', ['yes', 'no'], 'no'),
      F('seed', 'Random seed', 7),
    ],
    run(v) {
      const src = clean(v.text).replace(/\n+$/, '');
      if (!src.trim()) return 'Type some text to corrupt.';
      const level = { light: 1, medium: 2, heavy: 4, nightmare: 8 }[String(v.level)] || 2;
      const useUp = v.above !== 'no';
      const useDown = v.below !== 'no';
      const useMid = v.through === 'yes';
      if (!useUp && !useDown && !useMid) return 'Pick at least one mark position (above, below or through).';
      const rnd = mulberry(Number(v.seed) || 1);
      const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
      let marks = 0;
      let outStr = '';
      Array.from(src).forEach((ch) => {
        outStr += ch;
        if (!/\S/.test(ch)) return;
        if (useUp) for (let i = 0; i < level; i++) { outStr += String.fromCharCode(pick(ZALGO.up)); marks++; }
        if (useMid) for (let i = 0; i < Math.max(1, Math.round(level / 2)); i++) { outStr += String.fromCharCode(pick(ZALGO.mid)); marks++; }
        if (useDown) for (let i = 0; i < level; i++) { outStr += String.fromCharCode(pick(ZALGO.down)); marks++; }
      });
      const chars = Array.from(src).length;
      const out = [];
      out.push(head('Zalgo text'));
      out.push(kv('Intensity', String(v.level) + ' (' + level + ' marks per position per character)'));
      out.push(kv('Positions used', [useUp ? 'above' : '', useMid ? 'through' : '', useDown ? 'below' : ''].filter(Boolean).join(', ')));
      out.push(kv('Visible characters', grp(chars)));
      out.push(kv('Combining marks added', grp(marks)));
      out.push(kv('Output code units', grp(outStr.length)));
      out.push(kv('Seed', String(Number(v.seed) || 1) + ' (same seed = same glitch)'));
      out.push('');
      out.push(sub('Result'));
      out.push(outStr);
      out.push('');
      out.push(sub('Warnings'));
      if (level >= 4) out.push('- Heavy stacking can exceed renderer limits; some apps show blank or clipped glyphs.');
      if (level >= 8) out.push('- Nightmare level may not render at all in mobile chat clients and can break line height.');
      out.push('- Avoid on form fields, passwords, or anything that must be searchable.');
      out.push('- Screen readers will skip the combining marks, so the plain text stays readable.');
      return out.join('\n');
    },
  });

  /* ======================= 7. Sort Lines Alphabetically ======================= */
  const naturalCmp = (a, b) => {
    const re = /(\d+|\D+)/g;
    const ax = String(a).match(re) || [];
    const bx = String(b).match(re) || [];
    for (let i = 0; i < Math.min(ax.length, bx.length); i++) {
      const an = /^\d+$/.test(ax[i]), bn = /^\d+$/.test(bx[i]);
      if (an && bn) {
        const d = parseInt(ax[i], 10) - parseInt(bx[i], 10);
        if (d !== 0) return d;
        if (ax[i].length !== bx[i].length) return ax[i].length - bx[i].length;
      } else if (ax[i] !== bx[i]) {
        return ax[i] < bx[i] ? -1 : 1;
      }
    }
    return ax.length - bx.length;
  };
  add({
    id: 'sort-lines-alphabetically',
    name: 'Sort Lines Alphabetically',
    group: 'Text Sorting Tools',
    desc: 'Sort a list with alphabetical, natural or numeric comparison, in either direction, with case, blank-line and duplicate options.',
    fields: [
      TA('text', 'Lines to sort', 'item 10\nitem 2\nItem 1\nbanana\nApple\nitem 3\nbanana'),
      SEL('mode', 'Comparison', ['alphabetical', 'natural', 'numeric', 'case-sensitive'], 'natural'),
      SEL('dir', 'Order', ['ascending', 'descending'], 'ascending'),
      SEL('blanks', 'Blank lines', ['remove', 'keep at end'], 'remove'),
      SEL('dedupe', 'Duplicates', ['keep', 'remove'], 'keep'),
      SEL('trim', 'Trim whitespace', ['yes', 'no'], 'yes'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste a list - one entry per line - to sort.';
      let lines = raw.split('\n');
      if (v.trim !== 'no') lines = lines.map((s) => s.trim());
      const before = lines.length;
      let blanks = 0;
      const nonBlank = [];
      lines.forEach((l) => { if (l === '') blanks++; else nonBlank.push(l); });
      let items = nonBlank;
      if (v.dedupe === 'remove') {
        const seen = new Set();
        items = items.filter((l) => {
          const k = l.toLowerCase();
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
      }
      const mode = String(v.mode || 'natural');
      const cmp = {
        alphabetical(a, b) { return a.localeCompare(b, undefined, { sensitivity: 'base' }); },
        natural(a, b) { return naturalCmp(a.toLowerCase(), b.toLowerCase()); },
        numeric(a, b) {
          const an = parseFloat((a.match(/-?\d+(?:\.\d+)?/) || [NaN])[0]);
          const bn = parseFloat((b.match(/-?\d+(?:\.\d+)?/) || [NaN])[0]);
          const av = Number.isFinite(an) ? an : Number.MAX_SAFE_INTEGER;
          const bv = Number.isFinite(bn) ? bn : Number.MAX_SAFE_INTEGER;
          return av === bv ? a.localeCompare(b) : av - bv;
        },
        'case-sensitive'(a, b) { return a < b ? -1 : a > b ? 1 : 0; },
      }[mode] || naturalCmp;
      const sorted = items.slice().sort(cmp);
      if (v.dir === 'descending') sorted.reverse();
      const removed = before - sorted.length;
      const out = [];
      out.push(head('Sorted lines'));
      out.push(kv('Lines in', grp(before)));
      out.push(kv('Lines out', grp(sorted.length)));
      if (removed) out.push(kv('Lines dropped', grp(removed) + ' (blanks or duplicates)'));
      out.push(kv('Comparison', mode));
      out.push(kv('Order', v.dir === 'descending' ? 'descending (Z to A)' : 'ascending (A to Z)'));
      out.push('');
      out.push(sub('Result'));
      const limit = 80;
      sorted.slice(0, limit).forEach((l, i) => out.push(String(i + 1).padStart(3) + '. ' + trunc(l, 110)));
      if (sorted.length > limit) out.push('     ... ' + grp(sorted.length - limit) + ' more lines not shown');
      if (!sorted.length) out.push('(no non-blank lines remained after cleanup)');
      out.push('');
      out.push(sub('Notes'));
      if (mode === 'natural') out.push('- Natural order compares digit runs as numbers, so item 2 comes before item 10.');
      if (mode === 'alphabetical') out.push('- Alphabetical order is accent-aware via localeCompare with base sensitivity.');
      if (mode === 'numeric') out.push('- Numeric order reads the first number in each line; lines without a number go last.');
      if (blanks) out.push('- ' + grp(blanks) + ' blank line(s) were ' + (v.blanks === 'keep at end' ? 'moved to the end.' : 'removed.'));
      if (v.dedupe === 'remove') out.push('- Duplicate removal is case-insensitive and keeps the first spelling seen.');
      return out.join('\n');
    },
  });

  /* ======================= 8. Sort Text By Length ======================= */
  add({
    id: 'sort-text-by-length',
    name: 'Sort Text By Length',
    group: 'Text Sorting Tools',
    desc: 'Order lines by character, non-space character or word count, longest first or shortest first, with the length shown beside each line.',
    fields: [
      TA('text', 'Lines', 'short\nA slightly longer line\nmid length\nTiny\nThis one is quite a bit longer than the rest of them'),
      SEL('metric', 'Length metric', ['characters', 'characters without spaces', 'words'], 'characters'),
      SEL('dir', 'Order', ['shortest first', 'longest first'], 'longest first'),
      SEL('dedupe', 'Duplicates', ['keep', 'remove'], 'keep'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste lines to sort by length.';
      const metric = String(v.metric || 'characters');
      const measure = (l) => {
        if (metric === 'words') return wordsOf(l).length;
        if (metric === 'characters without spaces') return l.replace(/\s/g, '').length;
        return Array.from(l).length;
      };
      let items = raw.split('\n').filter((l) => l.trim());
      if (!items.length) return 'The input only contains blank lines.';
      if (v.dedupe === 'remove') items = uniq(items);
      const rows = items.map((l) => ({ l, n: measure(l) }));
      rows.sort((a, b) => (a.n === b.n ? a.l.localeCompare(b.l) : a.n - b.n));
      if (v.dir !== 'shortest first') rows.reverse();
      const total = rows.reduce((s, r) => s + r.n, 0);
      const avg = total / rows.length;
      const out = [];
      out.push(head('Lines sorted by ' + metric));
      out.push(kv('Lines', grp(rows.length)));
      out.push(kv('Order', v.dir === 'shortest first' ? 'shortest first' : 'longest first'));
      out.push(kv('Total ' + metric, grp(total)));
      out.push(kv('Average per line', nf(avg, 2)));
      out.push(kv('Longest', nf(rows[0].n, 0) + ' (' + trunc(rows[0].l, 40) + ')'));
      out.push(kv('Shortest', nf(rows[rows.length - 1].n, 0) + ' (' + trunc(rows[rows.length - 1].l, 40) + ')'));
      out.push('');
      out.push(sub('Sorted list'));
      const limit = 70;
      rows.slice(0, limit).forEach((r, i) => {
        out.push(String(i + 1).padStart(3) + '. ' + String(r.n).padStart(4) + '  ' + trunc(r.l, 100));
      });
      if (rows.length > limit) out.push('     ... ' + grp(rows.length - limit) + ' more lines not shown');
      out.push('');
      out.push(sub('Length distribution'));
      const buckets = [[1, 10], [11, 20], [21, 40], [41, 80], [81, 160], [161, 100000]];
      buckets.forEach(([a, b]) => {
        const n = rows.filter((r) => r.n >= a && r.n <= b).length;
        out.push(kv((b >= 100000 ? '160+' : a + '-' + b) + ' ' + metric, bar(n / rows.length) + ' ' + grp(n)));
      });
      return out.join('\n');
    },
  });

  /* ======================= 9. AI Token Counter ======================= */
  const tokenEstimate = (text) => {
    const src = String(text || '');
    if (!src.trim()) return 0;
    const chunks = src.match(/[A-Za-z][A-Za-z']*|\d+|[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]|[^\sA-Za-z0-9]|\s+/g) || [];
    let tokens = 0;
    chunks.forEach((c) => {
      if (/^\s+$/.test(c)) { tokens += (c.match(/\n/g) || []).length * 0.6; return; }
      if (/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(c)) { tokens += 1; return; }
      if (/^[A-Za-z']+$/.test(c)) {
        const len = c.replace(/'/g, '').length;
        tokens += len <= 4 ? 1 : Math.ceil(len / 4.6);
        return;
      }
      if (/^\d+$/.test(c)) { tokens += Math.ceil(c.length / 3); return; }
      tokens += 1;
    });
    return Math.max(1, Math.round(tokens));
  };
  add({
    id: 'ai-token-counter',
    name: 'AI Token Counter',
    group: 'Text Statistics Tools',
    desc: 'Estimate prompt tokens for popular language models, compare model families and price the request per million tokens.',
    fields: [
      TA('text', 'Prompt or text', 'Write a product description for a stainless steel water bottle that keeps drinks cold for 24 hours, aimed at hikers in Rajasthan.'),
      SEL('model', 'Model family', ['gpt-4o (cl100k)', 'gpt-5 (o200k)', 'claude', 'gemini', 'llama 3'], 'gpt-4o (cl100k)'),
      F('price', 'Price per 1M input tokens (USD)', 0.15),
    ],
    run(v) {
      const src = clean(v.text);
      if (!src.trim()) return 'Paste text to estimate its token count.';
      const chars = Array.from(src).length;
      const words = wordsOf(src).length;
      const sents = sentencesOf(src).length;
      const base = tokenEstimate(src);
      const model = String(v.model || 'gpt-4o (cl100k)');
      const factor = { 'gpt-4o (cl100k)': 1, 'gpt-5 (o200k)': 0.95, claude: 1.03, gemini: 1.05, 'llama 3': 1.09 }[model];
      const f = Number.isFinite(factor) ? factor : 1;
      const tokens = Math.max(1, Math.round(base * f));
      const price = Number.isFinite(Number(v.price)) ? Number(v.price) : 0;
      const cost = (tokens / 1e6) * price;
      const cjk = (src.match(/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/g) || []).length;
      const out = [];
      out.push(head('Token estimate'));
      out.push(kv('Model family', model));
      out.push(kv('Characters', grp(chars)));
      out.push(kv('Words', grp(words)));
      out.push(kv('Sentences', grp(sents)));
      out.push('');
      out.push(sub('Estimates'));
      out.push(kv('Subword estimate (this tool)', grp(tokens) + ' tokens'));
      out.push(kv('Rule of thumb: chars / 4', grp(Math.ceil(chars / 4)) + ' tokens'));
      out.push(kv('Rule of thumb: words x 1.33', grp(Math.ceil(words * 1.33)) + ' tokens'));
      if (cjk) out.push(kv('CJK characters', grp(cjk) + ' (roughly one token each)'));
      out.push(kv('Context window share', pct(tokens / 128000, 2) + ' of a 128K window'));
      out.push('');
      out.push(sub('Same text in other model families'));
      const families = [['gpt-4o (cl100k)', 1], ['gpt-5 (o200k)', 0.95], ['claude', 1.03], ['gemini', 1.05], ['llama 3', 1.09]];
      families.forEach(([name, k]) => {
        out.push(kv(name, grp(Math.max(1, Math.round(base * k))) + ' tokens'));
      });
      out.push('');
      out.push(sub('Cost for this input'));
      out.push(kv('Assumed price', '$' + nf(price, 2) + ' per 1M input tokens'));
      out.push(kv('Cost', '$' + (cost < 0.01 ? cost.toFixed(6) : cost.toFixed(4))));
      out.push(kv('Tokens per US cent', price > 0 ? grp((0.01 / price) * 1e6) : 'price is zero'));
      out.push(kv('Text size', fmtBytes(new TextEncoder().encode(src).length)));
      out.push('');
      out.push(sub('Notes'));
      out.push('- These are estimates from subword heuristics, not a model tokenizer; expect +-10%.');
      out.push('- Code, URLs, names and non-Latin scripts tokenize less efficiently than prose.');
      out.push('- Output tokens are usually priced higher than input tokens - check the model price sheet.');
      return out.join('\n');
    },
  });

  /* ======================= 10. Headline Analyzer ======================= */
  const POWER_WORDS = ('free new proven secret ultimate best easy fast instantly guaranteed save results step guide checklist mistakes truth hidden powerful complete simple quick boost double grow win avoid stop underestimated essential advanced definitive').split(' ');
  const EMOTION_WORDS = ('amazing stunning love hate fear worry surprise shocking incredible brilliant awful perfect nightmare dream freedom relief joy angry frustrating exciting urgent danger safe').split(' ');
  add({
    id: 'headline-analyzer',
    name: 'Headline Analyzer',
    group: 'Text Statistics Tools',
    desc: 'Score a headline on length, word count, numbers, power words, keyword placement and sentiment, with concrete rewrite hints.',
    fields: [
      X('headline', 'Headline', '7 Proven Ways to Cut Your Electricity Bill This Summer'),
      X('keyword', 'Target keyword', 'electricity bill'),
    ],
    run(v) {
      const hl = clean(v.headline).trim();
      if (!hl) return 'Enter a headline to analyze.';
      const keyword = clean(v.keyword).trim();
      const chars = Array.from(hl).length;
      const words = wordsOf(hl);
      const wc = words.length;
      const lower = hl.toLowerCase();
      const kw = keyword.toLowerCase();
      const pw = uniq(words.map((w) => w.toLowerCase()).filter((w) => POWER_WORDS.indexOf(w) >= 0));
      const emo = uniq(words.map((w) => w.toLowerCase()).filter((w) => EMOTION_WORDS.indexOf(w) >= 0));
      const hasNumber = /\d/.test(hl);
      const hasPower = pw.length > 0;
      const isQuestion = /^(how|why|what|when|where|who|which|can|should|is|are|do|does)\b/i.test(hl);
      const isHowTo = /^how to\b/i.test(hl) || /\bhow to\b/i.test(hl);
      const kwPos = kw ? lower.indexOf(kw) : -1;
      const kwFront = kwPos >= 0 && wordsOf(hl.slice(0, kwPos)).length <= 2;
      const capsWords = words.filter((w) => w.length > 2 && w === w.toUpperCase() && /[A-Z]/.test(w)).length;
      const exclaim = (hl.match(/!/g) || []).length;
      const checks = [];
      const add3 = (label, ok, pts, max, note) => checks.push({ label, ok, pts, max, note });
      add3('Length 40-65 characters', chars >= 40 && chars <= 65, chars >= 40 && chars <= 65 ? 14 : chars < 40 ? 5 : 6, 14,
        chars > 65 ? 'Search results cut around 60 characters - you are ' + (chars - 65) + ' over.' : chars < 40 ? 'Room for ' + (40 - chars) + ' more characters of substance.' : 'Fits typical search and card widths.');
      add3('6-14 words', wc >= 6 && wc <= 14, wc >= 6 && wc <= 14 ? 12 : 4, 12, wc > 14 ? 'Trim ' + (wc - 14) + ' word(s) for scannability.' : wc < 6 ? 'Add a specific detail to sharpen the promise.' : 'Comfortable scanning length.');
      add3('Contains a number', hasNumber, hasNumber ? 12 : 0, 12, hasNumber ? 'Numbers set a concrete expectation.' : 'A number (7 ways, 24 hours, 3 steps) lifts click-through.');
      add3('Uses a power word', hasPower, hasPower ? Math.min(12, 6 + pw.length * 2) : 2, 12, hasPower ? 'Found: ' + pw.slice(0, 4).join(', ') : 'Try "proven", "complete", "free" or "simple" only where true.');
      if (kw) add3('Keyword near the front', kwFront, kwFront ? 14 : kwPos >= 0 ? 8 : 0, 14, kwPos < 0 ? 'The target keyword does not appear at all.' : kwFront ? 'Keyword sits in the first three words.' : 'Move "' + trunc(kw, 20) + '" earlier in the headline.');
      else add3('Target keyword set', false, 6, 14, 'Add a keyword to check placement and coverage.');
      add3('Emotional or benefit word', emo.length > 0, emo.length > 0 ? 8 : 0, 8, emo.length ? 'Found: ' + emo.slice(0, 3).join(', ') : 'Name the feeling or payoff, not just the topic.');
      add3('Question or how-to framing', isQuestion || isHowTo, isQuestion || isHowTo ? 8 : 0, 8, isQuestion || isHowTo ? 'Matches how people phrase searches.' : 'Consider a "How to" or question form if it suits the topic.');
      add3('No ALL-CAPS shouting', capsWords <= 1, capsWords <= 1 ? 6 : 0, 6, capsWords > 1 ? grp(capsWords) + ' shouted words - keep at most one.' : 'Normal casing keeps it readable.');
      add3('No repeated punctuation', exclaim <= 1, exclaim <= 1 ? 6 : 0, 6, exclaim > 1 ? 'Use a single exclamation mark at most.' : 'Clean punctuation.');
      const totalPts = checks.reduce((s, c) => s + c.pts, 0);
      const maxPts = checks.reduce((s, c) => s + (c.max || 14), 0);
      const score = clamp(Math.round((totalPts / Math.max(1, maxPts)) * 100), 0, 100);
      const grade = score >= 80 ? 'strong' : score >= 65 ? 'good' : score >= 45 ? 'workable' : 'weak';
      const out = [];
      out.push(head('Headline score'));
      out.push(hl);
      out.push('');
      out.push(kv('Score', grp(score) + '/100 (' + grade + ')'));
      out.push(kv('Characters', grp(chars) + (chars > 65 ? '  (over the 60-65 display limit)' : chars < 40 ? '  (on the short side)' : '  (good)')));
      out.push(kv('Words', grp(wc)));
      out.push(kv('Average word length', nf(wc ? words.join('').length / wc : 0, 2) + ' letters'));
      if (keyword) {
        out.push(kv('Keyword', keyword));
        out.push(kv('Keyword position', kwPos < 0 ? 'not found' : 'character ' + (kwPos + 1) + ', word ' + (wordsOf(hl.slice(0, kwPos)).length + 1)));
        out.push(kv('Keyword coverage', pct(kwPos < 0 ? 0 : kw.length / Math.max(1, chars)) + ' of headline characters'));
      }
      out.push('');
      out.push(sub('Checks'));
      checks.forEach((c) => {
        out.push((c.ok ? '[pass] ' : '[fix ] ') + c.label.padEnd(30) + ' ' + c.note);
      });
      out.push('');
      out.push(sub('Suggested rewrites'));
      const tips = [];
      if (!hasNumber) tips.push('Add a concrete number: "' + trunc(hl, 42) + ' in 3 steps" or "' + (wc + 2) + ' ways ..."');
      if (chars > 65) tips.push('Cut to about 60 characters: drop filler words such as "that", "really", "very".');
      if (chars < 40) tips.push('Add specificity - audience, timeframe or outcome.');
      if (!hasPower) tips.push('Swap a neutral verb for a benefit verb: cut, double, cut down, grow, save.');
      if (keyword && !kwFront) tips.push('Front-load the keyword: open with "' + trunc(keyword, 34) + '" and put the promise after it.');
      if (!isQuestion && !isHowTo) tips.push('Test a question form ("How", "Why", "What") so the headline matches how people search.');
      if (!tips.length) tips.push('No structural changes needed - test two versions on the same audience and keep the winner.');
      tips.forEach((t) => out.push('- ' + t));
      return out.join('\n');
    },
  });

  /* ======================= 11. Paragraph Counter ======================= */
  add({
    id: 'paragraph-counter',
    name: 'Paragraph Counter',
    group: 'Text Statistics Tools',
    desc: 'Count paragraphs, measure their length, and flag blocks that are too long or too short for comfortable reading.',
    fields: [
      TA('text', 'Text', "Airtap covers the everyday number work of a small business. It reads the numbers, answers the question and keeps a record.\n\nThe tools run in the browser, so nothing has to be installed. Results appear as you type and stay on your device.\n\nShort note.\n\nTeams that write for the web usually keep paragraphs to three or four sentences. Long unbroken blocks push readers away, while very short fragments can feel choppy when every single one is a single line."),
      SEL('split', 'Paragraph separator', ['blank line', 'single line break'], 'blank line'),
      SEL('speed', 'Reading speed (wpm)', ['200', '238', '300'], '238'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste text to count paragraphs.';
      const sep = v.split === 'single line break' ? /\n+/ : /\n\s*\n+/;
      const paras = raw.split(sep).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (!paras.length) return 'No paragraphs found - the input is empty.';
      const wc = paras.map((p) => wordsOf(p).length);
      const total = wc.reduce((s, n) => s + n, 0);
      const wpm = clampDepth(v.speed, 238);
      const avg = total / paras.length;
      const sorted = wc.slice().sort((a, b) => a - b);
      const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      const long = paras.filter((p, i) => wc[i] > 120).length;
      const short = paras.filter((p, i) => wc[i] < 12).length;
      const out = [];
      out.push(head('Paragraph report'));
      out.push(kv('Paragraphs', grp(paras.length)));
      out.push(kv('Words', grp(total)));
      out.push(kv('Sentences', grp(sentencesOf(raw).length)));
      out.push(kv('Characters', grp(Array.from(raw).length)));
      out.push(kv('Average words per paragraph', nf(avg, 1)));
      out.push(kv('Median words per paragraph', nf(median, 1)));
      out.push(kv('Shortest / longest', grp(sorted[0]) + ' / ' + grp(sorted[sorted.length - 1]) + ' words'));
      out.push(kv('Reading time', secs((total / wpm) * 60) + ' at ' + wpm + ' wpm'));
      out.push('');
      out.push(sub('Paragraph lengths'));
      paras.slice(0, 25).forEach((p, i) => {
        const n = wc[i];
        const tag = n > 120 ? 'long' : n < 12 ? 'short' : 'ok';
        out.push(String(i + 1).padStart(3) + '. ' + String(n).padStart(4) + ' words  ' + bar(Math.min(1, n / 120), 12) + ' ' + tag.padEnd(5) + ' ' + trunc(p, 52));
      });
      if (paras.length > 25) out.push('     ... ' + grp(paras.length - 25) + ' more paragraphs');
      out.push('');
      out.push(sub('Structure notes'));
      if (long) out.push('- ' + grp(long) + ' paragraph(s) run past 120 words; split them at a change of idea.');
      if (short) out.push('- ' + grp(short) + ' paragraph(s) run under 12 words; fine for emphasis, noisy if repeated.');
      if (!long && !short) out.push('- Every paragraph sits in a comfortable 12-120 word range.');
      if (avg > 100) out.push('- Average paragraph length is high for screen reading; aim for 40-80 words on the web.');
      if (paras.length === 1 && total > 150) out.push('- The whole text is a single block; add breaks every few sentences.');
      out.push('- One paragraph = one idea is the most reliable rule of thumb.');
      return out.join('\n');
    },
  });

  /* ======================= 12. Readability Score ======================= */
  const relIze = (words, sents, syls, chars, poly) => {
    const w = Math.max(1, words), s = Math.max(1, sents);
    const sylPerWord = syls / w;
    const wordsPerSent = w / s;
    const fre = 206.835 - 1.015 * wordsPerSent - 84.6 * sylPerWord;
    const fk = 0.39 * wordsPerSent + 11.8 * sylPerWord - 15.59;
    const fog = 0.4 * (wordsPerSent + 100 * (poly / w));
    const smog = 1.0430 * Math.sqrt(Math.max(0, 30 * (poly / s))) + 3.1291;
    const L = (chars / w) * 100;
    const S = (s / w) * 100;
    const cli = 0.0588 * L - 0.296 * S - 15.8;
    const ari = 4.71 * (chars / w) + 0.5 * wordsPerSent - 21.43;
    return { fre, fk, fog, smog, cli, ari, wordsPerSent, sylPerWord };
  };
  const freBand = (fre) => {
    if (fre >= 90) return 'Very easy - 5th grade';
    if (fre >= 80) return 'Easy - 6th grade';
    if (fre >= 70) return 'Fairly easy - 7th grade';
    if (fre >= 60) return 'Standard - 8th to 9th grade';
    if (fre >= 50) return 'Fairly difficult - 10th to 12th grade';
    if (fre >= 30) return 'Difficult - college level';
    if (fre >= 10) return 'Very difficult - graduate level';
    return 'Extremely difficult - specialist';
  };
  const gradeBand = (g) => {
    const x = Math.round(g);
    if (x <= 5) return 'grade 4-5 (children)';
    if (x <= 8) return 'grade 6-8 (middle school)';
    if (x <= 12) return 'grade 9-12 (high school)';
    if (x <= 16) return 'college';
    return 'postgraduate / specialist';
  };
  add({
    id: 'readability-score-calculator',
    name: 'Readability Score Calculator',
    group: 'Text Statistics Tools',
    desc: 'Calculate Flesch Reading Ease, Flesch-Kincaid, Gunning Fog, SMOG, Coleman-Liau and Automated Readability Index for any passage.',
    fields: [
      TA('text', 'Text', "Our support team answers questions about orders, refunds and delivery. Most questions take one working day to resolve. If you need an update, reply to the confirmation email and include your order number so we can find your record quickly."),
      SEL('audience', 'Intended audience', ['general public', 'business readers', 'students', 'technical readers'], 'general public'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste a passage to score its readability.';
      const ws = wordsOf(raw);
      const sents = sentencesOf(raw);
      if (!ws.length || !sents.length) return 'Not enough text: at least one full sentence with real words is needed.';
      const syls = ws.reduce((s, w) => s + sylOf(w), 0);
      const poly = ws.filter((w) => sylOf(w) >= 3).length;
      const letters = ws.join('').replace(/[^A-Za-z]/g, '').length;
      const m = relIze(ws.length, sents.length, syls, letters, poly);
      const fre = clamp(m.fre, 0, 121);
      const target = { 'general public': 60, 'business readers': 50, students: 45, 'technical readers': 30 }[String(v.audience)] || 60;
      const out = [];
      out.push(head('Readability scores'));
      out.push(kv('Words', grp(ws.length)));
      out.push(kv('Sentences', grp(sents.length)));
      out.push(kv('Syllables', grp(syls)));
      out.push(kv('Words per sentence', nf(m.wordsPerSent, 1)));
      out.push(kv('Syllables per word', nf(m.sylPerWord, 2)));
      out.push(kv('Polysyllabic words (3+)', grp(poly) + ' (' + pct(poly / ws.length) + ')'));
      out.push('');
      out.push(sub('Scores'));
      out.push(row(['Metric', 'Score', 'Means'], [-32, 8, -40]));
      out.push(row(['Flesch Reading Ease', nf(fre, 1), freBand(fre)], [-32, 8, -40]));
      out.push(row(['Flesch-Kincaid Grade', nf(clamp(m.fk, 0, 20), 1), gradeBand(m.fk)], [-32, 8, -40]));
      out.push(row(['Gunning Fog Index', nf(clamp(m.fog, 0, 20), 1), gradeBand(m.fog)], [-32, 8, -40]));
      out.push(row(['SMOG Index', nf(clamp(m.smog, 0, 20), 1), gradeBand(m.smog)], [-32, 8, -40]));
      out.push(row(['Coleman-Liau Index', nf(clamp(m.cli, 0, 20), 1), gradeBand(m.cli)], [-32, 8, -40]));
      out.push(row(['Automated Readability', nf(clamp(m.ari, 0, 20), 1), gradeBand(m.ari)], [-32, 8, -40]));
      const avgGrade = (clamp(m.fk, 0, 20) + clamp(m.fog, 0, 20) + clamp(m.smog, 0, 20) + clamp(m.cli, 0, 20)) / 4;
      out.push('');
      out.push(kv('Consensus grade level', nf(avgGrade, 1) + ' - ' + gradeBand(avgGrade)));
      out.push(kv('Target for ' + v.audience, 'Flesch ' + target + ' (currently ' + nf(fre, 0) + ')'));
      out.push(kv('Verdict', fre >= target ? 'easier than the target - fine for broad reach' : 'harder than the target - simplify'));
      out.push('');
      out.push(sub('Syllable and word load'));
      out.push(kv('Easy length (1 syllable)', grp(ws.filter((w) => sylOf(w) === 1).length)));
      out.push(kv('Two syllables', grp(ws.filter((w) => sylOf(w) === 2).length)));
      out.push(kv('Three syllables', grp(ws.filter((w) => sylOf(w) === 3).length)));
      out.push(kv('Four or more', grp(ws.filter((w) => sylOf(w) >= 4).length)));
      const longest = ws.slice().sort((a, b) => sylOf(b) - sylOf(a)).slice(0, 5);
      out.push(kv('Heaviest words', uniq(longest).join(', ') || 'none'));
      out.push('');
      out.push(sub('How to improve it'));
      if (m.wordsPerSent > 22) out.push('- Split sentences longer than about 20 words; current average is ' + nf(m.wordsPerSent, 1) + '.');
      if (m.sylPerWord > 1.7) out.push('- Swap Latinate words for shorter ones (utilise -> use, approximately -> about).');
      if (poly / ws.length > 0.2) out.push('- Too many three-syllable words (' + pct(poly / ws.length) + '); aim for under 20%.');
      if (sents.length < 3) out.push('- Scores are rough on very short text; test with the full page.');
      if (fre >= target) out.push('- The passage already reads more easily than the target audience needs.');
      out.push('- Read the top sentence aloud; if you run out of breath, it is too long.');
      return out.join('\n');
    },
  });

  /* ======================= 13. Sentence Counter ======================= */
  add({
    id: 'sentence-counter',
    name: 'Sentence Counter',
    group: 'Text Statistics Tools',
    desc: 'Count sentences with abbreviation-aware splitting, then report sentence types, lengths and any run-on sentences.',
    fields: [
      TA('text', 'Text', "Dr. Mehta ordered 40 units on Monday. They arrived on Thursday, two days early! Did the invoice match the packing list? It did. The team now plans a second order for next month."),
      SEL('list', 'Show each sentence', ['yes', 'no'], 'yes'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste text to count its sentences.';
      const sents = sentencesOf(raw);
      if (!sents.length) return 'No sentences found - try adding full stops, question marks or exclamation marks.';
      const lens = sents.map((s) => wordsOf(s).length);
      const total = lens.reduce((a, b) => a + b, 0);
      const q = sents.filter((s) => /\?\s*[")\u201d\u2019]*$/.test(s)).length;
      const ex = sents.filter((s) => /!\s*[")\u201d\u2019]*$/.test(s)).length;
      const decl = sents.length - q - ex;
      const longest = sents[lens.indexOf(Math.max.apply(null, lens))];
      const shortest = sents[lens.indexOf(Math.min.apply(null, lens))];
      const runOn = sents.filter((s) => wordsOf(s).length > 30).length;
      const out = [];
      out.push(head('Sentence count'));
      out.push(kv('Sentences', grp(sents.length)));
      out.push(kv('Words', grp(total)));
      out.push(kv('Average sentence length', nf(total / sents.length, 1) + ' words'));
      out.push(kv('Longest sentence', grp(Math.max.apply(null, lens)) + ' words'));
      out.push(kv('Shortest sentence', grp(Math.min.apply(null, lens)) + ' words'));
      out.push('');
      out.push(sub('By type'));
      out.push(kv('Statements', grp(decl)));
      out.push(kv('Questions', grp(q)));
      out.push(kv('Exclamations', grp(ex)));
      out.push(kv('Run-on (over 30 words)', grp(runOn)));
      out.push('');
      if (v.list !== 'no') {
        out.push(sub('Sentences'));
        sents.slice(0, 30).forEach((s, i) => {
          out.push(String(i + 1).padStart(3) + '. ' + String(lens[i]).padStart(3) + 'w  ' + trunc(s, 88));
        });
        if (sents.length > 30) out.push('     ... ' + grp(sents.length - 30) + ' more');
        out.push('');
      }
      out.push(sub('Verdict'));
      out.push('- Longest: ' + trunc(longest, 80));
      out.push('- Shortest: ' + trunc(shortest, 80));
      if (runOn) out.push('- ' + grp(runOn) + ' sentence(s) exceed 30 words; consider splitting at the first comma.');
      if (sents.length > 3 && Math.max.apply(null, lens) / Math.max(1, total / sents.length) > 3) {
        out.push('- Length varies a lot, which reads lively but check the outliers for clarity.');
      }
      if (!/\.|\?|!/.test(raw)) out.push('- No terminal punctuation was found; sentences were split on line breaks only.');
      out.push('- Abbreviations such as Dr., e.g. and Oct. are protected from splitting.');
      return out.join('\n');
    },
  });

  /* ======================= 14. Sentence Length Variance ======================= */
  add({
    id: 'sentence-length-variance-analyzer',
    name: 'Sentence Length Variance Analyzer',
    group: 'Text Statistics Tools',
    desc: 'Measure the rhythm of a passage: mean, median, variance, standard deviation and a histogram of sentence lengths.',
    fields: [
      TA('text', 'Text', "The order shipped on Tuesday. It reached the warehouse in Bhilwara two days later, wrapped in three layers of cardboard and strapped to a pallet that had clearly been reused many times before. Good. The team logged the delivery, photographed the pallet, and sent the supplier a short note asking for stronger packing next time. Done."),
      SEL('metric', 'Measure by', ['words', 'characters'], 'words'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste a passage to measure sentence rhythm.';
      const sents = sentencesOf(raw);
      if (!sents.length) return 'No sentences detected - add punctuation so sentences can be found.';
      const lens = sents.map((s) => (v.metric === 'characters' ? Array.from(s).length : wordsOf(s).length));
      const n = lens.length;
      const sum = lens.reduce((a, b) => a + b, 0);
      const mean = sum / n;
      const sorted = lens.slice().sort((a, b) => a - b);
      const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      const variance = lens.reduce((s, x) => s + Math.pow(x - mean, 2), 0) / n;
      const sd = Math.sqrt(variance);
      const cv = mean > 0 ? sd / mean : 0;
      const unit = v.metric === 'characters' ? 'characters' : 'words';
      const verdict = cv < 0.2 ? 'very uniform - risks sounding flat' : cv < 0.35 ? 'fairly even' : cv < 0.55 ? 'varied - natural rhythm' : 'highly varied - check for jarring jumps';
      const out = [];
      out.push(head('Sentence length variance'));
      out.push(kv('Sentences', grp(n)));
      out.push(kv('Total ' + unit, grp(sum)));
      out.push(kv('Mean length', nf(mean, 2) + ' ' + unit));
      out.push(kv('Median length', nf(median, 1) + ' ' + unit));
      out.push(kv('Variance', nf(variance, 2)));
      out.push(kv('Standard deviation', nf(sd, 2) + ' ' + unit));
      out.push(kv('Coefficient of variation', nf(cv, 3) + ' (' + pct(cv) + ')'));
      out.push(kv('Range', grp(sorted[0]) + ' to ' + grp(sorted[n - 1]) + ' ' + unit));
      out.push(kv('Interquartile range', grp(Math.round(sorted[Math.floor(n * 0.75)] - sorted[Math.floor(n * 0.25)])) + ' ' + unit));
      out.push('');
      out.push(sub('Rhythm verdict'));
      out.push(verdict.charAt(0).toUpperCase() + verdict.slice(1) + '.');
      out.push('');
      out.push(sub('Distribution'));
      if (n > 0) {
        const lo = sorted[0], hi = sorted[n - 1];
        const span = Math.max(1, hi - lo);
        const bins = 6;
        const counts = new Array(bins).fill(0);
        lens.forEach((x) => { counts[Math.min(bins - 1, Math.floor(((x - lo) / span) * bins))]++; });
        counts.forEach((c, i) => {
          const a = Math.round(lo + (span * i) / bins);
          const b = Math.round(lo + (span * (i + 1)) / bins);
          const label = i === bins - 1 ? a + '+' : a + '-' + Math.max(a, b - 1);
          out.push(kv(label + ' ' + unit, bar(c / n) + ' ' + grp(c)));
        });
      }
      out.push('');
      out.push(sub('Notable sentences'));
      const byLen = sents.map((s, i) => ({ s, n: lens[i] })).sort((a, b) => b.n - a.n);
      out.push('Longest:  ' + grp(byLen[0].n) + ' ' + unit + ' - ' + trunc(byLen[0].s, 70));
      const shortN = byLen[byLen.length - 1].n;
      out.push('Shortest: ' + grp(shortN) + ' ' + (shortN === 1 && unit === 'words' ? 'word' : unit) + ' - ' + trunc(byLen[byLen.length - 1].s, 70));
      const outliers = lens.filter((x) => Math.abs(x - mean) > 2 * sd).length;
      out.push('Outside two standard deviations: ' + grp(outliers) + ' sentence(s)');
      out.push('');
      out.push(sub('Notes'));
      if (n < 5) out.push('- Fewer than five sentences: variance numbers are indicative only.');
      out.push('- A coefficient of variation between 0.35 and 0.55 usually reads best.');
      out.push('- If every sentence is within a couple of words of the mean, vary one or two for emphasis.');
      return out.join('\n');
    },
  });

  /* ======================= 15. Speaking Time ======================= */
  add({
    id: 'speaking-time-calculator',
    name: 'Speaking Time Calculator',
    group: 'Text Statistics Tools',
    desc: 'Estimate how long a script takes to deliver at different speaking rates, with pauses, slide changes and rehearsal targets.',
    fields: [
      TA('text', 'Script or notes', "Good morning everyone, and thank you for joining. Today I want to show you three numbers that changed how we plan deliveries. The first is four hours: that is how much earlier the new route gets stock to the Bhilwara warehouse. The second is eleven percent, our drop in fuel cost. The third is two, the number of people who now run the whole schedule."),
      SEL('pace', 'Default pace', ['slow 110', 'conversational 130', 'presentation 150', 'brisk 170', 'fast 200'], 'presentation 150'),
      F('pause', 'Pause seconds per sentence', 1.5),
      F('slides', 'Slides (5 seconds each)', 6),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste a script to estimate speaking time.';
      const ws = wordsOf(raw);
      if (!ws.length) return 'No words found in the script.';
      const paceMap = { 'slow 110': 110, 'conversational 130': 130, 'presentation 150': 150, 'brisk 170': 170, 'fast 200': 200 };
      const wpm = paceMap[String(v.pace)] || 150;
      const sents = Math.max(1, sentencesOf(raw).length);
      const pauseEach = clamp(num(v.pause, 1.5), 0, 10);
      const slides = clamp(num(v.slides, 0), 0, 500);
      const speakSecs = (ws.length / wpm) * 60;
      const pauseSecs = pauseEach * sents;
      const slideSecs = slides * 5;
      const totalSecs = speakSecs + pauseSecs + slideSecs;
      const out = [];
      out.push(head('Speaking time'));
      out.push(kv('Words', grp(ws.length)));
      out.push(kv('Sentences', grp(sents)));
      out.push(kv('Speaking rate', wpm + ' words per minute'));
      out.push(kv('Pure speaking time', secs(speakSecs)));
      out.push(kv('Pauses', secs(pauseSecs) + ' (' + nf(pauseEach, 1) + 's x ' + sents + ' sentences)'));
      if (slides) out.push(kv('Slide changes', secs(slideSecs) + ' (' + grp(slides) + ' slides)'));
      out.push(kv('TOTAL', secs(totalSecs)));
      out.push(kv('In minutes', nf(totalSecs / 60, 2) + ' min'));
      out.push(kv('Rehearsal target (minus 10%)', secs(totalSecs * 0.9)));
      out.push('');
      out.push(sub('Same script at other paces'));
      [['slow 110', 110], ['conversational 130', 130], ['presentation 150', 150], ['brisk 170', 170], ['fast 200', 200]].forEach(([name, p]) => {
        const t = (ws.length / p) * 60 + pauseSecs + slideSecs;
        out.push(kv(name.padEnd(22), secs(t)));
      });
      out.push('');
      out.push(sub('Fit to a slot'));
      [5, 10, 15, 20, 30, 45].forEach((mins) => {
        const budget = mins * 60;
        const wordsFit = Math.max(0, Math.floor(((budget - pauseSecs - slideSecs) / 60) * wpm));
        out.push(kv(mins + '-minute slot', totalSecs <= budget ? grp(wordsFit) + ' words fits (you have ' + grp(ws.length) + ')' : 'over by ' + secs(totalSecs - budget) + '; cut to ' + grp(wordsFit) + ' words'));
      });
      out.push('');
      out.push(sub('Notes'));
      out.push('- Estimates assume no interruptions, questions or applause.');
      out.push('- Speaking rate drops when reading numbers, names and unfamiliar terms aloud.');
      if (totalSecs > 1800) out.push('- Long session: plan a break or a change of pace every 20 minutes.');
      if (ws.length / sents > 28) out.push('- Average sentence is long for speech; add full stops to give listeners air.');
      return out.join('\n');
    },
  });

  /* ======================= 16. Syllable Counter ======================= */
  add({
    id: 'syllable-counter',
    name: 'Syllable Counter',
    group: 'Text Statistics Tools',
    desc: 'Count syllables in text or word by word, with averages, polysyllable share and a syllable-count histogram.',
    fields: [
      TA('text', 'Text or word list', "Communication is complicated when documentation is unnecessarily elaborate. Simplify it."),
      SEL('view', 'Detail', ['summary', 'word list'], 'word list'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste text or a word list to count syllables.';
      const ws = wordsOf(raw);
      if (!ws.length) return 'No words found - use letters, not just punctuation or numbers.';
      const pairs = ws.map((w) => ({ w, s: sylOf(w) }));
      const total = pairs.reduce((a, b) => a + b.s, 0);
      const hist = [0, 0, 0, 0, 0, 0];
      pairs.forEach((p) => { hist[Math.min(5, p.s)]++; });
      const out = [];
      out.push(head('Syllable count'));
      out.push(kv('Words', grp(ws.length)));
      out.push(kv('Syllables', grp(total)));
      out.push(kv('Average per word', nf(total / ws.length, 2)));
      out.push(kv('Polysyllables (3+)', grp(pairs.filter((p) => p.s >= 3).length) + ' (' + pct(pairs.filter((p) => p.s >= 3).length / ws.length) + ')'));
      out.push(kv('Monosyllables', grp(hist[1]) + ' (' + pct(hist[1] / ws.length) + ')'));
      out.push(kv('Longest', pairs.slice().sort((a, b) => b.s - a.s)[0].w + ' (' + pairs.slice().sort((a, b) => b.s - a.s)[0].s + ')'));
      out.push('');
      out.push(sub('Distribution'));
      for (let i = 1; i <= 5; i++) {
        const n = hist[i];
        out.push(kv(i + (i === 5 ? '+ syllable' : ' syllable').padEnd(9) + '', bar(n / ws.length) + ' ' + grp(n)));
      }
      if (v.view !== 'summary') {
        out.push('');
        out.push(sub('Words by syllable count'));
        const uniqWords = [];
        const seen = new Set();
        pairs.forEach((p) => {
          const k = p.w.toLowerCase();
          if (!seen.has(k)) { seen.add(k); uniqWords.push(p); }
        });
        uniqWords.slice().sort((a, b) => b.s - a.s || a.w.localeCompare(b.w)).slice(0, 30).forEach((p) => {
          out.push('  ' + String(p.s).padStart(2) + '  ' + trunc(p.w, 40));
        });
        if (uniqWords.length > 30) out.push('  ... ' + grp(uniqWords.length - 30) + ' more unique words');
      }
      out.push('');
      out.push(sub('Uses'));
      out.push('- Haiku: 5 / 7 / 5. Tanka: 5 / 7 / 5 / 7 / 7.');
      out.push('- Flesch reading ease needs syllables per word; here it is ' + nf(total / ws.length, 2) + '.');
      out.push('- Names, acronyms and numbers follow letter-by-letter rules, so check them by ear.');
      return out.join('\n');
    },
  });

  /* ======================= 17. Typing Test ======================= */
  add({
    id: 'typing-test',
    name: 'Typing Test',
    group: 'Text Statistics Tools',
    desc: 'Compare a typed passage with the target text to get gross and net words per minute, accuracy, keystrokes and the first mismatch.',
    fields: [
      TA('target', 'Passage to type', 'The quick brown fox jumps over the lazy dog while the early bird catches the worm.'),
      TA('typed', 'What you typed', 'The quick brown fox jumps over the lazy dog while the early bird catches the worn.'),
      F('seconds', 'Time taken (seconds)', 42),
    ],
    run(v) {
      const target = clean(v.target);
      const typed = clean(v.typed);
      if (!target.trim()) return 'Provide the passage that was meant to be typed.';
      if (!typed.trim()) return 'Paste what was actually typed (or leave it blank until you finish).';
      const secsTaken = clamp(num(v.seconds, 60), 1, 7200);
      const minutes = secsTaken / 60;
      const tLen = Array.from(target).length;
      const yLen = Array.from(typed).length;
      let correct = 0;
      let firstBad = -1;
      const n = Math.max(tLen, yLen);
      for (let i = 0; i < n; i++) {
        if (target[i] !== undefined && target[i] === typed[i]) correct++;
        else if (firstBad < 0) firstBad = i;
      }
      const errors = Math.max(0, n - correct);
      const accuracy = n > 0 ? correct / n : 0;
      const grossWpm = (yLen / 5) / minutes;
      const netWpm = grossWpm - (errors / minutes);
      const cpm = yLen / minutes;
      const out = [];
      out.push(head('Typing test result'));
      out.push(kv('Time', secsTaken + 's (' + nf(minutes, 2) + ' min)'));
      out.push(kv('Characters typed', grp(yLen) + ' of ' + grp(tLen) + ' target'));
      out.push(kv('Correct characters', grp(correct)));
      out.push(kv('Errors', grp(errors)));
      out.push(kv('Accuracy', pct(accuracy, 2)));
      out.push('');
      out.push(sub('Speed'));
      out.push(kv('Gross WPM', nf(grossWpm, 1)));
      out.push(kv('Net WPM', nf(Math.max(0, netWpm), 1)));
      out.push(kv('Characters per minute', grp(cpm)));
      out.push(kv('Keystrokes (incl. errors)', grp(n)));
      out.push(kv('Level', netWpm >= 90 ? 'professional' : netWpm >= 60 ? 'above average' : netWpm >= 40 ? 'average' : netWpm >= 25 ? 'developing' : 'hunt and peck'));
      out.push('');
      if (firstBad >= 0) {
        const lo = Math.max(0, firstBad - 12);
        out.push(sub('First mismatch at character ' + (firstBad + 1)));
        out.push('  expected: ' + trunc(target.slice(lo, firstBad + 18), 60));
        out.push('  you typed: ' + trunc(typed.slice(lo, firstBad + 18), 60));
      } else if (tLen === yLen) {
        out.push(sub('No mismatch - the passage matches exactly.'));
      }
      out.push('');
      out.push(sub('Next targets'));
      out.push(kv('Accuracy goal', accuracy >= 0.97 ? 'met (keep it above 97%)' : 'raise accuracy to 97% before chasing speed'));
      out.push(kv('Speed goal', nf(Math.max(40, Math.round(netWpm / 10) * 10 + 10), 1) + ' WPM next session'));
      out.push(kv('Typical office average', '40 WPM at about 92% accuracy'));
      out.push('');
      out.push(sub('Notes'));
      if (yLen < tLen * 0.5) out.push('- Less than half the passage is typed, so the speed figure is unstable.');
      out.push('- WPM assumes five characters per word, the standard typing metric.');
      out.push('- Net WPM subtracts one word per uncorrected error, so fix typos rather than racing.');
      return out.join('\n');
    },
  });

  /* ======================= 18. Word Counter ======================= */
  add({
    id: 'word-counter',
    name: 'Word Counter',
    group: 'Text Statistics Tools',
    desc: 'Full text statistics in one pass: words, characters, sentences, paragraphs, unique words, reading time and the longest word.',
    fields: [
      TA('text', 'Text', "SplitCraft Studio keeps the working numbers of a small business in one place. Paste an invoice, a customer message or a delivery note, and the tools turn it into words, totals and a record you can send. Nothing leaves the browser."),
      F('wpm', 'Reading speed (words per minute)', 238),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste text to count words and characters.';
      const ws = wordsOf(raw);
      const sents = sentencesOf(raw);
      const paras = raw.split(/\n\s*\n+/).map((p) => p.trim()).filter(Boolean);
      const lines = raw.split('\n');
      const chars = Array.from(raw).length;
      const noSpace = Array.from(raw.replace(/\s/g, '')).length;
      const wpm = clampDepth(v.wpm, 238);
      const uniqMap = {};
      ws.forEach((w) => { const k = w.toLowerCase(); uniqMap[k] = (uniqMap[k] || 0) + 1; });
      const unique = Object.keys(uniqMap).length;
      const longest = ws.slice().sort((a, b) => b.length - a.length)[0] || '-';
      const avgW = ws.length ? ws.join('').length / ws.length : 0;
      const readSecs = (ws.length / wpm) * 60;
      const speakSecs = (ws.length / 130) * 60;
      const out = [];
      out.push(head('Text statistics'));
      out.push(kv('Words', grp(ws.length)));
      out.push(kv('Characters (with spaces)', grp(chars)));
      out.push(kv('Characters (without spaces)', grp(noSpace)));
      out.push(kv('Sentences', grp(sents.length)));
      out.push(kv('Paragraphs', grp(paras.length)));
      out.push(kv('Lines', grp(lines.length) + ' (' + grp(lines.filter((l) => l.trim()).length) + ' non-empty)'));
      out.push(kv('Unique words', grp(unique) + ' (' + pct(unique / Math.max(1, ws.length)) + ' of all words)'));
      out.push('');
      out.push(sub('Averages'));
      out.push(kv('Words per sentence', nf(ws.length / Math.max(1, sents.length), 1)));
      out.push(kv('Words per paragraph', nf(ws.length / Math.max(1, paras.length), 1)));
      out.push(kv('Average word length', nf(avgW, 2) + ' characters'));
      out.push(kv('Longest word', trunc(longest, 40) + ' (' + longest.length + ')'));
      out.push(kv('Spaces', grp((raw.match(/ /g) || []).length)));
      out.push(kv('Digits', grp((raw.match(/\d/g) || []).length)));
      out.push('');
      out.push(sub('Time'));
      out.push(kv('Reading time', secs(readSecs) + ' at ' + wpm + ' wpm'));
      out.push(kv('Speaking time', secs(speakSecs) + ' at 130 wpm'));
      out.push(kv('Reading time per 1,000 words', secs((1000 / wpm) * 60)));
      out.push('');
      out.push(sub('Most used words'));
      const topWords = Object.keys(uniqMap).sort((a, b) => uniqMap[b] - uniqMap[a] || a.localeCompare(b)).slice(0, 8);
      const topMax = topWords.length ? uniqMap[topWords[0]] : 1;
      topWords.forEach((w, i) => {
        out.push('  ' + (i + 1) + '. ' + w.padEnd(16) + String(uniqMap[w]).padStart(4) + '  ' + bar(uniqMap[w] / Math.max(1, topMax), 10));
      });
      out.push('');
      out.push(sub('Notes'));
      if (ws.length < 20) out.push('- Very short sample: averages will swing a lot.');
      if (unique / Math.max(1, ws.length) < 0.3 && ws.length > 50) out.push('- Repetition is high; look for repeated filler words.');
      out.push('- Numbers, hyphenated words and URLs are counted as single words.');
      return out.join('\n');
    },
  });

  /* ======================= 19. Word Frequency ======================= */
  add({
    id: 'word-frequency-analyzer',
    name: 'Word Frequency Analyzer',
    group: 'Text Statistics Tools',
    desc: 'Rank the most frequent words or word pairs, with stop-word filtering, percentages, cumulative coverage and bars.',
    fields: [
      TA('text', 'Text', "The delivery reached the warehouse late. The warehouse team logged the delivery and called the supplier. The supplier said the delivery left on time, but the route through the hills added two hours. The team now checks the route before every delivery."),
      F('top', 'How many to show', 15),
      SEL('ngram', 'Count', ['single words', 'two-word phrases'], 'single words'),
      SEL('stop', 'Stop words', ['remove', 'keep'], 'remove'),
      F('minLength', 'Minimum word length', 3),
      SEL('case', 'Case', ['lowercase', 'as typed'], 'lowercase'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste text to analyze word frequency.';
      const topN = clampDepth(v.top, 15);
      const minLen = clamp(num(v.minLength, 3), 1, 30);
      const lower = v.case !== 'as typed';
      let ws = wordsOf(raw).map((w) => (lower ? w.toLowerCase() : w)).filter((w) => w.length >= minLen);
      if (v.stop === 'remove') {
        const stopSet = new Set(STOP);
        ws = ws.filter((w) => !stopSet.has(w.toLowerCase()));
      }
      if (!ws.length) return 'No words matched the filters. Lower the minimum word length or turn stop-word removal off.';
      let units = ws;
      if (v.ngram === 'two-word phrases') {
        units = [];
        for (let i = 0; i < ws.length - 1; i++) units.push(ws[i] + ' ' + ws[i + 1]);
        if (!units.length) return 'Not enough words for a two-word phrase count.';
      }
      const counts = {};
      units.forEach((u) => { counts[u] = (counts[u] || 0) + 1; });
      const keys = Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
      const totalUnits = units.length;
      const uniqueUnits = keys.length;
      const hapax = keys.filter((k) => counts[k] === 1).length;
      const max = counts[keys[0]] || 1;
      let cum = 0;
      const out = [];
      out.push(head('Word frequency'));
      out.push(kv('Units counted', grp(totalUnits) + (v.ngram === 'two-word phrases' ? ' phrases' : ' words')));
      out.push(kv('Unique', grp(uniqueUnits)));
      out.push(kv('Appearing once', grp(hapax) + ' (' + pct(hapax / Math.max(1, uniqueUnits)) + ' of unique)'));
      out.push(kv('Lexical variety', nf(uniqueUnits / Math.max(1, totalUnits), 2) + ' unique per unit'));
      out.push(kv('Filters', 'min length ' + minLen + ', stop words ' + (v.stop === 'remove' ? 'removed' : 'kept') + ', ' + (lower ? 'lowercase' : 'as typed')));
      out.push('');
      out.push(sub('Top ' + Math.min(topN, keys.length) + ' by frequency'));
      out.push(row(['#', 'Unit', 'Count', 'Share', 'Cum.'], [-3, -26, 6, 8, 7]));
      keys.slice(0, topN).forEach((k, i) => {
        const c = counts[k];
        cum += c;
        out.push(row([String(i + 1), trunc(k, 26), String(c), pct(c / totalUnits), pct(Math.min(1, cum / totalUnits))], [-3, -26, 6, 8, 7]));
      });
      out.push('');
      out.push(sub('Distribution'));
      keys.slice(0, Math.min(10, keys.length)).forEach((k) => {
        out.push(trunc(k, 22).padEnd(24) + bar(counts[k] / max, 24) + ' ' + grp(counts[k]));
      });
      out.push('');
      out.push(sub('Reading'));
      const repeated = keys.filter((k) => counts[k] > 3).slice(0, 6);
      if (repeated.length) out.push('- Overused: ' + repeated.join(', '));
      out.push('- Coverage: the top ' + Math.min(10, keys.length) + ' units cover ' + pct(Math.min(1, keys.slice(0, 10).reduce((s, k) => s + counts[k], 0) / totalUnits)) + ' of all mentions.');
      if (hapax / Math.max(1, uniqueUnits) > 0.7) out.push('- Most words appear only once, which is normal for short or varied text.');
      out.push('- Stop words such as "the" and "and" dominate plain counts; remove them to see meaningful topics.');
      return out.join('\n');
    },
  });

  /* ======================= 20. Broken Link Checker ======================= */
  const checkUrl = (rawUrl, base) => {
    const issues = [];
    const notes = [];
    let u = String(rawUrl || '').trim();
    if (!u) return { status: 'empty', issues: ['empty line'], notes, url: '' };
    if (/\s/.test(u)) issues.push('contains a space or line break');
    if (/^#/.test(u)) { notes.push('in-page anchor only'); return { status: 'ok', issues, notes, url: u }; }
    if (/^(mailto|tel|sms):/i.test(u)) {
      const body = u.replace(/^[a-z]+:/i, '');
      if (!body) issues.push('no address after the scheme');
      if (/^mailto:/i.test(u) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.split('?')[0])) issues.push('mailto address looks malformed');
      return { status: issues.length ? 'warn' : 'ok', issues, notes: notes.concat(['non-HTTP link, not crawlable']), url: u };
    }
    if (/^javascript:/i.test(u)) { issues.push('javascript: URL - search engines cannot follow it'); return { status: 'error', issues, notes, url: u }; }
    if (/^\/\//.test(u)) { notes.push('protocol-relative'); u = 'https:' + u; }
    if (/^\.{0,2}\//.test(u) || !/^[a-z][a-z0-9+.-]*:/i.test(u)) {
      if (base) {
        try { u = new URL(u, base).toString(); notes.push('relative link resolved against the base URL'); }
        catch (e) { issues.push('relative link could not be resolved against the base'); }
      } else {
        issues.push('relative link with no base URL supplied');
      }
    }
    let scheme = '', host = '', path = '', query = '', frag = '';
    const m = u.match(/^([a-z][a-z0-9+.-]*):\/\/([^/?#]*)([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/i);
    if (!m) {
      issues.push('not a valid absolute URL');
    } else {
      scheme = m[1].toLowerCase();
      const auth = m[2];
      path = m[3] || '/';
      query = m[4] || '';
      frag = m[5] || '';
      const at = auth.lastIndexOf('@');
      host = at >= 0 ? auth.slice(at + 1) : auth;
      const portM = host.match(/:(\d+)$/);
      if (portM) {
        const p = parseInt(portM[1], 10);
        if (!(p > 0 && p <= 65535)) issues.push('port ' + p + ' is outside the valid range');
        host = host.replace(/:\d+$/, '');
      }
      if (scheme !== 'http' && scheme !== 'https') issues.push('unusual scheme "' + scheme + ':" for a web link');
      if (!host) issues.push('no host name');
      if (host && /\.\./.test(host)) issues.push('host contains consecutive dots');
      if (host && /^[^.]*$/.test(host) && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) issues.push('host has no dot / TLD ("' + trunc(host, 30) + '")');
      if (host && /[A-Z]/.test(host)) issues.push('uppercase letters in the host name (DNS is case-insensitive but it looks suspicious in a link)');
      if (host && /_/.test(host)) issues.push('underscore in the host name (not valid in a DNS host)');
      if (host && /^\d+\.\d+\.\d+\.\d+$/.test(host)) notes.push('raw IP address instead of a domain');
      if (host && /%/.test(host)) issues.push('percent-encoded host - use a plain domain or punycode');
      if (/\/\//.test(path)) issues.push('double slash in the path (some servers 404 on it)');
      if (/\/$/.test(u) && /\.(html?|php)$/i.test(path)) issues.push('trailing slash after a file name');
      if (/%(?![0-9A-Fa-f]{2})/.test(u)) issues.push('broken percent-encoding (a % not followed by two hex digits)');
      if (/[\u0000-\u001f]/.test(u)) issues.push('control characters in the URL');
      if (u.length > 2000) issues.push('very long URL (' + grp(u.length) + ' characters)');
      if (/[A-Z]/.test(path)) notes.push('uppercase characters in the path - case-sensitive servers may 404');
      if (frag && frag.length > 60) notes.push('long fragment identifier');
      if (/[?&](utm_|gclid|fbclid)/i.test(query)) notes.push('contains tracking parameters');
      if (scheme === 'http' && base && /^https:/i.test(base)) issues.push('http link on an https page (mixed content warning)');
    }
    const status = issues.some((i) => /not a valid|no host|broken percent|javascript/.test(i)) ? 'error' : issues.length ? 'warn' : 'ok';
    return { status, issues, notes, url: u, host, path };
  };
  add({
    id: 'broken-link-checker',
    name: 'Broken Link Checker',
    group: 'Webmaster Tools',
    desc: 'Statically audit a list of links for malformed URLs, mixed content, encoding faults and duplicates before you crawl the site.',
    fields: [
      TA('urls', 'Links (one per line)', "https://airtap.ai/tools\nhttps://airtap.ai/tools/word-counter\nhttp://airtap.ai/old-page\nhttps://airtap.ai//double//slash\nhttps://airtap.ai/100%off\n/relative-page\nhttps://Example.COM/Path\nmailto:support@airtap.ai"),
      X('base', 'Page the links came from', 'https://airtap.ai/tools'),
    ],
    run(v) {
      const raw = clean(v.urls);
      if (!raw.trim()) return 'Paste one link per line to audit them.';
      const base = clean(v.base).trim();
      const list = raw.split('\n').map((s) => s.trim()).filter(Boolean);
      const results = list.map((u) => checkUrl(u, base));
      const counts = { ok: 0, warn: 0, error: 0 };
      results.forEach((r) => { counts[r.status] = (counts[r.status] || 0) + 1; });
      const seen = {};
      let dupes = 0;
      results.forEach((r) => {
        const k = r.url.replace(/#.*$/, '');
        if (seen[k]) dupes++;
        seen[k] = true;
      });
      const out = [];
      out.push(head('Static link audit'));
      out.push(kv('Links checked', grp(list.length)));
      out.push(kv('Clean', grp(counts.ok)));
      out.push(kv('Warnings', grp(counts.warn)));
      out.push(kv('Errors', grp(counts.error)));
      out.push(kv('Duplicate targets', grp(dupes)));
      out.push(kv('Base URL', base || '(none supplied - relative links cannot be resolved)'));
      out.push('');
      out.push(sub('Results'));
      results.slice(0, 40).forEach((r, i) => {
        const tag = r.status === 'ok' ? 'OK  ' : r.status === 'warn' ? 'WARN' : 'FAIL';
        out.push(String(i + 1).padStart(3) + '. [' + tag + '] ' + trunc(list[i], 62));
        if (r.url && r.url !== list[i]) out.push('        -> ' + trunc(r.url, 66));
        r.issues.forEach((s) => out.push('        ! ' + s));
        r.notes.forEach((s) => out.push('        . ' + s));
      });
      if (results.length > 40) out.push('     ... ' + grp(results.length - 40) + ' more links not shown');
      out.push('');
      out.push(sub('What this does and does not know'));
      out.push('- This is a static syntax audit. No request is sent, so 404 and 500');
      out.push('  responses cannot be detected here.');
      out.push('- Run a crawler or a server log check for live status codes and redirect chains.');
      out.push('- Fixes to prioritise: ' + (counts.error ? 'the FAIL rows first, then ' : '') + 'mixed-content and encoding warnings.');
      if (dupes) out.push('- ' + grp(dupes) + ' link(s) repeat an earlier target; keep one canonical version.');
      return out.join('\n');
    },
  });

  /* ======================= 21. CSS Grid Generator ======================= */
  add({
    id: 'css-grid-generator',
    name: 'CSS Grid Generator',
    group: 'Webmaster Tools',
    desc: 'Generate a ready CSS grid layout and matching HTML skeleton from column and row counts, gaps, flow and alignment.',
    fields: [
      F('cols', 'Columns', 3),
      F('rows', 'Rows', 2),
      F('colGap', 'Column gap (px)', 16),
      F('rowGap', 'Row gap (px)', 16),
      SEL('flow', 'Auto flow', ['row', 'column', 'row dense', 'column dense'], 'row'),
      SEL('justify', 'Justify items', ['stretch', 'start', 'center', 'end'], 'stretch'),
      SEL('align', 'Align items', ['stretch', 'start', 'center', 'end'], 'stretch'),
      SEL('responsive', 'Mobile breakpoint', ['yes', 'no'], 'yes'),
    ],
    run(v) {
      const cols = clampDepth(v.cols, 3);
      const rows = clampDepth(v.rows, 2);
      const cg = clamp(num(v.colGap, 16), 0, 200);
      const rg = clamp(num(v.rowGap, 16), 0, 200);
      const gap = cg === rg ? nf(cg, 0) + 'px' : nf(rg, 0) + 'px ' + nf(cg, 0) + 'px';
      const justify = ['stretch', 'start', 'center', 'end'].indexOf(String(v.justify)) >= 0 ? v.justify : 'stretch';
      const align = ['stretch', 'start', 'center', 'end'].indexOf(String(v.align)) >= 0 ? v.align : 'stretch';
      const flow = ['row', 'column', 'row dense', 'column dense'].indexOf(String(v.flow)) >= 0 ? v.flow : 'row';
      const cells = cols * rows;
      const out = [];
      out.push(head('CSS grid layout'));
      out.push(kv('Grid', cols + ' columns x ' + rows + ' rows = ' + grp(cells) + ' cells'));
      out.push(kv('Gap', gap));
      out.push(kv('Auto flow', flow));
      out.push('');
      out.push(sub('CSS'));
      const css = [];
      css.push('.grid {');
      css.push('  display: grid;');
      css.push('  grid-template-columns: repeat(' + cols + ', minmax(0, 1fr));');
      css.push('  grid-template-rows: repeat(' + rows + ', auto);');
      css.push('  gap: ' + gap + ';');
      css.push('  grid-auto-flow: ' + flow + ';');
      css.push('  justify-items: ' + justify + ';');
      css.push('  align-items: ' + align + ';');
      css.push('}');
      if (v.responsive === 'yes') {
        css.push('');
        css.push('@media (max-width: 640px) {');
        css.push('  .grid {');
        css.push('    grid-template-columns: 1fr;');
        css.push('    gap: ' + nf(Math.min(cg, 12), 0) + 'px;');
        css.push('  }');
        css.push('}');
      }
      css.forEach((l) => out.push(l));
      out.push('');
      out.push(sub('HTML skeleton'));
      out.push('<div class="grid">');
      for (let i = 1; i <= Math.min(cells, 8); i++) out.push('  <div class="cell">Item ' + i + '</div>');
      if (cells > 8) out.push('  <!-- ' + (cells - 8) + ' more cells -->');
      out.push('</div>');
      out.push('');
      out.push(sub('Layout map'));
      for (let r = 0; r < Math.min(rows, 10); r++) {
        const line = [];
        for (let c = 0; c < cols; c++) line.push(('[' + (r * cols + c + 1) + ']').padEnd(6).slice(0, 6));
        out.push('  +' + new Array(cols).fill('-'.repeat(6)).join('+') + '+');
        out.push('  |' + line.join('|') + '|');
      }
      out.push('  +' + new Array(cols).fill('-'.repeat(6)).join('+') + '+');
      if (rows > 10) out.push('  ... ' + (rows - 10) + ' more rows');
      out.push('');
      out.push(sub('Notes'));
      out.push('- minmax(0, 1fr) stops wide content such as <pre> from blowing out the track.');
      if (cols > 6) out.push('- ' + cols + ' columns is a lot for a phone; the breakpoint collapses to one column.');
      if (cg === 0 && rg === 0) out.push('- Zero gap makes adjacent cells touch; add a 1px border or a small gap for separation.');
      if (flow === 'row dense') out.push('- dense packing can reorder visual flow - check tab order and screen readers.');
      out.push('- Name tracks with grid-template-areas if the layout must stay readable in code.');
      out.push('- Supports modern browsers; add display:flex fallback only for very old targets.');
      return out.join('\n');
    },
  });

  /* ======================= 22. Domain Age Checker ======================= */
  const TLD_YEAR = {
    com: 1985, net: 1985, org: 1985, edu: 1985, gov: 1985, int: 1988, mil: 1985,
    io: 1997, co: 1991, ai: 1995, app: 2015, dev: 2014, xyz: 2014, online: 2015, tech: 2015,
    store: 2016, shop: 2016, site: 2015, info: 2001, biz: 2001, name: 2001, pro: 2002,
    me: 2008, tv: 1996, cc: 1997, ws: 1995, fm: 1997, gg: 1996, ly: 1997, to: 1995,
    in: 1989, uk: 1985, us: 1985, ca: 1987, au: 1986, de: 1986, fr: 1986, jp: 1986,
    cn: 1990, nl: 1986, es: 1988, it: 1987, br: 1989, ru: 1994, pl: 1990, ch: 1987,
    se: 1986, no: 1987, dk: 1987, fi: 1986, ie: 1988, nz: 1987, za: 1990, sg: 1988,
    hk: 1990, my: 1987, tr: 1990, ae: 1992, sa: 1994, pk: 1992, bd: 1999, lk: 1990,
    np: 1995, bt: 1997, mv: 1996, id: 1993, th: 1988, vn: 1994, ph: 1990, kr: 1986,
  };
  const parseDomain = (raw) => {
    let d = String(raw || '').trim().toLowerCase();
    d = d.replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^www\./, '');
    d = d.split('/')[0].split('?')[0].split('#')[0].replace(/:\d+$/, '');
    return d;
  };
  add({
    id: 'domain-age-checker',
    name: 'Domain Age Checker',
    group: 'Webmaster Tools',
    desc: 'Profile a domain name, work out the oldest date its TLD allows, and get the registry lookup link needed to confirm the real registration date.',
    fields: [
      X('domain', 'Domain', 'airtap.ai'),
      SEL('view', 'Report style', ['summary', 'detailed'], 'summary'),
    ],
    run(v) {
      const d = parseDomain(v.domain);
      if (!d) return 'Enter a domain such as example.com.';
      if (!/^[a-z0-9.-]+$/.test(d) || d.indexOf('.') < 0) return '"' + trunc(v.domain, 40) + '" does not look like a domain name. Include the TLD, for example airtap.ai.';
      const labels = d.split('.').filter(Boolean);
      const tld = labels[labels.length - 1];
      const sld = labels.length >= 2 ? labels[labels.length - 2] : '';
      const now = new Date();
      const year = now.getFullYear();
      const launch = TLD_YEAR[tld];
      const longest = sld.length;
      const hyphens = (sld.match(/-/g) || []).length;
      const digits = (sld.match(/\d/g) || []).length;
      const vowels = (sld.match(/[aeiou]/g) || []).length;
      const vowelRatio = longest ? vowels / longest : 0;
      const dicty = /^[a-z]{3,14}$/.test(sld) && hyphens === 0 && digits === 0 && vowelRatio > 0.25;
      const maxAge = launch ? year - launch : 0;
      let factor = 0.3;
      if (hyphens >= 2) factor -= 0.14;
      else if (hyphens === 1) factor -= 0.06;
      if (digits >= 3) factor -= 0.12;
      else if (digits >= 1) factor -= 0.05;
      if (dicty) factor += 0.16;
      if (longest > 16) factor -= 0.05;
      if (labels.length > 2) factor -= 0.04;
      factor = clamp(factor, 0.04, 0.55);
      const estAge = maxAge * factor;
      const estYear = year - estAge;
      const out = [];
      out.push(head('Domain profile'));
      out.push(kv('Domain', d));
      out.push(kv('TLD', '.' + tld + (launch ? ' (delegated ' + launch + ')' : ' (not in the built-in table)')));
      out.push(kv('Second-level label', sld || '(none)'));
      out.push(kv('Labels', labels.join(' . ')));
      out.push('');
      out.push(sub('Age'));
      if (launch) {
        out.push(kv('Oldest possible registration', String(launch) + ' (' + grp(maxAge) + ' years ago)'));
      } else {
        out.push(kv('Oldest possible registration', 'unknown - TLD not in the local table'));
      }
      out.push(kv('Heuristic estimate', String(Math.round(estYear)) + ' (' + nf(estAge, 1) + ' years)'));
      out.push(kv('Typical range', Math.round(estYear - Math.max(1, estAge * 0.3)) + ' - ' + Math.round(estYear + Math.max(1, estAge * 0.3))));
      out.push(kv('Confidence', 'low - this is a name-pattern estimate, not a registry record'));
      out.push('');
      out.push(sub('Confirm the real date (authoritative)'));
      out.push('  RDAP:  https://rdap.org/domain/' + d);
      out.push('  WHOIS: https://www.whois.com/whois/' + d);
      out.push('  For .in domains: https://registry.in/whois');
      out.push('  The registration date, update date and expiry are in the RDAP JSON');
      out.push('  under "events" with eventAction "registration".');
      out.push('');
      if (v.view === 'detailed') {
        out.push(sub('Name signals'));
        out.push(kv('Label length', grp(longest) + ' characters'));
        out.push(kv('Hyphens', grp(hyphens)));
        out.push(kv('Digits', grp(digits)));
        out.push(kv('Vowel ratio', nf(vowelRatio, 2)));
        out.push(kv('Dictionary-style label', dicty ? 'yes' : 'no'));
        out.push(kv('Sub-labels', grp(labels.length)));
        out.push(kv('Punycode / IDN', /^xn--/.test(sld) ? 'yes' : 'no'));
        out.push('');
        out.push(sub('Reading the signals'));
        out.push('- Short, dictionary-style labels without digits or hyphens are usually older.');
        out.push('- Hyphenated or numbered labels cluster in resale and campaign registrations.');
        out.push('- Age is a weak trust signal on its own; content and backlinks matter more.');
      }
      out.push(sub('Next steps'));
      out.push('- Paste the RDAP URL above into a browser to read the registry answer.');
      out.push('- Check the expiry date too: a domain nearing expiry can drop suddenly.');
      out.push('- A domain registered last month is not automatically bad, just newer.');
      return out.join('\n');
    },
  });

  /* ======================= 23. Domain Trust Checker ======================= */
  add({
    id: 'domain-trust-checker',
    name: 'Domain Trust Checker',
    group: 'Webmaster Tools',
    desc: 'Score a domain name on structural trust signals such as TLD reputation, hyphens, digits, lookalike patterns and encryption.',
    fields: [
      X('domain', 'Domain', 'airtap.ai'),
      SEL('https', 'Serves HTTPS', ['yes', 'no', 'unknown'], 'yes'),
    ],
    run(v) {
      const d = parseDomain(v.domain);
      if (!d || d.indexOf('.') < 0) return 'Enter a full domain such as example.com.';
      const labels = d.split('.').filter(Boolean);
      const tld = labels[labels.length - 1];
      const sld = labels[labels.length - 2] || '';
      const riskyTlds = ['tk', 'ml', 'ga', 'cf', 'gq', 'top', 'click', 'loan', 'work', 'zip', 'review', 'country', 'stream', 'download'];
      const goodTlds = ['com', 'org', 'net', 'edu', 'gov', 'io', 'co', 'ai', 'dev', 'in', 'uk', 'de', 'jp', 'au', 'ca', 'fr', 'nl', 'se', 'no', 'ch'];
      const badWords = ['login', 'verify', 'secure', 'account', 'update', 'confirm', 'wallet', 'claim', 'bonus', 'prize', 'gift', 'free', 'support', 'billing', 'signin', 'password', 'recovery'];
      const brands = ['paypal', 'apple', 'google', 'amazon', 'microsoft', 'netflix', 'facebook', 'whatsapp', 'instagram', 'sbi', 'hdfc', 'icici', 'paytm', 'phonepe', 'flipkart'];
      const hits = badWords.filter((w) => sld.indexOf(w) >= 0);
      const brandHit = brands.filter((b) => sld.indexOf(b) >= 0);
      const hyphens = (sld.match(/-/g) || []).length;
      const digits = (sld.match(/\d/g) || []).length;
      const isIp = /^\d+\.\d+\.\d+\.\d+$/.test(d);
      const puny = /^xn--/.test(sld);
      const subd = labels.length - 2;
      let score = 50;
      const factors = [];
      const addF = (label, pts, note) => { score += pts; factors.push({ label, pts, note }); };
      if (isIp) addF('Raw IP address instead of a domain', -35, 'No domain reputation at all; padlock checks fail often.');
      if (goodTlds.indexOf(tld) >= 0) addF('.' + tld + ' TLD reputation', 12, 'Widely used TLD with normal registry controls.');
      else if (riskyTlds.indexOf(tld) >= 0) addF('.' + tld + ' TLD reputation', -22, 'Free or high-abuse TLD; blocked by many filters.');
      else addF('.' + tld + ' TLD reputation', 0, 'Neutral or uncommon TLD.');
      if (sld.length <= 12) addF('Label length ' + sld.length, 8, 'Short labels are harder to imitate.');
      else if (sld.length > 20) addF('Label length ' + sld.length, -8, 'Long labels often hide a brand plus extra words.');
      else addF('Label length ' + sld.length, 2, 'Normal length.');
      if (hyphens === 0) addF('No hyphens', 8, 'Hyphens are common in lookalike domains.');
      else if (hyphens === 1) addF('One hyphen', -4, 'Slight lookalike risk.');
      else addF(grp(hyphens) + ' hyphens', -14, 'Heavy hyphenation is a classic phishing pattern.');
      if (digits === 0) addF('No digits', 5, 'Digits are used to imitate brand names.');
      else addF(grp(digits) + ' digit(s)', -Math.min(12, digits * 4), 'Mixed digits raise the imitation risk.');
      if (hits.length) addF('Security-themed words', -12 * Math.min(2, hits.length), 'Contains: ' + hits.join(', '));
      else addF('No security-themed words', 6, 'No login/verify bait words.');
      if (brandHit.length && sld.length > brandHit[0].length) addF('Brand token plus extra text', -20, 'Looks like impersonation of ' + brandHit[0] + '.');
      else if (brandHit.length) addF('Brand token', 0, 'Exact brand name - verify ownership.');
      if (puny) addF('Punycode (IDN)', -12, 'Check for homoglyph characters that look like Latin letters.');
      if (subd > 1) addF(grp(subd) + ' sub-domain levels', -8, 'Deep sub-domains are often used to bury a host.');
      if (v.https === 'yes') addF('HTTPS enabled', 10, 'Certificate present - verify the issuer and the host name.');
      else if (v.https === 'no') addF('No HTTPS', -18, 'Any login or payment on plain HTTP is unsafe.');
      else addF('HTTPS status unknown', 0, 'Open the site and check the padlock.');
      const uniqChars = uniq(Array.from(sld)).length;
      const entropy = sld.length ? uniqChars / sld.length : 0;
      if (entropy > 0.8 && sld.length > 8) addF('High character randomness', -6, 'Random-looking strings are typical of auto-generated abuse domains.');
      score = clamp(Math.round(score), 0, 100);
      const verdict = score >= 80 ? 'strong structural signals' : score >= 65 ? 'reasonable signals' : score >= 45 ? 'mixed signals - check manually' : score >= 25 ? 'weak signals - treat with care' : 'high risk pattern';
      const out = [];
      out.push(head('Domain trust signals'));
      out.push(kv('Domain', d));
      out.push(kv('Score', grp(score) + '/100'));
      out.push(kv('Verdict', verdict));
      out.push(kv('Scale', 'structural name + HTTPS signals only; not a live blocklist check'));
      out.push('');
      out.push(sub('Factors'));
      out.push(row(['Signal', 'Pts', 'Why'], [-36, 5, -40]));
      factors.forEach((f) => out.push(row([trunc(f.label, 36), (f.pts > 0 ? '+' : '') + f.pts, trunc(f.note, 40)], [-36, 5, -40])));
      out.push('');
      out.push(sub('What to check next'));
      out.push('- Certificate: issuer, host name and expiry in the browser padlock details.');
      out.push('- Reputation: a public blocklist lookup for the exact host name.');
      out.push('- Content: contact details, address, terms and a working support path.');
      out.push('- Age: pair this with the domain age tool; very new plus weak signals is the worst mix.');
      out.push('');
      out.push(sub('Limits'));
      out.push('- A high score here does not prove a site is safe; a low score does not prove fraud.');
      out.push('- Attackers can host abuse on an aged .com with valid HTTPS.');
      return out.join('\n');
    },
  });

  /* ======================= 24. Favicon Generator ======================= */
  const hexToRgb = (hex) => {
    let h = String(hex || '').trim().replace('#', '');
    if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
    if (!/^[0-9a-f]{6}$/i.test(h)) return null;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  };
  const relLum = (rgb) => {
    const f = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  };
  add({
    id: 'favicon-generator',
    name: 'Favicon Generator',
    group: 'Webmaster Tools',
    desc: 'Create a lightweight SVG favicon from a letter or emoji, with the data URI, link tags and manifest entries ready to paste.',
    fields: [
      X('site', 'Site name', 'SplitCraft Studio'),
      X('letter', 'Letter or emoji (blank = first letter of name)', 'S'),
      X('bg', 'Background colour', '#0f172a'),
      X('fg', 'Text colour', '#f8fafc'),
      SEL('shape', 'Shape', ['rounded square', 'circle', 'square'], 'rounded square'),
      SEL('weight', 'Font weight', ['700', '600', '800'], '700'),
    ],
    run(v) {
      const site = clean(v.site).trim() || 'Site';
      const bgRgb = hexToRgb(v.bg);
      const fgRgb = hexToRgb(v.fg);
      const bg = bgRgb ? '#' + String(v.bg).trim().replace('#', '') : '#0f172a';
      const fg = fgRgb ? '#' + String(v.fg).trim().replace('#', '') : '#f8fafc';
      const warnings = [];
      if (!bgRgb) warnings.push('Background colour was not a valid hex value; using #0f172a.');
      if (!fgRgb) warnings.push('Text colour was not a valid hex value; using #f8fafc.');
      let mark = clean(v.letter).trim();
      if (!mark) {
        const first = wordsOf(site)[0];
        mark = first ? Array.from(first)[0].toUpperCase() : 'S';
      }
      const marks = Array.from(mark);
      if (marks.length > 2) { mark = marks.slice(0, 2).join(''); warnings.push('Mark trimmed to two characters so it stays legible at 16px.'); }
      const shape = String(v.shape || 'rounded square');
      const radius = shape === 'circle' ? 50 : shape === 'square' ? 0 : 22;
      const weight = ['600', '700', '800'].indexOf(String(v.weight)) >= 0 ? v.weight : '700';
      const size = marks.length > 1 ? 44 : 58;
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="' +
        escHtml(site) + '"><rect width="100" height="100" rx="' + radius + '" fill="' + bg + '"/>' +
        '<text x="50" y="54" font-family="-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="' + size +
        '" font-weight="' + weight + '" fill="' + fg + '" text-anchor="middle" dominant-baseline="middle">' +
        escHtml(mark) + '</text></svg>';
      const dataUri = 'data:image/svg+xml,' + encodeURIComponent(svg);
      const ratio = (Math.max(relLum(bgRgb || [15, 23, 42]), relLum(fgRgb || [248, 250, 252])) + 0.05) /
        (Math.min(relLum(bgRgb || [15, 23, 42]), relLum(fgRgb || [248, 250, 252])) + 0.05);
      const out = [];
      out.push(head('Favicon for ' + trunc(site, 40)));
      const firstOfName = (wordsOf(site)[0] || 'S').charAt(0).toUpperCase();
      out.push(kv('Mark', mark + (mark.toUpperCase() === firstOfName ? ' (first letter of the name)' : ' (custom)')));
      if (!clean(v.letter).trim()) out.push(kv('Mark source', 'taken from the site name'));
      out.push(kv('Background / text', bg + ' / ' + fg));
      out.push(kv('Shape', shape + ' (corner radius ' + radius + '%)'));
      out.push(kv('Contrast ratio', nf(ratio, 2) + ':1 ' + (ratio >= 4.5 ? '(passes AA for text)' : '(below 4.5:1 - use stronger contrast)')));
      out.push(kv('SVG size', fmtBytes(new TextEncoder().encode(svg).length)));
      out.push(kv('Data URI size', fmtBytes(dataUri.length)));
      out.push('');
      out.push(sub('SVG (save as favicon.svg)'));
      out.push(svg);
      out.push('');
      out.push(sub('Data URI (inline, no extra request)'));
      out.push(dataUri);
      out.push('');
      out.push(sub('HTML head tags'));
      out.push('<link rel="icon" href="/favicon.svg" type="image/svg+xml">');
      out.push('<link rel="icon" href="/favicon.ico" sizes="32x32">');
      out.push('<link rel="apple-touch-icon" href="/apple-touch-icon.png">');
      out.push('<link rel="manifest" href="/site.webmanifest">');
      out.push('<link rel="mask-icon" href="/favicon.svg" color="' + bg + '">');
      out.push('');
      out.push(sub('site.webmanifest'));
      out.push('{');
      out.push('  "name": "' + JSON.stringify(site).slice(1, -1) + '",');
      out.push('  "short_name": "' + JSON.stringify(site.slice(0, 12)).slice(1, -1) + '",');
      out.push('  "icons": [');
      out.push('    { "src": "/android-chrome-192x192.png", "sizes": "192x192", "type": "image/png" },');
      out.push('    { "src": "/android-chrome-512x512.png", "sizes": "512x512", "type": "image/png" },');
      out.push('    { "src": "/favicon.svg", "sizes": "any", "type": "image/svg+xml" }');
      out.push('  ],');
      out.push('  "theme_color": "' + bg + '",');
      out.push('  "background_color": "' + bg + '",');
      out.push('  "display": "standalone"');
      out.push('}');
      out.push('');
      out.push(sub('File checklist'));
      out.push('- favicon.svg - the vector above (works in every modern browser).');
      out.push('- favicon.ico - 16/32/48 pixels, for older browsers and tabs.');
      out.push('- apple-touch-icon.png - 180x180, no transparency.');
      out.push('- android-chrome-192x192.png and 512x512.png for the manifest.');
      out.push('- Render the SVG at 512px to make the PNGs; keep the same background.');
      out.push('');
      if (warnings.length) {
        out.push(sub('Adjustments'));
        warnings.forEach((w) => out.push('- ' + w));
        out.push('');
      }
      out.push(sub('Notes'));
      out.push('- Two characters or fewer stay readable in a 16px browser tab.');
      out.push('- Keep the mark centred with generous padding; browsers crop to a square.');
      out.push('- Do not rely on the tab colour: test the icon on light and dark browser themes.');
      return out.join('\n');
    },
  });

  /* ======================= 25. Hreflang Tag Generator ======================= */
  add({
    id: 'hreflang-tag-generator',
    name: 'Hreflang Tag Generator',
    group: 'Webmaster Tools',
    desc: 'Build reciprocal hreflang link tags and sitemap alternates for a multi-language site, with checks for invalid or duplicate codes.',
    fields: [
      X('base', 'Site or domain', 'https://airtap.ai'),
      X('path', 'Path of the page', '/pricing'),
      X('langs', 'Language-region codes (comma separated)', 'en-IN, en-GB, hi-IN, fr-FR, de-DE'),
      X('xdefault', 'x-default language', 'en-IN'),
      SEL('pattern', 'URL pattern', ['subdirectory', 'subdomain', 'query parameter'], 'subdirectory'),
    ],
    run(v) {
      const base = clean(v.base).trim().replace(/\/+$/, '');
      if (!base) return 'Enter the site domain, for example https://example.com.';
      const path = '/' + clean(v.path).trim().replace(/^\/+/, '');
      const langList = itemsList(clean(v.langs)).map((s) => s.trim());
      if (!langList.length) return 'List at least one language code such as en-IN.';
      const pattern = String(v.pattern || 'subdirectory');
      let host = base;
      try { host = new URL(base).host; } catch (e) { host = base.replace(/^[a-z]+:\/\//i, '').split('/')[0]; }
      const errors = [];
      const warnings = [];
      const codes = [];
      langList.forEach((code) => {
        if (!/^[a-z]{2,3}(-[A-Z]{2}|-[0-9]{3})?$/.test(code)) {
          errors.push('"' + code + '" is not a valid hreflang code (expected ll or ll-CC, e.g. en-IN).');
          return;
        }
        if (codes.indexOf(code) >= 0) { warnings.push('Duplicate code "' + code + '" ignored.'); return; }
        codes.push(code);
        if (code.indexOf('-') < 0) warnings.push('"' + code + '" has no region; that targets all regions of the language.');
      });
      if (!codes.length) return 'No valid language codes were found.\n\n' + errors.join('\n');
      const xdef = clean(v.xdefault).trim();
      if (xdef && codes.indexOf(xdef) < 0) warnings.push('x-default "' + xdef + '" is not in the code list; it is added separately.');
      const urlFor = (code) => {
        if (pattern === 'subdomain') {
          const sub = code.toLowerCase().replace(/-/g, '');
          return 'https://' + sub + '.' + host.replace(/^www\./, '') + path;
        }
        if (pattern === 'query parameter') return base + path + '?lang=' + code;
        return base + '/' + code.toLowerCase() + path;
      };
      const rows = codes.map((code) => ({ code, url: urlFor(code) }));
      const out = [];
      out.push(head('Hreflang setup'));
      out.push(kv('Page', base + path));
      out.push(kv('Pattern', pattern));
      out.push(kv('Locales', grp(rows.length)));
      out.push(kv('x-default', xdef || '(none - recommended)'));
      out.push('');
      out.push(sub('Link tags for the <head> of every language version'));
      rows.forEach((r) => out.push('<link rel="alternate" hreflang="' + r.code + '" href="' + r.url + '">'));
      out.push('<link rel="alternate" hreflang="x-default" href="' + (xdef && urlFor(xdef) ? urlFor(xdef) : rows[0].url) + '">');
      out.push('');
      out.push(sub('XML sitemap block'));
      out.push('<url>');
      out.push('  <loc>' + rows[0].url + '</loc>');
      rows.forEach((r) => out.push('  <xhtml:link rel="alternate" hreflang="' + r.code + '" href="' + r.url + '"/>'));
      out.push('  <xhtml:link rel="alternate" hreflang="x-default" href="' + (xdef && urlFor(xdef) ? urlFor(xdef) : rows[0].url) + '"/>');
      out.push('</url>');
      out.push('<!-- sitemap root needs xmlns:xhtml="http://www.w3.org/1999/xhtml" -->');
      out.push('');
      out.push(sub('URL map'));
      rows.slice(0, 15).forEach((r) => out.push(kv(r.code, r.url)));
      if (rows.length > 15) out.push(kv('...', grp(rows.length - 15) + ' more'));
      out.push('');
      if (errors.length) {
        out.push(sub('Errors'));
        errors.forEach((e) => out.push('- ' + e));
        out.push('');
      }
      if (warnings.length) {
        out.push(sub('Warnings'));
        warnings.forEach((w) => out.push('- ' + w));
        out.push('');
      }
      out.push(sub('Rules that break hreflang'));
      out.push('- Every version must list every other version, including itself (reciprocal tags).');
      out.push('- One tag per language-region pair; never repeat a code on the same page.');
      out.push('- Both codes must resolve to 200 responses - no redirects, no noindex.');
      out.push('- Use bare language codes only when the page truly serves all regions.');
      if (pattern === 'query parameter') out.push('- Query-parameter variants are the weakest signal; subdirectories or subdomains are safer.');
      return out.join('\n');
    },
  });

  /* ======================= shared CSS preprocessor (LESS / SCSS) ======================= */
  const cssSplitArgs = (s) => {
    const out = [];
    let buf = '';
    let depth = 0;
    const str = String(s == null ? '' : s);
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') depth++;
      if (ch === ')') depth = Math.max(0, depth - 1);
      if ((ch === ',' || ch === ';') && depth === 0) { out.push(buf); buf = ''; }
      else buf += ch;
    }
    out.push(buf);
    return out.map((x) => x.trim()).filter((x) => x.length > 0);
  };
  const cssCombine = (parents, sel) => {
    const kids = String(sel).split(',').map((s) => s.trim()).filter(Boolean);
    if (!parents || !parents.length) return kids.length ? kids : [String(sel).trim()];
    const res = [];
    parents.forEach((p) => kids.forEach((c) => {
      res.push(c.indexOf('&') >= 0 ? c.split('&').join(p) : (p + ' ' + c).trim());
    }));
    return uniq(res);
  };
  const cssPre = (src, mode, minify) => {
    const warnings = [];
    const stats = { vars: 0, mixins: 0, calls: 0, rules: 0, decls: 0 };
    let text = clean(src).replace(/\t/g, '  ');
    text = text.replace(/\/\*[\s\S]*?\*\//g, ' ');
    text = text.replace(/(^|\n)[ \t]*\/\/[^\n]*/g, '$1');
    const opens = (text.match(/{/g) || []).length;
    const closes = (text.match(/}/g) || []).length;
    if (opens !== closes) warnings.push('Braces are unbalanced: ' + opens + ' opening vs ' + closes + ' closing.');
    /* mixin definitions */
    const headerRe = mode === 'scss' ? /@mixin\s+([\w-]+)\s*(?:\(([^)]*)\))?/g : /\.([\w-]+)\s*\(([^)]*)\)/g;
    const mixins = {};
    let search = 0;
    let guard = 0;
    while (guard++ < 200) {
      headerRe.lastIndex = search;
      const m = headerRe.exec(text);
      if (!m) break;
      let pos = m.index + m[0].length;
      while (pos < text.length && /\s/.test(text[pos])) pos++;
      if (text[pos] !== '{') { search = m.index + m[0].length; continue; }
      let depth = 1;
      let j = pos + 1;
      while (j < text.length && depth > 0) {
        if (text[j] === '{') depth++;
        else if (text[j] === '}') depth--;
        j++;
      }
      if (depth !== 0) { warnings.push('A mixin block is missing its closing brace.'); break; }
      const name = m[1];
      if (mixins[name] === undefined) {
        mixins[name] = { params: mode === 'scss' ? (m[2] || '') : (m[2] || ''), body: text.slice(pos + 1, j - 1) };
        stats.mixins++;
      }
      text = text.slice(0, m.index) + text.slice(j);
      search = Math.max(0, m.index);
    }
    const applyMix = (mx, argsStr) => {
      const params = cssSplitArgs(mx.params);
      const args = cssSplitArgs(argsStr || '');
      const map = {};
      params.forEach((p, i) => {
        const ci = p.indexOf(':');
        const nm = (ci >= 0 ? p.slice(0, ci) : p).trim().replace(/^[@$]/, '');
        const dflt = ci >= 0 ? p.slice(ci + 1).trim() : '';
        if (nm) map[nm] = (args[i] !== undefined && args[i] !== '') ? args[i] : dflt;
      });
      return mx.body.replace(/[@$]([\w-]+)/g, (mm, name) => (map[name] !== undefined ? map[name] : mm));
    };
    for (let pass = 0; pass < 6; pass++) {
      let changed = false;
      if (mode === 'scss') {
        text = text.replace(/@include\s+([\w-]+)\s*(?:\(([^)]*)\))?\s*;/g, (m, name, args) => {
          const mx = mixins[name];
          if (!mx) { warnings.push('Unknown mixin "@include ' + name + '" - left in place.'); return m; }
          changed = true;
          stats.calls++;
          return applyMix(mx, args) + ';';
        });
      } else {
        text = text.replace(/\.([\w-]+)\s*\(([^)]*)\)\s*;/g, (m, name, args) => {
          const mx = mixins[name];
          if (!mx) return m;
          changed = true;
          stats.calls++;
          return applyMix(mx, args) + ';';
        });
        text = text.replace(/(^|[;{}\s])\.([\w-]+)\s*;/g, (m, pre, name) => {
          const mx = mixins[name];
          if (!mx) return m;
          changed = true;
          stats.calls++;
          return pre + applyMix(mx, '') + ';';
        });
      }
      if (!changed) break;
    }
    /* variables */
    const vars = {};
    const varDefRe = mode === 'scss'
      ? /(^|[;{\n])[ \t]*\$([\w-]+)\s*:\s*([^;{}\n]+);/gm
      : /(^|[;{\n])[ \t]*@([\w-]+)\s*:\s*([^;{}\n]+);/gm;
    text = text.replace(varDefRe, (m, pre, name, val) => { vars[name] = val.trim(); stats.vars++; return pre; });
    const sigil = mode === 'scss' ? /\$([\w-]+)/g : /@([\w-]+)/g;
    for (let pass = 0; pass < 8; pass++) {
      const next = text.replace(sigil, (m, name) => (vars[name] !== undefined ? vars[name] : m));
      if (next === text) break;
      text = next;
    }
    const leftover = text.match(mode === 'scss' ? /\$[\w-]+/g : /@[\w-]+(?![\w-]*\s*{)/g);
    if (leftover) {
      const names = uniq(leftover).slice(0, 5);
      warnings.push('Some references were never defined: ' + names.join(', '));
    }
    /* parse + flatten */
    const parseSheet = (s) => {
      const items = [];
      let buf = '';
      let i = 0;
      while (i < s.length) {
        const ch = s[i];
        if (ch === '{') {
          const cut = buf.lastIndexOf(';');
          const declPart = cut >= 0 ? buf.slice(0, cut) : '';
          const sel = (cut >= 0 ? buf.slice(cut + 1) : buf).trim();
          declPart.split(';').forEach((d) => { const t = d.trim(); if (t) items.push({ type: 'decl', text: t.replace(/\s+/g, ' ') }); });
          buf = '';
          let depth = 1;
          let j = i + 1;
          while (j < s.length && depth > 0) {
            if (s[j] === '{') depth++;
            else if (s[j] === '}') depth--;
            j++;
          }
          const inner = s.slice(i + 1, depth === 0 ? j - 1 : j);
          items.push({ type: 'rule', sel, body: parseSheet(inner) });
          i = j;
        } else if (ch === '}') i++;
        else { buf += ch; i++; }
      }
      buf.split(';').forEach((d) => { const t = d.trim(); if (t) items.push({ type: 'decl', text: t.replace(/\s+/g, ' ') }); });
      return items;
    };
    const flatten = (items, parents) => {
      const lines = [];
      const decls = items.filter((it) => it.type === 'decl');
      const rules = items.filter((it) => it.type === 'rule');
      if (decls.length && parents && parents.length) {
        lines.push(parents.join(', ') + ' {');
        decls.forEach((d) => lines.push('  ' + d.text.replace(/;+$/, '') + ';'));
        lines.push('}');
        stats.decls += decls.length;
      }
      rules.forEach((r) => {
        const sel = String(r.sel || '').trim();
        if (!sel) return;
        if (/^@/.test(sel)) {
          if (parents && parents.length) {
            const inner = flatten(r.body, parents);
            if (inner.length) {
              lines.push(sel + ' {');
              inner.forEach((l) => lines.push('  ' + l));
              lines.push('}');
            }
          } else {
            const bodyDecls = r.body.filter((it) => it.type === 'decl');
            const inner = flatten(r.body, []);
            const inner2 = [];
            bodyDecls.forEach((d) => inner2.push('  ' + d.text.replace(/;+$/, '') + ';'));
            inner.forEach((l) => inner2.push('  ' + l));
            if (inner2.length) {
              lines.push(sel + ' {');
              inner2.forEach((l) => lines.push(l));
              lines.push('}');
              stats.decls += bodyDecls.length;
            }
          }
          return;
        }
        flatten(r.body, cssCombine(parents, sel)).forEach((l) => lines.push(l));
      });
      return lines;
    };
    let lines = flatten(parseSheet(text), []);
    stats.rules = lines.filter((l) => /{\s*$/.test(l)).length;
    if (!lines.length) warnings.push('No rules were produced - check the input syntax.');
    if (minify) {
      let joined = lines.join('');
      joined = joined.replace(/\s*([{};:,>])\s*/g, '$1').replace(/;}/g, '}').replace(/\s+/g, ' ');
      return { css: joined, warnings, stats };
    }
    return { css: lines.join('\n'), warnings, stats };
  };

  /* ======================= 26. LESS to CSS ======================= */
  add({
    id: 'less-to-css-compiler',
    name: 'Less to CSS Compiler',
    group: 'Webmaster Tools',
    desc: 'Compile a practical subset of LESS - variables, nesting, parent selectors and parameterised mixins - into plain CSS.',
    fields: [
      TA('code', 'LESS source', "@brand: #0f172a;\n@radius: 6px;\n\n.rounded(@r: @radius) {\n  border-radius: @r;\n}\n\n.card {\n  padding: 16px;\n  background: @brand;\n  .rounded(8px);\n\n  h2 {\n    margin: 0 0 8px;\n    color: #ffffff;\n  }\n\n  &:hover {\n    background: #1e293b;\n  }\n}"),
      SEL('format', 'Output format', ['pretty', 'minified'], 'pretty'),
    ],
    run(v) {
      const src = clean(v.code);
      if (!src.trim()) return 'Paste LESS source to compile.';
      const res = cssPre(src, 'less', v.format === 'minified');
      const out = [];
      out.push(head('Compiled CSS'));
      out.push(kv('Rules emitted', grp(res.stats.rules)));
      out.push(kv('Declarations', grp(res.stats.decls)));
      out.push(kv('Variables resolved', grp(res.stats.vars)));
      out.push(kv('Mixins defined / called', grp(res.stats.mixins) + ' / ' + grp(res.stats.calls)));
      out.push(kv('Output size', fmtBytes(new TextEncoder().encode(res.css).length)));
      out.push('');
      out.push(sub('CSS'));
      out.push(res.css || '/* nothing to output */');
      if (res.warnings.length) {
        out.push('');
        out.push(sub('Warnings'));
        res.warnings.forEach((w) => out.push('- ' + w));
      }
      out.push('');
      out.push(sub('Supported subset'));
      out.push('- @variable: value; and references anywhere in a value or selector.');
      out.push('- Nesting with implicit descendant combinators and & parent references.');
      out.push('- Mixins defined as .name(@a; @b: default) { ... } and called as .name(args);');
      out.push('- Nested @media blocks, which are lifted around the parent selector.');
      out.push('');
      out.push(sub('Not supported'));
      out.push('- Colour functions (lighten, darken, fade), maths and guards - export them from your build tool.');
      out.push('- Imports, extends and detached rulesets.');
      out.push('- Value arithmetic: write 12px directly instead of @base * 2.');
      return out.join('\n');
    },
  });

  /* ======================= 27. Lorem Ipsum Generator ======================= */
  const LOREM = ('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum').split(' ');
  add({
    id: 'lorem-ipsum-generator',
    name: 'Lorem Ipsum Generator',
    group: 'Webmaster Tools',
    desc: 'Generate reproducible placeholder text as paragraphs, sentences or words, with optional HTML wrapping and a classic opening line.',
    fields: [
      F('count', 'How many', 3),
      SEL('unit', 'Unit', ['paragraphs', 'sentences', 'words'], 'paragraphs'),
      SEL('start', 'Start with "Lorem ipsum"', ['yes', 'no'], 'yes'),
      F('seed', 'Random seed', 42),
      SEL('wrap', 'Wrapping', ['plain text', 'html paragraphs'], 'plain text'),
    ],
    run(v) {
      const unit = ['paragraphs', 'sentences', 'words'].indexOf(String(v.unit)) >= 0 ? v.unit : 'paragraphs';
      const count = clampDepth(v.count, 3);
      const rnd = mulberry(Number(v.seed) || 42);
      const pick = () => LOREM[Math.floor(rnd() * LOREM.length) % LOREM.length];
      const sentence = () => {
        const n = 8 + Math.floor(rnd() * 10);
        const ws = [];
        for (let i = 0; i < n; i++) ws.push(pick());
        const s = ws.join(' ');
        return s.charAt(0).toUpperCase() + s.slice(1) + '.';
      };
      const paragraph = () => {
        const n = 3 + Math.floor(rnd() * 3);
        const parts = [];
        for (let i = 0; i < n; i++) parts.push(sentence());
        return parts.join(' ');
      };
      let chunks = [];
      if (unit === 'words') {
        for (let i = 0; i < count; i++) chunks.push(pick());
        chunks = [chunks.join(' ') + '.'];
      } else if (unit === 'sentences') {
        for (let i = 0; i < count; i++) chunks.push(sentence());
        chunks = [chunks.join(' ')];
      } else {
        for (let i = 0; i < count; i++) chunks.push(paragraph());
      }
      if (v.start === 'yes') {
        const opener = unit === 'words' ? 'lorem ipsum dolor sit amet' : 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';
        if (unit === 'words') {
          const rest = chunks[0].replace(/\.$/, '').split(' ');
          chunks[0] = opener + (rest.length > 5 ? ' ' + rest.slice(5).join(' ') : '') + '.';
        } else {
          chunks[0] = chunks[0].replace(/^[^.]*\./, opener);
        }
      }
      const html = v.wrap === 'html paragraphs';
      const body = html
        ? chunks.map((c) => (unit === 'paragraphs' ? '<p>' + c + '</p>' : c)).join('\n')
        : chunks.join(unit === 'words' ? '' : '\n\n');
      const wc = wordsOf(body.replace(/<\/?p>/g, ' ')).length;
      const out = [];
      out.push(head('Lorem ipsum'));
      out.push(kv('Requested', grp(count) + ' ' + unit));
      out.push(kv('Seed', String(Number(v.seed) || 42) + ' (same seed gives the same text)'));
      out.push(kv('Words generated', grp(wc)));
      out.push(kv('Characters', grp(Array.from(body).length)));
      out.push(kv('Wrapping', html ? 'HTML <p> tags' : 'plain text, blank line between blocks'));
      out.push('');
      out.push(sub('Output'));
      out.push(body);
      out.push('');
      out.push(sub('Notes'));
      out.push('- Lorem ipsum is scrambled Latin from Cicero; it is meant to look like text, not to mean anything.');
      out.push('- Replace it before publishing: search engines can flag pages that still contain filler.');
      if (unit === 'words' && count < 5) out.push('- Very few words requested; ask for at least a sentence if the layout needs to be judged.');
      return out.join('\n');
    },
  });

  /* ======================= 28. Open Graph Checker ======================= */
  add({
    id: 'open-graph-checker',
    name: 'Open Graph Checker',
    group: 'Webmaster Tools',
    desc: 'Scan pasted HTML head markup for Open Graph and Twitter Card tags, check their values and generate the missing ones.',
    fields: [
      TA('html', 'HTML head markup', '<meta property="og:title" content="SplitCraft Studio tools">\n<meta property="og:description" content="Everyday number work for a small business, in the browser.">\n<meta property="og:image" content="https://airtap.ai/og.png">\n<meta property="og:url" content="https://airtap.ai/tools">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="Airtap">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="SplitCraft Studio tools">'),
      X('pageUrl', 'Page URL (for cross-checks)', 'https://airtap.ai/tools'),
    ],
    run(v) {
      const html = clean(v.html);
      if (!html.trim()) return 'Paste the HTML head of the page to check its social preview tags.';
      const metas = {};
      const dupes = [];
      const tagRe = /<meta\b[^>]*>/gi;
      let m;
      while ((m = tagRe.exec(html)) !== null) {
        const tag = m[0];
        const attrs = {};
        const attrRe = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
        let a;
        while ((a = attrRe.exec(tag)) !== null) {
          const name = a[1].toLowerCase();
          attrs[name] = a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4];
        }
        const key = (attrs.property || attrs.name || '').toLowerCase();
        if (!key) continue;
        if (key.indexOf('og:') === 0 || key.indexOf('twitter:') === 0) {
          if (metas[key] !== undefined) dupes.push(key);
          else metas[key] = attrs.content || '';
        }
      }
      const spec = [
        ['og:title', 30, 65, 'Title shown in the preview card'],
        ['og:description', 60, 160, 'Two-line summary under the title'],
        ['og:image', 1, 4096, 'Absolute URL to a 1200x630 image'],
        ['og:url', 10, 2048, 'Canonical URL of the page'],
        ['og:type', 3, 30, 'Usually "website" or "article"'],
        ['og:site_name', 3, 60, 'Brand name'],
        ['twitter:card', 3, 40, 'summary or summary_large_image'],
        ['twitter:title', 3, 70, 'Optional - falls back to og:title|opt'],
        ['twitter:image', 1, 4096, 'Optional - falls back to og:image|opt'],
      ];
      const checks = spec.map(([key, min, max, whyRaw]) => {
        const optional = /\|opt$/.test(whyRaw);
        const why = whyRaw.replace(/\|opt$/, '');
        const val = metas[key];
        const present = val !== undefined && String(val).trim() !== '';
        const len = present ? Array.from(val).length : 0;
        let state = 'missing';
        if (present) state = len < min ? 'short' : len > max ? 'long' : 'ok';
        return { key, val: present ? val : '', state, why, len, min, max, optional };
      });
      const found = checks.filter((c) => c.state !== 'missing').length;
      const good = checks.filter((c) => c.state === 'ok').length;
      const pageUrl = clean(v.pageUrl).trim();
      const relImage = checks.find((c) => c.key === 'og:image');
      const out = [];
      out.push(head('Social preview audit'));
      out.push(kv('Tags found', grp(found) + ' of ' + grp(checks.length) + ' checked'));
      out.push(kv('Tags within limits', grp(good)));
      out.push(kv('Duplicate tags', dupes.length ? uniq(dupes).join(', ') : 'none'));
      out.push('');
      out.push(sub('Open Graph and Twitter tags'));
      checks.forEach((c) => {
        const mark = c.state === 'ok' ? '[ok  ]' : c.state === 'missing' ? '[MISS]' : '[' + c.state + ']';
        out.push(mark + ' ' + c.key);
        if (c.val) out.push('       ' + trunc(String(c.val).replace(/\s+/g, ' '), 74));
        if (c.state === 'missing') {
          out.push(c.optional ? '       . ' + c.why + ' (optional, not found)' : '       ! ' + c.why + ' - not found');
        }
        else if (c.state === 'short') out.push('       ! only ' + c.len + ' characters, aim for at least ' + c.min);
        else if (c.state === 'long') out.push('       ! ' + c.len + ' characters, previews cut around ' + c.max);
      });
      out.push('');
      out.push(sub('Value checks'));
      if (relImage && relImage.val && !/^https?:\/\//i.test(relImage.val)) {
        out.push('- og:image must be an absolute URL; "' + trunc(relImage.val, 50) + '" is relative.');
      } else if (relImage && relImage.val) {
        out.push('- og:image is absolute. Recommended size 1200x630 (1.91:1), at least 200x200.');
      }
      const ogUrl = metas['og:url'];
      if (pageUrl && ogUrl && ogUrl.replace(/\/$/, '') !== pageUrl.replace(/\/$/, '')) {
        out.push('- og:url and the page URL differ: ' + trunc(ogUrl, 50) + ' vs ' + trunc(pageUrl, 50));
      }
      if (metas['twitter:card'] && !/summary_large_image|summary|app|player/.test(metas['twitter:card'])) {
        out.push('- twitter:card value "' + trunc(metas['twitter:card'], 20) + '" is not a known card type.');
      }
      if (metas['og:type'] && !/^(website|article|profile|video\.|music\.|book)/.test(metas['og:type'])) {
        out.push('- og:type "' + trunc(metas['og:type'], 20) + '" is unusual; most pages use website or article.');
      }
      out.push('');
      out.push(sub('Missing tags to add'));
      const missing = checks.filter((c) => c.state === 'missing' && !c.optional);
      if (!missing.length) out.push('- None: every required tag is present. Optional tags can be added if you want them.');
      else missing.forEach((c) => out.push('<meta ' + (c.key.indexOf('og:') === 0 ? 'property' : 'name') + '="' + c.key + '" content="YOUR VALUE">'));
      out.push('');
      out.push(sub('Notes'));
      out.push('- This reads the markup you pasted; it cannot fetch the live page.');
      out.push('- LinkedIn and Facebook also read og:image:width/height for early image loading.');
      out.push('- Test the live URL in the platform debugger after deploying.');
      return out.join('\n');
    },
  });

  /* ======================= 29. PT to PX Converter ======================= */
  add({
    id: 'pt-to-px-converter',
    name: 'PT to PX Converter',
    group: 'Webmaster Tools',
    desc: 'Convert points to pixels and back at the CSS 96 dpi standard, with the same value shown in em, rem, percent, centimetres and inches.',
    fields: [
      F('value', 'Value', 12),
      SEL('dir', 'Direction', ['pt to px', 'px to pt'], 'pt to px'),
      F('root', 'Root font size (px)', 16),
    ],
    run(v) {
      const val = num(v.value, NaN);
      if (!Number.isFinite(val)) return 'Enter a numeric value to convert.';
      const dir = v.dir === 'px to pt' ? 'px to pt' : 'pt to px';
      const root = clamp(num(v.root, 16), 1, 200);
      const px = dir === 'pt to px' ? val * (96 / 72) : val;
      const pt = dir === 'pt to px' ? val : val * (72 / 96);
      const out = [];
      out.push(head('Point / pixel conversion'));
      out.push(kv('Input', nf(val, 4) + ' ' + (dir === 'pt to px' ? 'pt' : 'px')));
      out.push(kv('Result', dir === 'pt to px' ? nf(px, 4) + ' px' : nf(pt, 4) + ' pt'));
      out.push(kv('Direction', dir));
      out.push(kv('Standard used', '1 pt = 1/72 in, CSS 1 px = 1/96 in, so 1 pt = 4/3 px'));
      out.push(kv('Root font size', nf(root, 2) + ' px'));
      out.push('');
      out.push(sub('Same length in every unit'));
      out.push(row(['Unit', 'Value', 'Note'], [-10, 12, -34]));
      const rows = [
        ['pt', pt, 'print typography'],
        ['px', px, 'CSS reference pixel at 96 dpi'],
        ['rem', px / root, 'relative to the root font size'],
        ['em', px / root, 'relative to the local font size'],
        ['%', (px / root) * 100, 'of the parent font size'],
        ['cm', px * 2.54 / 96, 'physical centimetres at 96 dpi'],
        ['mm', px * 25.4 / 96, 'physical millimetres at 96 dpi'],
        ['in', px / 96, 'physical inches at 96 dpi'],
      ];
      rows.forEach(([u, n, note]) => out.push(row([u, nf(n, 4), note], [-10, 12, -34])));
      out.push('');
      out.push(sub('Common point sizes'));
      [6, 7.5, 8, 9, 10, 10.5, 11, 12, 14, 16, 18, 24, 36, 48, 72].forEach((p) => {
        out.push(kv(p + ' pt', nf(p * 4 / 3, 2) + ' px   ' + nf((p * 4 / 3) / root, 3) + ' rem'));
      });
      out.push('');
      out.push(sub('Notes'));
      out.push('- Browsers use 96 dpi for CSS pixels, so 12 pt is 16 px regardless of screen density.');
      out.push('- Print workflows use 72 dpi, so keep print styles in pt and screen styles in px or rem.');
      if (!Number.isFinite(num(v.root, NaN))) out.push('- A root font size was not a number, so 16 px was assumed.');
      if (root !== 16) out.push('- The rem/em values assume a ' + nf(root, 0) + ' px root, not the browser default of 16 px.');
      return out.join('\n');
    },
  });

  /* ======================= 31. Smart Quotes Remover ======================= */
  add({
    id: 'scss-to-css-compiler',
    name: 'SCSS to CSS Compiler',
    group: 'Webmaster Tools',
    desc: 'Compile a practical subset of SCSS - $variables, nesting, & selectors, @mixin and @include - into plain CSS.',
    fields: [
      TA('code', 'SCSS source', "$brand: #0f172a;\n$radius: 6px;\n\n@mixin rounded($r: $radius) {\n  border-radius: $r;\n}\n\n.card {\n  padding: 16px;\n  background: $brand;\n  @include rounded(8px);\n\n  h2 {\n    margin: 0 0 8px;\n    color: #ffffff;\n  }\n\n  &:hover {\n    background: #1e293b;\n  }\n}\n\n@media (max-width: 640px) {\n  .card {\n    padding: 8px;\n  }\n}"),
      SEL('format', 'Output format', ['pretty', 'minified'], 'pretty'),
    ],
    run(v) {
      const src = clean(v.code);
      if (!src.trim()) return 'Paste SCSS source to compile.';
      const res = cssPre(src, 'scss', v.format === 'minified');
      const out = [];
      out.push(head('Compiled CSS'));
      out.push(kv('Rules emitted', grp(res.stats.rules)));
      out.push(kv('Declarations', grp(res.stats.decls)));
      out.push(kv('Variables resolved', grp(res.stats.vars)));
      out.push(kv('Mixins defined / included', grp(res.stats.mixins) + ' / ' + grp(res.stats.calls)));
      out.push(kv('Output size', fmtBytes(new TextEncoder().encode(res.css).length)));
      out.push('');
      out.push(sub('CSS'));
      out.push(res.css || '/* nothing to output */');
      if (res.warnings.length) {
        out.push('');
        out.push(sub('Warnings'));
        res.warnings.forEach((w) => out.push('- ' + w));
      }
      out.push('');
      out.push(sub('Supported subset'));
      out.push('- $variable: value; with lazy resolution, including inside mixin defaults.');
      out.push('- Nesting, & parent references (including &:hover and &-suffix).');
      out.push('- @mixin name($a, $b: default) { ... } and @include name(args);');
      out.push('- Nested @media blocks lifted around the current selector.');
      out.push('');
      out.push(sub('Not supported'));
      out.push('- @use, @forward, @import, @extend and placeholder selectors.');
      out.push('- @function, @each, @for and @if control flow.');
      out.push('- Colour maths (darken, mix) and interpolation #{...}.');
      return out.join('\n');
    },
  });
  add({
    id: 'smart-quotes-remover',
    name: 'Smart Quotes Remover',
    group: 'Webmaster Tools',
    desc: 'Convert curly quotes, dashes, ellipses, ligatures and non-breaking spaces to plain ASCII, with a count of everything replaced.',
    fields: [
      TA('text', 'Text', "The client said \u201cthe quote isn\u2019t final \u2014 we\u2019ll confirm by 5\u00a0p.m.\u201d \u2026 and then \u2018signed\u2019 it.\nShe added: \u201cAsk the caf\u00e9 \u2013 they\u2019re open \u2018til late\u2026\u201d"),
      SEL('dashes', 'Dashes', ['convert to hyphen', 'keep'], 'convert to hyphen'),
      SEL('ellipsis', 'Ellipsis', ['convert to three dots', 'keep'], 'convert to three dots'),
      SEL('ligatures', 'Ligatures', ['convert to letters', 'keep'], 'convert to letters'),
      SEL('spaces', 'Special spaces', ['normalise', 'keep'], 'normalise'),
    ],
    run(v) {
      const raw = clean(v.text);
      if (!raw.trim()) return 'Paste text with curly quotes to clean it up.';
      const counts = { quotes: 0, apostrophes: 0, dashes: 0, ellipsis: 0, ligatures: 0, spaces: 0 };
      let s = raw;
      s = s.replace(/[\u201c\u201d\u201e\u201f\u2033\u00ab\u00bb\u2039\u203a]/g, (c) => { counts.quotes++; return '"'; });
      s = s.replace(/[\u2018\u2019\u201a\u201b\u2032\u0060\u00b4]/g, (c) => { counts.apostrophes++; return "'"; });
      if (v.dashes !== 'keep') {
        s = s.replace(/[\u2013\u2014\u2012\u2015\u2212]/g, (c) => { counts.dashes++; return '-'; });
      }
      if (v.ellipsis !== 'keep') {
        s = s.replace(/\u2026/g, () => { counts.ellipsis++; return '...'; });
      }
      if (v.ligatures !== 'keep') {
        const lig = { '\ufb00': 'ff', '\ufb01': 'fi', '\ufb02': 'fl', '\ufb03': 'ffi', '\ufb04': 'ffl', '\ufb05': 'st', '\ufb06': 'st' };
        s = s.replace(/[\ufb00-\ufb06]/g, (c) => { counts.ligatures++; return lig[c] || c; });
      }
      if (v.spaces !== 'keep') {
        s = s.replace(/[\u00a0\u2007\u202f\u2009\u200a\u200b\u2060\ufeff]/g, () => { counts.spaces++; return ' '; });
        s = s.replace(/[ \t]+\n/g, '\n');
      }
      const total = Object.keys(counts).reduce((a, k) => a + counts[k], 0);
      const remaining = (s.match(/[\u2018-\u201f\u2013\u2014\u2026\u00a0]/g) || []).length;
      const out = [];
      out.push(head('Smart quotes and dashes cleaned'));
      out.push(kv('Characters changed', grp(total)));
      out.push(kv('Double quotes', grp(counts.quotes) + ' -> "'));
      out.push(kv('Single quotes / apostrophes', grp(counts.apostrophes) + " -> '"));
      out.push(kv('Dashes', v.dashes === 'keep' ? 'kept as typed' : grp(counts.dashes) + ' -> -'));
      out.push(kv('Ellipses', v.ellipsis === 'keep' ? 'kept' : grp(counts.ellipsis) + ' -> ...'));
      out.push(kv('Ligatures', v.ligatures === 'keep' ? 'kept' : grp(counts.ligatures) + ' expanded'));
      out.push(kv('Special spaces', v.spaces === 'keep' ? 'kept' : grp(counts.spaces) + ' normalised'));
      out.push(kv('Smart characters left', grp(remaining)));
      out.push('');
      out.push(sub('Clean text'));
      out.push(s);
      out.push('');
      out.push(sub('Checks'));
      if (total === 0) out.push('- Nothing to replace: the input was already plain ASCII.');
      if (remaining > 0) out.push('- ' + grp(remaining) + ' fancy character(s) remain because those categories are set to keep.');
      const straight = (s.match(/"/g) || []).length;
      if (straight % 2 !== 0) out.push('- An odd number of double quotes (' + grp(straight) + ') suggests an unmatched pair.');
      out.push('- Use this before pasting into code, SQL, CSV or shell commands, where curly quotes break parsing.');
      out.push('- Keep the original if the typography is for a printed page; curly quotes are correct there.');
      return out.join('\n');
    },
  });

  /* ======================= 30. SCSS to CSS ======================= */

  /* ======================= 32. TypeScript Playground ======================= */
  const looksLikeType = (t) => {
    let s = String(t).trim();
    if (!s || s.length > 140) return false;
    if (/;/.test(s)) return false;
    if (/[{}]/.test(s)) {
      let d = 0;
      let balanced = true;
      for (let k = 0; k < s.length; k++) {
        if (s[k] === '{') d++;
        else if (s[k] === '}') { d--; if (d < 0) balanced = false; }
      }
      if (!balanced || d !== 0) return false;
      if (!/^[^{}]*(\{[\s\S]*\})[^{}]*$/.test(s)) return false;
    }
    if (/[=+*%/!@#~^]/.test(s.replace(/=>/g, ' '))) return false;
    if (!/^[A-Za-z0-9_$.\s|&\[\]<>{},:'"()?-]+$/.test(s)) return false;
    if (/^\{/.test(s)) return true;
    const first = s.split(/[\[<|&,(\s]/)[0].replace(/^:/, '');
    const prims = ['string', 'number', 'boolean', 'any', 'unknown', 'void', 'never', 'object', 'symbol', 'bigint', 'null', 'undefined', 'this', 'true', 'false'];
    if (/^[A-Z]/.test(first)) return true;
    if (prims.indexOf(first) >= 0) return true;
    if (/\w\s*\[\s*\]/.test(s)) return true;
    if (/=>/.test(s)) return true;
    if (/^["']/.test(s)) return true;
    if (/^\d+\s*\|\s*\d+$/.test(s)) return true;
    return false;
  };
  const tsMask = (code) => {
    const store = [];
    let out = '';
    let i = 0;
    while (i < code.length) {
      const ch = code[i];
      if (ch === '/' && code[i + 1] === '/') {
        let j = code.indexOf('\n', i);
        if (j < 0) j = code.length;
        store.push(code.slice(i, j));
        out += '\u0001' + (store.length - 1) + '\u0002';
        i = j;
        continue;
      }
      if (ch === '/' && code[i + 1] === '*') {
        const j = code.indexOf('*/', i + 2);
        const end = j < 0 ? code.length : j + 2;
        store.push(code.slice(i, end));
        out += '\u0001' + (store.length - 1) + '\u0002';
        i = end;
        continue;
      }
      if (ch === '"' || ch === "'" || ch === '`') {
        let j = i + 1;
        while (j < code.length) {
          if (code[j] === '\\') { j += 2; continue; }
          if (code[j] === ch) { j++; break; }
          if (ch !== '`' && code[j] === '\n') break;
          j++;
        }
        store.push(code.slice(i, j));
        out += '\u0001' + (store.length - 1) + '\u0002';
        i = j;
        continue;
      }
      out += ch;
      i++;
    }
    return { masked: out, store };
  };
  const tsUnmask = (s, store) => s.replace(/\u0001(\d+)\u0002/g, (m, n) => (store[Number(n)] !== undefined ? store[Number(n)] : ''));
  const tsRemoveBlock = (code, headerRe) => {
    let out = code;
    let count = 0;
    let guard = 0;
    while (guard++ < 100) {
      headerRe.lastIndex = 0;
      const m = headerRe.exec(out);
      if (!m) break;
      const open = out.indexOf('{', m.index + m[0].length - 1);
      if (open < 0) break;
      let depth = 1;
      let j = open + 1;
      while (j < out.length && depth > 0) {
        if (out[j] === '{') depth++;
        else if (out[j] === '}') depth--;
        j++;
      }
      const start = m.index;
      out = out.slice(0, start) + out.slice(j);
      count++;
    }
    return { code: out, count };
  };
  const tsEnums = (code) => {
    let out = code;
    let count = 0;
    let guard = 0;
    const re = /(?:export\s+)?(?:const\s+)?enum\s+([A-Za-z_$][\w$]*)\s*\{/;
    while (guard++ < 50) {
      const m = re.exec(out);
      if (!m) break;
      const open = out.indexOf('{', m.index + m[0].length - 1);
      let depth = 1;
      let j = open + 1;
      while (j < out.length && depth > 0) {
        if (out[j] === '{') depth++;
        else if (out[j] === '}') depth--;
        j++;
      }
      const body = out.slice(open + 1, j - 1);
      const members = body.split(',').map((s) => s.trim()).filter(Boolean);
      const lines = members.map((mem) => {
        const eq = mem.indexOf('=');
        const key = (eq >= 0 ? mem.slice(0, eq) : mem).trim();
        const val = eq >= 0 ? mem.slice(eq + 1).trim() : JSON.stringify(key);
        return '  ' + key + ': ' + val;
      });
      const js = 'const ' + m[1] + ' = {\n' + lines.join(',\n') + '\n};';
      out = out.slice(0, m.index) + js + out.slice(j);
      count++;
    }
    return { code: out, count };
  };
  const tsStripTypes = (code) => {
    let out = '';
    let removed = 0;
    let braceDepth = 0;
    let parenDepth = 0;
    let i = 0;
    while (i < code.length) {
      const ch = code[i];
      if (ch === '{') { braceDepth++; out += ch; i++; continue; }
      if (ch === '}') { braceDepth = Math.max(0, braceDepth - 1); out += ch; i++; continue; }
      if (ch === '(') { parenDepth++; out += ch; i++; continue; }
      if (ch === ')') { parenDepth = Math.max(0, parenDepth - 1); out += ch; i++; continue; }
      if (ch !== ':') { out += ch; i++; continue; }
      let p = out.length - 1;
      while (p >= 0 && /\s/.test(out[p])) p--;
      const prev = p >= 0 ? out[p] : '';
      if (!/[A-Za-z0-9_$)\]}]/.test(prev)) { out += ch; i++; continue; }
      let j = i + 1;
      let depth = 0;
      let typeText = '';
      while (j < code.length) {
        const c = code[j];
        if (c === '{' && depth === 0) {
          const soFar = typeText.trim();
          if (soFar === '' || /[|&,]$/.test(soFar)) {
            let bd = 1;
            let k = j + 1;
            let inner = '{';
            while (k < code.length && bd > 0) {
              if (code[k] === '{') bd++;
              else if (code[k] === '}') bd--;
              if (bd > 0) inner += code[k];
              k++;
            }
            if (bd === 0) { typeText += inner + '}'; j = k; continue; }
          }
          break;
        }
        if (c === '(' || c === '[' || c === '<') { depth++; }
        else if (c === ')' || c === ']' || c === '>') {
          if (depth === 0) break;
          depth--;
        } else if (depth === 0 && (c === ',' || c === ';' || c === '=' || c === '{' || c === '}' || c === '\n')) break;
        typeText += c;
        j++;
      }
      const after = code[j] || '';
      const prevIsBracket = /[)\]}]/.test(prev);
      const allowedHere = parenDepth > 0 || braceDepth === 0 || prevIsBracket || after === '=' || after === ';';
      if (typeText.trim() && allowedHere && looksLikeType(typeText)) {
        out = out.replace(/\s+$/, '').replace(/\?\s*$/, '');
        if (/\s$/.test(typeText) && !/\s$/.test(out) && !/[({[,]$/.test(out)) out += ' ';
        removed++;
        i = j;
        continue;
      }
      out += ch;
      i++;
    }
    return { code: out, removed };
  };
  add({
    id: 'typescript-playground',
    name: 'TypeScript Playground',
    group: 'Webmaster Tools',
    desc: 'Strip TypeScript annotations, interfaces, enums and casts to plain JavaScript, with a report of every construct removed.',
    fields: [
      TA('code', 'TypeScript source', "interface User {\n  id: number;\n  name: string;\n  tags?: string[];\n}\n\ntype Frequency = 'daily' | 'weekly';\n\nenum Status {\n  Draft = 'draft',\n  Live = 'live',\n  Archived = 'archived',\n}\n\nexport function label(user: User, status: Status = Status.Draft): string {\n  const tags: string[] = user.tags ?? [];\n  const name = user.name as string;\n  return name + ' (' + status + ')' + (tags.length ? ' #' + tags.join(',') : '');\n}\n\nclass Report {\n  private rows: number[] = [];\n\n  add(row: number): void {\n    this.rows.push(row);\n  }\n}\n\nconst report = new Report();\nreport.add(3);"),
      F('indent', 'Indent size', 2),
    ],
    run(v) {
      const src = clean(v.code);
      if (!src.trim()) return 'Paste TypeScript to convert.';
      const masked = tsMask(src);
      let code = masked.masked;
      const report = [];
      const step = (label, fn) => {
        const before = code;
        const res = fn(code);
        code = res.code;
        if (res.count) report.push(label + ': ' + res.count);
        return before !== code;
      };
      code = code.replace(/(^|\n)[ \t]*import\s+type\s+[^;\n]+;/g, (m, pre) => { report.push('import type removed: 1'); return pre; });
      code = code.replace(/\bexport\s+type\b/g, 'type');
      step('interfaces removed', (c) => tsRemoveBlock(c, /(?:export\s+)?(?:default\s+)?interface\s+[A-Za-z_$][\w$]*\s*(?:<[^<>{}]*>)?\s*(?:extends\s+[^{]+)?\{/));
      step('type aliases removed', (c) => {
        let count = 0;
        const out = c.replace(/(?:^|\n)[ \t]*(?:export\s+)?type\s+[A-Za-z_$][\w$]*\s*(?:<[^<>{}]*>)?\s*=[^;]*;/g, (m) => { count++; return ''; });
        return { code: out, count };
      });
      step('enums converted to objects', (c) => tsEnums(c));
      step('abstract classes unwrapped', (c) => {
        let count = 0;
        const out = c.replace(/\babstract\s+class\s+/g, () => { count++; return 'class '; });
        return { code: out, count };
      });
      step('implements clauses removed', (c) => {
        let count = 0;
        const out = c.replace(/\s+implements\s+[^{]+(?=\{)/g, () => { count++; return ' '; });
        return { code: out, count };
      });
      step('access modifiers removed', (c) => {
        let count = 0;
        const out = c.replace(/\b(?:public|private|protected|readonly|override|declare)\s+(?=[A-Za-z_$#[])/g, () => { count++; return ''; });
        return { code: out, count };
      });
      step('type parameters removed', (c) => {
        let count = 0;
        const out = c
          .replace(/\b(class|function|interface)\s+([A-Za-z_$][\w$]*)\s*<[^<>{}]*>/g, (m, kw, name) => { count++; return kw + ' ' + name; })
          .replace(/\bnew\s+([A-Za-z_$][\w$.]*)\s*<[^<>{}]*>/g, (m, name) => { count++; return 'new ' + name; });
        return { code: out, count };
      });
      step('as / satisfies casts removed', (c) => {
        let count = 0;
        const out = c.replace(/\s+(?:as|satisfies)\s+[A-Za-z_$][\w$.<>[\]|&\s,]*?(?=[;,)\]}=\n]|$)/g, (m) => {
          if (/\bas\s+(?:const|any|unknown)\b/.test(m) || /^[^;{}]*$/.test(m)) { count++; return ''; }
          return m;
        });
        return { code: out, count };
      });
      step('non-null assertions removed', (c) => {
        let count = 0;
        const out = c.replace(/([A-Za-z0-9_$)\]])\s*!(?=[.;,)\]])/g, (m, keep) => { count++; return keep; });
        return { code: out, count };
      });
      step('optional markers removed', (c) => {
        let count = 0;
        const out = c.replace(/([A-Za-z0-9_$\]])\?(?=\s*[:,)])/g, (m, keep) => { count++; return keep; });
        return { code: out, count };
      });
      const ann = tsStripTypes(code);
      code = ann.code;
      if (ann.removed) report.push('type annotations removed: ' + ann.removed);
      code = code.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '').replace(/\n$/, '');
      const indentSize = clamp(num(v.indent, 2), 0, 8);
      if (indentSize !== 2) {
        code = code.split('\n').map((ln) => {
          const m = ln.match(/^ +/);
          if (!m) return ln;
          const levels = Math.floor(m[0].length / 2);
          return ' '.repeat(levels * indentSize) + ln.slice(m[0].length);
        }).join('\n');
      }
      const js = tsUnmask(code, masked.store);
      const braces = (js.match(/{/g) || []).length - (js.match(/}/g) || []).length;
      const leftover = [];
      if (/\binterface\s+[A-Z]/.test(js)) leftover.push('interface');
      if (/(^|\n)\s*type\s+[A-Z]/.test(js)) leftover.push('type alias');
      if (/@\w+\(/.test(js)) leftover.push('decorator');
      if (/<[A-Z][\w$]*(,|\s*=\s*)/.test(js)) leftover.push('generic');
      const out = [];
      out.push(head('TypeScript to JavaScript'));
      out.push(kv('Input size', fmtBytes(new TextEncoder().encode(src).length)));
      out.push(kv('Output size', fmtBytes(new TextEncoder().encode(js).length)));
      out.push(kv('Brace balance', braces === 0 ? 'balanced' : braces + ' unclosed brace(s) - review the output'));
      out.push(kv('Lines', grp(js.split('\n').length)));
      out.push('');
      out.push(sub('Transformations'));
      if (!report.length) out.push('- No TypeScript-only syntax was found; the source is already plain JavaScript.');
      report.forEach((r) => out.push('- ' + r));
      out.push('');
      out.push(sub('JavaScript'));
      out.push(js);
      out.push('');
      if (leftover.length) {
        out.push(sub('May need manual work'));
        leftover.forEach((l) => out.push('- Leftover ' + l + ' detected in the output.'));
      }
      out.push(sub('Notes'));
      out.push('- This is a best-effort source transform for reading and quick experiments, not the official compiler.');
      out.push('- Types, interfaces and enums carry no runtime behaviour, so removing them preserves logic.');
      out.push('- Decorators, namespaces, JSX and overload signatures need a real transpiler.');
      out.push('- Run the result through a linter before shipping it.');
      return out.join('\n');
    },
  });

  /* ======================= 33. Unix Permissions ======================= */
  const permParse = (input) => {
    const t = String(input == null ? '' : input).trim().replace(/^0o/i, '');
    if (/^[0-7]{3,4}$/.test(t)) {
      const oct = t.padStart(4, '0');
      return {
        special: parseInt(oct[0], 10),
        user: parseInt(oct[1], 10),
        group: parseInt(oct[2], 10),
        other: parseInt(oct[3], 10),
        source: 'octal',
      };
    }
    const m = t.match(/^([r-][w-][xsStT-])([r-][w-][xsStT-])([r-][w-][xsStT-])$/);
    if (m) {
      let special = 0;
      const trip = m.slice(1).map((part, idx) => {
        let v = 0;
        if (part[0] === 'r') v += 4;
        if (part[1] === 'w') v += 2;
        if (part[2] === 'x') v += 1;
        if (part[2] === 's' || part[2] === 'S') { v += 1; special += idx === 0 ? 4 : 2; }
        if (part[2] === 't' || part[2] === 'T') { v += 1; special += 1; }
        return v;
      });
      return { special, user: trip[0], group: trip[1], other: trip[2], source: 'symbolic' };
    }
    return null;
  };
  const permSymbolic = (p) => {
    const tri = (v, special, isUser, isOther) => {
      const r = v & 4 ? 'r' : '-';
      const w = v & 2 ? 'w' : '-';
      let x = v & 1 ? 'x' : '-';
      if (isUser && special & 4) x = v & 1 ? 's' : 'S';
      if (!isUser && !isOther && special & 2) x = v & 1 ? 's' : 'S';
      if (isOther && special & 1) x = v & 1 ? 't' : 'T';
      return r + w + x;
    };
    return tri(p.user, p.special, true, false) + tri(p.group, p.special, false, false) + tri(p.other, p.special, false, true);
  };
  add({
    id: 'unix-permission-calculator',
    name: 'Unix Permission Calculator (chmod)',
    group: 'Webmaster Tools',
    desc: 'Convert between octal and symbolic Unix permissions, decode special bits, apply a umask and print the matching chmod command.',
    fields: [
      X('mode', 'Permission (octal like 755, or symbolic rwxr-xr-x)', '755'),
      SEL('target', 'Target', ['file', 'directory'], 'file'),
      X('umask', 'umask to apply (octal, blank to skip)', '022'),
      X('path', 'Path for the chmod example', 'deploy.sh'),
    ],
    run(v) {
      const p = permParse(v.mode);
      if (!p) return 'Enter a permission as octal (755, 0644, 2775) or symbolic (rwxr-xr-x).';
      const oct = (p.special ? String(p.special) : '') + String(p.user) + String(p.group) + String(p.other);
      const sym = permSymbolic(p);
      const path = clean(v.path).trim() || 'file';
      const target = v.target === 'directory' ? 'directory' : 'file';
      const out = [];
      out.push(head('Unix permissions'));
      out.push(kv('Input', String(v.mode).trim() + ' (' + p.source + ')'));
      out.push(kv('Octal', oct.padStart(3, '0')));
      out.push(kv('Symbolic', sym));
      out.push(kv('Numeric value', grp(parseInt(oct.padStart(4, '0'), 8))));
      out.push(kv('Target', target + ' (' + path + ')'));
      out.push('');
      out.push(sub('Bits'));
      out.push(row(['Class', 'Read', 'Write', 'Execute', 'Octal'], [-14, 6, 7, 9, 6]));
      [['user (owner)', p.user, p.special & 4], ['group', p.group, p.special & 2], ['other', p.other, p.special & 1]].forEach(([name, val, sp]) => {
        out.push(row([name, val & 4 ? 'yes' : '-', val & 2 ? 'yes' : '-', val & 1 ? 'yes' : '-', String(val)], [-14, 6, 7, 9, 6]));
      });
      out.push('');
      out.push(sub('Special bits'));
      out.push(kv('setuid (4000)', p.special & 4 ? 'SET - runs as the file owner' : 'not set'));
      out.push(kv('setgid (2000)', p.special & 2 ? 'SET - runs with the group, or new files inherit the group' : 'not set'));
      out.push(kv('sticky (1000)', p.special & 1 ? 'SET - only owners can delete inside the directory' : 'not set'));
      out.push('');
      out.push(sub('chmod commands'));
      out.push('  chmod ' + oct.padStart(3, '0') + ' ' + path);
      out.push('  chmod u=' + ((p.user & 4 ? 'r' : '') + (p.user & 2 ? 'w' : '') + (p.user & 1 ? 'x' : '') || '') +
        ',g=' + ((p.group & 4 ? 'r' : '') + (p.group & 2 ? 'w' : '') + (p.group & 1 ? 'x' : '') || '') +
        ',o=' + ((p.other & 4 ? 'r' : '') + (p.other & 2 ? 'w' : '') + (p.other & 1 ? 'x' : '') || '') + ' ' + path);
      if (p.special) out.push('  # the special bits need the 4-digit form: chmod ' + oct.padStart(4, '0') + ' ' + path);
      out.push('');
      const umaskRaw = clean(v.umask).trim();
      const um = umaskRaw ? permParse(umaskRaw) : null;
      if (umaskRaw && !um) {
        out.push(sub('umask'));
        out.push('"' + trunc(umaskRaw, 20) + '" is not a valid octal umask; skipping that calculation.');
        out.push('');
      } else if (um) {
        const umOct = String(um.user) + String(um.group) + String(um.other);
        const eff = { user: p.user & ~um.user, group: p.group & ~um.group, other: p.other & ~um.other };
        const effSym = permSymbolic({ special: 0, user: eff.user, group: eff.group, other: eff.other });
        const defFile = 0o666, defDir = 0o777;
        const base = target === 'directory' ? defDir : defFile;
        const mask = (um.user << 6) | (um.group << 3) | um.other;
        const result = base & ~mask;
        out.push(sub('umask effect'));
        out.push(kv('umask', umOct + ' (' + permSymbolic({ special: 0, user: um.user, group: um.group, other: um.other }) + ')'));
        out.push(kv('Permissions actually granted', permSymbolic({ special: p.special, user: eff.user, group: eff.group, other: eff.other })));
        out.push(kv('New ' + target + ' created with', ((result >> 6) & 7) + '' + ((result >> 3) & 7) + '' + (result & 7)));
        out.push(kv('Formula', (target === 'directory' ? '777' : '666') + ' AND NOT ' + umOct + ' = ' + (((result >> 6) & 7) + '' + ((result >> 3) & 7) + '' + (result & 7))));
        out.push('');
        out.push('- A umask only removes bits; it can never grant access that the mode lacks.');
      }
      out.push('');
      out.push(sub('Safety notes'));
      if (p.other & 2) out.push('- World-writable (o+w): any local user can modify this. Avoid it on scripts and config.');
      if (p.other & 2 && p.special & 1) out.push('- World-writable with the sticky bit is the /tmp pattern - acceptable only in a temp directory.');
      if (target === 'directory' && !(p.user & 1)) out.push('- A directory without the owner execute bit cannot be entered, even by its owner.');
      if ((p.user & 2) && (p.other & 2) && target === 'file') out.push('- Keep executables at 755 and data files at 644 unless a group genuinely needs write access.');
      if (p.special & 4) out.push('- setuid on a shell script is ignored by most modern kernels; setuid binaries need careful review.');
      if (!(p.other & 2) && !(p.special & 4)) out.push('- No world-writable or setuid bits: nothing alarming in this mode.');
      return out.join('\n');
    },
  });

  /* ======================= 34. URL Parser ======================= */
  const urlParse = (raw) => {
    const s = String(raw == null ? '' : raw).trim();
    if (!s) return null;
    let scheme = '';
    let rest = s;
    const sm = s.match(/^([A-Za-z][A-Za-z0-9+.-]*):/);
    if (sm) { scheme = sm[1].toLowerCase(); rest = s.slice(sm[0].length); }
    let frag = '';
    const hashIdx = rest.indexOf('#');
    if (hashIdx >= 0) { frag = rest.slice(hashIdx + 1); rest = rest.slice(0, hashIdx); }
    let query = '';
    const qIdx = rest.indexOf('?');
    if (qIdx >= 0) { query = rest.slice(qIdx + 1); rest = rest.slice(0, qIdx); }
    let userinfo = '';
    let host = '';
    let port = '';
    let path = '';
    if (rest.slice(0, 2) === '//') {
      const slash = rest.indexOf('/', 2);
      const authority = slash < 0 ? rest.slice(2) : rest.slice(2, slash);
      path = slash < 0 ? '' : rest.slice(slash);
      const at = authority.lastIndexOf('@');
      let hostPort = authority;
      if (at >= 0) { userinfo = authority.slice(0, at); hostPort = authority.slice(at + 1); }
      const pm = hostPort.match(/^(.*):(\d*)$/);
      if (pm) { host = pm[1]; port = pm[2]; } else host = hostPort;
    } else {
      path = rest;
    }
    return { scheme, userinfo, host, port, path, query, frag, raw: s };
  };
  const safeDecode = (s) => {
    try { return decodeURIComponent(String(s).replace(/\+/g, ' ')); } catch (e) { return String(s); }
  };
  add({
    id: 'url-parser',
    name: 'URL Parser',
    group: 'Webmaster Tools',
    desc: 'Break a URL into scheme, host, port, path, query and fragment, decode the parameters and flag common tracking or security issues.',
    fields: [
      X('url', 'URL', 'https://shop.example.com:8443/catalog/items?category=bottles&page=2&utm_source=newsletter&sort=price%20asc#reviews'),
      SEL('decode', 'Decode parameters', ['yes', 'no'], 'yes'),
    ],
    run(v) {
      const u = urlParse(v.url);
      if (!u) return 'Paste a URL such as https://example.com/path?q=1 to parse it.';
      const decode = v.decode !== 'no';
      const scheme = u.scheme || '(none)';
      const isHttp = scheme === 'http' || scheme === 'https';
      const defaultPort = scheme === 'http' ? '80' : scheme === 'https' ? '443' : '';
      const effectivePort = u.port || defaultPort || '';
      const params = [];
      if (u.query) {
        u.query.split('&').forEach((pair) => {
          if (!pair) return;
          const eq = pair.indexOf('=');
          const rawK = eq >= 0 ? pair.slice(0, eq) : pair;
          const rawV = eq >= 0 ? pair.slice(eq + 1) : '';
          params.push({
            key: decode ? safeDecode(rawK) : rawK,
            value: decode ? safeDecode(rawV) : rawV,
            raw: pair,
          });
        });
      }
      const out = [];
      out.push(head('URL breakdown'));
      out.push(kv('Original', trunc(u.raw, 96)));
      out.push('');
      out.push(sub('Components'));
      out.push(kv('Scheme', scheme));
      out.push(kv('User info', u.userinfo ? trunc(u.userinfo, 40) : '(none)'));
      out.push(kv('Host', u.host || '(none)'));
      out.push(kv('Port', u.port ? u.port + (u.port === defaultPort ? ' (default for ' + scheme + ')' : ' (non-default)') : defaultPort ? defaultPort + ' (default)' : '(none)'));
      out.push(kv('Path', u.path || '/'));
      out.push(kv('Query string', u.query ? trunc(u.query, 80) : '(none)'));
      out.push(kv('Fragment', u.frag ? '#' + trunc(u.frag, 40) : '(none)'));
      out.push(kv('Reconstructed', scheme + '://' + (u.userinfo ? u.userinfo + '@' : '') + (u.host || '') +
        (u.port && u.port !== defaultPort ? ':' + u.port : '') + (u.path || '/') +
        (u.query ? '?' + u.query : '') + (u.frag ? '#' + u.frag : '')));
      out.push('');
      out.push(sub('Query parameters (' + params.length + ')'));
      if (!params.length) {
        out.push('(none)');
      } else {
        out.push(row(['#', 'Key', 'Value'], [-3, -24, -40]));
        params.slice(0, 25).forEach((p, i) => out.push(row([String(i + 1), trunc(p.key, 24), trunc(p.value || '(empty)', 40)], [-3, -24, -40])));
        if (params.length > 25) out.push('    ... ' + grp(params.length - 25) + ' more parameters');
      }
      out.push('');
      out.push(sub('Checks'));
      if (!u.scheme) out.push('- No scheme: this is a relative or protocol-relative reference, not an absolute URL.');
      if (scheme === 'http') out.push('- Plain http: browsers mark the page "not secure" and mixed-content rules may block assets.');
      if (u.userinfo) out.push('- Credentials in the URL are visible in logs, history and referrers; remove them.');
      if (u.port && u.port !== defaultPort) out.push('- Non-default port ' + u.port + ' may be blocked by corporate firewalls.');
      if (!u.host && u.scheme) out.push('- The scheme is present but there is no //host part.');
      if (/[A-Z]/.test(u.path)) out.push('- Uppercase characters in the path are case-sensitive on most servers.');
      if (/\/\//.test(u.path.slice(1))) out.push('- Double slash in the path can produce a 404 on some servers.');
      if (/\s/.test(u.raw)) out.push('- The URL contains whitespace; it must be percent-encoded (%20).');
      if (/%[^0-9A-Fa-f]|%$/.test(u.raw)) out.push('- Percent-encoding looks broken somewhere in the URL.');
      if (u.raw.length > 2000) out.push('- Over 2000 characters: some proxies and older browsers truncate it.');
      const tracking = params.filter((p) => /^(utm_[\w-]+|gclid|fbclid|msclkid|mc_[\w-]+|ref|source)$/i.test(p.key));
      if (tracking.length) out.push('- Tracking parameters present: ' + tracking.map((p) => p.key).slice(0, 6).join(', '));
      const dupes = params.map((p) => p.key).filter((k, i, arr) => arr.indexOf(k) !== i);
      if (dupes.length) out.push('- Repeated parameter key(s): ' + uniq(dupes).slice(0, 5).join(', ') + ' - only the first is usually read.');
      const risky = params.filter((p) => /^(next|redirect|url|return|callback)$/i.test(p.key) && /^https?:/i.test(p.value));
      if (risky.length) out.push('- An open-redirect style parameter points at another site: ' + trunc(risky[0].key, 20) + '=' + trunc(risky[0].value, 40));
      if (!/^(https?|mailto|tel|ftp|file|ws|wss)$/.test(scheme) && scheme !== '(none)') out.push('- Unusual scheme "' + scheme + '" - check it is intended.');
      out.push('');
      out.push(sub('Notes'));
      out.push('- Path segments: ' + (u.path.split('/').filter(Boolean).length || 0) + ' (' + trunc(u.path, 60) + ')');
      out.push('- Encoding: use encodeURIComponent per parameter value and encodeURI for whole paths.');
      out.push('- Remove utm_* before sharing a link in print or chat unless you need the attribution.');
      return out.join('\n');
    },
  });

  /* ======================= 35. UTM Builder ======================= */
  add({
    id: 'utm-builder',
    name: 'UTM Builder',
    group: 'Webmaster Tools',
    desc: 'Assemble a campaign URL with clean, validated UTM parameters, and check any tags already present on the base link.',
    fields: [
      X('base', 'Landing page URL', 'https://airtap.ai/pricing'),
      X('source', 'Campaign source (utm_source)', 'newsletter'),
      X('medium', 'Campaign medium (utm_medium)', 'email'),
      X('campaign', 'Campaign name (utm_campaign)', 'launch-q1'),
      X('term', 'Campaign term (utm_term, optional)', 'steel-bottle'),
      X('content', 'Campaign content (utm_content, optional)', 'header-cta'),
      SEL('existing', 'Existing parameters in the base URL', ['keep', 'replace'], 'keep'),
    ],
    run(v) {
      const baseRaw = clean(v.base).trim();
      if (!baseRaw) return 'Enter the landing page URL for the campaign.';
      const cleaned = (s) => clean(s).trim().replace(/\s+/g, '-').toLowerCase().replace(/[^a-z0-9._~-]/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
      const source = cleaned(v.source);
      const medium = cleaned(v.medium);
      const campaign = cleaned(v.campaign);
      const term = cleaned(v.term);
      const content = cleaned(v.content);
      const warnings = [];
      if (!source) warnings.push('utm_source is empty - analytics will group the traffic as (direct) / (none).');
      if (!medium) warnings.push('utm_medium is empty - set email, cpc, social, referral or display.');
      if (!campaign) warnings.push('utm_campaign is empty - without it you cannot compare launches.');
      ['source', 'medium', 'campaign', 'term', 'content'].forEach((k) => {
        const original = clean(v[k]).trim();
        const norm = cleaned(v[k]);
        if (original && original !== norm) warnings.push('utm_' + k + ' was normalised from "' + trunc(original, 30) + '" to "' + norm + '".');
        if (norm.length > 60) warnings.push('utm_' + k + ' is ' + norm.length + ' characters; keep values under 60 for readable reports.');
      });
      if (/^(email|newsletter|e-mail)$/.test(medium) && !/email/.test(medium)) warnings.push('Medium "' + medium + '" looks like email - GA4 expects the literal value "email".');
      let basePart = baseRaw;
      let baseQuery = '';
      let baseHash = '';
      const hashIdx = baseRaw.indexOf('#');
      if (hashIdx >= 0) { baseHash = baseRaw.slice(hashIdx); basePart = baseRaw.slice(0, hashIdx); }
      const qIdx = basePart.indexOf('?');
      if (qIdx >= 0) { baseQuery = basePart.slice(qIdx + 1); basePart = basePart.slice(0, qIdx); }
      const existingPairs = [];
      const keptPairs = [];
      if (baseQuery) {
        baseQuery.split('&').filter(Boolean).forEach((pair) => {
          const key = safeDecode(pair.split('=')[0]);
          existingPairs.push(key);
          if (!/^utm_/i.test(key) || v.existing === 'keep') keptPairs.push(pair);
        });
      }
      const utmPairs = [];
      if (source) utmPairs.push('utm_source=' + encodeURIComponent(source));
      if (medium) utmPairs.push('utm_medium=' + encodeURIComponent(medium));
      if (campaign) utmPairs.push('utm_campaign=' + encodeURIComponent(campaign));
      if (term) utmPairs.push('utm_term=' + encodeURIComponent(term));
      if (content) utmPairs.push('utm_content=' + encodeURIComponent(content));
      const finalQuery = keptPairs.concat(utmPairs).join('&');
      let finalUrl = basePart + (finalQuery ? '?' + finalQuery : '') + baseHash;
      if (!/^https?:\/\//i.test(finalUrl)) {
        finalUrl = 'https://' + finalUrl.replace(/^\/+/, '');
        warnings.push('The base URL had no http(s) scheme, so https:// was added.');
      }
      const found = ['utm_source', 'utm_medium', 'utm_campaign'].filter((k) => existingPairs.map((p) => p.toLowerCase()).indexOf(k) >= 0);
      const out = [];
      out.push(head('Campaign URL'));
      out.push(kv('Source', source || '(missing)'));
      out.push(kv('Medium', medium || '(missing)'));
      out.push(kv('Campaign', campaign || '(missing)'));
      out.push(kv('Term', term || '(not set)'));
      out.push(kv('Content', content || '(not set)'));
      out.push(kv('Final URL length', grp(finalUrl.length) + ' characters'));
      out.push('');
      out.push(sub('Final URL'));
      out.push(finalUrl);
      out.push('');
      out.push(sub('Parameters'));
      out.push(row(['Key', 'Value'], [-16, -52]));
      if (keptPairs.length) keptPairs.forEach((pair) => out.push(row([safeDecode(pair.split('=')[0]) || '(blank)', trunc(safeDecode(pair.split('=').slice(1).join('=')), 52)], [-16, -52])));
      [['utm_source', source], ['utm_medium', medium], ['utm_campaign', campaign], ['utm_term', term], ['utm_content', content]]
        .filter(([k, val]) => val).forEach(([k, val]) => out.push(row([k, trunc(val, 52)], [-16, -52])));
      out.push('');
      if (found.length) {
        out.push(sub('Existing tags on the base URL'));
        out.push('- Found ' + found.join(', ') + ' - ' + (v.existing === 'keep' ? 'kept, so duplicates may appear.' : 'replaced by the values above.'));
        out.push('');
      }
      if (warnings.length) {
        out.push(sub('Warnings'));
        warnings.forEach((w) => out.push('- ' + w));
        out.push('');
      }
      out.push(sub('Channel reminders'));
      out.push('- Paid search: medium=cpc, source=google, plus a term for the keyword.');
      out.push('- Email: medium=email, source=newsletter, content for the specific link position.');
      out.push('- Social: medium=social, source=instagram, content for the post identifier.');
      out.push('- Keep the same campaign spelling everywhere; "launch-q1" and "Launch Q1" become two rows in reports.');
      out.push('');
      out.push(sub('Hygiene'));
      out.push('- Lowercase, hyphen-separated values only - no spaces, no capitals.');
      out.push('- Never tag internal links; it starts a new session and breaks attribution.');
      out.push('- Tag once at the source of the traffic, not in a redirect chain.');
      return out.join('\n');
    },
  });
})();
