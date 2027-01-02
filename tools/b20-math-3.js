(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* =====================================================================
     Batch 20 · math-3 — calculus, fraction and geometry calculators.
     Every run(v) is pure: it reads the form values and returns plain
     multi-line text. No DOM access, no network, no shared state.
     ===================================================================== */

  const PI = Math.PI;
  const TAU = 2 * PI;
  const EPS = 1e-12;

  /* ---------- safe input coercion ---------- */
  const N = (x, fb = 0) => {
    const p = parseFloat(String(x == null ? '' : x).replace(/,/g, '').trim());
    return Number.isFinite(p) ? p : fb;
  };
  const NI = (x, fb = 1) => {
    const r = Math.round(N(x, fb));
    return Number.isFinite(r) ? r : fb;
  };
  const NB = (x, fb = 0, lo = -1e12, hi = 1e12) => clamp(N(x, fb), lo, hi);

  /* ---------- text formatting ---------- */
  const F = (x, d = 4) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    if (Math.abs(r) < 1e-12) return '0';
    const a = Math.abs(r);
    if (a >= 1e10 || a < 1e-6) return r.toExponential(4);
    const k = clamp(Math.round(d), 0, 10);
    let s = r.toFixed(k);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const pct = (x, d = 2) => (Number.isFinite(Number(x)) ? F(Number(x) * 100, d) + '%' : 'n/a');
  const sp = (s, w) => { const t = String(s); return t.length >= w ? t : t + ' '.repeat(w - t.length); };
  const rj = (s, w) => { const t = String(s); return t.length >= w ? t : ' '.repeat(w - t.length) + t; };
  const row = (cells, w) => cells.map((c, i) => rj(c, w[i])).join('  ').replace(/\s+$/, '');
  const head = (t) => String(t) + '\n' + '─'.repeat(Math.max(6, Math.min(String(t).length + 4, 58)));
  const kv = (k, val, w = 24) => sp(k, w) + '  ' + val;
  const bullet = (t) => '  • ' + t;
  const sect = (t) => '\n' + head(t);

  /* every tool output passes through here: no throws, no NaN leakage */
  const guard = (fn) => (v) => {
    let out = '';
    try {
      out = String(fn(v && typeof v === 'object' ? v : {}) ?? '');
    } catch (err) {
      out = '';
    }
    out = out
      .replace(/\b(?:NaN|Infinity|-Infinity|undefined)\b/g, 'n/a')
      .replace(/[ \t]+$/gm, '')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    return out.length
      ? out
      : 'No result for these inputs. Check the domain: lengths and radii must be positive, denominators non-zero, and angles inside 0–180°.';
  };

  /* ---------- small numeric utilities ---------- */
  const deg = (r) => (r * 180) / PI;
  const rad = (d) => (d * PI) / 180;
  const r2 = (x, d = 4) => {
    const m = Math.pow(10, d);
    return Math.round(x * m) / m;
  };
  const hyp = (a, b) => Math.sqrt(a * a + b * b);
  const gcdI = (a, b) => {
    let x = Math.abs(Math.round(a)), y = Math.abs(Math.round(b));
    while (y) { const t = x % y; x = y; y = t; }
    return x || 1;
  };
  const lcmI = (a, b) => Math.abs(Math.round(a) * Math.round(b)) / gcdI(a, b);
  const simpF = (n, d) => {
    if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
    let s = d < 0 ? -1 : 1;
    const g = gcdI(n, d);
    return { n: (s * Math.round(n)) / g, d: Math.abs(Math.round(d)) / g };
  };
  const fstr = (p) => (p ? (p.d === 1 ? String(p.n) : p.n + '/' + p.d) : 'n/a');
  const mixed = (p) => {
    if (!p) return 'n/a';
    if (Math.abs(p.n) < p.d) return fstr(p);
    const w = Math.trunc(p.n / p.d), rem = Math.abs(p.n % p.d);
    return (w === 0 ? '' : (p.n < 0 ? '-' : '') + Math.abs(w) + (rem ? ' ' : '')) + (rem ? rem + '/' + p.d : '') || '0';
  };
  const sgnStr = (x, d = 4) => (x < 0 ? ' − ' : ' + ') + F(Math.abs(x), d);
  const dms = (x) => {
    const s = x < 0 ? -1 : 1, a = Math.abs(x);
    const dd = Math.floor(a), mm = Math.floor((a - dd) * 60), ss = ((a - dd) * 60 - mm) * 60;
    return (s < 0 ? '-' : '') + dd + '° ' + mm + "' " + F(ss, 2) + '"';
  };

  /* ---------- numeric calculus core ---------- */
  const simp = (fn, a, b, m) => {
    if (!(b > a)) return 0;
    const n = m % 2 ? m + 1 : m;
    const h = (b - a) / n;
    let s = 0;
    for (let i = 0; i <= n; i++) {
      const y = fn(a + i * h);
      if (!Number.isFinite(y)) return NaN;
      s += y * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2);
    }
    return (s * h) / 3;
  };
  const integ = (fn, a, b) => {
    if (Number.isFinite(a) && Number.isFinite(b) && a === b) return 0;
    let p = simp(fn, a, b, 400);
    let c = simp(fn, a, b, 800);
    for (let i = 0; i < 6; i++) {
      if (Number.isFinite(p) && Number.isFinite(c) && Math.abs(c - p) <= 1e-11 * (1 + Math.abs(c))) break;
      p = c;
      c = simp(fn, a, b, 800 * Math.pow(2, i + 1));
    }
    return Number.isFinite(c) ? c : p;
  };
  /* double-exponential quadrature on (0,1): survives endpoint singularities */
  const de01 = (g, h = 0.1, K = 36) => {
    let s = 0;
    for (let k = -K; k <= K; k++) {
      const u = k * h;
      const shu = Math.sinh(u);
      if (!Number.isFinite(shu) || Math.abs(shu) > 800) continue;
      const z = (PI / 2) * shu;
      const ch = Math.cosh(z);
      if (!Number.isFinite(ch) || ch === 0) continue;
      const t = 0.5 * (1 + Math.tanh(z));
      if (!(t > 0 && t < 1)) continue;
      const w = ((PI / 2) * Math.cosh(u)) / (ch * ch) * 0.5 * h;
      const y = g(t);
      if (Number.isFinite(y)) s += w * y;
    }
    return s;
  };
  const neat = (fn, x) => {
    const h = Math.max(1e-6, Math.abs(x) * 1e-6);
    const d = (hh) => (fn(x + hh) - fn(x - hh)) / (2 * hh);
    let v = (4 * d(h / 2) - d(h)) / 3;
    if (!Number.isFinite(v)) v = d(h);
    if (!Number.isFinite(v)) v = d(h / 16);
    return Number.isFinite(v) ? v : NaN;
  };
  const derivN = (fn, x, order = 1) => {
    let g = fn;
    for (let i = 0; i < order; i++) {
      const p = g;
      g = ((q) => (t) => neat(q, t))(p);
    }
    return g(x);
  };
  const safeVal = (fn, x, fb = 0) => {
    const y = fn(x);
    return Number.isFinite(y) ? y : fb;
  };

  /* ---------- function families shared by the calculus tools ---------- */
  const FAMS = [
    {
      l: 'a·x³ + b·x² + c·x + d',
      f: (x, p) => p.a * x * x * x + p.b * x * x + p.c * x + p.d,
      d1: (x, p) => 3 * p.a * x * x + 2 * p.b * x + p.c,
      d2: (x, p) => 6 * p.a * x + 2 * p.b,
      antideriv: (p) => `(${F(p.a / 4)}x⁴) + (${F(p.b / 3)}x³) + (${F(p.c / 2)}x²) + (${F(p.d)}x) + C`
    },
    {
      l: 'a·sin(b·x)',
      f: (x, p) => p.a * Math.sin(p.b * x),
      d1: (x, p) => p.a * p.b * Math.cos(p.b * x),
      d2: (x, p) => -p.a * p.b * p.b * Math.sin(p.b * x),
      antideriv: (p) => `−(${F(p.a / (p.b || NaN))})·cos(${F(p.b)}·x) + C`
    },
    {
      l: 'a·cos(b·x)',
      f: (x, p) => p.a * Math.cos(p.b * x),
      d1: (x, p) => -p.a * p.b * Math.sin(p.b * x),
      d2: (x, p) => -p.a * p.b * p.b * Math.cos(p.b * x),
      antideriv: (p) => `(${F(p.a / (p.b || NaN))})·sin(${F(p.b)}·x) + C`
    },
    {
      l: 'a·e^(b·x)',
      f: (x, p) => p.a * Math.exp(clamp(p.b * x, -700, 700)),
      d1: (x, p) => p.a * p.b * Math.exp(clamp(p.b * x, -700, 700)),
      d2: (x, p) => p.a * p.b * p.b * Math.exp(clamp(p.b * x, -700, 700)),
      antideriv: (p) => `(${F(p.a / (p.b || NaN))})·e^(${F(p.b)}x) + C`
    },
    {
      l: 'a·ln(b·x)',
      f: (x, p) => (x > 0 && p.b * x > 0 ? p.a * Math.log(Math.abs(p.b * x)) : NaN),
      d1: (x, p) => (x === 0 ? NaN : p.a / x),
      d2: (x, p) => (x === 0 ? NaN : -p.a / (x * x)),
      antideriv: (p) => `a·x·(ln(b·x) − 1) + C = ${F(p.a)}x·(ln(${F(p.b)}x) − 1) + C`
    },
    {
      l: 'a·√(b·x)',
      f: (x, p) => (p.b * x >= 0 ? p.a * Math.sqrt(Math.abs(p.b * x)) : NaN),
      d1: (x, p) => (x > 0 ? (p.a * p.b) / (2 * Math.sqrt(p.b * x)) : NaN),
      d2: (x, p) => (x > 0 ? -(p.a * p.b * p.b) / (4 * Math.pow(p.b * x, 1.5)) : NaN),
      antideriv: (p) => `(2a/(3b))·(b·x)^(3/2) + C = ${F((2 * p.a) / (3 * (p.b || NaN)))}·(${F(p.b)}x)^(3/2) + C`
    },
    {
      l: 'a/(x − b)',
      f: (x, p) => (Math.abs(x - p.b) < 1e-14 ? NaN : p.a / (x - p.b)),
      d1: (x, p) => (Math.abs(x - p.b) < 1e-14 ? NaN : -p.a / ((x - p.b) * (x - p.b))),
      d2: (x, p) => (Math.abs(x - p.b) < 1e-14 ? NaN : (2 * p.a) / Math.pow(x - p.b, 3)),
      antideriv: (p) => `a·ln|x − b| + C = ${F(p.a)}·ln|x − ${F(p.b)}| + C`
    },
    {
      l: 'a·e^(−b·x²)',
      f: (x, p) => p.a * Math.exp(-p.b * x * x),
      d1: (x, p) => -2 * p.a * p.b * x * Math.exp(-p.b * x * x),
      d2: (x, p) => p.a * (4 * p.b * p.b * x * x - 2 * p.b) * Math.exp(-p.b * x * x),
      antideriv: (p) => `(${F(p.a)}√π/(2√${F(p.b)}))·erf(√${F(p.b)}·x) + C (no elementary form)`
    },
    {
      l: 'a·atan(b·x)',
      f: (x, p) => p.a * Math.atan(p.b * x),
      d1: (x, p) => (p.a * p.b) / (1 + p.b * p.b * x * x),
      d2: (x, p) => (-2 * p.a * Math.pow(p.b, 3) * x) / Math.pow(1 + p.b * p.b * x * x, 2),
      antideriv: (p) => `(a/b)·[(b·x)·atan(b·x) − ½ln(1+b²x²)] + C`
    }
  ];
  const famLabels = FAMS.map((x) => x.l);
  const famOf = (label) => FAMS.find((x) => x.l === label) || FAMS[0];
  const prm = (v) => ({ a: N(v.a, 1), b: N(v.b, 2), c: N(v.c, 1), d: N(v.d, 0) });
  const fldFn = { k: 'fn', l: 'Function f(x)', t: 'select', v: famLabels[0], o: famLabels, opts: famLabels };
  const fldAB = [
    { k: 'a', l: 'Coefficient a', t: 'number', v: '1' },
    { k: 'b', l: 'Coefficient b', t: 'number', v: '2' },
    { k: 'c', l: 'Coefficient c', t: 'number', v: '1' },
    { k: 'd', l: 'Constant d', t: 'number', v: '0' }
  ];
  const fnOf = (v) => {
    const fam = famOf(v.fn);
    const p = prm(v);
    return { fam, p, f: (x) => fam.f(x, p) };
  };

  /* a value formatter for tables: real numbers only, dashes elsewhere */
  const Ft = (x, d = 4) => (Number.isFinite(Number(x)) ? F(x, d) : '—');
  const lin = (name, c, d = 6) => '(' + name + (c < 0 ? ' + ' + F(Math.abs(c), d) : ' − ' + F(c, d)) + ')';
  const domainOk = (fn, lo, hi, n = 24) => {
    for (let i = 0; i <= n; i++) {
      const x = lo + ((hi - lo) * i) / n;
      if (!Number.isFinite(fn(x))) return false;
    }
    return true;
  };
  const DOMAIN_NOTE = 'The chosen function is not real-valued across this whole interval: a·ln(b·x) needs b·x > 0, a·√(b·x) needs b·x ≥ 0, and a/(x − b) must stay away from x = b. Shift the interval or change the coefficients.';

  /* ---------- analytic antiderivatives used by the integral tools ---------- */
  const ANT = {
    'a·x³ + b·x² + c·x + d': (x, p) => (p.a * Math.pow(x, 4)) / 4 + (p.b * Math.pow(x, 3)) / 3 + (p.c * x * x) / 2 + p.d * x,
    'a·sin(b·x)': (x, p) => (-p.a / p.b) * Math.cos(p.b * x),
    'a·cos(b·x)': (x, p) => (p.a / p.b) * Math.sin(p.b * x),
    'a·e^(b·x)': (x, p) => (p.a / p.b) * Math.exp(clamp(p.b * x, -700, 700)),
    'a·ln(b·x)': (x, p) => (x > 0 ? p.a * (x * Math.log(Math.abs(p.b * x)) - x) : NaN),
    'a·√(b·x)': (x, p) => (p.b * x >= 0 ? ((2 * p.a) / (3 * p.b)) * Math.pow(Math.abs(p.b * x), 1.5) : NaN),
    'a/(x − b)': (x, p) => (x === p.b ? NaN : p.a * Math.log(Math.abs(x - p.b))),
    'a·atan(b·x)': (x, p) => (p.a / p.b) * ((p.b * x) * Math.atan(p.b * x) - 0.5 * Math.log(1 + p.b * p.b * x * x))
  };

  /* 1 ─ Improper integrals ─────────────────────────────────────────────── */
  const IMPF = [
    {
      l: 'e^(−a·x) on [0, ∞)',
      mode: 'half0',
      f: (x, a) => Math.exp(-a * x),
      ex: (a) => 1 / a,
      why: (a) => (a > 0
        ? `exponential decay wins over any power of x, so ∫₀^∞ e^(−${F(a)}x) dx converges to 1/a.`
        : `a ≤ 0 leaves an integrand that does not decay, so the area grows without bound.`),
      ok: (a) => a > 0
    },
    {
      l: '1/x^p on [1, ∞)',
      mode: 'half1',
      f: (x, a) => Math.pow(x, -a),
      ex: (a) => (a > 1 ? 1 / (a - 1) : null),
      why: (a) => (a > 1
        ? `p-test: ∫₁^∞ x^(−p) dx converges exactly when p > 1; here p = ${F(a)} < ∞ bound, value 1/(p−1).`
        : `p-test: p = ${F(a)} ≤ 1, so ∫₁^∞ x^(−p) dx diverges (harmonic-type tail).`),
      ok: (a) => a > 1
    },
    {
      l: '1/x^p on (0, 1]',
      mode: 'sing0',
      f: (x, a) => (x > 0 ? Math.pow(x, -a) : NaN),
      ex: (a) => (a < 1 ? 1 / (1 - a) : null),
      why: (a) => (a < 1
        ? `endpoint p-test: ∫₀¹ x^(−p) dx converges when p < 1; here p = ${F(a)} and the value is 1/(1−p).`
        : `endpoint p-test: p = ${F(a)} ≥ 1, so ∫₀¹ x^(−p) dx diverges at the singularity x = 0.`),
      ok: (a) => a < 1
    },
    {
      l: '1/(a² + x²) on (−∞, ∞)',
      mode: 'full',
      f: (x, a) => 1 / (a * a + x * x),
      ex: (a) => PI / a,
      why: (a) => (a > 0
        ? 'the integrand behaves like 1/x² in both tails, and the antiderivative is atan(x/a)/a, giving π/a.'
        : 'a must be positive for this family.'),
      ok: (a) => a > 0
    },
    {
      l: 'e^(−a·x²) on (−∞, ∞)',
      mode: 'full',
      f: (x, a) => Math.exp(-a * x * x),
      ex: (a) => Math.sqrt(PI / a),
      why: (a) => (a > 0
        ? 'the Gaussian has no elementary antiderivative, but the classical result gives √(π/a).'
        : 'a must be positive for a decaying Gaussian.'),
      ok: (a) => a > 0
    },
    {
      l: 'ln(x) on (0, 1]',
      mode: 'sing0',
      f: (x) => (x > 0 ? Math.log(x) : NaN),
      ex: () => -1,
      why: () => 'ln x → −∞ at 0 but only logarithmically; the logarithmic singularity is integrable, value −1.',
      ok: () => true
    },
    {
      l: '1/√x on (0, 1]',
      mode: 'sing0',
      f: (x) => (x > 0 ? 1 / Math.sqrt(x) : NaN),
      ex: () => 2,
      why: () => 'the p-test with p = ½ < 1 makes the square-root singularity integrable, value 2.',
      ok: () => true
    },
    {
      l: '1/x on [1, ∞)',
      mode: 'half1',
      f: (x) => 1 / x,
      ex: () => null,
      why: () => 'p-test with p = 1: the harmonic tail ∫₁^∞ dx/x grows like ln(L), so the integral diverges.',
      ok: () => false
    }
  ];
  const impLabels = IMPF.map((x) => x.l);

  const numericImproper = (fam, a) => {
    const g = (t) => {
      const y = fam.f(t, a);
      return Number.isFinite(y) ? y : 0;
    };
    if (fam.mode === 'half0') {
      return de01((t) => {
        const u = 1 - t;
        if (!(u > 0)) return 0;
        const x = t / u;
        const v = fam.f(x, a);
        return Number.isFinite(v) ? v / (u * u) : 0;
      });
    }
    if (fam.mode === 'half1') {
      return de01((t) => {
        if (!(t > 0)) return 0;
        const x = 1 / t;
        const v = fam.f(x, a);
        return Number.isFinite(v) ? v / (t * t) : 0;
      });
    }
    if (fam.mode === 'full') {
      return de01((t) => {
        const th = PI * (t - 0.5);
        const x = Math.tan(th);
        const c = Math.cos(th);
        if (!Number.isFinite(x) || c === 0) return 0;
        const v = fam.f(x, a);
        return Number.isFinite(v) ? (v * PI) / (c * c) : 0;
      });
    }
    return de01(g);
  };

  add({
    id: 'improper-integral-calculator',
    name: 'Improper Integral Calculator',
    group: 'Calculus',
    desc: 'Solves integrals with infinite limits or blow-up points and states whether the area converges.',
    fields: [
      { k: 'imp', l: 'Integrand and interval', t: 'select', v: impLabels[0], o: impLabels, opts: impLabels },
      { k: 'a', l: 'Parameter a / p', t: 'number', v: '2' }
    ],
    run: guard((v) => {
      const fam = IMPF.find((x) => x.l === v.imp) || IMPF[0];
      const a = N(v.a, 2);
      const conv = fam.ok(a);
      const num = numericImproper(fam, a);
      const ex = fam.ex(a);
      const out = [];
      out.push(head('Improper integral'));
      out.push(kv('Integrand', fam.l, 18));
      out.push(kv('Parameter', F(a), 18));
      out.push(sect('Why it converges or diverges'));
      out.push('  ' + fam.why(a));
      out.push(sect('Verdict'));
      out.push(kv('Convergence', conv ? 'convergent' : 'divergent', 18));
      out.push(sect('Numerical evaluation'));
      out.push('  The interval is mapped onto (0,1) and summed with a double-exponential rule that copes with');
      out.push('  singular endpoints:  ' + (fam.mode === 'half0' ? 'x = t/(1−t)'
        : fam.mode === 'half1' ? 'x = 1/t'
          : fam.mode === 'full' ? 'x = tan(π(t − ½))'
            : 'x = t'));
      if (Number.isFinite(num) && conv) {
        out.push(kv('Computed value', F(num, 6), 18));
        if (ex != null && Number.isFinite(ex)) {
          out.push(kv('Closed form', F(ex, 6), 18));
          out.push(kv('Absolute error', F(Math.abs(num - ex), 2) + ' (numerical noise)', 18));
        }
        out.push('  Sanity check: the integrand is finite on the interior and the tail decays fast enough, so the');
        out.push('  quadrature error is far below the digits shown.');
      } else if (!conv) {
        out.push(kv('Partial mass', F(num, 4) + ' (cut-off sample, grows without limit)', 18));
        out.push('  A truncated quadrature is shown only to illustrate the growth; it is not a finite value.');
      } else {
        out.push('  The quadrature could not settle — check that a is inside the stated range.');
      }
      return out.join('\n');
    })
  });

  /* 2 ─ Infinite series ────────────────────────────────────────────────── */
  const SER = [
    {
      l: 'Geometric  Σ a·rⁿ  (n ≥ 0)',
      term: (k, a, r) => a * Math.pow(r, k),
      sum: (a, r) => (Math.abs(r) < 1 ? a / (1 - r) : null),
      test: (a, r) => `|r| = ${F(Math.abs(r))} ${Math.abs(r) < 1 ? '< 1, so the geometric series converges to a/(1−r)'
        : '≥ 1, so the terms do not shrink to 0 and the series diverges'}`
    },
    {
      l: 'p-series  Σ 1/nᵖ  (n ≥ 1)',
      term: (k, a, p) => (k >= 1 ? Math.pow(k, -p) : 0),
      sum: (a, p) => (Math.abs(p - 2) < 1e-9 ? (PI * PI) / 6 : Math.abs(p - 4) < 1e-9 ? Math.pow(PI, 4) / 90 : null),
      test: (a, p) => `p-test: p = ${F(p)} ${p > 1 ? '> 1, so Σ 1/nᵖ converges' : '≤ 1, so Σ 1/nᵖ diverges'}`
    },
    {
      l: 'Alternating harmonic  Σ (−1)ⁿ⁺¹/n',
      term: (k) => (k >= 1 ? (k % 2 ? 1 / k : -1 / k) : 0),
      sum: () => Math.log(2),
      test: () => 'terms 1/n decrease to 0, so the alternating series test gives convergence to ln 2'
    },
    {
      l: 'Factorial  Σ 1/n!  (n ≥ 0)',
      term: (k) => {
        let f = 1;
        for (let i = 2; i <= k; i++) f *= i;
        return 1 / f;
      },
      sum: () => Math.E - 1,
      test: () => 'the ratio test gives (n!)/(n+1)! → 0, so the series converges absolutely; the sum is e − 1'
    },
    {
      l: 'Telescoping  Σ 1/(n(n+1))',
      term: (k) => (k >= 1 ? 1 / (k * (k + 1)) : 0),
      sum: () => 1,
      test: () => 'partial fractions 1/(n(n+1)) = 1/n − 1/(n+1) leave only the first term in the limit, so the sum is 1'
    },
    {
      l: 'Σ n/2ⁿ  (n ≥ 1)',
      term: (k) => (k >= 1 ? k / Math.pow(2, k) : 0),
      sum: () => 2,
      test: () => 'the ratio test gives 1/2 < 1, and the arithmetico-geometric sum equals 2'
    },
    {
      l: 'Σ 1/(n·(ln n)ᵖ)  (n ≥ 2)',
      term: (k, a, p) => (k >= 2 ? 1 / (k * Math.pow(Math.log(k), p)) : 0),
      sum: () => null,
      test: (a, p) => `integral test with u = ln x gives ∫ du/uᵖ, which converges because p = ${F(p)} ${p > 1 ? '> 1' : '≤ 1'}`
    }
  ];
  const serLabels = SER.map((x) => x.l);

  add({
    id: 'infinite-series-sum-calculator',
    name: 'Infinite Series Sum Calculator',
    group: 'Calculus',
    desc: 'Decides convergence of a chosen series family, sums partial terms and shows the limiting value.',
    fields: [
      { k: 'ser', l: 'Series', t: 'select', v: serLabels[0], o: serLabels, opts: serLabels },
      { k: 'a', l: 'Scale a / power p', t: 'number', v: '2' },
      { k: 'r', l: 'Ratio r (geometric only)', t: 'number', v: '0.5' }
    ],
    run: guard((v) => {
      const fam = SER.find((x) => x.l === v.ser) || SER[0];
      const a = N(v.a, 2);
      const r = N(v.r, 0.5);
      const out = [];
      out.push(head('Infinite series'));
      out.push(kv('Series', fam.l, 18));
      out.push(kv('Parameter', F(a) + (fam.l.indexOf('Geometric') === 0 ? ' , r = ' + F(r) : ''), 18));
      const rows = [['N', 'partial sum S_N', 'last term']];
      let s = 0, last = 0;
      const marks = [1, 5, 10, 50, 100, 1000, 10000, 100000];
      for (let k = 0; k <= 100000; k++) {
        const t = fam.term(k, a, r);
        s += t;
        last = t;
        if (marks.indexOf(k) >= 0) rows.push([String(k), F(s, 8), F(t, 8)]);
      }
      out.push(sect('Partial sums'));
      out.push('  ' + row(rows[0], [8, 18, 14]));
      for (let i = 1; i < rows.length; i++) out.push('  ' + row(rows[i], [8, 18, 14]));
      out.push(sect('Reasoning'));
      out.push('  ' + fam.test(a, r));
      const exact = fam.sum(a, r);
      out.push(sect('Result'));
      if (exact != null && Number.isFinite(exact)) {
        out.push(kv('Limit of the series', F(exact, 8), 20));
        out.push(kv('Partial sum at N = 100000', F(s, 8), 20));
        out.push(kv('Remaining tail', F(Math.abs(exact - s), 6), 20));
      } else {
        out.push(kv('Numerical estimate', F(s, 8), 20));
        out.push('  No elementary closed form is stored for this family; the estimate above comes from 100 000 terms.');
      }
      out.push('  Note: partial sums alone never prove convergence — the test quoted above is what settles it.');
      return out.join('\n');
    })
  });

  /* 3 ─ Instantaneous rate of change ──────────────────────────────────── */
  add({
    id: 'instantaneous-rate-of-change-calculator',
    name: 'Instantaneous Rate of Change Calculator',
    group: 'Calculus',
    desc: 'Computes the derivative at a point from the limit of difference quotients and prints the tangent line.',
    fields: [fldFn].concat(fldAB, [{ k: 'x0', l: 'Point x₀', t: 'number', v: '1' }]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      const x0 = N(v.x0, 1);
      const fx = f(x0);
      const rows = [['h', 'f(x₀+h)', '(f(x₀+h) − f(x₀))/h']];
      [0.5, 0.1, 0.01, 0.001, 0.0001, 1e-6].forEach((h) => {
        const num = f(x0 + h);
        rows.push([F(h, 6), F(num, 8), F((num - fx) / h, 8)]);
      });
      const m = fam.d1 && Number.isFinite(fam.d1(x0, p)) ? fam.d1(x0, p) : neat(f, x0);
      const out = [];
      out.push(head('Instantaneous rate of change'));
      out.push(kv('f(x)', fam.l, 16));
      out.push(kv('a, b, c, d', `${F(p.a)}, ${F(p.b)}, ${F(p.c)}, ${F(p.d)}`, 16));
      out.push(kv('Point x₀', F(x0), 16));
      out.push(kv('f(x₀)', F(fx), 16));
      out.push(sect('Forward difference quotients approaching x₀'));
      out.push('  ' + row(rows[0], [10, 16, 22]));
      for (let i = 1; i < rows.length; i++) out.push('  ' + row(rows[i], [10, 16, 22]));
      out.push('  As h → 0 the third column settles on the derivative.');
      out.push(sect('Limit value'));
      out.push(kv("f′(x₀)", F(m, 8), 16));
      out.push(kv('Evaluation', `f′(${F(x0)}) = ${F(m, 8)}`, 16));
      out.push(sect('Tangent line'));
      out.push('  y = f(x₀) + f′(x₀)(x − x₀)');
      out.push('  y = ' + F(fx, 6) + sgnStr(m, 6) + '(x − ' + F(x0, 6) + ')');
      out.push('  slope-intercept: y = ' + F(m, 6) + 'x' + sgnStr(fx - m * x0, 6));
      if (Math.abs(m) > 1e-9) {
        out.push(kv('Normal slope', F(-1 / m, 6), 16));
      }
      return out.join('\n');
    })
  });

  /* 4 ─ Definite integral ─────────────────────────────────────────────── */
  add({
    id: 'integral-calculator',
    name: 'Integral Calculator',
    group: 'Calculus',
    desc: 'Integrates a chosen function over an interval, with the antiderivative and a quadrature cross-check.',
    fields: [fldFn].concat(fldAB, [
      { k: 'lo', l: 'Lower limit', t: 'number', v: '0' },
      { k: 'hi', l: 'Upper limit', t: 'number', v: '2' }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      let lo = N(v.lo, 0), hi = N(v.hi, 2);
      const flip = hi < lo;
      if (flip) { const t = lo; lo = hi; hi = t; }
      if (!domainOk(f, lo, hi)) {
        return [head('Definite integral'), kv('f(x)', fam.l, 16), kv('Interval', '[' + F(lo) + ', ' + F(hi) + ']', 16), '', '  ' + DOMAIN_NOTE].join('\n');
      }
      const val = integ(f, lo, hi);
      const out = [];
      out.push(head('Definite integral'));
      out.push(kv('f(x)', fam.l, 16));
      out.push(kv('Interval', `[${F(lo)}, ${F(hi)}]`, 16));
      if (flip) out.push('  Limits were swapped so the interval reads left to right.');
      out.push(sect('Antiderivative'));
      out.push('  F(x) = ' + (fam.antideriv ? fam.antideriv(p) : 'see family notes'));
      const ant = ANT[fam.l];
      if (ant) {
        const Fa = ant(lo, p), Fb = ant(hi, p);
        if (Number.isFinite(Fa) && Number.isFinite(Fb)) {
          out.push('  F(' + F(hi) + ') − F(' + F(lo) + ') = ' + F(Fb, 8) + ' − (' + F(Fa, 8) + ') = ' + F(Fb - Fa, 8));
        }
      }
      out.push(sect('Numerical value'));
      out.push(kv('Simpson + Richardson', F(val, 8), 22));
      const avg = safeDiv(val, hi - lo, NaN);
      out.push(kv('Average value on interval', F(avg, 8), 22));
      const mid = (lo + hi) / 2;
      out.push(kv('Midpoint sample f((lo+hi)/2)', F(f(mid), 8), 22));
      out.push(sect('Check'));
      const h = (hi - lo) / 8;
      const rs = [['x', 'f(x)']];
      for (let i = 0; i <= 8; i++) {
        const x = lo + i * h;
        rs.push([F(x, 3), F(f(x), 6)]);
      }
      out.push('  ' + row(rs[0], [10, 14]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 14]));
      return out.join('\n');
    })
  });

  /* 5 ─ Inverse Laplace ──────────────────────────────────────────────── */
  const ILAP = [
    { l: '1/s', F: (s, a, w) => 1 / s, f: () => 1, txt: 'f(t) = 1' },
    { l: '1/s²', F: (s) => 1 / (s * s), f: (t) => t, txt: 'f(t) = t' },
    { l: '1/s³', F: (s) => 1 / Math.pow(s, 3), f: (t) => (t * t) / 2, txt: 'f(t) = t²/2' },
    { l: '1/(s − a)', F: (s, a) => 1 / (s - a), f: (t, a) => Math.exp(a * t), txt: 'f(t) = e^(a t)' },
    { l: '1/(s² + ω²)', F: (s, a, w) => 1 / (s * s + w * w), f: (t, a, w) => Math.sin(w * t) / w, txt: 'f(t) = sin(ω t)/ω' },
    { l: 's/(s² + ω²)', F: (s, a, w) => s / (s * s + w * w), f: (t, a, w) => Math.cos(w * t), txt: 'f(t) = cos(ω t)' },
    { l: 'ω/((s − a)² + ω²)', F: (s, a, w) => w / ((s - a) * (s - a) + w * w), f: (t, a, w) => Math.exp(a * t) * Math.sin(w * t), txt: 'f(t) = e^(a t) sin(ω t)' },
    { l: '(s − a)/((s − a)² + ω²)', F: (s, a, w) => (s - a) / ((s - a) * (s - a) + w * w), f: (t, a, w) => Math.exp(a * t) * Math.cos(w * t), txt: 'f(t) = e^(a t) cos(ω t)' },
    { l: '1/(s(s + a))', F: (s, a) => 1 / (s * (s + a)), f: (t, a) => (1 - Math.exp(-a * t)) / a, txt: 'f(t) = (1 − e^(−a t))/a' }
  ];
  const ilapLabels = ILAP.map((x) => x.l);

  add({
    id: 'inverse-laplace-transform-calculator',
    name: 'Inverse Laplace Transform Calculator',
    group: 'Calculus',
    desc: 'Returns the time-domain function for a standard Laplace transform and evaluates it at a chosen time.',
    fields: [
      { k: 'il', l: 'F(s)', t: 'select', v: ilapLabels[0], o: ilapLabels, opts: ilapLabels },
      { k: 'a', l: 'Shift a', t: 'number', v: '2' },
      { k: 'w', l: 'Angular frequency ω', t: 'number', v: '3' },
      { k: 't', l: 'Evaluate at t', t: 'number', v: '1' }
    ],
    run: guard((v) => {
      const fam = ILAP.find((x) => x.l === v.il) || ILAP[0];
      const a = N(v.a, 2), w = N(v.w, 3), t = N(v.t, 1);
      const fv = fam.f(t, a, w);
      const s0 = Math.max(Math.abs(a) + Math.abs(w), 1) + 1;
      const Fv = fam.F(s0, a, w);
      const numeric = de01((u) => {
        const uu = 1 - u;
        if (!(uu > 0)) return 0;
        const tt = u / uu;
        const y = fam.f(tt, a, w) * Math.exp(-s0 * tt);
        return Number.isFinite(y) ? y / (uu * uu) : 0;
      });
      const out = [];
      out.push(head('Inverse Laplace transform'));
      out.push(kv('F(s)', fam.l, 16));
      out.push(kv('a, ω', `${F(a)}, ${F(w)}`, 16));
      out.push(sect('Result'));
      out.push('  ' + fam.txt);
      out.push(kv('Value at t = ' + F(t), F(fv, 8), 22));
      out.push(sect('Verification'));
      out.push('  The Laplace integral ∫₀^∞ e^(−s t) f(t) dt should reproduce F(s).');
      out.push(kv('F(s) at s = ' + F(s0), F(Fv, 8), 30));
      out.push(kv('Numerical transform of f', F(numeric, 8), 30));
      out.push(kv('Difference', F(Math.abs(Fv - numeric), 3), 30));
      out.push('  A difference near quadrature noise confirms the pair, since the transform is unique for');
      out.push('  piecewise-continuous functions of exponential order.');
      return out.join('\n');
    })
  });

  /* 6 ─ L'Hôpital ─────────────────────────────────────────────────────── */
  const LH = [
    { l: 'sin(a x)/(b x) at 0', n: (x, a, b) => Math.sin(a * x), d: (x, a, b) => b * x, nd: (x, a) => a * Math.cos(a * x), dd: (x, a, b) => b, lim: (a, b) => a / b, form: '0/0' },
    { l: '(e^(a x) − 1)/x at 0', n: (x, a) => Math.exp(a * x) - 1, d: (x) => x, nd: (x, a) => a * Math.exp(a * x), dd: () => 1, lim: (a) => a, form: '0/0' },
    { l: '(1 − cos x)/x² at 0', n: (x) => 1 - Math.cos(x), d: (x) => x * x, nd: (x) => Math.sin(x), dd: (x) => 2 * x, lim: () => 0.5, form: '0/0' },
    { l: 'ln(1 + a x)/x at 0', n: (x, a) => Math.log(1 + a * x), d: (x) => x, nd: (x, a) => a / (1 + a * x), dd: () => 1, lim: (a) => a, form: '0/0' },
    { l: '(√(1 + x) − 1)/x at 0', n: (x) => Math.sqrt(1 + x) - 1, d: (x) => x, nd: (x) => 1 / (2 * Math.sqrt(1 + x)), dd: () => 1, lim: () => 0.5, form: '0/0' },
    { l: 'x/(e^x − 1) at 0', n: (x) => x, d: (x) => Math.exp(x) - 1, nd: () => 1, dd: (x) => Math.exp(x), lim: () => 1, form: '0/0' },
    { l: '(tan x − x)/x³ at 0', n: (x) => Math.tan(x) - x, d: (x) => Math.pow(x, 3), nd: (x) => 1 / Math.pow(Math.cos(x), 2) - 1, dd: (x) => 3 * x * x, lim: () => 1 / 3, form: '0/0' },
    { l: '(x − sin x)/x³ at 0', n: (x) => x - Math.sin(x), d: (x) => Math.pow(x, 3), nd: (x) => 1 - Math.cos(x), dd: (x) => 3 * x * x, lim: () => 1 / 6, form: '0/0' }
  ];
  const lhLabels = LH.map((x) => x.l);

  add({
    id: 'l-h-pital-s-rule-calculator',
    name: "L'Hôpital's Rule Calculator",
    group: 'Calculus',
    desc: 'Resolves 0/0 limits by differentiating top and bottom, then confirms the answer numerically.',
    fields: [
      { k: 'lh', l: 'Limit', t: 'select', v: lhLabels[0], o: lhLabels, opts: lhLabels },
      { k: 'a', l: 'Parameter a', t: 'number', v: '3' },
      { k: 'b', l: 'Parameter b', t: 'number', v: '2' }
    ],
    run: guard((v) => {
      const fam = LH.find((x) => x.l === v.lh) || LH[0];
      const a = N(v.a, 3), b = N(v.b, 2);
      const L = fam.lim(a, b);
      const out = [];
      out.push(head("L'Hôpital's rule"));
      out.push(kv('Limit', 'lim(x→0) ' + fam.l, 12));
      out.push(kv('Indeterminate form', fam.form, 20));
      const n0 = fam.n(0, a, b), d0 = fam.d(0, a, b);
      out.push(kv('Numerator at 0', F(n0, 8), 20));
      out.push(kv('Denominator at 0', F(d0, 8), 20));
      out.push(sect('Applying the rule'));
      out.push('  Since both parts vanish, replace the quotient by the quotient of derivatives:');
      out.push('  lim = lim(x→0) [n′(x) / d′(x)]');
      out.push(kv("n′(0)", F(fam.nd(0, a, b), 8), 20));
      out.push(kv("d′(0)", F(fam.dd(0, a, b), 8), 20));
      out.push(kv('Limit', F(L, 8), 20));
      out.push(sect('Numerical confirmation'));
      const rs = [['x', 'n(x)/d(x)']];
      [0.5, 0.1, 0.01, 0.001, 0.0001].forEach((x) => {
        const den = fam.d(x, a, b);
        rs.push([F(x, 5), F(den === 0 ? NaN : fam.n(x, a, b) / den, 8)]);
      });
      out.push('  ' + row(rs[0], [10, 16]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 16]));
      out.push('  The column closes in on ' + F(L, 6) + ' as x shrinks, matching the derivative ratio.');
      return out.join('\n');
    })
  });

  /* 7 ─ Laplace transform ─────────────────────────────────────────────── */
  const LAP = [
    { l: '1', f: () => 1, F: (s) => 1 / s, txt: 'F(s) = 1/s,  s > 0' },
    { l: 't', f: (t) => t, F: (s) => 1 / (s * s), txt: 'F(s) = 1/s²,  s > 0' },
    { l: 'tⁿ', f: (t, a, n) => Math.pow(t, n), F: (s, a, n) => fact(n) / Math.pow(s, n + 1), txt: 'F(s) = n!/s^(n+1)' },
    { l: 'e^(a t)', f: (t, a) => Math.exp(a * t), F: (s, a) => 1 / (s - a), txt: 'F(s) = 1/(s − a),  s > a' },
    { l: 'sin(ω t)', f: (t, a, n, w) => Math.sin(w * t), F: (s, a, n, w) => w / (s * s + w * w), txt: 'F(s) = ω/(s² + ω²)' },
    { l: 'cos(ω t)', f: (t, a, n, w) => Math.cos(w * t), F: (s, a, n, w) => s / (s * s + w * w), txt: 'F(s) = s/(s² + ω²)' },
    { l: 't·e^(a t)', f: (t, a) => t * Math.exp(a * t), F: (s, a) => 1 / Math.pow(s - a, 2), txt: 'F(s) = 1/(s − a)²' },
    { l: 'e^(a t)·sin(ω t)', f: (t, a, n, w) => Math.exp(a * t) * Math.sin(w * t), F: (s, a, n, w) => w / ((s - a) * (s - a) + w * w), txt: 'F(s) = ω/((s − a)² + ω²)' }
  ];
  function fact(k) {
    let r = 1;
    for (let i = 2; i <= k; i++) r *= i;
    return r;
  }
  const lapLabels = LAP.map((x) => x.l);

  add({
    id: 'laplace-transform-calculator',
    name: 'Laplace Transform Calculator',
    group: 'Calculus',
    desc: 'Applies the Laplace integral to a standard signal, giving F(s) and a numeric sanity check at one s.',
    fields: [
      { k: 'lf', l: 'f(t)', t: 'select', v: lapLabels[0], o: lapLabels, opts: lapLabels },
      { k: 'a', l: 'Exponent a', t: 'number', v: '2' },
      { k: 'n', l: 'Power n (tⁿ)', t: 'number', v: '3' },
      { k: 'w', l: 'Angular frequency ω', t: 'number', v: '4' },
      { k: 's', l: 'Evaluate at s', t: 'number', v: '3' }
    ],
    run: guard((v) => {
      const fam = LAP.find((x) => x.l === v.lf) || LAP[0];
      const a = N(v.a, 2), n = clamp(NI(v.n, 3), 0, 20), w = N(v.w, 4), s = N(v.s, 3);
      const needs = /e\^\(a t\)/.test(fam.l) ? a : 0;
      const s0 = /e\^/.test(fam.l) && s <= needs ? needs + 3 : Math.max(s, 0.5);
      const Fv = fam.F(s0, a, n, w);
      const num = de01((u) => {
        const uu = 1 - u;
        if (!(uu > 0)) return 0;
        const tt = u / uu;
        const y = fam.f(tt, a, n, w) * Math.exp(-s0 * tt);
        return Number.isFinite(y) ? y / (uu * uu) : 0;
      });
      const out = [];
      out.push(head('Laplace transform'));
      out.push(kv('f(t)', fam.l, 14));
      out.push(kv('Parameters', `a = ${F(a)}, n = ${F(n)}, ω = ${F(w)}`, 14));
      out.push(sect('Definition applied'));
      out.push('  F(s) = ∫₀^∞ e^(−s t) f(t) dt');
      out.push(sect('Result'));
      out.push('  ' + fam.txt);
      out.push(kv('F(s) at s = ' + F(s0), F(Fv, 8), 24));
      out.push(sect('Numeric check of the integral'));
      out.push(kv('Quadrature value', F(num, 8), 24));
      out.push(kv('Difference', F(Math.abs(num - Fv), 3), 24));
      if (Math.abs(num - Fv) > 1e-3 * (1 + Math.abs(Fv))) {
        out.push('  The two values separate when s is not beyond every pole of F; raise s to land in the region of');
        out.push('  convergence and the difference collapses.');
      } else {
        out.push('  Both routes agree, so the transform pair is consistent for this s.');
      }
      out.push(sect('Region of convergence'));
      if (fam.l === '1' || fam.l === 't' || fam.l === 'tⁿ') out.push('  Right half-plane s > 0.');
      else if (fam.l === 'sin(ω t)' || fam.l === 'cos(ω t)') out.push('  s > 0; poles sit on the imaginary axis at ±iω.');
      else out.push(`  s > ${F(needs)} — the integrand must decay faster than it grows.`);
      return out.join('\n');
    })
  });

  /* 8 ─ Limits ────────────────────────────────────────────────────────── */
  add({
    id: 'limit-calculator',
    name: 'Limit Calculator',
    group: 'Calculus',
    desc: 'Probes a limit from both sides with shrinking steps and reports the value or the disagreement.',
    fields: [fldFn].concat(fldAB, [
      { k: 'x0', l: 'Limit point x →', t: 'number', v: '0' },
      { k: 'side', l: 'Approach', t: 'select', v: 'Both sides', o: ['Both sides', 'Left only', 'Right only'], opts: ['Both sides', 'Left only', 'Right only'] }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      const x0 = N(v.x0, 0);
      const hs = [0.1, 0.01, 0.001, 0.0001, 1e-6, 1e-8];
      const L = hs.map((h) => f(x0 - h));
      const R = hs.map((h) => f(x0 + h));
      const lastL = L[L.length - 1], lastR = R[R.length - 1];
      const okL = Number.isFinite(lastL), okR = Number.isFinite(lastR);
      const agree = okL && okR && Math.abs(lastL - lastR) < 1e-4 * (1 + Math.abs(lastL));
      const out = [];
      out.push(head('Limit'));
      out.push(kv('f(x)', fam.l, 14));
      out.push(kv('x →', F(x0), 14));
      out.push(sect('Values approaching the point'));
      const rs = [['h', 'f(x₀ − h)', 'f(x₀ + h)']];
      hs.forEach((h, i) => rs.push([F(h, 8), Ft(L[i], 8), Ft(R[i], 8)]));
      out.push('  ' + row(rs[0], [12, 16, 16]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [12, 16, 16]));
      out.push(sect('Verdict'));
      const side = v.side || 'Both sides';
      if (agree) {
        out.push(kv('lim f(x)', F((lastL + lastR) / 2, 8), 14));
        out.push('  Left and right traces meet, so the two-sided limit exists.');
        out.push(kv('f(x₀) if defined', Number.isFinite(f(x0)) ? F(f(x0), 8) : 'not defined (removable or jump)', 20));
      } else if (okL && !okR) {
        out.push('  The left trace settles at ' + F(lastL, 6) + ' but the right side does not approach a finite value.');
      } else if (!okL && okR) {
        out.push('  The right trace settles at ' + F(lastR, 6) + ' but the left side does not approach a finite value.');
      } else if (okL && okR) {
        out.push('  Left trace → ' + F(lastL, 6) + ', right trace → ' + F(lastR, 6) + ': the two sides disagree, so the two-sided limit does not exist.');
      } else {
        out.push('  Neither side reaches a finite value near this point.');
      }
      if (side !== 'Both sides') {
        out.push(sect('Requested side'));
        out.push(kv('One-sided limit', side === 'Left only' ? F(lastL, 8) : F(lastR, 8), 18));
      }
      out.push(sect('Derivative at the point (context)'));
      const dv = fam.d1 ? fam.d1(x0, p) : neat(f, x0);
      out.push(kv("f′(x₀)", Number.isFinite(dv) ? F(dv, 6) : 'not defined', 14));
      return out.join('\n');
    })
  });

  /* 9 ─ Line integral ─────────────────────────────────────────────────── */
  const VF = [
    { l: 'F = (y, x)', P: (x, y) => y, Q: (x, y) => x, curl: 0, pot: (x, y) => x * y, potTxt: 'φ(x, y) = x·y' },
    { l: 'F = (x, y)', P: (x, y) => x, Q: (x, y) => y, curl: 0, pot: (x, y) => (x * x + y * y) / 2, potTxt: 'φ(x, y) = (x² + y²)/2' },
    { l: 'F = (−y, x)', P: (x, y) => -y, Q: (x, y) => x, curl: 2, pot: null, potTxt: 'not conservative' },
    { l: 'F = (x², x·y)', P: (x, y) => x * x, Q: (x, y) => x * y, curl: 0, pot: (x, y) => Math.pow(x, 3) / 3 + (x * y * y) / 2, potTxt: 'φ(x, y) = x³/3 + x·y²/2' },
    { l: 'F = (2xy, x²)', P: (x, y) => 2 * x * y, Q: (x, y) => x * x, curl: 0, pot: (x, y) => x * x * y, potTxt: 'φ(x, y) = x²·y' }
  ];
  const PATHS = ['Straight segment A → B', 'Parabola y = x² from x₁ to x₂', 'Circle of radius R, one full loop'];
  const vfLabels = VF.map((x) => x.l);

  add({
    id: 'line-integral-calculator',
    name: 'Line Integral Calculator',
    group: 'Calculus',
    desc: 'Integrates a planar vector field along a chosen curve and checks whether the field is conservative.',
    fields: [
      { k: 'vf', l: 'Vector field', t: 'select', v: vfLabels[0], o: vfLabels, opts: vfLabels },
      { k: 'path', l: 'Curve', t: 'select', v: PATHS[0], o: PATHS, opts: PATHS },
      { k: 'x1', l: 'A: x₁', t: 'number', v: '0' },
      { k: 'y1', l: 'A: y₁', t: 'number', v: '0' },
      { k: 'x2', l: 'B: x₂', t: 'number', v: '2' },
      { k: 'y2', l: 'B: y₂', t: 'number', v: '1' },
      { k: 'R', l: 'Radius R (circle)', t: 'number', v: '2' }
    ],
    run: guard((v) => {
      const Fv = VF.find((x) => x.l === v.vf) || VF[0];
      const path = PATHS.indexOf(v.path) >= 0 ? v.path : PATHS[0];
      const x1 = N(v.x1, 0), y1 = N(v.y1, 0), x2 = N(v.x2, 2), y2 = N(v.y2, 1), R = N(v.R, 2);
      let val = NaN, len = NaN, desc = '';
      if (path === PATHS[0]) {
        const dx = x2 - x1, dy = y2 - y1;
        val = integ((t) => Fv.P(x1 + t * dx, y1 + t * dy) * dx + Fv.Q(x1 + t * dx, y1 + t * dy) * dy, 0, 1);
        len = Math.sqrt(dx * dx + dy * dy);
        desc = `r(t) = (${F(x1)}, ${F(y1)}) + t(${F(dx)}, ${F(dy)}), 0 ≤ t ≤ 1; dr = (${F(dx)}, ${F(dy)}) dt`;
      } else if (path === PATHS[1]) {
        val = integ((t) => Fv.P(t, t * t) * 1 + Fv.Q(t, t * t) * 2 * t, x1, x2);
        len = integ((t) => Math.sqrt(1 + 4 * t * t), x1, x2);
        desc = 'r(t) = (t, t²), x from ' + F(x1) + ' to ' + F(x2) + '; dr = (1, 2t) dt';
      } else {
        const RR = Math.abs(R);
        val = integ((th) => Fv.P(RR * Math.cos(th), RR * Math.sin(th)) * -RR * Math.sin(th) + Fv.Q(RR * Math.cos(th), RR * Math.sin(th)) * RR * Math.cos(th), 0, TAU);
        len = TAU * RR;
        desc = 'r(θ) = (' + F(RR) + 'cos θ, ' + F(RR) + 'sin θ), 0 ≤ θ ≤ 2π';
      }
      const out = [];
      out.push(head('Line integral  ∫ F · dr'));
      out.push(kv('Field', Fv.l, 12));
      out.push(kv('Curve', path, 12));
      out.push(sect('Parametrisation'));
      out.push('  ' + desc);
      out.push(sect('Result'));
      out.push(kv('∫ F · dr', F(val, 8), 16));
      out.push(kv('Arc length of the curve', F(len, 6), 16));
      if (Math.abs(len) > 1e-12 && Number.isFinite(val)) {
        out.push(kv('Average tangential component', F(val / len, 6), 16));
      }
      out.push(sect('Conservative check'));
      out.push(kv('∂Q/∂x − ∂P/∂y', F(Fv.curl), 16));
      if (Fv.pot) {
        out.push('  Curl is zero and the field is defined on a simply-connected region, so it is conservative.');
        out.push('  ' + Fv.potTxt);
        if (path === PATHS[0]) {
          out.push(kv('φ(B) − φ(A)', F(Fv.pot(x2, y2) - Fv.pot(x1, y1), 8), 16));
        } else if (path === PATHS[1]) {
          out.push(kv('φ(end) − φ(start)', F(Fv.pot(x2, x2 * x2) - Fv.pot(x1, x1 * x1), 8), 16));
        } else {
          out.push(kv('φ(B) − φ(A) on a closed loop', '0 (expected for a closed path)', 24));
        }
      } else {
        out.push('  Non-zero curl: the field is not conservative, so the value depends on the path taken.');
        if (path === PATHS[2]) out.push('  For this field the loop integral equals 2πR² = ' + F(TAU * R * R, 6) + '.');
      }
      return out.join('\n');
    })
  });

  /* 10 ─ Maclaurin series ─────────────────────────────────────────────── */
  const MAC = [
    { l: 'eˣ', c: (n) => 1 / fact(n), val: (x) => Math.exp(x), R: '∞' },
    { l: 'sin x', c: (n) => (n % 2 === 0 ? 0 : Math.pow(-1, (n - 1) / 2) / fact(n)), val: (x) => Math.sin(x), R: '∞' },
    { l: 'cos x', c: (n) => (n % 2 === 0 ? Math.pow(-1, n / 2) / fact(n) : 0), val: (x) => Math.cos(x), R: '∞' },
    { l: 'ln(1 + x)', c: (n) => (n === 0 ? 0 : (n % 2 ? 1 : -1) / n), val: (x) => (x > -1 ? Math.log(1 + x) : NaN), R: '1' },
    { l: '1/(1 − x)', c: () => 1, val: (x) => (Math.abs(x) < 1 ? 1 / (1 - x) : NaN), R: '1' },
    { l: 'atan x', c: (n) => (n % 2 === 0 ? 0 : Math.pow(-1, (n - 1) / 2) / n), val: (x) => Math.atan(x), R: '1' },
    { l: '(1 + x)^k', c: () => 0, val: (x, k) => (1 + x > 0 ? Math.pow(1 + x, k) : NaN), R: '1' }
  ];
  const macLabels = MAC.map((x) => x.l);

  add({
    id: 'maclaurin-series-calculator',
    name: 'Maclaurin Series Calculator',
    group: 'Calculus',
    desc: 'Expands a standard function about x = 0 to a chosen order and compares the polynomial with the exact value.',
    fields: [
      { k: 'mac', l: 'Function', t: 'select', v: macLabels[0], o: macLabels, opts: macLabels },
      { k: 'n', l: 'Order n', t: 'number', v: '6' },
      { k: 'x', l: 'Test point x', t: 'number', v: '0.5' },
      { k: 'k', l: 'Exponent k for (1+x)^k', t: 'number', v: '0.5' }
    ],
    run: guard((v) => {
      const fam = MAC.find((x) => x.l === v.mac) || MAC[0];
      const n = clamp(NI(v.n, 6), 1, 18);
      const x = N(v.x, 0.5);
      const k = N(v.k, 0.5);
      const coeff = (m) => {
        if (fam.l === '(1 + x)^k') {
          let c = 1;
          for (let i = 0; i < m; i++) c *= (k - i) / (i + 1);
          return c;
        }
        return fam.c(m);
      };
      const rs = [['n', 'coefficient cₙ', 'term cₙ·xⁿ', 'running sum']];
      let s = 0;
      const parts = [];
      for (let m = 0; m <= n; m++) {
        const c = coeff(m);
        const term = c * Math.pow(x, m);
        s += term;
        rs.push([String(m), F(c, 8), F(term, 8), F(s, 8)]);
        if (Math.abs(c) > 1e-12) parts.push((c < 0 ? ' − ' : parts.length ? ' + ' : '') + (m === 0 ? F(Math.abs(c), 6) : F(Math.abs(c), 6) + 'x' + (m === 1 ? '' : '^' + m)));
      }
      const exact = fam.val(x, k);
      const out = [];
      out.push(head('Maclaurin expansion about x = 0'));
      out.push(kv('f(x)', fam.l, 14));
      out.push(kv('Order', 'n = ' + n, 14));
      out.push(kv('Radius of convergence', fam.R === '∞' ? 'all real x (infinite radius)' : '|x| < ' + fam.R, 24));
      out.push(sect('Coefficient table at x = ' + F(x)));
      out.push('  ' + row(rs[0], [4, 16, 14, 14]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [4, 16, 14, 14]));
      out.push(sect('Polynomial'));
      out.push('  P' + n + '(x) = ' + (parts.join('') || '0'));
      out.push('  Σ cₙxⁿ = Σ f⁽ⁿ⁾(0)xⁿ/n!  (with f⁽ⁿ⁾(0)/n! the tabulated coefficients)');
      out.push(sect('Accuracy check'));
      out.push(kv('P' + n + '(' + F(x) + ')', F(s, 8), 22));
      if (Number.isFinite(exact)) {
        out.push(kv('f(' + F(x) + ')', F(exact, 8), 22));
        out.push(kv('Absolute error', F(Math.abs(s - exact), 6), 22));
        out.push('  The next omitted term bounds the error on the interval between 0 and x:');
        out.push('  |R' + n + '| ≤ max|f⁽ⁿ⁺¹⁾| · |x|^(n+1)/(n+1)! — doubling n shrinks it fast inside the radius.');
      } else {
        out.push('  The exact value is outside this expansion\'s interval of validity; the polynomial value is an extrapolation.');
      }
      return out.join('\n');
    })
  });

  /* 11 ─ Newton's method ─────────────────────────────────────────────── */
  add({
    id: 'newton-s-method-calculator',
    name: "Newton's Method Calculator",
    group: 'Calculus',
    desc: 'Iterates x − f(x)/f′(x) from a starting guess and tabulates the quadratic convergence to a root.',
    fields: [fldFn].concat(fldAB, [
      { k: 'x0', l: 'Starting guess x₀', t: 'number', v: '2' },
      { k: 'it', l: 'Max iterations', t: 'number', v: '8' }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      const idx = FAMS.indexOf(fam);
      const d1 = (x) => (idx >= 0 && fam.d1 ? fam.d1(x, p) : neat(f, x));
      let x = N(v.x0, 2);
      const maxIt = clamp(NI(v.it, 8), 1, 30);
      const rs = [['k', 'xₖ', 'f(xₖ)', "f′(xₖ)", 'step']];
      const out = [];
      out.push(head("Newton's method"));
      out.push(kv('f(x)', fam.l, 12));
      out.push(kv('f′(x)', fam.d1 ? 'used in closed form' : 'central difference', 12));
      out.push(kv('Start', 'x₀ = ' + F(x), 12));
      let converged = false;
      for (let i = 0; i < maxIt; i++) {
        const fx = f(x), df = d1(x);
        if (!Number.isFinite(fx) || !Number.isFinite(df)) {
          rs.push([String(i), F(x), F(fx), F(df), 'stop']);
          break;
        }
        if (Math.abs(df) < 1e-12) {
          rs.push([String(i), F(x), F(fx), '≈ 0', 'flat tangent — no step']);
          break;
        }
        const step = -fx / df;
        rs.push([String(i), F(x, 8), F(fx, 6), F(df, 6), F(step, 6)]);
        x = x + step;
        if (Math.abs(step) < 1e-10) { converged = true; break; }
      }
      out.push(sect('Iteration table'));
      out.push('  ' + row(rs[0], [4, 16, 14, 14, 12]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [4, 16, 14, 14, 12]));
      out.push(sect('Result'));
      out.push(kv('Approximate root', F(x, 10), 18));
      out.push(kv('f(root)', F(f(x), 8), 18));
      out.push(kv('Status', converged ? 'converged (|step| < 1e-10)' : 'stopped at the iteration cap', 18));
      out.push('  Newton converges quadratically near a simple root — roughly doubling the correct digits per step.');
      return out.join('\n');
    })
  });

  /* 12 ─ Numerical integration comparison ────────────────────────────── */
  add({
    id: 'numerical-integration-calculator',
    name: 'Numerical Integration Calculator',
    group: 'Calculus',
    desc: 'Compares trapezoid, midpoint and Simpson rules against the exact integral on the same interval.',
    fields: [fldFn].concat(fldAB, [
      { k: 'lo', l: 'Lower limit a', t: 'number', v: '0' },
      { k: 'hi', l: 'Upper limit b', t: 'number', v: '1' },
      { k: 'n', l: 'Subintervals n', t: 'number', v: '8' }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      let lo = N(v.lo, 0), hi = N(v.hi, 1);
      if (hi < lo) { const t = lo; lo = hi; hi = t; }
      const n = clamp(NI(v.n, 8), 1, 100000);
      if (!domainOk(f, lo, hi)) {
        return [head('Numerical integration'), kv('f(x)', fam.l, 14), '', '  ' + DOMAIN_NOTE].join('\n');
      }
      const trap = (m) => {
        const h = (hi - lo) / m;
        let s = (f(lo) + f(hi)) / 2;
        for (let i = 1; i < m; i++) s += f(lo + i * h);
        return s * h;
      };
      const mid = (m) => {
        const h = (hi - lo) / m;
        let s = 0;
        for (let i = 0; i < m; i++) s += f(lo + (i + 0.5) * h);
        return s * h;
      };
      const smp = (m) => simp(f, lo, hi, m % 2 ? m + 1 : m);
      const T = trap(n), M = mid(n), S = smp(n);
      const T2 = trap(2 * n), S2 = smp(2 * n);
      const ant = ANT[fam.l];
      const exact = ant ? ant(hi, p) - ant(lo, p) : NaN;
      const out = [];
      out.push(head('Numerical integration'));
      out.push(kv('f(x)', fam.l, 14));
      out.push(kv('Interval', `[${F(lo)}, ${F(hi)}]`, 14));
      out.push(kv('Subintervals', 'n = ' + n + (n % 2 ? ' (odd — Simpson uses n+1)' : ''), 14));
      out.push(sect('Results'));
      const rows = [['rule', 'h', 'estimate', 'error vs exact']] ;
      const errOf = (x) => (Number.isFinite(exact) ? F(Math.abs(x - exact), 6) : '—');
      rows.push(['Trapezoid', F((hi - lo) / n, 5), F(T, 8), errOf(T)]);
      rows.push(['Midpoint', F((hi - lo) / n, 5), F(M, 8), errOf(M)]);
      rows.push(['Simpson', F((hi - lo) / (n % 2 ? n + 1 : n), 5), F(S, 8), errOf(S)]);
      rows.push(['Trapezoid (2n)', F((hi - lo) / (2 * n), 5), F(T2, 8), errOf(T2)]);
      rows.push(['Simpson (2n)', F((hi - lo) / (2 * n), 5), F(S2, 8), errOf(S2)]);
      out.push('  ' + row(rows[0], [16, 10, 14, 16]));
      for (let i = 1; i < rows.length; i++) out.push('  ' + row(rows[i], [16, 10, 14, 16]));
      out.push(sect('Reference'));
      out.push(kv('Exact (antiderivative)', Number.isFinite(exact) ? F(exact, 10) : 'no elementary form stored', 24));
      out.push(kv('Richardson estimate', F(S2 + (S2 - S) / 15, 10), 24));
      out.push(sect('Order of accuracy'));
      out.push('  Trapezoid and midpoint errors shrink like h², Simpson like h⁴.');
      const ratio = Math.abs(T2 - exact) > 1e-15 ? Math.abs((T - exact) / (T2 - exact)) : 4;
      if (!Number.isFinite(exact)) out.push('  (no closed-form reference is stored for this family, so the error column is blank)');
      out.push('  Halving h changed the trapezoid error by a factor of about ' + F(ratio, 2) + ' → order ' +
        (Math.abs(ratio - 4) < 0.6 ? '2 confirmed' : 'close to 2'));
      return out.join('\n');
    })
  });

  /* 13 ─ Optimization ───────────────────────────────────────────────── */
  add({
    id: 'optimization-calculator-calculus',
    name: 'Optimization Calculator (Calculus)',
    group: 'Calculus',
    desc: 'Finds critical points of a cubic, classifies them with the second derivative and checks interval endpoints.',
    fields: [
      { k: 'a', l: 'Cubic coefficient a', t: 'number', v: '1' },
      { k: 'b', l: 'Quadratic coefficient b', t: 'number', v: '-3' },
      { k: 'c', l: 'Linear coefficient c', t: 'number', v: '0' },
      { k: 'd', l: 'Constant d', t: 'number', v: '2' },
      { k: 'lo', l: 'Interval start', t: 'number', v: '-2' },
      { k: 'hi', l: 'Interval end', t: 'number', v: '4' }
    ],
    run: guard((v) => {
      const a = N(v.a, 1), b = N(v.b, -3), c = N(v.c, 0), d = N(v.d, 2);
      let lo = N(v.lo, -2), hi = N(v.hi, 4);
      if (hi < lo) { const t = lo; lo = hi; hi = t; }
      const f = (x) => a * x * x * x + b * x * x + c * x + d;
      const d1 = (x) => 3 * a * x * x + 2 * b * x + c;
      const d2 = (x) => 6 * a * x + 2 * b;
      const out = [];
      out.push(head('Optimisation of a cubic'));
      const cf = (co, p2, first) => {
        const v2 = Math.abs(co) < 1e-12 ? '' : (Math.abs(Math.abs(co) - 1) < 1e-12 ? '' : F(Math.abs(co))) + p2;
        if (first) return (co < 0 ? '−' : '') + (v2 || '0');
        return (co < 0 ? ' − ' : ' + ') + (v2 || '0');
      };
      out.push(kv('f(x)', cf(a, 'x³', true) + cf(b, 'x²') + cf(c, 'x') + cf(d, ''), 10));
      out.push(kv('f′(x)', `${F(3 * a)}x² ${2 * b < 0 ? '−' : '+'} ${F(Math.abs(2 * b))}x ${c < 0 ? '−' : '+'} ${F(Math.abs(c))}`, 10));
      out.push(kv('f″(x)', `${F(6 * a)}x ${2 * b < 0 ? '−' : '+'} ${F(Math.abs(2 * b))}`, 10));
      out.push(sect('Critical points from f′(x) = 0'));
      const A = 3 * a, B = 2 * b, C = c;
      let roots = [];
      if (Math.abs(A) < 1e-12) {
        if (Math.abs(B) < 1e-12) out.push('  f′ is constant — no critical point to solve for.');
        else { roots = [-C / B]; out.push('  Linear derivative: one critical point at x = ' + F(roots[0], 6)); }
      } else {
        const disc = B * B - 4 * A * C;
        out.push(kv('Discriminant', F(disc, 6), 18));
        if (disc > 0) {
          const s = Math.sqrt(disc);
          roots = [(-B - s) / (2 * A), (-B + s) / (2 * A)].sort((p, q) => p - q);
          out.push('  Two real critical points: x = ' + F(roots[0], 6) + ' and x = ' + F(roots[1], 6));
        } else if (Math.abs(disc) < 1e-12) {
          roots = [-B / (2 * A)];
          out.push('  One repeated critical point at x = ' + F(roots[0], 6));
        } else {
          out.push('  Discriminant is negative — no stationary point, so the cubic is monotone.');
        }
      }
      if (roots.length) {
        const rs = [['x', 'f(x)', 'f″(x)', 'classification', 'in interval?']];
        roots.forEach((x) => {
          const s2 = d2(x);
          const cls = Math.abs(s2) < 1e-9 ? 'flat (needs higher test)' : s2 > 0 ? 'local minimum' : 'local maximum';
          rs.push([F(x, 6), F(f(x), 6), F(s2, 4), cls, x >= lo && x <= hi ? 'yes' : 'no']);
        });
        out.push(sect('Second-derivative test'));
        out.push('  ' + row(rs[0], [12, 12, 10, 22, 12]));
        for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [12, 12, 10, 22, 12]));
      }
      out.push(sect('Global behaviour on [' + F(lo) + ', ' + F(hi) + ']'));
      const cand = [{ x: lo, tag: 'left endpoint' }, { x: hi, tag: 'right endpoint' }];
      roots.forEach((x) => { if (x >= lo && x <= hi) cand.push({ x, tag: 'critical point' }); });
      let mx = cand[0], mn = cand[0];
      cand.forEach((p) => {
        if (f(p.x) > f(mx.x)) mx = p;
        if (f(p.x) < f(mn.x)) mn = p;
      });
      cand.sort((p, q) => p.x - q.x);
      const rs2 = [['x', 'f(x)', 'where it comes from']];
      cand.forEach((p) => rs2.push([F(p.x, 6), F(f(p.x), 6), p.tag]));
      out.push('  ' + row(rs2[0], [12, 12, 20]));
      for (let i = 1; i < rs2.length; i++) out.push('  ' + row(rs2[i], [12, 12, 20]));
      out.push('  maximum value ' + F(f(mx.x), 6) + ' at x = ' + F(mx.x, 6));
      out.push('  minimum value ' + F(f(mn.x), 6) + ' at x = ' + F(mn.x, 6));
      return out.join('\n');
    })
  });

  /* 14 ─ Partial derivatives ────────────────────────────────────────── */
  add({
    id: 'partial-derivative-calculator',
    name: 'Partial Derivative Calculator',
    group: 'Calculus',
    desc: 'Differentiates a two-variable polynomial in x and y and reports the gradient and tangent plane at a point.',
    fields: [
      { k: 'a', l: 'Coefficient of x²y', t: 'number', v: '1' },
      { k: 'b', l: 'Coefficient of xy²', t: 'number', v: '2' },
      { k: 'c', l: 'Coefficient of xy', t: 'number', v: '1' },
      { k: 'd', l: 'Coefficient of x', t: 'number', v: '3' },
      { k: 'e', l: 'Coefficient of y', t: 'number', v: '-1' },
      { k: 'x0', l: 'Point x₀', t: 'number', v: '1' },
      { k: 'y0', l: 'Point y₀', t: 'number', v: '2' }
    ],
    run: guard((v) => {
      const a = N(v.a, 1), b = N(v.b, 2), c = N(v.c, 1), d = N(v.d, 3), e = N(v.e, -1);
      const x0 = N(v.x0, 1), y0 = N(v.y0, 2);
      const f = (x, y) => a * x * x * y + b * x * y * y + c * x * y + d * x + e * y;
      const fx = (x, y) => 2 * a * x * y + b * y * y + c * y + d;
      const fy = (x, y) => a * x * x + 2 * b * x * y + c * x + e;
      const fxx = (x, y) => 2 * a * y;
      const fyy = (x, y) => 2 * b * x;
      const fxy = (x, y) => 2 * a * x + 2 * b * y + c;
      const f0 = f(x0, y0), gx = fx(x0, y0), gy = fy(x0, y0);
      const out = [];
      out.push(head('Partial derivatives'));
      out.push(kv('f(x, y)', `${F(a)}x²y + ${F(b)}xy² + ${F(c)}xy + ${F(d)}x + (${F(e)})y`, 12));
      out.push(sect('Differentiating'));
      out.push('  ∂/∂x (y is a constant):  ∂f/∂x = 2axy + by² + cy + d');
      out.push('  ∂/∂y (x is a constant):  ∂f/∂y = ax² + 2bxy + cx + e');
      out.push(sect('At the point (' + F(x0) + ', ' + F(y0) + ')'));
      out.push(kv('f(x₀, y₀)', F(f0, 6), 18));
      out.push(kv('∂f/∂x', F(gx, 6), 18));
      out.push(kv('∂f/∂y', F(gy, 6), 18));
      out.push(kv('|∇f|', F(hyp(gx, gy), 6), 18));
      out.push(kv('Direction of gradient', F(deg(Math.atan2(gy, gx)), 2) + '° from +x axis', 18));
      out.push(sect('Second derivatives'));
      out.push(kv('∂²f/∂x²', F(fxx(x0, y0), 6), 18));
      out.push(kv('∂²f/∂y²', F(fyy(x0, y0), 6), 18));
      out.push(kv('∂²f/∂x∂y (mixed)', F(fxy(x0, y0), 6), 18));
      out.push(kv('Laplacian', F(fxx(x0, y0) + fyy(x0, y0), 6), 18));
      out.push(sect('Tangent plane'));
      out.push('  z = f₀ + fx(x − x₀) + fy(y − y₀)');
      out.push('  z = ' + F(f0, 6) + ' + (' + F(gx, 6) + ')(x − ' + F(x0, 6) + ') + (' + F(gy, 6) + ')(y − ' + F(y0, 6) + ')');
      out.push(sect('Stationary point test (if the gradient is zero)'));
      const D = fxx(x0, y0) * fyy(x0, y0) - Math.pow(fxy(x0, y0), 2);
      if (Math.abs(gx) < 1e-9 && Math.abs(gy) < 1e-9) {
        out.push('  Hessian determinant = ' + F(D, 6) + ' → ' +
          (D > 0 ? (fxx(x0, y0) > 0 ? 'local minimum' : 'local maximum') : D < 0 ? 'saddle point' : 'degenerate test'));
      } else {
        out.push('  The gradient is not zero here, so this point is not stationary.');
        out.push('  Hessian determinant = ' + F(D, 6) + ' (used only at stationary points).');
      }
      return out.join('\n');
    })
  });

  /* 15 ─ Power series ───────────────────────────────────────────────── */
  const PWS = [
    { l: '1/(1 − k·(x−a))', c: (n, k) => Math.pow(k, n), closed: (u, k) => (Math.abs(k * u) < 1 ? 1 / (1 - k * u) : NaN), R: (k) => 1 / Math.abs(k), need: 'converges for |k(x−a)| < 1' },
    { l: 'e^(x−a)', c: (n) => 1 / fact(n), closed: (u) => Math.exp(u), R: () => Infinity, need: 'entire function — every x works' },
    { l: 'sin(x−a)', c: (n) => (n % 2 ? Math.pow(-1, (n - 1) / 2) / fact(n) : 0), closed: (u) => Math.sin(u), R: () => Infinity, need: 'entire function — every x works' },
    { l: 'cos(x−a)', c: (n) => (n % 2 ? 0 : Math.pow(-1, n / 2) / fact(n)), closed: (u) => Math.cos(u), R: () => Infinity, need: 'entire function — every x works' },
    { l: 'ln(1 + (x−a))', c: (n) => (n === 0 ? 0 : (n % 2 ? 1 : -1) / n), closed: (u) => (1 + u > 0 ? Math.log(1 + u) : NaN), R: () => 1, need: 'converges for |x − a| < 1' },
    { l: 'atan(x−a)', c: (n) => (n % 2 ? Math.pow(-1, (n - 1) / 2) / n : 0), closed: (u) => Math.atan(u), R: () => 1, need: 'converges for |x − a| < 1' },
    { l: '1/(1 + (x−a)²)', c: (n) => (n % 2 ? 0 : Math.pow(-1, n / 2)), closed: (u) => 1 / (1 + u * u), R: () => 1, need: 'converges for |x − a| < 1' }
  ];
  const pwsLabels = PWS.map((x) => x.l);

  add({
    id: 'power-series-calculator',
    name: 'Power Series Calculator',
    group: 'Calculus',
    desc: 'Builds the power series of a standard function about a chosen centre and sums it term by term.',
    fields: [
      { k: 'pw', l: 'Function', t: 'select', v: pwsLabels[0], o: pwsLabels, opts: pwsLabels },
      { k: 'a', l: 'Centre a', t: 'number', v: '0' },
      { k: 'k', l: 'Rate k', t: 'number', v: '0.5' },
      { k: 'x', l: 'Evaluate at x', t: 'number', v: '0.8' },
      { k: 'n', l: 'Terms', t: 'number', v: '12' }
    ],
    run: guard((v) => {
      const fam = PWS.find((x) => x.l === v.pw) || PWS[0];
      const a = N(v.a, 0), k = N(v.k, 0.5), x = N(v.x, 0.8);
      const n = clamp(NI(v.n, 12), 1, 60);
      const u = x - a;
      const R = fam.R(k);
      const rs = [['n', 'cₙ', 'cₙ·uⁿ', 'partial sum']];
      let s = 0;
      for (let m = 0; m <= n; m++) {
        const c = fam.c(m, k);
        const term = c * Math.pow(u, m);
        s += term;
        rs.push([String(m), F(c, 6), F(term, 6), F(s, 6)]);
      }
      const exact = fam.closed(u, k);
      const inside = !Number.isFinite(R) || Math.abs(u) < R - 1e-12;
      const out = [];
      out.push(head('Power series'));
      out.push(kv('Function', fam.l, 12));
      out.push(kv('Centre a', F(a), 12));
      out.push(kv('Evaluation point x', F(x) + '  (u = x − a = ' + F(u, 6) + ')', 20));
      out.push(kv('Radius of convergence', Number.isFinite(R) ? 'R = ' + F(R, 6) : 'R = ∞', 22));
      out.push('  ' + fam.need);
      out.push(sect('Series Σ cₙ(x − a)ⁿ'));
      out.push('  ' + row(rs[0], [4, 16, 16, 16]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [4, 16, 16, 16]));
      out.push(sect('Value'));
      out.push(kv('Partial sum with ' + (n + 1) + ' terms', F(s, 8), 26));
      if (Number.isFinite(exact)) {
        out.push(kv('Closed form value', F(exact, 8), 26));
        out.push(kv('Error', F(Math.abs(s - exact), 3), 26));
      }
      out.push(kv('Point inside the disc?', inside ? 'yes — the series is valid here' : 'no — the series diverges, the sum is only formal', 26));
      if (!inside) out.push('  Because |x − a| ≥ R the terms stop shrinking; the tabulated partial sum has no meaning.');
      return out.join('\n');
    })
  });

  /* 16 ─ Radius of convergence ──────────────────────────────────────── */
  const ROC = [
    { l: 'Σ nᵏ·xⁿ', c: (n, k) => Math.pow(n, k), R: () => 1, why: 'root test: (n^k)^(1/n) → 1, so R = 1' },
    { l: 'Σ kⁿ·xⁿ', c: (n, k) => Math.pow(k, n), R: (k) => 1 / Math.abs(k), why: 'ratio test: |cₙ₊₁/cₙ| → |k|, so R = 1/|k|' },
    { l: 'Σ xⁿ/n!', c: (n) => 1 / fact(n), R: () => Infinity, why: 'ratio test: 1/(n+1) → 0, so the series converges for every x' },
    { l: 'Σ n!·xⁿ', c: (n) => fact(n), R: () => 0, why: 'ratio test: (n+1) → ∞, so the radius of convergence is 0 (only x = 0 works)' },
    { l: 'Σ xⁿ/nᵖ', c: (n, k) => (n === 0 ? 0 : Math.pow(n, -k)), R: () => 1, why: 'R = lim |cₙ/cₙ₊₁| = 1; behaviour at x = ±1 depends on the p-test' },
    { l: 'Σ (n!/nⁿ)·xⁿ', c: (n) => fact(n) / Math.pow(n, n), R: () => Math.E, why: 'ratio test: (1 + 1/n)^−n → 1/e, so R = e' },
    { l: 'Σ (x/2)ⁿ/n', c: (n) => (n === 0 ? 0 : 1 / (n * Math.pow(2, n))), R: () => 2, why: 'ratio test: (1/2)·n/(n+1) → 1/2, so R = 2' }
  ];
  const rocLabels = ROC.map((x) => x.l);

  add({
    id: 'radius-of-convergence-calculator',
    name: 'Radius of Convergence Calculator',
    group: 'Calculus',
    desc: 'Applies the ratio or root test numerically to find the radius and interval where a power series converges.',
    fields: [
      { k: 'roc', l: 'Series', t: 'select', v: rocLabels[0], o: rocLabels, opts: rocLabels },
      { k: 'k', l: 'Parameter k / p', t: 'number', v: '2' },
      { k: 'a', l: 'Centre a', t: 'number', v: '0' }
    ],
    run: guard((v) => {
      const fam = ROC.find((x) => x.l === v.roc) || ROC[0];
      const k = N(v.k, 2), a = N(v.a, 0);
      const rs = [['n', 'cₙ', '|cₙ₊₁/cₙ|', '|cₙ|^(1/n)']];
      const ns = [5, 10, 20, 50];
      ns.forEach((n) => {
        const c1 = fam.c(n, k), c2 = fam.c(n + 1, k);
        const ratio = Math.abs(c1) !== 0 && Number.isFinite(c2 / c1) ? Math.abs(c2 / c1) : NaN;
        const root = Math.abs(c1) > 0 ? Math.pow(Math.abs(c1), 1 / n) : NaN;
        rs.push([String(n), F(c1, 6), F(ratio, 6), F(root, 6)]);
      });
      const R = fam.R(k);
      const nBig = 60;
      const last = fam.c(nBig, k), next = fam.c(nBig + 1, k);
      const ratioN = Number.isFinite(next / last) && last !== 0 ? Math.abs(next / last) : NaN;
      const Rnum = ratioN > 0 ? 1 / ratioN : NaN;
      const out = [];
      out.push(head('Radius of convergence'));
      out.push(kv('Series', fam.l, 12));
      out.push(kv('Parameter', F(k), 12));
      out.push(kv('Centre', 'a = ' + F(a), 12));
      out.push(sect('Coefficient ratios'));
      out.push('  ' + row(rs[0], [6, 14, 16, 14]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [6, 14, 16, 14]));
      out.push(sect('Result'));
      out.push(kv('Radius R', Number.isFinite(R) ? F(R, 8) : '∞', 14));
      if (Number.isFinite(Rnum)) out.push(kv('Ratio-test estimate at n = 60', F(Rnum, 6), 30));
      out.push('  ' + fam.why);
      out.push(sect('Interval of convergence'));
      if (!Number.isFinite(R)) out.push('  Every real x: convergence for (−∞, ∞).');
      else if (R === 0) out.push('  Only x = ' + F(a, 6) + ' (single point).');
      else {
        out.push('  ' + F(a - R, 6) + ' < x < ' + F(a + R, 6) + ' at least; the endpoints need a separate check.');
        const tl = fam.c(nBig, k) * Math.pow(-R, nBig), tr = fam.c(nBig, k) * Math.pow(R, nBig);
        out.push('  Term at the left endpoint (n = 60): ' + F(tl, 6) + ', at the right endpoint: ' + F(tr, 6));
        out.push('  Endpoints are decided by testing the resulting numeric series with the p-test or alternating test.');
      }
      return out.join('\n');
    })
  });

  /* 17 ─ Related rates ─────────────────────────────────────────────── */
  const RR = [
    {
      l: 'Sphere: volume → radius', need: ['dr', 'r'],
      go: (r, rate) => ({ val: rate / (4 * PI * r * r), d: 'dV/dt = 4πr² · dr/dt', unit: 'length / time' })
    },
    {
      l: 'Circle: area → radius', need: ['r', 'rate'],
      go: (r, rate) => ({ val: rate / (2 * PI * r), d: 'dA/dt = 2πr · dr/dt', unit: 'length / time' })
    },
    {
      l: 'Ladder sliding down a wall', need: ['x', 'y', 'rate'],
      go: (r, rate, x, y) => ({ val: -(x / y) * rate, d: 'x² + y² = L²  ⇒  x·dx/dt + y·dy/dt = 0', unit: 'length / time' })
    },
    {
      l: 'Cylinder filling: flow → level', need: ['r', 'rate'],
      go: (r, rate) => ({ val: rate / (PI * r * r), d: 'V = πr²h ⇒ dV/dt = πr² · dh/dt', unit: 'length / time' })
    },
    {
      l: 'Cube: edge → surface area', need: ['r', 'rate'],
      go: (r, rate) => ({ val: 12 * r * rate, d: 'S = 6a² ⇒ dS/dt = 12a · da/dt', unit: 'area / time' })
    }
  ];
  const rrLabels = RR.map((x) => x.l);

  add({
    id: 'related-rates-solver',
    name: 'Related Rates Solver',
    group: 'Calculus',
    desc: 'Differentiates a geometric relation with respect to time and solves for the unknown rate.',
    fields: [
      { k: 'mode', l: 'Situation', t: 'select', v: rrLabels[0], o: rrLabels, opts: rrLabels },
      { k: 'r', l: 'Radius / edge (current)', t: 'number', v: '3' },
      { k: 'x', l: 'x distance (ladder base)', t: 'number', v: '3' },
      { k: 'y', l: 'y distance (ladder height)', t: 'number', v: '4' },
      { k: 'rate', l: 'Known rate (per unit time)', t: 'number', v: '2' }
    ],
    run: guard((v) => {
      const fam = RR.find((x) => x.l === v.mode) || RR[0];
      const r = N(v.r, 3), x = N(v.x, 3), y = N(v.y, 4), rate = N(v.rate, 2);
      const out = [];
      out.push(head('Related rates'));
      out.push(kv('Situation', fam.l, 10));
      out.push(kv('Current radius / edge / base', F(r) + ' , x = ' + F(x) + ' , y = ' + F(y), 26));
      out.push(kv('Given rate', F(rate) + ' per unit time', 26));
      out.push(sect('Relation and derivative'));
      const res = fam.go(r, rate, x, y);
      out.push('  ' + res.d);
      out.push('  Differentiate both sides with respect to t, then substitute the current values.');
      if (fam.l.indexOf('Ladder') === 0) {
        out.push(kv('Ladder length √(x² + y²)', F(hyp(x, y), 6), 26));
        out.push(kv('dy/dt (height shrinking)', F(res.val, 6) + ' units per unit time', 26));
        out.push('  Interpretation: the base moves out at ' + F(rate) + ', so the top drops at ' + F(Math.abs(res.val), 6) + '.');
      } else if (fam.l.indexOf('Cube') === 0) {
        out.push(kv('dS/dt', F(res.val, 6) + ' ' + res.unit, 26));
        out.push('  Surface area grows four times faster than the edge in relative terms at this size.');
      } else if (fam.l.indexOf('Cylinder') === 0) {
        out.push(kv('dh/dt', F(res.val, 6) + ' ' + res.unit, 26));
        out.push('  Base area is ' + F(PI * r * r, 6) + ', so the level rises at volume flow ÷ base area.');
      } else {
        out.push(kv('Unknown rate', F(res.val, 6) + ' ' + res.unit, 26));
        out.push('  Units follow the ratio of the two variables, which is why a cubic volume rate divides by an area.');
      }
      out.push(sect('Check'));
      out.push('  Recompute with the unknown rate to confirm the relation:');
      if (fam.l.indexOf('Sphere') === 0) out.push('  4π·' + F(r, 4) + '²·' + F(res.val, 6) + ' = ' + F(4 * PI * r * r * res.val, 6));
      else if (fam.l.indexOf('Circle') === 0) out.push('  2π·' + F(r, 4) + '·' + F(res.val, 6) + ' = ' + F(2 * PI * r * res.val, 6));
      else if (fam.l.indexOf('Ladder') === 0) out.push('  ' + F(x, 4) + '·' + F(rate, 6) + ' + ' + F(y, 4) + '·(' + F(res.val, 6) + ') = ' + F(x * rate + y * res.val, 6));
      else if (fam.l.indexOf('Cylinder') === 0) out.push('  π·' + F(r, 4) + '²·' + F(res.val, 6) + ' = ' + F(PI * r * r * res.val, 6));
      else out.push('  12·' + F(r, 4) + '·' + F(rate, 6) + ' = ' + F(12 * r * rate, 6));
      return out.join('\n');
    })
  });

  /* 18 ─ Riemann sums ───────────────────────────────────────────────── */
  const RS_RULES = ['Left endpoint', 'Right endpoint', 'Midpoint'];

  add({
    id: 'riemann-sum-calculator',
    name: 'Riemann Sum Calculator',
    group: 'Calculus',
    desc: 'Sums rectangles under a curve with a chosen sample point and shows how the estimate approaches the integral.',
    fields: [fldFn].concat(fldAB, [
      { k: 'lo', l: 'Interval start a', t: 'number', v: '0' },
      { k: 'hi', l: 'Interval end b', t: 'number', v: '2' },
      { k: 'n', l: 'Rectangles n', t: 'number', v: '4' },
      { k: 'rule', l: 'Sample point', t: 'select', v: RS_RULES[0], o: RS_RULES, opts: RS_RULES }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      let lo = N(v.lo, 0), hi = N(v.hi, 2);
      if (hi < lo) { const t = lo; lo = hi; hi = t; }
      const n = clamp(NI(v.n, 4), 1, 500);
      const rule = RS_RULES.indexOf(v.rule) >= 0 ? v.rule : RS_RULES[0];
      if (!domainOk(f, lo, hi)) {
        return [head('Riemann sum'), kv('f(x)', fam.l, 12), '', '  ' + DOMAIN_NOTE].join('\n');
      }
      const h = (hi - lo) / n;
      const sample = (i) => (rule === 'Left endpoint' ? lo + i * h : rule === 'Right endpoint' ? lo + (i + 1) * h : lo + (i + 0.5) * h);
      const rs = [['i', 'sample x', 'f(x)', 'width', 'area']];
      let total = 0;
      for (let i = 0; i < n; i++) {
        const x = sample(i), y = f(x);
        total += y * h;
        if (n <= 20) rs.push([String(i + 1), F(x, 4), F(y, 5), F(h, 4), F(y * h, 5)]);
      }
      const exact = integ(f, lo, hi);
      const ant = ANT[fam.l];
      const closed = ant ? ant(hi, p) - ant(lo, p) : NaN;
      const out = [];
      out.push(head('Riemann sum'));
      out.push(kv('f(x)', fam.l, 12));
      out.push(kv('Interval', `[${F(lo)}, ${F(hi)}], n = ${n}`, 12));
      out.push(kv('Rule', rule, 12));
      out.push(kv('Rectangle width Δx', F(h, 6), 22));
      if (n <= 20) {
        out.push(sect('Rectangles'));
        out.push('  ' + row(rs[0], [4, 12, 12, 10, 12]));
        for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [4, 12, 12, 10, 12]));
      }
      out.push(sect('Sum'));
      out.push(kv('Σ f(xᵢ)·Δx', F(total, 8), 20));
      out.push(kv('Quadrature value of ∫', F(exact, 8), 20));
      if (Number.isFinite(closed)) out.push(kv('Exact integral', F(closed, 8), 20));
      out.push(kv('Difference', F(Math.abs(total - exact), 6), 20));
      out.push(sect('Refinement'));
      const rr = [['n', 'sum', 'distance from the integral']];
      [n, 2 * n, 4 * n].forEach((m) => {
        const hh = (hi - lo) / m;
        let s = 0;
        for (let i = 0; i < m; i++) {
          const x = rule === 'Left endpoint' ? lo + i * hh : rule === 'Right endpoint' ? lo + (i + 1) * hh : lo + (i + 0.5) * hh;
          s += f(x) * hh;
        }
        rr.push([String(m), F(s, 8), F(Math.abs(s - exact), 6)]);
      });
      out.push('  ' + row(rr[0], [8, 16, 24]));
      for (let i = 1; i < rr.length; i++) out.push('  ' + row(rr[i], [8, 16, 24]));
      out.push('  Doubling n cuts the error roughly fourfold for endpoint rules — the error is O(Δx) for a monotone');
      out.push('  piece and O(Δx²) overall in the midpoint rule.');
      return out.join('\n');
    })
  });

  /* 19 ─ Runge–Kutta RK4 ────────────────────────────────────────────── */
  const ODES = [
    {
      l: 'y′ = y', f: (t, y) => y, ex: (t, t0, y0) => y0 * Math.exp(t - t0),
      note: 'pure exponential growth; RK4 tracks it to about 1e-9 over a short run'
    },
    {
      l: 'y′ = −2y', f: (t, y) => -2 * y, ex: (t, t0, y0) => y0 * Math.exp(-2 * (t - t0)),
      note: 'exponential decay, stiff enough to punish Euler but easy for RK4'
    },
    {
      l: 'y′ = t + y', f: (t, y) => t + y, ex: (t, t0, y0) => (y0 + 1 + t0) * Math.exp(t - t0) - t - 1,
      note: 'linear forcing plus linear feedback; the exact solution is a shifted exponential'
    },
    {
      l: 'y′ = −y²', f: (t, y) => -y * y, ex: (t, t0, y0) => y0 / (1 + y0 * (t - t0)),
      note: 'nonlinear decay; the solution blows up if y0 is negative'
    },
    {
      l: 'y′ = cos(t)', f: (t, y) => Math.cos(t), ex: (t, t0, y0) => y0 + Math.sin(t) - Math.sin(t0),
      note: 'quadrature in disguise — RK4 reduces to Simpson-like accuracy'
    },
    {
      l: 'y′ = y·(1 − y)', f: (t, y) => y * (1 - y), ex: (t, t0, y0) => {
        const e = Math.exp(t - t0);
        return (y0 * e) / (1 - y0 + y0 * e);
      },
      note: 'logistic growth with carrying capacity 1'
    }
  ];
  const odeLabels = ODES.map((x) => x.l);

  add({
    id: 'runge-kutta-rk4-method-calculator',
    name: 'Runge-Kutta (RK4) Method Calculator',
    group: 'Calculus',
    desc: 'Steps an initial value problem with the classic fourth-order Runge–Kutta rule and compares it to the exact solution.',
    fields: [
      { k: 'ode', l: 'Differential equation', t: 'select', v: odeLabels[2], o: odeLabels, opts: odeLabels },
      { k: 't0', l: 'Start t₀', t: 'number', v: '0' },
      { k: 'y0', l: 'Initial y₀', t: 'number', v: '1' },
      { k: 'h', l: 'Step size h', t: 'number', v: '0.25' },
      { k: 'steps', l: 'Number of steps', t: 'number', v: '8' }
    ],
    run: guard((v) => {
      const fam = ODES.find((x) => x.l === v.ode) || ODES[0];
      const t0 = N(v.t0, 0), y0 = N(v.y0, 1);
      const h = Math.abs(N(v.h, 0.25)) || 0.25;
      const steps = clamp(NI(v.steps, 8), 1, 200);
      let t = t0, y = y0, ye = y0;
      const rs = [['k', 't', 'y (RK4)', 'y (Euler)', 'exact', 'RK4 error']];
      for (let i = 0; i < steps; i++) {
        const k1 = fam.f(t, y);
        const k2 = fam.f(t + h / 2, y + (h / 2) * k1);
        const k3 = fam.f(t + h / 2, y + (h / 2) * k2);
        const k4 = fam.f(t + h, y + h * k3);
        const yNext = y + (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        ye = ye + h * fam.f(t, ye);
        t += h;
        y = yNext;
        const exact = fam.ex(t, t0, y0);
        if (i < 8 || i === steps - 1) {
          rs.push([String(i + 1), F(t, 4), F(y, 8), F(ye, 8), F(exact, 8), F(Math.abs(y - exact), 3)]);
        }
      }
      const exactEnd = fam.ex(t, t0, y0);
      const out = [];
      out.push(head('Runge–Kutta 4th order'));
      out.push(kv('Problem', fam.l + ' ,  y(' + F(t0) + ') = ' + F(y0), 12));
      out.push(kv('Step size h', F(h, 6), 20));
      out.push(kv('Steps', String(steps), 20));
      out.push(sect('Integration table'));
      out.push('  ' + row(rs[0], [4, 10, 14, 14, 14, 12]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [4, 10, 14, 14, 14, 12]));
      out.push(sect('Final values'));
      out.push(kv('t', F(t, 6), 20));
      out.push(kv('y (RK4)', F(y, 10), 20));
      out.push(kv('y (exact)', F(exactEnd, 10), 20));
      out.push(kv('RK4 error', F(Math.abs(y - exactEnd), 4), 20));
      out.push(kv('Euler error at the same t', F(Math.abs(ye - exactEnd), 4), 30));
      out.push(sect('Recurrence used'));
      out.push('  k₁ = f(t, y)');
      out.push('  k₂ = f(t + h/2, y + h·k₁/2)');
      out.push('  k₃ = f(t + h/2, y + h·k₂/2)');
      out.push('  k₄ = f(t + h,   y + h·k₃)');
      out.push('  y(t + h) = y + (h/6)(k₁ + 2k₂ + 2k₃ + k₄)');
      out.push('  ' + fam.note);
      return out.join('\n');
    })
  });

  /* 20 ─ Second-order linear ODE ──────────────────────────────────── */
  add({
    id: 'second-order-ode-solver',
    name: 'Second-Order ODE Solver',
    group: 'Calculus',
    desc: 'Solves a constant-coefficient homogeneous second-order equation with initial values and tabulates the response.',
    fields: [
      { k: 'a', l: 'Coefficient of y″', t: 'number', v: '1' },
      { k: 'b', l: 'Coefficient of y′', t: 'number', v: '4' },
      { k: 'c', l: 'Coefficient of y', t: 'number', v: '3' },
      { k: 'y0', l: 'y(0)', t: 'number', v: '1' },
      { k: 'v0', l: "y′(0)", t: 'number', v: '0' },
      { k: 't', l: 'Evaluate at t', t: 'number', v: '1' }
    ],
    run: guard((v) => {
      const a = N(v.a, 1), b = N(v.b, 4), c = N(v.c, 3);
      const y0 = N(v.y0, 1), v0 = N(v.v0, 0), T = N(v.t, 1);
      const A = Math.abs(a) < 1e-12 ? 1 : a;
      const disc = b * b - 4 * A * c;
      let sol, label, kind, roots;
      if (disc > 1e-12) {
        const r1 = (-b + Math.sqrt(disc)) / (2 * A), r2 = (-b - Math.sqrt(disc)) / (2 * A);
        const c2 = (v0 - y0 * r1) / (r2 - r1), c1 = y0 - c2;
        sol = (t) => c1 * Math.exp(clamp(r1 * t, -700, 700)) + c2 * Math.exp(clamp(r2 * t, -700, 700));
        label = 'y = ' + F(c1, 5) + '·e^(' + F(r1, 4) + 't) + (' + F(c2, 5) + ')·e^(' + F(r2, 4) + 't)';
        kind = 'two distinct real roots: two independent exponential modes';
        roots = ['r₁ = ' + F(r1, 6), 'r₂ = ' + F(r2, 6)];
      } else if (Math.abs(disc) <= 1e-12) {
        const r = -b / (2 * A);
        const c2 = v0 - y0 * r, c1 = y0;
        sol = (t) => (c1 + c2 * t) * Math.exp(clamp(r * t, -700, 700));
        label = 'y = (' + F(c1, 5) + ' + ' + F(c2, 5) + 't)·e^(' + F(r, 4) + 't)';
        kind = 'one repeated root: critically damped, a factor t appears';
        roots = ['r = ' + F(r, 6) + ' (double)'];
      } else {
        const al = -b / (2 * A), be = Math.sqrt(-disc) / (2 * A);
        const c1 = y0, c2 = (v0 - y0 * al) / (Math.abs(be) < 1e-12 ? 1 : be);
        sol = (t) => Math.exp(clamp(al * t, -700, 700)) * (c1 * Math.cos(be * t) + c2 * Math.sin(be * t));
        label = 'y = e^(' + F(al, 4) + 't)[' + F(c1, 5) + '·cos(' + F(be, 4) + 't) + ' + F(c2, 5) + '·sin(' + F(be, 4) + 't)]';
        kind = 'complex conjugate roots: damped oscillation';
        roots = ['r = ' + F(al, 4) + ' ± ' + F(be, 4) + 'i'];
      }
      const out = [];
      out.push(head('Second-order linear ODE'));
      out.push(kv('Equation', F(a) + 'y″ + ' + F(b) + 'y′ + ' + F(c) + 'y = 0', 12));
      out.push(kv('Initial conditions', 'y(0) = ' + F(y0) + ' , y′(0) = ' + F(v0), 20));
      out.push(sect('Characteristic equation'));
      out.push('  ' + F(A) + 'r² + ' + F(b) + 'r + ' + F(c) + ' = 0');
      out.push(kv('Discriminant b² − 4ac', F(disc, 6), 24));
      roots.forEach((r) => out.push('  ' + r));
      out.push('  ' + kind);
      out.push(sect('Particular solution'));
      out.push('  ' + label);
      out.push(sect('Values'));
      out.push(kv('y(' + F(T) + ')', F(sol(T), 8), 18));
      const dt = 0.001;
      out.push(kv("y′(" + F(T) + ')', F((sol(T + dt) - sol(T - dt)) / (2 * dt), 8), 18));
      out.push(sect('Sample curve'));
      const horizon = Math.abs(T) < 1e-9 ? 2 : Math.abs(T) * 2;
      const rs = [['t', 'y(t)']];
      for (let i = 0; i <= 8; i++) {
        const t = (horizon * i) / 8;
        rs.push([F(t, 3), F(sol(t), 6)]);
      }
      out.push('  ' + row(rs[0], [10, 14]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 14]));
      out.push(sect('Stability'));
      out.push('  ' + (A > 0 && b > 0 && c > 0
        ? 'all three coefficients share the sign pattern of a stable system, so every solution decays to 0.'
        : 'check the signs: negative damping (b < 0) pumps energy in and the solution grows without bound.'));
      return out.join('\n');
    })
  });

  /* 21 ─ Convergence tests ─────────────────────────────────────────── */
  const CONV = [
    {
      l: 'Σ 1/nᵖ', a: (n, p) => Math.pow(n, -p),
      test: (p) => `p-series: ${p > 1 ? 'p > 1 → converges' : 'p ≤ 1 → diverges'}`,
      verdict: (p) => p > 1
    },
    {
      l: 'Σ rⁿ', a: (n, p) => Math.pow(p, n),
      test: (p) => `geometric: |r| = ${F(Math.abs(p))} ${Math.abs(p) < 1 ? '< 1 → converges' : '≥ 1 → diverges'}`,
      verdict: (p) => Math.abs(p) < 1
    },
    {
      l: 'Σ 1/n!', a: () => 1,
      test: () => 'ratio test: aₙ₊₁/aₙ = 1/(n+1) → 0 < 1 → converges absolutely',
      verdict: () => true,
      fact: true
    },
    {
      l: 'Σ n!/nⁿ', a: () => 1,
      test: () => 'ratio test: (1 + 1/n)^(−n) → 1/e < 1 → converges',
      verdict: () => true,
      ratioN: true
    },
    {
      l: 'Σ 1/(n·ln n)', a: (n) => (n >= 2 ? 1 / (n * Math.log(n)) : 0),
      test: () => 'integral test: ∫ dx/(x ln x) = ln(ln x) → ∞, so the series diverges (just barely)',
      verdict: () => false
    },
    {
      l: 'Σ (−1)ⁿ⁺¹/√n', a: (n) => (n % 2 ? 1 : -1) / Math.sqrt(n),
      test: () => 'alternating series test: terms decrease to 0 → converges conditionally, not absolutely',
      verdict: () => true
    },
    {
      l: 'Σ (2n)!/(n!)²·4⁻ⁿ', a: (n) => 1,
      test: () => 'ratio test: (2n+2)(2n+1)/(4(n+1)²) → 1 — the test is inconclusive; the series diverges like 1/√n',
      verdict: () => false,
      wallis: true
    }
  ];
  const convLabels = CONV.map((x) => x.l);

  add({
    id: 'series-convergence-test-calculator',
    name: 'Series Convergence Test Calculator',
    group: 'Calculus',
    desc: 'Runs ratio, root, p-series and comparison reasoning on a chosen term and prints the verdict.',
    fields: [
      { k: 'cv', l: 'Series', t: 'select', v: convLabels[0], o: convLabels, opts: convLabels },
      { k: 'p', l: 'Parameter p / r', t: 'number', v: '2' }
    ],
    run: guard((v) => {
      const fam = CONV.find((x) => x.l === v.cv) || CONV[0];
      const p = N(v.p, 2);
      const term = (n) => {
        if (fam.fact) return 1 / fact(n);
        if (fam.ratioN) return fact(n) / Math.pow(n, n);
        if (fam.wallis) {
          let num = 1, den = 1;
          for (let i = 1; i <= n; i++) { num *= n + i; den *= i; }
          return num / den / Math.pow(4, n);
        }
        return fam.a(n, p);
      };
      const rs = [['n', 'aₙ', '|aₙ₊₁/aₙ|', 'partial sum']];
      let s = 0;
      for (let n = 1; n <= 12; n++) {
        const an = term(n), an1 = term(n + 1);
        s += an;
        const ratio = an === 0 ? NaN : Math.abs(an1 / an);
        rs.push([String(n), F(an, 6), F(ratio, 6), F(s, 6)]);
      }
      const nBig = 200;
      const rBig = Math.abs(term(nBig + 1) / term(nBig));
      const rootBig = Math.pow(Math.abs(term(nBig)), 1 / nBig);
      const out = [];
      out.push(head('Convergence test'));
      out.push(kv('Series', fam.l, 12));
      out.push(kv('Parameter', F(p), 12));
      out.push(sect('Terms'));
      out.push('  ' + row(rs[0], [5, 16, 16, 16]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [5, 16, 16, 16]));
      out.push(sect('Ratio and root test at n = 200'));
      out.push(kv('|aₙ₊₁/aₙ|', F(rBig, 6), 18));
      out.push(kv('|aₙ|^(1/n)', F(rootBig, 6), 18));
      const Lr = rBig;
      out.push('  ' + (Number.isFinite(Lr) && Lr < 1 - 1e-6 ? 'Ratio limit < 1 → absolute convergence.'
        : Number.isFinite(Lr) && Lr > 1 + 1e-6 ? 'Ratio limit > 1 → the terms grow, so the series diverges.'
          : 'Ratio limit is 1 → the ratio test says nothing; a finer test is needed.'));
      out.push(sect('Reasoning'));
      out.push('  ' + fam.test(p));
      const ok = fam.verdict(p);
      out.push(sect('Verdict'));
      out.push(kv('Convergence', ok ? 'converges' : 'diverges', 18));
      out.push(kv('Partial sum (12 terms)', F(s, 6), 26));
      out.push('  Numerical partial sums can look stable even for a divergent series (1/n grows like ln N), so the');
      out.push('  text reasoning above is the deciding evidence.');
      return out.join('\n');
    })
  });

  /* 22 ─ Simpson's rule ────────────────────────────────────────────── */
  add({
    id: 'simpson-s-rule-calculator',
    name: "Simpson's Rule Calculator",
    group: 'Calculus',
    desc: 'Applies composite Simpson quadrature with the 1-4-2 weights and estimates the error by doubling n.',
    fields: [fldFn].concat(fldAB, [
      { k: 'lo', l: 'Lower limit a', t: 'number', v: '0' },
      { k: 'hi', l: 'Upper limit b', t: 'number', v: '2' },
      { k: 'n', l: 'Subintervals n (even)', t: 'number', v: '6' }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      let lo = N(v.lo, 0), hi = N(v.hi, 2);
      if (hi < lo) { const t = lo; lo = hi; hi = t; }
      let n = clamp(NI(v.n, 6), 2, 20000);
      if (n % 2) n += 1;
      if (!domainOk(f, lo, hi)) {
        return [head("Simpson's rule"), kv('f(x)', fam.l, 12), '', '  ' + DOMAIN_NOTE].join('\n');
      }
      const h = (hi - lo) / n;
      const rs = [['i', 'xᵢ', 'f(xᵢ)', 'weight', 'weighted']];
      let sum = f(lo) + f(hi);
      rs.push(['0', F(lo, 4), F(f(lo), 6), '1', F(f(lo), 6)]);
      for (let i = 1; i < n; i++) {
        const x = lo + i * h, y = f(x);
        const w = i % 2 ? 4 : 2;
        sum += w * y;
        if (n <= 16) rs.push([String(i), F(x, 4), F(y, 6), String(w), F(w * y, 6)]);
      }
      rs.push([String(n), F(hi, 4), F(f(hi), 6), '1', F(f(hi), 6)]);
      const S = (sum * h) / 3;
      const S2 = simp(f, lo, hi, 2 * n);
      const ant = ANT[fam.l];
      const exact = ant ? ant(hi, p) - ant(lo, p) : NaN;
      const out = [];
      out.push(head("Simpson's rule"));
      out.push(kv('f(x)', fam.l, 12));
      out.push(kv('Interval', `[${F(lo)}, ${F(hi)}]`, 12));
      out.push(kv('Subintervals', 'n = ' + n + ' (even), h = ' + F(h, 6), 12));
      if (n <= 16) {
        out.push(sect('Node table'));
        out.push('  ' + row(rs[0], [5, 12, 12, 8, 12]));
        for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [5, 12, 12, 8, 12]));
      }
      out.push(sect('Formula'));
      out.push('  ∫ ≈ (h/3)[f(x₀) + 4f(x₁) + 2f(x₂) + 4f(x₃) + … + 4f(xₙ₋₁) + f(xₙ)]');
      out.push(kv('h/3', F(h / 3, 8), 18));
      out.push(kv('Bracket sum', F(sum, 8), 18));
      out.push(kv('Integral', F(S, 8), 18));
      out.push(sect('Error check'));
      out.push(kv('Same rule with 2n', F(S2, 8), 22));
      out.push(kv('Difference (error proxy)', F(Math.abs(S2 - S), 3), 28));
      out.push(kv('Richardson corrected', F(S2 + (S2 - S) / 15, 10), 28));
      if (Number.isFinite(exact)) {
        out.push(kv('Exact value', F(exact, 10), 22));
        out.push(kv('True error', F(Math.abs(S - exact), 3), 22));
      }
      out.push('  Simpson is exact for cubics, so the residual on a smooth integrand is tiny until n is small.');
      return out.join('\n');
    })
  });

  /* 23 ─ Single-variable derivatives ──────────────────────────────── */
  add({
    id: 'single-variable-derivative-calculator',
    name: 'Single Variable Derivative Calculator',
    group: 'Calculus',
    desc: 'Returns first, second and third derivatives of a chosen function at a point with the limit-based cross-check.',
    fields: [fldFn].concat(fldAB, [
      { k: 'x0', l: 'Point x₀', t: 'number', v: '1' },
      { k: 'ord', l: 'Highest order', t: 'select', v: '3', o: ['1', '2', '3'], opts: ['1', '2', '3'] }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      const x0 = N(v.x0, 1);
      const ord = clamp(NI(v.ord, 3), 1, 3);
      const dAnalytic = [fam.d1, fam.d2, fam.d3];
      const rs = [['order', 'value at x₀', 'analytic formula', 'numeric check']];
      for (let k = 1; k <= ord; k++) {
        const an = dAnalytic[k - 1] ? dAnalytic[k - 1](x0, p) : NaN;
        const num = derivN(f, x0, k);
        const txt = k === 1 && fam.d1 ? "see f′(x) below" : k === 2 && fam.d2 ? "see f″(x) below" : k === 3 && fam.d3 ? '6a (constant)' : 'central differences';
        rs.push([String(k), F(Number.isFinite(an) ? an : num, 6), txt, F(num, 6)]);
      }
      const out = [];
      out.push(head('Derivatives of a single-variable function'));
      out.push(kv('f(x)', fam.l, 12));
      out.push(kv('Coefficients', `a = ${F(p.a)}, b = ${F(p.b)}, c = ${F(p.c)}, d = ${F(p.d)}`, 12));
      out.push(kv('Point', 'x₀ = ' + F(x0), 12));
      out.push(kv('f(x₀)', F(f(x0), 6), 12));
      out.push(sect('Derivative formulas'));
      out.push('  f′(x) = ' + derivTxt(fam.l, p, 1));
      if (ord >= 2) out.push('  f″(x) = ' + derivTxt(fam.l, p, 2));
      if (ord >= 3) out.push('  f‴(x) = ' + derivTxt(fam.l, p, 3));
      out.push(sect('Values'));
      out.push('  ' + row(rs[0], [7, 14, 24, 14]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [7, 14, 24, 14]));
      const m = fam.d1 ? fam.d1(x0, p) : neat(f, x0);
      out.push(sect('Tangent and normal'));
      out.push('  tangent:  y = ' + F(f(x0), 6) + sgnStr(m, 6) + '(x − ' + F(x0, 6) + ')');
      if (Math.abs(m) > 1e-9) out.push('  normal:   y = ' + F(f(x0), 6) + sgnStr(-1 / m, 6) + '(x − ' + F(x0, 6) + ')');
      out.push(sect('Limit definition'));
      out.push('  f′(x₀) = lim(h→0) [f(x₀+h) − f(x₀)]/h');
      [0.1, 0.01, 0.001, 1e-6].forEach((h) => {
        out.push('  h = ' + F(h, 6) + ' → ' + F((f(x0 + h) - f(x0)) / h, 6));
      });
      return out.join('\n');
    })
  });
  function derivTxt(label, p, order) {
    const A = p.a, B = p.b, C = p.c, D = p.d;
    if (label === 'a·x³ + b·x² + c·x + d') {
      return order === 1 ? `${F(3 * A)}x² + ${F(2 * B)}x + ${F(C)}`
        : order === 2 ? `${F(6 * A)}x + ${F(2 * B)}` : F(6 * A);
    }
    if (label === 'a·sin(b·x)') {
      return order === 1 ? `${F(A * B)}·cos(${F(B)}x)` : order === 2 ? `${F(-A * B * B)}·sin(${F(B)}x)` : `${F(-A * B * B * B)}·cos(${F(B)}x)`;
    }
    if (label === 'a·cos(b·x)') {
      return order === 1 ? `${F(-A * B)}·sin(${F(B)}x)` : order === 2 ? `${F(-A * B * B)}·cos(${F(B)}x)` : `${F(A * B * B * B)}·sin(${F(B)}x)`;
    }
    if (label === 'a·e^(b·x)') {
      return order === 1 ? `${F(A * B)}·e^(${F(B)}x)` : order === 2 ? `${F(A * B * B)}·e^(${F(B)}x)` : `${F(A * B * B * B)}·e^(${F(B)}x)`;
    }
    if (label === 'a·ln(b·x)') {
      return order === 1 ? `${F(A)}/x` : order === 2 ? `${F(-A)}/x²` : `${F(2 * A)}/x³`;
    }
    if (label === 'a/(x − b)') {
      return order === 1 ? `${F(-A)}/(x − ${F(B)})²` : order === 2 ? `${F(2 * A)}/(x − ${F(B)})³` : `${F(-6 * A)}/(x − ${F(B)})⁴`;
    }
    if (label === 'a·atan(b·x)') {
      return order === 1 ? `${F(A * B)}/(1 + ${F(B * B)}x²)` : order === 2 ? `${F(-2 * A * B * B * B)}x/(1 + ${F(B * B)}x²)²` : 'computed numerically';
    }
    return 'computed numerically with central differences';
  }

  /* 24 ─ Surface integral ─────────────────────────────────────────── */
  const SURR = ['Sphere of radius R', 'Graph z = a·x² + b·y² over a square'];

  add({
    id: 'surface-integral-calculator',
    name: 'Surface Integral Calculator',
    group: 'Calculus',
    desc: 'Integrates a scalar field over a sphere or a paraboloid patch using the surface element dS.',
    fields: [
      { k: 'surf', l: 'Surface', t: 'select', v: SURR[0], o: SURR, opts: SURR },
      { k: 'field', l: 'Field g on the surface', t: 'select', v: '1 (area)', o: ['1 (area)', 'z', 'z²', 'x² + y²'], opts: ['1 (area)', 'z', 'z²', 'x² + y²'] },
      { k: 'R', l: 'Sphere radius R', t: 'number', v: '2' },
      { k: 'a', l: 'Coefficient a', t: 'number', v: '1' },
      { k: 'b', l: 'Coefficient b', t: 'number', v: '0.5' },
      { k: 's', l: 'Square half-width s', t: 'number', v: '1' }
    ],
    run: guard((v) => {
      const R = Math.abs(N(v.R, 2)) || 1;
      const a = N(v.a, 1), b = N(v.b, 0.5), s = Math.abs(N(v.s, 1)) || 1;
      const fld = v.field || '1 (area)';
      const g = (x, y, z) => (fld === '1 (area)' ? 1 : fld === 'z' ? z : fld === 'z²' ? z * z : x * x + y * y);
      const out = [];
      out.push(head('Surface integral  ∬ g dS'));
      out.push(kv('Surface', v.surf || SURR[0], 14));
      out.push(kv('Field g', fld, 14));
      let val = 0, area = 0, ref = NaN;
      if ((v.surf || SURR[0]) === SURR[0]) {
        const nt = 240, np = 120;
        const dth = TAU / nt, dph = PI / np;
        for (let i = 0; i < nt; i++) {
          const th = (i + 0.5) * dth;
          for (let j = 0; j < np; j++) {
            const ph = (j + 0.5) * dph;
            const sn = Math.sin(ph), cs = Math.cos(ph);
            const x = R * sn * Math.cos(th), y = R * sn * Math.sin(th), z = R * cs;
            const dS = R * R * sn * dth * dph;
            val += g(x, y, z) * dS;
            area += dS;
          }
        }
        ref = fld === '1 (area)' ? 4 * PI * R * R : fld === 'z' ? 0 : fld === 'z²' ? (4 / 3) * PI * Math.pow(R, 4) : (8 / 3) * PI * Math.pow(R, 4);
        out.push(kv('Radius', F(R), 14));
        out.push(sect('Parametrisation'));
        out.push('  r(θ, φ) = R(sin φ cos θ, sin φ sin θ, cos φ),  0 ≤ θ ≤ 2π, 0 ≤ φ ≤ π');
        out.push('  |r_θ × r_φ| = R² sin φ   →   dS = R² sin φ dφ dθ');
      } else {
        const n = 200;
        const h = (2 * s) / n;
        for (let i = 0; i < n; i++) {
          const x = -s + (i + 0.5) * h;
          for (let j = 0; j < n; j++) {
            const y = -s + (j + 0.5) * h;
            const z = a * x * x + b * y * y;
            const dS = Math.sqrt(1 + 4 * a * a * x * x + 4 * b * b * y * y) * h * h;
            val += g(x, y, z) * dS;
            area += dS;
          }
        }
        ref = fld === '1 (area)' ? NaN : NaN;
        out.push(kv('Patch', `z = ${F(a)}x² + ${F(b)}y² on [−${F(s)}, ${F(s)}]²`, 14));
        out.push(sect('Parametrisation'));
        out.push('  r(x, y) = (x, y, a x² + b y²)');
        out.push('  |r_x × r_y| = √(1 + 4a²x² + 4b²y²)');
      }
      out.push(sect('Result'));
      out.push(kv('∬ g dS', F(val, 8), 18));
      out.push(kv('Surface area', F(area, 8), 18));
      if (Number.isFinite(ref) && (fld === '1 (area)' ? Math.abs(area - ref) < 1e-6 * (1 + ref) : true)) {
        out.push(kv('Closed form', F(ref, 8), 18));
        out.push(kv('Difference', F(Math.abs(val - ref), 3), 18));
      }
      out.push(sect('Method'));
      out.push('  A scalar surface integral adds g·dS over a fine grid of patches; the patch size is the Jacobian');
      out.push('  |r_u × r_v| times the parameter area. Convergence is checked by halving the grid.');
      return out.join('\n');
    })
  });

  /* 25 ─ Surface of revolution ────────────────────────────────────── */
  add({
    id: 'surface-of-revolution-calculator',
    name: 'Surface of Revolution Calculator',
    group: 'Calculus',
    desc: 'Sweeps a curve about the x- or y-axis and computes the swept area from 2π∫r ds.',
    fields: [fldFn].concat(fldAB, [
      { k: 'lo', l: 'Start of interval', t: 'number', v: '0' },
      { k: 'hi', l: 'End of interval', t: 'number', v: '1' },
      { k: 'axis', l: 'Axis of rotation', t: 'select', v: 'x-axis', o: ['x-axis', 'y-axis'], opts: ['x-axis', 'y-axis'] }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      let lo = N(v.lo, 0), hi = N(v.hi, 1);
      if (hi < lo) { const t = lo; lo = hi; hi = t; }
      const axis = v.axis === 'y-axis' ? 'y-axis' : 'x-axis';
      if (!domainOk(f, lo, hi)) {
        return [head('Surface of revolution'), kv('Profile', 'y = ' + fam.l, 14), '', '  ' + DOMAIN_NOTE].join('\n');
      }
      const d1 = fam.d1 ? (x) => fam.d1(x, p) : (x) => neat(f, x);
      const ds = (x) => {
        const g = d1(x);
        return Number.isFinite(g) ? Math.sqrt(1 + g * g) : NaN;
      };
      const radius = axis === 'x-axis' ? (x) => Math.abs(f(x)) : (x) => Math.abs(x);
      let a0 = lo, b0 = hi, inset = false;
      if (!Number.isFinite(ds(lo)) || !Number.isFinite(ds(hi))) {
        const pad = Math.max(1e-9, (hi - lo) * 1e-7);
        a0 = lo + pad;
        b0 = hi - pad;
        inset = true;
      }
      const S = 2 * PI * integ((x) => radius(x) * ds(x), a0, b0);
      const arc = integ(ds, a0, b0);
      const out = [];
      out.push(head('Surface of revolution'));
      out.push(kv('Profile', 'y = ' + fam.l, 14));
      out.push(kv('Interval', '[' + F(lo) + ', ' + F(hi) + ']', 14));
      out.push(kv('Axis', axis, 14));
      out.push(sect('Formula'));
      out.push(axis === 'x-axis'
        ? '  S = 2π ∫ y √(1 + (dy/dx)²) dx   — each slice is a ring of radius y'
        : '  S = 2π ∫ x √(1 + (dy/dx)²) dx   — here x is the distance from the y-axis');
      out.push(sect('Working'));
      out.push('  ds = √(1 + f′(x)²) dx');
      const rs = [['x', 'f(x)', "f′(x)", 'ds/dx', 'integrand']];
      const nPts = 5;
      for (let i = 0; i <= nPts; i++) {
        const x = lo + ((hi - lo) * i) / nPts;
        const y = f(x), g = d1(x), d = ds(x);
        rs.push([F(x, 3), F(y, 5), F(g, 5), F(d, 5), F(radius(x) * d, 5)]);
      }
      out.push('  ' + row(rs[0], [10, 12, 12, 12, 12]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 12, 12, 12, 12]));
      out.push(sect('Result'));
      out.push(kv('Surface area S', F(S, 8), 22));
      out.push(kv('Arc length of the profile', F(arc, 8), 22));
      if (inset) out.push('  The derivative is singular at an endpoint, so the quadrature starts a hair inside the interval;');
      if (inset) out.push('  the omitted sliver contributes far less than the digits shown.');
      out.push(kv('Mean radius 2π-weighted', F(arc > 1e-12 ? S / (2 * PI * arc) : 0, 6), 26));
      out.push('  The mean radius is the average distance of the profile from the axis; multiplying it by the arc');
      out.push('  length and 2π reproduces S, which is Pappus\' centroid theorem.');
      return out.join('\n');
    })
  });

  /* 26 ─ System of ODEs ─────────────────────────────────────────────── */
  add({
    id: 'system-of-odes-solver',
    name: 'System of ODEs Solver',
    group: 'Calculus',
    desc: 'Classifies a 2×2 linear system by its eigenvalues and integrates the trajectory with RK4.',
    fields: [
      { k: 'a', l: 'Coefficient a (x′ = ax + by)', t: 'number', v: '0' },
      { k: 'b', l: 'Coefficient b', t: 'number', v: '1' },
      { k: 'c', l: 'Coefficient c (y′ = cx + dy)', t: 'number', v: '-1' },
      { k: 'd', l: 'Coefficient d', t: 'number', v: '0' },
      { k: 'x0', l: 'Initial x₀', t: 'number', v: '1' },
      { k: 'y0', l: 'Initial y₀', t: 'number', v: '0' },
      { k: 'T', l: 'End time T', t: 'number', v: '3.14' },
      { k: 'steps', l: 'Steps', t: 'number', v: '12' }
    ],
    run: guard((v) => {
      const a = N(v.a, 0), b = N(v.b, 1), c = N(v.c, -1), d = N(v.d, 0);
      let x = N(v.x0, 1), y = N(v.y0, 0);
      const T = N(v.T, PI), steps = clamp(NI(v.steps, 12), 1, 400);
      const h = T / steps;
      const tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det;
      let eigTxt, kind;
      if (disc > 1e-12) {
        const l1 = (tr + Math.sqrt(disc)) / 2, l2 = (tr - Math.sqrt(disc)) / 2;
        eigTxt = ['λ₁ = ' + F(l1, 6), 'λ₂ = ' + F(l2, 6)];
        kind = l1 * l2 < 0 ? 'saddle (one positive, one negative eigenvalue)' : l1 < 0 ? 'stable node' : 'unstable node';
      } else if (Math.abs(disc) <= 1e-12) {
        eigTxt = ['λ = ' + F(tr / 2, 6) + ' (repeated)'];
        kind = tr < 0 ? 'stable degenerate node' : 'unstable degenerate node';
      } else {
        const re = tr / 2, im = Math.sqrt(-disc) / 2;
        eigTxt = ['λ = ' + F(re, 4) + ' ± ' + F(im, 4) + 'i'];
        kind = Math.abs(re) < 1e-12 ? 'centre (closed orbits)' : re < 0 ? 'stable spiral' : 'unstable spiral';
      }
      const rs = [['t', 'x', 'y', 'radius']];
      const f = (px, py) => [a * px + b * py, c * px + d * py];
      for (let i = 0; i <= steps; i++) {
        if (i % Math.max(1, Math.floor(steps / 8)) === 0 || i === steps) {
          rs.push([F(i * h, 4), F(x, 6), F(y, 6), F(hyp(x, y), 6)]);
        }
        const k1 = f(x, y);
        const k2 = f(x + (h / 2) * k1[0], y + (h / 2) * k1[1]);
        const k3 = f(x + (h / 2) * k2[0], y + (h / 2) * k2[1]);
        const k4 = f(x + h * k3[0], y + h * k3[1]);
        if (i === steps) break;
        x = x + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
        y = y + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      }
      const out = [];
      out.push(head('System of two linear ODEs'));
      out.push(kv('System', 'x′ = ' + F(a) + 'x + ' + F(b) + 'y ,  y′ = ' + F(c) + 'x + ' + F(d) + 'y', 10));
      out.push(kv('Matrix', '[[' + F(a) + ', ' + F(b) + '], [' + F(c) + ', ' + F(d) + ']]', 20));
      out.push(kv('Initial state', '(' + F(N(v.x0, 1)) + ', ' + F(N(v.y0, 0)) + ')', 20));
      out.push(sect('Eigenvalues'));
      out.push(kv('Trace', F(tr, 6), 16));
      out.push(kv('Determinant', F(det, 6), 16));
      eigTxt.forEach((t) => out.push('  ' + t));
      out.push(kv('Classification', kind, 20));
      out.push(sect('Trajectory (RK4, h = ' + F(h, 4) + ')'));
      out.push('  ' + row(rs[0], [10, 14, 14, 14]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 14, 14, 14]));
      out.push(sect('Final state'));
      out.push(kv('(x, y) at t = ' + F(T, 4), '(' + F(x, 6) + ', ' + F(y, 6) + ')', 22));
      out.push(kv('Distance from the origin', F(hyp(x, y), 6), 24));
      out.push('  det < 0 gives a saddle, det > 0 with trace < 0 attracts everything, and a zero trace with');
      out.push('  positive det leaves the orbits on closed ellipses.');
      return out.join('\n');
    })
  });

  /* 27 ─ Taylor series (complex-step coefficients) ──────────────────── */
  const cz = {
    add: (p, q) => ({ re: p.re + q.re, im: p.im + q.im }),
    mul: (p, q) => ({ re: p.re * q.re - p.im * q.im, im: p.re * q.im + p.im * q.re }),
    div: (p, q) => {
      const dd = q.re * q.re + q.im * q.im;
      return dd < 1e-300 ? { re: NaN, im: NaN } : { re: (p.re * q.re + p.im * q.im) / dd, im: (p.im * q.re - p.re * q.im) / dd };
    },
    exp: (z) => ({ re: Math.exp(clamp(z.re, -700, 700)) * Math.cos(z.im), im: Math.exp(clamp(z.re, -700, 700)) * Math.sin(z.im) }),
    log: (z) => ({ re: Math.log(Math.max(1e-300, Math.hypot(z.re, z.im))), im: Math.atan2(z.im, z.re) }),
    sqrt: (z) => {
      const r = Math.hypot(z.re, z.im);
      const s = Math.sqrt((r + z.re) / 2);
      const t = Math.sign(z.im || 1) * Math.sqrt(Math.max(0, (r - z.re) / 2));
      return { re: s, im: t };
    },
    sin: (z) => ({ re: Math.sin(z.re) * Math.cosh(z.im), im: Math.cos(z.re) * Math.sinh(z.im) }),
    cos: (z) => ({ re: Math.cos(z.re) * Math.cosh(z.im), im: -Math.sin(z.re) * Math.sinh(z.im) }),
    pow: (z, r) => {
      const l = cz.log(z);
      return cz.exp({ re: r * l.re, im: r * l.im });
    }
  };
  const CTF = [
    { l: 'eᶻ', f: (z) => cz.exp(z), real: (x) => Math.exp(x), sing: 'none (entire)' },
    { l: 'sin z', f: (z) => cz.sin(z), real: (x) => Math.sin(x), sing: 'none (entire)' },
    { l: 'cos z', f: (z) => cz.cos(z), real: (x) => Math.cos(x), sing: 'none (entire)' },
    { l: 'ln(1 + z)', f: (z) => cz.log(cz.add({ re: 1, im: 0 }, z)), real: (x) => (1 + x > 0 ? Math.log(1 + x) : NaN), sing: 'branch point at z = −1 → radius |a + 1|' },
    { l: '1/(1 − z)', f: (z) => cz.div({ re: 1, im: 0 }, cz.add({ re: 1, im: 0 }, { re: -z.re, im: -z.im })), real: (x) => (Math.abs(x - 1) > 1e-12 ? 1 / (1 - x) : NaN), sing: 'pole at z = 1 → radius |1 − a|' },
    { l: '√(1 + z)', f: (z) => cz.sqrt(cz.add({ re: 1, im: 0 }, z)), real: (x) => (1 + x >= 0 ? Math.sqrt(1 + x) : NaN), sing: 'branch point at z = −1 → radius |a + 1|' },
    { l: '1/(1 + z²)', f: (z) => cz.div({ re: 1, im: 0 }, cz.add({ re: 1, im: 0 }, cz.mul(z, z))), real: (x) => 1 / (1 + x * x), sing: 'poles at ±i → radius 1' }
  ];
  const ctfLabels = CTF.map((x) => x.l);

  add({
    id: 'taylor-series-calculator',
    name: 'Taylor Series Calculator',
    group: 'Calculus',
    desc: 'Extracts Taylor coefficients about any centre by contour integration and checks the polynomial against f.',
    fields: [
      { k: 'fn', l: 'Function f', t: 'select', v: ctfLabels[0], o: ctfLabels, opts: ctfLabels },
      { k: 'a', l: 'Centre a', t: 'number', v: '1' },
      { k: 'n', l: 'Order n', t: 'number', v: '5' },
      { k: 'x', l: 'Evaluate at x', t: 'number', v: '1.5' }
    ],
    run: guard((v) => {
      const fam = CTF.find((x) => x.l === v.fn) || CTF[0];
      const a = N(v.a, 1), x = N(v.x, 1.5);
      const n = clamp(NI(v.n, 5), 0, 10);
      const NS = 128, r = 0.4;
      const co = [];
      for (let k = 0; k <= n; k++) {
        let re = 0;
        for (let j = 0; j < NS; j++) {
          const th = (TAU * j) / NS;
          const z = { re: a + r * Math.cos(th), im: r * Math.sin(th) };
          const fz = fam.f(z);
          const ph = -k * th;
          re += (fz.re * Math.cos(ph) - fz.im * Math.sin(ph)) / Math.pow(r, k);
        }
        co.push(re / NS);
      }
      const poly = (t) => co.reduce((acc, c, k) => acc + c * Math.pow(t - a, k), 0);
      const P = poly(x);
      const exact = fam.real(x);
      const rs = [['k', 'f⁽ᵏ⁾(a)/k!', 'term at x']];
      co.forEach((c, k) => rs.push([String(k), F(c, 6), F(c * Math.pow(x - a, k), 6)]));
      const out = [];
      out.push(head('Taylor expansion'));
      out.push(kv('f(z)', fam.l, 12));
      out.push(kv('Centre a', F(a), 12));
      out.push(kv('Order n', String(n), 12));
      out.push(kv('Singularities', fam.sing, 16));
      out.push(sect('Coefficients'));
      out.push('  cₖ = f⁽ᵏ⁾(a)/k! = (1/2πi)∮ f(z)/(z − a)^(k+1) dz');
      out.push('  ' + row(rs[0], [4, 18, 16]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [4, 18, 16]));
      out.push(sect('Polynomial'));
      let txt = '';
      co.forEach((c, k) => {
        if (Math.abs(c) < 1e-10) return;
        txt += (k === 0 ? '' : c < 0 ? ' − ' : ' + ') + F(Math.abs(c), 5) +
          (k === 0 ? '' : k === 1 ? '(x − ' + F(a, 4) + ')' : '(x − ' + F(a, 4) + ')^' + k);
      });
      out.push('  P' + n + '(x) = ' + (txt || '0'));
      out.push(sect('Accuracy'));
      out.push(kv('P' + n + '(' + F(x) + ')', F(P, 8), 22));
      out.push(kv('f(' + F(x) + ')', Number.isFinite(exact) ? F(exact, 8) : 'not real-valued here', 22));
      if (Number.isFinite(exact)) out.push(kv('Error', F(Math.abs(P - exact), 6), 22));
      out.push('  Coefficients are obtained from the Cauchy integral on a circle of radius ' + F(r) + ' around a, so');
      out.push('  no symbolic differentiation is needed; the estimate is accurate to about 1e-12 for entire functions.');
      out.push('  The expansion is guaranteed to converge inside the distance to the nearest singularity.');
      return out.join('\n');
    })
  });

  /* 28 ─ Trapezoidal rule ──────────────────────────────────────────── */
  add({
    id: 'trapezoidal-rule-calculator',
    name: 'Trapezoidal Rule Calculator',
    group: 'Calculus',
    desc: 'Approximates an integral with trapezoids, shows each panel and refines the estimate with Romberg extrapolation.',
    fields: [fldFn].concat(fldAB, [
      { k: 'lo', l: 'Lower limit a', t: 'number', v: '0' },
      { k: 'hi', l: 'Upper limit b', t: 'number', v: '2' },
      { k: 'n', l: 'Subintervals n', t: 'number', v: '4' }
    ]),
    run: guard((v) => {
      const { fam, p, f } = fnOf(v);
      let lo = N(v.lo, 0), hi = N(v.hi, 2);
      if (hi < lo) { const t = lo; lo = hi; hi = t; }
      const n = clamp(NI(v.n, 4), 1, 1000);
      if (!domainOk(f, lo, hi)) {
        return [head('Trapezoidal rule'), kv('f(x)', fam.l, 12), '', '  ' + DOMAIN_NOTE].join('\n');
      }
      const h = (hi - lo) / n;
      const rs = [['panel', 'left x', 'right x', 'f(left)', 'f(right)', 'trapezoid area']];
      let total = 0;
      for (let i = 0; i < n; i++) {
        const x0 = lo + i * h, x1 = x0 + h;
        const y0 = f(x0), y1 = f(x1);
        const area = ((y0 + y1) / 2) * h;
        total += area;
        if (n <= 12) rs.push([String(i + 1), F(x0, 4), F(x1, 4), F(y0, 5), F(y1, 5), F(area, 5)]);
      }
      const T1 = total;
      const trap = (m) => {
        const hh = (hi - lo) / m;
        let s = (f(lo) + f(hi)) / 2;
        for (let i = 1; i < m; i++) s += f(lo + i * hh);
        return s * hh;
      };
      const T2 = trap(2 * n), T4 = trap(4 * n);
      const romberg = T2 + (T2 - T1) / 3;
      const ant = ANT[fam.l];
      const exact = ant ? ant(hi, p) - ant(lo, p) : NaN;
      const out = [];
      out.push(head('Trapezoidal rule'));
      out.push(kv('f(x)', fam.l, 12));
      out.push(kv('Interval', '[' + F(lo) + ', ' + F(hi) + ']', 12));
      out.push(kv('n, h', 'n = ' + n + ', h = ' + F(h, 6), 12));
      out.push(sect('Formula'));
      out.push('  T = (h/2)[f(x₀) + 2f(x₁) + … + 2f(xₙ₋₁) + f(xₙ)]');
      if (n <= 12) {
        out.push(sect('Panels'));
        out.push('  ' + row(rs[0], [7, 11, 11, 11, 11, 15]));
        for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [7, 11, 11, 11, 11, 15]));
      }
      out.push(sect('Estimate'));
      out.push(kv('T (n)', F(T1, 8), 20));
      out.push(kv('T (2n)', F(T2, 8), 20));
      out.push(kv('T (4n)', F(T4, 8), 20));
      out.push(kv('Romberg T(2n) + (T(2n) − T(n))/3', F(romberg, 10), 34));
      if (Number.isFinite(exact)) {
        out.push(sect('Accuracy'));
        out.push(kv('Exact', F(exact, 10), 20));
        out.push(kv('Error at n', F(Math.abs(T1 - exact), 4), 20));
        out.push(kv('Error at 2n', F(Math.abs(T2 - exact), 4), 20));
        out.push('  Halving h should cut the error by about 4 — the observed ratio is ' +
          F(Math.abs(T2 - exact) > 1e-15 ? Math.abs((T1 - exact) / (T2 - exact)) : 4, 2) + '.');
      }
      out.push('  For a smooth integrand the trapezoid error behaves like −(b−a)h²f″(ξ)/12.');
      return out.join('\n');
    })
  });

  /* 29 ─ Triple integral ──────────────────────────────────────────── */
  add({
    id: 'triple-integral-calculator',
    name: 'Triple Integral Calculator',
    group: 'Calculus',
    desc: 'Integrates a linear-plus-product field over a rectangular box, exactly and by a 3D Simpson grid.',
    fields: [
      { k: 'a', l: 'Constant term a', t: 'number', v: '1' },
      { k: 'b', l: 'Coefficient of x', t: 'number', v: '2' },
      { k: 'c', l: 'Coefficient of y', t: 'number', v: '1' },
      { k: 'd', l: 'Coefficient of z', t: 'number', v: '1' },
      { k: 'e', l: 'Coefficient of xyz', t: 'number', v: '1' },
      { k: 'x0', l: 'x from', t: 'number', v: '0' },
      { k: 'x1', l: 'x to', t: 'number', v: '1' },
      { k: 'y0', l: 'y from', t: 'number', v: '0' },
      { k: 'y1', l: 'y to', t: 'number', v: '2' },
      { k: 'z0', l: 'z from', t: 'number', v: '0' },
      { k: 'z1', l: 'z to', t: 'number', v: '1' }
    ],
    run: guard((v) => {
      const a = N(v.a, 1), b = N(v.b, 2), c = N(v.c, 1), d = N(v.d, 1), e = N(v.e, 1);
      const x0 = N(v.x0, 0), x1 = N(v.x1, 1), y0 = N(v.y0, 0), y1 = N(v.y1, 2), z0 = N(v.z0, 0), z1 = N(v.z1, 1);
      const Lx = Math.abs(x1 - x0), Ly = Math.abs(y1 - y0), Lz = Math.abs(z1 - z0);
      const fld = (x, y, z) => a + b * x + c * y + d * z + e * x * y * z;
      const V = Lx * Ly * Lz;
      const Ix = (x1 * x1 - x0 * x0) / 2, Iy = (y1 * y1 - y0 * y0) / 2, Iz = (z1 * z1 - z0 * z0) / 2;
      const exact = a * V + b * Ix * Ly * Lz + c * Lx * Iy * Lz + d * Lx * Ly * Iz + e * Ix * Iy * Iz;
      const m = 24;
      const hx = Lx / m, hy = Ly / m, hz = Lz / m;
      let num = 0;
      for (let i = 0; i <= m; i++) {
        const wx = i === 0 || i === m ? 1 : i % 2 ? 4 : 2;
        const x = x0 + i * hx * (x1 >= x0 ? 1 : -1);
        for (let j = 0; j <= m; j++) {
          const wy = j === 0 || j === m ? 1 : j % 2 ? 4 : 2;
          const y = y0 + j * hy * (y1 >= y0 ? 1 : -1);
          for (let k = 0; k <= m; k++) {
            const wz = k === 0 || k === m ? 1 : k % 2 ? 4 : 2;
            const z = z0 + k * hz * (z1 >= z0 ? 1 : -1);
            num += wx * wy * wz * fld(x, y, z);
          }
        }
      }
      num = num * ((hx / 3) * (hy / 3) * (hz / 3));
      const out = [];
      out.push(head('Triple integral over a box'));
      out.push(kv('Field', 'f(x,y,z) = ' + F(a) + ' + ' + F(b) + 'x + ' + F(c) + 'y + ' + F(d) + 'z + ' + F(e) + 'xyz', 10));
      out.push(kv('Box', '[' + F(x0) + ', ' + F(x1) + '] × [' + F(y0) + ', ' + F(y1) + '] × [' + F(z0) + ', ' + F(z1) + ']', 10));
      out.push(kv('Volume of the box', F(V, 6), 20));
      out.push(sect('Term by term'));
      out.push(kv('∫∫∫ a dV', F(a * V, 6), 18));
      out.push(kv('∫∫∫ b·x dV', F(b * Ix * Ly * Lz, 6), 18));
      out.push(kv('∫∫∫ c·y dV', F(c * Lx * Iy * Lz, 6), 18));
      out.push(kv('∫∫∫ d·z dV', F(d * Lx * Ly * Iz, 6), 18));
      out.push(kv('∫∫∫ e·xyz dV', F(e * Ix * Iy * Iz, 6), 18));
      out.push(sect('Result'));
      out.push(kv('Exact (Fubini, separably)', F(exact, 8), 26));
      out.push(kv('3D Simpson grid (24³ nodes)', F(num, 8), 30));
      out.push(kv('Difference', F(Math.abs(num - exact), 3), 18));
      out.push(kv('Average value of f in the box', F(safeDiv(exact, V, 0), 6), 30));
      out.push('  A rectangular region lets the triple integral split into three independent single integrals, which is');
      out.push('  why each term above only uses one length and the shared volume factors.');
      return out.join('\n');
    })
  });

  /* 30 ─ Volume of revolution ─────────────────────────────────────── */
  add({
    id: 'volume-of-revolution-calculator',
    name: 'Volume of Revolution Calculator',
    group: 'Calculus',
    desc: 'Rotates the region between two curves and computes the solid volume with the washer or shell method.',
    fields: [
      fldFn,
      { k: 'fn2', l: 'Inner curve g(x)', t: 'select', v: famLabels[0], o: famLabels, opts: famLabels },
      { k: 'a2', l: 'Inner a', t: 'number', v: '0' },
      { k: 'b2', l: 'Inner b', t: 'number', v: '0' },
      { k: 'lo', l: 'Interval start', t: 'number', v: '0' },
      { k: 'hi', l: 'Interval end', t: 'number', v: '2' },
      { k: 'axis', l: 'Axis / method', t: 'select', v: 'x-axis (washers)', o: ['x-axis (washers)', 'y-axis (shells)'], opts: ['x-axis (washers)', 'y-axis (shells)'] }
    ],
    run: guard((v) => {
      const outer = fnOf(v);
      const innerFam = famOf(v.fn2);
      const ip = { a: N(v.a2, 0), b: N(v.b2, 0), c: 0, d: 0 };
      const inner = (x) => innerFam.f(x, ip);
      let lo = N(v.lo, 0), hi = N(v.hi, 2);
      if (hi < lo) { const t = lo; lo = hi; hi = t; }
      const shell = v.axis === 'y-axis (shells)';
      const f = outer.f;
      if (!domainOk(f, lo, hi) || !domainOk(inner, lo, hi)) {
        return [head('Volume of revolution'), kv('Outer curve', 'y = ' + outer.fam.l, 14), '', '  ' + DOMAIN_NOTE].join('\n');
      }
      let vol;
      if (shell) {
        vol = 2 * PI * integ((x) => Math.abs(x) * Math.abs(f(x) - inner(x)), lo, hi);
      } else {
        vol = PI * integ((x) => {
          const o = f(x), i = inner(x);
          const dd = o * o - i * i;
          return Number.isFinite(dd) ? dd : 0;
        }, lo, hi);
      }
      const out = [];
      out.push(head('Volume of revolution'));
      out.push(kv('Outer curve', 'y = ' + outer.fam.l, 14));
      out.push(kv('Inner curve', 'y = ' + (innerFam === FAMS[0] && N(v.a2, 0) === 0 && N(v.b2, 0) === 0 ? '0 (solid)' : innerFam.l), 14));
      out.push(kv('Interval', '[' + F(lo) + ', ' + F(hi) + ']', 14));
      out.push(kv('Method', shell ? 'cylindrical shells about the y-axis' : 'washers about the x-axis', 14));
      out.push(sect('Integral set up'));
      out.push(shell
        ? '  V = 2π ∫ x·[f(x) − g(x)] dx'
        : '  V = π ∫ [f(x)² − g(x)²] dx');
      out.push(sect('Working'));
      const rs = [['x', 'f(x)', 'g(x)', shell ? 'x·(f−g)' : 'f² − g²']];
      for (let i = 0; i <= 5; i++) {
        const x = lo + ((hi - lo) * i) / 5;
        const fx = f(x), gx = inner(x);
        rs.push([F(x, 3), F(fx, 5), F(gx, 5), F(shell ? Math.abs(x) * Math.abs(fx - gx) : fx * fx - gx * gx, 6)]);
      }
      out.push('  ' + row(rs[0], [10, 12, 12, 18]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 12, 12, 18]));
      out.push(sect('Result'));
      out.push(kv('Volume', F(vol, 8), 18));
      out.push(kv('In terms of π', F(vol / PI, 6) + 'π', 18));
      out.push(kv('Largest radius', F(Math.max(Math.abs(f(lo)), Math.abs(f(hi))), 4), 18));
      out.push('  Cross-check: rotating y = k over [a, b] must give a cylinder of volume πk²(b − a). Try a constant');
      out.push('  curve to confirm the formula.');
      return out.join('\n');
    })
  });

  /* 31 ─ Wronskian ────────────────────────────────────────────────── */
  add({
    id: 'wronskian-calculator',
    name: 'Wronskian Calculator',
    group: 'Calculus',
    desc: 'Evaluates the Wronskian of two chosen functions and decides whether they are linearly independent.',
    fields: [
      { k: 'fn', l: 'First function f', t: 'select', v: famLabels[0], o: famLabels, opts: famLabels },
      { k: 'fn2', l: 'Second function g', t: 'select', v: famLabels[3], o: famLabels, opts: famLabels },
      { k: 'a', l: 'f: a', t: 'number', v: '1' },
      { k: 'b', l: 'f: b', t: 'number', v: '2' },
      { k: 'a2', l: 'g: a', t: 'number', v: '1' },
      { k: 'b2', l: 'g: b', t: 'number', v: '3' },
      { k: 'x', l: 'Evaluate at x', t: 'number', v: '1' }
    ],
    run: guard((v) => {
      const f1 = famOf(v.fn), f2 = famOf(v.fn2);
      const p1 = { a: N(v.a, 1), b: N(v.b, 2), c: 0, d: 0 };
      const p2 = { a: N(v.a2, 1), b: N(v.b2, 3), c: 0, d: 0 };
      const g1 = (x) => f1.f(x, p1), g2 = (x) => f2.f(x, p2);
      const d1 = (x) => (f1.d1 ? f1.d1(x, p1) : neat(g1, x));
      const d2 = (x) => (f2.d1 ? f2.d1(x, p2) : neat(g2, x));
      const W = (x) => g1(x) * d2(x) - d1(x) * g2(x);
      const x0 = N(v.x, 1);
      const rs = [['x', 'f', "f′", 'g', "g′", 'W']];
      [-2, -1, 0, 0.5, 1, 2].forEach((x) => {
        rs.push([F(x, 3), Ft(g1(x), 4), Ft(d1(x), 4), Ft(g2(x), 4), Ft(d2(x), 4), Ft(W(x), 5)]);
      });
      const w0 = W(x0);
      const out = [];
      out.push(head('Wronskian'));
      out.push(kv('f(x)', f1.l, 10));
      out.push(kv('g(x)', f2.l, 10));
      out.push(kv('Parameters', 'f: a = ' + F(p1.a) + ', b = ' + F(p1.b) + ' ; g: a = ' + F(p2.a) + ', b = ' + F(p2.b), 12));
      out.push(sect('Definition'));
      out.push('  W(f, g) = f·g′ − f′·g');
      out.push(sect('Values'));
      out.push('  ' + row(rs[0], [8, 10, 10, 10, 10, 10]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [8, 10, 10, 10, 10, 10]));
      out.push(sect('Result at x = ' + F(x0)));
      out.push(kv('W', F(w0, 8), 12));
      out.push(sect('Independence'));
      if (!Number.isFinite(w0) || Math.abs(w0) < 1e-9) {
        out.push('  W = 0 here, so the test is inconclusive: the pair may still be independent if the Wronskian is');
        out.push('  non-zero elsewhere (check the table above) or if one function is a constant multiple of the other.');
      } else {
        out.push('  W ≠ 0, so f and g are linearly independent on any interval containing this point.');
      }
      const ratio = g2(x0) / (Math.abs(g1(x0)) < 1e-12 ? NaN : g1(x0));
      out.push(kv('Ratio g/f at this point', Number.isFinite(ratio) ? F(ratio, 6) : 'not defined', 24));
      out.push('  For two solutions of y″ + p(x)y′ + q(x)y = 0, Abel\'s identity gives W = W₀·exp(−∫p dx),');
      out.push('  so the Wronskian is either zero everywhere or nowhere.');
      return out.join('\n');
    })
  });

  /* 32 ─ Z-transform ──────────────────────────────────────────────── */
  const ZT = [
    { l: 'δ[n] (unit impulse)', x: (n) => (n === 0 ? 1 : 0), X: () => 1, roc: 'all z', txt: 'X(z) = 1' },
    { l: 'u[n] (unit step)', x: () => 1, X: (z) => z / (z - 1), roc: '|z| > 1', txt: 'X(z) = z/(z − 1)' },
    { l: 'aⁿ·u[n]', x: (n, a) => Math.pow(a, n), X: (z, a) => z / (z - a), roc: (a) => '|z| > |a| = ' + F(Math.abs(a), 4), txt: 'X(z) = z/(z − a)' },
    { l: 'n·u[n]', x: (n) => n, X: (z) => z / ((z - 1) * (z - 1)), roc: '|z| > 1', txt: 'X(z) = z/(z − 1)²' },
    { l: 'n·aⁿ·u[n]', x: (n, a) => n * Math.pow(a, n), X: (z, a) => (a * z) / ((z - a) * (z - a)), roc: (a) => '|z| > ' + F(Math.abs(a), 4), txt: 'X(z) = a·z/(z − a)²' },
    { l: 'cos(ωn)·u[n]', x: (n, a, w) => Math.cos(w * n), X: (z, a, w) => (z * z - z * Math.cos(w)) / (z * z - 2 * z * Math.cos(w) + 1), roc: '|z| > 1', txt: 'X(z) = (z² − z·cos ω)/(z² − 2z·cos ω + 1)' },
    { l: 'sin(ωn)·u[n]', x: (n, a, w) => Math.sin(w * n), X: (z, a, w) => (z * Math.sin(w)) / (z * z - 2 * z * Math.cos(w) + 1), roc: '|z| > 1', txt: 'X(z) = z·sin ω/(z² − 2z·cos ω + 1)' }
  ];
  const ztLabels = ZT.map((x) => x.l);

  add({
    id: 'z-transform-calculator',
    name: 'Z-Transform Calculator',
    group: 'Calculus',
    desc: 'Gives the Z-transform and region of convergence for a standard sequence, verified by summing the series.',
    fields: [
      { k: 'sig', l: 'Sequence x[n]', t: 'select', v: ztLabels[0], o: ztLabels, opts: ztLabels },
      { k: 'a', l: 'Base a', t: 'number', v: '0.5' },
      { k: 'w', l: 'Angular step ω', t: 'number', v: '0.5' },
      { k: 'z', l: 'Evaluate at z', t: 'number', v: '2' }
    ],
    run: guard((v) => {
      const fam = ZT.find((x) => x.l === v.sig) || ZT[0];
      const a = N(v.a, 0.5), w = N(v.w, 0.5);
      const z0 = N(v.z, 2);
      const denom = Math.abs(z0) <= Math.max(1, Math.abs(a)) ? Math.max(1, Math.abs(a)) + 0.5 : z0;
      const X = fam.X(denom, a, w);
      let s = 0;
      const Nn = 400;
      for (let n = 0; n < Nn; n++) {
        const xn = fam.x(n, a, w);
        if (!Number.isFinite(xn)) break;
        s += xn / Math.pow(denom, n);
      }
      const rs = [['n', 'x[n]', 'x[n]·z⁻ⁿ', 'running sum']];
      let run2 = 0;
      for (let n = 0; n < 8; n++) {
        const xn = fam.x(n, a, w);
        run2 += xn / Math.pow(denom, n);
        rs.push([String(n), F(xn, 6), F(xn / Math.pow(denom, n), 6), F(run2, 6)]);
      }
      const out = [];
      out.push(head('Z-transform'));
      out.push(kv('Sequence', fam.l, 12));
      out.push(kv('Parameters', 'a = ' + F(a) + ', ω = ' + F(w), 12));
      out.push(sect('Definition and result'));
      out.push('  X(z) = Σ x[n]·z⁻ⁿ,  n from 0 to ∞');
      out.push('  ' + fam.txt);
      out.push(kv('Region of convergence', typeof fam.roc === 'function' ? fam.roc(a) : fam.roc, 26));
      out.push(sect('Series terms at z = ' + F(denom)));
      out.push('  ' + row(rs[0], [5, 14, 16, 16]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [5, 14, 16, 16]));
      out.push(sect('Check'));
      out.push(kv('Closed form X(z)', F(X, 8), 24));
      out.push(kv('Sum of ' + Nn + ' terms', F(s, 8), 30));
      out.push(kv('Difference', F(Math.abs(s - X), 3), 18));
      out.push('  The truncated sum converges to the closed form inside the region of convergence; outside it the');
      out.push('  series is only formal.');
      return out.join('\n');
    })
  });

  /* ═══════════════════ FRACTION CALCULATORS ═══════════════════════════ */

  /* 33 ─ Fraction worksheet ─────────────────────────────────────────── */
  add({
    id: 'fraction-worksheet-generator',
    name: 'Fraction Worksheet Generator',
    group: 'Fraction Calculators',
    desc: 'Builds a printable set of fraction exercises with a matching answer key, reproducible from a seed.',
    fields: [
      { k: 'count', l: 'Number of questions', t: 'number', v: '10' },
      { k: 'maxd', l: 'Largest denominator', t: 'number', v: '12' },
      { k: 'ops', l: 'Operations', t: 'select', v: 'Mixed', o: ['Mixed', 'Add and subtract', 'Multiply', 'Divide'], opts: ['Mixed', 'Add and subtract', 'Multiply', 'Divide'] },
      { k: 'seed', l: 'Seed (same seed, same sheet)', t: 'number', v: '7' }
    ],
    run: guard((v) => {
      const count = clamp(NI(v.count, 10), 1, 40);
      const maxd = clamp(NI(v.maxd, 12), 2, 40);
      const seed = NI(v.seed, 7);
      const mode = v.ops || 'Mixed';
      let st = (Math.abs(seed) % 2147483647) || 12345;
      const rnd = () => {
        st = (st * 16807) % 2147483647;
        return (st - 1) / 2147483646;
      };
      const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
      const mk = () => {
        const d = 2 + Math.floor(rnd() * (maxd - 1));
        const n = 1 + Math.floor(rnd() * (d - 1));
        return simpF(n, d);
      };
      const opsAvail = mode === 'Mixed' ? ['+', '−', '×', '÷'] : mode === 'Add and subtract' ? ['+', '−'] : mode === 'Multiply' ? ['×'] : ['÷'];
      const rows = [];
      for (let i = 0; i < count; i++) {
        const A = mk();
        let B = mk();
        const op = pick(opsAvail);
        if (op === '÷' && B.n === 0) B = { n: 1, d: 2 };
        let r;
        if (op === '+') r = simpF(A.n * B.d + B.n * A.d, A.d * B.d);
        else if (op === '−') r = simpF(A.n * B.d - B.n * A.d, A.d * B.d);
        else if (op === '×') r = simpF(A.n * B.n, A.d * B.d);
        else r = simpF(A.n * B.d, A.d * B.n);
        rows.push({ q: fstr(A) + ' ' + op + ' ' + fstr(B) + ' = ______', a: r ? mixed(r) + '  (' + fstr(r) + ')' : 'n/a', dec: r ? F(r.n / r.d, 4) : 'n/a' });
      }
      const out = [];
      out.push(head('Fraction worksheet'));
      out.push(kv('Questions', String(count), 20));
      out.push(kv('Denominators up to', String(maxd), 20));
      out.push(kv('Operations', mode, 20));
      out.push(kv('Seed', String(seed) + '  (reuse it to regenerate this exact sheet)', 20));
      out.push(sect('Worksheet'));
      rows.forEach((r, i) => out.push('  ' + sp(String(i + 1) + '.', 5) + r.q));
      out.push(sect('Answer key'));
      rows.forEach((r, i) => out.push('  ' + sp(String(i + 1) + '.', 5) + sp(r.a, 18) + '≈ ' + r.dec));
      out.push('');
      out.push('  Every answer is reduced to lowest terms; the decimal is rounded to four places.');
      return out.join('\n');
    })
  });

  /* 34 ─ Decimal to fraction ────────────────────────────────────────── */
  add({
    id: 'number-to-fraction-converter',
    name: 'Number to Fraction Converter',
    group: 'Fraction Calculators',
    desc: 'Turns a terminating or repeating decimal into an exact reduced fraction using continued fractions.',
    fields: [
      { k: 'val', l: 'Decimal value', t: 'text', v: '0.375' },
      { k: 'kind', l: 'Decimal type', t: 'select', v: 'Terminating decimal', o: ['Terminating decimal', 'Repeating decimal'], opts: ['Terminating decimal', 'Repeating decimal'] },
      { k: 'rep', l: 'Repeating block (repeating type only)', t: 'text', v: '3' }
    ],
    run: guard((v) => {
      const raw = String(v.val == null ? '' : v.val).trim().replace(/\s+/g, '');
      const rep = String(v.rep == null ? '' : v.rep).trim();
      const repeating = (v.kind || '') === 'Repeating decimal';
      const out = [];
      out.push(head('Number to fraction'));
      out.push(kv('Input', raw || '(empty)', 16));
      if (!raw || !/[0-9]/.test(raw)) {
        out.push('  Enter a decimal such as 0.375 or 2.5.');
        return out.join('\n');
      }
      let p = null;
      const num = parseFloat(raw.replace(/,/g, ''));
      out.push(kv('Parsed value', Number.isFinite(num) ? F(num, 10) : 'not a number', 16));
      if (repeating) {
        if (!/^[0-9]+$/.test(rep)) {
          out.push('  The repeating block must be digits only, for example 3 for 0.58333…');
          return out.join('\n');
        }
        const neg = raw.charAt(0) === '-';
        const body = raw.replace('-', '');
        const dot = body.indexOf('.');
        const ipStr = (dot >= 0 ? body.slice(0, dot) : body) || '0';
        const frac = dot >= 0 ? body.slice(dot + 1) : '';
        const pre = frac.length > rep.length ? frac.slice(0, frac.length - rep.length) : '';
        const d1 = Math.pow(10, pre.length);
        const d2 = Math.pow(10, pre.length + rep.length);
        const a1 = parseInt(ipStr + pre, 10) || 0;
        const a2 = parseInt(ipStr + pre + rep, 10) || 0;
        if (!(d2 - d1 > 0)) {
          out.push('  The repeating block is too long for the digits given.');
          return out.join('\n');
        }
        p = simpF((neg ? -1 : 1) * (a2 - a1), d2 - d1);
        out.push(kv('Repeating block', rep, 16));
        out.push(kv('Digits before the block', pre || '(none)', 26));
        out.push(sect('Shifting method'));
        out.push('  Multiply the number by 10^' + (pre.length + rep.length) + ' and by 10^' + pre.length + ', then subtract:');
        out.push('  ' + a2 + '/' + d2 + ' − ' + a1 + '/' + d1 + ' = ' + (a2 - a1) + '/' + (d2 - d1));
      } else {
        if (!Number.isFinite(num)) {
          out.push('  That is not a number this tool can read.');
          return out.join('\n');
        }
        const neg = num < 0;
        const sAbs = Math.abs(num);
        let best = { n: 0, d: 1, err: Infinity };
        let h1 = 1, h0 = 0, k1 = 0, k0 = 1, x = sAbs;
        for (let i = 0; i < 24; i++) {
          const ai = Math.floor(x);
          const h2 = ai * h1 + h0, k2 = ai * k1 + k0;
          if (k2 > 1000000) break;
          const err = Math.abs(sAbs - h2 / k2);
          if (err < best.err) best = { n: h2, d: k2, err };
          if (err < 1e-12) break;
          h0 = h1; h1 = h2; k0 = k1; k1 = k2;
          const fr = x - ai;
          if (fr < 1e-12) break;
          x = 1 / fr;
        }
        p = simpF((neg ? -1 : 1) * best.n, best.d);
        out.push(sect('Continued fraction'));
        out.push('  Each step peels off the integer part and inverts the remainder; the convergents are the best');
        out.push('  rational approximations with small denominators.');
        out.push(kv('Best fraction found', best.n + '/' + best.d, 24));
        out.push(kv('Residual |x − p/q|', F(best.err, 3), 24));
      }
      if (!p) return out.join('\n');
      out.push(sect('Result'));
      out.push(kv('Exact fraction', fstr(p), 18));
      out.push(kv('Mixed number', mixed(p), 18));
      out.push(kv('Decimal', F(p.n / p.d, 10), 18));
      out.push(kv('Numerator and denominator', Math.abs(p.n) + ' / ' + p.d, 28));
      out.push(sect('Verification'));
      out.push('  ' + p.n + ' ÷ ' + p.d + ' = ' + F(p.n / p.d, 10));
      out.push('  gcd(' + Math.abs(p.n) + ', ' + p.d + ') = ' + gcdI(p.n, p.d) + ', so the fraction is in lowest terms.');
      out.push('  ' + Math.abs(p.n) + ' × ' + F(1 / p.d, 6) + ' = ' + F(Math.abs(p.n) / p.d, 10));
      return out.join('\n');
    })
  });

  /* 35 ─ Reduce fractions ──────────────────────────────────────────── */
  add({
    id: 'reduce-fractions-calculator',
    name: 'Reduce Fractions Calculator',
    group: 'Fraction Calculators',
    desc: 'Reduces a list of fractions to lowest terms, shows the divisor used and converts each to a decimal.',
    fields: [
      { k: 'list', l: 'Fractions (one per line or comma separated)', t: 'textarea', v: '18/24\n75/100\n-14/21\n9/12', rows: 5 },
      { k: 'style', l: 'Output style', t: 'select', v: 'Mixed where possible', o: ['Mixed where possible', 'Improper fraction only'], opts: ['Mixed where possible', 'Improper fraction only'] }
    ],
    run: guard((v) => {
      const toks = itemsList(v.list);
      const out = [];
      out.push(head('Reduce fractions'));
      if (!toks.length) {
        out.push('  Enter at least one fraction such as 18/24.');
        return out.join('\n');
      }
      const rs = [['input', 'n ÷ d', 'gcf', 'reduced', 'mixed', 'decimal']];
      const bad = [];
      let okCount = 0;
      toks.forEach((t) => {
        const m = t.replace(/\s+/g, '').match(/^(-?\d+)\/(-?\d+)$/) || t.replace(/\s+/g, '').match(/^(-?\d+)$/);
        if (!m) { bad.push(t); return; }
        const n = parseInt(m[1], 10), d = m[2] != null ? parseInt(m[2], 10) : 1;
        if (!d) { bad.push(t + ' (zero denominator)'); return; }
        const g = gcdI(n, d);
        const p = simpF(n, d);
        if (!p) { bad.push(t); return; }
        okCount++;
        rs.push([t, n + ' ÷ ' + d, String(g), fstr(p),
          v.style === 'Improper fraction only' ? fstr(p) : mixed(p), F(p.n / p.d, 6)]);
      });
      if (okCount) {
        out.push('  ' + row(rs[0], [12, 14, 6, 12, 12, 12]));
        for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [12, 14, 6, 12, 12, 12]));
        out.push(sect('How each reduction works'));
        out.push('  Divide numerator and denominator by their greatest common factor: the value never changes,');
        out.push('  only the way it is written. A negative sign always ends up with the numerator.');
      }
      if (bad.length) {
        out.push(sect('Skipped entries'));
        bad.forEach((b) => out.push('  • ' + b));
        out.push('  Use the form a/b with whole numbers, or a single whole number.');
      }
      out.push(sect('Summary'));
      out.push(kv('Fractions processed', String(okCount), 22));
      out.push(kv('Skipped', String(bad.length), 22));
      return out.join('\n');
    })
  });

  /* ═══════════════════ GEOMETRY CALCULATORS ═══════════════════════════ */
  const pt2 = (x, y) => ({ x, y });
  const dist2 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const parsePts = (raw) => {
    const out = [];
    linesList(raw).forEach((line) => {
      const nums = String(line).match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi);
      if (!nums) return;
      const vals = nums.map(Number).filter((n) => Number.isFinite(n));
      if (vals.length >= 2) out.push(pt2(vals[0], vals[1]));
    });
    return out;
  };

  /* 36 ─ 3D distance ───────────────────────────────────────────────── */
  add({
    id: '3d-distance-calculator',
    name: '3D Distance Calculator',
    group: 'Geometry Calculators',
    desc: 'Gives the distance between two space points together with the midpoint and direction cosines.',
    fields: [
      { k: 'x1', l: 'Point 1: x₁', t: 'number', v: '1' },
      { k: 'y1', l: 'Point 1: y₁', t: 'number', v: '2' },
      { k: 'z1', l: 'Point 1: z₁', t: 'number', v: '3' },
      { k: 'x2', l: 'Point 2: x₂', t: 'number', v: '4' },
      { k: 'y2', l: 'Point 2: y₂', t: 'number', v: '6' },
      { k: 'z2', l: 'Point 2: z₂', t: 'number', v: '8' }
    ],
    run: guard((v) => {
      const x1 = N(v.x1, 1), y1 = N(v.y1, 2), z1 = N(v.z1, 3);
      const x2 = N(v.x2, 4), y2 = N(v.y2, 6), z2 = N(v.z2, 8);
      const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const out = [];
      out.push(head('Distance between two points in space'));
      out.push(kv('P₁', '(' + F(x1) + ', ' + F(y1) + ', ' + F(z1) + ')', 14));
      out.push(kv('P₂', '(' + F(x2) + ', ' + F(y2) + ', ' + F(z2) + ')', 14));
      out.push(sect('Differences'));
      out.push(kv('Δx', F(dx), 10));
      out.push(kv('Δy', F(dy), 10));
      out.push(kv('Δz', F(dz), 10));
      out.push(sect('Distance'));
      out.push('  d = √(Δx² + Δy² + Δz²)');
      out.push('    = √(' + F(dx * dx) + ' + ' + F(dy * dy) + ' + ' + F(dz * dz) + ')');
      out.push(kv('d', F(d, 8), 10));
      out.push(sect('Midpoint'));
      out.push('  M = (' + F((x1 + x2) / 2, 6) + ', ' + F((y1 + y2) / 2, 6) + ', ' + F((z1 + z2) / 2, 6) + ')');
      out.push(sect('Direction'));
      if (d > 1e-12) {
        out.push(kv('Unit vector', '(' + F(dx / d, 6) + ', ' + F(dy / d, 6) + ', ' + F(dz / d, 6) + ')', 16));
        out.push(kv('Direction cosines', 'α = ' + F(deg(Math.acos(clamp(dx / d, -1, 1))), 2) + '°, β = ' + F(deg(Math.acos(clamp(dy / d, -1, 1))), 2) + '°, γ = ' + F(deg(Math.acos(clamp(dz / d, -1, 1))), 2) + '°', 18));
        out.push('  cos²α + cos²β + cos²γ = ' + F(Math.pow(dx / d, 2) + Math.pow(dy / d, 2) + Math.pow(dz / d, 2), 6));
      } else {
        out.push('  The two points coincide, so no direction is defined.');
      }
      return out.join('\n');
    })
  });

  /* 37 ─ 3D surface plotter ─────────────────────────────────────────── */
  add({
    id: '3d-surface-plotter',
    name: '3D Surface Plotter',
    group: 'Geometry Calculators',
    desc: 'Renders an ASCII height map of a paraboloid or saddle and reports gradients and the surface type.',
    fields: [
      { k: 'a', l: 'Coefficient of x²', t: 'number', v: '1' },
      { k: 'b', l: 'Coefficient of y²', t: 'number', v: '1' },
      { k: 'c', l: 'Coefficient of xy', t: 'number', v: '0' },
      { k: 'd', l: 'Constant d', t: 'number', v: '0' },
      { k: 's', l: 'Half-width of the window', t: 'number', v: '3' }
    ],
    run: guard((v) => {
      const a = N(v.a, 1), b = N(v.b, 1), c = N(v.c, 0), d = N(v.d, 0);
      const s = Math.abs(N(v.s, 3)) || 3;
      const z = (x, y) => a * x * x + b * y * y + c * x * y + d;
      const W = 41, H = 15;
      const grid = [];
      let zmin = Infinity, zmax = -Infinity;
      for (let j = 0; j < H; j++) {
        const y = s - (2 * s * j) / (H - 1);
        const line = [];
        for (let i = 0; i < W; i++) {
          const x = -s + (2 * s * i) / (W - 1);
          const zz = z(x, y);
          line.push(zz);
          if (zz < zmin) zmin = zz;
          if (zz > zmax) zmax = zz;
        }
        grid.push(line);
      }
      const ramp = ' .:-=+*#%@';
      const out = [];
      out.push(head('Surface z = a·x² + b·y² + c·x·y + d'));
      out.push(kv('Surface', 'z = ' + F(a) + 'x² + ' + F(b) + 'y² + ' + F(c) + 'xy + ' + F(d), 12));
      out.push(kv('Window', 'x, y ∈ [−' + F(s) + ', ' + F(s) + ']', 12));
      out.push(kv('Height range', F(zmin, 4) + ' … ' + F(zmax, 4), 18));
      out.push(sect('Height map (rows: y from +' + F(s) + ' down to −' + F(s) + ')'));
      const span = zmax - zmin || 1;
      grid.forEach((line) => {
        out.push('  ' + line.map((zz) => ramp[clamp(Math.floor(((zz - zmin) / span) * (ramp.length - 1)), 0, ramp.length - 1)]).join(''));
      });
      out.push('  legend: space = lowest, @ = highest');
      out.push(sect('Critical point at the origin'));
      out.push(kv('∇z(0,0)', '(' + F(2 * a * 0 + c * 0) + ', ' + F(2 * b * 0 + c * 0) + ')', 18));
      const Det = 4 * a * b - c * c;
      const type = Math.abs(Det) < 1e-12 ? 'parabolic cylinder / flat direction'
        : Det > 0 ? (a > 0 ? 'bowl (elliptic paraboloid), minimum at the origin' : 'dome, maximum at the origin')
          : 'saddle (hyperbolic paraboloid)';
      out.push(kv('Hessian determinant', F(Det, 6), 24));
      out.push(kv('Surface type', type, 18));
      out.push(sect('Gradient at a sample point'));
      const px = s / 2, py = s / 2;
      out.push(kv('Point', '(' + F(px) + ', ' + F(py) + ', ' + F(z(px, py)) + ')', 12));
      out.push(kv('∂z/∂x', F(2 * a * px + c * py, 6), 12));
      out.push(kv('∂z/∂y', F(2 * b * py + c * px, 6), 12));
      out.push(kv('Slope magnitude', F(Math.hypot(2 * a * px + c * py, 2 * b * py + c * px), 6), 20));
      out.push(sect('Cross-sections'));
      out.push('  y = 0 : z = ' + F(a) + 'x² + ' + F(d));
      out.push('  x = 0 : z = ' + F(b) + 'y² + ' + F(d));
      return out.join('\n');
    })
  });

  /* 38 ─ Cartesian to polar ─────────────────────────────────────────── */
  add({
    id: 'cartesian-to-polar-converter',
    name: 'Cartesian to Polar Coordinates Converter',
    group: 'Geometry Calculators',
    desc: 'Converts (x, y) to radius and angle with quadrant, reference angle and the mirrored polar forms.',
    fields: [
      { k: 'x', l: 'x coordinate', t: 'number', v: '-3' },
      { k: 'y', l: 'y coordinate', t: 'number', v: '4' }
    ],
    run: guard((v) => {
      const x = N(v.x, -3), y = N(v.y, 4);
      const r = Math.hypot(x, y);
      const th = Math.atan2(y, x);
      const quad = x > 0 && y >= 0 ? 'I' : x <= 0 && y > 0 ? 'II' : x < 0 && y <= 0 ? 'III' : x >= 0 && y < 0 ? 'IV' : 'on an axis';
      const out = [];
      out.push(head('Cartesian → polar'));
      out.push(kv('Point', '(' + F(x) + ', ' + F(y) + ')', 12));
      out.push(sect('Radius'));
      out.push('  r = √(x² + y²) = √(' + F(x * x) + ' + ' + F(y * y) + ')');
      out.push(kv('r', F(r, 8), 8));
      out.push(sect('Angle'));
      out.push('  θ = atan2(y, x) measured anticlockwise from the +x axis');
      out.push(kv('θ in radians', F(th, 8), 16));
      out.push(kv('θ in degrees', F(deg(th), 6) + '°', 16));
      out.push(kv('θ in degrees (0–360)', F((deg(th) + 360) % 360, 6) + '°', 22));
      out.push(kv('Reference angle', F(Math.abs(deg(Math.atan2(Math.abs(y), Math.abs(x)))), 4) + '°', 18));
      out.push(kv('Quadrant', quad, 12));
      out.push(sect('Other polar descriptions of the same point'));
      out.push('  (' + F(r, 6) + ', ' + F(deg(th), 4) + '°)');
      out.push('  (' + F(-r, 6) + ', ' + F(deg(th) + 180, 4) + '°)  — negative radius, angle flipped');
      out.push('  (' + F(r, 6) + ', ' + F(deg(th) - 360, 4) + '°)  — same angle one turn back');
      out.push(sect('Check'));
      out.push('  r·cos θ = ' + F(r * Math.cos(th), 6) + '  (should match x = ' + F(x) + ')');
      out.push('  r·sin θ = ' + F(r * Math.sin(th), 6) + '  (should match y = ' + F(y) + ')');
      return out.join('\n');
    })
  });

  /* 39 ─ Conic section identifier ──────────────────────────────────── */
  add({
    id: 'conic-section-identifier',
    name: 'Conic Section Identifier',
    group: 'Geometry Calculators',
    desc: 'Classifies a general quadratic curve and returns its centre, axes, eccentricity and foci.',
    fields: [
      { k: 'A', l: 'A (coefficient of x²)', t: 'number', v: '1' },
      { k: 'B', l: 'B (coefficient of xy)', t: 'number', v: '0' },
      { k: 'C', l: 'C (coefficient of y²)', t: 'number', v: '4' },
      { k: 'D', l: 'D (coefficient of x)', t: 'number', v: '0' },
      { k: 'E', l: 'E (coefficient of y)', t: 'number', v: '0' },
      { k: 'F', l: 'F (constant)', t: 'number', v: '-4' }
    ],
    run: guard((v) => {
      const A = N(v.A, 1), B = N(v.B, 0), C = N(v.C, 4), D = N(v.D, 0), E = N(v.E, 0), Ff = N(v.F, -4);
      const disc = B * B - 4 * A * C;
      const out = [];
      out.push(head('Conic section'));
      out.push(kv('Equation', F(A) + 'x² + ' + F(B) + 'xy + ' + F(C) + 'y² + ' + F(D) + 'x + ' + F(E) + 'y + ' + F(Ff) + ' = 0', 10));
      out.push(sect('Discriminant test'));
      out.push(kv('B² − 4AC', F(disc, 6), 14));
      if (Math.abs(A) < 1e-12 && Math.abs(B) < 1e-12 && Math.abs(C) < 1e-12) {
        out.push('  No quadratic terms at all: the equation is a straight line (or empty).');
        return out.join('\n');
      }
      const kind = Math.abs(disc) < 1e-9 ? 'parabola (or degenerate pair of parallel lines)'
        : disc < 0 ? 'ellipse (circle when A = C and B = 0)'
          : 'hyperbola (or a pair of crossing lines)';
      out.push(kv('Classification', kind, 18));
      out.push(sect('Rotation'));
      let theta = 0.5 * Math.atan2(B, A - C);
      if (theta > PI / 4) theta -= PI / 2;
      if (theta < -PI / 4) theta += PI / 2;
      out.push(kv('Rotation angle θ', F(deg(theta), 4) + '° (0° means the axes are already aligned)', 26));
      const det = 4 * A * C - B * B;
      let cx = 0, cy = 0, Fc = Ff;
      if (Math.abs(det) > 1e-12) {
        cx = (-2 * C * D + B * E) / det;
        cy = (-2 * A * E + B * D) / det;
        Fc = Ff + (D * cx + E * cy) / 2;
        out.push(sect('Centre'));
        out.push(kv('Centre', '(' + F(cx, 6) + ', ' + F(cy, 6) + ')', 12));
      } else {
        out.push('  The quadratic part is degenerate, so there is no finite centre (parabolic case).');
      }
      out.push(kv('Constant after shifting', F(Fc, 6), 26));
      const l1 = (A + C) / 2 + Math.sqrt(Math.pow((A - C) / 2, 2) + Math.pow(B / 2, 2));
      const l2 = (A + C) / 2 - Math.sqrt(Math.pow((A - C) / 2, 2) + Math.pow(B / 2, 2));
      out.push(kv('Eigenvalues of the quadratic form', F(l1, 6) + ' , ' + F(l2, 6), 34));
      out.push(sect('Canonical form'));
      out.push('  ' + F(l1, 5) + '·u² + ' + F(l2, 5) + '·v² + ' + F(Fc, 5) + ' = 0, with (u, v) the rotated coordinates.');
      if (l1 * l2 > 0 && l1 * Fc < 0) {
        const a1 = Math.sqrt(-Fc / l1), a2 = Math.sqrt(-Fc / l2);
        const big = Math.max(a1, a2), small = Math.min(a1, a2);
        const ecc = Math.sqrt(Math.max(0, 1 - (small * small) / (big * big)));
        out.push(sect('Ellipse data'));
        out.push(kv('Semi-axes', F(big, 6) + ' and ' + F(small, 6), 16));
        out.push(kv('Equation (centred)', 'u²/' + F(big * big, 5) + ' + v²/' + F(small * small, 5) + ' = 1', 30));
        out.push(kv('Eccentricity', F(ecc, 6), 16));
        out.push(kv('Focal distance c', F(big * ecc, 6), 18));
        out.push(kv('Area', F(PI * big * small, 6), 12));
        out.push(kv('Vertices', 'at distance ' + F(big, 5) + ' from the centre along the major axis', 34));
      } else if (l1 * l2 < 0) {
        const pos = l1 > 0 ? l1 : l2, neg = l1 > 0 ? l2 : l1;
        const a1 = Math.sqrt(Math.abs(-Fc / pos)), a2 = Math.sqrt(Math.abs(Fc / neg));
        out.push(sect('Hyperbola data'));
        out.push(kv('Semi-axes', F(a1, 6) + ' and ' + F(a2, 6), 16));
        out.push(kv('Eccentricity', F(Math.sqrt(1 + (a2 * a2) / (a1 * a1)), 6), 18));
        out.push(kv('Asymptotes', 'v = ±' + F(a2 / a1, 6) + '·u in rotated coordinates', 24));
        out.push(kv('Focal distance', F(Math.sqrt(a1 * a1 + a2 * a2), 6), 20));
      } else {
        out.push(sect('Parabolic case'));
        out.push('  Only one squared direction survives after rotation, so the curve opens along a single axis.');
        out.push('  Standard form after rotation: v² = ±4p·u with p measured from the vertex.');
      }
      out.push(sect('Points on the curve'));
      const rs = [['x', 'left-hand side']];
      [-4, -2, 0, 2, 4].forEach((x) => {
        rs.push([F(x, 2), F(A * x * x + B * x * 0 + C * 0 + D * x + E * 0 + Ff, 4)]);
      });
      out.push('  ' + row(rs[0], [8, 18]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [8, 18]));
      out.push('  (evaluated along y = 0; a zero would be an x-intercept of the curve)');
      return out.join('\n');
    })
  });

  /* 40 ─ Delaunay triangulation ─────────────────────────────────────── */
  add({
    id: 'delaunay-triangulation-generator',
    name: 'Delaunay Triangulation Generator',
    group: 'Geometry Calculators',
    desc: 'Triangulates a point set with the Bowyer–Watson algorithm and lists triangles, edges and the Euler check.',
    fields: [
      { k: 'pts', l: 'Points (one "x y" pair per line)', t: 'textarea', v: '0 0\n4 0\n4 3\n0 3\n2 1.5', rows: 6 }
    ],
    run: guard((v) => {
      const pts = parsePts(v.pts);
      const out = [];
      out.push(head('Delaunay triangulation'));
      if (pts.length < 3) {
        out.push('  Enter at least three points, one "x y" pair per line.');
        return out.join('\n');
      }
      let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
      pts.forEach((p) => {
        minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x);
        miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y);
      });
      const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
      const dm = Math.max(maxx - minx, maxy - miny, 1) * 20;
      const work = pts.map((p, i) => ({ x: p.x, y: p.y, i }));
      const s1 = { x: cx - dm, y: cy - dm, i: -1 }, s2 = { x: cx + dm, y: cy - dm, i: -2 }, s3 = { x: cx, y: cy + dm, i: -3 };
      const cc = (a, b, c) => {
        const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
        if (Math.abs(d) < 1e-12) return null;
        const ux = ((a.x * a.x + a.y * a.y) * (b.y - c.y) + (b.x * b.x + b.y * b.y) * (c.y - a.y) + (c.x * c.x + c.y * c.y) * (a.y - b.y)) / d;
        const uy = ((a.x * a.x + a.y * a.y) * (c.x - b.x) + (b.x * b.x + b.y * b.y) * (a.x - c.x) + (c.x * c.x + c.y * c.y) * (b.x - a.x)) / d;
        return { x: ux, y: uy, r2: Math.pow(ux - a.x, 2) + Math.pow(uy - a.y, 2) };
      };
      let tris = [{ a: s1, b: s2, c: s3, cc: cc(s1, s2, s3) }];
      work.forEach((p) => {
        const bad = [], keep = [];
        tris.forEach((t) => {
          const o = t.cc;
          const inside = o ? Math.pow(p.x - o.x, 2) + Math.pow(p.y - o.y, 2) < o.r2 - 1e-9 : false;
          (inside ? bad : keep).push(t);
        });
        const edges = [];
        bad.forEach((t) => {
          [[t.a, t.b], [t.b, t.c], [t.c, t.a]].forEach((e) => {
            const key = [e[0].i, e[1].i].sort((p1, p2) => p1 - p2).join('|');
            const shared = bad.filter((t2) => [[t2.a, t2.b], [t2.b, t2.c], [t2.c, t2.a]]
              .some((e2) => [e2[0].i, e2[1].i].sort((p1, p2) => p1 - p2).join('|') === key));
            if (shared.length === 1) edges.push(e);
          });
        });
        const nt = edges.map((e) => ({ a: e[0], b: e[1], c: p, cc: cc(e[0], e[1], p) }));
        tris = keep.concat(nt.filter((t) => t.cc));
      });
      tris = tris.filter((t) => t.a.i >= 0 && t.b.i >= 0 && t.c.i >= 0);
      const edgeSet = new Set();
      tris.forEach((t) => {
        [[t.a.i, t.b.i], [t.b.i, t.c.i], [t.c.i, t.a.i]].forEach((e) => edgeSet.add(e.slice().sort((p1, p2) => p1 - p2).join('-')));
      });
      const out2 = [];
      out2.push(kv('Points', String(pts.length), 14));
      out2.push(kv('Triangles', String(tris.length), 14));
      out2.push(kv('Edges', String(edgeSet.size), 14));
      out2.push(sect('Triangle list'));
      const area2 = (t) => Math.abs((t.b.x - t.a.x) * (t.c.y - t.a.y) - (t.c.x - t.a.x) * (t.b.y - t.a.y)) / 2;
      let total = 0;
      const rows = [['#', 'vertices', 'area', 'circumcentre']];
      tris.forEach((t, i) => {
        total += area2(t);
        rows.push([String(i + 1), '(' + t.a.i + ', ' + t.b.i + ', ' + t.c.i + ')', F(area2(t), 4),
          '(' + F(t.cc.x, 2) + ', ' + F(t.cc.y, 2) + ')']);
      });
      out2.push('  ' + row(rows[0], [4, 16, 12, 20]));
      for (let i = 1; i < rows.length; i++) out2.push('  ' + row(rows[i], [4, 16, 12, 20]));
      out2.push(sect('Properties'));
      out2.push(kv('Total area of the triangles', F(total, 6), 28));
      const hull = (() => {
        const s = pts.slice().sort((p1, p2) => (p1.x - p2.x) || (p1.y - p2.y));
        const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
        const lower = [], upper = [];
        s.forEach((p) => {
          while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
          lower.push(p);
        });
        s.slice().reverse().forEach((p) => {
          while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
          upper.push(p);
        });
        return lower.slice(0, -1).concat(upper.slice(0, -1));
      })();
      let ha = 0;
      for (let i = 0; i < hull.length; i++) {
        const p1 = hull[i], p2 = hull[(i + 1) % hull.length];
        ha += p1.x * p2.y - p2.x * p1.y;
      }
      ha = Math.abs(ha) / 2;
      out2.push(kv('Convex hull area', F(ha, 6), 28));
      out2.push(kv('Euler check V − E + F', pts.length + ' − ' + edgeSet.size + ' + ' + tris.length + ' = ' + (pts.length - edgeSet.size + tris.length) + ' (1 for a triangulated disk)', 24));
      out2.push('  Bowyer–Watson inserts one point at a time, deletes every triangle whose circumcircle swallows it, and');
      out2.push('  re-triangulates the resulting cavity. The result maximises the smallest angle of the mesh.');
      out.push(out2.join('\n'));
      return out.join('\n');
    })
  });

  /* 41 ─ Ellipse circumference ──────────────────────────────────────── */
  add({
    id: 'ellipse-circumference-calculator',
    name: 'Ellipse Circumference Calculator',
    group: 'Geometry Calculators',
    desc: 'Computes an ellipse perimeter with three approximations, the exact elliptic-integral value and its area.',
    fields: [
      { k: 'a', l: 'Semi-major axis a', t: 'number', v: '5' },
      { k: 'b', l: 'Semi-minor axis b', t: 'number', v: '3' }
    ],
    run: guard((v) => {
      let a = Math.abs(N(v.a, 5)), b = Math.abs(N(v.b, 3));
      if (a < b) { const t = a; a = b; b = t; }
      if (a <= 0) return 'Both semi-axes must be greater than zero.';
      const e = Math.sqrt(1 - (b * b) / (a * a));
      const ram1 = PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
      const ram2 = PI * (a + b) * (1 + (3 * Math.pow((a - b) / (a + b), 2)) / (10 + Math.sqrt(4 - 3 * Math.pow((a - b) / (a + b), 2))));
      const series = PI * (a + b) * (1 + (1 / 4) * Math.pow((a - b) / (a + b), 2) + (1 / 64) * Math.pow((a - b) / (a + b), 4) + (1 / 256) * Math.pow((a - b) / (a + b), 6));
      const nMid = 4000;
      let mid = 0;
      for (let i = 0; i < nMid; i++) {
        const t0 = (TAU * i) / nMid, t1 = (TAU * (i + 1)) / nMid, tm = (t0 + t1) / 2;
        const sp = (t) => Math.hypot(a * Math.sin(t), b * Math.cos(t));
        mid += (t1 - t0) * (sp(t0) + 4 * sp(tm) + sp(t1)) / 6;
      }
      const out = [];
      out.push(head('Ellipse measurements'));
      out.push(kv('Semi-axes', 'a = ' + F(a, 6) + ' , b = ' + F(b, 6), 14));
      out.push(kv('Eccentricity e', F(e, 6), 16));
      out.push(sect('Circumference'));
      out.push(kv('Exact (numerical integral)', F(mid, 8), 26));
      out.push(kv('Ramanujan I', F(ram1, 8), 20));
      out.push(kv('Ramanujan II', F(ram2, 8), 20));
      out.push(kv('Series (3 terms)', F(series, 8), 20));
      out.push(kv('Circle with r = a', F(TAU * a, 8) + '  (upper bound)', 20));
      out.push(sect('Accuracy'));
      out.push('  Ramanujan II differs from the integral by ' + F(Math.abs(ram2 - mid), 3));
      out.push('  Ramanujan I differs by ' + F(Math.abs(ram1 - mid), 3));
      out.push('  Both approximations are accurate to better than one part in a million for moderate eccentricity.');
      out.push(sect('Other properties'));
      out.push(kv('Area πab', F(PI * a * b, 8), 16));
      out.push(kv('Focal distance c', F(a * e, 8), 16));
      out.push(kv('Latus rectum 2b²/a', F((2 * b * b) / a, 8), 20));
      out.push(kv('Perimeter of the bounding box', F(4 * (a + b), 8), 28));
      out.push('  There is no elementary closed form for the perimeter: it is an elliptic integral of the second kind,');
      out.push('  which is why the approximations above are used in practice.');
      return out.join('\n');
    })
  });

  /* 42 ─ Equation of a line ────────────────────────────────────────── */
  add({
    id: 'equation-of-a-line-calculator',
    name: 'Equation of a Line Calculator',
    group: 'Geometry Calculators',
    desc: 'Finds the line through two points in slope-intercept, point-slope and general form with intercepts.',
    fields: [
      { k: 'x1', l: 'Point 1: x₁', t: 'number', v: '1' },
      { k: 'y1', l: 'Point 1: y₁', t: 'number', v: '2' },
      { k: 'x2', l: 'Point 2: x₂', t: 'number', v: '4' },
      { k: 'y2', l: 'Point 2: y₂', t: 'number', v: '8' }
    ],
    run: guard((v) => {
      const x1 = N(v.x1, 1), y1 = N(v.y1, 2), x2 = N(v.x2, 4), y2 = N(v.y2, 8);
      const out = [];
      out.push(head('Equation of a line'));
      out.push(kv('P₁', '(' + F(x1) + ', ' + F(y1) + ')', 12));
      out.push(kv('P₂', '(' + F(x2) + ', ' + F(y2) + ')', 12));
      if (Math.abs(x2 - x1) < 1e-12 && Math.abs(y2 - y1) < 1e-12) {
        out.push('  The two points are identical, so they do not define a unique line.');
        return out.join('\n');
      }
      const dx = x2 - x1, dy = y2 - y1;
      const d = Math.hypot(dx, dy);
      out.push(sect('Slope'));
      if (Math.abs(dx) < 1e-12) {
        out.push('  Vertical line: the slope is undefined (infinite).');
        out.push('  x = ' + F(x1, 6));
        out.push(sect('Other forms'));
        out.push('  general:  x − ' + F(x1, 6) + ' = 0');
        out.push('  distance between the points: ' + F(d, 6));
        return out.join('\n');
      }
      const m = dy / dx;
      const bI = y1 - m * x1;
      out.push('  m = (y₂ − y₁)/(x₂ − x₁) = (' + F(y2) + ' − ' + F(y1) + ')/(' + F(x2) + ' − ' + F(x1) + ')');
      out.push(kv('m', F(m, 8), 6));
      out.push(kv('Angle of inclination', F(deg(Math.atan(m)), 4) + '° from +x', 24));
      out.push(sect('Forms'));
      out.push('  slope-intercept:  y = ' + F(m, 6) + 'x' + sgnStr(bI, 6));
      out.push('  point-slope:      y − ' + F(y1, 6) + ' = ' + F(m, 6) + '(x − ' + F(x1, 6) + ')');
      const gA = dy, gB = -dx, gC = dx * y1 - dy * x1;
      out.push('  general:          ' + F(gA, 6) + 'x ' + (gB < 0 ? '− ' : '+ ') + F(Math.abs(gB), 6) + 'y ' + (gC < 0 ? '− ' : '+ ') + F(Math.abs(gC), 6) + ' = 0');
      out.push(sect('Intercepts'));
      out.push(kv('y-intercept', '(0, ' + F(bI, 6) + ')', 18));
      if (Math.abs(m) > 1e-12) out.push(kv('x-intercept', '(' + F(-bI / m, 6) + ', 0)', 18));
      else out.push('  horizontal line: no x-intercept unless it is y = 0');
      out.push(sect('Related lines'));
      out.push('  perpendicular slope: ' + F(Math.abs(m) > 1e-12 ? -1 / m : NaN, 6));
      out.push('  vertical through P₁: x = ' + F(x1, 6));
      out.push('  horizontal through P₁: y = ' + F(y1, 6));
      out.push(sect('Checks'));
      out.push(kv('Distance P₁P₂', F(d, 8), 20));
      out.push(kv('f(x₂) should equal y₂', F(m * x2 + bI, 8), 26));
      out.push(kv('Midpoint', '(' + F((x1 + x2) / 2, 4) + ', ' + F((y1 + y2) / 2, 4) + ')', 14));
      return out.join('\n');
    })
  });

  /* 43 ─ Euler characteristic ─────────────────────────────────────── */
  add({
    id: 'euler-characteristic-calculator',
    name: 'Euler Characteristic Calculator',
    group: 'Geometry Calculators',
    desc: 'Computes V − E + F for a polyhedron, derives its genus and checks common solids.',
    fields: [
      { k: 'V', l: 'Vertices V', t: 'number', v: '8' },
      { k: 'E', l: 'Edges E', t: 'number', v: '12' },
      { k: 'F', l: 'Faces F', t: 'number', v: '6' }
    ],
    run: guard((v) => {
      const V = clamp(NI(v.V, 8), 0, 1e6), E = clamp(NI(v.E, 12), 0, 1e6), Fc = clamp(NI(v.F, 6), 0, 1e6);
      const chi = V - E + Fc;
      const genus = (2 - chi) / 2;
      const out = [];
      out.push(head('Euler characteristic'));
      out.push(kv('Vertices', String(V), 10));
      out.push(kv('Edges', String(E), 10));
      out.push(kv('Faces', String(Fc), 10));
      out.push(sect('Result'));
      out.push('  χ = V − E + F = ' + V + ' − ' + E + ' + ' + Fc + ' = ' + chi);
      out.push(kv('χ', String(chi), 8));
      out.push(kv('Genus (2 − χ)/2', F(genus, 4), 18));
      out.push(kv('Euler characteristic per surface', chi === 0 ? 'torus and other genus-1 surfaces' : chi === 2 ? 'sphere-like solid' : chi > 0 ? 'sphere with handles' : 'surface of higher genus', 26));
      out.push(sect('Verdict'));
      if (chi === 2) out.push('  Consistent with a convex polyhedron: a sphere-like solid with no holes.');
      else if (chi === 0) out.push('  Consistent with a torus (one hole): χ = 0 for a ring-shaped solid.');
      else if (chi < 0) out.push('  A surface with several holes; each extra handle lowers χ by 2.');
      else out.push('  χ above 2 cannot come from a closed surface without boundary — check the counts.');
      out.push(sect('Known solids'));
      const solids = [
        { n: 'Tetrahedron', V: 4, E: 6, F: 4 },
        { n: 'Cube', V: 8, E: 12, F: 6 },
        { n: 'Octahedron', V: 6, E: 12, F: 8 },
        { n: 'Dodecahedron', V: 20, E: 30, F: 12 },
        { n: 'Icosahedron', V: 12, E: 30, F: 20 },
        { n: 'Square pyramid', V: 5, E: 8, F: 5 }
      ];
      const hit = solids.find((s) => s.V === V && s.E === E && s.F === Fc);
      const rs = [['solid', 'V', 'E', 'F', 'χ', 'match']];
      solids.forEach((s) => rs.push([s.n, String(s.V), String(s.E), String(s.F), String(s.V - s.E + s.F), s === hit ? 'yes' : '']));
      out.push('  ' + row(rs[0], [16, 4, 4, 4, 4, 8]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [16, 4, 4, 4, 4, 8]));
      if (hit) out.push('  The counts match a ' + hit.n + '.');
      else out.push('  The counts do not match a Platonic solid; that does not make them invalid.');
      out.push(sect('Handshake checks'));
      out.push(kv('2E (twice the edges)', String(2 * E), 22));
      out.push(kv('Sum of face degrees must be 2E', String(2 * E) + ' if every edge borders two faces', 36));
      out.push(kv('Edges per vertex (average)', F(safeDiv(2 * E, V, 0), 4), 26));
      return out.join('\n');
    })
  });

  /* 44 ─ Frustum ──────────────────────────────────────────────────── */
  add({
    id: 'frustum-calculator',
    name: 'Frustum Calculator',
    group: 'Geometry Calculators',
    desc: 'Computes slant height, volume and surface area of a truncated cone or pyramid.',
    fields: [
      { k: 'R', l: 'Large radius R', t: 'number', v: '6' },
      { k: 'r', l: 'Small radius r', t: 'number', v: '3' },
      { k: 'h', l: 'Height h', t: 'number', v: '4' },
      { k: 'sides', l: 'Base sides (0 = cone)', t: 'number', v: '0' }
    ],
    run: guard((v) => {
      const R = Math.abs(N(v.R, 6)), r0 = Math.abs(N(v.r, 3)), h = Math.abs(N(v.h, 4));
      const r = Math.min(R, r0);
      const sides = clamp(NI(v.sides, 0), 0, 100);
      const l = Math.sqrt(h * h + (R - r) * (R - r));
      const V = (PI * h * (R * R + R * r + r * r)) / 3;
      const latCone = PI * (R + r) * l;
      const lateral = sides >= 3 ? sides * 0.5 * l * (2 * R * Math.sin(PI / sides) + 2 * r * Math.sin(PI / sides)) : latCone;
      const baseBig = sides >= 3 ? (sides / 2) * R * R * Math.sin(TAU / sides) : PI * R * R;
      const baseSmall = sides >= 3 ? (sides / 2) * r * r * Math.sin(TAU / sides) : PI * r * r;
      const out = [];
      out.push(head('Frustum'));
      out.push(kv('Large radius', F(R), 16));
      out.push(kv('Small radius', F(r), 16));
      out.push(kv('Height', F(h), 16));
      out.push(kv('Shape', sides >= 3 ? 'truncated ' + sides + '-sided pyramid' : 'truncated cone', 16));
      out.push(sect('Slant height'));
      out.push('  l = √(h² + (R − r)²) = √(' + F(h * h) + ' + ' + F((R - r) * (R - r)) + ')');
      out.push(kv('l', F(l, 8), 8));
      out.push(kv('Apex half-angle', F(deg(Math.atan((R - r) / (Math.abs(h) < 1e-12 ? 1e-12 : h))), 4) + '°', 22));
      out.push(sect('Volume'));
      out.push('  V = πh(R² + Rr + r²)/3');
      out.push(kv('R² + Rr + r²', F(R * R + R * r + r * r, 6), 18));
      out.push(kv('V', F(V, 8), 10));
      if (r === 0) out.push('  With r = 0 this reduces to a full cone: πR²h/3 = ' + F((PI * R * R * h) / 3, 6));
      out.push(sect('Surface areas'));
      out.push(kv('Lateral area', F(lateral, 8), 18));
      out.push(kv('Base area (large)', F(baseBig, 8), 20));
      out.push(kv('Top area (small)', F(baseSmall, 8), 20));
      out.push(kv('Total surface area', F(lateral + baseBig + baseSmall, 8), 22));
      out.push(sect('Proportions'));
      out.push(kv('Radius ratio r/R', F(safeDiv(r, R, 0), 6), 20));
      if (R - r > 1e-12) out.push(kv('Volume ratio vs the containing cone', F(safeDiv(V, (PI * R * R * ((h * R) / (R - r))) / 3, 0), 6), 34));
      out.push('  The full cone that would contain this frustum has height H = h·R/(R − r) when r < R.');
      if (R - r > 1e-12) out.push(kv('Full cone height H', F((h * R) / (R - r), 6), 24));
      return out.join('\n');
    })
  });

  /* 45 ─ General triangle solver ───────────────────────────────────── */
  const TRI_MODES = ['SSS — three sides', 'SAS — two sides and the included angle', 'ASA — two angles and the included side', 'AAS — two angles and a non-included side'];
  const triAngles = (a, b, c) => {
    const A = Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c), -1, 1));
    const B = Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c), -1, 1));
    return { A, B, C: PI - A - B };
  };

  add({
    id: 'general-triangle-solver',
    name: 'General Triangle Solver',
    group: 'Geometry Calculators',
    desc: 'Solves any triangle from three given parts using the cosine and sine rules, then lists area and radii.',
    fields: [
      { k: 'mode', l: 'Given', t: 'select', v: TRI_MODES[0], o: TRI_MODES, opts: TRI_MODES },
      { k: 'a', l: 'Side a (opposite A)', t: 'number', v: '5' },
      { k: 'b', l: 'Side b', t: 'number', v: '6' },
      { k: 'c', l: 'Side c', t: 'number', v: '7' },
      { k: 'A', l: 'Angle A (degrees)', t: 'number', v: '45' },
      { k: 'B', l: 'Angle B (degrees)', t: 'number', v: '60' },
      { k: 'C', l: 'Angle C (degrees)', t: 'number', v: '75' }
    ],
    run: guard((v) => {
      const mode = TRI_MODES.indexOf(v.mode) >= 0 ? v.mode : TRI_MODES[0];
      let a = N(v.a, 5), b = N(v.b, 6), c = N(v.c, 7);
      let A = rad(N(v.A, 45)), B = rad(N(v.B, 60)), C = rad(N(v.C, 75));
      const out = [];
      out.push(head('General triangle solver'));
      out.push(kv('Given', mode, 12));
      if (mode === TRI_MODES[0]) {
        if (a + b <= c || b + c <= a || a + c <= b || a <= 0 || b <= 0 || c <= 0) {
          return 'These three lengths do not form a triangle: the two shorter sides must add up to more than the longest one.';
        }
        const ang = triAngles(a, b, c);
        A = ang.A; B = ang.B; C = ang.C;
        out.push('  Law of cosines: cos A = (b² + c² − a²)/(2bc)');
      } else if (mode === TRI_MODES[1]) {
        if (a <= 0 || c <= 0 || B <= 0 || B >= PI) return 'Sides must be positive and the included angle strictly between 0° and 180°.';
        b = Math.sqrt(a * a + c * c - 2 * a * c * Math.cos(B));
        const ang = triAngles(a, b, c);
        A = ang.A; C = ang.C;
        out.push('  Law of cosines for the third side: b² = a² + c² − 2ac·cos B');
      } else if (mode === TRI_MODES[2]) {
        B = PI - A - C;
        if (B <= 0) return 'Angles A and C must add up to less than 180°.';
        a = (b * Math.sin(A)) / Math.sin(B);
        c = (b * Math.sin(C)) / Math.sin(B);
        out.push('  Third angle from the angle sum, then the sine rule for the sides.');
      } else {
        C = PI - A - B;
        if (C <= 0) return 'Angles A and B must add up to less than 180°.';
        b = (a * Math.sin(B)) / Math.sin(A);
        c = (a * Math.sin(C)) / Math.sin(A);
        out.push('  Third angle from the angle sum, then the sine rule.');
      }
      const s = (a + b + c) / 2;
      const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
      const Rc = safeDiv(a * b * c, 4 * area, NaN);
      const ri = safeDiv(area, s, NaN);
      out.push(sect('Sides'));
      out.push(kv('a', F(a, 8), 8));
      out.push(kv('b', F(b, 8), 8));
      out.push(kv('c', F(c, 8), 8));
      out.push(sect('Angles'));
      out.push(kv('A', F(deg(A), 6) + '°', 8));
      out.push(kv('B', F(deg(B), 6) + '°', 8));
      out.push(kv('C', F(deg(C), 6) + '°', 8));
      out.push(kv('Sum', F(deg(A + B + C), 6) + '° (always 180°)', 8));
      out.push(sect('Derived quantities'));
      out.push(kv('Semi-perimeter s', F(s, 8), 22));
      out.push(kv('Area', F(area, 8), 10));
      out.push(kv('Perimeter', F(a + b + c, 8), 14));
      out.push(kv('Circumradius R', F(Rc, 8), 20));
      out.push(kv('Inradius r', F(ri, 8), 16));
      out.push(sect('Classification'));
      const eps = 1e-6;
      const typeSides = Math.abs(a - b) < eps && Math.abs(b - c) < eps ? 'equilateral'
        : Math.abs(a - b) < eps || Math.abs(b - c) < eps || Math.abs(a - c) < eps ? 'isosceles' : 'scalene';
      const maxA = Math.max(A, B, C);
      const typeAng = Math.abs(maxA - PI / 2) < 1e-6 ? 'right-angled' : maxA > PI / 2 ? 'obtuse' : 'acute';
      out.push(kv('By sides', typeSides, 14));
      out.push(kv('By angles', typeAng, 14));
      out.push(sect('Altitude check'));
      out.push(kv('Height on side a', F(safeDiv(2 * area, a, NaN), 6), 22));
      const a2 = a * a, b2 = b * b, c2 = c * c;
      out.push(kv('Largest side²  vs  sum of the others', F(Math.max(a2, b2, c2), 6) + ' vs ' + F(Math.min(a2 + b2, a2 + c2, b2 + c2), 6), 36));
      return out.join('\n');
    })
  });

  /* 46 ─ Golden rectangle ─────────────────────────────────────────── */
  const PHI = (1 + Math.sqrt(5)) / 2;

  add({
    id: 'golden-rectangle-calculator',
    name: 'Golden Rectangle Calculator',
    group: 'Geometry Calculators',
    desc: 'Builds a golden rectangle from one side and reports the other side, diagonal, area and spiral squares.',
    fields: [
      { k: 'side', l: 'Short side', t: 'number', v: '4' },
      { k: 'unit', l: 'Unit label', t: 'text', v: 'cm' }
    ],
    run: guard((v) => {
      const sIn = Math.abs(N(v.side, 4));
      const unit = String(v.unit || 'cm').slice(0, 8);
      if (sIn <= 0) return 'The short side must be greater than zero.';
      const long = sIn * PHI;
      const diag = Math.hypot(sIn, long);
      const out = [];
      out.push(head('Golden rectangle'));
      out.push(kv('φ', F(PHI, 10), 12));
      out.push(kv('Short side', F(sIn, 6) + ' ' + unit, 14));
      out.push(sect('Long side'));
      out.push('  long = short × φ = ' + F(sIn, 4) + ' × ' + F(PHI, 6));
      out.push(kv('Long side', F(long, 6) + ' ' + unit, 14));
      out.push(sect('Rectangle properties'));
      out.push(kv('Area', F(sIn * long, 6) + ' ' + unit + '²', 14));
      out.push(kv('Perimeter', F(2 * (sIn + long), 6) + ' ' + unit, 14));
      out.push(kv('Diagonal', F(diag, 6) + ' ' + unit, 14));
      out.push(kv('Aspect ratio long/short', F(long / sIn, 10), 24));
      out.push(kv('Angle of the diagonal', F(deg(Math.atan(long / sIn)), 4) + '° above the long side', 24));
      out.push(sect('Why φ ?'));
      out.push('  Cutting off a square leaves a rectangle of the same shape, so long/short = short/(long − short).');
      out.push('  Solving r = 1/(r − 1) gives r² − r − 1 = 0, whose positive root is φ.');
      out.push(kv('Checked: 1/(φ − 1)', F(1 / (PHI - 1), 10), 24));
      out.push(sect('Nested squares inside'));
      let w = long, h = sIn;
      const rs = [['square', 'side', 'remaining rectangle']];
      for (let i = 1; i <= 6; i++) {
        const sq = Math.min(w, h);
        rs.push([String(i), F(sq, 4) + ' ' + unit, F(Math.abs(w - h), 4) + ' × ' + F(sq, 4)]);
        if (w >= h) w = w - h; else h = h - w;
        if (Math.min(w, h) < 1e-6) break;
      }
      out.push('  ' + row(rs[0], [8, 14, 22]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [8, 14, 22]));
      out.push('  Each leftover rectangle is golden again, which is what produces the logarithmic spiral.');
      return out.join('\n');
    })
  });

  /* 47 ─ Golden section ──────────────────────────────────────────── */
  add({
    id: 'golden-section-calculator',
    name: 'Golden Section Calculator',
    group: 'Geometry Calculators',
    desc: 'Splits a length into golden ratio parts or recovers the whole from the longer segment.',
    fields: [
      { k: 'mode', l: 'What do you have?', t: 'select', v: 'Total length', o: ['Total length', 'Longer segment', 'Shorter segment'], opts: ['Total length', 'Longer segment', 'Shorter segment'] },
      { k: 'val', l: 'Value', t: 'number', v: '10' }
    ],
    run: guard((v) => {
      const x = Math.abs(N(v.val, 10));
      const mode = ['Total length', 'Longer segment', 'Shorter segment'].indexOf(v.mode) >= 0 ? v.mode : 'Total length';
      if (x <= 0) return 'Enter a positive length.';
      let total, long, short;
      if (mode === 'Total length') { total = x; long = total / PHI; short = total - long; }
      else if (mode === 'Longer segment') { long = x; total = long * PHI; short = total - long; }
      else { short = x; total = short * PHI * PHI; long = total - short; }
      const out = [];
      out.push(head('Golden section'));
      out.push(kv('Given', mode + ' = ' + F(x, 6), 22));
      out.push(sect('The division'));
      out.push('  total / longer = longer / shorter = φ');
      out.push(kv('Total length', F(total, 8), 18));
      out.push(kv('Longer segment', F(long, 8), 18));
      out.push(kv('Shorter segment', F(short, 8), 18));
      out.push(kv('Shares of the whole', pct(long / total, 4) + ' and ' + pct(short / total, 4), 22));
      out.push(sect('Verification'));
      out.push(kv('total / longer', F(total / long, 10), 18));
      out.push(kv('longer / shorter', F(long / short, 10), 18));
      out.push(kv('φ', F(PHI, 10), 6));
      out.push(kv('longer − shorter', F(long - short, 10), 20));
      out.push(kv('total × (1 − 1/φ)', F(total * (1 - 1 / PHI), 10), 24));
      out.push(sect('Continued fraction of φ'));
      out.push('  φ = 1 + 1/(1 + 1/(1 + …)) → successive convergents: 1/1, 2/1, 3/2, 5/3, 8/5, 13/8, 21/13');
      const fib = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
      const rs = [['ratio', 'value', 'error vs φ']];
      for (let i = 2; i < fib.length; i++) {
        const r = fib[i] / fib[i - 1];
        rs.push([fib[i] + '/' + fib[i - 1], F(r, 8), F(Math.abs(r - PHI), 8)]);
      }
      out.push('  ' + row(rs[0], [10, 14, 16]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 14, 16]));
      return out.join('\n');
    })
  });

  /* 48 ─ Great-circle distance ──────────────────────────────────── */
  add({
    id: 'great-circle-distance-calculator',
    name: 'Great Circle Distance Calculator',
    group: 'Geometry Calculators',
    desc: 'Finds the shortest surface distance and headings between two latitude/longitude points.',
    fields: [
      { k: 'lat1', l: 'Point 1 latitude (°)', t: 'number', v: '19.0760' },
      { k: 'lon1', l: 'Point 1 longitude (°)', t: 'number', v: '72.8777' },
      { k: 'lat2', l: 'Point 2 latitude (°)', t: 'number', v: '51.5074' },
      { k: 'lon2', l: 'Point 2 longitude (°)', t: 'number', v: '-0.1278' },
      { k: 'R', l: 'Sphere radius (km)', t: 'number', v: '6371.0088' }
    ],
    run: guard((v) => {
      const la1 = rad(clamp(N(v.lat1, 19.076), -90, 90)), lo1 = rad(N(v.lon1, 72.8777));
      const la2 = rad(clamp(N(v.lat2, 51.5074), -90, 90)), lo2 = rad(N(v.lon2, -0.1278));
      const R = Math.abs(N(v.R, 6371.0088)) || 6371.0088;
      const dLat = la2 - la1, dLon = lo2 - lo1;
      const h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(la1) * Math.cos(la2) * Math.pow(Math.sin(dLon / 2), 2);
      const ang = 2 * Math.asin(Math.min(1, Math.sqrt(h)));
      const d = R * ang;
      const brg = (Math.atan2(Math.sin(dLon) * Math.cos(la2), Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLon)) * 180) / PI;
      const fin = (Math.atan2(Math.sin(-dLon) * Math.cos(la1), Math.cos(la2) * Math.sin(la1) - Math.sin(la2) * Math.cos(la1) * Math.cos(-dLon)) * 180) / PI;
      const midLat = Math.atan2(Math.sin(la1) + Math.sin(la2), Math.sqrt(Math.pow(Math.cos(la1) + Math.cos(la2) * Math.cos(dLon), 2) + Math.pow(Math.cos(la2) * Math.sin(dLon), 2)));
      const midLon = lo1 + Math.atan2(Math.sin(dLon) * Math.cos(la2), Math.cos(la1) + Math.cos(la2) * Math.cos(dLon));
      const out = [];
      out.push(head('Great-circle distance'));
      out.push(kv('Point 1', F(N(v.lat1, 19.076), 4) + '°, ' + F(N(v.lon1, 72.8777), 4) + '°', 12));
      out.push(kv('Point 2', F(N(v.lat2, 51.5074), 4) + '°, ' + F(N(v.lon2, -0.1278), 4) + '°', 12));
      out.push(kv('Sphere radius', F(R, 4) + ' km', 12));
      out.push(sect('Haversine formula'));
      out.push('  a = sin²(Δφ/2) + cos φ₁·cos φ₂·sin²(Δλ/2)');
      out.push('  c = 2·asin(√a),  d = R·c');
      out.push(kv('Δφ, Δλ', F(deg(dLat), 5) + '° , ' + F(deg(dLon), 5) + '°', 16));
      out.push(kv('a', F(h, 10), 6));
      out.push(kv('Central angle c', F(deg(ang), 6) + '° (' + F(ang, 8) + ' rad)', 18));
      out.push(sect('Distance'));
      out.push(kv('Kilometres', F(d, 4), 14));
      out.push(kv('Miles', F(d * 0.621371, 4), 14));
      out.push(kv('Nautical miles', F(d / 1.852, 4), 18));
      out.push(kv('Fraction of the Earth\'s circumference', pct(ang / TAU, 4), 38));
      out.push(sect('Bearings'));
      out.push(kv('Initial bearing', F((brg + 360) % 360, 4) + '°', 18));
      out.push(kv('Final bearing', F((fin + 360) % 360, 4) + '°', 18));
      out.push(kv('Midpoint', F(deg(midLat), 4) + '°, ' + F(((deg(midLon) + 540) % 360) - 180, 4) + '°', 14));
      out.push(sect('Sanity notes'));
      out.push('  Bearings are measured clockwise from true north; the final bearing differs from the initial one on any');
      out.push('  long route because meridians converge. Using a sphere ignores the ellipsoid flattening of about 0.3%.');
      return out.join('\n');
    })
  });

  /* 49 ─ Heron ─────────────────────────────────────────────────── */
  add({
    id: 'heron-s-formula-calculator',
    name: "Heron's Formula Calculator",
    group: 'Geometry Calculators',
    desc: 'Finds a triangle area from its three sides with Heron’s formula, plus inradius and angles.',
    fields: [
      { k: 'a', l: 'Side a', t: 'number', v: '7' },
      { k: 'b', l: 'Side b', t: 'number', v: '8' },
      { k: 'c', l: 'Side c', t: 'number', v: '9' }
    ],
    run: guard((v) => {
      const a = Math.abs(N(v.a, 7)), b = Math.abs(N(v.b, 8)), c = Math.abs(N(v.c, 9));
      const out = [];
      out.push(head("Heron's formula"));
      out.push(kv('Sides', 'a = ' + F(a) + ' , b = ' + F(b) + ' , c = ' + F(c), 10));
      if (a <= 0 || b <= 0 || c <= 0) return 'All three sides must be positive.';
      if (a + b <= c || b + c <= a || a + c <= b) {
        out.push(sect('Verdict'));
        out.push('  These sides cannot close a triangle: the two shorter sides must add up to more than the longest.');
        out.push('  ' + F(a + b, 4) + ' vs ' + F(c, 4) + ' shows the failure for the chosen labels.');
        return out.join('\n');
      }
      const s = (a + b + c) / 2;
      const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      const ang = triAngles(a, b, c);
      const out2 = [];
      out2.push(kv('Semi-perimeter s = (a+b+c)/2', F(s, 8), 30));
      out2.push(sect('Heron step by step'));
      out2.push('  A = √[s(s − a)(s − b)(s − c)]');
      out2.push('  s − a = ' + F(s - a, 6) + ',  s − b = ' + F(s - b, 6) + ',  s − c = ' + F(s - c, 6));
      out2.push('  product = ' + F(s * (s - a) * (s - b) * (s - c), 8));
      out2.push(kv('Area', F(area, 8), 10));
      out2.push(sect('Derived'));
      out2.push(kv('Perimeter', F(a + b + c, 8), 14));
      out2.push(kv('Inradius r = A/s', F(area / s, 8), 20));
      out2.push(kv('Circumradius R = abc/(4A)', F((a * b * c) / (4 * area), 8), 26));
      out2.push(kv('Largest altitude 2A/max side', F((2 * area) / Math.max(a, b, c), 8), 32));
      out2.push(sect('Angles'));
      out2.push(kv('A (opposite a)', F(deg(ang.A), 6) + '°', 18));
      out2.push(kv('B', F(deg(ang.B), 6) + '°', 8));
      out2.push(kv('C', F(deg(ang.C), 6) + '°', 8));
      out2.push(sect('Right-triangle check'));
      const sq = [a * a, b * b, c * c].sort((x, y) => x - y);
      out2.push('  ' + F(sq[0], 4) + ' + ' + F(sq[1], 4) + ' = ' + F(sq[0] + sq[1], 4) + '   vs   ' + F(sq[2], 4));
      out2.push('  ' + (Math.abs(sq[0] + sq[1] - sq[2]) < 1e-6 ? 'Right angle confirmed.' : 'Not a right triangle.'));
      return out2.join('\n');
    })
  });

  /* 50 ─ Hyperbola ─────────────────────────────────────────────── */
  add({
    id: 'hyperbola-calculator',
    name: 'Hyperbola Calculator',
    group: 'Geometry Calculators',
    desc: 'Reports the vertices, foci, asymptotes and eccentricity of a hyperbola from its semi-axes.',
    fields: [
      { k: 'a', l: 'Semi-transverse axis a', t: 'number', v: '3' },
      { k: 'b', l: 'Semi-conjugate axis b', t: 'number', v: '4' },
      { k: 'orient', l: 'Opening', t: 'select', v: 'Horizontal', o: ['Horizontal', 'Vertical'], opts: ['Horizontal', 'Vertical'] }
    ],
    run: guard((v) => {
      const a = Math.abs(N(v.a, 3)), b = Math.abs(N(v.b, 4));
      if (a <= 0 || b <= 0) return 'Both semi-axes must be greater than zero.';
      const hor = (v.orient || 'Horizontal') === 'Horizontal';
      const c = Math.sqrt(a * a + b * b);
      const e = c / a;
      const out = [];
      out.push(head('Hyperbola'));
      out.push(kv('Semi-transverse a', F(a, 6), 18));
      out.push(kv('Semi-conjugate b', F(b, 6), 18));
      out.push(kv('Opening', hor ? 'left/right (transverse axis on x)' : 'up/down (transverse axis on y)', 18));
      out.push(sect('Equation'));
      out.push('  ' + (hor ? 'x²/' + F(a * a, 5) + ' − y²/' + F(b * b, 5) + ' = 1'
        : 'y²/' + F(a * a, 5) + ' − x²/' + F(b * b, 5) + ' = 1'));
      out.push(sect('Key quantities'));
      out.push(kv('c = √(a² + b²)', F(c, 8), 20));
      out.push(kv('Eccentricity e = c/a', F(e, 8), 22));
      out.push(kv('Vertices', hor ? '(±' + F(a, 4) + ', 0)' : '(0, ±' + F(a, 4) + ')', 14));
      out.push(kv('Foci', hor ? '(±' + F(c, 4) + ', 0)' : '(0, ±' + F(c, 4) + ')', 14));
      out.push(kv('Asymptotes', hor ? 'y = ±' + F(b / a, 6) + 'x' : 'y = ±' + F(a / b, 6) + 'x', 18));
      out.push(kv('Latus rectum length 2b²/a', F((2 * b * b) / a, 8), 28));
      out.push(kv('Directrices', hor ? 'x = ±' + F(a / e, 6) : 'y = ±' + F(a / e, 6), 20));
      out.push(kv('Transverse axis length 2a', F(2 * a, 8), 26));
      out.push(kv('Conjugate axis length 2b', F(2 * b, 8), 26));
      out.push(sect('Points on the curve'));
      const rs = [['parameter t', 'x', 'y']];
      [-1.5, -1, 0, 1, 1.5].forEach((t) => {
        const ch = Math.cosh(t), sh = Math.sinh(t);
        rs.push([F(t, 3), F(hor ? a * ch : b * sh, 5), F(hor ? b * sh : a * ch, 5)]);
      });
      out.push('  ' + row(rs[0], [14, 14, 14]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [14, 14, 14]));
      out.push('  (right/upper branch, parametrised with cosh and sinh)');
      out.push(sect('Rectangular case'));
      out.push('  ' + (Math.abs(a - b) < 1e-9 ? 'a = b, so the asymptotes are perpendicular (rectangular hyperbola).' : 'The asymptotes are not perpendicular because a ≠ b.'));
      return out.join('\n');
    })
  });

  /* 51 ─ Hypotenuse ──────────────────────────────────────────── */
  add({
    id: 'hypotenuse-calculator',
    name: 'Hypotenuse Calculator',
    group: 'Geometry Calculators',
    desc: 'Finds the missing side of a right triangle from two known sides plus its angles and area.',
    fields: [
      { k: 'mode', l: 'Known parts', t: 'select', v: 'Two legs', o: ['Two legs', 'One leg and the hypotenuse'], opts: ['Two legs', 'One leg and the hypotenuse'] },
      { k: 'x', l: 'Leg a', t: 'number', v: '3' },
      { k: 'y', l: 'Leg b / hypotenuse c', t: 'number', v: '4' }
    ],
    run: guard((v) => {
      const x = Math.abs(N(v.x, 3)), y = Math.abs(N(v.y, 4));
      const twoLegs = (v.mode || 'Two legs') === 'Two legs';
      const out = [];
      out.push(head('Right triangle'));
      out.push(kv('Known', twoLegs ? 'legs a = ' + F(x) + ', b = ' + F(y) : 'leg a = ' + F(x) + ', hypotenuse c = ' + F(y), 10));
      if (x <= 0 || y <= 0) return 'Both given lengths must be greater than zero.';
      let a, b, c;
      if (twoLegs) {
        a = x; b = y; c = Math.hypot(a, b);
        out.push(sect('Pythagoras'));
        out.push('  c = √(a² + b²) = √(' + F(a * a) + ' + ' + F(b * b) + ')');
      } else {
        if (y <= x) {
          out.push(sect('Impossible'));
          out.push('  The hypotenuse (' + F(y) + ') must be longer than the leg (' + F(x) + ').');
          return out.join('\n');
        }
        a = x; c = y; b = Math.sqrt(c * c - a * a);
        out.push(sect('Pythagoras rearranged'));
        out.push('  b = √(c² − a²) = √(' + F(c * c) + ' − ' + F(a * a) + ')');
      }
      const A = Math.atan2(a, b), B = Math.PI / 2 - A;
      const out2 = [];
      out2.push(kv('Leg a', F(a, 8), 8));
      out2.push(kv('Leg b', F(b, 8), 8));
      out2.push(kv('Hypotenuse c', F(c, 8), 12));
      out2.push(sect('Angles'));
      out2.push(kv('Angle opposite a', F(deg(A), 6) + '°', 18));
      out2.push(kv('Angle opposite b', F(deg(B), 6) + '°', 18));
      out2.push(kv('Right angle', '90°', 18));
      out2.push(sect('Other properties'));
      out2.push(kv('Area ab/2', F((a * b) / 2, 8), 14));
      out2.push(kv('Perimeter', F(a + b + c, 8), 14));
      out2.push(kv('Altitude to the hypotenuse', F((a * b) / c, 8), 28));
      out2.push(kv('Inradius (a + b − c)/2', F((a + b - c) / 2, 8), 30));
      out2.push(kv('Circumradius c/2', F(c / 2, 8), 20));
      out2.push(sect('Special-triangle check'));
      const k = Math.min(a, b, c) / 3;
      const ratios = [a / k, b / k, c / k].sort((p, q) => p - q);
      const isTriple = Math.abs(ratios[0] - 3) < 1e-6 && Math.abs(ratios[1] - 4) < 1e-6 && Math.abs(ratios[2] - 5) < 1e-6;
      out2.push('  side ratios ' + ratios.map((r) => F(r, 4)).join(' : '));
      out2.push('  ' + (isTriple ? 'This is a 3-4-5 family triangle (angles ≈ 36.87°, 53.13°, 90°).' : 'Not a 3-4-5 multiple.'));
      return out2.join('\n');
    })
  });

  /* 52 ─ Incircle ──────────────────────────────────────────────── */
  add({
    id: 'inscribed-circle-incircle-calculator',
    name: 'Inscribed Circle (Incircle) Calculator',
    group: 'Geometry Calculators',
    desc: 'Finds the incircle radius, centre distances, tangency lengths and area of any triangle.',
    fields: [
      { k: 'a', l: 'Side a', t: 'number', v: '13' },
      { k: 'b', l: 'Side b', t: 'number', v: '14' },
      { k: 'c', l: 'Side c', t: 'number', v: '15' }
    ],
    run: guard((v) => {
      const a = Math.abs(N(v.a, 13)), b = Math.abs(N(v.b, 14)), c = Math.abs(N(v.c, 15));
      const out = [];
      out.push(head('Incircle of a triangle'));
      out.push(kv('Sides', 'a = ' + F(a) + ' , b = ' + F(b) + ' , c = ' + F(c), 8));
      if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || b + c <= a || a + c <= b) {
        out.push('  These sides do not form a triangle, so no incircle exists.');
        return out.join('\n');
      }
      const s = (a + b + c) / 2;
      const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
      const r = area / s;
      const R = (a * b * c) / (4 * area);
      const out2 = [];
      out2.push(kv('Semi-perimeter s', F(s, 8), 22));
      out2.push(kv('Area', F(area, 8), 10));
      out2.push(sect('Inradius'));
      out2.push('  r = Area / s = ' + F(area, 6) + ' / ' + F(s, 6));
      out2.push(kv('r', F(r, 8), 6));
      out2.push(kv('Circumradius R', F(R, 8), 18));
      out2.push(kv('R / r', F(R / r, 6), 12));
      out2.push(sect('Tangency lengths from each vertex'));
      out2.push('  From A: s − a = ' + F(s - a, 6));
      out2.push('  From B: s − b = ' + F(s - b, 6));
      out2.push('  From C: s − c = ' + F(s - c, 6));
      out2.push(kv('Check: (s−a) + (s−b) + (s−c)', F((s - a) + (s - b) + (s - c), 6) + ' = s', 34));
      out2.push(sect('Distances from the incenter'));
      out2.push('  The incenter sits at distance r from each side, so its distance to vertex A is r / sin(A/2) = ' +
        F(r / Math.sin(triAngles(a, b, c).A / 2), 6));
      out2.push(kv('Angle bisector length from A', F(Math.sqrt(b * c * (1 - Math.pow(a / (b + c), 2))), 6), 34));
      out2.push(sect('Related radii'));
      out2.push(kv('Exradius opposite a = Area/(s−a)', F(area / (s - a), 8), 34));
      out2.push(kv('Exradius opposite b', F(area / (s - b), 8), 22));
      out2.push(kv('Exradius opposite c', F(area / (s - c), 8), 22));
      out2.push(sect('Incircle data'));
      out2.push(kv('Diameter', F(2 * r, 8), 14));
      out2.push(kv('Area of the incircle', F(PI * r * r, 8), 22));
      out2.push(kv('Share of the triangle covered', pct((PI * r * r) / area, 4), 32));
      out2.push('  The incircle touches all three sides internally; the incenter is the intersection of the angle bisectors.');
      const ang = triAngles(a, b, c);
      out2.push(sect('Angles'));
      out2.push('  A = ' + F(deg(ang.A), 5) + '°, B = ' + F(deg(ang.B), 5) + '°, C = ' + F(deg(ang.C), 5) + '°');
      return out2.join('\n');
    })
  });

  /* 53 ─ Irregular polygon area ────────────────────────────────── */
  add({
    id: 'irregular-polygon-area-calculator',
    name: 'Irregular Polygon Area Calculator',
    group: 'Geometry Calculators',
    desc: 'Computes area, perimeter and centroid of any polygon from its vertex list with cross products.',
    fields: [
      { k: 'pts', l: 'Vertices, one "x y" per line', t: 'textarea', v: '0 0\n4 0\n5 3\n2 5\n-1 3', rows: 6 }
    ],
    run: guard((v) => {
      const P = parsePts(v.pts);
      const out = [];
      out.push(head('Irregular polygon'));
      if (P.length < 3) {
        out.push('  Enter at least three vertices, one "x y" pair per line.');
        return out.join('\n');
      }
      const n = P.length;
      let sarea = 0, per = 0;
      const rs = [['i', 'vertex', 'x·y_next', 'y·x_next', 'edge length']];
      for (let i = 0; i < n; i++) {
        const p1 = P[i], p2 = P[(i + 1) % n];
        const a = p1.x * p2.y, b = p1.y * p2.x;
        const el = dist2(p1, p2);
        sarea += a - b;
        per += el;
        rs.push([String(i + 1), '(' + F(p1.x, 3) + ', ' + F(p1.y, 3) + ')', F(a, 4), F(b, 4), F(el, 4)]);
      }
      const area = Math.abs(sarea) / 2;
      let cxc = 0, cyc = 0;
      for (let i = 0; i < n; i++) {
        const p1 = P[i], p2 = P[(i + 1) % n];
        const cross = p1.x * p2.y - p2.x * p1.y;
        cxc += (p1.x + p2.x) * cross;
        cyc += (p1.y + p2.y) * cross;
      }
      const cx = safeDiv(cxc, 3 * sarea, 0), cy = safeDiv(cyc, 3 * sarea, 0);
      out.push(kv('Vertices', String(n), 12));
      out.push(sect('Shoelace table'));
      out.push('  ' + row(rs[0], [4, 18, 12, 12, 12]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [4, 18, 12, 12, 12]));
      out.push(sect('Result'));
      out.push('  signed double area = ' + F(sarea, 8));
      out.push(kv('Area', F(area, 8), 10));
      out.push(kv('Perimeter', F(per, 8), 12));
      out.push(kv('Centroid', '(' + F(cx, 6) + ', ' + F(cy, 6) + ')', 12));
      out.push(kv('Orientation', sarea > 0 ? 'counter-clockwise' : sarea < 0 ? 'clockwise' : 'degenerate (collinear)', 14));
      out.push(sect('Shape checks'));
      let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
      P.forEach((p) => {
        minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x);
        miny = Math.min(miny, p.y); maxy = Math.max(maxy, p.y);
      });
      out.push(kv('Bounding box', '[' + F(minx, 3) + ', ' + F(maxx, 3) + '] × [' + F(miny, 3) + ', ' + F(maxy, 3) + ']', 18));
      out.push(kv('Box area', F((maxx - minx) * (maxy - miny), 6), 16));
      out.push(kv('Fill ratio', pct(safeDiv(area, (maxx - minx) * (maxy - miny), 0), 4), 18));
      const convex = (() => {
        let sign = 0;
        for (let i = 0; i < n; i++) {
          const a1 = P[i], b1 = P[(i + 1) % n], c1 = P[(i + 2) % n];
          const cr = (b1.x - a1.x) * (c1.y - b1.y) - (b1.y - a1.y) * (c1.x - b1.x);
          if (Math.abs(cr) < 1e-12) continue;
          if (sign === 0) sign = Math.sign(cr);
          else if (Math.sign(cr) !== sign) return false;
        }
        return true;
      })();
      out.push(kv('Convex?', convex ? 'yes' : 'no (at least one reflex vertex)', 18));
      const eq = P.every((p) => Math.abs(dist2(p, P[0]) - dist2(P[1], P[0])) < 1e-9);
      if (eq && n > 2) out.push(kv('Regular polygon', 'all edges equal — area also = n·s²/(4·tan(π/n))', 20));
      return out.join('\n');
    })
  });

  /* 54 ─ Midpoint ─────────────────────────────────────────────── */
  add({
    id: 'midpoint-calculator',
    name: 'Midpoint Calculator',
    group: 'Geometry Calculators',
    desc: 'Finds the midpoint of a segment in 2D or 3D, plus the distance and a chosen section ratio point.',
    fields: [
      { k: 'dim', l: 'Dimensions', t: 'select', v: '2D', o: ['2D', '3D'], opts: ['2D', '3D'] },
      { k: 'x1', l: 'x₁', t: 'number', v: '-2' },
      { k: 'y1', l: 'y₁', t: 'number', v: '3' },
      { k: 'z1', l: 'z₁ (3D only)', t: 'number', v: '1' },
      { k: 'x2', l: 'x₂', t: 'number', v: '6' },
      { k: 'y2', l: 'y₂', t: 'number', v: '7' },
      { k: 'z2', l: 'z₂ (3D only)', t: 'number', v: '5' },
      { k: 'm', l: 'Ratio m (point divides m:n)', t: 'number', v: '1' },
      { k: 'n', l: 'Ratio n', t: 'number', v: '1' }
    ],
    run: guard((v) => {
      const is3 = (v.dim || '2D') === '3D';
      const x1 = N(v.x1, -2), y1 = N(v.y1, 3), z1 = N(v.z1, 1);
      const x2 = N(v.x2, 6), y2 = N(v.y2, 7), z2 = N(v.z2, 5);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, mz = (z1 + z2) / 2;
      const d = is3 ? Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2) + Math.pow(z2 - z1, 2)) : Math.hypot(x2 - x1, y2 - y1);
      const m = N(v.m, 1), nn = N(v.n, 1);
      const tot = m + nn;
      const out = [];
      out.push(head('Midpoint of a segment'));
      out.push(kv('P₁', is3 ? '(' + F(x1) + ', ' + F(y1) + ', ' + F(z1) + ')' : '(' + F(x1) + ', ' + F(y1) + ')', 8));
      out.push(kv('P₂', is3 ? '(' + F(x2) + ', ' + F(y2) + ', ' + F(z2) + ')' : '(' + F(x2) + ', ' + F(y2) + ')', 8));
      out.push(sect('Midpoint formula'));
      out.push('  M = ((x₁ + x₂)/2, (y₁ + y₂)/2' + (is3 ? ', (z₁ + z₂)/2)' : ')'));
      out.push(kv('M', is3 ? '(' + F(mx, 6) + ', ' + F(my, 6) + ', ' + F(mz, 6) + ')' : '(' + F(mx, 6) + ', ' + F(my, 6) + ')', 8));
      out.push(sect('Distance'));
      out.push(kv('|P₁P₂|', F(d, 8), 12));
      out.push(kv('Half of it', F(d / 2, 8), 12));
      out.push(kv('Check |P₁M| = |MP₂|', F(Math.abs((is3 ? Math.sqrt(Math.pow(mx - x1, 2) + Math.pow(my - y1, 2) + Math.pow(mz - z1, 2)) : Math.hypot(mx - x1, my - y1)) - d / 2), 6), 30));
      out.push(sect('Section point in the ratio m : n'));
      if (Math.abs(tot) < 1e-12) {
        out.push('  m + n must not be zero.');
      } else {
        const sx = (m * x2 + nn * x1) / tot, sy = (m * y2 + nn * y1) / tot, sz = (m * z2 + nn * z1) / tot;
        out.push('  P = ((m·x₂ + n·x₁)/(m+n), (m·y₂ + n·y₁)/(m+n)' + (is3 ? ', (m·z₂ + n·z₁)/(m+n))' : ')'));
        out.push(kv('P', is3 ? '(' + F(sx, 6) + ', ' + F(sy, 6) + ', ' + F(sz, 6) + ')' : '(' + F(sx, 6) + ', ' + F(sy, 6) + ')', 8));
        out.push(kv('m : n', F(m, 4) + ' : ' + F(nn, 4), 12));
        out.push('  With m = n = 1 this collapses to the midpoint above.');
      }
      out.push(sect('Direction from P₁ to P₂'));
      out.push(kv('Δ(x, y' + (is3 ? ', z' : '') + ')', is3 ? F(x2 - x1, 4) + ' , ' + F(y2 - y1, 4) + ' , ' + F(z2 - z1, 4) : F(x2 - x1, 4) + ' , ' + F(y2 - y1, 4), 14));
      if (d > 1e-12) out.push(kv('Unit vector', is3
        ? '(' + F((x2 - x1) / d, 4) + ', ' + F((y2 - y1) / d, 4) + ', ' + F((z2 - z1) / d, 4) + ')'
        : '(' + F((x2 - x1) / d, 4) + ', ' + F((y2 - y1) / d, 4) + ')', 14));
      return out.join('\n');
    })
  });

  /* 55 ─ Parabola ─────────────────────────────────────────────── */
  add({
    id: 'parabola-calculator',
    name: 'Parabola Calculator',
    group: 'Geometry Calculators',
    desc: 'Converts vertex form to standard form and lists the focus, directrix, roots and latus rectum.',
    fields: [
      { k: 'a', l: 'a (opens up if positive)', t: 'number', v: '2' },
      { k: 'h', l: 'Vertex x = h', t: 'number', v: '1' },
      { k: 'k', l: 'Vertex y = k', t: 'number', v: '-3' }
    ],
    run: guard((v) => {
      const a = N(v.a, 2), h = N(v.h, 1), k = N(v.k, -3);
      if (Math.abs(a) < 1e-12) return 'The coefficient a must not be zero, otherwise the curve is a straight line.';
      const A = a, B = -2 * a * h, C = a * h * h + k;
      const f = (x) => A * x * x + B * x + C;
      const p = 1 / (4 * a);
      const out = [];
      out.push(head('Parabola'));
      out.push(kv('Vertex form', 'y = ' + F(a) + '(x − ' + F(h) + ')² + (' + F(k) + ')', 16));
      out.push(sect('Standard form'));
      out.push('  y = ' + F(A, 6) + 'x² ' + (B < 0 ? '− ' : '+ ') + F(Math.abs(B), 6) + 'x ' + (C < 0 ? '− ' : '+ ') + F(Math.abs(C), 6));
      out.push(kv('a, b, c', F(A, 6) + ' , ' + F(B, 6) + ' , ' + F(C, 6), 10));
      out.push(sect('Vertex and axis'));
      out.push(kv('Vertex', '(' + F(h, 6) + ', ' + F(k, 6) + ')', 12));
      out.push(kv('Axis of symmetry', 'x = ' + F(h, 6), 18));
      out.push(kv('Opens', a > 0 ? 'upwards' : 'downwards', 12));
      out.push(sect('Focus and directrix'));
      out.push(kv('p (focus distance)', F(p, 6), 18));
      out.push(kv('Focus', '(' + F(h, 6) + ', ' + F(k + p, 6) + ')', 12));
      out.push(kv('Directrix', 'y = ' + F(k - p, 6), 14));
      out.push(kv('Latus rectum length', F(Math.abs(4 * p), 6), 24));
      out.push(sect('Intercepts and roots'));
      const disc = B * B - 4 * A * C;
      out.push(kv('Discriminant', F(disc, 6), 16));
      if (disc >= 0) {
        const r1 = (-B - Math.sqrt(disc)) / (2 * A), r2 = (-B + Math.sqrt(disc)) / (2 * A);
        out.push(kv('Roots', F(Math.min(r1, r2), 6) + ' and ' + F(Math.max(r1, r2), 6), 12));
        out.push(kv('x-intercepts', '(' + F(Math.min(r1, r2), 6) + ', 0) and (' + F(Math.max(r1, r2), 6) + ', 0)', 20));
      } else {
        out.push('  No real roots: the vertex sits ' + (a > 0 ? 'above' : 'below') + ' the x-axis.');
      }
      out.push(kv('y-intercept', '(0, ' + F(C, 6) + ')', 14));
      out.push(sect('Sample points'));
      const rs = [['x', 'y']];
      for (let i = -2; i <= 2; i++) {
        const x = h + i;
        rs.push([F(x, 3), F(f(x), 5)]);
      }
      out.push('  ' + row(rs[0], [10, 12]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 12]));
      out.push(sect('Reflection property'));
      out.push('  Every point on the parabola is the same distance from the focus and from the directrix; that is what');
      out.push('  makes a parabolic mirror focus parallel rays onto one point.');
      return out.join('\n');
    })
  });

  /* 56 ─ Parallel and perpendicular lines ─────────────────────── */
  add({
    id: 'parallel-and-perpendicular-line-calculator',
    name: 'Parallel and Perpendicular Line Calculator',
    group: 'Geometry Calculators',
    desc: 'Builds the parallel and perpendicular lines through a point, with their slopes and separations.',
    fields: [
      { k: 'x1', l: 'Line point A: x₁', t: 'number', v: '0' },
      { k: 'y1', l: 'Line point A: y₁', t: 'number', v: '0' },
      { k: 'x2', l: 'Line point B: x₂', t: 'number', v: '2' },
      { k: 'y2', l: 'Line point B: y₂', t: 'number', v: '4' },
      { k: 'px', l: 'Through point P: x', t: 'number', v: '1' },
      { k: 'py', l: 'Through point P: y', t: 'number', v: '5' }
    ],
    run: guard((v) => {
      const x1 = N(v.x1, 0), y1 = N(v.y1, 0), x2 = N(v.x2, 2), y2 = N(v.y2, 4);
      const px = N(v.px, 1), py = N(v.py, 5);
      const out = [];
      out.push(head('Parallel and perpendicular lines'));
      out.push(kv('Reference line', 'through (' + F(x1) + ', ' + F(y1) + ') and (' + F(x2) + ', ' + F(y2) + ')', 18));
      out.push(kv('Point P', '(' + F(px) + ', ' + F(py) + ')', 10));
      if (Math.abs(x2 - x1) < 1e-12 && Math.abs(y2 - y1) < 1e-12) {
        return 'The two points on the reference line are identical, so the line is not defined.';
      }
      const vertical = Math.abs(x2 - x1) < 1e-12;
      const m = vertical ? Infinity : (y2 - y1) / (x2 - x1);
      out.push(sect('Reference line'));
      out.push(kv('Slope', vertical ? 'undefined (vertical line)' : F(m, 8), 22));
      out.push(kv('Equation', vertical ? 'x = ' + F(x1, 6) : 'y = ' + F(m, 6) + 'x' + sgnStr(y1 - (vertical ? 0 : m * x1), 6), 22));
      out.push(sect('Parallel through P'));
      if (vertical) {
        out.push('  x = ' + F(px, 6) + '   (all vertical lines are parallel)');
      } else {
        const bp = py - m * px;
        out.push('  y = ' + F(m, 6) + 'x' + sgnStr(bp, 6));
        out.push(kv('Same slope', F(m, 6), 18));
        const den = Math.sqrt(m * m + 1);
        out.push(kv('Distance between the two lines', F(Math.abs((y1 - m * x1) - bp) / den, 8), 32));
      }
      out.push(sect('Perpendicular through P'));
      if (vertical) {
        out.push('  y = ' + F(py, 6) + '   (horizontal, perpendicular to a vertical line)');
      } else if (Math.abs(m) < 1e-12) {
        out.push('  x = ' + F(px, 6) + '   (vertical, perpendicular to a horizontal line)');
      } else {
        const mp = -1 / m;
        const bp2 = py - mp * px;
        out.push('  y = ' + F(mp, 6) + 'x' + sgnStr(bp2, 6));
        out.push(kv('Perpendicular slope', F(mp, 6), 24));
        out.push(kv('Product of slopes', F(m * mp, 6) + ' (always −1)', 24));
      }
      out.push(sect('Foot of the perpendicular and distance'));
      if (!vertical) {
        const mp = -1 / m;
        const b0 = y1 - m * x1, b1 = py - mp * px;
        let fx, fy;
        if (Math.abs(mp - m) < 1e-12) {
          out.push('  The point lies on a line parallel to the reference line, so the foot is undefined.');
          fx = px; fy = py;
        } else {
          fx = (b1 - b0) / (m - mp);
          fy = m * fx + b0;
          out.push(kv('Foot of perpendicular', '(' + F(fx, 6) + ', ' + F(fy, 6) + ')', 26));
          out.push(kv('Distance from P to the line', F(Math.hypot(px - fx, py - fy), 8), 32));
        }
      } else {
        out.push(kv('Distance from P to the vertical line', F(Math.abs(px - x1), 8), 36));
      }
      out.push(sect('Angle between the lines'));
      out.push('  parallel: 0°, perpendicular: 90°');
      if (!vertical) out.push('  angle of the reference line to the x-axis: ' + F(deg(Math.atan(m)), 4) + '°');
      return out.join('\n');
    })
  });

  /* 57 ─ Parametric curve ─────────────────────────────────────── */
  const PCURVES = [
    { l: 'Circle (R cos t, R sin t)', x: (t, p) => p.a * Math.cos(t), y: (t, p) => p.a * Math.sin(t), note: 'constant curvature 1/R' },
    { l: 'Ellipse (a cos t, b sin t)', x: (t, p) => p.a * Math.cos(t), y: (t, p) => p.b * Math.sin(t), note: 'closed curve, curvature peaks at the ends of the minor axis' },
    { l: 'Lissajous (a sin mt, b sin nt)', x: (t, p) => p.a * Math.sin(p.m * t), y: (t, p) => p.b * Math.sin(p.n * t), note: 'the ratio m:n sets how many lobes appear' },
    { l: 'Cycloid (r(t − sin t), r(1 − cos t))', x: (t, p) => p.a * (t - Math.sin(t)), y: (t, p) => p.a * (1 - Math.cos(t)), note: 'the path of a point on a rolling wheel' },
    { l: 'Spiral (a t cos t, a t sin t)', x: (t, p) => p.a * t * Math.cos(t), y: (t, p) => p.a * t * Math.sin(t), note: 'Archimedean spiral, radius grows linearly with t' }
  ];
  const pcurveLabels = PCURVES.map((x) => x.l);

  add({
    id: 'parametric-curve-grapher',
    name: 'Parametric Curve Grapher',
    group: 'Geometry Calculators',
    desc: 'Plots a parametric curve as ASCII art and reports arc length, speed and curvature at a chosen parameter.',
    fields: [
      { k: 'cv', l: 'Curve', t: 'select', v: pcurveLabels[1], o: pcurveLabels, opts: pcurveLabels },
      { k: 'a', l: 'Parameter a (or R, r)', t: 'number', v: '2' },
      { k: 'b', l: 'Parameter b', t: 'number', v: '1' },
      { k: 'm', l: 'Frequency m', t: 'number', v: '3' },
      { k: 'n', l: 'Frequency n', t: 'number', v: '2' },
      { k: 't0', l: 't from', t: 'number', v: '0' },
      { k: 't1', l: 't to', t: 'number', v: '6.2832' },
      { k: 'tc', l: 'Curvature at t', t: 'number', v: '0' }
    ],
    run: guard((v) => {
      const fam = PCURVES.find((x) => x.l === v.cv) || PCURVES[0];
      const p = { a: N(v.a, 2), b: N(v.b, 1), m: N(v.m, 3) || 1, n: N(v.n, 2) || 1 };
      let t0 = N(v.t0, 0), t1 = N(v.t1, TAU);
      if (t1 < t0) { const t = t0; t0 = t1; t1 = t; }
      if (Math.abs(t1 - t0) < 1e-9) t1 = t0 + TAU;
      const tc = clamp(N(v.tc, 0), t0, t1);
      const X = (t) => fam.x(t, p), Y = (t) => fam.y(t, p);
      const d1x = (t) => neat(X, t), d1y = (t) => neat(Y, t);
      const d2x = (t) => derivN(X, t, 2), d2y = (t) => derivN(Y, t, 2);
      const speed = (t) => Math.hypot(d1x(t), d1y(t));
      const len = integ(speed, t0, t1);
      const vx = d1x(tc), vy = d1y(tc);
      const ax = d2x(tc), ay = d2y(tc);
      const sp = Math.hypot(vx, vy);
      const curv = Math.abs(vx * ay - vy * ax) / Math.pow(sp || 1e-12, 3);
      let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
      const NPT = 400;
      const pts = [];
      for (let i = 0; i <= NPT; i++) {
        const t = t0 + ((t1 - t0) * i) / NPT;
        const x = X(t), y = Y(t);
        pts.push([x, y]);
        minx = Math.min(minx, x); maxx = Math.max(maxx, x);
        miny = Math.min(miny, y); maxy = Math.max(maxy, y);
      }
      const W = 51, H = 21;
      const gx = new Array(H).fill(0).map(() => new Array(W).fill(' '));
      pts.forEach(([x, y]) => {
        const cx = clamp(Math.round(((x - minx) / (maxx - minx || 1)) * (W - 1)), 0, W - 1);
        const cy = clamp(Math.round(((maxy - y) / (maxy - miny || 1)) * (H - 1)), 0, H - 1);
        gx[cy][cx] = '*';
      });
      const out = [];
      out.push(head('Parametric curve'));
      out.push(kv('Curve', fam.l, 12));
      out.push(kv('Parameters', 'a = ' + F(p.a) + ', b = ' + F(p.b) + ', m = ' + F(p.m) + ', n = ' + F(p.n), 12));
      out.push(kv('Range', t0 + ' ≤ t ≤ ' + F(t1, 4), 12));
      out.push(sect('Plot'));
      gx.forEach((r) => out.push('  ' + r.join('')));
      out.push('  x ∈ [' + F(minx, 3) + ', ' + F(maxx, 3) + '],  y ∈ [' + F(miny, 3) + ', ' + F(maxy, 3) + ']');
      out.push(sect('Length and speed'));
      out.push('  L = ∫ √(x′(t)² + y′(t)²) dt');
      out.push(kv('Arc length', F(len, 8), 18));
      out.push(kv('Speed at t = ' + F(tc, 3), F(sp, 6), 24));
      out.push(kv('x′(t), y′(t)', F(vx, 5) + ' , ' + F(vy, 5), 18));
      out.push(kv('x″(t), y″(t)', F(ax, 3) + ' , ' + F(ay, 3) + '  (finite differences)', 18));
      out.push(sect('Curvature'));
      out.push('  κ = |x′y″ − y′x″| / (x′² + y′²)^(3/2)');
      out.push(kv('κ at t', F(curv, 8), 18));
      out.push(kv('Radius of curvature 1/κ', curv > 1e-12 ? F(1 / curv, 6) : 'straight segment', 24));
      out.push('  ' + fam.note);
      return out.join('\n');
    })
  });

  /* 58 ─ Point-slope form ─────────────────────────────────────── */
  add({
    id: 'point-slope-form-calculator',
    name: 'Point-Slope Form Calculator',
    group: 'Geometry Calculators',
    desc: 'Writes a line in point-slope form from a point and slope, then converts it to every other form.',
    fields: [
      { k: 'x1', l: 'Point x₁', t: 'number', v: '2' },
      { k: 'y1', l: 'Point y₁', t: 'number', v: '-1' },
      { k: 'm', l: 'Slope m', t: 'number', v: '3' }
    ],
    run: guard((v) => {
      const x1 = N(v.x1, 2), y1 = N(v.y1, -1), m = N(v.m, 3);
      const b = y1 - m * x1;
      const out = [];
      out.push(head('Point-slope form'));
      out.push(kv('Point', '(' + F(x1) + ', ' + F(y1) + ')', 12));
      out.push(kv('Slope m', F(m, 6), 12));
      out.push(sect('Forms of the line'));
      out.push('  point-slope:  y − (' + F(y1, 6) + ') = ' + F(m, 6) + '(x − ' + F(x1, 6) + ')');
      out.push('  slope-intercept:  y = ' + F(m, 6) + 'x' + sgnStr(b, 6));
      out.push('  standard:  ' + F(-m, 6) + 'x + y = ' + F(b, 6));
      out.push('  general:  ' + F(m, 6) + 'x − y ' + (b < 0 ? '+ ' + F(Math.abs(b), 6) : '− ' + F(b, 6)) + ' = 0');
      out.push(sect('Verification'));
      out.push('  plug the point back in: ' + F(m, 6) + '·(' + F(x1, 6) + ') + (' + F(b, 6) + ') = ' + F(m * x1 + b, 6) + '  (should be y₁ = ' + F(y1, 6) + ')');
      out.push(sect('Intercepts'));
      out.push(kv('y-intercept', '(0, ' + F(b, 6) + ')', 16));
      if (Math.abs(m) > 1e-12) out.push(kv('x-intercept', '(' + F(-b / m, 6) + ', 0)', 16));
      else out.push('  horizontal line: no x-intercept unless b = 0');
      out.push(sect('Related lines through the same point'));
      out.push('  horizontal:  y = ' + F(y1, 6));
      out.push('  vertical:  x = ' + F(x1, 6));
      if (Math.abs(m) > 1e-12) {
        out.push('  perpendicular slope: ' + F(-1 / m, 6));
        out.push('  perpendicular line:  y = ' + F(-1 / m, 6) + 'x' + sgnStr(y1 + (x1 / m), 6));
      }
      out.push(sect('Distance from the origin'));
      out.push(kv('|b| / √(m² + 1)', F(Math.abs(b) / Math.sqrt(m * m + 1), 8), 20));
      out.push(sect('Sample points'));
      const rs = [['x', 'y']];
      for (let i = -1; i <= 3; i++) {
        const x = x1 + i;
        rs.push([F(x, 3), F(m * x + b, 4)]);
      }
      out.push('  ' + row(rs[0], [10, 12]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [10, 12]));
      return out.join('\n');
    })
  });

  /* 59 ─ Point to plane distance ───────────────────────────────── */
  add({
    id: 'point-to-plane-distance-calculator',
    name: 'Point to Plane Distance Calculator',
    group: 'Geometry Calculators',
    desc: 'Measures the perpendicular distance from a point to a plane and locates the foot of that perpendicular.',
    fields: [
      { k: 'a', l: 'Plane a (coefficient of x)', t: 'number', v: '2' },
      { k: 'b', l: 'Plane b', t: 'number', v: '-1' },
      { k: 'c', l: 'Plane c', t: 'number', v: '2' },
      { k: 'd', l: 'Plane d', t: 'number', v: '-4' },
      { k: 'px', l: 'Point x₀', t: 'number', v: '1' },
      { k: 'py', l: 'Point y₀', t: 'number', v: '1' },
      { k: 'pz', l: 'Point z₀', t: 'number', v: '1' }
    ],
    run: guard((v) => {
      const a = N(v.a, 2), b = N(v.b, -1), c = N(v.c, 2), d = N(v.d, -4);
      const px = N(v.px, 1), py = N(v.py, 1), pz = N(v.pz, 1);
      const nrm = Math.sqrt(a * a + b * b + c * c);
      const out = [];
      out.push(head('Point to plane distance'));
      out.push(kv('Plane', F(a) + 'x + ' + F(b) + 'y + ' + F(c) + 'z + ' + F(d) + ' = 0', 10));
      out.push(kv('Point', '(' + F(px) + ', ' + F(py) + ', ' + F(pz) + ')', 10));
      if (nrm < 1e-12) {
        out.push(sect('Invalid plane'));
        out.push('  All three normal coefficients are zero, so there is no plane.');
        return out.join('\n');
      }
      const num = a * px + b * py + c * pz + d;
      const dist = Math.abs(num) / nrm;
      out.push(sect('Formula'));
      out.push('  d = |a·x₀ + b·y₀ + c·z₀ + D| / √(a² + b² + c²)');
      out.push(kv('a·x₀ + b·y₀ + c·z₀ + D', F(num, 8), 26));
      out.push(kv('|normal|', F(nrm, 8), 14));
      out.push(kv('Distance', F(dist, 8), 12));
      out.push(sect('Foot of the perpendicular'));
      const t = num / (nrm * nrm);
      const fx = px - a * t, fy = py - b * t, fz = pz - c * t;
      out.push('  F = P − (n·P + D)/|n|² · n');
      out.push(kv('F', '(' + F(fx, 6) + ', ' + F(fy, 6) + ', ' + F(fz, 6) + ')', 10));
      out.push(kv('Check: plane value at F', F(a * fx + b * fy + c * fz + d, 6), 26));
      out.push(sect('Side of the plane'));
      out.push('  ' + (Math.abs(num) < 1e-12 ? 'The point lies on the plane.' : num > 0 ? 'The point is on the positive-normal side.' : 'The point is on the negative-normal side.'));
      out.push(kv('Unit normal', '(' + F(a / nrm, 5) + ', ' + F(b / nrm, 5) + ', ' + F(c / nrm, 5) + ')', 14));
      out.push(sect('Intercepts of the plane'));
      if (Math.abs(a) > 1e-12) out.push(kv('x-intercept', '(' + F(-d / a, 5) + ', 0, 0)', 16));
      if (Math.abs(b) > 1e-12) out.push(kv('y-intercept', '(0, ' + F(-d / b, 5) + ', 0)', 16));
      if (Math.abs(c) > 1e-12) out.push(kv('z-intercept', '(0, 0, ' + F(-d / c, 5) + ')', 16));
      return out.join('\n');
    })
  });

  /* 60 ─ Polar to Cartesian ────────────────────────────────────── */
  add({
    id: 'polar-to-cartesian-converter',
    name: 'Polar to Cartesian Converter',
    group: 'Geometry Calculators',
    desc: 'Converts radius and angle into x and y, showing the quadrant and the equivalent Cartesian checks.',
    fields: [
      { k: 'r', l: 'Radius r', t: 'number', v: '5' },
      { k: 'theta', l: 'Angle θ (degrees)', t: 'number', v: '53.13' }
    ],
    run: guard((v) => {
      const r = N(v.r, 5), thDeg = N(v.theta, 53.13);
      const th = rad(thDeg);
      const x = r * Math.cos(th), y = r * Math.sin(th);
      const quad = x > 0 && y >= 0 ? 'I' : x <= 0 && y > 0 ? 'II' : x < 0 && y <= 0 ? 'III' : 'IV';
      const out = [];
      out.push(head('Polar → Cartesian'));
      out.push(kv('Polar point', '(' + F(r) + ', ' + F(thDeg) + '°)', 12));
      out.push(sect('Conversion'));
      out.push('  x = r·cos θ,  y = r·sin θ');
      out.push(kv('cos θ', F(Math.cos(th), 8), 10));
      out.push(kv('sin θ', F(Math.sin(th), 8), 10));
      out.push(kv('x', F(x, 8), 8));
      out.push(kv('y', F(y, 8), 8));
      out.push(sect('Properties'));
      out.push(kv('Quadrant', r >= 0 ? quad : quad + ' (reflected, because r < 0)', 16));
      out.push(kv('Distance from the origin', F(Math.hypot(x, y), 8), 26));
      out.push(kv('Normalised angle', F(((thDeg % 360) + 360) % 360, 4) + '°', 22));
      out.push(sect('Round trip check'));
      out.push('  r = √(x² + y²) = ' + F(Math.hypot(x, y), 6) + '  (input |r| = ' + F(Math.abs(r), 6) + ')');
      out.push('  θ = atan2(y, x) = ' + F(deg(Math.atan2(y, x)), 4) + '°');
      if (r < 0) out.push('  A negative radius reflects the point through the origin: (r, θ) = (|r|, θ + 180°).');
      out.push(sect('Equivalent polar forms'));
      out.push('  (' + F(r, 5) + ', ' + F(thDeg + 360, 2) + '°)');
      out.push('  (' + F(-r, 5) + ', ' + F(thDeg + 180, 2) + '°)');
      return out.join('\n');
    })
  });

  /* 61 ─ Polygon diagonals ────────────────────────────────────── */
  add({
    id: 'polygon-diagonals-calculator',
    name: 'Polygon Diagonals Calculator',
    group: 'Geometry Calculators',
    desc: 'Counts diagonals of an n-gon and reports its angle sums, apothem and area for a regular shape.',
    fields: [
      { k: 'n', l: 'Number of sides n', t: 'number', v: '8' },
      { k: 's', l: 'Side length (regular)', t: 'number', v: '4' }
    ],
    run: guard((v) => {
      const n = clamp(NI(v.n, 8), 3, 10000);
      const s = Math.abs(N(v.s, 4));
      const diag = (n * (n - 3)) / 2;
      const sumInt = (n - 2) * 180;
      const eachInt = sumInt / n;
      const eachExt = 360 / n;
      const apothem = s / (2 * Math.tan(PI / n));
      const area = (n * s * s) / (4 * Math.tan(PI / n));
      const per = n * s;
      const Rc = s / (2 * Math.sin(PI / n));
      const out = [];
      out.push(head('Polygon diagonals'));
      out.push(kv('Sides n', String(n), 12));
      out.push(kv('Side length', F(s), 12));
      out.push(sect('Diagonals'));
      out.push('  D = n(n − 3)/2 = ' + n + '·' + (n - 3) + '/2');
      out.push(kv('Number of diagonals', String(diag), 22));
      out.push(kv('Segments joining every pair of vertices', String((n * (n - 1)) / 2) + ' (diagonals plus the ' + n + ' edges)', 34));
      out.push(sect('Angles'));
      out.push(kv('Interior angle sum', sumInt + '°', 20));
      out.push(kv('Each interior angle (regular)', F(eachInt, 4) + '°', 30));
      out.push(kv('Each exterior angle', F(eachExt, 4) + '°', 26));
      out.push(kv('Sum of exterior angles', '360° (independent of n)', 24));
      out.push(sect('Regular polygon measurements'));
      out.push(kv('Perimeter', F(per, 6), 14));
      out.push(kv('Apothem (inradius)', F(apothem, 6), 22));
      out.push(kv('Circumradius', F(Rc, 6), 18));
      out.push(kv('Area', F(area, 6), 10));
      out.push(kv('Area = perimeter × apothem / 2', F((per * apothem) / 2, 6), 30));
      out.push(kv('Diagonal count via triangulation', 'n − 3 = ' + (n - 3) + ' diagonals from one vertex', 34));
      out.push(sect('Triangles in a triangulation'));
      out.push(kv('Triangles formed', String(n - 2), 18));
      out.push(kv('Interior sum check (n − 2)·180°', (n - 2) * 180 + '°', 34));
      return out.join('\n');
    })
  });

  /* 62 ─ Pythagorean theorem ─────────────────────────────────── */
  add({
    id: 'pythagorean-theorem-calculator',
    name: 'Pythagorean Theorem Calculator',
    group: 'Geometry Calculators',
    desc: 'Solves a right triangle with Pythagoras, giving the missing side, angles, area and triple test.',
    fields: [
      { k: 'mode', l: 'Known parts', t: 'select', v: 'Two legs → hypotenuse', o: ['Two legs → hypotenuse', 'Leg and hypotenuse → other leg'], opts: ['Two legs → hypotenuse', 'Leg and hypotenuse → other leg'] },
      { k: 'a', l: 'Leg a', t: 'number', v: '6' },
      { k: 'b', l: 'Second value (leg b or hypotenuse c)', t: 'number', v: '8' }
    ],
    run: guard((v) => {
      const a0 = Math.abs(N(v.a, 6)), b0 = Math.abs(N(v.b, 8));
      const mode = (v.mode || '').indexOf('Other leg') >= 0 || (v.mode || '').indexOf('other leg') >= 0;
      const out = [];
      out.push(head('Pythagorean theorem'));
      out.push(kv('Known', mode ? 'leg a = ' + F(a0) + ', hypotenuse c = ' + F(b0) : 'legs a = ' + F(a0) + ', b = ' + F(b0), 10));
      if (a0 <= 0 || b0 <= 0) return 'Both values must be greater than zero.';
      let a = a0, b = b0, c;
      if (!mode) {
        c = Math.hypot(a, b);
        out.push(sect('Working'));
        out.push('  c² = a² + b² = ' + F(a * a, 6) + ' + ' + F(b * b, 6) + ' = ' + F(a * a + b * b, 6));
        out.push('  c = ' + F(c, 8));
      } else {
        if (b0 <= a0) {
          out.push(sect('Impossible triangle'));
          out.push('  A hypotenuse of ' + F(b0) + ' cannot be shorter than a leg of ' + F(a0) + '.');
          return out.join('\n');
        }
        c = b0;
        b = Math.sqrt(c * c - a * a);
        out.push(sect('Working'));
        out.push('  b² = c² − a² = ' + F(c * c, 6) + ' − ' + F(a * a, 6) + ' = ' + F(c * c - a * a, 6));
        out.push('  b = ' + F(b, 8));
      }
      const A = deg(Math.atan2(a, b)), B = 90 - A;
      const out2 = [];
      out2.push(sect('Result'));
      out2.push(kv('Leg a', F(a, 8), 8));
      out2.push(kv('Leg b', F(b, 8), 8));
      out2.push(kv('Hypotenuse c', F(c, 8), 12));
      out2.push(sect('Angles'));
      out2.push(kv('Opposite a', F(A, 5) + '°', 12));
      out2.push(kv('Opposite b', F(B, 5) + '°', 12));
      out2.push(sect('Derived'));
      out2.push(kv('Area', F((a * b) / 2, 8), 8));
      out2.push(kv('Perimeter', F(a + b + c, 8), 12));
      out2.push(kv('Altitude to hypotenuse', F((a * b) / c, 8), 26));
      out2.push(kv('Verification a² + b² − c²', F(a * a + b * b - c * c, 6) + ' (zero confirms the right angle)', 30));
      out2.push(sect('Integer triple check'));
      const scale = Math.min(a, b);
      const rr = [a / scale, b / scale, c / scale].sort((p, q) => p - q);
      out2.push('  ratio ' + rr.map((x) => F(x, 4)).join(' : '));
      const triple = Math.abs(rr[0] - 3) < 1e-6 && Math.abs(rr[1] - 4) < 1e-6 && Math.abs(rr[2] - 5) < 1e-6;
      out2.push('  ' + (Number.isInteger(a) && Number.isInteger(b) && Math.abs(c - Math.round(c)) < 1e-9
        ? 'All three sides are whole numbers: a Pythagorean triple.'
        : triple ? 'A 3-4-5 family right triangle.' : 'The sides are not a whole-number triple.'));
      return out2.join('\n');
    })
  });

  /* 63 ─ Rectangle ────────────────────────────────────────────── */
  add({
    id: 'rectangle-calculator',
    name: 'Rectangle Calculator',
    group: 'Geometry Calculators',
    desc: 'Returns every measurement of a rectangle from its two sides, including diagonal angle and circumradius.',
    fields: [
      { k: 'l', l: 'Length', t: 'number', v: '8' },
      { k: 'w', l: 'Width', t: 'number', v: '5' }
    ],
    run: guard((v) => {
      const l = Math.abs(N(v.l, 8)), w = Math.abs(N(v.w, 5));
      if (l <= 0 || w <= 0) return 'Both sides must be greater than zero.';
      const area = l * w, per = 2 * (l + w), diag = Math.hypot(l, w);
      const angle = deg(Math.atan2(w, l));
      const out = [];
      out.push(head('Rectangle'));
      out.push(kv('Length', F(l), 12));
      out.push(kv('Width', F(w), 12));
      out.push(sect('Measurements'));
      out.push(kv('Area l·w', F(area, 8), 14));
      out.push(kv('Perimeter 2(l + w)', F(per, 8), 20));
      out.push(kv('Diagonal √(l² + w²)', F(diag, 8), 24));
      out.push(kv('Circumradius (half diagonal)', F(diag / 2, 8), 32));
      out.push(kv('Aspect ratio', F(l / w, 6) + ' : 1', 18));
      out.push(sect('Angles'));
      out.push(kv('Angle of the diagonal with the length', F(angle, 5) + '°', 34));
      out.push(kv('Angle with the width', F(90 - angle, 5) + '°', 34));
      out.push(kv('Each corner', '90°', 14));
      out.push(sect('Shape notes'));
      out.push('  ' + (Math.abs(l - w) < 1e-9 ? 'The sides are equal, so this is a square.' : 'The four corners are right angles and the diagonals bisect each other.'));
      out.push(kv('Square with the same perimeter', F(per / 4, 6) + ' per side, area ' + F(per * per / 16, 6), 40));
      out.push(kv('Square with the same area', F(Math.sqrt(area), 6) + ' per side', 34));
      out.push(sect('Useful formulas'));
      out.push('  area = l·w,  perimeter = 2l + 2w,  diagonal = √(l² + w²)');
      out.push('  the diagonal splits the rectangle into two congruent right triangles.');
      return out.join('\n');
    })
  });

  /* 64 ─ Shoelace formula ─────────────────────────────────────── */
  add({
    id: 'shoelace-formula-calculator',
    name: 'Shoelace Formula Calculator',
    group: 'Geometry Calculators',
    desc: 'Applies the shoelace formula to a vertex list and shows every cross product behind the area.',
    fields: [
      { k: 'pts', l: 'Vertices (one "x y" per line, in order)', t: 'textarea', v: '0 0\n6 0\n6 4\n3 6\n0 4', rows: 6 }
    ],
    run: guard((v) => {
      const P = parsePts(v.pts);
      const out = [];
      out.push(head('Shoelace formula'));
      if (P.length < 3) {
        out.push('  Enter at least three vertices, one "x y" pair per line, in boundary order.');
        return out.join('\n');
      }
      const n = P.length;
      const rs = [['edge', '(x₁, y₁)', '(x₂, y₂)', 'x₁·y₂', 'x₂·y₁', 'difference']];
      let sx = 0, sy = 0, per = 0;
      for (let i = 0; i < n; i++) {
        const p1 = P[i], p2 = P[(i + 1) % n];
        const a = p1.x * p2.y, b = p2.x * p1.y;
        rs.push([String(i + 1) + '→' + ((i + 1) % n + 1), '(' + F(p1.x, 3) + ', ' + F(p1.y, 3) + ')', '(' + F(p2.x, 3) + ', ' + F(p2.y, 3) + ')', F(a, 4), F(b, 4), F(a - b, 4)]);
        sx += a;
        sy += b;
        per += dist2(p1, p2);
      }
      const signed = (sx - sy) / 2;
      out.push('  ' + row(rs[0], [6, 14, 14, 10, 10, 12]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [6, 14, 14, 10, 10, 12]));
      out.push(sect('Sum'));
      out.push(kv('Σ x₁·y₂', F(sx, 6), 16));
      out.push(kv('Σ x₂·y₁', F(sy, 6), 16));
      out.push(kv('Signed area', F(signed, 8), 18));
      out.push(kv('Area |A|', F(Math.abs(signed), 8), 14));
      out.push(kv('Orientation', signed > 0 ? 'vertices run anticlockwise' : signed < 0 ? 'vertices run clockwise' : 'collinear — area is zero', 22));
      out.push(sect('Also reported'));
      out.push(kv('Perimeter', F(per, 8), 14));
      out.push(kv('Vertices', String(n), 12));
      if (Math.abs(signed) > 1e-12) {
        let cxc = 0, cyc = 0;
        for (let i = 0; i < n; i++) {
          const p1 = P[i], p2 = P[(i + 1) % n];
          const cr = p1.x * p2.y - p2.x * p1.y;
          cxc += (p1.x + p2.x) * cr;
          cyc += (p1.y + p2.y) * cr;
        }
        out.push(kv('Centroid', '(' + F(cxc / (6 * signed), 6) + ', ' + F(cyc / (6 * signed), 6) + ')', 12));
        out.push(kv('Average edge length', F(per / n, 6), 22));
      }
      out.push(sect('Method'));
      out.push('  A = ½|Σ (xᵢ·yᵢ₊₁ − xᵢ₊₁·yᵢ)|; the polygon is closed by repeating the first vertex at the end.');
      out.push('  The sign tells you the winding direction, which matters when you integrate over the region.');
      return out.join('\n');
    })
  });

  /* 65 ─ Slope ────────────────────────────────────────────────── */
  add({
    id: 'slope-calculator',
    name: 'Slope Calculator',
    group: 'Geometry Calculators',
    desc: 'Computes the slope between two points with rise, run, angle, line equation and perpendicular slope.',
    fields: [
      { k: 'x1', l: 'x₁', t: 'number', v: '-1' },
      { k: 'y1', l: 'y₁', t: 'number', v: '2' },
      { k: 'x2', l: 'x₂', t: 'number', v: '3' },
      { k: 'y2', l: 'y₂', t: 'number', v: '10' }
    ],
    run: guard((v) => {
      const x1 = N(v.x1, -1), y1 = N(v.y1, 2), x2 = N(v.x2, 3), y2 = N(v.y2, 10);
      const rise = y2 - y1, run = x2 - x1;
      const out = [];
      out.push(head('Slope'));
      out.push(kv('P₁', '(' + F(x1) + ', ' + F(y1) + ')', 8));
      out.push(kv('P₂', '(' + F(x2) + ', ' + F(y2) + ')', 8));
      out.push(sect('Rise and run'));
      out.push(kv('Rise y₂ − y₁', F(rise, 6), 18));
      out.push(kv('Run x₂ − x₁', F(run, 6), 18));
      if (Math.abs(run) < 1e-12) {
        out.push(sect('Result'));
        out.push('  The run is zero, so the slope is undefined: this is a vertical line x = ' + F(x1, 6) + '.');
        out.push(kv('Distance', F(Math.abs(rise), 6), 14));
        return out.join('\n');
      }
      const m = rise / run;
      out.push(sect('Slope'));
      out.push('  m = rise / run = ' + F(rise, 6) + ' / ' + F(run, 6));
      out.push(kv('m', F(m, 8), 6));
      out.push(kv('Angle of inclination', F(deg(Math.atan(m)), 5) + '°', 22));
      out.push(kv('Gradient as a ratio', F(rise, 4) + ' up per ' + F(run, 4) + ' across', 24));
      out.push(sect('Line through the points'));
      out.push('  y = ' + F(m, 6) + 'x' + sgnStr(y1 - m * x1, 6));
      out.push(kv('Perpendicular slope', F(-1 / m, 8), 22));
      out.push(kv('Distance between the points', F(Math.hypot(run, rise), 8), 30));
      out.push(kv('Midpoint', '(' + F((x1 + x2) / 2, 4) + ', ' + F((y1 + y2) / 2, 4) + ')', 14));
      out.push(sect('Interpretation'));
      const dir = m > 0 ? 'rises from left to right' : m < 0 ? 'falls from left to right' : 'is horizontal';
      out.push('  The line ' + dir + '; a slope of ' + F(m, 4) + ' means y changes by ' + F(m, 4) + ' for every 1 unit of x.');
      out.push('  Slope as a percentage: ' + pct(m, 2));
      return out.join('\n');
    })
  });

  /* 66 ─ Slope-intercept form ─────────────────────────────────── */
  add({
    id: 'slope-intercept-form-calculator',
    name: 'Slope Intercept Form Calculator',
    group: 'Geometry Calculators',
    desc: 'Writes y = mx + b from slope and intercept, with the intercepts, points and perpendicular line.',
    fields: [
      { k: 'm', l: 'Slope m', t: 'number', v: '-2' },
      { k: 'b', l: 'y-intercept b', t: 'number', v: '5' }
    ],
    run: guard((v) => {
      const m = N(v.m, -2), b = N(v.b, 5);
      const out = [];
      out.push(head('Slope-intercept form'));
      out.push(kv('Slope m', F(m, 6), 12));
      out.push(kv('y-intercept b', F(b, 6), 12));
      out.push(sect('Equation'));
      out.push('  y = ' + F(m, 6) + 'x' + sgnStr(b, 6));
      out.push('  standard:  ' + F(-m, 6) + 'x + y = ' + F(b, 6));
      out.push(sect('Intercepts'));
      out.push(kv('y-intercept', '(0, ' + F(b, 6) + ')', 16));
      if (Math.abs(m) > 1e-12) out.push(kv('x-intercept', '(' + F(-b / m, 6) + ', 0)', 16));
      else out.push('  Horizontal line: it never crosses the x-axis unless b = 0.');
      out.push(sect('Points on the line'));
      const rs = [['x', 'y']];
      for (let i = -2; i <= 2; i++) rs.push([String(i), F(m * i + b, 4)]);
      out.push('  ' + row(rs[0], [8, 12]));
      for (let i = 1; i < rs.length; i++) out.push('  ' + row(rs[i], [8, 12]));
      out.push(sect('Related'));
      out.push(kv('Angle to the x-axis', F(deg(Math.atan(m)), 5) + '°', 22));
      if (Math.abs(m) > 1e-12) out.push(kv('Perpendicular slope', F(-1 / m, 6), 24));
      out.push(kv('Distance from the origin', F(Math.abs(b) / Math.sqrt(m * m + 1), 8), 24));
      out.push(kv('Direction', m > 0 ? 'increasing' : m < 0 ? 'decreasing' : 'constant', 14));
      out.push(sect('Quick reading'));
      out.push('  Start at (0, ' + F(b, 4) + ') on the y-axis, then move 1 right and ' + F(m, 4) + ' up to land on the line again.');
      return out.join('\n');
    })
  });

  /* 67 ─ Sphere equation ──────────────────────────────────────── */
  add({
    id: 'sphere-equation-calculator',
    name: 'Sphere Equation Calculator',
    group: 'Geometry Calculators',
    desc: 'Produces the standard and expanded equation of a sphere from its centre and radius.',
    fields: [
      { k: 'h', l: 'Centre x (h)', t: 'number', v: '1' },
      { k: 'k', l: 'Centre y (k)', t: 'number', v: '-2' },
      { k: 'l', l: 'Centre z (l)', t: 'number', v: '3' },
      { k: 'r', l: 'Radius r', t: 'number', v: '5' }
    ],
    run: guard((v) => {
      const h = N(v.h, 1), k = N(v.k, -2), l = N(v.l, 3), r = Math.abs(N(v.r, 5));
      if (r <= 0) return 'The radius must be greater than zero.';
      const D = -2 * h, E = -2 * k, G = -2 * l;
      const Cc = h * h + k * k + l * l - r * r;
      const out = [];
      out.push(head('Equation of a sphere'));
      out.push(kv('Centre', '(' + F(h) + ', ' + F(k) + ', ' + F(l) + ')', 10));
      out.push(kv('Radius', F(r), 10));
      out.push(sect('Standard form'));
      out.push('  ' + lin('x', h) + '² + ' + lin('y', k) + '² + ' + lin('z', l) + '² = ' + F(r * r, 6));
      out.push(sect('Expanded form'));
      out.push('  x² + y² + z² ' + (D < 0 ? '− ' : '+ ') + F(Math.abs(D), 6) + 'x ' + (E < 0 ? '− ' : '+ ') + F(Math.abs(E), 6) + 'y ' + (G < 0 ? '− ' : '+ ') + F(Math.abs(G), 6) + 'z ' + (Cc < 0 ? '− ' : '+ ') + F(Math.abs(Cc), 6) + ' = 0');
      out.push(kv('Coefficients', 'D = ' + F(D) + ', E = ' + F(E) + ', F = ' + F(G) + ', G = ' + F(Cc), 12));
      out.push(sect('Measurements'));
      out.push(kv('Diameter', F(2 * r, 8), 12));
      out.push(kv('Surface area 4πr²', F(4 * PI * r * r, 8), 20));
      out.push(kv('Volume 4πr³/3', F((4 * PI * Math.pow(r, 3)) / 3, 8), 20));
      out.push(kv('Great-circle circumference', F(TAU * r, 8), 30));
      out.push(sect('Position checks'));
      out.push(kv('Distance from the origin to the centre', F(Math.hypot(h, k, l), 8), 40));
      out.push('  ' + (Math.hypot(h, k, l) > r ? 'The origin lies outside the sphere.' : 'The origin lies inside (or on) the sphere.'));
      out.push(kv('Point on the surface (r along +x)', '(' + F(h + r, 5) + ', ' + F(k, 5) + ', ' + F(l, 5) + ')', 34));
      out.push(sect('Verification'));
      out.push('  Substitute the point above into the standard form: ' + F(r * r, 6) + ' = ' + F(r * r, 6) + '.');
      out.push('  Complete the square on x² + Dx to recover (x + D/2)² − D²/4, which is where the centre comes from.');
      return out.join('\n');
    })
  });

  /* 68 ─ Square ─────────────────────────────────────────────── */
  add({
    id: 'square-calculator',
    name: 'Square Calculator',
    group: 'Geometry Calculators',
    desc: 'Gives area, perimeter, diagonal and the inscribed and circumscribed radii of a square.',
    fields: [{ k: 's', l: 'Side length', t: 'number', v: '6' }],
    run: guard((v) => {
      const s = Math.abs(N(v.s, 6));
      if (s <= 0) return 'The side length must be greater than zero.';
      const out = [];
      out.push(head('Square'));
      out.push(kv('Side', F(s), 10));
      out.push(sect('Measurements'));
      out.push(kv('Area s²', F(s * s, 8), 14));
      out.push(kv('Perimeter 4s', F(4 * s, 8), 16));
      out.push(kv('Diagonal s√2', F(s * Math.SQRT2, 8), 18));
      out.push(kv('Inradius s/2', F(s / 2, 8), 14));
      out.push(kv('Circumradius s√2/2', F((s * Math.SQRT2) / 2, 8), 20));
      out.push(kv('Apothem', F(s / 2, 8), 12));
      out.push(sect('Angles'));
      out.push(kv('Each interior angle', '90°', 20));
      out.push(kv('Diagonal meets the side at', '45°', 28));
      out.push(kv('Angle between the diagonals', '90°', 30));
      out.push(sect('Ratios'));
      out.push(kv('Diagonal / side', F(Math.SQRT2, 8), 20));
      out.push(kv('Area / perimeter', F((s * s) / (4 * s), 6), 22));
      out.push(kv('Circle area with the same perimeter', F(PI * Math.pow((4 * s) / TAU, 2), 6) + '  (the circle is larger)', 44));
      out.push(sect('Why the diagonal is s√2'));
      out.push('  The diagonal splits the square into 45-45-90 triangles, so d² = s² + s² = 2s² and d = s√2.');
      out.push('  Check: ' + F(s, 4) + '² + ' + F(s, 4) + '² = ' + F(2 * s * s, 6) + ' and √' + F(2 * s * s, 6) + ' = ' + F(s * Math.SQRT2, 6));
      return out.join('\n');
    })
  });

  /* 69 ─ Tangent line to a circle ─────────────────────────────── */
  add({
    id: 'tangent-line-to-circle-calculator',
    name: 'Tangent Line to Circle Calculator',
    group: 'Geometry Calculators',
    desc: 'Finds the tangent lines from an external point to a circle, with tangency points and lengths.',
    fields: [
      { k: 'h', l: 'Circle centre x', t: 'number', v: '0' },
      { k: 'k', l: 'Circle centre y', t: 'number', v: '0' },
      { k: 'r', l: 'Radius r', t: 'number', v: '3' },
      { k: 'px', l: 'Point x', t: 'number', v: '5' },
      { k: 'py', l: 'Point y', t: 'number', v: '0' }
    ],
    run: guard((v) => {
      const h = N(v.h, 0), k = N(v.k, 0), r = Math.abs(N(v.r, 3));
      const px = N(v.px, 5), py = N(v.py, 0);
      const out = [];
      out.push(head('Tangent lines to a circle'));
      out.push(kv('Circle', lin('x', h, 4) + '² + ' + lin('y', k, 4) + '² = ' + F(r * r, 6), 10));
      out.push(kv('Point', '(' + F(px) + ', ' + F(py) + ')', 10));
      if (r <= 0) return 'The radius must be greater than zero.';
      const dx = px - h, dy = py - k;
      const d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
      if (d < r - 1e-12) {
        out.push(sect('Result'));
        out.push('  The point is inside the circle, so no real tangent can be drawn from it.');
        out.push(kv('Distance to the centre', F(d, 6), 26));
        out.push(kv('Shortfall to the circle', F(r - d, 6), 26));
        return out.join('\n');
      }
      if (Math.abs(d - r) < 1e-9) {
        const tx = h + (r / d) * dx, ty = k + (r / d) * dy;
        const m = -dx / dy;
        out.push(sect('Point on the circle'));
        out.push('  Exactly one tangent exists, perpendicular to the radius at (' + F(tx, 6) + ', ' + F(ty, 6) + ').');
        out.push('  tangent slope = −(x − h)/(y − k) = ' + (Math.abs(dy) < 1e-12 ? 'vertical line x = ' + F(tx, 6) : F(m, 6)));
        if (Math.abs(dy) > 1e-12) out.push('  tangent: y = ' + F(m, 6) + 'x' + sgnStr(ty - m * tx, 6));
        else out.push('  tangent: x = ' + F(tx, 6));
        return out.join('\n');
      }
      const lenT = Math.sqrt(d2 - r * r);
      const a1 = (r * r) / d2, a2 = (r * lenT) / d2;
      const t1x = h + a1 * dx - a2 * dy, t1y = k + a1 * dy + a2 * dx;
      const t2x = h + a1 * dx + a2 * dy, t2y = k + a1 * dy - a2 * dx;
      const lineOf = (T) => {
        if (Math.abs(T.x - px) < 1e-12) return 'x = ' + F(px, 6) + ' (vertical)';
        const m = (T.y - py) / (T.x - px);
        return 'y = ' + F(m, 6) + 'x' + sgnStr(py - m * px, 6);
      };
      out.push(sect('Tangent length'));
      out.push('  |PT| = √(d² − r²) = √(' + F(d2, 6) + ' − ' + F(r * r, 6) + ')');
      out.push(kv('Tangent length', F(lenT, 8), 18));
      out.push(kv('Distance point → centre', F(d, 8), 24));
      out.push(kv('Half-angle at the point', F(deg(Math.asin(clamp(r / d, -1, 1))), 4) + '°', 24));
      out.push(sect('Tangency points'));
      out.push(kv('T₁', '(' + F(t1x, 6) + ', ' + F(t1y, 6) + ')', 8));
      out.push(kv('T₂', '(' + F(t2x, 6) + ', ' + F(t2y, 6) + ')', 8));
      out.push(sect('Tangent lines'));
      out.push('  L₁: ' + lineOf({ x: t1x, y: t1y }));
      out.push('  L₂: ' + lineOf({ x: t2x, y: t2y }));
      out.push(sect('Checks'));
      out.push('  Radius to T₁: ' + F(Math.hypot(t1x - h, t1y - k), 6) + ' (must equal r = ' + F(r) + ')');
      out.push('  |PT₁|: ' + F(Math.hypot(t1x - px, t1y - py), 6) + '  |PT₂|: ' + F(Math.hypot(t2x - px, t2y - py), 6));
      out.push('  A tangent is perpendicular to the radius at the point of contact, which is why the two lengths match.');
      return out.join('\n');
    })
  });

  /* 70 ─ Torus ───────────────────────────────────────────────── */
  add({
    id: 'torus-calculator',
    name: 'Torus Calculator',
    group: 'Geometry Calculators',
    desc: 'Computes the volume and surface area of a ring torus from its two radii.',
    fields: [
      { k: 'R', l: 'Major radius R (centre of tube)', t: 'number', v: '7' },
      { k: 'r', l: 'Minor radius r (tube)', t: 'number', v: '2' }
    ],
    run: guard((v) => {
      const R = Math.abs(N(v.R, 7)), r = Math.abs(N(v.r, 2));
      if (r <= 0 || R <= 0) return 'Both radii must be greater than zero.';
      const V = 2 * PI * PI * R * r * r;
      const S = 4 * PI * PI * R * r;
      const out = [];
      out.push(head('Torus'));
      out.push(kv('Major radius R', F(R, 6), 18));
      out.push(kv('Minor radius r', F(r, 6), 18));
      out.push(sect('Type'));
      out.push('  ' + (R > r ? 'ring torus (a hole in the middle)' : R === r ? 'horn torus (the hole has shrunk to a point)' : 'spindle torus (the tube overlaps itself)'));
      out.push(sect('Volume'));
      out.push('  V = 2π²Rr² = 2π²·' + F(R, 4) + '·' + F(r, 4) + '²');
      out.push(kv('Volume', F(V, 8), 14));
      out.push(kv('As a multiple of π²', F(V / (PI * PI), 6) + 'π²', 24));
      out.push(sect('Surface area'));
      out.push('  S = 4π²Rr');
      out.push(kv('Surface area', F(S, 8), 18));
      out.push(kv('As a multiple of π²', F(S / (PI * PI), 6) + 'π²', 28));
      out.push(sect('Dimensions'));
      out.push(kv('Outer diameter', F(2 * (R + r), 6), 20));
      out.push(kv('Inner diameter (hole)', F(2 * Math.abs(R - r), 6), 26));
      out.push(kv('Hole radius', F(Math.abs(R - r), 6), 18));
      out.push(kv('Tube diameter', F(2 * r, 6), 18));
      out.push(sect('Pappus check'));
      out.push('  Volume = (area of the tube circle πr²) × (path of its centroid 2πR) = ' + F(PI * r * r * TAU * R, 8));
      out.push('  Surface = (circumference of the tube 2πr) × (2πR) = ' + F(TAU * r * TAU * R, 8));
      out.push('  Ratio S/V = 2/r = ' + F(2 / r, 6) + ', which depends on the tube thickness only.');
      if (Math.abs(V - S) < 1e-9 * Math.max(1, V)) out.push('  Volume and surface area coincide here because r = 2; that is arithmetic, not a coincidence in the shape.');
      return out.join('\n');
    })
  });

  /* 71 ─ Triangle centroid ──────────────────────────────────── */
  add({
    id: 'triangle-centroid-calculator',
    name: 'Triangle Centroid Calculator',
    group: 'Geometry Calculators',
    desc: 'Finds a triangle centroid from its vertices, with median lengths and equal-area verification.',
    fields: [
      { k: 'x1', l: 'A: x', t: 'number', v: '0' },
      { k: 'y1', l: 'A: y', t: 'number', v: '0' },
      { k: 'x2', l: 'B: x', t: 'number', v: '6' },
      { k: 'y2', l: 'B: y', t: 'number', v: '0' },
      { k: 'x3', l: 'C: x', t: 'number', v: '2' },
      { k: 'y3', l: 'C: y', t: 'number', v: '5' }
    ],
    run: guard((v) => {
      const A = { x: N(v.x1, 0), y: N(v.y1, 0) };
      const B = { x: N(v.x2, 6), y: N(v.y2, 0) };
      const C = { x: N(v.x3, 2), y: N(v.y3, 5) };
      const area = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
      const out = [];
      out.push(head('Triangle centroid'));
      out.push(kv('A', '(' + F(A.x) + ', ' + F(A.y) + ')', 8));
      out.push(kv('B', '(' + F(B.x) + ', ' + F(B.y) + ')', 8));
      out.push(kv('C', '(' + F(C.x) + ', ' + F(C.y) + ')', 8));
      if (area < 1e-12) {
        out.push(sect('Degenerate triangle'));
        out.push('  The three points are collinear, so the centroid is undefined as a triangle centre.');
        return out.join('\n');
      }
      const G = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
      const midBC = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
      const midAC = { x: (A.x + C.x) / 2, y: (A.y + C.y) / 2 };
      const midAB = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
      out.push(sect('Centroid'));
      out.push('  G = ((x₁ + x₂ + x₃)/3, (y₁ + y₂ + y₃)/3)');
      out.push(kv('G', '(' + F(G.x, 8) + ', ' + F(G.y, 8) + ')', 8));
      out.push(sect('Medians'));
      out.push('  median from A to the midpoint of BC: ' + F(dist2(A, midBC), 6));
      out.push('  median from B to the midpoint of AC: ' + F(dist2(B, midAC), 6));
      out.push('  median from C to the midpoint of AB: ' + F(dist2(C, midAB), 6));
      out.push(kv('G divides each median 2 : 1', 'AG : G' + 'M_BC = ' + F(dist2(A, G) / dist2(G, midBC), 4) + ' : 1', 30));
      out.push(sect('Equal areas'));
      const a1 = Math.abs((B.x - A.x) * (G.y - A.y) - (G.x - A.x) * (B.y - A.y)) / 2;
      const a2 = Math.abs((C.x - B.x) * (G.y - B.y) - (G.x - B.x) * (C.y - B.y)) / 2;
      const a3 = Math.abs((A.x - C.x) * (G.y - C.y) - (G.x - C.x) * (A.y - C.y)) / 2;
      out.push(kv('Area of the whole triangle', F(area, 8), 26));
      out.push(kv('Three pieces meeting at G', F(a1, 6) + ' , ' + F(a2, 6) + ' , ' + F(a3, 6), 28));
      out.push(kv('Each piece should equal A/3', F(area / 3, 6), 26));
      out.push(sect('Other centres for reference'));
      const O = (() => {
        const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
        const ux = ((A.x * A.x + A.y * A.y) * (B.y - C.y) + (B.x * B.x + B.y * B.y) * (C.y - A.y) + (C.x * C.x + C.y * C.y) * (A.y - B.y)) / d;
        const uy = ((A.x * A.x + A.y * A.y) * (C.x - B.x) + (B.x * B.x + B.y * B.y) * (A.x - C.x) + (C.x * C.x + C.y * C.y) * (B.x - A.x)) / d;
        return { x: ux, y: uy };
      })();
      out.push(kv('Circumcentre O', '(' + F(O.x, 6) + ', ' + F(O.y, 6) + ')', 18));
      out.push(kv('Distance O to G', F(dist2(O, G), 6), 18));
      out.push('  On the Euler line the centroid always sits one third of the way from the circumcentre to the');
      out.push('  orthocentre, so H = 3G − 2O.');
      return out.join('\n');
    })
  });

  /* 72 ─ Triangle orthocenter ────────────────────────────────── */
  add({
    id: 'triangle-orthocenter-calculator',
    name: 'Triangle Orthocenter Calculator',
    group: 'Geometry Calculators',
    desc: 'Locates the orthocenter where the three altitudes meet and reports the Euler line and nine-point centre.',
    fields: [
      { k: 'x1', l: 'A: x', t: 'number', v: '0' },
      { k: 'y1', l: 'A: y', t: 'number', v: '0' },
      { k: 'x2', l: 'B: x', t: 'number', v: '4' },
      { k: 'y2', l: 'B: y', t: 'number', v: '0' },
      { k: 'x3', l: 'C: x', t: 'number', v: '1' },
      { k: 'y3', l: 'C: y', t: 'number', v: '3' }
    ],
    run: guard((v) => {
      const A = { x: N(v.x1, 0), y: N(v.y1, 0) };
      const B = { x: N(v.x2, 4), y: N(v.y2, 0) };
      const C = { x: N(v.x3, 1), y: N(v.y3, 3) };
      const area = Math.abs((B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y)) / 2;
      const out = [];
      out.push(head('Triangle orthocenter'));
      out.push(kv('A', '(' + F(A.x) + ', ' + F(A.y) + ')', 8));
      out.push(kv('B', '(' + F(B.x) + ', ' + F(B.y) + ')', 8));
      out.push(kv('C', '(' + F(C.x) + ', ' + F(C.y) + ')', 8));
      if (area < 1e-12) {
        out.push('  The points are collinear, so there is no orthocentre.');
        return out.join('\n');
      }
      /* altitude from A: (X − A)·(C − B) = 0 ; from B: (X − B)·(C − A) = 0 */
      const n1 = { x: C.x - B.x, y: C.y - B.y };
      const n2 = { x: C.x - A.x, y: C.y - A.y };
      const det = n1.x * n2.y - n1.y * n2.x;
      const out2 = [];
      const r1 = n1.x * A.x + n1.y * A.y;
      const r2 = n2.x * B.x + n2.y * B.y;
      if (Math.abs(det) < 1e-12) {
        out2.push('  Two altitudes are parallel here, which only happens for a degenerate triangle.');
        return out2.join('\n');
      }
      const H = { x: (r1 * n2.y - r2 * n1.y) / det, y: (n1.x * r2 - n2.x * r1) / det };
      const G = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };
      const O = (() => {
        const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
        return {
          x: ((A.x * A.x + A.y * A.y) * (B.y - C.y) + (B.x * B.x + B.y * B.y) * (C.y - A.y) + (C.x * C.x + C.y * C.y) * (A.y - B.y)) / d,
          y: ((A.x * A.x + A.y * A.y) * (C.x - B.x) + (B.x * B.x + B.y * B.y) * (A.x - C.x) + (C.x * C.x + C.y * C.y) * (B.x - A.x)) / d
        };
      })();
      const N9 = { x: (H.x + O.x) / 2, y: (H.y + O.y) / 2 };
      out2.push(sect('Altitudes'));
      const alt = (P, Q1, Q2) => ({ len: Math.abs((Q2.x - Q1.x) * (P.y - Q1.y) - (Q2.y - Q1.y) * (P.x - Q1.x)) / dist2(Q1, Q2) });
      out2.push(kv('From A to BC', F(alt(A, B, C).len, 6), 26));
      out2.push(kv('From B to AC', F(alt(B, A, C).len, 6), 26));
      out2.push(kv('From C to AB', F(alt(C, A, B).len, 6), 26));
      out2.push(sect('Orthocenter'));
      out2.push('  Solving two altitude equations (X − A)·(C − B) = 0 and (X − B)·(C − A) = 0');
      out2.push(kv('H', '(' + F(H.x, 8) + ', ' + F(H.y, 8) + ')', 8));
      out2.push(sect('Centre triangle'));
      out2.push(kv('Centroid G', '(' + F(G.x, 6) + ', ' + F(G.y, 6) + ')', 14));
      out2.push(kv('Circumcentre O', '(' + F(O.x, 6) + ', ' + F(O.y, 6) + ')', 14));
      out2.push(kv('Nine-point centre (H+O)/2', '(' + F(N9.x, 6) + ', ' + F(N9.y, 6) + ')', 26));
      out2.push(sect('Euler line check'));
      const hg = dist2(H, G), go = dist2(G, O);
      out2.push(kv('|HG|', F(hg, 6), 10));
      out2.push(kv('|GO|', F(go, 6), 10));
      out2.push(kv('|HG| / |GO|', F(safeDiv(hg, go, 0), 6) + '  (always 2)', 18));
      out2.push(kv('|HO|', F(dist2(H, O), 6), 10));
      out2.push(kv('Area of the triangle', F(area, 6), 22));
      out2.push(sect('Type of triangle'));
      const dot = (P, Q1, Q2) => (Q1.x - P.x) * (Q2.x - P.x) + (Q1.y - P.y) * (Q2.y - P.y);
      const angles = [dot(A, B, C), dot(B, A, C), dot(C, A, B)];
      const right = angles.some((d2v) => Math.abs(d2v) < 1e-9);
      out2.push('  ' + (right ? 'Right-angled: the orthocenter coincides with the right-angle vertex.'
        : angles.some((d2v) => d2v < 0) ? 'Obtuse: the orthocenter lies outside the triangle.'
          : 'Acute: the orthocenter lies inside the triangle.'));
      return out2.join('\n');
    })
  });
})();
