(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ------------------------------------------------------------------ *
   *  local formatting helpers (output only, no DOM)
   * ------------------------------------------------------------------ */
  const n2 = (x, d = 3) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const a = Math.abs(r);
    if (a !== 0 && (a >= 1e12 || a < 1e-6)) return r.toExponential(3);
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const grp = (r, d = 0) => {
    const v = Number(r);
    if (!Number.isFinite(v)) return '0';
    const neg = v < 0;
    const p = Math.abs(v).toFixed(d).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + p.join('.');
  };
  const money = (x, d = 0) => {
    const v = Number(x);
    if (!Number.isFinite(v)) return '\u20b90';
    return (v < 0 ? '-\u20b9' : '\u20b9') + grp(Math.abs(v), d);
  };
  const pct = (x, d = 1) => (Number.isFinite(Number(x)) ? n2(Number(x) * 100, d) + '%' : 'n/a');
  const pad = (s, w, right) => {
    const t = String(s);
    if (t.length >= w) return t;
    return right ? t.padStart(w) : t.padEnd(w);
  };
  const row = (cells, widths) => cells
    .map((c, i) => pad(c, Math.abs(widths[i] || 12), (widths[i] || 12) < 0))
    .join('  ').replace(/\s+$/, '');
  const head = (t) => t + '\n' + '='.repeat(Math.max(12, Math.min(String(t).length, 68)));
  const sub = (t) => t + '\n' + '-'.repeat(Math.max(8, Math.min(String(t).length, 68)));
  const kv = (k, v, w = 34) => pad(String(k), w) + String(v);
  const bar = (f, w = 20) => {
    const x = clamp(Number.isFinite(Number(f)) ? Number(f) : 0, 0, 1);
    const n = Math.round(x * w);
    return '[' + '#'.repeat(n) + '-'.repeat(w - n) + ']';
  };
  const str = (x, fb = '') => {
    if (x === null || x === undefined) return fb;
    const s = String(x).trim();
    return s === '' ? fb : s;
  };
  const nz = (x, fb = 1) => {
    const n = num(x, fb);
    return n === 0 ? fb : n;
  };
  const F = (k, l, v) => ({ k, l, t: 'number', v: String(v) });
  const X = (k, l, v) => ({ k, l, t: 'text', v: String(v) });
  const TA = (k, l, v) => ({ k, l, t: 'textarea', v: String(v) });
  const S = (k, l, opts, v) => ({ k, l, t: 'select', v: String(v), opts: opts.slice(), o: opts.slice() });
  const pick = (opts, v) => {
    const s = String(v == null ? '' : v).trim();
    const hit = opts.find((o) => String(o).toLowerCase() === s.toLowerCase());
    return hit === undefined ? opts[0] : hit;
  };
  const BS = String.fromCharCode(92);
  const note = (t) => '\nNote: ' + t;
  const line = (n = 46) => '-'.repeat(n);

  /* ------------------------------------------------------------------ *
   *  element data: [Z, symbol, name, mass, category, group, period]
   * ------------------------------------------------------------------ */
  const EL = [
    [1, 'H', 'Hydrogen', 1.008, 'nonmetal', 1, 1],
    [2, 'He', 'Helium', 4.0026, 'noble gas', 18, 1],
    [3, 'Li', 'Lithium', 6.94, 'alkali metal', 1, 2],
    [4, 'Be', 'Beryllium', 9.0122, 'alkaline earth', 2, 2],
    [5, 'B', 'Boron', 10.81, 'metalloid', 13, 2],
    [6, 'C', 'Carbon', 12.011, 'nonmetal', 14, 2],
    [7, 'N', 'Nitrogen', 14.007, 'nonmetal', 15, 2],
    [8, 'O', 'Oxygen', 15.999, 'nonmetal', 16, 2],
    [9, 'F', 'Fluorine', 18.998, 'halogen', 17, 2],
    [10, 'Ne', 'Neon', 20.18, 'noble gas', 18, 2],
    [11, 'Na', 'Sodium', 22.99, 'alkali metal', 1, 3],
    [12, 'Mg', 'Magnesium', 24.305, 'alkaline earth', 2, 3],
    [13, 'Al', 'Aluminium', 26.982, 'post-transition', 13, 3],
    [14, 'Si', 'Silicon', 28.085, 'metalloid', 14, 3],
    [15, 'P', 'Phosphorus', 30.974, 'nonmetal', 15, 3],
    [16, 'S', 'Sulfur', 32.06, 'nonmetal', 16, 3],
    [17, 'Cl', 'Chlorine', 35.45, 'halogen', 17, 3],
    [18, 'Ar', 'Argon', 39.948, 'noble gas', 18, 3],
    [19, 'K', 'Potassium', 39.098, 'alkali metal', 1, 4],
    [20, 'Ca', 'Calcium', 40.078, 'alkaline earth', 2, 4],
    [21, 'Sc', 'Scandium', 44.956, 'transition', 3, 4],
    [22, 'Ti', 'Titanium', 47.867, 'transition', 4, 4],
    [23, 'V', 'Vanadium', 50.942, 'transition', 5, 4],
    [24, 'Cr', 'Chromium', 51.996, 'transition', 6, 4],
    [25, 'Mn', 'Manganese', 54.938, 'transition', 7, 4],
    [26, 'Fe', 'Iron', 55.845, 'transition', 8, 4],
    [27, 'Co', 'Cobalt', 58.933, 'transition', 9, 4],
    [28, 'Ni', 'Nickel', 58.693, 'transition', 10, 4],
    [29, 'Cu', 'Copper', 63.546, 'transition', 11, 4],
    [30, 'Zn', 'Zinc', 65.38, 'transition', 12, 4],
    [31, 'Ga', 'Gallium', 69.723, 'post-transition', 13, 4],
    [32, 'Ge', 'Germanium', 72.63, 'metalloid', 14, 4],
    [33, 'As', 'Arsenic', 74.922, 'metalloid', 15, 4],
    [34, 'Se', 'Selenium', 78.971, 'nonmetal', 16, 4],
    [35, 'Br', 'Bromine', 79.904, 'halogen', 17, 4],
    [36, 'Kr', 'Krypton', 83.798, 'noble gas', 18, 4],
    [37, 'Rb', 'Rubidium', 85.468, 'alkali metal', 1, 5],
    [38, 'Sr', 'Strontium', 87.62, 'alkaline earth', 2, 5],
    [39, 'Y', 'Yttrium', 88.906, 'transition', 3, 5],
    [40, 'Zr', 'Zirconium', 91.224, 'transition', 4, 5],
    [41, 'Nb', 'Niobium', 92.906, 'transition', 5, 5],
    [42, 'Mo', 'Molybdenum', 95.95, 'transition', 6, 5],
    [43, 'Tc', 'Technetium', 98, 'transition', 7, 5],
    [44, 'Ru', 'Ruthenium', 101.07, 'transition', 8, 5],
    [45, 'Rh', 'Rhodium', 102.91, 'transition', 9, 5],
    [46, 'Pd', 'Palladium', 106.42, 'transition', 10, 5],
    [47, 'Ag', 'Silver', 107.87, 'transition', 11, 5],
    [48, 'Cd', 'Cadmium', 112.41, 'transition', 12, 5],
    [49, 'In', 'Indium', 114.82, 'post-transition', 13, 5],
    [50, 'Sn', 'Tin', 118.71, 'post-transition', 14, 5],
    [51, 'Sb', 'Antimony', 121.76, 'metalloid', 15, 5],
    [52, 'Te', 'Tellurium', 127.6, 'metalloid', 16, 5],
    [53, 'I', 'Iodine', 126.9, 'halogen', 17, 5],
    [54, 'Xe', 'Xenon', 131.29, 'noble gas', 18, 5],
    [55, 'Cs', 'Caesium', 132.91, 'alkali metal', 1, 6],
    [56, 'Ba', 'Barium', 137.33, 'alkaline earth', 2, 6],
    [57, 'La', 'Lanthanum', 138.91, 'lanthanide', 3, 6],
    [58, 'Ce', 'Cerium', 140.12, 'lanthanide', null, 6],
    [59, 'Pr', 'Praseodymium', 140.91, 'lanthanide', null, 6],
    [60, 'Nd', 'Neodymium', 144.24, 'lanthanide', null, 6],
    [61, 'Pm', 'Promethium', 145, 'lanthanide', null, 6],
    [62, 'Sm', 'Samarium', 150.36, 'lanthanide', null, 6],
    [63, 'Eu', 'Europium', 151.96, 'lanthanide', null, 6],
    [64, 'Gd', 'Gadolinium', 157.25, 'lanthanide', null, 6],
    [65, 'Tb', 'Terbium', 158.93, 'lanthanide', null, 6],
    [66, 'Dy', 'Dysprosium', 162.5, 'lanthanide', null, 6],
    [67, 'Ho', 'Holmium', 164.93, 'lanthanide', null, 6],
    [68, 'Er', 'Erbium', 167.26, 'lanthanide', null, 6],
    [69, 'Tm', 'Thulium', 168.93, 'lanthanide', null, 6],
    [70, 'Yb', 'Ytterbium', 173.05, 'lanthanide', null, 6],
    [71, 'Lu', 'Lutetium', 174.97, 'lanthanide', 3, 6],
    [72, 'Hf', 'Hafnium', 178.49, 'transition', 4, 6],
    [73, 'Ta', 'Tantalum', 180.95, 'transition', 5, 6],
    [74, 'W', 'Tungsten', 183.84, 'transition', 6, 6],
    [75, 'Re', 'Rhenium', 186.21, 'transition', 7, 6],
    [76, 'Os', 'Osmium', 190.23, 'transition', 8, 6],
    [77, 'Ir', 'Iridium', 192.22, 'transition', 9, 6],
    [78, 'Pt', 'Platinum', 195.08, 'transition', 10, 6],
    [79, 'Au', 'Gold', 196.97, 'transition', 11, 6],
    [80, 'Hg', 'Mercury', 200.59, 'transition', 12, 6],
    [81, 'Tl', 'Thallium', 204.38, 'post-transition', 13, 6],
    [82, 'Pb', 'Lead', 207.2, 'post-transition', 14, 6],
    [83, 'Bi', 'Bismuth', 208.98, 'post-transition', 15, 6],
    [84, 'Po', 'Polonium', 209, 'post-transition', 16, 6],
    [85, 'At', 'Astatine', 210, 'halogen', 17, 6],
    [86, 'Rn', 'Radon', 222, 'noble gas', 18, 6],
    [87, 'Fr', 'Francium', 223, 'alkali metal', 1, 7],
    [88, 'Ra', 'Radium', 226, 'alkaline earth', 2, 7],
    [89, 'Ac', 'Actinium', 227, 'actinide', 3, 7],
    [90, 'Th', 'Thorium', 232.04, 'actinide', null, 7],
    [91, 'Pa', 'Protactinium', 231.04, 'actinide', null, 7],
    [92, 'U', 'Uranium', 238.03, 'actinide', null, 7],
    [93, 'Np', 'Neptunium', 237, 'actinide', null, 7],
    [94, 'Pu', 'Plutonium', 244, 'actinide', null, 7],
    [95, 'Am', 'Americium', 243, 'actinide', null, 7],
    [96, 'Cm', 'Curium', 247, 'actinide', null, 7],
    [97, 'Bk', 'Berkelium', 247, 'actinide', null, 7],
    [98, 'Cf', 'Californium', 251, 'actinide', null, 7],
    [99, 'Es', 'Einsteinium', 252, 'actinide', null, 7],
    [100, 'Fm', 'Fermium', 257, 'actinide', null, 7],
    [101, 'Md', 'Mendelevium', 258, 'actinide', null, 7],
    [102, 'No', 'Nobelium', 259, 'actinide', null, 7],
    [103, 'Lr', 'Lawrencium', 266, 'actinide', 3, 7],
    [104, 'Rf', 'Rutherfordium', 267, 'transition', 4, 7],
    [105, 'Db', 'Dubnium', 268, 'transition', 5, 7],
    [106, 'Sg', 'Seaborgium', 269, 'transition', 6, 7],
    [107, 'Bh', 'Bohrium', 270, 'transition', 7, 7],
    [108, 'Hs', 'Hassium', 269, 'transition', 8, 7],
    [109, 'Mt', 'Meitnerium', 278, 'transition', 9, 7],
    [110, 'Ds', 'Darmstadtium', 281, 'transition', 10, 7],
    [111, 'Rg', 'Roentgenium', 282, 'transition', 11, 7],
    [112, 'Cn', 'Copernicium', 285, 'transition', 12, 7],
    [113, 'Nh', 'Nihonium', 286, 'post-transition', 13, 7],
    [114, 'Fl', 'Flerovium', 289, 'post-transition', 14, 7],
    [115, 'Mc', 'Moscovium', 290, 'post-transition', 15, 7],
    [116, 'Lv', 'Livermorium', 293, 'post-transition', 16, 7],
    [117, 'Ts', 'Tennessine', 294, 'halogen', 17, 7],
    [118, 'Og', 'Oganesson', 294, 'noble gas', 18, 7]
  ];
  const ELMAP = {};
  EL.forEach((e) => {
    ELMAP[e[1].toLowerCase()] = { z: e[0], sym: e[1], name: e[2], mass: e[3], cat: e[4], group: e[5], period: e[6] };
  });

  /* ---------- formula parsing ---------- */
  const splitTop = (s, sep) => {
    const out = [];
    let depth = 0;
    let cur = '';
    for (let i = 0; i < s.length; i += 1) {
      const c = s[i];
      if (c === '(' || c === '[') depth += 1;
      if (c === ')' || c === ']') depth -= 1;
      if (c === sep && depth === 0) {
        out.push(cur);
        cur = '';
      } else {
        cur += c;
      }
    }
    out.push(cur);
    return out;
  };
  const parseSeg = (seg) => {
    let j = 0;
    const readNum = () => {
      let d = '';
      while (j < seg.length && /[0-9]/.test(seg[j])) {
        d += seg[j];
        j += 1;
      }
      if (!d) return 1;
      const n = parseInt(d, 10);
      return n > 0 ? n : 1;
    };
    const grp = (inParen) => {
      const a = {};
      while (j < seg.length) {
        const c = seg[j];
        if (c === ')' || c === ']') {
          if (!inParen) {
            j += 1;
            continue;
          }
          j += 1;
          const m = readNum();
          Object.keys(a).forEach((k) => {
            a[k] *= m;
          });
          return a;
        }
        if (c === '(' || c === '[') {
          j += 1;
          const inner = grp(true);
          const m = readNum();
          Object.keys(inner).forEach((k) => {
            a[k] = (a[k] || 0) + inner[k] * m;
          });
          continue;
        }
        const mSym = /^[A-Z][a-z]?/.exec(seg.slice(j));
        if (!mSym) {
          j += 1;
          continue;
        }
        j += mSym[0].length;
        const n = readNum();
        a[mSym[0]] = (a[mSym[0]] || 0) + n;
      }
      return a;
    };
    return grp(false);
  };
  const parseFormula = (input) => {
    const raw = String(input == null ? '' : input).replace(/\s+/g, '').replace(/\u00b7/g, '.').replace(/\*/g, '.');
    const res = { counts: {}, mass: 0, unknown: [], formula: raw };
    if (!raw) return res;
    const parts = splitTop(raw, '.');
    parts.forEach((part, idx) => {
      let seg = part;
      let mult = 1;
      if (idx > 0) {
        const m = /^(\d+(?:\.\d+)?)(.*)$/.exec(seg);
        if (m) {
          mult = parseFloat(m[1]);
          seg = m[2];
          if (!seg) seg = 'H2O';
        }
      }
      if (!seg) return;
      const c = parseSeg(seg);
      Object.keys(c).forEach((k) => {
        res.counts[k] = (res.counts[k] || 0) + c[k] * mult;
      });
    });
    Object.keys(res.counts).forEach((k) => {
      const el = ELMAP[k.toLowerCase()];
      if (!el || el.sym !== k) {
        if (res.unknown.indexOf(k) < 0) res.unknown.push(k);
      } else {
        res.mass += el.mass * res.counts[k];
      }
    });
    return res;
  };
  const formulaText = (counts, order) => {
    const keys = order || Object.keys(counts);
    return keys.map((k) => k + (counts[k] > 1 ? n2(counts[k], 3) : '')).join('');
  };

  /* ---------- electron configuration ---------- */
  const ORB = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
  const CAP = { s: 2, p: 6, d: 10, f: 14 };
  const EXC = {
    24: { '4s': 1, '3d': 5 }, 29: { '4s': 1, '3d': 10 }, 41: { '5s': 1, '4d': 4 }, 42: { '5s': 1, '4d': 5 },
    44: { '5s': 1, '4d': 7 }, 45: { '5s': 1, '4d': 8 }, 46: { '5s': 0, '4d': 10 }, 47: { '5s': 1, '4d': 10 },
    57: { '6s': 2, '5d': 1, '4f': 0 }, 58: { '5d': 1, '4f': 1 }, 64: { '5d': 1, '4f': 7 },
    78: { '6s': 1, '5d': 9 }, 79: { '6s': 1, '5d': 10 }, 89: { '7s': 2, '6d': 1 }, 90: { '7s': 2, '6d': 2 },
    91: { '7s': 2, '6d': 1, '5f': 2 }, 92: { '7s': 2, '6d': 1, '5f': 3 }, 93: { '7s': 2, '6d': 1, '5f': 4 },
    96: { '7s': 2, '6d': 1, '5f': 7 }
  };
  const configFor = (z) => {
    const cfg = {};
    let left = z;
    ORB.forEach((o) => {
      if (left <= 0) return;
      const cap = CAP[o[1]];
      const take = Math.min(cap, left);
      cfg[o] = take;
      left -= take;
    });
    const ex = EXC[z];
    if (ex) Object.keys(ex).forEach((k) => { cfg[k] = ex[k]; });
    const order = ORB.filter((o) => cfg[o] > 0);
    const text = order.map((o) => o + cfg[o]).join(' ');
    return { cfg, order, text };
  };
  const unpairedFor = (cfg) => {
    let u = 0;
    Object.keys(cfg).forEach((o) => {
      const cap = CAP[o[1]];
      const e = cfg[o];
      if (e > 0 && e < cap) u += e <= cap / 2 ? e : cap - e;
    });
    return u;
  };
  const NOBLE = [2, 10, 18, 36, 54, 86];
  const shorthandFor = (z) => {
    const nobleIdx = NOBLE.filter((n) => n < z).pop();
    if (!nobleIdx) return configFor(z).text;
    const base = configFor(nobleIdx);
    const full = configFor(z);
    const rest = full.order.filter((o) => (full.cfg[o] || 0) > (base.cfg[o] || 0))
      .map((o) => o + (full.cfg[o] - (base.cfg[o] || 0)));
    const sym = EL[nobleIdx - 1][1];
    return '[' + sym + '] ' + (rest.join(' ') || '(no outer electrons)');
  };
  const valenceFor = (z) => {
    const el = EL[z - 1];
    const cfg = configFor(z).cfg;
    if (el[4] === 'transition' || el[4] === 'lanthanide' || el[4] === 'actinide') {
      const s = cfg['4s'] || cfg['5s'] || cfg['6s'] || cfg['7s'] || 0;
      const d = cfg['3d'] || cfg['4d'] || cfg['5d'] || cfg['6d'] || 0;
      const f = cfg['4f'] || cfg['5f'] || 0;
      return s + d + f;
    }
    const p = el[6];
    const sKey = p + 's';
    const pKey = p + 'p';
    return (cfg[sKey] || 0) + (cfg[pKey] || 0);
  };
  const groupName = (el) => (el[5] ? 'Group ' + el[5] : 'f-block (' + el[4] + ')');
  const blockOf = (el) => {
    if (el[4] === 'lanthanide' || el[4] === 'actinide') return 'f';
    if (el[5] === null) return 'f';
    if (el[5] <= 2 || el[1] === 'He') return 's';
    if (el[5] >= 13) return 'p';
    return 'd';
  };
  const stateAt = (el) => {
    const s = el[1];
    if (['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'H', 'N', 'O', 'F', 'Cl'].indexOf(s) >= 0) return 'gas';
    if (['Br', 'Hg'].indexOf(s) >= 0) return 'liquid';
    return 'solid';
  };
  const findElement = (q) => {
    const s = String(q == null ? '' : q).trim().toLowerCase();
    if (!s) return null;
    if (/^\d{1,3}$/.test(s)) {
      const z = parseInt(s, 10);
      return z >= 1 && z <= 118 ? EL[z - 1] : null;
    }
    const bySym = ELMAP[s];
    if (bySym) return EL[bySym.z - 1];
    const byName = EL.find((e) => e[2].toLowerCase() === s);
    if (byName) return byName;
    const partial = EL.find((e) => e[2].toLowerCase().indexOf(s) === 0);
    return partial || null;
  };

  /* ================================================================== *
   * 1. MAC Address Analyzer
   * ================================================================== */
  add({
    id: 'mac-address-analyzer',
    name: 'MAC Address Analyzer',
    group: 'Analysis Tools',
    desc: 'Normalises a MAC address, splits OUI from device part and reads the multicast and locally-administered bits.',
    fields: [X('mac', 'MAC address', '00:1A:2B:3C:4D:5E')],
    run(v) {
      const raw = str(v.mac, '00:1A:2B:3C:4D:5E');
      const hex = raw.replace(/[^0-9a-fA-F]/g, '').toLowerCase();
      if (hex.length !== 12) {
        return head('MAC Address Analyzer') + '\n' +
          kv('Input', raw) + '\n' +
          kv('Hex digits found', hex.length + ' (need 12)') + '\n\n' +
          'A MAC-48 address is 48 bits = 12 hex digits, usually written as six\n' +
          'pairs: 00:1A:2B:3C:4D:5E, 00-1A-2B-3C-4D-5E or 001a.2b3c.4d5e.\n' +
          'Check for a stray character or a missing pair, then try again.';
      }
      const b = [];
      for (let i = 0; i < 12; i += 2) b.push(parseInt(hex.substr(i, 2), 16));
      const p = b.map((x) => x.toString(16).padStart(2, '0'));
      const colon = p.join(':');
      const dash = p.join('-');
      const cisco = p.slice(0, 3).join('.') + '.' + p.slice(3, 6).join('.');
      const plain = p.join('');
      const oui = p.slice(0, 3).join('-').toUpperCase();
      const nic = p.slice(3, 6).join('-').toUpperCase();
      const multicast = (b[0] & 1) === 1;
      const local = (b[0] & 2) === 2;
      const eui = [b[0] ^ 0x02, b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]]
        .map((x) => x.toString(16).padStart(2, '0')).join(':');
      const allZero = hex === '000000000000';
      const broadcast = hex === 'ffffffffffff';
      let kind = 'Unicast (a single network interface)';
      if (broadcast) kind = 'Broadcast (FF:FF:FF:FF:FF:FF, every station)';
      else if (allZero) kind = 'All-zero placeholder (not a real device)';
      else if (multicast) kind = 'Multicast / group address (I/G bit = 1)';
      const octets = b.map((x, i) => kv('Octet ' + (i + 1) + ' (hex / dec / binary)', p[i].toUpperCase() + '  ' + pad(String(x), 3, true) + '  ' + x.toString(2).padStart(8, '0'), 30)).join('\n');
      return head('MAC Address Analyzer') + '\n' +
        kv('Input', raw) + '\n' +
        kv('OUI (first 24 bits)', oui) + '\n' +
        kv('NIC / device part (last 24)', nic) + '\n' +
        kv('Address space', '48-bit MAC-48 (2^48 = 281,474,976,710,656 values)') + '\n\n' +
        sub('Normalised formats') + '\n' +
        kv('Colon (Linux/macOS)', colon) + '\n' +
        kv('Hyphen (Windows)', dash) + '\n' +
        kv('Cisco dotted', cisco) + '\n' +
        kv('Bare hex', plain) + '\n' +
        kv('Upper case', colon.toUpperCase()) + '\n\n' +
        sub('First-octet flag bits') + '\n' +
        kv('Binary of first octet', b[0].toString(2).padStart(8, '0') + '  (' + p[0].toUpperCase() + ')') + '\n' +
        kv('I/G bit (least significant)', multicast ? '1 - multicast / group address' : '0 - unicast, one interface') + '\n' +
        kv('U/L bit (second bit)', local ? '1 - locally administered (software-set)' : '0 - universally administered (burned-in OUI)') + '\n' +
        kv('Address type', kind) + '\n\n' +
        sub('EUI-64 form (for IPv6 interface IDs)') + '\n' +
        kv('EUI-64', eui) + '\n' +
        kv('Rule applied', 'Insert FF:FE in the middle, flip the U/L bit of byte 1') + '\n\n' +
        sub('Octets') + '\n' + octets + '\n\n' +
        note('the OUI identifies the vendor block; device-to-vendor lookup needs an IEEE registry file, which this page does not download.');
    }
  });

  /* ================================================================== *
   * 2. Password Strength Tester
   * ================================================================== */
  add({
    id: 'password-strength-tester',
    name: 'Password Strength Tester',
    group: 'Analysis Tools',
    desc: 'Estimates search-space entropy and offline cracking time from the character classes actually used, with a penalty for patterns.',
    fields: [X('pw', 'Password to test', 'SplitCraft!2027'), F('gps', 'Guesses per second (offline)', 10000000000)],
    run(v) {
      const pw = String(v.pw == null ? '' : v.pw);
      const gps = clamp(num(v.gps, 1e10), 1, 1e16);
      if (!pw.length) {
        return head('Password Strength Tester') + '\n' +
          'No password entered yet. Type one above - it is measured in your browser\n' +
          'only and nothing is uploaded or stored.\n\n' +
          'The test counts how many characters you used from each character set,\n' +
          'turns that into a search space in bits, subtracts a penalty for repeats\n' +
          'and sequences, then converts the result into cracking time at the\n' +
          'guesses-per-second rate you choose.';
      }
      const sets = [
        { name: 'Lower case a-z', re: /[a-z]/, size: 26, present: false, count: 0 },
        { name: 'Upper case A-Z', re: /[A-Z]/, size: 26, present: false, count: 0 },
        { name: 'Digits 0-9', re: /[0-9]/, size: 10, present: false, count: 0 },
        { name: 'Symbols', re: /[^A-Za-z0-9]/, size: 33, present: false, count: 0 }
      ];
      const chars = Array.from(pw);
      chars.forEach((c) => {
        const s = sets.find((x) => x.re.test(c));
        if (s) {
          s.present = true;
          s.count += 1;
        }
      });
      const used = sets.filter((s) => s.present);
      const pool = used.reduce((a, s) => a + s.size, 0) || 1;
      const rawBits = chars.length * (Math.log(pool) / Math.LN2);
      let penalty = 0;
      const findings = [];
      const lower = pw.toLowerCase();
      const reps = (lower.match(/(.)\1{2,}/g) || []).length;
      if (reps) {
        penalty += Math.min(18, reps * 6);
        findings.push(reps + ' run(s) of three or more identical characters (-' + Math.min(18, reps * 6) + ' bits)');
      }
      const seqs = ['0123', '1234', '2345', '3456', '4567', '5678', '6789', 'abcd', 'bcde', 'cdef', 'qwer', 'asdf', 'zxcv', 'pass', 'love', 'admin', 'welcome', 'letmein'];
      const hits = seqs.filter((s) => lower.indexOf(s) >= 0);
      if (hits.length) {
        penalty += Math.min(20, hits.length * 8);
        findings.push('common sequence or word pattern: ' + hits.join(', ') + ' (-' + Math.min(20, hits.length * 8) + ' bits)');
      }
      const yr = /(19|20)\d{2}/.test(lower);
      if (yr) {
        penalty += 8;
        findings.push('contains a calendar year (-8 bits)');
      }
      const bits = Math.max(1, rawBits - penalty);
      const space = Math.pow(2, bits);
      const secs = space / gps / 2;
      const human = (s) => {
        if (!Number.isFinite(s) || s > 1e17) return 'effectively forever (> 3 billion years)';
        if (s < 1) return 'under a second';
        const units = [[31557600 * 1e9, 'billion years'], [31557600 * 1e6, 'million years'], [31557600, 'years'], [2629800, 'months'], [86400, 'days'], [3600, 'hours'], [60, 'minutes'], [1, 'seconds']];
        for (let i = 0; i < units.length; i += 1) {
          if (s >= units[i][0]) {
            const v = s / units[i][0];
            return (v >= 1000 ? grp(v, 0) : n2(v, 1)) + ' ' + units[i][1];
          }
        }
        return n2(s, 2) + ' seconds';
      };
      const bigNum = (x) => {
        if (!Number.isFinite(x) || x < 0) return 'n/a';
        if (x < 1e15) return grp(x, 0);
        const e = Math.floor(Math.log10(x));
        return n2(x / Math.pow(10, e), 2) + 'e' + e;
      };
      const score = clamp(Math.round((bits / 110) * 100), 0, 100);
      const label = bits < 28 ? 'Very weak' : bits < 40 ? 'Weak' : bits < 60 ? 'Reasonable' : bits < 80 ? 'Strong' : 'Very strong';
      const suggestions = [];
      if (!sets[0].present) suggestions.push('add lower-case letters to widen the pool');
      if (!sets[1].present) suggestions.push('mix in upper-case letters');
      if (!sets[2].present) suggestions.push('add digits away from the start or end');
      if (!sets[3].present) suggestions.push('add symbols such as ! ? # % or a space');
      if (chars.length < 14) suggestions.push('length beats complexity: 4 more characters adds about ' + n2(4 * (Math.log(pool) / Math.LN2), 1) + ' bits');
      if (yr) suggestions.push('avoid birth years and seasons');
      if (reps || hits.length) suggestions.push('break up repeats, names and keyboard runs');
      const setLines = sets.map((s) => kv('  ' + s.name, s.present ? s.count + ' char(s), pool +' + s.size : 'not used', 30)).join('\n');
      return head('Password Strength Tester') + '\n' +
        kv('Length', chars.length + ' characters') + '\n' +
        kv('Character classes used', used.length + ' of 4') + '\n' +
        kv('Pool size', pool + ' possible characters') + '\n' +
        kv('Raw entropy', n2(rawBits, 1) + ' bits') + '\n' +
        kv('Pattern penalty', '-' + n2(penalty, 0) + ' bits') + '\n' +
        kv('Effective entropy', n2(bits, 1) + ' bits') + '\n' +
        kv('Search space', bigNum(space) + ' candidates') + '\n' +
        kv('Average time to crack', human(secs)) + '\n' +
        kv('Guessing rate used', grp(gps, 0) + ' guesses/sec') + '\n\n' +
        sub('Characters used') + '\n' + setLines + '\n\n' +
        sub('Score') + '\n' +
        kv('Rating', label + '  ' + bar(score / 100, 26) + '  ' + score + '/100') + '\n' +
        kv('At 1,000 guesses/sec (online)', human(space / 1000 / 2)) + '\n' +
        kv('At 1 billion guesses/sec (GPU)', human(space / 1e9 / 2)) + '\n' +
        kv('At 1 trillion guesses/sec (rig)', human(space / 1e12 / 2)) + '\n\n' +
        sub('Observations') + '\n' +
        (findings.length ? findings.map((f) => '  - ' + f).join('\n') : '  - no repeat, sequence or year patterns detected') + '\n\n' +
        sub('Next steps') + '\n' +
        (suggestions.length ? suggestions.map((s) => '  - ' + s).join('\n') : '  - nothing obvious left to improve; keep it unique to this site') + '\n\n' +
        note('entropy is a model of how large the guessing space is. It cannot see reuse across sites, phishing, keyloggers or a breach that already exposed this exact password.');
    }
  });

  /* ================================================================== *
   * 3. Acres to Hectares Converter
   * ================================================================== */
  const ACRE_M2 = 4046.8564224;
  const HA_M2 = 10000;
  add({
    id: 'acres-to-hectares-converter',
    name: 'Acres to Hectares Converter',
    group: 'Area Converters',
    desc: 'Converts acres into hectares and the other common land units, with a quick reference table.',
    fields: [F('acres', 'Area in acres', 10)],
    run(v) {
      const a = num(v.acres, 0);
      if (!(a > 0)) {
        return head('Acres to Hectares Converter') + '\n' +
          'Enter an area in acres greater than zero (for example 2.5).\n' +
          '1 acre = 0.40468564224 hectares = 4,046.856 m2.';
      }
      const m2 = a * ACRE_M2;
      const ha = m2 / HA_M2;
      const rows = [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100].map((x) =>
        row([n2(x, 2), n2(x * 0.40468564224, 4), grp(x * 43560, 0), grp(x * 4046.8564224, 1)], [10, 14, 14, 14]));
      return head('Acres to Hectares Converter') + '\n' +
        kv('Input', grp(a, 4) + ' acres') + '\n\n' +
        sub('Result') + '\n' +
        kv('Hectares', n2(ha, 6) + ' ha') + '\n' +
        kv('Square metres', grp(m2, 2) + ' m2') + '\n' +
        kv('Square feet', grp(a * 43560, 0) + ' ft2') + '\n' +
        kv('Square yards', grp(a * 4840, 0) + ' yd2') + '\n' +
        kv('Square kilometres', n2(m2 / 1e6, 6) + ' km2') + '\n' +
        kv('Square miles', n2(m2 / 2589988.110336, 6) + ' mi2') + '\n' +
        kv('Hectare factor', '1 acre = 0.40468564224 ha; 1 ha = 2.47105381 acres') + '\n\n' +
        sub('Reference table') + '\n' +
        row(['acres', 'hectares', 'sq ft', 'sq m'], [10, 14, 14, 14]) + '\n' +
        row(['------', '--------', '-----', '----'], [10, 14, 14, 14]) + '\n' +
        rows.join('\n') + '\n\n' +
        note('an acre is 1 chain x 1 furlong (66 x 660 ft), exactly 4,840 sq yd. Hectares are the unit used on most land registries outside the US and UK.');
    }
  });

  /* ================================================================== *
   * 4. Acres to Perches Converter
   * ================================================================== */
  add({
    id: 'acres-to-perches-converter',
    name: 'Acres to Perches Converter',
    group: 'Area Converters',
    desc: 'Converts acres to perches (square rods) and back, with the rood and rod relationships shown.',
    fields: [F('acres', 'Area in acres', 1)],
    run(v) {
      const a = num(v.acres, 0);
      if (!(a > 0)) {
        return head('Acres to Perches Converter') + '\n' +
          'Enter an area in acres above zero. 1 acre = 160 perches (square rods),\n' +
          'so 1 perch = 0.00625 acre = 25.2929 m2 = 272.25 ft2.';
      }
      const perch = a * 160;
      const m2 = a * ACRE_M2;
      const rows = [0.25, 0.5, 1, 2, 5, 10, 20, 40, 100].map((x) =>
        row([n2(x, 2), n2(x * 160, 1), grp(x * 43560, 0), grp(x * 4046.8564224, 0)], [10, 12, 14, 14]));
      return head('Acres to Perches Converter') + '\n' +
        kv('Input', grp(a, 4) + ' acres') + '\n\n' +
        sub('Result') + '\n' +
        kv('Perches', n2(perch, 3) + ' perch') + '\n' +
        kv('Roods', n2(a * 4, 3) + ' rood') + '\n' +
        kv('Square rods', n2(perch, 3) + ' rd2') + '\n' +
        kv('Square feet', grp(a * 43560, 0) + ' ft2') + '\n' +
        kv('Square metres', grp(m2, 1) + ' m2') + '\n' +
        kv('Square yards', grp(a * 4840, 0) + ' yd2') + '\n' +
        kv('Hectares', n2(m2 / 10000, 4) + ' ha') + '\n' +
        kv('Reverse', n2(safeDiv(1, a * 160, 0), 6) + ' acre per perch for this area') + '\n\n' +
        sub('Unit chain') + '\n' +
        '  1 perch = 1 square rod = 16.5 ft x 16.5 ft = 272.25 ft2 = 25.2929 m2\n' +
        '  40 perches = 1 rood\n' +
        '  160 perches = 4 roods = 1 acre\n\n' +
        sub('Reference table') + '\n' +
        row(['acres', 'perches', 'sq ft', 'sq m'], [10, 12, 14, 14]) + '\n' +
        row(['------', '-------', '-----', '----'], [10, 12, 14, 14]) + '\n' +
        rows.join('\n') + '\n\n' +
        note('Irish and UK historic surveys use the same 272.25 ft2 perch. Some Indian patwari records call a 30.25 sq yd unit a perch, which is 25.29 m2 as well, so the figure holds.');
    }
  });

  /* ================================================================== *
   * 5. Acres to Square Feet Converter
   * ================================================================== */
  add({
    id: 'acres-to-square-feet-converter',
    name: 'Acres to Square Feet Converter',
    group: 'Area Converters',
    desc: 'Converts acres to square feet and shows the equivalent square side, square yards, cents and guntha.',
    fields: [F('acres', 'Area in acres', 1)],
    run(v) {
      const a = num(v.acres, 0);
      if (!(a > 0)) {
        return head('Acres to Square Feet Converter') + '\n' +
          'Enter acres above zero. 1 acre = 43,560 square feet, which is a square\n' +
          'of about 208.71 ft (63.6 m) on each side.';
      }
      const ft2 = a * 43560;
      const side = Math.sqrt(ft2);
      const rows = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10].map((x) => {
        const f = x * 43560;
        return row([n2(x, 2), grp(f, 0), n2(f / 9, 0), n2(Math.sqrt(f), 2)], [8, 14, 12, 12]);
      });
      return head('Acres to Square Feet Converter') + '\n' +
        kv('Input', grp(a, 4) + ' acres') + '\n\n' +
        sub('Result') + '\n' +
        kv('Square feet', grp(ft2, 2) + ' ft2') + '\n' +
        kv('Square inches', grp(ft2 * 144, 0) + ' in2') + '\n' +
        kv('Square yards', grp(ft2 / 9, 2) + ' yd2') + '\n' +
        kv('Square metres', grp(ft2 * 0.09290304, 2) + ' m2') + '\n' +
        kv('Hectares', n2(a * 0.40468564224, 4) + ' ha') + '\n' +
        kv('Cents (1/100 acre)', grp(a * 100, 2) + ' cent') + '\n' +
        kv('Guntha (1,089 ft2)', grp(ft2 / 1089, 2) + ' guntha') + '\n' +
        kv('Equivalent square', n2(side, 2) + ' ft x ' + n2(side, 2) + ' ft') + '\n' +
        kv('Square side in metres', n2(side * 0.3048, 2) + ' m') + '\n\n' +
        sub('Table') + '\n' +
        row(['acres', 'sq ft', 'sq yd', 'side (ft)'], [8, 14, 12, 12]) + '\n' +
        row(['-----', '-----', '-----', '---------'], [8, 14, 12, 12]) + '\n' +
        rows.join('\n') + '\n\n' +
        note('US survey acres and international acres differ by 4 parts per million; the international acre used here is 43,560 ft2 exactly.');
    }
  });

  /* ================================================================== *
   * 6. Hectares to Acres Converter
   * ================================================================== */
  add({
    id: 'hectares-to-acres-converter',
    name: 'Hectares to Acres Converter',
    group: 'Area Converters',
    desc: 'Converts hectares to acres, square metres and feet, with bigha and guntha equivalents for Indian records.',
    fields: [F('ha', 'Area in hectares', 5)],
    run(v) {
      const h = num(v.ha, 0);
      if (!(h > 0)) {
        return head('Hectares to Acres Converter') + '\n' +
          'Enter hectares above zero. 1 hectare = 10,000 m2 = 2.4710538 acres =\n' +
          '107,639 square feet. A hectare is a square of exactly 100 m per side.';
      }
      const acres = h / 0.40468564224;
      const m2 = h * HA_M2;
      const rows = [0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 100].map((x) =>
        row([n2(x, 2), n2(x / 0.40468564224, 3), grp(x * 107639.104, 0), grp(x * 10000, 0)], [8, 12, 14, 12]));
      return head('Hectares to Acres Converter') + '\n' +
        kv('Input', grp(h, 4) + ' hectares') + '\n\n' +
        sub('Result') + '\n' +
        kv('Acres', n2(acres, 6) + ' ac') + '\n' +
        kv('Square metres', grp(m2, 2) + ' m2') + '\n' +
        kv('Square feet', grp(m2 * 10.7639104, 0) + ' ft2') + '\n' +
        kv('Square kilometres', n2(h / 100, 6) + ' km2') + '\n' +
        kv('Square miles', n2(m2 / 2589988.110336, 6) + ' mi2') + '\n' +
        kv('Bigha (pucca, 27,225 ft2)', n2(m2 * 10.7639104 / 27225, 3) + ' bigha') + '\n' +
        kv('Guntha (1,089 ft2)', n2(m2 * 10.7639104 / 1089, 1) + ' guntha') + '\n' +
        kv('Cents', n2(acres * 100, 1) + ' cent') + '\n' +
        kv('Side of a square', n2(Math.sqrt(m2), 2) + ' m') + '\n\n' +
        sub('Table') + '\n' +
        row(['ha', 'acres', 'sq ft', 'sq m'], [8, 12, 14, 12]) + '\n' +
        row(['--', '-----', '-----', '----'], [8, 12, 14, 12]) + '\n' +
        rows.join('\n') + '\n\n' +
        note('a hectare is a metric survey unit (100 ares). Acre figures above use the international acre of 4,046.8564224 m2.');
    }
  });

  /* ================================================================== *
   * 7. Indian Land Unit Converter
   * ================================================================== */
  const LAND_UNITS = [
    ['Square feet', 1],
    ['Square metres', 10.7639104],
    ['Square yards (gaj)', 9],
    ['Acres', 43560],
    ['Hectares', 107639.104],
    ['Bigha (pucca, Rajasthan/North)', 27225],
    ['Bigha (Bengal)', 14400],
    ['Katha (1/20 pucca bigha)', 1361.25],
    ['Katha (Bengal)', 720],
    ['Biswa (1/20 pucca bigha)', 1361.25],
    ['Guntha', 1089],
    ['Cent', 435.6],
    ['Ground', 2400],
    ['Marla', 272.25],
    ['Kanal', 5445],
    ['Dhur (Bihar)', 68.0625],
    ['Chatak (Bengal)', 45],
    ['Satak', 435.6],
    ['Ropani (Nepal)', 5476],
    ['Ares', 1076.39104]
  ];
  add({
    id: 'indian-land-unit-converter',
    name: 'Indian Land Unit Converter',
    group: 'Area Converters',
    desc: 'Converts between bigha, katha, guntha, cent, ground, marla, gaj and standard units using documented local factors.',
    fields: [
      F('value', 'Quantity', 1),
      S('from', 'From unit', LAND_UNITS.map((u) => u[0]), 'Bigha (pucca, Rajasthan/North)'),
      S('state', 'Regional bias', ['Rajasthan / North pucca', 'Bihar / Jharkhand', 'West Bengal', 'Gujarat / Maharashtra', 'Tamil Nadu / Kerala', 'Telangana / Andhra', 'Nepal'], 'Rajasthan / North pucca')
    ],
    run(v) {
      const qty = num(v.value, 0);
      const fromLabel = pick(LAND_UNITS.map((u) => u[0]), str(v.from, LAND_UNITS[0][0]));
      const from = LAND_UNITS.find((u) => u[0] === fromLabel) || LAND_UNITS[0];
      if (!(qty > 0)) {
        return head('Indian Land Unit Converter') + '\n' +
          'Enter a quantity above zero and pick the unit it is written in.\n\n' +
          'Land units change from district to district, so the converter uses the\n' +
          'documented pucca factors and prints every equivalent instead of one\n' +
          'number. Regional biases listed in the last field are shown as notes.';
      }
      const sqft = qty * from[1];
      const acres = sqft / 43560;
      const rows = LAND_UNITS.map((u) => row([u[0], n2(sqft / u[1], 4)], [34, -14]));
      const region = str(v.state, 'Rajasthan / North pucca');
      const bias = {
        'Rajasthan / North pucca': 'Pucca bigha = 27,225 ft2 (1/20 = katha 1,361.25 ft2); kaccha bigha is about 17,424 ft2 in some districts.',
        'Bihar / Jharkhand': 'Bigha commonly 27,220 ft2, katha 1,361 ft2 and dhur 68.06 ft2 (20 dhur = 1 katha, 20 katha = 1 bigha).',
        'West Bengal': 'Bigha 14,400 ft2, katha 720 ft2, chatak 45 ft2 (16 chatak = 1 katha, 20 katha = 1 bigha).',
        'Gujarat / Maharashtra': 'Guntha 1,089 ft2 (40 guntha = 1 acre); acre and hectare dominate registry records.',
        'Tamil Nadu / Kerala': 'Cent 435.6 ft2 (100 cent = 1 acre) and ground 2,400 ft2 are the usual local units.',
        'Telangana / Andhra': 'Guntha 1,089 ft2 and acre; square yard (gaj) is common in urban plots.',
        Nepal: 'Ropani 5,476 ft2, aana 342.25 ft2 and bigha about 72,900 ft2 in the Terai.'
      }[region] || '';
      return head('Indian Land Unit Converter') + '\n' +
        kv('Input', grp(qty, 4) + ' ' + fromLabel) + '\n' +
        kv('In square feet', grp(sqft, 2) + ' ft2') + '\n' +
        kv('In square metres', grp(sqft / 10.7639104, 2) + ' m2') + '\n' +
        kv('In acres', n2(acres, 4) + ' ac') + '\n\n' +
        sub('Every equivalent') + '\n' +
        row(['Unit', 'Value'], [34, -14]) + '\n' +
        row(['----', '-----'], [34, -14]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Regional note (' + region + ')') + '\n' + bias + '\n\n' +
        note('bigha, katha and biswa are not standardised. Before a sale, confirm the factor used in the local tehsil record, since the difference between pucca and kaccha bigha can exceed 50%.');
    }
  });

  /* ================================================================== *
   * 8. Perches to Acres Converter
   * ================================================================== */
  add({
    id: 'perches-to-acres-converter',
    name: 'Perches to Acres Converter',
    group: 'Area Converters',
    desc: 'Converts perches (square rods) to acres, roods, square feet and square metres.',
    fields: [F('perches', 'Area in perches', 40)],
    run(v) {
      const p = num(v.perches, 0);
      if (!(p > 0)) {
        return head('Perches to Acres Converter') + '\n' +
          'Enter perches above zero. 1 perch = 272.25 ft2 = 25.2929 m2, and\n' +
          '160 perches make 1 acre.';
      }
      const acres = p / 160;
      const ft2 = p * 272.25;
      const rows = [1, 5, 10, 20, 40, 80, 160, 320, 640].map((x) =>
        row([n2(x, 0), n2(x / 160, 4), n2(x * 272.25, 0), n2(x * 25.2929, 1)], [8, 12, 14, 12]));
      return head('Perches to Acres Converter') + '\n' +
        kv('Input', grp(p, 4) + ' perches') + '\n\n' +
        sub('Result') + '\n' +
        kv('Acres', n2(acres, 6) + ' ac') + '\n' +
        kv('Roods', n2(p / 40, 4) + ' rood') + '\n' +
        kv('Square rods', n2(p, 3) + ' rd2') + '\n' +
        kv('Square feet', grp(ft2, 1) + ' ft2') + '\n' +
        kv('Square metres', grp(p * 25.29285264, 1) + ' m2') + '\n' +
        kv('Square yards', grp(ft2 / 9, 1) + ' yd2') + '\n' +
        kv('Hectares', n2(p * 25.29285264 / 10000, 5) + ' ha') + '\n' +
        kv('Perch footprint', '16.5 ft x 16.5 ft (5.029 m x 5.029 m)') + '\n\n' +
        sub('Table') + '\n' +
        row(['perch', 'acres', 'sq ft', 'sq m'], [8, 12, 14, 12]) + '\n' +
        row(['-----', '-----', '-----', '----'], [8, 12, 14, 12]) + '\n' +
        rows.join('\n') + '\n\n' +
        note('perch is a square rod, the unit still used on Irish and Australian rural titles; 40 perches = 1 rood and 4 roods = 1 acre.');
    }
  });

  /* ================================================================== *
   * 9. Square Feet to Acres Converter
   * ================================================================== */
  add({
    id: 'square-feet-to-acres-converter',
    name: 'Square Feet to Acres Converter',
    group: 'Area Converters',
    desc: 'Converts square feet to acres and shows plot dimensions, cents, guntha and square metres.',
    fields: [
      F('ft2', 'Area in square feet', 43560),
      F('length', 'Plot length (ft, optional)', 60),
      F('width', 'Plot width (ft, optional)', 40)
    ],
    run(v) {
      const f = num(v.ft2, 0);
      if (!(f > 0)) {
        return head('Square Feet to Acres Converter') + '\n' +
          'Enter an area in square feet above zero. 43,560 ft2 = 1 acre, so a\n' +
          '1,000 ft2 flat is 0.02296 acre (2.296 cents).';
      }
      const acres = f / 43560;
      const l = num(v.length, 0);
      const w = num(v.width, 0);
      const plot = l > 0 && w > 0;
      const rows = [500, 1000, 1200, 2400, 4356, 8712, 21780, 43560, 87120].map((x) =>
        row([grp(x, 0), n2(x / 43560, 5), n2(x / 435.6, 3), n2(x * 0.09290304, 0)], [10, 12, 12, 12]));
      return head('Square Feet to Acres Converter') + '\n' +
        kv('Input', grp(f, 2) + ' ft2') + '\n\n' +
        sub('Result') + '\n' +
        kv('Acres', n2(acres, 6) + ' ac') + '\n' +
        kv('Cents', n2(acres * 100, 4) + ' cent') + '\n' +
        kv('Guntha', n2(f / 1089, 4) + ' guntha') + '\n' +
        kv('Square yards', n2(f / 9, 2) + ' yd2') + '\n' +
        kv('Square metres', n2(f * 0.09290304, 2) + ' m2') + '\n' +
        kv('Hectares', n2(f * 0.09290304 / 10000, 6) + ' ha') + '\n' +
        kv('Square side', n2(Math.sqrt(f), 2) + ' ft') + '\n' +
        (plot ? kv('Your plot', n2(l, 1) + ' x ' + n2(w, 1) + ' ft = ' + grp(l * w, 0) + ' ft2 = ' + n2((l * w) / 43560, 5) + ' acre') : kv('Your plot', 'enter length and width to check a plot')) + '\n' +
        kv('Plot ratio', '1 acre = a square of 208.71 ft per side') + '\n\n' +
        sub('Table') + '\n' +
        row(['sq ft', 'acres', 'cent', 'sq m'], [10, 12, 12, 12]) + '\n' +
        row(['-----', '-----', '----', '----'], [10, 12, 12, 12]) + '\n' +
        rows.join('\n') + '\n\n' +
        note('for a rectangular plot, acres = length x width / 43,560. Registry documents sometimes quote square yards (gaj) instead, where 1 gaj = 9 ft2.');
    }
  });

  /* ================================================================== *
   * 10. Moon Phase Calculator
   * ================================================================== */
  const SYNODIC = 29.530588853;
  const NEW_MOON_JD = 2451550.26; // 2000-01-06 18:14 UTC
  const jdFromUTC = (ms) => ms / 86400000 + 2440587.5;
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const parseDate = (s, fb) => {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(str(s, ''));
    if (m) {
      const y = parseInt(m[1], 10);
      const mo = parseInt(m[2], 10);
      const d = parseInt(m[3], 10);
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return { y, m: mo, d };
    }
    return fb;
  };
  const fmtDate = (y, m, d) => {
    const t = new Date(Date.UTC(y, m - 1, d));
    return DOW[t.getUTCDay()] + ' ' + String(d).padStart(2, '0') + ' ' + MON[m - 1] + ' ' + y;
  };
  const addDaysTo = (y, m, d, n) => {
    const t = new Date(Date.UTC(y, m - 1, d + n));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  };
  const dayOfYear = (y, m, d) => Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  const moonAgeOn = (y, m, d, tz) => {
    const ms = Date.UTC(y, m - 1, d, 12, 0) - (num(tz, 0) * 3600000);
    const jd = jdFromUTC(ms);
    let age = (jd - NEW_MOON_JD) % SYNODIC;
    if (age < 0) age += SYNODIC;
    return age;
  };
  const MOON_NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
  const moonName = (age) => {
    const f = age / SYNODIC;
    if (f < 0.0339 || f >= 0.9661) return 'New moon';
    if (f < 0.2161) return 'Waxing crescent';
    if (f < 0.2839) return 'First quarter';
    if (f < 0.4661) return 'Waxing gibbous';
    if (f < 0.5339) return 'Full moon';
    if (f < 0.7161) return 'Waning gibbous';
    if (f < 0.7839) return 'Last quarter';
    return 'Waning crescent';
  };
  const parseClock = (s, fb) => {
    const m = /^(\d{1,2})[:.](\d{2})$/.exec(str(s, ''));
    if (!m) return fb;
    const hh = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    if (hh > 23 || mm > 59) return fb;
    return hh * 60 + mm;
  };
  const clock = (mins) => {
    let t = ((mins % 1440) + 1440) % 1440;
    const h = Math.floor(t / 60);
    const m = Math.round(t % 60);
    const hh = m === 60 ? (h + 1) % 24 : h;
    const mm = m === 60 ? 0 : m;
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  };

  add({
    id: 'moon-phase-calculator',
    name: 'Moon Phase Calculator',
    group: 'Astronomy Tools',
    desc: 'Gives the lunar age, illuminated fraction, phase name and the dates of the next new and full moons for any date.',
    fields: [X('date', 'Date (YYYY-MM-DD)', '2027-01-02'), F('tz', 'UTC offset (hours)', 5.5)],
    run(v) {
      const dt = parseDate(v.date, { y: 2027, m: 1, d: 2 });
      const tz = clamp(num(v.tz, 5.5), -12, 14);
      const age = moonAgeOn(dt.y, dt.m, dt.d, tz);
      const frac = age / SYNODIC;
      const rawElong = ((frac * 360) % 360 + 360) % 360;
      const elong = rawElong > 180 ? 360 - rawElong : rawElong; // 0 = new, 180 = full
      const illum = (1 - Math.cos(elong * Math.PI / 180)) / 2;
      const toNew = SYNODIC - age;
      const toFull = age <= SYNODIC / 2 ? SYNODIC / 2 - age : SYNODIC - age + SYNODIC / 2;
      const nNew = addDaysTo(dt.y, dt.m, dt.d, Math.round(toNew));
      const nFull = addDaysTo(dt.y, dt.m, dt.d, Math.round(toFull));
      const moonrise = (6 * 60 + frac * 24 * 60) % 1440;
      const waxing = frac < 0.5;
      return head('Moon Phase Calculator') + '\n' +
        kv('Date', fmtDate(dt.y, dt.m, dt.d) + '  (UTC' + (tz >= 0 ? '+' : '') + n2(tz, 1) + ')') + '\n' +
        kv('Phase', moonName(age) + (frac < 0.5 ? ' (waxing, growing)' : ' (waning, shrinking)')) + '\n' +
        kv('Lunar age', n2(age, 2) + ' days of ' + n2(SYNODIC, 2)) + '\n' +
        kv('Elongation from the Sun', n2(elong, 1) + ' deg, ' + (frac < 0.5 ? 'east of the Sun (sets after it)' : 'west of the Sun (rises before it)')) + '\n' +
        kv('Illuminated disc', n2(illum * 100, 1) + '%  ' + bar(illum, 24)) + '\n' +
        kv('Synodic month used', SYNODIC + ' days (mean)') + '\n\n' +
        sub('Upcoming syzygies') + '\n' +
        kv('Next new moon', 'in ' + n2(toNew, 1) + ' days, about ' + fmtDate(nNew.y, nNew.m, nNew.d)) + '\n' +
        kv('Next full moon', 'in ' + n2(toFull, 1) + ' days, about ' + fmtDate(nFull.y, nFull.m, nFull.d)) + '\n' +
        kv('Quarter phase', waxing ? 'first quarter is next' : 'last quarter is next') + '\n\n' +
        sub('Observing notes') + '\n' +
        kv('Best viewing window', waxing ? 'after sunset, in the western sky' : 'before sunrise, in the eastern sky') + '\n' +
        kv('Rough moonrise', 'about ' + clock(moonrise) + ' local (age x 24 h after sunrise)') + '\n' +
        kv('Rough moonset', 'about ' + clock(moonrise + 12 * 60 + 25)) + '\n' +
        kv('Spring tides', (frac < 0.06 || frac > 0.94 || Math.abs(frac - 0.5) < 0.06) ? 'near now - new/full moon pulls the largest tidal range' : 'not now - the range is nearer neap') + '\n\n' +
        note('this uses the mean synodic month from a fixed new-moon epoch. Real phases drift by up to about 7 hours because of the Moon\'s elliptical orbit, and moonrise estimates ignore latitude and season.');
    }
  });

  /* ================================================================== *
   * 11. Star Visibility Calculator
   * ================================================================== */
  add({
    id: 'star-visibility-calculator',
    name: 'Star Visibility Calculator',
    group: 'Astronomy Tools',
    desc: 'Compares an object magnitude with sky and instrument limits, including atmospheric extinction at a given altitude.',
    fields: [
      F('mag', 'Object apparent magnitude', 4.5),
      S('bortle', 'Sky class (Bortle)', ['B1 excellent dark', 'B2 typical truly dark', 'B3 rural', 'B4 rural/suburban', 'B5 suburban', 'B6 bright suburban', 'B7 suburban/urban', 'B8 city', 'B9 inner city'], 'B5 suburban'),
      F('aperture', 'Aperture (mm, 0 = naked eye)', 80),
      F('alt', 'Altitude above horizon (deg)', 45)
    ],
    run(v) {
      const mag = num(v.mag, 4.5);
      const ap = num(v.aperture, 0);
      const alt = clamp(num(v.alt, 45), -5, 90);
      const bLabel = pick(['B1 excellent dark', 'B2 typical truly dark', 'B3 rural', 'B4 rural/suburban', 'B5 suburban', 'B6 bright suburban', 'B7 suburban/urban', 'B8 city', 'B9 inner city'], str(v.bortle, 'B5 suburban'));
      const bIdx = parseInt(bLabel.slice(1, 2), 10);
      const nelm = [7.8, 7.3, 6.9, 6.4, 6.0, 5.5, 5.0, 4.5, 4.0][bIdx - 1];
      const sqm = [21.9, 21.7, 21.4, 20.9, 20.4, 19.3, 18.8, 18.0, 17.5][bIdx - 1];
      const lim = ap > 0 ? Math.min(18, 2.7 + 5 * Math.log10(ap) + (nelm - 6) * 0.6) : nelm;
      const airmass = alt > 0 ? 1 / Math.sin((alt * Math.PI) / 180) : 40;
      const ext = 0.28 * (airmass - 1);
      const apparent = mag + ext;
      const margin = lim - apparent;
      const visible = margin >= 0;
      const nakedVisible = apparent <= nelm;
      const binoVisible = apparent <= 9.5;
      const needAperture = Math.pow(10, (mag + ext - 2.7) / 5);
      const ratio = Math.pow(2.512, margin);
      const verdict = !visible ? 'not visible with this setup'
        : margin > 4 ? 'easy, obvious to the eye'
          : margin > 2 ? 'clear, held steadily'
            : margin > 0.7 ? 'visible but faint, use averted vision'
              : 'only just detectable at the limit';
      return head('Star Visibility Calculator') + '\n' +
        kv('Object magnitude', n2(mag, 2) + ' mag') + '\n' +
        kv('Sky class', bLabel + ' (NELM about ' + n2(nelm, 1) + ', ' + n2(sqm, 1) + ' mag/arcsec2)') + '\n' +
        kv('Altitude', n2(alt, 1) + ' deg') + '\n' +
        kv('Airmass', n2(airmass, 2) + ' (relative path length through air)') + '\n' +
        kv('Extinction loss', n2(ext, 2) + ' mag at this altitude') + '\n' +
        kv('Effective magnitude', n2(apparent, 2) + ' mag') + '\n\n' +
        sub('Limits') + '\n' +
        kv('Naked-eye limit', n2(nelm, 1) + ' mag -> ' + (nakedVisible ? 'visible without optics' : 'too faint for the unaided eye')) + '\n' +
        kv('Instrument limit', ap > 0 ? n2(lim, 1) + ' mag with ' + n2(ap, 0) + ' mm' : 'naked eye selected') + '\n' +
        kv('Margin', n2(margin, 2) + ' mag  ' + bar(clamp((margin + 2) / 6, 0, 1), 22)) + '\n' +
        kv('Verdict', verdict) + '\n' +
        kv('Flux margin', n2(ratio, 2) + 'x brighter than the faintest visible star') + '\n\n' +
        sub('What you would need') + '\n' +
        kv('Aperture for direct view', n2(needAperture, 1) + ' mm (' + n2(needAperture / 25.4, 2) + ' in) at this sky') + '\n' +
        kv('Binocular class', binoVisible ? '10x50 binoculars are enough' : 'larger aperture or darker sky needed') + '\n' +
        kv('Best sky class for naked eye', apparent <= 6.9 ? 'already naked-eye from B3 or better' : 'B2 or better would help at this magnitude') + '\n\n' +
        note('the instrument limit is an approximation for point sources (stars). Extended objects such as galaxies and nebulae behave differently because their light is spread over an area; surface brightness matters more than integrated magnitude.');
    }
  });

  /* ================================================================== *
   * 12. Sun Position Calculator
   * ================================================================== */
  const solarCore = (y, mo, d) => {
    const N = dayOfYear(y, mo, d);
    const g = (2 * Math.PI / 365) * (N - 1);
    const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    return { N, eqtime, decl, declDeg: decl * 180 / Math.PI };
  };
  const sunTimes = (y, mo, d, tz, lat, lon) => {
    const c = solarCore(y, mo, d);
    const latR = lat * Math.PI / 180;
    const noon = 720 - 4 * lon - c.eqtime + 60 * tz; // local minutes
    const span = (elevDeg) => {
      const cosH = (Math.sin(elevDeg * Math.PI / 180) - Math.sin(latR) * Math.sin(c.decl)) / (Math.cos(latR) * Math.cos(c.decl));
      if (!Number.isFinite(cosH) || cosH > 1) return { rise: null, set: null, cosH };
      if (cosH < -1) return { rise: null, set: null, cosH, always: true };
      const H = Math.acos(cosH) * 180 / Math.PI;
      return { rise: noon - 4 * H, set: noon + 4 * H, cosH };
    };
    return { c, noon, span };
  };
  add({
    id: 'sun-position-calculator',
    name: 'Sun Position Calculator',
    group: 'Astronomy Tools',
    desc: 'Computes solar elevation, azimuth, zenith angle, declination and shadow length for a date, time and place.',
    fields: [
      X('date', 'Date (YYYY-MM-DD)', '2027-01-02'),
      X('time', 'Local time (HH:MM)', '12:00'),
      F('tz', 'UTC offset (hours)', 5.5),
      F('lat', 'Latitude (deg, north +)', 25.34),
      F('lon', 'Longitude (deg, east +)', 74.65)
    ],
    run(v) {
      const dt = parseDate(v.date, { y: 2027, m: 1, d: 2 });
      const mins = parseClock(v.time, 720);
      const tz = clamp(num(v.tz, 5.5), -12, 14);
      const lat = clamp(num(v.lat, 25.34), -89.9, 89.9);
      const lon = clamp(num(v.lon, 74.65), -180, 180);
      const t = sunTimes(dt.y, dt.m, dt.d, tz, lat, lon);
      const tst = mins + t.c.eqtime + 4 * lon - 60 * tz;
      const ha = ((tst / 4) - 180) * Math.PI / 180;
      const latR = lat * Math.PI / 180;
      const dec = t.c.decl;
      const sinEl = Math.sin(latR) * Math.sin(dec) + Math.cos(latR) * Math.cos(dec) * Math.cos(ha);
      const el = Math.asin(clamp(sinEl, -1, 1)) * 180 / Math.PI;
      const azFromSouth = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(latR) - Math.tan(dec) * Math.cos(latR));
      const az = ((azFromSouth * 180 / Math.PI) + 180 + 360) % 360;
      const zenith = 90 - el;
      const airmass = el > 0 ? 1 / Math.sin(el * Math.PI / 180) : 40;
      const shadow = el > 0.5 ? 1 / Math.tan(el * Math.PI / 180) : Infinity;
      const dayLen = (() => {
        const s = t.span(-0.833);
        return s.rise === null ? (s.always ? 24 : 0) : (s.set - s.rise) / 60;
      })();
      const dirWord = (deg) => {
        const dirs = ['north', 'north-north-east', 'north-east', 'east-north-east', 'east', 'east-south-east', 'south-east', 'south-south-east', 'south', 'south-south-west', 'south-west', 'west-south-west', 'west', 'west-north-west', 'north-west', 'north-north-west'];
        return dirs[Math.round(deg / 22.5) % 16];
      };
      const phase = el > 6 ? 'daylight' : el > 0 ? 'golden hour, sun low' : el > -6 ? 'civil twilight' : el > -12 ? 'nautical twilight' : el > -18 ? 'astronomical twilight' : 'night';
      return head('Sun Position Calculator') + '\n' +
        kv('Place', 'Lat ' + n2(lat, 3) + ', Lon ' + n2(lon, 3) + ', UTC' + (tz >= 0 ? '+' : '') + n2(tz, 1)) + '\n' +
        kv('Date and local time', fmtDate(dt.y, dt.m, dt.d) + ' ' + clock(mins)) + '\n\n' +
        sub('Position') + '\n' +
        kv('Elevation', n2(el, 2) + ' deg' + (el < 0 ? ' (below the horizon)' : '')) + '\n' +
        kv('Azimuth', n2(az, 1) + ' deg from north, i.e. ' + dirWord(az)) + '\n' +
        kv('Zenith angle', n2(zenith, 2) + ' deg') + '\n' +
        kv('Hour angle', n2(((tst / 4) - 180 + 540) % 360 - 180, 2) + ' deg (0 = local solar noon)') + '\n' +
        kv('Airmass', n2(airmass, 2) + ' (1.00 at the zenith)') + '\n\n' +
        sub('Solar geometry') + '\n' +
        kv('Declination', n2(t.c.declDeg, 2) + ' deg') + '\n' +
        kv('Equation of time', n2(t.c.eqtime, 1) + ' min') + '\n' +
        kv('Solar noon', clock(t.noon) + ' local') + '\n' +
        kv('Day length', n2(dayLen, 2) + ' h (' + clock(dayLen * 60) + ')') + '\n' +
        kv('Shadow of a 1 m pole', Number.isFinite(shadow) ? n2(shadow, 2) + ' m long' : 'sun too low to cast a measurable shadow') + '\n' +
        kv('Light phase', phase) + '\n\n' +
        sub('Sunrise / sunset') + '\n' +
        (() => {
          const s = t.span(-0.833);
          if (s.rise === null) return kv('Today', s.always ? 'sun stays up all day (polar day)' : 'sun stays below the horizon (polar night)');
          return kv('Sunrise', clock(s.rise) + ' local') + '\n' + kv('Sunset', clock(s.set) + ' local');
        })() + '\n\n' +
        note('the NOAA solar position equations are accurate to roughly 0.1-0.5 degrees for dates in this century, which is fine for lighting, solar panels and photography but not for precise surveying.');
    }
  });

  /* ================================================================== *
   * 13. Sunrise & Sunset Calculator
   * ================================================================== */
  add({
    id: 'sunrise-sunset-calculator',
    name: 'Sunrise & Sunset Calculator',
    group: 'Astronomy Tools',
    desc: 'Lists sunrise, sunset, day length and the twilight phases for a place and date, including polar cases.',
    fields: [
      X('date', 'Date (YYYY-MM-DD)', '2027-01-02'),
      F('lat', 'Latitude (deg, north +)', 25.34),
      F('lon', 'Longitude (deg, east +)', 74.65),
      F('tz', 'UTC offset (hours)', 5.5)
    ],
    run(v) {
      const dt = parseDate(v.date, { y: 2027, m: 1, d: 2 });
      const lat = clamp(num(v.lat, 25.34), -89.9, 89.9);
      const lon = clamp(num(v.lon, 74.65), -180, 180);
      const tz = clamp(num(v.tz, 5.5), -12, 14);
      const t = sunTimes(dt.y, dt.m, dt.d, tz, lat, lon);
      const s = t.span(-0.833);
      const civil = t.span(-6);
      const naut = t.span(-12);
      const astro = t.span(-18);
      const golden = t.span(6);
      const blue = t.span(-4);
      const rng = (o, label) => {
        if (o.rise === null) return kv(label, o.always ? 'no event - sun stays above this altitude' : 'no event - sun stays below this altitude');
        return kv(label, clock(o.rise) + ' - ' + clock(o.set));
      };
      const dayLen = s.rise === null ? (s.always ? 24 : 0) : (s.set - s.rise) / 60;
      const prev = addDaysTo(dt.y, dt.m, dt.d, -1);
      const next = addDaysTo(dt.y, dt.m, dt.d, 1);
      const l2 = sunTimes(prev.y, prev.m, prev.d, tz, lat, lon).span(-0.833);
      const n2d = sunTimes(next.y, next.m, next.d, tz, lat, lon).span(-0.833);
      const trend = s.rise === null || n2d.rise === null ? 0 : n2d.rise - s.rise;
      return head('Sunrise & Sunset Calculator') + '\n' +
        kv('Date', fmtDate(dt.y, dt.m, dt.d)) + '\n' +
        kv('Place', 'Lat ' + n2(lat, 3) + ', Lon ' + n2(lon, 3) + ', UTC' + (tz >= 0 ? '+' : '') + n2(tz, 1)) + '\n\n' +
        sub('Main events (local time)') + '\n' +
        kv('Solar noon', clock(t.noon)) + '\n' +
        (s.rise === null
          ? kv('Sunrise / sunset', s.always ? 'midnight sun - no sunrise or sunset' : 'polar night - no sunrise or sunset')
          : kv('Sunrise', clock(s.rise) + '  (upper limb, refraction included)') + '\n' + kv('Sunset', clock(s.set))) + '\n' +
        kv('Day length', n2(dayLen, 2) + ' h (' + clock(dayLen * 60) + ')') + '\n' +
        kv('Night length', n2(24 - dayLen, 2) + ' h') + '\n' +
        kv('Change tomorrow', trend === 0 ? 'no change measurable' : (trend > 0 ? '+' : '') + n2(trend, 1) + ' min later sunrise') + '\n\n' +
        sub('Twilight and light windows') + '\n' +
        rng(golden, 'Golden hour (0 to 6 deg)') + '\n' +
        rng(blue, 'Blue hour (0 to -4 deg)') + '\n' +
        rng(civil, 'Civil twilight (-6 deg)') + '\n' +
        rng(naut, 'Nautical twilight (-12 deg)') + '\n' +
        rng(astro, 'Astronomical twilight (-18)') + '\n\n' +
        sub('Summary') + '\n' +
        kv('Solar declination', n2(t.c.declDeg, 2) + ' deg') + '\n' +
        kv('Equation of time', n2(t.c.eqtime, 1) + ' min') + '\n' +
        kv('Peak solar elevation', n2(90 - Math.abs(lat - t.c.declDeg), 1) + ' deg (rough, at noon)') + '\n' +
        kv('Photographer note', s.rise === null ? 'plan around twilight or indoor work' : 'golden windows total about ' + n2(golden.set - golden.rise, 0) + ' min today') + '\n\n' +
        note('these are geometric NOAA calculations with standard refraction (-0.833 deg at the horizon). Hills, buildings and haze at your exact spot shift real times by several minutes.');
    }
  });

  /* ================================================================== *
   * 14. Tide Time Calculator
   * ================================================================== */
  add({
    id: 'tide-time-calculator',
    name: 'Tide Time Calculator',
    group: 'Astronomy Tools',
    desc: 'Projects high and low water times from a reference high tide using semidiurnal/diurnal periods plus a spring-neap factor.',
    fields: [
      X('date', 'Date (YYYY-MM-DD)', '2027-01-02'),
      X('ref', 'Reference high tide that day (HH:MM)', '04:30'),
      F('range', 'Mean tidal range (m)', 2.1),
      S('pattern', 'Tidal pattern', ['Semidiurnal (2 highs/day)', 'Diurnal (1 high/day)', 'Mixed (unequal highs)'], 'Semidiurnal (2 highs/day)'),
      F('tz', 'UTC offset (hours)', 5.5)
    ],
    run(v) {
      const dt = parseDate(v.date, { y: 2027, m: 1, d: 2 });
      const refM = parseClock(v.ref, 270);
      const rng0 = num(v.range, 0);
      const pat = pick(['Semidiurnal (2 highs/day)', 'Diurnal (1 high/day)', 'Mixed (unequal highs)'], str(v.pattern, 'Semidiurnal (2 highs/day)'));
      const tz = clamp(num(v.tz, 5.5), -12, 14);
      if (!(rng0 > 0)) {
        return head('Tide Time Calculator') + '\n' +
          'Enter a mean tidal range greater than zero metres (the height difference\n' +
          'between a normal high and low water at this port).\n' +
          'Typical open-coast ranges: Arabian Sea 1.5-2.5 m, Bay of Bengal 1-2 m,\n' +
          'Bristol Channel up to 12 m.';
      }
      const period = pat.indexOf('Diurnal') === 0 ? 24.8412 : 12.4206;
      const age = moonAgeOn(dt.y, dt.m, dt.d, tz);
      const neapFactor = 1 + 0.15 * Math.cos((4 * Math.PI * age) / SYNODIC);
      const range = rng0 * neapFactor;
      const fresh = pat.indexOf('Mixed') === 0 ? 0.85 : 1;
      const events = [];
      for (let k = -3; k <= 7; k += 1) {
        const tHigh = refM + k * period * 60;
        if (tHigh < 0 || tHigh >= 1440) continue;
        const tLow = tHigh + (period * 60) / 2;
        events.push({ t: tHigh, kind: 'High', h: range / 2 * fresh });
        if (tLow < 1440) events.push({ t: tLow, kind: 'Low', h: -range / 2 });
      }
      events.sort((a, b) => a.t - b.t);
      const rows = events.map((e) => row([clock(e.t), e.kind, n2(e.h, 2) + ' m'], [8, 6, 8]));
      const nextHigh = events.filter((e) => e.kind === 'High')[0];
      const nextLow = events.filter((e) => e.kind === 'Low')[0];
      const springNeap = neapFactor > 1.03 ? 'spring tides (new/full moon)' : neapFactor < 0.97 ? 'neap tides (quarter moon)' : 'mid-range tides';
      const cyclesPerDay = Math.max(1, Math.round(1440 / (period * 60)));
      const tomorrowFirst = refM + cyclesPerDay * period * 60 - 1440;
      return head('Tide Time Calculator') + '\n' +
        kv('Date', fmtDate(dt.y, dt.m, dt.d)) + '\n' +
        kv('Pattern used', pat) + '\n' +
        kv('Reference high water', clock(refM) + ' local') + '\n' +
        kv('Tidal period', n2(period, 4) + ' h (' + (pat.indexOf('Diurnal') === 0 ? '24 h 50 min, one cycle a day)' : '12 h 25 min, two cycles a day)')) + '\n' +
        kv('Mean range', n2(rng0, 2) + ' m') + '\n' +
        kv('Spring/neap factor', n2(neapFactor, 3) + 'x - ' + springNeap) + '\n' +
        kv('Range today', n2(range, 2) + ' m, ' + springNeap) + '\n\n' +
        sub('Events (local time)') + '\n' +
        row(['time', 'tide', 'height'], [8, 6, 8]) + '\n' +
        row(['----', '----', '------'], [8, 6, 8]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Planning') + '\n' +
        kv('Next high water', nextHigh ? clock(nextHigh.t) + ' at ' + n2(nextHigh.h, 2) + ' m' : 'none left today') + '\n' +
        kv('Next low water', nextLow ? clock(nextLow.t) + ' at ' + n2(nextLow.h, 2) + ' m' : 'none left today') + '\n' +
        kv('First high tomorrow', 'about ' + clock(tomorrowFirst) + ' (50 min later each day)') + '\n' +
        kv('Safe depth margin', 'keep at least 0.5 m under the keel at low water, more in swell') + '\n\n' +
        note('this is a two-constituent model anchored on the high tide you supplied, not a harmonic prediction. Sandbars, estuaries, river flow, wind setup and atmospheric pressure move real water by 30 minutes or more. Do not use for navigation - read the official tide table for the port.');
    }
  });

  /* ================================================================== *
   * 15. Audio Mixer
   * ================================================================== */
  add({
    id: 'audio-mixer',
    name: 'Audio Mixer',
    group: 'Audio Tools',
    desc: 'Sums track levels in dBFS, shows peak and RMS build-up, headroom and the master trim needed to avoid clipping.',
    fields: [
      TA('levels', 'Track levels in dBFS (one per line or comma separated)', '-6, -3, -9, -12'),
      F('target', 'Target peak on the master (dBFS)', -1),
      S('sumMode', 'Summing assumption', ['Peak-aligned (worst case)', 'Uncorrelated RMS (realistic)'], 'Uncorrelated RMS (realistic)'),
      F('rate', 'Session sample rate (Hz)', 48000),
      F('bits', 'Bit depth', 24)
    ],
    run(v) {
      const levels = numList(str(v.levels, '-6, -3')).filter((x) => x <= 12 && x >= -120);
      if (!levels.length) {
        return head('Audio Mixer') + '\n' +
          'Enter one level per track in dBFS, for example:\n' +
          '  -6, -3, -9, -12\n' +
          '0 dBFS is the clipping ceiling, so working tracks normally sit between\n' +
          '-18 and -6 dBFS before the master stage.';
      }
      const target = clamp(num(v.target, -1), -24, 0);
      const mode = pick(['Peak-aligned (worst case)', 'Uncorrelated RMS (realistic)'], str(v.sumMode, 'Uncorrelated RMS (realistic)'));
      const gains = levels.map((d) => Math.pow(10, d / 20));
      const peakSum = gains.reduce((a, b) => a + b, 0);
      const rmsSum = Math.sqrt(gains.reduce((a, b) => a + b * b, 0));
      const use = mode.indexOf('Peak') === 0 ? peakSum : rmsSum;
      const sumDb = 20 * Math.log10(use || 1);
      const trim = target - sumDb;
      const rows = levels.map((d, i) => row([String(i + 1), n2(d, 1), n2(gains[i], 3), n2(20 * Math.log10(gains[i] || 1), 1)], [6, 8, 10, 10]));
      const rate = clamp(num(v.rate, 48000), 8000, 384000);
      const bits = clamp(num(v.bits, 24), 8, 64);
      const dynamic = bits === 8 ? 48 : bits === 16 ? 96 : bits === 24 ? 144 : 288;
      return head('Audio Mixer') + '\n' +
        kv('Tracks', levels.length) + '\n' +
        kv('Summing mode', mode) + '\n' +
        kv('Session format', grp(rate, 0) + ' Hz, ' + bits + '-bit') + '\n\n' +
        sub('Per track') + '\n' +
        row(['#', 'dBFS', 'gain', 'lin dB'], [6, 8, 10, 10]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Sum') + '\n' +
        kv('Peak sum (all aligned)', n2(20 * Math.log10(peakSum || 1), 2) + ' dBFS') + '\n' +
        kv('RMS sum (uncorrelated)', n2(20 * Math.log10(rmsSum || 1), 2) + ' dBFS') + '\n' +
        kv('Working sum', n2(sumDb, 2) + ' dBFS') + '\n' +
        kv('Headroom before 0 dBFS', n2(-sumDb, 2) + ' dB') + '\n' +
        kv('Master trim to hit target', (trim >= 0 ? '+' : '') + n2(trim, 2) + ' dB') + '\n' +
        kv('Clipping risk', peakSum > 1 ? 'yes - aligned peaks reach +' + n2(20 * Math.log10(peakSum), 2) + ' dBFS' : 'no - even aligned peaks stay under 0 dBFS') + '\n' +
        kv('Limiter needed', peakSum > Math.pow(10, target / 20) ? 'yes, set ceiling at ' + n2(target, 1) + ' dBFS' : 'not required at this trim') + '\n\n' +
        sub('Delivery notes') + '\n' +
        kv('Usable dynamic range', 'about ' + dynamic + ' dB at ' + bits + '-bit') + '\n' +
        kv('Typical streaming target', '-14 LUFS integrated, -1 dBTP true peak') + '\n' +
        kv('Broadcast target', '-23 LUFS (EBU R128) or -24 LKFS (ATSC A/85)') + '\n' +
        kv('Track spacing', 'leave 3-6 dB between the loudest and quietest element') + '\n\n' +
        note('these numbers are conservative algebraic sums, not a loudness meter. Real programme material sums with partial correlation, so keep 3-6 dB of headroom on the master and check with a true-peak meter before export.');
    }
  });

  /* ================================================================== *
   * 16. Audio to Text Converter
   * ================================================================== */
  add({
    id: 'audio-to-text',
    name: 'Audio to Text Converter',
    group: 'Audio Tools',
    desc: 'Works out duration, transcript size and the exact normalisation command needed before speech-to-text.',
    fields: [
      X('file', 'File name', 'interview.mp3'),
      F('size', 'File size (MB)', 24),
      F('kbps', 'Bitrate (kbps)', 128),
      S('channels', 'Channels', ['Mono', 'Stereo'], 'Stereo'),
      F('wpm', 'Speaking rate (words/min)', 145)
    ],
    run(v) {
      const name = str(v.file, 'recording.mp3');
      const size = num(v.size, 0);
      const kbps = num(v.kbps, 128);
      if (!(size > 0) || !(kbps > 0)) {
        return head('Audio to Text Converter') + '\n' +
          'Enter the file size in MB and the encoded bitrate in kbps.\n' +
          'Duration = size x 8,192 / bitrate. Example: 24 MB at 128 kbps gives\n' +
          '24 x 8192 / 128 = 1536 s, about 25.6 minutes of audio.\n\n' +
          'This page plans the transcription locally; the actual speech-to-text\n' +
          'step needs a model or service, and the normalisation command below is\n' +
          'what every common engine expects.';
      }
      const ch = pick(['Mono', 'Stereo'], str(v.channels, 'Stereo')) === 'Mono' ? 1 : 2;
      const dur = (size * 8192) / kbps; // seconds
      const wpm = clamp(num(v.wpm, 145), 60, 300);
      const words = Math.round((dur / 60) * wpm);
      const tokens = Math.round(words * 1.35);
      const wav16k = dur * 16000 * 2; // mono 16-bit
      const chars = Math.round(words * 5.8);
      const pages = words / 500;
      const cost = (dur / 60) * 0.006;
      return head('Audio to Text Converter') + '\n' +
        kv('File', name) + '\n' +
        kv('Input size', n2(size, 2) + ' MiB at ' + n2(kbps, 0) + ' kbps, ' + ch + ' channel(s)') + '\n' +
        kv('Duration', n2(dur / 60, 1) + ' min (' + grp(dur, 0) + ' s)') + '\n' +
        kv('Audio data rate', n2(safeDiv(kbps, ch, kbps), 0) + ' kbps per channel') + '\n\n' +
        sub('Transcript estimate') + '\n' +
        kv('Word count', 'about ' + grp(words, 0) + ' words at ' + n2(wpm, 0) + ' wpm') + '\n' +
        kv('Character count', 'about ' + grp(chars, 0) + ' characters') + '\n' +
        kv('Model tokens', 'about ' + grp(tokens, 0) + ' tokens') + '\n' +
        kv('Pages at 500 words', n2(pages, 1) + ' pages') + '\n' +
        kv('Reading time', n2(words / 200, 1) + ' min at 200 wpm') + '\n\n' +
        sub('Pre-processing plan') + '\n' +
        kv('Mono 16 kHz WAV size', n2(wav16k / 1048576, 2) + ' MiB (uncompressed PCM)') + '\n' +
        kv('Disk for a 1 h file', n2(3600 * 16000 * 2 / 1048576, 1) + ' MiB mono 16k WAV') + '\n' +
        kv('Chunk length', 'split into 10-minute segments for streaming engines') + '\n' +
        kv('Segments', Math.max(1, Math.ceil(dur / 600)) + ' part(s) of up to 10 min') + '\n\n' +
        sub('Commands') + '\n' +
        'Normalise to what Whisper and most engines expect:\n' +
        '  ffmpeg -i "' + name + '" -ac 1 -ar 16000 -c:a pcm_s16le clean.wav\n' +
        'Split without losing sync:\n' +
        '  ffmpeg -i clean.wav -f segment -segment_time 600 -c copy part_%03d.wav\n' +
        'Find silence to trim dead air first:\n' +
        '  ffmpeg -i clean.wav -af silencedetect=noise=-35dB:d=1.2 -f null -\n\n' +
        sub('Accuracy tips') + '\n' +
        '  - keep the speaker within 30 cm of the mic, or use a headset\n' +
        '  - remove music beds: ffmpeg -af "afftdn=nf=-25" helps slightly\n' +
        '  - add a custom vocabulary list for names, places and product terms\n' +
        '  - budget about 1 minute of human review per 5 minutes of audio\n\n' +
        kv('Cloud transcription at $0.006/min', 'about $' + n2(cost, 2) + ' for this file') + '\n' +
        note('timings assume constant bitrate. VBR MP3 files commonly differ by 5-10%, so trust the duration shown by ffprobe if precision matters.');
    }
  });

  /* ================================================================== *
   * 17. Binaural Beats Generator
   * ================================================================== */
  add({
    id: 'binaural-beats-generator',
    name: 'Binaural Beats Generator',
    group: 'Audio Tools',
    desc: 'Sets the left/right carrier frequencies for a chosen beat, names the EEG band and sizes the output file.',
    fields: [
      F('carrier', 'Carrier frequency (Hz)', 200),
      F('beat', 'Beat frequency (Hz)', 10),
      F('minutes', 'Duration (minutes)', 15),
      S('rate', 'Sample rate (Hz)', ['44100', '48000'], '44100')
    ],
    run(v) {
      const carrier = clamp(num(v.carrier, 200), 20, 1500);
      const beat = clamp(num(v.beat, 10), 0.1, 60);
      const minutes = clamp(num(v.minutes, 15), 0.5, 240);
      const rate = parseInt(pick(['44100', '48000'], str(v.rate, '44100')), 10);
      const left = carrier - beat / 2;
      const right = carrier + beat / 2;
      const band = beat < 4 ? 'delta (deep sleep, 0.5-4 Hz)' : beat < 8 ? 'theta (drowsy, meditation, 4-8 Hz)' : beat < 13 ? 'alpha (relaxed, eyes closed, 8-13 Hz)' : beat < 30 ? 'beta (alert, active thinking, 13-30 Hz)' : 'gamma (high arousal, 30+ Hz)';
      const secs = minutes * 60;
      const bytes = secs * rate * 2 * 2; // 16-bit stereo
      const samples = Math.round(secs * rate);
      const beatPeriod = 1 / beat;
      const diffCents = 1200 * Math.log2(right / left);
      return head('Binaural Beats Generator') + '\n' +
        kv('Carrier', n2(carrier, 2) + ' Hz') + '\n' +
        kv('Beat', n2(beat, 3) + ' Hz') + '\n' +
        kv('Left ear', n2(left, 3) + ' Hz') + '\n' +
        kv('Right ear', n2(right, 3) + ' Hz') + '\n' +
        kv('Perceived beat', n2(right - left, 3) + ' Hz, one pulse every ' + n2(beatPeriod, 3) + ' s') + '\n' +
        kv('Band', band) + '\n' +
        kv('Interval size', n2(diffCents, 1) + ' cents between ears') + '\n\n' +
        sub('Render plan') + '\n' +
        kv('Duration', n2(minutes, 2) + ' min (' + n2(secs, 0) + ' s)') + '\n' +
        kv('Sample rate', grp(rate, 0) + ' Hz, 16-bit stereo') + '\n' +
        kv('Sample count', grp(samples, 0) + ' per channel') + '\n' +
        kv('Uncompressed size', n2(bytes / 1048576, 2) + ' MiB WAV') + '\n' +
        kv('MP3 192 kbps size', n2((secs * 192000) / 8 / 1048576, 2) + ' MiB') + '\n' +
        kv('Fade in / out', '5 s each to avoid clicks') + '\n\n' +
        sub('Make it with SoX') + '\n' +
        '  sox -n -r ' + rate + ' -c 2 left.wav synth ' + n2(secs, 0) + ' sine ' + n2(left, 3) + ' fade 5 ' + n2(secs, 0) + ' 5\n' +
        '  sox -n -r ' + rate + ' -c 2 right.wav synth ' + n2(secs, 0) + ' sine ' + n2(right, 3) + ' fade 5 ' + n2(secs, 0) + ' 5\n' +
        '  # then merge as separate channels:\n' +
        '  sox -M left.wav right.wav binaural.wav\n\n' +
        sub('Make it with FFmpeg') + '\n' +
        '  ffmpeg -f lavfi -i "sine=frequency=' + n2(left, 3) + ':duration=' + n2(secs, 0) + '" ' + BS + '\n' +
        '         -f lavfi -i "sine=frequency=' + n2(right, 3) + ':duration=' + n2(secs, 0) + '" ' + BS + '\n' +
        '         -filter_complex "[0:a][1:a]amerge=inputs=2[a]" -map "[a]" binaural.wav\n\n' +
        sub('Headphone checks') + '\n' +
        '  - headphones are required: the beat is created inside the head, not by the speakers\n' +
        '  - keep the level conversational (about 50-60 dB SPL) for the whole session\n' +
        '  - if the carrier ticks, raise it or add a 1 kHz low-pass on each channel\n' +
        '  - test at 5 minutes first; stop if you feel dizzy or get a headache\n\n' +
        note('EEG entrainment from binaural beats is a small, mixed research effect. Treat this as a tone generator with a documented frequency plan, not as a medical treatment.');
    }
  });

  /* ================================================================== *
   * 18. Chord Progression Generator
   * ================================================================== */
  const NOTE_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const SCALES = {
    major: { name: 'Major (Ionian)', steps: [0, 2, 4, 5, 7, 9, 11] },
    minor: { name: 'Natural minor (Aeolian)', steps: [0, 2, 3, 5, 7, 8, 10] },
    dorian: { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
    mixolydian: { name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10] },
    harmonicMinor: { name: 'Harmonic minor', steps: [0, 2, 3, 5, 7, 8, 11] }
  };
  const keyRootPc = (label) => {
    const m = /^([A-G])([#b]?)/.exec(String(label || 'C'));
    if (!m) return 0;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
    return ((base + acc) % 12 + 12) % 12;
  };
  const diatonicTriads = (steps) => {
    const out = [];
    for (let i = 0; i < 7; i += 1) {
      const root = steps[i];
      const third = (steps[(i + 2) % 7] - root + 12) % 12;
      const fifth = (steps[(i + 4) % 7] - root + 12) % 12;
      let quality = '';
      if (third === 3 && fifth === 6) quality = 'dim';
      else if (third === 4 && fifth === 7) quality = '';
      else if (third === 3 && fifth === 7) quality = 'm';
      else if (third === 4 && fifth === 8) quality = 'aug';
      else if (third === 5 && fifth === 7) quality = 'sus4';
      else if (third === 2 && fifth === 7) quality = 'sus2';
      else quality = '?';
      out.push({ degree: i, quality });
    }
    return out;
  };
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const rnd = (seed) => {
    let s = Math.abs(Math.floor(num(seed, 1))) % 233280 || 1;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  };
  add({
    id: 'chord-progression-generator',
    name: 'Chord Progression Generator',
    group: 'Audio Tools',
    desc: 'Builds a diatonic chord progression in a chosen key and scale, with roman numerals, notes and harmonic function.',
    fields: [
      S('key', 'Key', ['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'F#', 'C#'], 'A'),
      S('scale', 'Scale', ['Major (Ionian)', 'Natural minor (Aeolian)', 'Dorian', 'Mixolydian', 'Harmonic minor'], 'Natural minor (Aeolian)'),
      S('style', 'Style template', ['Pop loop', 'Ballad', 'Blues turnaround', 'Cinematic', 'Jazz ii-V-I'], 'Pop loop'),
      S('length', 'Chords', ['4', '8'], '4'),
      F('seed', 'Variation seed (any number)', 7)
    ],
    run(v) {
      const key = pick(['C', 'G', 'D', 'A', 'E', 'B', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'F#', 'C#'], str(v.key, 'A'));
      const scaleLabel = pick(['Major (Ionian)', 'Natural minor (Aeolian)', 'Dorian', 'Mixolydian', 'Harmonic minor'], str(v.scale, 'Natural minor (Aeolian)'));
      const scaleKey = scaleLabel.indexOf('Major') === 0 ? 'major' : scaleLabel.indexOf('Natural') === 0 ? 'minor' : scaleLabel.indexOf('Dorian') === 0 ? 'dorian' : scaleLabel.indexOf('Mixolydian') === 0 ? 'mixolydian' : 'harmonicMinor';
      const style = pick(['Pop loop', 'Ballad', 'Blues turnaround', 'Cinematic', 'Jazz ii-V-I'], str(v.style, 'Pop loop'));
      const len = parseInt(pick(['4', '8'], str(v.length, '4')), 10);
      const rand = rnd(v.seed);
      const root = keyRootPc(key);
      const sc = SCALES[scaleKey];
      const triads = diatonicTriads(sc.steps);
      const minorKey = triads[0].quality === 'm'; // the tonic triad decides major or minor
      const templates = {
        'Pop loop': [[0, 4, 5, 3], [0, 5, 3, 4], [5, 3, 0, 4], [0, 3, 4, 4]],
        Ballad: [[0, 3, 5, 4], [5, 3, 0, 4], [0, 5, 3, 4], [3, 4, 0, 0]],
        'Blues turnaround': [[0, 3, 0, 4], [0, 4, 0, 3], [0, 3, 4, 0], [1, 4, 0, 0]],
        Cinematic: [[0, 5, 2, 4], [5, 3, 0, 4], [0, 2, 5, 4], [3, 6, 0, 4]],
        'Jazz ii-V-I': [[1, 4, 0, 5], [1, 4, 0, 3], [1, 4, 0, 0], [1, 4, 0, 4]]
      };
      const base = (templates[style] || templates['Pop loop'])[Math.floor(rand() * 4) % 4];
      const seq = [];
      for (let i = 0; i < len; i += 1) seq.push(base[i % base.length]);
      const chordName = (deg, seventh) => {
        const d = triads[deg];
        const pc = (root + sc.steps[deg]) % 12;
        return NOTE_SHARP[pc] + d.quality + (seventh ? '7' : '');
      };
      const chordNotes = (deg, seventh) => {
        const idx = [deg, (deg + 2) % 7, (deg + 4) % 7];
        if (seventh) idx.push((deg + 6) % 7);
        return idx.map((i) => {
          const steps = sc.steps[i];
          const oct = i < deg ? 12 : 0;
          return NOTE_SHARP[(root + steps + oct) % 12];
        }).join('-');
      };
      const romanFor = (deg) => {
        const q = triads[deg].quality;
        const r = ROMAN[deg];
        if (q === 'm') return r.toLowerCase();
        if (q === 'dim') return r.toLowerCase() + '\u00b0';
        if (q === 'aug') return r + '+';
        return r;
      };
      const fnFor = (deg) => {
        if (deg === 0) return 'tonic - home, rest point';
        if (deg === 3) return 'subdominant - lift away from home';
        if (deg === 4) return 'dominant - tension, pulls to tonic';
        if (deg === 5) return 'submediant - relative minor colour';
        if (deg === 1) return 'supertonic - often leads to dominant';
        if (deg === 2) return 'mediant - soft, ambiguous';
        return 'leading tone - strong pull upward';
      };
      const rows = seq.map((d, i) => row([String(i + 1), chordName(d, false), romanFor(d), chordNotes(d, false)], [4, 10, 6, 16]));
      const midi = seq.map((d) => 36 + ((root + sc.steps[d]) % 12));
      const seventh = style === 'Jazz ii-V-I' || style === 'Blues turnaround';
      return head('Chord Progression Generator') + '\n' +
        kv('Key', key + ' ' + sc.name) + '\n' +
        kv('Style', style) + '\n' +
        kv('Length', len + ' chords, about ' + len + ' bars in 4/4') + '\n' +
        kv('Scale notes', sc.steps.map((s) => NOTE_SHARP[(root + s) % 12]).join(' - ')) + '\n\n' +
        sub('Progression') + '\n' +
        row(['#', 'chord', 'roman', 'notes'], [4, 10, 6, 16]) + '\n' +
        row(['-', '-----', '-----', '-----'], [4, 10, 6, 16]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Chord function') + '\n' +
        seq.filter((d, i) => seq.indexOf(d) === i).map((d) => '  ' + romanFor(d) + ' (' + chordName(d, seventh) + '): ' + fnFor(d)).join('\n') + '\n\n' +
        sub('Voicing and rhythm') + '\n' +
        kv('Suggested voicing', 'root in the bass, 3rd and 7th in the middle, colour tone on top') + '\n' +
        kv('Rhythm', style === 'Ballad' ? 'whole notes, arpeggiate the top three voices' : style === 'Jazz ii-V-I' ? 'bossa or swung 8ths, one chord per bar' : 'one chord per bar, light syncopation on beat 2 and 4') + '\n' +
        kv('Bass movement', midi.map((m) => NOTE_SHARP[m % 12] + (Math.floor(m / 12) - 1)).join(' -> ')) + '\n' +
        kv('Seventh chords', seventh ? 'yes - use the 7th on ii, V and I' : 'optional - add 7ths to the V chord for lift') + '\n\n' +
        sub('Next steps') + '\n' +
        '  - try the ' + (minorKey ? 'relative major (three semitones up)' : 'relative minor (three semitones down)') + ' for the bridge\n' +
        '  - swap chord 3 for the parallel ' + (minorKey ? 'major to brighten the loop' : 'minor to darken the loop') + '\n' +
        '  - keep the seed to reproduce this exact progression\n\n' +
        note('diatonic triads only; borrowed chords, secondary dominants and modal interchange are deliberately left out so the progression stays inside the key you chose.');
    }
  });

  /* ================================================================== *
   * 19. Guitar Chord Chart
   * ================================================================== */
  const CHORD_TYPES = {
    'Major': [0, 4, 7],
    'Minor': [0, 3, 7],
    'Dominant 7': [0, 4, 7, 10],
    'Major 7': [0, 4, 7, 11],
    'Minor 7': [0, 3, 7, 10],
    'Diminished': [0, 3, 6],
    'Augmented': [0, 4, 8],
    'Sus2': [0, 2, 7],
    'Sus4': [0, 5, 7],
    '6': [0, 4, 7, 9],
    'Minor 6': [0, 3, 7, 9],
    'Add9': [0, 4, 7, 2],
    '9': [0, 4, 7, 10, 2],
    'Diminished 7': [0, 3, 6, 9],
    'Half-diminished': [0, 3, 6, 10]
  };
  const TUNINGS = {
    'Standard E A D G B E': { notes: [40, 45, 50, 55, 59, 64], names: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
    'Drop D': { notes: [38, 45, 50, 55, 59, 64], names: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
    'DADGAD': { notes: [38, 45, 50, 55, 57, 62], names: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'] },
    'Open G': { notes: [38, 43, 50, 55, 59, 62], names: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'] },
    'Open E': { notes: [40, 47, 52, 56, 59, 64], names: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'] },
    'Bass (4 string)': { notes: [28, 33, 38, 43], names: ['E1', 'A1', 'D2', 'G2'] },
    'Ukulele GCEA': { notes: [67, 60, 64, 69], names: ['G4', 'C4', 'E4', 'A4'] }
  };
  add({
    id: 'guitar-chord-chart',
    name: 'Guitar Chord Chart',
    group: 'Audio Tools',
    desc: 'Maps every chord tone on the fretboard for a chosen root, chord type and tuning, with notes and intervals listed.',
    fields: [
      S('root', 'Root note', ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], 'E'),
      S('type', 'Chord type', Object.keys(CHORD_TYPES), 'Minor'),
      S('tuning', 'Tuning', Object.keys(TUNINGS), 'Standard E A D G B E'),
      F('fretSpan', 'Frets to map', 12)
    ],
    run(v) {
      const rootName = pick(NOTE_SHARP, str(v.root, 'E'));
      const rootPc = NOTE_SHARP.indexOf(rootName);
      const typeName = pick(Object.keys(CHORD_TYPES), str(v.type, 'Minor'));
      const tuneName = pick(Object.keys(TUNINGS), str(v.tuning, 'Standard E A D G B E'));
      const span = clamp(num(v.fretSpan, 12), 5, 15);
      const tune = TUNINGS[tuneName];
      const iv = CHORD_TYPES[typeName];
      const pcs = iv.map((x) => (rootPc + x) % 12);
      const noteNames = pcs.map((pc) => NOTE_SHARP[pc]);
      const lines = tune.notes.map((open, i) => {
        const hits = [];
        for (let f = 0; f <= span; f += 1) {
          const pc = (open + f) % 12;
          if (pcs.indexOf(pc) >= 0) hits.push(f === 0 ? '0' : String(f));
        }
        return row(['String ' + (tune.notes.length - i) + ' (' + tune.names[i] + ')', hits.length ? hits.join(', ') : 'none in this span'], [24, 40]);
      });
      const openCheck = tune.notes.map((open, i) => {
        const pc = open % 12;
        const ix = pcs.indexOf(pc);
        return { s: tune.notes.length - i, name: tune.names[i], role: ix < 0 ? 'x (mute)' : iv[ix] === 0 ? 'R' : iv[ix] === 2 ? 'S2' : iv[ix] === 3 ? 'b3' : iv[ix] === 4 ? '3' : iv[ix] === 5 ? 'S4' : iv[ix] === 6 ? 'b5' : iv[ix] === 7 ? '5' : iv[ix] === 8 ? '#5' : iv[ix] === 9 ? '6' : iv[ix] === 10 ? 'b7' : '7' };
      });
      const shape = openCheck.map((o) => o.role === 'x (mute)' ? 'x' : o.role === 'R' ? 'R' : o.role).join(' ');
      return head('Guitar Chord Chart') + '\n' +
        kv('Chord', rootName + ' ' + typeName.toLowerCase()) + '\n' +
        kv('Notes', noteNames.join(' - ')) + '\n' +
        kv('Intervals from root', iv.map((x) => x + ' st').join(', ')) + '\n' +
        kv('Pitch classes', pcs.join(', ') + ' (C = 0)') + '\n' +
        kv('Tuning', tuneName) + '\n\n' +
        sub('Chord tones per string (fret numbers)') + '\n' + lines.join('\n') + '\n\n' +
        sub('Open position roles') + '\n' +
        row(['str', 'open', 'role'], [5, 8, 12]) + '\n' +
        openCheck.map((o) => row([String(o.s), o.name, o.role], [5, 8, 12])).join('\n') + '\n' +
        kv('Open shape', shape) + '\n\n' +
        sub('Where to play it') + '\n' +
        '  - root on string 6 at fret ' + (((rootPc - (tune.notes[0] % 12)) + 12) % 12) + ' (barre chord shape)\n' +
        '  - root on string 5 at fret ' + (((rootPc - (tune.notes[1] % 12)) + 12) % 12) + ' (A-shape barre)\n' +
        '  - root on string 1 at fret ' + (((rootPc - (tune.notes[tune.notes.length - 1] % 12)) + 120) % 12) + ' (high voicing)\n\n' +
        kv('Fingering tip', typeName === 'Major' || typeName === 'Minor' ? 'use the CAGED shape that falls lowest on the neck, then shift it' : 'drop the 5th before dropping the 3rd or 7th when a stretch is too wide') + '\n' +
        kv('Muted strings', 'check with a downstroke and a slow upstroke before adding distortion') + '\n\n' +
        note('positions are computed from the tuning, not from a shape photo. Any fret that carries a chord tone is listed, so several of them are alternative voicings rather than one fingering.');
    }
  });

  /* ================================================================== *
   * 20. Guitar Tuner
   * ================================================================== */
  add({
    id: 'guitar-tuner',
    name: 'Guitar Tuner',
    group: 'Audio Tools',
    desc: 'Lists target frequencies and cents tolerances for each string of a chosen tuning against a reference pitch.',
    fields: [
      S('tuning', 'Tuning', ['Standard E A D G B E', 'Drop D', 'DADGAD', 'Open G', 'Open E', 'Bass (4 string)', 'Ukulele GCEA'], 'Standard E A D G B E'),
      F('ref', 'Reference A4 (Hz)', 440),
      F('tolerance', 'Acceptable detune (cents)', 5)
    ],
    run(v) {
      const tuneName = pick(Object.keys(TUNINGS), str(v.tuning, 'Standard E A D G B E'));
      const ref = clamp(num(v.ref, 440), 400, 480);
      const tol = clamp(num(v.tolerance, 5), 1, 50);
      const tune = TUNINGS[tuneName];
      const freqOf = (midi) => ref * Math.pow(2, (midi - 69) / 12);
      const nStr = tune.notes.length;
      const rows = tune.notes.map((midi, i) => {
        const f = freqOf(midi);
        const lo = f * Math.pow(2, -tol / 1200);
        const hi = f * Math.pow(2, tol / 1200);
        // string 1 is the thinnest, highest-pitched string
        return row(['String ' + (nStr - i), tune.names[i], n2(f, 2), n2(lo, 2) + ' - ' + n2(hi, 2)], [10, 8, 10, 16]);
      }).reverse();
      const centsTable = tol >= 3 ? [Math.max(1, Math.round(tol / 4)), Math.round(tol / 2), Math.round(tol)].map((c) => {
        const f0 = freqOf(tune.notes[0]);
        return row(['+' + c + ' c', n2(f0 * Math.pow(2, c / 1200), 2), '-' + c + ' c', n2(f0 * Math.pow(2, -c / 1200), 2)], [9, 10, 9, 10]);
      }).join('\n') : '  tolerance too small for a cents table';
      return head('Guitar Tuner') + '\n' +
        kv('Tuning', tuneName) + '\n' +
        kv('Reference', 'A4 = ' + n2(ref, 2) + ' Hz (12-tone equal temperament)') + '\n' +
        kv('Accept in tune', 'within +/- ' + n2(tol, 0) + ' cents') + '\n\n' +
        sub('Target pitches') + '\n' +
        row(['string', 'note', 'Hz', 'accept'], [10, 8, 10, 16]) + '\n' +
        row(['------', '----', '--', '------'], [10, 8, 10, 16]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('How to tune') + '\n' +
        '  1. Mute the other strings and pluck close to the bridge for a stable pitch\n' +
        '  2. Bring the string up to pitch from below so the gear teeth settle\n' +
        '  3. Check the 12th fret harmonic: it should match the open string exactly\n' +
        '  4. Stretch new strings and retune twice before a session\n' +
        '  5. Slight flatting on the wound strings (about 2 cents) often sounds better\n\n' +
        sub('Cents to Hz on the lowest string') + '\n' + centsTable + '\n\n' +
        sub('Reference tones') + '\n' +
        tune.notes.map((m, i) => '  ' + tune.names[i] + ': ' + n2(freqOf(m), 2) + ' Hz').join('\n') + '\n\n' +
        note('a phone mic picks up room noise and the body resonance, so trust the 12th-fret harmonic check more than a single pluck. If the whole guitar is sharp after tuning to a keyboard, set A4 to the keyboard value instead of 440.');
    }
  });

  /* ================================================================== *
   * 21. Mic Test
   * ================================================================== */
  add({
    id: 'mic-test',
    name: 'Mic Test',
    group: 'Audio Tools',
    desc: 'Plans a microphone check: buffer latency, block size, target levels and the exact recording/analysis commands.',
    fields: [
      S('rate', 'Sample rate (Hz)', ['44100', '48000', '96000'], '48000'),
      F('buffer', 'Buffer size (samples)', 256),
      S('os', 'Platform', ['Windows (WASAPI)', 'macOS (Core Audio)', 'Linux (ALSA/PulseAudio)'], 'Windows (WASAPI)'),
      F('target', 'Target speech level (dBFS peak)', -12)
    ],
    run(v) {
      const rate = parseInt(pick(['44100', '48000', '96000'], str(v.rate, '48000')), 10);
      const buf = clamp(num(v.buffer, 256), 16, 8192);
      const os = pick(['Windows (WASAPI)', 'macOS (Core Audio)', 'Linux (ALSA/PulseAudio)'], str(v.os, 'Windows (WASAPI)'));
      const target = clamp(num(v.target, -12), -40, -1);
      const ioLatency = (buf / rate) * 1000;
      const roundTrip = ioLatency * 2 + (os === 'Windows (WASAPI)' ? 12 : os === 'macOS (Core Audio)' ? 5 : 8);
      const safety = (os === 'Windows (WASAPI)' ? 1.5 : 1.2);
      const safeBuf = Math.ceil((roundTrip * safety / 1000) * rate / 128) * 128;
      return head('Mic Test Planner') + '\n' +
        kv('Input format', grp(rate, 0) + ' Hz, ' + buf + '-sample buffer') + '\n' +
        kv('Platform', os) + '\n\n' +
        sub('Latency budget') + '\n' +
        kv('One buffer', n2(ioLatency, 2) + ' ms') + '\n' +
        kv('Estimated round trip', n2(roundTrip, 1) + ' ms') + '\n' +
        kv('Suggested safe buffer', safeBuf + ' samples (' + n2((safeBuf / rate) * 1000, 2) + ' ms)') + '\n' +
        kv('Block size in bytes', grp(buf * 4, 0) + ' B at 32-bit float mono') + '\n' +
        kv('Verdict', roundTrip < 12 ? 'good for live monitoring' : roundTrip < 25 ? 'usable with headphones only' : 'too slow for live monitoring - raise nothing, lower the buffer') + '\n\n' +
        sub('Level targets') + '\n' +
        kv('Speech peaks', n2(target, 0) + ' dBFS (headroom for plosives)') + '\n' +
        kv('Average speech', n2(target - 18, 0) + ' dBFS RMS') + '\n' +
        kv('Noise floor goal', 'below -60 dBFS in a quiet room') + '\n' +
        kv('Clipping', 'never above -3 dBFS on any sample') + '\n\n' +
        sub('Record a 10-second check') + '\n' +
        '  ffmpeg -f ' + (os === 'Windows (WASAPI)' ? 'dshow -i audio="Microphone"' : os === 'macOS (Core Audio)' ? 'avfoundation -i ":0"' : 'alsa -i default') + ' -t 10 -ar ' + rate + ' -ac 1 mic-test.wav\n' +
        '  sox mic-test.wav -n stat 2>&1 | head -20\n' +
        '  ffmpeg -i mic-test.wav -af astats=metadata=1:reset=0 -f null - 2>&1 | grep -E "RMS|Peak"\n\n' +
        sub('What to listen for') + '\n' +
        '  - hiss with the room silent -> gain too high or a noisy USB port\n' +
        '  - hum at 50/60 Hz -> ground loop, try another USB port or a DI box\n' +
        '  - boxy sound -> move 15-20 cm off-axis and 10 cm further from the wall\n' +
        '  - plosives on p and b -> add a pop filter 5 cm in front\n' +
        '  - level jumping -> disable automatic gain control in the OS settings\n\n' +
        note('this page cannot capture audio in the browser sandbox. It computes the timing and level plan and prints commands you can run locally, so the numbers are honest about where the recording happens.');
    }
  });

  /* ================================================================== *
   * 22. MP3 Reverser
   * ================================================================== */
  add({
    id: 'mp3-reverser',
    name: 'MP3 Reverser',
    group: 'Audio Tools',
    desc: 'Works out the buffer size a reversed MP3 render needs and prints the exact FFmpeg two-step commands.',
    fields: [
      F('minutes', 'Length (minutes)', 3.5),
      F('kbps', 'Bitrate (kbps)', 192),
      S('rate', 'Sample rate (Hz)', ['44100', '48000'], '44100'),
      S('channels', 'Channels', ['Stereo', 'Mono'], 'Stereo')
    ],
    run(v) {
      const mins = num(v.minutes, 0);
      const kbps = clamp(num(v.kbps, 192), 32, 320);
      const rate = parseInt(pick(['44100', '48000'], str(v.rate, '44100')), 10);
      const ch = pick(['Stereo', 'Mono'], str(v.channels, 'Stereo')) === 'Mono' ? 1 : 2;
      if (!(mins > 0)) {
        return head('MP3 Reverser') + '\n' +
          'Enter the clip length in minutes (for example 3.5).\n' +
          'Reversing buffers the whole decoded file in memory first, so the length\n' +
          'decides the RAM the render needs.';
      }
      const secs = mins * 60;
      const pcm = secs * rate * ch * 2;
      const floatBuf = secs * rate * ch * 4;
      const mp3 = (secs * kbps * 1000) / 8;
      const samples = Math.round(secs * rate);
      return head('MP3 Reverser') + '\n' +
        kv('Clip length', n2(mins, 2) + ' min (' + n2(secs, 1) + ' s)') + '\n' +
        kv('Format', grp(rate, 0) + ' Hz, ' + ch + ' channel(s), ' + kbps + ' kbps MP3') + '\n' +
        kv('Decoded PCM (16-bit)', n2(pcm / 1048576, 2) + ' MiB') + '\n' +
        kv('Filter memory (float)', n2(floatBuf / 1048576, 2) + ' MiB') + '\n' +
        kv('Output MP3 size', n2(mp3 / 1048576, 2) + ' MiB') + '\n' +
        kv('Samples to reverse', grp(samples, 0)) + '\n\n' +
        sub('Command - reverse the whole file') + '\n' +
        '  ffmpeg -i input.mp3 -af "areverse" -c:a libmp3lame -b:a ' + kbps + 'k reversed.mp3\n' +
        '  # areverse holds the entire stream in memory; anything over ~15 minutes\n' +
        '  # is safer through a lossless intermediate:\n' +
        '  ffmpeg -i input.mp3 -c:a pcm_s16le temp.wav\n' +
        '  ffmpeg -i temp.wav -af "areverse" -c:a libmp3lame -b:a ' + kbps + 'k reversed.mp3\n\n' +
        sub('Command - reverse only the last 8 seconds') + '\n' +
        '  ffmpeg -i input.mp3 -filter_complex ' + BS + '\n' +
        '    "[0:a]atrim=0:' + n2(Math.max(0, secs - 8), 2) + ',asetpts=N/SR/TB[a];[0:a]atrim=' + n2(Math.max(0, secs - 8), 2) + ',areverse[b];[a][b]concat=n=2:v=0:a=1" ' + BS + '\n' +
        '    -c:a libmp3lame -b:a ' + kbps + 'k tail-reversed.mp3\n\n' +
        sub('Keep it clean') + '\n' +
        '  - add 10 ms fades or the reversed start will pop\n' +
        '  - copy ID3 tags across: -map_metadata 0 -id3v2_version 3\n' +
        '  - gapless MP3 never quite reverses to the same length; expect 0-50 ms drift\n' +
        '  - check the reversed drum transients land a hair early, not late\n\n' +
        note('this page computes the plan and the commands only. The audio itself is decoded, reversed and re-encoded by FFmpeg on your machine, which keeps the original file private.');
    }
  });

  /* ================================================================== *
   * 23. Music BPM Tapper
   * ================================================================== */
  add({
    id: 'music-bpm-tapper',
    name: 'Music BPM Tapper',
    group: 'Audio Tools',
    desc: 'Turns tap intervals into BPM with a consistency check, half/double time and note-division delay times.',
    fields: [
      TA('taps', 'Intervals between taps in ms (or 8 tap times)', '500, 498, 502, 505, 497, 501, 499'),
      F('beats', 'Beats per bar', 4),
      S('mode', 'Input type', ['Intervals (ms)', 'Tap timestamps (ms)'], 'Intervals (ms)')
    ],
    run(v) {
      const raw = numList(str(v.taps, '500, 498, 502'));
      const beats = clamp(num(v.beats, 4), 1, 16);
      const mode = pick(['Intervals (ms)', 'Tap timestamps (ms)'], str(v.mode, 'Intervals (ms)'));
      if (raw.length < 2) {
        return head('Music BPM Tapper') + '\n' +
          'Enter at least two numbers, either:\n' +
          '  - intervals in milliseconds between taps: 500, 498, 502, 505\n' +
          '  - or the tap timestamps themselves, in ms, in the second input mode\n' +
          'BPM = 60,000 / mean interval. A 500 ms interval is exactly 120 BPM.';
      }
      let intervals;
      if (mode.indexOf('timestamps') >= 0 || mode.indexOf('Tap timestamps') >= 0) {
        const ts = raw.slice().sort((a, b) => a - b);
        intervals = [];
        for (let i = 1; i < ts.length; i += 1) intervals.push(ts[i] - ts[i - 1]);
      } else {
        intervals = raw.filter((x) => x > 0 && x < 10000);
      }
      if (!intervals.length) {
        return head('Music BPM Tapper') + '\n' +
          'No usable intervals found. Each interval must be between 1 and 10,000 ms\n' +
          '(that is 6 to 60,000 BPM). Check the separators - commas, spaces or lines.';
      }
      const sorted = intervals.slice().sort((a, b) => a - b);
      const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      const sd = Math.sqrt(intervals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / intervals.length);
      const bpm = 60000 / mean;
      const bpmMed = 60000 / median;
      const cv = safeDiv(sd, mean, 0);
      const conf = clamp(1 - cv * 4, 0, 1);
      const div = (mult) => (60000 / bpm) * mult;
      const rows = [
        ['1/1 whole', 4, div(4)],
        ['1/2 half', 2, div(2)],
        ['1/4 quarter (beat)', 1, div(1)],
        ['1/8 eighth', 0.5, div(0.5)],
        ['1/16 sixteenth', 0.25, div(0.25)],
        ['1/8 dotted', 0.75, div(0.75)],
        ['1/8 triplet', 1 / 3, div(1 / 3)],
        ['1/4 delay (dotted 8th)', 0.75, div(0.75)]
      ].map((r) => row([r[0], n2(r[2], 1) + ' ms', n2(1000 / r[2], 3) + ' Hz'], [24, 12, 12]));
      return head('Music BPM Tapper') + '\n' +
        kv('Taps used', intervals.length + ' interval(s)') + '\n' +
        kv('BPM (mean)', n2(bpm, 2)) + '\n' +
        kv('BPM (median)', n2(bpmMed, 2)) + '\n' +
        kv('Mean interval', n2(mean, 1) + ' ms') + '\n' +
        kv('Std deviation', n2(sd, 1) + ' ms') + '\n' +
        kv('Consistency', bar(conf, 20) + '  ' + pct(conf, 0)) + '\n' +
        kv('Rounded tempo', n2(Math.round(bpm), 0) + ' BPM') + '\n' +
        kv('Half / double', n2(bpm / 2, 1) + ' / ' + n2(bpm * 2, 1) + ' BPM') + '\n' +
        kv('Bar length', n2((60 / bpm) * beats, 2) + ' s at ' + beats + '/4') + '\n' +
        kv('Bars per minute', n2(bpm / beats, 2)) + '\n\n' +
        sub('Note values and delay times') + '\n' +
        row(['division', 'time', 'rate'], [24, 12, 12]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Reading the result') + '\n' +
        (conf > 0.85 ? '  - very steady tapping; the mean is a solid tempo\n' : conf > 0.6 ? '  - mostly steady; tap 8 more beats to confirm\n' : '  - uneven taps; tap on the kick and snare only, then retry\n') +
        kv('Tempo name', bpm < 60 ? 'largo / adagio' : bpm < 76 ? 'adagio' : bpm < 108 ? 'andante' : bpm < 120 ? 'moderato' : bpm < 156 ? 'allegro' : 'presto') + '\n' +
        kv('Typical genre', bpm < 70 ? 'ballad, downtempo' : bpm < 100 ? 'hip hop, reggae' : bpm < 130 ? 'house, pop' : bpm < 160 ? 'drum and bass half-time' : 'techno, hardcore') + '\n\n' +
        note('tap along to the snare or the kick, not to the hi-hat, or you will lock onto double time. Metronomes and DAWs often round a tapped 119.6 to 120, so check the rounded value against the grid before committing.');
    }
  });

  /* ================================================================== *
   * 24. Music Key Transposer
   * ================================================================== */
  const CHORD_RE = /^([A-G][#b]?)([^\/]*)(?:\/([A-G][#b]?))?$/;
  const transposeNote = (note, semis, preferFlat) => {
    const m = /^([A-G])([#b]?)/.exec(note);
    if (!m) return note;
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
    const pc = ((base + acc + semis) % 12 + 12) % 12;
    const sharpNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const flatNames = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    return (preferFlat ? flatNames : sharpNames)[pc];
  };
  const FLAT_KEYS = ['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm'];
  add({
    id: 'music-key-transposer',
    name: 'Music Key Transposer',
    group: 'Audio Tools',
    desc: 'Transposes a chord list between keys, shows the semitone shift, roman numerals and a guitar capo position.',
    fields: [
      S('from', 'Original key', ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Am', 'Em', 'Bm', 'F#m', 'Cm', 'Gm', 'Dm'], 'Am'),
      S('to', 'New key', ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Am', 'Em', 'Bm', 'F#m', 'Cm', 'Gm', 'Dm'], 'Cm'),
      TA('chords', 'Chords (space or comma separated)', 'Am F C G Am F G E7'),
      S('instrument', 'Instrument view', ['Guitar', 'Ukulele', 'Piano'], 'Guitar')
    ],
    run(v) {
      const fromKey = pick(['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Am', 'Em', 'Bm', 'F#m', 'Cm', 'Gm', 'Dm'], str(v.from, 'Am'));
      const toKey = pick(['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Am', 'Em', 'Bm', 'F#m', 'Cm', 'Gm', 'Dm'], str(v.to, 'Cm'));
      const list = str(v.chords, '').split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
      if (!list.length) {
        return head('Music Key Transposer') + '\n' +
          'Enter the chords you want to transpose, separated by spaces or commas:\n' +
          '  Am F C G\n' +
          'Slash chords such as C/E and extensions such as Fmaj7 and Bb7 work too.';
      }
      const fromPc = keyRootPc(fromKey.replace(/m$/, ''));
      const toPc = keyRootPc(toKey.replace(/m$/, ''));
      const semis = ((toPc - fromPc) % 12 + 12) % 12;
      const preferFlat = FLAT_KEYS.indexOf(toKey) >= 0;
      const out = [];
      const skipped = [];
      list.forEach((tok) => {
        const m = CHORD_RE.exec(tok);
        if (!m) {
          skipped.push(tok);
          return;
        }
        const root = transposeNote(m[1], semis, preferFlat);
        const bass = m[3] ? '/' + transposeNote(m[3], semis, preferFlat) : '';
        out.push({ from: tok, to: root + m[2] + bass });
      });
      if (!out.length) {
        return head('Music Key Transposer') + '\n' +
          'None of the entries looked like a chord symbol. Use a root note A-G with\n' +
          'an optional accidental and quality: C, F#m, Bb7, Am7, G/B, Dsus4.';
      }
      const rows = out.map((o, i) => row([String(i + 1), o.from, o.to], [4, 12, 14]));
      const fromScale = (fromKey.indexOf('m') === fromKey.length - 1 && fromKey.length > 1) ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
      const degreeOf = (noteTok) => {
        const m = /^([A-G][#b]?)/.exec(noteTok);
        if (!m) return null;
        const pc = keyRootPc(m[1]);
        const rel = ((pc - toPc) % 12 + 12) % 12;
        const i = fromScale.indexOf(rel);
        return i < 0 ? null : i;
      };
      const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
      const romanRows = out.map((o) => {
        const d = degreeOf(o.to);
        const minor = /m(?!aj)/.test(o.to) && !/maj/.test(o.to);
        if (d === null) return row([o.to, '-', 'chromatic / borrowed'], [12, 6, 18]);
        return row([o.to, minor ? ROMAN[d].toLowerCase() : ROMAN[d], 'diatonic'], [12, 6, 18]);
      });
      const isMinor = toKey.length > 1 && toKey[toKey.length - 1] === 'm';
      const capo = semis === 0 ? 0 : 12 - semis;
      return head('Music Key Transposer') + '\n' +
        kv('Original key', fromKey) + '\n' +
        kv('New key', toKey) + '\n' +
        kv('Shift', (semis > 6 ? semis - 12 : semis) + ' semitones (' + (semis > 6 ? semis - 12 : semis) + ' / +' + semis + ' octave-equivalent)') + '\n' +
        kv('Direction', semis === 0 ? 'no change' : semis <= 6 ? 'up a ' + (semis === 1 ? 'minor 2nd' : semis === 2 ? 'major 2nd' : semis === 3 ? 'minor 3rd' : semis === 4 ? 'major 3rd' : semis === 5 ? 'perfect 4th' : 'tritone') : 'down a ' + (12 - semis === 1 ? 'minor 2nd' : 12 - semis === 2 ? 'major 2nd' : 12 - semis === 3 ? 'minor 3rd' : 12 - semis === 4 ? 'major 3rd' : 12 - semis === 5 ? 'perfect 4th' : 'tritone')) + '\n' +
        kv('Scale of the new key', (isMinor ? [0, 2, 3, 5, 7, 8, 10] : fromScale).map((s) => NOTE_SHARP[(toPc + s) % 12]).join(' ')) + '\n\n' +
        sub('Chords') + '\n' +
        row(['#', 'original', 'transposed'], [4, 12, 14]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Function in the new key') + '\n' +
        romanRows.join('\n') + '\n\n' +
        sub('Playing it') + '\n' +
        kv('Guitar capo', capo === 0 ? 'no capo needed' : 'capo at fret ' + capo + ' and play the ' + fromKey + ' shapes') + '\n' +
        kv('Barre alternative', 'or move every shape ' + semis + ' fret(s) up the neck without a capo') + '\n' +
        kv('Ukulele', 'same semitone shift; re-check the shape after a capo at fret 3+') + '\n' +
        kv('Piano', 'play in ' + toKey + ' and keep the same finger patterns, shifted ' + semis + ' semitone(s)') + '\n' +
        (skipped.length ? kv('Skipped tokens', skipped.join(', ')) + '\n' : '') + '\n' +
        note('transposition keeps chord quality and slash bass notes but not enharmonic spelling of borrowed chords. If the song modulates, transpose each section from its own key.');
    }
  });

  /* ================================================================== *
   * 25. Online Voice Recorder
   * ================================================================== */
  add({
    id: 'online-voice-recorder',
    name: 'Online Voice Recorder',
    group: 'Audio Tools',
    desc: 'Sizes a voice recording session in WAV, MP3 and Opus and prints the conversion and backup commands.',
    fields: [
      F('minutes', 'Recording length (minutes)', 12),
      S('rate', 'Sample rate (Hz)', ['44100', '48000'], '48000'),
      S('channels', 'Channels', ['Mono', 'Stereo'], 'Mono'),
      S('purpose', 'Purpose', ['Voice note', 'Podcast', 'Meeting / call', 'Music sketch'], 'Voice note'),
      F('count', 'Recordings per week', 20)
    ],
    run(v) {
      const mins = clamp(num(v.minutes, 12), 0.1, 600);
      const rate = parseInt(pick(['44100', '48000'], str(v.rate, '48000')), 10);
      const ch = pick(['Mono', 'Stereo'], str(v.channels, 'Mono')) === 'Mono' ? 1 : 2;
      const purpose = pick(['Voice note', 'Podcast', 'Meeting / call', 'Music sketch'], str(v.purpose, 'Voice note'));
      const count = clamp(num(v.count, 20), 0, 10000);
      const secs = mins * 60;
      const wav = secs * rate * ch * 2;
      const mp3 = (secs * 128000) / 8;
      const opus = (secs * 32000) / 8;
      const m4a = (secs * 96000) / 8;
      const voice16 = secs * 16000 * 2;
      const perWeek = (opus * count) / 1048576;
      const rec = purpose === 'Podcast' ? { rate: 48000, ch: 2, target: -18, fmt: 'WAV 24-bit' }
        : purpose === 'Music sketch' ? { rate: 48000, ch: 2, target: -20, fmt: 'WAV 24-bit' }
          : purpose === 'Meeting / call' ? { rate: 48000, ch: 1, target: -20, fmt: 'Opus 32 kbps' }
            : { rate: 44100, ch: 1, target: -18, fmt: 'MP3 128 kbps' };
      return head('Online Voice Recorder') + '\n' +
        kv('Session', n2(mins, 1) + ' min, ' + grp(rate, 0) + ' Hz, ' + ch + ' channel(s)') + '\n' +
        kv('Purpose', purpose) + '\n\n' +
        sub('File sizes for this take') + '\n' +
        kv('WAV 16-bit', n2(wav / 1048576, 2) + ' MiB') + '\n' +
        kv('WAV 24-bit', n2((wav * 1.5) / 1048576, 2) + ' MiB') + '\n' +
        kv('MP3 128 kbps', n2(mp3 / 1048576, 2) + ' MiB') + '\n' +
        kv('M4A 96 kbps', n2(m4a / 1048576, 2) + ' MiB') + '\n' +
        kv('Opus 32 kbps', n2(opus / 1048576, 2) + ' MiB') + '\n' +
        kv('Mono 16 kHz WAV', n2(voice16 / 1048576, 2) + ' MiB (speech-to-text input)') + '\n' +
        kv('Transcribe?', 'roughly ' + grp(Math.round((mins) * 145), 0) + ' words at 145 wpm') + '\n\n' +
        sub('Recommended settings') + '\n' +
        kv('Record as', rec.fmt + ', ' + grp(rec.rate, 0) + ' Hz, ' + rec.ch + ' channel(s)') + '\n' +
        kv('Peak target', rec.target + ' dBFS, about 20 dB below clipping') + '\n' +
        kv('Clip length guide', n2(Math.min(60, mins), 0) + ' min per file, then split') + '\n' +
        kv('Weekly archive, ' + grp(count, 0) + ' takes', n2(perWeek, 1) + ' MiB at ' + n2(opus / 1048576, 2) + ' MiB per take') + '\n' +
        kv('Per hour of audio', n2((opus * 60 / Math.max(mins, 0.1)) / 1048576, 1) + ' MiB at this format') + '\n\n' +
        sub('Convert after recording') + '\n' +
        '  # compress for sharing\n' +
        '  ffmpeg -i take.wav -c:a libopus -b:a 32k -ac 1 take.opus\n' +
        '  # keep an archive copy at high quality\n' +
        '  ffmpeg -i take.wav -c:a libmp3lame -b:a 128k take.mp3\n' +
        '  # prepare for speech-to-text\n' +
        '  ffmpeg -i take.wav -ac 1 -ar 16000 -c:a pcm_s16le take16k.wav\n' +
        '  # trim silence at the head and tail\n' +
        '  ffmpeg -i take.wav -af "silenceremove=start_periods=1:start_threshold=-40dB:stop_periods=1" trimmed.wav\n\n' +
        sub('Browser recording caveats') + '\n' +
        '  - the tab must stay in the foreground; mobile browsers pause the mic on lock\n' +
        '  - allow 1-2 minutes of battery per hour of capture on a phone\n' +
        '  - a browser crash loses unsaved audio, so export in 5-10 minute chunks\n' +
        '  - MediaRecorder writes WebM/Opus on Chrome and MP4/AAC on Safari\n\n' +
        note('sizes are exact arithmetic for constant bitrates and PCM. Real container overhead adds 0.5-1%, and VBR encoders vary by about 10%.');
    }
  });

  /* ================================================================== *
   * 26. Ukulele Chord Chart
   * ================================================================== */
  const UKE_TUNINGS = {
    'Standard GCEA (reentrant)': { notes: [67, 60, 64, 69], names: ['G4', 'C4', 'E4', 'A4'] },
    'Low G GCEA (linear)': { notes: [55, 60, 64, 69], names: ['G3', 'C4', 'E4', 'A4'] },
    'Baritone DGBE': { notes: [50, 55, 59, 64], names: ['D3', 'G3', 'B3', 'E4'] },
    'Soprano D tuning (ADF#B)': { notes: [57, 62, 66, 71], names: ['A3', 'D4', 'F#4', 'B4'] }
  };
  add({
    id: 'ukulele-chord-chart',
    name: 'Ukulele Chord Chart',
    group: 'Audio Tools',
    desc: 'Finds every chord tone across four ukulele strings for any root, quality and tuning, with the interval of each string.',
    fields: [
      S('root', 'Root note', ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], 'C'),
      S('type', 'Chord type', Object.keys(CHORD_TYPES), 'Major'),
      S('tuning', 'Tuning', Object.keys(UKE_TUNINGS), 'Standard GCEA (reentrant)'),
      F('fretSpan', 'Frets to map', 10)
    ],
    run(v) {
      const rootName = pick(NOTE_SHARP, str(v.root, 'C'));
      const rootPc = NOTE_SHARP.indexOf(rootName);
      const typeName = pick(Object.keys(CHORD_TYPES), str(v.type, 'Major'));
      const tuneName = pick(Object.keys(UKE_TUNINGS), str(v.tuning, 'Standard GCEA (reentrant)'));
      const span = clamp(num(v.fretSpan, 10), 4, 15);
      const tune = UKE_TUNINGS[tuneName];
      const iv = CHORD_TYPES[typeName];
      const pcs = iv.map((x) => (rootPc + x) % 12);
      const names = pcs.map((pc) => NOTE_SHARP[pc]);
      const intervals = iv.map((x) => (x === 0 ? 'R' : x === 2 ? '9' : x === 3 ? 'b3' : x === 4 ? '3' : x === 5 ? '4' : x === 6 ? 'b5' : x === 7 ? '5' : x === 8 ? '#5' : x === 9 ? '6' : x === 10 ? 'b7' : '7'));
      const lines = tune.notes.map((open, i) => {
        const hits = [];
        for (let f = 0; f <= span; f += 1) {
          if (pcs.indexOf((open + f) % 12) >= 0) hits.push(f === 0 ? '0' : String(f));
        }
        const openPc = open % 12;
        const ix = pcs.indexOf(openPc);
        return row(['String ' + (tune.notes.length - i) + ' (' + tune.names[i] + ')', ix < 0 ? 'mute' : intervals[ix], hits.join(', ') || 'none'], [22, 8, 34]);
      });
      const rootFrets = tune.notes.map((open, i) => ({ s: tune.notes.length - i, fret: ((rootPc - (open % 12)) + 12) % 12 })).filter((x) => x.fret <= span);
      return head('Ukulele Chord Chart') + '\n' +
        kv('Chord', rootName + ' ' + typeName.toLowerCase()) + '\n' +
        kv('Notes', names.join(' - ')) + '\n' +
        kv('Intervals', intervals.join(' - ')) + '\n' +
        kv('Tuning', tuneName) + '\n\n' +
        sub('Chord tones per string') + '\n' +
        row(['string', 'open', 'frets'], [22, 8, 34]) + '\n' +
        row(['------', '----', '-----'], [22, 8, 34]) + '\n' +
        lines.join('\n') + '\n\n' +
        sub('Root positions') + '\n' +
        (rootFrets.length ? rootFrets.map((r) => '  string ' + r.s + ': fret ' + r.fret).join('\n') : '  root is only reachable above the mapped frets') + '\n\n' +
        sub('Playing notes') + '\n' +
        kv('Fingering', 'use one finger per fret where possible; barre across all four strings for moveable shapes') + '\n' +
        kv('Reentrant quirk', tuneName.indexOf('reentrant') >= 0 ? 'the 4th string sounds an octave above the 3rd, so inversions differ from a guitar' : 'linear tuning behaves like the top four guitar strings at the 5th fret') + '\n' +
        kv('Strum', typeName === 'Major' || typeName === 'Minor' ? 'down-up on the off-beats, thumb on beats 1 and 3' : 'light thumb brush; let the colour tone ring on top') + '\n' +
        kv('Transposing hint', 'capo at fret 2 turns this shape into ' + NOTE_SHARP[(rootPc + 2) % 12] + ' ' + typeName.toLowerCase()) + '\n\n' +
        note('frets are computed from each string\'s open pitch, so some listed positions are alternative voicings. Mute strings marked mute rather than letting them ring.');
    }
  });

  /* ================================================================== *
   * 27. Vocal Range Test
   * ================================================================== */
  const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const noteToMidi = (s) => {
    const m = /^([A-Ga-g])([#b\u266f\u266d]?)(-?\d{1,2})$/.exec(str(s, '').replace(/\s+/g, ''));
    if (!m) return null;
    const base = NOTE_PC[m[1].toUpperCase()];
    const acc = (m[2] === '#' || m[2] === '\u266f') ? 1 : (m[2] === 'b' || m[2] === '\u266d') ? -1 : 0;
    const oct = parseInt(m[3], 10);
    return 12 * (oct + 1) + base + acc;
  };
  const midiToNote = (m) => {
    const pc = ((m % 12) + 12) % 12;
    const oct = Math.floor(m / 12) - 1;
    return NOTE_SHARP[pc] + oct;
  };
  const midiFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
  add({
    id: 'vocal-range-test',
    name: 'Vocal Range Test',
    group: 'Audio Tools',
    desc: 'Converts the lowest and highest note you can sing into semitones, frequencies and a voice-type classification.',
    fields: [
      X('low', 'Lowest comfortable note', 'E2'),
      X('high', 'Highest comfortable note', 'C5'),
      S('voice', 'Voice part (for comparison)', ['Male / bass-baritone', 'Female / mezzo', 'Unspecified'], 'Male / bass-baritone'),
      F('ref', 'Reference A4 (Hz)', 440)
    ],
    run(v) {
      const lo = noteToMidi(str(v.low, 'E2'));
      const hi = noteToMidi(str(v.high, 'C5'));
      if (lo === null || hi === null) {
        return head('Vocal Range Test') + '\n' +
          'Enter two note names in scientific pitch notation, for example E2 and C5.\n' +
          'Middle C is C4. The letter is A-G, an optional # or b, then the octave\n' +
          'number (C4 = 261.6 Hz, A4 = 440 Hz).';
      }
      const loM = Math.min(lo, hi);
      const hiM = Math.max(lo, hi);
      const semi = hiM - loM;
      const ref = clamp(num(v.ref, 440), 400, 480);
      const freq = (m) => ref * Math.pow(2, (m - 69) / 12);
      const RANGES = [
        { name: 'Bass', lo: 40, hi: 64 },
        { name: 'Baritone', lo: 45, hi: 69 },
        { name: 'Tenor', lo: 48, hi: 72 },
        { name: 'Countertenor', lo: 52, hi: 81 },
        { name: 'Contralto', lo: 53, hi: 77 },
        { name: 'Mezzo-soprano', lo: 57, hi: 81 },
        { name: 'Soprano', lo: 60, hi: 84 }
      ];
      const scored = RANGES.map((r) => {
        const overlap = Math.max(0, Math.min(hiM, r.hi) - Math.max(loM, r.lo));
        const inside = semi === 0 ? 1 : overlap / semi;
        const center = (r.lo + r.hi) / 2;
        return { r, score: inside * 100 - Math.abs(center - (loM + hiM) / 2) * 0.5 };
      }).sort((a, b) => b.score - a.score);
      const best = scored[0].r;
      const voice = pick(['Male / bass-baritone', 'Female / mezzo', 'Unspecified'], str(v.voice, 'Male / bass-baritone'));
      const passaggio = best.name === 'Bass' ? 'E3' : best.name === 'Baritone' ? 'A3' : best.name === 'Tenor' ? 'E4' : best.name === 'Contralto' ? 'E4' : best.name === 'Mezzo-soprano' ? 'A4' : best.name === 'Countertenor' ? 'E4' : 'E5';
      const rows = RANGES.map((r) => row([r.name, midiToNote(r.lo) + ' - ' + midiToNote(r.hi), n2(r.hi - r.lo, 0) + ' st', n2(freq(r.lo), 0) + ' - ' + n2(freq(r.hi), 0) + ' Hz'], [16, 12, 7, 18]));
      return head('Vocal Range Test') + '\n' +
        kv('Lowest note', str(v.low, 'E2') + '  ' + n2(freq(loM), 2) + ' Hz') + '\n' +
        kv('Highest note', str(v.high, 'C5') + '  ' + n2(freq(hiM), 2) + ' Hz') + '\n' +
        kv('Range', n2(semi, 0) + ' semitones, ' + n2(semi / 12, 2) + ' octaves') + '\n' +
        kv('Center of range', midiToNote(Math.round((loM + hiM) / 2)) + '  ' + n2(freq(Math.round((loM + hiM) / 2)), 1) + ' Hz') + '\n' +
        kv('Estimated voice type', best.name) + '\n' +
        kv('Typical singing range fit', pct(clamp(scored[0].score / 100, 0, 1), 0)) + '\n\n' +
        sub('Reference ranges') + '\n' +
        row(['part', 'range', 'span', 'frequencies'], [16, 12, 7, 18]) + '\n' +
        row(['----', '-----', '----', '-----------'], [16, 12, 7, 18]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Working notes') + '\n' +
        kv('Passaggio (register change)', 'around ' + passaggio + ' for this voice type') + '\n' +
        kv('Comfortable performance range', midiToNote(loM + 2) + ' to ' + midiToNote(Math.max(loM + 3, hiM - 2)) + ' (2 st inside each edge)') + '\n' +
        kv('Your selection', voice) + '\n' +
        kv('Warm-up key', midiToNote(Math.round((loM + hiM) / 2) - 5) + ' to ' + midiToNote(Math.round((loM + hiM) / 2) + 5)) + '\n\n' +
        sub('Test properly') + '\n' +
        '  1. warm up for 5 minutes on slides before testing anything\n' +
        '  2. find the highest note you can sing cleanly on "ah", not the highest squeak\n' +
        '  3. do the same from the top down for the lowest note\n' +
        '  4. repeat on another day; a range moves a semitone or two with sleep and hydration\n\n' +
        note('voice type depends on timbre and tessitura as much as on the outer notes, so this classification is only a starting point for choosing repertoire.');
    }
  });

  /* ================================================================== *
   * 28. White Noise Generator
   * ================================================================== */
  add({
    id: 'white-noise-generator',
    name: 'White Noise Generator',
    group: 'Audio Tools',
    desc: 'Sizes a noise render and gives the spectral slope, SoX/FFmpeg commands and safe listening limits for each noise colour.',
    fields: [
      S('color', 'Noise colour', ['White', 'Pink', 'Brown / red', 'Blue', 'Violet', 'Grey (equal loudness)'], 'Pink'),
      F('minutes', 'Duration (minutes)', 30),
      S('rate', 'Sample rate (Hz)', ['44100', '48000'], '48000'),
      S('channels', 'Channels', ['Stereo', 'Mono'], 'Stereo'),
      F('level', 'Playback level (dB SPL)', 60)
    ],
    run(v) {
      const color = pick(['White', 'Pink', 'Brown / red', 'Blue', 'Violet', 'Grey (equal loudness)'], str(v.color, 'Pink'));
      const mins = clamp(num(v.minutes, 30), 0.2, 720);
      const rate = parseInt(pick(['44100', '48000'], str(v.rate, '48000')), 10);
      const ch = pick(['Stereo', 'Mono'], str(v.channels, 'Stereo')) === 'Mono' ? 1 : 2;
      const spl = clamp(num(v.level, 60), 30, 110);
      const secs = mins * 60;
      const wav = secs * rate * ch * 2;
      const slope = { White: 0, Pink: -3, 'Brown / red': -6, Blue: 3, Violet: 6, 'Grey (equal loudness)': -4.5 }[color];
      const character = {
        White: 'equal energy per hertz; bright, hissy, best masked by higher frequencies',
        Pink: 'equal energy per octave; the usual choice for sleep, tinnitus relief and office masking',
        'Brown / red': 'deep rumble, energy falls 6 dB per octave; good for low-frequency masking',
        Blue: 'rising 3 dB per octave; crisp, can sound shrill on small speakers',
        Violet: 'rising 6 dB per octave; very bright, use sparingly',
        'Grey (equal loudness)': 'shaped to equal-loudness contours so it sounds flat to the ear'
      }[color];
      const hoursAt = (lvl) => 8 / Math.pow(2, (lvl - 85) / 3);
      const safeHours = hoursAt(spl);
      const soxColor = color === 'Pink' ? 'pink' : color === 'Brown / red' ? 'brown' : color === 'Blue' ? 'blue' : color === 'Violet' ? 'violet' : color === 'Grey (equal loudness)' ? 'pink' : 'white';
      const ffFilter = color === 'Pink' ? 'anoisesrc=color=pink' : color === 'Brown / red' ? 'anoisesrc=color=brown' : color === 'Blue' ? 'anoisesrc=color=blue' : color === 'Violet' ? 'anoisesrc=color=violet' : color === 'Grey (equal loudness)' ? 'anoisesrc=color=pink' : 'anoisesrc=color=white';
      return head('White Noise Generator') + '\n' +
        kv('Colour', color + '  (spectral slope ' + (slope > 0 ? '+' : '') + n2(slope, 1) + ' dB/octave)') + '\n' +
        kv('Character', character) + '\n' +
        kv('Duration', n2(mins, 1) + ' min (' + n2(secs, 0) + ' s)') + '\n' +
        kv('Format', grp(rate, 0) + ' Hz, 16-bit, ' + ch + ' channel(s)') + '\n' +
        kv('WAV size', n2(wav / 1048576, 2) + ' MiB') + '\n' +
        kv('MP3 128 kbps', n2((secs * 128000) / 8 / 1048576, 2) + ' MiB') + '\n' +
        kv('Loop point', '2-5 s of crossfade hides the seam if you loop it') + '\n\n' +
        sub('Render') + '\n' +
        '  sox -n -r ' + rate + ' -c ' + ch + ' -b 16 noise.wav synth ' + n2(secs, 0) + ' ' + soxColor + 'noise vol 0.25 fade 2 ' + n2(secs, 0) + ' 2\n' +
        '\n' +
        '  ffmpeg -f lavfi -i "' + ffFilter + ':duration=' + n2(secs, 0) + ':sample_rate=' + rate + ':amplitude=0.25" ' + BS + '\n' +
        '         -ac ' + ch + ' -c:a libmp3lame -b:a 128k noise.mp3\n' +
        '\n' +
        (color === 'Grey (equal loudness)' ? '  # grey noise needs equal-loudness shaping after generation:\n  ffmpeg -i pink.wav -af "equalizer=f=3000:t=q:w=1:g=-6,equalizer=f=8000:t=q:w=1:g=-9" grey.wav\n' : '') + '\n' +
        sub('Safe listening') + '\n' +
        kv('Level chosen', n2(spl, 0) + ' dB SPL') + '\n' +
        kv('Allowed time (NIOSH 3 dB rule)', safeHours >= 24 ? 'no practical limit at this level' : safeHours >= 1 ? n2(safeHours, 1) + ' hours per day' : n2(safeHours * 60, 0) + ' minutes per day') + '\n' +
        kv('For sleep', 'keep the speaker at 45-50 dB SPL and use a timer, not all night at full level') + '\n' +
        kv('Recommended ceiling', '85 dB SPL for 8 h; every 3 dB above halves the time') + '\n\n' +
        sub('Using it') + '\n' +
        '  - place the speaker off-axis and away from the bed to reduce direct high frequency\n' +
        '  - pink noise masks speech and traffic best; brown masks a rumbling fridge or fan\n' +
        '  - if you hear a tonal whistle, your render is clipping - drop the amplitude to 0.15\n' +
        '  - stop if you get ringing or pressure in the ears; that is a warning, not adaptation\n\n' +
        note('this page computes the render plan and the commands. Generation happens locally in SoX or FFmpeg, so no audio leaves your machine.');
    }
  });

  /* ================================================================== *
   * 29. Boiling Point Elevation Calculator
   * ================================================================== */
  const SOLVENTS = {
    'Water': { bp: 100, kb: 0.512, kf: 1.86, fp: 0, mw: 18.015 },
    'Benzene': { bp: 80.1, kb: 2.53, kf: 5.12, fp: 5.5, mw: 78.11 },
    'Ethanol': { bp: 78.37, kb: 1.22, kf: 1.99, fp: -114.1, mw: 46.07 },
    'Chloroform': { bp: 61.2, kb: 3.63, kf: 4.68, fp: -63.5, mw: 119.38 },
    'Carbon tetrachloride': { bp: 76.72, kb: 5.02, kf: 29.8, fp: -22.9, mw: 153.82 },
    'Acetic acid': { bp: 118.1, kb: 3.07, kf: 3.9, fp: 16.6, mw: 60.05 },
    'Acetone': { bp: 56.05, kb: 1.71, kf: 2.4, fp: -94.7, mw: 58.08 },
    'Cyclohexane': { bp: 80.72, kb: 2.79, kf: 20.0, fp: 6.5, mw: 84.16 },
    'Camphor': { bp: 204, kb: 5.95, kf: 39.7, fp: 175.4, mw: 152.23 }
  };
  const soluteMW = (formula, fallback) => {
    const f = parseFormula(formula);
    if (f.mass > 0) return { mass: f.mass, unknown: f.unknown };
    return { mass: num(fallback, 0), unknown: [] };
  };
  add({
    id: 'boiling-point-elevation-calculator',
    name: 'Boiling Point Elevation Calculator',
    group: 'Chemical Calculators',
    desc: 'Computes molality, boiling point rise and the new boiling point from solute mass, solvent and van\'t Hoff factor.',
    fields: [
      X('formula', 'Solute formula (optional)', 'NaCl'),
      F('mass', 'Solute mass (g)', 58.44),
      F('mw', 'Molar mass if formula blank (g/mol)', 58.44),
      F('solventMass', 'Solvent mass (kg)', 1),
      S('solvent', 'Solvent', Object.keys(SOLVENTS), 'Water'),
      F('i', 'van\'t Hoff factor i', 2)
    ],
    run(v) {
      const solvent = pick(Object.keys(SOLVENTS), str(v.solvent, 'Water'));
      const sv = SOLVENTS[solvent];
      const mwInfo = soluteMW(str(v.formula, ''), v.mw);
      const mass = num(v.mass, 0);
      const kg = num(v.solventMass, 0);
      const i = clamp(num(v.i, 1), 0.1, 10);
      if (!(mass > 0) || !(kg > 0) || !(mwInfo.mass > 0)) {
        return head('Boiling Point Elevation Calculator') + '\n' +
          'Enter a solute mass above zero, a solvent mass above zero and a molar\n' +
          'mass (or a formula such as C6H12O6 so it can be calculated).\n\n' +
          'The working equation is dTb = i x Kb x molality, with molality in\n' +
          'moles of solute per kilogram of solvent.';
      }
      const moles = mass / mwInfo.mass;
      const molality = moles / kg;
      const dT = i * sv.kb * molality;
      const newBp = sv.bp + dT;
      const ratio = sv.kb * molality;
      return head('Boiling Point Elevation Calculator') + '\n' +
        kv('Solute', str(v.formula, 'custom') + ' (' + n2(mwInfo.mass, 3) + ' g/mol)') + '\n' +
        kv('Solute mass', n2(mass, 3) + ' g = ' + n2(moles, 4) + ' mol') + '\n' +
        kv('Solvent', solvent + ', ' + n2(kg, 3) + ' kg') + '\n' +
        kv('van\'t Hoff factor', n2(i, 2) + ((i === Math.round(i)) ? ' (about ' + Math.round(i) + ' particles per formula unit)' : '')) + '\n\n' +
        sub('Result') + '\n' +
        kv('Molality', n2(molality, 4) + ' mol/kg') + '\n' +
        kv('Kb of ' + solvent, n2(sv.kb, 3) + ' K kg/mol') + '\n' +
        kv('Elevation, without i', n2(ratio, 3) + ' deg C') + '\n' +
        kv('Boiling point rise dTb', n2(dT, 3) + ' deg C') + '\n' +
        kv('Pure solvent boiling point', n2(sv.bp, 2) + ' deg C') + '\n' +
        kv('New boiling point', n2(newBp, 2) + ' deg C') + '\n' +
        kv('Mole fraction of solute', n2(safeDiv(moles, moles + kg * 1000 / sv.mw, 0), 5)) + '\n\n' +
        sub('Check') + '\n' +
        kv('dilute solution?', molality < 1 ? 'yes, the linear law holds well' : 'no, above 1 mol/kg expect deviation from the linear law') + '\n' +
        kv('electrolyte?', i > 1 ? 'yes - i reflects dissociation, and ion pairing lowers the real value' : 'no - use i = 1 for a non-electrolyte') + '\n' +
        kv('Measured check', 'at 1 atm a thermometer at ' + n2(newBp, 1) + ' deg C should show boiling') + '\n' +
        (mwInfo.unknown.length ? kv('Unknown symbols', mwInfo.unknown.join(', ') + ' - molar mass may be wrong') + '\n' : '') + '\n' +
        note('dTb = i x Kb x m assumes a dilute, ideal solution. Above roughly 0.5 mol/kg, activity coefficients, ion pairing and solute volatility move the real boiling point, so treat this as a design estimate.');
    }
  });

  /* ================================================================== *
   * 30. Corrected Calcium Calculator
   * ================================================================== */
  add({
    id: 'corrected-calcium-calculator',
    name: 'Corrected Calcium Calculator',
    group: 'Chemical Calculators',
    desc: 'Adjusts measured calcium for albumin and reports the corrected value in mg/dL and mmol/L with the usual bands.',
    fields: [
      F('ca', 'Measured calcium', 8.4),
      S('caUnit', 'Calcium unit', ['mg/dL', 'mmol/L'], 'mg/dL'),
      F('alb', 'Albumin', 3.0),
      S('albUnit', 'Albumin unit', ['g/dL', 'g/L'], 'g/dL'),
      F('ref', 'Reference albumin (g/dL)', 4.0)
    ],
    run(v) {
      const caRaw = num(v.ca, 0);
      const caUnit = pick(['mg/dL', 'mmol/L'], str(v.caUnit, 'mg/dL'));
      const albUnit = pick(['g/dL', 'g/L'], str(v.albUnit, 'g/dL'));
      const alb = num(v.alb, 0);
      const ref = num(v.ref, 4.0);
      if (!(caRaw > 0) || !(alb > 0)) {
        return head('Corrected Calcium Calculator') + '\n' +
          'Enter the measured total calcium and albumin, both above zero.\n' +
          'Reference values: total calcium 8.6-10.3 mg/dL (2.15-2.55 mmol/L),\n' +
          'albumin 3.5-5.0 g/dL (35-50 g/L), reference albumin usually 4.0 g/dL.';
      }
      const caMg = caUnit === 'mg/dL' ? caRaw : caRaw * 4.008;
      const albG = albUnit === 'g/dL' ? alb : alb / 10;
      const corr = caMg + 0.8 * (ref - albG);
      const corrMmol = corr / 4.008;
      const caMmol = caMg / 4.008;
      const corrAlt = caMmol + 0.02 * (40 - albG * 10); // same formula in SI units
      const gap = corr - caMg;
      const band = corr < 8.6 ? 'low (hypocalcaemia range)' : corr <= 10.3 ? 'within the usual reference range' : corr <= 12 ? 'raised (mild hypercalcaemia range)' : 'markedly raised';
      const albBand = albG < 3.5 ? 'low albumin - correction matters most here' : albG > 5 ? 'high albumin - correction lowers the value' : 'albumin in the usual range';
      return head('Corrected Calcium Calculator') + '\n' +
        kv('Measured calcium', n2(caRaw, 2) + ' ' + caUnit + (caUnit === 'mg/dL' ? ' (' + n2(caMmol, 2) + ' mmol/L)' : ' = ' + n2(caMg, 2) + ' mg/dL')) + '\n' +
        kv('Albumin', n2(alb, 2) + ' ' + albUnit + (albUnit === 'g/dL' ? ' (' + n2(albG * 10, 0) + ' g/L)' : ' = ' + n2(albG, 2) + ' g/dL')) + '\n' +
        kv('Reference albumin', n2(ref, 2) + ' g/dL') + '\n\n' +
        sub('Corrected calcium') + '\n' +
        kv('mg/dL', n2(corr, 2) + ' mg/dL') + '\n' +
        kv('mmol/L', n2(corrMmol, 3) + ' mmol/L') + '\n' +
        kv('Change from measured', (gap >= 0 ? '+' : '') + n2(gap, 2) + ' mg/dL') + '\n' +
        kv('Formula', 'Ca + 0.8 x (4.0 - albumin g/dL)') + '\n' +
        kv('Same formula in SI units', n2(corrAlt, 3) + ' mmol/L (Ca mmol/L + 0.02 x (40 - albumin g/L))') + '\n\n' +
        sub('Interpretation') + '\n' +
        kv('Usual adult range', '8.6-10.3 mg/dL (2.15-2.57 mmol/L)') + '\n' +
        kv('Corrected value sits', band) + '\n' +
        kv('Albumin note', albBand) + '\n' +
        kv('Ionised calcium', 'measured directly when the correction and the clinical picture disagree') + '\n\n' +
        note('this is the conventional albumin correction. It is unreliable in chronic kidney disease, critical illness and acid-base disturbance, where ionised calcium should be measured. It is an arithmetic helper, not a diagnosis.');
    }
  });

  /* ================================================================== *
   * 31. Corrected Sodium Calculator
   * ================================================================== */
  add({
    id: 'corrected-sodium-calculator',
    name: 'Corrected Sodium Calculator',
    group: 'Chemical Calculators',
    desc: 'Corrects measured sodium for hyperglycaemia using the 1.6 mmol/L per 100 mg/dL glucose rule and shows the osmolality check.',
    fields: [
      F('na', 'Measured sodium (mmol/L)', 132),
      F('glucose', 'Glucose', 420),
      S('gluUnit', 'Glucose unit', ['mg/dL', 'mmol/L'], 'mg/dL'),
      F('factor', 'Correction factor (mmol/L Na per 100 mg/dL glucose)', 1.6)
    ],
    run(v) {
      const na = num(v.na, 0);
      const gluRaw = num(v.glucose, 0);
      const unit = pick(['mg/dL', 'mmol/L'], str(v.gluUnit, 'mg/dL'));
      const factor = clamp(num(v.factor, 1.6), 0.5, 3);
      if (!(na > 0) || !(gluRaw > 0)) {
        return head('Corrected Sodium Calculator') + '\n' +
          'Enter the measured sodium in mmol/L and the glucose value, both above\n' +
          'zero. Normal sodium is 135-145 mmol/L and normal fasting glucose is\n' +
          '70-100 mg/dL (3.9-5.5 mmol/L).';
      }
      const gluMg = unit === 'mg/dL' ? gluRaw : gluRaw * 18.016;
      const gluMmol = gluMg / 18.016;
      const excess = (gluMg - 100) / 100;
      const corr = na + factor * excess;
      const corrAlt = na + factor * 0.18016 * (gluMmol - 5.5); // same factor expressed per mmol/L of glucose
      const osmolality = 2 * na + gluMg / 18 + 5; // BUN assumed 5 mmol/L contributor
      const tonicity = 2 * corr + gluMg / 18;
      const band = corr < 135 ? 'still low (true hyponatraemia)' : corr <= 145 ? 'normal after correction' : 'high (hypernatraemia after correction)';
      return head('Corrected Sodium Calculator') + '\n' +
        kv('Measured sodium', n2(na, 1) + ' mmol/L') + '\n' +
        kv('Glucose', n2(gluRaw, 1) + ' ' + unit + (unit === 'mg/dL' ? ' (' + n2(gluMmol, 1) + ' mmol/L)' : ' = ' + n2(gluMg, 0) + ' mg/dL')) + '\n' +
        kv('Correction factor', n2(factor, 2) + ' mmol/L per 100 mg/dL above 100') + '\n\n' +
        sub('Corrected sodium') + '\n' +
        kv('Corrected value', n2(corr, 1) + ' mmol/L') + '\n' +
        kv('Change from measured', (corr - na >= 0 ? '+' : '') + n2(corr - na, 1) + ' mmol/L') + '\n' +
        kv('Formula', 'Na + ' + n2(factor, 1) + ' x ((glucose mg/dL - 100)/100)') + '\n' +
        kv('Mmol-based form', n2(corrAlt, 1) + ' mmol/L (Na + ' + n2(factor * 0.18016, 2) + ' x (glucose mmol/L - 5.5))') + '\n\n' +
        sub('Checks') + '\n' +
        kv('Corrected sodium sits', band) + '\n' +
        kv('Calculated osmolality', n2(osmolality, 1) + ' mOsm/kg (2xNa + glucose/18 + 5)') + '\n' +
        kv('Effective tonicity', n2(tonicity, 1) + ' mOsm/kg using corrected sodium') + '\n' +
        kv('Normal osmolality', '275-295 mOsm/kg') + '\n' +
        kv('Glucose status', gluMg >= 180 ? 'hyperglycaemia present - correction is needed' : 'glucose near normal - correction is small') + '\n\n' +
        note('correction formulas only estimate what sodium would be if glucose were normal. In diabetic ketoacidosis or hyperosmolar states, measured sodium plus the glucose trend guide fluid choice better than a single corrected number. This is not treatment advice.');
    }
  });

  /* ================================================================== *
   * 32. Electron Configuration Calculator
   * ================================================================== */
  add({
    id: 'electron-configuration-calculator',
    name: 'Electron Configuration Calculator',
    group: 'Chemical Calculators',
    desc: 'Fills the aufbau order for any element and reports the shorthand, valence electrons, unpaired spins and block.',
    fields: [X('element', 'Element (symbol, name or Z)', 'Fe')],
    run(v) {
      const el = findElement(str(v.element, 'Fe'));
      if (!el) {
        return head('Electron Configuration Calculator') + '\n' +
          'Element not recognised. Enter a symbol (Fe), a name (iron) or an atomic\n' +
          'number (26). Valid range: Z = 1 (H) to 118 (Og).';
      }
      const z = el[0];
      const cfg = configFor(z);
      const short = shorthandFor(z);
      const unpaired = unpairedFor(cfg.cfg);
      const val = valenceFor(z);
      const last = cfg.order[cfg.order.length - 1];
      const valenceLines = (() => {
        const p = el[6];
        const keys = [p + 's', p + 'p', (p - 1) + 'd', (p - 2) + 'f'].filter((k) => cfg.cfg[k] > 0);
        return keys.map((k) => {
          const e = cfg.cfg[k];
          const cap = CAP[k[1]];
          const boxes = e <= cap / 2 ? e : cap / 2;
          const pairNote = e > cap / 2 ? e - cap / 2 : 0;
          return kv('  ' + k, e + '/' + cap + ' electrons' + (boxes ? ', ' + boxes + ' orbital(s) occupied' : '') + (pairNote ? ', ' + pairNote + ' electron pair(s)' : ''));
        }).join('\n');
      })();
      return head('Electron Configuration Calculator') + '\n' +
        kv('Element', el[2] + ' (' + el[1] + ')') + '\n' +
        kv('Atomic number', z) + '\n' +
        kv('Atomic mass', n2(el[3], 3) + ' u') + '\n' +
        kv('Group / period', groupName(el) + ', period ' + el[6]) + '\n' +
        kv('Block', blockOf(el) + '-block') + '\n' +
        kv('Category', el[4]) + '\n\n' +
        sub('Configuration') + '\n' +
        kv('Full', cfg.text) + '\n' +
        kv('Shorthand', short) + '\n' +
        kv('Outer subshell', last) + '\n' +
        kv('Valence electrons', val) + '\n' +
        kv('Unpaired electrons', unpaired) + '\n' +
        kv('Magnetism', unpaired > 0 ? 'paramagnetic (' + unpaired + ' unpaired spin(s))' : 'diamagnetic (all electrons paired)') + '\n\n' +
        sub('Valence subshells') + '\n' + (valenceLines || '  (no outer electrons listed for this element)') + '\n\n' +
        sub('Shell occupancy') + '\n' +
        (() => {
          const shells = {};
          cfg.order.forEach((o) => {
            const n = o[0];
            shells[n] = (shells[n] || 0) + cfg.cfg[o];
          });
          return Object.keys(shells).sort().map((n) => '  n=' + n + ': ' + shells[n] + ' electron(s)').join('\n');
        })() + '\n\n' +
        sub('Atom facts') + '\n' +
        kv('State at 20 deg C', stateAt(el)) + '\n' +
        kv('Shells occupied', cfg.order.reduce((a, o) => (a.indexOf(o[0]) < 0 ? a.concat(o[0]) : a), []).sort().join(', ')) + '\n' +
        kv('Noble-gas core used', short.indexOf('[') === 0 ? short.slice(1, short.indexOf(']')) : 'none (period 1)') + '\n\n' +
        note('Madelung (n + l) filling with the standard ground-state anomalies applied for Cr, Cu, Nb, Mo, Ru, Rh, Pd, Ag, La, Ce, Gd, Pt, Au, Ac, Th, Pa, U, Np and Cm.');
    }
  });

  /* ================================================================== *
   * 33. Empirical Formula Calculator
   * ================================================================== */
  add({
    id: 'empirical-formula-calculator',
    name: 'Empirical Formula Calculator',
    group: 'Chemical Calculators',
    desc: 'Turns a percentage composition or gram composition into mole ratios, the empirical formula and the molecular formula.',
    fields: [
      TA('comp', 'Composition (element:value per line)', 'C: 40.0\nH: 6.7\nO: 53.3'),
      S('basis', 'Values are', ['Percent by mass', 'Grams'], 'Percent by mass'),
      F('molarMass', 'Known molar mass (g/mol, 0 = skip)', 180.16)
    ],
    run(v) {
      const txt = str(v.comp, '');
      const basis = pick(['Percent by mass', 'Grams'], str(v.basis, 'Percent by mass'));
      const pairs = [];
      linesList(txt).forEach((ln) => {
        const s = ln.trim();
        if (!s) return;
        let m = /([A-Z][a-z]?)\s*[:=]\s*([0-9]*\.?[0-9]+)/.exec(s);
        if (!m) m = /([0-9]*\.?[0-9]+)\s*%?\s*(?:of\s*)?([A-Z][a-z]?)/.exec(s);
        if (m && /[A-Za-z]/.test(m[1])) {
          const sym = m[1].length <= 2 && /[A-Z]/.test(m[1]) ? m[1] : m[2];
          const val = parseFloat(m[1].length <= 2 && /[A-Z]/.test(m[1]) ? m[2] : m[1]);
          if (Number.isFinite(val) && val > 0) pairs.push({ sym, val });
        }
      });
      if (!pairs.length) {
        return head('Empirical Formula Calculator') + '\n' +
          'Enter the composition one element per line, either\n' +
          '  C: 40.0   H: 6.7   O: 53.3\n' +
          'or the same values as grams. Unknown symbols are ignored.';
      }
      const bad = pairs.filter((p) => !ELMAP[p.sym.toLowerCase()] || ELMAP[p.sym.toLowerCase()].sym !== p.sym);
      const good = pairs.filter((p) => ELMAP[p.sym.toLowerCase()] && ELMAP[p.sym.toLowerCase()].sym === p.sym);
      if (!good.length) {
        return head('Empirical Formula Calculator') + '\n' +
          'No valid element symbols found. Use proper capitalisation: C, H, O, Na,\n' +
          'Cl. Lower-case single letters such as c or h are not element symbols.';
      }
      const total = good.reduce((a, p) => a + p.val, 0);
      const moles = good.map((p) => ({ sym: p.sym, val: p.val, mol: p.val / ELMAP[p.sym.toLowerCase()].mass }));
      const minMol = Math.min.apply(null, moles.map((m) => m.mol));
      const norm = moles.map((m) => ({ sym: m.sym, val: m.val, mol: m.mol, ratio: m.mol / minMol }));
      let best = { k: 1, err: 1e9 };
      for (let k = 1; k <= 12; k += 1) {
        const err = norm.reduce((a, r) => a + Math.abs(r.ratio * k - Math.round(r.ratio * k)), 0);
        if (err < best.err - 1e-9) best = { k, err };
      }
      const k = best.err < 0.35 ? best.k : 1;
      const ints = norm.map((r) => Math.max(1, Math.round(r.ratio * k)));
      const g = ints.reduce((a, b) => {
        let x = a;
        let y = b;
        while (y) {
          const t = x % y;
          x = y;
          y = t;
        }
        return x;
      }, ints[0]);
      const finalInts = ints.map((x) => x / g);
      const empCounts = {};
      norm.forEach((r, i) => { empCounts[r.sym] = finalInts[i]; });
      const empFormula = formulaText(empCounts, norm.map((r) => r.sym));
      const empMass = norm.reduce((a, r, i) => a + ELMAP[r.sym.toLowerCase()].mass * finalInts[i], 0);
      const molar = num(v.molarMass, 0);
      const factor = molar > 0 ? Math.round(molar / empMass) : 0;
      const molCounts = {};
      norm.forEach((r, i) => { molCounts[r.sym] = finalInts[i] * (factor || 1); });
      const molFormula = formulaText(molCounts, norm.map((r) => r.sym));
      const rows = norm.map((r, i) => row([r.sym, n2(r.val, 2), n2(r.mol, 4), n2(r.ratio, 3), String(finalInts[i]), pct((ELMAP[r.sym.toLowerCase()].mass * finalInts[i]) / empMass, 1)], [4, 8, 10, 8, 6, 8]));
      return head('Empirical Formula Calculator') + '\n' +
        kv('Basis', basis + ', ' + good.length + ' element(s), total ' + n2(total, 2)) + '\n\n' +
        sub('Mole table') + '\n' +
        row(['el', 'value', 'moles', 'ratio', 'x', '% mass'], [4, 8, 10, 8, 6, 8]) + '\n' +
        row(['--', '-----', '-----', '-----', '-', '------'], [4, 8, 10, 8, 6, 8]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Results') + '\n' +
        kv('Empirical formula', empFormula) + '\n' +
        kv('Empirical formula mass', n2(empMass, 3) + ' g/mol') + '\n' +
        kv('Multiplier used', 'x' + k + (k === 1 ? ' (ratios already whole)' : ' to reach whole numbers')) + '\n' +
        (molar > 0
          ? kv('Ratio to known molar mass', n2(molar / empMass, 3) + ' -> x' + (factor || 1)) + '\n' + kv('Molecular formula', molFormula) + '\n' + kv('Molecular mass check', n2(empMass * (factor || 1), 2) + ' g/mol vs ' + n2(molar, 2) + ' given')
          : kv('Molecular formula', 'enter a known molar mass to scale the empirical formula')) + '\n\n' +
        sub('Composition of the empirical formula') + '\n' +
        norm.map((r, i) => kv('  ' + r.sym, n2(ELMAP[r.sym.toLowerCase()].mass * finalInts[i], 2) + ' g/mol (' + pct((ELMAP[r.sym.toLowerCase()].mass * finalInts[i]) / empMass, 2) + ')')).join('\n') + '\n' +
        (bad.length ? '\n' + kv('Ignored entries', bad.map((b) => b.sym + ':' + b.val).join(', ')) + '\n' : '') +
        '\n' + note('ratios within about 0.1 of a whole number round cleanly; larger deviations usually mean the percentages need renormalising or the sample was hydrated.');
    }
  });

  /* ================================================================== *
   * 34. Freezing Point Depression Calculator
   * ================================================================== */
  add({
    id: 'freezing-point-depression-calculator',
    name: 'Freezing Point Depression Calculator',
    group: 'Chemical Calculators',
    desc: 'Computes molality, freezing point depression, new freezing point and osmolality for a chosen solvent.',
    fields: [
      X('formula', 'Solute formula (optional)', 'C6H12O6'),
      F('mass', 'Solute mass (g)', 90),
      F('mw', 'Molar mass if formula blank (g/mol)', 180.16),
      F('solventMass', 'Solvent mass (kg)', 1),
      S('solvent', 'Solvent', Object.keys(SOLVENTS), 'Water'),
      F('i', 'van\'t Hoff factor i', 1)
    ],
    run(v) {
      const solvent = pick(Object.keys(SOLVENTS), str(v.solvent, 'Water'));
      const sv = SOLVENTS[solvent];
      const mwInfo = soluteMW(str(v.formula, ''), v.mw);
      const mass = num(v.mass, 0);
      const kg = num(v.solventMass, 0);
      const i = clamp(num(v.i, 1), 0.1, 10);
      if (!(mass > 0) || !(kg > 0) || !(mwInfo.mass > 0)) {
        return head('Freezing Point Depression Calculator') + '\n' +
          'Enter a solute mass above zero, a solvent mass above zero, and a molar mass\n' +
          'or a formula. dTf = i x Kf x molality, and the new freezing point is\n' +
          'the pure solvent freezing point minus dTf.';
      }
      const moles = mass / mwInfo.mass;
      const molality = moles / kg;
      const dT = i * sv.kf * molality;
      const newFp = sv.fp - dT;
      const osmol = i * molality * 1000;
      const saltMol = dT / (2 * 1.86); // NaCl has i = 2 in water
      const saltG = saltMol * 58.44;
      return head('Freezing Point Depression Calculator') + '\n' +
        kv('Solute', str(v.formula, 'custom') + ' (' + n2(mwInfo.mass, 3) + ' g/mol)') + '\n' +
        kv('Moles of solute', n2(moles, 4) + ' mol in ' + n2(kg, 3) + ' kg ' + solvent) + '\n' +
        kv('van\'t Hoff factor', n2(i, 2)) + '\n\n' +
        sub('Result') + '\n' +
        kv('Molality', n2(molality, 4) + ' mol/kg') + '\n' +
        kv('Kf of ' + solvent, n2(sv.kf, 2) + ' K kg/mol') + '\n' +
        kv('Depression dTf', n2(dT, 3) + ' deg C') + '\n' +
        kv('Pure freezing point', n2(sv.fp, 2) + ' deg C') + '\n' +
        kv('New freezing point', n2(newFp, 2) + ' deg C') + '\n' +
        kv('Osmolality', n2(osmol, 1) + ' mOsm/kg') + '\n\n' +
        sub('Sanity checks') + '\n' +
        kv('Dilute regime?', molality < 0.5 ? 'yes - ideal-solution law is reasonable' : 'no - activity effects grow above 0.5 mol/kg') + '\n' +
        kv('Same solution boils at', n2(sv.bp + i * sv.kb * molality, 2) + ' deg C') + '\n' +
        (sv.bp === 100 ? kv('Same effect with NaCl', n2(saltMol, 3) + ' mol/kg = ' + n2(saltG, 1) + ' g of salt per kg of water') + '\n' : '') +
        kv('Practical use', dT > 5 ? 'strong enough for de-icing duty at this concentration' : 'mild depression - fine for lab work, not for de-icing') + '\n' +
        (mwInfo.unknown.length ? kv('Unknown symbols', mwInfo.unknown.join(', ')) + '\n' : '') + '\n' +
        note('Kf values are for the pure solvent. Ethanol and acetone solutions are non-ideal, and strong electrolytes need a measured osmotic coefficient rather than the theoretical i.');
    }
  });

  /* ================================================================== *
   * 35. Henderson-Hasselbalch Calculator
   * ================================================================== */
  add({
    id: 'henderson-hasselbalch-calculator',
    name: 'Henderson-Hasselbalch Calculator',
    group: 'Chemical Calculators',
    desc: 'Solves pH from pKa and the acid/base ratio, or the ratio needed for a target pH, with buffer capacity checks.',
    fields: [
      F('pka', 'pKa of the acid', 4.76),
      F('acid', 'Acid concentration (M)', 0.1),
      F('base', 'Conjugate base concentration (M)', 0.1),
      S('mode', 'Solve for', ['pH from concentrations', 'Base/acid ratio for a target pH'], 'pH from concentrations'),
      F('target', 'Target pH (ratio mode)', 5.0)
    ],
    run(v) {
      const pka = clamp(num(v.pka, 4.76), -5, 25);
      const acid = num(v.acid, 0);
      const base = num(v.base, 0);
      const mode = pick(['pH from concentrations', 'Base/acid ratio for a target pH'], str(v.mode, 'pH from concentrations'));
      const target = clamp(num(v.target, 5), -5, 25);
      if (mode.indexOf('ratio') === 0) {
        const ratio = Math.pow(10, target - pka);
        const ka = Math.pow(10, -pka);
        return head('Henderson-Hasselbalch Calculator') + '\n' +
          kv('pKa', n2(pka, 2) + '  (Ka = ' + ka.toExponential(2) + ')') + '\n' +
          kv('Target pH', n2(target, 2)) + '\n\n' +
          sub('Required ratio') + '\n' +
          kv('[A-]/[HA]', n2(ratio, 4) + ' : 1') + '\n' +
          kv('Percentage ionised', pct(ratio / (1 + ratio), 2)) + '\n' +
          kv('Example recipe', 'for 1 L of 0.1 M buffer: ' + n2(0.1 * (1 / (1 + ratio)), 4) + ' mol acid + ' + n2(0.1 * (ratio / (1 + ratio)), 4) + ' mol conjugate base') + '\n' +
          kv('Weighing out', 'acid ' + n2(0.1 * (1 / (1 + ratio)) * 60.05, 2) + ' g and sodium acetate ' + n2(0.1 * (ratio / (1 + ratio)) * 82.03, 2) + ' g (acetic acid example)') + '\n' +
          kv('Buffer strength', 'ratio inside 0.1-10 keeps useful capacity') + '\n\n' +
          note('the ratio assumes activities equal concentrations. Ionic strength above about 0.1 M shifts the real pH, so calibrate the electrode against a buffer of similar strength.');
      }
      if (!(acid > 0) || !(base > 0)) {
        return head('Henderson-Hasselbalch Calculator') + '\n' +
          'Enter acid and conjugate base concentrations above zero, for example\n' +
          '0.1 M acetic acid and 0.1 M sodium acetate. pH = pKa + log10([A-]/[HA]).';
      }
      const ratio = base / acid;
      const pH = pka + Math.log10(ratio);
      const ka = Math.pow(10, -pka);
      const pOH = 14 - pH;
      const hConc = Math.pow(10, -pH);
      const fraction = base / (acid + base);
      return head('Henderson-Hasselbalch Calculator') + '\n' +
        kv('pKa', n2(pka, 2) + '  (Ka = ' + ka.toExponential(2) + ')') + '\n' +
        kv('[HA] acid', n2(acid, 4) + ' M') + '\n' +
        kv('[A-] conjugate base', n2(base, 4) + ' M') + '\n' +
        kv('Ratio [A-]/[HA]', n2(ratio, 4) + ' : 1') + '\n\n' +
        sub('Result') + '\n' +
        kv('pH', n2(pH, 3)) + '\n' +
        kv('pOH', n2(pOH, 3)) + '\n' +
        kv('[H+]', hConc.toExponential(3) + ' M') + '\n' +
        kv('[OH-]', Math.pow(10, -pOH).toExponential(3) + ' M') + '\n' +
        kv('Ionised fraction', pct(fraction, 2)) + '\n' +
        kv('Distance from pKa', n2(Math.abs(pH - pka), 2) + ' pH units') + '\n\n' +
        sub('Buffer quality') + '\n' +
        kv('Capacity usable?', ratio >= 0.1 && ratio <= 10 ? 'yes - within one pH unit of pKa' : 'poor - outside the 0.1-10 ratio window') + '\n' +
        kv('Total buffer concentration', n2(acid + base, 4) + ' M') + '\n' +
        kv('Effective range', n2(pka - 1, 2) + ' to ' + n2(pka + 1, 2) + ' pH') + '\n' +
        kv('Dilution effect', 'pH barely moves on dilution; the buffer capacity does') + '\n\n' +
        note('this is the equilibrium expression for a weak monoprotic acid. Polyprotic acids, very concentrated buffers and mixed solvents need activity coefficients or a measured titration curve.');
    }
  });

  /* ================================================================== *
   * 36. Interactive Periodic Table
   * ================================================================== */
  const ELEM_PROPS = {
    H: [14.01, 20.28, 0.00009, 2.2], He: [0.95, 4.22, 0.00018, null],
    Li: [453.65, 1615, 0.534, 0.98], Be: [1560, 2742, 1.85, 1.57], B: [2349, 4200, 2.34, 2.04],
    C: [3823, 4098, 2.267, 2.55], N: [63.15, 77.36, 0.00125, 3.04], O: [54.36, 90.2, 0.00143, 3.44],
    F: [53.53, 85.03, 0.0017, 3.98], Ne: [24.56, 27.07, 0.0009, null],
    Na: [370.87, 1156, 0.968, 0.93], Mg: [923, 1363, 1.738, 1.31], Al: [933.47, 2792, 2.7, 1.61],
    Si: [1687, 3538, 2.329, 1.9], P: [317.3, 553.7, 1.823, 2.19], S: [388.36, 717.87, 2.067, 2.58],
    Cl: [171.6, 239.11, 0.0032, 3.16], Ar: [83.8, 87.3, 0.00178, null],
    K: [336.53, 1032, 0.862, 0.82], Ca: [1115, 1757, 1.55, 1.0], Ti: [1941, 3560, 4.506, 1.54],
    Cr: [2180, 2944, 7.15, 1.66], Mn: [1519, 2334, 7.21, 1.55], Fe: [1811, 3134, 7.874, 1.83],
    Co: [1768, 3200, 8.9, 1.88], Ni: [1728, 3186, 8.908, 1.91], Cu: [1357.77, 2835, 8.96, 1.9],
    Zn: [692.68, 1180, 7.14, 1.65], Br: [265.8, 332, 3.1028, 2.96], Ag: [1234.93, 2435, 10.49, 1.93],
    Sn: [505.08, 2875, 7.31, 1.96], I: [386.85, 457.4, 4.933, 2.66], Ba: [1000, 2170, 3.51, 0.89],
    W: [3695, 5828, 19.25, 2.36], Pt: [2041.4, 4098, 21.45, 2.28], Au: [1337.33, 3129, 19.3, 2.54],
    Hg: [234.32, 629.88, 13.534, 2.0], Pb: [600.61, 2022, 11.34, 2.33], U: [1405.3, 4404, 19.1, 1.38]
  };
  add({
    id: 'interactive-periodic-table',
    name: 'Interactive Periodic Table',
    group: 'Chemical Calculators',
    desc: 'Pulls a full element card - configuration, block, valence and physical data - for any symbol, name or atomic number.',
    fields: [
      X('element', 'Element (symbol, name or Z)', 'Fe'),
      S('panel', 'Show', ['Full card', 'Position only', 'Neighbours'], 'Full card')
    ],
    run(v) {
      const el = findElement(str(v.element, 'Fe'));
      const panel = pick(['Full card', 'Position only', 'Neighbours'], str(v.panel, 'Full card'));
      if (!el) {
        return head('Interactive Periodic Table') + '\n' +
          'No element matched that entry. Try a symbol (Fe), a name (iron) or a\n' +
          'number between 1 and 118.\n\n' +
          'Period 1-3 symbols: ' + EL.slice(0, 18).map((e) => e[1]).join(' ') + '\n' +
          'Common transition metals: Fe Co Ni Cu Zn Ag Sn W Pt Au Hg Pb';
      }
      const z = el[0];
      const cfg = configFor(z);
      const props = ELEM_PROPS[el[1]];
      const kelvin = (k) => (k === null || k === undefined ? 'n/a' : n2(k, 2) + ' K / ' + n2(k - 273.15, 1) + ' deg C');
      const rowsNeighbour = [];
      for (let dz = -1; dz <= 1; dz += 1) {
        const zz = z + dz;
        if (zz < 1 || zz > 118) continue;
        const e2 = EL[zz - 1];
        rowsNeighbour.push(row([String(zz), e2[1], e2[2], n2(e2[3], 2), e2[4]], [-4, 4, 12, 8, 16]));
      }
      const headBlock = head('Interactive Periodic Table - ' + el[2]) + '\n' +
        kv('Symbol / number', el[1] + ' / ' + z) + '\n' +
        kv('Atomic mass', n2(el[3], 3) + ' u') + '\n' +
        kv('Category', el[4]) + '\n' +
        kv('Group / period', groupName(el) + ' / ' + el[6]) + '\n' +
        kv('Block', blockOf(el) + '-block') + '\n' +
        kv('State at 20 deg C', stateAt(el)) + '\n';
      if (panel === 'Position only') {
        return headBlock + '\n' +
          kv('Grid position', 'period ' + el[6] + (el[5] ? ', group ' + el[5] : ', f-block row')) + '\n' +
          kv('Shell filling', cfg.text) + '\n' +
          note('the periodic table places elements by electron configuration, which is why group numbers repeat the valence pattern every 2, 8, 8, 18, 18 and 32 elements.');
      }
      if (panel === 'Neighbours') {
        return headBlock + '\n' + sub('Neighbouring elements') + '\n' +
          row(['Z', 'sym', 'name', 'mass', 'category'], [-4, 4, 12, 8, 16]) + '\n' +
          rowsNeighbour.join('\n') + '\n\n' +
          kv('Same group', EL.filter((e) => e[5] === el[5] && e[5] !== null).map((e) => e[1]).join(' ')) + '\n' +
          kv('Same period', EL.filter((e) => e[6] === el[6]).map((e) => e[1]).join(' ')) + '\n\n' +
          note('elements in one group share valence electron counts, which is why they react similarly; down a group the atoms get larger and the outer electron is easier to remove.');
      }
      return headBlock + '\n' +
        sub('Electron structure') + '\n' +
        kv('Configuration', cfg.text) + '\n' +
        kv('Shorthand', shorthandFor(z)) + '\n' +
        kv('Valence electrons', valenceFor(z)) + '\n' +
        kv('Unpaired electrons', unpairedFor(cfg.cfg)) + '\n' +
        kv('Magnetism', unpairedFor(cfg.cfg) ? 'paramagnetic' : 'diamagnetic') + '\n\n' +
        sub('Physical data') + '\n' +
        kv('Melting point', props ? kelvin(props[0]) : 'n/a in the local table') + '\n' +
        kv('Boiling point', props ? kelvin(props[1]) : 'n/a in the local table') + '\n' +
        kv('Density', props ? (props[2] < 0.01 ? n2(props[2] * 1000, 3) + ' g/L' : n2(props[2], 3) + ' g/cm3') : 'n/a in the local table') + '\n' +
        kv('Electronegativity (Pauling)', props && props[3] !== null ? n2(props[3], 2) : 'n/a (no Pauling value)') + '\n' +
        kv('Molar mass', n2(el[3], 3) + ' g/mol') + '\n\n' +
        sub('Neighbours by atomic number') + '\n' + rowsNeighbour.join('\n') + '\n\n' +
        note('physical constants are the commonly published values at standard pressure. Radioactive elements list the mass number of the most stable isotope, so their density and melting point are estimates.');
    }
  });

  /* ================================================================== *
   * 37. Limiting Reactant Calculator
   * ================================================================== */
  const rref = (M, rows, cols) => {
    const pivots = [];
    let row = 0;
    for (let col = 0; col < cols && row < rows; col += 1) {
      let sel = -1;
      let best = 1e-9;
      for (let i = row; i < rows; i += 1) {
        if (Math.abs(M[i][col]) > best) {
          best = Math.abs(M[i][col]);
          sel = i;
        }
      }
      if (sel < 0) continue;
      const tmp = M[row];
      M[row] = M[sel];
      M[sel] = tmp;
      const pv = M[row][col];
      for (let j = col; j < cols; j += 1) M[row][j] /= pv;
      for (let i = 0; i < rows; i += 1) {
        if (i === row) continue;
        const f = M[i][col];
        if (Math.abs(f) < 1e-12) continue;
        for (let j = col; j < cols; j += 1) M[i][j] -= f * M[row][j];
      }
      pivots.push(col);
      row += 1;
    }
    return pivots;
  };
  const gcdInt = (a, b) => {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  };
  const balanceEquation = (eqStr) => {
    const raw = String(eqStr == null ? '' : eqStr).trim();
    const m = /^(.+?)(?:->|=>|\u2192|=)(.+)$/.exec(raw);
    if (!m) return { error: 'No arrow found. Write the reaction with ->, for example: H2 + O2 -> H2O' };
    const sides = [splitTop(m[1], '+'), splitTop(m[2], '+')].map((arr) => arr.map((x) => x.trim()).filter(Boolean));
    if (!sides[0].length || !sides[1].length) return { error: 'Both sides of the arrow need at least one species.' };
    const species = [];
    let bad = null;
    sides.forEach((arr, side) => {
      arr.forEach((tok) => {
        const t = tok.replace(/\s+/g, '');
        const cm = /^(\d+)(.*)$/.exec(t);
        let given = 1;
        let formula = t;
        if (cm) {
          given = parseInt(cm[1], 10) || 1;
          formula = cm[2];
        }
        const parsed = parseFormula(formula);
        if (!Object.keys(parsed.counts).length) bad = formula;
        species.push({
          tok, formula, side, given,
          counts: parsed.counts, mass: parsed.mass, unknown: parsed.unknown
        });
      });
    });
    if (bad) return { error: 'Could not read "' + bad + '" as a chemical formula.' };
    const unknownAll = species.reduce((a, s) => a.concat(s.unknown), []);
    if (unknownAll.length) return { error: 'Unknown element symbol(s): ' + unknownAll.filter((x, i, arr) => arr.indexOf(x) === i).join(', ') };
    const elements = [];
    species.forEach((s) => Object.keys(s.counts).forEach((el) => {
      if (elements.indexOf(el) < 0) elements.push(el);
    }));
    const n = species.length;
    const A = elements.map((el) => species.map((s) => (s.side === 0 ? 1 : -1) * (s.counts[el] || 0)));
    const R = A.map((r) => r.slice());
    const pivots = rref(R, elements.length, n);
    const free = [];
    for (let c = 0; c < n; c += 1) if (pivots.indexOf(c) < 0) free.push(c);
    if (!free.length) return { error: 'The reaction has no free coefficients, so it cannot be balanced as written.' };
    if (free.length > 1) return { error: 'This reaction has ' + free.length + ' independent solutions (for example parallel products). Add a second equation or fix one product.' };
    const x = new Array(n).fill(0);
    x[free[0]] = 1;
    for (let i = pivots.length - 1; i >= 0; i -= 1) {
      const col = pivots[i];
      let s = 0;
      for (let j = 0; j < n; j += 1) if (j !== col) s += R[i][j] * x[j];
      x[col] = -s;
    }
    const maxAbs = Math.max.apply(null, x.map((v) => Math.abs(v)));
    if (maxAbs > 0) for (let i = 0; i < n; i += 1) x[i] /= maxAbs;
    if (x.every((v) => v <= 1e-9)) for (let i = 0; i < n; i += 1) x[i] = -x[i];
    let scale = 1;
    for (let k = 1; k <= 120; k += 1) {
      if (x.every((v) => Math.abs(v * k - Math.round(v * k)) < 1e-6)) {
        scale = k;
        break;
      }
    }
    const ints = x.map((v) => Math.max(1, Math.round(v * scale)));
    let g = ints[0];
    for (let i = 1; i < ints.length; i += 1) g = gcdInt(g, ints[i]);
    const coeffs = ints.map((v) => v / g);
    const check = elements.map((el) => {
      let l = 0;
      let r = 0;
      species.forEach((s, i) => {
        const c = (s.counts[el] || 0) * coeffs[i];
        if (s.side === 0) l += c;
        else r += c;
      });
      return { el, l, r };
    });
    const balancedOk = check.every((c) => Math.abs(c.l - c.r) < 1e-9);
    return { species, coeffs, elements, check, balancedOk };
  };
  const eqText = (b) => {
    const left = b.species.map((s, i) => (s.side === 0 ? (b.coeffs[i] === 1 ? '' : b.coeffs[i]) + s.formula : null)).filter(Boolean).join(' + ');
    const right = b.species.map((s, i) => (s.side === 1 ? (b.coeffs[i] === 1 ? '' : b.coeffs[i]) + s.formula : null)).filter(Boolean).join(' + ');
    return left + ' -> ' + right;
  };
  const parseAmounts = (text) => {
    const out = [];
    itemsList(String(text || '')).forEach((tok) => {
      const s = tok.replace(/\s+/g, '');
      const m = /^([A-Za-z0-9().\[\]]+?)[=:]([0-9.eE+-]+)(g|kg|mg|mol|mmol)?$/.exec(s);
      if (!m) return;
      const qty = parseFloat(m[2]);
      if (!Number.isFinite(qty) || qty <= 0) return;
      const unit = (m[3] || 'g').toLowerCase();
      const grams = unit === 'g' ? qty : unit === 'kg' ? qty * 1000 : unit === 'mg' ? qty / 1000 : null;
      out.push({ formula: m[1], qty, unit, grams, moles: unit === 'mol' ? qty : unit === 'mmol' ? qty / 1000 : null });
    });
    return out;
  };
  add({
    id: 'limiting-reactant-calculator',
    name: 'Limiting Reactant Calculator',
    group: 'Chemical Calculators',
    desc: 'Balances the equation, converts the amounts you supply and names the limiting reactant with the excess left over.',
    fields: [
      X('equation', 'Unbalanced equation', 'Al + O2 -> Al2O3'),
      TA('amounts', 'Amounts (species = mass or mol)', 'Al = 54 g\nO2 = 32 g'),
      F('excess', 'Excess to plan for (%)', 10)
    ],
    run(v) {
      const b = balanceEquation(str(v.equation, 'Al + O2 -> Al2O3'));
      if (b.error) {
        return head('Limiting Reactant Calculator') + '\n' +
          b.error + '\n\n' +
          'Accepted forms:  H2 + O2 -> H2O   |   C3H8 + O2 = CO2 + H2O\n' +
          'Use element symbols with correct capitals (Na, Cl, Fe) and parentheses\n' +
          'for groups: Ca(OH)2 or Fe2(SO4)3.';
      }
      const amts = parseAmounts(str(v.amounts, ''));
      if (!amts.length) {
        return head('Limiting Reactant Calculator') + '\n' +
          'Balanced equation: ' + eqText(b) + '\n\n' +
          'Now enter how much of each reactant you have, one per line:\n' +
          '  Al = 54 g\n  O2 = 1.5 mol\n' +
          'Units allowed: g, kg, mg, mol, mmol.';
      }
      const reactIdx = [];
      b.species.forEach((s, i) => {
        if (s.side === 0) reactIdx.push(i);
      });
      const rows = [];
      const matched = [];
      amts.forEach((a) => {
        const idx = b.species.findIndex((s, i) => s.side === 0 && s.formula.toLowerCase() === a.formula.toLowerCase())
          || b.species.findIndex((s) => s.formula.toLowerCase() === a.formula.toLowerCase());
        if (idx < 0) return;
        const s = b.species[idx];
        const moles = a.moles !== null ? a.moles : (a.grams || 0) / (s.mass || 1);
        matched.push({ idx, moles, amount: a });
      });
      if (!matched.length) {
        return head('Limiting Reactant Calculator') + '\n' +
          'Balanced equation: ' + eqText(b) + '\n\n' +
          'None of the amounts matched a reactant. Reactants here are: ' +
          b.species.filter((s) => s.side === 0).map((s) => s.formula).join(', ') + '.\n' +
          'Write each as formula = value, for example ' + b.species.filter((s) => s.side === 0)[0].formula + ' = 10 g.';
      }
      matched.forEach((m) => {
        const s = b.species[m.idx];
        rows.push(row([s.formula, String(b.coeffs[m.idx]), n2(s.mass, 2), n2(m.moles, 4), n2(m.moles / b.coeffs[m.idx], 4)], [10, 5, 9, 9, 10]));
      });
      const ratios = matched.map((m) => ({ idx: m.idx, r: m.moles / b.coeffs[m.idx], moles: m.moles }));
      ratios.sort((a, b2) => a.r - b2.r);
      const lim = ratios[0];
      const limS = b.species[lim.idx];
      const excessPct = clamp(num(v.excess, 10), 0, 100);
      const productLines = b.species.map((s, i) => {
        if (s.side !== 1) return null;
        const mol = lim.r * b.coeffs[i];
        return row([s.formula, String(b.coeffs[i]), n2(mol, 4), n2(mol * s.mass, 2), n2(mol * s.mass * (1 + excessPct / 100), 2)], [10, 5, 9, 10, 10]);
      }).filter(Boolean);
      const excessLines = matched.filter((m) => m.idx !== lim.idx).map((m) => {
        const s = b.species[m.idx];
        const need = lim.r * b.coeffs[m.idx];
        const left = m.moles - need;
        return kv('  ' + s.formula, 'used ' + n2(need, 4) + ' mol, left ' + n2(left, 4) + ' mol (' + n2(left * s.mass, 2) + ' g), excess ' + pct(safeDiv(left, need, 0), 1));
      });
      return head('Limiting Reactant Calculator') + '\n' +
        kv('Equation', eqText(b)) + '\n' +
        kv('Balance check', b.balancedOk ? 'every element matches on both sides' : 'could not verify - check the input') + '\n\n' +
        sub('Reactants supplied') + '\n' +
        row(['species', 'coef', 'g/mol', 'mol', 'mol/coef'], [10, 5, 9, 9, 10]) + '\n' +
        row(['-------', '----', '-----', '---', '--------'], [10, 5, 9, 9, 10]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Limiting reactant') + '\n' +
        kv(limS.formula, n2(lim.r, 4) + ' reaction units (smallest mole/coefficient ratio)') + '\n' +
        kv('Extent of reaction', n2(lim.r, 4) + ' mol of reaction as written') + '\n' +
        kv('Product scale', 'multiply every product coefficient by ' + n2(lim.r, 4)) + '\n\n' +
        sub('Products formed') + '\n' +
        row(['product', 'coef', 'mol', 'mass g', 'with +' + n2(excessPct, 0) + '%'], [10, 5, 9, 10, 10]) + '\n' +
        row(['-------', '----', '---', '------', '---------'], [10, 5, 9, 10, 10]) + '\n' +
        productLines.join('\n') + '\n\n' +
        (excessLines.length ? sub('Reactant left over') + '\n' + excessLines.join('\n') + '\n\n' : '') +
        sub('Element balance') + '\n' +
        b.check.map((c) => kv('  ' + c.el, n2(c.l, 3) + ' left / ' + n2(c.r, 3) + ' right')).join('\n') + '\n\n' +
        note('this assumes the reaction goes to completion with the balanced stoichiometry. Real yields depend on equilibrium, side reactions and purity; enter an assay-adjusted mass for the reactant you actually weigh out.');
    }
  });

  /* ================================================================== *
   * 38. Mole/Gram/Particle Converter
   * ================================================================== */
  add({
    id: 'mole-gram-particle-converter',
    name: 'Mole/Gram/Particle Converter',
    group: 'Chemical Calculators',
    desc: 'Converts between moles, grams, particles and gas volume using the molar mass of a formula or a value you supply.',
    fields: [
      X('substance', 'Substance formula (or leave blank)', 'H2O'),
      F('mw', 'Molar mass if formula blank (g/mol)', 18.015),
      F('value', 'Quantity', 1),
      S('unit', 'Quantity unit', ['moles', 'grams', 'particles (molecules)', 'litres of gas at STP', 'millimoles'], 'moles'),
      F('temp', 'Gas volume at temperature (K)', 273.15),
      F('pressure', 'Gas pressure (atm)', 1)
    ],
    run(v) {
      const f = parseFormula(str(v.substance, ''));
      const mw = f.mass > 0 ? f.mass : num(v.mw, 0);
      const value = num(v.value, 0);
      const unit = pick(['moles', 'grams', 'particles (molecules)', 'litres of gas at STP', 'millimoles'], str(v.unit, 'moles'));
      const T = Math.max(1, num(v.temp, 273.15));
      const P = Math.max(0.001, num(v.pressure, 1));
      if (!(mw > 0) || !(value > 0)) {
        return head('Mole/Gram/Particle Converter') + '\n' +
          'Enter a positive quantity and either a formula (H2O, NaCl, C6H12O6) or a\n' +
          'molar mass in g/mol.\n\n' +
          'Key constants: 1 mol = 6.02214076 x 10^23 particles, and 1 mol of ideal\n' +
          'gas occupies 22.414 L at 273.15 K and 1 atm.';
      }
      const NA = 6.02214076e23;
      const Vm = (0.082057366 * T) / P; // L per mol
      let moles;
      if (unit === 'moles') moles = value;
      else if (unit === 'millimoles') moles = value / 1000;
      else if (unit === 'grams') moles = value / mw;
      else if (unit === 'particles (molecules)') moles = value / NA;
      else moles = value / Vm;
      const grams = moles * mw;
      const particles = moles * NA;
      const litres = moles * Vm;
      const atoms = f.mass > 0 ? moles * NA * Object.keys(f.counts).reduce((a, k) => a + f.counts[k], 0) : null;
      return head('Mole/Gram/Particle Converter') + '\n' +
        kv('Substance', str(v.substance, 'custom') + ' (' + n2(mw, 3) + ' g/mol)') + '\n' +
        kv('Input', n2(value, 4) + ' ' + unit) + '\n\n' +
        sub('Equivalent quantities') + '\n' +
        kv('Moles', n2(moles, 6) + ' mol') + '\n' +
        kv('Millimoles', n2(moles * 1000, 4) + ' mmol') + '\n' +
        kv('Grams', n2(grams, 6) + ' g') + '\n' +
        kv('Milligrams', n2(grams * 1000, 3) + ' mg') + '\n' +
        kv('Particles', particles.toExponential(4) + ' molecules') + '\n' +
        (atoms !== null ? kv('Atoms (all elements)', atoms.toExponential(4)) : '') + '\n' +
        kv('Gas volume at ' + n2(T, 2) + ' K, ' + n2(P, 3) + ' atm', n2(litres, 4) + ' L') + '\n' +
        kv('Gas volume at STP', n2(moles * 22.414, 4) + ' L') + '\n' +
        kv('At room temperature (298.15 K)', n2(moles * 24.465, 4) + ' L at 1 atm') + '\n\n' +
        sub('Working') + '\n' +
        kv('n = m / M', n2(grams, 4) + ' g / ' + n2(mw, 3) + ' g/mol = ' + n2(moles, 5) + ' mol') + '\n' +
        kv('N = n x NA', n2(moles, 5) + ' x 6.022e23 = ' + particles.toExponential(3)) + '\n' +
        kv('V = nRT/P', n2(moles, 5) + ' x 0.082057 x ' + n2(T, 2) + ' / ' + n2(P, 3) + ' = ' + n2(litres, 4) + ' L') + '\n' +
        (f.mass > 0 ? kv('Formula units', Object.keys(f.counts).map((k) => k + (f.counts[k] > 1 ? f.counts[k] : '')).join('')) : '') + '\n\n' +
        note('gas volumes assume ideal behaviour; real gases deviate a few percent near boiling points and above 10 atm. Particle counts use the 2019 SI value of the Avogadro constant.');
    }
  });

  /* ================================================================== *
   * 39. Nernst Equation Calculator
   * ================================================================== */
  add({
    id: 'nernst-equation-calculator',
    name: 'Nernst Equation Calculator',
    group: 'Chemical Calculators',
    desc: 'Computes cell potential from standard E, electron count, reaction quotient and temperature, with the free energy change.',
    fields: [
      F('e0', 'Standard potential E0 (V)', 1.1),
      F('n', 'Electrons transferred (n)', 2),
      F('q', 'Reaction quotient Q', 0.01),
      F('temp', 'Temperature (K)', 298.15),
      S('direction', 'Cell type', ['Galvanic (spontaneous)', 'Electrolytic (driven)'], 'Galvanic (spontaneous)')
    ],
    run(v) {
      const e0 = num(v.e0, 0);
      const nEl = clamp(num(v.n, 1), 0.1, 20);
      const q = num(v.q, 1);
      const T = clamp(num(v.temp, 298.15), 100, 1200);
      if (!(q > 0) || nEl <= 0) {
        return head('Nernst Equation Calculator') + '\n' +
          'Enter a standard potential in volts, the number of electrons transferred\n' +
          'and a reaction quotient Q greater than zero.\n' +
          'E = E0 - (RT / nF) ln Q, with R = 8.314 J/mol K and F = 96,485 C/mol.';
      }
      const F = 96485.332;
      const R = 8.314462;
      const slope = (R * T) / (nEl * F);
      const e = e0 - slope * Math.log(q);
      const e25 = e0 - (0.05916 / nEl) * Math.log10(q);
      const dG = -nEl * F * e;
      const dG0 = -nEl * F * e0;
      const kEq = Math.exp((nEl * F * e0) / (R * T));
      const spont = e > 0;
      return head('Nernst Equation Calculator') + '\n' +
        kv('E0', n2(e0, 4) + ' V') + '\n' +
        kv('n', n2(nEl, 0) + ' electron(s)') + '\n' +
        kv('Q', q.toExponential(3)) + '\n' +
        kv('Temperature', n2(T, 2) + ' K (' + n2(T - 273.15, 1) + ' deg C)') + '\n\n' +
        sub('Cell potential') + '\n' +
        kv('E', n2(e, 4) + ' V') + '\n' +
        kv('Nernst slope RT/nF', n2(slope, 5) + ' V per ln unit') + '\n' +
        kv('At 25 deg C', n2(e25, 4) + ' V  (0.05916/n x log10 Q)') + '\n' +
        kv('Shift from E0', (e - e0 >= 0 ? '+' : '') + n2((e - e0) * 1000, 2) + ' mV') + '\n' +
        kv('Verdict', spont ? 'positive E - the cell runs spontaneously as written' : 'negative E - the reverse reaction is favoured') + '\n\n' +
        sub('Thermodynamics') + '\n' +
        kv('dG', n2(dG / 1000, 4) + ' kJ/mol') + '\n' +
        kv('dG0', n2(dG0 / 1000, 4) + ' kJ/mol') + '\n' +
        kv('Equilibrium constant K', kEq > 1e12 || kEq < 1e-12 ? kEq.toExponential(3) : n2(kEq, 4)) + '\n' +
        kv('Max work', n2(Math.abs(dG) / 1000, 3) + ' kJ/mol') + '\n' +
        kv('Q at equilibrium', kEq > 1e12 || kEq < 1e-12 ? kEq.toExponential(3) : n2(kEq, 4)) + '\n\n' +
        sub('Reading the result') + '\n' +
        kv('Le Chatelier', q < 1 ? 'products are scarce, so the forward push is stronger than at standard conditions' : 'products are in excess, so the potential drops below E0') + '\n' +
        kv('Practical note', 'measured potentials also include junction and overpotential losses of 10-100 mV') + '\n\n' +
        note('activities, not concentrations, belong in Q. For concentrated electrolytes replace each concentration with its activity coefficient times concentration; the ideal-gas and ideal-solution assumptions behind this formula then hold better.');
    }
  });

  /* ================================================================== *
   * 40. Normality Calculator
   * ================================================================== */
  add({
    id: 'normality-calculator',
    name: 'Normality Calculator',
    group: 'Chemical Calculators',
    desc: 'Finds normality from molarity, from a weighed mass or from titration data, and converts back to molarity.',
    fields: [
      S('mode', 'Calculation', ['From molarity and n-factor', 'From mass and volume', 'From titration (N1V1 = N2V2)'], 'From molarity and n-factor'),
      F('molarity', 'Molarity (mol/L)', 0.1),
      F('nFactor', 'n-factor (H+ or electron equivalents)', 2),
      F('mass', 'Mass of solute (g)', 4.0),
      F('mw', 'Molar mass (g/mol)', 40),
      F('volume', 'Solution volume (mL)', 1000),
      F('n1', 'Titrant normality N1', 0.1),
      F('v1', 'Titrant volume V1 (mL)', 25),
      F('v2', 'Analyte volume V2 (mL)', 20)
    ],
    run(v) {
      const mode = pick(['From molarity and n-factor', 'From mass and volume', 'From titration (N1V1 = N2V2)'], str(v.mode, 'From molarity and n-factor'));
      const nf = clamp(num(v.nFactor, 1), 0.1, 10);
      if (mode.indexOf('molarity') >= 0) {
        const M = num(v.molarity, 0);
        if (!(M > 0)) {
          return head('Normality Calculator') + '\n' +
            'Enter a molarity above zero. Normality N = molarity x n-factor, where the\n' +
            'n-factor counts equivalents per mole: 1 for HCl, 2 for H2SO4, 3 for\n' +
            'H3PO4, and the electron count for redox reagents.';
        }
        const N = M * nf;
        const gPerL = M * num(v.mw, 40);
        return head('Normality Calculator') + '\n' +
          kv('Mode', mode) + '\n' +
          kv('Molarity', n2(M, 4) + ' mol/L') + '\n' +
          kv('n-factor', n2(nf, 2)) + '\n\n' +
          sub('Result') + '\n' +
          kv('Normality', n2(N, 4) + ' eq/L (N)') + '\n' +
          kv('Equivalents per litre', n2(N, 4) + ' eq') + '\n' +
          kv('Milliequivalents per mL', n2(N, 4) + ' meq/mL') + '\n' +
          kv('Grams per litre', n2(gPerL, 3) + ' g/L using ' + n2(num(v.mw, 40), 2) + ' g/mol') + '\n' +
          kv('Equivalent mass', n2(safeDiv(num(v.mw, 40), nf, 0), 3) + ' g/eq') + '\n\n' +
          sub('Check') + '\n' +
          kv('Relation', 'N = M x n, so M = N / n = ' + n2(safeDiv(N, nf, 0), 4) + ' mol/L') + '\n' +
          kv('Common n-factors', 'HCl 1, H2SO4 2, H3PO4 3, NaOH 1, Ca(OH)2 2, KMnO4 5 (acidic)') + '\n\n' +
          note('normality depends on the reaction, not just the compound: KMnO4 is 5 N at 1 M in acid but 3 N in neutral solution. State the reaction when reporting normality.');
      }
      if (mode.indexOf('mass') >= 0) {
        const mass = num(v.mass, 0);
        const mw = num(v.mw, 0);
        const vol = num(v.volume, 0);
        if (!(mass > 0) || !(mw > 0) || !(vol > 0)) {
          return head('Normality Calculator') + '\n' +
            'Enter mass, molar mass and solution volume, all above zero.\n' +
            'N = (mass / equivalent mass) / volume in litres.';
        }
        const M = (mass / mw) / (vol / 1000);
        const N = M * nf;
        return head('Normality Calculator') + '\n' +
          kv('Mode', mode) + '\n' +
          kv('Solute mass', n2(mass, 3) + ' g in ' + n2(vol, 1) + ' mL') + '\n' +
          kv('Molar mass / n-factor', n2(mw, 3) + ' g/mol / ' + n2(nf, 2)) + '\n\n' +
          sub('Result') + '\n' +
          kv('Moles', n2(mass / mw, 5) + ' mol') + '\n' +
          kv('Molarity', n2(M, 5) + ' mol/L') + '\n' +
          kv('Normality', n2(N, 5) + ' eq/L') + '\n' +
          kv('Equivalent mass', n2(mw / nf, 3) + ' g/eq') + '\n' +
          kv('Equivalents', n2(mass / (mw / nf), 5) + ' eq') + '\n' +
          kv('Dilution note', 'to make it from a stronger stock: C1V1 = C2V2 using normality consistently') + '\n\n' +
          note('assumes the solute is pure and fully dissolved with no volume change on mixing. For hygroscopic solids such as NaOH, standardise against KHP rather than trusting the weighed mass.');
      }
      const n1 = num(v.n1, 0);
      const v1 = num(v.v1, 0);
      const v2 = num(v.v2, 0);
      if (!(n1 > 0) || !(v1 > 0) || !(v2 > 0)) {
        return head('Normality Calculator') + '\n' +
          'Enter titrant normality, titrant volume and analyte volume, all above zero.\n' +
          'At the equivalence point N1 x V1 = N2 x V2.';
      }
      const n2v = (n1 * v1) / v2;
      const molesAnalyte = n2v / nf;
      return head('Normality Calculator') + '\n' +
        kv('Mode', mode) + '\n' +
        kv('Titrant', n2(n1, 4) + ' N, ' + n2(v1, 2) + ' mL = ' + n2(n1 * v1 / 1000, 5) + ' eq') + '\n' +
        kv('Analyte volume', n2(v2, 2) + ' mL') + '\n\n' +
        sub('Result') + '\n' +
        kv('Analyte normality', n2(n2v, 5) + ' eq/L') + '\n' +
        kv('Analyte molarity', n2(molesAnalyte, 5) + ' mol/L (n-factor ' + n2(nf, 2) + ')') + '\n' +
        kv('Milliequivalents', n2(n2v * v2, 4) + ' meq') + '\n' +
        kv('Balance check', 'N1V1 = ' + n2(n1 * v1, 4) + ' vs N2V2 = ' + n2(n2v * v2, 4)) + '\n' +
        kv('Titration ratio', '1 mL of titrant neutralises ' + n2(safeDiv(v2, v1, 0), 3) + ' mL of analyte') + '\n\n' +
        sub('Good practice') + '\n' +
        '  - use three concordant titres within 0.1 mL\n' +
        '  - subtract the blank titration volume if the indicator needs one\n' +
        '  - record the burette temperature if the lab swings more than 5 deg C\n\n' +
        note('this treats the reaction as exactly 1:1 in equivalents. If the stoichiometry is different (for example a 1:2 complexation), divide by the equivalent ratio before reporting normality.');
    }
  });

  /* ================================================================== *
   * 41. Osmotic Pressure Calculator
   * ================================================================== */
  add({
    id: 'osmotic-pressure-calculator',
    name: 'Osmotic Pressure Calculator',
    group: 'Chemical Calculators',
    desc: 'Computes osmotic pressure, osmolarity and tonicity from solute mass, molar mass, volume, temperature and i.',
    fields: [
      X('formula', 'Solute formula (optional)', 'NaCl'),
      F('mass', 'Solute mass (g)', 9),
      F('mw', 'Molar mass if formula blank (g/mol)', 58.44),
      F('volume', 'Solution volume (mL)', 1000),
      F('temp', 'Temperature (K)', 310.15),
      F('i', 'van\'t Hoff factor i', 2)
    ],
    run(v) {
      const f = parseFormula(str(v.formula, ''));
      const mw = f.mass > 0 ? f.mass : num(v.mw, 0);
      const mass = num(v.mass, 0);
      const vol = num(v.volume, 0);
      const T = clamp(num(v.temp, 310.15), 250, 350);
      const i = clamp(num(v.i, 1), 0.1, 10);
      if (!(mw > 0) || !(mass > 0) || !(vol > 0)) {
        return head('Osmotic Pressure Calculator') + '\n' +
          'Enter solute mass, molar mass and solution volume, all above zero.\n' +
          'Pi = i x M x R x T, with R = 0.082057 L atm / mol K.';
      }
      const M = (mass / mw) / (vol / 1000);
      const osmolar = i * M;
      const atm = osmolar * 0.082057366 * T;
      const blood = 0.29;
      const ratio = osmolar / blood;
      const tonic = ratio < 0.9 ? 'hypotonic' : ratio <= 1.1 ? 'isotonic (blood is about 0.29 osmol/L)' : 'hypertonic';
      return head('Osmotic Pressure Calculator') + '\n' +
        kv('Solute', str(v.formula, 'custom') + ' (' + n2(mw, 3) + ' g/mol)') + '\n' +
        kv('Amount', n2(mass, 3) + ' g in ' + n2(vol, 1) + ' mL') + '\n' +
        kv('Temperature', n2(T, 2) + ' K (' + n2(T - 273.15, 1) + ' deg C)') + '\n' +
        kv('van\'t Hoff factor', n2(i, 2)) + '\n\n' +
        sub('Result') + '\n' +
        kv('Molarity', n2(M, 5) + ' mol/L') + '\n' +
        kv('Osmolarity', n2(osmolar, 4) + ' osmol/L (' + n2(osmolar * 1000, 1) + ' mOsm/L)') + '\n' +
        kv('Osmotic pressure', n2(atm, 4) + ' atm') + '\n' +
        kv('In kPa', n2(atm * 101.325, 2) + ' kPa') + '\n' +
        kv('In mmHg', n2(atm * 760, 1) + ' mmHg') + '\n' +
        kv('In bar', n2(atm * 1.01325, 4) + ' bar') + '\n\n' +
        sub('Tonicity') + '\n' +
        kv('Compared with plasma', pct(ratio, 0) + ' of 0.29 osmol/L') + '\n' +
        kv('Classification', tonic) + '\n' +
        kv('Cell effect', tonic === 'isotonic (blood is about 0.29 osmol/L)' ? 'no net water movement' : tonic === 'hypotonic' ? 'water enters cells, they swell' : 'water leaves cells, they shrink') + '\n' +
        kv('Dilution to isotonic', tonic === 'hypertonic' ? 'dilute 1 part in ' + n2(ratio, 2) + ' parts total volume' : 'already at or below plasma osmolality') + '\n\n' +
        note('osmotic pressure is a colligative property: it counts particles, not chemistry. Activity coefficients make real values 5-20% lower than this ideal estimate at physiological strength, so clinical fluids are checked against measured osmolality.');
    }
  });

  /* ================================================================== *
   * 42. Percent Composition Calculator
   * ================================================================== */
  add({
    id: 'percent-composition-calculator',
    name: 'Percent Composition Calculator',
    group: 'Chemical Calculators',
    desc: 'Breaks a formula into molar mass, per-element mass percentages and the mass of each element in a sample.',
    fields: [
      X('formula', 'Chemical formula', 'CuSO4.5H2O'),
      F('sample', 'Sample mass (g)', 25)
    ],
    run(v) {
      const f = parseFormula(str(v.formula, 'CuSO4.5H2O'));
      if (!Object.keys(f.counts).length || !(f.mass > 0)) {
        return head('Percent Composition Calculator') + '\n' +
          'Enter a valid formula such as H2O, Ca(OH)2, Fe2(SO4)3 or CuSO4.5H2O.\n' +
          'Parentheses are multiplied, and a dot marks a hydrate.';
      }
      const sample = num(v.sample, 0);
      const keys = Object.keys(f.counts);
      const totalAtoms = keys.reduce((a, k) => a + f.counts[k], 0);
      const rows = keys.map((k) => {
        const el = ELMAP[k.toLowerCase()];
        const m = el.mass * f.counts[k];
        return row([k, el.name, n2(f.counts[k], 0), n2(el.mass, 3), n2(m, 3), n2((m / f.mass) * 100, 2) + '%', sample > 0 ? n2((m / f.mass) * sample, 3) : '-'], [4, 13, 5, 9, 9, 8, 9]);
      });
      const sorted = keys.slice().sort((a, b) => (f.counts[b] * ELMAP[b.toLowerCase()].mass) - (f.counts[a] * ELMAP[a.toLowerCase()].mass));
      return head('Percent Composition Calculator') + '\n' +
        kv('Formula', str(v.formula, 'CuSO4.5H2O')) + '\n' +
        kv('Molar mass', n2(f.mass, 3) + ' g/mol') + '\n' +
        kv('Atoms per formula unit', totalAtoms) + '\n' +
        kv('Elements', keys.length) + '\n\n' +
        sub('Composition') + '\n' +
        row(['el', 'name', 'count', 'g/mol', 'mass', '%', 'sample g'], [4, 13, 5, 9, 9, 8, 9]) + '\n' +
        row(['--', '----', '-----', '-----', '----', '-', '--------'], [4, 13, 5, 9, 9, 8, 9]) + '\n' +
        rows.join('\n') + '\n' +
        kv('Total', '', 1).slice(0, 0) + row(['', '', n2(totalAtoms, 0), '', n2(f.mass, 3), '100.00%', sample > 0 ? n2(sample, 3) : '-'], [4, 13, 5, 9, 9, 8, 9]) + '\n\n' +
        sub('Highlights') + '\n' +
        kv('Largest contribution', sorted[0] + ' at ' + n2((f.counts[sorted[0]] * ELMAP[sorted[0].toLowerCase()].mass / f.mass) * 100, 2) + '% of the mass') + '\n' +
        kv('Smallest contribution', sorted[sorted.length - 1] + ' at ' + n2((f.counts[sorted[sorted.length - 1]] * ELMAP[sorted[sorted.length - 1].toLowerCase()].mass / f.mass) * 100, 2) + '%') + '\n' +
        kv('Mass fraction', n2((f.counts[sorted[0]] * ELMAP[sorted[0].toLowerCase()].mass) / f.mass, 4)) + '\n' +
        (sample > 0 ? kv('In ' + n2(sample, 3) + ' g of sample', n2(sample / f.mass, 4) + ' mol of formula units') : '') + '\n\n' +
        note('percentages use standard atomic weights and assume a pure compound. Hydrate waters count in the molar mass, the five waters in CuSO4.5H2O are 36% of its mass.');
    }
  });

  /* ================================================================== *
   * 43. pH Calculator
   * ================================================================== */
  add({
    id: 'ph-calculator',
    name: 'pH Calculator',
    group: 'Chemical Calculators',
    desc: 'Solves pH, pOH and dissociation for strong and weak acids, bases and buffers, including the quadratic case.',
    fields: [
      S('mode', 'System', ['Strong acid', 'Strong base', 'Weak acid (Ka)', 'Weak base (Kb)', 'Buffer (pKa + ratio)'], 'Weak acid (Ka)'),
      F('conc', 'Concentration (mol/L)', 0.1),
      F('ka', 'Ka', 1.8e-5),
      F('kb', 'Kb', 1.8e-5),
      F('pka', 'pKa (buffer mode)', 4.76),
      F('ratio', 'Base / acid ratio (buffer mode)', 1),
      F('temp', 'Temperature (deg C)', 25)
    ],
    run(v) {
      const mode = pick(['Strong acid', 'Strong base', 'Weak acid (Ka)', 'Weak base (Kb)', 'Buffer (pKa + ratio)'], str(v.mode, 'Weak acid (Ka)'));
      const C = num(v.conc, 0);
      const T = clamp(num(v.temp, 25), 0, 100);
      const kw = 1e-14 * Math.pow(1.0, (T - 25) / 25); // small temperature nudge
      const pKw = -Math.log10(kw);
      const form = (h, extra) => {
        const pH = -Math.log10(Math.max(h, 1e-300));
        const oh = kw / Math.max(h, 1e-300);
        const pOH = -Math.log10(Math.max(oh, 1e-300));
        return head('pH Calculator') + '\n' +
          kv('System', mode) + '\n' +
          kv('Temperature', n2(T, 1) + ' deg C (pKw ' + n2(pKw, 3) + ')') + '\n' +
          (extra ? extra + '\n' : '') +
          '\n' + sub('Result') + '\n' +
          kv('pH', n2(pH, 3)) + '\n' +
          kv('pOH', n2(pOH, 3)) + '\n' +
          kv('[H+]', h.toExponential(3) + ' mol/L') + '\n' +
          kv('[OH-]', oh.toExponential(3) + ' mol/L') + '\n' +
          kv('Solution', pH < 6.5 ? 'acidic' : pH > 7.5 ? 'basic' : 'near neutral') + '\n' +
          kv('pH + pOH', n2(pH + pOH, 3) + ' (must equal pKw)') + '\n';
      };
      if (mode === 'Buffer (pKa + ratio)') {
        const pka = clamp(num(v.pka, 4.76), -5, 25);
        const ratio = num(v.ratio, 0);
        if (!(ratio > 0)) {
          return head('pH Calculator') + '\n' +
            'For buffer mode enter a base/acid ratio above zero, for example 1 for an\n' +
            'equimolar buffer (pH equals pKa) or 0.1 for mostly acid.';
        }
        const pH = pka + Math.log10(ratio);
        return form(Math.pow(10, -pH), kv('pKa', n2(pka, 2)) + '\n' + kv('Ratio [A-]/[HA]', n2(ratio, 4)) + '\n' + kv('Ionised fraction', pct(ratio / (1 + ratio), 1))) +
          '\n' + sub('Buffer notes') + '\n' +
          kv('Capacity window', n2(pka - 1, 2) + ' to ' + n2(pka + 1, 2)) + '\n' +
          kv('Practical tip', 'prepare at the target pH from the salt and titrate the acid in') + '\n\n' +
          note('buffer pH is only weakly affected by dilution, but capacity scales with total concentration.');
      }
      if (!(C > 0)) {
        return head('pH Calculator') + '\n' +
          'Enter an analytical concentration above zero (mol/L), for example 0.1 for\n' +
          'a tenth-molar solution. For weak acids also give Ka or Kb.\n' +
          'pH = -log10[H+], and [H+][OH-] = 1e-14 at 25 deg C.';
      }
      if (mode === 'Strong acid') {
        const h = C;
        return form(h, kv('Assumption', 'complete dissociation, so [H+] = C') + '\n' + kv('Check', C < 1e-6 ? 'very dilute - water autoionisation matters, treat with the full charge balance' : 'concentration well above 1e-7, so water contributes negligibly'));
      }
      if (mode === 'Strong base') {
        const oh = C;
        return form(kw / oh, kv('Assumption', 'complete dissociation, so [OH-] = C'));
      }
      if (mode === 'Weak acid (Ka)') {
        const ka = num(v.ka, 0);
        if (!(ka > 0)) {
          return head('pH Calculator') + '\n' +
            'Enter a Ka above zero (for example 1.8e-5 for acetic acid) or switch to\n' +
            'the buffer mode if you know pKa and the ratio.';
        }
        const x = (-ka + Math.sqrt(ka * ka + 4 * ka * C)) / 2;
        const pctIon = (x / C) * 100;
        return form(x, kv('Ka', ka.toExponential(3)) + '\n' + kv('pKa', n2(-Math.log10(ka), 3)) + '\n' +
          kv('Dissociation', n2(pctIon, 2) + '% of the acid ionised') + '\n' +
          kv('Approximation check', C / ka > 400 ? 'C/Ka > 400, so the exact and approximate forms agree' : 'C/Ka = ' + n2(C / ka, 0) + ', quadratic solution used')) +
          '\n' + sub('Species at equilibrium') + '\n' +
          kv('[HA] remaining', (C - x).toExponential(3) + ' mol/L') + '\n' +
          kv('[A-]', x.toExponential(3) + ' mol/L') + '\n' +
          kv('Degree of dissociation', n2(pctIon / 100, 5)) + '\n\n' +
          note('this neglects activity coefficients and the water contribution. Below 1e-6 M acid, or in high ionic strength media, the real pH differs noticeably.');
      }
      const kb = num(v.kb, 0);
      if (!(kb > 0)) {
        return head('pH Calculator') + '\n' +
          'Enter a Kb above zero (ammonia is 1.8e-5) to solve a weak base.';
      }
      const x = (-kb + Math.sqrt(kb * kb + 4 * kb * C)) / 2;
      const pOH = -Math.log10(x);
      const pctIon = (x / C) * 100;
      return form(kw / x, kv('Kb', kb.toExponential(3)) + '\n' + kv('pKb', n2(-Math.log10(kb), 3)) + '\n' +
        kv('pOH from [OH-]', n2(pOH, 3)) + '\n' + kv('Dissociation', n2(pctIon, 2) + '% ionised')) +
        '\n' + sub('Species at equilibrium') + '\n' +
        kv('[B] remaining', (C - x).toExponential(3) + ' mol/L') + '\n' +
        kv('[BH+]', x.toExponential(3) + ' mol/L') + '\n' +
        kv('Approximation check', C / kb > 400 ? 'C/Kb > 400, ideal' : 'C/Kb = ' + n2(C / kb, 0) + ', quadratic solution used') + '\n\n' +
        note('Kb and Ka are linked by Ka x Kb = Kw for a conjugate pair, so you can convert instead of looking both up.');
    }
  });

  /* ================================================================== *
   * 44. Stoichiometry Calculator
   * ================================================================== */
  add({
    id: 'stoichiometry-calculator',
    name: 'Stoichiometry Calculator',
    group: 'Chemical Calculators',
    desc: 'Balances an equation and converts every species to moles and grams from the amount you supply.',
    fields: [
      X('equation', 'Unbalanced equation', 'C3H8 + O2 -> CO2 + H2O'),
      TA('amounts', 'What you have (species = mass or mol)', 'C3H8 = 44 g'),
      F('excess', 'Excess reagent planned (%)', 0)
    ],
    run(v) {
      const b = balanceEquation(str(v.equation, 'C3H8 + O2 -> CO2 + H2O'));
      if (b.error) {
        return head('Stoichiometry Calculator') + '\n' + b.error + '\n\n' +
          'Example input: C3H8 + O2 -> CO2 + H2O\n' +
          'The coefficients are found by element balance, so you do not need to\n' +
          'balance the equation yourself.';
      }
      const amts = parseAmounts(str(v.amounts, ''));
      const exPct = clamp(num(v.excess, 0), 0, 200);
      let extent = null;
      let basisNote = '';
      if (amts.length) {
        const cands = [];
        amts.forEach((a) => {
          b.species.forEach((s, i) => {
            if (s.side === 0 && s.formula.toLowerCase() === a.formula.toLowerCase()) {
              const moles = a.moles !== null ? a.moles : (a.grams || 0) / (s.mass || 1);
              cands.push({ i, moles, formula: s.formula, given: n2(a.qty, 3) + ' ' + a.unit });
            }
          });
        });
        if (!cands.length) {
          return head('Stoichiometry Calculator') + '\n' +
            'Balanced equation: ' + eqText(b) + '\n\n' +
            'None of the amounts matched a reactant. Reactants: ' +
            b.species.filter((s) => s.side === 0).map((s) => s.formula).join(', ') + '\n' +
            'Write ' + b.species.filter((s) => s.side === 0)[0].formula + ' = 10 g (units g, kg, mg, mol, mmol).';
        }
        const ratios = cands.map((c) => ({ ...c, r: c.moles / b.coeffs[c.i] }));
        ratios.sort((x, y) => x.r - y.r);
        extent = ratios[0].r;
        basisNote = ratios.length > 1
          ? 'limiting reactant is ' + ratios[0].formula + ' (' + ratios[0].given + ')'
          : 'single reactant basis: ' + ratios[0].formula + ' (' + ratios[0].given + ')';
      }
      const rows = b.species.map((s, i) => {
        const mol = extent === null ? null : extent * b.coeffs[i];
        return row([s.formula, s.side === 0 ? 'reactant' : 'product', String(b.coeffs[i]), n2(s.mass, 2),
          mol === null ? '-' : n2(mol, 4), mol === null ? '-' : n2(mol * s.mass, 2),
          mol === null ? '-' : n2(mol * s.mass * (1 + exPct / 100), 2)], [10, 8, 5, 9, 9, 9, 9]);
      });
      return head('Stoichiometry Calculator') + '\n' +
        kv('Balanced equation', eqText(b)) + '\n' +
        kv('Balance check', b.balancedOk ? 'all elements balance' : 'warning: could not verify the balance') + '\n' +
        kv('Basis', basisNote || 'no amount supplied - showing coefficients only') + '\n' +
        kv('Extent of reaction', extent === null ? 'n/a' : n2(extent, 5) + ' mol') + '\n\n' +
        sub('Species table') + '\n' +
        row(['species', 'role', 'coef', 'g/mol', 'mol', 'mass g', 'with excess'], [10, 8, 5, 9, 9, 9, 9]) + '\n' +
        row(['-------', '------', '----', '-----', '---', '------', '-----------'], [10, 8, 5, 9, 9, 9, 9]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('Element balance') + '\n' +
        b.check.map((c) => kv('  ' + c.el, n2(c.l, 3) + ' left / ' + n2(c.r, 3) + ' right')).join('\n') + '\n' +
        '\n' + sub('Notes') + '\n' +
        kv('Molar masses', 'computed from standard atomic weights') + '\n' +
        kv('Limiting test', 'the smallest moles/coefficient ratio sets the extent') + '\n' +
        kv('Excess planned', n2(exPct, 0) + '% added on top of every product mass') + '\n' +
        (extent === null ? '\nEnter amounts such as "' + b.species[0].formula + ' = 10 g" for a full table.\n' : '\n') +
        note('stoichiometry gives the maximum from the balanced equation. Real reactions stop short of it because of equilibrium, side products and incomplete mixing.');
    }
  });

  /* ================================================================== *
   * 45. Theoretical Yield Calculator
   * ================================================================== */
  add({
    id: 'theoretical-yield-calculator',
    name: 'Theoretical Yield Calculator',
    group: 'Chemical Calculators',
    desc: 'Finds the limiting reactant, the theoretical mass of your product, percent yield and atom economy.',
    fields: [
      X('equation', 'Unbalanced equation', 'CaCO3 -> CaO + CO2'),
      TA('amounts', 'Reactant amounts', 'CaCO3 = 100 g'),
      X('product', 'Product to collect', 'CaO'),
      F('actual', 'Mass actually obtained (g)', 50),
      F('purity', 'Product purity (%)', 95)
    ],
    run(v) {
      const b = balanceEquation(str(v.equation, 'CaCO3 -> CaO + CO2'));
      if (b.error) {
        return head('Theoretical Yield Calculator') + '\n' + b.error + '\n\n' +
          'Example: CaCO3 -> CaO + CO2 with amounts CaCO3 = 100 g.';
      }
      const amts = parseAmounts(str(v.amounts, ''));
      if (!amts.length) {
        return head('Theoretical Yield Calculator') + '\n' +
          'Balanced equation: ' + eqText(b) + '\n\n' +
          'Enter the limiting reactant amount, for example CaCO3 = 100 g.\n' +
          'Then the calculator returns the theoretical product mass, percent yield\n' +
          'and atom economy.';
      }
      const cands = [];
      amts.forEach((a) => {
        b.species.forEach((s, i) => {
          if (s.side === 0 && s.formula.toLowerCase() === a.formula.toLowerCase()) {
            const moles = a.moles !== null ? a.moles : (a.grams || 0) / (s.mass || 1);
            cands.push({ i, moles, formula: s.formula });
          }
        });
      });
      if (!cands.length) {
        return head('Theoretical Yield Calculator') + '\n' +
          'Balanced equation: ' + eqText(b) + '\n\n' +
          'No supplied amount matched a reactant (' +
          b.species.filter((s) => s.side === 0).map((s) => s.formula).join(', ') + ').';
      }
      const ratios = cands.map((c) => ({ ...c, r: c.moles / b.coeffs[c.i] })).sort((x, y) => x.r - y.r);
      const extent = ratios[0].r;
      const prodName = str(v.product, b.species.filter((s) => s.side === 1).map((s) => s.formula)[0] || '');
      const prodIdx = b.species.findIndex((s) => s.side === 1 && s.formula.toLowerCase() === prodName.toLowerCase());
      if (prodIdx < 0) {
        return head('Theoretical Yield Calculator') + '\n' +
          'Balanced equation: ' + eqText(b) + '\n\n' +
          '"' + prodName + '" is not a product in this equation. Products: ' +
          b.species.filter((s) => s.side === 1).map((s) => s.formula).join(', ') + '.';
      }
      const prod = b.species[prodIdx];
      const theo = extent * b.coeffs[prodIdx] * prod.mass;
      const actual = num(v.actual, 0);
      const purity = clamp(num(v.purity, 100), 1, 100);
      const pureActual = actual * (purity / 100);
      const pctYield = theo > 0 ? (pureActual / theo) * 100 : 0;
      const reactantMass = b.species.reduce((a, s, i) => a + (s.side === 0 ? b.coeffs[i] * s.mass : 0), 0);
      const productMass = b.species.reduce((a, s, i) => a + (s.side === 1 ? b.coeffs[i] * s.mass : 0), 0);
      const atomEconomy = reactantMass > 0 ? (b.coeffs[prodIdx] * prod.mass / reactantMass) * 100 : 0;
      const waste = productMass - b.coeffs[prodIdx] * prod.mass;
      return head('Theoretical Yield Calculator') + '\n' +
        kv('Balanced equation', eqText(b)) + '\n' +
        kv('Limiting reactant', ratios[0].formula + ' at ' + n2(ratios[0].moles, 4) + ' mol') + '\n' +
        kv('Extent of reaction', n2(extent, 4) + ' mol') + '\n' +
        kv('Product', prod.formula + ' (' + n2(prod.mass, 2) + ' g/mol, coefficient ' + b.coeffs[prodIdx] + ')') + '\n\n' +
        sub('Yield') + '\n' +
        kv('Theoretical yield', n2(theo, 3) + ' g (' + n2(extent * b.coeffs[prodIdx], 4) + ' mol)') + '\n' +
        kv('Actual mass obtained', n2(actual, 3) + ' g at ' + n2(purity, 1) + '% purity') + '\n' +
        kv('Pure product mass', n2(pureActual, 3) + ' g') + '\n' +
        kv('Percent yield', n2(pctYield, 2) + '%  ' + bar(clamp(pctYield / 100, 0, 1), 20)) + '\n' +
        kv('Product lost or unreacted', n2(Math.max(0, theo - pureActual), 3) + ' g') + '\n\n' +
        sub('Efficiency') + '\n' +
        kv('Atom economy', n2(atomEconomy, 2) + '% of reactant mass ends up in the product') + '\n' +
        kv('By-product mass', n2(waste, 3) + ' g per extent unit') + '\n' +
        kv('Yield grade', pctYield >= 90 ? 'excellent' : pctYield >= 75 ? 'good' : pctYield >= 50 ? 'moderate - check purification losses' : 'low - check the limiting reactant and side reactions') + '\n' +
        kv('Other reactants', b.species.filter((s) => s.side === 0 && s.formula !== ratios[0].formula).map((s) => s.formula).join(', ') || 'none') + '\n\n' +
        note('percent yield above 100% means the product is wet or impure, or the assumed limiting reactant is wrong. Atom economy is a separate idea: it compares the product mass with all reactant mass the balanced equation requires.');
    }
  });

  /* ================================================================== *
   * 46. CMYK to Hex Converter
   * ================================================================== */
  const hexToRgb = (hex) => {
    let s = String(hex == null ? '' : hex).trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(s)) s = s.split('').map((c) => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
    return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) };
  };
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  const rgbToHsl = (r, g, b) => {
    const rr = r / 255;
    const gg = g / 255;
    const bb = b / 255;
    const max = Math.max(rr, gg, bb);
    const min = Math.min(rr, gg, bb);
    const l = (max + min) / 2;
    const d = max - min;
    let h = 0;
    let s = 0;
    if (d !== 0) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rr) h = ((gg - bb) / d + (gg < bb ? 6 : 0)) / 6;
      else if (max === gg) h = ((bb - rr) / d + 2) / 6;
      else h = ((rr - gg) / d + 4) / 6;
    }
    return { h: h * 360, s: s * 100, l: l * 100 };
  };
  const hslToRgb = (h, s, l) => {
    const hh = ((h % 360) + 360) % 360 / 360;
    const ss = clamp(s, 0, 100) / 100;
    const ll = clamp(l, 0, 100) / 100;
    if (ss === 0) {
      const v = Math.round(ll * 255);
      return { r: v, g: v, b: v };
    }
    const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
    const p = 2 * ll - q;
    const hue = (t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    return {
      r: Math.round(hue(hh + 1 / 3) * 255),
      g: Math.round(hue(hh) * 255),
      b: Math.round(hue(hh - 1 / 3) * 255)
    };
  };
  const cmykToRgb = (c, m, y, k) => {
    const cc = clamp(c, 0, 100) / 100;
    const mm = clamp(m, 0, 100) / 100;
    const yy = clamp(y, 0, 100) / 100;
    const kk = clamp(k, 0, 100) / 100;
    return {
      r: Math.round(255 * (1 - cc) * (1 - kk)),
      g: Math.round(255 * (1 - mm) * (1 - kk)),
      b: Math.round(255 * (1 - yy) * (1 - kk))
    };
  };
  const rgbToCmyk = (r, g, b) => {
    const rr = r / 255;
    const gg = g / 255;
    const bb = b / 255;
    const k = 1 - Math.max(rr, gg, bb);
    if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
    return {
      c: ((1 - rr - k) / (1 - k)) * 100,
      m: ((1 - gg - k) / (1 - k)) * 100,
      y: ((1 - bb - k) / (1 - k)) * 100,
      k: k * 100
    };
  };
  const relLum = (r, g, b) => {
    const f = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const contrast = (a, b) => {
    const l1 = relLum(a.r, a.g, a.b);
    const l2 = relLum(b.r, b.g, b.b);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  };
  const colorLabel = (r, g, b) => {
    const hsl = rgbToHsl(r, g, b);
    if (hsl.l < 8) return 'near black';
    if (hsl.l > 95) return 'near white';
    if (hsl.s < 10) return 'neutral grey';
    const names = [[15, 'red'], [45, 'orange'], [70, 'yellow'], [90, 'yellow-green'], [150, 'green'], [185, 'teal'], [205, 'cyan-blue'], [250, 'blue'], [275, 'indigo'], [300, 'violet'], [330, 'magenta'], [345, 'pink'], [361, 'red']];
    const base = names.find((n) => hsl.h < n[0])[1];
    const tone = hsl.l < 30 ? 'dark ' : hsl.l > 70 ? 'light ' : '';
    const mute = hsl.s < 30 ? 'muted ' : hsl.s > 80 ? 'vivid ' : '';
    return tone + mute + base;
  };

  add({
    id: 'cmyk-to-hex-converter',
    name: 'CMYK to Hex Converter',
    group: 'Color Tools',
    desc: 'Converts CMYK ink values to hex, RGB and HSL, with in-gamut warnings and a proofing note.',
    fields: [F('c', 'Cyan (%)', 30), F('m', 'Magenta (%)', 60), F('y', 'Yellow (%)', 80), F('k', 'Key / black (%)', 10)],
    run(v) {
      const c = num(v.c, 0);
      const m = num(v.m, 0);
      const y = num(v.y, 0);
      const k = num(v.k, 0);
      if (c < 0 || m < 0 || y < 0 || k < 0 || c > 100 || m > 100 || y > 100 || k > 100) {
        return head('CMYK to Hex Converter') + '\n' +
          'Each ink value must be between 0 and 100 percent. Enter C, M, Y and K as\n' +
          'percentages: 0, 0, 0, 0 is white paper and 0, 0, 0, 100 is solid black.';
      }
      const rgb = cmykToRgb(c, m, y, k);
      const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      const totalInk = c + m + y + k;
      const gamut = totalInk > 300 ? 'very heavy ink coverage - above 300% total, risky on uncoated stock' : totalInk > 240 ? 'heavy coverage, plan for drying time' : 'within normal press limits';
      const grey = Math.round(0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b);
      return head('CMYK to Hex Converter') + '\n' +
        kv('Input', 'C ' + n2(c, 1) + '%  M ' + n2(m, 1) + '%  Y ' + n2(y, 1) + '%  K ' + n2(k, 1) + '%') + '\n\n' +
        sub('Screen values') + '\n' +
        kv('Hex', hex) + '\n' +
        kv('RGB', rgb.r + ', ' + rgb.g + ', ' + rgb.b) + '\n' +
        kv('RGB 0-1', n2(rgb.r / 255, 3) + ', ' + n2(rgb.g / 255, 3) + ', ' + n2(rgb.b / 255, 3)) + '\n' +
        kv('HSL', n2(hsl.h, 0) + ' deg, ' + n2(hsl.s, 0) + '%, ' + n2(hsl.l, 0) + '%') + '\n' +
        kv('CSS', 'color: ' + hex + ';') + '\n\n' +
        sub('Print notes') + '\n' +
        kv('Total ink coverage', n2(totalInk, 0) + '% - ' + gamut) + '\n' +
        kv('Grey equivalent', '#' + [grey, grey, grey].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase()) + '\n' +
        kv('Rich black check', c > 0 && m > 0 && y > 0 && k > 0 ? 'four-colour black - keep text in K only for sharpness' : 'single-plate or partial black') + '\n' +
        kv('Paper effect', 'coated stock shows a wider gamut than uncoated for the same ink values') + '\n\n' +
        note('this is the simple device-independent CMYK -> RGB formula. Real press output depends on the ICC profile, dot gain and the substrate, so always proof a colour-critical job against the printer profile.');
    }
  });

  /* ================================================================== *
   * 47. Color Inverter
   * ================================================================== */
  add({
    id: 'color-inverter',
    name: 'Color Inverter',
    group: 'Color Tools',
    desc: 'Inverts a colour, then reports the complement, luminance and WCAG contrast against white and black.',
    fields: [X('color', 'Colour (hex or rgb)', '#1F6FEB'), F('alpha', 'Opacity (%)', 100)],
    run(v) {
      const raw = str(v.color, '#1F6FEB');
      let rgb = hexToRgb(raw);
      if (!rgb) {
        const m = /rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})/i.exec(raw);
        if (m) rgb = { r: clamp(+m[1], 0, 255), g: clamp(+m[2], 0, 255), b: clamp(+m[3], 0, 255) };
      }
      if (!rgb) {
        return head('Color Inverter') + '\n' +
          'Enter a colour as a hex code (#1F6FEB or #1AF) or as rgb(31, 111, 235).\n' +
          'The inverter flips each channel with 255 - value, which is the same as\n' +
          'inverting the colour in a photo editor.';
      }
      const inv = { r: 255 - rgb.r, g: 255 - rgb.g, b: 255 - rgb.b };
      const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
      const invHex = rgbToHex(inv.r, inv.g, inv.b);
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      const comp = hslToRgb(hsl.h + 180, hsl.s, hsl.l);
      const lum = relLum(rgb.r, rgb.g, rgb.b);
      const cw = contrast(rgb, { r: 255, g: 255, b: 255 });
      const cb = contrast(rgb, { r: 0, g: 0, b: 0 });
      const alpha = clamp(num(v.alpha, 100), 0, 100);
      const better = cw >= cb ? 'white text' : 'black text';
      return head('Color Inverter') + '\n' +
        kv('Input', hex + ' = rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')') + '\n' +
        kv('HSL', n2(hsl.h, 0) + ' deg, ' + n2(hsl.s, 0) + '%, ' + n2(hsl.l, 0) + '%') + '\n\n' +
        sub('Inverted') + '\n' +
        kv('Inverted hex', invHex) + '\n' +
        kv('Inverted RGB', inv.r + ', ' + inv.g + ', ' + inv.b) + '\n' +
        kv('Inverted HSL', (() => { const h2 = rgbToHsl(inv.r, inv.g, inv.b); return n2(h2.h, 0) + ' deg, ' + n2(h2.s, 0) + '%, ' + n2(h2.l, 0) + '%'; })()) + '\n' +
        kv('CSS filter', 'filter: invert(1);  /* applied to this colour: ' + invHex + ' */') + '\n' +
        kv('Complement (hue +180)', rgbToHex(comp.r, comp.g, comp.b)) + '\n\n' +
        sub('Contrast') + '\n' +
        kv('Relative luminance', n2(lum, 4)) + '\n' +
        kv('Against white', n2(cw, 2) + ':1 ' + (cw >= 4.5 ? '- passes AA' : cw >= 3 ? '- passes AA large text only' : '- fails AA')) + '\n' +
        kv('Against black', n2(cb, 2) + ':1 ' + (cb >= 4.5 ? '- passes AA' : cb >= 3 ? '- passes AA large text only' : '- fails AA')) + '\n' +
        kv('Use for text', better) + '\n' +
        kv('Opacity', n2(alpha, 0) + '% -> rgba(' + inv.r + ', ' + inv.g + ', ' + inv.b + ', ' + n2(alpha / 100, 2) + ')') + '\n\n' +
        sub('Uses') + '\n' +
        '  - dark mode: invert light artwork, then re-invert photos selectively\n' +
        '  - accessible focus rings: pick the complement of the surface colour\n' +
        '  - map tiles and diagrams: inverted layers keep a similar perceived weight\n\n' +
        note('perceived brightness does not invert symmetrically. A mid-tone inverts to another mid-tone, but a light tint inverts to a dark shade, so check the contrast ratio again after inverting.');
    }
  });

  /* ================================================================== *
   * 48. Gradient Generator
   * ================================================================== */
  add({
    id: 'gradient-generator',
    name: 'Gradient Generator',
    group: 'Color Tools',
    desc: 'Builds the colour stops of a two-colour gradient, with CSS output in sRGB or linear light blending.',
    fields: [
      X('from', 'Start colour', '#0F1B33'),
      X('to', 'End colour', '#F2A93B'),
      F('steps', 'Stops', 7),
      S('direction', 'Direction', ['to right', 'to bottom', '135deg', 'to top right', '45deg'], 'to right'),
      S('space', 'Blend space', ['sRGB (screen default)', 'Linear light (smoother mid-tones)'], 'Linear light (smoother mid-tones)')
    ],
    run(v) {
      const a = hexToRgb(str(v.from, '#0F1B33'));
      const b = hexToRgb(str(v.to, '#F2A93B'));
      if (!a || !b) {
        return head('Gradient Generator') + '\n' +
          'Enter both colours as hex codes, for example #0F1B33 and #F2A93B.\n' +
          'Three-digit shorthand such as #08f also works.';
      }
      const n = clamp(Math.round(num(v.steps, 7)), 2, 24);
      const dir = pick(['to right', 'to bottom', '135deg', 'to top right', '45deg'], str(v.direction, 'to right'));
      const space = pick(['sRGB (screen default)', 'Linear light (smoother mid-tones)'], str(v.space, 'Linear light (smoother mid-tones)'));
      const toLin = (c) => {
        const s = c / 255;
        return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      const toSrgb = (x) => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055);
      const stops = [];
      for (let i = 0; i < n; i += 1) {
        const t = i / (n - 1);
        let r;
        let g;
        let bl;
        if (space.indexOf('Linear') === 0) {
          r = toSrgb(toLin(a.r) * (1 - t) + toLin(b.r) * t);
          g = toSrgb(toLin(a.g) * (1 - t) + toLin(b.g) * t);
          bl = toSrgb(toLin(a.b) * (1 - t) + toLin(b.b) * t);
        } else {
          r = a.r * (1 - t) + b.r * t;
          g = a.g * (1 - t) + b.g * t;
          bl = a.b * (1 - t) + b.b * t;
        }
        stops.push({ t, hex: rgbToHex(r, g, bl), pct: Math.round(t * 1000) / 10 });
      }
      const css = 'linear-gradient(' + dir + ', ' + stops.map((s) => s.hex + ' ' + n2(s.pct, 1) + '%').join(', ') + ')';
      const mid = stops[Math.floor((stops.length - 1) / 2)];
      const cw = contrast(hexToRgb(stops[0].hex), { r: 255, g: 255, b: 255 });
      return head('Gradient Generator') + '\n' +
        kv('Start', rgbToHex(a.r, a.g, a.b) + '  (' + colorLabel(a.r, a.g, a.b) + ')') + '\n' +
        kv('End', rgbToHex(b.r, b.g, b.b) + '  (' + colorLabel(b.r, b.g, b.b) + ')') + '\n' +
        kv('Stops', n + ' in ' + space) + '\n' +
        kv('Direction', dir) + '\n\n' +
        sub('Stops') + '\n' +
        stops.map((s) => '  ' + pad(n2(s.pct, 1) + '%', 7) + s.hex + '  ' + colorLabel(hexToRgb(s.hex).r, hexToRgb(s.hex).g, hexToRgb(s.hex).b)).join('\n') + '\n\n' +
        sub('CSS') + '\n' +
        '  background: ' + css + ';\n' +
        '  /* fallback for very old engines */\n' +
        '  background-color: ' + rgbToHex(a.r, a.g, a.b) + ';\n\n' +
        sub('Design notes') + '\n' +
        kv('Midpoint', mid.hex + ' at ' + n2(mid.pct, 1) + '%') + '\n' +
        kv('Contrast at the start', n2(cw, 2) + ':1 against white text') + '\n' +
        kv('Band-free?', 'yes for 8-bit output at these steps; add 1% noise if you see banding on OLED') + '\n' +
        kv('Text overlay', 'place text on the darker third, or add a scrim at rgba(0,0,0,0.35)') + '\n\n' +
        note('linear-light blending matches what a physical light gradient does, but many design tools default to sRGB. Compare both before you commit, because the midpoint colour can shift a full hue step.');
    }
  });

  /* ================================================================== *
   * 49. Hex to CMYK Converter
   * ================================================================== */
  add({
    id: 'hex-to-cmyk-converter',
    name: 'Hex to CMYK Converter',
    group: 'Color Tools',
    desc: 'Converts a hex colour to printable CMYK percentages, with RGB, HSL and ink-limit guidance.',
    fields: [X('hex', 'Hex colour', '#E4572E'), S('profile', 'Target', ['Coated FOGRA39', 'Uncoated FOGRA47', 'US Web Coated SWOP', 'Newsprint', 'Digital / office'], 'Coated FOGRA39')],
    run(v) {
      const rgb = hexToRgb(str(v.hex, '#E4572E'));
      if (!rgb) {
        return head('Hex to CMYK Converter') + '\n' +
          'Enter a hex colour such as #E4572E, #e4572e or the shorthand #e42.\n' +
          'Hexadecimal pairs are red, green and blue from 00 to FF.';
      }
      const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      const profile = pick(['Coated FOGRA39', 'Uncoated FOGRA47', 'US Web Coated SWOP', 'Newsprint', 'Digital / office'], str(v.profile, 'Coated FOGRA39'));
      const inkLimit = { 'Coated FOGRA39': 330, 'Uncoated FOGRA47': 300, 'US Web Coated SWOP': 300, Newsprint: 240, 'Digital / office': 999 }[profile];
      const total = cmyk.c + cmyk.m + cmyk.y + cmyk.k;
      const bolder = total < 40 ? 'light tint - check it survives on uncoated stock' : total > inkLimit ? 'over the ink limit for this profile' : 'inside the ink limit';
      return head('Hex to CMYK Converter') + '\n' +
        kv('Input', '#' + rgbToHex(rgb.r, rgb.g, rgb.b).slice(1) + ' = rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')') + '\n\n' +
        sub('Print values') + '\n' +
        kv('Cyan', n2(cmyk.c, 1) + '%') + '\n' +
        kv('Magenta', n2(cmyk.m, 1) + '%') + '\n' +
        kv('Yellow', n2(cmyk.y, 1) + '%') + '\n' +
        kv('Key (black)', n2(cmyk.k, 1) + '%') + '\n' +
        kv('One-line', 'C' + n2(cmyk.c, 0) + ' M' + n2(cmyk.m, 0) + ' Y' + n2(cmyk.y, 0) + ' K' + n2(cmyk.k, 0)) + '\n' +
        kv('Total ink', n2(total, 0) + '% of the ' + inkLimit + '% limit for ' + profile) + '\n\n' +
        sub('Other spaces') + '\n' +
        kv('HSL', n2(hsl.h, 0) + ' deg, ' + n2(hsl.s, 0) + '%, ' + n2(hsl.l, 0) + '%') + '\n' +
        kv('Colour name', colorLabel(rgb.r, rgb.g, rgb.b)) + '\n' +
        kv('Relative luminance', n2(relLum(rgb.r, rgb.g, rgb.b), 4)) + '\n' +
        kv('Greyscale tint', n2(100 - hsl.l, 0) + '% screen') + '\n\n' +
        sub('Prepress checks') + '\n' +
        kv('Verdict', bolder) + '\n' +
        kv('Black text', 'set body text as K only (0/0/0/100), never as four-colour black') + '\n' +
        kv('Rich black', 'for large solids use 40/30/30/100 on coated, 30/20/20/100 on uncoated') + '\n' +
        kv('Profile', profile + ' - convert in the design app, not by hand, for critical brand colours') + '\n\n' +
        note('hex -> CMYK here is the plain arithmetic inversion, which assumes an ideal press and no dot gain. Printed colour depends on the ICC profile and the stock, so a physical proof is the only reliable check.');
    }
  });

  /* ================================================================== *
   * 50. Image Color Picker
   * ================================================================== */
  add({
    id: 'image-color-picker',
    name: 'Image Color Picker',
    group: 'Color Tools',
    desc: 'Turns a click position into pixel coordinates, byte offsets and the exact ImageMagick commands to sample that pixel.',
    fields: [
      F('width', 'Image width (px)', 1920),
      F('height', 'Image height (px)', 1080),
      F('x', 'Sample X (px)', 640),
      F('y', 'Sample Y (px)', 420),
      S('format', 'Pixel format', ['PNG RGBA 8-bit', 'JPEG RGB 8-bit', 'PNG RGB 16-bit'], 'PNG RGBA 8-bit')
    ],
    run(v) {
      const w = Math.round(num(v.width, 0));
      const h = Math.round(num(v.height, 0));
      const x = Math.round(num(v.x, 0));
      const y = Math.round(num(v.y, 0));
      const fmt = pick(['PNG RGBA 8-bit', 'JPEG RGB 8-bit', 'PNG RGB 16-bit'], str(v.format, 'PNG RGBA 8-bit'));
      if (!(w > 0) || !(h > 0)) {
        return head('Image Color Picker') + '\n' +
          'Enter the image width and height in pixels, then the pixel you want to\n' +
          'sample. Coordinates are measured from the top-left corner, x to the right\n' +
          'and y downward.';
      }
      const cx = clamp(x, 0, w - 1);
      const cy = clamp(y, 0, h - 1);
      const bytesPer = fmt === 'PNG RGBA 8-bit' ? 4 : fmt === 'JPEG RGB 8-bit' ? 3 : 6;
      const offset = (cy * w + cx) * bytesPer;
      const inside = x >= 0 && y >= 0 && x < w && y < h;
      const diag = Math.sqrt(w * w + h * h);
      const ratio = w / h;
      const aspect = Math.abs(ratio - 16 / 9) < 0.02 ? '16:9' : Math.abs(ratio - 4 / 3) < 0.02 ? '4:3' : Math.abs(ratio - 3 / 2) < 0.02 ? '3:2' : Math.abs(ratio - 1) < 0.02 ? '1:1 square' : Math.abs(ratio - 9 / 16) < 0.02 ? '9:16 vertical' : 'custom (' + n2(ratio, 3) + ':1)';
      const thumb = Math.max(1, Math.round(Math.max(w, h) / 1600));
      return head('Image Color Picker') + '\n' +
        kv('Image', grp(w, 0) + ' x ' + grp(h, 0) + ' px, aspect ' + aspect) + '\n' +
        kv('Megapixels', n2((w * h) / 1e6, 2) + ' MP') + '\n' +
        kv('Diagonal', n2(diag, 0) + ' px') + '\n\n' +
        sub('Sample point') + '\n' +
        kv('Requested', '(' + grp(x, 0) + ', ' + grp(y, 0) + ')') + '\n' +
        kv('Clamped to image', '(' + grp(cx, 0) + ', ' + grp(cy, 0) + ')') + (inside ? '  inside bounds' : '  outside the image, moved to the edge') + '\n' +
        kv('Normalised', n2(cx / w, 4) + ' across, ' + n2(cy / h, 4) + ' down') + '\n' +
        kv('Pixel index (row-major)', grp(cy * w + cx, 0) + ' of ' + grp(w * h, 0)) + '\n' +
        kv('Byte offset', grp(offset, 0) + ' (at ' + bytesPer + ' bytes per pixel)') + '\n' +
        kv('Stream row', 'row ' + (cy + 1) + ', column ' + (cx + 1)) + '\n' +
        kv('Third of the frame', (cy < h / 3 ? 'top' : cy < (2 * h) / 3 ? 'middle' : 'bottom') + ', ' + (cx < w / 3 ? 'left' : cx < (2 * w) / 3 ? 'centre' : 'right')) + '\n\n' +
        sub('Sample it exactly') + '\n' +
        '  # single pixel as hex\n' +
        '  magick image.png -format "%[hex:p{' + cx + ',' + cy + '}]" info:\n' +
        '  # with alpha and 0-1 values\n' +
        '  magick image.png -format "%[pixel:p{' + cx + ',' + cy + '}]" info:\n' +
        '  # average a 5x5 patch for a stable reading\n' +
        '  magick image.png -crop 5x5+' + Math.max(0, cx - 2) + '+' + Math.max(0, cy - 2) + ' +repage -resize 1x1! -format "%[hex:p{0,0}]" info:\n' +
        '  # top colours in the whole image\n' +
        '  magick image.png -colors 8 -unique-colors txt:\n\n' +
        sub('Working notes') + '\n' +
        kv('Thumbnail cache', thumb > 1 ? 'the file is large; previews may be scaled by 1/' + thumb + ', so scale your coordinates back' : 'no scaling expected at this size') + '\n' +
        kv('Colour management', 'strip or convert with -profile sRGB.icc before comparing colours') + '\n' +
        kv('JPEG caveat', 'JPEG chroma subsampling shifts edge pixels by up to 2 px, so sample interior areas') + '\n\n' +
        note('the browser sandbox cannot decode your local image, so this page converts the position into exact pixel and byte addresses and prints the commands that read the real value locally.');
    }
  });

  /* ================================================================== *
   * 51. Random Color Generator
   * ================================================================== */
  add({
    id: 'random-color-generator',
    name: 'Random Color Generator',
    group: 'Color Tools',
    desc: 'Generates reproducible random colours from a seed, with hex, RGB, HSL and luminance for each.',
    fields: [
      F('count', 'How many colours', 8),
      F('seed', 'Seed (same seed = same colours)', 42),
      F('satMin', 'Minimum saturation (%)', 45),
      F('lightMin', 'Lightness range start (%)', 25),
      F('lightMax', 'Lightness range end (%)', 75)
    ],
    run(v) {
      const count = clamp(Math.round(num(v.count, 8)), 1, 40);
      let seed = Math.abs(Math.floor(num(v.seed, 42))) % 2147483647 || 1;
      const sMin = clamp(num(v.satMin, 45), 0, 100);
      const lMin = clamp(num(v.lightMin, 25), 0, 100);
      const lMax = clamp(num(v.lightMax, 75), lMin, 100);
      const next = () => {
        seed = (seed * 48271) % 2147483647;
        return seed / 2147483647;
      };
      const list = [];
      for (let i = 0; i < count; i += 1) {
        const h = next() * 360;
        const s = sMin + next() * (100 - sMin);
        const l = lMin + next() * (lMax - lMin);
        const rgb = hslToRgb(h, s, l);
        list.push({ h, s, l, rgb, hex: rgbToHex(rgb.r, rgb.g, rgb.b) });
      }
      const rows = list.map((c, i) => row([String(i + 1), c.hex, c.rgb.r + ',' + c.rgb.g + ',' + c.rgb.b, n2(c.h, 0) + ' deg ' + n2(c.s, 0) + '% ' + n2(c.l, 0) + '%', n2(relLum(c.rgb.r, c.rgb.g, c.rgb.b), 3), colorLabel(c.rgb.r, c.rgb.g, c.rgb.b)], [4, 9, 13, 22, 7, 18]));
      const css = list.map((c, i) => '  --color-' + (i + 1) + ': ' + c.hex + ';').join('\n');
      const lightest = list.slice().sort((a, b) => b.l - a.l)[0];
      const darkest = list.slice().sort((a, b) => a.l - b.l)[0];
      return head('Random Color Generator') + '\n' +
        kv('Count / seed', count + ' colours from seed ' + Math.floor(num(v.seed, 42))) + '\n' +
        kv('Constraints', 'saturation >= ' + n2(sMin, 0) + '%, lightness ' + n2(lMin, 0) + '-' + n2(lMax, 0) + '%') + '\n\n' +
        sub('Colours') + '\n' +
        row(['#', 'hex', 'rgb', 'hsl', 'lum', 'name'], [4, 9, 13, 22, 7, 18]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('CSS variables') + '\n' + css + '\n\n' +
        sub('Balance check') + '\n' +
        kv('Lightest', lightest.hex + ' (' + n2(lightest.l, 0) + '% lightness)') + '\n' +
        kv('Darkest', darkest.hex + ' (' + n2(darkest.l, 0) + '% lightness)') + '\n' +
        kv('Spread', n2(lightest.l - darkest.l, 0) + ' points of lightness') + '\n' +
        kv('Reproducible', 'yes - the same seed always returns this list') + '\n\n' +
        note('colours come from a Lehmer generator, so they are pseudo-random but fully reproducible. Random sets often clash; pick two and derive tints from them if you need a coherent palette.');
    }
  });

  /* ================================================================== *
   * 52. Random Color Palette Generator
   * ================================================================== */
  add({
    id: 'random-color-palette-generator',
    name: 'Random Color Palette Generator',
    group: 'Color Tools',
    desc: 'Builds a five-colour harmony palette from a seed colour, with CSS variables and contrast checks.',
    fields: [
      X('base', 'Base colour (hex, blank = random)', '#2F6FED'),
      S('harmony', 'Harmony', ['Complementary', 'Analogous', 'Triadic', 'Split complementary', 'Tetradic', 'Monochromatic'], 'Triadic'),
      F('seed', 'Seed for random base', 11),
      S('tone', 'Tone', ['Balanced', 'Pastel', 'Deep'], 'Balanced')
    ],
    run(v) {
      const seedVal = Math.abs(Math.floor(num(v.seed, 11))) % 2147483647 || 7;
      let rnd = seedVal;
      const next = () => {
        rnd = (rnd * 48271) % 2147483647;
        return rnd / 2147483647;
      };
      const baseHex = str(v.base, '');
      const baseRgb = baseHex ? hexToRgb(baseHex) : null;
      const hslBase = baseRgb ? rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b) : { h: next() * 360, s: 55 + next() * 30, l: 45 };
      const harmony = pick(['Complementary', 'Analogous', 'Triadic', 'Split complementary', 'Tetradic', 'Monochromatic'], str(v.harmony, 'Triadic'));
      const tone = pick(['Balanced', 'Pastel', 'Deep'], str(v.tone, 'Balanced'));
      const offsets = {
        Complementary: [0, 180, 0, 180, 0],
        Analogous: [-30, 0, 30, 60, -60],
        Triadic: [0, 120, 240, 0, 120],
        'Split complementary': [0, 150, 210, 0, 180],
        Tetradic: [0, 90, 180, 270, 0],
        Monochromatic: [0, 0, 0, 0, 0]
      }[harmony];
      const lightSteps = tone === 'Pastel' ? [82, 72, 62, 88, 68] : tone === 'Deep' ? [22, 32, 42, 15, 28] : [62, 48, 36, 74, 54];
      const satSteps = tone === 'Pastel' ? [0.6, 0.7, 0.65, 0.55, 0.75] : tone === 'Deep' ? [0.85, 0.8, 0.9, 0.7, 0.95] : [0.8, 0.7, 0.75, 0.6, 0.85];
      const list = offsets.map((off, i) => {
        const h = (hslBase.h + off + 360) % 360;
        const s = clamp(hslBase.s * satSteps[i], 5, 100);
        const l = clamp(lightSteps[i], 5, 95);
        const rgb = hslToRgb(h, s, l);
        return { h, s, l, rgb, hex: rgbToHex(rgb.r, rgb.g, rgb.b) };
      });
      const rows = list.map((c, i) => {
        const cw = contrast(c.rgb, { r: 255, g: 255, b: 255 });
        const cb = contrast(c.rgb, { r: 0, g: 0, b: 0 });
        return row([String(i + 1), c.hex, n2(c.h, 0) + ' deg/' + n2(c.s, 0) + '%/' + n2(c.l, 0) + '%', n2(relLum(c.rgb.r, c.rgb.g, c.rgb.b), 3), n2(cw, 1) + ':1', n2(cb, 1) + ':1', cw >= 4.5 ? 'white' : cb >= 4.5 ? 'black' : 'either'], [4, 9, 20, 7, 7, 7, 7]);
      });
      const baseOut = list[0];
      return head('Random Color Palette Generator') + '\n' +
        kv('Base', baseOut.hex + '  hsl(' + n2(hslBase.h, 0) + ', ' + n2(hslBase.s, 0) + '%, ' + n2(hslBase.l, 0) + '%)') + '\n' +
        kv('Harmony', harmony) + '\n' +
        kv('Tone', tone) + '\n' +
        kv('Seed', seedVal) + '\n\n' +
        sub('Palette') + '\n' +
        row(['#', 'hex', 'hsl', 'lum', 'vs white', 'vs black', 'text'], [4, 9, 20, 7, 7, 7, 7]) + '\n' +
        rows.join('\n') + '\n\n' +
        sub('CSS variables') + '\n' +
        list.map((c, i) => '  --p' + (i + 1) + ': ' + c.hex + ';').join('\n') + '\n\n' +
        sub('Suggested roles') + '\n' +
        kv('Background', list[3].hex + ' (lightest)') + '\n' +
        kv('Surface / card', list[0].hex) + '\n' +
        kv('Primary action', list[2].hex + ' (darkest accent)') + '\n' +
        kv('Secondary action', list[4].hex) + '\n' +
        kv('Text on background', contrast(list[3].rgb, { r: 0, g: 0, b: 0 }) >= 4.5 ? 'black or a very dark neutral' : 'white') + '\n' +
        kv('Accent ratio', n2(contrast(list[2].rgb, list[3].rgb), 1) + ':1 between action and background') + '\n\n' +
        note('harmony rules keep hues related, not contrast. Check the text pairs you actually use: WCAG AA needs 4.5:1 for body text and 3:1 for large text or UI outlines.');
    }
  });

  /* ================================================================== *
   * 53. Asphalt Calculator
   * ================================================================== */
  add({
    id: 'asphalt-calculator',
    name: 'Asphalt Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Estimates asphalt volume, tonnage, truck loads and cost for a slab or driveway at a given compacted depth.',
    fields: [
      F('length', 'Length (ft)', 40),
      F('width', 'Width (ft)', 12),
      F('depth', 'Compacted depth (in)', 2),
      F('density', 'Asphalt density (t/m3)', 2.4),
      F('waste', 'Over-order (%)', 7),
      F('price', 'Price per tonne', 5500)
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const D = num(v.depth, 0);
      const dens = clamp(num(v.density, 2.4), 1.8, 3.0);
      const waste = clamp(num(v.waste, 7), 0, 30);
      const price = Math.max(0, num(v.price, 0));
      if (!(L > 0) || !(W > 0) || !(D > 0)) {
        return head('Asphalt Calculator') + '\n' +
          'Enter length, width and compacted depth, all above zero.\n' +
          'A driveway is usually 2-3 in (50-75 mm) of compacted asphalt over 4-6 in\n' +
          'of base; a parking bay needs 3-4 in.';
      }
      const ft3 = L * W * (D / 12);
      const yd3 = ft3 / 27;
      const m3 = ft3 * 0.0283168466;
      const tonnes = m3 * dens;
      const tonnesWaste = tonnes * (1 + waste / 100);
      const cost = tonnesWaste * price;
      const trucks = Math.ceil(tonnesWaste / 20);
      const tonsUS = tonnes * 1.10231;
      const compactedFactor = 1.08;
      return head('Asphalt Calculator') + '\n' +
        kv('Area', grp(L * W, 0) + ' ft2 (' + n2(L * W * 0.09290304, 1) + ' m2)') + '\n' +
        kv('Compacted depth', n2(D, 2) + ' in (' + n2(D * 25.4, 0) + ' mm)') + '\n' +
        kv('Density used', n2(dens, 2) + ' t/m3') + '\n\n' +
        sub('Material') + '\n' +
        kv('Volume', n2(ft3, 1) + ' ft3') + '\n' +
        kv('Cubic yards', n2(yd3, 2) + ' yd3') + '\n' +
        kv('Cubic metres', n2(m3, 3) + ' m3') + '\n' +
        kv('Tonnage', n2(tonnes, 2) + ' t (' + n2(tonsUS, 1) + ' US tons)') + '\n' +
        kv('With ' + n2(waste, 0) + '% over-order', n2(tonnesWaste, 2) + ' t') + '\n' +
        kv('Loose volume to order', n2(m3 * compactedFactor, 2) + ' m3 (about 8% bulking before rolling)') + '\n' +
        kv('Truck loads', trucks + ' x 20 t') + '\n\n' +
        sub('Cost') + '\n' +
        kv('Per tonne', money(price, 0)) + '\n' +
        kv('Cost of ' + n2(tonnesWaste, 2) + ' t ordered', money(cost, 0)) + '\n' +
        kv('Per square foot', money(safeDiv(cost, L * W, 0), 2)) + '\n' +
        kv('Per square metre', money(safeDiv(cost, L * W * 0.09290304, 0), 2)) + '\n\n' +
        sub('Site notes') + '\n' +
        '  - depth means the compacted thickness, not the loose screed depth\n' +
        '  - base course: 4 in compacted crushed stone with a geotextile on soft soil\n' +
        '  - keep the surface 1.5-2% sloped away from buildings\n' +
        '  - compaction is roughly 6-8% volume loss; order the bulked figure\n\n' +
        note('tonnage depends on the mix (dense-graded base mixes run 2.35-2.45 t/m3, porous mixes closer to 2.0). Confirm with the plant before ordering a full truck.');
    }
  });

  /* ================================================================== *
   * 54. Baluster Spacing Calculator
   * ================================================================== */
  add({
    id: 'baluster-spacing-calculator',
    name: 'Baluster Spacing Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Divides a railing run into equal gaps under a maximum clear spacing and returns the exact layout.',
    fields: [
      F('run', 'Run between posts (in)', 96),
      F('width', 'Baluster width (in)', 1.5),
      F('maxGap', 'Maximum clear gap (in)', 4),
      F('endGap', 'Gap at each end (in)', 0)
    ],
    run(v) {
      const run = num(v.run, 0);
      const bw = num(v.width, 0);
      const maxGap = num(v.maxGap, 0);
      const endGap = clamp(num(v.endGap, 0), 0, 20);
      if (!(run > 0) || !(bw > 0) || !(maxGap > 0)) {
        return head('Baluster Spacing Calculator') + '\n' +
          'Enter the run between posts, the baluster width and the maximum clear gap,\n' +
          'all above zero. Most codes require a gap under 4 in (100 mm) so a 4 in\n' +
          'sphere cannot pass through.';
      }
      const usable = run - 2 * endGap;
      if (usable <= bw) {
        return head('Baluster Spacing Calculator') + '\n' +
          kv('Run', n2(run, 2) + ' in') + '\n' +
          'The run is too short for even one baluster after the end gaps.\n' +
          'Reduce the end gap or widen the bay between posts.';
      }
      const n = Math.max(1, Math.ceil((usable - maxGap) / (bw + maxGap)));
      const gaps = n + 1;
      const gap = (usable - n * bw) / gaps;
      const centres = usable / n;
      const coverage = n * bw;
      return head('Baluster Spacing Calculator') + '\n' +
        kv('Run between posts', n2(run, 2) + ' in (' + n2(run * 25.4, 0) + ' mm)') + '\n' +
        kv('Baluster width', n2(bw, 2) + ' in') + '\n' +
        kv('Maximum clear gap', n2(maxGap, 2) + ' in') + '\n\n' +
        sub('Layout') + '\n' +
        kv('Balusters', n + ' pieces') + '\n' +
        kv('Gaps', gaps + ' spaces (' + n + ' + 1)') + '\n' +
        kv('Actual clear gap', n2(gap, 3) + ' in (' + n2(gap * 25.4, 1) + ' mm)') + '\n' +
        kv('Code check', gap <= maxGap ? 'passes - every gap is at or under the limit' : 'fails - add another baluster') + '\n' +
        kv('Centre to centre', n2(centres, 3) + ' in') + '\n' +
        kv('Baluster coverage', n2(coverage, 2) + ' in of the ' + n2(usable, 2) + ' in run') + '\n' +
        kv('Waste allowance', 'order ' + (n + 2) + ' pieces for two spares') + '\n\n' +
        sub('Marking out') + '\n' +
        '  - set the first baluster centre at ' + n2(endGap + gap + bw / 2, 2) + ' in from the post face\n' +
        '  - then step ' + n2(centres, 3) + ' in for every following centre\n' +
        '  - check the last centre lands ' + n2(run - endGap - gap - bw / 2, 2) + ' in from the other post\n' +
        '  - measure gaps with a spacer block cut to ' + n2(gap, 2) + ' in, not by eye\n\n' +
        note('local codes differ: many allow 4 in clear, some balcony codes require 4 in maximum on all sides, and pool fencing often needs 3.9 in or less. Confirm the rule that applies to your railing.');
    }
  });

  /* ================================================================== *
   * 55. Beam Load Calculator
   * ================================================================== */
  add({
    id: 'beam-load-calculator',
    name: 'Beam Load Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Sizes a simply supported beam: reactions, moment, shear, bending stress, deflection and utilisation.',
    fields: [
      F('span', 'Span (ft)', 12),
      F('load', 'Load (lb/ft for uniform, lb total for point)', 40),
      S('type', 'Load type', ['Uniform distributed', 'Point at midspan'], 'Uniform distributed'),
      F('width', 'Beam width (in)', 3.5),
      F('depth', 'Beam depth (in)', 9.25),
      S('material', 'Material', ['Wood - sawn lumber', 'Wood - glulam', 'Steel A36', 'Aluminium 6061'], 'Wood - sawn lumber')
    ],
    run(v) {
      const spanFt = num(v.span, 0);
      const load = num(v.load, 0);
      const type = pick(['Uniform distributed', 'Point at midspan'], str(v.type, 'Uniform distributed'));
      const b = num(v.width, 0);
      const hRaw = num(v.depth, 0);
      const matName = pick(['Wood - sawn lumber', 'Wood - glulam', 'Steel A36', 'Aluminium 6061'], str(v.material, 'Wood - sawn lumber'));
      const mat = {
        'Wood - sawn lumber': { E: 1.6e6, allow: 1000, dens: 0.016 },
        'Wood - glulam': { E: 1.8e6, allow: 1600, dens: 0.017 },
        'Steel A36': { E: 2.9e7, allow: 21600, dens: 0.283 },
        'Aluminium 6061': { E: 1.0e7, allow: 18000, dens: 0.098 }
      }[matName];
      if (!(spanFt > 0) || !(load > 0) || !(b > 0) || !(hRaw > 0)) {
        return head('Beam Load Calculator') + '\n' +
          'Enter span, load, beam width and beam depth, all above zero.\n' +
          'A 2x10 is 1.5 x 9.25 in; a 4x12 is 3.5 x 11.25 in. Loads include the\n' +
          'beam self weight plus everything it carries.';
      }
      const L = spanFt * 12;
      const wIn = type.indexOf('Uniform') === 0 ? load / 12 : 0; // lb per inch
      const M = type.indexOf('Uniform') === 0 ? (wIn * L * L) / 8 : (load * L) / 4;
      const V = type.indexOf('Uniform') === 0 ? (wIn * L) / 2 : load / 2;
      const I = (b * Math.pow(hRaw, 3)) / 12;
      const S = (b * hRaw * hRaw) / 6;
      const stress = M / S;
      const defl = type.indexOf('Uniform') === 0
        ? (5 * wIn * Math.pow(L, 4)) / (384 * mat.E * I)
        : (load * Math.pow(L, 3)) / (48 * mat.E * I);
      const util = stress / mat.allow;
      const deflUtil = defl / (L / 360);
      const selfW = b * hRaw * mat.dens; // lb per inch of length (area x density in lb/in3)
      return head('Beam Load Calculator') + '\n' +
        kv('Span', n2(spanFt, 2) + ' ft (' + n2(L, 1) + ' in)') + '\n' +
        kv('Section', n2(b, 2) + ' x ' + n2(hRaw, 2) + ' in (' + n2(b * hRaw, 2) + ' in2)') + '\n' +
        kv('Material', matName + ', E = ' + n2(mat.E / 1000, 0) + ' ksi, allowable ' + grp(mat.allow, 0) + ' psi') + '\n' +
        kv('Load', type.indexOf('Uniform') === 0 ? n2(load, 1) + ' lb/ft' : n2(load, 0) + ' lb at midspan') + '\n' +
        kv('Self weight of beam', n2(selfW * 12, 1) + ' lb/ft (' + n2(selfW, 3) + ' lb/in) - subtract it if the load above already includes it') + '\n\n' +
        sub('Forces') + '\n' +
        kv('Reaction each end', n2(V, 1) + ' lb') + '\n' +
        kv('Maximum moment', grp(M, 0) + ' lb-in (' + n2(M / 12, 0) + ' lb-ft)') + '\n' +
        kv('Maximum shear', n2(V, 1) + ' lb') + '\n\n' +
        sub('Section properties') + '\n' +
        kv('Moment of inertia I', n2(I, 2) + ' in4') + '\n' +
        kv('Section modulus S', n2(S, 2) + ' in3') + '\n' +
        kv('Radius of gyration', n2(Math.sqrt(I / (b * hRaw)), 3) + ' in') + '\n' +
        kv('Section depth/span', 'L/d = ' + n2(L / hRaw, 1)) + '\n\n' +
        sub('Checks') + '\n' +
        kv('Bending stress', grp(stress, 0) + ' psi vs ' + grp(mat.allow, 0) + ' psi allowable') + '\n' +
        kv('Stress utilisation', pct(util, 1) + '  ' + bar(clamp(util, 0, 1.5), 20)) + '\n' +
        kv('Deflection', n2(defl, 3) + ' in (L/360 allows ' + n2(L / 360, 3) + ' in)') + '\n' +
        kv('Deflection utilisation', pct(deflUtil, 1)) + '\n' +
        kv('Verdict', util <= 1 && deflUtil <= 1 ? 'passes both bending and deflection at this load' : util > 1 ? 'overstressed - deepen the section or shorten the span' : 'too flexible - deflection controls the design') + '\n\n' +
        note('simply supported, single span, no lateral-torsional buckling, no load sharing, no safety-factor discussion. This is a sanity check for planning, not a structural design - have a qualified engineer approve anything carrying a floor, roof or vehicle.');
    }
  });

  /* ================================================================== *
   * 56. Board Foot Calculator
   * ================================================================== */
  add({
    id: 'board-foot-calculator',
    name: 'Board Foot Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Converts piece dimensions to board feet, total volume and cost for lumber orders.',
    fields: [
      F('thick', 'Thickness (in)', 1),
      F('width', 'Width (in)', 6),
      F('length', 'Length (ft)', 8),
      F('qty', 'Pieces', 10),
      F('price', 'Price per board foot', 350)
    ],
    run(v) {
      const t = num(v.thick, 0);
      const w = num(v.width, 0);
      const L = num(v.length, 0);
      const qty = Math.max(1, Math.round(num(v.qty, 1)));
      const price = Math.max(0, num(v.price, 0));
      if (!(t > 0) || !(w > 0) || !(L > 0)) {
        return head('Board Foot Calculator') + '\n' +
          'Enter thickness, width and length, all above zero.\n' +
          'Board feet = thickness (in) x width (in) x length (ft) / 12.\n' +
          'A 1 x 6 x 8 ft board is 4 board feet; a 2 x 4 x 8 is 5.33.';
      }
      const bfEach = (t * w * L) / 12;
      const bf = bfEach * qty;
      const ft3 = bf / 12;
      const m3 = ft3 * 0.0283168466;
      const linFt = L * qty;
      const cost = bf * price;
      const rows = [0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4].map((th) =>
        row([n2(th, 2), n2((th * w * L) / 12, 3), n2((th * w * L) / 12 * qty, 2)], [10, 12, 12]));
      return head('Board Foot Calculator') + '\n' +
        kv('Piece', n2(t, 2) + ' in x ' + n2(w, 2) + ' in x ' + n2(L, 2) + ' ft') + '\n' +
        kv('Quantity', qty + ' piece(s)') + '\n\n' +
        sub('Result') + '\n' +
        kv('Board feet per piece', n2(bfEach, 3) + ' bf') + '\n' +
        kv('Total board feet', n2(bf, 3) + ' bf') + '\n' +
        kv('Cubic feet', n2(ft3, 3) + ' ft3') + '\n' +
        kv('Cubic metres', n2(m3, 4) + ' m3') + '\n' +
        kv('Linear feet', n2(linFt, 2) + ' ft') + '\n' +
        kv('Surface area', n2(2 * (w / 12) * linFt + 2 * (t / 12) * linFt, 2) + ' ft2') + '\n\n' +
        sub('Cost') + '\n' +
        kv('Price per board foot', money(price, 2)) + '\n' +
        kv('Total', money(cost, 2)) + '\n' +
        kv('Per piece', money(safeDiv(cost, qty, 0), 2)) + '\n\n' +
        sub('Same width and length, other thicknesses') + '\n' +
        row(['thick', 'bf each', 'bf total'], [10, 12, 12]) + '\n' +
        rows.join('\n') + '\n\n' +
        note('nominal sizes are smaller than dressed sizes: a 1x6 measures 3/4 x 5-1/2 in, but board feet are always priced on the nominal dimensions, so a 1x6 x 8 ft is still 4 bf.');
    }
  });

  /* ================================================================== *
   * 57. Brick and Mortar Calculator
   * ================================================================== */
  add({
    id: 'brick-and-mortar-calculator',
    name: 'Brick and Mortar Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Counts bricks and estimates mortar, cement and sand for a wall with the brick size and joint you choose.',
    fields: [
      F('length', 'Wall length (ft)', 20),
      F('height', 'Wall height (ft)', 9),
      S('brick', 'Brick size', [
        'Modular India 190x90x90 mm',
        'Traditional India 230x110x75 mm',
        'US modular 194x92x57 mm',
        'US queen 194x92x70 mm',
        'UK standard 215x102.5x65 mm'
      ], 'Modular India 190x90x90 mm'),
      F('joint', 'Mortar joint (mm)', 10),
      S('mix', 'Mortar mix', ['1:4 cement:sand', '1:5 cement:sand', '1:6 cement:sand', '1:3 cement:sand'], '1:6 cement:sand'),
      F('waste', 'Waste (%)', 5)
    ],
    run(v) {
      const L = num(v.length, 0);
      const H = num(v.height, 0);
      const joint = clamp(num(v.joint, 10), 3, 20);
      const waste = clamp(num(v.waste, 5), 0, 20);
      const brickName = pick(['Modular India 190x90x90 mm', 'Traditional India 230x110x75 mm', 'US modular 194x92x57 mm', 'US queen 194x92x70 mm', 'UK standard 215x102.5x65 mm'], str(v.brick, 'Modular India 190x90x90 mm'));
      const dims = {
        'Modular India 190x90x90 mm': [190, 90, 90],
        'Traditional India 230x110x75 mm': [230, 110, 75],
        'US modular 194x92x57 mm': [194, 92, 57],
        'US queen 194x92x70 mm': [194, 92, 70],
        'UK standard 215x102.5x65 mm': [215, 102.5, 65]
      }[brickName];
      const mixName = pick(['1:4 cement:sand', '1:5 cement:sand', '1:6 cement:sand', '1:3 cement:sand'], str(v.mix, '1:6 cement:sand'));
      const mixParts = mixName.split(':').map((x) => parseInt(x, 10));
      const cementPart = mixParts[0];
      const sandPart = mixParts[1];
      if (!(L > 0) || !(H > 0)) {
        return head('Brick and Mortar Calculator') + '\n' +
          'Enter the wall length and height in feet, both above zero.\n' +
          'Brick counts use the nominal size plus the mortar joint, so a wall of\n' +
          '1 m2 in modular brick with a 10 mm joint needs about 50 bricks.';
      }
      const wallM2 = L * H * 0.09290304;
      const brickVolume = (dims[0] * dims[1] * dims[2]) / 1e9; // m3
      const bricksPerM2 = 1 / (((dims[0] + joint) / 1000) * ((dims[2] + joint) / 1000));
      const bricks = Math.ceil(wallM2 * bricksPerM2 * (1 + waste / 100));
      const wallThickness = dims[1];
      const wallVolume = wallM2 * (wallThickness / 1000);
      const brickSolid = wallM2 * bricksPerM2 * brickVolume;
      const mortarWet = Math.max(0, wallVolume - brickSolid) * 1.33; // bulking
      const cementVol = (mortarWet * cementPart) / (cementPart + sandPart);
      const sandVol = (mortarWet * sandPart) / (cementPart + sandPart);
      const cementKg = cementVol * 1440;
      const bags = cementKg / 50;
      const sandKg = sandVol * 1600;
      const waterL = cementKg * 0.5;
      return head('Brick and Mortar Calculator') + '\n' +
        kv('Wall', n2(L, 1) + ' x ' + n2(H, 1) + ' ft = ' + grp(L * H, 0) + ' ft2 (' + n2(wallM2, 2) + ' m2)') + '\n' +
        kv('Brick', brickName + ' with a ' + n2(joint, 0) + ' mm joint') + '\n' +
        kv('Wall thickness', n2(wallThickness, 0) + ' mm') + '\n\n' +
        sub('Bricks') + '\n' +
        kv('Bricks per m2', n2(bricksPerM2, 1)) + '\n' +
        kv('Net brick count', grp(wallM2 * bricksPerM2, 0)) + '\n' +
        kv('With ' + n2(waste, 0) + '% waste', grp(bricks, 0) + ' bricks') + '\n' +
        kv('Brick volume', n2(brickVolume * 1e6, 0) + ' cm3 each') + '\n\n' +
        sub('Mortar (' + mixName + ')') + '\n' +
        kv('Wall volume', n2(wallVolume, 3) + ' m3') + '\n' +
        kv('Mortar, wet', n2(mortarWet, 3) + ' m3 (includes 33% bulking)') + '\n' +
        kv('Cement', n2(cementKg, 0) + ' kg = ' + n2(bags, 1) + ' bags of 50 kg') + '\n' +
        kv('Sand', n2(sandVol, 3) + ' m3 (' + grp(sandKg, 0) + ' kg, about ' + n2(sandVol / 0.0283, 1) + ' ft3)') + '\n' +
        kv('Water', n2(waterL, 0) + ' L at 0.5 water/cement') + '\n' +
        kv('Bags to buy', Math.ceil(bags) + ' (round up)') + '\n\n' +
        sub('Working notes') + '\n' +
        '  - wet bricks absorb mortar water: soak them for a few minutes before laying\n' +
        '  - a 10 mm joint is standard; 12 mm is common for rough handmade bricks\n' +
        '  - add 10% extra on the first course and around openings\n' +
        '  - cure for 7 days before plastering\n\n' +
        note('counts assume a single-wythe wall with no openings, lintels or piers. Measure and deduct window and door areas from the wall area before ordering.');
    }
  });

  /* ================================================================== *
   * 58. Carpet Calculator
   * ================================================================== */
  add({
    id: 'carpet-calculator',
    name: 'Carpet Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Estimates carpet area, roll cutting, underlay and cost for a room, including pattern repeat waste.',
    fields: [
      F('length', 'Room length (ft)', 14),
      F('width', 'Room width (ft)', 12),
      F('rollWidth', 'Carpet roll width (ft)', 12),
      F('repeat', 'Pattern repeat (in, 0 = plain)', 0),
      F('waste', 'Extra for cuts and seams (%)', 10),
      F('price', 'Price per square yard', 2200)
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const rw = clamp(num(v.rollWidth, 12), 6, 16);
      const repeat = Math.max(0, num(v.repeat, 0));
      const waste = clamp(num(v.waste, 10), 0, 30);
      const price = Math.max(0, num(v.price, 0));
      if (!(L > 0) || !(W > 0)) {
        return head('Carpet Calculator') + '\n' +
          'Enter the room length and width in feet, both above zero.\n' +
          'Carpet is sold by the square yard (9 ft2) and comes on 12 ft or 15 ft\n' +
          'rolls, so the roll width decides how many strips you need.';
      }
      const area = L * W;
      const sqYd = area / 9;
      const m2 = area * 0.09290304;
      const longSide = Math.max(L, W);
      const shortSide = Math.min(L, W);
      const strips = Math.ceil(shortSide / rw);
      const stripLength = longSide + 0.5; // trim allowance
      const repeatCount = repeat > 0 ? Math.ceil((stripLength * 12) / repeat) : 0;
      const cutLength = repeat > 0 ? (repeatCount * repeat) / 12 : stripLength;
      const perStrip = cutLength * (1 + waste / 100);
      const orderedSqFt = strips * rw * perStrip;
      const orderedSqYd = orderedSqFt / 9;
      const cost = orderedSqYd * price;
      const underlay = area * 1.05;
      return head('Carpet Calculator') + '\n' +
        kv('Room', n2(L, 1) + ' x ' + n2(W, 1) + ' ft = ' + grp(area, 0) + ' ft2') + '\n' +
        kv('Area', n2(sqYd, 2) + ' yd2 (' + n2(m2, 2) + ' m2)') + '\n' +
        kv('Roll width', n2(rw, 1) + ' ft') + '\n\n' +
        sub('Cutting plan') + '\n' +
        kv('Strips needed', strips + ' drop(s) across the ' + n2(shortSide, 1) + ' ft width') + '\n' +
        kv('Strip length', n2(cutLength, 2) + ' ft' + (repeat > 0 ? ' (pattern repeat ' + n2(repeat, 0) + ' in, ' + repeatCount + ' repeats)' : '')) + '\n' +
        kv('Carpet to order', n2(orderedSqFt, 0) + ' ft2 = ' + n2(orderedSqYd, 2) + ' yd2') + '\n' +
        kv('Waste allowance', n2(waste, 0) + '% for trimming and seams') + '\n' +
        kv('Roll length to buy', n2(strips * perStrip, 1) + ' ft (round up to the next foot)') + '\n' +
        kv('Seams', strips - 1 > 0 ? (strips - 1) + ' seam(s), run along the long side' : 'no seam needed') + '\n\n' +
        sub('Cost') + '\n' +
        kv('Price per square yard', money(price, 0)) + '\n' +
        kv('Carpet total', money(cost, 0)) + '\n' +
        kv('Underlay (1.05x area)', n2(underlay, 0) + ' ft2 (' + n2(underlay / 9, 2) + ' yd2)') + '\n' +
        kv('Gripper rod', n2(2 * (L + W), 1) + ' ft of perimeter') + '\n\n' +
        sub('Ordering tips') + '\n' +
        '  - carpet pile direction must run the same way on every drop\n' +
        '  - a 12 ft roll cannot cover a 13 ft wide room in one piece, so plan a seam\n' +
        '  - patterned carpet needs whole repeats, which wastes more on small rooms\n' +
        '  - keep 1 ft extra on the last drop for doorways and alcoves\n\n' +
        note('prices and coverage vary by carpet type; tufted carpet often needs 12% waste and a power stretcher. Ask the fitter to confirm the cutting plan before the roll is cut.');
    }
  });

  /* ================================================================== *
   * 59. Ceiling Fan Size Calculator
   * ================================================================== */
  add({
    id: 'ceiling-fan-size-calculator',
    name: 'Ceiling Fan Size Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Recommends fan diameter, downrod length and airflow for a room from its size and ceiling height.',
    fields: [
      F('length', 'Room length (ft)', 14),
      F('width', 'Room width (ft)', 12),
      F('height', 'Ceiling height (ft)', 10),
      S('use', 'Room use', ['Bedroom (low speed)', 'Living area', 'Kitchen / dining', 'Outdoor covered deck'], 'Bedroom (low speed)')
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const H = num(v.height, 0);
      const use = pick(['Bedroom (low speed)', 'Living area', 'Kitchen / dining', 'Outdoor covered deck'], str(v.use, 'Bedroom (low speed)'));
      if (!(L > 0) || !(W > 0) || !(H > 0)) {
        return head('Ceiling Fan Size Calculator') + '\n' +
          'Enter room length, width and ceiling height, all above zero (feet).\n' +
          'A fan should be 36-56 in across, with blades 8-9 ft above the floor and\n' +
          'at least 10 in below the ceiling.';
      }
      const area = L * W;
      const m2 = area * 0.09290304;
      const cfmFactor = use === 'Bedroom (low speed)' ? 1.2 : use === 'Kitchen / dining' ? 2 : use === 'Outdoor covered deck' ? 1.8 : 1.5;
      const cfm = area * cfmFactor;
      const diaIn = area <= 75 ? 36 : area <= 144 ? 42 : area <= 225 ? 52 : area <= 400 ? 60 : 72;
      const blades = diaIn <= 42 ? '3-4 blades' : '3-5 blades';
      const motorDrop = 0.9;
      const RODS = [0, 3, 6, 12, 18, 24, 36, 48, 60];
      const roomFor = (H - 8.5 - motorDrop) * 12;
      let rodIn = 0;
      for (let i = 0; i < RODS.length; i++) { if (RODS[i] <= roomFor + 0.01) rodIn = RODS[i]; }
      const rodFt = rodIn / 12;
      const bladeH = H - rodFt - motorDrop;
      const fans = Math.ceil(area / 400);
      const airflow = cfm * 0.0283168 * 60; // m3/h
      const rpm = diaIn <= 42 ? '160-220 rpm' : diaIn <= 52 ? '120-180 rpm' : '90-150 rpm';
      const watt = diaIn <= 42 ? '35-55 W' : diaIn <= 52 ? '55-75 W' : '70-100 W';
      return head('Ceiling Fan Size Calculator') + '\n' +
        kv('Room', n2(L, 1) + ' x ' + n2(W, 1) + ' ft = ' + grp(area, 0) + ' ft2 (' + n2(m2, 1) + ' m2)') + '\n' +
        kv('Room use', use) + '\n' +
        kv('Ceiling height', n2(H, 2) + ' ft') + '\n\n' +
        sub('Recommendation') + '\n' +
        kv('Blade sweep', diaIn + ' in (' + n2(diaIn * 25.4, 0) + ' mm) diameter, ' + blades) + '\n' +
        kv('Airflow needed', grp(cfm, 0) + ' CFM (' + grp(airflow, 0) + ' m3/h)') + '\n' +
        kv('Fan count', fans + (fans > 1 ? ' fans for even circulation' : ' fan is enough')) + '\n' +
        kv('Drop / downrod', rodIn === 0 ? 'hugger mount, no rod (blades at ' + n2(bladeH, 1) + ' ft)' : rodIn + ' in (' + n2(rodFt, 2) + ' ft) standard rod') + '\n' +
        kv('Blade height', n2(bladeH, 1) + ' ft above the floor' + (bladeH < 7 ? ' - too low: move to a hugger or a flatter fixture' : bladeH > 9.5 ? ' - high, add a longer rod if the room is large' : ' (target 8-9 ft)')) + '\n' +
        kv('Typical speed', rpm) + '\n' +
        kv('Power draw', watt) + '\n\n' +
        sub('Placement') + '\n' +
        '  - centre the fan in the room, not over the bed head or a work surface\n' +
        '  - keep blade tips at least 18 in from walls and 10 in from the ceiling\n' +
        '  - in a large room, use two smaller fans rather than one oversized fan\n' +
        '  - on a sloped ceiling use a slope-capable canopy, not a longer rod only\n\n' +
        sub('Running cost') + '\n' +
        kv('8 hours a day at 60 W', n2(60 * 8 * 30 / 1000, 1) + ' kWh per month') + '\n' +
        kv('Cost at ' + money(8, 0) + ' per kWh', money((60 * 8 * 30 / 1000) * 8, 0) + ' per month') + '\n' +
        kv('BLDC advantage', 'a BLDC fan uses about 28-35 W at the same airflow') + '\n\n' +
        note('sizes follow the usual room-area table: up to 75 ft2 for a 36 in fan, 144 ft2 for 42 in, 225 ft2 for 52 in and 400 ft2 for 60 in. Very high ceilings, glass walls and humid climates push you one size up.');
    }
  });

  /* ================================================================== *
   * 60. Concrete Calculator
   * ================================================================== */
  const CONCRETE_MIX = {
    'M10 (1:3:6)': [1, 3, 6, 10],
    'M15 (1:2:4)': [1, 2, 4, 15],
    'M20 (1:1.5:3)': [1, 1.5, 3, 20],
    'M25 (1:1:2)': [1, 1, 2, 25]
  };
  add({
    id: 'concrete-calculator',
    name: 'Concrete Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Computes concrete volume, cement bags, sand, aggregate and water for slabs, footings and columns.',
    fields: [
      S('shape', 'Shape', ['Slab / footing', 'Square column', 'Round column', 'Kerbs / long strip'], 'Slab / footing'),
      F('length', 'Length (ft)', 10),
      F('width', 'Width / side (ft)', 10),
      F('depth', 'Thickness / height (in)', 4),
      F('diameter', 'Diameter (in, round only)', 12),
      F('qty', 'How many', 1),
      S('mix', 'Mix', Object.keys(CONCRETE_MIX), 'M20 (1:1.5:3)'),
      F('waste', 'Waste (%)', 5),
      F('price', 'Cement price per 50 kg bag', 400)
    ],
    run(v) {
      const shape = pick(['Slab / footing', 'Square column', 'Round column', 'Kerbs / long strip'], str(v.shape, 'Slab / footing'));
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const D = num(v.depth, 0);
      const dia = num(v.diameter, 0);
      const qty = Math.max(1, Math.round(num(v.qty, 1)));
      const mixName = pick(Object.keys(CONCRETE_MIX), str(v.mix, 'M20 (1:1.5:3)'));
      const mix = CONCRETE_MIX[mixName];
      const waste = clamp(num(v.waste, 5), 0, 25);
      const price = Math.max(0, num(v.price, 0));
      if (!(L > 0) || !(W > 0) || !(D > 0)) {
        return head('Concrete Calculator') + '\n' +
          'Enter length, width and thickness, all above zero in feet and inches.\n' +
          'Wet volume = length x width x thickness. Dry volume is about 1.54 times\n' +
          'that because sand and aggregate bulk up when mixed.';
      }
      let ft3 = 0;
      let desc = '';
      if (shape === 'Round column') {
        if (!(dia > 0)) {
          return head('Concrete Calculator') + '\n' + 'Round column needs a diameter above zero (inches).';
        }
        const r = dia / 24;
        ft3 = Math.PI * r * r * (D / 12) * qty;
        desc = qty + ' round column(s), ' + n2(dia, 1) + ' in diameter x ' + n2(D, 1) + ' in high';
      } else if (shape === 'Square column') {
        ft3 = (L * W * (D / 12)) * qty;
        desc = qty + ' column(s), ' + n2(L, 2) + ' x ' + n2(W, 2) + ' ft x ' + n2(D, 1) + ' in high';
      } else if (shape === 'Kerbs / long strip') {
        ft3 = (L * (W / 12) * (D / 12)) * qty;
        desc = qty + ' strip(s), ' + n2(L, 1) + ' ft long, ' + n2(W, 1) + ' in wide, ' + n2(D, 1) + ' in deep';
      } else {
        ft3 = (L * W * (D / 12)) * qty;
        desc = qty + ' slab(s), ' + n2(L, 2) + ' x ' + n2(W, 2) + ' ft at ' + n2(D, 1) + ' in thick';
      }
      const ft3w = ft3 * (1 + waste / 100);
      const m3 = ft3w * 0.0283168466;
      const yd3 = ft3w / 27;
      const dry = m3 * 1.54;
      const totalParts = mix[0] + mix[1] + mix[2];
      const cementVol = (dry * mix[0]) / totalParts;
      const sandVol = (dry * mix[1]) / totalParts;
      const aggVol = (dry * mix[2]) / totalParts;
      const cementKg = cementVol * 1440;
      const bags = cementKg / 50;
      const sandKg = sandVol * 1600;
      const aggKg = aggVol * 1500;
      const water = cementKg * 0.5;
      const cost = Math.ceil(bags) * price;
      return head('Concrete Calculator') + '\n' +
        kv('Work', desc) + '\n' +
        kv('Mix', mixName + ' volumetric batching') + '\n\n' +
        sub('Volume') + '\n' +
        kv('Wet volume', n2(ft3, 2) + ' ft3 = ' + n2(ft3 / 27, 3) + ' yd3 = ' + n2(ft3 * 0.0283168466, 3) + ' m3') + '\n' +
        kv('With ' + n2(waste, 0) + '% waste', n2(ft3w, 2) + ' ft3 = ' + n2(m3, 3) + ' m3 (' + n2(yd3, 2) + ' yd3)') + '\n' +
        kv('Dry volume (x1.54)', n2(dry, 3) + ' m3') + '\n\n' +
        sub('Materials') + '\n' +
        kv('Cement', n2(cementKg, 0) + ' kg = ' + n2(bags, 2) + ' bags of 50 kg') + '\n' +
        kv('Bags to buy', Math.ceil(bags) + ' bags') + '\n' +
        kv('Sand', n2(sandVol, 3) + ' m3 (' + grp(sandKg, 0) + ' kg, about ' + n2(sandVol / 0.0283, 0) + ' ft3)') + '\n' +
        kv('Coarse aggregate', n2(aggVol, 3) + ' m3 (' + grp(aggKg, 0) + ' kg, about ' + n2(aggVol / 0.0283, 0) + ' ft3)') + '\n' +
        kv('Water', n2(water, 0) + ' L at 0.5 w/c ratio') + '\n' +
        kv('Water per bag', n2(safeDiv(water, bags, 0), 1) + ' L') + '\n\n' +
        sub('Cost and logistics') + '\n' +
        kv('Cement cost', money(cost, 0) + ' at ' + money(price, 0) + ' per bag') + '\n' +
        kv('Ready-mix trucks', 'about ' + n2(m3 / 6, 2) + ' truck(s) at 6 m3 each') + '\n' +
        kv('Weight to move', n2(m3 * 2.4, 1) + ' tonnes of wet concrete') + '\n' +
        kv('Cure time', 'keep damp for 7 days; full design strength at 28 days') + '\n\n' +
        note('these are volumetric batching figures for site mixing. Ready-mix suppliers quote by the cubic metre with a design mix, which is more accurate for structural work; add 5-10% for uneven subgrade.');
    }
  });

  /* ================================================================== *
   * 61. Couch Fit Calculator
   * ================================================================== */
  add({
    id: 'couch-fit-calculator',
    name: 'Couch Fit Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Checks whether a sofa will pass a doorway and turn into a room, with the clearances involved.',
    fields: [
      F('couchL', 'Sofa length (in)', 84),
      F('couchD', 'Sofa depth (in)', 36),
      F('couchH', 'Sofa height (in)', 32),
      F('doorW', 'Narrowest door width (in)', 30),
      F('doorH', 'Door height (in)', 80),
      S('legs', 'Legs removable?', ['Yes, legs unscrew', 'No, fixed legs'], 'Yes, legs unscrew'),
      F('turn', 'Hallway width before the room (in)', 40)
    ],
    run(v) {
      const L = num(v.couchL, 0);
      const D = num(v.couchD, 0);
      const H = num(v.couchH, 0);
      const dw = num(v.doorW, 0);
      const dh = num(v.doorH, 0);
      const legs = pick(['Yes, legs unscrew', 'No, fixed legs'], str(v.legs, 'Yes, legs unscrew'));
      const hall = num(v.turn, 0);
      if (!(L > 0) || !(D > 0) || !(H > 0) || !(dw > 0)) {
        return head('Couch Fit Calculator') + '\n' +
          'Enter the sofa dimensions and the narrowest doorway, all above zero.\n' +
          'Sofa sizes: loveseat 58 x 36, standard 3-seater 84 x 36, deep sectional\n' +
          'piece 90 x 40 in. Standard interior doors are 30-32 in wide.';
      }
      const smallest = Math.min(L, D, H);
      const frontDiag = Math.sqrt(L * L + H * H);
      const sideDiag = Math.sqrt(D * D + H * H);
      const planDiag = Math.sqrt(L * L + D * D);
      const legDrop = legs.indexOf('Yes') === 0 ? 6 : 0;
      const effH = Math.max(10, H - legDrop);
      const effFront = Math.sqrt(L * L + effH * effH);
      const chanW = dw - 1;
      const chanH = dh - 4;
      const crossW = Math.min(D, effH);
      const crossH = Math.max(D, effH);
      const doorPass = crossW <= chanW;
      const heightPass = crossH <= chanH;
      const tiltPass = doorPass && heightPass;
      const turnNeeded = Math.sqrt(Math.pow(L / 2, 2) + Math.pow(D / 2, 2)) * 2;
      const turnPass = hall <= 0 ? null : hall >= D + 2;
      return head('Couch Fit Calculator') + '\n' +
        kv('Sofa', n2(L, 1) + ' L x ' + n2(D, 1) + ' D x ' + n2(H, 1) + ' H in') + '\n' +
        kv('Doorway', n2(dw, 1) + ' in wide x ' + n2(dh, 1) + ' in high') + '\n\n' +
        sub('Verdict') + '\n' +
        kv('On its side, width', n2(crossW, 1) + ' in against a ' + n2(chanW, 1) + ' in clear opening') + '\n' +
        kv('On its side, height', n2(crossH, 1) + ' in against a ' + n2(chanH, 1) + ' in clear height') + '\n' +
        kv('Tilted through', !doorPass ? 'no - stand it on end or take the legs off first' : heightPass ? 'yes - on its side, back first, one person each end' : 'width clears but the opening is too short - remove the door and its frame') + '\n' +
        kv('Length to steer', n2(L, 1) + ' in, so keep a clear landing on both sides') + '\n' +
        kv('Overall', doorPass && heightPass ? 'should fit with two people and a plan' : doorPass ? 'width clears but the opening is too short - remove the door and frame' : 'will not fit on its side - consider a modular sofa, removing the door frame, or a window delivery') + '\n\n' +
        sub('Geometry') + '\n' +
        kv('Front elevation diagonal', n2(frontDiag, 1) + ' in (length + height)') + '\n' +
        kv('Side elevation diagonal', n2(sideDiag, 1) + ' in (depth + height)') + '\n' +
        kv('Plan diagonal', n2(planDiag, 1) + ' in (length + depth)') + '\n' +
        kv('Smallest dimension', n2(smallest, 1) + ' in') + '\n' +
        kv('With legs off, front diagonal', n2(effFront, 1) + ' in') + '\n' +
        kv('Turning circle needed', n2(turnNeeded, 1) + ' in of floor space to rotate it') + '\n' +
        (turnPass !== null ? kv('Hallway check', turnPass ? 'the ' + n2(hall, 1) + ' in hallway clears the ' + n2(D, 1) + ' in depth' : 'the ' + n2(hall, 1) + ' in hallway is tighter than the ' + n2(D, 1) + ' in depth - lift it on end') + '\n' : '') +
        '\n' + sub('Move-day plan') + '\n' +
        '  - measure the door with the door open, from the hinge face to the strike jamb\n' +
        '  - remove legs, cushions and anything that adds width\n' +
        '  - feed the sofa in feet-first or on its side, whichever matches the smaller diagonal\n' +
        '  - protect the frame edge with a blanket and never lift by the arms\n' +
        '  - check the turn into the room before you commit the whole piece\n\n' +
        note('doorways with a stop moulding lose 1-2 in of clear width, and a hallway corner adds a swing constraint this arithmetic cannot capture. Use masking-tape outlines on the floor to rehearse the turn.');
    }
  });

  /* ================================================================== *
   * 62. Curtain Size Calculator
   * ================================================================== */
  add({
    id: 'curtain-size-calculator',
    name: 'Curtain Size Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Calculates fabric width, panel count, cut length and hem allowances for curtains with a chosen fullness.',
    fields: [
      F('winW', 'Window width (in)', 60),
      F('winH', 'Window height (in)', 60),
      S('fullness', 'Fullness', ['1.5x (sheer look)', '2x (standard)', '2.5x (deep pleats)', '3x (heavy fabric)'], '2x (standard)'),
      S('header', 'Header type', ['Pencil pleat tape', 'Eyelet / grommet', 'Rod pocket', 'Pinch pleat'], 'Eyelet / grommet'),
      S('length', 'Length', ['Sill length', 'Below sill', 'Floor length', 'Puddle 4 in'], 'Below sill'),
      F('fabricWidth', 'Fabric roll width (in)', 54)
    ],
    run(v) {
      const wW = num(v.winW, 0);
      const wH = num(v.winH, 0);
      const fullLabel = pick(['1.5x (sheer look)', '2x (standard)', '2.5x (deep pleats)', '3x (heavy fabric)'], str(v.fullness, '2x (standard)'));
      const full = parseFloat(fullLabel);
      const header = pick(['Pencil pleat tape', 'Eyelet / grommet', 'Rod pocket', 'Pinch pleat'], str(v.header, 'Eyelet / grommet'));
      const lenMode = pick(['Sill length', 'Below sill', 'Floor length', 'Puddle 4 in'], str(v.length, 'Below sill'));
      const rollW = clamp(num(v.fabricWidth, 54), 36, 120);
      if (!(wW > 0) || !(wH > 0)) {
        return head('Curtain Size Calculator') + '\n' +
          'Enter the window width and height in inches, both above zero.\n' +
          'Fullness decides how much fabric you need: 2x the rod width is the usual\n' +
          'starting point, 2.5-3x for deep pleats or heavy fabric.';
      }
      const rodW = wW + 16; // 8 in each side
      const fabricTotal = rodW * full;
      const extra = header === 'Eyelet / grommet' ? 8 : header === 'Rod pocket' ? 4 : 6;
      const finished = wH + extra + (lenMode === 'Below sill' ? 4 : lenMode === 'Floor length' ? 2 : lenMode === 'Puddle 4 in' ? 6 : 0);
      const cutLength = finished + 10; // top and bottom hems
      let drops = Math.max(2, Math.ceil(fabricTotal / rollW));
      if (drops % 2) drops += 1;
      const panelCount = 2;
      const widthPerPanel = fabricTotal / panelCount;
      const dropsPerPanel = drops / panelCount;
      const fabricLength = drops * cutLength;
      const fabricYards = fabricLength / 36;
      const fabricM = fabricYards * 0.9144;
      const rings = header === 'Eyelet / grommet' ? Math.round(rodW / 4) : Math.round(rodW / 4);
      return head('Curtain Size Calculator') + '\n' +
        kv('Window', n2(wW, 1) + ' x ' + n2(wH, 1) + ' in') + '\n' +
        kv('Rod width', n2(rodW, 1) + ' in (window plus 8 in each side)') + '\n' +
        kv('Fullness', fullLabel) + '\n\n' +
        sub('Fabric') + '\n' +
        kv('Total fabric width', n2(fabricTotal, 1) + ' in') + '\n' +
        kv('Panels', 'a pair, ' + n2(widthPerPanel, 1) + ' in of fabric each') + '\n' +
        kv('Fabric drops', drops + ' across, ' + dropsPerPanel + ' per panel') + '\n' +
        kv('Drops cut from roll', drops + ' x ' + n2(rollW, 0) + ' in wide, joined on the selvedge') + '\n' +
        kv('Finished length', n2(finished, 1) + ' in (' + n2(finished / 12, 2) + ' ft) for ' + lenMode.toLowerCase()) + '\n' +
        kv('Cut length with hems', n2(cutLength, 1) + ' in (10 in for top and bottom hems)') + '\n' +
        kv('Fabric to buy', n2(fabricLength, 0) + ' in = ' + n2(fabricYards, 2) + ' yd (' + n2(fabricM, 2) + ' m)') + '\n' +
        kv('Add for pattern repeat', 'one extra repeat per drop if the print must line up') + '\n\n' +
        sub('Hardware') + '\n' +
        kv('Rod length', n2(rodW + 4, 1) + ' in with finials') + '\n' +
        kv('Brackets', rodW > 96 ? '3 brackets (centre support)' : '2 brackets, 4 in beyond each end') + '\n' +
        kv('Rings or grommets', rings + ' pieces') + '\n' +
        kv('Header allowance', header + ': ' + (header === 'Eyelet / grommet' ? '8 in for eyelet tape' : header === 'Rod pocket' ? '4 in for the pocket' : '6 in for the pleat tape')) + '\n' +
        kv('Hook spacing', header === 'Pinch pleat' ? 'every 4-5 in' : 'every 4 in') + '\n\n' +
        note('measure the finished length from under the rod or ring to the floor point, then subtract 4-6 in of clearance if you have underfloor heating or a pet hair problem. Always cut after a test drop.');
    }
  });

  /* ================================================================== *
   * 63. Cut List Optimizer
   * ================================================================== */
  add({
    id: 'cut-list-optimizer',
    name: 'Cut List Optimizer',
    group: 'Construction And DIY Calculators',
    desc: 'Packs a cut list into stock lengths with first-fit decreasing, reporting waste, offcuts and the cut plan.',
    fields: [
      TA('parts', 'Parts: length and quantity per line', '48 x 2\n36 x 4\n24 x 6\n18 x 3'),
      F('stock', 'Stock length (in)', 96),
      F('kerf', 'Saw kerf (in)', 0.125),
      F('endTrim', 'Trim at each end (in)', 0.5)
    ],
    run(v) {
      const stock = num(v.stock, 0);
      const kerf = Math.max(0, num(v.kerf, 0.125));
      const trim = Math.max(0, num(v.endTrim, 0.5));
      const parts = [];
      linesList(str(v.parts, '')).forEach((line) => {
        const nums = (line.match(/\d+(\.\d+)?/g) || []).map(parseFloat);
        if (!nums.length) return;
        const len = nums[0];
        const qty = nums.length > 1 ? Math.max(1, Math.round(nums[1])) : 1;
        if (!(len > 0)) return;
        for (let i = 0; i < qty; i += 1) parts.push(len);
      });
      if (!parts.length || !(stock > 0)) {
        return head('Cut List Optimizer') + '\n' +
          'Enter the stock length in inches and the parts as "length x quantity":\n' +
          '  48 x 2\n  36 x 4\n  24 x 6\n' +
          'The saw kerf (about 1/8 in on a table saw) is added between cuts.';
      }
      const usable = stock - 2 * trim;
      if (usable <= 0) {
        return head('Cut List Optimizer') + '\n' +
          'Trim allowance is larger than the stock length. Reduce the trim or use\n' +
          'longer boards.';
      }
      const tooLong = parts.filter((p) => p > usable);
      const cuttable = parts.filter((p) => p <= usable).sort((a, b) => b - a);
      const boards = [];
      cuttable.forEach((p) => {
        let placed = false;
        for (let i = 0; i < boards.length; i += 1) {
          const b = boards[i];
          const extra = b.pieces.length ? kerf : 0;
          if (b.left >= p + extra) {
            b.left -= p + extra;
            b.pieces.push(p);
            placed = true;
            break;
          }
        }
        if (!placed) boards.push({ pieces: [p], left: usable - p });
      });
      const totalParts = parts.reduce((a, b) => a + b, 0);
      const used = cuttable.reduce((a, b) => a + b, 0);
      const totalStock = boards.length * usable;
      const wasteIn = totalStock - used - Math.max(0, boards.reduce((a, b) => a + (b.pieces.length - 1) * kerf, 0));
      const wastePct = safeDiv(wasteIn, totalStock, 0) * 100;
      const plan = boards.map((b, i) => {
        const cuts = b.pieces.join(' + ');
        return '  Board ' + (i + 1) + ': ' + cuts + ' = ' + n2(b.pieces.reduce((a, c) => a + c, 0), 2) + ' in, offcut ' + n2(b.left, 2) + ' in';
      });
      return head('Cut List Optimizer') + '\n' +
        kv('Stock', n2(stock, 2) + ' in, usable ' + n2(usable, 2) + ' in after trim') + '\n' +
        kv('Kerf', n2(kerf, 3) + ' in per cut') + '\n' +
        kv('Pieces wanted', parts.length + ' (' + n2(totalParts, 1) + ' in of material)') + '\n\n' +
        sub('Plan') + '\n' +
        kv('Stock pieces needed', boards.length) + '\n' +
        kv('Longest single piece', n2(Math.max.apply(null, parts), 2) + ' in') + '\n' +
        (tooLong.length ? kv('Too long for the stock', tooLong.join(', ') + ' in - needs a splice or longer board') + '\n' : '') +
        kv('Material used', n2(used, 1) + ' in of ' + n2(totalStock, 1) + ' in') + '\n' +
        kv('Offcut waste', n2(wastePct, 1) + '%  ' + bar(clamp(wastePct / 40, 0, 1), 20)) + '\n' +
        kv('Kerf loss', n2(boards.reduce((a, b) => a + Math.max(0, b.pieces.length - 1) * kerf, 0), 2) + ' in') + '\n\n' +
        sub('Cut sequence') + '\n' +
        plan.join('\n') + '\n\n' +
        sub('Good practice') + '\n' +
        '  - cut the longest piece from each board first, then work down\n' +
        '  - mark defects and cut around knots before the first trim cut\n' +
        '  - stack offcuts over 12 in for the next job\n' +
        '  - add one spare board for a mistake on visible joinery\n\n' +
        note('first-fit decreasing is a fast heuristic, not a proven optimum. For expensive hardwood, try rotating the stock list once (longest stock first) and comparing the board count before cutting.');
    }
  });

  /* ================================================================== *
   * 64. Deck Stain Calculator
   * ================================================================== */
  add({
    id: 'deck-stain-calculator',
    name: 'Deck Stain Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Estimates stain volume, cans and cost for deck boards and railings at a chosen number of coats.',
    fields: [
      F('length', 'Deck length (ft)', 16),
      F('width', 'Deck width (ft)', 12),
      F('railing', 'Railing length (ft)', 56),
      S('board', 'Board surface', ['New smooth wood', 'Weathered wood', 'Composite'], 'Weathered wood'),
      F('coverage', 'Coverage (sq ft per gallon)', 250),
      F('coats', 'Coats', 2),
      F('price', 'Price per gallon', 2600)
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const rail = Math.max(0, num(v.railing, 0));
      const cov = clamp(num(v.coverage, 250), 80, 500);
      const coats = clamp(Math.round(num(v.coats, 2)), 1, 3);
      const price = Math.max(0, num(v.price, 0));
      const board = pick(['New smooth wood', 'Weathered wood', 'Composite'], str(v.board, 'Weathered wood'));
      if (!(L > 0) || !(W > 0)) {
        return head('Deck Stain Calculator') + '\n' +
          'Enter deck length and width in feet. Railing length is optional.\n' +
          'Typical coverage is 200-300 sq ft per gallon for a semi-transparent stain\n' +
          'on smooth boards, less on rough or weathered timber.';
      }
      const floor = L * W;
      const railArea = rail * 3; // both faces plus top rail, about 3 ft2 per linear ft
      const total = floor + railArea;
      const absorb = board === 'Weathered wood' ? 1.15 : board === 'New smooth wood' ? 0.9 : 0.75;
      const rate = cov / absorb;
      const gallons = (total * coats) / rate;
      const cans = Math.ceil(gallons);
      const cost = cans * price;
      const hours = total / 180 + (coats - 1) * 1.5;
      return head('Deck Stain Calculator') + '\n' +
        kv('Deck', n2(L, 1) + ' x ' + n2(W, 1) + ' ft = ' + grp(floor, 0) + ' ft2') + '\n' +
        kv('Railing', n2(rail, 1) + ' ft -> about ' + grp(railArea, 0) + ' ft2') + '\n' +
        kv('Total area', grp(total, 0) + ' ft2 (' + n2(total * 0.09290304, 1) + ' m2)') + '\n' +
        kv('Board condition', board + ' - coverage adjusted to ' + grp(rate, 0) + ' ft2/gal') + '\n\n' +
        sub('Stain') + '\n' +
        kv('Coats', coats) + '\n' +
        kv('Stain needed', n2(gallons, 2) + ' gal (' + n2(gallons * 3.78541, 1) + ' L)') + '\n' +
        kv('Cans to buy', cans + ' x 1 gal') + '\n' +
        kv('Cost', money(cost, 0) + ' at ' + money(price, 0) + ' per gallon') + '\n' +
        kv('Second coat window', '4-12 hours after the first, while the surface is still tack-free') + '\n\n' +
        sub('Timing') + '\n' +
        kv('Application', 'about ' + n2(hours, 1) + ' hours of work for ' + n2(total, 0) + ' ft2') + '\n' +
        kv('Dry to touch', board === 'Composite' ? 'skip natural wood stains - use a composite-compatible coating' : '4-6 hours at 20 deg C and 50% RH') + '\n' +
        kv('Recoat', 'every 2-3 years on horizontal surfaces, 4-5 years on vertical') + '\n' +
        kv('Weather window', 'apply at 10-30 deg C, no rain for 24 h, humidity under 85%') + '\n\n' +
        sub('Preparation') + '\n' +
        '  - clean with a deck brightener, then rinse and let it dry 48 hours\n' +
        '  - sand rough patches and remove previous flaking finish\n' +
        '  - test on an offcut or under a step for colour\n' +
        '  - back-brush puddles within 10 minutes so they do not dry glossy\n\n' +
        note('coverage figures assume a clean, dry deck. First-time stain on porous timber can drink 30% more, so buy one extra gallon and return it unopened.');
    }
  });

  /* ================================================================== *
   * 65. Decking Calculator
   * ================================================================== */
  add({
    id: 'decking-calculator',
    name: 'Decking Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Counts deck boards, joists, screws and waste for a rectangular deck at a chosen board and joist spacing.',
    fields: [
      F('length', 'Deck length (ft)', 16),
      F('width', 'Deck width (ft)', 12),
      F('boardWidth', 'Board face width (in)', 5.5),
      F('gap', 'Gap between boards (in)', 0.25),
      F('boardLength', 'Board length available (ft)', 16),
      F('joistSpacing', 'Joist spacing (in)', 16),
      F('waste', 'Waste (%)', 10)
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const bw = num(v.boardWidth, 0);
      const gap = clamp(num(v.gap, 0.25), 0.125, 1);
      const bl = num(v.boardLength, 0);
      const js = clamp(num(v.joistSpacing, 16), 12, 24);
      const waste = clamp(num(v.waste, 10), 0, 25);
      if (!(L > 0) || !(W > 0) || !(bw > 0) || !(bl > 0)) {
        return head('Decking Calculator') + '\n' +
          'Enter deck length, width, board face width and board length, all above\n' +
          'zero. A 5/4 x 6 board has a 5.5 in face; composite boards are usually\n' +
          '5.5 in with a 1/4 in gap.';
      }
      const area = L * W;
      const pitch = bw + gap;
      const rows = Math.max(1, Math.floor((W * 12 + gap) / pitch)); // last board needs no gap after it
      const piecesPerRow = Math.ceil(L / bl);
      const boards = rows * piecesPerRow;
      const withWaste = Math.ceil(boards * (1 + waste / 100));
      const joists = Math.ceil((W * 12) / js) + 1;
      const joistLength = L;
      const rimJoists = 2 * L;
      const screws = Math.ceil(area * 2.5);
      const linearFt = area * 12 / pitch;
      return head('Decking Calculator') + '\n' +
        kv('Deck', n2(L, 1) + ' x ' + n2(W, 1) + ' ft = ' + grp(area, 0) + ' ft2') + '\n' +
        kv('Board', n2(bw, 2) + ' in face with a ' + n2(gap, 2) + ' in gap') + '\n' +
        kv('Joist spacing', n2(js, 0) + ' in on centre') + '\n\n' +
        sub('Boards') + '\n' +
        kv('Rows', rows + ' rows across the ' + n2(W, 1) + ' ft width') + '\n' +
        kv('Pieces per row', piecesPerRow + ' x ' + n2(bl, 1) + ' ft') + '\n' +
        kv('Boards, net', grp(boards, 0)) + '\n' +
        kv('With ' + n2(waste, 0) + '% waste', grp(withWaste, 0) + ' boards') + '\n' +
        kv('Board linear feet', grp(rows * L, 0) + ' ft') + '\n' +
        kv('Decking area to buy', grp(withWaste * bw * bl * 12 / 144, 0) + ' ft2 of board face') + '\n\n' +
        sub('Framing') + '\n' +
        kv('Joists', joists + ' x ' + n2(joistLength, 1) + ' ft (2x8 or 2x10)') + '\n' +
        kv('Rim / ledger', n2(rimJoists, 1) + ' ft') + '\n' +
        kv('Beam lines', Math.ceil(joistLength / 8) + ' with posts every 6-8 ft') + '\n' +
        kv('Concrete per post', 'about 2 bags of 50 lb fast-set per 12 in footing') + '\n\n' +
        sub('Fasteners') + '\n' +
        kv('Screws', grp(screws, 0) + ' at 2.5 per ft2 (two per board per joist)') + '\n' +
        kv('Hidden clips', grp(Math.max(0, rows - 1) * joists, 0) + ' clip pairs (one per gap at each joist)') + '\n' +
        kv('Joist tape', n2(joists * joistLength, 0) + ' ft to protect joist tops') + '\n\n' +
        note('board rows assume a single-direction layout with butt joints landing on joists. Diagonal or picture-frame layouts add 15-20% waste, so raise the waste figure before ordering.');
    }
  });

  /* ================================================================== *
   * 66. Dehumidifier Size Calculator
   * ================================================================== */
  add({
    id: 'dehumidifier-size-calculator',
    name: 'Dehumidifier Size Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Sizes a dehumidifier in pints per day from room volume, dampness level and temperature.',
    fields: [
      F('length', 'Room length (ft)', 20),
      F('width', 'Room width (ft)', 15),
      F('height', 'Ceiling height (ft)', 9),
      S('damp', 'Dampness level', ['Dry / musty smell only', 'Moderately damp', 'Very damp', 'Wet (water marks)', 'Extremely wet'], 'Very damp'),
      F('temp', 'Room temperature (deg F)', 72)
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const H = num(v.height, 0);
      const damp = pick(['Dry / musty smell only', 'Moderately damp', 'Very damp', 'Wet (water marks)', 'Extremely wet'], str(v.damp, 'Very damp'));
      const tempF = clamp(num(v.temp, 72), 40, 100);
      if (!(L > 0) || !(W > 0) || !(H > 0)) {
        return head('Dehumidifier Size Calculator') + '\n' +
          'Enter room length, width and ceiling height in feet, all above zero.\n' +
          'Dehumidifiers are rated in pints per day at 80 deg F and 60% RH; the\n' +
          'AHAM scale runs from 10 pints for a dry basement to 70 for a wet one.';
      }
      const area = L * W;
      const volume = area * H;
      const basePer1000 = { 'Dry / musty smell only': 10, 'Moderately damp': 20, 'Very damp': 30, 'Wet (water marks)': 50, 'Extremely wet': 70 }[damp];
      const areaFactor = area / 1000;
      const heightFactor = H / 8;
      const tempFactor = tempF >= 80 ? 1 : tempF >= 70 ? 0.9 : tempF >= 60 ? 0.7 : 0.5;
      const pints = basePer1000 * areaFactor * heightFactor / tempFactor;
      const litres = pints * 0.473176;
      const btu = pints * 1000; // rough latent load, ~1000 Btu per pint
      const kwh = pints * 0.3; // ~0.3 kWh per pint extracted by a modern compressor unit
      const AHAM = [10, 14, 20, 22, 30, 35, 45, 50, 70, 90];
      let unit = 0;
      for (let i = 0; i < AHAM.length; i++) { if (unit === 0 && AHAM[i] >= pints - 0.01) unit = AHAM[i]; }
      const unitText = unit === 0 ? 'two 70-pint units, or one 90-pint' : unit + ' pint';
      return head('Dehumidifier Size Calculator') + '\n' +
        kv('Room', n2(L, 1) + ' x ' + n2(W, 1) + ' x ' + n2(H, 1) + ' ft') + '\n' +
        kv('Floor area', grp(area, 0) + ' ft2 (' + n2(area * 0.09290304, 1) + ' m2)') + '\n' +
        kv('Volume', grp(volume, 0) + ' ft3 (' + n2(volume * 0.0283168, 2) + ' m3)') + '\n' +
        kv('Dampness', damp + ' - base ' + basePer1000 + ' pints/day per 1000 ft2') + '\n\n' +
        sub('Capacity') + '\n' +
        kv('Pints per day', n2(pints, 1) + ' pints/day') + '\n' +
        kv('Litres per day', n2(litres, 2) + ' L/day') + '\n' +
        kv('Smallest unit that works', unitText + ' (AHAM rating at 80 deg F)') + '\n' +
        kv('Real output at your temp', n2((unit || 90) * tempFactor, 0) + ' pints/day at ' + n2(tempF, 0) + ' deg F') + '\n' +
        kv('Temperature derating', n2(tempFactor, 2) + 'x at ' + n2(tempF, 0) + ' deg F') + '\n' +
        kv('Latent load', grp(btu, 0) + ' Btu/day of moisture removal') + '\n\n' +
        sub('Running it') + '\n' +
        kv('Daily energy', n2(kwh, 1) + ' kWh at about 0.3 kWh per pint') + '\n' +
        kv('Monthly cost', money(kwh * 30 * 8, 0) + ' at ' + money(8, 0) + ' per kWh') + '\n' +
        kv('Target humidity', '45-50% RH in living space, 50-55% in a basement') + '\n' +
        kv('Drain option', 'use a hose to a floor drain for unattended running') + '\n' +
        kv('Placement', 'central, 8-12 in off the wall, doors to damp rooms open') + '\n\n' +
        note('ratings are measured at 80 deg F / 60% RH. A cold basement (under 60 deg F) needs a desiccant unit, because compressor dehumidifiers lose most of their capacity and frost the coil.');
    }
  });

  /* ================================================================== *
   * 67. Drywall Calculator
   * ================================================================== */
  add({
    id: 'drywall-calculator',
    name: 'Drywall Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Estimates drywall sheets, joint compound, tape, screws and studs for a room with or without a ceiling.',
    fields: [
      F('length', 'Room length (ft)', 16),
      F('width', 'Room width (ft)', 12),
      F('height', 'Wall height (ft)', 9),
      S('sheets', 'Sheet size', ['4 x 8 ft', '4 x 9 ft', '4 x 10 ft', '4 x 12 ft'], '4 x 8 ft'),
      S('ceiling', 'Ceiling?', ['Yes, include ceiling', 'Walls only'], 'Yes, include ceiling'),
      F('openings', 'Doors + windows area (ft2)', 60),
      F('waste', 'Waste (%)', 10)
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const H = num(v.height, 0);
      const sheetLabel = pick(['4 x 8 ft', '4 x 9 ft', '4 x 10 ft', '4 x 12 ft'], str(v.sheets, '4 x 8 ft'));
      const sheetDims = sheetLabel.split(' x ').map((x) => parseFloat(x));
      const sheetArea = sheetDims[0] * sheetDims[1];
      const incCeil = pick(['Yes, include ceiling', 'Walls only'], str(v.ceiling, 'Yes, include ceiling')).indexOf('Yes') === 0;
      const openings = Math.max(0, num(v.openings, 0));
      const waste = clamp(num(v.waste, 10), 0, 30);
      if (!(L > 0) || !(W > 0) || !(H > 0)) {
        return head('Drywall Calculator') + '\n' +
          'Enter room length, width and wall height in feet, all above zero.\n' +
          'Sheet count = total area / sheet area, plus waste for cuts and corners.';
      }
      const walls = 2 * (L + W) * H;
      const ceiling = incCeil ? L * W : 0;
      const gross = walls + ceiling;
      const net = Math.max(0, gross - openings);
      const sheets = Math.ceil((net * (1 + waste / 100)) / sheetArea);
      const mudGal = net / 100 * 1.0; // ~1 gal per 100 sq ft for 3 coats
      const tapeFt = net * 0.45 + (2 * (L + W) * 0.3);
      const screws = Math.ceil(net * 1.1);
      const studs = Math.ceil((2 * (L + W) * 12) / 16) + 4;
      const track = 2 * (L + W);
      return head('Drywall Calculator') + '\n' +
        kv('Room', n2(L, 1) + ' x ' + n2(W, 1) + ' x ' + n2(H, 1) + ' ft') + '\n' +
        kv('Wall area', grp(walls, 0) + ' ft2') + '\n' +
        kv('Ceiling area', incCeil ? grp(ceiling, 0) + ' ft2' : 'not included') + '\n' +
        kv('Deduct openings', grp(openings, 0) + ' ft2') + '\n' +
        kv('Net area to cover', grp(net, 0) + ' ft2 (' + n2(net * 0.09290304, 1) + ' m2)') + '\n\n' +
        sub('Sheets') + '\n' +
        kv('Sheet size', sheetLabel + ' = ' + n2(sheetArea, 0) + ' ft2') + '\n' +
        kv('Sheets needed', sheets + ' (includes ' + n2(waste, 0) + '% waste)') + '\n' +
        kv('Sheets for walls only', Math.ceil((walls * (1 + waste / 100)) / sheetArea)) + '\n' +
        kv('Weight', grp(sheets * sheetArea * 1.6, 0) + ' lb at 1.6 lb per ft2 (1/2 in)') + '\n' +
        kv('Edge type', 'tapered edges for butt joints, square edges only for corners and butt cuts') + '\n\n' +
        sub('Finishing') + '\n' +
        kv('Joint compound', n2(mudGal, 1) + ' gal (about 1 gal per 100 ft2, three coats)') + '\n' +
        kv('Drywall tape', grp(tapeFt, 0) + ' ft of paper tape') + '\n' +
        kv('Screws', grp(screws, 0) + ' x 1-1/4 in coarse thread at 12 in on centre') + '\n' +
        kv('Corner bead', n2(H * 4, 0) + ' ft for four inside corners (' + n2(H, 1) + ' ft each)') + '\n\n' +
        sub('Framing check') + '\n' +
        kv('Studs at 16 in', studs + ' studs, ' + n2(track, 0) + ' ft of track') + '\n' +
        kv('Ceiling joists', Math.ceil((W * 12) / 16) + 1 + ' at 16 in spacing') + '\n' +
        kv('Board orientation', 'hang ceilings first, then walls, with the top sheet tight to the ceiling') + '\n\n' +
        note('sheet counts assume butt joints land on framing and no sheet is reused. Rooms longer than 12 ft need a 4 x 12 sheet or careful stagger to avoid a joint over a doorway.');
    }
  });

  /* ================================================================== *
   * 68. Duct Size Calculator
   * ================================================================== */
  add({
    id: 'duct-size-calculator',
    name: 'Duct Size Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Sizes round and rectangular duct from airflow and friction rate, with velocity and equivalent-diameter checks.',
    fields: [
      F('cfm', 'Airflow (CFM)', 400),
      F('friction', 'Friction rate (in.wg per 100 ft)', 0.1),
      S('shape', 'Duct shape', ['Round', 'Rectangular'], 'Round'),
      F('aspect', 'Width / height ratio (rectangular)', 2)
    ],
    run(v) {
      const Q = num(v.cfm, 0);
      const fr = num(v.friction, 0);
      const shape = pick(['Round', 'Rectangular'], str(v.shape, 'Round'));
      const ar = clamp(num(v.aspect, 2), 1, 4);
      if (!(Q > 0) || !(fr > 0)) {
        return head('Duct Size Calculator') + '\n' +
          'Enter airflow in CFM and a friction rate in in.wg per 100 ft.\n' +
          'Residential trunk ducts are usually designed at 0.1 in.wg/100 ft,\n' +
          'branch runs at 0.06-0.08, and a return at 0.05-0.08.';
      }
      // ASHRAE friction: dP = 0.109136 * Q^1.9 / D^5.02
      const Dtarget = Math.pow((0.109136 * Math.pow(Q, 1.9)) / fr, 1 / 5.02);
      // rectangle: equivalent diameter De = 1.30 (a b)^0.625 / (a + b)^0.25
      let hSide = Dtarget;
      if (shape === 'Rectangular') {
        let lo = 1;
        let hi = 80;
        for (let i = 0; i < 80; i += 1) {
          const mid = (lo + hi) / 2;
          const a = ar * mid;
          const de = 1.3 * Math.pow(a * mid, 0.625) / Math.pow(a + mid, 0.25);
          if (de < Dtarget) lo = mid;
          else hi = mid;
        }
        hSide = (lo + hi) / 2;
      }
      const wSide = shape === 'Rectangular' ? ar * hSide : Dtarget;
      const areaFt2 = shape === 'Rectangular' ? (wSide * hSide) / 144 : (Math.PI * Math.pow(Dtarget / 24, 2));
      const velocity = areaFt2 > 0 ? Q / areaFt2 : 0;
      const vp = Math.pow(velocity / 4005, 2);
      const std = [4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36];
      const nextRound = std.find((d) => d >= Dtarget) || Math.ceil(Dtarget);
      const rectStd = (x) => {
        const base = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36];
        return base.find((b) => b >= x) || Math.ceil(x);
      };
      const noise = velocity > 1400 ? 'too fast - expect whistle and noise, upsize the duct' : velocity > 1000 ? 'normal trunk velocity' : 'quiet, low velocity';
      return head('Duct Size Calculator') + '\n' +
        kv('Airflow', grp(Q, 0) + ' CFM (' + n2(Q * 1.699, 0) + ' m3/h)') + '\n' +
        kv('Friction rate', n2(fr, 3) + ' in.wg per 100 ft') + '\n\n' +
        sub('Result') + '\n' +
        kv('Equivalent diameter', n2(Dtarget, 2) + ' in') + '\n' +
        (shape === 'Rectangular'
          ? kv('Rectangular size', rectStd(wSide) + ' x ' + rectStd(hSide) + ' in (about ' + n2(wSide, 1) + ' x ' + n2(hSide, 1) + ')') + '\n' + kv('Aspect ratio', n2(wSide / Math.max(hSide, 0.1), 2) + ' : 1')
          : kv('Round size', nextRound + ' in nominal (nearest standard above ' + n2(Dtarget, 1) + ' in)')) + '\n' +
        kv('Duct area', n2(areaFt2, 3) + ' ft2') + '\n' +
        kv('Velocity', grp(velocity, 0) + ' ft/min (' + n2(velocity * 0.00508, 2) + ' m/s)') + '\n' +
        kv('Velocity pressure', n2(vp, 3) + ' in.wg') + '\n' +
        kv('Noise check', noise) + '\n\n' +
        sub('Design notes') + '\n' +
        kv('Rules of thumb', 'trunk 0.1 in/100 ft at 900-1200 fpm, branch 700-900 fpm, return 600-800 fpm') + '\n' +
        kv('Equivalent length', 'each 90 deg elbow adds 30-60 ft of straight duct') + '\n' +
        kv('Flex duct', 'derate flexible duct by 20-30% versus smooth metal for the same size') + '\n' +
        kv('Balancing', 'add a damper on every branch and balance after the system runs') + '\n\n' +
        note('sizing uses the ASHRAE equal-friction equation for smooth galvanised duct. Lined duct, flex runs, filters and coils all add resistance, so verify static pressure at the air handler before committing to a size.');
    }
  });

  /* ================================================================== *
   * 69. Fence Calculator
   * ================================================================== */
  add({
    id: 'fence-calculator',
    name: 'Fence Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Counts posts, rails, pickets, concrete and cost for a run of picket or privacy fence.',
    fields: [
      F('length', 'Fence run (ft)', 100),
      F('spacing', 'Post spacing (ft)', 8),
      F('height', 'Fence height (ft)', 6),
      F('rails', 'Rails per section', 2),
      F('picketW', 'Picket width (in)', 5.5),
      F('gap', 'Gap between pickets (in)', 0.25),
      F('postPrice', 'Post price', 650),
      F('picketPrice', 'Picket price', 180),
      F('railPrice', 'Rail price', 240)
    ],
    run(v) {
      const L = num(v.length, 0);
      const sp = clamp(num(v.spacing, 8), 4, 12);
      const H = num(v.height, 0);
      const rails = clamp(Math.round(num(v.rails, 2)), 1, 4);
      const pw = num(v.picketW, 0);
      const gap = clamp(num(v.gap, 0.25), 0, 2);
      const pPost = Math.max(0, num(v.postPrice, 0));
      const pPick = Math.max(0, num(v.picketPrice, 0));
      const pRail = Math.max(0, num(v.railPrice, 0));
      if (!(L > 0) || !(pw > 0) || !(H > 0)) {
        return head('Fence Calculator') + '\n' +
          'Enter the fence run in feet, height in feet and picket width in inches.\n' +
          'Posts normally sit every 8 ft (2.4 m), and a 6 ft privacy fence needs\n' +
          '2-3 rails per bay.';
      }
      const sections = Math.ceil(L / sp);
      const posts = sections + 1;
      const railCount = sections * rails;
      const pickets = Math.ceil((L * 12) / (pw + gap));
      const holeDia = 10;
      const holeDepth = 30; // in, 2 ft 6 in
      const holeFt3 = Math.PI / 4 * Math.pow(holeDia / 12, 2) * (holeDepth / 12);
      const bagFt3 = 0.375; // a 50 lb bag of fast-set postcrete yields about 0.375 ft3
      const bagsPerPost = Math.max(1, Math.ceil(holeFt3 / bagFt3));
      const concreteBags = posts * bagsPerPost;
      const concreteKg = concreteBags * 22.7;
      const cost = posts * pPost + pickets * pPick + railCount * pRail;
      const picketFt = pickets * pw / 12;
      return head('Fence Calculator') + '\n' +
        kv('Run', n2(L, 1) + ' ft (' + n2(L * 0.3048, 1) + ' m), ' + n2(H, 1) + ' ft high') + '\n' +
        kv('Post spacing', n2(sp, 1) + ' ft') + '\n\n' +
        sub('Materials') + '\n' +
        kv('Posts', posts + ' (4x4 in, set 2 ft 6 in deep, 1/3 of post length in ground)') + '\n' +
        kv('Sections', sections) + '\n' +
        kv('Rails', railCount + ' x ' + n2(sp, 1) + ' ft (' + rails + ' per section)') + '\n' +
        kv('Pickets', grp(pickets, 0) + ' at ' + n2(pw, 2) + ' in with ' + n2(gap, 2) + ' in gaps') + '\n' +
        kv('Picket coverage', n2(picketFt, 1) + ' ft of board edge') + '\n' +
        kv('Board feet of pickets', n2(pickets * pw * H * 0.625 / 12, 0) + ' bf at 5/8 in thick') + '\n' +
        kv('Concrete', concreteBags + ' bags of 50 lb (' + n2(concreteKg, 0) + ' kg), ' + bagsPerPost + ' per ' + holeDia + ' in x ' + holeDepth + ' in hole') + '\n' +
        kv('Screws / nails', grp(pickets * 2 + railCount * 4, 0) + ' fasteners, galvanised') + '\n\n' +
        sub('Cost') + '\n' +
        kv('Posts', money(posts * pPost, 0)) + '\n' +
        kv('Pickets', money(pickets * pPick, 0)) + '\n' +
        kv('Rails', money(railCount * pRail, 0)) + '\n' +
        kv('Total', money(cost, 0) + ' plus concrete and fixings') + '\n' +
        kv('Per foot', money(safeDiv(cost, L, 0), 0)) + '\n\n' +
        sub('Build order') + '\n' +
        '  1. string a line and mark post holes at ' + n2(sp, 1) + ' ft centres\n' +
        '  2. dig 8-10 in diameter holes, 30 in deep, below the frost line\n' +
        '  3. set posts plumb with concrete, brace until cured (24 h)\n' +
        '  4. fit rails between posts, then pickets, checking a 4 in sphere gap\n' +
        '  5. cap posts and treat cut ends with preservative\n\n' +
        note('add one extra post and 5% pickets for corners, gates and sloping ground. A gate needs its own pair of posts set in deeper concrete, not hung on a line post.');
    }
  });

  /* ================================================================== *
   * 70. Firewood Cord Calculator
   * ================================================================== */
  add({
    id: 'firewood-cord-calculator',
    name: 'Firewood Cord Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Converts a wood stack into cords, face cords and heat energy for the species you are burning.',
    fields: [
      F('length', 'Stack length (ft)', 8),
      F('height', 'Stack height (ft)', 4),
      F('depth', 'Stack depth (ft)', 4),
      F('logLength', 'Log length (in)', 16),
      S('species', 'Wood species', ['Oak', 'Maple', 'Ash', 'Birch', 'Beech', 'Pine / softwood', 'Eucalyptus'], 'Oak'),
      F('price', 'Price per full cord', 18000)
    ],
    run(v) {
      const L = num(v.length, 0);
      const H = num(v.height, 0);
      const D = num(v.depth, 0);
      const logLen = clamp(num(v.logLength, 16), 8, 48);
      const species = pick(['Oak', 'Maple', 'Ash', 'Birch', 'Beech', 'Pine / softwood', 'Eucalyptus'], str(v.species, 'Oak'));
      const price = Math.max(0, num(v.price, 0));
      if (!(L > 0) || !(H > 0) || !(D > 0)) {
        return head('Firewood Cord Calculator') + '\n' +
          'Enter the stack length, height and depth in feet, all above zero.\n' +
          'A full cord is 128 ft3 (8 x 4 x 4 ft, stacked). A face cord is 8 x 4 ft\n' +
          'wide by one log length deep, so a 16 in face cord is a third of a cord.';
      }
      const ft3 = L * H * D;
      const cords = ft3 / 128;
      const faceCordVol = 32 * (logLen / 12);
      const faceCords = ft3 / faceCordVol;
      const solidFt3 = ft3 * 0.7; // stacking air space
      const btuPerCord = { Oak: 24.6, Maple: 20.0, Ash: 23.6, Birch: 21.3, Beech: 22.8, 'Pine / softwood': 15.8, Eucalyptus: 22.0 }[species];
      const weightPerCord = { Oak: 3800, Maple: 3400, Ash: 3600, Birch: 3400, Beech: 3600, 'Pine / softwood': 2600, Eucalyptus: 3900 }[species];
      const mmbtu = cords * btuPerCord;
      const kwh = mmbtu * 293.07;
      const weight = cords * weightPerCord;
      return head('Firewood Cord Calculator') + '\n' +
        kv('Stack', n2(L, 1) + ' x ' + n2(H, 1) + ' x ' + n2(D, 1) + ' ft') + '\n' +
        kv('Species', species + ', ' + logLen + ' in logs') + '\n\n' +
        sub('Volume') + '\n' +
        kv('Stacked volume', grp(ft3, 1) + ' ft3 (' + n2(ft3 * 0.0283168, 2) + ' m3)') + '\n' +
        kv('Full cords', n2(cords, 3) + ' cord(s) of 128 ft3') + '\n' +
        kv('Face cords', n2(faceCords, 2) + ' (' + n2(faceCordVol, 1) + ' ft3 each at ' + logLen + ' in)') + '\n' +
        kv('Solid wood', n2(solidFt3, 1) + ' ft3 after about 30% air space') + '\n' +
        kv('Weight', grp(weight, 0) + ' lb (' + n2(weight * 0.4536, 0) + ' kg)') + '\n\n' +
        sub('Heat value') + '\n' +
        kv('Energy per cord', n2(btuPerCord, 1) + ' million Btu (seasoned)') + '\n' +
        kv('Total heat', n2(mmbtu, 2) + ' million Btu') + '\n' +
        kv('In kWh', grp(kwh, 0) + ' kWh equivalent') + '\n' +
        kv('Heating days', 'about ' + n2(mmbtu / 0.35, 0) + ' days at 350,000 Btu/day') + '\n' +
        kv('At ' + money(price, 0) + ' per cord', money(cords * price, 0) + ' for this stack') + '\n' +
        kv('Cost per million Btu', money(safeDiv(cords * price, mmbtu, 0), 0)) + '\n\n' +
        sub('Seasoning') + '\n' +
        kv('Moisture target', 'under 20% (split, stack off the ground, top covered)') + '\n' +
        kv('Dry time', species === 'Oak' ? '12-18 months - oak is slow' : species === 'Pine / softwood' ? '6-9 months' : '9-12 months') + '\n' +
        kv('Test', 'two split faces knocked together should ring, not thud') + '\n\n' +
        note('heat values assume seasoned wood at 20% moisture. Green wood loses roughly 15% of its heat to evaporating water, and a stack measured loose can hold 10% less wood than a tightly stacked cord.');
    }
  });

  /* ================================================================== *
   * 71. Flooring Calculator
   * ================================================================== */
  add({
    id: 'flooring-calculator',
    name: 'Flooring Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Works out flooring area, boxes, underlay and cost for laminate, tile, vinyl or hardwood.',
    fields: [
      F('length', 'Room length (ft)', 16),
      F('width', 'Room width (ft)', 12),
      S('type', 'Flooring', ['Laminate (plank)', 'Engineered hardwood', 'Luxury vinyl plank', 'Ceramic tile', 'Solid hardwood'], 'Laminate (plank)'),
      F('coverage', 'Coverage per box / carton (ft2)', 20.1),
      F('waste', 'Waste (%)', 8),
      F('price', 'Price per box', 2400)
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const type = pick(['Laminate (plank)', 'Engineered hardwood', 'Luxury vinyl plank', 'Ceramic tile', 'Solid hardwood'], str(v.type, 'Laminate (plank)'));
      const cov = clamp(num(v.coverage, 20.1), 1, 200);
      const waste = clamp(num(v.waste, 8), 0, 30);
      const price = Math.max(0, num(v.price, 0));
      if (!(L > 0) || !(W > 0)) {
        return head('Flooring Calculator') + '\n' +
          'Enter the room length and width in feet, both above zero, plus the\n' +
          'coverage printed on the box. Waste runs 5-8% for a straight lay and\n' +
          '12-15% for a diagonal or herringbone pattern.';
      }
      const area = L * W;
      const adjusted = area * (1 + waste / 100);
      const boxes = Math.ceil(adjusted / cov);
      const cost = boxes * price;
      const underlay = area * 1.05;
      const planks = type.toLowerCase().indexOf('tile') >= 0 ? Math.ceil(area / 1.0) : Math.ceil(area / 2.2);
      const rows = type.toLowerCase().indexOf('tile') >= 0 ? Math.ceil((W * 12) / 12) : Math.ceil((W * 12) / 7.5);
      const trim = 2 * (L + W);
      return head('Flooring Calculator') + '\n' +
        kv('Room', n2(L, 1) + ' x ' + n2(W, 1) + ' ft = ' + grp(area, 0) + ' ft2') + '\n' +
        kv('Area in metres', n2(area * 0.09290304, 2) + ' m2 (' + n2(area / 9, 2) + ' yd2)') + '\n' +
        kv('Flooring type', type) + '\n\n' +
        sub('Order') + '\n' +
        kv('Waste', n2(waste, 0) + '% -> order ' + grp(adjusted, 1) + ' ft2') + '\n' +
        kv('Coverage per box', n2(cov, 2) + ' ft2') + '\n' +
        kv('Boxes needed', boxes + ' (' + n2(boxes * cov, 1) + ' ft2 delivered)') + '\n' +
        kv('Extra from rounding', n2(Math.max(0, boxes * cov - adjusted), 1) + ' ft2 of spare') + '\n' +
        kv('Estimated planks/tiles', planks + ', in about ' + rows + ' rows') + '\n\n' +
        sub('Cost and extras') + '\n' +
        kv('Price per box', money(price, 0)) + '\n' +
        kv('Flooring total', money(cost, 0)) + '\n' +
        kv('Per square foot', money(safeDiv(cost, area, 0), 2)) + '\n' +
        kv('Underlay needed', grp(underlay, 0) + ' ft2 (100 sq ft rolls -> ' + Math.ceil(underlay / 100) + ')') + '\n' +
        kv('Skirting / trim', n2(trim, 1) + ' ft of perimeter') + '\n' +
        kv('Thresholds', 'count doorways open to this room') + '\n\n' +
        sub('Install notes') + '\n' +
        '  - acclimatise boxes flat in the room for 48 hours\n' +
        '  - check the subfloor is flat within 3 mm over 2 m\n' +
        '  - leave a 10 mm expansion gap at every wall, covered by skirting\n' +
        '  - stagger end joints at least 200 mm between rows\n' +
        '  - keep one spare box for future repairs\n\n' +
        note('coverage per box differs by product and by lot; always use the figure printed on the carton you buy, not a catalogue average.');
    }
  });

  /* ================================================================== *
   * 72. Grass Seed Calculator
   * ================================================================== */
  add({
    id: 'grass-seed-calculator',
    name: 'Grass Seed Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Calculates seed weight for new lawns or overseeding by grass type, area and sowing method.',
    fields: [
      F('area', 'Lawn area (sq ft)', 2000),
      S('grass', 'Grass type', ['Kentucky bluegrass', 'Tall fescue', 'Perennial ryegrass', 'Bermuda', 'Zoysia', 'Fine fescue', 'Bahia'], 'Tall fescue'),
      S('job', 'Job type', ['New lawn', 'Overseeding', 'Repair patches'], 'New lawn'),
      F('price', 'Seed price per lb', 450),
      F('bagSize', 'Bag size (lb)', 25)
    ],
    run(v) {
      const area = num(v.area, 0);
      const grass = pick(['Kentucky bluegrass', 'Tall fescue', 'Perennial ryegrass', 'Bermuda', 'Zoysia', 'Fine fescue', 'Bahia'], str(v.grass, 'Tall fescue'));
      const job = pick(['New lawn', 'Overseeding', 'Repair patches'], str(v.job, 'New lawn'));
      const price = Math.max(0, num(v.price, 0));
      const bag = clamp(num(v.bagSize, 25), 1, 50);
      if (!(area > 0)) {
        return head('Grass Seed Calculator') + '\n' +
          'Enter the lawn area in square feet above zero (length x width).\n' +
          'Seeding rates per 1000 ft2 for new lawns: Kentucky bluegrass 1-1.5 lb,\n' +
          'tall fescue 6-8 lb, perennial ryegrass 5-7 lb, Bermuda 1-1.5 lb.';
      }
      const rates = {
        'Kentucky bluegrass': [1.5, 1],
        'Tall fescue': [8, 6],
        'Perennial ryegrass': [7, 5],
        Bermuda: [1.5, 1],
        Zoysia: [1.5, 1],
        'Fine fescue': [5, 3],
        Bahia: [7, 5]
      }[grass];
      const factor = job === 'New lawn' ? 1 : job === 'Overseeding' ? 0.55 : 1.4;
      const rate = rates[0] * factor;
      const low = rates[1] * factor;
      const seed = (area / 1000) * rate;
      const bags = Math.ceil(seed / bag);
      const cost = bags * bag * price;
      const seedPerM2 = seed * 10.7639 / area * 1; // lb per 1000ft2 -> per m2
      return head('Grass Seed Calculator') + '\n' +
        kv('Area', grp(area, 0) + ' ft2 (' + n2(area * 0.09290304, 0) + ' m2)') + '\n' +
        kv('Grass', grass + ', ' + job.toLowerCase()) + '\n' +
        kv('Seeding rate', n2(rate, 2) + ' lb per 1000 ft2 (range ' + n2(low, 2) + '-' + n2(rate, 2) + ')') + '\n\n' +
        sub('Seed') + '\n' +
        kv('Seed needed', n2(seed, 2) + ' lb (' + n2(seed * 0.4536, 2) + ' kg)') + '\n' +
        kv('Bags of ' + bag + ' lb', bags + ' bag(s)') + '\n' +
        kv('Grammes per m2', n2(seed * 453.6 / Math.max(1, area * 0.09290304), 1) + ' g/m2') + '\n' +
        kv('Seeds per ft2', grp(seed * 200000 / Math.max(1, area), 0) + ' (roughly 200,000 seeds per lb)') + '\n\n' +
        sub('Cost') + '\n' +
        kv('Price per lb', money(price, 0)) + '\n' +
        kv('Cost of ' + bags + ' x ' + bag + ' lb bag', money(cost, 0)) + '\n' +
        kv('Spare seed after sowing', n2(Math.max(0, bags * bag - seed), 2) + ' lb - reseal and store dry') + '\n' +
        kv('Per 1000 ft2 of lawn', money(safeDiv(cost, area / 1000, 0), 0)) + '\n\n' +
        sub('Sowing plan') + '\n' +
        '  1. clear debris, then till and level; add 1 in of compost on poor soil\n' +
        '  2. split the seed into two halves and sow at right angles for even cover\n' +
        '  3. rake in lightly, no deeper than 1/4 in\n' +
        '  4. roll or walk over to firm seed-to-soil contact\n' +
        '  5. water lightly twice a day for 2 weeks, keeping the top 1 in moist\n' +
        '  6. first mow at 3 in when the grass reaches 4 in\n\n' +
        kv('Germination', grass === 'Bermuda' || grass === 'Zoysia' ? '7-21 days in warm soil (over 20 deg C)' : '10-21 days in soil above 15 deg C') + '\n' +
        kv('Best season', grass === 'Bermuda' || grass === 'Zoysia' || grass === 'Bahia' ? 'late spring to midsummer' : 'early autumn or early spring') + '\n\n' +
        note('rates are for pure live seed. Check the label for purity and germination percentages and divide by (purity x germination) to adjust, since a 90% / 85% lot needs about 30% more weight.');
    }
  });

  /* ================================================================== *
   * 73. Gravel, Sand and Topsoil Calculator
   * ================================================================== */
  add({
    id: 'gravel-sand-topsoil-calculator',
    name: 'Gravel, Sand & Topsoil Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Converts an area and depth into cubic volume, tonnes and bags for gravel, sand, topsoil or mulch.',
    fields: [
      F('length', 'Length (ft)', 20),
      F('width', 'Width (ft)', 10),
      F('depth', 'Depth (in)', 4),
      S('material', 'Material', ['Gravel 20 mm', 'Crushed stone', 'Builder sand', 'Topsoil', 'Compost', 'Bark mulch'], 'Gravel 20 mm'),
      F('density', 'Bulk density (t/m3)', 1.5),
      F('price', 'Price per tonne', 1600),
      F('bagVol', 'Bag volume (ft3)', 0.5)
    ],
    run(v) {
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const D = num(v.depth, 0);
      const material = pick(['Gravel 20 mm', 'Crushed stone', 'Builder sand', 'Topsoil', 'Compost', 'Bark mulch'], str(v.material, 'Gravel 20 mm'));
      const densDefault = { 'Gravel 20 mm': 1.5, 'Crushed stone': 1.6, 'Builder sand': 1.6, Topsoil: 1.3, Compost: 0.6, 'Bark mulch': 0.35 }[material];
      const dens = clamp(num(v.density, densDefault), 0.2, 2.5);
      const price = Math.max(0, num(v.price, 0));
      const bagVol = clamp(num(v.bagVol, 0.5), 0.05, 3);
      if (!(L > 0) || !(W > 0) || !(D > 0)) {
        return head('Gravel, Sand & Topsoil Calculator') + '\n' +
          'Enter length, width and depth, all above zero (feet and inches).\n' +
          'Volume = length x width x depth / 12. Bulk densities: gravel 1.5, sand\n' +
          '1.6, topsoil 1.3, mulch 0.35 tonnes per cubic metre.';
      }
      const ft3 = L * W * (D / 12);
      const yd3 = ft3 / 27;
      const m3 = ft3 * 0.0283168466;
      const tonnes = m3 * dens;
      const tonnesWaste = tonnes * 1.05;
      const bags = Math.ceil(ft3 / bagVol);
      const cost = tonnesWaste * price;
      const trips = Math.ceil(tonnesWaste / 18);
      return head('Gravel, Sand & Topsoil Calculator') + '\n' +
        kv('Area', n2(L, 1) + ' x ' + n2(W, 1) + ' ft = ' + grp(L * W, 0) + ' ft2') + '\n' +
        kv('Depth', n2(D, 2) + ' in (' + n2(D * 25.4, 0) + ' mm)') + '\n' +
        kv('Material', material + ', bulk density ' + n2(dens, 2) + ' t/m3') + '\n\n' +
        sub('Volume') + '\n' +
        kv('Cubic feet', n2(ft3, 2) + ' ft3') + '\n' +
        kv('Cubic yards', n2(yd3, 3) + ' yd3') + '\n' +
        kv('Cubic metres', n2(m3, 3) + ' m3') + '\n' +
        kv('Litres', grp(m3 * 1000, 0) + ' L') + '\n\n' +
        sub('Weight and cost') + '\n' +
        kv('Weight', n2(tonnes, 2) + ' t (' + n2(tonnes * 1.10231, 2) + ' US tons)') + '\n' +
        kv('Order with 5% spare', n2(tonnesWaste, 2) + ' t') + '\n' +
        kv('Bags of ' + n2(bagVol, 2) + ' ft3', grp(bags, 0) + ' bags') + '\n' +
        kv('Deliveries', trips + ' x 18 t load(s)') + '\n' +
        kv('Material cost', money(cost, 0) + ' at ' + money(price, 0) + ' per tonne') + '\n' +
        kv('Per square foot', money(safeDiv(cost, L * W, 0), 2)) + '\n\n' +
        sub('Depth guide') + '\n' +
        '  - gravel driveway: 4 in compacted over a 4-6 in base\n' +
        '  - decorative gravel bed: 2-3 in over weed membrane\n' +
        '  - topsoil for a lawn: 4-6 in, 8 in for beds\n' +
        '  - bark mulch: 2-3 in, never against a wall (keep 6 in clear)\n\n' +
        note('bulk density varies with moisture and grading, so treat the tonnage as a planning figure. Bagged material is sold by volume, which is why the bag count can look very different from the tonne weight.');
    }
  });

  /* ================================================================== *
   * 74. HVAC Sizing Calculator
   * ================================================================== */
  add({
    id: 'hvac-sizing-calculator',
    name: 'HVAC Sizing Calculator',
    group: 'Construction And DIY Calculators',
    desc: 'Estimates cooling and heating capacity, airflow and running cost from floor area, insulation and climate.',
    fields: [
      F('area', 'Conditioned floor area (sq ft)', 1500),
      F('height', 'Ceiling height (ft)', 9),
      S('climate', 'Climate', ['Hot (40 deg C+ summers)', 'Warm', 'Mixed', 'Cool'], 'Hot (40 deg C+ summers)'),
      S('insulation', 'Insulation / glazing', ['Good (R-30+, double glazed)', 'Average', 'Poor (single glazed, little insulation)'], 'Average'),
      F('occupants', 'Occupants', 4),
      F('seer', 'Equipment SEER', 18),
      F('rate', 'Electricity rate per kWh', 8)
    ],
    run(v) {
      const area = num(v.area, 0);
      const h = clamp(num(v.height, 9), 7, 20);
      const climate = pick(['Hot (40 deg C+ summers)', 'Warm', 'Mixed', 'Cool'], str(v.climate, 'Hot (40 deg C+ summers)'));
      const ins = pick(['Good (R-30+, double glazed)', 'Average', 'Poor (single glazed, little insulation)'], str(v.insulation, 'Average'));
      const occ = clamp(Math.round(num(v.occupants, 4)), 1, 20);
      const seer = clamp(num(v.seer, 18), 10, 40);
      const rate = Math.max(0, num(v.rate, 8));
      if (!(area > 0)) {
        return head('HVAC Sizing Calculator') + '\n' +
          'Enter the conditioned floor area in square feet above zero.\n' +
          'A rough starting point is 20-30 Btu per ft2 in a hot climate and 18-22 in\n' +
          'a mixed one; 12,000 Btu/h is one ton of cooling.';
      }
      const climateFactor = { 'Hot (40 deg C+ summers)': 28, Warm: 24, Mixed: 20, Cool: 17 }[climate];
      const insFactor = { 'Good (R-30+, double glazed)': 0.85, Average: 1, 'Poor (single glazed, little insulation)': 1.2 }[ins];
      const heightFactor = h / 8;
      const btu = area * climateFactor * insFactor * heightFactor + occ * 400;
      const tons = btu / 12000;
      const tonsRounded = Math.ceil(tons * 2) / 2;
      const cfm = tonsRounded * 400;
      const kw = (btu / 12000) * (12 / seer);
      const hoursPerYear = climate === 'Hot (40 deg C+ summers)' ? 2200 : climate === 'Warm' ? 1600 : climate === 'Mixed' ? 1000 : 600;
      const kwhYear = kw * hoursPerYear;
      const heatFactor = { 'Hot (40 deg C+ summers)': 12, Warm: 20, Mixed: 30, Cool: 42 }[climate];
      const heatingBtu = area * heatFactor * insFactor;
      return head('HVAC Sizing Calculator') + '\n' +
        kv('Area', grp(area, 0) + ' ft2 with ' + n2(h, 1) + ' ft ceilings') + '\n' +
        kv('Climate', climate + ' - ' + climateFactor + ' Btu/ft2 base') + '\n' +
        kv('Envelope', ins + ' - ' + n2(insFactor, 2) + 'x factor') + '\n\n' +
        sub('Cooling') + '\n' +
        kv('Sensible load', grp(area * climateFactor * insFactor * heightFactor, 0) + ' Btu/h') + '\n' +
        kv('Plus occupants', grp(occ * 400, 0) + ' Btu/h for ' + occ + ' people') + '\n' +
        kv('Total cooling', grp(btu, 0) + ' Btu/h') + '\n' +
        kv('Tonnage', n2(tons, 2) + ' tons') + '\n' +
        kv('Round to', n2(tonsRounded, 1) + ' ton unit (sizes come in 0.5 ton steps)') + '\n' +
        kv('Airflow', grp(cfm, 0) + ' CFM at 400 CFM per ton') + '\n' +
        kv('Duct trunk', 'about ' + Math.round(cfm / 900 * 10) / 10 + ' ft2 of duct cross-section') + '\n\n' +
        sub('Heating') + '\n' +
        kv('Rough heat load', grp(heatingBtu, 0) + ' Btu/h at ' + heatFactor + ' Btu/ft2') + '\n' +
        kv('Heat pump size', n2(heatingBtu / 12000, 1) + ' ton equivalent in heating mode') + '\n' +
        kv('Balance point', 'heat pump output falls below the load near 2-5 deg C outdoor') + '\n\n' +
        sub('Running cost') + '\n' +
        kv('Input power', n2(kw, 2) + ' kW at SEER ' + n2(seer, 0)) + '\n' +
        kv('Full-load hours', grp(hoursPerYear, 0) + ' per year for this climate') + '\n' +
        kv('Annual energy', grp(kwhYear, 0) + ' kWh') + '\n' +
        kv('Annual cost', money(kwhYear * rate, 0) + ' at ' + money(rate, 2) + ' per kWh') + '\n' +
        kv('Per month', money(kwhYear * rate / 12, 0)) + '\n\n' +
        sub('Before you buy') + '\n' +
        '  - a room-by-room Manual J load is the only accurate sizing method\n' +
        '  - oversized units short-cycle: poor dehumidification and faster wear\n' +
        '  - check static pressure and duct size; most systems are duct-limited\n' +
        '  - in a hot climate, shade west glazing before adding tonnage\n\n' +
        note('this is a rule-of-thumb estimate from floor area, envelope and climate. Orientation, glazing area, roof colour, infiltration and internal gains can move the real load by 30% in either direction.');
    }
  });
})();
