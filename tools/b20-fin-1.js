(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------- local formatting helpers ---------- */
  const nf = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const a = Math.abs(r);
    if (a !== 0 && (a >= 1e15 || a < 1e-9)) return r.toExponential(4);
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const grp = (r, d) => {
    const neg = r < 0;
    const parts = Math.abs(r).toFixed(d).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + parts.join('.');
  };
  const money = (x, d = 2) => (Number.isFinite(Number(x)) ? grp(Number(x), d) : 'n/a');
  const cur = (sym, x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    return (r < 0 ? '-' : '') + sym + grp(Math.abs(r), d);
  };
  const usd = (x, d = 2) => cur('$', x, d);
  const inr = (x, d = 0) => cur('\u20b9', x, d);
  const pct = (x, d = 2) => (Number.isFinite(Number(x)) ? nf(Number(x) * 100, d) + '%' : 'n/a');
  const row = (cells, widths) => cells.map((c, i) => {
    const w = Math.abs(widths[i]);
    const s = String(c);
    return widths[i] < 0 ? s.padEnd(w).slice(0, w) : s.padStart(w);
  }).join('  ').replace(/\s+$/, '');
  const head = (t) => t + '\n' + '='.repeat(Math.max(12, Math.min(t.length, 64)));
  const sub = (t) => t + '\n' + '-'.repeat(Math.max(8, Math.min(t.length, 64)));
  const kv = (k, v, w = 36) => {
    const lab = String(k);
    return (lab.length >= w ? lab + '  ' : lab.padEnd(w)) + String(v);
  };
  const bar = (f, width = 22) => {
    const x = clamp(Number(f) || 0, 0, 1);
    const n = Math.round(x * width);
    return '[' + '#'.repeat(n) + '.'.repeat(width - n) + ']';
  };
  const pad2 = (n) => String(n).padStart(2, '0');

  /* ---------- statistics helpers ---------- */
  const erf = (x) => {
    const s = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  };
  const ncdf = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
  const zFor = (p) => {
    const q = clamp(Number(p) || 0.5, 1e-6, 1 - 1e-6);
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
    const pl = 0.02425;
    if (q < pl) {
      const r = Math.sqrt(-2 * Math.log(q));
      return (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
    }
    if (q <= 1 - pl) {
      const r = q - 0.5, s = r * r;
      return (((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) * r / (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1);
    }
    const r = Math.sqrt(-2 * Math.log(1 - q));
    return -(((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
  };

  /* ---------- field constructors ---------- */
  const F = (k, l, v) => ({ k, l, t: 'number', v: String(v) });
  const X = (k, l, v) => ({ k, l, t: 'text', v: String(v) });
  const TA = (k, l, v) => ({ k, l, t: 'textarea', v: String(v) });
  const S = (k, l, v, pairs) => {
    const o = pairs.map((p) => ({ v: p[0], l: p[1] }));
    return { k, l, t: 'select', v, opts: o, o };
  };
  const FREQ = { annual: 1, semiannual: 2, quarterly: 4, monthly: 12, weekly: 52, daily: 365 };
  const FREQ_OPTS = [['annual', 'Annual'], ['semiannual', 'Semi-annual'], ['quarterly', 'Quarterly'], ['monthly', 'Monthly'], ['weekly', 'Weekly'], ['daily', 'Daily']];
  const SIG = (x, d = 4) => (Number.isFinite(Number(x)) ? String(Number(Number(x).toFixed(d))) : '0');

  /* ============================ ANNUITIES ============================ */

  add({
    id: 'fixed-indexed-annuity-calculator',
    name: 'Fixed Indexed Annuity Calculator',
    group: 'Annuity Calculators',
    desc: 'Project an index-linked annuity under cap, participation and floor rules against a fixed-rate account.',
    fields: [
      F('premium', 'Premium ($)', 100000),
      F('index', 'Index return per year (%)', 7),
      F('cap', 'Annual cap (%)', 9),
      F('part', 'Participation rate (%)', 100),
      F('floor', 'Annual floor (%)', 0),
      F('fixed', 'Fixed-account rate (%)', 3.5),
      F('fee', 'Annual contract fee (%)', 0.25),
      F('years', 'Years', 10)
    ],
    run(v) {
      const P = Math.max(0, num(v.premium, 100000));
      const idx = num(v.index, 7) / 100;
      const cap = num(v.cap, 9) / 100;
      const part = clamp(num(v.part, 100) / 100, 0, 5);
      const floor = num(v.floor, 0) / 100;
      const fx = num(v.fixed, 3.5) / 100;
      const fee = clamp(num(v.fee, 0.25), 0, 10) / 100;
      const years = clamp(Math.round(num(v.years, 10)), 1, 50);
      if (P <= 0) return 'Enter a premium greater than zero to project the annuity.';
      const gross = idx * part;
      const credited = clamp(gross, Math.min(floor, cap), Math.max(floor, cap));
      const net = credited - fee;
      let bal = P, fixBal = P, cumCredit = 0;
      const rows = [];
      for (let y = 1; y <= years; y++) {
        const before = bal;
        bal = bal * (1 + net);
        fixBal = fixBal * (1 + fx - fee);
        cumCredit += bal - before;
        rows.push(row([String(y), pct(idx), pct(net), money(bal), money(fixBal)], [-4, 10, 9, 15, 16]));
      }
      const eff = Math.pow(bal / P, 1 / years) - 1;
      const adv = bal - fixBal;
      const flat = (r) => P * Math.pow(1 + clamp(r * part, Math.min(floor, cap), Math.max(floor, cap)) - fee, years);
      const out = [
        head('Fixed Indexed Annuity Projection'),
        kv('Premium', usd(P)),
        kv('Index assumption', pct(idx) + ' a year'),
        kv('Crediting rule', 'min(cap, max(floor, participation x index))'),
        kv('Cap / participation / floor', pct(cap) + ' / ' + pct(part) + ' / ' + pct(floor)),
        kv('Index credit before fees', pct(credited)),
        kv('Net credited rate', pct(net)),
        kv('Fixed-account alternative', pct(fx - fee) + ' net'),
        '',
        sub('Year-by-year value'),
        row(['Yr', 'Index', 'Credited', 'Contract value', 'Fixed alt. value'], [-4, 10, 9, 15, 16]),
        ...rows,
        '',
        sub('Outcome after ' + years + ' years'),
        kv('Index strategy value', usd(bal)),
        kv('Fixed-account value', usd(fixBal)),
        kv('Index advantage', (adv >= 0 ? '+' : '') + usd(adv)),
        kv('Total credited interest', usd(cumCredit)),
        kv('Effective annual return', pct(eff)),
        kv('Money multiple', nf(bal / P, 2) + 'x')
      ];
      out.push('', sub('Index scenarios (same crediting rules)'));
      [[-0.2, 'Index -20% a year'], [0, 'Index flat 0% a year'], [idx, 'Index +' + pct(idx) + ' a year']].forEach((sc) => {
        out.push(kv(sc[1], usd(flat(sc[0])) + '   (' + pct(Math.pow(flat(sc[0]) / P, 1 / years) - 1) + ' a year)'));
      });
      out.push('', 'Floor ' + pct(floor) + ' means a negative index year never reduces the contract value below the previous year minus fees.');
      return out.join('\n');
    }
  });

  add({
    id: 'immediate-annuity-calculator',
    name: 'Immediate Annuity Calculator',
    group: 'Annuity Calculators',
    desc: 'Turn a lump sum into level payments and see the interest and principal inside each payment.',
    fields: [
      F('premium', 'Lump sum / premium ($)', 250000),
      F('rate', 'Annual interest rate (%)', 5),
      F('years', 'Payment term (years)', 20),
      S('freq', 'Payment frequency', 'monthly', FREQ_OPTS)
    ],
    run(v) {
      const P = Math.max(0, num(v.premium, 250000));
      const rate = num(v.rate, 5) / 100;
      const years = clamp(num(v.years, 20), 0.25, 60);
      const m = FREQ[v.freq] || 12;
      const n = Math.max(1, Math.round(years * m));
      if (P <= 0) return 'Enter a premium above zero to calculate the payment stream.';
      const rp = rate / m;
      const pmt = rp === 0 ? P / n : P * rp / (1 - Math.pow(1 + rp, -n));
      const total = pmt * n;
      const interest = total - P;
      let bal = P;
      const rows = [];
      const perYear = [];
      for (let y = 1; y <= Math.ceil(n / m); y++) {
        let iY = 0, pY = 0;
        for (let k = 0; k < m && bal > 0.005; k++) {
          const i = bal * rp;
          const pr = Math.min(pmt - i, bal);
          iY += i; pY += pr; bal -= pr;
        }
        perYear.push([y, pY, iY, bal]);
      }
      perYear.slice(0, 30).forEach((r) => {
        rows.push(row([String(r[0]), money(r[1]), money(r[2]), money(r[3])], [-4, 13, 13, 15]));
      });
      const payLabel = m === 1 ? 'Annual payment' : m === 12 ? 'Monthly payment' : m === 4 ? 'Quarterly payment' : m === 2 ? 'Semi-annual payment' : m === 52 ? 'Weekly payment' : 'Daily payment';
      const out = [
        head('Immediate Annuity Payout'),
        kv('Premium invested', usd(P)),
        kv('Assumed interest rate', pct(rate) + ' a year'),
        kv('Term', nf(years, 2) + ' years (' + n + ' payments)'),
        kv('Frequency', m + ' payments a year'),
        '',
        kv(payLabel, usd(pmt)),
        kv('Annual income', usd(pmt * m)),
        kv('Payout rate on premium', pct(pmt * m / P)),
        kv('Total received', usd(total)),
        kv('Interest component', usd(interest)),
        kv('Share of payout that is interest', pct(safeDiv(interest, total))),
        '',
        sub('Annual schedule'),
        row(['Yr', 'Principal', 'Interest', 'Balance'], [-4, 13, 13, 15]),
        ...rows,
        ''
      ];
      if (perYear.length > 30) out.push('(Showing the first 30 of ' + perYear.length + ' years.)', '');
      out.push('Check: payments stop at ' + nf(years, 2) + ' years, so nothing is left for heirs unless a period-certain or life option is added.');
      return out.join('\n');
    }
  });

  add({
    id: 'present-value-annuity-due-calculator',
    name: 'Present Value Annuity Due Calculator',
    group: 'Annuity Calculators',
    desc: 'Discount beginning-of-period payments and compare them with the same payments made at period end.',
    fields: [
      F('pmt', 'Payment per period ($)', 1000),
      F('rate', 'Discount rate per period (%)', 6),
      F('periods', 'Number of periods', 10)
    ],
    run(v) {
      const pmt = num(v.pmt, 1000);
      const r = num(v.rate, 6) / 100;
      const n = clamp(Math.round(num(v.periods, 10)), 1, 200);
      const factorOrd = r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r;
      const pvOrd = pmt * factorOrd;
      const pvDue = pvOrd * (1 + r);
      const diff = pvDue - pvOrd;
      const rows = [];
      let cum = 0;
      const show = Math.min(n, 12);
      for (let t = 1; t <= show; t++) {
        const df = Math.pow(1 + r, -(t - 1));
        const pv = pmt * df;
        cum += pv;
        rows.push(row([String(t), money(pmt), nf(df, 6), money(pv), money(cum)], [-4, 12, 11, 13, 14]));
      }
      if (n > show) {
        rows.push(row(['...', '...', '...', '...', money(pvDue)], [-4, 12, 11, 13, 14]));
      }
      const out = [
        head('Present Value of an Annuity Due'),
        kv('Payment', usd(pmt) + ' at the start of each period'),
        kv('Discount rate per period', pct(r)),
        kv('Number of payments', n),
        '',
        kv('PVIFA (ordinary, ' + n + ' periods)', nf(factorOrd, 6)),
        kv('Annuity-due factor', nf(factorOrd * (1 + r), 6)),
        kv('Present value, payments at end', usd(pvOrd)),
        kv('Present value, payments at start', usd(pvDue)),
        kv('Timing advantage', '+' + usd(diff) + '  (' + pct(safeDiv(diff, pvOrd)) + ')'),
        kv('Extra period of discounting', 'one full period on every payment'),
        '',
        sub('Discounted payment timeline'),
        row(['No.', 'Payment', 'Factor', 'PV', 'Cumulative'], [-4, 12, 11, 13, 14]),
        ...rows,
        '',
        'Formula: PV = PMT x [1 - (1 + r)^-n] / r x (1 + r).',
        'The due value is always the ordinary value grossed up by one period of interest.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'present-value-of-annuity-calculator',
    name: 'Present Value of Annuity Calculator',
    group: 'Annuity Calculators',
    desc: 'Value a stream of equal payments today at any discount rate, for ordinary or annuity-due timing.',
    fields: [
      F('pmt', 'Payment per period ($)', 1500),
      F('rate', 'Discount rate per period (%)', 5),
      F('periods', 'Number of periods', 15),
      S('timing', 'Payment timing', 'end', [['end', 'End of each period (ordinary)'], ['begin', 'Beginning of each period (due)']])
    ],
    run(v) {
      const pmt = num(v.pmt, 1500);
      const r = num(v.rate, 5) / 100;
      const n = clamp(Math.round(num(v.periods, 15)), 1, 500);
      const due = v.timing === 'begin';
      const factor = r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r;
      const pv = pmt * factor * (due ? 1 + r : 1);
      const nominal = pmt * n;
      const disc = nominal - pv;
      const rows = [];
      let cum = 0;
      const show = Math.min(n, 15);
      for (let t = 1; t <= show; t++) {
        const exp = due ? t - 1 : t;
        const df = Math.pow(1 + r, -exp);
        const p = pmt * df;
        cum += p;
        rows.push(row([String(t), money(pmt), nf(df, 6), money(p), money(cum)], [-4, 12, 11, 13, 14]));
      }
      if (n > show) rows.push(row(['...', '...', '...', '...', money(pv)], [-4, 12, 11, 13, 14]));
      const altFactor = r === 0 ? n : (1 - Math.pow(1 + r, -n)) / r;
      const alt = pmt * altFactor * (due ? 1 : 1 + r);
      return [
        head('Present Value of an Annuity'),
        kv('Payment', usd(pmt) + (due ? ' at period start' : ' at period end')),
        kv('Discount rate', pct(r) + ' per period'),
        kv('Periods', n),
        '',
        kv('Present value factor', nf(due ? factor * (1 + r) : factor, 6)),
        kv('Present value', usd(pv)),
        kv('Undiscounted total', usd(nominal)),
        kv('Discount (interest) removed', usd(disc)),
        kv('Value per $1 of payment', nf(safeDiv(pv, pmt), 4)),
        kv('Other timing gives', usd(alt)),
        '',
        sub('Payment schedule (discounted)'),
        row(['No.', 'Payment', 'Factor', 'PV', 'Cumulative'], [-4, 12, 11, 13, 14]),
        ...rows,
        '',
        'Formula: PV = PMT x [1 - (1 + r)^-n] / r' + (due ? ' x (1 + r).' : '.'),
        (r === 0 ? 'A zero rate makes the present value equal the undiscounted total.' : 'Each extra period pushes a payment further from today, so its discount factor falls.')
      ].join('\n');
    }
  });

  add({
    id: 'present-value-of-growing-annuity-calculator',
    name: 'Present Value of Growing Annuity Calculator',
    group: 'Annuity Calculators',
    desc: 'Value payments that rise at a constant rate against a discount rate, with a period-by-period table.',
    fields: [
      F('pmt', 'First payment ($)', 1000),
      F('rate', 'Discount rate (%)', 8),
      F('growth', 'Payment growth rate (%)', 3),
      F('periods', 'Number of periods', 15),
      S('timing', 'Payment timing', 'end', [['end', 'End of each period'], ['begin', 'Beginning of each period']])
    ],
    run(v) {
      const c = num(v.pmt, 1000);
      const r = num(v.rate, 8) / 100;
      const g = num(v.growth, 3) / 100;
      const n = clamp(Math.round(num(v.periods, 15)), 1, 200);
      const due = v.timing === 'begin';
      const k = (1 + g) / (1 + r);
      let pv = Math.abs(r - g) < 1e-9 ? c * n / (1 + r) : c * (1 - Math.pow(k, n)) / (r - g);
      if (due) pv *= 1 + r;
      const rows = [];
      let cum = 0, totalPay = 0;
      const show = Math.min(n, 15);
      for (let t = 1; t <= show; t++) {
        const pay = c * Math.pow(1 + g, t - 1);
        const exp = due ? t - 1 : t;
        const df = Math.pow(1 + r, -exp);
        const p = pay * df;
        cum += p; totalPay += pay;
        rows.push(row([String(t), money(pay), nf(df, 5), money(p), money(cum)], [-4, 13, 10, 13, 14]));
      }
      const growthPct = Math.abs(r - g) < 1e-9;
      return [
        head('Present Value of a Growing Annuity'),
        kv('First payment', usd(c)),
        kv('Growth per period', pct(g)),
        kv('Discount rate', pct(r)),
        kv('Periods', n),
        kv('Timing', due ? 'beginning of period' : 'end of period'),
        '',
        kv('Growth/discount ratio (1+g)/(1+r)', nf(k, 6)),
        kv('Present value', usd(pv)),
        kv('Undiscounted payments (shown)', usd(totalPay)),
        kv('Ratio PV / first payment', nf(safeDiv(pv, c), 4)),
        '',
        sub('Discounted cash flows'),
        row(['No.', 'Payment', 'Factor', 'PV', 'Cumulative'], [-4, 13, 10, 13, 14]),
        ...rows,
        '',
        growthPct
          ? 'Growth equals the discount rate, so PV = PMT x n / (1 + r).'
          : 'Formula: PV = PMT / (r - g) x [1 - ((1 + g)/(1 + r))^n].',
        g >= r ? 'Growth at or above the discount rate makes the value very sensitive to the horizon.' : 'Discounting outpaces growth, so later payments add progressively less value.',
        'Only the first ' + show + ' of ' + n + ' payments are itemised' + (n > show ? ' (the total above covers all ' + n + ').' : '.')
      ].join('\n');
    }
  });

  add({
    id: 'pvifa-calculator',
    name: 'PVIFA Calculator',
    group: 'Annuity Calculators',
    desc: 'Compute the present value interest factor of an annuity and see how it changes with rate and periods.',
    fields: [
      F('rate', 'Interest rate per period (%)', 8),
      F('periods', 'Number of periods', 12),
      F('pmt', 'Payment per period ($, optional)', 1000)
    ],
    run(v) {
      const r = num(v.rate, 8) / 100;
      const n = clamp(Math.round(num(v.periods, 12)), 1, 200);
      const pmt = num(v.pmt, 1000);
      const factor = (rate, per) => (rate === 0 ? per : (1 - Math.pow(1 + rate, -per)) / rate);
      const f = factor(r, n);
      const rows = [];
      const showN = Math.min(n, 20);
      for (let t = 1; t <= showN; t++) {
        rows.push(row([String(t), nf(factor(r, t), 6), money(pmt * factor(r, t))], [-8, 12, 16]));
      }
      const sens = [];
      [-0.03, -0.02, -0.01, 0, 0.01, 0.02, 0.03].forEach((d) => {
        const rr = Math.max(-0.9, r + d);
        sens.push(row([pct(rr, 2), nf(factor(rr, n), 6), money(pmt * factor(rr, n))], [-10, 12, 16]));
      });
      const perp = r > 0 ? 1 / r : 0;
      return [
        head('PVIFA - Present Value Interest Factor of an Annuity'),
        kv('Rate per period', pct(r)),
        kv('Periods', n),
        '',
        kv('PVIFA', nf(f, 6)),
        kv('PV of ' + usd(pmt) + ' per period', usd(pmt * f)),
        kv('Undiscounted total', usd(pmt * n)),
        kv('Perpetuity factor (1/r)', r > 0 ? nf(perp, 4) : 'not defined at 0%'),
        kv('Share of perpetuity value captured', r > 0 ? pct(f / perp) : 'n/a'),
        '',
        sub('Factor builds up with each period'),
        row(['Periods', 'PVIFA', 'PV of payment'], [-8, 12, 16]),
        ...rows,
        '',
        sub('Rate sensitivity at ' + n + ' periods'),
        row(['Rate', 'PVIFA', 'PV of payment'], [-10, 12, 16]),
        ...sens,
        '',
        'PVIFA = [1 - (1 + r)^-n] / r. Higher rates or fewer periods both shrink the factor.'
      ].join('\n');
    }
  });

  add({
    id: 'variable-annuity-calculator',
    name: 'Variable Annuity Calculator',
    group: 'Annuity Calculators',
    desc: 'Project a variable annuity under bear, base and bull return paths and estimate lifetime income.',
    fields: [
      F('premium', 'Initial premium ($)', 100000),
      F('monthly', 'Monthly contribution ($)', 500),
      F('years', 'Years until annuitisation', 20),
      F('bear', 'Bear annual return (%)', 4),
      F('base', 'Base annual return (%)', 8),
      F('bull', 'Bull annual return (%)', 12),
      F('expense', 'Annual expense ratio (%)', 1.25),
      F('payout', 'Annuity payout rate at retirement (%)', 6)
    ],
    run(v) {
      const P = Math.max(0, num(v.premium, 100000));
      const mo = Math.max(0, num(v.monthly, 500));
      const yrs = clamp(Math.round(num(v.years, 20)), 1, 50);
      const exp = clamp(num(v.expense, 1.25), 0, 10) / 100;
      const payout = clamp(num(v.payout, 6), 0.5, 25) / 100;
      const scen = [
        ['Bear', num(v.bear, 4) / 100],
        ['Base', num(v.base, 8) / 100],
        ['Bull', num(v.bull, 12) / 100]
      ];
      if (P <= 0 && mo <= 0) return 'Enter a premium or a monthly contribution to project the annuity.';
      const project = (gross) => {
        const rp = (gross - exp) / 12;
        let bal = P, contrib = 0;
        const yearly = [];
        for (let y = 1; y <= yrs; y++) {
          for (let k = 0; k < 12; k++) {
            bal = bal * (1 + rp) + mo;
            contrib += mo;
          }
          yearly.push([y, bal]);
        }
        return { bal, contrib, yearly, net: gross - exp };
      };
      const res = scen.map((s) => ({ name: s[0], gross: s[1], ...project(s[1]) }));
      const rows = [];
      const showY = Math.min(yrs, 25);
      for (let i = 0; i < showY; i++) {
        rows.push(row([String(res[0].yearly[i][0]), money(res[0].yearly[i][1]), money(res[1].yearly[i][1]), money(res[2].yearly[i][1])], [-4, 14, 14, 14]));
      }
      const out = [
        head('Variable Annuity Projection'),
        kv('Initial premium', usd(P)),
        kv('Monthly contribution', usd(mo)),
        kv('Years to annuitisation', yrs),
        kv('Expense ratio', pct(exp) + ' a year'),
        kv('Total paid in', usd(P + mo * 12 * yrs)),
        '',
        sub('Accumulation value by year'),
        row(['Yr', 'Bear', 'Base', 'Bull'], [-4, 14, 14, 14]),
        ...rows,
        '',
        sub('Scenario summary')
      ];
      res.forEach((s) => {
        out.push(kv(s.name + ' path (' + pct(s.gross) + ' gross)', usd(s.bal)));
        out.push(kv('  net return after expenses', pct(s.net)));
        out.push(kv('  annual income at ' + pct(payout), usd(s.bal * payout)));
        out.push(kv('  monthly income', usd(s.bal * payout / 12)));
        out.push(kv('  gain over contributions', usd(s.bal - P - s.contrib) + '  (' + pct(safeDiv(s.bal - P - s.contrib, P + s.contrib)) + ')'));
      });
      const spread = res[2].bal - res[0].bal;
      out.push('', sub('Risk picture'));
      out.push(kv('Bull minus bear value', usd(spread)));
      out.push(kv('Bull/bear income gap (monthly)', usd((res[2].bal - res[0].bal) * payout / 12)));
      const withFee = project(res[1].gross).bal;
      const noFee = project(res[1].gross + exp).bal;
      out.push(kv('Expense drag over the term', usd(noFee - withFee)));
      out.push('Variable annuity values are not guaranteed; only the payout rate and any living-benefit rider set a floor.');
      return out.join('\n');
    }
  });

  /* ============================ BONDS ============================ */

  add({
    id: 'i-bond-calculator',
    name: 'I Bond Calculator',
    group: 'Bond Calculators',
    desc: 'Project a Series I savings bond using its fixed rate plus the semiannual inflation adjustment.',
    fields: [
      F('amount', 'Purchase amount ($)', 10000),
      F('fixed', 'Fixed rate (%)', 1.3),
      F('infl', 'Semiannual inflation rate (%)', 1.5),
      F('years', 'Years held', 10),
      S('early', 'Redeem before 5 years?', 'no', [['no', 'No - hold 5+ years'], ['yes', 'Yes - apply 3-month penalty']])
    ],
    run(v) {
      const P = Math.max(25, num(v.amount, 10000));
      const fixed = num(v.fixed, 1.3) / 100;
      const infl = num(v.infl, 1.5) / 100;
      const years = clamp(Math.round(num(v.years, 10)), 1, 30);
      const composite = fixed + 2 * infl + fixed * infl;
      const rHalf = composite / 2;
      const penalty = v.early === 'yes';
      let bal = P;
      const rows = [];
      let cumInt = 0;
      for (let y = 1; y <= years; y++) {
        const start = bal;
        bal = bal * Math.pow(1 + rHalf, 2);
        cumInt += bal - start;
        const redeem = penalty && y < 5 ? bal * (1 - (Math.pow(1 + rHalf, 2) - 1) * 0.5) : bal;
        rows.push(row([String(y), money(bal), money(bal - P), money(penalty && y < 5 ? redeem : bal)], [-4, 14, 14, 14]));
      }
      const eff = Math.pow(bal / P, 1 / years) - 1;
      const real = (1 + eff) / (1 + Math.pow(1 + infl, 2) - 1) - 1;
      const out = [
        head('Series I Savings Bond Projection'),
        kv('Purchase amount', usd(P)),
        kv('Fixed rate (set at issue)', pct(fixed)),
        kv('Semiannual inflation rate', pct(infl) + '  (about ' + pct(Math.pow(1 + infl, 2) - 1) + ' a year)'),
        kv('Composite rate', pct(composite)),
        kv('Formula', 'fixed + 2 x inflation + fixed x inflation'),
        kv('Half-year accrual rate', pct(rHalf)),
        '',
        sub('Accrued value by year'),
        row(['Yr', 'Value', 'Interest', 'Cash value'], [-4, 14, 14, 14]),
        ...rows,
        '',
        kv('Value after ' + years + ' years', usd(bal)),
        kv('Total interest', usd(bal - P)),
        kv('Effective annual return', pct(eff)),
        kv('Real return after inflation', pct(real)),
        kv('State and local tax on interest', 'yes'),
        kv('Federal tax', 'deferred until redemption')
      ];
      if (penalty) out.push('', 'Early redemption forfeits the last three months of interest, applied here for any year before year 5.');
      out.push('', 'The composite rate resets every six months from the CPI-U, so future inflation changes the actual path.');
      return out.join('\n');
    }
  });

  add({
    id: 't-bill-calculator',
    name: 'T-Bill Calculator',
    group: 'Bond Calculators',
    desc: 'Price a Treasury bill from its discount rate and compare discount, investment and effective yields.',
    fields: [
      F('face', 'Face value ($)', 10000),
      F('disc', 'Bank discount rate (%)', 4.75),
      F('days', 'Days to maturity', 91)
    ],
    run(v) {
      const face = Math.max(1, num(v.face, 10000));
      const d = clamp(num(v.disc, 4.75), 0, 100) / 100;
      const days = clamp(Math.round(num(v.days, 91)), 1, 365);
      const price = face * (1 - d * days / 360);
      if (price <= 0) return 'That discount rate and term give a price of zero or below. Lower the discount rate or shorten the term.';
      const gain = face - price;
      const dYield = gain / face * 360 / days;
      const iYield = gain / price * 365 / days;
      const eff = Math.pow(1 + gain / price, 365 / days) - 1;
      const rows = [];
      [28, 91, 182, 364].forEach((dte) => {
        const p = face * (1 - d * dte / 360);
        if (p > 0) {
          rows.push(row([String(dte), money(p), pct((face - p) / face * 360 / dte), pct((face - p) / p * 365 / dte)], [-6, 13, 12, 12]));
        }
      });
      return [
        head('Treasury Bill Pricing and Yields'),
        kv('Face value', usd(face)),
        kv('Days to maturity', days),
        kv('Bank discount rate', pct(d)),
        '',
        kv('Purchase price', usd(price)),
        kv('Discount from face', usd(gain)),
        kv('Bank discount yield', pct(dYield) + '  (360-day, on face)'),
        kv('Investment / bond-equivalent yield', pct(iYield) + '  (365-day, on price)'),
        kv('Effective annual yield', pct(eff)),
        kv('Yield pick-up vs discount yield', nf((iYield - dYield) * 100, 3) + ' percentage points'),
        '',
        sub('Same discount rate, different terms'),
        row(['Days', 'Price', 'Discount yld', 'Bond equiv.'], [-6, 13, 12, 12]),
        ...rows,
        '',
        'T-bills are sold at a discount and pay face at maturity; the quoted discount yield understates the true return because it uses face value and a 360-day year.'
      ].join('\n');
    }
  });

  add({
    id: 'treasury-inflation-protected-securities-tips-calculator',
    name: 'Treasury Inflation-Protected Securities (TIPS) Calculator',
    group: 'Bond Calculators',
    desc: 'Project TIPS principal adjustments, semiannual coupons and real versus nominal outcomes.',
    fields: [
      F('par', 'Par / purchase amount ($)', 10000),
      F('coupon', 'Real coupon rate (%)', 2.125),
      F('years', 'Years to maturity', 10),
      F('infl', 'Assumed annual inflation (%)', 2.5)
    ],
    run(v) {
      const par = Math.max(100, num(v.par, 10000));
      const cpn = clamp(num(v.coupon, 2.125), 0, 20) / 100;
      const years = clamp(Math.round(num(v.years, 10)), 1, 30);
      const infl = num(v.infl, 2.5) / 100;
      const halfInfl = Math.pow(1 + infl, 0.5) - 1;
      let principal = par, totalCpn = 0;
      const rows = [];
      for (let y = 1; y <= years; y++) {
        let cY = 0;
        for (let h = 0; h < 2; h++) {
          principal = principal * (1 + halfInfl);
          const c = principal * cpn / 2;
          cY += c;
          totalCpn += c;
        }
        rows.push(row([String(y), money(principal), money(cY), money(principal + totalCpn)], [-4, 15, 13, 16]));
      }
      const totalNominal = principal + totalCpn;
      const realCoupons = par * cpn * years;
      const nominalGain = totalNominal - par;
      const annualNom = Math.pow(totalNominal / par, 1 / years) - 1;
      return [
        head('TIPS Projection'),
        kv('Par value', usd(par)),
        kv('Real coupon rate', pct(cpn)),
        kv('Semiannual coupon payment', usd(par * cpn / 2) + ' on the adjusted principal'),
        kv('Assumed annual inflation', pct(infl)),
        kv('Semiannual inflation factor', nf(1 + halfInfl, 6)),
        kv('Years to maturity', years),
        '',
        sub('Inflation-adjusted cash flows'),
        row(['Yr', 'Adj. principal', 'Coupons', 'Total value'], [-4, 15, 13, 16]),
        ...rows,
        '',
        kv('Final adjusted principal', usd(principal)),
        kv('Total nominal coupons', usd(totalCpn)),
        kv('Total nominal received', usd(totalNominal)),
        kv('Real coupons at par', usd(realCoupons)),
        kv('Nominal gain over par', usd(nominalGain)),
        kv('Approximate nominal annual return', pct(annualNom)),
        kv('Real annual return', pct(cpn)),
        '',
        'Coupons are taxed federally each year even though the inflation adjustment to principal is not paid until maturity; deflation can reduce principal, but the par value at maturity is floored.'
      ].join('\n');
    }
  });

  add({
    id: 'zero-coupon-bond-calculator',
    name: 'Zero Coupon Bond Calculator',
    group: 'Bond Calculators',
    desc: 'Price a zero coupon bond from face value, yield and term, with the accretion path and duration.',
    fields: [
      F('face', 'Face value ($)', 1000),
      F('ytm', 'Yield to maturity (%)', 5),
      F('years', 'Years to maturity', 10),
      S('comp', 'Compounding', 'semiannual', [['annual', 'Annual'], ['semiannual', 'Semiannual'], ['quarterly', 'Quarterly'], ['monthly', 'Monthly']])
    ],
    run(v) {
      const face = Math.max(1, num(v.face, 1000));
      const y = num(v.ytm, 5) / 100;
      const years = clamp(num(v.years, 10), 0.25, 50);
      const m = FREQ[v.comp] || 2;
      const n = Math.max(1, Math.round(years * m));
      const rp = y / m;
      const price = face / Math.pow(1 + rp, n);
      const gain = face - price;
      const effAnnual = Math.pow(1 + rp, m) - 1;
      const rows = [];
      const step = Math.max(1, Math.round(n / 12));
      for (let k = 0; k <= n; k += step) {
        const t = k / m;
        const val = face / Math.pow(1 + rp, n - k);
        rows.push(row([nf(t, 2), String(k), money(val), money(val - price)], [-6, 6, 13, 14]));
      }
      if (n % step !== 0) rows.push(row([nf(years, 2), String(n), money(face), money(gain)], [-6, 6, 13, 14]));
      return [
        head('Zero Coupon Bond Price'),
        kv('Face value at maturity', usd(face)),
        kv('Yield to maturity', pct(y) + ' nominal'),
        kv('Compounding', m + ' times a year'),
        kv('Periods', n),
        '',
        kv('Price today', usd(price)),
        kv('Deep discount', usd(gain)),
        kv('Price as % of face', pct(price / face)),
        kv('Effective annual yield', pct(effAnnual)),
        kv('Macaulay duration', nf(years, 2) + ' years (equal to maturity)'),
        kv('Modified duration', nf(years / (1 + rp), 2)),
        kv('Price if yield rises 1 point', usd(face / Math.pow(1 + (y + 0.01) / m, n))),
        kv('Price if yield falls 1 point', usd(face / Math.pow(1 + Math.max(0.0001, y - 0.01) / m, n))),
        '',
        sub('Accretion path (imputed interest)'),
        row(['Years', 'Period', 'Value', 'Gain'], [-6, 6, 13, 14]),
        ...rows,
        '',
        'No coupons are paid, so the whole return arrives as the pull to par; the annual accretion is taxable income in a taxable account.'
      ].join('\n');
    }
  });

  /* ============================ CREDIT CARDS ============================ */

  add({
    id: 'credit-card-interest-calculator',
    name: 'Credit Card Interest Calculator',
    group: 'Credit Card Calculators',
    desc: 'See months to clear a card balance, total interest paid and what a minimum-payment habit costs.',
    fields: [
      F('balance', 'Current balance ($)', 5000),
      F('apr', 'Purchase APR (%)', 24),
      F('pay', 'Fixed monthly payment ($)', 200),
      F('minpct', 'Minimum payment (% of balance)', 3),
      F('minfloor', 'Minimum payment floor ($)', 25)
    ],
    run(v) {
      const bal0 = Math.max(1, num(v.balance, 5000));
      const apr = clamp(num(v.apr, 24), 0, 100) / 100;
      const pay = Math.max(1, num(v.pay, 200));
      const minPct = clamp(num(v.minpct, 3), 0.5, 100) / 100;
      const floorAmt = Math.max(0, num(v.minfloor, 25));
      const rm = apr / 12;
      const sim = (fixed, isMin) => {
        let bal = bal0, months = 0, interest = 0;
        while (bal > 0.01 && months < 720) {
          const i = bal * rm;
          let p = isMin ? Math.max(bal * minPct, floorAmt) : fixed;
          p = Math.min(p, bal + i);
          if (p <= i && p < bal) { months = 999; break; }
          bal = bal + i - p;
          interest += i;
          months++;
        }
        return { months, interest, bal, stuck: months >= 720 };
      };
      const fixedRes = sim(pay, false);
      if (fixedRes.stuck) {
        const need = bal0 * rm;
        return [
          head('Payment too low to amortise'),
          kv('Balance', usd(bal0)),
          kv('Monthly interest at ' + pct(apr), usd(need)),
          kv('Your payment', usd(pay)),
          '',
          'A payment of ' + usd(pay) + ' does not cover the ' + usd(need) + ' of interest charged each month, so the balance never falls.',
          'Raise the payment above ' + usd(need + 1) + ' to start reducing principal.',
          'Paying ' + usd(need + 50) + ' a month would clear the balance in about ' + (sim(need + 50, false).months) + ' months.'
        ].join('\n');
      }
      const minRes = sim(0, true);
      const rows = [];
      let bal = bal0, cumI = 0;
      const show = Math.min(fixedRes.months, 24);
      for (let m = 1; m <= show; m++) {
        const i = bal * rm;
        const p = Math.min(pay, bal + i);
        bal = bal + i - p;
        cumI += i;
        rows.push(row([String(m), money(p), money(i), money(Math.max(0, p - i)), money(Math.max(0, bal))], [-5, 11, 11, 11, 13]));
      }
      return [
        head('Credit Card Payoff'),
        kv('Balance', usd(bal0)),
        kv('APR', pct(apr) + '  (' + pct(rm, 4) + ' a month)'),
        kv('Fixed payment', usd(pay)),
        '',
        kv('Months to payoff', fixedRes.months + '  (' + nf(fixedRes.months / 12, 1) + ' years)'),
        kv('Total interest paid', usd(fixedRes.interest)),
        kv('Total paid', usd(bal0 + fixedRes.interest)),
        kv('Interest as % of balance', pct(fixedRes.interest / bal0)),
        kv('Daily interest cost at start', usd(bal0 * rm / 30)),
        '',
        sub('Minimum-payment comparison'),
        kv('Starting minimum (' + pct(minPct) + ', floor ' + usd(floorAmt) + ')', usd(Math.max(bal0 * minPct, floorAmt))),
        kv('Months paying the minimum', minRes.months >= 999 ? 'never clears' : String(minRes.months)),
        kv('Interest paying the minimum', minRes.months >= 999 ? 'unbounded' : usd(minRes.interest)),
        kv('Extra interest from minimums', minRes.months >= 999 ? 'unbounded' : usd(minRes.interest - fixedRes.interest)),
        kv('Extra months from minimums', minRes.months >= 999 ? 'unbounded' : String(minRes.months - fixedRes.months)),
        '',
        sub('First ' + show + ' months'),
        row(['Mo', 'Payment', 'Interest', 'Principal', 'Balance'], [-5, 11, 11, 11, 13]),
        ...rows,
        '',
        'A faster route: pay ' + usd(pay + 100) + ' a month and the balance clears in ' + sim(pay + 100, false).months + ' months with ' + usd(sim(pay + 100, false).interest) + ' of interest.'
      ].join('\n');
    }
  });

  /* ============================ CRYPTO ============================ */

  add({
    id: 'electricity-cost-of-bitcoin-mining-calculator',
    name: 'Electricity Cost of Bitcoin Mining Calculator',
    group: 'Cryptocurrency Calculators',
    desc: 'Work out daily mining revenue against electricity cost and the bitcoin price needed to break even.',
    fields: [
      F('power', 'Miner power draw (W)', 3250),
      F('rate', 'Electricity rate (per kWh)', 0.08),
      F('hash', 'Miner hashrate (TH/s)', 110),
      F('network', 'Network hashrate (EH/s)', 700),
      F('reward', 'Block reward (BTC)', 3.125),
      F('price', 'Bitcoin price ($)', 95000),
      F('pool', 'Pool fee (%)', 1),
      F('hw', 'Hardware cost ($)', 4000)
    ],
    run(v) {
      const watts = Math.max(1, num(v.power, 3250));
      const rate = Math.max(0, num(v.rate, 0.08));
      const th = Math.max(0, num(v.hash, 110));
      const netEH = Math.max(0.001, num(v.network, 700));
      const reward = Math.max(0, num(v.reward, 3.125));
      const btc = Math.max(0, num(v.price, 95000));
      const pool = clamp(num(v.pool, 1), 0, 50) / 100;
      const hw = Math.max(0, num(v.hw, 4000));
      const share = th / (netEH * 1e6);
      const blocksPerDay = 144;
      const grossBtc = share * blocksPerDay * reward;
      const netBtc = grossBtc * (1 - pool);
      const rev = netBtc * btc;
      const kwh = watts / 1000 * 24;
      const cost = kwh * rate;
      const profit = rev - cost;
      const margin = safeDiv(profit, rev);
      const breakeven = netBtc > 0 ? cost / netBtc : 0;
      const btcPerKwh = kwh > 0 ? netBtc / kwh : 0;
      const monthsToHw = profit > 0 ? hw / (profit * 30.4) : 0;
      const rows = [];
      [0.5, 1, 2, 3].forEach((mult) => {
        const r2 = netBtc * btc * mult;
        const c2 = cost * mult;
        const pr = r2 - c2;
        rows.push(row([mult === 1 ? '1 day' : mult + ' days', money(r2), money(c2), (pr >= 0 ? '+' : '') + money(pr)], [-9, 14, 13, 14]));
      });
      rows.push(row(['30 days', money(rev * 30.4), money(cost * 30.4), (profit >= 0 ? '+' : '') + money(profit * 30.4)], [-9, 14, 13, 14]));
      rows.push(row(['365 days', money(rev * 365), money(cost * 365), (profit >= 0 ? '+' : '') + money(profit * 365)], [-9, 14, 13, 14]));
      return [
        head('Bitcoin Mining Electricity Cost'),
        kv('Miner', nf(watts, 0) + ' W at ' + nf(th, 1) + ' TH/s'),
        kv('Network hashrate', nf(netEH, 1) + ' EH/s'),
        kv('Your share of the network', nf(share * 100, 6) + '%'),
        kv('Gross BTC per day', nf(grossBtc, 8)),
        kv('Net BTC after ' + pct(pool, 2) + ' pool fee', nf(netBtc, 8)),
        '',
        kv('Daily revenue at ' + usd(btc, 0), usd(rev)),
        kv('Daily energy use', nf(kwh, 2) + ' kWh'),
        kv('Daily electricity cost', usd(cost)),
        kv('Daily profit / loss', (profit >= 0 ? '+' : '') + usd(profit)),
        kv('Margin', pct(margin)),
        kv('Monthly profit at this price', (profit >= 0 ? '+' : '') + usd(profit * 30.4)),
        kv('Annual profit at this price', (profit >= 0 ? '+' : '') + usd(profit * 365)),
        '',
        sub('Break-even points'),
        kv('BTC price needed to cover power', usd(breakeven, 0)),
        kv('BTC per kWh mined', nf(btcPerKwh, 10)),
        kv('Rate that zeroes profit', usd(safeDiv(rev, kwh), 4) + ' per kWh'),
        kv('Hardware payback', profit > 0 ? nf(monthsToHw, 1) + ' months' : 'no payback at this price'),
        '',
        sub('Revenue vs cost'),
        row(['Period', 'Revenue', 'Cost', 'Net'], [-9, 14, 13, 14]),
        ...rows,
        '',
        'Assumes a constant network hashrate, block reward and price. Difficulty rises and halvings cut the BTC you mine, while fees paid to the pool are excluded from the price break-even.'
      ].join('\n');
    }
  });

  add({
    id: 'impermanent-loss-calculator',
    name: 'Impermanent Loss Calculator',
    group: 'Cryptocurrency Calculators',
    desc: 'Quantify impermanent loss for a 50/50 liquidity position against simply holding the tokens.',
    fields: [
      F('p0', 'Initial price ($)', 2000),
      F('p1', 'New price ($)', 2500),
      F('deposit', 'Liquidity deposit ($)', 10000),
      F('feeApr', 'Pool fee APR (%)', 20),
      F('days', 'Days in the pool', 30)
    ],
    run(v) {
      const p0 = Math.max(0.0000001, num(v.p0, 2000));
      const p1 = Math.max(0.0000001, num(v.p1, 2500));
      const dep = Math.max(1, num(v.deposit, 10000));
      const feeApr = Math.max(0, num(v.feeApr, 20)) / 100;
      const days = clamp(Math.round(num(v.days, 30)), 1, 3650);
      const k = p1 / p0;
      const ratio = 2 * Math.sqrt(k) / (1 + k);
      const il = ratio - 1;
      const units = dep / 2 / p0;
      const hodl = units * p0 + units * p1;
      const lp = dep * ratio;
      const fees = dep * feeApr * days / 365;
      const lpWithFees = lp + fees;
      const netVsHodl = lpWithFees - hodl;
      const rows = [];
      [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4].forEach((kk) => {
        const rr = 2 * Math.sqrt(kk) / (1 + kk) - 1;
        const lpV = dep * (1 + rr);
        const holdV = dep * (1 + kk) / 2;
        rows.push(row([nf(kk, 2) + 'x', pct(rr, 3), usd(lpV - dep), usd(lpV + dep * feeApr * days / 365 - holdV)], [-6, 10, 15, 16]));
      });
      return [
        head('Impermanent Loss for a 50/50 Pool'),
        kv('Initial price', usd(p0, 4)),
        kv('New price', usd(p1, 4)),
        kv('Price ratio', nf(k, 4) + 'x'),
        kv('Deposit', usd(dep)),
        '',
        kv('Impermanent loss', pct(il, 3)),
        kv('LP value now', usd(lp)),
        kv('Value if simply held', usd(hodl)),
        kv('Loss versus holding', usd(lp - hodl)),
        kv('Token split in LP', nf(dep / 2 / p0 / Math.sqrt(k), 6) + ' units + ' + usd(dep / 2 * Math.sqrt(k))),
        '',
        sub('Fees and net result over ' + days + ' days'),
        kv('Fee APR', pct(feeApr)),
        kv('Fees earned', usd(fees)),
        kv('LP value plus fees', usd(lpWithFees)),
        kv('Net versus holding', (netVsHodl >= 0 ? '+' : '') + usd(netVsHodl)),
        kv('Fee yield needed to offset IL', pct(-il * 365 / days, 2) + ' APR over this period'),
        '',
        sub('Loss table by price move'),
        row(['Ratio', 'IL', 'LP vs deposit', 'Net vs hold'], [-6, 10, 15, 16]),
        ...rows,
        '',
        'IL = 2 x sqrt(k) / (1 + k) - 1, where k is the new price divided by the initial price. It is symmetric: a 2x and a 0.5x move both cost about 5.7%.'
      ].join('\n');
    }
  });

  add({
    id: 'satoshi-to-usd-converter',
    name: 'Satoshi to USD Converter',
    group: 'Cryptocurrency Calculators',
    desc: 'Convert satoshis to dollars and back at a chosen bitcoin price, with common denomination values.',
    fields: [
      F('sats', 'Satoshis', 1000000),
      F('price', 'Bitcoin price ($)', 95000),
      F('usd', 'Amount in USD to convert back', 25)
    ],
    run(v) {
      const sats = Math.max(0, num(v.sats, 1000000));
      const price = Math.max(0.01, num(v.price, 95000));
      const usdAmt = Math.max(0, num(v.usd, 25));
      const perSat = price / 1e8;
      const value = sats * perSat;
      const btc = sats / 1e8;
      const backSats = usdAmt / perSat;
      const rows = [];
      [1, 100, 1000, 10000, 100000, 1000000, 10000000, 100000000].forEach((s) => {
        rows.push(row([nf(s, 0), nf(s / 1e8, 8), usd(s * perSat, 4)], [-12, 14, 13]));
      });
      return [
        head('Satoshi to USD'),
        kv('Bitcoin price', usd(price, 2)),
        kv('1 satoshi', usd(perSat, 8)),
        kv('1,000 satoshi', usd(perSat * 1000, 5)),
        '',
        kv('Satoshis entered', nf(sats, 0)),
        kv('Equals BTC', nf(btc, 8)),
        kv('Value in USD', usd(value, 4)),
        '',
        sub('Reverse conversion'),
        kv(usd(usdAmt, 2) + ' buys', nf(backSats, 0) + ' sats'),
        kv('...which is', nf(backSats / 1e8, 8) + ' BTC'),
        kv('Sats needed for $1', nf(1 / perSat, 2)),
        '',
        sub('Common amounts at this price'),
        row(['Satoshis', 'BTC', 'USD'], [-12, 14, 13]),
        ...rows,
        '',
        '1 bitcoin = 100,000,000 satoshis, so a satoshi is one hundred-millionth of a coin.'
      ].join('\n');
    }
  });

  /* ============================ DEBT ============================ */

  add({
    id: 'debt-to-income-ratio-calculator',
    name: 'Debt to Income Ratio Calculator',
    group: 'Debt Calculators',
    desc: 'Measure front-end and back-end DTI against lender limits and see the payment that still fits.',
    fields: [
      F('income', 'Gross monthly income ($)', 8000),
      F('housing', 'Housing payment (rent or PITI)', 2000),
      F('other', 'Other monthly debt payments', 500),
      F('newpay', 'Proposed new payment ($)', 400)
    ],
    run(v) {
      const inc = Math.max(1, num(v.income, 8000));
      const hs = Math.max(0, num(v.housing, 2000));
      const oth = Math.max(0, num(v.other, 500));
      const np = Math.max(0, num(v.newpay, 400));
      const front = hs / inc;
      const back = (hs + oth) / inc;
      const withNew = (hs + oth + np) / inc;
      const verdict = (x) => (x <= 0.28 ? 'strong' : x <= 0.36 ? 'acceptable' : x <= 0.43 ? 'stretched' : x <= 0.5 ? 'high' : 'very high');
      const maxAt = (limit) => limit * inc;
      return [
        head('Debt to Income Ratio'),
        kv('Gross monthly income', usd(inc)),
        kv('Housing payment', usd(hs)),
        kv('Other debt payments', usd(oth)),
        '',
        kv('Front-end DTI', pct(front) + '  (' + verdict(front) + ')'),
        kv('Back-end DTI', pct(back) + '  (' + verdict(back) + ')'),
        kv('Back-end with new payment', pct(withNew) + '  (' + verdict(withNew) + ')'),
        kv('Total monthly debt', usd(hs + oth + np)),
        kv('Income left after debt', usd(inc - hs - oth - np)),
        kv('Coverage of debt by income', nf(safeDiv(inc, hs + oth + np), 2) + 'x'),
        '',
        sub('Lender limits on total debt'),
        kv('28% front-end', usd(maxAt(0.28)) + ' of housing cost'),
        kv('36% back-end', usd(maxAt(0.36)) + ' of total debt'),
        kv('43% qualified mortgage', usd(maxAt(0.43))),
        kv('50% hard ceiling', usd(maxAt(0.5))),
        '',
        sub('Room left'),
        kv('Room under 36%', usd(Math.max(0, maxAt(0.36) - hs - oth))),
        kv('Room under 43%', usd(Math.max(0, maxAt(0.43) - hs - oth))),
        kv('Payment that fits at 36%', usd(Math.max(0, maxAt(0.36) - hs - oth))),
        kv('Payment that fits at 43%', usd(Math.max(0, maxAt(0.43) - hs - oth))),
        '',
        'Lenders look at the back-end ratio most; most conventional loans want 36% or less, while 43-50% usually needs compensating factors.'
      ].join('\n');
    }
  });

  add({
    id: 'fixed-charge-coverage-ratio-calculator',
    name: 'Fixed Charge Coverage Ratio Calculator',
    group: 'Debt Calculators',
    desc: 'Test how many times operating profit covers interest, leases and scheduled principal.',
    fields: [
      F('ebit', 'EBIT ($)', 500000),
      F('lease', 'Lease payments ($)', 50000),
      F('interest', 'Interest expense ($)', 60000),
      F('principal', 'Scheduled principal repayment ($)', 80000),
      F('tax', 'Tax rate (%)', 25),
      F('dep', 'Depreciation & amortisation ($)', 0)
    ],
    run(v) {
      const ebit = num(v.ebit, 500000);
      const lease = Math.max(0, num(v.lease, 50000));
      const interest = Math.max(0, num(v.interest, 60000));
      const principal = Math.max(0, num(v.principal, 80000));
      const tax = clamp(num(v.tax, 25), 0, 99) / 100;
      const dep = Math.max(0, num(v.dep, 0));
      const preTaxPrincipal = principal / (1 - tax);
      const numer = ebit + lease;
      const denom = interest + lease + preTaxPrincipal;
      if (denom <= 0) return 'Fixed charges come to zero, so no ratio can be formed. Enter interest, lease or principal payments.';
      const ratio = numer / denom;
      const ebitda = ebit + dep;
      const ratioEbitda = (ebitda + lease) / denom;
      const rating = ratio >= 2 ? 'very comfortable' : ratio >= 1.5 ? 'comfortable' : ratio >= 1.25 ? 'adequate' : ratio >= 1 ? 'thin' : 'shortfall';
      const rows = [];
      [-0.2, -0.1, 0, 0.1, 0.2].forEach((d) => {
        const e = ebit * (1 + d);
        rows.push(row([(d >= 0 ? '+' : '') + pct(d, 0), money(e), money((e + lease) / denom), ((e + lease) / denom >= 1 ? 'covers' : 'short')], [-6, 14, 12, 9]));
      });
      const cushion = numer - denom;
      return [
        head('Fixed Charge Coverage Ratio'),
        kv('EBIT', usd(ebit)),
        kv('Lease payments', usd(lease)),
        kv('Interest expense', usd(interest)),
        kv('Scheduled principal', usd(principal)),
        kv('Principal grossed up at ' + pct(tax) + ' tax', usd(preTaxPrincipal)),
        '',
        kv('Numerator (EBIT + leases)', usd(numer)),
        kv('Denominator (all fixed charges)', usd(denom)),
        kv('Fixed charge coverage ratio', nf(ratio, 3) + 'x'),
        kv('Assessment', rating),
        kv('Cash cushion after fixed charges', usd(cushion)),
        kv('EBITDA-based ratio', nf(ratioEbitda, 3) + 'x'),
        '',
        sub('EBIT sensitivity'),
        row(['Change', 'EBIT', 'FCCR', 'Status'], [-6, 14, 12, 9]),
        ...rows,
        '',
        kv('EBIT needed for 1.25x', usd(Math.max(0, 1.25 * denom - lease))),
        kv('EBIT needed for 1.50x', usd(Math.max(0, 1.5 * denom - lease))),
        '',
        'Principal is paid with after-tax dollars, so it is grossed up by (1 - tax rate) before it enters the denominator. Lenders typically want 1.25x or more.'
      ].join('\n');
    }
  });

  add({
    id: 'interest-coverage-ratio-calculator',
    name: 'Interest Coverage Ratio Calculator',
    group: 'Debt Calculators',
    desc: 'Compare operating profit with interest expense, including an EBITDA-based version.',
    fields: [
      F('ebit', 'EBIT ($)', 750000),
      F('interest', 'Interest expense ($)', 150000),
      F('dep', 'Depreciation & amortisation ($)', 100000)
    ],
    run(v) {
      const ebit = num(v.ebit, 750000);
      const interest = Math.max(0, num(v.interest, 150000));
      const dep = Math.max(0, num(v.dep, 100000));
      if (interest <= 0) return 'Interest expense is zero, so there is no coverage ratio to compute.';
      const icr = ebit / interest;
      const ebitda = ebit + dep;
      const ebitdaIcr = ebitda / interest;
      const cushion = ebit - interest;
      const drop = 1 - 1 / icr;
      const grade = (x) => (x >= 8 ? 'excellent' : x >= 5 ? 'strong' : x >= 3 ? 'solid' : x >= 2 ? 'adequate' : x >= 1 ? 'weak' : 'cannot cover');
      const rows = [];
      [0.5, 0.75, 1, 1.25, 1.5, 2].forEach((mult) => {
        rows.push(row([pct(mult), money(interest * mult), money(ebit - interest * mult), nf(ebit / (interest * mult), 2) + 'x'], [-9, 13, 15, 9]));
      });
      return [
        head('Interest Coverage Ratio'),
        kv('EBIT', usd(ebit)),
        kv('Interest expense', usd(interest)),
        '',
        kv('Interest coverage ratio', nf(icr, 3) + 'x'),
        kv('Interpretation', grade(icr)),
        kv('EBIT cushion above interest', usd(cushion)),
        kv('EBIT fall before cover hits 1x', pct(clamp(drop, 0, 1))),
        '',
        kv('EBITDA', usd(ebitda)),
        kv('EBITDA / interest', nf(ebitdaIcr, 3) + 'x'),
        kv('Interest as % of EBIT', pct(safeDiv(interest, ebit))),
        kv('Interest as % of EBITDA', pct(safeDiv(interest, ebitda))),
        '',
        sub('What higher debt would do'),
        row(['Interest', 'Amount', 'EBIT left', 'ICR'], [-9, 13, 15, 9]),
        ...rows,
        '',
        'A ratio under 2x leaves little room for a bad year; 3x or better is normally considered safe.'
      ].join('\n');
    }
  });

  add({
    id: 'times-interest-earned-ratio-calculator',
    name: 'Times Interest Earned Ratio Calculator',
    group: 'Debt Calculators',
    desc: 'Work back from net income to EBIT and test how many times earnings cover interest.',
    fields: [
      F('ni', 'Net income ($)', 400000),
      F('tax', 'Effective tax rate (%)', 25),
      F('interest', 'Interest expense ($)', 150000),
      F('ebitOverride', 'EBIT if known ($, 0 = derive)', 0)
    ],
    run(v) {
      const ni = num(v.ni, 400000);
      const tax = clamp(num(v.tax, 25), 0, 99) / 100;
      const interest = Math.max(0, num(v.interest, 150000));
      const override = num(v.ebitOverride, 0);
      if (interest <= 0) return 'Interest expense is zero, so the times interest earned ratio does not apply.';
      const ebit = override > 0 ? override : ni / (1 - tax) + interest;
      const ebt = ebit - interest;
      const tie = ebit / interest;
      const grade = tie >= 8 ? 'very strong' : tie >= 4 ? 'strong' : tie >= 2.5 ? 'adequate' : tie >= 1.5 ? 'thin' : tie >= 1 ? 'marginal' : 'insufficient';
      const rows = [];
      [0, 0.25, 0.5, 0.75, 1, 1.5].forEach((m) => {
        const i2 = interest * (1 + m);
        rows.push(row([pct(m, 0), money(i2), nf(ebit / i2, 2) + 'x', ebit / i2 >= 1 ? 'covered' : 'not covered'], [-6, 13, 9, 12]));
      });
      return [
        head('Times Interest Earned'),
        kv('Net income', usd(ni)),
        kv('Effective tax rate', pct(tax)),
        kv('Interest expense', usd(interest)),
        '',
        kv('Pre-tax income (derived)', usd(ni / (1 - tax))),
        kv('EBIT', usd(ebit) + (override > 0 ? '  (entered directly)' : '  (net income / (1 - t) + interest)')),
        kv('Times interest earned', nf(tie, 3) + 'x'),
        kv('Assessment', grade),
        kv('Earnings after interest', usd(ebt)),
        kv('Interest as % of EBIT', pct(safeDiv(interest, ebit))),
        kv('EBIT fall that wipes out cover', pct(clamp(1 - 1 / tie, 0, 1))),
        '',
        sub('Stress test: extra interest'),
        row(['More', 'Interest', 'TIE', 'Status'], [-6, 13, 9, 12]),
        ...rows,
        '',
        'TIE = EBIT / interest. Because interest is paid before tax, it is compared with operating profit rather than net income.'
      ].join('\n');
    }
  });

  /* ============================ EFFICIENCY ============================ */

  add({
    id: 'bradford-factor-calculator',
    name: 'Bradford Factor Calculator',
    group: 'Efficiency Calculators',
    desc: 'Score absence patterns with the Bradford formula, which punishes short frequent spells.',
    fields: [
      F('spells', 'Number of absence spells', 4),
      F('days', 'Total days absent', 12),
      F('period', 'Reference period (weeks)', 52)
    ],
    run(v) {
      const s = clamp(Math.round(num(v.spells, 4)), 0, 100);
      const d = clamp(num(v.days, 12), 0, 365);
      const weeks = clamp(Math.round(num(v.period, 52)), 1, 260);
      const score = s * s * d;
      const band = score === 0 ? 'no absence' : score < 51 ? 'acceptable' : score < 100 ? 'review' : score < 200 ? 'concern' : score < 400 ? 'formal warning zone' : 'high risk';
      const avg = s > 0 ? d / s : 0;
      const rows = [];
      for (let k = 0; k <= 6; k++) {
        rows.push(row([String(k), money(k * k * d, 0), k === s ? '<- your pattern' : ''], [-6, 10, 18]));
      }
      const sameDays = [];
      for (let k = 1; k <= 6; k++) {
        const dd = Math.max(0, d);
        sameDays.push(row([String(k), nf(dd / k, 2), money(k * k * dd, 0)], [-8, 10, 12]));
      }
      return [
        head('Bradford Factor'),
        kv('Spells of absence', s),
        kv('Total days absent', nf(d, 1)),
        kv('Average days per spell', nf(avg, 2)),
        kv('Reference period', weeks + ' weeks'),
        '',
        kv('Bradford factor', money(score, 0)),
        kv('Band', band),
        kv('Days per spell weighting', 'each extra spell multiplies the score'),
        kv('Score if it came as one spell', money(d, 0)),
        kv('Penalty for fragmentation', money(score - d, 0) + '  (' + nf(safeDiv(score, d || 1), 1) + 'x)'),
        '',
        sub('Score for the same days split into more spells'),
        row(['Spells', 'Days/spell', 'Score'], [-8, 10, 12]),
        ...sameDays,
        '',
        sub('Score by spell count at ' + nf(d, 1) + ' days'),
        row(['Spells', 'Score', ''], [-6, 10, 18]),
        ...rows,
        '',
        'Bradford factor = S x S x D, where S is the number of spells and D is total days. Frequent single days score far higher than one long absence.'
      ].join('\n');
    }
  });

  add({
    id: 'eoq-calculator',
    name: 'EOQ Calculator',
    group: 'Efficiency Calculators',
    desc: 'Find the order quantity that balances ordering cost against holding cost.',
    fields: [
      F('demand', 'Annual demand (units)', 12000),
      F('orderCost', 'Cost per order ($)', 250),
      F('holdCost', 'Holding cost per unit per year ($)', 4),
      F('unitCost', 'Unit purchase cost ($, optional)', 40)
    ],
    run(v) {
      const D = Math.max(1, num(v.demand, 12000));
      const S = Math.max(0.01, num(v.orderCost, 250));
      const H = Math.max(0.01, num(v.holdCost, 4));
      const P = Math.max(0, num(v.unitCost, 40));
      const eoq = Math.sqrt(2 * D * S / H);
      const orders = D / eoq;
      const cycle = 365 / orders;
      const orderCostTotal = orders * S;
      const holdTotal = eoq / 2 * H;
      const total = orderCostTotal + holdTotal;
      const purchase = D * P;
      const rows = [];
      [0.5, 0.75, 1, 1.25, 1.5, 2].forEach((m) => {
        const q = eoq * m;
        const oc = D / q * S;
        const hc = q / 2 * H;
        rows.push(row([money(q, 0), money(oc), money(hc), money(oc + hc)], [-11, 12, 12, 13]));
      });
      return [
        head('Economic Order Quantity'),
        kv('Annual demand', nf(D, 0) + ' units'),
        kv('Ordering cost', usd(S) + ' per order'),
        kv('Holding cost', usd(H) + ' per unit per year'),
        kv('Holding cost as % of unit cost', P > 0 ? pct(H / P) : 'n/a'),
        '',
        kv('EOQ', nf(eoq, 1) + ' units'),
        kv('Orders per year', nf(orders, 2)),
        kv('Days between orders', nf(cycle, 1)),
        kv('Average inventory', nf(eoq / 2, 1) + ' units'),
        '',
        kv('Annual ordering cost', usd(orderCostTotal)),
        kv('Annual holding cost', usd(holdTotal)),
        kv('Total ordering + holding cost', usd(total)),
        kv('Purchase cost of goods', usd(purchase)),
        kv('Total annual stock cost', usd(total + purchase)),
        kv('Cost if ordering 12 times a year', usd(D / (D / 12) * S + (D / 12) / 2 * H)),
        '',
        sub('Cost around the optimum'),
        row(['Order qty', 'Ordering', 'Holding', 'Total'], [-11, 12, 12, 13]),
        ...rows,
        '',
        'EOQ = sqrt(2 x annual demand x order cost / holding cost). At the optimum the ordering cost and holding cost totals are equal.'
      ].join('\n');
    }
  });

  add({
    id: 'fifo-lifo-calculator',
    name: 'FIFO / LIFO Calculator',
    group: 'Efficiency Calculators',
    desc: 'Compare cost of goods sold and ending inventory under FIFO and LIFO for the same purchases.',
    fields: [
      TA('purchases', 'Purchases, one per line as "units @ unit cost"', '200 @ 10.00\n300 @ 11.50\n250 @ 12.75\n150 @ 13.20'),
      F('sold', 'Units sold', 600),
      F('revenue', 'Sales revenue ($)', 12000)
    ],
    run(v) {
      const raw = linesList(v.purchases).map((l) => l.trim()).filter(Boolean);
      const layers = [];
      raw.forEach((l) => {
        const m = l.match(/(-?[\d.,]+)\s*(?:@|at|x|\s)\s*(-?[\d.,]+)/i);
        if (m) {
          const q = parseFloat(m[1].replace(/,/g, ''));
          const c = parseFloat(m[2].replace(/,/g, ''));
          if (Number.isFinite(q) && Number.isFinite(c) && q > 0 && c >= 0) layers.push({ q, c });
        }
      });
      if (!layers.length) return 'Enter at least one purchase line such as "200 @ 10.00" to compare FIFO and LIFO.';
      const totalQty = layers.reduce((a, l) => a + l.q, 0);
      const totalCost = layers.reduce((a, l) => a + l.q * l.c, 0);
      let sold = Math.max(0, num(v.sold, 600));
      const clipped = sold > totalQty;
      if (clipped) sold = totalQty;
      const rev = Math.max(0, num(v.revenue, 12000));
      const consume = (order) => {
        let left = sold, cogs = 0;
        const rem = layers.map((l) => ({ q: l.q, c: l.c }));
        order.forEach((i) => {
          if (left <= 0) return;
          const take = Math.min(left, rem[i].q);
          cogs += take * rem[i].c;
          rem[i].q -= take;
          left -= take;
        });
        const endQty = rem.reduce((a, l) => a + l.q, 0);
        const endVal = rem.reduce((a, l) => a + l.q * l.c, 0);
        return { cogs, endQty, endVal };
      };
      const fifo = consume(layers.map((l, i) => i));
      const lifo = consume(layers.map((l, i) => layers.length - 1 - i));
      const avgCost = totalCost / totalQty;
      const avg = { cogs: sold * avgCost, endQty: totalQty - sold, endVal: (totalQty - sold) * avgCost };
      const layerRows = layers.map((l, i) => row([String(i + 1), nf(l.q, 0), usd(l.c), usd(l.q * l.c)], [-3, 9, 11, 14]));
      const cmp = (name, r) => row([name, money(r.cogs), money(rev - r.cogs), money(r.endVal)], [-8, 13, 13, 13]);
      return [
        head('FIFO vs LIFO Inventory Costing'),
        sub('Purchase layers'),
        row(['#', 'Units', 'Unit cost', 'Layer cost'], [-3, 9, 11, 14]),
        ...layerRows,
        row(['', money(totalQty, 0), '', money(totalCost)], [-3, 9, 11, 14]),
        '',
        kv('Units available', nf(totalQty, 0)),
        kv('Units sold', nf(sold, 0) + (clipped ? '  (capped at units available)' : '')),
        kv('Units in ending inventory', nf(totalQty - sold, 0)),
        kv('Average cost per unit', usd(avgCost, 4)),
        '',
        sub('Method comparison'),
        row(['Method', 'COGS', 'Gross profit', 'Ending inv.'], [-8, 13, 13, 13]),
        cmp('FIFO', fifo),
        cmp('LIFO', lifo),
        cmp('Average', avg),
        '',
        kv('COGS: LIFO minus FIFO', usd(lifo.cogs - fifo.cogs)),
        kv('Ending inventory: FIFO minus LIFO', usd(fifo.endVal - lifo.endVal)),
        kv('Gross profit: FIFO minus LIFO', usd((rev - fifo.cogs) - (rev - lifo.cogs))),
        kv('Gross margin FIFO', pct(safeDiv(rev - fifo.cogs, rev))),
        kv('Gross margin LIFO', pct(safeDiv(rev - lifo.cogs, rev))),
        '',
        clipped ? 'Units sold exceeded stock on hand; the sale was limited to the units available.' : 'When prices rise, LIFO books the newest, dearest units into COGS, lowering taxable profit but also leaving older costs on the balance sheet.',
        'LIFO is not permitted under IFRS, so FIFO or weighted average is used in most countries outside the United States.'
      ].join('\n');
    }
  });

  add({
    id: 'fixed-asset-turnover-calculator',
    name: 'Fixed Asset Turnover Calculator',
    group: 'Efficiency Calculators',
    desc: 'See how much sales each dollar of net fixed assets supports.',
    fields: [
      F('sales', 'Net sales ($)', 2000000),
      F('begin', 'Net fixed assets, beginning ($)', 800000),
      F('end', 'Net fixed assets, ending ($)', 900000),
      F('dep', 'Depreciation for the year ($, optional)', 120000)
    ],
    run(v) {
      const sales = Math.max(0, num(v.sales, 2000000));
      const b = Math.max(0, num(v.begin, 800000));
      const e = Math.max(0, num(v.end, 900000));
      const dep = Math.max(0, num(v.dep, 120000));
      const avg = (b + e) / 2;
      if (avg <= 0) return 'Average fixed assets are zero, so the turnover ratio cannot be computed.';
      const ratio = sales / avg;
      const gross = avg + dep;
      const rows = [
        ['Beginning assets', b],
        ['Ending assets', e],
        ['Average assets', avg],
        ['Estimated gross assets', gross]
      ].map((r) => row([r[0], money(r[1]), money(safeDiv(sales, r[1]))], [-22, 14, 12]));
      return [
        head('Fixed Asset Turnover'),
        kv('Net sales', usd(sales)),
        kv('Beginning net fixed assets', usd(b)),
        kv('Ending net fixed assets', usd(e)),
        kv('Average net fixed assets', usd(avg)),
        '',
        kv('Fixed asset turnover', nf(ratio, 3) + 'x'),
        kv('Sales per $1 of fixed assets', usd(ratio)),
        kv('Fixed assets per $1 of sales', usd(safeDiv(avg, sales), 4)),
        kv('Days of sales per asset dollar', nf(365 / ratio, 1)),
        kv('Turnover on ending assets', nf(safeDiv(sales, e), 3) + 'x'),
        kv('Turnover on gross assets', nf(safeDiv(sales, gross), 3) + 'x'),
        '',
        sub('Base used'),
        row(['Base', 'Value', 'Turnover'], [-22, 14, 12]),
        ...rows,
        '',
        ratio > 4 ? 'A high ratio can mean efficient use of assets - or an old, heavily depreciated asset base.' : ratio < 1 ? 'Below 1x means each dollar of fixed assets generates less than a dollar of annual sales; capacity may be underused.' : 'The ratio sits in a normal range; compare it with prior years and close peers in the same industry.'
      ].join('\n');
    }
  });

  add({
    id: 'fte-calculator',
    name: 'FTE Calculator',
    group: 'Efficiency Calculators',
    desc: 'Convert a mix of weekly hours into full-time equivalents and headcount.',
    fields: [
      TA('hours', 'Weekly hours per employee (comma or line separated)', '40, 40, 40, 30, 20, 40, 35, 24'),
      F('full', 'Full-time hours per week', 40)
    ],
    run(v) {
      const hrs = numList(v.hours);
      const full = clamp(num(v.full, 40), 1, 168);
      if (!hrs.length) return 'Enter at least one weekly hours figure, for example: 40, 40, 30, 20.';
      const total = hrs.reduce((a, b) => a + b, 0);
      const fte = total / full;
      const staff = hrs.length;
      const ft = hrs.filter((h) => h >= full).length;
      const pt = staff - ft;
      const zero = hrs.filter((h) => h <= 0).length;
      const avg = total / staff;
      const sorted = hrs.slice().sort((a, b) => a - b);
      const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
      const buckets = [[0, 10], [10, 20], [20, 30], [30, 40], [40, 1000]];
      const rows = buckets.map((bk) => {
        const c = hrs.filter((h) => h >= bk[0] && h < bk[1]).length;
        return row([bk[1] > 100 ? '40+' : bk[0] + '-' + bk[1] + ' h', String(c), bar(staff ? c / staff : 0, 18)], [-10, 5, 20]);
      });
      return [
        head('Full-Time Equivalent (FTE)'),
        kv('Full-time week', nf(full, 0) + ' hours'),
        kv('Employees listed', staff),
        kv('Total weekly hours', nf(total, 1)),
        '',
        kv('FTE', nf(fte, 2)),
        kv('Headcount', staff),
        kv('FTE per head', nf(safeDiv(fte, staff), 3)),
        kv('Full-time employees (>= ' + nf(full, 0) + ' h)', ft),
        kv('Part-time employees', pt),
        kv('Average hours', nf(avg, 1)),
        kv('Median hours', nf(median, 1)),
        '',
        sub('Hours distribution'),
        row(['Band', 'Count', ''], [-10, 5, 20]),
        ...rows,
        '',
        kv('Annual hours at FTE', nf(fte * 52 * full, 0)),
        kv('Payroll cost at $25/hour', usd(fte * 52 * full * 25, 0)),
        zero > 0 ? zero + ' entries had zero or negative hours and count only as headcount.' : 'Every entry carries positive hours.',
        'FTE = total weekly hours / full-time weekly hours; two 20-hour staff make one FTE but two heads.'
      ].join('\n');
    }
  });

  add({
    id: 'inventory-period-calculator',
    name: 'Inventory Period Calculator',
    group: 'Efficiency Calculators',
    desc: 'Convert inventory turnover into the number of days stock sits before it is sold.',
    fields: [
      F('cogs', 'Cost of goods sold ($)', 900000),
      F('begin', 'Inventory, beginning ($)', 120000),
      F('end', 'Inventory, ending ($)', 140000),
      F('days', 'Days in period', 365)
    ],
    run(v) {
      const cogs = Math.max(0, num(v.cogs, 900000));
      const b = Math.max(0, num(v.begin, 120000));
      const e = Math.max(0, num(v.end, 140000));
      const days = clamp(Math.round(num(v.days, 365)), 1, 366);
      const avg = (b + e) / 2;
      if (avg <= 0) return 'Average inventory is zero, so no inventory period can be calculated.';
      const turn = cogs / avg;
      if (turn <= 0) return 'Cost of goods sold is zero, so there is no inventory period to measure.';
      const period = days / turn;
      const dailyCogs = cogs / days;
      const rows = [];
      [0.5, 0.75, 1, 1.25, 1.5, 2].forEach((m) => {
        const inv = avg * m;
        const t2 = cogs / inv;
        rows.push(row([money(inv), nf(t2, 2) + 'x', nf(days / t2, 1) + ' days'], [-13, 10, 12]));
      });
      return [
        head('Inventory Period'),
        kv('Cost of goods sold', usd(cogs)),
        kv('Beginning inventory', usd(b)),
        kv('Ending inventory', usd(e)),
        kv('Average inventory', usd(avg)),
        kv('Days in period', days),
        '',
        kv('Inventory turnover', nf(turn, 3) + 'x'),
        kv('Inventory period', nf(period, 1) + ' days'),
        kv('Cost of goods sold per day', usd(dailyCogs)),
        kv('Inventory held as days of COGS', nf(safeDiv(avg, dailyCogs), 1) + ' days'),
        kv('Cash tied up per day of stock', usd(dailyCogs)),
        kv('Annual carrying cost at 20%', usd(avg * 0.2)),
        '',
        sub('Inventory period at other stock levels'),
        row(['Average inv.', 'Turnover', 'Period'], [-13, 10, 12]),
        ...rows,
        '',
        period > 120 ? 'Over four months of stock is slow for most retailers; check for obsolete lines and excess safety stock.' : period < 20 ? 'Very fast turnover saves cash but raises the risk of stock-outs.' : 'A moderate inventory period; compare with the industry and with your own prior years.'
      ].join('\n');
    }
  });

  add({
    id: 'inventory-turnover-calculator',
    name: 'Inventory Turnover Calculator',
    group: 'Efficiency Calculators',
    desc: 'Measure how many times inventory is sold and replaced in a period.',
    fields: [
      F('cogs', 'Cost of goods sold ($)', 900000),
      F('begin', 'Inventory, beginning ($)', 120000),
      F('end', 'Inventory, ending ($)', 140000),
      F('days', 'Days in period', 365)
    ],
    run(v) {
      const cogs = Math.max(0, num(v.cogs, 900000));
      const b = Math.max(0, num(v.begin, 120000));
      const e = Math.max(0, num(v.end, 140000));
      const days = clamp(Math.round(num(v.days, 365)), 1, 366);
      const avg = (b + e) / 2;
      if (avg <= 0) return 'Average inventory is zero, so turnover cannot be computed.';
      const turn = cogs / avg;
      const usingEnd = safeDiv(cogs, e);
      const week = 52 * days / 365;
      return [
        head('Inventory Turnover'),
        kv('Cost of goods sold', usd(cogs)),
        kv('Average inventory', usd(avg)),
        kv('Beginning / ending inventory', usd(b) + ' / ' + usd(e)),
        '',
        kv('Inventory turnover', nf(turn, 3) + 'x per period'),
        kv('Days sales of inventory', nf(safeDiv(days, turn), 1) + ' days'),
        kv('Weeks of supply', nf(safeDiv(365 / turn, 7), 1) + ' weeks'),
        kv('Turnover on ending inventory', nf(usingEnd, 3) + 'x'),
        kv('COGS per day', usd(cogs / days)),
        kv('Stock as % of annual COGS', pct(safeDiv(avg, cogs))),
        '',
        sub('Rating'),
        kv('Your turnover', nf(turn, 2) + 'x'),
        kv('Weekly replacement', nf(safeDiv(turn, week), 2) + 'x'),
        bar(clamp(turn / 12, 0, 1), 24) + '  (' + pct(clamp(turn / 12, 0, 1), 0) + ' of a 12x benchmark)',
        '',
        kv('Effect of a 10% stock cut', 'turnover ' + nf(safeDiv(cogs, avg * 0.9), 2) + 'x, days ' + nf(safeDiv(days, safeDiv(cogs, avg * 0.9)), 1)),
        kv('Effect of a 10% stock rise', 'turnover ' + nf(safeDiv(cogs, avg * 1.1), 2) + 'x, days ' + nf(safeDiv(days, safeDiv(cogs, avg * 1.1)), 1)),
        '',
        'Turnover = COGS / average inventory. Higher is generally better, but too high a figure can signal thin stock and lost sales.'
      ].join('\n');
    }
  });

  add({
    id: 'receivables-turnover-ratio-calculator',
    name: 'Receivables Turnover Ratio Calculator',
    group: 'Efficiency Calculators',
    desc: 'Check how quickly credit sales turn into cash and the days sales outstanding behind it.',
    fields: [
      F('creditSales', 'Net credit sales ($)', 1500000),
      F('begin', 'Accounts receivable, beginning ($)', 200000),
      F('end', 'Accounts receivable, ending ($)', 250000),
      F('days', 'Days in period', 365)
    ],
    run(v) {
      const sales = Math.max(0, num(v.creditSales, 1500000));
      const b = Math.max(0, num(v.begin, 200000));
      const e = Math.max(0, num(v.end, 250000));
      const days = clamp(Math.round(num(v.days, 365)), 1, 366);
      const avg = (b + e) / 2;
      if (avg <= 0) return 'Average receivables are zero, so turnover cannot be computed.';
      if (sales <= 0) return 'Enter net credit sales above zero to measure receivables turnover.';
      const turn = sales / avg;
      const dso = days / turn;
      const daily = sales / days;
      const rows = [];
      [15, 30, 45, 60, 90].forEach((d) => {
        const a = daily * d;
        rows.push(row([String(d) + ' days', money(a), nf(safeDiv(sales, a), 2) + 'x'], [-10, 14, 10]));
      });
      return [
        head('Receivables Turnover'),
        kv('Net credit sales', usd(sales)),
        kv('Average receivables', usd(avg)),
        kv('Beginning / ending receivables', usd(b) + ' / ' + usd(e)),
        '',
        kv('Receivables turnover', nf(turn, 3) + 'x'),
        kv('Days sales outstanding', nf(dso, 1) + ' days'),
        kv('Average collection period', nf(dso, 1) + ' days'),
        kv('Credit sales per day', usd(daily)),
        kv('Receivables as % of annual sales', pct(safeDiv(avg, sales))),
        kv('Turnover using ending receivables', nf(safeDiv(sales, e), 3) + 'x'),
        '',
        sub('Receivables needed for a target collection period'),
        row(['Target DSO', 'Receivables', 'Turnover'], [-10, 14, 10]),
        ...rows,
        '',
        dso > 60 ? 'Collection is slow: more than two months of sales sits unpaid. Tighten credit checks and follow up at 30 days.' : dso < 30 ? 'Collections are quick, which keeps working capital free.' : 'Collection is in line with typical 30-45 day terms.',
        'Compare the DSO with your stated terms: a gap of more than ten days usually means late payers are being tolerated.'
      ].join('\n');
    }
  });

  add({
    id: 'reorder-point-calculator',
    name: 'Reorder Point Calculator',
    group: 'Efficiency Calculators',
    desc: 'Set the stock level that triggers a purchase order, including safety stock.',
    fields: [
      F('demand', 'Average daily demand (units)', 120),
      F('lead', 'Supplier lead time (days)', 14),
      F('safety', 'Safety stock (units)', 300),
      F('orderQty', 'Order quantity (units)', 2400)
    ],
    run(v) {
      const d = Math.max(0, num(v.demand, 120));
      const L = Math.max(0, num(v.lead, 14));
      const ss = Math.max(0, num(v.safety, 300));
      const q = Math.max(0, num(v.orderQty, 2400));
      if (d <= 0) return 'Average daily demand must be above zero to set a reorder point.';
      const leadDemand = d * L;
      const rop = leadDemand + ss;
      const cycle = q > 0 ? q / d : 0;
      const ordersPerYear = cycle > 0 ? 365 / cycle : 0;
      const peak = rop + q;
      const coverDays = rop / d;
      const rows = [];
      [-0.5, -0.25, 0, 0.25, 0.5, 1].forEach((m) => {
        const L2 = Math.max(0, L * (1 + m));
        rows.push(row([nf(L2, 1), money(d * L2, 0), money(d * L2 + ss, 0)], [-10, 13, 13]));
      });
      return [
        head('Reorder Point'),
        kv('Average daily demand', nf(d, 1) + ' units'),
        kv('Lead time', nf(L, 1) + ' days'),
        kv('Demand during lead time', nf(leadDemand, 0) + ' units'),
        kv('Safety stock', nf(ss, 0) + ' units'),
        '',
        kv('Reorder point', nf(rop, 0) + ' units'),
        kv('Days of cover at reorder point', nf(coverDays, 1)),
        kv('Reorder point vs order quantity', pct(safeDiv(rop, q || 1))),
        kv('Peak stock after delivery', nf(peak, 0) + ' units'),
        kv('Order cycle', cycle > 0 ? nf(cycle, 1) + ' days' : 'n/a'),
        kv('Orders per year', nf(ordersPerYear, 1)),
        kv('Average inventory incl. safety', nf(q / 2 + ss, 0) + ' units'),
        '',
        sub('Reorder point if lead time moves'),
        row(['Lead time', 'Lead demand', 'Reorder at'], [-10, 13, 13]),
        ...rows,
        '',
        'Reorder point = daily demand x lead time + safety stock. Place the order when on-hand stock falls to this level.',
        q > 0 && q < leadDemand ? 'Order quantity is smaller than lead-time demand, so a second order may be needed before the first arrives.' : 'Order quantity covers lead-time demand with room to spare.'
      ].join('\n');
    }
  });

  add({
    id: 'revenue-per-employee-calculator',
    name: 'Revenue Per Employee Calculator',
    group: 'Efficiency Calculators',
    desc: 'Measure sales generated per worker, a quick read on labour productivity.',
    fields: [
      F('revenue', 'Annual revenue ($)', 5000000),
      F('employees', 'Employees (headcount)', 45),
      F('fte', 'Full-time equivalents (0 = use headcount)', 0),
      F('payroll', 'Total payroll cost ($, optional)', 2500000)
    ],
    run(v) {
      const rev = Math.max(0, num(v.revenue, 5000000));
      const emp = Math.max(0, num(v.employees, 45));
      const fteIn = Math.max(0, num(v.fte, 0));
      const fte = fteIn > 0 ? fteIn : emp;
      const payroll = Math.max(0, num(v.payroll, 2500000));
      if (!(emp > 0) && !(fteIn > 0)) return 'Enter the number of employees to compute revenue per employee.';
      const perHead = rev / emp;
      const perFte = safeDiv(rev, fte, 0);
      const profitPer = payroll > 0 ? (rev - payroll) / emp : 0;
      const ratio = payroll > 0 ? rev / payroll : 0;
      const rows = [];
      [0.5, 0.75, 1, 1.25, 1.5].forEach((m) => {
        rows.push(row([nf(emp * m, 0), money(rev), money(safeDiv(rev, emp * m), 0)], [-10, 14, 14]));
      });
      return [
        head('Revenue Per Employee'),
        kv('Annual revenue', usd(rev)),
        kv('Employees', nf(emp, 0)),
        kv('FTE used', nf(fte, 2)),
        '',
        kv('Revenue per employee', usd(perHead)),
        kv('Revenue per FTE', usd(perFte)),
        kv('Monthly revenue per employee', usd(perHead / 12)),
        payroll > 0 ? kv('Payroll per employee', usd(payroll / emp)) : '',
        payroll > 0 ? kv('Revenue per $1 of payroll', usd(ratio, 2)) : '',
        payroll > 0 ? kv('Payroll as % of revenue', pct(safeDiv(payroll, rev))) : '',
        payroll > 0 ? kv('Surplus before other costs', usd(rev - payroll)) : '',
        '',
        sub('Sensitivity to headcount'),
        row(['Employees', 'Revenue', 'Per head'], [-10, 14, 14]),
        ...rows,
        '',
        'Revenue per employee = annual revenue / headcount. It is a rough productivity gauge, so compare only firms in the same sector and business model.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'safety-stock-calculator',
    name: 'Safety Stock Calculator',
    group: 'Efficiency Calculators',
    desc: 'Size buffer stock from demand and lead-time variability at a chosen service level.',
    fields: [
      F('service', 'Target service level (%)', 95),
      F('demand', 'Average daily demand (units)', 120),
      F('sdDemand', 'Std dev of daily demand (units)', 25),
      F('lead', 'Average lead time (days)', 14),
      F('sdLead', 'Std dev of lead time (days)', 2)
    ],
    run(v) {
      const sl = clamp(num(v.service, 95), 50, 99.999) / 100;
      const d = Math.max(0, num(v.demand, 120));
      const sd = Math.max(0, num(v.sdDemand, 25));
      const L = Math.max(0, num(v.lead, 14));
      const sdL = Math.max(0, num(v.sdLead, 2));
      if (d <= 0 && sd <= 0) return 'Enter average demand or demand variability to size safety stock.';
      const z = zFor(sl);
      const variance = L * sd * sd + d * d * sdL * sdL;
      const sigmaLT = Math.sqrt(variance);
      const ss = z * sigmaLT;
      const rop = d * L + ss;
      const zDemandOnly = z * sd * Math.sqrt(L);
      const rows = [];
      [80, 85, 90, 95, 97.5, 99, 99.9].forEach((p) => {
        const zz = zFor(p / 100);
        rows.push(row([nf(p, 1) + '%', nf(zz, 3), money(zz * sigmaLT, 0), money(d * L + zz * sigmaLT, 0)], [-7, 8, 13, 13]));
      });
      return [
        head('Safety Stock'),
        kv('Target service level', pct(sl, 2)),
        kv('Z score for that service level', nf(z, 4)),
        kv('Average daily demand', nf(d, 1)),
        kv('Demand std dev', nf(sd, 2)),
        kv('Average lead time', nf(L, 1) + ' days'),
        kv('Lead-time std dev', nf(sdL, 2) + ' days'),
        '',
        kv('Std dev of lead-time demand', nf(sigmaLT, 2) + ' units'),
        kv('Safety stock', nf(ss, 0) + ' units'),
        kv('Reorder point', nf(rop, 0) + ' units'),
        kv('Safety stock if only demand varies', nf(zDemandOnly, 0) + ' units'),
        kv('Extra buffer from lead-time risk', nf(ss - zDemandOnly, 0) + ' units'),
        kv('Days of cover in safety stock', nf(safeDiv(ss, d), 1)),
        kv('Stock-out risk accepted', pct(1 - sl, 2) + ' of cycles'),
        '',
        sub('Buffer at other service levels'),
        row(['Service', 'Z', 'Safety stk', 'Reorder pt'], [-7, 8, 13, 13]),
        ...rows,
        '',
        'Safety stock = Z x sqrt(L x sd_demand^2 + demand^2 x sd_lead^2). The last few points of service level get very expensive: 99.9% needs roughly twice the buffer of 95%.'
      ].join('\n');
    }
  });

  add({
    id: 'total-asset-turnover-calculator',
    name: 'Total Asset Turnover Calculator',
    group: 'Efficiency Calculators',
    desc: 'Show how much revenue the whole asset base generates, plus the DuPont link to ROE.',
    fields: [
      F('sales', 'Net sales ($)', 2400000),
      F('begin', 'Total assets, beginning ($)', 1200000),
      F('end', 'Total assets, ending ($)', 1400000),
      F('netIncome', 'Net income ($, optional)', 180000),
      F('equity', 'Shareholders equity ($, optional)', 700000)
    ],
    run(v) {
      const sales = Math.max(0, num(v.sales, 2400000));
      const b = Math.max(0, num(v.begin, 1200000));
      const e = Math.max(0, num(v.end, 1400000));
      const ni = num(v.netIncome, 180000);
      const eq = Math.max(0, num(v.equity, 700000));
      const avg = (b + e) / 2;
      if (avg <= 0) return 'Average total assets are zero, so the turnover ratio cannot be computed.';
      const turn = sales / avg;
      const margin = safeDiv(ni, sales);
      const roa = safeDiv(ni, avg);
      const em = safeDiv(avg, eq);
      const roe = roa * em;
      const rows = [];
      [0.75, 1, 1.25, 1.5, 2].forEach((t) => {
        const need = safeDiv(sales, t);
        rows.push(row([nf(t, 2) + 'x', money(need), money(need - avg)], [-6, 14, 14]));
      });
      return [
        head('Total Asset Turnover'),
        kv('Net sales', usd(sales)),
        kv('Average total assets', usd(avg)),
        kv('Beginning / ending assets', usd(b) + ' / ' + usd(e)),
        '',
        kv('Total asset turnover', nf(turn, 3) + 'x'),
        kv('Sales per $1 of assets', usd(turn)),
        kv('Assets per $1 of sales', usd(safeDiv(avg, sales), 4)),
        kv('Turnover on ending assets', nf(safeDiv(sales, e), 3) + 'x'),
        kv('Days of sales per asset dollar', nf(safeDiv(365, turn), 1)),
        '',
        sub('DuPont breakdown'),
        kv('Net profit margin', pct(margin)),
        kv('Asset turnover', nf(turn, 3) + 'x'),
        kv('Return on assets', pct(roa)),
        kv('Equity multiplier', nf(em, 3) + 'x'),
        kv('Return on equity', pct(roe)),
        '',
        sub('Asset base needed for a target turnover'),
        row(['Target', 'Assets', 'Change'], [-6, 14, 14]),
        ...rows,
        '',
        turn < 1 ? 'Below 1x means the asset base is larger than annual sales - common in capital-intensive industries.' : 'Each dollar of assets is producing more than a dollar of annual sales, which points to efficient asset use.'
      ].join('\n');
    }
  });

  /* ============================ FINANCIAL RATIOS ============================ */

  add({
    id: 'equity-ratio-calculator',
    name: 'Equity Ratio Calculator',
    group: 'Financial Ratio Calculators',
    desc: 'Show the share of assets funded by owners, with the matching debt ratios and gearing.',
    fields: [
      F('equity', 'Shareholders equity ($)', 600000),
      F('assets', 'Total assets ($)', 1000000),
      F('liabilities', 'Total liabilities ($, 0 = derive)', 0)
    ],
    run(v) {
      const eq = Math.max(0, num(v.equity, 600000));
      const assets = Math.max(1, num(v.assets, 1000000));
      const liab = num(v.liabilities, 0) > 0 ? num(v.liabilities, 0) : Math.max(0, assets - eq);
      const ratio = eq / assets;
      const debtRatio = liab / assets;
      const de = safeDiv(liab, eq, 0);
      const mult = safeDiv(assets, eq, 0);
      const rows = [];
      [0.2, 0.3, 0.4, 0.5, 0.6, 0.7].forEach((r2) => {
        rows.push(row([pct(r2, 0), money(assets * r2), money(assets * (1 - r2)), nf(safeDiv(assets * (1 - r2), assets * r2), 2) + 'x'], [-6, 13, 13, 9]));
      });
      return [
        head('Equity Ratio'),
        kv('Shareholders equity', usd(eq)),
        kv('Total liabilities', usd(liab)),
        kv('Total assets', usd(assets)),
        kv('Check: equity + liabilities', usd(eq + liab) + (Math.abs(eq + liab - assets) > 1 ? '  (does not equal assets)' : '')),
        '',
        kv('Equity ratio', pct(ratio) + '  ' + bar(ratio)),
        kv('Debt ratio', pct(debtRatio)),
        kv('Debt to equity', nf(de, 2) + 'x'),
        kv('Equity multiplier', nf(mult, 2) + 'x'),
        kv('Assets funded per $1 of equity', usd(mult)),
        '',
        sub('Where the ratio lands'),
        kv('Conservative (>= 50%)', ratio >= 0.5 ? 'yes' : 'no'),
        kv('Moderate (30-50%)', ratio >= 0.3 && ratio < 0.5 ? 'yes' : 'no'),
        kv('Leveraged (< 30%)', ratio < 0.3 ? 'yes' : 'no'),
        '',
        sub('Equity needed at other ratios'),
        row(['Ratio', 'Equity', 'Liabilities', 'D/E'], [-6, 13, 13, 9]),
        ...rows,
        '',
        'Equity ratio = shareholders equity / total assets. A higher ratio means more of the balance sheet is funded by owners and less by lenders.'
      ].join('\n');
    }
  });

  add({
    id: 'goodwill-to-assets-ratio-calculator',
    name: 'Goodwill to Assets Ratio Calculator',
    group: 'Financial Ratio Calculators',
    desc: 'Measure how much of the balance sheet is acquisition goodwill rather than tangible assets.',
    fields: [
      F('goodwill', 'Goodwill ($)', 150000),
      F('assets', 'Total assets ($)', 1200000),
      F('intangibles', 'Other intangible assets ($)', 50000),
      F('equity', 'Shareholders equity ($)', 600000)
    ],
    run(v) {
      const gw = Math.max(0, num(v.goodwill, 150000));
      const assets = Math.max(1, num(v.assets, 1200000));
      const intang = Math.max(0, num(v.intangibles, 50000));
      const eq = Math.max(0, num(v.equity, 600000));
      const ratio = gw / assets;
      const intangRatio = (gw + intang) / assets;
      const tangible = Math.max(0, assets - gw - intang);
      const tEquity = eq - gw - intang;
      const rows = [];
      [0.05, 0.1, 0.15, 0.2, 0.25, 0.3].forEach((r2) => {
        rows.push(row([pct(r2, 0), money(assets * r2), money(assets * r2 - gw), nf(safeDiv(assets * r2, eq), 2) + 'x'], [-6, 13, 13, 9]));
      });
      return [
        head('Goodwill to Assets Ratio'),
        kv('Goodwill', usd(gw)),
        kv('Other intangibles', usd(intang)),
        kv('Total assets', usd(assets)),
        kv('Shareholders equity', usd(eq)),
        '',
        kv('Goodwill to assets', pct(ratio)),
        kv('Goodwill + intangibles / assets', pct(intangRatio)),
        kv('Goodwill to equity', nf(safeDiv(gw, eq), 2) + 'x'),
        kv('Tangible assets', usd(tangible)),
        kv('Tangible common equity', usd(tEquity) + (tEquity < 0 ? '  (negative)' : '')),
        kv('Tangible assets as % of total', pct(tangible / assets)),
        '',
        sub('Risk read'),
        ratio < 0.1 ? 'Low reliance on goodwill: the balance sheet is mostly tangible.' :
          ratio < 0.25 ? 'Moderate goodwill: acceptable, but watch for impairment triggers.' :
            'Goodwill is a large slice of assets. A write-down would hit equity hard, and lenders often exclude it from covenant tests.',
        '',
        sub('Goodwill at other ratios'),
        row(['Ratio', 'Goodwill', 'vs now', 'GW/equity'], [-6, 13, 13, 9]),
        ...rows,
        '',
        'Goodwill to assets = goodwill / total assets. Goodwill is only tested for impairment, never amortised under US GAAP, so it can sit on the books for years without earning anything.'
      ].join('\n');
    }
  });

  add({
    id: 'loan-to-deposit-ratio-calculator',
    name: 'Loan to Deposit Ratio Calculator',
    group: 'Financial Ratio Calculators',
    desc: 'Check how much of a bank or lender deposit base is out on loan.',
    fields: [
      F('loans', 'Total loans ($)', 850000),
      F('deposits', 'Total deposits ($)', 1000000),
      F('liquid', 'Liquid assets ($)', 120000),
      F('equity', 'Tier 1 capital ($)', 90000)
    ],
    run(v) {
      const loans = Math.max(0, num(v.loans, 850000));
      const dep = Math.max(1, num(v.deposits, 1000000));
      const liq = Math.max(0, num(v.liquid, 120000));
      const cap = Math.max(0, num(v.equity, 90000));
      const ldr = loans / dep;
      const ltd = loans / (dep + cap);
      const cover = liq / dep;
      const funding = [];
      [0.5, 0.6, 0.7, 0.8, 0.9, 1].forEach((r2) => {
        funding.push(row([pct(r2, 0), money(dep * r2), money(dep * r2 - loans)], [-10, 14, 14]));
      });
      return [
        head('Loan to Deposit Ratio'),
        kv('Total loans', usd(loans)),
        kv('Total deposits', usd(dep)),
        kv('Liquid assets', usd(liq)),
        kv('Tier 1 capital', usd(cap)),
        '',
        kv('Loan to deposit ratio', pct(ldr) + '  ' + bar(ldr, 24)),
        kv('Loans to deposits plus capital', pct(ltd)),
        kv('Deposits not lent out', usd(Math.max(0, dep - loans))),
        kv('Liquid asset coverage of deposits', pct(cover)),
        kv('Capital to deposits', pct(safeDiv(cap, dep))),
        kv('Loans minus deposits', usd(loans - dep)),
        '',
        sub('Regulatory read'),
        ldr > 1 ? 'Above 100%: the loan book is funded partly by wholesale borrowing, which is more expensive and less stable.' :
          ldr > 0.8 ? 'Comfortably within the usual 80-90% comfort band: lending is funded by stable deposits.' :
            'Below 80%: plenty of lending capacity, but deposits are being left idle and returns may be weak.',
        '',
        sub('Lending capacity at other ratios'),
        row(['LDR target', 'Max loans', 'Headroom'], [-10, 14, 14]),
        ...funding,
        '',
        'Loan to deposit ratio = total loans / total deposits. Under 100% means loans are fully funded by customer deposits.'
      ].join('\n');
    }
  });

  add({
    id: 'quick-ratio-calculator',
    name: 'Quick Ratio Calculator',
    group: 'Financial Ratio Calculators',
    desc: 'Test short-term liquidity ignoring inventory, alongside the current and cash ratios.',
    fields: [
      F('cash', 'Cash and equivalents ($)', 50000),
      F('securities', 'Marketable securities ($)', 30000),
      F('ar', 'Accounts receivable ($)', 70000),
      F('inventory', 'Inventory ($)', 80000),
      F('cl', 'Current liabilities ($)', 120000)
    ],
    run(v) {
      const cash = Math.max(0, num(v.cash, 50000));
      const sec = Math.max(0, num(v.securities, 30000));
      const ar = Math.max(0, num(v.ar, 70000));
      const inv = Math.max(0, num(v.inventory, 80000));
      const cl = Math.max(1, num(v.cl, 120000));
      const quick = (cash + sec + ar) / cl;
      const current = (cash + sec + ar + inv) / cl;
      const cashRatio = (cash + sec) / cl;
      const wc = cash + sec + ar + inv - cl;
      const gap = cl - (cash + sec + ar);
      const grade = quick >= 1.5 ? 'very liquid' : quick >= 1 ? 'solid' : quick >= 0.7 ? 'tight' : 'at risk';
      const rows = [];
      [-0.2, -0.1, 0, 0.1, 0.2].forEach((m) => {
        const c = cl * (1 + m);
        rows.push(row([money(c), nf((cash + sec + ar) / c, 3) + 'x', nf((cash + sec + ar + inv) / c, 3) + 'x'], [-14, 12, 12]));
      });
      return [
        head('Quick (Acid-Test) Ratio'),
        kv('Cash and equivalents', usd(cash)),
        kv('Marketable securities', usd(sec)),
        kv('Accounts receivable', usd(ar)),
        kv('Quick assets', usd(cash + sec + ar)),
        kv('Inventory (excluded)', usd(inv)),
        kv('Current liabilities', usd(cl)),
        '',
        kv('Quick ratio', nf(quick, 3) + 'x'),
        kv('Current ratio', nf(current, 3) + 'x'),
        kv('Cash ratio', nf(cashRatio, 3) + 'x'),
        kv('Working capital', usd(wc)),
        kv('Liquidity grade', grade),
        kv('Shortfall if all liabilities due', quick >= 1 ? usd(0) + ' (surplus ' + usd(-gap) + ')' : usd(gap)),
        '',
        sub('If current liabilities change'),
        row(['Liabilities', 'Quick', 'Current'], [-14, 12, 12]),
        ...rows,
        '',
        quick < 1 ? 'Quick assets do not cover current liabilities. Selling inventory or collecting receivables faster would close the gap.' : 'Quick assets cover current liabilities without relying on selling inventory.',
        'A quick ratio far above 2x can mean cash is sitting idle rather than working in the business.'
      ].join('\n');
    }
  });

  add({
    id: 'retention-ratio-calculator',
    name: 'Retention Ratio Calculator',
    group: 'Financial Ratio Calculators',
    desc: 'Calculate the share of profit kept in the business and the sustainable growth it supports.',
    fields: [
      F('ni', 'Net income ($)', 500000),
      F('div', 'Dividends paid ($)', 150000),
      F('equity', 'Shareholders equity ($)', 700000),
      F('sales', 'Net sales ($, optional)', 3000000)
    ],
    run(v) {
      const ni = num(v.ni, 500000);
      const div = Math.max(0, num(v.div, 150000));
      const eq = Math.max(0, num(v.equity, 700000));
      const sales = Math.max(0, num(v.sales, 3000000));
      if (ni === 0) return 'Net income is zero, so there is no payout or retention ratio to report.';
      if (ni < 0) {
        return [
          head('Retention Ratio'),
          kv('Net income', usd(ni)),
          kv('Dividends paid', usd(div)),
          '',
          'A loss makes the payout ratio meaningless; the retention ratio is not defined.',
          'Retained earnings change this year: ' + usd(ni - div)
        ].join('\n');
      }
      const payout = div / ni;
      const retention = 1 - payout;
      const roe = safeDiv(ni, eq);
      const roa = safeDiv(ni, sales);
      const sgr = retention * roe;
      const rows = [];
      [0, 0.1, 0.2, 0.3, 0.4, 0.5].forEach((p2) => {
        rows.push(row([pct(p2, 0), money(ni * p2), pct(1 - p2, 0), pct((1 - p2) * roe, 2)], [-6, 13, 8, 12]));
      });
      return [
        head('Retention Ratio'),
        kv('Net income', usd(ni)),
        kv('Dividends paid', usd(div)),
        kv('Retained earnings', usd(ni - div)),
        '',
        kv('Retention ratio (b)', pct(retention) + '  ' + bar(retention)),
        kv('Payout ratio', pct(payout)),
        kv('Return on equity', pct(roe)),
        kv('Net profit margin', pct(roa)),
        '',
        kv('Sustainable growth rate (b x ROE)', pct(sgr)),
        kv('Growth funded internally', usd(sgr * eq)),
        kv('Equity in 5 years at that growth', usd(eq * Math.pow(1 + sgr, 5))),
        kv('Retained earnings in 5 years', usd((ni - div) * ((Math.pow(1 + sgr, 5) - 1) / (sgr || 1)))),
        '',
        sub('Payout choices and growth'),
        row(['Payout', 'Dividends', 'Retained', 'SGR'], [-6, 13, 8, 12]),
        ...rows,
        '',
        'Retention ratio = 1 - dividends / net income. The sustainable growth rate assumes no new external equity and a constant ROE and payout.'
      ].join('\n');
    }
  });

  /* ============================ FOREX ============================ */

  add({
    id: 'pip-value-calculator',
    name: 'Pip Value Calculator',
    group: 'Forex Calculators',
    desc: 'Value one pip in your account currency for standard, mini or micro positions.',
    fields: [
      F('units', 'Position size (units)', 100000),
      F('price', 'Current exchange rate', 1.085),
      S('quote', 'Account currency matches', 'quote', [['quote', 'Quote currency (e.g. EUR/USD for a USD account)'], ['base', 'Base currency (e.g. USD/JPY for a USD account)']]),
      S('pair', 'Pair type', 'standard', [['standard', 'Standard 4-decimal pair (pip = 0.0001)'], ['jpy', 'JPY pair (pip = 0.01)']]),
      F('spread', 'Spread (pips)', 1.2),
      F('leverage', 'Leverage (1 = none)', 30)
    ],
    run(v) {
      const units = Math.max(1, num(v.units, 100000));
      const price = Math.max(0.0001, num(v.price, 1.085));
      const pip = v.pair === 'jpy' ? 0.01 : 0.0001;
      const spread = Math.max(0, num(v.spread, 1.2));
      const lev = Math.max(1, num(v.leverage, 30));
      const pipQuote = pip * units;
      const pipAcct = v.quote === 'base' ? pipQuote / price : pipQuote;
      const notional = units * price;
      const margin = notional / lev;
      const spreadCost = pipAcct * spread;
      const rows = [];
      [1000, 10000, 100000, 1000000].forEach((u) => {
        const pv = v.quote === 'base' ? pip * u / price : pip * u;
        rows.push(row([nf(u, 0), usd(pv, 4), usd(pv * spread, 2), usd(u * price / lev, 2)], [-11, 10, 11, 13]));
      });
      return [
        head('Pip Value'),
        kv('Position size', nf(units, 0) + ' units (' + nf(units / 100000, 2) + ' standard lots)'),
        kv('Pip size', nf(pip, 6)),
        kv('Exchange rate', nf(price, 5)),
        kv('Pip value in quote currency', money(pipQuote, 4)),
        kv('Pip value in account currency', usd(pipAcct, 4)),
        '',
        kv('Notional value', usd(notional)),
        kv('Margin at ' + nf(lev, 0) + ':1', usd(margin)),
        kv('Margin as % of notional', pct(1 / lev)),
        kv('Spread cost per round turn', usd(spreadCost)),
        kv('Cost in pips of 10-pip move', usd(pipAcct * 10)),
        kv('Account change per 100-pip move', usd(pipAcct * 100)),
        '',
        sub('Pip value by position size'),
        row(['Units', 'Per pip', 'Spread cost', 'Margin'], [-11, 10, 11, 13]),
        ...rows,
        '',
        v.quote === 'base'
          ? 'The account currency is the base currency, so pip value is divided by the exchange rate.'
          : 'The account currency is the quote currency, so one pip is simply 0.0001 (or 0.01 for yen pairs) times the units held.',
        'Pip value = pip size x units, adjusted by the rate when your account currency is the base currency.'
      ].join('\n');
    }
  });

  /* ============================ INTEREST ============================ */

  add({
    id: 'compound-interest-calculator',
    name: 'Compound Interest Calculator',
    group: 'Interest Calculators',
    desc: 'Grow a balance with compounding and regular deposits, with a year-by-year build-up.',
    fields: [
      F('principal', 'Starting principal ($)', 10000),
      F('rate', 'Annual interest rate (%)', 7),
      F('years', 'Years', 10),
      F('contribution', 'Monthly contribution ($)', 250),
      S('freq', 'Compounding frequency', 'monthly', FREQ_OPTS)
    ],
    run(v) {
      const P = Math.max(0, num(v.principal, 10000));
      const rate = num(v.rate, 7) / 100;
      const years = clamp(num(v.years, 10), 0.25, 60);
      const contrib = Math.max(0, num(v.contribution, 250));
      const m = FREQ[v.freq] || 12;
      const rp = rate / m;
      const periods = Math.round(years * m);
      const perYear = Math.round(m / 12) || 1;
      const addPerPeriod = contrib * 12 / m;
      let bal = P, paid = P;
      const rows = [];
      for (let y = 1; y <= Math.ceil(years); y++) {
        const start = bal;
        for (let k = 0; k < m; k++) {
          bal = bal * (1 + rp) + addPerPeriod;
          paid += addPerPeriod;
        }
        rows.push(row([String(y), money(paid), money(bal - paid), money(bal)], [-4, 14, 14, 15]));
      }
      const interest = bal - paid;
      const simple = P * rate * years + contrib * 12 * years;
      return [
        head('Compound Interest'),
        kv('Starting principal', usd(P)),
        kv('Annual rate', pct(rate)),
        kv('Compounding', m + ' times a year (' + pct(rp, 4) + ' per period)'),
        kv('Years', nf(years, 2)),
        kv('Monthly contribution', usd(contrib)),
        '',
        kv('Balance at the end', usd(bal)),
        kv('Total contributed', usd(paid)),
        kv('Interest earned', usd(interest)),
        kv('Growth on contributions', nf(safeDiv(bal, paid), 2) + 'x'),
        kv('Simple interest equivalent', usd(simple) + ' (no compounding)'),
        kv('Compounding advantage', usd(bal - simple)),
        kv('Effective annual rate', pct(Math.pow(1 + rp, m) - 1)),
        '',
        sub('Year-by-year'),
        row(['Yr', 'Contributed', 'Interest', 'Balance'], [-4, 14, 14, 15]),
        ...rows.slice(0, 30),
        rows.length > 30 ? '... ' + (rows.length - 30) + ' more years at ' + usd(bal) : '',
        '',
        'More frequent compounding lifts the effective rate: the same ' + pct(rate) + ' quoted annually becomes ' + pct(Math.pow(1 + rp, m) - 1) + ' effective at ' + m + ' periods a year.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'doubling-time-calculator',
    name: 'Doubling Time Calculator',
    group: 'Interest Calculators',
    desc: 'Find how long an investment takes to double at a given compound rate.',
    fields: [
      F('rate', 'Annual growth rate (%)', 8),
      S('comp', 'Compounding', 'annual', [['annual', 'Annual'], ['semiannual', 'Semiannual'], ['quarterly', 'Quarterly'], ['monthly', 'Monthly'], ['continuous', 'Continuous']]),
      F('amount', 'Starting amount ($, optional)', 10000)
    ],
    run(v) {
      const rate = num(v.rate, 8) / 100;
      const amount = Math.max(1, num(v.amount, 10000));
      const m = v.comp === 'continuous' ? 0 : FREQ[v.comp] || 1;
      let years;
      if (m === 0) years = rate > 0 ? Math.LN2 / rate : 0;
      else years = rate > 0 ? Math.log(2) / (m * Math.log(1 + rate / m)) : 0;
      if (!(rate > 0)) return 'A rate of zero or below never doubles; enter a positive growth rate.';
      const rule72 = 72 / (rate * 100);
      const rule69 = 69.3 / (rate * 100);
      const triple = m === 0 ? Math.log(3) / rate : Math.log(3) / (m * Math.log(1 + rate / m));
      const quadruple = years * 2;
      const rows = [];
      [1, 2, 3, 4, 5, 7, 10, 12].forEach((r2) => {
        const rr = r2 / 100;
        const t = m === 0 ? Math.LN2 / rr : Math.log(2) / (m * Math.log(1 + rr / m));
        rows.push(row([pct(rr), nf(t, 2) + ' yrs', nf(t * 12, 1) + ' mo', nf(72 / r2, 2)], [-7, 11, 11, 8]));
      });
      return [
        head('Doubling Time'),
        kv('Growth rate', pct(rate) + ' a year'),
        kv('Compounding', m === 0 ? 'continuous' : m === 1 ? 'annual' : m + ' times a year'),
        kv('Starting amount', usd(amount)),
        '',
        kv('Doubling time', nf(years, 2) + ' years'),
        kv('In months', nf(years * 12, 1)),
        kv('Rule of 72 estimate', nf(rule72, 2) + ' years' + (Math.abs(rule72 - years) > 0.25 ? '  (' + nf(rule72 - years, 2) + ' yrs off)' : '')),
        kv('Rule of 69.3 estimate', nf(rule69, 2) + ' years'),
        kv('Time to triple', nf(triple, 2) + ' years'),
        kv('Time to quadruple', nf(quadruple, 2) + ' years'),
        kv('Value after doubling period', usd(amount * 2)),
        kv('Value after 10 years', usd(amount * Math.pow(m === 0 ? Math.exp(rate) : Math.pow(1 + rate / m, m), 10))),
        '',
        sub('Doubling time at other rates'),
        row(['Rate', 'Doubling', 'Months', '72 rule'], [-7, 11, 11, 8]),
        ...rows,
        '',
        'With compounding, t = ln(2) / (n x ln(1 + r/n)); with continuous growth, t = ln(2) / r. The rule of 72 is a fast mental approximation for rates near 8%.'
      ].join('\n');
    }
  });

  add({
    id: 'rule-of-72-calculator',
    name: 'Rule of 72 Calculator',
    group: 'Interest Calculators',
    desc: 'Apply the rule of 72 to estimate doubling time, or the rate needed to double by a date.',
    fields: [
      F('rate', 'Annual interest rate (%)', 8),
      F('targetYears', 'Years to double (for rate needed)', 9),
      S('mode', 'What to solve', 'time', [['time', 'Years to double at this rate'], ['rate', 'Rate needed to double in these years']])
    ],
    run(v) {
      const rate = num(v.rate, 8) / 100;
      const target = Math.max(0.1, num(v.targetYears, 9));
      const solveRate = v.mode === 'rate';
      const years72 = rate > 0 ? 72 / (rate * 100) : 0;
      const yearsExact = rate > 0 ? Math.LN2 / Math.log(1 + rate) : 0;
      const rateNeeded = 72 / target / 100;
      const rateExact = Math.pow(2, 1 / target) - 1;
      const rows = [];
      [1, 2, 3, 4, 5, 6, 8, 10, 12, 15].forEach((r2) => {
        const rr = r2 / 100;
        rows.push(row([pct(rr), nf(72 / r2, 2) + ' yrs', nf(Math.LN2 / Math.log(1 + rr), 2) + ' yrs', nf(72 / r2 - Math.LN2 / Math.log(1 + rr), 2)], [-7, 11, 11, 8]));
      });
      return [
        head('Rule of 72'),
        kv('Rule', 'years to double = 72 / annual rate percent'),
        kv('Rate entered', pct(rate)),
        '',
        solveRate ? kv('Years allowed', nf(target, 2)) : kv('Years to double (rule of 72)', nf(years72, 2)),
        solveRate ? kv('Rate needed (rule of 72)', pct(rateNeeded)) : kv('Years to double (exact)', nf(yearsExact, 2)),
        solveRate ? kv('Rate needed (exact)', pct(rateExact)) : kv('Rule of 72 error', nf(years72 - yearsExact, 2) + ' years'),
        solveRate ? kv('Difference in rate', pct(rateExact - rateNeeded, 3)) : kv('Value of $10,000 after that time', usd(20000, 0)),
        '',
        kv('Time to triple (114 rule)', rate > 0 ? nf(114 / (rate * 100), 2) + ' years' : 'n/a'),
        kv('Time to quadruple (144 rule)', rate > 0 ? nf(144 / (rate * 100), 2) + ' years' : 'n/a'),
        kv('Rate for 5-year doubling', pct(72 / 5 / 100)),
        kv('Rate for 10-year doubling', pct(72 / 10 / 100)),
        kv('Rate for 20-year doubling', pct(72 / 20 / 100)),
        '',
        sub('Rate versus doubling time'),
        row(['Rate', '72 rule', 'Exact', 'Error'], [-7, 11, 11, 8]),
        ...rows,
        '',
        'The rule is most accurate between 6% and 10%. At very high rates it understates the time, and at low rates it overstates it.'
      ].join('\n');
    }
  });

  add({
    id: 'simple-interest-calculator',
    name: 'Simple Interest Calculator',
    group: 'Interest Calculators',
    desc: 'Compute interest on a principal without compounding, plus the yearly accrual.',
    fields: [
      F('principal', 'Principal ($)', 10000),
      F('rate', 'Annual rate (%)', 7.5),
      F('years', 'Time (years)', 5),
      F('months', 'Extra months', 6)
    ],
    run(v) {
      const P = Math.max(0, num(v.principal, 10000));
      const rate = num(v.rate, 7.5) / 100;
      const yrs = Math.max(0, num(v.years, 5)) + clamp(num(v.months, 6), 0, 11) / 12;
      if (P <= 0) return 'Enter a principal above zero to calculate simple interest.';
      const interest = P * rate * yrs;
      const total = P + interest;
      const rows = [];
      const full = Math.floor(yrs);
      for (let y = 1; y <= Math.min(full, 20); y++) {
        rows.push(row([String(y), money(P * rate * y), money(P + P * rate * y)], [-4, 13, 15]));
      }
      if (yrs > full) {
        rows.push(row(['end', money(interest), money(total)], [-4, 13, 15]));
      }
      const comp = P * Math.pow(1 + rate, yrs);
      return [
        head('Simple Interest'),
        kv('Principal', usd(P)),
        kv('Annual rate', pct(rate)),
        kv('Time', nf(yrs, 2) + ' years (' + nf(yrs * 12, 1) + ' months)'),
        '',
        kv('Interest', usd(interest)),
        kv('Total amount due', usd(total)),
        kv('Interest per year', usd(P * rate)),
        kv('Interest per month', usd(P * rate / 12)),
        kv('Daily interest (365-day)', usd(P * rate / 365)),
        kv('Interest as % of principal', pct(safeDiv(interest, P))),
        '',
        sub('Accrual'),
        row(['Year', 'Interest', 'Total'], [-4, 13, 15]),
        ...rows,
        '',
        kv('Same terms with annual compounding', usd(comp)),
        kv('Extra from compounding', usd(comp - total)),
        '',
        'Simple interest = principal x rate x time. It is the usual basis for short-term loans, car finance quotes and late-payment penalties.'
      ].join('\n');
    }
  });

  add({
    id: 'apr-to-apy-calculator',
    name: 'APR to APY Calculator',
    group: 'Interest Rate Calculators',
    desc: 'Convert a nominal APR into the effective annual yield for any compounding frequency.',
    fields: [
      F('apr', 'Nominal APR (%)', 12),
      S('freq', 'Compounding frequency', 'monthly', FREQ_OPTS),
      F('principal', 'Balance to project ($)', 10000)
    ],
    run(v) {
      const apr = num(v.apr, 12) / 100;
      const m = FREQ[v.freq] || 12;
      const P = Math.max(0, num(v.principal, 10000));
      const apy = Math.pow(1 + apr / m, m) - 1;
      const cont = Math.exp(apr) - 1;
      const rows = [];
      [[1, 'Annual'], [2, 'Semiannual'], [4, 'Quarterly'], [12, 'Monthly'], [365, 'Daily']].forEach((f) => {
        const a2 = Math.pow(1 + apr / f[0], f[0]) - 1;
        rows.push(row([f[1], String(f[0]), pct(a2, 4), usd(P * a2)], [-11, 5, 11, 13]));
      });
      return [
        head('APR to APY'),
        kv('Nominal APR', pct(apr)),
        kv('Compounding', m + ' times a year'),
        kv('Periodic rate', pct(apr / m, 4)),
        '',
        kv('Effective annual rate (APY)', pct(apy, 4)),
        kv('APY minus APR', nf((apy - apr) * 100, 4) + ' percentage points'),
        kv('Multiplier per year', nf(1 + apy, 5) + 'x'),
        kv('Continuous compounding APY', pct(cont, 4)),
        '',
        kv('Interest on ' + usd(P) + ' for a year', usd(P * apy)),
        kv('Interest with no compounding', usd(P * apr)),
        kv('Compounding bonus', usd(P * (apy - apr))),
        '',
        sub('APY by compounding frequency'),
        row(['Frequency', 'n', 'APY', 'Interest'], [-11, 5, 11, 13]),
        ...rows,
        '',
        'APY = (1 + APR/n)^n - 1. It is the number to compare savings and loan offers, because it already includes the effect of compounding.'
      ].join('\n');
    }
  });

  add({
    id: 'apy-to-apr-calculator',
    name: 'APY to APR Calculator',
    group: 'Interest Rate Calculators',
    desc: 'Back out the nominal APR behind a quoted APY, with the periodic rate for each frequency.',
    fields: [
      F('apy', 'Effective annual rate / APY (%)', 12.68),
      S('freq', 'Compounding frequency', 'monthly', FREQ_OPTS),
      F('principal', 'Balance to project ($)', 10000)
    ],
    run(v) {
      const apy = num(v.apy, 12.68) / 100;
      const m = FREQ[v.freq] || 12;
      const P = Math.max(0, num(v.principal, 10000));
      const apr = m * (Math.pow(1 + apy, 1 / m) - 1);
      const cont = Math.log(1 + apy);
      const rows = [];
      [[1, 'Annual'], [2, 'Semiannual'], [4, 'Quarterly'], [12, 'Monthly'], [365, 'Daily']].forEach((f) => {
        const a2 = f[0] * (Math.pow(1 + apy, 1 / f[0]) - 1);
        rows.push(row([f[1], String(f[0]), pct(a2, 4), pct(a2 / f[0], 5)], [-11, 5, 11, 11]));
      });
      return [
        head('APY to APR'),
        kv('APY entered', pct(apy, 4)),
        kv('Compounding', m + ' times a year'),
        '',
        kv('Nominal APR', pct(apr, 4)),
        kv('Periodic rate', pct(apr / m, 5)),
        kv('APR below APY by', nf(apy * 100 - apr * 100, 4) + ' percentage points'),
        kv('Continuous-equivalent rate', pct(cont, 4)),
        '',
        kv('Year of interest on ' + usd(P), usd(P * apy)),
        kv('Principal x APR (simple)', usd(P * apr)),
        kv('Compounding effect', usd(P * (apy - apr))),
        '',
        sub('APR needed to reach this APY'),
        row(['Frequency', 'n', 'APR', 'Per period'], [-11, 5, 11, 11]),
        ...rows,
        '',
        'APR = n x [(1 + APY)^(1/n) - 1]. The more often interest compounds, the lower the nominal APR that produces the same APY.',
        'Lenders quote APR; deposit takers quote APY. Converting one to the other puts an offer on a like-for-like basis.'
      ].join('\n');
    }
  });

  add({
    id: 'forward-rate-calculator',
    name: 'Forward Rate Calculator',
    group: 'Interest Rate Calculators',
    desc: 'Derive the implied forward rate between two maturities from spot rates.',
    fields: [
      F('spot1', 'Short spot rate (%)', 4.5),
      F('t1', 'Short maturity (years)', 1),
      F('spot2', 'Long spot rate (%)', 5.2),
      F('t2', 'Long maturity (years)', 2)
    ],
    run(v) {
      const s1 = num(v.spot1, 4.5) / 100;
      const t1 = Math.max(0.01, num(v.t1, 1));
      const s2 = num(v.spot2, 5.2) / 100;
      let t2 = Math.max(t1 + 0.01, num(v.t2, 2));
      const df1 = 1 / Math.pow(1 + s1, t1);
      const df2 = 1 / Math.pow(1 + s2, t2);
      const fwd = Math.pow(df1 / df2, 1 / (t2 - t1)) - 1;
      const approx = (s2 * t2 - s1 * t1) / (t2 - t1);
      const rows = [];
      [[1, 2], [1, 3], [2, 3], [1, 5], [2, 5], [5, 10]].forEach((p) => {
        if (p[1] > p[0] && p[0] >= 0.1) {
          const d1 = 1 / Math.pow(1 + s1, p[0]);
          const d2 = 1 / Math.pow(1 + s2, p[1]);
          if (d1 > 0 && d2 > 0) {
            const f = Math.pow(d1 / d2, 1 / (p[1] - p[0])) - 1;
            rows.push(row([p[0] + 'y to ' + p[1] + 'y', nf(f * 100, 3) + '%'], [-16, 10]));
          }
        }
      });
      return [
        head('Implied Forward Rate'),
        kv('Short spot', pct(s1) + ' for ' + nf(t1, 2) + (t1 === 1 ? ' year' : ' years')),
        kv('Long spot', pct(s2) + ' for ' + nf(t2, 2) + (t2 === 1 ? ' year' : ' years')),
        '',
        kv('Discount factor, short', nf(df1, 6)),
        kv('Discount factor, long', nf(df2, 6)),
        kv('Forward period', nf(t2 - t1, 2) + (t2 - t1 === 1 ? ' year' : ' years') + ', starting in ' + nf(t1, 2) + (t1 === 1 ? ' year' : ' years')),
        kv('Implied forward rate', pct(fwd, 4)),
        kv('Linear approximation', pct(approx, 4)),
        kv('Difference', nf((fwd - approx) * 10000, 2) + ' basis points'),
        kv('Forward discount factor', nf(df2 / df1, 6)),
        '',
        sub('Forward rates from these two spots at other horizons'),
        row(['Window', 'Forward'], [-16, 10]),
        ...rows,
        '',
        s2 > s1 ? 'The curve is upward sloping, so forward rates sit above long spot rates.' : 'The curve is flat or inverted, so implied forward rates are at or below the long spot rate.',
        'Forward rate = [(1 + s2)^t2 / (1 + s1)^t1]^(1/(t2 - t1)) - 1, which equals the ratio of discount factors.'
      ].join('\n');
    }
  });

  add({
    id: 'interest-rate-calculator',
    name: 'Interest Rate Calculator',
    group: 'Interest Rate Calculators',
    desc: 'Solve for the rate that turns a present value into a future value over time.',
    fields: [
      F('pv', 'Present value ($)', 10000),
      F('fv', 'Future value ($)', 20000),
      F('years', 'Years', 8),
      S('comp', 'Compounding', 'annual', [['annual', 'Annual'], ['semiannual', 'Semiannual'], ['quarterly', 'Quarterly'], ['monthly', 'Monthly'], ['continuous', 'Continuous']])
    ],
    run(v) {
      const pv = Math.max(0.01, num(v.pv, 10000));
      const fv = Math.max(0.01, num(v.fv, 20000));
      const t = Math.max(0.01, num(v.years, 8));
      const m = v.comp === 'continuous' ? 0 : FREQ[v.comp] || 1;
      const total = fv / pv;
      const nominal = m === 0 ? Math.log(total) / t : m * (Math.pow(total, 1 / (m * t)) - 1);
      const effective = Math.pow(total, 1 / t) - 1;
      const cont = Math.log(total) / t;
      const rows = [];
      [1, 2, 3, 4, 5, 6, 8, 10, 12].forEach((y) => {
        const r2 = m === 0 ? Math.log(total) / y : m * (Math.pow(total, 1 / (m * y)) - 1);
        rows.push(row([String(y), pct(r2, 3), usd(pv * Math.pow(1 + effective, y)), nf(Math.pow(total, 1 / y), 3)], [-6, 12, 15, 8]));
      });
      return [
        head('Interest Rate Solved from PV and FV'),
        kv('Present value', usd(pv)),
        kv('Future value', usd(fv)),
        kv('Growth multiple', nf(total, 4) + 'x'),
        kv('Time', nf(t, 2) + ' years'),
        kv('Compounding', m === 0 ? 'continuous' : m === 1 ? 'annual' : m + ' times a year'),
        '',
        kv('Nominal annual rate', pct(nominal, 4)),
        kv('Periodic rate', m === 0 ? 'continuous' : pct(nominal / m, 5)),
        kv('Effective annual rate', pct(effective, 4)),
        kv('Continuous rate', pct(cont, 4)),
        kv('Total gain', usd(fv - pv)),
        kv('Average annual gain', usd((fv - pv) / t)),
        kv('Years to double at this rate', effective > 0 ? nf(Math.LN2 / Math.log(1 + effective), 2) : 'n/a'),
        '',
        sub('If the same growth happened faster or slower'),
        row(['Years', 'Rate needed', 'FV at 8 yrs', 'Multiple'], [-6, 12, 15, 8]),
        ...rows,
        '',
        m === 0 ? 'Continuous compounding solves r = ln(FV/PV) / t.' : 'Nominal rate = n x [(FV/PV)^(1/(n t)) - 1], where n is the compounding frequency.'
      ].join('\n');
    }
  });

  add({
    id: 'nominal-interest-rate-calculator',
    name: 'Nominal Interest Rate Calculator',
    group: 'Interest Rate Calculators',
    desc: 'Turn an effective annual rate into the nominal rate quoted for a given compounding frequency.',
    fields: [
      F('ear', 'Effective annual rate (%)', 8),
      S('freq', 'Compounding frequency', 'monthly', FREQ_OPTS),
      F('principal', 'Balance to project ($)', 10000)
    ],
    run(v) {
      const ear = num(v.ear, 8) / 100;
      const m = FREQ[v.freq] || 12;
      const P = Math.max(0, num(v.principal, 10000));
      const nominal = m * (Math.pow(1 + ear, 1 / m) - 1);
      const rows = [];
      [[1, 'Annual'], [2, 'Semiannual'], [4, 'Quarterly'], [12, 'Monthly'], [52, 'Weekly'], [365, 'Daily']].forEach((f) => {
        const n2 = f[0] * (Math.pow(1 + ear, 1 / f[0]) - 1);
        rows.push(row([f[1], String(f[0]), pct(n2, 4), pct(n2 / f[0], 5)], [-11, 5, 11, 11]));
      });
      return [
        head('Nominal Interest Rate'),
        kv('Effective annual rate', pct(ear, 4)),
        kv('Compounding', m + ' times a year'),
        '',
        kv('Nominal annual rate', pct(nominal, 4)),
        kv('Periodic rate', pct(nominal / m, 5)),
        kv('Gap between nominal and effective', nf((ear - nominal) * 100, 4) + ' percentage points'),
        kv('Continuous equivalent', pct(Math.log(1 + ear), 4)),
        '',
        kv('Interest on ' + usd(P) + ' in a year', usd(P * ear)),
        kv('Interest at the nominal rate', usd(P * nominal)),
        kv('Compounding adds', usd(P * (ear - nominal))),
        '',
        sub('Nominal rate for the same effective rate'),
        row(['Frequency', 'n', 'Nominal', 'Per period'], [-11, 5, 11, 11]),
        ...rows,
        '',
        'Nominal rate = n x [(1 + EAR)^(1/n) - 1]. A bank advertising 8% effective must quote about 7.72% nominal if it compounds monthly.'
      ].join('\n');
    }
  });

  /* ============================ INVESTMENT ============================ */

  const npdf = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

  add({
    id: 'black-scholes-calculator',
    name: 'Black-Scholes Option Pricing Calculator',
    group: 'Investment Calculators',
    desc: 'Price European calls and puts and return the full set of greeks.',
    fields: [
      F('spot', 'Spot price ($)', 100),
      F('strike', 'Strike price ($)', 105),
      F('years', 'Time to expiry (years)', 0.5),
      F('vol', 'Implied volatility (%)', 25),
      F('rate', 'Risk-free rate (%)', 4.5),
      F('div', 'Dividend yield (%)', 0),
      F('premium', 'Quoted premium ($, optional)', 0)
    ],
    run(v) {
      const S = Math.max(0.01, num(v.spot, 100));
      const K = Math.max(0.01, num(v.strike, 105));
      const T = Math.max(0.0027, num(v.years, 0.5));
      const sig = Math.max(0.001, num(v.vol, 25) / 100);
      const r = num(v.rate, 4.5) / 100;
      const q = num(v.div, 0) / 100;
      const d1 = (Math.log(S / K) + (r - q + sig * sig / 2) * T) / (sig * Math.sqrt(T));
      const d2 = d1 - sig * Math.sqrt(T);
      const Nd1 = ncdf(d1), Nd2 = ncdf(d2);
      const disc = Math.exp(-r * T), divd = Math.exp(-q * T);
      const call = S * divd * Nd1 - K * disc * Nd2;
      const put = K * disc * ncdf(-d2) - S * divd * ncdf(-d1);
      const deltaC = divd * Nd1, deltaP = divd * (Nd1 - 1);
      const gamma = divd * npdf(d1) / (S * sig * Math.sqrt(T));
      const vega = S * divd * npdf(d1) * Math.sqrt(T) / 100;
      const thetaC = (-S * divd * npdf(d1) * sig / (2 * Math.sqrt(T)) - r * K * disc * Nd2 + q * S * divd * Nd1) / 365;
      const thetaP = (-S * divd * npdf(d1) * sig / (2 * Math.sqrt(T)) + r * K * disc * ncdf(-d2) - q * S * divd * ncdf(-d1)) / 365;
      const rhoC = K * T * disc * Nd2 / 100;
      const rhoP = -K * T * disc * ncdf(-d2) / 100;
      const intrinsicC = Math.max(0, S - K), intrinsicP = Math.max(0, K - S);
      const quoted = num(v.premium, 0);
      const rows = [];
      [0.8, 0.9, 1, 1.1, 1.2].forEach((m) => {
        const s2 = S * m;
        const d1b = (Math.log(s2 / K) + (r - q + sig * sig / 2) * T) / (sig * Math.sqrt(T));
        const d2b = d1b - sig * Math.sqrt(T);
        const c2 = s2 * divd * ncdf(d1b) - K * disc * ncdf(d2b);
        const p2 = K * disc * ncdf(-d2b) - s2 * divd * ncdf(-d1b);
        rows.push(row([usd(s2, 2), usd(c2, 2), usd(p2, 2), nf(ncdf(d2b), 4)], [-10, 11, 11, 8]));
      });
      const out = [
        head('Black-Scholes European Option Price'),
        kv('Spot', usd(S)),
        kv('Strike', usd(K)),
        kv('Time to expiry', nf(T, 4) + ' years (' + nf(T * 365, 0) + ' days)'),
        kv('Volatility', pct(sig)),
        kv('Risk-free rate', pct(r)),
        kv('Dividend yield', pct(q)),
        '',
        kv('d1', nf(d1, 5)),
        kv('d2', nf(d2, 5)),
        kv('N(d1)', nf(Nd1, 5)),
        kv('N(d2)', nf(Nd2, 5)),
        '',
        kv('Call price', usd(call)),
        kv('Put price', usd(put)),
        kv('Put-call parity check', usd(call - put) + '  vs  ' + usd(S * divd - K * disc)),
        kv('Call intrinsic / time value', usd(intrinsicC) + ' / ' + usd(call - intrinsicC)),
        kv('Put intrinsic / time value', usd(intrinsicP) + ' / ' + usd(put - intrinsicP)),
        '',
        sub('Greeks'),
        kv('Call delta', nf(deltaC, 4)),
        kv('Put delta', nf(deltaP, 4)),
        kv('Gamma (per $1 move)', nf(gamma, 5)),
        kv('Vega (per 1 vol point)', usd(vega, 3)),
        kv('Call theta (per day)', usd(thetaC, 3)),
        kv('Put theta (per day)', usd(thetaP, 3)),
        kv('Call rho (per 1% rate)', usd(rhoC, 3)),
        kv('Put rho (per 1% rate)', usd(rhoP, 3)),
        '',
        sub('Price across spot'),
        row(['Spot', 'Call', 'Put', 'N(d2)'], [-10, 11, 11, 8]),
        ...rows
      ];
      if (quoted > 0) {
        out.push('', sub('Implied volatility of the quoted premium'));
        const solve = (target, isCall) => {
          let lo = 0.0001, hi = 5;
          for (let i = 0; i < 80; i++) {
            const mid = (lo + hi) / 2;
            const a1 = (Math.log(S / K) + (r - q + mid * mid / 2) * T) / (mid * Math.sqrt(T));
            const a2 = a1 - mid * Math.sqrt(T);
            const px = isCall ? S * divd * ncdf(a1) - K * disc * ncdf(a2) : K * disc * ncdf(-a2) - S * divd * ncdf(-a1);
            if (px > target) hi = mid; else lo = mid;
          }
          return (lo + hi) / 2;
        };
        out.push(kv('Call IV for ' + usd(quoted), pct(solve(quoted, true), 2)));
        out.push(kv('Put IV for ' + usd(quoted), pct(solve(quoted, false), 2)));
      }
      out.push('', 'Assumes no early exercise, constant volatility and lognormal prices. Theta is per calendar day and vega per one volatility point.');
      return out.join('\n');
    }
  });

  add({
    id: 'capital-employed-calculator',
    name: 'Capital Employed Calculator',
    group: 'Investment Calculators',
    desc: 'Work out the capital tied up in the business and the return it generates.',
    fields: [
      F('assets', 'Total assets ($)', 1500000),
      F('cl', 'Current liabilities ($)', 300000),
      F('equity', 'Shareholders equity ($)', 700000),
      F('ncl', 'Non-current liabilities ($)', 500000),
      F('ebit', 'EBIT ($)', 180000)
    ],
    run(v) {
      const assets = Math.max(0, num(v.assets, 1500000));
      const cl = Math.max(0, num(v.cl, 300000));
      const eq = Math.max(0, num(v.equity, 700000));
      const ncl = Math.max(0, num(v.ncl, 500000));
      const ebit = num(v.ebit, 180000);
      const ce = assets - cl;
      const ce2 = eq + ncl;
      if (ce <= 0) return 'Current liabilities exceed total assets, so capital employed is zero or negative. Check the inputs.';
      const roce = ebit / ce;
      const wacc = 0.09;
      const eva = ebit - ce * wacc;
      const de = safeDiv(ncl, eq, 0);
      const rows = [];
      [0.05, 0.08, 0.1, 0.12, 0.15].forEach((r2) => {
        rows.push(row([pct(r2, 0), money(ce * r2), money(ebit - ce * r2)], [-8, 14, 14]));
      });
      return [
        head('Capital Employed'),
        kv('Total assets', usd(assets)),
        kv('Less current liabilities', usd(cl)),
        kv('Capital employed', usd(ce)),
        kv('Check: equity + non-current liab.', usd(ce2) + (Math.abs(ce - ce2) > 1 ? '  (differs from the asset approach)' : '')),
        '',
        kv('EBIT', usd(ebit)),
        kv('Return on capital employed', pct(roce)),
        kv('Capital turnover (EBIT per $1)', usd(safeDiv(ebit, ce), 4)),
        kv('Debt to equity (non-current)', nf(de, 2) + 'x'),
        kv('Cost of capital used', pct(wacc)),
        kv('Economic value added', usd(eva)),
        kv('Capital charge', usd(ce * wacc)),
        '',
        sub('EBIT needed for a target ROCE'),
        row(['Target', 'EBIT needed', 'Gap vs now'], [-8, 14, 14]),
        ...rows,
        '',
        roce > 0.15 ? 'A ROCE well above the cost of capital means the business creates value on every dollar of capital.' :
          roce > wacc ? 'ROCE beats the cost of capital, but only by a modest margin.' :
            'ROCE is at or below the cost of capital, so growth at this return would destroy value.',
        'Capital employed = total assets - current liabilities, the long-term funds actually working in the business.'
      ].join('\n');
    }
  });

  add({
    id: 'coast-fire-calculator',
    name: 'Coast FIRE Calculator',
    group: 'Investment Calculators',
    desc: 'Find the amount that can be left to grow untouched until retirement without more saving.',
    fields: [
      F('age', 'Current age', 30),
      F('retire', 'Retirement age', 60),
      F('invested', 'Currently invested ($)', 100000),
      F('monthly', 'Monthly contribution ($)', 500),
      F('ret', 'Expected return (%)', 7),
      F('infl', 'Inflation (%)', 5),
      F('spend', 'Annual spending today ($)', 40000),
      F('swr', 'Safe withdrawal rate (%)', 4)
    ],
    run(v) {
      const age = clamp(num(v.age, 30), 15, 90);
      const retire = clamp(num(v.retire, 60), age + 1, 100);
      const cur = Math.max(0, num(v.invested, 100000));
      const mo = Math.max(0, num(v.monthly, 500));
      const r = num(v.ret, 7) / 100;
      const infl = num(v.infl, 5) / 100;
      const spend = Math.max(1, num(v.spend, 40000));
      const swr = clamp(num(v.swr, 4), 0.5, 20) / 100;
      const n = retire - age;
      const spendAtRet = spend * Math.pow(1 + infl, n);
      const fireNumber = spendAtRet / swr;
      const coastToday = fireNumber / Math.pow(1 + r, n);
      const projected = cur * Math.pow(1 + r, n) + (r > 0 ? mo * 12 * ((Math.pow(1 + r, n) - 1) / r) : mo * 12 * n);
      const coastAge = cur > 0 && coastToday > 0 ? age + Math.log(coastToday / cur) / Math.log(1 + r) : age;
      const onTrack = cur >= coastToday;
      const shortfall = Math.max(0, coastToday - cur);
      const extraMonthly = shortfall > 0 && r > 0 ? shortfall * r / (Math.pow(1 + r, n) - 1) / 12 : 0;
      const rows = [];
      for (let y = 0; y <= n; y += Math.max(1, Math.round(n / 10))) {
        const bal = cur * Math.pow(1 + r, y) + (r > 0 ? mo * 12 * ((Math.pow(1 + r, y) - 1) / r) : mo * 12 * y);
        const need = fireNumber / Math.pow(1 + r, n - y);
        rows.push(row([String(age + y), money(bal), money(need), bal >= need ? 'coasting' : 'behind'], [-5, 14, 14, 10]));
      }
      return [
        head('Coast FIRE'),
        kv('Current age / retirement age', age + ' / ' + retire + '  (' + n + ' years)'),
        kv('Currently invested', usd(cur)),
        kv('Monthly contribution', usd(mo)),
        kv('Expected return', pct(r)),
        kv('Inflation', pct(infl)),
        kv('Spending today', usd(spend) + ' a year'),
        kv('Safe withdrawal rate', pct(swr)),
        '',
        kv('Spending at retirement', usd(spendAtRet) + ' a year'),
        kv('FIRE number at ' + retire, usd(fireNumber)),
        kv('Coast FIRE number today', usd(coastToday)),
        kv('Coverage of coast number', pct(safeDiv(cur, coastToday))),
        kv('Status', onTrack ? 'already coasting' : 'not yet coasting'),
        onTrack ? kv('You could stop contributing', 'today and still reach the target') : kv('Shortfall to coast today', usd(shortfall)),
        onTrack ? kv('Margin above coast number', usd(cur - coastToday)) : kv('Extra monthly saving to get there', usd(extraMonthly, 0)),
        '',
        kv('Projected value at ' + retire, usd(projected)),
        kv('Projected surplus / gap', (projected >= fireNumber ? '+' : '') + usd(projected - fireNumber)),
        onTrack ? '' : kv('Coast age if you keep saving', nf(clamp(coastAge, age, 120), 1)),
        '',
        sub('Progress toward the coast line'),
        row(['Age', 'Projected', 'Coast needed', 'Status'], [-5, 14, 14, 10]),
        ...rows,
        '',
        'Coast FIRE = FIRE number at retirement, discounted back at the expected return. Once you reach it, compound growth alone does the remaining work.',
        'Without further contributions, ' + usd(cur) + ' grows to ' + usd(cur * Math.pow(1 + r, n)) + ' by age ' + retire + '.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'epf-calculator',
    name: 'EPF Calculator',
    group: 'Investment Calculators',
    desc: 'Project an Indian EPF corpus from basic pay, contributions, interest and salary growth.',
    fields: [
      F('basic', 'Monthly basic + DA (INR)', 50000),
      F('age', 'Current age', 30),
      F('retire', 'Retirement age', 58),
      F('balance', 'Current EPF balance (INR)', 200000),
      F('growth', 'Annual salary growth (%)', 6),
      F('rate', 'EPF interest rate (%)', 8.25),
      F('ceil', 'EPS wage ceiling (INR)', 15000)
    ],
    run(v) {
      const basic0 = Math.max(1, num(v.basic, 50000));
      const age = clamp(num(v.age, 30), 18, 57);
      const retire = clamp(num(v.retire, 58), age + 1, 60);
      const openBal = Math.max(0, num(v.balance, 200000));
      let bal = openBal;
      const growth = num(v.growth, 6) / 100;
      const rate = clamp(num(v.rate, 8.25), 0, 20) / 100;
      const ceil = Math.max(0, num(v.ceil, 15000));
      const years = retire - age;
      let basic = basic0, totalEmp = 0, totalEr = 0, totalInt = 0, epsTotal = 0;
      const rows = [];
      for (let y = 1; y <= years; y++) {
        const open = bal;
        let yearInt = 0, yearEmp = 0, yearEr = 0;
        for (let m = 0; m < 12; m++) {
          const emp = basic * 0.12;
          const eps = basic <= ceil ? basic * 0.0833 : ceil * 0.0833;
          const er = basic * 0.12 - eps;
          const int = bal * rate / 12;
          bal += int + emp + er;
          yearInt += int;
          yearEmp += emp;
          yearEr += er;
          epsTotal += eps;
        }
        totalEmp += yearEmp; totalEr += yearEr; totalInt += yearInt;
        rows.push(row([String(age + y), money(basic, 0), money(yearEmp + yearEr, 0), money(yearInt, 0), money(bal, 0)], [-4, 10, 12, 11, 15]));
        basic *= 1 + growth;
      }
      const maturity = bal;
      return [
        head('Employees Provident Fund Projection'),
        kv('Monthly basic + DA now', inr(basic0)),
        kv('Employee contribution', '12% = ' + inr(basic0 * 0.12) + ' a month'),
        kv('Employer contribution', '12%, of which 8.33% goes to EPS'),
        kv('Employer EPF share now', inr(Math.max(0, basic0 * 0.12 - (basic0 <= ceil ? basic0 : ceil) * 0.0833)) + ' a month'),
        kv('EPS share now', inr((basic0 <= ceil ? basic0 : ceil) * 0.0833) + ' a month'),
        kv('Interest rate', pct(rate)),
        kv('Years to retirement', years + ' (' + age + ' to ' + retire + ')'),
        kv('Opening balance', inr(openBal)),
        '',
        kv('Total employee contributions', inr(totalEmp)),
        kv('Total employer EPF contributions', inr(totalEr)),
        kv('Total interest credited', inr(totalInt)),
        kv('Corpus at ' + retire, inr(maturity)),
        kv('Multiple of current balance', nf(safeDiv(maturity, Math.max(1, openBal)), 2) + 'x'),
        kv('Employee share of contributions', pct(safeDiv(totalEmp, totalEmp + totalEr))),
        '',
        sub('Year-by-year (INR)'),
        row(['Age', 'Basic+DA', 'Contrib.', 'Interest', 'Balance'], [-4, 10, 12, 11, 15]),
        ...rows.slice(0, 30),
        rows.length > 30 ? '... ' + (rows.length - 30) + ' more years, ending at ' + inr(maturity) : '',
        '',
        kv('EPS pensionable service (years)', nf(years, 0)),
        kv('EPS contributions accumulated', inr(epsTotal)),
        kv('Indicative EPS pension', inr(Math.min(15000, basic0) * years / 70, 0) + ' a month'),
        '',
        'EPF interest is credited annually on the monthly running balance. Employer money above the 8.33% EPS diversion stays in EPF, and withdrawals are tax free after five years of continuous service.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'fire-calculator-financial-independence-retire-early',
    name: 'FIRE Calculator',
    group: 'Investment Calculators',
    desc: 'Estimate the number you need for financial independence and the years of saving to reach it.',
    fields: [
      F('age', 'Current age', 30),
      F('spend', 'Annual spending today ($)', 40000),
      F('savings', 'Current investments ($)', 80000),
      F('monthly', 'Monthly saving ($)', 2000),
      F('ret', 'Expected return (%)', 7),
      F('infl', 'Inflation (%)', 4),
      F('swr', 'Withdrawal rate (%)', 4)
    ],
    run(v) {
      const age = clamp(num(v.age, 30), 15, 80);
      const spend = Math.max(1, num(v.spend, 40000));
      const start = Math.max(0, num(v.savings, 80000));
      const mo = Math.max(0, num(v.monthly, 2000));
      const r = num(v.ret, 7) / 100;
      const infl = num(v.infl, 4) / 100;
      const swr = clamp(num(v.swr, 4), 0.5, 20) / 100;
      const targetAt = (y) => spend * Math.pow(1 + infl, y) / swr;
      let bal = start, y = 0;
      const rows = [];
      let reached = -1;
      while (y < 70) {
        const target = targetAt(y);
        rows.push([y, target, bal]);
        if (bal >= target && reached < 0) reached = y;
        if (reached >= 0 && y > reached + 1) break;
        bal = bal * (1 + r) + mo * 12;
        y++;
      }
      if (reached < 0) {
        y = 70;
        while (y < 120) {
          const target = targetAt(y);
          bal = bal * (1 + r) + mo * 12;
          if (bal >= target) { reached = y; rows.push([y, target, bal]); break; }
          if (y % 10 === 0) rows.push([y, target, bal]);
          y++;
        }
      }
      const fireNow = spend / swr;
      const targetReached = targetAt(Math.max(0, reached));
      const savingsRate = safeDiv(mo * 12, spend + mo * 12);
      const out = [
        head('FIRE - Financial Independence, Retire Early'),
        kv('Age now', age),
        kv('Annual spending', usd(spend)),
        kv('Monthly saving', usd(mo) + ' (' + usd(mo * 12) + ' a year)'),
        kv('Savings rate of income', pct(savingsRate)),
        kv('Expected return / inflation', pct(r) + ' / ' + pct(infl)),
        kv('Withdrawal rate', pct(swr)),
        '',
        kv('FIRE number in today\'s money', usd(fireNow)),
        kv('Current investments', usd(start)),
        kv('Coverage of FIRE number', pct(safeDiv(start, fireNow)) + '  ' + bar(safeDiv(start, fireNow))),
        ''
      ];
      if (reached >= 0 && reached < 120) {
        out.push(kv('Years to FIRE', reached + '  (age ' + (age + reached) + ')'));
        out.push(kv('FIRE number at that date', usd(targetReached)));
        out.push(kv('Portfolio then', usd(rows[rows.length - 1][2])));
        out.push(kv('Real return used', pct((1 + r) / (1 + infl) - 1)));
      } else {
        out.push(kv('Years to FIRE', 'not reachable within 120 years at this saving rate'));
        out.push(kv('Portfolio in 40 years', usd(start * Math.pow(1 + r, 40) + (r > 0 ? mo * 12 * ((Math.pow(1 + r, 40) - 1) / r) : mo * 12 * 40))));
        out.push(kv('Monthly saving to FIRE in 20 yrs', usd(Math.max(0, (targetAt(20) - start * Math.pow(1 + r, 20)) * r / (Math.pow(1 + r, 20) - 1) / 12), 0)));
      }
      out.push('', sub('Path to the number'));
      out.push(row(['Year', 'FIRE target', 'Portfolio'], [-5, 15, 15]));
      rows.slice(0, 25).forEach((rw) => {
        out.push(row([String(rw[0]), money(rw[1]), money(rw[2])], [-5, 15, 15]));
      });
      const lean = spend * 0.7 / swr, fat = spend * 1.5 / swr;
      out.push('', sub('Variants'));
      out.push(kv('Lean FIRE (70% of spending)', usd(lean)));
      out.push(kv('Standard FIRE', usd(fireNow)));
      out.push(kv('Fat FIRE (150% of spending)', usd(fat)));
      out.push(kv('Coast number needed today', usd(targetAt(clamp(65 - age, 1, 60)) / Math.pow(1 + r, clamp(65 - age, 1, 60)))));
      out.push('', 'The target rises with inflation, so a fixed FIRE number in today\'s money understates what you will need later.');
      return out.join('\n');
    }
  });

  add({
    id: 'hsa-calculator',
    name: 'HSA Calculator',
    group: 'Investment Calculators',
    desc: 'Grow a health savings account balance and show the tax saving on contributions.',
    fields: [
      F('contribution', 'Your annual contribution ($)', 4150),
      F('employer', 'Employer contribution ($)', 1000),
      F('balance', 'Current balance ($)', 5000),
      F('years', 'Years to grow', 20),
      F('ret', 'Investment return (%)', 7),
      F('fed', 'Federal marginal tax rate (%)', 24),
      F('state', 'State tax rate (%)', 5),
      F('limit', 'Annual HSA limit ($)', 8750)
    ],
    run(v) {
      const own = Math.max(0, num(v.contribution, 4150));
      const er = Math.max(0, num(v.employer, 1000));
      const start = Math.max(0, num(v.balance, 5000));
      const years = clamp(Math.round(num(v.years, 20)), 1, 50);
      const r = num(v.ret, 7) / 100;
      const fed = clamp(num(v.fed, 24), 0, 60) / 100;
      const st = clamp(num(v.state, 5), 0, 20) / 100;
      const limit = Math.max(1, num(v.limit, 8750));
      const annual = own + er;
      const over = Math.max(0, annual - limit);
      let bal = start, contribTotal = 0;
      const rows = [];
      for (let y = 1; y <= years; y++) {
        bal = (bal + annual) * (1 + r);
        contribTotal += annual;
        rows.push(row([String(y), money(annual), money(bal - start - contribTotal), money(bal)], [-4, 13, 14, 15]));
      }
      const growth = bal - start - contribTotal;
      const taxSave = own * (fed + st);
      const rowsTax = [];
      [0, 0.05, 0.1].forEach((hi) => {
        const rr = r + hi;
        const v2 = start * Math.pow(1 + rr, years) + annual * (1 + rr) * ((Math.pow(1 + rr, years) - 1) / (rr || 1));
        rowsTax.push(row([pct(hi, 0) + ' above base', money(v2), money(v2 - bal)], [-14, 15, 14]));
      });
      return [
        head('Health Savings Account Projection'),
        kv('Your annual contribution', usd(own)),
        kv('Employer contribution', usd(er)),
        kv('Total annual contribution', usd(annual)),
        kv('Annual limit', usd(limit) + (over > 0 ? '  (over by ' + usd(over) + ')' : '  (within limit)')),
        kv('Current balance', usd(start)),
        kv('Years', years),
        kv('Return', pct(r)),
        '',
        kv('Balance after ' + years + ' years', usd(bal)),
        kv('Total contributions', usd(contribTotal)),
        kv('Investment growth', usd(growth)),
        kv('Growth as % of final balance', pct(safeDiv(growth, bal))),
        '',
        sub('Tax treatment'),
        kv('Federal + state rate', pct(fed + st)),
        kv('Tax saved per year on your share', usd(taxSave)),
        kv('Tax saved over ' + years + ' years', usd(taxSave * years)),
        kv('Tax saving as % of balance', pct(safeDiv(taxSave * years, bal))),
        kv('Net cost of a $1 contribution', usd(1 - fed - st, 3)),
        '',
        sub('Return sensitivity'),
        row(['Scenario', 'Balance', 'Difference'], [-14, 15, 14]),
        ...rowsTax,
        '',
        sub('Balance build-up'),
        row(['Yr', 'Contribution', 'Growth', 'Balance'], [-4, 13, 14, 15]),
        ...rows.slice(0, 25),
        rows.length > 25 ? '... ' + (rows.length - 25) + ' more years, ending at ' + usd(bal) : '',
        '',
        'Contributions are deductible, growth is tax free and qualified medical withdrawals are tax free - the only account taxed at both ends is the one you do not use.',
        'After age 65 non-medical withdrawals are taxed as ordinary income without penalty, so an unused HSA behaves like a traditional IRA.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'irr-calculator',
    name: 'IRR Calculator',
    group: 'Investment Calculators',
    desc: 'Solve the internal rate of return for any cash flow stream and show the NPV profile.',
    fields: [
      TA('flows', 'Cash flows, one per line (negative = outflow)', '-10000\n3000\n4000\n5000\n3000'),
      F('guess', 'Discount rate for NPV table (%)', 10)
    ],
    run(v) {
      const raw = linesList(v.flows).map((x) => x.trim()).filter(Boolean);
      const flows = [];
      raw.forEach((t) => {
        const n = parseFloat(t.replace(/[^0-9.\-+eE]/g, ''));
        if (Number.isFinite(n)) flows.push(n);
      });
      if (flows.length < 2) return 'Enter at least two cash flows, starting with the negative initial investment.';
      const npv = (rate) => flows.reduce((a, cf, t) => a + cf / Math.pow(1 + rate, t), 0);
      const hasPos = flows.some((f) => f > 0) && flows.some((f) => f < 0);
      if (!hasPos) return 'All cash flows have the same sign, so no internal rate of return exists.';
      let lo = -0.9999, hi = 10, found = false;
      let fLo = npv(lo), fHi = npv(hi);
      if (fLo * fHi > 0) {
        for (let grid = -0.99; grid < 5; grid += 0.01) {
          const a = npv(grid), b = npv(grid + 0.01);
          if (a * b < 0) { lo = grid; hi = grid + 0.01; fLo = a; fHi = b; found = true; break; }
        }
      } else found = true;
      let irr = 0;
      if (found) {
        for (let i = 0; i < 200; i++) {
          const mid = (lo + hi) / 2;
          const fm = npv(mid);
          if (Math.abs(fm) < 1e-9) { lo = mid; hi = mid; break; }
          if (fm * fLo <= 0) { hi = mid; fHi = fm; } else { lo = mid; fLo = fm; }
        }
        irr = (lo + hi) / 2;
      }
      const rate = num(v.guess, 10) / 100;
      const totalIn = flows.filter((f) => f < 0).reduce((a, b) => a + b, 0);
      const totalOut = flows.filter((f) => f > 0).reduce((a, b) => a + b, 0);
      const rows = [];
      let cum = 0, disc = 0, pay = -1, dpay = -1;
      flows.forEach((cf, t) => {
        cum += cf;
        disc += cf / Math.pow(1 + rate, t);
        if (pay < 0 && cum >= 0 && t > 0) pay = t - 1 + Math.abs(flows.slice(0, t).reduce((a, b) => a + b, 0)) / cf;
        if (dpay < 0 && disc >= 0 && t > 0) dpay = t;
        rows.push(row([String(t), money(cf), money(cum), money(cf / Math.pow(1 + rate, t)), money(disc)], [-3, 12, 13, 12, 13]));
      });
      const prof = [];
      [-0.1, 0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.5].forEach((rr) => {
        prof.push(row([pct(rr, 1), money(npv(rr))], [-8, 15]));
      });
      return [
        head('Internal Rate of Return'),
        kv('Cash flows', flows.length),
        kv('Total invested', usd(-totalIn)),
        kv('Total returned', usd(totalOut)),
        kv('Net gain', usd(totalOut + totalIn)),
        kv('Multiple on invested money', nf(safeDiv(totalOut, -totalIn), 3) + 'x'),
        '',
        kv('IRR', found ? pct(irr, 4) : 'no sign change found'),
        kv('NPV at ' + pct(rate), usd(npv(rate))),
        kv('Discount rate in table', pct(rate)),
        kv('Payback period', pay > 0 ? nf(pay, 2) + ' periods' : 'not within the stream'),
        kv('Discounted payback', dpay > 0 ? dpay + ' periods' : 'not within the stream'),
        kv('Profitability index at ' + pct(rate), nf(safeDiv(npv(rate), Math.abs(totalIn)), 3)),
        '',
        sub('Cash flow table'),
        row(['T', 'Flow', 'Cumulative', 'Discounted', 'Cum. disc.'], [-3, 12, 13, 12, 13]),
        ...rows,
        '',
        sub('NPV profile'),
        row(['Rate', 'NPV'], [-8, 15]),
        ...prof,
        '',
        found ? 'IRR is the discount rate that makes NPV zero. Accept projects whose IRR beats the cost of capital.' : 'No IRR found in the range -99% to 500%; the cash flows may change sign more than once.'
      ].join('\n');
    }
  });

  add({
    id: 'kelly-criterion-calculator',
    name: 'Kelly Criterion Calculator',
    group: 'Investment Calculators',
    desc: 'Size a bet from win probability and payoff odds, with fractional Kelly options.',
    fields: [
      F('win', 'Probability of winning (%)', 55),
      F('odds', 'Decimal odds (2.0 = even money)', 2),
      F('bankroll', 'Bankroll ($)', 10000),
      F('edge', 'Your estimated edge adjustment (%)', 0)
    ],
    run(v) {
      const p = clamp(num(v.win, 55), 0.01, 99.99) / 100;
      const dec = Math.max(1.01, num(v.odds, 2));
      const bank = Math.max(1, num(v.bankroll, 10000));
      const adj = clamp(num(v.edge, 0), -20, 20) / 100;
      const b = dec - 1;
      const pAdj = clamp(p + adj, 0.001, 0.999);
      const q = 1 - pAdj;
      const f = (pAdj * b - q) / b;
      const fSafe = clamp(f, 0, 1);
      const ev = pAdj * b - q;
      const breakeven = 1 / dec;
      const rows = [];
      [0.25, 0.5, 0.75, 1, 1.5, 2].forEach((k) => {
        const st = fSafe * k;
        const g = pAdj * Math.log(1 + st * b) + q * Math.log(1 - st);
        rows.push(row([nf(k, 2) + 'x Kelly', pct(st, 2), usd(bank * st), pct(g, 4)], [-12, 9, 12, 10]));
      });
      const growth = ev > 0 ? pAdj * Math.log(1 + fSafe * b) + q * Math.log(Math.max(1e-9, 1 - fSafe)) : 0;
      return [
        head('Kelly Criterion'),
        kv('Win probability', pct(pAdj)),
        kv('Decimal odds', nf(dec, 3)),
        kv('Net odds (b)', nf(b, 3)),
        kv('Implied probability from odds', pct(breakeven)),
        kv('Your edge per unit staked', nf(ev, 4)),
        '',
        kv('Full Kelly fraction', pct(f, 2)),
        kv('Stake at full Kelly', usd(bank * fSafe)),
        kv('Half Kelly stake', usd(bank * fSafe / 2)),
        kv('Quarter Kelly stake', usd(bank * fSafe / 4)),
        kv('Expected log growth per bet', pct(growth, 3)),
        kv('Expected profit per bet', usd(bank * fSafe * ev)),
        '',
        f <= 0 ? 'At these odds and this win probability the bet has no edge, so Kelly says stake nothing.' : 'Betting more than full Kelly lowers long-run growth and raises the risk of ruin.',
        '',
        sub('Stake size and growth'),
        row(['Fraction', 'Stake %', 'Amount', 'Log growth'], [-12, 9, 12, 10]),
        ...rows,
        '',
        sub('Bankroll path at half Kelly over 100 bets'),
        kv('Growth per bet at half Kelly', pct(pAdj * Math.log(1 + fSafe / 2 * b) + q * Math.log(1 - fSafe / 2), 3)),
        kv('Median bankroll after 100 bets', usd(bank * Math.pow(Math.exp(pAdj * Math.log(1 + fSafe / 2 * b) + q * Math.log(1 - fSafe / 2)), 100))),
        kv('Bankroll if you never bet', usd(bank)),
        '',
        'f = (p x b - q) / b. Most practitioners bet a quarter to a half of the Kelly fraction because true probabilities are never known exactly.'
      ].join('\n');
    }
  });

  add({
    id: 'mutual-fund-calculator',
    name: 'Mutual Fund Calculator',
    group: 'Investment Calculators',
    desc: 'Project a lump sum plus monthly SIP after expense ratio, with a year-by-year table.',
    fields: [
      F('lumpsum', 'One-time investment (INR)', 100000),
      F('sip', 'Monthly SIP (INR)', 5000),
      F('years', 'Years', 10),
      F('ret', 'Expected return (%)', 12),
      F('expense', 'Expense ratio (%)', 1.5)
    ],
    run(v) {
      const L = Math.max(0, num(v.lumpsum, 100000));
      const sip = Math.max(0, num(v.sip, 5000));
      const years = clamp(num(v.years, 10), 0.5, 40);
      const ret = num(v.ret, 12) / 100;
      const exp = clamp(num(v.expense, 1.5), 0, 5) / 100;
      const net = ret - exp;
      const rm = Math.pow(1 + net, 1 / 12) - 1;
      const n = Math.round(years * 12);
      if (L <= 0 && sip <= 0) return 'Enter a lump sum or a monthly SIP to project the fund value.';
      const fvLump = L * Math.pow(1 + rm, n);
      const fvSip = rm > 0 ? sip * ((Math.pow(1 + rm, n) - 1) / rm) * (1 + rm) : sip * n;
      const total = fvLump + fvSip;
      const invested = L + sip * n;
      const rows = [];
      for (let y = 1; y <= Math.ceil(years); y++) {
        const m2 = Math.min(n, y * 12);
        const lv = L * Math.pow(1 + rm, m2);
        const sv = rm > 0 ? sip * ((Math.pow(1 + rm, m2) - 1) / rm) * (1 + rm) : sip * m2;
        rows.push(row([String(y), inr(L + sip * m2), inr(lv + sv), inr(lv + sv - L - sip * m2)], [-4, 14, 15, 15]));
      }
      const effAnnual = Math.pow(1 + rm, 12) - 1;
      return [
        head('Mutual Fund Projection'),
        kv('One-time investment', inr(L)),
        kv('Monthly SIP', inr(sip)),
        kv('Expected return', pct(ret)),
        kv('Expense ratio', pct(exp)),
        kv('Net return', pct(net)),
        kv('Effective annual rate', pct(effAnnual, 3)),
        kv('Monthly rate', pct(rm, 4)),
        kv('Period', nf(years, 1) + ' years (' + n + ' months)'),
        '',
        kv('Value from lump sum', inr(fvLump)),
        kv('Value from SIP', inr(fvSip)),
        kv('Total value', inr(total)),
        kv('Total invested', inr(invested)),
        kv('Estimated gain', inr(total - invested)),
        kv('Multiple on invested money', nf(safeDiv(total, invested), 2) + 'x'),
        kv('Cost of the expense ratio', inr(L * (Math.pow(1 + ret / 12, n) - Math.pow(1 + rm, n)) + (ret > rm ? sip * (((Math.pow(1 + ret / 12, n) - 1) / (ret / 12)) - ((Math.pow(1 + rm, n) - 1) / rm)) : 0), 0)),
        '',
        sub('Year-by-year (INR)'),
        row(['Yr', 'Invested', 'Value', 'Gain'], [-4, 14, 15, 15]),
        ...rows,
        '',
        'Returns are shown net of the expense ratio. Actual NAV returns vary, so treat this as a planning estimate rather than a promise.'
      ].join('\n');
    }
  });

  add({
    id: 'nps-calculator',
    name: 'NPS Calculator',
    group: 'Investment Calculators',
    desc: 'Project a National Pension System corpus, the tax-free lump sum and the monthly annuity.',
    fields: [
      F('monthly', 'Monthly contribution (INR)', 5000),
      F('age', 'Current age', 30),
      F('retire', 'Retirement age', 60),
      F('ret', 'Expected return (%)', 10),
      F('annuityPct', 'Corpus used for annuity (%)', 40),
      F('annuityRate', 'Annuity return (%)', 6)
    ],
    run(v) {
      const mo = Math.max(0, num(v.monthly, 5000));
      const age = clamp(num(v.age, 30), 18, 59);
      const retire = clamp(num(v.retire, 60), age + 1, 70);
      const r = num(v.ret, 10) / 100;
      const aPct = clamp(num(v.annuityPct, 40), 20, 100) / 100;
      const aRate = clamp(num(v.annuityRate, 6), 0.5, 15) / 100;
      const years = retire - age;
      const rm = Math.pow(1 + r, 1 / 12) - 1;
      const n = years * 12;
      if (mo <= 0) return 'Enter a monthly contribution to project the NPS corpus.';
      const corpus = rm > 0 ? mo * ((Math.pow(1 + rm, n) - 1) / rm) * (1 + rm) : mo * n;
      const invested = mo * n;
      const annuityPart = corpus * aPct;
      const lump = corpus - annuityPart;
      const pensionMo = annuityPart * aRate / 12;
      const rows = [];
      for (let y = 5; y <= years; y += 5) {
        const m2 = y * 12;
        const c2 = rm > 0 ? mo * ((Math.pow(1 + rm, m2) - 1) / rm) * (1 + rm) : mo * m2;
        rows.push(row([String(age + y), inr(mo * m2), inr(c2)], [-5, 15, 17]));
      }
      return [
        head('National Pension System Projection'),
        kv('Monthly contribution', inr(mo) + ' (' + inr(mo * 12) + ' a year)'),
        kv('Age now / retirement', age + ' / ' + retire),
        kv('Contribution period', years + ' years (' + n + ' months)'),
        kv('Expected return', pct(r)),
        kv('Total invested', inr(invested)),
        '',
        kv('Corpus at ' + retire, inr(corpus)),
        kv('Wealth gained', inr(corpus - invested)),
        kv('Multiple on contributions', nf(safeDiv(corpus, invested), 2) + 'x'),
        '',
        sub('At retirement'),
        kv('Lump sum (' + pct(1 - aPct, 0) + ')', inr(lump) + '  tax free'),
        kv('Annuity purchase (' + pct(aPct, 0) + ')', inr(annuityPart)),
        kv('Annuity return assumed', pct(aRate)),
        kv('Monthly pension for life', inr(pensionMo)),
        kv('Annual pension', inr(pensionMo * 12)),
        kv('Pension as % of corpus', pct(safeDiv(pensionMo * 12, corpus))),
        kv('Years to recover annuity cost', nf(safeDiv(annuityPart, pensionMo * 12), 1)),
        '',
        sub('Corpus build-up (INR)'),
        row(['Age', 'Invested', 'Corpus'], [-5, 15, 17]),
        ...rows,
        '',
        'At least 40% of the NPS corpus must buy an annuity; the remaining 60% is withdrawn tax free. Extra tax benefit under section 80CCD(1B) allows ' + inr(50000) + ' a year above the 80C limit.'
      ].join('\n');
    }
  });

  add({
    id: 'npv-calculator',
    name: 'NPV Calculator',
    group: 'Investment Calculators',
    desc: 'Discount a project cash flow stream to net present value with IRR and payback.',
    fields: [
      F('rate', 'Discount rate (%)', 10),
      F('initial', 'Initial investment ($)', 50000),
      TA('flows', 'Cash inflows, one per year', '15000\n18000\n20000\n12000'),
      F('terminal', 'Terminal / salvage value ($)', 0)
    ],
    run(v) {
      const rate = num(v.rate, 10) / 100;
      const init = Math.max(0, num(v.initial, 50000));
      const term = num(v.terminal, 0);
      const ins = numList(v.flows.replace(/\n/g, ','));
      if (!ins.length) return 'Enter at least one year of cash inflows to compute NPV.';
      const flows = [-init, ...ins];
      if (term !== 0) flows[flows.length - 1] += term;
      const npv = (r2) => flows.reduce((a, cf, t) => a + cf / Math.pow(1 + r2, t), 0);
      const val = npv(rate);
      const pvIn = flows.slice(1).reduce((a, cf, i) => a + cf / Math.pow(1 + rate, i + 1), 0);
      let lo = -0.99, hi = 5, irr = null;
      if (npv(lo) * npv(hi) < 0) {
        for (let i = 0; i < 200; i++) {
          const mid = (lo + hi) / 2;
          if (npv(mid) * npv(lo) <= 0) hi = mid; else lo = mid;
        }
        irr = (lo + hi) / 2;
      }
      const rows = [];
      let cum = -init, dcum = -init, pay = -1, dpay = -1;
      flows.slice(1).forEach((cf, i) => {
        const t = i + 1;
        const df = Math.pow(1 + rate, t);
        const pv = cf / df;
        cum += cf;
        dcum += pv;
        if (pay < 0 && cum >= 0) pay = t - 1 + Math.abs(cum - cf) / cf;
        if (dpay < 0 && dcum >= 0) dpay = t - 1 + Math.abs(dcum - pv) / pv;
        rows.push(row([String(t), money(cf), nf(1 / df, 5), money(pv), money(cum), money(dcum)], [-3, 12, 9, 12, 13, 13]));
      });
      return [
        head('Net Present Value'),
        kv('Discount rate', pct(rate)),
        kv('Initial investment', usd(init)),
        kv('Cash inflow years', ins.length),
        kv('Sum of inflows', usd(ins.reduce((a, b) => a + b, 0) + term)),
        '',
        kv('PV of inflows', usd(pvIn)),
        kv('NPV', usd(val) + '  (' + pct(safeDiv(val, init)) + ' of the outlay)'),
        kv('Decision', val > 0 ? 'accept - value created above the hurdle rate' : val < 0 ? 'reject - the return falls short of the discount rate' : 'break-even at this rate'),
        kv('IRR', irr === null ? 'no sign change in -99% to 500%' : pct(irr, 4)),
        kv('Profitability index', nf(safeDiv(pvIn, init), 3)),
        kv('Payback period', pay > 0 ? nf(pay, 2) + ' years' : 'not recovered in the stream'),
        kv('Discounted payback', dpay > 0 ? nf(dpay, 2) + ' years' : 'not recovered at this rate'),
        '',
        sub('Cash flow detail'),
        row(['Yr', 'Flow', 'Factor', 'PV', 'Cum.', 'Disc. cum.'], [-3, 12, 9, 12, 13, 13]),
        ...rows,
        '',
        'NPV = sum of CF_t / (1 + r)^t minus the initial outlay. A positive NPV says the project earns more than the required return.',
        'IRR is the rate at which NPV crosses zero; the two methods agree on accept or reject for conventional cash flows.'
      ].join('\n');
    }
  });

  add({
    id: 'options-probability-calculator',
    name: 'Options Probability Calculator',
    group: 'Investment Calculators',
    desc: 'Estimate the chance an option finishes in the money or profitable under a lognormal model.',
    fields: [
      F('spot', 'Spot price ($)', 100),
      F('strike', 'Strike price ($)', 105),
      F('days', 'Days to expiry', 30),
      F('vol', 'Implied volatility (%)', 25),
      F('rate', 'Risk-free rate (%)', 4.5),
      F('premium', 'Premium paid ($)', 2.5),
      S('type', 'Option type', 'call', [['call', 'Call'], ['put', 'Put']])
    ],
    run(v) {
      const S = Math.max(0.01, num(v.spot, 100));
      const K = Math.max(0.01, num(v.strike, 105));
      const T = Math.max(1 / 365, num(v.days, 30) / 365);
      const sig = Math.max(0.001, num(v.vol, 25) / 100);
      const r = num(v.rate, 4.5) / 100;
      const prem = Math.max(0, num(v.premium, 2.5));
      const isCall = v.type !== 'put';
      const be = isCall ? K + prem : K - prem;
      const d2 = (Math.log(S / K) + (r - sig * sig / 2) * T) / (sig * Math.sqrt(T));
      const itm = isCall ? ncdf(d2) : ncdf(-d2);
      const beD2 = (Math.log(S / Math.max(0.01, be)) + (r - sig * sig / 2) * T) / (sig * Math.sqrt(T));
      const profitProb = isCall ? ncdf(beD2) : ncdf(-beD2);
      const sd = sig * Math.sqrt(T);
      const sigma1 = S * Math.exp(sd);
      const sigma2 = S * Math.exp(-sd);
      const d1 = d2 + sd;
      const delta = isCall ? ncdf(d1) : ncdf(d1) - 1;
      const expected = S * Math.exp(r * T);
      const rows = [];
      [0.9, 1, 1.05, 1.1, 1.2].forEach((m) => {
        const k2 = K * m;
        const dd = (Math.log(S / k2) + (r - sig * sig / 2) * T) / sd;
        const itmChance = isCall ? ncdf(dd) : ncdf(-dd);
        const beK = isCall ? k2 + prem : Math.max(0.01, k2 - prem);
        const beChance = (Math.log(S / beK) + (r - sig * sig / 2) * T) / sd;
        const profChance = isCall ? ncdf(beChance) : ncdf(-beChance);
        rows.push(row([usd(k2, 2), pct(itmChance, 2), pct(clamp(profChance, 0, 1), 2)], [-10, 10, 13]));
      });
      return [
        head('Option Probability Estimate'),
        kv('Type', isCall ? 'Call' : 'Put'),
        kv('Spot / strike', usd(S) + ' / ' + usd(K)),
        kv('Days to expiry', nf(T * 365, 0)),
        kv('Implied volatility', pct(sig)),
        kv('Premium', usd(prem)),
        '',
        kv('Breakeven at expiry', usd(be)),
        kv('Chance of finishing in the money', pct(itm, 2)),
        kv('Probability of a profit at expiry', pct(clamp(profitProb, 0, 1), 2)),
        kv('Probability of expiring worthless', pct(1 - itm, 2)),
        '',
        sub('Expected distribution'),
        kv('One standard deviation move', usd(S * sd) + '  (' + pct(sd) + ')'),
        kv('One sigma range', usd(sigma2) + ' to ' + usd(sigma1)),
        kv('Risk-neutral expected price', usd(expected)),
        kv('Delta', nf(delta, 3)),
        kv('Chance of a move beyond 1 sigma', '31.7%'),
        '',
        sub('Probability of the strike being beaten'),
        row(['Strike', 'ITM chance', 'Profit chance'], [-10, 10, 13]),
        ...rows,
        '',
        'Probabilities use the risk-neutral lognormal model: P(finish above K) = N(d2). Real-world odds differ if the drift assumption is wrong.',
        prem <= 0 ? 'With no premium entered, the in-the-money and profit probabilities are the same.' : 'The premium pushes the breakeven past the strike, so the profit probability is lower than the in-the-money probability.'
      ].join('\n');
    }
  });

  add({
    id: 'options-profit-calculator',
    name: 'Options Profit Calculator',
    group: 'Investment Calculators',
    desc: 'Work out payoff, profit and breakeven for a single call or put at expiry.',
    fields: [
      S('type', 'Option type', 'call', [['call', 'Call'], ['put', 'Put']]),
      S('side', 'Position', 'long', [['long', 'Long (buy)'], ['short', 'Short (sell)']]),
      F('strike', 'Strike price ($)', 100),
      F('premium', 'Premium per share ($)', 3),
      F('spot', 'Price at expiry ($)', 110),
      F('contracts', 'Contracts', 1),
      F('multiplier', 'Shares per contract', 100)
    ],
    run(v) {
      const isCall = v.type !== 'put';
      const long = v.side !== 'short';
      const K = Math.max(0.01, num(v.strike, 100));
      const prem = Math.max(0, num(v.premium, 3));
      const ST = Math.max(0, num(v.spot, 110));
      const contracts = Math.max(1, num(v.contracts, 1));
      const mult = Math.max(1, num(v.multiplier, 100));
      const units = contracts * mult;
      const intrinsic = isCall ? Math.max(0, ST - K) : Math.max(0, K - ST);
      const sign = long ? 1 : -1;
      const payoff = sign * intrinsic * units;
      const cost = sign * prem * units;
      const profit = payoff - cost;
      const be = isCall ? K + prem : K - prem;
      const maxLoss = long ? prem * units : (isCall ? Infinity : (K - prem) * units);
      const maxProfit = long ? (isCall ? Infinity : (K - prem) * units) : prem * units;
      const rows = [];
      [0.7, 0.85, 1, 1.15, 1.3].forEach((m) => {
        const s2 = K * m;
        const intr = isCall ? Math.max(0, s2 - K) : Math.max(0, K - s2);
        const pl = sign * intr * units - sign * prem * units;
        rows.push(row([usd(s2, 2), usd(intr * units, 2), (pl >= 0 ? '+' : '') + usd(pl, 2), pct(safeDiv(pl, Math.abs(cost)), 0)], [-10, 12, 13, 9]));
      });
      return [
        head('Option Profit at Expiry'),
        kv('Position', (long ? 'Long ' : 'Short ') + contracts + ' ' + (isCall ? 'call' : 'put') + ' contract(s)'),
        kv('Strike', usd(K)),
        kv('Premium paid / received', usd(prem) + ' per share'),
        kv('Shares controlled', nf(units, 0)),
        kv('Cash outlay / credit', usd(prem * units)),
        kv('Price at expiry', usd(ST)),
        '',
        kv('Intrinsic value', usd(intrinsic) + ' per share'),
        kv('Payoff', (payoff >= 0 ? '+' : '') + usd(payoff)),
        kv('Profit / loss', (profit >= 0 ? '+' : '') + usd(profit)),
        kv('Return on premium', pct(safeDiv(profit, prem * units))),
        kv('Breakeven', usd(be)),
        kv('Distance to breakeven', pct(Math.abs(ST - be) / Math.max(0.01, ST))),
        '',
        kv('Maximum profit', Number.isFinite(maxProfit) ? usd(maxProfit) : 'unlimited'),
        kv('Maximum loss', Number.isFinite(maxLoss) ? usd(maxLoss) : 'unlimited'),
        kv('Moneyness now', isCall ? (ST > K ? 'in the money' : ST < K ? 'out of the money' : 'at the money') : (ST < K ? 'in the money' : ST > K ? 'out of the money' : 'at the money')),
        '',
        sub('Profit and loss across expiry prices'),
        row(['Expiry', 'Payoff', 'P/L', 'Return'], [-10, 12, 13, 9]),
        ...rows,
        '',
        'Long options risk only the premium; short options risk the premium earned against a much larger obligation.',
        profit > 0 ? 'This position is profitable at the expiry price entered.' : 'This position loses at the expiry price entered.'
      ].join('\n');
    }
  });

  add({
    id: 'payback-period-calculator',
    name: 'Payback Period Calculator',
    group: 'Investment Calculators',
    desc: 'Find when an investment repays itself, on a simple and a discounted basis.',
    fields: [
      F('initial', 'Initial investment ($)', 50000),
      F('flow', 'Annual cash flow ($)', 12000),
      F('rate', 'Discount rate (%)', 10),
      F('years', 'Years to test', 10)
    ],
    run(v) {
      const init = Math.max(0.01, num(v.initial, 50000));
      const flow = Math.max(0, num(v.flow, 12000));
      const rate = num(v.rate, 10) / 100;
      const years = clamp(Math.round(num(v.years, 10)), 1, 40);
      const rows = [];
      let cum = 0, dcum = 0, pay = -1, dpay = -1, pvTotal = 0;
      for (let y = 1; y <= years; y++) {
        const pv = flow / Math.pow(1 + rate, y);
        cum += flow;
        dcum += pv;
        pvTotal += pv;
        if (pay < 0 && cum >= init) pay = y - 1 + (init - (cum - flow)) / flow;
        if (dpay < 0 && dcum >= init) dpay = y - 1 + (init - (dcum - pv)) / pv;
        rows.push(row([String(y), money(flow), money(cum), money(pv), money(dcum)], [-4, 12, 14, 12, 14]));
      }
      const simple = flow > 0 ? init / flow : 0;
      return [
        head('Payback Period'),
        kv('Initial investment', usd(init)),
        kv('Annual cash flow', usd(flow)),
        kv('Discount rate', pct(rate)),
        '',
        kv('Simple payback', flow > 0 ? nf(simple, 2) + ' years' : 'never'),
        kv('Simple payback in months', flow > 0 ? nf(simple * 12, 1) + ' months' : 'n/a'),
        kv('Discounted payback', dpay > 0 ? nf(dpay, 2) + ' years' : 'beyond ' + years + ' years'),
        kv('Cash returned by year ' + years, usd(cum)),
        kv('PV of cash flows by year ' + years, usd(pvTotal)),
        kv('NPV over ' + years + ' years', usd(pvTotal - init)),
        kv('Cash flow needed to repay in ' + years + ' years', usd(init / years)),
        '',
        sub('Cumulative recovery'),
        row(['Yr', 'Flow', 'Cumulative', 'PV', 'Cum. PV'], [-4, 12, 14, 12, 14]),
        ...rows,
        '',
        pay > 0 ? 'Undiscounted, the project repays in year ' + nf(pay, 2) + '.' : 'The cash flows do not repay the investment within the period tested.',
        dpay > 0 ? 'After discounting, repayment lands in year ' + nf(dpay, 2) + ' - the honest test when capital has a cost.' : 'Discounting pushes repayment beyond the period tested, so the project may still destroy value.',
        'Payback ignores cash flows after the cut-off, which is why it is used as a screen alongside NPV.'
      ].join('\n');
    }
  });

  add({
    id: 'pension-calculator',
    name: 'Pension Calculator',
    group: 'Investment Calculators',
    desc: 'Project a pension pot from regular saving and convert it into sustainable retirement income.',
    fields: [
      F('age', 'Current age', 40),
      F('retire', 'Retirement age', 65),
      F('savings', 'Current pension pot ($)', 150000),
      F('monthly', 'Monthly contribution ($)', 800),
      F('preRet', 'Return before retirement (%)', 7),
      F('postRet', 'Return in retirement (%)', 5),
      F('yearsRet', 'Years of retirement income', 25),
      F('salary', 'Current salary ($)', 80000),
      F('replace', 'Target income replacement (%)', 70)
    ],
    run(v) {
      const age = clamp(num(v.age, 40), 18, 80);
      const retire = clamp(num(v.retire, 65), age + 1, 90);
      const pot0 = Math.max(0, num(v.savings, 150000));
      const mo = Math.max(0, num(v.monthly, 800));
      const pre = num(v.preRet, 7) / 100;
      const post = num(v.postRet, 5) / 100;
      const yRet = clamp(Math.round(num(v.yearsRet, 25)), 1, 50);
      const salary = Math.max(1, num(v.salary, 80000));
      const replace = clamp(num(v.replace, 70), 10, 150) / 100;
      const n = retire - age;
      const pot = pot0 * Math.pow(1 + pre, n) + (pre > 0 ? mo * 12 * ((Math.pow(1 + pre, n) - 1) / pre) : mo * 12 * n);
      const factor = post > 0 ? (1 - Math.pow(1 + post, -yRet)) / post * (1 + post) : yRet;
      const income = pot / factor;
      const target = salary * replace;
      const gap = income - target;
      const potNeeded = target * factor;
      const shortfall = Math.max(0, potNeeded - pot);
      const extraMonthly = shortfall > 0 && pre > 0 ? shortfall * pre / (Math.pow(1 + pre, n) - 1) / 12 : 0;
      const rows = [];
      for (let y = 0; y <= n; y += Math.max(1, Math.round(n / 8))) {
        const p2 = pot0 * Math.pow(1 + pre, y) + (pre > 0 ? mo * 12 * ((Math.pow(1 + pre, y) - 1) / pre) : mo * 12 * y);
        rows.push(row([String(age + y), money(p2), money(salary * Math.pow(1.03, y))], [-5, 16, 17]));
      }
      return [
        head('Pension Projection'),
        kv('Age now / retirement age', age + ' / ' + retire),
        kv('Years of saving', n),
        kv('Current pot', usd(pot0)),
        kv('Monthly contribution', usd(mo)),
        kv('Return before retirement', pct(pre)),
        kv('Return in retirement', pct(post)),
        '',
        kv('Pot at ' + retire, usd(pot)),
        kv('Contributions made', usd(mo * 12 * n)),
        kv('Growth on the pot', usd(pot - pot0 - mo * 12 * n)),
        '',
        sub('Retirement income'),
        kv('Years of income', yRet),
        kv('Sustainable annual income', usd(income)),
        kv('Monthly income', usd(income / 12)),
        kv('Income replacement ratio', pct(safeDiv(income, salary))),
        kv('Target at ' + pct(replace) + ' of salary', usd(target)),
        kv('Surplus / gap per year', (gap >= 0 ? '+' : '') + usd(gap)),
        kv('Pot needed to hit the target', usd(potNeeded)),
        kv('Extra monthly saving needed', gap >= 0 ? usd(0) : usd(extraMonthly, 0)),
        '',
        sub('Pot build-up'),
        row(['Age', 'Pot', 'Salary @3% growth'], [-5, 16, 17]),
        ...rows,
        '',
        'Income is a level annuity-due over ' + yRet + ' years at ' + pct(post) + '. In practice inflation erodes a level pension, so review the figure each year.'
      ].join('\n');
    }
  });

  add({
    id: 'ppf-calculator',
    name: 'PPF Calculator',
    group: 'Investment Calculators',
    desc: 'Project a Public Provident Fund balance with yearly deposits and tax-free interest.',
    fields: [
      F('yearly', 'Yearly deposit (INR)', 150000),
      F('years', 'Tenure (years)', 15),
      F('rate', 'PPF interest rate (%)', 7.1),
      F('balance', 'Opening balance (INR)', 0)
    ],
    run(v) {
      const yearly = Math.max(0, num(v.yearly, 150000));
      const years = clamp(Math.round(num(v.years, 15)), 1, 50);
      const rate = clamp(num(v.rate, 7.1), 0, 20) / 100;
      let bal = Math.max(0, num(v.balance, 0));
      const opening = bal;
      let invested = 0;
      const rows = [];
      for (let y = 1; y <= years; y++) {
        const start = bal;
        const dep = Math.min(yearly, 150000);
        const interest = (start + dep) * rate;
        bal = start + dep + interest;
        invested += dep;
        rows.push(row([String(y), inr(start), inr(dep), inr(interest), inr(bal)], [-4, 15, 13, 12, 16]));
      }
      const interest = bal - opening - invested;
      return [
        head('Public Provident Fund Projection'),
        kv('Yearly deposit', inr(yearly) + (yearly > 150000 ? '  (capped at the ' + inr(150000) + ' annual limit)' : '')),
        kv('Tenure', years + ' years'),
        kv('Interest rate', pct(rate)),
        kv('Opening balance', inr(opening)),
        '',
        kv('Total deposited', inr(invested)),
        kv('Interest earned', inr(interest)),
        kv('Maturity value', inr(bal)),
        kv('Multiple on deposits', nf(safeDiv(bal, Math.max(1, invested)), 2) + 'x'),
        kv('Tax', 'fully exempt (EEE)'),
        '',
        sub('Year-by-year (INR)'),
        row(['Yr', 'Opening', 'Deposit', 'Interest', 'Closing'], [-4, 15, 13, 12, 16]),
        ...rows.slice(0, 30),
        rows.length > 30 ? '... ' + (rows.length - 30) + ' more years, closing at ' + inr(bal) : '',
        '',
        kv('Value after 10 years at this rate', inr(yearly * ((Math.pow(1 + rate, 10) - 1) / rate) * (1 + rate))),
        kv('Value after 20 years at this rate', inr(yearly * ((Math.pow(1 + rate, 20) - 1) / rate) * (1 + rate))),
        '',
        'Interest is credited on the lowest balance between the fifth and last day of each month; a deposit made before the 5th of April earns for the full year.',
        'PPF runs for 15 years and can be extended in five-year blocks; partial withdrawals are allowed from year seven.'
      ].filter(Boolean).join('\n');
    }
  });

  add({
    id: 'retirement-calculator',
    name: 'Retirement Calculator',
    group: 'Investment Calculators',
    desc: 'Compare the corpus you need with the one you are on track to build, and close the gap.',
    fields: [
      F('age', 'Current age', 30),
      F('retire', 'Retirement age', 60),
      F('life', 'Life expectancy', 85),
      F('savings', 'Current savings (INR)', 500000),
      F('monthly', 'Monthly investment (INR)', 10000),
      F('preRet', 'Return before retirement (%)', 10),
      F('postRet', 'Return after retirement (%)', 8),
      F('infl', 'Inflation (%)', 6),
      F('expense', 'Monthly expenses today (INR)', 40000)
    ],
    run(v) {
      const age = clamp(num(v.age, 30), 18, 80);
      const retire = clamp(num(v.retire, 60), age + 1, 90);
      const life = clamp(num(v.life, 85), retire + 1, 110);
      const sav = Math.max(0, num(v.savings, 500000));
      const mo = Math.max(0, num(v.monthly, 10000));
      const pre = num(v.preRet, 10) / 100;
      const post = num(v.postRet, 8) / 100;
      const infl = num(v.infl, 6) / 100;
      const exp = Math.max(1, num(v.expense, 40000));
      const n = retire - age;
      const rYears = life - retire;
      const expAtRet = exp * Math.pow(1 + infl, n) * 12;
      const realRate = (1 + post) / (1 + infl) - 1;
      const corpusNeed = realRate > 0 ? expAtRet * (1 - Math.pow(1 + realRate, -rYears)) / realRate * (1 + realRate) : expAtRet * rYears;
      const rm = Math.pow(1 + pre, 1 / 12) - 1;
      const months = n * 12;
      const corpus = sav * Math.pow(1 + rm, months) + (rm > 0 ? mo * ((Math.pow(1 + rm, months) - 1) / rm) * (1 + rm) : mo * months);
      const gap = corpus - corpusNeed;
      const extra = gap < 0 && rm > 0 ? -gap * rm / (Math.pow(1 + rm, months) - 1) / (1 + rm) : 0;
      const rowData = [];
      for (let y = 0; y <= n; y += Math.max(1, Math.round(n / 8))) {
        const m2 = y * 12;
        const c2 = sav * Math.pow(1 + rm, m2) + (rm > 0 ? mo * ((Math.pow(1 + rm, m2) - 1) / rm) * (1 + rm) : mo * m2);
        rowData.push(row([String(age + y), inr(c2), inr(corpusNeed / Math.pow(1 + pre, Math.max(0, n - y)))], [-5, 16, 18]));
      }
      const monthlyAtRet = exp * Math.pow(1 + infl, n);
      return [
        head('Retirement Plan'),
        kv('Ages: now / retire / life end', age + ' / ' + retire + ' / ' + life),
        kv('Working years left', n),
        kv('Years in retirement', rYears),
        kv('Monthly expenses today', inr(exp)),
        kv('Monthly expenses at ' + retire, inr(monthlyAtRet)),
        '',
        sub('What you need'),
        kv('Annual expenses at retirement', inr(expAtRet)),
        kv('Real return in retirement', pct(realRate, 2)),
        kv('Corpus needed at ' + retire, inr(corpusNeed)),
        kv('Multiple of annual expenses', nf(safeDiv(corpusNeed, expAtRet), 1) + 'x'),
        '',
        sub('What you are on track for'),
        kv('Current savings', inr(sav)),
        kv('Monthly investment', inr(mo)),
        kv('Projected corpus at ' + retire, inr(corpus)),
        kv('Surplus / gap', (gap >= 0 ? '+' : '') + inr(gap)),
        kv('Readiness', pct(clamp(safeDiv(corpus, corpusNeed), 0, 2)) + '  ' + bar(clamp(safeDiv(corpus, corpusNeed), 0, 1))),
        kv('Extra monthly to close the gap', gap >= 0 ? inr(0) : inr(extra, 0)),
        kv('Delay retirement by 3 years', 'corpus ' + inr(sav * Math.pow(1 + rm, (n + 3) * 12) + (rm > 0 ? mo * ((Math.pow(1 + rm, (n + 3) * 12) - 1) / rm) * (1 + rm) : mo * (n + 3) * 12))),
        '',
        sub('Progress against the target'),
        row(['Age', 'Projected', 'Target path'], [-5, 16, 18]),
        ...rowData,
        '',
        gap >= 0 ? 'You are ahead of the target; consider whether the assumptions on inflation and returns are cautious enough.' : 'Closing the gap needs about ' + inr(extra, 0) + ' more each month, or a mix of a longer working life and lower retirement spending.',
        'The corpus is sized so that inflation-proofed withdrawals last ' + rYears + ' years.'
      ].join('\n');
    }
  });

  add({
    id: 'rmd-calculator',
    name: 'RMD Calculator',
    group: 'Investment Calculators',
    desc: 'Calculate the required minimum distribution from a retirement account and project it forward.',
    fields: [
      F('age', 'Age at year end', 75),
      F('balance', 'Account balance on 31 December ($)', 500000),
      F('ret', 'Assumed annual return (%)', 6)
    ],
    run(v) {
      const age = clamp(Math.round(num(v.age, 75)), 40, 115);
      const bal = Math.max(0, num(v.balance, 500000));
      const ret = num(v.ret, 6) / 100;
      const table = {
        72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22.0, 79: 21.1,
        80: 20.2, 81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16.0, 86: 15.2, 87: 14.4,
        88: 13.7, 89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9,
        96: 8.4, 97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4, 101: 6.0, 102: 5.6, 103: 5.2,
        104: 4.9, 105: 4.6, 106: 4.3, 107: 4.1, 108: 3.9, 109: 3.7, 110: 3.5, 111: 3.4,
        112: 3.3, 113: 3.1, 114: 3.0, 115: 2.9
      };
      const div = (a) => table[clamp(a, 72, 115)] || 2.9;
      const out = [
        head('Required Minimum Distribution'),
        kv('Age at year end', age),
        kv('Balance on 31 December', usd(bal)),
        kv('Distribution period (UL table)', nf(div(age), 1) + ' years')
      ];
      if (age < 73) {
        out.push('', 'RMDs begin at age 73 under current rules, so no withdrawal is required yet for age ' + age + '.');
        out.push(kv('RMD at 73 on the grown balance ' + usd(bal * Math.pow(1 + ret, 73 - age)), usd(bal * Math.pow(1 + ret, 73 - age) / div(73))));
      } else {
        const rmd = bal / div(age);
        out.push('', kv('Required minimum distribution', usd(rmd)));
        out.push(kv('Share of balance withdrawn', pct(safeDiv(rmd, bal))));
        out.push(kv('Monthly equivalent', usd(rmd / 12)));
        out.push(kv('Penalty for missing it (25%)', usd(rmd * 0.25)));
      }
      out.push('', sub('Projection over the next 10 years'));
      out.push(row(['Age', 'Balance', 'Divisor', 'RMD'], [-4, 15, 9, 14]));
      let b = bal;
      for (let a = age; a < age + 10 && a <= 115; a++) {
        const rmd = a >= 73 ? b / div(a) : 0;
        out.push(row([String(a), money(b), nf(div(a), 1), a >= 73 ? money(rmd) : 'not yet'], [-4, 15, 9, 14]));
        b = (b - rmd) * (1 + ret);
      }
      out.push('', sub('Divisor reference'));
      out.push(row(['Age', 'Divisor', 'Age', 'Divisor'], [-4, 9, 6, 9]));
      for (let a = 73; a <= 95; a += 2) {
        out.push(row([String(a), nf(div(a), 1), String(a + 1), nf(div(a + 1), 1)], [-4, 9, 6, 9]));
      }
      out.push('', 'RMD = prior 31 December balance / Uniform Lifetime Table divisor. Withdrawals are taxed as ordinary income, and the first one is due by 1 April of the year after you turn 73.');
      return out.join('\n');
    }
  });

  add({
    id: 'roth-ira-calculator',
    name: 'Roth IRA Calculator',
    group: 'Investment Calculators',
    desc: 'Grow Roth IRA contributions tax free and compare the result with a taxable account.',
    fields: [
      F('contribution', 'Annual contribution ($)', 7000),
      F('balance', 'Current balance ($)', 20000),
      F('age', 'Current age', 35),
      F('retire', 'Retirement age', 65),
      F('ret', 'Annual return (%)', 8),
      F('tax', 'Tax rate now and later (%)', 24)
    ],
    run(v) {
      const contrib = Math.max(0, num(v.contribution, 7000));
      const start = Math.max(0, num(v.balance, 20000));
      const age = clamp(num(v.age, 35), 18, 80);
      const retire = clamp(num(v.retire, 65), age + 1, 95);
      const r = num(v.ret, 8) / 100;
      const tax = clamp(num(v.tax, 24), 0, 60) / 100;
      const years = retire - age;
      const limit = 7000;
      const over = Math.max(0, contrib - limit);
      const eff = Math.min(contrib, limit);
      let bal = start, contribTotal = 0;
      const rows = [];
      for (let y = 1; y <= years; y++) {
        bal = (bal + eff) * (1 + r);
        contribTotal += eff;
        if (y % Math.max(1, Math.round(years / 10)) === 0 || y === years) {
          rows.push(row([String(age + y), money(eff * y), money(bal - start - contribTotal), money(bal)], [-5, 13, 14, 15]));
        }
      }
      const growth = bal - start - contribTotal;
      const taxableBal = start * (1 - tax) * Math.pow(1 + r * (1 - 0.15), years) + eff * (1 - tax) * ((Math.pow(1 + r * (1 - 0.15), years) - 1) / (r * (1 - 0.15) || 1));
      const taxFree = bal;
      const afterTaxTaxable = taxableBal - Math.max(0, taxableBal - start - contribTotal) * 0.15;
      return [
        head('Roth IRA Projection'),
        kv('Annual contribution', usd(contrib) + (over > 0 ? '  (only ' + usd(limit) + ' counts toward the limit)' : '')),
        kv('Current balance', usd(start)),
        kv('Age now / retirement', age + ' / ' + retire),
        kv('Years of growth', years),
        kv('Annual return', pct(r)),
        kv('Tax rate assumed', pct(tax)),
        '',
        kv('Balance at ' + retire, usd(bal)),
        kv('Total contributions', usd(start + contribTotal)),
        kv('Tax-free growth', usd(growth)),
        kv('After-tax value', usd(taxFree) + '  (withdrawals are tax free)'),
        kv('Tax saved on the growth', usd(growth * tax)),
        '',
        sub('Roth versus taxable investing'),
        kv('Taxable account value', usd(taxableBal)),
        kv('Taxable after capital gains', usd(afterTaxTaxable)),
        kv('Roth advantage', usd(bal - afterTaxTaxable)),
        kv('Traditional IRA, taxed on withdrawal', usd(bal * (1 - tax))),
        '',
        sub('Balance build-up'),
        row(['Age', 'Contributed', 'Growth', 'Balance'], [-5, 13, 14, 15]),
        ...rows,
        '',
        kv('Value in 10 years', usd(start * Math.pow(1 + r, 10) + eff * ((Math.pow(1 + r, 10) - 1) / r))),
        kv('Value in 20 years', usd(start * Math.pow(1 + r, 20) + eff * ((Math.pow(1 + r, 20) - 1) / r))),
        '',
        'Roth contributions can be withdrawn at any time without tax or penalty; the growth must wait until age 59 1/2 and five tax years to come out tax free.',
        'A Roth wins when your tax rate in retirement is higher than now, and it never forces a minimum distribution.'
      ].join('\n');
    }
  });
})();
