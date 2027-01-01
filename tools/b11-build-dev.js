(() => {
  'use strict';
  const { fmt, num } = window.B10;
  const t = window.B10.t;

  t('b11-drywall', 'math', 'build', 'Drywall Sheets & Compound', 'Sheets, screws and joint compound for a wall area.', [['area', 'Area (ft²)', 400], ['sheet', 'Sheet size (ft²)', 32], ['waste', 'Wastage %', 10]], (v) => {
    const s = Math.ceil(num(v.area, 0) * (1 + num(v.waste, 10) / 100) / (num(v.sheet, 32) || 32));
    return `Sheets: ${fmt(s, 0)}\nScrews: ${fmt(s * 32, 0)}\nJoint compound: ${fmt(Math.ceil(s * 3.3), 0)} lb`;
  });

  t('b11-studs', 'math', 'build', 'Framing Stud Count', 'Wall studs needed at a set spacing.', [['len', 'Wall length (ft)', 12], ['spacing', 'Stud spacing (in)', 16], ['openings', 'Openings (doors/windows)', 1]], (v) => {
    const n = Math.floor(num(v.len, 0) * 12 / (num(v.spacing, 16) || 16)) + 1 + 2 * num(v.openings, 0);
    return `Studs: ${fmt(Math.max(0, n), 0)}\nPlates (2 per wall): 2 × length = ${fmt(num(v.len, 0) * 2, 1)} ft`;
  });

  t('b11-shingles', 'math', 'build', 'Roofing Shingles', 'Bundles of shingles from roof area and squares.', [['area', 'Roof area (ft²)', 1200], ['waste', 'Wastage %', 10]], (v) => {
    const sq = num(v.area, 0) / 100;
    const b = Math.ceil(sq * 3 * (1 + num(v.waste, 10) / 100));
    return `Squares: ${fmt(sq, 2)}\nBundles: ${fmt(b, 0)}\nRidge cap bundles: ${fmt(Math.ceil(sq * 0.3), 0)}`;
  });

  t('b11-decking', 'math', 'build', 'Decking Boards', 'Number of deck boards for a deck area.', [['area', 'Deck area (ft²)', 200], ['width', 'Board width (in)', 5.5], ['len', 'Board length (ft)', 12], ['gap', 'Gap (in)', 0.25]], (v) => {
    const w = (num(v.width, 5.5) + num(v.gap, 0)) / 12;
    const bl = num(v.len, 12) || 12;
    const boards = Math.ceil(num(v.area, 0) / (w * bl));
    return `Boards needed: ${fmt(boards, 0)}\nBoard feet: ${fmt(num(v.area, 0) * 1.05, 0)}`;
  });

  t('b11-deck-stain', 'math', 'build', 'Deck Stain Coverage', 'Gallons of stain for a deck.', [['area', 'Area (ft²)', 300], ['coats', 'Coats', 2], ['cov', 'Coverage (ft²/gal)', 250]], (v) => {
    const g = num(v.area, 0) * num(v.coats, 1) / (num(v.cov, 250) || 250);
    return `Stain needed: ${fmt(g, 2)} gallons\n(${fmt(g * 3.785, 2)} litres)`;
  });

  t('b11-fence', 'math', 'build', 'Fence Panels & Posts', 'Fence sections, posts and rails for a run.', [['len', 'Fence length (ft)', 100], ['panel', 'Panel width (ft)', 8], ['rails', 'Rails per panel', 2]], (v) => {
    const p = Math.ceil(num(v.len, 0) / (num(v.panel, 8) || 8));
    return `Panels: ${fmt(p, 0)}\nPosts: ${fmt(p + 1, 0)}\nRails: ${fmt(p * num(v.rails, 2), 0)}\nConcrete bags (1/post): ${fmt(p + 1, 0)}`;
  });

  t('b11-insulation', 'math', 'build', 'Insulation R-Value & Batts', 'Batts needed for an area at a chosen R-value.', [['area', 'Area (ft²)', 500], ['r', 'R-value per inch', 3.2], ['thk', 'Thickness (in)', 3.5]], (v) => {
    return `R-value: ${fmt(num(v.r, 3.2) * num(v.thk, 3.5), 1)}\nBatts (15×93 in ≈ 9.7 ft²): ${fmt(Math.ceil(num(v.area, 0) / 9.7), 0)}\nBags of loose fill (approx): ${fmt(Math.ceil(num(v.area, 0) / 40), 0)}`;
  });

  t('b11-stairs', 'math', 'build', 'Stair Rise & Run', 'Balanced risers and treads for a total height.', [['rise', 'Total height (in)', 108], ['treads', 'Number of treads', 14]], (v) => {
    const n = Math.max(1, Math.round(num(v.treads, 14)));
    const r = num(v.rise, 0) / n;
    return `Risers: ${n}\nRise per step: ${fmt(r, 2)} in\nRun (11 in treads): ${fmt((n - 1) * 11, 1)} in\n${r > 7.75 || r < 4 ? 'Check local code — rise usually 7-7.75 in.' : 'Within typical range.'}`;
  });

  t('b11-wallpaper', 'math', 'build', 'Wallpaper Rolls', 'Rolls needed from wall area and roll size.', [['area', 'Wall area (ft²)', 300], ['roll', 'Coverage per roll (ft²)', 56], ['waste', 'Pattern repeat waste %', 15]], (v) => {
    return `Rolls: ${fmt(Math.ceil(num(v.area, 0) * (1 + num(v.waste, 15) / 100) / (num(v.roll, 56) || 56)), 0)}`;
  });

  t('b11-grout', 'math', 'build', 'Tile Grout & Thinset', 'Grout and adhesive for a tiled area.', [['area', 'Area (ft²)', 200], ['tilesize', 'Tile size (in)', 12], ['gap', 'Joint width (mm)', 3]], (v) => {
    const g = num(v.area, 0) * 0.0035 * (num(v.gap, 3) / 3) * (12 / (num(v.tilesize, 12) || 12));
    return `Grout: ${fmt(g, 1)} kg\nThinset: ${fmt(num(v.area, 0) * 0.5, 0)} kg (approx 0.5 kg/ft²)`;
  });

  t('b11-gravel', 'math', 'build', 'Gravel / Sand / Topsoil', 'Cubic yards and tons for a volume.', [['l', 'Length (ft)', 20], ['w', 'Width (ft)', 10], ['d', 'Depth (in)', 4], ['density', 'Density (lb/ft³)', 105]], (v) => {
    const cuft = num(v.l, 0) * num(v.w, 0) * num(v.d, 0) / 12;
    return `Cubic feet: ${fmt(cuft, 1)}\nCubic yards: ${fmt(cuft / 27, 2)}\nWeight: ${fmt(cuft * num(v.density, 105) / 2000, 2)} tons`;
  });

  t('b11-sod', 'math', 'build', 'Sod / Turf Area', 'Rolls of sod and pallets for a lawn.', [['area', 'Lawn area (ft²)', 1000], ['roll', 'Roll size (ft²)', 10]], (v) => {
    const rolls = Math.ceil(num(v.area, 0) / (num(v.roll, 10) || 10));
    return `Sod rolls: ${fmt(rolls, 0)}\nPallets (500 ft² each): ${fmt(Math.ceil(num(v.area, 0) / 500), 0)}`;
  });

  t('b11-asphalt', 'math', 'build', 'Asphalt Tonnage', 'Hot mix asphalt needed for a driveway.', [['l', 'Length (ft)', 30], ['w', 'Width (ft)', 10], ['thk', 'Thickness (in)', 2]], (v) => {
    const tons = num(v.l, 0) * num(v.w, 0) * (num(v.thk, 2) / 12) * 145 / 2000;
    return `Tonnage: ${fmt(tons * 1.1, 2)} tons (with 10% compaction allowance)`;
  });

  t('b11-siding', 'math', 'build', 'Siding Squares', 'Squares of siding from wall area.', [['area', 'Wall area (ft²)', 1200], ['waste', 'Wastage %', 10]], (v) => {
    const sq = num(v.area, 0) / 100 * (1 + num(v.waste, 10) / 100);
    return `Squares: ${fmt(sq, 2)}\nBoard feet (approx): ${fmt(sq * 100, 0)}`;
  });

  // ---------- dev / webmaster ----------
  t('b11-yaml-fmt', 'dev', 'dev', 'YAML Indent Checker', 'Normalize indentation and spot tabs or odd spacing.', [['text', 'YAML text', 'a: 1\nb:\n  c: 2', 'text']], (v) => {
    const lines = String(v.text || '').split(/\r?\n/);
    let bad = 0;
    const out = lines.map((l) => {
      if (/^\t/.test(l) || /^\s*\t/.test(l)) bad++;
      const m = l.match(/^( *)(.*)$/);
      const indent = m[1].length;
      const step = Math.round(indent / 2) * 2;
      return ' '.repeat(step) + m[2];
    }).join('\n');
    return (bad ? `Tabs found on ${bad} line(s) — YAML does not allow them.\n\n` : '') + out;
  });

  t('b11-xml-fmt', 'dev', 'dev', 'XML Formatter', 'Pretty-print XML with indentation.', [['text', 'XML', '<a><b>1</b><c>2</c></a>', 'text']], (v) => {
    const raw = String(v.text || '').replace(/>\s*</g, '><');
    let lvl = 0;
    return raw.replace(/<([^>]+)>/g, (m) => {
      const tag = m.slice(1, -1);
      if (tag.startsWith('/')) { lvl = Math.max(0, lvl - 1); return '\n' + '  '.repeat(lvl) + m; }
      if (tag.endsWith('/') || tag.startsWith('?') || tag.startsWith('!')) return '\n' + '  '.repeat(lvl) + m;
      const out = '\n' + '  '.repeat(lvl) + m;
      lvl++;
      return out;
    }).trim();
  });

  t('b11-sql-fmt', 'dev', 'dev', 'SQL Formatter', 'Uppercase keywords and put major clauses on new lines.', [['sql', 'SQL query', 'select a,b from users where id=1 order by a', 'text']], (v) => {
    let s = String(v.sql || '').trim();
    const kw = ['select', 'from', 'where', 'group by', 'order by', 'having', 'limit', 'join', 'left join', 'inner join', 'insert into', 'update', 'delete from', 'set', 'values'];
    kw.forEach((k) => { s = s.replace(new RegExp('\\b' + k + '\\b', 'gi'), '\n' + k.toUpperCase()); });
    return s.replace(/^\n/, '').replace(/\n\s*\n/g, '\n');
  });

  t('b11-json-sql', 'dev', 'dev', 'JSON → SQL INSERT', 'Turn a JSON object into an INSERT statement.', [['table', 'Table name', 'users', 'text'], ['json', 'JSON object or array', '[{"id":1,"name":"A"}]', 'text']], (v) => {
    let d; try { d = JSON.parse(v.json); } catch (e) { return 'Invalid JSON'; }
    const rows = Array.isArray(d) ? d : [d];
    if (!rows.length) return 'Empty';
    const cols = Object.keys(rows[0]).filter((c) => /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(c));
    if (!cols.length) return 'No valid columns';
    const esc = (x) => x == null ? 'NULL' : typeof x === 'number' ? String(x) : "'" + String(x).replace(/'/g, "''") + "'";
    const lines = rows.map((r) => '  (' + cols.map((c) => esc(r[c])).join(', ') + ')');
    return `INSERT INTO ${String(v.table || 'table').replace(/[^a-zA-Z0-9_]/g, '')} (${cols.join(', ')})\nVALUES\n${lines.join(',\n')};`;
  });

  t('b11-json-ts', 'dev', 'dev', 'JSON → TypeScript Interface', 'Generate a TypeScript interface from JSON.', [['name', 'Interface name', 'User', 'text'], ['json', 'JSON', '{"id":1,"name":"A"}', 'text']], (v) => {
    let d; try { d = JSON.parse(v.json); } catch (e) { return 'Invalid JSON'; }
    const ty = (x) => x === null ? 'null' : Array.isArray(x) ? 'any[]' : typeof x === 'number' ? 'number' : typeof x === 'boolean' ? 'boolean' : typeof x === 'string' ? 'string' : 'any';
    if (Array.isArray(d)) d = d[0] || {};
    const nm = String(v.name || 'Root').replace(/[^a-zA-Z0-9_]/g, '') || 'Root';
    const body = Object.keys(d).map((k) => '  ' + k.replace(/[^a-zA-Z0-9_]/g, '') + ': ' + ty(d[k]) + ';').join('\n');
    return `export interface ${nm} {\n${body}\n}`;
  });

  t('b11-json-schema', 'dev', 'dev', 'JSON Schema Generator', 'Build a basic JSON Schema from a sample object.', [['json', 'Sample JSON', '{"id":1,"name":"A"}', 'text']], (v) => {
    let d; try { d = JSON.parse(v.json); } catch (e) { return 'Invalid JSON'; }
    const props = {};
    const typeOf = (x) => x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x;
    Object.keys(d).forEach((k) => { props[k] = { type: typeOf(d[k]) }; });
    return JSON.stringify({ $schema: 'https://json-schema.org/draft/2020-12/schema', type: Array.isArray(d) ? 'array' : 'object', properties: props, required: Object.keys(d) }, null, 2);
  });

  t('b11-jsonpath', 'dev', 'dev', 'Simple JSON Path Picker', 'Pick a value from JSON with dot / bracket path.', [['json', 'JSON', '{"a":{"b":[1,2,3]}}', 'text'], ['path', 'Path', 'a.b[1]', 'text']], (v) => {
    let d; try { d = JSON.parse(v.json); } catch (e) { return 'Invalid JSON'; }
    const parts = String(v.path || '').replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
    let cur = d;
    for (const p of parts) { if (cur == null || !(p in cur)) return 'Not found at: ' + p; cur = cur[p]; }
    return typeof cur === 'object' ? JSON.stringify(cur, null, 2) : String(cur);
  });

  t('b11-mock-data', 'dev', 'dev', 'Mock JSON Data Generator', 'Random rows of fake user data for testing.', [['rows', 'Rows', 5], ['seed', 'Seed', 7]], (v) => {
    const n = Math.max(1, Math.min(200, Math.round(num(v.rows, 5))));
    let s = Math.abs(Math.round(num(v.seed, 7))) || 1;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    const first = ['Aarav', 'Maya', 'Rohit', 'Sara', 'Kabir', 'Ishita', 'Dev', 'Neha'];
    const last = ['Sharma', 'Patel', 'Khan', 'Rao', 'Mehta', 'Singh'];
    const city = ['Mumbai', 'Delhi', 'Pune', 'Jaipur', 'Indore', 'Surat'];
    const out = [];
    for (let i = 0; i < n; i++) {
      const f = first[Math.floor(rnd() * first.length)], l = last[Math.floor(rnd() * last.length)];
      out.push({ id: i + 1, name: f + ' ' + l, email: (f + '.' + l).toLowerCase() + '@example.com', age: 18 + Math.floor(rnd() * 45), city: city[Math.floor(rnd() * city.length)] });
    }
    return JSON.stringify(out, null, 2);
  });

  t('b11-curl-fetch', 'dev', 'dev', 'curl → fetch() Converter', 'Turn a curl command into a JavaScript fetch call.', [['cmd', 'curl command', 'curl -X POST https://api.example.com -H "Content-Type: application/json" -d \'{"a":1}\'', 'text']], (v) => {
    const s = String(v.cmd || '');
    const url = (s.match(/https?:\/\/[^\s'"\\]+/) || [''])[0];
    if (!url) return 'Paste a curl command with a URL';
    const m = s.match(/-X\s+(\w+)/i);
    const method = m ? m[1].toUpperCase() : (/\s-d\s|--data/.test(s) ? 'POST' : 'GET');
    const body = (s.match(/(?:-d|--data)\s+'([^']*)'/) || s.match(/(?:-d|--data)\s+"([^"]*)"/) || [null, ''])[1];
    const headers = [];
    const re = /-H\s+'([^']+)'/g; let h;
    while ((h = re.exec(s))) headers.push(h[1]);
    if (!headers.length) { const re2 = /-H\s+"([^"]+)"/g; while ((h = re2.exec(s))) headers.push(h[1]); }
    return 'const res = await fetch(' + JSON.stringify(url) + ', {\n  method: ' + JSON.stringify(method) + (headers.length ? ',\n  headers: ' + JSON.stringify(Object.fromEntries(headers.map((x) => { const i = x.indexOf(':'); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; })), null, 2) : '') + (body ? ',\n  body: ' + JSON.stringify(body) : '') + '\n});\nconst data = await res.json();';
  });

  t('b11-graphql-fmt', 'dev', 'dev', 'GraphQL Query Formatter', 'Indent a GraphQL query by braces.', [['q', 'Query', 'query { user(id: 1) { id name } }', 'text']], (v) => {
    const s = String(v.q || '').replace(/\s+/g, ' ').trim();
    let lvl = 0, out = '';
    s.split(/([{}])/).forEach((p) => {
      if (p === '{') { out = out.trimEnd() + ' {\n' + '  '.repeat(++lvl); }
      else if (p === '}') { out = out.trimEnd() + '\n' + '  '.repeat(--lvl) + '}\n' + '  '.repeat(lvl); }
      else out += p.trim() + ' ';
    });
    return out.split('\n').map((l) => l.trimEnd()).join('\n').trim();
  });

  t('b11-openapi-view', 'dev', 'dev', 'OpenAPI Endpoint List', 'List methods and paths from an OpenAPI JSON spec.', [['json', 'OpenAPI JSON', '{"paths":{"/users":{"get":{}}}}', 'text']], (v) => {
    let d; try { d = JSON.parse(v.json); } catch (e) { return 'Invalid JSON'; }
    if (!d.paths) return 'No paths field found';
    const lines = [];
    Object.keys(d.paths).forEach((p) => Object.keys(d.paths[p]).forEach((m) => lines.push(m.toUpperCase().padEnd(7) + p + (d.paths[p][m].summary ? '  — ' + d.paths[p][m].summary : ''))));
    return lines.join('\n') || 'No endpoints';
  });

  t('b11-hex-viewer', 'dev', 'dev', 'Text to Hex Dump', 'Show text as hex bytes with ASCII column.', [['text', 'Text', 'Hello', 'text']], (v) => {
    const b = new TextEncoder().encode(String(v.text || ''));
    const rows = [];
    for (let i = 0; i < b.length; i += 16) {
      const chunk = Array.from(b.slice(i, i + 16));
      const hex = chunk.map((x) => x.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
      const ascii = chunk.map((x) => x >= 32 && x < 127 ? String.fromCharCode(x) : '.').join('');
      rows.push(i.toString(16).padStart(8, '0') + '  ' + hex + '  |' + ascii + '|');
    }
    return rows.join('\n');
  });

  t('b11-ipv6', 'dev', 'dev', 'IPv6 Expander', 'Expand a compressed IPv6 address to full form.', [['ip', 'IPv6 address', '2001:db8::1', 'text']], (v) => {
    const s = String(v.ip || '').trim();
    if (s.indexOf(':') === -1) return 'Enter an IPv6 address';
    const parts = s.split('::');
    const left = parts[0] ? parts[0].split(':') : [];
    const right = parts[1] ? parts[1].split(':') : [];
    const missing = 8 - left.length - right.length;
    const full = parts.length === 2 ? left.concat(Array(Math.max(0, missing)).fill('0'), right) : left;
    if (full.length !== 8) return 'Invalid IPv6 address';
    const exp = full.map((g) => g.padStart(4, '0')).join(':');
    return `Expanded: ${exp}\nCompressed: ${exp.toLowerCase().replace(/\b0{1,4}/g, '0').replace(/:0(:0)+:/, '::')}`;
  });

  t('b11-htaccess', 'dev', 'dev', '.htaccess Redirect Generator', '301 redirect rules for a single page or domain.', [['from', 'From path', '/old-page', 'text'], ['to', 'To URL', 'https://example.com/new-page', 'text']], (v) => {
    const f = String(v.from || '').trim() || '/old-page';
    const to = String(v.to || '').trim() || 'https://example.com/';
    return `RewriteEngine On\nRewriteRule ^${f.replace(/^\//, '')}$ ${to} [R=301,L]`;
  });

  t('b11-uuid-bulk', 'dev', 'dev', 'UUID v4 Bulk Generator', 'Generate random UUIDs.', [['n', 'How many', 5]], (v) => {
    const n = Math.max(1, Math.min(50, Math.round(num(v.n, 5))));
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push('xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; const x = c === 'x' ? r : (r & 0x3 | 0x8); return x.toString(16); }));
    }
    return out.join('\n');
  });

  t('b11-pw-strength', 'dev', 'dev', 'Password Strength Checker', 'Score a password locally (never uploaded).', [['pw', 'Password', 'P@ssw0rd123', 'text']], (v) => {
    const p = String(v.pw || '');
    let score = 0;
    if (p.length >= 8) score++; if (p.length >= 12) score++; if (p.length >= 16) score++;
    if (/[a-z]/.test(p)) score++; if (/[A-Z]/.test(p)) score++; if (/[0-9]/.test(p)) score++; if (/[^A-Za-z0-9]/.test(p)) score++;
    const labels = ['Very weak', 'Weak', 'Weak', 'Fair', 'Fair', 'Good', 'Strong', 'Very strong'];
    return `Score: ${score}/7 — ${labels[Math.min(7, score)]}\nLength: ${p.length}\nHas: lower ${/[a-z]/.test(p) ? '✓' : '✗'} upper ${/[A-Z]/.test(p) ? '✓' : '✗'} digit ${/[0-9]/.test(p) ? '✓' : '✗'} symbol ${/[^A-Za-z0-9]/.test(p) ? '✓' : '✗'}`;
  });

  t('b11-jsonl', 'dev', 'dev', 'JSON Lines ↔ JSON Array', 'Convert NDJSON lines into one JSON array.', [['text', 'JSON Lines', '{"a":1}\n{"a":2}', 'text']], (v) => {
    const lines = String(v.text || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const arr = [];
    for (const l of lines) { try { arr.push(JSON.parse(l)); } catch (e) { return 'Bad line: ' + l.slice(0, 40); } }
    return JSON.stringify(arr, null, 2);
  });

  t('b11-query-parser', 'dev', 'dev', 'URL Query Parser', 'Break a URL into its query parameters.', [['url', 'URL', 'https://example.com/?a=1&b=two', 'text']], (v) => {
    try {
      const u = new URL(String(v.url || ''));
      const out = { origin: u.origin, path: u.pathname, params: {} };
      u.searchParams.forEach((val, k) => { out.params[k] = val; });
      return JSON.stringify(out, null, 2);
    } catch (e) { return 'Enter a full URL with http(s)://'; }
  });

  t('b11-headers-json', 'dev', 'dev', 'HTTP Headers → JSON', 'Parse raw request headers into JSON.', [['text', 'Headers', 'Accept: */*\nContent-Type: application/json', 'text']], (v) => {
    const out = {};
    String(v.text || '').split(/\r?\n/).forEach((l) => { const i = l.indexOf(':'); if (i > 0) out[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    return Object.keys(out).length ? JSON.stringify(out, null, 2) : 'Paste headers like Name: value';
  });

  t('b11-mime', 'dev', 'dev', 'MIME Type Lookup', 'Common file extension to MIME type.', [['ext', 'Extension', 'png', 'text']], (v) => {
    const map = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', xml: 'application/xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf', zip: 'application/zip', mp3: 'audio/mpeg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm', csv: 'text/csv', txt: 'text/plain', md: 'text/markdown', woff2: 'font/woff2' };
    const k = String(v.ext || '').replace(/^\./, '').toLowerCase();
    return map[k] ? `${k} → ${map[k]}` : 'Unknown extension: ' + k;
  });
})();
