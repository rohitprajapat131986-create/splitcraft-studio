(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B19_HELPERS;
  const add = window.B19_ADD;

  /* ---------- formatting helpers ---------- */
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
  const pct = (x, d = 2) => (Number.isFinite(Number(x)) ? nf(Number(x) * 100, d) + '%' : 'n/a');
  const money = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    return r.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  const row = (cells, widths) => cells.map((c, i) => {
    const w = Math.abs(widths[i]);
    const s = String(c);
    return widths[i] < 0 ? s.padEnd(w) : s.padStart(w);
  }).join('  ').replace(/\s+$/, '');
  const heading = (s) => s + '\n' + '-'.repeat(Math.max(8, Math.min(s.length, 64)));
  const bar = (frac, width = 24) => {
    const f = clamp(Number(frac) || 0, 0, 1);
    const filled = Math.round(f * width);
    return '[' + '#'.repeat(filled) + '.'.repeat(width - filled) + ']';
  };

  const kv = (k, v, w = 22) => String(k).padEnd(w) + String(v);
  const parseNums = (raw) => {
    const text = String(raw == null ? '' : raw).replace(/[;\n\r\t]+/g, ' ');
    const out = [];
    text.split(/\s+/).forEach((tok) => {
      const t = tok.trim();
      if (!t) return;
      if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) {
        const v = parseFloat(t.replace(/,/g, ''));
        if (Number.isFinite(v)) out.push(v);
        return;
      }
      t.split(',').forEach((part) => {
        const v = parseFloat(part);
        if (Number.isFinite(v)) out.push(v);
      });
    });
    return out;
  };

  /* ---------- big integer helpers ---------- */
  const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const bAbs = (x) => (x < 0n ? -x : x);
  const bGcd = (a, b) => {
    let x = bAbs(a), y = bAbs(b);
    while (y) { const t = x % y; x = y; y = t; }
    return x;
  };
  const bPow = (base, e) => {
    let r = 1n, b = base, n = e;
    while (n > 0n) {
      if (n & 1n) r *= b;
      b *= b;
      n >>= 1n;
    }
    return r;
  };
  const bSqrt = (n) => {
    if (n < 0n) return -1n;
    if (n < 2n) return n;
    const bits = n.toString(2).length;
    let x = 1n << BigInt(Math.ceil(bits / 2));
    for (;;) {
      const y = (x + n / x) >> 1n;
      if (y >= x) break;
      x = y;
    }
    return x;
  };
  const bLcm = (a, b) => {
    if (a === 0n || b === 0n) return 0n;
    return bAbs(a / bGcd(a, b) * b);
  };
  const groupInt = (s) => {
    const t = String(s);
    const neg = t.charAt(0) === '-';
    const body = neg ? t.slice(1) : t;
    let out = '';
    for (let i = 0; i < body.length; i++) {
      const fromEnd = body.length - i;
      out += body.charAt(i);
      if (fromEnd > 1 && (fromEnd - 1) % 3 === 0) out += ',';
    }
    return (neg ? '-' : '') + out;
  };
  const groupNum = (x, d = 6) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    let t = Math.abs(r).toFixed(d);
    if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, '');
    const parts = t.split('.');
    return (r < 0 ? '-' : '') + groupInt(parts[0]) + (parts[1] ? '.' + parts[1] : '');
  };
  const parseDecimal = (raw) => {
    let s = String(raw == null ? '' : raw).trim().replace(/[\s,_]/g, '').replace(/^\+/, '');
    if (!s) return null;
    if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
    const neg = s.charAt(0) === '-';
    if (neg) s = s.slice(1);
    const dot = s.indexOf('.');
    const ip = dot < 0 ? s : s.slice(0, dot);
    const fp = dot < 0 ? '' : s.slice(dot + 1);
    let digits = (ip === '' ? '0' : ip) + fp;
    digits = digits.replace(/^0+(?=\d)/, '');
    let val = BigInt(digits === '' ? '0' : digits);
    if (neg) val = -val;
    return { val, scale: fp.length, neg };
  };
  const decStr = (val, scale) => {
    const neg = val < 0n;
    let s = bAbs(val).toString();
    const sc = Math.max(0, Math.round(scale));
    if (sc > 0) {
      if (s.length <= sc) s = '0'.repeat(sc - s.length + 1) + s;
      s = s.slice(0, s.length - sc) + '.' + s.slice(s.length - sc);
      s = s.replace(/0+$/, '');
      if (s.charAt(s.length - 1) === '.') s = s.slice(0, -1);
    }
    return (neg && s !== '0' ? '-' : '') + s;
  };
  const bigToSci = (v) => {
    const neg = v < 0n;
    const s = bAbs(v).toString();
    if (s === '0') return '0';
    const exp = s.length - 1;
    const mant = s.length > 1 ? s.charAt(0) + '.' + s.slice(1, 13) : s;
    return (neg ? '-' : '') + mant.replace(/0+$/, '').replace(/\.$/, '') + ' x 10^' + exp;
  };
  const shortScale = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion',
    'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion', 'undecillion', 'duodecillion',
    'tredecillion', 'quattuordecillion', 'quindecillion', 'sexdecillion', 'septendecillion',
    'octodecillion', 'novemdecillion', 'vigintillion'];
  const bigName = (v) => {
    const s = bAbs(v).toString();
    if (s === '0') return 'zero';
    const groups = Math.floor((s.length - 1) / 3);
    if (groups === 0) return s;
    if (groups >= shortScale.length) return nf(Number(s.slice(0, 6)) / Math.pow(10, Math.min(5, s.length - 1))) + ' x 10^' + (s.length - 1);
    const head = s.slice(0, s.length - groups * 3);
    const tail = s.slice(s.length - groups * 3);
    return head + '.' + (tail + '000').slice(0, 3) + ' ' + shortScale[groups];
  };
  const modPow = (b, e, m) => {
    let r = 1n, base = b % m, exp = e;
    if (base < 0n) base += m;
    while (exp > 0n) {
      if (exp & 1n) r = (r * base) % m;
      base = (base * base) % m;
      exp >>= 1n;
    }
    return r;
  };
  const MR_BASES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
  const isPrimeBig = (n) => {
    if (n < 2n) return false;
    for (let i = 0; i < MR_BASES.length; i++) {
      const p = MR_BASES[i];
      if (n === p) return true;
      if (n % p === 0n) return false;
    }
    let d = n - 1n, s = 0n;
    while (d % 2n === 0n) { d /= 2n; s += 1n; }
    for (let i = 0; i < MR_BASES.length; i++) {
      let x = modPow(MR_BASES[i], d, n);
      if (x === 1n || x === n - 1n) continue;
      let ok = false;
      for (let j = 1n; j < s; j++) {
        x = (x * x) % n;
        if (x === n - 1n) { ok = true; break; }
      }
      if (!ok) return false;
    }
    return true;
  };
  const safeParseBig = (raw) => {
    const p = parseDecimal(raw);
    if (!p) return null;
    if (p.scale !== 0) return null;
    return p.val;
  };
  const fractionOf = (v, scale) => {
    let n = v, d = bPow(10n, BigInt(Math.max(0, scale)));
    const g = bGcd(n, d);
    if (g > 1n) { n /= g; d /= g; }
    if (d < 0n) { n = -n; d = -d; }
    return { n, d };
  };
  const showFraction = (n, d) => (d === 1n ? n.toString() : n.toString() + '/' + d.toString());
  const mixedOf = (n, d) => {
    if (d === 1n) return n.toString();
    const neg = n < 0n;
    const a = bAbs(n);
    const whole = a / d;
    const rem = a % d;
    if (whole === 0n) return (neg ? '-' : '') + rem.toString() + '/' + d.toString();
    return (neg ? '-' : '') + whole.toString() + ' ' + rem.toString() + '/' + d.toString();
  };

  /* =====================================================================
     1. Actual Cash Value Calculator
     ===================================================================== */
  add({
    id: 'actual-cash-value-calculator',
    group: 'Finance',
    name: 'Actual Cash Value Calculator',
    desc: 'Estimates the depreciated (actual cash) value of an insured item from replacement cost, age, useful life, salvage value and depreciation method.',
    fields: [
      { k: 'cost', l: 'Replacement cost', t: 'number', v: '12000', step: '0.01' },
      { k: 'age', l: 'Age (years)', t: 'number', v: '3', step: '0.5' },
      { k: 'life', l: 'Useful life (years)', t: 'number', v: '10', step: '1' },
      { k: 'salvage', l: 'Salvage value at end of life', t: 'number', v: '1000', step: '0.01' },
      { k: 'method', l: 'Depreciation method', t: 'select', v: 'Straight-line', opts: ['Straight-line', 'Double declining balance', 'Sum-of-years-digits'] }
    ],
    run(vals) {
      const cost = num(vals.cost, 0);
      const life = Math.round(num(vals.life, 1));
      const salvage = clamp(num(vals.salvage, 0), 0, cost);
      const age = clamp(num(vals.age, 0), 0, 99);
      const method = String(vals.method || 'Straight-line');
      if (!(cost > 0)) return 'Enter a replacement cost greater than zero.';
      if (!(life > 0)) return 'Useful life must be at least 1 year.';

      const schedule = (kind) => {
        const out = [];
        let book = cost;
        const denom = life * (life + 1) / 2;
        for (let y = 1; y <= life; y++) {
          let dep = 0;
          if (kind === 'Straight-line') dep = (cost - salvage) / life;
          else if (kind === 'Double declining balance') dep = book * (2 / life);
          else dep = (cost - salvage) * ((life - y + 1) / denom);
          const floor = salvage;
          if (book - dep < floor) dep = book - floor;
          if (dep < 0) dep = 0;
          book -= dep;
          out.push({ y, dep, book });
        }
        return out;
      };
      const pick = (kind) => {
        const s = schedule(kind);
        const whole = Math.floor(age);
        const frac = age - whole;
        const cum = s.slice(0, whole).reduce((t, r) => t + r.dep, 0);
        const nextDep = whole < life ? s[whole].dep : 0;
        const acv = Math.max(salvage, cost - cum - frac * nextDep);
        return { s, acv, cum: cost - acv, whole, frac };
      };
      const main = pick(method);
      const lines = [];
      lines.push(heading('ACTUAL CASH VALUE'));
      lines.push(row(['Replacement cost', money(cost)], [-24, 14]));
      lines.push(row(['Age', nf(age) + ' years'], [-24, 14]));
      lines.push(row(['Useful life', life + ' years'], [-24, 14]));
      lines.push(row(['Salvage value', money(salvage)], [-24, 14]));
      lines.push(row(['Method', method], [-24, 14]));
      lines.push('');
      lines.push('Depreciation schedule (' + method + ')');
      lines.push(row(['Year', 'Depreciation', 'Accumulated', 'Book value'], [-6, 14, 14, 14]));
      let acc = 0;
      main.s.forEach((r) => {
        acc += r.dep;
        lines.push(row([r.y, money(r.dep), money(acc), money(r.book)], [-6, 14, 14, 14]));
      });
      lines.push('');
      lines.push('RESULT');
      lines.push(row(['Actual cash value now', money(main.acv)], [-26, 14]));
      lines.push(row(['Depreciation to date', money(main.cum)], [-26, 14]));
      lines.push(row(['Value retained', pct(safeDiv(main.acv, cost, 0), 1)], [-26, 14]));
      lines.push(row(['ACV factor', nf(safeDiv(main.acv, cost, 0), 4)], [-26, 14]));
      lines.push('');
      lines.push('Check: ' + money(cost) + ' - ' + money(main.cum) + ' = ' + money(main.acv));
      lines.push('');
      lines.push('Comparison at the same age');
      ['Straight-line', 'Double declining balance', 'Sum-of-years-digits'].forEach((m) => {
        const r = pick(m);
        lines.push(row(['  ' + m, money(r.acv)], [-28, 14]));
      });
      lines.push('');
      lines.push('Note: true ACV is cost minus accumulated depreciation; once the');
      lines.push('item reaches its useful life its value is the salvage floor.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     2. Age Word Problem Solver
     ===================================================================== */
  add({
    id: 'age-word-problem-solver',
    group: 'Math',
    name: 'Age Word Problem Solver',
    desc: 'Solves classic age puzzles (age gaps, changing ratios, sums and differences) and shows the algebra plus a verification step.',
    fields: [
      { k: 'mode', l: 'Problem type', t: 'select', v: 'Older by N years', opts: ['Older by N years', 'Ratio now and in Y years', 'Sum and ratio now', 'Age gap and ratio now'] },
      { k: 'a', l: 'Younger age now', t: 'number', v: '30', step: '1' },
      { k: 'gap', l: 'Age gap (years)', t: 'number', v: '8', step: '1' },
      { k: 'n', l: 'Years from now to compare', t: 'number', v: '8', step: '1' },
      { k: 'r1a', l: 'Ratio now - first term', t: 'number', v: '3', step: '1' },
      { k: 'r1b', l: 'Ratio now - second term', t: 'number', v: '4', step: '1' },
      { k: 'y', l: 'Years later', t: 'number', v: '6', step: '1' },
      { k: 'r2a', l: 'Ratio later - first term', t: 'number', v: '5', step: '1' },
      { k: 'r2b', l: 'Ratio later - second term', t: 'number', v: '6', step: '1' },
      { k: 'sum', l: 'Sum of ages now', t: 'number', v: '48', step: '1' }
    ],
    run(vals) {
      const mode = String(vals.mode || 'Older by N years');
      const out = [];
      const show = (arr) => arr.forEach((l) => out.push(l));

      if (mode === 'Older by N years') {
        const a = num(vals.a, 0), gap = Math.abs(num(vals.gap, 0)), n = num(vals.n, 0);
        const b = a + gap;
        show([heading('AGE WORD PROBLEM: ONE PERSON IS N YEARS OLDER')]);
        show(['Given', '  Younger person now = ' + nf(a) + ' years',
          '  Age gap            = ' + nf(gap) + ' years',
          '  Comparison point   = ' + nf(n) + ' years from now', '']);
        show(['Set up', '  Older = younger + gap = ' + nf(a) + ' + ' + nf(gap) + ' = ' + nf(b)]);
        show(['Answer', '  Younger now = ' + nf(a) + ' years',
          '  Older now   = ' + nf(b) + ' years', '']);
        show(['In ' + nf(n) + ' years', '  Younger = ' + nf(a + n), '  Older   = ' + nf(b + n),
          '  Gap stays ' + nf(gap) + ' years: (' + nf(b + n) + ') - (' + nf(a + n) + ') = ' + nf(gap)]);
        const t = gap - a;
        out.push('');
        if (t > 0) {
          show(['When is the younger person half the older age?',
            '  ' + nf(a) + ' + t = (' + nf(a) + ' + ' + nf(gap) + ' + t) / 2',
            '  2t - t = ' + nf(gap) + ' - ' + nf(a) + '  ->  t = ' + nf(t) + ' years',
            '  Ages then: ' + nf(a + t) + ' and ' + nf(b + t)]);
        } else {
          show(['Half-age check', '  t = gap - younger = ' + nf(t) + ', which is not positive,',
            '  so that moment already passed (' + nf(Math.abs(t)) + ' years ago).']);
        }
      } else if (mode === 'Ratio now and in Y years') {
        const a1 = num(vals.r1a, 0), b1 = num(vals.r1b, 0);
        const a2 = num(vals.r2a, 0), b2 = num(vals.r2b, 0), y = num(vals.y, 0);
        show([heading('AGE WORD PROBLEM: RATIO CHANGES AFTER Y YEARS')]);
        show(['Given', '  Ages now in ratio ' + nf(a1) + ' : ' + nf(b1),
          '  After ' + nf(y) + ' years ratio becomes ' + nf(a2) + ' : ' + nf(b2), '']);
        const den = a1 * b2 - b1 * a2;
        show(['Set up', '  Ages now: ' + nf(a1) + 'k and ' + nf(b1) + 'k',
          '  (' + nf(a1) + 'k + ' + nf(y) + ') / (' + nf(b1) + 'k + ' + nf(y) + ') = ' + nf(a2) + ' / ' + nf(b2),
          '  ' + nf(b2) + '(' + nf(a1) + 'k + ' + nf(y) + ') = ' + nf(a2) + '(' + nf(b1) + 'k + ' + nf(y) + ')' ]);
        if (Math.abs(den) < 1e-12) {
          out.push('', 'The two ratios cannot both hold: the equations are parallel, so');
          out.push('there is no single pair of ages satisfying them.');
        } else {
          const k = (y * (a2 - b2)) / den;
          const x = a1 * k, z = b1 * k;
          show(['  k = y(a2 - b2) / (a1b2 - b1a2) = ' + nf(y) + 'x(' + nf(a2 - b2) + ') / ' + nf(den) + ' = ' + nf(k)]);
          show(['Answer', '  First person now = ' + nf(x) + ' years',
            '  Second person now = ' + nf(z) + ' years', '']);
          show(['Verification', '  Now: ' + nf(x) + ' : ' + nf(z) + ' = ' + nf(safeDiv(x, z, 0), 4),
            '  After ' + nf(y) + ' years: ' + nf(x + y) + ' : ' + nf(z + y) + ' = ' + nf(safeDiv(x + y, z + y, 0), 4),
            '  Target ratio ' + nf(a2) + '/' + nf(b2) + ' = ' + nf(safeDiv(a2, b2, 0), 4)]);
        }
      } else if (mode === 'Sum and ratio now') {
        const sum = num(vals.sum, 0), ra = num(vals.r1a, 1), rb = num(vals.r1b, 1);
        show([heading('AGE WORD PROBLEM: SUM AND RATIO')]);
        show(['Given', '  Sum of ages = ' + nf(sum), '  Ratio = ' + nf(ra) + ' : ' + nf(rb), '']);
        const total = ra + rb;
        if (total <= 0) {
          show(['Ratio terms must add to a positive number, so this ratio cannot be used.']);
        } else {
          const unit = sum / total;
          show(['Set up', '  Ages are ' + nf(ra) + 'k and ' + nf(rb) + 'k, so k(' + nf(ra) + ' + ' + nf(rb) + ') = ' + nf(sum),
            '  k = ' + nf(sum) + ' / ' + nf(total) + ' = ' + nf(unit)]);
          show(['Answer', '  First age  = ' + nf(unit * ra), '  Second age = ' + nf(unit * rb)]);
          show(['', 'Check: ' + nf(unit * ra) + ' + ' + nf(unit * rb) + ' = ' + nf(unit * ra + unit * rb),
            '       ' + nf(unit * ra) + ' : ' + nf(unit * rb) + ' = ' + nf(ra) + ' : ' + nf(rb)]);
        }
      } else {
        const gap = Math.abs(num(vals.gap, 0)), ra = num(vals.r1a, 1), rb = num(vals.r1b, 1);
        show([heading('AGE WORD PROBLEM: AGE GAP AND RATIO')]);
        show(['Given', '  Age gap = ' + nf(gap) + ' years', '  Ratio = ' + nf(ra) + ' : ' + nf(rb), '']);
        const diff = ra - rb;
        if (Math.abs(diff) < 1e-12) {
          show(['Equal ratio terms mean equal ages, which conflicts with a non-zero gap.']);
        } else {
          const unit = gap / diff;
          const older = Math.abs(unit * Math.max(ra, rb));
          const younger = Math.abs(unit * Math.min(ra, rb));
          show(['Set up', '  Older = ' + nf(Math.max(ra, rb)) + 'k, younger = ' + nf(Math.min(ra, rb)) + 'k',
            '  (' + nf(Math.max(ra, rb)) + ' - ' + nf(Math.min(ra, rb)) + ')k = ' + nf(gap),
            '  k = ' + nf(gap) + ' / ' + nf(Math.abs(diff)) + ' = ' + nf(Math.abs(unit))]);
          show(['Answer', '  Older person   = ' + nf(older) + ' years', '  Younger person = ' + nf(younger) + ' years']);
          show(['', 'Check: ' + nf(older) + ' - ' + nf(younger) + ' = ' + nf(older - younger) + ' and ratio ' + nf(safeDiv(older, younger, 0), 4)]);
        }
      }
      return out.join('\n');
    }
  });

  /* =====================================================================
     3. Base-N Calculator
     ===================================================================== */
  add({
    id: 'base-n-calculator',
    group: 'Math',
    name: 'Base-N Calculator',
    desc: 'Converts an integer between bases 2 and 36 with a place-value breakdown of every digit.',
    fields: [
      { k: 'value', l: 'Value', t: 'text', v: '255' },
      { k: 'base', l: 'Input base', t: 'select', v: '10', opts: ['2', '8', '10', '16', '36'] },
      { k: 'show', l: 'Bases to show (comma separated)', t: 'text', v: '2, 8, 10, 16' }
    ],
    run(vals) {
      const base = clamp(Math.round(num(vals.base, 10)), 2, 36);
      const raw = String(vals.value == null ? '' : vals.value).trim().replace(/[\s,_]/g, '');
      if (!raw) return 'Enter a value to convert.';
      const neg = raw.charAt(0) === '-';
      const body = (neg ? raw.slice(1) : raw).toUpperCase();
      if (!body) return 'Enter the digits of the value.';
      let v = 0n;
      const B = BigInt(base);
      for (let i = 0; i < body.length; i++) {
        const d = DIGITS.indexOf(body.charAt(i));
        if (d < 0 || d >= base) return 'Digit "' + body.charAt(i) + '" is not valid in base ' + base + '.';
        v = v * B + BigInt(d);
      }
      if (neg) v = -v;
      const toBase = (x, b) => {
        if (x === 0n) return '0';
        const s = bAbs(x);
        const BB = BigInt(b);
        let n = s, acc = '';
        while (n > 0n) {
          acc = DIGITS.charAt(Number(n % BB)) + acc;
          n /= BB;
        }
        return (x < 0n ? '-' : '') + acc;
      };
      const lines = [heading('BASE-N CONVERSION')];
      lines.push(kv('Input', raw + ' (base ' + base + ')', 16));
      lines.push(kv('Decimal value', groupInt(v.toString()), 16));
      lines.push('');
      lines.push('Conversions');
      const wanted = String(vals.show || '').split(/[,;\s]+/).map((s) => parseInt(s, 10)).filter((b) => b >= 2 && b <= 36);
      const bases = [2, 8, 10, 16, 36].concat(wanted).filter((b, i, arr) => arr.indexOf(b) === i).sort((a, b) => a - b);
      bases.forEach((b) => {
        const s = toBase(v, b);
        lines.push(row(['base ' + b, s.length > 60 ? s.slice(0, 57) + '...' : s], [-8, -46]));
      });
      lines.push('');
      lines.push('Digit place values in base ' + base);
      lines.push(row(['Place', 'Digit', 'Digit value', 'Weight', 'Contribution'], [-6, 6, 12, 22, 24]));
      const digits = body.split('');
      const total = digits.length;
      let sumCheck = 0n;
      digits.slice(0, 18).forEach((ch, i) => {
        const d = DIGITS.indexOf(ch);
        const power = total - 1 - i;
        const w = bPow(B, BigInt(power));
        const contrib = BigInt(d) * w;
        sumCheck += contrib;
        lines.push(row([power, d, d, w.toString(), contrib.toString()], [-6, 6, 12, 22, 24]));
      });
      if (total > 18) lines.push('  ... ' + (total - 18) + ' more positions (sum still verified)');
      lines.push('');
      const signed = neg ? -sumCheck : sumCheck;
      lines.push('Check: places sum to ' + groupInt(signed.toString()) + (signed === v ? ' - matches the input.' : ' - does not match.'));
      lines.push('Bit width in base 2: ' + toBase(bAbs(v), 2).length + ' bits');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     4. Big Number Calculator
     ===================================================================== */
  add({
    id: 'big-number-calculator',
    group: 'Math',
    name: 'Big Number Calculator',
    desc: 'Performs exact arbitrary-precision integer arithmetic (add, subtract, multiply, divide, power, factorial) and reports every digit.',
    fields: [
      { k: 'a', l: 'First number', t: 'text', v: '123456789012345678901234567890' },
      { k: 'op', l: 'Operation', t: 'select', v: 'Multiply (x)', opts: ['Add (+)', 'Subtract (-)', 'Multiply (x)', 'Integer divide', 'Modulo (remainder)', 'Power (A^B)', 'Factorial (A!)'] },
      { k: 'b', l: 'Second number', t: 'text', v: '98765432109876543210' }
    ],
    run(vals) {
      const op = String(vals.op || 'Multiply (x)');
      const A = safeParseBig(vals.a);
      const B = safeParseBig(vals.b);
      const lines = [heading('BIG NUMBER CALCULATOR')];
      if (A === null) return 'First number must be a whole number (digits only, sign allowed).';
      if (op !== 'Factorial (A!)' && B === null) return 'Second number must be a whole number (digits only, sign allowed).';
      const aStr = A.toString();
      const bStr = B === null ? '' : B.toString();
      let result = 0n, expr = '';
      if (op === 'Add (+)') { result = A + B; expr = aStr + ' + ' + bStr; }
      else if (op === 'Subtract (-)') { result = A - B; expr = aStr + ' - ' + bStr; }
      else if (op === 'Multiply (x)') { result = A * B; expr = aStr + ' x ' + bStr; }
      else if (op === 'Integer divide') {
        if (B === 0n) return 'Cannot divide by zero. Enter a non-zero second number.';
        result = A / B;
        expr = aStr + ' / ' + bStr;
        const rem = A % B;
        lines.push('Quotient (truncated toward zero) with remainder ' + rem.toString() + '.');
      } else if (op === 'Modulo (remainder)') {
        if (B === 0n) return 'Cannot take a remainder with a zero divisor.';
        result = A % B;
        expr = aStr + ' mod ' + bStr;
      } else if (op === 'Power (A^B)') {
        if (B < 0n) return 'Exponent must be zero or positive for exact integer powers.';
        if (B > 20000n) return 'Exponent too large; use 20000 or less.';
        const digitsEst = bAbs(A).toString().length * Number(B);
        if (digitsEst > 40000) return 'Result would exceed 40,000 digits; reduce the exponent.';
        result = bPow(A, B);
        expr = aStr + ' ^ ' + bStr;
      } else {
        if (A < 0n) return 'Factorial needs a non-negative whole number.';
        if (A > 3000n) return 'Factorial capped at 3000 so the page stays responsive.';
        let r = 1n;
        for (let i = 2n; i <= A; i++) r *= i;
        result = r;
        expr = aStr + '!';
      }
      const rs = result.toString();
      const digitCount = bAbs(result).toString().length;
      const digitSum = bAbs(result).toString().split('').reduce((t, c) => t + Number(c), 0);
      lines.push('Expression: ' + (expr.length > 90 ? expr.slice(0, 87) + '...' : expr));
      lines.push('');
      lines.push('Result (exact)');
      if (rs.length <= 1200) {
        lines.push(groupInt(rs).replace(/,/g, ' '));
      } else {
        lines.push(rs.slice(0, 600) + ' ... ' + rs.slice(-200));
        lines.push('(' + rs.length + ' digits; only 800 shown)');
      }
      lines.push('');
      lines.push(heading('RESULT DETAILS'));
      lines.push(kv('Sign', result < 0n ? 'negative' : (result === 0n ? 'zero' : 'positive'), 24));
      lines.push(kv('Digits (absolute value)', digitCount, 24));
      lines.push(kv('Digit sum', digitSum, 24));
      lines.push(kv('Scientific notation', bigToSci(result), 24));
      lines.push(kv('Short-scale name', bigName(result), 24));
      lines.push(kv('Digits of A', bAbs(A).toString().length, 24));
      if (B !== null && op !== 'Factorial (A!)') lines.push(kv('Digits of B', bAbs(B).toString().length, 24));
      if (result !== 0n && A !== 0n && B !== null && op === 'Multiply (x)') {
        lines.push('');
        lines.push('Digit check: len(A) + len(B) = ' + (bAbs(A).toString().length + bAbs(B).toString().length) + ', result has ' + digitCount + ' digits (may be one less after carrying).');
      }
      return lines.join('\n');
    }
  });

  /* =====================================================================
     5. Capitalization Rate Calculator
     ===================================================================== */
  add({
    id: 'capitalization-rate-calculator',
    group: 'Finance',
    name: 'Capitalization Rate Calculator',
    desc: 'Solves the cap rate relationship: net operating income divided by property value, returning whichever of the three figures you leave out.',
    fields: [
      { k: 'solve', l: 'Solve for', t: 'select', v: 'Capitalization rate', opts: ['Capitalization rate', 'Property value', 'Net operating income'] },
      { k: 'noi', l: 'Net operating income (per year)', t: 'number', v: '48000', step: '100' },
      { k: 'value', l: 'Property value', t: 'number', v: '600000', step: '1000' },
      { k: 'rate', l: 'Cap rate (%)', t: 'number', v: '8', step: '0.1' }
    ],
    run(vals) {
      const solve = String(vals.solve || 'Capitalization rate');
      const noi = num(vals.noi, 0);
      const value = num(vals.value, 0);
      const ratePct = num(vals.rate, 0);
      const rate = ratePct / 100;
      const lines = [heading('CAPITALIZATION RATE')];
      lines.push('Formula: cap rate = net operating income / property value');
      lines.push('         value = NOI / cap rate        NOI = value x cap rate');
      lines.push('');
      let cav = 0, vv = 0, nn = 0, label = '';
      if (solve === 'Capitalization rate') {
        if (value <= 0) return 'Property value must be greater than zero to find a cap rate.';
        cav = safeDiv(noi, value, 0);
        vv = value; nn = noi; label = 'Cap rate';
        lines.push('Working: ' + money(noi) + ' / ' + money(value) + ' = ' + nf(cav, 6));
        lines.push('Cap rate = ' + nf(cav * 100, 3) + '%');
      } else if (solve === 'Property value') {
        if (rate <= 0) return 'Cap rate must be greater than zero to value the property by income.';
        vv = safeDiv(noi, rate, 0);
        cav = rate; nn = noi; label = 'Property value';
        lines.push('Working: ' + money(noi) + ' / ' + nf(rate, 6) + ' = ' + money(vv));
        lines.push('Property value = ' + money(vv));
      } else {
        nn = value * rate;
        cav = rate; vv = value; label = 'Net operating income';
        lines.push('Working: ' + money(value) + ' x ' + nf(rate, 6) + ' = ' + money(nn));
        lines.push('Net operating income = ' + money(nn));
      }
      lines.push('');
      lines.push(heading('SUMMARY'));
      lines.push(row(['Net operating income', money(nn)], [-24, 16]));
      lines.push(row(['Property value', money(vv)], [-24, 16]));
      lines.push(row(['Cap rate', nf(cav * 100, 3) + '%'], [-24, 16]));
      lines.push(row(['Solved figure', label], [-24, 16]));
      lines.push(row(['Value per NOI dollar', nf(safeDiv(vv, nn, 0), 3) + 'x'], [-24, 16]));
      lines.push('');
      lines.push('Sensitivity (value at different cap rates)');
      const targets = [cav - 0.01, cav, cav + 0.01, cav + 0.02];
      targets.forEach((r) => {
        if (r <= 0) return;
        lines.push(row(['  ' + nf(r * 100, 2) + '%', money(safeDiv(nn, r, 0))], [-12, 16]));
      });
      lines.push('');
      lines.push('Lower cap rates mean a higher price for the same income; higher cap');
      lines.push('rates mean a cheaper price and a larger yield.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     6. Cm to Feet and Inches Converter
     ===================================================================== */
  add({
    id: 'cm-to-feet-and-inches-converter',
    group: 'Unit Converters',
    name: 'Cm to Feet and Inches Converter',
    desc: 'Converts centimetres to feet, inches and a rounded inch fraction, with the arithmetic shown.',
    fields: [
      { k: 'cm', l: 'Centimetres', t: 'number', v: '180', step: '0.1' },
      { k: 'round', l: 'Inch rounding', t: 'select', v: '1/16 in', opts: ['1/2 in', '1/4 in', '1/8 in', '1/16 in', '1/32 in', 'Decimal inches'] }
    ],
    run(vals) {
      const cm = num(vals.cm, 0);
      const roundMode = String(vals.round || '1/16 in');
      if (!(cm >= 0)) return 'Enter a centimetre value of zero or more.';
      const totalIn = cm / 2.54;
      let feet = Math.floor(totalIn / 12);
      let inches = totalIn - feet * 12;
      const lines = [heading('CENTIMETRES TO FEET AND INCHES')];
      lines.push('Input: ' + nf(cm, 4) + ' cm');
      lines.push('');
      lines.push('Steps');
      lines.push('  1 inch = 2.54 cm, so inches = cm / 2.54');
      lines.push('  ' + nf(cm, 4) + ' / 2.54 = ' + nf(totalIn, 6) + ' in');
      lines.push('  feet = floor(' + nf(totalIn, 6) + ' / 12) = ' + feet);
      lines.push('  inches = ' + nf(totalIn, 6) + ' - ' + feet + ' x 12 = ' + nf(inches, 6));
      let inchText = nf(inches, 3) + ' in';
      if (roundMode !== 'Decimal inches') {
        const den = parseInt(roundMode.split('/')[1], 10) || 16;
        const units = Math.round(inches * den);
        let whole = Math.floor(units / den);
        let rem = units - whole * den;
        if (whole >= 12) { feet += 1; whole -= 12; }
        const g = (() => { let a = rem, b = den; while (b) { const t = a % b; a = b; b = t; } return a || 1; })();
        const rn = rem / g, rd = den / g;
        inchText = whole + (rn > 0 ? ' ' + rn + '/' + rd : '') + ' in';
        lines.push('');
        lines.push('Rounded inch fraction: ' + (rn > 0 ? rn + '/' + rd : '0') + ' (nearest ' + roundMode + ')');
        inches = whole + rn / rd;
      }
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push('  ' + nf(cm, 4) + ' cm = ' + feet + ' ft ' + inchText);
      lines.push('  ' + nf(cm, 4) + ' cm = ' + nf(cm / 30.48, 4) + ' ft');
      lines.push('  ' + nf(cm, 4) + ' cm = ' + nf(totalIn, 4) + ' in');
      lines.push('  ' + nf(cm, 4) + ' cm = ' + nf(cm / 100, 4) + ' m');
      lines.push('');
      lines.push('Visual check (each mark is about 10 cm, total ' + nf(cm / 100, 2) + ' m)');
      lines.push('  ' + bar(cm / 250, 25) + ' ' + nf(cm / 250 * 100, 1) + '% of 2.5 m');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     7. Feet and Inches to Cm Converter
     ===================================================================== */
  add({
    id: 'feet-and-inches-to-cm-converter',
    group: 'Unit Converters',
    name: 'Feet and Inches to Cm Converter',
    desc: 'Combines feet and inches into centimetres, metres and millimetres with the full conversion working.',
    fields: [
      { k: 'feet', l: 'Feet', t: 'number', v: '5', step: '1' },
      { k: 'inches', l: 'Inches', t: 'number', v: '10', step: '0.25' }
    ],
    run(vals) {
      const ft = num(vals.feet, 0);
      const inch = num(vals.inches, 0);
      if (ft < 0 || inch < 0) return 'Enter feet and inches as zero or positive values.';
      const totalIn = ft * 12 + inch;
      const cm = totalIn * 2.54;
      const lines = [heading('FEET AND INCHES TO CENTIMETRES')];
      lines.push('Input: ' + nf(ft) + ' ft ' + nf(inch) + ' in');
      lines.push('');
      lines.push('Steps');
      lines.push('  1. Total inches = ' + nf(ft) + ' x 12 + ' + nf(inch) + ' = ' + nf(totalIn) + ' in');
      lines.push('  2. 1 inch = 2.54 cm');
      lines.push('  3. Centimetres = ' + nf(totalIn) + ' x 2.54 = ' + nf(cm, 4));
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(row(['Centimetres', nf(cm, 4) + ' cm'], [-18, 20]));
      lines.push(row(['Metres', nf(cm / 100, 4) + ' m'], [-18, 20]));
      lines.push(row(['Millimetres', nf(cm * 10, 2) + ' mm'], [-18, 20]));
      lines.push(row(['Total inches', nf(totalIn, 4) + ' in'], [-18, 20]));
      lines.push(row(['Total feet', nf(totalIn / 12, 4) + ' ft'], [-18, 20]));
      lines.push(row(['Yards', nf(totalIn / 36, 4) + ' yd'], [-18, 20]));
      lines.push('');
      lines.push('Height context: ' + nf(cm / 100, 3) + ' m is ' + nf(cm / 200 * 100, 1) + '% of 2 m,');
      lines.push('and ' + nf(cm / 170 * 100, 1) + '% of a 1.70 m adult height.');
      lines.push('  ' + bar(cm / 220, 25) + ' share of 2.2 m');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     8. File Size Converter
     ===================================================================== */
  add({
    id: 'file-size-converter',
    group: 'Unit Converters',
    name: 'File Size Converter',
    desc: 'Converts a storage size between bits, bytes and the decimal (1000) and binary (1024) unit families.',
    fields: [
      { k: 'size', l: 'Size', t: 'number', v: '1.5', step: '0.001' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'MB', opts: ['bit', 'B', 'KB', 'MB', 'GB', 'TB', 'KiB', 'MiB', 'GiB', 'TiB'] },
      { k: 'standard', l: 'Interpret KB / MB / GB as', t: 'select', v: 'Decimal (1000)', opts: ['Decimal (1000)', 'Binary (1024)'] }
    ],
    run(vals) {
      const size = num(vals.size, 0);
      const unit = String(vals.unit || 'MB');
      const binary = String(vals.standard || '').indexOf('Binary') === 0;
      if (size < 0) return 'Enter a size of zero or more.';
      const k = binary ? 1024 : 1000;
      const mult = {
        'bit': 1 / 8, 'B': 1,
        'KB': k, 'MB': k * k, 'GB': k * k * k, 'TB': k * k * k * k,
        'KiB': 1024, 'MiB': 1024 * 1024, 'GiB': 1024 * 1024 * 1024, 'TiB': 1024 * 1024 * 1024 * 1024
      };
      const factor = mult[unit];
      if (!factor) return 'Choose a supported unit.';
      const bytes = size * factor;
      const lines = [heading('FILE SIZE CONVERSION')];
      lines.push('Input: ' + nf(size, 6) + ' ' + unit + ' (1 ' + unit + ' = ' + (unit === 'bit' ? '1/8 byte' : nf(factor, 0) + ' bytes') + ')');
      lines.push('Decimal standard uses 1000 per step; binary standard uses 1024 per step.');
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(kv('Bits', nf(bytes * 8, 2), 10));
      lines.push(kv('Bytes', nf(bytes, 2), 10));
      lines.push('');
      lines.push(row(['Unit', 'Per 1000 steps', 'Per 1024 steps'], [-10, 18, 18]));
      ['KB', 'MB', 'GB', 'TB'].forEach((u, i) => {
        const dec = bytes / Math.pow(1000, i + 1);
        const bin = bytes / Math.pow(1024, i + 1);
        lines.push(row([u, nf(dec, 6), nf(bin, 6)], [-10, 20, 20]));
      });
      lines.push('');
      lines.push(row(['IEC name', 'Value'], [-10, 20]));
      lines.push(row(['KiB', nf(bytes / 1024, 6)], [-10, 20]));
      lines.push(row(['MiB', nf(bytes / Math.pow(1024, 2), 6)], [-10, 20]));
      lines.push(row(['GiB', nf(bytes / Math.pow(1024, 3), 6)], [-10, 20]));
      lines.push(row(['TiB', nf(bytes / Math.pow(1024, 4), 6)], [-10, 20]));
      lines.push('');
      lines.push('The same data reads larger in decimal units than in binary units:');
      lines.push('  ' + nf(bytes / Math.pow(1000, 2), 6) + ' MB (1000-based) vs ' + nf(bytes / Math.pow(1024, 2), 6) + ' MiB (1024-based).');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     9. kg to lbs Converter
     ===================================================================== */
  add({
    id: 'kg-to-lbs-converter',
    group: 'Unit Converters',
    name: 'kg to lbs Converter',
    desc: 'Converts kilograms to pounds, pounds-and-ounces, stones and grams with the exact factor shown.',
    fields: [
      { k: 'kg', l: 'Kilograms', t: 'number', v: '70', step: '0.1' }
    ],
    run(vals) {
      const kg = num(vals.kg, 0);
      if (kg < 0) return 'Enter a weight of zero or more kilograms.';
      const lb = kg * 2.2046226218487757;
      const lbWhole = Math.floor(lb);
      const oz = (lb - lbWhole) * 16;
      const st = lb / 14;
      const stWhole = Math.floor(st);
      const stLb = lb - stWhole * 14;
      const lines = [heading('KILOGRAMS TO POUNDS')];
      lines.push('Input: ' + nf(kg, 4) + ' kg');
      lines.push('');
      lines.push('Steps');
      lines.push('  1 kg = 2.2046226218487757 lb (exact by definition of the international pound)');
      lines.push('  ' + nf(kg, 4) + ' x 2.2046226218 = ' + nf(lb, 6));
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(row(['Pounds', nf(lb, 4) + ' lb'], [-16, 22]));
      lines.push(row(['Pounds + ounces', lbWhole + ' lb ' + nf(oz, 2) + ' oz'], [-16, 22]));
      lines.push(row(['Stones + pounds', stWhole + ' st ' + nf(stLb, 2) + ' lb'], [-16, 22]));
      lines.push(row(['Ounces', nf(lb * 16, 3) + ' oz'], [-16, 22]));
      lines.push(row(['Grams', nf(kg * 1000, 2) + ' g'], [-16, 22]));
      lines.push(row(['Metric tonnes', nf(kg / 1000, 6) + ' t'], [-16, 22]));
      lines.push('');
      lines.push('Comparison: ' + nf(kg, 2) + ' kg = ' + nf(lb, 2) + ' lb, about ' + nf(lb / 150, 2) + ' times a 150 lb adult');
      lines.push('and ' + nf(lb / 8, 2) + ' times a standard 8 lb bag of potatoes.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     10. Lbs to Kg Converter
     ===================================================================== */
  add({
    id: 'lbs-to-kg-converter',
    group: 'Unit Converters',
    name: 'Lbs to Kg Converter',
    desc: 'Converts pounds to kilograms, grams and stones with a step-by-step calculation and a visual scale.',
    fields: [
      { k: 'lb', l: 'Pounds', t: 'number', v: '150', step: '0.1' }
    ],
    run(vals) {
      const lb = num(vals.lb, 0);
      if (lb < 0) return 'Enter a weight of zero or more pounds.';
      const kg = lb * 0.45359237;
      const st = Math.floor(lb / 14);
      const stRem = lb - st * 14;
      const lines = [heading('POUNDS TO KILOGRAMS')];
      lines.push('Input: ' + nf(lb, 4) + ' lb');
      lines.push('');
      lines.push('Steps');
      lines.push('  1 lb = 0.45359237 kg exactly');
      lines.push('  ' + nf(lb, 4) + ' x 0.45359237 = ' + nf(kg, 6) + ' kg');
      lines.push('  grams = ' + nf(kg, 6) + ' x 1000 = ' + nf(kg * 1000, 2) + ' g');
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(row(['Kilograms', nf(kg, 4) + ' kg'], [-16, 22]));
      lines.push(row(['Grams', nf(kg * 1000, 2) + ' g'], [-16, 22]));
      lines.push(row(['Milligrams', nf(kg * 1e6, 0) + ' mg'], [-16, 22]));
      lines.push(row(['Stones + pounds', st + ' st ' + nf(stRem, 2) + ' lb'], [-16, 22]));
      lines.push(row(['Ounces', nf(lb * 16, 3) + ' oz'], [-16, 22]));
      lines.push(row(['Metric tonnes', nf(kg / 1000, 6) + ' t'], [-16, 22]));
      lines.push('');
      lines.push('Scale (each block is about 10 kg, up to 100 kg)');
      lines.push('  ' + bar(kg / 100, 25) + ' ' + nf(kg, 2) + ' kg');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     11. First n Digits of Pi
     ===================================================================== */
  const piMachin = (digits) => {
    const guard = 25;
    const one = bPow(10n, BigInt(digits + guard));
    const arctanInv = (x) => {
      const X = BigInt(x);
      const x2 = X * X;
      let term = one / X;
      let sum = term;
      let k = 1;
      while (term !== 0n) {
        term /= x2;
        const t = term / BigInt(2 * k + 1);
        if (t === 0n) break;
        sum += (k % 2 === 1) ? -t : t;
        k++;
      }
      return sum;
    };
    return 16n * arctanInv(5) - 4n * arctanInv(239);
  };
  add({
    id: 'first-n-digits-of-pi',
    group: 'Math',
    name: 'First n Digits of Pi',
    desc: 'Generates the decimal expansion of pi with an exact integer Machin formula and reports digit frequencies.',
    fields: [
      { k: 'digits', l: 'Digits after the decimal point (max 1000)', t: 'number', v: '50', step: '1' }
    ],
    run(vals) {
      const want = clamp(Math.round(num(vals.digits, 20)), 1, 1000);
      const guard = 25;
      const scaled = piMachin(want);
      const one = bPow(10n, BigInt(want + guard));
      const intPart = scaled / one;
      const fracAll = (scaled % one).toString().padStart(want + guard, '0');
      const frac = fracAll.slice(0, want);
      const piStr = intPart.toString() + '.' + frac;
      const known = '3.14159265358979323846264338327950288419716939937510';
      const match = piStr.slice(0, Math.min(known.length, piStr.length)) === known.slice(0, Math.min(known.length, piStr.length));
      const lines = [heading('FIRST ' + want + ' DIGITS OF PI')];
      lines.push('Method: Machin formula pi = 16*arctan(1/5) - 4*arctan(1/239),');
      lines.push('computed with integer arithmetic scaled by 10^' + (want + guard) + ' (25 guard digits).');
      lines.push('');
      lines.push('pi = ' + piStr);
      lines.push('');
      lines.push('Grouped in tens:');
      for (let i = 0; i < frac.length; i += 50) {
        lines.push('  ' + frac.slice(i, i + 50));
      }
      lines.push('');
      lines.push(heading('DIGIT FREQUENCY (decimal part)'));
      const freq = new Array(10).fill(0);
      frac.split('').forEach((c) => { freq[Number(c)] += 1; });
      lines.push(row(['Digit', 'Count', 'Share'], [-6, 8, 10]));
      freq.forEach((c, d) => {
        lines.push(row([d, c, nf(safeDiv(c, frac.length, 0) * 100, 2) + '%'], [-6, 8, 10]));
      });
      let mostD = 0, leastD = 0;
      freq.forEach((c, d) => { if (c > freq[mostD]) mostD = d; if (c < freq[leastD]) leastD = d; });
      lines.push('');
      lines.push('Total decimal digits examined: ' + frac.length);
      lines.push('Most frequent digit: ' + mostD + ' (' + freq[mostD] + ' times)');
      lines.push('Least frequent digit: ' + leastD + ' (' + freq[leastD] + ' times)');
      lines.push('Digits 0-9 each expected about ' + nf(frac.length / 10, 1) + ' times in a random expansion.');
      lines.push('');
      lines.push('Integrity check against the known prefix 3.1415926535...: ' + (match ? 'matches' : 'differs at some position'));
      return lines.join('\n');
    }
  });

  /* =====================================================================
     12. Is it a Prime Number?
     ===================================================================== */
  add({
    id: 'is-it-a-prime-number',
    group: 'Math',
    name: 'Is it a Prime Number?',
    desc: 'Tests an integer for primality with trial division and Miller-Rabin, then explains the factors and nearby primes.',
    fields: [
      { k: 'n', l: 'Number to test', t: 'text', v: '97' }
    ],
    run(vals) {
      const raw = String(vals.n == null ? '' : vals.n).trim();
      if (!raw) return 'Enter a whole number to test.';
      const n = safeParseBig(raw);
      if (n === null) return 'Enter a whole number (no decimal point).';
      const lines = [heading('PRIMALITY TEST: ' + groupInt(n.toString()))];
      const neg = n < 0n;
      const abs = bAbs(n);
      lines.push('Value tested: ' + groupInt(n.toString()));
      lines.push('Absolute value: ' + groupInt(abs.toString()) + ' (' + abs.toString().length + ' digits)');
      lines.push('');
      if (abs < 2n) {
        lines.push('Result: NOT PRIME');
        lines.push('Reason: by definition primes are greater than 1, and ' + abs.toString() + ' is not.');
        lines.push('');
        lines.push('Nearest primes: ' + (isPrimeBig(2n) ? '2' : '2') + ' and 3');
        return lines.join('\n');
      }
      const prime = isPrimeBig(abs);
      const deterministic = abs < 3317044064679887385961981n;
      lines.push('Result: ' + (prime ? 'PRIME' : 'NOT PRIME'));
      lines.push('');
      lines.push(heading('TESTS PERFORMED'));
      lines.push('  1. Checked small primes 2, 3, 5, 7, 11, ..., 37 for divisibility.');
      const smallHits = [];
      [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n].forEach((p) => {
        if (abs === p) return;
        if (abs % p === 0n) smallHits.push(p.toString());
      });
      lines.push('     Divisors found among them: ' + (smallHits.length ? smallHits.join(', ') : 'none'));
      lines.push('  2. Miller-Rabin test with bases 2..37 (' + (deterministic ? 'deterministic for this size' : 'probabilistic for this size') + ').');
      lines.push('');
      const digitSum = abs.toString().split('').reduce((t, c) => t + Number(c), 0);
      lines.push(heading('NUMBER FACTS'));
      lines.push(kv('Digit sum', digitSum));
      lines.push(kv('Divisible by 2', abs % 2n === 0n ? 'yes' : 'no'));
      lines.push(kv('Divisible by 3', digitSum % 3 === 0 ? 'yes' : 'no'));
      lines.push(kv('Divisible by 5', abs % 5n === 0n ? 'yes' : 'no'));
      lines.push(kv('Ends in', abs.toString().slice(-1)));
      lines.push(kv('Square root limit', nf(Math.sqrt(Number(abs)), 3) + (abs > 9007199254740991n ? ' (approximate)' : '')));
      lines.push('');
      if (!prime) {
        lines.push(heading('FACTORISATION'));
        let rem = abs;
        const factors = [];
        let steps = 0;
        const limit = 2000000;
        for (let p = 2n; p * p <= rem && p <= BigInt(limit); p += (p === 2n ? 1n : 2n)) {
          steps++;
          while (rem % p === 0n) { factors.push(p.toString()); rem /= p; }
        }
        if (rem > 1n) factors.push(rem.toString());
        if (steps >= limit) {
          lines.push('  Trial division reached the cap; the remaining part may itself be composite.');
        }
        const counts = new Map();
        factors.forEach((f) => counts.set(f, (counts.get(f) || 0) + 1));
        const pretty = [];
        counts.forEach((c, f) => pretty.push(c > 1 ? f + '^' + c : f));
        lines.push('  ' + groupInt(abs.toString()) + ' = ' + pretty.join(' x '));
        lines.push('  Distinct prime factors: ' + counts.size);
        lines.push('  Total prime factors with multiplicity: ' + factors.length);
      } else {
        lines.push(heading('WHY IT IS PRIME'));
        lines.push('  No integer from 2 up to sqrt(' + abs.toString() + ') divides it evenly,');
        lines.push('  so it has exactly two divisors: 1 and itself.');
      }
      lines.push('');
      lines.push(heading('NEIGHBOURS ON THE NUMBER LINE'));
      let below = null, above = null;
      for (let k = 1n; k <= 4000n; k++) {
        if (below === null && abs - k >= 2n && isPrimeBig(abs - k)) below = abs - k;
        if (above === null && isPrimeBig(abs + k)) above = abs + k;
        if (below !== null && above !== null) break;
      }
      lines.push('  Nearest prime below: ' + (below === null ? 'not found in range' : below.toString()));
      lines.push('  Tested value       : ' + abs.toString() + (prime ? '  <- prime' : ''));
      lines.push('  Nearest prime above: ' + (above === null ? 'not found in range' : above.toString()));
      lines.push('');
      lines.push('  ' + (below === null ? '?' : below.toString().slice(-6)) + ' ... [ ' + abs.toString().slice(-6) + ' ] ... ' + (above === null ? '?' : above.toString().slice(-6)));
      return lines.join('\n');
    }
  });

  /* =====================================================================
     13. List of Prime Numbers
     ===================================================================== */
  add({
    id: 'list-of-prime-numbers',
    group: 'Math',
    name: 'List of Prime Numbers',
    desc: 'Lists every prime up to a chosen limit using a sieve, with counts, sums and twin-prime statistics.',
    fields: [
      { k: 'limit', l: 'Upper limit', t: 'number', v: '100', step: '1' }
    ],
    run(vals) {
      const raw = Math.round(num(vals.limit, 100));
      const limit = clamp(raw, 2, 100000);
      const sieve = new Uint8Array(limit + 1);
      sieve[0] = 1; sieve[1] = 1;
      for (let i = 2; i * i <= limit; i++) {
        if (!sieve[i]) for (let j = i * i; j <= limit; j += i) sieve[j] = 1;
      }
      const primes = [];
      for (let i = 2; i <= limit; i++) if (!sieve[i]) primes.push(i);
      const lines = [heading('PRIME NUMBERS UP TO ' + groupInt(limit))];
      if (raw > limit) lines.push('Requested ' + groupInt(raw) + ', capped at 100,000 to keep the page fast.');
      lines.push('Sieve of Eratosthenes: cross out multiples of each prime up to sqrt(' + groupInt(limit) + ') = ' + nf(Math.sqrt(limit), 2) + '.');
      lines.push('');
      const showCount = Math.min(primes.length, 400);
      lines.push(heading('PRIMES'));
      for (let i = 0; i < showCount; i += 10) {
        lines.push('  ' + primes.slice(i, i + 10).map((p) => String(p).padStart(7)).join(''));
      }
      if (primes.length > showCount) {
        lines.push('  ... ' + (primes.length - showCount) + ' more primes not printed (output capped at 400).');
      }
      lines.push('');
      lines.push(heading('SUMMARY'));
      lines.push(row(['Count of primes', groupInt(primes.length)], [-24, 18]));
      lines.push(row(['Largest prime', primes.length ? groupInt(primes[primes.length - 1]) : 'none'], [-24, 18]));
      lines.push(row(['Smallest prime', primes.length ? String(primes[0]) : 'none'], [-24, 18]));
      lines.push(row(['Sum of primes', groupInt(primes.reduce((t, p) => t + p, 0).toString())], [-24, 22]));
      lines.push(row(['Density', nf(safeDiv(primes.length, limit, 0) * 100, 2) + '% of integers'], [-24, 18]));
      lines.push(row(['Prime counting estimate x/ln(x)', nf(safeDiv(limit, Math.log(limit), 0), 1)], [-24, 18]));
      let twins = 0;
      for (let i = 1; i < primes.length; i++) if (primes[i] - primes[i - 1] === 2) twins++;
      lines.push(row(['Twin prime pairs', twins], [-24, 18]));
      lines.push('');
      lines.push('Note: 2 is the only even prime; every prime above 3 is 1 or 5 more than a multiple of 6.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     14. Log Base 10 Calculator
     ===================================================================== */
  add({
    id: 'log-base-10-calculator',
    group: 'Math',
    name: 'Log Base 10 Calculator',
    desc: 'Computes common logarithms or recovers x from log10(x), with each result tied back to a power of ten.',
    fields: [
      { k: 'mode', l: 'Mode', t: 'select', v: 'log10(x)', opts: ['log10(x)', 'Antilog: 10^x', 'Batch log10'] },
      { k: 'x', l: 'x', t: 'number', v: '1000', step: '0.001' },
      { k: 'batch', l: 'Batch values (comma separated)', t: 'text', v: '1, 10, 1000, 0.5, 250' }
    ],
    run(vals) {
      const mode = String(vals.mode || 'log10(x)');
      const x = num(vals.x, 0);
      const out = [];
      if (mode === 'log10(x)') {
        out.push(heading('LOG BASE 10'));
        if (!(x > 0)) return 'log10 is only defined for x greater than zero.';
        const y = Math.log10(x);
        out.push('Input: x = ' + nf(x, 6));
        out.push('');
        out.push('Working');
        out.push('  We need y such that 10^y = ' + nf(x, 6));
        out.push('  log10(' + nf(x, 6) + ') = ' + nf(y, 10));
        out.push('  10^' + nf(y, 6) + ' = ' + nf(Math.pow(10, y), 8) + ' (check)');
        out.push('');
        out.push(heading('RESULT'));
        out.push(row(['log10(x)', nf(y, 10)], [-14, 20]));
        out.push(row(['ln(x)', nf(Math.log(x), 10)], [-14, 20]));
        out.push(row(['log2(x)', nf(Math.log2(x), 10)], [-14, 20]));
        out.push(row(['Characteristic', Math.floor(y)], [-14, 20]));
        out.push(row(['Mantissa', nf(y - Math.floor(y), 10)], [-14, 20]));
        out.push(row(['Recovered x', nf(Math.pow(10, y), 8)], [-14, 20]));
        out.push('');
        out.push('The integer part tells the number of digits: ' + nf(x, 3) + ' has ' + (Math.floor(y) + 1) + ' digits before the decimal point.');
      } else if (mode === 'Antilog: 10^x') {
        out.push(heading('ANTILOG BASE 10'));
        const v = Math.pow(10, x);
        out.push('Input: exponent x = ' + nf(x, 6));
        out.push('');
        out.push('Working');
        out.push('  Antilog means 10^x');
        out.push('  10^' + nf(x, 6) + ' = ' + (Number.isFinite(v) ? nf(v, 10) : 'too large to display') );
        out.push('');
        out.push(heading('RESULT'));
        out.push(row(['10^x', Number.isFinite(v) ? nf(v, 10) : 'overflow'], [-14, 24]));
        out.push(row(['log10 of that', Number.isFinite(v) && v > 0 ? nf(Math.log10(v), 10) : 'n/a'], [-14, 24]));
        out.push(row(['Scientific form', Number.isFinite(v) && v !== 0 ? v.toExponential(6) : 'n/a'], [-14, 24]));
        out.push('');
        out.push('Check: log10(10^x) returns the original exponent ' + nf(x, 6) + '.');
      } else {
        out.push(heading('BATCH LOG BASE 10'));
        const arr = parseNums(vals.batch);
        if (!arr.length) return 'Enter one or more positive numbers, separated by commas.';
        out.push(row(['x', 'log10(x)', '10^log10(x)'], [-16, 16, 18]));
        let ok = 0, skipped = 0;
        arr.forEach((v) => {
          if (v > 0) {
            const y = Math.log10(v);
            out.push(row([nf(v, 6), nf(y, 8), nf(Math.pow(10, y), 6)], [-16, 16, 18]));
            ok++;
          } else {
            out.push(row([nf(v, 6), 'undefined', 'n/a'], [-16, 16, 18]));
            skipped++;
          }
        });
        out.push('');
        out.push('Computed ' + ok + ' value(s); skipped ' + skipped + ' non-positive value(s).');
        out.push('Rule: log10(10^k) = k, and log10(a x b) = log10(a) + log10(b).');
      }
      return out.join('\n');
    }
  });

  /* =====================================================================
     15. Logarithmic Equation Solver
     ===================================================================== */
  add({
    id: 'logarithmic-equation-solver',
    group: 'Math',
    name: 'Logarithmic Equation Solver',
    desc: 'Solves common logarithmic equation forms with any base, checking the domain and verifying the answer in the original equation.',
    fields: [
      { k: 'form', l: 'Equation form', t: 'select', v: 'log_b(A*x + C) = D', opts: ['log_b(A*x + C) = D', 'log_b(x) + log_b(x + K) = D', 'ln(x) + ln(x + K) = D', 'log_b(x) - log_b(x - K) = D'] },
      { k: 'b', l: 'Base b', t: 'number', v: '10', step: '1' },
      { k: 'A', l: 'A (coefficient)', t: 'number', v: '2', step: '1' },
      { k: 'C', l: 'C (constant)', t: 'number', v: '3', step: '1' },
      { k: 'K', l: 'K (offset)', t: 'number', v: '5', step: '1' },
      { k: 'D', l: 'D (right side)', t: 'number', v: '2', step: '0.1' }
    ],
    run(vals) {
      const form = String(vals.form || 'log_b(A*x + C) = D');
      const b = num(vals.b, 10);
      const A = num(vals.A, 1);
      const C = num(vals.C, 0);
      const K = num(vals.K, 0);
      const D = num(vals.D, 0);
      const out = [heading('LOGARITHMIC EQUATION')];
      const lg = (x, base) => (x > 0 ? Math.log(x) / Math.log(base) : null);

      if (form === 'log_b(A*x + C) = D') {
        out.push('Equation: log_' + nf(b) + '(' + nf(A) + 'x + ' + nf(C) + ') = ' + nf(D));
        if (!(b > 0) || Math.abs(b - 1) < 1e-12) return 'Base must be positive and not equal to 1.';
        if (Math.abs(A) < 1e-12) return 'A must be non-zero for this form.';
        const rhs = Math.pow(b, D);
        const x = (rhs - C) / A;
        out.push('');
        out.push('Steps');
        out.push('  1. Rewrite the logarithm as a power: ' + nf(A) + 'x + ' + nf(C) + ' = ' + nf(b) + '^' + nf(D));
        out.push('  2. ' + nf(b) + '^' + nf(D) + ' = ' + nf(rhs, 8));
        out.push('  3. ' + nf(A) + 'x = ' + nf(rhs, 8) + ' - ' + nf(C) + ' = ' + nf(rhs - C, 8));
        out.push('  4. x = ' + nf(rhs - C, 8) + ' / ' + nf(A) + ' = ' + nf(x, 8));
        out.push('');
        out.push(heading('DOMAIN CHECK'));
        const arg = A * x + C;
        out.push('  Argument ' + nf(A) + 'x + ' + nf(C) + ' = ' + nf(arg, 8));
        out.push('  Argument must be > 0: ' + (arg > 0 ? 'valid' : 'invalid - extraneous solution'));
        out.push('');
        out.push(heading('ANSWER'));
        out.push('  x = ' + nf(x, 8) + (arg > 0 ? '' : '  (rejected)'));
        if (arg > 0) out.push('  Verification: log_' + nf(b) + '(' + nf(arg, 6) + ') = ' + nf(lg(arg, b), 8));
      } else if (form === 'log_b(x) + log_b(x + K) = D') {
        if (!(b > 0) || Math.abs(b - 1) < 1e-12) return 'Base must be positive and not equal to 1.';
        out.push('Equation: log_' + nf(b) + '(x) + log_' + nf(b) + '(x + ' + nf(K) + ') = ' + nf(D));
        const rhs = Math.pow(b, D);
        out.push('');
        out.push('Steps');
        out.push('  1. Combine logs: log_' + nf(b) + '(x(x + ' + nf(K) + ')) = ' + nf(D));
        out.push('  2. x^2 + ' + nf(K) + 'x = ' + nf(b) + '^' + nf(D) + ' = ' + nf(rhs, 8));
        const disc = K * K + 4 * rhs;
        out.push('  3. Quadratic x^2 + ' + nf(K) + 'x - ' + nf(rhs, 8) + ' = 0');
        out.push('     discriminant = ' + nf(K) + '^2 + 4(' + nf(rhs, 8) + ') = ' + nf(disc, 8));
        const r1 = (-K + Math.sqrt(disc)) / 2;
        const r2 = (-K - Math.sqrt(disc)) / 2;
        out.push('     roots: x = ' + nf(r1, 8) + ' and x = ' + nf(r2, 8));
        out.push('');
        out.push(heading('DOMAIN CHECK'));
        out.push('  Need x > 0 and x + ' + nf(K) + ' > 0.');
        out.push('  x = ' + nf(r1, 8) + ': ' + (r1 > 0 && r1 + K > 0 ? 'valid' : 'rejected'));
        out.push('  x = ' + nf(r2, 8) + ': ' + (r2 > 0 && r2 + K > 0 ? 'valid' : 'rejected'));
        out.push('');
        out.push(heading('ANSWER'));
        const good = [r1, r2].filter((r) => r > 0 && r + K > 0);
        if (!good.length) out.push('  No valid solution in the domain.');
        good.forEach((g) => {
          out.push('  x = ' + nf(g, 8));
          out.push('    check: log(' + nf(g, 5) + ') + log(' + nf(g + K, 5) + ') = ' + nf((lg(g, b) || 0) + (lg(g + K, b) || 0), 8));
        });
      } else if (form === 'ln(x) + ln(x + K) = D') {
        out.push('Equation: ln(x) + ln(x + ' + nf(K) + ') = ' + nf(D));
        const rhs = Math.exp(D);
        out.push('');
        out.push('Steps');
        out.push('  1. Combine: ln(x(x + ' + nf(K) + ')) = ' + nf(D));
        out.push('  2. x^2 + ' + nf(K) + 'x = e^' + nf(D) + ' = ' + nf(rhs, 8));
        const disc = K * K + 4 * rhs;
        const r1 = (-K + Math.sqrt(disc)) / 2;
        const r2 = (-K - Math.sqrt(disc)) / 2;
        out.push('  3. discriminant = ' + nf(disc, 8) + ', roots ' + nf(r1, 8) + ' and ' + nf(r2, 8));
        out.push('');
        out.push(heading('DOMAIN CHECK'));
        out.push('  Need x > 0 and x + ' + nf(K) + ' > 0.');
        out.push('');
        out.push(heading('ANSWER'));
        const good = [r1, r2].filter((r) => r > 0 && r + K > 0);
        if (!good.length) out.push('  No valid solution in the domain.');
        good.forEach((g) => {
          out.push('  x = ' + nf(g, 8));
          out.push('    check: ln(' + nf(g, 6) + ') + ln(' + nf(g + K, 6) + ') = ' + nf(Math.log(g) + Math.log(g + K), 8));
        });
      } else {
        if (!(b > 0) || Math.abs(b - 1) < 1e-12) return 'Base must be positive and not equal to 1.';
        out.push('Equation: log_' + nf(b) + '(x) - log_' + nf(b) + '(x - ' + nf(K) + ') = ' + nf(D));
        if (!(K > 0)) {
          out.push('');
          out.push('This form expects K > 0 so that the log arguments can be positive.');
          return out.join('\n');
        }
        const rhs = Math.pow(b, D);
        if (Math.abs(rhs - 1) < 1e-12) {
          out.push('');
          out.push('If the right side is 0 the ratio of the arguments must be 1, which');
          out.push('makes log arguments equal and the equation has no solution with K > 0.');
          return out.join('\n');
        }
        out.push('');
        out.push('Steps');
        out.push('  1. Combine: log_' + nf(b) + '(x / (x - ' + nf(K) + ')) = ' + nf(D));
        out.push('  2. x / (x - ' + nf(K) + ') = ' + nf(b) + '^' + nf(D) + ' = ' + nf(rhs, 8));
        out.push('  3. x = ' + nf(rhs, 8) + '(x - ' + nf(K) + ')  ->  x(1 - ' + nf(rhs, 8) + ') = -' + nf(K) + ' x ' + nf(rhs, 8));
        const x = (K * rhs) / (rhs - 1);
        out.push('  4. x = ' + nf(K) + ' x ' + nf(rhs, 8) + ' / (' + nf(rhs, 8) + ' - 1) = ' + nf(x, 8));
        out.push('');
        out.push(heading('DOMAIN CHECK'));
        out.push('  x = ' + nf(x, 8) + ' must exceed ' + nf(K) + ': ' + (x > K ? 'valid' : 'rejected'));
        out.push('');
        out.push(heading('ANSWER'));
        if (x > K) {
          out.push('  x = ' + nf(x, 8));
          out.push('  check: log(' + nf(x, 6) + ') - log(' + nf(x - K, 6) + ') = ' + nf(lg(x, b) - lg(x - K, b), 8));
        } else {
          out.push('  No valid solution: the candidate falls outside the domain.');
        }
      }
      return out.join('\n');
    }
  });

  /* =====================================================================
     16. Long Multiplication Calculator
     ===================================================================== */
  add({
    id: 'long-multiplication-calculator',
    group: 'Math',
    name: 'Long Multiplication Calculator',
    desc: 'Shows every partial product, carry digit and the decimal placement for multiplying two numbers.',
    fields: [
      { k: 'a', l: 'First number', t: 'text', v: '345' },
      { k: 'b', l: 'Second number', t: 'text', v: '27' }
    ],
    run(vals) {
      const a = parseDecimal(vals.a);
      const b = parseDecimal(vals.b);
      if (!a) return 'First number must be a decimal number such as 345 or 12.5.';
      if (!b) return 'Second number must be a decimal number such as 27 or 0.75.';
      const A = bAbs(a.val), B = bAbs(b.val);
      if (A > 999999999999n || B > 999999999999n) return 'Please keep both numbers at or below 999,999,999,999.';
      const aDigits = A.toString();
      const bDigits = B.toString();
      const product = A * B;
      const pDigits = product.toString();
      const scale = a.scale + b.scale;
      const width = Math.max(pDigits.length, aDigits.length, bDigits.length) + 2;
      const lines = [heading('LONG MULTIPLICATION')];
      const sign = (a.neg !== b.neg) ? '-' : '';
      lines.push('Problem: ' + sign + decStr(A, a.scale) + ' x ' + decStr(B, b.scale));
      lines.push('Decimal places: ' + a.scale + ' in the first number + ' + b.scale + ' in the second = ' + scale);
      lines.push('Work with the integers ' + aDigits + ' and ' + bDigits + ' first.');
      lines.push('');
      lines.push(aDigits.padStart(width));
      lines.push(('x ' + bDigits).padStart(width));
      lines.push('-'.repeat(width));

      const partials = [];
      let running = 0n;
      for (let i = bDigits.length - 1; i >= 0; i--) {
        const d = Number(bDigits.charAt(i));
        const shift = bDigits.length - 1 - i;
        const part = A * BigInt(d) * bPow(10n, BigInt(shift));
        partials.push({ d, shift, part });
        lines.push((part.toString() + ' '.repeat(shift)).padStart(width) + '   (' + aDigits + ' x ' + d + (shift ? ', shifted ' + shift : '') + ')');
      }
      lines.push('-'.repeat(width));
      partials.forEach((p) => { running += p.part; });
      lines.push(running.toString().padStart(width));
      lines.push('');

      lines.push(heading('DIGIT-BY-DIGIT WORKING'));
      partials.forEach((p) => {
        const seq = [];
        let carry = 0;
        for (let j = aDigits.length - 1; j >= 0; j--) {
          const carryIn = carry;
          const prod = Number(aDigits.charAt(j)) * p.d + carryIn;
          seq.push(aDigits.charAt(j) + 'x' + p.d + (carryIn ? '+' + carryIn : '') + '=' + prod +
            (prod >= 10 ? ' (write ' + (prod % 10) + ', carry ' + Math.floor(prod / 10) + ')' : ''));
          carry = Math.floor(prod / 10);
        }
        if (carry) seq.push('carry ' + carry);
        lines.push('  x ' + p.d + (p.shift ? ' (placed ' + p.shift + ' to the left)' : '') + ': ' + seq.join('; '));
        lines.push('    partial product = ' + p.part.toString());
      });
      lines.push('');
      lines.push(heading('ADDING PARTIAL PRODUCTS'));
      let acc = 0n;
      partials.slice().reverse().forEach((p) => {
        acc += p.part;
        lines.push('  ' + p.part.toString().padStart(pDigits.length + 1) + '  running total ' + acc.toString());
      });
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push('  Integer product: ' + groupInt(product.toString()));
      lines.push('  Place the decimal point ' + scale + ' place(s) from the right:');
      const final = decStr(product, scale);
      lines.push('  ' + sign + final);
      lines.push('');
      lines.push('Check: ' + sign + decStr(A, a.scale) + ' x ' + decStr(B, b.scale) + ' = ' + sign + final);
      lines.push('Digit count of the product: ' + pDigits.length + ', digit sum: ' + pDigits.split('').reduce((t, c) => t + Number(c), 0));
      return lines.join('\n');
    }
  });

  /* =====================================================================
     17. Modulo Calculator
     ===================================================================== */
  add({
    id: 'modulo-calculator',
    group: 'Math',
    name: 'Modulo Calculator',
    desc: 'Finds the remainder of a division with integers, decimals or scientific notation and shows the full division identity.',
    fields: [
      { k: 'a', l: 'Dividend (a)', t: 'text', v: '17' },
      { k: 'b', l: 'Divisor (b)', t: 'text', v: '5' }
    ],
    run(vals) {
      const pa = parseDecimal(vals.a);
      const pb = parseDecimal(vals.b);
      if (!pa) return 'Dividend must be a number such as 17, -17 or 2.5e3.';
      if (!pb) return 'Divisor must be a number such as 5 or 0.75.';
      if (pb.val === 0n) return 'Division by zero is undefined; enter a non-zero divisor.';
      const scale = Math.max(pa.scale, pb.scale);
      const A = pa.val * bPow(10n, BigInt(scale - pa.scale));
      const B = pb.val * bPow(10n, BigInt(scale - pb.scale));
      const q = A / B;
      const r = A - q * B;
      const lines = [heading('MODULO (REMAINDER)')];
      lines.push('Compute ' + decStr(A, scale) + ' mod ' + decStr(B, scale));
      lines.push('Both numbers were scaled by 10^' + scale + ' so the division stays exact.');
      lines.push('');
      lines.push(heading('DIVISION STEPS'));
      lines.push('  Quotient = trunc(' + decStr(A, scale) + ' / ' + decStr(B, scale) + ') = ' + q.toString());
      lines.push('  Quotient x divisor = ' + q.toString() + ' x ' + decStr(B, scale) + ' = ' + decStr(q * B, scale));
      lines.push('  Remainder = ' + decStr(A, scale) + ' - ' + decStr(q * B, scale) + ' = ' + decStr(r, scale));
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(row(['a mod b', decStr(r, scale)], [-12, 20]));
      lines.push(row(['Integer quotient', q.toString()], [-12, 20]));
      lines.push(row(['Exact quotient', nf(Number(decStr(A, scale)) / Number(decStr(B, scale)), 10)], [-12, 22]));
      lines.push('');
      lines.push('Identity check: ' + decStr(A, scale) + ' = ' + q.toString() + ' x ' + decStr(B, scale) + ' + ' + decStr(r, scale));
      const floorQ = (A - (r < 0n ? (B > 0n ? B : -B) : 0n)) / B;
      if (r < 0n || B < 0n) {
        const fq = r < 0n ? q - 1n : q;
        const fr = A - fq * B;
        lines.push('');
        lines.push('Python-style (floor) modulo: ' + decStr(fr, scale) + ' with quotient ' + fq.toString());
        lines.push('Truncated modulo is what JavaScript % returns; floor modulo always');
        lines.push('takes the sign of the divisor.');
      } else {
        lines.push('');
        lines.push('Both values are non-negative, so truncated and floor modulo agree.');
      }
      lines.push('');
      const groupedPct = safeDiv(Number(q * B), Number(decStr(A, scale)) || 1, 0);
      lines.push('Visual: ' + decStr(A, scale) + ' = ' + decStr(q * B, scale) + ' (whole groups) + ' + decStr(r, scale) + ' (remainder)');
      lines.push('  ' + bar(groupedPct, 24) + ' ' + nf(groupedPct * 100, 1) + '% in whole groups');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     18. Multiple Fraction Calculator
     ===================================================================== */
  const tokenizeFractionExpr = (expr) => {
    let s = String(expr || '')
      .replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-')
      .replace(/\s+/g, '');
    if (!s) return null;
    if (s.charAt(0) === '-' || s.charAt(0) === '+') s = '0' + s;
    const tokens = [];
    let i = 0;
    let expectNumber = true;
    while (i < s.length) {
      const ch = s.charAt(i);
      if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
        if (expectNumber) {
          if (ch === '-') { tokens.push('0'); tokens.push('-'); }
          else if (ch === '+') { tokens.push('0'); tokens.push('+'); }
          else return null;
        } else {
          tokens.push(ch);
        }
        expectNumber = true;
        i++;
      } else {
        const m = /^(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?/.exec(s.slice(i));
        if (!m) return null;
        tokens.push(m[1] + (m[2] ? '/' + m[2] : ''));
        i += m[0].length;
        expectNumber = false;
      }
    }
    if (expectNumber) return null;
    return tokens;
  };
  const fracFromToken = (t) => {
    if (t.indexOf('/') >= 0) {
      const parts = t.split('/');
      const n = parseDecimal(parts[0]);
      const d = parseDecimal(parts[1]);
      if (!n || !d) return null;
      if (d.val === 0n) return null;
      let nn = n.val, dd = d.val;
      if (nn === 0n) return { n: 0n, d: 1n };
      const g = bGcd(nn, dd);
      nn /= g; dd /= g;
      if (dd < 0n) { nn = -nn; dd = -dd; }
      return { n: nn, d: dd };
    }
    const p = parseDecimal(t);
    if (!p) return null;
    return fractionOf(p.val, p.scale);
  };
  const fracAdd = (x, y) => {
    if (x.d === 1n && y.d === 1n) return { n: x.n + y.n, d: 1n };
    const d = bLcm(x.d, y.d);
    const n = x.n * (d / x.d) + y.n * (d / y.d);
    return fracFromToken(n.toString() + '/' + d.toString()) || { n, d };
  };
  const fracMul = (x, y) => {
    const n = x.n * y.n, d = x.d * y.d;
    if (n === 0n) return { n: 0n, d: 1n };
    const g = bGcd(n, d);
    return { n: n / g, d: d / g };
  };
  const fracDiv = (x, y) => (y.n === 0n ? null : fracMul(x, { n: y.d, d: y.n }));
  add({
    id: 'multiple-fraction-calculator',
    group: 'Math',
    name: 'Multiple Fraction Calculator',
    desc: 'Evaluates an expression of three or more fractions with correct operator precedence and exact reduced results.',
    fields: [
      { k: 'expr', l: 'Fraction expression', t: 'text', v: '1/2 + 2/3 - 3/4' }
    ],
    run(vals) {
      const tokens = tokenizeFractionExpr(vals.expr);
      if (!tokens) return 'Use an expression such as 1/2 + 2/3 - 3/4 with only numbers, +, -, * and /.';
      const items = [];
      for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t === '+' || t === '-' || t === '*' || t === '/') items.push({ op: t });
        else {
          const f = fracFromToken(t);
          if (!f) return 'Cannot read the fraction "' + t + '". Check for a zero denominator.';
          items.push({ frac: f, text: t });
        }
      }
      const count = items.filter((i) => i.frac).length;
      if (count < 2) return 'Enter at least two fractions, for example 1/2 + 1/3 + 1/6.';
      const lines = [heading('MULTIPLE FRACTION CALCULATOR')];
      lines.push('Expression: ' + String(vals.expr).trim());
      lines.push('Fractions found: ' + count);
      lines.push('');
      lines.push(heading('STEP 1 - MULTIPLICATION AND DIVISION FIRST'));
      const stage = [];
      let i2 = 0;
      while (i2 < items.length) {
        if (items[i2].frac && i2 + 1 < items.length && items[i2 + 1].op && (items[i2 + 1].op === '*' || items[i2 + 1].op === '/')) {
          let acc = items[i2].frac;
          let j = i2;
          const parts = [items[i2].text];
          while (j + 1 < items.length && items[j + 1].op && (items[j + 1].op === '*' || items[j + 1].op === '/')) {
            const op = items[j + 1].op;
            const rhs = items[j + 2];
            if (!rhs || !rhs.frac) return 'The expression ends with an operator; add another fraction.';
            const nxt = op === '*' ? fracMul(acc, rhs.frac) : fracDiv(acc, rhs.frac);
            if (!nxt) return 'Division by a fraction equal to zero is undefined.';
            acc = nxt;
            parts.push(rhs.text);
            j += 2;
          }
          stage.push({ frac: acc, text: showFraction(acc.n, acc.d), note: parts.join(' ') });
          i2 = j + 1;
        } else if (items[i2].op) {
          stage.push({ op: items[i2].op });
          i2++;
        } else {
          stage.push({ frac: items[i2].frac, text: showFraction(items[i2].frac.n, items[i2].frac.d), note: items[i2].text });
          i2++;
        }
      }
      let combined = 0;
      stage.forEach((s) => {
        if (s.op) return;
        if (s.note && s.note.indexOf(' ') >= 0) {
          lines.push('  ' + s.note + ' = ' + s.text);
          combined++;
        }
      });
      if (!combined) lines.push('  No multiplication or division here, so the order of the terms is unchanged.');
      lines.push('');
      lines.push('Reduced expression: ' + stage.map((s) => (s.op ? ' ' + s.op + ' ' : showFraction(s.frac.n, s.frac.d))).join(''));
      lines.push('');
      lines.push(heading('STEP 2 - ADDITION AND SUBTRACTION'));
      let acc = null;
      let first = true;
      let pending = '+';
      stage.forEach((s) => {
        if (s.op) { pending = s.op; return; }
        if (first) { acc = s.frac; first = false; return; }
        if (!acc) { acc = s.frac; return; }
        const before = showFraction(acc.n, acc.d);
        const rhs = s.frac;
        const lcd = bLcm(acc.d, rhs.d);
        if (lcd <= 1000000n) {
          const left = acc.n * (lcd / acc.d);
          const right = rhs.n * (lcd / rhs.d);
          lines.push('  ' + before + ' ' + pending + ' ' + showFraction(rhs.n, rhs.d) + '  (LCD ' + lcd.toString() + ')');
          lines.push('    = ' + left.toString() + '/' + lcd.toString() + ' ' + pending + ' ' + right.toString() + '/' + lcd.toString() + ' = ' + (pending === '-' ? left - right : left + right).toString() + '/' + lcd.toString());
        }
        acc = pending === '-' ? fracAdd(acc, { n: -rhs.n, d: rhs.d }) : fracAdd(acc, rhs);
        lines.push('    = ' + showFraction(acc.n, acc.d));
      });
      if (!acc) return 'No fractions to evaluate.';
      const dec = Number(acc.n) / Number(acc.d);
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push('  Exact fraction : ' + showFraction(acc.n, acc.d));
      lines.push('  Mixed number   : ' + mixedOf(acc.n, acc.d));
      lines.push('  Decimal        : ' + (Math.abs(dec) < 1e15 ? nf(dec, 10) : 'too large'));
      lines.push('  Percentage     : ' + (Math.abs(dec) < 1e9 ? nf(dec * 100, 4) + '%' : 'too large'));
      lines.push('');
      lines.push('Denominators used: ' + items.filter((x) => x.frac).map((x) => x.frac.d.toString()).join(', '));
      lines.push('Simplification used the exact greatest common divisor, so nothing is rounded.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     19. Multiplication Calculator
     ===================================================================== */
  add({
    id: 'multiplication-calculator',
    group: 'Math',
    name: 'Multiplication Calculator',
    desc: 'Multiplies any list of numbers, showing a running product, sign rules and a factor breakdown.',
    fields: [
      { k: 'nums', l: 'Numbers (commas, spaces or new lines)', t: 'textarea', v: '12, 15, 8', rows: 3 }
    ],
    run(vals) {
      const arr = parseNums(vals.nums);
      if (!arr.length) return 'Enter two or more numbers separated by commas, spaces or new lines.';
      if (arr.length === 1) return 'Add at least one more number to multiply.';
      const lines = [heading('MULTIPLICATION')];
      lines.push('Inputs: ' + arr.map((x) => nf(x, 8)).join(', '));
      lines.push('Count: ' + arr.length);
      lines.push('');
      lines.push(heading('RUNNING PRODUCT'));
      let acc = 1;
      arr.forEach((x, i) => {
        acc *= x;
        lines.push(row(['step ' + (i + 1), nf(x, 8), nf(acc, 10)], [-8, 16, 24]));
      });
      const product = acc;
      const negatives = arr.filter((x) => x < 0).length;
      const zeros = arr.filter((x) => x === 0).length;
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(kv('Product', nf(product, 10), 20));
      lines.push(kv('Scientific', Number.isFinite(product) && product !== 0 ? product.toExponential(6) : nf(product), 20));
      lines.push(kv('Sign', zeros ? 'zero' : (negatives % 2 ? 'negative' : 'positive'), 20));
      lines.push(kv('Negative factors', negatives, 20));
      lines.push('');
      lines.push('Sign rule: an ' + (negatives % 2 ? 'odd' : 'even') + ' number of negative factors gives a ' +
        (zeros ? 'zero' : (negatives % 2 ? 'negative' : 'positive')) + ' product.');
      lines.push('');
      const absStr = Math.abs(product).toString().replace('.', '');
      if (absStr.length < 30) {
        lines.push(heading('FACTOR NOTES'));
        arr.forEach((x) => {
          const f = [];
          let v = Math.abs(x);
          let isInt = Math.abs(v - Math.round(v)) < 1e-12;
          if (isInt && v <= 1e9 && v >= 1) {
            let n = Math.round(v);
            for (let p = 2; p * p <= n; p++) {
              while (n % p === 0) { f.push(p); n /= p; }
            }
            if (n > 1) f.push(n);
            lines.push('  ' + nf(x) + ' = ' + (f.length ? f.join(' x ') : '1') + (x < 0 ? '  (negative)' : ''));
          } else {
            lines.push('  ' + nf(x, 6) + ' is not an integer, so integer factors do not apply.');
          }
        });
      }
      lines.push('Product digit count: ' + String(Math.trunc(Math.abs(product))).replace(/[-.]/g, '').length);
      return lines.join('\n');
    }
  });

  /* =====================================================================
     20. Number of Digits Calculator
     ===================================================================== */
  add({
    id: 'number-of-digits',
    group: 'Math',
    name: 'Number of Digits Calculator',
    desc: 'Counts the digits of a number and breaks it into place values, digit frequencies and a digit sum.',
    fields: [
      { k: 'n', l: 'Number', t: 'text', v: '12345' }
    ],
    run(vals) {
      let raw = String(vals.n == null ? '' : vals.n).trim().replace(/[\s,_]/g, '');
      if (!raw) return 'Enter a number to inspect.';
      let neg = false;
      if (raw.charAt(0) === '-') { neg = true; raw = raw.slice(1); }
      if (raw.charAt(0) === '+') raw = raw.slice(1);
      if (!/^(\d+(\.\d*)?|\.\d+)$/.test(raw)) return 'Use digits only, optionally with a decimal point.';
      const dot = raw.indexOf('.');
      const ip = (dot < 0 ? raw : raw.slice(0, dot)) || '0';
      const fp = dot < 0 ? '' : raw.slice(dot + 1);
      const trimmedIp = ip.replace(/^0+(?=\d)/, '');
      const significant = (trimmedIp + fp).replace(/^0+(?=\d)/, '');
      const lines = [heading('NUMBER OF DIGITS')];
      lines.push('Input: ' + (neg ? '-' : '') + raw);
      lines.push('');
      lines.push(heading('COUNTS'));
      lines.push(kv('Digits in integer part', trimmedIp.length, 24));
      lines.push(kv('Digits after decimal', fp.length, 24));
      lines.push(kv('Significant digits', significant.length, 24));
      lines.push(kv('Sign', neg ? 'negative' : 'non-negative', 24));
      lines.push('');
      lines.push(heading('PLACE VALUES'));
      const ilen = trimmedIp.length;
      const pvRows = [];
      trimmedIp.split('').slice(0, 15).forEach((c, i) => {
        const power = ilen - 1 - i;
        const place = power === 0 ? 'ones' : (power === 1 ? 'tens' : (power === 2 ? 'hundreds' : '10^' + power));
        const placeVal = BigInt(c) * bPow(10n, BigInt(power));
        pvRows.push([c, place, groupInt(placeVal.toString())]);
      });
      fp.split('').slice(0, 8).forEach((c, i) => {
        pvRows.push([c, '10^-' + (i + 1), c + '/' + Math.pow(10, i + 1)]);
      });
      const vw = Math.max(8, pvRows.reduce((t, r) => Math.max(t, r[2].length), 0));
      lines.push(row(['Digit', 'Place', 'Value'], [-7, 16, vw]));
      pvRows.forEach((r) => lines.push(row(r, [-7, 16, vw])));
      if (ilen > 15) lines.push('  ... ' + (ilen - 15) + ' more integer positions');
      lines.push('');
      lines.push(heading('DIGIT FREQUENCY'));
      const freq = new Array(10).fill(0);
      (trimmedIp + fp).split('').forEach((c) => { freq[Number(c)] += 1; });
      const used = [];
      freq.forEach((c, d) => { if (c) used.push(d + ':' + c); });
      lines.push('  ' + used.join('  '));
      const digitSum = (trimmedIp + fp).split('').reduce((t, c) => t + Number(c), 0);
      lines.push('');
      lines.push(kv('Digit sum', digitSum, 24));
      lines.push(kv('Digital root', digitSum === 0 ? 0 : 1 + ((digitSum - 1) % 9), 24));
      lines.push(kv('Reversed integer part', trimmedIp.split('').reverse().join(''), 24));
      lines.push('');
      lines.push('Short form: ' + (neg ? '-' : '') + groupInt(trimmedIp) + (fp ? '.' + fp : ''));
      lines.push('Digits are counted without the minus sign, matching common convention.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     21. Number Pattern Finder
     ===================================================================== */
  add({
    id: 'number-pattern-finder',
    group: 'Math',
    name: 'Number Pattern Finder',
    desc: 'Detects arithmetic, geometric, polynomial, factorial, triangular, prime and Fibonacci-style patterns and predicts the next terms.',
    fields: [
      { k: 'seq', l: 'Sequence (comma separated)', t: 'text', v: '2, 4, 8, 16, 32' },
      { k: 'next', l: 'Terms to predict', t: 'number', v: '4', step: '1' }
    ],
    run(vals) {
      const a = parseNums(vals.seq);
      const want = clamp(Math.round(num(vals.next, 4)), 1, 20);
      if (a.length < 3) return 'Enter at least three numbers separated by commas.';
      const lines = [heading('NUMBER PATTERN FINDER')];
      lines.push('Sequence: ' + a.map((x) => nf(x, 8)).join(', '));
      lines.push('Terms given: ' + a.length);
      lines.push('');
      const diffs = (arr) => arr.slice(1).map((x, i) => x - arr[i]);
      const d1 = diffs(a), d2 = diffs(d1), d3 = diffs(d2);
      const constVal = (arr) => {
        if (!arr.length) return null;
        const v = arr[0];
        for (let i = 1; i < arr.length; i++) if (Math.abs(arr[i] - v) > 1e-9 * Math.max(1, Math.abs(v))) return null;
        return v;
      };
      lines.push(heading('DIFFERENCES'));
      lines.push('  1st: ' + d1.map((x) => nf(x, 6)).join(', '));
      lines.push('  2nd: ' + d2.map((x) => nf(x, 6)).join(', '));
      if (d3.length) lines.push('  3rd: ' + d3.map((x) => nf(x, 6)).join(', '));
      lines.push('');

      let rule = '', nextVals = [], why = [];
      const cd1 = constVal(d1), cd2 = constVal(d2), cd3 = constVal(d3);
      const isPerfectSq = a.every((x) => x >= 0 && Math.abs(Math.sqrt(x) - Math.round(Math.sqrt(x))) < 1e-9);
      const sqRoots = isPerfectSq ? a.map((x) => Math.round(Math.sqrt(x))) : [];
      const isSquareSeq = isPerfectSq && sqRoots.every((r, i) => r === sqRoots[0] + i);

      const tri = (n) => n * (n + 1) / 2;
      const isTri = (() => {
        for (let s = 1; s <= 12; s++) {
          let ok = true;
          for (let i = 0; i < a.length; i++) if (Math.abs(tri(s + i) - a[i]) > 1e-9) { ok = false; break; }
          if (ok) return s;
        }
        return 0;
      })();
      const factAt = (() => {
        const fact = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
        for (let s = 1; s <= 10; s++) {
          let ok = true;
          for (let i = 0; i < a.length; i++) if (Math.abs(fact(s + i) - a[i]) > 1e-6) { ok = false; break; }
          if (ok) return s;
        }
        return 0;
      })();
      const isFib = (() => {
        for (let i = 2; i < a.length; i++) if (Math.abs(a[i] - (a[i - 1] + a[i - 2])) > 1e-9 * Math.max(1, Math.abs(a[i]))) return false;
        return true;
      })();
      const isPrimeSeq = (() => {
        const primes = [];
        for (let n = 2; primes.length < a.length + 20; n++) {
          let p = true;
          for (let d = 2; d * d <= n; d++) if (n % d === 0) { p = false; break; }
          if (p) primes.push(n);
        }
        let start = -1;
        for (let s = 0; s + a.length <= primes.length; s++) {
          let ok = true;
          for (let i = 0; i < a.length; i++) if (primes[s + i] !== a[i]) { ok = false; break; }
          if (ok) { start = s; break; }
        }
        return start < 0 ? null : primes.slice(start + a.length, start + a.length + 20);
      })();
      const ratio = (() => {
        if (a.some((x) => x === 0)) return null;
        const r = a[1] / a[0];
        for (let i = 2; i < a.length; i++) if (Math.abs(a[i] / a[i - 1] - r) > 1e-9 * Math.max(1, Math.abs(r))) return null;
        return Number.isFinite(r) ? r : null;
      })();

      if (isSquareSeq) {
        rule = 'Perfect squares starting at ' + sqRoots[0] + '^2';
        let k = sqRoots[0] + a.length;
        for (let i = 0; i < want; i++, k++) nextVals.push(k * k);
        why.push('  Term n = (n + ' + (sqRoots[0] - 1) + ')^2');
      } else if (isTri) {
        rule = 'Triangular numbers T(n) = n(n+1)/2 starting at n = ' + isTri;
        for (let i = 0; i < want; i++) nextVals.push(tri(isTri + a.length + i));
        why.push('  T(' + isTri + ') = ' + tri(isTri) + ', so the terms follow n(n+1)/2');
      } else if (factAt) {
        rule = 'Factorials starting at ' + factAt + '!';
        let f = 1;
        for (let i = 1; i <= factAt + a.length + want; i++) {
          f *= i;
          if (i >= factAt + a.length && nextVals.length < want) nextVals.push(f);
        }
        why.push('  Each term is n! with n increasing by 1');
      } else if (isPrimeSeq) {
        rule = 'Consecutive prime numbers';
        nextVals = isPrimeSeq.slice(0, want);
        why.push('  Each term is the next prime after the previous one');
      } else if (isFib) {
        rule = 'Fibonacci-style: each term is the sum of the two before it';
        let x = a[a.length - 2], y = a[a.length - 1];
        for (let i = 0; i < want; i++) { const z = x + y; nextVals.push(z); x = y; y = z; }
        why.push('  a(n) = a(n-1) + a(n-2)');
      } else if (cd1 !== null) {
        rule = 'Arithmetic sequence with common difference ' + nf(cd1, 6);
        let v = a[a.length - 1];
        for (let i = 0; i < want; i++) { v += cd1; nextVals.push(v); }
        why.push('  a(n) = a(n-1) + ' + nf(cd1, 6));
      } else if (ratio !== null) {
        rule = 'Geometric sequence with common ratio ' + nf(ratio, 6);
        let v = a[a.length - 1];
        for (let i = 0; i < want; i++) { v *= ratio; nextVals.push(v); }
        why.push('  a(n) = a(n-1) x ' + nf(ratio, 6));
      } else if (cd2 !== null) {
        rule = 'Quadratic sequence (constant second difference ' + nf(cd2, 6) + ')';
        const dd = d1.slice();
        let last = a[a.length - 1];
        let step = d1[d1.length - 1];
        for (let i = 0; i < want; i++) { step += cd2; last += step; nextVals.push(last); }
        why.push('  Differences grow by ' + nf(cd2, 6) + ' each term');
      } else if (cd3 !== null) {
        rule = 'Cubic sequence (constant third difference ' + nf(cd3, 6) + ')';
        let last = a[a.length - 1];
        let s1 = d1[d1.length - 1];
        let s2 = d2[d2.length - 1];
        for (let i = 0; i < want; i++) { s2 += cd3; s1 += s2; last += s1; nextVals.push(last); }
        why.push('  Third differences are constant, so the rule is a cubic');
      } else {
        rule = 'No simple pattern found; the differences keep changing';
        why.push('  Try more terms or check for a typo.');
      }
      lines.push(heading('DETECTED PATTERN'));
      lines.push('  ' + rule);
      why.forEach((w) => lines.push(w));
      lines.push('');
      lines.push(heading('NEXT TERMS'));
      if (nextVals.length) {
        lines.push('  ' + nextVals.map((x) => nf(x, 6)).join(', '));
        lines.push('');
        lines.push('Extended sequence:');
        lines.push('  ' + a.map((x) => nf(x, 6)).join(', ') + ', ' + nextVals.map((x) => nf(x, 6)).join(', '));
      } else {
        lines.push('  Not enough structure to extend this sequence confidently.');
      }
      return lines.join('\n');
    }
  });

  /* =====================================================================
     22. Percent Growth Rate Calculator
     ===================================================================== */
  add({
    id: 'percent-growth-rate-calculator',
    group: 'Finance',
    name: 'Percent Growth Rate Calculator',
    desc: 'Compares simple growth with compound annual growth so one-period change and compounded growth are not confused.',
    fields: [
      { k: 'begin', l: 'Beginning value', t: 'number', v: '1000', step: '0.01' },
      { k: 'end', l: 'Ending value', t: 'number', v: '1500', step: '0.01' },
      { k: 'periods', l: 'Number of periods (years)', t: 'number', v: '5', step: '1' }
    ],
    run(vals) {
      const b0 = num(vals.begin, 0);
      const b1 = num(vals.end, 0);
      const n = num(vals.periods, 1);
      const lines = [heading('PERCENT GROWTH RATE')];
      lines.push(row(['Beginning value', nf(b0, 6)], [-22, 20]));
      lines.push(row(['Ending value', nf(b1, 6)], [-22, 20]));
      lines.push(row(['Periods', nf(n, 4)], [-22, 20]));
      lines.push('');
      if (!(b0 > 0)) return lines.concat(['Beginning value must be greater than zero to measure growth.']).join('\n');
      const change = b1 - b0;
      const total = change / b0;
      lines.push(heading('ONE-PERIOD CHANGE'));
      lines.push('  Change = ' + nf(b1, 4) + ' - ' + nf(b0, 4) + ' = ' + nf(change, 4));
      lines.push('  Total growth = ' + nf(change, 4) + ' / ' + nf(b0, 4) + ' = ' + pct(total, 4));
      lines.push('  Growth multiple = ' + nf(safeDiv(b1, b0, 0), 6) + 'x');
      lines.push('');
      if (!(n > 0)) {
        lines.push('Enter a positive number of periods to compute a per-period rate.');
        return lines.join('\n');
      }
      const cagr = Math.pow(safeDiv(b1, b0, 0), 1 / n) - 1;
      const simple = total / n;
      const logRate = Math.exp(Math.log(safeDiv(b1, b0, 0)) / n) - 1;
      lines.push(heading('PER-PERIOD RATES'));
      lines.push(row(['Simple average growth', pct(simple, 4)], [-26, 16]));
      lines.push(row(['Compound (CAGR)', pct(cagr, 4)], [-26, 16]));
      lines.push(row(['Annualised from logs', pct(logRate, 4)], [-26, 16]));
      lines.push('');
      lines.push('CAGR formula: (ending / beginning)^(1/n) - 1');
      lines.push('  (' + nf(b1, 4) + ' / ' + nf(b0, 4) + ')^(1/' + nf(n, 2) + ') - 1');
      lines.push('  = ' + nf(safeDiv(b1, b0, 0), 6) + '^' + nf(1 / n, 6) + ' - 1 = ' + pct(cagr, 4));
      lines.push('');
      lines.push(heading('YEAR-BY-YEAR AT THE CAGR'));
      lines.push(row(['Year', 'Value', 'Growth'], [-6, 18, 12]));
      let v = b0;
      lines.push(row([0, nf(v, 2), '-'], [-6, 18, 12]));
      for (let y = 1; y <= Math.min(Math.round(n), 20); y++) {
        const prev = v;
        v = b0 * Math.pow(1 + cagr, y);
        lines.push(row([y, nf(v, 2), pct(safeDiv(v - prev, prev, 0), 2)], [-6, 18, 12]));
      }
      lines.push('');
      lines.push(heading('INTERPRETATION'));
      lines.push('  Total change of ' + pct(total, 2) + ' over ' + nf(n, 2) + ' periods is not the same as');
      lines.push('  ' + pct(total, 2) + ' per period; compounding would overshoot the ending value.');
      lines.push('  Simple average ' + pct(simple, 2) + ' vs compound ' + pct(cagr, 2) + ': gap of ' + nf(Math.abs(simple - cagr) * 100, 3) + ' percentage points.');
      if (cagr > 0) lines.push('  Doubling time at this rate: ' + nf(Math.log(2) / Math.log(1 + cagr), 2) + ' periods.');
      if (cagr < 0) lines.push('  Halving time at this rate: ' + nf(Math.log(0.5) / Math.log(1 + cagr), 2) + ' periods.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     23. Percent Off Calculator
     ===================================================================== */
  add({
    id: 'percent-off-calculator',
    group: 'Finance',
    name: 'Percent Off Calculator',
    desc: 'Shows the sale price and the money saved for one or two stacked discounts, with optional tax.',
    fields: [
      { k: 'price', l: 'Original price', t: 'number', v: '2499', step: '0.01' },
      { k: 'off', l: 'Discount (%)', t: 'number', v: '20', step: '0.1' },
      { k: 'off2', l: 'Extra discount (%)', t: 'number', v: '0', step: '0.1' },
      { k: 'tax', l: 'Tax added at checkout (%)', t: 'number', v: '0', step: '0.1' }
    ],
    run(vals) {
      const price = num(vals.price, 0);
      const off = clamp(num(vals.off, 0), 0, 100);
      const off2 = clamp(num(vals.off2, 0), 0, 100);
      const tax = num(vals.tax, 0);
      if (!(price >= 0)) return 'Enter an original price of zero or more.';
      const lines = [heading('PERCENT OFF')];
      lines.push(row(['Original price', money(price)], [-22, 16]));
      lines.push(row(['Discount', nf(off, 2) + '%'], [-22, 16]));
      if (off2 > 0) lines.push(row(['Extra discount', nf(off2, 2) + '%'], [-22, 16]));
      lines.push('');
      lines.push(heading('WORKING'));
      const save1 = price * off / 100;
      const after1 = price - save1;
      lines.push('  1. Saving from ' + nf(off, 2) + '% = ' + money(price) + ' x ' + nf(off / 100, 4) + ' = ' + money(save1));
      lines.push('     Price after first discount = ' + money(price) + ' - ' + money(save1) + ' = ' + money(after1));
      let finalPrice = after1;
      let save2 = 0;
      if (off2 > 0) {
        save2 = after1 * off2 / 100;
        finalPrice = after1 - save2;
        lines.push('  2. Extra ' + nf(off2, 2) + '% applies to the reduced price:');
        lines.push('     ' + money(after1) + ' x ' + nf(off2 / 100, 4) + ' = ' + money(save2));
        lines.push('     Price after second discount = ' + money(after1) + ' - ' + money(save2) + ' = ' + money(finalPrice));
      }
      const totalSave = price - finalPrice;
      const effective = safeDiv(totalSave, price, 0) * 100;
      const taxAmt = finalPrice * tax / 100;
      const payable = finalPrice + taxAmt;
      if (tax !== 0) {
        lines.push('  3. Tax of ' + nf(tax, 2) + '% = ' + money(finalPrice) + ' x ' + nf(tax / 100, 4) + ' = ' + money(taxAmt));
        lines.push('     Amount payable = ' + money(finalPrice) + ' + ' + money(taxAmt) + ' = ' + money(payable));
      }
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(row(['Amount saved', money(totalSave)], [-22, 16]));
      lines.push(row(['Sale price', money(finalPrice)], [-22, 16]));
      lines.push(row(['Effective discount', nf(effective, 3) + '%'], [-22, 16]));
      if (tax !== 0) {
        lines.push(row(['Tax', money(taxAmt)], [-22, 16]));
        lines.push(row(['Total payable', money(payable)], [-22, 16]));
      }
      lines.push('');
      if (off2 > 0) {
        lines.push('Stacked discounts do not add: ' + nf(off, 2) + '% then ' + nf(off2, 2) + '% equals ' + nf(effective, 3) + '%,');
        lines.push('not ' + nf(off + off2, 2) + '%, because the second discount is taken on the reduced price.');
      } else {
        lines.push('A single ' + nf(off, 2) + '% discount leaves ' + nf(100 - effective, 3) + '% of the original price.');
      }
      lines.push('You pay ' + money(finalPrice) + ' instead of ' + money(price) + '.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     24. Quotient and Remainder Calculator
     ===================================================================== */
  add({
    id: 'quotient-and-remainder-calculator',
    group: 'Math',
    name: 'Quotient and Remainder Calculator',
    desc: 'Finds how many whole groups fit and what is left over, with the division identity checked.',
    fields: [
      { k: 'dividend', l: 'Dividend', t: 'text', v: '47' },
      { k: 'divisor', l: 'Divisor', t: 'text', v: '5' }
    ],
    run(vals) {
      const a = safeParseBig(vals.dividend);
      const b = safeParseBig(vals.divisor);
      if (a === null) return 'Dividend must be a whole number.';
      if (b === null) return 'Divisor must be a whole number.';
      const lines = [heading('QUOTIENT AND REMAINDER')];
      if (b === 0n) return 'Division by zero is undefined; enter a divisor other than zero.';
      lines.push('Problem: ' + a.toString() + ' divided by ' + b.toString());
      lines.push('');
      const truncated = a / b;
      const rem = a - truncated * b;
      let q = truncated, r = rem;
      if (a < 0n || b < 0n) {
        if (r < 0n) {
          q = truncated - 1n;
          r = a - q * b;
        }
        lines.push('Negative values detected: showing floor division, where the remainder');
        lines.push('takes the sign of the divisor.');
        lines.push('');
      }
      lines.push(heading('WORKING'));
      lines.push('  How many full groups of ' + b.toString() + ' fit in ' + a.toString() + '?');
      lines.push('  ' + b.toString() + ' x ' + q.toString() + ' = ' + (q * b).toString());
      lines.push('  ' + a.toString() + ' - ' + (q * b).toString() + ' = ' + r.toString());
      lines.push('  The next group of ' + b.toString() + ' would be ' + ((q + 1n) * b).toString() + ', which is too large.');
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(kv('Quotient', q.toString(), 22));
      lines.push(kv('Remainder', r.toString(), 22));
      lines.push(kv('Check (b x q + r)', (q * b + r).toString(), 22));
      lines.push('');
      lines.push('Identity: ' + a.toString() + ' = ' + b.toString() + ' x ' + q.toString() + ' + ' + r.toString());
      lines.push('Decimal quotient: ' + nf(Number(a) / Number(b), 10));
      if (b > 0n && r >= 0n && a >= 0n) {
        lines.push('Mixed number: ' + q.toString() + ' ' + r.toString() + '/' + b.toString());
        const pctDone = safeDiv(Number(r), Math.abs(Number(b)), 0);
        lines.push('The remainder fills ' + nf(pctDone * 100, 1) + '% of one more group: ' + bar(pctDone, 24));
      }
      return lines.join('\n');
    }
  });

  /* =====================================================================
     25. Relative Standard Deviation Calculator
     ===================================================================== */
  add({
    id: 'relative-standard-deviation-calculator',
    group: 'Math',
    name: 'Relative Standard Deviation Calculator',
    desc: 'Computes mean, standard deviation, RSD and coefficient of variation for sample or population data with worked steps.',
    fields: [
      { k: 'data', l: 'Data values', t: 'textarea', v: '10, 12, 23, 23, 16, 23, 21, 16', rows: 4 },
      { k: 'type', l: 'Standard deviation type', t: 'select', v: 'Sample (n-1)', opts: ['Sample (n-1)', 'Population (n)'] }
    ],
    run(vals) {
      const arr = parseNums(vals.data);
      const sample = String(vals.type || 'Sample').indexOf('Sample') === 0;
      const lines = [heading('RELATIVE STANDARD DEVIATION (RSD)')];
      if (arr.length < 2) return 'Enter at least two numeric values separated by commas, spaces or new lines.';
      const n = arr.length;
      const sum = arr.reduce((t, x) => t + x, 0);
      const mean = sum / n;
      const devs = arr.map((x) => x - mean);
      const sq = devs.map((d) => d * d);
      const ss = sq.reduce((t, x) => t + x, 0);
      const denom = sample ? n - 1 : n;
      const variance = ss / denom;
      const sd = Math.sqrt(variance);
      const rsd = Math.abs(mean) > 1e-12 ? sd / Math.abs(mean) * 100 : null;
      lines.push(kv('Count (n)', n));
      lines.push(kv('Sum', nf(sum, 6)));
      lines.push(kv('Mean', nf(mean, 6)));
      lines.push(kv('Type', sample ? 'Sample (divide by n-1)' : 'Population (divide by n)'));
      lines.push('');
      lines.push(heading('STEP 1 - DEVIATIONS'));
      lines.push(row(['x', 'x - mean', '(x - mean)^2'], [-12, 14, 16]));
      arr.slice(0, 40).forEach((x, i) => {
        lines.push(row([nf(x, 6), nf(devs[i], 6), nf(sq[i], 8)], [-12, 14, 16]));
      });
      if (n > 40) lines.push('  ... ' + (n - 40) + ' more rows (all included in the sums)');
      lines.push('');
      lines.push('Sum of squared deviations = ' + nf(ss, 8));
      lines.push('Sum of deviations = ' + nf(devs.reduce((t, x) => t + x, 0), 8) + ' (should be zero)');
      lines.push('');
      lines.push(heading('STEP 2 - STANDARD DEVIATION'));
      lines.push('  Variance = ' + nf(ss, 8) + ' / ' + denom + ' = ' + nf(variance, 8));
      lines.push('  Standard deviation = sqrt(' + nf(variance, 8) + ') = ' + nf(sd, 8));
      lines.push('');
      lines.push(heading('STEP 3 - RELATIVE MEASURES'));
      if (rsd === null) {
        lines.push('  Mean is zero, so RSD is undefined (division by zero).');
      } else {
        lines.push('  RSD = (standard deviation / mean) x 100');
        lines.push('      = (' + nf(sd, 8) + ' / ' + nf(Math.abs(mean), 8) + ') x 100 = ' + nf(rsd, 4) + '%');
      }
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push(kv('Mean', nf(mean, 6), 28));
      lines.push(kv('Standard deviation', nf(sd, 6), 28));
      lines.push(kv('Variance', nf(variance, 6), 28));
      lines.push(kv('RSD (% of mean)', rsd === null ? 'undefined' : nf(rsd, 4) + '%', 28));
      lines.push(kv('Coefficient of variation', rsd === null ? 'undefined' : nf(rsd / 100, 6), 28));
      lines.push(kv('Standard error of the mean', nf(sd / Math.sqrt(n), 6), 28));
      lines.push('');
      if (rsd !== null) {
        lines.push('Interpretation: RSD of ' + nf(rsd, 2) + '% means the spread is ' + nf(rsd, 2) + '% of the mean.');
        lines.push('Lower RSD indicates more consistent data; it is unit-free, so sets');
        lines.push('with different scales can be compared.');
      }
      return lines.join('\n');
    }
  });

  /* =====================================================================
     26. Salary Conversion Calculator
     ===================================================================== */
  add({
    id: 'salary-conversion-calculator',
    group: 'Finance',
    name: 'Salary Conversion Calculator',
    desc: 'Converts a pay rate between hourly, daily, weekly, biweekly, semimonthly, monthly and annual amounts.',
    fields: [
      { k: 'amount', l: 'Pay amount', t: 'number', v: '25', step: '0.01' },
      { k: 'unit', l: 'Paid per', t: 'select', v: 'per hour', opts: ['per hour', 'per day', 'per week', 'biweekly (every 2 weeks)', 'semimonthly (twice a month)', 'per month', 'per year'] },
      { k: 'hours', l: 'Hours per week', t: 'number', v: '40', step: '0.5' },
      { k: 'days', l: 'Days per week', t: 'number', v: '5', step: '0.5' },
      { k: 'weeks', l: 'Paid weeks per year', t: 'number', v: '52', step: '0.5' }
    ],
    run(vals) {
      const amount = num(vals.amount, 0);
      const unit = String(vals.unit || 'per hour');
      const hours = num(vals.hours, 40);
      const days = num(vals.days, 5);
      const weeks = num(vals.weeks, 52);
      if (amount < 0) return 'Enter a pay amount of zero or more.';
      if (!(hours > 0) || !(days > 0) || !(weeks > 0)) return 'Hours per week, days per week and paid weeks must all be greater than zero.';
      const hoursPerYear = hours * weeks;
      const daysPerYear = days * weeks;
      const lines = [heading('SALARY CONVERSION')];
      lines.push(kv('Input', money(amount) + ' ' + unit, 20));
      lines.push(kv('Hours per week', nf(hours, 2), 20));
      lines.push(kv('Days per week', nf(days, 2), 20));
      lines.push(kv('Paid weeks per year', nf(weeks, 2), 20));
      lines.push(kv('Work hours per year', nf(hoursPerYear, 2), 20));
      lines.push(kv('Work days per year', nf(daysPerYear, 2), 20));
      lines.push('');
      let annual = 0, explain = '';
      if (unit === 'per hour') { annual = amount * hoursPerYear; explain = 'hourly x hours/week x weeks/year = ' + nf(amount, 4) + ' x ' + nf(hours, 2) + ' x ' + nf(weeks, 2); }
      else if (unit === 'per day') { annual = amount * daysPerYear; explain = 'daily x days/week x weeks/year = ' + nf(amount, 4) + ' x ' + nf(days, 2) + ' x ' + nf(weeks, 2); }
      else if (unit === 'per week') { annual = amount * weeks; explain = 'weekly x weeks/year = ' + nf(amount, 4) + ' x ' + nf(weeks, 2); }
      else if (unit.indexOf('biweekly') === 0) { annual = amount * (weeks / 2); explain = 'biweekly x (weeks/year / 2) = ' + nf(amount, 4) + ' x ' + nf(weeks / 2, 2); }
      else if (unit.indexOf('semimonthly') === 0) { annual = amount * 24; explain = 'semimonthly x 24 payments = ' + nf(amount, 4) + ' x 24'; }
      else if (unit === 'per month') { annual = amount * 12; explain = 'monthly x 12 = ' + nf(amount, 4) + ' x 12'; }
      else { annual = amount; explain = 'annual amount used directly'; }
      lines.push('Annualised: ' + explain);
      lines.push('  = ' + money(annual) + ' per year');
      lines.push('');
      const hourly = safeDiv(annual, hoursPerYear, 0);
      const daily = safeDiv(annual, daysPerYear, 0);
      const weekly = safeDiv(annual, weeks, 0);
      const biweekly = annual / 26;
      const semimonthly = annual / 24;
      const monthly = annual / 12;
      lines.push(heading('ALL PERIODS'));
      lines.push(row(['Period', 'Amount'], [-16, 14]));
      lines.push(row(['Hourly', money(hourly)], [-16, 14]));
      lines.push(row(['Daily', money(daily)], [-16, 14]));
      lines.push(row(['Weekly', money(weekly)], [-16, 14]));
      lines.push(row(['Biweekly', money(biweekly)], [-16, 14]));
      lines.push(row(['Semimonthly', money(semimonthly)], [-16, 14]));
      lines.push(row(['Monthly', money(monthly)], [-16, 14]));
      lines.push(row(['Annual', money(annual)], [-16, 14]));
      lines.push('');
      lines.push(heading('CHECKS'));
      lines.push('  ' + money(hourly) + ' x ' + nf(hoursPerYear, 0) + ' hours = ' + money(hourly * hoursPerYear));
      lines.push('  ' + money(monthly) + ' x 12 = ' + money(monthly * 12));
      lines.push('  ' + money(weekly) + ' x ' + nf(weeks, 2) + ' = ' + money(weekly * weeks));
      lines.push('  Biweekly pay is larger than semimonthly pay because there are 26');
      lines.push('  biweekly periods but only 24 semimonthly periods in a year.');
      lines.push('');
      lines.push('Note: figures are gross pay before tax, deductions and unpaid leave.');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     27. Sort Numbers
     ===================================================================== */
  add({
    id: 'sort-numbers',
    group: 'Math',
    name: 'Sort Numbers',
    desc: 'Sorts a list of positive, negative or decimal numbers in either direction and adds summary statistics.',
    fields: [
      { k: 'data', l: 'Numbers', t: 'textarea', v: '42, -7, 3.5, 18, 0, 93, -12, 7', rows: 4 },
      { k: 'order', l: 'Order', t: 'select', v: 'Ascending', opts: ['Ascending', 'Descending'] }
    ],
    run(vals) {
      const arr = parseNums(vals.data);
      const asc = String(vals.order || 'Ascending') === 'Ascending';
      if (!arr.length) return 'Enter at least one number separated by commas, spaces or new lines.';
      const sorted = arr.slice().sort((a, b) => (asc ? a - b : b - a));
      const lines = [heading('SORT NUMBERS')];
      lines.push('Input count: ' + arr.length + '  Order: ' + (asc ? 'ascending' : 'descending'));
      lines.push('');
      lines.push(heading('SORTED'));
      for (let i = 0; i < sorted.length; i += 8) {
        lines.push('  ' + sorted.slice(i, i + 8).map((x) => nf(x, 6).padStart(12)).join(''));
      }
      const sum = sorted.reduce((t, x) => t + x, 0);
      const mean = sum / sorted.length;
      const med = (() => {
        const b = arr.slice().sort((x, y) => x - y);
        const m = Math.floor(b.length / 2);
        return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
      })();
      const min = Math.min.apply(null, arr);
      const max = Math.max.apply(null, arr);
      const counts = new Map();
      arr.forEach((x) => counts.set(x, (counts.get(x) || 0) + 1));
      let mode = null, best = 1;
      counts.forEach((c, x) => { if (c > best) { best = c; mode = x; } });
      const sd = arr.length > 1 ? Math.sqrt(arr.reduce((t, x) => t + (x - mean) * (x - mean), 0) / (arr.length - 1)) : 0;
      lines.push('');
      lines.push(heading('SUMMARY STATISTICS'));
      lines.push(row(['Minimum', nf(min, 6)], [-14, 14]));
      lines.push(row(['Maximum', nf(max, 6)], [-14, 14]));
      lines.push(row(['Range', nf(max - min, 6)], [-14, 14]));
      lines.push(row(['Sum', nf(sum, 6)], [-14, 14]));
      lines.push(row(['Mean', nf(mean, 6)], [-14, 14]));
      lines.push(row(['Median', nf(med, 6)], [-14, 14]));
      lines.push(row(['Mode', mode === null ? 'no repeat' : nf(mode, 6) + ' (' + best + 'x)'], [-14, 14]));
      lines.push(row(['Sample SD', nf(sd, 6)], [-14, 14]));
      lines.push(row(['Negatives', arr.filter((x) => x < 0).length], [-14, 14]));
      lines.push(row(['Zeros', arr.filter((x) => x === 0).length], [-14, 14]));
      lines.push('');
      lines.push(heading('DISTRIBUTION'));
      if (max > min) {
        const bins = 8;
        const step = (max - min) / bins;
        const countsB = new Array(bins).fill(0);
        arr.forEach((x) => {
          let idx = Math.floor((x - min) / step);
          if (idx >= bins) idx = bins - 1;
          if (idx < 0) idx = 0;
          countsB[idx] += 1;
        });
        const peak = Math.max.apply(null, countsB);
        countsB.forEach((c, i) => {
          const lo = min + i * step, hi = lo + step;
          lines.push('  ' + ('[' + nf(lo, 3) + ', ' + nf(hi, 3) + ')').padEnd(22) + bar(safeDiv(c, peak, 0), 14) + ' ' + c);
        });
      } else {
        lines.push('  All values are equal, so no distribution range exists.');
      }
      return lines.join('\n');
    }
  });

  /* =====================================================================
     28. Square Root Calculator
     ===================================================================== */
  add({
    id: 'square-root-calculator',
    group: 'Math',
    name: 'Square Root Calculator',
    desc: 'Computes a square root to a chosen number of decimal places using exact integer arithmetic and shows the Newton method.',
    fields: [
      { k: 'n', l: 'Number', t: 'text', v: '2' },
      { k: 'prec', l: 'Decimal places', t: 'select', v: '12', opts: ['0', '4', '8', '12', '20', '50', '100', '200', '500'] }
    ],
    run(vals) {
      const p = parseDecimal(vals.n);
      if (!p) return 'Enter a number such as 2, 144 or 0.75.';
      if (p.val < 0n) return 'Negative numbers have no real square root; enter zero or a positive value.';
      const pRaw = parseInt(vals.prec, 10);
      const d = clamp(Number.isFinite(pRaw) ? pRaw : 12, 0, 500);
      const lines = [heading('SQUARE ROOT')];
      lines.push('Input: ' + decStr(p.val, p.scale));
      lines.push('Decimal places requested: ' + d);
      lines.push('');
      const D = d + p.scale;
      const exp = 2 * D - p.scale;
      const scaled = bSqrt(p.val * bPow(10n, BigInt(exp)));
      const digits = scaled.toString().padStart(D + 1, '0');
      const intPart = digits.slice(0, digits.length - D);
      const fracPart = digits.slice(digits.length - D).slice(0, d);
      const rootStr = intPart + (d > 0 ? '.' + fracPart : '');
      const exact = p.scale === 0 && (() => { const r = bSqrt(p.val); return r * r === p.val; })();
      lines.push(heading('RESULT'));
      lines.push('  sqrt(' + decStr(p.val, p.scale) + ') = ' + rootStr);
      lines.push('  (truncated at ' + d + ' decimal places, computed with integer arithmetic)');
      lines.push('');
      if (exact) {
        lines.push('This is an exact square root: ' + bSqrt(p.val).toString() + ' x ' + bSqrt(p.val).toString() + ' = ' + p.val.toString());
        lines.push('');
      }
      lines.push(heading('NEWTON METHOD DEMONSTRATION'));
      let x = Number(decStr(p.val, p.scale));
      if (!(x > 0)) x = 1;
      let guess = x > 1 ? x : 1;
      for (let i = 1; i <= 4; i++) {
        const next = 0.5 * (guess + safeDiv(x, guess, 0));
        lines.push('  x' + i + ' = (x' + (i - 1) + ' + n / x' + (i - 1) + ') / 2 = ' + nf(next, 12));
        guess = next;
      }
      lines.push('  Newton converges quadratically: each step roughly doubles the correct digits.');
      lines.push('');
      lines.push(heading('CONTEXT'));
      const val = Number(decStr(p.val, p.scale));
      const lower = Math.floor(Math.sqrt(val));
      lines.push('  ' + lower + '^2 = ' + (lower * lower) + ' and ' + (lower + 1) + '^2 = ' + ((lower + 1) * (lower + 1)));
      lines.push('  so the root lies between ' + lower + ' and ' + (lower + 1) + '.');
      if (p.scale === 0 && p.val > 1n && !exact) {
        let rest = p.val;
        let outside = 1n;
        for (let f = 2n; f * f <= rest && f <= 100000n; f++) {
          while (rest % (f * f) === 0n) { rest /= (f * f); outside *= f; }
        }
        if (outside > 1n) {
          lines.push('  Simplified radical form: sqrt(' + p.val.toString() + ') = ' + outside.toString() + ' x sqrt(' + rest.toString() + ')');
        } else {
          lines.push('  No square factor can be pulled out, so the radical is already simplest.');
        }
      }
      const check = Math.pow(Number(rootStr), 2);
      lines.push('  Verification: ' + rootStr + '^2 = ' + nf(check, Math.min(10, d)) + ' (target ' + nf(val, 10) + ')');
      return lines.join('\n');
    }
  });

  /* =====================================================================
     29. Sum Calculator
     ===================================================================== */
  add({
    id: 'sum-calculator',
    group: 'Math',
    name: 'Sum Calculator',
    desc: 'Totals numbers pasted with commas, spaces or line breaks and reports the running total plus summary statistics.',
    fields: [
      { k: 'nums', l: 'Numbers', t: 'textarea', v: '12, 25, 8, 19, 4, 33', rows: 4 }
    ],
    run(vals) {
      const arr = parseNums(vals.nums);
      if (!arr.length) return 'Enter one or more numbers separated by commas, spaces or line breaks.';
      const lines = [heading('SUM CALCULATOR')];
      const sum = arr.reduce((t, x) => t + x, 0);
      lines.push('Count: ' + arr.length);
      lines.push('');
      lines.push(heading('RUNNING TOTAL'));
      let run = 0;
      arr.forEach((x, i) => {
        run += x;
        lines.push(row(['item ' + (i + 1), nf(x, 8), nf(run, 10)], [-9, 14, 20]));
      });
      lines.push('');
      lines.push(heading('RESULT'));
      lines.push('  Sum = ' + nf(sum, 10));
      lines.push('  Sum (grouped) = ' + (Math.abs(sum) < 1e15 ? groupNum(sum) : nf(sum, 2)));
      const mean = sum / arr.length;
      const sorted = arr.slice().sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const min = sorted[0], max = sorted[sorted.length - 1];
      const variance = arr.length > 1 ? arr.reduce((t, x) => t + (x - mean) * (x - mean), 0) / (arr.length - 1) : 0;
      lines.push('');
      lines.push(heading('STATISTICS'));
      lines.push(row(['Average', nf(mean, 6)], [-16, 14]));
      lines.push(row(['Median', nf(median, 6)], [-16, 14]));
      lines.push(row(['Minimum', nf(min, 6)], [-16, 14]));
      lines.push(row(['Maximum', nf(max, 6)], [-16, 14]));
      lines.push(row(['Range', nf(max - min, 6)], [-16, 14]));
      lines.push(row(['Sample SD', nf(Math.sqrt(variance), 6)], [-16, 14]));
      lines.push(row(['Positive count', arr.filter((x) => x > 0).length], [-16, 14]));
      lines.push(row(['Negative count', arr.filter((x) => x < 0).length], [-16, 14]));
      lines.push(row(['Zero count', arr.filter((x) => x === 0).length], [-16, 14]));
      lines.push('');
      lines.push('Check the arithmetic: ' + arr.slice(0, 8).map((x) => nf(x, 4)).join(' + ') + (arr.length > 8 ? ' + ...' : '') + ' = ' + nf(sum, 6));
      const avgAbs = arr.reduce((t, x) => t + Math.abs(x), 0) / arr.length;
      if (avgAbs > 0) lines.push('Average absolute value: ' + nf(avgAbs, 6));
      return lines.join('\n');
    }
  });
})();
