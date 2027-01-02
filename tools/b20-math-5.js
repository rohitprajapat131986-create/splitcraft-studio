/* b20-math-5.js — Statistics, trigonometry and volume calculators for the B20 mega suite. */
(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------------------------------------------------------------- *
   * Shared numeric core: distributions, order statistics, ranking.    *
   * ---------------------------------------------------------------- */
  const PI = Math.PI;
  const TAU = PI * 2;
  const SQ2 = Math.SQRT2;
  const toRad = (d) => (d * PI) / 180;
  const toDeg = (r) => (r * 180) / PI;
  const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
  const pfmt = (p) => (!isNum(p) ? 'n/a' : p < 1e-4 ? p.toExponential(3) : fmt(p, 4));
  const pct = (x, d = 2) => (isNum(x) ? fmt(x * 100, d) + '%' : 'n/a');
  const arrSum = (a) => a.reduce((s, x) => s + x, 0);
  const meanOf = (a) => (a.length ? arrSum(a) / a.length : 0);
  const varP = (a) => {
    if (!a.length) return 0;
    const m = meanOf(a);
    return arrSum(a.map((x) => (x - m) * (x - m))) / a.length;
  };
  const varS = (a) => {
    if (a.length < 2) return 0;
    const m = meanOf(a);
    return arrSum(a.map((x) => (x - m) * (x - m))) / (a.length - 1);
  };
  const sdP = (a) => Math.sqrt(varP(a));
  const sdS = (a) => Math.sqrt(varS(a));
  const sortN = (a) => a.slice().sort((x, y) => x - y);
  const medSorted = (a) => {
    const n = a.length;
    if (!n) return 0;
    return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2;
  };
  const medianOf = (a) => medSorted(sortN(a));
  const quantSorted = (a, q) => {
    const n = a.length;
    if (!n) return 0;
    const h = clamp(q, 0, 1) * (n - 1);
    const lo = Math.floor(h);
    const hi = Math.ceil(h);
    return lo === hi ? a[lo] : a[lo] + (h - lo) * (a[hi] - a[lo]);
  };
  const quantile = (a, q) => quantSorted(sortN(a), q);
  const modeOf = (a) => {
    const m = new Map();
    a.forEach((x) => m.set(x, (m.get(x) || 0) + 1));
    let best = 0;
    m.forEach((c) => { if (c > best) best = c; });
    const modes = [...m.entries()].filter((e) => e[1] === best).map((e) => e[0]).sort((x, y) => x - y);
    return { modes, count: best, all: best === 1 && m.size > 1 };
  };
  const ranksOf = (a) => {
    const idx = a.map((x, i) => ({ x, i })).sort((p, q) => p.x - q.x);
    const r = new Array(a.length).fill(0);
    let i = 0;
    while (i < idx.length) {
      let j = i;
      while (j + 1 < idx.length && idx[j + 1].x === idx[i].x) j++;
      const avg = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) r[idx[k].i] = avg;
      i = j + 1;
    }
    return r;
  };
  const tieCount = (ranks) => {
    const m = new Map();
    ranks.forEach((r) => m.set(r, (m.get(r) || 0) + 1));
    let t = 0;
    m.forEach((c) => { if (c > 1) t += c * c * c - c; });
    return t;
  };
  const bar = (frac, width = 26, ch = '#') => {
    const n = clamp(Math.round((isNum(frac) ? frac : 0) * width), 0, width);
    return ch.repeat(n);
  };
  const pctBar = (x, max, width = 24) => bar(max > 0 ? x / max : 0, width);
  const makeGrid = (rows, cols, pts) => {
    const g = [];
    for (let r = 0; r < rows; r++) g.push(new Array(cols).fill(' '));
    pts.forEach((p) => {
      if (!isNum(p.u) || !isNum(p.v)) return;
      const cx = clamp(Math.round(p.u * (cols - 1)), 0, cols - 1);
      const cy = clamp(rows - 1 - Math.round(p.v * (rows - 1)), 0, rows - 1);
      g[cy][cx] = p.ch || 'o';
    });
    return g.map((r) => r.join('')).join('\n');
  };
  const pairsOf = (s) =>
    linesList(s)
      .map((ln) => {
        const raw = String(ln).trim();
        if (!raw) return null;
        const i = raw.search(/[:=,\t]/);
        const label = (i < 0 ? raw : raw.slice(0, i)).trim();
        const rest = i < 0 ? '' : raw.slice(i + 1);
        const value = parseFloat(String(rest).replace(/[^0-9.eE+-]/g, ''));
        return label && Number.isFinite(value) ? { label, value } : null;
      })
      .filter(Boolean);
  const groupsOf = (s) =>
    linesList(s)
      .map((ln) => {
        const raw = String(ln).trim();
        if (!raw) return null;
        const i = raw.search(/[:=]/);
        const label = i < 0 ? '' : raw.slice(0, i).trim();
        const values = numList(i < 0 ? raw : raw.slice(i + 1));
        return values.length ? { label, values } : null;
      })
      .filter(Boolean);

  const erf = (x) => {
    if (!isNum(x)) return 0;
    const s = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y =
      1 -
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
        t *
        Math.exp(-ax * ax);
    return s * y;
  };
  const ncdf = (z) => (isNum(z) ? 0.5 * (1 + erf(z / SQ2)) : 0);
  const npdf = (z) => (isNum(z) ? Math.exp(-0.5 * z * z) / Math.sqrt(TAU) : 0);
  const invNorm = (p) => {
    if (!isNum(p) || p <= 0 || p >= 1) return 0;
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425;
    let q, r;
    if (p < pl) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p > 1 - pl) {
      q = Math.sqrt(-2 * Math.log(1 - p));
      return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    q = p - 0.5;
    r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  };
  const lgamma = (x) => {
    const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    if (x < 0.5) return Math.log(PI / Math.abs(Math.sin(PI * x))) - lgamma(1 - x);
    let y = x;
    let tmp = x + 5.5;
    tmp -= (x + 0.5) * Math.log(tmp);
    let ser = 1.000000000190015;
    for (let j = 0; j < 6; j++) {
      y += 1;
      ser += g[j] / y;
    }
    return -tmp + Math.log((2.5066282746310005 * ser) / x);
  };
  const gammaFn = (x) => Math.exp(lgamma(x));
  const betacf = (a, b, x) => {
    const EPS = 3e-12;
    const FPMIN = 1e-300;
    const qab = a + b;
    const qap = a + 1;
    const qam = a - 1;
    let c = 1;
    let d = 1 - (qab * x) / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 300; m++) {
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
  };
  const betai = (a, b, x) => {
    if (!(a > 0) || !(b > 0)) return 0;
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
    return 1 - (bt * betacf(b, a, 1 - x)) / b;
  };
  const gser = (a, x) => {
    let sum = 1 / a;
    let del = sum;
    let ap = a;
    for (let n = 1; n <= 300; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 3e-12) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
  };
  const gcf = (a, x) => {
    let b = x + 1 - a;
    let c = 1e300;
    let d = 1 / b;
    let h = d;
    for (let i = 1; i <= 300; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b;
      if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c;
      if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 3e-12) break;
    }
    return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
  };
  const gammaP = (a, x) => {
    if (!(a > 0)) return 0;
    if (x <= 0) return 0;
    return x < a + 1 ? gser(a, x) : 1 - gcf(a, x);
  };
  const chi2cdf = (x, k) => (x <= 0 ? 0 : gammaP(k / 2, x / 2));
  const tTwoTail = (t, df) => (df > 0 ? betai(df / 2, 0.5, df / (df + t * t)) : 0);
  const fcdf = (x, d1, d2) => (x <= 0 ? 0 : betai(d1 / 2, d2 / 2, (d1 * x) / (d1 * x + d2)));

  /* Unit helpers for the volume family. */
  const VOL_UNITS = { cm: { label: 'centimetres', toL: 0.001, toGal: 0.000264172 }, m: { label: 'metres', toL: 1000, toGal: 264.172 }, in: { label: 'inches', toL: 0.0163871, toGal: 0.004329 }, ft: { label: 'feet', toL: 28.3168, toGal: 7.48052 } };
  const volUnit = (u) => VOL_UNITS[String(u || 'cm')] || VOL_UNITS.cm;
  const volReport = (cube, u) => {
    const un = volUnit(u);
    const litres = cube * un.toL;
    const gal = cube * un.toGal;
    return [
      'Capacity      : ' + fmt(litres, 4) + ' L  |  ' + fmt(gal, 4) + ' US gallons  |  ' + fmt(litres / 4.54609, 4) + ' imperial gallons',
      'Water mass    : ' + fmt(litres, 2) + ' kg  |  SI volume ' + fmt(litres / 1000, 6) + ' m^3',
    ].join('\n');
  };

  const lchoose = (n, r) => (r < 0 || r > n ? -Infinity : lgamma(n + 1) - lgamma(r + 1) - lgamma(n - r + 1));

  /* ============================ Statistics ============================ */

  add({
    id: 'geometric-distribution-calculator',
    name: 'Geometric Distribution Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Chance that the first success lands on a given trial, with cumulative probabilities and waiting-time statistics.',
    fields: [
      { k: 'p', l: 'Success probability per trial (0 to 1)', t: 'number', v: '0.3' },
      { k: 'k', l: 'Trial number of the first success', t: 'number', v: '4' },
      { k: 'count', l: 'Count the number of', t: 'select', o: ['trials', 'failures before success'], v: 'trials' },
    ],
    run(v) {
      const p = num(v.p, 0);
      const mode = String(v.count || '').indexOf('failures') === 0 ? 'failures' : 'trials';
      const entered = Math.round(num(v.k, 0));
      if (!(p > 0) || p > 1) return 'Probability check: enter a success probability above 0 and at most 1 (for example 0.3).';
      if (entered < (mode === 'failures' ? 0 : 1)) return 'Count check: enter a whole number of at least ' + (mode === 'failures' ? '0' : '1') + ' for the ' + mode + '.';
      const k = mode === 'failures' ? entered + 1 : entered;
      const q = 1 - p;
      const exact = Math.pow(q, k - 1) * p;
      const atMost = 1 - Math.pow(q, k);
      const more = Math.pow(q, k);
      const atLeast = Math.pow(q, k - 1);
      const mean = 1 / p;
      const sd = Math.sqrt(q) / p;
      const waitFor = (c) => Math.max(1, Math.ceil(Math.log(1 - c) / Math.log(q)));
      const rows = [1, 2, 3, 4, 5, 6].map((t) => '  ' + String(t).padStart(2) + '  ' + fmt(Math.pow(q, t - 1) * p, 6).padStart(10) + '  ' + fmt(1 - Math.pow(q, t), 6).padStart(10));
      const out = [];
      out.push('GEOMETRIC DISTRIBUTION  (p = ' + fmt(p, 6) + ', q = 1 - p = ' + fmt(q, 6) + ')');
      out.push('');
      out.push('Counting            : ' + (mode === 'failures' ? entered + ' failures then a success = trial ' + k : 'trial number ' + k));
      out.push('P(X = ' + k + ')           : ' + fmt(exact, 8) + '   (' + pct(exact, 3) + ')');
      out.push('P(X <= ' + k + ')          : ' + fmt(atMost, 8) + '   (' + pct(atMost, 3) + ')');
      out.push('P(X >= ' + k + ')          : ' + fmt(atLeast, 8) + '   (' + pct(atLeast, 3) + ')');
      out.push('P(X > ' + k + ')           : ' + fmt(more, 8) + '   (' + pct(more, 3) + ')');
      out.push('');
      out.push('Working: P(X = k) = (1 - p)^(k - 1) x p = ' + fmt(q, 6) + '^' + (k - 1) + ' x ' + fmt(p, 6) + ' = ' + fmt(exact, 8));
      out.push('');
      out.push('Waiting-time statistics');
      out.push('  Mean trials to first success : ' + fmt(mean, 4));
      out.push('  Standard deviation           : ' + fmt(sd, 4));
      out.push('  Most likely trial            : 1');
      out.push('  Median trial                 : ' + waitFor(0.5));
      out.push('  90% chance of a success by   : trial ' + waitFor(0.9));
      out.push('');
      out.push('First few probabilities');
      out.push('  k    P(X = k)    P(X <= k)');
      out.push(rows.join('\n'));
      return out.join('\n');
    },
  });

  add({
    id: 'geometric-mean-calculator',
    name: 'Geometric Mean Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Geometric mean of a positive data set, computed in log space with a comparison to the arithmetic and harmonic means.',
    fields: [{ k: 'values', l: 'Values, separated by commas or spaces', t: 'textarea', v: '4, 9, 16, 25, 36' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the values as numbers, for example: 4, 9, 16, 25.';
      const bad = vals.filter((x) => x <= 0);
      if (bad.length) return 'The geometric mean only works with strictly positive numbers. These are not positive: ' + bad.slice(0, 6).join(', ') + '.';
      const n = vals.length;
      const logs = vals.map((x) => Math.log(x));
      const sumLn = arrSum(logs);
      const gm = Math.exp(sumLn / n);
      const am = meanOf(vals);
      const hm = n / arrSum(vals.map((x) => 1 / x));
      const out = [];
      out.push('GEOMETRIC MEAN');
      out.push('');
      out.push('Count n        : ' + n);
      out.push('Sum of ln(x)   : ' + fmt(sumLn, 8));
      out.push('Mean of ln(x)  : ' + fmt(sumLn / n, 8));
      out.push('Geometric mean : ' + fmt(gm, 6));
      out.push('');
      out.push('Working: GM = exp( (1/n) x sum ln(x) ) = exp(' + fmt(sumLn / n, 8) + ') = ' + fmt(gm, 6));
      out.push('This equals the n-th root of the product ' + vals.slice(0, 5).join(' x ') + (n > 5 ? ' x ...' : '') + ', taken in logs so large sets do not overflow.');
      out.push('');
      out.push('Comparison of the three means');
      out.push('  Arithmetic mean : ' + fmt(am, 6) + '   (AM >= GM >= HM always)');
      out.push('  Geometric mean  : ' + fmt(gm, 6));
      out.push('  Harmonic mean   : ' + fmt(hm, 6));
      out.push('  GM / AM         : ' + fmt(safeDiv(gm, am, 0), 6) + '  (' + pct(safeDiv(gm, am, 0), 2) + ' of the arithmetic mean)');
      out.push('  AM / GM gap     : ' + pct(safeDiv(am - gm, am, 0), 2) + ' — a wider gap means the data are more spread out.');
      out.push('');
      out.push('Use the geometric mean for growth rates, ratios and index series; it is pulled down by small values.');
      return out.join('\n');
    },
  });

  add({
    id: 'gini-coefficient-calculator',
    name: 'Gini Coefficient Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Inequality index for a list of incomes or values, with quintile shares and the top-10% concentration.',
    fields: [
      { k: 'values', l: 'Incomes or values (one list)', t: 'textarea', v: '12000, 18000, 25000, 31000, 45000, 52000, 68000, 95000, 140000, 220000' },
    ],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 2) return 'Enter at least two values to measure inequality.';
      if (vals.some((x) => x < 0)) return 'The Gini coefficient needs non-negative values; negative entries were found.';
      const n = vals.length;
      const total = arrSum(vals);
      if (!(total > 0)) return 'All values are zero, so inequality is not defined. Add some positive values.';
      const sorted = sortN(vals);
      const mu = total / n;
      let pairSum = 0;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) pairSum += Math.abs(sorted[i] - sorted[j]);
      }
      const gini = pairSum / (2 * n * n * mu);
      const share = (from, to) => {
        const a = Math.floor(from * n);
        const b = Math.max(a + 1, Math.floor(to * n));
        return arrSum(sorted.slice(a, b)) / total;
      };
      const q = [share(0, 0.2), share(0.2, 0.4), share(0.4, 0.6), share(0.6, 0.8), share(0.8, 1)];
      const top10 = share(0.9, 1);
      const bottom50 = share(0, 0.5);
      const out = [];
      out.push('GINI COEFFICIENT');
      out.push('');
      out.push('Count n              : ' + n);
      out.push('Total                : ' + fmt(total, 2));
      out.push('Mean                 : ' + fmt(mu, 2));
      out.push('Median               : ' + fmt(medianOf(sorted), 2));
      out.push('Min / Max            : ' + fmt(sorted[0], 2) + ' / ' + fmt(sorted[n - 1], 2));
      out.push('');
      out.push('Gini coefficient     : ' + fmt(gini, 5));
      out.push('As a percentage      : ' + pct(gini, 2) + ' of total income would have to move for perfect equality.');
      out.push('');
      out.push('Working: G = sum|xi - xj| / (2 x n^2 x mean)');
      out.push('  Sum of all pairwise absolute differences : ' + fmt(pairSum, 2));
      out.push('  Denominator 2 x ' + n + '^2 x ' + fmt(mu, 2) + '      : ' + fmt(2 * n * n * mu, 2));
      out.push('  G = ' + fmt(pairSum, 2) + ' / ' + fmt(2 * n * n * mu, 2) + ' = ' + fmt(gini, 5));
      out.push('');
      out.push('Quintile shares (lowest to highest)');
      q.forEach((s, i) => {
        out.push('  Q' + (i + 1) + '  ' + pct(s, 2).padStart(8) + '  ' + pctBar(s, Math.max.apply(null, q), 26));
      });
      out.push('');
      out.push('Bottom 50% hold ' + pct(bottom50, 2) + ' of the total; the top 10% hold ' + pct(top10, 2) + '.');
      out.push('Top 10% / bottom 50% ratio: ' + fmt(safeDiv(top10, bottom50, 0), 2) + 'x');
      out.push('Reading: 0 = perfect equality, 1 = one holder takes everything.');
      return out.join('\n');
    },
  });

  add({
    id: 'harmonic-mean-calculator',
    name: 'Harmonic Mean Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Harmonic mean for rates and ratios, with reciprocal working and a comparison against the other means.',
    fields: [{ k: 'values', l: 'Positive values (speeds, rates, ratios)', t: 'textarea', v: '60, 40, 30, 50' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the values as numbers, for example: 60, 40, 30.';
      const bad = vals.filter((x) => x <= 0);
      if (bad.length) return 'The harmonic mean needs strictly positive values. These break it: ' + bad.slice(0, 6).join(', ') + '.';
      const n = vals.length;
      const recip = vals.map((x) => 1 / x);
      const sumRecip = arrSum(recip);
      const hm = n / sumRecip;
      const am = meanOf(vals);
      const gm = Math.exp(arrSum(vals.map((x) => Math.log(x))) / n);
      const out = [];
      out.push('HARMONIC MEAN');
      out.push('');
      out.push('Count n              : ' + n);
      out.push('Sum of 1/x           : ' + fmt(sumRecip, 8));
      out.push('Harmonic mean        : ' + fmt(hm, 6));
      out.push('');
      out.push('Working: HM = n / sum(1/x) = ' + n + ' / ' + fmt(sumRecip, 8) + ' = ' + fmt(hm, 6));
      out.push('');
      out.push('Reciprocal table');
      vals.slice(0, 12).forEach((x, i) => out.push('  x' + (i + 1) + ' = ' + fmt(x, 6).padStart(12) + '   1/x = ' + fmt(1 / x, 8)));
      if (n > 12) out.push('  ... ' + (n - 12) + ' more values included in the sum');
      out.push('');
      out.push('Ordering check: HM <= GM <= AM');
      out.push('  HM ' + fmt(hm, 6) + ' <= GM ' + fmt(gm, 6) + ' <= AM ' + fmt(am, 6) + '  -> ' + (hm <= gm + 1e-9 && gm <= am + 1e-9 ? 'holds' : 'check inputs'));
      out.push('Use the harmonic mean for averaging speeds over equal distances, price-to-earnings ratios or parallel work rates.');
      return out.join('\n');
    },
  });

  add({
    id: 'histogram-maker',
    name: 'Histogram Maker',
    group: 'Statistics And Data Analysis',
    desc: 'Groups a data set into equal-width bins and prints a text histogram with frequencies and summary statistics.',
    fields: [
      { k: 'values', l: 'Data values', t: 'textarea', v: '12, 15, 15, 18, 21, 22, 24, 25, 27, 30, 31, 33, 35, 38, 41, 44, 45, 49' },
      { k: 'bins', l: 'Number of bins (3 to 40)', t: 'number', v: '6' },
    ],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 2) return 'Enter at least two numbers to build a histogram.';
      const nb = clamp(Math.round(num(v.bins, 6)), 3, 40);
      const sorted = sortN(vals);
      const min = sorted[0];
      const max = sorted[sorted.length - 1];
      if (min === max) return 'All values equal ' + fmt(min) + ', so every observation falls in a single bin.';
      const width = (max - min) / nb;
      const counts = new Array(nb).fill(0);
      vals.forEach((x) => {
        let i = Math.floor((x - min) / width);
        if (i >= nb) i = nb - 1;
        if (i < 0) i = 0;
        counts[i] += 1;
      });
      const peak = Math.max.apply(null, counts);
      const mean = meanOf(vals);
      const sd = sdS(vals);
      const out = [];
      out.push('HISTOGRAM  (' + vals.length + ' values, ' + nb + ' bins, bin width ' + fmt(width, 4) + ')');
      out.push('');
      out.push('  Bin range                     Count  Rel.     Chart');
      counts.forEach((c, i) => {
        const lo = min + i * width;
        const hi = lo + width;
        const tag = '[' + fmt(lo, 3) + ', ' + fmt(hi, 3) + (i === nb - 1 ? ']' : ')');
        out.push('  ' + tag.padEnd(28) + String(c).padStart(5) + '  ' + pct(safeDiv(c, vals.length, 0), 1).padStart(6) + '  ' + bar(safeDiv(c, peak, 0), 24));
      });
      out.push('');
      out.push('Summary');
      out.push('  Mean           : ' + fmt(mean, 4));
      out.push('  Median         : ' + fmt(medianOf(sorted), 4));
      out.push('  Std. deviation : ' + fmt(sd, 4) + ' (sample)');
      out.push('  Minimum        : ' + fmt(min, 4));
      out.push('  Maximum        : ' + fmt(max, 4));
      out.push('  Range          : ' + fmt(max - min, 4));
      const modeBin = counts.indexOf(peak);
      out.push('  Tallest bin    : [' + fmt(min + modeBin * width, 3) + ', ' + fmt(min + (modeBin + 1) * width, 3) + ') with ' + peak + ' values');
      out.push('');
      out.push('Shape note: mean ' + (mean > medianOf(sorted) + 1e-9 ? 'above' : mean < medianOf(sorted) - 1e-9 ? 'below' : 'almost level with') + ' the median, which hints at a ' + (mean > medianOf(sorted) + 1e-9 ? 'right-skewed (tail to the right)' : mean < medianOf(sorted) - 1e-9 ? 'left-skewed (tail to the left)' : 'roughly symmetric') + ' distribution.');
      return out.join('\n');
    },
  });

  add({
    id: 'hypergeometric-distribution-calculator',
    name: 'Hypergeometric Distribution Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Sampling without replacement: exact, cumulative and range probabilities for successes drawn from a finite population.',
    fields: [
      { k: 'N', l: 'Population size', t: 'number', v: '50' },
      { k: 'K', l: 'Successes in the population', t: 'number', v: '12' },
      { k: 'n', l: 'Items drawn', t: 'number', v: '10' },
      { k: 'k', l: 'Successes in the draw', t: 'number', v: '3' },
    ],
    run(v) {
      const N = Math.round(num(v.N, 0));
      const K = Math.round(num(v.K, 0));
      const n = Math.round(num(v.n, 0));
      const k = Math.round(num(v.k, 0));
      if (N < 1) return 'Enter a population size of at least 1.';
      if (K < 0 || K > N) return 'Successes in the population must be between 0 and N (' + N + ').';
      if (n < 0 || n > N) return 'The draw size must be between 0 and N (' + N + ').';
      if (k < 0 || k > Math.min(n, K)) return 'The number of successes in the draw must be between 0 and ' + Math.min(n, K) + '.';
      if (k < n - (N - K)) return 'This draw must contain at least ' + (n - (N - K)) + ' successes because only ' + (N - K) + ' failures exist.';
      const lpmf = (x) => lchoose(K, x) + lchoose(N - K, n - x) - lchoose(N, n);
      const pmf = Math.exp(lpmf(k));
      let cdf = 0;
      for (let x = Math.max(0, n - (N - K)); x <= k; x++) cdf += Math.exp(lpmf(x));
      const pMore = clamp(1 - cdf, 0, 1);
      const pAtLeast = clamp(pMore + pmf, 0, 1);
      const p = K / N;
      const mean = n * p;
      const variance = n * p * (1 - p) * safeDiv(N - n, N - 1, 1);
      const sd = Math.sqrt(Math.max(0, variance));
      const lo = Math.max(0, n - (N - K));
      const hi = Math.min(n, K);
      const rows = [];
      for (let x = lo; x <= hi && rows.length < 12; x++) {
        const px = Math.exp(lpmf(x));
        rows.push('  ' + String(x).padStart(3) + '  ' + fmt(px, 6).padStart(10) + '  ' + bar(px, 22));
      }
      const out = [];
      out.push('HYPERGEOMETRIC DISTRIBUTION  (N = ' + N + ', K = ' + K + ', n = ' + n + ')');
      out.push('');
      out.push('P(X = ' + k + ')    : ' + fmt(pmf, 8) + '   (' + pct(pmf, 3) + ')');
      out.push('P(X <= ' + k + ')   : ' + fmt(cdf, 8) + '   (' + pct(cdf, 3) + ')');
      out.push('P(X >= ' + k + ')   : ' + fmt(pAtLeast, 8) + '   (' + pct(pAtLeast, 3) + ')');
      out.push('P(X > ' + k + ')    : ' + fmt(pMore, 8) + '   (' + pct(pMore, 3) + ')');
      out.push('');
      out.push('Working: P(X = k) = C(K, k) x C(N - K, n - k) / C(N, n)');
      out.push('  C(' + K + ', ' + k + ') = ' + fmt(Math.round(Math.exp(lchoose(K, k))), 0) + '   C(' + (N - K) + ', ' + (n - k) + ') = ' + fmt(Math.round(Math.exp(lchoose(N - K, n - k))), 0));
      out.push('  C(' + N + ', ' + n + ') = ' + fmt(Math.round(Math.exp(lchoose(N, n))), 0));
      out.push('');
      out.push('Distribution statistics');
      out.push('  Success proportion in population : ' + fmt(p, 4));
      out.push('  Expected successes in the draw   : ' + fmt(mean, 4));
      out.push('  Variance / std. deviation        : ' + fmt(variance, 4) + ' / ' + fmt(sd, 4));
      out.push('  Finite population correction     : ' + fmt(safeDiv(N - n, N - 1, 1), 4));
      out.push('  Possible values of X             : ' + lo + ' to ' + hi);
      out.push('');
      out.push('Probability of each outcome');
      out.push('    x    P(X = x)   Chart');
      out.push(rows.join('\n'));
      return out.join('\n');
    },
  });

  add({
    id: 'interquartile-range-calculator',
    name: 'Interquartile Range Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Quartiles, the interquartile range, Tukey fences and the outlier list for a data set.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '3, 5, 7, 8, 8, 10, 12, 13, 15, 18, 22, 40' }],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 3) return 'Enter at least three numbers so quartiles are meaningful.';
      const s = sortN(vals);
      const q1 = quantSorted(s, 0.25);
      const q2 = quantSorted(s, 0.5);
      const q3 = quantSorted(s, 0.75);
      const iqr = q3 - q1;
      const lf = q1 - 1.5 * iqr;
      const uf = q3 + 1.5 * iqr;
      const severeLo = q1 - 3 * iqr;
      const severeHi = q3 + 3 * iqr;
      const outliers = s.filter((x) => x < lf || x > uf);
      const inside = s.filter((x) => x >= lf && x <= uf);
      const out = [];
      out.push('INTERQUARTILE RANGE');
      out.push('');
      out.push('Count n        : ' + s.length);
      out.push('Sorted values  : ' + s.join(', '));
      out.push('');
      out.push('Q1 (25th pct)  : ' + fmt(q1, 4));
      out.push('Q2 (median)    : ' + fmt(q2, 4));
      out.push('Q3 (75th pct)  : ' + fmt(q3, 4));
      out.push('IQR = Q3 - Q1  : ' + fmt(iqr, 4));
      out.push('Semi-IQR       : ' + fmt(iqr / 2, 4));
      out.push('');
      out.push('Fences (Tukey rule)');
      out.push('  Inner lower  = Q1 - 1.5 x IQR = ' + fmt(lf, 4));
      out.push('  Inner upper  = Q3 + 1.5 x IQR = ' + fmt(uf, 4));
      out.push('  Outer lower  = Q1 - 3.0 x IQR = ' + fmt(severeLo, 4));
      out.push('  Outer upper  = Q3 + 3.0 x IQR = ' + fmt(severeHi, 4));
      out.push('');
      out.push('Whisker span (values inside the inner fences): ' + fmt(inside[0], 4) + ' to ' + fmt(inside[inside.length - 1], 4));
      out.push('Outliers       : ' + (outliers.length ? outliers.length + ' -> ' + outliers.join(', ') : 'none'));
      if (outliers.length) {
        outliers.forEach((x) => {
          const side = x < lf ? 'low' : 'high';
          const sev = x < severeLo || x > severeHi ? 'extreme' : 'mild';
          out.push('  ' + fmt(x, 4) + ' is ' + sev + ' (' + side + '), ' + fmt(Math.abs(x - q2), 3) + ' from the median');
        });
      }
      out.push('');
      out.push('Robust spread check: IQR / median = ' + fmt(safeDiv(iqr, q2, 0), 4) + ', a scale-free measure of spread.');
      return out.join('\n');
    },
  });

  add({
    id: 'kruskal-wallis-test-calculator',
    name: 'Kruskal-Wallis Test Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Rank-based test that compares three or more independent groups without assuming normality.',
    fields: [
      { k: 'groups', l: 'One group per line (values separated by spaces or commas)', t: 'textarea', v: 'A: 12, 15, 14, 13, 16\nB: 18, 20, 19, 21, 17\nC: 22, 25, 24, 23, 26' },
    ],
    run(v) {
      const gs = groupsOf(v.groups);
      if (gs.length < 2) return 'Enter at least two groups, one per line, for example "A: 1 2 3".';
      const all = [];
      gs.forEach((g, gi) => g.values.forEach((x) => all.push({ x, gi })));
      const N = all.length;
      if (N < 4) return 'The test needs at least four observations in total; only ' + N + ' were given.';
      const ranks = ranksOf(all.map((a) => a.x));
      const tieSum = tieCount(ranks);
      const sums = gs.map(() => 0);
      ranks.forEach((r, i) => { sums[all[i].gi] += r; });
      const sizes = gs.map((g) => g.values.length);
      let h = 0;
      gs.forEach((g, i) => { h += (sums[i] * sums[i]) / sizes[i]; });
      h = (12 / (N * (N + 1))) * h - 3 * (N + 1);
      const corr = 1 - tieSum / (N * N * N - N);
      const hc = corr > 0 && corr < 1 ? h / corr : h;
      const df = gs.length - 1;
      const p = 1 - chi2cdf(Math.max(0, hc), df);
      const out = [];
      out.push('KRUSKAL-WALLIS RANK TEST');
      out.push('');
      out.push('Groups        : ' + gs.length + '   Total observations: ' + N);
      out.push('Rank sums');
      gs.forEach((g, i) => {
        out.push('  ' + (g.label || 'Group ' + (i + 1)) + '  n = ' + String(sizes[i]).padStart(3) + '   rank sum = ' + fmt(sums[i], 2).padStart(8) + '   mean rank = ' + fmt(sums[i] / sizes[i], 3) + '   median = ' + fmt(medianOf(g.values), 3));
      });
      out.push('');
      out.push('H statistic (uncorrected) : ' + fmt(h, 5));
      out.push('Tie correction factor     : ' + fmt(corr, 6));
      out.push('H corrected for ties      : ' + fmt(hc, 5));
      out.push('Degrees of freedom        : ' + df);
      out.push('p-value (chi-square)      : ' + pfmt(p));
      out.push('Decision at 5%            : ' + (p < 0.05 ? 'reject the null — at least one group differs in location' : 'fail to reject the null — no clear difference in location'));
      out.push('');
      out.push('Working: H = 12 / (N(N+1)) x sum(n_i x Rbar_i^2) - 3(N+1) = ' + fmt(h, 5));
      out.push('With k = ' + gs.length + ' groups, H is compared with chi-square on ' + df + ' degree' + (df === 1 ? '' : 's') + ' of freedom.');
      const top = gs.map((g, i) => ({ l: g.label || 'Group ' + (i + 1), m: medianOf(g.values) })).sort((a, b) => b.m - a.m);
      out.push('Highest median: ' + top[0].l + ' (' + fmt(top[0].m, 3) + '), lowest: ' + top[top.length - 1].l + ' (' + fmt(top[top.length - 1].m, 3) + ').');
      return out.join('\n');
    },
  });

  add({
    id: 'likert-scale-calculator',
    name: 'Likert Scale Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Summarises survey responses with point frequencies, mean, top-box agreement and a net score.',
    fields: [
      { k: 'responses', l: 'Responses (numbers, one scale point each)', t: 'textarea', v: '5, 4, 4, 3, 5, 2, 4, 4, 5, 3, 4, 1, 4, 5, 3' },
      { k: 'points', l: 'Scale points', t: 'select', o: ['5', '7', '4', '10'], v: '5' },
    ],
    run(v) {
      const maxP = clamp(Math.round(num(v.points, 5)), 2, 10);
      const raw = numList(v.responses);
      const resp = raw.filter((x) => x >= 1 && x <= maxP && Number.isInteger(x));
      const dropped = raw.length - resp.length;
      if (resp.length < 1) return 'Enter responses as whole numbers from 1 to ' + maxP + ', separated by commas.';
      const counts = new Array(maxP + 1).fill(0);
      resp.forEach((x) => { counts[x] += 1; });
      const n = resp.length;
      const mean = meanOf(resp);
      const med = medianOf(resp);
      const sd = sdS(resp);
      const top2 = counts[maxP] + counts[maxP - 1];
      const bottom2 = counts[1] + counts[2];
      const neutral = maxP % 2 ? counts[(maxP + 1) / 2] : 0;
      const net = (top2 - bottom2) / n;
      const peak = Math.max.apply(null, counts.slice(1));
      const out = [];
      out.push('LIKERT SCALE SUMMARY  (' + maxP + '-point scale, n = ' + n + ')');
      out.push('');
      out.push('  Point  Count  Share     Chart');
      for (let p = maxP; p >= 1; p--) {
        const c = counts[p];
        const label = p === maxP ? 'Strongly agree' : p === 1 ? 'Strongly disagree' : p === Math.ceil(maxP / 2) ? 'Neutral' : 'Point ' + p;
        out.push('  ' + String(p).padStart(3) + '    ' + String(c).padStart(3) + '   ' + pct(safeDiv(c, n, 0), 1).padStart(6) + '  ' + bar(safeDiv(c, peak, 0), 22) + ' ' + label);
      }
      out.push('');
      out.push('Central tendency');
      out.push('  Mean            : ' + fmt(mean, 4) + ' of a possible ' + maxP);
      out.push('  Median          : ' + fmt(med, 4));
      out.push('  Std. deviation  : ' + fmt(sd, 4) + ' (sample)');
      out.push('  Standard error  : ' + fmt(safeDiv(sd, Math.sqrt(n), 0), 4));
      out.push('  95% CI of mean  : ' + fmt(mean - 1.96 * safeDiv(sd, Math.sqrt(n), 0), 3) + ' to ' + fmt(mean + 1.96 * safeDiv(sd, Math.sqrt(n), 0), 3));
      out.push('  Scale position  : ' + pct(safeDiv(mean - 1, maxP - 1, 0), 2) + ' of the way from the lowest to the highest point');
      out.push('');
      out.push('Agreement boxes');
      out.push('  Top 2 boxes (agree)      : ' + top2 + ' of ' + n + '  = ' + pct(safeDiv(top2, n, 0), 2));
      out.push('  Bottom 2 boxes (disagree): ' + bottom2 + ' of ' + n + '  = ' + pct(safeDiv(bottom2, n, 0), 2));
      out.push('  Neutral middle           : ' + neutral + '  = ' + pct(safeDiv(neutral, n, 0), 2));
      out.push('  Net agreement (top - bottom): ' + (net >= 0 ? '+' : '') + pct(net, 2));
      out.push('');
      out.push('Reading: a mean of ' + fmt(mean, 2) + ' sits ' + (mean > (maxP + 1) / 2 ? 'above' : mean < (maxP + 1) / 2 ? 'below' : 'at') + ' the scale midpoint of ' + fmt((maxP + 1) / 2, 2) + '.');
      if (dropped > 0) out.push('Note: ' + dropped + ' entr' + (dropped === 1 ? 'y was' : 'ies were') + ' outside 1-' + maxP + ' and ignored.');
      return out.join('\n');
    },
  });

  add({
    id: 'line-graph-maker',
    name: '📈 Line Graph Maker',
    group: 'Statistics And Data Analysis',
    desc: 'Plots a numeric series as a text line chart and reports the trend, range and period-on-period change.',
    fields: [
      { k: 'values', l: 'Series values, in order', t: 'textarea', v: '14, 18, 17, 22, 26, 25, 31, 34, 33, 39' },
      { k: 'start', l: 'First x value', t: 'number', v: '1' },
      { k: 'step', l: 'Step between x values', t: 'number', v: '1' },
    ],
    run(v) {
      const ys = numList(v.values);
      if (ys.length < 2) return 'Enter at least two numbers for the series.';
      const x0 = num(v.start, 1);
      const dx = num(v.step, 1) || 1;
      const n = ys.length;
      const minY = Math.min.apply(null, ys);
      const maxY = Math.max.apply(null, ys);
      const span = maxY - minY;
      const rows = 12;
      const cols = Math.min(60, Math.max(16, n));
      const pts = ys.map((y, i) => ({ u: n === 1 ? 0 : i / (n - 1), v: span === 0 ? 0.5 : (y - minY) / span, ch: i === 0 ? 'S' : i === n - 1 ? 'E' : 'o' }));
      const grid = makeGrid(rows, cols, pts);
      const slope = (() => {
        const xs = ys.map((_, i) => i);
        const mx = meanOf(xs);
        const my = meanOf(ys);
        let num2 = 0;
        let den = 0;
        xs.forEach((x, i) => { num2 += (x - mx) * (ys[i] - my); den += (x - mx) * (x - mx); });
        return safeDiv(num2, den, 0);
      })();
      const changes = ys.slice(1).map((y, i) => y - ys[i]);
      const ups = changes.filter((c) => c > 0).length;
      const downs = changes.filter((c) => c < 0).length;
      const out = [];
      out.push('LINE GRAPH  (' + n + ' points, x from ' + fmt(x0, 4) + ' stepping ' + fmt(dx, 4) + ')');
      out.push('');
      const lw = Math.max(6, fmt(maxY, 3).length);
      out.push('  ' + fmt(maxY, 3).padStart(lw) + ' | ' + grid.split('\n')[0]);
      grid.split('\n').slice(1).forEach((ln, i) => {
        const label = i === rows - 2 ? fmt(minY, 3) : '';
        out.push('  ' + label.padStart(lw) + ' | ' + ln);
      });
      out.push('  ' + ' '.repeat(lw) + ' + ' + '-'.repeat(cols));
      out.push('  S = first point, E = last point, o = intermediate points');
      out.push('');
      out.push('Series summary');
      out.push('  Minimum        : ' + fmt(minY, 4) + ' at x = ' + fmt(x0 + ys.indexOf(minY) * dx, 4));
      out.push('  Maximum        : ' + fmt(maxY, 4) + ' at x = ' + fmt(x0 + ys.indexOf(maxY) * dx, 4));
      out.push('  Range          : ' + fmt(span, 4));
      out.push('  Mean           : ' + fmt(meanOf(ys), 4));
      out.push('  First -> last  : ' + fmt(ys[0], 4) + ' -> ' + fmt(ys[n - 1], 4) + '  (' + (ys[0] !== 0 ? (ys[n - 1] >= ys[0] ? '+' : '') + pct((ys[n - 1] - ys[0]) / Math.abs(ys[0]), 2) : 'new baseline') + ')');
      out.push('  Steps up/down  : ' + ups + ' / ' + downs);
      out.push('  Trend slope    : ' + fmt(slope, 4) + ' per step (' + (slope > 0 ? 'rising' : slope < 0 ? 'falling' : 'flat') + ' overall)');
      out.push('  Average step   : ' + fmt(safeDiv(ys[n - 1] - ys[0], n - 1, 0), 4));
      out.push('');
      out.push('Largest single jump : ' + fmt(Math.max.apply(null, changes), 4) + '   Largest drop: ' + fmt(Math.min.apply(null, changes), 4));
      return out.join('\n');
    },
  });

  add({
    id: 'linear-regression-calculator',
    name: 'Linear Regression Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Least-squares line for paired data, with slope, intercept, correlation, residuals and predictions.',
    fields: [
      { k: 'x', l: 'X values', t: 'textarea', v: '1, 2, 3, 4, 5, 6, 7, 8' },
      { k: 'y', l: 'Y values (same count)', t: 'textarea', v: '2.4, 3.1, 3.9, 4.6, 5.2, 6.1, 6.8, 7.4' },
      { k: 'predict', l: 'Predict y at x =', t: 'number', v: '10' },
    ],
    run(v) {
      const xs = numList(v.x);
      const ys = numList(v.y);
      const n = Math.min(xs.length, ys.length);
      if (n < 2) return 'Enter at least two paired x and y values.';
      if (xs.length !== ys.length) return 'The x and y lists must have the same count (found ' + xs.length + ' and ' + ys.length + ').';
      const mx = meanOf(xs);
      const my = meanOf(ys);
      let sxy = 0;
      let sxx = 0;
      let syy = 0;
      for (let i = 0; i < n; i++) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += (xs[i] - mx) * (xs[i] - mx);
        syy += (ys[i] - my) * (ys[i] - my);
      }
      if (sxx === 0) return 'All x values are identical, so no line can be fitted.';
      const b = sxy / sxx;
      const a = my - b * mx;
      const r = syy === 0 ? 0 : sxy / Math.sqrt(sxx * syy);
      const r2 = r * r;
      let sse = 0;
      const rows = [];
      for (let i = 0; i < n && i < 10; i++) {
        const yhat = a + b * xs[i];
        const e = ys[i] - yhat;
        sse += e * e;
        rows.push('  ' + String(i + 1).padStart(3) + '  ' + fmt(xs[i], 4).padStart(10) + '  ' + fmt(ys[i], 4).padStart(10) + '  ' + fmt(yhat, 4).padStart(10) + '  ' + fmt(e, 4).padStart(10));
      }
      for (let i = 10; i < n; i++) {
        const e = ys[i] - (a + b * xs[i]);
        sse += e * e;
      }
      const se = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;
      const px = num(v.predict, mx);
      const py = a + b * px;
      const out = [];
      out.push('SIMPLE LINEAR REGRESSION  (n = ' + n + ')');
      out.push('');
      out.push('Equation       : y = ' + fmt(a, 4) + (b >= 0 ? ' + ' : ' - ') + fmt(Math.abs(b), 4) + 'x');
      out.push('Slope b        : ' + fmt(b, 5) + '   (y changes by this much per +1 in x)');
      out.push('Intercept a    : ' + fmt(a, 5) + '   (predicted y when x = 0)');
      out.push('Correlation r  : ' + fmt(r, 5) + '   (' + (Math.abs(r) > 0.9 ? 'very strong' : Math.abs(r) > 0.7 ? 'strong' : Math.abs(r) > 0.4 ? 'moderate' : 'weak') + ' ' + (r > 0 ? 'positive' : r < 0 ? 'negative' : 'none') + ')');
      out.push('R-squared      : ' + fmt(r2, 5) + '   (' + pct(r2, 2) + ' of the variation in y is explained by x)');
      out.push('');
      out.push('Working');
      out.push('  Mean x, mean y        : ' + fmt(mx, 4) + ', ' + fmt(my, 4));
      out.push('  Sum (x - xbar)(y - ybar) : ' + fmt(sxy, 5));
      out.push('  Sum (x - xbar)^2         : ' + fmt(sxx, 5));
      out.push('  b = ' + fmt(sxy, 4) + ' / ' + fmt(sxx, 4) + ' = ' + fmt(b, 5));
      out.push('  a = ' + fmt(my, 4) + ' - ' + fmt(b, 5) + ' x ' + fmt(mx, 4) + ' = ' + fmt(a, 5));
      out.push('');
      out.push('Fit quality');
      out.push('  SSE            : ' + fmt(sse, 5));
      out.push('  Std. error of estimate : ' + fmt(se, 5));
      out.push('  Residual mean  : ' + fmt(meanOf(ys.map((y, i) => y - (a + b * xs[i]))), 6) + ' (should be about 0)');
      out.push('');
      out.push('Prediction');
      out.push('  At x = ' + fmt(px, 4) + '  ->  y = ' + fmt(py, 4));
      out.push('  Slope form: y = ' + fmt(my, 4) + ' + ' + fmt(b, 4) + '(x - ' + fmt(mx, 4) + ')');
      out.push('');
      out.push('Data and residuals (first rows)');
      out.push('    #          x           y        y-hat   residual');
      out.push(rows.join('\n'));
      return out.join('\n');
    },
  });

  add({
    id: 'logarithmic-growth-calculator',
    name: 'Logarithmic Growth Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Models y = a + b ln(t) and answers what value a period gives, or when a target is reached.',
    fields: [
      { k: 'a', l: 'Starting level a', t: 'number', v: '100' },
      { k: 'b', l: 'Log growth coefficient b', t: 'number', v: '25' },
      { k: 't', l: 'Time period t', t: 'number', v: '10' },
      { k: 'target', l: 'Target level to reach', t: 'number', v: '160' },
    ],
    run(v) {
      const a = num(v.a, 0);
      const b = num(v.b, 0);
      const t = num(v.t, 0);
      const target = num(v.target, 0);
      if (t <= 0) return 'Time t must be greater than 0 because ln(t) is not defined at 0.';
      if (a <= 0) return 'The starting level a should be positive for a growth model.';
      const y = a + b * Math.log(t);
      const out = [];
      out.push('LOGARITHMIC GROWTH  y = a + b x ln(t)');
      out.push('');
      out.push('Parameters     : a = ' + fmt(a, 4) + ', b = ' + fmt(b, 4));
      out.push('At t = ' + fmt(t, 4) + '     : ln(t) = ' + fmt(Math.log(t), 6) + '  ->  y = ' + fmt(y, 4));
      out.push('Growth per unit of ln(t) : ' + fmt(b, 4) + (b > 0 ? ' (rising curve, flattening)' : b < 0 ? ' (falling curve, flattening)' : ' (flat)'));
      out.push('');
      out.push('Values at chosen periods');
      [1, 2, 5, 10, 20, 50, 100].forEach((tt) => {
        out.push('  t = ' + String(tt).padStart(4) + '   ln(t) = ' + fmt(Math.log(tt), 4).padStart(8) + '   y = ' + fmt(a + b * Math.log(tt), 4).padStart(12));
      });
      out.push('');
      out.push('Growth rate between consecutive doublings of t');
      const perDoubling = b * Math.LN2;
      out.push('  Each time t doubles, y rises by b x ln(2) = ' + fmt(perDoubling, 4) + ' units.');
      out.push('');
      if (Math.abs(target - a) < 1e-12) {
        out.push('Target equals the starting level: it is already met at t = 1.');
      } else if (b !== 0 && (target - a) / b > 0) {
        const tStar = Math.exp((target - a) / b);
        out.push('Reaching the target of ' + fmt(target, 4));
        out.push('  ln(t) = (target - a) / b = ' + fmt((target - a) / b, 6));
        out.push('  t = exp(' + fmt((target - a) / b, 6) + ') = ' + fmt(tStar, 4));
        out.push('  That is ' + (tStar > t ? 'later' : 'earlier') + ' than the current t of ' + fmt(t, 4) + '.');
      } else {
        out.push('Reaching the target of ' + fmt(target, 4) + ' is impossible with this model: ' + (b > 0 ? 'the curve never drops to that level' : 'the curve never climbs to that level') + '.');
      }
      out.push('');
      out.push('Slope at the current period: dy/dt = b / t = ' + fmt(safeDiv(b, t, 0), 6) + ' units per period.');
      return out.join('\n');
    },
  });

  add({
    id: 'mann-whitney-u-test-calculator',
    name: 'Mann-Whitney U Test Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Non-parametric comparison of two independent samples using rank sums, with a normal approximation p-value.',
    fields: [
      { k: 'g1', l: 'Sample 1 values', t: 'textarea', v: '12, 15, 14, 11, 16, 13' },
      { k: 'g2', l: 'Sample 2 values', t: 'textarea', v: '18, 21, 19, 22, 20, 17' },
    ],
    run(v) {
      const a = numList(v.g1);
      const b = numList(v.g2);
      if (a.length < 2 || b.length < 2) return 'Enter at least two values in each sample.';
      const n1 = a.length;
      const n2 = b.length;
      const all = a.concat(b);
      const ranks = ranksOf(all);
      const r1 = arrSum(ranks.slice(0, n1));
      const r2 = arrSum(ranks.slice(n1));
      const u1 = r1 - (n1 * (n1 + 1)) / 2;
      const u2 = r2 - (n2 * (n2 + 1)) / 2;
      const u = Math.min(u1, u2);
      const mu = (n1 * n2) / 2;
      const tieSum = tieCount(ranks);
      const N = n1 + n2;
      const sigma = Math.sqrt(((n1 * n2) / 12) * (N + 1 - tieSum / (N * (N - 1))));
      const z = sigma > 0 ? (u - mu) / sigma : 0;
      const p = 2 * (1 - ncdf(Math.abs(z)));
      const out = [];
      out.push('MANN-WHITNEY U TEST  (n1 = ' + n1 + ', n2 = ' + n2 + ')');
      out.push('');
      out.push('Sample medians : ' + fmt(medianOf(a), 4) + ' vs ' + fmt(medianOf(b), 4));
      out.push('Rank sum 1     : ' + fmt(r1, 3) + '   mean rank ' + fmt(r1 / n1, 3));
      out.push('Rank sum 2     : ' + fmt(r2, 3) + '   mean rank ' + fmt(r2 / n2, 3));
      out.push('');
      out.push('U1 = R1 - n1(n1+1)/2 = ' + fmt(r1, 3) + ' - ' + fmt((n1 * (n1 + 1)) / 2, 3) + ' = ' + fmt(u1, 3));
      out.push('U2 = R2 - n2(n2+1)/2 = ' + fmt(r2, 3) + ' - ' + fmt((n2 * (n2 + 1)) / 2, 3) + ' = ' + fmt(u2, 3));
      out.push('Test statistic U = min(U1, U2) = ' + fmt(u, 3));
      out.push('Check: U1 + U2 = ' + fmt(u1 + u2, 3) + ' = n1 x n2 = ' + n1 * n2);
      out.push('');
      out.push('Normal approximation');
      out.push('  Mean of U      : ' + fmt(mu, 4));
      out.push('  Sigma of U     : ' + fmt(sigma, 5) + ' (tie corrected)');
      out.push('  z              : ' + fmt(z, 4));
      out.push('  p (two-tailed) : ' + pfmt(p));
      out.push('  p (one-tailed) : ' + pfmt(p / 2));
      out.push('  Decision at 5% : ' + (p < 0.05 ? 'reject the null — the two samples differ in location' : 'fail to reject the null — no significant difference detected'));
      out.push('');
      out.push('Effect size r = |z| / sqrt(N) = ' + fmt(safeDiv(Math.abs(z), Math.sqrt(N), 0), 4) + '  (' + (Math.abs(z) / Math.sqrt(N) > 0.5 ? 'large' : Math.abs(z) / Math.sqrt(N) > 0.3 ? 'medium' : 'small') + ')');
      out.push('Probability that a random value from sample 1 exceeds one from sample 2: ' + fmt(safeDiv(u1, n1 * n2, 0), 4));
      return out.join('\n');
    },
  });

  add({
    id: 'mean-absolute-deviation-calculator',
    name: 'Mean Absolute Deviation (MAD) Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Average distance of each value from the mean, shown with the full deviation table.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '12, 15, 18, 20, 25' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the values as numbers separated by commas.';
      const n = vals.length;
      const m = meanOf(vals);
      const devs = vals.map((x) => x - m);
      const mad = arrSum(devs.map((d) => Math.abs(d))) / n;
      const medM = medianOf(vals);
      const madMed = arrSum(vals.map((x) => Math.abs(x - medM))) / n;
      const peak = Math.max.apply(null, devs.map((d) => Math.abs(d))) || 1;
      const out = [];
      out.push('MEAN ABSOLUTE DEVIATION');
      out.push('');
      out.push('Count n           : ' + n);
      out.push('Sum               : ' + fmt(arrSum(vals), 4));
      out.push('Mean              : ' + fmt(m, 6));
      out.push('');
      out.push('  #       x        x - mean    |x - mean|  Distance');
      vals.slice(0, 14).forEach((x, i) => {
        out.push('  ' + String(i + 1).padStart(2) + '  ' + fmt(x, 4).padStart(9) + '  ' + fmt(devs[i], 4).padStart(10) + '  ' + fmt(Math.abs(devs[i]), 4).padStart(10) + '  ' + bar(Math.abs(devs[i]) / peak, 18));
      });
      if (n > 14) out.push('  ... ' + (n - 14) + ' more rows included in the sums');
      out.push('');
      out.push('Sum of |x - mean| : ' + fmt(arrSum(devs.map((d) => Math.abs(d))), 6));
      out.push('MAD = sum / n     : ' + fmt(mad, 6));
      out.push('');
      out.push('Checks');
      out.push('  Sum of signed deviations : ' + fmt(arrSum(devs), 8) + ' (should be 0)');
      out.push('  Mean absolute deviation about the median : ' + fmt(madMed, 6) + ' (never larger than about the mean)');
      out.push('  Largest absolute deviation : ' + fmt(peak, 6));
      out.push('  MAD as a share of the mean : ' + pct(safeDiv(mad, m, 0), 2));
      out.push('MAD is in the same units as the data and is less sensitive to squaring than the standard deviation.');
      return out.join('\n');
    },
  });

  add({
    id: 'mean-calculator',
    name: 'Mean Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Arithmetic average of a list of numbers with the running sum and the deviation check.',
    fields: [{ k: 'values', l: 'Numbers, separated by commas or spaces', t: 'textarea', v: '8, 12, 15, 15, 19, 21' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter at least one number, for example: 8, 12, 15, 19.';
      const n = vals.length;
      const total = arrSum(vals);
      const m = total / n;
      const out = [];
      out.push('MEAN (ARITHMETIC AVERAGE)');
      out.push('');
      out.push('Count n        : ' + n);
      out.push('Sum            : ' + fmt(total, 6));
      out.push('Mean = sum / n : ' + fmt(total, 6) + ' / ' + n + ' = ' + fmt(m, 6));
      out.push('');
      out.push('Running sum');
      let run2 = 0;
      const parts = vals.slice(0, 12).map((x, i) => {
        run2 += x;
        return '  after ' + String(i + 1).padStart(2) + ': ' + fmt(run2, 4).padStart(12);
      });
      out.push(parts.join('\n'));
      if (n > 12) out.push('  ... final total ' + fmt(total, 4));
      out.push('');
      out.push('Check: the deviations from the mean add to ' + fmt(arrSum(vals.map((x) => x - m)), 8) + '.');
      out.push('Smallest value : ' + fmt(Math.min.apply(null, vals), 4) + '   Largest: ' + fmt(Math.max.apply(null, vals), 4));
      out.push('Median         : ' + fmt(medianOf(vals), 4) + '   (a mean far from the median signals skew)');
      out.push('');
      out.push('The mean uses every observation, so a single very large or very small value moves it a lot.');
      return out.join('\n');
    },
  });

  add({
    id: 'mean-median-mode-calculator',
    name: 'Mean Median Mode Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'The three averages side by side, plus count, range and a skew hint from how they line up.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '4, 6, 6, 7, 8, 9, 12, 15' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the data values separated by commas.';
      const s = sortN(vals);
      const n = vals.length;
      const mean = meanOf(vals);
      const med = medSorted(s);
      const mo = modeOf(vals);
      const out = [];
      out.push('MEAN, MEDIAN AND MODE');
      out.push('');
      out.push('Count n        : ' + n);
      out.push('Sorted values  : ' + s.join(', '));
      out.push('');
      out.push('Mean    : ' + fmt(mean, 6) + '   (sum ' + fmt(arrSum(vals), 4) + ' / ' + n + ')');
      out.push('Median  : ' + fmt(med, 6) + '   (' + (n % 2 ? 'middle value, position ' + (n + 1) / 2 : 'average of positions ' + n / 2 + ' and ' + (n / 2 + 1)) + ')');
      out.push('Mode    : ' + (mo.all ? 'no repeated value — every value appears once' : mo.modes.map((x) => fmt(x, 4)).join(', ') + '  (appears ' + mo.count + ' time' + (mo.count === 1 ? '' : 's') + ')'));
      if (mo.modes.length > 1 && !mo.all) out.push('          the data are multi-modal with ' + mo.modes.length + ' tied modes');
      out.push('');
      out.push('Spread around them');
      out.push('  Range          : ' + fmt(s[0], 4) + ' to ' + fmt(s[n - 1], 4) + '  (width ' + fmt(s[n - 1] - s[0], 4) + ')');
      out.push('  Sample s.d.    : ' + fmt(sdS(vals), 4));
      out.push('');
      const order = mean > med + 1e-9 ? 'Mean > Median' : mean < med - 1e-9 ? 'Mean < Median' : 'Mean = Median';
      out.push('Shape: ' + order + ' -> ' + (mean > med + 1e-9 ? 'right / positive skew, a few large values pull the mean up' : mean < med - 1e-9 ? 'left / negative skew, a few small values pull the mean down' : 'symmetric enough that the mean and median agree') + '.');
      out.push('Pearson skew hint: 3 x (mean - median) / s.d. = ' + fmt(3 * safeDiv(mean - med, sdS(vals), 0), 4));
      return out.join('\n');
    },
  });

  add({
    id: 'median-absolute-deviation-calculator',
    name: 'Median Absolute Deviation Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Robust spread measure around the median, including the scaled MAD used for outlier flags.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '10, 12, 13, 14, 15, 16, 30' }],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 2) return 'Enter at least two numbers to measure deviation.';
      const med = medianOf(vals);
      const absDevs = vals.map((x) => Math.abs(x - med));
      const mad = medianOf(absDevs);
      const scaled = mad * 1.4826;
      const out = [];
      out.push('MEDIAN ABSOLUTE DEVIATION');
      out.push('');
      out.push('Count n           : ' + vals.length);
      out.push('Median            : ' + fmt(med, 6));
      out.push('MAD = median|x - median| : ' + fmt(mad, 6));
      out.push('Scaled MAD (x 1.4826)    : ' + fmt(scaled, 6) + '   (comparable to a standard deviation)');
      out.push('MAD / median      : ' + fmt(safeDiv(mad, med, 0), 6));
      out.push('');
      out.push('Deviation from the median');
      const sortedDev = sortN(absDevs);
      vals.slice(0, 14).forEach((x, i) => {
        out.push('  x = ' + fmt(x, 4).padStart(9) + '   |x - median| = ' + fmt(absDevs[i], 4).padStart(9));
      });
      if (vals.length > 14) out.push('  ... ' + (vals.length - 14) + ' more values');
      out.push('Sorted absolute deviations : ' + sortedDev.join(', '));
      out.push('');
      out.push('Outlier flags at 3 x scaled MAD (' + fmt(3 * scaled, 4) + ' from the median):');
      const flagged = vals.filter((x) => Math.abs(x - med) > 3 * scaled);
      out.push(flagged.length ? flagged.map((x) => '  ' + fmt(x, 4) + ' is ' + fmt(Math.abs(x - med), 4) + ' away').join('\n') : '  none — every value sits inside the robust limit');
      out.push('');
      out.push('Unlike the standard deviation, one extreme value cannot inflate the MAD, so it is preferred for skewed data.');
      return out.join('\n');
    },
  });

  add({
    id: 'median-calculator',
    name: 'Median Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Middle value of a sorted data set, with the exact positions used for odd and even counts.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '7, 3, 9, 1, 12, 5, 8' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the values as numbers separated by commas.';
      const s = sortN(vals);
      const n = s.length;
      const med = medSorted(s);
      const out = [];
      out.push('MEDIAN');
      out.push('');
      out.push('Count n        : ' + n);
      out.push('Sorted values  : ' + s.join(', '));
      out.push('');
      if (n % 2) {
        out.push('Odd count: the median is the value at position ' + (n + 1) / 2 + '.');
        out.push('Median = ' + fmt(med, 6));
      } else {
        out.push('Even count: average the two middle values.');
        out.push('  Position ' + n / 2 + ' = ' + fmt(s[n / 2 - 1], 6));
        out.push('  Position ' + (n / 2 + 1) + ' = ' + fmt(s[n / 2], 6));
        out.push('Median = (' + fmt(s[n / 2 - 1], 6) + ' + ' + fmt(s[n / 2], 6) + ') / 2 = ' + fmt(med, 6));
      }
      out.push('');
      out.push('Below the median : ' + vals.filter((x) => x < med).length + ' values');
      out.push('Equal to it      : ' + vals.filter((x) => x === med).length + ' values');
      out.push('Above the median : ' + vals.filter((x) => x > med).length + ' values');
      out.push('Mean for reference: ' + fmt(meanOf(vals), 6) + '   Min ' + fmt(s[0], 4) + '   Max ' + fmt(s[n - 1], 4));
      out.push('');
      out.push('The median ignores how far the extremes lie, so it stays stable when the data are skewed or capped.');
      return out.join('\n');
    },
  });

  add({
    id: 'midrange-calculator',
    name: 'Midrange Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Halfway point between the smallest and largest values, with the range and a mean comparison.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '12, 18, 21, 25, 34' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter a few numbers so a minimum and maximum exist.';
      const s = sortN(vals);
      const n = s.length;
      const lo = s[0];
      const hi = s[n - 1];
      const mid = (lo + hi) / 2;
      const mean = meanOf(vals);
      const med = medianOf(vals);
      const out = [];
      out.push('MIDRANGE');
      out.push('');
      out.push('Count n        : ' + n);
      out.push('Minimum        : ' + fmt(lo, 6));
      out.push('Maximum        : ' + fmt(hi, 6));
      out.push('Range          : ' + fmt(hi - lo, 6));
      out.push('Midrange       : (' + fmt(lo, 6) + ' + ' + fmt(hi, 6) + ') / 2 = ' + fmt(mid, 6));
      out.push('');
      out.push('Comparison');
      out.push('  Mean           : ' + fmt(mean, 6) + '   difference from midrange ' + fmt(mean - mid, 6));
      out.push('  Median         : ' + fmt(med, 6) + '   difference from midrange ' + fmt(med - mid, 6));
      out.push('  Midrange uses only the two extremes, so it moves fast when one value is unusual.');
      out.push('');
      out.push('Midrange as a percentage of the range from zero: ' + pct(safeDiv(mid, hi, 0), 2));
      out.push('Values within 10% of the midrange: ' + vals.filter((x) => Math.abs(x - mid) <= 0.1 * Math.abs(mid || 1)).length + ' of ' + n);
      return out.join('\n');
    },
  });

  add({
    id: 'mode-calculator',
    name: 'Mode Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Most frequent values with a full frequency table, showing ties and multi-modal sets.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '2, 3, 3, 5, 7, 7, 7, 9, 11' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the values as numbers separated by commas.';
      const n = vals.length;
      const counts = new Map();
      vals.forEach((x) => counts.set(x, (counts.get(x) || 0) + 1));
      const rows = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      const top = rows[0][1];
      const modes = rows.filter((r) => r[1] === top).map((r) => r[0]);
      const out = [];
      out.push('MODE');
      out.push('');
      out.push('Count n           : ' + n);
      out.push('Distinct values   : ' + rows.length);
      out.push('Mode              : ' + (top === 1 ? 'none — every value occurs once' : modes.map((x) => fmt(x, 6)).join(', ')));
      out.push('Highest frequency : ' + top + ' time' + (top === 1 ? '' : 's') + '  (' + pct(safeDiv(top, n, 0), 2) + ' of the data)');
      if (modes.length > 1 && top > 1) out.push('This set is multimodal with ' + modes.length + ' tied modes.');
      out.push('');
      out.push('Frequency table');
      out.push('  Value      Count  Share     Chart');
      rows.slice(0, 15).forEach((r) => {
        out.push('  ' + fmt(r[0], 4).padStart(9) + String(r[1]).padStart(7) + '  ' + pct(safeDiv(r[1], n, 0), 1).padStart(6) + '  ' + bar(safeDiv(r[1], top, 0), 20));
      });
      if (rows.length > 15) out.push('  ... ' + (rows.length - 15) + ' more distinct values');
      out.push('');
      out.push('Least frequent value(s): ' + rows.filter((r) => r[1] === rows[rows.length - 1][1]).map((r) => fmt(r[0], 4)).slice(0, 8).join(', '));
      out.push('Mode is useful for categorical or discrete data where an average would be meaningless.');
      return out.join('\n');
    },
  });

  add({
    id: 'normal-distribution-calculator',
    name: 'Normal Distribution Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Z-scores, density and tail or interval probabilities for any normal distribution.',
    fields: [
      { k: 'mu', l: 'Mean', t: 'number', v: '100' },
      { k: 'sigma', l: 'Standard deviation', t: 'number', v: '15' },
      { k: 'x', l: 'Value x', t: 'number', v: '120' },
      { k: 'x2', l: 'Second value (for intervals)', t: 'number', v: '130' },
      { k: 'mode', l: 'Probability to compute', t: 'select', o: ['less than x', 'greater than x', 'between x and second value', 'outside x and second value'], v: 'less than x' },
    ],
    run(v) {
      const mu = num(v.mu, 0);
      const sigma = num(v.sigma, 1);
      const x = num(v.x, 0);
      const x2 = num(v.x2, 0);
      if (!(sigma > 0)) return 'The standard deviation must be greater than 0.';
      const z = (x - mu) / sigma;
      const z2 = (x2 - mu) / sigma;
      const below = ncdf(z);
      const above = 1 - below;
      const a = Math.min(x, x2);
      const b = Math.max(x, x2);
      const between = Math.max(0, ncdf((b - mu) / sigma) - ncdf((a - mu) / sigma));
      const outside = Math.max(0, 1 - between);
      const density = npdf(z) / sigma;
      const mode = String(v.mode || 'less than x');
      let chosen = below;
      let label = 'P(X < ' + fmt(x, 4) + ')';
      if (mode.indexOf('greater') === 0) { chosen = above; label = 'P(X > ' + fmt(x, 4) + ')'; }
      else if (mode.indexOf('between') === 0) { chosen = between; label = 'P(' + fmt(a, 4) + ' < X < ' + fmt(b, 4) + ')'; }
      else if (mode.indexOf('outside') === 0) { chosen = outside; label = 'P(X < ' + fmt(a, 4) + ' or X > ' + fmt(b, 4) + ')'; }
      const out = [];
      out.push('NORMAL DISTRIBUTION  N(mu = ' + fmt(mu, 4) + ', sigma = ' + fmt(sigma, 4) + ')');
      out.push('');
      out.push('Value x        : ' + fmt(x, 4));
      out.push('Z-score        : (' + fmt(x, 4) + ' - ' + fmt(mu, 4) + ') / ' + fmt(sigma, 4) + ' = ' + fmt(z, 5));
      out.push('Density f(x)   : ' + fmt(density, 8));
      out.push('CDF P(X <= x)  : ' + fmt(below, 8) + '   (' + pct(below, 3) + ')');
      out.push('P(X > x)       : ' + fmt(above, 8) + '   (' + pct(above, 3) + ')');
      out.push('');
      out.push('Requested: ' + label + ' = ' + fmt(chosen, 8) + '   (' + pct(chosen, 3) + ')');
      out.push('Odds: 1 in ' + fmt(safeDiv(1, chosen, 0), 3) + ' if this is a tail probability.');
      out.push('');
      out.push('Interval ' + fmt(a, 4) + ' to ' + fmt(b, 4) + ' (z = ' + fmt(z2, 4) + ' for the second value)');
      out.push('  Probability inside  : ' + fmt(between, 8) + '   (' + pct(between, 3) + ')');
      out.push('  Probability outside : ' + fmt(outside, 8) + '   (' + pct(outside, 3) + ')');
      out.push('');
      out.push('Reference points');
      out.push('  mu - 1 sigma : ' + fmt(mu - sigma, 4) + '   (68.27% of data within 1 sigma)');
      out.push('  mu + 1 sigma : ' + fmt(mu + sigma, 4));
      out.push('  mu - 2 sigma : ' + fmt(mu - 2 * sigma, 4) + '   (95.45% within 2 sigma)');
      out.push('  mu + 2 sigma : ' + fmt(mu + 2 * sigma, 4));
      out.push('  5th / 95th percentile : ' + fmt(mu - 1.6449 * sigma, 4) + ' / ' + fmt(mu + 1.6449 * sigma, 4));
      out.push('  Median = mean : ' + fmt(mu, 4));
      out.push('');
      out.push('Percentile of x: ' + fmt(below * 100, 2) + 'th. Z for 0.975 (two-sided 95%) is 1.9600.');
      return out.join('\n');
    },
  });

  add({
    id: 'odds-ratio-calculator',
    name: 'Odds Ratio Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Odds ratio, confidence interval, risk ratio and risk difference from a 2x2 table.',
    fields: [
      { k: 'a', l: 'Exposed with outcome (a)', t: 'number', v: '45' },
      { k: 'b', l: 'Exposed without outcome (b)', t: 'number', v: '155' },
      { k: 'c', l: 'Unexposed with outcome (c)', t: 'number', v: '20' },
      { k: 'd', l: 'Unexposed without outcome (d)', t: 'number', v: '180' },
      { k: 'conf', l: 'Confidence level', t: 'select', o: ['95', '90', '99'], v: '95' },
    ],
    run(v) {
      let a = num(v.a, 0);
      let b = num(v.b, 0);
      let c = num(v.c, 0);
      let d = num(v.d, 0);
      if (a < 0 || b < 0 || c < 0 || d < 0) return 'Cell counts cannot be negative.';
      if (a + b + c + d <= 0) return 'Enter the four cell counts of the 2x2 table.';
      const zero = [a, b, c, d].some((x) => x === 0);
      if (zero) { a += 0.5; b += 0.5; c += 0.5; d += 0.5; }
      const zc = num(v.conf, 95) >= 99 ? 2.5758 : num(v.conf, 95) <= 90 ? 1.6449 : 1.96;
      const or = (a * d) / (b * c);
      const lnOr = Math.log(or);
      const se = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d);
      const lo = Math.exp(lnOr - zc * se);
      const hi = Math.exp(lnOr + zc * se);
      const r1 = a / (a + b);
      const r0 = c / (c + d);
      const rr = r1 / r0;
      const lnRr = Math.log(rr);
      const seRr = Math.sqrt(1 / a - 1 / (a + b) + 1 / c - 1 / (c + d));
      const rd = r1 - r0;
      const out = [];
      out.push('ODDS RATIO  (' + fmt(num(v.conf, 95), 0) + '% confidence)');
      if (zero) out.push('Note: a zero cell was present, so 0.5 was added to every cell (Haldane-Anscombe correction).');
      out.push('');
      out.push('                 Outcome +   Outcome -   Total');
      out.push('  Exposed        ' + fmt(a, 2).padStart(9) + '   ' + fmt(b, 2).padStart(9) + '   ' + fmt(a + b, 2).padStart(7));
      out.push('  Unexposed      ' + fmt(c, 2).padStart(9) + '   ' + fmt(d, 2).padStart(9) + '   ' + fmt(c + d, 2).padStart(7));
      out.push('');
      out.push('Odds exposed    : ' + fmt(a, 3) + ' / ' + fmt(b, 3) + ' = ' + fmt(a / b, 5));
      out.push('Odds unexposed  : ' + fmt(c, 3) + ' / ' + fmt(d, 3) + ' = ' + fmt(c / d, 5));
      out.push('Odds ratio      : ' + fmt(or, 5) + '   (95% CI ' + fmt(lo, 4) + ' to ' + fmt(hi, 4) + ')');
      out.push('ln(OR)          : ' + fmt(lnOr, 5) + '   SE = ' + fmt(se, 5) + '   CI = exp(lnOR +/- ' + fmt(zc, 4) + ' x SE)');
      out.push('');
      out.push('Risk exposed    : ' + fmt(a, 3) + ' / ' + fmt(a + b, 3) + ' = ' + pct(r1, 3));
      out.push('Risk unexposed  : ' + fmt(c, 3) + ' / ' + fmt(c + d, 3) + ' = ' + pct(r0, 3));
      out.push('Risk ratio      : ' + fmt(rr, 5) + '   (95% CI ' + fmt(Math.exp(lnRr - zc * seRr), 4) + ' to ' + fmt(Math.exp(lnRr + zc * seRr), 4) + ')');
      out.push('Risk difference : ' + pct(rd, 3) + '   (number needed to harm ' + (rd !== 0 ? fmt(Math.abs(1 / rd), 3) : 'n/a') + ')');
      out.push('');
      out.push('Reading: an odds ratio of ' + fmt(or, 3) + ' means the exposed group has ' + (or > 1 ? fmt(or, 3) + ' times the odds' : or < 1 ? fmt(1 / or, 3) + ' times lower odds' : 'the same odds') + ' of the outcome.');
      out.push('The interval ' + (lo > 1 || hi < 1 ? 'excludes 1, so the association is statistically significant at this confidence level.' : 'includes 1, so the association is not statistically significant at this confidence level.'));
      return out.join('\n');
    },
  });

  add({
    id: 'outlier-calculator',
    name: 'Outlier Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Flags unusual values using the IQR fences and z-scores, and lists the cleaned data set.',
    fields: [
      { k: 'values', l: 'Data values', t: 'textarea', v: '10, 11, 12, 12, 13, 14, 15, 16, 45' },
      { k: 'method', l: 'Detection rule', t: 'select', o: ['IQR fences (1.5x)', 'IQR fences (3x, extreme only)', 'z-score above 2', 'z-score above 3'], v: 'IQR fences (1.5x)' },
    ],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 4) return 'Enter at least four numbers so quartiles and a spread can be estimated.';
      const s = sortN(vals);
      const q1 = quantSorted(s, 0.25);
      const q3 = quantSorted(s, 0.75);
      const iqr = q3 - q1;
      const m = meanOf(vals);
      const sd = sdS(vals);
      const method = String(v.method || '');
      let lo, hi, rule;
      if (method.indexOf('z-score') === 0) {
        const t = method.indexOf('above 2') > 0 ? 2 : 3;
        lo = m - t * sd;
        hi = m + t * sd;
        rule = '|z| > ' + t + '  (limits ' + fmt(lo, 4) + ' to ' + fmt(hi, 4) + ')';
      } else {
        const mult = method.indexOf('3x') > 0 ? 3 : 1.5;
        lo = q1 - mult * iqr;
        hi = q3 + mult * iqr;
        rule = mult + ' x IQR beyond the quartiles  (limits ' + fmt(lo, 4) + ' to ' + fmt(hi, 4) + ')';
      }
      const flagged = vals.filter((x) => x < lo || x > hi);
      const clean = vals.filter((x) => x >= lo && x <= hi);
      const out = [];
      out.push('OUTLIER DETECTION');
      out.push('');
      out.push('Count n           : ' + vals.length);
      out.push('Mean / s.d.       : ' + fmt(m, 4) + ' / ' + fmt(sd, 4));
      out.push('Q1 / Q3 / IQR     : ' + fmt(q1, 4) + ' / ' + fmt(q3, 4) + ' / ' + fmt(iqr, 4));
      out.push('Rule applied      : ' + rule);
      out.push('');
      out.push('Flagged values    : ' + (flagged.length ? flagged.length + ' -> ' + flagged.map((x) => fmt(x, 4)).join(', ') : 'none'));
      flagged.forEach((x) => {
        const z = safeDiv(x - m, sd, 0);
        out.push('  ' + fmt(x, 4) + '  z = ' + fmt(z, 3) + '  ' + (x > hi ? 'above' : 'below') + ' the limit by ' + fmt(x > hi ? x - hi : lo - x, 4));
      });
      out.push('');
      out.push('All values with z-scores');
      const peak = Math.max.apply(null, vals.map((x) => Math.abs(safeDiv(x - m, sd, 0)))) || 1;
      vals.slice(0, 14).forEach((x) => {
        const z = safeDiv(x - m, sd, 0);
        out.push('  ' + fmt(x, 4).padStart(9) + '  z = ' + fmt(z, 3).padStart(7) + '  ' + bar(Math.abs(z) / peak, 18) + (x < lo || x > hi ? '  <-- flag' : ''));
      });
      if (vals.length > 14) out.push('  ... ' + (vals.length - 14) + ' more values');
      out.push('');
      out.push('Cleaned data (' + clean.length + ' values) : ' + clean.join(', '));
      out.push('Without the flags: mean ' + fmt(meanOf(clean), 4) + ', median ' + fmt(medianOf(clean), 4) + ', s.d. ' + fmt(sdS(clean), 4));
      out.push('');
      out.push('Always check a flagged value against the source data before removing it; outliers may be real and important.');
      return out.join('\n');
    },
  });

  add({
    id: 'p-value-calculator',
    name: 'p-Value Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Turns a z, t, chi-square or F statistic into a p-value for the tail you choose.',
    fields: [
      { k: 'test', l: 'Test statistic type', t: 'select', o: ['z', 't', 'chi-square', 'F'], v: 't' },
      { k: 'stat', l: 'Observed statistic', t: 'number', v: '2.31' },
      { k: 'df1', l: 'Degrees of freedom (numerator for F)', t: 'number', v: '18' },
      { k: 'df2', l: 'Second degrees of freedom (F only)', t: 'number', v: '20' },
      { k: 'tail', l: 'Tail', t: 'select', o: ['two-tailed', 'right tail', 'left tail'], v: 'two-tailed' },
    ],
    run(v) {
      const stat = num(v.stat, 0);
      const df1 = num(v.df1, 1);
      const df2 = num(v.df2, 1);
      const test = String(v.test || 't');
      const tail = String(v.tail || 'two-tailed');
      const out = [];
      let p = 0;
      let detail = '';
      if (test === 'z') {
        const upper = 1 - ncdf(stat);
        const lower = ncdf(stat);
        if (tail === 'two-tailed') { p = 2 * Math.min(upper, lower); detail = '2 x P(Z > |z|)'; }
        else if (tail === 'right tail') { p = upper; detail = 'P(Z > z)'; }
        else { p = lower; detail = 'P(Z < z)'; }
        out.push('Z TEST');
        out.push('  z = ' + fmt(stat, 5) + '   ' + detail + ' = ' + fmt(p, 8));
      } else if (test === 't') {
        if (!(df1 > 0)) return 'Degrees of freedom must be a positive number.';
        const two = tTwoTail(stat, df1);
        if (tail === 'two-tailed') { p = two; detail = '2 x P(T > |t|)'; }
        else if (tail === 'right tail') { p = stat >= 0 ? two / 2 : 1 - two / 2; detail = 'P(T > t)'; }
        else { p = stat <= 0 ? two / 2 : 1 - two / 2; detail = 'P(T < t)'; }
        out.push('T TEST  (df = ' + fmt(df1, 0) + ')');
        out.push('  t = ' + fmt(stat, 5) + '   two-tailed = ' + fmt(two, 8));
        out.push('  ' + detail + ' = ' + fmt(p, 8));
        out.push('  Critical t at 5% two-tailed: ' + fmt(Math.abs(invT(0.975, df1)), 5));
      } else if (test === 'chi-square') {
        if (!(df1 > 0)) return 'Degrees of freedom must be a positive number.';
        const upper = 1 - chi2cdf(stat, df1);
        const lower = chi2cdf(stat, df1);
        p = tail === 'left tail' ? lower : tail === 'two-tailed' ? 2 * Math.min(upper, lower) : upper;
        detail = tail === 'left tail' ? 'P(X2 < stat)' : tail === 'two-tailed' ? '2 x smaller tail' : 'P(X2 > stat)';
        out.push('CHI-SQUARE TEST  (df = ' + fmt(df1, 0) + ')');
        out.push('  statistic = ' + fmt(stat, 5) + '   ' + detail + ' = ' + fmt(p, 8));
        out.push('  CDF at the statistic: ' + fmt(lower, 6));
      } else {
        if (!(df1 > 0) || !(df2 > 0)) return 'Both degrees of freedom must be positive for an F test.';
        if (stat < 0) return 'An F statistic cannot be negative; enter a value of 0 or more.';
        const upper = 1 - fcdf(stat, df1, df2);
        const lower = fcdf(stat, df1, df2);
        p = tail === 'left tail' ? lower : tail === 'two-tailed' ? 2 * Math.min(upper, lower) : upper;
        detail = tail === 'left tail' ? 'P(F < stat)' : tail === 'two-tailed' ? '2 x smaller tail' : 'P(F > stat)';
        out.push('F TEST  (df1 = ' + fmt(df1, 0) + ', df2 = ' + fmt(df2, 0) + ')');
        out.push('  F = ' + fmt(stat, 5) + '   ' + detail + ' = ' + fmt(p, 8));
      }
      p = clamp(p, 0, 1);
      out.unshift('P-VALUE');
      out.splice(1, 0, '');
      out.push('');
      out.push('p-value        : ' + pfmt(p));
      out.push('As a percentage: ' + pct(p, 4));
      out.push('Decision at 5% : ' + (p < 0.05 ? 'significant — reject the null hypothesis' : 'not significant — keep the null hypothesis'));
      out.push('Decision at 1% : ' + (p < 0.01 ? 'significant — reject the null hypothesis' : 'not significant — keep the null hypothesis'));
      out.push('');
      out.push('Interpretation clue: ' + (p < 0.001 ? 'very strong evidence against the null' : p < 0.01 ? 'strong evidence against the null' : p < 0.05 ? 'moderate evidence against the null' : p < 0.1 ? 'weak evidence, treat as a hint only' : 'little or no evidence against the null'));
      return out.join('\n');
    },
  });

  add({
    id: 'pareto-chart-generator',
    name: 'Pareto Chart Generator',
    group: 'Statistics And Data Analysis',
    desc: 'Ranks categories largest first, adds cumulative percentages and marks the 80% cut-off.',
    fields: [
      { k: 'data', l: 'One "label: value" per line', t: 'textarea', v: 'Late delivery: 42\nDamaged item: 27\nWrong item: 15\nMissing part: 9\nBilling error: 5\nOther: 2' },
    ],
    run(v) {
      const items = pairsOf(v.data).filter((p) => p.value >= 0);
      if (items.length < 2) return 'Enter at least two categories as "label: value" lines.';
      const total = arrSum(items.map((p) => p.value));
      if (!(total > 0)) return 'The total of all values is zero, so shares cannot be computed.';
      const sorted = items.slice().sort((a, b) => b.value - a.value);
      let cum = 0;
      const rows = sorted.map((p) => {
        cum += p.value;
        return { label: p.label, value: p.value, cum, share: p.value / total };
      });
      const peak = sorted[0].value;
      const cut = rows.findIndex((r) => r.cum / total >= 0.8);
      const vital = rows.slice(0, cut + 1);
      const out = [];
      out.push('PARETO ANALYSIS  (' + items.length + ' categories, total ' + fmt(total, 3) + ')');
      out.push('');
      out.push('  Rank  Category                 Value   Share    Cum %   Chart');
      rows.forEach((r, i) => {
        out.push('  ' + String(i + 1).padStart(4) + '  ' + r.label.slice(0, 22).padEnd(22) + '  ' + fmt(r.value, 2).padStart(6) + '  ' + pct(r.share, 1).padStart(6) + '  ' + pct(r.cum / total, 1).padStart(6) + '  ' + bar(r.value / peak, 18));
      });
      out.push('');
      out.push('Vital few (reach 80% cumulative)');
      out.push('  ' + vital.map((r) => r.label).join(', '));
      out.push('  ' + vital.length + ' of ' + rows.length + ' categories (' + pct(vital.length / rows.length, 1) + ') account for ' + pct(vital[vital.length - 1].cum / total, 1) + ' of the total.');
      out.push('');
      out.push('The remaining ' + (rows.length - vital.length) + ' categories are the trivial many: ' + pct(1 - vital[vital.length - 1].cum / total, 1) + ' of the total.');
      out.push('Top category share: ' + pct(rows[0].share, 2) + ' (' + fmt(rows[0].value, 2) + ').');
      out.push('Equal shares would be ' + pct(1 / rows.length, 2) + ' each; the top share is ' + fmt(safeDiv(rows[0].share, 1 / rows.length, 0), 2) + 'x that.');
      return out.join('\n');
    },
  });

  add({
    id: 'percentile-calculator',
    name: 'Percentile Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Interpolated percentile value, the rank it occupies and a table of common percentiles.',
    fields: [
      { k: 'values', l: 'Data values', t: 'textarea', v: '15, 20, 35, 40, 50, 55, 60, 75, 80, 90' },
      { k: 'p', l: 'Percentile to find (0-100)', t: 'number', v: '80' },
    ],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the data values separated by commas.';
      const p = clamp(num(v.p, 50), 0, 100);
      const s = sortN(vals);
      const n = s.length;
      const pos = (p / 100) * (n - 1);
      const loI = Math.floor(pos);
      const hiI = Math.min(n - 1, loI + 1);
      const value = s[loI] + (pos - loI) * (s[hiI] - s[loI]);
      const below = vals.filter((x) => x < value).length;
      const equal = vals.filter((x) => x === value).length;
      const nearest = s[clamp(Math.round(pos), 0, n - 1)];
      const out = [];
      out.push('PERCENTILE');
      out.push('');
      out.push('Count n           : ' + n);
      out.push('Sorted values     : ' + s.join(', '));
      out.push('');
      out.push('Requested         : ' + fmt(p, 2) + 'th percentile');
      out.push('Rank position     : ' + fmt(p / 100, 4) + ' x (n - 1) = ' + fmt(pos, 4));
      out.push('Value (interpolated): ' + fmt(value, 6));
      out.push('Nearest-rank value : ' + fmt(nearest, 6));
      out.push('');
      out.push('Meaning: about ' + pct(below / n, 1) + ' of the data lie below ' + fmt(value, 6) + ' (' + below + ' of ' + n + ' values); ' + equal + ' equal it.');
      out.push('There are ' + (n - below - equal) + ' values above it.');
      out.push('');
      out.push('Common percentiles');
      [5, 10, 25, 50, 75, 90, 95].forEach((q) => {
        out.push('  P' + String(q).padStart(2) + '   ' + fmt(quantSorted(s, q / 100), 6));
      });
      out.push('');
      out.push('Range check: the value lies between the minimum ' + fmt(s[0], 6) + ' and maximum ' + fmt(s[n - 1], 6) + '.');
      return out.join('\n');
    },
  });

  add({
    id: 'pie-chart-maker',
    name: '🥧 Pie Chart Maker',
    group: 'Statistics And Data Analysis',
    desc: 'Turns category values into pie shares with angles in degrees and radians.',
    fields: [
      { k: 'data', l: 'One "label: value" per line', t: 'textarea', v: 'Rent: 1200\nFood: 600\nTransport: 300\nSavings: 500\nOther: 400' },
    ],
    run(v) {
      const items = pairsOf(v.data).filter((p) => p.value >= 0);
      if (items.length < 1) return 'Enter categories as "label: value" lines, for example "Rent: 1200".';
      const total = arrSum(items.map((p) => p.value));
      if (!(total > 0)) return 'All values are zero, so there is nothing to divide into slices.';
      const sorted = items.slice().sort((a, b) => b.value - a.value);
      const out = [];
      out.push('PIE CHART DATA  (' + items.length + ' slices, total ' + fmt(total, 3) + ')');
      out.push('');
      out.push('  Slice                Value   Share     Degrees    Radians   Wedge');
      let start = 0;
      sorted.forEach((it) => {
        const frac = it.value / total;
        const deg = frac * 360;
        const rad = (deg * PI) / 180;
        out.push('  ' + it.label.slice(0, 20).padEnd(20) + '  ' + fmt(it.value, 2).padStart(6) + '  ' + pct(frac, 2).padStart(6) + '  ' + fmt(deg, 2).padStart(8) + '  ' + fmt(rad, 4).padStart(8) + '  ' + bar(frac, 18));
        start += deg;
      });
      out.push('');
      out.push('Starting at 0 degrees, each slice begins at the cumulative angle shown:');
      let acc = 0;
      sorted.forEach((it) => {
        const d = (it.value / total) * 360;
        out.push('  ' + it.label.slice(0, 20).padEnd(20) + ' ' + fmt(acc, 1).padStart(7) + ' to ' + fmt(acc + d, 1).padStart(7) + ' deg');
        acc += d;
      });
      const biggest = sorted[0];
      const smallest = sorted[sorted.length - 1];
      out.push('');
      out.push('Largest slice : ' + biggest.label + ' at ' + pct(biggest.value / total, 2) + ' (' + fmt((biggest.value / total) * 360, 1) + ' degrees)');
      out.push('Smallest slice: ' + smallest.label + ' at ' + pct(smallest.value / total, 2) + ' (' + fmt((smallest.value / total) * 360, 1) + ' degrees)');
      if (items.length > 6) out.push('Tip: with ' + items.length + ' slices, group the smaller ones together so the chart stays readable.');
      out.push('Slices should sum to 360 degrees; here they total ' + fmt(acc, 3) + ' degrees.');
      return out.join('\n');
    },
  });

  add({
    id: 'population-standard-deviation-calculator',
    name: 'Population Standard Deviation Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Sigma for a full population using the n divisor, with every squared deviation shown.',
    fields: [{ k: 'values', l: 'Whole population values', t: 'textarea', v: '2, 4, 4, 4, 5, 5, 7, 9' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter at least one value; a population sigma uses every member.';
      const n = vals.length;
      const m = meanOf(vals);
      const sq = vals.map((x) => (x - m) * (x - m));
      const ss = arrSum(sq);
      const variance = ss / n;
      const sigma = Math.sqrt(variance);
      const out = [];
      out.push('POPULATION STANDARD DEVIATION');
      out.push('');
      out.push('Count N        : ' + n);
      out.push('Mean mu        : ' + fmt(m, 6) + '   (sum ' + fmt(arrSum(vals), 4) + ' / N)');
      out.push('Sum of squares : ' + fmt(ss, 6));
      out.push('Variance       : ' + fmt(ss, 6) + ' / ' + n + ' = ' + fmt(variance, 6));
      out.push('Sigma          : sqrt(' + fmt(variance, 6) + ') = ' + fmt(sigma, 6));
      out.push('');
      out.push('  #       x      x - mu     (x - mu)^2');
      vals.slice(0, 14).forEach((x, i) => {
        out.push('  ' + String(i + 1).padStart(2) + '  ' + fmt(x, 4).padStart(8) + '  ' + fmt(x - m, 4).padStart(9) + '  ' + fmt(sq[i], 4).padStart(11));
      });
      if (n > 14) out.push('  ... ' + (n - 14) + ' more rows included in the total');
      out.push('');
      out.push('Related figures');
      out.push('  Coefficient of variation : ' + pct(safeDiv(sigma, m, 0), 2));
      out.push('  Typical range mu +/- 1 sigma: ' + fmt(m - sigma, 4) + ' to ' + fmt(m + sigma, 4));
      out.push('  Values inside that band  : ' + vals.filter((x) => Math.abs(x - m) <= sigma).length + ' of ' + n);
      out.push('  Sample s.d. (n - 1 divisor) would be : ' + fmt(sdS(vals), 6));
      out.push('');
      out.push('Use the population form only when the data are the entire group, not a sample drawn from it.');
      return out.join('\n');
    },
  });

  add({
    id: 'quartile-calculator',
    name: 'Quartile Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Q1, Q2 and Q3 with the five-number summary, IQR and whisker positions.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '6, 7, 15, 36, 39, 40, 41, 42, 43, 47, 49' }],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 4) return 'Enter at least four numbers so quartiles split the data into four parts.';
      const s = sortN(vals);
      const n = s.length;
      const q1 = quantSorted(s, 0.25);
      const q2 = quantSorted(s, 0.5);
      const q3 = quantSorted(s, 0.75);
      const iqr = q3 - q1;
      const lf = q1 - 1.5 * iqr;
      const uf = q3 + 1.5 * iqr;
      const inside = s.filter((x) => x >= lf && x <= uf);
      const out = [];
      out.push('QUARTILES');
      out.push('');
      out.push('Count n        : ' + n);
      out.push('Sorted values  : ' + s.join(', '));
      out.push('');
      out.push('Q1 (25%)       : ' + fmt(q1, 6) + '   position ' + fmt(0.25 * (n - 1), 3) + ' in the sorted list');
      out.push('Q2 (50%)       : ' + fmt(q2, 6) + '   the median');
      out.push('Q3 (75%)       : ' + fmt(q3, 6) + '   position ' + fmt(0.75 * (n - 1), 3));
      out.push('IQR            : ' + fmt(iqr, 6));
      out.push('Interquartile midpoint : ' + fmt((q1 + q3) / 2, 6));
      out.push('');
      out.push('Five-number summary');
      out.push('  Minimum ' + fmt(s[0], 5) + ' | Q1 ' + fmt(q1, 5) + ' | Median ' + fmt(q2, 5) + ' | Q3 ' + fmt(q3, 5) + ' | Maximum ' + fmt(s[n - 1], 5));
      out.push('');
      out.push('Whiskers and fences');
      out.push('  Lower fence (Q1 - 1.5 IQR) : ' + fmt(lf, 4));
      out.push('  Upper fence (Q3 + 1.5 IQR) : ' + fmt(uf, 4));
      out.push('  Whisker ends               : ' + fmt(inside[0], 4) + ' to ' + fmt(inside[inside.length - 1], 4));
      const outl = s.filter((x) => x < lf || x > uf);
      out.push('  Values outside the fences  : ' + (outl.length ? outl.join(', ') : 'none'));
      out.push('');
      out.push('Segment sizes (values strictly between the quartiles)');
      out.push('  Below Q1: ' + s.filter((x) => x < q1).length + '   Q1-Q2: ' + s.filter((x) => x >= q1 && x < q2).length + '   Q2-Q3: ' + s.filter((x) => x >= q2 && x < q3).length + '   Above Q3: ' + s.filter((x) => x >= q3).length);
      out.push('Quartiles use linear interpolation between order statistics, the same rule spreadsheet software uses.');
      return out.join('\n');
    },
  });

  add({
    id: 'quartile-deviation-calculator',
    name: 'Quartile Deviation Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Semi-interquartile range and its coefficient, a spread measure built only on the middle half.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '12, 18, 22, 25, 27, 30, 33, 38, 45, 52' }],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 4) return 'Enter at least four numbers to obtain quartiles.';
      const s = sortN(vals);
      const q1 = quantSorted(s, 0.25);
      const q3 = quantSorted(s, 0.75);
      const qd = (q3 - q1) / 2;
      const coeff = safeDiv(q3 - q1, q3 + q1, 0);
      const med = quantSorted(s, 0.5);
      const out = [];
      out.push('QUARTILE DEVIATION (SEMI-IQR)');
      out.push('');
      out.push('Count n        : ' + s.length);
      out.push('Q1             : ' + fmt(q1, 6));
      out.push('Q3             : ' + fmt(q3, 6));
      out.push('IQR            : ' + fmt(q3 - q1, 6));
      out.push('QD = (Q3 - Q1) / 2 : ' + fmt(qd, 6));
      out.push('Coefficient of QD = (Q3 - Q1) / (Q3 + Q1) : ' + fmt(coeff, 6));
      out.push('');
      out.push('Working: (' + fmt(q3, 4) + ' - ' + fmt(q1, 4) + ') / 2 = ' + fmt(qd, 6));
      out.push('Coefficient as a percentage: ' + pct(coeff, 2));
      out.push('');
      out.push('Context');
      out.push('  Median         : ' + fmt(med, 6));
      out.push('  QD / median    : ' + fmt(safeDiv(qd, med, 0), 6));
      out.push('  Middle 50% span: ' + fmt(q1, 4) + ' to ' + fmt(q3, 4));
      out.push('  Sample s.d.    : ' + fmt(sdS(vals), 4) + '  (s.d. is roughly 1.35 x IQR for normal data, so QD is about 0.74 x s.d. here)');
      out.push('  Ratio QD / s.d.: ' + fmt(safeDiv(qd, sdS(vals), 0), 4));
      out.push('');
      out.push('Because it ignores the top and bottom quarters, QD barely moves when a few extreme values appear.');
      return out.join('\n');
    },
  });

  add({
    id: 'range-calculator',
    name: 'Range Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Spread from the smallest to the largest value, with the midrange and the sorted list.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '14, 9, 22, 31, 18, 25, 11' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the values as numbers separated by commas.';
      const s = sortN(vals);
      const n = s.length;
      const lo = s[0];
      const hi = s[n - 1];
      const out = [];
      out.push('RANGE');
      out.push('');
      out.push('Count n        : ' + n);
      out.push('Sorted values  : ' + s.join(', '));
      out.push('');
      out.push('Minimum        : ' + fmt(lo, 6));
      out.push('Maximum        : ' + fmt(hi, 6));
      out.push('Range = max - min : ' + fmt(hi, 6) + ' - ' + fmt(lo, 6) + ' = ' + fmt(hi - lo, 6));
      out.push('Midrange       : ' + fmt((lo + hi) / 2, 6));
      out.push('');
      out.push('Secondary spread figures');
      out.push('  Mean           : ' + fmt(meanOf(vals), 4));
      out.push('  Median         : ' + fmt(medianOf(vals), 4));
      out.push('  IQR            : ' + fmt(quantSorted(s, 0.75) - quantSorted(s, 0.25), 4));
      out.push('  Sample s.d.    : ' + fmt(sdS(vals), 4));
      out.push('  Range / s.d.   : ' + fmt(safeDiv(hi - lo, sdS(vals), 0), 3) + '  (about 4 for a normal sample)');
      out.push('');
      out.push('The range uses only two values, so it is quick but fragile: a single outlier can double it.');
      return out.join('\n');
    },
  });

  add({
    id: 'root-mean-square-calculator',
    name: 'Root Mean Square Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'RMS of a data set with the mean, squared values and the RMS-to-mean comparison.',
    fields: [{ k: 'values', l: 'Values (signed numbers allowed)', t: 'textarea', v: '3, -4, 12, 5, -2' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the values as numbers separated by commas.';
      const n = vals.length;
      const sq = vals.map((x) => x * x);
      const ss = arrSum(sq);
      const ms = ss / n;
      const rms = Math.sqrt(ms);
      const m = meanOf(vals);
      const out = [];
      out.push('ROOT MEAN SQUARE');
      out.push('');
      out.push('Count n           : ' + n);
      out.push('Sum of squares    : ' + fmt(ss, 6));
      out.push('Mean square       : ' + fmt(ss, 6) + ' / ' + n + ' = ' + fmt(ms, 6));
      out.push('RMS               : sqrt(' + fmt(ms, 6) + ') = ' + fmt(rms, 6));
      out.push('');
      out.push('Squares');
      vals.slice(0, 14).forEach((x, i) => out.push('  x = ' + fmt(x, 4).padStart(9) + '   x^2 = ' + fmt(sq[i], 4).padStart(11)));
      if (n > 14) out.push('  ... ' + (n - 14) + ' more values');
      out.push('');
      out.push('Comparison');
      out.push('  Arithmetic mean : ' + fmt(m, 6));
      out.push('  RMS             : ' + fmt(rms, 6) + '   (always at least |mean|)');
      out.push('  RMS / |mean|    : ' + fmt(safeDiv(rms, Math.abs(m), 0), 4));
      out.push('  Sample s.d.     : ' + fmt(sdS(vals), 6));
      out.push('  RMS^2 - mean^2 = variance : ' + fmt(rms * rms - m * m, 6) + ' vs ' + fmt(varP(vals), 6));
      out.push('');
      out.push('RMS is the natural average for magnitudes that carry a sign, such as alternating current, residuals or vibration.');
      return out.join('\n');
    },
  });

  add({
    id: 'sample-mean-calculator',
    name: 'Sample Mean Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Sample average with its standard error and confidence interval, using the n-1 sample spread.',
    fields: [
      { k: 'values', l: 'Sample values', t: 'textarea', v: '21, 24, 26, 29, 30, 33, 35, 38' },
      { k: 'conf', l: 'Confidence level', t: 'select', o: ['95', '90', '99'], v: '95' },
    ],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the sample values separated by commas.';
      const n = vals.length;
      const m = meanOf(vals);
      const s = sdS(vals);
      const se = n > 1 ? s / Math.sqrt(n) : 0;
      const zc = num(v.conf, 95) >= 99 ? 2.5758 : num(v.conf, 95) <= 90 ? 1.6449 : 1.96;
      const out = [];
      out.push('SAMPLE MEAN');
      out.push('');
      out.push('Count n            : ' + n);
      out.push('Sum                : ' + fmt(arrSum(vals), 6));
      out.push('Sample mean x-bar  : ' + fmt(arrSum(vals), 6) + ' / ' + n + ' = ' + fmt(m, 6));
      out.push('Sample s.d. s      : ' + fmt(s, 6) + ' (n - 1 divisor)');
      out.push('Standard error     : s / sqrt(n) = ' + fmt(s, 6) + ' / ' + fmt(Math.sqrt(n), 4) + ' = ' + fmt(se, 6));
      out.push('');
      out.push(fmt(num(v.conf, 95), 0) + '% confidence interval for the population mean');
      out.push('  ' + fmt(m, 5) + ' +/- ' + fmt(zc, 4) + ' x ' + fmt(se, 5) + ' = ' + fmt(m - zc * se, 5) + ' to ' + fmt(m + zc * se, 5));
      out.push('  Margin of error: ' + fmt(zc * se, 5));
      out.push('');
      out.push('Position of the sample mean');
      out.push('  Min / max      : ' + fmt(Math.min.apply(null, vals), 4) + ' / ' + fmt(Math.max.apply(null, vals), 4));
      out.push('  Median         : ' + fmt(medianOf(vals), 4));
      out.push('  Deviation from the median: ' + fmt(m - medianOf(vals), 4));
      out.push('  Values above the mean: ' + vals.filter((x) => x > m).length + ' of ' + n);
      out.push('');
      out.push('The sample mean estimates the population mean; its uncertainty shrinks with the square root of n, so quadrupling the sample halves the error.');
      return out.join('\n');
    },
  });

  add({
    id: 'sample-size-calculator',
    name: 'Sample Size Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Required sample size for a proportion or a mean, with the finite-population correction.',
    fields: [
      { k: 'mode', l: 'Estimating a', t: 'select', o: ['proportion', 'mean'], v: 'proportion' },
      { k: 'conf', l: 'Confidence level', t: 'select', o: ['95', '90', '99'], v: '95' },
      { k: 'margin', l: 'Margin of error (same units)', t: 'number', v: '0.05' },
      { k: 'p', l: 'Expected proportion', t: 'number', v: '0.5' },
      { k: 'sd', l: 'Population s.d. (mean mode)', t: 'number', v: '15' },
      { k: 'pop', l: 'Population size (0 if unknown)', t: 'number', v: '0' },
    ],
    run(v) {
      const mode = String(v.mode || 'proportion') === 'mean' ? 'mean' : 'proportion';
      const conf = num(v.conf, 95);
      const z = conf >= 99 ? 2.5758 : conf <= 90 ? 1.6449 : 1.96;
      const E = num(v.margin, 0);
      const p = num(v.p, 0.5);
      const sd = num(v.sd, 0);
      const N = num(v.pop, 0);
      if (!(E > 0)) return 'The margin of error must be greater than 0.';
      let n0;
      const out = [];
      out.push('SAMPLE SIZE  (' + fmt(conf, 0) + '% confidence, margin ' + fmt(E, 4) + ')');
      out.push('');
      out.push('Critical value z* : ' + fmt(z, 4));
      if (mode === 'proportion') {
        if (!(p > 0) || p >= 1) return 'The expected proportion must be above 0 and below 1.';
        n0 = (z * z * p * (1 - p)) / (E * E);
        out.push('Formula: n = z^2 x p(1 - p) / E^2');
        out.push('  = ' + fmt(z, 4) + '^2 x ' + fmt(p, 3) + ' x ' + fmt(1 - p, 3) + ' / ' + fmt(E, 4) + '^2');
        out.push('  = ' + fmt(n0, 4));
        out.push('Worst case (p = 0.5) would need ' + fmt((z * z * 0.25) / (E * E), 4) + ' before rounding.');
      } else {
        if (!(sd > 0)) return 'The population standard deviation must be greater than 0 for a mean estimate.';
        n0 = ((z * sd) / E) ** 2;
        out.push('Formula: n = (z x sigma / E)^2');
        out.push('  = (' + fmt(z, 4) + ' x ' + fmt(sd, 4) + ' / ' + fmt(E, 4) + ')^2');
        out.push('  = ' + fmt(n0, 4));
      }
      const n = Math.ceil(n0);
      out.push('');
      out.push('Required sample size : ' + fmt(n, 0));
      if (N > 0) {
        const adj = n0 / (1 + (n0 - 1) / N);
        out.push('');
        out.push('Finite population correction (N = ' + fmt(N, 0) + ')');
        out.push('  n_adj = n / (1 + (n - 1) / N) = ' + fmt(adj, 4));
        out.push('  Final sample size  : ' + fmt(Math.ceil(adj), 0) + '   (that is ' + pct(safeDiv(Math.ceil(adj), N, 0), 2) + ' of the population)');
      } else {
        out.push('No population limit given, so no finite population correction is applied.');
      }
      out.push('');
      out.push('Sensitivity to the margin of error');
      [E * 2, E * 1.5, E, E / 1.5, E / 2].forEach((e) => {
        const nn = mode === 'proportion' ? (z * z * p * (1 - p)) / (e * e) : ((z * sd) / e) ** 2;
        out.push('  margin ' + fmt(e, 4).padStart(8) + ' -> n = ' + fmt(Math.ceil(nn), 0));
      });
      out.push('');
      out.push('Halving the margin of error roughly quadruples the sample size; raising confidence widens z*.');
      return out.join('\n');
    },
  });

  add({
    id: 'sample-standard-deviation-calculator',
    name: 'Sample Standard Deviation Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Standard deviation with the n-1 divisor, shown step by step with the standard error.',
    fields: [{ k: 'values', l: 'Sample values', t: 'textarea', v: '9, 2, 5, 4, 12, 7, 8, 11, 9, 3, 7, 4, 12, 5, 4, 10, 9, 6, 9, 4' }],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 2) return 'A sample standard deviation needs at least two values.';
      const n = vals.length;
      const m = meanOf(vals);
      const sq = vals.map((x) => (x - m) * (x - m));
      const ss = arrSum(sq);
      const variance = ss / (n - 1);
      const s = Math.sqrt(variance);
      const out = [];
      out.push('SAMPLE STANDARD DEVIATION');
      out.push('');
      out.push('Count n            : ' + n);
      out.push('Mean x-bar         : ' + fmt(m, 6));
      out.push('Sum of squares     : ' + fmt(ss, 6));
      out.push('Degrees of freedom : n - 1 = ' + (n - 1));
      out.push('Sample variance s^2: ' + fmt(ss, 6) + ' / ' + (n - 1) + ' = ' + fmt(variance, 6));
      out.push('Sample s.d. s      : sqrt(' + fmt(variance, 6) + ') = ' + fmt(s, 6));
      out.push('');
      out.push('  #       x      x - mean   squared');
      vals.slice(0, 12).forEach((x, i) => {
        out.push('  ' + String(i + 1).padStart(2) + '  ' + fmt(x, 4).padStart(8) + '  ' + fmt(x - m, 4).padStart(9) + '  ' + fmt(sq[i], 4).padStart(9));
      });
      if (n > 12) out.push('  ... ' + (n - 12) + ' more rows included in the sums');
      out.push('');
      out.push('Related figures');
      out.push('  Standard error of the mean : ' + fmt(s / Math.sqrt(n), 6));
      out.push('  Coefficient of variation   : ' + pct(safeDiv(s, m, 0), 2));
      out.push('  Population s.d. (n divisor): ' + fmt(sdP(vals), 6));
      out.push('  One sigma range            : ' + fmt(m - s, 4) + ' to ' + fmt(m + s, 4));
      out.push('  Values inside one sigma    : ' + vals.filter((x) => Math.abs(x - m) <= s).length + ' of ' + n + ' (' + pct(vals.filter((x) => Math.abs(x - m) <= s).length / n, 1) + ')');
      out.push('');
      out.push('n - 1 is used because the sample mean already consumes one degree of freedom; this makes s an unbiased estimate of sigma.');
      return out.join('\n');
    },
  });

  add({
    id: 'scatter-plot-maker',
    name: 'Scatter Plot Maker',
    group: 'Statistics And Data Analysis',
    desc: 'Plots paired x-y data as a text scatter plot and describes the relationship with a correlation.',
    fields: [
      { k: 'x', l: 'X values', t: 'textarea', v: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10' },
      { k: 'y', l: 'Y values (same count)', t: 'textarea', v: '3, 5, 4, 7, 9, 8, 11, 13, 12, 15' },
    ],
    run(v) {
      const xs = numList(v.x);
      const ys = numList(v.y);
      if (xs.length !== ys.length) return 'The x and y lists must have the same count (found ' + xs.length + ' and ' + ys.length + ').';
      const n = xs.length;
      if (n < 2) return 'Enter at least two x-y pairs to draw a scatter plot.';
      const minX = Math.min.apply(null, xs);
      const maxX = Math.max.apply(null, xs);
      const minY = Math.min.apply(null, ys);
      const maxY = Math.max.apply(null, ys);
      const rows = 13;
      const cols = 44;
      const pts = xs.map((x, i) => ({ u: maxX === minX ? 0.5 : (x - minX) / (maxX - minX), v: maxY === minY ? 0.5 : (ys[i] - minY) / (maxY - minY) }));
      const grid = makeGrid(rows, cols, pts);
      const mx = meanOf(xs);
      const my = meanOf(ys);
      let sxy = 0;
      let sxx = 0;
      let syy = 0;
      for (let i = 0; i < n; i++) {
        sxy += (xs[i] - mx) * (ys[i] - my);
        sxx += (xs[i] - mx) * (xs[i] - mx);
        syy += (ys[i] - my) * (ys[i] - my);
      }
      const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
      const b = sxx > 0 ? sxy / sxx : 0;
      const a = my - b * mx;
      const out = [];
      out.push('SCATTER PLOT  (' + n + ' points)');
      out.push('');
      out.push('  y max ' + fmt(maxY, 3));
      grid.split('\n').forEach((ln) => out.push('        |' + ln));
      out.push('        +' + '-'.repeat(cols));
      out.push('         x min ' + fmt(minX, 3) + '  ...  x max ' + fmt(maxX, 3) + '     y min ' + fmt(minY, 3));
      out.push('');
      out.push('Relationship');
      out.push('  Correlation r  : ' + fmt(r, 5) + '  (R^2 = ' + fmt(r * r, 5) + ')');
      out.push('  Strength       : ' + (Math.abs(r) >= 0.8 ? 'strong' : Math.abs(r) >= 0.5 ? 'moderate' : Math.abs(r) >= 0.3 ? 'weak' : 'little or none'));
      out.push('  Direction      : ' + (r > 0 ? 'positive — y rises with x' : r < 0 ? 'negative — y falls as x rises' : 'no linear direction'));
      out.push('  Trend line     : y = ' + fmt(a, 4) + (b >= 0 ? ' + ' : ' - ') + fmt(Math.abs(b), 4) + 'x');
      out.push('');
      out.push('Location of the cloud');
      out.push('  Centroid (x, y) : (' + fmt(mx, 4) + ', ' + fmt(my, 4) + ')');
      out.push('  x spread        : ' + fmt(minX, 3) + ' to ' + fmt(maxX, 3) + '   y spread: ' + fmt(minY, 3) + ' to ' + fmt(maxY, 3));
      out.push('  Quadrant counts around the centroid');
      const q = [0, 0, 0, 0];
      xs.forEach((x, i) => {
        const k = (x >= mx ? 1 : 0) + (ys[i] >= my ? 2 : 0);
        q[k] += 1;
      });
      out.push('    high x / high y: ' + q[3] + '   high x / low y: ' + q[1] + '   low x / high y: ' + q[2] + '   low x / low y: ' + q[0]);
      out.push('');
      out.push('Correlation is not causation: check for a lurking variable before reading this as an effect.');
      return out.join('\n');
    },
  });

  add({
    id: 'shapiro-wilk-test-calculator',
    name: 'Shapiro-Wilk Test Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Normality test using the W statistic with Royston normal-score weights and a normal-approximation p-value.',
    fields: [{ k: 'values', l: 'Sample values (3 to 5000)', t: 'textarea', v: '148, 152, 149, 155, 158, 151, 147, 153, 160, 156' }],
    run(v) {
      const vals = numList(v.values);
      const n = vals.length;
      if (n < 3) return 'The Shapiro-Wilk test needs at least 3 values.';
      if (n > 5000) return 'This calculator handles up to 5000 values; the sample has ' + n + '.';
      const s = sortN(vals);
      const m = meanOf(vals);
      const ss = arrSum(vals.map((x) => (x - m) * (x - m)));
      if (!(ss > 0)) return 'All values are identical, so there is no variation to test.';
      const wts = [];
      for (let i = 1; i <= n; i++) wts.push(invNorm((i - 0.375) / (n + 0.25)));
      const norm = Math.sqrt(arrSum(wts.map((x) => x * x)));
      const a = wts.map((x) => x / norm);
      let num2 = 0;
      for (let i = 0; i < n; i++) num2 += a[i] * s[i];
      const W = clamp((num2 * num2) / ss, 1e-12, 1);
      const lnN = Math.log(n);
      let mu;
      let sigma;
      let y;
      let how;
      if (n >= 12) {
        y = Math.log(Math.max(1e-12, 1 - W));
        mu = -1.5861 - 0.31082 * lnN - 0.083751 * lnN * lnN + 0.0038915 * lnN * lnN * lnN;
        sigma = Math.exp(-0.4803 - 0.082676 * lnN + 0.0030302 * lnN * lnN);
        how = 'Royston large-sample transform (n >= 12)';
      } else {
        const gamma = 0.459 * n - 2.273;
        y = -Math.log(Math.max(1e-12, gamma - Math.log(Math.max(1e-12, 1 - W))));
        mu = 0.544 - 0.39978 * n + 0.025054 * n * n - 0.0006714 * n * n * n;
        sigma = Math.exp(1.3822 - 0.77857 * n + 0.062767 * n * n - 0.0020322 * n * n);
        how = 'Royston small-sample transform (3 <= n <= 11)';
      }
      const z = sigma > 0 ? (y - mu) / sigma : 0;
      const p = clamp(1 - ncdf(z), 0, 1);
      const skew = (() => {
        const sdp = sdP(vals);
        return sdp > 0 ? arrSum(vals.map((x) => Math.pow((x - m) / sdp, 3))) / n : 0;
      })();
      const kurt = (() => {
        const sdp = sdP(vals);
        return sdp > 0 ? arrSum(vals.map((x) => Math.pow((x - m) / sdp, 4))) / n - 3 : 0;
      })();
      const out = [];
      out.push('SHAPIRO-WILK NORMALITY TEST');
      out.push('');
      out.push('Count n           : ' + n);
      out.push('Mean / s.d.       : ' + fmt(m, 5) + ' / ' + fmt(sdS(vals), 5));
      out.push('Sum of squares    : ' + fmt(ss, 5));
      out.push('W statistic       : ' + fmt(W, 5));
      out.push('Transform used    : ' + how);
      out.push('  y = ' + fmt(y, 5) + ', mu = ' + fmt(mu, 5) + ', sigma = ' + fmt(sigma, 5) + ', z = ' + fmt(z, 5));
      out.push('p-value           : ' + pfmt(p));
      out.push('');
      out.push('Decision at 5%    : ' + (p < 0.05 ? 'reject normality — the sample is significantly non-normal' : 'do not reject normality — no significant departure from a normal shape'));
      out.push('Decision at 1%    : ' + (p < 0.01 ? 'reject normality' : 'do not reject normality'));
      out.push('');
      out.push('Shape indicators');
      out.push('  Skewness        : ' + fmt(skew, 4) + '  (' + (Math.abs(skew) < 0.5 ? 'fairly symmetric' : skew > 0 ? 'right tail' : 'left tail') + ')');
      out.push('  Excess kurtosis : ' + fmt(kurt, 4) + '  (' + (Math.abs(kurt) < 1 ? 'close to normal tails' : kurt > 0 ? 'heavier tails than normal' : 'lighter tails than normal') + ')');
      out.push('  Range / s.d.    : ' + fmt(safeDiv(s[n - 1] - s[0], sdS(vals), 0), 3) + '  (about 3 to 4 for normal data of this size)');
      out.push('');
      out.push('W is close to 1 when the sorted data line up with normal scores. With n < 5 the test has very little power, so read the p-value with care.');
      return out.join('\n');
    },
  });

  add({
    id: 'six-sigma-process-capability-calculator',
    name: 'Six Sigma Process Capability Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Cp, Cpk, sigma level, expected defect rate and yield for a process with specification limits.',
    fields: [
      { k: 'usl', l: 'Upper specification limit', t: 'number', v: '10.05' },
      { k: 'lsl', l: 'Lower specification limit', t: 'number', v: '9.95' },
      { k: 'mean', l: 'Process mean', t: 'number', v: '10.0' },
      { k: 'sd', l: 'Process standard deviation', t: 'number', v: '0.012' },
      { k: 'shift', l: 'Long-term shift in sigma (0 or 1.5)', t: 'number', v: '1.5' },
    ],
    run(v) {
      const usl = num(v.usl, 0);
      const lsl = num(v.lsl, 0);
      const m = num(v.mean, 0);
      const sd = num(v.sd, 0);
      const shift = clamp(num(v.shift, 1.5), 0, 3);
      if (!(usl > lsl)) return 'The upper specification limit must be greater than the lower limit.';
      if (!(sd > 0)) return 'The process standard deviation must be greater than 0.';
      const cp = (usl - lsl) / (6 * sd);
      const cpu = (usl - m) / (3 * sd);
      const cpl = (m - lsl) / (3 * sd);
      const cpk = Math.min(cpu, cpl);
      const aboveU = 1 - ncdf((usl - m) / sd);
      const belowL = ncdf((lsl - m) / sd);
      const ppm = (aboveU + belowL) * 1e6;
      const yieldPct = 100 - ppm / 1e4;
      const ltSigma = 3 * cpk + shift;
      const out = [];
      out.push('PROCESS CAPABILITY  (USL ' + fmt(usl, 4) + ', LSL ' + fmt(lsl, 4) + ', mean ' + fmt(m, 4) + ', sigma ' + fmt(sd, 5) + ')');
      out.push('');
      out.push('Tolerance width   : ' + fmt(usl - lsl, 5) + '   Process width (6 sigma): ' + fmt(6 * sd, 5));
      out.push('Cp  = (USL - LSL) / 6 sigma = ' + fmt(cp, 4));
      out.push('Cpu = (USL - mean) / 3 sigma = ' + fmt(cpu, 4));
      out.push('Cpl = (mean - LSL) / 3 sigma = ' + fmt(cpl, 4));
      out.push('Cpk = min(Cpu, Cpl) = ' + fmt(cpk, 4));
      out.push('Centring ratio Cpk / Cp = ' + fmt(safeDiv(cpk, cp, 0), 4) + '   (1.0 means perfectly centred)');
      out.push('');
      out.push('Expected performance');
      out.push('  Above USL        : ' + fmt(aboveU * 100, 6) + '%');
      out.push('  Below LSL        : ' + fmt(belowL * 100, 6) + '%');
      out.push('  Total defects    : ' + fmt(ppm, 3) + ' ppm');
      out.push('  Yield            : ' + fmt(yieldPct, 5) + '%');
      out.push('  Short-term sigma level (3 x Cpk): ' + fmt(3 * cpk, 3));
      out.push('  Long-term sigma level with a ' + fmt(shift, 2) + ' sigma shift: ' + fmt(ltSigma, 3));
      out.push('');
      out.push('Rating: ' + (cpk >= 2 ? 'world class (6 sigma)' : cpk >= 1.67 ? 'excellent' : cpk >= 1.33 ? 'capable' : cpk >= 1 ? 'marginal — barely capable' : 'not capable — output is outside the limits') + '.');
      const limit = cpk < 1 ? 'The process needs centring and variance reduction before it can hold tolerance.' : cpk < 1.33 ? 'Aim for Cpk of at least 1.33 before running at full rate.' : 'The process has margin; monitor drift rather than rework.';
      out.push(limit);
      out.push('');
      out.push('What-if: the Cp values for other sigma levels');
      [1, 1.33, 1.67, 2].forEach((target) => {
        const need = (usl - lsl) / (6 * target);
        out.push('  Cp ' + fmt(target, 2) + ' would need sigma <= ' + fmt(need, 5) + ' (now ' + fmt(sd, 5) + ')');
      });
      return out.join('\n');
    },
  });

  add({
    id: 'spearman-rank-correlation-calculator',
    name: 'Spearman Rank Correlation Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Rank correlation for paired data, handling tied ranks and reporting a significance test.',
    fields: [
      { k: 'x', l: 'X values', t: 'textarea', v: '106, 100, 86, 101, 99, 103, 97, 113' },
      { k: 'y', l: 'Y values (same count)', t: 'textarea', v: '7, 27, 2, 50, 28, 29, 20, 12' },
    ],
    run(v) {
      const xs = numList(v.x);
      const ys = numList(v.y);
      if (xs.length !== ys.length) return 'The x and y lists must have the same count (found ' + xs.length + ' and ' + ys.length + ').';
      const n = xs.length;
      if (n < 3) return 'Enter at least three pairs for a rank correlation.';
      const rx = ranksOf(xs);
      const ry = ranksOf(ys);
      const mx = meanOf(rx);
      const my = meanOf(ry);
      let sxy = 0;
      let sxx = 0;
      let syy = 0;
      let d2 = 0;
      for (let i = 0; i < n; i++) {
        sxy += (rx[i] - mx) * (ry[i] - my);
        sxx += (rx[i] - mx) * (rx[i] - mx);
        syy += (ry[i] - my) * (ry[i] - my);
        d2 += (rx[i] - ry[i]) * (rx[i] - ry[i]);
      }
      const rho = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
      const simple = 1 - (6 * d2) / (n * (n * n - 1));
      const ties = tieCount(rx) + tieCount(ry);
      const tStat = Math.abs(rho) < 1 ? rho * Math.sqrt((n - 2) / (1 - rho * rho)) : 0;
      const p = n > 2 ? tTwoTail(tStat, n - 2) : 1;
      const out = [];
      out.push('SPEARMAN RANK CORRELATION  (n = ' + n + ')');
      out.push('');
      out.push('  #      x      rank x      y      rank y    d    d^2');
      for (let i = 0; i < n && i < 12; i++) {
        const d = rx[i] - ry[i];
        out.push('  ' + String(i + 1).padStart(2) + '  ' + fmt(xs[i], 3).padStart(7) + '  ' + fmt(rx[i], 2).padStart(7) + '  ' + fmt(ys[i], 3).padStart(7) + '  ' + fmt(ry[i], 2).padStart(7) + '  ' + fmt(d, 2).padStart(5) + '  ' + fmt(d * d, 2).padStart(5));
      }
      if (n > 12) out.push('  ... ' + (n - 12) + ' more rows');
      out.push('');
      out.push('Spearman rho      : ' + fmt(rho, 5));
      out.push('Sum of d^2        : ' + fmt(d2, 4));
      out.push('6 x sum(d^2) / (n(n^2 - 1)) shortcut : ' + fmt(simple, 5) + (ties ? '  (differs from rho because tied ranks are present)' : '  (matches rho)'));
      out.push('Tied rank groups  : ' + (ties ? 'present, so rho is computed from ranks directly' : 'none'));
      out.push('');
      out.push('Significance test');
      out.push('  t = rho x sqrt((n - 2) / (1 - rho^2)) = ' + fmt(tStat, 4) + ' on ' + (n - 2) + ' df');
      out.push('  p (two-tailed) : ' + pfmt(p));
      out.push('  Decision at 5% : ' + (p < 0.05 ? 'significant monotonic association' : 'no significant monotonic association'));
      out.push('');
      out.push('Reading: rho = ' + fmt(rho, 3) + ' means a ' + (rho > 0.7 ? 'strong' : rho > 0.4 ? 'moderate' : rho > 0 ? 'weak' : 'reverse') + ' tendency for y to rise with x, measured on ranks so outliers and curved-but-monotone patterns matter less.');
      return out.join('\n');
    },
  });

  add({
    id: 'standard-deviation-calculator',
    name: 'Standard Deviation Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Population and sample standard deviation side by side, with the chosen divisor explained.',
    fields: [
      { k: 'values', l: 'Data values', t: 'textarea', v: '10, 12, 23, 23, 16, 23, 21, 16' },
      { k: 'type', l: 'Data are a', t: 'select', o: ['sample', 'population'], v: 'sample' },
    ],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 2) return 'Enter at least two numbers; a spread needs variation.';
      const n = vals.length;
      const m = meanOf(vals);
      const ss = arrSum(vals.map((x) => (x - m) * (x - m)));
      const isSample = String(v.type || 'sample') !== 'population';
      const variance = isSample ? ss / (n - 1) : ss / n;
      const sd = Math.sqrt(variance);
      const out = [];
      out.push('STANDARD DEVIATION  (' + (isSample ? 'sample, divisor n - 1' : 'population, divisor n') + ')');
      out.push('');
      out.push('Count n           : ' + n);
      out.push('Mean              : ' + fmt(m, 6));
      out.push('Sum of squares    : ' + fmt(ss, 6));
      out.push('Divisor           : ' + (isSample ? n - 1 : n));
      out.push('Variance          : ' + fmt(variance, 6));
      out.push('Standard deviation: ' + fmt(sd, 6));
      out.push('');
      out.push('Result: the typical value sits about ' + fmt(sd, 4) + ' away from the mean of ' + fmt(m, 4) + '.');
      out.push('');
      out.push('Both versions');
      out.push('  Population sigma (n)   : ' + fmt(sdP(vals), 6));
      out.push('  Sample s (n - 1)       : ' + fmt(sdS(vals), 6));
      out.push('  Ratio s / sigma        : ' + fmt(safeDiv(sdS(vals), sdP(vals), 0), 5) + '  (sqrt(n/(n-1)))');
      out.push('');
      out.push('Two thirds of the data usually fall in ' + fmt(m - sd, 4) + ' to ' + fmt(m + sd, 4) + '; here ' + vals.filter((x) => Math.abs(x - m) <= sd).length + ' of ' + n + ' do.');
      out.push('Coefficient of variation: ' + pct(safeDiv(sd, m, 0), 2) + '   Standard error: ' + fmt(safeDiv(sd, Math.sqrt(n), 0), 6));
      return out.join('\n');
    },
  });

  add({
    id: 'standard-error-calculator',
    name: 'Standard Error Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Standard error of the mean from a spread and a sample size, with its confidence interval.',
    fields: [
      { k: 'sd', l: 'Sample standard deviation', t: 'number', v: '12.5' },
      { k: 'n', l: 'Sample size', t: 'number', v: '36' },
      { k: 'mean', l: 'Sample mean', t: 'number', v: '74' },
      { k: 'conf', l: 'Confidence level', t: 'select', o: ['95', '90', '99'], v: '95' },
    ],
    run(v) {
      const sd = num(v.sd, 0);
      const n = Math.round(num(v.n, 0));
      const m = num(v.mean, 0);
      const zc = num(v.conf, 95) >= 99 ? 2.5758 : num(v.conf, 95) <= 90 ? 1.6449 : 1.96;
      if (!(sd >= 0)) return 'The standard deviation cannot be negative.';
      if (!(n > 1)) return 'The sample size must be at least 2 for a standard error.';
      const se = sd / Math.sqrt(n);
      const out = [];
      out.push('STANDARD ERROR OF THE MEAN');
      out.push('');
      out.push('Formula: SE = s / sqrt(n)');
      out.push('  s      = ' + fmt(sd, 5));
      out.push('  sqrt(n)= ' + fmt(Math.sqrt(n), 5) + '   (n = ' + n + ')');
      out.push('  SE     = ' + fmt(se, 6));
      out.push('');
      out.push(fmt(num(v.conf, 95), 0) + '% confidence interval around the mean ' + fmt(m, 5));
      out.push('  Margin of error : ' + fmt(zc, 4) + ' x ' + fmt(se, 5) + ' = ' + fmt(zc * se, 5));
      out.push('  Interval        : ' + fmt(m - zc * se, 5) + ' to ' + fmt(m + zc * se, 5));
      out.push('');
      out.push('Effect of sample size (same s)');
      [n, n * 2, n * 4, n * 9].forEach((nn) => {
        out.push('  n = ' + String(Math.round(nn)).padStart(5) + '  ->  SE = ' + fmt(sd / Math.sqrt(nn), 5) + '   margin = ' + fmt(zc * sd / Math.sqrt(nn), 5));
      });
      out.push('  Halving SE needs 4x the sample: n = ' + fmt(Math.ceil(4 * n), 0));
      out.push('');
      out.push('Sample size needed for a margin of ' + fmt(Math.abs(se), 4) + ' at this confidence: ' + fmt(Math.ceil(Math.pow((zc * sd) / Math.abs(se || 1), 2)), 0));
      out.push('');
      out.push('The standard error describes the spread of the sample mean, not of individual observations.');
      return out.join('\n');
    },
  });

  add({
    id: 'statistics-calculator',
    name: 'Statistics Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'One-screen summary of a data set: centre, spread, quartiles, shape and outlier count.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '4, 8, 15, 16, 23, 42, 15, 8, 9, 11, 15, 19' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the data values separated by commas.';
      const n = vals.length;
      const s = sortN(vals);
      const total = arrSum(vals);
      const m = total / n;
      const med = medSorted(s);
      const mo = modeOf(vals);
      const sdp = sdP(vals);
      const sds = sdS(vals);
      const q1 = quantSorted(s, 0.25);
      const q3 = quantSorted(s, 0.75);
      const iqr = q3 - q1;
      const skew = sdp > 0 ? arrSum(vals.map((x) => Math.pow((x - m) / sdp, 3))) / n : 0;
      const kurt = sdp > 0 ? arrSum(vals.map((x) => Math.pow((x - m) / sdp, 4))) / n - 3 : 0;
      const outl = s.filter((x) => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr);
      const out = [];
      out.push('STATISTICS SUMMARY  (' + n + ' values)');
      out.push('');
      out.push('Count            : ' + n);
      out.push('Sum              : ' + fmt(total, 6));
      out.push('Minimum          : ' + fmt(s[0], 6));
      out.push('Maximum          : ' + fmt(s[n - 1], 6));
      out.push('Range            : ' + fmt(s[n - 1] - s[0], 6));
      out.push('');
      out.push('Centre');
      out.push('  Mean           : ' + fmt(m, 6));
      out.push('  Median         : ' + fmt(med, 6));
      out.push('  Mode           : ' + (mo.all ? 'none (all unique)' : mo.modes.map((x) => fmt(x, 4)).join(', ')));
      out.push('  Midrange       : ' + fmt((s[0] + s[n - 1]) / 2, 6));
      out.push('  Trimmed view   : middle 50% runs from ' + fmt(q1, 4) + ' to ' + fmt(q3, 4));
      out.push('');
      out.push('Spread');
      out.push('  Population s.d.: ' + fmt(sdp, 6) + '   Variance ' + fmt(varP(vals), 6));
      out.push('  Sample s.d.    : ' + fmt(sds, 6) + '   Variance ' + fmt(varS(vals), 6));
      out.push('  IQR            : ' + fmt(iqr, 6));
      out.push('  Mean abs. dev. : ' + fmt(arrSum(vals.map((x) => Math.abs(x - m))) / n, 6));
      out.push('  Std. error     : ' + fmt(safeDiv(sds, Math.sqrt(n), 0), 6));
      out.push('  Coef. of var.  : ' + pct(safeDiv(sds, m, 0), 2));
      out.push('');
      out.push('Quartiles and shape');
      out.push('  Q1 / Q2 / Q3   : ' + fmt(q1, 4) + ' / ' + fmt(med, 4) + ' / ' + fmt(q3, 4));
      out.push('  Skewness       : ' + fmt(skew, 4) + '  (' + (Math.abs(skew) < 0.5 ? 'roughly symmetric' : skew > 0 ? 'right tail' : 'left tail') + ')');
      out.push('  Excess kurtosis: ' + fmt(kurt, 4));
      out.push('  Outliers (1.5 IQR): ' + (outl.length ? outl.join(', ') : 'none'));
      out.push('');
      out.push('Five-number summary: ' + fmt(s[0], 4) + ' | ' + fmt(q1, 4) + ' | ' + fmt(med, 4) + ' | ' + fmt(q3, 4) + ' | ' + fmt(s[n - 1], 4));
      out.push('Sorted values: ' + s.join(', '));
      return out.join('\n');
    },
  });

  add({
    id: 'stem-and-leaf-plot-maker',
    name: 'Stem and Leaf Plot Maker',
    group: 'Statistics And Data Analysis',
    desc: 'Sorted stem and leaf display that keeps every original value, with an automatic leaf unit.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '12, 15, 21, 23, 24, 24, 28, 31, 32, 35, 41, 44' }],
    run(v) {
      const vals = numList(v.values);
      if (!vals.length) return 'Enter the values to split into stems and leaves.';
      const n = vals.length;
      const maxAbs = Math.max.apply(null, vals.map((x) => Math.abs(x)));
      const unit = maxAbs > 100000 ? 1000 : maxAbs > 10000 ? 100 : maxAbs > 1000 ? 10 : 1;
      const rounded = vals.map((x) => Math.round(x / unit));
      const stems = new Map();
      rounded.forEach((r) => {
        const stem = Math.floor(r / 10);
        const leaf = Math.abs(r % 10);
        if (!stems.has(stem)) stems.set(stem, []);
        stems.get(stem).push(leaf);
      });
      const keys = [...stems.keys()].sort((a, b) => a - b);
      const out = [];
      out.push('STEM AND LEAF PLOT');
      out.push('');
      out.push('Count n = ' + n + '   Leaf unit = ' + fmt(unit, 0) + '   (a stem of 1 with leaf 2 means ' + fmt(12 * unit, 0) + ')');
      out.push('');
      const width = Math.max.apply(null, keys.map((k) => String(k).length));
      keys.forEach((k) => {
        const leaves = stems.get(k).slice().sort((a, b) => a - b);
        out.push('  ' + String(k).padStart(width) + ' | ' + leaves.join(' '));
      });
      out.push('');
      out.push('  ' + ' '.repeat(width) + ' + ' + '-'.repeat(24));
      out.push('  ' + ' '.repeat(width) + '   leaves are single digits, sorted within each stem');
      out.push('');
      out.push('Reading the shape');
      out.push('  Stems present  : ' + keys.length + '   Range of stems: ' + keys[0] + ' to ' + keys[keys.length - 1]);
      const counts = keys.map((k) => stems.get(k).length);
      const peak = Math.max.apply(null, counts);
      const peakIdx = counts.indexOf(peak);
      out.push('  Busiest stem   : ' + keys[peakIdx] + ' with ' + peak + ' leaves');
      out.push('  Mean           : ' + fmt(meanOf(vals), 4) + '   Median: ' + fmt(medianOf(vals), 4));
      out.push('  Tallest leaf row: ' + keys.map((k, i) => counts[i]).join(', ') + ' (top to bottom by stem)');
      out.push('');
      out.push('Every original value is still visible, which is what a histogram throws away.');
      return out.join('\n');
    },
  });

  add({
    id: 't-test-calculator',
    name: 't-Test Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'One-sample, paired or two-sample t-test with the t statistic, degrees of freedom, p-value and effect size.',
    fields: [
      { k: 'type', l: 'Test type', t: 'select', o: ['one-sample', 'two-sample (Welch)', 'two-sample (pooled)', 'paired'], v: 'two-sample (Welch)' },
      { k: 'm1', l: 'Mean of group 1 (or difference)', t: 'number', v: '102.5' },
      { k: 's1', l: 'Std. deviation 1', t: 'number', v: '12' },
      { k: 'n1', l: 'Sample size 1', t: 'number', v: '30' },
      { k: 'm2', l: 'Mean of group 2', t: 'number', v: '98.1' },
      { k: 's2', l: 'Std. deviation 2', t: 'number', v: '14' },
      { k: 'n2', l: 'Sample size 2', t: 'number', v: '28' },
      { k: 'mu0', l: 'Null mean (one-sample only)', t: 'number', v: '100' },
    ],
    run(v) {
      const type = String(v.type || 'two-sample (Welch)');
      const m1 = num(v.m1, 0);
      const s1 = num(v.s1, 0);
      const n1 = Math.round(num(v.n1, 0));
      const m2 = num(v.m2, 0);
      const s2 = num(v.s2, 0);
      const n2 = Math.round(num(v.n2, 0));
      const mu0 = num(v.mu0, 0);
      if (!(s1 > 0)) return 'The standard deviation must be greater than 0.';
      if (n1 < 2) return 'Sample size 1 must be at least 2.';
      const out = [];
      let t;
      let df;
      let diff;
      let se;
      if (type.indexOf('one-sample') === 0 || type.indexOf('paired') === 0) {
        diff = m1 - (type.indexOf('paired') === 0 ? 0 : mu0);
        se = s1 / Math.sqrt(n1);
        t = se > 0 ? diff / se : 0;
        df = n1 - 1;
        out.push('T-TEST — ' + (type.indexOf('paired') === 0 ? 'PAIRED DIFFERENCES' : 'ONE SAMPLE'));
        out.push('');
        out.push('  ' + (type.indexOf('paired') === 0 ? 'Mean difference' : 'Sample mean') + ' : ' + fmt(m1, 5));
        out.push('  Null value            : ' + fmt(type.indexOf('paired') === 0 ? 0 : mu0, 5));
        out.push('  Difference            : ' + fmt(diff, 5));
        out.push('  Std. error            : ' + fmt(s1, 5) + ' / sqrt(' + n1 + ') = ' + fmt(se, 5));
      } else {
        if (!(s2 > 0)) return 'The second standard deviation must be greater than 0.';
        if (n2 < 2) return 'Sample size 2 must be at least 2.';
        diff = m1 - m2;
        if (type.indexOf('pooled') > 0) {
          const sp2 = ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2);
          const sp = Math.sqrt(sp2);
          se = sp * Math.sqrt(1 / n1 + 1 / n2);
          df = n1 + n2 - 2;
          out.push('T-TEST — TWO SAMPLES (POOLED VARIANCE)');
          out.push('');
          out.push('  Pooled variance : ' + fmt(sp2, 5) + '   Pooled s.d.: ' + fmt(sp, 5));
        } else {
          const v1 = (s1 * s1) / n1;
          const v2 = (s2 * s2) / n2;
          se = Math.sqrt(v1 + v2);
          df = Math.pow(v1 + v2, 2) / (Math.pow(v1, 2) / (n1 - 1) + Math.pow(v2, 2) / (n2 - 1));
          out.push('T-TEST — TWO SAMPLES (WELCH)');
          out.push('');
          out.push('  Variance component 1 : ' + fmt(v1, 5) + '   component 2: ' + fmt(v2, 5));
        }
        t = se > 0 ? diff / se : 0;
        out.push('  Mean 1 / mean 2      : ' + fmt(m1, 5) + ' / ' + fmt(m2, 5));
        out.push('  Difference           : ' + fmt(diff, 5));
        out.push('  Std. error of diff   : ' + fmt(se, 5));
      }
      const p = tTwoTail(t, df);
      const crit = invT(0.975, df);
      const ciLo = diff - crit * se;
      const ciHi = diff + crit * se;
      const d = type.indexOf('one-sample') === 0 ? safeDiv(Math.abs(diff), s1, 0) : safeDiv(Math.abs(diff), Math.sqrt((s1 * s1 + s2 * s2) / 2), 0);
      out.push('');
      out.push('Results');
      out.push('  t statistic       : ' + fmt(t, 5));
      out.push('  Degrees of freedom: ' + fmt(df, 2));
      out.push('  p (two-tailed)    : ' + pfmt(p));
      out.push('  p (one-tailed)    : ' + pfmt(p / 2));
      out.push('  Critical t (5%)   : +/-' + fmt(crit, 4));
      out.push('  95% CI of the difference : ' + fmt(ciLo, 4) + ' to ' + fmt(ciHi, 4));
      out.push('  Decision at 5%    : ' + (p < 0.05 ? 'reject the null — the difference is statistically significant' : 'fail to reject the null — the difference could be chance'));
      out.push('');
      out.push('Effect size');
      out.push("  Cohen's d         : " + fmt(d, 4) + '  (' + (d >= 0.8 ? 'large' : d >= 0.5 ? 'medium' : d >= 0.2 ? 'small' : 'negligible') + ')');
      out.push('  t^2 / (t^2 + df)  : ' + fmt(safeDiv(t * t, t * t + df, 0), 4) + '  (share of variance explained)');
      out.push('');
      out.push('The t distribution has heavier tails than the normal curve, which matters most for small samples.');
      return out.join('\n');
    },
  });

  add({
    id: 'variance-calculator',
    name: 'Variance Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Population and sample variance with the squared-deviation table and standard deviations.',
    fields: [{ k: 'values', l: 'Data values', t: 'textarea', v: '17, 15, 23, 7, 9, 13' }],
    run(v) {
      const vals = numList(v.values);
      if (vals.length < 2) return 'Enter at least two numbers to measure variance.';
      const n = vals.length;
      const m = meanOf(vals);
      const sq = vals.map((x) => (x - m) * (x - m));
      const ss = arrSum(sq);
      const vp = ss / n;
      const vs = ss / (n - 1);
      const out = [];
      out.push('VARIANCE');
      out.push('');
      out.push('Count n            : ' + n);
      out.push('Mean               : ' + fmt(m, 6));
      out.push('Sum of squares     : ' + fmt(ss, 6));
      out.push('');
      out.push('  #       x      x - mean   (x - mean)^2');
      vals.slice(0, 14).forEach((x, i) => {
        out.push('  ' + String(i + 1).padStart(2) + '  ' + fmt(x, 4).padStart(8) + '  ' + fmt(x - m, 4).padStart(9) + '  ' + fmt(sq[i], 4).padStart(11));
      });
      if (n > 14) out.push('  ... ' + (n - 14) + ' more rows included in the total');
      out.push('');
      out.push('Population variance  sigma^2 = ' + fmt(ss, 6) + ' / ' + n + ' = ' + fmt(vp, 6));
      out.push('Sample variance      s^2     = ' + fmt(ss, 6) + ' / ' + (n - 1) + ' = ' + fmt(vs, 6));
      out.push('Population s.d.      sigma   = ' + fmt(Math.sqrt(vp), 6));
      out.push('Sample s.d.          s       = ' + fmt(Math.sqrt(vs), 6));
      out.push('');
      out.push('Checks');
      out.push('  Sum of signed deviations : ' + fmt(arrSum(vals.map((x) => x - m)), 8));
      out.push('  Alternative formula sum(x^2)/n - mean^2 : ' + fmt(arrSum(vals.map((x) => x * x)) / n - m * m, 6));
      out.push('  Sample / population ratio : ' + fmt(safeDiv(vs, vp, 0), 4) + '  (n / (n - 1))');
      out.push('  Standard error of the mean : ' + fmt(Math.sqrt(vs) / Math.sqrt(n), 6));
      out.push('');
      out.push('Variance is in squared units; take the square root before quoting a spread in the original units.');
      return out.join('\n');
    },
  });

  add({
    id: 'weibull-distribution-calculator',
    name: 'Weibull Distribution Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Density, cumulative probability, reliability and hazard for a Weibull life distribution.',
    fields: [
      { k: 'k', l: 'Shape parameter k', t: 'number', v: '2' },
      { k: 'lambda', l: 'Scale parameter lambda', t: 'number', v: '1000' },
      { k: 'x', l: 'Time or value x', t: 'number', v: '800' },
    ],
    run(v) {
      const k = num(v.k, 0);
      const lam = num(v.lambda, 0);
      const x = num(v.x, 0);
      if (!(k > 0)) return 'The shape parameter k must be greater than 0.';
      if (!(lam > 0)) return 'The scale parameter lambda must be greater than 0.';
      if (x < 0) return 'The Weibull distribution is defined for x of 0 or more.';
      const z = Math.pow(x / lam, k);
      const cdf = 1 - Math.exp(-z);
      const surv = Math.exp(-z);
      const pdf = x === 0 ? (k === 1 ? 1 / lam : 0) : (k / lam) * Math.pow(x / lam, k - 1) * Math.exp(-z);
      const hazard = x === 0 ? (k === 1 ? 1 / lam : 0) : (k / lam) * Math.pow(x / lam, k - 1);
      const mean = lam * gammaFn(1 + 1 / k);
      const varW = lam * lam * (gammaFn(1 + 2 / k) - Math.pow(gammaFn(1 + 1 / k), 2));
      const medW = lam * Math.pow(Math.LN2, 1 / k);
      const mode = k > 1 ? lam * Math.pow((k - 1) / k, 1 / k) : 0;
      const out = [];
      out.push('WEIBULL DISTRIBUTION  (k = ' + fmt(k, 4) + ', lambda = ' + fmt(lam, 4) + ')');
      out.push('');
      out.push('At x = ' + fmt(x, 4));
      out.push('  (x / lambda)^k  : ' + fmt(z, 6));
      out.push('  Density f(x)    : ' + fmt(pdf, 8));
      out.push('  CDF F(x)        : ' + fmt(cdf, 8) + '   (' + pct(cdf, 4) + ' have failed by x)');
      out.push('  Reliability R(x): ' + fmt(surv, 8) + '   (' + pct(surv, 4) + ')');
      out.push('  Hazard h(x)     : ' + fmt(hazard, 8));
      out.push('');
      out.push('Distribution parameters');
      out.push('  Mean            : ' + fmt(mean, 5));
      out.push('  Variance        : ' + fmt(varW, 5) + '   Std. deviation: ' + fmt(Math.sqrt(Math.max(0, varW)), 5));
      out.push('  Median          : ' + fmt(medW, 5));
      out.push('  Mode            : ' + fmt(mode, 5));
      out.push('  B10 life (10% fail): ' + fmt(lam * Math.pow(-Math.log(0.9), 1 / k), 4));
      out.push('  B1 life (1% fail)  : ' + fmt(lam * Math.pow(-Math.log(0.99), 1 / k), 4));
      out.push('');
      out.push('Life curve at chosen points');
      out.push('  x            F(x)        R(x)        f(x)');
      [0.25, 0.5, 1, 1.5, 2].forEach((mult) => {
        const xx = lam * mult;
        const zz = Math.pow(xx / lam, k);
        out.push('  ' + fmt(xx, 2).padStart(10) + '  ' + fmt(1 - Math.exp(-zz), 6).padStart(11) + '  ' + fmt(Math.exp(-zz), 6).padStart(11) + '  ' + fmt((k / lam) * Math.pow(xx / lam, k - 1) * Math.exp(-zz), 6).padStart(11));
      });
      out.push('');
      out.push('Shape note: k < 1 means decreasing hazard (early failures), k = 1 is the exponential distribution with constant hazard, k > 1 means increasing hazard (wear-out).');
      return out.join('\n');
    },
  });

  add({
    id: 'wilcoxon-signed-rank-test-calculator',
    name: 'Wilcoxon Signed-Rank Test Calculator',
    group: 'Statistics And Data Analysis',
    desc: 'Paired non-parametric test on the differences, with positive and negative rank sums and a p-value.',
    fields: [
      { k: 'diff', l: 'Differences after minus before (or paired values as "a, b" per line)', t: 'textarea', v: '4.2, -1.5, 3.8, 2.1, 5.4, -2.2, 3.3, 6.1, 1.7' },
    ],
    run(v) {
      let diffs = numList(v.diff);
      const lines = linesList(v.diff).map((ln) => numList(ln)).filter((a) => a.length === 2);
      if (lines.length >= 2 && lines.length >= diffs.length / 2) {
        diffs = lines.map((p) => p[1] - p[0]);
      }
      if (diffs.length < 3) return 'Enter at least three differences (or three pairs as "before, after" lines).';
      const nonZero = diffs.filter((d) => d !== 0);
      const zeros = diffs.length - nonZero.length;
      if (nonZero.length < 3) return 'After dropping zero differences only ' + nonZero.length + ' remain; at least three are needed.';
      const abs = nonZero.map((d) => Math.abs(d));
      const ranks = ranksOf(abs);
      let wPlus = 0;
      let wMinus = 0;
      nonZero.forEach((d, i) => {
        if (d > 0) wPlus += ranks[i];
        else wMinus += ranks[i];
      });
      const n = nonZero.length;
      const w = Math.min(wPlus, wMinus);
      const mu = (n * (n + 1)) / 4;
      const tieSum = tieCount(ranks);
      const sigma = Math.sqrt((n * (n + 1) * (2 * n + 1)) / 24 - tieSum / 48);
      const z = sigma > 0 ? (w - mu) / sigma : 0;
      const p = 2 * (1 - ncdf(Math.abs(z)));
      const out = [];
      out.push('WILCOXON SIGNED-RANK TEST');
      out.push('');
      out.push('Pairs            : ' + diffs.length + '   zero differences dropped: ' + zeros);
      out.push('Usable n         : ' + n);
      out.push('');
      out.push('  #     diff     |diff|   rank    sign');
      nonZero.slice(0, 14).forEach((d, i) => {
        out.push('  ' + String(i + 1).padStart(2) + '  ' + fmt(d, 3).padStart(7) + '  ' + fmt(abs[i], 3).padStart(7) + '  ' + fmt(ranks[i], 2).padStart(5) + '   ' + (d > 0 ? '+' : '-'));
      });
      if (nonZero.length > 14) out.push('  ... ' + (nonZero.length - 14) + ' more rows');
      out.push('');
      out.push('W+ (sum of positive ranks) : ' + fmt(wPlus, 3));
      out.push('W- (sum of negative ranks) : ' + fmt(wMinus, 3));
      out.push('Check W+ + W- = n(n+1)/2   : ' + fmt(wPlus + wMinus, 3) + ' = ' + fmt((n * (n + 1)) / 2, 3));
      out.push('Test statistic W = min     : ' + fmt(w, 3));
      out.push('');
      out.push('Normal approximation');
      out.push('  Mean of W      : ' + fmt(mu, 4));
      out.push('  Sigma of W     : ' + fmt(sigma, 4) + ' (tie corrected)');
      out.push('  z              : ' + fmt(z, 4));
      out.push('  p (two-tailed) : ' + pfmt(p));
      out.push('  Decision at 5% : ' + (p < 0.05 ? 'reject the null — the median difference is not zero' : 'fail to reject the null — no significant shift detected'));
      out.push('');
      out.push('Effect size r = |z| / sqrt(n) = ' + fmt(safeDiv(Math.abs(z), Math.sqrt(n), 0), 4));
      out.push('Median difference : ' + fmt(medianOf(nonZero), 4) + '   Positive differences: ' + nonZero.filter((d) => d > 0).length + ' of ' + n);
      return out.join('\n');
    },
  });

  /* ========================== Trigonometry ========================== */

  const angleInfo = (val, unit) => {
    const u = String(unit || 'degrees');
    let rad;
    if (u.indexOf('rad') === 0) rad = val;
    else if (u.indexOf('grad') === 0) rad = (val * PI) / 200;
    else rad = (val * PI) / 180;
    return { rad, deg: (rad * 180) / PI, unit: u };
  };
  const normDeg = (d) => ((d % 360) + 360) % 360;
  const quadrantOf = (d) => {
    const a = normDeg(d);
    if (Math.abs(a) < 1e-9 || Math.abs(a - 90) < 1e-9 || Math.abs(a - 180) < 1e-9 || Math.abs(a - 270) < 1e-9) return 'on an axis';
    return a < 90 ? 'I' : a < 180 ? 'II' : a < 270 ? 'III' : 'IV';
  };
  const refAngle = (d) => {
    const a = normDeg(d);
    return a <= 90 ? a : a <= 180 ? 180 - a : a <= 270 ? a - 180 : 360 - a;
  };
  const piForm = (deg) => {
    const r = deg / 180;
    for (let den = 1; den <= 24; den++) {
      const nu = r * den;
      if (Math.abs(nu - Math.round(nu)) < 1e-10) {
        const k = Math.round(nu);
        const head = k === 0 ? '0' : k === 1 ? 'pi' : k === -1 ? '-pi' : k + 'pi';
        return k === 0 ? '0' : head + (den === 1 ? '' : '/' + den);
      }
    }
    return fmt(r, 4) + ' pi';
  };
  const cleanTrig = (x) => (Math.abs(x) < 1e-12 ? 0 : x);

  add({
    id: 'cosine-calculator',
    name: 'Cosine Calculator',
    group: 'Trigonometry Calculators',
    desc: 'Cosine of an angle in degrees, radians or gradians with the reference angle and quadrant.',
    fields: [
      { k: 'angle', l: 'Angle', t: 'number', v: '60' },
      { k: 'unit', l: 'Angle unit', t: 'select', o: ['degrees', 'radians', 'gradians'], v: 'degrees' },
    ],
    run(v) {
      const ang = num(v.angle, 0);
      const info = angleInfo(ang, v.unit);
      const cos = cleanTrig(Math.cos(info.rad));
      const sin = cleanTrig(Math.sin(info.rad));
      const tan = cleanTrig(Math.tan(info.rad));
      const sec = Math.abs(cos) < 1e-12 ? null : 1 / cos;
      const out = [];
      out.push('COSINE');
      out.push('');
      out.push('Angle entered  : ' + fmt(ang, 6) + ' ' + info.unit);
      out.push('In degrees     : ' + fmt(info.deg, 6) + '   (' + piForm(info.deg) + ' radians x pi form)');
      out.push('In radians     : ' + fmt(info.rad, 8));
      out.push('Normalised     : ' + fmt(normDeg(info.deg), 4) + ' degrees');
      out.push('Quadrant       : ' + quadrantOf(info.deg) + '   Reference angle: ' + fmt(refAngle(info.deg), 4) + ' degrees');
      out.push('');
      out.push('cos(' + fmt(ang, 6) + ') = ' + fmt(cos, 8));
      out.push('sec = 1 / cos = ' + (sec === null ? 'not defined (cosine is 0)' : fmt(sec, 8)));
      out.push('');
      out.push('Neighbouring values');
      out.push('  sin = ' + fmt(sin, 8));
      out.push('  tan = ' + (Math.abs(cos) < 1e-12 ? 'not defined (cosine is 0)' : fmt(tan, 8)));
      out.push('  sin^2 + cos^2 = ' + fmt(sin * sin + cos * cos, 8) + '  (always 1)');
      out.push('  cos(2 x angle) = 2cos^2 - 1 = ' + fmt(cleanTrig(2 * cos * cos - 1), 8) + ' vs cos(' + fmt(2 * info.deg, 3) + ') = ' + fmt(cleanTrig(Math.cos(2 * info.rad)), 8));
      out.push('');
      out.push('Range check: the cosine of a real angle always lies between -1 and 1.');
      return out.join('\n');
    },
  });

  add({
    id: 'csc-sec-cot-calculator',
    name: 'Cosecant/Secant/Cotangent Calculator',
    group: 'Trigonometry Calculators',
    desc: 'Reciprocal trigonometric functions with clear warnings where each one is not defined.',
    fields: [
      { k: 'angle', l: 'Angle', t: 'number', v: '45' },
      { k: 'unit', l: 'Angle unit', t: 'select', o: ['degrees', 'radians', 'gradians'], v: 'degrees' },
    ],
    run(v) {
      const ang = num(v.angle, 0);
      const info = angleInfo(ang, v.unit);
      const sin = cleanTrig(Math.sin(info.rad));
      const cos = cleanTrig(Math.cos(info.rad));
      const tan = Math.abs(cos) < 1e-12 ? null : cleanTrig(Math.tan(info.rad));
      const csc = Math.abs(sin) < 1e-12 ? null : 1 / sin;
      const sec = Math.abs(cos) < 1e-12 ? null : 1 / cos;
      const cot = tan === null || Math.abs(sin) < 1e-12 ? null : 1 / tan;
      const out = [];
      out.push('CSC, SEC AND COT');
      out.push('');
      out.push('Angle          : ' + fmt(ang, 6) + ' ' + info.unit + '  =  ' + fmt(info.deg, 6) + ' degrees  (' + fmt(info.rad, 8) + ' rad)');
      out.push('Quadrant       : ' + quadrantOf(info.deg) + '   Reference angle: ' + fmt(refAngle(info.deg), 4) + ' degrees');
      out.push('');
      out.push('  sin = ' + fmt(sin, 8) + '   cos = ' + fmt(cos, 8) + '   tan = ' + (tan === null ? 'not defined' : fmt(tan, 8)));
      out.push('');
      out.push('Reciprocals');
      out.push('  csc = 1 / sin = ' + (csc === null ? 'not defined (sine is 0, angle is a multiple of 180 degrees)' : fmt(csc, 8)));
      out.push('  sec = 1 / cos = ' + (sec === null ? 'not defined (cosine is 0, angle is 90 plus a multiple of 180)' : fmt(sec, 8)));
      out.push('  cot = cos / sin = ' + (cot === null ? 'not defined (sine is 0)' : fmt(cot, 8)));
      out.push('');
      out.push('Identities to check');
      out.push('  csc^2 - cot^2 = ' + (csc !== null && cot !== null ? fmt(csc * csc - cot * cot, 8) + '  (always 1)' : 'not available at this angle'));
      out.push('  sec^2 - tan^2 = ' + (sec !== null && tan !== null ? fmt(sec * sec - tan * tan, 8) + '  (always 1)' : 'not available at this angle'));
      out.push('  sin x csc = ' + (csc !== null ? fmt(sin * csc, 8) : 'not defined'));
      out.push('');
      out.push('Reciprocal functions are not defined exactly where their partner is zero, so always check the angle first.');
      return out.join('\n');
    },
  });

  add({
    id: 'decimal-degrees-to-dms-converter',
    name: 'Decimal Degrees to DMS Converter',
    group: 'Trigonometry Calculators',
    desc: 'Converts decimal degrees into degrees, minutes and seconds, with a coordinate notation option.',
    fields: [
      { k: 'dd', l: 'Decimal degrees', t: 'number', v: '25.3399' },
      { k: 'kind', l: 'Coordinate type', t: 'select', o: ['plain angle', 'latitude', 'longitude'], v: 'latitude' },
    ],
    run(v) {
      const dd = num(v.dd, 0);
      const kind = String(v.kind || 'plain angle');
      if (Math.abs(dd) > 180 && kind !== 'plain angle') return 'Latitude and longitude must be between -180 and 180.';
      const sign = dd < 0 ? -1 : 1;
      const abs = Math.abs(dd);
      const d = Math.floor(abs);
      const minFull = (abs - d) * 60;
      let m = Math.floor(minFull);
      let s = (minFull - m) * 60;
      if (s >= 59.9995) { s = 0; m += 1; }
      const dOut = d + (m >= 60 ? 1 : 0);
      const mOut = m >= 60 ? 0 : m;
      const hemisphere = kind === 'latitude' ? (dd < 0 ? 'S' : 'N') : kind === 'longitude' ? (dd < 0 ? 'W' : 'E') : '';
      const out = [];
      out.push('DECIMAL DEGREES TO DMS');
      out.push('');
      out.push('Input           : ' + fmt(dd, 8) + ' degrees' + (hemisphere ? '  (' + hemisphere + ')' : ''));
      out.push('Sign            : ' + (dd < 0 ? 'negative' : dd === 0 ? 'zero' : 'positive'));
      out.push('');
      out.push('Working');
      out.push('  Whole degrees : floor(' + fmt(abs, 6) + ') = ' + d);
      out.push('  Remainder     : ' + fmt(abs - d, 8) + ' x 60 = ' + fmt(minFull, 6) + ' minutes');
      out.push('  Whole minutes : floor(' + fmt(minFull, 6) + ') = ' + mOut);
      out.push('  Seconds       : ' + fmt(s, 6));
      out.push('');
      out.push('DMS             : ' + (sign < 0 ? '-' : '') + dOut + ' degrees ' + mOut + "' " + fmt(s, 3) + '"');
      out.push('Compact         : ' + (sign < 0 ? '-' : '') + dOut + '\u00B0' + mOut + "'" + fmt(s, 2) + '"' + (hemisphere ? ' ' + hemisphere : ''));
      if (hemisphere) out.push('Coordinate form : ' + fmt(Math.abs(dd), 6) + '\u00B0 ' + hemisphere);
      out.push('');
      out.push('Other forms');
      out.push('  Degrees + decimal minutes : ' + (sign < 0 ? '-' : '') + dOut + ' degrees ' + fmt(minFull, 4) + ' minutes');
      out.push('  Radians         : ' + fmt((dd * PI) / 180, 8));
      out.push('  Gradians        : ' + fmt(dd * (10 / 9), 6));
      out.push('');
      out.push('Back-check: ' + dOut + ' + ' + mOut + '/60 + ' + fmt(s, 4) + '/3600 = ' + fmt((dOut + mOut / 60 + s / 3600) * sign, 8));
      out.push('One second of arc is about 30.9 metres on the ground at the equator.');
      return out.join('\n');
    },
  });

  add({
    id: 'hyperbolic-functions-calculator',
    name: 'Hyperbolic Functions Calculator',
    group: 'Trigonometry Calculators',
    desc: 'sinh, cosh, tanh and their reciprocals for any real value, with the core identity checked.',
    fields: [{ k: 'x', l: 'Value x', t: 'number', v: '1.5' }],
    run(v) {
      const x = num(v.x, 0);
      const ex = Math.exp(x);
      const enx = Math.exp(-x);
      const sinh = (ex - enx) / 2;
      const cosh = (ex + enx) / 2;
      const tanh = Math.abs(ex) > 1e300 ? 1 : sinh / cosh;
      const coth = Math.abs(sinh) < 1e-300 ? null : cosh / sinh;
      const sech = 1 / cosh;
      const csch = Math.abs(sinh) < 1e-300 ? null : 1 / sinh;
      const isBig = Math.abs(x) > 700;
      const out = [];
      out.push('HYPERBOLIC FUNCTIONS  (x = ' + fmt(x, 6) + ')');
      out.push('');
      out.push('  e^x   = ' + fmt(ex, 8));
      out.push('  e^-x  = ' + fmt(enx, 8));
      out.push('');
      out.push('  sinh x = (e^x - e^-x) / 2 = ' + fmt(sinh, 8));
      out.push('  cosh x = (e^x + e^-x) / 2 = ' + fmt(cosh, 8));
      out.push('  tanh x = sinh / cosh      = ' + fmt(tanh, 8));
      out.push('  coth x = cosh / sinh      = ' + (coth === null ? 'not defined (sinh x is 0 at x = 0)' : fmt(coth, 8)));
      out.push('  sech x = 1 / cosh         = ' + fmt(sech, 8));
      out.push('  csch x = 1 / sinh         = ' + (csch === null ? 'not defined (sinh x is 0 at x = 0)' : fmt(csch, 8)));
      out.push('');
      out.push('Identity check: cosh^2 - sinh^2 = ' + fmt(cosh * cosh - sinh * sinh, 10) + '  (exactly 1)');
      out.push('Double angle: sinh(2x) = ' + fmt((Math.exp(2 * x) - Math.exp(-2 * x)) / 2, 8) + '  vs 2 sinh cosh = ' + fmt(2 * sinh * cosh, 8));
      out.push('');
      out.push('Inverses and growth');
      out.push('  arsinh x = ln(x + sqrt(x^2 + 1)) = ' + fmt(Math.asinh(x), 8));
      out.push('  arcosh |x| (|x| >= 1)            = ' + (Math.abs(x) >= 1 ? fmt(Math.acosh(Math.abs(x)), 8) : 'needs |x| >= 1'));
      out.push('  artanh x (|x| < 1)               = ' + (Math.abs(x) < 1 ? fmt(Math.atanh(x), 8) : 'needs |x| < 1'));
      out.push('  cosh grows like e^x / 2, so at x = ' + fmt(x, 3) + ' it is already ' + fmt(cosh, 4) + '.');
      if (isBig) out.push('Note: at this size e^x is close to the largest number JavaScript can hold; results are near overflow.');
      out.push('Series check: sinh x ~ x + x^3/6 + x^5/120 = ' + fmt(x + Math.pow(x, 3) / 6 + Math.pow(x, 5) / 120, 8));
      return out.join('\n');
    },
  });

  add({
    id: 'interactive-unit-circle-visualizer',
    name: 'Interactive Unit Circle Visualizer',
    group: 'Trigonometry Calculators',
    desc: 'Places an angle on the unit circle and reports its coordinates, quadrant and reference angle.',
    fields: [
      { k: 'angle', l: 'Angle', t: 'number', v: '135' },
      { k: 'unit', l: 'Angle unit', t: 'select', o: ['degrees', 'radians'], v: 'degrees' },
    ],
    run(v) {
      const ang = num(v.angle, 0);
      const info = angleInfo(ang, v.unit);
      const cos = cleanTrig(Math.cos(info.rad));
      const sin = cleanTrig(Math.sin(info.rad));
      const tan = Math.abs(cos) < 1e-12 ? null : cleanTrig(Math.tan(info.rad));
      const norm = normDeg(info.deg);
      const points = [];
      for (let i = 0; i <= 144; i++) {
        const a = (i / 144) * TAU;
        points.push({ u: (Math.cos(a) + 1) / 2, v: (Math.sin(a) + 1) / 2, ch: '.' });
      }
      points.push({ u: 0.5, v: 0.5, ch: '+' });
      points.push({ u: (cos + 1) / 2, v: (sin + 1) / 2, ch: 'X' });
      const grid = makeGrid(13, 51, points);
      const out = [];
      out.push('UNIT CIRCLE  (angle ' + fmt(ang, 6) + ' ' + info.unit + ')');
      out.push('');
      grid.split('\n').forEach((ln) => out.push('  ' + ln));
      out.push('  x runs -1 to 1, y runs -1 to 1; + marks the centre, X the point on the circle');
      out.push('');
      out.push('Angle data');
      out.push('  Degrees        : ' + fmt(info.deg, 6) + '   normalised to ' + fmt(norm, 4));
      out.push('  Radians        : ' + fmt(info.rad, 8) + '   as a multiple of pi: ' + piForm(info.deg));
      out.push('  Quadrant       : ' + quadrantOf(info.deg));
      out.push('  Reference angle: ' + fmt(refAngle(info.deg), 4) + ' degrees');
      out.push('  Coterminal     : ' + fmt(norm - 360, 4) + ', ' + fmt(norm, 4) + ', ' + fmt(norm + 360, 4) + ' degrees');
      out.push('');
      out.push('Coordinates on the unit circle');
      out.push('  x = cos = ' + fmt(cos, 8));
      out.push('  y = sin = ' + fmt(sin, 8));
      out.push('  tan = y / x = ' + (tan === null ? 'not defined (x = 0)' : fmt(tan, 8)));
      out.push('  radius = sqrt(x^2 + y^2) = ' + fmt(Math.sqrt(cos * cos + sin * sin), 10) + '  (always 1)');
      out.push('');
      out.push('Nearby landmarks');
      const marks = [[0, 0, 1], [30, 0.5, 0.866], [45, 0.7071, 0.7071], [60, 0.5, 0.866], [90, 0, 1], [180, -1, 0], [270, 0, -1], [360, 1, 0]];
      marks.forEach((mk) => {
        out.push('  ' + String(mk[0]).padStart(3) + ' degrees -> (cos ' + fmt(mk[1], 4) + ', sin ' + fmt(mk[2], 4) + ')');
      });
      out.push('');
      out.push('Sign pattern: quadrant ' + quadrantOf(info.deg) + ' has cos ' + (cos > 0 ? 'positive' : cos < 0 ? 'negative' : 'zero') + ' and sin ' + (sin > 0 ? 'positive' : sin < 0 ? 'negative' : 'zero') + '.');
      return out.join('\n');
    },
  });

  add({
    id: 'law-of-cosines-calculator',
    name: 'Law of Cosines Calculator',
    group: 'Trigonometry Calculators',
    desc: 'Finds the third side from two sides and the included angle, or every angle from three sides.',
    fields: [
      { k: 'mode', l: 'What to solve', t: 'select', o: ['third side from two sides + angle', 'angles from three sides'], v: 'third side from two sides + angle' },
      { k: 'a', l: 'Side a', t: 'number', v: '7' },
      { k: 'b', l: 'Side b', t: 'number', v: '9' },
      { k: 'c', l: 'Side c (0 to compute)', t: 'number', v: '0' },
      { k: 'C', l: 'Angle C opposite c (degrees)', t: 'number', v: '52' },
    ],
    run(v) {
      const mode = String(v.mode || '');
      let a = num(v.a, 0);
      const b = num(v.b, 0);
      let c = num(v.c, 0);
      const C = num(v.C, 0);
      const out = [];
      if (mode.indexOf('angles') === 0) {
        if (!(a > 0 && b > 0 && c > 0)) return 'Enter all three sides greater than 0 to find the angles.';
        if (a + b <= c || a + c <= b || b + c <= a) return 'These sides cannot form a triangle: the two shorter sides must add up to more than the longest.';
        const cosC = (a * a + b * b - c * c) / (2 * a * b);
        const cosA = (b * b + c * c - a * a) / (2 * b * c);
        const cosB = (a * a + c * c - b * b) / (2 * a * c);
        const A = toDeg(Math.acos(clamp(cosA, -1, 1)));
        const B = toDeg(Math.acos(clamp(cosB, -1, 1)));
        const Cc = toDeg(Math.acos(clamp(cosC, -1, 1)));
        const s = (a + b + c) / 2;
        const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
        out.push('LAW OF COSINES — ANGLES FROM THREE SIDES');
        out.push('');
        out.push('Sides          : a = ' + fmt(a, 5) + ', b = ' + fmt(b, 5) + ', c = ' + fmt(c, 5));
        out.push('');
        out.push('cos C = (a^2 + b^2 - c^2) / 2ab = ' + fmt(cosC, 6) + '  ->  C = ' + fmt(Cc, 4) + ' degrees');
        out.push('cos A = (b^2 + c^2 - a^2) / 2bc = ' + fmt(cosA, 6) + '  ->  A = ' + fmt(A, 4) + ' degrees');
        out.push('cos B = (a^2 + c^2 - b^2) / 2ac = ' + fmt(cosB, 6) + '  ->  B = ' + fmt(B, 4) + ' degrees');
        out.push('Sum of angles  : ' + fmt(A + B + Cc, 6) + ' degrees (should be 180)');
        out.push('');
        out.push('Perimeter      : ' + fmt(a + b + c, 6));
        out.push('Area (Heron)   : ' + fmt(area, 6) + '   semi-perimeter ' + fmt(s, 5));
        out.push('Area (sine)    : ' + fmt(0.5 * a * b * Math.sin(toRad(Cc)), 6));
        out.push('Classification : ' + (Math.max(A, B, Cc) > 90 ? 'obtuse' : Math.max(A, B, Cc) > 89.999 ? 'right' : 'acute'));
        return out.join('\n');
      }
      if (!(a > 0 && b > 0)) return 'Enter positive values for the two known sides.';
      if (!(C > 0 && C < 180)) return 'The included angle must be between 0 and 180 degrees.';
      c = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(toRad(C)));
      const cosA = (b * b + c * c - a * a) / (2 * b * c);
      const cosB = (a * a + c * c - b * b) / (2 * a * c);
      const A = toDeg(Math.acos(clamp(cosA, -1, 1)));
      const B = toDeg(Math.acos(clamp(cosB, -1, 1)));
      const area = 0.5 * a * b * Math.sin(toRad(C));
      out.push('LAW OF COSINES — THIRD SIDE');
      out.push('');
      out.push('Sides a = ' + fmt(a, 5) + ', b = ' + fmt(b, 5) + ' with included angle C = ' + fmt(C, 4) + ' degrees');
      out.push('');
      out.push('c^2 = a^2 + b^2 - 2ab cos C');
      out.push('    = ' + fmt(a * a, 4) + ' + ' + fmt(b * b, 4) + ' - ' + fmt(2 * a * b, 4) + ' x ' + fmt(Math.cos(toRad(C)), 6));
      out.push('    = ' + fmt(a * a + b * b - 2 * a * b * Math.cos(toRad(C)), 6));
      out.push('c   = ' + fmt(c, 6));
      out.push('');
      out.push('Remaining angles');
      out.push('  A = ' + fmt(A, 5) + ' degrees   B = ' + fmt(B, 5) + ' degrees   C = ' + fmt(C, 5) + ' degrees');
      out.push('  Check A + B + C = ' + fmt(A + B + C, 6));
      out.push('');
      out.push('Perimeter      : ' + fmt(a + b + c, 6));
      out.push('Area           : 0.5 x a x b x sin C = ' + fmt(area, 6));
      out.push('Classification : ' + (C > 90 ? 'obtuse' : Math.abs(C - 90) < 1e-9 ? 'right' : 'acute') + ' at C');
      return out.join('\n');
    },
  });

  add({
    id: 'law-of-sines-calculator',
    name: 'Law of Sines Calculator',
    group: 'Trigonometry Calculators',
    desc: 'Completes a triangle from an angle-side pair, including the ambiguous SSA warning.',
    fields: [
      { k: 'mode', l: 'What to find', t: 'select', o: ['side b from angle B', 'angle B from side b'], v: 'side b from angle B' },
      { k: 'A', l: 'Angle A (degrees)', t: 'number', v: '40' },
      { k: 'a', l: 'Side a opposite A', t: 'number', v: '8' },
      { k: 'B', l: 'Angle B (degrees)', t: 'number', v: '60' },
      { k: 'b', l: 'Side b opposite B', t: 'number', v: '0' },
    ],
    run(v) {
      const mode = String(v.mode || '');
      const A = num(v.A, 0);
      const a = num(v.a, 0);
      let B = num(v.B, 0);
      let b = num(v.b, 0);
      if (!(A > 0 && A < 180)) return 'Angle A must be between 0 and 180 degrees.';
      if (!(a > 0)) return 'Side a must be greater than 0.';
      const sinA = Math.sin(toRad(A));
      const out = [];
      if (mode.indexOf('side') === 0) {
        if (!(B > 0 && B < 180)) return 'Angle B must be between 0 and 180 degrees.';
        if (A + B >= 180) return 'Angles A and B add to ' + fmt(A + B, 3) + ' degrees, which leaves no room for angle C.';
        b = (a * Math.sin(toRad(B))) / sinA;
        const C = 180 - A - B;
        const c = (a * Math.sin(toRad(C))) / sinA;
        out.push('LAW OF SINES — FIND SIDE b');
        out.push('');
        out.push('a / sin A = b / sin B = c / sin C = ' + fmt(a / sinA, 6) + '  (the common ratio)');
        out.push('');
        out.push('b = a x sin B / sin A');
        out.push('  = ' + fmt(a, 5) + ' x ' + fmt(Math.sin(toRad(B)), 6) + ' / ' + fmt(sinA, 6));
        out.push('  = ' + fmt(b, 6));
        out.push('');
        out.push('Third angle    : C = 180 - ' + fmt(A, 3) + ' - ' + fmt(B, 3) + ' = ' + fmt(C, 4) + ' degrees');
        out.push('Third side     : c = ' + fmt(c, 6));
        out.push('Perimeter      : ' + fmt(a + b + c, 6));
        out.push('Area           : 0.5 x a x b x sin C = ' + fmt(0.5 * a * b * Math.sin(toRad(C)), 6));
        out.push('Classify       : ' + (Math.max(A, B, C) > 90 ? 'obtuse' : 'acute') + ' triangle');
        return out.join('\n');
      }
      if (!(b > 0)) return 'Side b must be greater than 0 to find angle B.';
      const sinB = (b * sinA) / a;
      out.push('LAW OF SINES — FIND ANGLE B (SSA CASE)');
      out.push('');
      out.push('sin B = b x sin A / a');
      out.push('      = ' + fmt(b, 5) + ' x ' + fmt(sinA, 6) + ' / ' + fmt(a, 5) + ' = ' + fmt(sinB, 6));
      if (sinB > 1) {
        out.push('');
        out.push('No triangle exists: sin B would be ' + fmt(sinB, 6) + ', above the maximum of 1.');
        out.push('Side a is too short to reach side b from this angle. Increase a or reduce b.');
        return out.join('\n');
      }
      B = toDeg(Math.asin(sinB));
      const B2 = 180 - B;
      out.push('Principal solution : B1 = ' + fmt(B, 5) + ' degrees');
      out.push('Second solution    : B2 = 180 - B1 = ' + fmt(B2, 5) + ' degrees' + (A + B2 < 180 ? '  (also valid, so the data are ambiguous)' : '  (not valid here because A + B2 >= 180)'));
      [B, B2].forEach((bb, i) => {
        if (A + bb >= 180) return;
        const C = 180 - A - bb;
        const c = (a * Math.sin(toRad(C))) / sinA;
        out.push('');
        out.push('Triangle ' + (i + 1) + ': B = ' + fmt(bb, 4) + ', C = ' + fmt(C, 4) + ' degrees, sides a = ' + fmt(a, 4) + ', b = ' + fmt(b, 4) + ', c = ' + fmt(c, 4));
        out.push('  Area = ' + fmt(0.5 * a * b * Math.sin(toRad(C)), 5) + '   Perimeter = ' + fmt(a + b + c, 5));
      });
      out.push('');
      out.push('SSA is the ambiguous case: with an angle, its opposite side and one more side you can get two different triangles, one, or none.');
      return out.join('\n');
    },
  });

  add({
    id: 'right-triangle-calculator',
    name: 'Right Triangle Calculator',
    group: 'Trigonometry Calculators',
    desc: 'Completes every side, angle, area and perimeter of a right triangle from the parts you know.',
    fields: [
      { k: 'a', l: 'Leg a (opposite angle A)', t: 'number', v: '3' },
      { k: 'b', l: 'Leg b', t: 'number', v: '4' },
      { k: 'c', l: 'Hypotenuse c (0 to compute)', t: 'number', v: '0' },
      { k: 'A', l: 'Angle A in degrees (0 to compute)', t: 'number', v: '0' },
    ],
    run(v) {
      let a = num(v.a, 0);
      let b = num(v.b, 0);
      let c = num(v.c, 0);
      let A = num(v.A, 0);
      if (a < 0 || b < 0 || c < 0 || A < 0) return 'Lengths and angles cannot be negative.';
      if (A >= 90) return 'Angle A must be less than 90 degrees in a right triangle.';
      const out = [];
      let how;
      if (a > 0 && b > 0) { c = Math.hypot(a, b); A = toDeg(Math.atan2(a, b)); how = 'both legs (Pythagoras)'; }
      else if (a > 0 && c > 0) { if (a >= c) return 'The hypotenuse must be longer than each leg.'; b = Math.sqrt(c * c - a * a); A = toDeg(Math.asin(a / c)); how = 'leg a and hypotenuse c'; }
      else if (b > 0 && c > 0) { if (b >= c) return 'The hypotenuse must be longer than each leg.'; a = Math.sqrt(c * c - b * b); A = toDeg(Math.asin(a / c)); how = 'leg b and hypotenuse c'; }
      else if (a > 0 && A > 0) { c = a / Math.sin(toRad(A)); b = a / Math.tan(toRad(A)); how = 'leg a and angle A'; }
      else if (b > 0 && A > 0) { a = b * Math.tan(toRad(A)); c = b / Math.cos(toRad(A)); how = 'leg b and angle A'; }
      else return 'Give at least two parts: both legs, a leg with the hypotenuse, or a side with angle A.';
      const B = 90 - A;
      const area = 0.5 * a * b;
      const per = a + b + c;
      out.push('RIGHT TRIANGLE  (solved from ' + how + ')');
      out.push('');
      out.push('  Leg a (opposite A) : ' + fmt(a, 6));
      out.push('  Leg b (opposite B) : ' + fmt(b, 6));
      out.push('  Hypotenuse c       : ' + fmt(c, 6));
      out.push('  Angle A            : ' + fmt(A, 5) + ' degrees');
      out.push('  Angle B            : ' + fmt(B, 5) + ' degrees');
      out.push('  Angle C            : 90 degrees');
      out.push('');
      out.push('Checks');
      out.push('  Pythagoras a^2 + b^2 = ' + fmt(a * a + b * b, 6) + '   c^2 = ' + fmt(c * c, 6));
      out.push('  sin A = a / c = ' + fmt(a / c, 6) + '   cos A = b / c = ' + fmt(b / c, 6) + '   tan A = a / b = ' + fmt(a / b, 6));
      out.push('  A + B = ' + fmt(A + B, 6) + ' degrees');
      out.push('');
      out.push('Measurements');
      out.push('  Area               : 0.5 x a x b = ' + fmt(area, 6));
      out.push('  Perimeter          : ' + fmt(per, 6));
      out.push('  Altitude to c      : a x b / c = ' + fmt((a * b) / c, 6));
      out.push('  Inradius           : (a + b - c) / 2 = ' + fmt((a + b - c) / 2, 6));
      out.push('  Circumradius       : c / 2 = ' + fmt(c / 2, 6));
      out.push('  Leg a as share of c: ' + pct(a / c, 2) + '   Leg b: ' + pct(b / c, 2));
      out.push('');
      out.push('Special case check: ' + (Math.abs(A - 45) < 1e-9 ? '45-45-90 isosceles right triangle, sides in ratio 1 : 1 : sqrt(2)' : Math.abs(A - 30) < 1e-6 || Math.abs(A - 60) < 1e-6 ? '30-60-90 triangle, sides in ratio 1 : sqrt(3) : 2' : 'no special angle ratio applies'));
      return out.join('\n');
    },
  });

  add({
    id: 'sine-calculator',
    name: 'Sine Calculator',
    group: 'Trigonometry Calculators',
    desc: 'Sine of an angle with radians, quadrant, reference angle and a series cross-check.',
    fields: [
      { k: 'angle', l: 'Angle', t: 'number', v: '30' },
      { k: 'unit', l: 'Angle unit', t: 'select', o: ['degrees', 'radians', 'gradians'], v: 'degrees' },
    ],
    run(v) {
      const ang = num(v.angle, 0);
      const info = angleInfo(ang, v.unit);
      const sin = cleanTrig(Math.sin(info.rad));
      const cos = cleanTrig(Math.cos(info.rad));
      const x = info.rad;
      const series = x - Math.pow(x, 3) / 6 + Math.pow(x, 5) / 120 - Math.pow(x, 7) / 5040;
      const out = [];
      out.push('SINE');
      out.push('');
      out.push('Angle entered  : ' + fmt(ang, 6) + ' ' + info.unit);
      out.push('Degrees        : ' + fmt(info.deg, 6) + '   (' + piForm(info.deg) + ' in pi form)');
      out.push('Radians        : ' + fmt(info.rad, 8));
      out.push('Normalised     : ' + fmt(normDeg(info.deg), 4) + ' degrees   Quadrant: ' + quadrantOf(info.deg));
      out.push('Reference angle: ' + fmt(refAngle(info.deg), 4) + ' degrees');
      out.push('');
      out.push('sin(' + fmt(ang, 6) + ') = ' + fmt(sin, 8));
      out.push('csc = 1 / sin = ' + (Math.abs(sin) < 1e-12 ? 'not defined (sine is 0)' : fmt(1 / sin, 8)));
      out.push('');
      out.push('Neighbouring values');
      out.push('  cos = ' + fmt(cos, 8) + '   tan = ' + (Math.abs(cos) < 1e-12 ? 'not defined' : fmt(cleanTrig(Math.tan(info.rad)), 8)));
      out.push('  sin(180 - angle) = ' + fmt(cleanTrig(Math.sin(PI - info.rad)), 8) + '  (sine is symmetric about 90 degrees)');
      out.push('  sin(-angle) = ' + fmt(cleanTrig(Math.sin(-info.rad)), 8) + '  (odd function)');
      out.push('');
      out.push('Series check: x - x^3/6 + x^5/120 - x^7/5040 = ' + fmt(series, 8) + (Math.abs(info.rad) <= PI ? '  (close to sin for small angles)' : '  (accurate only for small angles)'));
      out.push('Small angle rule: for tiny x, sin x ~ x. Here sin / x = ' + fmt(safeDiv(sin, x, 1), 6) + '.');
      out.push('');
      out.push('Amplitude note: the sine of a real angle never leaves the range -1 to 1.');
      return out.join('\n');
    },
  });

  add({
    id: 'tangent-calculator',
    name: 'Tangent Calculator',
    group: 'Trigonometry Calculators',
    desc: 'Tangent of an angle with the sine and cosine behind it and the nearest vertical asymptote.',
    fields: [
      { k: 'angle', l: 'Angle', t: 'number', v: '45' },
      { k: 'unit', l: 'Angle unit', t: 'select', o: ['degrees', 'radians', 'gradians'], v: 'degrees' },
    ],
    run(v) {
      const ang = num(v.angle, 0);
      const info = angleInfo(ang, v.unit);
      const sin = cleanTrig(Math.sin(info.rad));
      const cos = cleanTrig(Math.cos(info.rad));
      const tan = Math.tan(info.rad);
      const norm = normDeg(info.deg);
      const nearAsym = Math.abs(cos) < 1e-9;
      const distTo90 = Math.min(Math.abs(norm - 90), Math.abs(norm - 270));
      const out = [];
      out.push('TANGENT');
      out.push('');
      out.push('Angle          : ' + fmt(ang, 6) + ' ' + info.unit + '  =  ' + fmt(info.deg, 6) + ' degrees  =  ' + fmt(info.rad, 8) + ' rad');
      out.push('Normalised     : ' + fmt(norm, 4) + ' degrees   Quadrant: ' + quadrantOf(info.deg));
      out.push('Reference angle: ' + fmt(refAngle(info.deg), 4) + ' degrees');
      out.push('');
      out.push('sin = ' + fmt(sin, 8) + '   cos = ' + fmt(cos, 8));
      if (nearAsym) {
        out.push('tan = not defined: cos is 0 at this angle, so the tangent has a vertical asymptote here.');
      } else {
        out.push('tan = sin / cos = ' + fmt(sin, 8) + ' / ' + fmt(cos, 8) + ' = ' + fmt(tan, 8));
      }
      out.push('cot = 1 / tan = ' + (nearAsym || Math.abs(tan) < 1e-12 ? (Math.abs(sin) < 1e-12 ? 'not defined (sine is 0)' : 'not defined (tangent is 0)') : fmt(1 / tan, 8)));
      out.push('sec = 1 / cos = ' + (nearAsym ? 'not defined' : fmt(1 / cos, 8)));
      out.push('');
      out.push('Asymptotes and period');
      out.push('  Distance to the nearest asymptote (90 or 270 degrees): ' + fmt(distTo90, 4) + ' degrees');
      out.push('  Period of tan is 180 degrees; the next repeat is at ' + fmt(norm + 180, 4) + ' degrees.');
      out.push('  tan(angle + 180) = ' + fmt(Math.tan(info.rad + PI), 6) + '  (identical to the value above: the tangent repeats every 180 degrees)');
      out.push('');
      out.push('Right-triangle meaning: opposite / adjacent. With an opposite side of 1, the adjacent side would be ' + (nearAsym || Math.abs(tan) < 1e-12 ? 'not defined' : fmt(1 / tan, 6)) + '.');
      out.push('Near an asymptote the tangent grows without limit, so tiny angle rounding can change the value a lot.');
      return out.join('\n');
    },
  });

  add({
    id: 'trigonometric-function-grapher',
    name: 'Trigonometric Function Grapher',
    group: 'Trigonometry Calculators',
    desc: 'Plots A sin(Bx + C) + D and lists amplitude, period, phase shift, zeros and turning points.',
    fields: [
      { k: 'A', l: 'Amplitude A', t: 'number', v: '3' },
      { k: 'B', l: 'Frequency B (degrees)', t: 'number', v: '2' },
      { k: 'C', l: 'Phase C (degrees)', t: 'number', v: '0' },
      { k: 'D', l: 'Vertical shift D', t: 'number', v: '1' },
      { k: 'from', l: 'Plot from x =', t: 'number', v: '0' },
      { k: 'to', l: 'Plot to x =', t: 'number', v: '360' },
    ],
    run(v) {
      const A = num(v.A, 1);
      const B = num(v.B, 1);
      const C = num(v.C, 0);
      const D = num(v.D, 0);
      const x0 = num(v.from, 0);
      const x1 = num(v.to, 360);
      if (A === 0 && B === 0) return 'With A and B both zero this is the flat line y = ' + fmt(D, 4) + '; choose a non-zero amplitude or frequency.';
      if (B === 0) return 'Frequency B cannot be 0, otherwise the curve is a constant y = ' + fmt(A * Math.sin(toRad(C)) + D, 4) + '.';
      if (x1 <= x0) return 'The end of the plot must be greater than the start.';
      const f = (x) => A * Math.sin(toRad(B * x + C)) + D;
      const period = 360 / Math.abs(B);
      const phase = -C / B;
      const amp = Math.abs(A);
      const yMax = D + amp;
      const yMin = D - amp;
      const samples = [];
      const steps = 119;
      for (let i = 0; i <= steps; i++) samples.push(x0 + ((x1 - x0) * i) / steps);
      const span = yMax - yMin || 1;
      const pts = samples.map((x) => ({ u: (x - x0) / (x1 - x0), v: (f(x) - yMin) / span }));
      const grid = makeGrid(11, 61, pts);
      const zeros = [];
      for (let i = 0; i < samples.length - 1; i++) {
        const y1 = f(samples[i]);
        const y2 = f(samples[i + 1]);
        if (y1 === 0 || y1 * y2 < 0) zeros.push(samples[i] + ((samples[i + 1] - samples[i]) * Math.abs(y1)) / (Math.abs(y1) + Math.abs(y2)));
      }
      const out = [];
      out.push('TRIGONOMETRIC GRAPH  y = ' + fmt(A, 3) + ' sin(' + fmt(B, 3) + 'x + ' + fmt(C, 3) + ') + ' + fmt(D, 3));
      out.push('');
      out.push('  ' + fmt(yMax, 3) + ' |' + grid.split('\n')[0]);
      grid.split('\n').slice(1).forEach((ln, i) => out.push('  ' + (i === 9 ? fmt(yMin, 3) : '').padStart(fmt(yMax, 3).length) + ' |' + ln));
      out.push('  ' + ' '.repeat(fmt(yMax, 3).length) + ' +' + '-'.repeat(61));
      out.push('  x from ' + fmt(x0, 2) + ' to ' + fmt(x1, 2));
      out.push('');
      out.push('Parameters');
      out.push('  Amplitude      : |A| = ' + fmt(amp, 4));
      out.push('  Period         : 360 / |B| = ' + fmt(period, 4) + ' degrees');
      out.push('  Phase shift    : -C / B = ' + fmt(phase, 4) + ' degrees (' + (phase > 0 ? 'right' : phase < 0 ? 'left' : 'none') + ')');
      out.push('  Vertical shift : ' + fmt(D, 4));
      out.push('  Range          : ' + fmt(yMin, 4) + ' to ' + fmt(yMax, 4));
      out.push('  Midline        : y = ' + fmt(D, 4));
      out.push('  Cycles in plot : ' + fmt((x1 - x0) / period, 3));
      out.push('');
      out.push('Sample values');
      const step = (x1 - x0) / 8;
      for (let i = 0; i <= 8; i++) {
        const x = x0 + step * i;
        out.push('  x = ' + fmt(x, 2).padStart(8) + '   y = ' + fmt(f(x), 5));
      }
      out.push('');
      out.push('Zeros in the plotted range: ' + (zeros.length ? zeros.slice(0, 8).map((z) => fmt(z, 2)).join(', ') + (zeros.length > 8 ? ' ...' : '') : 'none'));
      out.push('Maximum ' + fmt(yMax, 4) + ' occurs where sin = 1; minimum ' + fmt(yMin, 4) + ' where sin = -1.');
      return out.join('\n');
    },
  });

  add({
    id: 'trigonometric-identities-calculator',
    name: 'Trigonometric Identities Calculator',
    group: 'Trigonometry Calculators',
    desc: 'Checks the main trigonometric identities numerically at a chosen angle.',
    fields: [
      { k: 'angle', l: 'Angle', t: 'number', v: '35' },
      { k: 'unit', l: 'Angle unit', t: 'select', o: ['degrees', 'radians'], v: 'degrees' },
    ],
    run(v) {
      const ang = num(v.angle, 0);
      const info = angleInfo(ang, v.unit);
      const th = info.rad;
      const s = Math.sin(th);
      const c = Math.cos(th);
      const t = Math.abs(c) < 1e-12 ? null : Math.tan(th);
      const rows = [
        ['sin^2 + cos^2 = 1', s * s + c * c, 1],
        ['1 + tan^2 = sec^2', t === null ? null : 1 + t * t, Math.abs(c) < 1e-12 ? null : 1 / (c * c)],
        ['sin(2x) = 2 sin cos', Math.sin(2 * th), 2 * s * c],
        ['cos(2x) = cos^2 - sin^2', Math.cos(2 * th), c * c - s * s],
        ['cos(2x) = 2cos^2 - 1', Math.cos(2 * th), 2 * c * c - 1],
        ['tan(2x) = 2t / (1 - t^2)', t === null || Math.abs(1 - t * t) < 1e-12 ? null : Math.tan(2 * th), t === null || Math.abs(1 - t * t) < 1e-12 ? null : (2 * t) / (1 - t * t)],
        ['sin(x/2) = sqrt((1 - cos)/2)', Math.sin(th / 2), Math.sqrt(Math.max(0, (1 - c) / 2))],
        ['cos(x/2) = sqrt((1 + cos)/2)', Math.cos(th / 2), Math.sqrt(Math.max(0, (1 + c) / 2))],
        ['sin(x + 90) = cos x', Math.sin(th + PI / 2), c],
        ['cos(180 - x) = -cos x', Math.cos(PI - th), -c],
        ['sin(x)cos(y) rule at y = x: sin2x/2', s * c, Math.sin(2 * th) / 2],
      ];
      const out = [];
      out.push('TRIGONOMETRIC IDENTITIES  (angle ' + fmt(ang, 5) + (info.unit.indexOf('deg') === 0 ? ' degrees' : ' ' + info.unit + ' = ' + fmt(info.deg, 5) + ' degrees') + ')');
      out.push('');
      out.push('  sin = ' + fmt(s, 8) + '   cos = ' + fmt(c, 8) + '   tan = ' + (t === null ? 'not defined' : fmt(t, 8)));
      out.push('  Quadrant: ' + quadrantOf(info.deg) + '   Reference angle: ' + fmt(refAngle(info.deg), 4) + ' degrees');
      out.push('');
      out.push('  Identity                              Left side     Right side    Difference');
      rows.forEach((r) => {
        const left = r[1];
        const right = r[2];
        const diff = left === null || right === null ? null : Math.abs(left - right);
        out.push('  ' + r[0].padEnd(36) + (left === null ? 'not defined' : fmt(left, 6)).padStart(12) + (right === null ? 'not defined' : fmt(right, 6)).padStart(13) + (diff === null ? 'n/a' : fmt(diff, 8)).padStart(14));
      });
      out.push('');
      out.push('Every difference above should be 0 up to rounding, which confirms the identities at this angle rather than proving them.');
      out.push('');
      out.push('Exact values at notable angles');
      [[0, 0, 1], [30, 0.5, 0.866025], [45, 0.707107, 0.707107], [60, 0.866025, 0.5], [90, 1, 0]].forEach((mk) => {
        out.push('  ' + String(mk[0]).padStart(3) + ' deg: sin = ' + fmt(mk[1], 6) + ', cos = ' + fmt(mk[2], 6));
      });
      out.push('');
      out.push('Sum and difference rules');
      out.push('  sin(a + b) = sin a cos b + cos a sin b');
      out.push('  With a = ' + fmt(info.deg, 3) + ' and b = 30: sin = ' + fmt(s * Math.cos(toRad(30)) + c * Math.sin(toRad(30)), 6) + ' vs sin(' + fmt(info.deg + 30, 3) + ' deg) = ' + fmt(Math.sin(th + toRad(30)), 6));
      return out.join('\n');
    },
  });

  /* ============================= Volume ============================= */

  add({
    id: 'pool-volume-calculator',
    name: 'Pool Volume Calculator',
    group: 'Volume Calculators',
    desc: 'Water capacity of a rectangular, round or oval pool, including sloped floors and turnover time.',
    fields: [
      { k: 'shape', l: 'Pool shape', t: 'select', o: ['rectangular', 'round', 'oval'], v: 'rectangular' },
      { k: 'length', l: 'Length', t: 'number', v: '8' },
      { k: 'width', l: 'Width or diameter', t: 'number', v: '4' },
      { k: 'shallow', l: 'Shallow end depth', t: 'number', v: '1.2' },
      { k: 'deep', l: 'Deep end depth (same as shallow for flat)', t: 'number', v: '2' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['m', 'ft'], v: 'm' },
      { k: 'flow', l: 'Pump flow (litres per minute)', t: 'number', v: '150' },
    ],
    run(v) {
      const shape = String(v.shape || 'rectangular');
      const L = num(v.length, 0);
      const W = num(v.width, 0);
      const s1 = num(v.shallow, 0);
      const s2 = num(v.deep, s1);
      const isFt = String(v.unit || 'm') === 'ft';
      const flow = num(v.flow, 0);
      if (!(L > 0) || !(W > 0)) return 'Enter positive pool length and width (or diameter).';
      if (!(s1 > 0) || !(s2 > 0)) return 'Depths must be greater than 0.';
      const avgD = (s1 + s2) / 2;
      const toM = isFt ? 0.3048 : 1;
      const Lm = L * toM;
      const Wm = W * toM;
      const dm = avgD * toM;
      let volM3;
      let areaM2;
      if (shape === 'round') { areaM2 = PI * Math.pow(Wm / 2, 2); volM3 = areaM2 * dm; }
      else if (shape === 'oval') { areaM2 = PI * (Lm / 2) * (Wm / 2); volM3 = areaM2 * dm; }
      else { areaM2 = Lm * Wm; volM3 = areaM2 * dm; }
      const litres = volM3 * 1000;
      const gallons = litres * 0.264172;
      const ft3 = volM3 * 35.3147;
      const out = [];
      out.push('POOL VOLUME  (' + shape + ' pool)');
      out.push('');
      out.push('Dimensions     : length ' + fmt(L, 3) + ', width/diameter ' + fmt(W, 3) + ' ' + (isFt ? 'ft' : 'm'));
      out.push('Depths         : ' + fmt(s1, 3) + ' to ' + fmt(s2, 3) + '   average ' + fmt(avgD, 3) + ' ' + (isFt ? 'ft' : 'm'));
      out.push('Surface area   : ' + fmt(areaM2, 4) + ' m^2   (' + fmt(areaM2 * 10.7639, 2) + ' sq ft)');
      out.push('');
      out.push('Volume         : ' + fmt(volM3, 4) + ' m^3   (' + fmt(ft3, 2) + ' cubic feet)');
      out.push('Water needed   : ' + fmt(litres, 3) + ' litres');
      out.push('               : ' + fmt(gallons, 3) + ' US gallons');
      out.push('               : ' + fmt(litres / 4.54609, 3) + ' imperial gallons');
      out.push('');
      if (shape === 'rectangular') out.push('Working: length x width x average depth = ' + fmt(Lm, 4) + ' x ' + fmt(Wm, 4) + ' x ' + fmt(dm, 4) + ' = ' + fmt(volM3, 4) + ' m^3');
      else if (shape === 'round') out.push('Working: pi x (diameter/2)^2 x average depth = 3.14159 x ' + fmt(Wm / 2, 4) + '^2 x ' + fmt(dm, 4) + ' = ' + fmt(volM3, 4) + ' m^3');
      else out.push('Working: pi x (length/2) x (width/2) x average depth = 3.14159 x ' + fmt(Lm / 2, 4) + ' x ' + fmt(Wm / 2, 4) + ' x ' + fmt(dm, 4) + ' = ' + fmt(volM3, 4) + ' m^3');
      out.push('');
      if (flow > 0) {
        const hours = litres / (flow * 60);
        out.push('Turnover at ' + fmt(flow, 2) + ' L/min: ' + fmt(hours, 3) + ' hours for one full cycle.');
        out.push('Aim for one or two turnovers a day; that means roughly ' + fmt((litres / 12) / 60, 1) + ' L/min for a 12-hour turnover.');
      } else {
        out.push('Enter a pump flow to see the turnover time.');
      }
      out.push('');
      out.push('Heating rule of thumb: about ' + fmt(litres * 0.00116, 2) + ' kWh to raise the whole pool by 1 degree C.');
      out.push('Shock dose guide: about ' + fmt((litres * 10) / 1000, 1) + ' g of chlorine to lift free chlorine by 10 mg/L (check your product label for strength).');
      return out.join('\n');
    },
  });

  add({
    id: 'volume-calculator',
    name: 'Volume Calculator',
    group: 'Volume Calculators',
    desc: 'Volume and surface area for the main solids from one set of dimensions.',
    fields: [
      { k: 'shape', l: 'Solid', t: 'select', o: ['cube', 'rectangular prism', 'sphere', 'cylinder', 'cone', 'pyramid', 'torus', 'capsule', 'ellipsoid', 'hemisphere'], v: 'cylinder' },
      { k: 'a', l: 'Dimension a (side / radius / length)', t: 'number', v: '5' },
      { k: 'b', l: 'Dimension b (width / radius 2)', t: 'number', v: '3' },
      { k: 'c', l: 'Dimension c (height)', t: 'number', v: '10' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['cm', 'm', 'in', 'ft'], v: 'cm' },
    ],
    run(v) {
      const shape = String(v.shape || 'cylinder');
      const a = num(v.a, 0);
      const b = num(v.b, 0);
      const c = num(v.c, 0);
      if (!(a > 0)) return 'Dimension a must be greater than 0.';
      if (['rectangular prism', 'ellipsoid', 'capsule'].indexOf(shape) >= 0 && !(b > 0)) return 'This solid also needs a positive dimension b.';
      let vol = 0;
      let sa = 0;
      let formula = '';
      if (shape === 'cube') { vol = Math.pow(a, 3); sa = 6 * a * a; formula = 'V = a^3, A = 6a^2'; }
      else if (shape === 'rectangular prism') { if (!(c > 0)) return 'A prism also needs a height c.'; vol = a * b * c; sa = 2 * (a * b + b * c + a * c); formula = 'V = a x b x c'; }
      else if (shape === 'sphere') { vol = (4 / 3) * PI * Math.pow(a, 3); sa = 4 * PI * a * a; formula = 'V = 4/3 pi r^3, A = 4 pi r^2'; }
      else if (shape === 'cylinder') { if (!(c > 0)) return 'A cylinder needs a height c.'; vol = PI * a * a * c; sa = 2 * PI * a * (a + c); formula = 'V = pi r^2 h'; }
      else if (shape === 'cone') { if (!(c > 0)) return 'A cone needs a height c.'; const l = Math.hypot(a, c); vol = (PI * a * a * c) / 3; sa = PI * a * (a + l); formula = 'V = pi r^2 h / 3, slant = sqrt(r^2 + h^2)'; }
      else if (shape === 'pyramid') { if (!(c > 0)) return 'A pyramid needs a height c.'; vol = (a * b * c) / 3; sa = a * b + a * Math.hypot(c, b / 2) + b * Math.hypot(c, a / 2); formula = 'V = base area x height / 3'; }
      else if (shape === 'torus') { if (!(b > 0)) return 'A torus needs a positive tube radius b.'; vol = 2 * PI * PI * a * b * b; sa = 4 * PI * PI * a * b; formula = 'V = 2 pi^2 R r^2'; }
      else if (shape === 'capsule') { vol = PI * a * a * c + (4 / 3) * PI * Math.pow(a, 3); sa = 2 * PI * a * c + 4 * PI * a * a; formula = 'V = pi r^2 h + 4/3 pi r^3'; }
      else if (shape === 'ellipsoid') { vol = (4 / 3) * PI * a * b * c; sa = 4 * PI * Math.pow((Math.pow(a * b, 1.6075) + Math.pow(a * c, 1.6075) + Math.pow(b * c, 1.6075)) / 3, 1 / 1.6075); formula = 'V = 4/3 pi a b c'; }
      else { vol = (2 / 3) * PI * Math.pow(a, 3); sa = 3 * PI * a * a; formula = 'V = 2/3 pi r^3, A = 3 pi r^2'; }
      const out = [];
      out.push('VOLUME CALCULATOR — ' + shape.toUpperCase());
      out.push('');
      out.push('Formula        : ' + formula);
      out.push('Dimensions     : a = ' + fmt(a, 4) + ', b = ' + fmt(b, 4) + ', c = ' + fmt(c, 4) + ' (' + volUnit(v.unit).label + ')');
      out.push('');
      out.push('Volume         : ' + fmt(vol, 6) + ' cubic ' + volUnit(v.unit).label);
      out.push('Surface area   : ' + fmt(sa, 6) + ' square ' + volUnit(v.unit).label);
      out.push('Surface / volume ratio : ' + fmt(safeDiv(sa, vol, 0), 4) + ' per unit length');
      out.push('');
      out.push(volReport(vol, v.unit));
      out.push('');
      out.push('Scaling: doubling every dimension multiplies the volume by 8 and the surface area by 4.');
      return out.join('\n');
    },
  });

  add({
    id: 'volume-of-a-cone-calculator',
    name: 'Volume of a Cone Calculator',
    group: 'Volume Calculators',
    desc: 'Cone volume, slant height and surface areas from a radius and height.',
    fields: [
      { k: 'r', l: 'Base radius', t: 'number', v: '4' },
      { k: 'h', l: 'Height', t: 'number', v: '9' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['cm', 'm', 'in', 'ft'], v: 'cm' },
    ],
    run(v) {
      const r = num(v.r, 0);
      const h = num(v.h, 0);
      if (!(r > 0) || !(h > 0)) return 'Radius and height must both be greater than 0.';
      const slant = Math.hypot(r, h);
      const base = PI * r * r;
      const lateral = PI * r * slant;
      const vol = (base * h) / 3;
      const out = [];
      out.push('VOLUME OF A CONE');
      out.push('');
      out.push('Radius         : ' + fmt(r, 4));
      out.push('Height         : ' + fmt(h, 4));
      out.push('Slant height   : sqrt(' + fmt(r, 4) + '^2 + ' + fmt(h, 4) + '^2) = ' + fmt(slant, 6));
      out.push('');
      out.push('Base area      : pi r^2 = ' + fmt(base, 6));
      out.push('Volume         : 1/3 x base area x height = ' + fmt(base, 4) + ' x ' + fmt(h, 4) + ' / 3 = ' + fmt(vol, 6));
      out.push('Lateral area   : pi r l = ' + fmt(lateral, 6));
      out.push('Total area     : ' + fmt(lateral + base, 6));
      out.push('');
      out.push(volReport(vol, v.unit));
      out.push('');
      out.push('Comparisons');
      out.push('  A cylinder with the same radius and height holds 3x this volume: ' + fmt(base * h, 6));
      out.push('  Volume is exactly one third of that cylinder, the classic cone result.');
      out.push('  If the height equalled the radius (' + fmt(r, 4) + '), the volume would be pi r^3 / 3 = ' + fmt((PI * Math.pow(r, 3)) / 3, 6) + '.');
      out.push('  Base angle between the slant and the base: ' + fmt(toDeg(Math.atan(h / r)), 4) + ' degrees.');
      return out.join('\n');
    },
  });

  add({
    id: 'volume-of-a-cube-calculator',
    name: 'Volume of a Cube Calculator',
    group: 'Volume Calculators',
    desc: 'Cube volume, surface area, face diagonal and space diagonal from one edge.',
    fields: [
      { k: 's', l: 'Edge length', t: 'number', v: '6' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['cm', 'm', 'in', 'ft'], v: 'cm' },
    ],
    run(v) {
      const s = num(v.s, 0);
      if (!(s > 0)) return 'The edge length must be greater than 0.';
      const vol = Math.pow(s, 3);
      const sa = 6 * s * s;
      const faceDiag = s * SQ2;
      const spaceDiag = s * Math.sqrt(3);
      const out = [];
      out.push('VOLUME OF A CUBE');
      out.push('');
      out.push('Edge length    : ' + fmt(s, 6));
      out.push('Volume         : s^3 = ' + fmt(s, 6) + '^3 = ' + fmt(vol, 6));
      out.push('Surface area   : 6s^2 = ' + fmt(sa, 6));
      out.push('Face diagonal  : s x sqrt(2) = ' + fmt(faceDiag, 6));
      out.push('Space diagonal : s x sqrt(3) = ' + fmt(spaceDiag, 6));
      out.push('Area of one face : ' + fmt(s * s, 6));
      out.push('');
      out.push(volReport(vol, v.unit));
      out.push('');
      out.push('Checks');
      out.push('  Surface / volume ratio = 6 / s = ' + fmt(safeDiv(6, s, 0), 6) + ' per unit length');
      out.push('  Doubling the edge multiplies the volume by 8 and the area by 4.');
      out.push('  The cube holds ' + fmt(Math.floor(vol), 0) + ' unit cubes, stacked ' + fmt(Math.floor(s), 0) + ' along each edge.');
      return out.join('\n');
    },
  });

  add({
    id: 'volume-of-a-cylinder-calculator',
    name: 'Volume of a Cylinder Calculator',
    group: 'Volume Calculators',
    desc: 'Cylinder volume with the base area and curved or total surface area.',
    fields: [
      { k: 'r', l: 'Radius', t: 'number', v: '5' },
      { k: 'h', l: 'Height', t: 'number', v: '12' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['cm', 'm', 'in', 'ft'], v: 'cm' },
    ],
    run(v) {
      const r = num(v.r, 0);
      const h = num(v.h, 0);
      if (!(r > 0) || !(h > 0)) return 'Radius and height must both be greater than 0.';
      const base = PI * r * r;
      const vol = base * h;
      const lateral = 2 * PI * r * h;
      const total = lateral + 2 * base;
      const out = [];
      out.push('VOLUME OF A CYLINDER');
      out.push('');
      out.push('Radius         : ' + fmt(r, 4));
      out.push('Height         : ' + fmt(h, 4));
      out.push('Diameter       : ' + fmt(2 * r, 4));
      out.push('');
      out.push('Base area      : pi r^2 = ' + fmt(base, 6));
      out.push('Volume         : base area x height = ' + fmt(base, 6) + ' x ' + fmt(h, 4) + ' = ' + fmt(vol, 6));
      out.push('Curved surface : 2 pi r h = ' + fmt(lateral, 6));
      out.push('Total surface  : ' + fmt(total, 6) + '  (curved + two circular ends)');
      out.push('');
      out.push(volReport(vol, v.unit));
      out.push('');
      out.push('Cylinder facts');
      out.push('  Same radius and height as a cone: this cylinder is 3x the cone volume.');
      out.push('  A sphere of radius r fits inside with volume ' + fmt((4 / 3) * PI * Math.pow(r, 3), 6) + ' (two thirds of this cylinder when h = 2r).');
      out.push('  Surface / volume ratio: ' + fmt(safeDiv(total, vol, 0), 6));
      out.push('  If h = 2r the shape is a perfect "Archimedes cylinder" holding a sphere exactly.');
      return out.join('\n');
    },
  });

  add({
    id: 'volume-of-a-pyramid-calculator',
    name: 'Volume of a Pyramid Calculator',
    group: 'Volume Calculators',
    desc: 'Volume of a rectangular-based pyramid with slant heights and lateral surface area.',
    fields: [
      { k: 'l', l: 'Base length', t: 'number', v: '6' },
      { k: 'w', l: 'Base width', t: 'number', v: '4' },
      { k: 'h', l: 'Vertical height', t: 'number', v: '9' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['cm', 'm', 'in', 'ft'], v: 'cm' },
    ],
    run(v) {
      const l = num(v.l, 0);
      const w = num(v.w, 0);
      const h = num(v.h, 0);
      if (!(l > 0) || !(w > 0) || !(h > 0)) return 'Base length, base width and height must all be greater than 0.';
      const baseArea = l * w;
      const vol = (baseArea * h) / 3;
      const slantL = Math.hypot(h, w / 2);
      const slantW = Math.hypot(h, l / 2);
      const lateral = l * slantL + w * slantW;
      const edge = Math.hypot(h, Math.hypot(l / 2, w / 2));
      const out = [];
      out.push('VOLUME OF A PYRAMID');
      out.push('');
      out.push('Base           : ' + fmt(l, 4) + ' x ' + fmt(w, 4) + '   area ' + fmt(baseArea, 6));
      out.push('Height         : ' + fmt(h, 4) + ' (perpendicular to the base)');
      out.push('');
      out.push('Volume         : 1/3 x base area x height');
      out.push('               : ' + fmt(baseArea, 6) + ' x ' + fmt(h, 4) + ' / 3 = ' + fmt(vol, 6));
      out.push('');
      out.push('Slant heights');
      out.push('  To the long edge  : sqrt(' + fmt(h, 3) + '^2 + ' + fmt(w / 2, 3) + '^2) = ' + fmt(slantL, 6));
      out.push('  To the short edge : sqrt(' + fmt(h, 3) + '^2 + ' + fmt(l / 2, 3) + '^2) = ' + fmt(slantW, 6));
      out.push('  Lateral edge from a corner : ' + fmt(edge, 6));
      out.push('  Lateral surface area : ' + fmt(lateral, 6) + '   Total with the base: ' + fmt(lateral + baseArea, 6));
      out.push('');
      out.push(volReport(vol, v.unit));
      out.push('');
      out.push('Comparisons');
      out.push('  A prism of the same base and height holds 3x this volume: ' + fmt(baseArea * h, 6));
      out.push('  A pyramid always takes exactly one third of its prism, whatever the base shape.');
      out.push('  If the height equals the base area the volume equals the base area squared over 3.');
      return out.join('\n');
    },
  });

  add({
    id: 'volume-of-a-rectangular-prism-calculator',
    name: 'Volume of a Rectangular Prism Calculator',
    group: 'Volume Calculators',
    desc: 'Box volume, surface area and space diagonal from length, width and height.',
    fields: [
      { k: 'l', l: 'Length', t: 'number', v: '8' },
      { k: 'w', l: 'Width', t: 'number', v: '5' },
      { k: 'h', l: 'Height', t: 'number', v: '3' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['cm', 'm', 'in', 'ft'], v: 'cm' },
    ],
    run(v) {
      const l = num(v.l, 0);
      const w = num(v.w, 0);
      const h = num(v.h, 0);
      if (!(l > 0) || !(w > 0) || !(h > 0)) return 'Length, width and height must all be greater than 0.';
      const vol = l * w * h;
      const sa = 2 * (l * w + w * h + l * h);
      const diag = Math.sqrt(l * l + w * w + h * h);
      const out = [];
      out.push('VOLUME OF A RECTANGULAR PRISM');
      out.push('');
      out.push('Length x width x height : ' + fmt(l, 4) + ' x ' + fmt(w, 4) + ' x ' + fmt(h, 4));
      out.push('Volume                  : ' + fmt(vol, 6) + ' cubic units');
      out.push('Surface area            : 2(lw + wh + lh) = ' + fmt(sa, 6));
      out.push('  Face areas            : lw ' + fmt(l * w, 4) + ', wh ' + fmt(w * h, 4) + ', lh ' + fmt(l * h, 4));
      out.push('Space diagonal          : sqrt(l^2 + w^2 + h^2) = ' + fmt(diag, 6));
      out.push('Perimeter of the base   : ' + fmt(2 * (l + w), 6));
      out.push('');
      out.push(volReport(vol, v.unit));
      out.push('');
      out.push('Shape checks');
      out.push('  Surface / volume ratio : ' + fmt(safeDiv(sa, vol, 0), 6) + ' per unit length');
      out.push('  A cube with the same volume would have an edge of ' + fmt(Math.cbrt(vol), 6) + ' and a smaller surface area (' + fmt(6 * Math.pow(Math.cbrt(vol), 2), 4) + ').');
      out.push('  Longest dimension / shortest : ' + fmt(safeDiv(Math.max(l, w, h), Math.min(l, w, h), 0), 4));
      return out.join('\n');
    },
  });

  add({
    id: 'volume-of-ellipsoid-calculator',
    name: 'Volume of Ellipsoid Calculator',
    group: 'Volume Calculators',
    desc: 'Ellipsoid volume and approximate surface area from its three semi-axes.',
    fields: [
      { k: 'a', l: 'Semi-axis a', t: 'number', v: '4' },
      { k: 'b', l: 'Semi-axis b', t: 'number', v: '3' },
      { k: 'c', l: 'Semi-axis c', t: 'number', v: '2' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['cm', 'm', 'in', 'ft'], v: 'cm' },
    ],
    run(v) {
      const a = num(v.a, 0);
      const b = num(v.b, 0);
      const c = num(v.c, 0);
      if (!(a > 0) || !(b > 0) || !(c > 0)) return 'All three semi-axes must be greater than 0 (use half of each full axis).';
      const vol = (4 / 3) * PI * a * b * c;
      const p = 1.6075;
      const sa = 4 * PI * Math.pow((Math.pow(a * b, p) + Math.pow(a * c, p) + Math.pow(b * c, p)) / 3, 1 / p);
      const sphere = (4 / 3) * PI * Math.pow((a + b + c) / 3, 3);
      const out = [];
      out.push('VOLUME OF AN ELLIPSOID');
      out.push('');
      out.push('Semi-axes      : a = ' + fmt(a, 4) + ', b = ' + fmt(b, 4) + ', c = ' + fmt(c, 4));
      out.push('Full axes      : ' + fmt(2 * a, 4) + ' x ' + fmt(2 * b, 4) + ' x ' + fmt(2 * c, 4));
      out.push('');
      out.push('Volume         : 4/3 x pi x a x b x c');
      out.push('               : 1.33333 x 3.14159 x ' + fmt(a, 4) + ' x ' + fmt(b, 4) + ' x ' + fmt(c, 4) + ' = ' + fmt(vol, 6));
      out.push('Surface area   : ' + fmt(sa, 6) + '  (Knud Thomsen approximation, p = 1.6075)');
      out.push('');
      out.push(volReport(vol, v.unit));
      out.push('');
      out.push('Comparisons');
      out.push('  Sphere with radius equal to the mean axis (' + fmt((a + b + c) / 3, 4) + ') would hold ' + fmt(sphere, 6) + ' (' + pct(safeDiv(vol, sphere, 0), 2) + ' of that).');
      out.push('  A circumscribed box ' + fmt(2 * a, 3) + ' x ' + fmt(2 * b, 3) + ' x ' + fmt(2 * c, 3) + ' has volume ' + fmt(8 * a * b * c, 6) + '; the ellipsoid fills ' + pct(PI / 6, 2) + ' of it.');
      out.push('  Prolate when two axes match, oblate when two are longer than the third.');
      out.push('  Axis ratios: a/b ' + fmt(safeDiv(a, b, 0), 3) + ', b/c ' + fmt(safeDiv(b, c, 0), 3));
      return out.join('\n');
    },
  });

  add({
    id: 'volume-of-sphere-calculator',
    name: 'Volume of Sphere Calculator',
    group: 'Volume Calculators',
    desc: 'Sphere volume, surface area and circumference from a radius or diameter.',
    fields: [
      { k: 'r', l: 'Radius', t: 'number', v: '7' },
      { k: 'unit', l: 'Length unit', t: 'select', o: ['cm', 'm', 'in', 'ft'], v: 'cm' },
    ],
    run(v) {
      const r = num(v.r, 0);
      if (!(r > 0)) return 'The radius must be greater than 0.';
      const vol = (4 / 3) * PI * Math.pow(r, 3);
      const sa = 4 * PI * r * r;
      const circ = 2 * PI * r;
      const out = [];
      out.push('VOLUME OF A SPHERE');
      out.push('');
      out.push('Radius         : ' + fmt(r, 6));
      out.push('Diameter       : ' + fmt(2 * r, 6));
      out.push('Circumference  : 2 pi r = ' + fmt(circ, 6));
      out.push('');
      out.push('Volume         : 4/3 x pi x r^3');
      out.push('               : 1.33333 x 3.14159 x ' + fmt(Math.pow(r, 3), 6) + ' = ' + fmt(vol, 6));
      out.push('Surface area   : 4 pi r^2 = ' + fmt(sa, 6));
      out.push('Surface / volume : 3 / r = ' + fmt(safeDiv(3, r, 0), 6) + ' per unit length');
      out.push('');
      out.push(volReport(vol, v.unit));
      out.push('');
      out.push('Related facts');
      out.push('  A cylinder that just contains the sphere (radius r, height 2r) has volume ' + fmt(2 * PI * Math.pow(r, 3), 6) + '; the sphere fills exactly two thirds of it.');
      out.push('  Hemisphere volume: ' + fmt(vol / 2, 6) + '   Its curved area: ' + fmt(2 * PI * r * r, 6));
      out.push('  Radius needed for a volume of 1000: ' + fmt(Math.cbrt((1000 * 3) / (4 * PI)), 6));
      return out.join('\n');
    },
  });

  /* Inverse t quantile, used by the t-test and p-value tools. */
  const invT = (p, df) => {
    if (!(df > 0) || !(p > 0) || !(p < 1)) return 0;
    const target = 1 - p;
    let lo = 0;
    let hi = 1;
    while (0.5 * tTwoTail(hi, df) > target && hi < 1e6) hi *= 2;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (0.5 * tTwoTail(mid, df) > target) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
})();
