(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, numList } = window.B16_HELPERS;
  const add = window.B16_ADD;
  const GM = 'Math & Statistics';
  const GP = 'Physics & Engineering';
  const GC = 'Chemistry & Lab';

  const fact = (n) => {
    n = clamp(Math.trunc(n), 0, 170);
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  };
  const nCr = (n, r) => {
    if (r < 0 || r > n) return 0;
    r = Math.min(r, n - r);
    let res = 1;
    for (let i = 1; i <= r; i++) res = res * (n - r + i) / i;
    return Math.round(res);
  };
  const gcd = (a, b) => { a = Math.abs(Math.trunc(a)); b = Math.abs(Math.trunc(b)); while (b) { [a, b] = [b, a % b]; } return a; };
  const mean = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const variance = (arr, sample = true) => {
    if (arr.length < (sample ? 2 : 1)) return 0;
    const m = mean(arr);
    return arr.reduce((a, x) => a + (x - m) ** 2, 0) / (sample ? arr.length - 1 : arr.length);
  };

  // === MATH & STATS (34 tools) ===
  add({
    id: 'b16-3d-distance', group: GM, cat: 'math', name: '3D Distance & Midpoint Calculator',
    desc: 'Calculate Euclidean distance, Manhattan distance, and midpoint between two 3D points.',
    fields: [
      { k: 'p1', l: 'Point 1 (x,y,z)', t: 'text', v: '1, 2, 3' },
      { k: 'p2', l: 'Point 2 (x,y,z)', t: 'text', v: '4, 6, 15' }
    ],
    run: (v) => {
      const a = numList(v.p1), b = numList(v.p2);
      const dx = (b[0]||0)-(a[0]||0), dy = (b[1]||0)-(a[1]||0), dz = (b[2]||0)-(a[2]||0);
      const d = Math.hypot(dx, dy, dz);
      const man = Math.abs(dx)+Math.abs(dy)+Math.abs(dz);
      return `Euclidean Distance: ${fmt(d, 4)}\nManhattan Distance: ${fmt(man, 4)}\nMidpoint: (${fmt(((a[0]||0)+(b[0]||0))/2,2)}, ${fmt(((a[1]||0)+(b[1]||0))/2,2)}, ${fmt(((a[2]||0)+(b[2]||0))/2,2)})`;
    }
  });

  add({
    id: 'b16-matrix-2x2-det', group: GM, cat: 'math', name: '2x2 Matrix Determinant & Inverse',
    desc: 'Compute determinant, trace, inverse, and eigenvalues for a 2x2 real matrix.',
    fields: [
      { k: 'a', l: 'a (row1 col1)', t: 'number', v: 4 },
      { k: 'b', l: 'b (row1 col2)', t: 'number', v: 7 },
      { k: 'c', l: 'c (row2 col1)', t: 'number', v: 2 },
      { k: 'd', l: 'd (row2 col2)', t: 'number', v: 6 }
    ],
    run: (v) => {
      const a=num(v.a), b=num(v.b), c=num(v.c), d=num(v.d);
      const det = a*d - b*c, tr = a + d, disc = tr*tr - 4*det;
      const eig = disc >= 0
        ? `${fmt((tr+Math.sqrt(disc))/2,4)}, ${fmt((tr-Math.sqrt(disc))/2,4)}`
        : `${fmt(tr/2,4)} ± ${fmt(Math.sqrt(-disc)/2,4)}i`;
      const inv = det !== 0
        ? `[ ${fmt(d/det,4)}, ${fmt(-b/det,4)} ]\n[ ${fmt(-c/det,4)}, ${fmt(a/det,4)} ]`
        : 'Singular matrix (no inverse)';
      return `Determinant: ${fmt(det,4)}\nTrace: ${fmt(tr,4)}\nEigenvalues: ${eig}\nInverse:\n${inv}`;
    }
  });

  add({
    id: 'b16-matrix-3x3-det', group: GM, cat: 'math', name: '3x3 Matrix Determinant Calculator',
    desc: 'Find the determinant and trace of a 3x3 matrix via cofactor expansion.',
    fields: [{ k: 'm', l: '9 values (row-major)', t: 'textarea', v: '6, 1, 1\n4, -2, 5\n2, 8, 7' }],
    run: (v) => {
      const x = numList(v.m);
      if (x.length < 9) return 'Enter 9 numbers.';
      const det = x[0]*(x[4]*x[8]-x[5]*x[7]) - x[1]*(x[3]*x[8]-x[5]*x[6]) + x[2]*(x[3]*x[7]-x[4]*x[6]);
      return `Determinant: ${fmt(det, 4)}\nTrace: ${fmt(x[0]+x[4]+x[8], 4)}\nInvertible: ${Math.abs(det) > 1e-12 ? 'Yes' : 'No (Singular)'}`;
    }
  });

  add({
    id: 'b16-vector-angle', group: GM, cat: 'math', name: 'Angle Between Two Vectors',
    desc: 'Compute dot product, vector magnitudes, cosine similarity, and angle in degrees.',
    fields: [
      { k: 'u', l: 'Vector U', t: 'text', v: '3, 4, 0' },
      { k: 'v', l: 'Vector V', t: 'text', v: '4, 3, 0' }
    ],
    run: (v) => {
      const u = numList(v.u), w = numList(v.v);
      const n = Math.max(u.length, w.length);
      let dot = 0, mu = 0, mw = 0;
      for (let i = 0; i < n; i++) { const a=u[i]||0, b=w[i]||0; dot += a*b; mu += a*a; mw += b*b; }
      const cosT = clamp(safeDiv(dot, Math.sqrt(mu*mw)), -1, 1);
      const rad = Math.acos(cosT);
      return `Dot Product: ${fmt(dot,4)}\n|U|: ${fmt(Math.sqrt(mu),4)} | |V|: ${fmt(Math.sqrt(mw),4)}\nCosine Similarity: ${fmt(cosT,4)}\nAngle: ${fmt(rad*180/Math.PI, 2)}° (${fmt(rad,4)} rad)`;
    }
  });

  add({
    id: 'b16-cross-product', group: GM, cat: 'math', name: '3D Vector Cross Product',
    desc: 'Compute U × V, its magnitude (parallelogram area), and unit normal vector.',
    fields: [
      { k: 'u', l: 'Vector U (x,y,z)', t: 'text', v: '2, 3, 4' },
      { k: 'v', l: 'Vector V (x,y,z)', t: 'text', v: '5, 6, 7' }
    ],
    run: (v) => {
      const u = numList(v.u), w = numList(v.v);
      const cx = (u[1]||0)*(w[2]||0)-(u[2]||0)*(w[1]||0);
      const cy = (u[2]||0)*(w[0]||0)-(u[0]||0)*(w[2]||0);
      const cz = (u[0]||0)*(w[1]||0)-(u[1]||0)*(w[0]||0);
      const mag = Math.hypot(cx, cy, cz);
      return `U × V = (${fmt(cx,3)}, ${fmt(cy,3)}, ${fmt(cz,3)})\n|U × V| (Area): ${fmt(mag,4)}\nUnit Normal: (${fmt(safeDiv(cx,mag),4)}, ${fmt(safeDiv(cy,mag),4)}, ${fmt(safeDiv(cz,mag),4)})`;
    }
  });

  add({
    id: 'b16-abs-equation', group: GM, cat: 'math', name: 'Absolute Value Equation Solver',
    desc: 'Solve |ax + b| = c for real solutions with step-by-step branches.',
    fields: [
      { k: 'a', l: 'a', t: 'number', v: 2 },
      { k: 'b', l: 'b', t: 'number', v: -6 },
      { k: 'c', l: 'c', t: 'number', v: 10 }
    ],
    run: (v) => {
      const a=num(v.a), b=num(v.b), c=num(v.c);
      if (a === 0) return Math.abs(b) === c ? 'Infinite solutions' : 'No solution';
      if (c < 0) return `No real solution since |${a}x + ${b}| cannot be negative (${c}).`;
      if (c === 0) return `Single solution: x = ${fmt(-b/a, 4)}`;
      return `Branch 1: ${a}x + ${b} = ${c}  =>  x = ${fmt((c-b)/a, 4)}\nBranch 2: ${a}x + ${b} = -${c} =>  x = ${fmt((-c-b)/a, 4)}`;
    }
  });

  add({
    id: 'b16-quadratic-solver', group: GM, cat: 'math', name: 'Quadratic Equation & Vertex Solver',
    desc: 'Find real or complex roots, discriminant, and parabola vertex for ax² + bx + c = 0.',
    fields: [
      { k: 'a', l: 'a (x² coeff)', t: 'number', v: 1 },
      { k: 'b', l: 'b (x coeff)', t: 'number', v: -5 },
      { k: 'c', l: 'c (constant)', t: 'number', v: 6 }
    ],
    run: (v) => {
      const a=num(v.a), b=num(v.b), c=num(v.c);
      if (a === 0) return b === 0 ? 'Degenerate equation' : `Linear root: x = ${fmt(-c/b, 4)}`;
      const D = b*b - 4*a*c;
      const vx = -b/(2*a), vy = a*vx*vx + b*vx + c;
      const roots = D >= 0
        ? `x1 = ${fmt((-b+Math.sqrt(D))/(2*a),4)}, x2 = ${fmt((-b-Math.sqrt(D))/(2*a),4)}`
        : `x = ${fmt(-b/(2*a),4)} ± ${fmt(Math.sqrt(-D)/(2*a),4)}i`;
      return `Discriminant: ${fmt(D,4)}\nRoots: ${roots}\nVertex: (${fmt(vx,4)}, ${fmt(vy,4)})`;
    }
  });

  add({
    id: 'b16-cubic-eval', group: GM, cat: 'math', name: 'Cubic Polynomial Root Finder',
    desc: 'Find one real root (Newton-Raphson) and evaluate ax³ + bx² + cx + d.',
    fields: [
      { k: 'a', l: 'a (x³)', t: 'number', v: 1 },
      { k: 'b', l: 'b (x²)', t: 'number', v: -6 },
      { k: 'c', l: 'c (x)', t: 'number', v: 11 },
      { k: 'd', l: 'd', t: 'number', v: -6 }
    ],
    run: (v) => {
      const a=num(v.a), b=num(v.b), c=num(v.c), d=num(v.d);
      const f = (x) => a*x*x*x + b*x*x + c*x + d;
      const df = (x) => 3*a*x*x + 2*b*x + c;
      let x = 0.5;
      for (let i = 0; i < 60; i++) {
        const y = f(x), dy = df(x);
        if (Math.abs(y) < 1e-10) break;
        if (Math.abs(dy) < 1e-12) { x += 0.37; continue; }\n        x -= y / dy;
      }
      return `Approximate Real Root: x ≈ ${fmt(x, 6)}\nf(x) residual: ${f(x).toExponential(2)}\nf(0) = ${fmt(d,4)} | f(1) = ${fmt(f(1),4)}`;
    }
  });

  add({
    id: 'b16-catalan-gen', group: GM, cat: 'math', name: 'Catalan Number Generator',
    desc: 'Generate the first N Catalan numbers used in trees, parentheses, and triangulations.',
    fields: [{ k: 'n', l: 'Terms (1-20)', t: 'number', v: 12 }],
    run: (v) => {
      const n = clamp(Math.trunc(num(v.n, 12)), 1, 20);
      const out = [];
      for (let i = 0; i < n; i++) out.push(`C(${i}) = ${Math.round(nCr(2*i, i) / (i + 1))}`);
      return out.join('\n');
    }
  });

  add({
    id: 'b16-derangement-calc', group: GM, cat: 'math', name: 'Derangement (Subfactorial !n) Calc',
    desc: 'Compute !n permutations with no fixed points and the probability !n / n!.',
    fields: [{ k: 'n', l: 'n (0-18)', t: 'number', v: 6 }],
    run: (v) => {
      const n = clamp(Math.trunc(num(v.n, 6)), 0, 18);
      let d0 = 1, d1 = 0;
      if (n === 0) d1 = 1;
      else if (n === 1) d1 = 0;
      else {
        for (let i = 2; i <= n; i++) { const next = (i - 1) * (d1 + d0); d0 = d1; d1 = next; }
      }
      const f = fact(n);
      return `Derangements (!${n}): ${fmt(d1, 0)}\nTotal Permutations (${n}!): ${fmt(f, 0)}\nProbability (!n / n!): ${fmt(safeDiv(d1, f)*100, 4)}%`;
    }
  });

  add({
    id: 'b16-binomial-dist', group: GM, cat: 'math', name: 'Binomial Probability Calculator',
    desc: 'Compute P(X = k), cumulative P(X ≤ k), mean, and variance for B(n, p).',
    fields: [
      { k: 'n', l: 'Trials (n)', t: 'number', v: 10 },
      { k: 'k', l: 'Successes (k)', t: 'number', v: 6 },
      { k: 'p', l: 'Success Prob (0-1)', t: 'number', v: 0.5 }
    ],
    run: (v) => {
      const n = clamp(Math.trunc(num(v.n, 10)), 1, 100);
      const k = clamp(Math.trunc(num(v.k, 6)), 0, n);
      const p = clamp(num(v.p, 0.5), 0, 1);
      const pmf = (i) => nCr(n, i) * Math.pow(p, i) * Math.pow(1 - p, n - i);
      let cdf = 0;
      for (let i = 0; i <= k; i++) cdf += pmf(i);
      return `P(X = ${k}) = ${fmt(pmf(k), 6)} (${fmt(pmf(k)*100,2)}%)\nP(X ≤ ${k}) = ${fmt(cdf, 6)}\nP(X ≥ ${k}) = ${fmt(1 - cdf + pmf(k), 6)}\nMean: ${fmt(n*p, 3)} | SD: ${fmt(Math.sqrt(n*p*(1-p)), 4)}`;
    }
  });

  add({
    id: 'b16-poisson-dist', group: GM, cat: 'math', name: 'Poisson Distribution Calculator',
    desc: 'Find exact P(X = k) and cumulative P(X ≤ k) for rare event rate λ.',
    fields: [
      { k: 'lam', l: 'Lambda (avg rate)', t: 'number', v: 3.5 },
      { k: 'k', l: 'Events (k)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const lam = Math.max(0.0001, num(v.lam, 3.5));
      const k = clamp(Math.trunc(num(v.k, 5)), 0, 100);
      const pmf = (i) => Math.exp(-lam) * Math.pow(lam, i) / fact(i);
      let cdf = 0;
      for (let i = 0; i <= k; i++) cdf += pmf(i);
      return `P(X = ${k}) = ${fmt(pmf(k), 6)}\nP(X ≤ ${k}) = ${fmt(cdf, 6)}\nP(X > ${k}) = ${fmt(1 - cdf, 6)}\nMean = Variance = ${fmt(lam, 3)}`;
    }
  });

  add({
    id: 'b16-bayes-theorem', group: GM, cat: 'math', name: 'Bayes Theorem Posterior Calc',
    desc: 'Update prior probability P(H) given sensitivity P(E|H) and false positive rate P(E|¬H).',
    fields: [
      { k: 'prior', l: 'Prior P(H) (0-1)', t: 'number', v: 0.01 },
      { k: 'sens', l: 'P(E|H) Sensitivity', t: 'number', v: 0.95 },
      { k: 'fpr', l: 'P(E|¬H) False Pos', t: 'number', v: 0.05 }
    ],
    run: (v) => {
      const pH = clamp(num(v.prior), 0, 1), pEH = clamp(num(v.sens), 0, 1), pEnH = clamp(num(v.fpr), 0, 1);
      const pE = pEH * pH + pEnH * (1 - pH);
      const post = safeDiv(pEH * pH, pE);
      return `Marginal P(E): ${fmt(pE, 5)}\nPosterior P(H|E): ${fmt(post, 5)} (${fmt(post*100, 2)}%)\nOdds Ratio Update: ${fmt(safeDiv(post, 1 - post), 3)} : 1`;
    }
  });

  add({
    id: 'b16-digital-root', group: GM, cat: 'math', name: 'Digital Root & Digit Sum Calc',
    desc: 'Repeatedly sum digits of an integer down to its single-digit root (mod 9 rule).',
    fields: [{ k: 'n', l: 'Integer', t: 'text', v: '987654321' }],
    run: (v) => {
      const s = String(v.n || '').replace(/[^0-9]/g, '') || '0';
      const dsum = s.split('').reduce((a, c) => a + Number(c), 0);
      let dr = dsum;
      while (dr >= 10) dr = String(dr).split('').reduce((a, c) => a + Number(c), 0);
      return `Digit Sum: ${dsum}\nDigital Root: ${dr}\nDivisible by 9?: ${dr === 9 || s === '0' ? 'Yes' : 'No'}\nDivisible by 3?: ${dr % 3 === 0 ? 'Yes' : 'No'}`;
    }
  });

  add({
    id: 'b16-gcd-lcm-multi', group: GM, cat: 'math', name: 'Multi-Number GCD & LCM Calculator',
    desc: 'Find the greatest common divisor and least common multiple of a list of integers.',
    fields: [{ k: 'nums', l: 'Integers (comma/space)', t: 'text', v: '12, 18, 24, 36' }],
    run: (v) => {
      const arr = numList(v.nums).map((x) => Math.abs(Math.trunc(x))).filter((x) => x > 0);
      if (!arr.length) return 'Enter positive integers.';
      const g = arr.reduce((a, b) => gcd(a, b));
      const l = arr.reduce((a, b) => (a / gcd(a, b)) * b);
      return `Input: ${arr.join(', ')}\nGCD: ${g}\nLCM: ${fmt(l, 0)}`;
    }
  });

  add({
    id: 'b16-mod-inverse', group: GM, cat: 'math', name: 'Modular Inverse & Fast Power Calc',
    desc: 'Compute a⁻¹ mod m (extended Euclidean) and a^b mod m for cryptography and math.',
    fields: [
      { k: 'a', l: 'Base a', t: 'number', v: 7 },
      { k: 'm', l: 'Modulus m', t: 'number', v: 26 },
      { k: 'exp', l: 'Exponent b (for a^b mod m)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const a0 = Math.trunc(num(v.a)), m = Math.max(2, Math.trunc(num(v.m)));
      let t = 0, newt = 1, r = m, newr = ((a0 % m) + m) % m;
      while (newr !== 0) {
        const q = Math.floor(r / newr);
        [t, newt] = [newt, t - q * newt];
        [r, newr] = [newr, r - q * newr];
      }
      const inv = r > 1 ? 'Does not exist (gcd ≠ 1)' : String(t < 0 ? t + m : t);
      let base = ((a0 % m) + m) % m, exp = Math.max(0, Math.trunc(num(v.exp))), pow = 1;
      while (exp > 0) { if (exp & 1) pow = (pow * base) % m; base = (base * base) % m; exp >>= 1; }
      return `${a0}⁻¹ mod ${m} = ${inv}\n${a0}^${Math.trunc(num(v.exp))} mod ${m} = ${pow}`;
    }
  });

  add({
    id: 'b16-shannon-entropy', group: GM, cat: 'math', name: 'Shannon Entropy Calculator',
    desc: 'Compute information entropy (bits/symbol) for a probability distribution or text.',
    fields: [{ k: 'probs', l: 'Counts or Weights', t: 'text', v: '10, 20, 30, 40' }],
    run: (v) => {
      const arr = numList(v.probs).filter((x) => x > 0);
      const total = arr.reduce((a, b) => a + b, 0);
      if (!total) return 'Enter positive numbers.';
      const H = -arr.reduce((a, x) => { const p = x / total; return a + p * Math.log2(p); }, 0);
      const Hmax = Math.log2(arr.length);
      return `Entropy H: ${fmt(H, 4)} bits\nMax Entropy log2(${arr.length}): ${fmt(Hmax, 4)} bits\nEfficiency: ${fmt(safeDiv(H, Hmax)*100, 2)}%`;
    }
  });

  add({
    id: 'b16-correlation-pearson', group: GM, cat: 'math', name: 'Pearson Correlation & Linear Reg',
    desc: 'Calculate correlation r, R², slope, and intercept for paired (X, Y) datasets.',
    fields: [
      { k: 'x', l: 'X values', t: 'text', v: '1, 2, 3, 4, 5' },
      { k: 'y', l: 'Y values', t: 'text', v: '2.1, 3.9, 6.2, 7.8, 10.1' }
    ],
    run: (v) => {
      const X = numList(v.x), Y = numList(v.y);
      const n = Math.min(X.length, Y.length);
      if (n < 2) return 'Provide at least 2 X,Y pairs.';
      const mx = mean(X.slice(0,n)), my = mean(Y.slice(0,n));
      let sxy=0, sxx=0, syy=0;
      for (let i = 0; i < n; i++) { sxy += (X[i]-mx)*(Y[i]-my); sxx += (X[i]-mx)**2; syy += (Y[i]-my)**2; }
      const r = safeDiv(sxy, Math.sqrt(sxx*syy));
      const slope = safeDiv(sxy, sxx), intc = my - slope * mx;
      return `r (Pearson): ${fmt(r, 4)}\nR²: ${fmt(r*r, 4)}\nLine: y = ${fmt(slope,4)}x + ${fmt(intc,4)}`;
    }
  });

  add({
    id: 'b16-zscore-percentile', group: GM, cat: 'math', name: 'Z-Score & Normal Probability Calc',
    desc: 'Standardize a value into its z-score and estimate cumulative normal probability.',
    fields: [
      { k: 'x', l: 'Observed Value (x)', t: 'number', v: 118 },
      { k: 'mu', l: 'Mean (μ)', t: 'number', v: 100 },
      { k: 'sd', l: 'Std Dev (σ)', t: 'number', v: 15 }
    ],
    run: (v) => {
      const z = safeDiv(num(v.x) - num(v.mu), Math.max(1e-9, num(v.sd)));
      // Abramowitz-Stegun erf approximation
      const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
      const erf = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - 0.284496736)*t + 0.254829592)*t * Math.exp(-(z*z)/2);
      const cdf = 0.5 * (1 + (z >= 0 ? erf : -erf));
      return `Z-Score: ${fmt(z, 4)}\nCumulative P(Z ≤ z): ${fmt(cdf*100, 2)}%\nUpper Tail P(Z > z): ${fmt((1-cdf)*100, 2)}%`;
    }
  });

  add({
    id: 'b16-chi-square-gof', group: GM, cat: 'math', name: 'Chi-Square Goodness-of-Fit Calc',
    desc: 'Compute χ² statistic and degrees of freedom from observed and expected counts.',
    fields: [
      { k: 'obs', l: 'Observed', t: 'text', v: '18, 22, 16, 24, 20' },
      { k: 'exp', l: 'Expected', t: 'text', v: '20, 20, 20, 20, 20' }
    ],
    run: (v) => {
      const O = numList(v.obs), E = numList(v.exp);
      const n = Math.min(O.length, E.length);
      let chi = 0;
      for (let i = 0; i < n; i++) if (E[i] > 0) chi += ((O[i]-E[i])**2) / E[i];
      return `Chi-Square (χ²): ${fmt(chi, 4)}\nDegrees of Freedom: ${Math.max(1, n - 1)}`;
    }
  });

  add({
    id: 'b16-ab-test-sig', group: GM, cat: 'math', name: 'A/B Test Significance Calculator',
    desc: 'Compare two conversion rates using a two-proportion z-test with uplift percentage.',
    fields: [
      { k: 'cA', l: 'Conversions A', t: 'number', v: 120 },
      { k: 'nA', l: 'Visitors A', t: 'number', v: 2000 },
      { k: 'cB', l: 'Conversions B', t: 'number', v: 158 },
      { k: 'nB', l: 'Visitors B', t: 'number', v: 2000 }
    ],
    run: (v) => {
      const nA=Math.max(1,num(v.nA)), nB=Math.max(1,num(v.nB));
      const pA=num(v.cA)/nA, pB=num(v.cB)/nB;
      const pool=(num(v.cA)+num(v.cB))/(nA+nB);
      const se=Math.sqrt(pool*(1-pool)*(1/nA+1/nB));
      const z=safeDiv(pB-pA, se);
      const lift=safeDiv(pB-pA, pA)*100;
      return `CR A: ${fmt(pA*100,2)}% | CR B: ${fmt(pB*100,2)}%\nRelative Lift: ${lift>=0?'+':''}${fmt(lift,2)}%\nZ-Score: ${fmt(z,3)}\nSignificant (95% |z|>1.96): ${Math.abs(z)>1.96 ? 'YES' : 'Not yet'}`;
    }
  });

  add({
    id: 'b16-quartiles-iqr', group: GM, cat: 'math', name: 'Quartiles, IQR & Outlier Detector',
    desc: 'Find Q1, median, Q3, IQR, and Tukey fence outliers from any numeric dataset.',
    fields: [{ k: 'data', l: 'Values', t: 'text', v: '12, 15, 18, 20, 22, 24, 25, 29, 95' }],
    run: (v) => {
      const a = numList(v.data).sort((x, y) => x - y);
      if (a.length < 4) return 'Enter at least 4 numbers.';
      const q = (p) => { const idx = p*(a.length-1), lo = Math.floor(idx), hi = Math.ceil(idx); return a[lo] + (a[hi]-a[lo])*(idx-lo); };
      const q1 = q(0.25), q2 = q(0.5), q3 = q(0.75), iqr = q3 - q1;
      const loF = q1 - 1.5*iqr, hiF = q3 + 1.5*iqr;
      const outs = a.filter((x) => x < loF || x > hiF);
      return `Q1: ${fmt(q1,2)} | Median: ${fmt(q2,2)} | Q3: ${fmt(q3,2)}\nIQR: ${fmt(iqr,2)}\nFences: [${fmt(loF,2)}, ${fmt(hiF,2)}]\nOutliers: ${outs.join(', ') || 'none'}`;
    }
  });

  add({
    id: 'b16-ellipse-circumference', group: GM, cat: 'math', name: 'Ellipse Area & Ramanujan Perimeter',
    desc: 'Compute accurate ellipse perimeter (Ramanujan II), area, eccentricity, and focus distance.',
    fields: [
      { k: 'a', l: 'Semi-major axis (a)', t: 'number', v: 10 },
      { k: 'b', l: 'Semi-minor axis (b)', t: 'number', v: 6 }
    ],
    run: (v) => {
      const a = Math.max(0.001, num(v.a)), b = Math.max(0.001, num(v.b));
      const h = ((a-b)**2) / ((a+b)**2);
      const perim = Math.PI*(a+b)*(1 + (3*h)/(10 + Math.sqrt(4 - 3*h)));
      const area = Math.PI*a*b;
      const c = Math.sqrt(Math.abs(a*a - b*b));
      return `Area: ${fmt(area,4)}\nPerimeter (Ramanujan): ${fmt(perim,4)}\nFocal Distance c: ${fmt(c,4)}\nEccentricity e: ${fmt(c/Math.max(a,b),4)}`;
    }
  });

  add({
    id: 'b16-regular-polygon', group: GM, cat: 'math', name: 'Regular Polygon Geometry Calc',
    desc: 'Calculate area, perimeter, interior/exterior angles, apothem, and diagonals for n sides.',
    fields: [
      { k: 'n', l: 'Sides (n ≥ 3)', t: 'number', v: 6 },
      { k: 's', l: 'Side Length', t: 'number', v: 10 }
    ],
    run: (v) => {
      const n = Math.max(3, Math.trunc(num(v.n, 6))), s = Math.max(0, num(v.s, 10));
      const perim = n * s;
      const ap = s / (2 * Math.tan(Math.PI / n));
      const area = 0.5 * perim * ap;
      return `Perimeter: ${fmt(perim,3)}\nArea: ${fmt(area,3)}\nApothem: ${fmt(ap,4)}\nInterior Angle: ${fmt((n-2)*180/n,2)}° | Exterior: ${fmt(360/n,2)}°\nDiagonals: ${n*(n-3)/2}`;
    }
  });

  add({
    id: 'b16-cone-geometry', group: GM, cat: 'math', name: 'Right Circular Cone Calculator',
    desc: 'Calculate cone volume, slant height, lateral surface area, and total surface area.',
    fields: [
      { k: 'r', l: 'Base Radius (r)', t: 'number', v: 5 },
      { k: 'h', l: 'Height (h)', t: 'number', v: 12 }
    ],
    run: (v) => {
      const r = Math.max(0, num(v.r)), h = Math.max(0, num(v.h));
      const l = Math.hypot(r, h);
      return `Slant Height: ${fmt(l,4)}\nVolume: ${fmt(Math.PI*r*r*h/3,4)}\nLateral Area: ${fmt(Math.PI*r*l,4)}\nTotal Surface Area: ${fmt(Math.PI*r*(r+l),4)}`;
    }
  });

  add({
    id: 'b16-cylinder-geometry', group: GM, cat: 'math', name: 'Cylinder Volume & Surface Area',
    desc: 'Compute volume, lateral wall area, and total surface area of a right cylinder.',
    fields: [
      { k: 'r', l: 'Radius (r)', t: 'number', v: 4 },
      { k: 'h', l: 'Height (h)', t: 'number', v: 10 }
    ],
    run: (v) => {
      const r = Math.max(0, num(v.r)), h = Math.max(0, num(v.h));
      return `Volume: ${fmt(Math.PI*r*r*h,4)}\nLateral Area: ${fmt(2*Math.PI*r*h,4)}\nTotal Surface Area: ${fmt(2*Math.PI*r*(r+h),4)}`;
    }
  });

  add({
    id: 'b16-sphere-cap', group: GM, cat: 'math', name: 'Sphere & Spherical Cap Calculator',
    desc: 'Find full sphere volume/area and volume of a spherical cap of height h.',
    fields: [
      { k: 'r', l: 'Sphere Radius (R)', t: 'number', v: 10 },
      { k: 'h', l: 'Cap Height (h ≤ 2R)', t: 'number', v: 3 }
    ],
    run: (v) => {
      const R = Math.max(0.001, num(v.r)), h = clamp(num(v.h), 0, 2*R);
      return `Sphere Volume: ${fmt((4/3)*Math.PI*R**3,3)}\nSphere Surface Area: ${fmt(4*Math.PI*R*R,3)}\nCap Volume: ${fmt((Math.PI*h*h*(3*R-h))/3,3)}\nCap Surface Area: ${fmt(2*Math.PI*R*h,3)}`;
    }
  });

  add({
    id: 'b16-equilateral-tri', group: GM, cat: 'math', name: 'Equilateral Triangle Calculator',
    desc: 'Find altitude, area, perimeter, inradius, and circumradius from one side length.',
    fields: [{ k: 'a', l: 'Side Length (a)', t: 'number', v: 10 }],
    run: (v) => {
      const a = Math.max(0, num(v.a));
      return `Area: ${fmt((Math.sqrt(3)/4)*a*a,4)}\nPerimeter: ${fmt(3*a,3)}\nAltitude: ${fmt((Math.sqrt(3)/2)*a,4)}\nInradius: ${fmt(a/(2*Math.sqrt(3)),4)} | Circumradius: ${fmt(a/Math.sqrt(3),4)}`;
    }
  });

  add({
    id: 'b16-parallel-perp-line', group: GM, cat: 'math', name: 'Parallel & Perpendicular Line Calc',
    desc: 'Given y = mx + b and point (x0, y0), compute parallel and perpendicular equations.',
    fields: [
      { k: 'm', l: 'Slope (m)', t: 'number', v: 2 },
      { k: 'x0', l: 'Point x0', t: 'number', v: 3 },
      { k: 'y0', l: 'Point y0', t: 'number', v: 4 }
    ],
    run: (v) => {
      const m=num(v.m), x0=num(v.x0), y0=num(v.y0);
      const bPar = y0 - m*x0;
      const perp = m === 0 ? `x = ${fmt(x0,3)}` : `y = ${fmt(-1/m,4)}x + ${fmt(y0 + x0/m,4)}`;
      return `Parallel Line: y = ${fmt(m,4)}x + ${fmt(bPar,4)}\nPerpendicular Line: ${perp}`;
    }
  });

  add({
    id: 'b16-exp-decay', group: GM, cat: 'math', name: 'Exponential Growth & Half-Life Calc',
    desc: 'Project remaining or grown quantity from initial value, rate constant, and time.',
    fields: [
      { k: 'n0', l: 'Initial Amount (N0)', t: 'number', v: 1000 },
      { k: 'hl', l: 'Half-Life (same unit as t)', t: 'number', v: 5.27 },
      { k: 't', l: 'Elapsed Time (t)', t: 'number', v: 10 }
    ],
    run: (v) => {
      const N0 = num(v.n0), hl = Math.max(1e-9, num(v.hl)), t = num(v.t);
      const rem = N0 * Math.pow(0.5, t / hl);
      const k = Math.LN2 / hl;
      return `Remaining N(t): ${fmt(rem, 4)} (${fmt(safeDiv(rem,N0)*100,2)}%)\nDecay Constant λ: ${fmt(k, 5)}\nMean Lifetime τ: ${fmt(1/k, 4)}`;
    }
  });

  // === PHYSICS & ENGINEERING (24 tools) ===
  add({
    id: 'b16-ac-power-triangle', group: GP, cat: 'physics', name: 'AC Power Triangle (kW / kVA / kVAR)',
    desc: 'Compute apparent, active, and reactive power plus power factor angle for AC circuits.',
    fields: [
      { k: 'v', l: 'Voltage (V rms)', t: 'number', v: 230 },
      { k: 'i', l: 'Current (A rms)', t: 'number', v: 15 },
      { k: 'pf', l: 'Power Factor (0-1)', t: 'number', v: 0.85 }
    ],
    run: (v) => {
      const S = num(v.v)*num(v.i), pf = clamp(num(v.pf), 0, 1);
      const P = S*pf, Q = S*Math.sin(Math.acos(pf));
      return `Apparent Power S: ${fmt(S/1000,3)} kVA\nActive Power P: ${fmt(P/1000,3)} kW\nReactive Power Q: ${fmt(Q/1000,3)} kVAR\nPhase Angle φ: ${fmt(Math.acos(pf)*180/Math.PI,2)}°`;
    }
  });

  add({
    id: 'b16-3phase-power', group: GP, cat: 'physics', name: '3-Phase AC Power Calculator',
    desc: 'Calculate balanced 3-phase real power, apparent power, and line current.',
    fields: [
      { k: 'vl', l: 'Line Voltage (V)', t: 'number', v: 415 },
      { k: 'il', l: 'Line Current (A)', t: 'number', v: 25 },
      { k: 'pf', l: 'Power Factor', t: 'number', v: 0.88 }
    ],
    run: (v) => {
      const S = Math.sqrt(3)*num(v.vl)*num(v.il);
      const P = S*clamp(num(v.pf),0,1);
      return `Apparent Power: ${fmt(S/1000,3)} kVA\nReal Power: ${fmt(P/1000,3)} kW\nPhase Voltage (Star): ${fmt(num(v.vl)/Math.sqrt(3),2)} V`;
    }
  });

  add({
    id: 'b16-555-timer', group: GP, cat: 'physics', name: '555 Timer Astable Oscillator Calc',
    desc: 'Calculate frequency, period, high/low time, and duty cycle for a 555 astable circuit.',
    fields: [
      { k: 'r1', l: 'R1 (Ω)', t: 'number', v: 1000 },
      { k: 'r2', l: 'R2 (Ω)', t: 'number', v: 10000 },
      { k: 'c', l: 'Capacitance (µF)', t: 'number', v: 10 }
    ],
    run: (v) => {
      const R1=Math.max(1,num(v.r1)), R2=Math.max(1,num(v.r2)), C=Math.max(1e-9,num(v.c)*1e-6);
      const tH = 0.693*(R1+R2)*C, tL = 0.693*R2*C, T = tH+tL;
      return `Frequency: ${fmt(1/T,3)} Hz\nPeriod: ${fmt(T*1000,3)} ms\nHigh: ${fmt(tH*1000,2)} ms | Low: ${fmt(tL*1000,2)} ms\nDuty Cycle: ${fmt((tH/T)*100,2)}%`;
    }
  });

  add({
    id: 'b16-rc-time-constant', group: GP, cat: 'physics', name: 'RC Circuit Time Constant & Cutoff',
    desc: 'Find τ = RC, 5τ full charge time, and -3dB low-pass cutoff frequency.',
    fields: [
      { k: 'r', l: 'Resistance (Ω)', t: 'number', v: 10000 },
      { k: 'c', l: 'Capacitance (µF)', t: 'number', v: 1 }
    ],
    run: (v) => {
      const tau = num(v.r)*num(v.c)*1e-6;
      const fc = safeDiv(1, 2*Math.PI*tau);
      return `Time Constant τ: ${fmt(tau*1000,3)} ms\n99.3% Charged (5τ): ${fmt(5*tau*1000,3)} ms\n-3dB Cutoff Freq fc: ${fmt(fc,3)} Hz`;
    }
  });

  add({
    id: 'b16-doppler-sound', group: GP, cat: 'physics', name: 'Doppler Effect (Sound Frequency)',
    desc: 'Calculate observed acoustic frequency for moving source and observer.',
    fields: [
      { k: 'f0', l: 'Source Freq (Hz)', t: 'number', v: 500 },
      { k: 'vs', l: 'Source Speed (m/s, +toward)', t: 'number', v: 30 },
      { k: 'vo', l: 'Observer Speed (m/s, +toward)', t: 'number', v: 10 },
      { k: 'v', l: 'Speed of Sound (m/s)', t: 'number', v: 343 }
    ],
    run: (v) => {
      const f = num(v.f0) * safeDiv(num(v.v) + num(v.vo), Math.max(1, num(v.v) - num(v.vs)));
      return `Observed Frequency: ${fmt(f, 2)} Hz\nShift (Δf): ${fmt(f - num(v.f0), 2)} Hz`;
    }
  });

  add({
    id: 'b16-blackbody-wien', group: GP, cat: 'physics', name: 'Blackbody Wien Peak & Stefan-Boltzmann',
    desc: 'Compute peak emission wavelength and radiated flux density from temperature (K).',
    fields: [{ k: 't', l: 'Temperature (K)', t: 'number', v: 5778 }],
    run: (v) => {
      const T = Math.max(1, num(v.t));
      const lamNm = (2.8977719e-3 / T) * 1e9;
      const flux = 5.670374419e-8 * Math.pow(T, 4);
      return `Peak Wavelength λmax: ${fmt(lamNm, 2)} nm\nRadiant Exitance (σT⁴): ${flux.toExponential(3)} W/m²`;
    }
  });

  add({
    id: 'b16-bernoulli-flow', group: GP, cat: 'physics', name: 'Bernoulli Pipe Flow Calculator',
    desc: 'Solve downstream static pressure P2 using incompressible Bernoulli conservation.',
    fields: [
      { k: 'p1', l: 'P1 (kPa)', t: 'number', v: 200 },
      { k: 'v1', l: 'Velocity v1 (m/s)', t: 'number', v: 2 },
      { k: 'v2', l: 'Velocity v2 (m/s)', t: 'number', v: 5 },
      { k: 'rho', l: 'Fluid Density (kg/m³)', t: 'number', v: 1000 }
    ],
    run: (v) => {
      const p1 = num(v.p1)*1000, rho = num(v.rho), v1 = num(v.v1), v2 = num(v.v2);
      const p2 = p1 + 0.5*rho*(v1*v1 - v2*v2);
      return `Downstream Pressure P2: ${fmt(p2/1000, 3)} kPa\nPressure Drop ΔP: ${fmt((p1-p2)/1000, 3)} kPa`;
    }
  });

  add({
    id: 'b16-diffraction-grating', group: GP, cat: 'physics', name: 'Diffraction Grating Angle Calc',
    desc: 'Find diffraction angle θ for order m from slit spacing and light wavelength.',
    fields: [
      { k: 'lam', l: 'Wavelength (nm)', t: 'number', v: 550 },
      { k: 'lines', l: 'Lines per mm', t: 'number', v: 600 },
      { k: 'm', l: 'Order (m)', t: 'number', v: 1 }
    ],
    run: (v) => {
      const d = 1e-3 / Math.max(1, num(v.lines));
      const sinT = (num(v.m) * num(v.lam) * 1e-9) / d;
      if (Math.abs(sinT) > 1) return `Order m=${v.m} not observable (sin θ = ${fmt(sinT,3)} > 1).`;
      return `Grating Spacing d: ${fmt(d*1e6, 4)} µm\nAngle θ: ${fmt(Math.asin(sinT)*180/Math.PI, 2)}°`;
    }
  });

  add({
    id: 'b16-escape-velocity', group: GP, cat: 'physics', name: 'Planetary Escape Velocity & g',
    desc: 'Compute surface gravity and escape velocity from body mass and radius.',
    fields: [
      { k: 'mass', l: 'Mass (Earth masses)', t: 'number', v: 1 },
      { k: 'rad', l: 'Radius (Earth radii)', t: 'number', v: 1 }
    ],
    run: (v) => {
      const M = num(v.mass)*5.972e24, R = Math.max(1, num(v.rad)*6.371e6);
      const G = 6.6743e-11;
      const g = G*M/(R*R), ve = Math.sqrt(2*G*M/R);
      return `Surface Gravity g: ${fmt(g, 3)} m/s²\nEscape Velocity: ${fmt(ve/1000, 3)} km/s`;
    }
  });

  add({
    id: 'b16-orbital-period', group: GP, cat: 'physics', name: 'Circular Orbit Speed & Period',
    desc: 'Calculate satellite orbital velocity and period around Earth at any altitude.',
    fields: [{ k: 'alt', l: 'Altitude above Earth (km)', t: 'number', v: 400 }],
    run: (v) => {
      const r = (6371 + Math.max(0, num(v.alt))) * 1000;
      const mu = 3.986004418e14;
      const vel = Math.sqrt(mu / r);
      const T = 2 * Math.PI * Math.sqrt(r**3 / mu);
      return `Orbital Velocity: ${fmt(vel/1000, 3)} km/s\nOrbital Period: ${fmt(T/60, 2)} minutes (${fmt(T/3600, 3)} h)`;
    }
  });

  add({
    id: 'b16-thin-lens', group: GP, cat: 'physics', name: 'Thin Lens Image & Magnification',
    desc: 'Solve 1/f = 1/do + 1/di to find image distance, type, and magnification.',
    fields: [
      { k: 'f', l: 'Focal Length f (cm)', t: 'number', v: 15 },
      { k: 'do', l: 'Object Distance do (cm)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const f = num(v.f), dO = Math.max(1e-6, num(v.do));
      const invDi = (1/f) - (1/dO);
      if (Math.abs(invDi) < 1e-9) return 'Image forms at infinity (collimated output).';
      const di = 1 / invDi, m = -di / dO;
      return `Image Distance di: ${fmt(di, 3)} cm\nMagnification m: ${fmt(m, 3)}x\nType: ${di > 0 ? 'Real, inverted' : 'Virtual, upright'}`;
    }
  });

  add({
    id: 'b16-sound-db-spl', group: GP, cat: 'physics', name: 'Sound Level (dB) Distance Drop',
    desc: 'Apply the inverse-square law to find dB SPL drop as distance increases.',
    fields: [
      { k: 'db1', l: 'Level at d1 (dB)', t: 'number', v: 95 },
      { k: 'd1', l: 'Initial Distance (m)', t: 'number', v: 1 },
      { k: 'd2', l: 'New Distance (m)', t: 'number', v: 10 }
    ],
    run: (v) => {
      const drop = 20 * Math.log10(Math.max(1e-6, num(v.d2)) / Math.max(1e-6, num(v.d1)));
      return `New SPL at ${v.d2}m: ${fmt(num(v.db1) - drop, 2)} dB\nAttenuation: ${fmt(-drop, 2)} dB`;
    }
  });

  add({
    id: 'b16-cantilever-beam', group: GP, cat: 'physics', name: 'Cantilever Beam End Deflection',
    desc: 'Estimate tip deflection and max bending moment for a point load on a cantilever.',
    fields: [
      { k: 'P', l: 'Point Load P (N)', t: 'number', v: 500 },
      { k: 'L', l: 'Beam Length L (m)', t: 'number', v: 2 },
      { k: 'E', l: 'Young Modulus E (GPa)', t: 'number', v: 200 },
      { k: 'I', l: 'Moment of Inertia I (cm⁴)', t: 'number', v: 120 }
    ],
    run: (v) => {
      const P=num(v.P), L=num(v.L), E=num(v.E)*1e9, I=Math.max(1e-12, num(v.I)*1e-8);
      const d = (P * L**3) / (3 * E * I);
      return `Tip Deflection δ: ${fmt(d*1000, 3)} mm\nMax Bending Moment M: ${fmt(P*L, 2)} N·m`;
    }
  });

  add({
    id: 'b16-thermal-expansion', group: GP, cat: 'physics', name: 'Linear Thermal Expansion Calc',
    desc: 'Calculate length change ΔL = α L0 ΔT for steel, aluminum, copper, or custom α.',
    fields: [
      { k: 'L0', l: 'Initial Length (m)', t: 'number', v: 10 },
      { k: 'alpha', l: 'α (×10⁻⁶ /°C, steel=12)', t: 'number', v: 12 },
      { k: 'dT', l: 'Temp Change ΔT (°C)', t: 'number', v: 40 }
    ],
    run: (v) => {
      const dL = num(v.alpha)*1e-6 * num(v.L0) * num(v.dT);
      return `Change ΔL: ${fmt(dL*1000, 4)} mm\nNew Length: ${fmt(num(v.L0)+dL, 6)} m`;
    }
  });

  add({
    id: 'b16-reynolds-number', group: GP, cat: 'physics', name: 'Reynolds Number Flow Regime',
    desc: 'Determine laminar, transitional, or turbulent pipe flow from velocity and viscosity.',
    fields: [
      { k: 'rho', l: 'Density (kg/m³)', t: 'number', v: 998 },
      { k: 'v', l: 'Velocity (m/s)', t: 'number', v: 1.5 },
      { k: 'd', l: 'Pipe Diameter (m)', t: 'number', v: 0.05 },
      { k: 'mu', l: 'Dyn. Viscosity (mPa·s)', t: 'number', v: 1.0 }
    ],
    run: (v) => {
      const Re = safeDiv(num(v.rho)*num(v.v)*num(v.d), Math.max(1e-9, num(v.mu)*1e-3));
      const reg = Re < 2300 ? 'Laminar' : Re < 4000 ? 'Transitional' : 'Turbulent';
      return `Reynolds Number Re: ${fmt(Re, 0)}\nFlow Regime: ${reg}`;
    }
  });

  add({
    id: 'b16-capacitor-energy', group: GP, cat: 'physics', name: 'Capacitor Charge & Stored Energy',
    desc: 'Find charge Q = CV and stored energy E = ½CV² for any capacitor and voltage.',
    fields: [
      { k: 'c', l: 'Capacitance (µF)', t: 'number', v: 470 },
      { k: 'v', l: 'Voltage (V)', t: 'number', v: 24 }
    ],
    run: (v) => {
      const C = num(v.c)*1e-6, V = num(v.v);
      return `Charge Q: ${fmt(C*V*1000, 3)} mC\nEnergy E: ${fmt(0.5*C*V*V*1000, 3)} mJ`;
    }
  });

  add({
    id: 'b16-antenna-length', group: GP, cat: 'physics', name: 'Half-Wave Dipole Antenna Calc',
    desc: 'Calculate wavelength, total dipole length, and leg length from MHz frequency.',
    fields: [{ k: 'freq', l: 'Frequency (MHz)', t: 'number', v: 145.5 }],
    run: (v) => {
      const f = Math.max(0.001, num(v.freq));
      const lam = 299.792458 / f;
      const dip = 0.95 * (lam / 2);
      return `Full Wavelength λ: ${fmt(lam, 3)} m\nHalf-Wave Dipole (0.95 VF): ${fmt(dip, 3)} m\nEach Leg: ${fmt(dip/2, 3)} m`;
    }
  });

  add({
    id: 'b16-de-broglie', group: GP, cat: 'physics', name: 'de Broglie Matter Wavelength',
    desc: 'Compute quantum wavelength λ = h / mv for electrons, protons, or arbitrary masses.',
    fields: [
      { k: 'm', l: 'Mass (kg, electron=9.11e-31)', t: 'text', v: '9.11e-31' },
      { k: 'v', l: 'Velocity (m/s)', t: 'text', v: '2.2e6' }
    ],
    run: (v) => {
      const m = Number(v.m), vel = Number(v.v);
      const lam = safeDiv(6.62607015e-34, m * vel);
      return `Wavelength λ: ${lam.toExponential(4)} m\nIn pm: ${fmt(lam*1e12, 4)} pm`;
    }
  });

  add({
    id: 'b16-carnot-efficiency', group: GP, cat: 'physics', name: 'Carnot Heat Engine Efficiency',
    desc: 'Compute theoretical maximum efficiency between hot and cold reservoir temperatures.',
    fields: [
      { k: 'th', l: 'Hot Temp Th (K)', t: 'number', v: 600 },
      { k: 'tc', l: 'Cold Temp Tc (K)', t: 'number', v: 300 }
    ],
    run: (v) => {
      const Th = Math.max(1, num(v.th)), Tc = Math.max(0, num(v.tc));
      const eta = clamp(1 - Tc/Th, 0, 1);
      return `Max Carnot Efficiency η: ${fmt(eta*100, 2)}%\nIdeal COP (Refrigerator): ${fmt(safeDiv(Tc, Math.max(1e-6, Th-Tc)), 3)}`;
    }
  });

  add({
    id: 'b16-spring-shm', group: GP, cat: 'physics', name: 'Spring-Mass SHM Frequency Calc',
    desc: 'Compute angular frequency ω, frequency f, and period T for a mass on a spring.',
    fields: [
      { k: 'k', l: 'Spring Constant k (N/m)', t: 'number', v: 120 },
      { k: 'm', l: 'Mass m (kg)', t: 'number', v: 0.75 }
    ],
    run: (v) => {
      const w = Math.sqrt(safeDiv(Math.max(0,num(v.k)), Math.max(1e-9,num(v.m))));
      return `ω: ${fmt(w, 4)} rad/s\nFrequency f: ${fmt(w/(2*Math.PI), 4)} Hz\nPeriod T: ${fmt((2*Math.PI)/Math.max(1e-9,w), 4)} s`;
    }
  });

  // === CHEMISTRY & LAB (18 tools) ===
  add({
    id: 'b16-beer-lambert', group: GC, cat: 'chemistry', name: 'Beer-Lambert Absorbance & Conc',
    desc: 'Calculate UV-Vis absorbance A = εbc or transmittance %T from molar absorptivity.',
    fields: [
      { k: 'eps', l: 'ε (L/mol·cm)', t: 'number', v: 6220 },
      { k: 'b', l: 'Path Length b (cm)', t: 'number', v: 1 },
      { k: 'c', l: 'Concentration (mol/L)', t: 'text', v: '0.0001' }
    ],
    run: (v) => {
      const A = num(v.eps)*num(v.b)*Number(v.c);
      const T = Math.pow(10, -A) * 100;
      return `Absorbance A: ${fmt(A, 4)}\nTransmittance %T: ${fmt(T, 2)}%`;
    }
  });

  add({
    id: 'b16-arrhenius-rate', group: GC, cat: 'chemistry', name: 'Arrhenius Rate Constant Ratio',
    desc: 'Estimate how reaction rate changes from T1 to T2 for activation energy Ea.',
    fields: [
      { k: 'ea', l: 'Activation Energy Ea (kJ/mol)', t: 'number', v: 55 },
      { k: 't1', l: 'Initial Temp T1 (K)', t: 'number', v: 298 },
      { k: 't2', l: 'Final Temp T2 (K)', t: 'number', v: 318 }
    ],
    run: (v) => {
      const R = 8.314462618, Ea = num(v.ea)*1000;
      const ratio = Math.exp((Ea / R) * (1/Math.max(1,num(v.t1)) - 1/Math.max(1,num(v.t2))));
      return `k2 / k1 Ratio: ${fmt(ratio, 3)}x\nPercent Change: ${fmt((ratio-1)*100, 1)}%`;
    }
  });

  add({
    id: 'b16-dilution-c1v1', group: GC, cat: 'chemistry', name: 'Stock Solution Dilution (C1V1=C2V2)',
    desc: 'Calculate exact stock volume and solvent volume needed to prepare a target solution.',
    fields: [
      { k: 'c1', l: 'Stock Conc C1 (M)', t: 'number', v: 5 },
      { k: 'c2', l: 'Target Conc C2 (M)', t: 'number', v: 0.25 },
      { k: 'v2', l: 'Target Volume V2 (mL)', t: 'number', v: 500 }
    ],
    run: (v) => {
      const v1 = safeDiv(num(v.c2)*num(v.v2), Math.max(1e-9, num(v.c1)));
      return `Stock Volume V1: ${fmt(v1, 3)} mL\nDiluent (Solvent) to Add: ${fmt(num(v.v2) - v1, 3)} mL`;
    }
  });

  add({
    id: 'b16-gibbs-free-energy', group: GC, cat: 'chemistry', name: 'Gibbs Free Energy & Spontaneity',
    desc: 'Compute ΔG = ΔH - TΔS, equilibrium constant K, and crossover temperature.',
    fields: [
      { k: 'dh', l: 'ΔH (kJ/mol)', t: 'number', v: -92.2 },
      { k: 'ds', l: 'ΔS (J/mol·K)', t: 'number', v: -198.7 },
      { k: 't', l: 'Temperature (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const dH = num(v.dh), dS = num(v.ds)/1000, T = Math.max(1, num(v.t));
      const dG = dH - T*dS;
      const lnK = -(dG*1000)/(8.314462618*T);
      return `ΔG: ${fmt(dG, 3)} kJ/mol (${dG < 0 ? 'Spontaneous' : dG > 0 ? 'Non-spontaneous' : 'Equilibrium'})\nln(K): ${fmt(lnK, 3)}\nCrossover Temp (ΔH/ΔS): ${fmt(safeDiv(dH, dS), 1)} K`;
    }
  });

  add({
    id: 'b16-nernst-eq', group: GC, cat: 'chemistry', name: 'Nernst Cell Potential Calculator',
    desc: 'Calculate non-standard electrochemical cell voltage E from E°, n, T, and Q.',
    fields: [
      { k: 'e0', l: 'Standard E° (V)', t: 'number', v: 1.1 },
      { k: 'n', l: 'Electrons Transferred (n)', t: 'number', v: 2 },
      { k: 'q', l: 'Reaction Quotient Q', t: 'number', v: 0.01 },
      { k: 't', l: 'Temperature (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const E = num(v.e0) - (8.314462618*num(v.t)/(Math.max(1,num(v.n))*96485.33212))*Math.log(Math.max(1e-30,num(v.q)));
      return `Cell Potential E: ${fmt(E, 4)} V\nΔG = -nFE: ${fmt(-num(v.n)*96.4853*E, 2)} kJ/mol`;
    }
  });

  add({
    id: 'b16-boiling-elev', group: GC, cat: 'chemistry', name: 'Colligative Boiling & Freezing Shift',
    desc: 'Calculate ΔTb and ΔTf from van ’t Hoff factor i, molality m, and solvent constants.',
    fields: [
      { k: 'i', l: "van 't Hoff factor (i)", t: 'number', v: 2 },
      { k: 'm', l: 'Molality (mol/kg)', t: 'number', v: 1.5 },
      { k: 'kb', l: 'Kb (°C·kg/mol, water=0.512)', t: 'number', v: 0.512 },
      { k: 'kf', l: 'Kf (°C·kg/mol, water=1.86)', t: 'number', v: 1.86 }
    ],
    run: (v) => {
      const dTb = num(v.i)*num(v.kb)*num(v.m), dTf = num(v.i)*num(v.kf)*num(v.m);
      return `Boiling Point Elevation ΔTb: +${fmt(dTb,3)} °C (water: ${fmt(100+dTb,2)}°C)\nFreezing Point Depression ΔTf: -${fmt(dTf,3)} °C (water: ${fmt(-dTf,2)}°C)`;
    }
  });

  add({
    id: 'b16-osmotic-pressure', group: GC, cat: 'chemistry', name: 'Osmotic Pressure (Π = iMRT)',
    desc: 'Compute solution osmotic pressure in atm and kPa for dilute aqueous systems.',
    fields: [
      { k: 'i', l: "van 't Hoff i", t: 'number', v: 1 },
      { k: 'm', l: 'Molarity M (mol/L)', t: 'number', v: 0.15 },
      { k: 't', l: 'Temp T (K)', t: 'number', v: 310 }
    ],
    run: (v) => {
      const pi = num(v.i)*num(v.m)*0.082057*num(v.t);
      return `Osmotic Pressure Π: ${fmt(pi, 4)} atm (${fmt(pi*101.325, 2)} kPa)`;
    }
  });

  add({
    id: 'b16-percent-yield', group: GC, cat: 'chemistry', name: 'Percent Yield & Atom Economy',
    desc: 'Compute reaction percent yield from actual vs theoretical product mass.',
    fields: [
      { k: 'act', l: 'Actual Yield (g)', t: 'number', v: 18.4 },
      { k: 'theo', l: 'Theoretical Yield (g)', t: 'number', v: 22.0 }
    ],
    run: (v) => {
      const pct = safeDiv(num(v.act), Math.max(1e-9, num(v.theo))) * 100;
      return `Percent Yield: ${fmt(pct, 2)}%\nLoss: ${fmt(num(v.theo) - num(v.act), 3)} g`;
    }
  });

  add({
    id: 'b16-michaelis-menten', group: GC, cat: 'chemistry', name: 'Michaelis-Menten Enzyme Kinetics',
    desc: 'Calculate enzyme reaction velocity v = Vmax[S] / (Km + [S]) and saturation %.',
    fields: [
      { k: 'vmax', l: 'Vmax (µmol/min)', t: 'number', v: 120 },
      { k: 'km', l: 'Km (mM)', t: 'number', v: 2.5 },
      { k: 's', l: 'Substrate [S] (mM)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const vel = safeDiv(num(v.vmax)*num(v.s), num(v.km)+num(v.s));
      return `Velocity v: ${fmt(vel, 3)} µmol/min\n% of Vmax: ${fmt(safeDiv(vel, num(v.vmax))*100, 1)}%`;
    }
  });

  add({
    id: 'b16-weak-acid-ph', group: GC, cat: 'chemistry', name: 'Weak Acid pH & % Dissociation',
    desc: 'Estimate pH, [H⁺], and percent ionization for a weak monoprotic acid using Ka.',
    fields: [
      { k: 'c', l: 'Acid Conc C (M)', t: 'number', v: 0.1 },
      { k: 'pka', l: 'pKa (acetic=4.76)', t: 'number', v: 4.76 }
    ],
    run: (v) => {
      const Ka = Math.pow(10, -num(v.pka)), C = Math.max(1e-9, num(v.c));
      const H = (-Ka + Math.sqrt(Ka*Ka + 4*Ka*C)) / 2;
      return `[H⁺]: ${H.toExponential(3)} M\npH: ${fmt(-Math.log10(H), 3)}\n% Dissociation: ${fmt((H/C)*100, 2)}%`;
    }
  });

  add({
    id: 'b16-ideal-gas-density', group: GC, cat: 'chemistry', name: 'Ideal Gas Density & Molar Mass',
    desc: 'Compute gas density ρ = PM/RT in g/L at any pressure and Kelvin temperature.',
    fields: [
      { k: 'p', l: 'Pressure (atm)', t: 'number', v: 1 },
      { k: 'm', l: 'Molar Mass (g/mol, air=28.97)', t: 'number', v: 28.97 },
      { k: 't', l: 'Temperature (K)', t: 'number', v: 298.15 }
    ],
    run: (v) => {
      const rho = safeDiv(num(v.p)*num(v.m), 0.082057*Math.max(1, num(v.t)));
      return `Gas Density ρ: ${fmt(rho, 4)} g/L (${fmt(rho, 4)} kg/m³)`;
    }
  });

  add({
    id: 'b16-electron-config', group: GC, cat: 'chemistry', name: 'Aufbau Electron Config Builder',
    desc: 'Generate ground-state electron configuration for atomic numbers Z = 1 to 54.',
    fields: [{ k: 'z', l: 'Atomic Number Z (1-54)', t: 'number', v: 26 }],
    run: (v) => {
      let z = clamp(Math.trunc(num(v.z, 26)), 1, 54);
      const shells = [['1s',2],['2s',2],['2p',6],['3s',2],['3p',6],['4s',2],['3d',10],['4p',6],['5s',2],['4d',10],['5p',6]];
      const out = [];
      for (const [orb, cap] of shells) {
        if (z <= 0) break;
        const put = Math.min(z, cap);
        out.push(`${orb}${put}`);
        z -= put;
      }
      return `Z = ${clamp(Math.trunc(num(v.z,26)),1,54)}\nConfig: ${out.join(' ')}`;
    }
  });

  add({
    id: 'b16-first-order-kinetics', group: GC, cat: 'chemistry', name: 'First-Order Reaction Half-Life Calc',
    desc: 'Compute rate constant k, remaining fraction, and t1/2 for first-order decay.',
    fields: [
      { k: 'k', l: 'Rate Constant k (s⁻¹)', t: 'number', v: 0.025 },
      { k: 't', l: 'Time t (s)', t: 'number', v: 60 }
    ],
    run: (v) => {
      const k = Math.max(1e-9, num(v.k)), t = Math.max(0, num(v.t));
      const frac = Math.exp(-k*t);
      return `Half-Life t1/2: ${fmt(Math.LN2/k, 3)} s\nRemaining [A]/[A]₀: ${fmt(frac*100, 2)}%\nReacted: ${fmt((1-frac)*100, 2)}%`;
    }
  });

  add({
    id: 'b16-ppm-molarity', group: GC, cat: 'chemistry', name: 'PPM ↔ Molarity Converter',
    desc: 'Convert aqueous concentration between ppm (mg/L) and molarity (mol/L).',
    fields: [
      { k: 'ppm', l: 'Concentration (ppm = mg/L)', t: 'number', v: 500 },
      { k: 'mw', l: 'Molar Mass (g/mol, NaCl=58.44)', t: 'number', v: 58.44 }
    ],
    run: (v) => {
      const M = safeDiv(num(v.ppm), Math.max(1e-6, num(v.mw))*1000);
      return `Molarity: ${fmt(M, 6)} M\nMillimolar: ${fmt(M*1000, 3)} mM\nMicromolar: ${fmt(M*1e6, 1)} µM`;
    }
  });

  add({
    id: 'b16-henry-law', group: GC, cat: 'chemistry', name: "Henry's Law Gas Solubility",
    desc: 'Estimate dissolved gas concentration C = kH · P for oxygen or CO₂ in water.',
    fields: [
      { k: 'kh', l: 'kH (mol/L·atm, O₂=0.0013)', t: 'number', v: 0.0013 },
      { k: 'p', l: 'Partial Pressure P (atm)', t: 'number', v: 0.21 }
    ],
    run: (v) => {
      const C = num(v.kh)*num(v.p);
      return `Dissolved Gas C: ${C.toExponential(4)} mol/L\nMillimolar: ${fmt(C*1000, 4)} mM`;
    }
  });

  add({
    id: 'b16-formal-charge', group: GC, cat: 'chemistry', name: 'Lewis Formal Charge Calculator',
    desc: 'Compute formal charge FC = Valence - Nonbonding - Bonding/2 for an atom.',
    fields: [
      { k: 'val', l: 'Valence Electrons', t: 'number', v: 6 },
      { k: 'nb', l: 'Nonbonding (Lone Pair e⁻)', t: 'number', v: 4 },
      { k: 'bd', l: 'Bonding Electrons', t: 'number', v: 4 }
    ],
    run: (v) => {
      const fc = num(v.val) - num(v.nb) - num(v.bd)/2;
      return `Formal Charge: ${fc > 0 ? '+' : ''}${fmt(fc, 1)}`;
    }
  });
})();
