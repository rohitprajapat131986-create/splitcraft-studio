(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B17_HELPERS;
  const add = window.B17_ADD;
  const G = 'Math & Statistics (B17)';

  const PI = Math.PI;
  const nf = (x, d) => {
    const r = Number(x);
    if (Number.isNaN(r)) return 'NaN';
    if (!isFinite(r)) return r > 0 ? 'Infinity' : '-Infinity';
    if (r === 0) return '0';
    const a = Math.abs(r);
    if (a >= 1e12 || a < 1e-6) return r.toExponential(6);
    let s = r.toFixed(d === undefined ? 6 : d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const pc = (x, d) => nf(Number(x) * 100, d === undefined ? 4 : d) + '%';
  const toRad = (d) => Number(d) * PI / 180;
  const toDeg = (r) => Number(r) * 180 / PI;
  const cbrt = (x) => (x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3));
  const gcd = (a, b) => {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  };
  const comb = (n, k) => {
    if (k < 0 || k > n) return 0;
    k = Math.min(k, n - k);
    let out = 1;
    for (let i = 1; i <= k; i++) out = (out * (n - k + i)) / i;
    return Math.round(out);
  };
  const parseNums = (s) => String(s === undefined || s === null ? '' : s)
    .split(/[\s,;]+/).filter((t) => t.length > 0).map(Number).filter((x) => isFinite(x));
  const lines = (s) => String(s === undefined || s === null ? '' : s)
    .split(/\n+/).map((t) => t.trim()).filter((t) => t.length > 0);
  const erf = (x) => {
    const s = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  };
  const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
  const normPdf = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * PI);
  const normInv = (p) => {
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425;
    let q, r, x;
    if (p < pl) {
      q = Math.sqrt(-2 * Math.log(p));
      x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    } else if (p <= 1 - pl) {
      q = p - 0.5; r = q * q;
      x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    } else {
      q = Math.sqrt(-2 * Math.log(1 - p));
      x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    return x;
  };
  const lnGamma = (z) => {
    const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = z;
    let tmp = z + 5.5;
    tmp -= (z + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) { y += 1; ser += g[j] / y; }
    return -tmp + Math.log(2.5066282746310005 * ser / z);
  };
  const gserLow = (a, x) => {
    let ap = a, sum = 1 / a, del = sum;
    for (let n = 0; n < 800; n++) {
      ap += 1; del *= x / ap; sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-15) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  };
  const gcfHigh = (a, x) => {
    const TINY = 1e-300;
    let b = x + 1 - a, c = 1 / TINY, d = 1 / b, h = d;
    for (let i = 1; i <= 800; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < TINY) d = TINY;
      c = b + an / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
  };
  const gammaQ = (a, x) => {
    if (x <= 0) return 1;
    return x < a + 1 ? 1 - gserLow(a, x) : gcfHigh(a, x);
  };
  const chiP = (chi2, df) => (chi2 <= 0 ? 1 : gammaQ(df / 2, chi2 / 2));
  const fmtRoot = (z) => (Math.abs(z.im) < 1e-9 ? nf(z.re, 8) : nf(z.re, 8) + (z.im >= 0 ? ' + ' : ' - ') + nf(Math.abs(z.im), 8) + 'i');
  const solvePoly3 = (a, b, c, d) => {
    const out = [];
    if (Math.abs(a) < 1e-14) {
      if (Math.abs(b) < 1e-14) {
        if (Math.abs(c) < 1e-14) return out;
        out.push({ re: -d / c, im: 0 });
        return out;
      }
      const disc = c * c - 4 * b * d;
      if (disc > 1e-13) {
        const s = Math.sqrt(disc);
        out.push({ re: (-c + s) / (2 * b), im: 0 }, { re: (-c - s) / (2 * b), im: 0 });
      } else if (disc > -1e-13) {
        out.push({ re: -c / (2 * b), im: 0 });
      } else {
        const s = Math.sqrt(-disc);
        out.push({ re: -c / (2 * b), im: s / (2 * b) }, { re: -c / (2 * b), im: -s / (2 * b) });
      }
      return out;
    }
    const p = (3 * a * c - b * b) / (3 * a * a);
    const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
    const disc = (q * q) / 4 + (p * p * p) / 27;
    const shift = -b / (3 * a);
    if (disc > 1e-13) {
      const sq = Math.sqrt(disc);
      const u = cbrt(-q / 2 + sq), w = cbrt(-q / 2 - sq);
      out.push({ re: u + w + shift, im: 0 });
      const re = -(u + w) / 2 + shift, im = (u - w) * Math.sqrt(3) / 2;
      out.push({ re, im }, { re, im: -im });
    } else if (disc > -1e-13) {
      const u = cbrt(-q / 2);
      out.push({ re: 2 * u + shift, im: 0 }, { re: -u + shift, im: 0 });
    } else {
      const r = Math.sqrt(-(p * p * p) / 27);
      const phi = Math.acos(Math.max(-1, Math.min(1, -q / (2 * r))));
      const m = 2 * Math.sqrt(-p / 3);
      for (let k = 0; k < 3; k++) out.push({ re: m * Math.cos((phi + 2 * PI * k) / 3) + shift, im: 0 });
    }
    return out;
  };
  const sortRoots = (arr) => arr.slice().sort((x, y) => (Math.abs(x.im - y.im) > 1e-9 ? x.im - y.im : x.re - y.re));
  const parseFrac = (s) => {
    const m = String(s).trim().match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) return null;
    const n = Number(m[1]), d = Number(m[2]);
    if (!isFinite(n) || !isFinite(d) || d === 0) return null;
    return { n, d };
  };
  const fracStr = (n, d) => {
    if (d === 0) return 'undefined';
    let sign = 1;
    if (n < 0) { sign = -sign; n = -n; }
    if (d < 0) { sign = -sign; d = -d; }
    const g = gcd(n, d);
    const nn = Math.round(n / g), dd = Math.round(d / g);
    return (sign < 0 ? '-' : '') + nn + '/' + dd;
  };

  add({ id: 'b17-acres-to-square-meters-converter', group: G, cat: 'math', name: 'Acres To Square Meters Converter',
    desc: 'Converts an acreage figure into square meters, with hectares, square feet and square yards for context.',
    fields: [{ k: 'acres', l: 'Area in acres', t: 'number', v: 1 }],
    run: (v) => {
      const a = Number(v.acres);
      if (!isFinite(a)) return 'Enter a valid numeric area in acres.';
      const m2 = a * 4046.8564224;
      return [
        'Acres: ' + nf(a),
        'Square meters: ' + nf(m2, 4) + ' m2',
        'Hectares: ' + nf(m2 / 10000, 6) + ' ha',
        'Square feet: ' + nf(m2 / 0.09290304, 4) + ' ft2',
        'Square yards: ' + nf(m2 / 0.83612736, 4) + ' yd2',
        'Square miles: ' + nf(a / 640, 8) + ' mi2',
        'Working: 1 acre = 4046.8564224 m2, so ' + nf(a) + ' x 4046.8564224 = ' + nf(m2, 4) + ' m2'
      ].join('\n');
    } });

  add({ id: 'b17-acres-to-square-miles-converter', group: G, cat: 'math', name: 'Acres To Square Miles Converter',
    desc: 'Converts acres to square miles using the definition of a section, 640 acres to one square mile.',
    fields: [{ k: 'acres', l: 'Area in acres', t: 'number', v: 640 }],
    run: (v) => {
      const a = Number(v.acres);
      if (!isFinite(a)) return 'Enter a valid numeric area in acres.';
      const mi2 = a / 640;
      return [
        'Acres: ' + nf(a),
        'Square miles: ' + nf(mi2, 8) + ' mi2',
        'Sections (640 ac each): ' + nf(a / 640, 6),
        'Square feet: ' + nf(a * 43560, 2) + ' ft2',
        'Square kilometers: ' + nf(a * 0.0040468564224, 8) + ' km2',
        'Working: square miles = acres / 640 = ' + nf(a) + ' / 640 = ' + nf(mi2, 8)
      ].join('\n');
    } });

  add({ id: 'b17-acres-to-square-yards-converter', group: G, cat: 'math', name: 'Acres To Square Yards Converter',
    desc: 'Converts acres to square yards, where one acre equals 4840 square yards.',
    fields: [{ k: 'acres', l: 'Area in acres', t: 'number', v: 1 }],
    run: (v) => {
      const a = Number(v.acres);
      if (!isFinite(a)) return 'Enter a valid numeric area in acres.';
      const yd2 = a * 4840;
      return [
        'Acres: ' + nf(a),
        'Square yards: ' + nf(yd2, 4) + ' yd2',
        'Square feet: ' + nf(yd2 * 9, 2) + ' ft2',
        'Square meters: ' + nf(yd2 * 0.83612736, 4) + ' m2',
        'Working: 1 acre = 4840 yd2, so ' + nf(a) + ' x 4840 = ' + nf(yd2, 4) + ' yd2'
      ].join('\n');
    } });

  add({ id: 'b17-adjacency-matrix-calculator', group: G, cat: 'math', name: 'Adjacency Matrix Calculator',
    desc: 'Turns an edge list into an adjacency matrix with degrees, density and a symmetry check.',
    fields: [
      { k: 'edges', l: 'Edges, one per line or comma separated (A-B)', t: 'textarea', v: 'A-B, B-C, C-A, C-D' },
      { k: 'kind', l: 'Graph type', t: 'select', v: 'undirected', opts: [{ v: 'undirected', l: 'Undirected' }, { v: 'directed', l: 'Directed' }] }
    ],
    run: (v) => {
      const raw = String(v.edges || '').split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
      if (!raw.length) return 'Add at least one edge, for example A-B.';
      const names = [], index = new Map(), pairs = [];
      for (const token of raw) {
        const m = token.match(/^(.+?)\s*(?:=>|->|-|>|\s)\s*(.+)$/);
        if (!m) return 'Could not read the edge "' + token + '". Use the form A-B.';
        const a = m[1].trim(), b = m[2].trim();
        if (!index.has(a)) { index.set(a, names.length); names.push(a); }
        if (!index.has(b)) { index.set(b, names.length); names.push(b); }
        pairs.push([index.get(a), index.get(b)]);
      }
      const n = names.length;
      const M = Array.from({ length: n }, () => new Array(n).fill(0));
      for (const e of pairs) { M[e[0]][e[1]] += 1; if (v.kind !== 'directed') M[e[1]][e[0]] += 1; }
      const width = Math.max.apply(null, names.map((s) => s.length).concat([1]));
      const pad = (s) => (' '.repeat(width) + s).slice(-width);
      const out = ['Adjacency matrix (' + v.kind + ', ' + n + ' vertices, ' + pairs.length + ' edges)', ' '.repeat(width + 2) + names.map(pad).join(' ')];
      for (let i = 0; i < n; i++) out.push(pad(names[i]) + '  ' + M[i].map((x) => pad(String(x))).join(' '));
      out.push('', 'Degrees');
      for (let i = 0; i < n; i++) {
        const outSum = M[i].reduce((s, x) => s + x, 0);
        const inSum = M.reduce((s, row) => s + row[i], 0);
        out.push('  ' + escHtml(names[i]) + ': out ' + outSum + ', in ' + inSum);
      }
      let sym = true;
      for (let i = 0; i < n && sym; i++) for (let j = 0; j < n; j++) if (M[i][j] !== M[j][i]) { sym = false; break; }
      const possible = v.kind === 'directed' ? n * (n - 1) : (n * (n - 1)) / 2;
      out.push('', 'Symmetric matrix: ' + (sym ? 'yes' : 'no'));
      out.push('Density: ' + nf(pairs.length / (possible || 1), 4) + ' (' + pairs.length + ' of ' + possible + ' possible links)');
      out.push('Sum of degrees: ' + M.reduce((s, row) => s + row.reduce((x, y) => x + y, 0), 0));
      return out.join('\n');
    } });

  add({ id: 'b17-angle-between-vectors-calculator', group: G, cat: 'math', name: 'Angle Between Vectors Calculator',
    desc: 'Finds the angle between two 2D or 3D vectors from their dot product and magnitudes.',
    fields: [
      { k: 'u', l: 'Vector u (comma separated)', t: 'text', v: '1, 2, 3' },
      { k: 'w', l: 'Vector w (comma separated)', t: 'text', v: '4, 5, 6' }
    ],
    run: (v) => {
      const u = parseNums(v.u), w = parseNums(v.w);
      if (!u.length || !w.length) return 'Enter both vectors as comma separated numbers.';
      if (u.length !== w.length) return 'Both vectors need the same number of components (got ' + u.length + ' and ' + w.length + ').';
      const dot = u.reduce((s, x, i) => s + x * w[i], 0);
      const nu = Math.sqrt(u.reduce((s, x) => s + x * x, 0));
      const nw = Math.sqrt(w.reduce((s, x) => s + x * x, 0));
      if (nu === 0 || nw === 0) return 'A zero vector has no direction, so the angle is undefined.';
      const cos = Math.max(-1, Math.min(1, dot / (nu * nw)));
      const rad = Math.acos(cos);
      const cross = u.length === 3
        ? [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
        : null;
      const out = [
        'Vector u: (' + u.join(', ') + ')',
        'Vector w: (' + w.join(', ') + ')',
        'Dot product: ' + nf(dot, 6),
        '|u|: ' + nf(nu, 6) + ', |w|: ' + nf(nw, 6),
        'cos(theta): ' + nf(cos, 8),
        'Angle: ' + nf(toDeg(rad), 4) + ' degrees',
        'Angle: ' + nf(rad, 6) + ' radians'
      ];
      if (cross) out.push('Cross product: (' + cross.map((x) => nf(x, 4)).join(', ') + ')', 'Area of parallelogram: ' + nf(Math.sqrt(cross.reduce((s, x) => s + x * x, 0)), 6));
      out.push('', Math.abs(dot) < 1e-9 ? 'The vectors are perpendicular.' : (dot > 0 ? 'The angle is acute.' : 'The angle is obtuse.'));
      return out.join('\n');
    } });

  add({ id: 'b17-angle-bisector-calculator', group: G, cat: 'math', name: 'Angle Bisector Calculator',
    desc: 'Length of the internal angle bisector of a triangle from the two adjacent sides and their included angle.',
    fields: [
      { k: 'a', l: 'Side a (adjacent)', t: 'number', v: 6 },
      { k: 'b', l: 'Side b (adjacent)', t: 'number', v: 8 },
      { k: 'ang', l: 'Included angle C (degrees)', t: 'number', v: 60 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b), C = Number(v.ang);
      if (!(a > 0) || !(b > 0)) return 'Sides a and b must be greater than zero.';
      if (!(C > 0) || C >= 180) return 'The included angle must be between 0 and 180 degrees.';
      const rad = toRad(C);
      const c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad));
      const l = (2 * a * b * Math.cos(rad / 2)) / (a + b);
      const p = c * a / (a + b), q = c * b / (a + b);
      const out = [
        'Sides given: a = ' + nf(a) + ', b = ' + nf(b) + ', included angle C = ' + nf(C) + ' deg',
        'Opposite side c (law of cosines): ' + nf(c, 6),
        'Internal bisector length from C: ' + nf(l, 6),
        'Formula: L = 2ab*cos(C/2)/(a+b) = 2*' + nf(a) + '*' + nf(b) + '*cos(' + nf(C / 2) + ')/' + nf(a + b),
        'Bisector splits c into segments ' + nf(p, 6) + ' and ' + nf(q, 6) + ' (ratio a:b = ' + nf(a) + ':' + nf(b) + ')',
        'Each half angle: ' + nf(C / 2, 6) + ' deg',
        'Triangle area: ' + nf(0.5 * a * b * Math.sin(rad), 6)
      ];
      out.push('', 'Check: the angle bisector theorem gives ' + nf(p, 6) + '/' + nf(q, 6) + ' = ' + nf(p / q, 6) + ' and a/b = ' + nf(a / b, 6));
      return out.join('\n');
    } });

  add({ id: 'b17-arc-length-calculator', group: G, cat: 'math', name: 'Arc Length Calculator',
    desc: 'Arc length, chord length and sector area from a radius and central angle.',
    fields: [
      { k: 'r', l: 'Radius', t: 'number', v: 10 },
      { k: 'ang', l: 'Central angle (degrees)', t: 'number', v: 60 }
    ],
    run: (v) => {
      const r = Number(v.r), ang = Number(v.ang);
      if (!(r > 0)) return 'Radius must be greater than zero.';
      if (!isFinite(ang) || ang < 0) return 'Enter a non-negative central angle in degrees.';
      const rad = toRad(ang);
      const arc = r * rad;
      const chord = 2 * r * Math.sin(rad / 2);
      const sector = 0.5 * r * r * rad;
      const seg = sector - 0.5 * r * r * Math.sin(rad);
      return [
        'Radius r = ' + nf(r) + ', central angle = ' + nf(ang) + ' deg (' + nf(rad, 6) + ' rad)',
        'Arc length s = r*theta = ' + nf(r) + ' * ' + nf(rad, 6) + ' = ' + nf(arc, 6),
        'Chord length = 2r*sin(theta/2) = ' + nf(chord, 6),
        'Sector area = r2*theta/2 = ' + nf(sector, 6),
        'Segment area (sector minus triangle) = ' + nf(seg, 6),
        'Full circumference = ' + nf(2 * PI * r, 6),
        'Arc is ' + pc(ang / 360, 4) + ' of the circle',
        'Sector perimeter = ' + nf(arc + 2 * r, 6)
      ].join('\n');
    } });

  add({ id: 'b17-arccos-calculator', group: G, cat: 'math', name: 'Arccos Calculator',
    desc: 'Inverse cosine in degrees and radians, with the principal range and companion identities.',
    fields: [{ k: 'x', l: 'cos value between -1 and 1', t: 'number', v: 0.5 }],
    run: (v) => {
      const x = Number(v.x);
      if (!isFinite(x)) return 'Enter a numeric cosine value.';
      if (x < -1 || x > 1) return 'arccos is only defined for values from -1 to 1; you entered ' + nf(x) + '.';
      const rad = Math.acos(x);
      const out = [
        'arccos(' + nf(x) + ')',
        'Degrees: ' + nf(toDeg(rad), 6) + ' deg',
        'Radians: ' + nf(rad, 8) + ' rad',
        'As a fraction of pi: ' + nf(rad / PI, 6) + ' pi',
        'Principal range of arccos: 0 to 180 degrees',
        'Check cos(' + nf(toDeg(rad), 4) + ' deg) = ' + nf(Math.cos(rad), 10)
      ];
      if (Math.abs(x) < 1) {
        out.push('arcsin(' + nf(x) + ') = ' + nf(toDeg(Math.asin(x)), 6) + ' deg', 'arccos(x) + arcsin(x) = ' + nf(toDeg(rad + Math.asin(x)), 6) + ' deg');
      }
      out.push('Slope of arccos at x: ' + nf(-1 / Math.sqrt(1 - x * x), 6));
      return out.join('\n');
    } });

  add({ id: 'b17-arcsin-calculator', group: G, cat: 'math', name: 'Arcsin Calculator',
    desc: 'Inverse sine in degrees and radians with the principal branch and a sine check.',
    fields: [{ k: 'x', l: 'sin value between -1 and 1', t: 'number', v: 0.5 }],
    run: (v) => {
      const x = Number(v.x);
      if (!isFinite(x)) return 'Enter a numeric sine value.';
      if (x < -1 || x > 1) return 'arcsin is only defined for values from -1 to 1; you entered ' + nf(x) + '.';
      const rad = Math.asin(x);
      const out = [
        'arcsin(' + nf(x) + ')',
        'Degrees: ' + nf(toDeg(rad), 6) + ' deg',
        'Radians: ' + nf(rad, 8) + ' rad',
        'As a fraction of pi: ' + nf(rad / PI, 6) + ' pi',
        'Principal range of arcsin: -90 to 90 degrees',
        'Check sin(' + nf(toDeg(rad), 4) + ' deg) = ' + nf(Math.sin(rad), 10)
      ];
      if (Math.abs(x) < 1) out.push('Other solution on 0-360 deg: ' + nf(180 - toDeg(rad), 6) + ' deg');
      out.push('Slope of arcsin at x: ' + nf(1 / Math.sqrt(1 - x * x), 6));
      return out.join('\n');
    } });

  add({ id: 'b17-arctan-calculator', group: G, cat: 'math', name: 'Arctan Calculator',
    desc: 'Inverse tangent in degrees and radians, plus the cofunction and asymptote behaviour.',
    fields: [{ k: 'x', l: 'tan value (any real number)', t: 'number', v: 1 }],
    run: (v) => {
      const x = Number(v.x);
      if (!isFinite(x)) return 'Enter a numeric tangent value.';
      const rad = Math.atan(x);
      const out = [
        'arctan(' + nf(x) + ')',
        'Degrees: ' + nf(toDeg(rad), 6) + ' deg',
        'Radians: ' + nf(rad, 8) + ' rad',
        'As a fraction of pi: ' + nf(rad / PI, 6) + ' pi',
        'Principal range of arctan: -90 to 90 degrees',
        'Check tan(' + nf(toDeg(rad), 4) + ' deg) = ' + nf(Math.tan(rad), 8)
      ];
      if (x !== 0) out.push('arctan(1/x) = ' + nf(toDeg(Math.atan(1 / x)), 6) + ' deg, so arctan(x) + arctan(1/x) = ' + nf(toDeg(rad + Math.atan(1 / x)), 4) + ' deg');
      out.push('As x grows the result approaches 90 deg; slope here is ' + nf(1 / (1 + x * x), 6));
      return out.join('\n');
    } });

  add({ id: 'b17-area-of-a-circle-calculator', group: G, cat: 'math', name: 'Area Of A Circle Calculator',
    desc: 'Area of a circle from its radius, with diameter, circumference and partial areas.',
    fields: [{ k: 'r', l: 'Radius', t: 'number', v: 5 }],
    run: (v) => {
      const r = Number(v.r);
      if (!(r > 0)) return 'Radius must be greater than zero.';
      const area = PI * r * r;
      return [
        'Radius r = ' + nf(r),
        'Diameter d = ' + nf(2 * r, 6),
        'Area = pi r2 = ' + nf(area, 6) + ' square units',
        'Circumference = 2 pi r = ' + nf(2 * PI * r, 6),
        'Area from diameter = pi d2/4 = ' + nf(PI * (2 * r) * (2 * r) / 4, 6),
        'Semicircle area = ' + nf(area / 2, 6),
        'Quarter circle area = ' + nf(area / 4, 6),
        'Circle with double the radius would have 4x this area = ' + nf(4 * area, 6),
        'Working: ' + nf(PI, 8) + ' x ' + nf(r) + ' x ' + nf(r) + ' = ' + nf(area, 6)
      ].join('\n');
    } });

  add({ id: 'b17-area-of-a-sector-calculator', group: G, cat: 'math', name: 'Area Of A Sector Calculator',
    desc: 'Area of a circular sector from radius and central angle, plus arc length and perimeter.',
    fields: [
      { k: 'r', l: 'Radius', t: 'number', v: 10 },
      { k: 'ang', l: 'Central angle (degrees)', t: 'number', v: 60 }
    ],
    run: (v) => {
      const r = Number(v.r), ang = Number(v.ang);
      if (!(r > 0)) return 'Radius must be greater than zero.';
      if (!isFinite(ang) || ang <= 0 || ang > 360) return 'The central angle must be greater than 0 and at most 360 degrees.';
      const rad = toRad(ang);
      const area = 0.5 * r * r * rad;
      const arc = r * rad;
      const full = PI * r * r;
      return [
        'Radius r = ' + nf(r) + ', central angle = ' + nf(ang) + ' deg',
        'Angle in radians: ' + nf(rad, 6),
        'Sector area = r2 theta / 2 = ' + nf(area, 6) + ' square units',
        'Share of the full circle: ' + pc(ang / 360, 4),
        'Full circle area: ' + nf(full, 6),
        'Arc length: ' + nf(arc, 6),
        'Perimeter of the sector: ' + nf(arc + 2 * r, 6),
        'Chord length: ' + nf(2 * r * Math.sin(rad / 2), 6),
        'Working: 0.5 x ' + nf(r) + '2 x ' + nf(rad, 6) + ' = ' + nf(area, 6)
      ].join('\n');
    } });

  add({ id: 'b17-area-of-an-ellipse-calculator', group: G, cat: 'math', name: 'Area Of An Ellipse Calculator',
    desc: 'Area, perimeter approximation, eccentricity and foci of an ellipse from its semi axes.',
    fields: [
      { k: 'a', l: 'Semi-major axis a', t: 'number', v: 5 },
      { k: 'b', l: 'Semi-minor axis b', t: 'number', v: 3 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b);
      if (!(a > 0) || !(b > 0)) return 'Both semi axes must be greater than zero.';
      const A = PI * a * b;
      const h = Math.pow(a - b, 2) / Math.pow(a + b, 2);
      const perim = PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
      const major = Math.max(a, b), minor = Math.min(a, b);
      const c = Math.sqrt(major * major - minor * minor);
      const e = c / major;
      const out = [
        'Semi axes: a = ' + nf(a) + ', b = ' + nf(b),
        'Area = pi a b = ' + nf(A, 6) + ' square units',
        'Perimeter (Ramanujan approximation) = ' + nf(perim, 6),
        'Eccentricity = ' + nf(e, 6),
        'Linear eccentricity c = ' + nf(c, 6) + ', foci at (+/-' + nf(c, 6) + ', 0)',
        'Latus rectum = 2b2/a = ' + nf((2 * minor * minor) / major, 6),
        'Major axis = ' + nf(2 * major, 6) + ', minor axis = ' + nf(2 * minor, 6),
        'Circle of equal area would have radius ' + nf(Math.sqrt(a * b), 6)
      ];
      if (Math.abs(a - b) < 1e-12) out.push('', 'a equals b, so this ellipse is a circle.');
      return out.join('\n');
    } });

  add({ id: 'b17-area-of-equilateral-triangle-calculator', group: G, cat: 'math', name: 'Area Of Equilateral Triangle Calculator',
    desc: 'Area, height, perimeter, inradius and circumradius of an equilateral triangle from one side.',
    fields: [{ k: 's', l: 'Side length', t: 'number', v: 6 }],
    run: (v) => {
      const s = Number(v.s);
      if (!(s > 0)) return 'Side length must be greater than zero.';
      const area = (Math.sqrt(3) / 4) * s * s;
      const h = (Math.sqrt(3) / 2) * s;
      return [
        'Side s = ' + nf(s),
        'Area = (sqrt(3)/4) s2 = ' + nf(area, 6) + ' square units',
        'Height = (sqrt(3)/2) s = ' + nf(h, 6),
        'Perimeter = ' + nf(3 * s, 6),
        'Inradius r = s sqrt(3)/6 = ' + nf((s * Math.sqrt(3)) / 6, 6),
        'Circumradius R = s sqrt(3)/3 = ' + nf((s * Math.sqrt(3)) / 3, 6),
        'Each angle = 60 degrees',
        'Working: ' + nf(Math.sqrt(3) / 4, 8) + ' x ' + nf(s) + '2 = ' + nf(area, 6)
      ].join('\n');
    } });

  add({ id: 'b17-arithmetic-mean-calculator', group: G, cat: 'math', name: 'Arithmetic Mean Calculator',
    desc: 'Arithmetic mean of a data set, with sum, count and the zero-sum deviation check.',
    fields: [
      { k: 'data', l: 'Numbers (commas, spaces or new lines)', t: 'textarea', v: '2, 4, 6, 8, 10' },
      { k: 'w', l: 'Optional weights (same count, blank for plain mean)', t: 'text', v: '' }
    ],
    run: (v) => {
      const xs = parseNums(v.data);
      if (!xs.length) return 'Enter at least one number.';
      const sum = xs.reduce((s, x) => s + x, 0);
      const mean = sum / xs.length;
      const out = [
        'Count n = ' + xs.length,
        'Sum = ' + nf(sum, 8),
        'Arithmetic mean = sum / n = ' + nf(sum, 8) + ' / ' + xs.length + ' = ' + nf(mean, 8),
        'Smallest = ' + nf(Math.min.apply(null, xs)) + ', largest = ' + nf(Math.max.apply(null, xs)),
        'Sum of deviations from the mean = ' + nf(xs.reduce((s, x) => s + (x - mean), 0), 10) + ' (always zero)'
      ];
      const ws = parseNums(v.w);
      if (ws.length) {
        if (ws.length !== xs.length) { out.push('', 'Weighted mean skipped: ' + ws.length + ' weights for ' + xs.length + ' values.'); }
        else {
          const wsum = ws.reduce((s, x) => s + x, 0);
          if (wsum === 0) out.push('', 'Weighted mean skipped: weights add up to zero.');
          else out.push('', 'Weighted mean = sum(w x)/sum(w) = ' + nf(xs.reduce((s, x, i) => s + x * ws[i], 0), 8) + ' / ' + nf(wsum, 8) + ' = ' + nf(xs.reduce((s, x, i) => s + x * ws[i], 0) / wsum, 8));
        }
      }
      return out.join('\n');
    } });

  add({ id: 'b17-attendance-percentage-calculator', group: G, cat: 'math', name: 'Attendance Percentage Calculator',
    desc: 'Attendance percentage, classes needed to reach a target and safe skips from the current rate.',
    fields: [
      { k: 'attended', l: 'Classes attended', t: 'number', v: 72 },
      { k: 'total', l: 'Classes held', t: 'number', v: 90 },
      { k: 'target', l: 'Target percentage', t: 'number', v: 75 }
    ],
    run: (v) => {
      const att = Number(v.attended), tot = Number(v.total), target = Number(v.target);
      if (!(tot > 0)) return 'Classes held must be greater than zero.';
      if (att < 0 || att > tot) return 'Attended classes must be between 0 and the number of classes held.';
      if (!(target > 0) || target > 100) return 'The target percentage must be between 0 and 100.';
      const pct = (att / tot) * 100;
      const t = target / 100;
      const out = [
        'Attended ' + att + ' of ' + tot + ' classes',
        'Attendance = ' + att + '/' + tot + ' = ' + nf(pct, 4) + '%',
        'Missed: ' + (tot - att) + ' classes',
        'Target: ' + nf(target, 4) + '%'
      ];
      if (pct + 1e-9 >= target) {
        const canSkip = Math.floor(att / t - tot);
        out.push('Status: above target by ' + nf(pct - target, 4) + ' percentage points.');
        out.push('You can miss ' + Math.max(0, canSkip) + ' more class(es) in a row and stay at or above ' + nf(target, 4) + '%.');
      } else {
        const need = Math.ceil((t * tot - att) / (1 - t) - 1e-9);
        out.push('Status: below target by ' + nf(target - pct, 4) + ' percentage points.');
        out.push('You need ' + Math.max(0, need) + ' consecutive class(es) to reach ' + nf(target, 4) + '%.');
      }
      out.push('Projection if the next 10 classes are attended: ' + nf(((att + 10) / (tot + 10)) * 100, 4) + '%');
      out.push('Projection if the next 10 classes are missed: ' + nf((att / (tot + 10)) * 100, 4) + '%');
      return out.join('\n');
    } });

  add({ id: 'b17-average-calculator', group: G, cat: 'math', name: 'Average Calculator',
    desc: 'Mean, median, mode and range for a list of numbers in one pass.',
    fields: [{ k: 'data', l: 'Numbers (commas, spaces or new lines)', t: 'textarea', v: '12, 15, 11, 19, 15, 18' }],
    run: (v) => {
      const xs = parseNums(v.data);
      if (!xs.length) return 'Enter at least one number.';
      const sorted = xs.slice().sort((a, b) => a - b);
      const n = sorted.length;
      const mean = xs.reduce((s, x) => s + x, 0) / n;
      const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      const counts = new Map();
      for (const x of xs) counts.set(x, (counts.get(x) || 0) + 1);
      let modeVal = null, modeCount = 0;
      counts.forEach((c, k) => { if (c > modeCount) { modeCount = c; modeVal = k; } });
      const out = [
        'Values: ' + xs.join(', '),
        'Count: ' + n,
        'Sum: ' + nf(xs.reduce((s, x) => s + x, 0), 8),
        'Average (mean): ' + nf(mean, 8),
        'Median: ' + nf(median, 8),
        modeCount > 1 ? 'Mode: ' + nf(modeVal) + ' (appears ' + modeCount + ' times)' : 'Mode: no repeated value',
        'Range: ' + nf(sorted[n - 1] - sorted[0], 8) + ' (' + nf(sorted[0]) + ' to ' + nf(sorted[n - 1]) + ')',
        'Sorted: ' + sorted.join(', ')
      ];
      return out.join('\n');
    } });

  add({ id: 'b17-average-deviation-calculator', group: G, cat: 'math', name: 'Average Deviation Calculator',
    desc: 'Mean absolute deviation about the mean and about the median, with the deviation table.',
    fields: [{ k: 'data', l: 'Numbers (commas, spaces or new lines)', t: 'textarea', v: '4, 8, 6, 5, 7' }],
    run: (v) => {
      const xs = parseNums(v.data);
      if (!xs.length) return 'Enter at least one number.';
      const n = xs.length;
      const mean = xs.reduce((s, x) => s + x, 0) / n;
      const sorted = xs.slice().sort((a, b) => a - b);
      const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
      const devMean = xs.map((x) => Math.abs(x - mean));
      const madMean = devMean.reduce((s, x) => s + x, 0) / n;
      const madMedian = xs.reduce((s, x) => s + Math.abs(x - median), 0) / n;
      const out = ['Count n = ' + n, 'Mean = ' + nf(mean, 6), 'Median = ' + nf(median, 6), '', 'Value | deviation from mean'];
      xs.forEach((x, i) => out.push('  ' + nf(x) + ' | ' + nf(devMean[i], 6)));
      out.push('', 'Average deviation about the mean = ' + nf(madMean, 8));
      out.push('Average deviation about the median = ' + nf(madMedian, 8));
      out.push('Greatest absolute deviation = ' + nf(Math.max.apply(null, devMean), 6));
      out.push('Average deviation as a share of the mean = ' + pc(mean === 0 ? 0 : madMean / Math.abs(mean), 4));
      return out.join('\n');
    } });

  add({ id: 'b17-average-rate-of-change-calculator', group: G, cat: 'math', name: 'Average Rate Of Change Calculator',
    desc: 'Average rate of change between two points of a function, with the secant line equation.',
    fields: [
      { k: 'a', l: 'Start x', t: 'number', v: 1 },
      { k: 'fa', l: 'f(start x)', t: 'number', v: 1 },
      { k: 'b', l: 'End x', t: 'number', v: 4 },
      { k: 'fb', l: 'f(end x)', t: 'number', v: 16 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b), fa = Number(v.fa), fb = Number(v.fb);
      if (![a, b, fa, fb].every((x) => isFinite(x))) return 'Enter numeric values for both x values and both function values.';
      if (Math.abs(b - a) < 1e-12) return 'The two x values must be different.';
      const dy = fb - fa, dx = b - a, rate = dy / dx;
      const inter = fa - rate * a;
      const out = [
        'Points: (' + nf(a) + ', ' + nf(fa) + ') and (' + nf(b) + ', ' + nf(fb) + ')',
        'Change in y = ' + nf(dy, 8),
        'Change in x = ' + nf(dx, 8),
        'Average rate of change = dy/dx = ' + nf(rate, 8),
        'Secant line: y = ' + nf(rate, 6) + 'x' + (inter >= 0 ? ' + ' + nf(inter, 6) : ' - ' + nf(Math.abs(inter), 6)),
        'Percent change in y: ' + (fa === 0 ? 'undefined from zero' : pc(dy / Math.abs(fa), 4)),
        'Per 1 unit of x the function changes by ' + nf(rate, 8)
      ];
      out.push('', 'Interpretation: between x = ' + nf(a) + ' and x = ' + nf(b) + ' the output ' + (rate > 0 ? 'grows' : rate < 0 ? 'falls' : 'stays flat') + ' on average.');
      return out.join('\n');
    } });

  add({ id: 'b17-baby-growth-percentile-calculator', group: G, cat: 'math', name: 'Baby Growth Percentile Calculator',
    desc: 'Approximate weight and length percentiles for babies up to 24 months using reference medians and standard deviations.',
    fields: [
      { k: 'sex', l: 'Sex', t: 'select', v: 'boy', opts: [{ v: 'boy', l: 'Boy' }, { v: 'girl', l: 'Girl' }] },
      { k: 'months', l: 'Age in months', t: 'number', v: 6 },
      { k: 'weight', l: 'Weight in kg', t: 'number', v: 7.9 },
      { k: 'length', l: 'Length in cm', t: 'number', v: 67.6 }
    ],
    run: (v) => {
      const age = Number(v.months), wt = Number(v.weight), len = Number(v.length);
      if (!isFinite(age) || age < 0 || age > 24) return 'Age must be between 0 and 24 months.';
      if (!(wt > 0)) return 'Weight must be greater than zero.';
      if (!(len > 0)) return 'Length must be greater than zero.';
      const WT = {
        boy: [[0, 3.3, 0.5], [1, 4.5, 0.6], [2, 5.6, 0.7], [3, 6.4, 0.8], [4, 7.0, 0.85], [6, 7.9, 0.95], [9, 8.9, 1.05], [12, 9.6, 1.1], [18, 10.9, 1.2], [24, 12.2, 1.4]],
        girl: [[0, 3.2, 0.45], [1, 4.2, 0.55], [2, 5.1, 0.65], [3, 5.8, 0.75], [4, 6.4, 0.8], [6, 7.3, 0.9], [9, 8.2, 1.0], [12, 8.9, 1.1], [18, 10.2, 1.2], [24, 11.5, 1.35]]
      };
      const LEN = {
        boy: [[0, 49.9, 1.8], [1, 54.7, 1.9], [2, 58.4, 2.0], [3, 61.4, 2.0], [4, 63.9, 2.1], [6, 67.6, 2.1], [9, 72.0, 2.3], [12, 75.7, 2.4], [18, 82.3, 2.9], [24, 87.1, 3.1]],
        girl: [[0, 49.1, 1.7], [1, 53.7, 1.8], [2, 57.1, 1.9], [3, 59.8, 2.0], [4, 62.1, 2.0], [6, 65.7, 2.1], [9, 70.1, 2.3], [12, 74.0, 2.4], [18, 80.7, 2.9], [24, 85.7, 3.1]]
      };
      const interp = (table, m) => {
        for (let i = 0; i < table.length - 1; i++) {
          const lo = table[i], hi = table[i + 1];
          if (m >= lo[0] && m <= hi[0]) {
            const f = (m - lo[0]) / (hi[0] - lo[0] || 1);
            return [lo[1] + f * (hi[1] - lo[1]), lo[2] + f * (hi[2] - lo[2])];
          }
        }
        const last = table[table.length - 1];
        return [last[1], last[2]];
      };
      const key = v.sex === 'girl' ? 'girl' : 'boy';
      const wref = interp(WT[key], age);
      const lref = interp(LEN[key], age);
      const zw = (wt - wref[0]) / wref[1];
      const zl = (len - lref[0]) / lref[1];
      const band = (p) => (p < 3 ? 'well below the reference range' : p < 15 ? 'below the reference range' : p <= 85 ? 'within the typical range' : p <= 97 ? 'above the reference range' : 'well above the reference range');
      const pw = Math.min(99.9, Math.max(0.1, normCdf(zw) * 100));
      const pl = Math.min(99.9, Math.max(0.1, normCdf(zl) * 100));
      return [
        'Age: ' + nf(age) + ' months (' + (v.sex === 'girl' ? 'girl' : 'boy') + ')',
        'Weight: ' + nf(wt) + ' kg',
        '  Reference median for this age: ' + nf(wref[0], 3) + ' kg (SD ' + nf(wref[1], 2) + ')',
        '  z score: ' + nf(zw, 4),
        '  Approximate percentile: ' + nf(pw, 1) + 'th - ' + band(pw),
        'Length: ' + nf(len) + ' cm',
        '  Reference median for this age: ' + nf(lref[0], 3) + ' cm (SD ' + nf(lref[1], 2) + ')',
        '  z score: ' + nf(zl, 4),
        '  Approximate percentile: ' + nf(pl, 1) + 'th - ' + band(pl),
        'Weight per length check: ' + nf(wt / (len / 100), 4) + ' kg per meter of length',
        '',
        'This is an approximation: reference medians and standard deviations are smoothed values for 0-24 months and a normal model is assumed, so a growth chart from your paediatric clinic remains the authority.'
      ].join('\n');
    } });

  add({ id: 'b17-baker-s-percentage-calculator', group: G, cat: 'math', name: "Baker's Percentage Calculator",
    desc: 'Turns baker percentages into gram weights for flour, water, salt, yeast and sugar.',
    fields: [
      { k: 'flour', l: 'Flour weight (g)', t: 'number', v: 1000 },
      { k: 'hydration', l: 'Hydration (%)', t: 'number', v: 75 },
      { k: 'salt', l: 'Salt (%)', t: 'number', v: 2 },
      { k: 'yeast', l: 'Yeast (%)', t: 'number', v: 1 },
      { k: 'sugar', l: 'Sugar (%)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const flour = Number(v.flour), hyd = Number(v.hydration), salt = Number(v.salt), yeast = Number(v.yeast), sugar = Number(v.sugar);
      if (!(flour > 0)) return 'Flour weight must be greater than zero.';
      if (![hyd, salt, yeast, sugar].every((x) => isFinite(x) && x >= 0)) return 'Percentages must be zero or positive.';
      const water = (flour * hyd) / 100;
      const saltW = (flour * salt) / 100;
      const yeastW = (flour * yeast) / 100;
      const sugarW = (flour * sugar) / 100;
      const total = flour + water + saltW + yeastW + sugarW;
      const gg = (g) => nf(g, 2) + ' g';
      return [
        'Flour is always 100%, so every other ingredient is a share of ' + gg(flour),
        'Flour: ' + gg(flour) + ' (100%)',
        'Water: ' + gg(water) + ' (' + nf(hyd, 3) + '%)',
        'Salt: ' + gg(saltW) + ' (' + nf(salt, 3) + '%)',
        'Yeast: ' + gg(yeastW) + ' (' + nf(yeast, 3) + '%)',
        'Sugar: ' + gg(sugarW) + ' (' + nf(sugar, 3) + '%)',
        '',
        'Total dough: ' + gg(total),
        'Total dough as a percentage of flour: ' + nf((total / flour) * 100, 3) + '%',
        'Dough yield for 500 g loaves: ' + nf(total / 500, 3) + ' loaves',
        '',
        'Scaling: for 1 kg of flour use ' + nf((water / flour) * 1000, 1) + ' g water, ' + nf((saltW / flour) * 1000, 1) + ' g salt and ' + nf((yeastW / flour) * 1000, 1) + ' g yeast.',
        'Hydration above 70% gives a slack, open crumb; 55-65% suits sandwich loaves.'
      ].join('\n');
    } });

  add({ id: 'b17-batting-average-calculator', group: G, cat: 'math', name: 'Batting Average Calculator',
    desc: 'Batting average from runs, dismissals and innings, with not-outs and a strike-rate conversion.',
    fields: [
      { k: 'runs', l: 'Total runs', t: 'number', v: 1200 },
      { k: 'dismissals', l: 'Times out (dismissals)', t: 'number', v: 30 },
      { k: 'innings', l: 'Innings batted', t: 'number', v: 40 }
    ],
    run: (v) => {
      const runs = Number(v.runs), outs = Number(v.dismissals), inns = Number(v.innings);
      if (!(runs >= 0)) return 'Runs cannot be negative.';
      if (!(outs >= 0) || !(inns >= 0)) return 'Dismissals and innings must be zero or positive.';
      if (outs > inns) return 'Dismissals cannot exceed innings batted.';
      if (outs === 0) return 'Runs: ' + nf(runs) + '\nInnings: ' + nf(inns) + '\nNot outs: ' + nf(inns) + '\nA batting average needs at least one dismissal, otherwise it is undefined (the batter has never been out).';
      const avg = runs / outs;
      const notOuts = inns - outs;
      const out = [
        'Runs: ' + nf(runs),
        'Innings: ' + nf(inns) + ', dismissals: ' + nf(outs) + ', not outs: ' + nf(notOuts),
        'Batting average = runs / dismissals = ' + nf(runs) + ' / ' + nf(outs) + ' = ' + nf(avg, 4),
        'Runs per innings = ' + nf(inns ? runs / inns : 0, 4),
        'Dismissals per innings: ' + nf(outs / inns, 4),
        'Not-out share of innings: ' + pc(inns ? notOuts / inns : 0, 3)
      ];
      if (avg >= 50) out.push('Verdict: elite average (50 and above).');
      else if (avg >= 40) out.push('Verdict: strong average in the 40s.');
      else if (avg >= 30) out.push('Verdict: useful average in the 30s.');
      else out.push('Verdict: below 30, room to improve conversion of starts.');
      out.push('Runs needed to move the average by 5: ' + nf(Math.max(0, (avg + 5) * outs - runs), 2));
      return out.join('\n');
    } });

  add({ id: 'b17-binomial-coefficient-calculator', group: G, cat: 'math', name: 'Binomial Coefficient Calculator',
    desc: 'Computes n choose k with the symmetry check and the matching permutation count.',
    fields: [
      { k: 'n', l: 'n (total items)', t: 'number', v: 10 },
      { k: 'k', l: 'k (items chosen)', t: 'number', v: 3 }
    ],
    run: (v) => {
      const n = Math.round(Number(v.n)), k = Math.round(Number(v.k));
      if (!isFinite(n) || !isFinite(k)) return 'Enter whole numbers for n and k.';
      if (n < 0 || k < 0) return 'n and k must be zero or positive.';
      if (k > n) return 'If k is larger than n there is no way to choose, so C(' + n + ', ' + k + ') = 0.';
      let c = 1;
      const kk = Math.min(k, n - k);
      for (let i = 1; i <= kk; i++) c = (c * (n - kk + i)) / i;
      c = Math.round(c);
      let p = 1;
      for (let i = 0; i < k; i++) p *= n - i;
      const facts = [1];
      for (let i = 1; i <= n; i++) facts.push(facts[i - 1] * i);
      return [
        'C(' + n + ', ' + k + ') = ' + nf(c, 0),
        'Formula: n! / (k! (n-k)!) = ' + nf(facts[n], 0) + ' / (' + nf(facts[k], 0) + ' x ' + nf(facts[n - k], 0) + ')',
        'Symmetry: C(' + n + ', ' + k + ') = C(' + n + ', ' + (n - k) + ') = ' + nf(c, 0),
        'Permutations P(' + n + ', ' + k + ') = ' + nf(p, 0),
        'C(n,k) with repetition allowed = C(' + (n + k - 1) + ', ' + k + ') = ' + nf(comb(n + k - 1, k), 0),
        'As a probability of one specific k-subset: 1 in ' + nf(c, 0),
        'Sum of the whole row n = ' + n + ' is 2^' + n + ' = ' + nf(Math.pow(2, n), 0)
      ].join('\n');
    } });

  add({ id: 'b17-binomial-probability-distribution-calculator', group: G, cat: 'math', name: 'Binomial Probability Distribution Calculator',
    desc: 'Exact and cumulative binomial probabilities with mean, variance and a distribution table.',
    fields: [
      { k: 'n', l: 'Number of trials n', t: 'number', v: 10 },
      { k: 'p', l: 'Probability of success p (0-1)', t: 'number', v: 0.5 },
      { k: 'k', l: 'Number of successes k', t: 'number', v: 3 }
    ],
    run: (v) => {
      const n = Math.round(Number(v.n)), k = Math.round(Number(v.k)), p = Number(v.p);
      if (!isFinite(n) || n < 1 || n > 500) return 'n must be a whole number from 1 to 500.';
      if (!(p >= 0 && p <= 1)) return 'p must lie between 0 and 1.';
      if (!isFinite(k) || k < 0 || k > n) return 'k must be a whole number between 0 and n.';
      const lchoose = (nn, kk) => lnGamma(nn + 1) - lnGamma(kk + 1) - lnGamma(nn - kk + 1);
      const pmf = (kk) => {
        if (p === 0) return kk === 0 ? 1 : 0;
        if (p === 1) return kk === n ? 1 : 0;
        return Math.exp(lchoose(n, kk) + kk * Math.log(p) + (n - kk) * Math.log(1 - p));
      };
      let cum = 0;
      for (let i = 0; i <= k; i++) cum += pmf(i);
      const atLeast = 1 - cum + pmf(k);
      const mean = n * p, sd = Math.sqrt(n * p * (1 - p));
      const out = [
        'Binomial with n = ' + n + ', p = ' + nf(p, 4),
        'P(X = ' + k + ') = ' + nf(pmf(k), 8),
        'P(X <= ' + k + ') = ' + nf(cum, 8),
        'P(X >= ' + k + ') = ' + nf(atLeast, 8),
        'P(X < ' + k + ') = ' + nf(cum - pmf(k), 8),
        'Mean = np = ' + nf(mean, 4),
        'Variance = np(1-p) = ' + nf(mean * (1 - p), 4) + ', standard deviation = ' + nf(sd, 4),
        'Mode: ' + Math.min(n, Math.floor((n + 1) * p)),
        ''
      ];
      if (n <= 20) {
        out.push('Full distribution');
        for (let i = 0; i <= n; i++) out.push('  k = ' + i + ': ' + nf(pmf(i), 6));
      } else {
        out.push('Distribution around k');
        for (let i = Math.max(0, k - 3); i <= Math.min(n, k + 3); i++) out.push('  k = ' + i + ': ' + nf(pmf(i), 6));
      }
      return out.join('\n');
    } });

  add({ id: 'b17-binomial-theorem-expansion-calculator', group: G, cat: 'math', name: 'Binomial Theorem Expansion Calculator',
    desc: 'Expands (a + b)^n with binomial coefficients, the numeric terms and a sum check.',
    fields: [
      { k: 'a', l: 'First term a', t: 'number', v: 2 },
      { k: 'b', l: 'Second term b', t: 'number', v: 3 },
      { k: 'n', l: 'Power n', t: 'number', v: 3 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b), n = Math.round(Number(v.n));
      if (!isFinite(a) || !isFinite(b)) return 'Enter numeric values for both terms.';
      if (!isFinite(n) || n < 0 || n > 40) return 'The power must be a whole number from 0 to 40.';
      const coef = [];
      for (let k = 0; k <= n; k++) {
        let c = 1;
        for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
        coef.push(Math.round(c));
      }
      const symbolic = [];
      const numeric = [];
      for (let k = 0; k <= n; k++) {
        const c = coef[k];
        const pa = n - k, pb = k;
        const term = c * Math.pow(a, pa) * Math.pow(b, pb);
        numeric.push({ term, label: c + (pa ? ' x ' + nf(a) + '^' + pa : '') + (pb ? ' x ' + nf(b) + '^' + pb : '') });
        let sym = (c === 1 ? '' : String(c)) + (pa ? 'a' + (pa > 1 ? '^' + pa : '') : '') + (pb ? 'b' + (pb > 1 ? '^' + pb : '') : '');
        if (!sym) sym = '1';
        symbolic.push(sym);
      }
      const sum = numeric.reduce((s, t) => s + t.term, 0);
      const out = [
        '(a + b)^' + n + ' with a = ' + nf(a) + ', b = ' + nf(b),
        'Binomial coefficients: ' + coef.join(', '),
        'Symbolic expansion: ' + symbolic.join(' + '),
        'Numeric expansion:'
      ];
      numeric.forEach((t) => out.push('  ' + nf(t.term, 6) + '   (from ' + t.label + ')'));
      out.push('Sum of terms: ' + nf(sum, 6));
      out.push('Check: (a + b)^n = (' + nf(a) + ' + ' + nf(b) + ')^' + n + ' = ' + nf(Math.pow(a + b, n), 6));
      out.push('Coefficients add up to 2^' + n + ' = ' + nf(Math.pow(2, n), 0));
      return out.join('\n');
    } });

  add({ id: 'b17-body-fat-percentage-calculator', group: G, cat: 'math', name: 'Body Fat Percentage Calculator',
    desc: 'Body fat estimate from tape measurements with the US Navy formula and a BMI based cross check.',
    fields: [
      { k: 'sex', l: 'Sex', t: 'select', v: 'male', opts: [{ v: 'male', l: 'Male' }, { v: 'female', l: 'Female' }] },
      { k: 'height', l: 'Height (cm)', t: 'number', v: 175 },
      { k: 'weight', l: 'Weight (kg)', t: 'number', v: 75 },
      { k: 'neck', l: 'Neck circumference (cm)', t: 'number', v: 38 },
      { k: 'waist', l: 'Waist circumference (cm)', t: 'number', v: 85 },
      { k: 'hip', l: 'Hip circumference (cm, women)', t: 'number', v: 95 },
      { k: 'age', l: 'Age (years)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const male = v.sex !== 'female';
      const h = Number(v.height), w = Number(v.weight), neck = Number(v.neck), waist = Number(v.waist), hip = Number(v.hip), age = Number(v.age);
      if (!(h > 0) || !(w > 0) || !(neck > 0) || !(waist > 0)) return 'Height, weight, neck and waist must all be greater than zero.';
      const inch = 2.54;
      const Hi = h / inch, Ni = neck / inch, Wi = waist / inch, Hpi = hip / inch;
      let navy, formula;
      if (male) {
        if (Wi - Ni <= 0) return 'Waist must be larger than neck for the male formula.';
        navy = 86.010 * Math.log10(Wi - Ni) - 70.041 * Math.log10(Hi) + 36.76;
        formula = '86.010 log10(waist - neck) - 70.041 log10(height) + 36.76 (inches)';
      } else {
        if (Wi + Hpi - Ni <= 0) return 'Waist plus hip must exceed the neck measurement for the female formula.';
        navy = 163.205 * Math.log10(Wi + Hpi - Ni) - 97.684 * Math.log10(Hi) - 78.387;
        formula = '163.205 log10(waist + hip - neck) - 97.684 log10(height) - 78.387 (inches)';
      }
      const bmi = w / Math.pow(h / 100, 2);
      const bmiBf = 1.20 * bmi + 0.23 * age - 10.8 * (male ? 1 : 0) - 5.4;
      const fatMass = (navy / 100) * w;
      const out = [
        'US Navy formula: ' + formula,
        'Inputs in inches: height ' + nf(Hi, 3) + ', neck ' + nf(Ni, 3) + ', waist ' + nf(Wi, 3) + (male ? '' : ', hip ' + nf(Hpi, 3)),
        'Body fat: ' + nf(Math.max(0, navy), 4) + '%',
        'Fat mass: ' + nf(fatMass, 2) + ' kg, lean mass: ' + nf(w - fatMass, 2) + ' kg',
        '',
        'BMI: ' + nf(bmi, 3) + ', BMI based body fat estimate (Deurenberg): ' + nf(Math.max(0, bmiBf), 4) + '%',
        'Gap between the two methods: ' + nf(Math.abs(navy - bmiBf), 3) + ' percentage points'
      ];
      if (male) {
        out.push('', 'Typical ranges for men: essential 2-5%, athletes 6-13%, fitness 14-17%, average 18-24%, above average 25%+.');
      } else {
        out.push('', 'Typical ranges for women: essential 10-13%, athletes 14-20%, fitness 21-24%, average 25-31%, above average 32%+.');
      }
      out.push('Tape measurements drift a few percent with hydration and posture, so treat the result as an estimate.');
      return out.join('\n');
    } });

  add({ id: 'b17-chi-square-test-calculator', group: G, cat: 'math', name: 'Chi Square Test Calculator',
    desc: 'Chi-square test of independence for a contingency table with expected counts and p value.',
    fields: [{ k: 'table', l: 'Contingency table, one row per line, counts separated by commas', t: 'textarea', v: '10, 20\n30, 40' }],
    run: (v) => {
      const rows = lines(v.table).map((r) => r.split(/[,;\s]+/).filter((t) => t.length).map(Number));
      if (rows.length < 2) return 'Enter at least two rows of counts.';
      const c = rows[0].length;
      if (c < 2) return 'Each row needs at least two counts.';
      if (rows.some((r) => r.length !== c)) return 'Every row must have the same number of columns.';
      if (rows.some((r) => r.some((x) => !isFinite(x) || x < 0))) return 'Counts must be zero or positive numbers.';
      const r = rows.length;
      const rowSum = rows.map((row) => row.reduce((s, x) => s + x, 0));
      const colSum = new Array(c).fill(0);
      for (const row of rows) row.forEach((x, j) => { colSum[j] += x; });
      const N = rowSum.reduce((s, x) => s + x, 0);
      if (N <= 0) return 'The table is empty, so no test can be run.';
      let chi2 = 0;
      const contrib = [];
      for (let i = 0; i < r; i++) {
        for (let j = 0; j < c; j++) {
          const e = (rowSum[i] * colSum[j]) / N;
          const d = e > 0 ? Math.pow(rows[i][j] - e, 2) / e : 0;
          chi2 += d;
          contrib.push(d);
        }
      }
      const df = (r - 1) * (c - 1);
      const p = chiP(chi2, df);
      const cramer = Math.sqrt(chi2 / (N * Math.min(r - 1, c - 1)));
      const out = ['Table: ' + r + ' rows x ' + c + ' columns, total N = ' + nf(N)];
      out.push('Row totals: ' + rowSum.map((x) => nf(x)).join(', '));
      out.push('Column totals: ' + colSum.map((x) => nf(x)).join(', '));
      out.push('', 'Observed vs expected');
      for (let i = 0; i < r; i++) {
        const cells = [];
        for (let j = 0; j < c; j++) {
          const e = (rowSum[i] * colSum[j]) / N;
          cells.push(nf(rows[i][j]) + ' (' + nf(e, 2) + ')');
        }
        out.push('  row ' + (i + 1) + ': ' + cells.join('  |  '));
      }
      out.push('', 'Chi-square statistic = ' + nf(chi2, 6));
      out.push('Degrees of freedom = (r-1)(c-1) = ' + df);
      out.push('p value = ' + nf(p, 6));
      out.push('Cramer\'s V = ' + nf(cramer, 4));
      out.push('Conclusion at 5%: ' + (p < 0.05 ? 'reject independence, the variables appear associated' : 'do not reject independence, the evidence is not strong enough'));
      const small = contrib.filter((x, idx) => {
        const i = Math.floor(idx / c), j = idx % c;
        return (rowSum[i] * colSum[j]) / N < 5;
      }).length;
      if (small) out.push('Note: ' + small + ' expected count(s) are below 5, so treat the p value with caution.');
      return out.join('\n');
    } });

  add({ id: 'b17-child-bmi-percentile-calculator', group: G, cat: 'math', name: 'Child BMI Percentile Calculator',
    desc: 'BMI with an approximate age and sex specific percentile band for children aged 2 to 18.',
    fields: [
      { k: 'sex', l: 'Sex', t: 'select', v: 'boy', opts: [{ v: 'boy', l: 'Boy' }, { v: 'girl', l: 'Girl' }] },
      { k: 'age', l: 'Age (years)', t: 'number', v: 9 },
      { k: 'weight', l: 'Weight (kg)', t: 'number', v: 30 },
      { k: 'height', l: 'Height (cm)', t: 'number', v: 130 }
    ],
    run: (v) => {
      const age = Number(v.age), w = Number(v.weight), h = Number(v.height);
      if (!(h > 0) || !(w > 0)) return 'Height and weight must be greater than zero.';
      if (!isFinite(age) || age < 2 || age > 18) return 'This tool covers ages 2 to 18 years.';
      const MED = {
        boy: [[2, 16.6], [4, 15.6], [6, 15.4], [8, 15.8], [10, 16.8], [12, 17.8], [14, 19.2], [16, 20.5], [18, 21.7]],
        girl: [[2, 16.4], [4, 15.4], [6, 15.3], [8, 15.8], [10, 17.0], [12, 18.3], [14, 19.7], [16, 20.9], [18, 21.5]]
      };
      const table = MED[v.sex === 'girl' ? 'girl' : 'boy'];
      let median = table[table.length - 1][1];
      for (let i = 0; i < table.length - 1; i++) {
        if (age >= table[i][0] && age <= table[i + 1][0]) {
          const f = (age - table[i][0]) / (table[i + 1][0] - table[i][0]);
          median = table[i][1] + f * (table[i + 1][1] - table[i][1]);
          break;
        }
      }
      const bmi = w / Math.pow(h / 100, 2);
      const sigma = 0.115 + 0.002 * age;
      const z = Math.log(bmi / median) / sigma;
      const pct = Math.min(99.9, Math.max(0.1, normCdf(z) * 100));
      const band = pct < 5 ? 'underweight (below the 5th percentile)' : pct < 85 ? 'healthy weight (5th to 85th percentile)' : pct < 95 ? 'overweight (85th to 95th percentile)' : 'obese (95th percentile or above)';
      return [
        'Age ' + nf(age) + ' years, ' + (v.sex === 'girl' ? 'girl' : 'boy'),
        'BMI = weight / height^2 = ' + nf(w, 3) + ' / ' + nf(h / 100, 3) + '^2 = ' + nf(bmi, 4),
        'Reference median BMI at this age: ' + nf(median, 3),
        'z score (log scale): ' + nf(z, 4),
        'Approximate percentile: ' + nf(pct, 1) + 'th',
        'Weight status band: ' + band,
        '',
        'Healthy weight window near this height (5th to 85th percentile): ' + nf((median * Math.exp(normInv(0.05) * sigma)) * Math.pow(h / 100, 2), 1) + ' to ' + nf((median * Math.exp(normInv(0.85) * sigma)) * Math.pow(h / 100, 2), 1) + ' kg',
        'This uses smoothed median BMI values and a lognormal model, so it is an approximation of CDC style charts. A growth chart plotted by a clinician is the proper reference.'
      ].join('\n');
    } });

  add({ id: 'b17-circle-calculator', group: G, cat: 'math', name: 'Circle Calculator',
    desc: 'Diameter, circumference, area and partial circle areas from a single radius.',
    fields: [{ k: 'r', l: 'Radius', t: 'number', v: 5 }],
    run: (v) => {
      const r = Number(v.r);
      if (!(r > 0)) return 'Radius must be greater than zero.';
      const area = PI * r * r, circ = 2 * PI * r;
      return [
        'Radius: ' + nf(r),
        'Diameter: ' + nf(2 * r, 6),
        'Circumference: ' + nf(circ, 6),
        'Area: ' + nf(area, 6),
        'Semicircle area: ' + nf(area / 2, 6),
        'Quarter circle area: ' + nf(area / 4, 6),
        'Arc of 1 radian: ' + nf(r, 6),
        'Area/perimeter ratio: ' + nf(area / circ, 6) + ' (equals r/2)',
        'Circle with radius ' + nf(r) + ' fits inside a square of side ' + nf(2 * r, 6) + ', leaving ' + nf(4 * r * r - area, 6) + ' square units uncovered'
      ].join('\n');
    } });

  add({ id: 'b17-circle-of-fifths', group: G, cat: 'math', name: 'Circle Of Fifths',
    desc: 'Key signature, relative key, neighbouring keys and diatonic chords for any major or minor key.',
    fields: [
      { k: 'key', l: 'Key', t: 'select', v: 'C', opts: [{ v: 'C', l: 'C' }, { v: 'G', l: 'G' }, { v: 'D', l: 'D' }, { v: 'A', l: 'A' }, { v: 'E', l: 'E' }, { v: 'B', l: 'B' }, { v: 'F#', l: 'F#' }, { v: 'C#', l: 'C#' }, { v: 'F', l: 'F' }, { v: 'Bb', l: 'Bb' }, { v: 'Eb', l: 'Eb' }, { v: 'Ab', l: 'Ab' }, { v: 'Db', l: 'Db' }, { v: 'Gb', l: 'Gb' }, { v: 'Cb', l: 'Cb' }] },
      { k: 'mode', l: 'Mode', t: 'select', v: 'major', opts: [{ v: 'major', l: 'Major' }, { v: 'minor', l: 'Minor' }] }
    ],
    run: (v) => {
      const MAJ = [
        ['C', 0, 'A'], ['G', 1, 'E'], ['D', 2, 'B'], ['A', 3, 'F#'], ['E', 4, 'C#'], ['B', 5, 'G#'], ['F#', 6, 'D#'], ['C#', 7, 'A#'],
        ['F', -1, 'D'], ['Bb', -2, 'G'], ['Eb', -3, 'C'], ['Ab', -4, 'F'], ['Db', -5, 'Bb'], ['Gb', -6, 'Eb'], ['Cb', -7, 'Ab']
      ];
      const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
      const SO = ['F#', 'C#', 'G#', 'D#', 'A#', 'E#', 'B#'];
      const FO = ['Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Fb'];
      const row = MAJ.filter((e) => e[0] === v.key)[0];
      if (!row) return 'Pick a key from the list.';
      const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      const pcOf = (name) => {
        const m = String(name).match(/^([A-G])([#b]?)$/);
        if (!m) return 0;
        return (base[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
      };
      const s = row[1];
      const preferSharps = s >= 0;
      const names = preferSharps ? SHARP : FLAT;
      const majorRootPc = pcOf(row[0]);
      const isMinor = v.mode === 'minor';
      const rootPc = isMinor ? (pcOf(row[2]) + 12) % 12 : majorRootPc;
      const tonic = names[rootPc];
      const relative = isMinor ? row[0] : row[2];
      const scale = isMinor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
      const quality = isMinor ? ['m', 'dim', '', 'm', 'm', '', ''] : ['', 'm', 'm', '', '', 'm', 'dim'];
      const degrees = isMinor ? ['i', 'ii', 'iii', 'iv', 'v', 'VI', 'VII'] : ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii'];
      const chords = scale.map((st, i) => names[(rootPc + st) % 12] + quality[i]);
      const acc = s === 0 ? 'no sharps or flats' : (s > 0 ? s + ' sharp(s): ' + SO.slice(0, s).join(', ') : Math.abs(s) + ' flat(s): ' + FO.slice(0, Math.abs(s)).join(', '));
      const out = [
        'Key: ' + tonic + ' ' + (isMinor ? 'minor' : 'major'),
        'Key signature: ' + acc,
        'Relative ' + (isMinor ? 'major' : 'minor') + ': ' + relative + (isMinor ? ' major' : ' minor'),
        'Dominant (up a fifth): ' + names[(rootPc + 7) % 12],
        'Subdominant (up a fourth): ' + names[(rootPc + 5) % 12],
        '',
        'Diatonic chords:',
        degrees.map((d, i) => '  ' + d + ' = ' + chords[i]).join('\n'),
        '',
        'Scale notes: ' + scale.map((st) => names[(rootPc + st) % 12]).join(' - '),
        'Circle of fifths order: F C G D A E B F# C# G# D# A#',
        'Position on the circle: ' + (s === 0 ? '12 o\'clock (C)' : (s > 0 ? Math.abs(s) + ' step(s) clockwise' : Math.abs(s) + ' step(s) anticlockwise')),
        s === 0 ? 'This key uses natural notes only; enharmonic spellings are equivalent.' : 'Notes are spelled with ' + (preferSharps ? 'sharps' : 'flats') + ' to match the signature; enharmonic spellings are equivalent.'
      ];
      return out.join('\n');
    } });

  add({ id: 'b17-circumscribed-circle-circumcircle-calculator', group: G, cat: 'math', name: 'Circumscribed Circle Circumcircle Calculator',
    desc: 'Circumradius, inradius, area and angles of a triangle from its three sides.',
    fields: [
      { k: 'a', l: 'Side a', t: 'number', v: 3 },
      { k: 'b', l: 'Side b', t: 'number', v: 4 },
      { k: 'c', l: 'Side c', t: 'number', v: 5 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b), c = Number(v.c);
      if (!(a > 0) || !(b > 0) || !(c > 0)) return 'All three sides must be greater than zero.';
      if (a + b <= c || a + c <= b || b + c <= a) return 'These sides cannot form a triangle: the two shorter sides must add up to more than the longest.';
      const s = (a + b + c) / 2;
      const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
      const R = (a * b * c) / (4 * area);
      const r = area / s;
      const angA = toDeg(Math.acos((b * b + c * c - a * a) / (2 * b * c)));
      const angB = toDeg(Math.acos((a * a + c * c - b * b) / (2 * a * c)));
      const angC = 180 - angA - angB;
      return [
        'Sides: a = ' + nf(a) + ', b = ' + nf(b) + ', c = ' + nf(c),
        'Semiperimeter s = ' + nf(s, 6),
        'Area (Heron) = ' + nf(area, 6),
        'Circumradius R = abc/(4K) = ' + nf(R, 6),
        'Circumcircle diameter = ' + nf(2 * R, 6),
        'Circumcircle area = ' + nf(PI * R * R, 6),
        'Circumcircle circumference = ' + nf(2 * PI * R, 6),
        'Inradius r = K/s = ' + nf(r, 6),
        'Incircle area = ' + nf(PI * r * r, 6),
        'Angles: A = ' + nf(angA, 4) + ' deg, B = ' + nf(angB, 4) + ' deg, C = ' + nf(angC, 4) + ' deg',
        'R/r ratio = ' + nf(R / r, 4),
        R * 2 === Math.max(a, b, c) ? 'The triangle is right angled, so the longest side is the diameter.' : 'The triangle is not right angled, so no side equals the diameter.'
      ].join('\n');
    } });

  add({ id: 'b17-combination-calculator', group: G, cat: 'math', name: 'Combination Calculator',
    desc: 'Combinations and permutations with repetition counts for choosing r items from n.',
    fields: [
      { k: 'n', l: 'Total items n', t: 'number', v: 10 },
      { k: 'r', l: 'Items chosen r', t: 'number', v: 3 }
    ],
    run: (v) => {
      const n = Math.round(Number(v.n)), r = Math.round(Number(v.r));
      if (!isFinite(n) || !isFinite(r)) return 'Enter whole numbers for n and r.';
      if (n < 0 || r < 0) return 'n and r must be zero or positive.';
      if (r > n) return 'Choosing ' + r + ' from ' + n + ' is impossible, so C = 0 and P = 0.';
      const C = (nn, rr) => {
        rr = Math.min(rr, nn - rr);
        let out = 1;
        for (let i = 1; i <= rr; i++) out = (out * (nn - rr + i)) / i;
        return Math.round(out);
      };
      let P = 1;
      for (let i = 0; i < r; i++) P *= n - i;
      return [
        'C(' + n + ', ' + r + ') = ' + nf(C(n, r), 0) + ' combinations (order does not matter)',
        'P(' + n + ', ' + r + ') = ' + nf(P, 0) + ' permutations (order matters)',
        'Ratio P/C = r! = ' + nf(Array.from({ length: r }, (_, i) => i + 1).reduce((a, b2) => a * b2, 1), 0),
        'Combinations with repetition C(n+r-1, r) = C(' + (n + r - 1) + ', ' + r + ') = ' + nf(C(n + r - 1, r), 0),
        'Combinations of the full set C(' + n + ', ' + n + ') = 1',
        'Chance of one particular hand of ' + r + ' from ' + n + ': 1 in ' + nf(C(n, r), 0),
        'Working: ' + n + '! / (' + r + '! x ' + (n - r) + '!) = ' + nf(C(n, r), 0)
      ].join('\n');
    } });

  add({ id: 'b17-comparing-fractions-calculator', group: G, cat: 'math', name: 'Comparing Fractions Calculator',
    desc: 'Compares two fractions by cross multiplication and shows decimals and a common denominator.',
    fields: [
      { k: 'f1', l: 'First fraction (a/b)', t: 'text', v: '3/4' },
      { k: 'f2', l: 'Second fraction (c/d)', t: 'text', v: '5/7' }
    ],
    run: (v) => {
      const f1 = parseFrac(v.f1), f2 = parseFrac(v.f2);
      if (!f1) return 'Write the first fraction as a/b, for example 3/4.';
      if (!f2) return 'Write the second fraction as c/d, for example 5/7.';
      const left = f1.n * f2.d, right = f2.n * f1.d;
      const rel = left > right ? '>' : left < right ? '<' : '=';
      const d1 = f1.n / f1.d, d2 = f2.n / f2.d;
      const lcd = Math.abs(f1.d * f2.d) / gcd(f1.d, f2.d);
      const n1 = f1.n * (lcd / f1.d), n2 = f2.n * (lcd / f2.d);
      return [
        'First fraction: ' + fracStr(f1.n, f1.d) + ' = ' + nf(d1, 8),
        'Second fraction: ' + fracStr(f2.n, f2.d) + ' = ' + nf(d2, 8),
        'Cross multiply: ' + f1.n + ' x ' + f2.d + ' = ' + left + ' and ' + f2.n + ' x ' + f1.d + ' = ' + right,
        'Comparison: ' + fracStr(f1.n, f1.d) + ' ' + rel + ' ' + fracStr(f2.n, f2.d),
        'Common denominator ' + lcd + ': ' + n1 + '/' + lcd + ' vs ' + n2 + '/' + lcd,
        'Difference: ' + nf(Math.abs(d1 - d2), 8),
        'Ordered from smallest to largest: ' + (d1 <= d2 ? fracStr(f1.n, f1.d) + ', ' + fracStr(f2.n, f2.d) : fracStr(f2.n, f2.d) + ', ' + fracStr(f1.n, f1.d)),
        'Sum: ' + fracStr(f1.n * f2.d + f2.n * f1.d, f1.d * f2.d) + ', product: ' + fracStr(f1.n * f2.n, f1.d * f2.d)
      ].join('\n');
    } });

  add({ id: 'b17-completing-the-square-calculator', group: G, cat: 'math', name: 'Completing The Square Calculator',
    desc: 'Rewrites a quadratic in vertex form, giving the vertex, axis of symmetry and roots.',
    fields: [
      { k: 'a', l: 'Coefficient a', t: 'number', v: 1 },
      { k: 'b', l: 'Coefficient b', t: 'number', v: -6 },
      { k: 'c', l: 'Constant c', t: 'number', v: 5 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b), c = Number(v.c);
      if (!isFinite(a) || !isFinite(b) || !isFinite(c)) return 'Enter numeric coefficients.';
      if (a === 0) return 'With a = 0 this is not a quadratic; completing the square needs a non-zero leading coefficient.';
      const h = -b / (2 * a);
      const k = c - (b * b) / (4 * a);
      const disc = b * b - 4 * a * c;
      const out = [
        'Quadratic: ' + nf(a) + 'x^2 ' + (b >= 0 ? '+ ' + nf(b) : '- ' + nf(Math.abs(b))) + 'x ' + (c >= 0 ? '+ ' + nf(c) : '- ' + nf(Math.abs(c))) + ' = 0',
        'Divide by a: x^2 ' + (b / a >= 0 ? '+ ' + nf(b / a, 6) : '- ' + nf(Math.abs(b / a), 6)) + 'x ' + (c / a >= 0 ? '+ ' + nf(c / a, 6) : '- ' + nf(Math.abs(c / a), 6)),
        'Half of the x coefficient: ' + nf(b / (2 * a), 6) + ', squared: ' + nf((b * b) / (4 * a * a), 6),
        'Vertex form: y = ' + nf(a) + '(x ' + (h >= 0 ? '- ' + nf(h, 6) : '+ ' + nf(Math.abs(h), 6)) + ')^2 ' + (k >= 0 ? '+ ' + nf(k, 6) : '- ' + nf(Math.abs(k), 6)),
        'Vertex: (' + nf(h, 6) + ', ' + nf(k, 6) + ')',
        'Axis of symmetry: x = ' + nf(h, 6),
        'Discriminant b2 - 4ac = ' + nf(disc, 6)
      ];
      if (disc > 0) {
        const s = Math.sqrt(disc);
        out.push('Two real roots: x = ' + nf((-b + s) / (2 * a), 6) + ' and x = ' + nf((-b - s) / (2 * a), 6));
      } else if (disc === 0) {
        out.push('One repeated root: x = ' + nf(h, 6));
      } else {
        const s = Math.sqrt(-disc) / (2 * a);
        out.push('Complex roots: x = ' + nf(h, 6) + ' +/- ' + nf(Math.abs(s), 6) + 'i');
      }
      out.push(a > 0 ? 'The parabola opens upward, so the vertex is a minimum.' : 'The parabola opens downward, so the vertex is a maximum.');
      out.push('y intercept: (0, ' + nf(c) + ')');
      return out.join('\n');
    } });

  add({ id: 'b17-cone-flat-pattern-template-generator', group: G, cat: 'math', name: 'Cone Flat Pattern Template Generator',
    desc: 'Sector dimensions and an SVG template for a paper cone of a given radius and height.',
    fields: [
      { k: 'r', l: 'Base radius', t: 'number', v: 5 },
      { k: 'h', l: 'Cone height', t: 'number', v: 12 },
      { k: 'tab', l: 'Glue tab width', t: 'number', v: 1 },
      { k: 'scale', l: 'Pixels per unit for the template', t: 'number', v: 5 }
    ],
    run: (v) => {
      const r = Number(v.r), h = Number(v.h), tab = Number(v.tab), sc = Number(v.scale);
      if (!(r > 0) || !(h > 0)) return 'Base radius and height must be greater than zero.';
      if (!(sc > 0)) return 'Scale must be greater than zero.';
      const l = Math.sqrt(r * r + h * h);
      const deg = (360 * r) / l;
      const arc = 2 * PI * r;
      const R = l * sc;
      const cx = 200, cy = 70;
      const a1 = -PI / 2, a2 = a1 + toRad(deg);
      const p1x = cx + R * Math.cos(a1), p1y = cy + R * Math.sin(a1);
      const p2x = cx + R * Math.cos(a2), p2y = cy + R * Math.sin(a2);
      const large = deg > 180 ? 1 : 0;
      const baseY = cy + R + 20 + r * sc;
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">\n' +
        '  <rect width="400" height="400" fill="#ffffff"/>\n' +
        '  <path d="M ' + nf(cx, 2) + ' ' + nf(cy, 2) + ' L ' + nf(p1x, 2) + ' ' + nf(p1y, 2) + ' A ' + nf(R, 2) + ' ' + nf(R, 2) + ' 0 ' + large + ' 1 ' + nf(p2x, 2) + ' ' + nf(p2y, 2) + ' Z" fill="#f2e6d0" stroke="#7a4b1f" stroke-width="1.5"/>\n' +
        '  <circle cx="200" cy="' + nf(Math.min(380, baseY), 2) + '" r="' + nf(r * sc, 2) + '" fill="none" stroke="#7a4b1f" stroke-width="1.5"/>\n' +
        '  <text x="200" y="392" font-family="sans-serif" font-size="11" text-anchor="middle" fill="#333">sector radius ' + nf(l, 2) + ' units, angle ' + nf(deg, 2) + ' deg, base radius ' + nf(r, 2) + '</text>\n' +
        '</svg>';
      return [
        'Cone with base radius ' + nf(r) + ' and height ' + nf(h),
        'Slant height l = sqrt(r2 + h2) = ' + nf(l, 6),
        'Sector radius for the pattern = ' + nf(l, 6),
        'Sector angle = 360 x r / l = ' + nf(deg, 6) + ' degrees (' + nf(toRad(deg), 6) + ' rad)',
        'Arc length of the sector = 2 pi r = ' + nf(arc, 6) + ' (this becomes the base circle)',
        'Base circle radius = ' + nf(r, 6) + ', diameter = ' + nf(2 * r, 6),
        'Add a glue tab of ' + nf(tab, 4) + ' along one straight edge and about 0.5 for the base',
        'Cone lateral area = pi r l = ' + nf(PI * r * l, 6),
        'Cone total area = ' + nf(PI * r * l + PI * r * r, 6),
        'Cone volume = pi r2 h / 3 = ' + nf((PI * r * r * h) / 3, 6),
        '',
        'Template SVG (save as cone-pattern.svg and print at 100%):',
        svg
      ].join('\n');
    } });

  add({ id: 'b17-confidence-interval-calculator', group: G, cat: 'math', name: 'Confidence Interval Calculator',
    desc: 'Confidence interval for a mean from the sample mean, standard deviation and sample size.',
    fields: [
      { k: 'mean', l: 'Sample mean', t: 'number', v: 100 },
      { k: 'sd', l: 'Sample standard deviation', t: 'number', v: 15 },
      { k: 'n', l: 'Sample size', t: 'number', v: 30 },
      { k: 'conf', l: 'Confidence level (%)', t: 'number', v: 95 }
    ],
    run: (v) => {
      const m = Number(v.mean), sd = Number(v.sd), n = Math.round(Number(v.n)), conf = Number(v.conf);
      if (!isFinite(m) || !isFinite(sd)) return 'Enter numeric values for the mean and standard deviation.';
      if (!(sd >= 0)) return 'Standard deviation cannot be negative.';
      if (!(n >= 2)) return 'A sample size of at least 2 is needed.';
      if (!(conf > 0 && conf < 100)) return 'The confidence level must be between 0 and 100 percent.';
      const alpha = 1 - conf / 100;
      const z = normInv(1 - alpha / 2);
      const se = sd / Math.sqrt(n);
      const df = n - 1;
      const z2 = z * z, z3 = z2 * z, z5 = z3 * z2, z7 = z5 * z2;
      const t = z + (z3 + z) / (4 * df) + (5 * z5 + 16 * z3 + 3 * z) / (96 * df * df) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df * df * df);
      return [
        'Sample mean ' + nf(m, 4) + ', SD ' + nf(sd, 4) + ', n = ' + n + ', confidence ' + nf(conf, 3) + '%',
        'Standard error = sd / sqrt(n) = ' + nf(se, 6),
        'Critical z = ' + nf(z, 5) + ', critical t (df ' + df + ') = ' + nf(t, 5),
        'Margin of error (z) = ' + nf(z * se, 6),
        'Interval (z): ' + nf(m - z * se, 6) + ' to ' + nf(m + z * se, 6),
        'Margin of error (t) = ' + nf(t * se, 6),
        'Interval (t): ' + nf(m - t * se, 6) + ' to ' + nf(m + t * se, 6),
        'Width of the t interval: ' + nf(2 * t * se, 6),
        '',
        'Use the t interval for small samples with an estimated standard deviation; the two agree closely from about 30 observations onward.',
        'Sample size for a margin of ' + nf(z * se / 2, 3) + ' at the same level: ' + Math.ceil(Math.pow((z * sd) / (z * se / 2), 2))
      ].join('\n');
    } });

  add({ id: 'b17-confidence-interval-for-proportion-calculator', group: G, cat: 'math', name: 'Confidence Interval For Proportion Calculator',
    desc: 'Wald and Wilson confidence intervals for a sample proportion, with the standard error.',
    fields: [
      { k: 'p', l: 'Sample proportion (0-1)', t: 'number', v: 0.6 },
      { k: 'n', l: 'Sample size', t: 'number', v: 100 },
      { k: 'conf', l: 'Confidence level (%)', t: 'number', v: 95 }
    ],
    run: (v) => {
      const p = Number(v.p), n = Math.round(Number(v.n)), conf = Number(v.conf);
      if (!(p >= 0 && p <= 1)) return 'The proportion must lie between 0 and 1.';
      if (!(n >= 1)) return 'The sample size must be at least 1.';
      if (!(conf > 0 && conf < 100)) return 'The confidence level must be between 0 and 100 percent.';
      const z = normInv(1 - (1 - conf / 100) / 2);
      const se = Math.sqrt((p * (1 - p)) / n);
      const waldLo = Math.max(0, p - z * se), waldHi = Math.min(1, p + z * se);
      const den = 1 + (z * z) / n;
      const center = (p + (z * z) / (2 * n)) / den;
      const half = (z / den) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
      const successes = Math.round(p * n);
      return [
        'Proportion p = ' + nf(p, 4) + ' (' + successes + ' of ' + n + ' observations)',
        'Confidence ' + nf(conf, 3) + '%, critical z = ' + nf(z, 5),
        'Standard error = sqrt(p(1-p)/n) = ' + nf(se, 6),
        '',
        'Wald interval: ' + nf(waldLo, 6) + ' to ' + nf(waldHi, 6),
        '  Margin of error: ' + nf(z * se, 6),
        'Wilson score interval: ' + nf(Math.max(0, center - half), 6) + ' to ' + nf(Math.min(1, center + half), 6),
        '  Wilson centre: ' + nf(center, 6) + ', half width: ' + nf(half, 6),
        'In percentages: ' + pc(Math.max(0, center - half), 3) + ' to ' + pc(Math.min(1, center + half), 3) + ' (Wilson)',
        '',
        successes < 5 || n - successes < 5 ? 'Fewer than 5 successes or failures: prefer the Wilson interval, the Wald interval is unreliable here.' : 'Both intervals are usable here, though Wilson behaves better near 0 and 1.',
        'Sample size for a margin of 0.03 near p = 0.5: ' + Math.ceil((z * z * 0.25) / (0.03 * 0.03))
      ].join('\n');
    } });

  add({ id: 'b17-continued-fraction-calculator', group: G, cat: 'math', name: 'Continued Fraction Calculator',
    desc: 'Expands a decimal into a simple continued fraction with its converging rational approximations.',
    fields: [
      { k: 'x', l: 'Number to expand', t: 'text', v: '3.14159265358979' },
      { k: 'terms', l: 'Maximum number of terms', t: 'number', v: 8 }
    ],
    run: (v) => {
      const raw = Number(v.x);
      const max = Math.min(20, Math.max(1, Math.round(Number(v.terms)) || 8));
      if (!isFinite(raw)) return 'Enter a finite number to expand.';
      const sign = raw < 0 ? -1 : 1;
      let x = Math.abs(raw);
      const a = [];
      for (let i = 0; i < max; i++) {
        const whole = Math.floor(x);
        a.push(whole);
        const rest = x - whole;
        if (rest < 1e-13) break;
        x = 1 / rest;
        if (!isFinite(x)) break;
      }
      const conv = [];
      let pPrev = 1, pPrev2 = 0, qPrev = 0, qPrev2 = 1;
      for (let i = 0; i < a.length; i++) {
        const p = a[i] * pPrev + pPrev2;
        const q = a[i] * qPrev + qPrev2;
        conv.push({ p, q });
        pPrev2 = pPrev; pPrev = p;
        qPrev2 = qPrev; qPrev = q;
      }
      let nested = String(a[a.length - 1]);
      for (let i = a.length - 2; i >= 0; i--) nested = a[i] + ' + 1/(' + nested + ')';
      const out = [
        'Number: ' + nf(raw, 12),
        'Continued fraction: [' + a[0] + (a.length > 1 ? '; ' + a.slice(1).join(', ') : '') + ']',
        'Nested form: ' + nested,
        'Terms: ' + a.join(', '),
        '',
        'Convergents:'
      ];
      conv.forEach((c, i) => {
        const val = (sign * c.p) / c.q;
        out.push('  [' + a.slice(0, i + 1).join(', ') + '] = ' + (sign < 0 ? '-' : '') + c.p + '/' + c.q + ' = ' + nf(val, 10) + '  (error ' + Math.abs(val - raw).toExponential(3) + ')');
      });
      const best = conv[conv.length - 1];
      out.push('', 'Best rational approximation from these terms: ' + (sign < 0 ? '-' : '') + best.p + '/' + best.q);
      out.push('Each convergent is the closest fraction with that size of denominator, which is why continued fractions give the best rational approximations.');
      out.push('Note: the golden ratio 1.6180339887 has all terms equal to 1, the slowest possible convergence.');
      return out.join('\n');
    } });

  add({ id: 'b17-coordinate-geometry-distance-calculator', group: G, cat: 'math', name: 'Coordinate Geometry Distance Calculator',
    desc: 'Distance, midpoint, slope and line equation between two coordinate points.',
    fields: [
      { k: 'x1', l: 'x1', t: 'number', v: 1 },
      { k: 'y1', l: 'y1', t: 'number', v: 2 },
      { k: 'x2', l: 'x2', t: 'number', v: 4 },
      { k: 'y2', l: 'y2', t: 'number', v: 6 }
    ],
    run: (v) => {
      const x1 = Number(v.x1), y1 = Number(v.y1), x2 = Number(v.x2), y2 = Number(v.y2);
      if (![x1, y1, x2, y2].every((x) => isFinite(x))) return 'Enter numeric coordinates for both points.';
      const dx = x2 - x1, dy = y2 - y1;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const out = [
        'Point A: (' + nf(x1) + ', ' + nf(y1) + ')',
        'Point B: (' + nf(x2) + ', ' + nf(y2) + ')',
        'Change in x: ' + nf(dx) + ', change in y: ' + nf(dy),
        'Distance = sqrt(dx2 + dy2) = ' + nf(dist, 8),
        'Midpoint: (' + nf((x1 + x2) / 2, 6) + ', ' + nf((y1 + y2) / 2, 6) + ')'
      ];
      if (Math.abs(dx) < 1e-12) {
        out.push('Slope: undefined (vertical line x = ' + nf(x1) + ')');
      } else {
        const m = dy / dx;
        const b = y1 - m * x1;
        out.push('Slope m = dy/dx = ' + nf(m, 8));
        out.push('Line: y = ' + nf(m, 6) + 'x' + (b >= 0 ? ' + ' + nf(b, 6) : ' - ' + nf(Math.abs(b), 6)));
        out.push('Angle of inclination: ' + nf(toDeg(Math.atan(m)), 4) + ' deg');
      }
      out.push('Section formula midpoint check: ((x1+x2)/2, (y1+y2)/2)');
      out.push('Area of triangle with the origin: ' + nf(Math.abs(x1 * y2 - x2 * y1) / 2, 6));
      return out.join('\n');
    } });

  add({ id: 'b17-correlation-coefficient-calculator', group: G, cat: 'math', name: 'Correlation Coefficient Calculator',
    desc: 'Pearson correlation, coefficient of determination and the least squares regression line.',
    fields: [
      { k: 'x', l: 'X values', t: 'textarea', v: '1, 2, 3, 4, 5' },
      { k: 'y', l: 'Y values', t: 'textarea', v: '2, 4, 5, 4, 5' }
    ],
    run: (v) => {
      const xs = parseNums(v.x), ys = parseNums(v.y);
      if (!xs.length || !ys.length) return 'Enter both data sets.';
      if (xs.length !== ys.length) return 'The two lists need the same number of values (' + xs.length + ' vs ' + ys.length + ').';
      const n = xs.length;
      if (n < 2) return 'At least two paired values are needed.';
      const mx = xs.reduce((s, x) => s + x, 0) / n;
      const my = ys.reduce((s, x) => s + x, 0) / n;
      let sxy = 0, sxx = 0, syy = 0;
      for (let i = 0; i < n; i++) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += Math.pow(xs[i] - mx, 2);
        syy += Math.pow(ys[i] - my, 2);
      }
      if (sxx === 0 || syy === 0) return 'One of the variables has no spread, so correlation is undefined.';
      const r = sxy / Math.sqrt(sxx * syy);
      const slope = sxy / sxx;
      const intercept = my - slope * mx;
      const tstat = r * Math.sqrt((n - 2) / Math.max(1e-15, 1 - r * r));
      return [
        'Paired values: ' + n,
        'Mean x = ' + nf(mx, 6) + ', mean y = ' + nf(my, 6),
        'Covariance (sample) = ' + nf(sxy / (n - 1), 6),
        'SD x = ' + nf(Math.sqrt(sxx / (n - 1)), 6) + ', SD y = ' + nf(Math.sqrt(syy / (n - 1)), 6),
        'Pearson r = ' + nf(r, 8),
        'r squared = ' + nf(r * r, 8) + ' (' + pc(r * r, 3) + ' of the variance in y explained)',
        'Regression line: y = ' + nf(slope, 6) + 'x' + (intercept >= 0 ? ' + ' + nf(intercept, 6) : ' - ' + nf(Math.abs(intercept), 6)),
        't statistic for r = ' + nf(tstat, 5) + ' with ' + (n - 2) + ' degrees of freedom',
        'Strength: ' + (Math.abs(r) >= 0.9 ? 'very strong' : Math.abs(r) >= 0.7 ? 'strong' : Math.abs(r) >= 0.4 ? 'moderate' : Math.abs(r) >= 0.2 ? 'weak' : 'very weak') + ' ' + (r > 0 ? 'positive' : r < 0 ? 'negative' : '') + ' association',
        'Prediction at x = ' + nf(mx, 4) + ': y = ' + nf(slope * mx + intercept, 4)
      ].join('\n');
    } });

  add({ id: 'b17-cube-and-cube-root-calculator', group: G, cat: 'math', name: 'Cube And Cube Root Calculator',
    desc: 'Cubes a number and takes its cube root, including negative values and perfect cube checks.',
    fields: [{ k: 'x', l: 'Number', t: 'number', v: 27 }],
    run: (v) => {
      const x = Number(v.x);
      if (!isFinite(x)) return 'Enter a numeric value.';
      const cube = x * x * x;
      const root = cbrt(x);
      const rounded = Math.round(root);
      const perfect = Math.abs(rounded * rounded * rounded - x) < 1e-9;
      const out = [
        'Number: ' + nf(x, 8),
        'Cube x3 = ' + nf(cube, 8),
        'Cube root of ' + nf(x, 8) + ' = ' + nf(root, 10),
        'Check: ' + nf(root, 8) + ' cubed = ' + nf(root * root * root, 8),
        'Square of the number: ' + nf(x * x, 8),
        'Perfect cube: ' + (perfect ? 'yes, ' + nf(x, 6) + ' = ' + rounded + '^3' : 'no'),
        'Cube root of the absolute value: ' + nf(Math.pow(Math.abs(x), 1 / 3), 10),
        'For negative numbers the real cube root keeps the sign, unlike the square root.'
      ];
      if (perfect) out.push('Neighbouring cubes: ' + (rounded - 1) + '^3 = ' + (rounded - 1) ** 3 + ' and ' + (rounded + 1) + '^3 = ' + (rounded + 1) ** 3);
      return out.join('\n');
    } });

  add({ id: 'b17-cube-numbers-list', group: G, cat: 'math', name: 'Cube Numbers List',
    desc: 'Lists the first n cube numbers with their running sum and the closed form check.',
    fields: [{ k: 'n', l: 'How many cubes to list', t: 'number', v: 10 }],
    run: (v) => {
      const n = Math.round(Number(v.n));
      if (!isFinite(n) || n < 1) return 'Enter a whole number of at least 1.';
      if (n > 200) return 'Keep the count at 200 or fewer so the list stays readable.';
      const cubes = [];
      for (let i = 1; i <= n; i++) cubes.push({ i, c: i * i * i });
      const sum = cubes.reduce((s, t) => s + t.c, 0);
      const closed = Math.pow((n * (n + 1)) / 2, 2);
      const out = ['First ' + n + ' cube numbers:'];
      cubes.forEach((t) => out.push('  ' + t.i + '^3 = ' + t.c));
      out.push('', 'Sum of these cubes: ' + nf(sum, 0));
      out.push('Closed form (n(n+1)/2)^2 = ' + nf(closed, 0) + ' (matches: ' + (sum === closed ? 'yes' : 'no') + ')');
      out.push('Largest cube listed: ' + nf(cubes[cubes.length - 1].c, 0));
      out.push('Gaps between consecutive cubes grow by 6 each step: ' + (n >= 2 ? nf(cubes[n - 1].c - cubes[n - 2].c, 0) : 'n/a'));
      return out.join('\n');
    } });

  add({ id: 'b17-cube-timer', group: G, cat: 'math', name: 'Cube Timer',
    desc: 'Generates a legal speedcubing scramble and averages your solve times with a trimmed mean.',
    fields: [
      { k: 'puzzle', l: 'Puzzle', t: 'select', v: '3x3', opts: [{ v: '2x2', l: '2x2' }, { v: '3x3', l: '3x3' }, { v: '4x4', l: '4x4' }] },
      { k: 'moves', l: 'Moves in the scramble', t: 'number', v: 20 },
      { k: 'seed', l: 'Scramble seed', t: 'number', v: 7 },
      { k: 'times', l: 'Solve times in seconds, comma separated', t: 'textarea', v: '12.34, 11.87, 13.02, 12.55, 11.42, 12.90, 12.11' }
    ],
    run: (v) => {
      const moves = Math.min(40, Math.max(5, Math.round(Number(v.moves)) || 20));
      const seed = Math.round(Number(v.seed)) || 1;
      let state = seed >>> 0;
      const rnd = () => {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const faces = ['U', 'D', 'L', 'R', 'F', 'B'];
      const axis = { U: 0, D: 0, L: 1, R: 1, F: 2, B: 2 };
      const wide = v.puzzle === '4x4';
      const seq = [];
      let prev = '', prev2 = '';
      while (seq.length < moves) {
        const f = faces[Math.floor(rnd() * 6)];
        if (f === prev) continue;
        if (prev && prev2 && axis[f] === axis[prev] && axis[f] === axis[prev2]) continue;
        const suffix = ['', "'", '2'][Math.floor(rnd() * 3)];
        seq.push((wide && rnd() < 0.25 ? f + 'w' : f) + suffix);
        prev2 = prev; prev = f;
      }
      const parseTime = (s) => {
        const m = String(s).trim().match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
        if (!m) return NaN;
        return (m[1] ? Number(m[1]) * 60 : 0) + Number(m[2]);
      };
      const times = String(v.times || '').split(/[\s,;]+/).filter((t) => t.length).map(parseTime).filter((x) => isFinite(x) && x > 0);
      const out = [
        'Scramble (' + v.puzzle + ', ' + seq.length + ' moves, seed ' + seed + '):',
        seq.join(' '),
        ''
      ];
      if (times.length) {
        const sorted = times.slice().sort((a, b) => a - b);
        const mean = times.reduce((s, x) => s + x, 0) / times.length;
        const sd = Math.sqrt(times.reduce((s, x) => s + Math.pow(x - mean, 2), 0) / times.length);
        const last5 = times.slice(-5);
        const t5 = last5.slice().sort((a, b) => a - b);
        out.push('Solves recorded: ' + times.length);
        out.push('Best single: ' + nf(sorted[0], 2) + ' s');
        out.push('Worst single: ' + nf(sorted[sorted.length - 1], 2) + ' s');
        out.push('Mean: ' + nf(mean, 3) + ' s, standard deviation: ' + nf(sd, 3) + ' s');
        out.push('Median: ' + nf(times.length % 2 ? sorted[(times.length - 1) / 2] : (sorted[times.length / 2 - 1] + sorted[times.length / 2]) / 2, 2) + ' s');
        if (last5.length === 5) {
          const trim = t5.slice(1, 4).reduce((s, x) => s + x, 0) / 3;
          out.push('Average of last 5 (trim best and worst): ' + nf(trim, 3) + ' s');
        } else if (last5.length > 2) {
          out.push('Average of the last ' + last5.length + ' solves: ' + nf(last5.reduce((s, x) => s + x, 0) / last5.length, 3) + ' s (need 5 for a trimmed average)');
        }
        out.push('Consistency: ' + nf((sd / mean) * 100, 2) + '% coefficient of variation');
      } else {
        out.push('Add solve times to get best, mean and trimmed averages.');
      }
      out.push('', 'The generator never repeats a face and never turns the same axis three times in a row, which keeps the scramble legal.');
      return out.join('\n');
    } });

  add({ id: 'b17-cubic-equation-solver', group: G, cat: 'math', name: 'Cubic Equation Solver',
    desc: 'All real and complex roots of a cubic equation with Vieta checks and turning points.',
    fields: [
      { k: 'a', l: 'Coefficient a (x cubed)', t: 'number', v: 1 },
      { k: 'b', l: 'Coefficient b (x squared)', t: 'number', v: -6 },
      { k: 'c', l: 'Coefficient c (x)', t: 'number', v: 11 },
      { k: 'd', l: 'Constant d', t: 'number', v: -6 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b), c = Number(v.c), d = Number(v.d);
      if (![a, b, c, d].every((x) => isFinite(x))) return 'Enter numeric coefficients.';
      if (a === 0) return 'a cannot be zero for a cubic; use a quadratic solver for that case.';
      const roots = sortRoots(solvePoly3(a, b, c, d));
      const realSum = roots.reduce((s, r) => s + r.re, 0);
      const prod = roots.reduce((p, r) => p * r.re, 1);
      const out = [
        'Equation: ' + nf(a) + 'x^3 ' + (b >= 0 ? '+ ' + nf(b) : '- ' + nf(Math.abs(b))) + 'x^2 ' + (c >= 0 ? '+ ' + nf(c) : '- ' + nf(Math.abs(c))) + 'x ' + (d >= 0 ? '+ ' + nf(d) : '- ' + nf(Math.abs(d))) + ' = 0',
        'Depressed form shift: x = t - b/(3a) = t + ' + nf(-b / (3 * a), 6),
        'Roots:'
      ];
      roots.forEach((r, i) => out.push('  x' + (i + 1) + ' = ' + fmtRoot(r)));
      if (roots.every((r) => Math.abs(r.im) < 1e-9)) {
        out.push('', 'All roots are real.');
        const ints = roots.map((r) => Math.round(r.re)).filter((n) => Math.abs(n) >= 0 && Math.abs(n) < 60 && Math.abs(a * Math.pow(n, 3) + b * n * n + c * n + d) < 1e-6);
        if (ints.length === 3) {
          const k = a;
          out.push('Factorised: ' + nf(k) + (ints[0] >= 0 ? '(x - ' + ints[0] + ')' : '(x + ' + Math.abs(ints[0]) + ')') + (ints[1] >= 0 ? '(x - ' + ints[1] + ')' : '(x + ' + Math.abs(ints[1]) + ')') + (ints[2] >= 0 ? '(x - ' + ints[2] + ')' : '(x + ' + Math.abs(ints[2]) + ')'));
        }
      } else {
        out.push('', 'There is one real root and a conjugate pair of complex roots.');
      }
      out.push('', 'Vieta check: sum of roots = -b/a = ' + nf(-b / a, 8) + ' (computed ' + nf(realSum, 8) + ')');
      out.push('Product of roots = -d/a = ' + nf(-d / a, 8) + ' (computed ' + nf(prod, 8) + ')');
      out.push('Discriminant of the cubic = 18abcd - 4b3d + b2c2 - 4ac3 - 27a2d2 = ' + nf(18 * a * b * c * d - 4 * Math.pow(b, 3) * d + b * b * c * c - 4 * a * Math.pow(c, 3) - 27 * a * a * d * d, 6));
      const disc2 = b * b - 3 * a * c;
      if (disc2 > 0) {
        const sq = Math.sqrt(disc2);
        out.push('Turning points at x = ' + nf((-b + sq) / (3 * a), 6) + ' and x = ' + nf((-b - sq) / (3 * a), 6));
      } else {
        out.push('The cubic has no turning points, so it is monotonic.');
      }
      out.push('y intercept: (0, ' + nf(d) + ')');
      return out.join('\n');
    } });

  add({ id: 'b17-cubic-feet-to-cubic-yards', group: G, cat: 'math', name: 'Cubic Feet To Cubic Yards',
    desc: 'Converts cubic feet into cubic yards, cubic meters and liters for ordering bulk material.',
    fields: [{ k: 'ft3', l: 'Volume in cubic feet', t: 'number', v: 100 }],
    run: (v) => {
      const ft3 = Number(v.ft3);
      if (!isFinite(ft3)) return 'Enter a numeric volume in cubic feet.';
      const yd3 = ft3 / 27;
      return [
        'Cubic feet: ' + nf(ft3, 4) + ' ft3',
        'Cubic yards: ' + nf(yd3, 6) + ' yd3',
        'Cubic meters: ' + nf(ft3 * 0.028316846592, 8) + ' m3',
        'Liters: ' + nf(ft3 * 28.316846592, 4),
        'Cubic inches: ' + nf(ft3 * 1728, 2),
        '80 lb bags of concrete (0.6 ft3 each): ' + nf(Math.ceil(ft3 / 0.6), 0),
        'Working: 1 yd3 = 3 x 3 x 3 = 27 ft3, so ' + nf(ft3, 4) + ' / 27 = ' + nf(yd3, 6) + ' yd3'
      ].join('\n');
    } });

  add({ id: 'b17-cubic-meters-to-cubic-feet', group: G, cat: 'math', name: 'Cubic Meters To Cubic Feet',
    desc: 'Converts cubic meters to cubic feet with liters, cubic yards and shipping volume units.',
    fields: [{ k: 'm3', l: 'Volume in cubic meters', t: 'number', v: 1 }],
    run: (v) => {
      const m3 = Number(v.m3);
      if (!isFinite(m3)) return 'Enter a numeric volume in cubic meters.';
      const ft3 = m3 / 0.028316846592;
      return [
        'Cubic meters: ' + nf(m3, 6) + ' m3',
        'Cubic feet: ' + nf(ft3, 4) + ' ft3',
        'Cubic yards: ' + nf(ft3 / 27, 6) + ' yd3',
        'Liters: ' + nf(m3 * 1000, 3),
        'Cubic centimeters: ' + nf(m3 * 1e6, 0),
        'Working: 1 m3 = 35.3146667 ft3, so ' + nf(m3, 6) + ' x 35.3146667 = ' + nf(ft3, 4) + ' ft3',
        'A 20 foot container holds about 33 m3 (1172 ft3) of cargo.'
      ].join('\n');
    } });

  add({ id: 'b17-cubic-yard-calculator', group: G, cat: 'math', name: 'Cubic Yard Calculator',
    desc: 'Slab or fill volume in cubic yards from length, width and depth, with bag counts and cost.',
    fields: [
      { k: 'length', l: 'Length (feet)', t: 'number', v: 10 },
      { k: 'width', l: 'Width (feet)', t: 'number', v: 10 },
      { k: 'depth', l: 'Depth (inches)', t: 'number', v: 4 },
      { k: 'price', l: 'Price per cubic yard', t: 'number', v: 45 }
    ],
    run: (v) => {
      const L = Number(v.length), W = Number(v.width), D = Number(v.depth), price = Number(v.price);
      if (!(L > 0) || !(W > 0) || !(D > 0)) return 'Length, width and depth must all be greater than zero.';
      const feet3 = L * W * (D / 12);
      const yd3 = feet3 / 27;
      const waste = yd3 * 1.1;
      const cost = isFinite(price) && price > 0 ? waste * price : 0;
      return [
        'Slab: ' + nf(L) + ' ft x ' + nf(W) + ' ft x ' + nf(D) + ' in',
        'Depth in feet: ' + nf(D / 12, 4),
        'Volume: ' + nf(feet3, 4) + ' ft3',
        'Volume: ' + nf(yd3, 6) + ' yd3',
        'Volume: ' + nf(feet3 * 0.028316846592, 6) + ' m3',
        'With 10% waste allowance: ' + nf(waste, 4) + ' yd3',
        isFinite(price) && price > 0 ? 'Cost at ' + nf(price, 2) + ' per yd3: ' + nf(cost, 2) + ' (waste included)' : 'Enter a price per cubic yard for a cost estimate.',
        '80 lb concrete bags (0.6 ft3 each): ' + Math.ceil(feet3 / 0.6),
        '60 lb bags (0.45 ft3 each): ' + Math.ceil(feet3 / 0.45),
        'Working: ' + nf(L) + ' x ' + nf(W) + ' x ' + nf(D / 12, 4) + ' = ' + nf(feet3, 4) + ' ft3, divided by 27 = ' + nf(yd3, 6) + ' yd3'
      ].join('\n');
    } });

  add({ id: 'b17-decimal-to-fraction-calculator', group: G, cat: 'math', name: 'Decimal To Fraction Calculator',
    desc: 'Converts a decimal to a reduced fraction and mixed number, with the exact power of ten used.',
    fields: [{ k: 'x', l: 'Decimal value', t: 'text', v: '0.375' }],
    run: (v) => {
      const raw = String(v.x).trim();
      const m = raw.match(/^(-?)(\d*)(?:\.(\d+))?$/);
      if (!m || raw === '' || raw === '-' || (m[2] === '' && (m[3] === undefined || m[3] === ''))) return 'Enter a decimal such as 0.375 or 2.6.';
      const sign = m[1] === '-' ? -1 : 1;
      const intPart = m[2] === '' ? '0' : m[2];
      const fracPart = m[3] || '';
      let num = sign * Number(intPart + fracPart);
      let den = Math.pow(10, fracPart.length);
      if (!isFinite(num) || !isFinite(den)) return 'That decimal is too large to convert exactly.';
      const g = gcd(num, den);
      num = Math.round(num / g);
      den = Math.round(den / g);
      const whole = Math.trunc(num / den);
      const rem = Math.abs(num - whole * den);
      const out = [
        'Decimal: ' + raw,
        'Digits after the point: ' + fracPart.length,
        'Fraction before reducing: ' + nf(sign * Number(intPart + fracPart), 0) + '/' + nf(Math.pow(10, fracPart.length), 0),
        'Greatest common divisor: ' + nf(g, 0),
        'Reduced fraction: ' + num + '/' + den + ' = ' + nf(num / den, 10),
        'Mixed number: ' + (whole === 0 ? (num === 0 ? '0' : num + '/' + den) : whole + ' ' + (rem === 0 ? '' : rem + '/' + den)),
        'Percentage: ' + nf(num / den * 100, 6) + '%',
        'Reciprocal: ' + (num === 0 ? 'undefined' : (den + '/' + num) + ' = ' + nf(den / num, 8))
      ];
      return out.join('\n');
    } });

  add({ id: 'b17-decimal-to-percent-converter', group: G, cat: 'math', name: 'Decimal To Percent Converter',
    desc: 'Multiplies a decimal by 100 to give a percentage, with per mille, ppm and a fraction form.',
    fields: [{ k: 'x', l: 'Decimal value', t: 'number', v: 0.375 }],
    run: (v) => {
      const x = Number(v.x);
      if (!isFinite(x)) return 'Enter a numeric decimal value.';
      const p = x * 100;
      const out = [
        'Decimal: ' + nf(x, 10),
        'Percent: ' + nf(p, 8) + '%',
        'Per mille: ' + nf(x * 1000, 8) + ' per mille',
        'Parts per million: ' + nf(x * 1e6, 4),
        'Working: ' + nf(x, 10) + ' x 100 = ' + nf(p, 8) + '%'
      ];
      out.push('Percentage written as a fraction of 100: ' + nf(p, 6) + '/100');
      out.push('Reverse check: ' + nf(p, 6) + '% / 100 = ' + nf(p / 100, 10));
      out.push('As a share of one whole: ' + nf(x, 10) + ' of 1');
      return out.join('\n');
    } });

  add({ id: 'b17-dice-roll-probability-calculator', group: G, cat: 'math', name: 'Dice Roll Probability Calculator',
    desc: 'Exact dice sum probabilities from a convolution of the single die distribution.',
    fields: [
      { k: 'n', l: 'Number of dice', t: 'number', v: 2 },
      { k: 'sides', l: 'Sides per die', t: 'number', v: 6 },
      { k: 'target', l: 'Target total', t: 'number', v: 7 },
      { k: 'mode', l: 'Comparison', t: 'select', v: 'exact', opts: [{ v: 'exact', l: 'Exactly' }, { v: 'atleast', l: 'At least' }, { v: 'atmost', l: 'At most' }] }
    ],
    run: (v) => {
      const n = Math.round(Number(v.n)), sides = Math.round(Number(v.sides)), target = Math.round(Number(v.target));
      if (!isFinite(n) || n < 1 || n > 12) return 'Use between 1 and 12 dice.';
      if (!isFinite(sides) || sides < 2 || sides > 100) return 'Each die needs at least 2 and at most 100 sides.';
      if (!isFinite(target)) return 'Enter a whole target total.';
      const counts = new Array(n * sides + 1).fill(0);
      for (let f = 1; f <= sides; f++) counts[f] = 1;
      for (let i = 1; i < n; i++) {
        const next = new Array(n * sides + 1).fill(0);
        for (let s = i; s <= i * sides; s++) {
          if (!counts[s]) continue;
          for (let f = 1; f <= sides; f++) next[s + f] += counts[s];
        }
        for (let s = 0; s < next.length; s++) counts[s] = next[s];
      }
      const total = Math.pow(sides, n);
      let num = 0;
      for (let s = n; s <= n * sides; s++) {
        if (v.mode === 'exact' ? s === target : v.mode === 'atleast' ? s >= target : s <= target) num += counts[s];
      }
      const g = gcd(num, total);
      const out = [
        n + 'd' + sides + ', target total ' + target + ' (' + v.mode + ')',
        'Favourable outcomes: ' + nf(num, 0),
        'Total outcomes: ' + nf(total, 0),
        'Probability: ' + nf(num / total, 10),
        'As a fraction: ' + (num === 0 ? '0' : (num / g) + '/' + (total / g)),
        'As a percentage: ' + nf((num / total) * 100, 5) + '%',
        'Odds against: ' + (num === 0 ? 'certain not to happen' : (total - num === 0 ? 'certain to happen' : (total - num) + ' to ' + num)),
        'Mean total: ' + nf((n * (sides + 1)) / 2, 4) + ', standard deviation: ' + nf(Math.sqrt((n * (sides * sides - 1)) / 12), 4),
        'Possible totals: ' + n + ' to ' + (n * sides)
      ];
      if (n * sides <= 40) {
        out.push('', 'Distribution of totals:');
        for (let s = n; s <= n * sides; s++) {
          const p = counts[s] / total;
          out.push('  ' + s + ': ' + nf(p, 8) + '  ' + '#'.repeat(Math.max(0, Math.round(p * 40))));
        }
      }
      return out.join('\n');
    } });

  add({ id: 'b17-direction-field-slope-field-plotter', group: G, cat: 'math', name: 'Direction Field Slope Field Plotter',
    desc: 'Renders an ASCII slope field for the linear differential equation dy/dx = ax + by + c.',
    fields: [
      { k: 'a', l: 'Coefficient of x in dy/dx', t: 'number', v: 1 },
      { k: 'b', l: 'Coefficient of y in dy/dx', t: 'number', v: -1 },
      { k: 'c', l: 'Constant term', t: 'number', v: 0 },
      { k: 'range', l: 'Grid half width', t: 'number', v: 3 },
      { k: 'step', l: 'Grid step', t: 'number', v: 1 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b), c = Number(v.c);
      const range = Math.min(6, Math.max(1, Number(v.range) || 3));
      const step = Number(v.step) > 0 ? Number(v.step) : 1;
      if (![a, b, c].every((x) => isFinite(x))) return 'Enter numeric coefficients a, b and c.';
      const slopeAt = (x, y) => a * x + b * y + c;
      const glyph = (s) => {
        if (!isFinite(s)) return '|';
        const ang = (toDeg(Math.atan(s)) + 180) % 180;
        if (ang < 22.5 || ang >= 157.5) return '-';
        if (ang < 67.5) return '/';
        if (ang < 112.5) return '|';
        return '\\';
      };
      const cols = [];
      for (let x = -range; x <= range + 1e-9; x += step) cols.push(Math.round(x * 1000) / 1000);
      const rows = [];
      for (let y = range; y >= -range - 1e-9; y -= step) rows.push(Math.round(y * 1000) / 1000);
      const header = '      ' + cols.map((x) => String(x).padStart(4)).join('');
      const out = [
        'Direction field for dy/dx = ' + nf(a) + 'x' + (b >= 0 ? ' + ' : ' - ') + nf(Math.abs(b)) + 'y' + (c === 0 ? '' : (c > 0 ? ' + ' + nf(Math.abs(c)) : ' - ' + nf(Math.abs(c)))),
        'Grid x and y from ' + nf(-range) + ' to ' + nf(range) + ' with step ' + nf(step),
        '',
        header
      ];
      rows.forEach((y) => {
        const cells = cols.map((x) => glyph(slopeAt(x, y)).padStart(4));
        out.push('y=' + String(y).padStart(3) + ' ' + cells.join(''));
      });
      out.push('', 'Legend:  -  flat slope,  /  rising,  |  steep or vertical,  \\  falling');
      if (Math.abs(b) > 1e-12) {
        const nullSlope = -a / b, nullIntercept = -c / b;
        out.push('Zero slope along the nullcline y = ' + nf(nullSlope, 4) + 'x' + (nullIntercept === 0 ? '' : (nullIntercept > 0 ? ' + ' + nf(nullIntercept, 4) : ' - ' + nf(Math.abs(nullIntercept), 4))));
        out.push('On that line the field is flat; moving one unit in y changes the slope by b = ' + nf(b, 4) + ', and one unit in x changes it by a = ' + nf(a, 4) + '.');
      } else {
        out.push('With b = 0 the slope depends only on x, so each column repeats the same direction.');
      }
      out.push('Sample slopes: at (0,0) ' + nf(slopeAt(0, 0), 4) + ', at (1,1) ' + nf(slopeAt(1, 1), 4) + ', at (-1,1) ' + nf(slopeAt(-1, 1), 4));
      return out.join('\n');
    } });

  add({ id: 'b17-distance-between-two-points-calculator', group: G, cat: 'math', name: 'Distance Between Two Points Calculator',
    desc: 'Euclidean distance in two or three dimensions, with midpoint and Manhattan distance.',
    fields: [
      { k: 'x1', l: 'x1', t: 'number', v: 0 },
      { k: 'y1', l: 'y1', t: 'number', v: 0 },
      { k: 'z1', l: 'z1 (0 for 2D)', t: 'number', v: 0 },
      { k: 'x2', l: 'x2', t: 'number', v: 3 },
      { k: 'y2', l: 'y2', t: 'number', v: 4 },
      { k: 'z2', l: 'z2 (0 for 2D)', t: 'number', v: 12 }
    ],
    run: (v) => {
      const P = ['x1', 'y1', 'z1', 'x2', 'y2', 'z2'].map((k) => Number(v[k]));
      if (!P.every((x) => isFinite(x))) return 'Enter numeric coordinates for both points.';
      const dx = P[3] - P[0], dy = P[4] - P[1], dz = P[5] - P[2];
      const d3 = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const d2 = Math.sqrt(dx * dx + dy * dy);
      const flat = P[2] === 0 && P[5] === 0;
      return [
        'Point 1: (' + nf(P[0]) + ', ' + nf(P[1]) + (flat ? '' : ', ' + nf(P[2])) + ')',
        'Point 2: (' + nf(P[3]) + ', ' + nf(P[4]) + (flat ? '' : ', ' + nf(P[5])) + ')',
        'Differences: dx = ' + nf(dx) + ', dy = ' + nf(dy) + ', dz = ' + nf(dz),
        'Distance (3D formula) = ' + nf(d3, 8),
        flat ? 'Distance in the plane (2D) = ' + nf(d2, 8) : 'Distance ignoring z (2D) = ' + nf(d2, 8),
        'Manhattan distance = ' + nf(Math.abs(dx) + Math.abs(dy) + Math.abs(dz), 8),
        'Midpoint: (' + nf((P[0] + P[3]) / 2, 6) + ', ' + nf((P[1] + P[4]) / 2, 6) + (flat ? '' : ', ' + nf((P[2] + P[5]) / 2, 6)) + ')',
        'Squared distance = ' + nf(dx * dx + dy * dy + dz * dz, 8),
        'Unit vector from point 1 to point 2: (' + nf(dx / d3, 4) + ', ' + nf(dy / d3, 4) + ', ' + nf(dz / d3, 4) + ')'
      ].join('\n');
    } });

  add({ id: 'b17-distance-speed-time-triangle-calculator', group: G, cat: 'math', name: 'Distance Speed Time Triangle Calculator',
    desc: 'Solves for distance, speed or time from the other two, with the units spelled out.',
    fields: [
      { k: 'solve', l: 'Solve for', t: 'select', v: 'time', opts: [{ v: 'distance', l: 'Distance' }, { v: 'speed', l: 'Speed' }, { v: 'time', l: 'Time' }] },
      { k: 'distance', l: 'Distance (km)', t: 'number', v: 120 },
      { k: 'speed', l: 'Speed (km/h)', t: 'number', v: 60 },
      { k: 'time', l: 'Time (hours)', t: 'number', v: 2 }
    ],
    run: (v) => {
      const D = Number(v.distance), S = Number(v.speed), T = Number(v.time);
      const out = [];
      if (v.solve === 'time') {
        if (!(S > 0)) return 'Speed must be greater than zero to find the time.';
        const t = D / S;
        out.push('Time = distance / speed = ' + nf(D, 6) + ' / ' + nf(S, 6) + ' = ' + nf(t, 6) + ' hours');
        out.push('In minutes: ' + nf(t * 60, 4) + ' min');
        out.push('As hh:mm: ' + Math.floor(t) + 'h ' + nf(Math.round((t - Math.floor(t)) * 60), 0) + 'm');
      } else if (v.solve === 'speed') {
        if (!(T > 0)) return 'Time must be greater than zero to find the speed.';
        const s = D / T;
        out.push('Speed = distance / time = ' + nf(D, 6) + ' / ' + nf(T, 6) + ' = ' + nf(s, 6) + ' km/h');
        out.push('In m/s: ' + nf(s / 3.6, 6));
      } else {
        const d = S * T;
        out.push('Distance = speed x time = ' + nf(S, 6) + ' x ' + nf(T, 6) + ' = ' + nf(d, 6) + ' km');
        out.push('In meters: ' + nf(d * 1000, 2));
      }
      out.push('');
      out.push('Triangle: cover the unknown, D on top, S and T below.');
      out.push('  Distance = Speed x Time');
      out.push('  Speed = Distance / Time');
      out.push('  Time = Distance / Speed');
      out.push('Cross check with the numbers entered: D = ' + nf(D, 4) + ' km, S = ' + nf(S, 4) + ' km/h, T = ' + nf(T, 4) + ' h (S x T = ' + nf(S * T, 4) + ')');
      return out.join('\n');
    } });

  add({ id: 'b17-egyptian-fraction-calculator', group: G, cat: 'math', name: 'Egyptian Fraction Calculator',
    desc: 'Rewrites a fraction as a sum of distinct unit fractions with the greedy algorithm.',
    fields: [
      { k: 'n', l: 'Numerator', t: 'number', v: 5 },
      { k: 'd', l: 'Denominator', t: 'number', v: 6 }
    ],
    run: (v) => {
      let N = Math.round(Number(v.n)), D = Math.round(Number(v.d));
      if (!isFinite(N) || !isFinite(D) || D === 0) return 'Enter whole numbers with a non-zero denominator.';
      if (N === 0) return '0 is already an empty sum of unit fractions.';
      if (N < 0 || D < 0) return 'The greedy algorithm here works on positive fractions only.';
      if (N >= D) return 'This fraction is ' + nf(N / D, 6) + ', an improper fraction. Take out the whole part ' + Math.floor(N / D) + ' first, leaving ' + (N % D) + '/' + D + '.';
      const gcdB = (x, y) => { while (y) { const t = x % y; x = y; y = t; } return x; };
      let n = BigInt(N), d = BigInt(D);
      const terms = [];
      let guard = 0;
      while (n > 0n && guard < 40) {
        guard += 1;
        const k = (d + n - 1n) / n;
        terms.push(k);
        n = n * k - d;
        d = d * k;
        if (n === 0n) break;
        const g = gcdB(n, d);
        n = n / g; d = d / g;
      }
      const out = [
        'Fraction: ' + N + '/' + D + ' = ' + nf(N / D, 8),
        'Unit fractions found: ' + terms.length,
        'Egyptian fraction: ' + terms.map((k) => '1/' + k.toString()).join(' + ')
      ];
      out.push('', 'Step by step:');
      let rn = BigInt(N), rd = BigInt(D);
      for (const k of terms) {
        out.push('  ' + rn.toString() + '/' + rd.toString() + ' -> largest unit fraction not exceeding it is 1/' + k.toString());
        rn = rn * k - rd;
        rd = rd * k;
        if (rn === 0n) { out.push('  remainder 0, finished'); break; }
        const g = gcdB(rn, rd);
        rn = rn / g; rd = rd / g;
        out.push('  remainder ' + rn.toString() + '/' + rd.toString());
      }
      out.push('', 'All denominators are distinct, as the greedy method guarantees.');
      out.push('Decimal check of the sum: ' + nf(terms.reduce((s, k) => s + 1 / Number(k), 0), 8));
      return out.join('\n');
    } });

  add({ id: 'b17-eigenvalue-eigenvector-calculator', group: G, cat: 'math', name: 'Eigenvalue Eigenvector Calculator',
    desc: 'Eigenvalues and matching eigenvectors for a 2x2 or 3x3 matrix, with trace and determinant checks.',
    fields: [{ k: 'm', l: 'Matrix, one row per line, values separated by commas', t: 'textarea', v: '2, 1\n1, 2' }],
    run: (v) => {
      const rows = lines(v.m).map((r) => r.split(/[,;\s]+/).filter((t) => t.length).map(Number));
      const n = rows.length;
      if (n < 2 || n > 3) return 'Enter a 2x2 or 3x3 matrix.';
      if (rows.some((r) => r.length !== n)) return 'The matrix must have ' + n + ' values in every row.';
      if (rows.some((r) => r.some((x) => !isFinite(x)))) return 'All matrix entries must be numbers.';
      const A = rows;
      const trace = A.reduce((s, r, i) => s + r[i], 0);
      let det;
      if (n === 2) det = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      else {
        det = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1])
          - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0])
          + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
      }
      let eig;
      if (n === 2) {
        const disc = trace * trace - 4 * det;
        if (disc >= 0) {
          const s = Math.sqrt(disc);
          eig = [{ re: (trace + s) / 2, im: 0 }, { re: (trace - s) / 2, im: 0 }];
        } else {
          const s = Math.sqrt(-disc);
          eig = [{ re: trace / 2, im: s / 2 }, { re: trace / 2, im: -s / 2 }];
        }
      } else {
        const t2 = (A[0][0] * A[1][1] - A[0][1] * A[1][0]) + (A[0][0] * A[2][2] - A[0][2] * A[2][0]) + (A[1][1] * A[2][2] - A[1][2] * A[2][1]);
        eig = sortRoots(solvePoly3(1, -trace, t2, -det));
      }
      const sub = (lam) => A.map((r, i) => r.map((x, j) => (i === j ? x - lam : x)));
      const cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const eigVec = (lam) => {
        const M = sub(lam);
        if (n === 2) {
          const cands = [[A[0][1], lam - A[0][0]], [lam - A[1][1], A[1][0]], [1, 0], [0, 1]];
          for (const cand of cands) {
            const norm = Math.hypot(cand[0], cand[1]);
            if (norm > 1e-9) return [cand[0] / norm, cand[1] / norm];
          }
          return [0, 0];
        }
        const c1 = cross([M[0][0], M[0][1], M[0][2]], [M[1][0], M[1][1], M[1][2]]);
        const c2 = cross([M[0][0], M[0][1], M[0][2]], [M[2][0], M[2][1], M[2][2]]);
        const c3 = cross([M[1][0], M[1][1], M[1][2]], [M[2][0], M[2][1], M[2][2]]);
        const best = [c1, c2, c3].sort((p, q) => Math.hypot(q[0], q[1], q[2]) - Math.hypot(p[0], p[1], p[2]))[0];
        const norm = Math.hypot(best[0], best[1], best[2]);
        return norm < 1e-9 ? [1, 0, 0] : best.map((x) => x / norm);
      };
      const out = ['Matrix ' + n + 'x' + n + ':'];
      A.forEach((r) => out.push('  [' + r.map((x) => nf(x, 4)).join(', ') + ']'));
      out.push('', 'Trace = ' + nf(trace, 6) + ', determinant = ' + nf(det, 6));
      out.push('Characteristic polynomial: lambda^' + n + ' ' + (trace >= 0 ? '- ' : '+ ') + nf(Math.abs(trace), 4) + ' lambda^' + (n - 1) + ' ... = 0');
      out.push('', 'Eigenvalues:');
      eig.forEach((l, i) => out.push('  lambda' + (i + 1) + ' = ' + fmtRoot(l)));
      const realEig = eig.filter((l) => Math.abs(l.im) < 1e-9);
      if (realEig.length) {
        out.push('', 'Eigenvectors (unit length):');
        realEig.forEach((l) => {
          const vec = eigVec(l.re);
          out.push('  for lambda = ' + nf(l.re, 6) + ': (' + vec.map((x) => nf(x, 6)).join(', ') + ')');
          const ratio = vec.map((x) => nf(x / (vec.find((y) => Math.abs(y) > 1e-9) || 1), 4));
          out.push('    same direction as (' + ratio.join(', ') + ')');
        });
      } else {
        out.push('', 'Both eigenvalues are complex, so there are no real eigenvectors; the matrix is a rotation-scaling.');
      }
      out.push('', 'Check: sum of eigenvalues = ' + nf(eig.reduce((s, l) => s + l.re, 0), 6) + ' (trace)');
      out.push('Check: product of eigenvalues = ' + nf(eig.reduce((p, l) => p * l.re, 1), 6) + ' (determinant)');
      return out.join('\n');
    } });

  add({ id: 'b17-eisenhower-matrix', group: G, cat: 'math', name: 'Eisenhower Matrix',
    desc: 'Sorts tasks into do, schedule, delegate and delete quadrants from urgency and importance scores.',
    fields: [
      { k: 'tasks', l: 'One task per line: name | urgency 1-10 | importance 1-10', t: 'textarea', v: 'Reply to client email | 8 | 9\nPlan Q1 budget | 5 | 9\nFix printer | 7 | 2\nRead industry report | 2 | 6' },
      { k: 'cut', l: 'Threshold for "high" (1-10)', t: 'number', v: 6 }
    ],
    run: (v) => {
      const cut = Number(v.cut) || 6;
      const rows = lines(v.tasks);
      if (!rows.length) return 'Add at least one task line.';
      const quad = { do: [], plan: [], delegate: [], drop: [] };
      const bad = [];
      rows.forEach((line) => {
        const parts = line.split(/[|,;]/).map((t) => t.trim());
        if (parts.length < 3) { bad.push(line); return; }
        const name = parts[0];
        const urg = Number(parts[1]), imp = Number(parts[2]);
        if (!isFinite(urg) || !isFinite(imp)) { bad.push(line); return; }
        const key = urg >= cut ? (imp >= cut ? 'do' : 'delegate') : (imp >= cut ? 'plan' : 'drop');
        quad[key].push({ name, urg, imp, score: urg * imp });
      });
      const render = (key, title, action) => {
        const list = quad[key].slice().sort((a, b) => b.score - a.score);
        const out = ['', title + ' (' + list.length + '): ' + action];
        if (!list.length) out.push('  nothing here');
        list.forEach((t) => out.push('  - ' + escHtml(t.name) + '  [urgency ' + nf(t.urg) + ', importance ' + nf(t.imp) + ', score ' + nf(t.score) + ']'));
        return out;
      };
      let res = ['Eisenhower matrix with a high threshold of ' + nf(cut) + ' out of 10', 'Tasks read: ' + rows.length];
      res = res.concat(render('do', 'Quadrant 1: urgent and important', 'do these now'));
      res = res.concat(render('plan', 'Quadrant 2: important but not urgent', 'schedule a block in the calendar'));
      res = res.concat(render('delegate', 'Quadrant 3: urgent but not important', 'delegate or shrink'));
      res = res.concat(render('drop', 'Quadrant 4: neither urgent nor important', 'drop or batch for later'));
      if (bad.length) res.push('', 'Lines skipped (need name | urgency | importance):', ...bad.map((b) => '  ' + escHtml(b)));
      const all = quad.do.concat(quad.plan, quad.delegate, quad.drop);
      const load = all.reduce((s, t) => s + t.score, 0);
      res.push('', 'Load: ' + all.length + ' tasks, combined urgency x importance score ' + nf(load, 0));
      res.push('Share of load sitting in quadrant 1: ' + pc(load ? quad.do.reduce((s, t) => s + t.score, 0) / load : 0, 2));
      return res.join('\n');
    } });

  add({ id: 'b17-epoxy-resin-calculator', group: G, cat: 'math', name: 'Epoxy Resin Calculator',
    desc: 'Resin and hardener quantities by volume and weight from a pour area, thickness and mix ratio.',
    fields: [
      { k: 'l', l: 'Length (cm)', t: 'number', v: 30 },
      { k: 'w', l: 'Width (cm)', t: 'number', v: 20 },
      { k: 't', l: 'Pour thickness (mm)', t: 'number', v: 5 },
      { k: 'ra', l: 'Resin parts', t: 'number', v: 2 },
      { k: 'rb', l: 'Hardener parts', t: 'number', v: 1 },
      { k: 'waste', l: 'Waste allowance (%)', t: 'number', v: 10 },
      { k: 'density', l: 'Mixed density (g per ml)', t: 'number', v: 1.1 }
    ],
    run: (v) => {
      const L = Number(v.l), W = Number(v.w), T = Number(v.t), ra = Number(v.ra), rb = Number(v.rb), waste = Number(v.waste), dens = Number(v.density);
      if (!(L > 0) || !(W > 0) || !(T > 0)) return 'Length, width and thickness must all be greater than zero.';
      if (!(ra > 0) || !(rb > 0)) return 'Both mix ratio parts must be greater than zero.';
      const vol = L * W * (T / 10);
      const withWaste = vol * (1 + (isFinite(waste) ? waste : 0) / 100);
      const totalParts = ra + rb;
      const resin = (withWaste * ra) / totalParts;
      const hardener = (withWaste * rb) / totalParts;
      const g = (ml) => nf(ml * (isFinite(dens) && dens > 0 ? dens : 1), 1) + ' g';
      return [
        'Pour area ' + nf(L) + ' cm x ' + nf(W) + ' cm at ' + nf(T) + ' mm deep',
        'Volume = ' + nf(L) + ' x ' + nf(W) + ' x ' + nf(T / 10, 3) + ' = ' + nf(vol, 2) + ' ml',
        'With ' + nf(waste, 2) + '% waste allowance: ' + nf(withWaste, 2) + ' ml',
        'Mix ratio ' + nf(ra) + ':' + nf(rb) + ' gives ' + nf(totalParts, 3) + ' parts total',
        'Resin: ' + nf(resin, 2) + ' ml (' + g(resin) + ')',
        'Hardener: ' + nf(hardener, 2) + ' ml (' + g(hardener) + ')',
        'Total mixed: ' + nf(resin + hardener, 2) + ' ml (' + g(resin + hardener) + ')',
        '',
        'Convert to a pouring ratio: ' + nf(ra / rb, 4) + ' parts resin to 1 part hardener',
        'For a 1 kg kit you can pour about ' + nf(1000 / ((isFinite(dens) && dens > 0 ? dens : 1) * (1 + (isFinite(waste) ? waste : 0) / 100)), 1) + ' ml at this thickness.',
        'Depth of this mix if spread over 1000 cm2: ' + nf(withWaste / 100, 2) + ' mm',
        'Cure time and maximum pour depth come from the manufacturer; thick pours need a slow, low exotherm resin.'
      ].join('\n');
    } });

  add({ id: 'b17-equivalent-fractions-calculator', group: G, cat: 'math', name: 'Equivalent Fractions Calculator',
    desc: 'Lists equivalent fractions by scaling numerator and denominator, with the simplest form.',
    fields: [
      { k: 'n', l: 'Numerator', t: 'number', v: 3 },
      { k: 'd', l: 'Denominator', t: 'number', v: 4 },
      { k: 'count', l: 'How many equivalents to list', t: 'number', v: 5 }
    ],
    run: (v) => {
      const n = Number(v.n), d = Number(v.d), count = Math.min(20, Math.max(1, Math.round(Number(v.count)) || 5));
      if (!isFinite(n) || !isFinite(d) || d === 0) return 'Enter whole numbers with a non-zero denominator.';
      const g = gcd(n, d);
      const sn = Math.round(n / g), sd = Math.round(d / g);
      const out = ['Starting fraction: ' + n + '/' + d + ' = ' + nf(n / d, 8), 'Simplest form: ' + sn + '/' + sd, '', 'Equivalent fractions:'];
      for (let k = 1; k <= count; k++) out.push('  x' + k + ': ' + (n * k) + '/' + (d * k) + ' = ' + nf((n * k) / (d * k), 8));
      out.push('', 'All of these come from multiplying by k/k, which is the same as multiplying by 1.');
      out.push('Any k gives an equivalent fraction, so the list is infinite; the simplest form is unique.');
      out.push('Decimal value stays constant at ' + nf(n / d, 8));
      return out.join('\n');
    } });

  add({ id: 'b17-exponential-decay-calculator', group: G, cat: 'math', name: 'Exponential Decay Calculator',
    desc: 'Remaining quantity under continuous exponential decay with half life and time to a target.',
    fields: [
      { k: 'n0', l: 'Starting amount', t: 'number', v: 100 },
      { k: 'rate', l: 'Decay rate per unit time', t: 'number', v: 0.1 },
      { k: 'time', l: 'Elapsed time', t: 'number', v: 5 },
      { k: 'target', l: 'Target amount', t: 'number', v: 10 }
    ],
    run: (v) => {
      const n0 = Number(v.n0), r = Number(v.rate), t = Number(v.time);
      if (!isFinite(n0) || !isFinite(r) || !isFinite(t)) return 'Enter numeric values for the starting amount, rate and time.';
      if (!(n0 > 0)) return 'The starting amount must be greater than zero.';
      if (!(r > 0)) return 'The decay rate must be greater than zero; use the growth tool for positive growth.';
      const amount = n0 * Math.exp(-r * t);
      const half = Math.log(2) / r;
      const out = [
        'Formula: N(t) = N0 e^(-rt) with N0 = ' + nf(n0, 6) + ', r = ' + nf(r, 6) + ', t = ' + nf(t, 6),
        'Amount remaining: ' + nf(amount, 6),
        'Share remaining: ' + pc(amount / n0, 4),
        'Amount lost: ' + nf(n0 - amount, 6),
        'Half life = ln(2)/r = ' + nf(half, 6) + ' time units',
        'Time constant 1/r = ' + nf(1 / r, 6) + ' time units',
        'After ' + nf(t, 4) + ' units that is ' + nf(t / half, 4) + ' half lives'
      ];
      const target = Number(v.target);
      if (isFinite(target) && target > 0 && target < n0) {
        out.push('Time to reach ' + nf(target, 6) + ': ' + nf(Math.log(n0 / target) / r, 6) + ' time units');
      } else {
        out.push('Enter a target below the starting amount to get a time to reach it.');
      }
      out.push('Amount after one more time unit: ' + nf(amount * Math.exp(-r), 6));
      return out.join('\n');
    } });

  add({ id: 'b17-exponential-distribution-calculator', group: G, cat: 'math', name: 'Exponential Distribution Calculator',
    desc: 'Density, cumulative probability and quantiles of the exponential distribution from a rate.',
    fields: [
      { k: 'lambda', l: 'Rate lambda (events per unit time)', t: 'number', v: 0.5 },
      { k: 'x', l: 'Value x', t: 'number', v: 2 }
    ],
    run: (v) => {
      const lam = Number(v.lambda), x = Number(v.x);
      if (!(lam > 0)) return 'The rate lambda must be greater than zero.';
      if (!isFinite(x) || x < 0) return 'x must be zero or positive.';
      const pdf = lam * Math.exp(-lam * x);
      const cdf = 1 - Math.exp(-lam * x);
      const surv = Math.exp(-lam * x);
      const q = (p) => -Math.log(1 - p) / lam;
      return [
        'Exponential distribution with lambda = ' + nf(lam, 4) + ' (mean ' + nf(1 / lam, 4) + ')',
        'At x = ' + nf(x, 4) + ':',
        '  Density f(x) = lambda e^(-lambda x) = ' + nf(pdf, 8),
        '  P(X <= x) = 1 - e^(-lambda x) = ' + nf(cdf, 8),
        '  P(X > x) = ' + nf(surv, 8),
        '  Hazard rate (constant) = ' + nf(lam, 6),
        '',
        'Mean = 1/lambda = ' + nf(1 / lam, 6),
        'Variance = 1/lambda^2 = ' + nf(1 / (lam * lam), 6) + ', SD = ' + nf(1 / lam, 6),
        'Median = ln(2)/lambda = ' + nf(q(0.5), 6),
        'Quartiles: Q1 = ' + nf(q(0.25), 6) + ', Q3 = ' + nf(q(0.75), 6),
        '90th percentile = ' + nf(q(0.9), 6) + ', 99th percentile = ' + nf(q(0.99), 6),
        'Memoryless: P(X > ' + nf(x, 3) + ' + 1 | X > ' + nf(x, 3) + ') = P(X > 1) = ' + nf(Math.exp(-lam), 8)
      ].join('\n');
    } });

  add({ id: 'b17-exponential-equation-solver', group: G, cat: 'math', name: 'Exponential Equation Solver',
    desc: 'Solves a * b^(c x) = d for x using logarithms, with the domain checks and a verification.',
    fields: [
      { k: 'a', l: 'Coefficient a', t: 'number', v: 1 },
      { k: 'b', l: 'Base b', t: 'number', v: 2 },
      { k: 'c', l: 'Multiplier on x in the exponent', t: 'number', v: 1 },
      { k: 'd', l: 'Right hand side d', t: 'number', v: 8 }
    ],
    run: (v) => {
      const a = Number(v.a), b = Number(v.b), c = Number(v.c), d = Number(v.d);
      if (![a, b, c, d].every((x) => isFinite(x))) return 'Enter numeric values for a, b, c and d.';
      const head = 'Equation: ' + nf(a) + ' * ' + nf(b) + '^(' + nf(c) + 'x) = ' + nf(d);
      if (b <= 0) return head + '\nA real exponential needs a positive base, so this has no real solution.';
      if (b === 1) return head + '\nThe base is 1, so b^(cx) = 1 for every x. ' + (a === d ? 'Every x is a solution.' : 'No x can work because ' + nf(a) + ' never equals ' + nf(d) + '.');
      if (c === 0) return head + '\nThe exponent is constant (c = 0), so the left side is always ' + nf(a) + '. ' + (Math.abs(a - d) < 1e-12 ? 'Every x is a solution.' : 'No solution.');
      if (a === 0) return head + '\nWith a = 0 the left side is 0, so ' + (d === 0 ? 'every x is a solution.' : 'there is no solution.');
      const ratio = d / a;
      if (ratio <= 0) return head + '\nDividing by a gives ' + nf(b) + '^(...)= ' + nf(ratio, 8) + ', but a positive base never takes a non-positive value, so there is no real solution.';
      const x = Math.log(ratio) / (c * Math.log(b));
      return [
        head,
        'Step 1: divide both sides by a -> ' + nf(b) + '^(' + nf(c) + 'x) = ' + nf(ratio, 8),
        'Step 2: take natural logs -> ' + nf(c) + 'x * ln(' + nf(b) + ') = ln(' + nf(ratio, 8) + ')',
        'Step 3: ln(' + nf(ratio) + ') = ' + nf(Math.log(ratio), 8) + ', ln(' + nf(b) + ') = ' + nf(Math.log(b), 8),
        'x = ' + nf(Math.log(ratio), 8) + ' / (' + nf(c, 6) + ' x ' + nf(Math.log(b), 8) + ') = ' + nf(x, 10),
        'Check: ' + nf(a) + ' * ' + nf(b) + '^(' + nf(c) + ' x ' + nf(x, 6) + ') = ' + nf(a * Math.pow(b, c * x), 8),
        'Using log base ' + nf(b) + ' instead: x = log' + nf(b) + '(' + nf(ratio, 6) + ')/' + nf(c, 6) + ' = ' + nf(Math.log(ratio) / Math.log(b) / c, 10),
        'Doubling style check: if b were 2, x would be log2(' + nf(ratio, 6) + ') / ' + nf(c, 6) + ' = ' + nf(Math.log2(ratio) / c, 10)
      ].join('\n');
    } });

  add({ id: 'b17-exponential-growth-calculator', group: G, cat: 'math', name: 'Exponential Growth Calculator',
    desc: 'Continuous exponential growth with doubling time, growth rate per period and a projection table.',
    fields: [
      { k: 'p0', l: 'Starting value', t: 'number', v: 1000 },
      { k: 'rate', l: 'Growth rate per unit time (decimal)', t: 'number', v: 0.05 },
      { k: 'time', l: 'Time elapsed', t: 'number', v: 10 }
    ],
    run: (v) => {
      const p0 = Number(v.p0), r = Number(v.rate), t = Number(v.time);
      if (!isFinite(p0) || !isFinite(r) || !isFinite(t)) return 'Enter numeric values for the starting value, rate and time.';
      if (!(p0 > 0)) return 'The starting value must be greater than zero.';
      const final = p0 * Math.exp(r * t);
      const out = [
        'Formula: P(t) = P0 e^(rt) with P0 = ' + nf(p0, 6) + ', r = ' + nf(r, 6) + ', t = ' + nf(t, 6),
        'Final value: ' + nf(final, 6),
        'Absolute increase: ' + nf(final - p0, 6),
        'Growth factor over the whole period: ' + nf(final / p0, 6),
        'Equivalent simple percent change: ' + pc(final / p0 - 1, 4)
      ];
      if (r > 0) {
        out.push('Doubling time = ln(2)/r = ' + nf(Math.log(2) / r, 6) + ' time units');
        out.push('Tripling time = ln(3)/r = ' + nf(Math.log(3) / r, 6) + ' time units');
        out.push('Time to grow tenfold = ln(10)/r = ' + nf(Math.log(10) / r, 6) + ' time units');
      } else if (r < 0) {
        out.push('The rate is negative, so this is decay; half life = ' + nf(Math.log(2) / -r, 6) + ' time units');
      } else {
        out.push('With a zero rate the value never changes.');
      }
      out.push('Growth rate per 1% of time: ' + nf((Math.exp(r / 100) - 1) * 100, 6) + '%');
      out.push('', 'Projection:');
      for (let i = 0; i <= 4; i++) {
        const tt = (t * i) / 4;
        out.push('  t = ' + nf(tt, 3) + ': ' + nf(p0 * Math.exp(r * tt), 4));
      }
      return out.join('\n');
    } });

  add({ id: 'b17-exponential-integral-calculator', group: G, cat: 'math', name: 'Exponential Integral Calculator',
    desc: 'Exponential integral Ei(x) and E1(x) by series and asymptotic expansion, plus the logarithmic integral.',
    fields: [{ k: 'x', l: 'Value x', t: 'number', v: 1 }],
    run: (v) => {
      const x = Number(v.x);
      if (!isFinite(x)) return 'Enter a finite number.';
      if (x === 0) return 'Ei(0) is negative infinity: the integral diverges at zero.';
      const GAMMA = 0.5772156649015329;
      const eiSeries = (val) => {
        let term = 1, sum = 0;
        for (let n = 1; n <= 400; n++) {
          term *= val / n;
          const add2 = term / n;
          sum += add2;
          if (Math.abs(add2) < 1e-16 * Math.max(1, Math.abs(sum))) break;
        }
        return GAMMA + Math.log(Math.abs(val)) + sum;
      };
      const eiAsym = (val) => {
        let s = 1, term = 1, best = 1;
        for (let k = 1; k < 60; k++) {
          term *= k / val;
          if (Math.abs(term) > Math.abs(best)) break;
          best = term;
          s += term;
        }
        return (Math.exp(val) / val) * s;
      };
      const e1Asym = (val) => {
        let s = 1, term = 1, best = 1;
        for (let k = 1; k < 60; k++) {
          term *= -k / val;
          if (Math.abs(term) > Math.abs(best)) break;
          best = term;
          s += term;
        }
        return (Math.exp(-val) / val) * s;
      };
      const ei = (val) => {
        if (val > 40) return eiAsym(val);
        if (val < -40) return -e1Asym(-val);
        return eiSeries(val);
      };
      const E1 = (val) => (val > 0 ? -ei(-val) : NaN);
      const value = ei(x);
      const out = [
        'Ei(' + nf(x, 6) + ') = ' + nf(value, 10),
        'Method: ' + (x > 40 ? 'asymptotic expansion' : x < -40 ? 'asymptotic expansion of E1' : 'power series with the Euler-Mascheroni constant'),
        'Series used: Ei(x) = gamma + ln|x| + sum x^n/(n n!), gamma = ' + nf(GAMMA, 10)
      ];
      if (x > 0) {
        out.push('E1(' + nf(x, 6) + ') = -Ei(-' + nf(x, 6) + ') = ' + nf(E1(x), 10));
        out.push('Check: Ei(x) = -E1(-x) for negative arguments and E1(x) = -Ei(-x) for positive x.');
      } else {
        out.push('E1 of a negative argument is complex, so only Ei is reported here.');
      }
      if (x > 0) out.push('Leading behaviour e^x/x = ' + nf(Math.exp(x) / x, 8) + ' (the ratio to Ei is ' + nf(value / (Math.exp(x) / x), 4) + ')');
      if (x > 1) out.push('Logarithmic integral li(' + nf(x, 4) + ') = Ei(ln x) = ' + nf(ei(Math.log(x)), 10));
      else out.push('li(x) needs x above 1 because it is Ei(ln x).');
      out.push('Derivative dEi/dx = e^x/x = ' + nf(Math.exp(x) / x, 8));
      return out.join('\n');
    } });

  add({ id: 'b17-exponents-calculator', group: G, cat: 'math', name: 'Exponents Calculator',
    desc: 'Raises a base to any real power and shows the reciprocal, root form and logarithm.',
    fields: [
      { k: 'base', l: 'Base', t: 'number', v: 2 },
      { k: 'exp', l: 'Exponent', t: 'number', v: 10 }
    ],
    run: (v) => {
      const b = Number(v.base), e = Number(v.exp);
      if (!isFinite(b) || !isFinite(e)) return 'Enter numeric values for the base and exponent.';
      const val = Math.pow(b, e);
      const out = [
        'Base ' + nf(b, 8) + ' to the power ' + nf(e, 8),
        'Result: ' + nf(val, 10)
      ];
      if (b < 0 && !Number.isInteger(e)) out.push('Note: a negative base with a fractional exponent has no real value; the result shown is NaN.');
      if (b !== 0) {
        out.push('Reciprocal b^(-e) = ' + nf(Math.pow(b, -e), 10));
        if (e !== 0) out.push('e-th root of the base: ' + nf(Math.pow(Math.abs(b), 1 / e), 10) + (b < 0 && Math.abs(1 / e % 2) === 1 ? ' (odd root of a negative base is negative)' : ''));
        if (b > 0) out.push('log base ' + nf(b, 6) + ' of the result = ' + nf(Math.log(val) / Math.log(b), 8));
        out.push('Same result through exp: e^(e ln b) = ' + nf(Math.exp(e * Math.log(Math.abs(b))), 10));
      }
      out.push('');
      out.push('Laws of exponents with this base:');
      out.push('  b^m x b^n = b^(m+n): ' + nf(b, 4) + '^2 x ' + nf(b, 4) + '^3 = ' + nf(Math.pow(b, 2) * Math.pow(b, 3), 8) + ' = ' + nf(b, 4) + '^5 = ' + nf(Math.pow(b, 5), 8));
      out.push('  b^m / b^n = b^(m-n): ' + nf(b, 4) + '^5 / ' + nf(b, 4) + '^2 = ' + nf(Math.pow(b, 3), 8));
      out.push('  (b^m)^n = b^(mn): (' + nf(b, 4) + '^2)^3 = ' + nf(Math.pow(Math.pow(b, 2), 3), 8));
      out.push('  b^0 = 1 and b^(-1) = ' + nf(b === 0 ? NaN : 1 / b, 8));
      return out.join('\n');
    } });

  add({ id: 'b17-exposure-triangle-calculator', group: G, cat: 'math', name: 'Exposure Triangle Calculator',
    desc: 'Exposure value from aperture, shutter and ISO, with equivalent exposure pairs at the same light level.',
    fields: [
      { k: 'n', l: 'Aperture f-number', t: 'number', v: 2.8 },
      { k: 't', l: 'Shutter speed (seconds)', t: 'number', v: 0.008 },
      { k: 'iso', l: 'ISO', t: 'number', v: 100 }
    ],
    run: (v) => {
      const N = Number(v.n), t = Number(v.t), iso = Number(v.iso);
      if (!(N > 0) || !(t > 0) || !(iso > 0)) return 'Aperture, shutter speed and ISO must all be greater than zero.';
      const evSet = Math.log2((N * N) / t);
      const ev100 = evSet - Math.log2(iso / 100);
      const stopsFrom = (x) => nf(x, 3) + ' stops';
      const out = [
        'Settings: f/' + nf(N, 3) + ', ' + nf(t, 6) + ' s (about 1/' + nf(1 / t, 0) + ' s), ISO ' + nf(iso, 0),
        'Exposure value of the settings (Av + Tv) = log2(N^2/t) = ' + nf(evSet, 4),
        'Scene exposure value at ISO 100 (EV100) = ' + nf(ev100, 4),
        'Light level hint: ' + (ev100 > 14 ? 'bright sun' : ev100 > 12 ? 'hazy sun or open shade' : ev100 > 10 ? 'bright overcast' : ev100 > 7 ? 'indoor daylight near a window' : 'dim interior or night'),
        '',
        'Equivalent exposures at the same EV100:'
      ];
      [1.4, 2, 2.8, 4, 5.6, 8, 11, 16].forEach((ap) => {
        const tt = (ap * ap * (iso / 100)) / Math.pow(2, ev100);
        out.push('  f/' + ap + ' -> ' + nf(tt, 6) + ' s (about 1/' + nf(1 / tt, 0) + ')');
      });
      out.push('', 'Stops relative to the entered settings:');
      out.push('  One stop down in light = double the ISO or halve the aperture area (f-number / 1.414) or double the shutter time.');
      out.push('  Aperture f/' + nf(N, 3) + ' is ' + stopsFrom(2 * Math.log2(N / 1.0)) + ' from f/1.0.');
      out.push('  Shutter ' + nf(t, 6) + ' s is ' + stopsFrom(Math.log2(1 / t)) + ' from 1 s.');
      out.push('  ISO ' + nf(iso, 0) + ' is ' + stopsFrom(Math.log2(iso / 100)) + ' from ISO 100.');
      out.push('  Adjusting ISO by 1 stop needs the opposite 1 stop change in shutter or aperture to hold the exposure.');
      out.push('Rule of thumb: for handheld shots keep the shutter at or faster than 1/' + nf(Math.max(1, Math.round(1 / t)), 0) + ' s.');
      return out.join('\n');
    } });

  add({ id: 'b17-fibonacci-extension-calculator', group: G, cat: 'math', name: 'Fibonacci Extension Calculator',
    desc: 'Projection targets beyond a third swing point using Fibonacci extension ratios.',
    fields: [
      { k: 'a', l: 'Swing start A', t: 'number', v: 100 },
      { k: 'b', l: 'Swing end B', t: 'number', v: 110 },
      { k: 'c', l: 'Retracement point C', t: 'number', v: 105 }
    ],
    run: (v) => {
      const A = Number(v.a), B = Number(v.b), C = Number(v.c);
      if (![A, B, C].every((x) => isFinite(x))) return 'Enter numeric prices for A, B and C.';
      if (A === B) return 'A and B must differ so the impulse leg has a length.';
      const leg = B - A;
      const up = leg > 0;
      const ratios = [0.618, 1, 1.272, 1.414, 1.618, 2, 2.618];
      const retr = (B - C) / leg;
      const out = [
        'Leg A -> B: ' + nf(A) + ' to ' + nf(B) + ' (' + (up ? 'up' : 'down') + ' move of ' + nf(Math.abs(leg), 6) + ')',
        'Point C: ' + nf(C),
        'Retracement depth at C: ' + pc(Math.abs(retr), 4) + ' of the leg',
        '',
        'Extensions projected from C:'
      ];
      ratios.forEach((r) => {
        const price = C + leg * r;
        out.push('  ' + nf(r * 100, 1) + '% extension: ' + nf(price, 6) + (r === 1 ? '  (AB = CD measured move)' : ''));
      });
      out.push('', 'Retracement targets between A and B:');
      [0.236, 0.382, 0.5, 0.618, 0.786].forEach((r) => out.push('  ' + nf(r * 100, 1) + '%: ' + nf(B - leg * r, 6)));
      out.push('', 'Invalidation: a close beyond ' + nf(A, 6) + ' breaks the structure the extensions rely on.');
      out.push('Extensions assume the direction of the A to B leg continues after the C pullback.');
      return out.join('\n');
    } });

  add({ id: 'b17-fibonacci-number-checker', group: G, cat: 'math', name: 'Fibonacci Number Checker',
    desc: 'Tests whether a number is a Fibonacci number and returns its index and neighbours.',
    fields: [{ k: 'x', l: 'Number to test', t: 'number', v: 144 }],
    run: (v) => {
      const x = Number(v.x);
      if (!isFinite(x)) return 'Enter a numeric value.';
      if (x < 0) return 'Fibonacci numbers in the standard sequence are non-negative, so ' + nf(x) + ' is not one of them.';
      const fibs = [0, 1];
      while (fibs[fibs.length - 1] < x * 1.000001 && fibs.length < 200) fibs.push(fibs[fibs.length - 1] + fibs[fibs.length - 2]);
      const idx = fibs.indexOf(Math.round(x));
      const isFib = idx >= 0 && Math.abs(x - Math.round(x)) < 1e-9;
      const out = ['Number: ' + nf(x, 8)];
      if (isFib) {
        out.push('Fibonacci number: yes');
        out.push('Index: F(' + idx + ') = ' + nf(fibs[idx], 0) + ' (with F(0) = 0, F(1) = 1)');
        out.push('Previous: F(' + (idx - 1) + ') = ' + nf(fibs[idx - 1] !== undefined ? fibs[idx - 1] : 0, 0));
        out.push('Next: F(' + (idx + 1) + ') = ' + nf(fibs[idx + 1], 0));
      } else {
        out.push('Fibonacci number: no');
        const lower = fibs.filter((f) => f < x).pop();
        const upper = fibs.filter((f) => f > x)[0];
        out.push('Nearest below: ' + nf(lower, 0) + ', nearest above: ' + nf(upper, 0));
      }
      const golden = (1 + Math.sqrt(5)) / 2;
      out.push('Binet estimate of the index: ' + nf(Math.log(x * Math.sqrt(5)) / Math.log(golden), 4));
      out.push('Golden ratio phi = ' + nf(golden, 10));
      out.push('Ratio of consecutive Fibonacci numbers near this size: ' + nf(fibs[fibs.length - 1] / fibs[fibs.length - 2], 8));
      out.push('Identity check (5x^2 + 4 or 5x^2 - 4 must be a perfect square): ' + (isFib ? 'holds for ' + nf(x, 0) : 'does not hold'));
      return out.join('\n');
    } });

  add({ id: 'b17-fibonacci-retracement-calculator', group: G, cat: 'math', name: 'Fibonacci Retracement Calculator',
    desc: 'Retracement levels between a swing low and swing high for either trend direction.',
    fields: [
      { k: 'low', l: 'Swing low', t: 'number', v: 100 },
      { k: 'high', l: 'Swing high', t: 'number', v: 200 },
      { k: 'trend', l: 'Trend being retraced', t: 'select', v: 'up', opts: [{ v: 'up', l: 'Uptrend (from low to high)' }, { v: 'down', l: 'Downtrend (from high to low)' }] }
    ],
    run: (v) => {
      const lo = Number(v.low), hi = Number(v.high);
      if (!isFinite(lo) || !isFinite(hi)) return 'Enter numeric swing values.';
      if (lo === hi) return 'The swing low and high must differ.';
      const low = Math.min(lo, hi), high = Math.max(lo, hi);
      const range = high - low;
      const levels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
      const up = v.trend !== 'down';
      const out = [
        'Swing range: ' + nf(low, 6) + ' to ' + nf(high, 6) + ' (span ' + nf(range, 6) + ')',
        'Trend retraced: ' + (up ? 'up, so levels are measured down from the high' : 'down, so levels are measured up from the low'),
        '',
        'Levels:'
      ];
      levels.forEach((r) => {
        const price = up ? high - range * r : low + range * r;
        out.push('  ' + nf(r * 100, 1) + '%: ' + nf(price, 6) + (r === 0.618 ? '  (golden ratio)' : r === 0.5 ? '  (halfway)' : ''));
      });
      out.push('', 'Extension beyond the swing:');
      [1.272, 1.618, 2].forEach((r) => {
        const price = up ? high + range * (r - 1) : low - range * (r - 1);
        out.push('  ' + nf(r * 100, 1) + '%: ' + nf(price, 6));
      });
      out.push('', 'Confluence zone between the 38.2% and 61.8% levels: ' + nf(up ? high - range * 0.382 : low + range * 0.382, 6) + ' to ' + nf(up ? high - range * 0.618 : low + range * 0.618, 6));
      out.push('A retracement deeper than 78.6% weakens the case for the original trend continuing.');
      return out.join('\n');
    } });

  add({ id: 'b17-first-n-prime-numbers', group: G, cat: 'math', name: 'First N Prime Numbers',
    desc: 'Generates the first n primes by trial division, with the sum and density check.',
    fields: [{ k: 'n', l: 'How many primes', t: 'number', v: 10 }],
    run: (v) => {
      const n = Math.round(Number(v.n));
      if (!isFinite(n) || n < 1) return 'Enter a whole number of at least 1.';
      if (n > 1000) return 'Keep the count at 1000 or fewer so the output stays useful.';
      const isPrime = (x) => {
        if (x < 2) return false;
        if (x % 2 === 0) return x === 2;
        for (let i = 3; i * i <= x; i += 2) if (x % i === 0) return false;
        return true;
      };
      const primes = [];
      let k = 2;
      while (primes.length < n) {
        if (isPrime(k)) primes.push(k);
        k += 1;
      }
      const sum = primes.reduce((s, p) => s + p, 0);
      const last = primes[primes.length - 1];
      const out = ['First ' + n + ' prime number(s):'];
      if (n <= 100) {
        for (let i = 0; i < primes.length; i += 10) out.push('  ' + primes.slice(i, i + 10).join(', '));
      } else {
        out.push('  ' + primes.slice(0, 40).join(', '));
        out.push('  ... ' + primes.slice(-20).join(', '));
      }
      out.push('', 'Count: ' + primes.length);
      out.push('Smallest: 2, largest: ' + nf(last, 0));
      out.push('Sum: ' + nf(sum, 0));
      out.push('Density below the largest prime: ' + nf(n / last, 6) + ' (1/ln(n) suggests ' + nf(1 / Math.log(last), 6) + ')');
      out.push('Twin prime pairs in this list: ' + primes.filter((p) => primes.indexOf(p + 2) >= 0).length);
      return out.join('\n');
    } });

  add({ id: 'b17-fisher-s-exact-test-calculator', group: G, cat: 'math', name: "Fisher's Exact Test Calculator",
    desc: 'Two tailed Fisher exact test for a 2x2 table with the odds ratio and exact hypergeometric probabilities.',
    fields: [{ k: 'table', l: 'Two rows of two counts, comma separated', t: 'textarea', v: '3, 1\n1, 3' }],
    run: (v) => {
      const rows = lines(v.table).map((r) => r.split(/[,;\s]+/).filter((t) => t.length).map(Number));
      if (rows.length !== 2 || rows[0].length !== 2 || rows[1].length !== 2) return 'Enter exactly two rows with two counts each, such as 3, 1 on the first line.';
      if (rows.some((r) => r.some((x) => !isFinite(x) || x < 0 || Math.abs(x - Math.round(x)) > 1e-9))) return 'All four counts must be non-negative whole numbers.';
      const a = rows[0][0], b = rows[0][1], c = rows[1][0], d = rows[1][1];
      const N = a + b + c + d;
      if (N === 0) return 'The table is empty.';
      const r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d;
      const lchoose = (n, k) => lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);
      const pOf = (x) => Math.exp(lchoose(r1, x) + lchoose(r2, c1 - x) - lchoose(N, c1));
      const lo = Math.max(0, c1 - r2), hi = Math.min(r1, c1);
      const probs = [];
      for (let x = lo; x <= hi; x++) probs.push({ x, p: pOf(x) });
      const pObs = pOf(a);
      const two = probs.filter((t) => t.p <= pObs * (1 + 1e-7)).reduce((s, t) => s + t.p, 0);
      const right = probs.filter((t) => t.x >= a).reduce((s, t) => s + t.p, 0);
      const left = probs.filter((t) => t.x <= a).reduce((s, t) => s + t.p, 0);
      const or = b * c === 0 ? Infinity : (a * d) / (b * c);
      const out = [
        'Table: [[ ' + a + ', ' + b + ' ], [ ' + c + ', ' + d + ' ]]',
        'Row totals ' + r1 + ' and ' + r2 + ', column totals ' + c1 + ' and ' + c2 + ', N = ' + N,
        'Odds ratio = (a d)/(b c) = ' + (isFinite(or) ? nf(or, 6) : 'infinite (a zero cell)'),
        '',
        'Exact probability of the observed table: ' + nf(pObs, 8),
        'Two tailed p value: ' + nf(two, 8),
        'One tailed p (this table or larger): ' + nf(right, 8),
        'One tailed p (this table or smaller): ' + nf(left, 8),
        'Conclusion at 5%: ' + (two < 0.05 ? 'the association is statistically significant' : 'not significant at the 5% level'),
        '',
        'All tables with these margins:'
      ];
      probs.forEach((t) => out.push('  a = ' + t.x + ': probability ' + nf(t.p, 8)));
      out.push('Probabilities sum to ' + nf(probs.reduce((s, t) => s + t.p, 0), 10));
      return out.join('\n');
    } });

  add({ id: 'b17-flight-distance-calculator', group: G, cat: 'math', name: 'Flight Distance Calculator',
    desc: 'Great circle distance, initial bearing and flight time between two latitude and longitude points.',
    fields: [
      { k: 'lat1', l: 'Latitude 1 (degrees)', t: 'number', v: 28.6139 },
      { k: 'lon1', l: 'Longitude 1 (degrees)', t: 'number', v: 77.209 },
      { k: 'lat2', l: 'Latitude 2 (degrees)', t: 'number', v: 19.076 },
      { k: 'lon2', l: 'Longitude 2 (degrees)', t: 'number', v: 72.8777 },
      { k: 'speed', l: 'Cruise speed (km/h)', t: 'number', v: 850 }
    ],
    run: (v) => {
      const la1 = toRad(v.lat1), lo1 = toRad(v.lon1), la2 = toRad(v.lat2), lo2 = toRad(v.lon2);
      const nums = [la1, lo1, la2, lo2];
      if (!nums.every((x) => isFinite(x))) return 'Enter numeric coordinates for both points.';
      if (Math.abs(v.lat1) > 90 || Math.abs(v.lat2) > 90) return 'Latitudes must lie between -90 and 90 degrees.';
      const R = 6371.0088;
      const dLat = la2 - la1, dLon = lo2 - lo1;
      const h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(la1) * Math.cos(la2) * Math.pow(Math.sin(dLon / 2), 2);
      const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
      const km = R * c;
      const y = Math.sin(dLon) * Math.cos(la2);
      const x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLon);
      const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;
      const Bx = Math.cos(la2) * Math.cos(dLon);
      const By = Math.cos(la2) * Math.sin(dLon);
      const midLat = Math.atan2(Math.sin(la1) + Math.sin(la2), Math.sqrt(Math.pow(Math.cos(la1) + Bx, 2) + Math.pow(By, 2)));
      const midLon = lo1 + Math.atan2(By, Math.cos(la1) + Bx);
      const spd = Number(v.speed) > 0 ? Number(v.speed) : 850;
      const hours = km / spd;
      const out = [
        'Point 1: ' + nf(v.lat1, 4) + ' deg lat, ' + nf(v.lon1, 4) + ' deg lon',
        'Point 2: ' + nf(v.lat2, 4) + ' deg lat, ' + nf(v.lon2, 4) + ' deg lon',
        'Central angle: ' + nf(toDeg(c), 5) + ' deg',
        'Great circle distance: ' + nf(km, 3) + ' km',
        '  in miles: ' + nf(km * 0.621371, 3) + ' mi',
        '  in nautical miles: ' + nf(km / 1.852, 3) + ' nm',
        'Initial bearing: ' + nf(bearing, 3) + ' deg (' + (bearing >= 315 || bearing < 45 ? 'north' : bearing < 135 ? 'east' : bearing < 225 ? 'south' : 'west') + ' bound)',
        'Midpoint of the route: ' + nf(toDeg(midLat), 4) + ' lat, ' + nf(((toDeg(midLon) + 540) % 360) - 180, 4) + ' lon',
        'Flight time at ' + nf(spd, 0) + ' km/h: ' + nf(hours, 4) + ' h (' + Math.floor(hours) + 'h ' + nf(Math.round((hours - Math.floor(hours)) * 60), 0) + 'm)',
        'Earth model: sphere of radius 6371.0088 km, so expect a few tenths of a percent difference from an ellipsoid route.'
      ];
      if (km < 1) out.push('The two points are within a kilometre of each other.');
      return out.join('\n');
    } });

  add({ id: 'b17-fraction-calculator', group: G, cat: 'math', name: 'Fraction Calculator',
    desc: 'Adds, subtracts, multiplies or divides two fractions and reduces the answer.',
    fields: [
      { k: 'f1', l: 'First fraction (a/b)', t: 'text', v: '1/2' },
      { k: 'op', l: 'Operation', t: 'select', v: '+', opts: [{ v: '+', l: 'Add' }, { v: '-', l: 'Subtract' }, { v: '*', l: 'Multiply' }, { v: '/', l: 'Divide' }] },
      { k: 'f2', l: 'Second fraction (c/d)', t: 'text', v: '1/3' }
    ],
    run: (v) => {
      const f1 = parseFrac(v.f1), f2 = parseFrac(v.f2);
      if (!f1) return 'Write the first fraction as a/b, for example 1/2.';
      if (!f2) return 'Write the second fraction as c/d, for example 1/3.';
      const op = v.op;
      let n = 0, d = 1;
      if (op === '+') { n = f1.n * f2.d + f2.n * f1.d; d = f1.d * f2.d; }
      else if (op === '-') { n = f1.n * f2.d - f2.n * f1.d; d = f1.d * f2.d; }
      else if (op === '*') { n = f1.n * f2.n; d = f1.d * f2.d; }
      else {
        if (f2.n === 0) return 'Cannot divide by a fraction with numerator zero.';
        n = f1.n * f2.d; d = f1.d * f2.n;
      }
      if (d === 0) return 'The denominator works out to zero, so the expression is undefined.';
      const g = gcd(n, d);
      const sn = Math.round(n / g), sd = Math.round(d / g);
      const whole = Math.trunc(sn / sd), rem = Math.abs(sn - whole * sd);
      const opWord = op === '+' ? 'plus' : op === '-' ? 'minus' : op === '*' ? 'times' : 'divided by';
      return [
        'Expression: ' + fracStr(f1.n, f1.d) + ' ' + op + ' ' + fracStr(f2.n, f2.d) + ' (' + opWord + ')',
        'Before reduction: ' + n + '/' + d + ', divided by gcd ' + g + ' gives ' + sn + '/' + sd,
        'Result: ' + sn + '/' + sd,
        'Decimal: ' + nf(sn / sd, 10),
        'Mixed number: ' + (Math.abs(sn) < sd ? sn + '/' + sd : whole + ' ' + (rem === 0 ? '' : rem + '/' + sd)),
        'Percentage: ' + nf((sn / sd) * 100, 6) + '%',
        'Reciprocal of the result: ' + (sn === 0 ? 'undefined' : fracStr(sd, sn)),
        'Simplification used gcd ' + g
      ].join('\n');
    } });

  add({ id: 'b17-fraction-simplifier', group: G, cat: 'math', name: 'Fraction Simplifier',
    desc: 'Reduces a fraction to lowest terms with the greatest common divisor and decimal value.',
    fields: [
      { k: 'n', l: 'Numerator', t: 'number', v: 18 },
      { k: 'd', l: 'Denominator', t: 'number', v: 24 }
    ],
    run: (v) => {
      const n = Math.round(Number(v.n)), d = Math.round(Number(v.d));
      if (!isFinite(n) || !isFinite(d)) return 'Enter whole numbers for the numerator and denominator.';
      if (d === 0) return 'A fraction with denominator zero is undefined.';
      const g = gcd(n, d);
      const sn = n / g, sd = d / g;
      const whole = Math.trunc(sn / sd), rem = Math.abs(sn - whole * sd);
      return [
        'Original fraction: ' + n + '/' + d,
        'Greatest common divisor: ' + g,
        'Simplified: ' + sn + '/' + sd,
        'Decimal: ' + nf(sn / sd, 10),
        'Percentage: ' + nf((sn / sd) * 100, 6) + '%',
        'Mixed number: ' + (Math.abs(sn) < Math.abs(sd) ? sn + '/' + sd : whole + ' ' + (rem === 0 ? '' : rem + '/' + sd)),
        'Sign of the fraction after normalising: ' + (sn * sd < 0 ? 'negative' : 'positive'),
        g === 1 ? 'The fraction was already in lowest terms.' : 'Divided both parts by ' + g + ' to reach lowest terms.',
        'Reverse check: ' + sn + '/' + sd + ' x ' + g + '/' + g + ' = ' + n + '/' + d
      ].join('\n');
    } });

  add({ id: 'b17-fraction-to-mixed-number-converter', group: G, cat: 'math', name: 'Fraction To Mixed Number Converter',
    desc: 'Converts an improper fraction to a mixed number with the remainder and decimal value.',
    fields: [
      { k: 'n', l: 'Numerator', t: 'number', v: 11 },
      { k: 'd', l: 'Denominator', t: 'number', v: 4 }
    ],
    run: (v) => {
      const n = Math.round(Number(v.n)), d = Math.round(Number(v.d));
      if (!isFinite(n) || !isFinite(d)) return 'Enter whole numbers for the numerator and denominator.';
      if (d === 0) return 'A fraction with denominator zero is undefined.';
      const g = gcd(n, d);
      const sn = n / g, sd = d / g;
      const whole = Math.trunc(sn / sd);
      const rem = Math.abs(sn - whole * sd);
      const mixed = Math.abs(sn) < Math.abs(sd) ? 'less than one, so ' + sn + '/' + sd + ' is already proper' : whole + ' ' + (rem === 0 ? '(exactly ' + whole + ')' : rem + '/' + sd);
      return [
        'Fraction: ' + n + '/' + d,
        'In simplest form: ' + sn + '/' + sd,
        'Mixed number: ' + mixed,
        'Whole part: ' + whole,
        'Remainder over the denominator: ' + rem + '/' + sd,
        'Decimal: ' + nf(sn / sd, 10),
        'Reverse check: ' + whole + ' x ' + sd + (sn < 0 ? ' - ' : ' + ') + rem + ' = ' + (whole * sd + (sn < 0 ? -rem : rem)) + ', over ' + sd,
        'Division view: ' + n + ' divided by ' + d + ' gives ' + whole + ' with remainder ' + Math.abs(n % d)
      ].join('\n');
    } });

  add({ id: 'b17-fraction-to-percent-converter', group: G, cat: 'math', name: 'Fraction To Percent Converter',
    desc: 'Converts a fraction to a percentage with the division and decimal steps shown.',
    fields: [
      { k: 'n', l: 'Numerator', t: 'number', v: 3 },
      { k: 'd', l: 'Denominator', t: 'number', v: 8 }
    ],
    run: (v) => {
      const n = Number(v.n), d = Number(v.d);
      if (!isFinite(n) || !isFinite(d)) return 'Enter numeric values for the numerator and denominator.';
      if (d === 0) return 'A fraction with denominator zero is undefined.';
      const dec = n / d;
      const wholeParts = Math.round(d);
      const scaled = dec * 100;
      const out = [
        'Fraction: ' + nf(n, 8) + '/' + nf(d, 8),
        'Step 1: divide numerator by denominator -> ' + nf(dec, 10),
        'Step 2: multiply by 100 -> ' + nf(scaled, 8) + '%',
        'Percentage: ' + nf(scaled, 6) + '%',
        'Simplest fraction form: ' + fracStr(n, d)
      ];
      if (Number.isInteger(n) && Number.isInteger(wholeParts) && wholeParts !== 0) {
        const mult = 100 / wholeParts;
        out.push('Shortcut: scale the denominator to 100 by multiplying both parts by ' + nf(mult, 6) + ' giving ' + nf(n * mult, 6) + '/100 = ' + nf(n * mult, 6) + '%');
        out.push('Ratio form: ' + nf(n, 6) + ' : ' + nf(wholeParts, 6) + ', which is ' + nf(scaled, 4) + ' parts per hundred');
      }
      out.push('Decimal form of the percentage: ' + nf(dec, 10));
      out.push('As a share of a whole: ' + nf(dec, 8));
      return out.join('\n');
    } });
})();
