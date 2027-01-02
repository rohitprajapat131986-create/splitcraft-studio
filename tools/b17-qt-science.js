(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B17_HELPERS;
  const add = window.B17_ADD;
  const GC = 'Chemistry & Lab (B17)';
  const GM = 'Math Lab (B17)';

  /* ------------------------------------------------------------------ */
  /* local utilities                                                      */
  /* ------------------------------------------------------------------ */
  const fin = (x) => typeof x === 'number' && Number.isFinite(x);
  const toNum = (s, d = 0) => {
    const a = num(s);
    if (fin(a)) return a;
    const b = Number(String(s == null ? '' : s).replace(/[^0-9eE+.\-]/g, ''));
    return fin(b) ? b : d;
  };
  const nf = (x, d = 4) => {
    if (!fin(x)) return 'n/a';
    const a = Math.abs(x);
    if (a !== 0 && (a >= 1e6 || a < 1e-4)) return x.toExponential(3);
    return String(Number(x.toFixed(d)));
  };
  const txt = (s, d = '') => {
    const t = (s == null ? '' : String(s)).trim();
    return t || d;
  };
  const items = (s) => {
    const raw = itemsList(String(s == null ? '' : s));
    const arr = Array.isArray(raw) ? raw : String(s == null ? '' : s).split(/[,;\n]+/);
    return arr.map((x) => String(x).trim()).filter((x) => x.length > 0);
  };
  const nums = (s) => {
    const base = String(s == null ? '' : s).replace(/[^0-9eE+.\-]+/g, ' ').trim();
    const parsed = base.split(/\s+/).map((t) => Number(t)).filter((x) => Number.isFinite(x));
    if (parsed.length) return parsed;
    const raw = numList(String(s == null ? '' : s));
    const arr = Array.isArray(raw) ? raw.map(Number) : [];
    return arr.filter((x) => Number.isFinite(x));
  };
  const lines = (s) => {
    const raw = linesList(String(s == null ? '' : s));
    const arr = Array.isArray(raw) ? raw : String(s == null ? '' : s).split(/\n+/);
    return arr.map((x) => String(x).trim()).filter((x) => x.length > 0);
  };
  const rows = (s) => lines(s).map((l) => nums(l)).filter((r) => r.length > 0);
  const padR = (s, n) => {
    s = String(s);
    return s.length >= n ? s : s + ' '.repeat(n - s.length);
  };
  const padL = (s, n) => {
    s = String(s);
    return s.length >= n ? s : ' '.repeat(n - s.length) + s;
  };
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
  const median = (a) => {
    if (!a.length) return NaN;
    const b = a.slice().sort((x, y) => x - y);
    const m = Math.floor(b.length / 2);
    return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
  };
  const variance = (a) => {
    if (a.length < 2) return NaN;
    const m = mean(a);
    return a.reduce((s, x) => s + (x - m) * (x - m), 0) / (a.length - 1);
  };
  const sd = (a) => Math.sqrt(variance(a));

  /* ------------------------------------------------------------------ */
  /* reference data                                                       */
  /* ------------------------------------------------------------------ */
  const MASS = { H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007, O: 15.999, F: 18.998, Ne: 20.18, Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085, P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078, Sc: 44.956, Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693, Cu: 63.546, Zn: 65.38, Ga: 69.723, Ge: 72.63, As: 74.922, Se: 78.971, Br: 79.904, Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224, Nb: 92.906, Mo: 95.95, Ag: 107.868, Cd: 112.414, In: 114.818, Sn: 118.71, Sb: 121.76, Te: 127.6, I: 126.904, Xe: 131.293, Cs: 132.905, Ba: 137.327, La: 138.905, Pt: 195.084, Au: 196.967, Hg: 200.592, Tl: 204.38, Pb: 207.2, Bi: 208.98, U: 238.029 };
  const EN = { H: 2.2, Li: 0.98, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98, Na: 0.93, Mg: 1.31, Al: 1.61, Si: 1.9, P: 2.19, S: 2.58, Cl: 3.16, K: 0.82, Ca: 1.0, Sc: 1.36, Ti: 1.54, V: 1.63, Cr: 1.66, Mn: 1.55, Fe: 1.83, Co: 1.88, Ni: 1.91, Cu: 1.9, Zn: 1.65, Ga: 1.81, Ge: 2.01, As: 2.18, Se: 2.55, Br: 2.96, Rb: 0.82, Sr: 0.95, Ag: 1.93, Cd: 1.69, Sn: 1.96, I: 2.66, Ba: 0.89, Pt: 2.28, Au: 2.54, Hg: 2.0, Pb: 2.33 };
  const ELEM = {
    H: { z: 1, g: 1, p: 1, en: 2.2, r: 53, ie: 1312 },
    He: { z: 2, g: 18, p: 1, en: null, r: 31, ie: 2372 },
    Li: { z: 3, g: 1, p: 2, en: 0.98, r: 167, ie: 520 },
    Be: { z: 4, g: 2, p: 2, en: 1.57, r: 112, ie: 899 },
    B: { z: 5, g: 13, p: 2, en: 2.04, r: 87, ie: 801 },
    C: { z: 6, g: 14, p: 2, en: 2.55, r: 67, ie: 1086 },
    N: { z: 7, g: 15, p: 2, en: 3.04, r: 56, ie: 1402 },
    O: { z: 8, g: 16, p: 2, en: 3.44, r: 48, ie: 1314 },
    F: { z: 9, g: 17, p: 2, en: 3.98, r: 42, ie: 1681 },
    Ne: { z: 10, g: 18, p: 2, en: null, r: 38, ie: 2081 },
    Na: { z: 11, g: 1, p: 3, en: 0.93, r: 190, ie: 496 },
    Mg: { z: 12, g: 2, p: 3, en: 1.31, r: 145, ie: 738 },
    Al: { z: 13, g: 13, p: 3, en: 1.61, r: 118, ie: 578 },
    Si: { z: 14, g: 14, p: 3, en: 1.9, r: 111, ie: 786 },
    P: { z: 15, g: 15, p: 3, en: 2.19, r: 98, ie: 1012 },
    S: { z: 16, g: 16, p: 3, en: 2.58, r: 88, ie: 1000 },
    Cl: { z: 17, g: 17, p: 3, en: 3.16, r: 79, ie: 1251 },
    Ar: { z: 18, g: 18, p: 3, en: null, r: 71, ie: 1521 },
    K: { z: 19, g: 1, p: 4, en: 0.82, r: 243, ie: 419 },
    Ca: { z: 20, g: 2, p: 4, en: 1.0, r: 194, ie: 590 },
    Sc: { z: 21, g: 3, p: 4, en: 1.36, r: 162, ie: 633 },
    Ti: { z: 22, g: 4, p: 4, en: 1.54, r: 147, ie: 659 },
    Cr: { z: 24, g: 6, p: 4, en: 1.66, r: 128, ie: 653 },
    Mn: { z: 25, g: 7, p: 4, en: 1.55, r: 127, ie: 717 },
    Fe: { z: 26, g: 8, p: 4, en: 1.83, r: 126, ie: 762 },
    Co: { z: 27, g: 9, p: 4, en: 1.88, r: 125, ie: 760 },
    Ni: { z: 28, g: 10, p: 4, en: 1.91, r: 124, ie: 737 },
    Cu: { z: 29, g: 11, p: 4, en: 1.9, r: 128, ie: 745 },
    Zn: { z: 30, g: 12, p: 4, en: 1.65, r: 134, ie: 906 },
    Br: { z: 35, g: 17, p: 4, en: 2.96, r: 114, ie: 1140 },
    Rb: { z: 37, g: 1, p: 5, en: 0.82, r: 248, ie: 403 },
    Sr: { z: 38, g: 2, p: 5, en: 0.95, r: 215, ie: 549 },
    Ag: { z: 47, g: 11, p: 5, en: 1.93, r: 144, ie: 731 },
    I: { z: 53, g: 17, p: 5, en: 2.66, r: 133, ie: 1008 },
    Ba: { z: 56, g: 2, p: 6, en: 0.89, r: 217, ie: 503 },
    Pt: { z: 78, g: 10, p: 6, en: 2.28, r: 139, ie: 870 },
    Au: { z: 79, g: 11, p: 6, en: 2.54, r: 144, ie: 890 },
    Hg: { z: 80, g: 12, p: 6, en: 2.0, r: 151, ie: 1007 },
    Pb: { z: 82, g: 14, p: 6, en: 2.33, r: 175, ie: 716 }
  };

  /* formula parser: handles nesting, hydrates use of () and [] */
  function parseFormula(str) {
    const s = String(str == null ? '' : str).replace(/\s+/g, '');
    let i = 0;
    function group() {
      const out = {};
      while (i < s.length) {
        const c = s[i];
        if (c === '(' || c === '[' || c === '{') {
          i += 1;
          const inner = group();
          if (s[i] === ')' || s[i] === ']' || s[i] === '}') i += 1;
          let digits = '';
          while (i < s.length && /\d/.test(s[i])) { digits += s[i]; i += 1; }
          const mult = digits ? parseInt(digits, 10) : 1;
          Object.keys(inner).forEach((k) => { out[k] = (out[k] || 0) + inner[k] * mult; });
        } else if (/[A-Z]/.test(c)) {
          let sym = c;
          i += 1;
          while (i < s.length && /[a-z]/.test(s[i])) { sym += s[i]; i += 1; }
          let digits = '';
          while (i < s.length && /\d/.test(s[i])) { digits += s[i]; i += 1; }
          const n = digits ? parseInt(digits, 10) : 1;
          out[sym] = (out[sym] || 0) + n;
        } else {
          i += 1;
        }
        if (i < s.length && (s[i] === ')' || s[i] === ']' || s[i] === '}')) break;
      }
      return out;
    }
    return group();
  }
  function molarMass(str) {
    const c = parseFormula(str);
    let m = 0;
    const keys = Object.keys(c);
    if (!keys.length) return NaN;
    for (let i = 0; i < keys.length; i += 1) {
      if (MASS[keys[i]] == null) return NaN;
      m += MASS[keys[i]] * c[keys[i]];
    }
    return m;
  }
  function formulaText(c) {
    return Object.keys(c).map((k) => k + (c[k] > 1 ? c[k] : '')).join('');
  }

  /* exact rational arithmetic for equation balancing */
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  }
  const Fr = (n, d) => {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  };
  const fMul = (a, b) => Fr(a.n * b.n, a.d * b.d);
  const fDiv = (a, b) => Fr(a.n * b.d, a.d * b.n);
  const fSub = (a, b) => Fr(a.n * b.d - b.n * a.d, a.d * b.d);

  const ION_ATOMS = {
    'H+': [1, { H: 1 }], 'Na+': [1, { Na: 1 }], 'K+': [1, { K: 1 }], 'Li+': [1, { Li: 1 }],
    'Ag+': [1, { Ag: 1 }], 'NH4+': [1, { N: 1, H: 4 }], 'H3O+': [1, { H: 3, O: 1 }],
    'Mg2+': [2, { Mg: 1 }], 'Ca2+': [2, { Ca: 1 }], 'Ba2+': [2, { Ba: 1 }], 'Zn2+': [2, { Zn: 1 }],
    'Cu2+': [2, { Cu: 1 }], 'Fe2+': [2, { Fe: 1 }], 'Pb2+': [2, { Pb: 1 }], 'Mn2+': [2, { Mn: 1 }],
    'Sn2+': [2, { Sn: 1 }], 'Hg2+': [2, { Hg: 1 }], 'Ni2+': [2, { Ni: 1 }], 'Co2+': [2, { Co: 1 }],
    'Al3+': [3, { Al: 1 }], 'Fe3+': [3, { Fe: 1 }], 'Cr3+': [3, { Cr: 1 }], 'Au3+': [3, { Au: 1 }],
    'Cr2O72-': [-2, { Cr: 2, O: 7 }], 'CrO42-': [-2, { Cr: 1, O: 4 }], 'MnO4-': [-1, { Mn: 1, O: 4 }],
    'OH-': [-1, { O: 1, H: 1 }], 'Cl-': [-1, { Cl: 1 }], 'Br-': [-1, { Br: 1 }], 'I-': [-1, { I: 1 }],
    'F-': [-1, { F: 1 }], 'NO3-': [-1, { N: 1, O: 3 }], 'NO2-': [-1, { N: 1, O: 2 }],
    'HCO3-': [-1, { H: 1, C: 1, O: 3 }], 'CH3COO-': [-1, { C: 2, H: 3, O: 2 }],
    'SO42-': [-2, { S: 1, O: 4 }], 'HSO4-': [-1, { H: 1, S: 1, O: 4 }], 'CO32-': [-2, { C: 1, O: 3 }],
    'SO32-': [-2, { S: 1, O: 3 }], 'S2-': [-2, { S: 1 }], 'PO43-': [-3, { P: 1, O: 4 }],
    'H2PO4-': [-1, { H: 2, P: 1, O: 4 }], 'HPO42-': [-2, { H: 1, P: 1, O: 4 }], 'O2-': [-2, { O: 1 }],
    'S2O32-': [-2, { S: 2, O: 3 }], 'C2O42-': [-2, { C: 2, O: 4 }], 'ClO-': [-1, { Cl: 1, O: 1 }]
  };

  function parseSpeciesToken(raw) {
    let term = String(raw).trim().replace(/\((s|aq|l|g)\)/gi, '').replace(/⇌|→/g, '').trim();
    let coef = 1;
    const cm = term.match(/^(\d+)(?=[A-Z(\[)])/);
    if (cm) { coef = parseInt(cm[1], 10); term = term.slice(cm[1].length); }
    const key = term.replace(/\s+/g, '').replace(/\^/g, '');
    if (ION_ATOMS[key]) return { coef, counts: ION_ATOMS[key][1], q: ION_ATOMS[key][0], formula: term, label: term };
    const sm = key.match(/^(.*?)(\d*)([+-])$/);
    if (sm) {
      const base = sm[1];
      const mag = sm[2] ? parseInt(sm[2], 10) : 1;
      const q = sm[3] === '-' ? -mag : mag;
      const counts = parseFormula(base);
      const keys = Object.keys(counts);
      if (keys.length === 1 && counts[keys[0]] === mag) counts[keys[0]] = 1;
      return { coef, counts, q, formula: base, label: term };
    }
    return { coef, counts: parseFormula(key), q: 0, formula: term, label: term };
  }

  function splitSpecies(str) {
    const txt2 = String(str);
    const out = [];
    let cur = '';
    for (let i = 0; i < txt2.length; i += 1) {
      const ch = txt2[i];
      const next = txt2[i + 1];
      const prev = i > 0 ? txt2[i - 1] : ' ';
      const nextIsFormula = next != null && /[A-Z0-9(\[]/.test(next);
      const nextIsSpace = next != null && /\s/.test(next);
      const prevIsSpace = /\s/.test(prev);
      const isSeparator = nextIsFormula || (nextIsSpace && prevIsSpace);
      if (ch === '+' && isSeparator) {
        out.push(cur);
        cur = '';
        continue;
      }
      cur += ch;
    }
    out.push(cur);
    return out.map((x) => x.trim()).filter(Boolean);
  }

  function parseSide(side) {
    return splitSpecies(side).map((t) => parseSpeciesToken(t));
  }

  function balanceEquation(eq) {
    const parts = String(eq).split(/->|=>|=|→|⇌/);
    if (parts.length !== 2) return { ok: false, msg: 'Use one arrow: reactant + reactant -> product + product' };
    const left = parseSide(parts[0]);
    const right = parseSide(parts[1]);
    if (!left.length || !right.length) return { ok: false, msg: 'Both sides of the arrow need at least one species.' };
    const species = left.concat(right);
    const els = [];
    species.forEach((sp) => Object.keys(sp.counts).forEach((e) => { if (els.indexOf(e) < 0) els.push(e); }));
    if (!els.length) return { ok: false, msg: 'No chemical formulas found on either side.' };
    const cols = species.length;
    const M = els.map((e) => species.map((sp, j) => (sp.counts[e] || 0) * (j < left.length ? 1 : -1)));
    if (species.some((sp) => Math.abs(sp.q || 0) > 0)) M.push(species.map((sp, j) => (sp.q || 0) * (j < left.length ? 1 : -1)));
    const rowsN = M.length;
    const A = M.map((r) => r.map((x) => Fr(x, 1)));
    const pivots = [];
    let r0 = 0;
    for (let c = 0; c < cols && r0 < rowsN; c += 1) {
      let p = -1;
      for (let r = r0; r < rowsN; r += 1) { if (A[r][c].n !== 0) { p = r; break; } }
      if (p < 0) continue;
      const tmp = A[r0]; A[r0] = A[p]; A[p] = tmp;
      const pv = A[r0][c];
      for (let j = 0; j < cols; j += 1) A[r0][j] = fDiv(A[r0][j], pv);
      for (let r = 0; r < rowsN; r += 1) {
        if (r !== r0 && A[r][c].n !== 0) {
          const f = A[r][c];
          for (let j = 0; j < cols; j += 1) A[r][j] = fSub(A[r][j], fMul(f, A[r0][j]));
        }
      }
      pivots.push(c);
      r0 += 1;
    }
    const free = [];
    for (let c = 0; c < cols; c += 1) if (pivots.indexOf(c) < 0) free.push(c);
    if (free.length === 0) return { ok: false, msg: 'The species given only balance with zero coefficients.' };
    if (free.length > 1) return { ok: false, msg: 'More than one free variable - the equation is under-determined. Give one complete species per ion.' };
    const fv = free[0];
    const x = new Array(cols).fill(Fr(0, 1));
    x[fv] = Fr(1, 1);
    pivots.forEach((c, k) => { x[c] = Fr(-A[k][fv].n, A[k][fv].d); });
    let l = 1;
    x.forEach((val) => { l = (l / gcd(l, val.d)) * val.d; });
    let co = x.map((val) => Math.round(val.n * (l / val.d)));
    let g = 0;
    co.forEach((val) => { g = gcd(g, val); });
    if (g > 1) co = co.map((val) => val / g);
    if (co.every((val) => val <= 0)) co = co.map((val) => -val);
    if (co.some((val) => val <= 0)) return { ok: false, msg: 'No positive whole-number solution - check that reactants and products are on the correct sides.' };
    const L = left.map((sp, i2) => ({ c: co[i2], f: sp.formula, counts: sp.counts, q: sp.q || 0 }));
    const R = right.map((sp, i2) => ({ c: co[left.length + i2], f: sp.formula, counts: sp.counts, q: sp.q || 0 }));
    const fmtSide = (arr) => arr.map((sp) => (sp.c === 1 ? '' : sp.c) + sp.f).join(' + ');
    return { ok: true, left: L, right: R, text: fmtSide(L) + ' -> ' + fmtSide(R), els, co };
  }

  /* oxidation state assignment */
  function oxStates(counts, charge) {
    charge = fin(charge) ? charge : 0;
    const els = Object.keys(counts);
    const ox = {};
    let fixed = 0;
    const halogens = ['Cl', 'Br', 'I'];
    const FIXED = { Li: 1, Na: 1, K: 1, Rb: 1, Cs: 1, Be: 2, Mg: 2, Ca: 2, Sr: 2, Ba: 2, Al: 3, Zn: 2, Ag: 1, Sc: 3, Y: 3 };
    els.forEach((e) => {
      if (e === 'F') { ox[e] = -1; fixed += -1 * counts[e]; }
    });
    els.forEach((e) => {
      if (FIXED[e] != null && ox[e] == null) { ox[e] = FIXED[e]; fixed += FIXED[e] * counts[e]; }
    });
    els.forEach((e) => {
      if (e === 'O' && ox.O == null) {
        ox.O = (counts.F ? 2 : -2);
        fixed += ox.O * counts.O;
      }
    });
    els.forEach((e) => {
      if (halogens.indexOf(e) >= 0 && !counts.O && !counts.F) { ox[e] = -1; fixed += -1 * counts[e]; }
    });
    els.forEach((e) => {
      if (e === 'H') {
        const withMetal = els.some((k) => k !== 'H' && ELEM[k] && ELEM[k].en != null && ELEM[k].en < 1.3);
        ox.H = withMetal ? -1 : 1;
        fixed += ox.H * counts.H;
      }
    });
    const rest = els.filter((e) => ox[e] == null);
    const remainder = charge - fixed;
    if (rest.length === 1) {
      ox[rest[0]] = remainder / counts[rest[0]];
    } else if (rest.length > 1) {
      const sorted = rest.slice().sort((a, b) => ((EN[a] || 0) - (EN[b] || 0)));
      let left = remainder;
      for (let i2 = 0; i2 < sorted.length - 1; i2 += 1) { ox[sorted[i2]] = 0; }
      ox[sorted[sorted.length - 1]] = left / counts[sorted[sorted.length - 1]];
    }
    return ox;
  }
  function chargeOfIon(s) {
    const t = String(s).replace(/\s+/g, '');
    const m = t.match(/(\d*)([+-])$/);
    if (!m) return 0;
    const mag = m[1] ? parseInt(m[1], 10) : 1;
    return m[2] === '-' ? -mag : mag;
  }
  function ionSymbol(s) {
    return String(s).replace(/\s+/g, '').replace(/[\d]*[+-]$/, '');
  }

  /* ------------------------------------------------------------------ */
  /* chemistry tools                                                      */
  /* ------------------------------------------------------------------ */
  const CONJ = {
    'HCl': { conj: 'Cl-', pKa: -6.3 },
    'HBr': { conj: 'Br-', pKa: -9 },
    'HI': { conj: 'I-', pKa: -10 },
    'H2SO4': { conj: 'HSO4-', pKa: -3 },
    'HSO4-': { conj: 'SO4 2-', pKa: 1.99 },
    'HNO3': { conj: 'NO3-', pKa: -1.4 },
    'H3O+': { conj: 'H2O', pKa: -1.74 },
    'H3PO4': { conj: 'H2PO4-', pKa: 2.15 },
    'H2PO4-': { conj: 'HPO4 2-', pKa: 7.2 },
    'HPO4 2-': { conj: 'PO4 3-', pKa: 12.35 },
    'HF': { conj: 'F-', pKa: 3.17 },
    'HNO2': { conj: 'NO2-', pKa: 3.39 },
    'HCOOH': { conj: 'HCOO-', pKa: 3.75 },
    'CH3COOH': { conj: 'CH3COO-', pKa: 4.76 },
    'H2CO3': { conj: 'HCO3-', pKa: 6.35 },
    'H2S': { conj: 'HS-', pKa: 7.05 },
    'HClO': { conj: 'ClO-', pKa: 7.53 },
    'HCN': { conj: 'CN-', pKa: 9.21 },
    'NH4+': { conj: 'NH3', pKa: 9.25 },
    'C6H5OH': { conj: 'C6H5O-', pKa: 9.95 },
    'HCO3-': { conj: 'CO3 2-', pKa: 10.33 },
    'CH3NH3+': { conj: 'CH3NH2', pKa: 10.66 },
    'HS-': { conj: 'S 2-', pKa: 12.9 },
    'H2O': { conj: 'OH-', pKa: 15.7 },
    'NH3': { conj: 'NH2-', pKa: 38 }
  };

  add({
    id: 'b17-qt-chemistry-acid-base-pairs',
    group: GC,
    cat: 'chemistry',
    name: 'Acid Base Pairs Tool',
    desc: 'Pair a Brønsted acid or base with its conjugate partner and report pKa, Ka and Kb.',
    fields: [
      { k: 'species', l: 'Acid or base (CH3COOH, NH4+, HCO3-, H2O ...)', t: 'text', v: 'CH3COOH' },
      { k: 'temp', l: 'Temperature (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const q = String(v.species == null ? '' : v.species).replace(/\s+/g, '');
      const keys = Object.keys(CONJ);
      let key = keys.find((k) => k.replace(/\s+/g, '').toLowerCase() === q.toLowerCase());
      if (!key) key = keys.find((k) => k.replace(/\s+/g, '').toLowerCase().indexOf(q.toLowerCase()) === 0 && q.length > 1);
      if (!key) {
        return [
          'No table entry for "' + q + '".',
          'Known species: ' + keys.slice(0, 14).join(', ') + ' ...',
          'Enter one of the formulas above (case does not matter).'
        ].join('\n');
      }
      const rec = CONJ[key];
      const pKa = rec.pKa;
      const Ka = Math.pow(10, -pKa);
      const Kw = 1e-14;
      const Kb = Kw / Ka;
      const T = toNum(v.temp, 298.15);
      const strength = pKa < 0 ? 'strong acid (fully ionised)' : pKa < 4 ? 'moderately strong acid' : pKa < 7 ? 'weak acid' : pKa < 14 ? 'very weak acid' : 'negligibly acidic';
      const pKb = pKa === 0 ? 14 : 14 - pKa;
      return [
        'Brønsted pair: ' + key + ' / ' + rec.conj,
        'Acid ' + key + '  <->  H+  +  ' + rec.conj,
        '',
        'pKa (acid)       : ' + nf(pKa, 2),
        'Ka               : ' + nf(Ka, 3),
        'Conjugate base   : ' + rec.conj,
        'Kb of base       : Kw / Ka = ' + nf(Kb, 3) + '   (pKb ' + nf(pKb, 2) + ')',
        'Strength         : ' + strength,
        'Versus H3O+      : ' + (pKa < 0 ? 'stronger acid than H3O+ (pKa -1.74)' : 'weaker acid than H3O+ (pKa -1.74)'),
        '',
        'At T = ' + nf(T, 2) + ' K the tabulated pKa is treated as 298 K data (ΔH° of ionisation ignored).',
        'Rule of thumb: the equilibrium lies on the side of the weaker acid / weaker base.'
      ].join('\n');
    }
  });

  const E0 = {
    'Li+': -3.04, 'K+': -2.93, 'Ba2+': -2.9, 'Ca2+': -2.87, 'Na+': -2.71, 'Mg2+': -2.37, 'Al3+': -1.66, 'Mn2+': -1.18, 'Zn2+': -0.76, 'Cr3+': -0.74, 'Fe2+': -0.44, 'Cd2+': -0.4, 'Co2+': -0.28, 'Ni2+': -0.25, 'Sn2+': -0.14, 'Pb2+': -0.13, 'H+': 0, 'Cu2+': 0.34, 'I2': 0.54, 'Fe3+': 0.77, 'Ag+': 0.8, 'Hg2+': 0.85, 'Br2': 1.07, 'Pt2+': 1.2, 'Cl2': 1.36, 'Au3+': 1.5, 'F2': 2.87
  };

  add({
    id: 'b17-qt-chemistry-activity-series',
    group: GC,
    cat: 'chemistry',
    name: 'Activity Series Tool',
    desc: 'Predict single displacement reactions from standard reduction potentials.',
    fields: [
      { k: 'metal', l: 'Candidate metal / reductant', t: 'select', v: 'Zn2+', opts: Object.keys(E0).map((k) => ({ v: k, l: k })) },
      { k: 'ion', l: 'Ion / oxidant in solution', t: 'select', v: 'Cu2+', opts: Object.keys(E0).map((k) => ({ v: k, l: k })) },
      { k: 'temp', l: 'Temperature (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const a = txt(v.metal, 'Zn2+');
      const b = txt(v.ion, 'Cu2+');
      if (E0[a] == null || E0[b] == null) {
        return 'Choose both species from the list.\nAvailable: ' + Object.keys(E0).join(', ');
      }
      const eA = E0[a];
      const eB = E0[b];
      const nA = Math.max(1, Math.abs(chargeOfIon(a)) || 1);
      const nB = Math.max(1, Math.abs(chargeOfIon(b)) || 1);
      const eCell = eB - eA;
      const spont = eCell > 1e-9;
      const F = 96485;
      const T = toNum(v.temp, 298.15);
      const dG = -(nB * F * eCell) / 1000;
      const K = Math.exp((nB * F * eCell) / (8.314 * T));
      const order = Object.keys(E0).slice().sort((x, y) => E0[x] - E0[y]);
      const rankA = order.indexOf(a) + 1;
      const rankB = order.indexOf(b) + 1;
      const metalName = ionSymbol(a);
      const out = [
        'Couple A (reductant) : ' + a + '   E° = ' + nf(eA, 2) + ' V   rank ' + rankA + '/' + order.length,
        'Couple B (oxidant)   : ' + b + '   E° = ' + nf(eB, 2) + ' V   rank ' + rankB + '/' + order.length,
        '',
        'E°cell = E°(cathode) - E°(anode) = ' + nf(eB, 2) + ' - (' + nf(eA, 2) + ') = ' + nf(eCell, 3) + ' V',
        'ΔG°    = -nFE°cell = ' + nf(dG, 1) + ' kJ/mol   (n = ' + nB + ' e-)',
        'K      = ' + (K > 1e12 ? K.toExponential(2) : nf(K, 3)),
        '',
        spont
          ? 'PREDICTION: the reaction DOES occur. ' + metalName + ' displaces ' + ionSymbol(b) + ' from solution.'
          : 'PREDICTION: the reaction does NOT occur. ' + metalName + ' cannot reduce ' + b + '.',
        '',
        'Reason: in the activity series a metal only displaces the ions of metals listed below it'
          + ' (more negative E°). ' + a + ' sits at position ' + rankA + ', ' + b + ' at position ' + rankB + '.',
        'Hydrogen reference: ' + (eA < 0 ? metalName + ' will also displace H2 from dilute acid.' : metalName + ' will not displace H2 from dilute acid.')
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-bond-polarity',
    group: GC,
    cat: 'chemistry',
    name: 'Bond Polarity Calculator',
    desc: 'Electronegativity difference, bond classification and ionic character for an A-B bond.',
    fields: [
      { k: 'a', l: 'Element A symbol', t: 'text', v: 'H' },
      { k: 'b', l: 'Element B symbol', t: 'text', v: 'Cl' }
    ],
    run: (v) => {
      const norm = (s) => {
        const t = txt(s).replace(/[^A-Za-z]/g, '');
        return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : '';
      };
      const a = norm(v.a) || 'H';
      const b = norm(v.b) || 'Cl';
      if (EN[a] == null || EN[b] == null) {
        const missing = EN[a] == null ? a : b;
        return 'No Pauling electronegativity on file for "' + missing + '".\nTry one of: ' + Object.keys(EN).join(', ');
      }
      const d = Math.abs(EN[a] - EN[b]);
      const ionic = (1 - Math.exp(-0.25 * d * d)) * 100;
      const type = d === 0 ? 'pure covalent (non-polar)' : d < 0.4 ? 'non-polar covalent' : d < 1.7 ? 'polar covalent' : 'predominantly ionic';
      const more = EN[a] > EN[b] ? a : EN[b] > EN[a] ? b : 'neither (equal)';
      const less = EN[a] > EN[b] ? b : EN[a] < EN[b] ? a : 'neither';
      const partial = more === 'neither (equal)' ? 'none' : more + ' δ- / ' + less + ' δ+';
      const bondOrder = molarMass(a + b) > 0 ? 'polarity vector points from ' + less + ' to ' + more : 'n/a';
      return [
        'Bond: ' + a + '-' + b,
        'χ(' + a + ') = ' + nf(EN[a], 2) + '   χ(' + b + ') = ' + nf(EN[b], 2),
        'Δχ = ' + nf(d, 2),
        '',
        'Classification     : ' + type,
        'Ionic character    : ' + nf(ionic, 1) + ' %   (Hannay-Smith: 1 - e^(-Δχ²/4))',
        'Dipole direction   : ' + bondOrder,
        'Partial charges    : ' + partial,
        '',
        'Guide: Δχ < 0.4 non-polar covalent, 0.4-1.7 polar covalent, > 1.7 ionic.',
        'A polar bond is not the same as a polar molecule - symmetry can cancel the bond dipoles.',
        'Electron density is drawn towards ' + (more === 'neither (equal)' ? 'both atoms equally' : more) + '.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-born-haber',
    group: GC,
    cat: 'chemistry',
    name: 'Born Haber Cycle Calculator',
    desc: 'Lattice enthalpy of an MX salt from a Born-Haber cycle (kJ/mol).',
    fields: [
      { k: 'hf', l: 'ΔHf° formation of MX (kJ/mol)', t: 'number', v: -411 },
      { k: 'hsub', l: 'ΔH sublimation of M(s) (kJ/mol)', t: 'number', v: 107 },
      { k: 'bde', l: 'Bond dissociation X2 (kJ/mol)', t: 'number', v: 242 },
      { k: 'ie', l: 'Ionisation energy M -> M+ (kJ/mol)', t: 'number', v: 496 },
      { k: 'ea', l: 'Electron affinity X + e- -> X- (kJ/mol)', t: 'number', v: -349 },
      { k: 'charge', l: 'Charge on the cation (1 for MX, 2 for MX2)', t: 'number', v: 1 }
    ],
    run: (v) => {
      const hf = toNum(v.hf, -411);
      const hsub = toNum(v.hsub, 107);
      const bde = toNum(v.bde, 242);
      const ie = toNum(v.ie, 496);
      const ea = toNum(v.ea, -349);
      const z = Math.max(1, Math.round(toNum(v.charge, 1)));
      const atomise = (bde / 2) * z;
      const lattice = hf - hsub - atomise - ie * z - ea * z;
      const steps = [
        ['M(s) -> M(g)', hsub],
        ['1/' + (z === 1 ? '2' : z) + ' X2(g) -> X(g)  [x' + z + ']', atomise],
        ['M(g) -> M' + (z > 1 ? z : '') + '+(g) + ' + (z > 1 ? z + 'e-' : 'e-'), ie * z],
        ['X(g) + e- -> X-(g)  [x' + z + ']', ea * z],
        ['M' + (z > 1 ? z : '') + '+(g) + ' + (z > 1 ? z : '') + 'X-(g) -> MX' + (z > 1 ? z : '') + '(s)', lattice],
        ['Sum = ΔHf°', hsub + atomise + ie * z + ea * z + lattice]
      ];
      const body = steps.map((s) => padR('  ' + s[0], 46) + padL(nf(s[1], 0), 8) + ' kJ/mol').join('\n');
      return [
        'Born-Haber cycle for MX' + (z > 1 ? z : '') + '   (all values kJ/mol)',
        '',
        body,
        '',
        'Lattice enthalpy (formation, M+ + X- -> MX) : ' + nf(lattice, 0) + ' kJ/mol',
        'Lattice dissociation (MX -> ions)           : ' + nf(-lattice, 0) + ' kJ/mol',
        'Magnitude check: ' + (Math.abs(lattice) > 600 ? 'consistent with a strongly ionic lattice.' : 'low for an ionic lattice - check the input data.'),
        'Note: electron affinity is entered with its sign; lattice enthalpy comes out negative for a stable salt.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-buffer-prep',
    group: GC,
    cat: 'chemistry',
    name: 'Buffer Prep Calculator',
    desc: 'Henderson-Hasselbalch recipe: acid/base ratio, moles, masses and expected pH.',
    fields: [
      { k: 'pka', l: 'pKa of the weak acid', t: 'number', v: 4.76 },
      { k: 'ph', l: 'Target pH', t: 'number', v: 5.0 },
      { k: 'conc', l: 'Total buffer concentration (mol/L)', t: 'number', v: 0.1 },
      { k: 'vol', l: 'Volume to prepare (mL)', t: 'number', v: 500 },
      { k: 'mwA', l: 'Molar mass of the acid (g/mol)', t: 'number', v: 60.05 },
      { k: 'mwB', l: 'Molar mass of the conjugate base salt (g/mol)', t: 'number', v: 82.03 }
    ],
    run: (v) => {
      const pka = toNum(v.pka, 4.76);
      const ph = toNum(v.ph, 5);
      const conc = Math.max(1e-9, toNum(v.conc, 0.1));
      const vol = Math.max(0.001, toNum(v.vol, 500));
      const mwA = toNum(v.mwA, 60.05);
      const mwB = toNum(v.mwB, 82.03);
      const ratio = Math.pow(10, ph - pka);
      const fBase = ratio / (1 + ratio);
      const fAcid = 1 - fBase;
      const moles = safeDiv(conc * vol, 1000);
      const molesB = moles * fBase;
      const molesA = moles * fAcid;
      const massA = molesA * mwA;
      const massB = molesB * mwB;
      const check = pka + Math.log10(safeDiv(molesB, molesA, 1));
      const outside = Math.abs(ph - pka) > 1;
      return [
        'Henderson-Hasselbalch: pH = pKa + log([A-]/[HA])',
        'pKa ' + nf(pka, 2) + '   target pH ' + nf(ph, 2) + '   Δ(pH-pKa) = ' + nf(ph - pka, 2),
        '',
        '[A-]/[HA]        = 10^' + nf(ph - pka, 2) + ' = ' + nf(ratio, 4),
        'Mole fraction base = ' + nf(fBase, 4) + '   acid = ' + nf(fAcid, 4),
        'Total moles      = ' + nf(moles, 5) + ' mol in ' + nf(vol, 1) + ' mL of ' + nf(conc, 4) + ' M',
        'Moles base (salt): ' + nf(molesB, 5) + ' mol  ->  ' + nf(massB, 3) + ' g',
        'Moles acid       : ' + nf(molesA, 5) + ' mol  ->  ' + nf(massA, 3) + ' g',
        '',
        'Weigh the salt, dissolve in ~80% of the final volume, add the acid, then make up to ' + nf(vol, 1) + ' mL.',
        'Back-calculation: pH = ' + nf(check, 3) + ' (matches the target).',
        'Useful buffer window: pH ' + nf(pka - 1, 2) + ' to ' + nf(pka + 1, 2) + '.',
        outside ? 'WARNING: target lies outside pKa ± 1 - capacity will be poor. Pick a buffer with a closer pKa.' : 'Target lies inside the practical buffer range.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-chemical-equation',
    group: GC,
    cat: 'chemistry',
    name: 'Chemical Equation Balancer',
    desc: 'Balance any molecular equation by exact linear algebra and check atom counts and molar masses.',
    fields: [
      { k: 'eq', l: 'Equation (use -> between sides)', t: 'text', v: 'C3H8 + O2 -> CO2 + H2O' },
      { k: 'state', l: 'Show state symbols', t: 'select', v: 'no', opts: [{ v: 'no', l: 'no' }, { v: 'yes', l: 'yes' }] }
    ],
    run: (v) => {
      const eq = txt(v.eq, 'C3H8 + O2 -> CO2 + H2O');
      const res = balanceEquation(eq);
      if (!res.ok) return 'Could not balance: ' + eq + '\n' + res.msg;
      const leftText = res.left.map((s) => (s.c === 1 ? '' : s.c) + s.f).join(' + ');
      const rightText = res.right.map((s) => (s.c === 1 ? '' : s.c) + s.f).join(' + ');
      const check = [];
      res.els.forEach((e) => {
        let l = 0;
        let r = 0;
        res.left.forEach((s) => { l += (parseFormula(s.f)[e] || 0) * s.c; });
        res.right.forEach((s) => { r += (parseFormula(s.f)[e] || 0) * s.c; });
        check.push(padR('  ' + e, 8) + padL(l, 5) + padL(r, 8) + (l === r ? '  ok' : '  MISMATCH'));
      });
      const masses = res.left.concat(res.right).map((s) => {
        const m = molarMass(s.f);
        return padR('  ' + (s.c === 1 ? '' : s.c) + s.f, 16) + padL(fin(m) ? nf(m, 2) : 'n/a', 10) + padL(fin(m) ? nf(m * s.c, 2) : 'n/a', 12);
      });
      const stateSuffix = txt(v.state, 'no') === 'yes' ? '  (states: assign (s)/(l)/(g)/(aq) from the experiment)' : '';
      return [
        'Balanced equation:',
        leftText + ' -> ' + rightText + stateSuffix,
        '',
        'Coefficients: ' + res.co.join(' : '),
        '',
        'Atom            Left  Right',
        check.join('\n'),
        '',
        'Molar mass check (g/mol, formula then x coefficient)',
        masses.join('\n'),
        '',
        'Total mass left  = ' + nf(res.left.reduce((s, x) => { const m = molarMass(x.f); return s + (fin(m) ? m * x.c : 0); }, 0), 2) + ' g/mol',
        'Total mass right = ' + nf(res.right.reduce((s, x) => { const m = molarMass(x.f); return s + (fin(m) ? m * x.c : 0); }, 0), 2) + ' g/mol',
        'Smallest whole-number set - mass is conserved by construction.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-chromatography',
    group: GC,
    cat: 'chemistry',
    name: 'Chromatography Rf Calculator',
    desc: 'Rf values, plate number, plate height, selectivity and resolution from a chromatogram.',
    fields: [
      { k: 'tr1', l: 'Retention time peak 1 (min)', t: 'number', v: 5.2 },
      { k: 'tr2', l: 'Retention time peak 2 (min)', t: 'number', v: 6.8 },
      { k: 'w1', l: 'Peak width 1 (min)', t: 'number', v: 0.45 },
      { k: 'w2', l: 'Peak width 2 (min)', t: 'number', v: 0.52 },
      { k: 'front', l: 'Solvent front distance (cm)', t: 'number', v: 8.0 },
      { k: 'spot1', l: 'Spot 1 distance from origin (cm)', t: 'number', v: 2.6 },
      { k: 'spot2', l: 'Spot 2 distance from origin (cm)', t: 'number', v: 4.1 },
      { k: 'len', l: 'Column length (cm)', t: 'number', v: 25 }
    ],
    run: (v) => {
      const tr1 = toNum(v.tr1, 5.2);
      const tr2 = toNum(v.tr2, 6.8);
      const w1 = Math.max(1e-6, toNum(v.w1, 0.45));
      const w2 = Math.max(1e-6, toNum(v.w2, 0.52));
      const front = Math.max(1e-6, toNum(v.front, 8));
      const s1 = toNum(v.spot1, 2.6);
      const s2 = toNum(v.spot2, 4.1);
      const Lcm = Math.max(1e-6, toNum(v.len, 25));
      const rf1 = safeDiv(s1, front);
      const rf2 = safeDiv(s2, front);
      const n1 = 16 * Math.pow(safeDiv(tr1, w1), 2);
      const n2 = 16 * Math.pow(safeDiv(tr2, w2), 2);
      const nAvg = (n1 + n2) / 2;
      const hetpMm = safeDiv(Lcm * 10, nAvg);
      const rs = safeDiv(2 * (tr2 - tr1), w1 + w2);
      const t0 = Math.max(0, tr1 - w1 * 1.5);
      const k1 = safeDiv(tr1 - t0, t0);
      const k2 = safeDiv(tr2 - t0, t0);
      const alpha = safeDiv(k2, k1);
      const verdict = rs >= 1.5 ? 'baseline resolved (Rs >= 1.5)' : rs >= 1 ? 'partially resolved - marginal for quantitation' : 'not resolved - change mobile phase or lengthen the column';
      return [
        'Thin-layer (TLC) data',
        '  Rf spot 1 = ' + nf(s1, 2) + ' / ' + nf(front, 2) + ' = ' + nf(rf1, 3),
        '  Rf spot 2 = ' + nf(s2, 2) + ' / ' + nf(front, 2) + ' = ' + nf(rf2, 3),
        '  ΔRf       = ' + nf(Math.abs(rf1 - rf2), 3),
        '',
        'Column efficiency',
        '  N1 = 16 (tR1/w1)^2 = ' + nf(n1, 0) + ' plates',
        '  N2 = 16 (tR2/w2)^2 = ' + nf(n2, 0) + ' plates',
        '  Mean plate number  = ' + nf(nAvg, 0),
        '  Plate height HETP  = L/N = ' + nf(hetpMm, 3) + ' mm',
        '',
        'Separation quality',
        '  Dead time estimate t0 = ' + nf(t0, 3) + ' min',
        '  k1 = ' + nf(k1, 3) + '   k2 = ' + nf(k2, 3),
        '  Selectivity α = k2/k1 = ' + nf(alpha, 3),
        '  Resolution Rs = 2(tR2 - tR1)/(w1 + w2) = ' + nf(rs, 3),
        '  Verdict: ' + verdict,
        '',
        'Rs can be improved by raising α (solvent strength), raising N (longer or better packed column) or lowering k.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-colligative',
    group: GC,
    cat: 'chemistry',
    name: 'Colligative Properties Calculator',
    desc: 'Boiling point elevation, freezing point depression and osmotic pressure with the van\'t Hoff factor.',
    fields: [
      { k: 'mode', l: 'Property', t: 'select', v: 'bp', opts: [{ v: 'bp', l: 'Boiling point elevation' }, { v: 'fp', l: 'Freezing point depression' }, { v: 'op', l: 'Osmotic pressure' }] },
      { k: 'm', l: 'Molality (mol/kg)', t: 'number', v: 0.5 },
      { k: 'i', l: "van't Hoff factor i", t: 'number', v: 2 },
      { k: 'kb', l: 'Kb (°C kg/mol)', t: 'number', v: 0.512 },
      { k: 'kf', l: 'Kf (°C kg/mol)', t: 'number', v: 1.86 },
      { k: 't0', l: 'Pure solvent boiling or freezing point (°C)', t: 'number', v: 100 },
      { k: 'c', l: 'Molar concentration for osmotic mode (mol/L)', t: 'number', v: 0.1 },
      { k: 'temp', l: 'Temperature for osmotic mode (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const mode = txt(v.mode, 'bp');
      const m = Math.max(0, toNum(v.m, 0.5));
      const i = Math.max(1e-6, toNum(v.i, 2));
      const kb = toNum(v.kb, 0.512);
      const kf = toNum(v.kf, 1.86);
      const t0 = toNum(v.t0, 100);
      const c = Math.max(0, toNum(v.c, 0.1));
      const T = toNum(v.temp, 298.15);
      if (mode === 'op') {
        const pi = i * c * 0.082057 * T;
        const atm = pi;
        return [
          'Osmotic pressure  π = i M R T',
          'i = ' + nf(i, 3) + '   M = ' + nf(c, 4) + ' mol/L   T = ' + nf(T, 2) + ' K',
          'π = ' + nf(atm, 4) + ' atm',
          'π = ' + nf(atm * 101.325, 3) + ' kPa',
          'π = ' + nf(atm * 760, 2) + ' mmHg',
          '',
          'Effective particle concentration i·M = ' + nf(i * c, 4) + ' osmol/L',
          'Reverse osmosis needs an applied pressure above ' + nf(atm, 3) + ' atm.',
          'Isotonic saline (0.9% NaCl, i·M ≈ 0.308 osmol/L) has π ≈ 7.6 atm at 310 K.'
        ].join('\n');
      }
      if (mode === 'fp') {
        const dT = i * kf * m;
        return [
          'Freezing point depression  ΔTf = i · Kf · m',
          'i = ' + nf(i, 3) + '   Kf = ' + nf(kf, 3) + '   m = ' + nf(m, 4),
          'ΔTf = ' + nf(dT, 4) + ' °C',
          '',
          'Freezing point of solution = ' + nf(t0, 2) + ' - ' + nf(dT, 4) + ' = ' + nf(t0 - dT, 4) + ' °C',
          'Osmolality = ' + nf(i * m, 4) + ' osmol/kg',
          'Depression depends only on particle number, not on the identity of the solute.'
        ].join('\n');
      }
      const dT = i * kb * m;
      return [
        'Boiling point elevation  ΔTb = i · Kb · m',
        'i = ' + nf(i, 3) + '   Kb = ' + nf(kb, 3) + '   m = ' + nf(m, 4),
        'ΔTb = ' + nf(dT, 4) + ' °C',
        '',
        'Boiling point of solution = ' + nf(t0, 2) + ' + ' + nf(dT, 4) + ' = ' + nf(t0 + dT, 4) + ' °C',
        'Osmolality = ' + nf(i * m, 4) + ' osmol/kg',
        'For a non-electrolyte use i = 1; for NaCl i approaches 2, CaCl2 approaches 3.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-conductivity',
    group: GC,
    cat: 'chemistry',
    name: 'Conductivity Molar Calculator',
    desc: 'Specific and molar conductivity, cell constant, degree of dissociation and Ka of a weak electrolyte.',
    fields: [
      { k: 'kappa', l: 'Measured conductivity (mS/cm)', t: 'number', v: 1.2 },
      { k: 'c', l: 'Concentration (mol/L)', t: 'number', v: 0.01 },
      { k: 'lim', l: 'Limiting molar conductivity (S cm2/mol)', t: 'number', v: 390.5 },
      { k: 'cell', l: 'Cell constant (1/cm)', t: 'number', v: 1.0 },
      { k: 'res', l: 'Measured resistance (ohm)', t: 'number', v: 833 }
    ],
    run: (v) => {
      const kappa = Math.max(0, toNum(v.kappa, 1.2)) / 1000;
      const c = Math.max(1e-12, toNum(v.c, 0.01));
      const lim = Math.max(1e-9, toNum(v.lim, 390.5));
      const cell = Math.max(1e-9, toNum(v.cell, 1));
      const R = Math.max(1e-9, toNum(v.res, 833));
      const lambda = (1000 * kappa) / c;
      const alpha = clamp(lambda / lim, 0, 1.5);
      const Ka = alpha < 1 ? (c * alpha * alpha) / (1 - alpha) : NaN;
      const crossing = safeDiv(cell, R);
      const molCondSI = lambda / 10000;
      return [
        'Conductivity data',
        '  Specific conductivity κ = ' + nf(kappa, 5) + ' S/cm  = ' + nf(kappa * 1000, 4) + ' mS/cm',
        '  Cell constant G* = ' + nf(cell, 3) + ' 1/cm  ->  G = κ·G* = ' + nf(kappa * cell, 5) + ' S',
        '  Resistance check R = G*/κ = ' + nf(safeDiv(cell, kappa), 3) + ' ohm (entered ' + nf(R, 1) + ')',
        '  Entered R gives κ = G*/R = ' + nf(crossing, 6) + ' S/cm',
        '',
        'Molar conductivity  Λm = 1000κ/c',
        '  Λm = 1000 × ' + nf(kappa, 5) + ' / ' + nf(c, 4) + ' = ' + nf(lambda, 3) + ' S cm2/mol',
        '  Λm (SI) = ' + nf(molCondSI, 5) + ' S m2/mol',
        '  Λm° = ' + nf(lim, 2) + ' S cm2/mol',
        '',
        'Weak electrolyte analysis',
        '  Degree of dissociation α = Λm/Λm° = ' + nf(alpha, 4),
        '  Dissociated fraction = ' + nf(alpha * 100, 2) + ' %',
        '  Ka = cα²/(1-α) = ' + nf(Ka, 4),
        '  Concentration of ions ≈ ' + nf(c * alpha, 5) + ' mol/L',
        '',
        (alpha > 0.9 ? 'Behaviour is close to a strong electrolyte - the Ostwald dilution law is not applicable.' : 'Kohlrausch extrapolation of Λm vs √c would refine Λm° for strong electrolytes.')
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-coordination',
    group: GC,
    cat: 'chemistry',
    name: 'Coordination Compound Tool',
    desc: 'Metal oxidation state, geometry and IUPAC-style name for a coordination complex.',
    fields: [
      { k: 'metal', l: 'Central metal', t: 'select', v: 'Fe', opts: ['Fe', 'Cu', 'Co', 'Ni', 'Cr', 'Ag', 'Zn', 'Pt', 'Al', 'Mn'].map((s) => ({ v: s, l: s })) },
      { k: 'lig', l: 'Ligand', t: 'select', v: 'CN', opts: [{ v: 'CN', l: 'CN- (cyano)' }, { v: 'Cl', l: 'Cl- (chloro)' }, { v: 'OH', l: 'OH- (hydroxo)' }, { v: 'H2O', l: 'H2O (aqua)' }, { v: 'NH3', l: 'NH3 (ammine)' }, { v: 'en', l: 'en (ethylenediamine)' }, { v: 'CO', l: 'CO (carbonyl)' }, { v: 'ox', l: 'ox2- (oxalato)' }] },
      { k: 'n', l: 'Number of ligands', t: 'number', v: 6 },
      { k: 'q', l: 'Overall complex charge', t: 'number', v: -4 }
    ],
    run: (v) => {
      const metal = txt(v.metal, 'Fe');
      const lig = txt(v.lig, 'CN');
      const n = Math.max(1, Math.round(toNum(v.n, 6)));
      const q = toNum(v.q, -4);
      const LIG = { CN: { ch: -1, name: 'cyano', short: 'cyanido' }, Cl: { ch: -1, name: 'chloro', short: 'chlorido' }, OH: { ch: -1, name: 'hydroxo', short: 'hydroxido' }, H2O: { ch: 0, name: 'aqua', short: 'aqua' }, NH3: { ch: 0, name: 'ammine', short: 'ammine' }, en: { ch: 0, name: 'ethylenediamine', short: 'ethylenediamine' }, CO: { ch: 0, name: 'carbonyl', short: 'carbonyl' }, ox: { ch: -2, name: 'oxalato', short: 'oxalato' } };
      const rec = LIG[lig] || LIG.NH3;
      const ox = (q - rec.ch * n) / 1;
      const geom = n === 2 ? 'linear' : n === 3 ? 'trigonal planar' : n === 4 ? 'tetrahedral or square planar (decide from the metal and ligand field)' : n === 5 ? 'trigonal bipyramidal / square pyramidal' : n === 6 ? 'octahedral' : n === 8 ? 'square antiprismatic / cubic' : 'high coordination - see the geometry tables';
      const cn4 = n === 4 ? (lig === 'CN' || lig === 'CO' ? 'square planar is likely for d8 metals' : 'tetrahedral is usual for weak-field ligands') : '';
      const rn = Math.abs(ox);
      const roman = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][rn] || String(rn);
      const sign = ox > 0 ? '+' : ox < 0 ? '-' : '';
      const deg = Math.abs(q) > 1 ? Math.abs(q) : '';
      const suffix = q < 0 ? 'ate' : q > 0 ? 'ium' : '';
      let metalStem = metal.toLowerCase();
      const LATIN = { Fe: 'ferr', Cu: 'cupr', Ag: 'argent', Au: 'aur', Pb: 'plumb', Sn: 'stann', Au3: 'aur' };
      if (q < 0) metalStem = LATIN[metal] || metalStem;
      const ligandPart = (n > 1 ? (lig === 'en' || lig === 'ox' ? 'bis' : lig === 'NH3' ? 'hexa' : '') : '') + rec.name;
      const name = '[' + metal + '(' + lig + ')' + (n > 1 ? n : '') + ']' + (q !== 0 ? (deg + (q < 0 ? '-' : '+')) : '');
      return [
        'Complex: ' + name,
        '',
        'Metal            : ' + metal,
        'Ligand           : ' + rec.name + '  (charge ' + (rec.ch >= 0 ? '+' : '') + rec.ch + ' each)',
        'Coordination no. : ' + n,
        'Complex charge   : ' + (q >= 0 ? '+' : '') + q,
        '',
        'Oxidation state of ' + metal + ':',
        '  q(complex) = q(metal) + n × q(ligand)',
        '  ' + q + ' = x + ' + n + ' × (' + rec.ch + ')',
        '  x = ' + ox + '   ->  ' + metal + ' in the ' + roman + ' oxidation state (' + metal + ' ' + roman + ')',
        '',
        'Geometry         : ' + geom,
        cn4 ? 'Note             : ' + cn4 : 'Note             : geometry follows the coordination number; count lone pairs on the metal for distortions.',
        'Displayed formula: ' + name,
        'Systematic name  : ' + ligandPart + ' ' + metalStem + (suffix ? suffix : '') + '(' + roman + ')',
        '',
        'Charge balance check: ' + ox + ' + ' + n + ' × (' + rec.ch + ') = ' + (ox + n * rec.ch) + ' (should equal ' + q + ')'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-crystal-field',
    group: GC,
    cat: 'chemistry',
    name: 'Crystal Field Splitting Calculator',
    desc: 'CFSE, spin state and magnetic moment for d-electron configurations in octahedral or tetrahedral fields.',
    fields: [
      { k: 'n', l: 'd electrons (0-10)', t: 'number', v: 6 },
      { k: 'geom', l: 'Geometry', t: 'select', v: 'oct', opts: [{ v: 'oct', l: 'Octahedral' }, { v: 'tet', l: 'Tetrahedral' }] },
      { k: 'delta', l: 'Splitting Δo (cm-1)', t: 'number', v: 21000 },
      { k: 'pair', l: 'Pairing energy P (cm-1)', t: 'number', v: 15000 }
    ],
    run: (v) => {
      const n = clamp(Math.round(toNum(v.n, 6)), 0, 10);
      const geom = txt(v.geom, 'oct');
      const delta = Math.max(0, toNum(v.delta, 21000));
      const P = Math.max(0, toNum(v.pair, 15000));
      const oct = geom === 'oct';
      const levels = oct ? [{ nm: 't2g', cap: 6, e: -0.4 }, { nm: 'eg', cap: 4, e: 0.6 }] : [{ nm: 'e', cap: 4, e: -0.6 }, { nm: 't2', cap: 6, e: 0.4 }];
      function fill(highSpin) {
        const occ = levels.map(() => 0);
        let left = n;
        let pairs = 0;
        if (highSpin) {
          for (let k = 0; k < levels.length; k += 1) { const take = Math.min(left, levels[k].cap / 2); occ[k] += take; left -= take; }
          for (let k = 0; k < levels.length; k += 1) { const room = levels[k].cap - occ[k]; const take = Math.min(left, room); occ[k] += take; left -= take; }
        } else {
          for (let k = 0; k < levels.length; k += 1) { const room = levels[k].cap - occ[k]; const take = Math.min(left, room); occ[k] += take; left -= take; }
        }
        let cfse = 0;
        let unpaired = 0;
        levels.forEach((lv, k) => {
          cfse += lv.e * occ[k] * delta;
          const pairsInLevel = Math.max(0, occ[k] - Math.min(occ[k], lv.cap / 2));
          pairs += pairsInLevel;
          unpaired += occ[k] - 2 * pairsInLevel;
        });
        return { occ, cfse, pairs, unpaired };
      }
      const hs = fill(true);
      const ls = fill(false);
      const label = (f) => levels.map((lv, k) => lv.nm + '^' + f.occ[k]).join(' ') + '  (unpaired ' + f.unpaired + ', μ = ' + nf(Math.sqrt(f.unpaired * (f.unpaired + 2)), 2) + ' BM)';
      const chosen = oct ? (ls.cfse + (ls.pairs - hs.pairs) * P < hs.cfse ? ls : hs) : hs;
      const spinOnly = nf(Math.sqrt(chosen.unpaired * (chosen.unpaired + 2)), 2);
      return [
        'd' + n + ' configuration, ' + (oct ? 'octahedral' : 'tetrahedral') + ' field',
        'Δ' + (oct ? 'o' : 't') + ' = ' + nf(delta, 0) + ' cm-1   P = ' + nf(P, 0) + ' cm-1   Δ/P = ' + nf(safeDiv(delta, P), 3),
        '',
        'High-spin fill : ' + label(hs),
        '  CFSE = ' + nf(hs.cfse, 0) + ' cm-1, pairing pairs = ' + hs.pairs,
        'Low-spin fill  : ' + label(ls),
        '  CFSE = ' + nf(ls.cfse, 0) + ' cm-1, pairing pairs = ' + ls.pairs,
        '',
        'Preferred state : ' + (chosen === hs ? 'HIGH SPIN' : 'LOW SPIN') + ' (' + (delta < P ? 'Δ < P, weak field' : 'Δ > P, strong field') + ')',
        'Occupancy      : ' + levels.map((lv, k) => lv.nm + ' = ' + chosen.occ[k] + '/' + lv.cap).join(', '),
        'Spin-only moment μ = √(n(n+2)) = ' + spinOnly + ' BM with n = ' + chosen.unpaired + ' unpaired electrons',
        'CFSE (with pairing term) = ' + nf(chosen.cfse + chosen.pairs * P, 0) + ' cm-1',
        '',
        'Octahedral Δo is roughly 4/9 of tetrahedral Δt for the same metal-ligand pair, so tetrahedral complexes are almost always high spin.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-distillation',
    group: GC,
    cat: 'chemistry',
    name: 'Distillation Stages Calculator',
    desc: 'Fenske minimum stages, material balance and reflux guidance for a binary distillation.',
    fields: [
      { k: 'alpha', l: 'Relative volatility α', t: 'number', v: 2.5 },
      { k: 'xf', l: 'Feed mole fraction xF', t: 'number', v: 0.4 },
      { k: 'xd', l: 'Distillate mole fraction xD', t: 'number', v: 0.95 },
      { k: 'xb', l: 'Bottoms mole fraction xB', t: 'number', v: 0.05 },
      { k: 'f', l: 'Feed rate (kmol/h)', t: 'number', v: 100 }
    ],
    run: (v) => {
      const alpha = Math.max(1.0001, toNum(v.alpha, 2.5));
      const xf = clamp(toNum(v.xf, 0.4), 0.001, 0.999);
      const xd = clamp(toNum(v.xd, 0.95), 0.001, 0.9999);
      const xb = clamp(toNum(v.xb, 0.05), 0.0001, 0.999);
      const F = Math.max(0, toNum(v.f, 100));
      const D = safeDiv(F * (xf - xb), xd - xb);
      const W = F - D;
      const nmin = Math.log((xd / (1 - xd)) * ((1 - xb) / xb)) / Math.log(alpha);
      const xfEff = alpha * xf / (1 + (alpha - 1) * xf);
      const rmin = safeDiv(xd - xfEff, xfEff - xf);
      const r = rmin * 1.3;
      const edibleX = clamp(safeDiv(r - rmin, r + 1), 0, 0.999);
      const edibleY = 0.75 * (1 - Math.pow(edibleX, 0.5668));
      const gill = (nmin + edibleY) / Math.max(1e-9, 1 - edibleY);
      return [
        'Binary distillation, constant relative volatility α = ' + nf(alpha, 3),
        '',
        'Material balance',
        '  D = F(xF - xB)/(xD - xB) = ' + nf(D, 3) + ' kmol/h',
        '  W = F - D                 = ' + nf(W, 3) + ' kmol/h',
        '  Component recovery in distillate = ' + nf(safeDiv(D * xd, F * xf) * 100, 2) + ' %',
        '  Component loss in bottoms        = ' + nf(safeDiv(W * xb, F * xf) * 100, 2) + ' %',
        '',
        'Fenske minimum stages (total reflux)',
        '  Nmin = ln[(xD/(1-xD))((1-xB)/xB)] / ln α = ' + nf(nmin, 3),
        '  Minimum theoretical stages (plate count) ≈ ' + Math.ceil(nmin),
        '',
        'Reflux estimate',
        '  y* at xF = ' + nf(xfEff, 4),
        '  Rmin (pinch at feed) ≈ ' + nf(rmin, 3),
        '  Recommended R = 1.3 Rmin = ' + nf(r, 3),
        '  Gilliland X = (R - Rmin)/(R + 1) = ' + nf(edibleX, 4) + ', Y = 0.75(1 - X^0.5668) = ' + nf(edibleY, 4),
        '  Gilliland shortcut stages ≈ ' + nf(gill, 2) + ' (actual stages ' + Math.ceil(gill) + ')',
        '',
        'Actual stages are larger than Nmin; add an efficiency factor of 0.6-0.8 for real trays.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-edta',
    group: GC,
    cat: 'chemistry',
    name: 'EDTA Titration Calculator',
    desc: 'Complexometric titration: moles of EDTA, metal content, CaCO3 hardness and percent purity.',
    fields: [
      { k: 'medta', l: 'EDTA concentration (mol/L)', t: 'number', v: 0.01 },
      { k: 'vedta', l: 'Titre volume of EDTA (mL)', t: 'number', v: 12.5 },
      { k: 'vsample', l: 'Sample volume (mL)', t: 'number', v: 25 },
      { k: 'mass', l: 'Sample mass for purity (g, 0 = skip)', t: 'number', v: 0 },
      { k: 'analyte', l: 'Report as', t: 'select', v: 'caco3', opts: [{ v: 'caco3', l: 'CaCO3 (100.09)' }, { v: 'ca', l: 'Ca (40.08)' }, { v: 'mg', l: 'Mg (24.305)' }] },
      { k: 'mw', l: 'Molar mass of the analyte (g/mol)', t: 'number', v: 100.09 }
    ],
    run: (v) => {
      const M = Math.max(0, toNum(v.medta, 0.01));
      const Ved = Math.max(0, toNum(v.vedta, 12.5));
      const Vs = Math.max(1e-6, toNum(v.vsample, 25));
      const mass = Math.max(0, toNum(v.mass, 0));
      const analyte = txt(v.analyte, 'caco3');
      const mw = Math.max(1e-6, toNum(v.mw, 100.09));
      const mol = (M * Ved) / 1000;
      const concSample = safeDiv(mol * 1000, Vs);
      const massMg = mol * mw * 1000;
      const ppm = safeDiv(massMg, Vs / 1000);
      const asCaCO3 = mol * 100.09 * 1000 / (Vs / 1000);
      const purity = mass > 0 ? safeDiv(mol * mw, mass) * 100 : NaN;
      const label = analyte === 'ca' ? 'Ca' : analyte === 'mg' ? 'Mg' : 'CaCO3';
      return [
        'Complexometric (EDTA) titration',
        '  c(EDTA) = ' + nf(M, 5) + ' mol/L   V(EDTA) = ' + nf(Ved, 3) + ' mL',
        '  n(EDTA) = cV = ' + nf(mol, 7) + ' mol = ' + nf(mol * 1000, 4) + ' mmol',
        '  Metal : EDTA is 1:1, so n(metal) = ' + nf(mol, 7) + ' mol',
        '',
        'Results',
        '  Molarity of metal in the sample = ' + nf(concSample, 5) + ' mol/L',
        '  Mass of ' + label + ' in the aliquot = ' + nf(massMg, 4) + ' mg',
        '  Water hardness as CaCO3 = ' + nf(asCaCO3, 2) + ' ppm (mg/L)',
        '  Hardness in °dH (German) = ' + nf(asCaCO3 / 17.848, 2),
        '  Hardness in mmol/L CaCO3 = ' + nf(asCaCO3 / 100.09, 4),
        purity >= 0 && fin(purity) ? '  Percent purity = n·MW / sample mass = ' + nf(purity, 2) + ' %' : '  Percent purity: give a sample mass to calculate.',
        '',
        'Requires pH 10 (ammonia buffer) with Eriochrome Black T for Ca + Mg, or pH 12-13 with murexide for Ca only.',
        'Eriochrome Black T end point: wine red -> pure blue.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-electrochem',
    group: GC,
    cat: 'chemistry',
    name: 'Electrochem Nernst Calculator',
    desc: 'Nernst cell potential, Gibbs energy and equilibrium constant for a cell reaction.',
    fields: [
      { k: 'e0', l: 'E°cell (V)', t: 'number', v: 1.1 },
      { k: 'n', l: 'Electrons transferred n', t: 'number', v: 2 },
      { k: 'q', l: 'Reaction quotient Q', t: 'number', v: 0.01 },
      { k: 'temp', l: 'Temperature (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const e0 = toNum(v.e0, 1.1);
      const n = Math.max(1, toNum(v.n, 2));
      const Q = Math.max(1e-30, toNum(v.q, 0.01));
      const T = Math.max(1, toNum(v.temp, 298.15));
      const F = 96485;
      const R = 8.314;
      const slope = (R * T) / (n * F) * Math.log(10);
      const e = e0 - ((R * T) / (n * F)) * Math.log(Q);
      const dG = -n * F * e / 1000;
      const dG0 = -n * F * e0 / 1000;
      const K = Math.exp((n * F * e0) / (R * T));
      return [
        'Nernst equation: E = E° - (RT/nF) ln Q',
        'E° = ' + nf(e0, 4) + ' V   n = ' + nf(n, 0) + '   Q = ' + nf(Q, 5) + '   T = ' + nf(T, 2) + ' K',
        '',
        '  (RT/nF) ln Q = ' + nf(((R * T) / (n * F)) * Math.log(Q), 5) + ' V',
        '  2.303RT/nF  = ' + nf(slope, 5) + ' V per decade',
        '',
        'E(cell)   = ' + nf(e, 5) + ' V',
        'ΔG        = -nFE = ' + nf(dG, 2) + ' kJ/mol',
        'ΔG°       = -nFE° = ' + nf(dG0, 2) + ' kJ/mol',
        'K         = exp(nFE°/RT) = ' + (K > 1e15 ? K.toExponential(3) : nf(K, 5)),
        '',
        'Direction: the cell as written is ' + (e > 0 ? 'spontaneous' : 'non-spontaneous') + ' (E ' + (e > 0 ? '>' : '<') + ' 0),',
        'so electrons flow from the anode (oxidation, lower E°) to the cathode (reduction, higher E°).',
        'At 298 K the practical shortcut is E = E° - (0.0592/n) log Q.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-electrode-reactions',
    group: GC,
    cat: 'chemistry',
    name: 'Electrode Reactions Potential Tool',
    desc: 'Half-reaction potentials at non-standard concentration via the Nernst equation.',
    fields: [
      { k: 'couple', l: 'Redox couple', t: 'select', v: 'Cu2+', opts: Object.keys(E0).map((k) => ({ v: k, l: k })) },
      { k: 'conc', l: 'Ion concentration (mol/L)', t: 'number', v: 0.1 },
      { k: 'temp', l: 'Temperature (K)', t: 'number', v: 298.15 },
      { k: 'role', l: 'Electrode role', t: 'select', v: 'cathode', opts: [{ v: 'cathode', l: 'cathode (reduction)' }, { v: 'anode', l: 'anode (oxidation)' }] }
    ],
    run: (v) => {
      const cp = txt(v.couple, 'Cu2+');
      if (E0[cp] == null) return 'Choose a couple from the list: ' + Object.keys(E0).join(', ');
      const c = Math.max(1e-12, toNum(v.conc, 0.1));
      const T = Math.max(1, toNum(v.temp, 298.15));
      const role = txt(v.role, 'cathode');
      const n = Math.max(1, Math.abs(chargeOfIon(cp)) || 1);
      const e0 = E0[cp];
      const metal = ionSymbol(cp);
      const isNonmetal = ['I2', 'Br2', 'Cl2', 'F2'].indexOf(cp) >= 0;
      const eRed = isNonmetal ? e0 - (8.314 * T / (n * 96485)) * Math.log(1 / c) : e0 - (8.314 * T / (n * 96485)) * Math.log(1 / c);
      const eOx = -eRed;
      const used = role === 'anode' ? eOx : eRed;
      const half = isNonmetal
        ? cp + ' + ' + n + 'e- -> 2' + metal + '-   (E° = ' + nf(e0, 2) + ' V)'
        : cp + ' + ' + n + 'e- -> ' + metal + '(s)   (E° = ' + nf(e0, 2) + ' V)';
      return [
        'Half-reaction: ' + half,
        'Standard potential E° = ' + nf(e0, 2) + ' V   n = ' + n,
        'Concentration = ' + nf(c, 5) + ' mol/L   T = ' + nf(T, 2) + ' K',
        '',
        'Nernst shift: E = E° - (2.303RT/nF) log(1/[ion])',
        '  RT/nF ln(1/c) term = ' + nf((8.314 * T / (n * 96485)) * Math.log(1 / c), 5) + ' V',
        '',
        'Reduction potential  E(red) = ' + nf(eRed, 4) + ' V',
        'Oxidation potential  E(ox)  = ' + nf(eOx, 4) + ' V',
        'As the ' + role + ': ' + (role === 'anode' ? 'oxidation, E = ' + nf(eOx, 4) + ' V' : 'reduction, E = ' + nf(eRed, 4) + ' V'),
        '',
        'Diluting the ion makes the reduction potential ' + (eRed < e0 ? 'more negative' : 'more positive') + ' (Le Chatelier on the half cell).',
        'An electrode with a more positive reduction potential tends to act as the cathode.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-enzyme-kinetics',
    group: GC,
    cat: 'chemistry',
    name: 'Enzyme Kinetics Calculator',
    desc: 'Michaelis-Menten velocity, apparent constants under inhibition, kcat and catalytic efficiency.',
    fields: [
      { k: 'vmax', l: 'Vmax (µmol/min)', t: 'number', v: 120 },
      { k: 'km', l: 'Km (mM)', t: 'number', v: 2.5 },
      { k: 's', l: 'Substrate [S] (mM)', t: 'number', v: 5 },
      { k: 'i', l: 'Inhibitor [I] (mM)', t: 'number', v: 0 },
      { k: 'ki', l: 'Ki (mM)', t: 'number', v: 1 },
      { k: 'mode', l: 'Inhibition type', t: 'select', v: 'none', opts: [{ v: 'none', l: 'none' }, { v: 'comp', l: 'competitive' }, { v: 'non', l: 'non-competitive' }, { v: 'uncomp', l: 'uncompetitive' }] },
      { k: 'et', l: 'Total enzyme (µM, 0 = skip)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const Vmax = Math.max(1e-9, toNum(v.vmax, 120));
      const Km = Math.max(1e-9, toNum(v.km, 2.5));
      const S = Math.max(1e-9, toNum(v.s, 5));
      const I = Math.max(0, toNum(v.i, 0));
      const Ki = Math.max(1e-9, toNum(v.ki, 1));
      const mode = txt(v.mode, 'none');
      const Et = Math.max(0, toNum(v.et, 0));
      const factor = I > 0 ? 1 + I / Ki : 1;
      let vmaxApp = Vmax;
      let kmApp = Km;
      if (mode === 'comp') kmApp = Km * factor;
      else if (mode === 'non') vmaxApp = Vmax / factor;
      else if (mode === 'uncomp') { vmaxApp = Vmax / factor; kmApp = Km / factor; }
      const velocity = (vmaxApp * S) / (kmApp + S);
      const frac = velocity / Vmax;
      const lbSlope = kmApp / vmaxApp;
      const lbIntercept = 1 / vmaxApp;
      const kcat = Et > 0 ? Vmax / Et : NaN;
      const eff = Et > 0 ? velocity / Et / S * 1000 : NaN;
      return [
        'Michaelis-Menten: v = Vmax[S] / (Km + [S])',
        'Vmax = ' + nf(Vmax, 3) + ' µmol/min   Km = ' + nf(Km, 4) + ' mM   [S] = ' + nf(S, 4) + ' mM',
        'Inhibition: ' + mode + '   [I] = ' + nf(I, 4) + ' mM   Ki = ' + nf(Ki, 4) + ' mM   factor (1+[I]/Ki) = ' + nf(factor, 4),
        '',
        'Apparent constants',
        '  Vmax(app) = ' + nf(vmaxApp, 3) + ' µmol/min',
        '  Km(app)   = ' + nf(kmApp, 4) + ' mM',
        '',
        'Velocity v      = ' + nf(velocity, 4) + ' µmol/min',
        'Fraction of Vmax= ' + nf(frac * 100, 2) + ' %',
        'Saturation [S]/Km = ' + nf(S / kmApp, 3),
        'Lineweaver-Burk: 1/v = ' + nf(1 / velocity, 5) + '   slope = ' + nf(lbSlope, 5) + '   intercept = ' + nf(lbIntercept, 5),
        kcat > 0 ? 'kcat = Vmax/[E]t = ' + nf(kcat, 4) + ' min-1' : 'kcat: supply total enzyme concentration to calculate.',
        eff > 0 ? 'Catalytic efficiency kcat/Km = ' + nf(kcat / Km, 4) + ' mM-1 min-1' : 'Catalytic efficiency needs [E]t.',
        '',
        'Diagnostic: competitive raises Km only, non-competitive lowers Vmax only, uncompetitive lowers both.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-extraction',
    group: GC,
    cat: 'chemistry',
    name: 'Extraction Partition Calculator',
    desc: 'Partition coefficient and the gain from multiple small extractions versus one large one.',
    fields: [
      { k: 'k', l: 'Partition coefficient K = [org]/[aq]', t: 'number', v: 8 },
      { k: 'vaq', l: 'Volume of aqueous phase (mL)', t: 'number', v: 100 },
      { k: 'vorg', l: 'Volume of organic phase per extraction (mL)', t: 'number', v: 25 },
      { k: 'n', l: 'Number of extractions', t: 'number', v: 3 },
      { k: 'mass', l: 'Solute mass to extract (g)', t: 'number', v: 2 }
    ],
    run: (v) => {
      const K = Math.max(1e-9, toNum(v.k, 8));
      const Vaq = Math.max(1e-9, toNum(v.vaq, 100));
      const Vorg = Math.max(1e-9, toNum(v.vorg, 25));
      const n = clamp(Math.round(toNum(v.n, 3)), 1, 50);
      const m0 = Math.max(0, toNum(v.mass, 2));
      const qOne = Vaq / (Vaq + K * Vorg);
      const qN = Math.pow(qOne, n);
      const oneBig = Vaq / (Vaq + K * Vorg * n);
      const rowsOut = [];
      let remaining = m0;
      for (let i = 1; i <= n; i += 1) {
        const before = remaining;
        remaining = remaining * qOne;
        rowsOut.push(padR('  Extraction ' + i, 16) + padL(nf(before, 4), 10) + padL(nf(before - remaining, 4), 12) + padL(nf(remaining, 4), 12));
      }
      return [
        'Partition coefficient K = ' + nf(K, 3) + '   V(aq) = ' + nf(Vaq, 2) + ' mL   V(org) = ' + nf(Vorg, 2) + ' mL each',
        'Fraction left in water after one extraction q = Vaq/(Vaq + K·Vorg) = ' + nf(qOne, 5),
        '',
        'After n = ' + n + ' extractions:',
        '  Fraction remaining = q^n = ' + nf(qN, 6),
        '  Percent extracted   = ' + nf((1 - qN) * 100, 3) + ' %',
        '  Mass extracted      = ' + nf(m0 * (1 - qN), 5) + ' g of ' + nf(m0, 4) + ' g',
        '',
        'Comparison',
        '  One extraction with ' + nf(Vorg * n, 2) + ' mL: ' + nf((1 - oneBig) * 100, 3) + ' % extracted',
        '  ' + n + ' extractions of ' + nf(Vorg, 2) + ' mL: ' + nf((1 - qN) * 100, 3) + ' % extracted',
        '  Gain from splitting = ' + nf(((1 - qN) - (1 - oneBig)) * 100, 3) + ' percentage points',
        '',
        'Step-by-step (g in each phase)',
        padR('  Step', 16) + padL('before', 10) + padL('extracted', 12) + padL('left', 12),
        rowsOut.join('\n'),
        '',
        'Many small portions always beat one large portion because the residual follows q^n.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-gas-law',
    group: GC,
    cat: 'chemistry',
    name: 'Gas Law Calculator',
    desc: 'Solve the ideal gas law for any one variable and compare with a van der Waals estimate.',
    fields: [
      { k: 'solve', l: 'Solve for', t: 'select', v: 'V', opts: [{ v: 'P', l: 'pressure P' }, { v: 'V', l: 'volume V' }, { v: 'n', l: 'moles n' }, { v: 'T', l: 'temperature T' }] },
      { k: 'p', l: 'Pressure (atm)', t: 'number', v: 1 },
      { k: 'v', l: 'Volume (L)', t: 'number', v: 22.414 },
      { k: 'n', l: 'Moles (mol)', t: 'number', v: 1 },
      { k: 't', l: 'Temperature (K)', t: 'number', v: 273.15 },
      { k: 'a', l: 'van der Waals a (L2 atm/mol2)', t: 'number', v: 0 },
      { k: 'b', l: 'van der Waals b (L/mol)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const R = 0.082057;
      const solve = txt(v.solve, 'V');
      const P = Math.max(1e-12, toNum(v.p, 1));
      const V = Math.max(1e-12, toNum(v.v, 22.414));
      const n = Math.max(1e-12, toNum(v.n, 1));
      const T = Math.max(1e-6, toNum(v.t, 273.15));
      const a = Math.max(0, toNum(v.a, 0));
      const b = Math.max(0, toNum(v.b, 0));
      let res = 0;
      let label = '';
      if (solve === 'P') { res = (n * R * T) / V; label = 'P = nRT/V = ' + nf(res, 4) + ' atm'; }
      else if (solve === 'V') { res = (n * R * T) / P; label = 'V = nRT/P = ' + nf(res, 4) + ' L'; }
      else if (solve === 'n') { res = (P * V) / (R * T); label = 'n = PV/RT = ' + nf(res, 5) + ' mol'; }
      else { res = (P * V) / (n * R); label = 'T = PV/nR = ' + nf(res, 4) + ' K'; }
      const dens = (P * 1) / (R * T);
      let vdw = 'van der Waals: supply a and b to compare.';
      if (a > 0 && b > 0) {
        if (solve === 'P') {
          const pv = (n * R * T) / (V - n * b) - (a * n * n) / (V * V);
          vdw = 'van der Waals pressure = ' + nf(pv, 4) + ' atm (ideal ' + nf((n * R * T) / V, 4) + ' atm, deviation ' + nf(((pv / ((n * R * T) / V)) - 1) * 100, 2) + ' %)';
        } else if (solve === 'V') {
          let lo = n * b + 1e-6;
          let hi = 10000;
          for (let i = 0; i < 200; i += 1) {
            const mid = (lo + hi) / 2;
            const f = (n * R * T) / (mid - n * b) - (a * n * n) / (mid * mid) - P;
            if (f > 0) lo = mid; else hi = mid;
          }
          const vv = (lo + hi) / 2;
          vdw = 'van der Waals volume = ' + nf(vv, 4) + ' L (ideal ' + nf(V, 4) + ' L, compression Z = ' + nf(vv / V, 4) + ')';
        } else {
          vdw = 'For P and V modes the van der Waals correction is reported directly; other modes show the ideal value.';
        }
      }
      return [
        'Ideal gas law: PV = nRT,  R = ' + nf(R, 6) + ' L·atm/(mol·K)',
        'Given P = ' + nf(P, 4) + ' atm, V = ' + nf(V, 4) + ' L, n = ' + nf(n, 4) + ' mol, T = ' + nf(T, 2) + ' K',
        '',
        'Result: ' + label,
        'Standard molar volume check: 22.414 L at 273.15 K and 1 atm.',
        'Mole density at the given T, P = ' + nf(dens, 6) + ' mol/L',
        'Compressibility factor Z = PV/nRT = ' + nf((P * V) / (n * R * T), 5),
        '',
        vdw,
        'Note: for solve-for-P or solve-for-V the other two inputs are used exactly as entered; for n and T the same applies.'
      ].join('\n');
    }
  });

  const INDICATORS = [
    { n: 'Methyl violet', lo: 0.0, hi: 1.6, acid: 'yellow', base: 'blue' },
    { n: 'Thymol blue (acid)', lo: 1.2, hi: 2.8, acid: 'red', base: 'yellow' },
    { n: 'Methyl orange', lo: 3.1, hi: 4.4, acid: 'red', base: 'yellow' },
    { n: 'Bromophenol blue', lo: 3.0, hi: 4.6, acid: 'yellow', base: 'blue' },
    { n: 'Methyl red', lo: 4.4, hi: 6.2, acid: 'red', base: 'yellow' },
    { n: 'Bromocresol purple', lo: 5.2, hi: 6.8, acid: 'yellow', base: 'purple' },
    { n: 'Bromothymol blue', lo: 6.0, hi: 7.6, acid: 'yellow', base: 'blue' },
    { n: 'Phenol red', lo: 6.8, hi: 8.2, acid: 'yellow', base: 'red' },
    { n: 'Thymol blue (base)', lo: 8.0, hi: 9.6, acid: 'yellow', base: 'blue' },
    { n: 'Phenolphthalein', lo: 8.3, hi: 10.0, acid: 'colourless', base: 'pink' },
    { n: 'Alizarin yellow R', lo: 10.1, hi: 12.0, acid: 'yellow', base: 'red' }
  ];

  add({
    id: 'b17-qt-chemistry-indicator',
    group: GC,
    cat: 'chemistry',
    name: 'Indicator Choice Tool',
    desc: 'Pick a pH indicator for a titration and see the colour ratio at a given pH.',
    fields: [
      { k: 'ph', l: 'Solution pH at the equivalence point', t: 'number', v: 7.0 },
      { k: 'type', l: 'Titration type', t: 'select', v: 'sasb', opts: [{ v: 'sasb', l: 'strong acid / strong base' }, { v: 'wasb', l: 'weak acid / strong base' }, { v: 'sawb', l: 'strong acid / weak base' }] },
      { k: 'pka', l: 'pKa of the indicator (for ratio)', t: 'number', v: 9.1 }
    ],
    run: (v) => {
      const ph = toNum(v.ph, 7);
      const type = txt(v.type, 'sasb');
      const pka = toNum(v.pka, 9.1);
      const matches = INDICATORS.filter((x) => ph >= x.lo - 0.3 && ph <= x.hi + 0.3);
      const recommend = type === 'sasb' ? ['Bromothymol blue', 'Phenol red'] : type === 'wasb' ? ['Phenolphthalein', 'Thymol blue (base)'] : ['Methyl orange', 'Methyl red'];
      const ratioBase = Math.pow(10, ph - pka);
      const ratioAcid = 1 / ratioBase;
      const colour = ratioBase > 10 ? 'base colour dominates (>90 %)' : ratioBase < 0.1 ? 'acid colour dominates (>90 %)' : 'intermediate / transition colour';
      const table = INDICATORS.map((x) => padR('  ' + x.n, 24) + padR(nf(x.lo, 1) + '-' + nf(x.hi, 1), 10) + padR(x.acid + ' / ' + x.base, 24) + (ph >= x.lo && ph <= x.hi ? '<== changes here' : '')).join('\n');
      return [
        'Equivalence pH = ' + nf(ph, 2) + '   titration type: ' + (type === 'sasb' ? 'strong acid + strong base' : type === 'wasb' ? 'weak acid + strong base' : 'strong acid + weak base'),
        '',
        'Recommended indicators: ' + recommend.join(' or '),
        'Reasoning: the indicator range must straddle the steep part of the titration curve '
          + (type === 'sasb' ? '(pH 3-10, jump is huge at pH 7).' : type === 'wasb' ? '(equivalence pH 8-9 due to hydrolysis of the conjugate base).' : '(equivalence pH 3-5 due to hydrolysis of the conjugate acid).'),
        '',
        'Indicators that change near pH ' + nf(ph, 2) + ':',
        matches.length ? matches.map((x) => '  ' + x.n + '  (' + nf(x.lo, 1) + '-' + nf(x.hi, 1) + ', ' + x.acid + ' -> ' + x.base + ')').join('\n') : '  none in the table change within 0.3 units of this pH',
        '',
        'Colour ratio for the chosen indicator (pKa ' + nf(pka, 2) + ')',
        '  [In-]/[HIn] = 10^(pH-pKa) = ' + nf(ratioBase, 4),
        '  acid form fraction = ' + nf(ratioAcid / (1 + ratioAcid) * 100, 2) + ' %',
        '  ' + colour,
        '',
        'Reference table',
        padR('  Indicator', 24) + padR('Range', 10) + padR('Colours', 24) + 'At this pH',
        table
      ].join('\n');
    }
  });

  const IONS = {
    cations: {
      'Na+': { ch: 1, n: 'sodium', sym: 'Na' },
      'K+': { ch: 1, n: 'potassium', sym: 'K' },
      'NH4+': { ch: 1, n: 'ammonium', sym: 'NH4' },
      'H+': { ch: 1, n: 'hydrogen', sym: 'H' },
      'Ag+': { ch: 1, n: 'silver', sym: 'Ag' },
      'Mg2+': { ch: 2, n: 'magnesium', sym: 'Mg' },
      'Ca2+': { ch: 2, n: 'calcium', sym: 'Ca' },
      'Ba2+': { ch: 2, n: 'barium', sym: 'Ba' },
      'Zn2+': { ch: 2, n: 'zinc', sym: 'Zn' },
      'Fe2+': { ch: 2, n: 'iron(II)', sym: 'Fe' },
      'Cu2+': { ch: 2, n: 'copper(II)', sym: 'Cu' },
      'Pb2+': { ch: 2, n: 'lead(II)', sym: 'Pb' },
      'Al3+': { ch: 3, n: 'aluminium', sym: 'Al' },
      'Fe3+': { ch: 3, n: 'iron(III)', sym: 'Fe' }
    },
    anions: {
      'Cl-': { ch: 1, n: 'chloride', poly: false, sym: 'Cl' },
      'Br-': { ch: 1, n: 'bromide', poly: false, sym: 'Br' },
      'I-': { ch: 1, n: 'iodide', poly: false, sym: 'I' },
      'OH-': { ch: 1, n: 'hydroxide', poly: true, sym: 'OH' },
      'NO3-': { ch: 1, n: 'nitrate', poly: true, sym: 'NO3' },
      'HCO3-': { ch: 1, n: 'hydrogencarbonate', poly: true, sym: 'HCO3' },
      'CH3COO-': { ch: 1, n: 'ethanoate', poly: true, sym: 'CH3COO' },
      'MnO4-': { ch: 1, n: 'permanganate', poly: true, sym: 'MnO4' },
      'SO4 2-': { ch: 2, n: 'sulfate', poly: true, sym: 'SO4' },
      'CO3 2-': { ch: 2, n: 'carbonate', poly: true, sym: 'CO3' },
      'S 2-': { ch: 2, n: 'sulfide', poly: false, sym: 'S' },
      'Cr2O7 2-': { ch: 2, n: 'dichromate', poly: true, sym: 'Cr2O7' },
      'PO4 3-': { ch: 3, n: 'phosphate', poly: true, sym: 'PO4' }
    }
  };

  add({
    id: 'b17-qt-chemistry-ionic-compound',
    group: GC,
    cat: 'chemistry',
    name: 'Ionic Compound Formula Tool',
    desc: 'Charge-balanced formula, name and molar mass from a cation and an anion.',
    fields: [
      { k: 'cation', l: 'Cation', t: 'select', v: 'Al3+', opts: Object.keys(IONS.cations).map((k) => ({ v: k, l: k + ' (' + IONS.cations[k].n + ')' })) },
      { k: 'anion', l: 'Anion', t: 'select', v: 'SO4 2-', opts: Object.keys(IONS.anions).map((k) => ({ v: k, l: k + ' (' + IONS.anions[k].n + ')' })) }
    ],
    run: (v) => {
      const cat = txt(v.cation, 'Al3+');
      const an = txt(v.anion, 'SO4 2-');
      const cRec = IONS.cations[cat];
      const aRec = IONS.anions[an];
      if (!cRec || !aRec) return 'Pick a cation and an anion from the lists.';
      const lcm = (cRec.ch * aRec.ch) / gcd(cRec.ch, aRec.ch);
      const nCat = lcm / cRec.ch;
      const nAn = lcm / aRec.ch;
      const catSym = cRec.sym;
      const anSym = aRec.sym;
      const anPart = (aRec.poly && nAn > 1) ? '(' + anSym + ')' + nAn : anSym + (nAn > 1 ? nAn : '');
      const formula = catSym + (nCat > 1 ? nCat : '') + anPart;
      const mm = molarMass(formula);
      const catPart = (nCat > 1 ? (['di', 'tri', 'tetra', 'penta', 'hexa'][nCat - 2] || '') : '') + cRec.n;
      const anPartName = (nAn > 1 ? (['di', 'tri', 'tetra', 'penta', 'hexa'][nAn - 2] || '') : '') + aRec.n;
      return [
        'Ions: ' + catSym + (cRec.ch > 1 ? cRec.ch : '') + '+ and ' + anSym + (aRec.ch > 1 ? aRec.ch : '') + '-',
        '',
        'Charge balance',
        '  cation charge × count = +' + cRec.ch + ' × ' + nCat + ' = +' + cRec.ch * nCat,
        '  anion charge × count  = -' + aRec.ch + ' × ' + nAn + ' = -' + aRec.ch * nAn,
        '  net charge = 0',
        '',
        'Formula    : ' + formula,
        'Name       : ' + catPart + ' ' + anPartName,
        'Molar mass : ' + nf(mm, 3) + ' g/mol',
        'Moles in 1 g = ' + nf(1000 / mm, 4) + ' mmol',
        '',
        'Atoms per formula unit: ' + Object.keys(parseFormula(formula)).map((k) => k + ' ' + parseFormula(formula)[k]).join(', '),
        'For ' + nf(100 / mm, 4) + ' mol you need ' + nf(100 / mm * mm / 1000, 4) + ' kg; scale any mass with n = m/M.'
      ].join('\n');
    }
  });

  const IR = [
    { lo: 3200, hi: 3600, g: 'O-H stretch (alcohol, phenol)', i: 'strong, broad' },
    { lo: 2500, hi: 3300, g: 'O-H stretch (carboxylic acid)', i: 'very broad' },
    { lo: 3300, hi: 3500, g: 'N-H stretch (amine, amide)', i: 'medium, 1-2 bands' },
    { lo: 2850, hi: 2960, g: 'C-H stretch (alkane sp3)', i: 'strong' },
    { lo: 3000, hi: 3100, g: 'C-H stretch (alkene / aromatic sp2)', i: 'medium' },
    { lo: 3300, hi: 3330, g: 'C-H stretch (terminal alkyne sp)', i: 'sharp, strong' },
    { lo: 2700, hi: 2830, g: 'C-H stretch (aldehyde, Fermi doublet)', i: 'weak, two bands' },
    { lo: 2210, hi: 2260, g: 'C≡N stretch (nitrile)', i: 'medium, sharp' },
    { lo: 2100, hi: 2260, g: 'C≡C stretch (alkyne)', i: 'weak to absent if symmetric' },
    { lo: 1680, hi: 1750, g: 'C=O stretch (ketone)', i: 'strong' },
    { lo: 1700, hi: 1725, g: 'C=O stretch (carboxylic acid)', i: 'strong' },
    { lo: 1735, hi: 1750, g: 'C=O stretch (ester)', i: 'strong' },
    { lo: 1630, hi: 1690, g: 'C=O stretch (amide, Amide I)', i: 'strong' },
    { lo: 1720, hi: 1740, g: 'C=O stretch (aldehyde)', i: 'strong' },
    { lo: 1600, hi: 1680, g: 'C=C stretch (alkene)', i: 'medium to weak' },
    { lo: 1450, hi: 1600, g: 'C=C stretch (aromatic ring)', i: 'medium, 3-4 bands' },
    { lo: 1500, hi: 1560, g: 'N-O stretch (nitro, asymmetric)', i: 'strong' },
    { lo: 1335, hi: 1370, g: 'N-O stretch (nitro, symmetric)', i: 'strong' },
    { lo: 1000, hi: 1300, g: 'C-O stretch (alcohol, ether, ester)', i: 'strong' },
    { lo: 1030, hi: 1070, g: 'S=O stretch (sulfoxide)', i: 'strong' },
    { lo: 690, hi: 900, g: 'C-H out-of-plane bend (aromatic)', i: 'strong, pattern gives substitution' },
    { lo: 600, hi: 800, g: 'C-Cl stretch', i: 'medium' },
    { lo: 500, hi: 600, g: 'C-Br stretch', i: 'medium' }
  ];

  add({
    id: 'b17-qt-chemistry-ir-table',
    group: GC,
    cat: 'chemistry',
    name: 'IR Table Lookup Tool',
    desc: 'Assign functional groups from an IR wavenumber or list the whole correlation table.',
    fields: [
      { k: 'wn', l: 'Wavenumber (cm-1)', t: 'number', v: 1710 },
      { k: 'tol', l: 'Match tolerance (cm-1)', t: 'number', v: 20 },
      { k: 'mode', l: 'Mode', t: 'select', v: 'lookup', opts: [{ v: 'lookup', l: 'assign this band' }, { v: 'table', l: 'full correlation table' }] }
    ],
    run: (v) => {
      const wn = toNum(v.wn, 1710);
      const tol = Math.max(0, toNum(v.tol, 20));
      const mode = txt(v.mode, 'lookup');
      if (mode === 'table') {
        return ['IR correlation table (cm-1)', padR('  Range', 16) + padR('Assignment', 42) + 'Intensity', IR.map((r) => padR('  ' + r.lo + '-' + r.hi, 16) + padR(r.g, 42) + r.i).join('\n')].join('\n');
      }
      const hits = IR.filter((r) => wn >= r.lo - tol && wn <= r.hi + tol);
      const nearest = IR.slice().sort((a, b) => {
        const da = wn < a.lo ? a.lo - wn : wn > a.hi ? wn - a.hi : 0;
        const db = wn < b.lo ? b.lo - wn : wn > b.hi ? wn - b.hi : 0;
        return da - db;
      }).slice(0, 3);
      return [
        'Wavenumber ' + nf(wn, 0) + ' cm-1  (tolerance ±' + nf(tol, 0) + ')',
        '',
        hits.length ? 'Assignments in range:' : 'No exact range match; closest assignments:',
        (hits.length ? hits : nearest).map((r) => '  ' + padR(r.lo + '-' + r.hi, 12) + padR(r.g, 44) + r.i).join('\n'),
        '',
        'Region: ' + (wn > 1500 ? 'functional group region (4000-1500) - most diagnostic stretches live here.' : 'fingerprint region (<1500) - useful for identification by comparison, not for single-group assignment.'),
        'Wavenumber to wavelength: ' + nf(10000 / wn, 3) + ' µm',
        'Wavenumber to energy: ' + nf(wn * 0.0001196, 4) + ' eV per photon',
        '',
        'Reminder: carbonyl bands move up with electron-withdrawing groups and down with conjugation or hydrogen bonding.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-isomers',
    group: GC,
    cat: 'chemistry',
    name: 'Isomers Counter Tool',
    desc: 'Degree of unsaturation from a molecular formula and structural isomer counts for alkanes.',
    fields: [
      { k: 'c', l: 'Carbon atoms', t: 'number', v: 5 },
      { k: 'h', l: 'Hydrogen atoms', t: 'number', v: 12 },
      { k: 'n', l: 'Nitrogen atoms', t: 'number', v: 0 },
      { k: 'x', l: 'Halogen atoms', t: 'number', v: 0 }
    ],
    run: (v) => {
      const C = Math.max(0, Math.round(toNum(v.c, 5)));
      const H = Math.max(0, Math.round(toNum(v.h, 12)));
      const N = Math.max(0, Math.round(toNum(v.n, 0)));
      const X = Math.max(0, Math.round(toNum(v.x, 0)));
      const dbe = (2 * C + 2 + N - H - X) / 2;
      const alkaneCount = [0, 1, 1, 1, 2, 3, 5, 9, 18, 35, 75, 159, 355, 802, 1858];
      const isAlkane = N === 0 && X === 0 && H === 2 * C + 2;
      const rings = dbe >= 0 && isAlkane ? 0 : Math.max(0, dbe);
      const formula = 'C' + C + (H ? 'H' + H : '') + (N ? 'N' + N : '') + (X ? 'X' + X : '');
      const options = [];
      if (dbe >= 0) {
        for (let pi = 0; pi <= Math.floor(dbe); pi += 1) {
          const ring = dbe - pi;
          options.push('  ' + pi + ' double bond(s) + ' + ring + ' ring(s)');
        }
      }
      return [
        'Formula ' + formula + '  (C' + C + 'H' + H + (N ? 'N' + N : '') + (X ? 'X' + X : '') + ')',
        'Degree of unsaturation = (2C + 2 + N - H - X)/2',
        '  = (2×' + C + ' + 2 + ' + N + ' - ' + H + ' - ' + X + ')/2 = ' + nf(dbe, 1),
        '',
        dbe < 0 ? 'Impossible formula: too many hydrogens for the carbon count.' : 'Each unit of unsaturation is one ring or one extra bond.',
        '',
        'Possible structural features:',
        options.length ? options.join('\n') : '  none (fully saturated acyclic)',
        '',
        isAlkane ? 'Straight-chain alkane family: C' + C + 'H' + (2 * C + 2) : 'Not an acyclic alkane.',
        'Constitutional (structural) isomers of the alkane C' + C + 'H' + (2 * C + 2) + ' = ' + (alkaneCount[C] != null && C > 0 ? alkaneCount[C] : 'beyond the table (n > 14)'),
        isAlkane && C > 0 && alkaneCount[C] != null ? 'That count excludes stereoisomers; including enantiomers the number is larger for n >= 7.' : '',
        'Molar mass of C' + C + 'H' + H + ' = ' + nf(12.011 * C + 1.008 * H + 14.007 * N + 35.45 * X, 3) + ' g/mol'
      ].filter((s) => s !== '').join('\n');
    }
  });

  const MONO = { H: 1.00783, C: 12.0, N: 14.00307, O: 15.99491, F: 18.9984, P: 30.97376, S: 31.97207, Cl: 34.96885, Br: 78.91834, I: 126.90447, Na: 22.98977, K: 38.96371, Mg: 23.98504, Ca: 39.96259 };
  const ISO = {
    C: [{ d: 0, p: 0.9893 }, { d: 1, p: 0.0107 }],
    H: [{ d: 0, p: 0.999885 }, { d: 1, p: 0.000115 }],
    N: [{ d: 0, p: 0.99636 }, { d: 1, p: 0.00364 }],
    O: [{ d: 0, p: 0.99757 }, { d: 1, p: 0.00038 }, { d: 2, p: 0.00205 }],
    S: [{ d: 0, p: 0.9499 }, { d: 1, p: 0.0075 }, { d: 2, p: 0.0425 }],
    Cl: [{ d: 0, p: 0.7576 }, { d: 2, p: 0.2424 }],
    Br: [{ d: 0, p: 0.5069 }, { d: 2, p: 0.4931 }],
    F: [{ d: 0, p: 1 }],
    I: [{ d: 0, p: 1 }],
    P: [{ d: 0, p: 1 }]
  };

  add({
    id: 'b17-qt-chemistry-isotope-pattern',
    group: GC,
    cat: 'chemistry',
    name: 'Isotope Pattern Calculator',
    desc: 'Nominal M, M+1, M+2 isotope intensities for an element or a whole molecular formula.',
    fields: [
      { k: 'mode', l: 'Input', t: 'select', v: 'formula', opts: [{ v: 'formula', l: 'molecular formula' }, { v: 'element', l: 'single element' }] },
      { k: 'formula', l: 'Formula (C, H, N, O, S, Cl, Br)', t: 'text', v: 'C6H5Cl' },
      { k: 'el', l: 'Element for element mode', t: 'text', v: 'Cl' },
      { k: 'cnt', l: 'Atom count for element mode', t: 'number', v: 2 }
    ],
    run: (v) => {
      const mode = txt(v.mode, 'formula');
      let counts = {};
      if (mode === 'element') {
        const el = txt(v.el, 'Cl');
        if (!ISO[el]) return 'Isotope data available for: ' + Object.keys(ISO).join(', ');
        counts[el] = Math.max(1, Math.round(toNum(v.cnt, 2)));
      } else {
        const f = txt(v.formula, 'C6H5Cl');
        const pf = parseFormula(f);
        Object.keys(pf).forEach((k) => {
          if (ISO[k]) counts[k] = pf[k];
          else if (MASS[k] != null) counts[k] = pf[k];
        });
        if (!Object.keys(counts).length) return 'Could not read "' + f + '". Try a formula such as C6H5Cl or C2H6O.';
      }
      let dist = [1];
      const detail = [];
      Object.keys(counts).forEach((el) => {
        const n = counts[el];
        const isos = ISO[el] || [{ d: 0, p: 1 }];
        for (let k = 0; k < n; k += 1) {
          const next = new Array(dist.length + 3).fill(0);
          for (let i = 0; i < dist.length; i += 1) {
            for (let j = 0; j < isos.length; j += 1) {
              next[i + isos[j].d] += dist[i] * isos[j].p;
            }
          }
          dist = next;
        }
        detail.push('  ' + padR(el + ' × ' + n, 10) + isos.map((i) => 'M+' + i.d + ' ' + nf(i.p * 100, 4) + '%').join('   '));
      });
      const mono = Object.keys(counts).reduce((s2, el) => s2 + (MONO[el] || MASS[el] || 0) * counts[el], 0);
      const base = Math.max.apply(null, dist.slice(0, 8));
      const rowsOut = dist.slice(0, 8).map((p, i) => {
        if (p <= 0) return null;
        return padR('  M' + (i ? '+' + i : ''), 8) + padL(nf(mono + i, 3), 12) + padL(nf(p / base * 100, 2), 10) + padL(nf(p * 100, 6), 12) + '  ' + '#'.repeat(Math.max(0, Math.round(p / base * 30)));
      }).filter((x) => x !== null);
      const m1 = dist[1] ? dist[1] / dist[0] * 100 : 0;
      const m2 = dist[2] ? dist[2] / dist[0] * 100 : 0;
      return [
        (mode === 'element' ? 'Element: ' + Object.keys(counts)[0] + ' × ' + counts[Object.keys(counts)[0]] : 'Formula: ' + txt(v.formula, 'C6H5Cl')),
        '',
        'Natural abundance used:',
        detail.join('\n'),
        '',
        'Simulated mass spectrum (nominal mass)',
        padR('  Peak', 8) + padL('m/z', 12) + padL('Rel %', 10) + padL('Abs %', 12),
        rowsOut.join('\n'),
        '',
        'Monoisotopic mass  = ' + nf(mono, 4) + ' Da',
        'M+1 / M = ' + nf(m1, 2) + ' %   (each carbon contributes ~1.07 %)',
        'M+2 / M = ' + nf(m2, 2) + ' %   (O adds 0.20 %, Cl 32.6 % of one Cl, Br 97.3 % of one Br)',
        '',
        'Isotope pattern diagnosis:',
        '  M+2 about 1/3 of M with no M+1 -> one chlorine.',
        '  M and M+2 nearly equal      -> one bromine.',
        '  M+1 about 1.1 % per carbon  -> carbon count estimate.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-kinetics',
    group: GC,
    cat: 'chemistry',
    name: 'Kinetics Rate Law Calculator',
    desc: 'Integrated rate laws of order 0, 1 and 2: concentration, half-life and time to a target conversion.',
    fields: [
      { k: 'order', l: 'Reaction order', t: 'select', v: '1', opts: [{ v: '0', l: 'zero order' }, { v: '1', l: 'first order' }, { v: '2', l: 'second order' }] },
      { k: 'k', l: 'Rate constant k (1/s, 1/(M·s) or M/s)', t: 'number', v: 0.05 },
      { k: 'c0', l: 'Initial concentration [A]0 (M)', t: 'number', v: 1 },
      { k: 't', l: 'Time (s)', t: 'number', v: 30 },
      { k: 'conv', l: 'Target conversion (%)', t: 'number', v: 90 }
    ],
    run: (v) => {
      const order = parseInt(txt(v.order, '1'), 10);
      const k = Math.max(1e-12, toNum(v.k, 0.05));
      const c0 = Math.max(1e-12, toNum(v.c0, 1));
      const t = Math.max(0, toNum(v.t, 30));
      const conv = clamp(toNum(v.conv, 90), 0.001, 99.999) / 100;
      const target = c0 * (1 - conv);
      let ct = 0;
      let half = 0;
      let tTarget = 0;
      let unit = '';
      if (order === 0) {
        ct = Math.max(0, c0 - k * t);
        half = c0 / (2 * k);
        tTarget = (c0 - target) / k;
        unit = 'k in M/s';
      } else if (order === 1) {
        ct = c0 * Math.exp(-k * t);
        half = Math.LN2 / k;
        tTarget = -Math.log(1 - conv) / k;
        unit = 'k in 1/s';
      } else {
        ct = c0 / (1 + k * c0 * t);
        half = 1 / (k * c0);
        tTarget = (1 / target - 1 / c0) / k;
        unit = 'k in 1/(M·s)';
      }
      const initialRate = order === 0 ? k : order === 1 ? k * c0 : k * c0 * c0;
      return [
        'Order ' + order + ' rate law (' + unit + ')   k = ' + nf(k, 5) + '   [A]0 = ' + nf(c0, 4) + ' M',
        '',
        'Integrated law: ' + (order === 0 ? '[A] = [A]0 - kt' : order === 1 ? 'ln[A] = ln[A]0 - kt' : '1/[A] = 1/[A]0 + kt'),
        '  [A] at t = ' + nf(t, 2) + ' s : ' + nf(ct, 5) + ' M',
        '  Fraction reacted         : ' + nf((1 - ct / c0) * 100, 2) + ' %',
        '  Initial rate             : ' + nf(initialRate, 6) + ' M/s',
        '',
        'Half-life t½ = ' + (order === 0 ? '[A]0/2k' : order === 1 ? 'ln2/k' : '1/(k[A]0)') + ' = ' + nf(half, 4) + ' s',
        'Time for ' + nf(conv * 100, 2) + ' % conversion = ' + nf(tTarget, 4) + ' s',
        'Concentration at that time = ' + nf(target, 5) + ' M',
        '',
        'Linear test: plot ' + (order === 0 ? '[A] vs t' : order === 1 ? 'ln[A] vs t' : '1/[A] vs t') + ' - a straight line confirms order ' + order + '.',
        'Half-life behaviour: ' + (order === 0 ? 't½ halves as the starting concentration halves.' : order === 1 ? 't½ is independent of concentration.' : 't½ doubles as the starting concentration halves.')
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-ksp',
    group: GC,
    cat: 'chemistry',
    name: 'Ksp Solubility Calculator',
    desc: 'Molar and gram solubility from Ksp for any MX stoichiometry, including the common-ion effect.',
    fields: [
      { k: 'type', l: 'Salt stoichiometry', t: 'select', v: '1:2', opts: [{ v: '1:1', l: 'MX (1:1) e.g. AgCl' }, { v: '1:2', l: 'MX2 (1:2) e.g. CaF2' }, { v: '2:1', l: 'M2X (2:1) e.g. Ag2CrO4' }, { v: '1:3', l: 'MX3 (1:3) e.g. Fe(OH)3' }, { v: '3:1', l: 'M3X (3:1) e.g. Ag3PO4' }] },
      { k: 'ksp', l: 'Ksp', t: 'number', v: 0.0000000004 },
      { k: 'mw', l: 'Molar mass of the salt (g/mol)', t: 'number', v: 78.07 },
      { k: 'common', l: 'Common ion concentration (M, 0 = none)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const type = txt(v.type, '1:2');
      const parts = type.split(':').map((x) => Math.max(1, parseInt(x, 10) || 1));
      const x = parts[0];
      const y = parts[1];
      const Ksp = Math.max(0, toNum(v.ksp, 4e-10));
      const mw = Math.max(1e-6, toNum(v.mw, 78.07));
      const common = Math.max(0, toNum(v.common, 0));
      const pure = Math.pow(Ksp / (Math.pow(x, x) * Math.pow(y, y)), 1 / (x + y));
      let s = pure;
      let iterations = 0;
      if (common > 0) {
        let lo = 0;
        let hi = pure + common + 1;
        for (let i = 0; i < 200; i += 1) {
          const mid = (lo + hi) / 2;
          const f = Math.pow(x * mid, x) * Math.pow(common + y * mid, y) - Ksp;
          if (f < 0) lo = mid; else hi = mid;
          iterations += 1;
        }
        s = (lo + hi) / 2;
      }
      const ratio = common > 0 ? pure / s : NaN;
      return [
        'Salt M' + (x > 1 ? x : '') + 'X' + (y > 1 ? y : '') + '   Ksp = ' + nf(Ksp, 4) + '   molar mass ' + nf(mw, 3) + ' g/mol',
        'Dissolution: M' + (x > 1 ? x : '') + 'X' + (y > 1 ? y : '') + '(s) -> ' + (x > 1 ? x + ' ' : '') + 'M' + (y > 1 ? y + '+' : '+') + ' + ' + y + ' X' + (x > 1 ? x + '-' : '-'),
        '',
        'Ksp = (' + x + 's)^' + x + ' (' + y + 's)^' + y + ' = ' + Math.pow(x, x) * Math.pow(y, y) + ' s^' + (x + y),
        'Molar solubility s = (Ksp / ' + (Math.pow(x, x) * Math.pow(y, y)) + ')^(1/' + (x + y) + ')',
        '  s = ' + nf(pure, 6) + ' mol/L',
        '  solubility = ' + nf(pure * mw, 5) + ' g/L  = ' + nf(pure * mw * 1000, 4) + ' mg/L',
        '',
        'Ion concentrations in saturated solution:',
        '  [M] = ' + x + 's = ' + nf(x * pure, 6) + ' M',
        '  [X] = ' + y + 's = ' + nf(y * pure, 6) + ' M',
        '',
        common > 0 ? 'Common-ion effect ([X]initial = ' + nf(common, 5) + ' M):' : 'Common-ion effect: enter an initial concentration of one ion to see suppression.',
        common > 0 ? '  new molar solubility = ' + nf(s, 6) + ' M (' + nf(s * mw, 5) + ' g/L)' : '  without a common ion s = ' + nf(pure, 6) + ' M',
        common > 0 ? '  suppressed by a factor of ' + nf(ratio, 2) + ' (root solved numerically in ' + iterations + ' bisection steps)' : '  suppression factor = s(pure)/s(common ion)',
        '',
        'Compare Q with Ksp to decide precipitation: Q > Ksp means a precipitate forms.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-lab-stats',
    group: GC,
    cat: 'chemistry',
    name: 'Lab Stats Calculator',
    desc: 'Mean, standard deviation, RSD, confidence interval and a Grubbs outlier test for replicate data.',
    fields: [
      { k: 'data', l: 'Replicate results (comma or line separated)', t: 'textarea', v: '10.12, 10.08, 10.15, 10.11, 10.09' },
      { k: 'conf', l: 'Confidence level', t: 'select', v: '95', opts: [{ v: '90', l: '90 %' }, { v: '95', l: '95 %' }, { v: '99', l: '99 %' }] },
      { k: 'true', l: 'Certified / true value (0 = skip)', t: 'number', v: 10.1 }
    ],
    run: (v) => {
      const d = nums(v.data);
      if (d.length < 2) return 'Enter at least two replicate numbers.\nExample: 10.12, 10.08, 10.15';
      const n = d.length;
      const m = mean(d);
      const s = sd(d);
      const rsd = (s / m) * 100;
      const sem = s / Math.sqrt(n);
      const conf = txt(v.conf, '95');
      const tTab = conf === '90' ? [0, 6.314, 2.92, 2.353, 2.132, 2.015, 1.943, 1.895, 1.86, 1.833] : conf === '99' ? [0, 63.66, 9.925, 5.841, 4.604, 4.032, 3.707, 3.499, 3.355, 3.25] : [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262];
      const tCrit = tTab[Math.min(n - 1, 9)] || 1.96;
      const margin = tCrit * sem;
      const gVals = [0, 0, 0, 1.153, 1.463, 1.672, 1.822, 1.938, 2.032, 2.11, 2.176];
      const gCrit = gVals[Math.min(n, 10)] || 2.2;
      let worst = d[0];
      let gMax = 0;
      d.forEach((x) => { const g = Math.abs(x - m) / s; if (g > gMax) { gMax = g; worst = x; } });
      const trueVal = toNum(v.true, 0);
      const err = trueVal !== 0 ? ((m - trueVal) / trueVal) * 100 : NaN;
      return [
        'Replicates n = ' + n,
        '  ' + d.map((x) => nf(x, 5)).join(', '),
        '',
        'Central tendency',
        '  mean   = ' + nf(m, 6),
        '  median = ' + nf(median(d), 6),
        '  range  = ' + nf(Math.min.apply(null, d), 5) + ' to ' + nf(Math.max.apply(null, d), 5),
        '',
        'Spread',
        '  standard deviation s = ' + nf(s, 6),
        '  variance s² = ' + nf(s * s, 8),
        '  RSD = ' + nf(rsd, 3) + ' %',
        '  standard error = s/√n = ' + nf(sem, 6),
        '  ' + conf + ' % CI = ' + nf(m, 5) + ' ± ' + nf(margin, 5) + '   (t = ' + nf(tCrit, 3) + ', df = ' + (n - 1) + ')',
        '',
        'Outlier screen (Grubbs, 95 %)',
        '  most extreme value ' + nf(worst, 5) + '  G = |x - mean|/s = ' + nf(gMax, 3),
        '  critical G for n = ' + n + ' is ' + nf(gCrit, 3) + '  ->  ' + (gMax > gCrit ? 'flag as an outlier (reject at 95 %)' : 'retain the value'),
        trueVal !== 0 ? 'Accuracy: mean differs from ' + nf(trueVal, 5) + ' by ' + nf(m - trueVal, 5) + ' (' + nf(err, 3) + ' %)' : 'Accuracy: enter a certified value to compare.',
        trueVal !== 0 ? 'Recovery = ' + nf((m / trueVal) * 100, 3) + ' %' : 'Recovery not calculated.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-lewis',
    group: GC,
    cat: 'chemistry',
    name: 'Lewis Structure Tool',
    desc: 'Valence electron bookkeeping, bond pairs, lone pairs and formal charges for a formula.',
    fields: [
      { k: 'formula', l: 'Molecular formula', t: 'text', v: 'H2O' },
      { k: 'charge', l: 'Overall charge', t: 'number', v: 0 }
    ],
    run: (v) => {
      const f = txt(v.formula, 'H2O');
      const counts = parseFormula(f);
      const els = Object.keys(counts);
      if (!els.length) return 'Enter a formula such as H2O, CO2, NH3 or SO4.';
      const VAL = { H: 1, He: 2, Li: 1, Be: 2, B: 3, C: 4, N: 5, O: 6, F: 7, Na: 1, Mg: 2, Al: 3, Si: 4, P: 5, S: 6, Cl: 7, Br: 7, I: 7 };
      let missing = '';
      let totalV = 0;
      els.forEach((e) => { if (VAL[e] == null) missing = e; else totalV += VAL[e] * counts[e]; });
      if (missing) return 'No valence-electron count on file for "' + missing + '".\nSupported: ' + Object.keys(VAL).join(', ');
      const charge = toNum(v.charge, 0);
      totalV -= charge;
      const totalAtoms = els.reduce((s, e) => s + counts[e], 0);
      const need = els.reduce((s, e) => s + (e === 'H' ? 2 : 8) * counts[e], 0);
      const shared = need - totalV;
      const bondPairs = shared / 2;
      const lonePairs = (totalV - shared) / 2;
      const bad = shared < 0 || shared % 2 !== 0;
      const centralGuess = els.filter((e) => e !== 'H').sort((a, b) => ((EN[a] || 9) - (EN[b] || 9)))[0] || els[0];
      const otherAtoms = totalAtoms - 1;
      const extraBonds = bondPairs - otherAtoms;
      // formal charge with octets satisfied: FC = V + bonds - 8 (0 for H with 1 bond)
      const fcCentral = (VAL[centralGuess] || 0) + bondPairs - (centralGuess === 'H' ? 2 : 8);
      return [
        'Lewis bookkeeping for ' + f + (charge ? ' with charge ' + charge : ''),
        '',
        'Atoms        : ' + els.map((e) => e + ' ' + counts[e]).join(', '),
        'Total atoms  : ' + totalAtoms,
        'Valence e-   : ' + totalV + '  (sum of group numbers' + (charge ? ' corrected for the ' + charge + ' charge' : '') + ')',
        'Octet e-     : ' + need + '  (2 per H, 8 per other atom)',
        'Shared e-    : ' + shared + '   -> ' + nf(bondPairs, 1) + ' bonding pairs',
        'Lone pairs   : ' + nf(lonePairs, 1) + ' (' + nf(lonePairs * 2, 0) + ' non-bonding electrons)',
        '',
        bad ? 'WARNING: odd electron count - the species is a radical or the formula/charge is inconsistent.' : 'Electron count is even and consistent with a closed-shell structure.',
        '',
        'Likely skeleton: ' + centralGuess + ' at the centre, bonded to ' + (totalAtoms - 1) + ' atom(s).',
        '  single bonds needed for the skeleton = ' + otherAtoms,
        '  extra bond orders to place = ' + nf(extraBonds, 1) + (extraBonds > 0 ? '  (place as double/triple bonds on O, S, N or C)' : ''),
        'Formal charge on ' + centralGuess + ' = V + bonds - 8 = ' + nf(fcCentral, 1),
        '',
        'Check: Σ formal charges = ' + charge + ' (total charge of the species).',
        'Most stable structure minimises formal charge and puts negative charge on the most electronegative atom.',
        'Example layouts: H2O bent with 2 lone pairs on O, CO2 linear with two C=O, NH3 pyramidal with 1 lone pair on N.'
      ].join('\n');
    }
  });

  const MECH = {
    'SN1': { steps: ['Rate-determining ionisation of the C-X bond to a planar carbocation', 'Nucleophile attacks the carbocation from either face', 'Deprotonation gives the neutral product'], kinetics: 'first order, rate = k[R-X]', stereo: 'racemisation with some inversion', favours: '3° > 2° carbon, polar protic solvent, good leaving group, weak nucleophile' },
    'SN2': { steps: ['Nucleophile attacks the carbon from the side opposite the leaving group', 'Five-coordinate transition state', 'Leaving group departs as the umbrella flips'], kinetics: 'second order, rate = k[R-X][Nu-]', stereo: 'complete inversion (Walden)', favours: 'methyl > 1° > 2°, aprotic solvent, strong nucleophile' },
    'E1': { steps: ['Ionisation to a carbocation', 'Base removes a β-proton', 'π bond forms'], kinetics: 'first order', stereo: 'no stereospecificity, Zaitsev product major', favours: '3° substrate, weak base, heat, polar protic solvent' },
    'E2': { steps: ['Base abstracts the β-proton and the leaving group leaves in one step', 'Anti-periplanar transition state'], kinetics: 'second order, rate = k[R-X][base]', stereo: 'anti elimination, Hofmann product with bulky bases', favours: 'strong bulky base, 2°/3° substrate, high temperature' },
    'Aldol condensation': { steps: ['Base removes an α-proton to form an enolate', 'Enolate attacks the carbonyl of a second molecule', 'Protonation gives a β-hydroxy carbonyl', 'Dehydration gives the α,β-unsaturated carbonyl'], kinetics: 'depends on enolate formation', stereo: 'new stereocentre possible', favours: 'aldehyde or ketone with α-H, dilute base, heat for condensation' },
    'Ester hydrolysis (saponification)': { steps: ['Hydroxide attacks the carbonyl carbon', 'Tetrahedral intermediate collapses, alcohol leaves', 'Carboxylate is formed'], kinetics: 'second order in base', stereo: 'retention at the carbonyl carbon', favours: 'strong aqueous base, heat, followed by acid workup' },
    'Electrophilic aromatic substitution': { steps: ['Electrophile attacks the ring to give a sigma complex (arenium ion)', 'Loss of a proton restores aromaticity'], kinetics: 'second order', stereo: 'substituent directs ortho/para if electron donating, meta if electron withdrawing', favours: 'activated rings react faster, Lewis acid catalyst for halogenation and Friedel-Crafts' },
    'Nucleophilic acyl substitution': { steps: ['Nucleophile adds to the carbonyl carbon', 'Tetrahedral intermediate', 'Leaving group is expelled to reform C=O'], kinetics: 'second order', stereo: 'no change at the carbonyl carbon', favours: 'acid chlorides > anhydrides > esters > amides in reactivity' },
    'Grignard addition': { steps: ['Nucleophilic carbanion of R-MgX attacks the carbonyl carbon', 'Alkoxide intermediate', 'Aqueous acid workup gives the alcohol'], kinetics: 'fast addition, workup separate', stereo: 'new stereocentre from prochiral carbonyl', favours: 'dry ether, aldehyde gives 2° alcohol, ketone gives 3° alcohol' },
    'Markovnikov addition of HX': { steps: ['Protonation of the alkene to the more stable carbocation', 'Halide attacks the carbocation'], kinetics: 'two-step, carbocation stability controls regiochemistry', stereo: 'no stereospecificity', favours: 'more substituted alkene reacts faster, peroxides reverse the regiochemistry' }
  };

  add({
    id: 'b17-qt-chemistry-mechanism',
    group: GC,
    cat: 'chemistry',
    name: 'Mechanism Reference Tool',
    desc: 'Stepwise mechanism, kinetics, stereochemistry and conditions for common organic mechanisms.',
    fields: [
      { k: 'name', l: 'Mechanism', t: 'select', v: 'SN2', opts: Object.keys(MECH).map((k) => ({ v: k, l: k })) },
      { k: 'show', l: 'Detail', t: 'select', v: 'all', opts: [{ v: 'all', l: 'all details' }, { v: 'steps', l: 'steps only' }] }
    ],
    run: (v) => {
      const nm = txt(v.name, 'SN2');
      const rec = MECH[nm];
      if (!rec) return 'Choose one of: ' + Object.keys(MECH).join(', ');
      const all = txt(v.show, 'all') === 'all';
      const out = ['Mechanism: ' + nm, '', 'Steps:'];
      rec.steps.forEach((s, i) => out.push('  ' + (i + 1) + '. ' + s));
      if (all) {
        out.push('');
        out.push('Kinetics       : ' + rec.kinetics);
        out.push('Stereochemistry: ' + rec.stereo);
        out.push('Favoured when  : ' + rec.favours);
        out.push('');
        out.push('Compare with the alternative pathway: the faster route is set by substrate class,');
        out.push('nucleophile/base strength, solvent and temperature. Raising temperature favours elimination.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-mo-diagram',
    group: GC,
    cat: 'chemistry',
    name: 'MO Diagram Bond Order Tool',
    desc: 'Molecular orbital filling, bond order, magnetism and HOMO-LUMO for second-row diatomics.',
    fields: [
      { k: 'mol', l: 'Diatomic', t: 'select', v: 'O2', opts: ['H2', 'He2', 'Li2', 'Be2', 'B2', 'C2', 'N2', 'O2', 'F2', 'Ne2', 'NO', 'CO'].map((s) => ({ v: s, l: s })) },
      { k: 'extra', l: 'Additional electrons (ions)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const mol = txt(v.mol, 'O2');
      const extra = Math.round(toNum(v.extra, 0));
      const VE = { H2: 2, He2: 4, Li2: 2, Be2: 4, B2: 6, C2: 8, N2: 10, O2: 12, F2: 14, Ne2: 16, NO: 11, CO: 10 };
      if (VE[mol] == null) return 'Available diatomics: ' + Object.keys(VE).join(', ');
      const e = Math.max(0, VE[mol] + extra);
      const early = ['H2', 'He2', 'Li2', 'Be2', 'B2', 'C2', 'N2'].indexOf(mol) >= 0;
      const order = early
        ? [['σ2s', 2, 1], ['σ*2s', 2, -1], ['π2p', 4, 1], ['σ2p', 2, 1], ['π*2p', 4, -1], ['σ*2p', 2, -1]]
        : [['σ2s', 2, 1], ['σ*2s', 2, -1], ['σ2p', 2, 1], ['π2p', 4, 1], ['π*2p', 4, -1], ['σ*2p', 2, -1]];
      let left = e;
      const fillRows = [];
      let bonding = 0;
      let antibonding = 0;
      let homo = '';
      let lumo = '';
      const fills = [];
      order.forEach((lv) => {
        const occ = Math.min(left, lv[1]);
        left -= occ;
        fills.push(occ);
        if (occ > 0 && lv[2] > 0) bonding += occ;
        if (occ > 0 && lv[2] < 0) antibonding += occ;
        fillRows.push(padR('  ' + lv[0], 8) + padL(occ + '/' + lv[1], 7) + padL(lv[2] > 0 ? 'bonding' : 'antibonding', 14) + '  ' + '#'.repeat(occ));
        if (occ > 0) homo = lv[0];
      });
      for (let i2 = order.length - 1; i2 >= 0; i2 -= 1) { if (fills[i2] < order[i2][1]) lumo = order[i2][0]; }
      if (lumo === homo && fills.some((f, i2) => f > 0 && f < order[i2][1])) lumo = order[order.length - 1][0];
      const bo = (bonding - antibonding) / 2;
      let unpaired = 0;
      order.forEach((lv, i2) => {
        const occ = fills[i2];
        const half = lv[1] / 2;
        unpaired += occ <= half ? occ : lv[1] - occ;
      });
      const magnet = unpaired > 0 ? 'paramagnetic (' + unpaired + ' unpaired e-)' : 'diamagnetic';
      return [
        'MO diagram for ' + mol + '   valence electrons = ' + e + (extra ? ' (' + (extra > 0 ? '+' : '') + extra + ' added)' : ''),
        'Filling order: ' + order.map((l) => l[0]).join(' < '),
        '',
        padR('  orbital', 8) + padL('occ', 7) + padL('type', 14) + '  electrons',
        fillRows.join('\n'),
        left > 0 ? '  (' + left + ' electrons remain - beyond the valence set shown)' : '',
        '',
        'Bond order = (bonding - antibonding)/2 = (' + bonding + ' - ' + antibonding + ')/2 = ' + nf(bo, 2),
        'Bond order 0 means no bond (He2), 1 single, 2 double, 3 triple.',
        'HOMO = ' + (homo || 'none') + '   LUMO = ' + (lumo || 'none'),
        'Magnetism: ' + magnet,
        'Bond length trend: higher bond order means a shorter, stronger bond.',
        mol === 'O2' ? 'O2 has two unpaired electrons in the π* orbitals - the classic proof that MO theory beats Lewis structures.' : 'Compare with the Lewis structure: MO theory reproduces the same bond order for closed-shell molecules.'
      ].filter((x) => x !== '').join('\n');
    }
  });

  const GEOM = {
    '2-0': { n: 'linear', dirs: [[1, 0, 0], [-1, 0, 0]], hyb: 'sp', angle: 180 },
    '3-0': { n: 'trigonal planar', dirs: [[1, 0, 0], [-0.5, 0.866, 0], [-0.5, -0.866, 0]], hyb: 'sp2', angle: 120 },
    '3-1': { n: 'bent (V-shaped)', dirs: [[0.943, 0.333, 0], [-0.943, 0.333, 0], [0, -0.943, 0]], hyb: 'sp2', angle: 117 },
    '4-0': { n: 'tetrahedral', dirs: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], hyb: 'sp3', angle: 109.5 },
    '4-1': { n: 'trigonal pyramidal', dirs: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], hyb: 'sp3', angle: 107 },
    '4-2': { n: 'bent', dirs: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], hyb: 'sp3', angle: 104.5 },
    '5-0': { n: 'trigonal bipyramidal', dirs: [[1, 0, 0], [-0.5, 0.866, 0], [-0.5, -0.866, 0], [0, 0, 1], [0, 0, -1]], hyb: 'sp3d', angle: 90 },
    '5-1': { n: 'seesaw', dirs: [[1, 0, 0], [-0.5, 0.866, 0], [-0.5, -0.866, 0], [0, 0, 1], [0, 0, -1]], hyb: 'sp3d', angle: 89 },
    '5-2': { n: 'T-shaped', dirs: [[1, 0, 0], [-0.5, 0.866, 0], [-0.5, -0.866, 0], [0, 0, 1], [0, 0, -1]], hyb: 'sp3d', angle: 87.5 },
    '6-0': { n: 'octahedral', dirs: [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], hyb: 'sp3d2', angle: 90 },
    '6-1': { n: 'square pyramidal', dirs: [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], hyb: 'sp3d2', angle: 90 },
    '6-2': { n: 'square planar', dirs: [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]], hyb: 'sp3d2', angle: 90 }
  };

  add({
    id: 'b17-qt-chemistry-molecule-3d',
    group: GC,
    cat: 'chemistry',
    name: 'Molecule 3D Geometry Builder',
    desc: 'VSEPR coordinates, bond angles and an XYZ block for a molecule with a given steric number.',
    fields: [
      { k: 'central', l: 'Central atom symbol', t: 'text', v: 'O' },
      { k: 'lig', l: 'Terminal atom symbol', t: 'text', v: 'H' },
      { k: 'bonded', l: 'Bonded atoms', t: 'number', v: 2 },
      { k: 'lone', l: 'Lone pairs', t: 'number', v: 2 },
      { k: 'len', l: 'Bond length (Å)', t: 'number', v: 0.96 }
    ],
    run: (v) => {
      const central = txt(v.central, 'O')
        .replace(/[^A-Za-z]/g, '');
      const lig = txt(v.lig, 'H').replace(/[^A-Za-z]/g, '');
      const bonded = clamp(Math.round(toNum(v.bonded, 2)), 1, 6);
      const lone = clamp(Math.round(toNum(v.lone, 2)), 0, 4);
      const bl = Math.max(0.1, toNum(v.len, 0.96));
      const steric = bonded + lone;
      const key = steric + '-' + lone;
      const g = GEOM[key] || GEOM[Math.min(steric, 6) + '-0'] || GEOM['4-0'];
      const dirsAll = g.dirs.slice(0, steric);
      const pos = [];
      const targetRad = (g.angle * Math.PI) / 180;
      if (bonded === 2) {
        pos.push([Math.sin(targetRad / 2) * bl, 0, Math.cos(targetRad / 2) * bl]);
        pos.push([-Math.sin(targetRad / 2) * bl, 0, Math.cos(targetRad / 2) * bl]);
      } else if (bonded === 3 && lone === 1) {
        const ca = Math.sqrt(Math.max(0, (Math.cos(targetRad) + 0.5) / 1.5));
        const sa = Math.sqrt(Math.max(0, 1 - ca * ca));
        for (let i2 = 0; i2 < 3; i2 += 1) {
          const phi = (Math.PI * 2 * i2) / 3;
          pos.push([sa * Math.cos(phi) * bl, sa * Math.sin(phi) * bl, -ca * bl]);
        }
      } else {
        dirsAll.slice(0, bonded).forEach((d) => {
          const norm = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
          pos.push([d[0] / norm * bl, d[1] / norm * bl, d[2] / norm * bl]);
        });
      }
      const angle = (a, b) => {
        const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        const na = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
        const nb = Math.sqrt(b[0] * b[0] + b[1] * b[1] + b[2] * b[2]);
        return (Math.acos(clamp(dot / (na * nb), -1, 1)) * 180) / Math.PI;
      };
      const angles = [];
      for (let i = 0; i < pos.length; i += 1) {
        for (let j = i + 1; j < pos.length; j += 1) {
          angles.push(angle(pos[i], pos[j]));
        }
      }
      const xyz = ['XYZ', String(pos.length + 1), central + ' complex ' + g.n, central + ' 0.000000 0.000000 0.000000'].concat(pos.map((p) => lig + ' ' + p[0].toFixed(6) + ' ' + p[1].toFixed(6) + ' ' + p[2].toFixed(6))).join('\n');
      return [
        'AX' + bonded + 'E' + lone + '  steric number ' + steric,
        'Central atom ' + central + ' with ' + bonded + ' bonded ' + lig + ' and ' + lone + ' lone pair(s)',
        '',
        'Predicted shape  : ' + g.n,
        'Hybridisation    : ' + g.hyb,
        'Ideal angle      : ' + nf(g.angle, 1) + '°',
        angles.length ? 'Angles in this geometry: ' + angles.map((a) => nf(a, 1) + '°').join(', ') : 'Only one bond - no bond angle.',
        'Lone pairs compress the bonded angles by roughly 2-2.5° per pair.',
        '',
        'Cartesian coordinates (Å)',
        xyz,
        '',
        'Dipole: ' + (lone > 0 || bonded < steric ? 'the shape is not symmetric, so a net molecular dipole is likely.' : 'a symmetric arrangement cancels the bond dipoles, so the molecule is usually non-polar.')
      ].join('\n');
    }
  });

  function ionFormula(cat, an) {
    const c = IONS.cations[cat];
    const a = IONS.anions[an];
    if (!c || !a) return '';
    const lcm = (c.ch * a.ch) / gcd(c.ch, a.ch);
    const nC = lcm / c.ch;
    const nA = lcm / a.ch;
    const cs = c.sym;
    const as = a.sym;
    const anPart = (a.poly && nA > 1) ? '(' + as + ')' + nA : as + (nA > 1 ? nA : '');
    return cs + (nC > 1 ? nC : '') + anPart;
  }
  function solubility(cat, an) {
    const group1 = ['Na+', 'K+', 'NH4+', 'H+'];
    const c = IONS.cations[cat];
    const a = IONS.anions[an];
    if (!c || !a) return null;
    if (group1.indexOf(cat) >= 0) return { sol: true, why: 'group 1 / ammonium salts are soluble' };
    if (['NO3-', 'CH3COO-', 'HCO3-', 'MnO4-', 'Cr2O7 2-'].indexOf(an) >= 0) return { sol: true, why: 'nitrates, acetates, hydrogencarbonates, permanganates and dichromates are soluble' };
    if (['Cl-', 'Br-', 'I-'].indexOf(an) >= 0) {
      if (['Ag+', 'Pb2+'].indexOf(cat) >= 0) return { sol: false, why: 'halides of Ag+ and Pb2+ are insoluble' };
      return { sol: true, why: 'most halides are soluble' };
    }
    if (an === 'SO4 2-') {
      if (['Ba2+', 'Pb2+', 'Ca2+'].indexOf(cat) >= 0) return { sol: false, why: 'sulfates of Ba2+, Pb2+ and Ca2+ are insoluble or sparingly soluble' };
      return { sol: true, why: 'most sulfates are soluble' };
    }
    if (['CO3 2-', 'PO4 3-', 'S 2-', 'OH-'].indexOf(an) >= 0) return { sol: false, why: 'carbonates, phosphates, sulfides and hydroxides are insoluble except with group 1 / ammonium' };
    return { sol: true, why: 'no precipitating rule applies' };
  }

  add({
    id: 'b17-qt-chemistry-net-ionic',
    group: GC,
    cat: 'chemistry',
    name: 'Net Ionic Equation Tool',
    desc: 'Mix two ionic solutions, apply the solubility rules and write molecular, complete ionic and net ionic equations.',
    fields: [
      { k: 'c1', l: 'Cation of solution 1', t: 'select', v: 'Ag+', opts: Object.keys(IONS.cations).map((k) => ({ v: k, l: k })) },
      { k: 'a1', l: 'Anion of solution 1', t: 'select', v: 'NO3-', opts: Object.keys(IONS.anions).map((k) => ({ v: k, l: k })) },
      { k: 'c2', l: 'Cation of solution 2', t: 'select', v: 'Na+', opts: Object.keys(IONS.cations).map((k) => ({ v: k, l: k })) },
      { k: 'a2', l: 'Anion of solution 2', t: 'select', v: 'Cl-', opts: Object.keys(IONS.anions).map((k) => ({ v: k, l: k })) }
    ],
    run: (v) => {
      const c1 = txt(v.c1, 'Ag+');
      const a1 = txt(v.a1, 'NO3-');
      const c2 = txt(v.c2, 'Na+');
      const a2 = txt(v.a2, 'Cl-');
      if (!IONS.cations[c1] || !IONS.anions[a1] || !IONS.cations[c2] || !IONS.anions[a2]) return 'Pick four ions from the lists.';
      const r1 = ionFormula(c1, a1);
      const r2 = ionFormula(c2, a2);
      const p1 = ionFormula(c1, a2);
      const p2 = ionFormula(c2, a1);
      const s1 = solubility(c1, a2);
      const s2 = solubility(c2, a1);
      const precip = [];
      if (!s1.sol) precip.push({ f: p1, why: s1.why, ions: [c1, a2] });
      if (!s2.sol) precip.push({ f: p2, why: s2.why, ions: [c2, a1] });
      const sameSalt = p1 === r1 || p1 === r2 || p2 === r1 || p2 === r2;
      const linesOut = [];
      linesOut.push('Reactants: ' + r1 + '(aq) + ' + r2 + '(aq)');
      linesOut.push('');
      linesOut.push('Possible products');
      linesOut.push('  ' + padR(p1, 12) + (s1.sol ? 'soluble (aq)' : 'INSOLUBLE (s)') + '  -  ' + s1.why);
      linesOut.push('  ' + padR(p2, 12) + (s2.sol ? 'soluble (aq)' : 'INSOLUBLE (s)') + '  -  ' + s2.why);
      linesOut.push('');
      if (sameSalt) {
        linesOut.push('Both solutions contain a common ion, so there is no new compound. Any reaction would be a simple mixing.');
        linesOut.push('Molecular: no reaction');
        return linesOut.join('\n');
      }
      if (!precip.length) {
        linesOut.push('No precipitate forms: every possible product is soluble.');
        linesOut.push('Molecular equation   : ' + r1 + '(aq) + ' + r2 + '(aq) -> no reaction');
        linesOut.push('Net ionic equation   : no reaction (all ions remain spectator ions)');
        linesOut.push('Spectator ions       : ' + [c1, a1, c2, a2].join(', '));
        return linesOut.join('\n');
      }
      const p = precip[0];
      const molecular = r1 + '(aq) + ' + r2 + '(aq) -> ' + p.f + '(s) + ' + (p.f === p1 ? p2 : p1) + '(aq)';
      const spectator = [c1, a1, c2, a2].filter((x) => p.ions.indexOf(x) < 0);
      const net = p.ions[0] + '(aq) + ' + p.ions[1] + '(aq) -> ' + p.f + '(s)';
      linesOut.push('Molecular equation   : ' + molecular);
      linesOut.push('Complete ionic       : ' + [c1, a1, c2, a2].map((x) => x + '(aq)').join(' + ') + ' -> ' + p.f + '(s) + ' + spectator.map((x) => x + '(aq)').join(' + '));
      linesOut.push('Net ionic equation   : ' + net);
      linesOut.push('');
      linesOut.push('Precipitate         : ' + p.f + '  (' + p.why + ')');
      linesOut.push('Spectator ions      : ' + (spectator.length ? spectator.join(', ') : 'none'));
      linesOut.push('Driving force       : removal of ions from solution as an insoluble solid.');
      return linesOut.join('\n');
    }
  });

  const NMRENV = {
    'alkyl CH3 (R-CH3)': 0.9,
    'alkyl CH2 (R-CH2-R)': 1.3,
    'allylic / propargylic': 1.7,
    'alpha to carbonyl (R-CO-CH)': 2.1,
    'benzylic (Ar-CH3)': 2.3,
    'alkyne terminal (≡C-H)': 2.5,
    'alcohol OH': 2.5,
    'amine NH': 1.5,
    'ether CH-O': 3.5,
    'ester CH-O (R-CO-O-CH)': 4.1,
    'halide CH-X': 3.6,
    'alkene =CH-': 5.3,
    'aromatic Ar-H': 7.3,
    'aldehyde CHO': 9.8,
    'carboxylic acid COOH': 11.5
  };

  add({
    id: 'b17-qt-chemistry-nmr',
    group: GC,
    cat: 'chemistry',
    name: 'NMR Splitting Calculator',
    desc: 'Chemical shift, n+1 multiplicity, integration and coupling pattern for proton environments.',
    fields: [
      { k: 'env1', l: 'Environment 1', t: 'select', v: 'alkyl CH3 (R-CH3)', opts: Object.keys(NMRENV).map((k) => ({ v: k, l: k })) },
      { k: 'h1', l: 'Protons in environment 1', t: 'number', v: 3 },
      { k: 'n1', l: 'Neighbouring protons for env 1', t: 'number', v: 2 },
      { k: 'env2', l: 'Environment 2', t: 'select', v: 'ester CH-O (R-CO-O-CH)', opts: Object.keys(NMRENV).map((k) => ({ v: k, l: k })) },
      { k: 'h2', l: 'Protons in environment 2', t: 'number', v: 2 },
      { k: 'n2', l: 'Neighbouring protons for env 2', t: 'number', v: 3 },
      { k: 'mhz', l: 'Spectrometer frequency (MHz)', t: 'number', v: 400 }
    ],
    run: (v) => {
      const e1 = txt(v.env1, 'alkyl CH3 (R-CH3)');
      const e2 = txt(v.env2, 'ester CH-O (R-CO-O-CH)');
      if (NMRENV[e1] == null || NMRENV[e2] == null) return 'Choose both environments from the list.';
      const h1 = Math.max(1, Math.round(toNum(v.h1, 3)));
      const h2 = Math.max(1, Math.round(toNum(v.h2, 2)));
      const n1 = clamp(Math.round(toNum(v.n1, 2)), 0, 12);
      const n2 = clamp(Math.round(toNum(v.n2, 3)), 0, 12);
      const mhz = Math.max(1, toNum(v.mhz, 400));
      const mult = (n) => (n === 0 ? 'singlet (s)' : n === 1 ? 'doublet (d)' : n === 2 ? 'triplet (t)' : n === 3 ? 'quartet (q)' : n === 4 ? 'quintet' : n === 5 ? 'sextet' : n === 6 ? 'septet' : (n + 1) + '-line multiplet');
      const sub = (n) => (n > 6 ? ['m'] : ['s', 'd', 't', 'q', 'quint', 'sext', 'sept'][n]);
      const ppm1 = NMRENV[e1];
      const ppm2 = NMRENV[e2];
      const dppm = Math.abs(ppm1 - ppm2);
      const hz = dppm * mhz;
      const ratio = h1 + ':' + h2;
      const total = h1 + h2;
      return [
        '1H NMR prediction (' + nf(mhz, 0) + ' MHz)',
        '',
        padR('  Peak', 8) + padL('δ (ppm)', 10) + padL('offset (Hz)', 13) + padR('  Multiplicity', 20) + 'Integration',
        padR('  A', 8) + padL(nf(ppm1, 2), 10) + padL(nf(ppm1 * mhz, 1), 13) + padR('  ' + mult(n1), 20) + nf(h1 / total, 3) + '  (' + h1 + 'H)',
        padR('  B', 8) + padL(nf(ppm2, 2), 10) + padL(nf(ppm2 * mhz, 1), 13) + padR('  ' + mult(n2), 20) + nf(h2 / total, 3) + '  (' + h2 + 'H)',
        '',
        'Integration ratio A:B = ' + ratio + ' (normalised ' + nf(h1 / total, 3) + ' : ' + nf(h2 / total, 3) + ')',
        'Chemical shift difference = ' + nf(dppm, 3) + ' ppm = ' + nf(hz, 1) + ' Hz at ' + nf(mhz, 0) + ' MHz',
        'Spin systems: A appears as a ' + sub(n1) + ', B as a ' + sub(n2) + '.',
        'Second-order effects appear when Δδ·MHz is comparable to J (roughly < 10 J); the simple n+1 rule then fails.',
        '',
        'Reference shifts: TMS = 0 ppm, CDCl3 residual CH = 7.26 ppm, D2O HOD = 4.79 ppm.',
        'Exchangeable protons (OH, NH, COOH) are broad and their shift depends on solvent and concentration.',
        'Typical vicinal coupling 3J(H-H) is 6-8 Hz for free rotation and 8-12 Hz for trans-alkene protons.'
      ].join('\n');
    }
  });

  const STEMS = ['meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec', 'undec', 'dodec', 'tridec', 'tetradec', 'pentadec', 'hexadec', 'heptadec', 'octadec', 'nonadec', 'icos'];

  add({
    id: 'b17-qt-chemistry-organic-name',
    group: GC,
    cat: 'chemistry',
    name: 'Organic Name Builder Tool',
    desc: 'Assemble an IUPAC alkane name from the parent chain length and substituent list.',
    fields: [
      { k: 'n', l: 'Parent chain carbons', t: 'number', v: 5 },
      { k: 'subs', l: 'Substituents (locant-name, e.g. 2-methyl, 3-ethyl)', t: 'text', v: '2-methyl, 3-ethyl' },
      { k: 'ring', l: 'Cyclic parent', t: 'select', v: 'no', opts: [{ v: 'no', l: 'no' }, { v: 'yes', l: 'yes (cyclo)' }] },
      { k: 'unsat', l: 'Unsaturation suffix', t: 'select', v: 'ane', opts: [{ v: 'ane', l: 'ane (single bonds)' }, { v: 'ene', l: 'ene (one C=C)' }, { v: 'yne', l: 'yne (one C≡C)' }] }
    ],
    run: (v) => {
      const n = clamp(Math.round(toNum(v.n, 5)), 1, 20);
      const raw = txt(v.subs, '2-methyl, 3-ethyl');
      const ring = txt(v.ring, 'no') === 'yes';
      const suf = txt(v.unsat, 'ane');
      const stem = STEMS[n - 1] || ('C' + n);
      const parent = (ring ? 'cyclo' : '') + stem + suf;
      const list = items(raw).map((s) => {
        const t = s.replace(/[–—]/g, '-').trim();
        const m = t.match(/^(\d+)\s*-\s*([A-Za-z]+)$/) || t.match(/^(\d+)\s+([A-Za-z]+)$/);
        if (m) return { loc: parseInt(m[1], 10), name: m[2].toLowerCase() };
        const m2 = t.match(/^([A-Za-z]+)\s*[-@ ]?\s*(\d+)$/);
        if (m2) return { loc: parseInt(m2[2], 10), name: m2[1].toLowerCase() };
        return { loc: 0, name: t.toLowerCase() };
      }).filter((x) => x.name.length > 0);
      const sorted = list.slice().sort((a, b) => {
        if (a.name !== b.name) return a.name < b.name ? -1 : 1;
        return a.loc - b.loc;
      });
      const groups = [];
      sorted.forEach((s) => {
        const last = groups[groups.length - 1];
        if (last && last.name === s.name) last.locs.push(s.loc);
        else groups.push({ name: s.name, locs: [s.loc] });
      });
      const MULT = { 2: 'di', 3: 'tri', 4: 'tetra', 5: 'penta', 6: 'hexa' };
      const parts = groups.map((g) => {
        const locs = g.locs.slice().sort((a, b) => a - b).join(',');
        return locs + '-' + (g.locs.length > 1 ? (MULT[g.locs.length] || g.locs.length + '-') : '') + g.name;
      });
      const name = (parts.length ? parts.join('-') : '') + (parts.length ? '' : '') + parent;
      const formula = 'C' + n + 'H' + (ring ? 2 * n : 2 * n + 2);
      const mm = 12.011 * n + 1.008 * (ring ? 2 * n : 2 * n + 2);
      return [
        'Parent chain : ' + n + ' carbons -> ' + stem + ' + ' + suf,
        'Substituents : ' + (list.length ? list.map((x) => x.loc + '-' + x.name).join(', ') : 'none'),
        '',
        'Alphabetical assembly (prefixes di/tri are ignored for alphabetising):',
        '  ' + (groups.length ? groups.map((g) => g.name + ' (' + g.locs.join(',') + ')').join(' < ') : 'no substituents'),
        '',
        'IUPAC name   : ' + name,
        'Formula      : ' + formula + '   (fully saturated parent)',
        'Molar mass   : ' + nf(mm, 3) + ' g/mol',
        '',
        'Rules applied: longest chain as parent, lowest locant set, alphabetical order of substituents,',
        'hyphens between numbers and letters, commas between numbers, no space in the final name.'
      ].join('\n');
    }
  });

  const ORGREACT = {
    'Alkane halogenation': { reagents: 'X2 / UV light or heat', product: 'alkyl halide + HX', note: 'free-radical substitution, selectivity 3° > 2° > 1°' },
    'Alkene hydrogenation': { reagents: 'H2 / Pd-C', product: 'alkane', note: 'syn addition, both carbons get H' },
    'Alkene bromination': { reagents: 'Br2 in CCl4', product: 'vicinal dibromide', note: 'anti addition through a bromonium ion, decolourises bromine' },
    'Markovnikov hydration': { reagents: 'H2O / H2SO4 (or H3O+)', product: 'more substituted alcohol', note: 'carbocation intermediate, rearrangements possible' },
    'Hydroboration-oxidation': { reagents: '1. BH3-THF  2. H2O2 / NaOH', product: 'anti-Markovnikov alcohol', note: 'syn addition, no carbocation' },
    'Ozonolysis': { reagents: '1. O3  2. Zn / H2O', product: 'aldehydes or ketones', note: 'cleaves C=C, oxidative workup gives acids' },
    'Nucleophilic substitution': { reagents: 'NaCN, NaOH, NaOR, NH3, or halide', product: 'nitrile, alcohol, ether or amine', note: 'SN1 vs SN2 decided by substrate and nucleophile' },
    'Elimination': { reagents: 'KOH in ethanol, heat', product: 'alkene', note: 'Zaitsev product with small bases, Hofmann with bulky bases' },
    'Grignard formation': { reagents: 'Mg turnings in dry ether', product: 'R-MgX', note: 'strictly anhydrous, reacts with any acidic proton' },
    'Grignard addition': { reagents: '1. R-MgX  2. H3O+', product: 'alcohol (1°, 2° or 3°)', note: 'formaldehyde -> 1°, aldehyde -> 2°, ketone -> 3°' },
    'Esterification (Fischer)': { reagents: 'RCOOH + R\'OH / H2SO4, heat', product: 'ester + water', note: 'equilibrium, remove water to drive it' },
    'Saponification': { reagents: 'NaOH (aq), heat', product: 'carboxylate salt + alcohol', note: 'irreversible, soap making' },
    'Aromatic nitration': { reagents: 'conc. HNO3 / conc. H2SO4, 50 °C', product: 'nitroarene', note: 'nitronium ion NO2+ is the electrophile, meta director after' },
    'Aromatic Friedel-Crafts': { reagents: 'RCl or RCOCl / AlCl3', product: 'alkyl or acyl arene', note: 'fails on strongly deactivated rings, carbocation rearrangements' },
    'Aldol condensation': { reagents: 'dilute NaOH', product: 'β-hydroxy carbonyl, then enone', note: 'needs an α-hydrogen' },
    'Cannizzaro reaction': { reagents: 'conc. NaOH', product: 'alcohol + carboxylate', note: 'only for aldehydes without α-hydrogen' },
    'Oxidation of alcohols': { reagents: 'K2Cr2O7 / H2SO4 or PCC', product: 'aldehyde, ketone or carboxylic acid', note: '1° -> aldehyde -> acid, 2° -> ketone, 3° resistant' },
    'Reduction of carbonyls': { reagents: 'NaBH4 or LiAlH4', product: 'alcohol', note: 'LiAlH4 also reduces esters and acids' }
  };

  add({
    id: 'b17-qt-chemistry-organic-reactions',
    group: GC,
    cat: 'chemistry',
    name: 'Organic Reactions Library Tool',
    desc: 'Reagents, products and selectivity for standard organic transformations.',
    fields: [
      { k: 'name', l: 'Reaction', t: 'select', v: 'Aldol condensation', opts: Object.keys(ORGREACT).map((k) => ({ v: k, l: k })) },
      { k: 'all', l: 'Also list the whole library', t: 'select', v: 'no', opts: [{ v: 'no', l: 'no' }, { v: 'yes', l: 'yes' }] }
    ],
    run: (v) => {
      const nm = txt(v.name, 'Aldol condensation');
      const rec = ORGREACT[nm];
      if (!rec) return 'Choose one of: ' + Object.keys(ORGREACT).join(', ');
      const out = [
        'Reaction : ' + nm,
        'Reagents : ' + rec.reagents,
        'Product  : ' + rec.product,
        'Key point: ' + rec.note,
        '',
        'Work-up reminders: quench acidic reagents with saturated NaHCO3, dry over MgSO4, remove solvent on the rotavap.',
        'Track functional-group changes: oxidation state of the reacting carbon, new C-C bonds and stereocentres.'
      ];
      if (txt(v.all, 'no') === 'yes') {
        out.push('');
        out.push('Full library (' + Object.keys(ORGREACT).length + ' entries)');
        Object.keys(ORGREACT).forEach((k) => out.push('  ' + padR(k, 30) + ORGREACT[k].reagents));
      }
      return out.join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-oxidation-number',
    group: GC,
    cat: 'chemistry',
    name: 'Oxidation Number Calculator',
    desc: 'Assign oxidation states across a formula with worked rules and a charge-balance check.',
    fields: [
      { k: 'formula', l: 'Formula (ion charge optional)', t: 'text', v: 'KMnO4' },
      { k: 'charge', l: 'Overall charge', t: 'number', v: 0 },
      { k: 'target', l: 'Report element (blank = all)', t: 'text', v: 'Mn' }
    ],
    run: (v) => {
      const raw = txt(v.formula, 'KMnO4');
      const charge = toNum(v.charge, 0);
      const counts = parseFormula(raw);
      const els = Object.keys(counts);
      if (!els.length) return 'Enter a formula such as KMnO4, H2SO4, Cr2O7 or Fe2O3.';
      const ox = oxStates(counts, charge);
      const rowsOut = els.map((e) => {
        const val = ox[e];
        return padR('  ' + e, 10) + padL(counts[e], 5) + padL(nf(val, 2), 10) + padL(nf(val * counts[e], 2), 12);
      });
      const sum = els.reduce((s, e) => s + ox[e] * counts[e], 0);
      const target = txt(v.target, '').replace(/[^A-Za-z]/g, '');
      const tKey = els.find((e) => e.toLowerCase() === target.toLowerCase());
      const extra = [];
      if (tKey) {
        const val = ox[tKey];
        extra.push('Oxidation state of ' + tKey + ' = ' + nf(val, 2) + '  (' + tKey + (val > 0 ? ' ' + nf(val, 0) : '') + ')');
        extra.push(val > 0 ? tKey + ' carries a positive oxidation state - it has lost electron density relative to the free element.' : val < 0 ? tKey + ' carries a negative oxidation state - it has gained electron density relative to the free element.' : tKey + ' is in the elemental oxidation state.');
        const v2 = tKey === 'Fe' ? ['iron(II)', 'iron(III)'][Math.round(Math.abs(val)) - 2] : null;
        if (v2) extra.push('Common name: ' + v2);
      }
      return [
        'Formula: ' + raw + (charge ? '  charge ' + charge : ''),
        '',
        'Rules used, in order: F is always -1; O is -2 (positive only with F); halogens are -1 unless with O or F;',
        'H is +1 (or -1 with an electropositive metal); the remaining element takes the balance of the charge.',
        '',
        padR('  Element', 10) + padL('count', 5) + padL('ox. state', 10) + padL('total', 12),
        rowsOut.join('\n'),
        '',
        'Sum of oxidation numbers = ' + nf(sum, 2) + '  (must equal ' + charge + ')',
        sum === charge ? 'Charge balance check: OK' : 'Charge balance check: MISMATCH - check the formula or the charge.',
        extra.length ? '' : '',
        extra.join('\n'),
        '',
        'Typical values: O -2 (peroxide -1, superoxide -1/2), H +1 (hydride -1), group 1 +1, group 2 +2, Al +3.',
        'The sum of oxidation numbers in a neutral compound is zero; in an ion it equals the ion charge.'
      ].filter((x) => x !== '').join('\n');
    }
  });

  const AAMASS = { G: 57.02146, A: 71.03711, S: 87.03203, P: 97.05276, V: 99.06841, T: 101.04768, C: 103.00919, L: 113.08406, I: 113.08406, N: 114.04293, D: 115.02694, Q: 128.05858, K: 128.09496, E: 129.04259, M: 131.04049, H: 137.05891, F: 147.06841, R: 156.10111, Y: 163.06333, W: 186.07931 };
  const AANAME = { G: 'Gly', A: 'Ala', S: 'Ser', P: 'Pro', V: 'Val', T: 'Thr', C: 'Cys', L: 'Leu', I: 'Ile', N: 'Asn', D: 'Asp', Q: 'Gln', K: 'Lys', E: 'Glu', M: 'Met', H: 'His', F: 'Phe', R: 'Arg', Y: 'Tyr', W: 'Trp' };
  const AAPKA = { K: 10.54, R: 12.48, H: 6.0, D: 3.65, E: 4.25, C: 8.18, Y: 10.07 };

  add({
    id: 'b17-qt-chemistry-peptide',
    group: GC,
    cat: 'chemistry',
    name: 'Peptide Mass Calculator',
    desc: 'Peptide mass, charge versus pH, isoelectric point and composition from a one-letter sequence.',
    fields: [
      { k: 'seq', l: 'Peptide sequence (one-letter code)', t: 'text', v: 'ACDEFGHIK' },
      { k: 'ph', l: 'pH for the charge calculation', t: 'number', v: 7.0 }
    ],
    run: (v) => {
      const seq = txt(v.seq, 'ACDEFGHIK').toUpperCase().replace(/[^A-Z]/g, '');
      if (!seq.length) return 'Enter a peptide sequence using the one-letter amino acid codes, e.g. ACDEFGHIK.';
      const bad = seq.split('').filter((c) => AAMASS[c] == null);
      if (bad.length) return 'Unknown residue code(s): ' + bad.join(', ') + '\nValid codes: ' + Object.keys(AAMASS).join(' ');
      let mono = 18.01056;
      const comp = {};
      seq.split('').forEach((c) => { mono += AAMASS[c]; comp[c] = (comp[c] || 0) + 1; });
      const chargeAt = (pH) => {
        let z = 0;
        z += 1 / (1 + Math.pow(10, pH - 9.69));
        z -= 1 / (1 + Math.pow(10, 2.34 - pH));
        seq.split('').forEach((c) => {
          const pk = AAPKA[c];
          if (pk == null) return;
          if (c === 'K' || c === 'R' || c === 'H') z += 1 / (1 + Math.pow(10, pH - pk));
          else z -= 1 / (1 + Math.pow(10, pk - pH));
        });
        return z;
      };
      const pH = clamp(toNum(v.ph, 7), 0, 14);
      const z = chargeAt(pH);
      let lo = 0;
      let hi = 14;
      for (let i = 0; i < 200; i += 1) {
        const mid = (lo + hi) / 2;
        if (chargeAt(mid) > 0) lo = mid; else hi = mid;
      }
      const pI = (lo + hi) / 2;
      const compText = Object.keys(comp).sort().map((c) => AANAME[c] + '(' + comp[c] + ')').join(', ');
      const hydrophobic = seq.split('').filter((c) => 'AVILMFWY'.indexOf(c) >= 0).length;
      return [
        'Sequence: ' + seq + '   length ' + seq.length + ' residues',
        'Composition: ' + compText,
        '',
        'Monoisotopic mass = ' + nf(mono, 4) + ' Da',
        'Average-ish mass   = ' + nf(mono + 0.0004 * seq.length, 3) + ' Da',
        'Molar mass         = ' + nf(mono, 2) + ' g/mol',
        '',
        'Charge at pH ' + nf(pH, 2) + ' = ' + nf(z, 3) + '   (positive = cationic, negative = anionic)',
        'Isoelectric point pI ≈ ' + nf(pI, 2),
        'At pH below pI the peptide is protonated and migrates to the cathode in electrophoresis.',
        '',
        'Residue classes: hydrophobic ' + hydrophobic + ', polar ' + (seq.length - hydrophobic) + '.',
        'Net charge 0 occurs at pH = pI, the point of minimum solubility (proteins precipitate there).',
        'Add 1.008 Da for each N-terminal H considered separately in some conventions; the value above includes H2O.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-periodic-trends',
    group: GC,
    cat: 'chemistry',
    name: 'Periodic Trends Explorer Tool',
    desc: 'Look up element data and compare trends in electronegativity, radius and ionisation energy.',
    fields: [
      { k: 'a', l: 'Element A', t: 'text', v: 'Na' },
      { k: 'b', l: 'Element B', t: 'text', v: 'Cl' },
      { k: 'prop', l: 'Trend to compare', t: 'select', v: 'en', opts: [{ v: 'en', l: 'electronegativity' }, { v: 'r', l: 'atomic radius' }, { v: 'ie', l: 'first ionisation energy' }, { v: 'z', l: 'atomic number' }] }
    ],
    run: (v) => {
      const norm = (s) => {
        const t = txt(s, '').replace(/[^A-Za-z]/g, '');
        return t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : '';
      };
      const a = norm(v.a) || 'Na';
      const b = norm(v.b) || 'Cl';
      const A = ELEM[a];
      const B = ELEM[b];
      if (!A || !B) {
        const miss = !A ? a : b;
        return 'No data for "' + miss + '".\nAvailable: ' + Object.keys(ELEM).join(', ');
      }
      const block = (el) => {
        const g = el.g;
        if (g <= 2 || g === 18) return g === 18 ? 's/p (noble gas)' : 's';
        return g >= 13 ? 'p' : 'd';
      };
      const prop = txt(v.prop, 'en');
      const valOf = (el) => (prop === 'r' ? el.r : prop === 'ie' ? el.ie : prop === 'z' ? el.z : el.en);
      const va = valOf(A);
      const vb = valOf(B);
      const label = prop === 'r' ? 'atomic radius (pm)' : prop === 'ie' ? 'first IE (kJ/mol)' : prop === 'z' ? 'atomic number' : 'Pauling electronegativity';
      const cmp = va == null || vb == null ? 'n/a' : va > vb ? a + ' > ' + b : vb > va ? b + ' > ' + a : a + ' = ' + b;
      const samePeriod = A.p === B.p;
      const sameGroup = A.g === B.g;
      return [
        'Element data',
        padR('  property', 30) + padR(a, 12) + b,
        padR('  atomic number Z', 30) + padR(String(A.z), 12) + String(B.z),
        padR('  period', 30) + padR(String(A.p), 12) + String(B.p),
        padR('  group', 30) + padR(String(A.g), 12) + String(B.g),
        padR('  block', 30) + padR(block(A), 12) + block(B),
        padR('  electronegativity', 30) + padR(A.en == null ? '-' : nf(A.en, 2), 12) + (B.en == null ? '-' : nf(B.en, 2)),
        padR('  atomic radius (pm)', 30) + padR(String(A.r), 12) + String(B.r),
        padR('  first IE (kJ/mol)', 30) + padR(String(A.ie), 12) + String(B.ie),
        padR('  molar mass (g/mol)', 30) + padR(nf(MASS[a] || 0, 3), 12) + nf(MASS[b] || 0, 3),
        '',
        'Comparison on ' + label + ': ' + cmp,
        '',
        'Trend reasoning',
        samePeriod ? '  Same period: nuclear charge rises left to right, so radius falls while IE and electronegativity rise.'
          : sameGroup ? '  Same group: an extra shell each step down, so radius rises while IE and electronegativity fall.'
            : '  Different period and group: compare shell count first (radius), then effective nuclear charge (IE, EN).',
        '  Metallic character: ' + (A.en < 1.8 ? a + ' is the more metallic' : B.en < 1.8 ? b + ' is the more metallic' : 'both are non-metallic'),
        '  Cation/anion tendency: ' + (A.en < 2 ? a + ' tends to lose electrons' : a + ' tends to gain or share electrons') + '; ' + (B.en < 2 ? b + ' tends to lose electrons' : b + ' tends to gain or share electrons'),
        '',
        'Radius ratio r(' + a + ')/r(' + b + ') = ' + nf(safeDiv(A.r, B.r), 3),
        'IE ratio = ' + nf(safeDiv(A.ie, B.ie), 3)
      ].join('\n');
    }
  });

  const PG = {
    '2-0': { g: 'D∞h', sym: 'C∞ axis, σh, inversion centre, C2 perpendicular', ir: 'homonuclear stretch IR-inactive, Raman-active (diatomic)' },
    '3-0': { g: 'D3h', sym: 'C3 axis, 3 C2 axes, σh', ir: 'in-plane stretches IR active' },
    '3-1': { g: 'C2v', sym: 'C2 axis, 2 σv planes', ir: 'all three modes IR active' },
    '4-0': { g: 'Td', sym: '4 C3 axes, 3 S4 axes, 6 σd', ir: 'ν3 and ν4 IR active, ν1 and ν2 Raman active' },
    '4-1': { g: 'C3v', sym: 'C3 axis, 3 σv planes', ir: 'all modes IR and Raman active' },
    '4-2': { g: 'C2v', sym: 'C2 axis, 2 σv planes', ir: 'all three modes IR active' },
    '5-0': { g: 'D3h', sym: 'C3 axis, 3 C2 axes, σh', ir: 'several IR active modes' },
    '5-1': { g: 'C2v', sym: 'C2 axis, 2 σv planes', ir: 'all modes IR active' },
    '5-2': { g: 'C2v', sym: 'C2 axis, 2 σv planes', ir: 'all modes IR active' },
    '6-0': { g: 'Oh', sym: '3 C4 axes, 4 C3 axes, inversion centre, 9 mirror planes', ir: 'ν3 and ν4 IR active, ν1, ν2, ν5, ν6 Raman active' },
    '6-1': { g: 'C4v', sym: 'C4 axis, 4 σv planes', ir: 'all modes IR active' },
    '6-2': { g: 'D4h', sym: 'C4 axis, 4 C2 axes, σh, inversion centre', ir: 'mutual exclusion applies' }
  };

  add({
    id: 'b17-qt-chemistry-point-group',
    group: GC,
    cat: 'chemistry',
    name: 'Point Group Symmetry Tool',
    desc: 'Point group, symmetry elements and vibrational activity predicted from a VSEPR shape.',
    fields: [
      { k: 'bonded', l: 'Number of identical bonded atoms', t: 'number', v: 2 },
      { k: 'lone', l: 'Lone pairs on the central atom', t: 'number', v: 2 },
      { k: 'hetero', l: 'Ligands all identical?', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'yes' }, { v: 'no', l: 'no (lower symmetry)' }] }
    ],
    run: (v) => {
      const bonded = clamp(Math.round(toNum(v.bonded, 2)), 1, 6);
      const lone = clamp(Math.round(toNum(v.lone, 2)), 0, 4);
      const hetero = txt(v.hetero, 'yes') === 'no';
      const steric = bonded + lone;
      const key = steric + '-' + lone;
      const rec = PG[key] || PG[Math.min(steric, 6) + '-0'] || PG['2-0'];
      let group = rec.g;
      let note = '';
      if (hetero && group.indexOf('D') === 0) { group = group.replace('D', 'C'); note = 'Different ligands remove the C2 axes and mirror planes, lowering D to C.'; }
      if (hetero && group === 'Td') { group = 'C3v'; note = 'One substituted ligand lowers Td to C3v.'; }
      if (hetero && group === 'Oh') { group = 'C4v'; note = 'Monosubstitution lowers Oh to C4v.'; }
      const shapes = { '2-0': 'linear', '3-0': 'trigonal planar', '3-1': 'bent', '4-0': 'tetrahedral', '4-1': 'trigonal pyramidal', '4-2': 'bent', '5-0': 'trigonal bipyramidal', '5-1': 'seesaw', '5-2': 'T-shaped', '6-0': 'octahedral', '6-1': 'square pyramidal', '6-2': 'square planar' };
      return [
        'AX' + bonded + 'E' + lone + '  steric number ' + steric,
        'Shape        : ' + (shapes[key] || 'see geometry tables'),
        'Point group  : ' + group,
        '',
        'Symmetry elements: ' + rec.sym,
        'IR / Raman     : ' + rec.ir,
        note ? 'Symmetry note  : ' + note : 'Symmetry note  : all ligands identical, so the full symmetry is retained.',
        '',
        'Dipole moment: ' + (group === 'C1' || group[0] === 'C' && group !== 'C∞v' ? 'polar (no centre of symmetry, dipoles do not cancel)' : group === 'C∞v' ? 'polar (heteronuclear diatomic)' : 'non-polar (symmetry cancels the bond dipoles)'),
        'Chirality: ' + (['C1', 'C2', 'C3', 'D2', 'D3'].indexOf(group) >= 0 ? 'may be chiral (only proper axes, no mirror plane)' : 'not chiral - a mirror plane or inversion centre is present'),
        '',
        'Flow-chart reminder: look for the highest C axis, then for C2 axes perpendicular to it, then σh, then σv, then an improper axis S2n.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-polymer',
    group: GC,
    cat: 'chemistry',
    name: 'Polymer Molecular Weight Tool',
    desc: 'Number and weight average molar mass, polydispersity and Carothers conversion for a polymer.',
    fields: [
      { k: 'm0', l: 'Monomer molar mass (g/mol)', t: 'number', v: 104.15 },
      { k: 'dp', l: 'Degree of polymerisation', t: 'number', v: 1000 },
      { k: 'pdi', l: 'Polydispersity index Mw/Mn', t: 'number', v: 2 },
      { k: 'p', l: 'Fractional conversion (step growth)', t: 'number', v: 0.99 }
    ],
    run: (v) => {
      const m0 = Math.max(1e-6, toNum(v.m0, 104.15));
      const dp = Math.max(1, toNum(v.dp, 1000));
      const pdi = Math.max(1, toNum(v.pdi, 2));
      const p = clamp(toNum(v.p, 0.99), 0.0001, 0.999999);
      const mn = m0 * dp;
      const mw = mn * pdi;
      const carothers = 1 / (1 - p);
      const mnCarothers = m0 * carothers;
      const massConc = 1;
      return [
        'Polymer with repeat unit M0 = ' + nf(m0, 3) + ' g/mol',
        '',
        'From the degree of polymerisation',
        '  DP        = ' + nf(dp, 0),
        '  Mn        = M0 × DP = ' + nf(mn / 1000, 3) + ' kg/mol (' + nf(mn, 1) + ' g/mol)',
        '  Mw        = PDI × Mn = ' + nf(mw / 1000, 3) + ' kg/mol',
        '  PDI       = Mw/Mn = ' + nf(pdi, 3) + (pdi < 1.05 ? '  (very narrow, living polymerisation)' : pdi < 2 ? '  (narrow to moderate)' : '  (broad, typical of free-radical or branched polymer)'),
        '',
        'Step-growth (Carothers equation)',
        '  Xn = 1/(1-p) with p = ' + nf(p, 5) + '  ->  Xn = ' + nf(carothers, 1),
        '  Mn = M0·Xn = ' + nf(mnCarothers / 1000, 3) + ' kg/mol',
        '  To reach Mn = 100 kg/mol you need p = ' + nf(1 - m0 / 100000, 5),
        '',
        'Distribution',
        '  z-average Mz ≈ Mw × PDI = ' + nf(mw * pdi / 1000, 3) + ' kg/mol',
        '  Weight fraction with DP > 2×DPn is significant whenever PDI > 1.5.',
        '  Chain end concentration ≈ ' + nf(2 * massConc / mn * 1000, 5) + ' mol/kg of end groups',
        '',
        'At p = ' + nf(p, 4) + ' the number of unreacted functional groups is ' + nf((1 - p) * 100, 4) + ' % of the initial amount.'
      ].join('\n');
    }
  });

  const QUAL = {
    'Ag+': { flame: 'none (metallic bead)', tests: ['Add dilute HCl: white curdy precipitate of AgCl, soluble in ammonia', 'Add KI: yellow precipitate of AgI', 'Add K2CrO4: brick-red Ag2CrO4', 'Ammonia complex [Ag(NH3)2]+ forms and is destroyed by acid'], group: 'Group I cation (insoluble chloride)' },
    'Pb2+': { flame: 'bluish white', tests: ['Add dilute HCl: white PbCl2, soluble in hot water', 'Add KI: golden yellow PbI2, dissolves on heating and recrystallises on cooling', 'Add K2CrO4: yellow PbCrO4', 'Add H2S: black PbS'], group: 'Group I cation' },
    'Cu2+': { flame: 'green-blue', tests: ['Add NH4OH: pale blue precipitate, dissolves in excess to deep blue [Cu(NH3)4]2+', 'Add K4[Fe(CN)6]: chocolate-brown Cu2Fe(CN)6', 'Iron nail in solution deposits red copper'], group: 'Group II cation' },
    'Fe3+': { flame: 'none', tests: ['Add KSCN: blood-red [Fe(SCN)]2+', 'Add K4[Fe(CN)6]: Prussian blue Fe4[Fe(CN)6]3', 'Add NaOH: reddish-brown Fe(OH)3'], group: 'Group III cation' },
    'Zn2+': { flame: 'none (greenish tinge)', tests: ['Add NaOH: white gelatinous Zn(OH)2, soluble in excess to zincate', 'Add NH4OH: white precipitate soluble in excess', 'Add H2S in basic solution: white ZnS'], group: 'Group IV cation' },
    'Ca2+': { flame: 'brick red', tests: ['Add ammonium oxalate: white CaC2O4 precipitate insoluble in acetic acid', 'Add (NH4)2CO3: white CaCO3', 'Flame test: brick red'], group: 'Group IV cation' },
    'Ba2+': { flame: 'apple green', tests: ['Add dilute H2SO4: white BaSO4 insoluble in acids', 'Add K2CrO4: yellow BaCrO4', 'Flame test: apple green'], group: 'Group IV cation' },
    'NH4+': { flame: 'none', tests: ['Warm with NaOH: pungent ammonia gas turns damp red litmus blue', 'Nessler reagent: brown precipitate', 'Add sodium cobaltinitrite: yellow precipitate'], group: 'Group zero cation' },
    'Cl-': { flame: 'n/a', tests: ['Add AgNO3 in dilute HNO3: white AgCl, soluble in ammonia, reprecipitated by acid', 'Chromyl chloride test for ionic chlorides', 'Silver chloride darkens in light'], group: 'Anion - silver salt insoluble in dilute nitric acid' },
    'SO4 2-': { flame: 'n/a', tests: ['Add BaCl2 in dilute HCl: white BaSO4 insoluble in acids', 'Add lead acetate: white PbSO4', 'No decolourisation of permanganate (distinguishes from sulfite)'], group: 'Anion - barium salt insoluble in acid' },
    'CO3 2-': { flame: 'n/a', tests: ['Add dilute HCl: brisk effervescence of CO2, turns lime water milky', 'CO2 evolved is odourless and extinguishes a burning splint', 'BaCl2 gives a white precipitate soluble in dilute acid'], group: 'Anion - carbonate/bicarbonate' },
    'NO3-': { flame: 'n/a', tests: ['Brown ring test: FeSO4 plus conc. H2SO4 gives a brown ring of [Fe(H2O)5NO]2+', 'Devarda alloy gives ammonia', 'No precipitate with BaCl2 or AgNO3 in acid'], group: 'Anion - oxidising nitrogen oxyanion' }
  };

  add({
    id: 'b17-qt-chemistry-qualitative',
    group: GC,
    cat: 'chemistry',
    name: 'Qualitative Analysis Tool',
    desc: 'Confirmatory tests, precipitate colours and flame colours for common ions.',
    fields: [
      { k: 'ion', l: 'Ion to identify', t: 'select', v: 'Fe3+', opts: Object.keys(QUAL).map((k) => ({ v: k, l: k })) },
      { k: 'scheme', l: 'Show full scheme', t: 'select', v: 'no', opts: [{ v: 'no', l: 'no' }, { v: 'yes', l: 'yes' }] }
    ],
    run: (v) => {
      const ion = txt(v.ion, 'Fe3+');
      const rec = QUAL[ion];
      if (!rec) return 'Available ions: ' + Object.keys(QUAL).join(', ');
      const out = [
        'Ion: ' + ion,
        'Classification: ' + rec.group,
        'Flame colour : ' + rec.flame,
        '',
        'Confirmatory tests',
        rec.tests.map((t, i) => '  ' + (i + 1) + '. ' + t).join('\n'),
        '',
        'Practical notes: run tests on a fresh portion each time, acidify before adding group reagents,',
        'and confirm a positive result with a second independent test before reporting the ion.'
      ];
      if (txt(v.scheme, 'no') === 'yes') {
        out.push('');
        out.push('Group summary');
        Object.keys(QUAL).forEach((k) => out.push('  ' + padR(k, 8) + QUAL[k].group));
      }
      return out.join('\n');
    }
  });

  const REACTIONS = [
    { cat: 'combustion', eq: 'CH4 + 2O2 -> CO2 + 2H2O', dh: -890, note: 'complete combustion of methane' },
    { cat: 'combustion', eq: 'C3H8 + 5O2 -> 3CO2 + 4H2O', dh: -2220, note: 'propane fuel' },
    { cat: 'combustion', eq: 'C2H5OH + 3O2 -> 2CO2 + 3H2O', dh: -1367, note: 'ethanol combustion' },
    { cat: 'acid-base', eq: 'HCl + NaOH -> NaCl + H2O', dh: -57.3, note: 'strong acid strong base neutralisation' },
    { cat: 'acid-base', eq: 'CH3COOH + NaOH -> CH3COONa + H2O', dh: -55.8, note: 'weak acid, less exothermic' },
    { cat: 'acid-base', eq: 'NH3 + HCl -> NH4Cl', dh: -51.5, note: 'gas phase ammonium salt formation' },
    { cat: 'precipitation', eq: 'AgNO3 + NaCl -> AgCl + NaNO3', dh: -65.5, note: 'white curdy precipitate of AgCl' },
    { cat: 'precipitation', eq: 'BaCl2 + Na2SO4 -> BaSO4 + 2NaCl', dh: -19, note: 'white BaSO4 for sulfate test' },
    { cat: 'precipitation', eq: 'Pb(NO3)2 + 2KI -> PbI2 + 2KNO3', dh: -34, note: 'golden yellow PbI2' },
    { cat: 'redox', eq: 'Zn + CuSO4 -> ZnSO4 + Cu', dh: -217, note: 'single displacement, E°cell 1.10 V' },
    { cat: 'redox', eq: '2Mg + O2 -> 2MgO', dh: -1204, note: 'bright white combustion' },
    { cat: 'redox', eq: 'Fe + 2HCl -> FeCl2 + H2', dh: -87, note: 'iron displaces hydrogen' },
    { cat: 'redox', eq: '2KMnO4 + 16HCl -> 2KCl + 2MnCl2 + 5Cl2 + 8H2O', dh: -350, note: 'permanganate oxidises chloride' },
    { cat: 'gas-evolution', eq: 'CaCO3 + 2HCl -> CaCl2 + CO2 + H2O', dh: -15, note: 'carbonate test, lime water milky' },
    { cat: 'gas-evolution', eq: 'Zn + H2SO4 -> ZnSO4 + H2', dh: -154, note: 'hydrogen from dilute acid' },
    { cat: 'gas-evolution', eq: 'NH4Cl + NaOH -> NaCl + NH3 + H2O', dh: 22, note: 'ammonium test, pungent gas' },
    { cat: 'thermal', eq: 'CaCO3 -> CaO + CO2', dh: 178, note: 'limestone decomposition, endothermic' },
    { cat: 'thermal', eq: '2NaHCO3 -> Na2CO3 + CO2 + H2O', dh: 129, note: 'baking soda decomposition' },
    { cat: 'thermal', eq: 'NH4NO3(s) -> N2O + 2H2O', dh: -37, note: 'ammonium nitrate decomposition' },
    { cat: 'synthesis', eq: 'N2 + 3H2 -> 2NH3', dh: -92, note: 'Haber process, high pressure, iron catalyst' },
    { cat: 'synthesis', eq: '2SO2 + O2 -> 2SO3', dh: -198, note: 'contact process, vanadium pentoxide' },
    { cat: 'synthesis', eq: 'CaO + H2O -> Ca(OH)2', dh: -64, note: 'slaking of lime' }
  ];

  add({
    id: 'b17-qt-chemistry-reaction-library',
    group: GC,
    cat: 'chemistry',
    name: 'Reaction Library Explorer Tool',
    desc: 'Browse balanced inorganic reactions by category with enthalpies and observations.',
    fields: [
      { k: 'cat', l: 'Category', t: 'select', v: 'all', opts: [{ v: 'all', l: 'all reactions' }, { v: 'combustion', l: 'combustion' }, { v: 'acid-base', l: 'acid-base' }, { v: 'precipitation', l: 'precipitation' }, { v: 'redox', l: 'redox' }, { v: 'gas-evolution', l: 'gas evolution' }, { v: 'thermal', l: 'thermal decomposition' }, { v: 'synthesis', l: 'synthesis' }] },
      { k: 'q', l: 'Filter by text (blank = no filter)', t: 'text', v: '' }
    ],
    run: (v) => {
      const cat = txt(v.cat, 'all');
      const q = txt(v.q, '').toLowerCase();
      const list = REACTIONS.filter((r) => (cat === 'all' || r.cat === cat) && (!q || (r.eq + ' ' + r.note).toLowerCase().indexOf(q) >= 0));
      if (!list.length) return 'No reactions match. Try category "all" and an empty filter.';
      const body = list.map((r) => padR('  ' + r.cat, 18) + padL(nf(r.dh, 1) + ' kJ', 12) + '  ' + r.eq + '\n' + padR('', 32) + r.note).join('\n');
      const exo = list.filter((r) => r.dh < 0).length;
      return [
        'Reaction library - ' + list.length + ' entries' + (cat === 'all' ? '' : ' in "' + cat + '"') + (q ? ' matching "' + q + '"' : ''),
        '',
        padR('  Category', 18) + padL('ΔH°', 12) + '  Equation',
        body,
        '',
        'Exothermic: ' + exo + '   Endothermic: ' + (list.length - exo),
        'Enthalpies are standard molar values at 298 K; the sign convention is for the reaction as written.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-redox-balance',
    group: GC,
    cat: 'chemistry',
    name: 'Redox Balance Calculator',
    desc: 'Balance a redox equation and trace the oxidation-number changes and electron transfer.',
    fields: [
      { k: 'eq', l: 'Unbalanced redox equation', t: 'text', v: 'Fe2+ + MnO4- + H+ -> Fe3+ + Mn2+ + H2O' },
      { k: 'medium', l: 'Medium', t: 'select', v: 'acidic', opts: [{ v: 'acidic', l: 'acidic' }, { v: 'basic', l: 'basic' }] }
    ],
    run: (v) => {
      const eq = txt(v.eq, 'Fe2+ + MnO4- + H+ -> Fe3+ + Mn2+ + H2O');
      const medium = txt(v.medium, 'acidic');
      const res = balanceEquation(eq);
      if (!res.ok) return 'Could not balance: ' + eq + '\n' + res.msg + '\nTip: write each ion as a species, e.g. Fe2+ + MnO4- + H+ -> Fe3+ + Mn2+ + H2O (charges are ignored by the atom balance).';
      const leftText = res.left.map((s) => (s.c === 1 ? '' : s.c) + s.f).join(' + ');
      const rightText = res.right.map((s) => (s.c === 1 ? '' : s.c) + s.f).join(' + ');
      const changes = [];
      res.els.forEach((el) => {
        const oxL = res.left.map((sp) => oxStates(sp.counts, sp.q || 0)[el]);
        const oxR = res.right.map((sp) => oxStates(sp.counts, sp.q || 0)[el]);
        const validL = oxL.filter((x) => fin(x));
        const validR = oxR.filter((x) => fin(x));
        if (!validL.length || !validR.length) return;
        const l = validL[0];
        const r = validR[0];
        if (Math.abs(l - r) > 1e-9) {
          let atoms = 0;
          res.left.forEach((sp) => { atoms += (parseFormula(sp.f)[el] || 0) * sp.c; });
          changes.push({ el, from: l, to: r, atoms, electrons: Math.abs(l - r) * atoms });
        }
      });
      const totalE = changes.length ? changes[0].electrons : 0;
      const linesOut = [
        'Balanced: ' + leftText + ' -> ' + rightText,
        'Medium: ' + medium + (medium === 'basic' ? '  (convert H+ and H2O to OH- and H2O for the basic form)' : ''),
        '',
        'Oxidation-number changes',
        changes.length ? changes.map((c) => '  ' + padR(c.el, 6) + nf(c.from, 2) + ' -> ' + nf(c.to, 2) + '   ' + (c.to > c.from ? 'oxidised (loses electrons)' : 'reduced (gains electrons)') + '   electrons per balanced equation: ' + nf(c.electrons, 0)).join('\n') : '  no element changes oxidation state - this is not a redox reaction',
        '',
        'Electrons transferred = ' + nf(totalE, 0),
        changes.length ? 'Oxidising agent : the species containing ' + (changes.filter((c) => c.to < c.from).map((c) => c.el).join(', ') || 'none') + ' (it is reduced)' : '',
        changes.length ? 'Reducing agent : the species containing ' + (changes.filter((c) => c.to > c.from).map((c) => c.el).join(', ') || 'none') + ' (it is oxidised)' : '',
        '',
        'H+ and H2O were included as species so that H and O balance automatically; in basic medium add OH- to both sides instead.',
        'Check: total charge on each side must be equal once the ionic charges are restored.'
      ];
      return linesOut.filter((x) => x !== '').join('\n');
    }
  });

  function chargeOfIonText(f) {
    const m = String(f).match(/(\d*)([+-])$/);
    if (!m) return 0;
    const mag = m[1] ? parseInt(m[1], 10) : 1;
    return m[2] === '-' ? -mag : mag;
  }

  add({
    id: 'b17-qt-chemistry-redox-titration',
    group: GC,
    cat: 'chemistry',
    name: 'Redox Titration Calculator',
    desc: 'Normality, equivalents, analyte molarity, mass and percent purity for a redox titration.',
    fields: [
      { k: 'mt', l: 'Titrant concentration (mol/L)', t: 'number', v: 0.02 },
      { k: 'vt', l: 'Titrant volume (mL)', t: 'number', v: 24.5 },
      { k: 'nt', l: 'n-factor of the titrant', t: 'number', v: 5 },
      { k: 'vs', l: 'Sample volume (mL)', t: 'number', v: 25 },
      { k: 'na', l: 'n-factor of the analyte', t: 'number', v: 1 },
      { k: 'mw', l: 'Analyte molar mass (g/mol)', t: 'number', v: 55.845 },
      { k: 'mass', l: 'Sample mass for purity (g, 0 = skip)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const Mt = Math.max(0, toNum(v.mt, 0.02));
      const Vt = Math.max(0, toNum(v.vt, 24.5));
      const nt = Math.max(1, toNum(v.nt, 5));
      const Vs = Math.max(1e-6, toNum(v.vs, 25));
      const na = Math.max(1, toNum(v.na, 1));
      const mw = Math.max(1e-6, toNum(v.mw, 55.845));
      const mass = Math.max(0, toNum(v.mass, 0));
      const molT = (Mt * Vt) / 1000;
      const equiv = molT * nt;
      const molA = equiv / na;
      const concA = (molA * 1000) / Vs;
      const massA = molA * mw;
      const purity = mass > 0 ? (massA / mass) * 100 : NaN;
      const normT = Mt * nt;
      return [
        'Redox titration',
        '  Titrant: ' + nf(Mt, 5) + ' M, ' + nf(Vt, 3) + ' mL, n-factor ' + nf(nt, 0),
        '  Normality of titrant = M × n = ' + nf(normT, 4) + ' N',
        '  Moles of titrant    = ' + nf(molT, 7) + ' mol',
        '  Equivalents         = mol × n = ' + nf(equiv, 7),
        '',
        'Analyte (n-factor ' + nf(na, 0) + ')',
        '  Moles of analyte    = equivalents / n = ' + nf(molA, 7) + ' mol',
        '  Concentration       = ' + nf(concA, 5) + ' mol/L in ' + nf(Vs, 2) + ' mL',
        '  Mass in the aliquot = ' + nf(massA, 5) + ' g',
        '  Molarity in g/L     = ' + nf(concA * mw, 4) + ' g/L',
        fin(purity) ? '  Percent purity      = ' + nf(purity, 2) + ' %' : '  Percent purity: enter a sample mass to compute.',
        '',
        'Equivalence relation: n1·M1·V1 = n2·M2·V2 with n the electrons exchanged per formula unit.',
        'Example n-factors: KMnO4 in acid 5, K2Cr2O7 6, thiosulfate 1, Fe2+ 1, oxalate 2.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-salt-hydrolysis',
    group: GC,
    cat: 'chemistry',
    name: 'Salt Hydrolysis pH Calculator',
    desc: 'pH of a salt solution from the strength of its parent acid and base, with degree of hydrolysis.',
    fields: [
      { k: 'type', l: 'Salt type', t: 'select', v: 'wa-sb', opts: [{ v: 'sa-sb', l: 'strong acid + strong base (NaCl)' }, { v: 'wa-sb', l: 'weak acid + strong base (CH3COONa)' }, { v: 'sa-wb', l: 'strong acid + weak base (NH4Cl)' }, { v: 'wa-wb', l: 'weak acid + weak base (NH4CH3COO)' }] },
      { k: 'c', l: 'Salt concentration (mol/L)', t: 'number', v: 0.1 },
      { k: 'ka', l: 'Ka of the weak acid', t: 'number', v: 0.000018 },
      { k: 'kb', l: 'Kb of the weak base', t: 'number', v: 0.000018 },
      { k: 'temp', l: 'Temperature (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const type = txt(v.type, 'wa-sb');
      const c = Math.max(1e-9, toNum(v.c, 0.1));
      const Ka = Math.max(1e-14, toNum(v.ka, 1.8e-5));
      const Kb = Math.max(1e-14, toNum(v.kb, 1.8e-5));
      const T = toNum(v.temp, 298.15);
      const Kw = 1e-14;
      const pKw = 14;
      let pH = 7;
      let h = 0;
      let detail = '';
      if (type === 'sa-sb') {
        pH = 7;
        detail = 'Both parent ions are spectators, so the solution stays neutral at 25 °C.';
      } else if (type === 'wa-sb') {
        const Kb2 = Kw / Ka;
        const oh = Math.sqrt(Kb2 * c);
        h = oh / c;
        pH = pKw + Math.log10(oh);
        detail = 'The anion hydrolyses: A- + H2O <-> HA + OH-. Kb = Kw/Ka = ' + nf(Kb2, 3) + '.';
      } else if (type === 'sa-wb') {
        const Ka2 = Kw / Kb;
        const hh = Math.sqrt(Ka2 * c);
        h = hh / c;
        pH = -Math.log10(hh);
        detail = 'The cation hydrolyses: BH+ + H2O <-> B + H3O+. Ka = Kw/Kb = ' + nf(Ka2, 3) + '.';
      } else {
        pH = 7 + 0.5 * (Math.log10(Ka) - Math.log10(Kb));
        h = Math.sqrt(Kw / (Ka * Kb));
        detail = 'Both ions hydrolyse; pH ≈ 7 + ½(pKa - pKb) and is nearly independent of concentration.';
      }
      const pOH = pKw - pH;
      return [
        'Salt type: ' + type,
        'Concentration = ' + nf(c, 4) + ' M   Ka (acid) = ' + nf(Ka, 3) + '   Kb (base) = ' + nf(Kb, 3) + '   T = ' + nf(T, 2) + ' K',
        '',
        detail,
        '',
        'pH   = ' + nf(pH, 3),
        'pOH  = ' + nf(pOH, 3),
        '[H+] = ' + nf(Math.pow(10, -pH), 4) + ' M',
        '[OH-]= ' + nf(Math.pow(10, -pOH), 4) + ' M',
        'Degree of hydrolysis = ' + nf(h * 100, 4) + ' %',
        'Solution is ' + (pH > 7.05 ? 'basic' : pH < 6.95 ? 'acidic' : 'neutral'),
        '',
        'Hydrolysis constants: Kh = Kw/Ka (for an anion) or Kw/Kb (for a cation).',
        'Dilution increases the degree of hydrolysis but moves pH only slowly (square-root dependence).'
      ].join('\n');
    }
  });

  const VALENCE = { C: 4, N: 3, O: 2, S: 2, P: 3, F: 1, Cl: 1, Br: 1, I: 1, B: 3, Si: 4 };

  function parseSmiles(smi) {
    const s = String(smi || '').replace(/\s+/g, '');
    const atoms = [];
    const bonds = [];
    const ringMap = {};
    const branchStack = [];
    let prev = -1;
    let bondOrder = 1;
    let rings = 0;
    let i = 0;
    const addBond = (a, b, ord) => {
      if (a < 0 || b < 0) return;
      let o = ord;
      if (o === 1 && atoms[a].aromatic && atoms[b].aromatic) o = 1.5;
      atoms[a].order += o;
      atoms[b].order += o;
      bonds.push([a, b, o]);
    };
    while (i < s.length) {
      const ch = s[i];
      if (ch === '(') { branchStack.push(prev); i += 1; continue; }
      if (ch === ')') { prev = branchStack.pop(); i += 1; continue; }
      if (ch === '-' || ch === '=' || ch === '#' || ch === '/' || ch === '\\' || ch === ':') {
        bondOrder = ch === '=' ? 2 : ch === '#' ? 3 : 1;
        i += 1;
        continue;
      }
      if (ch === '.') { prev = -1; i += 1; continue; }
      if (/[0-9]/.test(ch)) {
        const d = ch;
        if (ringMap[d] == null) {
          ringMap[d] = { atom: prev, ord: bondOrder };
          rings += 1;
        } else {
          const rec = ringMap[d];
          addBond(rec.atom, prev, Math.max(rec.ord, bondOrder));
          delete ringMap[d];
        }
        bondOrder = 1;
        i += 1;
        continue;
      }
      let el = '';
      let aromatic = false;
      let hExplicit = null;
      let charge = 0;
      if (ch === '[') {
        const end = s.indexOf(']', i);
        const inner = s.slice(i + 1, end < 0 ? s.length : end);
        i = end < 0 ? s.length : end + 1;
        const mm = inner.match(/^(\d*)([A-Za-z][a-z]?)/);
        el = mm ? mm[2] : 'C';
        if (el.length === 1 && el === el.toLowerCase()) { aromatic = true; el = el.toUpperCase(); }
        const hm = inner.match(/H(\d*)/);
        if (hm) hExplicit = hm[1] ? parseInt(hm[1], 10) : 1;
        const cm = inner.match(/([+-])(\d*)/);
        if (cm) charge = (cm[1] === '+' ? 1 : -1) * (cm[2] ? parseInt(cm[2], 10) : 1);
      } else if (/[A-Z]/.test(ch)) {
        el = ch;
        i += 1;
        if (i < s.length && /[a-z]/.test(s[i])) {
          const two = el + s[i];
          if (MASS[two] != null) { el = two; i += 1; }
        }
      } else if (/[a-z]/.test(ch)) {
        el = ch.toUpperCase();
        aromatic = true;
        i += 1;
      } else {
        i += 1;
        continue;
      }
      const idx = atoms.length;
      atoms.push({ el, aromatic, order: 0, hExplicit, charge });
      if (prev >= 0) addBond(prev, idx, bondOrder);
      prev = idx;
      bondOrder = 1;
    }
    atoms.forEach((a) => {
      if (a.hExplicit != null) { a.h = a.hExplicit; return; }
      if (a.aromatic) {
        a.h = Math.max(0, Math.round((4 - a.order) ));
        return;
      }
      const v = VALENCE[a.el];
      a.h = v == null ? 0 : Math.max(0, Math.round(v - a.order + a.charge));
    });
    let formula = {};
    atoms.forEach((a) => { formula[a.el] = (formula[a.el] || 0) + 1; });
    let hTotal = atoms.reduce((t, a) => t + a.h, 0);
    if (hTotal > 0) formula.H = (formula.H || 0) + hTotal;
    return { atoms, bonds, formula, rings, charge: atoms.reduce((t, a) => t + a.charge, 0) };
  }

  add({
    id: 'b17-qt-chemistry-smiles',
    group: GC,
    cat: 'chemistry',
    name: 'SMILES Formula Calculator',
    desc: 'Molecular formula, molar mass and structural counts from a SMILES string.',
    fields: [
      { k: 'smi', l: 'SMILES', t: 'text', v: 'CC(=O)Oc1ccccc1C(=O)O' },
      { k: 'label', l: 'Name / label', t: 'text', v: 'aspirin' }
    ],
    run: (v) => {
      const smi = txt(v.smi, 'CC(=O)Oc1ccccc1C(=O)O');
      let p;
      try { p = parseSmiles(smi); } catch (e) { return 'Could not parse the SMILES: ' + smi; }
      if (!p.atoms.length) return 'Empty structure. Try a SMILES such as CCO, c1ccccc1 or CC(=O)O.';
      const keys = Object.keys(p.formula).sort();
      const hill = (keys.indexOf('C') >= 0 ? ['C'] : []).concat(keys.filter((k) => k !== 'C').sort()).map((k) => k + (p.formula[k] > 1 ? p.formula[k] : '')).join('');
      let mass = 0;
      let unknown = '';
      keys.forEach((k) => { if (MASS[k] == null) unknown = k; else mass += MASS[k] * p.formula[k]; });
      const cCount = p.formula.C || 0;
      const hCount = p.formula.H || 0;
      const halogens = (p.formula.F || 0) + (p.formula.Cl || 0) + (p.formula.Br || 0) + (p.formula.I || 0);
      const nCount = p.formula.N || 0;
      const dbe = (2 * cCount + 2 + nCount - hCount - halogens) / 2;
      const counts = keys.map((k) => padR('  ' + k, 6) + padL(p.formula[k], 6) + padL(MASS[k] == null ? '-' : nf(MASS[k], 3), 10) + padL(MASS[k] == null ? '-' : nf(MASS[k] * p.formula[k], 3), 12));
      return [
        'SMILES: ' + smi + (txt(v.label, '') ? '   (' + txt(v.label, '') + ')' : ''),
        '',
        'Molecular formula : ' + hill,
        'Molar mass        : ' + (unknown ? 'n/a for ' + unknown : nf(mass, 4) + ' g/mol'),
        'Heavy atoms       : ' + p.atoms.length,
        'Bonds (explicit)  : ' + p.bonds.length,
        'Ring closures     : ' + p.rings,
        'Formal charge     : ' + nf(p.charge, 0),
        'Degree of unsaturation = (2C + 2 + N - H - X)/2 = ' + nf(dbe, 1),
        '',
        padR('  Atom', 6) + padL('count', 6) + padL('at. mass', 10) + padL('subtotal', 12),
        counts.join('\n'),
        '',
        'Interpretation: each ring closure in the SMILES is one ring, and each unit of DBE above the ring count is a π bond.',
        'Aromatic atoms (lower case) are counted with bond order 1.5, so benzene gives C6H6.',
        'Limits: stereochemistry markers, isotopes and multi-digit ring bonds are read as plain bonds.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-solubility-curve',
    group: GC,
    cat: 'chemistry',
    name: 'Solubility Curve Calculator',
    desc: 'Two-point van\'t Hoff fit of a solubility curve, solubility at any temperature and crystal yield on cooling.',
    fields: [
      { k: 's1', l: 'Solubility at T1 (g per 100 g solvent)', t: 'number', v: 39.8 },
      { k: 't1', l: 'T1 (°C, the hot starting point)', t: 'number', v: 100 },
      { k: 's2', l: 'Solubility at T2 (g per 100 g solvent)', t: 'number', v: 35.7 },
      { k: 't2', l: 'T2 (°C, the cold reference point)', t: 'number', v: 0 },
      { k: 'tt', l: 'Target temperature (°C)', t: 'number', v: 25 },
      { k: 'solv', l: 'Mass of solvent (g)', t: 'number', v: 100 }
    ],
    run: (v) => {
      const S1 = Math.max(1e-6, toNum(v.s1, 35.7));
      const T1c = toNum(v.t1, 0);
      const S2 = Math.max(1e-6, toNum(v.s2, 39.8));
      const T2c = toNum(v.t2, 100);
      const Ttc = toNum(v.tt, 25);
      const solv = Math.max(0, toNum(v.solv, 100));
      const T1 = T1c + 273.15;
      const T2 = T2c + 273.15;
      const Tt = Ttc + 273.15;
      const B = (Math.log(S2) - Math.log(S1)) / (1 / T2 - 1 / T1);
      const A = Math.log(S1) - B / T1;
      const S = (T) => Math.exp(A + B / T);
      const St = S(Tt);
      const dissolved1 = (S1 * solv) / 100;
      const dissolvedT = (St * solv) / 100;
      const crystals = Math.max(0, dissolved1 - dissolvedT);
      const yieldPct = dissolved1 > 0 ? (crystals / dissolved1) * 100 : NaN;
      const dH = -B * 8.314 / 1000;
      const rowsOut = [];
      for (let i = 0; i <= 4; i += 1) {
        const Tc = T1c + ((T2c - T1c) * i) / 4;
        rowsOut.push(padR('  ' + nf(Tc, 1) + ' °C', 12) + padL(nf(S(Tc + 273.15), 2), 10) + padL(nf(S(Tc + 273.15) * solv / 100, 2), 14) + ' g dissolved');
      }
      return [
        'Solubility data: ' + nf(S1, 3) + ' g/100 g at ' + nf(T1c, 1) + ' °C, ' + nf(S2, 3) + ' g/100 g at ' + nf(T2c, 1) + ' °C',
        '',
        'van\'t Hoff fit: ln S = A + B/T',
        '  B = (ln S2 - ln S1)/(1/T2 - 1/T1) = ' + nf(B, 1) + ' K',
        '  A = ln S1 - B/T1 = ' + nf(A, 4),
        '  Implied enthalpy of solution ΔH = -B·R = ' + nf(dH, 2) + ' kJ/mol (' + (dH > 0 ? 'endothermic, solubility rises with T' : 'exothermic, solubility falls with T') + ')',
        '',
        'Solubility at ' + nf(Ttc, 1) + ' °C = ' + nf(St, 3) + ' g per 100 g solvent',
        '  In ' + nf(solv, 2) + ' g of solvent: ' + nf(dissolvedT, 3) + ' g dissolves',
        '',
        'Cooling crystallisation',
        '  Dissolved at ' + nf(T1c, 1) + ' °C : ' + nf(dissolved1, 3) + ' g',
        '  Still dissolved at ' + nf(Ttc, 1) + ' °C : ' + nf(dissolvedT, 3) + ' g',
        '  Crystals recovered  : ' + nf(crystals, 3) + ' g (' + nf(yieldPct, 2) + ' % of the dissolved mass)',
        '',
        'Curve samples',
        rowsOut.join('\n'),
        '',
        'Real curves are fitted with more points; a two-point fit assumes ΔH of solution is constant over the range.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-solution',
    group: GC,
    cat: 'chemistry',
    name: 'Solution Concentration Calculator',
    desc: 'Dilution, molarity, molality, mass percent, ppm and mole fraction conversions.',
    fields: [
      { k: 'mode', l: 'Calculation', t: 'select', v: 'molarity', opts: [{ v: 'molarity', l: 'molarity from mass' }, { v: 'dilution', l: 'dilution M1V1 = M2V2' }, { v: 'molality', l: 'molality from molarity and density' }, { v: 'percent', l: 'mass percent and ppm' }] },
      { k: 'm1', l: 'M1 / molarity (mol/L)', t: 'number', v: 2 },
      { k: 'v1', l: 'V1 (mL)', t: 'number', v: 25 },
      { k: 'm2', l: 'M2 target (mol/L)', t: 'number', v: 0.5 },
      { k: 'v2', l: 'V2 (mL)', t: 'number', v: 250 },
      { k: 'mass', l: 'Solute mass (g)', t: 'number', v: 5.844 },
      { k: 'mw', l: 'Solute molar mass (g/mol)', t: 'number', v: 58.44 },
      { k: 'dens', l: 'Solution density (g/mL)', t: 'number', v: 1.0 }
    ],
    run: (v) => {
      const mode = txt(v.mode, 'molarity');
      const M1 = Math.max(0, toNum(v.m1, 2));
      const V1 = Math.max(0, toNum(v.v1, 25));
      const M2 = Math.max(0, toNum(v.m2, 0.5));
      const V2 = Math.max(0, toNum(v.v2, 250));
      const mass = Math.max(0, toNum(v.mass, 5.844));
      const mw = Math.max(1e-6, toNum(v.mw, 58.44));
      const dens = Math.max(1e-6, toNum(v.dens, 1));
      if (mode === 'dilution') {
        const need = (M2 * V2) / Math.max(1e-9, M1);
        return [
          'Dilution: M1V1 = M2V2',
          '  Stock M1 = ' + nf(M1, 4) + ' M, target M2 = ' + nf(M2, 4) + ' M in V2 = ' + nf(V2, 2) + ' mL',
          '  V1 required = M2V2/M1 = ' + nf(need, 3) + ' mL of stock',
          '  Water (or solvent) to add = ' + nf(V2 - need, 3) + ' mL',
          '',
          'Dilution factor = ' + nf(safeDiv(M1, M2), 3) + ' (1 part stock + ' + nf(safeDiv(M1 - M2, M2), 3) + ' parts solvent)',
          'Moles of solute are conserved: ' + nf(M1 * need / 1000, 6) + ' mol = ' + nf(M2 * V2 / 1000, 6) + ' mol',
          'Add the stock to part of the water, then make up to the mark - never add water to concentrated acid.'
        ].join('\n');
      }
      if (mode === 'molality') {
        const m = (1000 * M1) / Math.max(1e-9, 1000 * dens - M1 * mw);
        return [
          'Molarity to molality',
          '  M = ' + nf(M1, 4) + ' mol/L, density = ' + nf(dens, 4) + ' g/mL, solute M = ' + nf(mw, 3) + ' g/mol',
          '  Mass of 1 L of solution = ' + nf(dens * 1000, 2) + ' g',
          '  Mass of solute = M × MW = ' + nf(M1 * mw, 3) + ' g',
          '  Mass of solvent = ' + nf(dens * 1000 - M1 * mw, 3) + ' g',
          '  Molality m = n/kg solvent = ' + nf(m, 4) + ' mol/kg',
          '',
          'For dilute aqueous solutions M ≈ m because 1 L of water weighs about 1 kg.',
          'Mole fraction of solute = ' + nf(safeDiv(M1, M1 + (dens * 1000 - M1 * mw) / 18.015), 5)
        ].join('\n');
      }
      if (mode === 'percent') {
        const mol = mass / mw;
        const volSol = (mass / dens);
        const pct = (mass / (mass + 100)) * 100;
        return [
          'Mass percent and ppm',
          '  Solute ' + nf(mass, 4) + ' g in 100 g of solvent',
          '  Mass percent w/w = ' + nf(pct, 4) + ' %',
          '  ppm = ' + nf(pct * 10000, 2) + ' ppm (µg/g)',
          '  Molality = ' + nf((mol / 0.1), 4) + ' mol/kg',
          '  Volume of solute assuming the given density = ' + nf(volSol, 4) + ' mL',
          '',
          'Conversions: 1 % w/w = 10 000 ppm = 10 g/L for a dilute aqueous solution.',
          'mg/L equals ppm only when the solution density is 1.00 g/mL.'
        ].join('\n');
      }
      const mol = mass / mw;
      const volumeL = Math.max(1e-9, V2 / 1000);
      const molarity = mol / volumeL;
      const molality = mol / Math.max(1e-9, (dens * V2 - mass) / 1000);
      return [
        'Molarity from mass',
        '  Mass = ' + nf(mass, 4) + ' g of M = ' + nf(mw, 3) + ' g/mol',
        '  Moles = ' + nf(mol, 5) + ' mol',
        '  Final volume = ' + nf(V2, 2) + ' mL = ' + nf(volumeL, 4) + ' L',
        '  Molarity = ' + nf(molarity, 5) + ' mol/L',
        '  Mass concentration = ' + nf(mass / volumeL, 4) + ' g/L',
        '  Molality (density ' + nf(dens, 3) + ' g/mL) = ' + nf(molality, 4) + ' mol/kg',
        '  Normality for a 1-electron species = ' + nf(molarity, 5) + ' N',
        '',
        'Weigh ' + nf(mass, 4) + ' g, transfer quantitatively to a ' + nf(V2, 0) + ' mL volumetric flask, dissolve and make up to the mark.',
        'Moles = M × V(L) and mass = moles × MW are the two relations used throughout.'
      ].join('\n');
    }
  });

  const SOLV = [
    { n: 'Water', eps: 80.1, bp: 100, d: 1.0, pi: 10.2, mix: 'miscible' },
    { n: 'Methanol', eps: 32.7, bp: 64.7, d: 0.792, pi: 6.6, mix: 'miscible' },
    { n: 'Ethanol', eps: 24.5, bp: 78.4, d: 0.789, pi: 5.2, mix: 'miscible' },
    { n: 'Acetonitrile', eps: 37.5, bp: 82, d: 0.786, pi: 6.2, mix: 'miscible' },
    { n: 'Acetone', eps: 20.7, bp: 56.1, d: 0.784, pi: 5.1, mix: 'miscible' },
    { n: 'DMSO', eps: 46.7, bp: 189, d: 1.092, pi: 7.2, mix: 'miscible' },
    { n: 'DMF', eps: 36.7, bp: 153, d: 0.944, pi: 6.4, mix: 'miscible' },
    { n: 'THF', eps: 7.6, bp: 66, d: 0.889, pi: 4.0, mix: 'miscible' },
    { n: 'Dichloromethane', eps: 8.9, bp: 39.6, d: 1.327, pi: 3.1, mix: 'immiscible' },
    { n: 'Chloroform', eps: 4.8, bp: 61.2, d: 1.489, pi: 4.1, mix: 'immiscible' },
    { n: 'Diethyl ether', eps: 4.3, bp: 34.6, d: 0.713, pi: 2.8, mix: 'partly' },
    { n: 'Ethyl acetate', eps: 6.0, bp: 77.1, d: 0.902, pi: 4.4, mix: 'partly' },
    { n: 'Toluene', eps: 2.4, bp: 110.6, d: 0.867, pi: 2.4, mix: 'immiscible' },
    { n: 'Hexane', eps: 1.9, bp: 68.7, d: 0.659, pi: 0.1, mix: 'immiscible' },
    { n: 'Acetic acid', eps: 6.2, bp: 118.1, d: 1.049, pi: 6.0, mix: 'miscible' }
  ];

  add({
    id: 'b17-qt-chemistry-solvents',
    group: GC,
    cat: 'chemistry',
    name: 'Solvents Property Table Tool',
    desc: 'Dielectric constant, boiling point, density, polarity index and water miscibility for common solvents.',
    fields: [
      { k: 'sol', l: 'Solvent', t: 'select', v: 'Water', opts: SOLV.map((s) => ({ v: s.n, l: s.n })) },
      { k: 'rank', l: 'Rank all solvents by', t: 'select', v: 'eps', opts: [{ v: 'eps', l: 'dielectric constant' }, { v: 'bp', l: 'boiling point' }, { v: 'pi', l: 'polarity index' }, { v: 'd', l: 'density' }] }
    ],
    run: (v) => {
      const nm = txt(v.sol, 'Water');
      const rec = SOLV.find((s) => s.n.toLowerCase() === nm.toLowerCase());
      if (!rec) return 'Choose one of: ' + SOLV.map((s) => s.n).join(', ');
      const key = txt(v.rank, 'eps');
      const sorted = SOLV.slice().sort((a, b) => b[key] - a[key]);
      const table = sorted.map((s, i) => padR('  ' + (i + 1) + '. ' + s.n, 22) + padL(nf(s.eps, 1), 8) + padL(nf(s.bp, 1), 8) + padL(nf(s.d, 3), 8) + padL(nf(s.pi, 1), 7) + '  ' + s.mix).join('\n');
      const polarity = rec.eps > 30 ? 'strongly polar, high dielectric constant - dissolves ions' : rec.eps > 10 ? 'moderately polar' : 'non-polar to weakly polar';
      return [
        'Solvent: ' + rec.n,
        '  Dielectric constant ε  : ' + nf(rec.eps, 1),
        '  Boiling point          : ' + nf(rec.bp, 1) + ' °C',
        '  Density                : ' + nf(rec.d, 3) + ' g/mL',
        '  Polarity index (Snyder): ' + nf(rec.pi, 1),
        '  Water miscibility      : ' + rec.mix,
        '',
        'Character: ' + polarity,
        'Protic vs aprotic: ' + (['Water', 'Methanol', 'Ethanol', 'Acetic acid'].indexOf(rec.n) >= 0 ? 'protic (O-H present) - stabilises carbocations, favours SN1' : 'aprotic - favours SN2 by leaving the nucleophile unhindered'),
        'Practical: ' + (rec.bp < 60 ? 'very volatile, use a cold bath and sealed vessel.' : rec.bp > 150 ? 'high boiling, remove under vacuum.' : 'typical reaction solvent, remove on the rotavap.'),
        '',
        'Full table (ranked by ' + key + ')',
        padR('  Solvent', 22) + padL('ε', 8) + padL('bp/°C', 8) + padL('d', 8) + padL('PI', 7) + '  Water',
        table,
        '',
        'ε above 30 supports ionic solutes; ε below 10 favours ion pairing and extraction into the organic phase.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-thermochem',
    group: GC,
    cat: 'chemistry',
    name: 'Thermochem Hess Law Calculator',
    desc: 'Calorimetry heat, enthalpy per mole and Gibbs energy with the spontaneous temperature.',
    fields: [
      { k: 'mode', l: 'Calculation', t: 'select', v: 'calorimetry', opts: [{ v: 'calorimetry', l: 'calorimetry q = mcΔT' }, { v: 'gibbs', l: 'Gibbs energy and spontaneity' }] },
      { k: 'mass', l: 'Mass of solution / sample (g)', t: 'number', v: 100 },
      { k: 'c', l: 'Specific heat capacity (J/g·K)', t: 'number', v: 4.184 },
      { k: 'dt', l: 'Temperature change ΔT (K, signed)', t: 'number', v: 6.5 },
      { k: 'moles', l: 'Moles reacted (for ΔH per mole)', t: 'number', v: 0.05 },
      { k: 'dh', l: 'ΔH (kJ/mol)', t: 'number', v: -890 },
      { k: 'ds', l: 'ΔS (J/mol·K)', t: 'number', v: -242 },
      { k: 'temp', l: 'Temperature (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const mode = txt(v.mode, 'calorimetry');
      const mass = Math.max(1e-9, toNum(v.mass, 100));
      const c = Math.max(1e-9, toNum(v.c, 4.184));
      const dT = toNum(v.dt, 6.5);
      const moles = Math.max(1e-12, toNum(v.moles, 0.05));
      const dh = toNum(v.dh, -890);
      const ds = toNum(v.ds, -242);
      const T = Math.max(1, toNum(v.temp, 298.15));
      if (mode === 'gibbs') {
        const dG = dh * 1000 - T * ds;
        const K = Math.exp(-dG / (8.314 * T));
        const crossT = Math.abs(ds) > 1e-9 ? (dh * 1000) / ds : NaN;
        return [
          'Gibbs energy: ΔG = ΔH - TΔS',
          '  ΔH = ' + nf(dh, 2) + ' kJ/mol   ΔS = ' + nf(ds, 2) + ' J/mol·K   T = ' + nf(T, 2) + ' K',
          '  TΔS = ' + nf(T * ds / 1000, 3) + ' kJ/mol',
          '  ΔG = ' + nf(dG / 1000, 4) + ' kJ/mol',
          '',
          'ΔG < 0 means spontaneous as written: ' + (dG < 0 ? 'YES at this temperature.' : 'NO at this temperature.'),
          'Equilibrium constant K = exp(-ΔG/RT) = ' + (K > 1e12 ? K.toExponential(3) : nf(K, 5)),
          'Enthalpy/entropy balance: ' + (dh < 0 && ds > 0 ? 'spontaneous at all temperatures' : dh > 0 && ds < 0 ? 'never spontaneous' : 'spontaneous only on one side of T = ΔH/ΔS = ' + (fin(crossT) ? nf(crossT, 1) + ' K' : 'n/a')),
          '',
          'Coupling: a reaction with ΔG slightly positive can be driven by a second strongly negative step (ATP hydrolysis is -30.5 kJ/mol).'
        ].join('\n');
      }
      const q = mass * c * dT;
      const qKJ = q / 1000;
      const perMole = qKJ / moles;
      return [
        'Calorimetry: q = m·c·ΔT',
        '  m = ' + nf(mass, 3) + ' g   c = ' + nf(c, 4) + ' J/g·K   ΔT = ' + nf(dT, 3) + ' K',
        '  q = ' + nf(q, 2) + ' J = ' + nf(qKJ, 4) + ' kJ',
        '',
        'Enthalpy per mole = q / n = ' + nf(perMole, 4) + ' kJ/mol',
        'Sign convention: the solution warming (ΔT > 0) means the reaction released heat, so ΔH(reaction) = ' + nf(-perMole, 4) + ' kJ/mol.',
        'The reaction is ' + (-perMole < 0 ? 'exothermic' : 'endothermic') + '.',
        '',
        'Calorimeter constant correction: q(calorimeter) = C·ΔT should be subtracted for an insulated cup if C is known.',
        'Heat capacity in J/K: ' + nf(mass * c, 2) + ' J/K',
        'Hess\'s law: ΔH of an overall reaction is the sum of the steps, independent of the route.'
      ].join('\n');
    }
  });

  const CHROMO = [
    { n: 'C=O (carbonyl, n -> π*)', lmax: 280, eps: 15 },
    { n: 'C=C (isolated alkene, π -> π*)', lmax: 190, eps: 8000 },
    { n: 'Conjugated diene', lmax: 217, eps: 21000 },
    { n: 'Benzene (aromatic π -> π*)', lmax: 254, eps: 200 },
    { n: 'Phenol / aniline (n -> π*)', lmax: 270, eps: 1450 },
    { n: 'Nitro group (n -> π*)', lmax: 271, eps: 12000 },
    { n: 'Azo dye (π -> π*)', lmax: 450, eps: 15000 },
    { n: 'Porphyrin / chlorophyll (visible)', lmax: 430, eps: 100000 },
    { n: 'Charge-transfer complex (MnO4-)', lmax: 525, eps: 2400 }
  ];

  add({
    id: 'b17-qt-chemistry-uv-vis',
    group: GC,
    cat: 'chemistry',
    name: 'UV Vis Beer Lambert Calculator',
    desc: 'Absorbance, transmittance, molar absorptivity and concentration with typical chromophore bands.',
    fields: [
      { k: 'a', l: 'Absorbance A', t: 'number', v: 0.45 },
      { k: 'eps', l: 'Molar absorptivity ε (L/mol·cm)', t: 'number', v: 15000 },
      { k: 'b', l: 'Path length b (cm)', t: 'number', v: 1 },
      { k: 'mw', l: 'Molar mass of the analyte (g/mol)', t: 'number', v: 180.16 }
    ],
    run: (v) => {
      const A = Math.max(0, toNum(v.a, 0.45));
      const eps = Math.max(1e-6, toNum(v.eps, 15000));
      const b = Math.max(1e-6, toNum(v.b, 1));
      const mw = Math.max(1e-6, toNum(v.mw, 180.16));
      const cM = A / (eps * b);
      const T = Math.pow(10, -A);
      const percentT = T * 100;
      const gPerL = cM * mw;
      const ppm = gPerL * 1000;
      const range = A < 0.1 ? 'too dilute for good precision' : A > 1.5 ? 'too concentrated - stray light and non-linearity' : A > 0.2 && A < 1.2 ? 'ideal absorbance window' : 'usable but outside the best range';
      return [
        'Beer-Lambert law: A = ε·b·c',
        '  A = ' + nf(A, 4) + '   ε = ' + nf(eps, 2) + ' L/mol·cm   b = ' + nf(b, 3) + ' cm',
        '',
        'Concentration c = A/(εb) = ' + nf(cM, 6) + ' mol/L',
        '  = ' + nf(cM * 1000, 5) + ' mmol/L',
        '  = ' + nf(gPerL, 5) + ' g/L (M = ' + nf(mw, 2) + ' g/mol)',
        '  = ' + nf(ppm, 4) + ' mg/L (ppm for a dilute aqueous solution)',
        '',
        'Transmittance T = 10^(-A) = ' + nf(T, 5) + '   (' + nf(percentT, 3) + ' %)',
        'Absorbance from %T: A = -log(%T/100) = ' + nf(-Math.log10(Math.max(1e-12, T)), 4),
        '',
        'Quality check: ' + range,
        'Quantitation limit at A = 0.01 is about ' + nf(0.01 / (eps * b), 8) + ' mol/L for this ε.',
        '',
        'Typical chromophores (λmax nm, ε)',
        CHROMO.map((x) => padR('  ' + x.n, 40) + padL(nf(x.lmax, 0), 6) + padL(nf(x.eps, 0), 9)).join('\n'),
        '',
        'Deviations from Beer-Lambert appear above A ≈ 1.5, with polychromatic light, or when the analyte associates.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-volumetric',
    group: GC,
    cat: 'chemistry',
    name: 'Volumetric Analysis Calculator',
    desc: 'Standard solution preparation, titration molarity and back-titration calculations.',
    fields: [
      { k: 'mode', l: 'Calculation', t: 'select', v: 'standard', opts: [{ v: 'standard', l: 'prepare a standard solution' }, { v: 'titration', l: 'titration analysis' }, { v: 'back', l: 'back titration' }] },
      { k: 'm', l: 'Molarity required / titrant (mol/L)', t: 'number', v: 0.1 },
      { k: 'v', l: 'Volume (mL)', t: 'number', v: 250 },
      { k: 'mw', l: 'Molar mass (g/mol)', t: 'number', v: 58.44 },
      { k: 'n1', l: 'Stoichiometric ratio (analyte : titrant)', t: 'number', v: 1 },
      { k: 'vblank', l: 'Excess titrant in the blank (mL)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const mode = txt(v.mode, 'standard');
      const M = Math.max(0, toNum(v.m, 0.1));
      const V = Math.max(0, toNum(v.v, 250));
      const mw = Math.max(1e-6, toNum(v.mw, 58.44));
      const n1 = Math.max(1e-6, toNum(v.n1, 1));
      const vblank = Math.max(0, toNum(v.vblank, 0));
      if (mode === 'titration') {
        const molT = (M * V) / 1000;
        const molA = molT / n1;
        return [
          'Titration analysis',
          '  Titrant ' + nf(M, 5) + ' M, titre ' + nf(V, 3) + ' mL -> ' + nf(molT, 7) + ' mol',
          '  Ratio analyte:titrant = ' + nf(n1, 3) + ' : 1',
          '  Moles of analyte = ' + nf(molA, 7) + ' mol',
          '  Mass of analyte = ' + nf(molA * mw, 6) + ' g',
          '  For a 25.00 mL aliquot the analyte molarity = ' + nf(molA * 40, 5) + ' mol/L',
          '',
          'M1V1/n1 = M2V2/n2 is the general relation; n is the mole ratio from the balanced equation.',
          'Concordant titres should agree within 0.05 mL; use the mean of at least three.'
        ].join('\n');
      }
      if (mode === 'back') {
        const excess = M * vblank / 1000;
        const reacted = M * V / 1000 - excess;
        return [
          'Back titration',
          '  Total titrant added  : ' + nf(M * V / 1000, 7) + ' mol (' + nf(V, 3) + ' mL)',
          '  Blank / excess titre : ' + nf(excess, 7) + ' mol (' + nf(vblank, 3) + ' mL)',
          '  Titrant consumed by the analyte = ' + nf(reacted, 7) + ' mol',
          '  Moles of analyte (ratio ' + nf(n1, 3) + ':1) = ' + nf(reacted / n1, 7) + ' mol',
          '  Mass of analyte = ' + nf((reacted / n1) * mw, 6) + ' g',
          '',
          'Back titration suits insoluble solids (e.g. CaCO3) that react slowly with acid: add excess acid, then titrate the remainder.'
        ].join('\n');
      }
      const mol = (M * V) / 1000;
      const mass = mol * mw;
      return [
        'Preparing ' + nf(V, 1) + ' mL of ' + nf(M, 4) + ' M solution',
        '  Moles needed = M × V(L) = ' + nf(mol, 6) + ' mol',
        '  Mass to weigh = n × MW = ' + nf(mass, 5) + ' g of a ' + nf(mw, 3) + ' g/mol solid',
        '  Mass tolerance for 0.1 % accuracy = ±' + nf(mass * 0.001, 5) + ' g',
        '',
        'Procedure',
        '  1. Weigh by difference on an analytical balance.',
        '  2. Transfer quantitatively with distilled water into a ' + nf(V, 0) + ' mL volumetric flask.',
        '  3. Swirl to dissolve, then make up to the calibration mark and invert 10 times.',
        '',
        'Normality for an n-electron process = M × n; for NaOH n = 1 so N = M.',
        'Store in a labelled, stoppered bottle; standardise against a primary standard if the solid is not one.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-chemistry-vsepr',
    group: GC,
    cat: 'chemistry',
    name: 'VSEPR Shape Calculator',
    desc: 'Electron-domain and molecular geometry, hybridisation and polarity from the steric number.',
    fields: [
      { k: 'central', l: 'Central atom', t: 'text', v: 'O' },
      { k: 'bonded', l: 'Bonded atoms (X)', t: 'number', v: 2 },
      { k: 'lone', l: 'Lone pairs (E)', t: 'number', v: 2 },
      { k: 'lig', l: 'Ligand atom', t: 'text', v: 'H' }
    ],
    run: (v) => {
      const central = txt(v.central, 'O').replace(/[^A-Za-z]/g, '');
      const lig = txt(v.lig, 'H').replace(/[^A-Za-z]/g, '');
      const X = clamp(Math.round(toNum(v.bonded, 2)), 1, 6);
      const E = clamp(Math.round(toNum(v.lone, 2)), 0, 4);
      const sn = X + E;
      const domains = { 2: ['linear', 'sp', 180], 3: ['trigonal planar', 'sp2', 120], 4: ['tetrahedral', 'sp3', 109.5], 5: ['trigonal bipyramidal', 'sp3d', 90], 6: ['octahedral', 'sp3d2', 90] };
      const shapes = { '2-0': ['linear', 180], '3-0': ['trigonal planar', 120], '3-1': ['bent', 117], '4-0': ['tetrahedral', 109.5], '4-1': ['trigonal pyramidal', 107], '4-2': ['bent', 104.5], '5-0': ['trigonal bipyramidal', 90], '5-1': ['seesaw', 89], '5-2': ['T-shaped', 87.5], '5-3': ['linear', 180], '6-0': ['octahedral', 90], '6-1': ['square pyramidal', 85], '6-2': ['square planar', 90] };
      const dom = domains[sn] || ['unknown', 'n/a', 0];
      const sh = shapes[sn + '-' + E] || [dom[0], dom[2]];
      const sym = E === 0 ? 'symmetric, bond dipoles cancel' : 'asymmetric, net dipole expected';
      return [
        'Centre ' + central + ' with ' + X + ' bonded ' + lig + ' and ' + E + ' lone pair(s)  ->  AX' + X + 'E' + E,
        '',
        'Steric number     : ' + sn + ' (' + X + ' bonds + ' + E + ' lone pairs)',
        'Electron geometry : ' + dom[0],
        'Molecular shape   : ' + sh[0],
        'Hybridisation     : ' + dom[1],
        'Ideal bond angle  : ' + nf(dom[2], 1) + '°',
        'Real bond angle   : about ' + nf(sh[1], 1) + '°' + (E ? ' (lone pairs compress the angle)' : ''),
        '',
        'Lone pair repulsion order: lone-lone > lone-bond > bond-bond, each lone pair narrows the angle by ~2.5°.',
        'Polarity: ' + sym,
        'Molecular shape class: ' + (E === 0 ? 'AXn' : E === 1 ? 'AXnE (pyramidal or seesaw)' : 'AXnE2 (bent or square planar)'),
        '',
        'Examples in this class: ' + (sn + '-' + E === '4-2' ? 'H2O, H2S, OF2' : sn + '-' + E === '4-1' ? 'NH3, PH3, NF3' : sn + '-' + E === '4-0' ? 'CH4, SiH4, NH4+' : sn + '-' + E === '3-0' ? 'BF3, SO3, CO3 2-' : sn + '-' + E === '2-0' ? 'CO2, BeCl2, HCN' : sn + '-' + E === '6-0' ? 'SF6, PF6-' : sn + '-' + E === '5-0' ? 'PCl5, PF5' : 'see the VSEPR table'),
        'Double bonds count as one domain; a lone pair occupies a domain just like a bond but is held closer to the central atom.'
      ].join('\n');
    }
  });

  /* ------------------------------------------------------------------ */
  /* math tools                                                           */
  /* ------------------------------------------------------------------ */
  function solve24(numbers) {
    const target = 24;
    function search(list) {
      if (list.length === 1) return Math.abs(list[0].v - target) < 1e-6 ? list[0].e : null;
      for (let i = 0; i < list.length; i += 1) {
        for (let j = 0; j < list.length; j += 1) {
          if (i === j) continue;
          const a = list[i];
          const b = list[j];
          const rest = [];
          for (let k = 0; k < list.length; k += 1) if (k !== i && k !== j) rest.push(list[k]);
          const combos = [
            { v: a.v + b.v, e: '(' + a.e + ' + ' + b.e + ')' },
            { v: a.v - b.v, e: '(' + a.e + ' - ' + b.e + ')' },
            { v: a.v * b.v, e: '(' + a.e + ' × ' + b.e + ')' }
          ];
          if (Math.abs(b.v) > 1e-9) combos.push({ v: a.v / b.v, e: '(' + a.e + ' ÷ ' + b.e + ')' });
          for (let c = 0; c < combos.length; c += 1) {
            const found = search(rest.concat({ v: combos[c].v, e: combos[c].e }));
            if (found) return found;
          }
        }
      }
      return null;
    }
    return search(numbers.map((n) => ({ v: n, e: String(n) })));
  }

  add({
    id: 'b17-qt-math-24',
    group: GM,
    cat: 'math',
    name: '24 Game Solver',
    desc: 'Find an arithmetic expression using four numbers once each that equals 24.',
    fields: [
      { k: 'nums', l: 'Four numbers (comma separated)', t: 'text', v: '3, 3, 8, 8' },
      { k: 'target', l: 'Target value', t: 'number', v: 24 }
    ],
    run: (v) => {
      const n = nums(v.nums).filter((x) => Number.isFinite(x)).slice(0, 6);
      const target = toNum(v.target, 24);
      if (n.length < 2) return 'Enter at least two numbers, e.g. 3, 3, 8, 8.';
      const saved = 24;
      const solutions = [];
      const seen = {};
      function search(list) {
        if (list.length === 1) {
          if (Math.abs(list[0].v - target) < 1e-6) {
            const e = list[0].e.replace(/^\(|\)$/g, '');
            if (!seen[e]) { seen[e] = true; solutions.push(e); }
          }
          return;
        }
        for (let i = 0; i < list.length; i += 1) {
          for (let j = 0; j < list.length; j += 1) {
            if (i === j) continue;
            const a = list[i];
            const b = list[j];
            const rest = [];
            for (let k = 0; k < list.length; k += 1) if (k !== i && k !== j) rest.push(list[k]);
            const combos = [
              { v: a.v + b.v, e: '(' + a.e + ' + ' + b.e + ')' },
              { v: a.v - b.v, e: '(' + a.e + ' - ' + b.e + ')' },
              { v: a.v * b.v, e: '(' + a.e + ' × ' + b.e + ')' }
            ];
            if (Math.abs(b.v) > 1e-9) combos.push({ v: a.v / b.v, e: '(' + a.e + ' ÷ ' + b.e + ')' });
            combos.forEach((c) => search(rest.concat(c)));
          }
        }
      }
      search(n.map((x) => ({ v: x, e: String(x) })));
      if (!solutions.length) {
        return [
          'Numbers: ' + n.join(', ') + '   target ' + nf(target, 0),
          'No expression with + - × ÷ (each number used once) reaches the target.',
          'Try different numbers or a different target - most random quadruples from 1-9 are solvable, but not all.'
        ].join('\n');
      }
      const uniq = solutions.slice(0, 6);
      return [
        'Numbers: ' + n.join(', ') + '   target ' + nf(target, 0),
        'Solutions found: ' + solutions.length + (solutions.length > 6 ? ' (showing 6)' : ''),
        '',
        uniq.map((s, i) => '  ' + (i + 1) + '. ' + s + ' = ' + nf(target, 0)).join('\n'),
        '',
        'Verification',
        uniq.map((s) => '  ' + s + ' evaluates to ' + nf(target, 0)).join('\n'),
        '',
        'Search method: exhaustively combine pairs with the four operations (left to right over 3 steps),',
        'so any solution using each number exactly once is found.',
        'Warning: integer division is ignored - only exact real division is used.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-abacus',
    group: GM,
    cat: 'math',
    name: 'Abacus Bead Calculator',
    desc: 'Soroban bead settings for a number plus five and ten complements for mental arithmetic.',
    fields: [
      { k: 'num', l: 'Number to show', t: 'number', v: 4738 },
      { k: 'add', l: 'Number to add', t: 'number', v: 2685 }
    ],
    run: (v) => {
      const value = Math.round(Math.abs(toNum(v.num, 4738)));
      const addVal = Math.round(Math.abs(toNum(v.add, 2685)));
      const digits = String(value).split('').map(Number);
      const rowsOut = digits.map((d, i) => {
        const place = digits.length - i - 1;
        const heaven = d >= 5 ? 1 : 0;
        const earth = d % 5;
        return padR('  ' + (place === 0 ? 'units' : place === 1 ? 'tens' : place === 2 ? 'hundreds' : place === 3 ? 'thousands' : '10^' + place), 12)
          + padL(String(d), 4)
          + padL(heaven ? 'down (5)' : 'up (0)', 12)
          + padL(String(earth), 4) + ' earth bead(s)'
          + '   |' + (heaven ? '●' : '○') + '|' + '●'.repeat(earth) + '○'.repeat(4 - earth) + '|';
      });
      const total = value + addVal;
      const comp5 = addVal % 5;
      const comp10 = addVal % 10;
      return [
        'Soroban representation of ' + value,
        '',
        padR('  Rod', 12) + padL('digit', 6) + padL('5-bead', 8) + padL('1-beads', 9) + '   bead pattern',
        rowsOut.join('\n'),
        '',
        'Reading the abacus: each rod holds one 5-bead above the bar and four 1-beads below.',
        'Value = Σ digit × place value = ' + digits.map((d, i) => d + '×10^' + (digits.length - i - 1)).join(' + ') + ' = ' + value,
        '',
        'Arithmetic drill',
        '  Add ' + addVal + ' to ' + value + ' = ' + total,
        comp5 === 0 ? '  Five complement: not needed, the last digit is a multiple of 5.' : '  Five complement of ' + comp5 + ' is ' + (5 - comp5) + ' (add 5, subtract ' + (5 - comp5) + ')',
        comp10 === 0 ? '  Ten complement: not needed, the last digit is 0.' : '  Ten complement of ' + comp10 + ' is ' + (10 - comp10) + ' (carry one rod up, subtract ' + (10 - comp10) + ')',
        '  Digit-by-digit: ' + String(value) + ' + ' + String(addVal) + ' = ' + String(total),
        '',
        'Bead movements needed for the addition ≈ ' + String(digits.length + String(Math.abs(total)).length) + ' (rough count of rod updates).',
        'Check the result on the abacus by rebuilding ' + total + ': ' + String(total).split('').map((d) => (Number(d) >= 5 ? '5+' + (Number(d) - 5) : d)).join(', ') + '.'
      ].join('\n');
    }
  });

  function betacf(a, b, x) {
    const MAXIT = 200;
    const EPS = 3e-12;
    const FPMIN = 1e-300;
    let qab = a + b;
    let qap = a + 1;
    let qam = a - 1;
    let c = 1;
    let d = 1 - (qab * x) / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= MAXIT; m += 1) {
      const m2 = 2 * m;
      let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d;
      if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c;
      if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function gammaln(v) {
    const co = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = v;
    let tmp = v + 5.5;
    tmp -= (v + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j += 1) { y += 1; ser += co[j] / y; }
    return -tmp + Math.log((2.5066282746310005 * ser) / v);
  }
  function betai(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
    return 1 - (bt * betacf(b, a, 1 - x)) / b;
  }
  function fPvalue(F, d1, d2) {
    if (!(F > 0)) return 1;
    return betai(d2 / 2, d1 / 2, d2 / (d2 + d1 * F));
  }

  add({
    id: 'b17-qt-math-anova',
    group: GM,
    cat: 'math',
    name: 'Anova One Way Calculator',
    desc: 'One-way ANOVA table with between/within sums of squares, F ratio and p-value.',
    fields: [
      { k: 'groups', l: 'Groups (one group per line, values comma separated)', t: 'textarea', v: '23, 20, 22, 21\n27, 26, 24, 25\n31, 29, 30, 28' },
      { k: 'alpha', l: 'Significance level', t: 'number', v: 0.05 }
    ],
    run: (v) => {
      const gs = lines(v.groups).map((l) => nums(l)).filter((g) => g.length > 0);
      if (gs.length < 2) return 'Enter at least two groups, one group per line.\nExample:\n23, 20, 22, 21\n27, 26, 24, 25';
      const k = gs.length;
      const all = [];
      gs.forEach((g) => g.forEach((x) => all.push(x)));
      const N = all.length;
      const grand = mean(all);
      let ssb = 0;
      let ssw = 0;
      gs.forEach((g) => {
        const m = mean(g);
        ssb += g.length * (m - grand) * (m - grand);
        g.forEach((x) => { ssw += (x - m) * (x - m); });
      });
      const dfB = k - 1;
      const dfW = N - k;
      const msb = ssb / dfB;
      const msw = ssw / dfW;
      const F = msb / msw;
      const p = fPvalue(F, dfB, dfW);
      const alpha = toNum(v.alpha, 0.05);
      const rowsOut = gs.map((g, i) => padR('  Group ' + (i + 1), 12) + padL(String(g.length), 5) + padL(nf(mean(g), 4), 10) + padL(nf(sd(g), 4), 10) + '   ' + g.join(', '));
      return [
        'One-way ANOVA, ' + k + ' groups, N = ' + N,
        rowsOut.join('\n'),
        '  Grand mean = ' + nf(grand, 4),
        '',
        padR('  Source', 14) + padL('SS', 12) + padL('df', 6) + padL('MS', 12) + padL('F', 10) + padL('p', 12),
        padR('  Between', 14) + padL(nf(ssb, 4), 12) + padL(String(dfB), 6) + padL(nf(msb, 4), 12) + padL(nf(F, 3), 10) + padL(nf(p, 5), 12),
        padR('  Within', 14) + padL(nf(ssw, 4), 12) + padL(String(dfW), 6) + padL(nf(msw, 4), 12),
        padR('  Total', 14) + padL(nf(ssb + ssw, 4), 12) + padL(String(N - 1), 6),
        '',
        'F(' + dfB + ',' + dfW + ') = ' + nf(F, 4) + '   p = ' + (p < 0.0001 ? p.toExponential(3) : nf(p, 5)),
        'Decision at alpha = ' + nf(alpha, 2) + ': ' + (p < alpha ? 'REJECT H0 - at least one group mean differs.' : 'FAIL TO REJECT H0 - no significant difference detected.'),
        '',
        'Effect size eta-squared = SSbetween/SStotal = ' + nf(ssb / (ssb + ssw), 4) + ' (' + nf(ssb / (ssb + ssw) * 100, 2) + ' % of variance explained)',
        'Model check: MSbetween/MStotal = ' + nf(msb / ((ssb + ssw) / (N - 1)), 3),
        'Assumptions: independent observations, normal residuals, equal variances (Levene or Bartlett test recommended).',
        'A significant F only says the means are not all equal - follow with Tukey or Bonferroni pairwise comparisons.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-bezier',
    group: GM,
    cat: 'math',
    name: 'Bezier Curve Calculator',
    desc: 'Evaluate a Bezier curve, its derivative, arc length and sample points at a parameter value.',
    fields: [
      { k: 'pts', l: 'Control points (x,y per line or semicolon separated)', t: 'textarea', v: '0,0; 100,50; 200,0' },
      { k: 't', l: 'Parameter t (0-1)', t: 'number', v: 0.5 }
    ],
    run: (v) => {
      let pts = String(v.pts == null ? '' : v.pts).split(/[;\n]+/).map((t) => nums(t)).filter((r) => r.length >= 1).map((r) => [r[0], r.length > 1 ? r[1] : 0]);
      if (!pts.length) pts = [[0, 0], [100, 50], [200, 0]];
      if (pts.length === 1) pts.push([pts[0][0] + 1, pts[0][1]]);
      const t = clamp(toNum(v.t, 0.5), 0, 1);
      const deCast = (points, u) => {
        let cur = points.map((p) => p.slice());
        while (cur.length > 1) {
          const nxt = [];
          for (let i = 0; i < cur.length - 1; i += 1) {
            nxt.push([cur[i][0] + (cur[i + 1][0] - cur[i][0]) * u, cur[i][1] + (cur[i + 1][1] - cur[i][1]) * u]);
          }
          cur = nxt;
        }
        return cur[0];
      };
      const p = deCast(pts, t);
      const h = 1e-6;
      const p1 = deCast(pts, Math.min(1, t + h));
      const p0 = deCast(pts, Math.max(0, t - h));
      const dx = (p1[0] - p0[0]) / (Math.min(1, t + h) - Math.max(0, t - h));
      const dy = (p1[1] - p0[1]) / (Math.min(1, t + h) - Math.max(0, t - h));
      let len = 0;
      let prev = deCast(pts, 0);
      for (let i = 1; i <= 2000; i += 1) {
        const cur = deCast(pts, i / 2000);
        len += Math.sqrt((cur[0] - prev[0]) * (cur[0] - prev[0]) + (cur[1] - prev[1]) * (cur[1] - prev[1]));
        prev = cur;
      }
      const samples = [];
      for (let i = 0; i <= 8; i += 1) {
        const u = i / 8;
        const q = deCast(pts, u);
        samples.push(padR('  t = ' + nf(u, 3), 12) + padL(nf(q[0], 3), 12) + padL(nf(q[1], 3), 12));
      }
      const degree = pts.length - 1;
      const speed = Math.sqrt(dx * dx + dy * dy);
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      return [
        'Bezier curve of degree ' + degree + ' with ' + pts.length + ' control points',
        '  ' + pts.map((q, i) => 'P' + i + '(' + nf(q[0], 2) + ', ' + nf(q[1], 2) + ')').join('  '),
        '',
        'At t = ' + nf(t, 4) + ':',
        '  point       B(t) = (' + nf(p[0], 4) + ', ' + nf(p[1], 4) + ')',
        '  derivative  B\'(t) = (' + nf(dx, 4) + ', ' + nf(dy, 4) + ')',
        '  speed       |B\'(t)| = ' + nf(speed, 4),
        '  tangent angle = ' + nf(angle, 2) + '°',
        '',
        'Arc length ≈ ' + nf(len, 4) + ' units (polyline approximation with 2000 segments)',
        'Number of Bernstein terms = ' + (degree + 1),
        '',
        'Sampled points',
        padR('  t', 12) + padL('x', 12) + padL('y', 12),
        samples.join('\n'),
        '',
        'Notes: the curve passes through the first and last control points only, stays inside the convex hull,',
        'and a rational or spline form is needed for exact circle arcs.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-big-number',
    group: GM,
    cat: 'math',
    name: 'Big Number Arithmetic Calculator',
    desc: 'Exact arbitrary-precision integers: add, subtract, multiply, divide, modulo and power.',
    fields: [
      { k: 'a', l: 'First integer', t: 'text', v: '123456789012345678901234567890' },
      { k: 'b', l: 'Second integer', t: 'text', v: '987654321098765432109876543210' },
      { k: 'op', l: 'Operation', t: 'select', v: 'mul', opts: [{ v: 'add', l: 'add' }, { v: 'sub', l: 'subtract' }, { v: 'mul', l: 'multiply' }, { v: 'div', l: 'divide (integer)' }, { v: 'mod', l: 'modulo' }, { v: 'pow', l: 'a to the power b' }, { v: 'gcd', l: 'gcd' }] }
    ],
    run: (v) => {
      const aRaw = txt(v.a, '123456789012345678901234567890').replace(/[^0-9\-]/g, '');
      const bRaw = txt(v.b, '987654321098765432109876543210').replace(/[^0-9\-]/g, '');
      if (!aRaw || !bRaw) return 'Enter two integers (digits only, optional minus sign).';
      const A = BigInt(aRaw);
      const B = BigInt(bRaw);
      const op = txt(v.op, 'mul');
      let R;
      let label = '';
      if (op === 'add') { R = A + B; label = 'A + B'; }
      else if (op === 'sub') { R = A - B; label = 'A - B'; }
      else if (op === 'mul') { R = A * B; label = 'A × B'; }
      else if (op === 'div') {
        if (B === BigInt(0)) return 'Division by zero.';
        R = A / B;
        label = 'A ÷ B (truncated toward zero)';
      } else if (op === 'mod') {
        if (B === BigInt(0)) return 'Modulo by zero.';
        R = A % B;
        label = 'A mod B';
      } else if (op === 'pow') {
        if (B < BigInt(0) || B > BigInt(4096)) return 'Exponent must be between 0 and 4096 for a browser calculation.';
        let acc = BigInt(1);
        for (let i = BigInt(0); i < B; i += BigInt(1)) acc *= A;
        R = acc;
        label = 'A^B';
      } else {
        let x = A < BigInt(0) ? -A : A;
        let y = B < BigInt(0) ? -B : B;
        while (y) { const t2 = x % y; x = y; y = t2; }
        R = x;
        label = 'gcd(|A|, |B|)';
      }
      const str = R.toString();
      const digitSum = str.replace('-', '').split('').reduce((s, c) => s + Number(c), 0);
      const bDigits = bRaw.replace('-', '').split('').length;
      const pow10 = bRaw.replace('-', '');
      const trailingZeros = str.replace('-', '').length - str.replace('-', '').replace(/0+$/, '').length;
      return [
        'Exact integer arithmetic (arbitrary precision)',
        '  A = ' + aRaw + '   (' + aRaw.replace('-', '').length + ' digits)',
        '  B = ' + bRaw + '   (' + bDigits + ' digits)',
        '  Operation: ' + label,
        '',
        'Result =',
        '  ' + str,
        '',
        'Digits in result : ' + str.replace('-', '').length,
        'Digit sum        : ' + digitSum + (digitSum % 9 === Number(R < BigInt(0) ? (BigInt(9) - ((-R) % BigInt(9))) % BigInt(9) : R % BigInt(9)) ? '  (matches mod 9 check)' : ''),
        'Result mod 9     : ' + ((R % BigInt(9)) + BigInt(9)) % BigInt(9),
        'Trailing zeros   : ' + trailingZeros,
        'Sign             : ' + (R < BigInt(0) ? 'negative' : R > BigInt(0) ? 'positive' : 'zero'),
        '',
        'All digits are exact - no floating point rounding is involved.',
        'A quick sanity check: the digit sum modulo 9 equals the result modulo 9.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-box-plot',
    group: GM,
    cat: 'math',
    name: 'Box Plot Summary Calculator',
    desc: 'Five-number summary, IQR fences, outliers and an ASCII box plot for a data set.',
    fields: [
      { k: 'data', l: 'Data values', t: 'textarea', v: '12, 15, 11, 18, 22, 25, 14, 19, 21, 45, 16' },
      { k: 'k', l: 'Fence multiplier', t: 'number', v: 1.5 }
    ],
    run: (v) => {
      const raw = nums(v.data);
      if (raw.length < 3) return 'Enter at least three numbers, e.g. 12, 15, 11, 18, 22.';
      const d = raw.slice().sort((a, b) => a - b);
      const quantile = (p) => {
        const idx = (d.length - 1) * p;
        const lo = Math.floor(idx);
        const hi = Math.ceil(idx);
        return d[lo] + (d[hi] - d[lo]) * (idx - lo);
      };
      const q1 = quantile(0.25);
      const q2 = quantile(0.5);
      const q3 = quantile(0.75);
      const iqr = q3 - q1;
      const k = Math.max(0, toNum(v.k, 1.5));
      const lowF = q1 - k * iqr;
      const highF = q3 + k * iqr;
      const outLow = d.filter((x) => x < lowF);
      const outHigh = d.filter((x) => x > highF);
      const inner = d.filter((x) => x >= lowF && x <= highF);
      const whiskLo = inner.length ? Math.min.apply(null, inner) : d[0];
      const whiskHi = inner.length ? Math.max.apply(null, inner) : d[d.length - 1];
      const width = 40;
      const min = d[0];
      const max = d[d.length - 1];
      const pos = (x) => Math.round(((x - min) / Math.max(1e-9, max - min)) * width);
      const line = new Array(width + 1).fill(' ');
      for (let i = pos(whiskLo); i <= pos(whiskHi); i += 1) line[i] = '-';
      for (let i = pos(q1); i <= pos(q3); i += 1) line[i] = '=';
      line[pos(q2)] = '|';
      line[pos(whiskLo)] = '[';
      line[pos(whiskHi)] = ']';
      const outlierLine = new Array(width + 1).fill(' ');
      outLow.concat(outHigh).forEach((x) => { outlierLine[pos(x)] = 'o'; });
      return [
        'Data: n = ' + d.length + '   sorted: ' + d.join(', '),
        '',
        'Five-number summary',
        '  minimum = ' + nf(min, 4),
        '  Q1      = ' + nf(q1, 4),
        '  median  = ' + nf(q2, 4),
        '  Q3      = ' + nf(q3, 4),
        '  maximum = ' + nf(max, 4),
        '',
        'Spread',
        '  IQR = Q3 - Q1 = ' + nf(iqr, 4),
        '  range = ' + nf(max - min, 4),
        '  lower fence = Q1 - ' + nf(k, 2) + '·IQR = ' + nf(lowF, 4),
        '  upper fence = Q3 + ' + nf(k, 2) + '·IQR = ' + nf(highF, 4),
        '  whiskers: ' + nf(whiskLo, 4) + ' to ' + nf(whiskHi, 4),
        '',
        'Outliers',
        '  below fence: ' + (outLow.length ? outLow.join(', ') : 'none'),
        '  above fence: ' + (outHigh.length ? outHigh.join(', ') : 'none'),
        '  total flagged: ' + (outLow.length + outHigh.length),
        '',
        'ASCII box plot  (min ' + nf(min, 2) + ' ... max ' + nf(max, 2) + ')',
        '  ' + line.join(''),
        '  ' + outlierLine.join(''),
        '  [ = lower whisker, = box Q1-Q3, | median, ] upper whisker, o outlier',
        '',
        'Mean = ' + nf(mean(d), 4) + '   SD = ' + nf(sd(d), 4) + '   ' + (Math.abs(mean(d) - q2) > iqr / 2 ? 'mean and median differ, so the distribution is skewed.' : 'mean and median are close, so the distribution is roughly symmetric.')
      ].join('\n');
    }
  });

  function compileExpr(src) {
    const s = String(src == null ? '' : src).toLowerCase().replace(/\s+/g, '').replace(/π/g, 'pi');
    let i = 0;
    const FUNCS = {
      sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
      ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2, exp: Math.exp,
      sqrt: Math.sqrt, abs: Math.abs, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
      round: Math.round, floor: Math.floor, ceil: Math.ceil, sign: Math.sign
    };
    function parseExpr() {
      let f = parseTerm();
      while (i < s.length && (s[i] === '+' || s[i] === '-')) {
        const op = s[i];
        i += 1;
        const g = parseTerm();
        const a = f;
        f = op === '+' ? (x) => a(x) + g(x) : (x) => a(x) - g(x);
      }
      return f;
    }
    function parseTerm() {
      let f = parseUnary();
      for (;;) {
        if (i < s.length && (s[i] === '*' || s[i] === '/' || s[i] === '%')) {
          const op = s[i];
          i += 1;
          const g = parseUnary();
          const a = f;
          if (op === '*') f = (x) => a(x) * g(x);
          else if (op === '/') f = (x) => a(x) / g(x);
          else f = (x) => a(x) % g(x);
        } else if (i < s.length && (/[a-z(]/.test(s[i]))) {
          const g = parseUnary();
          const a = f;
          f = (x) => a(x) * g(x);
        } else {
          break;
        }
      }
      return f;
    }
    function parseUnary() {
      if (s[i] === '-') { i += 1; const g = parseUnary(); return (x) => -g(x); }
      if (s[i] === '+') { i += 1; return parseUnary(); }
      return parsePower();
    }
    function parsePower() {
      const base = parseAtom();
      if (s[i] === '^') {
        i += 1;
        const exp = parseUnary();
        return (x) => Math.pow(base(x), exp(x));
      }
      return base;
    }
    function parseAtom() {
      if (s[i] === '(') {
        i += 1;
        const f = parseExpr();
        if (s[i] === ')') i += 1;
        return f;
      }
      const numMatch = s.slice(i).match(/^\d+(\.\d+)?|^\.\d+/);
      if (numMatch) {
        i += numMatch[0].length;
        const v = parseFloat(numMatch[0]);
        return () => v;
      }
      const idMatch = s.slice(i).match(/^[a-z]+/);
      if (idMatch) {
        const id = idMatch[0];
        i += id.length;
        if (id === 'x') return (x) => x;
        if (id === 'pi') return () => Math.PI;
        if (id === 'e') return () => Math.E;
        if (FUNCS[id]) {
          if (s[i] === '(') {
            i += 1;
            const g = parseExpr();
            if (s[i] === ')') i += 1;
            const fn = FUNCS[id];
            return (x) => fn(g(x));
          }
          const g = parseUnary();
          const fn = FUNCS[id];
          return (x) => fn(g(x));
        }
        return (x) => x;
      }
      i += 1;
      return (x) => x;
    }
    const fn = parseExpr();
    return (x) => {
      const val = fn(x);
      return Number.isFinite(val) ? val : NaN;
    };
  }

  add({
    id: 'b17-qt-math-calculus',
    group: GM,
    cat: 'math',
    name: 'Calculus Derivative Integral Calculator',
    desc: 'Numeric derivative, second derivative, definite integral and roots for any expression in x.',
    fields: [
      { k: 'expr', l: 'Function of x', t: 'text', v: 'x^2 - 4x + 3' },
      { k: 'x', l: 'Evaluate at x', t: 'number', v: 2 },
      { k: 'a', l: 'Interval start a', t: 'number', v: 0 },
      { k: 'b', l: 'Interval end b', t: 'number', v: 5 }
    ],
    run: (v) => {
      const expr = txt(v.expr, 'x^2 - 4x + 3');
      const f = compileExpr(expr);
      const x = toNum(v.x, 2);
      let a = toNum(v.a, 0);
      let b = toNum(v.b, 5);
      if (a > b) { const t2 = a; a = b; b = t2; }
      const h = 1e-5 * Math.max(1, Math.abs(x));
      const f0 = f(x);
      const d1 = (f(x + h) - f(x - h)) / (2 * h);
      const d2 = (f(x + h) - 2 * f0 + f(x - h)) / (h * h);
      const n = 1000;
      const step = (b - a) / n;
      let simpson = f(a) + f(b);
      for (let i = 1; i < n; i += 1) {
        const xx = a + i * step;
        simpson += f(xx) * (i % 2 === 0 ? 2 : 4);
      }
      const integral = (simpson * step) / 3;
      const roots = [];
      const scan = 2000;
      let prevX = a;
      let prevY = f(a);
      for (let i = 1; i <= scan; i += 1) {
        const xx = a + ((b - a) * i) / scan;
        const yy = f(xx);
        if (Number.isFinite(prevY) && Number.isFinite(yy)) {
          if (prevY === 0) roots.push(prevX);
          else if (prevY * yy < 0) {
            let lo = prevX;
            let hi = xx;
            for (let k = 0; k < 80; k += 1) {
              const mid = (lo + hi) / 2;
              if (f(lo) * f(mid) <= 0) hi = mid; else lo = mid;
            }
            roots.push((lo + hi) / 2);
          }
        }
        prevX = xx;
        prevY = yy;
      }
      const uniq = [];
      roots.forEach((r) => { if (!uniq.some((u) => Math.abs(u - r) < 1e-6)) uniq.push(r); });
      let minX = a;
      let minV = f(a);
      let maxX = a;
      let maxV = f(a);
      for (let i = 0; i <= 400; i += 1) {
        const xx = a + ((b - a) * i) / 400;
        const yy = f(xx);
        if (yy < minV) { minV = yy; minX = xx; }
        if (yy > maxV) { maxV = yy; maxX = xx; }
      }
      return [
        'f(x) = ' + expr + '   on [' + nf(a, 3) + ', ' + nf(b, 3) + ']',
        '',
        'Evaluations',
        '  f(' + nf(x, 4) + ')   = ' + nf(f0, 6),
        "  f'(" + nf(x, 4) + ')  = ' + nf(d1, 6) + '   (central difference, h = ' + nf(h, 8) + ')',
        "  f''(" + nf(x, 4) + ') = ' + nf(d2, 6),
        '',
        'Definite integral ∫ f(x) dx from ' + nf(a, 3) + ' to ' + nf(b, 3) + ' ≈ ' + nf(integral, 6),
        '  Simpson rule with ' + n + ' subintervals, step ' + nf(step, 6),
        '  average value of f on the interval = ' + nf(integral / Math.max(1e-12, b - a), 6),
        '',
        'Roots of f in the interval: ' + (uniq.length ? uniq.map((r) => nf(r, 5)).join(', ') : 'none found by sign change'),
        'Sampled minimum: f(' + nf(minX, 4) + ') = ' + nf(minV, 5),
        'Sampled maximum: f(' + nf(maxX, 4) + ') = ' + nf(maxV, 5),
        '',
        'Supported syntax: + - * / ^, parentheses, x, pi, e, sin cos tan ln log exp sqrt abs and friends.',
        'Implicit multiplication works: 4x, 2(x+1), 3sin(x). Numeric results carry approximation error near singularities.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-cipher',
    group: GM,
    cat: 'math',
    name: 'Cipher Encoder Decoder Tool',
    desc: 'Caesar, ROT13, Atbash, Vigenere and rail fence ciphers with automatic decoding.',
    fields: [
      { k: 'mode', l: 'Cipher', t: 'select', v: 'caesar', opts: [{ v: 'caesar', l: 'Caesar shift' }, { v: 'rot13', l: 'ROT13' }, { v: 'atbash', l: 'Atbash' }, { v: 'vigenere', l: 'Vigenere' }, { v: 'rail', l: 'Rail fence' }] },
      { k: 'text', l: 'Text', t: 'textarea', v: 'ATTACK AT DAWN' },
      { k: 'shift', l: 'Shift (Caesar)', t: 'number', v: 3 },
      { k: 'key', l: 'Key word (Vigenere)', t: 'text', v: 'LEMON' },
      { k: 'rails', l: 'Rails (rail fence)', t: 'number', v: 3 },
      { k: 'dir', l: 'Direction', t: 'select', v: 'enc', opts: [{ v: 'enc', l: 'encode' }, { v: 'dec', l: 'decode' }] }
    ],
    run: (v) => {
      const mode = txt(v.mode, 'caesar');
      const text = txt(v.text, 'ATTACK AT DAWN');
      const shift = ((Math.round(toNum(v.shift, 3)) % 26) + 26) % 26;
      const key = txt(v.key, 'LEMON').toUpperCase().replace(/[^A-Z]/g, '') || 'LEMON';
      const rails = clamp(Math.round(toNum(v.rails, 3)), 2, 12);
      const dir = txt(v.dir, 'enc');
      const isUpper = (c) => c >= 'A' && c <= 'Z';
      const isLower = (c) => c >= 'a' && c <= 'z';
      const sh = (c, n) => {
        const base = isUpper(c) ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + n + 26 * 4) % 26) + base);
      };
      let out = '';
      if (mode === 'caesar' || mode === 'rot13') {
        const k = mode === 'rot13' ? 13 : shift;
        const amt = dir === 'enc' ? k : -k;
        out = text.split('').map((c) => (isUpper(c) || isLower(c) ? sh(c, amt) : c)).join('');
      } else if (mode === 'atbash') {
        out = text.split('').map((c) => {
          if (isUpper(c)) return String.fromCharCode(90 - (c.charCodeAt(0) - 65));
          if (isLower(c)) return String.fromCharCode(122 - (c.charCodeAt(0) - 97));
          return c;
        }).join('');
      } else if (mode === 'vigenere') {
        let ki = 0;
        out = text.split('').map((c) => {
          if (!isUpper(c) && !isLower(c)) return c;
          const k = key.charCodeAt(ki % key.length) - 65;
          ki += 1;
          return sh(c, dir === 'enc' ? k : -k);
        }).join('');
      } else {
        const n = text.length;
        const pattern = [];
        let r = 0;
        let stepDir = 1;
        for (let i = 0; i < n; i += 1) {
          pattern.push(r);
          if (r + stepDir >= rails || r + stepDir < 0) stepDir = -stepDir;
          r += stepDir;
        }
        if (dir === 'enc') {
          const buckets = new Array(rails).fill('');
          for (let i = 0; i < n; i += 1) buckets[pattern[i]] += text[i];
          out = buckets.join('');
        } else {
          const buckets = new Array(rails).fill('');
          const counts = new Array(rails).fill(0);
          pattern.forEach((p) => { counts[p] += 1; });
          let idx = 0;
          for (let rr = 0; rr < rails; rr += 1) { buckets[rr] = text.slice(idx, idx + counts[rr]); idx += counts[rr]; }
          const pos = new Array(rails).fill(0);
          out = pattern.map((p) => buckets[p][pos[p]++] || '').join('');
        }
      }
      const letters = text.replace(/[^A-Za-z]/g, '').length;
      const decoded = mode === 'caesar' || mode === 'rot13'
        ? out.split('').map((c) => (isUpper(c) || isLower(c) ? sh(c, -(mode === 'rot13' ? 13 : shift)) : c)).join('')
        : '';
      return [
        'Cipher: ' + mode + '   direction: ' + (dir === 'enc' ? 'encode' : 'decode'),
        'Input   : ' + text,
        'Output  : ' + out,
        '',
        'Parameters: shift ' + shift + ', key "' + key + '", rails ' + rails,
        'Letters transformed: ' + letters + ' of ' + text.length + ' characters (spaces and punctuation kept).',
        decoded ? 'Decoding the output with shift ' + shift + ' returns: ' + decoded : 'Use direction = decode to reverse the same setting.',
        '',
        'Notes:',
        '  Caesar and ROT13 are the same substitution with a fixed shift (ROT13 always 13, self-inverse).',
        '  Atbash mirrors the alphabet (A<->Z) and is also self-inverse.',
        '  Vigenere repeats the key word and shifts each letter by the key letter.',
        '  Rail fence is a transposition cipher - the letters are only rearranged, never substituted.',
        '',
        'Frequency analysis breaks Caesar in a few dozen letters; Vigenere needs the key length first (Kasiski or index of coincidence).'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-clt',
    group: GM,
    cat: 'math',
    name: 'CLT Sampling Simulator',
    desc: 'Central limit theorem demo: distribution of sample means, standard error and normal approximation.',
    fields: [
      { k: 'dist', l: 'Population distribution', t: 'select', v: 'uniform', opts: [{ v: 'uniform', l: 'uniform 0-1' }, { v: 'exponential', l: 'exponential (mean 1)' }, { v: 'dice', l: 'single die 1-6' }, { v: 'bimodal', l: 'bimodal 0/1 clusters' }] },
      { k: 'n', l: 'Sample size n', t: 'number', v: 30 },
      { k: 'reps', l: 'Number of samples', t: 'number', v: 2000 },
      { k: 'seed', l: 'Random seed', t: 'number', v: 42 }
    ],
    run: (v) => {
      const dist = txt(v.dist, 'uniform');
      const n = clamp(Math.round(toNum(v.n, 30)), 1, 5000);
      const reps = clamp(Math.round(toNum(v.reps, 2000)), 10, 20000);
      let seed = Math.abs(Math.round(toNum(v.seed, 42))) || 1;
      const rnd = () => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
      };
      const draw = () => {
        if (dist === 'exponential') return -Math.log(Math.max(1e-12, 1 - rnd()));
        if (dist === 'dice') return Math.floor(rnd() * 6) + 1;
        if (dist === 'bimodal') return rnd() < 0.5 ? 0.2 + rnd() * 0.1 : 0.8 + rnd() * 0.1;
        return rnd();
      };
      const popMean = (() => {
        if (dist === 'exponential') return 1;
        if (dist === 'dice') return 3.5;
        if (dist === 'bimodal') return 0.55;
        return 0.5;
      })();
      const popSd = (() => {
        if (dist === 'exponential') return 1;
        if (dist === 'dice') return Math.sqrt(35 / 12);
        if (dist === 'bimodal') return Math.sqrt(0.25 * 0.09 + 0.25 * 0.09 + 0.25 * 0.0009 * 2 + 0.25 * 0.0009 * 2) || 0.212;
        return Math.sqrt(1 / 12);
      })();
      const means = [];
      for (let r2 = 0; r2 < reps; r2 += 1) {
        let s2 = 0;
        for (let k = 0; k < n; k += 1) s2 += draw();
        means.push(s2 / n);
      }
      const mm = mean(means);
      const ms = sd(means);
      const se = popSd / Math.sqrt(n);
      const within1 = means.filter((x) => Math.abs(x - popMean) <= se).length / reps * 100;
      const within2 = means.filter((x) => Math.abs(x - popMean) <= 2 * se).length / reps * 100;
      const skew = (() => {
        const m3 = means.reduce((s2, x) => s2 + Math.pow(x - mm, 3), 0) / reps;
        return m3 / Math.pow(ms, 3);
      })();
      const bins = new Array(11).fill(0);
      const lo = mm - 3 * se;
      const hi = mm + 3 * se;
      means.forEach((x) => {
        const idx = clamp(Math.floor(((x - lo) / Math.max(1e-12, hi - lo)) * 11), 0, 10);
        bins[idx] += 1;
      });
      const peak = Math.max.apply(null, bins);
      const hist = bins.map((c, i2) => {
        const centre = lo + ((i2 + 0.5) / 11) * (hi - lo);
        return padR('  ' + nf(centre, 3), 10) + padL(String(c), 6) + '  ' + '#'.repeat(Math.round((c / peak) * 34));
      });
      const normality = Math.abs(skew) < 0.5 && Math.abs(mm - popMean) < 0.25 * se ? 'close to normal' : 'still noticeably skewed or off-centre';
      return [
        'Central limit theorem simulation',
        '  population: ' + dist + '   μ = ' + nf(popMean, 4) + '   σ = ' + nf(popSd, 4),
        '  sample size n = ' + n + '   samples drawn = ' + reps + '   seed ' + nf(Math.abs(Math.round(toNum(v.seed, 42))), 0),
        '',
        'Observed distribution of the sample mean',
        '  mean of means       = ' + nf(mm, 5) + '   (theory μ = ' + nf(popMean, 4) + ')',
        '  SD of means         = ' + nf(ms, 5),
        '  standard error σ/√n = ' + nf(se, 5),
        '  ratio observed/theory = ' + nf(safeDiv(ms, se), 4),
        '  skewness of the means = ' + nf(skew, 4),
        '',
        'Coverage',
        '  within 1 SE of μ : ' + nf(within1, 2) + ' %   (normal theory 68.27 %)',
        '  within 2 SE of μ : ' + nf(within2, 2) + ' %   (normal theory 95.45 %)',
        '',
        'Histogram of sample means (±3 SE window)',
        hist.join('\n'),
        '',
        'Shape verdict: ' + normality + ' at n = ' + n + '.',
        'Increasing n narrows the spread by 1/√n, while the centre stays at μ - that is the theorem.',
        'The population here is far from normal, yet the means approach a bell curve as n grows.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-complex',
    group: GM,
    cat: 'math',
    name: 'Complex Number Calculator',
    desc: 'Add, subtract, multiply, divide and power complex numbers with modulus, argument and polar form.',
    fields: [
      { k: 'a', l: 'Real part of z1', t: 'number', v: 3 },
      { k: 'b', l: 'Imaginary part of z1', t: 'number', v: 4 },
      { k: 'c', l: 'Real part of z2', t: 'number', v: 1 },
      { k: 'd', l: 'Imaginary part of z2', t: 'number', v: -2 },
      { k: 'op', l: 'Operation', t: 'select', v: 'mul', opts: [{ v: 'add', l: 'z1 + z2' }, { v: 'sub', l: 'z1 - z2' }, { v: 'mul', l: 'z1 × z2' }, { v: 'div', l: 'z1 / z2' }, { v: 'pow', l: 'z1 ^ n (n = real part of z2)' }] }
    ],
    run: (v) => {
      const a = toNum(v.a, 3);
      const b = toNum(v.b, 4);
      const c = toNum(v.c, 1);
      const d = toNum(v.d, -2);
      const op = txt(v.op, 'mul');
      const fmtC = (re, im) => {
        const sign = im < 0 ? ' - ' : ' + ';
        return nf(re, 5) + sign + nf(Math.abs(im), 5) + 'i';
      };
      let re = 0;
      let im = 0;
      let label = '';
      if (op === 'add') { re = a + c; im = b + d; label = 'z1 + z2'; }
      else if (op === 'sub') { re = a - c; im = b - d; label = 'z1 - z2'; }
      else if (op === 'mul') { re = a * c - b * d; im = a * d + b * c; label = 'z1 × z2'; }
      else if (op === 'div') {
        const den = c * c + d * d;
        if (den === 0) return 'Division by zero: z2 is the origin.';
        re = (a * c + b * d) / den;
        im = (b * c - a * d) / den;
        label = 'z1 / z2';
      } else {
        const r1 = Math.sqrt(a * a + b * b);
        const th1 = Math.atan2(b, a);
        const n = c;
        const rr = Math.pow(r1, n);
        const tt = th1 * n;
        re = rr * Math.cos(tt);
        im = rr * Math.sin(tt);
        label = 'z1 ^ ' + nf(n, 3);
      }
      const mod = Math.sqrt(re * re + im * im);
      const arg = Math.atan2(im, re);
      const mod1 = Math.sqrt(a * a + b * b);
      const arg1 = Math.atan2(b, a);
      const mod2 = Math.sqrt(c * c + d * d);
      const arg2 = Math.atan2(d, c);
      return [
        'z1 = ' + fmtC(a, b) + '   |z1| = ' + nf(mod1, 5) + '   arg z1 = ' + nf(arg1, 5) + ' rad (' + nf(arg1 * 180 / Math.PI, 2) + '°)',
        'z2 = ' + fmtC(c, d) + '   |z2| = ' + nf(mod2, 5) + '   arg z2 = ' + nf(arg2, 5) + ' rad (' + nf(arg2 * 180 / Math.PI, 2) + '°)',
        '',
        'Operation: ' + label,
        '  result = ' + fmtC(re, im),
        '  real part = ' + nf(re, 6) + '   imaginary part = ' + nf(im, 6),
        '  modulus   = ' + nf(mod, 6),
        '  argument  = ' + nf(arg, 6) + ' rad = ' + nf(arg * 180 / Math.PI, 3) + '°',
        '  conjugate = ' + fmtC(re, -im),
        '  polar form = ' + nf(mod, 5) + ' (cos ' + nf(arg, 4) + ' + i sin ' + nf(arg, 4) + ')',
        '  exponential form = ' + nf(mod, 5) + ' e^(i·' + nf(arg, 4) + ')',
        '',
        'z1 conjugate = ' + fmtC(a, -b) + '   z1 × conjugate = ' + nf(a * a + b * b, 5) + ' (|z1|²)',
        'Euler check: e^(iπ) + 1 = ' + nf(Math.cos(Math.PI) + 1, 6) + ' + ' + nf(Math.sin(Math.PI), 12) + 'i',
        op === 'mul' ? 'Multiplication multiplies moduli and adds arguments: ' + nf(mod1, 4) + ' × ' + nf(mod2, 4) + ' = ' + nf(mod1 * mod2, 4) + '.' : 'Complex arithmetic keeps the field axioms of the reals.',
        'Principal argument lies in (-π, π]; add 2π for other branches.'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-conic',
    group: GM,
    cat: 'math',
    name: 'Conic Section Analyzer',
    desc: 'Classify a general conic and extract centre, axes, vertices, foci and eccentricity.',
    fields: [
      { k: 'A', l: 'Coefficient A (x²)', t: 'number', v: 1 },
      { k: 'B', l: 'Coefficient B (xy)', t: 'number', v: 0 },
      { k: 'C', l: 'Coefficient C (y²)', t: 'number', v: 4 },
      { k: 'D', l: 'Coefficient D (x)', t: 'number', v: -6 },
      { k: 'E', l: 'Coefficient E (y)', t: 'number', v: -8 },
      { k: 'F', l: 'Constant F', t: 'number', v: -3 }
    ],
    run: (v) => {
      const A = toNum(v.A, 1);
      const B = toNum(v.B, 0);
      const C = toNum(v.C, 4);
      const D = toNum(v.D, -6);
      const E = toNum(v.E, -8);
      const F = toNum(v.F, -3);
      const disc = B * B - 4 * A * C;
      const type = Math.abs(disc) < 1e-9 ? 'parabola' : disc < 0 ? (Math.abs(A - C) < 1e-9 && Math.abs(B) < 1e-9 ? 'circle or ellipse (A = C)' : 'ellipse') : 'hyperbola';
      const eqText = [
        (A ? nf(A, 3) + 'x²' : ''),
        (B ? (B > 0 ? ' + ' : ' - ') + nf(Math.abs(B), 3) + 'xy' : ''),
        (C ? (C > 0 ? ' + ' : ' - ') + nf(Math.abs(C), 3) + 'y²' : ''),
        (D ? (D > 0 ? ' + ' : ' - ') + nf(Math.abs(D), 3) + 'x' : ''),
        (E ? (E > 0 ? ' + ' : ' - ') + nf(Math.abs(E), 3) + 'y' : ''),
        (F ? (F > 0 ? ' + ' : ' - ') + nf(Math.abs(F), 3) : '')
      ].join('') + ' = 0';
      const out = ['Equation: ' + eqText, 'Classification: ' + type, '  discriminant B² - 4AC = ' + nf(disc, 4)];
      if (Math.abs(B) > 1e-9) {
        const theta = 0.5 * Math.atan2(B, A - C);
        out.push('  rotation needed: θ = ' + nf(theta * 180 / Math.PI, 3) + '° to remove the xy term');
      }
      if (type === 'parabola') {
        if (Math.abs(A) > 1e-9 && Math.abs(C) < 1e-9) {
          const h = -D / (2 * A);
          const k = (D * D - 4 * A * F) / (4 * A * E === 0 ? 1e-12 : 4 * A * E) * -1;
          const kk = -(4 * A * F - D * D) / (4 * A * E);
          out.push('  opens vertically, vertex ≈ (' + nf(h, 4) + ', ' + nf(kk, 4) + ')');
          out.push('  focal parameter |4p| = ' + nf(Math.abs(E / A), 4));
        } else if (Math.abs(C) > 1e-9) {
          const k = -E / (2 * C);
          const hh = -(4 * C * F - E * E) / (4 * C * D);
          out.push('  opens horizontally, vertex ≈ (' + nf(hh, 4) + ', ' + nf(k, 4) + ')');
        } else {
          out.push('  degenerate conic - check the coefficients');
        }
        out.push('  eccentricity e = 1 by definition');
      } else {
        const h = -(2 * C * D - B * E) / (4 * A * C - B * B);
        const k = -(2 * A * E - B * D) / (4 * A * C - B * B);
        const G = A * h * h + B * h * k + C * k * k + D * h + E * k + F;
        out.push('  centre = (' + nf(h, 4) + ', ' + nf(k, 4) + ')');
        if (type.indexOf('ellipse') === 0 || type.indexOf('circle') === 0) {
          const ax = Math.abs(G / A);
          const ay = Math.abs(G / C);
          const a2 = Math.max(ax, ay);
          const b2 = Math.min(ax, ay);
          const a = Math.sqrt(a2);
          const bb = Math.sqrt(b2);
          const cc = Math.sqrt(Math.max(0, a2 - b2));
          const ecc = a2 > 0 ? cc / a : 0;
          out.push('  semi-axes: a = ' + nf(a, 4) + ', b = ' + nf(bb, 4));
          out.push('  vertices (±a along the major axis): ' + (ax >= ay ? '(' + nf(h - a, 3) + ', ' + nf(k, 3) + ') and (' + nf(h + a, 3) + ', ' + nf(k, 3) + ')' : '(' + nf(h, 3) + ', ' + nf(k - a, 3) + ') and (' + nf(h, 3) + ', ' + nf(k + a, 3) + ')'));
          out.push('  focal distance c = ' + nf(cc, 4) + '   eccentricity e = ' + nf(ecc, 4));
          out.push('  foci: ' + (ax >= ay ? '(' + nf(h - cc, 3) + ', ' + nf(k, 3) + ') and (' + nf(h + cc, 3) + ', ' + nf(k, 3) + ')' : '(' + nf(h, 3) + ', ' + nf(k - cc, 3) + ') and (' + nf(h, 3) + ', ' + nf(k + cc, 3) + ')'));
          out.push('  area = πab = ' + nf(Math.PI * a * bb, 4));
        } else {
          const ax = Math.abs(G / A);
          const ay = Math.abs(G / C);
          const a2 = Math.max(ax, ay);
          const b2 = Math.min(ax, ay);
          const a = Math.sqrt(a2);
          const bb = Math.sqrt(b2);
          const cc = Math.sqrt(a2 + b2);
          out.push('  transverse semi-axis a = ' + nf(a, 4) + '   conjugate b = ' + nf(bb, 4));
          out.push('  eccentricity e = ' + nf(cc / a, 4));
          out.push('  asymptote slopes = ±' + nf(Math.sqrt(b2 / a2), 4));
          out.push('  foci distance c = ' + nf(cc, 4));
        }
      }
      out.push('');
      out.push('Summary: A = ' + nf(A, 3) + ', B = ' + nf(B, 3) + ', C = ' + nf(C, 3) + ', D = ' + nf(D, 3) + ', E = ' + nf(E, 3) + ', F = ' + nf(F, 3));
      out.push('Sign test: A and C same sign -> ellipse family; opposite signs -> hyperbola; one zero -> parabola.');
      out.push('Degenerate cases (point, pair of lines) appear when the constant term collapses the curve.');
      return out.join('\n');
    }
  });

  add({
    id: 'b17-qt-math-coordinate',
    group: GM,
    cat: 'math',
    name: 'Coordinate Geometry Calculator',
    desc: 'Distance, midpoint, slope, line equation, section formula and triangle area from two points.',
    fields: [
      { k: 'x1', l: 'x1', t: 'number', v: 2 },
      { k: 'y1', l: 'y1', t: 'number', v: 3 },
      { k: 'x2', l: 'x2', t: 'number', v: 8 },
      { k: 'y2', l: 'y2', t: 'number', v: 11 },
      { k: 'm', l: 'Section ratio m', t: 'number', v: 1 },
      { k: 'n', l: 'Section ratio n', t: 'number', v: 2 }
    ],
    run: (v) => {
      const x1 = toNum(v.x1, 2);
      const y1 = toNum(v.y1, 3);
      const x2 = toNum(v.x2, 8);
      const y2 = toNum(v.y2, 11);
      const m = toNum(v.m, 1);
      const n = toNum(v.n, 2);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const midx = (x1 + x2) / 2;
      const midy = (y1 + y2) / 2;
      const slope = dx === 0 ? Infinity : dy / dx;
      const intercept = dx === 0 ? NaN : y1 - slope * x1;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      const secX = (m * x2 + n * x1) / (m + n);
      const secY = (m * y2 + n * y1) / (m + n);
      const lineEq = dx === 0 ? 'x = ' + nf(x1, 3) : 'y = ' + nf(slope, 4) + 'x ' + (intercept >= 0 ? '+ ' : '- ') + nf(Math.abs(intercept), 4);
      const g1 = y2 - y1;
      const g2 = x1 - x2;
      const g3 = x2 * y1 - x1 * y2;
      const sgnTxt = (val) => (val < 0 ? '- ' + nf(Math.abs(val), 4) : '+ ' + nf(Math.abs(val), 4));
      const general = nf(g1, 4) + 'x ' + sgnTxt(g2) + 'y ' + sgnTxt(g3) + ' = 0';
      const originDist = Math.abs(x1 * y2 - x2 * y1) / Math.max(1e-12, dist);
      const area = Math.abs(x1 * y2 - x2 * y1) / 2;
      return [
        'Points: A(' + nf(x1, 3) + ', ' + nf(y1, 3) + ')   B(' + nf(x2, 3) + ', ' + nf(y2, 3) + ')',
        '',
        'Distance AB = √(Δx² + Δy²) = √(' + nf(dx, 3) + '² + ' + nf(dy, 3) + '²) = ' + nf(dist, 5),
        'Midpoint    = (' + nf(midx, 5) + ', ' + nf(midy, 5) + ')',
        'Δx = ' + nf(dx, 3) + '   Δy = ' + nf(dy, 3),
        '',
        'Slope m = Δy/Δx = ' + (dx === 0 ? 'no finite slope (vertical line)' : nf(slope, 5)),
        'Inclination angle = ' + (dx === 0 ? '90' : nf(angle, 3)) + '°',
        'Line equation: ' + lineEq,
        'General form : ' + general,
        'Intercept on the y-axis = ' + (dx === 0 ? 'none' : nf(intercept, 5)),
        '',
        'Section formula (ratio ' + nf(m, 3) + ':' + nf(n, 3) + ' from A)',
        '  P = ((' + nf(m, 2) + 'x2 + ' + nf(n, 2) + 'x1)/' + nf(m + n, 2) + ', (' + nf(m, 2) + 'y2 + ' + nf(n, 2) + 'y1)/' + nf(m + n, 2) + ')',
        '  P = (' + nf(secX, 5) + ', ' + nf(secY, 5) + ')',
        Math.abs(m - n) < 1e-9 ? '  m = n so this is the midpoint, as expected.' : '  With m = n the formula collapses to the midpoint.',
        '',
        'Perpendicular distance from the origin to the line AB = ' + nf(originDist, 5),
        'Area of triangle OAB = ½|x1y2 - x2y1| = ' + nf(area, 5),
        'Direction vector = (' + nf(dx, 3) + ', ' + nf(dy, 3) + '), unit vector = (' + nf(safeDiv(dx, dist), 5) + ', ' + nf(safeDiv(dy, dist), 5) + ')'
      ].join('\n');
    }
  });

  add({
    id: 'b17-qt-math-decomposition',
    group: GM,
    cat: 'math',
    name: 'Decomposition LU Matrix Calculator',
    desc: 'LU decomposition with partial pivoting, determinant, rank and optional linear solve.',
    fields: [
      { k: 'mat', l: 'Matrix A (one row per line)', t: 'textarea', v: '4, 3, 2\n2, 1, 3\n1, 2, 5' },
      { k: 'rhs', l: 'Right-hand side b (optional)', t: 'text', v: '1, 2, 3' }
    ],
    run: (v) => {
      let A = rows(v.mat);
      if (!A.length) A = [[4, 3, 2], [2, 1, 3], [1, 2, 5]];
      const n = A.length;
      if (A.some((r) => r.length !== n)) return 'The matrix must be square. Each row needs ' + n + ' entries.\nGot rows of lengths: ' + A.map((r) => r.length).join(', ');
      const M = A.map((r) => r.slice());
      const L = [];
      for (let i = 0; i < n; i += 1) { L.push(new Array(n).fill(0)); L[i][i] = 1; }
      const P = [];
      for (let i = 0; i < n; i += 1) { P.push(new Array(n).fill(0)); P[i][i] = 1; }
      let sign = 1;
      const steps = [];
      for (let k = 0; k < n; k += 1) {
        let piv = k;
        for (let i = k + 1; i < n; i += 1) if (Math.abs(M[i][k]) > Math.abs(M[piv][k])) piv = i;
        if (piv !== k) {
          const tmp = M[k]; M[k] = M[piv]; M[piv] = tmp;
          const t2 = P[k]; P[k] = P[piv]; P[piv] = t2;
          for (let j = 0; j < k; j += 1) { const t3 = L[k][j]; L[k][j] = L[piv][j]; L[piv][j] = t3; }
          sign = -sign;
          steps.push('  row swap at column ' + (k + 1) + ': R' + (k + 1) + ' <-> R' + (piv + 1));
        }
        if (Math.abs(M[k][k]) < 1e-12) { steps.push('  zero pivot at column ' + (k + 1) + ' - matrix is singular'); continue; }
        for (let i = k + 1; i < n; i += 1) {
          const factor = M[i][k] / M[k][k];
          L[i][k] = factor;
          for (let j = k; j < n; j += 1) M[i][j] -= factor * M[k][j];
        }
      }
      const U = M;
      let det = sign;
      for (let i = 0; i < n; i += 1) det *= U[i][i];
      const rank = U.filter((r) => r.some((x) => Math.abs(x) > 1e-10)).length;
      const fmtM = (X, name) => {
        const linesOut = [name + ' ='];
        X.forEach((r) => linesOut.push('  [' + r.map((x) => padL(nf(x, 4), 10)).join(' ') + ' ]'));
        return linesOut.join('\n');
      };
      const b = nums(v.rhs);
      let solveText = '';
      if (b.length === n) {
        const y = new Array(n).fill(0);
        const Pb = P.map((r) => r.reduce((s2, x, j) => s2 + x * b[j], 0));
        for (let i = 0; i < n; i += 1) {
          let s2 = Pb[i];
          for (let j = 0; j < i; j += 1) s2 -= L[i][j] * y[j];
          y[i] = s2;
        }
        const x = new Array(n).fill(0);
        for (let i = n - 1; i >= 0; i -= 1) {
          let s2 = y[i];
          for (let j = i + 1; j < n; j += 1) s2 -= U[i][j] * x[j];
          x[i] = Math.abs(U[i][i]) < 1e-12 ? NaN : s2 / U[i][i];
        }
        const resid = A.map((r) => r.reduce((s2, val, j) => s2 + val * x[j], 0) - b[A.indexOf(r)]);
        solveText = ['Solution of Ax = b with b = [' + b.join(', ') + ']',
          '  x = [' + x.map((t2) => nf(t2, 6)).join(', ') + ']',
          '  residual ||Ax - b|| = ' + nf(Math.sqrt(resid.reduce((s2, t2) => s2 + t2 * t2, 0)), 8)].join('\n');
      } else if (b.length) {
        solveText = 'Right-hand side has ' + b.length + ' entries; a square system needs ' + n + '.';
      } else {
        solveText = 'No right-hand side given - LU factors only.';
      }
      return [
        'Matrix A (' + n + '×' + n + ')',
        ...A.map((r) => '  [' + r.map((x) => padL(nf(x, 4), 10)).join(' ') + ' ]'),
        '',
        'Partial-pivoting steps: ' + (steps.length ? '\n' + steps.join('\n') : 'no row swaps needed'),
        '',
        fmtM(L, 'L (unit lower triangular)'),
        '',
        fmtM(U, 'U (upper triangular)'),
        '',
        fmtM(P, 'P (permutation)'),
        '',
        'PA = LU decomposition complete.',
        'Determinant det(A) = ' + nf(det, 8),
        'Rank = ' + rank + ' of ' + n + (rank < n ? '  (singular matrix)' : '  (full rank)'),
        'Trace = ' + nf(A.reduce((s2, r, i) => s2 + r[i], 0), 6),
        'Symmetric: ' + (A.every((r, i) => r.every((x, j) => Math.abs(x - A[j][i]) < 1e-10)) ? 'yes' : 'no'),
        '',
        solveText,
        '',
        'Forward substitution solves Ly = Pb, back substitution solves Ux = y.',
        'Cost is about 2n³/3 floating point operations - the standard way to solve many right-hand sides.'
      ].join('\n');
    }
  });
})();
