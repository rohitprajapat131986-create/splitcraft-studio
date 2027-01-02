(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B17_HELPERS;
  const add = window.B17_ADD;
  const G = 'Finance & Business (B17)';

  const n = (x, d = 0) => {
    if (typeof x === 'number') return Number.isFinite(x) ? x : d;
    const p = parseFloat(String(x == null ? '' : x).replace(/[^0-9eE+.\-]/g, ''));
    return Number.isFinite(p) ? p : d;
  };
  const div = (a, b, d = 0) => (b === 0 || !Number.isFinite(b) ? d : a / b);
  const fix = (x, d = 2) => (Number.isFinite(x) ? x : 0).toFixed(d);
  const usd = (x, d = 2) => {
    const val = Number.isFinite(x) ? x : 0;
    const body = Math.abs(val).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    return (val < 0 ? '-$' : '$') + body;
  };
  const pct = (x, d = 2) => fix((Number.isFinite(x) ? x : 0) * 100, d) + '%';
  const padR = (s, w) => String(s).padEnd(w);
  const padL = (s, w) => String(s).padStart(w);
  const brk = (inc, brackets) => {
    let tax = 0;
    let last = 0;
    for (let i = 0; i < brackets.length; i++) {
      const up = brackets[i][0];
      const rate = brackets[i][1];
      if (inc > last) tax += (Math.min(inc, up) - last) * rate;
      last = up;
      if (inc <= up) break;
    }
    return tax;
  };
  const marginal = (inc, brackets) => {
    for (let i = 0; i < brackets.length; i++) if (inc <= brackets[i][0]) return brackets[i][1];
    return brackets[brackets.length - 1][1];
  };
  const pmt = (P, i, k) => (i === 0 ? P / k : (P * i) / (1 - Math.pow(1 + i, -k)));
  const SINGLE = [[11925, 0.10], [48475, 0.12], [103350, 0.22], [197300, 0.24], [250525, 0.32], [626350, 0.35], [Infinity, 0.37]];
  const MARRIED = [[23850, 0.10], [96950, 0.12], [206700, 0.22], [394600, 0.24], [501050, 0.32], [751600, 0.35], [Infinity, 0.37]];

  add({
    id: 'b17-1099-tax-calculator',
    group: G,
    cat: 'math',
    name: '1099 Tax Calculator',
    desc: 'Estimate self-employment tax and federal income tax owed on 1099 contractor profit.',
    fields: [
      { k: 'net', l: 'Net self-employment profit ($)', t: 'number', v: 120000 },
      { k: 'status', l: 'Filing status', t: 'select', v: 'single', opts: [{ v: 'single', l: 'Single' }, { v: 'married', l: 'Married filing jointly' }] },
      { k: 'w2', l: 'Other W-2 wages ($)', t: 'number', v: 0 },
      { k: 'state', l: 'State income tax rate (%)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const net = Math.max(0, n(v.net));
      const married = v.status === 'married';
      const w2 = Math.max(0, n(v.w2));
      const stateRate = Math.max(0, n(v.state)) / 100;
      const seBase = net * 0.9235;
      const ssRoom = Math.max(0, 176100 - Math.min(w2, 176100));
      const ssTax = Math.min(seBase, ssRoom) * 0.124;
      const medicare = seBase * 0.029;
      const addl = Math.max(0, seBase + w2 - (married ? 250000 : 200000)) * 0.009;
      const seTax = ssTax + medicare + addl;
      const agi = net - seTax / 2 + w2;
      const taxable = Math.max(0, agi - (married ? 30000 : 15000));
      const fedTax = brk(taxable, married ? MARRIED : SINGLE);
      const stateTax = taxable * stateRate;
      const total = seTax + fedTax + stateTax;
      const out = [
        '1099 / self-employment tax estimate',
        '-----------------------------------',
        `Net business profit:        ${usd(net)}`,
        `Other wages:                ${usd(w2)}`,
        `SE tax base (92.35%):       ${usd(seBase)}`,
        `Social Security (12.4%):    ${usd(ssTax)}`,
        `Medicare (2.9%):            ${usd(medicare)}`,
        `Additional Medicare (0.9%): ${usd(addl)}`,
        `Total self-employment tax:  ${usd(seTax)}`,
        `Adjusted gross income:      ${usd(agi)}`,
        `Taxable income:             ${usd(taxable)}`,
        `Federal income tax:         ${usd(fedTax)}`,
        `State income tax:           ${usd(stateTax)}`,
        `TOTAL TAX:                  ${usd(total)}`,
        '',
        `Effective rate:            ${pct(div(total, net + w2))}`,
        `Marginal federal bracket:  ${pct(marginal(taxable, married ? MARRIED : SINGLE), 0)}`,
        `Estimated take-home:       ${usd(net + w2 - total)}`,
        '',
        'Uses 2025 federal brackets, the standard deduction and the',
        '$176,100 Social Security wage base. Half of SE tax is',
        'deducted before income tax is applied.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-3d-print-cost-calculator',
    group: G,
    cat: 'math',
    name: '3D Print Cost Calculator',
    desc: 'Work out filament, power and labour cost for a print and a marked-up selling price.',
    fields: [
      { k: 'grams', l: 'Model weight (g)', t: 'number', v: 150 },
      { k: 'spool', l: 'Spool price ($)', t: 'number', v: 24 },
      { k: 'spoolWeight', l: 'Spool weight (g)', t: 'number', v: 1000 },
      { k: 'hours', l: 'Print time (hours)', t: 'number', v: 6 },
      { k: 'watts', l: 'Printer draw (W)', t: 'number', v: 120 },
      { k: 'kwh', l: 'Electricity price ($/kWh)', t: 'number', v: 0.16 },
      { k: 'minutes', l: 'Finishing labour (min)', t: 'number', v: 10 },
      { k: 'wage', l: 'Labour rate ($/hour)', t: 'number', v: 18 },
      { k: 'fail', l: 'Failure / waste allowance (%)', t: 'number', v: 5 },
      { k: 'markup', l: 'Markup on cost (%)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const grams = Math.max(0, n(v.grams));
      const spool = Math.max(0, n(v.spool));
      const spoolWeight = Math.max(1, n(v.spoolWeight, 1000));
      const hours = Math.max(0, n(v.hours));
      const watts = Math.max(0, n(v.watts));
      const kwh = Math.max(0, n(v.kwh));
      const minutes = Math.max(0, n(v.minutes));
      const wage = Math.max(0, n(v.wage));
      const fail = Math.max(0, n(v.fail));
      const markup = n(v.markup);
      const perGram = spool / spoolWeight;
      const material = grams * perGram;
      const waste = material * (fail / 100);
      const energy = (watts * hours) / 1000 * kwh;
      const labour = (minutes / 60) * wage;
      const cost = material + waste + energy + labour;
      const price = cost * (1 + markup / 100);
      const out = [
        '3D print job cost',
        '-----------------',
        `Filament:         ${fix(grams, 1)} g at ${usd(perGram, 3)}/g = ${usd(material)}`,
        `Waste allowance:  ${usd(waste)} (${fix(fail, 1)}%)`,
        `Machine time:     ${fix(hours, 2)} h, ${fix((watts * hours) / 1000, 3)} kWh = ${usd(energy)}`,
        `Finishing labour: ${fix(minutes, 0)} min at ${usd(wage, 2)}/h = ${usd(labour)}`,
        `TOTAL COST:       ${usd(cost)}`,
        '',
        `Suggested price (${fix(markup, 0)}% markup): ${usd(price)}`,
        `Profit per print: ${usd(price - cost)}`,
        `Cost per gram:    ${usd(div(cost, grams), 3)}`,
        `Machine time is worth ${usd(div(price, Math.max(hours, 0.01)), 2)} per hour at this price`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-401-k-calculator',
    group: G,
    cat: 'math',
    name: '401 K Calculator',
    desc: 'Project a 401(k) balance from salary deferrals, employer match and market return.',
    fields: [
      { k: 'salary', l: 'Annual salary ($)', t: 'number', v: 85000 },
      { k: 'contrib', l: 'Your contribution (% of pay)', t: 'number', v: 10 },
      { k: 'matchRate', l: 'Employer match (% of each dollar)', t: 'number', v: 50 },
      { k: 'matchLimit', l: 'Match applies up to (% of pay)', t: 'number', v: 6 },
      { k: 'balance', l: 'Current balance ($)', t: 'number', v: 25000 },
      { k: 'years', l: 'Years until retirement', t: 'number', v: 25 },
      { k: 'ret', l: 'Expected annual return (%)', t: 'number', v: 7 }
    ],
    run: (v) => {
      const salary = Math.max(0, n(v.salary));
      const cp = Math.max(0, n(v.contrib));
      const matchRate = Math.max(0, n(v.matchRate));
      const limit = Math.max(0, n(v.matchLimit));
      const balance = Math.max(0, n(v.balance));
      const years = Math.max(1, n(v.years, 1));
      const ret = n(v.ret) / 100;
      const employee = salary * (cp / 100);
      const match = salary * (Math.min(cp, limit) / 100) * (matchRate / 100);
      const monthly = (employee + match) / 12;
      const r = ret / 12;
      const N = Math.round(years * 12);
      const growth = Math.pow(1 + r, N);
      const fv = balance * growth + (r === 0 ? monthly * N : monthly * ((growth - 1) / r));
      const contributed = balance + (employee + match) * years;
      const out = [
        '401(k) projection',
        '-----------------',
        `Salary:                  ${usd(salary, 0)}`,
        `Your deferral:           ${fix(cp, 1)}% = ${usd(employee, 0)}/year`,
        `Employer match:          ${usd(match, 0)}/year (${fix(matchRate, 0)}% on the first ${fix(limit, 1)}% of pay)`,
        `Total going in yearly:   ${usd(employee + match, 0)}`,
        `Starting balance:        ${usd(balance, 0)}`,
        `Assumed return:          ${fix(ret * 100, 2)}% for ${fix(years, 0)} years`,
        '',
        `PROJECTED BALANCE:       ${usd(fv, 0)}`,
        `  Your contributions:    ${usd(balance + employee * years, 0)}`,
        `  Employer match:        ${usd(match * years, 0)}`,
        `  Investment growth:     ${usd(fv - contributed, 0)}`,
        '',
        `Multiple of money put in: ${fix(div(fv, contributed), 2)}x`,
        'Contributions are assumed to be spread monthly and to grow',
        'at the same steady rate.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-529-college-savings-calculator',
    group: G,
    cat: 'math',
    name: '529 College Savings Calculator',
    desc: 'Compare a 529 plan projection with inflated college costs and the monthly gap.',
    fields: [
      { k: 'current', l: 'Current 529 balance ($)', t: 'number', v: 5000 },
      { k: 'monthly', l: 'Monthly contribution ($)', t: 'number', v: 200 },
      { k: 'years', l: 'Years until college starts', t: 'number', v: 15 },
      { k: 'ret', l: 'Expected annual return (%)', t: 'number', v: 6 },
      { k: 'cost', l: 'Annual college cost today ($)', t: 'number', v: 25000 },
      { k: 'infl', l: 'College cost inflation (%)', t: 'number', v: 5 },
      { k: 'study', l: 'Years of college', t: 'number', v: 4 }
    ],
    run: (v) => {
      const current = Math.max(0, n(v.current));
      const monthly = Math.max(0, n(v.monthly));
      const years = Math.max(0, n(v.years));
      const ret = n(v.ret) / 100;
      const cost = Math.max(0, n(v.cost));
      const infl = n(v.infl) / 100;
      const study = Math.min(10, Math.max(1, Math.round(n(v.study, 4))));
      const r = ret / 12;
      const N = Math.round(years * 12);
      const growth = Math.pow(1 + r, N);
      const bal = current * growth + (r === 0 ? monthly * N : monthly * ((growth - 1) / r));
      const firstYear = cost * Math.pow(1 + infl, years);
      let totalCost = 0;
      for (let k = 0; k < study; k++) totalCost += firstYear * Math.pow(1 + infl, k);
      const gap = totalCost - bal;
      const needMonthly = years <= 0 ? gap : div((totalCost - current * growth) * r, growth - 1);
      const out = [
        '529 college savings projection',
        '------------------------------',
        `Projected balance in ${fix(years, 0)} years: ${usd(bal, 0)}`,
        `  from ${usd(current, 0)} today plus ${usd(monthly, 0)}/month`,
        '',
        `First college year (future $): ${usd(firstYear, 0)}`,
        `Total ${study}-year cost:             ${usd(totalCost, 0)}`,
        '',
        gap > 0 ? `SHORTFALL:                    ${usd(gap, 0)}` : `SURPLUS:                      ${usd(-gap, 0)}`,
        `Share of cost covered:        ${pct(div(bal, totalCost))}`,
        `Monthly needed to fully fund: ${usd(Math.max(0, needMonthly), 0)}`,
        '',
        'Assumes contributions are monthly, returns are steady, and',
        'costs inflate once per year at the rate entered.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-amortization-calculator',
    group: G,
    cat: 'math',
    name: 'Amortization Calculator',
    desc: 'Monthly payment, total interest and a year-by-year amortization table.',
    fields: [
      { k: 'amount', l: 'Loan amount ($)', t: 'number', v: 250000 },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: 6.5 },
      { k: 'years', l: 'Term (years)', t: 'number', v: 30 },
      { k: 'extra', l: 'Extra monthly principal ($)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const P = Math.max(0, n(v.amount));
      const annual = Math.max(0, n(v.rate));
      const years = Math.min(50, Math.max(1, Math.round(n(v.years, 1))));
      const extra = Math.max(0, n(v.extra));
      const i = annual / 1200;
      const k = years * 12;
      const base = pmt(P, i, k);
      const pay = base + extra;
      let bal = P;
      let totalInt = 0;
      let months = 0;
      let yearInt = 0;
      let yearPrin = 0;
      const rows = [];
      for (let m = 1; m <= 1200; m++) {
        if (bal <= 0.005) break;
        const interest = bal * i;
        let principal = pay - interest;
        if (principal <= 0) {
          rows.push('Payment is smaller than the monthly interest charge.');
          break;
        }
        if (principal > bal) principal = bal;
        bal -= principal;
        totalInt += interest;
        yearInt += interest;
        yearPrin += principal;
        months = m;
        if (m % 12 === 0 || bal <= 0.005) {
          const yr = Math.ceil(m / 12);
          if (yr <= 5 || yr % 5 === 0 || bal <= 0.005) {
            rows.push(`${padR('Year ' + yr, 9)}${padL(usd(yearInt, 0), 12)}${padL(usd(yearPrin, 0), 12)}${padL(usd(bal, 0), 14)}`);
          }
          yearInt = 0;
          yearPrin = 0;
        }
      }
      const out = [
        'Amortization summary',
        '--------------------',
        `Loan amount:        ${usd(P, 0)}`,
        `Rate / term:        ${fix(annual, 3)}% over ${years} years`,
        `Monthly payment:    ${usd(pay, 2)}${extra > 0 ? ` (${usd(base, 2)} + ${usd(extra, 2)} extra)` : ''}`,
        `Payoff time:         ${Math.floor(months / 12)} yr ${months % 12} mo`,
        `Total interest:     ${usd(totalInt, 0)}`,
        `Total paid:         ${usd(P + totalInt, 0)}`,
        '',
        `${padR('Period', 9)}${padL('Interest', 12)}${padL('Principal', 12)}${padL('Balance', 14)}`,
        ...rows
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-appliance-energy-cost-calculator',
    group: G,
    cat: 'math',
    name: 'Appliance Energy Cost Calculator',
    desc: 'Convert an appliance wattage and usage hours into daily, monthly and yearly electricity cost.',
    fields: [
      { k: 'watts', l: 'Power rating (W)', t: 'number', v: 1500 },
      { k: 'hours', l: 'Hours used per day', t: 'number', v: 2 },
      { k: 'days', l: 'Days used per month', t: 'number', v: 30 },
      { k: 'rate', l: 'Electricity price ($/kWh)', t: 'number', v: 0.16 },
      { k: 'qty', l: 'Number of units', t: 'number', v: 1 }
    ],
    run: (v) => {
      const watts = Math.max(0, n(v.watts));
      const hours = Math.max(0, n(v.hours));
      const days = Math.min(31, Math.max(0, n(v.days)));
      const rate = Math.max(0, n(v.rate));
      const qty = Math.max(1, Math.round(n(v.qty, 1)));
      const kwhDay = (watts * hours * qty) / 1000;
      const kwhMonth = kwhDay * days;
      const costMonth = kwhMonth * rate;
      const out = [
        'Appliance energy cost',
        '---------------------',
        `${qty} unit(s) at ${fix(watts, 0)} W for ${fix(hours, 2)} h/day, ${fix(days, 0)} days/month`,
        `Energy per day:    ${fix(kwhDay, 3)} kWh`,
        `Energy per month:  ${fix(kwhMonth, 2)} kWh`,
        `Energy per year:   ${fix(kwhMonth * 12, 1)} kWh`,
        '',
        `Cost per day:      ${usd(kwhDay * rate, 2)}`,
        `Cost per month:    ${usd(costMonth, 2)}`,
        `Cost per year:     ${usd(costMonth * 12, 2)}`,
        `Cost per hour:     ${usd((watts / 1000) * rate, 3)}`,
        '',
        `At ${usd(rate, 2)}/kWh every 100 W run for one hour costs ${usd(rate * 0.1, 3)}.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-apr-calculator',
    group: G,
    cat: 'math',
    name: 'APR Calculator',
    desc: 'Find the true annual percentage rate once upfront fees are taken out of the loan proceeds.',
    fields: [
      { k: 'amount', l: 'Loan amount ($)', t: 'number', v: 20000 },
      { k: 'rate', l: 'Quoted interest rate (%)', t: 'number', v: 8 },
      { k: 'months', l: 'Term (months)', t: 'number', v: 60 },
      { k: 'fees', l: 'Upfront fees ($)', t: 'number', v: 500 }
    ],
    run: (v) => {
      const P = Math.max(1, n(v.amount, 1));
      const rate = Math.max(0, n(v.rate));
      const months = Math.max(1, Math.round(n(v.months, 1)));
      const fees = Math.max(0, n(v.fees));
      const i0 = rate / 1200;
      const pay = pmt(P, i0, months);
      const net = Math.max(1, P - fees);
      const pv = (i) => (i <= 0 ? pay * months : (pay * (1 - Math.pow(1 + i, -months))) / i);
      let lo = 0;
      let hi = 1;
      for (let s = 0; s < 200; s++) {
        const mid = (lo + hi) / 2;
        if (pv(mid) > net) lo = mid;
        else hi = mid;
      }
      const im = (lo + hi) / 2;
      const apr = im * 12;
      const ear = Math.pow(1 + im, 12) - 1;
      const totalPaid = pay * months;
      const out = [
        'APR from fees',
        '-------------',
        `Loan amount:          ${usd(P, 2)}`,
        `Upfront fees:         ${usd(fees, 2)}`,
        `Cash actually received: ${usd(net, 2)}`,
        `Quoted rate:          ${fix(rate, 3)}%`,
        `Monthly payment:      ${usd(pay, 2)} for ${months} months`,
        '',
        `APR (nominal):        ${fix(apr * 100, 3)}%`,
        `Effective annual rate:${' '}${fix(ear * 100, 3)}%`,
        `Total of payments:    ${usd(totalPaid, 2)}`,
        `Total cost of credit: ${usd(totalPaid - P + fees, 2)}`,
        '',
        `Paying ${usd(fees, 0)} of fees raises the cost of borrowing from`,
        `${fix(rate, 2)}% to ${fix(apr * 100, 2)}% a year.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-arm-mortgage-calculator',
    group: G,
    cat: 'math',
    name: 'ARM Mortgage Calculator',
    desc: 'Adjustable-rate mortgage payments before and after the first rate reset, including caps.',
    fields: [
      { k: 'loan', l: 'Loan amount ($)', t: 'number', v: 400000 },
      { k: 'rate', l: 'Initial rate (%)', t: 'number', v: 6 },
      { k: 'fixed', l: 'Fixed period (years)', t: 'number', v: 5 },
      { k: 'index', l: 'Index rate at reset (%)', t: 'number', v: 4.5 },
      { k: 'margin', l: 'Lender margin (%)', t: 'number', v: 2.5 },
      { k: 'cap', l: 'Periodic cap (%)', t: 'number', v: 2 },
      { k: 'lifetime', l: 'Lifetime cap (%)', t: 'number', v: 6 },
      { k: 'years', l: 'Full term (years)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const P = Math.max(0, n(v.loan));
      const r0 = Math.max(0, n(v.rate)) / 100;
      const fixed = Math.max(0, Math.round(n(v.fixed)));
      const index = Math.max(0, n(v.index)) / 100;
      const margin = Math.max(0, n(v.margin)) / 100;
      const capP = Math.max(0, n(v.cap)) / 100;
      const capL = Math.max(0, n(v.lifetime)) / 100;
      const term = Math.min(40, Math.max(1, Math.round(n(v.years, 30))));
      const k = term * 12;
      const i0 = r0 / 12;
      const pay0 = pmt(P, i0, k);
      const m = Math.min(fixed * 12, k);
      const g = Math.pow(1 + i0, m);
      const bal = i0 === 0 ? P - pay0 * m : P * g - pay0 * ((g - 1) / i0);
      const rem = Math.max(1, k - m);
      const fully = index + margin;
      const r1 = Math.min(fully, r0 + capP, r0 + capL);
      const pay1 = pmt(bal, r1 / 12, rem);
      const rMax = r0 + capL;
      const payMax = pmt(bal, rMax / 12, rem);
      const out = [
        'Adjustable-rate mortgage',
        '------------------------',
        `Loan:                 ${usd(P, 0)}`,
        `Fixed period:         ${fixed} years at ${fix(r0 * 100, 3)}%`,
        `Payment in years 1-${fixed}: ${usd(pay0, 2)}`,
        `Balance at first reset: ${usd(bal, 0)}`,
        `Fully indexed rate:   ${fix(fully * 100, 3)}% (index ${fix(index * 100, 2)}% + margin ${fix(margin * 100, 2)}%)`,
        `First reset rate:     ${fix(r1 * 100, 3)}% (capped at +${fix(capP * 100, 1)}%)`,
        `Payment after reset:  ${usd(pay1, 2)}  (${pay0 > 0 ? (pay1 > pay0 ? '+' : '') + fix(100 * (pay1 / pay0 - 1), 1) : '0'}%)`,
        '',
        `Lifetime ceiling:     ${fix(rMax * 100, 2)}%`,
        `Worst-case payment:   ${usd(payMax, 2)}`,
        `Extra monthly cost at the ceiling: ${usd(payMax - pay0, 2)}`,
        '',
        'The resets assumed here happen once, at the end of the fixed',
        'period; later resets follow the index subject to the same caps.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-australia-income-tax-calculator',
    group: G,
    cat: 'math',
    name: 'Australia Income Tax Calculator',
    desc: 'Australian resident income tax with the Medicare levy and the low income tax offset.',
    fields: [
      { k: 'income', l: 'Taxable income ($AUD)', t: 'number', v: 120000 },
      { k: 'resident', l: 'Residency', t: 'select', v: 'resident', opts: [{ v: 'resident', l: 'Resident' }, { v: 'foreign', l: 'Foreign resident' }] },
      { k: 'medicare', l: 'Medicare levy', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'Include (2%)' }, { v: 'no', l: 'Exempt' }] }
    ],
    run: (v) => {
      const income = Math.max(0, n(v.income));
      const resident = v.resident !== 'foreign';
      const brackets = resident
        ? [[18200, 0], [45000, 0.16], [135000, 0.30], [190000, 0.37], [Infinity, 0.45]]
        : [[0, 0.30], [135000, 0.37], [190000, 0.45], [Infinity, 0.45]];
      const gross = brk(income, brackets);
      let lito = 0;
      if (resident) {
        if (income <= 37500) lito = 700;
        else if (income <= 45000) lito = 700 - 0.05 * (income - 37500);
        else if (income <= 66667) lito = 325 - 0.015 * (income - 45000);
        lito = Math.min(700, Math.max(0, lito));
      }
      const tax = Math.max(0, gross - lito);
      const levy = v.medicare === 'no' ? 0 : income * 0.02;
      const total = tax + levy;
      const out = [
        'Australian income tax',
        '---------------------',
        `Taxable income:        ${usd(income, 0)}`,
        `Tax on income:         ${usd(gross, 0)}`,
        lito > 0 ? `Low income tax offset: -${usd(lito, 0)}` : 'Low income tax offset: none at this income',
        `Income tax after offset: ${usd(tax, 0)}`,
        `Medicare levy:         ${usd(levy, 0)}`,
        `TOTAL TAX:             ${usd(total, 0)}`,
        '',
        `Net income:            ${usd(income - total, 0)}`,
        `Average tax rate:      ${pct(div(total, income))}`,
        `Marginal rate:         ${pct(marginal(income, brackets) + (levy > 0 ? 0.02 : 0), 0)}`,
        '',
        'Resident scale used: nil to $18,200, 16% to $45,000,',
        '30% to $135,000, 37% to $190,000, 45% above. The 2%',
        'Medicare levy excludes the low-income reduction.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-bike-gear-ratio-calculator',
    group: G,
    cat: 'math',
    name: 'Bike Gear Ratio Calculator',
    desc: 'Chainring to cog ratio, gear inches, rollout and road speed at a given cadence.',
    fields: [
      { k: 'chainring', l: 'Chainring teeth', t: 'number', v: 50 },
      { k: 'cog', l: 'Rear cog teeth', t: 'number', v: 16 },
      { k: 'wheel', l: 'Wheel diameter incl. tyre (mm)', t: 'number', v: 700 },
      { k: 'cadence', l: 'Cadence (rpm)', t: 'number', v: 90 }
    ],
    run: (v) => {
      const ring = Math.max(1, n(v.chainring, 1));
      const cog = Math.max(1, n(v.cog, 1));
      const wheel = Math.max(1, n(v.wheel, 700));
      const cad = Math.max(0, n(v.cadence));
      const ratio = ring / cog;
      const circ = Math.PI * (wheel / 1000);
      const inches = ratio * (wheel / 25.4);
      const develop = ratio * circ;
      const speed = (cad * develop * 60) / 1000;
      const out = [
        'Bike gearing',
        '------------',
        `${fix(ring, 0)}T chainring / ${fix(cog, 0)}T cog`,
        `Gear ratio:      ${fix(ratio, 2)}:1  (rear wheel turns ${fix(ratio, 2)} times per crank turn)`,
        `Gear inches:     ${fix(inches, 1)}"`,
        `Development:     ${fix(develop, 2)} m per crank revolution`,
        `Wheel rollout:   ${fix(circ, 3)} m (${fix(wheel, 0)} mm diameter)`,
        '',
        `Speed at ${fix(cad, 0)} rpm: ${fix(speed, 1)} km/h (${fix(speed * 0.621371, 1)} mph)`,
        `Speed at 60 rpm:  ${fix((60 * develop * 60) / 1000, 1)} km/h`,
        `Speed at 110 rpm: ${fix((110 * develop * 60) / 1000, 1)} km/h`,
        `Cadence for 30 km/h: ${fix(div(30, develop * 0.06), 0)} rpm`,
        '',
        'Lower gear inches climb easier; higher gear inches go faster',
        'for the same pedal cadence.'
      ];
      return out.join('\n');
    }
  });

  const bondPrice = (F, cRate, y, years, f) => {
    const n = Math.max(1, Math.round(years * f));
    const c = (F * cRate) / f;
    const r = y / f;
    let p = 0;
    for (let t = 1; t <= n; t++) p += c / Math.pow(1 + r, t);
    return p + F / Math.pow(1 + r, n);
  };
  const solveYtm = (target, F, cRate, years, f) => {
    let lo = -0.9;
    let hi = 2;
    for (let s = 0; s < 300; s++) {
      const mid = (lo + hi) / 2;
      if (bondPrice(F, cRate, mid, years, f) > target) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };

  add({
    id: 'b17-bitcoin-investment-calculator',
    group: G,
    cat: 'math',
    name: 'Bitcoin Investment Calculator',
    desc: 'Coins bought, proceeds after fees, profit and break-even price for a bitcoin position.',
    fields: [
      { k: 'invested', l: 'Amount invested ($)', t: 'number', v: 5000 },
      { k: 'buy', l: 'Buy price per BTC ($)', t: 'number', v: 42000 },
      { k: 'sell', l: 'Sell price per BTC ($)', t: 'number', v: 68000 },
      { k: 'fee', l: 'Trading fee each side (%)', t: 'number', v: 0.5 }
    ],
    run: (v) => {
      const invested = Math.max(0, n(v.invested));
      const buy = Math.max(0.01, n(v.buy, 1));
      const sell = Math.max(0, n(v.sell));
      const fee = Math.min(50, Math.max(0, n(v.fee))) / 100;
      const coins = (invested * (1 - fee)) / buy;
      const gross = coins * sell;
      const proceeds = gross * (1 - fee);
      const profit = proceeds - invested;
      const breakeven = div(buy, (1 - fee) * (1 - fee), buy);
      const out = [
        'Bitcoin investment',
        '------------------',
        `Invested:            ${usd(invested, 2)}`,
        `Buy price:           ${usd(buy, 2)} per BTC`,
        `Coins accumulated:   ${fix(coins, 8)} BTC`,
        `Effective entry:     ${usd(div(invested, coins), 2)} per BTC after fees`,
        '',
        `Sell price:          ${usd(sell, 2)} per BTC`,
        `Gross value:         ${usd(gross, 2)}`,
        `Net proceeds:        ${usd(proceeds, 2)}`,
        `PROFIT / LOSS:       ${usd(profit, 2)}`,
        `Return on investment:${' '}${pct(div(profit, invested))}`,
        '',
        `Break-even sale price: ${usd(breakeven, 2)}`,
        `Price move needed to break even: ${pct(div(breakeven - buy, buy))}`,
        '',
        `For every 1% move in BTC price the position moves about ${usd(invested * 0.01, 2)}.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-biweekly-mortgage-payment-calculator',
    group: G,
    cat: 'math',
    name: 'Biweekly Mortgage Payment Calculator',
    desc: 'Compare a monthly mortgage with accelerated biweekly payments and the interest saved.',
    fields: [
      { k: 'loan', l: 'Loan amount ($)', t: 'number', v: 300000 },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: 6.5 },
      { k: 'years', l: 'Term (years)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const P = Math.max(0, n(v.loan));
      const rate = Math.max(0, n(v.rate));
      const years = Math.min(50, Math.max(1, Math.round(n(v.years, 30))));
      const k = years * 12;
      const im = rate / 1200;
      const monthly = pmt(P, im, k);
      const bi = monthly / 2;
      const ib = rate / 2600;
      let bal = P;
      let periods = 0;
      let interestB = 0;
      for (let s = 1; s <= 3000; s++) {
        if (bal <= 0.005) break;
        const interest = bal * ib;
        let principal = bi - interest;
        if (principal <= 0) break;
        if (principal > bal) principal = bal;
        bal -= principal;
        interestB += interest;
        periods = s;
      }
      const interestM = monthly * k - P;
      const out = [
        'Monthly vs biweekly mortgage',
        '----------------------------',
        `Loan:                ${usd(P, 0)} at ${fix(rate, 3)}% over ${years} years`,
        `Monthly payment:     ${usd(monthly, 2)}  x 12 = ${usd(monthly * 12, 0)} a year`,
        `Biweekly payment:    ${usd(bi, 2)}  x 26 = ${usd(bi * 26, 0)} a year`,
        `Extra paid yearly:   ${usd(bi * 26 - monthly * 12, 0)} (one extra monthly payment)`,
        '',
        `Biweekly payoff:     ${Math.floor(periods / 26)} yr ${Math.floor((periods % 26) / (26 / 12))} mo`,
        `Monthly interest:    ${usd(interestM, 0)}`,
        `Biweekly interest:   ${usd(interestB, 0)}`,
        `INTEREST SAVED:      ${usd(interestM - interestB, 0)}`,
        `Time saved:          ${fix((k - periods / (26 / 12)) / 12, 1)} years`,
        '',
        'Biweekly payments are half the monthly amount paid every two',
        'weeks, which equals 13 full monthly payments per year.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-boat-loan-calculator',
    group: G,
    cat: 'math',
    name: 'Boat Loan Calculator',
    desc: 'Monthly payment, total interest and full cost of a boat financed with a down payment.',
    fields: [
      { k: 'price', l: 'Boat price ($)', t: 'number', v: 45000 },
      { k: 'down', l: 'Down payment ($)', t: 'number', v: 9000 },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: 7.25 },
      { k: 'years', l: 'Loan term (years)', t: 'number', v: 10 },
      { k: 'fees', l: 'Dealer / document fees ($)', t: 'number', v: 500 }
    ],
    run: (v) => {
      const price = Math.max(0, n(v.price));
      const down = Math.max(0, n(v.down));
      const rate = Math.max(0, n(v.rate));
      const years = Math.min(40, Math.max(1, n(v.years, 10)));
      const fees = Math.max(0, n(v.fees));
      const financed = Math.max(0, price - down) + fees;
      const k = Math.round(years * 12);
      const i = rate / 1200;
      const pay = pmt(financed, i, k);
      const total = pay * k;
      const out = [
        'Boat loan',
        '---------',
        `Boat price:            ${usd(price, 0)}`,
        `Down payment:          ${usd(down, 0)} (${pct(div(down, price))})`,
        `Fees added:            ${usd(fees, 0)}`,
        `Amount financed:       ${usd(financed, 0)}`,
        `Rate / term:           ${fix(rate, 2)}% over ${fix(years, 1)} years`,
        '',
        `Monthly payment:       ${usd(pay, 2)}`,
        `Total of payments:     ${usd(total, 0)}`,
        `Total interest:        ${usd(total - financed, 0)}`,
        `Cash needed at signing:${' '}${usd(down + fees, 0)}`,
        `All-in cost of the boat: ${usd(total + down, 0)}`,
        '',
        `Interest adds ${pct(div(total - financed, financed))} to the amount borrowed.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-bond-convexity-calculator',
    group: G,
    cat: 'math',
    name: 'Bond Convexity Calculator',
    desc: 'Price, duration and convexity of a coupon bond with an estimated price change for a yield shift.',
    fields: [
      { k: 'face', l: 'Face value ($)', t: 'number', v: 1000 },
      { k: 'coupon', l: 'Annual coupon rate (%)', t: 'number', v: 6 },
      { k: 'ytm', l: 'Yield to maturity (%)', t: 'number', v: 5 },
      { k: 'years', l: 'Years to maturity', t: 'number', v: 10 },
      { k: 'freq', l: 'Coupons per year', t: 'select', v: '2', opts: [{ v: '1', l: 'Annual' }, { v: '2', l: 'Semi-annual' }, { v: '4', l: 'Quarterly' }] },
      { k: 'shift', l: 'Yield shift to test (bp)', t: 'number', v: 100 }
    ],
    run: (v) => {
      const F = Math.max(0.01, n(v.face, 1000));
      const cRate = n(v.coupon) / 100;
      const y = n(v.ytm) / 100;
      const years = Math.min(100, Math.max(0.5, n(v.years, 1)));
      const f = Math.max(1, Math.round(n(v.freq, 2)));
      const shift = n(v.shift);
      const N = Math.max(1, Math.round(years * f));
      const c = (F * cRate) / f;
      const r = y / f;
      let price = 0;
      let wsum = 0;
      let conv = 0;
      for (let t = 1; t <= N; t++) {
        const cf = t === N ? c + F : c;
        const pv = cf / Math.pow(1 + r, t);
        price += pv;
        wsum += t * pv;
        conv += t * (t + 1) * pv;
      }
      conv = conv / (price * Math.pow(1 + r, 2) * f * f);
      const mac = wsum / price / f;
      const mod = mac / (1 + r);
      const dy = shift / 10000;
      const estPct = -mod * dy + 0.5 * conv * dy * dy;
      const newPrice = bondPrice(F, cRate, y + dy, years, f);
      const out = [
        'Bond convexity',
        '--------------',
        `Face ${usd(F, 0)}, coupon ${fix(cRate * 100, 3)}%, yield ${fix(y * 100, 3)}%, ${fix(years, 1)} yr, ${f}x coupons`,
        `Coupon per period:   ${usd(c, 2)}`,
        `Price:               ${usd(price, 4)}`,
        `Macaulay duration:   ${fix(mac, 4)} years`,
        `Modified duration:   ${fix(mod, 4)}`,
        `CONVEXITY:           ${fix(conv, 4)} years squared`,
        '',
        `Yield shift tested:  ${fix(shift, 0)} basis points`,
        `Duration effect:     ${pct(-mod * dy)}`,
        `Convexity effect:    ${pct(0.5 * conv * dy * dy)}`,
        `Estimated change:    ${pct(estPct)}`,
        `Repriced exactly:    ${usd(newPrice, 4)} (${pct(div(newPrice - price, price))})`,
        `Dollar value change: ${usd(newPrice - price, 2)}`,
        '',
        'Convexity measures how duration itself changes as yields move;',
        'higher convexity means a larger gain for a yield fall and a',
        'smaller loss for a yield rise.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-bond-duration-calculator-macaulay-modified',
    group: G,
    cat: 'math',
    name: 'Bond Duration Calculator Macaulay Modified',
    desc: 'Macaulay and modified duration plus dollar duration for a fixed-coupon bond.',
    fields: [
      { k: 'face', l: 'Face value ($)', t: 'number', v: 1000 },
      { k: 'coupon', l: 'Annual coupon rate (%)', t: 'number', v: 6 },
      { k: 'ytm', l: 'Yield to maturity (%)', t: 'number', v: 5 },
      { k: 'years', l: 'Years to maturity', t: 'number', v: 10 },
      { k: 'freq', l: 'Coupons per year', t: 'select', v: '2', opts: [{ v: '1', l: 'Annual' }, { v: '2', l: 'Semi-annual' }, { v: '4', l: 'Quarterly' }] }
    ],
    run: (v) => {
      const F = Math.max(0.01, n(v.face, 1000));
      const cRate = n(v.coupon) / 100;
      const y = n(v.ytm) / 100;
      const years = Math.min(100, Math.max(0.25, n(v.years, 1)));
      const f = Math.max(1, Math.round(n(v.freq, 2)));
      const N = Math.max(1, Math.round(years * f));
      const c = (F * cRate) / f;
      const r = y / f;
      let price = 0;
      let wsum = 0;
      const rows = [];
      for (let t = 1; t <= N; t++) {
        const cf = t === N ? c + F : c;
        const pv = cf / Math.pow(1 + r, t);
        price += pv;
        wsum += t * pv;
        if (t <= 4 || t === N) rows.push(`${padR('Period ' + t, 11)}${padL(usd(cf, 2), 10)}${padL(fix(t / f, 2) + ' yr', 9)}${padL(usd(pv, 2), 12)}`);
      }
      const mac = wsum / price / f;
      const mod = mac / (1 + r);
      const out = [
        'Bond duration',
        '-------------',
        `Price:               ${usd(price, 4)}`,
        `Macaulay duration:   ${fix(mac, 4)} years`,
        `Modified duration:   ${fix(mod, 4)}`,
        `Dollar duration:     ${usd((mod * price) / 100, 4)} per 1% yield move`,
        `DV01:                ${usd((mod * price) / 10000, 4)} per basis point`,
        '',
        `${padR('Cash flow', 11)}${padL('Amount', 10)}${padL('Time', 9)}${padL('PV', 12)}`,
        ...rows,
        '',
        `A 1% rise in yield implies roughly a ${pct(-mod * 0.01)} price change`,
        `before convexity, i.e. about ${usd(-mod * 0.01 * price, 2)} on this position.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-bond-equivalent-yield-calculator',
    group: G,
    cat: 'math',
    name: 'Bond Equivalent Yield Calculator',
    desc: 'Compare a discount-basis T-bill quote with bond equivalent, money market and effective yields.',
    fields: [
      { k: 'face', l: 'Face value ($)', t: 'number', v: 1000 },
      { k: 'price', l: 'Purchase price ($)', t: 'number', v: 980 },
      { k: 'days', l: 'Days to maturity', t: 'number', v: 182 }
    ],
    run: (v) => {
      const F = Math.max(0.01, n(v.face, 1000));
      const P = Math.max(0.01, n(v.price, 1));
      const days = Math.max(1, n(v.days, 1));
      const gain = F - P;
      const bey = (gain / P) * (365 / days);
      const dYield = (gain / F) * (360 / days);
      const mmYield = (gain / P) * (360 / days);
      const ear = Math.pow(1 + div(gain, P), 365 / days) - 1;
      const out = [
        'Bond equivalent yield',
        '---------------------',
        `Price ${usd(P, 2)} for ${usd(F, 0)} face in ${fix(days, 0)} days`,
        `Discount:            ${usd(gain, 2)}`,
        '',
        `Bank discount yield: ${pct(dYield, 3)}`,
        `Money market yield:  ${pct(mmYield, 3)}`,
        `BOND EQUIVALENT YIELD: ${pct(bey, 3)}`,
        `Effective annual yield: ${pct(ear, 3)}`,
        '',
        `Holding period return: ${pct(div(gain, P), 3)}`,
        `BEY on a 365-day basis: ${pct(bey, 3)}`,
        '',
        'BEY uses the purchase price as the base and a 365-day year,',
        'which makes a discount security comparable with a coupon bond.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-bond-yield-calculator',
    group: G,
    cat: 'math',
    name: 'Bond Yield Calculator',
    desc: 'Current yield, capital gains yield and the standard approximation of yield to maturity.',
    fields: [
      { k: 'face', l: 'Face value ($)', t: 'number', v: 1000 },
      { k: 'coupon', l: 'Annual coupon rate (%)', t: 'number', v: 6 },
      { k: 'price', l: 'Market price ($)', t: 'number', v: 950 },
      { k: 'years', l: 'Years to maturity', t: 'number', v: 10 }
    ],
    run: (v) => {
      const F = Math.max(0.01, n(v.face, 1000));
      const cRate = n(v.coupon) / 100;
      const P = Math.max(0.01, n(v.price, 1));
      const years = Math.min(100, Math.max(0.1, n(v.years, 1)));
      const annualCoupon = F * cRate;
      const current = annualCoupon / P;
      const capGain = (F - P) / P / years;
      const approx = div(annualCoupon + (F - P) / years, (F + P) / 2);
      const exact = solveYtm(P, F, cRate, years, 2);
      const out = [
        'Bond yield',
        '----------',
        `Coupon:            ${usd(annualCoupon, 2)} a year on ${usd(F, 0)} face`,
        `Price:             ${usd(P, 2)}`,
        `Current yield:     ${pct(current, 3)}`,
        `Capital gains yield: ${pct(capGain, 3)}`,
        `Approximate YTM:   ${pct(approx, 3)}`,
        `Exact YTM:         ${pct(exact, 3)}`,
        '',
        `Price relationship: bond trades at a ${P < F ? 'discount' : P > F ? 'premium' : 'par'}`,
        `Premium / discount: ${usd(P - F, 2)} (${pct(div(P - F, F), 3)})`,
        '',
        'Current yield ignores the pull to par; the approximate YTM',
        'spreads the capital gain or loss over the remaining life.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-bond-yield-to-maturity-calculator',
    group: G,
    cat: 'math',
    name: 'Bond Yield To Maturity Calculator',
    desc: 'Solve the exact yield to maturity of a coupon bond from its price by iteration.',
    fields: [
      { k: 'face', l: 'Face value ($)', t: 'number', v: 1000 },
      { k: 'coupon', l: 'Annual coupon rate (%)', t: 'number', v: 5 },
      { k: 'price', l: 'Price paid ($)', t: 'number', v: 925 },
      { k: 'years', l: 'Years to maturity', t: 'number', v: 8 },
      { k: 'freq', l: 'Coupons per year', t: 'select', v: '2', opts: [{ v: '1', l: 'Annual' }, { v: '2', l: 'Semi-annual' }] }
    ],
    run: (v) => {
      const F = Math.max(0.01, n(v.face, 1000));
      const cRate = n(v.coupon) / 100;
      const P = Math.max(0.01, n(v.price, 1));
      const years = Math.min(100, Math.max(0.25, n(v.years, 1)));
      const f = Math.max(1, Math.round(n(v.freq, 2)));
      const N = Math.max(1, Math.round(years * f));
      const ytm = solveYtm(P, F, cRate, years, f);
      const check = bondPrice(F, cRate, ytm, years, f);
      const totalCoupons = F * cRate * years;
      const out = [
        'Yield to maturity',
        '-----------------',
        `${usd(F, 0)} face, ${fix(cRate * 100, 3)}% coupon, ${fix(years, 1)} years, ${f} coupons a year`,
        `Price paid:        ${usd(P, 2)}`,
        `Coupons received:  ${usd(totalCoupons, 2)}`,
        '',
        `YIELD TO MATURITY: ${pct(ytm, 4)}`,
        `Per period rate:   ${pct(ytm / f, 4)} for ${N} periods`,
        `Price check:       ${usd(check, 2)}`,
        '',
        `Total return if held: ${usd(totalCoupons + F - P, 2)}`,
        `Annualised holding return: ${pct(div(totalCoupons + F - P, P) / years, 3)}`,
        '',
        'YTM assumes every coupon is reinvested at the same yield'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-break-even-calculator',
    group: G,
    cat: 'math',
    name: 'Break Even Calculator',
    desc: 'Break-even units and revenue from fixed costs, price and variable cost per unit.',
    fields: [
      { k: 'fixed', l: 'Fixed costs ($)', t: 'number', v: 10000 },
      { k: 'price', l: 'Price per unit ($)', t: 'number', v: 50 },
      { k: 'variable', l: 'Variable cost per unit ($)', t: 'number', v: 30 },
      { k: 'target', l: 'Expected units sold', t: 'number', v: 800 }
    ],
    run: (v) => {
      const fixed = Math.max(0, n(v.fixed));
      const price = n(v.price);
      const variable = n(v.variable);
      const units = Math.max(0, n(v.target));
      const cm = price - variable;
      const beUnits = cm > 0 ? fixed / cm : Infinity;
      const beRevenue = beUnits * price;
      const profit = units * cm - fixed;
      const out = [
        'Break-even analysis',
        '-------------------',
        `Contribution margin per unit: ${usd(cm, 2)}`,
        `Contribution margin ratio:    ${pct(div(cm, price))}`,
        '',
        cm > 0
          ? `BREAK-EVEN UNITS:   ${fix(Math.ceil(beUnits), 0)}`
          : 'BREAK-EVEN UNITS:   never, price does not cover variable cost',
        cm > 0 ? `BREAK-EVEN REVENUE: ${usd(Math.ceil(beUnits) * price, 0)}` : 'BREAK-EVEN REVENUE: not reachable',
        `Fixed costs recovered at: ${fix(div(fixed, cm), 1)} units`,
        '',
        `At ${fix(units, 0)} units:`,
        `  Revenue:            ${usd(units * price, 0)}`,
        `  Variable costs:     ${usd(units * variable, 0)}`,
        `  Fixed costs:        ${usd(fixed, 0)}`,
        `  Profit:             ${usd(profit, 0)}`,
        `  Margin of safety:   ${cm > 0 ? fix(units - beUnits, 0) + ' units' : 'n/a'}`,
        '',
        `Target profit of ${usd(5000, 0)} needs ${cm > 0 ? fix(Math.ceil((fixed + 5000) / cm), 0) : 'n/a'} units.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-budget-calculator',
    group: G,
    cat: 'math',
    name: 'Budget Calculator',
    desc: 'Split monthly income across spending categories and check it against the 50/30/20 rule.',
    fields: [
      { k: 'income', l: 'Monthly take-home income ($)', t: 'number', v: 6000 },
      { k: 'housing', l: 'Housing ($)', t: 'number', v: 1800 },
      { k: 'food', l: 'Food and groceries ($)', t: 'number', v: 600 },
      { k: 'transport', l: 'Transport ($)', t: 'number', v: 400 },
      { k: 'utilities', l: 'Utilities and bills ($)', t: 'number', v: 250 },
      { k: 'savings', l: 'Savings and investing ($)', t: 'number', v: 600 },
      { k: 'other', l: 'Other spending ($)', t: 'number', v: 500 }
    ],
    run: (v) => {
      const income = Math.max(0, n(v.income));
      const housing = Math.max(0, n(v.housing));
      const food = Math.max(0, n(v.food));
      const transport = Math.max(0, n(v.transport));
      const utilities = Math.max(0, n(v.utilities));
      const savings = Math.max(0, n(v.savings));
      const other = Math.max(0, n(v.other));
      const needs = housing + food + transport + utilities;
      const wants = other;
      const spent = needs + wants + savings;
      const left = income - spent;
      const out = [
        'Monthly budget',
        '--------------',
        `Income:            ${usd(income, 0)}`,
        `Needs:             ${usd(needs, 0)}  (${pct(div(needs, income))})`,
        `Wants:             ${usd(wants, 0)}  (${pct(div(wants, income))})`,
        `Savings:           ${usd(savings, 0)}  (${pct(div(savings, income))})`,
        `Total allocated:   ${usd(spent, 0)}`,
        left >= 0 ? `UNALLOCATED:       ${usd(left, 0)}` : `OVERSPENT BY:      ${usd(-left, 0)}`,
        '',
        '50/30/20 benchmark',
        `  Needs target:    ${usd(income * 0.5, 0)}  actual ${usd(needs, 0)}`,
        `  Wants target:    ${usd(income * 0.3, 0)}  actual ${usd(wants, 0)}`,
        `  Savings target:  ${usd(income * 0.2, 0)}  actual ${usd(savings, 0)}`,
        '',
        `Housing is ${pct(div(housing, income))} of income; lenders usually`,
        'look for 28% or less on housing and 36% on total debt.',
        `Annual savings at this rate: ${usd(savings * 12, 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-business-loan-calculator',
    group: G,
    cat: 'math',
    name: 'Business Loan Calculator',
    desc: 'Payment, total interest and true cost of a business loan including origination fees.',
    fields: [
      { k: 'amount', l: 'Loan amount ($)', t: 'number', v: 150000 },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: 9 },
      { k: 'years', l: 'Term (years)', t: 'number', v: 7 },
      { k: 'orig', l: 'Origination fee (%)', t: 'number', v: 1 },
      { k: 'monthly', l: 'Monthly account fee ($)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const P = Math.max(0, n(v.amount));
      const rate = Math.max(0, n(v.rate));
      const years = Math.max(1, n(v.years, 1));
      const orig = Math.max(0, n(v.orig)) / 100;
      const feeM = Math.max(0, n(v.monthly));
      const k = Math.round(years * 12);
      const i = rate / 1200;
      const pay = pmt(P, i, k);
      const origFee = P * orig;
      const total = pay * k + feeM * k;
      const net = P - origFee;
      const pv = (x) => (x <= 0 ? (pay + feeM) * k : (pay + feeM) * (1 - Math.pow(1 + x, -k)) / x);
      let lo = 0;
      let hi = 1;
      for (let s = 0; s < 200; s++) {
        const mid = (lo + hi) / 2;
        if (pv(mid) > net) lo = mid;
        else hi = mid;
      }
      const apr = ((lo + hi) / 2) * 12;
      const out = [
        'Business loan',
        '-------------',
        `Amount:               ${usd(P, 0)}`,
        `Rate / term:          ${fix(rate, 3)}% over ${fix(years, 1)} years (${k} payments)`,
        `Origination fee:      ${usd(origFee, 0)} (${fix(orig * 100, 2)}%)`,
        `Monthly account fee:  ${usd(feeM, 2)}`,
        '',
        `Monthly payment:      ${usd(pay, 2)}`,
        `Total interest:       ${usd(pay * k - P, 0)}`,
        `Total fees:           ${usd(origFee + feeM * k, 0)}`,
        `TOTAL REPAYMENT:      ${usd(total, 0)}`,
        '',
        `Net cash received:    ${usd(net, 0)}`,
        `All-in APR:           ${pct(apr, 3)}`,
        `Cost per $1 borrowed: ${usd(div(total - P, P), 3)}`,
        '',
        'Cash flow check: the loan only works if the asset or project',
        'it funds earns more than the all-in APR above.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-business-valuation-calculator',
    group: G,
    cat: 'math',
    name: 'Business Valuation Calculator',
    desc: 'Value a small business with revenue multiples, EBITDA multiples and a five-year DCF.',
    fields: [
      { k: 'revenue', l: 'Annual revenue ($)', t: 'number', v: 1200000 },
      { k: 'ebitda', l: 'Annual EBITDA ($)', t: 'number', v: 240000 },
      { k: 'revMult', l: 'Revenue multiple', t: 'number', v: 1.2 },
      { k: 'ebitdaMult', l: 'EBITDA multiple', t: 'number', v: 6 },
      { k: 'growth', l: 'Expected annual growth (%)', t: 'number', v: 8 },
      { k: 'discount', l: 'Discount rate (%)', t: 'number', v: 18 },
      { k: 'years', l: 'DCF horizon (years)', t: 'number', v: 5 },
      { k: 'exitMult', l: 'Exit EBITDA multiple', t: 'number', v: 6 }
    ],
    run: (v) => {
      const revenue = Math.max(0, n(v.revenue));
      const ebitda = Math.max(0, n(v.ebitda));
      const revMult = Math.max(0, n(v.revMult));
      const ebitdaMult = Math.max(0, n(v.ebitdaMult));
      const growth = n(v.growth) / 100;
      const disc = Math.max(0.001, n(v.discount, 18) / 100);
      const years = Math.max(1, Math.round(n(v.years, 5)));
      const exitMult = Math.max(0, n(v.exitMult));
      const byRevenue = revenue * revMult;
      const byEbitda = ebitda * ebitdaMult;
      let pv = 0;
      let cash = ebitda;
      for (let t = 1; t <= years; t++) {
        cash = ebitda * Math.pow(1 + growth, t);
        pv += cash / Math.pow(1 + disc, t);
      }
      const terminal = cash * exitMult;
      const pvTerminal = terminal / Math.pow(1 + disc, years);
      const dcf = pv + pvTerminal;
      const vals = [byRevenue, byEbitda, dcf].filter((x) => Number.isFinite(x) && x > 0);
      const lo = Math.min(...vals);
      const hi = Math.max(...vals);
      const out = [
        'Business valuation',
        '------------------',
        `Revenue:              ${usd(revenue, 0)}`,
        `EBITDA:               ${usd(ebitda, 0)} (${pct(div(ebitda, revenue))} margin)`,
        '',
        `Revenue multiple:     ${fix(revMult, 2)}x = ${usd(byRevenue, 0)}`,
        `EBITDA multiple:      ${fix(ebitdaMult, 1)}x = ${usd(byEbitda, 0)}`,
        `DCF (${years} yr + exit): ${usd(dcf, 0)}`,
        `  PV of cash flows:   ${usd(pv, 0)}`,
        `  PV of exit value:   ${usd(pvTerminal, 0)}`,
        '',
        `INDICATIVE RANGE:     ${usd(lo, 0)} to ${usd(hi, 0)}`,
        `Midpoint:             ${usd((lo + hi) / 2, 0)}`,
        `Implied EBITDA multiple at midpoint: ${fix(div((lo + hi) / 2, ebitda), 2)}x`,
        '',
        `Terminal year EBITDA: ${usd(cash, 0)} at ${fix(exitMult, 1)}x exit`,
        'DCF uses EBITDA as a cash-flow proxy and discounts yearly.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-canada-income-tax-calculator',
    group: G,
    cat: 'math',
    name: 'Canada Income Tax Calculator',
    desc: 'Federal and provincial income tax plus CPP and EI for a Canadian employee.',
    fields: [
      { k: 'income', l: 'Employment income ($CAD)', t: 'number', v: 100000 },
      { k: 'province', l: 'Province', t: 'select', v: 'on', opts: [{ v: 'on', l: 'Ontario' }, { v: 'bc', l: 'British Columbia' }, { v: 'ab', l: 'Alberta' }, { v: 'qc', l: 'Quebec' }, { v: 'mb', l: 'Manitoba' }] },
      { k: 'payroll', l: 'Include CPP and EI', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }] }
    ],
    run: (v) => {
      const income = Math.max(0, n(v.income));
      const fed = [[55867, 0.15], [111733, 0.205], [173205, 0.26], [246752, 0.29], [Infinity, 0.33]];
      const provs = {
        on: { label: 'Ontario', b: [[51446, 0.0505], [102893, 0.0915], [150000, 0.1116], [220000, 0.1216], [Infinity, 0.1316]] },
        bc: { label: 'British Columbia', b: [[47937, 0.0506], [105000, 0.077], [150976, 0.105], [220976, 0.1229], [252752, 0.147], [Infinity, 0.168]] },
        ab: { label: 'Alberta', b: [[148269, 0.08], [177922, 0.10], [237230, 0.12], [355845, 0.13], [Infinity, 0.14]] },
        qc: { label: 'Quebec', b: [[51780, 0.14], [103545, 0.19], [Infinity, 0.24]] },
        mb: { label: 'Manitoba', b: [[47000, 0.108], [100000, 0.1275], [Infinity, 0.174]] }
      };
      const prov = provs[v.province] || provs.on;
      const fedGross = brk(income, fed);
      const fedCredit = 15705 * 0.15;
      const fedTax = Math.max(0, fedGross - fedCredit);
      const provTax = brk(income, prov.b);
      const cpp = v.payroll === 'no' ? 0 : Math.max(0, Math.min(income, 68500) - 3500) * 0.0595;
      const ei = v.payroll === 'no' ? 0 : Math.min(income, 63200) * 0.0166;
      const total = fedTax + provTax + cpp + ei;
      const out = [
        'Canadian income tax',
        '--------------------',
        `Employment income:   ${usd(income, 0)}`,
        `Federal tax:         ${usd(fedTax, 0)}`,
        `${padR(prov.label + ' tax:', 21)}${usd(provTax, 0)}`,
        `CPP contribution:    ${usd(cpp, 0)}`,
        `EI premium:          ${usd(ei, 0)}`,
        `TOTAL DEDUCTIONS:    ${usd(total, 0)}`,
        '',
        `Net income:          ${usd(income - total, 0)}`,
        `Average tax rate:    ${pct(div(total, income))}`,
        `Marginal federal rate: ${pct(marginal(income, fed), 1)}`,
        `Marginal provincial rate: ${pct(marginal(income, prov.b), 2)}`,
        `Combined marginal:   ${pct(marginal(income, fed) + marginal(income, prov.b), 2)}`,
        '',
        'Uses federal brackets to $246,752 and each province\'s own',
        'brackets, the federal basic personal credit, and 2024 CPP',
        'and EI ceilings. Surtaxes and province-specific credits are',
        'not included.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-capital-gains-tax-calculator',
    group: G,
    cat: 'math',
    name: 'Capital Gains Tax Calculator',
    desc: 'Federal tax on a realised capital gain, short term or long term, stacked on other income.',
    fields: [
      { k: 'buy', l: 'Purchase price ($)', t: 'number', v: 10000 },
      { k: 'sell', l: 'Sale price ($)', t: 'number', v: 25000 },
      { k: 'years', l: 'Holding period (years)', t: 'number', v: 3 },
      { k: 'status', l: 'Filing status', t: 'select', v: 'single', opts: [{ v: 'single', l: 'Single' }, { v: 'married', l: 'Married filing jointly' }] },
      { k: 'other', l: 'Other taxable income ($)', t: 'number', v: 80000 },
      { k: 'state', l: 'State tax rate on gains (%)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const buy = Math.max(0, n(v.buy));
      const sell = Math.max(0, n(v.sell));
      const years = Math.max(0, n(v.years));
      const married = v.status === 'married';
      const other = Math.max(0, n(v.other));
      const stateRate = Math.max(0, n(v.state)) / 100;
      const gain = sell - buy;
      const long = years >= 1;
      const t0 = married ? 96700 : 47025;
      const t15 = married ? 583750 : 518900;
      const brackets = married ? MARRIED : SINGLE;
      let fedTax = 0;
      let note = '';
      if (gain <= 0) {
        fedTax = 0;
        note = 'Loss: usable against other gains, up to $3,000 of ordinary income a year.';
      } else if (long) {
        const upper = other + gain;
        const segs = [[0, t0, 0], [t0, t15, 0.15], [t15, Infinity, 0.2]];
        for (let s = 0; s < segs.length; s++) {
          const a = Math.max(other, segs[s][0]);
          const b = Math.min(upper, segs[s][1]);
          if (b > a) fedTax += (b - a) * segs[s][2];
        }
        note = 'Long-term gain: taxed at 0%, 15% or 20% depending on the bracket it lands in.';
      } else {
        fedTax = brk(other + gain, brackets) - brk(other, brackets);
        note = 'Short-term gain: taxed as ordinary income at your marginal rates.';
      }
      const niitThreshold = married ? 250000 : 200000;
      const niit = Math.max(0, Math.min(gain, other + gain - niitThreshold)) * 0.038;
      const stateTax = Math.max(0, gain) * stateRate;
      const out = [
        'Capital gains tax',
        '-----------------',
        `Proceeds:            ${usd(sell, 0)}`,
        `Cost basis:          ${usd(buy, 0)}`,
        `GAIN:                ${usd(gain, 0)} (${pct(div(gain, buy))})`,
        `Holding period:      ${fix(years, 1)} years, treated as ${long ? 'long-term' : 'short-term'}`,
        '',
        `Federal tax on gain: ${usd(fedTax, 0)}`,
        `Net investment tax:  ${usd(niit, 0)} (3.8% above $${fix(niitThreshold, 0)})`,
        `State tax:           ${usd(stateTax, 0)}`,
        `TOTAL TAX:           ${usd(fedTax + niit + stateTax, 0)}`,
        '',
        `After-tax gain:      ${usd(gain - fedTax - niit - stateTax, 0)}`,
        `Effective rate:      ${pct(div(fedTax + niit + stateTax, Math.max(gain, 1)))}`,
        '',
        note
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-capital-gains-yield-calculator',
    group: G,
    cat: 'math',
    name: 'Capital Gains Yield Calculator',
    desc: 'Split total return into its capital gains yield and dividend yield components.',
    fields: [
      { k: 'start', l: 'Initial price ($)', t: 'number', v: 100 },
      { k: 'end', l: 'Ending price ($)', t: 'number', v: 120 },
      { k: 'income', l: 'Dividends / income received ($)', t: 'number', v: 2 },
      { k: 'years', l: 'Holding period (years)', t: 'number', v: 1 }
    ],
    run: (v) => {
      const start = Math.max(0.01, n(v.start, 1));
      const end = Math.max(0, n(v.end));
      const income = n(v.income);
      const years = Math.max(0.01, n(v.years, 1));
      const cgy = (end - start) / start;
      const dy = income / start;
      const total = cgy + dy;
      const annual = Math.pow(1 + total, 1 / years) - 1;
      const out = [
        'Capital gains yield',
        '-------------------',
        `Price change:        ${usd(start, 2)} to ${usd(end, 2)}`,
        `Capital gain:        ${usd(end - start, 2)}`,
        `Capital gains yield: ${pct(cgy, 3)}`,
        `Dividend yield:      ${pct(dy, 3)}`,
        `TOTAL RETURN:        ${pct(total, 3)}`,
        '',
        `Over ${fix(years, 2)} years that is ${pct(annual, 3)} a year compounded`,
        `Capital gains share of total return: ${pct(div(cgy, total))}`,
        '',
        `Annualised capital gains yield: ${pct(Math.pow(1 + cgy, 1 / years) - 1, 3)}`,
        'Capital gains yield ignores income and measures price movement',
        'only; total return adds the income component.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-car-depreciation-calculator',
    group: G,
    cat: 'math',
    name: 'Car Depreciation Calculator',
    desc: 'Project a car value with declining-balance or straight-line depreciation over several years.',
    fields: [
      { k: 'price', l: 'Purchase price ($)', t: 'number', v: 35000 },
      { k: 'rate', l: 'Annual depreciation (%)', t: 'number', v: 15 },
      { k: 'years', l: 'Years owned', t: 'number', v: 5 },
      { k: 'salvage', l: 'Minimum value / salvage ($)', t: 'number', v: 2000 },
      { k: 'method', l: 'Method', t: 'select', v: 'declining', opts: [{ v: 'declining', l: 'Declining balance' }, { v: 'straight', l: 'Straight line' }] }
    ],
    run: (v) => {
      const price = Math.max(0, n(v.price));
      const rate = Math.min(100, Math.max(0, n(v.rate))) / 100;
      const years = Math.min(30, Math.max(1, Math.round(n(v.years, 1))));
      const salvage = Math.max(0, n(v.salvage));
      const straight = v.method === 'straight';
      const rows = [];
      let value = price;
      let prev = price;
      let totalDep = 0;
      for (let y = 1; y <= years; y++) {
        prev = value;
        value = straight
          ? Math.max(salvage, price - ((price - salvage) / years) * y)
          : Math.max(salvage, value * (1 - rate));
        const dep = prev - value;
        totalDep += dep;
        rows.push(`${padR('Year ' + y, 8)}${padL(usd(value, 0), 12)}${padL(usd(dep, 0), 14)}${padL(pct(div(dep, prev), 1), 9)}`);
      }
      const out = [
        'Car depreciation',
        '----------------',
        `Purchase price:      ${usd(price, 0)}`,
        `Method:              ${straight ? 'straight line' : fix(rate * 100, 1) + '% declining balance'}`,
        `Floor value:         ${usd(salvage, 0)}`,
        '',
        `${padR('Year', 8)}${padL('Value', 12)}${padL('Depreciation', 14)}${padL('Loss', 9)}`,
        ...rows,
        '',
        `Value after ${years} years:  ${usd(value, 0)}`,
        `Total depreciation:   ${usd(totalDep, 0)}`,
        `Retained value:       ${pct(div(value, price))}`,
        `Average loss per year:${' '}${usd(totalDep / years, 0)}`,
        `Cost per month owned: ${usd(div(totalDep, years * 12), 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-car-lease-calculator',
    group: G,
    cat: 'math',
    name: 'Car Lease Calculator',
    desc: 'Monthly lease payment from cap cost, residual value, money factor and term.',
    fields: [
      { k: 'msrp', l: 'MSRP / agreed price ($)', t: 'number', v: 40000 },
      { k: 'residual', l: 'Residual value (% of MSRP)', t: 'number', v: 55 },
      { k: 'mf', l: 'Money factor', t: 'number', v: 0.00125 },
      { k: 'term', l: 'Term (months)', t: 'number', v: 36 },
      { k: 'down', l: 'Down payment ($)', t: 'number', v: 3000 },
      { k: 'tax', l: 'Sales tax rate (%)', t: 'number', v: 7 },
      { k: 'fees', l: 'Acquisition / doc fees ($)', t: 'number', v: 700 }
    ],
    run: (v) => {
      const msrp = Math.max(0, n(v.msrp));
      const residualPct = Math.min(100, Math.max(0, n(v.residual))) / 100;
      const mf = Math.max(0, n(v.mf));
      const term = Math.min(84, Math.max(1, Math.round(n(v.term, 36))));
      const down = Math.max(0, n(v.down));
      const tax = Math.max(0, n(v.tax)) / 100;
      const fees = Math.max(0, n(v.fees));
      const residual = msrp * residualPct;
      const capCost = Math.max(0, msrp - down + fees);
      const dep = Math.max(0, (capCost - residual) / term);
      const rent = (capCost + residual) * mf;
      const pretax = dep + rent;
      const monthlyTax = pretax * tax;
      const pay = pretax + monthlyTax;
      const apr = mf * 2400;
      const out = [
        'Car lease payment',
        '-----------------',
        `Agreed price:        ${usd(msrp, 0)}`,
        `Residual (${fix(residualPct * 100, 0)}%):     ${usd(residual, 0)}`,
        `Cap cost (net):      ${usd(capCost, 0)}`,
        `Money factor:        ${fix(mf, 5)} equals about ${fix(apr, 2)}% APR`,
        '',
        `Depreciation part:   ${usd(dep, 2)}/month`,
        `Rent charge:         ${usd(rent, 2)}/month`,
        `Pre-tax payment:     ${usd(pretax, 2)}`,
        `Sales tax:           ${usd(monthlyTax, 2)}`,
        `MONTHLY PAYMENT:     ${usd(pay, 2)}`,
        '',
        `Total of payments:   ${usd(pay * term, 0)}`,
        `Plus cash down:      ${usd(down, 0)}`,
        `Cost of ${term} months of driving: ${usd(pay * term + down, 0)}`,
        `Effective monthly cost: ${usd((pay * term + down) / term, 2)}`,
        '',
        'Interest is charged on the average of cap cost and residual,',
        'which is why the rent charge is (cap cost + residual) x money factor.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-carb-to-insulin-ratio-calculator',
    group: G,
    cat: 'math',
    name: 'Carb To Insulin Ratio Calculator',
    desc: 'Estimate grams of carbohydrate covered by one unit of insulin from total daily dose.',
    fields: [
      { k: 'tdd', l: 'Total daily insulin dose (units)', t: 'number', v: 50 },
      { k: 'rule', l: 'Rule of thumb', t: 'select', v: '500', opts: [{ v: '500', l: '500 rule (rapid-acting)' }, { v: '450', l: '450 rule (regular insulin)' }] },
      { k: 'carbs', l: 'Meal carbohydrate (g)', t: 'number', v: 60 },
      { k: 'meal', l: 'Usual carbs per meal (g)', t: 'number', v: 60 }
    ],
    run: (v) => {
      const tdd = Math.max(1, n(v.tdd, 1));
      const rule = v.rule === '450' ? 450 : 500;
      const carbs = Math.max(0, n(v.carbs));
      const meal = Math.max(0, n(v.meal));
      const ratio = rule / tdd;
      const dose = carbs / ratio;
      const isf = 1800 / tdd;
      const basalShare = tdd * 0.5;
      const out = [
        'Carb to insulin ratio',
        '---------------------',
        `Total daily dose:    ${fix(tdd, 1)} units`,
        `Rule used:           ${rule} rule`,
        `CARB RATIO:          1 unit covers ${fix(ratio, 1)} g of carbohydrate`,
        `                    (1 unit per ${fix(ratio, 1)} g)`,
        '',
        `For ${fix(carbs, 0)} g of carbs: ${fix(dose, 2)} units of bolus insulin`,
        `Usual meal of ${fix(meal, 0)} g: ${fix(meal / ratio, 2)} units`,
        `Insulin sensitivity factor: about ${fix(isf, 1)} mg/dL per unit (1800 rule)`,
        `Basal share of the daily dose: about ${fix(basalShare, 1)} units`,
        '',
        `Three meals of ${fix(meal, 0)} g need ${fix((3 * meal) / ratio, 1)} units of bolus insulin,`,
        `which is ${pct(div((3 * meal) / ratio, tdd), 1)} of the total daily dose.`,
        'Higher carb meals scale linearly at this ratio.',
        '',
        'Educational estimate only. Bolus ratios are individual and must',
        'be set with a clinician; never change insulin doses unsupervised.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-cash-flow-margin-calculator',
    group: G,
    cat: 'math',
    name: 'Cash Flow Margin Calculator',
    desc: 'Operating cash flow as a share of revenue, with the cash conversion check.',
    fields: [
      { k: 'ocf', l: 'Operating cash flow ($)', t: 'number', v: 250000 },
      { k: 'revenue', l: 'Revenue ($)', t: 'number', v: 1000000 },
      { k: 'netIncome', l: 'Net income ($)', t: 'number', v: 180000 }
    ],
    run: (v) => {
      const ocf = n(v.ocf);
      const revenue = Math.max(1, n(v.revenue, 1));
      const ni = n(v.netIncome);
      const margin = ocf / revenue;
      const accrual = div(ni, revenue);
      const out = [
        'Cash flow margin',
        '----------------',
        `Operating cash flow: ${usd(ocf, 0)}`,
        `Revenue:             ${usd(revenue, 0)}`,
        `CASH FLOW MARGIN:    ${pct(margin, 2)}`,
        '',
        `Net profit margin:   ${pct(accrual, 2)}`,
        `Cash conversion:     ${fix(div(ocf, ni), 2)}x net income`,
        `Cash per $1 of sales:${' '}${usd(margin, 3)}`,
        '',
        margin >= 0.2
          ? 'Strong: the business turns more than 20 cents of each sales dollar into operating cash.'
          : margin >= 0.1
            ? 'Healthy: over 10 cents of each sales dollar becomes operating cash.'
            : 'Thin: most revenue is consumed by operating costs or working capital.',
        `Cash generated per month: ${usd(ocf / 12, 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-cash-ratio-calculator',
    group: G,
    cat: 'math',
    name: 'Cash Ratio Calculator',
    desc: 'Cash and near-cash against current liabilities, with working capital context.',
    fields: [
      { k: 'cash', l: 'Cash and equivalents ($)', t: 'number', v: 50000 },
      { k: 'marketable', l: 'Marketable securities ($)', t: 'number', v: 20000 },
      { k: 'currentAssets', l: 'Total current assets ($)', t: 'number', v: 180000 },
      { k: 'currentLiabilities', l: 'Current liabilities ($)', t: 'number', v: 60000 }
    ],
    run: (v) => {
      const cash = Math.max(0, n(v.cash));
      const marketable = Math.max(0, n(v.marketable));
      const ca = Math.max(0, n(v.currentAssets));
      const cl = Math.max(1, n(v.currentLiabilities, 1));
      const ratio = (cash + marketable) / cl;
      const currentRatio = ca / cl;
      const out = [
        'Cash ratio',
        '----------',
        `Cash:                ${usd(cash, 0)}`,
        `Marketable securities:${' '}${usd(marketable, 0)}`,
        `Current liabilities: ${usd(cl, 0)}`,
        '',
        `CASH RATIO:          ${fix(ratio, 3)}`,
        `Current ratio:       ${fix(currentRatio, 3)} (for comparison)`,
        `Working capital:     ${usd(ca - cl, 0)}`,
        `Cash covers ${pct(ratio, 1)} of current liabilities`,
        '',
        ratio >= 1
          ? 'Cash alone could repay every short-term obligation.'
          : ratio >= 0.5
            ? 'Reasonable cover; the rest depends on collecting receivables and selling inventory.'
            : 'Thin cash cover: a short interruption in collections would strain payments.',
        `Extra cash needed for a ratio of 1.0: ${usd(Math.max(0, cl - cash - marketable), 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-cd-ladder-calculator',
    group: G,
    cat: 'math',
    name: 'CD Ladder Calculator',
    desc: 'Split savings into staggered certificates of deposit and see each rung mature.',
    fields: [
      { k: 'total', l: 'Total to invest ($)', t: 'number', v: 50000 },
      { k: 'rungs', l: 'Number of rungs', t: 'number', v: 5 },
      { k: 'rate', l: 'APY per CD (%)', t: 'number', v: 4.5 },
      { k: 'term', l: 'Years in the ladder', t: 'number', v: 5 }
    ],
    run: (v) => {
      const total = Math.max(0, n(v.total));
      const rungs = Math.min(20, Math.max(1, Math.round(n(v.rungs, 5))));
      const rate = Math.max(0, n(v.rate)) / 100;
      const term = Math.min(30, Math.max(1, Math.round(n(v.term, 5))));
      const each = total / rungs;
      const per = Math.min(term, 1);
      const rows = [];
      let totalInt = 0;
      for (let i = 1; i <= rungs; i++) {
        const matures = Math.min(i, term);
        const value = each * Math.pow(1 + rate * per, matures);
        totalInt += value - each;
        rows.push(`${padR('Rung ' + i, 8)}${padL(usd(each, 0), 12)}${padL('year ' + matures, 10)}${padL(usd(value, 0), 13)}`);
      }
      const endValue = total * Math.pow(1 + rate, term);
      const out = [
        'CD ladder',
        '---------',
        `Total invested:      ${usd(total, 0)}`,
        `Rungs:               ${rungs}, each ${usd(each, 0)}`,
        `Rate:                ${fix(rate * 100, 3)}% APY`,
        '',
        `${padR('Rung', 8)}${padL('Amount', 12)}${padL('Matures', 10)}${padL('Value', 13)}`,
        ...rows,
        '',
        `Interest earned by the first maturities: ${usd(totalInt, 0)}`,
        `Ladder value after ${term} years with reinvestment: ${usd(endValue, 0)}`,
        `Total interest:      ${usd(endValue - total, 0)}`,
        `Monthly income equivalent: ${usd(div(total * rate, 12), 0)} at this rate`,
        '',
        'Each rung matures in a different year, so only part of the',
        'money is locked up and rate changes can be captured gradually.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-closing-costs-calculator',
    group: G,
    cat: 'math',
    name: 'Closing Costs Calculator',
    desc: 'Itemised buyer closing costs, lender fees and prepaid escrow amounts.',
    fields: [
      { k: 'price', l: 'Purchase price ($)', t: 'number', v: 400000 },
      { k: 'downPct', l: 'Down payment (%)', t: 'number', v: 20 },
      { k: 'rate', l: 'Mortgage rate (%)', t: 'number', v: 6.5 },
      { k: 'orig', l: 'Origination fee (%)', t: 'number', v: 1 },
      { k: 'appraisal', l: 'Appraisal ($)', t: 'number', v: 600 },
      { k: 'titlePct', l: 'Title insurance (% of price)', t: 'number', v: 0.5 },
      { k: 'inspection', l: 'Inspection and survey ($)', t: 'number', v: 700 },
      { k: 'recording', l: 'Recording and misc ($)', t: 'number', v: 250 },
      { k: 'taxRate', l: 'Annual property tax (% of price)', t: 'number', v: 1.2 },
      { k: 'insurance', l: 'Annual home insurance ($)', t: 'number', v: 1800 },
      { k: 'days', l: 'Prepaid interest days', t: 'number', v: 15 }
    ],
    run: (v) => {
      const price = Math.max(0, n(v.price));
      const downPct = Math.min(100, Math.max(0, n(v.downPct))) / 100;
      const rate = Math.max(0, n(v.rate)) / 100;
      const orig = Math.max(0, n(v.orig)) / 100;
      const appraisal = Math.max(0, n(v.appraisal));
      const titlePct = Math.max(0, n(v.titlePct)) / 100;
      const inspection = Math.max(0, n(v.inspection));
      const recording = Math.max(0, n(v.recording));
      const taxRate = Math.max(0, n(v.taxRate)) / 100;
      const insurance = Math.max(0, n(v.insurance));
      const days = Math.max(0, n(v.days));
      const loan = price * (1 - downPct);
      const points = loan * orig;
      const title = price * titlePct;
      const prepaidInterest = (loan * rate * days) / 365;
      const taxEscrow = (price * taxRate * 3) / 12;
      const insEscrow = (insurance * 12) / 12;
      const lender = points + appraisal;
      const thirdParty = title + inspection + recording;
      const prepaid = prepaidInterest + taxEscrow + insEscrow;
      const total = lender + thirdParty + prepaid;
      const out = [
        'Closing costs',
        '-------------',
        `Purchase price:      ${usd(price, 0)}`,
        `Down payment:        ${usd(price * downPct, 0)} (${fix(downPct * 100, 1)}%)`,
        `Loan amount:         ${usd(loan, 0)}`,
        '',
        'Lender costs',
        `  Origination points:${' '}${usd(points, 0)}`,
        `  Appraisal:          ${usd(appraisal, 0)}`,
        'Third-party costs',
        `  Title insurance:    ${usd(title, 0)}`,
        `  Inspection/survey:  ${usd(inspection, 0)}`,
        `  Recording/misc:     ${usd(recording, 0)}`,
        'Prepaids and escrow',
        `  Prepaid interest:   ${usd(prepaidInterest, 0)}`,
        `  3 months property tax: ${usd(taxEscrow, 0)}`,
        `  12 months insurance:   ${usd(insEscrow, 0)}`,
        '',
        `Closing costs total: ${usd(total, 0)}`,
        `As % of price:       ${pct(div(total, price), 2)}`,
        `CASH NEEDED TO CLOSE:${' '}${usd(price * downPct + total, 0)}`,
        '',
        `Every 0.25 point on the loan costs ${usd(loan * 0.0025, 0)}.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-coffee-habit-cost-calculator',
    group: G,
    cat: 'math',
    name: 'Coffee Habit Cost Calculator',
    desc: 'What a daily coffee habit costs over the years, and what investing it would grow to.',
    fields: [
      { k: 'cups', l: 'Cups per day', t: 'number', v: 1 },
      { k: 'price', l: 'Price per cup ($)', t: 'number', v: 5 },
      { k: 'days', l: 'Days per week', t: 'number', v: 5 },
      { k: 'years', l: 'Years', t: 'number', v: 10 },
      { k: 'ret', l: 'Investment return (%)', t: 'number', v: 7 },
      { k: 'home', l: 'Cost of making it at home ($)', t: 'number', v: 0.6 }
    ],
    run: (v) => {
      const cups = Math.max(0, n(v.cups));
      const price = Math.max(0, n(v.price));
      const days = Math.min(7, Math.max(0, n(v.days)));
      const years = Math.max(0, n(v.years));
      const ret = n(v.ret) / 100;
      const home = Math.max(0, n(v.home));
      const weekly = cups * price * days;
      const yearly = weekly * 52;
      const total = yearly * years;
      const savedYear = (price - home) * cups * days * 52;
      const r = ret / 12;
      const N = Math.round(years * 12);
      const monthly = yearly / 12;
      const fv = r === 0 ? monthly * N : monthly * ((Math.pow(1 + r, N) - 1) / r);
      const savedMonthly = savedYear / 12;
      const fvSaved = r === 0 ? savedMonthly * N : savedMonthly * ((Math.pow(1 + r, N) - 1) / r);
      const out = [
        'Coffee habit cost',
        '-----------------',
        `${fix(cups, 1)} cup(s) at ${usd(price, 2)}, ${fix(days, 0)} days a week`,
        `Cost per week:       ${usd(weekly, 2)}`,
        `Cost per month:      ${usd((weekly * 52) / 12, 2)}`,
        `Cost per year:       ${usd(yearly, 2)}`,
        `TOTAL OVER ${fix(years, 0)} YEARS:  ${usd(total, 2)}`,
        '',
        `Invested instead at ${fix(ret * 100, 1)}%: ${usd(fv, 0)}`,
        `Growth from the habit: ${usd(fv - total, 0)}`,
        '',
        `Brewing at home (${usd(home, 2)}/cup) saves ${usd(savedYear, 0)} a year`,
        `and ${usd(fvSaved, 0)} if that saving were invested.`,
        `Cost per working day: ${usd(div(weekly, days), 2)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-college-cost-calculator',
    group: G,
    cat: 'math',
    name: 'College Cost Calculator',
    desc: 'Project tuition and living costs year by year with college cost inflation.',
    fields: [
      { k: 'cost', l: 'Annual cost today ($)', t: 'number', v: 28000 },
      { k: 'infl', l: 'Annual cost inflation (%)', t: 'number', v: 5 },
      { k: 'until', l: 'Years until enrolment', t: 'number', v: 6 },
      { k: 'study', l: 'Years of study', t: 'number', v: 4 }
    ],
    run: (v) => {
      const cost = Math.max(0, n(v.cost));
      const infl = n(v.infl) / 100;
      const until = Math.max(0, Math.round(n(v.until)));
      const study = Math.min(10, Math.max(1, Math.round(n(v.study, 4))));
      const rows = [];
      let total = 0;
      let first = 0;
      for (let y = 1; y <= study; y++) {
        const yearCost = cost * Math.pow(1 + infl, until + y - 1);
        if (y === 1) first = yearCost;
        total += yearCost;
        rows.push(`${padR('Study year ' + y, 13)}${padL(usd(yearCost, 0), 14)}`);
      }
      const MR = 0.06 / 12;
      const out = [
        'College cost projection',
        '-----------------------',
        `Cost today:          ${usd(cost, 0)} a year`,
        `Cost inflation:      ${fix(infl * 100, 2)}% a year`,
        `Enrolment in:        ${until} years`,
        `Length of study:     ${study} years`,
        '',
        `${padR('Study year', 13)}${padL('Cost', 14)}`,
        ...rows,
        '',
        `First-year cost then: ${usd(first, 0)}`,
        `TOTAL ${study}-YEAR COST:   ${usd(total, 0)}`,
        `Average per year:     ${usd(total / study, 0)}`,
        `Monthly saving needed from today at 6%: ${usd((total * MR) / (Math.pow(1 + MR, Math.max(1, until * 12)) - 1), 0)}`,
        '',
        `Cost increase due to inflation: ${usd(total - cost * study, 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-commission-calculator',
    group: G,
    cat: 'math',
    name: 'Commission Calculator',
    desc: 'Sales commission before and after a split, with bonus and annualised earnings.',
    fields: [
      { k: 'price', l: 'Sale price ($)', t: 'number', v: 250000 },
      { k: 'rate', l: 'Commission rate (%)', t: 'number', v: 3 },
      { k: 'split', l: 'Your split of the commission (%)', t: 'number', v: 70 },
      { k: 'bonus', l: 'Flat bonus per deal ($)', t: 'number', v: 0 },
      { k: 'deals', l: 'Deals per year', t: 'number', v: 12 },
      { k: 'quota', l: 'Annual quota ($)', t: 'number', v: 2000000 }
    ],
    run: (v) => {
      const price = Math.max(0, n(v.price));
      const rate = Math.max(0, n(v.rate)) / 100;
      const split = Math.min(100, Math.max(0, n(v.split))) / 100;
      const bonus = n(v.bonus);
      const deals = Math.max(0, n(v.deals));
      const quota = Math.max(0, n(v.quota));
      const gross = price * rate;
      const afterSplit = gross * split;
      const perDeal = afterSplit + bonus;
      const annual = perDeal * deals;
      const out = [
        'Commission',
        '----------',
        `Sale price:          ${usd(price, 0)}`,
        `Commission rate:     ${fix(rate * 100, 3)}%`,
        `Gross commission:    ${usd(gross, 2)}`,
        `Your split:          ${fix(split * 100, 0)}% = ${usd(afterSplit, 2)}`,
        `Flat bonus:          ${usd(bonus, 2)}`,
        `YOUR PAYOUT:         ${usd(perDeal, 2)}`,
        '',
        `Volume for a ${usd(10000, 0)} target: ${deals > 0 ? fix(10000 / perDeal, 1) + ' deals' : 'n/a'}`,
        `Annual income at ${fix(deals, 0)} deals: ${usd(annual, 0)}`,
        `Annual sales volume: ${usd(price * deals, 0)}`,
        `Quota attainment:    ${pct(div(price * deals, quota), 1)}`,
        '',
        `Effective commission on price: ${pct(div(perDeal, price), 3)}`,
        `Blended rate you keep:         ${pct(div(perDeal, gross))}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-compost-calculator-c-n-ratio',
    group: G,
    cat: 'math',
    name: 'Compost Calculator C N Ratio',
    desc: 'Carbon to nitrogen ratio of a compost pile and how much brown or green material to add.',
    fields: [
      { k: 'browns', l: 'Browns added (kg)', t: 'number', v: 10 },
      { k: 'greens', l: 'Greens added (kg)', t: 'number', v: 5 },
      { k: 'brownCN', l: 'Browns C:N ratio', t: 'number', v: 60 },
      { k: 'greenCN', l: 'Greens C:N ratio', t: 'number', v: 15 },
      { k: 'target', l: 'Target C:N ratio', t: 'number', v: 30 }
    ],
    run: (v) => {
      const browns = Math.max(0, n(v.browns));
      const greens = Math.max(0, n(v.greens));
      const bCN = Math.max(1, n(v.brownCN, 60));
      const gCN = Math.max(1, n(v.greenCN, 15));
      const target = Math.max(1, n(v.target, 30));
      const carbon = browns + greens;
      const nitrogen = browns / bCN + greens / gCN;
      const ratio = div(carbon, nitrogen, 0);
      let adjust = 0;
      let adjustType = 'none';
      const denom = 1 - target / bCN;
      if (ratio > target) {
        adjust = div(target * nitrogen - carbon, denom, 0);
        adjustType = 'browns';
      } else if (ratio < target) {
        const denomG = 1 - target / gCN;
        adjust = div(target * nitrogen - carbon, denomG, 0);
        adjustType = 'greens';
      }
      const verdict =
        ratio >= 25 && ratio <= 35
          ? 'In the ideal 25:1 to 35:1 band - good heat and fast breakdown.'
          : ratio > 35
            ? 'Too much carbon: the pile will break down slowly. Add greens.'
            : 'Too much nitrogen: expect smells and nitrogen loss. Add browns.';
      const out = [
        'Compost carbon to nitrogen ratio',
        '--------------------------------',
        `Browns:              ${fix(browns, 2)} kg at ${fix(bCN, 0)}:1`,
        `Greens:              ${fix(greens, 2)} kg at ${fix(gCN, 0)}:1`,
        `Carbon units:        ${fix(carbon, 2)}`,
        `Nitrogen units:      ${fix(nitrogen, 3)}`,
        '',
        `PILE C:N RATIO:      ${fix(ratio, 1)}:1`,
        `Target:              ${fix(target, 0)}:1`,
        verdict,
        '',
        adjust > 0.01
          ? `Add about ${fix(adjust, 2)} kg more ${adjustType} to reach ${fix(target, 0)}:1.`
          : 'The pile is already at or near the target ratio; just turn and water it.',
        `Total mass after adjustment: ${fix(browns + greens + Math.max(0, adjust), 2)} kg`,
        '',
        'Rule of thumb: 2 to 3 parts browns by volume to 1 part greens,',
        'kept as damp as a wrung-out sponge and turned weekly.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-compound-daily-interest-calculator',
    group: G,
    cat: 'math',
    name: 'Compound Daily Interest Calculator',
    desc: 'Balance and interest earned when interest compounds every day.',
    fields: [
      { k: 'principal', l: 'Principal ($)', t: 'number', v: 10000 },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: 5 },
      { k: 'days', l: 'Number of days', t: 'number', v: 365 },
      { k: 'add', l: 'Extra deposited each month ($)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const P = Math.max(0, n(v.principal));
      const rate = Math.max(0, n(v.rate)) / 100;
      const days = Math.min(36500, Math.max(0, Math.round(n(v.days))));
      const add = Math.max(0, n(v.add));
      const daily = rate / 365;
      const base = P * Math.pow(1 + daily, days);
      const months = Math.floor(days / 30.4375);
      let bal = P;
      let dep = 0;
      for (let d = 1; d <= days; d++) {
        bal *= 1 + daily;
        if (add > 0 && d % 30 === 0) {
          bal += add;
          dep += add;
        }
      }
      const interest = bal - P - dep;
      const simple = P * rate * (days / 365);
      const out = [
        'Daily compound interest',
        '------------------------',
        `Principal:           ${usd(P, 2)}`,
        `Rate:                ${fix(rate * 100, 3)}% a year (${fix(daily * 100, 5)}% a day)`,
        `Period:              ${days} days`,
        `Monthly deposits:    ${usd(add, 2)}${add > 0 ? ` (${months} deposits, ${usd(dep, 2)} in total)` : ' (none)'}`,
        '',
        `Balance at end:      ${usd(bal, 2)}`,
        `Interest earned:     ${usd(interest, 2)}`,
        `Effective annual rate: ${pct(Math.pow(1 + daily, 365) - 1, 4)}`,
        '',
        `Same period, no deposits: ${usd(base, 2)}`,
        `Simple interest would be:  ${usd(simple, 2)}`,
        `Compounding bonus:         ${usd(base - P - simple, 2)}`,
        '',
        `Growth per day at the start: ${usd((P * rate) / 365, 4)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-compound-growth-calculator',
    group: G,
    cat: 'math',
    name: 'Compound Growth Calculator',
    desc: 'Future value of an amount growing at a fixed rate with optional regular additions.',
    fields: [
      { k: 'start', l: 'Starting value ($)', t: 'number', v: 10000 },
      { k: 'rate', l: 'Growth rate per period (%)', t: 'number', v: 8 },
      { k: 'periods', l: 'Number of periods (years)', t: 'number', v: 10 },
      { k: 'add', l: 'Added each period ($)', t: 'number', v: 0 },
      { k: 'comp', l: 'Compounds per period', t: 'select', v: '1', opts: [{ v: '1', l: 'Annual' }, { v: '4', l: 'Quarterly' }, { v: '12', l: 'Monthly' }] }
    ],
    run: (v) => {
      const start = Math.max(0, n(v.start));
      const rate = n(v.rate) / 100;
      const periods = Math.max(0, n(v.periods));
      const add = n(v.add);
      const m = Math.max(1, Math.round(n(v.comp, 1)));
      const i = rate / m;
      const nPer = Math.round(periods * m);
      const fvStart = start * Math.pow(1 + i, nPer);
      const fvAdd = i === 0 ? add * nPer : add * ((Math.pow(1 + i, nPer) - 1) / i);
      const fv = fvStart + fvAdd;
      const added = start + add * nPer;
      const cagr = periods > 0 ? Math.pow(div(fv, Math.max(start, 0.01)), 1 / periods) - 1 : 0;
      const out = [
        'Compound growth',
        '---------------',
        `Starting value:      ${usd(start, 2)}`,
        `Rate:                ${fix(rate * 100, 3)}% per year, ${m}x compounding`,
        `Periods:             ${fix(periods, 1)} years (${nPer} compounding periods)`,
        `Added each period:   ${usd(add, 2)}`,
        '',
        `Future value:        ${usd(fv, 2)}`,
        `  from the starting amount: ${usd(fvStart, 2)}`,
        `  from the additions:       ${usd(fvAdd, 2)}`,
        `Total money in:      ${usd(added, 2)}`,
        `TOTAL GROWTH:        ${usd(fv - added, 2)}`,
        '',
        `Effective annual rate: ${pct(Math.pow(1 + i, m) - 1, 3)}`,
        `Growth multiple:       ${fix(div(fv, added), 2)}x`,
        `Doubling time at this rate: ${fix(div(72, rate * 100), 1)} years (rule of 72)`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-compound-savings-calculator',
    group: G,
    cat: 'math',
    name: 'Compound Savings Calculator',
    desc: 'Savings balance from an opening deposit plus monthly saving at a chosen compounding frequency.',
    fields: [
      { k: 'initial', l: 'Opening balance ($)', t: 'number', v: 5000 },
      { k: 'monthly', l: 'Monthly deposit ($)', t: 'number', v: 300 },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: 4 },
      { k: 'years', l: 'Years', t: 'number', v: 10 },
      { k: 'freq', l: 'Compounding', t: 'select', v: '12', opts: [{ v: '12', l: 'Monthly' }, { v: '4', l: 'Quarterly' }, { v: '1', l: 'Annually' }, { v: '365', l: 'Daily' }] }
    ],
    run: (v) => {
      const initial = Math.max(0, n(v.initial));
      const monthly = Math.max(0, n(v.monthly));
      const rate = n(v.rate) / 100;
      const years = Math.max(0, n(v.years));
      const f = Math.max(1, Math.round(n(v.freq, 12)));
      const i = rate / f;
      const months = Math.round(years * 12);
      const yearsWhole = Math.floor(months / 12);
      const balStart = initial * Math.pow(1 + i, f * years);
      const monthlyRate = Math.pow(1 + i, f / 12) - 1;
      const fvDep = monthlyRate === 0 ? monthly * months : monthly * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate);
      const bal = balStart + fvDep;
      const contributed = initial + monthly * months;
      const out = [
        'Compound savings',
        '----------------',
        `Opening balance:     ${usd(initial, 2)}`,
        `Monthly deposit:     ${usd(monthly, 2)} for ${months} months`,
        `Rate:                ${fix(rate * 100, 3)}% compounded ${f === 1 ? 'annually' : f === 4 ? 'quarterly' : f === 12 ? 'monthly' : 'daily'}`,
        '',
        `BALANCE AFTER ${fix(years, 1)} YEARS: ${usd(bal, 2)}`,
        `  opening deposit grows to: ${usd(balStart, 2)}`,
        `  deposits grow to:        ${usd(fvDep, 2)}`,
        `Total deposited:     ${usd(contributed, 2)}`,
        `INTEREST EARNED:     ${usd(bal - contributed, 2)}`,
        '',
        `Effective annual rate: ${pct(Math.pow(1 + i, f) - 1, 3)}`,
        `Interest as a share of the balance: ${pct(div(bal - contributed, bal))}`,
        `Years to double the opening deposit: ${fix(div(72, rate * 100), 1)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-construction-loan-calculator',
    group: G,
    cat: 'math',
    name: 'Construction Loan Calculator',
    desc: 'Interest-only payments during the build and the amortising payment once construction ends.',
    fields: [
      { k: 'amount', l: 'Total construction budget ($)', t: 'number', v: 400000 },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: 8 },
      { k: 'months', l: 'Construction period (months)', t: 'number', v: 12 },
      { k: 'term', l: 'Permanent loan term (years)', t: 'number', v: 30 },
      { k: 'down', l: 'Down payment / own funds ($)', t: 'number', v: 80000 }
    ],
    run: (v) => {
      const amount = Math.max(0, n(v.amount));
      const rate = Math.max(0, n(v.rate));
      const months = Math.max(1, Math.round(n(v.months, 12)));
      const term = Math.min(40, Math.max(1, Math.round(n(v.term, 30))));
      const down = Math.max(0, n(v.down));
      const financed = Math.max(0, amount - down);
      const i = rate / 1200;
      const avgDrawn = financed / 2;
      const buildInterest = avgDrawn * i * months;
      const fullDrawInterest = financed * i;
      const permPayment = pmt(financed + buildInterest, i, term * 12);
      const out = [
        'Construction loan',
        '------------------',
        `Budget:              ${usd(amount, 0)}`,
        `Own funds / down:    ${usd(down, 0)}`,
        `Amount financed:     ${usd(financed, 0)}`,
        `Rate:                ${fix(rate, 3)}%`,
        '',
        `Construction phase (${months} months, interest only)`,
        `  Average outstanding: ${usd(avgDrawn, 0)}`,
        `  Interest during build: ${usd(buildInterest, 0)}`,
        `  Payment at full draw:  ${usd(fullDrawInterest, 0)}/month`,
        `  Payment at halfway:    ${usd(avgDrawn * i, 0)}/month`,
        '',
        `Permanent phase (${term} years)`,
        `  Balance including rolled interest: ${usd(financed + buildInterest, 0)}`,
        `  Monthly payment:      ${usd(permPayment, 2)}`,
        `  Total interest over the life: ${usd(permPayment * term * 12 - financed - buildInterest, 0)}`,
        '',
        `Cash needed during construction (interest only): ${usd(buildInterest, 0)}`,
        `Total cash outlay: ${usd(down + permPayment * term * 12, 0)} (deposit plus all payments)`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-continuous-compounding-calculator',
    group: G,
    cat: 'math',
    name: 'Continuous Compounding Calculator',
    desc: 'Future value with interest compounded continuously, compared with annual compounding.',
    fields: [
      { k: 'principal', l: 'Principal ($)', t: 'number', v: 10000 },
      { k: 'rate', l: 'Annual rate (%)', t: 'number', v: 6 },
      { k: 'years', l: 'Time (years)', t: 'number', v: 10 }
    ],
    run: (v) => {
      const P = Math.max(0, n(v.principal));
      const rate = n(v.rate) / 100;
      const years = Math.max(0, n(v.years));
      const A = P * Math.exp(rate * years);
      const annual = P * Math.pow(1 + rate, years);
      const daily = P * Math.pow(1 + rate / 365, 365 * years);
      const out = [
        'Continuous compounding',
        '-----------------------',
        `Principal:            ${usd(P, 2)}`,
        `Rate:                 ${fix(rate * 100, 3)}% a year`,
        `Time:                 ${fix(years, 2)} years`,
        '',
        `A = P x e^(rt) = ${fix(P, 2)} x e^${fix(rate * years, 4)}`,
        `FUTURE VALUE:         ${usd(A, 2)}`,
        `Interest earned:      ${usd(A - P, 2)}`,
        '',
        `For comparison`,
        `  Annual compounding:  ${usd(annual, 2)}`,
        `  Daily compounding:   ${usd(daily, 2)}`,
        `  Continuous:          ${usd(A, 2)}`,
        `Continuous adds ${usd(A - daily, 2)} over daily compounding`,
        '',
        `Effective annual rate: ${pct(Math.exp(rate) - 1, 4)}`,
        `Doubling time:         ${fix(div(Math.LN2, rate), 2)} years (ln 2 / r)`,
        `Growth factor e^(rt):  ${fix(Math.exp(rate * years), 4)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-contribution-margin-calculator',
    group: G,
    cat: 'math',
    name: 'Contribution Margin Calculator',
    desc: 'Contribution margin per unit and in total, with the operating income it leaves.',
    fields: [
      { k: 'price', l: 'Selling price per unit ($)', t: 'number', v: 50 },
      { k: 'variable', l: 'Variable cost per unit ($)', t: 'number', v: 30 },
      { k: 'units', l: 'Units sold', t: 'number', v: 1000 },
      { k: 'fixed', l: 'Fixed costs ($)', t: 'number', v: 12000 }
    ],
    run: (v) => {
      const price = n(v.price);
      const variable = n(v.variable);
      const units = Math.max(0, n(v.units));
      const fixed = Math.max(0, n(v.fixed));
      const cm = price - variable;
      const ratio = div(cm, price);
      const totalCm = cm * units;
      const revenue = price * units;
      const oi = totalCm - fixed;
      const out = [
        'Contribution margin',
        '--------------------',
        `Price per unit:        ${usd(price, 2)}`,
        `Variable cost:         ${usd(variable, 2)}`,
        `CONTRIBUTION / UNIT:   ${usd(cm, 2)}`,
        `CONTRIBUTION RATIO:    ${pct(ratio, 2)}`,
        '',
        `At ${fix(units, 0)} units:`,
        `  Revenue:             ${usd(revenue, 2)}`,
        `  Variable costs:      ${usd(variable * units, 2)}`,
        `  Total contribution:  ${usd(totalCm, 2)}`,
        `  Fixed costs:         ${usd(fixed, 2)}`,
        `  Operating income:    ${usd(oi, 2)}`,
        '',
        `Break-even volume:     ${cm > 0 ? fix(Math.ceil(div(fixed, cm)), 0) + ' units' : 'not reachable'}`,
        `Break-even revenue:    ${cm > 0 ? usd(Math.ceil(div(fixed, cm)) * price, 0) : 'n/a'}`,
        `Each extra unit adds ${usd(cm, 2)} to profit.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-cost-of-equity-calculator',
    group: G,
    cat: 'math',
    name: 'Cost Of Equity Calculator',
    desc: 'Cost of equity from CAPM and from the dividend growth model, side by side.',
    fields: [
      { k: 'rf', l: 'Risk-free rate (%)', t: 'number', v: 4.2 },
      { k: 'beta', l: 'Beta', t: 'number', v: 1.15 },
      { k: 'rm', l: 'Expected market return (%)', t: 'number', v: 9 },
      { k: 'd1', l: 'Next dividend per share ($)', t: 'number', v: 2.4 },
      { k: 'price', l: 'Share price ($)', t: 'number', v: 48 },
      { k: 'growth', l: 'Dividend growth rate (%)', t: 'number', v: 3.5 }
    ],
    run: (v) => {
      const rf = n(v.rf) / 100;
      const beta = n(v.beta);
      const rm = n(v.rm) / 100;
      const d1 = Math.max(0, n(v.d1));
      const price = Math.max(0.01, n(v.price, 1));
      const g = n(v.growth) / 100;
      const capm = rf + beta * (rm - rf);
      const dgm = d1 / price + g;
      const premium = rm - rf;
      const out = [
        'Cost of equity',
        '--------------',
        'CAPM method',
        `  Risk-free rate:       ${pct(rf, 2)}`,
        `  Equity risk premium:  ${pct(premium, 2)}`,
        `  Beta:                 ${fix(beta, 3)}`,
        `  Cost of equity:       ${pct(capm, 3)}`,
        '',
        'Dividend growth method',
        `  Next dividend:        ${usd(d1, 2)}`,
        `  Share price:          ${usd(price, 2)}`,
        `  Dividend yield:       ${pct(div(d1, price), 3)}`,
        `  Growth:               ${pct(g, 2)}`,
        `  Cost of equity:       ${pct(dgm, 3)}`,
        '',
        `AVERAGE OF THE TWO:     ${pct((capm + dgm) / 2, 3)}`,
        `Range:                  ${pct(Math.min(capm, dgm), 3)} to ${pct(Math.max(capm, dgm), 3)}`,
        '',
        `At a ${pct(capm, 2)} cost of equity a share worth ${usd(d1 / (capm - g), 2)}`,
        'on the Gordon growth model is implied by the CAPM rate.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-cost-of-raising-a-child-calculator',
    group: G,
    cat: 'math',
    name: 'Cost Of Raising A Child Calculator',
    desc: 'Total and present value of the yearly cost of raising a child to a chosen age.',
    fields: [
      { k: 'annual', l: 'Cost per year today ($)', t: 'number', v: 12000 },
      { k: 'years', l: 'Years of support', t: 'number', v: 18 },
      { k: 'infl', l: 'Cost inflation (%)', t: 'number', v: 3 },
      { k: 'oneOff', l: 'One-off costs (birth, gear) ($)', t: 'number', v: 6000 },
      { k: 'discount', l: 'Discount rate (%)', t: 'number', v: 5 },
      { k: 'share', l: 'Your share of the cost (%)', t: 'number', v: 100 }
    ],
    run: (v) => {
      const annual = Math.max(0, n(v.annual));
      const years = Math.min(30, Math.max(1, Math.round(n(v.years, 18))));
      const infl = n(v.infl) / 100;
      const oneOff = Math.max(0, n(v.oneOff));
      const disc = n(v.discount) / 100;
      const share = Math.min(100, Math.max(0, n(v.share, 100))) / 100;
      let nominal = oneOff;
      let pv = oneOff;
      const rows = [];
      for (let y = 1; y <= years; y++) {
        const c = annual * Math.pow(1 + infl, y - 1);
        nominal += c;
        pv += c / Math.pow(1 + disc, y);
        if (y <= 3 || y === years) rows.push(`${padR('Year ' + y, 9)}${padL('age ' + (y - 1), 8)}${padL(usd(c, 0), 12)}${padL(usd(c / Math.pow(1 + disc, y), 0), 12)}`);
      }
      const yourNominal = nominal * share;
      const out = [
        'Cost of raising a child',
        '-----------------------',
        `Starting cost per year: ${usd(annual, 0)}`,
        `Years supported:        ${years}`,
        `Cost inflation:         ${pct(infl, 2)}`,
        'Cost by year (nominal, and discounted)',
        ...rows,
        '',
        `TOTAL NOMINAL COST:     ${usd(nominal, 0)}`,
        `Present value today:    ${usd(pv, 0)} at ${pct(disc, 1)} discount`,
        `Your share (${fix(share * 100, 0)}%):        ${usd(yourNominal, 0)}`,
        '',
        `Average per year:       ${usd(nominal / years, 0)}`,
        `Average per month:      ${usd(nominal / years / 12, 0)}`,
        `Cost in the final year: ${usd(annual * Math.pow(1 + infl, years - 1), 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-cost-of-smoking-calculator',
    group: G,
    cat: 'math',
    name: 'Cost Of Smoking Calculator',
    desc: 'Lifetime spend on cigarettes and what the same money would be worth if invested.',
    fields: [
      { k: 'packs', l: 'Packs per day', t: 'number', v: 1 },
      { k: 'price', l: 'Price per pack ($)', t: 'number', v: 9 },
      { k: 'years', l: 'Years smoking', t: 'number', v: 20 },
      { k: 'ret', l: 'Investment return (%)', t: 'number', v: 7 }
    ],
    run: (v) => {
      const packs = Math.max(0, n(v.packs));
      const price = Math.max(0, n(v.price));
      const years = Math.max(0, n(v.years));
      const ret = n(v.ret) / 100;
      const yearly = packs * price * 365;
      const total = yearly * years;
      const r = ret / 12;
      const N = Math.round(years * 12);
      const monthly = yearly / 12;
      const fv = r === 0 ? monthly * N : monthly * ((Math.pow(1 + r, N) - 1) / r);
      const out = [
        'Cost of smoking',
        '---------------',
        `${fix(packs, 1)} pack(s) a day at ${usd(price, 2)}`,
        `Cost per week:       ${usd(yearly / 52, 2)}`,
        `Cost per year:       ${usd(yearly, 2)}`,
        `Cost over ${fix(years, 0)} years:   ${usd(total, 0)}`,
        '',
        `If that same ${usd(monthly, 0)} a month had been invested at ${pct(ret, 1)}:`,
        `  Value today:       ${usd(fv, 0)}`,
        `  Investment gain:   ${usd(fv - total, 0)}`,
        '',
        `Cigarettes smoked:   ${fix(packs * 20 * 365 * years, 0)}`,
        `Cost per cigarette:  ${usd(div(price, 20), 3)}`,
        `Ten more years at this rate: ${usd(yearly * 10, 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-cost-per-lead-calculator',
    group: G,
    cat: 'math',
    name: 'Cost Per Lead Calculator',
    desc: 'Cost per lead, per click and per acquisition from campaign spend and funnel counts.',
    fields: [
      { k: 'spend', l: 'Campaign spend ($)', t: 'number', v: 5000 },
      { k: 'impressions', l: 'Impressions', t: 'number', v: 120000 },
      { k: 'clicks', l: 'Clicks', t: 'number', v: 1500 },
      { k: 'leads', l: 'Leads', t: 'number', v: 150 },
      { k: 'sales', l: 'Sales closed', t: 'number', v: 12 },
      { k: 'value', l: 'Average sale value ($)', t: 'number', v: 800 }
    ],
    run: (v) => {
      const spend = Math.max(0, n(v.spend));
      const impressions = Math.max(0, n(v.impressions));
      const clicks = Math.max(0, n(v.clicks));
      const leads = Math.max(0, n(v.leads));
      const sales = Math.max(0, n(v.sales));
      const value = Math.max(0, n(v.value));
      const cpl = div(spend, leads);
      const cpc = div(spend, clicks);
      const cpm = div(spend * 1000, impressions);
      const cpa = div(spend, sales);
      const l2s = div(sales, leads);
      const revenue = sales * value;
      const out = [
        'Cost per lead',
        '-------------',
        `Spend:               ${usd(spend, 2)}`,
        `Cost per 1,000 impressions: ${usd(cpm, 2)}`,
        `Cost per click:      ${usd(cpc, 2)}`,
        `COST PER LEAD:       ${usd(cpl, 2)}`,
        `Cost per sale:       ${usd(cpa, 2)}`,
        '',
        `Click to lead rate:  ${pct(div(leads, clicks))}`,
        `Lead to sale rate:   ${pct(l2s)}`,
        `Click to sale rate:  ${pct(div(sales, clicks))}`,
        '',
        `Revenue:             ${usd(revenue, 0)}`,
        `ROAS:                ${fix(div(revenue, spend), 2)}x`,
        `Profit after spend:  ${usd(revenue - spend, 0)}`,
        `Break-even cost per lead at this close rate: ${usd(value * l2s, 2)}`,
        '',
        cpl <= value * l2s
          ? 'The funnel is profitable at these numbers.'
          : 'Leads cost more than they return; improve close rate or lower CPL.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-cost-per-mile-calculator',
    group: G,
    cat: 'math',
    name: 'Cost Per Mile Calculator',
    desc: 'All-in driving cost per mile including fuel, insurance, maintenance, tyres and depreciation.',
    fields: [
      { k: 'fuel', l: 'Fuel price ($/gallon)', t: 'number', v: 3.5 },
      { k: 'mpg', l: 'Fuel economy (mpg)', t: 'number', v: 28 },
      { k: 'miles', l: 'Miles driven per year', t: 'number', v: 12000 },
      { k: 'insurance', l: 'Insurance per year ($)', t: 'number', v: 1200 },
      { k: 'maintenance', l: 'Maintenance per year ($)', t: 'number', v: 600 },
      { k: 'tires', l: 'Tyres per year ($)', t: 'number', v: 200 },
      { k: 'depreciation', l: 'Depreciation per year ($)', t: 'number', v: 3000 }
    ],
    run: (v) => {
      const fuel = Math.max(0, n(v.fuel));
      const mpg = Math.max(0.1, n(v.mpg, 1));
      const miles = Math.max(1, n(v.miles, 1));
      const ins = Math.max(0, n(v.insurance));
      const maint = Math.max(0, n(v.maintenance));
      const tires = Math.max(0, n(v.tires));
      const dep = Math.max(0, n(v.depreciation));
      const fuelCost = (miles / mpg) * fuel;
      const fixed = ins + maint + tires + dep;
      const total = fuelCost + fixed;
      const cpm = total / miles;
      const out = [
        'Cost per mile',
        '-------------',
        `Fuel:             ${usd(fuelCost, 0)} a year (${fix(div(miles, mpg), 0)} gallons)`,
        `Insurance:        ${usd(ins, 0)}`,
        `Maintenance:      ${usd(maint, 0)}`,
        `Tyres:            ${usd(tires, 0)}`,
        `Depreciation:     ${usd(dep, 0)}`,
        `TOTAL YEARLY COST: ${usd(total, 0)}`,
        '',
        `COST PER MILE:    ${usd(cpm, 3)}`,
        `Fuel only:        ${usd(div(fuelCost, miles), 3)} per mile`,
        `Fixed costs:      ${usd(div(fixed, miles), 3)} per mile`,
        `Cost per month:   ${usd(total / 12, 0)}`,
        '',
        `At ${fix(miles, 0)} miles a year that is ${usd(cpm * 100, 2)} per 100 miles.`,
        `IRS-style mileage deduction at 67 cents would be ${usd(miles * 0.67, 0)}.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-credit-card-payment-calculator',
    group: G,
    cat: 'math',
    name: 'Credit Card Payment Calculator',
    desc: 'How long a card balance takes to clear at a percentage minimum plus a fixed extra payment.',
    fields: [
      { k: 'balance', l: 'Balance ($)', t: 'number', v: 5000 },
      { k: 'apr', l: 'APR (%)', t: 'number', v: 24 },
      { k: 'minPct', l: 'Minimum payment (% of balance)', t: 'number', v: 3 },
      { k: 'minFloor', l: 'Minimum floor ($)', t: 'number', v: 25 },
      { k: 'extra', l: 'Extra payment each month ($)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const balance = Math.max(0, n(v.balance));
      const apr = Math.max(0, n(v.apr));
      const minPct = Math.max(0.1, n(v.minPct, 2)) / 100;
      const floor = Math.max(0, n(v.minFloor));
      const extra = Math.max(0, n(v.extra));
      const i = apr / 1200;
      const monthsAt = (pay) => {
        let b = balance;
        let m = 0;
        for (let s = 1; s <= 1200; s++) {
          if (b <= 0.005) break;
          const int = b * i;
          if (pay <= int) return -1;
          b = b + int - Math.min(b + int, pay);
          m = s;
        }
        return m;
      };
      let bal = balance;
      let months = 0;
      let interest = 0;
      let firstPay = 0;
      for (let m = 1; m <= 1200; m++) {
        if (bal <= 0.005) break;
        const due = Math.max(floor, bal * minPct) + extra;
        const int = bal * i;
        if (due <= int + 0.005) {
          firstPay = due;
          break;
        }
        if (m === 1) firstPay = due;
        const principal = Math.min(bal, due - int);
        bal -= principal;
        interest += int;
        months = m;
      }
      const out = [
        'Credit card payoff',
        '------------------',
        `Balance:             ${usd(balance, 2)} at ${fix(apr, 2)}% APR`,
        `Minimum payment:     ${fix(minPct * 100, 1)}% of balance, at least ${usd(floor, 0)}`,
        `Extra payment:       ${usd(extra, 2)}`,
        '',
        `First payment:       ${usd(firstPay, 2)}`,
        months > 0 ? `Months to clear:     ${months} (${fix(months / 12, 1)} years)` : 'Months to clear:     never, the minimum only covers interest',
        `Total interest:      ${usd(interest, 2)}`,
        `Total paid:          ${usd(balance + interest, 2)}`,
        months > 0 ? `Payment covers principal from month one` : 'Raise the payment or the balance will not fall',
        '',
        `Fixed ${usd(200, 0)} a month instead: ${monthsAt(200) < 0 ? 'never cleared' : monthsAt(200) + ' months'}`,
        `Fixed ${usd(300, 0)} a month instead: ${monthsAt(300) < 0 ? 'never cleared' : monthsAt(300) + ' months'}`,
        '',
        `Interest is charged monthly at ${fix(apr / 12, 3)}% on the remaining balance.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-credit-utilization-calculator',
    group: G,
    cat: 'math',
    name: 'Credit Utilization Calculator',
    desc: 'Per-card and overall credit utilisation, with the balance cut needed to hit a target.',
    fields: [
      { k: 'cards', l: 'Cards (name, balance, limit per line)', t: 'textarea', v: 'Visa, 1200, 5000\nMastercard, 800, 4000\nStore card, 300, 1500' },
      { k: 'target', l: 'Target utilisation (%)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const raw = String(v.cards || '');
      const lines = raw.split(/\r?\n/);
      const rows = [];
      let bal = 0;
      let lim = 0;
      for (let k = 0; k < lines.length; k++) {
        const line = lines[k].trim();
        if (!line) continue;
        const parts = line.split(/[,;|]/);
        const name = (parts[0] || 'Card').trim().slice(0, 18);
        const b = Math.max(0, n(parts[1]));
        const l = Math.max(0, n(parts[2]));
        if (l <= 0) continue;
        bal += b;
        lim += l;
        const u = b / l;
        rows.push(`${padR(name, 18)}${padL(usd(b, 0), 11)}${padL(usd(l, 0), 11)}${padL(pct(u, 1), 9)}`);
      }
      const overall = div(bal, lim);
      const target = Math.min(100, Math.max(0, n(v.target, 30))) / 100;
      const cut = Math.max(0, bal - lim * target);
      const out = [
        'Credit utilisation',
        '------------------',
        `${padR('Card', 18)}${padL('Balance', 11)}${padL('Limit', 11)}${padL('Util', 9)}`,
        ...rows,
        '',
        `Total balances:      ${usd(bal, 0)}`,
        `Total limits:        ${usd(lim, 0)}`,
        `OVERALL UTILISATION: ${pct(overall, 1)}`,
        `Available credit:    ${usd(lim - bal, 0)}`,
        '',
        `Target utilisation:  ${pct(target, 0)}`,
        cut <= 0
          ? 'You are already at or below the target.'
          : `Pay down ${usd(cut, 0)} to reach ${pct(target, 0)}.`,
        `Balance allowed at target: ${usd(lim * target, 0)}`,
        '',
        overall <= 0.1
          ? 'Under 10% is excellent for credit scoring.'
          : overall <= 0.3
            ? 'Under 30% is generally healthy.'
            : 'Above 30% typically weighs on credit scores.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-crypto-profit-loss-calculator',
    group: G,
    cat: 'math',
    name: 'Crypto Profit Loss Calculator',
    desc: 'Position size, proceeds, profit and break-even price for a crypto trade after fees.',
    fields: [
      { k: 'qty', l: 'Quantity of coins', t: 'number', v: 0.25 },
      { k: 'buy', l: 'Buy price ($)', t: 'number', v: 42000 },
      { k: 'sell', l: 'Sell price ($)', t: 'number', v: 61000 },
      { k: 'fee', l: 'Fee per trade (%)', t: 'number', v: 0.2 },
      { k: 'tax', l: 'Tax on gains (%)', t: 'number', v: 15 }
    ],
    run: (v) => {
      const qty = Math.max(0, n(v.qty));
      const buy = Math.max(0, n(v.buy));
      const sell = Math.max(0, n(v.sell));
      const fee = Math.min(20, Math.max(0, n(v.fee))) / 100;
      const tax = Math.max(0, n(v.tax)) / 100;
      const cost = qty * buy;
      const buyFee = cost * fee;
      const gross = qty * sell;
      const sellFee = gross * fee;
      const net = gross - sellFee;
      const pl = net - cost - buyFee;
      const taxDue = Math.max(0, pl) * tax;
      const breakeven = div(buy * (1 + fee), 1 - fee, buy);
      const out = [
        'Crypto profit and loss',
        '----------------------',
        `Quantity:            ${fix(qty, 6)}`,
        `Cost:                ${usd(cost, 2)} plus ${usd(buyFee, 2)} buy fee`,
        `Sale proceeds:       ${usd(gross, 2)} less ${usd(sellFee, 2)} sell fee`,
        `Net proceeds:        ${usd(net, 2)}`,
        '',
        `PROFIT / LOSS:       ${usd(pl, 2)}`,
        `Return:              ${pct(div(pl, cost + buyFee))}`,
        `Tax on gains:        ${usd(taxDue, 2)}`,
        `After-tax profit:    ${usd(pl - taxDue, 2)}`,
        '',
        `Break-even sell price: ${usd(breakeven, 2)}`,
        `Price move to break even: ${pct(div(breakeven - buy, buy))}`,
        `Average entry cost:   ${usd(div(cost + buyFee, qty), 2)}`,
        '',
        `Fees paid in total:  ${usd(buyFee + sellFee, 2)} (${pct(div(buyFee + sellFee, cost))} of cost)`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-current-ratio-calculator',
    group: G,
    cat: 'math',
    name: 'Current Ratio Calculator',
    desc: 'Current and quick ratios with working capital and the short-term liquidity read.',
    fields: [
      { k: 'assets', l: 'Current assets ($)', t: 'number', v: 250000 },
      { k: 'inventory', l: 'Inventory included ($)', t: 'number', v: 80000 },
      { k: 'liabilities', l: 'Current liabilities ($)', t: 'number', v: 150000 }
    ],
    run: (v) => {
      const ca = Math.max(0, n(v.assets));
      const inv = Math.min(ca, Math.max(0, n(v.inventory)));
      const cl = Math.max(1, n(v.liabilities, 1));
      const ratio = ca / cl;
      const quick = (ca - inv) / cl;
      const out = [
        'Current ratio',
        '-------------',
        `Current assets:      ${usd(ca, 0)}`,
        `Inventory:           ${usd(inv, 0)}`,
        `Current liabilities: ${usd(cl, 0)}`,
        '',
        `CURRENT RATIO:       ${fix(ratio, 3)}`,
        `Quick ratio:         ${fix(quick, 3)}`,
        `Working capital:     ${usd(ca - cl, 0)}`,
        `Quick assets cover:  ${pct(div(ca - inv, cl), 1)} of liabilities`,
        '',
        ratio >= 2
          ? 'Comfortable liquidity, though very high values can mean idle assets.'
          : ratio >= 1.2
            ? 'Healthy: short-term obligations are covered.'
            : ratio >= 1
              ? 'Just covered; little margin for a slow month.'
              : 'Current liabilities exceed current assets - a liquidity squeeze.',
        `Assets needed for a ratio of 1.5: ${usd(cl * 1.5, 0)}`,
        `Extra liabilities that would still keep 1.0: ${usd(Math.max(0, ca - cl), 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-curvature-calculator',
    group: G,
    cat: 'math',
    name: 'Curvature Calculator',
    desc: 'Curvature and radius of curvature of a plane curve at a chosen point.',
    fields: [
      { k: 'curve', l: 'Curve', t: 'select', v: 'parabola', opts: [{ v: 'parabola', l: 'y = x^2' }, { v: 'cubic', l: 'y = x^3' }, { v: 'sine', l: 'y = sin x' }, { v: 'exp', l: 'y = e^x' }, { v: 'log', l: 'y = ln x' }, { v: 'custom', l: 'Custom derivatives' }] },
      { k: 'x', l: 'Point x', t: 'number', v: 1 },
      { k: 'd1', l: 'Custom dy/dx', t: 'number', v: 2 },
      { k: 'd2', l: 'Custom d2y/dx2', t: 'number', v: 2 }
    ],
    run: (v) => {
      const x = n(v.x, 0);
      let d1 = n(v.d1);
      let d2 = n(v.d2);
      let label = 'custom derivatives';
      const xx = v.curve === 'log' ? Math.max(0.0001, x) : x;
      if (v.curve === 'parabola') {
        d1 = 2 * xx;
        d2 = 2;
        label = 'y = x^2';
      } else if (v.curve === 'cubic') {
        d1 = 3 * xx * xx;
        d2 = 6 * xx;
        label = 'y = x^3';
      } else if (v.curve === 'sine') {
        d1 = Math.cos(xx);
        d2 = -Math.sin(xx);
        label = 'y = sin x';
      } else if (v.curve === 'exp') {
        d1 = Math.exp(xx);
        d2 = Math.exp(xx);
        label = 'y = e^x';
      } else if (v.curve === 'log') {
        d1 = 1 / xx;
        d2 = -1 / (xx * xx);
        label = 'y = ln x';
      }
      const denom = Math.pow(1 + d1 * d1, 1.5);
      const kappa = Math.abs(denom === 0 ? 0 : d2 / denom);
      const radius = kappa === 0 ? Infinity : 1 / kappa;
      const angle = Math.atan(d1) * 180 / Math.PI;
      const out = [
        'Curvature',
        '---------',
        `Curve:               ${label}`,
        `Point x:             ${fix(x, 4)}`,
        `First derivative:    ${fix(d1, 6)}`,
        `Second derivative:   ${fix(d2, 6)}`,
        '',
        'kappa = |y\'\'| / (1 + y\'^2)^(3/2)',
        `CURVATURE:           ${fix(kappa, 6)} per unit length`,
        `Radius of curvature: ${radius === Infinity ? 'infinite (straight line)' : fix(radius, 6)}`,
        `Tangent angle:       ${fix(angle, 3)} degrees`,
        '',
        `Unit tangent vector: (${fix(1 / Math.sqrt(1 + d1 * d1), 4)}, ${fix(d1 / Math.sqrt(1 + d1 * d1), 4)})`,
        `Bend is ${d2 > 0 ? 'concave up (turning left)' : d2 < 0 ? 'concave down (turning right)' : 'locally straight'}`,
        `How sharply it turns over 0.1 units: about ${fix(kappa * 0.1, 6)} radians`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-customer-acquisition-cost-cac-calculator',
    group: G,
    cat: 'math',
    name: 'Customer Acquisition Cost CAC Calculator',
    desc: 'Blended CAC against customer lifetime value, payback period and the LTV to CAC ratio.',
    fields: [
      { k: 'marketing', l: 'Marketing spend ($)', t: 'number', v: 20000 },
      { k: 'salesCost', l: 'Sales team cost ($)', t: 'number', v: 15000 },
      { k: 'customers', l: 'New customers won', t: 'number', v: 100 },
      { k: 'arpu', l: 'Monthly revenue per customer ($)', t: 'number', v: 60 },
      { k: 'margin', l: 'Gross margin (%)', t: 'number', v: 70 },
      { k: 'churn', l: 'Monthly churn (%)', t: 'number', v: 3 }
    ],
    run: (v) => {
      const marketing = Math.max(0, n(v.marketing));
      const salesCost = Math.max(0, n(v.salesCost));
      const customers = Math.max(1, n(v.customers, 1));
      const arpu = Math.max(0, n(v.arpu));
      const margin = Math.min(100, Math.max(0, n(v.margin))) / 100;
      const churn = Math.max(0.01, n(v.churn, 3)) / 100;
      const spend = marketing + salesCost;
      const cac = spend / customers;
      const grossPerMonth = arpu * margin;
      const lifetime = 1 / churn;
      const ltv = grossPerMonth * lifetime;
      const ratio = div(ltv, cac);
      const payback = div(cac, grossPerMonth);
      const out = [
        'Customer acquisition cost',
        '-------------------------',
        `Marketing spend:     ${usd(marketing, 0)}`,
        `Sales cost:          ${usd(salesCost, 0)}`,
        `Total spend:         ${usd(spend, 0)}`,
        `Customers won:       ${fix(customers, 0)}`,
        '',
        `CAC (marketing only): ${usd(div(marketing, customers), 2)}`,
        `CAC (all-in):         ${usd(cac, 2)}`,
        '',
        `Monthly gross profit per customer: ${usd(grossPerMonth, 2)}`,
        `Average customer lifetime:        ${fix(lifetime, 1)} months`,
        `LTV:                 ${usd(ltv, 2)}`,
        `LTV to CAC ratio:    ${fix(ratio, 2)}:1`,
        `CAC payback:         ${fix(payback, 1)} months`,
        '',
        ratio >= 3
          ? 'Healthy: LTV is at least three times CAC.'
          : ratio >= 1
            ? 'Marginal: the model works but leaves little room for error.'
            : 'Losing money on each customer at these assumptions.',
        `Maximum affordable CAC at a 3:1 target: ${usd(ltv / 3, 2)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-daily-time-savings-calculator',
    group: G,
    cat: 'math',
    name: 'Daily Time Savings Calculator',
    desc: 'Turn minutes saved per task each day into hours and money saved per month and year.',
    fields: [
      { k: 'minutes', l: 'Minutes saved per task', t: 'number', v: 8 },
      { k: 'tasks', l: 'Tasks per day', t: 'number', v: 5 },
      { k: 'days', l: 'Working days per month', t: 'number', v: 21 },
      { k: 'rate', l: 'Value of an hour ($)', t: 'number', v: 35 },
      { k: 'people', l: 'People doing the task', t: 'number', v: 1 }
    ],
    run: (v) => {
      const minutes = Math.max(0, n(v.minutes));
      const tasks = Math.max(0, n(v.tasks));
      const days = Math.min(31, Math.max(0, n(v.days)));
      const rate = Math.max(0, n(v.rate));
      const people = Math.max(1, n(v.people, 1));
      const perDayMin = minutes * tasks * people;
      const perMonthMin = perDayMin * days;
      const perYearHours = (perMonthMin * 12) / 60;
      const out = [
        'Daily time savings',
        '------------------',
        `${fix(minutes, 1)} minutes saved on ${fix(tasks, 0)} task(s) by ${fix(people, 0)} people`,
        `Saved per day:       ${fix(perDayMin, 1)} minutes (${fix(perDayMin / 60, 2)} hours)`,
        `Saved per week:      ${fix((perDayMin * 5) / 60, 2)} hours`,
        `Saved per month:     ${fix(perMonthMin / 60, 2)} hours`,
        `Saved per year:      ${fix(perYearHours, 1)} hours (${fix(perYearHours / 8, 1)} working days)`,
        '',
        `Value per month:     ${usd((perDayMin / 60) * rate * days, 2)}`,
        `Value per year:      ${usd(perYearHours * rate, 0)}`,
        `Break-even if a tool costs ${usd(50, 0)}/month: ${fix(div(50, (perDayMin / 60) * rate * days) * 100, 1)}% of the saving`,
        '',
        `If the saving were ten times larger: ${fix((perDayMin * 10 * 12 * days) / 60, 0)} hours a year`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-debt-consolidation-calculator',
    group: G,
    cat: 'math',
    name: 'Debt Consolidation Calculator',
    desc: 'Compare the interest on several debts with one consolidation loan covering them.',
    fields: [
      { k: 'debts', l: 'Debts (name, balance, rate %, payment)', t: 'textarea', v: 'Credit card, 8000, 22, 250\nPersonal loan, 12000, 11, 320\nStore card, 3000, 26, 120' },
      { k: 'newRate', l: 'Consolidation loan rate (%)', t: 'number', v: 9.5 },
      { k: 'term', l: 'Consolidation term (years)', t: 'number', v: 5 },
      { k: 'fee', l: 'Loan fee ($)', t: 'number', v: 300 }
    ],
    run: (v) => {
      const raw = String(v.debts || '');
      const lines = raw.split(/\r?\n/);
      let totalBal = 0;
      let weighted = 0;
      let totalPay = 0;
      let oldInterest = 0;
      const rows = [];
      for (let k = 0; k < lines.length; k++) {
        const line = lines[k].trim();
        if (!line) continue;
        const p = line.split(/[,;|]/);
        const name = (p[0] || 'Debt').trim().slice(0, 16);
        const bal = Math.max(0, n(p[1]));
        const apr = Math.max(0, n(p[2]));
        const pay = Math.max(0, n(p[3]));
        if (bal <= 0) continue;
        totalBal += bal;
        weighted += bal * apr;
        totalPay += pay;
        let b = bal;
        let ints = 0;
        const i = apr / 1200;
        let months = 0;
        for (let m = 1; m <= 600; m++) {
          if (b <= 0.005) break;
          const int = b * i;
          if (pay <= int) { months = 999; break; }
          b = b + int - Math.min(b + int, pay);
          ints += int;
          months = m;
        }
        oldInterest += ints;
        rows.push(`${padR(name, 16)}${padL(usd(bal, 0), 10)}${padL(fix(apr, 1) + '%', 7)}${padL(usd(pay, 0), 8)}`);
      }
      const avgRate = div(weighted, totalBal);
      const newRate = Math.max(0, n(v.newRate));
      const term = Math.min(40, Math.max(1, n(v.term, 1)));
      const fee = Math.max(0, n(v.fee));
      const principal = totalBal + fee;
      const k = Math.round(term * 12);
      const i = newRate / 1200;
      const pay = pmt(principal, i, k);
      const newInterest = pay * k - principal;
      const out = [
        'Debt consolidation',
        '------------------',
        `${padR('Debt', 16)}${padL('Balance', 10)}${padL('Rate', 7)}${padL('Payment', 8)}`,
        ...rows,
        '',
        `Total debt:          ${usd(totalBal, 0)}`,
        `Weighted average rate: ${fix(avgRate, 2)}%`,
        `Current monthly payments: ${usd(totalPay, 0)}`,
        '',
        `Consolidation loan at ${fix(newRate, 2)}% over ${fix(term, 1)} years`,
        `  Amount including fee: ${usd(principal, 0)}`,
        `  New monthly payment:  ${usd(pay, 2)}`,
        `  Monthly change:       ${usd(pay - totalPay, 2)}`,
        `  Interest over the term: ${usd(newInterest, 0)}`,
        `  Interest if paid as-is: ${usd(oldInterest, 0)}`,
        `  Interest saved:       ${usd(oldInterest - newInterest, 0)}`,
        '',
        newInterest < oldInterest
          ? 'The consolidation saves interest as entered.'
          : 'Careful: a longer term can cost more interest than the old debts.',
        `Rate cut: ${fix(avgRate - newRate, 2)} percentage points`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-debt-coverage-ratio-calculator',
    group: G,
    cat: 'math',
    name: 'Debt Coverage Ratio Calculator',
    desc: 'Debt service coverage from net operating income, with borrowing headroom.',
    fields: [
      { k: 'noi', l: 'Net operating income ($/year)', t: 'number', v: 250000 },
      { k: 'debtService', l: 'Annual debt service ($)', t: 'number', v: 150000 },
      { k: 'target', l: 'Lender minimum DSCR', t: 'number', v: 1.25 },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: 7 },
      { k: 'amort', l: 'Amortisation (years)', t: 'number', v: 25 }
    ],
    run: (v) => {
      const noi = Math.max(0, n(v.noi));
      const ds = Math.max(1, n(v.debtService, 1));
      const target = Math.max(0.1, n(v.target, 1.25));
      const rate = Math.max(0, n(v.rate));
      const amort = Math.max(1, n(v.amort, 25));
      const dscr = noi / ds;
      const maxDs = noi / target;
      const i = rate / 1200;
      const monthlyMax = maxDs / 12;
      const maxLoan = i === 0 ? monthlyMax * amort * 12 : monthlyMax * (1 - Math.pow(1 + i, -amort * 12)) / i;
      const out = [
        'Debt service coverage ratio',
        '---------------------------',
        `Net operating income:  ${usd(noi, 0)} a year`,
        `Annual debt service:   ${usd(ds, 0)}`,
        `Monthly debt service:  ${usd(ds / 12, 0)}`,
        '',
        `DSCR:                  ${fix(dscr, 3)}`,
        `Lender minimum:        ${fix(target, 2)}`,
        dscr >= target ? 'Passes the lender test as it stands.' : 'Below the usual lender minimum.',
        '',
        `Maximum debt service at ${fix(target, 2)}x: ${usd(maxDs, 0)} a year`,
        `Surplus cash after debt: ${usd(noi - ds, 0)}`,
        `Cushion before breaching the covenant: ${usd(Math.max(0, noi - ds * target), 0)}`,
        '',
        `At ${fix(rate, 2)}% over ${fix(amort, 0)} years, ${usd(maxDs, 0)} of annual`,
        `debt service supports a loan of about ${usd(maxLoan, 0)}.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-debt-payoff-calculator',
    group: G,
    cat: 'math',
    name: 'Debt Payoff Calculator',
    desc: 'Payoff date and interest for a debt at a fixed monthly payment, with and without extra.',
    fields: [
      { k: 'balance', l: 'Balance ($)', t: 'number', v: 15000 },
      { k: 'apr', l: 'Annual interest rate (%)', t: 'number', v: 18 },
      { k: 'payment', l: 'Monthly payment ($)', t: 'number', v: 400 },
      { k: 'extra', l: 'Extra per month ($)', t: 'number', v: 100 }
    ],
    run: (v) => {
      const balance = Math.max(0, n(v.balance));
      const apr = Math.max(0, n(v.apr));
      const payment = Math.max(0, n(v.payment));
      const extra = Math.max(0, n(v.extra));
      const i = apr / 1200;
      const run = (pay) => {
        let b = balance;
        let months = 0;
        let interest = 0;
        for (let m = 1; m <= 1200; m++) {
          if (b <= 0.005) break;
          const int = b * i;
          if (pay <= int) return { months: -1, interest: 0, stuck: true };
          const principal = Math.min(b, pay - int);
          b -= principal;
          interest += int;
          months = m;
        }
        return { months, interest };
      };
      const a = run(payment);
      const b2 = run(payment + extra);
      const fmtM = (m) => (m < 0 ? 'never at this payment' : `${Math.floor(m / 12)} yr ${m % 12} mo (${m} payments)`);
      const out = [
        'Debt payoff',
        '-----------',
        `Balance:             ${usd(balance, 2)} at ${fix(apr, 2)}%`,
        `Monthly interest at the start: ${usd((balance * i), 2)}`,
        '',
        `Payment ${usd(payment, 2)}: ${fmtM(a.months)}`,
        a.months > 0 ? `  Interest: ${usd(a.interest, 2)}, total paid ${usd(balance + a.interest, 2)}` : '  Payment does not cover the interest.',
        '',
        `Payment ${usd(payment + extra, 2)}: ${fmtM(b2.months)}`,
        b2.months > 0 ? `  Interest: ${usd(b2.interest, 2)}, total paid ${usd(balance + b2.interest, 2)}` : '  Payment does not cover the interest.',
        '',
        a.months > 0 && b2.months > 0
          ? `Extra ${usd(extra, 0)} a month saves ${usd(a.interest - b2.interest, 0)} and ${a.months - b2.months} payments.`
          : 'Increase the payment until it beats the monthly interest charge.',
        `Payment needed to clear in 24 months: ${usd(pmt(balance, i, 24), 2)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-debt-to-asset-ratio-calculator',
    group: G,
    cat: 'math',
    name: 'Debt To Asset Ratio Calculator',
    desc: 'Share of total assets funded by debt, with equity and debt to equity ratios.',
    fields: [
      { k: 'debt', l: 'Total debt / liabilities ($)', t: 'number', v: 300000 },
      { k: 'assets', l: 'Total assets ($)', t: 'number', v: 500000 }
    ],
    run: (v) => {
      const debt = Math.max(0, n(v.debt));
      const assets = Math.max(1, n(v.assets, 1));
      const ratio = debt / assets;
      const equity = assets - debt;
      const out = [
        'Debt to asset ratio',
        '-------------------',
        `Total debt:          ${usd(debt, 0)}`,
        `Total assets:        ${usd(assets, 0)}`,
        '',
        `DEBT TO ASSET RATIO: ${fix(ratio, 3)} (${pct(ratio, 1)})`,
        `Equity:              ${usd(equity, 0)}`,
        `Debt to equity:      ${fix(div(debt, equity), 3)}`,
        `Equity to asset:     ${pct(div(equity, assets), 1)}`,
        '',
        ratio < 0.4
          ? 'Conservative leverage.'
          : ratio < 0.6
            ? 'Moderate leverage, typical for many operating businesses.'
            : 'Highly levered: creditors fund most of the asset base.',
        `Each ${usd(100, 0)} of assets carries ${usd(100 * ratio, 0)} of debt.`,
        `Debt room before the ratio reaches 0.75: ${usd(Math.max(0, assets * 0.75 - debt), 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-debtor-days-calculator',
    group: G,
    cat: 'math',
    name: 'Debtor Days Calculator',
    desc: 'Days sales outstanding from receivables and revenue, plus the collection cycle reading.',
    fields: [
      { k: 'receivables', l: 'Accounts receivable ($)', t: 'number', v: 120000 },
      { k: 'revenue', l: 'Revenue for the period ($)', t: 'number', v: 1200000 },
      { k: 'days', l: 'Days in the period', t: 'number', v: 365 },
      { k: 'terms', l: 'Standard payment terms (days)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const ar = Math.max(0, n(v.receivables));
      const revenue = Math.max(1, n(v.revenue, 1));
      const days = Math.max(1, n(v.days, 365));
      const terms = Math.max(0, n(v.terms));
      const dso = (ar / revenue) * days;
      const turnover = div(revenue, ar);
      const daily = revenue / days;
      const out = [
        'Debtor days',
        '-----------',
        `Accounts receivable: ${usd(ar, 0)}`,
        `Revenue:             ${usd(revenue, 0)} over ${fix(days, 0)} days`,
        `Daily sales:         ${usd(daily, 0)}`,
        '',
        `DEBTOR DAYS:         ${fix(dso, 1)} days`,
        `Receivables turnover: ${fix(turnover, 2)} times a year`,
        `Standard terms:      ${fix(terms, 0)} days`,
        dso <= terms
          ? 'Collections are inside the agreed terms.'
          : `Customers are paying ${fix(dso - terms, 1)} days late on average.`,
        '',
        `Cash tied up versus terms: ${usd(Math.max(0, (dso - terms) * daily), 0)}`,
        `Cutting debtor days by 10 frees ${usd(daily * 10, 0)} of cash.`,
        `Every extra day of DSO costs about ${usd(daily, 0)} in working capital.`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-decimal-to-bcd-converter',
    group: G,
    cat: 'math',
    name: 'Decimal To BCD Converter',
    desc: 'Convert a decimal number into 4-bit binary coded decimal nibbles and packed bytes.',
    fields: [
      { k: 'value', l: 'Decimal number', t: 'text', v: '4729.5' }
    ],
    run: (v) => {
      const raw = String(v.value == null ? '' : v.value).trim();
      const neg = raw.charAt(0) === '-';
      const clean = raw.replace(/[^0-9.]/g, '');
      const parts = clean.split('.');
      const intPart = (parts[0] || '0').replace(/^0+(?=\d)/, '');
      const fracPart = (parts[1] || '').replace(/0+$/, '');
      const bits = (d) => ('0000' + parseInt(d, 10).toString(2)).slice(-4);
      const intNibbles = intPart.split('').map(bits);
      const fracNibbles = fracPart ? fracPart.split('').map(bits) : [];
      const all = intNibbles.join(' ') + (fracNibbles.length ? ' . ' + fracNibbles.join(' ') : '');
      const hexDigits = (intNibbles.join('') + fracNibbles.join('')).match(/.{1,4}/g) || [];
      const packed = (intPart + fracPart).match(/.{1,2}/g) || [];
      const packedHex = packed.map((p) => '0x' + p.split('').map((d) => parseInt(d, 10).toString(16).toUpperCase()).join(''));
      const out = [
        'Decimal to BCD',
        '---------------',
        `Input:               ${raw}${neg ? ' (negative)' : ''}`,
        `Integer digits:      ${intPart || '0'}`,
        `Fraction digits:     ${fracPart || 'none'}`,
        '',
        `BCD:                 ${neg ? '- ' : ''}${all}`,
        `Nibbles used:        ${intNibbles.length + fracNibbles.length}`,
        `Integer nibble hex:  ${intNibbles.length ? '0x' + intPart : '0x0'}`,
        `Fraction nibble hex: ${fracNibbles.length ? '0x' + fracPart : 'n/a'}`,
        '',
        `Byte stream (hex):   ${packedHex.join(' ') || 'n/a'}`,
        `Nibble string:       ${hexDigits.join('') || 'n/a'}`,
        '',
        `Bit count:           ${(intNibbles.length + fracNibbles.length) * 4} bits`,
        'Each decimal digit is stored in its own 4-bit group, so 9',
        'becomes 1001 and 47 becomes 0100 0111. Only digits 0-9 are',
        'valid in BCD.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-depreciation-calculator',
    group: G,
    cat: 'math',
    name: 'Depreciation Calculator',
    desc: 'Yearly depreciation schedule under straight-line, double-declining or sum-of-years-digits.',
    fields: [
      { k: 'cost', l: 'Asset cost ($)', t: 'number', v: 50000 },
      { k: 'salvage', l: 'Salvage value ($)', t: 'number', v: 5000 },
      { k: 'life', l: 'Useful life (years)', t: 'number', v: 5 },
      { k: 'method', l: 'Method', t: 'select', v: 'sl', opts: [{ v: 'sl', l: 'Straight line' }, { v: 'ddb', l: 'Double declining balance' }, { v: 'syd', l: 'Sum of years digits' }] }
    ],
    run: (v) => {
      const cost = Math.max(0, n(v.cost));
      const salvage = Math.min(cost, Math.max(0, n(v.salvage)));
      const life = Math.min(40, Math.max(1, Math.round(n(v.life, 5))));
      const method = v.method || 'sl';
      const base = cost - salvage;
      const syd = (life * (life + 1)) / 2;
      const rows = [];
      let book = cost;
      let total = 0;
      for (let y = 1; y <= life; y++) {
        let dep;
        if (method === 'sl') dep = base / life;
        else if (method === 'ddb') dep = Math.min(book * (2 / life), Math.max(0, book - salvage));
        else dep = base * ((life - y + 1) / syd);
        dep = Math.max(0, Math.min(dep, book - salvage));
        book -= dep;
        total += dep;
        rows.push(`${padR('Year ' + y, 8)}${padL(usd(dep, 0), 12)}${padL(usd(book, 0), 14)}`);
      }
      const names = { sl: 'straight line', ddb: 'double declining balance', syd: 'sum of years digits' };
      const out = [
        'Depreciation schedule',
        '---------------------',
        `Cost:                ${usd(cost, 0)}`,
        `Salvage:             ${usd(salvage, 0)}`,
        `Depreciable base:    ${usd(base, 0)}`,
        `Life:                ${life} years`,
        `Method:              ${names[method]}`,
        '',
        `${padR('Year', 8)}${padL('Expense', 12)}${padL('Book value', 14)}`,
        ...rows,
        '',
        `Total depreciation:  ${usd(total, 0)}`,
        method === 'sl'
          ? `Equal charge of ${usd(base / life, 0)} every year.`
          : method === 'ddb'
            ? `First-year rate ${pct(2 / life, 1)} on the opening book value.`
            : `First-year fraction ${pct(1 / syd * life, 1)} falling each year.`,
        `Monthly charge in year one: ${usd(rows.length ? base / life / 12 : 0, 0)} (straight-line equivalent)`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-derivative-calculator',
    group: G,
    cat: 'math',
    name: 'Derivative Calculator',
    desc: 'Differentiate a polynomial given as coefficients and evaluate it at a point.',
    fields: [
      { k: 'coefs', l: 'Coefficients, highest power first', t: 'text', v: '3, 2, -5, 7' },
      { k: 'x', l: 'Evaluate at x', t: 'number', v: 2 }
    ],
    run: (v) => {
      const raw = String(v.coefs == null ? '' : v.coefs);
      const toks = raw.split(/[,\s;]+/).filter((s) => s !== '');
      const coefs = toks.map((s) => {
        const p = parseFloat(s.replace(/[^0-9eE+.\-]/g, ''));
        return Number.isFinite(p) ? p : 0;
      });
      const cs = coefs.length ? coefs : [0];
      const x = n(v.x, 0);
      const polyStr = (arr) => {
        const deg = arr.length - 1;
        const parts = [];
        for (let i = 0; i < arr.length; i++) {
          const c = arr[i];
          const p = deg - i;
          if (c === 0) continue;
          const sign = c < 0 ? (parts.length ? ' - ' : '-') : parts.length ? ' + ' : '';
          const a = Math.abs(c);
          const coef = a === 1 && p > 0 ? '' : String(a);
          const pw = p === 0 ? '' : p === 1 ? 'x' : 'x^' + p;
          parts.push(sign + coef + pw);
        }
        return parts.length ? parts.join('') : '0';
      };
      const ev = (arr) => {
        const deg = arr.length - 1;
        let s = 0;
        for (let i = 0; i < arr.length; i++) s += arr[i] * Math.pow(x, deg - i);
        return s;
      };
      const d1 = cs.map((c, i) => c * (cs.length - 1 - i)).slice(0, cs.length - 1);
      const d2 = d1.map((c, i) => c * (d1.length - 1 - i)).slice(0, d1.length - 1);
      const val = ev(cs);
      const slope = d1.length ? ev(d1) : 0;
      const curv = d2.length ? ev(d2) : 0;
      const out = [
        'Derivative',
        '----------',
        `f(x)     = ${polyStr(cs)}`,
        `f\'(x)    = ${polyStr(d1)}`,
        `f\'\'(x)   = ${polyStr(d2)}`,
        '',
        `At x = ${fix(x, 4)}:`,
        `  f(x)      = ${fix(val, 6)}`,
        `  f\'(x)     = ${fix(slope, 6)}`,
        `  f\'\'(x)    = ${fix(curv, 6)}`,
        '',
        `Tangent line: y = ${fix(val, 4)} + ${fix(slope, 4)}(x - ${fix(x, 4)})`,
        slope === 0 ? 'Stationary point: the slope is zero here.' : slope > 0 ? 'Function is increasing at this point.' : 'Function is decreasing at this point.',
        curv > 0 ? 'Concave up.' : curv < 0 ? 'Concave down.' : 'Second derivative is zero.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-directional-derivative-calculator',
    group: G,
    cat: 'math',
    name: 'Directional Derivative Calculator',
    desc: 'Directional derivative of a scalar field along a unit direction vector.',
    fields: [
      { k: 'grad', l: 'Gradient components', t: 'text', v: '2, 3, -1' },
      { k: 'dir', l: 'Direction vector', t: 'text', v: '1, 1, 0' },
      { k: 'point', l: 'Point (for reference)', t: 'text', v: '1, 2, 0' }
    ],
    run: (v) => {
      const parse = (str) => String(str == null ? '' : str).split(/[,\s;]+/).filter((s) => s !== '').map((s) => {
        const p = parseFloat(s.replace(/[^0-9eE+.\-]/g, ''));
        return Number.isFinite(p) ? p : 0;
      });
      const g = parse(v.grad);
      const d0 = parse(v.dir);
      const dim = Math.min(g.length, d0.length);
      let dot = 0;
      let norm = 0;
      let gnorm = 0;
      const unit = [];
      for (let i = 0; i < dim; i++) norm += d0[i] * d0[i];
      norm = Math.sqrt(norm);
      for (let i = 0; i < dim; i++) unit.push(norm === 0 ? 0 : d0[i] / norm);
      for (let i = 0; i < dim; i++) {
        dot += g[i] * unit[i];
        gnorm += g[i] * g[i];
      }
      gnorm = Math.sqrt(gnorm);
      const cosT = gnorm > 0 && norm > 0 ? div(dot, gnorm) : 0;
      const angle = Math.acos(Math.min(1, Math.max(-1, cosT))) * 180 / Math.PI;
      const out = [
        'Directional derivative',
        '-----------------------',
        `Gradient (${dim} components): ${g.slice(0, dim).map((x) => fix(x, 4)).join(', ')}`,
        `Direction vector:            ${d0.slice(0, dim).map((x) => fix(x, 4)).join(', ')}`,
        `Point:                       ${String(v.point || '').trim() || 'n/a'}`,
        '',
        `|direction| (length):        ${fix(norm, 6)}`,
        `Unit direction u:            ${unit.map((x) => fix(x, 6)).join(', ')}`,
        `|gradient|:                  ${fix(gnorm, 6)}`,
        '',
        `DIRECTIONAL DERIVATIVE:      ${fix(dot, 6)}`,
        `Rate of greatest increase:   ${fix(gnorm, 6)} along the gradient`,
        `Angle to the gradient:       ${fix(angle, 3)} degrees`,
        '',
        dot > 0 ? 'Function increases in this direction.' : dot < 0 ? 'Function decreases in this direction.' : 'Direction is tangential: no change at first order.',
        `Steepest ascent vector: ${g.slice(0, dim).map((x) => fix(x, 4)).join(', ')}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-discount-factor-calculator',
    group: G,
    cat: 'math',
    name: 'Discount Factor Calculator',
    desc: 'Discount factor and present value at a given rate, with a factor table by period.',
    fields: [
      { k: 'rate', l: 'Discount rate (%)', t: 'number', v: 8 },
      { k: 'periods', l: 'Periods (years)', t: 'number', v: 10 },
      { k: 'cash', l: 'Future cash flow ($)', t: 'number', v: 10000 }
    ],
    run: (v) => {
      const rate = n(v.rate) / 100;
      const periods = Math.max(0, n(v.periods));
      const cash = n(v.cash);
      const df = 1 / Math.pow(1 + rate, periods);
      const pv = cash * df;
      const rows = [];
      const upto = Math.min(10, Math.round(periods));
      for (let t = 1; t <= upto; t++) {
        rows.push(`${padR('Year ' + t, 8)}${padL(fix(1 / Math.pow(1 + rate, t), 5), 10)}${padL(usd(cash / Math.pow(1 + rate, t), 2), 13)}`);
      }
      const annuity = rate === 0 ? periods : (1 - Math.pow(1 + rate, -periods)) / rate;
      const out = [
        'Discount factor',
        '---------------',
        `Rate:                ${fix(rate * 100, 3)}%`,
        `Periods:             ${fix(periods, 2)}`,
        `Cash flow:           ${usd(cash, 2)}`,
        '',
        `DISCOUNT FACTOR:     ${fix(df, 6)}`,
        `Present value:       ${usd(pv, 2)}`,
        `Value destroyed by waiting: ${usd(cash - pv, 2)}`,
        '',
        `${padR('Period', 8)}${padL('Factor', 10)}${padL('PV', 13)}`,
        ...rows,
        '',
        `Annuity factor for ${fix(periods, 1)} years: ${fix(annuity, 5)}`,
        `PV of ${usd(cash, 0)} a year for ${fix(periods, 0)} years: ${usd(cash * annuity, 2)}`,
        `Effective annual rate: ${pct(Math.pow(1 + rate, 1) - 1, 3)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-dividend-discount-model-calculator',
    group: G,
    cat: 'math',
    name: 'Dividend Discount Model Calculator',
    desc: 'Gordon growth valuation from the dividend, growth rate and required return.',
    fields: [
      { k: 'd0', l: 'Dividend just paid ($)', t: 'number', v: 2 },
      { k: 'growth', l: 'Dividend growth rate (%)', t: 'number', v: 4 },
      { k: 'required', l: 'Required return (%)', t: 'number', v: 9 },
      { k: 'price', l: 'Current share price ($)', t: 'number', v: 40 }
    ],
    run: (v) => {
      const d0 = Math.max(0, n(v.d0));
      const g = n(v.growth) / 100;
      const r = n(v.required) / 100;
      const price = Math.max(0, n(v.price));
      const d1 = d0 * (1 + g);
      const valid = r > g;
      const value = valid ? d1 / (r - g) : 0;
      const implied = div(d1, price) + g;
      const upside = div(value - price, price);
      const out = [
        'Dividend discount model',
        '------------------------',
        `Dividend just paid:  ${usd(d0, 2)}`,
        `Growth rate:         ${pct(g, 2)}`,
        `Next dividend D1:    ${usd(d1, 2)}`,
        `Required return:     ${pct(r, 2)}`,
        '',
        valid ? `FAIR VALUE:          ${usd(value, 2)}` : 'FAIR VALUE:          not available, growth exceeds the required return',
        valid ? `Dividend yield term: ${pct(div(d1, value), 3)}` : 'Growth model breaks down when r is not above g.',
        `Current price:       ${usd(price, 2)}`,
        valid ? `Upside / downside:   ${pct(upside, 2)}` : 'No valuation comparison available.',
        '',
        `Implied return at market price: ${pct(implied, 3)}`,
        `Present value of growth opportunities: ${usd(valid ? value - div(d1, r) : 0, 2)}`,
        `No-growth value (D1 / r): ${usd(div(d1, r), 2)}`,
        '',
        'Gordon growth assumes a constant dividend growth rate forever'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-dividend-payout-ratio-calculator',
    group: G,
    cat: 'math',
    name: 'Dividend Payout Ratio Calculator',
    desc: 'Payout and retention ratios with the sustainable growth rate they imply.',
    fields: [
      { k: 'dps', l: 'Dividend per share ($)', t: 'number', v: 1.2 },
      { k: 'eps', l: 'Earnings per share ($)', t: 'number', v: 3 },
      { k: 'roe', l: 'Return on equity (%)', t: 'number', v: 15 },
      { k: 'price', l: 'Share price ($)', t: 'number', v: 24 }
    ],
    run: (v) => {
      const dps = Math.max(0, n(v.dps));
      const eps = Math.max(0.01, n(v.eps, 1));
      const roe = n(v.roe) / 100;
      const price = Math.max(0.01, n(v.price, 1));
      const payout = dps / eps;
      const retention = 1 - payout;
      const growth = retention * roe;
      const out = [
        'Dividend payout ratio',
        '---------------------',
        `Dividend per share:  ${usd(dps, 2)}`,
        `Earnings per share:  ${usd(eps, 2)}`,
        '',
        `PAYOUT RATIO:        ${pct(payout, 2)}`,
        `Retention ratio:     ${pct(retention, 2)}`,
        `Retained earnings per share: ${usd(eps - dps, 2)}`,
        '',
        `Sustainable growth (retention x ROE): ${pct(growth, 2)}`,
        `Dividend yield:      ${pct(div(dps, price), 2)}`,
        `Earnings yield:      ${pct(div(eps, price), 2)}`,
        `Price to earnings:   ${fix(div(price, eps), 2)}x`,
        '',
        payout > 1
          ? 'Paying out more than it earns: the dividend may not be sustainable.'
          : payout > 0.7
            ? 'High payout leaves little retained for growth.'
            : 'Retaining a healthy share of earnings for reinvestment.'
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-dividend-reinvestment-calculator',
    group: G,
    cat: 'math',
    name: 'Dividend Reinvestment Calculator',
    desc: 'Compare a reinvested dividend plan against taking the dividends in cash.',
    fields: [
      { k: 'shares', l: 'Starting shares', t: 'number', v: 100 },
      { k: 'price', l: 'Share price ($)', t: 'number', v: 25 },
      { k: 'dps', l: 'Dividend per share ($)', t: 'number', v: 1 },
      { k: 'divGrowth', l: 'Dividend growth (%)', t: 'number', v: 5 },
      { k: 'priceGrowth', l: 'Share price growth (%)', t: 'number', v: 4 },
      { k: 'years', l: 'Years', t: 'number', v: 10 }
    ],
    run: (v) => {
      const s0 = Math.max(0, n(v.shares));
      const p0 = Math.max(0.01, n(v.price, 1));
      const dps0 = Math.max(0, n(v.dps));
      const dg = n(v.divGrowth) / 100;
      const pg = n(v.priceGrowth) / 100;
      const years = Math.min(60, Math.max(1, Math.round(n(v.years, 1))));
      let sharesD = s0;
      let price = p0;
      let cash = 0;
      let divD = 0;
      for (let y = 1; y <= years; y++) {
        const dps = dps0 * Math.pow(1 + dg, y - 1);
        price = p0 * Math.pow(1 + pg, y);
        const div = sharesD * dps;
        divD += div;
        sharesD += div / price;
        cash += s0 * dps;
      }
      const dripValue = sharesD * price;
      const cashValue = s0 * price + cash;
      const out = [
        'Dividend reinvestment',
        '----------------------',
        `Starting position:    ${fix(s0, 2)} shares at ${usd(p0, 2)} = ${usd(s0 * p0, 2)}`,
        `Year ${years} share price: ${usd(price, 2)}`,
        '',
        'Reinvested (DRIP)',
        `  Dividends reinvested: ${usd(divD, 2)}`,
        `  Shares at the end:    ${fix(sharesD, 3)}`,
        `  VALUE:                ${usd(dripValue, 2)}`,
        '',
        'Dividends taken in cash',
        `  Cash collected:       ${usd(cash, 2)}`,
        `  Shares held:          ${fix(s0, 2)}`,
        `  Total value:          ${usd(cashValue, 2)}`,
        '',
        `DRIP ADVANTAGE:         ${usd(dripValue - cashValue, 2)}`,
        `Extra shares from reinvestment: ${fix(sharesD - s0, 3)}`,
        `Total return with DRIP: ${pct(div(dripValue, s0 * p0) - 1, 2)}`,
        `Total return with cash: ${pct(div(cashValue, s0 * p0) - 1, 2)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-dollar-cost-averaging-calculator',
    group: G,
    cat: 'math',
    name: 'Dollar Cost Averaging Calculator',
    desc: 'Shares bought by investing a fixed amount each month as the price moves, versus a lump sum.',
    fields: [
      { k: 'monthly', l: 'Monthly investment ($)', t: 'number', v: 300 },
      { k: 'months', l: 'Number of months', t: 'number', v: 12 },
      { k: 'start', l: 'Price at start ($)', t: 'number', v: 100 },
      { k: 'end', l: 'Price at end ($)', t: 'number', v: 120 },
      { k: 'low', l: 'Lowest price along the way ($)', t: 'number', v: 85 }
    ],
    run: (v) => {
      const monthly = Math.max(0, n(v.monthly));
      const months = Math.min(600, Math.max(1, Math.round(n(v.months, 1))));
      const start = Math.max(0.01, n(v.start, 1));
      const end = Math.max(0.01, n(v.end, 1));
      const low = Math.max(0.01, n(v.low, 1));
      let shares = 0;
      let invested = 0;
      const rows = [];
      for (let m = 1; m <= months; m++) {
        const t = (m - 1) / Math.max(1, months - 1);
        const wave = Math.sin(Math.PI * t);
        const price = start + (end - start) * t - (Math.min(start, end) - low) * wave;
        const p = Math.max(0.01, price);
        const bought = monthly / p;
        shares += bought;
        invested += monthly;
        if (m <= 3 || m === months) rows.push(`${padR('Month ' + m, 10)}${padL(usd(p, 2), 10)}${padL(fix(bought, 3), 9)}${padL(fix(shares, 3), 9)}`);
      }
      const avg = invested / shares;
      const value = shares * end;
      const lumpShares = invested / start;
      const lumpValue = lumpShares * end;
      const out = [
        'Dollar cost averaging',
        '----------------------',
        `Investing ${usd(monthly, 0)} a month for ${months} months`,
        `Prices: ${usd(start, 2)} start, low ${usd(low, 2)}, end ${usd(end, 2)}`,
        '',
        `${padR('Period', 10)}${padL('Price', 10)}${padL('Bought', 9)}${padL('Shares', 9)}`,
        ...rows,
        '',
        `Total invested:      ${usd(invested, 2)}`,
        `Shares accumulated:  ${fix(shares, 3)}`,
        `AVERAGE COST:        ${usd(avg, 2)} per share`,
        `Value at the end:    ${usd(value, 2)}`,
        `Profit:              ${usd(value - invested, 2)} (${pct(div(value - invested, invested))})`,
        '',
        `Lump sum at the start: ${fix(lumpShares, 3)} shares worth ${usd(lumpValue, 2)}`,
        value >= lumpValue
          ? `DCA beat the lump sum by ${usd(value - lumpValue, 2)}.`
          : `The lump sum beat DCA by ${usd(lumpValue - value, 2)}.`,
        `Share price at the end: ${usd(end, 2)} against an average cost of ${usd(avg, 2)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-dough-hydration-calculator',
    group: G,
    cat: 'math',
    name: 'Dough Hydration Calculator',
    desc: "Baker's percentages for flour, water, salt and starter, with true hydration including the starter.",
    fields: [
      { k: 'flour', l: 'Flour (g)', t: 'number', v: 1000 },
      { k: 'hydration', l: 'Target hydration (% of flour)', t: 'number', v: 65 },
      { k: 'salt', l: 'Salt (% of flour)', t: 'number', v: 2 },
      { k: 'starter', l: 'Starter (% of flour)', t: 'number', v: 20 },
      { k: 'starterHyd', l: 'Starter hydration (%)', t: 'number', v: 100 },
      { k: 'oil', l: 'Oil or fat (% of flour)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const flour = Math.max(1, n(v.flour, 1));
      const hydration = Math.max(0, n(v.hydration));
      const saltPct = Math.max(0, n(v.salt));
      const starterPct = Math.max(0, n(v.starter));
      const starterHyd = Math.max(0, n(v.starterHyd));
      const oilPct = Math.max(0, n(v.oil));
      const starter = (flour * starterPct) / 100;
      const starterFlour = starter / (1 + starterHyd / 100);
      const starterWater = starter - starterFlour;
      const totalFlour = flour + starterFlour;
      const water = (flour * hydration) / 100;
      const salt = (flour * saltPct) / 100;
      const oil = (flour * oilPct) / 100;
      const totalWater = water + starterWater;
      const trueHyd = div(totalWater, totalFlour);
      const dough = totalFlour + totalWater + salt + oil;
      const out = [
        'Dough hydration',
        '---------------',
        `Flour:               ${fix(flour, 0)} g`,
        `Water:               ${fix(water, 1)} g (${fix(hydration, 1)}% of flour)`,
        `Salt:                ${fix(salt, 1)} g (${fix(saltPct, 2)}%)`,
        `Starter:             ${fix(starter, 1)} g (${fix(starterPct, 1)}%)`,
        `  flour in starter:  ${fix(starterFlour, 1)} g`,
        `  water in starter:  ${fix(starterWater, 1)} g`,
        oilPct > 0 ? `Oil / fat:           ${fix(oil, 1)} g (${fix(oilPct, 1)}%)` : 'Oil / fat:           none',
        '',
        `TOTAL DOUGH:         ${fix(dough, 0)} g`,
        `Total flour:         ${fix(totalFlour, 1)} g`,
        `Total water:         ${fix(totalWater, 1)} g`,
        `TRUE HYDRATION:      ${pct(trueHyd, 1)} (starter included)`,
        '',
        'Baker\'s percentages (flour = 100%)',
        `  water   ${fix(div(water, flour) * 100, 1)}%`,
        `  salt    ${fix(div(salt, flour) * 100, 1)}%`,
        `  starter ${fix(div(starter, flour) * 100, 1)}%`,
        '',
        `Dough ball size: ${fix(div(dough, 4), 0)} g for 4 pieces, ${fix(div(dough, 2), 0)} g for 2 loaves`,
        `Rule of 72 for a 24 C dough: water = 3 x 24 - room 20 - flour 20 - friction 6 = ${fix(24 * 3 - 20 - 20 - 6, 0)} C`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-down-payment-calculator',
    group: G,
    cat: 'math',
    name: 'Down Payment Calculator',
    desc: 'Down payment, loan size, LTV and the cash needed at closing for a home purchase.',
    fields: [
      { k: 'price', l: 'Home price ($)', t: 'number', v: 400000 },
      { k: 'pct', l: 'Down payment (%)', t: 'number', v: 15 },
      { k: 'closing', l: 'Closing costs (% of price)', t: 'number', v: 3 },
      { k: 'rate', l: 'Mortgage rate (%)', t: 'number', v: 6.5 },
      { k: 'term', l: 'Term (years)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const price = Math.max(0, n(v.price));
      const pctD = Math.min(100, Math.max(0, n(v.pct))) / 100;
      const closing = Math.max(0, n(v.closing)) / 100;
      const rate = Math.max(0, n(v.rate));
      const term = Math.max(1, Math.round(n(v.term, 30)));
      const down = price * pctD;
      const loan = price - down;
      const ltv = div(loan, price);
      const closingCost = price * closing;
      const i = rate / 1200;
      const pay = pmt(loan, i, term * 12);
      const pmi = ltv > 0.8 ? (loan * 0.006) / 12 : 0;
      const out = [
        'Down payment',
        '-------------',
        `Home price:          ${usd(price, 0)}`,
        `Down payment:        ${usd(down, 0)} (${fix(pctD * 100, 1)}%)`,
        `Loan amount:         ${usd(loan, 0)}`,
        `Loan to value:       ${pct(ltv, 1)}`,
        '',
        `Closing costs (${fix(closing * 100, 1)}%): ${usd(closingCost, 0)}`,
        `CASH NEEDED:         ${usd(down + closingCost, 0)}`,
        '',
        `Monthly principal and interest: ${usd(pay, 2)}`,
        pmi > 0 ? `Estimated PMI:       ${usd(pmi, 2)} a month until LTV reaches 80%` : 'No PMI: the down payment is 20% or more.',
        pmi > 0 ? `Extra down needed to avoid PMI: ${usd(Math.max(0, price * 0.2 - down), 0)}` : `You are ${usd(Math.max(0, down - price * 0.2), 0)} above the 20% mark.`,
        '',
        `Each extra 1% down:  ${usd(price * 0.01, 0)} up front, ${usd(Math.abs(pmt(Math.max(0, loan - price * 0.01), i, term * 12) - pay), 2)} less per month`,
        `3.5% FHA minimum:    ${usd(price * 0.035, 0)}`,
        `20% conventional:    ${usd(price * 0.2, 0)}`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-ebit-margin-calculator',
    group: G,
    cat: 'math',
    name: 'EBIT Margin Calculator',
    desc: 'Operating margin from revenue and costs, with the path from gross profit to EBIT.',
    fields: [
      { k: 'revenue', l: 'Revenue ($)', t: 'number', v: 1200000 },
      { k: 'cogs', l: 'Cost of goods sold ($)', t: 'number', v: 700000 },
      { k: 'opex', l: 'Operating expenses ($)', t: 'number', v: 300000 },
      { k: 'da', l: 'Depreciation and amortisation ($)', t: 'number', v: 50000 },
      { k: 'interest', l: 'Interest expense ($)', t: 'number', v: 20000 }
    ],
    run: (v) => {
      const revenue = Math.max(1, n(v.revenue, 1));
      const cogs = Math.max(0, n(v.cogs));
      const opex = Math.max(0, n(v.opex));
      const da = Math.max(0, n(v.da));
      const interest = Math.max(0, n(v.interest));
      const gross = revenue - cogs;
      const ebitda = gross - opex;
      const ebit = ebitda - da;
      const pretax = ebit - interest;
      const out = [
        'EBIT margin',
        '-----------',
        `Revenue:             ${usd(revenue, 0)}`,
        `Cost of goods sold:  ${usd(cogs, 0)}`,
        `Gross profit:        ${usd(gross, 0)} (${pct(div(gross, revenue), 1)} margin)`,
        `Operating expenses:  ${usd(opex, 0)}`,
        `EBITDA:              ${usd(ebitda, 0)} (${pct(div(ebitda, revenue), 1)} margin)`,
        `Depreciation:        ${usd(da, 0)}`,
        `EBIT:                ${usd(ebit, 0)}`,
        '',
        `EBIT MARGIN:         ${pct(div(ebit, revenue), 2)}`,
        `Interest expense:    ${usd(interest, 0)}`,
        `Pre-tax profit:      ${usd(pretax, 0)} (${pct(div(pretax, revenue), 2)} margin)`,
        '',
        `Each extra ${usd(1000, 0)} of revenue at this margin adds ${usd(div(ebit, revenue) * 1000, 0)} of EBIT.`,
        `Depreciation lifts the EBITDA margin ${fix(div(ebitda, revenue) * 100 - div(ebit, revenue) * 100, 1)} points above the EBIT margin`
      ];
      return out.join('\n');
    }
  });

  add({
    id: 'b17-effective-interest-rate-calculator',
    group: G,
    cat: 'math',
    name: 'Effective Interest Rate Calculator',
    desc: 'Convert a nominal rate into the effective annual rate for any compounding frequency.',
    fields: [
      { k: 'nominal', l: 'Nominal annual rate (%)', t: 'number', v: 12 },
      { k: 'periods', l: 'Compounding periods per year', t: 'number', v: 12 },
      { k: 'principal', l: 'Principal ($)', t: 'number', v: 10000 },
      { k: 'years', l: 'Years', t: 'number', v: 1 }
    ],
    run: (v) => {
      const nominal = n(v.nominal) / 100;
      const m = Math.max(1, Math.round(n(v.periods, 12)));
      const P = Math.max(0, n(v.principal));
      const years = Math.max(0, n(v.years, 1));
      const per = nominal / m;
      const ear = Math.pow(1 + per, m) - 1;
      const cont = Math.exp(nominal) - 1;
      const balance = P * Math.pow(1 + per, m * years);
      const rows = [1, 2, 4, 12, 365].map((k) => `${padR(k + 'x a year', 12)}${padL(pct(Math.pow(1 + nominal / k, k) - 1, 4), 12)}`);
      const out = [
        'Effective interest rate',
        '------------------------',
        `Nominal rate:        ${pct(nominal, 4)}`,
        `Compounding:         ${m} times a year`,
        `Rate per period:     ${pct(per, 5)}`,
        '',
        `EFFECTIVE ANNUAL RATE: ${pct(ear, 4)}`,
        `Continuous limit:      ${pct(cont, 4)}`,
        '',
        `Balance of ${usd(P, 0)} after ${fix(years, 2)} years: ${usd(balance, 2)}`,
        `Interest paid:       ${usd(balance - P, 2)}`,
        `Extra over the nominal rate: ${pct(ear - nominal, 4)}`,
        '',
        `${padR('Frequency', 12)}${padL('Effective rate', 14)}`,
        ...rows,
        '',
        'More frequent compounding raises the effective rate towards',
        'the continuous limit of e^r - 1.'
      ];
      return out.join('\n');
    }
  });
})();
