(() => {
  'use strict';
  const { fmt, num, numsList, clamp, safeDiv, gcd, fact, isPrime } = window.B9_HELPERS;
  const T = window.B9_TOOLS;
  const add = (id, name, desc, fields, run) => T.push({ id, group: 'math', cat: 'math', name, desc, fields, run });
  const PI = Math.PI;
  const DEG = 180 / PI;
  const RAD = PI / 180;

  // --- Algebra (10) ---
  add('m9-linear-eq', 'Linear Equation Solver (ax + b = c)', 'Solve ax + b = c for x.', [
    { k: 'a', label: 'a', type: 'number', val: 2 },
    { k: 'b', label: 'b', type: 'number', val: 5 },
    { k: 'c', label: 'c', type: 'number', val: 15 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), c = num(v.c);
    if (a === 0) return b === c ? 'Infinite solutions (0x = 0)' : 'No solution (parallel line)';
    return `x = ${fmt((c - b) / a, 6)}\nCheck: ${fmt(a * ((c - b) / a) + b, 6)} = ${fmt(c, 6)}`;
  });

  add('m9-2x2-system', '2×2 Linear System Solver', 'Solve a₁x + b₁y = c₁ and a₂x + b₂y = c₂.', [
    { k: 'a1', label: 'a₁', type: 'number', val: 2 }, { k: 'b1', label: 'b₁', type: 'number', val: 3 }, { k: 'c1', label: 'c₁', type: 'number', val: 13 },
    { k: 'a2', label: 'a₂', type: 'number', val: 4 }, { k: 'b2', label: 'b₂', type: 'number', val: -1 }, { k: 'c2', label: 'c₂', type: 'number', val: 5 }
  ], (v) => {
    const a1 = num(v.a1), b1 = num(v.b1), c1 = num(v.c1);
    const a2 = num(v.a2), b2 = num(v.b2), c2 = num(v.c2);
    const det = a1 * b2 - a2 * b1;
    if (det === 0) return 'Determinant is 0 (no unique solution).';
    const x = (c1 * b2 - c2 * b1) / det;
    const y = (a1 * c2 - a2 * c1) / det;
    return `x = ${fmt(x, 6)}\ny = ${fmt(y, 6)}\nDeterminant = ${fmt(det, 4)}`;
  });

  add('m9-quadratic-vertex', 'Quadratic Vertex & Axis', 'Find vertex (h, k), discriminant, and direction of ax² + bx + c.', [
    { k: 'a', label: 'a', type: 'number', val: 1 },
    { k: 'b', label: 'b', type: 'number', val: -6 },
    { k: 'c', label: 'c', type: 'number', val: 5 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), c = num(v.c);
    if (a === 0) return 'Not quadratic (a cannot be 0).';
    const h = -b / (2 * a);
    const k = a * h * h + b * h + c;
    const d = b * b - 4 * a * c;
    return `Vertex (h, k): (${fmt(h, 4)}, ${fmt(k, 4)})\nAxis of symmetry: x = ${fmt(h, 4)}\nOpens: ${a > 0 ? 'Upward (min)' : 'Downward (max)'}\nDiscriminant: ${fmt(d, 4)}`;
  });

  add('m9-slope-intercept', 'Line Slope & Intercept', 'Find slope, y-intercept, and equation through two points.', [
    { k: 'x1', label: 'x₁', type: 'number', val: 1 }, { k: 'y1', label: 'y₁', type: 'number', val: 2 },
    { k: 'x2', label: 'x₂', type: 'number', val: 5 }, { k: 'y2', label: 'y₂', type: 'number', val: 10 }
  ], (v) => {
    const x1 = num(v.x1), y1 = num(v.y1), x2 = num(v.x2), y2 = num(v.y2);
    if (x2 === x1) return `Vertical line: x = ${fmt(x1, 4)}\nSlope: undefined`;
    const m = (y2 - y1) / (x2 - x1);
    const b = y1 - m * x1;
    const angle = Math.atan(m) * DEG;
    return `Slope (m): ${fmt(m, 6)}\ny-intercept (b): ${fmt(b, 6)}\nEquation: y = ${fmt(m, 4)}x ${b >= 0 ? '+' : '-'} ${fmt(Math.abs(b), 4)}\nAngle: ${fmt(angle, 2)}°`;
  });

  add('m9-midpoint', '2D Midpoint & Distance', 'Find midpoint and Euclidean distance between (x₁, y₁) and (x₂, y₂).', [
    { k: 'x1', label: 'x₁', type: 'number', val: 0 }, { k: 'y1', label: 'y₁', type: 'number', val: 0 },
    { k: 'x2', label: 'x₂', type: 'number', val: 6 }, { k: 'y2', label: 'y₂', type: 'number', val: 8 }
  ], (v) => {
    const x1 = num(v.x1), y1 = num(v.y1), x2 = num(v.x2), y2 = num(v.y2);
    const dx = x2 - x1, dy = y2 - y1;
    return `Midpoint: (${fmt((x1 + x2) / 2, 4)}, ${fmt((y1 + y2) / 2, 4)})\nDistance: ${fmt(Math.hypot(dx, dy), 6)}\nManhattan: ${fmt(Math.abs(dx) + Math.abs(dy), 4)}`;
  });

  add('m9-log-base', 'Logarithm Base Converter', 'Calculate log_b(x), ln(x), and log₁₀(x).', [
    { k: 'x', label: 'Value (x)', type: 'number', val: 1024 },
    { k: 'b', label: 'Base (b)', type: 'number', val: 2 }
  ], (v) => {
    const x = num(v.x), b = num(v.b);
    if (x <= 0 || b <= 0 || b === 1) return 'Enter x > 0, b > 0, and b ≠ 1.';
    return `log_${fmt(b, 4)}(${fmt(x, 4)}) = ${fmt(Math.log(x) / Math.log(b), 6)}\nln(x) = ${fmt(Math.log(x), 6)}\nlog₁₀(x) = ${fmt(Math.log10(x), 6)}`;
  });

  add('m9-nth-root', 'Nth Root Calculator', 'Compute x^(1/n) with precision.', [
    { k: 'x', label: 'Radicand (x)', type: 'number', val: 27 },
    { k: 'n', label: 'Root (n)', type: 'number', val: 3 }
  ], (v) => {
    const x = num(v.x), n = num(v.n);
    if (n === 0) return 'Root degree n cannot be 0.';
    if (x < 0 && Math.abs(n % 2) !== 1) return 'Even root of a negative number is not real.';
    const res = x < 0 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n);
    return `${fmt(x, 4)}^(1/${fmt(n, 4)}) = ${fmt(res, 8)}`;
  });

  add('m9-pct-change', 'Percentage Change & Difference', 'Compute % increase/decrease and symmetric % difference.', [
    { k: 'a', label: 'Old Value', type: 'number', val: 120 },
    { k: 'b', label: 'New Value', type: 'number', val: 150 }
  ], (v) => {
    const a = num(v.a), b = num(v.b);
    const diff = b - a;
    const chg = a === 0 ? 'undefined (old = 0)' : `${fmt((diff / Math.abs(a)) * 100, 4)}%`;
    const avg = (Math.abs(a) + Math.abs(b)) / 2;
    const sym = avg === 0 ? '0%' : `${fmt((Math.abs(diff) / avg) * 100, 4)}%`;
    return `Absolute change: ${fmt(diff, 4)}\nPercent change: ${chg}\nSymmetric diff: ${sym}`;
  });

  add('m9-ratio-scale', 'Ratio Simplifier & Scaler', 'Simplify A:B to lowest terms and scale to target total.', [
    { k: 'a', label: 'Part A', type: 'number', val: 12 },
    { k: 'b', label: 'Part B', type: 'number', val: 18 },
    { k: 'tot', label: 'Target Total', type: 'number', val: 100 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), tot = num(v.tot);
    const s = a + b;
    if (s === 0) return 'Sum of A + B cannot be 0.';
    const g = gcd(Math.round(a), Math.round(b));
    return `Simplified: ${fmt(a / g, 2)} : ${fmt(b / g, 2)}\nShare A: ${fmt((a / s) * 100, 2)}% (${fmt(tot * a / s, 4)})\nShare B: ${fmt((b / s) * 100, 2)}% (${fmt(tot * b / s, 4)})`;
  });

  add('m9-proportion', 'Direct Proportion Solver (A/B = C/x)', 'Solve for missing value x in A : B = C : x.', [
    { k: 'a', label: 'A', type: 'number', val: 4 },
    { k: 'b', label: 'B', type: 'number', val: 10 },
    { k: 'c', label: 'C', type: 'number', val: 14 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), c = num(v.c);
    if (a === 0) return 'A cannot be 0.';
    return `x = ${fmt((b * c) / a, 6)}\nRatio: ${fmt(a, 2)}/${fmt(b, 2)} = ${fmt(c, 2)}/${fmt((b * c) / a, 4)}`;
  });

  // --- Number Theory (10) ---
  add('m9-lcm-gcd', 'GCD & LCM (Multiple Numbers)', 'Compute Greatest Common Divisor and Least Common Multiple.', [
    { k: 'nums', label: 'Integers (comma/space)', type: 'text', val: '12, 18, 24' }
  ], (v) => {
    const arr = numsList(v.nums).map((x) => Math.abs(Math.round(x))).filter((x) => x > 0);
    if (!arr.length) return 'Enter one or more positive integers.';
    const g = arr.reduce((a, b) => gcd(a, b));
    const l = arr.reduce((a, b) => (a / gcd(a, b)) * b);
    return `Count: ${arr.length}\nGCD: ${fmt(g, 0)}\nLCM: ${fmt(l, 0)}`;
  });

  add('m9-prime-check', 'Prime Checker & Neighbors', 'Test if integer n is prime and show nearby primes.', [
    { k: 'n', label: 'Integer (n)', type: 'number', val: 97 }
  ], (v) => {
    const n = Math.floor(num(v.n));
    const p = isPrime(n);
    let prev = n - 1;
    while (prev > 1 && !isPrime(prev)) prev--;
    let next = Math.max(2, n + 1);
    while (!isPrime(next) && next < n + 500) next++;
    return `${n} is ${p ? 'PRIME ✓' : 'NOT prime'}\nPrevious prime: ${n > 2 ? prev : 'None'}\nNext prime: ${next}`;
  });

  add('m9-prime-factors', 'Prime Factorization', 'Break an integer into prime factors and divisor count.', [
    { k: 'n', label: 'Positive Integer', type: 'number', val: 360 }
  ], (v) => {
    let n = Math.floor(Math.abs(num(v.n)));
    if (n < 2) return 'Enter an integer ≥ 2.';
    if (n > 1e12) return 'Enter an integer ≤ 1,000,000,000,000.';
    const orig = n;
    const f = {};
    let d = 2;
    while (d * d <= n) {
      while (n % d === 0) { f[d] = (f[d] || 0) + 1; n /= d; }
      d += d === 2 ? 1 : 2;
    }
    if (n > 1) f[n] = (f[n] || 0) + 1;
    const parts = Object.entries(f).map(([k, e]) => (e > 1 ? `${k}^${e}` : k));
    const divCount = Object.values(f).reduce((acc, e) => acc * (e + 1), 1);
    return `${orig} = ${parts.join(' × ')}\nTotal divisors: ${divCount}`;
  });

  add('m9-divisors-list', 'All Divisors & Sum', 'List divisors of n and classify as deficient, perfect, or abundant.', [
    { k: 'n', label: 'Integer (1 to 100000)', type: 'number', val: 28 }
  ], (v) => {
    const n = clamp(Math.floor(Math.abs(num(v.n))), 1, 100000);
    const lo = [], hi = [];
    for (let i = 1; i * i <= n; i++) {
      if (n % i === 0) { lo.push(i); if (i !== n / i) hi.unshift(n / i); }
    }
    const all = lo.concat(hi);
    const sum = all.reduce((a, b) => a + b, 0);
    const proper = sum - n;
    const kind = proper === n ? 'Perfect' : proper < n ? 'Deficient' : 'Abundant';
    return `Divisors (${all.length}): ${all.slice(0, 60).join(', ')}${all.length > 60 ? ' ...' : ''}\nSum of divisors: ${sum}\nProper sum: ${proper} (${kind})`;
  });

  add('m9-factorial', 'Factorial Calculator (n!)', 'Compute n! and digit count for 0 ≤ n ≤ 170.', [
    { k: 'n', label: 'n (0–170)', type: 'number', val: 10 }
  ], (v) => {
    const n = Math.floor(num(v.n));
    if (n < 0 || n > 170) return 'Enter integer n between 0 and 170.';
    const res = fact(n);
    return `${n}! = ${res > 1e15 ? res.toExponential(6) : fmt(res, 0)}\nApprox digits: ${n <= 1 ? 1 : Math.floor(Math.log10(res)) + 1}`;
  });

  add('m9-npr-ncr', 'Permutations (nPr) & Combinations (nCr)', 'Compute ordered and unordered selections.', [
    { k: 'n', label: 'Total (n)', type: 'number', val: 10 },
    { k: 'r', label: 'Choose (r)', type: 'number', val: 3 }
  ], (v) => {
    const n = Math.floor(num(v.n)), r = Math.floor(num(v.r));
    if (n < 0 || r < 0 || r > n || n > 170) return 'Require 0 ≤ r ≤ n ≤ 170.';
    const npr = fact(n) / fact(n - r);
    const ncr = npr / fact(r);
    return `P(${n}, ${r}) = ${fmt(npr, 0)}\nC(${n}, ${r}) = ${fmt(ncr, 0)}`;
  });

  add('m9-modulo', 'Modulo & Division Remainder', 'Compute quotient, remainder, and true mathematical mod.', [
    { k: 'a', label: 'Dividend (a)', type: 'number', val: 17 },
    { k: 'b', label: 'Divisor (b)', type: 'number', val: 5 }
  ], (v) => {
    const a = num(v.a), b = num(v.b);
    if (b === 0) return 'Divisor cannot be 0.';
    const q = Math.trunc(a / b);
    const rem = a % b;
    const mod = ((a % b) + b) % b;
    return `Quotient: ${q}\nJS Remainder (a % b): ${fmt(rem, 4)}\nMath Mod (always ≥ 0): ${fmt(mod, 4)}`;
  });

  add('m9-mod-pow', 'Modular Exponentiation (a^b mod m)', 'Fast binary modular power for crypto & number theory.', [
    { k: 'a', label: 'Base (a)', type: 'number', val: 7 },
    { k: 'b', label: 'Exponent (b ≥ 0)', type: 'number', val: 128 },
    { k: 'm', label: 'Modulus (m > 0)', type: 'number', val: 13 }
  ], (v) => {
    const a = Math.floor(num(v.a)), b = Math.floor(num(v.b)), m = Math.floor(num(v.m));
    if (m <= 0 || b < 0) return 'Require b ≥ 0 and m > 0.';
    let base = BigInt(((a % m) + m) % m), exp = BigInt(b), mod = BigInt(m), res = 1n;
    while (exp > 0n) {
      if (exp & 1n) res = (res * base) % mod;
      base = (base * base) % mod;
      exp >>= 1n;
    }
    return `${a}^${b} mod ${m} = ${res.toString()}`;
  });

  add('m9-collatz', 'Collatz Sequence Explorer', 'Generate the 3n+1 hailstone sequence and peak value.', [
    { k: 'n', label: 'Starting n', type: 'number', val: 27 }
  ], (v) => {
    let n = clamp(Math.floor(Math.abs(num(v.n))), 1, 1000000);
    const seq = [n];
    let peak = n;
    while (n !== 1 && seq.length < 500) {
      n = n % 2 === 0 ? n / 2 : 3 * n + 1;
      seq.push(n);
      if (n > peak) peak = n;
    }
    return `Steps: ${seq.length - 1}\nPeak: ${peak}\nPath: ${seq.slice(0, 40).join(' → ')}${seq.length > 40 ? ' ... → 1' : ''}`;
  });

  add('m9-roman', 'Integer to Roman Numeral', 'Convert 1–3999 to Roman numerals.', [
    { k: 'n', label: 'Integer (1–3999)', type: 'number', val: 2027 }
  ], (v) => {
    let n = clamp(Math.floor(num(v.n)), 1, 3999);
    const orig = n;
    const map = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
    let out = '';
    for (const [val, sym] of map) { while (n >= val) { out += sym; n -= val; } }
    return `${orig} = ${out}`;
  });

  // --- Sequences & Series (7) ---
  add('m9-ap-seq', 'Arithmetic Progression (AP)', 'Find nth term, sum of n terms, and preview.', [
    { k: 'a', label: 'First Term (a)', type: 'number', val: 5 },
    { k: 'd', label: 'Common Diff (d)', type: 'number', val: 3 },
    { k: 'n', label: 'Terms (n)', type: 'number', val: 10 }
  ], (v) => {
    const a = num(v.a), d = num(v.d), n = clamp(Math.floor(num(v.n)), 1, 1000);
    const an = a + (n - 1) * d;
    const sn = (n / 2) * (a + an);
    const prev = Array.from({ length: Math.min(n, 10) }, (_, i) => fmt(a + i * d, 2)).join(', ');
    return `a_${n} = ${fmt(an, 4)}\nS_${n} = ${fmt(sn, 4)}\nPreview: ${prev}${n > 10 ? ', ...' : ''}`;
  });

  add('m9-gp-seq', 'Geometric Progression (GP)', 'Find nth term, finite sum, and infinite sum if |r| < 1.', [
    { k: 'a', label: 'First Term (a)', type: 'number', val: 2 },
    { k: 'r', label: 'Common Ratio (r)', type: 'number', val: 3 },
    { k: 'n', label: 'Terms (n)', type: 'number', val: 6 }
  ], (v) => {
    const a = num(v.a), r = num(v.r), n = clamp(Math.floor(num(v.n)), 1, 100);
    const an = a * Math.pow(r, n - 1);
    const sn = r === 1 ? a * n : a * (1 - Math.pow(r, n)) / (1 - r);
    const sinf = Math.abs(r) < 1 ? fmt(a / (1 - r), 4) : 'Diverges (|r| ≥ 1)';
    return `a_${n} = ${fmt(an, 4)}\nS_${n} = ${fmt(sn, 4)}\nS_∞ = ${sinf}`;
  });

  add('m9-fib', 'Fibonacci Sequence Generator', 'Generate first n Fibonacci numbers and golden ratio.', [
    { k: 'n', label: 'Count (1–50)', type: 'number', val: 15 }
  ], (v) => {
    const n = clamp(Math.floor(num(v.n)), 1, 50);
    const arr = [0];
    if (n > 1) arr.push(1);
    while (arr.length < n) arr.push(arr[arr.length - 1] + arr[arr.length - 2]);
    const ratio = arr.length > 2 && arr[arr.length - 2] > 0 ? arr[arr.length - 1] / arr[arr.length - 2] : 0;
    return `Last term: ${fmt(arr[arr.length - 1], 0)}\nRatio approx φ: ${fmt(ratio, 6)}\nSeries: ${arr.join(', ')}`;
  });

  add('m9-sum-powers', 'Sum of Squares & Cubes (1..n)', 'Calculate Σk, Σk², and Σk³.', [
    { k: 'n', label: 'n (≥ 1)', type: 'number', val: 100 }
  ], (v) => {
    const n = Math.max(0, Math.floor(num(v.n)));
    const s1 = n * (n + 1) / 2;
    const s2 = n * (n + 1) * (2 * n + 1) / 6;
    const s3 = s1 * s1;
    return `Σk   = ${fmt(s1, 0)}\nΣk²  = ${fmt(s2, 0)}\nΣk³  = ${fmt(s3, 0)}`;
  });

  add('m9-harmonic-mean', 'AM / GM / HM Means', 'Compute Arithmetic, Geometric, and Harmonic means.', [
    { k: 'nums', label: 'Numbers', type: 'text', val: '4, 9, 16, 25' }
  ], (v) => {
    const arr = numsList(v.nums);
    if (!arr.length) return 'Enter one or more numbers.';
    const am = arr.reduce((a, b) => a + b, 0) / arr.length;
    const pos = arr.every((x) => x > 0);
    const gm = pos ? Math.exp(arr.reduce((a, b) => a + Math.log(b), 0) / arr.length) : null;
    const hm = pos ? arr.length / arr.reduce((a, b) => a + 1 / b, 0) : null;
    return `Arithmetic Mean: ${fmt(am, 6)}\nGeometric Mean: ${gm !== null ? fmt(gm, 6) : 'N/A (need > 0)'}\nHarmonic Mean: ${hm !== null ? fmt(hm, 6) : 'N/A (need > 0)'}`;
  });

  add('m9-pascal-row', "Pascal's Triangle Row", 'Output row n of Pascal’s triangle and row sum 2^n.', [
    { k: 'n', label: 'Row (0–20)', type: 'number', val: 6 }
  ], (v) => {
    const n = clamp(Math.floor(num(v.n)), 0, 20);
    const row = [1];
    for (let k = 1; k <= n; k++) row.push(Math.round(row[k - 1] * (n - k + 1) / k));
    return `Row ${n}: ${row.join('  ')}\nSum: ${fmt(Math.pow(2, n), 0)}`;
  });

  add('m9-triangular', 'Triangular / Square / Pentagonal', 'Compute polygonal numbers for index n.', [
    { k: 'n', label: 'Index (n ≥ 1)', type: 'number', val: 10 }
  ], (v) => {
    const n = Math.max(1, Math.floor(num(v.n)));
    return `Triangular: ${n * (n + 1) / 2}\nSquare: ${n * n}\nPentagonal: ${n * (3 * n - 1) / 2}\nHexagonal: ${n * (2 * n - 1)}`;
  });

  // --- Probability & Statistics (10) ---
  add('m9-stats-full', 'Descriptive Statistics', 'Mean, median, variance, std dev, min, max, and range.', [
    { k: 'nums', label: 'Dataset', type: 'textarea', val: '10, 12, 23, 23, 16, 23, 21, 16' }
  ], (v) => {
    const arr = numsList(v.nums).sort((a, b) => a - b);
    if (!arr.length) return 'Enter numbers separated by commas or spaces.';
    const n = arr.length;
    const sum = arr.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const med = n % 2 ? arr[(n - 1) / 2] : (arr[n / 2 - 1] + arr[n / 2]) / 2;
    const popVar = arr.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
    const samVar = n > 1 ? arr.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1) : 0;
    return `Count: ${n} | Sum: ${fmt(sum, 4)}\nMean: ${fmt(mean, 4)} | Median: ${fmt(med, 4)}\nMin: ${fmt(arr[0], 4)} | Max: ${fmt(arr[n - 1], 4)} | Range: ${fmt(arr[n - 1] - arr[0], 4)}\nPop SD: ${fmt(Math.sqrt(popVar), 4)} | Sample SD: ${fmt(Math.sqrt(samVar), 4)}`;
  });

  add('m9-z-score', 'Z-Score Calculator', 'Compute standardized z-score and distance from mean.', [
    { k: 'x', label: 'Value (x)', type: 'number', val: 85 },
    { k: 'mu', label: 'Mean (μ)', type: 'number', val: 70 },
    { k: 'sd', label: 'Std Dev (σ)', type: 'number', val: 10 }
  ], (v) => {
    const x = num(v.x), mu = num(v.mu), sd = num(v.sd);
    if (sd <= 0) return 'Standard deviation σ must be > 0.';
    const z = (x - mu) / sd;
    return `z = ${fmt(z, 6)}\n${fmt(Math.abs(z), 2)} SD ${z >= 0 ? 'above' : 'below'} the mean`;
  });

  add('m9-binomial', 'Binomial Probability P(X = k)', 'Exact probability for k successes in n Bernoulli trials.', [
    { k: 'n', label: 'Trials (n)', type: 'number', val: 10 },
    { k: 'k', label: 'Successes (k)', type: 'number', val: 6 },
    { k: 'p', label: 'Prob (p, 0–1)', type: 'number', val: 0.5 }
  ], (v) => {
    const n = clamp(Math.floor(num(v.n)), 0, 100);
    const k = clamp(Math.floor(num(v.k)), 0, n);
    const p = clamp(num(v.p), 0, 1);
    const ncr = fact(n) / (fact(k) * fact(n - k));
    const prob = ncr * Math.pow(p, k) * Math.pow(1 - p, n - k);
    return `P(X = ${k}) = ${fmt(prob, 6)} (${fmt(prob * 100, 3)}%)\nExpected μ = ${fmt(n * p, 4)}\nStd Dev σ = ${fmt(Math.sqrt(n * p * (1 - p)), 4)}`;
  });

  add('m9-poisson', 'Poisson Probability P(X = k)', 'Probability of k events given average rate λ.', [
    { k: 'lam', label: 'Rate (λ ≥ 0)', type: 'number', val: 4 },
    { k: 'k', label: 'Events (k ≥ 0)', type: 'number', val: 3 }
  ], (v) => {
    const lam = Math.max(0, num(v.lam));
    const k = clamp(Math.floor(num(v.k)), 0, 170);
    const prob = Math.pow(lam, k) * Math.exp(-lam) / fact(k);
    return `P(X = ${k}) = ${fmt(prob, 6)} (${fmt(prob * 100, 3)}%)\nMean = ${fmt(lam, 4)} | SD = ${fmt(Math.sqrt(lam), 4)}`;
  });

  add('m9-bayes', "Bayes' Theorem Calculator", 'Compute posterior P(A|B) from prior, sensitivity, and false positive rate.', [
    { k: 'pa', label: 'P(A) prior (0–1)', type: 'number', val: 0.01 },
    { k: 'pba', label: 'P(B|A) sensitivity', type: 'number', val: 0.95 },
    { k: 'pbna', label: 'P(B|¬A) false +ve', type: 'number', val: 0.05 }
  ], (v) => {
    const pa = clamp(num(v.pa), 0, 1);
    const pba = clamp(num(v.pba), 0, 1);
    const pbna = clamp(num(v.pbna), 0, 1);
    const pb = pba * pa + pbna * (1 - pa);
    if (pb === 0) return 'P(B) = 0, posterior undefined.';
    const post = (pba * pa) / pb;
    return `P(A|B) = ${fmt(post, 6)} (${fmt(post * 100, 2)}%)\nP(B) total = ${fmt(pb, 6)}`;
  });

  add('m9-iqr', 'Quartiles & IQR Outliers', 'Compute Q1, Median, Q3, IQR, and Tukey outlier fences.', [
    { k: 'nums', label: 'Numbers', type: 'textarea', val: '5, 7, 8, 12, 13, 14, 18, 21, 55' }
  ], (v) => {
    const a = numsList(v.nums).sort((x, y) => x - y);
    if (a.length < 4) return 'Enter at least 4 numbers.';
    const med = (arr) => arr.length % 2 ? arr[(arr.length - 1) / 2] : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2;
    const mid = Math.floor(a.length / 2);
    const q1 = med(a.slice(0, mid));
    const q2 = med(a);
    const q3 = med(a.slice(a.length % 2 ? mid + 1 : mid));
    const iqr = q3 - q1;
    const lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
    const out = a.filter((x) => x < lo || x > hi);
    return `Q1: ${fmt(q1, 4)} | Q2: ${fmt(q2, 4)} | Q3: ${fmt(q3, 4)}\nIQR: ${fmt(iqr, 4)}\nFences: [${fmt(lo, 2)}, ${fmt(hi, 2)}]\nOutliers: ${out.length ? out.join(', ') : 'None'}`;
  });

  add('m9-corr', 'Pearson Correlation (r)', 'Compute linear correlation r and R² between two lists.', [
    { k: 'xs', label: 'X values', type: 'text', val: '1, 2, 3, 4, 5' },
    { k: 'ys', label: 'Y values', type: 'text', val: '2, 4, 5, 4, 5' }
  ], (v) => {
    const x = numsList(v.xs), y = numsList(v.ys);
    const n = Math.min(x.length, y.length);
    if (n < 2) return 'Enter at least 2 paired values.';
    const mx = x.slice(0, n).reduce((a, b) => a + b, 0) / n;
    const my = y.slice(0, n).reduce((a, b) => a + b, 0) / n;
    let numS = 0, dx2 = 0, dy2 = 0;
    for (let i = 0; i < n; i++) {
      numS += (x[i] - mx) * (y[i] - my);
      dx2 += (x[i] - mx) ** 2;
      dy2 += (y[i] - my) ** 2;
    }
    const den = Math.sqrt(dx2 * dy2);
    if (den === 0) return 'Zero variance in X or Y.';
    const r = numS / den;
    return `n = ${n}\nr = ${fmt(r, 6)}\nR² = ${fmt(r * r, 6)}`;
  });

  add('m9-lin-reg', 'Linear Regression (y = mx + b)', 'Fit ordinary least-squares trend line to X, Y data.', [
    { k: 'xs', label: 'X values', type: 'text', val: '1, 2, 3, 4, 5' },
    { k: 'ys', label: 'Y values', type: 'text', val: '2, 4, 5, 4, 5' }
  ], (v) => {
    const x = numsList(v.xs), y = numsList(v.ys);
    const n = Math.min(x.length, y.length);
    if (n < 2) return 'Enter at least 2 paired values.';
    const mx = x.slice(0, n).reduce((a, b) => a + b, 0) / n;
    const my = y.slice(0, n).reduce((a, b) => a + b, 0) / n;
    let cov = 0, vx = 0;
    for (let i = 0; i < n; i++) { cov += (x[i] - mx) * (y[i] - my); vx += (x[i] - mx) ** 2; }
    if (vx === 0) return 'All X values are identical.';
    const m = cov / vx;
    const b = my - m * mx;
    return `y = ${fmt(m, 4)}x ${b >= 0 ? '+' : '-'} ${fmt(Math.abs(b), 4)}\nSlope: ${fmt(m, 6)}\nIntercept: ${fmt(b, 6)}`;
  });

  add('m9-std-error', 'Standard Error & 95% CI', 'Compute standard error of the mean and 95% confidence interval.', [
    { k: 'mean', label: 'Sample Mean', type: 'number', val: 50 },
    { k: 'sd', label: 'Std Dev', type: 'number', val: 12 },
    { k: 'n', label: 'Sample Size (n)', type: 'number', val: 36 }
  ], (v) => {
    const m = num(v.mean), sd = Math.max(0, num(v.sd)), n = Math.max(1, num(v.n));
    const se = sd / Math.sqrt(n);
    const me = 1.96 * se;
    return `SE = ${fmt(se, 4)}\n95% Margin: ±${fmt(me, 4)}\n95% CI: [${fmt(m - me, 4)}, ${fmt(m + me, 4)}]`;
  });

  add('m9-weighted-avg', 'Weighted Average Calculator', 'Compute weighted mean from value:weight pairs.', [
    { k: 'pairs', label: 'Values (comma)', type: 'text', val: '80, 90, 75' },
    { k: 'weights', label: 'Weights (comma)', type: 'text', val: '2, 3, 1' }
  ], (v) => {
    const vals = numsList(v.pairs), ws = numsList(v.weights);
    const n = Math.min(vals.length, ws.length);
    if (!n) return 'Enter matching values and weights.';
    let sw = 0, swv = 0;
    for (let i = 0; i < n; i++) { sw += ws[i]; swv += vals[i] * ws[i]; }
    if (sw === 0) return 'Sum of weights cannot be 0.';
    return `Weighted Average = ${fmt(swv / sw, 4)}\nTotal Weight = ${fmt(sw, 4)}`;
  });

  // --- Geometry (14) ---
  add('m9-heron', "Heron's Triangle Area", 'Compute area, perimeter, and semi-perimeter from 3 sides.', [
    { k: 'a', label: 'Side a', type: 'number', val: 3 },
    { k: 'b', label: 'Side b', type: 'number', val: 4 },
    { k: 'c', label: 'Side c', type: 'number', val: 5 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), c = num(v.c);
    if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || a + c <= b || b + c <= a) return 'Invalid triangle sides.';
    const s = (a + b + c) / 2;
    const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
    return `Area: ${fmt(area, 4)}\nPerimeter: ${fmt(a + b + c, 4)}\nSemi-perimeter: ${fmt(s, 4)}`;
  });

  add('m9-ellipse', 'Ellipse Area & Perimeter', 'Area and Ramanujan perimeter approximation.', [
    { k: 'a', label: 'Semi-major (a)', type: 'number', val: 10 },
    { k: 'b', label: 'Semi-minor (b)', type: 'number', val: 6 }
  ], (v) => {
    const a = Math.abs(num(v.a)), b = Math.abs(num(v.b));
    const area = PI * a * b;
    const h = ((a - b) ** 2) / ((a + b) ** 2 || 1);
    const per = PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
    return `Area: ${fmt(area, 4)}\nPerimeter ≈ ${fmt(per, 4)}`;
  });

  add('m9-sector', 'Circle Sector & Arc Length', 'Calculate arc length, sector area, and chord length.', [
    { k: 'r', label: 'Radius (r)', type: 'number', val: 10 },
    { k: 'deg', label: 'Angle (degrees)', type: 'number', val: 60 }
  ], (v) => {
    const r = Math.abs(num(v.r)), deg = Math.abs(num(v.deg));
    const rad = deg * RAD;
    return `Arc length: ${fmt(r * rad, 4)}\nSector area: ${fmt(0.5 * r * r * rad, 4)}\nChord length: ${fmt(2 * r * Math.sin(rad / 2), 4)}`;
  });

  add('m9-annulus', 'Annulus (Ring) Area', 'Compute area between outer and inner circles.', [
    { k: 'R', label: 'Outer Radius (R)', type: 'number', val: 10 },
    { k: 'r', label: 'Inner Radius (r)', type: 'number', val: 6 }
  ], (v) => {
    const R = Math.abs(num(v.R)), r = Math.abs(num(v.r));
    if (r >= R) return 'Outer radius R must be greater than inner radius r.';
    return `Ring Area: ${fmt(PI * (R * R - r * r), 4)}\nWidth: ${fmt(R - r, 4)}`;
  });

  add('m9-trapezoid', 'Trapezoid Area', 'Compute area from parallel bases a, b and height h.', [
    { k: 'a', label: 'Base a', type: 'number', val: 8 },
    { k: 'b', label: 'Base b', type: 'number', val: 12 },
    { k: 'h', label: 'Height h', type: 'number', val: 5 }
  ], (v) => {
    const a = Math.abs(num(v.a)), b = Math.abs(num(v.b)), h = Math.abs(num(v.h));
    return `Area: ${fmt(((a + b) / 2) * h, 4)}\nMidline: ${fmt((a + b) / 2, 4)}`;
  });

  add('m9-rhombus', 'Rhombus Area & Side', 'Calculate area, side length, and perimeter from diagonals.', [
    { k: 'd1', label: 'Diagonal 1', type: 'number', val: 10 },
    { k: 'd2', label: 'Diagonal 2', type: 'number', val: 24 }
  ], (v) => {
    const d1 = Math.abs(num(v.d1)), d2 = Math.abs(num(v.d2));
    const side = Math.hypot(d1 / 2, d2 / 2);
    return `Area: ${fmt((d1 * d2) / 2, 4)}\nSide: ${fmt(side, 4)}\nPerimeter: ${fmt(4 * side, 4)}`;
  });

  add('m9-polygon', 'Regular Polygon Calculator', 'Area, perimeter, interior & exterior angles for n sides.', [
    { k: 'n', label: 'Sides (n ≥ 3)', type: 'number', val: 6 },
    { k: 's', label: 'Side Length (s)', type: 'number', val: 5 }
  ], (v) => {
    const n = Math.max(3, Math.floor(num(v.n))), s = Math.abs(num(v.s));
    const per = n * s;
    const area = (n * s * s) / (4 * Math.tan(PI / n));
    const intA = ((n - 2) * 180) / n;
    return `Area: ${fmt(area, 4)}\nPerimeter: ${fmt(per, 4)}\nInterior Angle: ${fmt(intA, 2)}°\nExterior Angle: ${fmt(360 / n, 2)}°`;
  });

  add('m9-frustum', 'Cone Frustum Volume & Area', 'Volume and slant surface area of a truncated cone.', [
    { k: 'R', label: 'Bottom Radius (R)', type: 'number', val: 5 },
    { k: 'r', label: 'Top Radius (r)', type: 'number', val: 3 },
    { k: 'h', label: 'Height (h)', type: 'number', val: 8 }
  ], (v) => {
    const R = Math.abs(num(v.R)), r = Math.abs(num(v.r)), h = Math.abs(num(v.h));
    const vol = (PI * h / 3) * (R * R + R * r + r * r);
    const slant = Math.hypot(R - r, h);
    const lat = PI * (R + r) * slant;
    return `Volume: ${fmt(vol, 4)}\nSlant Height: ${fmt(slant, 4)}\nLateral Area: ${fmt(lat, 4)}\nTotal Area: ${fmt(lat + PI * (R * R + r * r), 4)}`;
  });

  add('m9-torus', 'Torus (Donut) Volume & Surface', 'Volume and surface area from major (R) and minor (r) radii.', [
    { k: 'R', label: 'Major Radius (R)', type: 'number', val: 10 },
    { k: 'r', label: 'Tube Radius (r)', type: 'number', val: 3 }
  ], (v) => {
    const R = Math.abs(num(v.R)), r = Math.abs(num(v.r));
    return `Volume: ${fmt(2 * PI * PI * R * r * r, 4)}\nSurface Area: ${fmt(4 * PI * PI * R * r, 4)}`;
  });

  add('m9-ellipsoid', 'Ellipsoid Volume', 'Calculate volume of an ellipsoid (4/3 πabc).', [
    { k: 'a', label: 'Semi-axis a', type: 'number', val: 3 },
    { k: 'b', label: 'Semi-axis b', type: 'number', val: 4 },
    { k: 'c', label: 'Semi-axis c', type: 'number', val: 5 }
  ], (v) => {
    const a = Math.abs(num(v.a)), b = Math.abs(num(v.b)), c = Math.abs(num(v.c));
    return `Volume: ${fmt((4 / 3) * PI * a * b * c, 4)}`;
  });

  add('m9-pyramid', 'Square Pyramid Volume & Area', 'Volume and surface area from base side and height.', [
    { k: 'b', label: 'Base Side', type: 'number', val: 6 },
    { k: 'h', label: 'Height', type: 'number', val: 4 }
  ], (v) => {
    const b = Math.abs(num(v.b)), h = Math.abs(num(v.h));
    const slant = Math.hypot(b / 2, h);
    return `Volume: ${fmt((b * b * h) / 3, 4)}\nSlant Height: ${fmt(slant, 4)}\nSurface Area: ${fmt(b * b + 2 * b * slant, 4)}`;
  });

  add('m9-prism-tri', 'Triangular Prism Volume', 'Volume from triangle base, triangle height, and prism length.', [
    { k: 'b', label: 'Base', type: 'number', val: 4 },
    { k: 'h', label: 'Triangle Height', type: 'number', val: 3 },
    { k: 'l', label: 'Length', type: 'number', val: 10 }
  ], (v) => {
    const b = Math.abs(num(v.b)), h = Math.abs(num(v.h)), l = Math.abs(num(v.l));
    return `Base Area: ${fmt(0.5 * b * h, 4)}\nVolume: ${fmt(0.5 * b * h * l, 4)}`;
  });

  add('m9-sphere-cap', 'Spherical Cap Volume', 'Volume and curved surface area of a sphere slice.', [
    { k: 'r', label: 'Sphere Radius (R)', type: 'number', val: 10 },
    { k: 'h', label: 'Cap Height (h)', type: 'number', val: 4 }
  ], (v) => {
    const R = Math.abs(num(v.r)), h = clamp(Math.abs(num(v.h)), 0, 2 * R);
    return `Cap Volume: ${fmt((PI * h * h * (3 * R - h)) / 3, 4)}\nCurved Area: ${fmt(2 * PI * R * h, 4)}`;
  });

  add('m9-cube-diag', 'Cuboid Diagonals & Surface', 'Space diagonal, face diagonals, volume, and surface area.', [
    { k: 'l', label: 'Length', type: 'number', val: 3 },
    { k: 'w', label: 'Width', type: 'number', val: 4 },
    { k: 'h', label: 'Height', type: 'number', val: 12 }
  ], (v) => {
    const l = Math.abs(num(v.l)), w = Math.abs(num(v.w)), h = Math.abs(num(v.h));
    return `Volume: ${fmt(l * w * h, 4)}\nSurface Area: ${fmt(2 * (l * w + w * h + h * l), 4)}\nSpace Diagonal: ${fmt(Math.sqrt(l * l + w * w + h * h), 4)}`;
  });

  // --- Trigonometry (8) ---
  add('m9-trig-all', 'All 6 Trig Functions (Degrees)', 'Compute sin, cos, tan, csc, sec, and cot.', [
    { k: 'deg', label: 'Angle (degrees)', type: 'number', val: 30 }
  ], (v) => {
    const deg = num(v.deg), rad = deg * RAD;
    const s = Math.sin(rad), c = Math.cos(rad);
    const t = Math.abs(c) < 1e-12 ? 'undefined' : fmt(s / c, 6);
    const csc = Math.abs(s) < 1e-12 ? 'undefined' : fmt(1 / s, 6);
    const sec = Math.abs(c) < 1e-12 ? 'undefined' : fmt(1 / c, 6);
    const cot = Math.abs(s) < 1e-12 ? 'undefined' : fmt(c / s, 6);
    return `sin: ${fmt(s, 6)} | cos: ${fmt(c, 6)} | tan: ${t}\ncsc: ${csc} | sec: ${sec} | cot: ${cot}`;
  });

  add('m9-inv-trig', 'Inverse Trig (arcsin, arccos, arctan)', 'Get principal angles in degrees and radians.', [
    { k: 'x', label: 'Value (x)', type: 'number', val: 0.5 }
  ], (v) => {
    const x = num(v.x);
    const as = Math.abs(x) <= 1 ? `${fmt(Math.asin(x) * DEG, 4)}°` : 'N/A (|x|>1)';
    const ac = Math.abs(x) <= 1 ? `${fmt(Math.acos(x) * DEG, 4)}°` : 'N/A (|x|>1)';
    const at = `${fmt(Math.atan(x) * DEG, 4)}°`;
    return `arcsin(${x}) = ${as}\narccos(${x}) = ${ac}\narctan(${x}) = ${at} (${fmt(Math.atan(x), 6)} rad)`;
  });

  add('m9-deg-rad', 'Degrees / Radians / Gradians', 'Convert angle between degrees, radians, and gradians.', [
    { k: 'deg', label: 'Degrees', type: 'number', val: 180 }
  ], (v) => {
    const d = num(v.deg);
    return `${fmt(d, 4)}° = ${fmt(d * RAD, 6)} rad\n= ${fmt(d / 180, 4)} π rad\n= ${fmt(d * (10 / 9), 4)} gon (gradians)\n= ${fmt(d / 360, 6)} turns`;
  });

  add('m9-law-cos', 'Law of Cosines (SAS Triangle)', 'Find side c opposite angle C given sides a, b and angle C.', [
    { k: 'a', label: 'Side a', type: 'number', val: 5 },
    { k: 'b', label: 'Side b', type: 'number', val: 7 },
    { k: 'C', label: 'Angle C (deg)', type: 'number', val: 60 }
  ], (v) => {
    const a = Math.abs(num(v.a)), b = Math.abs(num(v.b)), C = num(v.C) * RAD;
    const c2 = Math.max(0, a * a + b * b - 2 * a * b * Math.cos(C));
    return `Side c = ${fmt(Math.sqrt(c2), 4)}\nTriangle Area = ${fmt(0.5 * a * b * Math.sin(C), 4)}`;
  });

  add('m9-law-sin', 'Law of Sines Solver', 'Find side b from a, angle A, and angle B.', [
    { k: 'a', label: 'Side a', type: 'number', val: 10 },
    { k: 'A', label: 'Angle A (deg)', type: 'number', val: 30 },
    { k: 'B', label: 'Angle B (deg)', type: 'number', val: 60 }
  ], (v) => {
    const a = Math.abs(num(v.a)), A = num(v.A), B = num(v.B);
    const sA = Math.sin(A * RAD);
    if (Math.abs(sA) < 1e-12) return 'sin(A) cannot be 0.';
    const b = a * Math.sin(B * RAD) / sA;
    const C = 180 - A - B;
    return `Side b = ${fmt(b, 4)}\nAngle C = ${fmt(C, 2)}°`;
  });

  add('m9-hyperbolic', 'Hyperbolic Functions (sinh, cosh, tanh)', 'Compute sinh(x), cosh(x), and tanh(x).', [
    { k: 'x', label: 'x', type: 'number', val: 1 }
  ], (v) => {
    const x = clamp(num(v.x), -20, 20);
    return `sinh(${x}) = ${fmt(Math.sinh(x), 6)}\ncosh(${x}) = ${fmt(Math.cosh(x), 6)}\ntanh(${x}) = ${fmt(Math.tanh(x), 6)}`;
  });

  add('m9-polar-rect', 'Polar to Cartesian (r, θ → x, y)', 'Convert polar coordinates to rectangular x, y.', [
    { k: 'r', label: 'Radius (r)', type: 'number', val: 10 },
    { k: 'deg', label: 'Angle θ (deg)', type: 'number', val: 37 }
  ], (v) => {
    const r = num(v.r), rad = num(v.deg) * RAD;
    return `x = ${fmt(r * Math.cos(rad), 6)}\ny = ${fmt(r * Math.sin(rad), 6)}`;
  });

  add('m9-rect-polar', 'Cartesian to Polar (x, y → r, θ)', 'Convert rectangular coordinates to polar r, θ.', [
    { k: 'x', label: 'x', type: 'number', val: 3 },
    { k: 'y', label: 'y', type: 'number', val: 4 }
  ], (v) => {
    const x = num(v.x), y = num(v.y);
    return `r = ${fmt(Math.hypot(x, y), 6)}\nθ = ${fmt(Math.atan2(y, x) * DEG, 4)}° (${fmt(Math.atan2(y, x), 6)} rad)`;
  });

  // --- Vectors, Matrices & Complex (10) ---
  add('m9-vec-dot', '3D Vector Dot Product & Angle', 'Dot product, magnitudes, and angle between two 3D vectors.', [
    { k: 'a', label: 'Vector A (x,y,z)', type: 'text', val: '1, 2, 3' },
    { k: 'b', label: 'Vector B (x,y,z)', type: 'text', val: '4, -5, 6' }
  ], (v) => {
    const a = numsList(v.a), b = numsList(v.b);
    const [ax=0,ay=0,az=0] = a, [bx=0,by=0,bz=0] = b;
    const dot = ax*bx + ay*by + az*bz;
    const ma = Math.hypot(ax, ay, az), mb = Math.hypot(bx, by, bz);
    const ang = ma && mb ? fmt(Math.acos(clamp(dot / (ma * mb), -1, 1)) * DEG, 3) + '°' : 'N/A';
    return `A · B = ${fmt(dot, 4)}\n|A| = ${fmt(ma, 4)} | |B| = ${fmt(mb, 4)}\nAngle = ${ang}`;
  });

  add('m9-vec-cross', '3D Vector Cross Product', 'Compute A × B and magnitude (parallelogram area).', [
    { k: 'a', label: 'Vector A (x,y,z)', type: 'text', val: '1, 0, 0' },
    { k: 'b', label: 'Vector B (x,y,z)', type: 'text', val: '0, 1, 0' }
  ], (v) => {
    const [ax=0,ay=0,az=0] = numsList(v.a), [bx=0,by=0,bz=0] = numsList(v.b);
    const cx = ay*bz - az*by, cy = az*bx - ax*bz, cz = ax*by - ay*bx;
    return `A × B = (${fmt(cx, 4)}, ${fmt(cy, 4)}, ${fmt(cz, 4)})\n|A × B| = ${fmt(Math.hypot(cx, cy, cz), 4)}`;
  });

  add('m9-vec-norm', 'Vector Unit Normalization', 'Scale any vector to unit length 1.', [
    { k: 'a', label: 'Components', type: 'text', val: '3, 4, 12' }
  ], (v) => {
    const a = numsList(v.a);
    const mag = Math.sqrt(a.reduce((s, x) => s + x * x, 0));
    if (!mag) return 'Zero vector cannot be normalized.';
    return `Magnitude: ${fmt(mag, 6)}\nUnit Vector: (${a.map((x) => fmt(x / mag, 5)).join(', ')})`;
  });

  add('m9-mat2-det', '2×2 Matrix Determinant & Inverse', 'Compute determinant, trace, and inverse of [[a,b],[c,d]].', [
    { k: 'a', label: 'a', type: 'number', val: 4 }, { k: 'b', label: 'b', type: 'number', val: 7 },
    { k: 'c', label: 'c', type: 'number', val: 2 }, { k: 'd', label: 'd', type: 'number', val: 6 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), c = num(v.c), d = num(v.d);
    const det = a * d - b * c;
    const inv = det === 0 ? 'Singular (no inverse)' : `[[${fmt(d/det,4)}, ${fmt(-b/det,4)}], [${fmt(-c/det,4)}, ${fmt(a/det,4)}]]`;
    return `Determinant: ${fmt(det, 4)}\nTrace: ${fmt(a + d, 4)}\nInverse: ${inv}`;
  });

  add('m9-mat3-det', '3×3 Matrix Determinant', 'Enter 9 numbers row by row to compute the determinant.', [
    { k: 'm', label: '9 values (row-major)', type: 'text', val: '1, 2, 3, 0, 1, 4, 5, 6, 0' }
  ], (v) => {
    const m = numsList(v.m);
    if (m.length < 9) return 'Enter 9 numbers.';
    const det = m[0]*(m[4]*m[8]-m[5]*m[7]) - m[1]*(m[3]*m[8]-m[5]*m[6]) + m[2]*(m[3]*m[7]-m[4]*m[6]);
    return `Determinant = ${fmt(det, 6)}\nTrace = ${fmt(m[0] + m[4] + m[8], 4)}`;
  });

  add('m9-complex-add', 'Complex Add / Subtract / Multiply', 'Operate on (a + bi) and (c + di).', [
    { k: 'a', label: 'a', type: 'number', val: 3 }, { k: 'b', label: 'b', type: 'number', val: 2 },
    { k: 'c', label: 'c', type: 'number', val: 1 }, { k: 'd', label: 'd', type: 'number', val: -4 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), c = num(v.c), d = num(v.d);
    const f = (re, im) => `${fmt(re, 4)} ${im >= 0 ? '+' : '-'} ${fmt(Math.abs(im), 4)}i`;
    return `Sum:  ${f(a + c, b + d)}\nDiff: ${f(a - c, b - d)}\nProd: ${f(a*c - b*d, a*d + b*c)}`;
  });

  add('m9-complex-div', 'Complex Division & Modulus', 'Compute (a + bi) / (c + di) and polar form.', [
    { k: 'a', label: 'a', type: 'number', val: 3 }, { k: 'b', label: 'b', type: 'number', val: 2 },
    { k: 'c', label: 'c', type: 'number', val: 1 }, { k: 'd', label: 'd', type: 'number', val: 1 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), c = num(v.c), d = num(v.d);
    const den = c * c + d * d;
    if (den === 0) return 'Divisor cannot be 0 + 0i.';
    const re = (a*c + b*d) / den, im = (b*c - a*d) / den;
    return `Quotient: ${fmt(re, 4)} ${im >= 0 ? '+' : '-'} ${fmt(Math.abs(im), 4)}i\n|z₁| = ${fmt(Math.hypot(a, b), 4)} | arg = ${fmt(Math.atan2(b, a) * DEG, 2)}°`;
  });

  add('m9-dist-3d', '3D Euclidean Distance', 'Distance and midpoint between two 3D points.', [
    { k: 'p1', label: 'Point 1 (x,y,z)', type: 'text', val: '1, 2, 3' },
    { k: 'p2', label: 'Point 2 (x,y,z)', type: 'text', val: '4, 6, 3' }
  ], (v) => {
    const [x1=0,y1=0,z1=0] = numsList(v.p1), [x2=0,y2=0,z2=0] = numsList(v.p2);
    return `Distance: ${fmt(Math.hypot(x2-x1, y2-y1, z2-z1), 6)}\nMidpoint: (${fmt((x1+x2)/2,3)}, ${fmt((y1+y2)/2,3)}, ${fmt((z1+z2)/2,3)})`;
  });

  add('m9-sphere-dist', 'Haversine Great-Circle Distance', 'Distance in km & miles between two lat/lon coordinates.', [
    { k: 'lat1', label: 'Lat 1', type: 'number', val: 26.9124 }, { k: 'lon1', label: 'Lon 1', type: 'number', val: 75.7873 },
    { k: 'lat2', label: 'Lat 2', type: 'number', val: 28.6139 }, { k: 'lon2', label: 'Lon 2', type: 'number', val: 77.2090 }
  ], (v) => {
    const la1 = num(v.lat1)*RAD, lo1 = num(v.lon1)*RAD, la2 = num(v.lat2)*RAD, lo2 = num(v.lon2)*RAD;
    const h = Math.sin((la2-la1)/2)**2 + Math.cos(la1)*Math.cos(la2)*Math.sin((lo2-lo1)/2)**2;
    const km = 2 * 6371 * Math.asin(Math.sqrt(clamp(h, 0, 1)));
    return `Distance: ${fmt(km, 2)} km\nMiles: ${fmt(km * 0.621371, 2)} mi`;
  });

  add('m9-lerp', 'Linear Interpolation (Lerp)', 'Compute lerp(a, b, t) and inverse lerp.', [
    { k: 'a', label: 'Start (a)', type: 'number', val: 0 },
    { k: 'b', label: 'End (b)', type: 'number', val: 100 },
    { k: 't', label: 'Factor (t)', type: 'number', val: 0.35 }
  ], (v) => {
    const a = num(v.a), b = num(v.b), t = num(v.t);
    return `lerp = ${fmt(a + (b - a) * t, 6)}\nclamped (0..1) = ${fmt(a + (b - a) * clamp(t, 0, 1), 6)}`;
  });

  // --- Base Conversions (6) ---
  add('m9-dec-bin', 'Decimal to Binary / Oct / Hex', 'Convert base-10 integer to binary, octal, and hex.', [
    { k: 'n', label: 'Decimal Integer', type: 'number', val: 255 }
  ], (v) => {
    const n = Math.trunc(num(v.n));
    return `BIN: ${n.toString(2)}\nOCT: ${n.toString(8)}\nHEX: ${n.toString(16).toUpperCase()}`;
  });

  add('m9-bin-dec', 'Binary to Decimal / Hex / Oct', 'Parse binary string into base 10, 8, and 16.', [
    { k: 's', label: 'Binary', type: 'text', val: '11111111' }
  ], (v) => {
    const s = String(v.s || '').trim().replace(/^0b/i, '');
    if (!/^[01]+$/.test(s)) return 'Enter only 0 and 1 digits.';
    const n = parseInt(s, 2);
    return `DEC: ${n}\nOCT: ${n.toString(8)}\nHEX: ${n.toString(16).toUpperCase()}\nBits: ${s.length}`;
  });

  add('m9-hex-dec', 'Hexadecimal to Decimal / Bin', 'Parse hex string into decimal, binary, and octal.', [
    { k: 's', label: 'Hex', type: 'text', val: 'FF' }
  ], (v) => {
    const s = String(v.s || '').trim().replace(/^0x/i, '');
    if (!/^[0-9a-fA-F]+$/.test(s)) return 'Enter valid hex digits (0-9, A-F).';
    const n = parseInt(s, 16);
    return `DEC: ${n}\nBIN: ${n.toString(2)}\nOCT: ${n.toString(8)}`;
  });

  add('m9-oct-dec', 'Octal to Decimal / Bin / Hex', 'Parse octal string into decimal, binary, and hex.', [
    { k: 's', label: 'Octal', type: 'text', val: '377' }
  ], (v) => {
    const s = String(v.s || '').trim().replace(/^0o/i, '');
    if (!/^[0-7]+$/.test(s)) return 'Enter only digits 0–7.';
    const n = parseInt(s, 8);
    return `DEC: ${n}\nBIN: ${n.toString(2)}\nHEX: ${n.toString(16).toUpperCase()}`;
  });

  add('m9-any-base', 'Base Converter (2 to 36)', 'Convert integer string between any two bases.', [
    { k: 's', label: 'Input Value', type: 'text', val: '101010' },
    { k: 'from', label: 'From Base (2–36)', type: 'number', val: 2 },
    { k: 'to', label: 'To Base (2–36)', type: 'number', val: 16 }
  ], (v) => {
    const from = clamp(Math.floor(num(v.from, 10)), 2, 36);
    const to = clamp(Math.floor(num(v.to, 10)), 2, 36);
    const s = String(v.s || '').trim();
    if (!s) return 'Enter a value.';
    const n = parseInt(s, from);
    if (!Number.isFinite(n)) return `Invalid value for base ${from}.`;
    return `Result (base ${to}): ${n.toString(to).toUpperCase()}\nDecimal: ${n}`;
  });

  add('m9-bitwise-ops', 'Bitwise Calculator (AND / OR / XOR)', 'Perform bitwise operations on two integers.', [
    { k: 'a', label: 'A', type: 'number', val: 12 },
    { k: 'b', label: 'B', type: 'number', val: 10 }
  ], (v) => {
    const a = num(v.a) | 0, b = num(v.b) | 0;
    return `A & B = ${a & b} (${(a & b).toString(2)})\nA | B = ${a | b} (${(a | b).toString(2)})\nA ^ B = ${a ^ b} (${(a ^ b).toString(2)})\nA << 1 = ${a << 1} | A >> 1 = ${a >> 1}`;
  });
})();
