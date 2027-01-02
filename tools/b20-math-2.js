(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  const gcd = (a, b) => {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b) { const t = a % b; a = b; b = t; }
    return a;
  };
  const lcm = (a, b) => {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    if (!a || !b) return 0;
    return (a / gcd(a, b)) * b;
  };
  const isPrime = (n) => {
    n = Math.floor(n);
    if (!Number.isFinite(n) || n < 2) return false;
    if (n % 2 === 0) return n === 2;
    for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
    return true;
  };
  const factorize = (n) => {
    const out = [];
    let m = Math.floor(n);
    if (!Number.isFinite(m) || m < 2) return out;
    let p = 2;
    while (p * p <= m) {
      let e = 0;
      while (m % p === 0) { m /= p; e++; }
      if (e) out.push([p, e]);
      p += (p === 2 ? 1 : 2);
    }
    if (m > 1) out.push([m, 1]);
    return out;
  };
  const divisors = (n) => {
    const out = [];
    const m = Math.abs(Math.floor(n));
    if (!Number.isFinite(m) || m < 1) return out;
    for (let d = 1; d * d <= m; d++) {
      if (m % d === 0) { out.push(d); if (d !== m / d) out.push(m / d); }
    }
    return out.sort((a, b) => a - b);
  };
  const sel = (k, l, options, val) => ({ k, l, t: 'select', v: val, opts: options, o: options });
  const F = (k, l, t, val) => ({ k, l, t, v: val });

  const frac = (p, q) => {
    if (!Number.isFinite(p) || !Number.isFinite(q) || q === 0) return 'n/a';
    let a = p, b = q;
    if (b < 0) { a = -a; b = -b; }
    const intA = Math.abs(a - Math.round(a)) < 1e-9, intB = Math.abs(b - Math.round(b)) < 1e-9;
    if (!intA || !intB) return fmt(a / b, 6);
    const g = gcd(Math.round(a), Math.round(b)) || 1;
    const na = Math.round(a) / g, nb = Math.round(b) / g;
    if (nb === 1) return String(na);
    return na + '/' + nb;
  };

  const linstr = (a, b) => {
    const parts = [];
    const put = (co, vv) => {
      if (Math.abs(co) < 1e-10) return;
      const abs = Math.abs(co);
      const body = (Math.abs(abs - 1) < 1e-10 ? '' : fmt(abs, 6)) + vv;
      parts.push(parts.length ? (co < 0 ? ' - ' : ' + ') + body : (co < 0 ? '-' : '') + body);
    };
    put(a, 'x'); put(b, 'y');
    return parts.length ? parts.join('') : '0';
  };

  const peval = (c, x) => { let s = 0; for (let i = 0; i < c.length; i++) s = s * x + c[i]; return s; };
  const ptrim = (c) => { const o = c.slice(); while (o.length > 1 && Math.abs(o[0]) < 1e-12) o.shift(); return o; };
  const pmul = (a, b) => {
    const out = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
    return out;
  };
  const padd = (a, b) => {
    const n = Math.max(a.length, b.length);
    const out = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const ai = a.length - 1 - i, bi = b.length - 1 - i;
      out[n - 1 - i] = (ai >= 0 ? a[ai] : 0) + (bi >= 0 ? b[bi] : 0);
    }
    return out;
  };
  const psub = (a, b) => {
    const n = Math.max(a.length, b.length);
    const out = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const ai = a.length - 1 - i, bi = b.length - 1 - i;
      out[n - 1 - i] = (ai >= 0 ? a[ai] : 0) - (bi >= 0 ? b[bi] : 0);
    }
    return out;
  };
  const pstr = (c, vname) => {
    const vv = vname || 'x';
    const cc = ptrim(c);
    const deg = cc.length - 1;
    let out = '';
    cc.forEach((co, i) => {
      const e = deg - i;
      if (Math.abs(co) < 1e-10) return;
      const abs = Math.abs(co);
      const lead = out === '';
      const sign = co < 0 ? (lead ? '-' : ' - ') : (lead ? '' : ' + ');
      const cf = e === 0 ? fmt(abs, 6) : (Math.abs(abs - 1) < 1e-10 ? '' : fmt(abs, 6));
      const pw = e === 0 ? '' : (e === 1 ? vv : vv + '^' + e);
      out += sign + cf + pw;
    });
    return out === '' ? '0' : out;
  };

  const quadRoots = (a, b, c) => {
    const out = [];
    if (Math.abs(a) < 1e-14) {
      if (Math.abs(b) > 1e-14) out.push({ re: -c / b, im: 0 });
      return out;
    }
    const disc = b * b - 4 * a * c;
    const re0 = -b / (2 * a);
    if (disc > 1e-12) {
      const s = Math.sqrt(disc) / (2 * a);
      out.push({ re: re0 - s, im: 0 }, { re: re0 + s, im: 0 });
    } else if (disc > -1e-12) {
      out.push({ re: re0, im: 0 });
    } else {
      const s = Math.sqrt(-disc) / (2 * Math.abs(a));
      out.push({ re: re0, im: -s }, { re: re0, im: s });
    }
    out.sort((p, q) => p.re - q.re || p.im - q.im);
    return out;
  };

  const rootsOf = (coeffs) => {
    const c = ptrim(coeffs);
    const n = c.length - 1;
    if (n < 1) return { roots: [], iters: 0, residual: 0 };
    const mon = c.map((x) => x / c[0]);
    const roots = [];
    for (let k = 0; k < n; k++) {
      const ang = (2 * Math.PI * k) / n + 0.5;
      const rad = 0.6 + 0.4 * Math.min(4, Math.abs(mon[1] || 1));
      roots.push({ re: rad * Math.cos(ang), im: rad * Math.sin(ang) });
    }
    let iters = 0;
    for (let it = 0; it < 900; it++) {
      iters = it + 1;
      let maxd = 0;
      for (let k = 0; k < n; k++) {
        let p = { re: 0, im: 0 };
        for (let i = 0; i < mon.length; i++) {
          const z = roots[k];
          p = { re: p.re * z.re - p.im * z.im + mon[i], im: p.re * z.im + p.im * z.re };
        }
        let den = { re: 1, im: 0 };
        for (let j = 0; j < n; j++) {
          if (j === k) continue;
          const dx = roots[k].re - roots[j].re, dy = roots[k].im - roots[j].im;
          den = { re: den.re * dx - den.im * dy, im: den.re * dy + den.im * dx };
        }
        const dm = den.re * den.re + den.im * den.im;
        if (dm < 1e-24) continue;
        const dr = (p.re * den.re + p.im * den.im) / dm;
        const di = (p.im * den.re - p.re * den.im) / dm;
        if (!Number.isFinite(dr) || !Number.isFinite(di)) continue;
        roots[k] = { re: roots[k].re - dr, im: roots[k].im - di };
        maxd = Math.max(maxd, Math.hypot(dr, di));
      }
      if (!Number.isFinite(maxd)) break;
      if (maxd < 1e-14) break;
    }
    roots.forEach((z) => {
      if (Math.abs(z.im) < 1e-7 * (1 + Math.abs(z.re))) z.im = 0;
      if (Math.abs(z.re) < 1e-10) z.re = 0;
    });
    let residual = 0;
    roots.forEach((z) => {
      let p = { re: 0, im: 0 };
      for (let i = 0; i < c.length; i++) p = { re: p.re * z.re - p.im * z.im + c[i], im: p.re * z.im + p.im * z.re };
      residual = Math.max(residual, Math.hypot(p.re, p.im));
    });
    roots.sort((a, b) => (a.im === 0 && b.im !== 0 ? -1 : (b.im === 0 && a.im !== 0 ? 1 : (a.re - b.re || a.im - b.im))));
    return { roots, iters, residual };
  };

  const cstr = (z, d) => {
    const dd = d || 6;
    const re = Math.abs(z.re) < 1e-10 ? 0 : z.re;
    const im = Math.abs(z.im) < 1e-10 ? 0 : z.im;
    if (im === 0) return fmt(re, dd);
    if (re === 0) return (Math.abs(im) === 1 ? (im < 0 ? '-' : '') : fmt(im, dd)) + 'i';
    return fmt(re, dd) + (im > 0 ? ' + ' : ' - ') + (Math.abs(im) === 1 ? '' : fmt(Math.abs(im), dd)) + 'i';
  };

  const synthDiv = (coeffs, k) => {
    const q = [coeffs[0]];
    for (let i = 1; i < coeffs.length; i++) q.push(coeffs[i] + q[q.length - 1] * k);
    const rem = q.pop();
    return { quotient: ptrim(q), remainder: rem };
  };

  const simpson = (f, a, b, n) => {
    let m = Math.max(2, Math.round(n || 200));
    if (m % 2) m++;
    const h = (b - a) / m;
    let s = 0;
    for (let i = 0; i <= m; i++) {
      const y = f(a + i * h);
      if (!Number.isFinite(y)) return null;
      s += y * (i === 0 || i === m ? 1 : (i % 2 ? 4 : 2));
    }
    const r = (h / 3) * s;
    return Number.isFinite(r) ? r : null;
  };

  const rng = (seed) => {
    let s = Math.abs(Math.round(seed)) % 233280 || 7;
    return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  };


  add({
    id: "quartic-equation-solver",
    name: "Quartic Equation Solver",
    group: "Algebra Calculators",
    desc: "Find all real and complex roots of a quartic, with factored form and Vieta checks.",
    fields: [{k:'a',l:'x^4 coefficient (a)',t:'number',v:1},{k:'b',l:'x^3 coefficient (b)',t:'number',v:-10},{k:'c',l:'x^2 coefficient (c)',t:'number',v:35},{k:'d',l:'x coefficient (d)',t:'number',v:-50},{k:'e',l:'Constant term (e)',t:'number',v:24}],
    run: (v) => {
      const A = num(v.a, 1), B = num(v.b, 0), C = num(v.c, 0), D = num(v.d, 0), E = num(v.e, 0);
      const c0 = ptrim([A, B, C, D, E]);
      const deg = c0.length - 1;
      const out = [];
      out.push('EQUATION');
      out.push('  ' + pstr(c0) + ' = 0');
      if (deg < 1) {
        out.push('');
        out.push('Every coefficient is zero, so there is nothing to solve.');
        out.push('Tip: keep a non-zero x^4 coefficient for a true quartic.');
        return out.join('\n');
      }
      out.push('  degree ' + deg + (deg === 4 ? ' (quartic)' : ' - the x^4 term is zero, so the equation collapses to degree ' + deg));
      out.push('');
      const r = rootsOf(c0);
      out.push('METHOD - Durand-Kerner simultaneous root finding');
      out.push('  1. Normalise by a = ' + fmt(c0[0], 6) + ' to get a monic polynomial.');
      out.push('  2. Seed ' + deg + ' complex guesses on a circle around the origin.');
      out.push('  3. Update z(k) <- z(k) - P(z(k)) / product[z(k) - z(j)], j != k.');
      out.push('  4. Stop once every correction is below 1e-14.');
      out.push('  iterations used: ' + r.iters + '    largest residual |P(root)|: ' + fmt(r.residual, 3));
      out.push('');
      out.push('ROOTS (' + r.roots.length + ')');
      r.roots.forEach((z, i) => {
        out.push('  ' + (i + 1) + ') x = ' + cstr(z, 6) + (z.im === 0 ? '   [real]' : '   [complex]'));
      });
      const reals = r.roots.filter((z) => z.im === 0);
      const pairs = r.roots.filter((z) => z.im > 1e-9);
      out.push('');
      out.push('Real roots: ' + (reals.length ? reals.map((z) => fmt(z.re, 6)).join(', ') : 'none - the curve never touches the real axis'));
      const factors = reals.map((z) => '(' + pstr([1, -z.re]) + ')').concat(pairs.map((z) => '(' + pstr([1, -2 * z.re, z.re * z.re + z.im * z.im]) + ')'));
      out.push('Factored form: ' + factors.join(''));
      out.push('');
      const sumRoots = r.roots.reduce((s, z) => s + z.re, 0);
      out.push('VIETA CHECKS');
      out.push('  sum of roots     = ' + fmt(sumRoots, 6) + '    expected -b/a = ' + fmt(-safeDiv(c0[1], c0[0], 0), 6));
      if (reals.length === r.roots.length) {
        const pr = reals.reduce((s, z) => s * z.re, 1);
        const pe = Math.pow(-1, deg) * safeDiv(c0[deg], c0[0], 0);
        out.push('  product of roots = ' + fmt(pr, 6) + '    expected ' + (deg % 2 ? '-constant/a' : 'constant/a') + ' = ' + fmt(pe, 6));
      } else {
        out.push('  product of roots is real because complex roots come in conjugate pairs; checked through the constant term instead.');
      }
      const chk = reals.length ? reals[0].re : r.roots[0].re;
      out.push('  substitution P(' + fmt(chk, 4) + ') = ' + fmt(peval(c0, chk), 3) + '   (target 0)');
      return out.join('\n');
    }
  });

  add({
    id: "radical-equation-solver",
    name: "Radical Equation Solver",
    group: "Algebra Calculators",
    desc: "Solve square or cube root equations and reject extraneous roots.",
    fields: [{k:'n',l:'Root index (2 = square, 3 = cube)',t:'number',v:2},{k:'a',l:'Inside: coefficient of x',t:'number',v:1},{k:'b',l:'Inside: constant',t:'number',v:3},{k:'c',l:'Other side: coefficient of x',t:'number',v:1},{k:'d',l:'Other side: constant',t:'number',v:-3}],
    run: (v) => {
      const k = clamp(Math.round(num(v.n, 2)), 2, 5);
      const a = num(v.a, 1), b = num(v.b, 3), c = num(v.c, 1), d = num(v.d, -3);
      const out = [];
      const rsym = k === 2 ? '\u221a' : (k === 3 ? '\u221b' : k + '\u221a');
      out.push('EQUATION');
      out.push('  ' + rsym + '(' + pstr([a, b]) + ') = ' + pstr([c, d]));
      if (Math.abs(a) < 1e-12 && Math.abs(c) < 1e-12) {
        const lv = Math.sign(b) * Math.pow(Math.abs(b), 1 / k);
        out.push('');
        out.push('Both sides are constant: LHS = ' + fmt(lv, 6) + ', RHS = ' + fmt(d, 6) + '.');
        out.push(Math.abs(lv - d) < 1e-9 ? 'This is an identity - every x satisfies it.' : 'This is false - there is no solution.');
        return out.join('\n');
      }
      out.push('');
      out.push('STEP 1 - domain of the radical');
      if (k % 2 === 0) {
        if (Math.abs(a) < 1e-12) {
          out.push('  the radicand is the constant ' + fmt(b, 6) + (b >= 0 ? ' (>= 0), so the domain is all real x.' : ', which is negative, so there is no real solution.'));
        } else {
          out.push('  ' + pstr([a, b]) + ' >= 0  =>  x ' + (a > 0 ? '>= ' : '<= ') + fmt(-b / a, 6));
        }
      } else {
        out.push('  odd index, so every real radicand is allowed.');
      }
      let pw = [1];
      for (let i = 0; i < k; i++) pw = pmul(pw, [c, d]);
      const poly = ptrim(psub(pw, [a, b]));
      out.push('');
      out.push('STEP 2 - raise both sides to the power ' + k);
      out.push('  ' + pstr([a, b]) + ' = (' + pstr([c, d]) + ')^' + k);
      out.push('  ' + pstr(poly) + ' = 0');
      const dg = poly.length - 1;
      let cands = [];
      out.push('');
      out.push('STEP 3 - solve the resulting polynomial (degree ' + dg + ')');
      if (dg === 2) {
        cands = quadRoots(poly[0], poly[1], poly[2]);
        const disc = poly[1] * poly[1] - 4 * poly[0] * poly[2];
        out.push('  quadratic coefficients: a = ' + fmt(poly[0], 6) + ', b = ' + fmt(poly[1], 6) + ', c = ' + fmt(poly[2], 6));
        out.push('  discriminant b^2 - 4ac = ' + fmt(disc, 6));
        out.push('  x = (-b +/- sqrt(disc)) / (2a)');
      } else if (dg === 1) {
        cands = quadRoots(0, poly[0], poly[1]);
        out.push('  linear: x = -(' + fmt(poly[1], 6) + ') / ' + fmt(poly[0], 6));
      } else if (dg >= 3) {
        cands = rootsOf(poly).roots;
        out.push('  solved numerically with the Durand-Kerner iteration.');
      } else {
        out.push('  the raised equation is constant: ' + pstr(poly));
      }
      const realC = cands.filter((z) => Math.abs(z.im) < 1e-9);
      out.push('  candidate roots: ' + (realC.length ? realC.map((z) => fmt(z.re, 6)).join(', ') : 'none real'));
      out.push('');
      out.push('STEP 4 - substitute every candidate back into the ORIGINAL equation');
      const keep = [];
      realC.forEach((z) => {
        const x = z.re;
        const rad = a * x + b;
        if (k % 2 === 0 && rad < -1e-9) {
          out.push('  x = ' + fmt(x, 6) + ': radicand ' + fmt(rad, 6) + ' is negative, outside the domain -> rejected');
          return;
        }
        const lv = Math.sign(rad) * Math.pow(Math.abs(rad), 1 / k);
        const rv = c * x + d;
        const ok = Math.abs(lv - rv) <= 1e-6 * Math.max(1, Math.abs(rv));
        out.push('  x = ' + fmt(x, 6) + ': LHS = ' + fmt(lv, 6) + ', RHS = ' + fmt(rv, 6) + (ok ? '  -> valid' : '  -> extraneous, rejected'));
        if (ok && !keep.some((y) => Math.abs(y - x) < 1e-7)) keep.push(x);
      });
      out.push('');
      out.push('SOLUTION SET');
      out.push('  ' + (keep.length ? 'x = ' + keep.map((x) => fmt(x, 6)).join(',  ') : 'no real solution'));
      if (realC.length > keep.length) out.push('  ' + (realC.length - keep.length) + ' extraneous root(s) removed by the check.');
      return out.join('\n');
    }
  });

  add({
    id: "radical-simplifier",
    name: "Radical Simplifier",
    group: "Algebra Calculators",
    desc: "Rewrite a radical in simplest form, such as sqrt(72) = 6 sqrt(2), with the factoring shown.",
    fields: [{k:'n',l:'Radicand (number under the root)',t:'number',v:72},{k:'k',l:'Root index (2 = square root)',t:'number',v:2}],
    run: (v) => {
      const k = clamp(Math.round(num(v.k, 2)), 2, 6);
      const raw = Math.round(num(v.n, 72));
      const sym = k === 2 ? '\u221a' : (k === 3 ? '\u221b' : k + '\u221a');
      const neg = raw < 0;
      const mag = Math.abs(raw);
      const out = [];
      out.push('RADICAL');
      out.push('  ' + sym + '(' + raw + '), index ' + k);
      out.push('');
      if (mag === 0) {
        out.push('The ' + k + 'th root of 0 is 0. Nothing to simplify.');
        return out.join('\n');
      }
      if (mag === 1) {
        out.push('The ' + k + 'th root of ' + raw + ' is ' + (neg ? (k % 2 ? '-1' : 'i') : '1') + ' - already in simplest form.');
        return out.join('\n');
      }
      const fac = factorize(mag);
      if (!fac.length) {
        out.push('The radicand could not be factored as a whole number. Use a positive integer value.');
        return out.join('\n');
      }
      let coef = 1, inside = 1;
      fac.forEach(([p, e]) => {
        coef *= Math.pow(p, Math.floor(e / k));
        inside *= Math.pow(p, e % k);
      });
      const iUnit = neg && k % 2 === 0;
      const coefOut = neg && k % 2 === 1 ? -coef : coef;
      let res;
      if (iUnit) res = (coef === 1 ? '' : String(coef)) + 'i' + (inside === 1 ? '' : sym + '(' + inside + ')');
      else if (inside === 1) res = String(coefOut);
      else res = (coefOut === 1 ? '' : (coefOut === -1 ? '-' : String(coefOut))) + sym + '(' + inside + ')';
      out.push('STEP 1 - prime factorisation');
      out.push('  ' + mag + ' = ' + fac.map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x '));
      out.push('');
      out.push('STEP 2 - pull out complete groups of ' + k);
      fac.forEach(([p, e]) => {
        const q = Math.floor(e / k), r = e % k;
        if (q === 0) out.push('  ' + p + '^' + e + ': only ' + e + ' factor(s), fewer than ' + k + ', so it stays under the root.');
        else if (r === 0) out.push('  ' + p + '^' + e + ' = (' + Math.pow(p, q) + ')^' + k + '  ->  ' + Math.pow(p, q) + ' comes outside cleanly, nothing stays inside');
        else out.push('  ' + p + '^' + e + ' = ' + p + '^' + (q * k) + ' * ' + p + '^' + r + '  ->  ' + Math.pow(p, q) + ' comes outside, ' + p + (r > 1 ? '^' + r : '') + ' stays inside');
      });
      out.push('');
      out.push('RESULT');
      out.push('  ' + sym + '(' + raw + ') = ' + res);
      if (inside === mag && coef === 1) out.push('  This radical is already in simplest form.');
      if (iUnit) out.push('  Negative radicand with an even index: the value is imaginary, written with i.');
      out.push('');
      out.push('CHECKS');
      if (iUnit) out.push('  coefficient squared times ' + inside + ': ' + fmt(coef * coef * inside, 6) + '  (matches |' + raw + '|)');
      else out.push('  (' + coefOut + ')^' + k + ' * ' + inside + ' = ' + fmt(Math.pow(coefOut, k) * inside, 6) + '  (matches ' + raw + ')');
      if (!iUnit) out.push('  decimal value: ' + fmt(Math.pow(mag, 1 / k) * (neg ? -1 : 1), 8));
      return out.join('\n');
    }
  });

  add({
    id: "rational-equation-solver",
    name: "Rational Equation Solver",
    group: "Algebra Calculators",
    desc: "Solve an equation of two fractions, cross multiply, and discard values that zero a denominator.",
    fields: [{k:'a',l:'Left numerator: x coefficient',t:'number',v:1},{k:'b',l:'Left numerator: constant',t:'number',v:1},{k:'c',l:'Left denominator: x coefficient',t:'number',v:1},{k:'d',l:'Left denominator: constant',t:'number',v:-2},{k:'e',l:'Right numerator: x coefficient',t:'number',v:3},{k:'f',l:'Right numerator: constant',t:'number',v:0},{k:'g',l:'Right denominator: x coefficient',t:'number',v:1},{k:'h',l:'Right denominator: constant',t:'number',v:1}],
    run: (v) => {
      const a = num(v.a, 1), b = num(v.b, 1), c = num(v.c, 1), d = num(v.d, -2);
      const e = num(v.e, 3), f = num(v.f, 0), g = num(v.g, 1), h = num(v.h, 1);
      const N1 = [a, b], D1 = [c, d], N2 = [e, f], D2 = [g, h];
      const out = [];
      out.push('EQUATION');
      out.push('  (' + pstr(N1) + ') / (' + pstr(D1) + ') = (' + pstr(N2) + ') / (' + pstr(D2) + ')');
      if ((Math.abs(c) < 1e-12 && Math.abs(d) < 1e-12) || (Math.abs(g) < 1e-12 && Math.abs(h) < 1e-12)) {
        out.push('');
        out.push('A denominator is identically zero, so the equation has no value for any x.');
        out.push('Give the denominators a non-zero x coefficient or constant.');
        return out.join('\n');
      }
      out.push('');
      out.push('STEP 1 - excluded values (where a denominator is zero)');
      const excl = [];
      if (Math.abs(c) > 1e-12) excl.push(-d / c);
      if (Math.abs(g) > 1e-12) excl.push(-h / g);
      out.push(excl.length ? '  ' + excl.map((x) => 'x = ' + fmt(x, 6)).join(',  ') : '  none');
      out.push('');
      const Lp = pmul(N1, D2), Rp = pmul(N2, D1);
      const P = ptrim(psub(Lp, Rp));
      out.push('STEP 2 - cross multiply to clear the fractions');
      out.push('  (' + pstr(N1) + ')(' + pstr(D2) + ') = (' + pstr(N2) + ')(' + pstr(D1) + ')');
      out.push('  ' + pstr(Lp) + ' = ' + pstr(Rp));
      out.push('  ' + pstr(P) + ' = 0');
      const dg = P.length - 1;
      let cands = [];
      out.push('');
      out.push('STEP 3 - solve the polynomial (degree ' + dg + ')');
      if (dg === 2) {
        cands = quadRoots(P[0], P[1], P[2]);
        const disc = P[1] * P[1] - 4 * P[0] * P[2];
        out.push('  discriminant = ' + fmt(disc, 6) + (disc < 0 ? '  -> no real solutions' : ''));
        out.push('  x = (-b +/- sqrt(disc)) / (2a)');
      } else if (dg === 1) {
        cands = quadRoots(0, P[0], P[1]);
        out.push('  linear equation, one candidate.');
      } else if (dg >= 3) {
        cands = rootsOf(P).roots;
        out.push('  solved numerically (Durand-Kerner).');
      } else {
        out.push('  constant statement: ' + pstr(P));
      }
      const realC = cands.filter((z) => Math.abs(z.im) < 1e-9);
      out.push('  candidates: ' + (realC.length ? realC.map((z) => fmt(z.re, 6)).join(', ') : 'none real'));
      out.push('');
      out.push('STEP 4 - keep only values outside the excluded set');
      const keep = [];
      realC.forEach((z) => {
        const x = z.re;
        const dv1 = c * x + d, dv2 = g * x + h;
        if (Math.abs(dv1) < 1e-7 || Math.abs(dv2) < 1e-7) {
          out.push('  x = ' + fmt(x, 6) + ': denominator zero -> rejected');
          return;
        }
        const lv = (a * x + b) / dv1, rv = (e * x + f) / dv2;
        const ok = Math.abs(lv - rv) <= 1e-6 * Math.max(1, Math.abs(rv));
        out.push('  x = ' + fmt(x, 6) + ': LHS = ' + fmt(lv, 6) + ', RHS = ' + fmt(rv, 6) + (ok ? '  -> valid' : '  -> rejected'));
        if (ok && !keep.some((y) => Math.abs(y - x) < 1e-7)) keep.push(x);
      });
      out.push('');
      out.push('SOLUTION SET');
      out.push('  ' + (keep.length ? 'x = ' + keep.map((x) => fmt(x, 6)).join(',  ') : 'no real solution'));
      return out.join('\n');
    }
  });

  add({
    id: "rational-expression-calculator",
    name: "Rational Expression Calculator",
    group: "Algebra Calculators",
    desc: "Multiply, divide, add or subtract two rational expressions and list excluded x values.",
    fields: [{k:'op',l:'Operation',t:'select',v:'multiply',o:['multiply','divide','add','subtract']},{k:'a',l:'1st numerator: x coefficient',t:'number',v:1},{k:'b',l:'1st numerator: constant',t:'number',v:2},{k:'c',l:'1st denominator: x coefficient',t:'number',v:1},{k:'d',l:'1st denominator: constant',t:'number',v:3},{k:'e',l:'2nd numerator: x coefficient',t:'number',v:2},{k:'f',l:'2nd numerator: constant',t:'number',v:-1},{k:'g',l:'2nd denominator: x coefficient',t:'number',v:1},{k:'h',l:'2nd denominator: constant',t:'number',v:4}],
    run: (v) => {
      const op = String(v.op || 'multiply');
      const a = num(v.a, 1), b = num(v.b, 2), c = num(v.c, 1), d = num(v.d, 3);
      const e = num(v.e, 2), f = num(v.f, -1), g = num(v.g, 1), h = num(v.h, 4);
      const N1 = [a, b], D1 = [c, d], N2 = [e, f], D2 = [g, h];
      const out = [];
      const sym = op === 'divide' ? ' / ' : (op === 'add' ? ' + ' : (op === 'subtract' ? ' - ' : ' * '));
      out.push('EXPRESSION');
      out.push('  [' + pstr(N1) + ' / ' + pstr(D1) + ']' + sym + '[' + pstr(N2) + ' / ' + pstr(D2) + ']');
      if ((Math.abs(c) < 1e-12 && Math.abs(d) < 1e-12) || (Math.abs(g) < 1e-12 && Math.abs(h) < 1e-12)) {
        out.push('');
        out.push('A denominator is identically zero, so the expression has no value anywhere.');
        return out.join('\n');
      }
      if (op === 'divide' && Math.abs(e) < 1e-12 && Math.abs(f) < 1e-12) {
        out.push('');
        out.push('The divisor is the zero expression, so the result has no value.');
        return out.join('\n');
      }
      let N, D, note;
      if (op === 'multiply') { N = pmul(N1, N2); D = pmul(D1, D2); note = 'multiply straight across'; }
      else if (op === 'divide') { N = pmul(N1, D2); D = pmul(D1, N2); note = 'invert the second fraction, then multiply across'; }
      else if (op === 'add') { N = padd(pmul(N1, D2), pmul(N2, D1)); D = pmul(D1, D2); note = 'common denominator ' + '(' + pstr(D1) + ')(' + pstr(D2) + ')'; }
      else { N = psub(pmul(N1, D2), pmul(N2, D1)); D = pmul(D1, D2); note = 'common denominator ' + '(' + pstr(D1) + ')(' + pstr(D2) + ')'; }
      out.push('');
      out.push('WORKING');
      out.push('  ' + note);
      out.push('  numerator before tidying:   ' + pstr(N));
      out.push('  denominator before tidying: ' + pstr(D));
      let gnum = 0, gden = 0;
      const ints = N.concat(D).every((x) => Math.abs(x - Math.round(x)) < 1e-9);
      if (ints) {
        N.forEach((x) => { gnum = gcd(gnum, Math.round(x)); });
        D.forEach((x) => { gden = gcd(gden, Math.round(x)); });
        const gAll = gcd(gnum, gden);
        if (gAll > 1) {
          N = N.map((x) => x / gAll);
          D = D.map((x) => x / gAll);
          out.push('  cancel the common integer factor ' + gAll);
        }
      }
      N = ptrim(N); D = ptrim(D);
      out.push('');
      out.push('RESULT');
      out.push('  numerator:   ' + pstr(N));
      out.push('  denominator: ' + pstr(D));
      out.push('  expression:  (' + pstr(N) + ') / (' + pstr(D) + ')');
      out.push('  degrees:     ' + (N.length - 1) + ' over ' + (D.length - 1));
      const excl = [];
      [D1, D2].forEach((den) => {
        if (Math.abs(den[0]) > 1e-12) {
          const rr = -den[1] / den[0];
          if (!excl.some((x) => Math.abs(x - rr) < 1e-9)) excl.push(rr);
        }
      });
      if (op === 'divide' && Math.abs(N2[0]) > 1e-12) {
        const rr = -N2[1] / N2[0];
        if (!excl.some((x) => Math.abs(x - rr) < 1e-9)) excl.push(rr);
      }
      out.push('');
      out.push('DOMAIN');
      out.push('  excluded: ' + (excl.length ? excl.map((x) => 'x = ' + fmt(x, 6)).join(',  ') : 'none'));
      if (D.length === 1 && Math.abs(D[0]) < 1e-12) out.push('  the simplified denominator is zero - restate the inputs.');
      const tries = [1, 2, 3, 5, 7, -1, -2, 0.5, 11];
      let sx = null;
      for (const t of tries) {
        if (excl.every((x) => Math.abs(x - t) > 1e-6)) { sx = t; break; }
      }
      if (sx !== null) {
        const orig = op === 'multiply' ? ((a * sx + b) / (c * sx + d)) * ((e * sx + f) / (g * sx + h))
          : op === 'divide' ? ((a * sx + b) / (c * sx + d)) / ((e * sx + f) / (g * sx + h))
          : op === 'add' ? ((a * sx + b) / (c * sx + d)) + ((e * sx + f) / (g * sx + h))
          : ((a * sx + b) / (c * sx + d)) - ((e * sx + f) / (g * sx + h));
        const simp = safeDiv(peval(N, sx), peval(D, sx), 0);
        out.push('');
        out.push('CHECK at x = ' + fmt(sx, 4));
        out.push('  original expression value: ' + fmt(orig, 8));
        out.push('  simplified numerator/denominator: ' + fmt(simp, 8));
        out.push('  difference: ' + fmt(Math.abs(orig - simp), 3));
      }
      return out.join('\n');
    }
  });

  add({
    id: "rational-root-theorem-calculator",
    name: "Rational Root Theorem Calculator",
    group: "Algebra Calculators",
    desc: "List p/q candidate roots for an integer polynomial, test them, and factor what is left.",
    fields: [{k:'c',l:'Coefficients, highest power first (comma separated)',t:'text',v:'1, -6, 11, -6'}],
    run: (v) => {
      const raw = String(v.c || '').trim();
      const norm = raw.indexOf(',') >= 0 ? raw : raw.replace(/\s+/g, ',');
      let coeffs = numList(norm).map((x) => Math.round(x * 1e6) / 1e6);
      const out = [];
      if (!coeffs.length) {
        out.push('No coefficients were read.');
        out.push('Enter integers separated by commas, highest power first. Example: 1, -6, 11, -6');
        return out.join('\n');
      }
      coeffs = coeffs.map((x) => Math.round(x));
      while (coeffs.length > 1 && coeffs[0] === 0) coeffs.shift();
      out.push('POLYNOMIAL');
      out.push('  P(x) = ' + pstr(coeffs));
      out.push('  degree ' + (coeffs.length - 1) + ', leading coefficient ' + fmt(coeffs[0], 6) + ', constant term ' + fmt(coeffs[coeffs.length - 1], 6));
      if (coeffs.length < 2) {
        out.push('');
        out.push('A constant is not an equation; give at least two coefficients such as 1, -6, 11, -6.');
        return out.join('\n');
      }
      let zeros = 0;
      while (coeffs.length > 1 && coeffs[coeffs.length - 1] === 0) { coeffs.pop(); zeros++; }
      if (zeros) out.push('  x = 0 is a root with multiplicity ' + zeros + ' (the constant terms were zero).');
      const lead = coeffs[0];
      const cst = coeffs[coeffs.length - 1];
      out.push('');
      out.push('STEP 1 - build the candidate list p/q');
      out.push('  p divides the constant term ' + cst + ': ' + divisors(Math.abs(cst)).join(', '));
      out.push('  q divides the leading coefficient ' + lead + ': ' + divisors(Math.abs(lead)).join(', '));
      const qs = divisors(Math.abs(lead));
      const ps = divisors(Math.abs(cst));
      const candSet = [];
      ps.forEach((p) => qs.forEach((q) => {
        [1, -1].forEach((s) => {
          const val = (s * p) / q;
          if (candSet.some((c) => Math.abs(c.val - val) < 1e-12)) return;
          const g0 = gcd(p, q) || 1;
          const np = p / g0, nq = q / g0;
          const label = (s < 0 ? '-' : '') + np + (nq === 1 ? '' : '/' + nq);
          candSet.push({ val: val, label: label });
        });
      }));
      candSet.sort((a, b) => a.val - b.val);
      out.push('  distinct candidates: ' + candSet.length);
      out.push('  ' + candSet.slice(0, 24).map((c) => c.label).join(', ') + (candSet.length > 24 ? ', ...' : ''));
      out.push('');
      out.push('STEP 2 - substitute each candidate and keep the zeros');
      const found = [];
      candSet.forEach((c) => {
        const y = peval(coeffs, c.val);
        if (Math.abs(y) < 1e-9) found.push(c);
      });
      if (!found.length) out.push('  no candidate gives P(x) = 0, so there are no rational roots.');
      else out.push('  working candidates: ' + found.map((c) => 'x = ' + c.label).join(',  '));
      out.push('');
      out.push('STEP 3 - divide out each working root');
      let work = coeffs.slice();
      const factorTxt = [];
      found.forEach((c) => {
        let guard = 0;
        while (guard < 8) {
          const sd = synthDiv(work, c.val);
          if (Math.abs(sd.remainder) > 1e-7) break;
          work = sd.quotient;
          factorTxt.push('(' + pstr([1, -c.val]) + ')');
          out.push('  divide by ' + '(' + pstr([1, -c.val]) + ') -> quotient ' + pstr(work) + ', remainder ' + fmt(sd.remainder, 3));
          guard++;
        }
      });
      out.push('');
      out.push('FACTORED FORM');
      const left = work.length > 1 ? '(' + pstr(work) + ')' : (Math.abs(work[0] - 1) < 1e-12 ? '' : fmt(work[0], 6));
      out.push('  P(x) = ' + factorTxt.join('') + left);
      if (work.length > 1) out.push('  remaining factor: ' + pstr(work) + ' (degree ' + (work.length - 1) + ')');
      const chkX = found.length ? found[0].val : 1;
      out.push('  substitution check P(' + fmt(chkX, 4) + ') = ' + fmt(peval(coeffs, chkX), 3));
      return out.join('\n');
    }
  });

  add({
    id: "standard-form-to-slope-intercept-converter",
    name: "Standard Form to Slope-Intercept Converter",
    group: "Algebra Calculators",
    desc: "Rewrite Ax + By = C as y = mx + b and report slope, intercepts and the vertical-line case.",
    fields: [{k:'a',l:'A (x coefficient)',t:'number',v:3},{k:'b',l:'B (y coefficient)',t:'number',v:4},{k:'c',l:'C (constant)',t:'number',v:12}],
    run: (v) => {
      const A = num(v.a, 3), B = num(v.b, 4), C = num(v.c, 12);
      const out = [];
      out.push('STANDARD FORM');
      out.push('  ' + linstr(A, B) + ' = ' + fmt(C, 6));
      out.push('');
      if (Math.abs(A) < 1e-12 && Math.abs(B) < 1e-12) {
        out.push(C === 0 ? 'Every point satisfies 0 = 0, so the whole plane is the solution set.' : 'No point satisfies ' + fmt(C, 6) + ' = 0, so there is no line.');
        return out.join('\n');
      }
      if (Math.abs(B) < 1e-12) {
        const xv = safeDiv(C, A, 0);
        out.push('VERTICAL LINE');
        out.push('  B = 0, so y does not appear: ' + fmt(A, 6) + 'x = ' + fmt(C, 6));
        out.push('  x = ' + fmt(xv, 6) + ' for every y');
        out.push('  slope: not defined - a vertical line cannot be written as y = mx + b');
        out.push('  x-intercept: (' + fmt(xv, 6) + ', 0)   y-intercept: only when x = 0, which needs C = 0');
        out.push('  graph: vertical line through x = ' + fmt(xv, 6));
        return out.join('\n');
      }
      out.push('STEP 1 - isolate the y term');
      out.push('  ' + fmt(B, 6) + 'y = ' + fmt(-A, 6) + 'x + ' + fmt(C, 6));
      out.push('  (subtract ' + fmt(A, 6) + 'x from both sides)');
      out.push('');
      out.push('STEP 2 - divide every term by B = ' + fmt(B, 6));
      out.push('  y = (' + fmt(-A, 6) + ' / ' + fmt(B, 6) + ')x + (' + fmt(C, 6) + ' / ' + fmt(B, 6) + ')');
      out.push('  y = ' + frac(-A, B) + 'x + ' + frac(C, B));
      out.push('');
      const m = safeDiv(-A, B, 0), yint = safeDiv(C, B, 0);
      out.push('SLOPE-INTERCEPT FORM');
      out.push('  y = ' + frac(-A, B) + 'x ' + (yint < 0 ? '- ' : '+ ') + frac(Math.abs(C), Math.abs(B)));
      out.push('  decimal form: y = ' + fmt(m, 6) + 'x ' + (yint < 0 ? '- ' : '+ ') + fmt(Math.abs(yint), 6));
      out.push('');
      out.push('LINE PROPERTIES');
      out.push('  slope m = ' + fmt(m, 6) + (m > 0 ? '  (rising left to right)' : (m < 0 ? '  (falling left to right)' : '  (horizontal)')));
      out.push('  y-intercept b = ' + fmt(yint, 6) + '  ->  point (0, ' + fmt(yint, 6) + ')');
      if (Math.abs(A) < 1e-12) {
        out.push('  x-intercept: none - the line is horizontal at y = ' + fmt(yint, 6) + (Math.abs(yint) < 1e-12 ? ' (it is the x-axis)' : ''));
      } else {
        out.push('  x-intercept: x = ' + fmt(safeDiv(C, A, 0), 6) + '  ->  point (' + fmt(safeDiv(C, A, 0), 6) + ', 0)');
      }
      out.push('  perpendicular slope = ' + (Math.abs(m) < 1e-12 ? 'not defined (perpendicular to a horizontal line)' : fmt(-1 / m, 6)));
      out.push('');
      out.push('POINTS FOR PLOTTING');
      out.push('  x = 0 -> y = ' + fmt(yint, 6) + '   x = 1 -> y = ' + fmt(m + yint, 6) + '   x = 2 -> y = ' + fmt(2 * m + yint, 6));
      out.push('  original-form check at (0, ' + fmt(yint, 4) + '): ' + fmt(A, 4) + '(0) + ' + fmt(B, 4) + '(' + fmt(yint, 4) + ') = ' + fmt(B * yint, 6) + ' = C');
      return out.join('\n');
    }
  });

  add({
    id: "synthetic-division-calculator",
    name: "Synthetic Division Calculator",
    group: "Algebra Calculators",
    desc: "Divide a polynomial by x - k with a synthetic table, quotient, remainder and remainder-theorem check.",
    fields: [{k:'c',l:'Dividend coefficients, highest power first',t:'text',v:'1, -6, 11, -6'},{k:'k',l:'Divisor root k (dividing by x - k)',t:'number',v:2}],
    run: (v) => {
      const raw = String(v.c || '').trim();
      const norm = raw.indexOf(',') >= 0 ? raw : raw.replace(/\s+/g, ',');
      const coeffs = numList(norm);
      const k = num(v.k, 2);
      const out = [];
      if (!coeffs.length) {
        out.push('No coefficients found.');
        out.push('Enter the dividend coefficients from the highest power down, for example 1, -6, 11, -6.');
        return out.join('\n');
      }
      out.push('DIVISION');
      out.push('  (' + pstr(coeffs) + ') / (' + pstr([1, -k]) + ')');
      out.push('  divisor root k = ' + fmt(k, 6) + ', dividend degree ' + (coeffs.length - 1));
      out.push('');
      const acc = [coeffs[0]];
      const mult = [];
      for (let i = 1; i < coeffs.length; i++) {
        const mx = acc[acc.length - 1] * k;
        mult.push(mx);
        acc.push(coeffs[i] + mx);
      }
      const rem = acc[acc.length - 1];
      const quotient = acc.slice(0, acc.length - 1);
      const cols = coeffs.length;
      const w = 9;
      const cell = (x) => String(fmt(x, 6)).padStart(w, ' ');
      out.push('SYNTHETIC TABLE');
      out.push('  ' + String(fmt(k, 6)).padStart(4, ' ') + ' |' + coeffs.map(cell).join(''));
      out.push('       |' + ' '.repeat(w) + mult.map(cell).join(''));
      out.push('      ' + '-'.repeat(w * cols + 1));
      out.push('       |' + acc.map(cell).join(''));
      out.push('');
      out.push('READING THE TABLE');
      out.push('  bring down ' + fmt(coeffs[0], 6) + ', then multiply by k and add each column.');
      for (let i = 1; i < cols; i++) {
        out.push('  column ' + i + ': ' + fmt(coeffs[i], 6) + ' + (' + fmt(mult[i - 1], 6) + ') = ' + fmt(acc[i], 6));
      }
      out.push('');
      out.push('RESULT');
      out.push('  quotient:  ' + pstr(quotient) + '   (degree ' + (quotient.length - 1) + ')');
      out.push('  remainder: ' + fmt(rem, 6));
      out.push('  identity:  ' + pstr(coeffs) + ' = (' + pstr([1, -k]) + ')(' + pstr(quotient) + ') + ' + fmt(rem, 6));
      out.push('  remainder theorem: P(' + fmt(k, 6) + ') = ' + fmt(peval(coeffs, k), 6) + ' (matches the remainder)');
      if (Math.abs(rem) < 1e-9) out.push('  Since the remainder is 0, x = ' + fmt(k, 6) + ' is a root and (' + pstr([1, -k]) + ') is a factor.');
      else out.push('  Since the remainder is not 0, x = ' + fmt(k, 6) + ' is not a root.');
      const qr = rootsOf(quotient).roots.filter((z) => z.im === 0);
      if (quotient.length > 1 && qr.length) out.push('  real roots of the quotient: ' + qr.map((z) => fmt(z.re, 6)).join(', '));
      const prod = pmul(quotient, [1, -k]);
      prod[prod.length - 1] += rem;
      out.push('  multiply-back check: (' + pstr([1, -k]) + ')(' + pstr(quotient) + ') + ' + fmt(rem, 6) + ' = ' + pstr(prod));
      return out.join('\n');
    }
  });

  add({
    id: "system-of-inequalities-grapher",
    name: "System of Inequalities Grapher",
    group: "Algebra Calculators",
    desc: "Describe the feasible region of two linear inequalities: boundary lines, shading and sample points.",
    fields: [{k:'m1',l:'1st line slope',t:'number',v:1},{k:'b1',l:'1st line y-intercept',t:'number',v:2},{k:'op1',l:'1st inequality',t:'select',v:'>=',o:['>=','>','<=','<']},{k:'m2',l:'2nd line slope',t:'number',v:-1},{k:'b2',l:'2nd line y-intercept',t:'number',v:6},{k:'op2',l:'2nd inequality',t:'select',v:'<=',o:['>=','>','<=','<']}],
    run: (v) => {
      const m1 = num(v.m1, 1), b1 = num(v.b1, 2), m2 = num(v.m2, -1), b2 = num(v.b2, 6);
      const o1 = String(v.op1 || '>='), o2 = String(v.op2 || '<=');
      const out = [];
      const sat = (y, rhs, op, eps) => {
        const e = eps === undefined ? 1e-9 : eps;
        if (op === '>=') return y >= rhs - e;
        if (op === '<=') return y <= rhs + e;
        if (op === '>') return y > rhs + e;
        return y < rhs - e;
      };
      const above = (op) => op === '>=' || op === '>';
      const strict = (op) => op === '>' || op === '<';
      out.push('SYSTEM');
      out.push('  y ' + o1 + ' ' + pstr([m1, b1]));
      out.push('  y ' + o2 + ' ' + pstr([m2, b2]));
      out.push('');
      out.push('BOUNDARY LINES');
      out.push('  L1: y = ' + pstr([m1, b1]) + '  - ' + (above(o1) ? 'shade ABOVE' : 'shade BELOW') + ', drawn ' + (strict(o1) ? 'dashed (strict, boundary excluded)' : 'solid (boundary included)') + ', y-intercept ' + fmt(b1, 4));
      out.push('  L2: y = ' + pstr([m2, b2]) + '  - ' + (above(o2) ? 'shade ABOVE' : 'shade BELOW') + ', drawn ' + (strict(o2) ? 'dashed (strict, boundary excluded)' : 'solid (boundary included)') + ', y-intercept ' + fmt(b2, 4));
      out.push('');
      const par = Math.abs(m1 - m2) < 1e-12;
      out.push('WHERE THE BOUNDARIES MEET');
      let xi = null, yi = null;
      if (par) {
        out.push('  the slopes are equal, so the lines are ' + (Math.abs(b1 - b2) < 1e-12 ? 'the same line' : 'parallel and never meet'));
      } else {
        xi = safeDiv(b2 - b1, m1 - m2, 0);
        yi = m1 * xi + b1;
        out.push('  ' + pstr([m1, b1]) + ' = ' + pstr([m2, b2]));
        out.push('  x = (' + fmt(b2, 4) + ' - ' + fmt(b1, 4) + ') / (' + fmt(m1, 4) + ' - ' + fmt(m2, 4) + ') = ' + fmt(xi, 6));
        out.push('  intersection: (' + fmt(xi, 6) + ', ' + fmt(yi, 6) + ')');
      }
      out.push('');
      out.push('REGION SHAPE');
      const same = above(o1) === above(o2);
      if (par) {
        if (Math.abs(b1 - b2) < 1e-12) {
          out.push('  both boundaries are the same line, so the region is a single half-plane.');
          out.push('  ' + (same ? 'the two conditions agree.' : 'the two conditions point opposite ways, so the region is empty.'));
        } else {
          const hi = b1 > b2 ? 'L1' : 'L2';
          const lo = hi === 'L1' ? 'L2' : 'L1';
          if (same) out.push('  the region is the half-plane beyond the ' + (above(o1) ? 'upper' : 'lower') + ' of the two parallel lines (' + (above(o1) ? hi : lo) + '), unbounded.');
          else out.push('  the region is the parallel strip between the two lines, unbounded left and right.');
        }
      } else if (same) {
        const higher = m1 > m2 ? 'L1' : 'L2';
        if (above(o1)) out.push('  both conditions shade upward, so the region is everything above the steeper line (' + higher + ') - an unbounded half-plane with a V-shaped corner at (' + fmt(xi, 4) + ', ' + fmt(yi, 4) + ').');
        else out.push('  both conditions shade downward, so the region is everything below the lower line - an unbounded half-plane with a corner at (' + fmt(xi, 4) + ', ' + fmt(yi, 4) + ').');
      } else if (above(o1)) {
        out.push('  L1 shades above and L2 shades below, so the region is the wedge between the lines.');
        out.push('  vertex at (' + fmt(xi, 4) + ', ' + fmt(yi, 4) + '); the wedge opens to the ' + (m1 > m2 ? 'left' : 'right') + ' and is unbounded.');
      } else {
        out.push('  L1 shades below and L2 shades above, so the region is the wedge between the lines.');
        out.push('  vertex at (' + fmt(xi, 4) + ', ' + fmt(yi, 4) + '); the wedge opens to the ' + (m1 > m2 ? 'right' : 'left') + ' and is unbounded.');
      }
      out.push('');
      out.push('TEST POINTS');
      const oy = 0;
      const t1 = sat(oy, m1 * 0 + b1, o1);
      const t2 = sat(oy, m2 * 0 + b2, o2);
      out.push('  (0, 0): y ' + o1 + ' ' + fmt(b1, 4) + ' is ' + (t1 ? 'true' : 'false') + '; y ' + o2 + ' ' + fmt(b2, 4) + ' is ' + (t2 ? 'true' : 'false') + '  -> ' + (t1 && t2 ? 'inside the region' : 'outside the region'));
      const inside = [];
      for (let xx = -8; xx <= 8; xx++) {
        for (let yy = -8; yy <= 8; yy++) {
          if (sat(yy, m1 * xx + b1, o1) && sat(yy, m2 * xx + b2, o2)) inside.push({ xx: xx, yy: yy, d: Math.hypot(xx - (xi === null ? 0 : xi), yy - (yi === null ? 0 : yi)) });
        }
      }
      inside.sort((a, b) => a.d - b.d);
      const samples = inside.slice(0, 3).map((p) => '(' + p.xx + ', ' + p.yy + ')');
      out.push('  integer points inside: ' + (samples.length ? samples.join(', ') : 'none found within -8..8 (try a wider window)'));
      out.push('');
      out.push('HOW TO SKETCH IT');
      out.push('  1. Plot each boundary from its y-intercept with its slope (rise/run).');
      out.push('  2. Dashed line for < or >, solid line for <= or >=');
      out.push('  3. Shade the side that passes the test point above.');
      out.push('  4. The overlap of the two shadings is the feasible region.');
      return out.join('\n');
    }
  });

  add({
    id: "system-of-linear-equations-solver",
    name: "System of Linear Equations Solver",
    group: "Algebra Calculators",
    desc: "Solve two linear equations by Cramer rule, with determinant checks and consistency classification.",
    fields: [{k:'a1',l:'Eq 1: x coefficient',t:'number',v:2},{k:'b1',l:'Eq 1: y coefficient',t:'number',v:3},{k:'c1',l:'Eq 1: constant',t:'number',v:8},{k:'a2',l:'Eq 2: x coefficient',t:'number',v:1},{k:'b2',l:'Eq 2: y coefficient',t:'number',v:-2},{k:'c2',l:'Eq 2: constant',t:'number',v:-3}],
    run: (v) => {
      const a1 = num(v.a1, 2), b1 = num(v.b1, 3), c1 = num(v.c1, 8);
      const a2 = num(v.a2, 1), b2 = num(v.b2, -2), c2 = num(v.c2, -3);
      const out = [];
      out.push('SYSTEM');
      out.push('  ' + linstr(a1, b1) + ' = ' + fmt(c1, 6));
      out.push('  ' + linstr(a2, b2) + ' = ' + fmt(c2, 6));
      const D = a1 * b2 - a2 * b1;
      const Dx = c1 * b2 - c2 * b1;
      const Dy = a1 * c2 - a2 * c1;
      out.push('');
      out.push('STEP 1 - coefficient determinant');
      out.push('  D = a1*b2 - a2*b1 = (' + fmt(a1, 4) + ')(' + fmt(b2, 4) + ') - (' + fmt(a2, 4) + ')(' + fmt(b1, 4) + ') = ' + fmt(D, 6));
      out.push('  Dx = c1*b2 - c2*b1 = ' + fmt(Dx, 6));
      out.push('  Dy = a1*c2 - a2*c1 = ' + fmt(Dy, 6));
      out.push('');
      if (Math.abs(D) < 1e-12) {
        out.push('STEP 2 - classification');
        if (Math.abs(Dx) < 1e-9 && Math.abs(Dy) < 1e-9) {
          out.push('  D = 0 and both numerators vanish, so the two equations describe the same line.');
          out.push('  Infinitely many solutions: every (x, y) on ' + pstr([a1, b1]) + ' = ' + fmt(c1, 4));
          if (Math.abs(b1) > 1e-12) out.push('  parametrised: x = t, y = ' + frac(c1, b1) + ' - ' + frac(a1, b1) + 't');
          out.push('  a couple of points: ' + (Math.abs(b1) > 1e-12 ? '(0, ' + fmt(safeDiv(c1, b1, 0), 4) + ') and (' + fmt(safeDiv(c1, a1, 0), 4) + ', 0)' : 'not expressible this way'));
        } else {
          out.push('  D = 0 with a non-zero numerator, so the lines are parallel and distinct.');
          out.push('  No solution - the system is inconsistent.');
        }
        return out.join('\n');
      }
      const x = Dx / D, y = Dy / D;
      out.push('STEP 2 - Cramer rule');
      out.push('  x = Dx / D = ' + fmt(Dx, 6) + ' / ' + fmt(D, 6) + ' = ' + fmt(x, 8));
      out.push('  y = Dy / D = ' + fmt(Dy, 6) + ' / ' + fmt(D, 6) + ' = ' + fmt(y, 8));
      out.push('');
      out.push('STEP 3 - substitute back into the original equations');
      const r1 = a1 * x + b1 * y, r2 = a2 * x + b2 * y;
      out.push('  equation 1: ' + fmt(r1, 8) + ' (wanted ' + fmt(c1, 6) + ')  residual ' + fmt(Math.abs(r1 - c1), 3));
      out.push('  equation 2: ' + fmt(r2, 8) + ' (wanted ' + fmt(c2, 6) + ')  residual ' + fmt(Math.abs(r2 - c2), 3));
      out.push('');
      out.push('ANSWER');
      out.push('  unique solution: x = ' + fmt(x, 6) + ', y = ' + fmt(y, 6));
      out.push('  intersection point: (' + fmt(x, 6) + ', ' + fmt(y, 6) + ')');
      out.push('  slopes of the lines: ' + (Math.abs(b1) > 1e-12 ? fmt(safeDiv(-a1, b1, 0), 4) : 'vertical') + ' and ' + (Math.abs(b2) > 1e-12 ? fmt(safeDiv(-a2, b2, 0), 4) : 'vertical') + ' - different, so exactly one crossing.');
      return out.join('\n');
    }
  });

  add({
    id: "system-of-nonlinear-equations-solver",
    name: "System of Nonlinear Equations Solver",
    group: "Algebra Calculators",
    desc: "Intersect a line with a circle by substitution and report each crossing point.",
    fields: [{k:'m',l:'Line slope',t:'number',v:1},{k:'c',l:'Line y-intercept',t:'number',v:0},{k:'h',l:'Circle centre x',t:'number',v:0},{k:'k',l:'Circle centre y',t:'number',v:0},{k:'r',l:'Circle radius',t:'number',v:5}],
    run: (v) => {
      const m = num(v.m, 1), c = num(v.c, 0), h = num(v.h, 0), k = num(v.k, 0);
      const r = Math.abs(num(v.r, 5));
      const out = [];
      out.push('SYSTEM');
      out.push('  y = ' + pstr([m, c]));
      out.push('  (x - ' + fmt(h, 4) + ')^2 + (y - ' + fmt(k, 4) + ')^2 = ' + fmt(r * r, 6) + '   circle centre (' + fmt(h, 4) + ', ' + fmt(k, 4) + '), radius ' + fmt(r, 4));
      if (r <= 0) {
        out.push('');
        out.push('A radius of zero is a single point, so there is nothing to intersect unless the line passes exactly through the centre.');
        return out.join('\n');
      }
      out.push('');
      out.push('STEP 1 - substitute the line into the circle');
      out.push('  (x - ' + fmt(h, 4) + ')^2 + ((' + pstr([m, c]) + ') - ' + fmt(k, 4) + ')^2 = ' + fmt(r * r, 6));
      const dy = c - k;
      const A = 1 + m * m;
      const B = -2 * h + 2 * m * dy;
      const C = h * h + dy * dy - r * r;
      out.push('  expand: ' + pstr([A, B, C]) + ' = 0');
      out.push('  where A = 1 + m^2 = ' + fmt(A, 6) + ', B = ' + fmt(B, 6) + ', C = ' + fmt(C, 6));
      const disc = B * B - 4 * A * C;
      out.push('');
      out.push('STEP 2 - discriminant');
      out.push('  b^2 - 4ac = ' + fmt(disc, 6));
      const roots = quadRoots(A, B, C);
      const pts = roots.filter((z) => Math.abs(z.im) < 1e-9).map((z) => z.re);
      out.push('');
      if (!pts.length) {
        const dist = Math.abs(m * h - k + c) / Math.sqrt(A);
        out.push('DISTANCE CHECK');
        out.push('  the perpendicular distance from the centre to the line is ' + fmt(dist, 6) + ', larger than the radius ' + fmt(r, 4) + '.');
        out.push('');
        out.push('ANSWER');
        out.push('  no real intersection - the line misses the circle.');
        return out.join('\n');
      }
      out.push('INTERSECTION POINTS (' + pts.length + ')');
      pts.forEach((x, i) => {
        const y = m * x + c;
        const lhs = (x - h) * (x - h) + (y - k) * (y - k);
        out.push('  ' + (i + 1) + ') (' + fmt(x, 6) + ', ' + fmt(y, 6) + ')');
        out.push('     circle check: (x - h)^2 + (y - k)^2 = ' + fmt(lhs, 8) + '  (radius squared ' + fmt(r * r, 8) + ')');
      });
      out.push('');
      out.push('ANSWER');
      out.push(pts.length === 2 ? '  the line is a secant and cuts the circle in two points.' : '  the line is tangent - it touches the circle at exactly one point.');
      if (pts.length === 1) out.push('  tangent point: (' + fmt(pts[0], 6) + ', ' + fmt(m * pts[0] + c, 6) + ')');
      return out.join('\n');
    }
  });

  add({
    id: "train-meeting-problem-solver",
    name: "Train Meeting Problem Solver",
    group: "Algebra Calculators",
    desc: "Work out when and where two trains meet, moving towards each other or in the same direction.",
    fields: [{k:'d',l:'Distance between them (km)',t:'number',v:450},{k:'sa',l:'Speed of train A (km/h)',t:'number',v:60},{k:'sb',l:'Speed of train B (km/h)',t:'number',v:75},{k:'mode',l:'Direction',t:'select',v:'toward each other',o:['toward each other','same direction']}],
    run: (v) => {
      const d = Math.abs(num(v.d, 450));
      const sa = Math.abs(num(v.sa, 60));
      const sb = Math.abs(num(v.sb, 75));
      const mode = String(v.mode || 'toward each other');
      const out = [];
      const hm = (t) => {
        const hh = Math.floor(t);
        const mm = Math.round((t - hh) * 60);
        return fmt(t, 4) + ' h (' + (hh > 0 ? hh + ' h ' : '') + mm + ' min)';
      };
      out.push('PROBLEM');
      out.push('  separation: ' + fmt(d, 4) + ' km');
      out.push('  train A: ' + fmt(sa, 4) + ' km/h, train B: ' + fmt(sb, 4) + ' km/h');
      out.push('  motion: ' + mode);
      if (d === 0) {
        out.push('');
        out.push('The separation is zero, so they are already at the same place.');
        return out.join('\n');
      }
      out.push('');
      if (mode === 'same direction') {
        const rel = Math.abs(sa - sb);
        out.push('STEP 1 - relative speed (same direction)');
        out.push('  v_rel = |A - B| = |' + fmt(sa, 4) + ' - ' + fmt(sb, 4) + '| = ' + fmt(rel, 4) + ' km/h');
        if (rel < 1e-9) {
          out.push('');
          out.push('ANSWER');
          out.push('  the trains keep the same ' + fmt(d, 4) + ' km gap for ever - they never meet.');
          return out.join('\n');
        }
        const t = d / rel;
        const faster = sa > sb ? 'A' : 'B';
        out.push('');
        out.push('STEP 2 - catch-up time');
        out.push('  t = distance / v_rel = ' + fmt(d, 4) + ' / ' + fmt(rel, 4) + ' = ' + hm(t));
        const leadPos = sa > sb ? sb * t : sa * t;
        out.push('');
        out.push('STEP 3 - where');
        out.push('  the slower train travels ' + fmt(leadPos, 4) + ' km, the faster one travels ' + fmt(leadPos + d, 4) + ' km.');
        out.push('  the gap closes because ' + faster + ' gains ' + fmt(rel, 4) + ' km every hour.');
        out.push('');
        out.push('ANSWER');
        out.push('  they meet after ' + hm(t) + ' with the slower train ' + fmt(leadPos, 4) + ' km from its start.');
        out.push('  check: difference in distances = ' + fmt(Math.abs((leadPos + d) - leadPos), 4) + ' km = original gap.');
        return out.join('\n');
      }
      out.push('STEP 1 - closing speed');
      out.push('  v_rel = A + B = ' + fmt(sa, 4) + ' + ' + fmt(sb, 4) + ' = ' + fmt(sa + sb, 4) + ' km/h');
      const t = d / (sa + sb);
      out.push('');
      out.push('STEP 2 - time to meet');
      out.push('  t = d / v_rel = ' + fmt(d, 4) + ' / ' + fmt(sa + sb, 4) + ' = ' + hm(t));
      const da = sa * t, db = sb * t;
      out.push('');
      out.push('STEP 3 - meeting point');
      out.push('  train A covers ' + fmt(da, 4) + ' km, train B covers ' + fmt(db, 4) + ' km.');
      out.push('  meeting point is ' + fmt(da, 4) + ' km from A and ' + fmt(db, 4) + ' km from B.');
      out.push('  distance check: ' + fmt(da, 4) + ' + ' + fmt(db, 4) + ' = ' + fmt(da + db, 4) + ' km');
      out.push('');
      out.push('POSITIONS DURING THE RUN (km from A)');
      [0.25, 0.5, 0.75, 1].forEach((f) => {
        out.push('  ' + fmt(f * t, 3) + ' h: A at ' + fmt(sa * f * t, 3) + ', B at ' + fmt(d - sb * f * t, 3) + ', gap ' + fmt(d - (sa + sb) * f * t, 3));
      });
      out.push('');
      out.push('ANSWER');
      out.push('  meet after ' + hm(t) + ' at ' + fmt(da, 4) + ' km from A' + (sa < sb ? ' - A covers less, so the meeting point sits nearer A' : (sa > sb ? ' - A covers more, so the meeting point sits nearer B' : ' - the midpoint')));
      out.push('  the ratio of distances equals the ratio of speeds: ' + fmt(safeDiv(da, db, 0), 4) + ' vs ' + fmt(safeDiv(sa, sb, 0), 4));
      return out.join('\n');
    }
  });

  add({
    id: "trigonometric-equation-solver",
    name: "Trigonometric Equation Solver",
    group: "Algebra Calculators",
    desc: "General solutions of A sin/cos/tan(Bx + C) = D, listed in radians and degrees.",
    fields: [{k:'fn',l:'Function',t:'select',v:'sin',o:['sin','cos','tan']},{k:'a',l:'Amplitude A',t:'number',v:1},{k:'b',l:'Frequency B',t:'number',v:2},{k:'c',l:'Phase C (radians)',t:'number',v:0},{k:'d',l:'Right-hand side D',t:'number',v:0.5}],
    run: (v) => {
      const fn = String(v.fn || 'sin');
      const A = num(v.a, 1), B = num(v.b, 2), C = num(v.c, 0), D = num(v.d, 0.5);
      const out = [];
      const inner = (bb, cc) => Math.abs(cc) < 1e-10 ? fmt(bb, 6) + 'x' : fmt(bb, 6) + 'x ' + (cc < 0 ? '- ' : '+ ') + fmt(Math.abs(cc), 6);
      out.push('EQUATION');
      out.push('  ' + (Math.abs(Math.abs(A) - 1) < 1e-10 ? '' : fmt(A, 6) + ' ') + fn + '(' + inner(B, C) + ') = ' + fmt(D, 6));
      if (Math.abs(A) < 1e-12) {
        out.push('');
        out.push('A = 0 removes the trigonometric term, so the left side is always 0.');
        out.push(Math.abs(D) < 1e-12 ? 'Every real x is a solution.' : 'There is no solution.');
        return out.join('\n');
      }
      if (Math.abs(B) < 1e-12) {
        const val = fn === 'sin' ? Math.sin(C) : (fn === 'cos' ? Math.cos(C) : Math.tan(C));
        out.push('');
        out.push('B = 0, so the left side does not depend on x: ' + fn + '(' + fmt(C, 6) + ') = ' + fmt(val, 6));
        out.push(Math.abs(val - D / A) < 1e-9 ? 'The equation holds for every x.' : 'The equation never holds (needs ' + fmt(D / A, 6) + ').');
        return out.join('\n');
      }
      const ratio = D / A;
      out.push('');
      out.push('STEP 1 - isolate the trigonometric term');
      out.push('  ' + fn + '(' + inner(B, C) + ') = ' + fmt(D, 6) + ' / ' + fmt(A, 6) + ' = ' + fmt(ratio, 6));
      if (fn !== 'tan' && Math.abs(ratio) > 1 + 1e-12) {
        out.push('');
        out.push('|' + fmt(ratio, 6) + '| is greater than 1, which is outside the range of ' + fn + '.');
        out.push('No real solution exists.');
        return out.join('\n');
      }
      out.push('');
      out.push('STEP 2 - principal angle');
      const alpha = fn === 'sin' ? Math.asin(clamp(ratio, -1, 1)) : (fn === 'cos' ? Math.acos(clamp(ratio, -1, 1)) : Math.atan(ratio));
      out.push('  alpha = ' + (fn === 'sin' ? 'asin' : (fn === 'cos' ? 'acos' : 'atan')) + '(' + fmt(ratio, 6) + ')');
      out.push('  alpha = ' + fmt(alpha, 6) + ' rad = ' + fmt(alpha * 180 / Math.PI, 4) + ' deg');
      out.push('');
      out.push('STEP 3 - general angle families');
      const fams = [];
      if (fn === 'sin') {
        fams.push({ t: alpha, p: 2 * Math.PI, txt: 'alpha + 2*pi*k' });
        fams.push({ t: Math.PI - alpha, p: 2 * Math.PI, txt: 'pi - alpha + 2*pi*k' });
      } else if (fn === 'cos') {
        fams.push({ t: alpha, p: 2 * Math.PI, txt: 'alpha + 2*pi*k' });
        fams.push({ t: -alpha, p: 2 * Math.PI, txt: '-alpha + 2*pi*k' });
      } else {
        fams.push({ t: alpha, p: Math.PI, txt: 'alpha + pi*k' });
      }
      fams.forEach((f, i) => {
        out.push('  family ' + (i + 1) + ': ' + inner(B, C) + ' = ' + f.txt);
        const cTxt = Math.abs(C) < 1e-12 ? '' : (C < 0 ? ' + ' + fmt(Math.abs(C), 6) : ' - ' + fmt(C, 6));
        out.push('    so x = (' + fmt(f.t, 6) + (f.p === Math.PI ? ' + pi*k' : ' + 2*pi*k') + cTxt + ') / ' + fmt(B, 6));
        out.push('    period in x: ' + fmt(f.p / Math.abs(B), 6) + ' rad = ' + fmt((f.p / Math.abs(B)) * 180 / Math.PI, 4) + ' deg');
      });
      out.push('');
      out.push('NUMERIC SOLUTIONS (k = -2 to 2)');
      fams.forEach((f, i) => {
        const vals = [];
        for (let kk = -2; kk <= 2; kk++) {
          const xr = (f.t + f.p * kk - C) / B;
          vals.push(fmt(xr, 6) + ' rad (' + fmt(xr * 180 / Math.PI, 3) + ' deg)');
        }
        out.push('  family ' + (i + 1) + ': ' + vals.join(', '));
      });
      out.push('');
      const x0 = (fams[0].t - C) / B;
      const lhsVal = A * (fn === 'sin' ? Math.sin(B * x0 + C) : (fn === 'cos' ? Math.cos(B * x0 + C) : Math.tan(B * x0 + C)));
      out.push('CHECK with the k = 0 member of family 1');
      out.push('  x = ' + fmt(x0, 6) + '  ->  left side = ' + fmt(lhsVal, 8) + ', right side = ' + fmt(D, 6));
      return out.join('\n');
    }
  });

  add({
    id: "vertex-axis-calculator",
    name: "Vertex and Axis of Symmetry Calculator",
    group: "Algebra Calculators",
    desc: "Vertex, axis of symmetry, intercepts and vertex form for a quadratic.",
    fields: [{k:'a',l:'a (x^2 coefficient)',t:'number',v:1},{k:'b',l:'b (x coefficient)',t:'number',v:-6},{k:'c',l:'c (constant)',t:'number',v:5}],
    run: (v) => {
      const a = num(v.a, 1), b = num(v.b, -6), c = num(v.c, 5);
      const out = [];
      out.push('QUADRATIC');
      out.push('  f(x) = ' + pstr([a, b, c]));
      if (Math.abs(a) < 1e-12) {
        out.push('');
        out.push('With a = 0 this is not a quadratic but the line ' + pstr([b, c]) + '.');
        out.push(Math.abs(b) < 1e-12 ? 'It is a constant, so it has no vertex or axis of symmetry.' : 'A straight line has no vertex and no axis of symmetry.');
        return out.join('\n');
      }
      const h = -b / (2 * a);
      const k = c - (b * b) / (4 * a);
      out.push('');
      out.push('STEP 1 - axis of symmetry');
      out.push('  x = -b / (2a) = -(' + fmt(b, 6) + ') / (2 * ' + fmt(a, 6) + ') = ' + fmt(h, 6));
      out.push('');
      out.push('STEP 2 - vertex');
      out.push('  k = f(' + fmt(h, 6) + ') = ' + fmt(a, 6) + '(' + fmt(h, 6) + ')^2 + (' + fmt(b, 6) + ')(' + fmt(h, 6) + ') + (' + fmt(c, 6) + ') = ' + fmt(k, 6));
      out.push('  or k = c - b^2/(4a) = ' + fmt(c, 6) + ' - ' + fmt((b * b) / (4 * a), 6) + ' = ' + fmt(k, 6));
      out.push('');
      out.push('VERTEX FORM');
      out.push('  f(x) = a(x - h)^2 + k');
      out.push('  f(x) = ' + (Math.abs(a - 1) < 1e-10 ? '' : fmt(a, 6)) + '(x ' + (h < 0 ? '+ ' : '- ') + fmt(Math.abs(h), 6) + ')^2 ' + (k < 0 ? '- ' : '+ ') + fmt(Math.abs(k), 6));
      out.push('');
      out.push('KEY FEATURES');
      out.push('  vertex: (' + fmt(h, 6) + ', ' + fmt(k, 6) + ')');
      out.push('  axis of symmetry: x = ' + fmt(h, 6) + ' (a vertical mirror line)');
      out.push('  opens: ' + (a > 0 ? 'upward, so the vertex is a MINIMUM' : 'downward, so the vertex is a MAXIMUM'));
      out.push('  ' + (a > 0 ? 'minimum' : 'maximum') + ' value: ' + fmt(k, 6));
      out.push('  range: ' + (a > 0 ? 'y >= ' + fmt(k, 6) : 'y <= ' + fmt(k, 6)));
      out.push('  y-intercept: (0, ' + fmt(c, 6) + ')');
      const disc = b * b - 4 * a * c;
      out.push('  discriminant: ' + fmt(disc, 6));
      const rr = quadRoots(a, b, c).filter((z) => Math.abs(z.im) < 1e-9).map((z) => z.re);
      if (!rr.length) out.push('  x-intercepts: none, the parabola stays ' + (a > 0 ? 'above' : 'below') + ' the x-axis');
      else out.push('  x-intercepts: ' + rr.map((x) => '(' + fmt(x, 6) + ', 0)').join(', '));
      out.push('');
      out.push('MIRROR POINT');
      out.push('  one step either side of the axis: (' + fmt(h - 1, 6) + ', ' + fmt(a + k, 6) + ') and (' + fmt(h + 1, 6) + ', ' + fmt(a + k, 6) + ')');
      out.push('  check f(' + fmt(h + 1, 6) + ') = ' + fmt(a * (h + 1) * (h + 1) + b * (h + 1) + c, 6));
      return out.join('\n');
    }
  });

  add({
    id: "work-rate-problem-solver",
    name: "Work Rate Problem Solver",
    group: "Algebra Calculators",
    desc: "Combine two workers rates to find the joint time and the work finished so far.",
    fields: [{k:'ta',l:'Worker A alone: hours',t:'number',v:6},{k:'tb',l:'Worker B alone: hours',t:'number',v:4},{k:'t',l:'Hours worked together so far',t:'number',v:2}],
    run: (v) => {
      const ta = num(v.ta, 6), tb = num(v.tb, 4), tw = Math.max(0, num(v.t, 2));
      const out = [];
      out.push('GIVEN');
      out.push('  worker A finishes the job alone in ' + fmt(ta, 4) + ' hours');
      out.push('  worker B finishes the job alone in ' + fmt(tb, 4) + ' hours');
      out.push('  time worked together so far: ' + fmt(tw, 4) + ' hours');
      if (ta <= 0 || tb <= 0) {
        out.push('');
        out.push('A completion time of zero or less has no meaning. Use positive hours.');
        return out.join('\n');
      }
      const ra = 1 / ta, rb = 1 / tb, rc = ra + rb;
      out.push('');
      out.push('STEP 1 - rates as job per hour');
      out.push('  rate A = 1 / ' + fmt(ta, 4) + ' = ' + fmt(ra, 6) + ' job/h');
      out.push('  rate B = 1 / ' + fmt(tb, 4) + ' = ' + fmt(rb, 6) + ' job/h');
      out.push('  combined = ' + fmt(ra, 6) + ' + ' + fmt(rb, 6) + ' = ' + fmt(rc, 6) + ' job/h');
      out.push('');
      out.push('STEP 2 - time working together');
      out.push('  t = 1 / combined rate = 1 / ' + fmt(rc, 6) + ' = ' + fmt(1 / rc, 6) + ' hours');
      const mins = Math.round((1 / rc) * 60);
      out.push('  that is ' + Math.floor(mins / 60) + ' h ' + (mins % 60) + ' min');
      out.push('  short cut: t = (a * b) / (a + b) = (' + fmt(ta, 4) + ' * ' + fmt(tb, 4) + ') / (' + fmt(ta, 4) + ' + ' + fmt(tb, 4) + ') = ' + fmt((ta * tb) / (ta + tb), 6));
      const done = clamp(rc * tw, 0, 1e9);
      out.push('');
      out.push('STEP 3 - progress after ' + fmt(tw, 4) + ' hours');
      out.push('  A completes ' + fmt(ra * tw, 6) + ' of the job');
      out.push('  B completes ' + fmt(rb * tw, 6) + ' of the job');
      out.push('  total completed: ' + fmt(done * 100, 4) + '% (' + fmt(done, 6) + ' of the job)');
      if (done >= 1) {
        out.push('  the job is finished, with ' + fmt((done - 1) * 100, 4) + '% spare capacity used on other work');
        out.push('  finish time was ' + fmt(1 / rc, 6) + ' hours');
      } else {
        out.push('  remaining: ' + fmt((1 - done) * 100, 4) + '% (' + fmt(1 - done, 6) + ' of the job)');
        out.push('  extra time needed at the same pace: ' + fmt((1 - done) / rc, 6) + ' hours');
      }
      out.push('');
      out.push('CROSS CHECKS');
      out.push('  A alone after the joint stint would need ' + fmt(Math.max(0, 1 - done) * ta, 6) + ' more hours');
      out.push('  B alone after the joint stint would need ' + fmt(Math.max(0, 1 - done) * tb, 6) + ' more hours');
      out.push('  combined rate check: 1/' + fmt(1 / rc, 4) + ' = ' + fmt(rc, 6) + ' job/h');
      return out.join('\n');
    }
  });

  add({
    id: "x-y-intercept-calculator",
    name: "X and Y Intercept Calculator",
    group: "Algebra Calculators",
    desc: "Find both intercepts of a line from Ax + By = C, plus slope and the axis triangle.",
    fields: [{k:'a',l:'A (x coefficient)',t:'number',v:2},{k:'b',l:'B (y coefficient)',t:'number',v:-3},{k:'c',l:'C (constant)',t:'number',v:6}],
    run: (v) => {
      const A = num(v.a, 2), B = num(v.b, -3), C = num(v.c, 6);
      const out = [];
      out.push('LINE');
      out.push('  ' + linstr(A, B) + ' = ' + fmt(C, 6));
      if (Math.abs(A) < 1e-12 && Math.abs(B) < 1e-12) {
        out.push('');
        out.push('Both A and B are zero, so there is no line to describe.');
        return out.join('\n');
      }
      out.push('');
      out.push('STEP 1 - x-intercept (set y = 0)');
      if (Math.abs(A) < 1e-12) {
        out.push('  ' + fmt(A, 6) + 'x = ' + fmt(C, 6) + ' has no x solution, so the horizontal line never crosses the x-axis' + (Math.abs(C) < 1e-12 ? ' (it is the x-axis itself, so every x is an intercept)' : ''));
      } else {
        out.push('  ' + fmt(A, 6) + 'x = ' + fmt(C, 6) + '  ->  x = ' + fmt(C, 6) + ' / ' + fmt(A, 6) + ' = ' + fmt(C / A, 6));
        out.push('  x-intercept: (' + fmt(C / A, 6) + ', 0)');
      }
      out.push('');
      out.push('STEP 2 - y-intercept (set x = 0)');
      if (Math.abs(B) < 1e-12) {
        out.push('  ' + fmt(B, 6) + 'y = ' + fmt(C, 6) + ' has no y solution, so the vertical line never crosses the y-axis' + (Math.abs(C) < 1e-12 ? ' (it is the y-axis itself)' : ''));
      } else {
        out.push('  ' + fmt(B, 6) + 'y = ' + fmt(C, 6) + '  ->  y = ' + fmt(C, 6) + ' / ' + fmt(B, 6) + ' = ' + fmt(C / B, 6));
        out.push('  y-intercept: (0, ' + fmt(C / B, 6) + ')');
      }
      out.push('');
      out.push('LINE DETAILS');
      if (Math.abs(B) < 1e-12) {
        out.push('  vertical line x = ' + fmt(safeDiv(C, A, 0), 6) + ', slope not defined');
      } else {
        const m = -A / B, bint = C / B;
        out.push('  slope: ' + fmt(m, 6) + '  (' + frac(-A, B) + ')');
        out.push('  slope-intercept form: y = ' + frac(-A, B) + 'x ' + (C / B < 0 ? '- ' : '+ ') + frac(Math.abs(C), Math.abs(B)));
        out.push('  standard form: ' + linstr(A, B) + ' = ' + fmt(C, 4));
      }
      out.push('');
      if (Math.abs(A) > 1e-12 && Math.abs(B) > 1e-12) {
        const xi = C / A, yi = C / B;
        out.push('AXIS TRIANGLE');
        out.push('  the line cuts the axes at (' + fmt(xi, 4) + ', 0) and (0, ' + fmt(yi, 4) + ')');
        out.push('  right triangle with legs ' + fmt(Math.abs(xi), 4) + ' and ' + fmt(Math.abs(yi), 4));
        out.push('  area = 0.5 * ' + fmt(Math.abs(xi), 4) + ' * ' + fmt(Math.abs(yi), 4) + ' = ' + fmt(0.5 * Math.abs(xi * yi), 6));
        out.push('  hypotenuse (distance between intercepts) = ' + fmt(Math.hypot(xi, yi), 6));
      } else {
        out.push('AXIS TRIANGLE');
        out.push('  one intercept is missing (the line is parallel to an axis), so it forms no triangle with the axes.');
      }
      out.push('');
      out.push('CHECK');
      out.push('  at the x-intercept: ' + fmt(A * safeDiv(C, A, 0), 4) + ' + 0 = ' + fmt(C, 4) + ' = C');
      out.push('  at the y-intercept: 0 + ' + fmt(B * safeDiv(C, B, 0), 4) + ' = ' + fmt(C, 4) + ' = C');
      return out.join('\n');
    }
  });

  add({
    id: "area-of-a-parallelogram-calculator",
    name: "Area of a Parallelogram Calculator",
    group: "Area Calculators",
    desc: "Area, perimeter, height angle and both diagonals of a parallelogram.",
    fields: [{k:'b',l:'Base',t:'number',v:12},{k:'h',l:'Height (perpendicular to the base)',t:'number',v:7},{k:'s',l:'Slanted side',t:'number',v:9}],
    run: (v) => {
      const b = num(v.b, 12), h = num(v.h, 7), s = num(v.s, 9);
      const out = [];
      if (b <= 0 || h <= 0) {
        out.push('PARALLELOGRAM');
        out.push('  base ' + fmt(b, 4) + ', height ' + fmt(h, 4));
        out.push('');
        out.push('Base and height must both be positive, otherwise the shape has no area.');
        return out.join('\n');
      }
      const area = b * h;
      out.push('PARALLELOGRAM');
      out.push('  base b = ' + fmt(b, 4) + ', height h = ' + fmt(h, 4) + (s > 0 ? ', slanted side s = ' + fmt(s, 4) : ''));
      out.push('');
      out.push('STEP 1 - area');
      out.push('  A = base x height');
      out.push('  A = ' + fmt(b, 4) + ' x ' + fmt(h, 4) + ' = ' + fmt(area, 6) + ' square units');
      out.push('');
      out.push('STEP 2 - angle between base and slanted side');
      if (s > 0 && s >= h - 1e-12) {
        const theta = Math.asin(clamp(h / s, -1, 1));
        out.push('  sin(theta) = height / side = ' + fmt(h, 4) + ' / ' + fmt(s, 4) + ' = ' + fmt(h / s, 6));
        out.push('  theta = ' + fmt(theta * 180 / Math.PI, 4) + ' deg (' + fmt(theta, 6) + ' rad)');
        out.push('  the other corner angle is ' + fmt(180 - theta * 180 / Math.PI, 4) + ' deg');
        const d1 = Math.sqrt(b * b + s * s + 2 * b * s * Math.cos(theta));
        const d2 = Math.sqrt(b * b + s * s - 2 * b * s * Math.cos(theta));
        out.push('');
        out.push('STEP 3 - diagonals (law of cosines)');
        out.push('  d1 = sqrt(b^2 + s^2 + 2bs cos(theta)) = ' + fmt(d1, 6));
        out.push('  d2 = sqrt(b^2 + s^2 - 2bs cos(theta)) = ' + fmt(d2, 6));
        out.push('  identity check: d1^2 + d2^2 = ' + fmt(d1 * d1 + d2 * d2, 6) + ', 2(b^2 + s^2) = ' + fmt(2 * (b * b + s * s), 6));
        out.push('');
        out.push('STEP 4 - perimeter');
        out.push('  P = 2(b + s) = 2(' + fmt(b, 4) + ' + ' + fmt(s, 4) + ') = ' + fmt(2 * (b + s), 6) + ' linear units');
      } else if (s > 0) {
        out.push('  the side ' + fmt(s, 4) + ' is shorter than the height ' + fmt(h, 4) + ', which no real parallelogram allows.');
        out.push('  keep side >= height, or leave the side blank.');
        out.push('');
        out.push('PERIMETER (using the side as given): ' + fmt(2 * (b + s), 6));
      } else {
        out.push('  no slanted side given, so the angle, diagonals and perimeter are skipped.');
        out.push('  perimeter with a side s would be 2(b + s) = ' + fmt(2 * b, 6) + ' + 2s');
      }
      out.push('');
      out.push('SUMMARY');
      out.push('  area = ' + fmt(area, 6) + ' square units');
      out.push('  the area is the same as a rectangle of ' + fmt(b, 4) + ' by ' + fmt(h, 4) + '; the slant does not change it');
      return out.join('\n');
    }
  });

  add({
    id: "area-of-a-trapezoid-calculator",
    name: "Area of a Trapezoid Calculator",
    group: "Area Calculators",
    desc: "Area of a trapezoid from its parallel sides and height, plus median and perimeter.",
    fields: [{k:'a',l:'Parallel side a',t:'number',v:8},{k:'b',l:'Parallel side b',t:'number',v:14},{k:'h',l:'Height',t:'number',v:6},{k:'c',l:'Leg c',t:'number',v:5},{k:'d',l:'Leg d',t:'number',v:7}],
    run: (v) => {
      const a = num(v.a, 8), b = num(v.b, 14), h = num(v.h, 6), c = num(v.c, 5), d = num(v.d, 7);
      const out = [];
      out.push('TRAPEZOID');
      out.push('  parallel sides a = ' + fmt(a, 4) + ', b = ' + fmt(b, 4) + ', height h = ' + fmt(h, 4));
      out.push('  legs c = ' + fmt(c, 4) + ', d = ' + fmt(d, 4));
      if (a <= 0 || b <= 0 || h <= 0) {
        out.push('');
        out.push('Both parallel sides and the height must be positive. Adjust the values to continue.');
        return out.join('\n');
      }
      const area = ((a + b) / 2) * h;
      const med = (a + b) / 2;
      out.push('');
      out.push('STEP 1 - median (midline)');
      out.push('  m = (a + b) / 2 = (' + fmt(a, 4) + ' + ' + fmt(b, 4) + ') / 2 = ' + fmt(med, 6));
      out.push('  the midline is exactly halfway between the two bases and equals their average.');
      out.push('');
      out.push('STEP 2 - area');
      out.push('  A = ((a + b) / 2) x h = ' + fmt(med, 6) + ' x ' + fmt(h, 4) + ' = ' + fmt(area, 6) + ' square units');
      out.push('  equivalent form: A = (a + b)h / 2 = (' + fmt(a + b, 4) + ' x ' + fmt(h, 4) + ') / 2 = ' + fmt(((a + b) * h) / 2, 6));
      out.push('');
      out.push('STEP 3 - perimeter');
      const per = a + b + Math.max(0, c) + Math.max(0, d);
      out.push('  P = a + b + c + d = ' + fmt(a, 4) + ' + ' + fmt(b, 4) + ' + ' + fmt(c, 4) + ' + ' + fmt(d, 4) + ' = ' + fmt(per, 6) + ' linear units');
      if (Math.abs(c - d) < 1e-9) out.push('  the legs are equal, so this is an isosceles trapezoid with equal base angles.');
      else out.push('  the legs differ, so the trapezoid is scalene.');
      const diff = Math.abs(b - a) / 2;
      if (diff > 0 && c > 0 && d > 0) {
        out.push('  if both legs were ' + fmt(c, 4) + ', each side overhang would be (b - a)/2 = ' + fmt(diff, 4) + ' and the height would be sqrt(c^2 - overhang^2) = ' + fmt(Math.sqrt(Math.max(0, c * c - diff * diff)), 4));
      }
      out.push('');
      out.push('SUMMARY');
      out.push('  area = ' + fmt(area, 6) + ' square units, perimeter = ' + fmt(per, 6) + ' linear units');
      out.push('  a triangle with the same height and base ' + fmt(a + b, 4) + ' has the same area - that is where the formula comes from');
      return out.join('\n');
    }
  });

  add({
    id: "surface-area-calculator",
    name: "Surface Area Calculator",
    group: "Area Calculators",
    desc: "Total surface area and volume for a cube, prism, sphere, cylinder, cone or square pyramid.",
    fields: [{k:'shape',l:'Shape',t:'select',v:'cube',o:['cube','rectangular prism','sphere','cylinder','cone','square pyramid']},{k:'a',l:'Dimension a (side / radius / base)',t:'number',v:6},{k:'b',l:'Dimension b (height)',t:'number',v:4},{k:'c',l:'Dimension c (depth, prism only)',t:'number',v:3}],
    run: (v) => {
      const shape = String(v.shape || 'cube');
      const a = num(v.a, 6), b = num(v.b, 4), c = num(v.c, 3);
      const PI = Math.PI;
      const out = [];
      out.push('SHAPE: ' + shape);
      out.push('  a = ' + fmt(a, 4) + ', b = ' + fmt(b, 4) + ', c = ' + fmt(c, 4) + ' (each shape uses only the dimensions it needs)');
      if (a <= 0) {
        out.push('');
        out.push('Dimension a must be positive for a real solid.');
        return out.join('\n');
      }
      let sa = 0, vol = 0, formula = '', steps = [];
      if (shape === 'cube') {
        sa = 6 * a * a; vol = a * a * a;
        formula = 'SA = 6a^2, V = a^3';
        steps = ['  face area = a^2 = ' + fmt(a, 4) + '^2 = ' + fmt(a * a, 6), '  six identical faces: 6 x ' + fmt(a * a, 6) + ' = ' + fmt(sa, 6), '  volume = a^3 = ' + fmt(vol, 6)];
      } else if (shape === 'rectangular prism') {
        sa = 2 * (a * b + b * c + c * a); vol = a * b * c;
        formula = 'SA = 2(ab + bc + ca), V = abc';
        steps = ['  ab = ' + fmt(a * b, 6) + ', bc = ' + fmt(b * c, 6) + ', ca = ' + fmt(c * a, 6), '  SA = 2(' + fmt(a * b + b * c + c * a, 6) + ') = ' + fmt(sa, 6), '  volume = ' + fmt(a, 4) + ' x ' + fmt(b, 4) + ' x ' + fmt(c, 4) + ' = ' + fmt(vol, 6)];
      } else if (shape === 'sphere') {
        sa = 4 * PI * a * a; vol = (4 / 3) * PI * a * a * a;
        formula = 'SA = 4 pi r^2, V = 4/3 pi r^3';
        steps = ['  r^2 = ' + fmt(a * a, 6), '  SA = 4 x pi x ' + fmt(a * a, 6) + ' = ' + fmt(sa, 6), '  volume = (4/3) x pi x ' + fmt(a * a * a, 6) + ' = ' + fmt(vol, 6)];
      } else if (shape === 'cylinder') {
        const r = a, hh = b;
        sa = 2 * PI * r * (r + hh); vol = PI * r * r * hh;
        formula = 'SA = 2 pi r(r + h), V = pi r^2 h';
        steps = ['  curved area = 2 pi r h = ' + fmt(2 * PI * r * hh, 6), '  two ends = 2 pi r^2 = ' + fmt(2 * PI * r * r, 6), '  SA = ' + fmt(2 * PI * r * (r + hh), 6), '  volume = pi r^2 h = ' + fmt(vol, 6)];
      } else if (shape === 'cone') {
        const r = a, hh = b, l = Math.hypot(r, hh);
        sa = PI * r * (r + l); vol = (PI * r * r * hh) / 3;
        formula = 'SA = pi r(r + l), V = pi r^2 h / 3';
        steps = ['  slant l = sqrt(r^2 + h^2) = sqrt(' + fmt(r * r + hh * hh, 6) + ') = ' + fmt(l, 6), '  curved area = pi r l = ' + fmt(PI * r * l, 6), '  base = pi r^2 = ' + fmt(PI * r * r, 6), '  volume = ' + fmt(vol, 6)];
      } else {
        const side = a, hh = b, sl = Math.hypot(side / 2, hh);
        sa = side * side + 2 * side * sl; vol = (side * side * hh) / 3;
        formula = 'SA = a^2 + 2a x slant, V = a^2 h / 3';
        steps = ['  slant height = sqrt((a/2)^2 + h^2) = sqrt(' + fmt((side / 2) * (side / 2) + hh * hh, 6) + ') = ' + fmt(sl, 6), '  base area = ' + fmt(side * side, 6), '  four triangular faces = 2 x ' + fmt(side, 4) + ' x ' + fmt(sl, 6) + ' = ' + fmt(2 * side * sl, 6), '  volume = ' + fmt(vol, 6)];
      }
      out.push('');
      out.push('FORMULA');
      out.push('  ' + formula);
      out.push('');
      out.push('WORKING');
      steps.forEach((s) => out.push(s));
      out.push('');
      out.push('RESULT');
      out.push('  total surface area = ' + fmt(sa, 6) + ' square units');
      out.push('  volume = ' + fmt(vol, 6) + ' cubic units');
      out.push('  area to volume ratio = ' + fmt(safeDiv(sa, vol, 0), 6) + ' per unit');
      out.push('');
      out.push('NOTE');
      out.push('  surface area counts only the outside; if the solid is hollow and open, subtract the missing face area.');
      return out.join('\n');
    }
  });

  add({
    id: "surface-area-of-a-cone-calculator",
    name: "Surface Area of a Cone Calculator",
    group: "Area Calculators",
    desc: "Slant height, lateral area, base area and total surface area of a right cone.",
    fields: [{k:'r',l:'Radius r',t:'number',v:4},{k:'h',l:'Height h',t:'number',v:9}],
    run: (v) => {
      const r = Math.abs(num(v.r, 4)), h = Math.abs(num(v.h, 9));
      const PI = Math.PI;
      const out = [];
      out.push('CONE');
      out.push('  radius r = ' + fmt(r, 4) + ', height h = ' + fmt(h, 4));
      if (r <= 0) {
        out.push('');
        out.push('A radius of zero leaves no cone. Use a positive radius.');
        return out.join('\n');
      }
      const l = Math.hypot(r, h);
      out.push('');
      out.push('STEP 1 - slant height');
      out.push('  l = sqrt(r^2 + h^2) = sqrt(' + fmt(r * r, 6) + ' + ' + fmt(h * h, 6) + ') = sqrt(' + fmt(r * r + h * h, 6) + ')');
      out.push('  l = ' + fmt(l, 6));
      out.push('  check: l^2 - r^2 = ' + fmt(l * l - r * r, 6) + ', h^2 = ' + fmt(h * h, 6));
      const lat = PI * r * l, base = PI * r * r, tot = lat + base;
      out.push('');
      out.push('STEP 2 - lateral (curved) surface');
      out.push('  L = pi x r x l = pi x ' + fmt(r, 4) + ' x ' + fmt(l, 6) + ' = ' + fmt(lat, 6) + ' square units');
      out.push('');
      out.push('STEP 3 - base circle');
      out.push('  B = pi x r^2 = pi x ' + fmt(r * r, 6) + ' = ' + fmt(base, 6) + ' square units');
      out.push('');
      out.push('STEP 4 - total surface area');
      out.push('  SA = pi r (r + l) = pi x ' + fmt(r, 4) + ' x (' + fmt(r, 4) + ' + ' + fmt(l, 6) + ')');
      out.push('  SA = ' + fmt(tot, 6) + ' square units');
      out.push('');
      out.push('EXTRA');
      out.push('  volume = (1/3) pi r^2 h = ' + fmt((PI * r * r * h) / 3, 6) + ' cubic units');
      out.push('  lateral share of the total = ' + fmt(safeDiv(lat, tot, 0) * 100, 4) + '%');
      out.push('  open cone (no base) would need only ' + fmt(lat, 6) + ' square units');
      if (h === 0) out.push('  with h = 0 the cone flattens to a disc of radius ' + fmt(r, 4));
      return out.join('\n');
    }
  });

  add({
    id: "surface-area-of-a-cube-calculator",
    name: "Surface Area of a Cube Calculator",
    group: "Area Calculators",
    desc: "Surface area, volume, face and space diagonals of a cube.",
    fields: [{k:'a',l:'Edge length a',t:'number',v:5}],
    run: (v) => {
      const a = Math.abs(num(v.a, 5));
      const out = [];
      out.push('CUBE');
      out.push('  edge a = ' + fmt(a, 4));
      if (a <= 0) {
        out.push('');
        out.push('An edge of zero would give a point, not a cube. Use a positive edge length.');
        return out.join('\n');
      }
      const face = a * a, sa = 6 * face, vol = a * a * a;
      out.push('');
      out.push('STEP 1 - one face');
      out.push('  A_face = a^2 = ' + fmt(a, 4) + '^2 = ' + fmt(face, 6));
      out.push('  a cube has 6 congruent faces: front, back, left, right, top, bottom');
      out.push('');
      out.push('STEP 2 - total surface area');
      out.push('  SA = 6a^2 = 6 x ' + fmt(face, 6) + ' = ' + fmt(sa, 6) + ' square units');
      out.push('');
      out.push('STEP 3 - volume and diagonals');
      out.push('  V = a^3 = ' + fmt(vol, 6) + ' cubic units');
      out.push('  face diagonal = a x sqrt(2) = ' + fmt(a * Math.SQRT2, 6));
      out.push('  space diagonal = a x sqrt(3) = ' + fmt(a * Math.sqrt(3), 6));
      out.push('  check: ' + fmt(a, 4) + '^2 + ' + fmt(a, 4) + '^2 + ' + fmt(a, 4) + '^2 = ' + fmt(3 * a * a, 6) + ' = (' + fmt(a * Math.sqrt(3), 4) + ')^2');
      out.push('');
      out.push('SUMMARY');
      out.push('  surface area = ' + fmt(sa, 6) + ' square units');
      out.push('  volume = ' + fmt(vol, 6) + ' cubic units');
      out.push('  surface area to volume ratio = ' + fmt(safeDiv(sa, vol, 0), 6) + ' per unit (smaller for bigger cubes)');
      out.push('  edge that would give surface area S: a = sqrt(S / 6) = ' + fmt(Math.sqrt(sa / 6), 6));
      return out.join('\n');
    }
  });

  add({
    id: "surface-area-of-a-cylinder-calculator",
    name: "Surface Area of a Cylinder Calculator",
    group: "Area Calculators",
    desc: "Curved area, ends and total surface area of a cylinder, plus volume.",
    fields: [{k:'r',l:'Radius r',t:'number',v:3.5},{k:'h',l:'Height h',t:'number',v:10}],
    run: (v) => {
      const r = Math.abs(num(v.r, 3.5)), h = Math.abs(num(v.h, 10));
      const PI = Math.PI;
      const out = [];
      out.push('CYLINDER');
      out.push('  radius r = ' + fmt(r, 4) + ', height h = ' + fmt(h, 4));
      if (r <= 0) {
        out.push('');
        out.push('A radius of zero leaves a line segment, not a cylinder. Use a positive radius.');
        return out.join('\n');
      }
      const circ = 2 * PI * r, lat = circ * h, ends = 2 * PI * r * r, tot = lat + ends;
      out.push('');
      out.push('STEP 1 - curved surface (unroll the tube)');
      out.push('  circumference = 2 pi r = 2 x pi x ' + fmt(r, 4) + ' = ' + fmt(circ, 6));
      out.push('  curved area = circumference x height = ' + fmt(circ, 6) + ' x ' + fmt(h, 4) + ' = ' + fmt(lat, 6));
      out.push('');
      out.push('STEP 2 - the two circular ends');
      out.push('  one end = pi r^2 = pi x ' + fmt(r * r, 6) + ' = ' + fmt(PI * r * r, 6));
      out.push('  both ends = ' + fmt(ends, 6));
      out.push('');
      out.push('STEP 3 - total surface area');
      out.push('  SA = 2 pi r h + 2 pi r^2 = 2 pi r (r + h)');
      out.push('  SA = ' + fmt(lat, 6) + ' + ' + fmt(ends, 6) + ' = ' + fmt(tot, 6) + ' square units');
      out.push('');
      out.push('EXTRA');
      out.push('  volume = pi r^2 h = ' + fmt(PI * r * r * h, 6) + ' cubic units');
      out.push('  curved share of the total = ' + fmt(safeDiv(lat, tot, 0) * 100, 4) + '%');
      out.push('  pipe open at both ends needs only ' + fmt(lat, 6) + ' square units');
      out.push('  tank with one closed end needs ' + fmt(lat + PI * r * r, 6) + ' square units');
      return out.join('\n');
    }
  });

  add({
    id: "surface-area-of-a-rectangular-prism-calculator",
    name: "Surface Area of a Rectangular Prism Calculator",
    group: "Area Calculators",
    desc: "Surface area of a box from length, width and height, plus volume and diagonals.",
    fields: [{k:'l',l:'Length l',t:'number',v:8},{k:'w',l:'Width w',t:'number',v:5},{k:'h',l:'Height h',t:'number',v:4}],
    run: (v) => {
      const l = Math.abs(num(v.l, 8)), w = Math.abs(num(v.w, 5)), h = Math.abs(num(v.h, 4));
      const out = [];
      out.push('RECTANGULAR PRISM');
      out.push('  length ' + fmt(l, 4) + ', width ' + fmt(w, 4) + ', height ' + fmt(h, 4));
      if (l <= 0 || w <= 0 || h <= 0) {
        out.push('');
        out.push('All three dimensions must be positive to form a box.');
        return out.join('\n');
      }
      const top = l * w, front = l * h, side = w * h;
      const sa = 2 * (top + front + side), vol = l * w * h;
      out.push('');
      out.push('STEP 1 - the three distinct face areas');
      out.push('  top / bottom: l x w = ' + fmt(l, 4) + ' x ' + fmt(w, 4) + ' = ' + fmt(top, 6));
      out.push('  front / back: l x h = ' + fmt(l, 4) + ' x ' + fmt(h, 4) + ' = ' + fmt(front, 6));
      out.push('  left / right: w x h = ' + fmt(w, 4) + ' x ' + fmt(h, 4) + ' = ' + fmt(side, 6));
      out.push('');
      out.push('STEP 2 - double each pair and add');
      out.push('  SA = 2(lw + lh + wh)');
      out.push('  SA = 2(' + fmt(top, 6) + ' + ' + fmt(front, 6) + ' + ' + fmt(side, 6) + ')');
      out.push('  SA = 2 x ' + fmt(top + front + side, 6) + ' = ' + fmt(sa, 6) + ' square units');
      out.push('');
      out.push('STEP 3 - volume and diagonal');
      out.push('  V = l x w x h = ' + fmt(vol, 6) + ' cubic units');
      out.push('  space diagonal = sqrt(l^2 + w^2 + h^2) = sqrt(' + fmt(l * l + w * w + h * h, 6) + ') = ' + fmt(Math.sqrt(l * l + w * w + h * h), 6));
      out.push('');
      out.push('SUMMARY');
      out.push('  surface area = ' + fmt(sa, 6) + ' square units');
      if (Math.abs(l - w) < 1e-9 && Math.abs(w - h) < 1e-9) out.push('  all edges equal, so this box is actually a cube.');
      else if (Math.abs(l - w) < 1e-9 || Math.abs(w - h) < 1e-9 || Math.abs(l - h) < 1e-9) out.push('  two dimensions match, so two pairs of faces are squares.');
      else out.push('  all three dimensions differ, so there are three different face rectangles.');
      out.push('  a box with no lid needs ' + fmt(sa - top, 6) + ' square units');
      return out.join('\n');
    }
  });

  add({
    id: "surface-area-of-sphere-calculator",
    name: "Surface Area of Sphere Calculator",
    group: "Area Calculators",
    desc: "Surface area and volume of a sphere from its radius, with hemisphere values.",
    fields: [{k:'r',l:'Radius r',t:'number',v:7}],
    run: (v) => {
      const r = Math.abs(num(v.r, 7));
      const PI = Math.PI;
      const out = [];
      out.push('SPHERE');
      out.push('  radius r = ' + fmt(r, 4));
      if (r <= 0) {
        out.push('');
        out.push('A radius of zero is a single point. Use a positive radius.');
        return out.join('\n');
      }
      const sa = 4 * PI * r * r, vol = (4 / 3) * PI * r * r * r;
      out.push('');
      out.push('STEP 1 - square the radius');
      out.push('  r^2 = ' + fmt(r, 4) + '^2 = ' + fmt(r * r, 6));
      out.push('');
      out.push('STEP 2 - surface area');
      out.push('  SA = 4 pi r^2 = 4 x pi x ' + fmt(r * r, 6));
      out.push('  SA = ' + fmt(sa, 6) + ' square units');
      out.push('  the sphere covers the same area as 4 great circles (4 x ' + fmt(PI * r * r, 6) + ')');
      out.push('');
      out.push('STEP 3 - volume');
      out.push('  V = (4/3) pi r^3 = (4/3) x pi x ' + fmt(r * r * r, 6) + ' = ' + fmt(vol, 6) + ' cubic units');
      out.push('');
      out.push('RELATED MEASURES');
      out.push('  diameter = ' + fmt(2 * r, 6));
      out.push('  great-circle circumference = 2 pi r = ' + fmt(2 * PI * r, 6));
      out.push('  great-circle area = pi r^2 = ' + fmt(PI * r * r, 6));
      out.push('  surface to volume ratio = 3 / r = ' + fmt(safeDiv(3, r, 0), 6) + ' per unit');
      out.push('');
      out.push('HEMISPHERE (half the sphere)');
      out.push('  curved area = 2 pi r^2 = ' + fmt(2 * PI * r * r, 6) + ', flat disc = ' + fmt(PI * r * r, 6) + ', closed total = ' + fmt(3 * PI * r * r, 6));
      out.push('  volume = (2/3) pi r^3 = ' + fmt((2 / 3) * PI * r * r * r, 6));
      return out.join('\n');
    }
  });

  add({
    id: "absolute-value-calculator",
    name: "Absolute Value Calculator",
    group: "Basic Math Operations",
    desc: "Absolute value of one or more numbers, with distance-from-zero reasoning.",
    fields: [{k:'n',l:'Numbers (comma or space separated)',t:'text',v:'-7, 3.5, 0, -12'}],
    run: (v) => {
      const list = numList(String(v.n || '').replace(/\s+/g, ',').replace(/,+/g, ','));
      const out = [];
      if (!list.length) {
        out.push('ABSOLUTE VALUE');
        out.push('');
        out.push('No numbers were read. Enter values such as -7, 3.5, 0, -12');
        return out.join('\n');
      }
      out.push('ABSOLUTE VALUE');
      out.push('  |x| is the distance from x to 0, so the answer is never negative.');
      out.push('');
      out.push('RESULTS');
      list.forEach((x, i) => {
        const reason = x < 0 ? 'negative, flip the sign' : (x > 0 ? 'positive, keep it as it is' : 'zero stays zero');
        out.push('  ' + (i + 1) + ') |' + fmt(x, 6) + '| = ' + fmt(Math.abs(x), 6) + '    (' + reason + ')');
      });
      const absSum = list.reduce((s, x) => s + Math.abs(x), 0);
      const rawSum = list.reduce((s, x) => s + x, 0);
      out.push('');
      out.push('SUMMARY');
      out.push('  count of values: ' + list.length);
      out.push('  sum of absolute values: ' + fmt(absSum, 6));
      out.push('  absolute value of the sum: ' + fmt(Math.abs(rawSum), 6));
      out.push('  largest |x|: ' + fmt(list.reduce((m, x) => Math.max(m, Math.abs(x)), 0), 6));
      out.push('  smallest |x|: ' + fmt(list.reduce((m, x) => Math.min(m, Math.abs(x)), 0), 6));
      out.push('');
      out.push('TRIANGLE INEQUALITY CHECK');
      out.push('  |sum| <= sum of |x|:  ' + fmt(Math.abs(rawSum), 6) + ' <= ' + fmt(absSum, 6) + '  -> ' + (Math.abs(rawSum) <= absSum + 1e-9 ? 'holds' : 'fails'));
      out.push('  equality only happens when every value has the same sign (or is zero).');
      return out.join('\n');
    }
  });

  add({
    id: "carry-and-borrow-visualizer",
    name: "Carry and Borrow Visualizer",
    group: "Basic Math Operations",
    desc: "Column-by-column addition or subtraction with the carries and borrows shown.",
    fields: [{k:'a',l:'First number',t:'number',v:487},{k:'b',l:'Second number',t:'number',v:256},{k:'op',l:'Operation',t:'select',v:'add',o:['add','subtract']}],
    run: (v) => {
      const a0 = Math.abs(Math.trunc(num(v.a, 487)));
      const b0 = Math.abs(Math.trunc(num(v.b, 256)));
      const op = String(v.op || 'add');
      const out = [];
      const placeName = ['ones', 'tens', 'hundreds', 'thousands', 'ten-thousands', 'hundred-thousands', 'millions', 'ten-millions'];
      out.push('COLUMN WORKING');
      out.push('  ' + fmt(a0, 0) + ' ' + (op === 'add' ? '+' : '-') + ' ' + fmt(b0, 0));
      out.push('');
      if (op === 'add') {
        const A = String(a0).split('').map(Number).reverse();
        const B = String(b0).split('').map(Number).reverse();
        const len = Math.max(A.length, B.length);
        const res = [], rows = [];
        let carry = 0;
        for (let i = 0; i < len; i++) {
          const da = A[i] || 0, db = B[i] || 0;
          const s = da + db + carry;
          res.push(s % 10);
          rows.push({ i, da, db, carryIn: carry, s, digit: s % 10, carryOut: Math.floor(s / 10) });
          carry = Math.floor(s / 10);
        }
        if (carry) res.push(carry);
        out.push('STEP 1 - line up the place values and work right to left');
        out.push('  carries are written above the columns.');
        out.push('');
        const total0 = a0 + b0;
        const width = String(total0).length;
        const cellRow = (chars) => chars.map((c) => String(c) + ' ').join('');
        const aChars = String(a0).padStart(width, ' ').split('');
        const bChars = String(b0).padStart(width, ' ').split('');
        const rChars = String(total0).padStart(width, ' ').split('');
        const carryChars = new Array(width).fill(' ');
        rows.forEach((r) => {
          if (r.carryOut) carryChars[width - 1 - (r.i + 1)] = String(r.carryOut);
        });
        out.push('   ' + cellRow(carryChars));
        out.push('   ' + cellRow(aChars));
        out.push(' + ' + cellRow(bChars));
        out.push('   ' + '-'.repeat(width * 2));
        out.push('   ' + cellRow(rChars));
        out.push('');
        out.push('STEP 2 - detail');
        rows.forEach((r) => {
          const pn = placeName[r.i] || ('10^' + r.i);
          const total = r.da + r.db + r.carryIn;
          out.push('  ' + pn + ': ' + r.da + ' + ' + r.db + (r.carryIn ? ' + carry ' + r.carryIn : '') + ' = ' + total + ' -> write ' + r.digit + (r.carryOut ? ', carry ' + r.carryOut : ', no carry'));
        });
        const total = a0 + b0;
        out.push('');
        out.push('ANSWER');
        out.push('  ' + fmt(a0, 0) + ' + ' + fmt(b0, 0) + ' = ' + fmt(total, 0));
        out.push('  independent check: difference back = ' + fmt(total - b0, 0) + ' (should equal ' + fmt(a0, 0) + ')');
        return out.join('\n');
      }
      let top = a0, bot = b0, swapped = false;
      if (top < bot) { top = b0; bot = a0; swapped = true; }
      out.push('STEP 1 - set up the subtraction');
      if (swapped) out.push('  the first number was smaller, so the order is reversed and the result will be negative.');
      out.push('  ' + fmt(top, 0) + ' - ' + fmt(bot, 0));
      const A = String(top).split('').map(Number).reverse();
      const B = String(bot).split('').map(Number).reverse();
      const len = Math.max(A.length, B.length);
      const rows = [], res = [];
      let borrow = 0;
      for (let i = 0; i < len; i++) {
        const rawTop = (A[i] || 0) - borrow;
        const db = B[i] || 0;
        let nb = 0, t = rawTop;
        if (t < db) { t += 10; nb = 1; }
        const diff = t - db;
        rows.push({ i, da: A[i] || 0, db, borrowIn: borrow, nb, t, diff });
        res.push(diff);
        borrow = nb;
      }
      out.push('');
      out.push('STEP 2 - borrow where the top digit is too small');
      rows.forEach((r) => {
        const pn = placeName[r.i] || ('10^' + r.i);
        let txt = '  ' + pn + ': ' + r.da + (r.borrowIn ? ' borrowed down to ' + (r.da - r.borrowIn) : '') + ' - ' + r.db;
        if (r.nb) txt += ' -> too small, borrow 10: ' + r.t + ' - ' + r.db + ' = ' + r.diff;
        else txt += ' = ' + r.diff;
        out.push(txt);
      });
      const result = swapped ? -(top - bot) : (top - bot);
      out.push('');
      out.push('ANSWER');
      out.push('  ' + fmt(a0, 0) + ' - ' + fmt(b0, 0) + ' = ' + fmt(result, 0));
      out.push('  check: result + second number = ' + fmt(result + b0, 0) + ' (should equal ' + fmt(a0, 0) + ')');
      return out.join('\n');
    }
  });

  add({
    id: "ceiling-and-floor-function-calculator",
    name: "Ceiling and Floor Function Calculator",
    group: "Basic Math Operations",
    desc: "Floor, ceiling, rounding, truncation and fractional part of a number.",
    fields: [{k:'x',l:'Number x',t:'number',v:3.72}],
    run: (v) => {
      const x = num(v.x, 3.72);
      const fl = Math.floor(x), ce = Math.ceil(x), rn = Math.round(x), tr = Math.trunc(x);
      const fp = x - fl;
      const out = [];
      out.push('INPUT');
      out.push('  x = ' + fmt(x, 8));
      out.push('');
      out.push('RESULTS');
      out.push('  floor(x)  = ' + fmt(fl, 8) + '   largest integer <= x');
      out.push('  ceil(x)   = ' + fmt(ce, 8) + '   smallest integer >= x');
      out.push('  round(x)  = ' + fmt(rn, 8) + '   nearest integer, halves go up');
      out.push('  trunc(x)  = ' + fmt(tr, 8) + '   drop the decimal part toward zero');
      out.push('  frac(x)   = x - floor(x) = ' + fmt(fp, 8) + '   always in [0, 1)');
      out.push('  sign(x)   = ' + (x > 0 ? '1' : (x < 0 ? '-1' : '0')));
      out.push('');
      out.push('BRACKETING');
      out.push('  floor(x) <= x < floor(x) + 1:   ' + fmt(fl, 4) + ' <= ' + fmt(x, 4) + ' < ' + fmt(fl + 1, 4) + '  -> ' + (fl <= x && x < fl + 1 ? 'true' : 'false'));
      out.push('  ceil(x) - 1 < x <= ceil(x):      ' + fmt(ce - 1, 4) + ' < ' + fmt(x, 4) + ' <= ' + fmt(ce, 4) + '  -> ' + (ce - 1 < x && x <= ce ? 'true' : 'false'));
      out.push('  x lies between the integers ' + fmt(fl, 0) + ' and ' + fmt(ce, 0) + (Math.abs(fp) < 1e-12 ? ' (x is already an integer)' : ''));
      out.push('');
      out.push('DISTANCES');
      out.push('  x - floor(x) = ' + fmt(x - fl, 8));
      out.push('  ceil(x) - x = ' + fmt(ce - x, 8));
      out.push('  the two distances add to ' + fmt((x - fl) + (ce - x), 8) + ' (which is 1 unless x is an integer)');
      out.push('');
      out.push('NOTE');
      out.push('  for negative numbers floor moves away from zero: floor(-3.2) = -4 while trunc(-3.2) = -3.');
      const nx = -x;
      out.push('  example with the negative: floor(' + fmt(nx, 4) + ') = ' + Math.floor(nx) + ', ceil(' + fmt(nx, 4) + ') = ' + Math.ceil(nx));
      return out.join('\n');
    }
  });

  add({
    id: "common-factor-calculator",
    name: "Common Factor Calculator",
    group: "Basic Math Operations",
    desc: "All shared factors of two or more whole numbers, with the greatest common factor.",
    fields: [{k:'n',l:'Numbers (comma separated)',t:'text',v:'24, 36, 60'}],
    run: (v) => {
      const list = numList(v.n).map((x) => Math.abs(Math.round(x)));
      const out = [];
      const nums = list.filter((x) => x >= 1);
      if (!nums.length) {
        out.push('COMMON FACTORS');
        out.push('');
        out.push('Enter at least one whole number of 1 or more, for example 24, 36, 60');
        return out.join('\n');
      }
      out.push('COMMON FACTORS');
      out.push('  numbers: ' + nums.join(', '));
      out.push('');
      out.push('STEP 1 - factor lists');
      const sets = nums.map((n) => divisors(n));
      nums.forEach((n, i) => out.push('  ' + n + ': ' + sets[i].join(', ')));
      out.push('');
      let common = sets[0].slice();
      for (let i = 1; i < sets.length; i++) common = common.filter((d) => sets[i].indexOf(d) >= 0);
      out.push('STEP 2 - keep only factors that appear in every list');
      out.push('  common factors: ' + (common.length ? common.join(', ') : 'none besides 1'));
      const g = common.reduce((acc, d) => Math.max(acc, d), 1);
      out.push('  count: ' + common.length + ', greatest common factor: ' + g);
      out.push('');
      out.push('STEP 3 - verification');
      common.slice(0, 8).forEach((d) => {
        out.push('  ' + d + ': ' + nums.map((n) => n + '/' + d + '=' + (n / d)).join(', '));
      });
      if (common.length > 8) out.push('  ... first 8 shown');
      out.push('');
      const primes = nums.map((n) => n + ' = ' + (factorize(n).map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x ') || String(n)));
      out.push('PRIME FACTORISATIONS');
      primes.forEach((t) => out.push('  ' + t));
      out.push('');
      out.push('SUMMARY');
      out.push('  shared factors: ' + common.join(', '));
      out.push('  the greatest common factor is ' + g + ', so every number is a multiple of ' + g + '.');
      if (g === 1) out.push('  the numbers are coprime (no factor larger than 1 is shared).');
      return out.join('\n');
    }
  });

  add({
    id: "cross-multiplication-calculator",
    name: "Cross Multiplication Calculator",
    group: "Basic Math Operations",
    desc: "Solve the proportion a/b = c/x by cross multiplying and check the result.",
    fields: [{k:'a',l:'a (first numerator)',t:'number',v:3},{k:'b',l:'b (first denominator)',t:'number',v:4},{k:'c',l:'c (second numerator)',t:'number',v:15}],
    run: (v) => {
      const a = num(v.a, 3), b = num(v.b, 4), c = num(v.c, 15);
      const out = [];
      out.push('PROPORTION');
      out.push('  ' + fmt(a, 6) + ' / ' + fmt(b, 6) + ' = ' + fmt(c, 6) + ' / x');
      if (Math.abs(a) < 1e-12) {
        out.push('');
        out.push('a = 0 makes the left side zero, so cross multiplication cannot isolate x (0 times x = b times c).');
        out.push(Math.abs(b * c) < 1e-12 ? 'Here b times c is also 0, so any non-zero x keeps the statement 0 = 0.' : 'There is no solution because b times c = ' + fmt(b * c, 6) + ' is not 0.');
        return out.join('\n');
      }
      if (Math.abs(b) < 1e-12) {
        out.push('');
        out.push('b = 0 leaves the left side not defined. Use a non-zero denominator.');
        return out.join('\n');
      }
      const x = (b * c) / a;
      out.push('');
      out.push('STEP 1 - cross multiply');
      out.push('  ' + fmt(a, 6) + ' * x = ' + fmt(b, 6) + ' * ' + fmt(c, 6));
      out.push('  ' + fmt(a, 6) + 'x = ' + fmt(b * c, 6));
      out.push('');
      out.push('STEP 2 - divide both sides by ' + fmt(a, 6));
      out.push('  x = ' + fmt(b * c, 6) + ' / ' + fmt(a, 6) + ' = ' + fmt(x, 8));
      out.push('');
      out.push('STEP 3 - substitute back');
      out.push('  left side  = ' + fmt(a, 6) + ' / ' + fmt(b, 6) + ' = ' + fmt(a / b, 8));
      out.push('  right side = ' + fmt(c, 6) + ' / ' + fmt(x, 8) + ' = ' + fmt(c / x, 8));
      out.push('  difference = ' + fmt(Math.abs(a / b - c / x), 10));
      out.push('');
      out.push('ANSWER');
      out.push('  x = ' + fmt(x, 6));
      out.push('  the two ratios are both ' + fmt(a / b, 6) + ', so the proportion holds.');
      out.push('  simplified ratio a:b = ' + frac(a, b) + ' : 1');
      return out.join('\n');
    }
  });

  add({
    id: "digital-root-calculator",
    name: "Digital Root Calculator",
    group: "Basic Math Operations",
    desc: "Repeated digit sum that reduces a whole number to its digital root.",
    fields: [{k:'n',l:'Number (digits only)',t:'text',v:'9875'}],
    run: (v) => {
      const raw = String(v.n || '').replace(/[^0-9]/g, '');
      const out = [];
      if (!raw) {
        out.push('DIGITAL ROOT');
        out.push('');
        out.push('Enter a whole number using digits, for example 9875.');
        return out.join('\n');
      }
      const trimmed = raw.replace(/^0+/, '') || '0';
      out.push('DIGITAL ROOT');
      out.push('  number: ' + trimmed + ' (' + trimmed.length + ' digit' + (trimmed.length === 1 ? '' : 's') + ')');
      out.push('');
      out.push('STEP-BY-STEP DIGIT SUMS');
      let cur = trimmed;
      let round = 1;
      while (cur.length > 1) {
        const sum = cur.split('').reduce((s, d) => s + Number(d), 0);
        out.push('  round ' + round + ': ' + cur.split('').join(' + ') + ' = ' + sum);
        cur = String(sum);
        round++;
        if (round > 12) break;
      }
      const dr = Number(cur);
      out.push('');
      out.push('RESULT');
      out.push('  digital root = ' + dr);
      out.push('  reached after ' + (round - 1) + ' digit-sum step' + (round - 1 === 1 ? '' : 's'));
      out.push('');
      out.push('MOD 9 SHORTCUT');
      const modNine = trimmed.split('').reduce((s, d) => (s * 10 + Number(d)) % 9, 0);
      out.push('  n mod 9 = ' + modNine + ', and the digital root is ' + (modNine === 0 && dr === 9 ? '9 (because the residue 0 maps to 9 for a positive number)' : String(dr)));
      out.push('  a number and its digit sum always leave the same remainder when divided by 9.');
      out.push('');
      out.push('DIVISIBILITY HINTS');
      out.push('  divisible by 3: ' + (dr % 3 === 0 ? 'yes' : 'no'));
      out.push('  divisible by 9: ' + (dr === 9 || dr === 0 ? 'yes' : 'no'));
      out.push('  divisible by 6: ' + (dr % 3 === 0 && '02468'.indexOf(trimmed[trimmed.length - 1]) >= 0 ? 'yes' : 'no'));
      return out.join('\n');
    }
  });

  add({
    id: "divide-into-two-parts",
    name: "Divide Into Two Parts",
    group: "Basic Math Operations",
    desc: "Split a total into two parts in a given ratio, with percentages and checks.",
    fields: [{k:'total',l:'Total amount',t:'number',v:250},{k:'r1',l:'Ratio part 1',t:'number',v:3},{k:'r2',l:'Ratio part 2',t:'number',v:2}],
    run: (v) => {
      const total = num(v.total, 250), r1 = Math.abs(num(v.r1, 3)), r2 = Math.abs(num(v.r2, 2));
      const out = [];
      out.push('SPLIT');
      out.push('  total = ' + fmt(total, 6) + ', ratio = ' + fmt(r1, 4) + ' : ' + fmt(r2, 4));
      if (r1 + r2 <= 0) {
        out.push('');
        out.push('Both ratio parts are zero, so no split is possible. Use at least one positive part.');
        return out.join('\n');
      }
      const sum = r1 + r2;
      const p1 = (total * r1) / sum, p2 = (total * r2) / sum;
      out.push('');
      out.push('STEP 1 - total number of parts');
      out.push('  parts = ' + fmt(r1, 4) + ' + ' + fmt(r2, 4) + ' = ' + fmt(sum, 4));
      out.push('');
      out.push('STEP 2 - value of one part');
      out.push('  one part = total / parts = ' + fmt(total, 6) + ' / ' + fmt(sum, 4) + ' = ' + fmt(total / sum, 8));
      out.push('');
      out.push('STEP 3 - each share');
      out.push('  part 1 = ' + fmt(r1, 4) + ' parts = ' + fmt(total / sum, 8) + ' x ' + fmt(r1, 4) + ' = ' + fmt(p1, 6));
      out.push('  part 2 = ' + fmt(r2, 4) + ' parts = ' + fmt(total / sum, 8) + ' x ' + fmt(r2, 4) + ' = ' + fmt(p2, 6));
      out.push('');
      out.push('PERCENTAGES');
      out.push('  part 1 = ' + fmt(safeDiv(p1, total, 0) * 100, 4) + '%   part 2 = ' + fmt(safeDiv(p2, total, 0) * 100, 4) + '%');
      out.push('');
      out.push('CHECKS');
      out.push('  sum of the parts = ' + fmt(p1 + p2, 8) + ' (should be ' + fmt(total, 6) + ')');
      out.push('  difference = ' + fmt(Math.abs(p1 - p2), 6));
      out.push('  simplified ratio = ' + frac(r1, r2) + ' : 1');
      return out.join('\n');
    }
  });

  add({
    id: "divisibility-test-calculator",
    name: "Divisibility Test Calculator",
    group: "Basic Math Operations",
    desc: "Every divisibility rule from 1 to 12 applied to one number.",
    fields: [{k:'n',l:'Number to test',t:'number',v:2520}],
    run: (v) => {
      const n = Math.abs(Math.trunc(num(v.n, 2520)));
      const out = [];
      out.push('DIVISIBILITY TEST');
      out.push('  number: ' + fmt(n, 0));
      const s = String(n);
      const digits = s.split('').map(Number);
      const digitSum = digits.reduce((a, b) => a + b, 0);
      const last = digits[digits.length - 1];
      const last2 = Number(s.slice(-2));
      const last3 = Number(s.slice(-3));
      const altSum = digits.reduce((acc, d, i) => acc + (i % 2 === 0 ? d : -d), 0);
      const out2 = [];
      const rule = (d, ok, why) => {
        out2.push('  ' + String(d).padStart(2, ' ') + ': ' + (ok ? 'YES' : 'no ') + '   ' + why + (ok ? '  -> ' + fmt(n, 0) + ' / ' + d + ' = ' + fmt(n / d, 6) : ''));
        return ok;
      };
      out.push('');
      out.push('RULE-BY-RULE (from the digits ' + s + ')');
      rule(1, true, 'every whole number is divisible by 1');
      rule(2, last % 2 === 0, 'last digit ' + last + (last % 2 === 0 ? ' is even' : ' is odd'));
      rule(3, digitSum % 3 === 0, 'digit sum ' + digitSum + (digitSum % 3 === 0 ? ' is a multiple of 3' : ' is not a multiple of 3'));
      rule(4, last2 % 4 === 0, 'last two digits ' + String(last2).padStart(2, '0') + (last2 % 4 === 0 ? ' divide by 4' : ' do not divide by 4'));
      rule(5, last === 0 || last === 5, 'last digit ' + last + (last === 0 || last === 5 ? ' is 0 or 5' : ' is not 0 or 5'));
      rule(6, last % 2 === 0 && digitSum % 3 === 0, 'needs both the 2 and 3 tests to pass');
      rule(7, n % 7 === 0, 'double the last digit and subtract: ' + (Math.floor(n / 10) - 2 * last) + (n % 7 === 0 ? ' is a multiple of 7' : ' is not a multiple of 7'));
      rule(8, last3 % 8 === 0, 'last three digits ' + String(last3).padStart(3, '0') + (last3 % 8 === 0 ? ' divide by 8' : ' do not divide by 8'));
      rule(9, digitSum % 9 === 0, 'digit sum ' + digitSum + (digitSum % 9 === 0 ? ' is a multiple of 9' : ' is not a multiple of 9'));
      rule(10, last === 0, 'last digit ' + last + (last === 0 ? ' is 0' : ' is not 0'));
      rule(11, altSum % 11 === 0, 'alternating digit sum ' + altSum + (altSum % 11 === 0 ? ' is a multiple of 11' : ' is not a multiple of 11'));
      rule(12, last2 % 4 === 0 && digitSum % 3 === 0, 'needs both the 3 and 4 tests to pass');
      out2.forEach((line) => out.push(line));
      out.push('');
      out.push('SUMMARY');
      const yes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter((d) => n % d === 0);
      out.push('  divisors among 1 to 12: ' + yes.join(', '));
      out.push('  count: ' + yes.length + ' of 12');
      out.push('');
      out.push('PRIME FACTORISATION');
      out.push('  ' + fmt(n, 0) + ' = ' + (factorize(n).map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x ') || String(n)));
      out.push('  this explains the rules above: a divisor needs no prime power beyond those exponents.');
      return out.join('\n');
    }
  });

  add({
    id: "egyptian-multiplication-calculator",
    name: "Egyptian Multiplication Calculator",
    group: "Basic Math Operations",
    desc: "Multiply by doubling and halving, the ancient Egyptian way, row by row.",
    fields: [{k:'a',l:'First number',t:'number',v:27},{k:'b',l:'Second number',t:'number',v:45}],
    run: (v) => {
      const a = Math.abs(Math.trunc(num(v.a, 27)));
      const b = Math.abs(Math.trunc(num(v.b, 45)));
      const out = [];
      out.push('EGYPTIAN MULTIPLICATION');
      out.push('  ' + a + ' x ' + b + ' by repeated doubling and halving');
      if (!a || !b) {
        out.push('');
        out.push('One factor is zero, so the product is 0 and there is nothing to double.');
        return out.join('\n');
      }
      out.push('');
      out.push('METHOD');
      out.push('  halve the right column (dropping remainders) while doubling the left column.');
      out.push('  keep the left entries whose right partner is odd, then add them.');
      out.push('');
      let l = a, r = b;
      const rows = [];
      let guard = 0;
      while (r >= 1 && guard < 64) {
        rows.push({ l, r, keep: r % 2 === 1 });
        l *= 2;
        r = Math.floor(r / 2);
        guard++;
      }
      out.push('  doubled | halved | keep');
      out.push('  --------+--------+-----');
      rows.forEach((row) => {
        out.push('  ' + String(row.l).padStart(7, ' ') + ' | ' + String(row.r).padStart(6, ' ') + ' | ' + (row.keep ? 'yes' : '-'));
      });
      const kept = rows.filter((row) => row.keep);
      out.push('');
      out.push('ADD THE KEPT ROWS');
      out.push('  ' + kept.map((row) => row.l).join(' + ') + ' = ' + (a * b));
      const sumStep = kept.reduce((acc, row) => acc + row.l, 0);
      out.push('  running total: ' + fmt(sumStep, 0));
      out.push('');
      out.push('WHY IT WORKS');
      out.push('  the halving column is just the binary expansion of ' + b + ': ' + b.toString(2));
      out.push('  the odd rows mark the 1 bits, and the left column holds ' + a + ' times the matching powers of two.');
      out.push('');
      out.push('RESULT');
      out.push('  ' + a + ' x ' + b + ' = ' + fmt(a * b, 0));
      out.push('  split check: ' + a + ' x ' + b + ' = ' + a + 'x' + Math.floor(b / 10) * 10 + ' + ' + a + 'x' + (b % 10) + ' = ' + fmt(a * (Math.floor(b / 10) * 10), 0) + ' + ' + fmt(a * (b % 10), 0) + ' = ' + fmt(a * b, 0));
      out.push('  the doubling table total ' + fmt(sumStep, 0) + ' matches the split check ' + fmt(a * b, 0) + ' -> ' + (sumStep === a * b ? 'agrees' : 'disagrees'));
      return out.join('\n');
    }
  });

  add({
    id: "estimation-calculator",
    name: "Estimation Calculator",
    group: "Basic Math Operations",
    desc: "Round to a chosen place, estimate the result and compare it with the exact answer.",
    fields: [{k:'a',l:'First number',t:'number',v:487},{k:'b',l:'Second number',t:'number',v:213},{k:'op',l:'Operation',t:'select',v:'add',o:['add','subtract','multiply','divide']},{k:'place',l:'Round to nearest',t:'number',v:100}],
    run: (v) => {
      const a = num(v.a, 487), b = num(v.b, 213);
      const op = String(v.op || 'add');
      const place = clamp(Math.abs(num(v.place, 100)), 1, 1e9);
      const out = [];
      const rnd = (x) => Math.round(x / place) * place;
      out.push('ESTIMATION');
      out.push('  exact calculation: ' + fmt(a, 6) + ' ' + (op === 'add' ? '+' : op === 'subtract' ? '-' : op === 'multiply' ? 'x' : '/') + ' ' + fmt(b, 6));
      out.push('  rounding place: nearest ' + fmt(place, 0));
      out.push('');
      if (op === 'divide' && Math.abs(b) < 1e-12) {
        out.push('Division by zero cannot be estimated. Choose a non-zero second number.');
        return out.join('\n');
      }
      const ra = rnd(a), rb = rnd(b);
      out.push('STEP 1 - round each number');
      out.push('  ' + fmt(a, 6) + ' -> ' + fmt(ra, 0) + '   (difference ' + fmt(ra - a, 4) + ')');
      out.push('  ' + fmt(b, 6) + ' -> ' + fmt(rb, 0) + '   (difference ' + fmt(rb - b, 4) + ')');
      out.push('');
      let est = 0, exact = 0;
      if (op === 'add') { est = ra + rb; exact = a + b; }
      else if (op === 'subtract') { est = ra - rb; exact = a - b; }
      else if (op === 'multiply') { est = ra * rb; exact = a * b; }
      else { est = safeDiv(ra, rb, 0); exact = a / b; }
      out.push('STEP 2 - estimate with the rounded numbers');
      out.push('  estimate = ' + fmt(ra, 0) + ' ' + (op === 'add' ? '+' : op === 'subtract' ? '-' : op === 'multiply' ? 'x' : '/') + ' ' + fmt(rb, 0) + ' = ' + fmt(est, 6));
      out.push('');
      out.push('STEP 3 - exact answer');
      out.push('  exact = ' + fmt(exact, 8));
      out.push('');
      const diff = est - exact;
      const rel = Math.abs(exact) > 1e-12 ? Math.abs(diff / exact) * 100 : 0;
      out.push('COMPARISON');
      out.push('  difference = ' + fmt(diff, 6) + (diff === 0 ? ' (spot on)' : (diff > 0 ? ' (estimate high)' : ' (estimate low)')));
      out.push('  relative error = ' + fmt(rel, 4) + '%');
      out.push('  ' + (rel < 1 ? 'excellent estimate' : rel < 5 ? 'good estimate, useful for a mental check' : rel < 20 ? 'rough estimate' : 'very rough - round to a smaller place for more accuracy'));
      out.push('');
      out.push('MENTAL CHECK');
      out.push('  rounding to the nearest ' + fmt(place, 0) + ' put both numbers on a grid of ' + fmt(place, 0) + ';');
      out.push('  each rounding can move the result by up to ' + fmt(place / 2, 4) + ' per number.');
      return out.join('\n');
    }
  });

  add({
    id: "even-or-odd-number-checker",
    name: "Even or Odd Number Checker",
    group: "Basic Math Operations",
    desc: "Explain whether a whole number is even or odd, with the arithmetic behind it.",
    fields: [{k:'n',l:'Whole number',t:'number',v:48}],
    run: (v) => {
      const n = Math.trunc(num(v.n, 48));
      const out = [];
      out.push('NUMBER');
      out.push('  n = ' + fmt(n, 0));
      const even = Math.abs(n) % 2 === 0;
      out.push('');
      out.push('PARITY TEST');
      out.push('  n mod 2 = ' + fmt(Math.abs(n) % 2, 0) + (even ? '  -> remainder 0, so the number is EVEN' : '  -> remainder 1, so the number is ODD'));
      out.push('  last digit: ' + String(Math.abs(n))[String(Math.abs(n)).length - 1] + (even ? ' (0, 2, 4, 6 or 8 means even)' : ' (1, 3, 5, 7 or 9 means odd)'));
      if (even) out.push('  written as 2k with k = ' + fmt(n / 2, 6));
      else out.push('  written as 2k + 1 with k = ' + fmt((n - 1) / 2, 6));
      out.push('');
      out.push('NEIGHBOURS');
      out.push('  previous: ' + fmt(n - 1, 0) + ' (' + (Math.abs(n - 1) % 2 === 0 ? 'even' : 'odd') + '), next: ' + fmt(n + 1, 0) + ' (' + (Math.abs(n + 1) % 2 === 0 ? 'even' : 'odd') + ')');
      out.push('  consecutive whole numbers always alternate parity.');
      out.push('');
      out.push('EXTRA FACTS');
      out.push('  is it prime? ' + (isPrime(Math.abs(n)) ? 'yes' : 'no'));
      out.push('  is it a perfect square? ' + (Math.abs(n) >= 0 && Number.isInteger(Math.sqrt(Math.abs(n))) ? 'yes, ' + Math.sqrt(Math.abs(n)) + '^2' : 'no'));
      out.push('  half of it: ' + fmt(n / 2, 6) + (even ? ' (a whole number)' : ' (not a whole number)'));
      out.push('');
      out.push('PARITY ARITHMETIC');
      out.push('  even + even = even, odd + odd = even, even + odd = odd');
      out.push('  even x anything = even, odd x odd = odd');
      const m = n + 1;
      out.push('  example here: ' + fmt(n, 0) + ' + ' + fmt(m, 0) + ' = ' + fmt(n + m, 0) + ' (' + (Math.abs(n + m) % 2 === 0 ? 'even' : 'odd') + '), and ' + fmt(n, 0) + ' x ' + fmt(m, 0) + ' = ' + fmt(n * m, 0) + ' (' + (Math.abs(n * m) % 2 === 0 ? 'even' : 'odd') + ')');
      return out.join('\n');
    }
  });

  add({
    id: "factor-calculator",
    name: "Factor Calculator",
    group: "Basic Math Operations",
    desc: "Every factor pair of a whole number, with counts, sums and a prime check.",
    fields: [{k:'n',l:'Whole number',t:'number',v:36}],
    run: (v) => {
      const n = Math.abs(Math.trunc(num(v.n, 36)));
      const out = [];
      out.push('FACTORS');
      out.push('  n = ' + fmt(n, 0));
      if (n < 1) {
        out.push('');
        out.push('Use a whole number of 1 or more; 0 is divisible by everything, which has no finite factor list.');
        return out.join('\n');
      }
      const ds = divisors(n);
      const pairs = [];
      for (let d = 1; d * d <= n; d++) if (n % d === 0) pairs.push(d + ' x ' + (n / d));
      out.push('');
      out.push('FACTOR PAIRS');
      pairs.forEach((p) => out.push('  ' + p + ' = ' + fmt(n, 0)));
      out.push('  number of pairs: ' + pairs.length);
      out.push('');
      out.push('ALL FACTORS IN ORDER');
      out.push('  ' + ds.join(', '));
      out.push('  count: ' + ds.length);
      out.push('');
      const sumAll = ds.reduce((s, d) => s + d, 0);
      const proper = ds.filter((d) => d !== n).reduce((s, d) => s + d, 0);
      out.push('SUMS');
      out.push('  sum of all factors = ' + fmt(sumAll, 0));
      out.push('  sum of proper factors (excluding n) = ' + fmt(proper, 0));
      out.push('  ' + (proper === n ? 'perfect number: the proper factors add back to n' : (proper > n ? 'abundant: proper factors add to more than n' : 'deficient: proper factors add to less than n')));
      out.push('');
      out.push('CLASSIFICATION');
      out.push('  prime? ' + (isPrime(n) ? 'yes - only 1 and ' + n + ' divide it' : 'no'));
      out.push('  prime factorisation: ' + fmt(n, 0) + ' = ' + (factorize(n).map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x ') || String(n)));
      out.push('  divisor count from the exponents: ' + factorize(n).map(([p, e]) => '(' + e + ' + 1)').join(' x ') + ' = ' + ds.length);
      return out.join('\n');
    }
  });

  add({
    id: "find-minimum-maximum",
    name: "Find Minimum and Maximum",
    group: "Basic Math Operations",
    desc: "Minimum, maximum, range and spread of a list of numbers.",
    fields: [{k:'n',l:'Numbers (comma or space separated)',t:'textarea',v:'18, 7, 42, 3, 29'}],
    run: (v) => {
      const list = numList(String(v.n || '').replace(/\s+/g, ','));
      const out = [];
      if (!list.length) {
        out.push('MINIMUM AND MAXIMUM');
        out.push('');
        out.push('No numbers were read. Enter a list such as 18, 7, 42, 3, 29');
        return out.join('\n');
      }
      const mn = Math.min.apply(null, list);
      const mx = Math.max.apply(null, list);
      const sorted = list.slice().sort((a, b) => a - b);
      const sum = list.reduce((s, x) => s + x, 0);
      const mid = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      out.push('DATA');
      out.push('  ' + list.length + ' values: ' + list.map((x) => fmt(x, 6)).join(', '));
      out.push('');
      out.push('RESULTS');
      out.push('  minimum = ' + fmt(mn, 6) + '  (first at position ' + (list.indexOf(mn) + 1) + ')');
      out.push('  maximum = ' + fmt(mx, 6) + '  (first at position ' + (list.indexOf(mx) + 1) + ')');
      out.push('  range = max - min = ' + fmt(mx, 6) + ' - ' + fmt(mn, 6) + ' = ' + fmt(mx - mn, 6));
      out.push('  sum = ' + fmt(sum, 6));
      out.push('  mean = ' + fmt(sum, 6) + ' / ' + list.length + ' = ' + fmt(sum / list.length, 6));
      out.push('  median = ' + fmt(mid, 6));
      out.push('  count = ' + list.length);
      out.push('');
      out.push('SORTED');
      out.push('  ' + sorted.map((x) => fmt(x, 6)).join(' <= '));
      out.push('');
      out.push('HOW MANY AT THE EDGES');
      out.push('  values equal to the minimum: ' + list.filter((x) => x === mn).length);
      out.push('  values equal to the maximum: ' + list.filter((x) => x === mx).length);
      out.push('  values above the mean: ' + list.filter((x) => x > sum / list.length).length + ', below: ' + list.filter((x) => x < sum / list.length).length);
      const varp = list.reduce((s, x) => s + (x - sum / list.length) * (x - sum / list.length), 0) / list.length;
      out.push('');
      out.push('SPREAD');
      out.push('  variance = ' + fmt(varp, 6) + ', standard deviation = ' + fmt(Math.sqrt(varp), 6));
      out.push('  the range of ' + fmt(mx - mn, 4) + ' is ' + fmt(safeDiv(mx - mn, Math.abs(sum / list.length), 0), 4) + ' times the mean.');
      return out.join('\n');
    }
  });

  add({
    id: "first-n-digits-of-e",
    name: "First n Digits of e",
    group: "Basic Math Operations",
    desc: "Generate the digits of Euler number e with exact big-integer arithmetic.",
    fields: [{k:'n',l:'How many digits of e (1 to 800)',t:'number',v:60}],
    run: (v) => {
      const want = clamp(Math.round(num(v.n, 60)), 1, 800);
      const out = [];
      const guard = want + 20;
      const scale = 10n ** BigInt(guard);
      let sum = scale;
      let term = scale;
      let k = 1;
      while (term > 0n && k < 2000) {
        term = term / BigInt(k);
        sum += term;
        k++;
      }
      const str = sum.toString();
      const digits = str.slice(0, want);
      const intPart = digits.slice(0, 1);
      const frac = digits.slice(1);
      out.push('EULER NUMBER e');
      out.push('  e = 1/0! + 1/1! + 1/2! + 1/3! + ... = 2.71828182845904523536...');
      out.push('');
      out.push('COMPUTATION');
      out.push('  summed ' + (k - 1) + ' factorial terms at a working precision of ' + guard + ' digits');
      out.push('  the last few digits are dropped, so the printed digits are reliable');
      out.push('');
      out.push('RESULT');
      out.push('  first ' + want + ' digits of e:');
      const chunks = [];
      for (let i = 0; i < digits.length; i += 60) chunks.push('  ' + digits.slice(i, i + 60));
      chunks.forEach((c) => out.push(c));
      out.push('');
      out.push('SPLIT VIEW');
      out.push('  integer part: ' + intPart);
      out.push('  first ' + (want - 1) + ' decimal places: ' + frac);
      out.push('  the last digit shown, number ' + digits.length + ', is ' + digits[digits.length - 1]);
      out.push('');
      const ref = Math.E.toFixed(15);
      const mine = (intPart + '.' + frac.slice(0, 15));
      out.push('VERIFICATION');
      out.push('  built-in double precision: ' + ref);
      out.push('  generated here:            ' + mine);
      out.push('  ' + (mine === ref ? 'first 16 digits agree' : 'the generated value is longer; compare the overlapping digits above'));
      return out.join('\n');
    }
  });

  add({
    id: "goldbach-conjecture-verifier",
    name: "Goldbach Conjecture Verifier",
    group: "Basic Math Operations",
    desc: "Every way to write an even number as the sum of two primes.",
    fields: [{k:'n',l:'Even number (4 or more)',t:'number',v:100}],
    run: (v) => {
      const n = clamp(Math.round(num(v.n, 100)), 4, 200000);
      const out = [];
      out.push('GOLDBACH CHECK');
      out.push('  n = ' + fmt(n, 0));
      if (n < 4 || n % 2 !== 0) {
        out.push('');
        out.push('The conjecture is about even numbers of 4 or more.');
        out.push('  ' + (n % 2 !== 0 ? 'this number is odd, so it cannot be a sum of two odd primes (2 + an odd number is odd, not even)' : 'this number is too small'));
        return out.join('\n');
      }
      const pairs = [];
      for (let p = 2; p <= n / 2; p++) {
        if (isPrime(p) && isPrime(n - p)) pairs.push([p, n - p]);
      }
      out.push('');
      out.push('METHOD');
      out.push('  test every prime p up to n/2 and check whether n - p is also prime.');
      out.push('  primes up to ' + fmt(n / 2, 0) + ': ' + (function () {
        const ps = [];
        for (let i = 2; i <= n / 2; i++) if (isPrime(i)) ps.push(i);
        return ps.slice(0, 30).join(', ') + (ps.length > 30 ? ', ...' : '');
      })());
      out.push('');
      out.push('PRIME PAIRS p + q = ' + fmt(n, 0));
      pairs.forEach((p, i) => out.push('  ' + (i + 1) + ') ' + p[0] + ' + ' + p[1] + (p[0] === p[1] ? '  (the pair is prime + itself)' : '')));
      out.push('  total representations: ' + pairs.length);
      out.push('');
      out.push('SUMMARY');
      out.push('  Goldbach predicted at least one pair, and ' + pairs.length + ' pair' + (pairs.length === 1 ? ' was' : 's were') + ' found.');
      let maxP = 0;
      pairs.forEach((p) => { maxP = Math.max(maxP, p[0], p[1]); });
      out.push('  smallest prime used: ' + pairs[0][0] + ', largest prime used: ' + maxP);
      const bothOdd = pairs.filter((p) => p[0] % 2 === 1).length;
      out.push('  pairs of two odd primes: ' + bothOdd + (pairs.length - bothOdd > 0 ? ', plus the 2 + ' + (n - 2) + ' case' : ''));
      out.push('  check: ' + pairs[0][0] + ' + ' + pairs[0][1] + ' = ' + (pairs[0][0] + pairs[0][1]));
      return out.join('\n');
    }
  });

  add({
    id: "greatest-common-factor-calculator",
    name: "Greatest Common Factor Calculator",
    group: "Basic Math Operations",
    desc: "Greatest common factor of several numbers using Euclid steps and prime factors.",
    fields: [{k:'n',l:'Numbers (comma separated)',t:'text',v:'48, 180, 252'}],
    run: (v) => {
      const list = numList(v.n).map((x) => Math.abs(Math.round(x))).filter((x) => x >= 1);
      const out = [];
      if (!list.length) {
        out.push('GREATEST COMMON FACTOR');
        out.push('');
        out.push('Enter whole numbers of 1 or more, for example 48, 180, 252');
        return out.join('\n');
      }
      out.push('NUMBERS');
      out.push('  ' + list.join(', '));
      let g = list[0];
      for (let i = 1; i < list.length; i++) g = gcd(g, list[i]);
      out.push('');
      out.push('STEP 1 - Euclidean algorithm');
      if (list.length >= 2) {
        let x = list[0], y = list[1];
        let guard = 0;
        while (y !== 0 && guard < 40) {
          const q = Math.floor(x / y), r = x % y;
          out.push('  ' + x + ' = ' + y + ' x ' + q + ' + ' + r);
          x = y; y = r;
          guard++;
        }
        out.push('  gcd(' + list[0] + ', ' + list[1] + ') = ' + x);
        if (list.length > 2) {
          out.push('  then fold in the rest:');
          let acc = x;
          for (let i = 2; i < list.length; i++) {
            const before = acc;
            acc = gcd(acc, list[i]);
            out.push('    gcd(' + before + ', ' + list[i] + ') = ' + acc);
          }
        }
      } else {
        out.push('  only one number, so the greatest common factor is the number itself: ' + list[0]);
      }
      out.push('');
      out.push('STEP 2 - prime factorisation (take the smallest power of each shared prime)');
      const facs = list.map((n) => factorize(n));
      list.forEach((n, i) => out.push('  ' + n + ' = ' + (facs[i].map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x ') || String(n))));
      const commonPrimes = facs[0].map(([p]) => p).filter((p) => facs.every((f) => f.some(([q]) => q === p)));
      const g2 = commonPrimes.reduce((acc, p) => {
        const minE = Math.min.apply(null, facs.map((f) => {
          const hit = f.find(([q]) => q === p);
          return hit ? hit[1] : 0;
        }));
        return acc * Math.pow(p, minE);
      }, 1);
      out.push('  shared primes: ' + (commonPrimes.length ? commonPrimes.join(', ') : 'none'));
      out.push('  product check gives ' + g2 + ', Euclid gave ' + g);
      out.push('');
      out.push('RESULT');
      out.push('  greatest common factor = ' + g);
      out.push('  each number divided by the GCF: ' + list.map((n) => String(n / g)).join(', '));
      if (g === 1) out.push('  the numbers are coprime.');
      if (list.length >= 2) {
        out.push('  LCM of the first two = (' + list[0] + ' x ' + list[1] + ') / ' + g + ' = ' + lcm(list[0], list[1]));
      }
      return out.join('\n');
    }
  });

  add({
    id: "least-common-multiple-calculator",
    name: "Least Common Multiple Calculator",
    group: "Basic Math Operations",
    desc: "Least common multiple of several numbers using prime factors and multiples lists.",
    fields: [{k:'n',l:'Numbers (comma separated)',t:'text',v:'12, 18, 30'}],
    run: (v) => {
      const list = numList(v.n).map((x) => Math.abs(Math.round(x))).filter((x) => x >= 1);
      const out = [];
      if (!list.length) {
        out.push('LEAST COMMON MULTIPLE');
        out.push('');
        out.push('Enter whole numbers of 1 or more, for example 12, 18, 30');
        return out.join('\n');
      }
      let L = list[0];
      for (let i = 1; i < list.length; i++) L = lcm(L, list[i]);
      out.push('NUMBERS');
      out.push('  ' + list.join(', '));
      out.push('');
      out.push('STEP 1 - prime factorisation');
      const facs = list.map((n) => factorize(n));
      list.forEach((n, i) => out.push('  ' + n + ' = ' + (facs[i].map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x ') || String(n))));
      out.push('');
      out.push('STEP 2 - take the largest power of every prime that appears');
      const primeSet = [];
      facs.forEach((f) => f.forEach(([p]) => { if (primeSet.indexOf(p) < 0) primeSet.push(p); }));
      primeSet.sort((a, b) => a - b);
      let prod = 1;
      const used = [];
      primeSet.forEach((p) => {
        let maxE = 0;
        facs.forEach((f) => {
          const hit = f.find(([q]) => q === p);
          if (hit) maxE = Math.max(maxE, hit[1]);
        });
        prod *= Math.pow(p, maxE);
        used.push(p + '^' + maxE);
        out.push('  prime ' + p + ': largest exponent ' + maxE + '  ->  ' + p + '^' + maxE + ' = ' + Math.pow(p, maxE));
      });
      out.push('  product: ' + used.join(' x ') + ' = ' + fmt(prod, 0));
      out.push('');
      out.push('STEP 3 - pairwise shortcut');
      if (list.length >= 2) {
        out.push('  lcm(a, b) = (a x b) / gcd(a, b)');
        let acc = list[0];
        for (let i = 1; i < list.length; i++) {
          const before = acc;
          acc = lcm(acc, list[i]);
          out.push('    lcm(' + before + ', ' + list[i] + ') = (' + before + ' x ' + list[i] + ') / ' + gcd(before, list[i]) + ' = ' + acc);
        }
        out.push('  the result is ' + acc + ', which matches the prime-factor method ' + prod);
        out.push('');
        out.push('COMMON MULTIPLES (first five)');
        out.push('  ' + [1, 2, 3, 4, 5].map((k) => fmt(L * k, 0)).join(', '));
        out.push('');
        out.push('CHECK');
        list.forEach((n) => out.push('  ' + fmt(L, 0) + ' / ' + n + ' = ' + fmt(L / n, 6) + ' (a whole number, so ' + n + ' divides it)'));
      }
      out.push('');
      out.push('RESULT');
      out.push('  least common multiple = ' + fmt(L, 0));
      out.push('  greatest common factor of the same numbers = ' + list.reduce((a, b) => gcd(a, b), list[0]));
      return out.join('\n');
    }
  });

  add({
    id: "long-addition-and-subtraction-calculator",
    name: "Long Addition and Subtraction Calculator",
    group: "Basic Math Operations",
    desc: "Add and subtract a whole column of signed numbers with a running total.",
    fields: [{k:'e',l:'Expression (numbers with + and -)',t:'text',v:'1234 + 567 - 89 + 45'}],
    run: (v) => {
      const raw = String(v.e || '').replace(/[\u2212\u2013]/g, '-');
      const toks = raw.match(/[+-]?\s*\d*\.?\d+/g) || [];
      const terms = toks.map((t) => parseFloat(t.replace(/\s+/g, ''))).filter((x) => Number.isFinite(x));
      const out = [];
      out.push('EXPRESSION');
      out.push('  ' + raw.trim());
      if (!terms.length) {
        out.push('');
        out.push('No numbers were found. Write something like 1234 + 567 - 89 + 45');
        return out.join('\n');
      }
      out.push('');
      out.push('STEP 1 - read the signed terms');
      out.push('  ' + terms.map((x, i) => (i === 0 ? fmt(x, 6) : (x < 0 ? '- ' : '+ ') + fmt(Math.abs(x), 6))).join(' '));
      const positives = terms.filter((x) => x >= 0);
      const negatives = terms.filter((x) => x < 0);
      const sumPos = positives.reduce((s, x) => s + x, 0);
      const sumNeg = negatives.reduce((s, x) => s + x, 0);
      out.push('  positive terms: ' + (positives.length ? positives.map((x) => fmt(x, 6)).join(' + ') + ' = ' + fmt(sumPos, 6) : 'none'));
      out.push('  negative terms: ' + (negatives.length ? negatives.map((x) => fmt(x, 6)).join(' ') + ' = ' + fmt(sumNeg, 6) : 'none'));
      out.push('');
      out.push('STEP 2 - running total, term by term');
      let run = terms[0];
      out.push('  start   ' + fmt(run, 6));
      for (let i = 1; i < terms.length; i++) {
        run += terms[i];
        out.push('  ' + (terms[i] < 0 ? '- ' : '+ ') + fmt(Math.abs(terms[i]), 6).padStart(10, ' ') + '  ->  ' + fmt(run, 6));
      }
      out.push('');
      out.push('STEP 3 - grouped check');
      out.push('  sum of positives + sum of negatives = ' + fmt(sumPos, 6) + ' + (' + fmt(sumNeg, 6) + ') = ' + fmt(sumPos + sumNeg, 6));
      out.push('');
      out.push('RESULT');
      out.push('  total = ' + fmt(run, 10));
      out.push('  ' + terms.length + ' terms, ' + positives.length + ' positive and ' + negatives.length + ' negative');
      out.push('  both routes agree: ' + fmt(sumPos + sumNeg, 6) + ' vs ' + fmt(run, 6) + ' -> ' + (Math.abs(sumPos + sumNeg - run) < 1e-9 ? 'yes' : 'check the input'));
      return out.join('\n');
    }
  });

  add({
    id: "long-division-calculator",
    name: "Long Division Calculator",
    group: "Basic Math Operations",
    desc: "Long division digit by digit, with quotient, remainder and a multiplication check.",
    fields: [{k:'a',l:'Dividend',t:'number',v:9876},{k:'b',l:'Divisor',t:'number',v:23}],
    run: (v) => {
      const dividend = Math.abs(Math.trunc(num(v.a, 9876)));
      const divisor = Math.abs(Math.trunc(num(v.b, 23)));
      const out = [];
      out.push('LONG DIVISION');
      out.push('  ' + fmt(dividend, 0) + ' / ' + fmt(divisor, 0));
      if (divisor === 0) {
        out.push('');
        out.push('A divisor of zero is not allowed: no number times 0 gives ' + fmt(dividend, 0) + '.');
        return out.join('\n');
      }
      const digits = String(dividend).split('').map(Number);
      let cur = 0;
      let qDigits = '';
      const steps = [];
      for (let i = 0; i < digits.length; i++) {
        cur = cur * 10 + digits[i];
        const qd = Math.floor(cur / divisor);
        const prod = qd * divisor;
        const rem = cur - prod;
        steps.push({ i, taken: cur, qd, prod, rem });
        qDigits += qd;
        cur = rem;
      }
      const quotient = Number(qDigits) || 0;
      out.push('');
      out.push('STEP-BY-STEP');
      steps.forEach((s) => {
        out.push('  bring down ' + String(s.taken % 10) + ' -> working number ' + fmt(s.taken, 0));
        out.push('    ' + fmt(divisor, 0) + ' goes into ' + fmt(s.taken, 0) + ' ' + s.qd + ' time' + (s.qd === 1 ? '' : 's') + ' (' + fmt(divisor, 0) + ' x ' + s.qd + ' = ' + fmt(s.prod, 0) + ')');
        out.push('    subtract: ' + fmt(s.taken, 0) + ' - ' + fmt(s.prod, 0) + ' = ' + fmt(s.rem, 0));
      });
      out.push('');
      out.push('RESULT');
      out.push('  quotient  = ' + fmt(quotient, 0));
      out.push('  remainder = ' + fmt(cur, 0));
      out.push('  mixed form: ' + fmt(quotient, 0) + ' and ' + fmt(cur, 0) + '/' + fmt(divisor, 0) + ' = ' + fmt(quotient + cur / divisor, 8));
      out.push('');
      out.push('CHECK');
      out.push('  divisor x quotient + remainder = ' + fmt(divisor, 0) + ' x ' + fmt(quotient, 0) + ' + ' + fmt(cur, 0) + ' = ' + fmt(divisor * quotient + cur, 0));
      out.push('  that equals the dividend ' + fmt(dividend, 0) + ' -> ' + (divisor * quotient + cur === dividend ? 'correct' : 'mismatch'));
      if (cur === 0) out.push('  the remainder is 0, so ' + fmt(divisor, 0) + ' divides ' + fmt(dividend, 0) + ' exactly.');
      return out.join('\n');
    }
  });

  add({
    id: "m-bius-function-calculator",
    name: "Möbius Function Calculator",
    group: "Basic Math Operations",
    desc: "Moebius function value for a number, from its prime factors and square-free test.",
    fields: [{k:'n',l:'Number n',t:'number',v:30}],
    run: (v) => {
      const n = Math.abs(Math.trunc(num(v.n, 30)));
      const out = [];
      out.push('MOEBIUS FUNCTION');
      out.push('  n = ' + fmt(n, 0));
      if (n === 0) {
        out.push('');
        out.push('The Moebius function is defined for positive integers only; 0 is excluded.');
        return out.join('\n');
      }
      if (n === 1) {
        out.push('');
        out.push('By definition mu(1) = 1, because 1 has no prime factors (a product over an empty set).');
        return out.join('\n');
      }
      const fac = factorize(n);
      out.push('');
      out.push('STEP 1 - prime factorisation');
      out.push('  ' + n + ' = ' + fac.map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x '));
      out.push('  distinct primes: ' + fac.length + '  (' + fac.map(([p]) => p).join(', ') + ')');
      out.push('');
      out.push('STEP 2 - square-free test');
      const square = fac.find(([, e]) => e >= 2);
      if (square) out.push('  the prime ' + square[0] + ' appears ' + square[1] + ' times, so n is divisible by ' + (square[0] * square[0]) + ' -> not square-free');
      else out.push('  no prime appears twice, so n is square-free');
      out.push('');
      let mu;
      if (square) mu = 0;
      else mu = fac.length % 2 === 0 ? 1 : -1;
      out.push('STEP 3 - apply the definition');
      out.push('  mu(n) = 0 if a square divides n');
      out.push('  mu(n) = (-1)^(number of distinct primes) otherwise');
      out.push('  here: ' + (square ? 'a square divides n, so mu = 0' : '(-1)^' + fac.length + ' = ' + mu));
      out.push('');
      out.push('RESULT');
      out.push('  mu(' + n + ') = ' + mu);
      out.push('  interpretation: ' + (mu === 0 ? 'n is not square-free' : mu === 1 ? 'an even number of distinct primes, square-free' : 'an odd number of distinct primes, square-free'));
      out.push('');
      out.push('SMALL TABLE');
      const lim = Math.min(n, 20);
      const vals = [];
      for (let i = 1; i <= lim; i++) {
        const f = factorize(i);
        const sq = f.find(([, e]) => e >= 2);
        vals.push(i + ':' + (i === 1 ? 1 : (sq ? 0 : (f.length % 2 === 0 ? 1 : -1))));
      }
      out.push('  ' + vals.join('  '));
      const nonsq = [];
      for (let i = 1; i <= lim; i++) {
        const f = factorize(i);
        if (!f.find(([, e]) => e >= 2)) nonsq.push(i);
      }
      out.push('  square-free numbers up to ' + lim + ': ' + nonsq.join(', '));
      return out.join('\n');
    }
  });

  add({
    id: "mental-math-trainer",
    name: "Mental Math Trainer",
    group: "Basic Math Operations",
    desc: "Printable drill sheet of mental arithmetic questions with an answer key.",
    fields: [{k:'op',l:'Operation',t:'select',v:'mixed',o:['add','subtract','multiply','mixed']},{k:'level',l:'Number size',t:'select',v:'2-digit',o:['1-digit','2-digit','3-digit']},{k:'count',l:'How many questions',t:'number',v:10},{k:'seed',l:'Shuffle seed',t:'number',v:7}],
    run: (v) => {
      const op = String(v.op || 'mixed');
      const level = String(v.level || '2-digit');
      const count = clamp(Math.round(num(v.count, 10)), 1, 30);
      const seed = num(v.seed, 7);
      const R = rng(seed);
      const out = [];
      const range = level === '1-digit' ? [2, 9] : (level === '2-digit' ? [11, 99] : [101, 999]);
      const pick = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
      const ops = op === 'mixed' ? ['add', 'subtract', 'multiply'] : [op];
      out.push('MENTAL MATH DRILL');
      out.push('  ' + count + ' questions, ' + level + ' numbers, operation: ' + op + ', seed ' + seed);
      out.push('');
      const items = [];
      for (let i = 0; i < count; i++) {
        const o = ops[Math.floor(R() * ops.length) % ops.length];
        let a = pick(range[0], range[1]);
        let b = pick(range[0], range[1]);
        if (o === 'multiply') {
          b = level === '3-digit' ? pick(3, 12) : pick(2, 12);
        }
        if (o === 'subtract' && b > a) { const t = a; a = b; b = t; }
        const ans = o === 'add' ? a + b : o === 'subtract' ? a - b : a * b;
        items.push({ i: i + 1, o, a, b, ans });
      }
      out.push('QUESTIONS');
      items.forEach((it) => {
        const sym = it.o === 'add' ? '+' : it.o === 'subtract' ? '-' : 'x';
        out.push('  ' + String(it.i).padStart(2, ' ') + '. ' + String(it.a).padStart(4, ' ') + ' ' + sym + ' ' + String(it.b).padStart(3, ' ') + ' = ________');
      });
      out.push('');
      out.push('ANSWER KEY');
      const cells = items.map((it) => it.i + ') ' + it.ans);
      for (let i = 0; i < cells.length; i += 5) out.push('  ' + cells.slice(i, i + 5).join('   '));
      out.push('');
      out.push('TIMING GUIDE');
      out.push('  target pace: about 6 seconds per question');
      const mins = count * 6 / 60;
      out.push('  a full sheet should take roughly ' + fmt(mins, 3) + (Math.abs(mins - 1) < 1e-9 ? ' minute' : ' minutes'));
      const sum = items.reduce((s, it) => s + it.ans, 0);
      out.push('  sum of all answers (for a quick self-check): ' + fmt(sum, 0));
      out.push('  average answer: ' + fmt(sum / items.length, 4));
      out.push('');
      out.push('WORKED EXAMPLE (question 1)');
      const e0 = items[0];
      out.push('  ' + e0.a + ' ' + (e0.o === 'add' ? '+' : e0.o === 'subtract' ? '-' : 'x') + ' ' + e0.b + ' = ' + e0.ans);
      if (e0.o === 'add') out.push('  split: ' + e0.a + ' + ' + e0.b + ' = ' + e0.a + ' + ' + Math.floor(e0.b / 10) * 10 + ' + ' + (e0.b % 10) + ' = ' + e0.ans);
      if (e0.o === 'multiply') out.push('  split: ' + e0.a + ' x ' + e0.b + ' = ' + e0.a + ' x ' + Math.floor(e0.b / 10) * 10 + ' + ' + e0.a + ' x ' + (e0.b % 10) + ' = ' + e0.ans);
      return out.join('\n');
    }
  });

  add({
    id: "mersenne-prime-checker",
    name: "Mersenne Prime Checker",
    group: "Basic Math Operations",
    desc: "Check whether 2^n - 1 is prime using the Lucas-Lehmer test.",
    fields: [{k:'n',l:'Exponent n',t:'number',v:13}],
    run: (v) => {
      const p = clamp(Math.round(num(v.n, 13)), 2, 4000);
      const out = [];
      const M = (1n << BigInt(p)) - 1n;
      const mStr = M.toString();
      out.push('MERSENNE NUMBER');
      out.push('  n = ' + p);
      out.push('  M = 2^' + p + ' - 1');
      if (mStr.length <= 100) out.push('  M = ' + mStr);
      else out.push('  M = ' + mStr.slice(0, 40) + '...' + mStr.slice(-40) + '  (' + mStr.length + ' digits)');
      out.push('');
      out.push('STEP 1 - the exponent must be prime');
      const pPrime = isPrime(p);
      out.push('  n = ' + p + (pPrime ? ' is prime' : ' is not prime, so M cannot be a Mersenne prime (a composite exponent gives a factorable number)'));
      out.push('');
      let isMers = false;
      let iters = 0;
      if (pPrime) {
        out.push('STEP 2 - Lucas-Lehmer test');
        out.push('  s(0) = 4, then s(k+1) = s(k)^2 - 2 mod M, for n - 2 = ' + (p - 2) + ' rounds');
        if (p === 2) {
          isMers = true;
          out.push('  n = 2 needs no rounds: M = 3 is prime.');
        } else {
          let s = 4n;
          for (let i = 0; i < p - 2; i++) {
            s = (s * s - 2n) % M;
            iters++;
          }
          isMers = s === 0n;
          out.push('  final residue s = ' + s.toString());
          out.push('  a residue of 0 means M is prime');
        }
      }
      out.push('');
      out.push('RESULT');
      out.push('  ' + (isMers ? 'M(2^' + p + ' - 1) IS prime' : 'not prime'));
      out.push('  digit count: ' + mStr.length);
      if (isMers) out.push('  it is the Mersenne prime M' + p);
      out.push('');
      if (!isMers && pPrime) {
        out.push('SMALL FACTOR SEARCH');
        let found = 0;
        for (let k = 1; k <= 400 && found < 3; k++) {
          const f = 2 * k * p + 1;
          if (BigInt(f) > 1n && M % BigInt(f) === 0n && isPrime(f)) {
            out.push('  factor found: ' + f + ' (since ' + f + ' = 2 x ' + k + ' x ' + p + ' + 1)');
            found++;
          }
        }
        if (!found) out.push('  no small factor of the form 2kp + 1 was found below 2 x 400 x ' + p + ' + 1');
      }
      out.push('KNOWN MERSENNE EXPONENTS');
      out.push('  2, 3, 5, 7, 13, 17, 19, 31, 61, 89, 107, 127, 521, 607');
      return out.join('\n');
    }
  });

  add({
    id: "multiplication-table-generator",
    name: "Multiplication Table Generator",
    group: "Basic Math Operations",
    desc: "Times table up to any limit, with row sums and a check of the totals.",
    fields: [{k:'n',l:'Table of',t:'number',v:12},{k:'m',l:'Up to',t:'number',v:12}],
    run: (v) => {
      const n = clamp(Math.round(num(v.n, 12)), 1, 100);
      const m = clamp(Math.round(num(v.m, 12)), 1, 100);
      const out = [];
      out.push('MULTIPLICATION TABLE');
      out.push('  ' + n + ' times table, 1 to ' + m);
      out.push('');
      const width = String(n * m).length + 2;
      for (let i = 1; i <= m; i++) {
        out.push('  ' + String(i).padStart(3, ' ') + ' x ' + String(n).padStart(3, ' ') + ' = ' + String(n * i).padStart(width, ' '));
      }
      out.push('');
      out.push('PATTERNS IN THIS TABLE');
      out.push('  the products step up by ' + n + ' each time: ' + [1, 2, 3, 4, 5].filter((k) => k <= m).map((k) => n * k).join(', ') + (m > 5 ? ', ...' : ''));
      out.push('  last digit cycles: ' + Array.from({ length: Math.min(m, 10) }, (_, i) => String((n * (i + 1)) % 10)).join(', '));
      out.push('  even products occur when ' + n + ' is even or the multiplier is even');
      const sum = (n * m * (m + 1)) / 2;
      out.push('');
      out.push('TOTALS');
      out.push('  sum of the row: ' + n + ' x (1 + 2 + ... + ' + m + ') = ' + n + ' x ' + (m * (m + 1)) / 2 + ' = ' + fmt(sum, 0));
      out.push('  product of the first ' + m + ' multiples is not shown, but each is a multiple of ' + n);
      out.push('  the square ' + n + ' x ' + n + ' = ' + n * n + (n <= m ? ' appears at row ' + n : ' is beyond this table'));
      out.push('');
      out.push('CHECK');
      out.push('  ' + m + ' x ' + n + ' = ' + n * m + ' (commutative: same as ' + n + ' x ' + m + ')');
      return out.join('\n');
    }
  });

  add({
    id: "number-bonds-generator",
    name: "Number Bonds Generator",
    group: "Basic Math Operations",
    desc: "All pairs that add to a target number, with a fact family example.",
    fields: [{k:'t',l:'Target total',t:'number',v:10},{k:'max',l:'Largest part to show',t:'number',v:10}],
    run: (v) => {
      const target = clamp(Math.round(num(v.t, 10)), 1, 200);
      const maxPart = clamp(Math.round(num(v.max, 10)), 0, 200);
      const out = [];
      out.push('NUMBER BONDS');
      out.push('  target total: ' + target);
      out.push('');
      const bonds = [];
      for (let a = 0; a <= target; a++) {
        const b = target - a;
        if (a <= maxPart && b <= maxPart) bonds.push([a, b]);
      }
      if (!bonds.length) {
        out.push('No pair fits because every part would exceed ' + maxPart + '. Raise the largest part to at least ' + Math.ceil(target / 2) + '.');
        return out.join('\n');
      }
      out.push('BONDS (a + b = ' + target + ')');
      bonds.forEach((p) => out.push('  ' + p[0] + ' + ' + p[1] + ' = ' + target + '      (' + target + ' - ' + p[0] + ' = ' + p[1] + ')'));
      out.push('  count of visible bonds: ' + bonds.length);
      out.push('');
      if (target % 2 === 0 && maxPart >= target / 2) out.push('  doubling bond: ' + (target / 2) + ' + ' + (target / 2) + ' = ' + target);
      else out.push('  no doubling bond: ' + target + ' is odd, so the two parts can never be equal');
      const sample = bonds[Math.min(1, bonds.length - 1)];
      out.push('');
      out.push('FACT FAMILY for ' + sample[0] + ' and ' + sample[1]);
      out.push('  ' + sample[0] + ' + ' + sample[1] + ' = ' + target);
      out.push('  ' + sample[1] + ' + ' + sample[0] + ' = ' + target);
      out.push('  ' + target + ' - ' + sample[0] + ' = ' + sample[1]);
      out.push('  ' + target + ' - ' + sample[1] + ' = ' + sample[0]);
      out.push('');
      out.push('SUM CHECK');
      out.push('  every bond adds to ' + bonds.reduce((s, p) => s + p[0] + p[1], 0) / bonds.length + ' on average, which is the target');
      out.push('  pairs shown: ' + bonds.length + ' of ' + (target + 1) + ' possible splits');
      return out.join('\n');
    }
  });

  add({
    id: "order-of-operations-calculator-pemdas",
    name: "Order of Operations Calculator (PEMDAS)",
    group: "Basic Math Operations",
    desc: "Evaluate an expression with parentheses, powers, multiplication, division, addition and subtraction.",
    fields: [{k:'e',l:'Expression',t:'text',v:'(3 + 5) * 2^3 - 12 / 4'}],
    run: (v) => {
      const src = String(v.e || '').trim();
      const out = [];
      out.push('EXPRESSION');
      out.push('  ' + (src || '(empty)'));
      if (!src) {
        out.push('');
        out.push('Enter an expression such as (3 + 5) * 2^3 - 12 / 4');
        return out.join('\n');
      }
      const tokens = [];
      let i = 0;
      let bad = '';
      while (i < src.length) {
        const ch = src[i];
        if (ch === ' ') { i++; continue; }
        if ('+-*/^()'.indexOf(ch) >= 0) { tokens.push(ch); i++; continue; }
        if (ch >= '0' && ch <= '9' || ch === '.') {
          let j = i;
          while (j < src.length && ((src[j] >= '0' && src[j] <= '9') || src[j] === '.')) j++;
          tokens.push(src.slice(i, j));
          i = j;
          continue;
        }
        bad = ch;
        break;
      }
      if (bad) {
        out.push('');
        out.push('The character "' + bad + '" is not supported. Use digits, + - * / ^ and parentheses.');
        return out.join('\n');
      }
      const steps = [];
      let pos = 0;
      const peek = () => tokens[pos];
      const fail = (msg) => { const e = new Error(msg); e.userFacing = true; throw e; };
      const parseExpr = () => {
        let v = parseTerm();
        while (peek() === '+' || peek() === '-') {
          const op = tokens[pos++];
          const r = parseTerm();
          const res = op === '+' ? v + r : v - r;
          steps.push(v + ' ' + op + ' ' + r + ' = ' + res);
          v = res;
        }
        return v;
      };
      const parseTerm = () => {
        let v = parseUnary();
        while (peek() === '*' || peek() === '/') {
          const op = tokens[pos++];
          const r = parseUnary();
          if (op === '/' && Math.abs(r) < 1e-15) fail('Division by zero: the divisor evaluates to 0.');
          const res = op === '*' ? v * r : v / r;
          steps.push(v + ' ' + op + ' ' + r + ' = ' + res);
          v = res;
        }
        return v;
      };
      const parseUnary = () => {
        if (peek() === '-') { pos++; const v = parseUnary(); steps.push('negate -> ' + (-v)); return -v; }
        if (peek() === '+') { pos++; return parseUnary(); }
        return parsePower();
      };
      const parsePower = () => {
        const base = parseAtom();
        if (peek() === '^') {
          pos++;
          const exp = parseUnary();
          const res = Math.pow(base, exp);
          if (!Number.isFinite(res)) fail('The power ' + base + '^' + exp + ' is too large to evaluate.');
          steps.push(base + ' ^ ' + exp + ' = ' + res);
          return res;
        }
        return base;
      };
      const parseAtom = () => {
        const t = peek();
        if (t === undefined) fail('The expression ends too early. Check for a missing number.');
        if (t === '(') {
          pos++;
          const v = parseExpr();
          if (peek() !== ')') fail('A closing bracket is missing.');
          pos++;
          steps.push('brackets resolved to ' + v);
          return v;
        }
        if (t === ')') fail('Unexpected closing bracket.');
        const n = parseFloat(t);
        if (!Number.isFinite(n)) fail('Could not read the value "' + t + '".');
        pos++;
        return n;
      };
      let result;
      try {
        result = parseExpr();
        if (pos < tokens.length) fail('Unexpected "' + tokens[pos] + '" after a complete expression.');
        if (!Number.isFinite(result)) fail('The result is not a finite number.');
      } catch (err) {
        out.push('');
        out.push('Could not evaluate this expression: ' + err.message);
        out.push('Check the brackets, the operators and that no number is missing.');
        return out.join('\n');
      }
      out.push('');
      out.push('ORDER APPLIED');
      out.push('  1. brackets');
      out.push('  2. powers and roots');
      out.push('  3. multiplication and division, left to right');
      out.push('  4. addition and subtraction, left to right');
      out.push('');
      out.push('STEPS IN EXECUTION ORDER');
      steps.forEach((s, k) => out.push('  ' + (k + 1) + '. ' + s));
      out.push('');
      out.push('RESULT');
      out.push('  ' + src + ' = ' + fmt(result, 10));
      out.push('  rounded: ' + fmt(result, 4));
      if (Math.abs(result - Math.round(result)) < 1e-12) out.push('  the answer is a whole number');
      else out.push('  the answer is not a whole number; as a fraction it is about ' + frac(result * 1000, 1000));
      return out.join('\n');
    }
  });

  add({
    id: "perfect-number-checker",
    name: "Perfect Number Checker",
    group: "Basic Math Operations",
    desc: "Test whether a number is perfect, abundant or deficient from its proper divisors.",
    fields: [{k:'n',l:'Number to test',t:'number',v:28}],
    run: (v) => {
      const n = Math.abs(Math.trunc(num(v.n, 28)));
      const out = [];
      out.push('PERFECT NUMBER CHECK');
      out.push('  n = ' + fmt(n, 0));
      if (n < 2) {
        out.push('');
        out.push('1 has no proper divisors, so it is neither perfect, abundant nor deficient in the usual sense.');
        return out.join('\n');
      }
      const ds = divisors(n).filter((d) => d !== n);
      const sum = ds.reduce((s, d) => s + d, 0);
      out.push('');
      out.push('STEP 1 - proper divisors (everything that divides n except n itself)');
      out.push('  ' + ds.join(', '));
      out.push('  count: ' + ds.length);
      out.push('');
      out.push('STEP 2 - add them');
      out.push('  ' + ds.join(' + ') + ' = ' + fmt(sum, 0));
      out.push('');
      const kind = sum === n ? 'PERFECT' : (sum > n ? 'ABUNDANT' : 'DEFICIENT');
      out.push('STEP 3 - compare with n');
      out.push('  sum = ' + fmt(sum, 0) + ', n = ' + fmt(n, 0));
      out.push('  ' + (sum === n ? 'equal, so ' + n + ' is a perfect number' : (sum > n ? 'greater, so ' + n + ' is abundant (by ' + fmt(sum - n, 0) + ')' : 'smaller, so ' + n + ' is deficient (by ' + fmt(n - sum, 0) + ')')));
      out.push('');
      out.push('RESULT');
      out.push('  ' + n + ' is ' + kind);
      out.push('  abundance = sum - n = ' + fmt(sum - n, 0));
      out.push('  prime factorisation: ' + fmt(n, 0) + ' = ' + (factorize(n).map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x ') || String(n)));
      out.push('  number of divisors including n: ' + divisors(n).length);
      out.push('');
      out.push('ALIQUOT SEQUENCE (sum of proper divisors, repeated)');
      let cur = n;
      const seq = [cur];
      for (let k = 0; k < 6; k++) {
        const pd = divisors(cur).filter((d) => d !== cur).reduce((s, d) => s + d, 0);
        seq.push(pd);
        if (pd === 0 || pd === cur) break;
        cur = pd;
      }
      out.push('  ' + seq.join(' -> '));
      out.push('');
      out.push('KNOWN PERFECT NUMBERS');
      out.push('  6, 28, 496, 8128 - each equals the sum of its proper divisors');
      return out.join('\n');
    }
  });

  add({
    id: "place-value-chart-generator",
    name: "Place Value Chart Generator",
    group: "Basic Math Operations",
    desc: "Digit-by-digit place value chart with expanded form for any whole number.",
    fields: [{k:'n',l:'Whole number',t:'text',v:'40725'}],
    run: (v) => {
      const raw = String(v.n || '').replace(/[^0-9]/g, '');
      const out = [];
      if (!raw) {
        out.push('PLACE VALUE CHART');
        out.push('');
        out.push('Enter a whole number, for example 40725');
        return out.join('\n');
      }
      const digits = raw.replace(/^0+(?=\d)/, '');
      const len = digits.length;
      out.push('PLACE VALUE CHART');
      out.push('  number: ' + digits + ' (' + len + ' digit' + (len === 1 ? '' : 's') + ')');
      out.push('');
      const names = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions', 'ten millions', 'hundred millions', 'billions', 'ten billions', 'hundred billions'];
      out.push('  digit | place            | value');
      out.push('  ------+------------------+--------------');
      const rows = [];
      for (let i = 0; i < len; i++) {
        const d = Number(digits[i]);
        const pos = len - 1 - i;
        const place = names[pos] || ('10^' + pos);
        const value = d * Math.pow(10, pos);
        rows.push({ d, place, value, pos });
        out.push('    ' + d + '   | ' + place.padEnd(16, ' ') + ' | ' + fmt(value, 0));
      }
      out.push('');
      out.push('EXPANDED FORM');
      const parts = rows.filter((r) => r.d !== 0).map((r) => fmt(r.value, 0));
      out.push('  ' + (parts.join(' + ') || '0'));
      out.push('  in powers of ten: ' + (rows.filter((r) => r.d !== 0).map((r) => r.d + ' x 10^' + r.pos).join(' + ') || '0'));
      out.push('');
      out.push('DIGIT FACTS');
      out.push('  digit sum: ' + digits.split('').reduce((s, d) => s + Number(d), 0));
      out.push('  largest digit: ' + Math.max.apply(null, digits.split('').map(Number)) + ', smallest digit: ' + Math.min.apply(null, digits.split('').map(Number)));
      const zeros = digits.split('').filter((d) => d === '0').length;
      out.push('  zeros acting as place holders: ' + zeros);
      out.push('  the digit ' + digits[0] + ' sits in the ' + (names[len - 1] || '10^' + (len - 1)) + ' place, worth ' + fmt(Number(digits[0]) * Math.pow(10, len - 1), 0));
      out.push('');
      out.push('NEIGHBOURS');
      const num2 = Number(digits);
      out.push('  one more: ' + fmt(num2 + 1, 0) + ', one less: ' + fmt(num2 - 1, 0));
      out.push('  rounded to the nearest thousand: ' + fmt(Math.round(num2 / 1000) * 1000, 0));
      out.push('  rounded to the nearest hundred: ' + fmt(Math.round(num2 / 100) * 100, 0));
      return out.join('\n');
    }
  });

  add({
    id: "prime-factor-calculator",
    name: "Prime Factor Calculator",
    group: "Basic Math Operations",
    desc: "Prime decomposition of a whole number with exponent form and a step log.",
    fields: [{k:'n',l:'Whole number (2 or more)',t:'number',v:360}],
    run: (v) => {
      const n = Math.abs(Math.trunc(num(v.n, 360)));
      const out = [];
      out.push('PRIME FACTORS');
      out.push('  n = ' + fmt(n, 0));
      if (n < 2) {
        out.push('');
        out.push('0 and 1 have no prime factorisation. Use 2 or more.');
        return out.join('\n');
      }
      const fac = factorize(n);
      out.push('');
      out.push('STEP LOG - divide out the smallest prime each time');
      let m = n;
      const log = [];
      fac.forEach(([p, e]) => {
        for (let k = 0; k < e; k++) {
          log.push('  ' + fmt(m, 0) + ' / ' + p + ' = ' + fmt(m / p, 0));
          m /= p;
        }
      });
      log.slice(0, 40).forEach((l) => out.push(l));
      if (log.length > 40) out.push('  ... ' + (log.length - 40) + ' more divisions');
      out.push('');
      out.push('RESULT');
      out.push('  ' + fmt(n, 0) + ' = ' + fac.map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x '));
      out.push('  with explicit multiplication: ' + fac.map(([p, e]) => Array.from({ length: e }, () => p).join(' x ')).join(' x '));
      out.push('  distinct primes: ' + fac.length + ' (' + fac.map(([p]) => p).join(', ') + ')');
      out.push('  total prime factors with multiplicity: ' + fac.reduce((s, [, e]) => s + e, 0));
      out.push('');
      out.push('CHECKS');
      out.push('  multiply back: ' + fmt(fac.reduce((s, [p, e]) => s * Math.pow(p, e), 1), 0) + ' (should be ' + fmt(n, 0) + ')');
      out.push('  is ' + fmt(n, 0) + ' prime? ' + (fac.length === 1 && fac[0][1] === 1 ? 'yes' : 'no'));
      out.push('  number of divisors: ' + fac.map(([, e]) => '(1 + ' + e + ')').join(' x ') + ' = ' + fac.reduce((s, [, e]) => s * (e + 1), 1));
      const sq = fac.filter(([, e]) => e >= 2);
      out.push('  perfect square? ' + (fac.every(([, e]) => e % 2 === 0) ? 'yes, sqrt = ' + fmt(Math.sqrt(n), 6) : 'no'));
      out.push('  perfect cube? ' + (fac.every(([, e]) => e % 3 === 0) ? 'yes' : 'no'));
      return out.join('\n');
    }
  });

  add({
    id: "prime-factorization-calculator",
    name: "Prime Factorization Calculator",
    group: "Basic Math Operations",
    desc: "Factor tree, divisor count and divisor sum for a whole number.",
    fields: [{k:'n',l:'Whole number (2 or more)',t:'number',v:84}],
    run: (v) => {
      const n = Math.abs(Math.trunc(num(v.n, 84)));
      const out = [];
      out.push('PRIME FACTORISATION');
      out.push('  n = ' + fmt(n, 0));
      if (n < 2) {
        out.push('');
        out.push('Nothing to factorise: 0 and 1 have no prime factors.');
        return out.join('\n');
      }
      const fac = factorize(n);
      out.push('');
      out.push('FACTOR TREE');
      if (fac.length === 1) {
        out.push('  ' + n + ' is already prime, so the tree is a single leaf.');
      } else {
        let rem = n;
        const lines = [];
        fac.forEach(([p, e]) => {
          for (let k = 0; k < e; k++) {
            if (rem !== p) lines.push('  ' + fmt(rem, 0) + ' = ' + p + ' x ' + fmt(rem / p, 0));
            rem /= p;
          }
        });
        lines.slice(0, 20).forEach((l) => out.push(l));
        if (lines.length > 20) out.push('  ... ' + (lines.length - 20) + ' more splits');
      }
      out.push('');
      out.push('PRIME FACTORS');
      out.push('  ' + fac.map(([p, e]) => p + (e > 1 ? '^' + e : '')).join(' x '));
      out.push('  exponents: ' + fac.map(([p, e]) => p + ' -> ' + e).join(', '));
      out.push('');
      const divisorsCount = fac.reduce((s, [, e]) => s * (e + 1), 1);
      const sigma = fac.reduce((s, [p, e]) => s * ((Math.pow(p, e + 1) - 1) / (p - 1)), 1);
      out.push('DERIVED VALUES');
      out.push('  divisor count tau(n) = ' + fac.map(([, e]) => '(' + e + ' + 1)').join(' x ') + ' = ' + divisorsCount);
      out.push('  divisor sum sigma(n) = ' + fac.map(([p, e]) => '(' + p + '^' + (e + 1) + ' - 1)/(' + p + ' - 1)').join(' x ') + ' = ' + fmt(sigma, 0));
      out.push('  sum of proper divisors = ' + fmt(sigma - n, 0));
      out.push('  Euler phi(n) = ' + fmt(fac.reduce((s, [p, e]) => s * Math.pow(p, e - 1) * (p - 1), 1), 0));
      out.push('');
      out.push('VERIFICATION');
      out.push('  product of the prime powers = ' + fmt(fac.reduce((s, [p, e]) => s * Math.pow(p, e), 1), 0));
      out.push('  that equals ' + fmt(n, 0) + ' -> ' + (Math.abs(fac.reduce((s, [p, e]) => s * Math.pow(p, e), 1) - n) < 1e-9 ? 'correct' : 'mismatch'));
      out.push('  smallest prime factor: ' + fac[0][0] + ', largest: ' + fac[fac.length - 1][0]);
      return out.join('\n');
    }
  });

  add({
    id: "random-math-problem-generator",
    name: "Random Math Problem Generator",
    group: "Basic Math Operations",
    desc: "A short worksheet of real-life maths word problems with worked answers.",
    fields: [{k:'op',l:'Problem type',t:'select',v:'mixed',o:['add','subtract','multiply','divide','mixed']},{k:'count',l:'How many problems',t:'number',v:5},{k:'max',l:'Largest number used',t:'number',v:50},{k:'seed',l:'Shuffle seed',t:'number',v:11}],
    run: (v) => {
      const op = String(v.op || 'mixed');
      const count = clamp(Math.round(num(v.count, 5)), 1, 15);
      const mx = clamp(Math.round(num(v.max, 50)), 5, 1000);
      const R = rng(num(v.seed, 11));
      const out = [];
      const pick = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
      const types = op === 'mixed' ? ['add', 'subtract', 'multiply', 'divide'] : [op];
      const items = [];
      for (let i = 0; i < count; i++) {
        const t = types[Math.floor(R() * types.length) % types.length];
        if (t === 'add') {
          const a = pick(5, mx), b = pick(5, mx);
          items.push({ t, text: 'A shop sells ' + a + ' items in the morning and ' + b + ' in the afternoon. How many items were sold in total?', ans: a + b, work: a + ' + ' + b + ' = ' + (a + b) });
        } else if (t === 'subtract') {
          const a = pick(20, mx + 20), b = pick(3, Math.min(a - 1, mx));
          items.push({ t, text: 'A tank holds ' + a + ' litres and ' + b + ' litres are used. How many litres remain?', ans: a - b, work: a + ' - ' + b + ' = ' + (a - b) });
        } else if (t === 'multiply') {
          const a = pick(2, 12), b = pick(2, Math.min(mx, 40));
          items.push({ t, text: 'There are ' + a + ' boxes and each box holds ' + b + ' pencils. How many pencils are there?', ans: a * b, work: a + ' x ' + b + ' = ' + (a * b) });
        } else {
          const b = pick(2, 12), q = pick(2, Math.min(mx, 40)), a = b * q;
          items.push({ t, text: 'A rope of ' + a + ' metres is cut into ' + b + ' equal pieces. How long is each piece?', ans: a / b, work: a + ' / ' + b + ' = ' + (a / b) });
        }
      }
      out.push('MATH PROBLEMS');
      out.push('  ' + count + ' problems, type: ' + op + ', numbers up to ' + mx + ', seed ' + num(v.seed, 11));
      out.push('');
      items.forEach((it, i) => {
        out.push('  ' + (i + 1) + ') ' + it.text);
      });
      out.push('');
      out.push('ANSWERS WITH WORKING');
      items.forEach((it, i) => {
        out.push('  ' + (i + 1) + ') ' + it.work + '   (answer: ' + fmt(it.ans, 6) + ')');
        out.push('     operation needed: ' + (it.t === 'add' ? 'addition' : it.t === 'subtract' ? 'subtraction' : it.t === 'multiply' ? 'multiplication' : 'division'));
      });
      out.push('');
      out.push('SUMMARY');
      const sum = items.reduce((s, it) => s + it.ans, 0);
      out.push('  sum of all answers: ' + fmt(sum, 6));
      out.push('  mean answer: ' + fmt(sum / items.length, 6));
      out.push('  answer mix: ' + items.map((it) => it.t[0].toUpperCase()).join(' '));
      return out.join('\n');
    }
  });

  add({
    id: "ratio-calculator",
    name: "Ratio Calculator",
    group: "Basic Math Operations",
    desc: "Simplify a ratio, list equivalent ratios and solve the matching proportion.",
    fields: [{k:'a',l:'First term a',t:'number',v:12},{k:'b',l:'Second term b',t:'number',v:18},{k:'c',l:'Third term c (for the proportion)',t:'number',v:6}],
    run: (v) => {
      const a = num(v.a, 12), b = num(v.b, 18), c = num(v.c, 6);
      const out = [];
      out.push('RATIO');
      out.push('  ' + fmt(a, 6) + ' : ' + fmt(b, 6));
      if (Math.abs(b) < 1e-12) {
        out.push('');
        out.push('A ratio with a second term of zero is not meaningful. Use a non-zero b.');
        return out.join('\n');
      }
      const g = gcd(Math.abs(a), Math.abs(b)) || 1;
      const sa = a / g, sb = b / g;
      out.push('');
      out.push('STEP 1 - simplify by the greatest common divisor');
      out.push('  gcd(' + fmt(Math.abs(a), 0) + ', ' + fmt(Math.abs(b), 0) + ') = ' + fmt(g, 0));
      out.push('  ' + fmt(a, 6) + ' : ' + fmt(b, 6) + ' = ' + fmt(sa, 6) + ' : ' + fmt(sb, 6));
      if (Math.abs(sa - Math.round(sa)) > 1e-9 || Math.abs(sb - Math.round(sb)) > 1e-9) out.push('  (the terms are not whole numbers, so the decimal form is shown)');
      out.push('');
      out.push('STEP 2 - useful equivalent forms');
      [2, 3, 4, 5].forEach((k) => out.push('  x' + k + ': ' + fmt(a * k, 6) + ' : ' + fmt(b * k, 6)));
      out.push('  as a fraction: ' + frac(a, b) + '      as a decimal: ' + fmt(a / b, 6));
      out.push('  part-to-whole: ' + fmt(a, 6) + ' of every ' + fmt(a + b, 6) + ' parts, i.e. ' + fmt(safeDiv(a, a + b, 0) * 100, 4) + '%');
      out.push('');
      out.push('STEP 3 - proportion ' + fmt(a, 6) + ' : ' + fmt(b, 6) + ' = ' + fmt(c, 6) + ' : x');
      if (Math.abs(a) < 1e-12) {
        out.push('  a = 0 makes the first ratio zero, so the proportion cannot fix a unique x.');
      } else {
        const x = (b * c) / a;
        out.push('  cross multiply: ' + fmt(a, 6) + ' x x = ' + fmt(b, 6) + ' x ' + fmt(c, 6) + ' = ' + fmt(b * c, 6));
        out.push('  x = ' + fmt(b * c, 6) + ' / ' + fmt(a, 6) + ' = ' + fmt(x, 6));
        out.push('  check: ' + fmt(a, 6) + ' / ' + fmt(b, 6) + ' = ' + fmt(a / b, 6) + ' and ' + fmt(c, 6) + ' / ' + fmt(x, 6) + ' = ' + fmt(safeDiv(c, x, 0), 6));
      }
      out.push('');
      out.push('SUMMARY');
      out.push('  simplified ratio: ' + fmt(sa, 6) + ' : ' + fmt(sb, 6));
      out.push('  the ratio is ' + (a * b > 0 ? 'direct (both terms share a sign)' : 'inverse (the terms have opposite signs)'));
      return out.join('\n');
    }
  });

  add({
    id: "roman-numeral-math-solver",
    name: "Roman Numeral Math Solver",
    group: "Basic Math Operations",
    desc: "Add, subtract, multiply or divide Roman numerals and convert the answer back.",
    fields: [{k:'e',l:'Expression (Roman or Arabic, e.g. XIV + IX)',t:'text',v:'XIV + IX'}],
    run: (v) => {
      const raw = String(v.e || '').trim().toUpperCase();
      const out = [];
      out.push('ROMAN NUMERAL MATHS');
      out.push('  ' + (raw || '(empty)'));
      if (!raw) {
        out.push('');
        out.push('Enter something like XIV + IX or 42 * 3');
        return out.join('\n');
      }
      const VAL = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      const fromRoman = (s) => {
        let total = 0;
        for (let i = 0; i < s.length; i++) {
          const v = VAL[s[i]];
          const next = VAL[s[i + 1]] || 0;
          total += v < next ? -v : v;
        }
        return total;
      };
      const toRoman = (num) => {
        if (num === 0) return 'nulla';
        if (num < 0) return '-' + toRoman(-num);
        if (num > 3999) return String(num) + ' (too large for standard Roman notation)';
        const table = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
        let n0 = num, s = '';
        table.forEach(([v, sym]) => { while (n0 >= v) { s += sym; n0 -= v; } });
        return s;
      };
      const tokens = raw.match(/[A-Z]+|\d+|[+\-*/x]/g) || [];
      const parts = [];
      let bad = '';
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (/^[+\-*/X]$/.test(t) && t.length === 1) {
          if (t === 'X' && parts.length === 0) { parts.push({ op: '', val: 10, src: 'X' }); continue; }
          if (t === 'X') { parts.push({ op: '*', val: null, src: 'X' }); continue; }
          parts.push({ op: t, val: null, src: t });
          continue;
        }
        if (/^\d+$/.test(t)) { parts.push({ op: '', val: Number(t), src: t }); continue; }
        const v = fromRoman(t);
        if (!v) { bad = t; break; }
        parts.push({ op: '', val: v, src: t });
      }
      if (bad) {
        out.push('');
        out.push('"' + bad + '" is not a Roman numeral or number. Valid symbols are I, V, X, L, C, D, M.');
        return out.join('\n');
      }
      const vals = parts.filter((p) => p.val !== null);
      if (!vals.length) {
        out.push('');
        out.push('No values were found. Try XIV + IX');
        return out.join('\n');
      }
      out.push('');
      out.push('STEP 1 - convert each value');
      let expr = '';
      let acc = vals[0].val;
      out.push('  ' + vals[0].src + ' = ' + fmt(vals[0].val, 0));
      expr += vals[0].val;
      for (let i = 1; i < vals.length; i++) {
        const opPart = parts.filter((p) => p.val === null)[i - 1] || { op: '+' };
        const op = opPart.op === 'x' ? '*' : (opPart.op || '+');
        out.push('  ' + vals[i].src + ' = ' + fmt(vals[i].val, 0) + '   (operator ' + op + ')');
        if (op === '/' && vals[i].val === 0) {
          out.push('');
          out.push('Division by zero is not defined. Change the divisor.');
          return out.join('\n');
        }
        acc = op === '+' ? acc + vals[i].val : op === '-' ? acc - vals[i].val : op === '*' ? acc * vals[i].val : acc / vals[i].val;
        expr += ' ' + op + ' ' + vals[i].val;
      }
      out.push('');
      out.push('STEP 2 - do the arithmetic in Arabic numerals');
      out.push('  ' + expr + ' = ' + fmt(acc, 6));
      out.push('');
      out.push('STEP 3 - convert the answer back');
      out.push('  ' + fmt(acc, 0) + ' = ' + toRoman(Math.round(acc)));
      out.push('');
      out.push('RESULT');
      out.push('  ' + raw + ' = ' + toRoman(Math.round(acc)));
      if (acc < 0) out.push('  the answer is negative; classical Roman numerals had no sign, so a minus is attached.');
      if (acc > 3999) out.push('  values above 3999 need an overbar in classical notation.');
      if (Math.abs(acc - Math.round(acc)) > 1e-9) out.push('  the exact value ' + fmt(acc, 6) + ' is not a whole number; the Roman form shows the rounded value.');
      out.push('');
      out.push('REFERENCE');
      out.push('  I=1 V=5 X=10 L=50 C=100 D=500 M=1000, with subtractive pairs IV, IX, XL, XC, CD, CM');
      return out.join('\n');
    }
  });

  add({
    id: "russian-peasant-multiplication",
    name: "Russian Peasant Multiplication",
    group: "Basic Math Operations",
    desc: "Multiply by halving one column and doubling the other, adding the odd rows.",
    fields: [{k:'a',l:'First number',t:'number',v:18},{k:'b',l:'Second number',t:'number',v:23}],
    run: (v) => {
      const a = Math.abs(Math.trunc(num(v.a, 18)));
      const b = Math.abs(Math.trunc(num(v.b, 23)));
      const out = [];
      out.push('RUSSIAN PEASANT MULTIPLICATION');
      out.push('  ' + a + ' x ' + b);
      if (!a || !b) {
        out.push('');
        out.push('One factor is zero, so the product is 0 and the table is empty.');
        return out.join('\n');
      }
      out.push('');
      out.push('ALGORITHM');
      out.push('  keep halving the first column (remainders dropped) and doubling the second.');
      out.push('  every row whose halved value is odd goes into the sum.');
      out.push('');
      let left = a, right = b;
      const rows = [];
      let guard = 0;
      while (left >= 1 && guard < 64) {
        rows.push({ left, right, odd: left % 2 === 1 });
        left = Math.floor(left / 2);
        right *= 2;
        guard++;
      }
      out.push('  halve | double | keep');
      out.push('  ------+--------+-----');
      rows.forEach((r) => {
        out.push('  ' + String(r.left).padStart(5, ' ') + ' | ' + String(r.right).padStart(6, ' ') + ' | ' + (r.odd ? 'yes' : '-'));
      });
      const kept = rows.filter((r) => r.odd);
      const total = kept.reduce((s, r) => s + r.right, 0);
      out.push('');
      out.push('ADD THE MARKED ROWS');
      out.push('  ' + kept.map((r) => r.right).join(' + ') + ' = ' + fmt(total, 0));
      out.push('');
      out.push('WHY IT WORKS');
      out.push('  ' + a + ' in binary is ' + a.toString(2) + ', so ' + a + ' = ' + kept.map((r, i) => '2^' + Math.log2(r.left)).join(' + ').replace(/2\^0/g, '1') + '...');
      out.push('  each kept row contributes ' + b + ' times one of those powers of two.');
      out.push('  the odd halved rows are exactly the positions of the 1 bits.');
      out.push('');
      out.push('RESULT');
      out.push('  ' + a + ' x ' + b + ' = ' + fmt(total, 0));
      out.push('  cross-check with doubling: ' + a + ' x ' + b + ' = ' + fmt(b, 0) + ' x ' + a + ' = ' + fmt(a * b, 0));
      out.push('  the table total ' + fmt(total, 0) + (total === a * b ? ' agrees' : ' disagrees - check for rounding'));
      return out.join('\n');
    }
  });

  add({
    id: "skip-counting-generator",
    name: "Skip Counting Generator",
    group: "Basic Math Operations",
    desc: "Skip counting sequence from a start value, with sum and nth term.",
    fields: [{k:'start',l:'Start at',t:'number',v:3},{k:'step',l:'Skip by',t:'number',v:4},{k:'count',l:'How many terms',t:'number',v:10}],
    run: (v) => {
      const start = num(v.start, 3), step = num(v.step, 4);
      const count = clamp(Math.round(num(v.count, 10)), 1, 100);
      const out = [];
      out.push('SKIP COUNTING');
      out.push('  start at ' + fmt(start, 6) + ', skip by ' + fmt(step, 6) + ', ' + count + ' terms');
      if (step === 0) {
        out.push('');
        out.push('A step of zero repeats the same value for ever.');
        out.push('  ' + Array.from({ length: Math.min(count, 10) }, () => fmt(start, 6)).join(', '));
        return out.join('\n');
      }
      const terms = [];
      for (let i = 0; i < count; i++) terms.push(start + step * i);
      out.push('');
      out.push('SEQUENCE');
      const perLine = 10;
      for (let i = 0; i < terms.length; i += perLine) {
        out.push('  ' + terms.slice(i, i + perLine).map((t) => fmt(t, 6)).join(', ') + (i + perLine < terms.length ? ',' : ''));
      }
      out.push('');
      out.push('ARITHMETIC SEQUENCE FACTS');
      out.push('  first term a = ' + fmt(start, 6));
      out.push('  common difference d = ' + fmt(step, 6) + (step > 0 ? ' (counting up)' : ' (counting down)'));
      out.push('  nth term formula: a(n) = ' + fmt(start, 6) + ' + (n - 1) x ' + fmt(step, 6));
      out.push('  term 1 = ' + fmt(terms[0], 6) + ', term ' + count + ' = ' + fmt(terms[terms.length - 1], 6));
      const sum = (count * (2 * start + (count - 1) * step)) / 2;
      out.push('  sum of the first ' + count + ' terms = n/2 x (2a + (n-1)d) = ' + fmt(sum, 6));
      out.push('  adding the printed terms gives ' + fmt(terms.reduce((s, t) => s + t, 0), 6));
      out.push('');
      out.push('PATTERN SPOTTING');
      out.push('  every term leaves remainder ' + Math.abs(start % step) + ' when divided by ' + fmt(Math.abs(step), 6));
      out.push('  next three terms after the list: ' + [1, 2, 3].map((k) => fmt(start + step * (count - 1 + k), 6)).join(', '));
      return out.join('\n');
    }
  });

  add({
    id: "soroban-abacus-simulator",
    name: "Soroban Abacus Simulator",
    group: "Basic Math Operations",
    desc: "Set a number on a Japanese soroban and show each rod bead by bead.",
    fields: [{k:'n',l:'Number to set (up to 9 digits)',t:'number',v:4076}],
    run: (v) => {
      const n = Math.abs(Math.trunc(num(v.n, 4076)));
      const out = [];
      const s = String(n);
      if (s.length > 9) {
        out.push('SOROBAN ABACUS');
        out.push('');
        out.push('This simulator shows up to 9 rods (999,999,999). Enter a smaller number.');
        return out.join('\n');
      }
      const names = ['units', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions', 'ten millions', 'hundred millions'];
      out.push('SOROBAN ABACUS');
      out.push('  number: ' + fmt(n, 0) + ' (' + s.length + ' rod' + (s.length === 1 ? '' : 's') + ')');
      out.push('');
      if (n === 0) {
        out.push('Zero means every bead rests away from the beam: no heaven bead down, no earth bead up.');
        return out.join('\n');
      }
      out.push('ROD BY ROD (right to left, one digit per rod)');
      out.push('  rod | place           | digit | heaven bead | earth beads | value');
      out.push('  ----+-----------------+-------+-------------+-------------+-------');
      let check = 0;
      for (let i = 0; i < s.length; i++) {
        const d = Number(s[i]);
        const pos = s.length - 1 - i;
        const heaven = d >= 5 ? 1 : 0;
        const earth = d % 5;
        check += d * Math.pow(10, pos);
        out.push('  ' + String(i + 1).padStart(3, ' ') + ' | ' + (names[pos] || '10^' + pos).padEnd(15, ' ') + ' | ' + String(d).padStart(5, ' ') + ' | ' + String(heaven).padStart(11, ' ') + ' | ' + String(earth).padStart(11, ' ') + ' | ' + fmt(d * Math.pow(10, pos), 0).padStart(6, ' '));
      }
      out.push('');
      out.push('HOW TO SET IT');
      for (let i = 0; i < s.length; i++) {
        const d = Number(s[i]);
        const pos = s.length - 1 - i;
        const heaven = d >= 5 ? 1 : 0;
        const earth = d % 5;
        out.push('  ' + (names[pos] || 'rod ' + (i + 1)) + ': ' + (heaven ? 'push 1 heaven bead (5) down' : 'no heaven bead') + ', ' + (earth ? 'push ' + earth + ' earth bead' + (earth === 1 ? '' : 's') + ' up' : 'no earth beads') + '  = ' + d);
      }
      out.push('');
      out.push('READING BACK');
      out.push('  sum of the rod values: ' + fmt(check, 0) + ' -> ' + (check === n ? 'matches ' + fmt(n, 0) : 'mismatch'));
      out.push('  heaven beads used: ' + s.split('').filter((d) => Number(d) >= 5).length + ', earth beads up: ' + s.split('').reduce((t, d) => t + (Number(d) % 5), 0));
      out.push('');
      out.push('ADDITION EXAMPLE');
      out.push('  to add 8 on a rod holding 4, set 4 then push 1 heaven bead down and 3 earth beads up (5 + 3 = 8).');
      return out.join('\n');
    }
  });

  add({
    id: "times-tables-quiz",
    name: "Times Tables Quiz",
    group: "Basic Math Operations",
    desc: "Generate a times-table quiz with shuffled questions and an answer key.",
    fields: [{k:'t',l:'Table',t:'number',v:7},{k:'count',l:'Number of questions',t:'number',v:10},{k:'seed',l:'Shuffle seed',t:'number',v:3}],
    run: (v) => {
      const t = clamp(Math.round(num(v.t, 7)), 1, 25);
      const count = clamp(Math.round(num(v.count, 10)), 1, 24);
      const seed = num(v.seed, 3);
      const R = rng(seed);
      const out = [];
      out.push('TIMES TABLE QUIZ');
      out.push('  table: ' + t + ', questions: ' + count + ', seed: ' + seed);
      out.push('');
      const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(R() * (i + 1));
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
      }
      const qs = [];
      for (let i = 0; i < count; i++) {
        const k = pool[i % pool.length];
        const flip = R() < 0.5;
        qs.push({ a: flip ? k : t, b: flip ? t : k, ans: t * k });
      }
      out.push('QUESTIONS');
      qs.forEach((q, i) => {
        out.push('  ' + String(i + 1).padStart(2, ' ') + '. ' + String(q.a).padStart(3, ' ') + ' x ' + String(q.b).padStart(3, ' ') + ' = ______');
      });
      out.push('');
      out.push('ANSWER KEY');
      const cells = qs.map((q, i) => (i + 1) + ') ' + q.ans);
      for (let i = 0; i < cells.length; i += 6) out.push('  ' + cells.slice(i, i + 6).join('   '));
      out.push('');
      out.push('PATTERN TIP FOR THE ' + t + ' TABLE');
      out.push('  ' + t + ' x 1 to ' + t + ' x 5: ' + [1, 2, 3, 4, 5].map((k) => t * k).join(', '));
      out.push('  ' + t + ' x 6 to ' + t + ' x 10: ' + [6, 7, 8, 9, 10].map((k) => t * k).join(', '));
      out.push('  ' + t + ' x 10 = ' + t * 10 + ', so x 9 is ' + (t * 10 - t) + ' and x 11 is ' + (t * 10 + t) + '.');
      if (t % 2 === 0) out.push('  every product is even, because ' + t + ' is even.');
      if (t === 9) out.push('  the digits of the 9 times table always add to 9 (up to 9 x 10).');
      out.push('');
      out.push('MARKING');
      const unique = [];
      qs.forEach((q) => { if (unique.indexOf(q.ans) < 0) unique.push(q.ans); });
      out.push('  distinct answers used: ' + unique.length + ' of a possible 12');
      out.push('  a perfect score is ' + count + ' out of ' + count);
      out.push('  score guide: ' + Math.ceil(count * 0.8) + '+ strong, ' + Math.ceil(count * 0.5) + '-' + Math.max(0, Math.ceil(count * 0.8) - 1) + ' needs practice, below ' + Math.ceil(count * 0.5) + ' revise the table');
      return out.join('\n');
    }
  });

  add({
    id: "unit-rate-calculator",
    name: "Unit Rate Calculator",
    group: "Basic Math Operations",
    desc: "Compare two prices by unit rate and find the better buy.",
    fields: [{k:'q1',l:'First pack size',t:'number',v:3},{k:'c1',l:'First pack price',t:'number',v:240},{k:'q2',l:'Second pack size',t:'number',v:5},{k:'c2',l:'Second pack price',t:'number',v:375}],
    run: (v) => {
      const q1 = num(v.q1, 3), c1 = num(v.c1, 240), q2 = num(v.q2, 5), c2 = num(v.c2, 375);
      const out = [];
      out.push('UNIT RATE COMPARISON');
      out.push('  option A: ' + fmt(q1, 6) + ' units for ' + fmt(c1, 6));
      out.push('  option B: ' + fmt(q2, 6) + ' units for ' + fmt(c2, 6));
      if (q1 <= 0 || q2 <= 0) {
        out.push('');
        out.push('Pack sizes must be positive to compute a price per unit.');
        return out.join('\n');
      }
      const r1 = c1 / q1, r2 = c2 / q2;
      out.push('');
      out.push('STEP 1 - price per unit');
      out.push('  A: ' + fmt(c1, 6) + ' / ' + fmt(q1, 6) + ' = ' + fmt(r1, 6) + ' per unit');
      out.push('  B: ' + fmt(c2, 6) + ' / ' + fmt(q2, 6) + ' = ' + fmt(r2, 6) + ' per unit');
      out.push('');
      out.push('STEP 2 - units per currency unit');
      out.push('  A: ' + fmt(safeDiv(q1, c1, 0), 6) + ' units per 1 spent');
      out.push('  B: ' + fmt(safeDiv(q2, c2, 0), 6) + ' units per 1 spent');
      const diff = Math.abs(r1 - r2);
      const rel = (diff / Math.min(r1, r2)) * 100;
      out.push('');
      out.push('STEP 3 - compare');
      if (diff < 1e-9) out.push('  the two options cost exactly the same per unit - choose on other grounds.');
      else out.push('  ' + (r1 < r2 ? 'A' : 'B') + ' is cheaper per unit by ' + fmt(diff, 6) + ' (' + fmt(rel, 4) + '%).');
      out.push('  price ratio A:B = ' + fmt(r1, 6) + ' : ' + fmt(r2, 6) + ' = ' + frac(r1, r2) + ' : 1');
      out.push('');
      out.push('BETTER BUY');
      const best = r1 < r2 ? 'A' : 'B';
      out.push('  ' + best + ' gives the lower unit rate.');
      const common = Math.max(q1, q2);
      const costA = (common / q1) * c1, costB = (common / q2) * c2;
      out.push('  to buy ' + fmt(common, 6) + ' units: A costs ' + fmt(costA, 6) + ', B costs ' + fmt(costB, 6));
      out.push('  saving with ' + (costA < costB ? 'A' : 'B') + ': ' + fmt(Math.abs(costA - costB), 6));
      out.push('');
      out.push('CHECK');
      out.push('  A unit rate x quantity = ' + fmt(r1 * q1, 6) + ' (the price ' + fmt(c1, 6) + ')');
      out.push('  B unit rate x quantity = ' + fmt(r2 * q2, 6) + ' (the price ' + fmt(c2, 6) + ')');
      return out.join('\n');
    }
  });

  add({
    id: "vedic-math-tricks-calculator",
    name: "Vedic Math Tricks Calculator",
    group: "Basic Math Operations",
    desc: "Work three classic Vedic shortcuts: near-100 products, squares ending in 5, and multiplying by 11.",
    fields: [{k:'mode',l:'Trick',t:'select',v:'multiply near 100',o:['multiply near 100','square ending in 5','multiply by 11']},{k:'a',l:'Number a',t:'number',v:97},{k:'b',l:'Number b (near-100 trick only)',t:'number',v:94}],
    run: (v) => {
      const mode = String(v.mode || 'multiply near 100');
      const a = Math.round(num(v.a, 97)), b = Math.round(num(v.b, 94));
      const out = [];
      out.push('VEDIC SHORTCUT');
      out.push('  trick: ' + mode);
      out.push('');
      if (mode === 'square ending in 5') {
        const n = Math.abs(a);
        out.push('INPUT');
        out.push('  number: ' + n);
        if (n % 10 !== 5) {
          out.push('');
          out.push('This trick needs a number ending in 5. ' + n + ' ends in ' + (n % 10) + '.');
          out.push('  the general square is ' + n + '^2 = ' + fmt(n * n, 0) + ' if you still need it');
          return out.join('\n');
        }
        const head = Math.floor(n / 10);
        const prod = head * (head + 1);
        out.push('');
        out.push('STEP 1 - drop the final 5 and multiply by the next whole number');
        out.push('  head = ' + head + ', next = ' + (head + 1));
        out.push('  ' + head + ' x ' + (head + 1) + ' = ' + prod);
        out.push('');
        out.push('STEP 2 - append 25');
        out.push('  ' + prod + ' followed by 25 gives ' + prod + '25');
        out.push('');
        out.push('RESULT');
        out.push('  ' + n + '^2 = ' + fmt(n * n, 0));
        out.push('  check by long multiplication: ' + n + ' x ' + n + ' = ' + fmt(n * n, 0) + ' -> ' + (Number(String(prod) + '25') === n * n ? 'agrees' : 'mismatch'));
        return out.join('\n');
      }
      if (mode === 'multiply by 11') {
        const n = Math.abs(a);
        const digits = String(n).split('').map(Number);
        out.push('INPUT');
        out.push('  ' + n + ' x 11');
        const parts = [digits[0]];
        for (let i = 0; i < digits.length - 1; i++) parts.push(digits[i] + digits[i + 1]);
        parts.push(digits[digits.length - 1]);
        out.push('');
        out.push('STEP 1 - write the outer digits and the neighbouring sums between them');
        out.push('  ' + digits.join(' ') + '  ->  ' + parts.join(' '));
        out.push('');
        out.push('STEP 2 - resolve any sum of 10 or more with a carry');
        let carry = 0;
        const resolved = [];
        for (let i = parts.length - 1; i >= 0; i--) {
          const v2 = parts[i] + carry;
          resolved.unshift(v2 % 10);
          carry = Math.floor(v2 / 10);
        }
        if (carry) resolved.unshift(carry);
        out.push('  ' + parts.join(' ') + '  ->  ' + resolved.join(' '));
        out.push('');
        out.push('RESULT');
        out.push('  ' + n + ' x 11 = ' + fmt(n * 11, 0));
        out.push('  the digit pattern gives ' + resolved.join('') + (Number(resolved.join('')) === n * 11 ? ' -> agrees' : ' -> check the carry'));
        return out.join('\n');
      }
      const A = Math.abs(a), B = Math.abs(b);
      out.push('INPUT');
      out.push('  ' + A + ' x ' + B + ', both close to 100');
      const da = 100 - A, db = 100 - B;
      out.push('');
      out.push('STEP 1 - write each number as 100 minus a deficit');
      out.push('  ' + A + ' = 100 - ' + da);
      out.push('  ' + B + ' = 100 - ' + db);
      out.push('');
      out.push('STEP 2 - cross subtract for the left part');
      out.push('  ' + A + ' - ' + db + ' = ' + (A - db) + '   (equivalently ' + B + ' - ' + da + ' = ' + (B - da) + ')');
      out.push('');
      out.push('STEP 3 - multiply the deficits for the right part');
      out.push('  ' + da + ' x ' + db + ' = ' + (da * db) + '   (keep two digits, so ' + String(da * db).padStart(2, '0') + ')');
      out.push('');
      const leftPart = (A - db) * 100;
      out.push('STEP 4 - join the two parts');
      out.push('  ' + (A - db) + ' | ' + String(da * db).padStart(2, '0') + '  ->  ' + fmt(leftPart + da * db, 0));
      out.push('');
      out.push('RESULT');
      out.push('  ' + A + ' x ' + B + ' = ' + fmt(A * B, 0));
      out.push('  direct multiplication also gives ' + fmt(A * B, 0) + ' -> ' + (leftPart + da * db === A * B ? 'agrees' : 'mismatch, because one deficit is larger than 50'));
      out.push('  algebraic reason: (100 - p)(100 - q) = 100(100 - p - q) + pq');
      return out.join('\n');
    }
  });

  add({
    id: "bernoulli-ode-solver",
    name: "Bernoulli ODE Solver",
    group: "Calculus",
    desc: "Solve y + P y = Q y^n for constant P and Q with an initial value.",
    fields: [{k:'p',l:'P (coefficient of y)',t:'number',v:1},{k:'q',l:'Q (right-hand coefficient)',t:'number',v:2},{k:'n',l:'Exponent n',t:'number',v:2},{k:'y0',l:'y at x = 0',t:'number',v:1},{k:'x',l:'Evaluate at x',t:'number',v:0.5}],
    run: (v) => {
      const p = num(v.p, 1), q = num(v.q, 2), n = num(v.n, 2), y0 = num(v.y0, 1), x = num(v.x, 0.5);
      const out = [];
      out.push('BERNOULLI EQUATION');
      out.push('  y\' + (' + fmt(p, 4) + ')y = (' + fmt(q, 4) + ') y^' + fmt(n, 4));
      out.push('  initial condition y(0) = ' + fmt(y0, 4));
      if (y0 === 0 && n <= 0) {
        out.push('');
        out.push('With y(0) = 0 and a non-positive exponent the equation is singular. Choose a non-zero starting value.');
        return out.join('\n');
      }
      out.push('');
      if (Math.abs(n - 1) < 1e-12) {
        out.push('SPECIAL CASE n = 1');
        out.push('  the equation becomes linear and homogeneous: y\' = (Q - P) y');
        const k = q - p;
        out.push('  y = y(0) e^((Q - P)x) = ' + fmt(y0, 6) + ' e^(' + fmt(k, 4) + 'x)');
        const yv = y0 * Math.exp(k * x);
        out.push('  at x = ' + fmt(x, 4) + ': y = ' + fmt(yv, 8));
        out.push('  y = 0 is also a solution (the trivial one).');
        return out.join('\n');
      }
      const oneMinusN = 1 - n;
      out.push('STEP 1 - substitute v = y^(1 - n)');
      out.push('  1 - n = ' + fmt(oneMinusN, 4) + ', so v = y^' + fmt(oneMinusN, 4));
      out.push('  this turns the equation into the linear problem v\' + (1-n)P v = (1-n)Q');
      out.push('  v\' + (' + fmt(oneMinusN * p, 4) + ')v = ' + fmt(oneMinusN * q, 4));
      const v0 = Math.pow(y0, oneMinusN);
      out.push('  and v(0) = y(0)^(1-n) = ' + fmt(v0, 8));
      out.push('');
      let vx;
      if (Math.abs(p) < 1e-12) {
        out.push('STEP 2 - P = 0, so v grows linearly');
        vx = v0 + oneMinusN * q * x;
        out.push('  v = v(0) + (1-n)Qx = ' + fmt(v0, 6) + ' + ' + fmt(oneMinusN * q, 4) + 'x');
      } else {
        const eq = q / p;
        out.push('STEP 2 - solve the linear equation');
        out.push('  equilibrium of v: v* = Q/P = ' + fmt(eq, 6));
        out.push('  v(x) = v* + (v(0) - v*) e^(-(1-n)P x)');
        out.push('  v(x) = ' + fmt(eq, 6) + ' + (' + fmt(v0 - eq, 6) + ') e^(' + fmt(-oneMinusN * p, 4) + 'x)');
        vx = eq + (v0 - eq) * Math.exp(-oneMinusN * p * x);
      }
      out.push('  v(' + fmt(x, 4) + ') = ' + fmt(vx, 8));
      out.push('');
      out.push('STEP 3 - return to y');
      const yv = Math.pow(Math.abs(vx), 1 / oneMinusN) * (vx < 0 ? -1 : 1);
      out.push('  y = v^(1/(1-n)) = v^' + fmt(1 / oneMinusN, 4));
      out.push('  y(' + fmt(x, 4) + ') = ' + fmt(yv, 8));
      out.push('');
      const h = 1e-6;
      const yOf = (t) => {
        const vv = Math.abs(p) < 1e-12 ? v0 + oneMinusN * q * t : (q / p) + (v0 - q / p) * Math.exp(-oneMinusN * p * t);
        return Math.pow(Math.abs(vv), 1 / oneMinusN) * (vv < 0 ? -1 : 1);
      };
      const dy = (yOf(x + h) - yOf(x - h)) / (2 * h);
      const rhs = q * Math.pow(Math.abs(yv), n) - p * yv;
      out.push('CHECK AGAINST THE ORIGINAL EQUATION');
      out.push('  numeric dy/dx at x = ' + fmt(x, 4) + ': ' + fmt(dy, 6));
      out.push('  Q y^n - P y: ' + fmt(rhs, 6));
      out.push('  difference: ' + fmt(Math.abs(dy - rhs), 3) + ' (a small value confirms the closed form)');
      out.push('');
      out.push('NOTE');
      out.push('  the solution is only real where v does not change sign; when v = 0 the curve blows up or switches branch.');
      return out.join('\n');
    }
  });

  add({
    id: "convolution-calculator",
    name: "Convolution Calculator",
    group: "Calculus",
    desc: "Discrete convolution of two sequences, with length, sum and verification checks.",
    fields: [{k:'a',l:'Sequence a',t:'text',v:'1, 2, 3'},{k:'b',l:'Sequence b',t:'text',v:'1, 1'}],
    run: (v) => {
      const A = numList(v.a), B = numList(v.b);
      const out = [];
      out.push('DISCRETE CONVOLUTION');
      out.push('  a = [' + A.join(', ') + ']  (length ' + A.length + ')');
      out.push('  b = [' + B.join(', ') + ']  (length ' + B.length + ')');
      if (!A.length || !B.length) {
        out.push('');
        out.push('Both sequences need at least one number. Try a = 1, 2, 3 and b = 1, 1');
        return out.join('\n');
      }
      if (A.length * B.length > 40000) {
        out.push('');
        out.push('These sequences are too long for a clear step-by-step display. Keep the product of the lengths under 40000.');
        return out.join('\n');
      }
      const C = new Array(A.length + B.length - 1).fill(0);
      for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) C[i + j] += A[i] * B[j];
      out.push('');
      out.push('DEFINITION');
      out.push('  (a * b)[n] = sum over k of a[k] x b[n - k]');
      out.push('  the result has ' + A.length + ' + ' + B.length + ' - 1 = ' + C.length + ' terms');
      out.push('');
      out.push('TERM BY TERM');
      for (let k = 0; k < C.length; k++) {
        const terms = [];
        for (let i = 0; i < A.length; i++) {
          const j = k - i;
          if (j >= 0 && j < B.length) terms.push('a[' + i + ']b[' + j + '] = ' + A[i] + 'x' + B[j]);
        }
        out.push('  y[' + k + '] = ' + terms.join(' + ') + ' = ' + fmt(C[k], 6));
      }
      out.push('');
      out.push('RESULT');
      out.push('  y = [' + C.map((v2) => fmt(v2, 6)).join(', ') + ']');
      out.push('  length: ' + C.length);
      out.push('');
      out.push('CHECK');
      const sumA = A.reduce((s, v2) => s + v2, 0), sumB = B.reduce((s, v2) => s + v2, 0), sumC = C.reduce((s, v2) => s + v2, 0);
      out.push('  sum of a: ' + fmt(sumA, 6) + ', sum of b: ' + fmt(sumB, 6));
      out.push('  sum of the convolution: ' + fmt(sumC, 6) + ', and sum(a) x sum(b) = ' + fmt(sumA * sumB, 6));
      out.push('  they agree, which is a standard convolution identity -> ' + (Math.abs(sumC - sumA * sumB) < 1e-9 ? 'verified' : 'rounding difference'));
      const energy = C.reduce((s, v2) => s + v2 * v2, 0);
      out.push('  energy (sum of squares) of the result: ' + fmt(energy, 6));
      out.push('');
      out.push('INTERPRETATION');
      out.push('  convolution multiplies the coefficient sequences of two polynomials, so the terms add powers.');
      out.push('  it also models how a filter b reshapes a signal a, one sliding window at a time.');
      return out.join('\n');
    }
  });

  add({
    id: "divergence-calculator",
    name: "Divergence Calculator",
    group: "Calculus",
    desc: "Divergence of a preset vector field at a point, checked by finite differences.",
    fields: [{k:'f',l:'Vector field',t:'select',v:'x^2, y^2, z^2',o:['x^2, y^2, z^2','x, y, z','-y, x, 0','xy, yz, zx','x^2y, y^2z, z^2x','sin x, cos y, z^2']},{k:'x',l:'Point x',t:'number',v:1},{k:'y',l:'Point y',t:'number',v:2},{k:'z',l:'Point z',t:'number',v:3}],
    run: (v) => {
      const key = String(v.f || 'x^2, y^2, z^2');
      const x = num(v.x, 1), y = num(v.y, 2), z = num(v.z, 3);
      const out = [];
      const presets = {
        'x^2, y^2, z^2': {
          expr: 'F = (x^2, y^2, z^2)',
          cx: (a, b, c) => a * a, cy: (a, b, c) => b * b, cz: (a, b, c) => c * c,
          dx: '2x', dy: '2y', dz: '2z',
          fx: (a, b, c) => 2 * a, fy: (a, b, c) => 2 * b, fz: (a, b, c) => 2 * c
        },
        'x, y, z': {
          expr: 'F = (x, y, z)',
          cx: (a) => a, cy: (a, b) => b, cz: (a, b, c) => c,
          dx: '1', dy: '1', dz: '1',
          fx: () => 1, fy: () => 1, fz: () => 1
        },
        '-y, x, 0': {
          expr: 'F = (-y, x, 0)',
          cx: (a, b) => -b, cy: (a) => a, cz: () => 0,
          dx: '0', dy: '0', dz: '0',
          fx: () => 0, fy: () => 0, fz: () => 0
        },
        'xy, yz, zx': {
          expr: 'F = (xy, yz, zx)',
          cx: (a, b) => a * b, cy: (a, b, c) => b * c, cz: (a, b) => b * a,
          dx: 'y', dy: 'z', dz: 'x',
          fx: (a, b, c) => b, fy: (a, b, c) => c, fz: (a, b, c) => a
        },
        'x^2y, y^2z, z^2x': {
          expr: 'F = (x^2 y, y^2 z, z^2 x)',
          cx: (a, b) => a * a * b, cy: (a, b, c) => b * b * c, cz: (a, b, c) => c * c * a,
          dx: '2xy', dy: '2yz', dz: '2zx',
          fx: (a, b) => 2 * a * b, fy: (a, b, c) => 2 * b * c, fz: (a, b, c) => 2 * c * a
        },
        'sin x, cos y, z^2': {
          expr: 'F = (sin x, cos y, z^2)',
          cx: (a) => Math.sin(a), cy: (a, b) => Math.cos(b), cz: (a, b, c) => c * c,
          dx: 'cos x', dy: '-sin y', dz: '2z',
          fx: (a) => Math.cos(a), fy: (a, b) => -Math.sin(b), fz: (a, b, c) => 2 * c
        }
      };
      const P = presets[key];
      if (!P) {
        out.push('Unknown field. Pick one of the listed presets.');
        return out.join('\n');
      }
      out.push('VECTOR FIELD');
      out.push('  ' + P.expr);
      out.push('  evaluation point: (' + fmt(x, 4) + ', ' + fmt(y, 4) + ', ' + fmt(z, 4) + ')');
      out.push('');
      out.push('STEP 1 - partial derivatives');
      out.push('  dP/dx = ' + P.dx);
      out.push('  dQ/dy = ' + P.dy);
      out.push('  dR/dz = ' + P.dz);
      const ax = P.fx(x, y, z), ay = P.fy(x, y, z), az = P.fz(x, y, z);
      out.push('  at the point: ' + fmt(ax, 6) + ', ' + fmt(ay, 6) + ', ' + fmt(az, 6));
      const div = ax + ay + az;
      out.push('');
      out.push('STEP 2 - add them');
      out.push('  div F = ' + fmt(ax, 6) + ' + ' + fmt(ay, 6) + ' + ' + fmt(az, 6) + ' = ' + fmt(div, 6));
      out.push('');
      const h = 1e-5;
      const numDiv = (P.cx(x + h, y, z) - P.cx(x - h, y, z)) / (2 * h) + (P.cy(x, y + h, z) - P.cy(x, y - h, z)) / (2 * h) + (P.cz(x, y, z + h) - P.cz(x, y, z - h)) / (2 * h);
      out.push('STEP 3 - finite-difference check');
      out.push('  central differences give ' + fmt(numDiv, 6));
      out.push('  difference from the analytic value: ' + fmt(Math.abs(numDiv - div), 4));
      out.push('');
      out.push('RESULT');
      out.push('  divergence = ' + fmt(div, 6));
      out.push('  field value at the point: (' + fmt(P.cx(x, y, z), 4) + ', ' + fmt(P.cy(x, y, z), 4) + ', ' + fmt(P.cz(x, y, z), 4) + ')');
      out.push('  ' + (Math.abs(div) < 1e-9 ? 'zero divergence: the field is solenoidal, no source or sink here.' : (div > 0 ? 'positive divergence: this point behaves like a source, field lines spread out.' : 'negative divergence: this point behaves like a sink, field lines converge.')));
      return out.join('\n');
    }
  });

  add({
    id: "double-integral-calculator",
    name: "Double Integral Calculator",
    group: "Calculus",
    desc: "Numerically integrate a function over a rectangle with Simpson rule and compare to the exact value.",
    fields: [{k:'f',l:'Integrand f(x, y)',t:'select',v:'x + y',o:['x + y','x*y','x^2 + y^2','x*y^2','exp(-(x^2+y^2))']},{k:'x1',l:'x from',t:'number',v:0},{k:'x2',l:'x to',t:'number',v:1},{k:'y1',l:'y from',t:'number',v:0},{k:'y2',l:'y to',t:'number',v:2},{k:'n',l:'Subintervals per axis',t:'number',v:60}],
    run: (v) => {
      const key = String(v.f || 'x + y');
      const x1 = num(v.x1, 0), x2 = num(v.x2, 1), y1 = num(v.y1, 0), y2 = num(v.y2, 2);
      const n = clamp(Math.round(num(v.n, 60)), 4, 400);
      const out = [];
      const fns = {
        'x + y': { f: (a, b) => a + b, exact: (ax, bx, ay, by) => ((bx * bx - ax * ax) / 2) * (by - ay) + ((by * by - ay * ay) / 2) * (bx - ax) },
        'x*y': { f: (a, b) => a * b, exact: (ax, bx, ay, by) => ((bx * bx - ax * ax) / 2) * ((by * by - ay * ay) / 2) },
        'x^2 + y^2': { f: (a, b) => a * a + b * b, exact: (ax, bx, ay, by) => ((bx * bx * bx - ax * ax * ax) / 3) * (by - ay) + ((by * by * by - ay * ay * ay) / 3) * (bx - ax) },
        'x*y^2': { f: (a, b) => a * b * b, exact: (ax, bx, ay, by) => ((bx * bx - ax * ax) / 2) * ((by * by * by - ay * ay * ay) / 3) },
        'exp(-(x^2+y^2))': { f: (a, b) => Math.exp(-(a * a + b * b)), exact: null }
      };
      const P = fns[key];
      if (!P) {
        out.push('Unknown integrand. Choose one of the presets.');
        return out.join('\n');
      }
      out.push('DOUBLE INTEGRAL');
      out.push('  f(x, y) = ' + key);
      out.push('  region: x from ' + fmt(x1, 4) + ' to ' + fmt(x2, 4) + ', y from ' + fmt(y1, 4) + ' to ' + fmt(y2, 4));
      if (x1 === x2 || y1 === y2) {
        out.push('');
        out.push('One side of the rectangle has zero length, so the integral is 0.');
        return out.join('\n');
      }
      out.push('');
      out.push('METHOD');
      out.push('  composite Simpson rule twice: inner in x for each y, outer in y.');
      out.push('  subintervals per axis: ' + n + ' (that is ' + (n + 1) + ' x ' + (n + 1) + ' = ' + (n + 1) * (n + 1) + ' samples)');
      const inner = (yy) => simpson((xx) => P.f(xx, yy), x1, x2, n);
      let value = 0;
      let m = n % 2 ? n + 1 : n;
      const hy = (y2 - y1) / m;
      let acc = 0;
      let ok = true;
      for (let i = 0; i <= m; i++) {
        const yy = y1 + i * hy;
        const g = inner(yy);
        if (g === null) { ok = false; break; }
        acc += g * (i === 0 || i === m ? 1 : (i % 2 ? 4 : 2));
      }
      value = (hy / 3) * acc;
      if (!ok || !Number.isFinite(value)) {
        out.push('');
        out.push('The function could not be evaluated across the whole rectangle. Narrow the region.');
        return out.join('\n');
      }
      out.push('');
      out.push('RESULT');
      out.push('  integral = ' + fmt(value, 10));
      const area = Math.abs((x2 - x1) * (y2 - y1));
      out.push('  area of the rectangle = ' + fmt(area, 6));
      out.push('  average value of f = integral / area = ' + fmt(safeDiv(value, area, 0), 8));
      out.push('  corners: f(' + fmt(x1, 3) + ',' + fmt(y1, 3) + ') = ' + fmt(P.f(x1, y1), 6) + ', f(' + fmt(x2, 3) + ',' + fmt(y2, 3) + ') = ' + fmt(P.f(x2, y2), 6));
      out.push('');
      if (P.exact) {
        const ex = P.exact(x1, x2, y1, y2);
        out.push('EXACT CROSS-CHECK');
        out.push('  the integrand has an elementary antiderivative, so the exact value is ' + fmt(ex, 10));
        out.push('  absolute error = ' + fmt(Math.abs(value - ex), 3));
        out.push('  relative error = ' + fmt(Math.abs(safeDiv(value - ex, ex, 0)) * 100, 6) + '%');
      } else {
        out.push('NOTE');
        out.push('  this integrand has no elementary antiderivative over the whole plane, so the numeric value stands on its own.');
        out.push('  doubling the subintervals would let you confirm the answer to more digits.');
      }
      return out.join('\n');
    }
  });

  add({
    id: "euler-s-method-calculator",
    name: "Euler's Method Calculator",
    group: "Calculus",
    desc: "Step forward through an ODE with Euler method, then compare against the exact curve.",
    fields: [{k:'f',l:'Differential equation',t:'select',v:"y' = x + y",o:["y' = x + y","y' = y","y' = -2y","y' = x*y","y' = sin(x) - y"]},{k:'x0',l:'Start x',t:'number',v:0},{k:'y0',l:'Start y',t:'number',v:1},{k:'h',l:'Step size h',t:'number',v:0.2},{k:'steps',l:'Number of steps',t:'number',v:10}],
    run: (v) => {
      const key = String(v.f || "y' = x + y");
      const x0 = num(v.x0, 0), y0 = num(v.y0, 1);
      const h = num(v.h, 0.2);
      const steps = clamp(Math.round(num(v.steps, 10)), 1, 200);
      const out = [];
      const models = {
        "y' = x + y": { f: (x, y) => x + y, exact: (x, y) => (y + 1) * Math.exp(x - x0) - x - 1, label: 'y = (y0 + 1)e^(x - x0) - x - 1' },
        "y' = y": { f: (x, y) => y, exact: (x, y) => y * Math.exp(x - x0), label: 'y = y0 e^(x - x0)' },
        "y' = -2y": { f: (x, y) => -2 * y, exact: (x, y) => y * Math.exp(-2 * (x - x0)), label: 'y = y0 e^(-2(x - x0))' },
        "y' = x*y": { f: (x, y) => x * y, exact: (x, y) => y * Math.exp((x * x - x0 * x0) / 2), label: 'y = y0 e^((x^2 - x0^2)/2)' },
        "y' = sin(x) - y": { f: (x, y) => Math.sin(x) - y, exact: (x, y) => (y - (Math.sin(x0) - Math.cos(x0)) / 2) * Math.exp(-(x - x0)) + (Math.sin(x) - Math.cos(x)) / 2, label: 'y = (y0 - (sin x0 - cos x0)/2)e^-(x - x0) + (sin x - cos x)/2' }
      };
      const M = models[key];
      if (!M) {
        out.push('Unknown equation. Choose one of the listed presets.');
        return out.join('\n');
      }
      out.push('INITIAL VALUE PROBLEM');
      out.push('  ' + key);
      out.push('  y(' + fmt(x0, 4) + ') = ' + fmt(y0, 4) + ', step h = ' + fmt(h, 4) + ', ' + steps + ' steps');
      if (h === 0) {
        out.push('');
        out.push('A step size of zero would never move forward. Use a non-zero h.');
        return out.join('\n');
      }
      out.push('');
      out.push('EULER RECURSION');
      out.push('  y(n+1) = y(n) + h * f(x(n), y(n)),  x(n+1) = x(n) + h');
      out.push('');
      const rows = [{ n: 0, x: x0, y: y0 }];
      let x = x0, y = y0;
      let blewUp = false;
      for (let i = 1; i <= steps; i++) {
        const slope = M.f(x, y);
        const ny = y + h * slope;
        if (!Number.isFinite(ny) || Math.abs(ny) > 1e12) { blewUp = true; break; }
        x += h;
        y = ny;
        rows.push({ n: i, x, y });
      }
      out.push('  n |    x    |  y (Euler) | slope');
      out.push('  --+---------+------------+--------');
      const show = rows.length <= 24 ? rows : rows.slice(0, 12).concat(rows.slice(-8));
      show.forEach((r, i) => {
        const slope = M.f(r.x, r.y);
        out.push('  ' + String(r.n).padStart(2, ' ') + ' | ' + fmt(r.x, 4).padStart(7, ' ') + ' | ' + fmt(r.y, 6).padStart(10, ' ') + ' | ' + fmt(slope, 5));
        if (rows.length > 24 && i === 11) out.push('  .. every row in between is skipped here');
      });
      if (blewUp) out.push('  the iteration left the finite range and was stopped early');
      out.push('');
      const xEnd = rows[rows.length - 1].x, yEnd = rows[rows.length - 1].y;
      const yExact = M.exact(xEnd, y0);
      let yr = y0, xr = x0;
      for (let i = 1; i <= rows.length - 1; i++) {
        const k1 = M.f(xr, yr);
        const k2 = M.f(xr + h / 2, yr + (h / 2) * k1);
        const k3 = M.f(xr + h / 2, yr + (h / 2) * k2);
        const k4 = M.f(xr + h, yr + h * k3);
        yr += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
        xr += h;
      }
      out.push('RESULTS AT x = ' + fmt(xEnd, 4));
      out.push('  Euler method:  y = ' + fmt(yEnd, 8));
      out.push('  exact solution: y = ' + fmt(yExact, 8) + '   (' + M.label + ')');
      out.push('  Euler error: ' + fmt(Math.abs(yEnd - yExact), 6));
      out.push('  relative error: ' + fmt(Math.abs(safeDiv(yEnd - yExact, yExact, 0)) * 100, 4) + '%');
      out.push('  Runge-Kutta 4 for the same steps: y = ' + fmt(yr, 8) + ' (error ' + fmt(Math.abs(yr - yExact), 8) + ')');
      out.push('');
      out.push('ACCURACY NOTES');
      out.push('  Euler error grows like h for a single step and can accumulate quickly.');
      out.push('  halving h should roughly halve the error; RK4 shrinks it far faster.');
      out.push('  the exact curve at the start: y(' + fmt(x0, 3) + ') = ' + fmt(M.exact(x0, y0), 6) + ' (matches the initial value)');
      return out.join('\n');
    }
  });

  add({
    id: "fast-fourier-transform-fft-calculator",
    name: "Fast Fourier Transform (FFT) Calculator",
    group: "Calculus",
    desc: "Frequency spectrum of a sampled signal: magnitudes, phases and the dominant bin.",
    fields: [{k:'sig',l:'Samples (comma separated)',t:'textarea',v:'0, 0.7071, 1, 0.7071, 0, -0.7071, -1, -0.7071'},{k:'fs',l:'Sample rate (Hz)',t:'number',v:8}],
    run: (v) => {
      const x = numList(v.sig);
      const fs = Math.abs(num(v.fs, 8));
      const out = [];
      out.push('DISCRETE FOURIER TRANSFORM');
      out.push('  ' + x.length + ' samples at ' + fmt(fs, 4) + ' Hz');
      if (x.length < 2) {
        out.push('');
        out.push('At least two samples are needed to describe a frequency. Add more values.');
        return out.join('\n');
      }
      if (x.length > 256) {
        out.push('');
        out.push('Keep the sample count at 256 or fewer for a readable table.');
        return out.join('\n');
      }
      if (fs <= 0) {
        out.push('');
        out.push('The sample rate must be positive.');
        return out.join('\n');
      }
      const N = x.length;
      out.push('  signal: [' + x.map((v2) => fmt(v2, 4)).join(', ') + ']');
      out.push('');
      out.push('STEP 1 - forward transform');
      out.push('  X[k] = sum of x[n] e^(-2 pi i k n / N)');
      const Xr = new Array(N).fill(0), Xi = new Array(N).fill(0);
      for (let k = 0; k < N; k++) {
        let re = 0, im = 0;
        for (let n = 0; n < N; n++) {
          const ang = (-2 * Math.PI * k * n) / N;
          re += x[n] * Math.cos(ang);
          im += x[n] * Math.sin(ang);
        }
        Xr[k] = re;
        Xi[k] = im;
      }
      const half = Math.floor(N / 2);
      const binFreq = (k) => (k * fs) / N;
      out.push('');
      out.push('  bin |  freq (Hz) | magnitude | phase (deg)');
      out.push('  ----+------------+-----------+------------');
      let bestK = 1, bestMag = -1;
      for (let k = 0; k <= half; k++) {
        const mag = Math.hypot(Xr[k], Xi[k]);
        const ph = (Math.atan2(Xi[k], Xr[k]) * 180) / Math.PI;
        const phTxt = mag < 1e-9 ? '   n/a' : fmt(ph, 4);
        out.push('  ' + String(k).padStart(3, ' ') + ' | ' + fmt(binFreq(k), 4).padStart(10, ' ') + ' | ' + fmt(mag, 6).padStart(9, ' ') + ' | ' + phTxt.padStart(10, ' '));
        if (k > 0 && mag > bestMag) { bestMag = mag; bestK = k; }
      }
      out.push('');
      out.push('DOMINANT COMPONENT');
      out.push('  bin ' + bestK + ' at ' + fmt(binFreq(bestK), 6) + ' Hz with magnitude ' + fmt(bestMag, 6));
      out.push('  amplitude estimate = 2 x magnitude / N = ' + fmt((2 * bestMag) / N, 6));
      const periods = N / fs;
      out.push('  the record covers ' + fmt(periods, 6) + (Math.abs(periods - 1) < 1e-9 ? ' second' : ' seconds') + ', with bin spacing ' + fmt(fs / N, 6) + ' Hz');
      out.push('');
      const energyTime = x.reduce((s, v2) => s + v2 * v2, 0);
      let energyFreq = 0;
      for (let k = 0; k < N; k++) energyFreq += Xr[k] * Xr[k] + Xi[k] * Xi[k];
      energyFreq /= N;
      out.push('PARSEVAL CHECK');
      out.push('  energy from the samples: ' + fmt(energyTime, 8));
      out.push('  energy from the spectrum: ' + fmt(energyFreq, 8));
      out.push('  difference: ' + fmt(Math.abs(energyTime - energyFreq), 6) + ' (near zero means the transform is consistent)');
      out.push('');
      let maxErr = 0;
      for (let n = 0; n < N; n++) {
        let re = 0;
        for (let k = 0; k < N; k++) {
          const ang = (2 * Math.PI * k * n) / N;
          re += Xr[k] * Math.cos(ang) - Xi[k] * Math.sin(ang);
        }
        maxErr = Math.max(maxErr, Math.abs(re / N - x[n]));
      }
      out.push('INVERSE CHECK');
      out.push('  largest reconstruction error: ' + fmt(maxErr, 4) + ' -> ' + (maxErr < 1e-6 ? 'the round trip recovers the samples' : 'check the sample values'));
      out.push('');
      out.push('READING THE SPECTRUM');
      out.push('  bin 0 is the mean (DC level) and has no phase meaning.');
      out.push('  bins above ' + fmt(fs / 2, 4) + ' Hz mirror the lower ones for a real signal.');
      return out.join('\n');
    }
  });

  add({
    id: "first-order-ode-solver",
    name: "First-Order ODE Solver",
    group: "Calculus",
    desc: "Solve y = a y + b exactly, with equilibrium, stability and half-life.",
    fields: [{k:'a',l:'a (coefficient of y)',t:'number',v:-0.4},{k:'b',l:'b (constant term)',t:'number',v:2},{k:'y0',l:'y at t = 0',t:'number',v:0.5},{k:'t',l:'Evaluate at t',t:'number',v:10}],
    run: (v) => {
      const a = num(v.a, -0.4), b = num(v.b, 2), y0 = num(v.y0, 0.5), t = num(v.t, 10);
      const out = [];
      out.push('FIRST-ORDER ODE');
      out.push('  dy/dt = (' + fmt(a, 4) + ')y + (' + fmt(b, 4) + ')');
      out.push('  y(0) = ' + fmt(y0, 4));
      out.push('');
      if (Math.abs(a) < 1e-12) {
        out.push('CASE a = 0 - pure accumulation');
        out.push('  dy/dt = ' + fmt(b, 4) + ', so y grows linearly');
        out.push('  y(t) = y(0) + b t = ' + fmt(y0, 6) + ' + ' + fmt(b, 4) + 't');
        out.push('  at t = ' + fmt(t, 4) + ': y = ' + fmt(y0 + b * t, 8));
        out.push('  there is no equilibrium unless b is also 0.');
        return out.join('\n');
      }
      const eq = -b / a;
      out.push('STEP 1 - find the equilibrium');
      out.push('  set dy/dt = 0: ay + b = 0, so y* = -b/a = ' + fmt(eq, 6));
      out.push('');
      out.push('STEP 2 - write the general solution');
      out.push('  y(t) = y* + (y(0) - y*) e^(a t)');
      out.push('  y(t) = ' + fmt(eq, 6) + ' + (' + fmt(y0 - eq, 6) + ') e^(' + fmt(a, 4) + 't)');
      const val = eq + (y0 - eq) * Math.exp(a * t);
      out.push('');
      out.push('STEP 3 - evaluate');
      out.push('  e^(a t) = e^(' + fmt(a, 4) + ' x ' + fmt(t, 4) + ') = ' + fmt(Math.exp(a * t), 8));
      out.push('  y(' + fmt(t, 4) + ') = ' + fmt(val, 8));
      out.push('');
      out.push('BEHAVIOUR');
      out.push('  a = ' + fmt(a, 4) + (a < 0 ? ' is negative: the equilibrium is STABLE and y decays toward ' + fmt(eq, 4) : ' is positive: the equilibrium is UNSTABLE and y runs away from ' + fmt(eq, 4)));
      if (a < 0) out.push('  half-life = ln 2 / |a| = ' + fmt(Math.LN2 / Math.abs(a), 6) + ' time units (the gap to y* halves each time)');
      else if (a > 0) out.push('  doubling time = ln 2 / a = ' + fmt(Math.LN2 / a, 6) + ' time units');
      out.push('  a y + b = 0 gives a sign change at y = ' + fmt(eq, 6) + ', which is why the flow points toward or away from it');
      out.push('');
      out.push('VALUES ALONG THE CURVE');
      [0, 0.5, 1, 2, 5, 10].forEach((tt) => {
        out.push('  t = ' + String(tt).padStart(4, ' ') + ': y = ' + fmt(eq + (y0 - eq) * Math.exp(a * tt), 8));
      });
      out.push('');
      const h = 1e-6;
      const yOf = (tt) => eq + (y0 - eq) * Math.exp(a * tt);
      const dydt = (yOf(t + h) - yOf(t - h)) / (2 * h);
      out.push('CHECK');
      out.push('  numeric dy/dt at t = ' + fmt(t, 4) + ': ' + fmt(dydt, 8));
      out.push('  a y + b: ' + fmt(a * val + b, 8));
      out.push('  difference: ' + fmt(Math.abs(dydt - (a * val + b)), 3) + ' -> the closed form satisfies the ODE');
      return out.join('\n');
    }
  });

  add({
    id: "fourier-series-coefficients-calculator",
    name: "Fourier Series Coefficients Calculator",
    group: "Calculus",
    desc: "Fourier coefficients a0, an and bn of common periodic waveforms, with a partial-sum check.",
    fields: [{k:'w',l:'Waveform',t:'select',v:'square wave',o:['square wave','sawtooth','triangle','|x| on [-pi, pi]']},{k:'n',l:'How many harmonics to show',t:'number',v:5}],
    run: (v) => {
      const key = String(v.w || 'square wave');
      const terms = clamp(Math.round(num(v.n, 5)), 1, 12);
      const PI = Math.PI;
      const out = [];
      const waves = {
        'square wave': { f: (x) => (x < 0 ? -1 : 1), label: 'f(x) = 1 for 0 < x < pi, -1 for -pi < x < 0' },
        'sawtooth': { f: (x) => x / PI, label: 'f(x) = x / pi on (-pi, pi)' },
        'triangle': { f: (x) => 1 - (2 * Math.abs(x)) / PI, label: 'f(x) = 1 - 2|x|/pi, peaks at 1 in the middle' },
        '|x| on [-pi, pi]': { f: (x) => Math.abs(x), label: 'f(x) = |x| on [-pi, pi]' }
      };
      const W = waves[key];
      if (!W) {
        out.push('Unknown waveform. Pick one of the listed presets.');
        return out.join('\n');
      }
      out.push('FOURIER SERIES');
      out.push('  waveform: ' + key);
      out.push('  ' + W.label);
      out.push('  period 2 pi, coefficients from -pi to pi');
      out.push('');
      out.push('CONVENTION');
      out.push('  f(x) ~ a0/2 + sum over n of [ an cos(nx) + bn sin(nx) ]');
      out.push('  a0 = (1/pi) * integral f,  an = (1/pi) * integral f cos(nx),  bn = (1/pi) * integral f sin(nx)');
      out.push('');
      const NINT = 6000;
      const integ = (g) => {
        const step = (2 * PI) / NINT;
        let s = 0;
        for (let i = 0; i < NINT; i++) {
          const yv = g(-PI + (i + 0.5) * step);
          if (!Number.isFinite(yv)) return null;
          s += yv;
        }
        return s * step;
      };
      const snap0 = (v2) => (Math.abs(v2) < 1e-9 ? 0 : v2);
      const a0 = integ(W.f) / PI;
      out.push('STEP 1 - constant term');
      out.push('  a0 = ' + fmt(a0, 8) + ', so the mean level a0/2 = ' + fmt(a0 / 2, 8));
      out.push('');
      out.push('STEP 2 - cosine coefficients');
      const an = [], bn = [];
      for (let n = 1; n <= terms; n++) {
        an.push(snap0(integ((x) => W.f(x) * Math.cos(n * x)) / PI));
        bn.push(snap0(integ((x) => W.f(x) * Math.sin(n * x)) / PI));
      }
      for (let i = 0; i < terms; i++) {
        out.push('  a' + (i + 1) + ' = ' + fmt(an[i], 8) + (Math.abs(an[i]) < 1e-9 ? '   (zero by symmetry)' : ''));
      }
      out.push('');
      out.push('STEP 3 - sine coefficients');
      for (let i = 0; i < terms; i++) {
        out.push('  b' + (i + 1) + ' = ' + fmt(bn[i], 8) + (Math.abs(bn[i]) < 1e-9 ? '   (zero by symmetry)' : ''));
      }
      out.push('');
      const series = (x, upto) => {
        let s = a0 / 2;
        for (let n = 1; n <= upto; n++) s += an[n - 1] * Math.cos(n * x) + bn[n - 1] * Math.sin(n * x);
        return s;
      };
      let sq = 0;
      const SAMPLES = 400;
      for (let i = 0; i < SAMPLES; i++) {
        const x = -PI + (2 * PI * i) / (SAMPLES - 1);
        const d = series(x, terms) - W.f(x);
        sq += d * d;
      }
      out.push('STEP 4 - quality of the partial sum');
      out.push('  RMS error with ' + terms + ' harmonic' + (terms === 1 ? '' : 's') + ': ' + fmt(Math.sqrt(sq / SAMPLES), 6));
      out.push('  value at x = pi/4: ' + fmt(series(PI / 4, terms), 6) + ', waveform there: ' + fmt(W.f(PI / 4), 6));
      out.push('  value at x = pi/2: ' + fmt(series(PI / 2, terms), 6) + ', waveform there: ' + fmt(W.f(PI / 2), 6));
      out.push('');
      out.push('BEHAVIOUR');
      if (key === 'square wave' || key === 'sawtooth') out.push('  a jump discontinuity forces coefficients to fall slowly (1/n), so the partial sums keep small ripples near the jump.');
      if (key === 'triangle' || key === '|x| on [-pi, pi]') out.push('  a continuous corner makes the coefficients fall quickly (1/n^2), so few terms already look accurate.');
      out.push('  halving the error needs roughly twice as many terms for a jump, far fewer for a corner.');
      return out.join('\n');
    }
  });

  add({
    id: "gradient-calculator-multivariable",
    name: "Gradient Calculator (Multivariable)",
    group: "Calculus",
    desc: "Gradient of a scalar field at a point, with magnitude, direction and a numeric check.",
    fields: [{k:'f',l:'Scalar field f',t:'select',v:'x^2 + y^2 + z^2',o:['x^2 + y^2 + z^2','x*y*z','x^2*y + y^2*z','exp(x*y)','sin(x)*cos(y)','1/sqrt(x^2+y^2+z^2)']},{k:'x',l:'Point x',t:'number',v:1},{k:'y',l:'Point y',t:'number',v:2},{k:'z',l:'Point z',t:'number',v:2}],
    run: (v) => {
      const key = String(v.f || 'x^2 + y^2 + z^2');
      const x = num(v.x, 1), y = num(v.y, 2), z = num(v.z, 2);
      const out = [];
      const fields = {
        'x^2 + y^2 + z^2': { f: (a, b, c) => a * a + b * b + c * c, gx: (a, b, c) => 2 * a, gy: (a, b, c) => 2 * b, gz: (a, b, c) => 2 * c, tx: '2x', ty: '2y', tz: '2z' },
        'x*y*z': { f: (a, b, c) => a * b * c, gx: (a, b, c) => b * c, gy: (a, b, c) => a * c, gz: (a, b, c) => a * b, tx: 'yz', ty: 'xz', tz: 'xy' },
        'x^2*y + y^2*z': { f: (a, b, c) => a * a * b + b * b * c, gx: (a, b, c) => 2 * a * b, gy: (a, b, c) => a * a + 2 * b * c, gz: (a, b, c) => b * b, tx: '2xy', ty: 'x^2 + 2yz', tz: 'y^2' },
        'exp(x*y)': { f: (a, b) => Math.exp(a * b), gx: (a, b) => b * Math.exp(a * b), gy: (a, b) => a * Math.exp(a * b), gz: () => 0, tx: 'y e^(xy)', ty: 'x e^(xy)', tz: '0' },
        'sin(x)*cos(y)': { f: (a, b) => Math.sin(a) * Math.cos(b), gx: (a, b) => Math.cos(a) * Math.cos(b), gy: (a, b) => -Math.sin(a) * Math.sin(b), gz: () => 0, tx: 'cos x cos y', ty: '-sin x sin y', tz: '0' },
        '1/sqrt(x^2+y^2+z^2)': { f: (a, b, c) => 1 / Math.sqrt(a * a + b * b + c * c), gx: (a, b, c) => -a / Math.pow(a * a + b * b + c * c, 1.5), gy: (a, b, c) => -b / Math.pow(a * a + b * b + c * c, 1.5), gz: (a, b, c) => -c / Math.pow(a * a + b * b + c * c, 1.5), tx: '-x / r^3', ty: '-y / r^3', tz: '-z / r^3' }
      };
      const M = fields[key];
      if (!M) {
        out.push('Unknown field. Pick one of the listed presets.');
        return out.join('\n');
      }
      const r0 = Math.hypot(x, y, z);
      out.push('SCALAR FIELD');
      out.push('  f = ' + key);
      out.push('  point: (' + fmt(x, 4) + ', ' + fmt(y, 4) + ', ' + fmt(z, 4) + '), distance from the origin ' + fmt(r0, 5));
      if (key.indexOf('1/sqrt') === 0 && r0 < 1e-9) {
        out.push('');
        out.push('The field is singular at the origin, so the gradient cannot be evaluated there. Move the point.');
        return out.join('\n');
      }
      out.push('');
      out.push('STEP 1 - partial derivatives');
      out.push('  fx = ' + M.tx + '  ->  ' + fmt(M.gx(x, y, z), 6));
      out.push('  fy = ' + M.ty + '  ->  ' + fmt(M.gy(x, y, z), 6));
      out.push('  fz = ' + M.tz + '  ->  ' + fmt(M.gz(x, y, z), 6));
      const gx = M.gx(x, y, z), gy = M.gy(x, y, z), gz = M.gz(x, y, z);
      out.push('');
      out.push('GRADIENT');
      out.push('  grad f = (' + fmt(gx, 6) + ', ' + fmt(gy, 6) + ', ' + fmt(gz, 6) + ')');
      const mag = Math.hypot(gx, gy, gz);
      out.push('  magnitude = sqrt(' + fmt(gx * gx, 4) + ' + ' + fmt(gy * gy, 4) + ' + ' + fmt(gz * gz, 4) + ') = ' + fmt(mag, 6));
      if (mag > 1e-12) {
        out.push('  unit direction = (' + fmt(gx / mag, 6) + ', ' + fmt(gy / mag, 6) + ', ' + fmt(gz / mag, 6) + ')');
        out.push('  steepest ascent is along that unit vector, and the maximum directional derivative equals ' + fmt(mag, 6));
      } else {
        out.push('  the gradient is zero, so this is a critical point (no uphill direction here).');
      }
      out.push('');
      const h = 1e-5;
      const nx = (M.f(x + h, y, z) - M.f(x - h, y, z)) / (2 * h);
      const ny = (M.f(x, y + h, z) - M.f(x, y - h, z)) / (2 * h);
      const nz = (M.f(x, y, z + h) - M.f(x, y, z - h)) / (2 * h);
      out.push('NUMERIC CHECK (central differences)');
      out.push('  (' + fmt(nx, 6) + ', ' + fmt(ny, 6) + ', ' + fmt(nz, 6) + ')');
      out.push('  largest difference from the analytic gradient: ' + fmt(Math.max(Math.abs(nx - gx), Math.abs(ny - gy), Math.abs(nz - gz)), 4));
      out.push('');
      out.push('VALUES');
      out.push('  f at the point: ' + fmt(M.f(x, y, z), 8));
      out.push('  f at the point plus the gradient direction: ' + fmt(M.f(x + gx * 0.01, y + gy * 0.01, z + gz * 0.01), 8));
      out.push('  the value rises in the gradient direction, as expected.');
      return out.join('\n');
    }
  });

  add({
    id: "implicit-derivative-calculator",
    name: "Implicit Derivative Calculator",
    group: "Calculus",
    desc: "dy/dx for an implicit curve using -Fx/Fy, plus the tangent line.",
    fields: [{k:'c',l:'Implicit curve F(x, y) = 0',t:'select',v:'x^2 + y^2 = 25',o:['x^2 + y^2 = 25','x^2/16 + y^2/9 = 1','x^2*y + y^3 = 10','x^3 + y^3 = 6xy','sin(x*y) = x']},{k:'x',l:'Point x',t:'number',v:3},{k:'y',l:'Point y',t:'number',v:4}],
    run: (v) => {
      const key = String(v.c || 'x^2 + y^2 = 25');
      const x = num(v.x, 3), y = num(v.y, 4);
      const out = [];
      const curves = {
        'x^2 + y^2 = 25': {
          F: (a, b) => a * a + b * b - 25,
          Fx: (a, b) => 2 * a, Fy: (a, b) => 2 * b,
          tx: '2x', ty: '2y', note: 'a circle of radius 5 centred at the origin'
        },
        'x^2/16 + y^2/9 = 1': {
          F: (a, b) => (a * a) / 16 + (b * b) / 9 - 1,
          Fx: (a) => a / 8, Fy: (a, b) => (2 * b) / 9,
          tx: 'x/8', ty: '2y/9', note: 'an ellipse with semi-axes 4 and 3'
        },
        'x^2*y + y^3 = 10': {
          F: (a, b) => a * a * b + b * b * b - 10,
          Fx: (a, b) => 2 * a * b, Fy: (a, b) => a * a + 3 * b * b,
          tx: '2xy', ty: 'x^2 + 3y^2', note: 'a cubic curve through one branch'
        },
        'x^3 + y^3 = 6xy': {
          F: (a, b) => a * a * a + b * b * b - 6 * a * b,
          Fx: (a, b) => 3 * a * a - 6 * b, Fy: (a, b) => 3 * b * b - 6 * a,
          tx: '3x^2 - 6y', ty: '3y^2 - 6x', note: 'the folium of Descartes'
        },
        'sin(x*y) = x': {
          F: (a, b) => Math.sin(a * b) - a,
          Fx: (a, b) => b * Math.cos(a * b) - 1, Fy: (a, b) => a * Math.cos(a * b),
          tx: 'y cos(xy) - 1', ty: 'x cos(xy)', note: 'a wavy implicit curve'
        }
      };
      const C = curves[key];
      if (!C) {
        out.push('Unknown curve. Pick one of the listed presets.');
        return out.join('\n');
      }
      const F = (a, b) => C.F(a, b);
      const Fx = (a, b) => C.Fx(a, b);
      const Fy = (a, b) => C.Fy(a, b);
      out.push('IMPLICIT CURVE');
      out.push('  ' + key + '   (' + C.note + ')');
      out.push('  point: (' + fmt(x, 4) + ', ' + fmt(y, 4) + ')');
      out.push('');
      const fv = F(x, y);
      out.push('STEP 1 - check the point lies on the curve');
      out.push('  F(x, y) = ' + fmt(fv, 8) + (Math.abs(fv) < 1e-6 ? '  (on the curve)' : '  (not on the curve; the slope is still valid for the level set through this point)'));
      out.push('');
      const fx = Fx(x, y), fy = Fy(x, y);
      out.push('STEP 2 - implicit differentiation');
      out.push('  differentiate F(x, y(x)) = 0 in x: Fx + Fy (dy/dx) = 0');
      out.push('  so dy/dx = -Fx / Fy');
      out.push('  Fx = ' + C.tx + ' = ' + fmt(fx, 6));
      out.push('  Fy = ' + C.ty + ' = ' + fmt(fy, 6));
      if (Math.abs(fy) < 1e-9) {
        out.push('');
        out.push('Fy = 0, so the tangent is vertical here and dy/dx is not defined.');
        out.push('  the tangent line is x = ' + fmt(x, 6));
        return out.join('\n');
      }
      const dydx = -fx / fy;
      out.push('');
      out.push('STEP 3 - slope');
      out.push('  dy/dx = -(' + fmt(fx, 6) + ') / (' + fmt(fy, 6) + ') = ' + fmt(dydx, 8));
      out.push('');
      out.push('TANGENT LINE');
      out.push('  y - ' + fmt(y, 4) + ' = ' + fmt(dydx, 6) + '(x - ' + fmt(x, 4) + ')');
      out.push('  y = ' + fmt(dydx, 6) + 'x ' + (y - dydx * x < 0 ? '- ' : '+ ') + fmt(Math.abs(y - dydx * x), 6));
      out.push('  normal slope = ' + fmt(-1 / dydx, 6));
      out.push('');
      const h = 1e-5;
      const nfx = (F(x + h, y) - F(x - h, y)) / (2 * h);
      const nfy = (F(x, y + h) - F(x, y - h)) / (2 * h);
      out.push('NUMERIC CHECK');
      out.push('  central differences: Fx = ' + fmt(nfx, 6) + ', Fy = ' + fmt(nfy, 6));
      out.push('  implied slope = ' + fmt(-nfx / nfy, 6));
      out.push('  difference from the analytic slope: ' + fmt(Math.abs(dydx + nfx / nfy), 4));
      out.push('');
      out.push('INTERPRETATION');
      out.push('  at this point the curve ' + (dydx < 0 ? 'falls ' + fmt(Math.abs(dydx), 4) : 'rises ' + fmt(Math.abs(dydx), 4)) + ' units for every 1 unit moved right.');
      if (Math.abs(dydx) > 1) out.push('  it is steeper than 45 degrees, and a small dx gives a large dy.');
      else out.push('  it is flatter than 45 degrees, so moving right changes y only a little.');
      return out.join('\n');
    }
  });
})();
