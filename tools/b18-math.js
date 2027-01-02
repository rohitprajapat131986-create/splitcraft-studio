(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B18_HELPERS;
  const add = window.B18_ADD;
  const G = 'Math Lab Advanced (B18)';

  const PI = Math.PI;
  const E = Math.E;
  const nf = (x, d = 4) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    if (Math.abs(r) < 1e-12) return '0';
    const a = Math.abs(r);
    if (a >= 1e12 || a < 1e-9) return r.toExponential(4);
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const pc = (x, d = 2) => (Number.isFinite(Number(x)) ? nf(Number(x) * 100, d) + '%' : 'n/a');
  const rad = (d) => Number(d) * PI / 180;
  const deg = (r) => Number(r) * 180 / PI;
  const SUM = (a) => a.reduce((s, x) => s + x, 0);
  const MEAN = (a) => (a.length ? SUM(a) / a.length : 0);
  const MEDIAN = (a) => quantile(a, 0.5);
  const quantile = (a, p) => {
    const b = a.slice().sort((x, y) => x - y);
    if (!b.length) return 0;
    const pos = (b.length - 1) * clamp(p, 0, 1);
    const lo = Math.floor(pos), hi = Math.ceil(pos);
    return b[lo] + (b[hi] - b[lo]) * (pos - lo);
  };
  const variance = (a, sample = true) => {
    if (a.length < 2) return 0;
    const m = MEAN(a);
    const ss = a.reduce((s, x) => s + (x - m) * (x - m), 0);
    return ss / (sample ? a.length - 1 : a.length);
  };
  const sd = (a, sample = true) => Math.sqrt(variance(a, sample));
  const modes = (a) => {
    const m = new Map();
    a.forEach((x) => m.set(x, (m.get(x) || 0) + 1));
    let best = 0;
    m.forEach((c) => { if (c > best) best = c; });
    if (best <= 1) return [];
    const out = [];
    m.forEach((c, x) => { if (c === best) out.push(x); });
    return out.sort((x, y) => x - y);
  };
  const gcd = (a, b) => {
    a = Math.abs(Math.round(Number(a) || 0));
    b = Math.abs(Math.round(Number(b) || 0));
    while (b) { const t = a % b; a = b; b = t; }
    return a || 1;
  };
  const lcm = (a, b) => (a && b ? Math.abs(Math.round(a) * Math.round(b)) / gcd(a, b) : 0);
  const factorial = (n) => {
    n = Number(n);
    if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  const bigComb = (n, k) => {
    n = Math.round(n); k = Math.round(k);
    if (k < 0 || k > n || n < 0) return 0n;
    k = Math.min(k, n - k);
    let r = 1n;
    for (let i = 0; i < k; i++) r = (r * BigInt(n - i)) / BigInt(i + 1);
    return r;
  };
  const parseNums = (s) => String(s == null ? '' : s).split(/[\s,;]+/)
    .map((t) => t.trim()).filter(Boolean).map(Number).filter((x) => Number.isFinite(x));
  const parseLines = (s) => String(s == null ? '' : s).replace(/\r/g, '').split('\n').map((t) => t.trim()).filter(Boolean);
  const safe = (fn, fb = 0) => { const v = fn(); return Number.isFinite(v) ? v : fb; };

  const erf = (x) => {
    const s = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  };
  const normPdf = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * PI);
  const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
  const normInv = (p) => {
    if (!(p > 0 && p < 1)) return NaN;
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
    let y = z, tmp = z + 5.5;
    tmp -= (z + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) { y += 1; ser += g[j] / y; }
    return -tmp + Math.log(2.5066282746310005 * ser / z);
  };
  const betacf = (a, b, x) => {
    const TINY = 1e-300;
    let c = 1, d = 1 - (a + b) * x / (a + 1);
    if (Math.abs(d) < TINY) d = TINY;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((a + m2 - 1) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + m2 + 1));
      d = 1 + aa * d; if (Math.abs(d) < TINY) d = TINY;
      c = 1 + aa / c; if (Math.abs(c) < TINY) c = TINY;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return h;
  };
  const betai = (a, b, x) => {
    if (!(x > 0)) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  };
  const tCdf = (t, df) => {
    if (!Number.isFinite(t)) return t > 0 ? 1 : 0;
    const p = 0.5 * betai(df / 2, 0.5, df / (df + t * t));
    return t > 0 ? 1 - p : p;
  };
  const tInv = (p, df) => {
    let lo = -80, hi = 80;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (tCdf(mid, df) < p) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const gser = (a, x) => {
    let ap = a, sum = 1 / a, del = sum;
    for (let n = 0; n < 500; n++) {
      ap += 1; del *= x / ap; sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-15) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
  };
  const gcf = (a, x) => {
    const TINY = 1e-300;
    let b = x + 1 - a, c = 1 / TINY, d = 1 / b, h = d;
    for (let i = 1; i <= 500; i++) {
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
  const chi2Cdf = (x, k) => {
    if (!(x > 0)) return 0;
    return x < k + 1 ? gser(k / 2, x / 2) : 1 - gcf(k / 2, x / 2);
  };

  const tokenize = (src) => {
    const s = String(src == null ? '' : src).replace(/\s+/g, '');
    const out = [];
    let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/[0-9.]/.test(ch)) {
        let j = i, dots = 0;
        while (j < s.length && /[0-9.]/.test(s[j])) { if (s[j] === '.') dots++; j++; }
        if (dots > 1) throw new Error('Malformed number near "' + s.slice(i, j) + '".');
        if (s[j] === 'e' || s[j] === 'E') {
          let k = j + 1;
          if (s[k] === '+' || s[k] === '-') k++;
          if (/[0-9]/.test(s[k] || '')) { while (k < s.length && /[0-9]/.test(s[k])) k++; j = k; }
        }
        const txt = s.slice(i, j);
        const val = parseFloat(txt);
        if (!Number.isFinite(val)) throw new Error('Malformed number "' + txt + '".');
        out.push({ t: 'num', v: val });
        i = j;
      } else if (/[a-zA-Z_]/.test(ch)) {
        let j = i;
        while (j < s.length && /[a-zA-Z_0-9]/.test(s[j])) j++;
        out.push({ t: 'id', v: s.slice(i, j).toLowerCase() });
        i = j;
      } else if (s.startsWith('<->', i)) { out.push({ t: 'op', v: '<->' }); i += 3; }
      else if (s.startsWith('->', i)) { out.push({ t: 'op', v: '->' }); i += 2; }
      else if ('+-*/^%(),!<>=&|~'.includes(ch)) { out.push({ t: 'op', v: ch }); i++; }
      else throw new Error('Unexpected character "' + ch + '".');
    }
    return out;
  };
  const parseExpr = (src) => {
    const tk = tokenize(src);
    let pos = 0;
    const peek = (o = 0) => tk[pos + o];
    const eat = (v) => { const t = tk[pos]; if (t && t.t === 'op' && t.v === v) { pos++; return true; } return false; };
    const starts = (t) => !!t && (t.t === 'num' || t.t === 'id' || (t.t === 'op' && t.v === '('));
    const parseE = () => {
      let a = parseT();
      for (;;) {
        if (eat('+')) a = { t: 'bin', op: '+', a, b: parseT() };
        else if (eat('-')) a = { t: 'bin', op: '-', a, b: parseT() };
        else break;
      }
      return a;
    };
    const parseT = () => {
      let a = parseU();
      for (;;) {
        if (eat('*')) a = { t: 'bin', op: '*', a, b: parseU() };
        else if (eat('/')) a = { t: 'bin', op: '/', a, b: parseU() };
        else if (eat('%')) a = { t: 'bin', op: '%', a, b: parseU() };
        else if (starts(peek())) a = { t: 'bin', op: '*', a, b: parseU() };
        else break;
      }
      return a;
    };
    const parseU = () => {
      if (eat('-')) return { t: 'un', op: '-', a: parseU() };
      if (eat('+')) return parseU();
      return parseP();
    };
    const parseP = () => {
      const a = parsePost();
      if (eat('^')) return { t: 'bin', op: '^', a, b: parseU() };
      return a;
    };
    const parsePost = () => {
      let a = parseAtom();
      while (eat('!')) a = { t: 'un', op: '!', a };
      return a;
    };
    const parseAtom = () => {
      const t = peek();
      if (!t) throw new Error('Expression ends unexpectedly.');
      if (t.t === 'num') { pos++; return { t: 'num', v: t.v }; }
      if (t.t === 'id') {
        pos++;
        const name = t.v;
        if (eat('(')) {
          const args = [];
          if (!peek() || peek().v !== ')') {
            args.push(parseE());
            while (eat(',')) args.push(parseE());
          }
          if (!eat(')')) throw new Error('Missing closing parenthesis after ' + name + '(');
          return { t: 'call', f: name, args };
        }
        if (name === 'pi') return { t: 'num', v: PI };
        if (name === 'e') return { t: 'num', v: E };
        if (name === 'true') return { t: 'num', v: 1 };
        if (name === 'false') return { t: 'num', v: 0 };
        return { t: 'var', n: name };
      }
      if (eat('(')) {
        const a = parseE();
        if (!eat(')')) throw new Error('Missing closing parenthesis.');
        return a;
      }
      throw new Error('Unexpected token "' + t.v + '".');
    };
    const out = parseE();
    if (pos < tk.length) throw new Error('Unexpected trailing token "' + tk[pos].v + '".');
    return out;
  };
  const FN = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, sqrt: Math.sqrt, cbrt: Math.cbrt,
    abs: Math.abs, ln: Math.log, log: Math.log10, exp: Math.exp, floor: Math.floor, ceil: Math.ceil,
    round: Math.round, sign: Math.sign, min: Math.min, max: Math.max, pow: Math.pow, atan2: Math.atan2,
    sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x), cot: (x) => 1 / Math.tan(x),
    gamma: (x) => Math.exp(lnGamma(x))
  };
  const evalAst = (node, env = {}) => {
    switch (node.t) {
      case 'num': return node.v;
      case 'var': {
        if (Object.prototype.hasOwnProperty.call(env, node.n)) return env[node.n];
        throw new Error('Unknown variable "' + node.n + '".');
      }
      case 'un': {
        const a = evalAst(node.a, env);
        return node.op === '-' ? -a : node.op === '!' ? factorial(a) : a;
      }
      case 'bin': {
        const a = evalAst(node.a, env), b = evalAst(node.b, env);
        switch (node.op) {
          case '+': return a + b;
          case '-': return a - b;
          case '*': return a * b;
          case '/': return b === 0 ? NaN : a / b;
          case '%': return b === 0 ? NaN : a % b;
          case '^': return Math.pow(a, b);
          default: throw new Error('Unknown operator "' + node.op + '".');
        }
      }
      case 'call': {
        const f = FN[node.f];
        if (!f) throw new Error('Unknown function "' + node.f + '".');
        const args = node.args.map((x) => evalAst(x, env));
        return f.apply(null, args);
      }
      default: throw new Error('Cannot evaluate node.');
    }
  };
  const exprStats = (node) => {
    let nodes = 0;
    const fns = new Set(), vars = new Set();
    const walk = (n) => {
      nodes++;
      if (n.t === 'var') vars.add(n.n);
      if (n.t === 'call') fns.add(n.f);
      if (n.a) walk(n.a);
      if (n.b) walk(n.b);
      if (n.args) n.args.forEach(walk);
    };
    walk(node);
    return { nodes, fns: Array.from(fns).sort(), vars: Array.from(vars).sort() };
  };
  const toFrac = (x, maxDen = 2000) => {
    if (!Number.isFinite(x)) return '';
    const s = x < 0 ? -1 : 1;
    x = Math.abs(x);
    let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x;
    for (let i = 0; i < 24; i++) {
      const a = Math.floor(b);
      const h2 = a * h1 + h0, k2 = a * k1 + k0;
      if (k2 > maxDen) break;
      h0 = h1; h1 = h2; k0 = k1; k1 = k2;
      const fr = b - a;
      if (fr < 1e-12) break;
      b = 1 / fr;
    }
    if (!k1) return '';
    if (k1 === 1) return (s < 0 ? '-' : '') + h1;
    return (s < 0 ? '-' : '') + h1 + '/' + k1;
  };

  const ptrim = (a) => {
    let i = 0;
    while (i < a.length - 1 && Math.abs(a[i]) < 1e-13) i++;
    return a.slice(i);
  };
  const pstr = (a, v = 'x') => {
    a = ptrim(a);
    const n = a.length - 1;
    const parts = [];
    a.forEach((c, i) => {
      const d = n - i;
      if (Math.abs(c) < 1e-13) return;
      const av = Math.abs(c);
      let body;
      if (d === 0) body = nf(av, 6);
      else {
        const lead = Math.abs(av - 1) < 1e-12 ? '' : nf(av, 6);
        body = lead + v + (d > 1 ? '^' + d : '');
      }
      parts.push((c < 0 ? ' - ' : ' + ') + body);
    });
    if (!parts.length) return '0';
    let s = parts.join('');
    if (s.startsWith(' + ')) s = s.slice(3);
    if (s.startsWith(' - ')) s = '-' + s.slice(3);
    return s;
  };
  const padd = (a, b) => {
    const n = Math.max(a.length, b.length);
    const out = new Array(n).fill(0);
    for (let i = 0; i < a.length; i++) out[n - a.length + i] += a[i];
    for (let i = 0; i < b.length; i++) out[n - b.length + i] += b[i];
    return ptrim(out);
  };
  const psub = (a, b) => padd(a, b.map((x) => -x));
  const pmul = (a, b) => {
    const out = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
    return ptrim(out);
  };
  const pdiv = (a, b) => {
    a = ptrim(a); b = ptrim(b);
    if (b.length === 1 && Math.abs(b[0]) < 1e-14) throw new Error('Cannot divide by the zero polynomial.');
    const q = new Array(Math.max(1, a.length - b.length + 1)).fill(0);
    const rem = a.slice();
    for (let i = 0; i < q.length; i++) {
      const c = rem[i] / b[0];
      q[i] = c;
      for (let j = 0; j < b.length; j++) rem[i + j] -= c * b[j];
    }
    const r = b.length > 1 ? rem.slice(rem.length - (b.length - 1)) : [0];
    return { q: ptrim(q), r: ptrim(r) };
  };
  const pder = (a) => {
    a = ptrim(a);
    const n = a.length - 1;
    if (n < 1) return [0];
    return ptrim(a.slice(0, n).map((c, i) => c * (n - i)));
  };
  const pint = (a) => {
    a = ptrim(a);
    const n = a.length - 1;
    return ptrim(a.map((c, i) => c / (n - i + 1)).concat([0]));
  };
  const peval = (a, x) => {
    let s = 0;
    for (let i = 0; i < a.length; i++) s = s * x + a[i];
    return s;
  };
  const cadd = (u, v) => ({ re: u.re + v.re, im: u.im + v.im });
  const csub = (u, v) => ({ re: u.re - v.re, im: u.im - v.im });
  const cmul = (u, v) => ({ re: u.re * v.re - u.im * v.im, im: u.re * v.im + u.im * v.re });
  const cdiv = (u, v) => {
    const d = v.re * v.re + v.im * v.im;
    if (d === 0) return { re: NaN, im: NaN };
    return { re: (u.re * v.re + u.im * v.im) / d, im: (u.im * v.re - u.re * v.im) / d };
  };
  const cabs = (u) => Math.hypot(u.re, u.im);
  const cfmt = (u, d = 6) => {
    if (Math.abs(u.im) < 1e-8) return nf(u.re, d);
    if (Math.abs(u.re) < 1e-8) return nf(u.im, d) + 'i';
    return nf(u.re, d) + (u.im >= 0 ? ' + ' : ' - ') + nf(Math.abs(u.im), d) + 'i';
  };
  const polyRoots = (desc) => {
    let a = ptrim(desc);
    const n = a.length - 1;
    if (n < 1) return [];
    const lead = a[0];
    const c = a.map((x) => x / lead);
    const pev = (z) => {
      let r = { re: 0, im: 0 };
      for (const co of c) r = cadd(cmul(r, z), { re: co, im: 0 });
      return r;
    };
    const roots = [];
    for (let k = 0; k < n; k++) {
      const th = 2 * PI * k / n + 0.4;
      roots.push({ re: 0.9 * Math.cos(th), im: 0.9 * Math.sin(th) });
    }
    for (let it = 0; it < 800; it++) {
      let worst = 0;
      for (let i = 0; i < n; i++) {
        let den = { re: 1, im: 0 };
        for (let j = 0; j < n; j++) if (j !== i) den = cmul(den, csub(roots[i], roots[j]));
        const d = cdiv(pev(roots[i]), den);
        roots[i] = csub(roots[i], d);
        worst = Math.max(worst, cabs(d));
      }
      if (worst < 1e-13) break;
    }
    const uniq = [];
    roots.forEach((r) => {
      if (!uniq.some((u) => Math.hypot(u.re - r.re, u.im - r.im) < 1e-7)) uniq.push(r);
    });
    return uniq.sort((x, y) => x.re - y.re || x.im - y.im);
  };
  const parsePoly = (s) => {
    const str = String(s == null ? '' : s).trim();
    if (!str) throw new Error('Enter polynomial coefficients or a polynomial.');
    if (!/[a-zA-Z]/.test(str.replace(/[eE]([+-]?\d+)/g, ''))) {
      const arr = str.split(/[\s,]+/).filter(Boolean).map(Number);
      if (!arr.length || arr.some((x) => !Number.isFinite(x))) throw new Error('Coefficients must be numbers.');
      return ptrim(arr);
    }
    const norm = str.replace(/\s+/g, '').replace(/\*/g, '').replace(/-/g, '+-');
    const terms = norm.split('+').filter(Boolean);
    const pairs = [];
    let maxDeg = 0;
    terms.forEach((t0) => {
      let t = t0, sign = 1;
      if (t[0] === '-') { sign = -1; t = t.slice(1); }
      if (!t) return;
      const m = t.match(/^(\d*\.?\d*)([a-zA-Z])(?:\^(-?\d+))?$/);
      if (m) {
        const coef = m[1] === '' || m[1] === '.' ? 1 : parseFloat(m[1]);
        const d = m[3] !== undefined ? parseInt(m[3], 10) : 1;
        if (!Number.isFinite(coef) || !Number.isFinite(d)) throw new Error('Cannot read term "' + t0 + '".');
        pairs.push([d, sign * coef]);
        maxDeg = Math.max(maxDeg, d);
      } else if (/^\d*\.?\d+$/.test(t)) {
        pairs.push([0, sign * parseFloat(t)]);
      } else {
        throw new Error('Cannot read polynomial term "' + t0 + '".');
      }
    });
    const arr = new Array(maxDeg + 1).fill(0);
    pairs.forEach(([d, c]) => { arr[maxDeg - d] += c; });
    return ptrim(arr);
  };
  const parseMatrix = (s) => {
    const rows = String(s == null ? '' : s).split(/[;\n]+/).map((r) => r.trim()).filter(Boolean)
      .map((r) => r.split(/[\s,]+/).filter(Boolean).map(Number));
    if (!rows.length || rows.some((r) => !r.length || r.some((x) => !Number.isFinite(x)))) throw new Error('Enter matrix rows separated by semicolons.');
    const w = rows[0].length;
    if (rows.some((r) => r.length !== w)) throw new Error('Every matrix row needs the same number of entries.');
    return rows;
  };
  const matCopy = (A) => A.map((r) => r.slice());
  const matMul = (A, B) => {
    const n = A.length, m = B[0].length, k = B.length;
    if (A[0].length !== k) throw new Error('Matrix sizes do not match for multiplication.');
    const C = Array.from({ length: n }, () => new Array(m).fill(0));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { let s = 0; for (let t = 0; t < k; t++) s += A[i][t] * B[t][j]; C[i][j] = s; }
    return C;
  };
  const matVec = (A, v) => A.map((r) => r.reduce((s, x, i) => s + x * v[i], 0));
  const transpose = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  const det = (M0) => {
    const n = M0.length;
    if (!n || M0.some((r) => r.length !== n)) return NaN;
    const A = matCopy(M0);
    let d = 1;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      if (Math.abs(A[p][i]) < 1e-12) return 0;
      if (p !== i) { const t = A[i]; A[i] = A[p]; A[p] = t; d = -d; }
      d *= A[i][i];
      for (let r = i + 1; r < n; r++) {
        const f = A[r][i] / A[i][i];
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      }
    }
    return d;
  };
  const inverse = (M0) => {
    const n = M0.length;
    if (M0.some((r) => r.length !== n) || Math.abs(det(M0)) < 1e-12) return null;
    const A = M0.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      if (p !== i) { const t = A[i]; A[i] = A[p]; A[p] = t; }
      const piv = A[i][i];
      for (let c = 0; c < 2 * n; c++) A[i][c] /= piv;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const f = A[r][i];
        if (f === 0) continue;
        for (let c = 0; c < 2 * n; c++) A[r][c] -= f * A[i][c];
      }
    }
    return A.map((r) => r.slice(n).map((x) => (Math.abs(x) < 1e-12 ? 0 : x)));
  };
  const solveLinear = (A0, b0) => {
    const n = A0.length;
    if (b0.length !== n || A0.some((r) => r.length !== n)) return null;
    const A = A0.map((r, i) => r.concat(b0[i]));
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      if (Math.abs(A[p][i]) < 1e-12) return null;
      if (p !== i) { const t = A[i]; A[i] = A[p]; A[p] = t; }
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const f = A[r][i] / A[i][i];
        for (let c = i; c <= n; c++) A[r][c] -= f * A[i][c];
      }
    }
    return A.map((r, i) => r[n] / r[i]);
  };
  const rrefSteps = (M0) => {
    const A = matCopy(M0);
    const rows = A.length, cols = A[0].length;
    const steps = [];
    let lead = 0, r = 0;
    for (; r < rows && lead < cols; lead++) {
      let i = r;
      while (i < rows && Math.abs(A[i][lead]) < 1e-10) i++;
      if (i === rows) continue;
      if (i !== r) {
        const t = A[i]; A[i] = A[r]; A[r] = t;
        steps.push('R' + (r + 1) + ' <-> R' + (i + 1));
      }
      const piv = A[r][lead];
      if (Math.abs(piv - 1) > 1e-12) {
        for (let c = 0; c < cols; c++) A[r][c] /= piv;
        steps.push('R' + (r + 1) + ' <- R' + (r + 1) + ' / ' + nf(piv, 4));
      }
      for (let i2 = 0; i2 < rows; i2++) {
        if (i2 === r) continue;
        const f = A[i2][lead];
        if (Math.abs(f) < 1e-12) continue;
        for (let c = 0; c < cols; c++) A[i2][c] -= f * A[r][c];
        steps.push('R' + (i2 + 1) + ' <- R' + (i2 + 1) + ' - (' + nf(f, 4) + ') * R' + (r + 1));
      }
      r++;
    }
    return { R: A, steps, rank: r };
  };
  const eig2 = (A) => {
    const tr = A[0][0] + A[1][1], dt = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    const disc = tr * tr - 4 * dt;
    if (disc >= 0) {
      const s = Math.sqrt(disc);
      return [{ re: (tr + s) / 2, im: 0 }, { re: (tr - s) / 2, im: 0 }];
    }
    const s = Math.sqrt(-disc);
    return [{ re: tr / 2, im: s / 2 }, { re: tr / 2, im: -s / 2 }];
  };
  const eigVec2 = (A, lam) => {
    let vx, vy;
    if (Math.abs(A[0][1]) > 1e-12) {
      vx = { re: A[0][1], im: 0 };
      vy = csub(lam, { re: A[0][0], im: 0 });
    } else {
      vx = csub(lam, { re: A[1][1], im: 0 });
      vy = { re: A[1][0], im: 0 };
    }
    const n = Math.hypot(vx.re, vx.im, vy.re, vy.im) || 1;
    return [{ re: vx.re / n, im: vx.im / n }, { re: vy.re / n, im: vy.im / n }];
  };

  const guard = (fn) => (v) => {
    try {
      const out = fn(v || {});
      return String(out == null || out === '' ? 'No result for these inputs.' : out);
    } catch (e) {
      return 'Could not compute: ' + (e && e.message ? e.message : 'invalid input');
    }
  };

  add({ id: 'b18-qt-math-calculator', group: G, cat: 'math', name: 'Expression Calculator With Parse Report',
    desc: 'Evaluate a typed arithmetic expression safely, then report the parse tree size, functions used and a rational hint.',
    fields: [
      { k: 'expr', l: 'Expression (use * for multiply, ^ for power)', t: 'text', v: '2*(3+4)^2 - sqrt(81)/3' },
      { k: 'vars', l: 'Variable values, e.g. x=2, y=3', t: 'text', v: 'x=2, y=3' },
      { k: 'prec', l: 'Decimal places', t: 'number', v: 6 }
    ],
    run: guard((v) => {
      const ast = parseExpr(v.expr);
      const st = exprStats(ast);
      const env = {};
      itemsList(v.vars).forEach((pair) => {
        const [name, raw] = pair.split('=');
        if (!name || raw === undefined) return;
        const p = parseExpr(raw);
        env[name.trim().toLowerCase()] = evalAst(p, {});
      });
      const val = evalAst(ast, env);
      const d = clamp(Math.round(num(v.prec, 6)), 0, 12);
      const out = [
        'Expression: ' + String(v.expr).trim(),
        'Parse tree: ' + st.nodes + ' nodes',
        'Functions used: ' + (st.fns.length ? st.fns.join(', ') : 'none'),
        'Variables in expression: ' + (st.vars.length ? st.vars.join(', ') : 'none'),
        '',
        'Result: ' + nf(val, d),
        'Rounded: ' + (Number.isFinite(val) ? Number(val).toFixed(d) : 'n/a'),
        'Scientific: ' + (Number.isFinite(val) ? Number(val).toExponential(6) : 'n/a'),
        'Absolute value: ' + nf(Math.abs(val), d),
        'Rational hint: ' + (toFrac(val) || 'no small denominator found'),
        'Sign: ' + (val > 0 ? 'positive' : val < 0 ? 'negative' : 'zero')
      ];
      if (st.vars.length) {
        const sub = evalAst(ast, env);
        out.push('', 'With ' + st.vars.map((k) => k + '=' + nf(env[k], 4)).join(', ') + ': ' + nf(sub, d));
      } else {
        out.push('', 'No variables were used, so the variable box does not change this result.');
      }
      out.push('', 'Note: division by zero and roots of negatives are reported as n/a instead of stopping the calculation.');
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-statistics', group: G, cat: 'math', name: 'Descriptive Statistics Workbench',
    desc: 'Sample and population spread, quartiles, outliers, shape measures and a confidence interval for the mean.',
    fields: [
      { k: 'data', l: 'Data values (comma, space or newline separated)', t: 'textarea', rows: 3, v: '12, 15, 11, 19, 24, 15, 8, 17, 15, 22' }
    ],
    run: guard((v) => {
      const a = parseNums(v.data);
      if (a.length < 2) return 'Enter at least two numeric values.';
      const n = a.length;
      const m = MEAN(a);
      const s = sd(a, true), sp = sd(a, false);
      const q1 = quantile(a, 0.25), q3 = quantile(a, 0.75), iqr = q3 - q1;
      const loF = q1 - 1.5 * iqr, hiF = q3 + 1.5 * iqr;
      const outl = a.filter((x) => x < loF || x > hiF);
      const md = modes(a);
      const skew = n > 2 ? (n / ((n - 1) * (n - 2))) * a.reduce((s2, x) => s2 + Math.pow((x - m) / s, 3), 0) : 0;
      const kurt = n > 3 ? (n * (n + 1) / ((n - 1) * (n - 2) * (n - 3))) * a.reduce((s2, x) => s2 + Math.pow((x - m) / s, 4), 0) - 3 * (n - 1) * (n - 1) / ((n - 2) * (n - 3)) : 0;
      const geo = a.every((x) => x > 0) ? Math.exp(MEAN(a.map((x) => Math.log(x)))) : NaN;
      const harm = a.every((x) => x !== 0) ? n / a.reduce((s2, x) => s2 + 1 / x, 0) : NaN;
      const sorted = a.slice().sort((x, y) => x - y);
      const trim = Math.floor(n * 0.1);
      const trimmed = trim > 0 ? MEAN(sorted.slice(trim, n - trim)) : m;
      const sem = s / Math.sqrt(n);
      const tcrit = n > 1 ? tInv(0.975, n - 1) : 0;
      const out = [
        'Count n = ' + n,
        'Sum = ' + nf(SUM(a), 6),
        'Mean = ' + nf(m, 6),
        'Median = ' + nf(MEDIAN(a), 6),
        'Mode = ' + (md.length ? md.join(', ') + ' (highest frequency)' : 'none, every value is unique'),
        'Minimum = ' + nf(sorted[0], 6) + ', maximum = ' + nf(sorted[n - 1], 6),
        'Range = ' + nf(sorted[n - 1] - sorted[0], 6),
        '',
        'Q1 = ' + nf(q1, 6) + ', Q2 = ' + nf(MEDIAN(a), 6) + ', Q3 = ' + nf(q3, 6) + ' (linear interpolation between order statistics)',
        'Interquartile range = ' + nf(iqr, 6),
        'Lower fence = ' + nf(loF, 6) + ', upper fence = ' + nf(hiF, 6),
        'Outliers by 1.5 IQR rule: ' + (outl.length ? outl.join(', ') : 'none'),
        '',
        'Sample variance = ' + nf(variance(a, true), 8),
        'Sample standard deviation = ' + nf(s, 8),
        'Population variance = ' + nf(variance(a, false), 8),
        'Population standard deviation = ' + nf(sp, 8),
        'Standard error of the mean = ' + nf(sem, 8),
        'Coefficient of variation = ' + pc(safeDiv(s, m, 0), 4),
        '',
        'Skewness (adjusted Fisher-Pearson) = ' + nf(skew, 6) + ' (' + (Math.abs(skew) < 0.5 ? 'roughly symmetric' : skew > 0 ? 'right tail' : 'left tail') + ')',
        'Excess kurtosis = ' + nf(kurt, 6),
        'Geometric mean = ' + (Number.isFinite(geo) ? nf(geo, 6) : 'n/a, needs all values positive'),
        'Harmonic mean = ' + (Number.isFinite(harm) ? nf(harm, 6) : 'n/a, needs non-zero values'),
        '10% trimmed mean = ' + nf(trimmed, 6),
        '',
        '95% confidence interval for the mean (t, df=' + (n - 1) + '):',
        '  ' + nf(m - tcrit * sem, 6) + ' to ' + nf(m + tcrit * sem, 6),
        'Critical t = ' + nf(tcrit, 6),
        '',
        'Sorted data: ' + sorted.map((x) => nf(x, 6)).join(', '),
        'P10 = ' + nf(quantile(a, 0.1), 6) + ', P90 = ' + nf(quantile(a, 0.9), 6),
        'Sum of squared deviations = ' + nf(a.reduce((s2, x) => s2 + (x - m) * (x - m), 0), 8)
      ];
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-random', group: G, cat: 'math', name: 'Seeded Random Number Lab',
    desc: 'Reproducible uniform, normal or exponential draws from an explicit seed, with a compact summary and histogram.',
    fields: [
      { k: 'seed', l: 'Integer seed', t: 'number', v: 42 },
      { k: 'count', l: 'How many numbers', t: 'number', v: 12 },
      { k: 'min', l: 'Lower bound (uniform only)', t: 'number', v: 1 },
      { k: 'max', l: 'Upper bound (uniform only)', t: 'number', v: 100 },
      { k: 'dec', l: 'Decimal places', t: 'number', v: 3 },
      { k: 'dist', l: 'Distribution', t: 'select', v: 'uniform', opts: [
        { v: 'uniform', l: 'Uniform in [min, max]' },
        { v: 'normal', l: 'Normal, mean min, sd max' },
        { v: 'exponential', l: 'Exponential, rate min' }
      ] }
    ],
    run: guard((v) => {
      const seed = Math.round(num(v.seed, 42)) >>> 0;
      const count = clamp(Math.round(num(v.count, 12)), 1, 500);
      const lo = num(v.min, 1), hi = num(v.max, 100);
      const dp = clamp(Math.round(num(v.dec, 3)), 0, 8);
      let state = seed >>> 0;
      const next = () => {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const vals = [];
      for (let i = 0; i < count; i++) {
        if (v.dist === 'normal') {
          const u1 = Math.max(next(), 1e-12), u2 = next();
          const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * PI * u2);
          vals.push(lo + Math.abs(hi) * z);
        } else if (v.dist === 'exponential') {
          const rate = Math.abs(lo) > 1e-9 ? Math.abs(lo) : 1;
          vals.push(-Math.log(Math.max(1 - next(), 1e-12)) / rate);
        } else {
          const a = Math.min(lo, hi), b = Math.max(lo, hi);
          vals.push(a + (b - a) * next());
        }
      }
      const fmtv = (x) => Number(x).toFixed(dp);
      const m = MEAN(vals), s = sd(vals, true);
      const mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
      const bins = 8;
      const hist = new Array(bins).fill(0);
      const span = mx - mn || 1;
      vals.forEach((x) => { hist[clamp(Math.floor((x - mn) / span * bins), 0, bins - 1)]++; });
      const peak = Math.max.apply(null, hist);
      const out = [
        'Seed: ' + seed + ', distribution: ' + v.dist + ', count: ' + count,
        'Generated values:',
        vals.map((x, i) => (i + 1) + '. ' + fmtv(x)).join('\n'),
        '',
        'Summary',
        '  mean = ' + nf(m, 6),
        '  sample sd = ' + nf(s, 6),
        '  minimum = ' + nf(mn, 6),
        '  maximum = ' + nf(mx, 6),
        '  median = ' + nf(MEDIAN(vals), 6),
        '  sum = ' + nf(SUM(vals), 6),
        '',
        'Histogram over the observed range',
        hist.map((c, i) => {
          const a0 = mn + span * i / bins, a1 = mn + span * (i + 1) / bins;
          return '  [' + nf(a0, 3) + ', ' + nf(a1, 3) + '] ' + '#'.repeat(Math.round(24 * c / (peak || 1))) + ' ' + c;
        }).join('\n'),
        '',
        'Reusing seed ' + seed + ' reproduces this exact sequence.'
      ];
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-trigonometry', group: G, cat: 'math', name: 'Six-Function Trigonometry Inspector',
    desc: 'Sine, cosine, tangent and their reciprocals with quadrant, reference angle and a special-angle comparison table.',
    fields: [
      { k: 'ang', l: 'Angle', t: 'number', v: 30 },
      { k: 'unit', l: 'Angle unit', t: 'select', v: 'degrees', opts: ['degrees', 'radians'] }
    ],
    run: guard((v) => {
      const raw = num(v.ang, 30);
      const d = v.unit === 'radians' ? deg(raw) : raw;
      const r = v.unit === 'radians' ? raw : rad(raw);
      const norm = ((d % 360) + 360) % 360;
      const quadrant = norm === 0 || norm === 180 ? 'axis' : norm < 90 ? 'I' : norm < 180 ? 'II' : norm < 270 ? 'III' : 'IV';
      const ref = norm <= 90 ? norm : norm <= 180 ? 180 - norm : norm <= 270 ? norm - 180 : 360 - norm;
      const near = (x) => Math.abs(x) < 1e-10;
      const sn = Math.sin(r), cs = Math.cos(r), tn = Math.tan(r);
      const csc = near(sn) ? NaN : 1 / sn;
      const sec = near(cs) ? NaN : 1 / cs;
      const cot = near(cs) ? NaN : cs / sn;
      const out = [
        'Input: ' + nf(raw, 6) + ' ' + v.unit,
        'Degrees = ' + nf(d, 6) + ', radians = ' + nf(r, 8),
        'Normalized angle = ' + nf(norm, 6) + ' degrees',
        'Quadrant: ' + quadrant + ', reference angle = ' + nf(ref, 6) + ' degrees',
        '',
        'sin = ' + nf(sn, 8),
        'cos = ' + nf(cs, 8),
        'tan = ' + (Number.isFinite(tn) && Math.abs(tn) < 1e12 ? nf(tn, 8) : 'not defined at this angle'),
        'csc = ' + (Number.isFinite(csc) ? nf(csc, 8) : 'not defined at this angle'),
        'sec = ' + (Number.isFinite(sec) ? nf(sec, 8) : 'not defined at this angle'),
        'cot = ' + (Number.isFinite(cot) ? nf(cot, 8) : 'not defined at this angle'),
        '',
        'Pythagorean check sin^2 + cos^2 = ' + nf(sn * sn + cs * cs, 10),
        'Tangent ratio sin/cos = ' + (near(cs) ? 'not defined' : nf(sn / cs, 8)),
        'Cofunction sin(angle) versus cos(90 - angle) = ' + nf(sn, 8) + ' versus ' + nf(Math.cos(rad(90 - d)), 8),
        '',
        'Unit-circle point: (' + nf(cs, 6) + ', ' + nf(sn, 6) + ')',
        'Distance from origin = ' + nf(Math.hypot(cs, sn), 10),
        'Arc length on a unit circle for the positive turn = ' + nf(((norm) * PI / 180), 8),
        '',
        'Reference values at special angles',
        '  deg    sin        cos        tan',
        [0, 30, 45, 60, 90, 180, 270].map((a) => {
          const rr = rad(a);
          const t2 = Math.abs(Math.cos(rr)) < 1e-12 ? 'not defined' : nf(Math.tan(rr), 6);
          return '  ' + String(a).padStart(3) + '   ' + nf(Math.sin(rr), 6).padStart(8) + '   ' + nf(Math.cos(rr), 6).padStart(8) + '   ' + t2.padStart(9);
        }).join('\n')
      ];
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-polynomial', group: G, cat: 'math', name: 'Polynomial Algebra Bench',
    desc: 'Add, subtract, multiply, divide, differentiate, integrate and factor-find two polynomials, with numeric complex roots.',
    fields: [
      { k: 'p', l: 'Polynomial p (coefficients high to low, or terms like x^2 - 3x + 2)', t: 'text', v: '1, -3, 2' },
      { k: 'q', l: 'Polynomial q', t: 'text', v: '1, 1' },
      { k: 'x', l: 'Evaluate at x =', t: 'number', v: 4 }
    ],
    run: guard((v) => {
      const p = parsePoly(v.p), q = parsePoly(v.q);
      const x0 = num(v.x, 4);
      const sum = padd(p, q), diff = psub(p, q), prod = pmul(p, q);
      const div = pdiv(p, q);
      const der = pder(p), integ = pint(p);
      const roots = polyRoots(p);
      const deg = (a) => a.length - 1;
      const lead = (a) => a[0];
      const out = [
        'p(x) = ' + pstr(p),
        'q(x) = ' + pstr(q),
        'degree(p) = ' + deg(p) + ', leading coefficient = ' + nf(lead(p), 6) + ', constant = ' + nf(p[p.length - 1], 6),
        'degree(q) = ' + deg(q) + ', leading coefficient = ' + nf(lead(q), 6) + ', constant = ' + nf(q[q.length - 1], 6),
        '',
        'p + q = ' + pstr(sum),
        'p - q = ' + pstr(diff),
        'p * q = ' + pstr(prod) + '   (degree ' + deg(prod) + ')',
        'p / q = ' + pstr(div.q) + (Math.abs(div.r[0]) > 1e-12 || div.r.length > 1 ? '   remainder ' + pstr(div.r) : '   remainder 0'),
        '',
        "p'(x) = " + pstr(der),
        'Integral p dx = ' + pstr(integ) + ' + C',
        'p(' + nf(x0, 6) + ') = ' + nf(peval(p, x0), 8),
        'q(' + nf(x0, 6) + ') = ' + nf(peval(q, x0), 8),
        "p'(" + nf(x0, 6) + ') = ' + nf(peval(der, x0), 8),
        '',
        'Roots of p(x) = 0 (' + roots.length + ' distinct):',
        roots.length ? roots.map((z, i) => '  ' + (i + 1) + '. x = ' + cfmt(z, 8)).join('\n') : '  none',
        '',
        'Check by multiplying the linear factors:'
      ];
      if (roots.length === deg(p) && roots.every((z) => Math.abs(z.im) < 1e-7)) {
        const re = roots.map((z) => -z.re);
        let rebuild = [lead(p)];
        re.forEach((r0) => { rebuild = pmul(rebuild, [1, r0]); });
        out.push('  ' + pstr(rebuild) + (Math.max.apply(null, rebuild.map((c, i) => Math.abs(c - p[i]))) < 1e-6 ? '  matches p(x)' : '  approximates p(x)'));
      } else {
        out.push('  Some roots are complex or repeated, so the real linear-factor product is not shown.');
      }
      if (deg(p) === 2) {
        const a = p[0], b = p[1], c = p[2];
        const disc = b * b - 4 * a * c;
        out.push('', 'Quadratic details: discriminant = ' + nf(disc, 8),
          'Vertex = (' + nf(-b / (2 * a), 6) + ', ' + nf(c - b * b / (4 * a), 6) + ')',
          'Axis of symmetry x = ' + nf(-b / (2 * a), 6));
      }
      out.push('', 'Remainder theorem check: dividing by (x - ' + nf(x0, 4) + ') would leave remainder p(' + nf(x0, 4) + ') = ' + nf(peval(p, x0), 8) + '.');
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-set', group: G, cat: 'math', name: 'Two-Set Operations Explorer',
    desc: 'Union, intersection, differences, symmetric difference, subsets, Jaccard index and product sizes for two sets.',
    fields: [
      { k: 'a', l: 'Set A', t: 'text', v: '1, 2, 3, 4, 5' },
      { k: 'b', l: 'Set B', t: 'text', v: '4, 5, 6, 7' }
    ],
    run: guard((v) => {
      const mk = (s) => {
        const seen = new Set();
        const out = [];
        itemsList(s).forEach((x) => { if (!seen.has(x)) { seen.add(x); out.push(x); } });
        const allNum = out.every((x) => Number.isFinite(Number(x)));
        return out.sort((x, y) => allNum ? Number(x) - Number(y) : String(x).localeCompare(String(y)));
      };
      const A = mk(v.a), B = mk(v.b);
      if (!A.length || !B.length) return 'Enter at least one element in each set.';
      const key = (x) => String(x);
      const has = (arr, x) => arr.some((y) => key(y) === key(x));
      const inter = A.filter((x) => has(B, x));
      const union = mk(A.concat(B).join(', '));
      const onlyA = A.filter((x) => !has(B, x));
      const onlyB = B.filter((x) => !has(A, x));
      const sym = onlyA.concat(onlyB);
      const disp = (s) => '{' + s.join(', ') + '}';
      const jac = union.length ? inter.length / union.length : 0;
      const subset = (X, Y) => X.every((x) => has(Y, x));
      const powerSubsets = [];
      if (A.length <= 6) {
        for (let mask = 0; mask < (1 << A.length) && powerSubsets.length < 8; mask++) {
          const s = [];
          for (let i = 0; i < A.length; i++) if (mask & (1 << i)) s.push(A[i]);
          powerSubsets.push(disp(s));
        }
      }
      const pairs = [];
      for (const x of A) for (const y of B) { if (pairs.length < 12) pairs.push('(' + x + ', ' + y + ')'); }
      const out = [
        'A = ' + disp(A) + '   |A| = ' + A.length,
        'B = ' + disp(B) + '   |B| = ' + B.length,
        '',
        'A union B = ' + disp(union) + '   |A union B| = ' + union.length,
        'A intersect B = ' + disp(inter) + '   |A intersect B| = ' + inter.length,
        'A minus B = ' + disp(onlyA),
        'B minus A = ' + disp(onlyB),
        'Symmetric difference = ' + disp(sym),
        'Complement of A inside A union B = ' + disp(onlyB),
        '',
        'Jaccard similarity = ' + nf(jac, 6) + ' (' + pc(jac, 2) + ')',
        'Intersection over smaller set = ' + pc(safeDiv(inter.length, Math.min(A.length, B.length), 0), 2),
        'A subset of B: ' + (subset(A, B) ? 'yes' : 'no'),
        'B subset of A: ' + (subset(B, A) ? 'yes' : 'no'),
        'Sets equal: ' + (subset(A, B) && subset(B, A) ? 'yes' : 'no'),
        'Disjoint: ' + (inter.length === 0 ? 'yes' : 'no'),
        '',
        '|Power set of A| = 2^' + A.length + ' = ' + Math.pow(2, A.length),
        'Power set sample: ' + (powerSubsets.length ? powerSubsets.join(', ') + (Math.pow(2, A.length) > 8 ? ', ...' : '') : 'too large to list'),
        '|A x B| = ' + A.length + ' * ' + B.length + ' = ' + (A.length * B.length),
        'Cartesian product sample: ' + pairs.join(', ') + (A.length * B.length > 12 ? ', ...' : ''),
        '',
        'Inclusion-exclusion check: |A| + |B| - |A intersect B| = ' + (A.length + B.length - inter.length) + ' = |A union B| = ' + union.length,
        'Membership table (element, in A, in B):',
        union.map((x) => '  ' + String(x).padEnd(8) + ' ' + (has(A, x) ? 'yes' : 'no').padEnd(5) + ' ' + (has(B, x) ? 'yes' : 'no')).join('\n')
      ];
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-inequality', group: G, cat: 'math', name: 'Quadratic Inequality Solver',
    desc: 'Solve ax^2 + bx + c against zero, with discriminant, sign chart and exact interval notation.',
    fields: [
      { k: 'a', l: 'a', t: 'number', v: 1 },
      { k: 'b', l: 'b', t: 'number', v: -5 },
      { k: 'c', l: 'c', t: 'number', v: 6 },
      { k: 'rel', l: 'Relation', t: 'select', v: '<=', opts: ['<', '<=', '>', '>='] }
    ],
    run: guard((v) => {
      const a = num(v.a, 1), b = num(v.b, -5), c = num(v.c, 6), op = v.rel || '<=';
      const f = (x) => a * x * x + b * x + c;
      const zero = (x) => Math.abs(f(x)) < 1e-7;
      const ok = (x) => {
        const y = f(x);
        if (Math.abs(y) < 1e-7) return op === '<=' || op === '>=';
        return op === '<' ? y < 0 : op === '<=' ? y < 0 : op === '>' ? y > 0 : y > 0;
      };
      let roots = [];
      let disc = null;
      let kind = 'quadratic';
      if (Math.abs(a) < 1e-12) {
        if (Math.abs(b) < 1e-12) {
          kind = 'constant';
        } else {
          kind = 'linear';
          roots = [-c / b];
        }
      } else {
        disc = b * b - 4 * a * c;
        if (disc >= 0) {
          const s = Math.sqrt(disc);
          roots = [(-b - s) / (2 * a), (-b + s) / (2 * a)];
          if (Math.abs(roots[0] - roots[1]) < 1e-10) roots = [roots[0]];
        }
      }
      const merged = [];
      const pushIv = (lo, hi, loC, hiC) => merged.push({ lo, hi, loC, hiC });
      if (kind === 'constant') {
        if (ok(0)) pushIv(-Infinity, Infinity, false, false);
      } else {
        const bps = [-Infinity].concat(roots.slice().sort((x, y) => x - y), [Infinity]);
        for (let i = 0; i < bps.length - 1; i++) {
          const lo = bps[i], hi = bps[i + 1];
          const mid = lo === -Infinity ? hi - 1 : hi === Infinity ? lo + 1 : (lo + hi) / 2;
          if (Number.isFinite(mid) && ok(mid)) pushIv(lo, hi, false, false);
        }
        roots.forEach((r0) => { if (ok(r0)) pushIv(r0, r0, true, true); });
      }
      merged.sort((x, y) => x.lo - y.lo || (x.loC ? 0 : 1) - (y.loC ? 0 : 1));
      const iv = [];
      merged.forEach((cur) => {
        if (!iv.length) { iv.push(Object.assign({}, cur)); return; }
        const last = iv[iv.length - 1];
        const touches = cur.lo < last.hi || (cur.lo === last.hi && (cur.loC || last.hiC));
        if (touches) {
          if (cur.hi > last.hi || (cur.hi === last.hi && cur.hiC)) { last.hi = cur.hi; last.hiC = cur.hiC; }
        } else iv.push(Object.assign({}, cur));
      });
      const ivStr = (t) => {
        if (t.lo === -Infinity && t.hi === Infinity) return '(-inf, inf)';
        if (t.lo === t.hi) return '{' + nf(t.lo, 6) + '}';
        const L = t.lo === -Infinity ? '(-inf' : (t.loC ? '[' : '(') + nf(t.lo, 6);
        const R = t.hi === Infinity ? 'inf)' : nf(t.hi, 6) + (t.hiC ? ']' : ')');
        return L + ', ' + R;
      };
      const solution = iv.length ? iv.map(ivStr).join(' U ') : 'no real solution';
      const signRows = [];
      if (kind === 'quadratic') {
        const rs = roots.slice().sort((x, y) => x - y);
        const probes = [-Infinity, ...rs, Infinity];
        for (let i = 0; i < probes.length - 1; i++) {
          const lo = probes[i], hi = probes[i + 1];
          const mid = lo === -Infinity ? hi - 1 : hi === Infinity ? lo + 1 : (lo + hi) / 2;
          const y = f(mid);
          signRows.push('  (' + (lo === -Infinity ? '-inf' : nf(lo, 4)) + ', ' + (hi === Infinity ? 'inf' : nf(hi, 4)) + '): ' + (y > 0 ? '+' : y < 0 ? '-' : '0'));
        }
      }
      const out = [
        'Inequality: ' + pstr([a, b, c]) + ' ' + op + ' 0',
        'Type: ' + kind,
        'Discriminant b^2 - 4ac = ' + (disc === null ? 'not applicable' : nf(disc, 8)),
        'Real roots: ' + (roots.length ? roots.map((x) => nf(x, 8)).join(', ') : 'none'),
        'Vertex: x = ' + (Math.abs(a) > 1e-12 ? nf(-b / (2 * a), 6) : 'not applicable') + ', y = ' + (Math.abs(a) > 1e-12 ? nf(c - b * b / (4 * a), 6) : nf(c, 6)),
        'Leading coefficient sign: ' + (a > 0 ? 'positive, parabola opens upward' : a < 0 ? 'negative, parabola opens downward' : 'linear or constant'),
        '',
        'Sign chart',
        signRows.length ? signRows.join('\n') : '  the expression keeps one sign on the whole line',
        '',
        'Solution set: ' + solution,
        '',
        'Spot checks',
        [0, 1, 2, 3, 4].map((x) => '  x = ' + x + ': ' + pstr([a, b, c]) + ' = ' + nf(f(x), 6) + ' -> ' + (ok(x) ? 'true' : 'false')).join('\n'),
        '',
        'The boundary points are included only for <= and >=; strict inequalities use open parentheses.'
      ];
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-sudoku', group: G, cat: 'math', name: 'Sudoku Solver With Search Report',
    desc: 'Solve a standard 9x9 grid by constraint-guided backtracking, check uniqueness and show the completed board.',
    fields: [
      { k: 'grid', l: '81 cells, digits 1-9, use 0 or . for blanks', t: 'textarea', rows: 4, v: '530070000600195000098000060800060003400803001700020006060000280000419005000080079' }
    ],
    run: guard((v) => {
      const raw = String(v.grid || '').replace(/[^0-9.]/g, '');
      if (raw.length !== 81) return 'Enter exactly 81 cells; this grid has ' + raw.length + '.';
      const g = raw.split('').map((ch) => (ch === '.' ? 0 : Number(ch)));
      const rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0);
      const bit = (d) => 1 << (d - 1);
      const bidx = (r, c) => Math.floor(r / 3) * 3 + Math.floor(c / 3);
      let givens = 0;
      for (let i = 0; i < 81; i++) {
        const d = g[i];
        if (!d) continue;
        const r = Math.floor(i / 9), c = i % 9, bx = bidx(r, c);
        if ((rows[r] & bit(d)) || (cols[c] & bit(d)) || (boxes[bx] & bit(d))) {
          return 'This grid is invalid: digit ' + d + ' repeats in row ' + (r + 1) + ', column ' + (c + 1) + ' or box ' + (bx + 1) + '.';
        }
        rows[r] |= bit(d); cols[c] |= bit(d); boxes[bx] |= bit(d);
        givens++;
      }
      let nodes = 0, backtracks = 0, solutions = 0;
      let solution = null;
      const search = () => {
        nodes++;
        let best = -1, bestMask = 0, bestCount = 10;
        for (let i = 0; i < 81; i++) {
          if (g[i]) continue;
          const r = Math.floor(i / 9), c = i % 9;
          const used = rows[r] | cols[c] | boxes[bidx(r, c)];
          let cnt = 0;
          for (let d = 1; d <= 9; d++) if (!(used & bit(d))) cnt++;
          if (cnt < bestCount) { bestCount = cnt; best = i; bestMask = used; if (cnt === 0) break; }
        }
        if (best === -1) {
          solutions++;
          if (!solution) solution = g.slice();
          return solutions >= 2;
        }
        if (bestCount === 0) return false;
        const r = Math.floor(best / 9), c = best % 9, bx = bidx(r, c);
        for (let d = 1; d <= 9; d++) {
          if (bestMask & bit(d)) continue;
          g[best] = d;
          rows[r] |= bit(d); cols[c] |= bit(d); boxes[bx] |= bit(d);
          if (search()) { g[best] = 0; rows[r] &= ~bit(d); cols[c] &= ~bit(d); boxes[bx] &= ~bit(d); return true; }
          g[best] = 0;
          rows[r] &= ~bit(d); cols[c] &= ~bit(d); boxes[bx] &= ~bit(d);
          backtracks++;
        }
        return false;
      };
      search();
      const render = (arr) => {
        const lines = [];
        for (let r = 0; r < 9; r++) {
          const cells = [];
          for (let c = 0; c < 9; c++) {
            cells.push(arr[r * 9 + c] || '.');
            if (c === 2 || c === 5) cells.push('|');
          }
          lines.push('  ' + cells.join(' '));
          if (r === 2 || r === 5) lines.push('  ------+-------+------');
        }
        return lines.join('\n');
      };
      const out = [
        'Puzzle (' + givens + ' givens, ' + (81 - givens) + ' blanks)',
        render(g),
        '',
        solutions === 0 ? 'No solution exists for this grid.' : (solutions >= 2 ? 'The puzzle has more than one solution.' : 'The puzzle has exactly one solution.')
      ];
      if (solution) {
        out.push('', 'Solved grid', render(solution));
      }
      out.push('',
        'Search report',
        '  nodes visited = ' + nodes,
        '  backtracks = ' + backtracks,
        '  solutions found (search capped at 2) = ' + solutions,
        '  strategy = fewest-candidate cell first with bitmask row, column and box constraints',
        '  final grid valid = ' + (solution ? 'yes' : 'no'));
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-truth-table', group: G, cat: 'math', name: 'Boolean Truth Table Builder',
    desc: 'Build a complete truth table for !, &, |, ^, -> and <->, then classify the formula and list its minterms.',
    fields: [
      { k: 'expr', l: 'Formula (variables are single letters)', t: 'text', v: '(A & B) | (!A & C)' }
    ],
    run: guard((v) => {
      const tk = tokenize(v.expr);
      let pos = 0;
      const peek = () => tk[pos];
      const eat = (x) => { const t = tk[pos]; if (t && t.t === 'op' && t.v === x) { pos++; return true; } return false; };
      const parseBic = () => {
        let a = parseImp();
        while (eat('<->') || eat('=')) a = { t: 'bin', op: '<->', a, b: parseImp() };
        return a;
      };
      const parseImp = () => {
        const a = parseOr();
        if (eat('->')) return { t: 'bin', op: '->', a, b: parseImp() };
        return a;
      };
      const parseOr = () => {
        let a = parseXor();
        while (eat('|')) a = { t: 'bin', op: '|', a, b: parseXor() };
        return a;
      };
      const parseXor = () => {
        let a = parseAnd();
        while (eat('^')) a = { t: 'bin', op: '^', a, b: parseAnd() };
        return a;
      };
      const parseAnd = () => {
        let a = parseNot();
        while (eat('&')) a = { t: 'bin', op: '&', a, b: parseNot() };
        return a;
      };
      const parseNot = () => {
        if (eat('!') || eat('~')) return { t: 'un', op: '!', a: parseNot() };
        return parseAtom();
      };
      const parseAtom = () => {
        const t = peek();
        if (!t) throw new Error('Formula ends unexpectedly.');
        if (eat('(')) { const a = parseBic(); if (!eat(')')) throw new Error('Missing closing parenthesis.'); return a; }
        pos++;
        if (t.t === 'num') return { t: 'num', v: t.v ? 1 : 0 };
        if (t.t === 'id') {
          if (t.v === 'true' || t.v === 't') return { t: 'num', v: 1 };
          if (t.v === 'false' || t.v === 'f') return { t: 'num', v: 0 };
          return { t: 'var', n: t.v.toUpperCase() };
        }
        throw new Error('Unexpected token "' + t.v + '".');
      };
      const ast = parseBic();
      if (pos < tk.length) throw new Error('Unexpected trailing token "' + tk[pos].v + '".');
      const vars = [];
      const walk = (n) => {
        if (n.t === 'var' && !vars.includes(n.n)) vars.push(n.n);
        if (n.a) walk(n.a);
        if (n.b) walk(n.b);
      };
      walk(ast);
      vars.sort();
      if (vars.length > 6) return 'Use at most 6 variables; this formula has ' + vars.length + '.';
      const ev = (n, env) => {
        if (n.t === 'num') return n.v === 1;
        if (n.t === 'var') return env[n.n];
        if (n.t === 'un') return !ev(n.a, env);
        if (n.t === 'bin') {
          const a = ev(n.a, env), b = ev(n.b, env);
          if (n.op === '&') return a && b;
          if (n.op === '|') return a || b;
          if (n.op === '^') return a !== b;
          if (n.op === '->') return !a || b;
          if (n.op === '<->') return a === b;
        }
        throw new Error('Bad formula node.');
      };
      const rows = [];
      const n = vars.length;
      const total = Math.pow(2, n);
      let trueCount = 0;
      for (let mask = 0; mask < total; mask++) {
        const env = {};
        vars.forEach((name, i) => { env[name] = !!((mask >> (n - 1 - i)) & 1); });
        const val = ev(ast, env);
        if (val) trueCount++;
        rows.push({ env, val });
      }
      const colW = Math.max(4, String(v.expr).length);
      const header = vars.map((x) => x.padStart(3)).join(' ') + ' | ' + 'Result'.padStart(colW);
      const body = rows.map((row) => vars.map((x) => (row.env[x] ? ' 1' : ' 0')).join(' ') + ' | ' + (row.val ? '1' : '0').padStart(colW));
      const minterms = rows.map((row, i) => row.val ? i : -1).filter((i) => i >= 0);
      const maxterms = rows.map((row, i) => row.val ? -1 : i).filter((i) => i >= 0);
      const cls = trueCount === total ? 'tautology (true on every row)' : trueCount === 0 ? 'contradiction (false on every row)' : 'contingency (mixed truth values)';
      return [
        'Formula: ' + String(v.expr).trim(),
        'Variables: ' + (vars.length ? vars.join(', ') : 'none'),
        'Rows: 2^' + n + ' = ' + total,
        '',
        header,
        '-'.repeat(header.length),
        body.join('\n'),
        '',
        'True rows: ' + trueCount + ', false rows: ' + (total - trueCount),
        'Classification: ' + cls,
        'Minterm indices (row numbers, 0-based): ' + (minterms.length ? minterms.join(', ') : 'none'),
        'Maxterm indices: ' + (maxterms.length ? maxterms.join(', ') : 'none'),
        'Sum-of-minterms shorthand: ' + (minterms.length ? 'Sigma m(' + minterms.join(', ') + ')' : 'false'),
        '',
        'Reading the columns: 1 means true and 0 means false. Implication A -> B is false only when A is true and B is false.'
      ].join('\n');
    }) });

  const isPrime = (n) => {
    n = Math.round(n);
    if (n < 2) return false;
    if (n % 2 === 0) return n === 2;
    if (n % 3 === 0) return n === 3;
    for (let p = 5; p * p <= n; p += 6) if (n % p === 0 || n % (p + 2) === 0) return false;
    return true;
  };
  const factorize = (n) => {
    let x = Math.abs(Math.round(n));
    const f = [];
    for (let p = 2; p * p <= x; p += (p === 2 ? 1 : 2)) {
      while (x % p === 0) { f.push(p); x /= p; }
    }
    if (x > 1) f.push(x);
    return f;
  };
  const factorText = (f) => {
    if (!f.length) return '1';
    const m = new Map();
    f.forEach((p) => m.set(p, (m.get(p) || 0) + 1));
    return Array.from(m.entries()).map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' * ');
  };
  const divisorsOf = (n) => {
    const divs = [];
    const r = Math.round(Math.sqrt(n));
    for (let d = 1; d <= r; d++) {
      if (n % d === 0) { divs.push(d); if (d !== n / d) divs.push(n / d); }
    }
    return divs.sort((a, b) => a - b);
  };

  add({ id: 'b18-qt-math-number-theory', group: G, cat: 'math', name: 'Number Theory Inspector',
    desc: 'Prime factorisation, divisor statistics, totient, Mobius, gcd and Bezout, Collatz path and base conversions.',
    fields: [
      { k: 'n', l: 'Integer n', t: 'number', v: 360 },
      { k: 'm', l: 'Second integer m', t: 'number', v: 84 }
    ],
    run: guard((v) => {
      const n = Math.round(num(v.n, 360));
      const m = Math.round(num(v.m, 84));
      if (n < 1 || n > 1e12) return 'Use an integer n from 1 to 1,000,000,000,000.';
      if (m < 1 || m > 1e12) return 'Use an integer m from 1 to 1,000,000,000,000.';
      const f = factorize(n);
      const fm = new Map();
      f.forEach((p) => fm.set(p, (fm.get(p) || 0) + 1));
      const divs = divisorsOf(n);
      const sigma = Array.from(fm.entries()).reduce((s, [p, e]) => s * (Math.pow(p, e + 1) - 1) / (p - 1), 1);
      const phi = Array.from(fm.keys()).reduce((s, p) => s * (p - 1) / p, n);
      const tau = divs.length;
      const mu = f.length !== new Set(f).size ? 0 : (f.length % 2 === 0 ? 1 : -1);
      const radical = Array.from(fm.keys()).reduce((s, p) => s * p, 1);
      const g = gcd(n, m), l = lcm(n, m);
      let ea = n, eb = m;
      const oldR = [ea, 1, 0], oldS = [eb, 0, 1];
      while (oldS[0] !== 0) {
        const q = Math.floor(oldR[0] / oldS[0]);
        const nr = [oldR[0] - q * oldS[0], oldR[1] - q * oldS[1], oldR[2] - q * oldS[2]];
        oldR[0] = oldS[0]; oldR[1] = oldS[1]; oldR[2] = oldS[2];
        oldS[0] = nr[0]; oldS[1] = nr[1]; oldS[2] = nr[2];
      }
      const inv = m > 1 && g === 1 ? ((oldR[1] % m) + m) % m : null;
      const collatz = [];
      let c = n, peak = n, steps = 0;
      while (c !== 1 && steps < 100000) {
        collatz.push(c);
        c = c % 2 === 0 ? c / 2 : 3 * c + 1;
        peak = Math.max(peak, c);
        steps++;
        if (collatz.length > 40) collatz.shift();
      }
      const digitSum = String(n).split('').reduce((s, d) => s + Number(d), 0);
      let nextP = n + 1, guardP = 0;
      while (!isPrime(nextP) && guardP < 200000) { nextP++; guardP++; }
      let prevP = n - 1;
      while (prevP > 2 && !isPrime(prevP)) prevP--;
      const lambda = Array.from(fm.entries()).reduce((s, [p, e]) => lcm(s, p === 2 && e > 2 ? Math.pow(2, e - 2) : Math.pow(p, e - 1) * (p - 1)), 1);
      return [
        'n = ' + n + ', m = ' + m,
        'Prime factorisation of n: ' + factorText(f),
        'Prime factorisation of m: ' + factorText(factorize(m)),
        'n is prime: ' + (isPrime(n) ? 'yes' : 'no'),
        'Next prime after n: ' + (nextP < n + 200000 ? nextP : 'beyond search limit') + ', prime gap = ' + (nextP - n),
        'Previous prime before n: ' + (prevP >= 2 ? prevP : 'none'),
        '',
        'Divisor count tau(n) = ' + tau,
        'Sum of divisors sigma(n) = ' + nf(sigma, 6),
        'Sum of proper divisors = ' + nf(sigma - n, 6) + ' (' + (sigma - n === n ? 'perfect' : sigma - n > n ? 'abundant' : 'deficient') + ')',
        'Euler totient phi(n) = ' + nf(phi, 6),
        'Mobius mu(n) = ' + mu,
        'Radical rad(n) = ' + radical,
        'Carmichael lambda(n) = ' + nf(lambda, 6),
        'Distinct prime factors omega(n) = ' + fm.size + ', counted with multiplicity Omega(n) = ' + f.length,
        'Divisors (' + tau + '): ' + divs.slice(0, 32).join(', ') + (tau > 32 ? ', ...' : ''),
        '',
        'gcd(n, m) = ' + g,
        'lcm(n, m) = ' + l,
        'Bezout: ' + g + ' = ' + n + ' * (' + oldR[1] + ') + ' + m + ' * (' + oldR[2] + ')',
        'Modular inverse of n mod m: ' + (inv === null ? 'does not exist because gcd > 1' : inv + ' (check ' + n + ' * ' + inv + ' mod ' + m + ' = ' + (n * inv) % m + ')'),
        'Coprime: ' + (g === 1 ? 'yes' : 'no'),
        '',
        'Digit sum = ' + digitSum + ', digital root = ' + (1 + (n - 1) % 9),
        'Binary = ' + n.toString(2),
        'Hexadecimal = 0x' + n.toString(16).toUpperCase(),
        'Roman-ish check: n mod 9 = ' + (n % 9),
        '',
        'Collatz path from n to 1',
        '  steps = ' + steps + ', peak value = ' + peak,
        '  last 40 terms: ' + collatz.join(' -> ') + (collatz.length ? ' -> 1' : '1'),
        '',
        'Multiplication table anchors: n*2 = ' + 2 * n + ', n*3 = ' + 3 * n + ', n^2 = ' + n * n + ', n^3 = ' + n * n * n
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-long-division', group: G, cat: 'math', name: 'Long Division With Repeating Decimals',
    desc: 'Digit-by-digit long division, remainder table, mixed number and repeating decimal cycle detection.',
    fields: [
      { k: 'a', l: 'Dividend', t: 'number', v: 98765 },
      { k: 'b', l: 'Divisor', t: 'number', v: 12 },
      { k: 'pl', l: 'Decimal digits to compute', t: 'number', v: 16 }
    ],
    run: guard((v) => {
      const a = Math.abs(Math.round(num(v.a, 98765)));
      const b = Math.abs(Math.round(num(v.b, 12)));
      if (!b) return 'The divisor must not be zero.';
      const places = clamp(Math.round(num(v.pl, 16)), 1, 40);
      const digits = String(a).split('').map(Number);
      let cur = 0, intQ = '', steps = [];
      digits.forEach((d, i) => {
        cur = cur * 10 + d;
        const qd = Math.floor(cur / b);
        const prod = qd * b;
        intQ += qd;
        steps.push({ label: 'digit ' + (i + 1), brought: d, cur, qd, prod, rem: cur - prod });
        cur -= prod;
      });
      const intPart = Number(intQ || '0');
      let rem = cur;
      const decDigits = [];
      const seen = new Map();
      let cycleStart = -1;
      for (let i = 0; i < places; i++) {
        if (rem === 0) break;
        if (seen.has(rem)) { cycleStart = seen.get(rem); break; }
        seen.set(rem, i);
        rem *= 10;
        const qd = Math.floor(rem / b);
        decDigits.push(qd);
        rem -= qd * b;
      }
      const decStr = decDigits.join('');
      const cycle = cycleStart >= 0 ? decStr.slice(cycleStart) : '';
      const decimal = decStr ? intPart + '.' + decStr.slice(0, cycleStart >= 0 ? cycleStart : decStr.length) + (cycle ? '(' + cycle + ')' : '') : String(intPart);
      const g = gcd(rem === 0 ? 0 : a % b, b) || 1;
      const fractionNum = a % b;
      const mixedWhole = intPart;
      const mixed = fractionNum === 0 ? String(intPart) : mixedWhole + ' ' + (fractionNum / gcd(fractionNum, b)) + '/' + (b / gcd(fractionNum, b));
      const exactNum = a, exactDen = b, eg = gcd(a, b);
      const out = [
        'Divide ' + a + ' by ' + b,
        'Integer quotient = ' + intPart + ', integer remainder = ' + (a % b),
        'Mixed number = ' + mixed,
        'Exact fraction = ' + (exactDen / eg === 1 ? String(exactNum / eg) : (exactNum / eg) + '/' + (exactDen / eg)),
        'Decimal = ' + decimal,
        'Decimal approximation = ' + (a / b).toFixed(Math.min(places, 12)),
        'Percentage = ' + pc(a / b, 4),
        '',
        'Digit-by-digit integer steps',
        '  step   bring down   running value   quotient digit   subtract   remainder',
        steps.map((s, i) => '  ' + String(i + 1).padStart(4) + '   ' + String(s.brought).padStart(10) + '   ' + String(s.cur).padStart(13) + '   ' + String(s.qd).padStart(14) + '   ' + String(s.prod).padStart(8) + '   ' + String(s.rem).padStart(9)).join('\n'),
        '',
        'Fractional steps (remainder times 10, then divide)',
        '  step   remainder in   quotient digit   product   remainder out'
      ];
      let rr = a % b;
      const fsteps = [];
      for (let i = 0; i < Math.min(decDigits.length, 14); i++) {
        const before = rr;
        rr *= 10;
        const qd = Math.floor(rr / b);
        const prod = qd * b;
        const after = rr - prod;
        fsteps.push('  ' + String(i + 1).padStart(4) + '   ' + String(before).padStart(12) + '   ' + String(qd).padStart(14) + '   ' + String(prod).padStart(7) + '   ' + String(after).padStart(13));
        rr = after;
      }
      out.push(fsteps.length ? fsteps.join('\n') : '  none, the division terminates immediately');
      out.push('', 'Repeating cycle: ' + (cycle ? cycle + ' (length ' + cycle.length + ')' : 'none within ' + places + ' digits'),
        'Verification: ' + b + ' * ' + intPart + ' + ' + (a % b) + ' = ' + (b * intPart + a % b) + ' (dividend ' + a + ')',
        'Remainder sequence length before repeat: ' + (cycleStart >= 0 ? cycleStart : seen.size));
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-worksheet', group: G, cat: 'math', name: 'Printable Math Worksheet Generator',
    desc: 'Create a reproducible practice sheet with whole-number operations, an answer key and difficulty statistics.',
    fields: [
      { k: 'count', l: 'Number of problems', t: 'number', v: 10 },
      { k: 'op', l: 'Operation mix', t: 'select', v: 'mixed', opts: [
        { v: 'mixed', l: 'Mixed' }, { v: 'add', l: 'Addition only' }, { v: 'sub', l: 'Subtraction only' },
        { v: 'mul', l: 'Multiplication only' }, { v: 'div', l: 'Division only' }
      ] },
      { k: 'max', l: 'Largest operand', t: 'number', v: 20 },
      { k: 'seed', l: 'Seed', t: 'number', v: 7 },
      { k: 'answers', l: 'Include answer key', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: guard((v) => {
      const count = clamp(Math.round(num(v.count, 10)), 1, 60);
      const max = clamp(Math.round(num(v.max, 20)), 2, 999);
      const seed = Math.round(num(v.seed, 7)) >>> 0;
      let state = seed;
      const next = () => {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const ri = (a, b) => a + Math.floor(next() * (b - a + 1));
      const ops = v.op === 'mixed' ? ['add', 'sub', 'mul', 'div'] : [v.op];
      const sym = { add: '+', sub: '-', mul: '*', div: '/' };
      const probs = [], used = new Set();
      let tries = 0;
      while (probs.length < count && tries < count * 60) {
        tries++;
        const op = ops[ri(0, ops.length - 1)];
        let x, y, ans;
        if (op === 'add') { x = ri(1, max); y = ri(1, max); ans = x + y; }
        else if (op === 'sub') { x = ri(2, max); y = ri(1, x - 1); ans = x - y; }
        else if (op === 'mul') { x = ri(2, Math.min(max, 12)); y = ri(2, Math.min(max, 12)); ans = x * y; }
        else { y = ri(2, Math.min(max, 12)); ans = ri(2, Math.min(max, 12)); x = y * ans; }
        const key = x + sym[op] + y;
        if (used.has(key)) continue;
        used.add(key);
        probs.push({ x, y, op, ans });
      }
      const width = Math.max.apply(null, probs.map((p) => String(p.x).length + String(p.y).length + 6));
      const left = Math.ceil(count / 2);
      const lines = [];
      for (let i = 0; i < left; i++) {
        const p1 = probs[i], p2 = probs[i + left];
        const a = (i + 1) + ') ' + String(p1.x).padStart(4) + ' ' + sym[p1.op] + ' ' + String(p1.y).padEnd(4) + ' = ______';
        const b = p2 ? (i + 1 + left) + ') ' + String(p2.x).padStart(4) + ' ' + sym[p2.op] + ' ' + String(p2.y).padEnd(4) + ' = ______' : '';
        lines.push(a.padEnd(34) + b);
      }
      const byOp = {};
      probs.forEach((p) => { byOp[p.op] = (byOp[p.op] || 0) + 1; });
      const out = [
        'Worksheet: ' + count + ' whole-number problems, seed ' + seed,
        'Operand ceiling: ' + max,
        '',
        lines.join('\n'),
        '',
        'Mix: ' + Object.keys(byOp).map((k) => k + ' ' + byOp[k]).join(', '),
        'Total of all answers = ' + SUM(probs.map((p) => p.ans)),
        'Mean answer = ' + nf(MEAN(probs.map((p) => p.ans)), 4),
        'Largest answer = ' + Math.max.apply(null, probs.map((p) => p.ans)),
        ''
      ];
      if (v.answers !== 'no') {
        out.push('Answer key', probs.map((p, i) => (i + 1) + ') ' + p.x + ' ' + sym[p.op] + ' ' + p.y + ' = ' + p.ans).join('\n'));
      } else {
        out.push('Answer key omitted by request.');
      }
      out.push('', 'The same seed and settings always produce the same sheet.');
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-3d-graph', group: G, cat: 'math', name: 'Surface z = f(x, y) Sampler',
    desc: 'Sample a two-variable surface on a grid, estimate area and signed volume, and draw an ASCII height map.',
    fields: [
      { k: 'expr', l: 'Function z = f(x, y)', t: 'text', v: 'sin(x)*cos(y)' },
      { k: 'xmin', l: 'x minimum', t: 'number', v: -3 },
      { k: 'xmax', l: 'x maximum', t: 'number', v: 3 },
      { k: 'ymin', l: 'y minimum', t: 'number', v: -3 },
      { k: 'ymax', l: 'y maximum', t: 'number', v: 3 },
      { k: 'n', l: 'Grid points per side (9-41)', t: 'number', v: 21 }
    ],
    run: guard((v) => {
      const ast = parseExpr(v.expr);
      let x0 = num(v.xmin, -3), x1 = num(v.xmax, 3), y0 = num(v.ymin, -3), y1 = num(v.ymax, 3);
      if (x0 === x1) x1 = x0 + 1;
      if (y0 === y1) y1 = y0 + 1;
      if (x0 > x1) { const t = x0; x0 = x1; x1 = t; }
      if (y0 > y1) { const t = y0; y0 = y1; y1 = t; }
      const n = clamp(Math.round(num(v.n, 21)), 9, 41);
      const f = (x, y) => {
        try { const z = evalAst(ast, { x, y }); return Number.isFinite(z) ? z : NaN; } catch (e) { return NaN; }
      };
      const dx = (x1 - x0) / (n - 1), dy = (y1 - y0) / (n - 1);
      const Z = [];
     let zmin = Infinity, zmax = -Infinity, zsum = 0, cnt = 0;
      for (let i = 0; i < n; i++) {
        Z[i] = [];
        for (let j = 0; j < n; j++) {
          const z = f(x0 + i * dx, y0 + j * dy);
          Z[i][j] = z;
          if (Number.isFinite(z)) { zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); zsum += z; cnt++; }
        }
      }
      if (!cnt) return 'The function did not produce finite values on this grid.';
      const zmean = zsum / cnt;
      let area = 0, vol = 0, cells = 0;
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) {
        const a = Z[i][j], b = Z[i + 1][j], c = Z[i + 1][j + 1], d = Z[i][j + 1];
        if ([a, b, c, d].every(Number.isFinite)) {
          const areaTri = (P, Q, R) => {
            const ux = Q[0] - P[0], uy = Q[1] - P[1], uz = Q[2] - P[2];
            const vx = R[0] - P[0], vy = R[1] - P[1], vz = R[2] - P[2];
            return 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
          };
          const P1 = [0, 0, a], P2 = [dx, 0, b], P3 = [dx, dy, c], P4 = [0, dy, d];
          area += areaTri(P1, P2, P3) + areaTri(P1, P3, P4);
          vol += (a + b + c + d) / 4 * dx * dy;
          cells++;
        }
      }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, h = Math.min(dx, dy) / 20 || 1e-4;
      const gx = (f(cx + h, cy) - f(cx - h, cy)) / (2 * h);
      const gy = (f(cx, cy + h) - f(cx, cy - h)) / (2 * h);
      const f0 = f(cx, cy);
      const chars = ' .:-=+*#%@';
      const rows = [];
      for (let j = n - 1; j >= 0; j--) {
        let line = '';
        for (let i = 0; i < n; i++) {
          const z = Z[i][j];
          if (!Number.isFinite(z)) { line += '?'; continue; }
          const t = (z - zmin) / (zmax - zmin || 1);
          line += chars[clamp(Math.round(t * (chars.length - 1)), 0, chars.length - 1)];
        }
        rows.push('  ' + line);
      }
      const out = [
        'Surface: z = ' + String(v.expr).trim(),
        'Domain: x in [' + nf(x0, 4) + ', ' + nf(x1, 4) + '], y in [' + nf(y0, 4) + ', ' + nf(y1, 4) + ']',
        'Grid: ' + n + ' x ' + n + ' = ' + (n * n) + ' samples, ' + cnt + ' finite',
        '',
        'Height range: ' + nf(zmin, 6) + ' to ' + nf(zmax, 6) + ', mean ' + nf(zmean, 6),
        'Approximate surface area = ' + nf(area, 6),
        'Approximate signed volume under the surface = ' + nf(vol, 6),
        'Cell footprint dx = ' + nf(dx, 6) + ', dy = ' + nf(dy, 6),
        'Evaluated cells = ' + cells,
        'Average absolute height = ' + nf(MEAN(Z.flat().filter(Number.isFinite).map(Math.abs)), 6),
        '',
        'At the centre (' + nf(cx, 4) + ', ' + nf(cy, 4) + ')',
        '  f = ' + nf(f0, 6),
        '  df/dx = ' + nf(gx, 6),
        '  df/dy = ' + nf(gy, 6),
        '  gradient magnitude = ' + nf(Math.hypot(gx, gy), 6),
        '  steepest ascent direction = ' + nf(deg(Math.atan2(gy, gx)), 4) + ' degrees from the +x axis',
        '',
        'ASCII height map (dark space is low, @ is high, ? is not finite)',
        rows.join('\n'),
        '',
        'Height key: ' + chars.split('').map((c, i) => c === ' ' ? 'space' : c).join(' ')
      ];
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-dice', group: G, cat: 'math', name: 'Dice Sum Probability Lab',
    desc: 'Exact distribution for n dice with s sides, cumulative probabilities, moments and entropy.',
    fields: [
      { k: 'd', l: 'Number of dice', t: 'number', v: 2 },
      { k: 's', l: 'Sides per die', t: 'number', v: 6 },
      { k: 't', l: 'Target sum', t: 'number', v: 7 },
      { k: 'cmp', l: 'Probability of', t: 'select', v: 'at least', opts: ['exactly', 'at least', 'at most'] }
    ],
    run: guard((v) => {
      const d = clamp(Math.round(num(v.d, 2)), 1, 12);
      const s = clamp(Math.round(num(v.s, 6)), 2, 30);
      const target = Math.round(num(v.t, 7));
      const total = Math.pow(s, d);
      if (total > 1e15) return 'That many dice outcomes exceed exact integer precision; reduce the number of dice or sides.';
      let dist = [1];
      for (let k = 0; k < d; k++) {
        const nd = new Array(dist.length + s).fill(0);
        dist.forEach((c, i) => { for (let face = 1; face <= s; face++) nd[i + face] += c; });
        dist = nd;
      }
      const min = d, max = d * s;
      const counts = dist.slice(min, max + 1);
      const probs = counts.map((c) => c / total);
      const cum = [];
      let run = 0;
      probs.forEach((p, i) => { run += p; cum[i] = run; });
      const mean = d * (s + 1) / 2;
      const varD = d * (s * s - 1) / 12;
      const ent = -probs.reduce((e, p) => e + (p > 0 ? p * Math.log2(p) : 0), 0);
      const modeCount = Math.max.apply(null, counts);
      const modeSums = counts.map((c, i) => c === modeCount ? i + min : -1).filter((i) => i >= 0);
      let pExact = 0;
      if (target >= min && target <= max) pExact = probs[target - min];
      let pAtLeast = 0, pAtMost = 0;
      for (let sum = min; sum <= max; sum++) {
        if (sum >= target) pAtLeast += probs[sum - min];
        if (sum <= target) pAtMost += probs[sum - min];
      }
      const chosen = v.cmp === 'exactly' ? pExact : v.cmp === 'at most' ? pAtMost : pAtLeast;
      const rows = counts.map((c, i) => {
        const sum = i + min;
        return '  ' + String(sum).padStart(3) + '  ' + String(c).padStart(8) + '  ' + nf(probs[i], 6).padStart(10) + '  ' + nf(cum[i], 6).padStart(10) + '  ' + '#'.repeat(Math.round(30 * probs[i] / Math.max.apply(null, probs))) ;
      });
      return [
        d + 'd' + s + ': ' + total + ' equally likely ordered outcomes',
        'Sum range ' + min + ' to ' + max + ', target ' + target,
        '',
        '  sum     count   probability   cumulative   shape',
        rows.join('\n'),
        '',
        'P(sum = ' + target + ') = ' + nf(pExact, 8) + ' = ' + pc(pExact, 4),
        'P(sum >= ' + target + ') = ' + nf(pAtLeast, 8) + ' = ' + pc(pAtLeast, 4),
        'P(sum <= ' + target + ') = ' + nf(pAtMost, 8) + ' = ' + pc(pAtMost, 4),
        'Requested: P(sum ' + v.cmp + ' ' + target + ') = ' + nf(chosen, 8) + ' (' + pc(chosen, 4) + ')',
        'Odds against = ' + nf(safeDiv(1 - chosen, chosen, 0), 6) + ' : 1',
        '',
        'Mean = ' + nf(mean, 6),
        'Variance = ' + nf(varD, 6) + ', standard deviation = ' + nf(Math.sqrt(varD), 6),
        'Most likely sum(s): ' + modeSums.join(', ') + ' with ' + modeCount + ' ways each',
        'Entropy = ' + nf(ent, 6) + ' bits, maximum possible = ' + nf(Math.log2(total), 6) + ' bits',
        'P(all dice equal) = ' + nf(s / total, 8),
        'P(at least one ' + s + ') = ' + nf(1 - Math.pow((s - 1) / s, d), 8),
        'Expected number of ' + s + 's = ' + nf(d / s, 6),
        'Coefficient of variation = ' + pc(Math.sqrt(varD) / mean, 4)
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-geometry-board', group: G, cat: 'math', name: 'Triangle Coordinate Board',
    desc: 'From three points: sides, angles, area, centres, radii, medians, altitudes and a full shape classification.',
    fields: [
      { k: 'ax', l: 'A x', t: 'number', v: 0 }, { k: 'ay', l: 'A y', t: 'number', v: 0 },
      { k: 'bx', l: 'B x', t: 'number', v: 4 }, { k: 'by', l: 'B y', t: 'number', v: 0 },
      { k: 'cx', l: 'C x', t: 'number', v: 0 }, { k: 'cy', l: 'C y', t: 'number', v: 3 }
    ],
    run: guard((v) => {
      const A = [num(v.ax, 0), num(v.ay, 0)], B = [num(v.bx, 4), num(v.by, 0)], C = [num(v.cx, 0), num(v.cy, 3)];
      const dist = (P, Q) => Math.hypot(Q[0] - P[0], Q[1] - P[1]);
      const a = dist(B, C), b = dist(C, A), c = dist(A, B);
      const area = 0.5 * Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]));
      if (area < 1e-10) return 'The three points are collinear, so they do not form a triangle.';
      const per = a + b + c, s = per / 2;
      const inr = area / s, cir = (a * b * c) / (4 * area);
      const angA = deg(Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c), -1, 1)));
      const angB = deg(Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1)));
      const angC = 180 - angA - angB;
      const Gc = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
      const D = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1]));
      const O = [
        ((A[0] * A[0] + A[1] * A[1]) * (B[1] - C[1]) + (B[0] * B[0] + B[1] * B[1]) * (C[1] - A[1]) + (C[0] * C[0] + C[1] * C[1]) * (A[1] - B[1])) / D,
        ((A[0] * A[0] + A[1] * A[1]) * (C[0] - B[0]) + (B[0] * B[0] + B[1] * B[1]) * (A[0] - C[0]) + (C[0] * C[0] + C[1] * C[1]) * (B[0] - A[0])) / D
      ];
      const H = [A[0] + B[0] + C[0] - 2 * O[0], A[1] + B[1] + C[1] - 2 * O[1]];
      const N = [(O[0] + H[0]) / 2, (O[1] + H[1]) / 2];
      const mx = Math.max(a, b, c);
      const sidesSorted = [a, b, c].sort((x, y) => x - y);
      const right = Math.abs(sidesSorted[0] ** 2 + sidesSorted[1] ** 2 - sidesSorted[2] ** 2) < 1e-8;
      const shape = right ? 'right' : sidesSorted[2] ** 2 > sidesSorted[0] ** 2 + sidesSorted[1] ** 2 ? 'obtuse' : 'acute';
      const eq = Math.abs(a - b) < 1e-8 && Math.abs(b - c) < 1e-8;
      const iso = !eq && (Math.abs(a - b) < 1e-8 || Math.abs(b - c) < 1e-8 || Math.abs(a - c) < 1e-8);
      const sideKind = eq ? 'equilateral' : iso ? 'isosceles' : 'scalene';
      const med = (x, y, z) => 0.5 * Math.sqrt(2 * y * y + 2 * z * z - x * x);
      const alt = (side) => 2 * area / side;
      const bis = (p, q, side) => (2 * p * q * Math.cos(rad(side) / 2)) / (p + q);
      const signed = 0.5 * ((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]));
      return [
        'A = (' + nf(A[0], 4) + ', ' + nf(A[1], 4) + ')',
        'B = (' + nf(B[0], 4) + ', ' + nf(B[1], 4) + ')',
        'C = (' + nf(C[0], 4) + ', ' + nf(C[1], 4) + ')',
        '',
        'Side a = |BC| = ' + nf(a, 6),
        'Side b = |CA| = ' + nf(b, 6),
        'Side c = |AB| = ' + nf(c, 6),
        'Perimeter = ' + nf(per, 6) + ', semiperimeter = ' + nf(s, 6),
        'Area = ' + nf(area, 6) + ' (shoelace), orientation = ' + (signed > 0 ? 'counter-clockwise' : 'clockwise'),
        'Longest side = ' + nf(mx, 6),
        '',
        'Angles',
        '  A = ' + nf(angA, 6) + ' degrees',
        '  B = ' + nf(angB, 6) + ' degrees',
        '  C = ' + nf(angC, 6) + ' degrees',
        '  sum = ' + nf(angA + angB + angC, 6) + ' degrees',
        'Shape: ' + sideKind + ', ' + shape + ' triangle',
        '',
        'Centres',
        '  centroid G = (' + nf(Gc[0], 6) + ', ' + nf(Gc[1], 6) + ')',
        '  circumcentre O = (' + nf(O[0], 6) + ', ' + nf(O[1], 6) + ')',
        '  orthocentre H = (' + nf(H[0], 6) + ', ' + nf(H[1], 6) + ')',
        '  nine-point centre N = (' + nf(N[0], 6) + ', ' + nf(N[1], 6) + ')',
        '  inradius r = ' + nf(inr, 6) + ', circumradius R = ' + nf(cir, 6),
        '  Euler check OH = ' + nf(dist(O, H), 6) + ', 3 * OG = ' + nf(3 * dist(O, Gc), 6),
        '',
        'Medians',
        '  from A = ' + nf(med(a, b, c), 6),
        '  from B = ' + nf(med(b, a, c), 6),
        '  from C = ' + nf(med(c, a, b), 6),
        'Altitudes',
        '  to a = ' + nf(alt(a), 6) + ', to b = ' + nf(alt(b), 6) + ', to c = ' + nf(alt(c), 6),
        'Angle bisectors',
        '  from A = ' + nf(bis(b, c, angA), 6),
        '  from B = ' + nf(bis(a, c, angB), 6),
        '  from C = ' + nf(bis(a, b, angC), 6),
        '',
        'Area checks: r * s = ' + nf(inr * s, 6) + ', a*b*c/(4R) = ' + nf(a * b * c / (4 * cir), 6),
        'Heron: sqrt(s(s-a)(s-b)(s-c)) = ' + nf(Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c))), 6),
        'Bounding box: width ' + nf(Math.max(A[0], B[0], C[0]) - Math.min(A[0], B[0], C[0]), 6) + ', height ' + nf(Math.max(A[1], B[1], C[1]) - Math.min(A[1], B[1], C[1]), 6),
        'Nine-point radius R/2 = ' + nf(cir / 2, 6)
      ].join('\n');
    }) });

  const jetAdd = (a, b) => a.map((x, i) => x + b[i]);
  const jetSub = (a, b) => a.map((x, i) => x - b[i]);
  const jetMul = (a, b) => {
    const out = new Array(a.length).fill(0);
    for (let i = 0; i < a.length; i++) for (let j = 0; i + j < a.length; j++) out[i + j] += a[i] * b[j];
    return out;
  };
  const jetDiv = (a, b) => {
    const out = new Array(a.length).fill(0);
    out[0] = a[0] / b[0];
    for (let k = 1; k < a.length; k++) {
      let s = 0;
      for (let j = 1; j <= k; j++) s += b[j] * out[k - j];
      out[k] = (a[k] - s) / b[0];
    }
    return out;
  };
  const jetExp = (a) => {
    const out = new Array(a.length).fill(0);
    out[0] = Math.exp(a[0]);
    for (let k = 1; k < a.length; k++) {
      let s = 0;
      for (let j = 1; j <= k; j++) s += j * a[j] * out[k - j];
      out[k] = s / k;
    }
    return out;
  };
  const jetLog = (a) => {
    const d = a.map((x, i) => (i + 1) * a[i + 1] || 0).slice(0, a.length - 1);
    d.push(0);
    const q = jetDiv(d, a);
    const out = new Array(a.length).fill(0);
    out[0] = Math.log(a[0]);
    for (let k = 1; k < a.length; k++) out[k] = q[k - 1] / k;
    return out;
  };
  const jetSqrt = (a) => {
    const out = new Array(a.length).fill(0);
    out[0] = Math.sqrt(a[0]);
    for (let k = 1; k < a.length; k++) {
      let s = 0;
      for (let i = 1; i < k; i++) s += out[i] * out[k - i];
      out[k] = (a[k] - s) / (2 * out[0]);
    }
    return out;
  };
  const jetSinCos = (a) => {
    const n = a.length, s = new Array(n).fill(0), c = new Array(n).fill(0);
    s[0] = Math.sin(a[0]); c[0] = Math.cos(a[0]);
    for (let k = 1; k < n; k++) {
      let ss = 0, cc = 0;
      for (let i = 1; i <= k; i++) {
        ss += i * a[i] * c[k - i];
        cc -= i * a[i] * s[k - i];
      }
      s[k] = ss / k;
      c[k] = cc / k;
    }
    return { s, c };
  };
  const jetAtan = (a) => {
    const one = [1].concat(new Array(a.length - 1).fill(0));
    const q = jetDiv(one, jetAdd(one, jetMul(a, a)));
    const out = new Array(a.length).fill(0);
    out[0] = Math.atan(a[0]);
    for (let k = 1; k < a.length; k++) out[k] = q[k - 1] / k;
    return out;
  };
  const taylorPreset = (name, z, order) => {
    const x = new Array(order + 1).fill(0);
    x[0] = z;
    if (order >= 1) x[1] = 1;
    if (name === 'exp') return jetExp(x);
    if (name === 'sin') return jetSinCos(x).s;
    if (name === 'cos') return jetSinCos(x).c;
    if (name === 'tan') { const sc = jetSinCos(x); return jetDiv(sc.s, sc.c); }
    if (name === 'ln1p') return jetLog(jetAdd([1].concat(new Array(order).fill(0)), x));
    if (name === 'inv1mx') return jetDiv([1].concat(new Array(order).fill(0)), jetSub([1].concat(new Array(order).fill(0)), x));
    if (name === 'sqrt1p') return jetSqrt(jetAdd([1].concat(new Array(order).fill(0)), x));
    if (name === 'atan') return jetAtan(x);
    throw new Error('Unknown preset.');
  };
  const taylorTrue = (name, z) => {
    if (name === 'exp') return Math.exp(z);
    if (name === 'sin') return Math.sin(z);
    if (name === 'cos') return Math.cos(z);
    if (name === 'tan') return Math.tan(z);
    if (name === 'ln1p') return Math.log(1 + z);
    if (name === 'inv1mx') return 1 / (1 - z);
    if (name === 'sqrt1p') return Math.sqrt(1 + z);
    if (name === 'atan') return Math.atan(z);
    return NaN;
  };

  add({ id: 'b18-qt-math-taylor', group: G, cat: 'math', name: 'Taylor Series Expander',
    desc: 'Build Taylor coefficients by truncated power-series arithmetic, print the polynomial and measure the remainder.',
    fields: [
      { k: 'fn', l: 'Function', t: 'select', v: 'sin', opts: [
        { v: 'exp', l: 'e^x' }, { v: 'sin', l: 'sin x' }, { v: 'cos', l: 'cos x' }, { v: 'tan', l: 'tan x' },
        { v: 'ln1p', l: 'ln(1 + x)' }, { v: 'inv1mx', l: '1/(1 - x)' }, { v: 'sqrt1p', l: 'sqrt(1 + x)' }, { v: 'atan', l: 'atan x' }
      ] },
      { k: 'a', l: 'Expansion centre a', t: 'number', v: 0 },
      { k: 'order', l: 'Order (0-12)', t: 'number', v: 7 },
      { k: 'x', l: 'Evaluate series at x =', t: 'number', v: 1 }
    ],
    run: guard((v) => {
      const order = clamp(Math.round(num(v.order, 7)), 0, 12);
      const a = num(v.a, 0);
      const xv = num(v.x, 1);
      const coef = taylorPreset(v.fn, a, order);
      const factorials = [1];
      for (let k = 1; k <= order; k++) factorials[k] = factorials[k - 1] * k;
      const t = xv - a;
      const partial = [];
      let acc = 0, pw = 1;
      for (let k = 0; k <= order; k++) {
        acc += coef[k] * pw;
        partial.push(acc);
        pw *= t;
      }
      const seriesVal = acc;
      const trueVal = taylorTrue(v.fn, xv);
      const err = Math.abs(seriesVal - trueVal);
      const tv = Math.abs(a) < 1e-12 ? 'x' : '(x - ' + nf(a, 4) + ')';
      const terms = [];
      coef.forEach((c, k) => {
        if (Math.abs(c) < 1e-13) return;
        const coefTxt = k > 0 && Math.abs(Math.abs(c) - 1) < 1e-12 ? '' : nf(Math.abs(c), 6);
        const body = coefTxt + (k === 0 ? '' : k === 1 ? tv : tv + '^' + k);
        terms.push((c < 0 ? ' - ' : ' + ') + body);
      });
      let poly = terms.join('');
      if (poly.startsWith(' + ')) poly = poly.slice(3);
      if (poly.startsWith(' - ')) poly = '-' + poly.slice(3);
      if (!poly) poly = '0';
      let nxt = NaN;
      if (order < 12) {
        for (let k = order + 1; k <= 12; k++) {
          const cAll = taylorPreset(v.fn, a, k);
          const term = Math.abs(cAll[k] * Math.pow(t, k));
          if (term > 1e-15) { nxt = term; break; }
        }
      }
      return [
        'Function: ' + v.fn + ', centre a = ' + nf(a, 6) + ', order n = ' + order,
        'Series variable: ' + tv,
        '',
        'Taylor polynomial T' + order + '(x) =',
        '  ' + poly,
        '',
        'Coefficients c_k = f^(k)(a)/k!:',
        coef.map((c, k) => '  k=' + String(k).padStart(2) + '  c=' + nf(c, 10).padStart(14) + '  f^(' + k + ')(a)=' + nf(c * factorials[k], 8)).join('\n'),
        '',
        'Evaluation at x = ' + nf(xv, 6) + ' (so x - a = ' + nf(t, 6) + ')',
        '  series value = ' + nf(seriesVal, 12),
        '  reference value = ' + nf(trueVal, 12),
        '  absolute error = ' + nf(err, 12),
        '  relative error = ' + (Math.abs(trueVal) > 1e-15 ? pc(err / Math.abs(trueVal), 6) : 'n/a'),
        '',
        'Partial sums as terms are added:',
        partial.map((p, k) => '  n=' + String(k).padStart(2) + '  ' + nf(p, 10)).join('\n'),
        '',
        'Term ratio near this point = ' + nf(Math.abs(t), 6) + '; the series is most reliable when this is below 1.',
        'Magnitude of the first non-zero omitted term = ' + (Number.isFinite(nxt) ? nf(nxt, 10) : 'none within order 12')
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-hypothesis-test', group: G, cat: 'math', name: 'Hypothesis Test Calculator',
    desc: 'One-sample, Welch two-sample, paired t tests and a known-sigma z test with p-value, interval and effect size.',
    fields: [
      { k: 'test', l: 'Test', t: 'select', v: 'two', opts: [
        { v: 'one', l: 'One-sample t' }, { v: 'two', l: 'Two-sample Welch t' },
        { v: 'paired', l: 'Paired t' }, { v: 'z', l: 'One-sample z, sigma known' }
      ] },
      { k: 'a', l: 'Sample A', t: 'textarea', rows: 3, v: '12, 15, 14, 10, 13, 16, 11, 15' },
      { k: 'b', l: 'Sample B (not used for one-sample)', t: 'textarea', rows: 3, v: '18, 20, 17, 19, 22, 16, 21, 18' },
      { k: 'mu0', l: 'Null mean mu0', t: 'number', v: 0 },
      { k: 'sigma', l: 'Known sigma (z test)', t: 'number', v: 5 },
      { k: 'alpha', l: 'Significance level', t: 'number', v: 0.05 },
      { k: 'tails', l: 'Alternative', t: 'select', v: 'two', opts: [
        { v: 'two', l: 'Not equal' }, { v: 'left', l: 'Less than' }, { v: 'right', l: 'Greater than' }
      ] }
    ],
    run: guard((v) => {
      const A = parseNums(v.a), B = parseNums(v.b);
      const mu0 = num(v.mu0, 0), alpha = clamp(num(v.alpha, 0.05), 0.000001, 0.5);
      const tails = v.tails || 'two';
      let stat = 0, dfv = 0, se = 0, est = 0, n = 0, kind = '';
      let pairedDiffs = null;
      const pval = (s0, df0, isZ) => {
        const cdf = (q) => (isZ ? normCdf(q) : tCdf(q, df0));
        if (tails === 'two') return 2 * (1 - cdf(Math.abs(s0)));
        return tails === 'left' ? cdf(s0) : 1 - cdf(s0);
      };
      if (A.length < 2) return 'Sample A needs at least two values.';
      if (v.test === 'two') {
        if (B.length < 2) return 'Sample B needs at least two values for a two-sample test.';
        const m1 = MEAN(A), m2 = MEAN(B), v1 = variance(A, true), v2 = variance(B, true);
        se = Math.sqrt(v1 / A.length + v2 / B.length);
        stat = se > 0 ? (m1 - m2) / se : 0;
        dfv = (se > 0) ? Math.pow(v1 / A.length + v2 / B.length, 2) / (Math.pow(v1 / A.length, 2) / (A.length - 1) + Math.pow(v2 / B.length, 2) / (B.length - 1)) : A.length + B.length - 2;
        est = m1 - m2;
        n = A.length + B.length;
        kind = 'Welch two-sample t';
      } else if (v.test === 'paired') {
        if (B.length !== A.length) return 'Paired samples need equal lengths; got ' + A.length + ' and ' + B.length + '.';
        const diffs = A.map((x, i) => x - B[i]);
        const md = MEAN(diffs), sdd = sd(diffs, true);
        se = sdd / Math.sqrt(diffs.length);
        stat = se > 0 ? (md - mu0) / se : 0;
        dfv = diffs.length - 1;
        est = md;
        n = diffs.length;
        kind = 'paired t';
        pairedDiffs = diffs;
      } else if (v.test === 'z') {
        const sig = Math.abs(num(v.sigma, 5));
        if (!sig) return 'Known sigma must be greater than zero.';
        se = sig / Math.sqrt(A.length);
        stat = (MEAN(A) - mu0) / se;
        dfv = A.length - 1;
        est = MEAN(A);
        n = A.length;
        kind = 'one-sample z';
      } else {
        const s0 = sd(A, true);
        se = s0 / Math.sqrt(A.length);
        stat = se > 0 ? (MEAN(A) - mu0) / se : 0;
        dfv = A.length - 1;
        est = MEAN(A);
        n = A.length;
        kind = 'one-sample t';
      }
      const isZ = v.test === 'z';
      const degenerate = !(se > 0);
      if (degenerate) stat = Math.abs(est - mu0) < 1e-12 ? 0 : (est > mu0 ? 1 : -1) * 1e8;
      const p = clamp(pval(stat, dfv, isZ), 0, 1);
      const tailDiv = tails === 'two' ? 2 : 1;
      const crit = isZ ? normInv(1 - alpha / tailDiv) : tInv(1 - alpha / tailDiv, dfv);
      const critCI = isZ ? normInv(1 - alpha / 2) : tInv(1 - alpha / 2, dfv);
      let ciLo = 0, ciHi = 0;
      if (v.test === 'two' || v.test === 'paired') {
        ciLo = est - critCI * se; ciHi = est + critCI * se;
      } else if (v.test === 'z') {
        ciLo = MEAN(A) - critCI * se; ciHi = MEAN(A) + critCI * se;
      } else {
        ciLo = MEAN(A) - critCI * se; ciHi = MEAN(A) + critCI * se;
      }
      let effect = NaN, effectName = '';
      if (v.test === 'one') { const s0 = sd(A, true); effect = s0 > 0 ? (MEAN(A) - mu0) / s0 : NaN; effectName = "Cohen's d"; }
      else if (v.test === 'z') { effect = (MEAN(A) - mu0) / Math.abs(num(v.sigma, 5)); effectName = "Cohen's d (sigma known)"; }
      else if (v.test === 'paired') { const s0 = sd(pairedDiffs, true); effect = s0 > 0 ? (MEAN(pairedDiffs) - mu0) / s0 : NaN; effectName = "Cohen's dz"; }
      else {
        const sp = Math.sqrt(((A.length - 1) * variance(A, true) + (B.length - 1) * variance(B, true)) / (A.length + B.length - 2));
        effect = sp > 0 ? (MEAN(A) - MEAN(B)) / sp : NaN;
        effectName = "Cohen's d (pooled)";
      }
      const h0 = v.test === 'two' ? 'muA = muB' : v.test === 'paired' ? 'mean difference = ' + nf(mu0, 4) : 'mu = ' + nf(mu0, 4);
      const h1Text = v.test === 'two'
        ? (tails === 'two' ? 'muA is not equal to muB' : 'muA is ' + (tails === 'left' ? 'less' : 'greater') + ' than muB')
        : (v.test === 'paired' ? 'mean difference' : 'mu') + (tails === 'two' ? ' is not equal to ' : ' is ' + (tails === 'left' ? 'less' : 'greater') + ' than ') + nf(mu0, 4);
      const decision = p < alpha ? 'reject the null hypothesis' : 'fail to reject the null hypothesis';
      return [
        'Test: ' + kind,
        'H0: ' + h0,
        'H1: ' + h1Text,
        'Alpha = ' + nf(alpha, 4) + ', tails = ' + tails,
        '',
        'Sample A: n=' + A.length + ', mean=' + nf(MEAN(A), 6) + ', sd=' + nf(sd(A, true), 6),
        (v.test === 'two' || v.test === 'paired') ? 'Sample B: n=' + B.length + ', mean=' + nf(MEAN(B), 6) + ', sd=' + nf(sd(B, true), 6) : 'Sample B not used in this test',
        '',
        'Estimate = ' + nf(est, 8),
        'Standard error = ' + nf(se, 8),
        'Test statistic = ' + nf(stat, 8),
        'Degrees of freedom = ' + nf(dfv, 4),
        'p-value = ' + nf(p, 8) + ' (' + pc(p, 6) + ')',
        'Critical value at alpha = ' + nf(crit, 6),
        '',
        'Decision: ' + decision + ' at alpha = ' + nf(alpha, 4),
        'Two-sided ' + (1 - alpha) * 100 + '% confidence interval: ' + nf(ciLo, 8) + ' to ' + nf(ciHi, 8),
        effectName + ' = ' + (Number.isFinite(effect)
          ? nf(effect, 6) + ' (' + (Math.abs(effect) < 0.2 ? 'negligible' : Math.abs(effect) < 0.5 ? 'small' : Math.abs(effect) < 0.8 ? 'medium' : 'large') + ')'
          : 'not defined because the sample spread is zero'),
        '',
        degenerate ? 'Note: the standard error is zero, so the t ratio is reported at a saturated magnitude. A constant sample cannot support a conventional t approximation.' : '',
        'Interpretation: ' + (p < alpha ? 'The observed difference is unlikely under H0.' : 'There is not enough evidence against H0 at this alpha.'),
        'p is the probability of a result at least this extreme if H0 were true; it is not the probability that H0 is true.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-pascal', group: G, cat: 'math', name: 'Pascal Triangle and Binomial Lab',
    desc: 'Build rows exactly with big integers, then check row sums, Catalan numbers, diagonal Fibonacci sums and odd-entry counts.',
    fields: [
      { k: 'rows', l: 'Rows to print (1-18)', t: 'number', v: 10 },
      { k: 'n', l: 'Binomial n', t: 'number', v: 10 },
      { k: 'k', l: 'Binomial k', t: 'number', v: 3 }
    ],
    run: guard((v) => {
      const rows = clamp(Math.round(num(v.rows, 10)), 1, 18);
      const n = clamp(Math.round(num(v.n, 10)), 0, 50);
      const k = clamp(Math.round(num(v.k, 3)), 0, n);
      const T = [];
      for (let r = 0; r < rows; r++) {
        const row = [];
        for (let j = 0; j <= r; j++) row.push(bigComb(r, j));
        T.push(row);
      }
      const last = T[rows - 1].map((x) => x.toString()).join(' ');
      const width = last.length;
      const tri = T.map((row, r) => {
        const txt = row.map((x) => x.toString()).join(' ');
        const pad = Math.floor((width - txt.length) / 2);
        return '  ' + ' '.repeat(Math.max(0, pad)) + txt;
      });
      const cat = [];
      for (let r = 0; r < Math.min(rows, 12); r++) cat.push('C' + r + '=' + (bigComb(2 * r, r) / BigInt(r + 1)).toString());
      const fib = [];
      for (let nn = 0; nn <= Math.min(rows + 2, 14); nn++) {
        let f = 0n;
        for (let j = 0; j <= Math.floor(nn / 2); j++) f += bigComb(nn - j, j);
        fib.push('F' + (nn + 1) + '=' + f.toString());
      }
      const oddCounts = T.map((row, r) => ({ r, odd: row.filter((x) => x % 2n === 1n).length, pred: Math.pow(2, r.toString(2).split('').filter((d) => d === '1').length) }));
      const sier = [];
      for (let r = 0; r < Math.min(rows, 16); r++) {
        sier.push('  ' + T[r].map((x) => (x % 2n === 1n ? '#' : '.')).join(' '));
      }
      let permN = 1n;
      for (let i = 0; i < k; i++) permN *= BigInt(n - i);
      return [
        'Pascal triangle, ' + rows + ' rows (exact big integers)',
        tri.join('\n'),
        '',
        'Row sums (should be 2^r)',
        T.map((row, r) => '  row ' + String(r).padStart(2) + ': ' + row.reduce((s, x) => s + x, 0n).toString() + ' = 2^' + r).join('\n'),
        '',
        'Catalan numbers from C(2r, r)/(r + 1)',
        '  ' + cat.join(', '),
        '',
        'Fibonacci from shallow diagonals',
        '  ' + fib.join(', '),
        '',
        'Odd entries per row versus the 2^(number of 1 bits in r) rule',
        oddCounts.map((o) => '  row ' + String(o.r).padStart(2) + ': odd=' + String(o.odd).padStart(3) + ', predicted=' + String(o.pred).padStart(3) + (o.odd === o.pred ? ' ok' : ' mismatch')).join('\n'),
        '',
        'Sierpinski pattern, odd cells marked #',
        sier.join('\n'),
        '',
        'Selected binomial values',
        '  C(' + n + ', ' + k + ') = ' + bigComb(n, k).toString(),
        '  C(' + n + ', ' + (n - k) + ') = ' + bigComb(n, n - k).toString(),
        '  permutations P(' + n + ', ' + k + ') = ' + permN.toString(),
        '  combinations with repetition C(n+k-1, k) = ' + bigComb(n + k - 1, k).toString(),
        '  row ' + n + ' has ' + (n + 1) + ' entries',
        '  middle entry of row ' + n + ' = ' + bigComb(n, Math.floor(n / 2)).toString(),
        '  binomial probability of exactly ' + k + ' successes in ' + n + ' fair trials = ' + nf(Number(bigComb(n, k)) / Math.pow(2, n), 8)
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-limit', group: G, cat: 'math', name: 'Numerical Limit Explorer',
    desc: 'Approach a point from both sides, Richardson-extrapolate the sequences and test continuity at the point.',
    fields: [
      { k: 'expr', l: 'Function of x', t: 'text', v: 'sin(x)/x' },
      { k: 'c', l: 'Approach x =', t: 'number', v: 0 },
      { k: 'dir', l: 'Direction', t: 'select', v: 'both', opts: ['both', 'left', 'right'] },
      { k: 'h0', l: 'First step size', t: 'number', v: 0.1 }
    ],
    run: guard((v) => {
      const ast = parseExpr(v.expr);
      const c = num(v.c, 0);
      let h0 = Math.abs(num(v.h0, 0.1)) || 0.1;
      const f = (x) => {
        try { const y = evalAst(ast, { x }); return Number.isFinite(y) ? y : NaN; } catch (e) { return NaN; }
      };
      const hs = [];
      for (let i = 0; i < 8; i++) hs.push(h0 / Math.pow(10, i));
      const rows = hs.map((h) => ({ h, left: f(c - h), right: f(c + h) }));
      const seq = (key) => rows.map((r) => r[key]).filter(Number.isFinite);
      const extra = (arr) => {
        if (arr.length < 2) return arr.length ? arr[arr.length - 1] : NaN;
        const a = arr[arr.length - 2], b = arr[arr.length - 1];
        return (4 * b - a) / 3;
      };
      const Ls = seq('left'), Rs = seq('right');
      const extraL = extra(Ls), extraR = extra(Rs);
      const fc = f(c);
      const both = v.dir === 'both';
      let verdict = '';
      if (both) {
        if (!Number.isFinite(extraL) || !Number.isFinite(extraR)) verdict = 'At least one side has no finite samples; the two-sided limit cannot be confirmed.';
        else {
          const scale = Math.max(1, Math.abs(extraL), Math.abs(extraR));
          if (Math.abs(extraL - extraR) < 1e-4 * scale) verdict = 'The one-sided estimates agree, so the two-sided limit is about ' + nf((extraL + extraR) / 2, 10) + '.';
          else if (Math.abs(extraL) > 1e6 && Math.abs(extraR) > 1e6) verdict = 'Both sides grow without bound in magnitude; no finite two-sided limit.';
          else verdict = 'The one-sided estimates disagree (' + nf(extraL, 8) + ' versus ' + nf(extraR, 8) + '), so the two-sided limit does not exist.';
        }
      } else if (v.dir === 'left') {
        verdict = Number.isFinite(extraL) ? 'Left-hand limit is about ' + nf(extraL, 10) + '.' : 'The left-hand sequence has no finite estimate.';
      } else {
        verdict = Number.isFinite(extraR) ? 'Right-hand limit is about ' + nf(extraR, 10) + '.' : 'The right-hand sequence has no finite estimate.';
      }
      const hay = '  step h          x = c - h        f(left)          x = c + h       f(right)';
      return [
        'Function: ' + String(v.expr).trim(),
        'Approaching c = ' + nf(c, 6) + ', first step ' + nf(h0, 6),
        '',
        hay,
        rows.map((r) => '  ' + nf(r.h, 8).padStart(10) + '   ' + nf(c - r.h, 8).padStart(12) + '   ' + (Number.isFinite(r.left) ? nf(r.left, 10) : 'n/a').padStart(14) + '   ' + nf(c + r.h, 8).padStart(12) + '   ' + (Number.isFinite(r.right) ? nf(r.right, 10) : 'n/a').padStart(14)).join('\n'),
        '',
        'Richardson estimates',
        '  left side  = ' + (Number.isFinite(extraL) ? nf(extraL, 12) : 'n/a'),
        '  right side = ' + (Number.isFinite(extraR) ? nf(extraR, 12) : 'n/a'),
        '',
        'f(' + nf(c, 6) + ') directly = ' + (Number.isFinite(fc) ? nf(fc, 12) : 'not defined'),
        'Continuity at c: ' + (Number.isFinite(fc) && Number.isFinite(extraL) && Number.isFinite(extraR) && Math.abs(fc - (extraL + extraR) / 2) < 1e-6 ? 'looks continuous' : 'not continuous or not defined'),
        '',
        'Conclusion: ' + verdict,
        '',
        'Numeric limits use shrinking steps and extrapolation; a very sharp feature or floating-point noise can mislead, so compare with an algebraic limit when possible.'
      ].join('\n');
    }) });

  const matText = (M, d = 4) => {
    const w = Math.max.apply(null, M.flat().map((x) => nf(x, d).length));
    return M.map((r) => '  [ ' + r.map((x) => nf(x, d).padStart(w)).join('  ') + ' ]').join('\n');
  };

  add({ id: 'b18-qt-math-matrix-steps', group: G, cat: 'math', name: 'Matrix Step Solver',
    desc: 'Determinant, inverse, rank, Gauss-Jordan row operations, linear solve, eigenvalues and norm condition.',
    fields: [
      { k: 'A', l: 'Matrix A (rows separated by ;)', t: 'textarea', rows: 3, v: '2, 1; 5, 3' },
      { k: 'b', l: 'Right-hand side b', t: 'text', v: '1; 2' },
      { k: 'op', l: 'Report focus', t: 'select', v: 'full', opts: [
        { v: 'full', l: 'Full report' }, { v: 'det', l: 'Determinant' }, { v: 'inv', l: 'Inverse' },
        { v: 'solve', l: 'Solve Ax = b' }, { v: 'rref', l: 'Row reduction' }, { v: 'eigen', l: 'Eigenvalues' }
      ] }
    ],
    run: guard((v) => {
      const A = parseMatrix(v.A);
      const n = A.length;
      if (n > 6) return 'Keep the matrix at 6x6 or smaller.';
      const b = parseNums(v.b);
      const d = det(A);
      const rankInfo = rrefSteps(A);
      const inv = inverse(A);
      const tr = A.reduce((s, r, i) => s + r[i], 0);
      const colSums = A[0].map((_, j) => A.reduce((s, r) => s + Math.abs(r[j]), 0));
      const fro = Math.sqrt(A.flat().reduce((s, x) => s + x * x, 0));
      const sym = A.every((r, i) => r.every((x, j) => Math.abs(x - A[j][i]) < 1e-10));
      const out = [
        'Matrix A (' + n + ' x ' + A[0].length + ')',
        matText(A),
        'Rank = ' + rankInfo.rank + ', trace = ' + nf(tr, 6),
        'Determinant = ' + nf(d, 8),
        'Frobenius norm = ' + nf(fro, 6),
        'Symmetric = ' + (sym ? 'yes' : 'no'),
        'Diagonal = ' + A.map((r, i) => nf(r[i], 4)).join(', '),
        'Row sums = ' + A.map((r) => nf(SUM(r), 4)).join(', '),
        'Column sums = ' + colSums.map((x) => nf(x, 4)).join(', '),
        'Maximum column sum = ' + nf(Math.max.apply(null, colSums), 6),
        ''
      ];
      if (v.op === 'full' || v.op === 'rref') {
        out.push('Row reduction to reduced row echelon form');
        out.push('  Starting matrix:');
        out.push(matText(A));
        if (rankInfo.steps.length) {
          out.push('  Row operations performed:');
          rankInfo.steps.forEach((s, i) => out.push('    ' + (i + 1) + '. ' + s));
        } else out.push('  The matrix was already in reduced row echelon form.');
        out.push('  Result:');
        out.push(matText(rankInfo.R));
        out.push('');
      }
      if (v.op === 'full' || v.op === 'det') {
        out.push('Determinant detail');
        out.push('  det(A) = ' + nf(d, 10));
        out.push('  ' + (Math.abs(d) < 1e-12 ? 'The matrix is singular: its columns are linearly dependent.' : 'The matrix is invertible.'));
        out.push('');
      }
      if (v.op === 'full' || v.op === 'inv') {
        out.push('Inverse');
        if (inv) {
          out.push(matText(inv));
          out.push('  Check A * A^-1 (should be the identity):');
          out.push(matText(matMul(A, inv), 6));
        } else out.push('  No inverse exists because the determinant is zero.');
        out.push('');
      }
      if (v.op === 'full' || v.op === 'solve') {
        out.push('Solve A x = b');
        if (b.length !== n) {
          out.push('  b has ' + b.length + ' entries but A needs ' + n + '.');
        } else {
          const x = solveLinear(A, b);
          if (x) {
            out.push('  x = [' + x.map((t) => nf(t, 6)).join(', ') + ']');
            out.push('  Residual ||A x - b|| = ' + nf(Math.hypot.apply(null, matVec(A, x).map((t, i) => t - b[i])), 8));
          } else out.push('  No unique solution: the coefficient matrix is singular.');
          if (n <= 4) {
            const aug = A.map((r, i) => r.concat(b[i]));
            const ar = rrefSteps(aug);
            out.push('  Augmented RREF steps: ' + (ar.steps.length ? ar.steps.join('; ') : 'none needed'));
            out.push(matText(ar.R));
          }
        }
        out.push('');
      }
      if (v.op === 'full' || v.op === 'eigen') {
        out.push('Eigenvalues');
        if (n === 2) {
          const eig = eig2(A);
          eig.forEach((z, i) => out.push('  lambda' + (i + 1) + ' = ' + cfmt(z, 8)));
          if (eig.every((z) => Math.abs(z.im) < 1e-9)) {
            eig.forEach((z) => {
              const vec = eigVec2(A, z);
              out.push('  eigenvector for ' + nf(z.re, 6) + ': (' + cfmt(vec[0], 6) + ', ' + cfmt(vec[1], 6) + ')');
            });
          } else out.push('  Complex pair: the real matrix has a rotation-scaling action in that plane.');
          out.push('  Characteristic polynomial: lambda^2 - ' + nf(tr, 6) + ' lambda + ' + nf(d, 6) + ' = 0');
        } else if (n === 3) {
          let m2 = 0;
          for (let i = 0; i < 2; i++) for (let j = i + 1; j < 3; j++) m2 += A[i][i] * A[j][j] - A[i][j] * A[j][i];
          const roots = polyRoots([1, -tr, m2, -d]);
          roots.forEach((z, i) => out.push('  lambda' + (i + 1) + ' = ' + cfmt(z, 8)));
          out.push('  Characteristic polynomial: lambda^3 - ' + nf(tr, 6) + ' lambda^2 + ' + nf(m2, 6) + ' lambda - ' + nf(d, 6) + ' = 0');
        } else {
          out.push('  Exact closed-form eigenvalues are shown for sizes 2 and 3 only.');
        }
        if (inv) {
          const invCol = inv[0].map((_, j) => inv.reduce((s, r) => s + Math.abs(r[j]), 0));
          out.push('  1-norm condition estimate = ' + nf(Math.max.apply(null, colSums) * Math.max.apply(null, invCol), 6));
        }
        out.push('');
      }
      out.push('Note: row operations are logged exactly as they are applied, with pivoting for numerical stability.');
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-function-analysis', group: G, cat: 'math', name: 'Function Curve Analyst',
    desc: 'Scan a function for zeros, turning points, inflections, monotonic stretches, symmetry and end behaviour.',
    fields: [
      { k: 'expr', l: 'f(x)', t: 'text', v: 'x^3 - 3*x' },
      { k: 'xmin', l: 'Window start', t: 'number', v: -5 },
      { k: 'xmax', l: 'Window end', t: 'number', v: 5 },
      { k: 'n', l: 'Sample points', t: 'number', v: 1201 }
    ],
    run: guard((v) => {
      const ast = parseExpr(v.expr);
      let lo = num(v.xmin, -5), hi = num(v.xmax, 5);
      if (lo === hi) hi = lo + 1;
      if (lo > hi) { const t = lo; lo = hi; hi = t; }
      const N = clamp(Math.round(num(v.n, 1201)), 201, 4001);
      const f = (x) => {
        try { const y = evalAst(ast, { x }); return Number.isFinite(y) ? y : NaN; } catch (e) { return NaN; }
      };
      const xs = [], ys = [];
      for (let i = 0; i < N; i++) { const x = lo + (hi - lo) * i / (N - 1); xs.push(x); ys.push(f(x)); }
      const h = xs[1] - xs[0];
      const hd = Math.max(1e-7, (hi - lo) * 1e-6);
      const df = (x) => {
        const a = f(x - hd), b = f(x + hd);
        return Number.isFinite(a) && Number.isFinite(b) ? (b - a) / (2 * hd) : NaN;
      };
      const d2f = (x) => {
        const a = f(x - h), b = f(x), c = f(x + h);
        return Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c) ? (a - 2 * b + c) / (h * h) : NaN;
      };
      const bisect = (fn, a0, b0) => {
        let a = a0, b = b0, fa = fn(a);
        for (let i = 0; i < 90; i++) {
          const m = (a + b) / 2, fm = fn(m);
          if (!Number.isFinite(fm)) break;
          if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
        }
        return (a + b) / 2;
      };
      const roots = [];
      for (let i = 0; i < N - 1; i++) {
        const a = ys[i], b = ys[i + 1];
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        if (a === 0) roots.push(xs[i]);
        else if (a * b < 0) roots.push(bisect(f, xs[i], xs[i + 1]));
      }
      const uniq = (arr, tol) => {
        const out = [];
        arr.sort((x, y) => x - y).forEach((x) => { if (!out.length || Math.abs(x - out[out.length - 1]) > tol) out.push(x); });
        return out;
      };
      const R = uniq(roots, (hi - lo) / N * 2);
      const crit = [], infl = [];
      for (let i = 1; i < N - 1; i++) {
        const a = df(xs[i - 1]), b = df(xs[i + 1]);
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        if (a === 0) crit.push(xs[i]);
        else if (a * b < 0) crit.push(bisect(df, xs[i - 1], xs[i + 1]));
        const c = d2f(xs[i - 1]), d2 = d2f(xs[i + 1]);
        if (Number.isFinite(c) && Number.isFinite(d2) && c * d2 < 0) infl.push(bisect(d2f, xs[i - 1], xs[i + 1]));
      }
      const C = uniq(crit, (hi - lo) / N * 2), I = uniq(infl, (hi - lo) / N * 2);
      const finite = ys.filter(Number.isFinite);
      const ymin = finite.length ? Math.min.apply(null, finite) : 0;
      const ymax = finite.length ? Math.max.apply(null, finite) : 0;
      const even = xs.every((x, i) => !Number.isFinite(ys[i]) || !Number.isFinite(f(-x)) || Math.abs(f(-x) - ys[i]) < 1e-7);
      const odd = xs.every((x, i) => !Number.isFinite(ys[i]) || !Number.isFinite(f(-x)) || Math.abs(f(-x) + ys[i]) < 1e-7);
      const mono = [];
      const bounds = [lo].concat(C.filter((x) => x > lo && x < hi).sort((a, b) => a - b), [hi]);
      for (let i = 0; i < bounds.length - 1; i++) {
        const mid = (bounds[i] + bounds[i + 1]) / 2;
        const dv = df(mid);
        if (Number.isFinite(dv) && Math.abs(dv) > 1e-9) mono.push({ a: bounds[i], b: bounds[i + 1], dir: dv > 0 ? 1 : -1 });
      }
      const classify = (x) => {
        const second = d2f(x);
        if (Number.isFinite(second) && second > 1e-6) return 'local minimum';
        if (Number.isFinite(second) && second < -1e-6) return 'local maximum';
        return 'flat or undecided';
      };
      const y0 = f(0);
      const jumps = [];
      for (let i = 1; i < N; i++) {
        if (Number.isFinite(ys[i]) && Number.isFinite(ys[i - 1]) && Math.abs(ys[i] - ys[i - 1]) > 1e4) jumps.push(xs[i]);
      }
      const out = [
        'f(x) = ' + String(v.expr).trim(),
        'Window [' + nf(lo, 4) + ', ' + nf(hi, 4) + '], ' + N + ' samples, step ' + nf(h, 6),
        '',
        'Sampled range: ' + nf(ymin, 6) + ' to ' + nf(ymax, 6),
        'Finite samples: ' + finite.length + ' of ' + N,
        'y-intercept f(0) = ' + (Number.isFinite(y0) ? nf(y0, 8) : 'not defined'),
        'Symmetry: ' + (even ? 'even, f(-x) = f(x)' : odd ? 'odd, f(-x) = -f(x)' : 'neither even nor odd on this window'),
        '',
        'Zeros in the window (' + R.length + ')',
        R.length ? R.map((x, i) => '  x' + (i + 1) + ' = ' + nf(x, 10) + '  (f = ' + nf(f(x), 3) + ')').join('\n') : '  none detected',
        '',
        'Critical points where the derivative is zero (' + C.length + ')',
        C.length ? C.map((x) => '  x = ' + nf(x, 8) + ', f = ' + nf(f(x), 8) + ', second derivative = ' + nf(d2f(x), 6) + ' -> ' + classify(x)).join('\n') : '  none detected',
        '',
        'Inflection candidates where the second derivative is zero (' + I.length + ')',
        I.length ? I.map((x) => '  x = ' + nf(x, 8) + ', f = ' + nf(f(x), 8)).join('\n') : '  none detected',
        '',
        'Monotonic stretches',
        mono.length ? mono.map((m) => '  ' + (m.dir > 0 ? 'increasing' : 'decreasing') + ' on (' + nf(m.a, 4) + ', ' + nf(m.b, 4) + ')').join('\n') : '  derivative does not settle on a sign',
        '',
        'End behaviour samples',
        [1e2, 1e4, 1e6, 1e8].map((x) => '  f(' + x + ') = ' + (Number.isFinite(f(x)) ? nf(f(x), 8) : 'not finite') + ', f(-' + x + ') = ' + (Number.isFinite(f(-x)) ? nf(f(-x), 8) : 'not finite')).join('\n'),
        '',
        'Large adjacent jumps in the window: ' + (jumps.length ? jumps.length + ' near x = ' + jumps.slice(0, 5).map((x) => nf(x, 4)).join(', ') : 'none'),
        'Values are numerical estimates on the sampled window, so narrow spikes can be missed.'
      ];
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-mental-math', group: G, cat: 'math', name: 'Mental Math Strategy Coach',
    desc: 'Break one arithmetic problem into several spoken-style shortcuts, then verify digit properties of the answer.',
    fields: [
      { k: 'a', l: 'First number', t: 'number', v: 47 },
      { k: 'b', l: 'Second number', t: 'number', v: 83 },
      { k: 'op', l: 'Operation', t: 'select', v: 'multiply', opts: [
        { v: 'multiply', l: 'Multiply' }, { v: 'add', l: 'Add' }, { v: 'square', l: 'Square the first number' },
        { v: 'percent', l: 'First number percent of second' }
      ] }
    ],
    run: guard((v) => {
      const a = num(v.a, 47), b = num(v.b, 83);
      const ai = Math.round(a), bi = Math.round(b);
      const out = ['Problem: ' + ai + ' and ' + bi + ', strategy: ' + v.op, ''];
      let ans = 0;
      if (v.op === 'multiply') {
        ans = ai * bi;
        const tens = Math.floor(bi / 10) * 10, ones = bi - tens;
        out.push('Method 1, split the second factor',
          '  ' + bi + ' = ' + tens + ' + ' + ones,
          '  ' + ai + ' * ' + tens + ' = ' + (ai * tens),
          '  ' + ai + ' * ' + ones + ' = ' + (ai * ones),
          '  add: ' + (ai * tens) + ' + ' + (ai * ones) + ' = ' + ans);
        const base = Math.round(ai / 10) * 10, off = ai - base;
        out.push('', 'Method 2, compensate around a round number',
          '  ' + ai + ' = ' + base + (off >= 0 ? ' + ' : ' - ') + Math.abs(off),
          '  ' + base + ' * ' + bi + ' = ' + (base * bi),
          '  ' + Math.abs(off) + ' * ' + bi + ' = ' + (Math.abs(off) * bi),
          '  ' + (off >= 0 ? 'add' : 'subtract') + ': ' + ans);
        if ((ai + bi) % 2 === 0) {
          const m = (ai + bi) / 2, d0 = (ai - bi) / 2;
          out.push('', 'Method 3, difference of squares',
            '  (' + m + ')^2 - (' + nf(d0, 4) + ')^2 = ' + (m * m) + ' - ' + nf(d0 * d0, 4) + ' = ' + ans);
        }
        out.push('', 'Method 4, partial products');
        const at = Math.floor(ai / 10) * 10, ao = ai - at;
        out.push('  (' + at + ' + ' + ao + ')(' + tens + ' + ' + ones + ')',
          '  ' + at + '*' + tens + ' + ' + at + '*' + ones + ' + ' + ao + '*' + tens + ' + ' + ao + '*' + ones,
          '  = ' + (at * tens) + ' + ' + (at * ones) + ' + ' + (ao * tens) + ' + ' + (ao * ones) + ' = ' + ans);
      } else if (v.op === 'add') {
        ans = ai + bi;
        const bt = Math.floor(bi / 10) * 10, bo = bi - bt;
        out.push('Left to right',
          '  ' + ai + ' + ' + bt + ' = ' + (ai + bt),
          '  + ' + bo + ' = ' + ans,
          '  Check by rounding: ' + (Math.round(ai / 10) * 10) + ' + ' + (Math.round(bi / 10) * 10) + ' = ' + (Math.round(ai / 10) * 10 + Math.round(bi / 10) * 10),
          '  Adjustment: ' + ans + ' - ' + (Math.round(ai / 10) * 10 + Math.round(bi / 10) * 10) + ' = ' + (ans - (Math.round(ai / 10) * 10 + Math.round(bi / 10) * 10)));
      } else if (v.op === 'square') {
        ans = ai * ai;
        const base = Math.round(ai / 10) * 10, off = ai - base;
        out.push('Square around ' + base,
          '  (' + base + (off >= 0 ? ' + ' : ' - ') + Math.abs(off) + ')^2',
          '  = ' + (base * base) + (off >= 0 ? ' + 2*' + base + '*' + Math.abs(off) : ' - 2*' + base + '*' + Math.abs(off)) + ' + ' + (off * off),
          '  = ' + ans);
        if (ai % 10 === 5) out.push('', 'Ends-in-5 shortcut: ' + Math.floor(ai / 10) + ' * ' + (Math.floor(ai / 10) + 1) + ' = ' + (Math.floor(ai / 10) * (Math.floor(ai / 10) + 1)) + ', append 25 -> ' + ans);
      } else {
        ans = ai * bi / 100;
        out.push('Percent chunks',
          '  ' + ai + '% of ' + bi + ' = ' + ai + '/100 * ' + bi,
          '  10% of ' + bi + ' = ' + nf(bi / 10, 6),
          '  1% of ' + bi + ' = ' + nf(bi / 100, 6),
          '  combine: ' + nf(ans, 6),
          '  Quick check: 50% is half of ' + bi + ' = ' + nf(bi / 2, 6));
      }
      const digits = String(Math.abs(Math.round(ans)));
      const dsum = digits.split('').reduce((s, d) => s + Number(d), 0);
      const div = (k) => { const q = Math.round(ans) / k; return Number.isInteger(q) ? 'yes' : 'no'; };
      out.push('', 'Answer: ' + nf(ans, 6),
        'Digit sum = ' + dsum + ', digital root = ' + (1 + ((Math.round(ans) - 1) % 9 + 9) % 9),
        'Divisible by 2: ' + div(2) + ', by 3: ' + div(3) + ', by 4: ' + div(4) + ', by 5: ' + div(5) + ', by 9: ' + div(9) + ', by 11: ' + div(11),
        'Distance to nearest hundred = ' + nf(Math.abs(ans - Math.round(ans / 100) * 100), 4),
        'Complement of ' + ai + ' to 100 = ' + (100 - ai),
        'Magnitude check: ' + (Math.abs(ans) > 1000 ? 'about ' + nf(Math.round(ans / 100) / 10, 2) + ' thousand' : 'under one thousand'));
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-times-table', group: G, cat: 'math', name: 'Multiplication Table Explorer',
    desc: 'Print a full times table with row and column totals, diagonal squares and product-pattern statistics.',
    fields: [
      { k: 'n', l: 'Rows (1-20)', t: 'number', v: 12 },
      { k: 'm', l: 'Columns (1-20)', t: 'number', v: 12 }
    ],
    run: guard((v) => {
      const n = clamp(Math.round(num(v.n, 12)), 1, 20);
      const m = clamp(Math.round(num(v.m, 12)), 1, 20);
      const cellW = String(n * m).length + 1;
      const header = '     ' + Array.from({ length: m }, (_, j) => String(j + 1).padStart(cellW)).join('');
      const rows = [];
      for (let i = 1; i <= n; i++) {
        let line = String(i).padStart(3) + ' |';
        for (let j = 1; j <= m; j++) line += String(i * j).padStart(cellW);
        line += '  | ' + String(i * m * (m + 1) / 2).padStart(6);
        rows.push(line);
      }
      const colTotals = Array.from({ length: m }, (_, j) => n * (j + 1) * (n + 1) / 2);
      const grand = n * (n + 1) * m * (m + 1) / 4;
      const squares = [];
      for (let i = 1; i <= Math.min(n, m); i++) squares.push(i + '^2=' + i * i);
      const freq = new Map();
      let even = 0;
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
        const p = i * j;
        freq.set(p, (freq.get(p) || 0) + 1);
        if (p % 2 === 0) even++;
      }
      let bestP = 0, bestC = 0;
      freq.forEach((c, p) => { if (c > bestC || (c === bestC && p > bestP)) { bestC = c; bestP = p; } });
      const perfect = [];
      freq.forEach((c, p) => { if (Number.isInteger(Math.sqrt(p))) perfect.push(p); });
      return [
        'Multiplication table ' + n + ' by ' + m,
        'row |' + Array.from({ length: m }, (_, j) => String(j + 1).padStart(cellW)).join('') + '  | row total',
        header.replace(/^     /, '    '),
        '-'.repeat(header.length + 10),
        rows.join('\n'),
        '-'.repeat(header.length + 10),
        'col |' + colTotals.map((t) => String(t).padStart(cellW)).join('') + '  | ' + grand,
        '',
        'Grand total of all cells = ' + grand,
        'Formula check n(n+1)m(m+1)/4 = ' + n + '*' + (n + 1) + '*' + m + '*' + (m + 1) + '/4 = ' + grand,
        'Even products = ' + even + ', odd products = ' + (n * m - even),
        'Most frequent product: ' + bestP + ' appears ' + bestC + ' times',
        'Perfect-square products present: ' + perfect.sort((x, y) => x - y).join(', '),
        'Diagonal squares: ' + squares.join(', '),
        '',
        'Row totals follow r * m(m+1)/2 = r * ' + (m * (m + 1) / 2),
        'Column totals follow c * n(n+1)/2 = c * ' + (n * (n + 1) / 2),
        'Commutativity: every product i*j also appears at j*i inside the rectangle whenever both indices are in range.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-radical', group: G, cat: 'math', name: 'Radical Simplifier and Root Estimator',
    desc: 'Pull perfect powers out of a radical, reduce the outside coefficient, and estimate the decimal by Newton steps.',
    fields: [
      { k: 'n', l: 'Radicand', t: 'number', v: 72 },
      { k: 'idx', l: 'Root index (2 = square root)', t: 'number', v: 2 },
      { k: 'coef', l: 'Coefficient outside', t: 'number', v: 1 },
      { k: 'den', l: 'Denominator', t: 'number', v: 1 }
    ],
    run: guard((v) => {
      const n = Math.round(num(v.n, 72));
      const idx = clamp(Math.round(num(v.idx, 2)), 2, 12);
      const coef0 = num(v.coef, 1);
      const den = num(v.den, 1);
      if (!den) return 'The denominator must not be zero.';
      if (n < 0 && idx % 2 === 0) return 'An even root of a negative radicand is not a real number.';
      const sign = n < 0 ? -1 : 1;
      const absn = Math.abs(n);
      if (absn === 0) return 'The radicand is zero, so the whole expression is zero.';
      const f = factorize(absn);
      const fm = new Map();
      f.forEach((p) => fm.set(p, (fm.get(p) || 0) + 1));
      let outside = coef0 * sign;
      let inside = 1;
      const moves = [];
      fm.forEach((e, p) => {
        const q = Math.floor(e / idx), r0 = e % idx;
        if (q > 0) {
          outside *= Math.pow(p, q);
          moves.push('  ' + p + '^' + e + ': take ' + p + '^' + q + ' outside, ' + p + '^' + r0 + ' stays inside');
        } else moves.push('  ' + p + '^' + e + ': stays inside');
        inside *= Math.pow(p, r0);
      });
      const g0 = gcd(Math.abs(outside), Math.abs(den));
      let coefOut = outside / g0, denOut = den / g0;
      if (denOut < 0) { coefOut = -coefOut; denOut = -denOut; }
      const rootVal = sign < 0 ? -Math.pow(absn, 1 / idx) : Math.pow(absn, 1 / idx);
      const value = coef0 * rootVal / den;
      const simpVal = coefOut * Math.pow(inside, 1 / idx) / denOut;
      const parts = [];
      if (Math.abs(coefOut) !== 1 || inside === 1) parts.push(nf(coefOut, 6));
      if (inside !== 1) parts.push((idx === 2 ? '' : String(idx)) + 'root(' + inside + ')');
      let pretty = parts.join(' * ');
      if (denOut !== 1) pretty = '(' + pretty + ') / ' + denOut;
      if (inside === 1) pretty = nf(simpVal, 6);
      let newton = Math.max(1, Math.round(absn / 2));
      const nsteps = [];
      for (let i = 0; i < 10; i++) {
        const prev = newton;
        newton = ((idx - 1) * newton + absn / Math.pow(newton, idx - 1)) / idx;
        nsteps.push('  step ' + (i + 1) + ': ' + nf(newton, 12));
        if (Math.abs(newton - prev) < 1e-13) break;
      }
      const nearest = Math.round(value);
      const perfect = inside === 1;
      return [
        'Original expression: ' + nf(coef0, 6) + ' * ' + idx + '-root(' + n + ') / ' + nf(den, 6),
        'Prime factorisation of |n|: ' + factorText(f),
        '',
        'Extraction steps',
        moves.join('\n'),
        '',
        'Simplified radical: ' + pretty,
        'Exact coefficient fraction: ' + coefOut + '/' + denOut,
        'Perfect power removed: ' + (perfect ? 'yes, the radical is now rational' : 'no, an irreducible radical remains'),
        '',
        'Decimal value = ' + nf(value, 12),
        'Check from simplified form = ' + nf(simpVal, 12),
        'Nearest integer = ' + nearest + ', difference = ' + nf(value - nearest, 8),
        'Power check: value^' + idx + ' = ' + nf(Math.pow(value, idx), 8),
        '',
        'Newton iteration for the ' + idx + (idx === 2 ? 'nd' : idx === 3 ? 'rd' : 'th') + ' root of ' + absn,
        nsteps.join('\n'),
        '',
        'Reciprocal radical: 1 / (' + idx + '-root(' + absn + ')) = ' + idx + '-root(' + absn + '^' + (idx - 1) + ') / ' + absn + ' = ' + nf(Math.pow(absn, (idx - 1) / idx) / absn, 8),
        'If the radical sits in a denominator, multiply top and bottom by root(n^' + (idx - 1) + ') to rationalise it.'
      ].join('\n');
    }) });

  const UNIT_M = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 };

  add({ id: 'b18-qt-math-scale', group: G, cat: 'math', name: 'Map and Model Scale Converter',
    desc: 'Convert between map and real distance at any 1:n scale, with area, volume and travel-time comparisons.',
    fields: [
      { k: 'ratio', l: 'Scale 1 : n', t: 'number', v: 50000 },
      { k: 'dist', l: 'Map distance', t: 'number', v: 7.5 },
      { k: 'mu', l: 'Map unit', t: 'select', v: 'cm', opts: ['mm', 'cm', 'm', 'in'] },
      { k: 'ru', l: 'Real unit', t: 'select', v: 'km', opts: ['m', 'km', 'ft', 'mi'] },
      { k: 'mode', l: 'Direction', t: 'select', v: 'map2real', opts: [
        { v: 'map2real', l: 'Map to real' }, { v: 'real2map', l: 'Real to map' }
      ] },
      { k: 'real', l: 'Real distance for real-to-map mode', t: 'number', v: 3.75 }
    ],
    run: guard((v) => {
      const ratio = num(v.ratio, 50000);
      if (!(ratio > 0)) return 'The scale ratio must be greater than zero.';
      const mu = UNIT_M[v.mu] || 0.01, ru = UNIT_M[v.ru] || 1000;
      const d = num(v.dist, 7.5);
      const realM = v.mode === 'real2map' ? num(v.real, 3.75) * ru : d * mu * ratio;
      const mapM = v.mode === 'real2map' ? num(v.real, 3.75) * ru / ratio : d * mu;
      const mapOut = mapM / mu;
      const realOut = realM / ru;
      const oneMap = mu * ratio / ru;
      const oneReal = ru / ratio / mu;
      const perM = ratio;
      return [
        'Scale 1 : ' + nf(ratio, 6) + ' means one unit on the map represents ' + nf(ratio, 6) + ' of the same unit in reality.',
        '1 ' + v.mu + ' on the map = ' + nf(oneMap, 8) + ' ' + v.ru,
        '1 ' + v.ru + ' in reality = ' + nf(oneReal, 8) + ' ' + v.mu + ' on the map',
        '',
        'Input distance: ' + nf(v.mode === 'real2map' ? num(v.real, 3.75) : d, 8) + ' ' + (v.mode === 'real2map' ? v.ru : v.mu),
        'Map distance = ' + nf(mapOut, 8) + ' ' + v.mu,
        'Real distance = ' + nf(realOut, 8) + ' ' + v.ru,
        'Real distance = ' + nf(realM, 8) + ' m',
        'Real distance = ' + nf(realM / 1000, 8) + ' km',
        'Real distance = ' + nf(realM / 1609.344, 8) + ' miles',
        '',
        'Area scale factor = ' + nf(ratio * ratio, 8),
        '1 ' + v.mu + '^2 on the map = ' + nf(ratio * ratio * mu * mu / (ru * ru), 8) + ' ' + v.ru + '^2',
        'Volume scale factor = ' + nf(Math.pow(ratio, 3), 10),
        '1 ' + v.mu + '^3 on the map = ' + nf(Math.pow(ratio, 3) * Math.pow(mu, 3) / Math.pow(ru, 3), 8) + ' ' + v.ru + '^3',
        '',
        'Common map lengths at this scale',
        [1, 2, 5, 10, 20].map((x) => '  ' + x + ' ' + v.mu + ' -> ' + nf(x * mu * ratio / ru, 6) + ' ' + v.ru).join('\n'),
        '',
        'Walking at 5 km/h: ' + nf(realM / 1000 / 5, 4) + ' hours',
        'Driving at 60 km/h: ' + nf(realM / 1000 / 60, 4) + ' hours',
        'Scale written as a multiplier: ' + nf(1 / ratio, 10) + ' (map measurement times ' + nf(ratio, 6) + ')',
        'Model-maker shortcut: divide a real length by ' + nf(ratio, 6) + ' in the same unit.'
      ].join('\n');
    }) });

  const texAtom = (s) => s;
  const texOf = (n, parent = 0) => {
    const wrap = (s, prec) => (prec < parent ? '\\left(' + s + '\\right)' : s);
    if (n.t === 'num') {
      if (Math.abs(n.v - PI) < 1e-12) return texAtom('\\pi');
      if (Math.abs(n.v - E) < 1e-12) return texAtom('e');
      return nf(n.v, 8);
    }
    if (n.t === 'var') return n.n.length > 1 ? '\\mathrm{' + n.n + '}' : n.n;
    if (n.t === 'un') {
      if (n.op === '-') return wrap('-' + texOf(n.a, 3), 3);
      return wrap('\\lnot ' + texOf(n.a, 4), 4);
    }
    if (n.t === 'bin') {
      if (n.op === '/') return '\\frac{' + texOf(n.a, 0) + '}{' + texOf(n.b, 0) + '}';
      if (n.op === '^') {
        const base = n.a.t === 'bin' || n.a.t === 'un' || n.a.t === 'call' ? '\\left(' + texOf(n.a, 0) + '\\right)' : texOf(n.a, 5);
        return wrap(base + '^{' + texOf(n.b, 0) + '}', 5);
      }
      const prec = n.op === '+' || n.op === '-' ? 1 : 2;
      const sym = n.op === '*' ? ' \\cdot ' : n.op === '%' ? ' \\bmod ' : ' ' + n.op + ' ';
      return wrap(texOf(n.a, prec) + sym + texOf(n.b, prec), prec);
    }
    if (n.t === 'call') {
      const args = n.args.map((a) => texOf(a, 0));
      if (n.f === 'sqrt') return '\\sqrt{' + args[0] + '}';
      if (n.f === 'cbrt') return '\\sqrt[3]{' + args[0] + '}';
      if (n.f === 'abs') return '\\left|' + args[0] + '\\right|';
      if (n.f === 'exp') return 'e^{' + args[0] + '}';
      if (n.f === 'pow') return '\\left(' + args[0] + '\\right)^{' + args[1] + '}';
      if (n.f === 'log') return '\\log_{10}\\left(' + args[0] + '\\right)';
      const simple = ['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sinh', 'cosh', 'tanh', 'ln', 'min', 'max', 'sec', 'csc', 'cot'];
      if (simple.includes(n.f)) return '\\' + n.f + '\\left(' + args.join(', ') + '\\right)';
      return '\\operatorname{' + n.f + '}\\left(' + args.join(', ') + '\\right)';
    }
    return '';
  };

  add({ id: 'b18-qt-math-latex', group: G, cat: 'math', name: 'Expression to LaTeX Converter',
    desc: 'Parse an expression into a tree and emit clean LaTeX fractions, powers, roots and function names.',
    fields: [
      { k: 'expr', l: 'Expression', t: 'text', v: '(x^2 + 3*x)/(sqrt(y) - 1)' },
      { k: 'mode', l: 'Output wrapper', t: 'select', v: 'display', opts: [
        { v: 'display', l: 'Display math \\[...\\]' }, { v: 'inline', l: 'Inline math $...$' }, { v: 'none', l: 'Bare LaTeX' }
      ] }
    ],
    run: guard((v) => {
      const ast = parseExpr(v.expr);
      const st = exprStats(ast);
      const body = texOf(ast, 0);
      const wrapped = v.mode === 'inline' ? '$' + body + '$' : v.mode === 'display' ? '\\[' + body + '\\]' : body;
      return [
        'Input: ' + String(v.expr).trim(),
        'Parse tree nodes: ' + st.nodes,
        'Functions: ' + (st.fns.length ? st.fns.join(', ') : 'none'),
        'Variables: ' + (st.vars.length ? st.vars.join(', ') : 'none'),
        '',
        'LaTeX output:',
        wrapped,
        '',
        'Bare expression:',
        body,
        'Character count: ' + wrapped.length,
        '',
        'Rules applied: division becomes \\frac, powers use braces, square roots use \\sqrt, multi-letter symbols use \\mathrm, and function names use backslash macros.',
        'Paste the display version into a LaTeX document or a Markdown renderer that supports math.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-graph-theory', group: G, cat: 'math', name: 'Graph Theory Workbench',
    desc: 'Adjacency, degrees, components, BFS and DFS, Dijkstra paths, bipartiteness, cycles and minimum spanning tree.',
    fields: [
      { k: 'edges', l: 'Edges as A-B or A-B:weight', t: 'textarea', rows: 3, v: 'A-B:4, B-C:2, C-D:5, A-D:10, D-E:1, B-E:8' },
      { k: 'src', l: 'Source node', t: 'text', v: 'A' },
      { k: 'dst', l: 'Target node', t: 'text', v: 'E' },
      { k: 'dir', l: 'Directed?', t: 'select', v: 'no', opts: ['no', 'yes'] }
    ],
    run: guard((v) => {
      const directed = v.dir === 'yes';
      const raw = String(v.edges || '').split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
      if (!raw.length) return 'Enter at least one edge.';
      const adj = new Map(), nodes = new Set(), edges = [];
      raw.forEach((tok) => {
        const m = tok.match(/^(.+?)\s*-\s*(.+?)(?:\s*:\s*(-?\d+(?:\.\d+)?))?$/);
        if (!m) throw new Error('Cannot read edge "' + tok + '". Use A-B or A-B:weight.');
        const a = m[1].trim(), b = m[2].trim(), w = m[3] !== undefined ? Number(m[3]) : 1;
        if (!Number.isFinite(w)) throw new Error('Bad weight in "' + tok + '".');
        nodes.add(a); nodes.add(b);
        if (!adj.has(a)) adj.set(a, []);
        if (!adj.has(b)) adj.set(b, []);
        adj.get(a).push({ to: b, w });
        if (!directed) adj.get(b).push({ to: a, w });
        edges.push({ a, b, w });
      });
      const V = Array.from(nodes).sort();
      adj.forEach((arr) => arr.sort((x, y) => x.to.localeCompare(y.to)));
      const src = String(v.src || '').trim() || V[0];
      const dst = String(v.dst || '').trim() || V[V.length - 1];
      if (!nodes.has(src) || !nodes.has(dst)) return 'Source and target must be nodes in the graph. Nodes: ' + V.join(', ');
      const dijkstra = (s0) => {
        const dist = new Map(), prev = new Map();
        V.forEach((x) => dist.set(x, Infinity));
        dist.set(s0, 0);
        const done = new Set();
        for (let it = 0; it < V.length; it++) {
          let u = null, best = Infinity;
          V.forEach((x) => { if (!done.has(x) && dist.get(x) < best) { best = dist.get(x); u = x; } });
          if (u === null) break;
          done.add(u);
          (adj.get(u) || []).forEach((e) => {
            const nd = dist.get(u) + e.w;
            if (nd < dist.get(e.to)) { dist.set(e.to, nd); prev.set(e.to, u); }
          });
        }
        const pathTo = (t) => {
          if (!dist.has(t) || !Number.isFinite(dist.get(t))) return null;
          const p = [t];
          let cur = t;
          while (cur !== s0 && prev.has(cur)) { cur = prev.get(cur); p.unshift(cur); }
          return p[0] === s0 ? p : null;
        };
        return { dist, pathTo };
      };
      const bfs = () => {
        const seen = new Set([src]), q = [src], order = [];
        while (q.length) {
          const u = q.shift();
          order.push(u);
          (adj.get(u) || []).forEach((e) => { if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); } });
        }
        return order;
      };
      const dfsOrder = [];
      const seenD = new Set();
      const dfs = (u) => {
        seenD.add(u); dfsOrder.push(u);
        (adj.get(u) || []).forEach((e) => { if (!seenD.has(e.to)) dfs(e.to); });
      };
      dfs(src);
      const comps = [];
      const seenC = new Set();
      const und = new Map();
      V.forEach((x) => und.set(x, []));
      edges.forEach((e) => { und.get(e.a).push(e.b); und.get(e.b).push(e.a); });
      V.forEach((s0) => {
        if (seenC.has(s0)) return;
        const q = [s0], comp = [];
        seenC.add(s0);
        while (q.length) {
          const u = q.shift();
          comp.push(u);
          und.get(u).forEach((z) => { if (!seenC.has(z)) { seenC.add(z); q.push(z); } });
        }
        comps.push(comp.sort());
      });
      const color = new Map();
      let bip = true;
      comps.forEach((comp) => {
        const s0 = comp[0];
        if (color.has(s0)) return;
        color.set(s0, 0);
        const q = [s0];
        while (q.length) {
          const u = q.shift();
          und.get(u).forEach((z) => {
            if (!color.has(z)) { color.set(z, 1 - color.get(u)); q.push(z); }
            else if (color.get(z) === color.get(u)) bip = false;
          });
        }
      });
      const parent = new Map();
      V.forEach((x) => parent.set(x, x));
      const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
      let cycles = 0;
      edges.forEach((e) => {
        const ra = find(e.a), rb = find(e.b);
        if (ra === rb) cycles++; else parent.set(ra, rb);
      });
      let mst = 0, mstEdges = [];
      const p2 = new Map();
      V.forEach((x) => p2.set(x, x));
      const find2 = (x) => { while (p2.get(x) !== x) { p2.set(x, p2.get(p2.get(x))); x = p2.get(x); } return x; };
      edges.slice().sort((x, y) => x.w - y.w).forEach((e) => {
        const ra = find2(e.a), rb = find2(e.b);
        if (ra !== rb) { p2.set(ra, rb); mst += e.w; mstEdges.push(e.a + '-' + e.b); }
      });
      const sp = dijkstra(src);
      const path = sp.pathTo(dst);
      const allDist = V.map((x) => sp.dist.get(x)).filter(Number.isFinite);
      let diam = 0;
      if (!directed) V.forEach((x) => { const dd = dijkstra(x).dist; V.forEach((y) => { const dv = dd.get(y); if (Number.isFinite(dv) && dv > diam) diam = dv; }); });
      const degSeq = V.map((x) => (adj.get(x) || []).length).sort((a, b) => b - a);
      const density = V.length > 1 ? (directed ? edges.length / (V.length * (V.length - 1)) : 2 * edges.length / (V.length * (V.length - 1))) : 0;
      return [
        'Graph: ' + V.length + ' nodes, ' + edges.length + ' edges, ' + (directed ? 'directed' : 'undirected'),
        'Nodes: ' + V.join(', '),
        '',
        'Adjacency list',
        V.map((x) => '  ' + x + ': ' + (adj.get(x) || []).map((e) => e.to + '(' + nf(e.w, 4) + ')').join(', ')).join('\n'),
        '',
        'Degree sequence (out-degree if directed): ' + degSeq.join(', '),
        'Average degree = ' + nf(MEAN(degSeq), 6),
        'Density = ' + nf(density, 6),
        'Connected components (weak for directed): ' + comps.length + ' -> ' + comps.map((c) => '{' + c.join(',') + '}').join(' '),
        'Bipartite (weak graph): ' + (bip ? 'yes' : 'no'),
        'Independent cycles (extra edges over a forest) = ' + cycles,
        '',
        'Breadth-first order from ' + src + ': ' + bfs().join(' -> '),
        'Depth-first order from ' + src + ': ' + dfsOrder.join(' -> '),
        '',
        'Dijkstra distances from ' + src,
        V.map((x) => '  ' + x + ': ' + (Number.isFinite(sp.dist.get(x)) ? nf(sp.dist.get(x), 6) : 'unreachable')).join('\n'),
        'Shortest path ' + src + ' -> ' + dst + ': ' + (path ? path.join(' -> ') + '   total weight ' + nf(sp.dist.get(dst), 6) : 'no path'),
        'Reachable nodes = ' + allDist.length + ' of ' + V.length,
        directed ? '' : 'Graph diameter by Dijkstra = ' + nf(diam, 6),
        '',
        'Minimum spanning tree weight = ' + nf(mst, 6) + ' (Kruskal, weak graph)',
        'MST edges: ' + mstEdges.join(', '),
        'Cycle rank m - n + components = ' + (edges.length - V.length + comps.length)
      ].filter(Boolean).join('\n');
    }) });

  add({ id: 'b18-qt-math-linear-programming', group: G, cat: 'math', name: 'Two-Variable Linear Program Solver',
    desc: 'Corner-point method for max or min of p x + q y under linear constraints, with slack and binding checks.',
    fields: [
      { k: 'obj', l: 'Objective coefficients p, q', t: 'text', v: '3, 2' },
      { k: 'sense', l: 'Optimise', t: 'select', v: 'max', opts: ['max', 'min'] },
      { k: 'cons', l: 'Constraints: a, b, c or a, b, op, c', t: 'textarea', rows: 3, v: '1, 1, 4\n1, 3, 6' },
      { k: 'nonneg', l: 'Require x >= 0 and y >= 0', t: 'select', v: 'yes', opts: ['yes', 'no'] }
    ],
    run: guard((v) => {
      const obj = parseNums(v.obj);
      if (obj.length < 2) return 'Enter two objective coefficients p and q.';
      const p = obj[0], q = obj[1];
      const cons = [];
      parseLines(v.cons).forEach((line, i) => {
        const t = line.split(/[\s,]+/).filter(Boolean);
        let a, b, op, c;
        if (t.length === 3) { a = Number(t[0]); b = Number(t[1]); op = '<='; c = Number(t[2]); }
        else if (t.length === 4) { a = Number(t[0]); b = Number(t[1]); op = t[2]; c = Number(t[3]); }
        else throw new Error('Constraint ' + (i + 1) + ' must have 3 or 4 entries.');
        if (![a, b, c].every(Number.isFinite) || !['<=', '>=', '='].includes(op)) throw new Error('Bad constraint on line ' + (i + 1) + '.');
        cons.push({ a, b, op, c, id: i + 1 });
      });
      if (v.nonneg === 'yes') {
        cons.push({ a: 1, b: 0, op: '>=', c: 0, id: 'x>=0' });
        cons.push({ a: 0, b: 1, op: '>=', c: 0, id: 'y>=0' });
      }
      const tol = 1e-9;
      const ok = (x, y) => cons.every((c0) => {
        const lhs = c0.a * x + c0.b * y;
        if (c0.op === '<=') return lhs <= c0.c + 1e-7;
        if (c0.op === '>=') return lhs >= c0.c - 1e-7;
        return Math.abs(lhs - c0.c) <= 1e-7;
      });
      const lines = cons.map((c0, i) => ({ a: c0.a, b: c0.b, c: c0.c, id: c0.id, idx: i }));
      const verts = [];
      for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
        const D = lines[i].a * lines[j].b - lines[j].a * lines[i].b;
        if (Math.abs(D) < 1e-10) continue;
        const x = (lines[i].c * lines[j].b - lines[j].c * lines[i].b) / D;
        const y = (lines[i].a * lines[j].c - lines[j].a * lines[i].c) / D;
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        if (!ok(x, y)) continue;
        if (!verts.some((w) => Math.hypot(w.x - x, w.y - y) < 1e-6)) verts.push({ x, y });
      }
      verts.sort((u, w) => u.x - w.x || u.y - w.y);
      if (!verts.length) return 'No corner points were found; the feasible region is empty or unbounded with no vertices.';
      const vals = verts.map((w) => ({ x: w.x, y: w.y, z: p * w.x + q * w.y }));
      const best = vals.reduce((acc, cur) => (v.sense === 'max' ? (cur.z > acc.z ? cur : acc) : (cur.z < acc.z ? cur : acc)), vals[0]);
      const cx = MEAN(verts.map((w) => w.x)), cy = MEAN(verts.map((w) => w.y));
      const hull = verts.slice().sort((u, w) => Math.atan2(u.y - cy, u.x - cx) - Math.atan2(w.y - cy, w.x - cx));
      let area = 0;
      for (let i = 0; i < hull.length; i++) {
        const u = hull[i], w = hull[(i + 1) % hull.length];
        area += u.x * w.y - w.x * u.y;
      }
      area = Math.abs(area) / 2;
      const unboundedDirs = [];
      for (let ang = 0; ang < 360; ang += 5) {
        const dx = Math.cos(rad(ang)), dy = Math.sin(rad(ang));
        let feasible = true;
        cons.forEach((c0) => {
          const rate = c0.a * dx + c0.b * dy;
          if (c0.op === '<=' && rate > 1e-9) feasible = false;
          if (c0.op === '>=' && rate < -1e-9) feasible = false;
          if (c0.op === '=' && (Math.abs(rate) > 1e-9)) feasible = false;
        });
        if (feasible) unboundedDirs.push({ dx, dy, rate: p * dx + q * dy });
      }
      const improvingRay = unboundedDirs.find((r0) => (v.sense === 'max' ? r0.rate > 1e-9 : r0.rate < -1e-9));
      const binding = (w, c0) => Math.abs(c0.a * w.x + c0.b * w.y - c0.c) < 1e-6;
      const out = [
        'Linear program',
        '  optimise ' + v.sense + ' Z = ' + nf(p, 6) + ' x + ' + nf(q, 6) + ' y',
        '  constraints:',
        cons.map((c0) => '    ' + nf(c0.a, 4) + 'x + ' + nf(c0.b, 4) + 'y ' + c0.op + ' ' + nf(c0.c, 6) + '   [' + c0.id + ']').join('\n'),
        '',
        'Feasible corner points (' + verts.length + ')',
        '  x          y          Z = ' + nf(p, 4) + 'x + ' + nf(q, 4) + 'y   binding constraints',
        vals.map((w) => '  ' + nf(w.x, 8).padStart(9) + '  ' + nf(w.y, 8).padStart(9) + '  ' + nf(w.z, 8).padStart(12) + '   ' + cons.filter((c0) => binding(w, c0)).map((c0) => c0.id).join(', ')).join('\n'),
        '',
        (improvingRay ? 'Status: unbounded in the ' + v.sense + ' direction (a feasible ray improves Z).' : 'Status: bounded optimum found by corner checking.'),
        'Best corner: x = ' + nf(best.x, 8) + ', y = ' + nf(best.y, 8) + ', Z = ' + nf(best.z, 8),
        'Binding constraints at the optimum: ' + cons.filter((c0) => binding(best, c0)).map((c0) => c0.id).join(', '),
        '',
        'Signed slack at the optimum, c - (ax + by); negative means a >= bound is exceeded',
        cons.map((c0) => '  ' + String(c0.id).padEnd(8) + ' ' + nf(c0.c - (c0.a * best.x + c0.b * best.y), 8)).join('\n'),
        '',
        'Feasible polygon area = ' + nf(area, 8) + ' (0 when the region is a segment or a point)',
        'Corner points in boundary order: ' + hull.map((w) => '(' + nf(w.x, 4) + ', ' + nf(w.y, 4) + ')').join(' -> '),
        'Objective at each corner spans ' + nf(Math.min.apply(null, vals.map((w) => w.z)), 6) + ' to ' + nf(Math.max.apply(null, vals.map((w) => w.z)), 6),
        '',
        'This is a two-variable corner check; if a constraint pair is parallel or the region is empty, the report says so.'
      ];
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-normal-table', group: G, cat: 'math', name: 'Standard Normal Table Reader',
    desc: 'Left, right, between and inverse normal areas, plus a local z table and common confidence critical values.',
    fields: [
      { k: 'z', l: 'z value (or area for inverse mode)', t: 'number', v: 1.5 },
      { k: 'mode', l: 'Mode', t: 'select', v: 'left', opts: [
        { v: 'left', l: 'Area to the left' }, { v: 'right', l: 'Area to the right' }, { v: 'between', l: 'Area between z and z2' },
        { v: 'inverse', l: 'Area to z (inverse)' }
      ] },
      { k: 'z2', l: 'Second z for between mode', t: 'number', v: 0.5 }
    ],
    run: guard((v) => {
      const z0 = num(v.z, 1.5);
      const z2 = num(v.z2, 0.5);
      if (v.mode === 'inverse') {
        const p = clamp(z0, 1e-9, 1 - 1e-9);
        const zz = normInv(p);
        return [
          'Inverse normal: area to the left = ' + nf(p, 8),
          'z = ' + nf(zz, 10),
          'Density at z = ' + nf(normPdf(zz), 10),
          'Area to the right = ' + nf(1 - p, 8),
          'Check Phi(z) = ' + nf(normCdf(zz), 10),
          '',
          'Common two-sided central areas:',
          '  90% -> z = +/- ' + nf(normInv(0.95), 6),
          '  95% -> z = +/- ' + nf(normInv(0.975), 6),
          '  99% -> z = +/- ' + nf(normInv(0.995), 6)
        ].join('\n');
      }
      const cdf = normCdf(z0);
      const pdf = normPdf(z0);
      const left = cdf, right = 1 - cdf;
      const between = Math.abs(normCdf(z2) - normCdf(z0));
      const out = [
        'Standard normal, z = ' + nf(z0, 6),
        'Density phi(z) = ' + nf(pdf, 10),
        'Cumulative Phi(z) = area to the left = ' + nf(left, 10),
        'Area to the right = ' + nf(right, 10),
        'Two-tailed area beyond |z| = ' + nf(2 * (1 - normCdf(Math.abs(z0))), 10),
        'Percentile = ' + nf(left * 100, 6) + 'th',
        'z^2 = ' + nf(z0 * z0, 6) + ', exp(-z^2/2) = ' + nf(Math.exp(-z0 * z0 / 2), 10),
        '',
        'Between z = ' + nf(z0, 4) + ' and z2 = ' + nf(z2, 4) + ': ' + nf(between, 10),
        'Outside that interval: ' + nf(1 - between, 10),
        'Midpoint area: ' + nf((normCdf(z0) + normCdf(z2)) / 2, 10),
        '',
        'Local z table',
        '   z      Phi(z)     tail'
      ];
      const start = Math.floor(z0 * 10) / 10 - 0.2;
      for (let i = 0; i < 7; i++) {
        const zz = Math.round((start + i * 0.1) * 10) / 10;
        out.push('  ' + nf(zz, 2).padStart(5) + '  ' + nf(normCdf(zz), 8).padStart(9) + '  ' + nf(1 - normCdf(zz), 8).padStart(9));
      }
      out.push('',
        'Common critical values',
        '  one-sided 90%: 1.2816, 95%: 1.6449, 99%: 2.3263',
        '  two-sided 90%: 1.6449, 95%: 1.9600, 99%: 2.5758',
        '',
        'Selected mode result: ' + (v.mode === 'right' ? nf(right, 10) : v.mode === 'between' ? nf(between, 10) : nf(left, 10)));
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-fourier', group: G, cat: 'math', name: 'Discrete Fourier Transform Inspector',
    desc: 'Full complex DFT of a real signal: amplitude and phase spectrum, Parseval check, reconstruction error and peaks.',
    fields: [
      { k: 'samples', l: 'Signal samples x[n]', t: 'textarea', rows: 2, v: '1, 2, 1, 0, -1, -2, -1, 0' },
      { k: 'fs', l: 'Sample rate (Hz)', t: 'number', v: 8 },
      { k: 'top', l: 'Reconstruction harmonics', t: 'number', v: 4 }
    ],
    run: guard((v) => {
      const x = parseNums(v.samples);
      if (x.length < 4) return 'Enter at least four signal samples.';
      const N = x.length, fs = Math.abs(num(v.fs, 8)) || 8;
      const K = clamp(Math.round(num(v.top, 4)), 1, Math.floor(N / 2));
      const X = [];
      for (let k = 0; k < N; k++) {
        let re = 0, im = 0;
        for (let n = 0; n < N; n++) { const th = -2 * PI * k * n / N; re += x[n] * Math.cos(th); im += x[n] * Math.sin(th); }
        X.push({ re, im, mag: Math.hypot(re, im), phase: Math.atan2(im, re) });
      }
      const amps = X.map((c, k) => (k === 0 ? c.mag / N : 2 * c.mag / N));
      const powers = X.map((c) => c.mag * c.mag / (N * N));
      const energyTime = SUM(x.map((s) => s * s));
      const energyFreq = SUM(X.map((c) => c.mag * c.mag)) / N;
      const half = Math.floor(N / 2);
      const rows = [];
      for (let k = 0; k <= half; k++) {
        const freq = k * fs / N;
        rows.push('  ' + String(k).padStart(2) + '  ' + nf(freq, 4).padStart(9) + '  ' + nf(X[k].mag, 8).padStart(11) + '  ' + nf(amps[k], 8).padStart(10) + '  ' + nf(deg(X[k].phase), 4).padStart(9) + '  ' + nf(powers[k], 8).padStart(10));
      }
      const peaks = X.map((c, k) => ({ k, freq: k * fs / N, amp: amps[k] }))
        .filter((c) => c.k > 0 && c.k <= half).sort((a, b) => b.amp - a.amp);
      const top = peaks.filter((p) => p.amp > 1e-9).slice(0, Math.min(5, peaks.length));
      const chosen = new Set([0]);
      peaks.slice(0, K).forEach((p) => { chosen.add(p.k); });
      const recon = [];
      for (let n = 0; n < N; n++) {
        let s = X[0].re / N;
        chosen.forEach((k) => {
          if (k === 0 || k === N / 2) return;
          const th = 2 * PI * k * n / N;
          s += 2 * (X[k].re * Math.cos(th) - X[k].im * Math.sin(th)) / N;
        });
        if (N % 2 === 0 && chosen.has(N / 2)) s += X[N / 2].re * Math.cos(PI * n) / N;
        recon.push(s);
      }
      const errs = recon.map((s, i) => s - x[i]);
      const rms = Math.sqrt(MEAN(errs.map((e) => e * e)));
      const maxErr = Math.max.apply(null, errs.map(Math.abs));
      const dom = top.length ? top[0] : { freq: 0, amp: 0 };
      let cenNum = 0, cenDen = 0;
      for (let k = 0; k <= half; k++) {
        const w = (k === 0 || k === half) ? powers[k] : 2 * powers[k];
        cenNum += w * (k * fs / N);
        cenDen += w;
      }
      const centroid = cenDen > 0 ? cenNum / cenDen : 0;
      const halfPowers = powers.slice(0, half + 1);
      const flat = Math.exp(MEAN(halfPowers.map((p) => Math.log(p + 1e-30)))) / (MEAN(halfPowers) + 1e-30);
      return [
        'Samples N = ' + N + ', sample rate ' + nf(fs, 4) + ' Hz, frequency resolution ' + nf(fs / N, 6) + ' Hz',
        'Signal: ' + x.map((s) => nf(s, 4)).join(', '),
        'Mean = ' + nf(MEAN(x), 6) + ', RMS = ' + nf(Math.sqrt(MEAN(x.map((s) => s * s))), 6) + ', peak = ' + nf(Math.max.apply(null, x.map(Math.abs)), 6),
        '',
        'Spectrum (one-sided)',
        '   k   freq Hz      |X[k]|   amplitude     phase      power',
        rows.join('\n'),
        '',
        'Dominant non-DC frequency = ' + nf(dom.freq, 6) + ' Hz, amplitude ' + nf(dom.amp, 6) + ', period ' + (dom.freq > 0 ? nf(1 / dom.freq, 6) : 'n/a') + ' s',
        'Top peaks: ' + (top.length ? top.map((p) => nf(p.freq, 4) + ' Hz (' + nf(p.amp, 5) + ')').join(', ') : 'none above the noise floor'),
        'DC component = ' + nf(X[0].re / N, 8),
        'Spectral centroid = ' + nf(centroid, 6) + ' Hz',
        'Spectral flatness = ' + nf(flat, 8) + ' (1 is noise-like, near 0 is tonal)',
        '',
        'Parseval check: time-domain energy = ' + nf(energyTime, 8) + ', frequency-domain energy = ' + nf(energyFreq, 8),
        'Nyquist frequency = ' + nf(fs / 2, 6) + ' Hz',
        '',
        'Reconstruction with up to ' + K + ' positive harmonic(s) plus DC',
        '  RMS error = ' + nf(rms, 10),
        '  maximum absolute error = ' + nf(maxErr, 10),
        '  samples: ' + recon.map((s) => nf(s, 4)).join(', '),
        (rms < 1e-9 ? 'The selected harmonics reproduce the sample values exactly.' : 'Add more harmonics to reduce the error; using all N terms reproduces the input exactly.')
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-irr-npv', group: G, cat: 'math', name: 'NPV IRR and Payback Analyzer',
    desc: 'Discounted cash-flow table, NPV, all bracketed IRRs, payback, discounted payback, PI and MIRR.',
    fields: [
      { k: 'flows', l: 'Cash flows starting at t = 0', t: 'textarea', rows: 2, v: '-1000, 300, 420, 380, 250' },
      { k: 'rate', l: 'Discount rate (%)', t: 'number', v: 10 },
      { k: 'reinv', l: 'Reinvestment rate for MIRR (%)', t: 'number', v: 8 }
    ],
    run: guard((v) => {
      const cf = parseNums(v.flows);
      if (cf.length < 2) return 'Enter at least two cash flows, starting with the initial outlay.';
      const r = num(v.rate, 10) / 100;
      const rr = num(v.reinv, 8) / 100;
      const npvAt = (rate) => cf.reduce((s, c, t) => s + c / Math.pow(1 + rate, t), 0);
      const npv = npvAt(r);
      const pv = cf.map((c, t) => c / Math.pow(1 + r, t));
      const rows = [];
      let cum = 0, dcum = 0, pb = null, dpb = null;
      cf.forEach((c, t) => {
        cum += c;
        dcum += pv[t];
        if (pb === null && t > 0 && cum >= 0 && cf.slice(0, t).reduce((s, x) => s + x, 0) < 0) {
          const prev = cum - c;
          pb = (t - 1) + (-prev) / c;
        }
        if (dpb === null && t > 0 && dcum >= 0) {
          const prev = dcum - pv[t];
          dpb = (t - 1) + (-prev) / pv[t];
        }
        rows.push('  ' + String(t).padStart(2) + '  ' + nf(c, 6).padStart(11) + '  ' + nf(cum, 8).padStart(12) + '  ' + nf(pv[t], 8).padStart(12) + '  ' + nf(dcum, 8).padStart(13));
      });
      const brackets = [];
      let prevRate = -0.9999, prevVal = npvAt(prevRate);
      for (let i = 1; i <= 1200; i++) {
        const rate = -0.9999 + (12 / 1200) * i;
        const val = npvAt(rate);
        if (Number.isFinite(prevVal) && Number.isFinite(val) && prevVal * val < 0) {
          let a = prevRate, b = rate, fa = prevVal;
          for (let j = 0; j < 120; j++) {
            const mid = (a + b) / 2, fm = npvAt(mid);
            if (!Number.isFinite(fm)) break;
            if (fa * fm <= 0) b = mid; else { a = mid; fa = fm; }
          }
          brackets.push((a + b) / 2);
        }
        prevRate = rate; prevVal = val;
      }
      const inflowPV = cf.reduce((s, c, t) => s + (c > 0 ? c / Math.pow(1 + r, t) : 0), 0);
      const outflowPV = cf.reduce((s, c, t) => s + (c < 0 ? c / Math.pow(1 + r, t) : 0), 0);
      const pi = Math.abs(outflowPV) > 0 ? inflowPV / Math.abs(outflowPV) : 0;
      const n = cf.length - 1;
      const fvPos = cf.reduce((s, c, t) => s + (c > 0 ? c * Math.pow(1 + rr, n - t) : 0), 0);
      const pvNeg = cf.reduce((s, c, t) => s + (c < 0 ? c / Math.pow(1 + r, t) : 0), 0);
      const mirr = pvNeg < 0 && fvPos > 0 ? Math.pow(fvPos / Math.abs(pvNeg), 1 / n) - 1 : NaN;
      const durNum = cf.reduce((s, c, t) => s + t * (c / Math.pow(1 + r, t)), 0);
      const dur = npv !== 0 ? durNum / pv.reduce((s, c) => s + Math.abs(c), 0) : 0;
      return [
        'Cash flows: ' + cf.map((c) => nf(c, 4)).join(', '),
        'Discount rate = ' + pc(r, 4) + ', reinvestment rate = ' + pc(rr, 4),
        '',
        '  t   cash flow     cumulative     discounted    cumulative PV',
        rows.join('\n'),
        '',
        'NPV = ' + nf(npv, 10),
        'IRR roots found in (-99.99%, 1200%): ' + (brackets.length ? brackets.map((x) => pc(x, 6)).join(', ') : 'none'),
        'Sign changes in the cash-flow stream = ' + cf.slice(1).reduce((s, c, i) => s + (Math.sign(c) !== Math.sign(cf[i]) ? 1 : 0), 0),
        '',
        'Payback period = ' + (pb === null ? 'not recovered within the horizon' : nf(pb, 6) + ' periods'),
        'Discounted payback = ' + (dpb === null ? 'not recovered at this rate' : nf(dpb, 6) + ' periods'),
        'Profitability index = ' + nf(pi, 8),
        'MIRR = ' + (Number.isFinite(mirr) ? pc(mirr, 6) : 'n/a, needs both positive and negative flows'),
        'Net future value at t = ' + n + ' = ' + nf(cf.reduce((s, c, t) => s + c * Math.pow(1 + r, n - t), 0), 8),
        'Macaulay duration proxy = ' + nf(dur, 6) + ' periods',
        '',
        'NPV profile',
        [0, 5, 10, 15, 20, 25].map((p0) => '  ' + String(p0).padStart(3) + '%  ' + nf(npvAt(p0 / 100), 8)).join('\n'),
        '',
        'Decision hint: a positive NPV at the chosen rate and an IRR above that rate both favour accepting the project.',
        'Multiple sign changes can produce more than one IRR; compare against the NPV profile rather than relying on IRR alone.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-ode', group: G, cat: 'math', name: 'Runge-Kutta ODE Stepper',
    desc: 'Compare Euler, Heun and classic RK4 on y-prime = f(t, y), with optional exact-solution error and order estimate.',
    fields: [
      { k: 'f', l: 'dy/dt = f(t, y)', t: 'text', v: 'y - t^2 + 1' },
      { k: 't0', l: 'Initial t', t: 'number', v: 0 },
      { k: 'y0', l: 'Initial y', t: 'number', v: 0.5 },
      { k: 'h', l: 'Step size', t: 'number', v: 0.2 },
      { k: 'steps', l: 'Number of steps', t: 'number', v: 5 },
      { k: 'exact', l: 'Exact solution (optional, in t)', t: 'text', v: '(t+1)^2 - 0.5*exp(t)' }
    ],
    run: guard((v) => {
      const ast = parseExpr(v.f);
      const exactAst = v.exact && String(v.exact).trim() ? parseExpr(v.exact) : null;
      const t0 = num(v.t0, 0), y0 = num(v.y0, 0.5);
      const h = Math.abs(num(v.h, 0.2)) || 0.1;
      const steps = clamp(Math.round(num(v.steps, 5)), 1, 200);
      const f = (t, y) => {
        try { const z = evalAst(ast, { t, y }); if (!Number.isFinite(z)) throw new Error('f returned a non-finite value at t=' + nf(t, 4) + ', y=' + nf(y, 4)); return z; } catch (e) { throw new Error(e.message); }
      };
      const ex = (t) => {
        if (!exactAst) return NaN;
        try { const z = evalAst(exactAst, { t }); return Number.isFinite(z) ? z : NaN; } catch (e) { return NaN; }
      };
      const runRk = (hh, count) => {
        let t = t0, y = y0;
        const seq = [{ t, y }];
        for (let i = 0; i < count; i++) {
          const k1 = f(t, y);
          const k2 = f(t + hh / 2, y + hh * k1 / 2);
          const k3 = f(t + hh / 2, y + hh * k2 / 2);
          const k4 = f(t + hh, y + hh * k3);
          y += hh / 6 * (k1 + 2 * k2 + 2 * k3 + k4);
          t += hh;
          seq.push({ t, y });
        }
        return seq;
      };
      let t = t0, yE = y0, yH = y0, yR = y0;
      const rows = [];
      for (let i = 0; i < steps; i++) {
        const k1 = f(t, yE);
        const eNext = yE + h * k1;
        const hPred = yH + h * k1;
        const hNext = yH + h / 2 * (k1 + f(t + h, hPred));
        const r1 = f(t, yR);
        const r2 = f(t + h / 2, yR + h * r1 / 2);
        const r3 = f(t + h / 2, yR + h * r2 / 2);
        const r4 = f(t + h, yR + h * r3);
        const rNext = yR + h / 6 * (r1 + 2 * r2 + 2 * r3 + r4);
        t += h; yE = eNext; yH = hNext; yR = rNext;
        const ev = ex(t);
        rows.push('  ' + nf(t, 4).padStart(7) + '  ' + nf(yE, 8).padStart(12) + '  ' + nf(yH, 8).padStart(12) + '  ' + nf(yR, 8).padStart(12) + '  ' + (Number.isFinite(ev) ? nf(ev, 8).padStart(12) : 'n/a'.padStart(12)) + '  ' + (Number.isFinite(ev) ? nf(Math.abs(ev - yR), 8) : 'n/a').padStart(12));
      }
      const fine = runRk(h / 2, steps * 2);
      const fineY = fine[fine.length - 1].y;
      const rich = Math.abs(yR - fineY);
      const order = rich > 0 ? Math.log2(Math.abs(yR - fineY) / Math.max(1e-300, Math.abs(fineY - runRk(h / 4, steps * 4).slice(-1)[0].y))) : 0;
      const exFinal = ex(t0 + steps * h);
      return [
        'ODE: dy/dt = ' + String(v.f).trim(),
        'Initial condition: t0 = ' + nf(t0, 6) + ', y0 = ' + nf(y0, 6),
        'Step h = ' + nf(h, 6) + ', steps = ' + steps + ', final t = ' + nf(t0 + steps * h, 6),
        'Exact solution: ' + (exactAst ? String(v.exact).trim() : 'not supplied'),
        '',
        '  t          Euler          Heun            RK4          exact       RK4 error',
        rows.join('\n'),
        '',
        'Final values at t = ' + nf(t0 + steps * h, 6),
        '  Euler = ' + nf(yE, 10),
        '  Heun = ' + nf(yH, 10),
        '  RK4 = ' + nf(yR, 10),
        '  exact = ' + (Number.isFinite(exFinal) ? nf(exFinal, 10) : 'n/a'),
        '  RK4 absolute error = ' + (Number.isFinite(exFinal) ? nf(Math.abs(exFinal - yR), 10) : 'n/a'),
        '',
        'Step-halving check',
        '  RK4 with h/2 = ' + nf(fineY, 10),
        '  difference = ' + nf(rich, 10),
        '  observed convergence order estimate = ' + nf(order, 4),
        '  Richardson-corrected value = ' + nf(yR + (yR - fineY) / 15, 10),
        '',
        'Method notes: Euler is first order, Heun is second order, classic RK4 is fourth order for smooth f. Small h improves accuracy at the cost of more evaluations.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-fractal', group: G, cat: 'math', name: 'Mandelbrot Text Mapper',
    desc: 'Scan a rectangular window of the complex plane and report escape statistics, cardioid and bulb membership, and ASCII art.',
    fields: [
      { k: 'w', l: 'Width in characters (20-80)', t: 'number', v: 48 },
      { k: 'h', l: 'Height in rows (10-40)', t: 'number', v: 24 },
      { k: 'iter', l: 'Maximum iterations', t: 'number', v: 40 },
      { k: 'cx', l: 'Centre real part', t: 'number', v: -0.5 },
      { k: 'cy', l: 'Centre imaginary part', t: 'number', v: 0 },
      { k: 'span', l: 'Real-axis span', t: 'number', v: 3 }
    ],
    run: guard((v) => {
      const w = clamp(Math.round(num(v.w, 48)), 20, 80);
      const h = clamp(Math.round(num(v.h, 24)), 10, 40);
      const maxIter = clamp(Math.round(num(v.iter, 40)), 5, 500);
      const cx = num(v.cx, -0.5), cy = num(v.cy, 0), span = Math.abs(num(v.span, 3)) || 3;
      const aspect = h / w;
      const yspan = span * aspect;
      const escape = 4;
      const grid = [], its = [];
      let inside = 0, boundary = 0, maxSeen = 0;
      const hist = new Array(8).fill(0);
      for (let j = 0; j < h; j++) {
        grid[j] = []; its[j] = [];
        for (let i = 0; i < w; i++) {
          const x0 = cx - span / 2 + span * (i + 0.5) / w;
          const y0 = cy - yspan / 2 + yspan * (j + 0.5) / h;
          let x = 0, y = 0, k = 0;
          while (k < maxIter && x * x + y * y <= escape) {
            const xt = x * x - y * y + x0;
            y = 2 * x * y + y0;
            x = xt;
            k++;
          }
          its[j][i] = k;
          grid[j][i] = k >= maxIter;
          if (k >= maxIter) inside++;
          if (k > maxSeen) maxSeen = k;
          if (k < maxIter) hist[clamp(Math.floor(k / maxIter * 8), 0, 7)]++;
        }
      }
      let card = 0, bulb = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const x = cx - span / 2 + span * (i + 0.5) / w;
        const y = cy - yspan / 2 + yspan * (j + 0.5) / h;
        const q = (x - 0.25) * (x - 0.25) + y * y;
        if (q * (q + (x - 0.25)) <= y * y / 4) card++;
        if ((x + 1) * (x + 1) + y * y <= 1 / 16) bulb++;
      }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        let edge = false;
        if (i > 0 && grid[j][i] !== grid[j][i - 1]) edge = true;
        if (i < w - 1 && grid[j][i] !== grid[j][i + 1]) edge = true;
        if (j > 0 && grid[j][i] !== grid[j - 1][i]) edge = true;
        if (j < h - 1 && grid[j][i] !== grid[j + 1][i]) edge = true;
        if (edge) boundary++;
      }
      const chars = ' .:-=+*#%@';
      const rows = [];
      for (let j = h - 1; j >= 0; j--) {
        let line = '';
        for (let i = 0; i < w; i++) {
          if (grid[j][i]) line += '@';
          else {
            const t = its[j][i] / maxIter;
            line += chars[clamp(Math.round((1 - t) * (chars.length - 2)), 0, chars.length - 2)];
          }
        }
        rows.push('  ' + line);
      }
      const total = w * h;
      const area = span * yspan;
      return [
        'Mandelbrot window: centre ' + nf(cx, 6) + ' + ' + nf(cy, 6) + 'i, span ' + nf(span, 6) + ' by ' + nf(yspan, 6),
        'Resolution ' + w + ' x ' + h + ' = ' + total + ' points, maximum iterations ' + maxIter,
        '',
        'Inside set (hit iteration cap): ' + inside + ' points (' + pc(inside / total, 4) + ')',
        'Estimated inside area = ' + nf(area * inside / total, 8),
        'Boundary cells (neighbour differs): ' + boundary + ' (' + pc(boundary / total, 4) + ')',
        'Maximum iterations observed = ' + maxSeen + ', mean outside escape time = ' + nf(MEAN(its.flat().filter((x) => x < maxIter)), 4),
        'Points in the main cardioid = ' + card + ', in the period-2 bulb = ' + bulb,
        'Cardioid plus bulb share = ' + pc((card + bulb) / total, 4) + ' of the window',
        '',
        'Escape-time histogram (low to high iteration buckets)',
        hist.map((c, i) => '  bucket ' + (i + 1) + ': ' + String(c).padStart(4) + '  ' + '#'.repeat(Math.round(30 * c / Math.max.apply(null, hist)))).join('\n'),
        '',
        'ASCII map (@ is inside the set, space is a fast escape)',
        rows.join('\n'),
        '',
        'Colour key: space, dot, colon, dash, equals, plus, star, hash, percent, at.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-game-theory', group: G, cat: 'math', name: 'Two-Player Game Theory Solver',
    desc: 'Pure and mixed Nash equilibria, dominance, maximin security levels and Pareto comparison for a bimatrix game.',
    fields: [
      { k: 'row', l: 'Row player payoffs (rows ; columns)', t: 'textarea', rows: 2, v: '3, 0; 5, 1' },
      { k: 'col', l: 'Column player payoffs', t: 'textarea', rows: 2, v: '3, 5; 0, 1' },
      { k: 'rl', l: 'Row strategy labels', t: 'text', v: 'Cooperate, Defect' },
      { k: 'cl', l: 'Column strategy labels', t: 'text', v: 'Cooperate, Defect' }
    ],
    run: guard((v) => {
      const R = parseMatrix(v.row), C = parseMatrix(v.col);
      if (R.length !== C.length || R[0].length !== C[0].length) return 'Both payoff matrices must have the same shape.';
      const m = R.length, n = R[0].length;
      if (m > 6 || n > 6) return 'Keep the game at 6x6 or smaller.';
      const rl = itemsList(v.rl), cl = itemsList(v.cl);
      const R2 = (i) => rl[i] || 'R' + (i + 1);
      const C2 = (j) => cl[j] || 'C' + (j + 1);
      const pure = [];
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
        let rowBest = true, colBest = true;
        for (let i2 = 0; i2 < m; i2++) if (R[i2][j] > R[i][j] + 1e-12) rowBest = false;
        for (let j2 = 0; j2 < n; j2++) if (C[i][j2] > C[i][j] + 1e-12) colBest = false;
        if (rowBest && colBest) pure.push({ i, j });
      }
      const dom = [];
      for (let i = 0; i < m; i++) for (let i2 = 0; i2 < m; i2++) {
        if (i === i2) continue;
        let strict = true, weak = true;
        for (let j = 0; j < n; j++) { if (!(R[i][j] > R[i2][j])) strict = false; if (!(R[i][j] >= R[i2][j])) weak = false; }
        if (strict) dom.push('Row strategy ' + R2(i2) + ' is strictly dominated by ' + R2(i));
        else if (weak && !dom.some((d) => d.includes('Row strategy ' + R2(i2) + ' is weakly'))) dom.push('Row strategy ' + R2(i2) + ' is weakly dominated by ' + R2(i));
      }
      for (let j = 0; j < n; j++) for (let j2 = 0; j2 < n; j2++) {
        if (j === j2) continue;
        let strict = true, weak = true;
        for (let i = 0; i < m; i++) { if (!(C[i][j] > C[i][j2])) strict = false; if (!(C[i][j] >= C[i][j2])) weak = false; }
        if (strict) dom.push('Column strategy ' + C2(j2) + ' is strictly dominated by ' + C2(j));
        else if (weak && !dom.some((d) => d.includes('Column strategy ' + C2(j2) + ' is weakly'))) dom.push('Column strategy ' + C2(j2) + ' is weakly dominated by ' + C2(j));
      }
      const rowSec = R.map((r) => Math.min.apply(null, r));
      const colSec = C[0].map((_, j) => Math.min.apply(null, C.map((r) => r[j])));
      const maximin = Math.max.apply(null, rowSec);
      const colMaximin = Math.max.apply(null, colSec);
      const rowSecIdx = rowSec.indexOf(maximin), colSecIdx = colSec.indexOf(colMaximin);
      const pareto = [];
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
        let dominated = false;
        for (let i2 = 0; i2 < m; i2++) for (let j2 = 0; j2 < n; j2++) {
          if (i === i2 && j === j2) continue;
          if (R[i2][j2] >= R[i][j] && C[i2][j2] >= C[i][j] && (R[i2][j2] > R[i][j] || C[i2][j2] > C[i][j])) dominated = true;
        }
        if (!dominated) pareto.push({ i, j });
      }
      const zeroSum = R.every((r, i) => r.every((x, j) => Math.abs(C[i][j] + x) < 1e-9));
      let mixed = null;
      if (m === 2 && n === 2) {
        const den1 = C[0][0] - C[1][0] - C[0][1] + C[1][1];
        const den2 = R[0][0] - R[0][1] - R[1][0] + R[1][1];
        const p0 = Math.abs(den1) > 1e-12 ? (C[1][1] - C[1][0]) / den1 : NaN;
        const q0 = Math.abs(den2) > 1e-12 ? (R[1][1] - R[0][1]) / den2 : NaN;
        if (p0 >= -1e-9 && p0 <= 1 + 1e-9 && q0 >= -1e-9 && q0 <= 1 + 1e-9) mixed = { p: clamp(p0, 0, 1), q: clamp(q0, 0, 1) };
      }
      const expected = (p, q) => {
        const er = p * q * R[0][0] + p * (1 - q) * R[0][1] + (1 - p) * q * R[1][0] + (1 - p) * (1 - q) * R[1][1];
        const ec = p * q * C[0][0] + p * (1 - q) * C[0][1] + (1 - p) * q * C[1][0] + (1 - p) * (1 - q) * C[1][1];
        return { er, ec };
      };
      const out = [
        'Game: ' + m + ' row strategies by ' + n + ' column strategies',
        'Payoff pairs (row, column)',
        Array.from({ length: m }, (_, i) => '  ' + R2(i).padEnd(12) + Array.from({ length: n }, (_, j) => '(' + nf(R[i][j], 4) + ', ' + nf(C[i][j], 4) + ')').join('  ')).join('\n'),
        'Columns: ' + Array.from({ length: n }, (_, j) => C2(j)).join(', '),
        '',
        'Pure Nash equilibria (' + pure.length + '): ' + (pure.length ? pure.map((e) => '(' + R2(e.i) + ', ' + C2(e.j) + ')').join(', ') : 'none'),
        'Dominance: ' + (dom.length ? dom.join('; ') : 'no strategy is strictly or weakly dominated'),
        'Maximin row security level = ' + nf(maximin, 6) + ' at ' + R2(rowSecIdx),
        'Column maximin security level = ' + nf(colMaximin, 6) + ' at ' + C2(colSecIdx),
        'Zero-sum game: ' + (zeroSum ? 'yes, the row maximin and column maximin meet at the game value' : 'no'),
        'Pareto-optimal cells: ' + (pareto.length ? pareto.map((e) => '(' + R2(e.i) + ', ' + C2(e.j) + ')').join(', ') : 'none'),
        '',
        'Mixed equilibrium (2x2 only)'
      ];
      if (mixed) {
        const ev = expected(mixed.p, mixed.q);
        out.push('  row mixes ' + R2(0) + ' with probability ' + nf(mixed.p, 6) + ' and ' + R2(1) + ' with ' + nf(1 - mixed.p, 6),
          '  column mixes ' + C2(0) + ' with probability ' + nf(mixed.q, 6) + ' and ' + C2(1) + ' with ' + nf(1 - mixed.q, 6),
          '  expected payoffs = (' + nf(ev.er, 6) + ', ' + nf(ev.ec, 6) + ')',
          '  indifference check: row payoffs equal at ' + nf(mixed.q * R[0][0] + (1 - mixed.q) * R[0][1], 6) + ' and ' + nf(mixed.q * R[1][0] + (1 - mixed.q) * R[1][1], 6));
      } else if (m === 2 && n === 2) {
        out.push('  No interior mixed equilibrium: the equilibrium sits on the boundary or at a pure strategy, so check the pure equilibrium list.');
      } else {
        out.push('  Mixed support enumeration is limited to 2x2 games in this tool.');
      }
      const welfare = [];
      for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) welfare.push({ i, j, s: R[i][j] + C[i][j] });
      welfare.sort((a, b) => b.s - a.s);
      out.push('', 'Social welfare: best cell (' + R2(welfare[0].i) + ', ' + C2(welfare[0].j) + ') with total ' + nf(welfare[0].s, 6),
        'Cooperative recommendation: ' + (pareto.some((e) => e.i === welfare[0].i && e.j === welfare[0].j) ? 'the welfare maximum is Pareto-optimal' : 'the welfare maximum is not Pareto-optimal'),
        'If the unique Nash equilibrium is not Pareto-optimal, the game has a social dilemma.');
      return out.join('\n');
    }) });

  add({ id: 'b18-qt-math-markov', group: G, cat: 'math', name: 'Markov Chain Steady State Solver',
    desc: 'Validate a transition matrix, step the distribution, solve the stationary vector and inspect mixing and hitting times.',
    fields: [
      { k: 'P', l: 'Transition matrix (rows sum to 1)', t: 'textarea', rows: 2, v: '0.9, 0.1; 0.2, 0.8' },
      { k: 'init', l: 'Initial distribution', t: 'text', v: '1, 0' },
      { k: 'steps', l: 'Steps to show', t: 'number', v: 5 }
    ],
    run: guard((v) => {
      const P = parseMatrix(v.P);
      const n = P.length;
      if (n > 6) return 'Keep the chain at 6 states or fewer.';
      if (P.some((r) => r.length !== n)) return 'The transition matrix must be square.';
      if (P.some((r) => r.some((x) => x < -1e-12))) return 'Transition probabilities cannot be negative.';
      const bad = P.map((r, i) => ({ i, s: SUM(r) })).filter((x) => Math.abs(x.s - 1) > 1e-6);
      if (bad.length) return 'Row ' + (bad[0].i + 1) + ' sums to ' + nf(bad[0].s, 6) + ', not 1.';
      let pi0 = parseNums(v.init);
      if (pi0.length !== n) pi0 = new Array(n).fill(1 / n);
      const sum0 = SUM(pi0);
      pi0 = pi0.map((x) => x / sum0);
      const steps = clamp(Math.round(num(v.steps, 5)), 1, 100);
      const matPow = (M, e) => {
        let R0 = M.map((r, i) => r.map((_, j) => (i === j ? 1 : 0)));
        let B = M;
        while (e > 0) {
          if (e & 1) R0 = matMul(R0, B);
          B = matMul(B, B);
          e >>= 1;
        }
        return R0;
      };
      const Pn = matPow(P, steps);
      let dist = pi0.slice();
      const traceRows = [];
      for (let k = 1; k <= Math.min(steps, 12); k++) {
        dist = matVec(transpose(P), dist);
        traceRows.push('  step ' + String(k).padStart(2) + ': ' + dist.map((x) => nf(x, 6)).join(', '));
      }
      const A = P[0].map((_, j) => P.map((r) => r[j]));
      const sys = A.map((r, i) => r.map((x, j) => x - (i === j ? 1 : 0)));
      sys[n - 1] = new Array(n).fill(1);
      const rhs = new Array(n).fill(0);
      rhs[n - 1] = 1;
      let stat = solveLinear(sys, rhs);
      if (!stat || stat.some((x) => !Number.isFinite(x) || x < -1e-9 || x > 1 + 1e-9)) {
        let s0 = new Array(n).fill(1 / n);
        for (let i = 0; i < 5000; i++) s0 = matVec(transpose(P), s0);
        stat = s0;
      }
      const total = SUM(stat) || 1;
      stat = stat.map((x) => x / total);
      const residual = matVec(transpose(P), stat).map((x, i) => Math.abs(x - stat[i]));
      const eigen = n === 2 ? eig2(P) : null;
      const second = eigen ? Math.max.apply(null, eigen.map((z) => Math.hypot(z.re, z.im)).filter((x) => x < 1 - 1e-9)) : NaN;
      const entropy = -SUM(stat.map((p, i) => p * SUM(P[i].map((q) => (q > 0 ? q * Math.log2(q) : 0)))));
      const hit = (target) => {
        const idx = [];
        for (let i = 0; i < n; i++) if (i !== target) idx.push(i);
        const mat = idx.map((i) => idx.map((j) => (i === j ? 1 : 0) - P[i][j]));
        const bb = idx.map(() => 1);
        const sol = solveLinear(mat, bb);
        if (!sol) return null;
        const out = new Array(n).fill(NaN);
        out[target] = 0;
        idx.forEach((i, k) => { out[i] = sol[k]; });
        return out;
      };
      const hLast = hit(n - 1);
      const mixDist = Math.hypot.apply(null, dist.map((x, i) => x - stat[i]));
      return [
        'Transition matrix P (' + n + ' states)',
        matText(P, 4),
        'Row sums: ' + P.map((r) => nf(SUM(r), 6)).join(', '),
        'Initial distribution: ' + pi0.map((x) => nf(x, 4)).join(', '),
        '',
        'P^' + steps,
        matText(Pn, 6),
        'Distribution after ' + steps + ' steps: ' + matVec(transpose(Pn), pi0).map((x) => nf(x, 6)).join(', '),
        '',
        'Step-by-step distribution',
        traceRows.join('\n'),
        '',
        'Stationary distribution pi (solves pi P = pi and sums to 1)',
        '  ' + stat.map((x, i) => 's' + (i + 1) + '=' + nf(x, 8)).join(', '),
        '  residual max |pi P - pi| = ' + nf(Math.max.apply(null, residual), 10),
        '  mean return time to each state = ' + stat.map((x) => (x > 0 ? nf(1 / x, 6) : 'never')).join(', '),
        '  distance from current distribution to pi = ' + nf(mixDist, 8),
        '',
        'Structure',
        '  diagonal entries positive: ' + P.map((r, i) => r[i] > 0).join(', ') + ' (self-loops help aperiodicity)',
        '  second eigenvalue magnitude = ' + (second === second ? nf(second, 8) : 'not computed for this size'),
        '  geometric mixing factor per step = ' + (second === second ? nf(second, 8) : 'n/a'),
        '  entropy rate = ' + nf(entropy, 8) + ' bits per step',
        '  number of states with zero stationary mass = ' + stat.filter((x) => x < 1e-12).length,
        '',
        'Expected hitting times to state ' + n,
        '  ' + (hLast ? hLast.map((x, i) => 'from s' + (i + 1) + ': ' + (i === n - 1 ? '0' : Number.isFinite(x) ? nf(x, 6) : 'unreachable')).join(', ') : 'not reachable from every state'),
        '',
        'A positive stationary vector for an irreducible chain is unique; reducible chains can have several stationary distributions.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-clock', group: G, cat: 'math', name: 'Analog Clock Angle Studio',
    desc: 'Hand angles and separations at any time, plus the next overlap, opposition and right-angle moments.',
    fields: [
      { k: 'h', l: 'Hour', t: 'number', v: 3 },
      { k: 'm', l: 'Minute', t: 'number', v: 15 },
      { k: 's', l: 'Second', t: 'number', v: 0 }
    ],
    run: guard((v) => {
      let hh = Math.round(num(v.h, 3)), mm = Math.round(num(v.m, 15)), ss = Math.round(num(v.s, 0));
      const totalSec = ((hh * 3600 + mm * 60 + ss) % 43200 + 43200) % 43200;
      const H = Math.floor(totalSec / 3600), M = Math.floor((totalSec % 3600) / 60), S = totalSec % 60;
      const ha = 30 * (H % 12) + 0.5 * M + S / 120;
      const ma = 6 * M + 0.1 * S;
      const sa = 6 * S;
      const diff = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
      const hm = diff(ha, ma), hs = diff(ha, sa), ms = diff(ma, sa);
      const unit = (ang) => ({ x: Math.sin(rad(ang)), y: Math.cos(rad(ang)) });
      const uH = unit(ha), uM = unit(ma), uS = unit(sa);
      const tmin = totalSec / 60;
      const nextFor = (target) => {
        let k = Math.ceil((5.5 * tmin + target) / 360);
        let t = (360 * k - target) / 5.5;
        if (t <= tmin + 1e-9) { k++; t = (360 * k - target) / 5.5; }
        return t;
      };
      const nextOverlap = nextFor(0);
      const nextOpposite = nextFor(180);
      const nextRight = Math.min(nextFor(90), nextFor(270));
      const fmtTime = (t) => {
        const secs = Math.round((t * 60) % 43200);
        const h2 = Math.floor(secs / 3600) % 12 || 12;
        const m2 = Math.floor((secs % 3600) / 60);
        const s2 = secs % 60;
        return String(h2).padStart(2, '0') + ':' + String(m2).padStart(2, '0') + ':' + String(s2).padStart(2, '0');
      };
      const h12 = H % 12 || 12;
      const ampm = H < 12 ? 'AM' : 'PM';
      return [
        'Time: ' + String(h12).padStart(2, '0') + ':' + String(M).padStart(2, '0') + ':' + String(S).padStart(2, '0') + ' ' + ampm,
        '24-hour: ' + String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0') + ':' + String(S).padStart(2, '0'),
        'Minutes since 12:00 = ' + nf(tmin, 6),
        '',
        'Hand angles measured clockwise from 12',
        '  hour hand = ' + nf(ha, 6) + ' degrees',
        '  minute hand = ' + nf(ma, 6) + ' degrees',
        '  second hand = ' + nf(sa, 6) + ' degrees',
        '',
        'Separations (smaller angle)',
        '  hour to minute = ' + nf(hm, 6) + ' degrees',
        '  hour to second = ' + nf(hs, 6) + ' degrees',
        '  minute to second = ' + nf(ms, 6) + ' degrees',
        '  hour-minute sector area on a unit dial = ' + nf(0.5 * rad(hm), 8),
        '  hour-minute arc length on a unit dial = ' + nf(rad(hm), 8),
        '',
        'Unit-circle hand tips (x = sin, y = cos)',
        '  hour: (' + nf(uH.x, 6) + ', ' + nf(uH.y, 6) + ')',
        '  minute: (' + nf(uM.x, 6) + ', ' + nf(uM.y, 6) + ')',
        '  second: (' + nf(uS.x, 6) + ', ' + nf(uS.y, 6) + ')',
        '  angle between hour and minute tips = ' + nf(deg(Math.acos(clamp(uH.x * uM.x + uH.y * uM.y, -1, 1))), 6) + ' degrees',
        '',
        'Next events',
        '  hands overlap at ' + fmtTime(nextOverlap) + ' (in ' + nf(nextOverlap - tmin, 6) + ' minutes)',
        '  hands opposite at ' + fmtTime(nextOpposite) + ' (in ' + nf(nextOpposite - tmin, 6) + ' minutes)',
        '  hands at right angles at ' + fmtTime(nextRight) + ' (in ' + nf(nextRight - tmin, 6) + ' minutes)',
        '',
        'Over a 12-hour cycle: 11 overlaps, 11 oppositions, 22 right-angle moments.',
        'The minute hand gains on the hour hand at 5.5 degrees per minute, so overlaps repeat every ' + nf(720 / 11, 6) + ' minutes.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-fraction-visual', group: G, cat: 'math', name: 'Fraction Arithmetic With Bars',
    desc: 'Add, subtract, multiply, divide or compare fractions, with common denominators, simplification steps and ASCII bars.',
    fields: [
      { k: 'a', l: 'First numerator', t: 'number', v: 3 },
      { k: 'b', l: 'First denominator', t: 'number', v: 4 },
      { k: 'c', l: 'Second numerator', t: 'number', v: 5 },
      { k: 'd', l: 'Second denominator', t: 'number', v: 6 },
      { k: 'op', l: 'Operation', t: 'select', v: '+', opts: ['+', '-', '*', '/', 'compare'] }
    ],
    run: guard((v) => {
      const a = Math.round(num(v.a, 3)), b = Math.round(num(v.b, 4));
      const c = Math.round(num(v.c, 5)), d = Math.round(num(v.d, 6));
      if (!b || !d) return 'Denominators must not be zero.';
      const sg = (n, q) => (q < 0 ? -n : n);
      const A = sg(a, b), B = Math.abs(b), C0 = sg(c, d), D = Math.abs(d);
      const g1 = gcd(A, B), g2 = gcd(C0, D);
      const sA = A / g1, sB = B / g1, sC = C0 / g2, sD = D / g2;
      const L = lcm(B, D);
      let resNum = 0, resDen = 1, verb = '';
      if (v.op === '+') { resNum = sA * (L / sB) + sC * (L / sD); resDen = L; verb = 'sum'; }
      else if (v.op === '-') { resNum = sA * (L / sB) - sC * (L / sD); resDen = L; verb = 'difference'; }
      else if (v.op === '*') { resNum = sA * sC; resDen = sB * sD; verb = 'product'; }
      else if (v.op === '/') { resNum = sA * sD; resDen = sB * sC; verb = 'quotient'; }
      else { resNum = sA * sD - sC * sB; resDen = sB * sD; verb = 'comparison'; }
      if (resDen < 0) { resNum = -resNum; resDen = -resDen; }
      const g3 = gcd(resNum, resDen);
      const rn = resNum / g3, rd = resDen / g3;
      const whole = rd !== 0 ? Math.trunc(rn / rd) : 0;
      const rem = Math.abs(rn % rd);
      const mixed = rem === 0 ? String(whole) : (whole !== 0 ? whole + ' ' : '') + rem + '/' + rd;
      const val = rn / rd;
      const bar = (label, x0, y0, width) => {
        const fill = clamp(Math.round(Math.abs(x0 / y0) * width), 0, width);
        return '  ' + label.padEnd(10) + '|' + '#'.repeat(fill) + '.'.repeat(width - fill) + '| ' + x0 + '/' + y0;
      };
      const cmp = sA * sD - sC * sB;
      const cmpText = cmp > 0 ? sA + '/' + sB + ' is greater' : cmp < 0 ? sA + '/' + sB + ' is smaller' : 'the fractions are equal';
      const steps = [];
      if (v.op === '+' || v.op === '-' || v.op === 'compare') {
        steps.push('Least common denominator = lcm(' + B + ', ' + D + ') = ' + L,
          '  ' + sA + '/' + sB + ' = ' + (sA * (L / sB)) + '/' + L,
          '  ' + sC + '/' + sD + ' = ' + (sC * (L / sD)) + '/' + L,
          '  combine numerators: ' + (sA * (L / sB)) + (v.op === '-' ? ' - ' : ' + ') + (sC * (L / sD)) + ' = ' + resNum,
          '  result before reduction: ' + resNum + '/' + resDen,
          '  divide numerator and denominator by gcd ' + g3 + ' -> ' + rn + '/' + rd);
      } else if (v.op === '*') {
        steps.push('Multiply numerators and denominators',
          '  (' + sA + ' * ' + sC + ') / (' + sB + ' * ' + sD + ') = ' + resNum + '/' + resDen,
          '  divide by gcd ' + g3 + ' -> ' + rn + '/' + rd);
      } else if (v.op === '/') {
        steps.push('Multiply by the reciprocal of the second fraction',
          '  (' + sA + '/' + sB + ') * (' + sD + '/' + sC + ') = ' + resNum + '/' + resDen,
          '  divide by gcd ' + g3 + ' -> ' + rn + '/' + rd);
      }
      return [
        'First fraction: ' + a + '/' + b + ' simplifies to ' + sA + '/' + sB,
        'Second fraction: ' + c + '/' + d + ' simplifies to ' + sC + '/' + sD,
        'Operation: ' + v.op + ' (' + verb + ')',
        '',
        steps.join('\n'),
        '',
        (v.op === 'compare' ? 'First minus second: ' : 'Result: ') + rn + '/' + rd,
        'Mixed number: ' + mixed,
        'Decimal: ' + nf(val, 10),
        'Percentage: ' + pc(val, 6),
        'Reciprocal: ' + (rn !== 0 ? rd + '/' + rn : 'not defined'),
        'Negative: ' + (-rn) + '/' + rd,
        'Proper fraction: ' + (Math.abs(rn) < rd ? 'yes' : 'no'),
        '',
        'Visual bars (24 cells)',
        bar('first', sA, sB, 24),
        bar('second', sC, sD, 24),
        (Math.abs(rn) < rd ? bar('result', rn, rd, 24) : Math.abs(rn) % rd === 0
          ? bar('result', rd, rd, 24) + '  whole ' + Math.trunc(rn / rd)
          : bar('result', Math.abs(rn) % rd, rd, 24) + '  plus whole ' + Math.trunc(rn / rd)),
        '',
        'Cross-multiply comparison: ' + sA + '*' + sD + ' = ' + (sA * sD) + ' versus ' + sC + '*' + sB + ' = ' + (sC * sB),
        'Comparison: ' + cmpText,
        'Decimal check: ' + nf(sA / sB, 8) + ' versus ' + nf(sC / sD, 8),
        'Sum check: value + 0 = ' + nf(val + 0, 10)
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-domain-coloring', group: G, cat: 'math', name: 'Complex Domain Coloring Scanner',
    desc: 'Sample a complex function on a grid, count zeros and poles by argument winding, and print a phase map.',
    fields: [
      { k: 'fn', l: 'Complex function', t: 'select', v: 'z3m1', opts: [
        { v: 'z3m1', l: 'z^3 - 1' }, { v: 'rat', l: '(z^2 - 1)/(z^2 + 1)' },
        { v: 'sinz', l: 'sin z' }, { v: 'expz', l: 'exp z' }, { v: 'invz', l: '1/z' }
      ] },
      { k: 're', l: 'Centre real part', t: 'number', v: 0 },
      { k: 'im', l: 'Centre imaginary part', t: 'number', v: 0 },
      { k: 'span', l: 'Span (both axes)', t: 'number', v: 4 },
      { k: 'grid', l: 'Grid size (20-40)', t: 'number', v: 24 }
    ],
    run: guard((v) => {
      const n = clamp(Math.round(num(v.grid, 24)), 20, 40);
      const span = Math.abs(num(v.span, 4)) || 4;
      const cx = num(v.re, 0), cy = num(v.im, 0);
      const f = (x, y) => {
        const z = { re: x, im: y };
        if (v.fn === 'z3m1') return csub(cmul(cmul(z, z), z), { re: 1, im: 0 });
        if (v.fn === 'rat') {
          const z2 = cmul(z, z);
          return cdiv(csub(z2, { re: 1, im: 0 }), cadd(z2, { re: 1, im: 0 }));
        }
        if (v.fn === 'sinz') return { re: Math.sin(x) * Math.cosh(y), im: Math.cos(x) * Math.sinh(y) };
        if (v.fn === 'expz') return { re: Math.exp(x) * Math.cos(y), im: Math.exp(x) * Math.sin(y) };
        return cdiv({ re: 1, im: 0 }, z);
      };
      const step = span / (n - 1);
      const vals = [], mods = [], args = [];
      for (let j = 0; j < n; j++) {
        vals[j] = []; mods[j] = []; args[j] = [];
        for (let i = 0; i < n; i++) {
          const z = f(cx - span / 2 + i * step, cy - span / 2 + j * step);
          vals[j][i] = z;
          mods[j][i] = cabs(z);
          args[j][i] = Math.atan2(z.im, z.re);
        }
      }
      const allMods = mods.flat().filter((m) => Number.isFinite(m));
      const finite = allMods.filter((m) => m > 0);
      const mn = allMods.length ? Math.min.apply(null, allMods) : 0;
      const mx = allMods.length ? Math.max.apply(null, allMods) : 0;
      let zeros = 0, poles = 0, windSum = 0;
      const wind = [];
      for (let j = 0; j < n - 1; j++) {
        wind[j] = [];
        for (let i = 0; i < n - 1; i++) {
          const pts = [args[j][i], args[j][i + 1], args[j + 1][i + 1], args[j + 1][i]];
          let s = 0;
          for (let k = 0; k < 4; k++) {
            let d = pts[(k + 1) % 4] - pts[k];
            while (d > PI) d -= 2 * PI;
            while (d < -PI) d += 2 * PI;
            s += d;
          }
          const w = Math.round(s / (2 * PI));
          wind[j][i] = w;
          if (w > 0) zeros += w;
          if (w < 0) poles += -w;
          windSum += w;
        }
      }
      const bins = 8;
      const hist = new Array(bins).fill(0);
      args.flat().forEach((a) => { hist[clamp(Math.floor(((a + PI) / (2 * PI)) * bins), 0, bins - 1)]++; });
      const chars = 'ABCDEFGH';
      const rows = [];
      for (let j = n - 1; j >= 0; j--) {
        let line = '';
        for (let i = 0; i < n; i++) {
          const a = args[j][i], m = mods[j][i];
          if (!Number.isFinite(m)) { line += '!'; continue; }
          const idx = clamp(Math.floor(((a + PI) / (2 * PI)) * bins), 0, bins - 1);
          line += m >= 1 ? chars[idx] : chars[idx].toLowerCase();
        }
        rows.push('  ' + line);
      }
      const rms = Math.sqrt(MEAN(allMods.map((m) => m * m)));
      return [
        'Function: ' + v.fn + ' on [' + nf(cx - span / 2, 4) + ', ' + nf(cx + span / 2, 4) + '] + i[' + nf(cy - span / 2, 4) + ', ' + nf(cy + span / 2, 4) + ']',
        'Grid: ' + n + ' x ' + n + ' = ' + (n * n) + ' samples, step ' + nf(step, 6),
        '',
        'Modulus statistics',
        '  minimum |f| = ' + nf(mn, 8),
        '  maximum |f| = ' + nf(mx, 8),
        '  RMS |f| = ' + nf(rms, 8),
        '  mean log10 |f| = ' + nf(MEAN(finite.map((m) => Math.log10(m))), 6),
        '  fraction with |f| < 1 = ' + pc(mods.flat().filter((m) => m < 1).length / (n * n), 4),
        '',
        'Argument winding (each cell contributes its rounded winding number)',
        '  zeros counted (positive winding) = ' + zeros,
        '  poles counted (negative winding) = ' + poles,
        '  net winding sum = ' + windSum,
        '  argument histogram (eight 45-degree sectors) = ' + hist.join(', '),
        '',
        'Phase map: A-H are 45-degree argument sectors, lowercase means |f| < 1, ! is not finite',
        '  sector A = -180 to -135 degrees, B = -135 to -90, C = -90 to -45, D = -45 to 0,',
        '  E = 0 to 45, F = 45 to 90, G = 90 to 135, H = 135 to 180',
        rows.join('\n'),
        '',
        'Winding numbers are sampled estimates: a zero or pole very close to a cell boundary can be split between cells.'
      ].join('\n');
    }) });

  add({ id: 'b18-qt-math-linear-transform', group: G, cat: 'math', name: '2D Linear Transformation Analyzer',
    desc: 'Classify a 2x2 matrix, find eigenvectors and singular values, and transform the unit square and a test vector.',
    fields: [
      { k: 'A', l: 'Matrix A (2x2)', t: 'text', v: '2, 1; 1, 2' },
      { k: 'v', l: 'Test vector', t: 'text', v: '1, 1' }
    ],
    run: guard((v) => {
      const A = parseMatrix(v.A);
      if (A.length !== 2 || A[0].length !== 2) return 'Enter a 2x2 matrix such as 2, 1; 1, 2.';
      const vec = parseNums(v.v);
      const tv = vec.length >= 2 ? [vec[0], vec[1]] : [1, 1];
      const a = A[0][0], b = A[0][1], c = A[1][0], d = A[1][1];
      const tr = a + d, dt = a * d - b * c;
      const eig = eig2(A);
      const complex = Math.abs(eig[0].im) > 1e-9;
      const sym = Math.abs(b - c) < 1e-9;
      const ata = [[a * a + c * c, a * b + c * d], [a * b + c * d, b * b + d * d]];
      const se = eig2(ata);
      const sv = se.map((z) => Math.sqrt(Math.max(0, z.re))).sort((x, y) => y - x);
      let kind = '';
      if (Math.abs(dt) < 1e-9) kind = 'singular projection or collapse (det = 0)';
      else if (complex) kind = Math.abs(Math.hypot(eig[0].re, eig[0].im) - 1) < 1e-9 ? 'pure rotation (complex eigenvalues on the unit circle)' : 'rotation combined with scaling (complex eigenvalues)';
      else if (Math.abs(eig[0].re - eig[1].re) < 1e-9) kind = Math.abs(eig[0].re - 1) < 1e-9 ? 'shear or identity-like (repeated eigenvalue 1)' : 'uniform scaling along both axes';
      else if (eig[0].re * eig[1].re < 0) kind = 'reflection plus scaling (eigenvalues of opposite sign)';
      else kind = 'real scaling along two independent eigen-directions';
      const theta = Math.atan2(c - b, a + d);
      const detSign = dt >= 0 ? 1 : -1;
      const square = [[0, 0], [1, 0], [1, 1], [0, 1]].map((p) => matVec(A, p));
      const inv = inverse(A);
      const A2 = matMul(A, A), A3 = matMul(A2, A);
      const vlen = Math.hypot(tv[0], tv[1]);
      const av = matVec(A, tv);
      const ang = vlen > 0 ? deg(Math.acos(clamp((tv[0] * av[0] + tv[1] * av[1]) / (vlen * Math.hypot(av[0], av[1]) || 1), -1, 1))) : 0;
      const out = [
        'Matrix A',
        matText(A),
        'Trace = ' + nf(tr, 6) + ', determinant = ' + nf(dt, 8),
        'Characteristic polynomial: lambda^2 - ' + nf(tr, 6) + ' lambda + ' + nf(dt, 6) + ' = 0',
        'Eigenvalues: ' + eig.map((z) => cfmt(z, 8)).join(', '),
        'Classification: ' + kind,
        'Symmetric: ' + (sym ? 'yes' : 'no') + ', orthogonal: ' + (Math.abs(ata[0][0] - 1) < 1e-9 && Math.abs(ata[1][1] - 1) < 1e-9 && Math.abs(ata[0][1]) < 1e-9 ? 'yes' : 'no'),
        '',
        'Eigenvectors',
        complex ? '  Complex conjugate pair, so there is no real eigen-direction.' : eig.map((z, i) => {
          const vec = eigVec2(A, z);
          return '  lambda' + (i + 1) + ' = ' + nf(z.re, 6) + ', direction (' + cfmt(vec[0], 6) + ', ' + cfmt(vec[1], 6) + ')';
        }).join('\n'),
        '',
        'Geometry',
        '  area scale factor |det| = ' + nf(Math.abs(dt), 8),
        '  orientation: ' + (dt > 0 ? 'preserved' : 'reversed'),
        '  rotation angle from polar decomposition = ' + nf(deg(theta), 6) + ' degrees',
        '  uniform scale factor sqrt(|det|) = ' + nf(Math.sqrt(Math.abs(dt)), 6),
        '  singular values = ' + sv.map((x) => nf(x, 8)).join(', '),
        '  condition number = ' + (sv[1] > 1e-12 ? nf(sv[0] / sv[1], 8) : 'infinite'),
        '  Frobenius norm = ' + nf(Math.sqrt(ata[0][0] + ata[1][1]), 8),
        '',
        'Unit square images',
        [[0, 0], [1, 0], [1, 1], [0, 1]].map((p, i) => '  (' + p[0] + ', ' + p[1] + ') -> (' + nf(square[i][0], 6) + ', ' + nf(square[i][1], 6) + ')').join('\n'),
        '  transformed basis images: e1 -> (' + nf(a, 6) + ', ' + nf(c, 6) + '), e2 -> (' + nf(b, 6) + ', ' + nf(d, 6) + ')',
        '',
        'Test vector transform',
        '  v = (' + nf(tv[0], 6) + ', ' + nf(tv[1], 6) + ')',
        '  A v = (' + nf(av[0], 6) + ', ' + nf(av[1], 6) + ')',
        '  |v| = ' + nf(vlen, 6) + ', |A v| = ' + nf(Math.hypot(av[0], av[1]), 6),
        '  angle turned = ' + nf(ang, 6) + ' degrees',
        '',
        'Powers',
        '  A^2 = [' + A2.map((r) => r.map((x) => nf(x, 4)).join(', ')).join('; ') + ']',
        '  A^3 = [' + A3.map((r) => r.map((x) => nf(x, 4)).join(', ')).join('; ') + ']',
        '',
        'Inverse',
        inv ? matText(inv) : '  none, the matrix is singular',
        '  A * A^-1 check determinant = ' + (inv ? nf(det(matMul(A, inv)), 8) : 'n/a'),
        '',
        'Eigenvalue product = ' + nf(eig[0].re * eig[1].re + eig[0].im * eig[1].im, 8) + ' should equal det = ' + nf(dt, 8),
        'Eigenvalue sum = ' + nf(eig[0].re + eig[1].re, 8) + ' should equal trace = ' + nf(tr, 8),
        'Reflection factor sign = ' + detSign
      ];
      return out.join('\n');
    }) });

  const SOLIDS = {
    tetra: { name: 'Tetrahedron', V: 4, E: 6, F: 4, face: 'triangle', p: 3, q: 3, dual: 'tetrahedron',
      area: (a) => Math.sqrt(3) * a * a, vol: (a) => a * a * a / (6 * Math.SQRT2), R: (a) => a * Math.sqrt(6) / 4, r: (a) => a * Math.sqrt(6) / 12, dih: Math.acos(1 / 3) },
    cube: { name: 'Cube', V: 8, E: 12, F: 6, face: 'square', p: 4, q: 3, dual: 'octahedron',
      area: (a) => 6 * a * a, vol: (a) => a * a * a, R: (a) => a * Math.sqrt(3) / 2, r: (a) => a / 2, dih: PI / 2 },
    octa: { name: 'Octahedron', V: 6, E: 12, F: 8, face: 'triangle', p: 3, q: 4, dual: 'cube',
      area: (a) => 2 * Math.sqrt(3) * a * a, vol: (a) => Math.SQRT2 / 3 * a * a * a, R: (a) => a * Math.SQRT2 / 2, r: (a) => a * Math.sqrt(6) / 6, dih: Math.acos(-1 / 3) },
    dodeca: { name: 'Dodecahedron', V: 20, E: 30, F: 12, face: 'regular pentagon', p: 5, q: 3, dual: 'icosahedron',
      area: (a) => 3 * Math.sqrt(25 + 10 * Math.sqrt(5)) * a * a, vol: (a) => (15 + 7 * Math.sqrt(5)) / 4 * a * a * a,
      R: (a) => a * Math.sqrt(3) * (1 + Math.sqrt(5)) / 4, r: (a) => a / 2 * Math.sqrt((25 + 11 * Math.sqrt(5)) / 10), dih: Math.acos(-Math.sqrt(5) / 5) },
    icosa: { name: 'Icosahedron', V: 12, E: 30, F: 20, face: 'triangle', p: 3, q: 5, dual: 'dodecahedron',
      area: (a) => 5 * Math.sqrt(3) * a * a, vol: (a) => 5 * (3 + Math.sqrt(5)) / 12 * a * a * a,
      R: (a) => a / 4 * Math.sqrt(10 + 2 * Math.sqrt(5)), r: (a) => a * Math.sqrt(3) * (3 + Math.sqrt(5)) / 12, dih: Math.acos(-Math.sqrt(5) / 3) }
  };
  const faceAngle = { 3: PI / 3, 4: PI / 2, 5: 3 * PI / 5 };

  add({ id: 'b18-qt-math-polyhedra', group: G, cat: 'math', name: 'Platonic Polyhedron Calculator',
    desc: 'Euler data, area, volume, inradius and circumradius, dihedral angle and angular defect for the five regular solids.',
    fields: [
      { k: 'solid', l: 'Solid', t: 'select', v: 'cube', opts: [
        { v: 'tetra', l: 'Tetrahedron' }, { v: 'cube', l: 'Cube' }, { v: 'octa', l: 'Octahedron' },
        { v: 'dodeca', l: 'Dodecahedron' }, { v: 'icosa', l: 'Icosahedron' }
      ] },
      { k: 'edge', l: 'Edge length', t: 'number', v: 2 }
    ],
    run: guard((v) => {
      const S = SOLIDS[v.solid] || SOLIDS.cube;
      const a = Math.abs(num(v.edge, 2)) || 1;
      const area = S.area(a), vol = S.vol(a), R = S.R(a), r = S.r(a);
      const dih = deg(S.dih);
      const ang = faceAngle[S.p];
      const vertexSum = S.q * ang;
      const defect = 2 * PI - vertexSum;
      const euler = S.V - S.E + S.F;
      const sphericity = Math.pow(Math.PI, 1 / 3) * Math.pow(6 * vol, 2 / 3) / area;
      const rows = Object.keys(SOLIDS).map((k) => {
        const T = SOLIDS[k];
        return '  ' + T.name.padEnd(14) + ' V=' + String(T.V).padStart(2) + ' E=' + String(T.E).padStart(2) + ' F=' + String(T.F).padStart(2) +
          '  area=' + nf(T.area(a), 6).padStart(10) + '  volume=' + nf(T.vol(a), 6).padStart(10) + '  R=' + nf(T.R(a), 5).padStart(8) + '  r=' + nf(T.r(a), 5).padStart(8);
      });
      return [
        'Solid: ' + S.name + ', edge length a = ' + nf(a, 6),
        'Faces: ' + S.F + ' ' + S.face + 's, vertices: ' + S.V + ', edges: ' + S.E,
        'Faces meeting at each vertex: ' + S.q + ', edges per face: ' + S.p,
        'Dual solid: ' + S.dual,
        '',
        'Euler characteristic: V - E + F = ' + S.V + ' - ' + S.E + ' + ' + S.F + ' = ' + euler,
        'Face-edge check p*F = 2E: ' + S.p + '*' + S.F + ' = ' + (S.p * S.F) + ', 2E = ' + (2 * S.E),
        'Vertex-edge check q*V = 2E: ' + S.q + '*' + S.V + ' = ' + (S.q * S.V) + ', 2E = ' + (2 * S.E),
        '',
        'Surface area = ' + nf(area, 10),
        'Volume = ' + nf(vol, 10),
        'Circumradius R = ' + nf(R, 10),
        'Inradius r = ' + nf(r, 10),
        'Midradius estimate (R + r)/2 = ' + nf((R + r) / 2, 10),
        'Dihedral angle = ' + nf(dih, 8) + ' degrees',
        '',
        'Face interior angle = ' + nf(deg(ang), 6) + ' degrees',
        'Angle sum at a vertex = ' + S.q + ' * ' + nf(deg(ang), 4) + ' = ' + nf(deg(vertexSum), 6) + ' degrees',
        'Angular defect per vertex = ' + nf(deg(defect), 6) + ' degrees',
        'Total defect V * defect = ' + nf(S.V * deg(defect), 6) + ' degrees (720 for every convex polyhedron)',
        '',
        'Shape ratios',
        '  surface-to-volume ratio = ' + nf(area / vol, 8),
        '  volume of circumsphere = ' + nf(4 / 3 * PI * Math.pow(R, 3), 8),
        '  volume of insphere = ' + nf(4 / 3 * PI * Math.pow(r, 3), 8),
        '  solid fraction of circumsphere = ' + pc(vol / (4 / 3 * PI * Math.pow(R, 3)), 4),
        '  sphericity = ' + nf(sphericity, 8),
        '',
        'All five solids at edge length ' + nf(a, 4),
        '  solid          V  E  F      area       volume        R        r',
        rows.join('\n'),
        '',
        'Scaling: doubling the edge multiplies area by 4 and volume by 8; the angles and Euler data do not change.',
        'Edge doubled: area = ' + nf(4 * area, 8) + ', volume = ' + nf(8 * vol, 8),
        'Edge halved: area = ' + nf(area / 4, 8) + ', volume = ' + nf(vol / 8, 8)
      ].join('\n');
    }) });

})();
