(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------- numeric safety ---------- */
  const isFin = (x) => typeof x === 'number' && isFinite(x);
  const z = (x) => (isFin(Number(x)) ? Number(x) : 0);
  const grp = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const money = (x, sym, d) => {
    const s = sym === undefined ? '$' : sym;
    const dd = clamp(d === undefined ? 2 : d, 0, 6);
    const n = z(x);
    const p = Math.abs(n).toFixed(dd).split('.');
    return (n < 0 ? '-' : '') + s + grp(p[0]) + (p[1] ? '.' + p[1] : '');
  };
  const usd = (x, d) => money(x, '$', d === undefined ? 2 : d);
  const inr = (x, d) => money(x, '\u20b9', d === undefined ? 0 : d);
  const gbp = (x, d) => money(x, '\u00a3', d === undefined ? 2 : d);
  const cad = (x, d) => money(x, 'C$', d === undefined ? 2 : d);
  const aud = (x, d) => money(x, 'A$', d === undefined ? 2 : d);
  const eur = (x, d) => money(x, '\u20ac', d === undefined ? 2 : d);
  const nf = (x, d) => money(x, '', d === undefined ? 2 : d);
  const pct = (x, d) => nf(x, d === undefined ? 2 : d) + '%';
  const mult = (x, d) => nf(x, d === undefined ? 2 : d) + 'x';
  const hd = (t) => String(t) + '\n' + '='.repeat(clamp(String(t).length, 14, 58));
  const sub = (t) => '\n' + String(t) + '\n' + '-'.repeat(clamp(String(t).length + 2, 14, 58));
  const kv = (k, val, w) => String(k).padEnd(w === undefined ? 34 : w, ' ') + ' : ' + val;
  const tbl = (cols, widths, rows) => {
    const line = (r) => r.map((c, i) => (i === 0 ? String(c).padEnd(widths[i]) : String(c).padStart(widths[i]))).join('  ');
    return [line(cols), line(widths.map((w) => '-'.repeat(w))), ...rows.map(line)].join('\n');
  };
  const sgn = (x) => (z(x) > 0 ? '+' : '');
  const less = (x, f) => (z(x) > 0.004 ? '-' : '') + f(Math.abs(z(x)));
  const tail = (s) => s.replace(/[,\s]+$/, '');

  /* ---------- compound / annuity primitives ---------- */
  const fvif = (r, n) => Math.pow(1 + z(r), clamp(n, 0, 1200));
  const pvif = (r, n) => 1 / fvif(r, n);
  const fvifa = (r, n) => {
    const rr = z(r), nn = clamp(n, 0, 1200);
    if (Math.abs(rr) < 1e-12) return nn;
    return (Math.pow(1 + rr, nn) - 1) / rr;
  };
  const pvifa = (r, n) => {
    const rr = z(r), nn = clamp(n, 0, 1200);
    if (Math.abs(rr) < 1e-12) return nn;
    return (1 - Math.pow(1 + rr, -nn)) / rr;
  };
  const FREQ = { annual: 1, semiannual: 2, quarterly: 4, monthly: 12, weekly: 52, daily: 365, continuous: 365 };
  const FREQ_OPTS = [
    { v: 'annual', l: 'Annual' },
    { v: 'semiannual', l: 'Semi-annual' },
    { v: 'quarterly', l: 'Quarterly' },
    { v: 'monthly', l: 'Monthly' },
    { v: 'weekly', l: 'Weekly' },
    { v: 'daily', l: 'Daily' },
    { v: 'continuous', l: 'Continuous' }
  ];
  const FNAME = { annual: 'Annual', semiannual: 'Semi-annual', quarterly: 'Quarterly', monthly: 'Monthly', weekly: 'Weekly', daily: 'Daily', continuous: 'Continuous' };
  const flabel = (f) => FNAME[f] || FNAME.monthly;
  const step = (rate, m, cont) => {
    if (cont) return Math.exp(z(rate)) - 1;
    const k = Math.max(1, z(m));
    return Math.pow(1 + z(rate) / k, k) - 1;
  };

  /* ---------- normal distribution for option math ---------- */
  const erf = (x) => {
    const s = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
    return s * (1 - poly * Math.exp(-ax * ax));
  };
  const ncdf = (x) => 0.5 * (1 + erf(z(x) / Math.SQRT2));
  const npdf = (x) => Math.exp(-0.5 * z(x) * z(x)) / Math.sqrt(2 * Math.PI);

  /* ---------- field builders ---------- */
  const F = (k, l, v) => ({ k, l, t: 'number', v });
  const T = (k, l, v) => ({ k, l, t: 'text', v });
  const TA = (k, l, v) => ({ k, l, t: 'textarea', v });
  const S = (k, l, v, o) => ({ k, l, t: 'select', v, opts: o, o });

  const US_FILING = [
    { v: 'single', l: 'Single' },
    { v: 'married', l: 'Married filing jointly' },
    { v: 'hoh', l: 'Head of household' }
  ];

  /* 2026-modelled US federal brackets: [rate, width] */
  const BRACKETS = {
    single: [[0.10, 12200], [0.12, 37400], [0.22, 56100], [0.24, 96200], [0.32, 54500], [0.35, 384000], [0.37, 0]],
    married: [[0.10, 24400], [0.12, 74800], [0.22, 112200], [0.24, 192400], [0.32, 109000], [0.35, 384000], [0.37, 0]],
    hoh: [[0.10, 17400], [0.12, 55800], [0.22, 56950], [0.24, 96250], [0.32, 54500], [0.35, 384000], [0.37, 0]]
  };
  const STD_DED = { single: 16100, married: 32200, hoh: 24150 };
  const bracketTax = (taxable, status) => {
    const rows = [];
    const list = BRACKETS[status] || BRACKETS.single;
    let left = Math.max(0, z(taxable)), total = 0, floor = 0;
    list.forEach((b, i) => {
      if (left <= 0) return;
      const width = b[1] > 0 ? b[1] : left;
      const amt = Math.min(left, width);
      const tax = amt * b[0];
      rows.push({ rate: b[0], from: floor, to: floor + amt, amt, tax });
      total += tax;
      left -= amt;
      floor += width;
    });
    return { rows, total, marginal: rows.length ? rows[rows.length - 1].rate : 0 };
  };

  /* ============ 1. Gratuity ============ */
  add({
    id: 'gratuity-calculator',
    name: 'Gratuity Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Estimate an Indian gratuity payout with the 15/26 rule, service rounding, the statutory ceiling and the tax-exempt split.',
    fields: [
      F('salary', 'Last drawn Basic + DA (per month)', 45000),
      F('years', 'Continuous service (years)', 8.6),
      S('covered', 'Covered by Payment of Gratuity Act', 'yes', [
        { v: 'yes', l: 'Yes - 15/26 formula' },
        { v: 'no', l: 'No - half month per year' }
      ]),
      F('taxrate', 'Your marginal tax rate (%)', 30)
    ],
    run(v) {
      const sal = Math.max(0, num(v.salary, 45000));
      const yrs = clamp(num(v.years, 8.6), 0, 60);
      const covered = v.covered !== 'no';
      const trate = clamp(num(v.taxrate, 30), 0, 45);
      if (sal <= 0) return 'Enter last drawn Basic + DA above zero to estimate gratuity.';
      if (yrs <= 0) return 'Enter the years of continuous service (at least 5 to qualify in most cases).';
      const whole = Math.floor(yrs);
      const frac = yrs - whole;
      const rounded = covered ? whole + (frac >= 0.5 ? 1 : 0) : yrs;
      const perYear = covered ? sal * 15 / 26 : sal / 2;
      const raw = perYear * (covered ? rounded : rounded);
      const cap = 2000000;
      const capped = Math.min(raw, cap);
      const exempt = Math.min(capped, cap);
      const taxable = Math.max(0, capped - exempt);
      const tax = taxable * trate / 100;
      const rows = [5, 10, 15, 20, 25].map((n) =>
        [n + ' yrs', inr(perYear * n), inr(Math.min(perYear * n, cap))]
      );
      const out = [
        hd('Gratuity Estimate'),
        kv('Monthly Basic + DA', inr(sal)),
        kv('Annual Basic + DA', inr(sal * 12)),
        kv('Service entered', nf(yrs, 1) + ' years'),
        kv('Service used in formula', (covered ? rounded + ' years (6+ months rounds up)' : nf(yrs, 2) + ' years')),
        kv('Formula', covered ? '15/26 x monthly salary x years' : '1/2 x monthly salary x years'),
        kv('Accrual per completed year', inr(perYear)),
        '',
        sub('Payout'),
        kv('Gratuity earned', inr(raw)),
        kv('Statutory ceiling', inr(cap)),
        kv('Amount payable', inr(capped)),
        kv('Tax-exempt portion', inr(exempt)),
        kv('Taxable portion', inr(taxable)),
        kv('Tax at ' + pct(trate, 0), inr(tax)),
        kv('Net in hand', inr(capped - tax)),
        '',
        sub('Service-length reference'),
        tbl(['Service', 'Formula value', 'After ceiling'], [9, 15, 15], rows),
        '',
        covered
          ? (frac >= 0.5
              ? 'Rounding matters: ' + nf(frac, 2) + ' years past ' + whole + ' counts as a full year, so the payout uses ' + rounded + ' years and the next full year adds ' + inr(perYear) + '.'
              : 'Rounding matters: only ' + nf(frac, 2) + ' years past ' + whole + ' counts as part of a year; another ' + nf(0.5 - frac, 2) + ' years would round up and add ' + inr(perYear) + '.')
          : 'Employees outside the Act usually get half a month of salary per year with no 15/26 loading and no statutory ceiling.',
        'Gratuity is taxed as salary income above the exemption limit; relief under Section 89 may apply for long service.'
      ];
      return tail(out.join('\n'));
    }
  });

  /* ============ 2. Gross-up ============ */
  add({
    id: 'gross-up-calculator',
    name: 'Gross-Up Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Find the gross pay needed to deliver a target net amount with a combined rate plus fixed deductions.',
    fields: [
      F('net', 'Target net pay ($)', 6500),
      F('rate', 'Combined tax and deduction rate (%)', 28.5),
      F('fixed', 'Fixed deductions per period ($)', 250),
      S('period', 'Period', 'monthly', [
        { v: 'weekly', l: 'Weekly' },
        { v: 'biweekly', l: 'Bi-weekly' },
        { v: 'semimonthly', l: 'Semi-monthly' },
        { v: 'monthly', l: 'Monthly' },
        { v: 'annual', l: 'Annual' }
      ])
    ],
    run(v) {
      const net = Math.max(0, num(v.net, 6500));
      const rate = clamp(num(v.rate, 28.5), 0, 99);
      const fixed = Math.max(0, num(v.fixed, 250));
      const r = rate / 100;
      const per = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12, annual: 1 }[v.period] || 12;
      if (net <= 0) return 'Enter the net amount you want the employee to receive.';
      const gross = (net + fixed) / Math.max(0.01, 1 - r);
      const tax = gross * r;
      const check = gross - tax - fixed;
      const cost = gross - net;
      const annualGross = gross * per;
      const out = [
        hd('Gross-Up Result'),
        kv('Target net', usd(net)),
        kv('Combined rate', pct(rate)),
        kv('Fixed deductions', usd(fixed)),
        '',
        kv('Required gross pay', usd(gross)),
        kv('Tax withheld at ' + pct(rate), usd(tax)),
        kv('Fixed deductions', usd(fixed)),
        kv('Net delivered (check)', usd(check)),
        kv('Gross-up cost above net', usd(cost)),
        kv('Gross-up ratio', mult(safeDiv(gross, net, 0))),
        '',
        sub('Annualised view'),
        kv('Gross per year', usd(annualGross)),
        kv('Net per year', usd(net * per)),
        kv('Withholding per year', usd(tax * per)),
        '',
        sub('Gross needed for other net targets'),
        tbl(['Net target', 'Gross needed', 'Withholding'], [12, 14, 14],
          [0.8, 1, 1.25].map((f) => [usd(net * f), usd((net * f + fixed) / Math.max(0.01, 1 - r)), usd(((net * f + fixed) / Math.max(0.01, 1 - r)) * r)]))
      ];
      if (r >= 0.95) out.push('', 'A rate this high makes gross-up explosive: every 1% more withheld adds about ' + pct(1 / Math.max(0.01, 1 - r)) + ' to required gross.');
      out.push('', 'Gross-up = (net + fixed deductions) / (1 - combined rate). Confirm the rate with payroll so the calculated gross matches actual withholding.');
      return out.join('\n');
    }
  });

  /* ============ 3. GST ============ */
  add({
    id: 'gst-calculator',
    name: 'GST Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Add or remove Indian GST at 5%, 12%, 18%, 28% or 40% with the CGST/SGST and IGST split.',
    fields: [
      F('amount', 'Amount (INR)', 25000),
      S('rate', 'GST rate', '18', ['0.25', '3', '5', '12', '18', '28', '40']),
      S('mode', 'Amount is', 'exclusive', [
        { v: 'exclusive', l: 'Before GST (add it)' },
        { v: 'inclusive', l: 'GST-inclusive (extract it)' }
      ]),
      S('supply', 'Supply type', 'intra', [
        { v: 'intra', l: 'Intra-state (CGST + SGST)' },
        { v: 'inter', l: 'Inter-state (IGST)' }
      ])
    ],
    run(v) {
      const amt = Math.max(0, num(v.amount, 25000));
      const rate = clamp(num(v.rate, 18), 0, 100);
      const r = rate / 100;
      if (amt <= 0) return 'Enter an amount above zero to calculate GST.';
      const inclusive = v.mode === 'inclusive';
      const base = inclusive ? amt / (1 + r) : amt;
      const gst = inclusive ? amt - base : amt * r;
      const total = base + gst;
      const half = gst / 2;
      const rows = ['0.25', '3', '5', '12', '18', '28', '40'].map((s) => {
        const rr = num(s, 0) / 100;
        const b = inclusive ? amt / (1 + rr) : amt;
        const g = inclusive ? amt - b : amt * rr;
        return [s + '%', inr(b), inr(g), inr(b + g)];
      });
      const out = [
        hd('GST Calculation'),
        kv('Amount entered', inr(amt)),
        kv('Treatment', inclusive ? 'GST-inclusive: tax extracted' : 'GST-exclusive: tax added'),
        kv('GST rate', pct(rate, rate % 1 === 0 ? 0 : 2)),
        kv('Taxable value', inr(base)),
        kv('GST amount', inr(gst)),
        '',
        sub(v.supply === 'inter' ? 'Inter-state split' : 'Intra-state split'),
        v.supply === 'inter'
          ? kv('IGST @ ' + pct(rate, rate % 1 === 0 ? 0 : 2), inr(gst))
          : [
              kv('CGST @ ' + pct(rate / 2), inr(half)),
              kv('SGST @ ' + pct(rate / 2), inr(half))
            ].join('\n'),
        '',
        kv('Invoice total', inr(total)),
        kv('Effective tax on base', pct(safeDiv(gst, base, 0) * 100)),
        kv('Tax as share of invoice', pct(safeDiv(gst, total, 0) * 100)),
        '',
        sub('Same amount across slabs'),
        tbl(['Rate', inclusive ? 'Base' : 'Base', 'GST', 'Total'], [7, 13, 13, 14], rows),
        '',
        'Reverse charge from an inclusive total: base = total / (1 + rate). Keep CGST and SGST equal, or charge the full amount as IGST for inter-state supply.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 4. Freelancer hourly rate ============ */
  add({
    id: 'hourly-rate-calculator-freelancer',
    name: 'Hourly Rate Calculator (Freelancer)',
    group: 'Salary And Tax Calculators',
    desc: 'Back into a client hourly rate from take-home income, tax, expenses, billable hours and a profit buffer.',
    fields: [
      F('income', 'Target annual take-home', 600000),
      F('tax', 'Tax and compliance rate (%)', 22),
      F('expenses', 'Annual business expenses', 120000),
      F('hours', 'Billable hours per week', 25),
      F('weeksoff', 'Weeks off per year', 6),
      F('buffer', 'Profit buffer (%)', 15),
      F('ratecur', 'Currency symbol', '₹')
    ],
    run(v) {
      const target = Math.max(0, num(v.income, 600000));
      const taxr = clamp(num(v.tax, 22), 0, 70) / 100;
      const exp = Math.max(0, num(v.expenses, 120000));
      const hw = clamp(num(v.hours, 25), 1, 80);
      const off = clamp(num(v.weeksoff, 6), 0, 40);
      const buf = clamp(num(v.buffer, 15), 0, 100) / 100;
      const sym = String(v.ratecur || '₹').slice(0, 3);
      const mny = (x) => money(x, sym, 0);
      if (target <= 0) return 'Enter the take-home income you need from freelancing.';
      const weeks = Math.max(1, 52 - off);
      const hours = hw * weeks;
      const pretax = target / Math.max(0.01, 1 - taxr);
      const revenue = (pretax + exp) * (1 + buf);
      const rate = revenue / hours;
      const monthly = revenue / 12;
      const breakeven = (pretax + exp) / hours;
      const out = [
        hd('Freelance Rate Build-Up'),
        kv('Target take-home', mny(target)),
        kv('Gross needed before tax', mny(pretax)),
        kv('Business expenses', mny(exp)),
        kv('Profit buffer', pct(buf * 100, 0)),
        kv('Revenue required', mny(revenue)),
        kv('Working weeks', nf(weeks, 0) + ' of 52'),
        kv('Billable hours per year', nf(hours, 0)),
        '',
        kv('Client hourly rate', mny(rate)),
        kv('Break-even hourly rate', mny(breakeven)),
        kv('Monthly revenue target', mny(monthly)),
        kv('Effective take-home per hour', mny(safeDiv(target, hours, 0))),
        '',
        sub('Rate at other billable loads'),
        tbl(['Hrs/week', 'Yearly hours', 'Rate needed'], [10, 14, 14],
          [15, 20, 25, 30, 40].map((h) => [nf(h, 0), nf(h * weeks, 0), mny(revenue / (h * weeks))])),
        '',
        sub('If you bill 10% less'),
        kv('Rate needed', mny(rate / 0.9)),
        kv('Extra per hour', mny(rate / 0.9 - rate)),
        '',
        'Only billable hours earn: quotes, admin, invoicing and sales time come out of the non-billable remainder, so keep the load assumption honest.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 5. HRA exemption ============ */
  add({
    id: 'hra-exemption-calculator',
    name: 'HRA Exemption Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Compare the three HRA limits for a year and find the exempt and taxable portions.',
    fields: [
      F('basic', 'Annual basic salary', 600000),
      F('da', 'Annual DA included in salary', 60000),
      F('hra', 'Annual HRA received', 240000),
      F('rent', 'Annual rent paid', 300000),
      S('city', 'City type', 'metro', [
        { v: 'metro', l: 'Metro - Delhi, Mumbai, Kolkata, Chennai (50%)' },
        { v: 'nonmetro', l: 'Other city (40%)' }
      ])
    ],
    run(v) {
      const basic = Math.max(0, num(v.basic, 600000));
      const da = Math.max(0, num(v.da, 60000));
      const hra = Math.max(0, num(v.hra, 240000));
      const rent = Math.max(0, num(v.rent, 300000));
      const metro = v.city !== 'nonmetro';
      const salary = basic + da;
      if (salary <= 0) return 'Enter annual basic salary (with DA if it counts) above zero.';
      if (rent <= 0) return 'No rent paid means no HRA exemption is available.';
      const a = hra;
      const b = Math.max(0, rent - 0.1 * salary);
      const c = salary * (metro ? 0.5 : 0.4);
      const exemptRaw = Math.min(a, b, c);
      const exempt = Math.max(0, Math.min(exemptRaw, hra));
      const taxable = Math.max(0, hra - exempt);
      const binding = exemptRaw === a ? 'HRA actually received' : exemptRaw === b ? 'Rent paid minus 10% of salary' : (metro ? '50%' : '40%') + ' of salary';
      const out = [
        hd('HRA Exemption'),
        kv('Basic salary', inr(basic)),
        kv('DA counted', inr(da)),
        kv('Salary for HRA', inr(salary)),
        kv('HRA received', inr(hra)),
        kv('Rent paid', inr(rent)),
        kv('City', metro ? 'Metro (50% limit)' : 'Non-metro (40% limit)'),
        '',
        sub('The three limits'),
        tbl(['Limit', 'Basis', 'Amount'], [26, 16, 14], [
          ['1. HRA received', 'Actual', inr(a)],
          ['2. Rent less 10% of salary', '10% = ' + inr(0.1 * salary), inr(b)],
          ['3. ' + (metro ? '50%' : '40%') + ' of salary', 'Statutory %', inr(c)]
        ]),
        kv('Exempt (lowest limit)', inr(exempt)),
        kv('Binding limit', binding),
        kv('Taxable HRA', inr(taxable)),
        kv('Rent as % of salary', pct(safeDiv(rent, salary, 0) * 100)),
        '',
        sub('Tax effect'),
        kv('Tax saved at 30% slab', inr(exempt * 0.3)),
        kv('Tax saved at 20% slab', inr(exempt * 0.2)),
        kv('Monthly exemption', inr(exempt / 12)),
        '',
        rent > 100000
          ? 'Landlord PAN is required when annual rent exceeds ' + inr(100000) + '; keep rent receipts for the whole year.'
          : 'Keep rent receipts; landlord PAN is required once annual rent crosses ' + inr(100000) + '.',
        'Only the salary components that count for HRA (basic plus DA forming part of retirement benefits) go into the limit calculation.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 6. HST ============ */
  add({
    id: 'hst-calculator',
    name: 'HST Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Add or remove Canadian GST/HST/PST/QST by province and see each tax component separately.',
    fields: [
      S('province', 'Province', 'ON', [
        { v: 'ON', l: 'Ontario - 13% HST' },
        { v: 'NB', l: 'New Brunswick - 15% HST' },
        { v: 'NL', l: 'Newfoundland and Labrador - 15% HST' },
        { v: 'NS', l: 'Nova Scotia - 15% HST' },
        { v: 'PE', l: 'Prince Edward Island - 15% HST' },
        { v: 'QC', l: 'Quebec - 5% GST + 9.975% QST' },
        { v: 'BC', l: 'British Columbia - 5% GST + 7% PST' },
        { v: 'SK', l: 'Saskatchewan - 5% GST + 6% PST' },
        { v: 'MB', l: 'Manitoba - 5% GST + 7% RST' },
        { v: 'AB', l: 'Alberta - 5% GST only' },
        { v: 'YT', l: 'Yukon - 5% GST only' },
        { v: 'NT', l: 'Northwest Territories - 5% GST only' },
        { v: 'NU', l: 'Nunavut - 5% GST only' }
      ]),
      F('amount', 'Amount (CAD)', 1500),
      S('mode', 'Amount is', 'exclusive', [
        { v: 'exclusive', l: 'Before tax' },
        { v: 'inclusive', l: 'Tax included' }
      ])
    ],
    run(v) {
      const prov = v.province || 'ON';
      const amt = Math.max(0, num(v.amount, 1500));
      const table = {
        ON: { gst: 5, pst: 8, hst: true, pname: 'HST' },
        NB: { gst: 5, pst: 10, hst: true, pname: 'HST' },
        NL: { gst: 5, pst: 10, hst: true, pname: 'HST' },
        NS: { gst: 5, pst: 10, hst: true, pname: 'HST' },
        PE: { gst: 5, pst: 10, hst: true, pname: 'HST' },
        QC: { gst: 5, pst: 9.975, hst: false, pname: 'QST' },
        BC: { gst: 5, pst: 7, hst: false, pname: 'PST' },
        SK: { gst: 5, pst: 6, hst: false, pname: 'PST' },
        MB: { gst: 5, pst: 7, hst: false, pname: 'RST' },
        AB: { gst: 5, pst: 0, hst: false, pname: 'PST' },
        YT: { gst: 5, pst: 0, hst: false, pname: 'PST' },
        NT: { gst: 5, pst: 0, hst: false, pname: 'PST' },
        NU: { gst: 5, pst: 0, hst: false, pname: 'PST' }
      };
      const t = table[prov] || table.ON;
      const totalRate = t.gst + t.pst;
      if (amt <= 0) return 'Enter an amount above zero to add or remove Canadian sales tax.';
      const inclusive = v.mode === 'inclusive';
      const base = inclusive ? amt / (1 + totalRate / 100) : amt;
      const tax = inclusive ? amt - base : amt * totalRate / 100;
      const gstAmt = base * t.gst / 100;
      const pstAmt = base * t.pst / 100;
      const out = [
        hd('GST / HST Calculation - ' + prov),
        kv('Amount entered', cad(amt)),
        kv('Treatment', inclusive ? 'Tax included: extracted' : 'Tax added on top'),
        kv('Combined rate', pct(totalRate, totalRate % 1 === 0 ? 0 : 3)),
        '',
        sub('Components'),
        kv('Taxable base', cad(base)),
        kv((t.hst ? 'Federal portion' : 'GST') + ' @ ' + pct(t.gst, 0), cad(gstAmt)),
        t.hst ? kv('Provincial portion @ ' + pct(t.pst, t.pst % 1 === 0 ? 0 : 3), cad(pstAmt)) : kv(t.pname + ' @ ' + pct(t.pst, t.pst % 1 === 0 ? 0 : 3), cad(pstAmt)),
        t.hst
          ? kv('Total ' + t.pname + ' @ ' + pct(totalRate, totalRate % 1 === 0 ? 0 : 3), cad(tax))
          : kv('Total tax', cad(tax)),
        '',
        kv('Invoice total', cad(base + tax)),
        kv('Tax share of total', pct(safeDiv(tax, base + tax, 0) * 100)),
        '',
        sub('Quick reference on a ' + cad(1000, 0) + ' bill'),
        tbl(['Amount', 'Base', 'Tax', 'Total'], [12, 12, 12, 12],
          [[cad(1000), cad(inclusive ? 1000 / (1 + totalRate / 100) : 1000), cad((inclusive ? 1000 / (1 + totalRate / 100) : 1000) * totalRate / 100), cad(1000 + (inclusive ? 0 : 1000 * totalRate / 100))]]),
        '',
        t.hst
          ? 'In ' + prov + ' the federal and provincial parts are blended into one ' + t.pname + ' rate, so a single line is correct on the invoice.'
          : 'In ' + prov + ' GST and ' + t.pname + ' are separate taxes with separate lines; ' + (prov === 'QC' ? 'QST is calculated on the pre-GST price.' : 'PST/RST rules on exemptions and registration differ from GST.'),
        'Zero-rated and exempt supplies (basic groceries, some health items) are billed at 0% and should not carry these rates.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 7. Income tax (US) ============ */
  add({
    id: 'income-tax-calculator',
    name: 'Income Tax Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Model US federal income tax, FICA and state tax from gross income, filing status and pretax deductions.',
    fields: [
      F('income', 'Gross annual income ($)', 95000),
      S('filing', 'Filing status', 'single', US_FILING),
      F('pretax', 'Pretax deductions - 401k, HSA ($)', 8000),
      F('state', 'State income tax rate (%)', 5),
      F('credits', 'Tax credits ($)', 0)
    ],
    run(v) {
      const gross = Math.max(0, num(v.income, 95000));
      const status = BRACKETS[v.filing] ? v.filing : 'single';
      const pretax = clamp(num(v.pretax, 8000), 0, gross);
      const stateRate = clamp(num(v.state, 5), 0, 20);
      const credits = Math.max(0, num(v.credits, 0));
      if (gross <= 0) return 'Enter gross annual income above zero to model income tax.';
      const agi = Math.max(0, gross - pretax);
      const std = STD_DED[status];
      const taxable = Math.max(0, agi - std);
      const fed = bracketTax(taxable, status);
      const fedAfterCredits = Math.max(0, fed.total - credits);
      const ss = Math.min(agi, 184500) * 0.062;
      const med = agi * 0.0145;
      const fica = ss + med;
      const stateTax = agi * stateRate / 100;
      const totalTax = fedAfterCredits + fica + stateTax;
      const net = gross - pretax - totalTax;
      const bracketRows = fed.rows.map((r) => [pct(r.rate * 100, 0), nf(r.from, 0) + ' - ' + nf(r.to, 0), usd(r.amt, 0), usd(r.tax)]);
      const out = [
        hd('Income Tax Estimate'),
        kv('Gross income', usd(gross)),
        kv('Pretax deductions', less(pretax, usd)),
        kv('Adjusted gross income', usd(agi)),
        kv('Standard deduction', less(std, usd) + ' (' + status + ')'),
        kv('Taxable income', usd(taxable)),
        '',
        sub('Federal brackets used'),
        tbl(['Rate', 'Taxable band', 'Amount taxed', 'Tax'], [6, 19, 13, 12], bracketRows.length ? bracketRows : [['0%', 'no taxable income', usd(0, 0), usd(0)]]),
        kv('Federal tax before credits', usd(fed.total)),
        kv('Credits', less(Math.min(credits, fed.total), usd)),
        kv('Federal tax', usd(fedAfterCredits)),
        kv('Marginal bracket', pct(fed.marginal * 100, 0)),
        '',
        sub('Payroll and state'),
        kv('Social Security 6.2%', usd(ss)),
        kv('Medicare 1.45%', usd(med)),
        kv('State tax at ' + pct(stateRate), usd(stateTax)),
        '',
        sub('Take-home'),
        kv('Total tax and contributions', usd(totalTax)),
        kv('Annual take-home', usd(net)),
        kv('Monthly take-home', usd(net / 12)),
        kv('Effective tax rate on gross', pct(safeDiv(totalTax, gross, 0) * 100)),
        kv('Share of gross kept', pct(safeDiv(net, gross, 0) * 100)),
        '',
        'Model assumptions: ' + usd(std) + ' standard deduction and inflation-adjusted 2026-style federal brackets; Social Security is capped at ' + usd(184500, 0) + ' of wages. State tax is a flat rate you enter, and local taxes, credits and deductions are not modelled.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 8. Paycheck ============ */
  add({
    id: 'paycheck-calculator-take-home-pay',
    name: 'Paycheck Calculator (Take-Home Pay)',
    group: 'Salary And Tax Calculators',
    desc: 'Turn an annual salary into take-home pay per paycheck with federal, FICA, state and deduction lines.',
    fields: [
      F('salary', 'Annual gross salary ($)', 85000),
      S('freq', 'Pay frequency', 'biweekly', [
        { v: 'weekly', l: 'Weekly (52)' },
        { v: 'biweekly', l: 'Bi-weekly (26)' },
        { v: 'semimonthly', l: 'Semi-monthly (24)' },
        { v: 'monthly', l: 'Monthly (12)' }
      ]),
      S('filing', 'Filing status', 'single', US_FILING),
      F('state', 'State income tax rate (%)', 5),
      F('pretax', 'Pretax deduction (% of gross)', 6),
      F('post', 'Post-tax deductions per check ($)', 75)
    ],
    run(v) {
      const salary = Math.max(0, num(v.salary, 85000));
      const status = BRACKETS[v.filing] ? v.filing : 'single';
      const per = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 }[v.freq] || 26;
      const stateRate = clamp(num(v.state, 5), 0, 20);
      const prePct = clamp(num(v.pretax, 6), 0, 60) / 100;
      const post = Math.max(0, num(v.post, 75));
      if (salary <= 0) return 'Enter an annual salary above zero to build the paycheck.';
      const pretaxAnnual = salary * prePct;
      const taxableWages = Math.max(0, salary - pretaxAnnual);
      const fed = bracketTax(Math.max(0, taxableWages - STD_DED[status]), status);
      const fica = Math.min(taxableWages, 184500) * 0.062 + taxableWages * 0.0145;
      const stateTax = taxableWages * stateRate / 100;
      const grossPer = salary / per;
      const fedPer = fed.total / per;
      const ficaPer = fica / per;
      const statePer = stateTax / per;
      const prePer = pretaxAnnual / per;
      const netPer = grossPer - prePer - fedPer - ficaPer - statePer - post;
      const rows = [52, 26, 24, 12].map((n) => [nf(n, 0) + ' checks', usd(salary / n), usd(fed.total / n), usd((salary - (fed.total + fica + stateTax) - pretaxAnnual - post * n) / n)]);
      const out = [
        hd('Take-Home Pay'),
        kv('Annual gross', usd(salary)),
        kv('Pay frequency', nf(per, 0) + ' checks a year'),
        kv('Gross per check', usd(grossPer)),
        '',
        sub('Per-check deductions'),
        kv('Pretax deduction (' + pct(prePct * 100, 1) + ')', less(prePer, usd)),
        kv('Federal income tax', less(fedPer, usd)),
        kv('Social Security 6.2%', less(Math.min(taxableWages, 184500) * 0.062 / per, usd)),
        kv('Medicare 1.45%', less(taxableWages * 0.0145 / per, usd)),
        kv('State tax at ' + pct(stateRate), less(statePer, usd)),
        kv('Post-tax deductions', less(post, usd)),
        kv('Net per check', usd(netPer)),
        '',
        sub('Annual summary'),
        kv('Total deductions', usd(salary - netPer * per)),
        kv('Annual take-home', usd(netPer * per)),
        kv('Effective tax rate', pct(safeDiv(fed.total + fica + stateTax, salary, 0) * 100)),
        kv('Marginal federal bracket', pct(fed.marginal * 100, 0)),
        '',
        sub('Same salary, other frequencies'),
        tbl(['Frequency', 'Gross', 'Federal tax', 'Net'], [14, 12, 13, 12], rows),
        '',
        'Federal withholding uses annualised brackets and the standard deduction, so a mid-year raise or bonus can move real withholding away from this estimate.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 9. Property tax ============ */
  add({
    id: 'property-tax-calculator',
    name: 'Property Tax Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Convert market value, assessment ratio and mill rate into an annual property tax bill and monthly escrow.',
    fields: [
      F('value', 'Market value ($)', 385000),
      F('ratio', 'Assessment ratio (%)', 85),
      F('mill', 'Mill rate (per $1,000 of assessed value)', 18.5),
      F('exempt', 'Exempt assessed value ($)', 25000),
      F('growth', 'Annual value growth (%)', 3)
    ],
    run(v) {
      const value = Math.max(0, num(v.value, 385000));
      const ratio = clamp(num(v.ratio, 85), 0, 100);
      const mill = clamp(num(v.mill, 18.5), 0, 200);
      const exempt = Math.max(0, num(v.exempt, 25000));
      const growth = clamp(num(v.growth, 3), -10, 20);
      if (value <= 0) return 'Enter a property market value above zero.';
      const assessed = value * ratio / 100;
      const taxable = Math.max(0, assessed - exempt);
      const annual = taxable / 1000 * mill;
      const monthly = annual / 12;
      const effective = safeDiv(annual, value, 0) * 100;
      const rows = [];
      let mv = value;
      let total5 = 0;
      for (let y = 1; y <= 5; y++) {
        mv = mv * (1 + growth / 100);
        const tx = Math.max(0, mv * ratio / 100 - exempt) / 1000 * mill;
        total5 += tx;
        rows.push(['Year ' + y, usd(mv, 0), usd(tx, 0), usd(tx / 12, 0)]);
      }
      const out = [
        hd('Property Tax Estimate'),
        kv('Market value', usd(value)),
        kv('Assessment ratio', pct(ratio, 1)),
        kv('Assessed value', usd(assessed)),
        kv('Less: exemptions', usd(exempt)),
        kv('Taxable assessed value', usd(taxable)),
        kv('Mill rate', nf(mill, 2) + ' per $1,000'),
        '',
        sub('Bill'),
        kv('Annual property tax', usd(annual)),
        kv('Monthly escrow', usd(monthly)),
        kv('Quarterly instalment', usd(annual / 4)),
        kv('Effective rate on market value', pct(effective)),
        kv('Tax per $100,000 of value', usd(effective * 1000)),
        '',
        sub('Five-year projection at ' + pct(growth, 1) + ' value growth'),
        tbl(['Year', 'Market value', 'Annual tax', 'Monthly'], [7, 14, 13, 12], rows),
        '',
        kv('Total tax over 5 years', usd(total5)),
        '',
        'Mill rate of ' + nf(mill, 2) + ' equals ' + pct(mill / 10) + ' of assessed value. Assessment caps, homestead exemptions and special district levies can change the actual bill.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 10. PTO ============ */
  add({
    id: 'pto-calculator',
    name: 'PTO Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Track paid time off accrual, usage, remaining balance and cash value across a year.',
    fields: [
      S('basis', 'Accrual basis', 'period', [
        { v: 'period', l: 'Hours per pay period' },
        { v: 'annual', l: 'Hours per year' },
        { v: 'days', l: 'Days per year' }
      ]),
      F('rate', 'Accrual amount', 6.5),
      F('periods', 'Pay periods per year', 26),
      F('accrued', 'Hours accrued so far this year', 78),
      F('used', 'Hours used this year', 24),
      F('starting', 'Starting balance (hours)', 40),
      F('hourly', 'Hourly pay rate ($)', 32),
      F('cap', 'Balance cap (hours, 0 = none)', 240)
    ],
    run(v) {
      const basis = v.basis || 'period';
      const rate = Math.max(0, num(v.rate, 6.5));
      const periods = clamp(num(v.periods, 26), 1, 60);
      const accrued = Math.max(0, num(v.accrued, 78));
      const used = Math.max(0, num(v.used, 24));
      const starting = Math.max(0, num(v.starting, 40));
      const hourly = Math.max(0, num(v.hourly, 32));
      const cap = Math.max(0, num(v.cap, 240));
      const annual = basis === 'period' ? rate * periods : basis === 'days' ? rate * 8 : rate;
      if (annual <= 0) return 'Enter an accrual amount above zero (hours per period, per year, or days per year).';
      let balance = starting + accrued - used;
      let forfeited = 0;
      if (cap > 0 && balance > cap) { forfeited = balance - cap; balance = cap; }
      const perMonth = annual / 12;
      const days = balance / 8;
      const value = balance * hourly;
      const annualValue = annual * hourly;
      const out = [
        hd('PTO Balance'),
        kv('Accrual basis', basis === 'period' ? nf(rate, 2) + ' hrs x ' + nf(periods, 0) + ' periods' : basis === 'days' ? nf(rate, 1) + ' days a year' : nf(rate, 1) + ' hours a year'),
        kv('Annual accrual', nf(annual, 1) + ' hours (' + nf(annual / 8, 1) + ' days)'),
        kv('Accrual per month', nf(perMonth, 2) + ' hours'),
        kv('Starting balance', nf(starting, 1) + ' hours'),
        kv('Accrued this year', nf(accrued, 1) + ' hours'),
        kv('Used this year', nf(used, 1) + ' hours'),
        '',
        sub('Current position'),
        kv('Available balance', nf(balance, 2) + ' hours (' + nf(days, 2) + ' days)'),
        kv('Balance value at ' + usd(hourly, 2) + '/hr', usd(value)),
        kv('Annual PTO value', usd(annualValue)),
        kv('Annual PTO as work weeks', nf(annual / 40, 2) + ' weeks'),
        cap > 0 ? kv('Accrual cap', nf(cap, 0) + ' hours') : kv('Accrual cap', 'none set'),
        forfeited > 0 ? kv('Hours over cap (at risk)', nf(forfeited, 2) + ' hrs = ' + usd(forfeited * hourly)) : kv('Hours over cap', 'none'),
        '',
        sub('Time to reach balance targets'),
        tbl(['Target (hrs)', 'Hours needed', 'Periods needed'], [13, 14, 15],
          [80, 120, 160, 200].map((t) => [nf(t, 0), nf(Math.max(0, t - balance), 0), nf(safeDiv(Math.max(0, t - balance), basis === 'period' ? rate : annual / periods, 0), 1)])),
        '',
        forfeited > 0
          ? 'You are ' + nf(forfeited, 1) + ' hours above the cap, which is usually forfeited: book ' + usd(forfeited * hourly) + ' of time before the next accrual.'
          : 'With ' + nf(balance / 8, 1) + ' days banked, you can cover a full week off and still keep ' + nf(Math.max(0, balance - 40), 1) + ' hours.',
        'Payout rules vary: many employers pay unused PTO on exit, others forfeit it, and caps may be measured at year end rather than continuously.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 11. Real hourly wage ============ */
  add({
    id: 'real-hourly-wage-calculator',
    name: 'Real Hourly Wage Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Reveal the true hourly wage after unpaid overtime, commute time and the costs of working.',
    fields: [
      F('salary', 'Annual gross salary ($)', 72000),
      F('hours', 'Paid hours per week', 40),
      F('extra', 'Unpaid work hours per week (email, prep)', 5),
      F('commute', 'Commute hours per week (round trip)', 7.5),
      F('weeks', 'Weeks worked per year', 48),
      F('costs', 'Annual work costs - commute, meals, clothes ($)', 5200),
      F('tax', 'Effective tax rate (%)', 24)
    ],
    run(v) {
      const salary = Math.max(0, num(v.salary, 72000));
      const hours = clamp(num(v.hours, 40), 1, 100);
      const extra = clamp(num(v.extra, 5), 0, 60);
      const commute = clamp(num(v.commute, 7.5), 0, 40);
      const weeks = clamp(num(v.weeks, 48), 1, 52);
      const costs = Math.max(0, num(v.costs, 5200));
      const taxRate = clamp(num(v.tax, 24), 0, 60);
      if (salary <= 0) return 'Enter an annual salary above zero.';
      const net = salary * (1 - taxRate / 100) - costs;
      const paidHours = hours * weeks;
      const trueHours = (hours + extra + commute) * weeks;
      const nominal = salary / paidHours;
      const afterTax = salary * (1 - taxRate / 100) / paidHours;
      const real = net / trueHours;
      const lost = nominal - real;
      const out = [
        hd('Real Hourly Wage'),
        kv('Gross salary', usd(salary)),
        kv('Tax at ' + pct(taxRate, 0), less(salary * taxRate / 100, usd)),
        kv('Work costs', less(costs, usd)),
        kv('Net after tax and costs', usd(net)),
        '',
        sub('Hours'),
        kv('Paid hours per year', nf(paidHours, 0)),
        kv('Unpaid work hours', nf(extra * weeks, 0)),
        kv('Commute hours', nf(commute * weeks, 0)),
        kv('True hours per year', nf(trueHours, 0)),
        kv('Extra hours vs paid', nf(trueHours - paidHours, 0) + ' (' + pct(safeDiv(trueHours - paidHours, paidHours, 0) * 100) + ')'),
        '',
        sub('Wage comparison'),
        kv('Nominal hourly wage', usd(nominal)),
        kv('After-tax hourly wage', usd(afterTax)),
        kv('Real hourly wage', usd(real)),
        kv('Gap from nominal', '-' + usd(lost) + ' (' + pct(safeDiv(lost, nominal, 0) * 100) + ')'),
        kv('Real wage as % of nominal', pct(safeDiv(real, nominal, 0) * 100)),
        '',
        sub('What a purchase really costs'),
        tbl(['Item', 'Price', 'Real hours'], [22, 12, 14],
          [[25, 'Lunch out'], [60, 'Night out'], [120, 'Shoes'], [1200, 'Phone'], [6000, 'Vacation']].map((r) => [r[1], usd(r[0], 0), nf(safeDiv(r[0], real, 0), 1) + ' hrs'])),
        '',
        'Cutting the commute by half would add about ' + usd(safeDiv(net, (hours + extra + commute / 2) * weeks, 0) - real) + ' per real hour.',
        'Your real wage is the number to compare against any side work or a job with different hours.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 12. Salary raise ============ */
  add({
    id: 'salary-raise-calculator',
    name: 'Salary Raise Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'See what a raise is worth before and after inflation, per month and per paycheck.',
    fields: [
      F('current', 'Current annual salary ($)', 68000),
      F('raise', 'Raise (%)', 6),
      F('inflation', 'Inflation rate (%)', 3.2),
      F('freq', 'Paychecks per year', 26)
    ],
    run(v) {
      const cur = Math.max(0, num(v.current, 68000));
      const rp = clamp(num(v.raise, 6), -50, 200);
      const inf = clamp(num(v.inflation, 3.2), -10, 30);
      const freq = clamp(Math.round(num(v.freq, 26)), 1, 52);
      if (cur <= 0) return 'Enter a current salary above zero.';
      const newSal = cur * (1 + rp / 100);
      const inc = newSal - cur;
      const realNew = newSal / (1 + inf / 100);
      const realChange = realNew - cur;
      const realPct = safeDiv(realChange, cur, 0) * 100;
      const rows = [1, 2, 3, 4, 5, 6, 8, 10, 15, 20].map((p) => ['+' + p + '%', usd(cur * (1 + p / 100), 0), usd(cur * (1 + p / 100) / freq, 0), usd(cur * p / 100 / 12, 0)]);
      const years = rp > 0 ? Math.log(2) / Math.log(1 + rp / 100) : 0;
      const out = [
        hd('Salary Raise'),
        kv('Current salary', usd(cur)),
        kv('Raise', pct(rp, 2)),
        kv('New salary', usd(newSal)),
        kv('Annual increase', usd(inc)),
        kv('Monthly increase', usd(inc / 12)),
        kv('Per paycheck (' + nf(freq, 0) + '/yr)', usd(inc / freq)),
        '',
        sub('After inflation'),
        kv('Inflation', pct(inf, 1)),
        kv('Real value of new salary', usd(realNew)),
        kv('Real change', (realChange >= 0 ? '+' : '') + usd(realChange)),
        kv('Real raise', pct(realPct, 2)),
        kv('Purchasing power change', pct(safeDiv(realNew, cur, 0) * 100 - 100, 2)),
        realPct < 0 ? kv('Shortfall to keep pace', usd(cur * (1 + inf / 100) - newSal)) : kv('Ahead of inflation by', usd(newSal - cur * (1 + inf / 100))),
        '',
        sub('Raise ladder from current salary'),
        tbl(['Raise', 'New salary', 'Per paycheck', 'Monthly gain'], [8, 13, 14, 13], rows),
        '',
        rp > 0 ? 'At ' + pct(rp, 1) + ' a year the salary doubles in about ' + nf(years, 1) + ' years.' : 'A flat or falling raise in nominal terms loses ground every year inflation runs above zero.',
        'Ask for the raise as a number and a date, then compare the after-tax monthly gain with what the extra responsibility costs you.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 13. Sales tax ============ */
  add({
    id: 'sales-tax-calculator',
    name: 'Sales Tax Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Add or back out state and local sales tax on a purchase, with the combined rate shown clearly.',
    fields: [
      F('amount', 'Amount ($)', 249.99),
      F('state', 'State sales tax rate (%)', 6),
      F('local', 'Local sales tax rate (%)', 1.5),
      S('mode', 'Amount is', 'exclusive', [
        { v: 'exclusive', l: 'Before tax' },
        { v: 'inclusive', l: 'Tax included' }
      ])
    ],
    run(v) {
      const amt = Math.max(0, num(v.amount, 249.99));
      const st = clamp(num(v.state, 6), 0, 20);
      const lo = clamp(num(v.local, 1.5), 0, 10);
      const total = st + lo;
      if (amt <= 0) return 'Enter a purchase amount above zero.';
      const inclusive = v.mode === 'inclusive';
      const base = inclusive ? amt / (1 + total / 100) : amt;
      const tax = inclusive ? amt - base : amt * total / 100;
      const stAmt = base * st / 100;
      const loAmt = base * lo / 100;
      const out = [
        hd('Sales Tax'),
        kv('Amount entered', usd(amt)),
        kv('Combined rate', pct(total) + ' (state ' + pct(st) + ' + local ' + pct(lo) + ')'),
        kv('Treatment', inclusive ? 'Tax included - extracted' : 'Tax added on top'),
        '',
        kv('Pre-tax price', usd(base)),
        kv('State tax', usd(stAmt)),
        kv('Local tax', usd(loAmt)),
        kv('Total tax', usd(tax)),
        kv('Total due', usd(base + tax)),
        kv('Tax as % of total', pct(safeDiv(tax, base + tax, 0) * 100)),
        '',
        sub('Same rate on other amounts'),
        tbl(['Pre-tax', 'Tax', 'Total'], [13, 12, 13],
          [50, 100, 500, 1000].map((b) => [usd(b), usd(b * total / 100), usd(b * (1 + total / 100))])),
        '',
        total >= 8.25 ? 'A combined rate of ' + pct(total) + ' is at the high end: remember some states tax only part of the base and many exempt groceries and prescriptions.' : 'Rates vary by city and county inside a state, so use the rate at the point of sale, not the state headline rate.',
        'To reverse a register total, divide by 1 plus the rate; never subtract the rate from the total.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 14. Sales tax nexus ============ */
  add({
    id: 'sales-tax-nexus-checker',
    name: 'Sales Tax Nexus Checker',
    group: 'Salary And Tax Calculators',
    desc: 'Check whether economic nexus thresholds are crossed in a US state alongside physical presence.',
    fields: [
      S('state', 'State', 'CA', ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DC', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY']),
      F('revenue', 'Sales into the state, last 12 months ($)', 120000),
      F('txns', 'Separate transactions, last 12 months', 180),
      S('physical', 'Physical presence in the state', 'no', [
        { v: 'no', l: 'No office, staff or inventory' },
        { v: 'yes', l: 'Office, employee or stored inventory' }
      ])
    ],
    run(v) {
      const st = String(v.state || 'CA').toUpperCase();
      const rev = Math.max(0, num(v.revenue, 120000));
      const tx = Math.max(0, num(v.txns, 180));
      const physical = v.physical === 'yes';
      /* [revenue threshold in USD, transaction threshold, 0 = none] */
      const N = {
        AL: [250000, 0], AK: [0, 0], AZ: [200000, 0], AR: [100000, 200], CA: [500000, 0],
        CO: [100000, 200], CT: [100000, 200], DC: [100000, 200], DE: [0, 0], FL: [100000, 0],
        GA: [100000, 200], HI: [100000, 200], ID: [100000, 0], IL: [100000, 200], IN: [100000, 0],
        IA: [100000, 0], KS: [100000, 0], KY: [100000, 0], LA: [100000, 0], ME: [100000, 0],
        MD: [100000, 200], MA: [100000, 0], MI: [100000, 200], MN: [100000, 200], MS: [250000, 0],
        MO: [0, 0], MT: [0, 0], NE: [100000, 200], NV: [100000, 200], NH: [100000, 0], NJ: [100000, 200],
        NM: [100000, 0], NY: [500000, 100], NC: [100000, 200], ND: [100000, 200], OH: [100000, 200],
        OK: [100000, 0], OR: [0, 0], PA: [100000, 0], RI: [100000, 200], SC: [100000, 0], SD: [100000, 0],
        TN: [100000, 0], TX: [500000, 0], UT: [100000, 200], VT: [100000, 200], VA: [100000, 200],
        WA: [100000, 0], WV: [100000, 200], WI: [100000, 0], WY: [100000, 0]
      };
      const t = N[st] || [0, 0];
      const revMet = t[0] > 0 && rev >= t[0];
      const txMet = t[1] > 0 && tx >= t[1];
      const econ = revMet || txMet;
      const nexus = econ || physical;
      const why = physical ? 'Physical presence alone creates nexus' : econ ? (revMet && txMet ? 'Both the revenue and transaction tests are met' : revMet ? 'Revenue threshold crossed' : 'Transaction-count threshold crossed') : 'No threshold crossed';
      const pick = Object.keys(N).filter((k) => N[k][0] === 100000).slice(0, 8);
      const out = [
        hd('Sales Tax Nexus Check - ' + st),
        kv('Sales into ' + st, usd(rev, 0)),
        kv('Transactions', nf(tx, 0)),
        kv('Physical presence', physical ? 'yes' : 'no'),
        '',
        sub('Thresholds for ' + st),
        t[0] > 0 ? kv('Revenue threshold', usd(t[0], 0) + (revMet ? '  CROSSED' : '  not reached')) : kv('Revenue threshold', 'none - no economic nexus test'),
        t[1] > 0 ? kv('Transaction threshold', nf(t[1], 0) + (txMet ? '  CROSSED' : '  not reached')) : kv('Transaction threshold', 'none - revenue test only'),
        '',
        sub('Result'),
        kv('Economic nexus', econ ? 'YES' : 'No'),
        kv('Overall nexus', nexus ? 'YES - registration likely required' : 'No'),
        kv('Reason', why),
        t[0] > 0 ? kv('Revenue headroom', (rev >= t[0] ? 'exceeded by ' + usd(rev - t[0], 0) : usd(t[0] - rev, 0) + ' to spare')) : kv('Revenue headroom', 'not applicable'),
        '',
        sub('Other 100k-revenue states to watch'),
        pick.map((k) => k + (N[k][1] ? ' (' + nf(N[k][1], 0) + ' txns)' : ' (revenue only)')).join(', '),
        '',
        'Thresholds are measured on a rolling 12-month basis in most states, and marketplace sales usually count toward the threshold even when the marketplace collects the tax.',
        'Economic thresholds, local district taxes and registration deadlines change: confirm with the state revenue department before filing. States with no sales tax (AK, DE, MT, NH, OR) appear with zero thresholds.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 15. Severance ============ */
  add({
    id: 'severance-pay-calculator',
    name: 'Severance Pay Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Estimate severance from salary and service, add unused PTO, and see the after-tax runway.',
    fields: [
      F('salary', 'Annual salary ($)', 84000),
      F('years', 'Years of service', 6),
      F('weeks', 'Weeks of severance per year of service', 2),
      F('extra', 'Additional weeks (notice, ex-gratia)', 4),
      F('pto', 'Unused PTO hours', 96),
      F('hourly', 'Hourly rate for PTO payout ($, 0 = derive)', 0),
      F('tax', 'Tax rate on severance (%)', 30)
    ],
    run(v) {
      const sal = Math.max(0, num(v.salary, 84000));
      const yrs = clamp(num(v.years, 6), 0, 50);
      const wpy = clamp(num(v.weeks, 2), 0, 12);
      const extra = clamp(num(v.extra, 4), 0, 52);
      const pto = Math.max(0, num(v.pto, 96));
      const rate0 = Math.max(0, num(v.hourly, 0));
      const taxr = clamp(num(v.tax, 30), 0, 60);
      if (sal <= 0) return 'Enter an annual salary above zero to estimate severance.';
      const weekly = sal / 52;
      const hourly = rate0 > 0 ? rate0 : weekly / 40;
      const sevWeeks = yrs * wpy + extra;
      const sev = weekly * sevWeeks;
      const ptoPay = pto * hourly;
      const gross = sev + ptoPay;
      const tax = gross * taxr / 100;
      const net = gross - tax;
      const monthly = net / 12;
      const out = [
        hd('Severance Estimate'),
        kv('Annual salary', usd(sal)),
        kv('Weekly pay', usd(weekly)),
        kv('Service', nf(yrs, 1) + ' years'),
        kv('Severance weeks', nf(sevWeeks, 1) + ' (' + nf(yrs * wpy, 1) + ' service + ' + nf(extra, 1) + ' extra)'),
        '',
        sub('Payout'),
        kv('Severance pay', usd(sev)),
        kv('Unused PTO', nf(pto, 0) + ' hrs x ' + usd(hourly) + ' = ' + usd(ptoPay)),
        kv('Gross total', usd(gross)),
        kv('Tax at ' + pct(taxr, 0), less(tax, usd)),
        kv('Net severance', usd(net)),
        '',
        sub('Runway'),
        kv('Equivalent to months of salary', nf(safeDiv(gross, sal / 12, 0), 1) + ' months gross'),
        kv('Monthly budget over 12 months', usd(monthly)),
        kv('Net per severance week', usd(net / Math.max(1, sevWeeks))),
        '',
        sub('Service ladder'),
        tbl(['Years', 'Weeks', 'Severance'], [8, 9, 15],
          [1, 3, 5, 10, 15, 20].map((y) => [nf(y, 0), nf(y * wpy + extra, 1), usd(weekly * (y * wpy + extra), 0)])),
        '',
        'Severance is usually taxed as ordinary wages, so withholding can look high on a lump sum. A lump-sum PTO payout is typically paid at your normal rate.',
        'Check the separation agreement for a release requirement, payment timing and whether unused PTO is included at all.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 16. Tax bracket ============ */
  add({
    id: 'tax-bracket-calculator',
    name: 'Tax Bracket Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Break taxable income into US federal brackets and show marginal and effective rates.',
    fields: [
      F('income', 'Taxable income ($)', 120000),
      S('filing', 'Filing status', 'single', US_FILING),
      F('compare', 'Second filing status to compare (%)', 0)
    ],
    run(v) {
      const inc = Math.max(0, num(v.income, 120000));
      const status = BRACKETS[v.filing] ? v.filing : 'single';
      if (inc <= 0) return 'Enter taxable income above zero (after deductions) to see bracket detail.';
      const res = bracketTax(inc, status);
      const rows = res.rows.map((r) => [pct(r.rate * 100, 0), nf(r.from, 0) + ' - ' + nf(r.to, 0), usd(r.amt, 0), usd(r.tax, 0)]);
      const eff = safeDiv(res.total, inc, 0) * 100;
      const next = res.rows[res.rows.length - 1];
      const cap = (BRACKETS[status] || []).find((b, i) => res.rows.length - 1 === i);
      const headroom = cap && cap[1] > 0 ? Math.max(0, next.to - inc) : 0;
      const out = [
        hd('Tax Bracket Breakdown'),
        kv('Taxable income', usd(inc)),
        kv('Filing status', status),
        kv('Total federal tax', usd(res.total)),
        kv('Marginal rate', pct(res.marginal * 100, 0)),
        kv('Effective rate', pct(eff)),
        kv('Average tax per $1,000', usd(eff * 10)),
        '',
        sub('Bracket by bracket'),
        tbl(['Rate', 'Income band', 'Taxed', 'Tax'], [6, 21, 14, 13], rows),
        '',
        headroom > 0 ? kv('Room before next bracket', usd(headroom) + ' at ' + pct(res.marginal * 100, 0)) : kv('Room before next bracket', 'top bracket reached'),
        kv('Tax on next $1,000', usd(res.marginal * 1000)),
        kv('Keep from next $1,000', usd(1000 * (1 - res.marginal))),
        '',
        sub('Same income, other filing statuses'),
        tbl(['Status', 'Tax', 'Effective'], [22, 13, 11],
          ['single', 'married', 'hoh'].map((s) => [s, usd(bracketTax(inc, s).total), pct(safeDiv(bracketTax(inc, s).total, inc, 0) * 100)])),
        '',
        'Crossing into a higher bracket never reduces take-home pay: only the income above each threshold is taxed at the higher rate.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 17. Tax refund estimator ============ */
  add({
    id: 'tax-refund-estimator',
    name: 'Tax Refund Estimator',
    group: 'Salary And Tax Calculators',
    desc: 'Compare federal withholding already paid with estimated tax due to project a refund or balance owed.',
    fields: [
      F('income', 'Annual gross income ($)', 88000),
      F('withheld', 'Federal tax already withheld ($)', 11500),
      F('pretax', 'Pretax deductions ($)', 6000),
      F('extraDed', 'Itemised deductions above standard ($)', 0),
      F('credits', 'Refundable and non-refundable credits ($)', 1500),
      S('filing', 'Filing status', 'single', US_FILING)
    ],
    run(v) {
      const gross = Math.max(0, num(v.income, 88000));
      const withheld = Math.max(0, num(v.withheld, 11500));
      const pretax = clamp(num(v.pretax, 6000), 0, Math.max(0, gross));
      const extraDed = Math.max(0, num(v.extraDed, 0));
      const credits = Math.max(0, num(v.credits, 1500));
      const status = BRACKETS[v.filing] ? v.filing : 'single';
      if (gross <= 0) return 'Enter gross income above zero, and the federal tax already withheld.';
      const agi = gross - pretax;
      const deduction = Math.max(STD_DED[status], extraDed);
      const taxable = Math.max(0, agi - deduction);
      const fed = bracketTax(taxable, status);
      const afterCredits = Math.max(0, fed.total - credits);
      const diff = withheld - afterCredits;
      const out = [
        hd('Refund or Balance Due'),
        kv('Gross income', usd(gross)),
        kv('Pretax deductions', '-' + usd(pretax)),
        kv('Adjusted gross income', usd(agi)),
        kv('Deduction used', usd(deduction) + (extraDed > STD_DED[status] ? ' (itemised)' : ' (standard)')),
        kv('Taxable income', usd(taxable)),
        '',
        sub('Tax'),
        kv('Federal tax before credits', usd(fed.total)),
        kv('Credits applied', less(Math.min(credits, fed.total), usd)),
        kv('Federal tax due', usd(afterCredits)),
        kv('Already withheld', usd(withheld)),
        '',
        diff >= 0 ? kv('Estimated refund', usd(diff)) : kv('Estimated balance due', usd(-diff)),
        kv('Withholding as % of tax', pct(safeDiv(withheld, afterCredits, 0) * 100)),
        kv('Gap per paycheck (26)', usd(Math.abs(diff) / 26)),
        '',
        sub('How the result moves'),
        tbl(['If this changes', 'Tax effect'], [30, 16], [
          ['Income +$1,000', '+' + usd(fed.marginal * 1000)],
          ['Credits +$500', '-' + usd(500)],
          ['Withholding +$500', usd(500) + ' more refund'],
          ['Pretax +$1,000', '-' + usd(fed.marginal * 1000) + ' at margin']
        ]),
        '',
        diff > 0
          ? 'A refund means too much was withheld through the year: you gave the government an interest-free loan of ' + usd(diff) + '. Raising W-4 allowances or extra withholding down would keep it.'
          : 'You owe ' + usd(-diff) + ': increase W-4 extra withholding by about ' + usd(Math.abs(diff) / 26) + ' per paycheck to avoid an underpayment penalty.',
        'Refundable credits can pay out beyond tax due; this model caps credits at the tax bill, so treat the figure as an estimate.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 18. Tithe ============ */
  add({
    id: 'tithe-calculator',
    name: 'Tithe Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Work out a tithe or giving percentage on gross or net income, per paycheck and for the year.',
    fields: [
      F('gross', 'Annual gross income ($)', 72000),
      F('net', 'Annual take-home income ($)', 54000),
      S('basis', 'Tithe on', 'gross', [
        { v: 'gross', l: 'Gross income' },
        { v: 'net', l: 'Take-home income' }
      ]),
      F('pct', 'Giving percentage (%)', 10),
      F('frequency', 'Giving frequency per year', 26),
      F('given', 'Already given this year ($)', 1800)
    ],
    run(v) {
      const gross = Math.max(0, num(v.gross, 72000));
      const net = Math.max(0, num(v.net, 54000));
      const pctv = clamp(num(v.pct, 10), 0, 100);
      const freq = clamp(Math.round(num(v.frequency, 26)), 1, 52);
      const given = Math.max(0, num(v.given, 1800));
      const basis = v.basis === 'net' ? 'net' : 'gross';
      const base = basis === 'net' ? net : gross;
      if (base <= 0) return 'Enter the income amount you want to tithe on.';
      const annual = base * pctv / 100;
      const per = annual / freq;
      const remaining = Math.max(0, annual - given);
      const out = [
        hd('Tithe and Giving'),
        kv('Basis', basis === 'gross' ? 'Gross income' : 'Take-home income'),
        kv('Income base', usd(base)),
        kv('Giving rate', pct(pctv, 1)),
        kv('Annual tithe', usd(annual)),
        kv('Per gift (' + nf(freq, 0) + ' a year)', usd(per)),
        kv('Monthly equivalent', usd(annual / 12)),
        kv('Given so far', usd(given)),
        '',
        remaining > 0 ? kv('Still to give this year', usd(remaining)) : kv('Already ahead by', usd(given - annual)),
        remaining > 0 ? kv('Per remaining gift', usd(remaining / Math.max(1, freq - Math.round(given / Math.max(0.01, per))))) : kv('Per remaining gift', usd(0)),
        kv('Giving as % of gross', pct(safeDiv(annual, gross, 0) * 100)),
        '',
        sub('Other giving levels on ' + usd(base, 0)),
        tbl(['Rate', 'Per year', 'Per gift', 'Per month'], [8, 13, 12, 12],
          [3, 5, 8, 10, 12, 15, 20].map((p) => [p + '%', usd(base * p / 100, 0), usd(base * p / 100 / freq, 0), usd(base * p / 100 / 12, 0)])),
        '',
        'Decide the basis once so the number stays predictable: gross giving is larger but not affected by changes in withholding.',
        'Keep a record of each gift — many jurisdictions allow a deduction or tax credit for registered charitable giving.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 19. UK take-home pay ============ */
  add({
    id: 'uk-take-home-pay-calculator',
    name: 'UK Take-Home Pay Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Calculate UK income tax, National Insurance, pension and student loan deductions into net pay.',
    fields: [
      F('salary', 'Gross annual salary (£)', 45000),
      F('pension', 'Pension contribution (% of salary)', 5),
      F('allowance', 'Personal allowance (£)', 12570),
      S('loan', 'Student loan plan', 'none', [
        { v: 'none', l: 'No student loan' },
        { v: 'plan1', l: 'Plan 1' },
        { v: 'plan2', l: 'Plan 2' },
        { v: 'plan4', l: 'Plan 4 (Scotland)' },
        { v: 'plan5', l: 'Plan 5' },
        { v: 'postgrad', l: 'Postgraduate loan' }
      ])
    ],
    run(v) {
      const sal = Math.max(0, num(v.salary, 45000));
      const penPct = clamp(num(v.pension, 5), 0, 100);
      const paBase = Math.max(0, num(v.allowance, 12570));
      if (sal <= 0) return 'Enter a gross annual salary above zero.';
      const pen = sal * penPct / 100;
      const salaryAfterPen = sal - pen;
      const taper = sal > 100000 ? Math.min(paBase, (sal - 100000) / 2) : 0;
      const pa = Math.max(0, paBase - taper);
      const taxable = Math.max(0, salaryAfterPen - pa);
      const bands = [
        { name: 'Basic 20%', rate: 0.20, width: 37700 },
        { name: 'Higher 40%', rate: 0.40, width: 87440 },
        { name: 'Additional 45%', rate: 0.45, width: Infinity }
      ];
      let left = taxable, tax = 0, floor = 0;
      const rows = [];
      bands.forEach((b) => {
        if (left <= 0) return;
        const amt = b.width === Infinity ? left : Math.min(left, b.width);
        const t = amt * b.rate;
        rows.push([b.name, nf(floor, 0) + ' - ' + nf(floor + amt, 0), gbp(amt, 0), gbp(t)]);
        tax += t;
        left -= amt;
        floor += amt;
      });
      const niMain = Math.max(0, Math.min(salaryAfterPen, 50270) - 12570) * 0.08;
      const niUpper = Math.max(0, salaryAfterPen - 50270) * 0.02;
      const ni = niMain + niUpper;
      const loanTh = { plan1: 26065, plan2: 28470, plan4: 32745, plan5: 25000, postgrad: 21000 }[v.loan] || 0;
      const loanRate = v.loan === 'postgrad' ? 0.06 : 0.09;
      const loan = loanTh > 0 ? Math.max(0, salaryAfterPen - loanTh) * loanRate : 0;
      const net = sal - pen - tax - ni - loan;
      const out = [
        hd('UK Take-Home Pay'),
        kv('Gross salary', gbp(sal)),
        kv('Pension (' + pct(penPct, 1) + ')', less(pen, gbp)),
        kv('Personal allowance', gbp(pa) + (taper > 0 ? ' (tapered by ' + gbp(taper) + ')' : '')),
        kv('Taxable pay', gbp(taxable)),
        '',
        sub('Income tax'),
        tbl(['Band', 'Taxable range', 'Amount', 'Tax'], [13, 20, 12, 12], rows.length ? rows : [['No tax', '-', gbp(0, 0), gbp(0)]]),
        kv('Total income tax', gbp(tax)),
        kv('Effective tax rate', pct(safeDiv(tax, sal, 0) * 100)),
        '',
        sub('National Insurance and loans'),
        kv('NI 8% band', gbp(niMain)),
        kv('NI 2% above ' + gbp(50270, 0), gbp(niUpper)),
        kv('Total NI', gbp(ni)),
        kv('Student loan' + (loanTh > 0 ? ' (' + v.loan + ')' : ''), gbp(loan)),
        '',
        sub('Net pay'),
        kv('Annual net', gbp(net)),
        kv('Monthly net', gbp(net / 12)),
        kv('Weekly net', gbp(net / 52)),
        kv('Total deductions', gbp(sal - net)),
        kv('Deductions as % of gross', pct(safeDiv(sal - net, sal, 0) * 100)),
        '',
        taper > 0 ? 'Above ' + gbp(100000, 0) + ' the personal allowance falls by £1 for every £2 earned, which pushes the effective rate near 60% until the allowance is gone.' : 'The personal allowance is ' + gbp(pa, 0) + '; it starts tapering once income passes ' + gbp(100000, 0) + '.',
        'Scottish income tax rates differ from the rest of the UK; this model uses England, Wales and Northern Ireland bands.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 20. VAT ============ */
  add({
    id: 'vat-calculator',
    name: 'VAT Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Add VAT to a net price or extract it from a gross price at standard, reduced or zero rates.',
    fields: [
      F('amount', 'Amount', 1200),
      S('rate', 'VAT rate (%)', '20', ['0', '5', '7', '12', '19', '20', '21', '25']),
      S('mode', 'Amount is', 'exclusive', [
        { v: 'exclusive', l: 'Net - add VAT' },
        { v: 'inclusive', l: 'Gross - extract VAT' }
      ]),
      T('currency', 'Currency symbol', '£')
    ],
    run(v) {
      const amt = Math.max(0, num(v.amount, 1200));
      const rate = clamp(num(v.rate, 20), 0, 100);
      const sym = String(v.currency || '£').slice(0, 3);
      const mny = (x) => money(x, sym, 2);
      if (amt <= 0) return 'Enter an amount above zero to calculate VAT.';
      const inclusive = v.mode === 'inclusive';
      const net = inclusive ? amt / (1 + rate / 100) : amt;
      const vat = inclusive ? amt - net : amt * rate / 100;
      const gross = net + vat;
      const rows = ['0', '5', '12', '20', '21', '25'].map((r) => {
        const rr = num(r, 0) / 100;
        const n2 = inclusive ? amt / (1 + rr) : amt;
        return [r + '%', mny(n2), mny(n2 * rr), mny(n2 * (1 + rr))];
      });
      const out = [
        hd('VAT Calculation'),
        kv('Rate', pct(rate, rate % 1 === 0 ? 0 : 2)),
        kv('Amount entered', mny(amt)),
        kv('Treatment', inclusive ? 'Gross - VAT extracted' : 'Net - VAT added'),
        '',
        kv('Net (excl. VAT)', mny(net)),
        kv('VAT amount', mny(vat)),
        kv('Gross (incl. VAT)', mny(gross)),
        kv('VAT fraction of gross', pct(safeDiv(vat, gross, 0) * 100)),
        kv('Multiplier net to gross', mult(safeDiv(gross, net, 1), 4)),
        '',
        sub('Same amount at other rates'),
        tbl(['Rate', 'Net', 'VAT', 'Gross'], [7, 13, 12, 13], rows),
        '',
        rate === 0 ? 'Zero-rated supplies still need a VAT return line: they are taxable at 0%, unlike exempt supplies which carry no VAT and no input credit.' : 'Reclaim input VAT only on business purchases supported by a valid VAT invoice that shows the supplier VAT number.',
        'Quarterly VAT due = output VAT on sales minus input VAT on purchases; keep the two separate in your records.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 21. W-4 withholding ============ */
  add({
    id: 'w-4-withholding-calculator',
    name: 'W-4 Withholding Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Estimate the federal withholding a W-4 should produce and the extra per-paycheck amount needed.',
    fields: [
      F('income', 'Expected annual wages ($)', 90000),
      S('filing', 'Filing status', 'single', US_FILING),
      F('periods', 'Pay periods per year', 26),
      F('credits', 'Dependent / other credits ($ per year)', 2000),
      F('extra', 'Extra withholding already elected ($ per period)', 0),
      F('other', 'Other income and adjustments ($)', 0)
    ],
    run(v) {
      const wages = Math.max(0, num(v.income, 90000));
      const status = BRACKETS[v.filing] ? v.filing : 'single';
      const periods = clamp(Math.round(num(v.periods, 26)), 1, 52);
      const credits = Math.max(0, num(v.credits, 2000));
      const extra = Math.max(0, num(v.extra, 0));
      const other = num(v.other, 0);
      if (wages <= 0) return 'Enter expected annual wages above zero.';
      const taxable = Math.max(0, wages + other - STD_DED[status]);
      const fed = bracketTax(taxable, status);
      const target = Math.max(0, fed.total - credits);
      const targetPer = target / periods;
      const projected = targetPer + extra;
      const gap = target - projected * periods;
      const out = [
        hd('W-4 Withholding Estimate'),
        kv('Expected wages', usd(wages)),
        kv('Other income / adjustments', usd(other)),
        kv('Standard deduction', '-' + usd(STD_DED[status])),
        kv('Taxable income', usd(taxable)),
        kv('Federal tax before credits', usd(fed.total)),
        kv('Credits', '-' + usd(Math.min(credits, fed.total))),
        kv('Target annual withholding', usd(target)),
        '',
        sub('Per paycheck (' + nf(periods, 0) + ' periods)'),
        kv('Baseline withholding needed', usd(targetPer)),
        kv('Extra already elected', usd(extra)),
        kv('Total projected withholding', usd(projected)),
        kv('Projected annual withholding', usd(projected * periods)),
        Math.abs(gap) < 0.5 ? kv('Balance for the year', 'on target') : gap > 0 ? kv('Shortfall for the year', usd(gap)) : kv('Over-withholding for the year', usd(-gap)),
        '',
        sub('Line 4(c) extra withholding options'),
        tbl(['Extra per check', 'Annual withheld', 'vs target'], [17, 15, 14],
          [0, 25, 50, 100, extra].filter((x, i, a) => a.indexOf(x) === i).map((x) => [usd(x), usd((targetPer + x) * periods), (Math.abs((targetPer + x) * periods - target) < 1 ? 'on target' : ((targetPer + x) * periods > target ? '+' : '') + usd((targetPer + x) * periods - target))])),
        '',
        gap > 0
          ? 'Add about ' + usd(gap / periods) + ' to line 4(c) to close the gap, or reduce deductions and credits claimed on the form.'
          : Math.abs(gap) < 0.5
            ? 'Withholding matches the estimated liability, so line 4(c) can stay at zero and no refund is expected from this income alone.'
            : 'You are on track to over-withhold by ' + usd(-gap) + '; lowering line 4(c) keeps that money during the year.',
        'Each job files its own W-4, so use the multiple-jobs worksheet when two incomes are in play.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 22. Workers compensation ============ */
  add({
    id: 'workers-compensation-calculator',
    name: "Workers' Compensation Calculator",
    group: 'Salary And Tax Calculators',
    desc: 'Estimate workers compensation premium from payroll, class rate, experience modifier and fees.',
    fields: [
      F('payroll', 'Annual payroll in class codes ($)', 850000),
      F('rate', 'Class rate per $100 of payroll ($)', 2.35),
      F('mod', 'Experience modifier', 0.95),
      F('min', 'Minimum premium ($)', 750),
      F('fees', 'Taxes and fees (%)', 6),
      F('employees', 'Number of employees', 18)
    ],
    run(v) {
      const payroll = Math.max(0, num(v.payroll, 850000));
      const rate = clamp(num(v.rate, 2.35), 0, 500);
      const mod = clamp(num(v.mod, 0.95), 0.5, 2.5);
      const min = Math.max(0, num(v.min, 750));
      const fees = clamp(num(v.fees, 6), 0, 40);
      const emp = Math.max(1, Math.round(num(v.employees, 18)));
      if (payroll <= 0) return 'Enter annual payroll above zero to estimate the premium.';
      const manual = payroll / 100 * rate;
      const modified = manual * mod;
      const base = Math.max(modified, min);
      const feesAmt = base * fees / 100;
      const total = base + feesAmt;
      const rows = [0.85, 0.95, 1.0, 1.1, 1.25].map((mm) => [nf(mm, 2), usd(manual * mm), usd(Math.max(manual * mm, min) * (1 + fees / 100))]);
      const out = [
        hd("Workers' Compensation Premium"),
        kv('Annual payroll', usd(payroll)),
        kv('Class rate', usd(rate) + ' per $100'),
        kv('Manual premium', usd(manual)),
        kv('Experience modifier', nf(mod, 2)),
        kv('Modified premium', usd(modified)),
        kv('Minimum premium', usd(min)),
        '',
        sub('Final premium'),
        kv('Premium after minimum', usd(base)),
        kv('Taxes and fees at ' + pct(fees), usd(feesAmt)),
        kv('Total annual premium', usd(total)),
        kv('Monthly premium', usd(total / 12)),
        kv('Per employee', usd(total / emp)),
        kv('Effective rate per $100 payroll', usd(safeDiv(total, payroll, 0) * 100, 3)),
        kv('Cost as % of payroll', pct(safeDiv(total, payroll, 0) * 100)),
        '',
        sub('Experience modifier scenarios'),
        tbl(['Modifier', 'Modified premium', 'With fees'], [10, 17, 15], rows),
        mod > 1 ? 'A modifier above 1.00 means your claims history is costing more than the class average; safety work and return-to-work programmes move it down.' : 'A modifier below 1.00 is a credit for better than average claims experience.',
        'Real premiums follow audited payroll by class code: clerical office work is far cheaper per $100 than roofing or driving.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 23. ESPP ============ */
  add({
    id: 'espp-calculator',
    name: 'ESPP Calculator',
    group: 'Stock Calculators',
    desc: 'Value an employee stock purchase plan with lookback, discount, shares purchased and the tax split.',
    fields: [
      F('salary', 'Annual salary ($)', 110000),
      F('contribution', 'Contribution (% of salary)', 10),
      F('offer', 'Offering-period start price ($)', 42),
      F('purchase', 'Purchase-date price ($)', 55),
      F('discount', 'Plan discount (%)', 15),
      F('sale', 'Sale price per share ($)', 62),
      F('months', 'Months held after purchase', 14),
      F('ord', 'Ordinary income tax rate (%)', 32),
      F('ltcg', 'Long-term capital gains rate (%)', 15)
    ],
    run(v) {
      const sal = Math.max(0, num(v.salary, 110000));
      const cp = clamp(num(v.contribution, 10), 0, 100);
      const offer = Math.max(0.01, num(v.offer, 42));
      const purchaseMkt = Math.max(0.01, num(v.purchase, 55));
      const disc = clamp(num(v.discount, 15), 0, 50);
      const sale = Math.max(0.01, num(v.sale, 62));
      const months = clamp(num(v.months, 14), 0, 120);
      const ord = clamp(num(v.ord, 32), 0, 60);
      const ltcg = clamp(num(v.ltcg, 15), 0, 40);
      if (sal <= 0) return 'Enter your annual salary above zero to size the ESPP purchase.';
      const contrib = sal * cp / 100;
      const lookbackPrice = Math.min(offer, purchaseMkt);
      const purchasePrice = lookbackPrice * (1 - disc / 100);
      const shares = contrib / purchasePrice;
      const fmvAtPurchase = purchaseMkt;
      const discountPerShare = fmvAtPurchase - purchasePrice;
      const discountIncome = shares * Math.max(0, discountPerShare);
      const proceeds = shares * sale;
      const basis = contrib;
      const gain = proceeds - basis;
      const qualifying = months >= 24;
      const ordinary = qualifying ? Math.min(discountIncome, gain) : discountIncome;
      const capGain = Math.max(0, gain - ordinary);
      const ordTax = ordinary * ord / 100;
      const cgTax = capGain * (months >= 12 ? ltcg : ord) / 100;
      const net = gain - ordTax - cgTax;
      const out = [
        hd('ESPP Value and Tax'),
        kv('Salary', usd(sal)),
        kv('Contribution at ' + pct(cp, 1), usd(contrib)),
        kv('Offering price', usd(offer)),
        kv('Purchase-date market price', usd(purchaseMkt)),
        kv('Lookback price used', usd(lookbackPrice)),
        kv('Purchase price after ' + pct(disc, 0) + ' discount', usd(purchasePrice)),
        '',
        sub('Purchase'),
        kv('Shares purchased', nf(shares, 2)),
        kv('Market value at purchase', usd(shares * purchaseMkt)),
        kv('Discount income', usd(discountIncome)),
        kv('Instant gain at purchase', pct(safeDiv(purchaseMkt, purchasePrice, 1) * 100 - 100)),
        '',
        sub('Sale at ' + usd(sale)),
        kv('Sale proceeds', usd(proceeds)),
        kv('Cost basis', usd(basis)),
        kv('Total gain', usd(gain)),
        kv('Holding period', nf(months, 0) + ' months after purchase - ' + (qualifying ? 'qualifying disposition' : months >= 12 ? 'disqualifying, long-term gain rate' : 'disqualifying, short-term')),
        kv('Ordinary income portion', usd(ordinary)),
        kv('Capital gain portion', usd(capGain)),
        kv('Tax on ordinary portion', usd(ordTax)),
        kv('Tax on capital portion', usd(cgTax)),
        kv('After-tax profit', usd(net)),
        kv('Return on contribution', pct(safeDiv(net, contrib, 0) * 100)),
        '',
        sub('If you sold at other prices'),
        tbl(['Sale price', 'Proceeds', 'Gain', 'After tax'], [10, 13, 12, 13],
          [purchaseMkt, sale, sale * 1.2].map((p) => {
            const g = shares * p - basis;
            const ord2 = qualifying ? Math.min(discountIncome, Math.max(0, g)) : discountIncome;
            const cap2 = Math.max(0, g - ord2);
            const t = ord2 * ord / 100 + cap2 * (months >= 12 ? ltcg : ord) / 100;
            return [usd(p), usd(shares * p), usd(g), usd(g - t)];
          })),
        '',
        qualifying
          ? 'Held more than two years from grant and one year from purchase: the discount is ordinary income capped at the actual gain, and the rest is long-term capital gain.'
          : 'Sold inside the qualifying window: the purchase-date discount is ordinary income and only the excess is capital gain. The safe test is more than two years from grant and one year from purchase.',
        'Many plans cap contributions at $25,000 of stock value per year and reset the lookback each offering period.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 24. Stock average ============ */
  add({
    id: 'stock-average-calculator',
    name: 'Stock Average Calculator',
    group: 'Stock Calculators',
    desc: 'Average multiple share purchases into one cost basis and test a target average price.',
    fields: [
      TA('lots', 'Purchases (one per line: shares @ price)', '100 @ 120\n150 @ 108\n80 @ 96'),
      F('price', 'Current price per share ($)', 102),
      F('commission', 'Total commission paid ($)', 12),
      F('target', 'Target average price ($, 0 = skip)', 105)
    ],
    run(v) {
      const rowsIn = linesList(v.lots || '');
      const comm = Math.max(0, num(v.commission, 12));
      const price = Math.max(0, num(v.price, 102));
      const target = Math.max(0, num(v.target, 100));
      const lots = [];
      rowsIn.forEach((line) => {
        const s = String(line).replace(/,/g, ' ').trim();
        if (!s) return;
        const mm = s.match(/(-?\d+(?:\.\d+)?)\D+(-?\d+(?:\.\d+)?)/);
        if (!mm) return;
        const sh = Math.abs(num(mm[1], 0));
        const px = Math.abs(num(mm[2], 0));
        if (sh > 0 && px > 0) lots.push({ sh, px });
      });
      if (!lots.length) return 'Add at least one purchase line such as "100 @ 120" (shares then price).';
      let shares = 0, cost = 0;
      const rows = lots.map((l, i) => {
        shares += l.sh;
        cost += l.sh * l.px;
        return ['Buy ' + (i + 1), nf(l.sh, 0), usd(l.px), usd(l.sh * l.px)];
      });
      const avg = safeDiv(cost, shares, 0);
      const basis = cost + comm;
      const avgAllIn = safeDiv(basis, shares, 0);
      const value = shares * price;
      const pl = value - basis;
      const plPct = safeDiv(pl, basis, 0) * 100;
      const reachable = target > 0 && ((target < avg && target > price) || (target > avg && target < price));
      const needShares = reachable ? (target * shares - basis) / (price - target) : 0;
      const out = [
        hd('Average Cost per Share'),
        tbl(['Lot', 'Shares', 'Price', 'Cost'], [8, 10, 11, 13], rows),
        '',
        sub('Position'),
        kv('Total shares', nf(shares, 2)),
        kv('Total cost of shares', usd(cost)),
        kv('Commission', usd(comm)),
        kv('All-in cost basis', usd(basis)),
        kv('Average price', usd(avg, 3)),
        kv('Average all-in cost', usd(avgAllIn, 3)),
        kv('Current price', usd(price)),
        kv('Market value', usd(value)),
        kv('Unrealised profit / loss', (pl >= 0 ? '+' : '') + usd(pl)),
        kv('Return', pct(plPct)),
        kv('Break-even price incl. fees', usd(avgAllIn, 3)),
        '',
        sub('Target average'),
        target <= 0
          ? kv('Target average', 'not requested')
          : kv('Target average', usd(target) + (reachable ? ' - reachable at ' + usd(price) : ' - not reachable at ' + usd(price))),
        reachable
          ? kv('Shares to ' + (needShares >= 0 ? 'buy' : 'sell') + ' at ' + usd(price), nf(Math.abs(needShares), 1))
          : kv('Shares to trade', 'average must sit between ' + usd(avg, 2) + ' and ' + usd(price, 2)),
        reachable ? kv('Cash needed', usd(Math.max(0, needShares) * price)) : kv('Cash needed', usd(0)),
        kv('Average after 100 more shares', usd(safeDiv(basis + 100 * price, shares + 100, 2))),
        '',
        'Adding shares at a lower price pulls the average down but raises the total amount at risk; size the add so a further fall stays within your plan.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 25. Stock beta ============ */
  add({
    id: 'stock-beta-calculator',
    name: 'Stock Beta Calculator',
    group: 'Stock Calculators',
    desc: 'Measure a stock beta, alpha and correlation from matching periodic returns for the stock and the market.',
    fields: [
      TA('stock', 'Stock returns (%, comma or space separated)', '2.1, -1.4, 3.2, 0.8, -2.6, 4.1, 1.2, -0.6'),
      TA('market', 'Market returns (%, same count)', '1.5, -0.9, 2.4, 0.4, -1.8, 3.1, 0.9, -0.3'),
      F('rf', 'Risk-free rate per period (%)', 0.35),
      F('periods', 'Periods per year', 12)
    ],
    run(v) {
      const s = numList(v.stock || '');
      const m = numList(v.market || '');
      const rf = num(v.rf, 0.35);
      const ppy = clamp(Math.round(num(v.periods, 12)), 1, 365);
      if (s.length < 2 || m.length < 2) return 'Enter at least two stock returns and two market returns as percentages.';
      if (s.length !== m.length) return 'Counts differ: ' + s.length + ' stock returns against ' + m.length + ' market returns. Match the periods.';
      const n = s.length;
      const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
      const ms = mean(s), mm = mean(m);
      let cov = 0, vs = 0, vm = 0;
      for (let i = 0; i < n; i++) {
        cov += (s[i] - ms) * (m[i] - mm);
        vs += (s[i] - ms) * (s[i] - ms);
        vm += (m[i] - mm) * (m[i] - mm);
      }
      cov /= (n - 1);
      vs /= (n - 1);
      vm /= (n - 1);
      const beta = safeDiv(cov, vm, 0);
      const corr = safeDiv(cov, Math.sqrt(vs * vm), 0);
      const r2 = corr * corr;
      const alpha = ms - (rf + beta * (mm - rf));
      const sdS = Math.sqrt(vs), sdM = Math.sqrt(vm);
      const out = [
        hd('Beta and Alpha'),
        kv('Observations', nf(n, 0) + ' paired periods'),
        kv('Stock average return', pct(ms)),
        kv('Market average return', pct(mm)),
        kv('Stock volatility (period)', pct(sdS)),
        kv('Market volatility (period)', pct(sdM)),
        '',
        sub('Regression results'),
        kv('Beta', nf(beta, 3)),
        kv('Alpha per period', pct(alpha, 3)),
        kv('Correlation with market', nf(corr, 3)),
        kv('R-squared', nf(r2, 3)),
        kv('Covariance', nf(cov, 4)),
        '',
        sub('Annualised view (' + nf(ppy, 0) + ' periods a year)'),
        kv('Annual beta', nf(beta, 3)),
        kv('Annual alpha (simple)', pct(alpha * ppy)),
        kv('Annual stock volatility', pct(sdS * Math.sqrt(ppy))),
        kv('Annual market volatility', pct(sdM * Math.sqrt(ppy))),
        kv('Return explained by market', pct(r2 * 100)),
        '',
        sub('What beta implies'),
        kv('1% market move', pct(beta, 2) + ' expected stock move'),
        kv('10% market fall', pct(beta * 10, 1)),
        kv('Cost of equity at 8% market, 4% rf', pct(4 + beta * 4)),
        '',
        beta > 1.2 ? 'Beta above 1.2 means the stock amplifies market moves; size the position accordingly.' : beta < 0.8 ? 'Beta below 0.8 means the stock has tended to move less than the market.' : 'Beta near 1 means the stock has tracked the market closely.',
        r2 < 0.3 ? 'R-squared of ' + nf(r2, 2) + ' is low: the market explains little of this stock movement, so beta is a weak guide here.' : 'Watch the sample: betas measured over a short window are unstable.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 26. Stock profit / loss ============ */
  add({
    id: 'stock-profit-loss-calculator',
    name: 'Stock Profit Loss Calculator',
    group: 'Stock Calculators',
    desc: 'Calculate realised profit or loss, return and break-even price including both commissions.',
    fields: [
      F('buy', 'Buy price per share ($)', 84.5),
      F('sell', 'Sell price per share ($)', 97.25),
      F('shares', 'Number of shares', 250),
      F('buyComm', 'Buy commission ($)', 5),
      F('sellComm', 'Sell commission ($)', 5),
      F('days', 'Holding period (days)', 220)
    ],
    run(v) {
      const buy = Math.max(0.01, num(v.buy, 84.5));
      const sell = Math.max(0.01, num(v.sell, 97.25));
      const sh = Math.max(0, num(v.shares, 250));
      const bc = Math.max(0, num(v.buyComm, 5));
      const sc = Math.max(0, num(v.sellComm, 5));
      const days = clamp(num(v.days, 220), 1, 3650);
      if (sh <= 0) return 'Enter the number of shares traded.';
      const cost = buy * sh + bc;
      const proceeds = sell * sh - sc;
      const pl = proceeds - cost;
      const plPct = safeDiv(pl, cost, 0) * 100;
      const breakeven = (cost + sc) / sh;
      const annual = (Math.pow(proceeds / cost, 365 / days) - 1) * 100;
      const out = [
        hd('Stock Profit and Loss'),
        kv('Shares', nf(sh, 0)),
        kv('Buy price', usd(buy)),
        kv('Sell price', usd(sell)),
        kv('Price move', (sell >= buy ? '+' : '') + usd(sell - buy) + ' (' + pct(safeDiv(sell - buy, buy, 0) * 100) + ')'),
        '',
        sub('Cash flow'),
        kv('Purchase cost', usd(buy * sh)),
        kv('Buy commission', usd(bc)),
        kv('Total invested', usd(cost)),
        kv('Sale proceeds', usd(sell * sh)),
        kv('Sell commission', less(sc, usd)),
        kv('Net proceeds', usd(proceeds)),
        '',
        sub('Result'),
        kv('Profit / loss', (pl >= 0 ? '+' : '') + usd(pl)),
        kv('Return on cost', pct(plPct)),
        kv('Profit per share', usd(safeDiv(pl, sh, 0), 3)),
        kv('Break-even sell price', usd(breakeven, 3)),
        kv('Holding period', nf(days, 0) + ' days'),
        kv('Annualised return', pct(annual)),
        '',
        sub('Sell price sensitivity'),
        tbl(['Sell at', 'Net proceeds', 'Profit / loss', 'Return'], [9, 14, 13, 11],
          [-10, -5, 0, 5, 10].map((d) => {
            const p = buy * (1 + d / 100);
            const net = p * sh - sc;
            return [usd(p), usd(net), usd(net - cost), pct(safeDiv(net - cost, cost, 0) * 100)];
          })),
        '',
        'Break-even includes both commissions, so the share price must reach ' + usd(breakeven, 2) + ' just to get your money back.',
        days >= 365 ? 'Held more than a year, so any gain may qualify for long-term capital gains treatment.' : 'Held ' + nf(days, 0) + ' days: a gain is short-term if sold within a year.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 27. Stock split ============ */
  add({
    id: 'stock-split-calculator',
    name: 'Stock Split Calculator',
    group: 'Stock Calculators',
    desc: 'Adjust share count, price and cost basis for a forward split or reverse split.',
    fields: [
      F('shares', 'Shares owned before split', 120),
      F('cost', 'Average cost per share before split ($)', 210),
      F('from', 'Split ratio - from', 1),
      F('to', 'Split ratio - to', 4),
      F('price', 'Price after split ($)', 54)
    ],
    run(v) {
      const sh = Math.max(0, num(v.shares, 120));
      const cost = Math.max(0.0001, num(v.cost, 210));
      const from = Math.max(0.0001, num(v.from, 1));
      const to = Math.max(0.0001, num(v.to, 4));
      const price = Math.max(0, num(v.price, 54));
      if (sh <= 0) return 'Enter the number of shares held before the split.';
      const ratio = to / from;
      const newShares = sh * ratio;
      const newCost = cost / ratio;
      const oldValue = sh * cost;
      const impliedPrice = cost / ratio;
      const newValue = newShares * price;
      const whole = Math.floor(newShares);
      const cashInLieu = (newShares - whole) * price;
      const out = [
        hd('Stock Split Adjustment'),
        kv('Ratio', nf(from, from % 1 === 0 ? 0 : 2) + '-for-' + nf(to, to % 1 === 0 ? 0 : 2) + (ratio > 1 ? ' (forward split)' : ratio < 1 ? ' (reverse split)' : ' (no change)')),
        kv('Multiplier', mult(ratio, 4)),
        '',
        sub('Before'),
        kv('Shares', nf(sh, sh % 1 === 0 ? 0 : 2)),
        kv('Cost per share', usd(cost, 2)),
        kv('Position value at cost', usd(oldValue)),
        '',
        sub('After'),
        kv('Shares', nf(newShares, newShares % 1 === 0 ? 0 : 2)),
        kv('Whole shares received', nf(whole, 0) + (cashInLieu > 0.004 ? ' + ' + usd(cashInLieu) + ' cash in lieu' : '')),
        kv('Adjusted cost per share', usd(newCost, 3)),
        kv('Implied post-split price', usd(impliedPrice, 3)),
        kv('Price entered', usd(price)),
        kv('Market value after split', usd(newValue)),
        kv('Total cost basis', usd(oldValue) + ' (unchanged)'),
        kv('Gain / loss vs cost', (newValue - oldValue >= 0 ? '+' : '') + usd(newValue - oldValue)),
        '',
        sub('Common split ratios on ' + nf(sh, 0) + ' shares'),
        tbl(['Ratio', 'Multiplier', 'New shares', 'New cost'], [9, 11, 12, 12],
          [[2, 1], [3, 1], [1, 4], [1, 10], [3, 2]].map((r) => {
            const k = r[0] / r[1];
            return [r[0] + '-for-' + r[1], nf(k, 3), nf(sh * k, 1), usd(cost / k, 3)];
          })),
        '',
        ratio > 1 ? 'A ' + nf(to, 0) + '-for-' + nf(from, 0) + ' split cuts the price to ' + usd(impliedPrice, 2) + ' and multiplies the share count, leaving total value and cost basis unchanged.' : 'A reverse split raises the price and cuts the share count; fractional shares are usually settled in cash.',
        'Brokers adjust the cost basis automatically, but check the 1099-B basis before filing.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 28. Future value ============ */
  add({
    id: 'future-value-calculator',
    name: 'Future Value Calculator',
    group: 'TVM Calculators',
    desc: 'Grow a lump sum plus regular deposits to a future value with any compounding frequency.',
    fields: [
      F('pv', 'Present value / starting amount ($)', 25000),
      F('rate', 'Annual interest rate (%)', 7.5),
      F('years', 'Years', 15),
      S('freq', 'Compounding frequency', 'monthly', FREQ_OPTS),
      F('pmt', 'Deposit per period ($)', 300),
      S('timing', 'Deposit timing', 'end', [
        { v: 'end', l: 'End of each period' },
        { v: 'begin', l: 'Beginning of each period' }
      ])
    ],
    run(v) {
      const pv = num(v.pv, 25000);
      const rate = clamp(num(v.rate, 7.5), -50, 50) / 100;
      const years = clamp(num(v.years, 15), 0, 60);
      const cont = v.freq === 'continuous';
      const m = cont ? 1 : (FREQ[v.freq] || 12);
      const pmt = num(v.pmt, 300);
      const due = v.timing === 'begin';
      const i = cont ? Math.exp(rate) - 1 : Math.pow(1 + rate / m, m) - 1;
      const perRate = cont ? i : rate / m;
      const n = Math.max(0, Math.round(years * m));
      if (years <= 0) return 'Enter a number of years above zero to project a future value.';
      if (pv === 0 && pmt === 0) return 'Enter a starting amount or a deposit amount so there is something to grow.';
      const growth = Math.pow(1 + (cont ? i : perRate), n);
      const fvLump = pv * growth;
      const annFactor = fvifa(perRate, n) * (due ? 1 + perRate : 1);
      const fvPmt = pmt * annFactor;
      const fv = fvLump + fvPmt;
      const contributed = pv + pmt * n;
      const rows = [];
      let bal = pv, paid = pv;
      const stepYears = years <= 25 ? 1 : Math.ceil(years / 25);
      for (let y = 1; y <= years; y++) {
        for (let k = 0; k < m; k++) {
          bal = bal * (1 + perRate) + pmt * (due ? 1 + perRate : 1);
          paid += pmt;
        }
        if (y % stepYears === 0 || y === years) rows.push([String(y), usd(paid, 0), usd(bal - paid, 0), usd(bal, 0)]);
      }
      const effAnnual = cont ? Math.exp(rate) - 1 : Math.pow(1 + rate / m, m) - 1;
      const out = [
        hd('Future Value'),
        kv('Starting amount', usd(pv)),
        kv('Annual rate', pct(rate * 100)),
        kv('Compounding', cont ? 'Continuous' : flabel(v.freq) + ' (' + nf(m, 0) + 'x a year)'),
        kv('Deposit', usd(pmt) + ' per period, ' + (due ? 'beginning' : 'end')),
        kv('Periods', nf(n, 0)),
        kv('Effective annual rate', pct(effAnnual * 100)),
        '',
        sub('Result after ' + nf(years, 1) + ' years'),
        kv('Future value of starting amount', usd(fvLump)),
        kv('Future value of deposits', usd(fvPmt)),
        kv('Total future value', usd(fv)),
        kv('Total contributed', usd(contributed)),
        kv('Interest earned', usd(fv - contributed)),
        kv('Growth multiple', mult(safeDiv(fv, contributed, 0))),
        '',
        sub('Balance build-up'),
        tbl(['Year', 'Contributed', 'Interest', 'Balance'], [6, 14, 14, 15], rows),
        '',
        sub('Sensitivity'),
        tbl(['Rate', 'Future value', 'Interest'], [8, 15, 14],
          [-2, 0, 2].map((d) => {
            const rr = Math.max(-0.5, rate + d / 100);
            const pr = cont ? Math.exp(rr) - 1 : rr / m;
            const g = Math.pow(1 + pr, n);
            const f = pv * g + pmt * fvifa(pr, n) * (due ? 1 + pr : 1);
            return [pct(rr * 100), usd(f), usd(f - contributed)];
          })),
        '',
        rate < 0 ? 'A negative rate shrinks the balance; the deposit total is the floor only if the rate is zero.' : 'Compounding frequency matters less than the rate and the time invested: at ' + pct(rate * 100) + ' money doubles roughly every ' + nf(Math.log(2) / Math.log(1 + Math.max(0.0001, effAnnual)), 1) + ' years.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 29. FVIF ============ */
  add({
    id: 'future-value-factor-calculator',
    name: 'Future Value Factor (FVIF) Calculator',
    group: 'TVM Calculators',
    desc: 'Compute (1 + r)^n and apply it to an amount, with a factor table across periods.',
    fields: [
      F('rate', 'Interest rate per period (%)', 8),
      F('periods', 'Number of periods', 12),
      F('amount', 'Amount to grow ($)', 15000)
    ],
    run(v) {
      const rate = clamp(num(v.rate, 8), -50, 50) / 100;
      const n = clamp(num(v.periods, 12), 0, 200);
      const amount = num(v.amount, 15000);
      if (n < 1) return 'Enter at least one period to compute a future value factor.';
      const factor = fvif(rate, n);
      const fv = amount * factor;
      const rows = [1, 2, 5, 10, 15, 20, 25, 30].map((k) => [String(k), nf(fvif(rate, k), 4), usd(amount * fvif(rate, k))]);
      const rule = safeDiv(72, Math.max(0.01, rate * 100), 0);
      const out = [
        hd('Future Value Interest Factor'),
        kv('Rate per period', pct(rate * 100)),
        kv('Periods', nf(n, 0)),
        kv('FVIF = (1 + r)^n', nf(factor, 6)),
        kv('Amount today', usd(amount)),
        kv('Future value', usd(fv)),
        kv('Growth', usd(fv - amount)),
        kv('Growth multiple', mult(factor, 4)),
        '',
        sub('Factor table at ' + pct(rate * 100)),
        tbl(['Periods', 'FVIF', 'Value of ' + usd(amount, 0)], [9, 10, 17], rows),
        '',
        sub('Same amount at other rates, ' + nf(n, 0) + ' periods'),
        tbl(['Rate', 'FVIF', 'Future value'], [8, 10, 14],
          [-2, 0, 2, 4].map((d) => {
            const rr = Math.max(-0.5, rate + d / 100);
            return [pct(rr * 100), nf(fvif(rr, n), 4), usd(amount * fvif(rr, n))];
          })),
        '',
        kv('Rule of 72 doubling estimate', rate > 0 ? nf(rule, 1) + ' periods' : 'not applicable at a zero or negative rate'),
        rate > 0 ? kv('Exact doubling period', nf(Math.log(2) / Math.log(1 + rate), 2) + ' periods') : kv('Exact doubling period', 'never at this rate'),
        '',
        'FVIF is the multiplier for a single lump sum: multiply, do not add, and keep the rate and period units consistent.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 30. FV of annuity ============ */
  add({
    id: 'future-value-of-annuity-calculator',
    name: 'Future Value of Annuity Calculator',
    group: 'TVM Calculators',
    desc: 'Accumulate equal end-of-period payments into a future value and split contributions from interest.',
    fields: [
      F('pmt', 'Payment per period ($)', 500),
      F('rate', 'Annual interest rate (%)', 6),
      F('years', 'Years', 20),
      S('freq', 'Payments per year', 'monthly', FREQ_OPTS)
    ],
    run(v) {
      const pmt = num(v.pmt, 500);
      const rate = clamp(num(v.rate, 6), -50, 50) / 100;
      const years = clamp(num(v.years, 20), 0, 60);
      const cont = v.freq === 'continuous';
      const m = cont ? 1 : (FREQ[v.freq] || 12);
      const n = Math.max(0, Math.round(years * m));
      if (n <= 0) return 'Enter a term of at least one period.';
      if (pmt <= 0) return 'Enter a payment above zero to accumulate an annuity.';
      const perRate = cont ? Math.exp(rate) - 1 : rate / m;
      const factor = fvifa(perRate, n);
      const fv = pmt * factor;
      const paid = pmt * n;
      const interest = fv - paid;
      const rows = [];
      let bal = 0, cum = 0;
      const stepY = years <= 25 ? 1 : Math.ceil(years / 25);
      for (let y = 1; y <= years; y++) {
        for (let k = 0; k < m; k++) { bal = bal * (1 + perRate) + pmt; cum += pmt; }
        if (y % stepY === 0 || y === years) rows.push([String(y), usd(cum, 0), usd(bal - cum, 0), usd(bal, 0)]);
      }
      const out = [
        hd('Future Value of an Ordinary Annuity'),
        kv('Payment', usd(pmt) + ' at the end of each period'),
        kv('Rate', pct(rate * 100) + ' a year'),
        kv('Periods per year', nf(m, 0)),
        kv('Total periods', nf(n, 0)),
        kv('Periodic rate', pct(perRate * 100, 4)),
        kv('FVIFA', nf(factor, 5)),
        '',
        sub('Accumulated value'),
        kv('Future value', usd(fv)),
        kv('Total paid in', usd(paid)),
        kv('Interest earned', usd(interest)),
        kv('Interest share of value', pct(safeDiv(interest, fv, 0) * 100)),
        kv('Value per $1 contributed', mult(safeDiv(fv, paid, 0))),
        '',
        sub('Year by year'),
        tbl(['Year', 'Paid in', 'Interest', 'Balance'], [6, 14, 14, 15], rows),
        '',
        sub('If the term or payment changes'),
        tbl(['Change', 'Future value'], [30, 16], [
          ['Pay 10% more', usd(fv * 1.1)],
          ['Pay 10% less', usd(fv * 0.9)],
          ['Add 5 more years', usd(pmt * fvifa(perRate, n + 5 * m))],
          ['Rate 1 point higher', usd(pmt * fvifa(perRate + 0.01 / m, n))],
          ['Rate 1 point lower', usd(pmt * fvifa(Math.max(-0.9, perRate - 0.01 / m), n))]
        ]),
        '',
        'Ordinary annuity assumes each payment lands at period end; paying at the start of each period raises the total by one period of interest.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 31. FV of annuity due ============ */
  add({
    id: 'future-value-of-annuity-due-calculator',
    name: 'Future Value of Annuity Due Calculator',
    group: 'TVM Calculators',
    desc: 'Accumulate beginning-of-period payments and see the extra period of interest each one earns.',
    fields: [
      F('pmt', 'Payment per period ($)', 500),
      F('rate', 'Annual interest rate (%)', 6),
      F('years', 'Years', 20),
      S('freq', 'Payments per year', 'monthly', FREQ_OPTS)
    ],
    run(v) {
      const pmt = num(v.pmt, 500);
      const rate = clamp(num(v.rate, 6), -50, 50) / 100;
      const years = clamp(num(v.years, 20), 0, 60);
      const m = FREQ[v.freq] || 12;
      const n = Math.max(0, Math.round(years * m));
      if (n <= 0) return 'Enter a term of at least one period.';
      if (pmt <= 0) return 'Enter a payment above zero to accumulate the annuity.';
      const perRate = rate / m;
      const ordFactor = fvifa(perRate, n);
      const dueFactor = ordFactor * (1 + perRate);
      const fvOrd = pmt * ordFactor;
      const fvDue = pmt * dueFactor;
      const paid = pmt * n;
      const extra = fvDue - fvOrd;
      const rows = [];
      let bal = 0, cum = 0;
      const stepY = years <= 25 ? 1 : Math.ceil(years / 25);
      for (let y = 1; y <= years; y++) {
        for (let k = 0; k < m; k++) { bal = (bal + pmt) * (1 + perRate); cum += pmt; }
        if (y % stepY === 0 || y === years) rows.push([String(y), usd(cum, 0), usd(bal - cum, 0), usd(bal, 0)]);
      }
      const out = [
        hd('Future Value of an Annuity Due'),
        kv('Payment', usd(pmt) + ' at the start of each period'),
        kv('Rate', pct(rate * 100) + ' a year'),
        kv('Periods', nf(n, 0) + ' (' + nf(m, 0) + ' a year for ' + nf(years, 1) + ' years)'),
        kv('Periodic rate', pct(perRate * 100, 4)),
        '',
        sub('Value'),
        kv('FVIFA (ordinary)', nf(ordFactor, 5)),
        kv('FVIFA due factor', nf(dueFactor, 5)),
        kv('Future value - annuity due', usd(fvDue)),
        kv('Future value - ordinary annuity', usd(fvOrd)),
        kv('Extra from timing', usd(extra) + ' (' + pct(safeDiv(extra, fvOrd, 0) * 100) + ')'),
        kv('Total paid in', usd(paid)),
        kv('Interest earned', usd(fvDue - paid)),
        kv('Interest share', pct(safeDiv(fvDue - paid, fvDue, 0) * 100)),
        '',
        sub('Year by year'),
        tbl(['Year', 'Paid in', 'Interest', 'Balance'], [6, 14, 14, 15], rows),
        '',
        'Paying at the start of each period multiplies the ordinary annuity factor by (1 + i), worth ' + usd(extra) + ' here over ' + nf(n, 0) + ' payments.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 32. FV of growing annuity ============ */
  add({
    id: 'future-value-of-growing-annuity-calculator',
    name: 'Future Value of Growing Annuity Calculator',
    group: 'TVM Calculators',
    desc: 'Project a payment stream that rises every period, handling the equal-rate case without breaking.',
    fields: [
      F('pmt', 'First payment ($, end of period 1)', 5000),
      F('rate', 'Interest rate per period (%)', 7),
      F('growth', 'Payment growth per period (%)', 3),
      F('periods', 'Number of periods (years)', 20)
    ],
    run(v) {
      const pmt = num(v.pmt, 5000);
      const rate = clamp(num(v.rate, 7), -50, 50) / 100;
      const g = clamp(num(v.growth, 3), -50, 50) / 100;
      const n = clamp(Math.round(num(v.periods, 20)), 1, 100);
      if (pmt <= 0) return 'Enter a first payment above zero to project the growing stream.';
      const equal = Math.abs(rate - g) < 1e-9;
      const factor = equal ? n * Math.pow(1 + rate, n - 1) : (Math.pow(1 + rate, n) - Math.pow(1 + g, n)) / (rate - g);
      const fv = pmt * factor;
      let paid = 0;
      const rows = [];
      const step = n <= 25 ? 1 : Math.ceil(n / 25);
      for (let k = 1; k <= n; k++) {
        const p = pmt * Math.pow(1 + g, k - 1);
        paid += p;
        const bal = p * Math.pow(1 + rate, n - k);
        if (k % step === 0 || k === n) rows.push([String(k), usd(p, 0), usd(paid, 0), usd(bal, 0)]);
      }
      const lastPay = pmt * Math.pow(1 + g, n - 1);
      const out = [
        hd('Future Value of a Growing Annuity'),
        kv('First payment', usd(pmt)),
        kv('Interest rate', pct(rate * 100) + ' per period'),
        kv('Payment growth', pct(g * 100) + ' per period'),
        kv('Periods', nf(n, 0) + ' years'),
        equal ? kv('Formula case', 'rate equals growth - special closed form used') : kv('Formula case', 'standard growing annuity'),
        kv('Growth factor', nf(factor, 4)),
        '',
        sub('Result'),
        kv('Last payment', usd(lastPay)),
        kv('Total payments made', usd(paid)),
        kv('Future value', usd(fv)),
        kv('Interest earned', usd(fv - paid)),
        kv('Final payment multiple of first', mult(safeDiv(lastPay, pmt, 0))),
        '',
        sub('Growth path'),
        tbl(['Year', 'Payment', 'Cumulative paid', 'Payment at horizon'], [6, 12, 15, 20], rows),
        '',
        sub('Growth assumptions'),
        tbl(['Growth', 'Future value'], [12, 16],
          [-2, 0, 2].map((d) => {
            const gg = g + d / 100;
            const eq = Math.abs(rate - gg) < 1e-9;
            const f = eq ? n * Math.pow(1 + rate, n - 1) : (Math.pow(1 + rate, n) - Math.pow(1 + gg, n)) / (rate - gg);
            return [pct(gg * 100), usd(pmt * f)];
          })),
        '',
        g > rate ? 'Growth above the interest rate makes later payments dominate the total, and the value is very sensitive to how long the growth continues.' : 'Each payment grows at ' + pct(g * 100) + ' while money compounds at ' + pct(rate * 100) + ', so the interest contribution builds over time.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 33. FV of lump sum ============ */
  add({
    id: 'future-value-of-lump-sum-calculator',
    name: 'Future Value of Lump Sum Calculator',
    group: 'TVM Calculators',
    desc: 'Compound a single amount forward at any frequency, including continuous compounding.',
    fields: [
      F('pv', 'Present value ($)', 50000),
      F('rate', 'Annual rate (%)', 8),
      F('years', 'Years', 18),
      S('freq', 'Compounding', 'quarterly', FREQ_OPTS)
    ],
    run(v) {
      const pv = Math.max(0, num(v.pv, 50000));
      const rate = clamp(num(v.rate, 8), -50, 50) / 100;
      const years = clamp(num(v.years, 18), 0, 100);
      const cont = v.freq === 'continuous';
      const m = cont ? 1 : (FREQ[v.freq] || 4);
      if (pv <= 0) return 'Enter a present value above zero to compound it forward.';
      if (years <= 0) return 'Enter a term of at least one year.';
      const factor = cont ? Math.exp(rate * years) : Math.pow(1 + rate / m, m * years);
      const fv = pv * factor;
      const rows = [];
      const stepY = years <= 30 ? Math.max(1, Math.round(years / 15)) : Math.round(years / 15);
      for (let y = 1; y <= years; y += stepY) {
        const f = cont ? Math.exp(rate * y) : Math.pow(1 + rate / m, m * y);
        rows.push([String(y), nf(f, 4), usd(pv * f)]);
      }
      if (rows.length && rows[rows.length - 1][0] !== String(years)) {
        rows.push([String(years), nf(factor, 4), usd(fv)]);
      }
      const eff = cont ? Math.exp(rate) - 1 : Math.pow(1 + rate / m, m) - 1;
      const simple = pv * (1 + rate * years);
      const out = [
        hd('Future Value of a Lump Sum'),
        kv('Present value', usd(pv)),
        kv('Annual rate', pct(rate * 100)),
        kv('Compounding', cont ? 'Continuous' : flabel(v.freq) + ' (' + nf(m, 0) + 'x a year)'),
        kv('Years', nf(years, 2)),
        kv('Growth factor', nf(factor, 5)),
        '',
        sub('Result'),
        kv('Future value', usd(fv)),
        kv('Interest earned', usd(fv - pv)),
        kv('Growth multiple', mult(safeDiv(fv, pv, 0))),
        kv('Effective annual rate', pct(eff * 100)),
        kv('Simple interest comparison', usd(simple)),
        kv('Compounding advantage', usd(fv - simple)),
        '',
        sub('Growth path'),
        tbl(['Year', 'Factor', 'Value'], [6, 10, 15], rows),
        '',
        sub('Compounding frequency effect'),
        tbl(['Frequency', 'Factor', 'Future value'], [14, 10, 15],
          ['annual', 'semiannual', 'quarterly', 'monthly', 'daily', 'continuous'].map((f) => {
            const c = f === 'continuous';
            const mm = FREQ[f];
            const fac = c ? Math.exp(rate * years) : Math.pow(1 + rate / mm, mm * years);
            return [c ? 'continuous' : f, nf(fac, 4), usd(pv * fac)];
          })),
        '',
        rate <= -1 ? 'A rate at or below -100% would wipe the value out; check the sign and units.' : 'More frequent compounding helps, but the gap between quarterly and continuous is small next to the effect of a higher rate or a longer term.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 34. FVIFA ============ */
  add({
    id: 'fvifa-calculator',
    name: 'FVIFA Calculator',
    group: 'TVM Calculators',
    desc: 'Compute the future value interest factor of an annuity and the accumulation of a chosen payment.',
    fields: [
      F('rate', 'Interest rate per period (%)', 5),
      F('periods', 'Number of periods', 20),
      F('pmt', 'Payment per period ($)', 1000)
    ],
    run(v) {
      const rate = clamp(num(v.rate, 5), -50, 50) / 100;
      const n = clamp(num(v.periods, 20), 1, 500);
      const pmt = num(v.pmt, 1000);
      const factor = fvifa(rate, n);
      const fv = pmt * factor;
      const paid = pmt * n;
      const rows = [1, 5, 10, 15, 20, 30, 40].filter((k) => k <= 40).map((k) => [String(k), nf(fvifa(rate, k), 5), usd(pmt * fvifa(rate, k))]);
      const out = [
        hd('FVIFA - Future Value Interest Factor of an Annuity'),
        kv('Rate per period', pct(rate * 100)),
        kv('Periods', nf(n, 0)),
        kv('FVIFA = ((1 + r)^n - 1) / r', nf(factor, 6)),
        kv('Payment per period', usd(pmt)),
        kv('Accumulated value', usd(fv)),
        kv('Total payments', usd(paid)),
        kv('Interest earned', usd(fv - paid)),
        kv('Value per $1 paid', mult(safeDiv(fv, paid, 0))),
        '',
        sub('Factor by horizon'),
        tbl(['Periods', 'FVIFA', 'Value of ' + usd(pmt, 0) + '/period'], [9, 11, 19], rows),
        '',
        sub('Rate sensitivity at ' + nf(n, 0) + ' periods'),
        tbl(['Rate', 'FVIFA', 'Value'], [8, 11, 15],
          [-2, 0, 2, 4].map((d) => {
            const rr = Math.max(-0.5, rate + d / 100);
            return [pct(rr * 100), nf(fvifa(rr, n), 4), usd(pmt * fvifa(rr, n))];
          })),
        '',
        'At a zero rate FVIFA equals the number of periods, so the accumulated value is just the total paid in. Each extra period adds a payment plus interest on everything already accumulated.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 35. Present value ============ */
  add({
    id: 'present-value-calculator',
    name: 'Present Value Calculator',
    group: 'TVM Calculators',
    desc: 'Discount a future lump sum plus a stream of payments back to today at any compounding frequency.',
    fields: [
      F('fv', 'Future value / lump sum ($)', 100000),
      F('rate', 'Discount rate (%)', 7),
      F('years', 'Years', 10),
      S('freq', 'Compounding', 'annual', FREQ_OPTS),
      F('pmt', 'Payment per period ($)', 0),
      S('timing', 'Payment timing', 'end', [
        { v: 'end', l: 'End of each period' },
        { v: 'begin', l: 'Beginning of each period' }
      ])
    ],
    run(v) {
      const fvAmt = num(v.fv, 100000);
      const rate = clamp(num(v.rate, 7), -50, 100) / 100;
      const years = clamp(num(v.years, 10), 0, 100);
      const cont = v.freq === 'continuous';
      const m = cont ? 1 : (FREQ[v.freq] || 1);
      const pmt = num(v.pmt, 0);
      const due = v.timing === 'begin';
      if (years <= 0) return 'Enter a term of at least one year to discount a value.';
      if (fvAmt === 0 && pmt === 0) return 'Enter a future value or a payment amount to discount.';
      const perRate = cont ? Math.exp(rate) - 1 : rate / m;
      const n = Math.max(0, Math.round(years * m));
      const disc = Math.pow(1 + perRate, -n);
      const pvLump = fvAmt * disc;
      const annFactor = pvifa(perRate, n) * (due ? 1 + perRate : 1);
      const pvPmt = pmt * annFactor;
      const pvTotal = pvLump + pvPmt;
      const rows = [];
      const stepY = years <= 25 ? 1 : Math.ceil(years / 25);
      for (let y = 1; y <= years; y++) {
        const nn = y * m;
        const f = Math.pow(1 + perRate, -nn);
        const pvY = fvAmt * f + pmt * pvifa(perRate, nn) * (due ? 1 + perRate : 1);
        if (y % stepY === 0 || y === years) rows.push([String(y), nf(f, 4), usd(pvY)]);
      }
      const out = [
        hd('Present Value'),
        kv('Future lump sum', usd(fvAmt)),
        kv('Discount rate', pct(rate * 100) + ' a year'),
        kv('Compounding', cont ? 'Continuous' : flabel(v.freq) + ' (' + nf(m, 0) + 'x a year)'),
        kv('Periods', nf(n, 0) + ' (' + nf(years, 1) + ' years)'),
        kv('Payment', usd(pmt) + ' per period, ' + (due ? 'beginning' : 'end')),
        '',
        sub('Discounting'),
        kv('Discount factor', nf(disc, 6)),
        kv('PV of lump sum', usd(pvLump)),
        kv('PV of payment stream', usd(pvPmt)),
        kv('Total present value', usd(pvTotal)),
        kv('Discount (value lost to waiting)', usd(fvAmt + pmt * n - pvTotal)),
        kv('PV per $1 of future value', usd(disc, 4)),
        '',
        sub('Value today by horizon'),
        tbl(['Year', 'Discount factor', 'Present value'], [6, 15, 15], rows),
        '',
        sub('Rate sensitivity'),
        tbl(['Discount rate', 'Present value'], [14, 16],
          [-2, 0, 2].map((d) => {
            const rr = Math.max(-0.9, rate + d / 100);
            const pr = cont ? Math.exp(rr) - 1 : rr / m;
            return [pct(rr * 100), usd(fvAmt * Math.pow(1 + pr, -n) + pmt * pvifa(pr, n) * (due ? 1 + pr : 1))];
          })),
        '',
        'A higher discount rate or a longer wait both shrink present value: at ' + pct(rate * 100) + ' a sum due in ' + nf(years, 1) + ' years is worth ' + pct(disc * 100, 1) + ' of its face value today.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 36. PV of lump sum ============ */
  add({
    id: 'present-value-of-lump-sum-calculator',
    name: 'Present Value of Lump Sum Calculator',
    group: 'TVM Calculators',
    desc: 'Discount one future amount to today and show how rate and timing move the answer.',
    fields: [
      F('fv', 'Future amount ($)', 75000),
      F('rate', 'Discount rate (%)', 6.5),
      F('years', 'Years until received', 12),
      S('freq', 'Compounding', 'annual', FREQ_OPTS)
    ],
    run(v) {
      const fvAmt = num(v.fv, 75000);
      const rate = clamp(num(v.rate, 6.5), -50, 100) / 100;
      const years = clamp(num(v.years, 12), 0, 100);
      const cont = v.freq === 'continuous';
      const m = cont ? 1 : (FREQ[v.freq] || 1);
      if (fvAmt <= 0) return 'Enter a future amount above zero to discount it.';
      if (years <= 0) return 'Enter at least one year until receipt.';
      const perRate = cont ? Math.exp(rate) - 1 : rate / m;
      const n = years * m;
      const factor = Math.pow(1 + perRate, -n);
      const pv = fvAmt * factor;
      const rows = [];
      const step = years <= 25 ? 1 : Math.ceil(years / 25);
      for (let y = 1; y <= years; y += step) {
        rows.push([String(y), nf(Math.pow(1 + perRate, -y * m), 5), usd(fvAmt * Math.pow(1 + perRate, -y * m))]);
      }
      const out = [
        hd('Present Value of a Lump Sum'),
        kv('Future amount', usd(fvAmt)),
        kv('Discount rate', pct(rate * 100)),
        kv('Years', nf(years, 1)),
        kv('Compounding', cont ? 'Continuous' : flabel(v.freq) + ' (' + nf(m, 0) + 'x a year)'),
        kv('Discount factor', nf(factor, 6)),
        '',
        sub('Value today'),
        kv('Present value', usd(pv)),
        kv('Discount', usd(fvAmt - pv)),
        kv('Haircut', pct((1 - factor) * 100)),
        kv('Return if you wait', pct(safeDiv(fvAmt, pv, 0) * 100 - 100)),
        '',
        sub('Value at other horizons'),
        tbl(['Years', 'Factor', 'Present value'], [7, 12, 15], rows),
        '',
        sub('Rate sensitivity'),
        tbl(['Rate', 'Factor', 'Present value'], [8, 11, 15],
          [-1, 0, 1, 2].map((d) => {
            const rr = Math.max(-0.5, rate + d / 100);
            const pr = cont ? Math.exp(rr) - 1 : rr / m;
            return [pct(rr * 100), nf(Math.pow(1 + pr, -n), 4), usd(fvAmt * Math.pow(1 + pr, -n))];
          })),
        '',
        'Discounting is compounding backwards: receiving ' + usd(fvAmt) + ' in ' + nf(years, 1) + ' years is equivalent to ' + usd(pv) + ' today at ' + pct(rate * 100) + '.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 37. PVIF ============ */
  add({
    id: 'pvif-calculator',
    name: 'PVIF Calculator',
    group: 'TVM Calculators',
    desc: 'Compute the present value interest factor 1/(1 + r)^n and apply it to a future cash flow.',
    fields: [
      F('rate', 'Discount rate per period (%)', 9),
      F('periods', 'Number of periods', 10),
      F('amount', 'Future cash flow ($)', 25000)
    ],
    run(v) {
      const rate = clamp(num(v.rate, 9), -50, 100) / 100;
      const n = clamp(num(v.periods, 10), 0, 500);
      const amount = num(v.amount, 25000);
      if (n < 1) return 'Enter at least one period to compute a present value factor.';
      const factor = pvif(rate, n);
      const pv = amount * factor;
      const rows = [1, 2, 5, 10, 15, 20, 25, 30, 40].map((k) => [String(k), nf(pvif(rate, k), 6), usd(amount * pvif(rate, k))]);
      const out = [
        hd('Present Value Interest Factor'),
        kv('Rate per period', pct(rate * 100)),
        kv('Periods', nf(n, 0)),
        kv('PVIF = 1 / (1 + r)^n', nf(factor, 7)),
        kv('Future cash flow', usd(amount)),
        kv('Present value', usd(pv)),
        kv('Value lost to discounting', usd(amount - pv)),
        kv('Retained share', pct(factor * 100)),
        '',
        sub('Factor by horizon at ' + pct(rate * 100)),
        tbl(['Periods', 'PVIF', 'PV of ' + usd(amount, 0)], [9, 11, 17], rows),
        '',
        sub('Rate sensitivity at ' + nf(n, 0) + ' periods'),
        tbl(['Rate', 'PVIF', 'Present value'], [8, 11, 15],
          [-2, 0, 2].map((d) => {
            const rr = Math.max(-0.9, rate + d / 100);
            return [pct(rr * 100), nf(pvif(rr, n), 5), usd(amount * pvif(rr, n))];
          })),
        '',
        'PVIF falls as either the rate or the waiting period rises. Sum PVIFs across periods and you have the annuity factor used for loan and lease valuations.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 38. Implied volatility ============ */
  add({
    id: 'implied-volatility-calculator',
    name: 'Implied Volatility Calculator',
    group: 'Trading Calculators',
    desc: 'Solve Black-Scholes backwards from an option price to implied volatility, with greeks and value checks.',
    fields: [
      F('spot', 'Underlying price ($)', 100),
      F('strike', 'Strike price ($)', 105),
      F('price', 'Option market price ($)', 4.2),
      F('days', 'Days to expiry', 45),
      F('rate', 'Risk-free rate (%)', 4.5),
      F('div', 'Dividend yield (%)', 0),
      S('type', 'Option type', 'call', [
        { v: 'call', l: 'Call' },
        { v: 'put', l: 'Put' }
      ])
    ],
    run(v) {
      const S = Math.max(0.01, num(v.spot, 100));
      const K = Math.max(0.01, num(v.strike, 105));
      const target = Math.max(0, num(v.price, 4.2));
      const days = clamp(num(v.days, 45), 0.5, 3650);
      const r = clamp(num(v.rate, 4.5), -20, 30) / 100;
      const q = clamp(num(v.div, 0), 0, 30) / 100;
      const isCall = v.type !== 'put';
      const t = days / 365;
      if (target <= 0) return 'Enter the traded option price above zero to back out implied volatility.';
      const bs = (vol) => {
        const volT = Math.max(1e-8, vol * Math.sqrt(t));
        const d1 = (Math.log(S / K) + (r - q + vol * vol / 2) * t) / volT;
        const d2 = d1 - volT;
        if (isCall) return S * Math.exp(-q * t) * ncdf(d1) - K * Math.exp(-r * t) * ncdf(d2);
        return K * Math.exp(-r * t) * ncdf(-d2) - S * Math.exp(-q * t) * ncdf(-d1);
      };
      const intrinsic = isCall ? Math.max(0, S - K) : Math.max(0, K - S);
      const upper = isCall ? S * Math.exp(-q * t) : K * Math.exp(-r * t);
      if (target < intrinsic - 1e-9) return 'No implied volatility exists: ' + usd(target) + ' is below the intrinsic value of ' + usd(intrinsic) + '. Check the price, strike and option type.';
      if (target > upper) return 'No implied volatility exists: the price exceeds the maximum arbitrage-free value of ' + usd(upper) + ' for this option.';
      let lo = 0.0001, hi = 5, iv = 0;
      for (let k = 0; k < 200; k++) {
        const mid = (lo + hi) / 2;
        if (bs(mid) > target) hi = mid; else lo = mid;
        iv = mid;
        if (hi - lo < 1e-10) break;
      }
      const vol = clamp(iv, 0.0001, 5);
      const volSqrt = Math.max(1e-8, vol * Math.sqrt(t));
      const d1 = (Math.log(S / K) + (r - q + vol * vol / 2) * t) / volSqrt;
      const d2 = d1 - volSqrt;
      const expiryValue = isCall ? Math.max(0, S - K) : Math.max(0, K - S);
      const delta = isCall ? Math.exp(-q * t) * ncdf(d1) : Math.exp(-q * t) * (ncdf(d1) - 1);
      const theta = ((-S * Math.exp(-q * t) * npdf(d1) * vol) / (2 * Math.sqrt(t)) - (isCall ? r * K * Math.exp(-r * t) * ncdf(d2) : -r * K * Math.exp(-r * t) * ncdf(-d2)) + (isCall ? q * S * Math.exp(-q * t) * ncdf(d1) : -q * S * Math.exp(-q * t) * ncdf(-d1))) / 365;
      const rows = [0.1, 0.2, 0.3, 0.4, 0.6, 0.8].map((vv) => [pct(vv * 100, 0), usd(bs(vv)), usd(bs(vv) - target)]);
      const out = [
        hd('Implied Volatility'),
        kv('Option', isCall ? 'Call' : 'Put'),
        kv('Underlying / strike', usd(S) + ' / ' + usd(K)),
        kv('Market price', usd(target)),
        kv('Days to expiry', nf(days, 0)),
        kv('Risk-free rate / dividend', pct(r * 100) + ' / ' + pct(q * 100)),
        '',
        sub('Solved volatility'),
        kv('Implied volatility (annual)', pct(vol * 100, 2)),
        kv('Daily move estimate', pct(vol * 100 / Math.sqrt(252), 2)),
        kv('Expected move over ' + nf(days, 0) + ' days', usd(S * vol * Math.sqrt(t))),
        kv('Model price check', usd(bs(vol))),
        kv('Pricing error', usd(bs(vol) - target, 4)),
        '',
        sub('Value breakdown'),
        kv('Intrinsic value', usd(intrinsic)),
        kv('Time value', usd(Math.max(0, target - intrinsic))),
        kv('Moneyness', (S / K > 1.02 ? 'in the money' : S / K < 0.98 ? 'out of the money' : 'near the money') + ' (S/K ' + nf(S / K, 3) + ')'),
        kv('Break-even at expiry', usd(isCall ? K + target : K - target)),
        '',
        sub('Greeks at this volatility'),
        kv('Delta', nf(delta, 4)),
        kv('Gamma', nf(Math.exp(-q * t) * npdf(d1) / (S * volSqrt), 5)),
        kv('Theta per day', usd(theta, 4)),
        kv('Vega per 1% vol', usd(S * Math.exp(-q * t) * npdf(d1) * Math.sqrt(t) / 100, 4)),
        '',
        sub('Price at other volatilities'),
        tbl(['Volatility', 'Model price', 'vs market'], [11, 13, 12], rows),
        '',
        'Implied volatility is the market price expressed as a volatility assumption: it is what the price implies, not a forecast.',
        'Deep out-of-the-money quotes can solve to extreme volatilities; a wide bid-ask spread makes the single implied number fragile.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 39. Margin call ============ */
  add({
    id: 'margin-call-calculator',
    name: 'Margin Call Calculator',
    group: 'Trading Calculators',
    desc: 'Find the margin-call price, current equity and the deposit needed to restore a margin account.',
    fields: [
      F('shares', 'Shares bought', 500),
      F('buy', 'Purchase price per share ($)', 120),
      F('initial', 'Initial margin (%)', 50),
      F('maint', 'Maintenance margin (%)', 30),
      F('price', 'Current price per share ($)', 88)
    ],
    run(v) {
      const sh = Math.max(0, num(v.shares, 500));
      const buy = Math.max(0.01, num(v.buy, 120));
      const im = clamp(num(v.initial, 50), 1, 99);
      const mm = clamp(num(v.maint, 30), 1, 99);
      const price = Math.max(0.01, num(v.price, 88));
      if (sh <= 0) return 'Enter the number of shares bought on margin.';
      if (mm >= im) return 'Maintenance margin must be below the initial margin for a call to make sense. Check the two percentages.';
      const cost = sh * buy;
      const loan = cost * (1 - im / 100);
      const equity = sh * price - loan;
      const marketValue = sh * price;
      const marginPct = safeDiv(equity, marketValue, 0) * 100;
      const requirement = marketValue * mm / 100;
      const surplus = equity - requirement;
      const callPrice = loan / (sh * (1 - mm / 100));
      const deposit = Math.max(0, requirement - equity);
      const sharesToSell = deposit > 0 ? deposit / (price * (1 - mm / 100)) : 0;
      const out = [
        hd('Margin Position'),
        kv('Shares', nf(sh, 0)),
        kv('Purchase cost', usd(cost)),
        kv('Your initial equity', usd(cost * im / 100)),
        kv('Margin loan', usd(loan)),
        kv('Initial margin', pct(im)),
        kv('Maintenance margin', pct(mm)),
        '',
        sub('At ' + usd(price) + ' per share'),
        kv('Market value', usd(marketValue)),
        kv('Equity', usd(equity)),
        kv('Margin percentage', pct(marginPct)),
        kv('Maintenance requirement', usd(requirement)),
        surplus >= 0 ? kv('Excess equity', usd(surplus)) : kv('Margin deficiency', usd(-surplus)),
        kv('Leverage', mult(safeDiv(marketValue, equity, 0))),
        kv('Gain / loss on equity', pct(safeDiv(equity - cost * im / 100, cost * im / 100, 0) * 100)),
        '',
        sub('Margin call'),
        kv('Margin call price', usd(callPrice)),
        kv('Fall from purchase price', pct(Math.max(0, (1 - callPrice / buy)) * 100)),
        kv('Fall from current price', pct(Math.max(0, (1 - callPrice / price)) * 100)),
        surplus < 0 ? kv('Cash to deposit now', usd(deposit)) : kv('Cash to deposit now', usd(0)),
        surplus < 0 ? kv('Or sell this many shares', nf(sharesToSell, 2)) : kv('Or sell this many shares', 'none'),
        '',
        sub('Equity at other prices'),
        tbl(['Price', 'Market value', 'Equity', 'Margin %'], [8, 13, 13, 10],
          [0.7, 0.85, 1, 1.15, 1.3].map((k) => {
            const p = buy * k;
            const mv = sh * p;
            const eq = mv - loan;
            return [usd(p), usd(mv), usd(eq), pct(safeDiv(eq, mv, 0) * 100)];
          })),
        '',
        'Call price = loan / (shares x (1 - maintenance margin)). With ' + pct(im, 0) + ' initial and ' + pct(mm, 0) + ' maintenance, a fall to ' + usd(callPrice) + ' triggers a call even though the stock is still above zero.',
        'Brokers can raise maintenance requirements on volatile stocks, which pushes the call price higher without any price move.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 40. Martingale ============ */
  add({
    id: 'martingale-strategy-calculator',
    name: 'Martingale Strategy Calculator',
    group: 'Trading Calculators',
    desc: 'Lay out a doubling bet sequence, the capital it needs and the real chance of ruin over many cycles.',
    fields: [
      F('base', 'Base bet ($)', 10),
      F('mult', 'Multiplier after a loss', 2),
      F('steps', 'Maximum consecutive steps', 8),
      F('bankroll', 'Bankroll ($)', 1000),
      F('win', 'Probability of winning each bet (%)', 50),
      F('payout', 'Payout ratio on a win', 1),
      F('cycles', 'Independent cycles to play', 50)
    ],
    run(v) {
      const base = Math.max(0, num(v.base, 10));
      const mult0 = clamp(num(v.mult, 2), 1, 10);
      const steps = clamp(Math.round(num(v.steps, 8)), 1, 30);
      const bank = Math.max(0, num(v.bankroll, 1000));
      const p = clamp(num(v.win, 50), 1, 99) / 100;
      const payout = clamp(num(v.payout, 1), 0.05, 20);
      const cycles = clamp(Math.round(num(v.cycles, 50)), 1, 10000);
      if (base <= 0) return 'Enter a base bet above zero.';
      if (bank < base) return 'The bankroll is smaller than the base bet: the first bet already risks ruin.';
      const q = 1 - p;
      let cum = 0, affordable = 0;
      const rows = [];
      for (let k = 1; k <= steps; k++) {
        const bet = base * Math.pow(mult0, k - 1);
        const priorLoss = cum;
        cum += bet;
        const profit = bet * payout - priorLoss;
        const canCover = cum <= bank + 1e-9;
        if (canCover) affordable = k;
        rows.push([String(k), usd(bet), usd(cum), usd(profit), canCover ? 'yes' : 'no']);
      }
      const maxLoss = base * (Math.pow(mult0, affordable) - 1) / Math.max(1e-9, mult0 - 1);
      const pWipe = Math.pow(q, affordable);
      let ev = 0;
      let cumPrev = 0;
      for (let k = 1; k <= affordable; k++) {
        const bet = base * Math.pow(mult0, k - 1);
        const profit = bet * payout - cumPrev;
        ev += Math.pow(q, k - 1) * p * profit;
        cumPrev += bet;
      }
      ev -= pWipe * cumPrev;
      const ruinCycle = pWipe;
      const ruinSeries = 1 - Math.pow(1 - ruinCycle, cycles);
      const expectedProfitPerCycle = ev;
      const out = [
        hd('Martingale Sequence'),
        kv('Base bet', usd(base)),
        kv('Multiplier', nf(mult0, 2) + 'x after each loss'),
        kv('Steps requested', nf(steps, 0)),
        kv('Steps the bankroll covers', nf(affordable, 0) + ' of ' + nf(steps, 0)),
        kv('Win probability per bet', pct(p * 100, 1)),
        kv('Payout ratio', nf(payout, 2) + ' per unit staked'),
        '',
        sub('Bet ladder'),
        tbl(['Step', 'Bet', 'Cumulative at risk', 'Profit if this wins', 'Affordable'], [5, 11, 18, 19, 11], rows),
        '',
        sub('Risk'),
        kv('Capital needed for ' + nf(affordable, 0) + ' steps', usd(maxLoss)),
        kv('Bankroll', usd(bank)),
        kv('Losing ' + nf(affordable, 0) + ' in a row', pct(pWipe * 100, 3)),
        kv('Probability of ruin over ' + nf(cycles, 0) + ' cycles', pct(ruinSeries * 100, 1)),
        kv('Expected value per cycle', usd(expectedProfitPerCycle, 3)),
        kv('Expected value over all cycles', usd(expectedProfitPerCycle * cycles, 2)),
        kv('Certain win per completed cycle', usd(base * payout, 2)),
        '',
        sub('Scale of the exposure'),
        tbl(['Step', 'Bet needed', 'Multiple of base'], [6, 14, 16],
          [5, 8, 10, 12].map((k) => [String(k), usd(base * Math.pow(mult0, k - 1), 0), mult(Math.pow(mult0, k - 1), 1)])),
        '',
        'The strategy wins small amounts often and loses the whole ladder rarely: expected value per cycle is ' + usd(expectedProfitPerCycle, 2) + ', and a ' + pct(ruinSeries * 100, 1) + ' ruin chance over ' + nf(cycles, 0) + ' cycles is far from safe.',
        'Table limits and finite bankrolls are exactly what turn a long losing streak into a total loss; the required bet grows exponentially.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 41. Option greeks ============ */
  add({
    id: 'option-greeks-calculator',
    name: 'Option Greeks Calculator',
    group: 'Trading Calculators',
    desc: 'Price a European option with Black-Scholes and show delta, gamma, theta, vega and rho.',
    fields: [
      F('spot', 'Underlying price ($)', 250),
      F('strike', 'Strike price ($)', 260),
      F('days', 'Days to expiry', 60),
      F('vol', 'Implied volatility (%)', 28),
      F('rate', 'Risk-free rate (%)', 4.5),
      F('div', 'Dividend yield (%)', 1),
      S('type', 'Option type', 'call', [
        { v: 'call', l: 'Call' },
        { v: 'put', l: 'Put' }
      ])
    ],
    run(v) {
      const S = Math.max(0.01, num(v.spot, 250));
      const K = Math.max(0.01, num(v.strike, 260));
      const days = clamp(num(v.days, 60), 0.5, 3650);
      const vol = clamp(num(v.vol, 28), 0.5, 400) / 100;
      const r = clamp(num(v.rate, 4.5), -20, 30) / 100;
      const q = clamp(num(v.div, 1), 0, 30) / 100;
      const isCall = v.type !== 'put';
      const t = days / 365;
      const st = Math.max(1e-8, vol * Math.sqrt(t));
      const d1 = (Math.log(S / K) + (r - q + vol * vol / 2) * t) / st;
      const d2 = d1 - st;
      const dfQ = Math.exp(-q * t);
      const dfR = Math.exp(-r * t);
      const price = isCall ? S * dfQ * ncdf(d1) - K * dfR * ncdf(d2) : K * dfR * ncdf(-d2) - S * dfQ * ncdf(-d1);
      const delta = isCall ? dfQ * ncdf(d1) : dfQ * (ncdf(d1) - 1);
      const gamma = dfQ * npdf(d1) / (S * st);
      const vega = S * dfQ * npdf(d1) * Math.sqrt(t) / 100;
      const theta = ((-S * dfQ * npdf(d1) * vol) / (2 * Math.sqrt(t)) - (isCall ? r * K * dfR * ncdf(d2) : -r * K * dfR * ncdf(-d2)) + (isCall ? q * S * dfQ * ncdf(d1) : -q * S * dfQ * ncdf(-d1))) / 365;
      const rho = (isCall ? K * t * dfR * ncdf(d2) : -K * t * dfR * ncdf(-d2)) / 100;
      const intrinsic = isCall ? Math.max(0, S - K) : Math.max(0, K - S);
      const probItm = isCall ? ncdf(d2) : ncdf(-d2);
      const out = [
        hd('Option Price and Greeks'),
        kv('Type', isCall ? 'European call' : 'European put'),
        kv('Spot / strike', usd(S) + ' / ' + usd(K)),
        kv('Days to expiry', nf(days, 0) + ' (' + nf(t, 4) + ' years)'),
        kv('Implied volatility', pct(vol * 100)),
        kv('Rate / dividend yield', pct(r * 100) + ' / ' + pct(q * 100)),
        '',
        sub('Value'),
        kv('Theoretical price', usd(price)),
        kv('Intrinsic value', usd(intrinsic)),
        kv('Time value', usd(Math.max(0, price - intrinsic))),
        kv('d1 / d2', nf(d1, 4) + ' / ' + nf(d2, 4)),
        kv('Chance of finishing in the money', pct(probItm * 100, 1)),
        kv('Break-even at expiry', usd(isCall ? K + price : K - price)),
        '',
        sub('Greeks'),
        tbl(['Greek', 'Value', 'Meaning'], [13, 12, 34], [
          ['Delta', nf(delta, 4), isCall ? 'share-equivalent exposure' : 'short exposure per share'],
          ['Gamma', nf(gamma, 5), 'delta change per $1 move'],
          ['Theta / day', usd(theta, 4), 'value lost per calendar day'],
          ['Vega / 1% vol', usd(vega, 4), 'gain per volatility point'],
          ['Rho / 1% rate', usd(rho, 4), 'gain per rate point']
        ]),
        '',
        sub('Scenario P/L (one contract = 100 shares)'),
        tbl(['Underlying', 'Option value', 'P/L per contract'], [12, 14, 17],
          [0.9, 0.95, 1, 1.05, 1.1].map((k) => {
            const s2 = S * k;
            const dd1 = (Math.log(s2 / K) + (r - q + vol * vol / 2) * t) / st;
            const dd2 = dd1 - st;
            const px = isCall ? s2 * dfQ * ncdf(dd1) - K * dfR * ncdf(dd2) : K * dfR * ncdf(-dd2) - s2 * dfQ * ncdf(-dd1);
            return [usd(s2), usd(px), (px - price >= 0 ? '+' : '') + usd((px - price) * 100)];
          })),
        '',
        'Theta is negative for long options and accelerates in the final weeks; gamma is largest near the money with little time left.',
        'Black-Scholes assumes lognormal prices, constant volatility and no early exercise, so American puts and dividend-heavy names price differently.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 42. Pivot points ============ */
  add({
    id: 'pivot-point-calculator',
    name: 'Pivot Point Calculator',
    group: 'Trading Calculators',
    desc: 'Calculate classic, Fibonacci, Woodie, Camarilla and DeMark pivot levels from one session of prices.',
    fields: [
      F('high', 'Previous high', 148.6),
      F('low', 'Previous low', 142.2),
      F('close', 'Previous close', 146.9),
      F('open', 'Previous open', 143.4)
    ],
    run(v) {
      const H = Math.max(0.0001, num(v.high, 148.6));
      const L = Math.max(0.0001, num(v.low, 142.2));
      const C = Math.max(0.0001, num(v.close, 146.9));
      const O = Math.max(0.0001, num(v.open, 143.4));
      if (H < L) return 'The high must be at or above the low. Check the previous session values.';
      const range = H - L;
      const pp = (H + L + C) / 3;
      const classic = { PP: pp, R1: 2 * pp - L, R2: pp + range, R3: H + 2 * (pp - L), S1: 2 * pp - H, S2: pp - range, S3: L - 2 * (H - pp) };
      const fib = { PP: pp, R1: pp + 0.382 * range, R2: pp + 0.618 * range, R3: pp + range, S1: pp - 0.382 * range, S2: pp - 0.618 * range, S3: pp - range };
      const woodie = { PP: (H + L + 2 * C) / 4, R1: 2 * ((H + L + 2 * C) / 4) - L, R2: (H + L + 2 * C) / 4 + range, S1: 2 * ((H + L + 2 * C) / 4) - H, S2: (H + L + 2 * C) / 4 - range };
      const cam = {
        PP: C, R1: C + range * 1.1 / 12, R2: C + range * 1.1 / 6, R3: C + range * 1.1 / 4, R4: C + range * 1.1 / 2,
        S1: C - range * 1.1 / 12, S2: C - range * 1.1 / 6, S3: C - range * 1.1 / 4, S4: C - range * 1.1 / 2
      };
      const X = C < O ? H + 2 * L + C : C > O ? 2 * H + L + C : H + L + 2 * C;
      const dm = { PP: X / 4, R1: X / 2 - L, S1: X / 2 - H };
      const fmtRow = (name, obj, keys) => [name].concat(keys.map((k) => (obj[k] === undefined ? '-' : nf(obj[k], 2))));
      const out = [
        hd('Pivot Points'),
        kv('Previous high / low', nf(H, 2) + ' / ' + nf(L, 2)),
        kv('Previous close / open', nf(C, 2) + ' / ' + nf(O, 2)),
        kv('Session range', nf(range, 2) + ' (' + pct(safeDiv(range, C, 0) * 100) + ' of close)'),
        kv('Close position in range', pct(safeDiv(C - L, range, 0) * 100, 1) + ' from the low'),
        '',
        sub('Classic (floor trader)'),
        tbl(['Level', 'Price', 'Distance from close'], [8, 11, 20],
          ['R3', 'R2', 'R1', 'PP', 'S1', 'S2', 'S3'].map((k) => [k, nf(classic[k], 2), (classic[k] - C >= 0 ? '+' : '') + nf(classic[k] - C, 2)])),
        '',
        sub('Fibonacci'),
        tbl(['Level', 'Price'], [8, 11], ['R3', 'R2', 'R1', 'PP', 'S1', 'S2', 'S3'].map((k) => [k, nf(fib[k], 2)])),
        '',
        sub('Woodie'),
        tbl(['Level', 'Price'], [8, 11], ['R2', 'R1', 'PP', 'S1', 'S2'].map((k) => [k, nf(woodie[k], 2)])),
        '',
        sub('Camarilla'),
        tbl(['Level', 'Price'], [8, 11], ['R4', 'R3', 'R2', 'R1', 'PP', 'S1', 'S2', 'S3', 'S4'].map((k) => [k, nf(cam[k], 2)])),
        '',
        sub('DeMark'),
        tbl(['Level', 'Price'], [8, 11], ['R1', 'PP', 'S1'].map((k) => [k, nf(dm[k], 2)])),
        '',
        sub('All pivots at a glance'),
        tbl(['Method', 'S2', 'S1', 'PP', 'R1', 'R2'], [13, 9, 9, 9, 9, 9], [
          fmtRow('Classic', classic, ['S2', 'S1', 'PP', 'R1', 'R2']),
          fmtRow('Fibonacci', fib, ['S2', 'S1', 'PP', 'R1', 'R2']),
          fmtRow('Woodie', woodie, ['S2', 'S1', 'PP', 'R1', 'R2']),
          fmtRow('Camarilla', cam, ['S2', 'S1', 'PP', 'R1', 'R2'])
        ]),
        '',
        'Price above the pivot favours buyers with R1 as the first target; below it, S1 is the first support. Camarilla levels are used for reversal trades near R3/S3, not as trend signals.',
        'Pivots are computed from the previous session only, so they reset every day and work best on liquid instruments with clean daily ranges.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 43. Risk of ruin ============ */
  add({
    id: 'risk-of-ruin-calculator',
    name: 'Risk of Ruin Calculator',
    group: 'Trading Calculators',
    desc: 'Estimate the probability of losing a set share of capital from win rate, payoff ratio and risk per trade.',
    fields: [
      F('win', 'Win rate (%)', 52),
      F('payoff', 'Average win / average loss', 1.6),
      F('risk', 'Risk per trade (% of capital)', 2),
      F('capital', 'Starting capital ($)', 25000),
      F('ruin', 'Ruin level (% of capital left)', 50),
      F('trades', 'Trades to model', 200)
    ],
    run(v) {
      const p = clamp(num(v.win, 52), 0.5, 99.5) / 100;
      const b = clamp(num(v.payoff, 1.6), 0.05, 20);
      const fRaw = clamp(num(v.risk, 2), 0.01, 100);
      const cap = Math.max(1, num(v.capital, 25000));
      const ruinPct = clamp(num(v.ruin, 50), 1, 99);
      const trades = clamp(Math.round(num(v.trades, 200)), 1, 100000);
      if (fRaw >= 100) return 'Risk per trade must be below 100% of capital.';
      const f = fRaw / 100;
      const q = 1 - p;
      const edge = p * b - q;
      const kelly = clamp(p - q / b, -1, 1);
      const winLog = Math.log(1 + f * b);
      const lossLog = Math.log(Math.max(1e-9, 1 - f));
      const mu = p * winLog + q * lossLog;
      const spread = winLog - lossLog;
      const sigma2 = p * q * spread * spread;
      const ruinFrac = ruinPct / 100;
      let ror;
      if (mu <= 0) ror = 1;
      else if (sigma2 <= 1e-12) ror = 0;
      else ror = Math.min(1, Math.exp(2 * mu * Math.log(ruinFrac) / sigma2));
      const streak = f < 1 ? Math.ceil(Math.log(ruinFrac) / Math.log(1 - f)) : 999;
      const streakProb = Math.pow(q, streak);
      const rows = [0.5, 1, 2, 3, 5, 10].map((rp) => {
        const ff = rp / 100;
        const wl = Math.log(1 + ff * b);
        const ll = Math.log(Math.max(1e-9, 1 - ff));
        const m2 = p * wl + q * ll;
        const s2 = p * q * (wl - ll) * (wl - ll);
        const rr = m2 <= 0 ? 1 : Math.min(1, Math.exp(2 * m2 * Math.log(ruinFrac) / Math.max(1e-12, s2)));
        const vsK = kelly > 0 ? nf(safeDiv(rp / 100, kelly, 0), 2) + 'x' : 'none';
        return [pct(rp, 1), vsK, pct(m2 * 100, 3), pct(rr * 100, 2)];
      });
      const evPerTrade = cap * f * edge;
      const terminal = cap * Math.pow(1 + f * edge, trades);
      const out = [
        hd('Risk of Ruin'),
        kv('Win rate', pct(p * 100, 1)),
        kv('Payoff ratio', nf(b, 2) + ' to 1'),
        kv('Risk per trade', pct(f * 100, 2) + ' of capital = ' + usd(cap * f)),
        kv('Ruin level', pct(ruinPct, 0) + ' of capital = ' + usd(cap * ruinFrac)),
        '',
        sub('Edge'),
        kv('Expected value per trade', usd(evPerTrade) + ' (' + pct(edge * 100, 2) + ' of risk)'),
        kv('Kelly optimal risk', pct(kelly * 100, 1)),
        kv('Your risk vs Kelly', kelly > 0 ? nf(safeDiv(f, kelly, 0), 2) + 'x Kelly' : 'no positive edge - Kelly is negative'),
        kv('Geometric growth per trade', pct(mu * 100, 4)),
        kv('Volatility of log returns', pct(Math.sqrt(sigma2) * 100, 3)),
        '',
        sub('Ruin estimate'),
        kv('Ruin probability (diffusion)', pct(ror * 100, 2)),
        kv('Consecutive losses to ruin', nf(streak, 0)),
        kv('Chance of that streak', pct(streakProb * 100, 3)),
        kv('Streak chance over ' + nf(trades, 0) + ' trades', pct((1 - Math.pow(1 - streakProb, trades)) * 100, 2)),
        kv('Expected capital after ' + nf(trades, 0) + ' trades', mu <= 0 ? 'below the ruin level at this edge' : usd(terminal, 0)),
        '',
        sub('Risk per trade comparison'),
        tbl(['Risk %', 'vs Kelly', 'Growth/trade', 'Ruin chance'], [8, 10, 13, 13], rows),
        '',
        ror > 0.2
          ? 'A ' + pct(ror * 100, 1) + ' ruin chance is too high: cutting risk per trade toward ' + pct(Math.max(0.25, Math.min(kelly * 100, f * 100) * 0.5), 1) + ' lowers it sharply because ruin scales exponentially with position size.'
          : ror > 0.005
            ? 'At ' + pct(f * 100, 2) + ' risk the model puts ruin at ' + pct(ror * 100, 2) + '; the dominant risk is a losing streak rather than the average trade.'
            : 'At ' + pct(f * 100, 2) + ' risk ruin is effectively nil in this model: the real exposure is drawdown along the way, not a wipe-out.',
        'The estimate uses a lognormal diffusion of trade outcomes and assumes constant risk per trade; fat tails and correlated losses make real ruin more likely than this number.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 44. CAPM ============ */
  add({
    id: 'capm-calculator',
    name: 'CAPM Calculator',
    group: 'Valuation Calculators',
    desc: 'Find the required return on equity from beta, the risk-free rate and the market return, plus alpha.',
    fields: [
      F('rf', 'Risk-free rate (%)', 4.3),
      F('beta', 'Beta', 1.25),
      F('market', 'Expected market return (%)', 9.5),
      F('actual', 'Actual or forecast return (%)', 12),
      F('div', 'Dividend yield (%)', 1.8)
    ],
    run(v) {
      const rf = clamp(num(v.rf, 4.3), -5, 25);
      const beta = clamp(num(v.beta, 1.25), -3, 5);
      const rm = clamp(num(v.market, 9.5), -20, 40);
      const actual = num(v.actual, 12);
      const dy = clamp(num(v.div, 1.8), 0, 25);
      const erp = rm - rf;
      const capm = rf + beta * erp;
      const alpha = actual - capm;
      const rows = [-0.5, 0, 0.5, 1, 1.5, 2].map((bb) => [nf(bb, 2), pct(rf + bb * erp), pct((rf + bb * erp) * 2, 2)]);
      const out = [
        hd('CAPM Required Return'),
        kv('Risk-free rate', pct(rf)),
        kv('Market return', pct(rm)),
        kv('Equity risk premium', pct(erp)),
        kv('Beta', nf(beta, 3)),
        '',
        sub('Cost of equity'),
        kv('Required return', pct(capm, 3)),
        kv('Risk premium for this beta', pct(beta * erp, 3)),
        kv('Beta contribution vs market', pct((beta - 1) * erp, 3)),
        '',
        sub('Versus your expectation'),
        kv('Actual / forecast return', pct(actual)),
        kv('Alpha', (alpha >= 0 ? '+' : '') + pct(alpha, 2)),
        alpha >= 0 ? kv('Verdict', 'expected return beats the risk-adjusted requirement') : kv('Verdict', 'expected return falls short of the risk-adjusted requirement'),
        kv('Return including dividend yield', pct(capm + dy, 2)),
        kv('Excess return over risk-free', pct(capm - rf, 2)),
        '',
        sub('Required return by beta'),
        tbl(['Beta', 'Required return', 'Required over 2 yrs'], [7, 15, 18], rows),
        '',
        sub('Break-even beta'),
        kv('Beta implied by your return', nf(safeDiv(actual - rf, erp, 0), 3)),
        beta > 1 ? 'A beta of ' + nf(beta, 2) + ' means this stock should earn ' + pct(capm) + ' to compensate for its extra market risk.' : beta < 1 ? 'A beta of ' + nf(beta, 2) + ' means less market risk than average, so a lower required return than the market.' : 'Beta of 1 means the required return equals the market return.',
        'CAPM uses one factor only: company-specific risk is assumed diversifiable and earns no premium, and the market return is an expectation, not a fact.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 45. P/E ratio ============ */
  add({
    id: 'p-e-ratio-calculator',
    name: 'P/E Ratio Calculator',
    group: 'Valuation Calculators',
    desc: 'Compute trailing and forward P/E, earnings yield, PEG and the price implied by a peer multiple.',
    fields: [
      F('price', 'Share price ($)', 148),
      F('eps', 'Earnings per share - trailing ($)', 6.2),
      F('growth', 'Expected EPS growth (% a year)', 12),
      F('sector', 'Peer or sector P/E', 22),
      F('payout', 'Dividend payout ratio (%)', 35)
    ],
    run(v) {
      const price = Math.max(0.01, num(v.price, 148));
      const eps = num(v.eps, 6.2);
      const g = clamp(num(v.growth, 12), -50, 100);
      const sector = clamp(num(v.sector, 22), 0.1, 200);
      const payout = clamp(num(v.payout, 35), 0, 100);
      if (eps <= 0) return 'Earnings per share must be positive for a P/E ratio; a loss-making company has no meaningful multiple.';
      const pe = price / eps;
      const ey = eps / price * 100;
      const peg = safeDiv(pe, g, 0);
      const implied = sector * eps;
      const forwardEps = eps * (1 + g / 100);
      const forwardPe = price / forwardEps;
      const yearsToEarn = price / eps;
      const fairOnGrowth = Math.abs(g) < 0.01 ? pe : pe;
      const out = [
        hd('P/E Ratio Analysis'),
        kv('Share price', usd(price)),
        kv('Trailing EPS', usd(eps)),
        kv('Trailing P/E', mult(pe)),
        kv('Earnings yield', pct(ey)),
        kv('Forward EPS in a year', usd(forwardEps)),
        kv('Forward P/E', mult(forwardPe)),
        '',
        sub('Growth-adjusted'),
        kv('Expected EPS growth', pct(g, 1)),
        kv('PEG ratio', nf(peg, 2)),
        peg > 0 && peg < 1 ? kv('PEG verdict', 'cheap relative to growth') : peg >= 1 && peg < 2 ? kv('PEG verdict', 'priced roughly in line with growth') : kv('PEG verdict', 'growth already priced in or growth is too low'),
        kv('P/E held for 5 years', mult(pe)),
        kv('Price in 5 years at P/E ' + nf(pe, 1), usd(eps * Math.pow(1 + g / 100, 5) * pe)),
        '',
        sub('Peer comparison'),
        kv('Peer / sector P/E', mult(sector)),
        kv('Implied price at peer P/E', usd(implied)),
        kv('Upside / downside', (implied - price >= 0 ? '+' : '') + pct(safeDiv(implied - price, price, 0) * 100)),
        kv('Premium / discount to peers', pct(safeDiv(pe, sector, 0) * 100 - 100)),
        '',
        sub('P/E ladder'),
        tbl(['EPS', 'Price at P/E ' + nf(pe, 1), 'Price at peer P/E'], [10, 17, 18],
          [eps * 0.8, eps, eps * 1.2].map((e) => [usd(e), usd(e * pe), usd(e * sector)])),
        '',
        kv('Years of earnings in the price', nf(yearsToEarn, 1)),
        kv('Dividends covered by earnings', payout > 0 ? nf(safeDiv(100, payout, 0), 2) + 'x' : 'no dividend'),
        '',
        pe > sector * 1.25 ? 'The stock trades at a ' + pct(safeDiv(pe, sector, 0) * 100 - 100, 1) + ' premium to peers: growth has to justify it.' : pe < sector * 0.8 ? 'The stock trades below its peer group, which can mean value or a warning about earnings quality.' : 'The multiple is close to the peer group.',
        'Trailing EPS uses reported profit; one-off gains, buybacks and accounting changes can distort a single-year multiple.'
      ];
      return out.join('\n');
    }
  });

  /* ============ 46. Price to book ============ */
  add({
    id: 'price-to-book-ratio-calculator',
    name: 'Price to Book Ratio Calculator',
    group: 'Valuation Calculators',
    desc: 'Compare market price with book value per share, and test the P/B that ROE and growth can justify.',
    fields: [
      F('price', 'Share price ($)', 42.5),
      F('bvps', 'Book value per share ($)', 18.4),
      F('roe', 'Return on equity (%)', 16),
      F('growth', 'Sustainable growth (%)', 6),
      F('required', 'Required return (%)', 10)
    ],
    run(v) {
      const price = Math.max(0.01, num(v.price, 42.5));
      const bvps = Math.max(0.01, num(v.bvps, 18.4));
      const roe = clamp(num(v.roe, 16), -50, 100) / 100;
      const g = clamp(num(v.growth, 6), -20, 30) / 100;
      const req = clamp(num(v.required, 10), 1, 40) / 100;
      const pb = price / bvps;
      const mbRatio = pb;
      const valid = req > g;
      const justified = valid ? (roe - g) / (req - g) : 0;
      const impliedPrice = justified * bvps;
      const na = 'n/a (required return must exceed growth)';
      const earnings = bvps * roe;
      const pe = safeDiv(price, earnings, 0);
      const out = [
        hd('Price to Book'),
        kv('Share price', usd(price)),
        kv('Book value per share', usd(bvps)),
        kv('Price to book', mult(pb)),
        kv('Market value added per share', usd(price - bvps)),
        kv('Book value multiple', mult(mbRatio)),
        '',
        sub('What the multiple implies'),
        kv('ROE', pct(roe * 100, 1)),
        kv('Sustainable growth', pct(g * 100, 1)),
        kv('Required return', pct(req * 100, 1)),
        kv('Justified P/B', valid ? nf(justified, 3) : na),
        kv('Justified price', valid ? usd(impliedPrice) : na),
        kv('Gap to market price', valid ? (impliedPrice - price >= 0 ? '+' : '') + pct(safeDiv(impliedPrice - price, price, 0) * 100) : na),
        '',
        sub('Cross-checks'),
        kv('Implied EPS from ROE x BVPS', usd(earnings)),
        kv('Implied P/E', mult(pe)),
        kv('Earnings yield', pct(safeDiv(earnings, price, 0) * 100)),
        kv('P/B if ROE equals required return', mult(1)),
        kv('P/B at a 20% ROE', valid ? nf((0.2 - g) / (req - g), 2) : na),
        '',
        sub('P/B by ROE'),
        tbl(['ROE', 'Justified P/B', 'Justified price'], [8, 14, 15],
          [0.08, 0.12, 0.16, 0.2, 0.25].map((r) => (valid ? [pct(r * 100, 0), nf((r - g) / (req - g), 2), usd((r - g) / (req - g) * bvps)] : [pct(r * 100, 0), 'n/a', 'n/a']))),
        '',
        !valid
          ? 'The justified P/B formula needs a required return above sustainable growth; with ' + pct(req * 100, 1) + ' against ' + pct(g * 100, 1) + ' the Gordon model has no finite answer. Raise the required return or lower growth.'
          : pb > justified * 1.15 ? 'The market pays ' + mult(pb) + ' for book value against a justified ' + mult(justified) + ': ROE must hold above ' + pct(roe * 100, 1) + ' to support it.' : pb < justified * 0.85 ? 'The stock trades below its justified P/B; check whether ROE is sustainable or the book value is impaired.' : 'Price to book is close to what the current ROE and growth can justify.',
        'Book value ignores intangible assets and historical cost, so P/B is most useful for banks, insurers and asset-heavy businesses rather than software or brands.'
      ];
      return out.join('\n');
    }
  });
})();
