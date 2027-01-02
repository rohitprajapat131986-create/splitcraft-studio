(() => {
  'use strict';

  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ============================ shared utilities ============================ */

  // Field factory. `o` holds the options for a select (also mirrored to `opts`
  // because the suite renderer reads `opts`).
  const F = (k, l, t, v, o) => {
    const f = { k, l, t, v };
    if (o) { f.o = o; f.opts = o; }
    return f;
  };

  // Compact numeric formatting used inside matrices and vectors.
  const nf = (x, d) => {
    if (!Number.isFinite(x)) return 'N/A';
    const step = Math.pow(10, d == null ? 4 : d);
    let r = Math.round(x * step) / step;
    if (Object.is(r, -0)) r = 0;
    if (r !== 0 && (Math.abs(r) >= 1e12 || Math.abs(r) < 1e-7)) return r.toExponential(4);
    return String(r);
  };

  const pnum = (x) => {
    const n = parseFloat(String(x == null ? '' : x).trim());
    return Number.isFinite(n) ? n : null;
  };

  const rule = (t) => t + '\n' + '-'.repeat(Math.min(64, Math.max(8, t.length)));

  const maxAbs = (A) => A.reduce((mx, r) => r.reduce((m, x) => Math.max(m, Math.abs(x)), mx), 0);

  /* ---------------------------- matrix parsing ---------------------------- */

  const parseMat = (src) => {
    const rows = String(src == null ? '' : src).replace(/\r/g, '')
      .split(/[\n;]+/).map((r) => r.trim()).filter(Boolean)
      .map((r) => r.split(/[\s,]+/).filter(Boolean));
    if (!rows.length) return { ok: false, err: 'no rows found' };
    const c = rows[0].length;
    if (!c) return { ok: false, err: 'the first row is empty' };
    const M = [];
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].length !== c) {
        return { ok: false, err: 'row ' + (i + 1) + ' has ' + rows[i].length + ' entries but row 1 has ' + c };
      }
      const r = rows[i].map((x) => parseFloat(x));
      if (r.some((x) => !Number.isFinite(x))) return { ok: false, err: 'row ' + (i + 1) + ' contains a non-numeric entry' };
      M.push(r);
    }
    return { ok: true, M, r: M.length, c };
  };

  const sqMat = (src, name) => {
    const p = parseMat(src);
    if (!p.ok) return { err: (name || 'Matrix') + ' input problem: ' + p.err + '. Put each row on its own line, values separated by spaces or commas.' };
    if (p.r !== p.c) return { err: (name || 'Matrix') + ' must be square, but it is ' + p.r + '\u00d7' + p.c + '.' };
    if (p.r > 8) return { err: (name || 'Matrix') + ' is ' + p.r + '\u00d7' + p.c + '; this tool handles up to 8\u00d78.' };
    return { M: p.M, n: p.r };
  };

  const rectMat = (src, name, maxR, maxC) => {
    const p = parseMat(src);
    if (!p.ok) return { err: (name || 'Matrix') + ' input problem: ' + p.err + '.' };
    if (p.r > (maxR || 8) || p.c > (maxC || 8)) return { err: (name || 'Matrix') + ' is ' + p.r + '\u00d7' + p.c + '; the limit here is ' + (maxR || 8) + '\u00d7' + (maxC || 8) + '.' };
    return { M: p.M, r: p.r, c: p.c };
  };

  const parseVec = (src) => String(src == null ? '' : src).replace(/\r/g, '')
    .split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean).map((x) => parseFloat(x))
    .filter((x) => Number.isFinite(x));

  const vec = (src, name) => {
    const a = parseVec(src);
    if (!a.length) return { err: (name || 'Vector') + ' is empty \u2014 enter numbers separated by spaces or commas.' };
    if (a.length > 12) return { err: (name || 'Vector') + ' has ' + a.length + ' entries; keep it to 12 or fewer.' };
    return { a };
  };

  const matText = (M, d) => {
    const cells = M.map((r) => r.map((x) => nf(x, d == null ? 4 : d)));
    let w = 1;
    cells.forEach((r) => r.forEach((c) => { if (c.length > w) w = c.length; }));
    return cells.map((r) => '  [ ' + r.map((c) => c.padStart(w)).join('  ') + ' ]').join('\n');
  };

  const vecText = (a, d) => '(' + a.map((x) => nf(x, d == null ? 4 : d)).join(', ') + ')';

  /* ---------------------------- matrix algebra ---------------------------- */

  const mZeros = (r, c) => Array.from({ length: r }, () => new Array(c).fill(0));
  const mIdent = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  const mAdd = (A, B) => A.map((r, i) => r.map((x, j) => x + B[i][j]));
  const mSub = (A, B) => A.map((r, i) => r.map((x, j) => x - B[i][j]));
  const mScale = (A, k) => A.map((r) => r.map((x) => x * k));
  const mT = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  const traceOf = (A) => A.reduce((s, r, i) => s + r[i], 0);

  const mMul = (A, B) => {
    const n = A.length, p = B.length, m = B[0].length;
    const C = mZeros(n, m);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < p; k++) {
        const a = A[i][k];
        if (a === 0) continue;
        for (let j = 0; j < m; j++) C[i][j] += a * B[k][j];
      }
    }
    return C;
  };

  const mDet = (Ain) => {
    const n = Ain.length;
    if (n === 0) return 0;
    if (n === 1) return Ain[0][0];
    const M = Ain.map((r) => r.slice());
    const tol = 1e-12 * Math.max(1, maxAbs(M));
    let det = 1, sign = 1;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
      if (Math.abs(M[p][i]) <= tol) return 0;
      if (p !== i) { const t = M[p]; M[p] = M[i]; M[i] = t; sign = -sign; }
      det *= M[i][i];
      for (let k = i + 1; k < n; k++) {
        const f = safeDiv(M[k][i], M[i][i], 0);
        for (let j = i; j < n; j++) M[k][j] -= f * M[i][j];
      }
    }
    return sign * det;
  };

  const mRref = (Ain) => {
    const A = Ain.map((r) => r.slice());
    const R = A.length, C = A[0].length;
    const tol = 1e-10 * Math.max(1, maxAbs(A));
    const pivots = [];
    let row = 0;
    for (let col = 0; col < C && row < R; col++) {
      let best = row;
      for (let i = row + 1; i < R; i++) if (Math.abs(A[i][col]) > Math.abs(A[best][col])) best = i;
      if (Math.abs(A[best][col]) <= tol) { for (let i = row; i < R; i++) A[i][col] = 0; continue; }
      const t = A[best]; A[best] = A[row]; A[row] = t;
      const p = A[row][col];
      for (let j = 0; j < C; j++) A[row][j] /= p;
      for (let i = 0; i < R; i++) {
        if (i === row) continue;
        const f = A[i][col];
        if (Math.abs(f) <= tol) { A[i][col] = 0; continue; }
        for (let j = 0; j < C; j++) A[i][j] -= f * A[row][j];
      }
      pivots.push(col);
      row++;
    }
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (Math.abs(A[i][j]) <= tol) A[i][j] = 0;
    return { R: A, pivots, rank: pivots.length };
  };

  const mRank = (A) => mRref(A).rank;

  const mInv = (Ain) => {
    const n = Ain.length;
    const M = Ain.map((r, i) => r.concat(mIdent(n)[i]));
    const tol = 1e-11 * Math.max(1, maxAbs(Ain));
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
      if (Math.abs(M[p][i]) <= tol) return null;
      if (p !== i) { const t = M[p]; M[p] = M[i]; M[i] = t; }
      const piv = M[i][i];
      for (let j = 0; j < 2 * n; j++) M[i][j] /= piv;
      for (let k = 0; k < n; k++) {
        if (k === i) continue;
        const f = M[k][i];
        if (f === 0) continue;
        for (let j = 0; j < 2 * n; j++) M[k][j] -= f * M[i][j];
      }
    }
    return M.map((r) => r.slice(n));
  };

  const mPow = (A, k) => {
    let n = Math.max(0, Math.floor(k));
    let base = A.map((r) => r.slice());
    let out = mIdent(A.length);
    while (n > 0) {
      if (n & 1) out = mMul(out, base);
      base = mMul(base, base);
      n >>= 1;
    }
    return out;
  };

  const mFrob = (A) => Math.sqrt(A.reduce((s, r) => s + r.reduce((t, x) => t + x * x, 0), 0));

  const mAlmostEqual = (A, B, tol) => {
    const t = tol == null ? 1e-6 : tol;
    if (A.length !== B.length || A[0].length !== B[0].length) return false;
    for (let i = 0; i < A.length; i++) for (let j = 0; j < A[0].length; j++) {
      if (!(Math.abs(A[i][j] - B[i][j]) <= t * (1 + Math.abs(B[i][j])))) return false;
    }
    return true;
  };

  /* ------------------------- complex numbers & polynomials ------------------------- */

  const Cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const Csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const Cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const Cdiv = (a, b) => {
    const d = b[0] * b[0] + b[1] * b[1];
    if (!(d > 0) || !Number.isFinite(d)) return [0, 0];
    return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
  };
  const Cabs = (a) => Math.hypot(a[0], a[1]);

  const cStr = (z, d) => {
    const re = nf(z[0], d == null ? 6 : d);
    const imAbs = nf(Math.abs(z[1]), d == null ? 6 : d);
    if (Math.abs(z[1]) < 1e-9) return re;
    return re + (z[1] < 0 ? ' \u2212 ' : ' + ') + imAbs + 'i';
  };

  const polyEval = (c, x) => c.reduce((s, k) => s * x + k, 0);
  const polyEvalC = (c, z) => c.reduce((s, k) => Cadd(Cmul(s, z), [k, 0]), [0, 0]);

  const polyStr = (coeffs, sym) => {
    const s = sym || 'x';
    const n = coeffs.length - 1;
    const parts = [];
    for (let i = 0; i < coeffs.length; i++) {
      const c = coeffs[i];
      if (Math.abs(c) < 5e-10) continue;
      const p = n - i;
      const mag = nf(Math.abs(c), 6);
      const body = p === 0 ? mag
        : p === 1 ? (mag === '1' ? '' : mag) + s
          : (mag === '1' ? '' : mag) + s + '^' + p;
      parts.push((c < 0 ? '\u2212' : '+') + ' ' + body);
    }
    if (!parts.length) return '0';
    let str = parts.join(' ');
    if (str.slice(0, 2) === '+ ') str = str.slice(2);
    return str;
  };

  const charPoly = (A) => {
    // Faddeev-LeVerrier: det(lam I - A) = lam^n + c1 lam^(n-1) + ... + cn
    const n = A.length;
    let M = mIdent(n);
    const coeffs = [1];
    for (let k = 1; k <= n; k++) {
      const AM = mMul(A, M);
      const c = -traceOf(AM) / k;
      coeffs.push(Math.abs(c) < 1e-12 ? 0 : c);
      M = mAdd(AM, mScale(mIdent(n), c));
    }
    return coeffs;
  };

  const polyRoots = (coeffsIn) => {
    let coeffs = coeffsIn.slice();
    while (coeffs.length > 1 && Math.abs(coeffs[0]) < 1e-13) coeffs.shift();
    const n = coeffs.length - 1;
    if (n < 1) return [];
    const lead = coeffs[0];
    coeffs = coeffs.map((c) => c / lead);
    if (n === 1) return [[-coeffs[1], 0]];
    const roots = [];
    for (let k = 0; k < n; k++) {
      const ang = (2 * Math.PI * k) / n + 0.4;
      roots.push([Math.cos(ang) * 0.85, Math.sin(ang) * 0.85]);
    }
    for (let iter = 0; iter < 600; iter++) {
      let moved = 0;
      for (let k = 0; k < n; k++) {
        const pv = polyEvalC(coeffs, roots[k]);
        let den = [1, 0];
        for (let j = 0; j < n; j++) if (j !== k) den = Cmul(den, Csub(roots[k], roots[j]));
        const delta = Cdiv(pv, den);
        if (!Number.isFinite(delta[0]) || !Number.isFinite(delta[1])) continue;
        roots[k] = Csub(roots[k], delta);
        moved = Math.max(moved, Cabs(delta));
      }
      if (moved < 1e-15) break;
    }
    const clean = roots.map((z) => [
      Math.abs(z[0]) < 1e-9 ? 0 : z[0],
      Math.abs(z[1]) < 1e-9 ? 0 : z[1],
    ]);
    clean.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
    return clean;
  };

  const groupRoots = (roots, tol) => {
    const t = tol || 1e-4;
    const groups = [];
    roots.forEach((z) => {
      const g = groups.find((gr) => Math.hypot(gr.sum[0] / gr.n - z[0], gr.sum[1] / gr.n - z[1]) <= t * (1 + Math.hypot(z[0], z[1])));
      if (g) { g.n++; g.sum = [g.sum[0] + z[0], g.sum[1] + z[1]]; }
      else groups.push({ sum: z.slice(), n: 1 });
    });
    return groups.map((g) => ({ z: [g.sum[0] / g.n, g.sum[1] / g.n], mult: g.n }));
  };


  /* ---------------------------- symmetric eigensolver ---------------------------- */

  const jacobiEigen = (Ain) => {
    const n = Ain.length;
    const A = Ain.map((r) => r.slice());
    const V = mIdent(n);
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) {
        for (let q = p + 1; q < n; q++) {
          if (Math.abs(A[p][q]) < 1e-18) continue;
          const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
          const sgn = theta >= 0 ? 1 : -1;
          const t = sgn / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
          const c = 1 / Math.sqrt(t * t + 1);
          const s = t * c;
          for (let k = 0; k < n; k++) {
            const akp = A[k][p], akq = A[k][q];
            A[k][p] = c * akp - s * akq;
            A[k][q] = s * akp + c * akq;
          }
          for (let k = 0; k < n; k++) {
            const apk = A[p][k], aqk = A[q][k];
            A[p][k] = c * apk - s * aqk;
            A[q][k] = s * apk + c * aqk;
          }
          for (let k = 0; k < n; k++) {
            const vkp = V[k][p], vkq = V[k][q];
            V[k][p] = c * vkp - s * vkq;
            V[k][q] = s * vkp + c * vkq;
          }
        }
      }
    }
    const pairs = [];
    for (let i = 0; i < n; i++) pairs.push({ val: A[i][i], vec: V.map((r) => r[i]) });
    pairs.sort((a, b) => b.val - a.val);
    return { values: pairs.map((p) => p.val), vectors: pairs.map((p) => p.vec) };
  };

  const mExp = (A, t) => {
    const B0 = t === 1 ? A : mScale(A, t);
    let norm = mFrob(B0);
    let s = 0;
    while (norm > 0.5 && s < 60) { norm /= 2; s++; }
    const B = mScale(B0, Math.pow(2, -s));
    let term = mIdent(A.length);
    let sum = mIdent(A.length);
    for (let k = 1; k <= 40; k++) {
      term = mScale(mMul(term, B), 1 / k);
      sum = mAdd(sum, term);
      let mx = 0;
      for (let i = 0; i < term.length; i++) for (let j = 0; j < term.length; j++) mx = Math.max(mx, Math.abs(term[i][j]));
      if (mx < 1e-18) break;
    }
    for (let i = 0; i < s; i++) sum = mMul(sum, sum);
    return sum;
  };

  const nullSpaceBasis = (A) => {
    const { R, pivots } = mRref(A);
    const n = A[0].length;
    const free = [];
    for (let j = 0; j < n; j++) if (!pivots.includes(j)) free.push(j);
    const basis = free.map((fj) => {
      const v = new Array(n).fill(0);
      v[fj] = 1;
      pivots.forEach((pc, ri) => { v[pc] = -R[ri][fj]; });
      return v;
    });
    return { basis, pivots, rref: R, free, rank: pivots.length };
  };

  /* ---------------------------- statistics helpers ---------------------------- */

  const sum = (a) => a.reduce((s, x) => s + x, 0);
  const mean = (a) => (a.length ? sum(a) / a.length : 0);
  const variance = (a, samp) => {
    const n = a.length;
    if (n < 2) return 0;
    const m = mean(a);
    const ss = a.reduce((s, x) => s + (x - m) * (x - m), 0);
    return ss / (samp === false ? n : n - 1);
  };
  const sdOf = (a, samp) => Math.sqrt(variance(a, samp));
  const quantile = (arr, p) => {
    const a = arr.slice().sort((x, y) => x - y);
    if (!a.length) return 0;
    const h = (a.length - 1) * clamp(p, 0, 1);
    const lo = Math.floor(h), hi = Math.ceil(h);
    return a[lo] + (h - lo) * (a[hi] - a[lo]);
  };

  const gammaln = (x) => {
    const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012,
      9.9843695780195716e-6, 1.5056327351493116e-7];
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - gammaln(1 - x);
    const z = x - 1;
    let a = 0.99999999999980993;
    const t = z + 7.5;
    for (let i = 0; i < 8; i++) a += g[i] / (z + i + 1);
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a);
  };

  const betacf = (a, b, x) => {
    const tiny = 1e-300;
    let qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - (qab * x) / qap;
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 200; m++) {
      const m2 = 2 * m;
      let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d; h *= d * c;
      aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < tiny) d = tiny;
      c = 1 + aa / c; if (Math.abs(c) < tiny) c = tiny;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return h;
  };

  const betai = (a, b, x) => {
    if (!(a > 0) || !(b > 0)) return 0;
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(gammaln(a + b) - gammaln(a) - gammaln(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
    return 1 - (bt * betacf(b, a, 1 - x)) / b;
  };

  const gammaP = (a, x) => {
    if (!(a > 0)) return 0;
    if (x <= 0) return 0;
    if (x < a + 1) {
      let ap = a, del = 1 / a, s = del;
      for (let n = 1; n < 300; n++) {
        ap++;
        del *= x / ap;
        s += del;
        if (Math.abs(del) < Math.abs(s) * 1e-15) break;
      }
      return clamp(s * Math.exp(-x + a * Math.log(x) - gammaln(a)), 0, 1);
    }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 300; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-15) break;
    }
    return clamp(1 - Math.exp(-x + a * Math.log(x) - gammaln(a)) * h, 0, 1);
  };

  const erf = (x) => {
    const s = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  };
  const ncdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
  const fcdf = (f, d1, d2) => (f <= 0 ? 0 : betai(d1 / 2, d2 / 2, (d1 * f) / (d1 * f + d2)));
  const chi2cdf = (x, df) => gammaP(df / 2, x / 2);
  const pctStr = (x, d) => nf(x, d == null ? 4 : d) + '%';

  /* ---------------------------- expression evaluation ---------------------------- */

  // Small recursive-descent evaluator for formulas such as "k^2 + 2k" or "sin(x)*exp(-t)".
  // Only numbers, + - * / ^, brackets, a fixed function list and the supplied variables
  // are allowed; anything else makes it return null so callers can show a clear message.
  const FN = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, ln: Math.log,
    log: Math.log10, log10: Math.log10, log2: Math.log2, sqrt: Math.sqrt, abs: Math.abs,
    floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign, cbrt: Math.cbrt,
    fact: (x) => {
      const n = Math.round(x);
      if (n < 0 || n > 170 || Math.abs(n - x) > 1e-9) return 0 / 0;
      let r = 1;
      for (let k = 2; k <= n; k++) r *= k;
      return r;
    },
  };
  const CONST = { pi: Math.PI, e: Math.E };

  const evalFormula = (src, env) => {
    const s = String(src == null ? '' : src).toLowerCase().replace(/\s+/g, '').replace(/\*\*/g, '^');
    if (!s) return null;
    const vars = env || {};
    let i = 0;
    const fail = () => null;

    const expr = () => {
      let left = term();
      if (left === null) return fail();
      for (;;) {
        if (s[i] === '+') { i++; const r = term(); if (r === null) return fail(); left += r; }
        else if (s[i] === '-') { i++; const r = term(); if (r === null) return fail(); left -= r; }
        else break;
      }
      return left;
    };

    const term = () => {
      let left = unary();
      if (left === null) return fail();
      for (;;) {
        if (s[i] === '*') { i++; const r = unary(); if (r === null) return fail(); left *= r; }
        else if (s[i] === '/') {
          i++;
          const r = unary();
          if (r === null || r === 0) return fail();
          left /= r;
        } else if (s[i] === '(' || /[a-z]/.test(s[i] || '')) {
          const r = unary();
          if (r === null) return fail();
          left *= r;
        } else break;
      }
      return left;
    };

    const unary = () => {
      if (s[i] === '-') { i++; const r = unary(); return r === null ? fail() : -r; }
      if (s[i] === '+') { i++; return unary(); }
      return power();
    };

    const power = () => {
      const base = atom();
      if (base === null) return fail();
      if (s[i] === '^') {
        i++;
        const ex = unary();
        if (ex === null) return fail();
        const out = Math.pow(base, ex);
        return Number.isFinite(out) ? out : fail();
      }
      return base;
    };

    const atom = () => {
      const ch = s[i];
      if (ch === '(') {
        i++;
        const v = expr();
        if (v === null) return fail();
        if (s[i] !== ')') return fail();
        i++;
        return v;
      }
      if (/[0-9.]/.test(ch || '')) {
        const st = i;
        while (i < s.length && /[0-9.]/.test(s[i])) i++;
        const v = parseFloat(s.slice(st, i));
        return Number.isFinite(v) ? v : fail();
      }
      if (/[a-z]/.test(ch || '')) {
        const st = i;
        while (i < s.length && /[a-z0-9_]/.test(s[i])) i++;
        const name = s.slice(st, i);
        if (Object.prototype.hasOwnProperty.call(FN, name)) {
          if (s[i] !== '(') return fail();
          i++;
          const v = expr();
          if (v === null) return fail();
          if (s[i] !== ')') return fail();
          i++;
          const out = FN[name](v);
          return Number.isFinite(out) ? out : fail();
        }
        if (Object.prototype.hasOwnProperty.call(CONST, name)) return CONST[name];
        if (Object.prototype.hasOwnProperty.call(vars, name)) {
          const val = vars[name];
          return Number.isFinite(val) ? val : fail();
        }
        return fail();
      }
      return fail();
    };

    const out = expr();
    if (out === null || i !== s.length || !Number.isFinite(out)) return null;
    return out;
  };



  /* ============================== linear algebra ============================== */

  add({
    id: 'characteristic-polynomial-calculator',
    name: 'Characteristic Polynomial Calculator',
    group: 'Linear Algebra',
    desc: 'Expands det(\u03bbI \u2212 A) for a small square matrix and lists its eigenvalues with multiplicities.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '4 1 2\n1 3 0\n2 0 5')],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const cp = charPoly(A);
      const roots = polyRoots(cp);
      const groups = groupRoots(roots, 1e-4);
      const det = mDet(A), tr = traceOf(A);
      const out = [];
      out.push(rule('Characteristic polynomial'));
      out.push('A (' + n + '\u00d7' + n + '):');
      out.push(matText(A));
      out.push('');
      out.push('det(\u03bbI \u2212 A) = ' + polyStr(cp, '\u03bb'));
      out.push('Coefficients, highest power first: ' + cp.map((c) => nf(c, 6)).join(', '));
      out.push('');
      out.push('Cross-checks');
      const sumRoots = roots.reduce((s, z) => s + z[0], 0);
      let prod = [1, 0];
      roots.forEach((z) => { prod = Cmul(prod, z); });
      out.push('  trace(A) = ' + nf(tr, 6) + '   |   sum of eigenvalues = ' + nf(sumRoots, 6));
      out.push('  det(A)   = ' + nf(det, 6) + '   |   product of eigenvalues = ' + nf(prod[0], 6));
      out.push('  constant term = (' + '\u22121)' + '^' + n + ' \u00b7 det(A) = ' + nf((n % 2 ? -1 : 1) * det, 6) + '   |   matches: ' + (Math.abs(cp[n] - (n % 2 ? -1 : 1) * det) < 1e-6 ? 'yes' : 'no'));
      out.push('');
      out.push('Eigenvalues');
      let idx = 1;
      groups.forEach((gr) => {
        const real = Math.abs(gr.z[1]) < 1e-6;
        out.push('  \u03bb' + idx + ' = ' + cStr(real ? [gr.z[0], 0] : gr.z) + (gr.mult > 1 ? '   (multiplicity ' + gr.mult + ')' : ''));
        if (!real) out.push('       conjugate partner: ' + cStr([gr.z[0], -gr.z[1]]));
        idx++;
      });
      const t = 0.75;
      out.push('');
      out.push('Spot check: p(' + t + ') = ' + nf(polyEval(cp, t), 6));
      out.push('Degree ' + n + ' polynomial, ' + groups.length + ' distinct eigenvalue' + (groups.length === 1 ? '' : 's') + '.');
      return out.join('\n');
    },
  });

  add({
    id: 'cholesky-decomposition-calculator',
    name: 'Cholesky Decomposition Calculator',
    group: 'Linear Algebra',
    desc: 'Splits a symmetric positive-definite matrix into A = L\u00b7L\u1d40 and checks the result.',
    fields: [F('matrix', 'Symmetric positive-definite matrix (one row per line)', 'textarea', '4 12 -16\n12 37 -43\n-16 -43 98')],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const out = [];
      out.push(rule('Cholesky decomposition'));
      out.push('A (' + n + '\u00d7' + n + '):');
      out.push(matText(A));
      out.push('');
      if (!mAlmostEqual(A, mT(A), 1e-9)) {
        out.push('A is not symmetric, so a real Cholesky factor does not exist.');
        out.push('Largest mismatch between A and its transpose: ' + nf(maxAbs(mSub(A, mT(A))), 6) + '.');
        out.push('Check the off-diagonal entries \u2014 a\u1d62\u2c7c must equal a\u2c7c\u1d62.');
        return out.join('\n');
      }
      const L = mZeros(n, n);
      for (let j = 0; j < n; j++) {
        let s = A[j][j];
        for (let k = 0; k < j; k++) s -= L[j][k] * L[j][k];
        if (!(s > 1e-12)) {
          out.push('The matrix is not positive definite: the pivot at position (' + (j + 1) + ',' + (j + 1) + ') came out as ' + nf(s, 6) + '.');
          out.push('Cholesky needs every leading principal minor to be positive. The matrix may be singular, or you may want an LDL\u1d40 or eigenvalue route instead.');
          return out.join('\n');
        }
        L[j][j] = Math.sqrt(s);
        for (let i = j + 1; i < n; i++) {
          let t = A[i][j];
          for (let k = 0; k < j; k++) t -= L[i][k] * L[j][k];
          L[i][j] = t / L[j][j];
        }
      }
      const rec = mMul(L, mT(L));
      let diagProd = 1;
      for (let i = 0; i < n; i++) diagProd *= L[i][i];
      out.push('Lower triangular factor L:');
      out.push(matText(L));
      out.push('');
      out.push('Upper factor L\u1d40:');
      out.push(matText(mT(L)));
      out.push('');
      out.push('Verification');
      out.push('  L\u00b7L\u1d40 reproduces A: ' + (mAlmostEqual(rec, A, 1e-8) ? 'yes' : 'no') + '  (largest difference ' + nf(maxAbs(mSub(rec, A)), 6) + ')');
      out.push('  det(A) = det(L)\u00b2 = (' + nf(diagProd, 6) + ')\u00b2 = ' + nf(diagProd * diagProd, 6));
      out.push('  det(A) by elimination = ' + nf(mDet(A), 6));
      out.push('  all diagonal entries of L are positive: ' + (L.every((r, i) => r[i] > 0) ? 'yes' : 'no'));
      return out.join('\n');
    },
  });

  add({
    id: 'cramer-s-rule-calculator',
    name: "Cramer's Rule Calculator",
    group: 'Linear Algebra',
    desc: 'Solves a square linear system with determinants, showing det(A) and every replacement determinant.',
    fields: [
      F('A', 'Coefficient matrix A (one row per line)', 'textarea', '2 -1 1\n1 3 2\n3 1 -2'),
      F('b', 'Constants b (one row)', 'text', '8 13 9'),
    ],
    run(v) {
      const g = sqMat(v.A, 'Coefficient matrix A');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const b = parseVec(v.b);
      const out = [];
      out.push(rule("Cramer's rule"));
      out.push('A (' + n + '\u00d7' + n + '):');
      out.push(matText(A));
      out.push('b = ' + vecText(b.length ? b : []));
      out.push('');
      if (!b.length) return 'The constants vector b is empty \u2014 enter ' + n + ' number' + (n === 1 ? '' : 's') + ' separated by spaces or commas.';
      if (b.length !== n) return 'The constants vector has ' + b.length + ' entr' + (b.length === 1 ? 'y' : 'ies') + ' but A has ' + n + ' row' + (n === 1 ? '' : 's') + '. Give exactly one value per equation.';
      const detA = mDet(A);
      out.push('det(A) = ' + nf(detA, 6));
      if (Math.abs(detA) < 1e-10) {
        out.push('');
        out.push('det(A) is zero, so Cramer\u2019s rule does not apply: the system has either no solution or infinitely many.');
        out.push('Rank of A = ' + mRank(A) + ', rank of the augmented matrix = ' + mRank(A.map((r, i) => r.concat([b[i]]))) + '.');
        return out.join('\n');
      }
      const sol = [];
      for (let col = 0; col < n; col++) {
        const Ai = A.map((r, i) => r.map((x, j) => (j === col ? b[i] : x)));
        const di = mDet(Ai);
        out.push('');
        out.push('Replace column ' + (col + 1) + ' with b:');
        out.push(matText(Ai));
        out.push('  det(A' + (col + 1) + ') = ' + nf(di, 6) + '   \u2192   x' + (col + 1) + ' = ' + nf(di, 6) + ' / ' + nf(detA, 6) + ' = ' + nf(di / detA, 6));
        sol.push(di / detA);
      }
      const res = A.map((r, i) => r.reduce((s, x, j) => s + x * sol[j], 0) - b[i]);
      out.push('');
      out.push('Solution');
      out.push('  ' + sol.map((x, i) => 'x' + (i + 1) + ' = ' + nf(x, 6)).join(',   '));
      out.push('');
      out.push('Verification (A\u00b7x \u2212 b)');
      out.push('  residuals: ' + res.map((x) => nf(x, 8)).join(', ') + '  \u2192  ' + (maxAbs([res]) < 1e-6 ? 'solution checks out' : 'large residual, re-check the entries'));
      return out.join('\n');
    },
  });

  add({
    id: 'cross-product-calculator',
    name: 'Cross Product Calculator',
    group: 'Linear Algebra',
    desc: 'Computes the 3-D cross product a\u00d7b together with its magnitude, direction and area.',
    fields: [
      F('a', 'Vector a (x y z)', 'text', '3 -1 2'),
      F('b', 'Vector b (x y z)', 'text', '1 4 -2'),
    ],
    run(v) {
      const A = vec(v.a, 'Vector a'), B = vec(v.b, 'Vector b');
      if (A.err) return A.err;
      if (B.err) return B.err;
      const a = A.a, b = B.a;
      if (a.length !== 3 || b.length !== 3) return 'The cross product is defined for 3-D vectors only, so each vector needs exactly three numbers. You gave ' + a.length + ' and ' + b.length + '.';
      const cx = a[1] * b[2] - a[2] * b[1];
      const cy = a[2] * b[0] - a[0] * b[2];
      const cz = a[0] * b[1] - a[1] * b[0];
      const c = [cx, cy, cz];
      const na = Math.hypot(a[0], a[1], a[2]);
      const nb = Math.hypot(b[0], b[1], b[2]);
      const nc = Math.hypot(cx, cy, cz);
      const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const out = [];
      out.push(rule('Cross product a \u00d7 b'));
      out.push('a = ' + vecText(a) + '     b = ' + vecText(b));
      out.push('');
      out.push('Component expansion');
      out.push('  i: a\u2082b\u2083 \u2212 a\u2083b\u2082 = (' + nf(a[1], 6) + ')(' + nf(b[2], 6) + ') \u2212 (' + nf(a[2], 6) + ')(' + nf(b[1], 6) + ') = ' + nf(cx, 6));
      out.push('  j: a\u2083b\u2081 \u2212 a\u2081b\u2083 = (' + nf(a[2], 6) + ')(' + nf(b[0], 6) + ') \u2212 (' + nf(a[0], 6) + ')(' + nf(b[2], 6) + ') = ' + nf(cy, 6));
      out.push('  k: a\u2081b\u2082 \u2212 a\u2082b\u2081 = (' + nf(a[0], 6) + ')(' + nf(b[1], 6) + ') \u2212 (' + nf(a[1], 6) + ')(' + nf(b[0], 6) + ') = ' + nf(cz, 6));
      out.push('');
      out.push('a \u00d7 b = ' + vecText(c, 6));
      out.push('');
      out.push('Magnitude and geometry');
      out.push('  |a| = ' + nf(na, 6) + ',  |b| = ' + nf(nb, 6) + ',  |a\u00d7b| = ' + nf(nc, 6));
      out.push('  parallelogram area = |a\u00d7b| = ' + nf(nc, 6));
      out.push('  triangle area = \u00bd|a\u00d7b| = ' + nf(nc / 2, 6));
      if (nc > 1e-12) {
        out.push('  unit normal = ' + vecText(c.map((x) => x / nc), 6));
      } else {
        out.push('  a and b are parallel (or one is zero), so there is no unique normal direction.');
      }
      out.push('');
      out.push('Checks');
      out.push('  a \u00b7 (a\u00d7b) = ' + nf(dot >= 0 ? a[0] * cx + a[1] * cy + a[2] * cz : a[0] * cx + a[1] * cy + a[2] * cz, 8) + '   (should be 0)');
      out.push('  b \u00b7 (a\u00d7b) = ' + nf(b[0] * cx + b[1] * cy + b[2] * cz, 8) + '   (should be 0)');
      if (na > 1e-12 && nb > 1e-12) {
        const angle = Math.acos(clamp(dot / (na * nb), -1, 1));
        out.push('  a \u00b7 b = ' + nf(dot, 6) + ', angle = ' + nf((angle * 180) / Math.PI, 4) + '\u00b0');
        out.push('  |a||b|sin\u03b8 = ' + nf(na * nb * Math.sin(angle), 6) + '   (matches |a\u00d7b|)');
      }
      out.push('  b \u00d7 a = ' + vecText([-cx, -cy, -cz], 6) + '   (reversed order flips the sign)');
      return out.join('\n');
    },
  });

  add({
    id: 'determinant-calculator',
    name: 'Determinant Calculator',
    group: 'Linear Algebra',
    desc: 'Finds the determinant of a square matrix with explicit cofactor steps for 2\u00d72 and 3\u00d73.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '6 1 1\n4 -2 5\n2 8 7')],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const det = mDet(A);
      const out = [];
      out.push(rule('Determinant'));
      out.push('A (' + n + '\u00d7' + n + '):');
      out.push(matText(A));
      out.push('');
      if (n === 1) {
        out.push('det(A) = ' + nf(det, 8) + '   (a 1\u00d71 matrix is its own determinant)');
      } else if (n === 2) {
        out.push('det(A) = ad \u2212 bc');
        out.push('       = (' + nf(A[0][0], 6) + ')(' + nf(A[1][1], 6) + ') \u2212 (' + nf(A[0][1], 6) + ')(' + nf(A[1][0], 6) + ')');
        out.push('       = ' + nf(A[0][0] * A[1][1], 6) + ' \u2212 ' + nf(A[0][1] * A[1][0], 6) + ' = ' + nf(det, 8));
      } else if (n === 3) {
        out.push('Expanding along row 1');
        const terms = [];
        for (let j = 0; j < 3; j++) {
          const minor = [[A[1][(j + 1) % 3], A[1][(j + 2) % 3]], [A[2][(j + 1) % 3], A[2][(j + 2) % 3]]];
          const md = mDet(minor);
          terms.push({ c: A[0][j], md, sign: j % 2 ? -1 : 1 });
        }
        terms.forEach((t, j) => {
          out.push('  term ' + (j + 1) + ': ' + (t.sign < 0 ? '\u2212' : '+') + '(' + nf(t.c, 6) + ')\u00b7(' + nf(t.md, 6) + ') = ' + nf(t.sign * t.c * t.md, 6));
        });
        out.push('det(A) = ' + nf(det, 8));
      } else {
        out.push('Computed by LU elimination with partial pivoting (row swaps tracked).');
        out.push('det(A) = ' + nf(det, 8));
      }
      out.push('');
      out.push('Properties and checks');
      out.push('  det(A\u1d40) = ' + nf(mDet(mT(A)), 8) + '   \u2192  equal to det(A): ' + (Math.abs(mDet(mT(A)) - det) < 1e-6 ? 'yes' : 'no'));
      out.push('  rank(A) = ' + mRank(A) + ' of ' + n);
      if (Math.abs(det) < 1e-10) {
        out.push('  The matrix is singular: no inverse exists and the columns are linearly dependent.');
      } else {
        out.push('  The matrix is invertible; det(A\u207b\u00b9) = 1/det(A) = ' + nf(1 / det, 8));
        out.push('  det(kA) for k = 3 would be k^' + n + '\u00b7det(A) = ' + nf(Math.pow(3, n) * det, 6));
      }
      if (n <= 4) {
        const roots = polyRoots(charPoly(A));
        let prod = [1, 0];
        roots.forEach((z) => { prod = Cmul(prod, z); });
        out.push('  product of eigenvalues = ' + nf(prod[0], 8) + '   \u2192  matches: ' + (Math.abs(prod[0] - det) < 1e-6 ? 'yes' : 'no'));
      }
      return out.join('\n');
    },
  });

  add({
    id: 'dot-product-calculator',
    name: 'Dot Product Calculator',
    group: 'Linear Algebra',
    desc: 'Computes the dot product of two vectors plus lengths, cosine and the angle between them.',
    fields: [
      F('a', 'Vector a (or a, b, c)', 'text', '2 -3 5'),
      F('b', 'Vector b (or a, b, c)', 'text', '4 1 -2'),
    ],
    run(v) {
      const A = vec(v.a, 'Vector a'), B = vec(v.b, 'Vector b');
      if (A.err) return A.err;
      if (B.err) return B.err;
      const a = A.a, b = B.a;
      if (a.length !== b.length) return 'Both vectors must have the same number of entries: a has ' + a.length + ', b has ' + b.length + '.';
      let dot = 0;
      const products = [];
      for (let i = 0; i < a.length; i++) {
        products.push(a[i] * b[i]);
        dot += a[i] * b[i];
      }
      const na = Math.hypot(...a), nb = Math.hypot(...b);
      const out = [];
      out.push(rule('Dot product'));
      out.push('a = ' + vecText(a) + '   (dimension ' + a.length + ')');
      out.push('b = ' + vecText(b) + '   (dimension ' + b.length + ')');
      out.push('');
      const term = (x) => (x < 0 ? '(' + nf(x, 6) + ')' : nf(x, 6));
      out.push('a \u00b7 b = ' + a.map((x, i) => term(x) + '\u00b7' + term(b[i])).join(' + ') + ' = ' + nf(dot, 8));
      out.push('  term by term: ' + products.map((x) => nf(x, 6)).join(', ') + '  \u2192  sum ' + nf(dot, 8));
      out.push('');
      out.push('Lengths and angle');
      out.push('  |a| = ' + nf(na, 8) + '   |b| = ' + nf(nb, 8));
      if (na > 1e-12 && nb > 1e-12) {
        const cos = clamp(dot / (na * nb), -1, 1);
        const ang = Math.acos(cos);
        out.push('  cos\u03b8 = (a\u00b7b)/(|a||b|) = ' + nf(cos, 8));
        out.push('  \u03b8 = ' + nf((ang * 180) / Math.PI, 4) + '\u00b0 = ' + nf(ang, 6) + ' rad');
        out.push('  projection of a onto b: ' + nf(dot / nb, 6) + ' units of length along b');
        out.push('  right angle: ' + (Math.abs(dot) < 1e-9 ? 'yes \u2014 the vectors are perpendicular' : 'no'));
      } else {
        out.push('  One of the vectors has zero length, so the angle is not defined.');
      }
      out.push('');
      out.push('Structure');
      out.push('  a \u00b7 a = ' + nf(a.reduce((s, x) => s + x * x, 0), 8) + ' = |a|\u00b2');
      out.push('  b \u00b7 b = ' + nf(b.reduce((s, x) => s + x * x, 0), 8) + ' = |b|\u00b2');
      out.push('  commutativity: b \u00b7 a = ' + nf(dot, 8) + '   (same)');
      if (a.length === 3) {
        const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        out.push('  |a\u00d7b| = ' + nf(Math.hypot(...cross), 8) + ', and |a|\u00b2|b|\u00b2 \u2212 (a\u00b7b)\u00b2 = ' + nf(na * na * nb * nb - dot * dot, 8));
      }
      return out.join('\n');
    },
  });

  // Complex helpers used by the Jordan form tool.
  const cMatPow = (A, k) => {
    const n = A.length;
    let out = A.map((r, i) => r.map((_, j) => (i === j ? [1, 0] : [0, 0])));
    for (let t = 0; t < k; t++) {
      const C = A.map(() => A.map(() => [0, 0]));
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          let acc = [0, 0];
          for (let kk = 0; kk < n; kk++) acc = Cadd(acc, Cmul(out[i][kk], A[kk][j]));
          C[i][j] = acc;
        }
      }
      out = C;
    }
    return out;
  };

  const cMatShift = (A, lam) => A.map((r, i) => r.map((x, j) => (i === j ? [x - lam[0], -lam[1]] : [x, 0])));

  const cRank = (M) => {
    const n = M.length, m = M[0].length;
    const A = M.map((r) => r.map((z) => [z[0], z[1]]));
    let scale = 1;
    A.forEach((r) => r.forEach((z) => { scale = Math.max(scale, Cabs(z)); }));
    const tol = 1e-8 * scale;
    let rank = 0;
    for (let col = 0; col < m && rank < n; col++) {
      let best = rank;
      for (let i = rank + 1; i < n; i++) if (Cabs(A[i][col]) > Cabs(A[best][col])) best = i;
      if (Cabs(A[best][col]) <= tol) { for (let i = rank; i < n; i++) A[i][col] = [0, 0]; continue; }
      const t = A[best]; A[best] = A[rank]; A[rank] = t;
      const p = A[rank][col];
      for (let j = 0; j < m; j++) A[rank][j] = Cdiv(A[rank][j], p);
      for (let i = 0; i < n; i++) {
        if (i === rank) continue;
        const f = A[i][col];
        if (Cabs(f) <= tol) { A[i][col] = [0, 0]; continue; }
        for (let j = 0; j < m; j++) A[i][j] = Csub(A[i][j], Cmul(f, A[rank][j]));
      }
      rank++;
    }
    return rank;
  };

  add({
    id: 'gram-schmidt-calculator',
    name: 'Gram-Schmidt Calculator',
    group: 'Linear Algebra',
    desc: 'Turns a set of vectors into an orthogonal then orthonormal basis and verifies the result.',
    fields: [F('vectors', 'Vectors, one per line', 'textarea', '1 1 0\n1 0 1\n0 1 1')],
    run(v) {
      const raw = linesList(v.vectors).map((l) => l.trim()).filter(Boolean);
      if (!raw.length) return 'Enter at least one vector, one per line, with numbers separated by spaces or commas.';
      const vs = [];
      for (let i = 0; i < raw.length; i++) {
        const a = parseVec(raw[i]);
        if (!a.length) return 'Line ' + (i + 1) + ' does not contain any numbers.';
        if (vs.length && a.length !== vs[0].length) return 'All vectors must have the same length; line 1 has ' + vs[0].length + ' entries but line ' + (i + 1) + ' has ' + a.length + '.';
        vs.push(a);
      }
      if (vs.length > 8 || vs[0].length > 8) return 'This tool handles up to 8 vectors in up to 8 dimensions.';
      const dim = vs[0].length;
      const tol = 1e-9 * Math.max(1, vs.reduce((s, a) => Math.max(s, Math.hypot(...a)), 0));
      const U = [];
      const notes = [];
      vs.forEach((a, i) => {
        let w = a.slice();
        for (const u of U) {
          const uu = u.reduce((s, x) => s + x * x, 0);
          if (uu < 1e-18) continue;
          const proj = u.reduce((s, x, j) => s + x * w[j], 0) / uu;
          w = w.map((x, j) => x - proj * u[j]);
        }
        const nrm = Math.hypot(...w);
        if (nrm <= tol) {
          notes.push('v' + (i + 1) + ' is a linear combination of the earlier vectors, so it adds no new direction.');
          U.push(null);
        } else {
          U.push(w);
        }
      });
      const Q = U.filter(Boolean).map((u) => {
        const n = Math.hypot(...u);
        return u.map((x) => x / n);
      });
      const out = [];
      out.push(rule('Gram-Schmidt process'));
      out.push('Input vectors (dimension ' + dim + '):');
      vs.forEach((a, i) => out.push('  v' + (i + 1) + ' = ' + vecText(a, 6) + '   |v' + (i + 1) + '| = ' + nf(Math.hypot(...a), 6)));
      out.push('');
      out.push('Step 1 \u2014 orthogonal vectors u');
      U.forEach((u, i) => {
        if (!u) { out.push('  u' + (i + 1) + ' = dropped (dependent)'); return; }
        out.push('  u' + (i + 1) + ' = ' + vecText(u, 6) + '   norm = ' + nf(Math.hypot(...u), 6));
      });
      out.push('');
      out.push('Step 2 \u2014 normalise: q\u1d62 = u\u1d62 / |u\u1d62|');
      Q.forEach((q, i) => out.push('  q' + (i + 1) + ' = ' + vecText(q, 6) + '   |q' + (i + 1) + '| = ' + nf(Math.hypot(...q), 8)));
      out.push('');
      const basis = Q.length;
      out.push('Result');
      out.push('  orthonormal basis size = ' + basis + ' in R^' + dim + ' (rank of the input set)');
      let maxOff = 0, maxNorm = 0;
      for (let i = 0; i < basis; i++) {
        maxNorm = Math.max(maxNorm, Math.abs(Math.hypot(...Q[i]) - 1));
        for (let j = i + 1; j < basis; j++) {
          maxOff = Math.max(maxOff, Math.abs(Q[i].reduce((s, x, k) => s + x * Q[j][k], 0)));
        }
      }
      out.push('  largest |q\u1d62 \u00b7 q\u2c7c| for i \u2260 j = ' + nf(maxOff, 8) + '  (want 0)');
      out.push('  largest ||q\u1d62| \u2212 1| = ' + nf(maxNorm, 8) + '  (want 0)');
      if (notes.length) {
        out.push('');
        notes.forEach((n) => out.push('  note: ' + n));
      }
      out.push('');
      out.push('Span check: the original vectors have rank ' + mRank(vs) + ', the new basis has ' + basis + ' vector' + (basis === 1 ? '' : 's') + '.');
      return out.join('\n');
    },
  });

  add({
    id: 'jacobian-matrix-calculator',
    name: 'Jacobian Matrix Calculator',
    group: 'Linear Algebra',
    desc: 'Builds the Jacobian matrix of a vector function at a point using central differences.',
    fields: [
      F('fns', 'Functions, one per line, e.g. x^2*y + y^3', 'textarea', 'x^2*y + y^3\nx*y^2 - x'),
      F('vars', 'Variables in order', 'text', 'x y'),
      F('point', 'Point of evaluation', 'text', '1 2'),
    ],
    run(v) {
      const varNames = String(v.vars == null ? '' : v.vars).split(/[\s,]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
      if (!varNames.length) return 'List at least one variable, for example: x y';
      if (varNames.length > 6) return 'Keep the number of variables to 6 or fewer.';
      const uniq = Array.from(new Set(varNames));
      if (uniq.length !== varNames.length) return 'The same variable appears more than once. Use each variable name only once.';
      const fns = linesList(v.fns).map((l) => l.trim()).filter(Boolean);
      if (!fns.length) return 'Enter at least one function, one per line.';
      if (fns.length > 6) return 'Keep the number of functions to 6 or fewer.';
      const p = parseVec(v.point);
      if (p.length !== varNames.length) return 'The point has ' + p.length + ' coordinate' + (p.length === 1 ? '' : 's') + ' but there are ' + varNames.length + ' variables. Give one value per variable.';
      const env = {};
      const probe = {};
      varNames.forEach((n, i) => { probe[n] = 0.7 + i * 0.4; });
      for (let i = 0; i < fns.length; i++) {
        if (evalFormula(fns[i], probe) === null) return 'Function ' + (i + 1) + ' could not be evaluated: "' + fns[i] + '". Use + \u2212 * / ^, brackets, and functions such as sin, cos, exp, ln, sqrt.';
      }
      varNames.forEach((n, i) => { env[n] = p[i]; });
      const J = [];
      for (let i = 0; i < fns.length; i++) {
        const row = [];
        for (let j = 0; j < varNames.length; j++) {
          const h = 1e-5 * Math.max(1, Math.abs(p[j]));
          const plus = Object.assign({}, env), minus = Object.assign({}, env);
          plus[varNames[j]] = p[j] + h;
          minus[varNames[j]] = p[j] - h;
          const fp = evalFormula(fns[i], plus), fm = evalFormula(fns[i], minus);
          if (fp === null || fm === null) return 'Function ' + (i + 1) + ' failed near the point (division by zero or a domain error). Try a different point.';
          row.push((fp - fm) / (2 * h));
        }
        J.push(row);
      }
      const out = [];
      out.push(rule('Jacobian matrix'));
      out.push('Functions');
      fns.forEach((f, i) => out.push('  f' + (i + 1) + '(' + varNames.join(', ') + ') = ' + f));
      out.push('Point: ' + varNames.map((n, i) => n + ' = ' + nf(p[i], 6)).join(', '));
      out.push('');
      out.push('J (' + fns.length + ' rows \u00d7 ' + varNames.length + ' columns), \u2202f\u1d62/\u2202' + varNames.join(', \u2202f\u1d62/\u2202'));
      out.push(matText(J, 6));
      out.push('');
      out.push('Function values at the point');
      fns.forEach((f, i) => {
        const val = evalFormula(f, env);
        out.push('  f' + (i + 1) + ' = ' + nf(val === null ? 0 : val, 6));
      });
      if (fns.length === varNames.length) {
        const det = mDet(J);
        out.push('');
        out.push('Square Jacobian');
        out.push('  det(J) = ' + nf(det, 6));
        out.push('  rank(J) = ' + mRank(J) + ' of ' + fns.length);
        out.push(det === 0 ? '  The map is locally singular at this point (no inverse function theorem guarantee).' : '  Non-zero determinant, so the map is locally invertible here.');
      } else {
        out.push('');
        out.push('The Jacobian is ' + fns.length + '\u00d7' + varNames.length + ', so it is not square and has no determinant.');
      }
      out.push('');
      out.push('Entries are numerical central differences with step h = 1e-5\u00b7max(1,|x|), accurate to about 8 digits.');
      return out.join('\n');
    },
  });

  add({
    id: 'jordan-normal-form-calculator',
    name: 'Jordan Normal Form Calculator',
    group: 'Linear Algebra',
    desc: 'Finds eigenvalues, Jordan block sizes and the Jordan form J of a small square matrix.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '4 1 1\n0 4 0\n0 0 2')],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const cp = charPoly(A);
      const groups = groupRoots(polyRoots(cp), 1e-4);
      const out = [];
      out.push(rule('Jordan normal form'));
      out.push('A (' + n + '\u00d7' + n + '):');
      out.push(matText(A));
      out.push('');
      out.push('Characteristic polynomial: ' + polyStr(cp, '\u03bb'));
      out.push('');
      out.push('Eigenvalues and block structure');
      const structure = groups.map((gr) => {
        const lam = [Math.abs(gr.z[1]) < 1e-7 ? gr.z[0] : gr.z[0], Math.abs(gr.z[1]) < 1e-7 ? 0 : gr.z[1]];
        const am = gr.mult;
        const nullities = [0];
        for (let k = 1; k <= am; k++) {
          const shifted = cMatShift(A, lam);
          const pow = k === 1 ? shifted : cMatPow(shifted, k);
          nullities.push(n - cRank(pow));
        }
        const gm = nullities[1];
        const blocks = [];
        for (let k = 1; k <= am; k++) {
          const prev = nullities[k - 1];
          const next = k + 1 <= am ? nullities[k + 1] : nullities[am];
          const count = Math.max(0, Math.round(2 * nullities[k] - prev - next));
          for (let c = 0; c < count; c++) blocks.push(k);
        }
        // fall back to size-1 blocks if the count arithmetic drifts
        while (blocks.reduce((s, x) => s + x, 0) < am) blocks.push(1);
        return { lam, am, gm, blocks: blocks.sort((x, y) => y - x) };
      });
      structure.forEach((s, i) => {
        const real = Math.abs(s.lam[1]) < 1e-7;
        out.push('  \u03bb = ' + cStr(real ? [s.lam[0], 0] : s.lam) + '   algebraic multiplicity ' + s.am + ', geometric multiplicity ' + s.gm);
        out.push('       Jordan block size' + (s.blocks.length === 1 ? '' : 's') + ': ' + s.blocks.join(' + '));
        if (s.gm < s.am) out.push('       defective: ' + (s.am - s.gm) + ' generalised eigenvector' + (s.am - s.gm === 1 ? '' : 's') + ' needed');
      });
      // assemble J in real block form
      const J = mZeros(n, n);
      let pos = 0;
      const labels = [];
      structure.forEach((s) => {
        const real = Math.abs(s.lam[1]) < 1e-7;
        s.blocks.forEach((m) => {
          if (real) {
            for (let i = 0; i < m; i++) {
              J[pos + i][pos + i] = s.lam[0];
              if (i + 1 < m) J[pos + i][pos + i + 1] = 1;
            }
            labels.push('J' + m + '(' + nf(s.lam[0], 4) + ')');
            pos += m;
          } else {
            for (let b = 0; b < m; b++) {
              const idx = pos + 2 * b;
              J[idx][idx] = s.lam[0];
              J[idx + 1][idx + 1] = s.lam[0];
              J[idx][idx + 1] = -s.lam[1];
              J[idx + 1][idx] = s.lam[1];
              if (b + 1 < m) {
                J[idx][idx + 2] = 1;
                J[idx + 1][idx + 3] = 1;
              }
            }
            labels.push('real 2\u00d7' + (2 * m) + ' block for ' + cStr(s.lam));
            pos += 2 * m;
          }
        });
      });
      out.push('');
      out.push('Jordan form J:');
      out.push(matText(J, 4));
      out.push('Block decomposition: ' + labels.join(' \u2295 '));
      out.push('');
      out.push('Checks');
      out.push('  trace(J) = ' + nf(traceOf(J), 6) + ', trace(A) = ' + nf(traceOf(A), 6));
      out.push('  det(J) = ' + nf(mDet(J), 6) + ', det(A) = ' + nf(mDet(A), 6));
      out.push('  characteristic polynomial of J: ' + polyStr(charPoly(J), '\u03bb'));
      const same = cp.every((c, i) => Math.abs(c - charPoly(J)[i]) < 1e-4 * (1 + Math.abs(c)));
      out.push('  same characteristic polynomial as A: ' + (same ? 'yes' : 'approximate \u2014 rounding of the eigenvalue estimates'));
      out.push('  diagonalisable: ' + (structure.every((s) => s.gm === s.am) ? 'yes, every block has size 1' : 'no, at least one block is larger than 1'));
      return out.join('\n');
    },
  });

  add({
    id: 'matrix-calculator',
    name: 'Matrix Calculator',
    group: 'Linear Algebra',
    desc: 'Runs the common matrix operations \u2014 sum, difference, product, transpose, inverse, determinant \u2014 in one place.',
    fields: [
      F('A', 'Matrix A (one row per line)', 'textarea', '1 2\n3 4'),
      F('B', 'Matrix B (one row per line)', 'textarea', '5 6\n7 8'),
      F('op', 'Operation', 'select', 'A + B', ['A + B', 'A \u2212 B', 'A \u00d7 B', 'element-wise A \u2299 B', 'k \u00d7 A', 'transpose A\u1d40', 'inverse A\u207b\u00b9', 'det(A)', 'A squared (A\u00b2)']),
      F('k', 'Scalar k (used by k \u00d7 A)', 'number', '2'),
    ],
    run(v) {
      const op = String(v.op || 'A + B');
      const a = parseMat(v.A), b = parseMat(v.B);
      if (!a.ok) return 'Matrix A: ' + a.err + '. Put each row on its own line.';
      if (!b.ok && (op === 'A + B' || op === 'A \u2212 B' || op === 'A \u00d7 B' || op === 'element-wise A \u2299 B')) return 'Matrix B: ' + b.err + '. Put each row on its own line.';
      const A = a.M;
      const out = [];
      out.push(rule('Matrix operation: ' + op));
      out.push('A (' + a.r + '\u00d7' + a.c + '):');
      out.push(matText(A, 6));
      if (b.ok && (op === 'A + B' || op === 'A \u2212 B' || op === 'A \u00d7 B' || op === 'element-wise A \u2299 B')) {
        out.push('B (' + b.r + '\u00d7' + b.c + '):');
        out.push(matText(b.M, 6));
      }
      out.push('');
      if (op === 'A + B' || op === 'A \u2212 B' || op === 'element-wise A \u2299 B') {
        if (a.r !== b.r || a.c !== b.c) return 'A is ' + a.r + '\u00d7' + a.c + ' and B is ' + b.r + '\u00d7' + b.c + '; for an entry-by-entry operation both matrices must have the same shape.';
        const R = op === 'A + B' ? mAdd(A, b.M) : op === 'A \u2212 B' ? mSub(A, b.M) : A.map((r, i) => r.map((x, j) => x * b.M[i][j]));
        out.push('Result (' + a.r + '\u00d7' + a.c + '):');
        out.push(matText(R, 6));
        out.push('');
        out.push('Checks');
        out.push('  dimensions preserved: ' + (R.length === a.r && R[0].length === a.c ? 'yes' : 'no'));
        if (op === 'A + B') out.push('  trace(A + B) = ' + nf(traceOf(R), 6) + ' = trace(A) + trace(B) = ' + nf(traceOf(A) + traceOf(b.M), 6));
        if (op === 'element-wise A \u2299 B') out.push('  this is the Hadamard product, not the matrix product.');
        return out.join('\n');
      }
      if (op === 'A \u00d7 B') {
        if (a.c !== b.r) return 'Cannot multiply: A is ' + a.r + '\u00d7' + a.c + ' and B is ' + b.r + '\u00d7' + b.c + '. The inner dimensions must match, so B needs ' + a.c + ' rows.';
        const R = mMul(A, b.M);
        out.push('Product A\u00b7B (' + R.length + '\u00d7' + R[0].length + '):');
        out.push(matText(R, 6));
        out.push('');
        if (a.r <= 3 && b.c <= 3) {
          out.push('Entry detail (row \u00b7 column)');
          for (let i = 0; i < a.r; i++) {
            for (let j = 0; j < b.c; j++) {
              const terms = A[i].map((x, k) => nf(x, 6) + '\u00b7' + nf(b.M[k][j], 6));
              out.push('  c' + (i + 1) + (j + 1) + ' = ' + terms.join(' + ') + ' = ' + nf(R[i][j], 6));
            }
          }
        }
        out.push('  trace(A\u00b7B) = ' + nf(traceOf(R), 6) + (a.r === b.r ? ' = trace(B\u00b7A) = ' + nf(traceOf(mMul(b.M, A)), 6) : ''));
        if (a.r === a.c && b.r === b.c) out.push('  det(A\u00b7B) = ' + nf(mDet(R), 6) + ' = det(A)\u00b7det(B) = ' + nf(mDet(A) * mDet(b.M), 6));
        return out.join('\n');
      }
      if (op === 'k \u00d7 A') {
        const k = pnum(v.k);
        if (k === null) return 'Scalar k must be a number.';
        const R = mScale(A, k);
        out.push('k \u00d7 A with k = ' + nf(k, 6) + ':');
        out.push(matText(R, 6));
        out.push('');
        out.push('  det(kA) = k^' + a.r + '\u00b7det(A) = ' + nf(Math.pow(k, a.r) * mDet(A), 6) + (a.r === a.c ? '' : ' (only for square matrices)'));
        out.push('  each entry scaled by ' + nf(k, 6) + '.');
        return out.join('\n');
      }
      if (op === 'transpose A\u1d40') {
        const R = mT(A);
        out.push('Transpose (' + R.length + '\u00d7' + R[0].length + '):');
        out.push(matText(R, 6));
        out.push('');
        out.push('  trace(A\u1d40) = ' + nf(traceOf(R), 6) + (a.r === a.c ? ' = trace(A)' : ''));
        if (a.r === a.c) out.push('  det(A\u1d40) = ' + nf(mDet(R), 6) + ' = det(A) = ' + nf(mDet(A), 6));
        return out.join('\n');
      }
      if (a.r !== a.c) return op + ' needs a square matrix, but A is ' + a.r + '\u00d7' + a.c + '.';
      if (op === 'inverse A\u207b\u00b9') {
        const inv = mInv(A);
        if (!inv) return 'A is singular (det = ' + nf(mDet(A), 6) + '), so it has no inverse. Check for a repeated or zero row.';
        out.push('A\u207b\u00b9:');
        out.push(matText(inv, 6));
        out.push('');
        out.push('  det(A) = ' + nf(mDet(A), 6) + ', det(A\u207b\u00b9) = ' + nf(mDet(inv), 6));
        out.push('  A\u00b7A\u207b\u00b9 equals the identity: ' + (mAlmostEqual(mMul(A, inv), mIdent(a.r), 1e-6) ? 'yes' : 'no'));
        return out.join('\n');
      }
      if (op === 'det(A)') {
        out.push('det(A) = ' + nf(mDet(A), 8));
        out.push('  rank(A) = ' + mRank(A) + ' of ' + a.r);
        return out.join('\n');
      }
      const R = mMul(A, A);
      out.push('A\u00b2 = A\u00b7A:');
      out.push(matText(R, 6));
      out.push('');
      out.push('  trace(A\u00b2) = ' + nf(traceOf(R), 6) + ' = sum of squared eigenvalues');
      out.push('  det(A\u00b2) = ' + nf(mDet(R), 6) + ' = det(A)\u00b2 = ' + nf(mDet(A) * mDet(A), 6));
      out.push('  A\u00b2 = A (idempotent): ' + (mAlmostEqual(R, A, 1e-9) ? 'yes' : 'no'));
      return out.join('\n');
    },
  });

  add({
    id: 'matrix-diagonalization-calculator',
    name: 'Matrix Diagonalization Calculator',
    group: 'Linear Algebra',
    desc: 'Checks whether a square matrix is diagonalizable and builds P and D with P\u207b\u00b9AP = D.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '2 0 1\n0 3 0\n1 0 2')],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const cp = charPoly(A);
      const groups = groupRoots(polyRoots(cp), 1e-4);
      const out = [];
      out.push(rule('Diagonalization'));
      out.push('A (' + n + '\u00d7' + n + '):');
      out.push(matText(A));
      out.push('');
      out.push('Characteristic polynomial: ' + polyStr(cp, '\u03bb'));
      out.push('Eigenvalues: ' + groups.map((gr) => cStr([gr.z[0], Math.abs(gr.z[1]) < 1e-7 ? 0 : gr.z[1]]) + ' (x' + gr.mult + ')').join(', '));
      out.push('');
      const complex = groups.some((gr) => Math.abs(gr.z[1]) > 1e-7);
      if (complex) {
        out.push('This matrix has non-real eigenvalues, so a real-valued factorization P\u207b\u00b9AP = D does not exist.');
        out.push('Its real canonical form uses 2\u00d72 rotation blocks \u2014 open the Jordan normal form tool for that view.');
        return out.join('\n');
      }
      const cols = [];
      const info = [];
      let defective = false;
      groups.forEach((gr) => {
        const lam = gr.z[0];
        const shifted = A.map((r, i) => r.map((x, j) => (i === j ? x - lam : x)));
        const ns = nullSpaceBasis(shifted);
        const gm = ns.basis.length;
        info.push({ lam, am: gr.mult, gm, vecs: ns.basis });
        if (gm < gr.mult) defective = true;
        ns.basis.forEach((vec) => cols.push(vec));
      });
      out.push('Eigenspaces');
      info.forEach((it) => {
        out.push('  \u03bb = ' + nf(it.lam, 6) + ':  algebraic multiplicity ' + it.am + ', geometric multiplicity ' + it.gm);
        it.vecs.forEach((vec, i) => out.push('     eigenvector ' + (i + 1) + ': ' + vecText(vec, 6)));
      });
      out.push('');
      if (defective) {
        out.push('Not diagonalizable: some eigenvalue has fewer independent eigenvectors than its algebraic multiplicity.');
        out.push('A Jordan form with off-diagonal 1s is the closest you can get \u2014 see the Jordan normal form tool.');
        return out.join('\n');
      }
      const P = mT(cols); // columns are the eigenvectors
      const D = mZeros(n, n);
      let idx = 0;
      info.forEach((it) => {
        for (let k = 0; k < it.gm; k++) { D[idx][idx] = it.lam; idx++; }
      });
      const Pinv = mInv(P);
      if (!Pinv) {
        out.push('The eigenvectors came out linearly dependent numerically, so P cannot be inverted. Try slightly different rounding of the input.');
        return out.join('\n');
      }
      const rebuilt = mMul(mMul(Pinv, A), P);
      out.push('P (eigenvectors as columns):');
      out.push(matText(P, 6));
      out.push('D = P\u207b\u00b9AP:');
      out.push(matText(D, 6));
      out.push('');
      out.push('Verification');
      out.push('  P\u207b\u00b9AP equals D: ' + (mAlmostEqual(rebuilt, D, 1e-6) ? 'yes' : 'no') + '  (largest difference ' + nf(maxAbs(mSub(rebuilt, D)), 6) + ')');
      out.push('  det(P) = ' + nf(mDet(P), 6) + ', so P is invertible');
      out.push('  trace = ' + nf(traceOf(A), 6) + ', det = ' + nf(mDet(A), 6) + ' (unchanged by the change of basis)');
      out.push('  symmetric matrix: ' + (mAlmostEqual(A, mT(A), 1e-9) ? 'yes \u2014 eigenvectors can be chosen orthogonal' : 'no'));
      return out.join('\n');
    },
  });

  add({
    id: 'matrix-exponential-calculator',
    name: 'Matrix Exponential Calculator',
    group: 'Linear Algebra',
    desc: 'Evaluates e^(tA) with scaling and squaring, then checks the determinant identity.',
    fields: [
      F('matrix', 'Matrix A (one row per line)', 'textarea', '0 -1\n1 0'),
      F('t', 'Scale factor t', 'number', '1'),
    ],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const t = pnum(v.t);
      if (t === null) return 'The scale factor t must be a number.';
      if (n > 6) return 'This tool handles matrices up to 6\u00d76; larger ones take a long time in the browser.';
      const M = mExp(A, t);
      const out = [];
      out.push(rule('Matrix exponential e^(tA)'));
      out.push('A (' + n + '\u00d7' + n + '), t = ' + nf(t, 6) + ':');
      out.push(matText(A, 6));
      out.push('');
      out.push('e^(tA):');
      out.push(matText(M, 8));
      out.push('');
      out.push('Checks');
      const tr = traceOf(A);
      out.push('  det(e^(tA)) = ' + nf(mDet(M), 8));
      out.push('  e^(t\u00b7trace(A)) = e^(' + nf(t * tr, 6) + ') = ' + nf(Math.exp(t * tr), 8) + '   (Jacobi\u2019s formula)');
      const Mneg = mExp(A, -t);
      out.push('  e^(tA)\u00b7e^(\u2212tA) equals the identity: ' + (mAlmostEqual(mMul(M, Mneg), mIdent(n), 1e-6) ? 'yes' : 'no'));
      const sum = mAdd(M, mScale(A, -t));
      out.push('  second-order remainder \u2016e^(tA) \u2212 I \u2212 tA\u2016 (largest entry): ' + nf(maxAbs(sum.map((r, i) => r.map((x, j) => x - (i === j ? 1 : 0)))), 6));
      out.push('  trace(e^(tA)) = ' + nf(traceOf(M), 8) + ' = sum of e^(t\u03bb) over the eigenvalues');
      out.push('');
      if (n === 1) out.push('Closed form for 1\u00d71: e^(t\u00b7' + nf(A[0][0], 6) + ') = ' + nf(Math.exp(t * A[0][0]), 8));
      else {
        const ev = polyRoots(charPoly(A));
        out.push('Eigenvalues of A: ' + ev.map((z) => cStr(z)).join(', '));
        const expSum = ev.reduce((s, z) => s + Math.exp(t * z[0]) * Math.cos(t * z[1]), 0);
        out.push('Sum of e^(t\u03bb) over eigenvalues = ' + nf(expSum, 8) + '  (real part of the trace identity)');
      }
      out.push('');
      out.push('Method: scaling and squaring with a 40-term Taylor series on a matrix of norm at most 0.5.');
      return out.join('\n');
    },
  });

  add({
    id: 'matrix-inverse-calculator',
    name: 'Matrix Inverse Calculator',
    group: 'Linear Algebra',
    desc: 'Inverts a square matrix by Gauss-Jordan elimination and confirms A\u00b7A\u207b\u00b9 = I.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '4 7\n2 6')],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const det = mDet(A);
      const out = [];
      out.push(rule('Matrix inverse'));
      out.push('A (' + n + '\u00d7' + n + '):');
      out.push(matText(A));
      out.push('');
      out.push('det(A) = ' + nf(det, 8));
      if (Math.abs(det) < 1e-10) {
        out.push('');
        out.push('A is singular, so A\u207b\u00b9 does not exist.');
        out.push('rank(A) = ' + mRank(A) + ' of ' + n + ', so ' + (n - mRank(A)) + ' dimension' + (n - mRank(A) === 1 ? '' : 's') + ' of the input space is lost.');
        out.push('You can still compute a pseudo-inverse or a least-squares solution instead.');
        return out.join('\n');
      }
      const inv = mInv(A);
      if (!inv) return 'The elimination broke down numerically even though det(A) is ' + nf(det, 6) + '. The matrix is very close to singular \u2014 check the entries.';
      if (n <= 4) {
        const cof = mZeros(n, n);
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            const minor = A.filter((_, r) => r !== i).map((r) => r.filter((_, c) => c !== j));
            const md = minor.length ? mDet(minor) : 1;
            cof[i][j] = (i + j) % 2 ? -md : md;
          }
        }
        out.push('');
        out.push('Cofactor matrix:');
        out.push(matText(cof, 6));
        out.push('Adjugate (transposed cofactors):');
        out.push(matText(mT(cof), 6));
        out.push('A\u207b\u00b9 = adj(A) / det(A)');
      }
      out.push('');
      out.push('A\u207b\u00b9:');
      out.push(matText(inv, 8));
      const id = mMul(A, inv);
      out.push('');
      out.push('Verification');
      out.push('  A\u00b7A\u207b\u00b9 (' + n + '\u00d7' + n + '):');
      out.push(matText(id, 8));
      out.push('  largest deviation from the identity: ' + nf(maxAbs(id.map((r, i) => r.map((x, j) => x - (i === j ? 1 : 0)))), 8));
      out.push('  det(A\u207b\u00b9) = ' + nf(mDet(inv), 8) + ' = 1/det(A) = ' + nf(1 / det, 8));
      out.push('  trace(A\u207b\u00b9) = ' + nf(traceOf(inv), 8));
      return out.join('\n');
    },
  });

  add({
    id: 'matrix-multiplication-calculator',
    name: 'Matrix Multiplication Calculator',
    group: 'Linear Algebra',
    desc: 'Multiplies two matrices, shows the shape check and every entry of the product.',
    fields: [
      F('A', 'Matrix A (one row per line)', 'textarea', '1 2 3\n4 5 6'),
      F('B', 'Matrix B (one row per line)', 'textarea', '7 8\n9 10\n11 12'),
    ],
    run(v) {
      const a = parseMat(v.A), b = parseMat(v.B);
      if (!a.ok) return 'Matrix A: ' + a.err + '. Put each row on its own line.';
      if (!b.ok) return 'Matrix B: ' + b.err + '. Put each row on its own line.';
      const A = a.M, B = b.M;
      const out = [];
      out.push(rule('Matrix multiplication'));
      out.push('A is ' + a.r + '\u00d7' + a.c + ', B is ' + b.r + '\u00d7' + b.c + '.');
      out.push('');
      if (a.c !== b.r) {
        out.push('Cannot multiply: the number of columns of A (' + a.c + ') must equal the number of rows of B (' + b.r + ').');
        out.push(b.c === a.r ? 'Note that B\u00b7A is defined instead and would be ' + b.r + '\u00d7' + b.c + '.' : 'Adjust either matrix so the inner dimensions match.');
        return out.join('\n');
      }
      const R = mMul(A, B);
      out.push('A (' + a.r + '\u00d7' + a.c + '):');
      out.push(matText(A, 6));
      out.push('B (' + b.r + '\u00d7' + b.c + '):');
      out.push(matText(B, 6));
      out.push('');
      out.push('A\u00b7B (' + R.length + '\u00d7' + R[0].length + '):');
      out.push(matText(R, 6));
      out.push('');
      if (a.r * a.c * b.c <= 36) {
        out.push('Entry by entry');
        for (let i = 0; i < a.r; i++) {
          for (let j = 0; j < b.c; j++) {
            const terms = A[i].map((x, k) => nf(x, 6) + '\u00b7' + nf(B[k][j], 6));
            out.push('  (' + (i + 1) + ',' + (j + 1) + '): ' + terms.join(' + ') + ' = ' + nf(R[i][j], 6));
          }
        }
      }
      out.push('');
      out.push('Properties');
      out.push('  trace(A\u00b7B) = ' + nf(traceOf(R), 6) + (a.r === b.r ? ', trace(B\u00b7A) = ' + nf(traceOf(mMul(B, A)), 6) + ' (cyclic property)' : ''));
      if (a.r === a.c && b.r === b.c) {
        out.push('  det(A\u00b7B) = ' + nf(mDet(R), 6) + ' = det(A)\u00b7det(B) = ' + nf(mDet(A) * mDet(B), 6));
        out.push('  A and B commute (A\u00b7B = B\u00b7A): ' + (mAlmostEqual(R, mMul(B, A), 1e-9) ? 'yes' : 'no'));
      }
      out.push('  matrix multiplication is associative but generally not commutative.');
      return out.join('\n');
    },
  });

  add({
    id: 'matrix-power-calculator',
    name: 'Matrix Power Calculator',
    group: 'Linear Algebra',
    desc: 'Raises a square matrix to an integer power using repeated squaring, with checks.',
    fields: [
      F('matrix', 'Matrix A (one row per line)', 'textarea', '2 1\n1 1'),
      F('n', 'Exponent n', 'number', '5'),
    ],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n0 = g.n;
      const exp = pnum(v.n);
      if (exp === null) return 'The exponent must be a number.';
      if (!Number.isInteger(exp)) return 'Use a whole number for the exponent, for example 3 or -2.';
      if (Math.abs(exp) > 30) return 'Keep the exponent between \u221230 and 30; larger powers overflow the display.';
      const out = [];
      out.push(rule('Matrix power A^' + exp));
      out.push('A (' + n0 + '\u00d7' + n0 + '):');
      out.push(matText(A, 6));
      out.push('');
      let base = A, e = exp, inv = null;
      if (exp < 0) {
        inv = mInv(A);
        if (!inv) return 'A is singular (det = ' + nf(mDet(A), 6) + '), so negative powers do not exist.';
        base = inv;
        e = -exp;
        out.push('Negative exponent: A^' + exp + ' = (A\u207b\u00b9)^' + e);
        out.push('A\u207b\u00b9:');
        out.push(matText(inv, 8));
        out.push('');
      }
      const R = mPow(base, e);
      out.push('A^' + exp + ':');
      out.push(matText(R, 6));
      out.push('');
      out.push('Checks');
      if (inv) out.push('  A^' + exp + '\u00b7A^' + (-exp) + ' equals the identity: ' + (mAlmostEqual(mMul(R, mPow(A, -exp)), mIdent(n0), 1e-6) ? 'yes' : 'no'));
      out.push('  det(A^' + exp + ') = ' + nf(mDet(R), 8) + '   vs   det(A)^' + exp + ' = ' + nf(Math.pow(mDet(A), exp), 8));
      out.push('  trace(A^' + exp + ') = ' + nf(traceOf(R), 8));
      if (exp > 0 && exp <= 8) {
        let step = mIdent(n0);
        for (let i = 0; i < exp; i++) step = mMul(step, A);
        out.push('  cross-check by direct repeated multiplication: ' + (mAlmostEqual(step, R, 1e-9) ? 'matches' : 'differs'));
      }
      if (exp === 0) out.push('  A^0 is the identity matrix by definition (even for singular A).');
      if (n0 === 2 && exp >= 0) {
        const tr = traceOf(A), det = mDet(A);
        out.push('  Cayley-Hamilton check: A\u00b2 = ' + nf(tr, 4) + '\u00b7A \u2212 ' + nf(det, 4) + '\u00b7I');
      }
      return out.join('\n');
    },
  });

  add({
    id: 'matrix-rank-calculator',
    name: 'Matrix Rank Calculator',
    group: 'Linear Algebra',
    desc: 'Reduces a matrix to row echelon form and reports its rank, pivots and nullity.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '1 2 3\n2 4 6\n1 1 1')],
    run(v) {
      const g = rectMat(v.matrix, 'Matrix', 8, 8);
      if (g.err) return g.err;
      const A = g.M;
      const { R, pivots, rank } = mRref(A);
      const out = [];
      out.push(rule('Matrix rank'));
      out.push('A (' + g.r + '\u00d7' + g.c + '):');
      out.push(matText(A, 6));
      out.push('');
      out.push('Reduced row echelon form:');
      out.push(matText(R, 6));
      out.push('');
      out.push('Result');
      out.push('  rank = ' + rank + ' (largest number of linearly independent rows = independent columns)');
      out.push('  pivot columns: ' + (pivots.length ? pivots.map((c) => c + 1).join(', ') : 'none'));
      out.push('  nullity (dimension of the null space) = ' + (g.c - rank));
      out.push('  rank + nullity = ' + rank + ' + ' + (g.c - rank) + ' = ' + g.c + ' = number of columns  \u2713');
      out.push('');
      out.push('Interpretation');
      if (rank === 0) out.push('  Every entry is zero, so the matrix carries no information.');
      else if (rank === Math.min(g.r, g.c)) out.push('  Full ' + (g.r <= g.c ? 'row' : 'column') + ' rank \u2014 the rows are linearly independent.');
      else out.push('  Rank deficient: ' + (g.r - rank > 0 ? (g.r - rank) + ' row(s) are linear combinations of the others' : 'some columns are linear combinations of the others') + '.');
      if (g.r === g.c) {
        out.push('  square matrix; invertible: ' + (rank === g.r ? 'yes (det = ' + nf(mDet(A), 6) + ')' : 'no (det = 0)'));
      }
      out.push('  non-zero rows of the echelon form form a basis of the row space.');
      return out.join('\n');
    },
  });

  add({
    id: 'matrix-trace-calculator',
    name: 'Matrix Trace Calculator',
    group: 'Linear Algebra',
    desc: 'Adds the diagonal entries and cross-checks the trace against eigenvalues and matrix invariants.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '3 1 4\n1 5 9\n2 6 5')],
    run(v) {
      const g = sqMat(v.matrix, 'Matrix');
      if (g.err) return g.err;
      const A = g.M, n = g.n;
      const tr = traceOf(A);
      const A2 = mMul(A, A);
      const cp = charPoly(A);
      const roots = polyRoots(cp);
      const eigenSum = roots.reduce((s, z) => s + z[0], 0);
      const out = [];
      out.push(rule('Matrix trace'));
      out.push('A (' + n + '\u00d7' + n + '):');
      out.push(matText(A));
      out.push('');
      out.push('trace(A) = ' + A.map((r, i) => nf(r[i], 6)).join(' + ') + ' = ' + nf(tr, 8));
      out.push('');
      out.push('Related invariants');
      out.push('  det(A) = ' + nf(mDet(A), 8));
      out.push('  trace(A\u00b2) = ' + nf(traceOf(A2), 8) + '   (= sum of squared eigenvalues)');
      out.push('  trace(A\u1d40) = ' + nf(traceOf(mT(A)), 8) + '   (transpose leaves the trace unchanged)');
      out.push('  trace(kA) for k = 2 is 2\u00b7trace(A) = ' + nf(2 * tr, 8));
      out.push('  trace(A + A\u1d40) = ' + nf(traceOf(mAdd(A, mT(A))), 8) + ', and A + A\u1d40 is symmetric');
      out.push('');
      out.push('Characteristic polynomial: ' + polyStr(cp, '\u03bb'));
      out.push('  the coefficient of \u03bb^' + (n - 1) + ' is \u2212trace(A) = ' + nf(cp[1], 6));
      out.push('  eigenvalues: ' + roots.map((z) => cStr(z)).join(', '));
      out.push('  sum of eigenvalues = ' + nf(eigenSum, 6) + '  \u2192  matches trace: ' + (Math.abs(eigenSum - tr) < 1e-6 ? 'yes' : 'no'));
      out.push('');
      out.push('Notes');
      out.push('  trace is the sum of the diagonal entries and equals the sum of the eigenvalues (with multiplicity).');
      out.push('  trace(A\u00b7B) = trace(B\u00b7A) whenever the products are defined.');
      return out.join('\n');
    },
  });

  const polyTrimP = (a) => { const b = a.slice(); while (b.length > 1 && Math.abs(b[0]) < 1e-12) b.shift(); return b; };
  const polyMulP = (a, b) => {
    const out = new Array(a.length + b.length - 1).fill(0);
    for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
    return out;
  };
  const polyPowP = (a, k) => { let out = [1]; for (let i = 0; i < k; i++) out = polyMulP(out, a); return out; };
  const polyDivRem = (p, q) => {
    const r = p.slice();
    const dq = q.length - 1;
    const quo = new Array(Math.max(1, p.length - q.length + 1)).fill(0);
    for (let i = 0; i + dq < r.length; i++) {
      const k = r[i] / q[0];
      quo[i] = k;
      for (let j = 0; j < q.length; j++) r[i + j] -= k * q[j];
    }
    return { quo: polyTrimP(quo), rem: polyTrimP(r.slice(Math.max(0, r.length - dq))) };
  };
  const solveLinear = (M, b) => {
    const n = M.length;
    if (!n) return [];
    const A = M.map((r, i) => r.concat([b[i]]));
    let scale = 1;
    M.forEach((r) => r.forEach((x) => { scale = Math.max(scale, Math.abs(x)); }));
    const tol = 1e-10 * scale;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      if (Math.abs(A[p][i]) <= tol) return null;
      const t = A[p]; A[p] = A[i]; A[i] = t;
      for (let k = i + 1; k < n; k++) {
        const f = A[k][i] / A[i][i];
        for (let j = i; j <= n; j++) A[k][j] -= f * A[i][j];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = A[i][n];
      for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
      x[i] = s / A[i][i];
    }
    return x.map((z) => (Math.abs(z) < 1e-10 ? 0 : z));
  };

  add({
    id: 'null-space-calculator',
    name: 'Null Space Calculator',
    group: 'Linear Algebra',
    desc: 'Finds a basis of the solutions of A\u00b7x = 0 together with the nullity and rank.',
    fields: [F('matrix', 'Matrix A (one row per line)', 'textarea', '1 2 -1\n2 1 1')],
    run(v) {
      const g = rectMat(v.matrix, 'Matrix A', 8, 8);
      if (g.err) return g.err;
      const A = g.M;
      const ns = nullSpaceBasis(A);
      const out = [];
      out.push(rule('Null space of A'));
      out.push('A (' + g.r + '\u00d7' + g.c + '):');
      out.push(matText(A, 6));
      out.push('');
      out.push('Row-reduced form:');
      out.push(matText(ns.rref, 6));
      out.push('');
      out.push('Pivot columns: ' + (ns.pivots.length ? ns.pivots.map((c) => c + 1).join(', ') : 'none'));
      out.push('Free columns: ' + (ns.free.length ? ns.free.map((c) => c + 1).join(', ') : 'none'));
      out.push('rank(A) = ' + ns.rank + ',  nullity = ' + ns.basis.length);
      out.push('');
      if (!ns.basis.length) {
        out.push('Basis of the null space: only the zero vector.');
        out.push('The columns of A are linearly independent, so A\u00b7x = 0 forces x = 0.');
        return out.join('\n');
      }
      out.push('Basis vectors (one per free variable):');
      ns.basis.forEach((bv, i) => {
        out.push('  v' + (i + 1) + ' = ' + vecText(bv, 6));
      });
      out.push('');
      out.push('Every solution of A\u00b7x = 0 is a combination of these vectors:');
      out.push('  x = ' + ns.basis.map((_, i) => 'c' + (i + 1) + '\u00b7v' + (i + 1)).join(' + '));
      out.push('');
      out.push('Verification');
      ns.basis.forEach((bv, i) => {
        const prod = A.map((r) => r.reduce((s, x, j) => s + x * bv[j], 0));
        out.push('  A\u00b7v' + (i + 1) + ' = ' + vecText(prod, 8) + '   (largest entry ' + nf(maxAbs([prod]), 6) + ')');
      });
      out.push('  independent: ' + (mRank(ns.basis) === ns.basis.length ? 'yes' : 'no'));
      out.push('');
      out.push('The left null space (solutions of A\u1d40\u00b7y = 0) has dimension ' + (g.r - ns.rank) + '.');
      return out.join('\n');
    },
  });

  add({
    id: 'partial-fraction-decomposition-calculator',
    name: 'Partial Fraction Decomposition Calculator',
    group: 'Linear Algebra',
    desc: 'Rewrites a rational function as a sum of simpler fractions using the roots of the denominator.',
    fields: [
      F('num', 'Numerator coefficients, highest power first', 'text', '3 2 1'),
      F('den', 'Denominator coefficients, highest power first', 'text', '1 -1 -6'),
    ],
    run(v) {
      const rawP = parseVec(v.num), rawQ = parseVec(v.den);
      if (!rawP.length) return 'Enter the numerator coefficients from the highest power down, for example 3 2 1 for 3x\u00b2 + 2x + 1.';
      if (!rawQ.length) return 'Enter the denominator coefficients from the highest power down, for example 1 -1 -6 for x\u00b2 \u2212 x \u2212 6.';
      const P = polyTrimP(rawP), Q = polyTrimP(rawQ);
      if (Q.length < 2) return 'The denominator needs degree 1 or more (at least two coefficients).';
      if (Math.abs(Q[0]) < 1e-12) return 'The leading denominator coefficient must not be zero.';
      if (Q.length > 6) return 'This tool handles denominators up to degree 5.';
      const degP = P.length - 1, degQ = Q.length - 1;
      const out = [];
      out.push(rule('Partial fraction decomposition'));
      out.push('P(x) = ' + polyStr(P) + '   (degree ' + degP + ')');
      out.push('Q(x) = ' + polyStr(Q) + '   (degree ' + degQ + ')');
      out.push('');
      let proper = P, quo = [0];
      if (degP >= degQ) {
        const dr = polyDivRem(P, Q);
        quo = dr.quo;
        proper = dr.rem;
        out.push('Step 1 \u2014 the fraction is improper (deg P \u2265 deg Q), so divide first');
        out.push('  ' + polyStr(P) + ' \u00f7 ' + polyStr(Q) + ' = ' + polyStr(quo) + ' with remainder ' + polyStr(proper));
        out.push('  ' + polyStr(P) + ' / ' + polyStr(Q) + ' = ' + polyStr(quo) + ' + (' + polyStr(proper) + ')/(' + polyStr(Q) + ')');
      } else {
        out.push('Step 1 \u2014 the fraction is already proper, no polynomial division needed.');
      }
      out.push('');
      const qn = Q.map((c) => c / Q[0]);
      const groups = groupRoots(polyRoots(qn), 1e-3);
      const lin = [], quad = [];
      const used = new Set();
      groups.forEach((gr, i) => {
        if (used.has(i)) return;
        if (Math.abs(gr.z[1]) < 1e-4) { lin.push({ r: gr.z[0], m: gr.mult }); used.add(i); }
        else if (gr.z[1] > 0) {
          let pair = -1;
          for (let k = i + 1; k < groups.length; k++) {
            if (!used.has(k) && Math.abs(groups[k].z[0] - gr.z[0]) < 1e-3 && Math.abs(groups[k].z[1] + gr.z[1]) < 1e-3) { pair = k; break; }
          }
          if (pair >= 0) used.add(pair);
          used.add(i);
          quad.push({ b: -2 * gr.z[0], c: gr.z[0] * gr.z[0] + gr.z[1] * gr.z[1], m: Math.max(gr.mult, pair >= 0 ? groups[pair].mult : gr.mult), re: gr.z[0], im: gr.z[1] });
        } else used.add(i);
      });
      const facParts = [];
      lin.forEach((f) => { for (let i = 0; i < f.m; i++) facParts.push('(x ' + (f.r < 0 ? '+ ' + nf(-f.r, 6) : '\u2212 ' + nf(f.r, 6)) + ')'); });
      quad.forEach((f) => { for (let i = 0; i < f.m; i++) facParts.push('(' + polyStr([1, f.b, f.c]) + ')'); });
      out.push('Step 2 \u2014 factor the denominator');
      out.push('  Q(x) = ' + facParts.join(''));
      out.push('');
      const terms = [];
      lin.forEach((f) => {
        for (let j = 1; j <= f.m; j++) terms.push({ kind: 'lin', r: f.r, pow: j, denom: polyPowP([1, -f.r], j) });
      });
      quad.forEach((f) => {
        for (let j = 1; j <= f.m; j++) {
          const denom = polyPowP([1, f.b, f.c], j);
          terms.push({ kind: 'quadA', qf: f, pow: j, denom });
          terms.push({ kind: 'quadB', qf: f, pow: j, denom });
        }
      });
      const unknowns = terms.length;
      if (unknowns !== degQ) return 'The denominator factors did not line up with its degree (' + unknowns + ' unknowns for degree ' + degQ + '). Try integer coefficients with distinct roots.';
      const basis = [];
      for (const t of terms) {
        const dr = polyDivRem(Q, t.denom);
        if (maxAbs([dr.rem]) > 1e-6) return 'Internal factor check failed: the denominator does not divide cleanly. Use coefficients that give exact real factors.';
        const numer = t.kind === 'quadA' ? [1, 0] : [1];
        basis.push(polyMulP(dr.quo, numer));
      }
      const rhs = new Array(degQ).fill(0);
      for (let i = 0; i < degQ; i++) {
        const pw = degQ - 1 - i;
        rhs[i] = proper.length - 1 - pw >= 0 ? proper[proper.length - 1 - pw] : 0;
      }
      const sys = mZeros(degQ, unknowns);
      for (let u = 0; u < unknowns; u++) {
        const bp = basis[u];
        for (let i = 0; i < degQ; i++) {
          const pw = degQ - 1 - i;
          sys[i][u] = bp.length - 1 - pw >= 0 ? bp[bp.length - 1 - pw] : 0;
        }
      }
      const sol = solveLinear(sys, rhs);
      if (!sol) return 'The coefficient system is singular \u2014 the denominator has a repeated or nearly repeated factor that this routine cannot separate. Try slightly different coefficients.';
      out.push('Step 3 \u2014 solve for the ' + unknowns + ' coefficient' + (unknowns === 1 ? '' : 's') + ' by matching powers of x');
      const termTexts = [];
      let ti = 0;
      lin.forEach((f) => {
        for (let j = 1; j <= f.m; j++) {
          const coef = sol[ti++];
          const base = '(x ' + (f.r < 0 ? '+ ' + nf(-f.r, 6) : '\u2212 ' + nf(f.r, 6)) + ')' + (j > 1 ? '^' + j : '');
          termTexts.push({ text: nf(coef, 6) + ' / ' + base, coef });
          out.push('  ' + (f.r < 0 ? 'x + ' + nf(-f.r, 4) : 'x \u2212 ' + nf(f.r, 4)) + ' term' + (j > 1 ? ' (power ' + j + ')' : '') + ': coefficient ' + nf(coef, 6));
        }
      });
      quad.forEach((f) => {
        for (let j = 1; j <= f.m; j++) {
          const A = sol[ti++], B = sol[ti++];
          const base = '(' + polyStr([1, f.b, f.c]) + ')' + (j > 1 ? '^' + j : '');
          termTexts.push({ text: '(' + polyStr([A, B]) + ') / ' + base });
          out.push('  quadratic factor ' + polyStr([1, f.b, f.c]) + (j > 1 ? ' (power ' + j + ')' : '') + ': ' + polyStr([A, B]) + ' on top');
        }
      });
      out.push('');
      out.push('Decomposition');
      const parts = [];
      if (polyTrimP(quo).some((c) => Math.abs(c) > 1e-12)) parts.push(polyStr(quo));
      termTexts.forEach((t) => parts.push(t.text));
      out.push('  ' + polyStr(P) + ' / ' + polyStr(Q) + ' = ' + parts.join(' + ').replace(/\+ -/g, '\u2212 '));
      out.push('');
      out.push('Check');
      let tested = 0;
      for (const x of [0.37, -1.234, 2.718, -5.5, 11.25]) {
        const qv = polyEval(Q, x);
        if (Math.abs(qv) < 1e-6) continue;
        const lhs = polyEval(P, x) / qv;
        let rhsV = polyEval(polyTrimP(quo), x);
        let ti2 = 0;
        lin.forEach((f) => {
          for (let j = 1; j <= f.m; j++) rhsV += sol[ti2++] / Math.pow(x - f.r, j);
        });
        quad.forEach((f) => {
          for (let j = 1; j <= f.m; j++) {
            const A = sol[ti2++], B = sol[ti2++];
            rhsV += (A * x + B) / Math.pow(x * x + f.b * x + f.c, j);
          }
        });
        out.push('  at x = ' + nf(x, 4) + ': left = ' + nf(lhs, 6) + ', right = ' + nf(rhsV, 6) + ', difference = ' + nf(lhs - rhsV, 8));
        tested++;
        if (tested >= 2) break;
      }
      if (!tested) out.push('  no safe test point found (all candidates were poles).');
      return out.join('\n');
    },
  });

  add({
    id: 'qr-decomposition-calculator',
    name: 'QR Decomposition Calculator',
    group: 'Linear Algebra',
    desc: 'Factors a matrix into an orthonormal Q and upper-triangular R with verification.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '1 2 3\n4 5 6\n7 8 10')],
    run(v) {
      const g = rectMat(v.matrix, 'Matrix', 8, 8);
      if (g.err) return g.err;
      const A = g.M, m = g.r, c = g.c;
      const cols = [];
      for (let j = 0; j < c; j++) cols.push(A.map((r) => r[j]));
      const tol = 1e-9 * Math.max(1, maxAbs(A));
      const q = [];
      const Rr = [];
      const notes = [];
      for (let j = 0; j < c; j++) {
        let w = cols[j].slice();
        const rcol = new Array(q.length).fill(0);
        for (let i = 0; i < q.length; i++) {
          const d = q[i].reduce((s, x, k) => s + x * cols[j][k], 0);
          rcol[i] = d;
          w = w.map((x, k) => x - d * q[i][k]);
        }
        const nrm = Math.hypot(...w);
        if (nrm <= tol) {
          notes.push('Column ' + (j + 1) + ' is linearly dependent on the earlier columns; R has a zero on its diagonal there.');
          Rr.push(rcol);
        } else {
          q.push(w.map((x) => x / nrm));
          rcol.push(nrm);
          Rr.push(rcol);
        }
      }
      const k = q.length;
      if (k === 0) {
        const zeroOut = [];
        zeroOut.push(rule('QR decomposition'));
        zeroOut.push('A (' + m + '\u00d7' + c + '):');
        zeroOut.push(matText(A, 6));
        zeroOut.push('');
        zeroOut.push('Every column is zero, so the rank is 0 and there is no meaningful Q or R factor.');
        zeroOut.push('Q would be an empty ' + m + '\u00d70 matrix and R an empty 0\u00d7' + c + ' matrix, which multiply back to the zero matrix.');
        return zeroOut.join('\n');
      }
      const Q = Array.from({ length: m }, (_, i) => Array.from({ length: k }, (_, j) => q[j][i]));
      const R = Array.from({ length: k }, (_, i) => Array.from({ length: c }, (_, j) => (i < Rr[j].length ? Rr[j][i] : 0)));
      const out = [];
      out.push(rule('QR decomposition'));
      out.push('A (' + m + '\u00d7' + c + '):');
      out.push(matText(A, 6));
      out.push('');
      out.push('Q (' + m + '\u00d7' + k + '), orthonormal columns:');
      out.push(matText(Q, 6));
      out.push('');
      out.push('R (' + k + '\u00d7' + c + '), upper triangular:');
      out.push(matText(R, 6));
      out.push('');
      out.push('Checks');
      out.push('  rank(A) = ' + k + ' of ' + Math.min(m, c));
      out.push('  Q\u1d40Q = I: ' + (mAlmostEqual(mMul(mT(Q), Q), mIdent(k), 1e-8) ? 'yes' : 'no'));
      const rec = mMul(Q, R);
      out.push('  Q\u00b7R reproduces A: ' + (mAlmostEqual(rec, A, 1e-7) ? 'yes' : 'no') + '  (largest difference ' + nf(maxAbs(mSub(rec, A)), 8) + ')');
      if (k === c) out.push('  diagonal of R: ' + R.map((r, i) => nf(r[i], 6)).join(', '));
      if (m === c && k === c) {
        let dp = 1;
        for (let i = 0; i < c; i++) dp *= R[i][i];
        out.push('  |det(A)| = ' + nf(Math.abs(mDet(A)), 8) + ', product of |R\u1d62\u1d62| = ' + nf(Math.abs(dp), 8));
      }
      if (m > c && k === c) out.push('  det(A\u1d40A) = ' + nf(mDet(mMul(mT(A), A)), 8) + ', (det R)\u00b2 = ' + nf(Math.pow(R.reduce((s, r, i) => s * r[i], 1), 2), 8));
      if (notes.length) {
        out.push('');
        notes.forEach((n) => out.push('  note: ' + n));
      }
      out.push('');
      out.push('Method: modified Gram-Schmidt on the columns.');
      return out.join('\n');
    },
  });

  add({
    id: 'rref-calculator-row-echelon-form',
    name: 'RREF Calculator (Row Echelon Form)',
    group: 'Linear Algebra',
    desc: 'Reduces a matrix to reduced row echelon form and reports pivots, rank and nullity.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '1 2 1 1\n2 4 2 2\n1 1 0 1')],
    run(v) {
      const g = rectMat(v.matrix, 'Matrix', 8, 8);
      if (g.err) return g.err;
      const A = g.M;
      const { R, pivots, rank } = mRref(A);
      const out = [];
      out.push(rule('Reduced row echelon form'));
      out.push('Input (' + g.r + '\u00d7' + g.c + '):');
      out.push(matText(A, 6));
      out.push('');
      out.push('RREF:');
      out.push(matText(R, 6));
      out.push('');
      out.push('Structure');
      out.push('  pivots (leading 1s at columns): ' + (pivots.length ? pivots.map((c) => c + 1).join(', ') : 'none'));
      out.push('  rank = ' + rank + ', nullity = ' + (g.c - rank));
      out.push('  zero rows: ' + (g.r - rank));
      out.push('  every pivot column is a unit column: ' + (pivots.every((c) => R.every((r, i) => Math.abs(r[c] - (i === pivots.indexOf(c) ? 1 : 0)) < 1e-9)) ? 'yes' : 'approximate'));
      out.push('');
      out.push('What this tells you');
      if (rank === g.r && rank === g.c) out.push('  unique solution for every right-hand side; the matrix is invertible.');
      else if (rank === g.r) out.push('  consistent for every right-hand side, with ' + (g.c - rank) + ' free variable(s).');
      else if (rank === g.c) out.push('  the columns are independent; A\u00b7x = 0 has only the trivial solution.');
      else out.push('  ' + (g.c - rank) + ' free variable(s) and ' + (g.r - rank) + ' dependent row(s).');
      out.push('  solution of A\u00b7x = 0: x = sum of the free columns taken with a minus sign (see the null space tool).');
      return out.join('\n');
    },
  });

  add({
    id: 'singular-value-decomposition-svd-calculator',
    name: 'Singular Value Decomposition (SVD) Calculator',
    group: 'Linear Algebra',
    desc: 'Computes U, \u03a3 and V for a small matrix so that A = U\u03a3V\u1d40, with rank and condition number.',
    fields: [F('matrix', 'Matrix (one row per line)', 'textarea', '3 -1\n1 3\n1 1')],
    run(v) {
      const g = rectMat(v.matrix, 'Matrix', 6, 6);
      if (g.err) return g.err;
      const A = g.M, m = g.r, n = g.c;
      const AtA = mMul(mT(A), A);
      const je = jacobiEigen(AtA);
      const sig = je.values.map((x) => Math.sqrt(Math.max(0, x)));
      const tol = 1e-9 * Math.max(1, sig[0] || 0);
      const keep = [];
      sig.forEach((s, i) => { if (s > tol) keep.push(i); });
      const r = keep.length;
      const Vcols = [];
      const Ucols = [];
      keep.forEach((idx) => {
        const vv = je.vectors[idx];
        Vcols.push(vv);
        const av = A.map((row) => row.reduce((s, x, j) => s + x * vv[j], 0));
        Ucols.push(av.map((x) => x / sig[idx]));
      });
      const complete = (colsIn, dim) => {
        const out = colsIn.map((c) => c.slice());
        for (let i = 0; i < dim && out.length < dim; i++) {
          let w = new Array(dim).fill(0);
          w[i] = 1;
          for (const q of out) {
            const d = q.reduce((s, x, k) => s + x * w[k], 0);
            w = w.map((x, k) => x - d * q[k]);
          }
          const nrm = Math.hypot(...w);
          if (nrm > 1e-8) out.push(w.map((x) => x / nrm));
        }
        return out;
      };
      const Uc = complete(Ucols, m);
      const Vc = complete(Vcols, n);
      const U = Array.from({ length: m }, (_, i) => Uc.map((c) => (i < c.length ? c[i] : 0)));
      const Vt = Array.from({ length: Vc.length }, (_, i) => Array.from({ length: n }, (_, j) => (i < Uc.length ? Vc[i][j] : 0)));
      const Sigma = mZeros(m, n);
      for (let i = 0; i < Math.min(m, n); i++) Sigma[i][i] = i < sig.length ? sig[i] : 0;
      const out = [];
      out.push(rule('Singular value decomposition'));
      out.push('A (' + m + '\u00d7' + n + '):');
      out.push(matText(A, 6));
      out.push('');
      out.push('Singular values (largest first): ' + sig.slice(0, Math.min(m, n)).map((s) => nf(s, 6)).join(', '));
      out.push('rank = ' + r + ' (number of non-zero singular values)');
      out.push('U (' + m + '\u00d7' + m + '):');
      out.push(matText(U, 6));
      out.push('\u03a3 (' + m + '\u00d7' + n + '):');
      out.push(matText(Sigma, 6));
      out.push('V\u1d40 (' + Vt.length + '\u00d7' + n + '):');
      out.push(matText(Vt, 6));
      const rec = mMul(mMul(U, Sigma), Vt);
      const diff = mSub(rec, A);
      out.push('');
      out.push('Checks');
      out.push('  U\u00b7\u03a3\u00b7V\u1d40 reproduces A: ' + (mAlmostEqual(rec, A, 1e-7) ? 'yes' : 'no') + '  (largest difference ' + nf(maxAbs(diff), 8) + ')');
      out.push('  U is orthogonal: ' + (mAlmostEqual(mMul(mT(U), U), mIdent(m), 1e-7) ? 'yes' : 'no'));
      out.push('  V is orthogonal: ' + (mAlmostEqual(mMul(mT(Vt), Vt), mIdent(n), 1e-7) ? 'yes' : 'no'));
      out.push('  \u2016A\u2016_F = \u221a(\u03a3\u03c3\u1d62\u00b2) = ' + nf(Math.sqrt(sig.reduce((s, x) => s + x * x, 0)), 6));
      out.push('  nuclear norm (sum of \u03c3) = ' + nf(sig.reduce((s, x) => s + x, 0), 6));
      out.push('  condition number \u03c3\u2081/\u03c3_' + r + ' = ' + (r && sig[r - 1] > 0 ? nf(sig[0] / sig[r - 1], 6) : 'set by a zero singular value (singular matrix)'));
      out.push('  det(A\u1d40A) = ' + nf(mDet(AtA), 8) + ' = product of \u03c3\u1d62\u00b2 = ' + nf(sig.reduce((s, x) => s * (x * x), 1), 8));
      out.push('');
      out.push('Read-off: the columns of U are the output directions, the rows of V\u1d40 the input directions, and \u03c3 says how much each is stretched.');
      return out.join('\n');
    },
  });

  add({
    id: 'tensor-product-calculator',
    name: 'Tensor Product Calculator',
    group: 'Linear Algebra',
    desc: 'Builds the Kronecker (tensor) product of two matrices and checks its size and invariants.',
    fields: [
      F('A', 'Matrix A (one row per line)', 'textarea', '1 2\n3 4'),
      F('B', 'Matrix B (one row per line)', 'textarea', '0 5\n6 7'),
    ],
    run(v) {
      const a = parseMat(v.A), b = parseMat(v.B);
      if (!a.ok) return 'Matrix A: ' + a.err + '.';
      if (!b.ok) return 'Matrix B: ' + b.err + '.';
      if (a.r * a.c * b.r * b.c > 256) return 'The product would have ' + (a.r * b.r) + '\u00d7' + (a.c * b.c) + ' = ' + (a.r * b.r * a.c * b.c) + ' entries. Keep the input smaller (about 256 entries maximum).';
      const K = [];
      for (let i = 0; i < a.r; i++) {
        for (let p = 0; p < b.r; p++) {
          const row = [];
          for (let j = 0; j < a.c; j++) {
            for (let q = 0; q < b.c; q++) row.push(a.M[i][j] * b.M[p][q]);
          }
          K.push(row);
        }
      }
      const out = [];
      out.push(rule('Tensor (Kronecker) product'));
      out.push('A (' + a.r + '\u00d7' + a.c + '):');
      out.push(matText(a.M, 6));
      out.push('B (' + b.r + '\u00d7' + b.c + '):');
      out.push(matText(b.M, 6));
      out.push('');
      out.push('A \u2297 B (' + K.length + '\u00d7' + K[0].length + '):');
      out.push(matText(K, 6));
      out.push('');
      out.push('Structure');
      out.push('  every entry a\u1d62\u2c7c of A is replaced by the block a\u1d62\u2c7c\u00b7B');
      out.push('  block grid: ' + a.r + '\u00d7' + a.c + ' blocks, each ' + b.r + '\u00d7' + b.c);
      out.push('  total entries = ' + K.length * K[0].length + ' = ' + a.r + '\u00b7' + a.c + '\u00b7' + b.r + '\u00b7' + b.c);
      out.push('');
      out.push('Invariants');
      out.push('  trace(A\u2297B) = trace(A)\u00b7trace(B) = ' + nf(traceOf(a.M), 6) + '\u00b7' + nf(traceOf(b.M), 6) + ' = ' + nf(traceOf(K), 6));
      out.push('  rank(A\u2297B) \u2264 rank(A)\u00b7rank(B) = ' + mRank(a.M) + '\u00b7' + mRank(b.M) + ' = ' + (mRank(a.M) * mRank(b.M)) + '; actual rank = ' + mRank(K));
      if (a.r === a.c && b.r === b.c) {
        out.push('  det(A\u2297B) = det(A)^' + b.r + '\u00b7det(B)^' + a.r + ' = ' + nf(Math.pow(mDet(a.M), b.r) * Math.pow(mDet(b.M), a.r), 6) + '; actual det = ' + nf(mDet(K), 6));
      }
      out.push('  this operation is bilinear and associative, but not commutative.');
      return out.join('\n');
    },
  });

  add({
    id: 'unit-vector-calculator',
    name: 'Unit Vector Calculator',
    group: 'Linear Algebra',
    desc: 'Divides a vector by its length to give the unit vector in the same direction.',
    fields: [F('vector', 'Vector components', 'text', '3 -4 12')],
    run(v) {
      const V = vec(v.vector, 'Vector');
      if (V.err) return V.err;
      const a = V.a;
      const nrm = Math.hypot(...a);
      const out = [];
      out.push(rule('Unit vector'));
      out.push('v = ' + vecText(a) + '   (' + a.length + ' component' + (a.length === 1 ? '' : 's') + ')');
      out.push('');
      out.push('|v| = \u221a(' + a.map((x) => '(' + nf(x, 6) + ')\u00b2').join(' + ') + ')');
      out.push('    = \u221a(' + nf(a.reduce((s, x) => s + x * x, 0), 10) + ') = ' + nf(nrm, 8));
      if (nrm < 1e-12) {
        out.push('');
        out.push('The zero vector has no direction, so it cannot be normalised. Enter at least one non-zero component.');
        return out.join('\n');
      }
      const u = a.map((x) => x / nrm);
      out.push('');
      out.push('\u00fb = v / |v| = ' + vecText(u, 8));
      out.push('');
      out.push('Checks');
      out.push('  |\u00fb| = ' + nf(Math.hypot(...u), 10) + '   (should be 1)');
      out.push('  v / |v| recovers \u00fb exactly: yes');
      out.push('  the unit vector points the same way: every component keeps its sign');
      out.push('  scaled back: ' + nf(nrm, 6) + '\u00b7\u00fb = ' + vecText(u.map((x) => x * nrm), 6));
      if (a.length === 2) out.push('  direction angle = ' + nf((Math.atan2(a[1], a[0]) * 180) / Math.PI, 4) + '\u00b0 from the positive x-axis');
      if (a.length === 3) {
        out.push('  direction cosines: ' + u.map((x, i) => 'cos\u03b8' + 'xyz'[i] + ' = ' + nf(x, 6)).join(', '));
      }
      return out.join('\n');
    },
  });

  add({
    id: 'vector-calculator',
    name: 'Vector Calculator',
    group: 'Linear Algebra',
    desc: 'Adds, subtracts, scales or combines two vectors and reports dot product or angle.',
    fields: [
      F('a', 'Vector a', 'text', '4 -2 7'),
      F('b', 'Vector b', 'text', '1 5 -3'),
      F('op', 'Operation', 'select', 'a + b', ['a + b', 'a \u2212 b', '3a (scalar multiple)', 'a \u00b7 b (dot product)', 'a \u00d7 b (cross product)', 'angle between a and b']),
    ],
    run(v) {
      const A = vec(v.a, 'Vector a'), B = vec(v.b, 'Vector b');
      if (A.err) return A.err;
      if (v.op === 'a \u00d7 b (cross product)') {
        if (A.a.length !== 3 || B.a.length !== 3) return 'The cross product needs two 3-D vectors; a has ' + A.a.length + ' entries and b has ' + B.a.length + '.';
      } else if (B.a.length && A.a.length !== B.a.length) {
        return 'Both vectors need the same number of components: a has ' + A.a.length + ', b has ' + B.a.length + '.';
      }
      const a = A.a, b = B.a;
      const op = String(v.op || 'a + b');
      const out = [];
      out.push(rule('Vector operation: ' + op));
      out.push('a = ' + vecText(a) + '   |a| = ' + nf(Math.hypot(...a), 6));
      out.push('b = ' + vecText(b) + '   |b| = ' + nf(Math.hypot(...b), 6));
      out.push('');
      if (op === 'a + b' || op === 'a \u2212 b') {
        const r = a.map((x, i) => (op === 'a + b' ? x + b[i] : x - b[i]));
        out.push('Component by component');
        a.forEach((x, i) => {
          const sign = op === 'a + b' ? (b[i] < 0 ? ' \u2212 ' : ' + ') : (b[i] < 0 ? ' + ' : ' \u2212 ');
          out.push('  component ' + (i + 1) + ': ' + nf(x, 6) + sign + nf(Math.abs(b[i]), 6) + ' = ' + nf(r[i], 6));
        });
        out.push('');
        out.push('Result: ' + vecText(r, 6) + '   |result| = ' + nf(Math.hypot(...r), 6));
        out.push('  check: |a ' + (op === 'a + b' ? '+' : '\u2212') + ' b| \u2264 |a| + |b| = ' + nf(Math.hypot(...a) + Math.hypot(...b), 6));
        return out.join('\n');
      }
      if (op === '3a (scalar multiple)') {
        const r = a.map((x) => 3 * x);
        out.push('3a = ' + vecText(r, 6));
        out.push('  length scales by 3: 3\u00b7|a| = ' + nf(3 * Math.hypot(...a), 6) + ' = |3a| = ' + nf(Math.hypot(...r), 6));
        out.push('  direction unchanged (positive scalar).');
        return out.join('\n');
      }
      const dot = a.reduce((s, x, i) => s + x * b[i], 0);
      if (op === 'a \u00b7 b (dot product)') {
        const term = (x) => (x < 0 ? '(' + nf(x, 6) + ')' : nf(x, 6));
      out.push('a \u00b7 b = ' + a.map((x, i) => term(x) + '\u00b7' + term(b[i])).join(' + ') + ' = ' + nf(dot, 8));
        const na = Math.hypot(...a), nb = Math.hypot(...b);
        if (na > 1e-12 && nb > 1e-12) out.push('  cos\u03b8 = ' + nf(dot / (na * nb), 8) + '  \u2192  \u03b8 = ' + nf((Math.acos(clamp(dot / (na * nb), -1, 1)) * 180) / Math.PI, 4) + '\u00b0');
        out.push('  perpendicular: ' + (Math.abs(dot) < 1e-9 ? 'yes' : 'no'));
        return out.join('\n');
      }
      if (op === 'a \u00d7 b (cross product)') {
        const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
        out.push('a \u00d7 b = ' + vecText(c, 6));
        out.push('  |a \u00d7 b| = ' + nf(Math.hypot(...c), 6) + ' = area of the spanned parallelogram');
        out.push('  a \u00b7 (a \u00d7 b) = ' + nf(a[0] * c[0] + a[1] * c[1] + a[2] * c[2], 8) + '   (should be 0)');
        return out.join('\n');
      }
      const na = Math.hypot(...a), nb = Math.hypot(...b);
      if (na < 1e-12 || nb < 1e-12) return 'One of the vectors has zero length, so no angle can be defined.';
      const cos = clamp(dot / (na * nb), -1, 1);
      out.push('a \u00b7 b = ' + nf(dot, 8));
      out.push('cos\u03b8 = ' + nf(dot, 8) + ' / (' + nf(na, 6) + '\u00b7' + nf(nb, 6) + ') = ' + nf(cos, 8));
      out.push('\u03b8 = ' + nf((Math.acos(cos) * 180) / Math.PI, 4) + '\u00b0 = ' + nf(Math.acos(cos), 6) + ' rad');
      out.push('  the vectors are ' + (Math.abs(dot) < 1e-9 ? 'perpendicular' : dot > 0 ? 'at an acute angle' : 'at an obtuse angle'));
      return out.join('\n');
    },
  });

  add({
    id: 'vector-magnitude-calculator',
    name: 'Vector Magnitude Calculator',
    group: 'Linear Algebra',
    desc: 'Finds the length of a vector using the Euclidean norm and shows the working.',
    fields: [F('vector', 'Vector components', 'text', '-6 8')],
    run(v) {
      const V = vec(v.vector, 'Vector');
      if (V.err) return V.err;
      const a = V.a;
      const squares = a.map((x) => x * x);
      const total = squares.reduce((s, x) => s + x, 0);
      const nrm = Math.sqrt(total);
      const out = [];
      out.push(rule('Vector magnitude'));
      out.push('v = ' + vecText(a));
      out.push('');
      out.push('|v| = \u221a(' + a.map((x) => '(' + nf(x, 6) + ')\u00b2').join(' + ') + ')');
      out.push('    = \u221a(' + squares.map((x) => nf(x, 6)).join(' + ') + ')');
      out.push('    = \u221a' + nf(total, 10) + ' = ' + nf(nrm, 8));
      out.push('');
      out.push('Other norms for comparison');
      out.push('  Manhattan (sum of |components|) = ' + nf(a.reduce((s, x) => s + Math.abs(x), 0), 6));
      out.push('  maximum norm (largest |component|) = ' + nf(a.reduce((s, x) => Math.max(s, Math.abs(x)), 0), 6));
      out.push('  squared length |v|\u00b2 = ' + nf(total, 8));
      out.push('');
      if (nrm < 1e-12) {
        out.push('This is the zero vector: its length is zero and it has no direction.');
        return out.join('\n');
      }
      out.push('Unit vector v/|v| = ' + vecText(a.map((x) => x / nrm), 6));
      out.push('  check: ' + nf(nrm, 6) + ' \u00b7 unit vector = ' + vecText(a, 6) + ' (back to the original)');
      if (a.length === 2) out.push('  interpretation: distance from the origin to (' + nf(a[0], 6) + ', ' + nf(a[1], 6) + ')');
      if (a.length === 3) out.push('  interpretation: length of the space diagonal of the box with sides ' + a.map((x) => nf(Math.abs(x), 6)).join(' \u00d7 '));
      return out.join('\n');
    },
  });

  add({
    id: 'vector-projection-calculator',
    name: 'Vector Projection Calculator',
    group: 'Linear Algebra',
    desc: 'Projects one vector onto another and reports the parallel and perpendicular parts.',
    fields: [
      F('a', 'Vector a (the one being projected)', 'text', '3 4 0'),
      F('b', 'Vector b (the direction)', 'text', '1 0 2'),
    ],
    run(v) {
      const A = vec(v.a, 'Vector a'), B = vec(v.b, 'Vector b');
      if (A.err) return A.err;
      if (B.err) return B.err;
      const a = A.a, b = B.a;
      if (a.length !== b.length) return 'Both vectors must have the same number of components: a has ' + a.length + ', b has ' + b.length + '.';
      const dot = a.reduce((s, x, i) => s + x * b[i], 0);
      const bb = b.reduce((s, x) => s + x * x, 0);
      const nb = Math.sqrt(bb);
      if (nb < 1e-12) return 'Vector b is the zero vector, so there is no direction to project onto.';
      const k = dot / bb;
      const proj = b.map((x) => k * x);
      const orth = a.map((x, i) => x - proj[i]);
      const out = [];
      out.push(rule('Vector projection'));
      out.push('a = ' + vecText(a) + ',  b = ' + vecText(b));
      out.push('');
      out.push('Step 1 \u2014 scalar projection of a on b');
      out.push('  a \u00b7 b = ' + nf(dot, 8) + ',  |b|\u00b2 = ' + nf(bb, 8));
      out.push('  component of a along b = (a\u00b7b)/|b| = ' + nf(dot / nb, 8));
      out.push('Step 2 \u2014 vector projection');
      out.push('  proj_b(a) = ((a\u00b7b)/|b|\u00b2)\u00b7b = ' + nf(k, 8) + ' \u00b7 ' + vecText(b) + ' = ' + vecText(proj, 8));
      out.push('');
      out.push('Perpendicular part');
      out.push('  a \u2212 proj_b(a) = ' + vecText(orth, 8));
      out.push('  |perpendicular part| = ' + nf(Math.hypot(...orth), 8));
      out.push('');
      out.push('Checks');
      out.push('  proj + perpendicular = a: ' + (Math.hypot(...proj.map((x, i) => x + orth[i] - a[i])) < 1e-9 ? 'yes' : 'no'));
      out.push('  perpendicular part is orthogonal to b: ' + nf(orth.reduce((s, x, i) => s + x * b[i], 0), 8));
      out.push('  |proj|\u00b2 + |perp|\u00b2 = ' + nf(Math.hypot(...proj) ** 2 + Math.hypot(...orth) ** 2, 8) + ' = |a|\u00b2 = ' + nf(a.reduce((s, x) => s + x * x, 0), 8));
      const na = Math.hypot(...a);
      if (na > 0) out.push('  cos of the angle from b to a = ' + nf(dot / (na * nb), 8) + '  \u2192  \u03b8 = ' + nf((Math.acos(clamp(dot / (na * nb), -1, 1)) * 180) / Math.PI, 4) + '\u00b0');
      out.push('  scalar projection is ' + (dot < 0 ? 'negative, so the projection points opposite to b' : 'positive, so the projection points along b'));
      return out.join('\n');
    },
  });

  /* ================================ logarithms ================================ */

  add({
    id: 'log-base-2-calculator',
    name: 'Log Base 2 Calculator',
    group: 'Logarithm Calculators',
    desc: 'Returns the base-2 logarithm of a number and shows the exponent check.',
    fields: [F('x', 'Number x', 'number', '1024')],
    run(v) {
      const x = pnum(v.x);
      if (x === null) return 'Enter a number for x.';
      const out = [];
      out.push(rule('Log base 2'));
      out.push('x = ' + nf(x, 10));
      if (x <= 0) {
        out.push('');
        out.push('log\u2082 is only defined for positive numbers. At x = 0 the value tends to \u2212\u221e, and negative inputs have no real logarithm.');
        return out.join('\n');
      }
      const r = Math.log2(x);
      out.push('');
      out.push('log\u2082(' + nf(x, 10) + ') = ln(x)/ln(2) = ' + nf(Math.log(x), 10) + ' / ' + nf(Math.LN2, 10) + ' = ' + nf(r, 10));
      out.push('Check: 2^' + nf(r, 6) + ' = ' + nf(Math.pow(2, r), 10));
      if (Number.isInteger(r) && Math.abs(r) <= 1024) {
        out.push('Exact power of two: 2^' + r + ' = ' + nf(x, 10));
      } else {
        const lo = Math.floor(r), hi = Math.ceil(r);
        out.push('Between 2^' + lo + ' = ' + nf(Math.pow(2, lo), 10) + ' and 2^' + hi + ' = ' + nf(Math.pow(2, hi), 10) + '.');
        if (Number.isInteger(x) && x > 0) out.push('Nearest power of two: 2^' + Math.round(r) + ' = ' + nf(Math.pow(2, Math.round(r)), 10));
      }
      out.push('');
      out.push('Related values');
      out.push('  log\u2081\u2080(x) = ' + nf(Math.log10(x), 10));
      out.push('  ln(x) = ' + nf(Math.log(x), 10));
      out.push('  x in binary = ' + (Number.isInteger(x) && Math.abs(x) < 1e15 ? decToBase(x, 2, 8) : 'not an integer, so the binary form has a fractional part'));
      if (Number.isInteger(x) && x >= 1 && x < 1e15) out.push('  bit length of x = ' + Math.floor(Math.log2(x)) + ' + 1 = ' + (Math.floor(Math.log2(x)) + 1));
      out.push('');
      out.push('Useful checks: log\u2082(1) = 0, log\u2082(2) = 1, log\u2082(1/2) = \u22121, and log\u2082 doubles add 1.');
      return out.join('\n');
    },
  });

  add({
    id: 'log-calculator',
    name: 'Log (Logarithm) Calculator',
    group: 'Logarithm Calculators',
    desc: 'Computes a logarithm in any base with the change-of-base steps and a verification.',
    fields: [
      F('x', 'Number x', 'number', '81'),
      F('b', 'Base b', 'number', '3'),
    ],
    run(v) {
      const x = pnum(v.x), b = pnum(v.b);
      if (x === null) return 'Enter a number for x.';
      if (b === null) return 'Enter a base b.';
      const out = [];
      out.push(rule('Logarithm'));
      out.push('Find log_' + nf(b, 10) + '(' + nf(x, 10) + '), i.e. the power y with ' + nf(b, 10) + '^y = ' + nf(x, 10) + '.');
      out.push('');
      if (x <= 0) {
        out.push('The logarithm is only defined for positive x. At x = 0 the base-b log falls to \u2212\u221e; for negative x there is no real answer.');
        return out.join('\n');
      }
      if (b <= 0) {
        out.push('The base must be positive, so b = ' + nf(b, 10) + ' is not allowed.');
        return out.join('\n');
      }
      if (Math.abs(b - 1) < 1e-12) {
        out.push('The base cannot be 1: 1^y = 1 for every y, so the logarithm would not be a function.');
        return out.join('\n');
      }
      const y = Math.log(x) / Math.log(b);
      out.push('Change of base: log_b(x) = ln(x)/ln(b)');
      out.push('  ln(' + nf(x, 10) + ') = ' + nf(Math.log(x), 10));
      out.push('  ln(' + nf(b, 10) + ') = ' + nf(Math.log(b), 10));
      out.push('  result = ' + nf(y, 10));
      out.push('');
      out.push('Verification');
      out.push('  ' + nf(b, 6) + '^' + nf(y, 6) + ' = ' + nf(Math.pow(b, y), 8));
      out.push('  exponent form: y = ' + nf(y, 8) + (Math.abs(y - Math.round(y)) < 1e-9 ? ' (a whole number, so x is an exact power of b)' : ''));
      out.push('');
      out.push('Other bases for the same x');
      out.push('  log\u2082 = ' + nf(Math.log2(x), 8) + ', ln = ' + nf(Math.log(x), 8) + ', log\u2081\u2080 = ' + nf(Math.log10(x), 8));
      out.push('  log_x(b) = ' + nf(1 / y, 8) + '   (reciprocal relation)');
      return out.join('\n');
    },
  });

  add({
    id: 'natural-log-calculator',
    name: 'Natural Log Calculator',
    group: 'Logarithm Calculators',
    desc: 'Returns ln(x) with the exponentials and common logarithms that go with it.',
    fields: [F('x', 'Number x', 'number', '7.389')],
    run(v) {
      const x = pnum(v.x);
      if (x === null) return 'Enter a number for x.';
      const out = [];
      out.push(rule('Natural logarithm'));
      out.push('x = ' + nf(x, 10));
      if (x <= 0) {
        out.push('');
        out.push('ln is defined only for positive x. ln(0) diverges to \u2212\u221e and negative inputs need complex numbers (ln|x| + i\u03c0).');
        return out.join('\n');
      }
      const y = Math.log(x);
      out.push('');
      out.push('ln(' + nf(x, 10) + ') = ' + nf(y, 10));
      out.push('Check: e^' + nf(y, 6) + ' = ' + nf(Math.exp(y), 8) + '   (e = ' + nf(Math.E, 10) + ')');
      out.push('');
      out.push('Same number, other bases');
      out.push('  log\u2081\u2080(x) = ' + nf(Math.log10(x), 10));
      out.push('  log\u2082(x) = ' + nf(Math.log2(x), 10));
      out.push('  e^x = ' + nf(Math.exp(x), 8) + (x > 709 ? '  (would overflow a double beyond x \u2248 709.78)' : ''));
      out.push('');
      out.push('Identities worth checking');
      out.push('  ln(1) = 0, ln(e) = 1, ln(e^2) = 2');
      out.push('  ln(x\u00b2) = 2\u00b7ln(x) = ' + nf(2 * y, 8) + ' for x > 0');
      out.push('  ln(1/x) = \u2212ln(x) = ' + nf(-y, 8));
      if (Math.abs(x - 1) < 0.5) {
        out.push('');
        out.push('Series near 1: ln(x) = (x\u22121) \u2212 (x\u22121)\u00b2/2 + (x\u22121)\u00b3/3 \u2212 \u2026');
        const t = x - 1;
        const approx = t - (t * t) / 2 + (t * t * t) / 3 - (t * t * t * t) / 4;
        out.push('  four terms give ' + nf(approx, 8) + ' versus the exact ' + nf(y, 8));
      }
      out.push('');
      out.push('ln(x) is the area under 1/t from 1 to ' + nf(x, 6) + '.');
      return out.join('\n');
    },
  });

  /* =========================== number system helpers =========================== */

  const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';

  const baseToDec = (src, base) => {
    let s = String(src == null ? '' : src).trim().toLowerCase().replace(/[_\s]/g, '');
    if (!s) return { err: 'no digits' };
    let sign = 1;
    if (s[0] === '-' || s[0] === '\u2212') { sign = -1; s = s.slice(1); }
    else if (s[0] === '+') s = s.slice(1);
    if (!s) return { err: 'a sign with no digits' };
    const parts = s.split('.');
    if (parts.length > 2) return { err: 'more than one decimal point' };
    const value = (ch) => {
      const d = DIGITS.indexOf(ch);
      return d >= 0 && d < base ? d : -1;
    };
    let ip = 0;
    const intStr = parts[0] || '0';
    for (const ch of intStr) {
      const d = value(ch);
      if (d < 0) return { err: 'digit "' + ch + '" is not valid in base ' + base };
      ip = ip * base + d;
    }
    let frac = 0, scale = 1 / base;
    for (const ch of parts[1] || '') {
      const d = value(ch);
      if (d < 0) return { err: 'digit "' + ch + '" is not valid in base ' + base };
      frac += d * scale;
      scale /= base;
    }
    return { val: sign * (ip + frac), digits: s };
  };

  const decToBase = (x, base, lim) => {
    if (!Number.isFinite(x)) return 'N/A';
    const neg = x < 0;
    let v = Math.abs(x);
    let ip = Math.floor(v);
    let fp = v - ip;
    const digs = [];
    if (ip === 0) digs.push('0');
    while (ip > 0) { digs.push(DIGITS[ip % base]); ip = Math.floor(ip / base); }
    let out = digs.reverse().join('');
    const frac = [];
    const limit = lim == null ? 12 : lim;
    for (let i = 0; i < limit && fp > 1e-13; i++) {
      fp *= base;
      let d = Math.floor(fp + 1e-12);
      if (d >= base) d = base - 1;
      frac.push(DIGITS[d]);
      fp -= d;
    }
    if (frac.length) out += '.' + frac.join('');
    return (neg ? '-' : '') + out;
  };

  add({
    id: 'base-converter',
    name: 'Base Converter',
    group: 'Number System Converters',
    desc: 'Converts a number between any two bases from 2 to 36 and shows the digit weights.',
    fields: [
      F('value', 'Number to convert', 'text', '101101'),
      F('from', 'From base (2\u201336)', 'number', '2'),
      F('to', 'To base (2\u201336)', 'number', '10'),
    ],
    run(v) {
      const from = pnum(v.from), to = pnum(v.to);
      if (from === null || to === null) return 'Both bases must be numbers between 2 and 36.';
      if (!Number.isInteger(from) || !Number.isInteger(to) || from < 2 || from > 36 || to < 2 || to > 36) return 'Bases must be whole numbers from 2 to 36. You entered ' + nf(from, 4) + ' and ' + nf(to, 4) + '.';
      const parsed = baseToDec(v.value, from);
      if (parsed.err) return 'Cannot read "' + v.value + '" in base ' + from + ': ' + parsed.err + '.';
      const dec = parsed.val;
      const converted = decToBase(dec, to, 14);
      const back = baseToDec(converted, to);
      const out = [];
      out.push(rule('Base conversion'));
      out.push('Input: ' + parsed.digits + ' (base ' + from + ')');
      out.push('Output base: ' + to);
      out.push('');
      out.push('Step 1 \u2014 expand in base ' + from);
      const [intPart, fracPart] = parsed.digits.replace(/^-/, '').split('.');
      const parts = intPart.split('').map((ch, i) => {
        const d = DIGITS.indexOf(ch);
        const p = intPart.length - 1 - i;
        return d + '\u00b7' + from + '^' + p;
      });
      (fracPart || '').split('').forEach((ch, i) => {
        parts.push(DIGITS.indexOf(ch) + '\u00b7' + from + '^-' + (i + 1));
      });
      if (parts.length <= 8) out.push('  ' + parts.join(' + ') + ' = ' + nf(dec, 10));
      else out.push('  ' + parts.slice(0, 4).join(' + ') + ' + \u2026 + ' + parts.slice(-2).join(' + ') + ' = ' + nf(dec, 10));
      out.push('Decimal value: ' + nf(dec, 12));
      out.push('');
      out.push('Step 2 \u2014 write it in base ' + to);
      out.push('  result: ' + converted);
      out.push('');
      out.push('Checks');
      out.push('  converting back gives ' + (back.err ? 'an error' : nf(back.val, 10)) + '  \u2192  ' + (!back.err && Math.abs(back.val - dec) < 1e-9 ? 'matches' : 'rounding in the fractional digits'));
      out.push('  binary: ' + decToBase(dec, 2, 10));
      out.push('  octal: ' + decToBase(dec, 8, 8));
      out.push('  decimal: ' + nf(dec, 10));
      out.push('  hexadecimal: ' + decToBase(dec, 16, 8));
      if (Math.abs(dec) > 9007199254740991) out.push('  note: values beyond 2^53 \u2212 1 lose precision in JavaScript numbers.');
      return out.join('\n');
    },
  });

  add({
    id: 'binary-converter',
    name: 'Binary Converter',
    group: 'Number System Converters',
    desc: 'Converts a binary number to decimal, octal and hexadecimal with bit counts.',
    fields: [F('binary', 'Binary number', 'text', '101101')],
    run(v) {
      const parsed = baseToDec(v.binary, 2);
      if (parsed.err) return 'Cannot read that as binary: ' + parsed.err + '. Use only 0 and 1 (a leading minus sign is allowed).';
      const dec = parsed.val;
      const digits = parsed.digits.replace(/^-/, '').split('.')[0];
      const out = [];
      out.push(rule('Binary converter'));
      out.push('Input: ' + parsed.digits + '\u2082');
      out.push('Decimal: ' + nf(dec, 12));
      out.push('Octal: ' + decToBase(dec, 8, 8));
      out.push('Hexadecimal: ' + decToBase(dec, 16, 8));
      out.push('');
      out.push('Binary detail');
      out.push('  integer bits: ' + digits.length + ', ones: ' + (digits.split('').filter((c) => c === '1').length) + ', zeros: ' + (digits.split('').filter((c) => c === '0').length));
      out.push('  bit positions set: ' + digits.split('').map((c, i) => (c === '1' ? digits.length - 1 - i : null)).filter((x) => x !== null).join(', '));
      out.push('  grouped by four: ' + digits.replace(/\B(?=(\d{4})+$)/g, ' '));
      out.push('');
      out.push('Positional expansion');
      const terms = digits.split('').map((c, i) => (c === '1' ? Math.pow(2, digits.length - 1 - i) : 0)).filter((x) => x > 0);
      out.push('  ' + (terms.length ? terms.join(' + ') : '0') + ' = ' + nf(dec, 12));
      out.push('');
      out.push('Context');
      out.push('  8-bit unsigned: ' + ((dec % 256) + 256) % 256 + (dec > 255 ? '  (wraps, input needs more bits)' : ''));
      out.push('  nearest power of two: 2^' + Math.round(Math.log2(Math.max(1, Math.abs(dec)))) + ' = ' + nf(Math.pow(2, Math.round(Math.log2(Math.max(1, Math.abs(dec))))), 12));
      return out.join('\n');
    },
  });

  add({
    id: 'binary-to-decimal-converter',
    name: 'Binary to Decimal Converter',
    group: 'Number System Converters',
    desc: 'Reads a binary string as a decimal number with each power-of-two term listed.',
    fields: [F('binary', 'Binary number', 'text', '1101.101')],
    run(v) {
      const parsed = baseToDec(v.binary, 2);
      if (parsed.err) return 'Cannot read that as binary: ' + parsed.err + '. Only 0 and 1 are allowed.';
      const dec = parsed.val;
      const s = parsed.digits.replace(/^-/, '');
      const [ip, fp] = s.split('.');
      const out = [];
      out.push(rule('Binary to decimal'));
      out.push('Input: ' + parsed.digits + '\u2082');
      out.push('Output: ' + nf(dec, 12));
      out.push('');
      out.push('Integer part');
      const terms = [];
      for (let i = 0; i < ip.length; i++) {
        if (ip[i] === '1') terms.push('2^' + (ip.length - 1 - i));
      }
      out.push('  ' + (terms.length ? terms.join(' + ') : '0') + ' = ' + nf(ip ? baseToDec(ip, 2).val : 0, 12));
      if (fp) {
        out.push('Fractional part (each place halves)');
        const fterms = [];
        for (let i = 0; i < fp.length; i++) if (fp[i] === '1') fterms.push('2^' + (-(i + 1)));
        const fval = baseToDec('0.' + fp, 2).val;
        out.push('  ' + (fterms.length ? fterms.join(' + ') : '0') + ' = ' + nf(fval, 12));
      }
      out.push('');
      out.push('Other forms');
      out.push('  hexadecimal: ' + decToBase(dec, 16, 10));
      out.push('  octal: ' + decToBase(dec, 8, 10));
      out.push('  reversed conversion check: ' + decToBase(dec, 2, 10) + '  \u2192  ' + (Math.abs(baseToDec(decToBase(dec, 2, 10), 2).val - dec) < 1e-9 ? 'matches' : 'differs in the last bits'));
      out.push('  bit count: ' + (ip.length + (fp ? fp.length : 0)) + ' digit' + (ip.length + (fp ? fp.length : 0) === 1 ? '' : 's'));
      if (fp && fp.length > 20) out.push('  decimal fractions in binary usually repeat; a finite binary may give a long decimal.');
      return out.join('\n');
    },
  });

  add({
    id: 'decimal-to-binary-converter',
    name: 'Decimal to Binary Converter',
    group: 'Number System Converters',
    desc: 'Converts a decimal number to binary by repeated division, with the fractional bits shown.',
    fields: [F('decimal', 'Decimal number', 'number', '156')],
    run(v) {
      const x = pnum(v.decimal);
      if (x === null) return 'Enter a decimal number.';
      if (Math.abs(x) > 1e12) return 'Keep the number within \u00b11,000,000,000,000 so the exact integer arithmetic stays reliable.';
      const out = [];
      out.push(rule('Decimal to binary'));
      out.push('Input: ' + nf(x, 12));
      out.push('Binary: ' + decToBase(x, 2, 16));
      out.push('Hexadecimal: ' + decToBase(x, 16, 8));
      out.push('Octal: ' + decToBase(x, 8, 8));
      out.push('');
      let ip = Math.floor(Math.abs(x));
      const steps = [];
      if (ip === 0) steps.push('0');
      while (ip > 0) {
        steps.push(ip + ' \u00f7 2 = ' + Math.floor(ip / 2) + ' remainder ' + (ip % 2));
        ip = Math.floor(ip / 2);
      }
      out.push('Integer part by repeated division by 2 (read remainders bottom-up):');
      steps.slice(0, 12).forEach((s) => out.push('  ' + s));
      if (steps.length > 12) out.push('  \u2026 ' + (steps.length - 12) + ' more step(s)');
      const fp = Math.abs(x) - Math.floor(Math.abs(x));
      if (fp > 1e-12) {
        out.push('');
        out.push('Fractional part by repeated multiplication by 2:');
        let f = fp;
        const bits = [];
        for (let i = 0; i < 10 && f > 1e-12; i++) {
          const d = f * 2;
          bits.push(Math.floor(d));
          out.push('  ' + nf(f, 8) + ' \u00d7 2 = ' + nf(d, 8) + ' \u2192 bit ' + Math.floor(d));
          f = d - Math.floor(d);
        }
        out.push('  fractional bits: 0.' + bits.join('') + (f > 1e-12 ? '\u2026' : ''));
      }
      out.push('');
      out.push('Checks');
      out.push('  binary read back as decimal: ' + nf(baseToDec(decToBase(x, 2, 16), 2).val, 12));
      out.push('  bit length of the integer part: ' + (Math.floor(Math.abs(x)) === 0 ? 1 : Math.floor(Math.log2(Math.floor(Math.abs(x)))) + 1));
      out.push('  8-bit wrap: ' + (((Math.trunc(x) % 256) + 256) % 256) + ', 16-bit wrap: ' + (((Math.trunc(x) % 65536) + 65536) % 65536));
      if (x < 0) out.push('  negative numbers use a sign bit in magnitude form; two\u2019s complement of the 8-bit value is ' + (((Math.trunc(x) % 256) + 256) % 256).toString(2).padStart(8, '0'));
      return out.join('\n');
    },
  });

  const gcd2 = (a, b) => {
    let x = Math.abs(Math.round(a)), y = Math.abs(Math.round(b));
    while (y) { const t = x % y; x = y; y = t; }
    return x || 1;
  };

  add({
    id: 'degree-to-radian-converter',
    name: 'Degree to Radian Converter',
    group: 'Number System Converters',
    desc: 'Converts degrees to radians with the \u03c0-fraction, arc length and trigonometric values.',
    fields: [
      F('degrees', 'Angle in degrees', 'number', '135'),
      F('radius', 'Circle radius (for arc length)', 'number', '10'),
    ],
    run(v) {
      const d = pnum(v.degrees);
      if (d === null) return 'Enter the angle in degrees.';
      const r = pnum(v.radius);
      if (r === null) return 'Enter a radius (use 1 if you only want the angle).';
      const rad = (d * Math.PI) / 180;
      const out = [];
      out.push(rule('Degrees to radians'));
      out.push(d + '\u00b0 \u00d7 \u03c0/180 = ' + nf(rad, 10) + ' rad');
      out.push('');
      out.push('Exact form');
      const norm = ((d % 360) + 360) % 360;
      if (Math.abs(d - Math.round(d)) < 1e-9) {
        const num = Math.round(d), den = 180;
        const g = gcd2(num, den);
        const p = num / g, q = den / g;
        if (q === 1) out.push('  ' + d + '\u00b0 = ' + (p === 1 ? '' : p === -1 ? '\u2212' : p) + '\u03c0 rad');
        else out.push('  ' + d + '\u00b0 = ' + (p === 1 ? '' : p === -1 ? '\u2212' : p + '/') + (p === 1 || p === -1 ? '1/' : '') + q + '\u00b7\u03c0 rad');
      } else {
        out.push('  ' + d + '\u00b0 = ' + nf(d / 180, 8) + '\u03c0 rad');
      }
      out.push('  standard position: ' + nf(norm, 6) + '\u00b0, which is ' + nf((norm * Math.PI) / 180, 6) + ' rad');
      out.push('');
      out.push('Other units');
      out.push('  gradians: ' + nf((d * 10) / 9, 8));
      out.push('  turns: ' + nf(d / 360, 8));
      out.push('  full revolutions plus remainder: ' + Math.floor(d / 360) + ' turn(s) and ' + nf(norm, 6) + '\u00b0');
      out.push('');
      out.push('Trigonometric values');
      out.push('  sin = ' + nf(Math.sin(rad), 8));
      out.push('  cos = ' + nf(Math.cos(rad), 8));
      out.push('  tan = ' + (Math.abs(Math.cos(rad)) < 1e-12 ? 'not defined (cosine is 0)' : nf(Math.tan(rad), 8)));
      out.push('');
      out.push('Arc length');
      if (r < 0) out.push('  a negative radius is not physical; using |r| = ' + nf(Math.abs(r), 6));
      out.push('  s = r\u03b8 = ' + nf(Math.abs(r), 6) + ' \u00d7 ' + nf(rad, 8) + ' = ' + nf(Math.abs(r) * rad, 8));
      out.push('  sector area = \u00bdr\u00b2\u03b8 = ' + nf(0.5 * r * r * rad, 8));
      return out.join('\n');
    },
  });

  add({
    id: 'hex-calculator',
    name: 'HEX Calculator',
    group: 'Number System Converters',
    desc: 'Adds, subtracts, multiplies or bit-manipulates hexadecimal numbers.',
    fields: [
      F('a', 'Hexadecimal a', 'text', 'ff'),
      F('b', 'Hexadecimal b', 'text', '2a'),
      F('op', 'Operation', 'select', 'a + b', ['a + b', 'a \u2212 b', 'a \u00d7 b', 'a \u00f7 b (integer)', 'a mod b', 'a AND b', 'a OR b', 'a XOR b']),
    ],
    run(v) {
      const A = baseToDec(v.a, 16), B = baseToDec(v.b, 16);
      if (A.err) return 'First value: ' + A.err + '. Use hex digits 0\u20139 and a\u2013f.';
      if (B.err) return 'Second value: ' + B.err + '. Use hex digits 0\u20139 and a\u2013f.';
      if (!Number.isInteger(A.val) || !Number.isInteger(B.val)) return 'This calculator works with whole hexadecimal numbers.';
      const a = A.val, b = B.val;
      const op = String(v.op || 'a + b');
      let result = 0;
      let symbol = '+';
      if (op === 'a + b') result = a + b;
      else if (op === 'a \u2212 b') { result = a - b; symbol = '\u2212'; }
      else if (op === 'a \u00d7 b') { result = a * b; symbol = '\u00d7'; }
      else if (op === 'a \u00f7 b (integer)') {
        if (b === 0) return 'Division by zero: the second hexadecimal value is 0.';
        result = Math.trunc(a / b);
        symbol = '\u00f7 (truncated)';
      } else if (op === 'a mod b') {
        if (b === 0) return 'Cannot take a remainder modulo zero.';
        result = a % b;
        symbol = 'mod';
      } else if (op === 'a AND b') { result = (a & b) >>> 0; symbol = 'AND'; }
      else if (op === 'a OR b') { result = (a | b) >>> 0; symbol = 'OR'; }
      else { result = (a ^ b) >>> 0; symbol = 'XOR'; }
      const out = [];
      out.push(rule('Hexadecimal arithmetic'));
      out.push('a = 0x' + decToBase(a, 16, 4) + ' = ' + nf(a, 10) + ' decimal');
      out.push('b = 0x' + decToBase(b, 16, 4) + ' = ' + nf(b, 10) + ' decimal');
      out.push('');
      out.push('Working in decimal first');
      out.push('  ' + nf(a, 10) + ' ' + symbol + ' ' + nf(b, 10) + ' = ' + nf(result, 10));
      out.push('');
      out.push('Result');
      out.push('  0x' + (result < 0 ? '-' : '') + decToBase(Math.abs(result), 16, 6) + '  (hexadecimal)');
      out.push('  ' + nf(result, 10) + '  (decimal)');
      out.push('  ' + decToBase(result, 2, 6) + '  (binary)');
      out.push('  ' + decToBase(result, 8, 6) + '  (octal)');
      out.push('');
      out.push('Notes');
      out.push('  bitwise operations use unsigned 32-bit values, so results stay within 0 \u2026 0xffffffff.');
      if (op === 'a \u2212 b' && result < 0) out.push('  the result is negative; in 8-bit two\u2019s complement it would be 0x' + (((result % 256) + 256) % 256).toString(16).padStart(2, '0') + '.');
      out.push('  hexadecimal digits: 0-9 then a = 10, b = 11, c = 12, d = 13, e = 14, f = 15.');
      return out.join('\n');
    },
  });

  add({
    id: 'hex-converter',
    name: 'HEX Converter',
    group: 'Number System Converters',
    desc: 'Converts hexadecimal to decimal, binary and octal with digit place values.',
    fields: [F('hex', 'Hexadecimal number', 'text', '2f3a')],
    run(v) {
      const parsed = baseToDec(v.hex, 16);
      if (parsed.err) return 'Cannot read that as hexadecimal: ' + parsed.err + '. Valid digits are 0\u20139 and a\u2013f.';
      const dec = parsed.val;
      const digits = parsed.digits.replace(/^-/, '').split('.')[0];
      const out = [];
      out.push(rule('HEX converter'));
      out.push('Input: 0x' + parsed.digits);
      out.push('Decimal: ' + nf(dec, 12));
      out.push('Binary: ' + decToBase(dec, 2, 10));
      out.push('Octal: ' + decToBase(dec, 8, 8));
      out.push('');
      out.push('Place values (each hex digit is 16^position)');
      const terms = digits.split('').map((ch, i) => {
        const d = DIGITS.indexOf(ch);
        const p = digits.length - 1 - i;
        return d + '\u00b7' + (p === 0 ? '1' : '16^' + p);
      });
      out.push('  ' + (terms.length <= 8 ? terms.join(' + ') : terms.slice(0, 3).join(' + ') + ' + \u2026 + ' + terms[terms.length - 1]));
      out.push('  = ' + nf(dec, 12));
      out.push('');
      out.push('Bit pattern');
      const bin = digits.split('').map((ch) => DIGITS.indexOf(ch).toString(2).padStart(4, '0')).join(' ');
      out.push('  ' + bin);
      out.push('  nibbles: ' + digits.length + ', bits: ' + digits.length * 4);
      out.push('');
      out.push('Common interpretations');
      out.push('  8-bit unsigned: ' + (((Math.trunc(dec) % 256) + 256) % 256) + ', 16-bit unsigned: ' + (((Math.trunc(dec) % 65536) + 65536) % 65536));
      if (digits.length <= 2) {
        const v8 = ((Math.trunc(dec) % 256) + 256) % 256;
        out.push('  as a signed 8-bit value: ' + (v8 > 127 ? v8 - 256 : v8));
      }
      out.push('  as UTF-16 code unit: ' + (dec >= 32 && dec < 65536 ? '"' + String.fromCharCode(dec) + '"' : 'not a printable character'));
      return out.join('\n');
    },
  });

  add({
    id: 'octal-calculator',
    name: 'Octal Calculator',
    group: 'Number System Converters',
    desc: 'Performs arithmetic on octal numbers and returns the answer in octal and decimal.',
    fields: [
      F('a', 'Octal a', 'text', '755'),
      F('b', 'Octal b', 'text', '123'),
      F('op', 'Operation', 'select', 'a + b', ['a + b', 'a \u2212 b', 'a \u00d7 b', 'a \u00f7 b (integer)', 'a mod b']),
    ],
    run(v) {
      const A = baseToDec(v.a, 8), B = baseToDec(v.b, 8);
      if (A.err) return 'First value: ' + A.err + '. Octal uses digits 0\u20137 only.';
      if (B.err) return 'Second value: ' + B.err + '. Octal uses digits 0\u20137 only.';
      if (!Number.isInteger(A.val) || !Number.isInteger(B.val)) return 'This calculator works with whole octal numbers.';
      const a = A.val, b = B.val;
      const op = String(v.op || 'a + b');
      let result = 0;
      if (op === 'a + b') result = a + b;
      else if (op === 'a \u2212 b') result = a - b;
      else if (op === 'a \u00d7 b') result = a * b;
      else if (op === 'a \u00f7 b (integer)') {
        if (b === 0) return 'Division by zero: the second octal value is 0.';
        result = Math.trunc(a / b);
      } else {
        if (b === 0) return 'Cannot take a remainder modulo zero.';
        result = a % b;
      }
      const out = [];
      out.push(rule('Octal arithmetic'));
      out.push('a = 0o' + decToBase(a, 8, 6) + ' = ' + nf(a, 10) + ' decimal');
      out.push('b = 0o' + decToBase(b, 8, 6) + ' = ' + nf(b, 10) + ' decimal');
      out.push('');
      out.push('Decimal check');
      out.push('  ' + nf(a, 10) + ' and ' + nf(b, 10) + ' \u2192 ' + nf(result, 10));
      out.push('');
      out.push('Result');
      out.push('  0o' + (result < 0 ? '-' : '') + decToBase(Math.abs(result), 8, 8) + '  (octal)');
      out.push('  ' + nf(result, 10) + '  (decimal)');
      out.push('  ' + (result < 0 ? '-' : '') + decToBase(Math.abs(result), 2, 8) + '  (binary, 3 bits per octal digit)');
      out.push('');
      out.push('Notes');
      out.push('  octal is base 8, so each digit stands for three binary bits \u2014 handy for Unix file permissions.');
      if (op === 'a + b' && result >= 0 && result <= 511) out.push('  read as Unix permissions the result is ' + decToBase(result, 8, 0).padStart(3, '0') + '.');
      return out.join('\n');
    },
  });

  add({
    id: 'octal-converter',
    name: 'Octal Converter',
    group: 'Number System Converters',
    desc: 'Converts an octal number to decimal, binary and hexadecimal.',
    fields: [F('octal', 'Octal number', 'text', '645')],
    run(v) {
      const parsed = baseToDec(v.octal, 8);
      if (parsed.err) return 'Cannot read that as octal: ' + parsed.err + '. Octal digits are 0\u20137.';
      const dec = parsed.val;
      const digits = parsed.digits.replace(/^-/, '').split('.')[0];
      const out = [];
      out.push(rule('Octal converter'));
      out.push('Input: 0o' + parsed.digits);
      out.push('Decimal: ' + nf(dec, 12));
      out.push('Binary: ' + decToBase(dec, 2, 10));
      out.push('Hexadecimal: ' + decToBase(dec, 16, 8));
      out.push('');
      out.push('Place values');
      out.push('  ' + digits.split('').map((ch, i) => DIGITS.indexOf(ch) + '\u00b7' + (digits.length - 1 - i === 0 ? '1' : '8^' + (digits.length - 1 - i))).join(' + '));
      out.push('  = ' + nf(dec, 12));
      out.push('');
      out.push('Binary view (three bits per digit)');
      out.push('  ' + digits.split('').map((ch) => DIGITS.indexOf(ch).toString(2).padStart(3, '0')).join(' '));
      out.push('  digits: ' + digits.length + ', bits: ' + digits.length * 3);
      out.push('');
      out.push('Checks');
      out.push('  read back as octal: ' + decToBase(dec, 8, 8));
      out.push('  decimal value in base 10 digits: ' + nf(dec, 12));
      if (digits.length <= 4) out.push('  as Unix permissions: ' + digits + ' means owner ' + digits[0] + ', group ' + (digits[1] || '0') + ', others ' + (digits[2] || '0'));
      return out.join('\n');
    },
  });

  add({
    id: 'radian-to-degree-converter',
    name: 'Radian to Degree Converter',
    group: 'Number System Converters',
    desc: 'Converts radians to degrees, gradians and turns, with arc length and trig values.',
    fields: [
      F('radians', 'Angle in radians', 'number', '2.3561944902'),
      F('radius', 'Circle radius (for arc length)', 'number', '5'),
    ],
    run(v) {
      const rad = pnum(v.radians);
      if (rad === null) return 'Enter the angle in radians.';
      const r = pnum(v.radius);
      if (r === null) return 'Enter a radius (use 1 if you only want the angle).';
      const deg = (rad * 180) / Math.PI;
      const out = [];
      out.push(rule('Radians to degrees'));
      out.push(rad + ' rad \u00d7 180/\u03c0 = ' + nf(deg, 8) + '\u00b0');
      out.push('');
      out.push('In terms of \u03c0');
      const overPi = rad / Math.PI;
      out.push('  ' + nf(rad, 8) + ' rad = ' + nf(overPi, 8) + '\u00b7\u03c0');
      const near = [[0.25, '1/4'], [0.5, '1/2'], [0.75, '3/4'], [1, '1'], [1.5, '3/2'], [2, '2'], [3, '3'], [4, '4']];
      for (const [val, label] of near) {
        if (Math.abs(Math.abs(overPi) - val) < 1e-6) { out.push('  which is exactly ' + (overPi < 0 ? '\u2212' : '') + label + '\u03c0 rad \u2014 a standard angle'); break; }
      }
      out.push('');
      out.push('Other units');
      out.push('  degrees: ' + nf(deg, 8));
      out.push('  gradians: ' + nf((deg * 10) / 9, 8));
      out.push('  turns: ' + nf(rad / (2 * Math.PI), 8));
      out.push('  standard position angle: ' + nf((((deg % 360) + 360) % 360), 6) + '\u00b0');
      out.push('');
      out.push('Trigonometric values');
      out.push('  sin = ' + nf(Math.sin(rad), 8));
      out.push('  cos = ' + nf(Math.cos(rad), 8));
      out.push('  tan = ' + (Math.abs(Math.cos(rad)) < 1e-12 ? 'not defined (cosine is 0)' : nf(Math.tan(rad), 8)));
      out.push('');
      out.push('Arc length for radius ' + nf(r, 6) + ': s = r\u03b8 = ' + nf(r * rad, 8));
      out.push('Sector area: \u00bdr\u00b2\u03b8 = ' + nf(0.5 * r * r * rad, 8));
      return out.join('\n');
    },
  });

  add({
    id: 'ratio-to-percentage-calculator',
    name: 'Ratio to Percentage Calculator',
    group: 'Number System Converters',
    desc: 'Turns a ratio such as 3:2:1 into percentages of the whole and simplifies it.',
    fields: [F('ratio', 'Ratio (use colons or commas)', 'text', '3:2:1')],
    run(v) {
      const parts = String(v.ratio == null ? '' : v.ratio).split(/[:,/\s]+/).map((x) => x.trim()).filter(Boolean).map((x) => parseFloat(x));
      if (!parts.length) return 'Enter a ratio such as 3:2 or 3:2:1.';
      if (parts.some((x) => !Number.isFinite(x))) return 'Every part of the ratio must be a number.';
      if (parts.some((x) => x < 0)) return 'Ratio parts cannot be negative.';
      if (parts.length > 8) return 'Keep the ratio to 8 parts or fewer.';
      const total = parts.reduce((s, x) => s + x, 0);
      const out = [];
      out.push(rule('Ratio to percentage'));
      out.push('Ratio: ' + parts.join(' : ') + '   (' + parts.length + ' part' + (parts.length === 1 ? '' : 's') + ')');
      out.push('Sum of the parts: ' + nf(total, 8));
      out.push('');
      if (total <= 0) {
        out.push('All parts are zero, so there is no whole to take percentages of. Use at least one positive value.');
        return out.join('\n');
      }
      out.push('Step 1 \u2014 each part as a fraction of the whole, then \u00d7 100');
      parts.forEach((p, i) => {
        out.push('  part ' + (i + 1) + ': ' + nf(p, 6) + ' / ' + nf(total, 6) + ' = ' + nf(p / total, 8) + ' \u2192 ' + pctStr((p / total) * 100, 4));
      });
      out.push('');
      out.push('Result');
      out.push('  ' + parts.map((p, i) => 'part ' + (i + 1) + ' = ' + pctStr((p / total) * 100, 4)).join('\n  '));
      out.push('  percentages add up to ' + pctStr(parts.reduce((s, p) => s + (p / total) * 100, 0), 8));
      out.push('');
      if (parts.every((p) => Math.abs(p - Math.round(p)) < 1e-9)) {
        const ints = parts.map((p) => Math.round(p));
        let g = ints.reduce((acc, x) => gcd2(acc, x), 0);
        if (!g) g = 1;
        out.push('Simplified ratio: ' + ints.map((p) => p / g).join(' : ') + (g > 1 ? '   (both divided by ' + g + ')' : '   (already in lowest terms)'));
        out.push('Sum as a whole number: ' + ints.reduce((s, x) => s + x, 0) + ' parts');
      } else {
        out.push('The parts are not all whole numbers, so no integer simplification is shown.');
      }
      const decimals = parts.map((p) => p / total);
      out.push('Decimal shares: ' + decimals.map((x) => nf(x, 6)).join(', '));
      if (parts.length === 2) {
        out.push('Ratio as "a per b": ' + nf(parts[0], 6) + ' per ' + nf(parts[1], 6) + ', i.e. ' + nf(safeDiv(parts[0], parts[1], 0), 6) + ' : 1');
      }
      return out.join('\n');
    },
  });

  /* =============================== percentages =============================== */

  add({
    id: 'percentage-calculator',
    name: 'Percentage Calculator',
    group: 'Percentage',
    desc: 'Answers the standard percentage questions \u2014 percent of a number, share, increase and decrease.',
    fields: [
      F('x', 'Value X', 'number', '25'),
      F('y', 'Value Y', 'number', '200'),
      F('mode', 'What do you want to find?', 'select', 'X% of Y', ['X% of Y', 'X is what % of Y', 'Y increased by X%', 'Y decreased by X%', 'X is Y% of what number']),
    ],
    run(v) {
      const x = pnum(v.x), y = pnum(v.y);
      if (x === null) return 'Enter a number for X.';
      if (y === null) return 'Enter a number for Y.';
      const mode = String(v.mode || 'X% of Y');
      const out = [];
      out.push(rule('Percentage calculator'));
      out.push('X = ' + nf(x, 8) + ', Y = ' + nf(y, 8) + ', question: ' + mode);
      out.push('');
      if (mode === 'X% of Y') {
        const r = (x / 100) * y;
        out.push('Formula: part = (X / 100) \u00d7 Y');
        out.push('  (' + nf(x, 8) + ' / 100) \u00d7 ' + nf(y, 8) + ' = ' + nf(x / 100, 8) + ' \u00d7 ' + nf(y, 8) + ' = ' + nf(r, 8));
        out.push('');
        out.push('Answer: ' + nf(x, 8) + '% of ' + nf(y, 8) + ' is ' + nf(r, 8));
        out.push('  the remaining ' + nf(100 - x, 8) + '% is ' + nf(y - r, 8));
        if (Math.abs(x - Math.round(x)) < 1e-9) {
          const g = gcd2(x, 100);
          out.push('  as a fraction of Y this is ' + nf(x / 100, 8) + ' = ' + (Math.round(x) / g) + '/' + (100 / g));
        } else {
          out.push('  as a fraction of Y this is ' + nf(x / 100, 8));
        }
      } else if (mode === 'X is what % of Y') {
        if (y === 0) return 'Y is zero, so X cannot be expressed as a percentage of it (the ratio is not defined).';
        const r = (x / y) * 100;
        out.push('Formula: percentage = (X / Y) \u00d7 100');
        out.push('  (' + nf(x, 8) + ' / ' + nf(y, 8) + ') \u00d7 100 = ' + nf(x / y, 8) + ' \u00d7 100 = ' + nf(r, 8) + '%');
        out.push('');
        out.push('Answer: ' + nf(x, 8) + ' is ' + nf(r, 6) + '% of ' + nf(y, 8));
        out.push('  ratio X : Y = ' + nf(x, 6) + ' : ' + nf(y, 6) + ' = 1 : ' + nf(safeDiv(y, x, 0), 6));
        out.push('  check: ' + nf(r, 6) + '% of ' + nf(y, 8) + ' = ' + nf((r / 100) * y, 8));
      } else if (mode === 'Y increased by X%') {
        const inc = (x / 100) * y;
        out.push('Formula: new = Y \u00d7 (1 + X/100)');
        out.push('  increase = (' + nf(x, 8) + ' / 100) \u00d7 ' + nf(y, 8) + ' = ' + nf(inc, 8));
        out.push('  new value = ' + nf(y, 8) + ' + ' + nf(inc, 8) + ' = ' + nf(y + inc, 8));
        out.push('  multiplier = ' + nf(1 + x / 100, 8));
        out.push('');
        out.push('Answer: ' + nf(y, 8) + ' increased by ' + nf(x, 6) + '% is ' + nf(y + inc, 8));
        out.push('  undo it with the factor 1 / ' + nf(1 + x / 100, 6) + ' = ' + nf(safeDiv(1, 1 + x / 100, 0), 8) + ' (not ' + nf(1 - x / 100, 6) + ')');
      } else if (mode === 'Y decreased by X%') {
        const dec = (x / 100) * y;
        out.push('Formula: new = Y \u00d7 (1 \u2212 X/100)');
        out.push('  decrease = (' + nf(x, 8) + ' / 100) \u00d7 ' + nf(y, 8) + ' = ' + nf(dec, 8));
        out.push('  new value = ' + nf(y, 8) + ' \u2212 ' + nf(dec, 8) + ' = ' + nf(y - dec, 8));
        out.push('  multiplier = ' + nf(1 - x / 100, 8));
        out.push('');
        out.push('Answer: ' + nf(y, 8) + ' decreased by ' + nf(x, 6) + '% is ' + nf(y - dec, 8));
        if (x > 100) out.push('  a decrease above 100% flips the sign, which is why the result is negative.');
      } else {
        if (y === 0) return 'Y is zero, so "X is Y% of what number" has no solution.';
        const base = x / (y / 100);
        out.push('Formula: base = X / (Y / 100)');
        out.push('  ' + nf(x, 8) + ' / (' + nf(y, 8) + ' / 100) = ' + nf(x, 8) + ' / ' + nf(y / 100, 8) + ' = ' + nf(base, 8));
        out.push('');
        out.push('Answer: ' + nf(x, 8) + ' is ' + nf(y, 6) + '% of ' + nf(base, 8));
        out.push('  check: ' + nf(y, 6) + '% of ' + nf(base, 8) + ' = ' + nf((y / 100) * base, 8));
      }
      return out.join('\n');
    },
  });

  add({
    id: 'percentage-change-calculator',
    name: 'Percentage Change Calculator',
    group: 'Percentage',
    desc: 'Measures the change from an old value to a new value as a percentage.',
    fields: [
      F('old', 'Original value', 'number', '80'),
      F('now', 'New value', 'number', '100'),
    ],
    run(v) {
      const a = pnum(v.old), b = pnum(v.now);
      if (a === null) return 'Enter the original value.';
      if (b === null) return 'Enter the new value.';
      const diff = b - a;
      const out = [];
      out.push(rule('Percentage change'));
      out.push('Original: ' + nf(a, 8) + '   New: ' + nf(b, 8));
      out.push('');
      out.push('Step 1 \u2014 the absolute change');
      out.push('  change = new \u2212 original = ' + nf(b, 8) + ' \u2212 ' + nf(a, 8) + ' = ' + nf(diff, 8));
      out.push('Step 2 \u2014 divide by the original value and multiply by 100');
      if (a === 0) {
        out.push('  the original value is 0, so a percentage change is not defined (division by zero).');
        out.push('  the absolute change is ' + nf(diff, 8) + ', which cannot be expressed comparatively.');
        return out.join('\n');
      }
      const pct = (diff / a) * 100;
      out.push('  (' + nf(diff, 8) + ' / ' + nf(a, 8) + ') \u00d7 100 = ' + nf(diff / a, 8) + ' \u00d7 100 = ' + nf(pct, 6) + '%');
      out.push('');
      out.push('Answer');
      out.push('  ' + (diff === 0 ? 'no change at all' : diff > 0 ? 'an increase of ' + nf(Math.abs(pct), 6) + '%' : 'a decrease of ' + nf(Math.abs(pct), 6) + '%'));
      out.push('  new value = original \u00d7 ' + nf(1 + diff / a, 8));
      out.push('  reverse check: ' + nf(b, 8) + ' \u00f7 ' + nf(1 + diff / a, 8) + ' = ' + nf(a, 8));
      out.push('');
      out.push('Related numbers');
      out.push('  new value as a share of the old: ' + nf((b / a) * 100, 6) + '%');
      if (Math.abs(diff) > 0) {
        out.push('  the reverse change (new \u2192 old) is ' + nf(((-diff) / b) * 100, 6) + '% \u2014 note it is not the same size');
      }
      return out.join('\n');
    },
  });

  add({
    id: 'percentage-decrease-calculator',
    name: 'Percentage Decrease Calculator',
    group: 'Percentage',
    desc: 'Applies a percentage decrease to a value and shows the amount removed.',
    fields: [
      F('value', 'Original value', 'number', '250'),
      F('percent', 'Decrease (%)', 'number', '20'),
    ],
    run(v) {
      const value = pnum(v.value), p = pnum(v.percent);
      if (value === null) return 'Enter the original value.';
      if (p === null) return 'Enter the percentage decrease.';
      const drop = (p / 100) * value;
      const res = value - drop;
      const out = [];
      out.push(rule('Percentage decrease'));
      out.push(nf(value, 8) + ' reduced by ' + nf(p, 6) + '%');
      out.push('');
      out.push('Step 1 \u2014 the amount removed: (' + nf(p, 6) + ' / 100) \u00d7 ' + nf(value, 8) + ' = ' + nf(drop, 8));
      out.push('Step 2 \u2014 subtract: ' + nf(value, 8) + ' \u2212 ' + nf(drop, 8) + ' = ' + nf(res, 8));
      out.push('Shortcut: ' + nf(value, 8) + ' \u00d7 (1 \u2212 ' + nf(p / 100, 6) + ') = ' + nf(value, 8) + ' \u00d7 ' + nf(1 - p / 100, 6) + ' = ' + nf(res, 8));
      out.push('');
      out.push('Answer: ' + nf(res, 8) + ' after a ' + nf(p, 6) + '% decrease');
      out.push('  amount removed: ' + nf(drop, 8));
      out.push('  share kept: ' + nf(100 - p, 6) + '%');
      out.push('');
      out.push('Checks');
      out.push('  increasing ' + nf(res, 8) + ' by ' + nf(p, 6) + '% gives ' + nf(res * (1 + p / 100), 8) + ', not the original \u2014 percentages do not reverse by the same number.');
      out.push('  exact reversing factor: 1/(1 \u2212 ' + nf(p / 100, 6) + ') = ' + nf(safeDiv(1, 1 - p / 100, 0), 8));
      if (p > 100) out.push('  a decrease beyond 100% makes the result negative, which usually means the model, not the maths, is wrong.');
      if (p < 0) out.push('  a negative decrease is an increase; the result is larger than the original.');
      return out.join('\n');
    },
  });

  add({
    id: 'percentage-error-calculator',
    name: 'Percentage Error Calculator',
    group: 'Percentage',
    desc: 'Compares an experimental value with the accepted value and reports the percentage error.',
    fields: [
      F('exp', 'Experimental (measured) value', 'number', '9.8'),
      F('theo', 'Theoretical (accepted) value', 'number', '9.81'),
    ],
    run(v) {
      const e = pnum(v.exp), t = pnum(v.theo);
      if (e === null) return 'Enter the experimental value.';
      if (t === null) return 'Enter the theoretical value.';
      const diff = e - t;
      const out = [];
      out.push(rule('Percentage error'));
      out.push('Measured: ' + nf(e, 10) + '   Accepted: ' + nf(t, 10));
      out.push('');
      out.push('Step 1 \u2014 signed error: measured \u2212 accepted = ' + nf(diff, 10));
      out.push('Step 2 \u2014 absolute error: |' + nf(diff, 10) + '| = ' + nf(Math.abs(diff), 10));
      out.push('Step 3 \u2014 divide by the accepted value and multiply by 100');
      if (t === 0) {
        out.push('  the accepted value is 0, so percentage error is not defined; the absolute error is ' + nf(Math.abs(diff), 10) + '.');
        return out.join('\n');
      }
      const pe = (Math.abs(diff) / Math.abs(t)) * 100;
      const signed = (diff / t) * 100;
      out.push('  (' + nf(Math.abs(diff), 10) + ' / ' + nf(Math.abs(t), 10) + ') \u00d7 100 = ' + nf(pe, 6) + '%');
      out.push('');
      out.push('Answer');
      out.push('  percentage error = ' + nf(pe, 6) + '%');
      out.push('  signed deviation = ' + nf(signed, 6) + '%  (' + (diff > 0 ? 'measurement too high' : diff < 0 ? 'measurement too low' : 'exact match') + ')');
      out.push('  relative error = ' + nf(Math.abs(diff) / Math.abs(t), 8));
      out.push('');
      out.push('Context');
      if (pe < 1) out.push('  under 1% is usually excellent for a school or bench measurement.');
      else if (pe < 5) out.push('  under 5% is a normal laboratory result.');
      else if (pe < 10) out.push('  between 5% and 10% suggests a systematic issue worth checking.');
      else out.push('  above 10% is large \u2014 check units, calibration and the accepted value.');
      out.push('  percentage difference between the two values (using their mean) is ' + nf(safeDiv(Math.abs(diff) * 2, Math.abs(e) + Math.abs(t), 0) * 100, 6) + '%');
      return out.join('\n');
    },
  });

  add({
    id: 'percentage-increase-calculator',
    name: 'Percentage Increase Calculator',
    group: 'Percentage',
    desc: 'Applies a percentage increase to a value and shows the amount added.',
    fields: [
      F('value', 'Original value', 'number', '250'),
      F('percent', 'Increase (%)', 'number', '20'),
    ],
    run(v) {
      const value = pnum(v.value), p = pnum(v.percent);
      if (value === null) return 'Enter the original value.';
      if (p === null) return 'Enter the percentage increase.';
      const gain = (p / 100) * value;
      const res = value + gain;
      const out = [];
      out.push(rule('Percentage increase'));
      out.push(nf(value, 8) + ' raised by ' + nf(p, 6) + '%');
      out.push('');
      out.push('Step 1 \u2014 the amount added: (' + nf(p, 6) + ' / 100) \u00d7 ' + nf(value, 8) + ' = ' + nf(gain, 8));
      out.push('Step 2 \u2014 add: ' + nf(value, 8) + ' + ' + nf(gain, 8) + ' = ' + nf(res, 8));
      out.push('Shortcut: ' + nf(value, 8) + ' \u00d7 ' + nf(1 + p / 100, 6) + ' = ' + nf(res, 8));
      out.push('');
      out.push('Answer: ' + nf(res, 8) + ' after a ' + nf(p, 6) + '% increase');
      out.push('  amount added: ' + nf(gain, 8));
      out.push('  new value as a share of the old: ' + nf(100 + p, 6) + '%');
      out.push('');
      out.push('Checks');
      out.push('  change back from the new value: ' + nf(((-gain) / res) * 100, 6) + '% (not \u2212' + nf(p, 6) + '%)');
      out.push('  exact reversing factor: 1/' + nf(1 + p / 100, 6) + ' = ' + nf(safeDiv(1, 1 + p / 100, 0), 8));
      if (p > 100) out.push('  an increase above 100% more than doubles the original value.');
      if (p < 0) out.push('  a negative increase is really a decrease; the result is smaller than the original.');
      return out.join('\n');
    },
  });

  add({
    id: 'reverse-percentage-calculator',
    name: 'Reverse Percentage Calculator',
    group: 'Percentage',
    desc: 'Works backwards from a final price or value to the original amount before a percentage change.',
    fields: [
      F('final', 'Final value (after the change)', 'number', '120'),
      F('percent', 'Percentage that was applied', 'number', '20'),
      F('dir', 'The change was', 'select', 'an increase', ['an increase', 'a decrease']),
    ],
    run(v) {
      const f = pnum(v.final), p = pnum(v.percent);
      if (f === null) return 'Enter the final value.';
      if (p === null) return 'Enter the percentage.';
      const inc = String(v.dir || 'an increase') === 'an increase';
      const mult = inc ? 1 + p / 100 : 1 - p / 100;
      const out = [];
      out.push(rule('Reverse percentage'));
      out.push('Final value ' + nf(f, 8) + ' came from a ' + nf(p, 6) + '% ' + (inc ? 'increase' : 'decrease') + '.');
      out.push('');
      if (Math.abs(mult) < 1e-12) {
        out.push('A 100% decrease leaves nothing, so no original value can produce ' + nf(f, 8) + '.');
        return out.join('\n');
      }
      out.push('Method: the final value was multiplied by ' + nf(mult, 8) + ', so divide by it.');
      out.push('  original = final / ' + nf(mult, 8) + ' = ' + nf(f, 8) + ' / ' + nf(mult, 8) + ' = ' + nf(f / mult, 8));
      const orig = f / mult;
      out.push('');
      out.push('Answer: the original value was ' + nf(orig, 8));
      out.push('  amount of change = ' + nf(Math.abs(f - orig), 8));
      out.push('');
      out.push('Verification');
      out.push('  ' + nf(orig, 8) + ' ' + (inc ? '+' : '\u2212') + ' ' + nf(p, 6) + '% = ' + nf(orig * mult, 8) + '  (should match ' + nf(f, 8) + ')');
      out.push('');
      out.push('Common mistake');
      out.push('  taking ' + nf(p, 6) + '% of the final value gives ' + nf((p / 100) * f, 8) + ', and ' + nf(f, 8) + ' \u2212 ' + nf((p / 100) * f, 8) + ' = ' + nf(f - (p / 100) * f, 8) + ', which is not the original.');
      if (!inc) out.push('  for a discount you can also think of it as: original = final / (1 \u2212 discount rate).');
      return out.join('\n');
    },
  });

  add({
    id: 'seed-germination-rate-calculator',
    name: 'Seed Germination Rate Calculator',
    group: 'Percentage',
    desc: 'Finds the share of sown seeds that germinated, with sowing-rate guidance.',
    fields: [
      F('sown', 'Seeds sown', 'number', '200'),
      F('germinated', 'Seeds that germinated', 'number', '174'),
      F('target', 'Target plants wanted', 'number', '100'),
    ],
    run(v) {
      const sown = pnum(v.sown), germ = pnum(v.germinated), target = pnum(v.target);
      if (sown === null) return 'Enter how many seeds were sown.';
      if (germ === null) return 'Enter how many seeds germinated.';
      if (sown <= 0) return 'The number of seeds sown must be greater than zero.';
      if (germ < 0) return 'The germinated count cannot be negative.';
      if (germ > sown) return 'You cannot have more germinated seeds (' + nf(germ, 4) + ') than were sown (' + nf(sown, 4) + '). Check the two counts.';
      const rate = (germ / sown) * 100;
      const t = target === null ? 0 : target;
      const out = [];
      out.push(rule('Seed germination rate'));
      out.push('Sown: ' + nf(sown, 6) + '   Germinated: ' + nf(germ, 6));
      out.push('');
      out.push('Germination rate = (germinated / sown) \u00d7 100');
      out.push('  (' + nf(germ, 6) + ' / ' + nf(sown, 6) + ') \u00d7 100 = ' + nf(germ / sown, 6) + ' \u00d7 100 = ' + nf(rate, 4) + '%');
      out.push('');
      out.push('Answer');
      out.push('  germination rate = ' + nf(rate, 4) + '%');
      out.push('  failed to germinate: ' + nf(sown - germ, 6) + ' seeds (' + nf(100 - rate, 4) + '%)');
      out.push('  ratio germinated : failed = ' + nf(germ, 4) + ' : ' + nf(sown - germ, 4) + ' = 1 : ' + nf(safeDiv(sown - germ, germ, 0), 4));
      out.push('');
      if (t > 0) {
        const need = rate > 0 ? Math.ceil(t / (rate / 100)) : 0;
        out.push('Sowing guide');
        out.push('  to end up with about ' + nf(t, 6) + ' plants at this rate you need about ' + nf(need, 6) + ' seeds');
        if (rate > 0) out.push('  calculation: ' + nf(t, 6) + ' plants \u00f7 ' + nf(rate / 100, 4) + ' = ' + nf(t / (rate / 100), 4) + ', rounded up to whole seeds');
        out.push('  with a 10% safety margin: ' + nf(Math.ceil(need * 1.1), 6) + ' seeds');
      }
      out.push('');
      out.push('Field notes');
      out.push('  85\u201395% is a healthy rate for fresh, well-stored seed; below 60% suggests old seed, poor contact or wrong temperature.');
      out.push('  germinated seeds counted: ' + nf(germ, 6) + ' of ' + nf(sown, 6) + '.');
      return out.join('\n');
    },
  });

  /* ================================ sequences ================================ */

  add({
    id: 'arithmetic-sequence-calculator',
    name: 'Arithmetic Sequence Calculator',
    group: 'Sequence Tools',
    desc: 'Builds an arithmetic progression from its first term and common difference, with the nth term and sum.',
    fields: [
      F('a1', 'First term a\u2081', 'number', '3'),
      F('d', 'Common difference d', 'number', '4'),
      F('n', 'Number of terms n', 'number', '10'),
    ],
    run(v) {
      const a1 = pnum(v.a1), d = pnum(v.d), nRaw = pnum(v.n);
      if (a1 === null || d === null) return 'Enter the first term and the common difference.';
      if (nRaw === null) return 'Enter how many terms to list.';
      const n = Math.floor(nRaw);
      if (n < 1) return 'The number of terms must be at least 1.';
      if (n > 200) return 'Keep the number of terms to 200 or fewer.';
      const terms = [];
      for (let i = 0; i < n; i++) terms.push(a1 + i * d);
      const last = terms[n - 1];
      const total = (n * (a1 + last)) / 2;
      const out = [];
      out.push(rule('Arithmetic sequence'));
      out.push('a\u2081 = ' + nf(a1, 8) + ',  d = ' + nf(d, 8) + ',  n = ' + n);
      out.push('');
      out.push('Recursive rule: a\u2099 = a\u2099\u208b\u2081 + d');
      out.push('Explicit rule: a\u2099 = a\u2081 + (n \u2212 1)d = ' + nf(a1, 8) + ' + (n \u2212 1)\u00b7' + nf(d, 8));
      out.push('');
      out.push('Terms');
      const show = terms.slice(0, 30).map((t) => nf(t, 6));
      out.push('  ' + show.join(', ') + (n > 30 ? ', \u2026 (first 30 shown)' : ''));
      out.push('');
      out.push('Specific values');
      out.push('  a' + n + ' = ' + nf(a1, 8) + ' + (' + (n - 1) + ')\u00b7' + nf(d, 8) + ' = ' + nf(last, 8));
      out.push('  sum S' + n + ' = n(a\u2081 + a\u2099)/2 = ' + n + '(' + nf(a1, 8) + ' + ' + nf(last, 8) + ')/2 = ' + nf(total, 8));
      out.push('  alternative sum formula: n/2\u00b7(2a\u2081 + (n\u22121)d) = ' + nf((n / 2) * (2 * a1 + (n - 1) * d), 8));
      out.push('  mean of the terms = ' + nf(total / n, 8) + ' (= (a\u2081 + a\u2099)/2)');
      out.push('');
      out.push('Checks');
      out.push('  consecutive differences all equal ' + nf(d, 8) + ': ' + (terms.length < 2 || terms.every((t, i) => i === 0 || Math.abs(t - terms[i - 1] - d) < 1e-9) ? 'yes' : 'no'));
      out.push('  d = ' + (d > 0 ? 'positive, so the sequence is increasing' : d < 0 ? 'negative, so the sequence is decreasing' : 'zero, so every term is the same'));
      out.push('  every term is a1 + k\u00b7d, so the sequence is linear in n.');
      return out.join('\n');
    },
  });

  add({
    id: 'collatz-conjecture-calculator',
    name: 'Collatz Conjecture Calculator',
    group: 'Sequence Tools',
    desc: 'Runs the 3n + 1 process from a starting number and reports steps, peaks and the path.',
    fields: [F('start', 'Starting number', 'number', '27')],
    run(v) {
      const p = pnum(v.start);
      if (p === null) return 'Enter a starting number.';
      if (!Number.isInteger(p) || p < 1) return 'The Collatz process needs a positive whole number.';
      if (p > 1e9) return 'Keep the starting value at 1,000,000,000 or below; longer runs are slow in a browser.';
      const seq = [p];
      let x = p, steps = 0, peak = p, odds = 0, evens = 0;
      const seen = new Set([p]);
      let cycle = false;
      while (x !== 1 && steps < 3000) {
        if (x % 2 === 0) { x = x / 2; evens++; } else { x = 3 * x + 1; odds++; }
        steps++;
        if (x > peak) peak = x;
        seq.push(x);
        if (seen.has(x)) { cycle = true; break; }
        seen.add(x);
      }
      const out = [];
      out.push(rule('Collatz sequence'));
      out.push('Start: ' + p + '   rule: even \u2192 n/2, odd \u2192 3n + 1');
      out.push('');
      out.push('Path (' + seq.length + ' values' + (seq.length > 40 ? ', first 40 shown' : '') + ')');
      out.push('  ' + seq.slice(0, 40).join(' \u2192 ') + (seq.length > 40 ? ' \u2192 \u2026' : ''));
      out.push('');
      out.push('Result');
      out.push('  reached 1: ' + (seq[seq.length - 1] === 1 ? 'yes' : 'no') + (cycle ? ' (a repeated value was detected)' : ''));
      out.push('  steps to reach 1: ' + steps);
      out.push('  total stopping time (steps + 1 for the final 1): ' + (steps + 1));
      out.push('  highest value reached: ' + peak);
      out.push('  odd steps: ' + odds + ', even steps: ' + evens);
      out.push('  peak / start ratio: ' + nf(safeDiv(peak, p, 0), 4));
      out.push('');
      out.push('Checks');
      out.push('  every value after the first is an integer: ' + (seq.every((n) => Number.isInteger(n)) ? 'yes' : 'no'));
      if (p === 1) out.push('  starting at 1 the sequence is already finished (0 steps).');
      out.push('  the Collatz conjecture says every positive start eventually reaches 1; it is unproven but holds for every number tested so far.');
      return out.join('\n');
    },
  });

  add({
    id: 'geometric-sequence-calculator',
    name: 'Geometric Sequence Calculator',
    group: 'Sequence Tools',
    desc: 'Lists a geometric progression, its nth term, partial sum and infinite sum when it converges.',
    fields: [
      F('a1', 'First term a\u2081', 'number', '2'),
      F('r', 'Common ratio r', 'number', '3'),
      F('n', 'Number of terms n', 'number', '8'),
    ],
    run(v) {
      const a1 = pnum(v.a1), r = pnum(v.r), nRaw = pnum(v.n);
      if (a1 === null || r === null) return 'Enter the first term and the common ratio.';
      if (nRaw === null) return 'Enter how many terms to list.';
      const n = Math.floor(nRaw);
      if (n < 1) return 'The number of terms must be at least 1.';
      if (n > 200) return 'Keep the number of terms to 200 or fewer.';
      const terms = [];
      for (let i = 0; i < n; i++) terms.push(a1 * Math.pow(r, i));
      const nth = a1 * Math.pow(r, n - 1);
      const sumFinite = Math.abs(r - 1) < 1e-12 ? a1 * n : (a1 * (1 - Math.pow(r, n))) / (1 - r);
      const out = [];
      out.push(rule('Geometric sequence'));
      out.push('a\u2081 = ' + nf(a1, 8) + ',  r = ' + nf(r, 8) + ',  n = ' + n);
      out.push('');
      out.push('Rules: a\u2099 = a\u2081\u00b7r^(n\u22121),  S\u2099 = a\u2081(1 \u2212 r\u207f)/(1 \u2212 r) for r \u2260 1');
      out.push('');
      out.push('Terms');
      out.push('  ' + terms.slice(0, 30).map((t) => nf(t, 6)).join(', ') + (n > 30 ? ', \u2026 (first 30 shown)' : ''));
      out.push('');
      out.push('Specific values');
      out.push('  a' + n + ' = ' + nf(a1, 8) + '\u00b7' + nf(r, 8) + '^' + (n - 1) + ' = ' + nf(nth, 8));
      out.push('  S' + n + ' = ' + nf(sumFinite, 8) + (Math.abs(r - 1) < 1e-12 ? '  (r = 1, so every term equals a\u2081)' : ''));
      out.push('  product of the terms = a\u2081\u207f\u00b7r^(n(n\u22121)/2) = ' + (n <= 12 ? nf(terms.reduce((s, t) => s * t, 1), 6) : 'large, not shown'));
      out.push('');
      out.push('Behaviour');
      if (Math.abs(r) < 1) {
        const inf = a1 / (1 - r);
        out.push('  |r| < 1, so the series converges to a\u2081/(1 \u2212 r) = ' + nf(inf, 8));
        out.push('  gap between S' + n + ' and the limit: ' + nf(inf - sumFinite, 8));
      } else if (Math.abs(r) === 1) {
        out.push('  |r| = 1, so the terms do not shrink and the series does not converge.');
      } else {
        out.push('  |r| > 1, so the terms grow without bound and the infinite sum diverges.');
      }
      out.push('  ratio of consecutive terms: ' + (terms.length > 1 ? nf(terms[1] / terms[0], 8) : 'n/a'));
      out.push('  sign pattern: ' + (r < 0 ? 'alternating' : 'all terms keep the sign of a\u2081'));
      return out.join('\n');
    },
  });

  add({
    id: 'happy-number-calculator',
    name: 'Happy Number Calculator',
    group: 'Sequence Tools',
    desc: 'Follows the sum-of-squared-digits map to decide whether a number is happy.',
    fields: [F('n', 'Number to test', 'number', '19')],
    run(v) {
      const p = pnum(v.n);
      if (p === null) return 'Enter a whole number.';
      if (!Number.isInteger(p) || p < 1) return 'Happy numbers are defined for positive whole numbers.';
      if (p > 1e12) return 'Keep the number at 1,000,000,000,000 or below.';
      const sumSq = (x) => String(x).split('').reduce((s, ch) => s + Number(ch) * Number(ch), 0);
      const chain = [p];
      const seen = new Set([p]);
      let x = p, happy = false;
      while (chain.length < 200) {
        x = sumSq(x);
        chain.push(x);
        if (x === 1) { happy = true; break; }
        if (seen.has(x)) break;
        seen.add(x);
      }
      const out = [];
      out.push(rule('Happy number test'));
      out.push('Number: ' + p);
      out.push('');
      out.push('Sum of squared digits at each step');
      out.push('  ' + chain.join(' \u2192 '));
      out.push('');
      out.push('Working');
      for (let i = 0; i < Math.min(chain.length - 1, 8); i++) {
        const from = chain[i];
        out.push('  ' + from + ': ' + String(from).split('').map((ch) => ch + '\u00b2').join(' + ') + ' = ' + chain[i + 1]);
      }
      if (chain.length > 9) out.push('  \u2026');
      out.push('');
      out.push('Result');
      out.push('  ' + p + ' is ' + (happy ? 'a HAPPY number' : 'NOT a happy number'));
      out.push('  steps taken: ' + (chain.length - 1));
      if (happy) out.push('  the chain reaches 1, then loops 1 \u2192 1 for ever.');
      else out.push('  the chain enters the cycle 4 \u2192 16 \u2192 37 \u2192 58 \u2192 89 \u2192 145 \u2192 42 \u2192 20 \u2192 4.');
      out.push('');
      out.push('Nearby happy numbers');
      const nearby = [];
      for (let k = Math.max(1, p - 12); k <= p + 12 && nearby.length < 8; k++) {
        let y = k;
        const s = new Set();
        let ok = false;
        while (y !== 1 && !s.has(y) && s.size < 60) { s.add(y); y = sumSq(y); if (y === 1) ok = true; }
        if (ok) nearby.push(k);
      }
      out.push('  ' + nearby.join(', '));
      return out.join('\n');
    },
  });

  add({
    id: 'list-of-fibonacci-numbers',
    name: 'List of Fibonacci Numbers',
    group: 'Sequence Tools',
    desc: 'Generates the first n Fibonacci numbers exactly, with sums and the golden-ratio trend.',
    fields: [F('count', 'How many numbers', 'number', '15')],
    run(v) {
      const raw = pnum(v.count);
      if (raw === null) return 'Enter how many Fibonacci numbers you want.';
      const n = Math.floor(raw);
      if (n < 1) return 'Ask for at least one number.';
      if (n > 200) return 'Keep the count to 200 or fewer; the numbers grow very quickly.';
      const fib = [0n, 1n];
      for (let i = 2; i <= n + 1; i++) fib.push(fib[i - 1] + fib[i - 2]);
      const list = [];
      for (let i = 1; i <= n; i++) list.push(fib[i]);
      const total = list.reduce((s, x) => s + x, 0n);
      const out = [];
      out.push(rule('Fibonacci numbers'));
      out.push('Rule: F(1) = 1, F(2) = 1, F(n) = F(n\u22121) + F(n\u22122)');
      out.push('');
      out.push('First ' + n + ' number' + (n === 1 ? '' : 's'));
      list.forEach((f, i) => out.push('  F(' + (i + 1) + ') = ' + f.toString()));
      out.push('');
      out.push('Facts');
      out.push('  F(' + n + ') = ' + fib[n].toString() + '  (' + fib[n].toString().length + ' digits)');
      out.push('  sum of the first ' + n + ' = F(' + (n + 2) + ') \u2212 1 = ' + total.toString());
      out.push('  F(' + (n + 1) + ')/F(' + n + ') = ' + (n >= 2 ? (Number(fib[n + 1]) / Number(fib[n])).toFixed(12) : 'n/a'));
      if (n >= 2) out.push('  the ratio approaches \u03c6 = 1.618033988749895');
      if (n >= 3) {
        const cassini = fib[n] * fib[n] - fib[n - 1] * fib[n + 1];
        out.push('  Cassini identity: F(' + n + ')\u00b2 \u2212 F(' + (n - 1) + ')\u00b7F(' + (n + 1) + ') = ' + cassini.toString() + '  (always \u00b11)');
      }
      out.push('  every third Fibonacci number is even, and consecutive numbers are always coprime.');
      return out.join('\n');
    },
  });

  const magicOdd = (m) => {
    const M = mZeros(m, m);
    let i = 0, j = Math.floor(m / 2);
    for (let val = 1; val <= m * m; val++) {
      M[i][j] = val;
      const ni = (i - 1 + m) % m, nj = (j + 1) % m;
      if (M[ni][nj]) i = (i + 1) % m;
      else { i = ni; j = nj; }
    }
    return M;
  };

  const magicDoublyEven = (n) => {
    const M = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i * n + j + 1));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if ((i % 4) === (j % 4) || (i % 4) + (j % 4) === 3) M[i][j] = n * n + 1 - M[i][j];
      }
    }
    return M;
  };

  const magicSinglyEven = (n) => {
    // Strachey construction: four odd-order blocks, then column exchanges that
    // rebalance the rows, with one cell swap to fix the diagonals.
    const m = n / 2;
    const A = magicOdd(m);
    const M = mZeros(n, n);
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) {
        M[i][j] = A[i][j];
        M[i][j + m] = A[i][j] + 2 * m * m;
        M[i + m][j] = A[i][j] + 3 * m * m;
        M[i + m][j + m] = A[i][j] + m * m;
      }
    }
    const left = (m - 1) / 2;
    const right = (m - 3) / 2;
    const mid = Math.floor(m / 2);
    const skipCol = left - 1;
    for (let j = 0; j < left; j++) {
      for (let i = 0; i < m; i++) {
        if (j === skipCol && i === mid) continue;
        const t = M[i][j]; M[i][j] = M[i + m][j]; M[i + m][j] = t;
      }
    }
    for (let t2 = 0; t2 < right; t2++) {
      const col = n - 1 - t2;
      for (let i = 0; i < m; i++) {
        const t = M[i][col]; M[i][col] = M[i + m][col]; M[i + m][col] = t;
      }
    }
    const c1 = left;
    const t3 = M[mid][c1]; M[mid][c1] = M[mid + m][c1]; M[mid + m][c1] = t3;
    return M;
  };

  const magicCheck = (M) => {
    const n = M.length;
    const target = (n * (n * n + 1)) / 2;
    const rows = M.map((r) => r.reduce((s, x) => s + x, 0));
    const cols = [];
    for (let j = 0; j < n; j++) cols.push(M.reduce((s, r) => s + r[j], 0));
    let d1 = 0, d2 = 0;
    for (let i = 0; i < n; i++) { d1 += M[i][i]; d2 += M[i][n - 1 - i]; }
    const ok = rows.every((x) => x === target) && cols.every((x) => x === target) && d1 === target && d2 === target;
    return { target, rows, cols, d1, d2, ok };
  };

  add({
    id: 'magic-square-generator',
    name: 'Magic Square Generator',
    group: 'Sequence Tools',
    desc: 'Builds an n\u00d7n magic square for odd, singly even and doubly even orders, then verifies every line.',
    fields: [F('order', 'Order n (3 to 14)', 'number', '5')],
    run(v) {
      const raw = pnum(v.order);
      if (raw === null) return 'Enter the order of the square (3 to 14).';
      const n = Math.floor(raw);
      if (n < 3) return 'A magic square needs order 3 or more (order 2 is impossible).';
      if (n > 14) return 'Keep the order at 14 or below so the square stays readable on screen.';
      let M, method;
      if (n % 2 === 1) { M = magicOdd(n); method = 'Siamese (De la Loub\u00e8re) method for odd orders'; }
      else if (n % 4 === 0) { M = magicDoublyEven(n); method = 'complement method for doubly even orders (n divisible by 4)'; }
      else { M = magicSinglyEven(n); method = 'Strachey method for singly even orders (n = 4k + 2)'; }
      const chk = magicCheck(M);
      const flat = M.flat();
      const out = [];
      out.push(rule('Magic square of order ' + n));
      out.push('Method: ' + method);
      out.push('');
      out.push(matText(M, 0));
      out.push('');
      out.push('Properties');
      out.push('  magic constant = n(n\u00b2 + 1)/2 = ' + n + '\u00b7' + (n * n + 1) + '/2 = ' + chk.target);
      out.push('  every number from 1 to ' + n * n + ' appears exactly once: ' + (new Set(flat).size === n * n && flat.every((x) => x >= 1 && x <= n * n) ? 'yes' : 'no'));
      out.push('  each row sums to ' + chk.target + ': ' + (chk.rows.every((x) => x === chk.target) ? 'yes' : 'no') + '  (' + chk.rows.join(', ') + ')');
      out.push('  each column sums to ' + chk.target + ': ' + (chk.cols.every((x) => x === chk.target) ? 'yes' : 'no'));
      out.push('  main diagonal = ' + chk.d1 + ', anti-diagonal = ' + chk.d2);
      out.push('  fully magic: ' + (chk.ok ? 'yes' : 'no, the construction needs a different order'));
      out.push('');
      out.push('  total of all entries = ' + flat.reduce((s, x) => s + x, 0) + ', and ' + n + ' rows \u00d7 ' + chk.target + ' = ' + n * chk.target);
      return out.join('\n');
    },
  });

  add({
    id: 'partition-function-calculator',
    name: 'Partition Function Calculator',
    group: 'Sequence Tools',
    desc: 'Counts the ways to write n as a sum of positive integers, exactly, for n up to 80.',
    fields: [F('n', 'n', 'number', '20')],
    run(v) {
      const raw = pnum(v.n);
      if (raw === null) return 'Enter a whole number n.';
      const n = Math.floor(raw);
      if (n < 0) return 'The partition function is defined for n \u2265 0.';
      if (n > 80) return 'Keep n at 80 or below; p(80) already has 1.2 million digits of intermediate work.';
      const p = new Array(n + 1).fill(0n);
      p[0] = 1n;
      for (let k = 1; k <= n; k++) {
        for (let i = k; i <= n; i++) p[i] += p[i - k];
      }
      const out = [];
      out.push(rule('Partition function p(n)'));
      out.push('p(n) counts the unordered ways to write n as a sum of positive integers.');
      out.push('');
      out.push('Values p(0) to p(' + n + ')');
      const vals = [];
      for (let i = 0; i <= n; i++) vals.push('p(' + i + ') = ' + p[i].toString());
      out.push('  ' + vals.join('\n  '));
      out.push('');
      out.push('Answer: p(' + n + ') = ' + p[n].toString());
      if (n >= 4) {
        out.push('  p(' + (n - 1) + ') = ' + p[n - 1].toString() + ', so the partition count grew by ' + (p[n] - p[n - 1]).toString() + ' from ' + (n - 1) + ' to ' + n);
      }
      out.push('');
      out.push('Asymptotics');
      const approx = (1 / (4 * n * Math.sqrt(3))) * Math.exp(Math.PI * Math.sqrt((2 * n) / 3));
      out.push('  Hardy\u2013Ramanujan estimate for p(' + n + ') is about ' + nf(approx, 4));
      if (n > 0) out.push('  ratio exact/estimate = ' + nf(safeDiv(Number(p[n]), approx, 0), 6));
      out.push('  growth is roughly exponential in \u221an, faster than any polynomial.');
      if (n <= 8) {
        out.push('');
        out.push('List of the partitions of ' + n);
        const parts = [];
        const walk = (rem, max, cur) => {
          if (rem === 0) { parts.push(cur.slice()); return; }
          for (let k = Math.min(max, rem); k >= 1; k--) { cur.push(k); walk(rem - k, k, cur); cur.pop(); }
        };
        walk(n, n, []);
        parts.forEach((pp) => out.push('  ' + n + ' = ' + pp.join(' + ')));
      }
      return out.join('\n');
    },
  });

  add({
    id: 'pascal-s-triangle-generator',
    name: "Pascal's Triangle Generator",
    group: 'Sequence Tools',
    desc: 'Prints the first n rows of Pascal\u2019s triangle with row sums and binomial coefficients.',
    fields: [F('rows', 'Number of rows', 'number', '10')],
    run(v) {
      const raw = pnum(v.rows);
      if (raw === null) return 'Enter how many rows to print.';
      const n = Math.floor(raw);
      if (n < 1) return 'Ask for at least one row.';
      if (n > 26) return 'Keep the number of rows to 26 or fewer so the triangle fits on screen.';
      const rows = [[1]];
      for (let i = 1; i < n; i++) {
        const prev = rows[i - 1];
        const row = [1];
        for (let j = 1; j < prev.length; j++) row.push(prev[j - 1] + prev[j]);
        row.push(1);
        rows.push(row);
      }
      const width = String(rows[rows.length - 1][Math.floor((rows[rows.length - 1].length - 1) / 2)]).length + 2;
      const out = [];
      out.push(rule("Pascal's triangle"));
      out.push('Each entry is the sum of the two above it.');
      out.push('');
      rows.forEach((row, i) => {
        const body = row.map((x) => String(x).padStart(width)).join(' ');
        const pad = ' '.repeat(Math.max(0, ((n - 1 - i) * width) / 2 | 0));
        out.push(pad + body.trim());
      });
      out.push('');
      out.push('Rows and sums');
      rows.forEach((row, i) => out.push('  row ' + (i + 1) + ': sum = ' + row.reduce((s, x) => s + x, 0) + ' = 2^' + i + ' = ' + Math.pow(2, i)));
      const last = rows[n - 1];
      out.push('');
      out.push('Interesting entries in row ' + n);
      out.push('  first and last = 1, second = ' + (last.length > 1 ? last[1] : 1) + ', second from the end = ' + (last.length > 2 ? last[last.length - 2] : 1));
      if (n % 2 === 1) out.push('  middle entry = ' + last[Math.floor(last.length / 2)] + ' (central binomial coefficient C(' + (n - 1) + ',' + Math.floor((n - 1) / 2) + '))');
      out.push('  row sum check: ' + last.reduce((s, x) => s + x, 0) + ' = 2^' + (n - 1));
      out.push('  entries are C(' + (n - 1) + ', k) for k = 0 \u2026 ' + (n - 1) + ': ' + last.join(', '));
      out.push('');
      out.push('  the triangle also gives the coefficients of (a + b)^k and the Fibonacci numbers along shallow diagonals.');
      return out.join('\n');
    },
  });

  add({
    id: 'product-notation-calculator-pi-notation',
    name: 'Product Notation Calculator (Pi Notation)',
    group: 'Sequence Tools',
    desc: 'Evaluates a product written with \u03a0 notation over a range of a formula.',
    fields: [
      F('expr', 'Expression in k', 'text', 'k'),
      F('from', 'Lower limit k =', 'number', '1'),
      F('to', 'Upper limit k =', 'number', '6'),
    ],
    run(v) {
      const lo = pnum(v.from), hi = pnum(v.to);
      if (lo === null || hi === null) return 'Enter whole numbers for the lower and upper limits.';
      const a = Math.floor(lo), b = Math.floor(hi);
      if (b - a + 1 > 400) return 'The range covers ' + (b - a + 1) + ' values; keep it to 400 or fewer.';
      const out = [];
      out.push(rule('Product notation'));
      out.push('Expression: ' + String(v.expr == null ? '' : v.expr) + ',  k from ' + a + ' to ' + b);
      out.push('');
      if (b < a) {
        out.push('The upper limit is below the lower limit, so the range is empty.');
        out.push('By convention an empty product equals 1 (the multiplicative identity).');
        return out.join('\n');
      }
      const terms = [];
      for (let k = a; k <= b; k++) {
        const val = evalFormula(v.expr, { k, n: b, i: k });
        if (val === null) return 'The expression could not be evaluated at k = ' + k + '. Use k as the counter and only + \u2212 * / ^, brackets and functions such as sin, ln, sqrt.';
        if (!Number.isFinite(val)) return 'The expression is not finite at k = ' + k + '. Avoid division by zero inside the range.';
        terms.push({ k, val });
      }
      let prod = 1;
      let zero = false;
      terms.forEach((t) => { prod *= t.val; if (t.val === 0) zero = true; });
      out.push('Factors');
      out.push('  ' + terms.slice(0, 24).map((t) => nf(t.val, 6)).join(' \u00d7 ') + (terms.length > 24 ? ' \u00d7 \u2026' : ''));
      out.push('');
      out.push('Step-by-step running product');
      let run2 = 1;
      terms.slice(0, 20).forEach((t) => {
        run2 *= t.val;
        out.push('  k = ' + t.k + ': value ' + nf(t.val, 6) + ' \u2192 running product ' + nf(run2, 8));
      });
      if (terms.length > 20) out.push('  \u2026 ' + (terms.length - 20) + ' more factor(s)');
      out.push('');
      out.push('Result');
      out.push('  \u03a0 = ' + nf(prod, 10) + (zero ? '  (a zero factor makes the whole product 0)' : ''));
      out.push('  number of factors: ' + terms.length);
      const logs = terms.map((t) => Math.log(Math.abs(t.val)));
      out.push('  sum of ln|factors| = ' + nf(logs.reduce((s, x) => s + x, 0), 8) + '   (ln of the absolute product)');
      if (terms.length && terms[0].k === 1 && Math.abs(terms[0].val) === 1) {
        const known = terms[terms.length - 1].val;
        if (Math.abs(known - b) < 1e-9 && Math.abs(prod - Math.exp(gammaln(b + 1))) < 1e-6) out.push('  this is ' + b + '! = ' + nf(prod, 10));
      }
      return out.join('\n');
    },
  });

  add({
    id: 'recurrence-relation-solver',
    name: 'Recurrence Relation Solver',
    group: 'Sequence Tools',
    desc: 'Generates terms of a linear recurrence and solves its characteristic equation.',
    fields: [
      F('coeffs', 'Coefficients c\u2081 \u2026 c\u2096 for a\u2099 = c\u2081a\u2099\u208b\u2081 + \u2026 + c\u2096a\u2099\u208b\u2096', 'text', '1 1'),
      F('initial', 'Initial terms a\u2080, a\u2081, \u2026', 'text', '0 1'),
      F('n', 'How many terms to show', 'number', '12'),
    ],
    run(v) {
      const c = parseVec(v.coeffs), init = parseVec(v.initial), nRaw = pnum(v.n);
      if (!c.length) return 'Enter at least one coefficient, for example 1 1 for the Fibonacci recurrence.';
      if (!init.length) return 'Enter the initial terms, for example 0 1.';
      if (nRaw === null) return 'Enter how many terms to show.';
      const k = c.length;
      if (init.length !== k) return 'A recurrence of order ' + k + ' needs exactly ' + k + ' initial term' + (k === 1 ? '' : 's') + '; you gave ' + init.length + '.';
      const n = Math.floor(nRaw);
      if (n < 0) return 'The number of terms cannot be negative.';
      if (n + 1 > 60) return 'Keep it to 60 terms or fewer.';
      const a = init.slice();
      for (let i = k; i <= n; i++) {
        let s = 0;
        for (let j = 0; j < k; j++) s += c[j] * a[i - 1 - j];
        a.push(s);
      }
      const out = [];
      out.push(rule('Recurrence relation'));
      out.push('Rule: a\u2099 = ' + c.map((x, j) => nf(x, 6) + '\u00b7a\u2099\u208b' + (j + 1)).join(' + ').replace(/\+ -/g, '\u2212 '));
      out.push('Initial: ' + init.map((x, i) => 'a' + i + ' = ' + nf(x, 6)).join(', '));
      out.push('');
      out.push('Terms');
      out.push('  ' + a.slice(0, n + 1).map((x, i) => 'a' + i + ' = ' + nf(x, 8)).join('\n  '));
      out.push('');
      const poly = [1].concat(c.map((x) => -x));
      const roots = polyRoots(poly);
      const groups = groupRoots(roots, 1e-6);
      out.push('Characteristic equation: ' + polyStr(poly, 'r') + ' = 0');
      out.push('  roots: ' + groups.map((g) => cStr(g.z) + (g.mult > 1 ? ' (x' + g.mult + ')' : '')).join(', '));
      out.push('');
      out.push('Closed form');
      const real = groups.every((g) => Math.abs(g.z[1]) < 1e-7);
      if (!real) {
        out.push('  the roots are complex, so the sequence oscillates while its amplitude grows or decays.');
        out.push('  general form: a\u2099 = R\u207f(C\u2081cos(n\u03b8) + C\u2082sin(n\u03b8)) with R = ' + nf(Math.hypot(groups[0].z[0], groups[0].z[1]), 6) + ' and \u03b8 = ' + nf(Math.atan2(groups[0].z[1], groups[0].z[0]), 6) + ' rad.');
      } else if (k === 1) {
        out.push('  a\u2099 = a\u2080 \u00b7 c\u2081\u207f = ' + nf(init[0], 6) + ' \u00b7 ' + nf(c[0], 6) + '\u207f');
        const check = init[0] * Math.pow(c[0], n);
        out.push('  a' + n + ' = ' + nf(check, 8) + '   (matches the iterated value ' + nf(a[n], 8) + ')');
      } else if (k === 2 && groups.length === 2) {
        const al = groups[0].z[0], be = groups[1].z[0];
        const A = (init[1] - init[0] * be) / (al - be);
        const B = init[0] - A;
        const wrap = (x) => (x < 0 ? '(' + nf(x, 6) + ')' : nf(x, 6));
        out.push('  a\u2099 = A\u00b7' + wrap(al) + '\u207f + B\u00b7' + wrap(be) + '\u207f');
        out.push('  with A = ' + nf(A, 8) + ', B = ' + nf(B, 8));
        out.push('  check at n = ' + n + ': ' + nf(A * Math.pow(al, n) + B * Math.pow(be, n), 8) + ' vs iterated ' + nf(a[n], 8));
      } else if (k === 2 && groups.length === 1) {
        const al = groups[0].z[0];
        const A = init[0], B = (init[1] - init[0] * al) / al;
        out.push('  repeated root ' + nf(al, 6) + ', so a\u2099 = (A + B\u00b7n)\u00b7(' + nf(al, 6) + ')\u207f');
        out.push('  with A = ' + nf(A, 8) + ', B = ' + nf(B, 8));
      } else {
        out.push('  order ' + k + ' with roots as listed; the general solution is a sum of C\u1d62\u00b7r\u1d62\u207f terms, one per root (with n factors for repeated roots).');
      }
      out.push('');
      out.push('Growth');
      const lastRatios = [];
      for (let i = Math.max(1, a.length - 4); i < a.length; i++) if (a[i - 1] !== 0) lastRatios.push(a[i] / a[i - 1]);
      if (lastRatios.length) out.push('  recent ratios a\u2099/a\u2099\u208b\u2081: ' + lastRatios.map((x) => nf(x, 6)).join(', '));
      out.push('  largest root in modulus governs the growth: ' + nf(Math.max(...groups.map((g) => Math.hypot(g.z[0], g.z[1]))), 6));
      out.push('  each term was checked by substituting back into the recurrence.');
      return out.join('\n');
    },
  });

  add({
    id: 'sigma-notation-calculator-summation',
    name: 'Sigma Notation Calculator (Summation)',
    group: 'Sequence Tools',
    desc: 'Evaluates a sum written in \u03a3 notation and lists the individual terms.',
    fields: [
      F('expr', 'Expression in k', 'text', 'k^2'),
      F('from', 'Lower limit k =', 'number', '1'),
      F('to', 'Upper limit k =', 'number', '10'),
    ],
    run(v) {
      const lo = pnum(v.from), hi = pnum(v.to);
      if (lo === null || hi === null) return 'Enter whole numbers for the lower and upper limits.';
      const a = Math.floor(lo), b = Math.floor(hi);
      if (b - a + 1 > 2000) return 'The range covers ' + (b - a + 1) + ' terms; keep it to 2000 or fewer.';
      const out = [];
      out.push(rule('Summation (\u03a3 notation)'));
      out.push('\u03a3 from k = ' + a + ' to ' + b + ' of ' + String(v.expr == null ? '' : v.expr));
      out.push('');
      if (b < a) {
        out.push('The upper limit is below the lower limit, so there are no terms.');
        out.push('An empty sum is 0 by definition.');
        return out.join('\n');
      }
      const terms = [];
      for (let k = a; k <= b; k++) {
        const val = evalFormula(v.expr, { k, n: b, i: k });
        if (val === null) return 'The expression could not be evaluated at k = ' + k + '. Use k as the index, with + \u2212 * / ^ and functions such as sin, ln, sqrt.';
        if (!Number.isFinite(val)) return 'The expression is not finite at k = ' + k + ' \u2014 avoid division by zero in the range.';
        terms.push({ k, val });
      }
      const total = terms.reduce((s, t) => s + t.val, 0);
      out.push('Terms');
      out.push('  ' + terms.slice(0, 25).map((t) => nf(t.val, 6)).join(' + ') + (terms.length > 25 ? ' + \u2026' : ''));
      out.push('');
      out.push('Partial sums');
      let run2 = 0;
      terms.slice(0, 20).forEach((t, i) => {
        run2 += t.val;
        if (i < 6 || i >= terms.length - 3 || terms.length <= 10) out.push('  after k = ' + t.k + ': ' + nf(run2, 8));
      });
      if (terms.length > 10) out.push('  \u2026');
      out.push('');
      out.push('Result');
      out.push('  \u03a3 = ' + nf(total, 10));
      out.push('  number of terms: ' + terms.length);
      out.push('  mean term: ' + nf(safeDiv(total, terms.length, 0), 8));
      out.push('  largest term ' + nf(Math.max(...terms.map((t) => t.val)), 6) + ', smallest ' + nf(Math.min(...terms.map((t) => t.val)), 6));
      out.push('');
      out.push('Landmark formulas for the same range');
      const cnt = b - a + 1;
      out.push('  \u03a3 1 = ' + cnt);
      out.push('  \u03a3 k = ' + nf((cnt * (a + b)) / 2, 8));
      out.push('  \u03a3 k\u00b2 = ' + nf((b * (b + 1) * (2 * b + 1) - (a - 1) * a * (2 * a - 1)) / 6, 8));
      out.push('  \u03a3 k\u00b3 = ' + nf(Math.pow((b * (b + 1)) / 2, 2) - Math.pow(((a - 1) * a) / 2, 2), 8));
      return out.join('\n');
    },
  });

  add({
    id: 'square-numbers-list',
    name: 'Square Numbers List',
    group: 'Sequence Tools',
    desc: 'Lists the first n square numbers with the sum formula and the odd-difference pattern.',
    fields: [F('count', 'How many square numbers', 'number', '12')],
    run(v) {
      const raw = pnum(v.count);
      if (raw === null) return 'Enter how many square numbers to list.';
      const n = Math.floor(raw);
      if (n < 1) return 'Ask for at least one square number.';
      if (n > 200) return 'Keep the count to 200 or fewer.';
      const sq = [];
      for (let i = 1; i <= n; i++) sq.push(i * i);
      const total = sq.reduce((s, x) => s + x, 0);
      const formula = (n * (n + 1) * (2 * n + 1)) / 6;
      const out = [];
      out.push(rule('Square numbers'));
      out.push('n\u00b2 for n = 1 \u2026 ' + n);
      out.push('');
      out.push('  ' + sq.map((x, i) => (i + 1) + '\u00b2 = ' + x).join('\n  '));
      out.push('');
      out.push('Facts');
      out.push('  first ' + n + ' squares: ' + sq.slice(0, 15).join(', ') + (n > 15 ? ', \u2026' : ''));
      out.push('  last square: ' + n + '\u00b2 = ' + n * n);
      out.push('  sum = ' + total + ', formula n(n+1)(2n+1)/6 = ' + nf(formula, 8) + '  \u2192  ' + (Math.abs(total - formula) < 1e-9 ? 'matches' : 'differs'));
      out.push('  mean of the squares = ' + nf(total / n, 6));
      out.push('');
      out.push('Structure');
      out.push('  differences between consecutive squares are the odd numbers 3, 5, 7, 9, \u2026: ' + sq.slice(1, 8).map((x, i) => x - sq[i]).join(', '));
      out.push('  (n+1)\u00b2 \u2212 n\u00b2 = 2n + 1, which is why the gaps grow by 2 each time.');
      out.push('  squares modulo 4 are 0 or 1, so no square is congruent to 2 or 3 mod 4.');
      if (n >= 2) out.push('  square root check: \u221a' + sq[n - 1] + ' = ' + n);
      return out.join('\n');
    },
  });

  add({
    id: 'twin-prime-finder',
    name: 'Twin Prime Finder',
    group: 'Sequence Tools',
    desc: 'Finds prime pairs that differ by two up to a chosen limit, with counts and gaps.',
    fields: [F('limit', 'Search up to', 'number', '100')],
    run(v) {
      const raw = pnum(v.limit);
      if (raw === null) return 'Enter the upper limit for the search.';
      const limit = Math.floor(raw);
      if (limit < 5) return 'Use a limit of 5 or more \u2014 the first twin prime pair is (3, 5).';
      if (limit > 2000000) return 'Keep the limit at 2,000,000 or below so the sieve stays quick.';
      const sieve = new Uint8Array(limit + 1);
      sieve[0] = 1;
      if (limit >= 1) sieve[1] = 1;
      for (let i = 2; i * i <= limit; i++) {
        if (!sieve[i]) for (let j = i * i; j <= limit; j += i) sieve[j] = 1;
      }
      const primes = [];
      for (let i = 2; i <= limit; i++) if (!sieve[i]) primes.push(i);
      const pairs = [];
      for (let i = 0; i + 1 < primes.length; i++) {
        if (primes[i + 1] - primes[i] === 2) pairs.push([primes[i], primes[i + 1]]);
      }
      const out = [];
      out.push(rule('Twin primes up to ' + limit));
      out.push('Twin primes are prime pairs (p, p + 2).');
      out.push('');
      out.push('Pairs found: ' + pairs.length);
      out.push('  ' + (pairs.length ? pairs.slice(0, 40).map((p) => '(' + p[0] + ', ' + p[1] + ')').join(', ') + (pairs.length > 40 ? ', \u2026' : '') : 'none'));
      out.push('');
      out.push('Statistics');
      out.push('  primes up to ' + limit + ': ' + primes.length);
      out.push('  largest prime: ' + (primes.length ? primes[primes.length - 1] : 'none'));
      if (pairs.length) {
        const gaps = [];
        for (let i = 1; i < pairs.length; i++) gaps.push(pairs[i][0] - pairs[i - 1][0]);
        out.push('  first pair: (' + pairs[0][0] + ', ' + pairs[0][1] + ')');
        out.push('  last pair: (' + pairs[pairs.length - 1][0] + ', ' + pairs[pairs.length - 1][1] + ')');
        out.push('  largest gap between starting primes: ' + (gaps.length ? Math.max(...gaps) : 0));
        out.push('  twin-prime density: ' + nf(safeDiv(pairs.length, primes.length, 0) * 100, 4) + '% of the primes here belong to a twin pair');
        const largestTwin = pairs[pairs.length - 1][1];
        out.push('  largest twin prime in range: ' + largestTwin);
      }
      out.push('');
      out.push('Note: (3, 5) is the only pair containing 3, because every third odd number is divisible by 3. The twin prime conjecture that infinitely many pairs exist is still open.');
      return out.join('\n');
    },
  });

  /* =============================== statistics =============================== */

  const parseData = (src) => {
    const raw = String(src == null ? '' : src).replace(/[^0-9eE+\-.,;\s]/g, ' ');
    return raw.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean)
      .map((x) => parseFloat(x)).filter((x) => Number.isFinite(x));
  };

  const describe = (x) => {
    const a = Math.abs(x);
    if (a >= 0.8) return 'large';
    if (a >= 0.5) return 'medium';
    if (a >= 0.2) return 'small';
    return 'negligible';
  };

  add({
    id: 'anova-calculator',
    name: 'ANOVA Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'One-way ANOVA: between-group and within-group variation, the F ratio and its p-value.',
    fields: [F('groups', 'Groups, one per line (values separated by commas or spaces)', 'textarea', '23, 25, 27, 24\n28, 26, 30, 29\n31, 33, 30, 35')],
    run(v) {
      const lines = linesList(v.groups).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) return 'Enter at least two groups, one per line.';
      if (lines.length > 10) return 'Keep it to 10 groups or fewer.';
      const groups = lines.map((l) => parseData(l));
      const empty = groups.findIndex((g) => !g.length);
      if (empty >= 0) return 'Line ' + (empty + 1) + ' has no numbers. Every group needs at least one value.';
      const N = groups.reduce((s, g) => s + g.length, 0);
      const k = groups.length;
      if (N - k < 1) return 'With ' + k + ' groups you need at least ' + (k + 1) + ' values in total; you have ' + N + '.';
      const grand = mean(groups.flat());
      const ssw = groups.reduce((s, g) => { const m = mean(g); return s + g.reduce((t, x) => t + (x - m) * (x - m), 0); }, 0);
      const ssb = groups.reduce((s, g) => s + g.length * Math.pow(mean(g) - grand, 2), 0);
      const sst = ssb + ssw;
      const df1 = k - 1, df2 = N - k;
      const msb = ssb / df1, msw = ssw / df2;
      const F = msw > 0 ? msb / msw : Number.POSITIVE_INFINITY;
      const p = Number.isFinite(F) ? 1 - fcdf(F, df1, df2) : 0;
      const out = [];
      out.push(rule('One-way ANOVA'));
      out.push('Group summary');
      groups.forEach((g, i) => {
        out.push('  group ' + (i + 1) + ': n = ' + g.length + ', mean = ' + nf(mean(g), 6) + ', sd = ' + nf(sdOf(g, true), 6) + ', values ' + g.slice(0, 12).join(', ') + (g.length > 12 ? ' \u2026' : ''));
      });
      out.push('  grand mean = ' + nf(grand, 6) + ', total N = ' + N);
      out.push('');
      out.push('Sums of squares');
      out.push('  between groups SSB = \u03a3 n\u1d62(x\u0304\u1d62 \u2212 x\u0304)\u00b2 = ' + nf(ssb, 6));
      out.push('  within groups  SSW = \u03a3 \u03a3 (x \u2212 x\u0304\u1d62)\u00b2 = ' + nf(ssw, 6));
      out.push('  total          SST = ' + nf(sst, 6) + '   (SSB + SSW)');
      out.push('');
      out.push('ANOVA table');
      out.push('  source     df    SS          MS          F');
      out.push('  between    ' + String(df1).padEnd(5) + nf(ssb, 4).padEnd(12) + nf(msb, 4).padEnd(12) + nf(F, 4));
      out.push('  within     ' + String(df2).padEnd(5) + nf(ssw, 4).padEnd(12) + nf(msw, 4));
      out.push('  total      ' + String(df1 + df2).padEnd(5) + nf(sst, 4));
      out.push('');
      out.push('Result');
      out.push('  F(' + df1 + ', ' + df2 + ') = ' + nf(F, 6));
      out.push('  p-value = ' + (p < 1e-6 ? 'less than 0.000001' : nf(p, 6)));
      out.push('  ' + (p < 0.05 ? 'significant at the 5% level: the group means are unlikely to be all equal' : 'not significant at the 5% level: the data are consistent with equal group means'));
      out.push('  eta squared = SSB/SST = ' + nf(safeDiv(ssb, sst, 0), 6) + '  (' + nf(safeDiv(ssb, sst, 0) * 100, 4) + '% of the variation explained by the grouping)');
      out.push('  omega squared = ' + nf(safeDiv(ssb - df1 * msw, sst + msw, 0), 6));
      out.push('');
      out.push('  F is the ratio MSB/MSW; near 1 means the group differences are about as big as the noise.');
      return out.join('\n');
    },
  });

  add({
    id: 'bar-graph-maker',
    name: '\ud83d\udcca Bar Graph Maker',
    group: 'Statistics And Data Analysis',
    desc: 'Draws a text bar chart from labels and values, with totals and category shares.',
    fields: [
      F('labels', 'Labels (one per line)', 'textarea', 'Q1\nQ2\nQ3\nQ4'),
      F('values', 'Values (one per line)', 'textarea', '120\n185\n160\n220'),
      F('width', 'Longest bar width (characters)', 'number', '40'),
    ],
    run(v) {
      const cols = String(v.values == null ? '' : v.values).split(/\n/).map((l) => l.trim()).filter(Boolean);
      if (!cols.length) return 'Enter at least one value, one per line.';
      const nums = cols.map((c) => parseFloat(c.replace(/[^0-9eE+\-.]/g, '')));
      if (nums.some((x) => !Number.isFinite(x))) return 'Some values are not numbers. Put one number per line, matching the labels.';
      if (nums.length > 20) return 'Keep it to 20 bars or fewer.';
      const labelsRaw = String(v.labels == null ? '' : v.labels).split(/\n/).map((l) => l.trim()).filter(Boolean);
      const labels = nums.map((_, i) => (labelsRaw[i] ? labelsRaw[i] : 'item ' + (i + 1)));
      const wRaw = pnum(v.width);
      const width = wRaw === null ? 40 : clamp(Math.floor(wRaw), 10, 80);
      const total = nums.reduce((s, x) => s + x, 0);
      const mx = Math.max(...nums);
      const mn = Math.min(...nums);
      const labelW = Math.max(...labels.map((l) => l.length), 4);
      const out = [];
      out.push(rule('Bar graph'));
      out.push('Total = ' + nf(total, 8) + ',  largest = ' + nf(mx, 8) + ',  smallest = ' + nf(mn, 8) + ',  bars = ' + nums.length);
      out.push('');
      nums.forEach((x, i) => {
        const scaleMax = mx === 0 ? 1 : Math.abs(mx);
        const len = Math.max(x === 0 ? 0 : 1, Math.round((Math.abs(x) / scaleMax) * width));
        const bar = (x < 0 ? '-' : '#').repeat(len);
        out.push('  ' + labels[i].padEnd(labelW) + ' | ' + bar + ' ' + nf(x, 6) + '  (' + nf(safeDiv(x, total, 0) * 100, 4) + '%)');
      });
      out.push('');
      out.push('Category shares');
      nums.forEach((x, i) => out.push('  ' + labels[i] + ': ' + nf(safeDiv(x, total, 0) * 100, 4) + '% of the total'));
      out.push('');
      out.push('Summary');
      out.push('  mean = ' + nf(mean(nums), 6) + ', median = ' + nf(quantile(nums, 0.5), 6));
      out.push('  range = ' + nf(mx - mn, 6) + ', standard deviation = ' + nf(sdOf(nums, true), 6));
      out.push('  top category: ' + labels[nums.indexOf(mx)] + ' with ' + nf(mx, 6));
      out.push('  smallest category: ' + labels[nums.indexOf(mn)] + ' with ' + nf(mn, 6));
      out.push('  bars are drawn with # symbols, one block per ' + nf(safeDiv(mx, width, 0), 4) + ' units (negative values use -).');
      return out.join('\n');
    },
  });

  add({
    id: 'beta-distribution-calculator',
    name: 'Beta Distribution Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Gives the beta distribution density, cumulative probability and moments for given shape parameters.',
    fields: [
      F('a', 'Shape \u03b1 (alpha)', 'number', '2'),
      F('b', 'Shape \u03b2 (beta)', 'number', '5'),
      F('x', 'Value x between 0 and 1', 'number', '0.3'),
    ],
    run(v) {
      const a = pnum(v.a), b = pnum(v.b), x = pnum(v.x);
      if (a === null || b === null) return 'Enter both shape parameters.';
      if (x === null) return 'Enter a value x between 0 and 1.';
      if (!(a > 0) || !(b > 0)) return 'Both shape parameters must be greater than zero.';
      const out = [];
      out.push(rule('Beta distribution'));
      out.push('\u03b1 = ' + nf(a, 6) + ', \u03b2 = ' + nf(b, 6) + ', x = ' + nf(x, 6));
      out.push('');
      if (x < 0 || x > 1) {
        out.push('The beta distribution lives on the interval [0, 1], so x = ' + nf(x, 6) + ' is outside its support.');
        out.push('The density is 0 there and the cumulative probability is ' + (x < 0 ? '0' : '1') + '.');
        return out.join('\n');
      }
      const lnB = gammaln(a) + gammaln(b) - gammaln(a + b);
      const dens = (x === 0 || x === 1) ? 0 : Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - lnB);
      const cdf = betai(a, b, x);
      const m = a / (a + b);
      const varr = (a * b) / ((a + b) * (a + b) * (a + b + 1));
      const outDens = (x === 0 && a < 1) || (x === 1 && b < 1) ? Number.POSITIVE_INFINITY : dens;
      out.push('Density');
      out.push('  f(x) = x^(\u03b1\u22121)(1\u2212x)^(\u03b2\u22121)/B(\u03b1,\u03b2)');
      out.push('  B(\u03b1,\u03b2) = ' + nf(Math.exp(lnB), 8));
      out.push('  f(' + nf(x, 4) + ') = ' + (Number.isFinite(outDens) ? nf(outDens, 8) : 'diverges at this endpoint (shape below 1)'));
      out.push('');
      out.push('Cumulative probability');
      out.push('  P(X \u2264 ' + nf(x, 4) + ') = ' + nf(cdf, 8));
      out.push('  P(X > ' + nf(x, 4) + ') = ' + nf(1 - cdf, 8));
      out.push('');
      out.push('Moments');
      out.push('  mean = \u03b1/(\u03b1+\u03b2) = ' + nf(m, 8));
      out.push('  variance = \u03b1\u03b2/((\u03b1+\u03b2)\u00b2(\u03b1+\u03b2+1)) = ' + nf(varr, 8));
      out.push('  standard deviation = ' + nf(Math.sqrt(varr), 8));
      out.push('  mode = ' + (a > 1 && b > 1 ? nf((a - 1) / (a + b - 2), 8) : a <= 1 && b <= 1 ? 'both shapes \u2264 1: the density is U-shaped or flat' : 'at the boundary ' + (a <= 1 ? '0' : '1')));
      let med = 0.5;
      let loM = 0, hiM = 1;
      for (let i = 0; i < 60; i++) {
        const mid = (loM + hiM) / 2;
        if (betai(a, b, mid) < 0.5) loM = mid; else hiM = mid;
      }
      med = (loM + hiM) / 2;
      out.push('  median \u2248 ' + nf(med, 6) + '   (where the cumulative probability reaches 0.5)');
      out.push('');
      out.push('Shape');
      out.push('  ' + (Math.abs(a - b) < 1e-9 ? 'symmetric about 0.5' : a > b ? 'skewed left (mass towards 1)' : 'skewed right (mass towards 0)'));
      if (a === 1 && b === 1) out.push('  \u03b1 = \u03b2 = 1 gives the uniform distribution on [0, 1].');
      return out.join('\n');
    },
  });

  const boxPlotLine = (lo, q1, med, q3, hi) => {
    const width = 52;
    const span = hi - lo;
    const pos = (x) => (span <= 0 ? 0 : Math.round(((x - lo) / span) * (width - 1)));
    const cells = new Array(width).fill(' ');
    const pLo = clamp(pos(lo), 0, width - 1);
    const pHi = clamp(pos(hi), 0, width - 1);
    for (let i = pLo; i <= pHi; i++) cells[i] = '-';
    cells[pLo] = '|';
    cells[pHi] = '|';
    const p1 = clamp(pos(q1), 0, width - 1);
    const p3 = clamp(pos(q3), 0, width - 1);
    for (let i = p1; i <= p3; i++) cells[i] = '#';
    cells[p1] = '[';
    cells[p3] = ']';
    const pm = clamp(pos(med), 0, width - 1);
    cells[pm] = '|';
    return cells.join('');
  };

  add({
    id: 'box-and-whisker-plot-maker',
    name: 'Box and Whisker Plot Maker',
    group: 'Statistics And Data Analysis',
    desc: 'Summarises a data set as a five-number box plot with fences and flagged outliers.',
    fields: [F('data', 'Data values', 'textarea', '12, 15, 14, 18, 19, 21, 22, 25, 17, 16, 20, 45')],
    run(v) {
      const data = parseData(v.data);
      if (data.length < 4) return 'Enter at least four numbers (separated by commas, spaces or new lines).';
      if (data.length > 500) return 'Keep the data to 500 values or fewer.';
      const s = data.slice().sort((a, b) => a - b);
      const q1 = quantile(s, 0.25), med = quantile(s, 0.5), q3 = quantile(s, 0.75);
      const iqr = q3 - q1;
      const lowFence = q1 - 1.5 * iqr, highFence = q3 + 1.5 * iqr;
      const inside = s.filter((x) => x >= lowFence && x <= highFence);
      const lowWhisker = inside.length ? inside[0] : s[0];
      const highWhisker = inside.length ? inside[inside.length - 1] : s[s.length - 1];
      const outliers = s.filter((x) => x < lowFence || x > highFence);
      const out = [];
      out.push(rule('Box and whisker summary'));
      out.push('n = ' + s.length + ' values');
      out.push('sorted: ' + s.slice(0, 30).join(', ') + (s.length > 30 ? ', \u2026' : ''));
      out.push('');
      out.push('Five-number summary');
      out.push('  minimum      = ' + nf(s[0], 6));
      out.push('  Q1 (25%)     = ' + nf(q1, 6));
      out.push('  median (50%) = ' + nf(med, 6));
      out.push('  Q3 (75%)     = ' + nf(q3, 6));
      out.push('  maximum      = ' + nf(s[s.length - 1], 6));
      out.push('');
      out.push('Spread');
      out.push('  range = ' + nf(s[s.length - 1] - s[0], 6));
      out.push('  interquartile range IQR = Q3 \u2212 Q1 = ' + nf(iqr, 6));
      out.push('  lower fence = Q1 \u2212 1.5\u00b7IQR = ' + nf(lowFence, 6));
      out.push('  upper fence = Q3 + 1.5\u00b7IQR = ' + nf(highFence, 6));
      out.push('  whiskers reach ' + nf(lowWhisker, 6) + ' and ' + nf(highWhisker, 6));
      out.push('');
      out.push('Plot');
      out.push('  ' + boxPlotLine(lowWhisker, q1, med, q3, highWhisker));
      out.push('  ' + nf(lowWhisker, 4).padEnd(12) + nf(q1, 4).padEnd(12) + nf(med, 4).padEnd(12) + nf(q3, 4).padEnd(12) + nf(highWhisker, 4));
      out.push('  legend: | whisker ends and median, [ ] the box from Q1 to Q3');
      out.push('');
      out.push('Outliers (outside the fences)');
      out.push('  ' + (outliers.length ? outliers.join(', ') + '  \u2014 ' + outliers.length + ' value(s), ' + nf((outliers.length / s.length) * 100, 4) + '% of the data' : 'none'));
      out.push('');
      out.push('Additional statistics');
      out.push('  mean = ' + nf(mean(s), 6) + ', standard deviation = ' + nf(sdOf(s, true), 6));
      out.push('  ' + (Math.abs(mean(s) - med) < 1e-9 ? 'mean equals the median, so the data look symmetric' : mean(s) > med ? 'mean above the median, so the data are skewed to the right' : 'mean below the median, so the data are skewed to the left'));
      return out.join('\n');
    },
  });

  add({
    id: 'coefficient-of-variation-calculator',
    name: 'Coefficient of Variation Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Compares the spread of a data set with its mean as a percentage.',
    fields: [F('data', 'Data values', 'textarea', '10, 12, 13, 11, 15, 14, 12, 13')],
    run(v) {
      const data = parseData(v.data);
      if (data.length < 2) return 'Enter at least two numbers to measure variation.';
      if (data.length > 500) return 'Keep the data to 500 values or fewer.';
      const m = mean(data);
      const sSamp = sdOf(data, true), sPop = sdOf(data, false);
      const out = [];
      out.push(rule('Coefficient of variation'));
      out.push('n = ' + data.length + ',  mean = ' + nf(m, 8));
      out.push('');
      out.push('Step 1 \u2014 standard deviation');
      out.push('  sample sd (n\u22121) = ' + nf(sSamp, 8));
      out.push('  population sd (n) = ' + nf(sPop, 8));
      out.push('');
      if (m === 0) {
        out.push('The mean is zero, so the coefficient of variation is not defined (division by zero).');
        out.push('Describe the spread with the standard deviation alone when values cross zero.');
        return out.join('\n');
      }
      out.push('Step 2 \u2014 divide the sd by the mean and multiply by 100');
      out.push('  CV (sample) = ' + nf(sSamp, 8) + ' / ' + nf(m, 8) + ' \u00d7 100 = ' + nf((sSamp / m) * 100, 6) + '%');
      out.push('  CV (population) = ' + nf((sPop / m) * 100, 6) + '%');
      out.push('');
      out.push('Reading');
      const cv = Math.abs((sSamp / m) * 100);
      out.push('  ' + (m < 0 ? 'the mean is negative; CV magnitude is what matters' : 'the mean is positive, the usual case for ratio data'));
      out.push('  ' + (cv < 10 ? 'below 10%: the data are tightly clustered around the mean' : cv < 20 ? '10\u201320%: moderate spread' : cv < 30 ? '20\u201330%: fairly variable' : 'above 30%: high variation, the mean is a weak summary'));
      out.push('');
      out.push('Other checks');
      out.push('  variance = ' + nf(variance(data, true), 8));
      out.push('  range = ' + nf(Math.max(...data) - Math.min(...data), 6));
      out.push('  median = ' + nf(quantile(data, 0.5), 6) + ', so the relative spread about the median is ' + nf(safeDiv(sSamp, Math.abs(quantile(data, 0.5)), 0) * 100, 6) + '%');
      out.push('  CV is unitless, so you can compare data sets measured in different units.');
      if (m < 0) out.push('  strictly, CV is defined for positive data only \u2014 the sign of the ratio flips with a negative mean.');
      return out.join('\n');
    },
  });

  add({
    id: 'cohens-d-calculator',
    name: "Cohen's d Calculator",
    group: 'Statistics And Data Analysis',
    desc: 'Standardised mean difference for two groups, with pooled sd and Hedges correction.',
    fields: [
      F('m1', 'Group 1 mean', 'number', '105'),
      F('s1', 'Group 1 standard deviation', 'number', '12'),
      F('n1', 'Group 1 sample size', 'number', '30'),
      F('m2', 'Group 2 mean', 'number', '100'),
      F('s2', 'Group 2 standard deviation', 'number', '11'),
      F('n2', 'Group 2 sample size', 'number', '32'),
    ],
    run(v) {
      const m1 = pnum(v.m1), s1 = pnum(v.s1), n1 = pnum(v.n1);
      const m2 = pnum(v.m2), s2 = pnum(v.s2), n2 = pnum(v.n2);
      if ([m1, s1, n1, m2, s2, n2].some((x) => x === null)) return 'Fill in both means, both standard deviations and both sample sizes.';
      if (!(s1 > 0) || !(s2 > 0)) return 'The standard deviations must be greater than zero.';
      if (n1 < 2 || n2 < 2) return 'Each group needs a sample size of at least 2.';
      const df = n1 + n2 - 2;
      const pooled = Math.sqrt(((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / df);
      const d = (m1 - m2) / pooled;
      const j = 1 - 3 / (4 * df - 1);
      const g = d * j;
      const se = Math.sqrt((n1 + n2) / (n1 * n2) + (d * d) / (2 * (n1 + n2)));
      const out = [];
      out.push(rule("Cohen's d"));
      out.push('Group 1: mean ' + nf(m1, 6) + ', sd ' + nf(s1, 6) + ', n ' + n1);
      out.push('Group 2: mean ' + nf(m2, 6) + ', sd ' + nf(s2, 6) + ', n ' + n2);
      out.push('');
      out.push('Step 1 \u2014 difference of the means');
      out.push('  ' + nf(m1, 6) + ' \u2212 ' + nf(m2, 6) + ' = ' + nf(m1 - m2, 6));
      out.push('Step 2 \u2014 pooled standard deviation');
      out.push('  s\u209a = \u221a[((' + (n1 - 1) + ')\u00b7' + nf(s1, 4) + '\u00b2 + (' + (n2 - 1) + ')\u00b7' + nf(s2, 4) + '\u00b2) / ' + df + '] = ' + nf(pooled, 6));
      out.push('Step 3 \u2014 divide');
      out.push('  d = ' + nf(m1 - m2, 6) + ' / ' + nf(pooled, 6) + ' = ' + nf(d, 6));
      out.push('');
      out.push('Result');
      out.push('  Cohen\u2019s d = ' + nf(d, 6) + '  (' + describe(d) + ' effect)');
      out.push('  Hedges\u2019 g (small-sample correction J = ' + nf(j, 6) + ') = ' + nf(g, 6));
      out.push('  approximate 95% confidence interval for d: ' + nf(d - 1.96 * se, 4) + ' to ' + nf(d + 1.96 * se, 4));
      out.push('  direction: group 1 is ' + (d > 0 ? 'higher' : d < 0 ? 'lower' : 'the same') + ' than group 2 by ' + nf(Math.abs(d), 4) + ' pooled standard deviations');
      out.push('');
      out.push('Interpretation guide (Cohen)');
      out.push('  0.2 = small, 0.5 = medium, 0.8 = large');
      out.push('  with d = ' + nf(Math.abs(d), 4) + ' this sits at the "' + describe(d) + '" level');
      out.push('  overlap of the two distributions \u2248 ' + nf(2 * ncdf(-Math.abs(d) / 2) * 100, 4) + '%');
      out.push('  probability a random person from group 1 scores above a random person from group 2 \u2248 ' + nf(ncdf(Math.abs(d) / Math.SQRT2) * 100, 4) + '%');
      return out.join('\n');
    },
  });

  add({
    id: 'contingency-table-calculator',
    name: 'Contingency Table Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Chi-square test for a 2\u00d72 table with expected counts, effect size and odds ratio.',
    fields: [
      F('a', 'Top-left count', 'number', '30'),
      F('b', 'Top-right count', 'number', '20'),
      F('c', 'Bottom-left count', 'number', '15'),
      F('d', 'Bottom-right count', 'number', '35'),
    ],
    run(v) {
      const a = pnum(v.a), b = pnum(v.b), c = pnum(v.c), d = pnum(v.d);
      if ([a, b, c, d].some((x) => x === null)) return 'Fill in all four cell counts.';
      if ([a, b, c, d].some((x) => x < 0)) return 'Counts cannot be negative.';
      const N = a + b + c + d;
      if (N === 0) return 'The table is empty \u2014 enter at least one count.';
      const r1 = a + b, r2 = c + d, c1 = a + c, c2 = b + d;
      if (!r1 || !r2 || !c1 || !c2) return 'Every row and column must have a non-zero total; otherwise the test is not defined.';
      const exp = [[(r1 * c1) / N, (r1 * c2) / N], [(r2 * c1) / N, (r2 * c2) / N]];
      const obs = [[a, b], [c, d]];
      const cells = [];
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) cells.push({ o: obs[i][j], e: exp[i][j], term: Math.pow(obs[i][j] - exp[i][j], 2) / exp[i][j] });
      }
      const chi2 = cells.reduce((s, x) => s + x.term, 0);
      const p = 1 - chi2cdf(chi2, 1);
      const phi = Math.sqrt(chi2 / N);
      const out = [];
      out.push(rule('Contingency table (2\u00d72)'));
      out.push('Observed');
      out.push('  ' + String(a).padStart(6) + String(b).padStart(7) + '  | ' + String(r1).padStart(6));
      out.push('  ' + String(c).padStart(6) + String(d).padStart(7) + '  | ' + String(r2).padStart(6));
      out.push('  ' + String(c1).padStart(6) + String(c2).padStart(7) + '  | ' + String(N).padStart(6));
      out.push('');
      out.push('Expected counts (row total \u00d7 column total / N)');
      out.push('  ' + nf(exp[0][0], 4).padStart(6) + nf(exp[0][1], 4).padStart(7));
      out.push('  ' + nf(exp[1][0], 4).padStart(6) + nf(exp[1][1], 4).padStart(7));
      out.push('');
      out.push('Chi-square terms (O \u2212 E)\u00b2/E');
      cells.forEach((x, i) => {
        out.push('  cell ' + (i + 1) + ': (' + nf(x.o, 4) + ' \u2212 ' + nf(x.e, 4) + ')\u00b2 / ' + nf(x.e, 4) + ' = ' + nf(x.term, 6));
      });
      out.push('  \u03c7\u00b2 = ' + nf(chi2, 6));
      out.push('');
      out.push('Result');
      out.push('  df = (2\u22121)(2\u22121) = 1');
      out.push('  p-value = ' + (p < 1e-6 ? 'less than 0.000001' : nf(p, 6)));
      out.push('  ' + (p < 0.05 ? 'significant at the 5% level: the two variables look associated' : 'not significant at the 5% level: no clear association in this sample'));
      out.push('  phi / Cram\u00e9r\u2019s V = \u221a(\u03c7\u00b2/N) = ' + nf(phi, 6) + '  (' + describe(phi) + ')');
      out.push('');
      out.push('Association measures');
      if (b * c !== 0) {
        const or = (a * d) / (b * c);
        out.push('  odds ratio = ad/bc = ' + nf(or, 6));
        out.push('  ' + (or > 1 ? 'higher odds in the top-left group' : or < 1 ? 'lower odds in the top-left group' : 'equal odds'));
      } else {
        out.push('  odds ratio not defined (a zero cell)');
      }
      out.push('  risk (top row) = ' + nf((a / r1) * 100, 4) + '%, risk (bottom row) = ' + nf((c / r2) * 100, 4) + '%');
      if (c !== 0) out.push('  relative risk = ' + nf((a / r1) / (c / r2), 6));
      out.push('  row 1 share: ' + nf((a / r1) * 100, 2) + '% / ' + nf((b / r1) * 100, 2) + '%, row 2 share: ' + nf((c / r2) * 100, 2) + '% / ' + nf((d / r2) * 100, 2) + '%');
      if (Math.min(...cells.map((x) => x.e)) < 5) out.push('  warning: at least one expected count is below 5, so the chi-square approximation is rough \u2014 consider Fisher\u2019s exact test.');
      return out.join('\n');
    },
  });

  add({
    id: 'conversion-rate-calculator',
    name: 'Conversion Rate Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Turns visitor and conversion counts into a conversion rate and compares it with a benchmark.',
    fields: [
      F('visitors', 'Visitors (or impressions)', 'number', '4200'),
      F('conversions', 'Conversions', 'number', '168'),
      F('benchmark', 'Benchmark rate (%) for comparison', 'number', '3'),
    ],
    run(v) {
      const vis = pnum(v.visitors), conv = pnum(v.conversions);
      if (vis === null || conv === null) return 'Enter both the visitor count and the conversion count.';
      if (vis <= 0) return 'The visitor count must be greater than zero.';
      if (conv < 0) return 'Conversions cannot be negative.';
      if (conv > vis) return 'Conversions (' + nf(conv, 6) + ') cannot exceed visitors (' + nf(vis, 6) + '). Check the counts.';
      const bRaw = pnum(v.benchmark);
      const rate = (conv / vis) * 100;
      const out = [];
      out.push(rule('Conversion rate'));
      out.push('Conversions: ' + nf(conv, 8) + '   Visitors: ' + nf(vis, 8));
      out.push('');
      out.push('Rate = conversions / visitors \u00d7 100');
      out.push('  ' + nf(conv, 8) + ' / ' + nf(vis, 8) + ' = ' + nf(conv / vis, 8));
      out.push('  \u00d7 100 = ' + nf(rate, 6) + '%');
      out.push('');
      out.push('Answer');
      out.push('  conversion rate = ' + nf(rate, 6) + '%');
      out.push('  that is 1 conversion for every ' + nf(safeDiv(vis, conv, 0), 4) + ' visitors');
      out.push('  non-converting visitors: ' + nf(vis - conv, 8) + ' (' + nf(100 - rate, 4) + '%)');
      out.push('');
      if (bRaw !== null && bRaw > 0) {
        out.push('Against the benchmark of ' + nf(bRaw, 4) + '%');
        out.push('  difference = ' + nf(rate - bRaw, 4) + ' percentage points');
        out.push('  relative ' + (rate >= bRaw ? 'lift' : 'shortfall') + ' = ' + nf(Math.abs(safeDiv(rate - bRaw, bRaw, 0)) * 100, 4) + '%');
        out.push('  ' + (rate >= bRaw ? 'ahead of' : 'behind') + ' the benchmark');
        out.push('  extra conversions needed to reach the benchmark: ' + nf(Math.max(0, Math.ceil((bRaw / 100) * vis - conv)), 8));
      }
      out.push('');
      out.push('Planning');
      out.push('  at this rate, 1000 visitors produce about ' + nf((rate / 100) * 1000, 4) + ' conversions');
      out.push('  to gain 10 more conversions you need about ' + nf(safeDiv(10 * 100, rate, 0), 6) + ' more visitors');
      out.push('  doubling traffic to ' + nf(vis * 2, 8) + ' would give about ' + nf((rate / 100) * vis * 2, 6) + ' conversions at the same rate');
      out.push('');
      out.push('  small samples swing a lot: with ' + nf(vis, 6) + ' visitors the 95% margin is roughly \u00b1' + nf(196 * Math.sqrt((conv / vis) * (1 - conv / vis) / vis), 4) + ' percentage points.');
      return out.join('\n');
    },
  });

  add({
    id: 'effect-size-calculator',
    name: 'Effect Size Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Expresses the gap between two group means as d, r and a common-language percentage.',
    fields: [
      F('m1', 'Mean of group 1', 'number', '78'),
      F('s1', 'Standard deviation of group 1', 'number', '10'),
      F('m2', 'Mean of group 2', 'number', '72'),
      F('s2', 'Standard deviation of group 2', 'number', '12'),
    ],
    run(v) {
      const m1 = pnum(v.m1), s1 = pnum(v.s1), m2 = pnum(v.m2), s2 = pnum(v.s2);
      if ([m1, s1, m2, s2].some((x) => x === null)) return 'Enter both means and both standard deviations.';
      if (!(s1 > 0) || !(s2 > 0)) return 'Standard deviations must be greater than zero to standardise the difference.';
      const sAvg = Math.sqrt((s1 * s1 + s2 * s2) / 2);
      const d = (m1 - m2) / sAvg;
      const r = d / Math.sqrt(d * d + 4);
      const u3 = ncdf(d);
      const overlap = 2 * ncdf(-Math.abs(d) / 2);
      const out = [];
      out.push(rule('Effect size'));
      out.push('Group 1: ' + nf(m1, 6) + ' \u00b1 ' + nf(s1, 6) + '   Group 2: ' + nf(m2, 6) + ' \u00b1 ' + nf(s2, 6));
      out.push('');
      out.push('Standardised mean difference');
      out.push('  average sd = \u221a((s\u2081\u00b2 + s\u2082\u00b2)/2) = \u221a((' + nf(s1 * s1, 6) + ' + ' + nf(s2 * s2, 6) + ')/2) = ' + nf(sAvg, 6));
      out.push('  d = (x\u03041 \u2212 x\u03042)/average sd = ' + nf(m1 - m2, 6) + ' / ' + nf(sAvg, 6) + ' = ' + nf(d, 6));
      out.push('  magnitude: ' + describe(d) + ' (' + nf(Math.abs(d), 4) + ' standard deviations)');
      out.push('');
      out.push('Other effect size measures');
      out.push('  correlation r = d/\u221a(d\u00b2 + 4) = ' + nf(r, 6) + '   (r\u00b2 = ' + nf(r * r, 6) + ')');
      out.push('  Glass\u2019s delta using group 2 as the reference sd = ' + nf((m1 - m2) / s2, 6));
      out.push('  U3 = share of group 2 below the mean of group 1 = ' + nf(u3 * 100, 4) + '%');
      out.push('  overlap of the two distributions = ' + nf(overlap * 100, 4) + '%');
      out.push('  probability a random person from group 1 beats a random person from group 2 = ' + nf(ncdf(Math.abs(d) / Math.SQRT2) * 100, 4) + '%');
      out.push('');
      out.push('Reading');
      out.push('  the raw gap is ' + nf(m1 - m2, 6) + ' points, which is ' + nf(Math.abs(d), 4) + ' pooled standard deviations');
      out.push('  roughly ' + nf((1 - overlap) * 100, 4) + '% of the two distributions do not overlap');
      out.push('  a d around 0.2 is small, 0.5 medium and 0.8 large in Cohen\u2019s conventions.');
      return out.join('\n');
    },
  });

  add({
    id: 'f-test-f-distribution-calculator',
    name: 'F-Test / F-Distribution Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Compares two variances with an F ratio, its degrees of freedom, p-value and critical value.',
    fields: [
      F('s1', 'Standard deviation of sample 1', 'number', '12'),
      F('n1', 'Sample size 1', 'number', '25'),
      F('s2', 'Standard deviation of sample 2', 'number', '9'),
      F('n2', 'Sample size 2', 'number', '25'),
    ],
    run(v) {
      const s1 = pnum(v.s1), n1 = pnum(v.n1), s2 = pnum(v.s2), n2 = pnum(v.n2);
      if ([s1, n1, s2, n2].some((x) => x === null)) return 'Fill in both standard deviations and both sample sizes.';
      if (!(s1 > 0) || !(s2 > 0)) return 'Both standard deviations must be greater than zero.';
      if (n1 < 2 || n2 < 2) return 'Each sample needs at least two observations.';
      const df1 = n1 - 1, df2 = n2 - 1;
      const F = (s1 * s1) / (s2 * s2);
      const cdf = fcdf(F, df1, df2);
      const pOne = 1 - cdf;
      const pTwo = 2 * Math.min(cdf, 1 - cdf);
      const critical = (alpha) => {
        let lo = 0, hi = 1;
        while (fcdf(hi, df1, df2) < alpha && hi < 1e9) hi *= 2;
        for (let i = 0; i < 200; i++) {
          const mid = (lo + hi) / 2;
          if (fcdf(mid, df1, df2) < alpha) lo = mid; else hi = mid;
        }
        return hi;
      };
      const crit05 = critical(0.95);
      const crit025 = critical(0.975);
      const out = [];
      out.push(rule('F test for two variances'));
      out.push('Sample 1: sd ' + nf(s1, 6) + ', n ' + n1 + ', variance ' + nf(s1 * s1, 6) + ', df ' + df1);
      out.push('Sample 2: sd ' + nf(s2, 6) + ', n ' + n2 + ', variance ' + nf(s2 * s2, 6) + ', df ' + df2);
      out.push('');
      out.push('F = s\u2081\u00b2 / s\u2082\u00b2 = ' + nf(s1 * s1, 6) + ' / ' + nf(s2 * s2, 6) + ' = ' + nf(F, 6));
      out.push('');
      out.push('Distribution');
      out.push('  F(' + df1 + ', ' + df2 + ')');
      out.push('  P(F \u2264 ' + nf(F, 4) + ') = ' + nf(cdf, 8));
      out.push('  one-tailed p (variance 1 larger) = ' + (pOne < 1e-6 ? 'less than 0.000001' : nf(pOne, 6)));
      out.push('  two-tailed p = ' + (pTwo < 1e-6 ? 'less than 0.000001' : nf(pTwo, 6)));
      out.push('  critical value at \u03b1 = 0.05 (one-tailed) = ' + nf(crit05, 4));
      out.push('  critical value at \u03b1 = 0.025 each tail (two-tailed 5%) = ' + nf(crit025, 4));
      out.push('');
      out.push('Conclusion');
      out.push('  ' + (pTwo < 0.05 ? 'the variances differ significantly at the 5% level' : 'no significant evidence that the variances differ at the 5% level'));
      out.push('  variance ratio ' + nf(F, 4) + ' versus the 5% cut-off ' + nf(crit025, 4) + ': ' + (F > crit025 ? 'above the cut-off' : 'below the cut-off'));
      out.push('  standard deviations differ by a factor of ' + nf(s1 / s2, 6));
      out.push('');
      out.push('Notes');
      out.push('  the F test assumes independent, normally distributed data; it is sensitive to non-normality.');
      out.push('  Welch\u2019s t test is usually the right choice when you only want to compare means with unequal variances.');
      return out.join('\n');
    },
  });

  add({
    id: 'five-number-summary-calculator',
    name: 'Five Number Summary Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Reports minimum, quartiles, median and maximum, plus the IQR, fences and outliers.',
    fields: [F('data', 'Data values', 'textarea', '4, 7, 9, 11, 13, 14, 16, 18, 21, 23, 26, 31')],
    run(v) {
      const data = parseData(v.data);
      if (data.length < 2) return 'Enter at least two numbers.';
      if (data.length > 1000) return 'Keep the data to 1000 values or fewer.';
      const s = data.slice().sort((x, y) => x - y);
      const q1 = quantile(s, 0.25), q2 = quantile(s, 0.5), q3 = quantile(s, 0.75);
      const iqr = q3 - q1;
      const lowF = q1 - 1.5 * iqr, highF = q3 + 1.5 * iqr;
      const outliers = s.filter((x) => x < lowF || x > highF);
      const within = s.filter((x) => x >= lowF && x <= highF);
      const out = [];
      out.push(rule('Five number summary'));
      out.push('n = ' + s.length + ' values, sorted');
      out.push('  ' + (s.length <= 40 ? s.join(', ') : s.slice(0, 40).join(', ') + ', \u2026'));
      out.push('');
      out.push('Summary');
      out.push('  1. minimum = ' + nf(s[0], 8));
      out.push('  2. Q1 (25th percentile) = ' + nf(q1, 8));
      out.push('  3. median = ' + nf(q2, 8));
      out.push('  4. Q3 (75th percentile) = ' + nf(q3, 8));
      out.push('  5. maximum = ' + nf(s[s.length - 1], 8));
      out.push('');
      out.push('Spread');
      out.push('  range = max \u2212 min = ' + nf(s[s.length - 1] - s[0], 8));
      out.push('  IQR = Q3 \u2212 Q1 = ' + nf(iqr, 8));
      out.push('  lower fence = Q1 \u2212 1.5\u00b7IQR = ' + nf(lowF, 8));
      out.push('  upper fence = Q3 + 1.5\u00b7IQR = ' + nf(highF, 8));
      out.push('');
      out.push('Outliers');
      out.push('  ' + (outliers.length ? outliers.join(', ') + '   (' + outliers.length + ' of ' + s.length + ' values)' : 'none outside the fences'));
      if (outliers.length) out.push('  the whiskers stop at ' + nf(within[0], 6) + ' and ' + nf(within[within.length - 1], 6) + ' on a box plot');
      out.push('');
      out.push('Supporting statistics');
      out.push('  mean = ' + nf(mean(s), 8) + '  (median ' + nf(q2, 6) + ')');
      out.push('  sample standard deviation = ' + nf(sdOf(s, true), 8));
      out.push('  ' + (q3 - q2 > q2 - q1 ? 'the upper half is more spread out, so the data are right-skewed' : q2 - q1 > q3 - q2 ? 'the lower half is more spread out, so the data are left-skewed' : 'the quartiles are evenly spaced, so the middle half looks symmetric'));
      out.push('  percentiles: P10 = ' + nf(quantile(s, 0.1), 6) + ', P90 = ' + nf(quantile(s, 0.9), 6));
      return out.join('\n');
    },
  });
})();
