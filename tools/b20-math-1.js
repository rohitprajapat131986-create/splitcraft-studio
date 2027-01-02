(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------- formatting ---------- */
  const plain = (n, d = 6) => {
    if (typeof n === 'bigint') return n.toString();
    if (!Number.isFinite(n)) return 'n/a';
    const r = Number(n.toFixed(d));
    if (Object.is(r, -0)) return '0';
    return String(r);
  };
  const pct = (n, d = 2) => plain(n * 100, d) + '%';
  const pad = (s, w) => {
    const t = String(s);
    return t.length >= w ? t : t + ' '.repeat(w - t.length);
  };
  const padL = (s, w) => {
    const t = String(s);
    return t.length >= w ? t : ' '.repeat(w - t.length) + t;
  };
  const sep = (label) => (label ? '--- ' + label + ' ' + '-'.repeat(Math.max(4, 46 - label.length)) : '-'.repeat(52));

  /* ---------- integer helpers ---------- */
  const gcd = (a, b) => {
    let x = Math.abs(Math.trunc(num(a, 0)));
    let y = Math.abs(Math.trunc(num(b, 0)));
    while (y) { const t = x % y; x = y; y = t; }
    return x || 1;
  };
  const lcm = (a, b) => {
    const x = Math.abs(Math.trunc(num(a, 1)));
    const y = Math.abs(Math.trunc(num(b, 1)));
    if (!x || !y) return 0;
    return (x / gcd(x, y)) * y;
  };
  const egcd = (a, b) => {
    let oldR = num(a, 0);
    let r = num(b, 0);
    let oldS = 1;
    let s = 0;
    let oldT = 0;
    let t = 1;
    while (r !== 0) {
      const q = Math.trunc(oldR / r);
      const nr = oldR - q * r;
      oldR = r;
      r = nr;
      const ns = oldS - q * s;
      oldS = s;
      s = ns;
      const nt = oldT - q * t;
      oldT = t;
      t = nt;
    }
    return { g: oldR, x: oldS, y: oldT };
  };
  const bgcd = (a, b) => {
    let x = a < 0n ? -a : a;
    let y = b < 0n ? -b : b;
    while (y) { const t = x % y; x = y; y = t; }
    return x;
  };
  const bpow = (b, e) => {
    let r = 1n;
    let base = BigInt(b);
    let k = BigInt(e);
    while (k > 0n) {
      if (k & 1n) r *= base;
      base *= base;
      k >>= 1n;
    }
    return r;
  };
  const falling = (x, k) => {
    let r = 1;
    for (let i = 0; i < k; i++) r *= x - i;
    return r;
  };
  const bfactSmall = (n) => {
    if (n < 0) return NaN;
    if (n > 170) return Infinity;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  const bfact = (n) => {
    let r = 1n;
    for (let i = 2; i <= n; i++) r *= BigInt(i);
    return r;
  };
  const bbinom = (n, k) => {
    const kk = Math.min(k, n - k);
    if (kk < 0) return 0n;
    let r = 1n;
    for (let i = 0; i < kk; i++) r = (r * BigInt(n - i)) / BigInt(i + 1);
    return r;
  };
  const isPrime = (n) => {
    const m = Math.trunc(num(n, 0));
    if (m < 2) return false;
    if (m % 2 === 0) return m === 2;
    if (m % 3 === 0) return m === 3;
    for (let d = 5; d * d <= m; d += 6) {
      if (m % d === 0 || m % (d + 2) === 0) return false;
    }
    return true;
  };
  const factorize = (n) => {
    let m = Math.trunc(Math.abs(num(n, 0)));
    const out = [];
    if (m < 2) return out;
    let e = 0;
    while (m % 2 === 0) { m /= 2; e++; }
    if (e) out.push([2, e]);
    for (let d = 3; d * d <= m; d += 2) {
      let k = 0;
      while (m % d === 0) { m /= d; k++; }
      if (k) out.push([d, k]);
    }
    if (m > 1) out.push([m, 1]);
    return out;
  };
  const factStr = (f) => (f.length ? f.map(([p, e]) => (e > 1 ? p + '^' + e : String(p))).join(' × ') : '1');
  const divisors = (n) => {
    const m = Math.trunc(Math.abs(num(n, 0)));
    if (!m) return [];
    const f = factorize(m);
    let ds = [1];
    f.forEach(([p, e]) => {
      const next = [];
      let pk = 1;
      for (let i = 0; i <= e; i++) { ds.forEach((d) => next.push(d * pk)); pk *= p; }
      ds = next;
    });
    return ds.sort((a, b) => a - b);
  };
  const totient = (n) => {
    const m = Math.trunc(num(n, 0));
    if (m < 1) return 0;
    return factorize(m).reduce((acc, [p]) => (acc / p) * (p - 1), m);
  };
  const partitionsOf = (n) => {
    const ways = new Array(n + 1).fill(0);
    ways[0] = 1;
    for (let k = 1; k <= n; k++) for (let s = k; s <= n; s++) ways[s] += ways[s - k];
    return ways[n];
  };
  const popcount = (x) => {
    let n = x;
    let c = 0;
    while (n) { c += n & 1; n >>= 1; }
    return c;
  };

  /* ---------- special functions ---------- */
  const LN_G = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const lnGamma = (z) => {
    let x = num(z, 1);
    if (x <= 0 && Number.isInteger(x)) return NaN;
    if (x < 0.5) {
      const refl = Math.PI / Math.abs(Math.sin(Math.PI * x));
      const inner = lnGamma(1 - x);
      return Math.log(refl) - inner;
    }
    x -= 1;
    let a = 0.99999999999980993;
    for (let i = 0; i < LN_G.length; i++) a += LN_G[i] / (x + i + 1);
    const t = x + LN_G.length - 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  };
  const gammaFn = (z) => {
    const x = num(z, NaN);
    if (!Number.isFinite(x)) return NaN;
    if (x <= 0 && Number.isInteger(x)) return NaN;
    if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * Math.exp(lnGamma(1 - x)));
    return Math.exp(lnGamma(x));
  };
  const ERFC_C = [-1.3026537197817094, 6.4196979235649026e-1, 1.9476473204185836e-2,
    -9.561514786808631e-3, -9.46595344482036e-4, 3.66839497852761e-4, 4.2523324806907e-5,
    -2.0278578112534e-5, -1.624290004647e-6, 1.303655835580e-6, 1.5626441722e-8,
    -8.5238095915e-8, 6.529054439e-9, 5.059343495e-9, -9.91364156e-10, -2.27365122e-10,
    9.6467911e-11, 2.394038e-12, -6.886027e-12, 8.94487e-13, 3.13092e-13, -1.12708e-13,
    3.81e-16, 7.106e-15];
  const erfc = (x) => {
    const z = Math.abs(num(x, 0));
    if (z > 30) return x > 0 ? 0 : 2;
    const t = 2 / (2 + z);
    const ty = 4 * t - 2;
    let d = 0;
    let dd = 0;
    for (let j = ERFC_C.length - 1; j > 0; j--) {
      const tmp = d;
      d = ty * d - dd + ERFC_C[j];
      dd = tmp;
    }
    const ans = t * Math.exp(-z * z + 0.5 * (ERFC_C[0] + ty * d) - dd);
    return x >= 0 ? ans : 2 - ans;
  };
  const erf = (x) => 1 - erfc(x);
  const normalCdf = (z) => 0.5 * erfc(-num(z, 0) / Math.SQRT2);
  const normalPdf = (z) => Math.exp(-0.5 * num(z, 0) * num(z, 0)) / Math.sqrt(2 * Math.PI);

  /* ---------- numeric series ---------- */
  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : 0);
  const stdev = (a) => {
    if (a.length < 2) return 0;
    const m = mean(a);
    return Math.sqrt(sum(a.map((x) => (x - m) * (x - m))) / (a.length - 1));
  };
  const dedupe = (a) => Array.from(new Set(a));

  /* ---------- polynomial engine ---------- */
  const pTrim = (p) => {
    const q = p.slice();
    while (q.length > 1 && Math.abs(q[q.length - 1]) < 1e-12) q.pop();
    return q;
  };
  const pAdd = (a, b) => {
    const n = Math.max(a.length, b.length);
    const r = [];
    for (let i = 0; i < n; i++) r.push((a[i] || 0) + (b[i] || 0));
    return pTrim(r);
  };
  const pSub = (a, b) => pAdd(a, b.map((x) => -x));
  const pMul = (a, b) => {
    const r = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) r[i + j] += a[i] * b[j];
    return pTrim(r);
  };
  const pScale = (a, k) => pTrim(a.map((x) => x * k));
  const pPow = (a, n) => {
    let r = [1];
    for (let i = 0; i < n; i++) r = pMul(r, a);
    return pTrim(r);
  };
  const pEval = (p, x) => {
    let s = 0;
    for (let i = p.length - 1; i >= 0; i--) s = s * x + p[i];
    return s;
  };
  const pDeg = (p) => pTrim(p).length - 1;
  const pStr = (p, vn = 'x') => {
    const q = pTrim(p);
    const parts = [];
    for (let i = q.length - 1; i >= 0; i--) {
      const c = q[i];
      if (Math.abs(c) < 1e-12) continue;
      const ac = Math.abs(c);
      const cs = ac === 1 && i > 0 ? '' : plain(ac, 6);
      const vs = i === 0 ? '' : i === 1 ? vn : vn + '^' + i;
      parts.push({ sign: c < 0 ? '-' : '+', body: cs + vs });
    }
    if (!parts.length) return '0';
    return parts.map((t, i) => (i === 0 ? (t.sign === '-' ? '-' : '') : ' ' + t.sign + ' ') + t.body).join('');
  };
  const pDeriv = (p) => pTrim(p.slice(1).map((c, i) => c * (i + 1)));
  const parsePoly = (src) => {
    const s = String(src == null ? '' : src).toLowerCase().replace(/\s+/g, '')
      .replace(/[·×*]/g, '*').replace(/÷/g, '/').replace(/\*\*/g, '^');
    let i = 0;
    const isNum = (c) => (c >= '0' && c <= '9') || c === '.';
    const fail = (m) => { throw new Error(m + ' near position ' + (i + 1)); };
    const atom = () => {
      if (i >= s.length) fail('expression ends early');
      const c = s[i];
      if (c === '(') {
        i++;
        const v = expr();
        if (s[i] === ')') i++; else fail('missing closing bracket');
        return v;
      }
      if (isNum(c)) {
        const st = i;
        while (i < s.length && isNum(s[i])) i++;
        const n = parseFloat(s.slice(st, i));
        if (!Number.isFinite(n)) fail('bad number');
        return [n];
      }
      if (c === 'x') { i++; return [0, 1]; }
      return fail('unsupported character "' + c + '"');
    };
    const power = () => {
      let b = atom();
      if (s[i] === '^') {
        i++;
        const st = i;
        while (i < s.length && isNum(s[i])) i++;
        const e = parseInt(s.slice(st, i), 10);
        if (!Number.isFinite(e) || e < 0 || e > 30) throw new Error('only whole-number powers 0 to 30 are supported');
        b = pPow(b, e);
      }
      return b;
    };
    const term = () => {
      let sign = 1;
      while (s[i] === '-' || s[i] === '+') { if (s[i] === '-') sign = -sign; i++; }
      let v = power();
      while (i < s.length) {
        const c = s[i];
        if (c === '*' || c === '/') {
          i++;
          const r = power();
          if (c === '*') v = pMul(v, r);
          else {
            if (pDeg(r) > 0) throw new Error('dividing by a variable is not a polynomial operation');
            const d = r[0] || 0;
            if (!d) throw new Error('division by zero');
            v = pScale(v, 1 / d);
          }
        } else if (c === '(' || c === 'x' || isNum(c)) {
          v = pMul(v, power());
        } else break;
      }
      return sign < 0 ? pScale(v, -1) : v;
    };
    const expr = () => {
      let v = term();
      while (i < s.length && (s[i] === '+' || s[i] === '-')) {
        const op = s[i];
        i++;
        const r = term();
        v = op === '+' ? pAdd(v, r) : pSub(v, r);
      }
      return v;
    };
    const res = expr();
    if (i < s.length) fail('unexpected "' + s[i] + '"');
    return pTrim(res);
  };

  /* ---------- real expression engine ---------- */
  const FNS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, cbrt: Math.cbrt,
    abs: Math.abs, ln: Math.log, log: Math.log10, log10: Math.log10, log2: Math.log2,
    exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign
  };
  const evalExpr = (src, vars) => {
    const s = String(src == null ? '' : src).toLowerCase().replace(/\s+/g, '')
      .replace(/\*\*/g, '^').replace(/[·×]/g, '*').replace(/÷/g, '/');
    if (!s) throw new Error('empty expression');
    let i = 0;
    const peek = () => s[i];
    const bad = (m) => { throw new Error(m + ' near position ' + (i + 1)); };
    const base = () => {
      const c = peek();
      if (c === '(') {
        i++;
        const v = expr();
        if (peek() === ')') i++; else bad('missing closing bracket');
        return v;
      }
      if (/[0-9.]/.test(c || '')) {
        const st = i;
        while (i < s.length && /[0-9.]/.test(s[i])) i++;
        const v = parseFloat(s.slice(st, i));
        if (!Number.isFinite(v)) bad('bad number');
        return v;
      }
      if (/[a-z]/.test(c || '')) {
        const st = i;
        while (i < s.length && /[a-z0-9_]/.test(s[i])) i++;
        const id = s.slice(st, i);
        if (id === 'pi') return Math.PI;
        if (id === 'e') return Math.E;
        if (vars && Object.prototype.hasOwnProperty.call(vars, id)) {
          const v = num(vars[id], NaN);
          if (!Number.isFinite(v)) throw new Error('"' + id + '" has no number');
          return v;
        }
        if (Object.prototype.hasOwnProperty.call(FNS, id)) {
          let arg;
          if (peek() === '(') {
            i++;
            arg = expr();
            if (peek() === ')') i++; else bad('missing closing bracket');
          } else arg = power();
          const val = FNS[id](arg);
          if (!Number.isFinite(val)) throw new Error(id + ' is not defined at that input');
          return val;
        }
        const letters = id.split('');
        if (letters.length > 1 && vars && letters.every((ch) => Object.prototype.hasOwnProperty.call(vars, ch))) {
          return letters.reduce((prod, ch) => prod * num(vars[ch], 1), 1);
        }
        return bad('unknown name "' + id + '"');
      }
      return bad('unexpected "' + (c || 'end of expression') + '"');
    };
    const power = () => {
      const b = base();
      if (peek() === '^') {
        i++;
        const e = unary();
        const v = Math.pow(b, e);
        if (!Number.isFinite(v)) throw new Error('that power is out of range');
        return v;
      }
      return b;
    };
    const unary = () => {
      if (peek() === '-') { i++; return -unary(); }
      if (peek() === '+') { i++; return unary(); }
      return power();
    };
    const term = () => {
      let v = unary();
      while (i < s.length) {
        const c = s[i];
        if (c === '*') { i++; v *= unary(); }
        else if (c === '/') {
          i++;
          const d = unary();
          if (d === 0) throw new Error('division by zero');
          v /= d;
        } else if (c === '(' || /[0-9.]/.test(c) || /[a-z]/.test(c)) v *= unary();
        else break;
        if (!Number.isFinite(v)) throw new Error('the value is out of range');
      }
      return v;
    };
    const expr = () => {
      let v = term();
      while (i < s.length && (s[i] === '+' || s[i] === '-')) {
        const op = s[i];
        i++;
        const r = term();
        v = op === '+' ? v + r : v - r;
        if (!Number.isFinite(v)) throw new Error('the value is out of range');
      }
      return v;
    };
    const out = expr();
    if (i < s.length) bad('unexpected "' + s[i] + '"');
    if (!Number.isFinite(out)) throw new Error('the value is out of range');
    return out;
  };
  const safeEval = (src, vars) => {
    try { return evalExpr(src, vars); } catch (e) { return NaN; }
  };

  /* ---------- boolean engine ---------- */
  const boolParse = (src) => {
    const s = String(src == null ? '' : src).toUpperCase().replace(/\s+/g, '')
      .replace(/XOR/g, '^').replace(/AND/g, '&').replace(/OR/g, '|').replace(/NOT/g, '!')
      .replace(/[∧·.]/g, '&').replace(/[∨+]/g, '|').replace(/[¬~]/g, '!');
    if (!s) throw new Error('enter a Boolean expression');
    const vars = new Set();
    let i = 0;
    const pOr = () => {
      let l = pXor();
      while (s[i] === '|') { i++; const r = pXor(); const lf = l; l = (a) => (lf(a) || r(a) ? 1 : 0); }
      return l;
    };
    const pXor = () => {
      let l = pAnd();
      while (s[i] === '^') { i++; const r = pAnd(); const lf = l; l = (a) => (lf(a) ^ r(a)); }
      return l;
    };
    const pAnd = () => {
      let l = pNot();
      for (;;) {
        if (s[i] === '&') { i++; const r = pNot(); const lf = l; l = (a) => lf(a) & r(a); }
        else if (/[A-Z(]/.test(s[i] || '')) { const r = pNot(); const lf = l; l = (a) => lf(a) & r(a); }
        else break;
      }
      return l;
    };
    const pNot = () => {
      if (s[i] === '!') { i++; const r = pNot(); return (a) => 1 - r(a); }
      return pAtom();
    };
    const pAtom = () => {
      if (s[i] === '(') {
        i++;
        const e = pOr();
        if (s[i] === ')') i++; else throw new Error('missing closing bracket');
        return e;
      }
      const c = s[i];
      if (/[A-Z]/.test(c || '')) {
        i++;
        vars.add(c);
        return (a) => (a[c] ? 1 : 0);
      }
      throw new Error('unexpected "' + (c || 'end') + '" in the expression');
    };
    const fn = pOr();
    if (i < s.length) throw new Error('unexpected "' + s[i] + '" in the expression');
    return { fn, vars: Array.from(vars).sort() };
  };
  const qmSimplify = (minterms, n) => {
    const mt = dedupe(minterms.filter((m) => m >= 0 && m < (1 << n))).sort((a, b) => a - b);
    if (!mt.length) return { terms: [], text: '0' };
    let current = mt.map((m) => ({ m, mask: 0 }));
    const primes = [];
    const seen = new Set();
    while (current.length) {
      const used = new Set();
      const next = [];
      const nextSeen = new Set();
      for (let a = 0; a < current.length; a++) {
        for (let b = a + 1; b < current.length; b++) {
          const A = current[a];
          const B = current[b];
          if (A.mask !== B.mask) continue;
          const diff = A.m ^ B.m;
          if (popcount(diff) !== 1 || (diff & A.mask)) continue;
          used.add(a);
          used.add(b);
          const nm = { m: A.m & ~diff, mask: A.mask | diff };
          const key = nm.m + ':' + nm.mask;
          if (!nextSeen.has(key)) { nextSeen.add(key); next.push(nm); }
        }
      }
      current.forEach((t, idx) => {
        if (!used.has(idx)) {
          const key = t.m + ':' + t.mask;
          if (!seen.has(key)) { seen.add(key); primes.push(t); }
        }
      });
      current = next;
    }
    const letters = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
    const covers = (p, m) => (m & ~p.mask) === (p.m & ~p.mask);
    const cover = primes.map((p) => mt.filter((m) => covers(p, m)));
    const chosen = [];
    const covered = new Set();
    const chart = mt.map((m) => primes.map((p, pi) => (covers(p, m) ? pi : -1)).filter((x) => x >= 0));
    chart.forEach((c, mi) => {
      if (c.length === 1 && !chosen.includes(c[0])) {
        chosen.push(c[0]);
        cover[c[0]].forEach((m) => covered.add(m));
      }
    });
    while (covered.size < mt.length) {
      let best = -1;
      let gain = 0;
      primes.forEach((p, pi) => {
        if (chosen.includes(pi)) return;
        const g = cover[pi].filter((m) => !covered.has(m)).length;
        if (g > gain) { gain = g; best = pi; }
      });
      if (best < 0) break;
      chosen.push(best);
      cover[best].forEach((m) => covered.add(m));
    }
    const termText = (p) => {
      const lits = [];
      for (let b = 0; b < n; b++) {
        const bit = 1 << (n - 1 - b);
        if (p.mask & bit) continue;
        lits.push((p.m & bit ? '' : '!') + letters[b]);
      }
      return lits.length ? lits.join('') : '1';
    };
    const terms = chosen.map((pi) => primes[pi]).sort((a, b) => a.mask - b.mask || a.m - b.m);
    return { terms, text: terms.length ? terms.map(termText).join(' + ') : '1', all: primes, termText };
  };

  /* ---------- graph helpers ---------- */
  const parseEdges = (txt) => {
    const out = [];
    linesList(txt).forEach((line) => {
      const t = String(line).trim();
      if (!t || t.charAt(0) === '#') return;
      let m = t.match(/^([A-Za-z0-9_]+)\s*(?:--|-|->|→|:|\s)\s*([A-Za-z0-9_]+)\s*(?:[:,=\s]\s*(-?[0-9.]+))?$/);
      if (m) {
        out.push({ a: m[1], b: m[2], w: m[3] === undefined ? 1 : num(m[3], 1) });
        return;
      }
      const parts = t.split(/[,;:\s]+/).filter(Boolean);
      if (parts.length >= 2) out.push({ a: parts[0], b: parts[1], w: parts.length > 2 ? num(parts[2], 1) : 1 });
    });
    return out.filter((e) => e.a !== e.b || true);
  };
  const buildAdj = (edges, directed) => {
    const adj = new Map();
    const ensure = (x) => {
      if (!adj.has(x)) adj.set(x, []);
      return adj.get(x);
    };
    edges.forEach((e) => {
      ensure(e.a);
      ensure(e.b);
      adj.get(e.a).push({ to: e.b, w: e.w });
      if (!directed) adj.get(e.b).push({ to: e.a, w: e.w });
    });
    return adj;
  };
  const combinations = (arr, k) => {
    const out = [];
    const rec = (start, cur) => {
      if (cur.length === k) { out.push(cur.slice()); return; }
      for (let i = start; i < arr.length; i++) {
        cur.push(arr[i]);
        rec(i + 1, cur);
        cur.pop();
      }
    };
    rec(0, []);
    return out;
  };
  const permutations = (arr) => {
    if (arr.length <= 1) return [arr.slice()];
    const out = [];
    arr.forEach((x, i) => {
      const rest = arr.slice(0, i).concat(arr.slice(i + 1));
      permutations(rest).forEach((p) => out.push([x].concat(p)));
    });
    return out;
  };
  const bfsReach = (adj, start, directed) => {
    const seen = new Set([start]);
    const q = [start];
    while (q.length) {
      const cur = q.shift();
      (adj.get(cur) || []).forEach((e) => {
        if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); }
      });
    }
    return seen;
  };
  const asciiPlot = (fn, xmin, xmax, w, h) => {
    const ys = [];
    for (let i = 0; i < w; i++) {
      const x = xmin + ((xmax - xmin) * i) / (w - 1);
      ys.push(fn(x));
    }
    const finite = ys.filter((y) => Number.isFinite(y));
    if (!finite.length) return ['(no finite values inside this window)'];
    let lo = Math.min(...finite);
    let hi = Math.max(...finite);
    if (hi - lo < 1e-12) { hi += 1; lo -= 1; }
    const grid = Array.from({ length: h }, () => new Array(w).fill(' '));
    ys.forEach((y, i) => {
      if (!Number.isFinite(y)) return;
      const r = Math.round(((hi - y) / (hi - lo)) * (h - 1));
      if (r >= 0 && r < h) grid[r][i] = '*';
    });
    if (lo <= 0 && hi >= 0) {
      const r0 = Math.round(((hi - 0) / (hi - lo)) * (h - 1));
      for (let i = 0; i < w; i++) if (grid[r0][i] === ' ') grid[r0][i] = '-';
    }
    return ['y top = ' + plain(hi, 4) + ', y bottom = ' + plain(lo, 4), ...grid.map((r) => r.join(''))];
  };

  /* ---------- linear algebra ---------- */
  const solveLinear = (A, b) => {
    const n = A.length;
    const M = A.map((row, i) => row.map((x) => num(x, 0)).concat([num(b[i], 0)]));
    for (let col = 0; col < n; col++) {
      let piv = col;
      for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      if (Math.abs(M[piv][col]) < 1e-12) return null;
      const tmp = M[col];
      M[col] = M[piv];
      M[piv] = tmp;
      const d = M[col][col];
      for (let c = col; c <= n; c++) M[col][c] /= d;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const f = M[r][col];
        if (!f) continue;
        for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
      }
    }
    return M.map((row) => row[n]);
  };

  /* ---------- field builders ---------- */
  const fld = (k, l, t, v, o) => {
    const f = { k, l, t, v };
    if (t === 'select') {
      const list = (o || []).map((x) => (Array.isArray(x) ? { v: String(x[0]), l: String(x[1]) } : { v: String(x), l: String(x) }));
      f.o = (o || []).map((x) => (Array.isArray(x) ? [String(x[0]), String(x[1])] : String(x)));
      f.opts = list;
      f.v = String(v);
    } else if (t === 'textarea') {
      f.rows = Math.min(10, Math.max(3, String(v).split('\n').length + 1));
    }
    return f;
  };
  const nf = (k, l, v) => fld(k, l, 'number', v);
  const tf = (k, l, v) => fld(k, l, 'text', v);
  const af = (k, l, v) => fld(k, l, 'textarea', v);
  const sf = (k, l, o, v) => fld(k, l, 'select', v, o);

  /* ================= 1. Beta function ================= */
  add({
    id: 'beta-function-calculator',
    name: 'Beta Function Calculator',
    group: 'Advanced Math Operations',
    desc: 'Evaluate the beta function B(x, y) with gamma-function workings, symmetry and integral checks.',
    fields: [nf('x', 'First parameter x', 2), nf('y', 'Second parameter y', 3)],
    run(v) {
      const X = num(v.x, 0);
      const Y = num(v.y, 0);
      const out = ['Beta Function B(x, y)', 'B(x, y) = Γ(x)Γ(y) / Γ(x+y) = ∫₀¹ t^(x−1)(1−t)^(y−1) dt', sep('Inputs')];
      out.push('x = ' + plain(X, 6) + ',  y = ' + plain(Y, 6));
      if ((X <= 0 && Number.isInteger(X)) || (Y <= 0 && Number.isInteger(Y))) {
        out.push('');
        out.push('Guard: the beta function has a pole where an argument is zero or a negative integer.');
        out.push('Use positive x and y (for example x = 2, y = 3) to get a finite value.');
        return out.join('\n');
      }
      const lgx = lnGamma(X);
      const lgy = lnGamma(Y);
      const lgxy = lnGamma(X + Y);
      const B = Math.exp(lgx + lgy - lgxy);
      out.push(sep('Result'));
      out.push('B(' + plain(X, 4) + ', ' + plain(Y, 4) + ') = ' + fmt(B, 8));
      out.push('ln B(x, y) = ln Γ(x) + ln Γ(y) − ln Γ(x+y) = ' + fmt(lgx + lgy - lgxy, 8));
      out.push(sep('Worked steps'));
      out.push('Γ(x)   = Γ(' + plain(X, 4) + ')  = ' + fmt(gammaFn(X), 8));
      out.push('Γ(y)   = Γ(' + plain(Y, 4) + ')  = ' + fmt(gammaFn(Y), 8));
      out.push('Γ(x+y) = Γ(' + plain(X + Y, 4) + ') = ' + fmt(gammaFn(X + Y), 8));
      out.push('B(x, y) = (' + fmt(gammaFn(X), 6) + ' × ' + fmt(gammaFn(Y), 6) + ') / ' + fmt(gammaFn(X + Y), 6) + ' = ' + fmt(B, 8));
      out.push(sep('Checks'));
      out.push('Symmetry B(y, x) = ' + fmt(Math.exp(lgy + lgx - lgxy), 8) + ' (same value, so B uses its inputs symmetrically)');
      out.push('Recurrence B(x, y) = B(x+1, y) + B(x, y+1):');
      const b1 = Math.exp(lnGamma(X + 1) + lgy - lnGamma(X + Y + 1));
      const b2 = Math.exp(lgx + lnGamma(Y + 1) - lnGamma(X + Y + 1));
      out.push('  B(x+1, y) = ' + fmt(b1, 8) + ',  B(x, y+1) = ' + fmt(b2, 8) + ',  sum = ' + fmt(b1 + b2, 8));
      out.push('  Difference from B(x, y): ' + fmt(b1 + b2 - B, 10));
      if (Number.isInteger(X) && Number.isInteger(Y) && X > 0 && Y > 0 && X + Y <= 171) {
        out.push('Factorial form (x, y whole numbers): B = (x−1)!(y−1)!/(x+y−1)!');
        out.push('  = ' + bfact(X - 1).toString() + ' × ' + bfact(Y - 1).toString() + ' / ' + bfact(X + Y - 1).toString() + ' = ' + fmt(B, 8));
      }
      out.push('Positive arguments keep the integral form valid; elsewhere the gamma ratio is the continuation.');
      return out.join('\n');
    }
  });

  /* ================= 2. Boolean algebra simplifier ================= */
  add({
    id: 'boolean-algebra-simplifier',
    name: 'Boolean Algebra Simplifier',
    group: 'Advanced Math Operations',
    desc: 'Simplify an AND/OR/NOT/XOR expression into minimal sum-of-products with a full truth table.',
    fields: [af('expr', 'Boolean expression (letters A–F, operators ! & | ^, brackets)', 'A & B | !A & C')],
    run(v) {
      const src = String(v.expr || '');
      let parsed;
      try {
        parsed = boolParse(src);
      } catch (e) {
        return 'Could not read the expression: ' + e.message + '\nUse single letters A to F, ! for NOT, & for AND, | for OR, ^ for XOR, and round brackets.';
      }
      const vars = parsed.vars;
      if (!vars.length) {
        return 'The expression has no variables, so it is a constant: ' + (parsed.fn({}) ? '1 (always true)' : '0 (always false)');
      }
      if (vars.length > 6) {
        return 'Variables found: ' + vars.join(', ') + '\nThis simplifier handles up to 6 variables (64 rows); remove one or two letters and try again.';
      }
      const n = vars.length;
      const rows = 1 << n;
      const bits = [];
      const outs = [];
      for (let m = 0; m < rows; m++) {
        const a = {};
        vars.forEach((name, i) => { a[name] = (m >> (n - 1 - i)) & 1; });
        bits.push(a);
        outs.push(parsed.fn(a) ? 1 : 0);
      }
      const ones = [];
      const zeros = [];
      outs.forEach((o, m) => (o ? ones.push(m) : zeros.push(m)));
      const qm = qmSimplify(ones, n);
      const qm0 = qmSimplify(zeros, n);
      const flip = (t) => t.split(/(?=[!A-Z])|(?<=!)/).filter(Boolean);
      const posTerms = qm0.terms.map((p) => {
        const lits = [];
        for (let b = 0; b < n; b++) {
          const bit = 1 << (n - 1 - b);
          if (p.mask & bit) continue;
          lits.push((p.m & bit ? '!' : '') + vars[b]);
        }
        return lits.length ? '(' + lits.join(' + ') + ')' : '(1)';
      });
      const posText = zeros.length === 0 ? '1' : zeros.length === rows ? '0' : posTerms.join('');
      const out = ['Boolean Simplifier', 'Input: ' + src.trim(), 'Variables: ' + vars.join(', ') + '  |  rows: ' + rows, sep('Truth table')];
      out.push(vars.map((x) => pad(x, 4)).join('') + ' | f');
      out.push('-'.repeat(vars.length * 4 + 3));
      outs.forEach((o, m) => {
        out.push(vars.map((x) => pad(bits[m][x], 4)).join('') + ' | ' + o);
      });
      out.push(sep('Minterms and maxterms'));
      out.push('Minterms (f = 1): ' + (ones.length ? ones.join(', ') : 'none'));
      out.push('Maxterms (f = 0): ' + (zeros.length ? zeros.join(', ') : 'none'));
      out.push('Canonical SOP: ' + (ones.length ? ones.map((m) => 'm' + m).join(' + ') : '0'));
      out.push(sep('Minimal sum of products'));
      out.push(qm.text);
      out.push('Literals in the minimal SOP: ' + (qm.terms.length ? qm.terms.reduce((s, p) => s + (n - popcount(p.mask)), 0) : 1));
      out.push('Product terms: ' + qm.terms.length);
      out.push(sep('Minimal product of sums'));
      out.push(posText);
      out.push(sep('Classification'));
      if (ones.length === rows) out.push('Tautology: true for every assignment.');
      else if (!ones.length) out.push('Contradiction: false for every assignment.');
      else out.push('Contingent: true for ' + ones.length + ' of ' + rows + ' assignments (' + pct(ones.length / rows) + ').');
      out.push('Complements: ' + zeros.length + ' rows make the function 0, so !f has ' + zeros.length + ' minterms.');
      return out.join('\n');
    }
  });

  /* ================= 3. Central limit theorem ================= */
  add({
    id: 'central-limit-theorem-calculator',
    name: 'Central Limit Theorem Calculator',
    group: 'Advanced Math Operations',
    desc: 'Approximate sampling-distribution probabilities for a sample mean using the normal limit.',
    fields: [nf('mu', 'Population mean μ', 50), nf('sigma', 'Population standard deviation σ', 10), nf('n', 'Sample size n', 25), nf('lower', 'Lower bound for the mean', 48), nf('upper', 'Upper bound for the mean', 53)],
    run(v) {
      const mu = num(v.mu, 0);
      const sd = num(v.sigma, 0);
      const n = Math.floor(num(v.n, 1));
      const lo = num(v.lower, mu);
      const hi = num(v.upper, mu);
      const out = ['Central Limit Theorem Calculator', sep('Inputs')];
      out.push('Population mean μ = ' + plain(mu, 6));
      out.push('Population standard deviation σ = ' + plain(sd, 6));
      out.push('Sample size n = ' + n);
      if (n < 1 || sd <= 0) {
        out.push('');
        out.push('Guard: the sample size must be at least 1 and the standard deviation must be positive.');
        out.push('Enter n ≥ 1 and σ > 0 to get a standard error.');
        return out.join('\n');
      }
      const se = sd / Math.sqrt(n);
      const zLo = (Math.min(lo, hi) - mu) / se;
      const zHi = (Math.max(lo, hi) - mu) / se;
      const p = normalCdf(zHi) - normalCdf(zLo);
      out.push(sep('Standard error'));
      out.push('SE = σ / √n = ' + plain(sd, 6) + ' / √' + n + ' = ' + fmt(se, 8));
      out.push(sep('Standardised bounds'));
      out.push('z₁ = (lower − μ)/SE = (' + plain(Math.min(lo, hi), 6) + ' − ' + plain(mu, 6) + ')/' + fmt(se, 6) + ' = ' + fmt(zLo, 6));
      out.push('z₂ = (upper − μ)/SE = (' + plain(Math.max(lo, hi), 6) + ' − ' + plain(mu, 6) + ')/' + fmt(se, 6) + ' = ' + fmt(zHi, 6));
      out.push(sep('Probabilities'));
      out.push('Φ(z₁) = ' + fmt(normalCdf(zLo), 8));
      out.push('Φ(z₂) = ' + fmt(normalCdf(zHi), 8));
      out.push('P(' + plain(Math.min(lo, hi), 6) + ' ≤ x̄ ≤ ' + plain(Math.max(lo, hi), 6) + ') ≈ ' + fmt(p, 8));
      out.push('P(x̄ > ' + plain(Math.max(lo, hi), 6) + ') ≈ ' + fmt(1 - normalCdf(zHi), 8));
      out.push('P(x̄ < ' + plain(Math.min(lo, hi), 6) + ') ≈ ' + fmt(normalCdf(zLo), 8));
      out.push(sep('Sampling distribution'));
      out.push('x̄ is approximately Normal with mean ' + plain(mu, 6) + ' and standard deviation ' + fmt(se, 6) + '.');
      out.push('68% range: ' + fmt(mu - se, 4) + ' to ' + fmt(mu + se, 4));
      out.push('95% range: ' + fmt(mu - 1.96 * se, 4) + ' to ' + fmt(mu + 1.96 * se, 4));
      out.push('99.7% range: ' + fmt(mu - 3 * se, 4) + ' to ' + fmt(mu + 3 * se, 4));
      out.push('Rule of thumb: n = ' + n + (n >= 30 ? ' is large enough for the normal approximation to be reliable.' : ' is below 30, so the approximation is only rough unless the population is already normal.'));
      return out.join('\n');
    }
  });

  /* ================= 4. Chinese remainder theorem ================= */
  add({
    id: 'chinese-remainder-theorem-calculator',
    name: 'Chinese Remainder Theorem Calculator',
    group: 'Advanced Math Operations',
    desc: 'Solve simultaneous congruences x ≡ a (mod m) and report the smallest non-negative solution.',
    fields: [af('lines', 'One congruence per line (a mod m)', '2 mod 3\n3 mod 5\n2 mod 7')],
    run(v) {
      const rows = linesList(v.lines).map((l) => l.trim()).filter(Boolean);
      const out = ['Chinese Remainder Theorem', 'Each line is read as x ≡ a (mod m).', sep('Congruences')];
      if (!rows.length) {
        out.push('No congruences were supplied. Enter at least one line such as "2 mod 3".');
        return out.join('\n');
      }
      const cong = [];
      rows.forEach((line, idx) => {
        const nums = line.match(/-?\d+/g) || [];
        if (nums.length < 2) {
          out.push('Line ' + (idx + 1) + ': "' + line + '" is incomplete (need a remainder and a modulus).');
          return;
        }
        const a = parseInt(nums[0], 10);
        const m = parseInt(nums[1], 10);
        if (m === 0) {
          out.push('Line ' + (idx + 1) + ': modulus 0 is not allowed.');
          return;
        }
        cong.push({ a, m: Math.abs(m) });
        out.push('x ≡ ' + a + ' (mod ' + Math.abs(m) + ')');
      });
      if (!cong.length) {
        out.push('');
        out.push('Nothing usable to solve. Try "2 mod 3" on its own line.');
        return out.join('\n');
      }
      let x = ((cong[0].a % cong[0].m) + cong[0].m) % cong[0].m;
      let M = cong[0].m;
      out.push(sep('Merging step by step'));
      out.push('Start: x ≡ ' + x + ' (mod ' + M + ')');
      let failed = false;
      for (let i = 1; i < cong.length; i++) {
        const a = cong[i].a;
        const m = cong[i].m;
        const g = gcd(M, m);
        const diff = a - x;
        out.push('Combine with x ≡ ' + a + ' (mod ' + m + '), gcd(' + M + ', ' + m + ') = ' + g);
        if (diff % g !== 0) {
          out.push('  Remainder difference ' + diff + ' is not a multiple of ' + g + ', so the system is inconsistent.');
          failed = true;
          break;
        }
        const m1 = M / g;
        const m2 = m / g;
        const step = diff / g;
        const eg = egcd(m1, m2);
        let inv = eg.x % m2;
        if (inv < 0) inv += m2;
        const t = (((step * inv) % m2) + m2) % m2;
        x = x + M * t;
        M = M * m2;
        x = ((x % M) + M) % M;
        out.push('  ' + m1 + '·t ≡ ' + (step % m2) + ' (mod ' + m2 + ') gives t ≡ ' + t + ' (mod ' + m2 + ')');
        out.push('  New solution: x ≡ ' + x + ' (mod ' + M + ')');
      }
      out.push(sep('Answer'));
      if (failed) {
        out.push('No integer x satisfies all of these congruences together.');
        out.push('Two conditions can conflict when their moduli share a factor and the remainders differ by a non-multiple of that factor.');
        return out.join('\n');
      }
      out.push('x ≡ ' + x + ' (mod ' + M + ')');
      out.push('Smallest non-negative solution: x = ' + x);
      out.push('General solution: x = ' + x + ' + ' + M + 'k for any whole number k.');
      out.push(sep('Verification'));
      cong.forEach((c) => {
        out.push('x mod ' + c.m + ' = ' + (x % c.m) + '  (wanted ' + (((c.a % c.m) + c.m) % c.m) + ')');
      });
      const coprime = cong.every((c, i) => cong.every((d, j) => i === j || gcd(c.m, d.m) === 1));
      out.push('Pairwise coprime moduli: ' + (coprime ? 'yes, so the solution is unique modulo the product' : 'no, so the combined modulus is the least common multiple'));
      return out.join('\n');
    }
  });

  /* ================= 5. Complementary error function ================= */
  add({
    id: 'complementary-error-function-calculator',
    name: 'Complementary Error Function Calculator',
    group: 'Advanced Math Operations',
    desc: 'Compute erfc(x) with erf, scaled erfcx and the Gaussian tail probability.',
    fields: [nf('x', 'Value x', 1.5)],
    run(v) {
      const x = num(v.x, 0);
      const out = ['Complementary Error Function erfc(x)', 'erfc(x) = 1 − erf(x) = 2/√π · ∫ₓ^∞ e^(−t²) dt', sep('Input')];
      out.push('x = ' + plain(x, 8));
      if (Math.abs(x) > 26) {
        out.push('');
        out.push('Guard: |x| is beyond 26, where erfc underflows or saturates in double precision.');
        out.push('Result is effectively ' + (x > 0 ? '0 (positive tail)' : '2 (full mass)') + '.');
        const tiny = x > 0 ? 'erfc(x) ≈ exp(−x²)/(x√π) = ' + fmt(Math.exp(-x * x) / (Math.abs(x) * Math.sqrt(Math.PI)), 6) : 'erfc(x) ≈ 2';
        out.push(tiny);
        return out.join('\n');
      }
      const ec = erfc(x);
      const e = erf(x);
      out.push(sep('Results'));
      out.push('erfc(' + plain(x, 4) + ') = ' + fmt(ec, 10));
      out.push('erf(' + plain(x, 4) + ') = ' + fmt(e, 10));
      out.push('erf(x) + erfc(x) = ' + fmt(e + ec, 12) + ' (must be 1)');
      out.push('Scaled erfcx(x) = e^(x²)·erfc(x) = ' + fmt(Math.exp(Math.min(700, x * x)) * ec, 8));
      out.push('Derivative d/dx erfc(x) = −2/√π · e^(−x²) = ' + fmt((-2 / Math.sqrt(Math.PI)) * Math.exp(-x * x), 8));
      out.push('Gaussian tail P(Z > x) = erfc(x/√2)/2 = ' + fmt(erfc(x / Math.SQRT2) / 2, 8));
      out.push(sep('Series check'));
      let series = 0;
      let term = x;
      const twoOverSqrtPi = 2 / Math.sqrt(Math.PI);
      for (let k = 0; k < 30; k++) {
        const tk = (k % 2 === 0 ? 1 : -1) * Math.pow(x, 2 * k + 1) / (bfactSmall(k) * (2 * k + 1));
        series += tk;
      }
      out.push('erf(x) ≈ 2/√π · Σ (−1)^k x^(2k+1)/(k!(2k+1)) = ' + fmt(twoOverSqrtPi * series, 10));
      out.push('Series minus direct value: ' + fmt(twoOverSqrtPi * series - e, 10) + ' (series converges fastest for small |x|)');
      out.push(sep('Reference points'));
      out.push('erfc(0) = 1, erfc(0.5) = ' + fmt(erfc(0.5), 6) + ', erfc(1) = ' + fmt(erfc(1), 6));
      out.push('erfc(2) = ' + fmt(erfc(2), 6) + ', erfc(3) = ' + fmt(erfc(3), 6));
      out.push('Symmetry: erfc(−x) = 2 − erfc(x), here ' + fmt(erfc(-x), 8));
      return out.join('\n');
    }
  });

  /* ================= 6. Conway's Game of Life ================= */
  add({
    id: 'conways-game-of-life',
    name: "Conway's Game of Life",
    group: 'Advanced Math Operations',
    desc: 'Step a #/dot grid through Conway rules and show each generation with population counts.',
    fields: [af('grid', 'Starting grid (# = alive, . = dead)', '.....\n..#..\n..#..\n..#..\n.....'), nf('gens', 'Generations to run', 3)],
    run(v) {
      const raw = linesList(v.grid).map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim().length);
      const gens = clamp(Math.floor(num(v.gens, 3)), 0, 20);
      const out = ["Conway's Game of Life", 'Rules: a live cell with 2 or 3 neighbours survives; a dead cell with exactly 3 neighbours is born; everything else dies.'];
      if (!raw.length) {
        out.push('');
        out.push('The grid is empty. Draw a shape with # marks, for example a vertical blinker:');
        out.push('\n.....\n..#..\n..#..\n..#..\n.....');
        return out.join('\n');
      }
      const h = raw.length;
      const w = Math.max(...raw.map((l) => l.length));
      let board = [];
      for (let y = 0; y < h; y++) {
        const row = [];
        for (let x = 0; x < w; x++) {
          const c = raw[y][x] || '.';
          row.push(c === '#' || c === 'O' || c === 'o' || c === '1' || c === 'X' ? 1 : 0);
        }
        board.push(row);
      }
      const render = (b) => b.map((r) => r.map((c) => (c ? '#' : '.')).join('')).join('\n');
      const pop = (b) => b.reduce((s, r) => s + r.reduce((a, c) => a + c, 0), 0);
      const step = (b) => {
        const nb = b.map((r) => r.map(() => 0));
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            let n = 0;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                if (!dx && !dy) continue;
                const yy = y + dy;
                const xx = x + dx;
                if (yy >= 0 && yy < h && xx >= 0 && xx < w) n += b[yy][xx];
              }
            }
            nb[y][x] = b[y][x] ? (n === 2 || n === 3 ? 1 : 0) : n === 3 ? 1 : 0;
          }
        }
        return nb;
      };
      out.push('Grid: ' + w + ' × ' + h + ', starting population ' + pop(board));
      const show = Math.min(gens, 4);
      for (let g = 1; g <= Math.min(gens, 4); g++) {
        const prev = pop(board);
        board = step(board);
        out.push(sep('Generation ' + g));
        out.push(render(board));
        out.push('Population: ' + pop(board) + ' (change ' + (pop(board) - prev >= 0 ? '+' : '') + (pop(board) - prev) + ')');
      }
      for (let g = Math.min(gens, 4) + 1; g <= gens; g++) board = step(board);
      if (gens > show) {
        out.push(sep('Generation ' + gens));
        out.push(render(board));
        out.push('Population: ' + pop(board));
      }
      out.push(sep('Summary'));
      out.push('Generations run: ' + gens);
      out.push('Final population: ' + pop(board));
      out.push('Cells alive now: ' + board.map((r, y) => r.map((c, x) => (c ? String.fromCharCode(65 + (y % 26)) + (x + 1) : '')).filter(Boolean)).flat().join(' ') || 'none');
      out.push('The board is fixed-size: cells outside the drawn window count as dead.');
      return out.join('\n');
    }
  });

  /* ================= 7. Derangements ================= */
  add({
    id: 'derangement-subfactorial-calculator',
    name: 'Derangement (Subfactorial) Calculator',
    group: 'Advanced Math Operations',
    desc: 'Count derangements !n, the permutations where no item stays in its own place.',
    fields: [nf('n', 'Number of items n', 5)],
    run(v) {
      const n = Math.floor(num(v.n, 0));
      const out = ['Derangements !n', 'A derangement is a permutation with no fixed point: !n = n! · Σₖ₌₀ⁿ (−1)^k / k!', sep('Input')];
      out.push('n = ' + n);
      if (n < 0 || n > 300) {
        out.push('');
        out.push('Guard: n must be a whole number from 0 to 300.');
        out.push('Use a smaller n so the exact integer stays readable.');
        return out.join('\n');
      }
      const D = [1n, 0n];
      for (let k = 2; k <= Math.max(2, n); k++) D[k] = BigInt(k - 1) * (D[k - 1] + D[k - 2]);
      const dn = n === 0 ? 1n : D[n];
      const fact = bfact(n);
      out.push(sep('Result'));
      out.push('!' + n + ' = ' + dn.toString());
      out.push('Digits in !n: ' + dn.toString().length);
      out.push(sep('Worked steps'));
      out.push('Recurrence: !k = (k − 1)(!(k − 1) + !(k − 2)), with !0 = 1 and !1 = 0');
      const showFrom = Math.max(2, n - 4);
      for (let k = showFrom; k <= n; k++) {
        out.push('  !' + k + ' = ' + (k - 1) + ' × (!' + (k - 1) + ' + !' + (k - 2) + ') = ' + (k - 1) + ' × (' + D[k - 1].toString() + ' + ' + D[k - 2].toString() + ') = ' + D[k].toString());
      }
      out.push(sep('Probability form'));
      const prob = Number(dn) / Number(fact);
      out.push(n + '! = ' + fact.toString());
      out.push('P(no fixed point) = !n / n! = ' + fmt(prob, 10));
      out.push('Limit 1/e = ' + fmt(1 / Math.E, 10) + ', so the chance settles near 36.79% as n grows.');
      out.push('Nearest whole number to n!/e = ' + (n <= 170 ? Math.round(Number(fact) / Math.E).toString() : 'too large for a 64-bit float') + ' (equal to !n)');
      out.push(sep('Small table'));
      for (let k = 0; k <= Math.min(8, n); k++) {
        const val = k === 0 ? 1n : D[k];
        out.push('  !' + k + ' = ' + val.toString());
      }
      return out.join('\n');
    }
  });

  /* ================= 8. Dijkstra ================= */
  add({
    id: 'dijkstra-s-shortest-path-calculator',
    name: "Dijkstra's Shortest Path Calculator",
    group: 'Advanced Math Operations',
    desc: 'Find shortest paths from a start node with edge weights and full distance labels.',
    fields: [af('edges', 'Edges "A-B: weight" one per line', 'A-B:4\nA-C:2\nB-C:1\nB-D:5\nC-D:8\nD-E:2'), tf('start', 'Start node', 'A'), tf('end', 'End node', 'E'), sf('kind', 'Edge type', [['undirected', 'Undirected'], ['directed', 'Directed']], 'undirected')],
    run(v) {
      const edges = parseEdges(v.edges);
      const directed = String(v.kind) === 'directed';
      const out = ["Dijkstra's Shortest Path", sep('Graph')];
      if (!edges.length) {
        out.push('No edges were read. Write lines such as "A-B:4".');
        return out.join('\n');
      }
      edges.forEach((e) => {
        if (e.w < 0) throw new Error('negative weight on ' + e.a + '-' + e.b);
      });
      const adj = buildAdj(edges, directed);
      const nodes = Array.from(adj.keys()).sort();
      out.push((directed ? 'Directed' : 'Undirected') + ' graph with ' + nodes.length + ' nodes and ' + edges.length + ' edges');
      out.push('Nodes: ' + nodes.join(', '));
      const start = String(v.start || '').trim();
      const end = String(v.end || '').trim();
      if (!nodes.includes(start)) {
        out.push('');
        out.push('Guard: start node "' + start + '" is not in the graph.');
        out.push('Choose one of: ' + nodes.join(', '));
        return out.join('\n');
      }
      const dist = {};
      const prev = {};
      const done = new Set();
      nodes.forEach((n) => { dist[n] = Infinity; });
      dist[start] = 0;
      const pq = [{ n: start, d: 0 }];
      const visitedOrder = [];
      while (pq.length) {
        pq.sort((a, b) => a.d - b.d || a.n.localeCompare(b.n));
        const cur = pq.shift();
        if (done.has(cur.n)) continue;
        done.add(cur.n);
        visitedOrder.push(cur.n);
        (adj.get(cur.n) || []).forEach((e) => {
          const nd = dist[cur.n] + e.w;
          if (nd < dist[e.to] - 1e-12) {
            dist[e.to] = nd;
            prev[e.to] = cur.n;
            pq.push({ n: e.to, d: nd });
          }
        });
      }
      out.push(sep('Settlement order'));
      out.push(visitedOrder.join(' → '));
      out.push(sep('Distances from ' + start));
      nodes.forEach((n) => {
        out.push('  ' + pad(n, 6) + padL(Number.isFinite(dist[n]) ? fmt(dist[n], 4) : 'unreachable', 14));
      });
      out.push(sep('Path'));
      if (!nodes.includes(end)) {
        out.push('Guard: end node "' + end + '" is not in the graph.');
        out.push('Distances above are still valid for every reachable node.');
        return out.join('\n');
      }
      if (!Number.isFinite(dist[end])) {
        out.push('No route exists from ' + start + ' to ' + end + '.');
        return out.join('\n');
      }
      const path = [];
      let cur = end;
      let guard = 0;
      while (cur && guard++ < 100) {
        path.unshift(cur);
        if (cur === start) break;
        cur = prev[cur];
      }
      out.push('Shortest route: ' + path.join(' → '));
      out.push('Total cost: ' + fmt(dist[end], 6));
      out.push('Hops: ' + (path.length - 1));
      out.push('Average cost per hop: ' + fmt(dist[end] / (path.length - 1), 4));
      out.push('Edges on the route:');
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1];
        const b = path[i];
        const edge = (adj.get(a) || []).find((e) => e.to === b);
        out.push('  ' + a + ' → ' + b + ' : ' + fmt(edge ? edge.w : 0, 4));
      }
      const reached = nodes.filter((n) => Number.isFinite(dist[n]));
      out.push(sep('Reachability'));
      out.push('Reachable: ' + reached.length + ' of ' + nodes.length + ' nodes');
      if (reached.length < nodes.length) {
        out.push('Unreachable: ' + nodes.filter((n) => !Number.isFinite(dist[n])).join(', '));
      }
      return out.join('\n');
    }
  });

  /* ================= 9. Entropy ================= */
  add({
    id: 'entropy-calculator',
    name: 'Entropy Calculator',
    group: 'Advanced Math Operations',
    desc: 'Shannon entropy in bits and nats from probabilities or raw counts, with perplexity.',
    fields: [tf('probs', 'Probabilities or counts (comma separated)', '0.5, 0.25, 0.25')],
    run(v) {
      const vals = numList(v.probs).filter((x) => x >= 0);
      const out = ['Shannon Entropy', 'H = −Σ pᵢ log₂ pᵢ (bits),  H = −Σ pᵢ ln pᵢ (nats)', sep('Input')];
      if (!vals.length) {
        out.push('No usable numbers found. Enter probabilities such as 0.5, 0.25, 0.25 or counts such as 8, 4, 4.');
        return out.join('\n');
      }
      const total = sum(vals);
      if (total <= 0) {
        out.push('All values are zero, so there is no distribution to measure.');
        return out.join('\n');
      }
      const asProb = Math.abs(total - 1) < 1e-9;
      const probs = vals.map((x) => x / total);
      out.push('Values: ' + vals.map((x) => plain(x, 6)).join(', '));
      out.push('Sum = ' + plain(total, 8) + ' → treated as ' + (asProb ? 'probabilities (already normalised)' : 'counts, normalised by the total'));
      const out2 = [];
      out2.push(sep('Normalised distribution'));
      probs.forEach((p, i) => {
        const term = p > 0 ? -p * Math.log2(p) : 0;
        out2.push('  p' + (i + 1) + ' = ' + plain(p, 8) + '   −p log₂ p = ' + fmt(term, 8));
      });
      const H = -sum(probs.map((p) => (p > 0 ? p * Math.log2(p) : 0)));
      const Hn = H * Math.LN2;
      const n = probs.length;
      const maxH = Math.log2(n);
      out2.push(sep('Results'));
      out2.push('Entropy H = ' + fmt(H, 10) + ' bits');
      out2.push('Entropy H = ' + fmt(Hn, 10) + ' nats  (= H bits × ln 2)');
      out2.push('Perplexity 2^H = ' + fmt(Math.pow(2, H), 6));
      out2.push('Maximum entropy for ' + n + ' outcomes = log₂ ' + n + ' = ' + fmt(maxH, 8) + ' bits');
      out2.push('Efficiency H / Hmax = ' + pct(safeDiv(H, maxH, 0), 4));
      out2.push('Redundancy 1 − H/Hmax = ' + pct(1 - safeDiv(H, maxH, 0), 4));
      out2.push(sep('Structure notes'));
      const zero = probs.filter((p) => p === 0).length;
      out2.push('Outcomes: ' + n + ', zero-probability outcomes: ' + zero + ' (they add nothing to H)');
      const uniform = probs.every((p) => Math.abs(p - 1 / n) < 1e-9);
      out2.push('Distribution is ' + (uniform ? 'uniform, so entropy is at its maximum.' : 'not uniform, so entropy is below the maximum.'));
      out2.push('A fair ' + n + '-sided choice carries ' + fmt(maxH, 6) + ' bits; this one carries ' + fmt(H, 6) + ' bits.');
      return out.concat(out2).join('\n');
    }
  });

  /* ================= 10. Error function ================= */
  add({
    id: 'error-function-calculator',
    name: 'Error Function Calculator',
    group: 'Advanced Math Operations',
    desc: 'Evaluate erf(x) with series terms, symmetry checks and nearby reference values.',
    fields: [nf('x', 'Value x', 1)],
    run(v) {
      const x = num(v.x, 0);
      const out = ['Error Function erf(x)', 'erf(x) = 2/√π · ∫₀ˣ e^(−t²) dt', sep('Input')];
      out.push('x = ' + plain(x, 8));
      if (Math.abs(x) > 6) {
        out.push('');
        out.push('For |x| > 6 the error function is fully saturated in double precision.');
        out.push('erf(x) ≈ ' + (x > 0 ? '1' : '−1') + ' to within 1e-17.');
        out.push('Use |x| ≤ 6 to see intermediate values.');
        return out.join('\n');
      }
      const e = erf(x);
      out.push(sep('Result'));
      out.push('erf(' + plain(x, 4) + ') = ' + fmt(e, 10));
      out.push('erfc(x) = 1 − erf(x) = ' + fmt(1 - e, 10));
      out.push('Symmetry: erf(−x) = −erf(x), so erf(' + plain(-x, 4) + ') = ' + fmt(erf(-x), 10));
      out.push('As x → ∞, erf(x) → 1: gap to 1 is ' + fmt(1 - e, 12));
      out.push(sep('Series evaluation'));
      const c = 2 / Math.sqrt(Math.PI);
      let acc = 0;
      let term = x;
      const rows = [];
      for (let k = 0; k < 24; k++) {
        const tk = (k % 2 === 0 ? 1 : -1) * Math.pow(x, 2 * k + 1) / (bfactSmall(k) * (2 * k + 1));
        acc += tk;
        if (k < 4) rows.push('  k=' + k + ': term ' + fmt(c * tk, 8) + ', running total ' + fmt(c * acc, 8));
      }
      out.push('erf(x) = (2/√π) Σ (−1)^k x^(2k+1)/(k!(2k+1))');
      rows.forEach((r) => out.push(r));
      out.push('Series value after 24 terms: ' + fmt(c * acc, 10));
      out.push('Difference from direct value: ' + fmt(c * acc - e, 10) + (Math.abs(x) > 3 ? ' (the series is slow here; erfc is used instead)' : ''));
      out.push(sep('Related quantities'));
      out.push('Gaussian CDF Φ(x) = (1 + erf(x/√2))/2 = ' + fmt(0.5 * (1 + erf(x / Math.SQRT2)), 10));
      out.push('Two-sided P(|Z| ≤ x) = ' + fmt(erf(x / Math.SQRT2), 10));
      out.push('Derivative d/dx erf(x) = 2/√π · e^(−x²) = ' + fmt(c * Math.exp(-x * x), 8));
      out.push(sep('Reference values'));
      [0, 0.5, 1, 1.5, 2, 3].forEach((t) => out.push('  erf(' + t + ') = ' + fmt(erf(t), 8)));
      return out.join('\n');
    }
  });

  /* ================= 11. Euler totient ================= */
  add({
    id: 'euler-s-totient-function-calculator',
    name: "Euler's Totient Function Calculator",
    group: 'Advanced Math Operations',
    desc: 'Compute φ(n) from the prime factorisation, with reduced residues and divisor checks.',
    fields: [nf('n', 'Whole number n', 36)],
    run(v) {
      const n = Math.floor(num(v.n, 1));
      const out = ["Euler's Totient φ(n)", 'φ(n) counts the whole numbers from 1 to n that share no factor with n.', sep('Input')];
      out.push('n = ' + n);
      if (n < 1 || n > 1e9) {
        out.push('');
        out.push('Guard: enter a whole number from 1 to 1,000,000,000.');
        return out.join('\n');
      }
      const f = factorize(n);
      const phi = totient(n);
      out.push(sep('Prime factorisation'));
      out.push(n + ' = ' + (n === 1 ? '1 (no prime factors)' : factStr(f)));
      out.push(sep('Result'));
      out.push('φ(' + n + ') = ' + phi);
      out.push('Ratio φ(n)/n = ' + fmt(phi / n, 8) + '  (' + pct(phi / n) + ' of the numbers are coprime)');
      out.push(sep('Worked steps'));
      if (n === 1) {
        out.push('φ(1) = 1 by definition: the only residue is 1 itself.');
      } else {
        out.push('φ(n) = n · Π (1 − 1/p) over the distinct primes p dividing n');
        let running = n;
        f.forEach(([p]) => {
          const next = (running / p) * (p - 1);
          out.push('  p = ' + p + ': ' + plain(running, 6) + ' × (1 − 1/' + p + ') = ' + plain(next, 6));
          running = next;
        });
        out.push('  φ(' + n + ') = ' + plain(running, 6));
      }
      out.push(sep('Structure'));
      const ds = divisors(n);
      out.push('Divisors of ' + n + ': ' + ds.join(', ') + ' (' + ds.length + ' of them)');
      out.push('Check Σ φ(d) over divisors d | n = ' + sum(ds.map((d) => totient(d))) + ' (must equal n = ' + n + ')');
      if (n <= 60) {
        const units = [];
        for (let k = 1; k <= n; k++) if (gcd(k, n) === 1) units.push(k);
        out.push('Residues coprime to ' + n + ': ' + units.join(', '));
        out.push('Count: ' + units.length);
      } else {
        out.push('Residues listed only for n ≤ 60.');
      }
      out.push(sep('Element orders in Z' + n));
      ds.slice(0, 10).forEach((d) => out.push('  order ' + d + ': φ(' + d + ') = ' + totient(d) + ' elements'));
      if (ds.length > 10) out.push('  … plus ' + (ds.length - 10) + ' larger divisors');
      out.push('A cyclic group of order ' + n + ' has φ(' + n + ') = ' + phi + ' generators.');
      return out.join('\n');
    }
  });

  /* ================= 12. Extended Euclidean algorithm ================= */
  add({
    id: 'extended-euclidean-algorithm-calculator',
    name: 'Extended Euclidean Algorithm Calculator',
    group: 'Advanced Math Operations',
    desc: 'Return gcd(a, b) together with Bézout coefficients and the remainder table.',
    fields: [nf('a', 'First integer a', 240), nf('b', 'Second integer b', 46)],
    run(v) {
      const A = Math.trunc(num(v.a, 0));
      const B = Math.trunc(num(v.b, 0));
      const out = ['Extended Euclidean Algorithm', 'Finds g = gcd(a, b) and x, y with a·x + b·y = g.', sep('Input')];
      out.push('a = ' + A + ',  b = ' + B);
      if (!A && !B) {
        out.push('');
        out.push('Guard: both inputs are zero, so the gcd is 0 and the coefficients are not unique.');
        out.push('Give at least one non-zero integer.');
        return out.join('\n');
      }
      const rows = [];
      let oldR = A;
      let r = B;
      let oldS = 1;
      let s = 0;
      let oldT = 0;
      let t = 1;
      rows.push({ q: '-', r: oldR, s: oldS, t: oldT });
      while (r !== 0) {
        const q = Math.trunc(oldR / r);
        const nr = oldR - q * r;
        oldR = r;
        r = nr;
        const ns = oldS - q * s;
        oldS = s;
        s = ns;
        const nt = oldT - q * t;
        oldT = t;
        t = nt;
        rows.push({ q, r: oldR, s: oldS, t: oldT });
      }
      const g = Math.abs(oldR);
      out.push(sep('Remainder table'));
      out.push(pad('step', 6) + padL('quotient', 10) + padL('remainder', 12) + padL('x', 10) + padL('y', 10));
      rows.forEach((row, i) => {
        out.push(pad(i, 6) + padL(row.q, 10) + padL(row.r, 12) + padL(row.s, 10) + padL(row.t, 10));
      });
      out.push(sep('Result'));
      out.push('gcd(' + A + ', ' + B + ') = ' + g);
      out.push('Bézout coefficients: x = ' + oldS + ', y = ' + oldT);
      out.push(A + '·(' + oldS + ') + ' + B + '·(' + oldT + ') = ' + (A * oldS + B * oldT) + ' = ' + g);
      out.push('Sign-adjusted gcd: ' + (oldR < 0 ? 'the final non-zero remainder was negative, absolute value used' : 'already positive'));
      out.push(sep('Consequences'));
      out.push('a/g = ' + plain(safeDiv(A, g, 0), 8) + ',  b/g = ' + plain(safeDiv(B, g, 0), 8) + ' are coprime.');
      out.push('lcm(a, b) = |a·b| / g = ' + plain(Math.abs(safeDiv(A * B, g, 0)), 8));
      out.push('Reduced fraction a/b = ' + plain(safeDiv(A, g, 0), 8) + '/' + plain(safeDiv(B, g, 0), 8));
      if (g === 1) out.push('a and b are coprime, so a has an inverse modulo b when |b| > 1.');
      else out.push('Not coprime: ' + A + ' has no inverse modulo ' + B + ' because the gcd is ' + g + '.');
      out.push('Every other solution of a·x + b·y = g is x = ' + oldS + ' + ' + plain(safeDiv(B, g, 1), 6) + 'k, y = ' + oldT + ' − ' + plain(safeDiv(A, g, 1), 6) + 'k.');
      return out.join('\n');
    }
  });

  /* ================= 13. Factorial ================= */
  add({
    id: 'factorial-calculator',
    name: 'Factorial Calculator',
    group: 'Advanced Math Operations',
    desc: 'Exact n! as an integer with digit count, trailing zeros and a Stirling estimate.',
    fields: [nf('n', 'Whole number n', 10)],
    run(v) {
      const n = Math.floor(num(v.n, 0));
      const out = ['Factorial n!', 'n! = 1 × 2 × … × n, with 0! = 1', sep('Input')];
      out.push('n = ' + n);
      if (n < 0 || n > 5000) {
        out.push('');
        out.push('Guard: enter a whole number from 0 to 5000.');
        out.push('Beyond 5000 the exact integer becomes too long to be useful here.');
        return out.join('\n');
      }
      const f = bfact(n);
      const str = f.toString();
      out.push(sep('Result'));
      out.push(n + '! = ' + (str.length > 140 ? str.slice(0, 70) + ' … ' + str.slice(-70) : str));
      out.push('Exact digits: ' + str.length);
      out.push('Approximate magnitude: ' + (str.length <= 15 ? plain(Number(f), 0) : str.slice(0, 3) + '.' + str.slice(3, 9) + ' × 10^' + (str.length - 1)));
      out.push(sep('Worked steps'));
      if (n <= 12) {
        let acc = 1n;
        const parts = ['1'];
        for (let k = 1; k <= n; k++) { acc *= BigInt(k); parts.push(k + '! = ' + acc.toString()); }
        for (let k = 1; k <= n; k++) out.push('  ' + parts[k]);
        out.push('  Multiply the chain: 1 × 2 × … × ' + n + ' = ' + acc.toString());
      } else {
        out.push('Product chain: 1 × 2 × … × ' + n);
        out.push('First factors: 1 × 2 × 3 × 4 × 5 = 120');
        out.push('Last factors: ' + (n - 4) + ' × ' + (n - 3) + ' × ' + (n - 2) + ' × ' + (n - 1) + ' × ' + n);
      }
      out.push(sep('Trailing zeros'));
      let z = 0;
      for (let p = 5; p <= n; p *= 5) z += Math.floor(n / p);
      out.push('Trailing zeros of ' + n + '! = ' + z + ' (each pair of factors 2 and 5 adds one)');
      out.push(sep('Prime factorisation'));
      if (n >= 2 && n <= 20) {
        out.push(n + '! = ' + factStr(factorize(Number(f))));
      } else {
        out.push('Prime factorisation is listed only for 2 ≤ n ≤ 20; the exact integer above is already complete.');
      }
      out.push(sep('Approximations'));
      const stirling = Math.exp(n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) * (1 + 1 / (12 * n));
      out.push('Stirling n! ≈ √(2πn)·(n/e)ⁿ');
      out.push('Stirling estimate' + (n > 0 ? '' : ' (not valid at n = 0)') + ': ' + (n > 0 ? plain(stirling, 6) : 'use 0! = 1'));
      if (n > 0) out.push('Relative error of the estimate: ' + fmt(Math.abs(stirling - Number(f)) / Number(f), 8));
      out.push('log₁₀(n!) = ' + fmt(str.length + Math.log10(Number('0.' + str.slice(0, 15))), 8));
      return out.join('\n');
    }
  });

  /* ================= 14. Gamma function ================= */
  add({
    id: 'gamma-function-calculator',
    name: 'Gamma Function Calculator',
    group: 'Advanced Math Operations',
    desc: 'Evaluate Γ(x) and ln Γ(x) with the recurrence, reflection and half-integer checks.',
    fields: [nf('x', 'Value x', 5.5)],
    run(v) {
      const x = num(v.x, 1);
      const out = ['Gamma Function Γ(x)', 'Γ(x) = ∫₀^∞ t^(x−1)e^(−t) dt, with Γ(n+1) = n! for whole n', sep('Input')];
      out.push('x = ' + plain(x, 8));
      if (x <= 0 && Number.isInteger(x)) {
        out.push('');
        out.push('Guard: Γ has simple poles at 0, −1, −2, … so the value is not defined here.');
        out.push('Pick a non-integer, for example x = 5.5 or x = −0.5.');
        return out.join('\n');
      }
      if (x > 171.7) {
        out.push('');
        out.push('Guard: Γ(x) overflows double precision above about 171.7.');
        out.push('Use ln Γ(x) instead: ln Γ(' + plain(x, 4) + ') = ' + fmt(lnGamma(x), 8));
        return out.join('\n');
      }
      const g = gammaFn(x);
      const lg = lnGamma(x);
      out.push(sep('Results'));
      out.push('Γ(' + plain(x, 6) + ') = ' + fmt(g, 10));
      out.push('ln Γ(' + plain(x, 6) + ') = ' + fmt(lg, 10));
      out.push('1/Γ(' + plain(x, 6) + ') = ' + fmt(safeDiv(1, g, 0), 10));
      out.push(sep('Recurrence check'));
      out.push('Γ(x + 1) = x · Γ(x)');
      out.push('Γ(' + plain(x + 1, 6) + ') = ' + fmt(gammaFn(x + 1), 10));
      out.push('x · Γ(x) = ' + plain(x, 6) + ' × ' + fmt(g, 8) + ' = ' + fmt(x * g, 10));
      out.push('Difference: ' + fmt(gammaFn(x + 1) - x * g, 10));
      out.push(sep('Reflection formula'));
      out.push('Γ(x)Γ(1 − x) = π / sin(πx)');
      out.push('Γ(1 − x) = ' + fmt(gammaFn(1 - x), 10));
      out.push('Γ(x)Γ(1 − x) = ' + fmt(g * gammaFn(1 - x), 10));
      out.push('π / sin(πx) = ' + fmt(Math.PI / Math.sin(Math.PI * x), 10));
      out.push(sep('Special values'));
      if (Math.abs(x - Math.round(x)) < 1e-12 && x > 0) {
        out.push('x is a whole number, so Γ(' + plain(x, 0) + ') = (' + plain(x - 1, 0) + ')! = ' + bfact(Math.round(x) - 1).toString());
      } else if (Math.abs(x * 2 - Math.round(x * 2)) < 1e-12) {
        const k = Math.round(x - 0.5);
        out.push('x is a half-integer: Γ(1/2) = √π = ' + fmt(Math.sqrt(Math.PI), 10) + ', and each step of +1 multiplies by the previous argument.');
        out.push('Γ(' + plain(x, 4) + ') = ' + fmt(g, 10) + ' (matches √π times the rising product)');
      } else {
        out.push('Generic real argument, evaluated with the Lanczos approximation to about 15 digits.');
      }
      out.push('Γ(1/2) = √π = ' + fmt(Math.sqrt(Math.PI), 10));
      out.push('Γ(1) = 1, Γ(2) = 1, Γ(3) = 2, Γ(4) = 6, Γ(5) = 24');
      out.push(sep('Logarithmic derivative'));
      const h = 1e-6;
      const digamma = (lnGamma(x + h) - lnGamma(x - h)) / (2 * h);
      out.push('ψ(x) = d/dx ln Γ(x) ≈ ' + fmt(digamma, 8) + ' (numeric central difference)');
      out.push('For whole n, ψ(n) = −γ + Σₖ₌₁ⁿ⁻¹ 1/k.');
      return out.join('\n');
    }
  });

  /* ================= 15. Golden ratio ================= */
  add({
    id: 'golden-ratio-calculator',
    name: 'Golden Ratio Calculator',
    group: 'Advanced Math Operations',
    desc: 'Powers of φ compared with Fibonacci numbers, convergents and the continued fraction.',
    fields: [nf('n', 'Power / Fibonacci index n', 10)],
    run(v) {
      const n = Math.floor(num(v.n, 1));
      const phi = (1 + Math.sqrt(5)) / 2;
      const psi = (1 - Math.sqrt(5)) / 2;
      const out = ['Golden Ratio φ', 'φ = (1 + √5)/2 = 1.6180339887…, the positive root of x² = x + 1', sep('Input')];
      out.push('n = ' + n);
      if (n < 0 || n > 70) {
        out.push('');
        out.push('Guard: keep n between 0 and 70 so the powers stay inside double precision.');
        return out.join('\n');
      }
      const fib = (k) => {
        let a = 0;
        let b = 1;
        for (let i = 0; i < k; i++) { const t = a + b; a = b; b = t; }
        return a;
      };
      const Fn = fib(n);
      const Fn1 = fib(n + 1);
      const Fn_1 = fib(n - 1);
      out.push(sep('Powers of φ'));
      out.push('φ = ' + fmt(phi, 12));
      out.push('φ² = ' + fmt(phi * phi, 12) + ' = φ + 1 (identity check: ' + fmt(phi * phi - phi - 1, 12) + ')');
      out.push('φ^' + n + ' = ' + fmt(Math.pow(phi, n), 10));
      out.push('φ^−' + n + ' = ' + fmt(Math.pow(phi, -n), 10));
      out.push('ψ = (1 − √5)/2 = ' + fmt(psi, 10) + ', and ψ^' + n + ' = ' + fmt(Math.pow(psi, n), 10));
      out.push(sep('Fibonacci link'));
      out.push('Binet: Fₙ = (φⁿ − ψⁿ)/√5');
      out.push('φ^' + n + ' = F' + n + '·φ + F' + (n - 1) + ' = ' + Fn + ' × ' + fmt(phi, 6) + ' + ' + Fn_1 + ' = ' + fmt(Fn * phi + Fn_1, 8));
      out.push('Binet value: ' + fmt((Math.pow(phi, n) - Math.pow(psi, n)) / Math.sqrt(5), 8));
      out.push('F' + n + ' = ' + Fn + ', F' + (n + 1) + ' = ' + Fn1);
      out.push('Ratio F' + (n + 1) + '/F' + n + ' = ' + fmt(safeDiv(Fn1, Fn, 0), 10) + ' (approaches φ)');
      out.push('Error from φ: ' + fmt(Math.abs(safeDiv(Fn1, Fn, 0) - phi), 12));
      out.push(sep('Continued fraction'));
      out.push('φ = 1 + 1/(1 + 1/(1 + …)) = [1; 1, 1, 1, …]');
      const conv = [];
      let p0 = 1;
      let p1 = 1;
      let q0 = 0;
      let q1 = 1;
      for (let k = 0; k < Math.min(8, Math.max(4, n)); k++) {
        const p2 = p0 + p1;
        const q2 = q0 + q1;
        p0 = p1;
        p1 = p2;
        q0 = q1;
        q1 = q2;
        conv.push(p2 + '/' + q2 + ' = ' + plain(p2 / q2, 10));
      }
      conv.forEach((c, i) => out.push('  convergent ' + (i + 1) + ': ' + c));
      out.push(sep('Geometry'));
      out.push('A rectangle with sides in ratio φ is self-similar: cutting off a square leaves a smaller φ-rectangle.');
      if (n <= 30) {
        out.push('Golden rectangle with short side 1: long side = ' + fmt(phi, 8));
        out.push('Nested squares needed after ' + n + ' cuts: short side becomes ' + fmt(Math.pow(phi, -n), 10));
      }
      out.push('φ also satisfies 1/φ = φ − 1 = ' + fmt(1 / phi, 12) + ', so ' + fmt(phi, 8) + ' × ' + fmt(1 / phi, 8) + ' = ' + fmt(phi / phi, 8));
      return out.join('\n');
    }
  });

  /* ================= 16. Degree sequence validator ================= */
  add({
    id: 'graph-degree-sequence-validator',
    name: 'Graph Degree Sequence Validator',
    group: 'Advanced Math Operations',
    desc: 'Test whether a degree sequence is graphical using Erdős–Gallai and Havel–Hakimi, and build one graph.',
    fields: [tf('degrees', 'Degrees (comma separated)', '3, 3, 2, 2, 2')],
    run(v) {
      const raw = numList(v.degrees);
      const out = ['Graph Degree Sequence Validator', sep('Input')];
      if (!raw.length) {
        out.push('No degrees found. Enter a list such as 3, 3, 2, 2, 2.');
        return out.join('\n');
      }
      const ds = raw.map((x) => Math.trunc(x));
      const n = ds.length;
      out.push('Sequence: ' + ds.join(', '));
      out.push('Vertices n = ' + n + ', degree sum = ' + sum(ds) + ', max degree = ' + Math.max(...ds));
      const neg = ds.filter((d) => d < 0);
      const tooBig = ds.filter((d) => d > n - 1);
      if (neg.length || tooBig.length) {
        out.push(sep('Verdict'));
        if (neg.length) out.push('Not graphical: negative degrees are impossible (' + neg.join(', ') + ').');
        if (tooBig.length) out.push('Not graphical: a simple graph on ' + n + ' vertices allows degrees at most ' + (n - 1) + '.');
        return out.join('\n');
      }
      const even = sum(ds) % 2 === 0;
      out.push(sep('Quick test: handshake lemma'));
      out.push('The sum of degrees must be even because each edge contributes 2.');
      out.push('Sum = ' + sum(ds) + ' → ' + (even ? 'even, so the parity test passes.' : 'odd, so no such graph exists.'));
      const sorted = ds.slice().sort((a, b) => b - a);
      out.push(sep('Erdős–Gallai test'));
      out.push('For every k: Σ₁..ₖ dᵢ ≤ k(k−1) + Σₖ₊₁..ₙ min(dᵢ, k)');
      let ok = even;
      for (let k = 1; k <= n; k++) {
        const lhs = sum(sorted.slice(0, k));
        const rhs = k * (k - 1) + sum(sorted.slice(k).map((d) => Math.min(d, k)));
        const pass = lhs <= rhs;
        out.push('  k=' + k + ': left ' + lhs + ' ≤ right ' + rhs + (pass ? ' ok' : ' FAILS'));
        if (!pass) ok = false;
      }
      out.push(sep('Havel–Hakimi construction'));
      const verts = sorted.map((d, i) => ({ name: 'v' + (i + 1), deg: d }));
      const built = [];
      let okBuild = true;
      let guard = 0;
      while (guard++ < 300) {
        verts.sort((a, b) => b.deg - a.deg);
        if (!verts.length || verts[0].deg === 0) break;
        const top = verts.shift();
        const d = top.deg;
        if (d > verts.length) { okBuild = false; break; }
        for (let i = 0; i < d; i++) {
          if (verts[i].deg <= 0) { okBuild = false; break; }
          built.push(top.name + '–' + verts[i].name);
          verts[i].deg -= 1;
        }
      }
      const leftoverDeg = verts.reduce((s2, x) => s2 + x.deg, 0);
      const graphical = ok && okBuild && leftoverDeg === 0;
      out.push('  Vertices are labelled v1…v' + n + ' in decreasing degree order.');
      out.push('  Pair the highest degree vertex with the next highest, subtract 1, repeat.');
      out.push('  Edges produced: ' + built.length + ', left-over degree: ' + leftoverDeg);
      if (!okBuild) out.push('  The reduction failed: some vertex needed more partners than remained.');
      out.push(sep('Verdict'));
      out.push(graphical ? 'Graphical: a simple graph with this degree sequence exists.' : 'Not graphical: the sequence cannot come from a simple graph.');
      if (graphical && built.length) {
        out.push(sep('One graph with these degrees'));
        out.push('Edges (' + built.length + '): ' + built.join(', '));
        const tally = {};
        verts.concat([]).forEach(() => {});
        built.forEach((e) => e.split('–').forEach((v) => { tally[v] = (tally[v] || 0) + 1; }));
        out.push('Degree check: ' + sorted.map((d, i) => 'v' + (i + 1) + ' = ' + (tally['v' + (i + 1)] || 0) + '/' + d).join(', '));
        out.push('Every vertex reaches the requested degree: ' + (sorted.every((d, i) => (tally['v' + (i + 1)] || 0) === d) ? 'yes' : 'no'));
        out.push('Edge total: ' + built.length + ', degree sum: ' + (2 * built.length));
      }
      out.push(sep('Notes'));
      out.push('Erdős–Gallai is a complete test, so a pass on every k plus an even sum is enough.');
      out.push('Connected graphs need at least n − 1 edges, i.e. a degree sum of at least ' + 2 * Math.max(0, n - 1) + '.');
      out.push('A tree on ' + n + ' vertices has degree sum exactly ' + 2 * Math.max(0, n - 1) + '.');
      return out.join('\n');
    }
  });

  /* ================= 17. Group theory order ================= */
  add({
    id: 'group-theory-order-calculator',
    name: 'Group Theory Order Calculator',
    group: 'Advanced Math Operations',
    desc: 'Break down a group order into element orders, generators and abelian group types.',
    fields: [nf('n', 'Group order n', 12)],
    run(v) {
      const n = Math.floor(num(v.n, 1));
      const out = ['Group Theory: Order ' + n, 'For a finite group G with |G| = n, the order of an element divides n (Lagrange).', sep('Input')];
      out.push('n = ' + n + (isPrime(n) ? ' (prime)' : isPrime(n) ? '' : ' (composite)'));
      if (n < 1 || n > 100000) {
        out.push('');
        out.push('Guard: enter an order from 1 to 100000.');
        return out.join('\n');
      }
      const f = factorize(n);
      const ds = divisors(n);
      out.push(sep('Factorisation'));
      out.push(n + ' = ' + (n === 1 ? '1' : factStr(f)));
      out.push('Divisors (possible element orders): ' + ds.join(', '));
      out.push(sep('Element orders in the cyclic group Z' + n));
      out.push('In Z' + n + ', the element k has order n / gcd(n, k).');
      out.push('Number of elements of order exactly d is φ(d):');
      let total = 0;
      ds.forEach((d) => {
        const c = totient(d);
        total += c;
        if (ds.length <= 16) out.push('  order ' + d + ': ' + c + ' element' + (c === 1 ? '' : 's'));
      });
      out.push('  total: ' + total + ' (must equal n = ' + n + ')');
      out.push('Generators of Z' + n + ' (order n): φ(' + n + ') = ' + totient(n));
      out.push(sep('Group facts'));
      if (n === 1) {
        out.push('Order 1 is the trivial group {e}.');
      } else if (isPrime(n)) {
        out.push('|G| = ' + n + ' is prime, so every non-identity element has order ' + n + '.');
        out.push('G is cyclic, hence abelian and simple; it is isomorphic to Z' + n + '.');
      } else {
        out.push('G has proper non-trivial subgroups of orders ' + ds.filter((d) => d > 1 && d < n).join(', ') + '.');
        out.push('Cauchy: there is an element of order p for each prime p | ' + n + ' (' + f.map(([p]) => p).join(', ') + ').');
        out.push('A group of order ' + n + ' is not necessarily abelian unless n is squarefree with extra conditions.');
      }
      const abelianCount = f.reduce((acc, [, e]) => acc * partitionsOf(e), 1);
      out.push(sep('Abelian groups of order ' + n));
      out.push('Number of abelian groups = Π p(eᵢ) over exponents in the factorisation = ' + abelianCount);
      f.forEach(([p, e]) => out.push('  prime ' + p + ' with exponent ' + e + ' contributes p(' + e + ') = ' + partitionsOf(e) + ' partition(s)'));
      out.push('Cyclic case: Z' + n + ' is abelian with exponent ' + n + '.');
      out.push(sep('Sylow summary'));
      f.forEach(([p, e]) => {
        out.push('  Sylow ' + p + '-subgroup order: ' + Math.pow(p, e) + ', index ' + n / Math.pow(p, e));
        out.push('    n_' + p + ' ≡ 1 (mod ' + p + ') and n_' + p + ' divides ' + n / Math.pow(p, e));
      });
      out.push('Sylow counts listed above are the arithmetic constraints; the actual count depends on the group.');
      return out.join('\n');
    }
  });

  /* ================= 18. Half-life ================= */
  add({
    id: 'half-life-calculator',
    name: 'Half Life Calculator',
    group: 'Advanced Math Operations',
    desc: 'Exponential decay: remaining amount, decay constant and time to reach a target.',
    fields: [nf('amount', 'Starting amount', 100), nf('half', 'Half-life', 5730), nf('time', 'Elapsed time', 1000), nf('target', 'Target amount', 25)],
    run(v) {
      const A0 = num(v.amount, 0);
      const th = num(v.half, 0);
      const t = num(v.time, 0);
      const target = num(v.target, 0);
      const out = ['Half-Life Decay', 'A(t) = A₀ · (1/2)^(t / t½) = A₀ · e^(−λt)', sep('Inputs')];
      out.push('Starting amount A₀ = ' + plain(A0, 6));
      out.push('Half-life t½ = ' + plain(th, 6));
      out.push('Elapsed time t = ' + plain(t, 6));
      out.push('Target amount = ' + plain(target, 6));
      if (A0 <= 0 || th <= 0 || t < 0) {
        out.push('');
        out.push('Guard: the starting amount and half-life must be positive and time cannot be negative.');
        return out.join('\n');
      }
      const lambda = Math.LN2 / th;
      const halves = t / th;
      const remaining = A0 * Math.pow(0.5, halves);
      const decayed = A0 - remaining;
      out.push(sep('Decay constant'));
      out.push('λ = ln 2 / t½ = ' + fmt(Math.LN2, 8) + ' / ' + plain(th, 6) + ' = ' + fmt(lambda, 10) + ' per unit time');
      out.push('Mean lifetime 1/λ = ' + fmt(1 / lambda, 6) + ' time units');
      out.push(sep('Remaining amount'));
      out.push('Half-lives elapsed = t / t½ = ' + plain(t, 6) + ' / ' + plain(th, 6) + ' = ' + fmt(halves, 6));
      out.push('A(t) = ' + plain(A0, 6) + ' × 0.5^' + fmt(halves, 6) + ' = ' + fmt(remaining, 8));
      out.push('Decayed: ' + fmt(decayed, 8) + ' (' + pct(decayed / A0, 4) + ')');
      out.push('Remaining fraction: ' + pct(remaining / A0, 6));
      out.push(sep('Milestones'));
      for (let k = 1; k <= 5; k++) {
        out.push('  after ' + k + ' half-life' + (k > 1 ? 's' : '') + ' (' + plain(k * th, 4) + ' time units): ' + fmt(A0 * Math.pow(0.5, k), 6));
      }
      out.push(sep('Time to reach the target'));
      if (target <= 0 || target >= A0) {
        out.push('Target must be between 0 and the starting amount to have a finite time.');
      } else {
        const tt = th * (Math.log(A0 / target) / Math.LN2);
        out.push('t = t½ · ln(A₀ / target) / ln 2 = ' + plain(th, 6) + ' × ln(' + plain(A0 / target, 6) + ')/ln 2');
        out.push('t = ' + fmt(tt, 6) + ' time units (' + fmt(tt / th, 6) + ' half-lives)');
      }
      out.push(sep('Sanity checks'));
      out.push('At t = 0 the formula returns A₀ = ' + fmt(A0 * Math.pow(0.5, 0), 6));
      out.push('At t = t½ it returns A₀/2 = ' + fmt(A0 * 0.5, 6));
      out.push('As t grows the amount approaches 0 without ever reaching it.');
      return out.join('\n');
    }
  });

  /* ================= 19. Hamiltonian path checker ================= */
  add({
    id: 'hamiltonian-path-checker',
    name: 'Hamiltonian Path Checker',
    group: 'Advanced Math Operations',
    desc: 'Search a small graph for a Hamiltonian path or cycle and show the vertex order found.',
    fields: [af('edges', 'Edges, one per line', 'A-B\nB-C\nC-D\nD-A\nA-C'), tf('start', 'Preferred start vertex', 'A')],
    run(v) {
      const edges = parseEdges(v.edges);
      const out = ['Hamiltonian Path Checker', sep('Graph')];
      if (!edges.length) {
        out.push('No edges found. Write one edge per line, for example A-B.');
        return out.join('\n');
      }
      const adj = buildAdj(edges, false);
      const nodes = Array.from(adj.keys()).sort();
      const n = nodes.length;
      out.push('Vertices (' + n + '): ' + nodes.join(', '));
      out.push('Edges: ' + edges.length);
      const deg = {};
      nodes.forEach((x) => { deg[x] = (adj.get(x) || []).length; });
      out.push('Degrees: ' + nodes.map((x) => x + '=' + deg[x]).join(', '));
      if (n > 12) {
        out.push('');
        out.push('Guard: exhaustive search is limited to 12 vertices; this graph has ' + n + '.');
        out.push('Necessary condition: a Hamiltonian path needs at most two vertices of degree 1.');
        const leaves = nodes.filter((x) => deg[x] === 1);
        out.push('Vertices of degree 1 here: ' + (leaves.length ? leaves.join(', ') : 'none') + ' → condition ' + (leaves.length <= 2 ? 'passes' : 'fails'));
        return out.join('\n');
      }
      const start = String(v.start || '').trim();
      const starts = start && nodes.includes(start) ? [start] : nodes;
      let path = null;
      let pathCount = 0;
      let firstPath = null;
      const visited = {};
      const walk = (cur, acc) => {
        if (pathCount > 2000) return;
        if (acc.length === n) {
          pathCount++;
          if (!firstPath) firstPath = acc.slice();
          return;
        }
        (adj.get(cur) || []).map((e) => e.to).sort().forEach((nx) => {
          if (visited[nx]) return;
          visited[nx] = true;
          acc.push(nx);
          walk(nx, acc);
          acc.pop();
          visited[nx] = false;
        });
      };
      starts.forEach((s) => {
        visited[s] = true;
        walk(s, [s]);
        visited[s] = false;
      });
      path = firstPath;
      out.push(sep('Hamiltonian path'));
      if (path) {
        out.push('Found: ' + path.join(' → '));
        out.push('Uses every vertex exactly once: yes (' + path.length + ' vertices)');
        out.push('Every consecutive pair is an edge: ' + path.every((x, i) => i === 0 || (adj.get(path[i - 1]) || []).some((e) => e.to === x)));
      } else {
        out.push('No Hamiltonian path was found after checking every start vertex.');
        out.push('Reason checks: a path needs at most two degree-1 endpoints and the graph must be connected.');
        const reach = bfsReach(adj, nodes[0], false);
        out.push('Connected: ' + (reach.size === n ? 'yes' : 'no, reachable set is ' + Array.from(reach).sort().join(', ')));
        out.push('Degree-1 vertices: ' + nodes.filter((x) => deg[x] === 1).length + ' (more than 2 rules a path out)');
      }
      out.push(sep('Hamiltonian cycle'));
      let cycle = null;
      if (path) {
        const closed = (adj.get(path[path.length - 1]) || []).some((e) => e.to === path[0]);
        if (closed) cycle = path;
        out.push(closed ? 'Found: ' + path.join(' → ') + ' → ' + path[0] : 'None found in the path search: the ends of the path are not adjacent.');
      } else {
        out.push('No cycle can exist without a path.');
      }
      if (cycle) out.push('Cycle length: ' + cycle.length + ' (covers every vertex, so it is Hamiltonian)');
      out.push(sep('Search summary'));
      out.push('Paths counted (capped at 2000): ' + pathCount);
      out.push('Complete graph criterion: Kₙ always has n! Hamiltonian paths for n ≥ 2.');
      out.push('Dirac condition: every vertex with degree ≥ n/2 = ' + fmt(n / 2, 2) + ' guarantees a Hamiltonian cycle → ' + (nodes.every((x) => deg[x] >= n / 2) ? 'satisfied here.' : 'not satisfied here, so the search result is the evidence.'));
      return out.join('\n');
    }
  });

  /* ================= 20. Inclusion-exclusion ================= */
  add({
    id: 'inclusion-exclusion-calculator',
    name: 'Inclusion-Exclusion Calculator',
    group: 'Advanced Math Operations',
    desc: 'Combine set sizes and their overlaps into a union count with signed inclusion-exclusion terms.',
    fields: [af('sizes', 'Set sizes, one per line', 'A=30\nB=25\nC=20'), af('inters', 'Intersections, names joined by commas', 'A,B=12\nA,C=8\nB,C=6\nA,B,C=3'), nf('universe', 'Universe size (for the complement)', 100)],
    run(v) {
      const out = ['Inclusion–Exclusion', '|A₁ ∪ … ∪ Aₖ| = Σ|Aᵢ| − Σ|Aᵢ∩Aⱼ| + Σ|Aᵢ∩Aⱼ∩Aₖ| − …', sep('Inputs')];
      const singles = new Map();
      linesList(v.sizes).map((l) => l.trim()).filter(Boolean).forEach((line) => {
        const m = line.match(/^([^=]+)=\s*(-?[0-9.]+)$/);
        if (!m) return;
        singles.set(m[1].trim(), num(m[2], 0));
      });
      const inter = new Map();
      linesList(v.inters).map((l) => l.trim()).filter(Boolean).forEach((line) => {
        const m = line.match(/^([^=]+)=\s*(-?[0-9.]+)$/);
        if (!m) return;
        const names = m[1].split(/[,&+]/).map((x) => x.trim()).filter(Boolean).sort();
        inter.set(names.join(','), num(m[2], 0));
      });
      const U = num(v.universe, 0);
      const names = Array.from(singles.keys()).sort();
      if (!names.length) {
        out.push('No set sizes were read. Use lines such as A=30.');
        return out.join('\n');
      }
      names.forEach((nm) => out.push('|' + nm + '| = ' + plain(singles.get(nm), 6)));
      inter.forEach((val, key) => out.push('|' + key.split(',').join(' ∩ ') + '| = ' + plain(val, 6)));
      if (U > 0) out.push('Universe |U| = ' + plain(U, 6));
      const terms = [];
      names.forEach((nm) => terms.push({ names: [nm], val: singles.get(nm) || 0 }));
      for (let k = 2; k <= names.length; k++) {
        combinations(names, k).forEach((combo) => {
          const key = combo.slice().sort().join(',');
          if (inter.has(key)) terms.push({ names: combo, val: inter.get(key) });
        });
      }
      let union = 0;
      out.push(sep('Signed terms'));
      terms.forEach((t) => {
        const sign = t.names.length % 2 === 1 ? 1 : -1;
        union += sign * t.val;
        out.push('  ' + (sign > 0 ? '+' : '−') + ' |' + t.names.join(' ∩ ') + '| = ' + (sign > 0 ? '+' : '−') + plain(t.val, 6));
      });
      out.push(sep('Result'));
      out.push('Union of ' + names.length + ' sets = ' + fmt(union, 6));
      if (U > 0) {
        out.push('Outside all sets = |U| − union = ' + fmt(U - union, 6) + ' (' + pct(safeDiv(U - union, U, 0)) + ')');
        out.push('Universe sanity check: ' + (union <= U ? 'union fits inside the universe.' : 'union exceeds the universe, so one of the counts is inconsistent.'));
      }
      const pairs = terms.filter((t) => t.names.length === 2);
      if (pairs.length) {
        const pairSum = sum(pairs.map((t) => t.val));
        out.push('Pairwise overlap total = ' + fmt(pairSum, 6) + '; without inclusion–exclusion you would over-count by ' + fmt(pairSum, 6) + '.');
      }
      const triple = terms.filter((t) => t.names.length === 3);
      if (triple.length) out.push('Triple overlaps counted back in: ' + fmt(sum(triple.map((t) => t.val)), 6));
      out.push(sep('Pairwise-only (two sets) check'));
      if (names.length >= 2) {
        const A = names[0];
        const B = names[1];
        const ab = inter.get([A, B].sort().join(',')) || 0;
        out.push('|' + A + ' ∪ ' + B + '| = ' + plain(singles.get(A) || 0, 4) + ' + ' + plain(singles.get(B) || 0, 4) + ' − ' + plain(ab, 4) + ' = ' + plain((singles.get(A) || 0) + (singles.get(B) || 0) - ab, 4));
      }
      out.push('Missing intersections are treated as 0; add every overlap you know for an exact union.');
      return out.join('\n');
    }
  });

  /* ---------- extra helpers for the next block ---------- */
  const modpow = (b, e, m) => {
    const mm = BigInt(Math.abs(Math.trunc(m)));
    if (mm === 0n) return 0n;
    let base = ((BigInt(Math.trunc(b)) % mm) + mm) % mm;
    let r = 1n;
    let k = BigInt(Math.abs(Math.trunc(e)));
    while (k > 0n) {
      if (k & 1n) r = (r * base) % mm;
      base = (base * base) % mm;
      k >>= 1n;
    }
    return r;
  };
  const modInverse = (a, m) => {
    const mm = Math.abs(Math.trunc(m));
    if (mm <= 1) return null;
    const g = egcd(a, mm);
    if (Math.abs(g.g) !== 1) return null;
    let inv = g.x % mm;
    if (inv < 0) inv += mm;
    return inv;
  };
  const parseLin2 = (str) => {
    const s = String(str).toLowerCase().replace(/\s+/g, '').replace(/-/g, '+-');
    let a = 0;
    let b = 0;
    let c = 0;
    s.split('+').filter(Boolean).forEach((term) => {
      let m = term.match(/^(-?\d*\.?\d*)(x|y)$/);
      if (m) {
        const raw = m[1];
        const coef = raw === '' || raw === '+' ? 1 : raw === '-' ? -1 : parseFloat(raw);
        if (!Number.isFinite(coef)) return;
        if (m[2] === 'x') a += coef; else b += coef;
        return;
      }
      m = term.match(/^-?\d*\.?\d+$/);
      if (m) c += parseFloat(term);
    });
    return { a, b, c };
  };
  const grayOrder = (bits) => {
    if (bits === 1) return [0, 1];
    const half = grayOrder(bits - 1);
    return half.concat(half.slice().reverse().map((v) => v | (1 << (bits - 1))));
  };
  const bitStr = (v, bits) => v.toString(2).padStart(bits, '0');

  /* ================= 21. Karnaugh map ================= */
  add({
    id: 'karnaugh-map-k-map-solver',
    name: 'Karnaugh Map (K-Map) Solver',
    group: 'Advanced Math Operations',
    desc: 'Plot minterms on a Gray-code Karnaugh map and read off the minimal sum of products.',
    fields: [tf('minterms', 'Minterms where f = 1', '0, 1, 3, 5, 7, 8, 9, 11, 15'), sf('vars', 'Number of variables', ['2', '3', '4'], '4')],
    run(v) {
      const n = clamp(parseInt(String(v.vars), 10) || 4, 2, 4);
      const rows = 1 << n;
      const mt = dedupe(numList(v.minterms).map((x) => Math.trunc(x)).filter((m) => m >= 0 && m < rows)).sort((a, b) => a - b);
      const letters = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
      const out = ['Karnaugh Map Solver', sep('Setup')];
      out.push('Variables: ' + letters.join(', ') + ' (' + n + ' variables, ' + rows + ' cells)');
      out.push('Minterms: ' + (mt.length ? mt.join(', ') : 'none'));
      if (!mt.length) {
        out.push('');
        out.push('All cells are 0, so f = 0 everywhere.');
        out.push('Add some minterms (0 to ' + (rows - 1) + ') to simplify a real function.');
        return out.join('\n');
      }
      const qm = qmSimplify(mt, n);
      const rowBits = n <= 2 ? 1 : n === 3 ? 1 : 2;
      const colBits = n - rowBits;
      const rowGray = grayOrder(rowBits);
      const colGray = grayOrder(colBits);
      const cellFor = (rb, cb) => ((rb << colBits) | cb);
      out.push(sep('Karnaugh map'));
      let header = pad('', rowBits + 4);
      colGray.forEach((cb) => { header += padL(bitStr(cb, colBits), 7); });
      out.push(header);
      rowGray.forEach((rb) => {
        let line = pad(bitStr(rb, rowBits) + ' ' + (rowBits === 1 ? letters[0] : '') + ' |', rowBits + 4);
        colGray.forEach((cb) => {
          const m = cellFor(rb, cb);
          line += padL(bitStr(m, n) + ':' + (mt.includes(m) ? '1' : '0'), 7);
        });
        out.push(line);
      });
      out.push('Cells are written as minterm:value, for example 05:1.');
      out.push('Row label = ' + (rowBits === 1 ? letters[0] : letters.slice(0, rowBits).join('')) + ', column label = ' + letters.slice(rowBits).join('') + ' (Gray order, adjacent cells differ in one bit).');
      out.push(sep('Minimal sum of products'));
      out.push(qm.text);
      out.push('Product terms: ' + qm.terms.length + ', literals: ' + (qm.terms.length ? qm.terms.reduce((s, p) => s + (n - popcount(p.mask)), 0) : 1));
      out.push(sep('Prime implicants'));
      const letters2 = letters;
      qm.all.forEach((p) => {
        const lits = [];
        for (let b = 0; b < n; b++) {
          const bit = 1 << (n - 1 - b);
          if (p.mask & bit) continue;
          lits.push((p.m & bit ? '' : '!') + letters2[b]);
        }
        out.push('  ' + (lits.length ? lits.join('') : '1') + '  covers: ' + mt.filter((m) => (m & ~p.mask) === (p.m & ~p.mask)).join(', '));
      });
      out.push(sep('Checks'));
      out.push('Cells set to 1: ' + mt.length + ' of ' + rows + ' (' + pct(mt.length / rows) + ')');
      out.push('Cells set to 0: ' + (rows - mt.length));
      out.push('SOP recomputed over all ' + rows + ' input combinations:');
      const sop = (a) => qm.terms.some((p) => {
        for (let b = 0; b < n; b++) {
          const bit = 1 << (n - 1 - b);
          if (p.mask & bit) continue;
          if (((a >> (n - 1 - b)) & 1) !== (p.m & bit ? 1 : 0)) return false;
        }
        return true;
      });
      let mismatch = 0;
      for (let m = 0; m < rows; m++) {
        const want = mt.includes(m);
        const got = sop(m);
        if (want !== got) mismatch++;
      }
      out.push('Mismatches between the map and the simplified SOP: ' + mismatch + (mismatch ? ' (check the minterms)' : ' — the simplification is exact.'));
      out.push('Grouping rule: groups must be rectangular, sized 1, 2, 4, 8 or 16, and may wrap around the edges.');
      return out.join('\n');
    }
  });

  /* ================= 22. Linear programming ================= */
  add({
    id: 'linear-programming-solver',
    name: 'Linear Programming Solver',
    group: 'Advanced Math Operations',
    desc: 'Solve a two-variable linear program by testing every feasible corner point.',
    fields: [tf('objective', 'Objective coefficients (x, y)', '3, 2'), sf('sense', 'Optimise', [['max', 'Maximise'], ['min', 'Minimise']], 'max'), af('constraints', 'Constraints (one per line, x and y only)', 'x <= 4\ny <= 6\nx + y <= 8'), sf('nonneg', 'Include x ≥ 0 and y ≥ 0', [['yes', 'Yes'], ['no', 'No']], 'yes')],
    run(v) {
      const objc = numList(v.objective);
      const maximize = String(v.sense) !== 'min';
      const out = ['Linear Programming (2 variables)', sep('Model')];
      if (objc.length < 2) {
        out.push('The objective needs two numbers: the x and y coefficients, for example "3, 2".');
        return out.join('\n');
      }
      const cx = objc[0];
      const cy = objc[1];
      out.push((maximize ? 'Maximise' : 'Minimise') + ' Z = ' + plain(cx, 6) + 'x + ' + plain(cy, 6) + 'y');
      const cons = [];
      const lines = linesList(v.constraints).map((l) => l.trim()).filter(Boolean);
      for (const line of lines) {
        const m = line.match(/^(.+?)(<=|>=|=|≤|≥)(.+)$/);
        if (!m) {
          out.push('  Skipped unreadable constraint: "' + line + '"');
          continue;
        }
        const op = m[2] === '≤' ? '<=' : m[2] === '≥' ? '>=' : m[2];
        const L = parseLin2(m[1]);
        const R = parseLin2(m[3]);
        let a = L.a - R.a;
        let b = L.b - R.b;
        let c = R.c - L.c;
        if (Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12) {
          out.push('  Skipped constraint with no x or y: "' + line + '"');
          continue;
        }
        if (op === '>=') { a = -a; b = -b; c = -c; }
        cons.push({ a, b, c, text: line });
        out.push('  ' + line + '   →  ' + plain(a, 4) + 'x + ' + plain(b, 4) + 'y ≤ ' + plain(c, 4));
        if (op === '=') {
          cons.push({ a: -a, b: -b, c: -c, text: line + ' (reversed)' });
          out.push('    equality also gives ' + plain(-a, 4) + 'x + ' + plain(-b, 4) + 'y ≤ ' + plain(-c, 4));
        }
      }
      if (String(v.nonneg) === 'yes') {
        cons.push({ a: -1, b: 0, c: 0, text: 'x ≥ 0', axis: 'x' });
        cons.push({ a: 0, b: -1, c: 0, text: 'y ≥ 0', axis: 'y' });
        out.push('  Non-negativity: x ≥ 0, y ≥ 0');
      }
      const linesAll = cons.map((k) => ({ a: k.a, b: k.b, c: k.c, text: k.text }));
      const verts = [];
      for (let i = 0; i < linesAll.length; i++) {
        for (let j = i + 1; j < linesAll.length; j++) {
          const p = linesAll[i];
          const q = linesAll[j];
          const det = p.a * q.b - q.a * p.b;
          if (Math.abs(det) < 1e-12) continue;
          const x = (p.c * q.b - q.c * p.b) / det;
          const y = (p.a * q.c - q.a * p.c) / det;
          if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
          const feasible = cons.every((k) => k.a * x + k.b * y <= k.c + 1e-9);
          if (feasible && !verts.some((w) => Math.abs(w.x - x) < 1e-7 && Math.abs(w.y - y) < 1e-7)) {
            verts.push({ x, y });
          }
        }
      }
      out.push(sep('Feasible corner points'));
      if (!verts.length) {
        out.push('No corner point satisfies every constraint, so the feasible region is empty.');
        out.push('Check for contradictory bounds such as x ≤ 2 together with x ≥ 5.');
        return out.join('\n');
      }
      verts.forEach((p) => {
        p.z = cx * p.x + cy * p.y;
        out.push('  (' + plain(p.x, 6) + ', ' + plain(p.y, 6) + ')  →  Z = ' + plain(p.z, 6));
      });
      out.push(sep('Optimum'));
      let best = verts[0];
      verts.forEach((p) => {
        if (maximize ? p.z > best.z + 1e-12 : p.z < best.z - 1e-12) best = p;
      });
      out.push((maximize ? 'Maximum' : 'Minimum') + ' Z = ' + plain(best.z, 8) + ' at x = ' + plain(best.x, 8) + ', y = ' + plain(best.y, 8));
      out.push('Objective there: ' + plain(cx, 4) + ' × ' + plain(best.x, 6) + ' + ' + plain(cy, 4) + ' × ' + plain(best.y, 6) + ' = ' + plain(best.z, 8));
      out.push(sep('Constraint status at the optimum'));
      cons.forEach((k) => {
        if (k.axis) {
          const val = k.axis === 'x' ? best.x : best.y;
          out.push('  ' + pad(k.axis + ' ≥ 0', 18) + k.axis + ' = ' + plain(val, 4) + ', margin ' + plain(val, 4) + (Math.abs(val) < 1e-7 ? '  [binding]' : ''));
          return;
        }
        const lhs = k.a * best.x + k.b * best.y;
        const slack = k.c - lhs;
        out.push('  ' + pad(k.text, 18) + ' left ' + plain(lhs, 4) + ', slack ' + plain(slack, 4) + (Math.abs(slack) < 1e-7 ? '  [binding]' : ''));
      });
      out.push(sep('Interpretation'));
      out.push('The optimum of a linear objective over a polygon lies on a corner (or along a whole edge when two corners tie).');
      out.push('Corners tested: ' + verts.length + '; constraints: ' + cons.length + '.');
      const tie = verts.filter((p) => Math.abs(p.z - best.z) < 1e-9 && (p.x !== best.x || p.y !== best.y));
      out.push(tie.length ? 'Alternative optimal corners: ' + tie.map((p) => '(' + plain(p.x, 4) + ', ' + plain(p.y, 4) + ')').join(', ') + ' — every point on that edge is optimal.' : 'The optimum is unique at this corner.');
      return out.join('\n');
    }
  });

  /* ================= 23. Markov steady state ================= */
  add({
    id: 'markov-chain-steady-state-calculator',
    name: 'Markov Chain Steady State Calculator',
    group: 'Advanced Math Operations',
    desc: 'Solve πP = π for a transition matrix and report stationary probabilities and return times.',
    fields: [af('matrix', 'Transition matrix, one row per line', '0.7, 0.3\n0.4, 0.6')],
    run(v) {
      const rows = linesList(v.matrix).map((l) => l.trim()).filter(Boolean).map((l) => numList(l));
      const out = ['Markov Chain Steady State', 'Find π with πP = π and Σπᵢ = 1.', sep('Transition matrix')];
      const n = rows.length;
      if (!n || rows.some((r) => r.length !== n)) {
        out.push('The matrix must be square: enter ' + (n || 2) + ' rows with ' + (n || 2) + ' numbers each.');
        out.push('Example:\n0.7, 0.3\n0.4, 0.6');
        return out.join('\n');
      }
      rows.forEach((r, i) => out.push('  P' + (i + 1) + ': ' + r.map((x) => plain(x, 6)).join('  ')));
      const bad = [];
      rows.forEach((r, i) => {
        const s = sum(r);
        if (Math.abs(s - 1) > 1e-6) bad.push('row ' + (i + 1) + ' sums to ' + plain(s, 6));
        if (r.some((x) => x < -1e-12)) bad.push('row ' + (i + 1) + ' has a negative probability');
      });
      if (bad.length) {
        out.push('');
        out.push('Guard: a transition matrix needs non-negative entries and row sums of 1.');
        bad.forEach((b) => out.push('  ' + b));
        return out.join('\n');
      }
      const A = [];
      const b = [];
      for (let j = 0; j < n - 1; j++) {
        const row = [];
        for (let i = 0; i < n; i++) row.push(rows[i][j] - (i === j ? 1 : 0));
        A.push(row);
        b.push(0);
      }
      A.push(new Array(n).fill(1));
      b.push(1);
      const sol = solveLinear(A, b);
      if (!sol) {
        out.push('');
        out.push('The steady-state equations are dependent in a way this solver cannot resolve.');
        out.push('Check whether the chain splits into closed classes.');
        return out.join('\n');
      }
      const pi = sol.map((x) => clamp(x, 0, 1));
      const total = sum(pi);
      const norm = pi.map((x) => safeDiv(x, total, 0));
      out.push(sep('Stationary distribution'));
      norm.forEach((p, i) => out.push('  π' + (i + 1) + ' = ' + plain(p, 8) + '  (' + pct(p, 3) + ')'));
      out.push('Sum of π = ' + plain(sum(norm), 8));
      out.push(sep('Verification πP = π'));
      for (let j = 0; j < n; j++) {
        const lhs = sum(norm.map((p, i) => p * rows[i][j]));
        out.push('  column ' + (j + 1) + ': ' + plain(lhs, 8) + ' vs π' + (j + 1) + ' = ' + plain(norm[j], 8) + ' (difference ' + plain(lhs - norm[j], 10) + ')');
      }
      out.push(sep('Chain structure'));
      const adj = new Map();
      for (let i = 0; i < n; i++) adj.set(i, []);
      rows.forEach((r, i) => r.forEach((p, j) => { if (p > 0) adj.get(i).push({ to: j, w: 1 }); }));
      let irreducible = true;
      for (let i = 0; i < n; i++) {
        const reach = bfsReach(adj, i, true);
        if (reach.size !== n) irreducible = false;
      }
      out.push('Irreducible (every state reaches every other): ' + (irreducible ? 'yes' : 'no'));
      const absorbing = [];
      rows.forEach((r, i) => { if (r[i] === 1) absorbing.push(i + 1); });
      out.push('Absorbing states: ' + (absorbing.length ? absorbing.join(', ') : 'none'));
      if (absorbing.length) out.push('With absorbing states the long-run distribution puts all mass on them, so the meaning of π changes.');
      out.push(sep('Return times'));
      norm.forEach((p, i) => out.push('  Mean return time to state ' + (i + 1) + ' = 1/π' + (i + 1) + ' = ' + (p > 0 ? plain(1 / p, 6) : 'never returns') + ' steps'));
      out.push(sep('Short-run comparison'));
      let dist = new Array(n).fill(0);
      dist[0] = 1;
      for (let step = 1; step <= 20; step++) {
        const nd = new Array(n).fill(0);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) nd[j] += dist[i] * rows[i][j];
        dist = nd;
      }
      out.push('Distribution after 20 steps starting in state 1: ' + dist.map((x) => plain(x, 6)).join(', '));
      out.push('Distance from π: ' + plain(sum(dist.map((x, i) => Math.abs(x - norm[i]))), 8));
      return out.join('\n');
    }
  });

  /* ================= 24. Math solver ================= */
  add({
    id: 'math-solver',
    name: 'Math Solver',
    group: 'Advanced Math Operations',
    desc: 'Evaluate an arithmetic expression or solve a one-variable equation numerically with steps.',
    fields: [tf('expr', 'Expression or equation in x', '2*(3+4)^2 - sqrt(16)')],
    run(v) {
      const src = String(v.expr || '').trim();
      const out = ['Math Solver', sep('Input')];
      out.push(src || '(empty)');
      if (!src) {
        out.push('');
        out.push('Enter an expression such as 2*(3+4)^2 - sqrt(16), or an equation such as 2x + 3 = 11.');
        return out.join('\n');
      }
      out.push(sep('Reading the input'));
      out.push('Operators: + − × ÷ ^, brackets, and functions sin, cos, tan, sqrt, ln, log, exp, abs, floor, ceil, round.');
      out.push('Constants: pi, e. A single variable x is allowed.');
      const eq = src.split('=');
      if (eq.length === 2) {
        const lhs = eq[0].trim();
        const rhs = eq[1].trim();
        out.push(sep('Equation mode'));
        out.push('Solve ' + lhs + ' = ' + rhs + ' by locating sign changes of f(x) = LHS − RHS.');
        const f = (x) => {
          try {
            const l = evalExpr(lhs, { x });
            const r = evalExpr(rhs, { x });
            return l - r;
          } catch (e) {
            return NaN;
          }
        };
        const roots = [];
        const step = 0.05;
        let prevX = -50;
        let prevY = f(prevX);
        for (let x = -50 + step; x <= 50 + 1e-9; x += step) {
          const y = f(x);
          if (Number.isFinite(y)) {
            if (Math.abs(y) < 1e-12) {
              if (!roots.some((r) => Math.abs(r - x) < 1e-6)) roots.push(x);
            } else if (Number.isFinite(prevY) && prevY * y < 0) {
              let lo = prevX;
              let hi = x;
              for (let k = 0; k < 80; k++) {
                const mid = (lo + hi) / 2;
                const fy = f(mid);
                if (!Number.isFinite(fy)) break;
                if (Math.sign(fy) === Math.sign(f(lo))) lo = mid; else hi = mid;
              }
              const root = (lo + hi) / 2;
              if (!roots.some((r) => Math.abs(r - root) < 1e-5)) roots.push(root);
            }
          }
          prevX = x;
          prevY = y;
        }
        roots.sort((a, b) => a - b);
        out.push(sep('Solutions found in −50 ≤ x ≤ 50'));
        if (!roots.length) {
          out.push('No sign change was detected in that window.');
          out.push('The equation may have no real solution, or a solution outside the window.');
        } else {
          roots.forEach((r, i) => {
            const val = f(r);
            out.push('  x' + (i + 1) + ' ≈ ' + plain(r, 8) + '   (residual ' + plain(val, 10) + ', LHS = ' + plain(safeEval(lhs, { x: r }), 8) + ', RHS = ' + plain(safeEval(rhs, { x: r }), 8) + ')');
          });
          out.push('Bisection used sign changes on a grid of width 0.05, then 80 halvings (about 1e-24 in theory, limited by float precision).');
        }
        out.push(sep('Checking the form'));
        out.push('Contains x: ' + (/[a-wyz]/i.test(lhs + rhs) ? 'yes — solve numerically as above' : 'no — both sides are constants'));
        return out.join('\n');
      }
      if (eq.length > 2) {
        out.push('Too many equals signs. Use one equation at most.');
        return out.join('\n');
      }
      out.push(sep('Evaluation'));
      let val;
      try {
        val = evalExpr(src, { x: 1 });
      } catch (e) {
        out.push('Could not evaluate: ' + e.message);
        out.push('Check brackets, operators and function names, for example sqrt(16) rather than sqrt 16.');
        return out.join('\n');
      }
      out.push('Expression = ' + plain(val, 10));
      out.push(sep('Equivalent forms'));
      out.push('Rounded to 6 decimals: ' + fmt(val, 6));
      out.push('Nearest whole number: ' + plain(Math.round(val), 0));
      out.push('Absolute value: ' + plain(Math.abs(val), 8));
      out.push('Square: ' + plain(val * val, 8));
      out.push('Square root: ' + (val >= 0 ? plain(Math.sqrt(val), 8) : 'not real (the value is negative)'));
      out.push('Reciprocal: ' + (val !== 0 ? plain(1 / val, 8) : 'not defined at zero'));
      out.push('Scientific notation: ' + (val === 0 ? '0' : Number(val).toExponential(6)));
      out.push('Parity: ' + (Number.isInteger(val) ? (Math.abs(val) % 2 === 0 ? 'even integer' : 'odd integer') : 'not an integer'));
      out.push('Sign: ' + (val > 0 ? 'positive' : val < 0 ? 'negative' : 'zero'));
      out.push(sep('Step trace'));
      let cur = String(src).replace(/\s+/g, '');
      let shown = 0;
      for (let k = 0; k < 8; k++) {
        const m = cur.match(/([a-z]*)\(([^()]+)\)/i);
        if (!m) break;
        let inner;
        try {
          inner = evalExpr(m[0]);
        } catch (e) {
          break;
        }
        const rep = plain(inner, 8);
        out.push('  ' + (shown + 1) + '. ' + cur + '   →   ' + m[0] + ' = ' + rep);
        cur = cur.slice(0, m.index) + rep + cur.slice(m.index + m[0].length);
        shown++;
      }
      out.push('  ' + (shown + 1) + '. ' + cur + '   →   ' + plain(val, 10));
      out.push('Innermost brackets are evaluated first, then powers, then × and ÷, then + and −.');
      if (shown > 4) out.push('Only the first 8 bracket reductions are listed; the rest follow the same pattern.');
      out.push(sep('Extra facts'));
      out.push('Digits before the decimal point: ' + String(Math.abs(val) >= 1 ? Math.floor(Math.abs(val)).toString().length : 1));
      out.push('Is it a perfect square of an integer: ' + (val >= 0 && Number.isInteger(Math.sqrt(val)) ? 'yes, sqrt = ' + Math.sqrt(val) : 'no'));
      return out.join('\n');
    }
  });

  /* ================= 25. Minimum spanning tree ================= */
  add({
    id: 'minimum-spanning-tree-calculator',
    name: 'Minimum Spanning Tree Calculator',
    group: 'Advanced Math Operations',
    desc: 'Run Kruskal on a weighted graph, show accepted and rejected edges, and total the tree weight.',
    fields: [af('edges', 'Weighted edges "A-B: weight"', 'A-B:4\nB-C:2\nA-C:5\nC-D:3\nB-D:6\nD-E:1')],
    run(v) {
      const edges = parseEdges(v.edges);
      const out = ['Minimum Spanning Tree (Kruskal)', sep('Graph')];
      if (!edges.length) {
        out.push('No edges found. Write lines such as A-B:4.');
        return out.join('\n');
      }
      const nodes = dedupe(edges.reduce((acc, e) => acc.concat([e.a, e.b]), [])).sort();
      out.push('Vertices (' + nodes.length + '): ' + nodes.join(', '));
      out.push('Edges (' + edges.length + '): ' + edges.map((e) => e.a + '-' + e.b + ':' + plain(e.w, 4)).join(', '));
      const parent = {};
      nodes.forEach((x) => { parent[x] = x; });
      const find = (x) => {
        let r = x;
        while (parent[r] !== r) r = parent[r];
        while (parent[x] !== r) { const nx = parent[x]; parent[x] = r; x = nx; }
        return r;
      };
      const sorted = edges.slice().sort((a, b) => a.w - b.w || (a.a + a.b).localeCompare(b.a + b.b));
      const chosen = [];
      const rejected = [];
      out.push(sep('Edges in ascending weight'));
      sorted.forEach((e) => out.push('  ' + pad(e.a + '-' + e.b, 8) + padL(plain(e.w, 4), 8)));
      out.push(sep('Kruskal steps'));
      sorted.forEach((e) => {
        const ra = find(e.a);
        const rb = find(e.b);
        if (ra === rb) {
          rejected.push(e);
          out.push('  ' + e.a + '-' + e.b + ' (' + plain(e.w, 4) + ') rejected: would close the cycle inside {' + ra + '}');
        } else {
          parent[ra] = rb;
          chosen.push(e);
          out.push('  ' + e.a + '-' + e.b + ' (' + plain(e.w, 4) + ') accepted: joins ' + ra + ' and ' + rb);
        }
      });
      const total = sum(chosen.map((e) => e.w));
      out.push(sep('Result'));
      out.push('Tree edges: ' + chosen.length + ' (needed ' + Math.max(0, nodes.length - 1) + ' for ' + nodes.length + ' vertices)');
      out.push('Edges chosen: ' + (chosen.length ? chosen.map((e) => e.a + '-' + e.b + ':' + plain(e.w, 4)).join(', ') : 'none'));
      out.push('Total weight: ' + plain(total, 6));
      out.push('Average edge weight: ' + plain(safeDiv(total, chosen.length, 0), 6));
      out.push('Rejected edges: ' + (rejected.length ? rejected.map((e) => e.a + '-' + e.b).join(', ') : 'none'));
      const comps = new Set(nodes.map((x) => find(x)));
      out.push(sep('Connectivity'));
      out.push('Components in the full graph: ' + comps.size);
      if (comps.size > 1) {
        out.push('The graph is disconnected, so the result is a minimum spanning forest with ' + chosen.length + ' edges.');
      } else {
        out.push('The graph is connected, so the result is a spanning tree.');
        out.push('Tree weight range check: at least ' + plain((nodes.length - 1) * Math.min(...edges.map((e) => e.w)), 4) + ' and at most ' + plain((nodes.length - 1) * Math.max(...edges.map((e) => e.w)), 4) + '.');
      }
      out.push('Kruskal is greedy yet exact: any cut of the graph must be crossed by the cheapest available edge.');
      return out.join('\n');
    }
  });

  /* ================= 26. Modular exponentiation ================= */
  add({
    id: 'modular-exponentiation-calculator',
    name: 'Modular Exponentiation Calculator',
    group: 'Advanced Math Operations',
    desc: 'Compute b^e mod m by square-and-multiply with the binary exponent expansion.',
    fields: [nf('base', 'Base b', 7), nf('exp', 'Exponent e', 560), nf('mod', 'Modulus m', 561)],
    run(v) {
      const b = Math.trunc(num(v.base, 0));
      const e = Math.trunc(num(v.exp, 0));
      const m = Math.trunc(num(v.mod, 0));
      const out = ['Modular Exponentiation', 'Compute b^e mod m by repeated squaring.', sep('Input')];
      out.push('b = ' + b + ',  e = ' + e + ',  m = ' + m);
      if (m === 0) {
        out.push('');
        out.push('Guard: the modulus cannot be 0.');
        return out.join('\n');
      }
      if (e < 0) {
        out.push('');
        out.push('Guard: a negative exponent needs the modular inverse of b, which exists only when gcd(b, m) = 1.');
        const inv = modInverse(b, m);
        out.push(inv === null ? 'Here gcd(' + b + ', ' + m + ') ≠ 1, so b has no inverse modulo ' + Math.abs(m) + '.' : 'Inverse of ' + b + ' mod ' + Math.abs(m) + ' = ' + inv + ', so use e = ' + Math.abs(e) + ' with that inverse.');
        return out.join('\n');
      }
      const result = modpow(b, e, m);
      const mm = Math.abs(m);
      out.push(sep('Result'));
      out.push(b + '^' + e + ' mod ' + mm + ' = ' + result.toString());
      out.push('Reduced base b mod m = ' + (((b % mm) + mm) % mm).toString());
      out.push(sep('Binary exponent'));
      const bits = e.toString(2);
      out.push('e = ' + e + ' = ' + bits + '₂ (' + bits.length + ' bits, ' + popcount(e) + ' set bits)');
      out.push(sep('Square-and-multiply trace'));
      let acc = 1n;
      const rows = [];
      for (let i = 0; i < bits.length; i++) {
        acc = (acc * acc) % BigInt(mm);
        let action = 'square';
        if (bits[i] === '1') { acc = (acc * BigInt(((b % mm) + mm) % mm)) % BigInt(mm); action = 'square then multiply by b'; }
        if (i < 12) rows.push('  bit ' + (i + 1) + ' = ' + bits[i] + ': ' + action + ' → residual ' + acc.toString());
      }
      rows.forEach((r) => out.push(r));
      if (bits.length > 12) out.push('  … ' + (bits.length - 12) + ' more bits, all folded into the final residual');
      out.push(sep('Checks'));
      out.push('Single bit case: b^0 mod m = 1');
      out.push('Fermat check when m is prime and m ∤ b: b^(m−1) mod m = ' + (isPrime(mm) ? modpow(b, mm - 1, mm).toString() + ' (should be 1)' : 'not applicable, ' + mm + ' is composite'));
      out.push('Euler check: b^φ(m) mod m = ' + (gcd(b, mm) === 1 ? modpow(b, totient(mm), mm).toString() + ' (should be 1 when gcd(b, m) = 1)' : 'not applicable, gcd(b, m) = ' + gcd(b, mm)));
      out.push('Cost: about ' + bits.length + ' squarings and ' + popcount(e) + ' multiplications instead of ' + e + ' multiplications.');
      const small = e <= 20 && Math.pow(Math.abs(b), e) < 1e15 ? Math.pow(b, e) : null;
      out.push(small === null ? 'Direct power is too large to print; the modular route is why this method exists.' : 'Direct check: ' + b + '^' + e + ' = ' + plain(small, 0) + ', and ' + plain(small, 0) + ' mod ' + mm + ' = ' + plain(small % mm, 0));
      return out.join('\n');
    }
  });

  /* ================= 27. Modular inverse ================= */
  add({
    id: 'modular-multiplicative-inverse-calculator',
    name: 'Modular Multiplicative Inverse Calculator',
    group: 'Advanced Math Operations',
    desc: 'Find a⁻¹ mod m with the extended Euclidean algorithm and verify a·a⁻¹ ≡ 1.',
    fields: [nf('a', 'Value a', 17), nf('m', 'Modulus m', 3120)],
    run(v) {
      const a = Math.trunc(num(v.a, 0));
      const m = Math.abs(Math.trunc(num(v.m, 0)));
      const out = ['Modular Multiplicative Inverse', 'Find x with a·x ≡ 1 (mod m).', sep('Input')];
      out.push('a = ' + a + ',  m = ' + m);
      if (m <= 1) {
        out.push('');
        out.push('Guard: the modulus must be at least 2.');
        return out.join('\n');
      }
      const g = gcd(a, m);
      out.push(sep('Coprimality test'));
      out.push('gcd(' + a + ', ' + m + ') = ' + g);
      if (g !== 1) {
        out.push('');
        out.push('No inverse exists: an inverse requires gcd(a, m) = 1.');
        out.push('Every common divisor of a and m also divides a·x, so a·x can never be congruent to 1 mod ' + m + '.');
        out.push('Try a = ' + (a + 1) + ' or use a modulus coprime to ' + a + '.');
        return out.join('\n');
      }
      const eg = egcd(a, m);
      let inv = eg.x % m;
      if (inv < 0) inv += m;
      out.push(sep('Extended Euclidean algorithm'));
      out.push('Working backwards gives ' + a + '·(' + eg.x + ') + ' + m + '·(' + eg.y + ') = 1');
      out.push('Reduce mod ' + m + ': ' + a + '·(' + eg.x + ') ≡ 1 (mod ' + m + ')');
      out.push(sep('Result'));
      out.push(a + '⁻¹ mod ' + m + ' = ' + inv);
      out.push('Check: ' + a + ' × ' + inv + ' = ' + a * inv + ' = ' + Math.floor((a * inv) / m) + ' × ' + m + ' + ' + ((a * inv) % m));
      out.push('(' + a + ' × ' + inv + ') mod ' + m + ' = ' + ((a * inv) % m) + ' ✓');
      out.push(sep('Related facts'));
      out.push('The inverse is unique modulo ' + m + '.');
      out.push('Negative representative: ' + (inv - m) + ' (same residue class)');
      out.push('φ(' + m + ') = ' + totient(m) + ', so by Euler ' + a + '^φ(m) ≡ 1 when gcd(a, m) = 1.');
      if (isPrime(m)) out.push(m + ' is prime, so every non-zero residue has an inverse and Z' + m + ' is a field.');
      else out.push(m + ' is composite, so only residues coprime to ' + m + ' have inverses (' + totient(m) + ' of them).');
      out.push('Second inverse check with Fermat/Euler: ' + a + '^(φ(m)−1) mod m = ' + modpow(a, totient(m) - 1, m).toString());
      return out.join('\n');
    }
  });

  /* ================= 28. Negative binomial ================= */
  add({
    id: 'negative-binomial-distribution-calculator',
    name: 'Negative Binomial Distribution Calculator',
    group: 'Advanced Math Operations',
    desc: 'PMF and CDF for the trials needed to reach a fixed number of successes.',
    fields: [nf('r', 'Successes needed r', 3), nf('p', 'Success probability p', 0.4), nf('k', 'Trials k', 6)],
    run(v) {
      const r = Math.floor(num(v.r, 1));
      const p = num(v.p, 0.5);
      const k = Math.floor(num(v.k, 1));
      const out = ['Negative Binomial Distribution', 'P(X = k) = C(k−1, r−1) · pʳ · (1−p)^(k−r), the trial on which the r-th success lands.', sep('Inputs')];
      out.push('r = ' + r + ' successes, p = ' + plain(p, 6) + ', k = ' + k + ' trials');
      if (r < 1 || k < r || p <= 0 || p > 1) {
        out.push('');
        out.push('Guard: need r ≥ 1, k ≥ r, and 0 < p ≤ 1.');
        out.push('k is the trial number of the final success, so it can never be smaller than r.');
        return out.join('\n');
      }
      const pmf = (kk) => {
        if (kk < r) return 0;
        return Number(bbinom(kk - 1, r - 1)) * Math.pow(p, r) * Math.pow(1 - p, kk - r);
      };
      const P = pmf(k);
      let cdf = 0;
      for (let i = r; i <= k; i++) cdf += pmf(i);
      const mean = r / p;
      const varr = (r * (1 - p)) / (p * p);
      out.push(sep('Probability'));
      out.push('C(k−1, r−1) = C(' + (k - 1) + ', ' + (r - 1) + ') = ' + bbinom(k - 1, r - 1).toString());
      out.push('p^r = ' + plain(Math.pow(p, r), 8));
      out.push('(1−p)^(k−r) = ' + plain(Math.pow(1 - p, k - r), 8));
      out.push('P(X = ' + k + ') = ' + bbinom(k - 1, r - 1).toString() + ' × ' + plain(Math.pow(p, r), 6) + ' × ' + plain(Math.pow(1 - p, k - r), 6) + ' = ' + fmt(P, 10));
      out.push('P(X ≤ ' + k + ') = ' + fmt(cdf, 10));
      out.push('P(X > ' + k + ') = ' + fmt(1 - cdf, 10));
      out.push(sep('Distribution summary'));
      out.push('Mean trials r/p = ' + fmt(mean, 6));
      out.push('Variance r(1−p)/p² = ' + fmt(varr, 6));
      out.push('Standard deviation = ' + fmt(Math.sqrt(varr), 6));
      out.push('Mode = ' + (r > 1 ? Math.floor((r - 1) / p) + 1 : 1));
      out.push(sep('Probability table'));
      const start = Math.max(r, k - 3);
      for (let i = start; i <= k + 3 && i <= r + 20; i++) {
        out.push('  P(X = ' + i + ') = ' + fmt(pmf(i), 10));
      }
      out.push(sep('Interpretation'));
      out.push('Each trial is independent with the same success probability, and counting stops at the r-th success.');
      out.push('Expected failures before the r-th success: ' + fmt(mean - r, 6));
      out.push('Geometric case (r = 1): P(X = k) = (1−p)^(k−1)·p, and here that would be ' + fmt(pmf(k), 10) + '.');
      return out.join('\n');
    }
  });

  /* ================= 29. Max flow ================= */
  add({
    id: 'network-flow-calculator-max-flow',
    name: 'Network Flow Calculator (Max Flow)',
    group: 'Advanced Math Operations',
    desc: 'Edmonds–Karp maximum flow with per-edge flow values and the minimum cut.',
    fields: [af('edges', 'Directed edges "U-V: capacity"', 'S-A:10\nS-B:10\nA-B:2\nA-T:8\nB-T:10'), tf('source', 'Source node', 'S'), tf('sink', 'Sink node', 'T')],
    run(v) {
      const edges = parseEdges(v.edges);
      const src = String(v.source || '').trim();
      const snk = String(v.sink || '').trim();
      const out = ['Maximum Flow (Edmonds–Karp)', sep('Network')];
      if (!edges.length) {
        out.push('No edges found. Write lines such as S-A:10.');
        return out.join('\n');
      }
      const nodes = dedupe(edges.reduce((acc, e) => acc.concat([e.a, e.b]), [])).sort();
      out.push('Nodes: ' + nodes.join(', '));
      edges.forEach((e) => out.push('  ' + e.a + ' → ' + e.b + '  capacity ' + plain(e.w, 4)));
      if (!nodes.includes(src) || !nodes.includes(snk)) {
        out.push('');
        out.push('Guard: the source and sink must both appear in the edge list.');
        out.push('Available nodes: ' + nodes.join(', '));
        return out.join('\n');
      }
      if (src === snk) {
        out.push('');
        out.push('Guard: the source and sink must be different nodes.');
        return out.join('\n');
      }
      const cap = {};
      nodes.forEach((a) => { cap[a] = {}; nodes.forEach((b) => { cap[a][b] = 0; }); });
      const pairs = [];
      edges.forEach((e) => {
        if (e.w <= 0) return;
        cap[e.a][e.b] += e.w;
        pairs.push({ a: e.a, b: e.b });
      });
      const flowSent = {};
      pairs.forEach((p) => { flowSent[p.a + '>' + p.b] = 0; });
      const residual = {};
      nodes.forEach((a) => { residual[a] = {}; nodes.forEach((b) => { residual[a][b] = cap[a][b]; }); });
      let maxFlow = 0;
      let guard = 0;
      const augmentations = [];
      while (guard++ < 200) {
        const prev = {};
        const q = [src];
        const seen = new Set([src]);
        while (q.length && !seen.has(snk)) {
          const u = q.shift();
          nodes.forEach((w) => {
            if (!seen.has(w) && residual[u][w] > 1e-9) {
              seen.add(w);
              prev[w] = u;
              q.push(w);
            }
          });
        }
        if (!seen.has(snk)) break;
        let bottleneck = Infinity;
        let walk = snk;
        const path = [snk];
        while (walk !== src) {
          const u = prev[walk];
          bottleneck = Math.min(bottleneck, residual[u][walk]);
          walk = u;
          path.unshift(walk);
        }
        walk = snk;
        while (walk !== src) {
          const u = prev[walk];
          residual[u][walk] -= bottleneck;
          residual[walk][u] += bottleneck;
          if (flowSent[u + '>' + walk] !== undefined) flowSent[u + '>' + walk] += bottleneck;
          walk = u;
        }
        maxFlow += bottleneck;
        augmentations.push({ path, bottleneck });
      }
      out.push(sep('Augmenting paths'));
      if (!augmentations.length) {
        out.push('No path with spare capacity exists, so the flow is 0.');
      } else {
        augmentations.forEach((a, i) => out.push('  ' + (i + 1) + '. ' + a.path.join(' → ') + '  bottleneck ' + plain(a.bottleneck, 4)));
      }
      out.push(sep('Maximum flow'));
      out.push('Value = ' + plain(maxFlow, 6));
      out.push('Augmenting paths used: ' + augmentations.length);
      out.push(sep('Flow on each edge'));
      pairs.forEach((p) => {
        const f = flowSent[p.a + '>' + p.b] || 0;
        out.push('  ' + pad(p.a + ' → ' + p.b, 10) + padL(plain(f, 4), 8) + ' / ' + plain(cap[p.a][p.b], 4) + (f >= cap[p.a][p.b] - 1e-9 ? '  [saturated]' : ''));
      });
      out.push(sep('Minimum cut'));
      const reach = new Set([src]);
      const stack = [src];
      while (stack.length) {
        const u = stack.pop();
        nodes.forEach((w) => {
          if (!reach.has(w) && residual[u][w] > 1e-9) { reach.add(w); stack.push(w); }
        });
      }
      const cutEdges = edges.filter((e) => reach.has(e.a) && !reach.has(e.b) && cap[e.a][e.b] > 0);
      out.push('Source side: ' + Array.from(reach).sort().join(', '));
      out.push('Sink side: ' + nodes.filter((x) => !reach.has(x)).join(', '));
      out.push('Cut edges: ' + (cutEdges.length ? cutEdges.map((e) => e.a + '→' + e.b + ' (' + plain(e.w, 4) + ')').join(', ') : 'none'));
      out.push('Cut capacity = ' + plain(sum(cutEdges.map((e) => e.w)), 6) + ' (equals the max flow: max-flow min-cut theorem)');
      out.push(sep('Balance check'));
      nodes.filter((x) => x !== src && x !== snk).forEach((x) => {
        const inflow = pairs.filter((p) => p.b === x).reduce((s, p) => s + (flowSent[p.a + '>' + p.b] || 0), 0);
        const outflow = pairs.filter((p) => p.a === x).reduce((s, p) => s + (flowSent[p.a + '>' + p.b] || 0), 0);
        out.push('  ' + pad(x, 6) + 'in ' + plain(inflow, 4) + ', out ' + plain(outflow, 4) + ' → ' + (Math.abs(inflow - outflow) < 1e-9 ? 'conserved' : 'imbalance'));
      });
      return out.join('\n');
    }
  });

  /* ================= 30. Permutations ================= */
  add({
    id: 'permutation-calculator',
    name: 'Permutation Calculator',
    group: 'Advanced Math Operations',
    desc: 'Count ordered arrangements nPr and combinations nCr from the falling factorial.',
    fields: [nf('n', 'Total items n', 10), nf('r', 'Chosen items r', 3)],
    run(v) {
      const n = Math.floor(num(v.n, 0));
      const r = Math.floor(num(v.r, 0));
      const out = ['Permutations and Combinations', 'nPr = n!/(n−r)!  (order matters),  nCr = n!/(r!(n−r)!)  (order ignored)', sep('Input')];
      out.push('n = ' + n + ',  r = ' + r);
      if (n < 0 || n > 1000 || r < 0) {
        out.push('');
        out.push('Guard: use 0 ≤ n ≤ 1000 and r ≥ 0.');
        return out.join('\n');
      }
      if (r > n) {
        out.push('');
        out.push('Guard: r cannot exceed n, because you cannot choose more items than exist.');
        out.push('With r = ' + r + ' and n = ' + n + ', both nPr and nCr are 0.');
        return out.join('\n');
      }
      let npr = 1n;
      for (let i = 0; i < r; i++) npr *= BigInt(n - i);
      const ncr = bbinom(n, r);
      out.push(sep('Result'));
      out.push('P(' + n + ', ' + r + ') = ' + npr.toString());
      out.push('C(' + n + ', ' + r + ') = ' + ncr.toString());
      out.push(sep('Worked steps'));
      const terms = [];
      for (let i = 0; i < Math.min(r, 6); i++) terms.push(n - i);
      out.push('Falling product: ' + (r === 0 ? '1 (empty product)' : terms.join(' × ') + (r > 6 ? ' × … × ' + (n - r + 1) : '')));
      out.push('n!/(n−r)! = ' + bfact(n).toString() + ' / ' + bfact(n - r).toString() + ' = ' + npr.toString());
      out.push('Divide by r! = ' + bfact(r).toString() + ' for combinations: ' + ncr.toString());
      out.push(sep('Cross-checks'));
      out.push('C(' + n + ', ' + r + ') = C(' + n + ', ' + (n - r) + ') = ' + bbinom(n, n - r).toString());
      out.push('P(n, r) = C(n, r) × r! → ' + ncr.toString() + ' × ' + bfact(r).toString() + ' = ' + (ncr * bfact(r)).toString());
      out.push('Sum of C(' + n + ', k) over k = 0…' + n + ' = 2^' + n + ' = ' + bpow(2, n).toString());
      out.push('P(n, n) = n! = ' + (r === n ? 'matches: ' + npr.toString() : bfact(n).toString()));
      out.push(sep('Reading the numbers'));
      out.push('Digits in P(' + n + ', ' + r + '): ' + npr.toString().length);
      out.push('Digits in C(' + n + ', ' + r + '): ' + ncr.toString().length);
      if (n <= 20) {
        out.push('Decimal values: nPr = ' + plain(Number(npr), 0) + ', nCr = ' + plain(Number(ncr), 0));
        out.push('Ratio nPr / nCr = r! = ' + plain(safeDiv(Number(npr), Number(ncr), 0), 0));
      }
      out.push('Use permutations when the order of the chosen items matters, combinations when it does not.');
      return out.join('\n');
    }
  });

  /* ---------- complex helpers ---------- */
  const cx = (re, im) => ({ re, im });
  const cAdd = (a, b) => cx(a.re + b.re, a.im + b.im);
  const cSub = (a, b) => cx(a.re - b.re, a.im - b.im);
  const cMul = (a, b) => cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const cDiv = (a, b) => {
    const d = b.re * b.re + b.im * b.im;
    if (d < 1e-300) return cx(0, 0);
    return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  };
  const cAbs = (a) => Math.hypot(a.re, a.im);
  const cStr = (a, d = 6) => {
    const re = Math.abs(a.re) < 1e-10 ? 0 : a.re;
    const im = Math.abs(a.im) < 1e-10 ? 0 : a.im;
    if (Math.abs(im) < 1e-12) return plain(re, d);
    return plain(re, d) + (im < 0 ? ' − ' : ' + ') + plain(Math.abs(im), d) + 'i';
  };
  const polyRootsAll = (coefDesc) => {
    let a = coefDesc.slice();
    while (a.length > 1 && Math.abs(a[0]) < 1e-14) a.shift();
    const deg = a.length - 1;
    if (deg < 1) return [];
    const lead = a[0];
    const c = a.map((x) => x / lead);
    const peval = (z) => {
      let s = cx(0, 0);
      for (let i = 0; i < c.length; i++) s = cAdd(cMul(s, z), cx(c[i], 0));
      return s;
    };
    let roots = [];
    for (let k = 0; k < deg; k++) {
      const mag = Math.pow(0.9, k);
      const ang = (2 * Math.PI * k) / Math.max(1, deg) + 0.35;
      roots.push(cx(mag * Math.cos(ang) * 2, mag * Math.sin(ang) * 2));
    }
    for (let iter = 0; iter < 400; iter++) {
      let maxDelta = 0;
      for (let k = 0; k < deg; k++) {
        let den = cx(1, 0);
        for (let j = 0; j < deg; j++) {
          if (j === k) continue;
          den = cMul(den, cSub(roots[k], roots[j]));
        }
        if (cAbs(den) < 1e-18) den = cx(1e-18, 0);
        const delta = cDiv(peval(roots[k]), den);
        roots[k] = cSub(roots[k], delta);
        maxDelta = Math.max(maxDelta, cAbs(delta));
      }
      if (maxDelta < 1e-14) break;
    }
    const clean = roots.map((z) => {
      const re = Math.abs(z.re) < 1e-6 ? 0 : Number(z.re.toFixed(8));
      const im = Math.abs(z.im) < 1e-6 ? 0 : Number(z.im.toFixed(8));
      return cx(re, im);
    });
    clean.sort((p, q) => (Math.abs(p.im) < 1e-9 && Math.abs(q.im) > 1e-9 ? -1 : Math.abs(q.im) < 1e-9 && Math.abs(p.im) > 1e-9 ? 1 : p.re - q.re || p.im - q.im));
    return clean;
  };
  const evalDesc = (p, x) => p.reduce((s, c) => s * x + c, 0);
  const pStrSafe = (src) => {
    try {
      return pStr(parsePoly(src));
    } catch (e) {
      return String(src || '').trim() || '0';
    }
  };
  const coefList = (str) => {
    const t = String(str || '');
    if (/x/i.test(t)) {
      const asc = parsePoly(t);
      return asc.slice().reverse();
    }
    return numList(t);
  };

  /* ================= 31. Permutations with repetition ================= */
  add({
    id: 'permutations-with-repetition-calculator',
    name: 'Permutations with Repetition Calculator',
    group: 'Advanced Math Operations',
    desc: 'Count distinct arrangements of a multiset with the multinomial formula and its steps.',
    fields: [tf('counts', 'Item counts (comma separated)', '3, 2, 1')],
    run(v) {
      const raw = numList(v.counts).map((x) => Math.trunc(x)).filter((x) => x > 0);
      const out = ['Permutations with Repetition', 'Distinct arrangements = n! / (n₁! · n₂! · … · nₖ!)', sep('Input')];
      if (!raw.length) {
        out.push('No positive counts found. Enter counts such as 3, 2, 1.');
        return out.join('\n');
      }
      out.push('Groups: ' + raw.length + ' with counts ' + raw.join(', '));
      const n = sum(raw);
      out.push('Total items n = ' + n);
      if (n > 200) {
        out.push('');
        out.push('Guard: keep the total item count at or below 200 so the exact integer stays manageable.');
        return out.join('\n');
      }
      const denom = raw.reduce((acc, c) => acc * bfact(c), 1n);
      const total = bfact(n) / denom;
      out.push(sep('Result'));
      out.push('Arrangements = ' + total.toString());
      out.push('Digits: ' + total.toString().length);
      out.push(sep('Worked steps'));
      out.push('n! = ' + n + '! = ' + bfact(n).toString());
      out.push('Denominator = ' + raw.map((c) => c + '!').join(' × ') + ' = ' + raw.map((c) => bfact(c).toString()).join(' × ') + ' = ' + denom.toString());
      out.push(total.toString() + ' = ' + bfact(n).toString() + ' / ' + denom.toString());
      out.push('Each repeated group is divided out because swapping identical items does not make a new arrangement.');
      out.push(sep('Equivalent views'));
      out.push('Multinomial coefficient (' + n + '; ' + raw.join(', ') + ') = ' + total.toString());
      out.push('Probability a random arrangement matches one fixed order = 1 / ' + total.toString() + ' = ' + (total > 0n ? fmt(1 / Number(total), 10) : 'n/a'));
      if (raw.length === 2) {
        const c = Number(bbinom(n, raw[0]));
        out.push('Two groups: this is also C(' + n + ', ' + raw[0] + ') = ' + c + ' (check: ' + (BigInt(c) === total ? 'matches' : 'differs') + ')');
      }
      out.push(sep('Smaller check'));
      if (n <= 10) {
        let acc = 1n;
        for (let i = 2; i <= n; i++) acc *= BigInt(i);
        out.push('Building n! step by step to ' + n + ': ' + acc.toString());
        out.push('Divide by the group factorials to reach ' + total.toString() + '.');
      } else {
        out.push('With ' + n + ' items the exact count above already comes from the formula; listing every arrangement is impractical.');
      }
      return out.join('\n');
    }
  });

  /* ================= 32. Pigeonhole principle ================= */
  add({
    id: 'pigeonhole-principle-calculator',
    name: 'Pigeonhole Principle Calculator',
    group: 'Advanced Math Operations',
    desc: 'Find the guaranteed occupancy of the fullest hole and the counts needed for a target.',
    fields: [nf('pigeons', 'Items (pigeons)', 10), nf('holes', 'Containers (holes)', 3), nf('target', 'Target items in one hole', 2)],
    run(v) {
      const P = Math.floor(num(v.pigeons, 0));
      const H = Math.floor(num(v.holes, 1));
      const T = Math.floor(num(v.target, 2));
      const out = ['Pigeonhole Principle', 'With n items in m containers, some container holds at least ⌈n/m⌉ items.', sep('Input')];
      out.push('Items = ' + P + ', containers = ' + H + ', target occupancy = ' + T);
      if (H < 1 || P < 0 || T < 1) {
        out.push('');
        out.push('Guard: containers must be at least 1, items cannot be negative, and the target must be at least 1.');
        return out.join('\n');
      }
      const guaranteed = Math.ceil(P / H);
      const avg = P / H;
      out.push(sep('Guaranteed maximum'));
      out.push('⌈' + P + ' / ' + H + '⌉ = ⌈' + plain(avg, 6) + '⌉ = ' + guaranteed);
      out.push('Some container holds at least ' + guaranteed + ' item' + (guaranteed === 1 ? '' : 's') + '.');
      out.push('This bound is tight: spread the items as evenly as possible, giving ' + (P % H) + ' container' + (P % H === 1 ? '' : 's') + ' with ' + Math.ceil(avg) + ' and ' + (H - P % H) + ' with ' + Math.floor(avg) + '.');
      out.push(sep('Threshold for the target'));
      out.push('To force at least ' + T + ' items in one container you need m·(T−1) + 1 items.');
      const need = H * (T - 1) + 1;
      out.push('= ' + H + ' × ' + (T - 1) + ' + 1 = ' + need + ' items');
      out.push(P >= need ? 'With ' + P + ' items the target is guaranteed (P ≥ ' + need + ').' : 'With ' + P + ' items the target is not guaranteed; you would need ' + (need - P) + ' more.');
      out.push(sep('Boundary behaviour'));
      out.push('With ' + H * (T - 1) + ' items you can still give every container exactly ' + (T - 1) + ', so nothing is forced.');
      out.push('With ' + need + ' items one container must reach ' + T + '.');
      out.push(sep('Threshold table'));
      for (let k = 1; k <= Math.max(3, T + 3); k++) {
        const m = H * (k - 1) + 1;
        out.push('  at least ' + k + ' in one container needs ' + m + ' items' + (P >= m ? '  ✓ reached' : ''));
      }
      out.push(sep('Alternate form'));
      out.push('If ' + P + ' items land in ' + H + ' containers, the fullest container has between ' + guaranteed + ' and ' + P + ' items.');
      out.push('With ' + P + ' items and ' + H + ' containers the average occupancy is ' + plain(avg, 6) + ', so at least one container is at or above the average.');
      return out.join('\n');
    }
  });

  /* ================= 33. Planar graph checker ================= */
  add({
    id: 'planar-graph-checker',
    name: 'Planar Graph Checker',
    group: 'Advanced Math Operations',
    desc: 'Apply Euler bounds, bipartite refinements and K₅/K₃,₃ screening to test planarity.',
    fields: [af('edges', 'Edges, one per line', 'A-B\nB-C\nC-D\nD-A\nA-C')],
    run(v) {
      const edges = parseEdges(v.edges);
      const out = ['Planar Graph Checker', sep('Graph')];
      if (!edges.length) {
        out.push('No edges found. Write one edge per line, for example A-B.');
        return out.join('\n');
      }
      const nodes = dedupe(edges.reduce((acc, e) => acc.concat([e.a, e.b]), [])).sort();
      const n = nodes.length;
      const m = edges.length;
      out.push('Vertices: ' + n + ', edges: ' + m);
      out.push('Euler test for a connected planar graph: m ≤ 3n − 6');
      const adj = buildAdj(edges, false);
      const seen = new Set([nodes[0]]);
      const stack = [nodes[0]];
      while (stack.length) {
        const u = stack.pop();
        (adj.get(u) || []).forEach((e) => { if (!seen.has(e.to)) { seen.add(e.to); stack.push(e.to); } });
      }
      const comps = [];
      const visitedAll = new Set();
      nodes.forEach((s) => {
        if (visitedAll.has(s)) return;
        const comp = new Set([s]);
        const q = [s];
        visitedAll.add(s);
        while (q.length) {
          const u = q.shift();
          (adj.get(u) || []).forEach((e) => { if (!visitedAll.has(e.to)) { visitedAll.add(e.to); comp.add(e.to); q.push(e.to); } });
        }
        comps.push(comp);
      });
      const connected = comps.length === 1;
      out.push('Connected: ' + (connected ? 'yes' : 'no (' + comps.length + ' components)'));
      // bipartite check
      const color = {};
      let bipartite = true;
      comps.forEach((comp) => {
        const start = Array.from(comp)[0];
        color[start] = 0;
        const q = [start];
        while (q.length) {
          const u = q.shift();
          (adj.get(u) || []).forEach((e) => {
            if (color[e.to] === undefined) { color[e.to] = 1 - color[u]; q.push(e.to); }
            else if (color[e.to] === color[u]) bipartite = false;
          });
        }
      });
      out.push('Bipartite (2-colourable): ' + (bipartite ? 'yes' : 'no'));
      const bound = n >= 3 ? 3 * n - 6 : m;
      out.push(sep('Euler inequalities'));
      out.push(n >= 3 ? 'Simple planar graph: m ≤ 3n − 6 = 3×' + n + ' − 6 = ' + bound + '; actual m = ' + m + ' → ' + (m <= bound ? 'bound satisfied' : 'BOUND VIOLATED') : 'Fewer than 3 vertices, so the bound does not apply and the graph is planar.');
      let obstruction = false;
      if (n >= 3 && m > bound) obstruction = true;
      if (bipartite && n >= 3) {
        const biBound = 2 * n - 4;
        out.push('Bipartite planar graph: m ≤ 2n − 4 = ' + biBound + '; actual m = ' + m + ' → ' + (m <= biBound ? 'bound satisfied' : 'BOUND VIOLATED'));
        if (m > biBound) obstruction = true;
        out.push('A bipartite graph has no odd cycles, which tightens the edge budget by n − 2.');
      }
      // K5 / K3,3 subgraph search
      let hasK5 = false;
      let hasK33 = false;
      if (n >= 5 && n <= 12) {
        const hasEdge = (a, b) => (adj.get(a) || []).some((e) => e.to === b);
        combinations(nodes, 5).forEach((set) => {
          let ok = true;
          for (let i = 0; i < 5 && ok; i++) for (let j = i + 1; j < 5 && ok; j++) if (!hasEdge(set[i], set[j])) ok = false;
          if (ok) hasK5 = true;
        });
        if (n >= 6) {
          for (let mask = 0; mask < (1 << n) && !hasK33; mask++) {
            const side = nodes.filter((_, i) => (mask >> i) & 1);
            if (side.length !== 3) continue;
            const other = nodes.filter((x) => !side.includes(x));
            if (other.length < 3) continue;
            combinations(other, 3).forEach((os) => {
              if (hasK33) return;
              let ok = true;
              for (const u of side) for (const w of os) if (!hasEdge(u, w)) { ok = false; break; }
              if (ok) {
                for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (hasEdge(side[i], side[j])) ok = false;
                for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (hasEdge(os[i], os[j])) ok = false;
              }
              if (ok) hasK33 = true;
            });
          }
        }
        out.push(sep('Kuratowski screening'));
        out.push('K₅ as a subgraph: ' + (hasK5 ? 'yes (non-planar)' : 'no'));
        out.push('K₃,₃ as a subgraph: ' + (hasK33 ? 'yes (non-planar)' : 'no'));
        if (hasK5 || hasK33) obstruction = true;
      } else {
        out.push(sep('Kuratowski screening'));
        out.push('Subgraph screening needs at least 5 vertices; this graph has ' + n + ', so the edge bound is the deciding test.');
      }
      out.push(sep('Verdict'));
      if (obstruction) {
        out.push('Not planar.');
        out.push(m > bound ? 'Reason: the edge count ' + m + ' exceeds the planar limit ' + bound + ' for ' + n + ' vertices.' : 'Reason: it contains a subdivision-free K₅ or K₃,₃ core, which no planar drawing can contain.');
      } else {
        out.push('Consistent with planarity: every Euler-type bound is satisfied and no K₅ or K₃,₃ subgraph was found.');
        out.push(n <= 8 ? 'For a graph this small the screen is strong evidence; a definitive answer comes from embedding the graph in the plane.' : 'For larger graphs, K₅ and K₃,₃ subdivisions are not screened here, so treat this as evidence rather than proof.');
      }
      out.push(sep('If it is planar'));
      const faces = connected && !obstruction ? m - n + 2 : null;
      out.push('Euler formula for a connected planar graph: n − m + f = 2');
      out.push(faces === null ? 'Faces f = m − n + 2 once connectivity and planarity hold.' : 'With n = ' + n + ', m = ' + m + ' → f = ' + faces + ' faces (counting the outer face).');
      out.push('Cyclomatic number m − n + c = ' + (m - n + comps.length) + ', the number of independent cycles.');
      out.push('Maximum edges for a planar graph on ' + n + ' vertices: ' + (n >= 3 ? bound : 'not applicable') + '.');
      return out.join('\n');
    }
  });

  /* ================= 34. Polynomial roots ================= */
  add({
    id: 'polynomial-roots-calculator',
    name: 'Polynomial Roots Calculator',
    group: 'Advanced Math Operations',
    desc: 'Find every real and complex root of a polynomial from its coefficients.',
    fields: [tf('coef', 'Coefficients (highest power first) or an expression in x', '1, -6, 11, -6')],
    run(v) {
      const out = ['Polynomial Roots', sep('Input')];
      const coef = coefList(v.coef);
      if (coef.length < 2) {
        out.push('Need at least two coefficients, for example 1, -6, 11, -6 for x³ − 6x² + 11x − 6.');
        return out.join('\n');
      }
      const desc = coef.slice();
      while (desc.length > 1 && Math.abs(desc[0]) < 1e-14) desc.shift();
      const deg = desc.length - 1;
      out.push('Coefficients (highest power first): ' + desc.map((x) => plain(x, 6)).join(', '));
      out.push('Polynomial: ' + pStr(desc.slice().reverse()) + ' = 0');
      out.push('Degree: ' + deg);
      if (deg > 10) {
        out.push('');
        out.push('Guard: degrees above 10 are outside what this numeric solver handles reliably.');
        return out.join('\n');
      }
      if (deg === 1) {
        const x = -desc[1] / desc[0];
        out.push(sep('Result'));
        out.push('Linear equation → x = −b/a = ' + plain(-desc[1], 6) + ' / ' + plain(desc[0], 6) + ' = ' + plain(x, 10));
        out.push('Check: a·x + b = ' + plain(pEval(desc.slice().reverse(), x), 10));
        return out.join('\n');
      }
      // rational root candidates for exact display
      const a0 = desc[deg];
      const an = desc[0];
      const exact = [];
      const intCand = (z) => {
        const val = Math.abs(Math.trunc(z));
        if (val === 0) return [0];
        const ds = divisors(val);
        const out2 = [];
        ds.forEach((d) => { out2.push(d); out2.push(-d); });
        return out2;
      };
      if (Number.isInteger(a0) && Number.isInteger(an)) {
        const ps = intCand(a0);
        const qs = intCand(an);
        const cands = dedupe(ps.flatMap((p) => qs.map((q) => p / q)).filter((x) => Number.isFinite(x)));
        let work = desc.slice();
        for (let i = 0; i < cands.length && work.length > 1; i++) {
          const r = cands[i];
          if (Math.abs(evalDesc(work, r)) < 1e-9) {
            // synthetic division
            const q = [work[0]];
            for (let k = 1; k < work.length - 1; k++) q.push(work[k] + q[k - 1] * r);
            exact.push(r);
            work = q;
            i = -1;
          }
        }
        if (work.length > 1) exact.push(null);
      }
      const roots = polyRootsAll(desc);
      out.push(sep('Roots'));
      const realRoots = roots.filter((z) => Math.abs(z.im) < 1e-7).map((z) => z.re);
      const complexRoots = roots.filter((z) => Math.abs(z.im) >= 1e-7);
      if (realRoots.length) {
        realRoots.sort((a, b) => a - b).forEach((r, i) => {
          const isInt = Math.abs(r - Math.round(r)) < 1e-9;
          out.push('  real root ' + (i + 1) + ': x = ' + plain(r, 10) + (isInt ? ' (integer)' : ''));
        });
      }
      if (complexRoots.length) {
        complexRoots.forEach((z, i) => out.push('  complex root ' + (i + 1) + ': x = ' + cStr(z, 8)));
      }
      out.push('Total roots counted with multiplicity: ' + roots.length + ' (degree ' + deg + ')');
      out.push(sep('Verification'));
      roots.slice(0, 6).forEach((z) => {
        let s = cx(0, 0);
        for (let i = 0; i < desc.length; i++) s = cAdd(cMul(s, z), cx(desc[i], 0));
        out.push('  p(' + cStr(z, 6) + ') = ' + cStr(s, 10));
      });
      if (exact.filter((x) => x !== null).length) {
        out.push(sep('Rational roots found'));
        out.push('Rational root theorem: any rational root p/q has p dividing ' + plain(a0, 6) + ' and q dividing ' + plain(an, 6) + '.');
        out.push('Exact roots: ' + exact.filter((x) => x !== null).map((x) => 'x = ' + plain(x, 6)).join(', '));
        const remaining = exact.includes(null) ? 'an irreducible factor remains' : 'the polynomial splits completely over the rationals';
        out.push('After dividing them out, ' + remaining + '.');
      }
      out.push(sep('Shape information'));
      out.push('Sum of roots = −b/a = ' + plain(-desc[1] / desc[0], 8));
      out.push('Product of roots = ' + plain((deg % 2 === 0 ? 1 : -1) * (desc[deg] / desc[0]), 8));
      out.push('Roots listed to about 8 decimal places; repeated roots are reported once per multiplicity.');
      return out.join('\n');
    }
  });

  /* ================= 35. Primitive root ================= */
  add({
    id: 'primitive-root-calculator',
    name: 'Primitive Root Calculator',
    group: 'Advanced Math Operations',
    desc: 'Find the smallest primitive root modulo n, the full list, and the order table.',
    fields: [nf('n', 'Modulus n', 17)],
    run(v) {
      const n = Math.floor(num(v.n, 2));
      const out = ['Primitive Roots', 'g is a primitive root mod n when its powers g¹…g^φ(n) hit every unit exactly once.', sep('Input')];
      out.push('n = ' + n);
      if (n < 2 || n > 100000) {
        out.push('');
        out.push('Guard: enter a modulus from 2 to 100000.');
        return out.join('\n');
      }
      const phi = totient(n);
      const f = factorize(n);
      out.push('n = ' + factStr(f) + (isPrime(n) ? ' (prime)' : ''));
      out.push('φ(' + n + ') = ' + phi);
      const unitCount = phi;
      const units = [];
      for (let k = 1; k < n; k++) if (gcd(k, n) === 1) units.push(k);
      out.push(sep('Candidates'));
      out.push('Units mod ' + n + ' (' + unitCount + ' of them): ' + units.slice(0, 40).join(', ') + (units.length > 40 ? ' …' : ''));
      const testFactors = factorize(phi).map(([p]) => p);
      const orderOf = (g) => {
        let ord = 1;
        let cur = g % n;
        while (cur !== 1 && ord <= phi) {
          cur = (cur * g) % n;
          ord++;
          if (cur === 1) break;
        }
        return cur === 1 ? ord : 0;
      };
      const primitive = [];
      units.forEach((g) => {
        const okG = testFactors.every((q) => modpow(g, phi / q, n) !== 1n);
        if (okG) primitive.push(g);
      });
      out.push(sep('Test used'));
      out.push('φ(' + n + ') = ' + factStr(factorize(phi)) + ', so g is primitive iff g^(φ(n)/q) ≠ 1 for every prime q | φ(n).');
      out.push('Prime divisors of φ(n): ' + testFactors.join(', '));
      units.slice(0, 10).forEach((g) => {
        const ord = orderOf(g);
        out.push('  g = ' + g + ': order ' + ord + ', g^(φ/q) values ' + testFactors.map((q) => 'g^' + phi / q + '=' + modpow(g, phi / q, n).toString()).join(', '));
      });
      out.push(sep('Result'));
      if (!primitive.length) {
        out.push('No primitive root exists modulo ' + n + '.');
        out.push('A primitive root exists only for n = 1, 2, 4, p^k and 2p^k with p an odd prime.');
        out.push('Try n = 17, 7, 9 or 22.');
        return out.join('\n');
      }
      out.push('Smallest primitive root: ' + primitive[0]);
      out.push('Number of primitive roots: φ(φ(n)) = φ(' + phi + ') = ' + totient(phi));
      out.push('All primitive roots: ' + primitive.join(', '));
      out.push(sep('Power cycle of ' + primitive[0]));
      const cycle = [];
      let cur = 1;
      for (let k = 1; k <= Math.min(phi, 24); k++) {
        cur = (cur * primitive[0]) % n;
        cycle.push(cur);
      }
      out.push('Powers: ' + cycle.join(', ') + (phi > 24 ? ' …' : ''));
      out.push('The cycle covers ' + dedupe(cycle).length + ' distinct units in the first ' + Math.min(phi, 24) + ' steps; it repeats after φ(n) = ' + phi + ' steps.');
      out.push(sep('Discrete log check'));
      units.slice(0, 6).forEach((u) => {
        let k = 0;
        let val = 1 % n;
        while (val !== u && k < phi) { val = (val * primitive[0]) % n; k++; }
        out.push('  log_' + primitive[0] + '(' + u + ') = ' + (val === u ? k : 'not found') + '  (' + primitive[0] + '^' + (val === u ? k : '?') + ' ≡ ' + u + ' mod ' + n + ')');
      });
      out.push('Primitive roots turn multiplication mod ' + n + ' into addition of exponents.');
      return out.join('\n');
    }
  });

  /* ================= 36. Probability calculator ================= */
  add({
    id: 'probability-calculator',
    name: 'Probability Calculator',
    group: 'Advanced Math Operations',
    desc: 'Derive union, intersection, conditional and complement probabilities from two events.',
    fields: [nf('pa', 'P(A)', 0.5), nf('pb', 'P(B)', 0.3), nf('pab', 'P(A and B)', 0.15)],
    run(v) {
      const pa = num(v.pa, 0);
      const pb = num(v.pb, 0);
      const pab = num(v.pab, 0);
      const out = ['Probability Calculator', sep('Inputs')];
      out.push('P(A) = ' + plain(pa, 8));
      out.push('P(B) = ' + plain(pb, 8));
      out.push('P(A ∩ B) = ' + plain(pab, 8));
      if (pa < 0 || pa > 1 || pb < 0 || pb > 1 || pab < 0 || pab > 1) {
        out.push('');
        out.push('Guard: every probability must lie between 0 and 1.');
        return out.join('\n');
      }
      if (pab > Math.min(pa, pb) + 1e-12) {
        out.push('');
        out.push('Guard: P(A ∩ B) cannot exceed P(A) = ' + plain(pa, 4) + ' or P(B) = ' + plain(pb, 4) + '.');
        out.push('The smallest possible intersection here is max(0, P(A)+P(B)−1) = ' + plain(Math.max(0, pa + pb - 1), 6) + '.');
        return out.join('\n');
      }
      const union = pa + pb - pab;
      const onlyA = pa - pab;
      const onlyB = pb - pab;
      const neither = Math.max(0, 1 - union);
      out.push(sep('Derived probabilities'));
      out.push('P(A ∪ B) = P(A) + P(B) − P(A ∩ B) = ' + plain(pa, 4) + ' + ' + plain(pb, 4) + ' − ' + plain(pab, 4) + ' = ' + plain(union, 8));
      out.push('P(A only) = P(A) − P(A ∩ B) = ' + plain(onlyA, 8));
      out.push('P(B only) = P(B) − P(A ∩ B) = ' + plain(onlyB, 8));
      out.push('P(neither) = 1 − P(A ∪ B) = ' + plain(neither, 8));
      out.push('P(Aᶜ) = ' + plain(1 - pa, 8) + ',  P(Bᶜ) = ' + plain(1 - pb, 8));
      out.push(sep('Conditional probabilities'));
      out.push('P(A | B) = P(A ∩ B)/P(B) = ' + plain(safeDiv(pab, pb, 0), 8) + (pb === 0 ? ' (not defined because P(B) = 0)' : ''));
      out.push('P(B | A) = P(A ∩ B)/P(A) = ' + plain(safeDiv(pab, pa, 0), 8) + (pa === 0 ? ' (not defined because P(A) = 0)' : ''));
      out.push('P(Aᶜ | B) = ' + plain(safeDiv(pb - pab, pb, 0), 8) + ',  P(Bᶜ | A) = ' + plain(safeDiv(pa - pab, pa, 0), 8));
      out.push(sep('Independence and exclusivity'));
      const product = pa * pb;
      const gap = pab - product;
      out.push('P(A)·P(B) = ' + plain(product, 8) + ', P(A ∩ B) = ' + plain(pab, 8));
      out.push(Math.abs(gap) < 1e-12 ? 'Independent: the product equals the joint probability.' : 'Not independent: the joint probability is ' + (gap > 0 ? 'larger' : 'smaller') + ' than the product by ' + plain(Math.abs(gap), 8) + '.');
      out.push(pab === 0 ? 'Mutually exclusive: both events cannot happen together.' : 'Not mutually exclusive: the events can co-occur with probability ' + plain(pab, 8) + '.');
      out.push('Odds in favour of A: ' + plain(safeDiv(pa, 1 - pa, 0), 6) + ' : 1' + (pa === 1 ? ' (certain)' : ''));
      out.push('Odds against A: ' + plain(safeDiv(1 - pa, pa, 0), 6) + ' : 1' + (pa === 0 ? ' (impossible)' : ''));
      out.push(sep('Consistency checks'));
      out.push('P(A ∪ B) ≤ 1: ' + (union <= 1 + 1e-12 ? 'ok (' + plain(union, 8) + ')' : 'violated'));
      out.push('P(A) + P(B) − 1 ≤ P(A ∩ B): ' + plain(Math.max(0, pa + pb - 1), 6) + ' ≤ ' + plain(pab, 6) + ' → ' + (pab >= pa + pb - 1 - 1e-12 ? 'ok' : 'violated'));
      out.push('Region total: ' + plain(onlyA + onlyB + pab + neither, 8) + ' (must be 1)');
      out.push('Bayes form: P(A | B) = P(B | A)·P(A)/P(B) = ' + plain(safeDiv(safeDiv(pab, pa, 0) * pa, pb, 0), 8));
      return out.join('\n');
    }
  });

  /* ================= 37. Probability distribution ================= */
  add({
    id: 'probability-distribution-calculator',
    name: 'Probability Distribution Calculator',
    group: 'Advanced Math Operations',
    desc: 'Binomial, Poisson or normal probabilities with means, variances and tail checks.',
    fields: [sf('dist', 'Distribution', [['binomial', 'Binomial'], ['poisson', 'Poisson'], ['normal', 'Normal']], 'binomial'), nf('k', 'Value k (or x for normal)', 3), nf('n', 'Trials n (binomial)', 10), nf('p', 'Success probability p (binomial)', 0.5), nf('lambda', 'Rate λ (Poisson)', 2.5), nf('mu', 'Mean μ (normal)', 0), nf('sigma', 'Standard deviation σ (normal)', 1)],
    run(v) {
      const dist = String(v.dist || 'binomial');
      const k = Math.floor(num(v.k, 0));
      const out = ['Probability Distribution: ' + dist, sep('Inputs')];
      if (dist === 'binomial') {
        const n = Math.floor(num(v.n, 0));
        const p = num(v.p, 0);
        out.push('n = ' + n + ', p = ' + plain(p, 6) + ', k = ' + k);
        if (n < 1 || n > 500 || p < 0 || p > 1 || k < 0 || k > n) {
          out.push('');
          out.push('Guard: binomial needs 1 ≤ n ≤ 500, 0 ≤ p ≤ 1 and 0 ≤ k ≤ n.');
          return out.join('\n');
        }
        const fact = bbinom(n, k);
        const pmf = Number(fact) * Math.pow(p, k) * Math.pow(1 - p, n - k);
        let cdf = 0;
        for (let i = 0; i <= k; i++) cdf += Number(bbinom(n, i)) * Math.pow(p, i) * Math.pow(1 - p, n - i);
        const mean2 = n * p;
        const varr = n * p * (1 - p);
        out.push(sep('Probability'));
        out.push('C(' + n + ', ' + k + ') = ' + fact.toString());
        out.push('P(X = ' + k + ') = C(n,k)·p^k·(1−p)^(n−k) = ' + fmt(pmf, 10));
        out.push('P(X ≤ ' + k + ') = ' + fmt(cdf, 10));
        out.push('P(X > ' + k + ') = ' + fmt(1 - cdf, 10));
        out.push('P(X ≥ ' + k + ') = ' + fmt(1 - cdf + pmf, 10));
        out.push(sep('Summary'));
        out.push('Mean n·p = ' + fmt(mean2, 6));
        out.push('Variance n·p·(1−p) = ' + fmt(varr, 6));
        out.push('Standard deviation = ' + fmt(Math.sqrt(varr), 6));
        out.push('Mode = ' + Math.floor((n + 1) * p));
        out.push(sep('Normal approximation'));
        const z = (k + 0.5 - mean2) / Math.sqrt(varr || 1);
        out.push('With continuity correction z = (k + 0.5 − μ)/σ = ' + fmt(z, 6) + ', giving P(X ≤ k) ≈ ' + fmt(normalCdf(z), 8));
        out.push('Exact value above: ' + fmt(cdf, 8) + ' (closer for large n·p and n·(1−p)).');
        out.push(sep('Nearby values'));
        for (let i = Math.max(0, k - 3); i <= Math.min(n, k + 3); i++) {
          out.push('  P(X = ' + i + ') = ' + fmt(Number(bbinom(n, i)) * Math.pow(p, i) * Math.pow(1 - p, n - i), 10));
        }
        return out.join('\n');
      }
      if (dist === 'poisson') {
        const lam = num(v.lambda, 0);
        out.push('λ = ' + plain(lam, 6) + ', k = ' + k);
        if (lam <= 0 || lam > 700 || k < 0) {
          out.push('');
          out.push('Guard: Poisson needs 0 < λ ≤ 700 and k ≥ 0.');
          return out.join('\n');
        }
        const pmfAt = (i) => Math.exp(-lam) * Math.pow(lam, i) / bfactSmall(i);
        const pmf = pmfAt(k);
        let cdf = 0;
        for (let i = 0; i <= k; i++) cdf += pmfAt(i);
        out.push(sep('Probability'));
        out.push('P(X = ' + k + ') = e^(−' + plain(lam, 4) + ')·' + plain(lam, 4) + '^' + k + '/' + k + '! = ' + fmt(pmf, 10));
        out.push('P(X ≤ ' + k + ') = ' + fmt(cdf, 10));
        out.push('P(X > ' + k + ') = ' + fmt(1 - cdf, 10));
        out.push(sep('Summary'));
        out.push('Mean = λ = ' + fmt(lam, 6));
        out.push('Variance = λ = ' + fmt(lam, 6));
        out.push('Standard deviation = √λ = ' + fmt(Math.sqrt(lam), 6));
        out.push('Mode = ' + Math.floor(lam));
        out.push(sep('Nearby values'));
        for (let i = Math.max(0, k - 3); i <= k + 3; i++) out.push('  P(X = ' + i + ') = ' + fmt(pmfAt(i), 10));
        out.push(sep('Interpretation'));
        out.push('Poisson counts rare events in a fixed interval when the rate is λ and events are independent.');
        out.push('Approximates binomial with n large and p small when λ = n·p.');
        return out.join('\n');
      }
      const mu = num(v.mu, 0);
      const sigma = num(v.sigma, 0);
      const x = num(v.k, 0);
      out.push('μ = ' + plain(mu, 6) + ', σ = ' + plain(sigma, 6) + ', x = ' + plain(x, 6));
      if (sigma <= 0) {
        out.push('');
        out.push('Guard: the standard deviation must be positive.');
        return out.join('\n');
      }
      const z = (x - mu) / sigma;
      out.push(sep('Probability'));
      out.push('z = (x − μ)/σ = (' + plain(x, 4) + ' − ' + plain(mu, 4) + ')/' + plain(sigma, 4) + ' = ' + fmt(z, 8));
      out.push('Density φ(z) = ' + fmt(normalPdf(z), 10));
      out.push('P(X ≤ ' + plain(x, 4) + ') = ' + fmt(normalCdf(z), 10));
      out.push('P(X > ' + plain(x, 4) + ') = ' + fmt(1 - normalCdf(z), 10));
      out.push('P(|X − μ| ≤ |x − μ|) = ' + fmt(2 * normalCdf(Math.abs(z)) - 1, 10));
      out.push(sep('Summary'));
      out.push('Mean = ' + plain(mu, 6) + ', variance = ' + plain(sigma * sigma, 6) + ', standard deviation = ' + plain(sigma, 6));
      out.push('Median = mode = mean = ' + plain(mu, 6));
      out.push('68% interval: ' + plain(mu - sigma, 4) + ' to ' + plain(mu + sigma, 4));
      out.push('95% interval: ' + plain(mu - 1.96 * sigma, 4) + ' to ' + plain(mu + 1.96 * sigma, 4));
      out.push('99.7% interval: ' + plain(mu - 3 * sigma, 4) + ' to ' + plain(mu + 3 * sigma, 4));
      out.push(sep('Quantiles'));
      out.push('At z = 1: P = ' + fmt(normalCdf(1), 8) + ', at z = 1.96: P = ' + fmt(normalCdf(1.96), 8) + ', at z = 2.58: P = ' + fmt(normalCdf(2.58), 8));
      out.push(sep('Interpretation'));
      out.push('About ' + pct(normalCdf(z), 2) + ' of the distribution lies at or below ' + plain(x, 4) + '.');
      out.push('The value ' + plain(x, 4) + ' is ' + fmt(Math.abs(z), 4) + ' standard deviations ' + (z >= 0 ? 'above' : 'below') + ' the mean.');
      return out.join('\n');
    }
  });

  /* ================= 38. Proportion ================= */
  add({
    id: 'proportion-calculator',
    name: 'Proportion Calculator',
    group: 'Advanced Math Operations',
    desc: 'Solve a/b = c/d for any missing term with cross-multiplication steps.',
    fields: [nf('a', 'a', 3), nf('b', 'b', 4), nf('c', 'c', 15), nf('d', 'd', 20), sf('solve', 'Solve for', ['a', 'b', 'c', 'd'], 'd')],
    run(v) {
      const vals = { a: num(v.a, 0), b: num(v.b, 0), c: num(v.c, 0), d: num(v.d, 0) };
      const target = String(v.solve || 'd');
      const out = ['Proportion Calculator', 'a / b = c / d  →  a·d = b·c', sep('Input')];
      out.push('a = ' + plain(vals.a, 8) + ', b = ' + plain(vals.b, 8) + ', c = ' + plain(vals.c, 8) + ', d = ' + plain(vals.d, 8));
      out.push('Solving for: ' + target);
      const known = ['a', 'b', 'c', 'd'].filter((x) => x !== target);
      if (known.some((x) => Math.abs(vals[x]) < 1e-15)) {
        out.push('');
        out.push('Guard: ' + known.filter((x) => Math.abs(vals[x]) < 1e-15).join(', ') + ' is zero, so the proportion would divide by zero.');
        out.push('Give the three known values as non-zero numbers.');
        return out.join('\n');
      }
      const res = {};
      if (target === 'd') res.d = (vals.b * vals.c) / vals.a;
      else if (target === 'c') res.c = (vals.a * vals.d) / vals.b;
      else if (target === 'a') res.a = (vals.b * vals.c) / vals.d;
      else res.b = (vals.a * vals.d) / vals.c;
      const val = res[target];
      out.push(sep('Worked steps'));
      const lhs = target === 'a' || target === 'd' ? 'left' : 'right';
      out.push('Cross-multiply: ' + target + ' · (partner of ' + target + ') = (product of the other pair)');
      if (target === 'd') out.push('a·d = b·c  →  d = (b·c)/a = (' + plain(vals.b, 4) + ' × ' + plain(vals.c, 4) + ') / ' + plain(vals.a, 4));
      if (target === 'c') out.push('a·d = b·c  →  c = (a·d)/b = (' + plain(vals.a, 4) + ' × ' + plain(vals.d, 4) + ') / ' + plain(vals.b, 4));
      if (target === 'a') out.push('a·d = b·c  →  a = (b·c)/d = (' + plain(vals.b, 4) + ' × ' + plain(vals.c, 4) + ') / ' + plain(vals.d, 4));
      if (target === 'b') out.push('a·d = b·c  →  b = (a·d)/c = (' + plain(vals.a, 4) + ' × ' + plain(vals.d, 4) + ') / ' + plain(vals.c, 4));
      out.push(sep('Result'));
      out.push(target + ' = ' + plain(val, 10));
      const full = { a: vals.a, b: vals.b, c: vals.c, d: vals.d };
      full[target] = val;
      out.push(sep('Verification'));
      out.push('Left side a/b = ' + plain(full.a, 8) + ' / ' + plain(full.b, 8) + ' = ' + plain(safeDiv(full.a, full.b, 0), 10));
      out.push('Right side c/d = ' + plain(full.c, 8) + ' / ' + plain(full.d, 8) + ' = ' + plain(safeDiv(full.c, full.d, 0), 10));
      out.push('Cross products: a·d = ' + plain(full.a * full.d, 10) + ', b·c = ' + plain(full.b * full.c, 10));
      out.push(sep('Ratio reading'));
      const k = safeDiv(full.c, full.a, 0);
      out.push('Scale factor from the left pair to the right pair: c/a = ' + plain(k, 8));
      out.push('If a = ' + plain(full.a, 4) + ' then c = ' + plain(full.a * k, 6) + '; if b = ' + plain(full.b, 4) + ' then d = ' + plain(full.b * k, 6) + '.');
      out.push('Unit rate a/b = ' + plain(safeDiv(full.a, full.b, 0), 8) + ', and c/d = ' + plain(safeDiv(full.c, full.d, 0), 8) + ' (equal, as a proportion requires).');
      const allInt = ['a', 'b', 'c', 'd'].every((x) => Number.isInteger(full[x]));
      out.push(allInt ? 'All four terms are whole numbers, so the proportion is exact in integers.' : 'Some terms are fractional; multiply all four by a common denominator if whole numbers are preferred.');
      out.push(lhs === 'left' ? 'The unknown sits on the left, so the ratio a/b is being scaled to match c/d.' : 'The unknown sits on the right, so a/b determines the missing partner.');
      return out.join('\n');
    }
  });

  /* ================= 39. Quadratic formula ================= */
  add({
    id: 'quadratic-formula-calculator',
    name: 'Quadratic Formula Calculator',
    group: 'Advanced Math Operations',
    desc: 'Solve ax² + bx + c = 0 with the discriminant, vertex and factored form.',
    fields: [nf('a', 'Coefficient a', 1), nf('b', 'Coefficient b', -3), nf('c', 'Constant c', 2)],
    run(v) {
      const a = num(v.a, 0);
      const b = num(v.b, 0);
      const c = num(v.c, 0);
      const out = ['Quadratic Formula', 'For ax² + bx + c = 0: x = (−b ± √(b² − 4ac)) / 2a', sep('Input')];
      out.push('a = ' + plain(a, 8) + ', b = ' + plain(b, 8) + ', c = ' + plain(c, 8));
      if (Math.abs(a) < 1e-15) {
        out.push('');
        out.push('Guard: a = 0 makes this linear, not quadratic.');
        if (Math.abs(b) < 1e-15) {
          out.push(Math.abs(c) < 1e-15 ? 'Every x solves 0 = 0.' : 'No x solves ' + plain(c, 6) + ' = 0.');
        } else {
          out.push('Linear solution: x = −c/b = ' + plain(-c / b, 10));
        }
        return out.join('\n');
      }
      const disc = b * b - 4 * a * c;
      const denom = 2 * a;
      const sqrtD = disc >= 0 ? Math.sqrt(disc) : Math.sqrt(-disc);
      out.push('Equation: ' + pStr([c, b, a]) + ' = 0');
      out.push(sep('Discriminant'));
      out.push('Δ = b² − 4ac = (' + plain(b, 4) + ')² − 4×' + plain(a, 4) + '×' + plain(c, 4) + ' = ' + plain(disc, 8));
      out.push('Nature: ' + (disc > 1e-12 ? 'two distinct real roots' : Math.abs(disc) <= 1e-12 ? 'one repeated real root' : 'two complex conjugate roots'));
      out.push(sep('Roots'));
      if (disc >= 0) {
        const r1 = (-b + sqrtD) / denom;
        const r2 = (-b - sqrtD) / denom;
        out.push('x₁ = (−(' + plain(b, 4) + ') + √' + plain(disc, 6) + ') / (2×' + plain(a, 4) + ') = ' + plain(r1, 10));
        out.push('x₂ = (−(' + plain(b, 4) + ') − √' + plain(disc, 6) + ') / (2×' + plain(a, 4) + ') = ' + plain(r2, 10));
        out.push('Sum of roots = −b/a = ' + plain(-b / a, 8) + ' (check: ' + plain(r1 + r2, 8) + ')');
        out.push('Product of roots = c/a = ' + plain(c / a, 8) + ' (check: ' + plain(r1 * r2, 8) + ')');
        if (Math.abs(disc) < 1e-12) out.push('A repeated root means the parabola touches the x-axis at x = ' + plain(r1, 8) + '.');
      } else {
        const re = -b / denom;
        const im = sqrtD / Math.abs(denom);
        out.push('x₁ = ' + plain(re, 8) + ' + ' + plain(im, 8) + 'i');
        out.push('x₂ = ' + plain(re, 8) + ' − ' + plain(im, 8) + 'i');
        out.push('Complex roots come in conjugate pairs because the coefficients are real.');
      }
      out.push(sep('Vertex form'));
      const h = -b / denom;
      const k = c - (b * b) / (4 * a);
      out.push('Vertex: (' + plain(h, 8) + ', ' + plain(k, 8) + ')');
      out.push('Vertex form: y = ' + plain(a, 6) + '(x − ' + plain(h, 6) + ')² + ' + plain(k, 6));
      out.push('Axis of symmetry: x = ' + plain(h, 8));
      out.push('Range: ' + (a > 0 ? 'y ≥ ' + plain(k, 6) : 'y ≤ ' + plain(k, 6)));
      out.push('The parabola opens ' + (a > 0 ? 'upward' : 'downward') + '.');
      out.push(sep('Other features'));
      out.push('y-intercept: (0, ' + plain(c, 8) + ')');
      out.push('Discriminant sign tells the number of x-intercepts: ' + (disc > 0 ? 2 : disc === 0 ? 1 : 0) + ' here.');
      out.push('Leading coefficient magnitude ' + plain(Math.abs(a), 6) + ' controls how narrow the parabola looks.');
      if (disc >= 0 && Number.isInteger(a) && Number.isInteger(b) && Number.isInteger(c) && Math.abs(disc - Math.round(Math.sqrt(disc)) ** 2) < 1e-9) {
        out.push(sep('Factored form'));
        const r1 = (-b + Math.sqrt(disc)) / denom;
        const r2 = (-b - Math.sqrt(disc)) / denom;
        out.push('y = ' + plain(a, 4) + '(x − ' + plain(r1, 6) + ')(x − ' + plain(r2, 6) + ')');
      }
      out.push(sep('Check'));
      if (disc >= 0) {
        const r1 = (-b + sqrtD) / denom;
        out.push('Plugging x₁ back in: ' + plain(a * r1 * r1 + b * r1 + c, 10) + ' (should be 0)');
      } else {
        out.push('Complex roots still satisfy the sum −b/a and product c/a relations above.');
      }
      return out.join('\n');
    }
  });

  /* ================= 40. Ring and field ================= */
  add({
    id: 'ring-and-field-calculator',
    name: 'Ring and Field Calculator',
    group: 'Advanced Math Operations',
    desc: 'Inspect Z_n: units, zero divisors, idempotents and whether it is a field.',
    fields: [nf('n', 'Modulus n', 7)],
    run(v) {
      const n = Math.floor(num(v.n, 2));
      const out = ['Ring and Field Analysis: Z' + n, sep('Input')];
      out.push('n = ' + n);
      if (n < 2 || n > 10000) {
        out.push('');
        out.push('Guard: enter a modulus from 2 to 10000.');
        return out.join('\n');
      }
      const f = factorize(n);
      const prime = isPrime(n);
      const phi = totient(n);
      out.push('n = ' + factStr(f) + (prime ? ' (prime)' : ' (composite)'));
      out.push(sep('Ring structure'));
      out.push('Z' + n + ' = {0, 1, …, ' + (n - 1) + '} with addition and multiplication mod ' + n + '.');
      out.push('It is always a commutative ring with 1, and its characteristic is ' + n + '.');
      out.push('Additive group is cyclic of order ' + n + ' (isomorphic to Z/' + n + 'Z).');
      out.push(sep('Field test'));
      out.push('Z_n is a field exactly when n is prime; here n = ' + n + '.');
      out.push(prime ? n + ' is prime, so every non-zero element is a unit: Z' + n + ' is a finite field F' + n + '.' : n + ' = ' + factStr(f) + ' is composite, so Z' + n + ' is a ring with zero divisors and not a field.');
      out.push(sep('Units'));
      const units = [];
      for (let k = 1; k < n; k++) if (gcd(k, n) === 1) units.push(k);
      out.push('Units (invertible elements): ' + units.length + ', namely ' + units.slice(0, 30).join(', ') + (units.length > 30 ? ' …' : ''));
      out.push('Unit group has order φ(' + n + ') = ' + phi + '.');
      out.push(sep('Zero divisors'));
      const zd = [];
      for (let a = 1; a < n; a++) {
        for (let b = 1; b < n; b++) {
          if ((a * b) % n === 0) { zd.push(a); break; }
        }
      }
      out.push(zd.length ? 'Zero divisors (' + zd.length + '): ' + zd.slice(0, 20).join(', ') + (zd.length > 20 ? ' …' : '') : 'None, because every non-zero element is a unit.');
      const nonUnits = n - 1 - units.length;
      out.push('Elements other than 0 that are not units: ' + (nonUnits ? nonUnits + ', namely ' + Array.from({ length: n - 1 }, (_, i) => i + 1).filter((x) => gcd(x, n) !== 1).slice(0, 20).join(', ') : 'none (every non-zero element is invertible)'));
      out.push(sep('Idempotents and nilpotents'));
      const idem = [];
      const nil = [];
      for (let a = 0; a < n; a++) {
        if ((a * a) % n === a) idem.push(a);
      }
      for (let a = 1; a < n; a++) {
        let p = a;
        let hit = false;
        for (let k = 1; k <= 12 && !hit; k++) { p = (p * a) % n; if (p === 0) hit = true; }
        if (hit) nil.push(a);
      }
      out.push('Idempotents (a² ≡ a): ' + idem.join(', '));
      out.push('Nilpotent elements: ' + (nil.length ? nil.join(', ') : 'none'));
      out.push(sep('Inverses'));
      if (n <= 17) {
        units.forEach((u) => out.push('  ' + u + '⁻¹ = ' + modInverse(u, n) + '  (' + u + ' × ' + modInverse(u, n) + ' = ' + u * modInverse(u, n) + ' ≡ 1)'));
      } else {
        out.push('First few: ' + units.slice(0, 6).map((u) => u + '⁻¹=' + modInverse(u, n)).join(', '));
      }
      out.push(sep('Subring and ideal notes'));
      out.push('Every additive subgroup of Z' + n + ' is an ideal because the ring is commutative, so the ideals correspond to divisors of ' + n + '.');
      out.push('Divisors of ' + n + ' (ideal sizes): ' + divisors(n).join(', '));
      out.push(prime ? 'Prime order means the only ideals are {0} and the whole ring, so Z' + n + ' is a simple ring.' : 'Proper ideals exist because ' + n + ' has a factor other than 1 and itself.');
      out.push('Notation: Z' + n + ' is the same ring as Z/' + n + 'Z.');
      return out.join('\n');
    }
  });

  /* ---------- rounding helpers ---------- */
  const pow10 = (d) => Math.pow(10, d);
  const roundHalfUp = (x, d) => {
    const f = pow10(d);
    return (x < 0 ? -1 : 1) * Math.round(Math.abs(x) * f) / f;
  };
  const roundHalfEven = (x, d) => {
    const f = pow10(d);
    const a = Math.abs(x);
    const scaled = a * f;
    const lower = Math.floor(scaled);
    const frac = scaled - lower;
    let r;
    if (Math.abs(frac - 0.5) < 1e-9) r = lower % 2 === 0 ? lower : lower + 1;
    else r = Math.round(scaled);
    return (x < 0 ? -1 : 1) * r / f;
  };
  const roundHalfDown = (x, d) => {
    const f = pow10(d);
    const a = Math.abs(x);
    const scaled = a * f;
    const lower = Math.floor(scaled);
    const frac = scaled - lower;
    const r = Math.abs(frac - 0.5) < 1e-9 ? lower : Math.round(scaled);
    return (x < 0 ? -1 : 1) * r / f;
  };
  const sigCount = (raw) => {
    let s = String(raw == null ? '' : raw).trim().replace(/^[+-]/, '');
    if (!s) return 0;
    const hadDecimal = s.includes('.');
    s = s.split(/[eE]/)[0].replace(/\./g, '').replace(/^0+/, '');
    if (!s) return 0;
    if (!hadDecimal) s = s.replace(/0+$/, '');
    return s.length;
  };
  const toSigFigs = (x, n) => {
    if (!Number.isFinite(x) || x === 0) return 0;
    const d = n - 1 - Math.floor(Math.log10(Math.abs(x)));
    const f = pow10(d);
    if (!Number.isFinite(f) || f === 0 || Math.abs(x * f) > 1e300) return x;
    return (x < 0 ? -1 : 1) * Math.round(Math.abs(x) * f) / f;
  };

  /* ================= 41. Rounding ================= */
  add({
    id: 'rounding-calculator',
    name: 'Rounding Calculator',
    group: 'Advanced Math Operations',
    desc: 'Round a number by half-up, half-even, ceiling, floor or truncation and compare the results.',
    fields: [nf('value', 'Number to round', 3.14159), nf('decimals', 'Decimal places', 2), sf('mode', 'Rounding rule', [['half-up', 'Half up (standard)'], ['half-even', 'Half to even (banker’s)'], ['half-down', 'Half down'], ['ceil', 'Ceiling (always up)'], ['floor', 'Floor (always down)'], ['trunc', 'Truncate (towards zero)']], 'half-up')],
    run(v) {
      const x = num(v.value, 0);
      const d = clamp(Math.floor(num(v.decimals, 2)), 0, 12);
      const mode = String(v.mode || 'half-up');
      const out = ['Rounding Calculator', sep('Input')];
      out.push('Number = ' + plain(x, 12));
      out.push('Decimal places = ' + d);
      out.push('Rule = ' + mode);
      const f = pow10(d);
      const scaled = x * f;
      let res;
      if (mode === 'half-up') res = roundHalfUp(x, d);
      else if (mode === 'half-even') res = roundHalfEven(x, d);
      else if (mode === 'half-down') res = roundHalfDown(x, d);
      else if (mode === 'ceil') res = Math.ceil(scaled) / f;
      else if (mode === 'floor') res = Math.floor(scaled) / f;
      else res = (x < 0 ? -1 : 1) * Math.floor(Math.abs(scaled)) / f;
      out.push(sep('Result'));
      out.push('Rounded value = ' + plain(res, 12));
      if (d === 0) out.push('As a whole number: ' + plain(res, 0));
      out.push('Change from the original: ' + plain(res - x, 12));
      out.push(sep('Worked steps'));
      out.push('1. Shift by ' + d + ' decimal place' + (d === 1 ? '' : 's') + ': ' + plain(x, 10) + ' × 10^' + d + ' = ' + plain(scaled, 10));
      const lower = Math.floor(scaled);
      const upper = Math.ceil(scaled);
      out.push('2. Neighbouring integers around that value: ' + plain(lower, 10) + ' and ' + plain(upper, 10));
      out.push('3. Fractional part = ' + plain(scaled - lower, 10) + ' → the rule picks ' + plain(res * f, 10));
      out.push('4. Shift back: ' + plain(res * f, 10) + ' / 10^' + d + ' = ' + plain(res, 12));
      out.push(sep('All rules compared'));
      const table = [
        ['half-up', roundHalfUp(x, d)],
        ['half-even', roundHalfEven(x, d)],
        ['half-down', roundHalfDown(x, d)],
        ['ceil', Math.ceil(scaled) / f],
        ['floor', Math.floor(scaled) / f],
        ['truncate', (x < 0 ? -1 : 1) * Math.floor(Math.abs(scaled)) / f]
      ];
      table.forEach((row) => out.push('  ' + pad(row[0], 12) + plain(row[1], 12)));
      out.push(sep('Other units'));
      [0, 1, 2, 3].forEach((k) => out.push('  ' + k + ' decimal place' + (k === 1 ? '' : 's') + ': ' + plain(roundHalfUp(x, k), 12)));
      [10, 100, 1000].forEach((u) => out.push('  nearest ' + u + ': ' + plain(Math.round(x / u) * u, 6)));
      out.push(sep('Notes'));
      out.push('Half-up rounds a tie away from zero, which is the everyday school rule.');
      out.push('Half-even sends a tie to the even digit, which removes drift in long sums.');
      out.push('Truncate and floor differ for negative numbers: -2.7 floors to -3 but truncates to -2.');
      out.push(x === res ? 'The number already sat exactly on the grid, so nothing changed.' : 'The number moved by ' + plain(Math.abs(res - x), 12) + '.');
      return out.join('\n');
    }
  });

  /* ================= 42. Scientific notation ================= */
  add({
    id: 'scientific-notation-calculator',
    name: 'Scientific Notation Calculator',
    group: 'Advanced Math Operations',
    desc: 'Add, subtract, multiply or divide numbers in scientific notation with normalised output.',
    fields: [tf('v1', 'First number', '6.02e23'), sf('op', 'Operation', [['*', 'Multiply'], ['/', 'Divide'], ['+', 'Add'], ['-', 'Subtract']], '*'), tf('v2', 'Second number', '1.5e-3')],
    run(v) {
      const A = parseFloat(String(v.v1).replace(/,/g, ''));
      const B = parseFloat(String(v.v2).replace(/,/g, ''));
      const op = String(v.op || '*');
      const out = ['Scientific Notation Calculator', sep('Input')];
      if (!Number.isFinite(A) || !Number.isFinite(B)) {
        out.push('Both entries must be numbers such as 6.02e23 or 0.00045.');
        out.push('Read: first value "' + String(v.v1) + '", second value "' + String(v.v2) + '".');
        return out.join('\n');
      }
      const sci = (x, digits = 6) => {
        if (x === 0) return '0';
        const e = Math.floor(Math.log10(Math.abs(x)));
        const m = x / Math.pow(10, e);
        return plain(m, digits) + ' × 10^' + e;
      };
      out.push('First number: ' + plain(A, 12) + ' = ' + sci(A));
      out.push('Second number: ' + plain(B, 12) + ' = ' + sci(B));
      out.push('Operation: ' + (op === '*' ? 'multiply' : op === '/' ? 'divide' : op === '+' ? 'add' : 'subtract'));
      if (op === '/' && B === 0) {
        out.push('');
        out.push('Guard: division by zero has no value.');
        out.push('Change the second number to something non-zero.');
        return out.join('\n');
      }
      const R = op === '*' ? A * B : op === '/' ? A / B : op === '+' ? A + B : A - B;
      if (!Number.isFinite(R)) {
        out.push('');
        out.push('Guard: the result overflows the range of double precision.');
        out.push('Scale one of the inputs down and try again.');
        return out.join('\n');
      }
      const eA = A === 0 ? 0 : Math.floor(Math.log10(Math.abs(A)));
      const eB = B === 0 ? 0 : Math.floor(Math.log10(Math.abs(B)));
      const mA = A === 0 ? 0 : A / Math.pow(10, eA);
      const mB = B === 0 ? 0 : B / Math.pow(10, eB);
      out.push(sep('Result'));
      out.push('= ' + plain(R, 12));
      out.push('Scientific notation: ' + sci(R, 8));
      const engExp = R === 0 ? 0 : Math.floor(Math.floor(Math.log10(Math.abs(R))) / 3) * 3;
      out.push('Engineering style (exponent a multiple of 3): ' + (R === 0 ? '0' : plain(R / Math.pow(10, engExp), 6) + ' × 10^' + engExp));
      out.push('Exponent: ' + (R === 0 ? 0 : Math.floor(Math.log10(Math.abs(R)))));
      out.push('Order of magnitude: ' + (R === 0 ? 'zero' : '10^' + Math.floor(Math.log10(Math.abs(R)))));
      out.push(sep('Worked steps'));
      if (op === '*' || op === '/') {
        out.push('Mantissas: ' + plain(mA, 6) + (op === '*' ? ' × ' : ' ÷ ') + plain(mB, 6) + ' = ' + plain(op === '*' ? mA * mB : mA / mB, 8));
        out.push('Exponents: ' + eA + (op === '*' ? ' + ' : ' − ') + eB + ' = ' + (op === '*' ? eA + eB : eA - eB));
        out.push('Combine: ' + sci(R, 8));
        if (op === '*' && Math.abs(mA * mB) >= 10) out.push('The mantissa came out at or above 10, so one factor of 10 moves into the exponent.');
      } else {
        const common = Math.max(eA, eB);
        out.push('Match exponents at 10^' + common + ': first = ' + plain(A / Math.pow(10, common), 8) + ', second = ' + plain(B / Math.pow(10, common), 8));
        out.push('Add or subtract the matched mantissas, then renormalise to a mantissa in [1, 10).');
        out.push('Result before normalising: ' + plain((A + (op === '+' ? B : -B)) / Math.pow(10, common), 8) + ' × 10^' + common);
        out.push('Normalised: ' + sci(R, 8));
      }
      out.push(sep('Precision notes'));
      out.push('Significant figures in the first entry: ' + sigCount(v.v1));
      out.push('Significant figures in the second entry: ' + sigCount(v.v2));
      out.push('A product or quotient keeps the smaller count: ' + Math.min(sigCount(v.v1), sigCount(v.v2)) + ' significant figures.');
      out.push('A sum keeps the smaller number of decimal places, not significant figures.');
      out.push(sep('Sanity checks'));
      out.push('Result divided by the first number = ' + plain(safeDiv(R, A, 0), 10) + (op === '*' ? ' (should equal the second number)' : op === '/' ? ' (should equal 1 divided by the second number)' : ''));
      out.push('Result as a plain decimal: ' + (Math.abs(R) >= 1e-6 && Math.abs(R) < 1e21 ? plain(R, 12) : 'too small or too large to read comfortably'));
      out.push('Result is ' + (R > 0 ? 'positive' : R < 0 ? 'negative' : 'zero') + '.');
      return out.join('\n');
    }
  });

  /* ================= 43. Set theory ================= */
  add({
    id: 'set-theory-calculator',
    name: 'Set Theory Calculator',
    group: 'Advanced Math Operations',
    desc: 'Union, intersection, difference, symmetric difference and Cartesian size for two sets.',
    fields: [tf('setA', 'Set A (comma separated)', '1, 2, 3, 4'), tf('setB', 'Set B (comma separated)', '3, 4, 5')],
    run(v) {
      const listA = dedupe(itemsList(v.setA));
      const listB = dedupe(itemsList(v.setB));
      const cmp = (a, b) => {
        const na = parseFloat(a);
        const nb = parseFloat(b);
        if (Number.isFinite(na) && Number.isFinite(nb) && String(na) === String(parseFloat(a))) return na - nb || String(a).localeCompare(String(b));
        return String(a).localeCompare(String(b));
      };
      const A = listA.slice().sort(cmp);
      const B = listB.slice().sort(cmp);
      const out = ['Set Theory Calculator', sep('Input sets')];
      out.push('A = {' + A.join(', ') + '}   |A| = ' + A.length);
      out.push('B = {' + B.join(', ') + '}   |B| = ' + B.length);
      if (!A.length && !B.length) {
        out.push('');
        out.push('Both sets are empty. Enter values separated by commas, for example 1, 2, 3.');
        return out.join('\n');
      }
      const inA = (x) => A.includes(x);
      const inB = (x) => B.includes(x);
      const union = dedupe(A.concat(B)).sort(cmp);
      const inter = A.filter(inB).sort(cmp);
      const onlyA = A.filter((x) => !inB(x)).sort(cmp);
      const onlyB = B.filter((x) => !inA(x)).sort(cmp);
      const sym = onlyA.concat(onlyB).sort(cmp);
      const out2 = [];
      out2.push(sep('Derived sets'));
      out2.push('A ∪ B = {' + union.join(', ') + '}   size ' + union.length);
      out2.push('A ∩ B = {' + (inter.length ? inter.join(', ') : '∅') + '}   size ' + inter.length);
      out2.push('A ∖ B = {' + (onlyA.length ? onlyA.join(', ') : '∅') + '}   size ' + onlyA.length);
      out2.push('B ∖ A = {' + (onlyB.length ? onlyB.join(', ') : '∅') + '}   size ' + onlyB.length);
      out2.push('A △ B = {' + (sym.length ? sym.join(', ') : '∅') + '}   size ' + sym.length);
      out2.push(sep('Relations'));
      out2.push('A ⊆ B: ' + (onlyA.length === 0 ? 'yes, every element of A is in B' : 'no, A has ' + onlyA.length + ' element(s) outside B'));
      out2.push('B ⊆ A: ' + (onlyB.length === 0 ? 'yes' : 'no, B has ' + onlyB.length + ' element(s) outside A'));
      out2.push('Equal sets: ' + (onlyA.length === 0 && onlyB.length === 0 ? 'yes' : 'no'));
      out2.push('Disjoint (no common element): ' + (inter.length === 0 ? 'yes' : 'no, they share ' + inter.length));
      out2.push(sep('Counting checks'));
      out2.push('Inclusion–exclusion: |A ∪ B| = |A| + |B| − |A ∩ B| = ' + A.length + ' + ' + B.length + ' − ' + inter.length + ' = ' + union.length + ' ✓');
      out2.push('Symmetric difference identity: |A △ B| = |A ∪ B| − |A ∩ B| = ' + union.length + ' − ' + inter.length + ' = ' + sym.length + ' ✓');
      out2.push('Jaccard similarity |A∩B|/|A∪B| = ' + plain(safeDiv(inter.length, union.length, 0), 8));
      out2.push('Overlap coefficient |A∩B|/min(|A|,|B|) = ' + plain(safeDiv(inter.length, Math.min(A.length, B.length), 0), 8));
      out2.push(sep('Power sets and products'));
      if (union.length <= 25) {
        out2.push('|P(A)| = 2^' + A.length + ' = ' + Math.pow(2, A.length));
        out2.push('|P(B)| = 2^' + B.length + ' = ' + Math.pow(2, B.length));
        out2.push('|A × B| = ' + A.length + ' × ' + B.length + ' = ' + A.length * B.length);
        out2.push('Number of relations from A to B = 2^(|A|×|B|) = 2^' + A.length * B.length + ' (a very large number)');
      } else {
        out2.push('Power-set counts skipped above 25 elements because the numbers grow impractical.');
      }
      out2.push(sep('Membership table'));
      const rows = union.slice(0, 20);
      out2.push('  ' + pad('element', 10) + pad('in A', 6) + 'in B');
      rows.forEach((x) => out2.push('  ' + pad(x, 10) + pad(inA(x) ? 'yes' : 'no', 6) + (inB(x) ? 'yes' : 'no')));
      if (union.length > 20) out2.push('  … ' + (union.length - 20) + ' more elements');
      out2.push('Set braces and commas are optional; duplicate entries are removed automatically.');
      return out.concat(out2).join('\n');
    }
  });

  /* ================= 44. Significant figures ================= */
  add({
    id: 'significant-figures-calculator',
    name: 'Significant Figures Calculator',
    group: 'Advanced Math Operations',
    desc: 'Count significant figures in a measurement and round it to a chosen precision.',
    fields: [tf('value', 'Measurement', '0.004560'), nf('sf', 'Round to this many significant figures', 3)],
    run(v) {
      const raw = String(v.value == null ? '' : v.value).trim();
      const x = parseFloat(raw.replace(/,/g, ''));
      const want = clamp(Math.floor(num(v.sf, 3)), 1, 15);
      const out = ['Significant Figures', sep('Input')];
      out.push('Measurement as written: "' + raw + '"');
      if (!Number.isFinite(x)) {
        out.push('');
        out.push('Guard: that is not a number. Try 0.004560 or 1.23e5.');
        return out.join('\n');
      }
      const count = sigCount(raw);
      out.push('Numeric value: ' + plain(x, 12));
      out.push('Significant figures in the written form: ' + count);
      out.push(sep('Counting rules applied'));
      const mantissa = raw.split(/[eE]/)[0].replace(/^[+-]/, '');
      if (/^0*\./.test(mantissa) || /^\./.test(mantissa)) out.push('  Leading zeros after the decimal point are placeholders, not significant.');
      if (/0+$/.test(mantissa.replace('.', '')) && !mantissa.includes('.')) out.push('  Trailing zeros with no decimal point are ambiguous, so they are treated as placeholders here.');
      if (mantissa.includes('.') && /0$/.test(mantissa)) out.push('  Trailing zeros after a decimal point are significant because they were written explicitly.');
      if (/[eE]/.test(raw)) out.push('  In scientific notation only the mantissa digits count.');
      out.push('  Any non-zero digit is always significant.');
      out.push(sep('Rounded value'));
      const rounded = toSigFigs(x, want);
      out.push('To ' + want + ' significant figure' + (want === 1 ? '' : 's') + ': ' + plain(rounded, 12));
      if (rounded !== 0) {
        const e = Math.floor(Math.log10(Math.abs(rounded)));
        out.push('Scientific notation: ' + plain(rounded / Math.pow(10, e), 8) + ' × 10^' + e);
        out.push('Place value of the last significant digit: ' + plain(Math.pow(10, e - want + 1), 12));
      }
      out.push(sep('Uncertainty'));
      if (rounded !== 0) {
        const e = Math.floor(Math.log10(Math.abs(rounded)));
        const unit = Math.pow(10, e - want + 1);
        out.push('Reported as ' + plain(rounded, 12) + ' ± ' + plain(unit / 2, 12) + ' (half of the last place)');
        out.push('Relative uncertainty ≈ ' + pct(safeDiv(unit / 2, Math.abs(rounded), 0), 4));
      }
      out.push(sep('Nearby precisions'));
      for (let k = 1; k <= Math.min(6, Math.max(3, want + 1)); k++) {
        out.push('  ' + k + ' s.f.: ' + plain(toSigFigs(x, k), 12));
      }
      out.push(sep('Arithmetic guidance'));
      out.push('Multiplication and division keep the smallest number of significant figures among the inputs.');
      out.push('Addition and subtraction keep the smallest number of decimal places instead.');
      out.push('Rounding once at the end avoids double-rounding errors.');
      out.push(count === want ? 'The written measurement already has exactly ' + want + ' significant figures.' : 'The written measurement has ' + count + ' significant figures; rounding to ' + want + ' changes its precision.');
      return out.join('\n');
    }
  });

  /* ================= 45. Sliding puzzle ================= */
  add({
    id: 'sliding-puzzle',
    name: 'Sliding Puzzle',
    group: 'Advanced Math Operations',
    desc: 'Check whether a sliding puzzle is solvable and find a shortest move sequence.',
    fields: [af('board', 'Board rows (0 is the blank)', '1 2 3\n4 5 6\n7 0 8')],
    run(v) {
      const nums = String(v.board == null ? '' : v.board).replace(/[^0-9.\-]+/g, ' ').trim().split(/\s+/).filter(Boolean).map(Number).filter((x) => Number.isFinite(x));
      const out = ['Sliding Puzzle', sep('Board')];
      if (!nums.length) {
        out.push('No tiles found. Enter rows such as "1 2 3 / 4 5 6 / 7 0 8".');
        return out.join('\n');
      }
      const tiles = nums.map((x) => Math.trunc(x));
      const size = Math.round(Math.sqrt(tiles.length));
      if (size * size !== tiles.length || size < 2 || size > 4) {
        out.push('The board must be a square of 2×2, 3×3 or 4×4. Found ' + tiles.length + ' entries.');
        return out.join('\n');
      }
      const expected = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
      const sorted = tiles.slice().sort((a, b) => a - b);
      if (sorted.some((x, i) => x !== i)) {
        out.push('The tiles must be 0 to ' + (size * size - 1) + ' each exactly once.');
        out.push('Received: ' + tiles.join(', '));
        return out.join('\n');
      }
      const grid = [];
      for (let r = 0; r < size; r++) grid.push(tiles.slice(r * size, (r + 1) * size));
      grid.forEach((row) => out.push('  ' + row.map((t) => pad(t === 0 ? '·' : t, 3)).join('')));
      // inversions
      const flat = tiles.filter((t) => t !== 0);
      let inv = 0;
      for (let i = 0; i < flat.length; i++) for (let j = i + 1; j < flat.length; j++) if (flat[i] > flat[j]) inv++;
      const blankRowFromBottom = size - Math.floor(tiles.indexOf(0) / size);
      const solvable = size % 2 === 1 ? inv % 2 === 0 : (inv + blankRowFromBottom) % 2 === 1;
      out.push(sep('Solvability'));
      out.push('Inversions among the numbered tiles: ' + inv);
      out.push('Blank row counted from the bottom: ' + blankRowFromBottom);
      if (size % 2 === 1) out.push('Odd width: solvable exactly when the inversion count is even.');
      else out.push('Even width: solvable exactly when inversions + blank row from the bottom is odd.');
      out.push('Solvable: ' + (solvable ? 'yes' : 'no — no sequence of moves can reach the goal'));
      // Manhattan
      let manhattan = 0;
      tiles.forEach((t, idx) => {
        if (t === 0) return;
        const goal = t - 1;
        const r = Math.floor(idx / size);
        const c = idx % size;
        const gr = Math.floor(goal / size);
        const gc = goal % size;
        manhattan += Math.abs(r - gr) + Math.abs(c - gc);
      });
      out.push('Manhattan distance to the goal: ' + manhattan + ' (a lower bound on moves)');
      out.push('Tiles already in place: ' + tiles.filter((t, i) => t !== 0 && t === expected[i]).length + ' of ' + (size * size - 1));
      const solved = tiles.every((t, i) => t === expected[i]);
      out.push(sep('Solve'));
      if (solved) {
        out.push('The board is already in the goal arrangement, so zero moves are needed.');
        out.push('Moves: none');
        return out.join('\n');
      }
      if (!solvable) {
        out.push('No solution exists from this arrangement.');
        out.push('Swap two neighbouring numbered tiles (or move the blank one row) to change the parity and make it solvable.');
        return out.join('\n');
      }
      const key = (arr) => arr.join(',');
      const goalKey = key(expected);
      const startKey = key(tiles);
      const dirs = [[-1, 0, 'up'], [1, 0, 'down'], [0, -1, 'left'], [0, 1, 'right']];
      const prev = new Map();
      prev.set(startKey, null);
      const q = [tiles.slice()];
      let head = 0;
      const limit = 200000;
      const maxDepth = size === 2 ? 12 : size === 3 ? 20 : 24;
      let found = null;
      while (head < q.length && q.length < limit) {
        const cur = q[head++];
        if (key(cur) === goalKey) { found = cur; break; }
        const bIdx = cur.indexOf(0);
        const br = Math.floor(bIdx / size);
        const bc = bIdx % size;
        const depth = (prev.get(key(cur)) || { d: 0 }).d;
        if (depth >= maxDepth) continue;
        dirs.forEach(([dr, dc, name]) => {
          const nr = br + dr;
          const nc = bc + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) return;
          const ni = nr * size + nc;
          const next = cur.slice();
          next[bIdx] = next[ni];
          next[ni] = 0;
          const k = key(next);
          if (prev.has(k)) return;
          prev.set(k, { from: key(cur), d: depth + 1, move: name, arr: next });
          q.push(next);
        });
        if (q.length > limit) break;
      }
      if (!found) {
        out.push('No solution was found within ' + maxDepth + ' moves (search capped at ' + limit + ' positions).');
        out.push('The puzzle is solvable, so more moves are needed than this search allowed.');
        return out.join('\n');
      }
      const moves = [];
      let cursor = key(found);
      while (prev.get(cursor)) {
        const step = prev.get(cursor);
        moves.unshift('move the blank ' + step.move);
        cursor = step.from;
      }
      out.push('Shortest solution length: ' + moves.length + ' move' + (moves.length === 1 ? '' : 's'));
      out.push('Sequence: ' + moves.join(', '));
      out.push(sep('Walkthrough'));
      let walk = tiles.slice();
      const show = (arr, label) => {
        const rows = [];
        for (let r = 0; r < size; r++) rows.push('    ' + arr.slice(r * size, (r + 1) * size).map((t) => (t === 0 ? '·' : t)).join(' '));
        out.push('  ' + label);
        rows.forEach((r) => out.push(r));
      };
      show(walk, 'Start:');
      moves.forEach((m, i) => {
        const b = walk.indexOf(0);
        const r = Math.floor(b / size);
        const c = b % size;
        const [dr, dc] = m.includes('up') ? [-1, 0] : m.includes('down') ? [1, 0] : m.includes('left') ? [0, -1] : [0, 1];
        const ni = (r + dr) * size + (c + dc);
        walk[b] = walk[ni];
        walk[ni] = 0;
        if (moves.length <= 8 || i === moves.length - 1) show(walk, 'Move ' + (i + 1) + ' (' + m.replace('move the blank ', 'blank ') + '):');
      });
      out.push(sep('Checks'));
      out.push('Final board equals the goal: ' + (walk.every((t, i) => t === expected[i]) ? 'yes' : 'no'));
      out.push('Moves found by breadth-first search, so the length is minimal for this board.');
      return out.join('\n');
    }
  });

  /* ================= 46. Stable marriage ================= */
  add({
    id: 'stable-marriage-problem-solver',
    name: 'Stable Marriage Problem Solver',
    group: 'Advanced Math Operations',
    desc: 'Run Gale–Shapley on two preference lists and verify the matching has no blocking pair.',
    fields: [af('men', 'Proposers and their preferences', 'A: 1, 2, 3\nB: 1, 3, 2\nC: 2, 1, 3'), af('women', 'Receivers and their preferences', '1: A, B, C\n2: B, A, C\n3: A, C, B')],
    run(v) {
      const out = ['Stable Marriage (Gale–Shapley)', sep('Preferences')];
      const parsePrefs = (txt, label) => {
        const map = new Map();
        linesList(txt).map((l) => l.trim()).filter(Boolean).forEach((line) => {
          const m = line.match(/^([^:=]+)[:=]\s*(.+)$/);
          if (!m) return;
          map.set(m[1].trim(), m[2].split(/[,\s]+/).map((x) => x.trim()).filter(Boolean));
        });
        if (!map.size) out.push('Could not read the ' + label + ' preferences; use lines like A: 1, 2, 3.');
        return map;
      };
      const men = parsePrefs(v.men, 'proposer');
      const women = parsePrefs(v.women, 'receiver');
      if (!men.size || !women.size) {
        out.push('');
        out.push('Each side needs at least one entry in the form "name: first, second, third".');
        return out.join('\n');
      }
      men.forEach((prefs, name) => out.push('  ' + pad(name, 4) + '→ ' + prefs.join(' > ')));
      out.push('  ' + '-'.repeat(30));
      women.forEach((prefs, name) => out.push('  ' + pad(name, 4) + '→ ' + prefs.join(' > ')));
      const menNames = Array.from(men.keys());
      const womenNames = Array.from(women.keys());
      if (menNames.length !== womenNames.length) {
        out.push('');
        out.push('Guard: this solver needs equal numbers on both sides (' + menNames.length + ' proposers and ' + womenNames.length + ' receivers).');
        return out.join('\n');
      }
      const unknown = [];
      men.forEach((prefs) => prefs.forEach((p) => { if (!women.has(p)) unknown.push(p); }));
      women.forEach((prefs) => prefs.forEach((p) => { if (!men.has(p)) unknown.push(p); }));
      if (unknown.length) {
        out.push('');
        out.push('Guard: these names appear in a preference list but have no list of their own: ' + dedupe(unknown).join(', '));
        return out.join('\n');
      }
      const rankW = new Map();
      women.forEach((prefs, w) => {
        const r = new Map();
        prefs.forEach((m, i) => r.set(m, i));
        rankW.set(w, r);
      });
      const nextChoice = {};
      menNames.forEach((m) => { nextChoice[m] = 0; });
      const engaged = new Map();
      const free = menNames.slice();
      let proposals = 0;
      const log = [];
      while (free.length) {
        const m = free.shift();
        const prefs = men.get(m);
        if (nextChoice[m] >= prefs.length) {
          log.push(m + ' has run out of options and stays unmatched.');
          continue;
        }
        const w = prefs[nextChoice[m]++];
        proposals++;
        if (!engaged.has(w)) {
          engaged.set(w, m);
          log.push(m + ' proposes to ' + w + ': accepted (she was free)');
        } else {
          const cur = engaged.get(w);
          const rank = rankW.get(w);
          const better = (rank.get(m) ?? 999) < (rank.get(cur) ?? 999);
          if (better) {
            engaged.set(w, m);
            free.push(cur);
            log.push(m + ' proposes to ' + w + ': accepted, ' + cur + ' is released');
          } else {
            free.push(m);
            log.push(m + ' proposes to ' + w + ': rejected, she prefers ' + cur);
          }
        }
      }
      out.push(sep('Proposal log'));
      log.slice(0, 20).forEach((l, i) => out.push('  ' + (i + 1) + '. ' + l));
      if (log.length > 20) out.push('  … ' + (log.length - 20) + ' more proposals');
      out.push(sep('Matching'));
      const matchOfMan = new Map();
      engaged.forEach((m, w) => matchOfMan.set(m, w));
      menNames.forEach((m) => out.push('  ' + pad(m, 4) + '— ' + (matchOfMan.get(m) || 'unmatched')));
      out.push('Total proposals made: ' + proposals);
      out.push(sep('Stability check'));
      const manRank = new Map();
      men.forEach((prefs, m) => {
        const r = new Map();
        prefs.forEach((w, i) => r.set(w, i));
        manRank.set(m, r);
      });
      let blocking = 0;
      menNames.forEach((m) => {
        const cur = matchOfMan.get(m);
        const prefs = men.get(m);
        prefs.forEach((w) => {
          if (w === cur) return;
          if ((manRank.get(m).get(w) ?? 999) > (manRank.get(m).get(cur) ?? 999)) return;
          const herCurrent = engaged.get(w);
          if (!herCurrent || (rankW.get(w).get(m) ?? 999) < (rankW.get(w).get(herCurrent) ?? 999)) blocking++;
        });
      });
      out.push('Blocking pairs found: ' + blocking + (blocking === 0 ? ' — the matching is stable.' : ' — the matching is not stable.'));
      out.push(sep('Properties'));
      out.push('Men propose, so this is the proposer-optimal stable matching: every man gets his best possible stable partner.');
      out.push('Receiver-optimal matching would come from swapping the roles.');
      out.push('Gale–Shapley always terminates with at most n² proposals; here it used ' + proposals + ' of at most ' + menNames.length * menNames.length + '.');
      out.push('The stable matching is not necessarily unique, but the proposer-optimal one is.');
      return out.join('\n');
    }
  });

  /* ================= 47. Stirling numbers ================= */
  add({
    id: 'stirling-numbers-calculator',
    name: 'Stirling Numbers Calculator',
    group: 'Advanced Math Operations',
    desc: 'Stirling numbers of the second or first kind with the row table and Bell total.',
    fields: [nf('n', 'n', 5), nf('k', 'k', 2), sf('kind', 'Kind', [['second', 'Second kind S(n,k)'], ['first', 'First kind (unsigned) c(n,k)']], 'second')],
    run(v) {
      const n = Math.floor(num(v.n, 0));
      const k = Math.floor(num(v.k, 0));
      const kind = String(v.kind) === 'first' ? 'first' : 'second';
      const out = [kind === 'second' ? 'Stirling Numbers of the Second Kind' : 'Stirling Numbers of the First Kind (unsigned)', sep('Input')];
      out.push('n = ' + n + ', k = ' + k + ', kind = ' + kind);
      if (n < 0 || n > 60 || k < 0) {
        out.push('');
        out.push('Guard: use 0 ≤ n ≤ 60 and k ≥ 0.');
        return out.join('\n');
      }
      if (k > n) {
        out.push('');
        out.push('S(' + n + ', ' + k + ') = 0: you cannot split ' + n + ' items into more than ' + n + ' non-empty groups.');
        return out.join('\n');
      }
      const T = [];
      for (let i = 0; i <= n; i++) {
        T.push(new Array(n + 1).fill(0n));
        T[i][0] = i === 0 ? 1n : 0n;
      }
      if (kind === 'second') {
        for (let i = 1; i <= n; i++) for (let j = 1; j <= i; j++) T[i][j] = BigInt(j) * T[i - 1][j] + T[i - 1][j - 1];
        out.push('Recurrence: S(n, k) = k·S(n−1, k) + S(n−1, k−1)');
        out.push('Meaning: S(n, k) counts the ways to split n distinct items into k non-empty unlabelled groups.');
      } else {
        for (let i = 1; i <= n; i++) for (let j = 1; j <= i; j++) T[i][j] = BigInt(i - 1) * T[i - 1][j] + T[i - 1][j - 1];
        out.push('Recurrence: c(n, k) = (n−1)·c(n−1, k) + c(n−1, k−1)');
        out.push('Meaning: c(n, k) counts permutations of n items with exactly k cycles.');
      }
      const value = T[n][k] === undefined ? 0n : T[n][k];
      out.push(sep('Result'));
      out.push((kind === 'second' ? 'S(' : 'c(') + n + ', ' + k + ') = ' + value.toString());
      if (n === 0) {
        out.push('');
        out.push('With n = 0 the only non-zero entry is S(0,0) = 1, the empty partition.');
        out.push('Rows for larger n follow by the same recurrence.');
        out.push('Try n = 5 to see a full row.');
        return out.join('\n');
      }
      out.push(sep('Row ' + n));
      for (let j = 0; j <= n; j++) out.push('  k=' + j + ': ' + T[n][j].toString());
      out.push(sep('Worked steps'));
      if (kind === 'second') {
        out.push('  S(' + n + ', ' + k + ') = ' + k + '·S(' + (n - 1) + ', ' + k + ') + S(' + (n - 1) + ', ' + (k - 1) + ')');
        out.push('               = ' + k + '·' + T[n - 1][k].toString() + ' + ' + T[n - 1][k - 1].toString() + ' = ' + value.toString());
        out.push('  Base cases: S(0,0) = 1, S(n,0) = 0 for n > 0, S(n,n) = 1, S(n,1) = 1.');
        const bell = T[n].reduce((s, x) => s + x, 0n);
        out.push('Bell number B' + n + ' = Σₖ S(' + n + ', k) = ' + bell.toString() + ' (all partitions of ' + n + ' items).');
        out.push('Check S(' + n + ', 1) = 1 and S(' + n + ', ' + n + ') = ' + T[n][n].toString() + '.');
        out.push('Surjection count: k!·S(n,k) = ' + (bfact(k) * value).toString() + ' functions from ' + n + ' items onto ' + k + ' labels.');
      } else {
        out.push('  c(' + n + ', ' + k + ') = ' + (n - 1) + '·c(' + (n - 1) + ', ' + k + ') + c(' + (n - 1) + ', ' + (k - 1) + ')');
        out.push('                  = ' + (n - 1) + '·' + T[n - 1][k].toString() + ' + ' + T[n - 1][k - 1].toString() + ' = ' + value.toString());
        out.push('  Row sum c(' + n + ', k) over k = n! = ' + bfact(n).toString());
        out.push('  c(n,1) = (n−1)! = ' + bfact(n - 1).toString() + ', c(n,n) = 1.');
      }
      out.push(sep('Triangular table'));
      for (let i = 0; i <= Math.min(n, 8); i++) {
        const row = [];
        for (let j = 0; j <= i; j++) row.push(T[i][j].toString());
        out.push('  n=' + i + ': ' + row.join('  '));
      }
      if (n > 8) out.push('  (table truncated at n = 8; the full row is listed above)');
      out.push(sep('Cross-check'));
      out.push('Stirling numbers link to powers: xⁿ = Σₖ S(n,k)·x(x−1)…(x−k+1).');
      const powCheck = T[n].reduce((acc, v2, j) => acc + v2 * BigInt(falling(3, j)), 0n);
      out.push('With x = 3: Σₖ S(' + n + ',k)·3·2·…·(3−k+1) = ' + powCheck.toString() + ' (should equal 3^' + n + ' = ' + bpow(3, n).toString() + ')');
      return out.join('\n');
    }
  });

  /* ================= 48. Sum of cubes ================= */
  add({
    id: 'sum-of-cubes-calculator',
    name: 'Sum of Cubes Calculator',
    group: 'Advanced Math Operations',
    desc: 'Total cubes from a to b with the square-of-the-sum identity and a direct check.',
    fields: [nf('a', 'First integer a', 1), nf('b', 'Last integer b', 10)],
    run(v) {
      let a = Math.trunc(num(v.a, 1));
      let b = Math.trunc(num(v.b, 10));
      const out = ['Sum of Cubes', 'Σₖ₌ₐᵇ k³ = (Σₖ₌ₐᵇ k)² = [n(a+b)/2]²', sep('Input')];
      if (a > b) { const t = a; a = b; b = t; out.push('The bounds were swapped so that a ≤ b.'); }
      out.push('From a = ' + a + ' to b = ' + b);
      if (b - a > 5000) {
        out.push('');
        out.push('Guard: the range is limited to 5000 terms.');
        return out.join('\n');
      }
      const n = b - a + 1;
      const tri = (m) => (m * (m + 1)) / 2;
      const sumK = (n * (a + b)) / 2;
      const upper = Math.pow(tri(b), 2);
      const lower = a > 1 ? Math.pow(tri(a - 1), 2) : 0;
      const total = upper - lower;
      out.push(sep('Result'));
      out.push('Count of terms: ' + n);
      out.push('Sum of the integers a…b = ' + plain(sumK, 8));
      out.push('Sum of cubes = ' + plain(total, 8));
      out.push(sep('Worked steps'));
      out.push('1. Σₖ₌₁ᵇ k³ = (b(b+1)/2)² = (' + b + ' × ' + (b + 1) + ' / 2)² = ' + plain(upper, 8));
      if (a > 1) {
        out.push('2. Σₖ₌₁^' + (a - 1) + ' k³ = (' + (a - 1) + ' × ' + a + ' / 2)² = ' + plain(lower, 8));
        out.push('3. Subtract the leading block: ' + plain(upper, 8) + ' − ' + plain(lower, 8) + ' = ' + plain(total, 8));
      } else {
        out.push('2. The run starts at 1, so the whole identity applies directly.');
      }
      if (a === 1) out.push('3. Same result seen through the bases: (Σk)² = ' + plain(sumK, 8) + '² = ' + plain(sumK * sumK, 8) + '.');
      else out.push('4. Note (Σk over a…b)² = ' + plain(sumK * sumK, 8) + ', which differs from the cube total because the identity starts at 1.');
      out.push(sep('Direct check'));
      let direct = 0;
      const samples = [];
      for (let k = a; k <= b; k++) {
        direct += k * k * k;
        if (k <= a + 2 || k >= b - 1) samples.push(k + '³=' + k * k * k);
      }
      out.push('Cubes: ' + samples.join(', ') + (b - a > 4 ? ' …' : ''));
      out.push('Summed directly: ' + plain(direct, 8) + (Math.abs(direct - total) < 1e-6 ? ' (matches the formula)' : ' (mismatch)'));
      out.push(sep('Other identities'));
      out.push('Σk³ = (n(n+1)/2)² for a = 1, so with n = ' + n + ' the formula gives ' + plain(Math.pow((n * (n + 1)) / 2, 2), 8) + '.');
      out.push('Each cube k³ is the sum of the k consecutive odd numbers starting at k²−k+1.');
      out.push('Parity: every cube keeps the parity of its base, so the cube total is ' + (total % 2 === 0 ? 'even' : 'odd') + ' here.');
      out.push('Average cube value: ' + plain(safeDiv(total, n, 0), 6));
      return out.join('\n');
    }
  });

  /* ================= 49. Sum of positive integers ================= */
  add({
    id: 'sum-of-positive-integers-calculator',
    name: 'Sum of Positive Integers Calculator',
    group: 'Advanced Math Operations',
    desc: 'Add every whole number in a range with the Gauss pairing formula and a direct check.',
    fields: [nf('a', 'First integer a', 1), nf('b', 'Last integer b', 100)],
    run(v) {
      let a = Math.trunc(num(v.a, 1));
      let b = Math.trunc(num(v.b, 100));
      const out = ['Sum of Positive Integers', 'Σₖ₌ₐᵇ k = n(a + b)/2', sep('Input')];
      const swapped = a > b;
      if (swapped) { const t = a; a = b; b = t; }
      out.push('From a = ' + a + ' to b = ' + b + (swapped ? ' (bounds were swapped)' : ''));
      if (b - a > 200000) {
        out.push('');
        out.push('Guard: keep the range to 200000 terms or fewer.');
        return out.join('\n');
      }
      if (a < 1) out.push('Note: the range includes non-positive values; the formula still works for any consecutive run.');
      const n = b - a + 1;
      const total = (n * (a + b)) / 2;
      out.push(sep('Result'));
      out.push('Terms: ' + n);
      out.push('Sum = ' + plain(total, 8));
      out.push('Average term = ' + plain(safeDiv(total, n, 0), 8));
      out.push(sep('Worked steps'));
      out.push('1. Pair the first and last: ' + a + ' + ' + b + ' = ' + (a + b));
      out.push('2. Every pair has the same total, and there are ' + n + ' terms, so there are ' + plain(n / 2, 4) + ' pairs.');
      out.push('3. Sum = ' + plain(n / 2, 4) + ' × ' + (a + b) + ' = ' + plain(total, 8));
      out.push('4. Equivalently n(n+1)/2 for a run starting at 1: with n = ' + n + ', that gives ' + plain((n * (n + 1)) / 2, 8) + ' for 1…' + n + '.');
      out.push(sep('Direct check'));
      let direct = 0;
      const step = Math.max(1, Math.floor(n / 1000));
      for (let k = a; k <= b; k++) direct += k;
      out.push('Adding every term directly gives ' + plain(direct, 8) + (Math.abs(direct - total) < 1e-6 ? ' (matches)' : ' (mismatch)'));
      out.push('First three: ' + a + ' + ' + (a + 1) + ' + ' + (a + 2) + ' = ' + (a + a + 1 + a + 2));
      out.push('Last three: ' + (b - 2) + ' + ' + (b - 1) + ' + ' + b + ' = ' + (b - 2 + b - 1 + b));
      out.push(sep('Related sums'));
      out.push('Sum 1…' + b + ' = ' + plain((b * (b + 1)) / 2, 8));
      if (a > 1) out.push('Sum 1…' + (a - 1) + ' = ' + plain(((a - 1) * a) / 2, 8) + ' → difference = ' + plain((b * (b + 1)) / 2 - ((a - 1) * a) / 2, 8));
      let evens = 0;
      for (let k = a; k <= b; k++) if (k % 2 === 0) evens += k;
      out.push('Sum of the even terms and odd terms splits the total: evens ' + plain(evens, 8) + ', odds ' + plain(total - evens, 8));
      out.push(sep('Notes'));
      out.push('A run of consecutive whole numbers always sums to an integer because either n or (a+b) is even.');
      out.push('Digits in the total: ' + String(Math.abs(Math.round(total))).length);
      return out.join('\n');
    }
  });

  /* ================= 50. Sum of squares ================= */
  add({
    id: 'sum-of-squares-calculator',
    name: 'Sum of Squares Calculator',
    group: 'Advanced Math Operations',
    desc: 'Sum squares over a range with the n(n+1)(2n+1)/6 formula and RMS output.',
    fields: [nf('a', 'First integer a', 1), nf('b', 'Last integer b', 10)],
    run(v) {
      let a = Math.trunc(num(v.a, 1));
      let b = Math.trunc(num(v.b, 10));
      const swapped = a > b;
      if (swapped) { const t = a; a = b; b = t; }
      const out = ['Sum of Squares', 'Σₖ₌₁ⁿ k² = n(n+1)(2n+1)/6', sep('Input')];
      out.push('From a = ' + a + ' to b = ' + b + (swapped ? ' (bounds were swapped)' : ''));
      if (b - a > 200000) {
        out.push('');
        out.push('Guard: keep the range to 200000 terms or fewer.');
        return out.join('\n');
      }
      const n = b - a + 1;
      const S = (m) => (m <= 0 ? 0 : (m * (m + 1) * (2 * m + 1)) / 6);
      const total = S(b) - S(a - 1);
      out.push(sep('Result'));
      out.push('Terms: ' + n);
      out.push('Sum of squares = ' + plain(total, 8));
      out.push(sep('Worked steps'));
      out.push('1. Sum 1²…' + b + '² = ' + b + '·' + (b + 1) + '·' + (2 * b + 1) + ' / 6 = ' + plain(S(b), 8));
      if (a > 1) out.push('2. Remove 1²…' + (a - 1) + '² = ' + plain(S(a - 1), 8));
      out.push((a > 1 ? '3' : '2') + '. Result = ' + plain(S(b), 8) + (a > 1 ? ' − ' + plain(S(a - 1), 8) : '') + ' = ' + plain(total, 8));
      out.push(sep('Direct check'));
      let direct = 0;
      const samples = [];
      for (let k = a; k <= b; k++) {
        direct += k * k;
        if (k <= a + 2 || k >= b - 1) samples.push(k + '²=' + k * k);
      }
      out.push('Squares: ' + samples.join(', ') + (b - a > 4 ? ' …' : ''));
      out.push('Summed directly: ' + plain(direct, 8) + (Math.abs(direct - total) < 1e-6 ? ' (matches)' : ' (mismatch)'));
      out.push(sep('Statistics'));
      const avg = safeDiv(total, n, 0);
      out.push('Mean of the squares = ' + plain(avg, 8));
      out.push('Root mean square (RMS) = √' + plain(avg, 8) + ' = ' + plain(Math.sqrt(avg), 8));
      const meanOfTerms = (a + b) / 2;
      out.push('Mean of the terms = ' + plain(meanOfTerms, 8));
      out.push('Variance of the terms = mean of squares − (mean term)² = ' + plain(avg - meanOfTerms * meanOfTerms, 8));
      out.push(sep('Identities'));
      out.push('Σk² grows like n³/3; at n = ' + b + ' that asymptote gives ' + plain(Math.pow(b, 3) / 3, 8) + '.');
      out.push('Σk² = Σk + 2·Σ_{i<j} i·j, sometimes written with the triangular numbers.');
      out.push('Sum of the first ' + b + ' odd numbers equals ' + b + '² = ' + b * b + '; squares and odd numbers are closely linked.');
      out.push('Average square vs square of the average: ' + plain(avg, 6) + ' vs ' + plain(meanOfTerms * meanOfTerms, 6) + '.');
      out.push(sep('Notes'));
      out.push('The formula is exact for integer bounds because n(n+1) is always even.');
      out.push('Digits in the total: ' + String(Math.abs(Math.round(total))).length);
      return out.join('\n');
    }
  });

  /* ================= 51. Topological sort ================= */
  add({
    id: 'topological-sort-calculator',
    name: 'Topological Sort Calculator',
    group: 'Advanced Math Operations',
    desc: 'Order a directed acyclic graph with Kahn’s algorithm and count all valid orderings.',
    fields: [af('edges', 'Directed edges "A -> B"', 'A->B\nA->C\nB->D\nC->D')],
    run(v) {
      const rawEdges = parseEdges(v.edges);
      const out = ['Topological Sort (Kahn)', sep('Digraph')];
      if (!rawEdges.length) {
        out.push('No edges found. Write lines such as A -> B.');
        return out.join('\n');
      }
      const nodes = dedupe(rawEdges.reduce((acc, e) => acc.concat([e.a, e.b]), [])).sort();
      const outAdj = new Map();
      nodes.forEach((x) => outAdj.set(x, []));
      const indeg = new Map();
      nodes.forEach((x) => indeg.set(x, 0));
      rawEdges.forEach((e) => {
        outAdj.get(e.a).push(e.b);
        indeg.set(e.b, indeg.get(e.b) + 1);
      });
      out.push('Vertices (' + nodes.length + '): ' + nodes.join(', '));
      rawEdges.forEach((e) => out.push('  ' + e.a + ' → ' + e.b));
      out.push('In-degrees: ' + nodes.map((x) => x + '=' + indeg.get(x)).join(', '));
      const work = new Map(Array.from(indeg.entries()));
      const ready = nodes.filter((x) => work.get(x) === 0);
      const order = [];
      const steps = [];
      while (ready.length) {
        ready.sort();
        const nxt = ready.shift();
        order.push(nxt);
        const freed = [];
        (outAdj.get(nxt) || []).forEach((m) => {
          work.set(m, work.get(m) - 1);
          if (work.get(m) === 0) { ready.push(m); freed.push(m); }
        });
        steps.push('  take ' + nxt + ', in-degree 0' + (freed.length ? ' → ' + freed.join(', ') + (freed.length === 1 ? ' becomes' : ' become') + ' ready' : ' → nothing new becomes ready'));
      }
      out.push(sep('Kahn steps'));
      steps.forEach((s) => out.push(s));
      out.push(sep('Result'));
      if (order.length < nodes.length) {
        const stuck = nodes.filter((x) => !order.includes(x));
        out.push('A cycle blocks the sort: only ' + order.length + ' of ' + nodes.length + ' vertices could be ordered.');
        out.push('Partial order: ' + order.join(' → '));
        out.push('Stuck vertices: ' + stuck.join(', ') + ' (each still has an unmet prerequisite)');
        out.push('A topological order exists only for a directed acyclic graph.');
        return out.join('\n');
      }
      out.push('Order: ' + order.join(' → '));
      out.push('Length: ' + order.length + ' vertices');
      out.push(sep('Verification'));
      let violations = 0;
      rawEdges.forEach((e) => {
        if (order.indexOf(e.a) > order.indexOf(e.b)) violations++;
      });
      out.push('Every edge points forward in this order: ' + (violations === 0 ? 'yes' : 'no, ' + violations + ' violation(s)'));
      out.push('Source vertices (in-degree 0 at the start): ' + nodes.filter((x) => indeg.get(x) === 0).join(', '));
      out.push('Sink vertices (out-degree 0): ' + nodes.filter((x) => (outAdj.get(x) || []).length === 0).join(', '));
      out.push(sep('Counting all orders'));
      if (nodes.length <= 14) {
        const idx = new Map(nodes.map((x, i) => [x, i]));
        const pred = nodes.map(() => 0);
        rawEdges.forEach((e) => { pred[idx.get(e.b)] |= 1 << idx.get(e.a); });
        const full = (1 << nodes.length) - 1;
        const memo = new Map();
        const count = (mask) => {
          if (mask === full) return 1n;
          if (memo.has(mask)) return memo.get(mask);
          let total = 0n;
          for (let i = 0; i < nodes.length; i++) {
            const bit = 1 << i;
            if (mask & bit) continue;
            if ((pred[i] & mask) !== pred[i]) continue;
            total += count(mask | bit);
          }
          memo.set(mask, total);
          return total;
        };
        const totalOrders = count(0);
        out.push('Number of valid topological orders: ' + totalOrders.toString());
        out.push('Out of ' + bfact(nodes.length).toString() + ' possible vertex orderings (n!), so ' + pct(safeDiv(Number(totalOrders), Number(bfact(nodes.length)), 0), 4) + ' are valid.');
      } else {
        out.push('Counting every order is skipped above 14 vertices.');
      }
      out.push(sep('Notes'));
      out.push('The lexicographic rule (always take the alphabetically first ready vertex) gives one valid order, not necessarily the only one.');
      out.push('Topological order is the basis of build systems, task scheduling and dependency resolution.');
      return out.filter((x) => x !== '').join('\n');
    }
  });

  /* ================= 52. Tower of Hanoi ================= */
  add({
    id: 'tower-of-hanoi',
    name: 'Tower of Hanoi',
    group: 'Advanced Math Operations',
    desc: 'Minimum moves for n disks with the recursion, move list and peg-by-peg plan.',
    fields: [nf('n', 'Number of disks', 4)],
    run(v) {
      const n = Math.floor(num(v.n, 3));
      const out = ['Tower of Hanoi', sep('Input')];
      out.push('Disks: ' + n);
      if (n < 1 || n > 25) {
        out.push('');
        out.push('Guard: use 1 to 25 disks. The move count doubles with each extra disk.');
        return out.join('\n');
      }
      const moves = Math.pow(2, n) - 1;
      out.push(sep('Minimum moves'));
      out.push('M(n) = 2ⁿ − 1 = 2^' + n + ' − 1 = ' + plain(moves, 0));
      out.push(sep('Recursion'));
      out.push('1. Move the top ' + (n - 1) + ' disks from A to B using C.');
      out.push('2. Move the largest disk from A to C.');
      out.push('3. Move the ' + (n - 1) + ' disks from B to C using A.');
      out.push('So M(n) = 2·M(n−1) + 1, with M(0) = 0.');
      out.push(sep('First small cases'));
      for (let k = 1; k <= Math.min(n, 8); k++) {
        out.push('  ' + k + ' disk' + (k === 1 ? '' : 's') + ': ' + plain(Math.pow(2, k) - 1, 0) + ' moves');
      }
      if (n > 8) out.push('  … up to ' + n + ' disks: ' + plain(moves, 0) + ' moves');
      const seq = [];
      const solve = (k, from, to, via) => {
        if (k === 0) return;
        solve(k - 1, from, via, to);
        seq.push('disk ' + k + ': ' + from + ' → ' + to);
        solve(k - 1, via, to, from);
      };
      solve(n, 'A', 'C', 'B');
      out.push(sep('Move list'));
      const head = seq.slice(0, 10);
      head.forEach((m, i) => out.push('  ' + (i + 1) + '. ' + m));
      if (seq.length > 14) {
        out.push('  …');
        seq.slice(-4).forEach((m, i) => out.push('  ' + (seq.length - 3 + i) + '. ' + m));
      } else {
        seq.slice(10).forEach((m, i) => out.push('  ' + (11 + i) + '. ' + m));
      }
      out.push(sep('Move balance'));
      const perDisk = [];
      for (let k = 1; k <= n; k++) perDisk.push('disk ' + k + ' moves ' + plain(Math.pow(2, n - k), 0) + '×');
      out.push(perDisk.slice(-6).join(', '));
      out.push('Smallest disk moves ' + plain(Math.pow(2, n - 1), 0) + ' times, the largest only once.');
      const pegCount = { A: 0, B: 0, C: 0 };
      seq.forEach((m) => {
        const to = m.split('→ ')[1];
        if (pegCount[to] !== undefined) pegCount[to]++;
      });
      out.push('Moves landing on each peg: A ' + pegCount.A + ', B ' + pegCount.B + ', C ' + pegCount.C);
      out.push(sep('Scale'));
      out.push('At one move per second, ' + n + ' disks take ' + plain(moves, 0) + ' seconds ≈ ' + plain(moves / 3600, 4) + ' hours.');
      out.push('The 64-disk legend needs 2^64 − 1 ≈ 1.845 × 10^19 moves.');
      out.push('Parity: the move count is always odd, and the smallest disk always moves in one direction around the pegs.');
      return out.join('\n');
    }
  });

  /* ================= 53. TSP ================= */
  add({
    id: 'traveling-salesman-solver-tsp',
    name: 'Traveling Salesman Solver (TSP)',
    group: 'Advanced Math Operations',
    desc: 'Tour a set of points with nearest neighbour, 2-opt and an exact Held–Karp check.',
    fields: [af('points', 'Points "name, x, y"', 'A, 0, 0\nB, 3, 0\nC, 3, 4\nD, 0, 4'), tf('start', 'Start city', 'A')],
    run(v) {
      const pts = [];
      linesList(v.points).map((l) => l.trim()).filter(Boolean).forEach((line) => {
        const parts = line.split(/[,;\s]+/).filter(Boolean);
        if (parts.length >= 3) {
          const x = num(parts[1], NaN);
          const y = num(parts[2], NaN);
          if (Number.isFinite(x) && Number.isFinite(y)) pts.push({ name: parts[0], x, y });
        }
      });
      const out = ['Traveling Salesman Problem', sep('Cities')];
      if (pts.length < 3) {
        out.push('At least three cities are needed. Use lines such as "A, 0, 0".');
        return out.join('\n');
      }
      if (pts.length > 12) {
        out.push('Guard: this solver handles at most 12 cities (exact search grows factorially).');
        return out.join('\n');
      }
      pts.forEach((p) => out.push('  ' + pad(p.name, 4) + '(' + plain(p.x, 4) + ', ' + plain(p.y, 4) + ')'));
      const n = pts.length;
      const D = pts.map((a) => pts.map((b) => Math.hypot(a.x - b.x, a.y - b.y)));
      const startName = String(v.start || '').trim();
      let s = pts.findIndex((p) => p.name === startName);
      if (s < 0) {
        out.push('');
        out.push('Start "' + startName + '" is not in the list, so ' + pts[0].name + ' is used instead.');
        s = 0;
      }
      out.push(sep('Distance matrix'));
      out.push('     ' + pts.map((p) => padL(p.name, 7)).join(''));
      pts.forEach((p, i) => {
        out.push('  ' + pad(p.name, 4) + D[i].map((d) => padL(plain(d, 2), 7)).join(''));
      });
      const tourLen = (tour) => {
        let total = 0;
        for (let i = 0; i < tour.length; i++) total += D[tour[i]][tour[(i + 1) % tour.length]];
        return total;
      };
      // nearest neighbour
      const visited = new Array(n).fill(false);
      const nn = [s];
      visited[s] = true;
      for (let k = 1; k < n; k++) {
        const cur = nn[nn.length - 1];
        let best = -1;
        for (let j = 0; j < n; j++) if (!visited[j] && (best < 0 || D[cur][j] < D[cur][best])) best = j;
        nn.push(best);
        visited[best] = true;
      }
      let nnTour = nn.slice();
      let nnLen = tourLen(nnTour);
      // 2-opt
      const twoOpt = (tour) => {
        let t = tour.slice();
        let improved = true;
        let guard = 0;
        while (improved && guard++ < 200) {
          improved = false;
          for (let i = 1; i < n - 1; i++) {
            for (let j = i + 1; j < n; j++) {
              if (i === 1 && j === n - 1) continue;
              const a = t[i - 1];
              const b = t[i];
              const c = t[j];
              const d = t[(j + 1) % n];
              const before = D[a][b] + D[c][d];
              const after = D[a][c] + D[b][d];
              if (after < before - 1e-12) {
                const rev = t.slice(i, j + 1).reverse();
                t = t.slice(0, i).concat(rev, t.slice(j + 1));
                improved = true;
              }
            }
          }
        }
        return t;
      };
      const local = twoOpt(nnTour);
      const localLen = tourLen(local);
      out.push(sep('Heuristic tours'));
      out.push('Nearest neighbour from ' + pts[s].name + ': ' + nnTour.map((i) => pts[i].name).join(' → ') + ' → ' + pts[s].name);
      out.push('Length: ' + plain(nnLen, 6));
      out.push('After 2-opt improvement: ' + local.map((i) => pts[i].name).join(' → ') + ' → ' + pts[s].name);
      out.push('Length: ' + plain(localLen, 6) + ' (improvement ' + plain(nnLen - localLen, 6) + ')');
      // MST lower bound (Prim on all cities)
      const inTree = new Array(n).fill(false);
      const key = new Array(n).fill(Infinity);
      key[s] = 0;
      let mst = 0;
      for (let k = 0; k < n; k++) {
        let u = -1;
        for (let j = 0; j < n; j++) if (!inTree[j] && (u < 0 || key[j] < key[u])) u = j;
        inTree[u] = true;
        mst += key[u];
        for (let j = 0; j < n; j++) if (!inTree[j] && D[u][j] < key[j]) key[j] = D[u][j];
      }
      out.push(sep('Lower bound'));
      out.push('Minimum spanning tree on these cities: ' + plain(mst, 6));
      out.push('A tour is a spanning cycle, and deleting one edge of it leaves a spanning tree, so the optimal tour is at least this long.');
      out.push(sep('Exact optimum (Held–Karp)'));
      let exactTour = null;
      let exactLen = Infinity;
      if (n <= 9) {
        const others = [];
        for (let i = 0; i < n; i++) if (i !== s) others.push(i);
        const m = others.length;
        const full = (1 << m) - 1;
        const dp = new Array(1 << m).fill(null).map(() => new Array(m).fill(Infinity));
        const parent = new Array(1 << m).fill(null).map(() => new Array(m).fill(-1));
        for (let i = 0; i < m; i++) dp[1 << i][i] = D[s][others[i]];
        for (let mask = 1; mask <= full; mask++) {
          for (let last = 0; last < m; last++) {
            if (!(mask & (1 << last)) || !Number.isFinite(dp[mask][last])) continue;
            for (let nxt = 0; nxt < m; nxt++) {
              if (mask & (1 << nxt)) continue;
              const nm = mask | (1 << nxt);
              const nd = dp[mask][last] + D[others[last]][others[nxt]];
              if (nd < dp[nm][nxt] - 1e-12) {
                dp[nm][nxt] = nd;
                parent[nm][nxt] = last;
              }
            }
          }
        }
        let bestLast = -1;
        for (let i = 0; i < m; i++) {
          const total = dp[full][i] + D[others[i]][s];
          if (total < exactLen - 1e-12) { exactLen = total; bestLast = i; }
        }
        const seq = [];
        let mask = full;
        let cur = bestLast;
        while (cur >= 0) {
          seq.unshift(others[cur]);
          const p = parent[mask][cur];
          mask ^= 1 << cur;
          cur = p;
        }
        exactTour = [s].concat(seq);
        out.push('Optimal tour: ' + exactTour.map((i) => pts[i].name).join(' → ') + ' → ' + pts[s].name);
        out.push('Optimal length: ' + plain(exactLen, 6));
        out.push('Heuristic gap: ' + plain(localLen - exactLen, 6) + ' (' + pct(safeDiv(localLen - exactLen, exactLen, 0), 3) + ' above optimal)');
        out.push('Held–Karp subsets evaluated: ' + (1 << m) + ' masks × ' + m + ' endings.');
      } else {
        out.push('Exact search runs up to 9 cities; with ' + n + ' cities only the heuristics and the bound are shown.');
        out.push('Heuristic tour length ' + plain(localLen, 6) + ' lies between the bound ' + plain(mst, 6) + ' and ' + plain(2 * mst, 6) + '.');
      }
      out.push(sep('Route legs'));
      const shown = exactTour || local;
      for (let i = 0; i < shown.length; i++) {
        const a = shown[i];
        const b = shown[(i + 1) % shown.length];
        out.push('  ' + pad(pts[a].name + ' → ' + pts[b].name, 12) + plain(D[a][b], 4));
      }
      out.push('The nearest-neighbour step is greedy and can be beaten; 2-opt repairs crossings; Held–Karp proves optimality.');
      return out.join('\n');
    }
  });

  /* ================= 54. Truth table generator ================= */
  add({
    id: 'truth-table-generator',
    name: 'Truth Table Generator',
    group: 'Advanced Math Operations',
    desc: 'Build a full truth table from a Boolean expression with canonical forms and classification.',
    fields: [tf('expr', 'Boolean expression', 'A & (B | !C)')],
    run(v) {
      const src = String(v.expr || '');
      const out = ['Truth Table Generator', sep('Expression')];
      out.push(src || '(empty)');
      let parsed;
      try {
        parsed = boolParse(src);
      } catch (e) {
        out.push('');
        out.push('Could not read the expression: ' + e.message);
        out.push('Use letters A–F, ! for NOT, & for AND, | for OR, ^ for XOR and round brackets.');
        return out.join('\n');
      }
      const vars = parsed.vars;
      if (!vars.length) {
        out.push('');
        out.push('No variables in the expression, so it is the constant ' + (parsed.fn({}) ? '1 (true)' : '0 (false)') + '.');
        return out.join('\n');
      }
      const n = vars.length;
      if (n > 6) {
        out.push('');
        out.push('Variables: ' + vars.join(', '));
        out.push('This generator shows up to 6 variables (64 rows).');
        return out.join('\n');
      }
      const rows = 1 << n;
      const ones = [];
      const zeros = [];
      out.push('Variables: ' + vars.join(', ') + '  |  rows: ' + rows);
      out.push(sep('Truth table'));
      out.push(vars.map((x) => pad(x, 4)).join('') + '| f');
      out.push('-'.repeat(vars.length * 4 + 2));
      for (let m = 0; m < rows; m++) {
        const a = {};
        vars.forEach((name, i) => { a[name] = (m >> (n - 1 - i)) & 1; });
        const val = parsed.fn(a) ? 1 : 0;
        if (val) ones.push(m); else zeros.push(m);
        out.push(vars.map((x) => pad(a[x], 4)).join('') + '| ' + val);
      }
      out.push(sep('Canonical forms'));
      out.push('Minterms (f = 1): ' + (ones.length ? ones.join(', ') : 'none'));
      out.push('Maxterms (f = 0): ' + (zeros.length ? zeros.join(', ') : 'none'));
      const litFor = (m, wantOne) => vars.map((x, i) => {
        const bit = (m >> (n - 1 - i)) & 1;
        return wantOne === (bit === 1) ? x : '!' + x;
      }).join(wantOne ? '' : '+');
      out.push('Canonical DNF: ' + (ones.length ? ones.map((m) => '(' + litFor(m, true) + ')').join(' | ') : '0'));
      out.push('Canonical CNF: ' + (zeros.length ? zeros.map((m) => '(' + litFor(m, false) + ')').join(' & ') : '1'));
      const qm = qmSimplify(ones, n);
      out.push(sep('Simplified'));
      out.push('Minimal sum of products: ' + qm.text);
      out.push('Product terms: ' + qm.terms.length);
      out.push(sep('Classification'));
      if (!ones.length) out.push('Contradiction: false on every row.');
      else if (!zeros.length) out.push('Tautology: true on every row.');
      else out.push('Contingent: true on ' + ones.length + ' of ' + rows + ' rows (' + pct(ones.length / rows, 2) + ').');
      out.push(sep('Quick facts'));
      out.push('Variables used: ' + vars.length + ' (' + vars.join(', ') + ')');
      out.push('Literals in the original expression: ' + (src.match(/[A-Za-z]/g) || []).length);
      out.push('Complement minterms: ' + zeros.length);
      out.push('If any row makes the expression 1, it is satisfiable: ' + (ones.length ? 'yes' : 'no'));
      out.push('Two expressions are equivalent exactly when their minterm sets agree.');
      return out.join('\n');
    }
  });

  /* ================= 55. Venn diagram (3 sets) ================= */
  add({
    id: 'venn-diagram-generator-3-sets',
    name: 'Venn Diagram Generator (3 Sets)',
    group: 'Advanced Math Operations',
    desc: 'Break three overlapping sets into their seven regions with a labelled region chart.',
    fields: [nf('a', '|A|', 20), nf('b', '|B|', 15), nf('c', '|C|', 18), nf('ab', '|A ∩ B|', 8), nf('ac', '|A ∩ C|', 7), nf('bc', '|B ∩ C|', 9), nf('abc', '|A ∩ B ∩ C|', 3), nf('u', 'Universe size', 40)],
    run(v) {
      const A = num(v.a, 0);
      const B = num(v.b, 0);
      const C = num(v.c, 0);
      const AB = num(v.ab, 0);
      const AC = num(v.ac, 0);
      const BC = num(v.bc, 0);
      const ABC = num(v.abc, 0);
      const U = num(v.u, 0);
      const out = ['Venn Diagram: Three Sets', sep('Given sizes')];
      out.push('|A| = ' + plain(A, 6) + ', |B| = ' + plain(B, 6) + ', |C| = ' + plain(C, 6));
      out.push('|A∩B| = ' + plain(AB, 6) + ', |A∩C| = ' + plain(AC, 6) + ', |B∩C| = ' + plain(BC, 6));
      out.push('|A∩B∩C| = ' + plain(ABC, 6));
      if (U > 0) out.push('Universe |U| = ' + plain(U, 6));
      if ([A, B, C, AB, AC, BC, ABC].some((x) => x < 0)) {
        out.push('');
        out.push('Guard: set sizes cannot be negative.');
        return out.join('\n');
      }
      if (ABC > Math.min(AB, AC, BC) + 1e-9) {
        out.push('');
        out.push('Guard: the triple overlap cannot exceed any pairwise overlap.');
        out.push('Here the smallest pairwise overlap is ' + plain(Math.min(AB, AC, BC), 4) + '.');
        return out.join('\n');
      }
      if (AB > Math.min(A, B) + 1e-9 || AC > Math.min(A, C) + 1e-9 || BC > Math.min(B, C) + 1e-9) {
        out.push('');
        out.push('Guard: a pairwise overlap cannot exceed either set size.');
        return out.join('\n');
      }
      const onlyA = A - AB - AC + ABC;
      const onlyB = B - AB - BC + ABC;
      const onlyC = C - AC - BC + ABC;
      const abOnly = AB - ABC;
      const acOnly = AC - ABC;
      const bcOnly = BC - ABC;
      const union = onlyA + onlyB + onlyC + abOnly + acOnly + bcOnly + ABC;
      out.push(sep('The seven regions'));
      const regions = [
        ['A only', onlyA],
        ['B only', onlyB],
        ['C only', onlyC],
        ['A∩B only', abOnly],
        ['A∩C only', acOnly],
        ['B∩C only', bcOnly],
        ['A∩B∩C', ABC]
      ];
      const maxRegion = Math.max(1, ...regions.map((r) => r[1]));
      regions.forEach(([label, val]) => {
        const bar = '#'.repeat(Math.max(0, Math.round((val / maxRegion) * 24)));
        out.push('  ' + pad(label, 12) + padL(plain(val, 4), 6) + '  ' + bar);
      });
      out.push(sep('Combined counts'));
      out.push('|A ∪ B ∪ C| = ' + plain(union, 6));
      if (U > 0) {
        out.push('Outside all three sets = |U| − union = ' + plain(U - union, 6) + ' (' + pct(safeDiv(U - union, U, 0), 2) + ' of the universe)');
        out.push(union <= U ? 'Consistency: the union fits inside the universe.' : 'Inconsistency: the union is larger than the universe.');
      }
      out.push('|A only ∪ B only ∪ C only| = ' + plain(onlyA + onlyB + onlyC, 6));
      out.push('Exactly two sets (excluding the triple) = ' + plain(abOnly + acOnly + bcOnly, 6));
      out.push('At least two sets = ' + plain(abOnly + acOnly + bcOnly + ABC, 6));
      out.push(sep('Inclusion–exclusion check'));
      out.push('|A ∪ B ∪ C| = |A| + |B| + |C| − |A∩B| − |A∩C| − |B∩C| + |A∩B∩C|');
      out.push('= ' + plain(A + B + C, 4) + ' − ' + plain(AB + AC + BC, 4) + ' + ' + plain(ABC, 4) + ' = ' + plain(A + B + C - AB - AC - BC + ABC, 6));
      out.push('Matches the region sum: ' + (Math.abs(A + B + C - AB - AC - BC + ABC - union) < 1e-9 ? 'yes' : 'no'));
      out.push(sep('Region sketch'));
      out.push('        A = ' + plain(A, 4));
      out.push('      +---------+');
      out.push('     /  A only   \\      A∩B only: ' + plain(abOnly, 4));
      out.push('    |    ' + pad(plain(onlyA, 4), 5) + '   |____');
      out.push('    |   +---------+   \\   A∩B∩C: ' + plain(ABC, 4));
      out.push('    |   | ' + pad(plain(ABC, 4), 7) + ' |    |');
      out.push('     \\  +---------+   /   A∩C only: ' + plain(acOnly, 4));
      out.push('      \\  B only  /  C only');
      out.push('       +--------+');
      out.push('  B = ' + plain(B, 4) + ' (' + plain(onlyB, 4) + ' alone, ' + plain(bcOnly, 4) + ' shared with C), C = ' + plain(C, 4) + ' (' + plain(onlyC, 4) + ' alone)');
      out.push(sep('Notes'));
      out.push('Every region is computed by peeling the overlap layers from the outside in.');
      out.push('Negative regions would signal inconsistent inputs; all regions are non-negative here.');
      out.push('A real diagram would place these numbers inside three overlapping circles; the bars above carry the same information.');
      return out.join('\n');
    }
  });

  /* ================= 56. Absolute value inequality ================= */
  add({
    id: 'absolute-value-inequality-solver',
    name: 'Absolute Value Inequality Solver',
    group: 'Algebra Calculators',
    desc: 'Solve |x − a| compared with b and give the interval or union with reasoning.',
    fields: [nf('a', 'Centre a', 0), nf('b', 'Distance b', 3), sf('op', 'Comparison', [['<', '|x − a| < b'], ['<=', '|x − a| ≤ b'], ['>', '|x − a| > b'], ['>=', '|x − a| ≥ b']], '<')],
    run(v) {
      const a = num(v.a, 0);
      const b = num(v.b, 0);
      const op = String(v.op || '<');
      const out = ['Absolute Value Inequality', sep('Input')];
      const opText = { '<': '<', '<=': '≤', '>': '>', '>=': '≥' }[op] || '<';
      out.push('|x − ' + plain(a, 6) + '| ' + opText + ' ' + plain(b, 6));
      if (b < 0) {
        out.push('');
        out.push('A distance is never negative.');
        out.push(op === '<' || op === '<=' ? 'So |x − a| ' + opText + ' ' + plain(b, 6) + ' has no solution.' : 'So |x − a| ' + opText + ' ' + plain(b, 6) + ' is true for every real x.');
        return out.join('\n');
      }
      const lo = a - b;
      const hi = a + b;
      const strict = op === '<' || op === '>';
      const ineq = (x, y, s) => (s ? '(' : '[') + plain(x, 6) + ', ' + plain(y, 6) + (s ? ')' : ']');
      out.push(sep('Rewrite'));
      out.push('|x − a| measures the distance from x to ' + plain(a, 6) + '.');
      out.push('The points within distance ' + plain(b, 6) + ' of ' + plain(a, 6) + ' run from ' + plain(lo, 6) + ' to ' + plain(hi, 6) + '.');
      out.push(sep('Solution set'));
      if (op === '<' || op === '<=') {
        out.push(op === '<' ? plain(lo, 6) + ' < x < ' + plain(hi, 6) : plain(lo, 6) + ' ≤ x ≤ ' + plain(hi, 6));
        out.push('Interval: ' + ineq(lo, hi, strict));
        out.push('This is the closed/open interval centred at ' + plain(a, 6) + ' with radius ' + plain(b, 6) + '.');
        out.push(sep('Alternative route'));
        out.push('|x − a| ' + opText + ' b is the same as −b ' + opText + ' x − a ' + opText + ' b');
        out.push('Add ' + plain(a, 6) + ' throughout: ' + plain(lo, 6) + ' ' + opText + ' x ' + opText + ' ' + plain(hi, 6));
      } else {
        out.push(op === '>' ? 'x < ' + plain(lo, 6) + ' or x > ' + plain(hi, 6) : 'x ≤ ' + plain(lo, 6) + ' or x ≥ ' + plain(hi, 6));
        out.push('Interval: (−∞, ' + plain(lo, 6) + (strict ? ')' : ']') + ' ∪ ' + (strict ? '(' : '[') + plain(hi, 6) + ', ∞)');
        out.push('Two rays pointing away from ' + plain(a, 6) + ', with a gap of width ' + plain(2 * b, 6) + '.');
        out.push(sep('Alternative route'));
        out.push('|x − a| ' + opText + ' b splits into x − a < −b or x − a > b (with equality included as needed)');
        out.push('So x < ' + plain(lo, 6) + ' or x > ' + plain(hi, 6) + '.');
      }
      out.push(sep('Test points'));
      const tests = [lo - 1, (lo + hi) / 2, hi + 1];
      tests.forEach((t) => {
        const dist = Math.abs(t - a);
        const truth = op === '<' ? dist < b : op === '<=' ? dist <= b : op === '>' ? dist > b : dist >= b;
        out.push('  x = ' + plain(t, 6) + ': |' + plain(t, 6) + ' − ' + plain(a, 6) + '| = ' + plain(dist, 6) + ' → ' + (truth ? 'inside the solution' : 'outside the solution'));
      });
      out.push(sep('Boundary'));
      out.push('The boundary points are x = ' + plain(lo, 6) + ' and x = ' + plain(hi, 6) + ', where |x − a| = ' + plain(b, 6) + '.');
      out.push(strict ? 'Both boundaries are excluded because the comparison is strict.' : 'Both boundaries are included because the comparison allows equality.');
      out.push('Width of the interval: ' + plain(2 * b, 6) + ', midpoint: ' + plain(a, 6) + '.');
      return out.join('\n');
    }
  });

  /* ================= 57. Algebraic expression simplifier ================= */
  add({
    id: 'algebraic-expression-simplifier',
    name: 'Algebraic Expression Simplifier',
    group: 'Algebra Calculators',
    desc: 'Expand and collect a single-variable expression into a clean polynomial with checks.',
    fields: [tf('expr', 'Expression in x', '3x(x + 2) - (x + 1)^2')],
    run(v) {
      const src = String(v.expr || '');
      const out = ['Algebraic Expression Simplifier', sep('Input')];
      out.push(src || '(empty)');
      let poly;
      try {
        poly = parsePoly(src);
      } catch (e) {
        out.push('');
        out.push('Could not simplify: ' + e.message);
        out.push('Supported: + − × ÷ by constants, whole-number powers, brackets and the variable x.');
        return out.join('\n');
      }
      out.push(sep('Simplified form'));
      out.push('  ' + pStr(poly));
      out.push(sep('Structure'));
      out.push('Degree: ' + pDeg(poly));
      out.push('Leading coefficient: ' + plain(poly[poly.length - 1], 8));
      out.push('Constant term: ' + plain(poly[0], 8));
      out.push('Number of non-zero terms: ' + poly.filter((x) => Math.abs(x) > 1e-12).length);
      out.push(sep('Coefficients by power'));
      for (let i = poly.length - 1; i >= 0; i--) {
        out.push('  x^' + i + ': ' + plain(poly[i], 8));
      }
      out.push(sep('What changed'));
      out.push('Products were distributed, powers expanded, and like terms with the same exponent collected.');
      out.push('Only terms sharing the same power of x can be combined.');
      out.push(sep('Evaluation check'));
      const pts = [-2, -1, 0, 1, 2];
      pts.forEach((x) => {
        let orig;
        try {
          orig = evalExpr(src, { x });
        } catch (e) {
          orig = NaN;
        }
        const val = pEval(poly, x);
        out.push('  x = ' + pad(String(x), 3) + 'original ' + pad(Number.isFinite(orig) ? plain(orig, 6) : 'n/a', 12) + 'simplified ' + plain(val, 6) + (Number.isFinite(orig) ? (Math.abs(orig - val) < 1e-9 ? '  ✓' : '  ✗') : ''));
      });
      out.push(sep('Extras'));
      const deriv = pDeriv(poly);
      out.push('Derivative: ' + pStr(deriv));
      if (Math.abs(poly[0]) < 1e-12) out.push('x is a factor, since the constant term is zero.');
      const integerRoots = [];
      if (poly.length > 1 && Math.abs(poly[0]) > 1e-12 && Number.isInteger(poly[0])) {
        divisors(Math.abs(Math.round(poly[0]))).forEach((d) => {
          [d, -d].forEach((r) => {
            if (Math.abs(pEval(poly, r)) < 1e-9 && !integerRoots.includes(r)) integerRoots.push(r);
          });
        });
      }
      out.push(integerRoots.length ? 'Integer zeros: x = ' + integerRoots.sort((a, b) => a - b).join(', ') : 'No integer zeros among the divisors of the constant term.');
      out.push(pDeg(poly) > 0 ? 'At large |x| the leading term ' + plain(poly[poly.length - 1], 4) + 'x^' + pDeg(poly) + ' dominates.' : 'The expression is constant.');
      return out.join('\n');
    }
  });

  /* ================= 58. Coin word problem ================= */
  add({
    id: 'coin-word-problem-solver',
    name: 'Coin Word Problem Solver',
    group: 'Algebra Calculators',
    desc: 'Work out how many of each coin make a total count and value, with clear equations.',
    fields: [af('types', 'Coin types and values', 'quarters=0.25\ndimes=0.10'), nf('count', 'Total number of coins', 20), nf('value', 'Total value', 3.2)],
    run(v) {
      const types = [];
      linesList(v.types).map((l) => l.trim()).filter(Boolean).forEach((line) => {
        const m = line.match(/^([^=]+)=\s*([0-9.]+)$/);
        if (m) types.push({ name: m[1].trim(), cents: Math.round(num(m[2], 0) * 100) });
      });
      const N = Math.round(num(v.count, 0));
      const V = Math.round(num(v.value, 0) * 100);
      const out = ['Coin Word Problem', sep('Input')];
      if (types.length < 2) {
        out.push('Enter at least two coin types, for example:\nquarters=0.25\ndimes=0.10');
        return out.join('\n');
      }
      const money = (cents) => (cents / 100).toFixed(2);
      types.forEach((t) => out.push('  ' + pad(t.name, 10) + money(t.cents) + ' each'));
      out.push('Total coins: ' + N);
      out.push('Total value: ' + money(V));
      if (N <= 0 || V < 0) {
        out.push('');
        out.push('Guard: the coin count must be positive and the total value cannot be negative.');
        return out.join('\n');
      }
      if (N > 2000) {
        out.push('');
        out.push('Guard: the search handles up to 2000 coins.');
        out.push('For larger counts, divide every value by a common factor or solve the two-coin case algebraically.');
        return out.join('\n');
      }
      const minC = Math.min(...types.map((t) => t.cents));
      const maxC = Math.max(...types.map((t) => t.cents));
      out.push(sep('Equations'));
      out.push('Count: ' + types.map((t) => t.name.charAt(0).toLowerCase() + '').join(' + ') + ' = ' + N + ' (using one variable per coin type)');
      out.push('Value: ' + types.map((t) => money(t.cents) + '·' + t.name).join(' + ') + ' = ' + money(V));
      const solutions = [];
      const chosen = [];
      const walk = (idx, left, valueSoFar) => {
        if (solutions.length >= 12) return;
        if (idx === types.length - 1) {
          const last = types[idx];
          const vv = valueSoFar + left * last.cents;
          if (vv === V) {
            chosen.push(left);
            solutions.push(chosen.slice());
            chosen.pop();
          }
          return;
        }
        const t = types[idx];
        const rest = types.slice(idx + 1);
        const remMin = Math.min(...rest.map((x) => x.cents));
        const remMax = Math.max(...rest.map((x) => x.cents));
        for (let c = 0; c <= left; c++) {
          const vv = valueSoFar + c * t.cents;
          if (vv > V) break;
          const leftCoins = left - c;
          if (vv + leftCoins * remMax < V) continue;
          if (vv + leftCoins * remMin > V) break;
          chosen.push(c);
          walk(idx + 1, leftCoins, vv);
          chosen.pop();
          if (solutions.length >= 12) return;
        }
      };
      walk(0, N, 0);
      out.push(sep('Solutions'));
      if (!solutions.length) {
        out.push('No whole-number combination of these coins gives exactly ' + N + ' coins worth ' + money(V) + '.');
        out.push('Value range for ' + N + ' coins: ' + money(N * minC) + ' to ' + money(N * maxC) + '.');
        out.push('The requested total lies ' + (V / 100 >= (N * minC) / 100 && V / 100 <= (N * maxC) / 100 ? 'inside that range, so rounding or a missing coin type is likely.' : 'outside that range, so the problem has no solution as stated.'));
        return out.join('\n');
      }
      solutions.slice(0, 8).forEach((sol, i) => {
        out.push('  Solution ' + (i + 1) + ':');
        types.forEach((t, k) => out.push('    ' + pad(t.name, 10) + sol[k]));
        out.push('    Count check: ' + sol.reduce((s, x) => s + x, 0) + ' coins');
        out.push('    Value check: ' + plain(sum(sol.map((c, k) => c * types[k].cents)) / 100, 2));
      });
      out.push(sep('Summary'));
      out.push('Whole-number solutions found: ' + solutions.length + (solutions.length >= 12 ? ' (listing capped)' : ''));
      out.push(solutions.length === 1 ? 'The answer is unique.' : 'More than one mix fits, so the problem needs another condition for a unique answer.');
      if (types.length === 2) {
        const [t1, t2] = types;
        const det = t1.cents - t2.cents;
        if (det !== 0) {
          const x = (V - N * t2.cents) / det;
          out.push('Elimination: subtract ' + money(t2.cents) + '×count from the value equation → ' + money(det) + '·' + t1.name + ' = ' + money(V - N * t2.cents) + ', so ' + t1.name + ' = ' + plain(x, 6) + '.');
          out.push('Then ' + t2.name + ' = ' + N + ' − ' + plain(x, 6) + ' = ' + plain(N - x, 6) + '.');
        }
      }
      out.push(sep('Interpretation'));
      out.push('Each coin contributes its face value; the count equation fixes the number of coins and the value equation fixes the money.');
      out.push('Values are handled in cents to avoid floating-point rounding errors.');
      return out.join('\n');
    }
  });

  /* ================= 59. Descartes' rule of signs ================= */
  add({
    id: 'descartes-rule-of-signs-calculator',
    name: "Descartes' Rule of Signs Calculator",
    group: 'Algebra Calculators',
    desc: 'Count sign changes to bound the positive, negative and complex roots of a polynomial.',
    fields: [tf('coef', 'Coefficients (highest power first)', '1, -3, 2')],
    run(v) {
      const coef = coefList(v.coef);
      const out = ["Descartes' Rule of Signs", sep('Input')];
      if (coef.length < 2) {
        out.push('Give at least two coefficients, highest power first, for example 1, -3, 2.');
        return out.join('\n');
      }
      const desc = coef.slice();
      while (desc.length > 1 && Math.abs(desc[0]) < 1e-14) desc.shift();
      const deg = desc.length - 1;
      out.push('Polynomial: ' + pStr(desc.slice().reverse()) + ' = 0');
      out.push('Degree: ' + deg);
      const signs = (arr) => arr.map((x) => (x > 0 ? '+' : x < 0 ? '−' : '0'));
      const changes = (arr) => {
        let c = 0;
        let last = 0;
        arr.forEach((x) => {
          if (Math.abs(x) < 1e-14) return;
          const s = x > 0 ? 1 : -1;
          if (last !== 0 && s !== last) c++;
          last = s;
        });
        return c;
      };
      const posChanges = changes(desc);
      const negCoef = desc.map((x, i) => x * Math.pow(-1, deg - i));
      const negChanges = changes(negCoef);
      out.push(sep('Signs of p(x)'));
      out.push('  Coefficients: ' + desc.map((x) => plain(x, 4)).join(', '));
      out.push('  Signs: ' + signs(desc).join(' '));
      out.push('  Sign changes: ' + posChanges);
      out.push(sep('Signs of p(−x)'));
      out.push('  Coefficients: ' + negCoef.map((x) => plain(x, 4)).join(', '));
      out.push('  Signs: ' + signs(negCoef).join(' '));
      out.push('  Sign changes: ' + negChanges);
      const list = (k) => {
        const arr = [];
        for (let i = k; i >= 0; i -= 2) arr.push(i);
        return arr;
      };
      out.push(sep('Possible numbers of roots'));
      out.push('Positive real roots: ' + list(posChanges).join(' or ') + ' (sign changes of p(x), reduced by 2 each time)');
      out.push('Negative real roots: ' + list(negChanges).join(' or ') + ' (sign changes of p(−x))');
      const maxReal = posChanges + negChanges;
      out.push('Non-real complex roots: ' + deg + ' − (positive + negative), always in conjugate pairs: ' + (deg - maxReal) + ' up to ' + deg + '.');
      out.push(sep('Actual roots for cross-check'));
      const roots = polyRootsAll(desc);
      const reals = roots.filter((z) => Math.abs(z.im) < 1e-6).map((z) => z.re).sort((a, b) => a - b);
      const pos = reals.filter((r) => r > 1e-9);
      const neg = reals.filter((r) => r < -1e-9);
      out.push('  Real roots: ' + (reals.length ? reals.map((r) => plain(r, 6)).join(', ') : 'none'));
      out.push('  Positive real roots found: ' + pos.length + (pos.length ? ' (' + pos.map((r) => plain(r, 6)).join(', ') + ')' : ''));
      out.push('  Negative real roots found: ' + neg.length + (neg.length ? ' (' + neg.map((r) => plain(r, 6)).join(', ') + ')' : ''));
      out.push('  Zero roots: ' + (Math.abs(desc[deg]) < 1e-14 ? 'at least one (constant term is zero)' : 'none (constant term is non-zero)'));
      const pairs = roots.filter((z) => Math.abs(z.im) >= 1e-6).length;
      out.push('  Complex roots found: ' + pairs + ' (as ' + pairs / 2 + ' conjugate pair' + (pairs / 2 === 1 ? '' : 's') + ')');
      out.push(sep('Rule check'));
      const okPos = pos.length <= posChanges && (posChanges - pos.length) % 2 === 0;
      const okNeg = neg.length <= negChanges && (negChanges - neg.length) % 2 === 0;
      out.push('Positive count agrees with the rule: ' + (okPos ? 'yes' : 'no'));
      out.push('Negative count agrees with the rule: ' + (okNeg ? 'yes' : 'no'));
      out.push(sep('Summary'));
      out.push('p(x) has at most ' + posChanges + ' positive and at most ' + negChanges + ' negative real roots.');
      out.push('Total real roots at most ' + Math.min(deg, maxReal) + ' out of degree ' + deg + '.');
      out.push('Descartes counts changes of sign only, so it gives counts, not the roots themselves.');
      return out.join('\n');
    }
  });

  /* ================= 60. Domain and range ================= */
  add({
    id: 'domain-and-range-calculator',
    name: 'Domain and Range Calculator',
    group: 'Algebra Calculators',
    desc: 'Domain and range in interval form for linear, quadratic, rational, root and log functions.',
    fields: [sf('kind', 'Function family', [['linear', 'Linear: ax + b'], ['quadratic', 'Quadratic: ax² + bx + c'], ['rational', 'Rational: (ax + b)/(cx + d)'], ['sqrt', 'Square root: √(ax + b) + c'], ['log', 'Logarithm: log(ax + b) + c']], 'quadratic'), nf('a', 'a', 1), nf('b', 'b', -4), nf('c', 'c', 3), nf('d', 'd', 2)],
    run(v) {
      const kind = String(v.kind || 'quadratic');
      const a = num(v.a, 1);
      const b = num(v.b, 0);
      const c = num(v.c, 0);
      const d = num(v.d, 0);
      const out = ['Domain and Range', sep('Function')];
      const fmtPolyPart = (parts) => {
        let str = '';
        parts.forEach(([coef, power], i) => {
          if (Math.abs(coef) < 1e-12) return;
          const sign = coef < 0 ? (str ? ' − ' : '−') : str ? ' + ' : '';
          const abs = Math.abs(coef);
          const numPart = abs === 1 && power > 0 ? '' : plain(abs, 6);
          str += sign + numPart + (power === 0 ? '' : power === 1 ? 'x' : 'x^' + power);
        });
        return str || '0';
      };
      let expr = '';
      if (kind === 'linear') expr = 'f(x) = ' + fmtPolyPart([[a, 1], [b, 0]]);
      else if (kind === 'quadratic') expr = 'f(x) = ' + fmtPolyPart([[a, 2], [b, 1], [c, 0]]);
      else if (kind === 'rational') expr = 'f(x) = (' + fmtPolyPart([[a, 1], [b, 0]]) + ') / (' + fmtPolyPart([[c, 1], [d, 0]]) + ')';
      else if (kind === 'sqrt') expr = 'f(x) = √(' + fmtPolyPart([[a, 1], [b, 0]]) + ') + ' + plain(c, 6);
      else expr = 'f(x) = log(' + fmtPolyPart([[a, 1], [b, 0]]) + ') + ' + plain(c, 6);
      out.push(expr);
      let domain = '';
      let range = '';
      const notes = [];
      if (kind === 'linear') {
        if (Math.abs(a) < 1e-12) {
          domain = '(−∞, ∞)';
          range = '{' + plain(b, 6) + '} (a constant)';
          notes.push('With a = 0 the function collapses to the constant ' + plain(b, 6) + '.');
        } else {
          domain = '(−∞, ∞)';
          range = '(−∞, ∞)';
          notes.push('A non-constant line covers every real output exactly once.');
          notes.push('Slope ' + plain(a, 6) + ', y-intercept ' + plain(b, 6) + ', x-intercept ' + plain(-b / a, 6) + '.');
        }
      } else if (kind === 'quadratic') {
        if (Math.abs(a) < 1e-12) {
          domain = '(−∞, ∞)';
          range = '(−∞, ∞) if b ≠ 0, otherwise {' + plain(c, 6) + '}';
          notes.push('a = 0 makes this linear, not quadratic.');
        } else {
          const h = -b / (2 * a);
          const k = c - (b * b) / (4 * a);
          domain = '(−∞, ∞)';
          range = a > 0 ? '[' + plain(k, 6) + ', ∞)' : '(−∞, ' + plain(k, 6) + ']';
          notes.push('Vertex at (' + plain(h, 6) + ', ' + plain(k, 6) + '); the parabola opens ' + (a > 0 ? 'upward, so the vertex is the minimum' : 'downward, so the vertex is the maximum') + '.');
          notes.push('Axis of symmetry x = ' + plain(h, 6) + '.');
          const disc = b * b - 4 * a * c;
          notes.push('Discriminant ' + plain(disc, 6) + ' → ' + (disc > 0 ? 'two x-intercepts' : disc === 0 ? 'one x-intercept' : 'no real x-intercepts'));
        }
      } else if (kind === 'rational') {
        if (Math.abs(c) < 1e-12) {
          domain = Math.abs(a) < 1e-12 ? '(−∞, ∞) except where the denominator vanishes' : '(−∞, ∞)';
          range = Math.abs(a) < 1e-12 ? '{' + plain(b, 6) + ' / ' + plain(d, 6) + '}' : '(−∞, ∞)';
          notes.push('c = 0 leaves a constant denominator, so this is really a linear function.');
        } else {
          const pole = -d / c;
          const asym = a / c;
          domain = '(−∞, ∞) except x = ' + plain(pole, 6);
          range = Math.abs(a * d - b * c) < 1e-12 ? '{' + plain(asym, 6) + '} (constant function)' : '(−∞, ∞) except y = ' + plain(asym, 6);
          notes.push('Vertical asymptote at x = ' + plain(pole, 6) + ' (denominator zero).');
          notes.push('Horizontal asymptote at y = ' + plain(asym, 6) + ' (ratio of leading coefficients).');
          notes.push('x-intercept at x = ' + plain(-b / a, 6) + ', y-intercept at y = ' + plain(b / d, 6) + '.');
          notes.push('The excluded output ' + plain(asym, 6) + ' is never reached, so it is not in the range.');
        }
      } else if (kind === 'sqrt') {
        if (Math.abs(a) < 1e-12) {
          domain = b >= 0 ? '(−∞, ∞)' : 'empty';
          range = b >= 0 ? '{' + plain(Math.sqrt(b) + c, 6) + '}' : 'empty';
          notes.push('With a = 0 the radicand is the constant ' + plain(b, 6) + '.');
        } else {
          const edge = -b / a;
          domain = a > 0 ? '[' + plain(edge, 6) + ', ∞)' : '(−∞, ' + plain(edge, 6) + ']';
          range = '[ ' + plain(c, 6) + ', ∞)'.replace('[ ', '[');
          notes.push('The square root needs ' + plain(a, 6) + 'x + ' + plain(b, 6) + ' ≥ 0, which gives the domain.');
          notes.push('A square root is never negative, so the smallest output is ' + plain(c, 6) + ' at x = ' + plain(edge, 6) + '.');
          notes.push('The graph is half a parabola opening sideways.');
        }
      } else {
        if (Math.abs(a) < 1e-12) {
          domain = b > 0 ? '(−∞, ∞)' : 'empty';
          range = b > 0 ? '{' + plain(Math.log10(b) + c, 6) + '} (base-10 log)' : 'empty';
          notes.push('With a = 0 the argument is constant.');
        } else {
          const edge = -b / a;
          domain = a > 0 ? '(' + plain(edge, 6) + ', ∞)' : '(−∞, ' + plain(edge, 6) + ')';
          range = '(−∞, ∞)';
          notes.push('A logarithm needs ' + plain(a, 6) + 'x + ' + plain(b, 6) + ' > 0, which gives the open domain.');
          notes.push('Logarithms grow without bound and dive to −∞ near the edge, so the range is all reals.');
          notes.push('Vertical asymptote at x = ' + plain(edge, 6) + '.');
        }
      }
      out.push(sep('Domain'));
      out.push(domain);
      out.push(sep('Range'));
      out.push(range);
      out.push(sep('Notes'));
      notes.forEach((t) => out.push('  ' + t));
      out.push(sep('Sample values'));
      const samples = [-3, -1, 0, 1, 2, 4];
      samples.forEach((x) => {
        let y = NaN;
        if (kind === 'linear') y = a * x + b;
        else if (kind === 'quadratic') y = a * x * x + b * x + c;
        else if (kind === 'rational') {
          const den = c * x + d;
          y = Math.abs(den) < 1e-12 ? NaN : (a * x + b) / den;
        } else if (kind === 'sqrt') {
          const rad = a * x + b;
          y = rad < 0 ? NaN : Math.sqrt(rad) + c;
        } else {
          const arg = a * x + b;
          y = arg <= 0 ? NaN : Math.log10(arg) + c;
        }
        out.push('  f(' + x + ') = ' + (Number.isFinite(y) ? plain(y, 6) : 'not defined'));
      });
      out.push(sep('Reading the notation'));
      out.push('A square bracket includes the endpoint; a round bracket excludes it.');
      out.push('"Except x = k" means the point is removed from the domain, usually a division by zero.');
      out.push('Domain restrictions come from three sources: division by zero, even roots of negatives, and logarithms of non-positive numbers.');
      return out.join('\n');
    }
  });

  /* ================= 61. Expand polynomials ================= */
  add({
    id: 'expand-polynomials-calculator',
    name: 'Expand Polynomials Calculator',
    group: 'Algebra Calculators',
    desc: 'Multiply out bracketed polynomials and show the expanded coefficients.',
    fields: [tf('expr', 'Product of polynomials', '(x + 2)(x - 3)')],
    run(v) {
      const src = String(v.expr || '');
      const out = ['Expand Polynomials', sep('Input')];
      out.push(src || '(empty)');
      let poly;
      try {
        poly = parsePoly(src);
      } catch (e) {
        out.push('');
        out.push('Could not expand: ' + e.message);
        out.push('Supported: numbers, x, + − × ÷, whole-number powers and brackets.');
        return out.join('\n');
      }
      out.push(sep('Expanded form'));
      out.push('  ' + pStr(poly));
      out.push(sep('Factor-by-factor view'));
      const factors = String(src).match(/\(([^()]*)\)/g) || [];
      if (factors.length) {
        out.push('Brackets found: ' + factors.join(' × '));
        factors.forEach((fac) => {
          try {
            const inner = parsePoly(fac.slice(1, -1));
            out.push('  ' + pad(fac, 14) + 'expands to ' + pStr(inner));
          } catch (e) {
            out.push('  ' + pad(fac, 14) + 'could not be read on its own');
          }
        });
      } else {
        out.push('No brackets in the input, so the expression is already a sum of monomials.');
      }
      out.push(sep('Coefficients'));
      out.push('Degree: ' + pDeg(poly));
      for (let i = poly.length - 1; i >= 0; i--) out.push('  coefficient of x^' + i + ': ' + plain(poly[i], 8));
      out.push('Leading coefficient: ' + plain(poly[poly.length - 1], 8) + ', constant term: ' + plain(poly[0], 8));
      out.push(sep('Verification'));
      [-2, -1, 0, 1, 2, 3].forEach((x) => {
        let orig;
        try {
          orig = evalExpr(src, { x });
        } catch (e) {
          orig = NaN;
        }
        const val = pEval(poly, x);
        out.push('  x = ' + pad(String(x), 3) + 'input ' + pad(Number.isFinite(orig) ? plain(orig, 6) : 'n/a', 12) + 'expanded ' + plain(val, 6) + (Number.isFinite(orig) ? (Math.abs(orig - val) < 1e-9 ? '  ✓' : '  ✗') : ''));
      });
      out.push(sep('Notes'));
      out.push('Expansion uses the distributive law: every term of one bracket multiplies every term of the other.');
      out.push('Terms with the same power of x are then combined.');
      out.push('Degree of a product equals the sum of the factor degrees: ' + pDeg(poly) + ' here.');
      out.push('Derivative of the expansion: ' + pStr(pDeriv(poly)));
      return out.join('\n');
    }
  });

  /* ================= 62. Function composition ================= */
  add({
    id: 'function-composition-calculator',
    name: 'Function Composition Calculator',
    group: 'Algebra Calculators',
    desc: 'Compose f(g(x)) and g(f(x)), showing the symbolic form and numeric checks.',
    fields: [tf('f', 'Outer function f(x)', 'x^2 + 1'), tf('g', 'Inner function g(x)', '2x - 3'), nf('x0', 'Evaluate at x', 2)],
    run(v) {
      const fs = String(v.f || '');
      const gs = String(v.g || '');
      const x0 = num(v.x0, 0);
      const out = ['Function Composition', sep('Input')];
      out.push('f(x) = ' + fs);
      out.push('g(x) = ' + gs);
      out.push('Evaluation point x = ' + plain(x0, 6));
      let fp;
      let gp;
      let polyOK = true;
      try {
        fp = parsePoly(fs);
        gp = parsePoly(gs);
      } catch (e) {
        polyOK = false;
      }
      const fv = (x) => safeEval(fs, { x });
      const gv = (x) => safeEval(gs, { x });
      const gx0 = gv(x0);
      const fx0 = fv(x0);
      if (!Number.isFinite(gx0) || !Number.isFinite(fx0)) {
        out.push('');
        out.push('Guard: one of the functions is not defined at x = ' + plain(x0, 6) + '.');
        out.push('f(' + plain(x0, 6) + ') = ' + (Number.isFinite(fx0) ? plain(fx0, 6) : 'not defined'));
        out.push('g(' + plain(x0, 6) + ') = ' + (Number.isFinite(gx0) ? plain(gx0, 6) : 'not defined'));
        out.push('Pick another evaluation point.');
        return out.join('\n');
      }
      // f(g(x)) symbolically for polynomials
      let fgPoly = null;
      let gfPoly = null;
      if (polyOK) {
        fgPoly = [0];
        for (let i = 0; i < fp.length; i++) fgPoly = pAdd(fgPoly, pScale(pPow(gp, i), fp[i]));
        fgPoly = pTrim(fgPoly);
        gfPoly = [0];
        for (let i = 0; i < gp.length; i++) gfPoly = pAdd(gfPoly, pScale(pPow(fp, i), gp[i]));
        gfPoly = pTrim(gfPoly);
      }
      out.push(sep('Step by step at x = ' + plain(x0, 6)));
      out.push('1. g(' + plain(x0, 6) + ') = ' + plain(gx0, 8));
      const fgVal = fv(gx0);
      out.push('2. f(g(' + plain(x0, 6) + ')) = f(' + plain(gx0, 8) + ') = ' + (Number.isFinite(fgVal) ? plain(fgVal, 8) : 'not defined'));
      const gfVal = gv(fx0);
      out.push('3. g(f(' + plain(x0, 6) + ')) = g(' + plain(fx0, 8) + ') = ' + (Number.isFinite(gfVal) ? plain(gfVal, 8) : 'not defined'));
      out.push(sep('Symbolic composition'));
      if (polyOK) {
        out.push('(f ∘ g)(x) = f(g(x)) = ' + pStr(fgPoly));
        out.push('(g ∘ f)(x) = g(f(x)) = ' + pStr(gfPoly));
        out.push('Degrees: f has degree ' + pDeg(fp) + ', g has degree ' + pDeg(gp) + ', f∘g has degree ' + pDeg(fgPoly) + '.');
        out.push('Composition multiplies degrees: ' + pDeg(fp) + ' × ' + pDeg(gp) + ' = ' + pDeg(fp) * pDeg(gp) + '.');
        out.push(sep('Check against the numeric value'));
        out.push('(f ∘ g)(' + plain(x0, 6) + ') from the formula = ' + plain(pEval(fgPoly, x0), 8) + (Math.abs(pEval(fgPoly, x0) - fgVal) < 1e-6 ? ' (matches)' : ' (mismatch)'));
        out.push('(g ∘ f)(' + plain(x0, 6) + ') from the formula = ' + plain(pEval(gfPoly, x0), 8) + (Math.abs(pEval(gfPoly, x0) - gfVal) < 1e-6 ? ' (matches)' : ' (mismatch)'));
      } else {
        out.push('(f ∘ g)(x) = f(' + gs + ') — substitute the inner expression into f.');
        out.push('(g ∘ f)(x) = g(' + fs + ') — substitute the outer expression into g.');
        out.push('These functions are not both polynomials, so the symbolic form is left as a substitution.');
      }
      out.push(sep('Value table'));
      [-2, -1, 0, 1, 2].forEach((x) => {
        const g1 = gv(x);
        const f1 = fv(x);
        const fg = Number.isFinite(g1) ? fv(g1) : NaN;
        const gf = Number.isFinite(f1) ? gv(f1) : NaN;
        out.push('  x=' + pad(String(x), 3) + 'f=' + pad(Number.isFinite(f1) ? plain(f1, 4) : 'n/a', 10) + 'g=' + pad(Number.isFinite(g1) ? plain(g1, 4) : 'n/a', 10) + 'f∘g=' + pad(Number.isFinite(fg) ? plain(fg, 4) : 'n/a', 12) + 'g∘f=' + (Number.isFinite(gf) ? plain(gf, 4) : 'n/a'));
      });
      out.push(sep('Remarks'));
      out.push('Function composition is not commutative in general: f∘g and g∘f usually differ.');
      if (polyOK) {
        out.push('Same result both ways: ' + (pStr(fgPoly) === pStr(gfPoly) ? 'yes, these two commute.' : 'no, the orders give different polynomials.'));
      }
      out.push('Composition is associative: f∘(g∘h) = (f∘g)∘h.');
      out.push('The order matters: the inner function runs first.');
      return out.join('\n');
    }
  });

  /* ================= 63. Function grapher ================= */
  add({
    id: 'function-grapher',
    name: 'Function Grapher',
    group: 'Algebra Calculators',
    desc: 'Sample a function over a window, plot it in text, and list roots and turning values.',
    fields: [tf('expr', 'Function of x', 'x^2 - 4'), nf('xmin', 'Window start', -5), nf('xmax', 'Window end', 5)],
    run(v) {
      const src = String(v.expr || '');
      let xmin = num(v.xmin, -5);
      let xmax = num(v.xmax, 5);
      const out = ['Function Grapher', sep('Input')];
      out.push('f(x) = ' + (src || '(empty)'));
      if (!src.trim()) {
        out.push('');
        out.push('Enter a function of x such as x^2 - 4 or sin(x).');
        return out.join('\n');
      }
      if (xmax <= xmin) {
        const t = xmin;
        xmin = xmax;
        xmax = t;
        out.push('The window bounds were swapped so that xmin < xmax.');
      }
      out.push('Window: x from ' + plain(xmin, 4) + ' to ' + plain(xmax, 4));
      const f = (x) => safeEval(src, { x });
      const test = f(0.5);
      if (!Number.isFinite(test)) {
        out.push('');
        out.push('Guard: the expression could not be evaluated. Check brackets and function names.');
        return out.join('\n');
      }
      out.push(sep('Plot (width 43, height 11)'));
      asciiPlot(f, xmin, xmax, 43, 11).forEach((line) => out.push('  ' + line));
      out.push(sep('Sample table'));
      for (let i = 0; i <= 10; i++) {
        const x = xmin + ((xmax - xmin) * i) / 10;
        const y = f(x);
        out.push('  x = ' + pad(plain(x, 4), 9) + 'f(x) = ' + (Number.isFinite(y) ? plain(y, 6) : 'not defined'));
      }
      out.push(sep('Features on this window'));
      let lo = Infinity;
      let hi = -Infinity;
      let loX = xmin;
      let hiX = xmin;
      for (let i = 0; i <= 2000; i++) {
        const x = xmin + ((xmax - xmin) * i) / 2000;
        const y = f(x);
        if (!Number.isFinite(y)) continue;
        if (y < lo) { lo = y; loX = x; }
        if (y > hi) { hi = y; hiX = x; }
      }
      out.push('Minimum on the window: ' + (Number.isFinite(lo) ? plain(lo, 6) + ' at x = ' + plain(loX, 6) : 'none'));
      out.push('Maximum on the window: ' + (Number.isFinite(hi) ? plain(hi, 6) + ' at x = ' + plain(hiX, 6) : 'none'));
      const roots = [];
      let prevX = xmin;
      let prevY = f(xmin);
      for (let i = 1; i <= 2000; i++) {
        const x = xmin + ((xmax - xmin) * i) / 2000;
        const y = f(x);
        if (Number.isFinite(prevY) && Number.isFinite(y)) {
          if (Math.abs(y) < 1e-12) {
            if (!roots.some((r) => Math.abs(r - x) < 1e-4)) roots.push(x);
          } else if (prevY * y < 0) {
            let a = prevX;
            let b = x;
            for (let k = 0; k < 60; k++) {
              const mid = (a + b) / 2;
              const fy = f(mid);
              if (!Number.isFinite(fy)) break;
              if (Math.sign(fy) === Math.sign(f(a))) a = mid; else b = mid;
            }
            const root = (a + b) / 2;
            if (!roots.some((r) => Math.abs(r - root) < 1e-4)) roots.push(root);
          }
        }
        prevX = x;
        prevY = y;
      }
      out.push('x-intercepts found: ' + (roots.length ? roots.sort((a, b) => a - b).map((r) => plain(r, 6)).join(', ') : 'none on this window'));
      const y0 = f(0);
      out.push('y-intercept: ' + (Number.isFinite(y0) ? plain(y0, 6) : 'not defined, x = 0 is outside the domain'));
      out.push(sep('Behaviour'));
      let turning = 0;
      let prevSlope = 0;
      let prevVal = f(xmin);
      for (let i = 1; i <= 400; i++) {
        const x = xmin + ((xmax - xmin) * i) / 400;
        const val = f(x);
        if (Number.isFinite(val) && Number.isFinite(prevVal)) {
          const slope = val - prevVal;
          if (Math.abs(slope) > 1e-12) {
            if (prevSlope !== 0 && Math.sign(slope) !== Math.sign(prevSlope)) turning++;
            prevSlope = slope;
          }
        }
        prevVal = val;
      }
      out.push('Turning points inside the window (sampled): ' + turning + (turning ? ' — the curve reverses direction there.' : ' — the curve runs one way across this window.'));
      const left = f(xmin);
      const right = f(xmax);
      out.push('f(' + plain(xmin, 4) + ') = ' + (Number.isFinite(left) ? plain(left, 6) : 'not defined') + ', f(' + plain(xmax, 4) + ') = ' + (Number.isFinite(right) ? plain(right, 6) : 'not defined'));
      out.push('Sampling uses 2001 evenly spaced points, so very narrow features may be missed.');
      out.push('Undefined points (holes, asymptotes) appear as gaps in the plot.');
      return out.join('\n');
    }
  });

  /* ================= 64. Odd / even / neither ================= */
  add({
    id: 'function-odd-even-neither-checker',
    name: 'Function Odd Even Neither Checker',
    group: 'Algebra Calculators',
    desc: 'Test f(−x) against f(x) and −f(x) to classify symmetry with evidence.',
    fields: [tf('expr', 'Function of x', 'x^3 - x')],
    run(v) {
      const src = String(v.expr || '');
      const out = ['Odd / Even / Neither Checker', sep('Input')];
      out.push('f(x) = ' + (src || '(empty)'));
      if (!src.trim()) {
        out.push('');
        out.push('Enter a function such as x^3 - x or cos(x).');
        return out.join('\n');
      }
      const f = (x) => safeEval(src, { x });
      const points = [0.5, 1, 1.5, 2, 2.5, 3];
      const rows = [];
      let evenOK = true;
      let oddOK = true;
      let checked = 0;
      points.forEach((x) => {
        const fp = f(x);
        const fm = f(-x);
        if (!Number.isFinite(fp) || !Number.isFinite(fm)) {
          rows.push({ x, fp, fm, even: null, odd: null });
          return;
        }
        const scale = Math.max(1, Math.abs(fp), Math.abs(fm));
        const evenOKp = Math.abs(fm - fp) <= 1e-7 * scale;
        const oddOKp = Math.abs(fm + fp) <= 1e-7 * scale;
        if (!evenOKp) evenOK = false;
        if (!oddOKp) oddOK = false;
        checked++;
        rows.push({ x, fp, fm, even: evenOKp, odd: oddOKp });
      });
      if (!checked) {
        out.push('');
        out.push('Guard: the function is not defined at the sample points, so no symmetry could be tested.');
        return out.join('\n');
      }
      out.push(sep('Evidence table'));
      out.push('  ' + pad('x', 6) + pad('f(x)', 12) + pad('f(−x)', 12) + pad('= f(x)', 8) + '= −f(x)');
      rows.forEach((r) => {
        out.push('  ' + pad(plain(r.x, 3), 6) + pad(Number.isFinite(r.fp) ? plain(r.fp, 6) : 'n/a', 12) + pad(Number.isFinite(r.fm) ? plain(r.fm, 6) : 'n/a', 12) + pad(r.even === null ? 'n/a' : r.even ? 'yes' : 'no', 8) + (r.odd === null ? 'n/a' : r.odd ? 'yes' : 'no'));
      });
      out.push(sep('Verdict'));
      const verdict = evenOK && oddOK ? 'both even and odd (only possible for the zero function on a symmetric domain)' : evenOK ? 'even' : oddOK ? 'odd' : 'neither';
      out.push('This function is ' + verdict + '.');
      if (verdict === 'even') out.push('An even function satisfies f(−x) = f(x): its graph is symmetric about the y-axis.');
      else if (verdict === 'odd') out.push('An odd function satisfies f(−x) = −f(x): its graph has 180° rotational symmetry about the origin.');
      else out.push('No simple y-axis or origin symmetry holds, so the graph matches neither pattern.');
      out.push(sep('Algebraic check'));
      let poly = null;
      try {
        poly = parsePoly(src);
      } catch (e) {
        poly = null;
      }
      if (poly) {
        const powers = [];
        poly.forEach((coef, i) => {
          if (Math.abs(coef) > 1e-12) powers.push(i);
        });
        const allEven = powers.every((p) => p % 2 === 0);
        const allOdd = powers.every((p) => p % 2 === 1);
        out.push('Polynomial powers present: ' + powers.join(', '));
        out.push(allEven ? 'Every exponent is even → the polynomial is even.' : allOdd ? 'Every exponent is odd → the polynomial is odd.' : 'Mixed even and odd exponents → neither.');
        out.push('Exact conclusion from the exponents: ' + (allEven ? 'even' : allOdd ? 'odd' : 'neither'));
      } else {
        out.push('Not a polynomial, so the numeric evidence above is the basis for the verdict.');
      }
      out.push(sep('Notes'));
      out.push('Domain matters: a function is only even or odd if its domain is symmetric about 0.');
      out.push('Most functions are neither; symmetry is a special property.');
      out.push('Even × even and odd × odd give even; even × odd gives odd.');
      return out.join('\n');
    }
  });

  /* ================= 65. Inequality solver ================= */
  add({
    id: 'inequality-solver',
    name: 'Inequality Solver',
    group: 'Algebra Calculators',
    desc: 'Solve a polynomial inequality with root analysis and signed test intervals.',
    fields: [tf('expr', 'Expression in x', 'x^2 - 4'), sf('cmp', 'Compare with 0', [['<', 'f(x) < 0'], ['<=', 'f(x) ≤ 0'], ['>', 'f(x) > 0'], ['>=', 'f(x) ≥ 0']], '<')],
    run(v) {
      const src = String(v.expr || '');
      const cmp = String(v.cmp || '<');
      const opText = { '<': '<', '<=': '≤', '>': '>', '>=': '≥' }[cmp] || '<';
      const out = ['Inequality Solver', sep('Input')];
      out.push(pStrSafe(src) + ' ' + opText + ' 0');
      let poly;
      try {
        poly = parsePoly(src);
      } catch (e) {
        out.push('');
        out.push('Could not read the expression: ' + e.message);
        return out.join('\n');
      }
      const deg = pDeg(poly);
      out.push('Degree: ' + deg);
      if (deg === 0) {
        const c = poly[0];
        const truth = cmp === '<' ? c < 0 : cmp === '<=' ? c <= 0 : cmp === '>' ? c > 0 : c >= 0;
        out.push('');
        out.push('The expression is the constant ' + plain(c, 6) + ', so the inequality is ' + (truth ? 'always true' : 'never true') + '.');
        out.push('Solution: ' + (truth ? 'all real numbers' : 'no solution'));
        return out.join('\n');
      }
      // roots
      const roots = [];
      if (deg === 1) roots.push(-poly[0] / poly[1]);
      else if (deg === 2) {
        const a = poly[2];
        const b = poly[1];
        const c = poly[0];
        const disc = b * b - 4 * a * c;
        if (disc > 1e-12) {
          roots.push((-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a));
        } else if (Math.abs(disc) <= 1e-12) roots.push(-b / (2 * a));
      } else {
        let px = -50;
        let py = pEval(poly, px);
        for (let i = 1; i <= 20000; i++) {
          const x = -50 + (100 * i) / 20000;
          const y = pEval(poly, x);
          if (Number.isFinite(y)) {
            if (Math.abs(y) < 1e-12) {
              if (!roots.some((r) => Math.abs(r - x) < 1e-5)) roots.push(x);
            } else if (py * y < 0) {
              let lo = px;
              let hi = x;
              for (let k = 0; k < 60; k++) {
                const mid = (lo + hi) / 2;
                if (Math.sign(pEval(poly, mid)) === Math.sign(pEval(poly, lo))) lo = mid; else hi = mid;
              }
              const r = (lo + hi) / 2;
              if (!roots.some((rr) => Math.abs(rr - r) < 1e-4)) roots.push(r);
            }
          }
          px = x;
          py = y;
        }
      }
      roots.sort((a, b) => a - b);
      const uniq = [];
      roots.forEach((r) => {
        if (!uniq.length || Math.abs(uniq[uniq.length - 1] - r) > 1e-6) uniq.push(r);
      });
      out.push(sep('Critical points'));
      if (!uniq.length) out.push('No real roots, so the expression keeps one sign everywhere.');
      else uniq.forEach((r, i) => out.push('  root ' + (i + 1) + ': x = ' + plain(r, 8)));
      const bounds = [-Infinity].concat(uniq, [Infinity]);
      const intervals = [];
      out.push(sep('Sign analysis'));
      for (let i = 0; i < bounds.length - 1; i++) {
        const lo = bounds[i];
        const hi = bounds[i + 1];
        let test;
        if (!Number.isFinite(lo) && !Number.isFinite(hi)) test = 0;
        else if (!Number.isFinite(lo)) test = hi - 1;
        else if (!Number.isFinite(hi)) test = lo + 1;
        else test = (lo + hi) / 2;
        const val = pEval(poly, test);
        const positive = val > 0;
        const wantPositive = cmp === '>' || cmp === '>=';
        const include = positive === wantPositive;
        const label = (Number.isFinite(lo) ? '(' + plain(lo, 6) + ', ' : '(−∞, ') + (Number.isFinite(hi) ? plain(hi, 6) + ')' : '∞)');
        out.push('  ' + pad(label, 22) + 'test x=' + pad(plain(test, 4), 8) + 'f=' + pad(plain(val, 6), 12) + (include ? 'in solution' : 'excluded'));
        if (include) intervals.push({ lo, hi });
      }
      out.push(sep('Solution set'));
      if (!intervals.length) {
        out.push('No interval satisfies the inequality: the solution is empty.');
      } else {
        const parts = intervals.map((iv) => (Number.isFinite(iv.lo) ? '(' + plain(iv.lo, 6) + ', ' : '(−∞, ') + (Number.isFinite(iv.hi) ? plain(iv.hi, 6) + ')' : '∞)'));
        const loose = cmp === '<=' || cmp === '>=';
        const pieces = intervals.map((iv) => {
          const left = Number.isFinite(iv.lo) ? (loose ? '[' : '(') + plain(iv.lo, 6) : '(−∞';
          const right = Number.isFinite(iv.hi) ? plain(iv.hi, 6) + (loose ? ']' : ')') : '∞)';
          return left + ', ' + right;
        });
        out.push(pieces.join(' ∪ '));
        out.push('Intervals in the solution: ' + intervals.length);
        if (loose && uniq.length) out.push('The critical points are included because the comparison allows equality.');
        if (!loose && uniq.length) out.push('The critical points are excluded because the comparison is strict.');
      }
      out.push(sep('Verification'));
      const samples = uniq.length ? [uniq[0] - 1, (uniq[0] + (uniq[1] !== undefined ? uniq[1] : uniq[0] + 2)) / 2, uniq[uniq.length - 1] + 1] : [0];
      samples.forEach((x) => {
        const val = pEval(poly, x);
        const truth = cmp === '<' ? val < 0 : cmp === '<=' ? val <= 0 : cmp === '>' ? val > 0 : val >= 0;
        out.push('  x = ' + pad(plain(x, 4), 8) + 'f(x) = ' + pad(plain(val, 6), 12) + (truth ? 'satisfies' : 'does not satisfy'));
      });
      out.push(sep('Notes'));
      out.push('The sign of a polynomial can only change at a root, so testing one point per interval is enough.');
      out.push('Odd-multiplicity roots change the sign; even-multiplicity roots touch the axis and keep it.');
      out.push('Roots were located by scanning −50 to 50 and bisecting each sign change.');
      return out.join('\n');
    }
  });

  /* ================= 66. Inverse function ================= */
  add({
    id: 'inverse-function-calculator',
    name: 'Inverse Function Calculator',
    group: 'Algebra Calculators',
    desc: 'Build the inverse of a linear, rational, root or cube function and verify it numerically.',
    fields: [sf('kind', 'Function family', [['linear', 'Linear: ax + b'], ['rational', 'Rational: (ax + b)/(cx + d)'], ['sqrt', 'Root: √(ax + b) + c'], ['cube', 'Cube: a·x³ + b']], 'linear'), nf('a', 'a', 2), nf('b', 'b', 3), nf('c', 'c', 1), nf('d', 'd', 2), nf('y', 'Check with y', 11)],
    run(v) {
      const kind = String(v.kind || 'linear');
      const a = num(v.a, 1);
      const b = num(v.b, 0);
      const c = num(v.c, 1);
      const d = num(v.d, 0);
      const y = num(v.y, 0);
      const out = ['Inverse Function', sep('Input')];
      let fwd = '';
      if (kind === 'linear') fwd = 'f(x) = ' + plain(a, 6) + 'x + ' + plain(b, 6);
      else if (kind === 'rational') fwd = 'f(x) = (' + plain(a, 6) + 'x + ' + plain(b, 6) + ') / (' + plain(c, 6) + 'x + ' + plain(d, 6) + ')';
      else if (kind === 'sqrt') fwd = 'f(x) = √(' + plain(a, 6) + 'x + ' + plain(b, 6) + ') + ' + plain(c, 6);
      else fwd = 'f(x) = ' + plain(a, 6) + 'x³ + ' + plain(b, 6);
      out.push(fwd);
      let inv = '';
      let f = null;
      let finv = null;
      if (kind === 'linear') {
        if (Math.abs(a) < 1e-12) {
          out.push('');
          out.push('Guard: a = 0 makes the function constant, and a constant function has no inverse.');
          return out.join('\n');
        }
        inv = 'f⁻¹(y) = (y − ' + plain(b, 6) + ') / ' + plain(a, 6);
        f = (x) => a * x + b;
        finv = (t) => (t - b) / a;
      } else if (kind === 'rational') {
        const det = a * d - b * c;
        if (Math.abs(det) < 1e-12) {
          out.push('');
          out.push('Guard: (a·d − b·c) = 0, so the fraction reduces to a constant and has no inverse.');
          return out.join('\n');
        }
        if (Math.abs(c) < 1e-12) {
          out.push('');
          out.push('Guard: c = 0 leaves a linear function; switch to the linear family for a clean inverse.');
          return out.join('\n');
        }
        inv = 'f⁻¹(y) = (−' + plain(d, 6) + 'y + ' + plain(b, 6) + ') / (' + plain(c, 6) + 'y − ' + plain(a, 6) + ')';
        f = (x) => (a * x + b) / (c * x + d);
        finv = (t) => (-d * t + b) / (c * t - a);
      } else if (kind === 'sqrt') {
        if (Math.abs(a) < 1e-12) {
          out.push('');
          out.push('Guard: a = 0 makes the function constant.');
          return out.join('\n');
        }
        inv = 'f⁻¹(y) = ((y − ' + plain(c, 6) + ')² − ' + plain(b, 6) + ') / ' + plain(a, 6) + ', for y ≥ ' + plain(c, 6);
        f = (x) => {
          const rad = a * x + b;
          return rad < 0 ? NaN : Math.sqrt(rad) + c;
        };
        finv = (t) => {
          if (t < c) return NaN;
          return ((t - c) * (t - c) - b) / a;
        };
      } else {
        if (Math.abs(a) < 1e-12) {
          out.push('');
          out.push('Guard: a = 0 makes the function constant.');
          return out.join('\n');
        }
        inv = 'f⁻¹(y) = ∛((y − ' + plain(b, 6) + ') / ' + plain(a, 6) + ')';
        f = (x) => a * x * x * x + b;
        finv = (t) => Math.cbrt((t - b) / a);
      }
      out.push(sep('Inverse'));
      out.push(inv);
      out.push(sep('Derivation'));
      out.push('1. Write y = f(x).');
      out.push('2. Solve that equation for x in terms of y.');
      out.push('3. Swap the names to read the inverse as a function of x.');
      if (kind === 'linear') out.push('   y = ax + b → x = (y − b)/a → the mapping is a straight-line reflection in y = x.');
      if (kind === 'rational') out.push('   y(cx + d) = ax + b → x(cy − a) = −dy + b → x = (−dy + b)/(cy − a).');
      if (kind === 'sqrt') out.push('   y = √(ax+b) + c → (y − c)² = ax + b → x = ((y−c)² − b)/a, only for y ≥ c.');
      if (kind === 'cube') out.push('   y = ax³ + b → x³ = (y − b)/a → x = ∛((y−b)/a).');
      out.push(sep('Verification with y = ' + plain(y, 6)));
      const xBack = finv(y);
      if (!Number.isFinite(xBack)) {
        out.push('f⁻¹(' + plain(y, 6) + ') is not defined, because the value lies outside the range of f.');
        out.push('The inverse only exists on the range of the original function.');
      } else {
        out.push('f⁻¹(' + plain(y, 6) + ') = ' + plain(xBack, 8));
        const back = f(xBack);
        out.push('f(f⁻¹(' + plain(y, 6) + ')) = ' + (Number.isFinite(back) ? plain(back, 8) : 'not defined') + (Number.isFinite(back) && Math.abs(back - y) < 1e-6 ? '  ✓ round trip' : ''));
      }
      out.push(sep('Sample round trips'));
      [1, 2, 3, 4].forEach((x) => {
        const fx = f(x);
        if (!Number.isFinite(fx)) {
          out.push('  f(' + x + ') is not defined');
          return;
        }
        const inv2 = finv(fx);
        out.push('  x=' + x + ' → f(x)=' + plain(fx, 6) + ' → f⁻¹(f(x))=' + (Number.isFinite(inv2) ? plain(inv2, 6) : 'not defined'));
      });
      out.push(sep('Domain and range swap'));
      if (kind === 'linear') {
        out.push('Domain of f: all reals; range all reals; the inverse is also all reals.');
      } else if (kind === 'rational') {
        out.push('Domain of f excludes x = ' + plain(-d / c, 6) + '; the inverse excludes y = ' + plain(a / c, 6) + '.');
      } else if (kind === 'sqrt') {
        out.push('Domain of f: x ≥ ' + plain(-b / a, 6) + '; range y ≥ ' + plain(c, 6) + '. The inverse uses exactly those bounds.');
      } else {
        out.push('Domain of f: all reals; range all reals, so the inverse is defined everywhere.');
      }
      out.push(sep('Graph note'));
      out.push('The graph of f⁻¹ is the reflection of the graph of f in the line y = x.');
      out.push('Only one-to-one functions have inverses; restricting the domain of an even or periodic function is the usual way to create one.');
      return out.join('\n');
    }
  });

  /* ================= 67. Linear equation ================= */
  add({
    id: 'linear-equation-solver',
    name: 'Linear Equation Solver',
    group: 'Algebra Calculators',
    desc: 'Solve ax + b = cx + d with collected terms, check and special cases.',
    fields: [nf('a', 'a (left coefficient)', 2), nf('b', 'b (left constant)', 3), nf('c', 'c (right coefficient)', 0), nf('d', 'd (right constant)', 11)],
    run(v) {
      const a = num(v.a, 0);
      const b = num(v.b, 0);
      const c = num(v.c, 0);
      const d = num(v.d, 0);
      const out = ['Linear Equation Solver', sep('Equation')];
      const term = (coef, constTerm, first) => {
        let s = '';
        if (Math.abs(coef) > 1e-12) {
          const absCoef = Math.abs(coef);
          s += (coef < 0 ? (first ? '−' : ' − ') : (first ? '' : ' + ')) + (absCoef === 1 ? '' : plain(absCoef, 6)) + 'x';
        }
        if (Math.abs(constTerm) > 1e-12) {
          if (s) s += constTerm < 0 ? ' − ' + plain(Math.abs(constTerm), 6) : ' + ' + plain(constTerm, 6);
          else s += (constTerm < 0 ? '−' : '') + plain(Math.abs(constTerm), 6);
        }
        return s || (first ? '0' : '0');
      };
      out.push(term(a, b, true) + ' = ' + term(c, d, true));
      const left = a - c;
      const right = d - b;
      out.push(sep('Collect like terms'));
      out.push('Move the x terms to the left and the plain numbers to the right:');
      out.push('  (' + plain(a, 6) + ' − ' + plain(c, 6) + ')x = ' + plain(d, 6) + ' − ' + plain(b, 6));
      out.push('  ' + plain(left, 6) + 'x = ' + plain(right, 6));
      out.push(sep('Solution'));
      if (Math.abs(left) < 1e-12) {
        if (Math.abs(right) < 1e-12) {
          out.push('Both sides are identical, so every real x satisfies the equation.');
          out.push('Solution set: all real numbers (infinitely many solutions).');
        } else {
          out.push('The x terms cancel and leave ' + plain(right, 6) + ' = 0, which is false.');
          out.push('So the equation has no solution.');
        }
        return out.join('\n');
      }
      const x = right / left;
      out.push('x = ' + plain(right, 6) + ' / ' + plain(left, 6) + ' = ' + plain(x, 10));
      out.push(sep('Verification'));
      const lhs = a * x + b;
      const rhs = c * x + d;
      out.push('Left side: ' + plain(a, 6) + ' × ' + plain(x, 6) + ' + ' + plain(b, 6) + ' = ' + plain(lhs, 8));
      out.push('Right side: ' + plain(c, 6) + ' × ' + plain(x, 6) + ' + ' + plain(d, 6) + ' = ' + plain(rhs, 8));
      out.push('Both sides agree: ' + (Math.abs(lhs - rhs) < 1e-9 ? 'yes' : 'no'));
      out.push(sep('Step-by-step'));
      out.push(Math.abs(c) < 1e-12 ? '1. There is no x term on the right, so nothing is moved there.' : '1. Subtract ' + plain(c, 6) + 'x from both sides.');
      out.push('2. Subtract ' + plain(b, 6) + ' from both sides.');
      out.push('3. Divide both sides by ' + plain(left, 6) + '.');
      out.push('Result: x = ' + plain(x, 10));
      out.push(sep('Notes'));
      out.push('A single intersection point means one solution, parallel lines mean none, and identical lines mean infinitely many.');
      out.push('Slope of the left side: ' + plain(a, 6) + ', slope of the right side: ' + plain(c, 6) + '.');
      out.push(Math.abs(a - c) < 1e-12 ? 'Equal slopes with different intercepts would be parallel; here they are handled above.' : 'Different slopes guarantee exactly one crossing.');
      return out.join('\n');
    }
  });

  /* ================= 68. Literal equation ================= */
  add({
    id: 'literal-equation-solver',
    name: 'Literal Equation Solver',
    group: 'Algebra Calculators',
    desc: 'Rearrange a formula for a chosen variable using numeric trials and linear isolation.',
    fields: [tf('eq', 'Equation with variables', 'A = P(1 + r t)'), tf('target', 'Solve for', 't'), af('values', 'Known values, one per line', 'A=1200\nP=1000\nr=0.05')],
    run(v) {
      const eq = String(v.eq || '');
      const target = String(v.target || '').trim().toLowerCase();
      const out = ['Literal Equation Solver', sep('Input')];
      out.push('Equation: ' + eq);
      out.push('Solve for: ' + (target || '(none)'));
      if (!eq.includes('=') || !target) {
        out.push('');
        out.push('Provide one equation with an equals sign and the variable to isolate.');
        return out.join('\n');
      }
      const parts = eq.split('=');
      if (parts.length !== 2) {
        out.push('');
        out.push('Use exactly one equals sign.');
        return out.join('\n');
      }
      const vars = {};
      linesList(v.values).map((l) => l.trim()).filter(Boolean).forEach((line) => {
        const m = line.match(/^([A-Za-z][A-Za-z0-9_]*)\s*=\s*(-?[0-9.]+)$/);
        if (m) vars[m[1].toLowerCase()] = num(m[2], 0);
      });
      out.push('Known values: ' + (Object.keys(vars).length ? Object.keys(vars).map((k) => k + '=' + plain(vars[k], 6)).join(', ') : 'none given'));
      const lhs = parts[0];
      const rhs = parts[1];
      if (!new RegExp('(^|[^a-z])' + target + '([^a-z]|$)', 'i').test((lhs + '=' + rhs).toLowerCase())) {
        out.push('');
        out.push('The variable "' + target + '" does not appear in the equation.');
        return out.join('\n');
      }
      const f = (t) => {
        const local = Object.assign({}, vars);
        local[target] = t;
        return evalExpr(lhs, local) - evalExpr(rhs, local);
      };
      let f0;
      let f1;
      let f2;
      try {
        f0 = f(0);
        f1 = f(1);
        f2 = f(2);
      } catch (e) {
        out.push('');
        out.push('Could not evaluate the equation: ' + e.message);
        out.push('Check that every other variable has a value in the list.');
        return out.join('\n');
      }
      out.push(sep('Checking linearity in ' + target));
      out.push('f(' + target + ') = LHS − RHS evaluated at three trial values:');
      out.push('  ' + target + ' = 0 → ' + plain(f0, 8));
      out.push('  ' + target + ' = 1 → ' + plain(f1, 8));
      out.push('  ' + target + ' = 2 → ' + plain(f2, 8));
      const slope = f1 - f0;
      const linear = Math.abs(f2 - (2 * f1 - f0)) < 1e-7 * Math.max(1, Math.abs(f2));
      out.push('Second difference (should be 0 for a linear relation): ' + plain(f2 - 2 * f1 + f0, 10));
      out.push('Relation is linear in ' + target + ': ' + (linear ? 'yes' : 'no'));
      out.push(sep('Isolation'));
      if (!linear) {
        out.push('The equation is not linear in ' + target + ', so a single division will not isolate it.');
        out.push('Scanning for a solution instead:');
        let prevT = -20;
        let prevY = f(prevT);
        let found = null;
        for (let t = -20 + 0.05; t <= 20; t += 0.05) {
          const y = f(t);
          if (Number.isFinite(y) && Number.isFinite(prevY) && prevY * y < 0) {
            let lo = prevT;
            let hi = t;
            for (let k = 0; k < 60; k++) {
              const mid = (lo + hi) / 2;
              if (Math.sign(f(mid)) === Math.sign(f(lo))) lo = mid; else hi = mid;
            }
            found = (lo + hi) / 2;
            break;
          }
          prevT = t;
          prevY = y;
        }
        out.push(found === null ? 'No root was found between −20 and 20.' : target + ' ≈ ' + plain(found, 8) + '  (residual ' + plain(f(found), 10) + ')');
        return out.join('\n');
      }
      if (Math.abs(slope) < 1e-12) {
        out.push('The ' + target + ' terms cancel out, so the equation is ' + (Math.abs(f0) < 1e-9 ? 'true for every value' : 'false for every value') + '.');
        return out.join('\n');
      }
      const sol = -f0 / slope;
      out.push('Treat the relation as f(' + target + ') = ' + plain(slope, 8) + '·' + target + ' + ' + plain(f0, 8) + '.');
      out.push('Setting it to zero: ' + target + ' = −(' + plain(f0, 8) + ') / ' + plain(slope, 8) + ' = ' + plain(sol, 10));
      out.push(sep('Check'));
      const residual = f(sol);
      out.push('f(' + plain(sol, 6) + ') = ' + plain(residual, 10) + ' (should be 0)');
      const local = Object.assign({}, vars);
      local[target] = sol;
      out.push('Left side: ' + plain(evalExpr(lhs, local), 8));
      out.push('Right side: ' + plain(evalExpr(rhs, local), 8));
      out.push(sep('Rearranged form'));
      out.push(target + ' = ' + plain(sol, 8) + ' when the other values are as given.');
      out.push('Symbolically, collect the ' + target + ' terms on one side, move the remaining terms to the other, then divide by the collected coefficient.');
      out.push(sep('Notes'));
      out.push('This tool solves literal equations that are linear in the chosen variable, which covers most formulas.');
      out.push('Substitute the known values first, then isolate — the arithmetic stays the same either way.');
      out.push('Keep units consistent: dividing by a rate leaves the matching time unit.');
      return out.join('\n');
    }
  });

  /* ================= 69. Mixture problem ================= */
  add({
    id: 'mixture-problem-solver',
    name: 'Mixture Problem Solver',
    group: 'Algebra Calculators',
    desc: 'Alligation: how much of two strengths to blend for a target concentration.',
    fields: [nf('c1', 'First concentration (%)', 10), nf('c2', 'Second concentration (%)', 50), nf('target', 'Target concentration (%)', 25), nf('total', 'Total mixture amount', 200)],
    run(v) {
      const c1 = num(v.c1, 0);
      const c2 = num(v.c2, 0);
      const t = num(v.target, 0);
      const total = num(v.total, 0);
      const out = ['Mixture Problem (Alligation)', sep('Input')];
      out.push('Solution 1: ' + plain(c1, 6) + '%');
      out.push('Solution 2: ' + plain(c2, 6) + '%');
      out.push('Target: ' + plain(t, 6) + '%');
      out.push('Total amount: ' + plain(total, 6));
      if ([c1, c2, t].some((x) => x < 0 || x > 100)) {
        out.push('');
        out.push('Guard: concentrations must lie between 0% and 100%.');
        return out.join('\n');
      }
      if (total <= 0) {
        out.push('');
        out.push('Guard: the total mixture amount must be positive.');
        return out.join('\n');
      }
      if (Math.abs(c1 - c2) < 1e-12) {
        out.push('');
        out.push('Guard: both solutions have the same strength, so no blend can change the concentration.');
        out.push('Any split of the total gives ' + plain(c1, 4) + '%.');
        return out.join('\n');
      }
      const lo = Math.min(c1, c2);
      const hi = Math.max(c1, c2);
      if (t < lo - 1e-12 || t > hi + 1e-12) {
        out.push('');
        out.push('No blend can reach ' + plain(t, 4) + '%.');
        out.push('Mixing ' + plain(c1, 4) + '% and ' + plain(c2, 4) + '% gives results only between ' + plain(lo, 4) + '% and ' + plain(hi, 4) + '%.');
        return out.join('\n');
      }
      const x = (total * (c2 - t)) / (c2 - c1);
      const y = total - x;
      out.push(sep('Amounts'));
      out.push('Solution 1 (' + plain(c1, 4) + '%): ' + plain(x, 6) + ' units');
      out.push('Solution 2 (' + plain(c2, 4) + '%): ' + plain(y, 6) + ' units');
      out.push('Ratio solution 1 : solution 2 = ' + plain(x, 4) + ' : ' + plain(y, 4) + ' ≈ ' + plain(safeDiv(x, y, 0), 4) + ' : 1');
      out.push(sep('Alligation cross'));
      out.push('  |' + plain(c1, 4) + '%            ' + plain(c2, 4) + '%|');
      out.push('  |     \\        /     |');
      out.push('  |      ' + plain(t, 4) + '%       |');
      out.push('  |     /        \\     |');
      out.push('  parts: ' + plain(Math.abs(c2 - t), 4) + ' of ' + plain(c1, 4) + '% and ' + plain(Math.abs(t - c1), 4) + ' of ' + plain(c2, 4) + '%');
      out.push('The differences across the cross give the ratio ' + plain(Math.abs(c2 - t), 4) + ' : ' + plain(Math.abs(t - c1), 4) + '.');
      out.push(sep('Algebraic check'));
      out.push('x + y = ' + plain(total, 4) + ' and ' + plain(c1, 4) + 'x + ' + plain(c2, 4) + 'y = ' + plain(t * total, 6));
      out.push('Substituting y = ' + plain(total, 4) + ' − x gives x = ' + plain(total, 4) + '·(' + plain(c2, 4) + ' − ' + plain(t, 4) + ')/(' + plain(c2, 4) + ' − ' + plain(c1, 4) + ') = ' + plain(x, 6));
      const carried = (x * c1 + y * c2) / 100;
      out.push('Solute carried: ' + plain(carried, 6) + ' units, which is ' + plain((carried / total) * 100, 6) + '% of ' + plain(total, 4));
      out.push(sep('Sensitivity'));
      out.push('Raising the target by 1 point moves ' + plain(Math.abs(total / (c2 - c1)), 4) + ' units from one solution to the other.');
      out.push('If the target equals one of the strengths, that solution alone is used.');
      out.push(sep('Notes'));
      out.push('Alligation only works for two sources. For three or more, set up one equation per component.');
      out.push('Percentages must share the same basis (both by volume or both by mass).');
      return out.join('\n');
    }
  });

  /* ================= 70. Polar equation plotter ================= */
  add({
    id: 'polar-equation-plotter',
    name: 'Polar Equation Plotter',
    group: 'Algebra Calculators',
    desc: 'Sample a polar curve, tabulate r(θ), plot it and compute the enclosed area.',
    fields: [sf('curve', 'Curve', [['cardioid', 'Cardioid: r = a(1 + cos θ)'], ['rose', 'Rose: r = a·cos(nθ)'], ['circle', 'Circle: r = a'], ['limacon', 'Limaçon: r = a + b·cos θ'], ['spiral', 'Spiral: r = a·e^(bθ)'], ['lemniscate', 'Lemniscate: r² = a²cos(2θ)']], 'rose'), nf('a', 'a', 2), nf('b', 'b', 1), nf('n', 'n (rose petals)', 3)],
    run(v) {
      const curve = String(v.curve || 'rose');
      const a = num(v.a, 1);
      const b = num(v.b, 1);
      const n = Math.max(1, Math.floor(num(v.n, 3)));
      const out = ['Polar Equation Plotter', sep('Curve')];
      const desc = {
        cardioid: 'r = ' + plain(a, 4) + '(1 + cos θ)',
        rose: 'r = ' + plain(a, 4) + '·cos(' + n + 'θ)',
        circle: 'r = ' + plain(a, 4),
        limacon: 'r = ' + plain(a, 4) + ' + ' + plain(b, 4) + '·cos θ',
        spiral: 'r = ' + plain(a, 4) + '·e^(' + plain(b, 4) + 'θ)',
        lemniscate: 'r² = ' + plain(a, 4) + '²·cos(2θ)'
      }[curve] || 'r = ' + plain(a, 4);
      out.push(desc);
      const rOf = (theta) => {
        if (curve === 'cardioid') return a * (1 + Math.cos(theta));
        if (curve === 'rose') return a * Math.cos(n * theta);
        if (curve === 'circle') return a;
        if (curve === 'limacon') return a + b * Math.cos(theta);
        if (curve === 'spiral') return a * Math.exp(b * theta);
        const val = a * a * Math.cos(2 * theta);
        return val < 0 ? NaN : Math.sqrt(val);
      };
      const period = curve === 'rose' ? (n % 2 === 0 ? 2 * Math.PI : Math.PI) : curve === 'spiral' ? 4 * Math.PI : 2 * Math.PI;
      out.push('Sampled over θ from 0 to ' + plain(period, 4) + ' rad (' + plain((period * 180) / Math.PI, 1) + '°)');
      out.push('Degrees are converted with θ_rad = θ_deg × π/180.');
      out.push(sep('Table'));
      out.push('  ' + pad('θ°', 6) + padL('θ rad', 10) + padL('r', 14));
      const samples = curve === 'spiral' ? 16 : 12;
      for (let i = 0; i <= samples; i++) {
        const deg = ((period * 180) / Math.PI) * (i / samples);
        const th = (deg * Math.PI) / 180;
        const r = rOf(th);
        out.push('  ' + pad(plain(deg, 0), 6) + padL(plain(th, 4), 10) + padL(Number.isFinite(r) ? plain(r, 6) : 'not real', 14));
      }
      out.push(sep('Shape analysis'));
      let maxR = -Infinity;
      let minR = Infinity;
      let maxAt = 0;
      let zeroCrossings = 0;
      const steps = 4000;
      let prev = rOf(0);
      for (let i = 0; i <= steps; i++) {
        const th = (period * i) / steps;
        const r = rOf(th);
        if (Number.isFinite(r)) {
          if (r > maxR) { maxR = r; maxAt = th; }
          if (r < minR) minR = r;
          if (Number.isFinite(prev) && prev * r < 0) zeroCrossings++;
        }
        prev = r;
      }
      out.push('Maximum r: ' + plain(maxR, 6) + ' at θ = ' + plain(maxAt, 4) + ' rad (' + plain((maxAt * 180) / Math.PI, 1) + '°)');
      out.push('Minimum r: ' + plain(minR, 6) + (minR < 0 ? ' (negative r plots through the origin on the opposite ray)' : ''));
      out.push('Sign changes of r inside one period: ' + zeroCrossings);
      if (curve === 'rose') {
        const petals = n % 2 === 0 ? 2 * n : n;
        out.push('Petals for r = a·cos(nθ): ' + petals + ' when n = ' + n + ' (' + (n % 2 === 0 ? 'n even → 2n petals' : 'n odd → n petals') + ').');
      }
      if (curve === 'cardioid') out.push('A cardioid is a limaçon with equal a and b, and its cusp points away from the cosine maximum.');
      if (curve === 'limacon') {
        const ratio = safeDiv(b, a, 0);
        out.push('Limaçon type: ' + (Math.abs(ratio) > 1 ? 'inner loop (b/a > 1)' : Math.abs(ratio) === 1 ? 'cardioid (b/a = 1)' : 'dimpled or convex (b/a < 1)'));
      }
      if (curve === 'lemniscate') out.push('The lemniscate exists only where cos(2θ) ≥ 0, i.e. around the polar axis and opposite it.');
      if (curve === 'spiral') out.push('An Archimedean-style logarithmic spiral never closes; the window here is four turns.');
      out.push(sep('Enclosed area'));
      let area = 0;
      const N = 2000;
      for (let i = 0; i < N; i++) {
        const t1 = (period * i) / N;
        const t2 = (period * (i + 1)) / N;
        const tm = (t1 + t2) / 2;
        const r1 = rOf(t1);
        const r2 = rOf(t2);
        const rm = rOf(tm);
        const f = (t, r) => (Number.isFinite(r) ? r * r : 0);
        area += ((t2 - t1) / 6) * (f(t1, r1) + 4 * f(tm, rm) + f(t2, r2));
      }
      area *= 0.5;
      out.push('A = ½ ∫ r² dθ over the sampled period = ' + plain(area, 8));
      if (curve === 'circle') out.push('Exact check: πa² = ' + plain(Math.PI * a * a, 8));
      if (curve === 'cardioid') out.push('Exact check: (3/2)πa² = ' + plain(1.5 * Math.PI * a * a, 8));
      if (curve === 'rose' && a > 0) out.push('Exact check: ' + (n % 2 === 0 ? 'πa²/2' : 'πa²/4') + ' = ' + plain(Math.PI * a * a / (n % 2 === 0 ? 2 : 4), 8));
      out.push(sep('Polar plot (r against θ)'));
      asciiPlot((th) => rOf(th), 0, period, 43, 9).forEach((line) => out.push('  ' + line));
      out.push(sep('Notes'));
      out.push('Negative r values are legitimate in polar form: the point lies on the opposite ray.');
      out.push('The area formula counts each region once over a full period; for roses the petals overlap when r is negative.');
      out.push('Cartesian conversion: x = r·cos θ, y = r·sin θ.');
      return out.join('\n');
    }
  });

  /* ================= 71. Polynomial factoring ================= */
  add({
    id: 'polynomial-factoring-calculator',
    name: 'Polynomial Factoring Calculator',
    group: 'Algebra Calculators',
    desc: 'Factor a polynomial over the rationals with the rational root test and synthetic division.',
    fields: [tf('coef', 'Coefficients (highest power first)', '1, -6, 11, -6')],
    run(v) {
      const coef = coefList(v.coef);
      const out = ['Polynomial Factoring', sep('Input')];
      if (coef.length < 2) {
        out.push('Give at least two coefficients, highest power first, for example 1, -6, 11, -6.');
        return out.join('\n');
      }
      let desc = coef.slice();
      while (desc.length > 1 && Math.abs(desc[0]) < 1e-14) desc.shift();
      const deg = desc.length - 1;
      out.push('Polynomial: ' + pStr(desc.slice().reverse()));
      out.push('Degree: ' + deg);
      if (desc.some((x) => !Number.isInteger(x))) {
        out.push('');
        out.push('Guard: this factoriser works with whole-number coefficients.');
        return out.join('\n');
      }
      if (deg === 1) {
        out.push('');
        out.push('A linear polynomial cannot be factored further: ' + pStr(desc.slice().reverse()));
        return out.join('\n');
      }
      const lead = desc[0];
      const constant = desc[deg];
      out.push(sep('Rational root theorem'));
      out.push('Any rational root p/q has p dividing the constant term ' + constant + ' and q dividing the leading coefficient ' + lead + '.');
      const pDiv = divisors(Math.abs(constant) || 1);
      const qDiv = divisors(Math.abs(lead) || 1);
      const cands = [];
      pDiv.forEach((p) => qDiv.forEach((q) => {
        [p / q, -p / q].forEach((x) => {
          if (!cands.some((y) => Math.abs(y - x) < 1e-12)) cands.push(x);
        });
      }));
      out.push('Candidates: ' + cands.slice(0, 16).map((x) => plain(x, 4)).join(', ') + (cands.length > 16 ? ' …' : ''));
      const rootList = [];
      let work = desc.slice();
      let guard = 0;
      while (work.length > 1 && guard++ < 40) {
        const c = work[work.length - 1];
        const l = work[0];
        let hit = null;
        for (const r of cands) {
          if (Math.abs(evalDesc(work, r)) < 1e-9) { hit = r; break; }
        }
        if (hit === null) break;
        out.push(sep('Synthetic division by (x − ' + plain(hit, 6) + ')'));
        const q = [work[0]];
        const rows = [];
        for (let k = 1; k < work.length - 1; k++) {
          const bring = q[k - 1];
          const prod = bring * hit;
          const next = work[k] + prod;
          q.push(next);
          rows.push('  ' + pad('bring ' + plain(bring, 4), 16) + pad('× ' + plain(hit, 4) + ' = ' + plain(prod, 4), 20) + 'add to ' + plain(work[k], 4) + ' → ' + plain(next, 4));
        }
        rows.forEach((r) => out.push(r));
        out.push('  quotient: ' + pStr(q.slice().reverse()) + ', remainder 0');
        const qInt = q.map((x) => Math.round(x));
        rootList.push(hit);
        work = qInt;
        out.push('  remaining polynomial: ' + pStr(work.slice().reverse()) + ' (degree ' + (work.length - 1) + ')');
        if (work.length === 1) break;
      }
      out.push(sep('Factored form'));
      const fracOf = (x) => {
        for (let q2 = 1; q2 <= 12; q2++) {
          const p2 = x * q2;
          if (Math.abs(p2 - Math.round(p2)) < 1e-9) return { p: Math.round(p2), q: q2 };
        }
        return null;
      };
      let remain = work.slice();
      const factorPolys = [];
      const factorTexts = [];
      rootList.forEach((r) => {
        const fr = fracOf(r);
        if (fr && fr.q > 1) {
          const splits = remain.every((cn) => Math.abs(cn / fr.q - Math.round(cn / fr.q)) < 1e-9);
          if (splits) {
            remain = remain.map((cn) => cn / fr.q);
            factorPolys.push([-fr.p, fr.q]);
            factorTexts.push('(' + fr.q + 'x ' + (fr.p < 0 ? '+ ' + Math.abs(fr.p) : '− ' + fr.p) + ')');
            return;
          }
        }
        if (fr && fr.q === 1) {
          factorPolys.push([-fr.p, 1]);
          factorTexts.push('(x ' + (fr.p < 0 ? '+ ' + Math.abs(fr.p) : '− ' + fr.p) + ')');
          return;
        }
        factorPolys.push([-r, 1]);
        factorTexts.push('(x − ' + plain(r, 6) + ')');
      });
      const remainIsConst = remain.length === 1;
      const constFactor = remainIsConst ? remain[0] : null;
      const constStr = constFactor !== null && Math.abs(constFactor - 1) > 1e-12 ? (Math.abs(constFactor + 1) < 1e-12 ? '−' : plain(constFactor, 6)) : '';
      const displayParts = [];
      if (constStr) displayParts.push(constStr);
      factorTexts.forEach((t) => displayParts.push(t));
      if (!remainIsConst) displayParts.push('(' + pStr(remain.slice().reverse()) + ')');
      out.push(displayParts.length ? displayParts.join('') : pStr(desc.slice().reverse()));
      if (!rootList.length) out.push('No rational roots were found, so the polynomial does not split over the rationals with these candidates.');
      out.push(sep('Roots found'));
      out.push(rootList.length ? rootList.map((r, i) => 'x' + (i + 1) + ' = ' + plain(r, 6)).join(', ') : 'none with the rational root test');
      if (remain.length === 3) {
        const A = remain[0];
        const B = remain[1];
        const C = remain[2];
        const disc = B * B - 4 * A * C;
        out.push(sep('Remaining quadratic'));
        out.push(pStr(remain.slice().reverse()) + ' has discriminant ' + plain(disc, 6));
        if (disc >= 0) {
          out.push('Its real roots: ' + plain((-B + Math.sqrt(disc)) / (2 * A), 6) + ' and ' + plain((-B - Math.sqrt(disc)) / (2 * A), 6));
        } else {
          out.push('Its roots are complex: ' + plain(-B / (2 * A), 6) + ' ± ' + plain(Math.sqrt(-disc) / (2 * Math.abs(A)), 6) + 'i');
          out.push('So this quadratic is irreducible over the reals.');
        }
      }
      out.push(sep('Verification'));
      const asc = desc.slice().reverse();
      let rebuiltAsc = remainIsConst ? [constFactor] : remain.slice().reverse();
      factorPolys.forEach((fac) => { rebuiltAsc = pMul(rebuiltAsc, fac); });
      out.push('Multiplying the factors back together: ' + pStr(rebuiltAsc));
      out.push('Matches the original: ' + (rebuiltAsc.length === asc.length && rebuiltAsc.every((x, i) => Math.abs(x - asc[i]) < 1e-9) ? 'yes' : 'no'));
      [0, 1, 2].forEach((x) => out.push('  at x=' + x + ': original ' + plain(evalDesc(desc, x), 6) + ', rebuilt ' + plain(evalDesc(rebuiltAsc.slice().reverse(), x), 6)));
      out.push(sep('Notes'));
      out.push('Synthetic division reduces the degree by one each time a root is removed.');
      out.push('Multiplicity is preserved: a repeated root appears once per division.');
      out.push('Over the reals, every polynomial of odd degree has at least one real root.');
      return out.join('\n');
    }
  });

  /* ================= 72. Polynomial long division ================= */
  add({
    id: 'polynomial-long-division-calculator',
    name: 'Polynomial Long Division Calculator',
    group: 'Algebra Calculators',
    desc: 'Divide one polynomial by another and show each subtraction step with the remainder.',
    fields: [tf('dividend', 'Dividend coefficients (highest power first)', '2, -3, 0, 5'), tf('divisor', 'Divisor coefficients (highest power first)', '1, -2')],
    run(v) {
      const rawA = coefList(v.dividend);
      const rawB = coefList(v.divisor);
      const out = ['Polynomial Long Division', sep('Input')];
      if (rawA.length < 1 || rawB.length < 1 || rawB.every((x) => Math.abs(x) < 1e-14)) {
        out.push('Give non-zero coefficients for both polynomials, highest power first.');
        out.push('Example dividend 2, -3, 0, 5 and divisor 1, -2.');
        return out.join('\n');
      }
      let A = rawA.slice();
      while (A.length > 1 && Math.abs(A[0]) < 1e-14) A.shift();
      let B = rawB.slice();
      while (B.length > 1 && Math.abs(B[0]) < 1e-14) B.shift();
      out.push('Dividend: ' + pStr(A.slice().reverse()) + '   (degree ' + (A.length - 1) + ')');
      out.push('Divisor: ' + pStr(B.slice().reverse()) + '   (degree ' + (B.length - 1) + ')');
      if (A.length < B.length) {
        out.push('');
        out.push('The divisor has a higher degree than the dividend, so the quotient is 0.');
        out.push('Remainder: ' + pStr(A.slice().reverse()));
        out.push('That is, ' + pStr(A.slice().reverse()) + ' = (' + pStr(B.slice().reverse()) + ')(0) + (' + pStr(A.slice().reverse()) + ').');
        return out.join('\n');
      }
      const qDeg = A.length - B.length;
      const quotient = new Array(qDeg + 1).fill(0);
      let work = A.slice();
      out.push(sep('Setup'));
      out.push('Divide the leading term of the remainder by the leading term of the divisor, multiply back, then subtract.');
      let step = 0;
      const steps = [];
      while (work.length >= B.length && work.some((x) => Math.abs(x) > 1e-14) && step < 40) {
        const shift = work.length - B.length;
        const coef = work[0] / B[0];
        quotient[qDeg - (A.length - work.length)] = coef;
        const prod = B.map((x) => x * coef);
        const padded = prod.concat(new Array(shift).fill(0));
        const subtracted = work.map((x, i) => x - (padded[i] || 0));
        steps.push({
          step: step + 1,
          before: pStr(work.slice().reverse()),
          term: (Math.abs(coef - 1) < 1e-12 && shift > 0 ? '' : Math.abs(coef + 1) < 1e-12 && shift > 0 ? '−' : plain(coef, 6)) + (shift > 0 ? (shift === 1 ? 'x' : 'x^' + shift) : ''),
          product: pStr(padded.slice().reverse()),
          after: pStr(subtracted.slice().reverse())
        });
        work = subtracted;
        while (work.length > 1 && Math.abs(work[0]) < 1e-12) work.shift();
        step++;
        if (Math.abs(coef) < 1e-14) break;
      }
      out.push(sep('Steps'));
      steps.forEach((s) => {
        out.push('  Step ' + s.step + ':');
        out.push('    remainder: ' + s.before);
        out.push('    leading term ÷ leading term = ' + s.term);
        out.push('    subtract ' + s.term + ' × divisor = ' + s.product);
        out.push('    new remainder: ' + s.after);
      });
      const quot = pTrim(quotient);
      const rem = work.every((x) => Math.abs(x) < 1e-12) ? [0] : work;
      const quotDesc = quot.slice().reverse();
      const remDesc = rem;
      out.push(sep('Result'));
      out.push('Quotient: ' + pStr(quot));
      out.push('Remainder: ' + pStr(rem));
      out.push('Degrees: dividend ' + (A.length - 1) + ', divisor ' + (B.length - 1) + ', quotient ' + pDeg(quot) + ', remainder ' + pDeg(rem));
      out.push('Degree check: ' + (A.length - 1) + ' = ' + (B.length - 1) + ' + ' + pDeg(quot) + ', and the remainder degree is below ' + (B.length - 1) + '.');
      out.push(sep('Division identity'));
      out.push('Dividend = divisor × quotient + remainder');
      const ascA = A.slice().reverse();
      const rebuiltAsc = pAdd(pMul(B.slice().reverse(), quot), rem.slice().reverse());
      out.push(pStr(ascA) + ' = (' + pStr(B.slice().reverse()) + ')(' + pStr(quot) + ') + (' + pStr(rem) + ')');
      out.push('Rebuilt: ' + pStr(rebuiltAsc) + ' → ' + (rebuiltAsc.length === ascA.length && rebuiltAsc.every((x, i) => Math.abs(x - ascA[i]) < 1e-9) ? 'matches the dividend' : 'does not match, check the inputs'));
      out.push(sep('Numeric verification'));
      [-2, 0, 1, 3].forEach((x) => {
        const lhs = evalDesc(A, x);
        const rhs = evalDesc(B, x) * evalDesc(quotDesc, x) + evalDesc(rem, x);
        out.push('  x=' + pad(String(x), 3) + 'dividend ' + pad(plain(lhs, 6), 12) + 'product + remainder ' + plain(rhs, 6) + (Math.abs(lhs - rhs) < 1e-6 ? '  ✓' : '  ✗'));
      });
      out.push(sep('Meaning'));
      out.push('The remainder theorem: the remainder of dividing by (x − k) equals the dividend evaluated at k.');
      if (B.length === 2 && Math.abs(B[0] - 1) < 1e-12) {
        out.push('Here the divisor is x − ' + plain(-B[1], 4) + ', so the remainder ' + pStr(rem) + ' should equal the dividend at x = ' + plain(-B[1], 4) + ': ' + plain(evalDesc(A, -B[1]), 6));
      } else {
        out.push('Long division works for any divisor; the remainder always has a lower degree than the divisor.');
      }
      out.push('The division algorithm guarantees a unique quotient and remainder for non-zero divisors.');
      return out.join('\n');
    }
  });
})();
