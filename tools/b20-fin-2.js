(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------- shared pure helpers ---------- */
  const isNum = (x) => typeof x === 'number' && isFinite(x);
  const grp = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const m = (x, sym, d) => {
    const s = sym === undefined ? '$' : sym;
    const dd = d === undefined ? 2 : d;
    let n = Number(x);
    if (!isFinite(n)) n = 0;
    const neg = n < 0;
    const parts = Math.abs(n).toFixed(dd).split('.');
    return (neg ? '-' : '') + s + grp(parts[0]) + (parts[1] ? '.' + parts[1] : '');
  };
  const mi = (x, d) => m(x, '\u20b9', d === undefined ? 0 : d);
  const plain = (x, d) => m(x, '', d === undefined ? 2 : d);
  const pc = (x, d) => {
    let n = Number(x);
    if (!isFinite(n)) n = 0;
    return n.toFixed(d === undefined ? 2 : d) + '%';
  };
  const multi = (x, d) => {
    let n = Number(x);
    if (!isFinite(n)) n = 0;
    return n.toFixed(d === undefined ? 2 : d) + 'x';
  };
  const hr = (memo) => (memo || '-').repeat(memo ? 4 : 46);
  const row = (label, val, w) => String(label).padEnd(w === undefined ? 30 : w, ' ') + ': ' + val;
  const yrs = (mo) => {
    const n = Math.max(0, Math.round(num(mo, 0)));
    const y = Math.floor(n / 12), r = n % 12;
    if (y === 0) return r + (r === 1 ? ' month' : ' months');
    if (r === 0) return y + (y === 1 ? ' year' : ' years');
    return y + 'y ' + r + 'm';
  };
  const pmtOf = (P, ratePct, nMonths) => {
    const p = Math.max(0, num(P, 0));
    const n = Math.max(0, Math.round(num(nMonths, 0)));
    const r = num(ratePct, 0) / 1200;
    if (p === 0 || n === 0) return 0;
    if (r <= 0) return p / n;
    const f = Math.pow(1 + r, n);
    if (!isFinite(f) || f <= 1) return p / n;
    return (p * r * f) / (f - 1);
  };
  const amortize = (P, ratePct, nMonths, extra) => {
    const p0 = Math.max(0, num(P, 0));
    const n = Math.max(1, Math.round(num(nMonths, 1)));
    const r = Math.max(0, num(ratePct, 0)) / 1200;
    const ex = Math.max(0, num(extra, 0));
    const base = pmtOf(p0, ratePct, n);
    if (p0 === 0) return { base: 0, months: 0, interest: 0, paid: 0, yearly: [], stalled: true };
    if (base + ex <= p0 * r) return { base: base, months: 0, interest: 0, paid: 0, yearly: [], stalled: true };
    let bal = p0, interest = 0, paid = 0, k = 0, yi = 0, yInt = 0, yPrin = 0, yStart = p0;
    const yearly = [];
    while (bal > 0.005 && k < 1200) {
      const i = bal * r;
      let prin = base + ex - i;
      if (prin <= 0) break;
      if (prin > bal) prin = bal;
      bal -= prin; interest += i; paid += i + prin; k++;
      yInt += i; yPrin += prin;
      if (k % 12 === 0 || bal <= 0.005) {
        yearly.push({ year: yi + 1, interest: yInt, principal: yPrin, balance: Math.max(0, bal), start: yStart });
        yStart = Math.max(0, bal); yInt = 0; yPrin = 0; yi++;
      }
    }
    return { base: base, months: k, interest: interest, paid: paid, yearly: yearly, stalled: false };
  };
  const yearTable = (rowsArr, sym, limit) => {
    const lim = limit === undefined ? 40 : limit;
    if (!rowsArr.length) return '  (no amortisation rows)';
    const out = ['  Yr   Interest      Principal     Balance'];
    rowsArr.slice(0, lim).forEach((y) => {
      out.push('  ' + String(y.year).padEnd(4) + m(y.interest, sym).padStart(12) + m(y.principal, sym).padStart(14) + m(y.balance, sym).padStart(13));
    });
    if (rowsArr.length > lim) out.push('  ... ' + (rowsArr.length - lim) + ' more years');
    return out.join('\n');
  };

  /* ================= INVESTMENT CALCULATORS ================= */

  add({
    id: 'savings-calculator',
    name: 'Savings Calculator',
    group: 'Investment Calculators',
    desc: 'Project a savings balance from an opening deposit, monthly contributions, a fixed return and a chosen compounding frequency.',
    fields: [
      { k: 'init', l: 'Initial deposit', t: 'number', v: '10000' },
      { k: 'monthly', l: 'Monthly contribution', t: 'number', v: '500' },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: '5' },
      { k: 'years', l: 'Years', t: 'number', v: '10' },
      { k: 'comp', l: 'Compounding', t: 'select', v: 'monthly', o: ['monthly', 'quarterly', 'annually'] }
    ],
    run(v) {
      const P = Math.max(0, num(v.init, 0));
      const c = Math.max(0, num(v.monthly, 0));
      const rate = clamp(num(v.rate, 0), -50, 100);
      const years = clamp(Math.round(num(v.years, 1)), 0, 80);
      const per = v.comp === 'annually' ? 1 : v.comp === 'quarterly' ? 4 : 12;
      const i = rate / 100 / per;
      const mRate = Math.pow(1 + i, per / 12) - 1;
      let bal = P, invested = P, yearRows = [];
      let yStart = P;
      for (let y = 1; y <= years; y++) {
        let yAdd = 0;
        for (let mo = 0; mo < 12; mo++) {
          bal = bal * (1 + mRate) + c * (1 + mRate);
          invested += c;
          yAdd += c;
        }
        if (bal < 0) bal = 0;
        yearRows.push({ y: y, add: yAdd, interest: bal - yStart - yAdd, bal: bal });
        yStart = bal;
      }
      if (years === 0) yearRows = [];
      const interest = bal - invested;
      const out = [];
      out.push('SAVINGS PROJECTION');
      out.push(hr());
      out.push(row('Initial deposit', m(P)));
      out.push(row('Monthly contribution', m(c)));
      out.push(row('Annual rate / compounding', pc(rate) + ' / ' + v.comp));
      out.push(row('Term', years + (years === 1 ? ' year' : ' years')));
      out.push('');
      out.push(row('Projected balance', m(bal)));
      out.push(row('Total contributed', m(invested)));
      out.push(row('Interest earned', m(interest)));
      out.push(row('Growth multiple', multi(safeDiv(bal, invested, 0))));
      out.push(row('Effective annual yield', pc(rate <= -100 ? 0 : (Math.pow(1 + i, per) - 1) * 100)));
      out.push('');
      if (!yearRows.length) {
        out.push('No growth period entered, so the balance equals the opening deposit.');
        return out.join('\n');
      }
      out.push('YEAR-BY-YEAR GROWTH');
      out.push(hr());
      out.push('  Yr   Contributions      Interest        Balance');
      yearRows.forEach((r) => {
        out.push('  ' + String(r.y).padEnd(4) + m(r.add).padStart(14) + m(r.interest).padStart(14) + m(r.bal).padStart(14));
      });
      out.push('');
      out.push('Note: contributions are credited monthly at the equivalent periodic rate.');
      return out.join('\n');
    }
  });

  add({
    id: 'savings-goal-calculator',
    name: 'Savings Goal Calculator',
    group: 'Investment Calculators',
    desc: 'Work out the regular contribution needed to reach a target balance from current savings within a set time and return.',
    fields: [
      { k: 'goal', l: 'Target amount', t: 'number', v: '100000' },
      { k: 'have', l: 'Current savings', t: 'number', v: '5000' },
      { k: 'years', l: 'Years available', t: 'number', v: '10' },
      { k: 'rate', l: 'Expected annual return (%)', t: 'number', v: '5' },
      { k: 'freq', l: 'Contribution frequency', t: 'select', v: 'monthly', o: ['monthly', 'quarterly', 'annually'] }
    ],
    run(v) {
      const goal = Math.max(0, num(v.goal, 0));
      const have = Math.max(0, num(v.have, 0));
      const years = clamp(num(v.years, 1), 0, 80);
      const rate = clamp(num(v.rate, 0), -20, 60);
      const per = v.freq === 'annually' ? 1 : v.freq === 'quarterly' ? 4 : 12;
      const n = Math.max(1, Math.round(years * per));
      const i = rate / 100 / per;
      const growth = i === 0 ? 1 : Math.pow(1 + i, n);
      const out = [];
      out.push('SAVINGS GOAL REQUIRED CONTRIBUTION');
      out.push(hr());
      out.push(row('Target amount', m(goal)));
      out.push(row('Starting balance', m(have)));
      out.push(row('Time available', years + ' years (' + n + ' periods)'));
      out.push(row('Expected return', pc(rate) + ' per year, compounded ' + v.freq));
      out.push('');
      if (have >= goal) {
        const surplus = have - goal;
        out.push('GOAL ALREADY MET');
        out.push(row('Current balance', m(have)));
        out.push(row('Surplus over target', m(surplus)));
        out.push('You can stop contributions, or leave the surplus invested.');
        return out.join('\n');
      }
      let req;
      if (i === 0) req = (goal - have) / n;
      else req = (goal - have * growth) * i / (growth - 1);
      req = Math.max(0, req);
      const fvHave = have * growth;
      const contributions = req * n;
      const rounded = Math.ceil(req);
      out.push('RESULT');
      out.push(row('Required per ' + v.freq.replace('ly', ''), m(req)));
      out.push(row('Rounded up per period', m(rounded)));
      out.push(row('Monthly equivalent', m(safeDiv(req * per, 12, 0))));
      out.push('');
      out.push('HOW THE TARGET IS BUILT');
      out.push(row('Future value of current savings', m(fvHave)));
      out.push(row('Required future value of deposits', m(Math.max(0, goal - fvHave))));
      out.push(row('Total deposits over term', m(contributions)));
      out.push(row('Investment growth on deposits', m(Math.max(0, goal - have - contributions))));
      out.push('');
      out.push('Formula: C = (F - P x (1 + i)^n) x i / ((1 + i)^n - 1), with i = rate / periods per year.');
      const fvRounded = i === 0 ? rounded * n : rounded * ((growth - 1) / i);
      out.push('Sanity check: ' + m(rounded) + ' per period for ' + n + ' periods plus ' + m(have) + ' at ' + pc(rate) + ' gives about ' + m(fvHave + fvRounded) + (fvHave + fvRounded >= goal * 0.999 ? ', which reaches the target.' : ', slightly short of the target.'));
      return out.join('\n');
    }
  });

  add({
    id: 'sharpe-ratio-calculator',
    name: 'Sharpe Ratio Calculator',
    group: 'Investment Calculators',
    desc: 'Measure risk-adjusted return from average return, risk-free rate and volatility, or from a series of periodic returns.',
    fields: [
      { k: 'ret', l: 'Average annual return (%)', t: 'number', v: '12' },
      { k: 'rf', l: 'Risk-free rate (%)', t: 'number', v: '4' },
      { k: 'sd', l: 'Annual volatility / std dev (%)', t: 'number', v: '15' },
      { k: 'series', l: 'Optional monthly returns (%) — comma separated', t: 'text', v: '1.2, -0.8, 2.1, 0.4, -1.3, 1.7, 0.9, -0.2, 1.4, 0.6, -0.5, 1.1' }
    ],
    run(v) {
      const ret = num(v.ret, 0);
      const rf = num(v.rf, 0);
      const sd = Math.abs(num(v.sd, 0));
      const series = numList(v.series);
      const out = [];
      out.push('SHARPE RATIO');
      out.push(hr());
      out.push(row('Average annual return', pc(ret)));
      out.push(row('Risk-free rate', pc(rf)));
      out.push(row('Standard deviation', pc(sd)));
      out.push(row('Excess return', pc(ret - rf)));
      out.push('');
      if (sd <= 0) {
        out.push('Volatility is zero or missing, so the Sharpe ratio cannot be computed (division by zero).');
        out.push('Enter a positive standard deviation, typically 5% to 25% for a diversified fund.');
        return out.join('\n');
      }
      const sharpe = (ret - rf) / sd;
      out.push(row('Sharpe ratio', sharpe.toFixed(4)));
      out.push('Interpretation: ' + (sharpe >= 2 ? 'exceptional, verify the volatility input.' : sharpe >= 1 ? 'good risk-adjusted return.' : sharpe >= 0.5 ? 'acceptable, close to broad-market norms.' : sharpe > 0 ? 'weak compensation for the risk taken.' : 'return is at or below the risk-free rate.'));
      out.push('');
      out.push('CALCULATION STEPS');
      out.push('  1. Excess return = ' + pc(ret) + ' - ' + pc(rf) + ' = ' + pc(ret - rf));
      out.push('  2. Sharpe = excess return / volatility = ' + pc(ret - rf) + ' / ' + pc(sd) + ' = ' + sharpe.toFixed(4));
      out.push('  3. Per unit of volatility you earned ' + sharpe.toFixed(2) + ' units of excess return.');
      if (series.length >= 2) {
        const mean = series.reduce((a, b) => a + b, 0) / series.length;
        const varSum = series.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (series.length - 1);
        const sdP = Math.sqrt(Math.max(0, varSum));
        const annRet = mean * 12;
        const annSd = sdP * Math.sqrt(12);
        const rfM = rf / 12;
        const s2 = annSd > 0 ? (annRet - rf) / annSd : 0;
        out.push('');
        out.push('FROM YOUR RETURN SERIES (' + series.length + ' periods)');
        out.push(row('Mean period return', pc(mean)));
        out.push(row('Period std deviation', pc(sdP)));
        out.push(row('Annualised return (x12)', pc(annRet)));
        out.push(row('Annualised volatility (x sqrt 12)', pc(annSd)));
        out.push(row('Sharpe from series', annSd > 0 ? s2.toFixed(4) : 'unavailable (zero volatility)'));
        if (Math.abs(annRet - ret) > 0.5) out.push('Note: the series implies a different average return than the field above.');
        out.push('Per-period Sharpe (mean - rf/12) / sd: ' + (sdP > 0 ? ((mean - rfM) / sdP).toFixed(4) : 'no downside volatility to divide by'));
      }
      return out.join('\n');
    }
  });

  add({
    id: 'short-selling-profit-calculator',
    name: 'Short Selling Profit Calculator',
    group: 'Investment Calculators',
    desc: 'Estimate profit or loss on a short sale after commissions and stock-borrow fees, with breakeven and return on margin.',
    fields: [
      { k: 'shares', l: 'Shares shorted', t: 'number', v: '500' },
      { k: 'entry', l: 'Short entry price', t: 'number', v: '80' },
      { k: 'exit', l: 'Buy-back (cover) price', t: 'number', v: '60' },
      { k: 'comm', l: 'Commission per trade (flat)', t: 'number', v: '5' },
      { k: 'borrow', l: 'Borrow fee (% per year)', t: 'number', v: '2.5' },
      { k: 'days', l: 'Days held', t: 'number', v: '45' },
      { k: 'margin', l: 'Margin requirement (%)', t: 'number', v: '50' }
    ],
    run(v) {
      const sh = Math.max(1, Math.round(num(v.shares, 1)));
      const entry = Math.max(0.01, num(v.entry, 0.01));
      const exit = Math.max(0, num(v.exit, 0));
      const comm = Math.max(0, num(v.comm, 0));
      const borrow = clamp(num(v.borrow, 0), 0, 100);
      const days = clamp(Math.round(num(v.days, 0)), 0, 3650);
      const margin = clamp(num(v.margin, 50), 1, 100);
      const proceeds = sh * entry;
      const cost = sh * exit;
      const gross = proceeds - cost;
      const comms = comm * 2;
      const borrowFee = proceeds * (borrow / 100) * (days / 365);
      const net = gross - comms - borrowFee;
      const capital = proceeds * (margin / 100);
      const be = entry - safeDiv(comms + borrowFee, sh, 0);
      const out = [];
      out.push('SHORT SALE RESULT');
      out.push(hr());
      out.push(row('Shares / entry / cover', sh + ' @ ' + m(entry) + ' -> ' + m(exit)));
      out.push(row('Short proceeds', m(proceeds)));
      out.push(row('Cost to cover', m(cost)));
      out.push(row('Gross profit', m(gross)));
      out.push('');
      out.push('COSTS');
      out.push(row('Commissions (2 trades)', '-' + m(comms)));
      out.push(row('Stock borrow fee', '-' + m(borrowFee) + ' (' + borrow + '% x ' + days + '/365)'));
      out.push(row('Total costs', '-' + m(comms + borrowFee)));
      out.push('');
      out.push('NET RESULT');
      out.push(row('Net profit / loss', m(net)));
      out.push(row('Return on margin posted', pc(safeDiv(net, capital, 0) * 100)));
      out.push(row('Return on short proceeds', pc(safeDiv(net, proceeds, 0) * 100)));
      out.push(row('Breakeven cover price', m(be)));
      out.push(row('Daily borrow cost', m(safeDiv(borrowFee, days, 0))));
      out.push('');
      out.push(net >= 0 ? 'The trade is profitable after all costs. A rise above ' + m(be) + ' would have turned it negative.' : 'The trade lost money after costs; covering below ' + m(be) + ' would be needed for a profit.');
      out.push('Risk note: short losses are uncapped because the share price can rise without limit.');
      return out.join('\n');
    }
  });

  add({
    id: 'sip-calculator',
    name: 'SIP Calculator',
    group: 'Investment Calculators',
    desc: 'Project a systematic investment plan with monthly contributions, an expected return and optional annual step-up.',
    fields: [
      { k: 'monthly', l: 'Monthly investment', t: 'number', v: '5000' },
      { k: 'rate', l: 'Expected annual return (%)', t: 'number', v: '12' },
      { k: 'years', l: 'Investment period (years)', t: 'number', v: '10' },
      { k: 'stepup', l: 'Annual step-up in contribution (%)', t: 'number', v: '0' },
      { k: 'infl', l: 'Inflation for real value (%)', t: 'number', v: '6' }
    ],
    run(v) {
      const start = Math.max(0, num(v.monthly, 0));
      const rate = clamp(num(v.rate, 0), -20, 40);
      const years = clamp(Math.round(num(v.years, 1)), 0, 50);
      const step = clamp(num(v.stepup, 0), 0, 100);
      const infl = clamp(num(v.infl, 0), 0, 30);
      const i = rate / 1200;
      let bal = 0, invested = 0, contrib = start, rows = [];
      for (let y = 1; y <= years; y++) {
        let yInv = 0;
        for (let mo = 0; mo < 12; mo++) {
          bal = (bal + contrib) * (1 + i);
          invested += contrib;
          yInv += contrib;
        }
        if (bal < 0) bal = 0;
        rows.push({ y: y, contrib: contrib, inv: yInv, bal: bal, gain: bal - invested });
        contrib = contrib * (1 + step / 100);
      }
      const gain = bal - invested;
      const real = bal / Math.pow(1 + infl / 100, Math.max(1, years));
      const out = [];
      out.push('SIP PROJECTION');
      out.push(hr());
      out.push(row('Monthly investment', mi(start)));
      out.push(row('Expected return', pc(rate) + ' per year'));
      out.push(row('Period', years + ' years (' + years * 12 + ' instalments)'));
      out.push(row('Annual step-up', pc(step)));
      out.push('');
      out.push(row('Invested amount', mi(invested)));
      out.push(row('Estimated value', mi(bal)));
      out.push(row('Wealth gained', mi(gain)));
      out.push(row('Absolute return', pc(safeDiv(gain, invested, 0) * 100)));
      out.push(row('Value in today\'s money', mi(real) + ' at ' + pc(infl) + ' inflation'));
      out.push(row('Final monthly instalment', mi(contrib / (1 + step / 100))));
      out.push('');
      out.push('YEAR-WISE PROGRESS');
      out.push('  Yr  Monthly SIP      Invested        Value         Gain');
      rows.forEach((r) => {
        out.push('  ' + String(r.y).padEnd(4) + mi(r.contrib).padStart(11) + mi(r.inv).padStart(14) + mi(r.bal).padStart(14) + mi(r.gain).padStart(13));
      });
      out.push('');
      if (years === 0) out.push('Zero years entered: no instalments are made.');
      else out.push('Returns are assumed to arrive smoothly; actual market returns vary year to year.');
      out.push('Formula base: FV = P x [((1 + i)^n - 1) / i] x (1 + i), i = rate/12, adjusted for step-up.');
      return out.join('\n');
    }
  });

  add({
    id: 'social-security-benefits-calculator',
    name: 'Social Security Benefits Calculator',
    group: 'Investment Calculators',
    desc: 'Estimate a US Social Security retirement benefit from average indexed monthly earnings and claiming age, including early and delayed credits.',
    fields: [
      { k: 'aime', l: 'Average indexed monthly earnings (AIME)', t: 'number', v: '6000' },
      { k: 'fra', l: 'Full retirement age', t: 'select', v: '67', o: ['66', '67'] },
      { k: 'claim', l: 'Claiming age', t: 'number', v: '62' },
      { k: 'cola', l: 'Annual COLA (%)', t: 'number', v: '2.5' },
      { k: 'life', l: 'Life expectancy (age)', t: 'number', v: '85' }
    ],
    run(v) {
      const aime = Math.max(0, num(v.aime, 0));
      const fra = num(v.fra, 67) === 66 ? 66 : 67;
      const claim = clamp(Math.round(num(v.claim, 67)), 62, 70);
      const cola = clamp(num(v.cola, 0), 0, 15);
      const life = clamp(Math.round(num(v.life, 85)), 62, 110);
      const b1 = 1226, b2 = 7391;
      const p1 = Math.min(aime, b1) * 0.9;
      const p2 = aime > b1 ? (Math.min(aime, b2) - b1) * 0.32 : 0;
      const p3 = aime > b2 ? (aime - b2) * 0.15 : 0;
      const pia = p1 + p2 + p3;
      const factorFor = (age) => {
        const months = (age - fra) * 12;
        if (months === 0) return 1;
        if (months < 0) {
          const early = -months;
          const a = Math.min(early, 36) * (5 / 9) / 100;
          const b = Math.max(0, early - 36) * (5 / 12) / 100;
          return Math.max(0.3, 1 - a - b);
        }
        return 1 + Math.min(months, 36) * (2 / 3) / 100;
      };
      const f = factorFor(claim);
      const monthly = pia * f;
      const out = [];
      out.push('SOCIAL SECURITY RETIREMENT ESTIMATE');
      out.push(hr());
      out.push(row('AIME (lifetime average, indexed)', m(aime, '$', 0)));
      out.push(row('Full retirement age', fra + ' years'));
      out.push(row('Claiming age', claim + ' years'));
      out.push(row('PIA at full retirement age', m(pia, '$', 0) + ' per month'));
      out.push('');
      out.push('PIA BEND-POINT BUILD-UP');
      out.push('  90% of first ' + m(b1, '$', 0) + ' = ' + m(p1, '$', 0));
      out.push('  32% of AIME up to ' + m(b2, '$', 0) + ' = ' + m(p2, '$', 0));
      out.push('  15% above ' + m(b2, '$', 0) + ' = ' + m(p3, '$', 0));
      out.push('');
      out.push(row('Claiming adjustment', pc((f - 1) * 100, 1)));
      out.push(row('Estimated monthly benefit', m(monthly, '$', 0)));
      out.push(row('Estimated annual benefit', m(monthly * 12, '$', 0)));
      out.push(row('Reduction / increase vs PIA', m(monthly - pia, '$', 0) + ' per month'));
      out.push('');
      out.push('MONTHLY BENEFIT BY CLAIMING AGE');
      out.push('  Age  Adjustment     Monthly        Annual');
      for (let a = 62; a <= 70; a++) {
        const ff = factorFor(a);
        out.push('  ' + String(a).padEnd(5) + pc((ff - 1) * 100, 1).padStart(10) + m(pia * ff, '$', 0).padStart(13) + m(pia * ff * 12, '$', 0).padStart(13));
      }
      out.push('');
      out.push('CUMULATIVE PAYOUT TO AGE ' + life + ' (with ' + pc(cola, 1) + ' COLA)');
      let best = null;
      const totals = [];
      for (let a = 62; a <= 70; a++) {
        const ff = factorFor(a);
        let total = 0;
        for (let age = a; age < life; age++) {
          total += pia * ff * 12 * Math.pow(1 + cola / 100, age - a);
        }
        totals.push({ age: a, total: total });
        if (!best || total > best.total) best = { age: a, total: total };
      }
      totals.forEach((t) => {
        out.push('  Claim at ' + t.age + ': ' + m(t.total, '$', 0) + (t.age === claim ? '   <- your choice' : ''));
      });
      out.push('');
      out.push('Highest lifetime total in this projection: claiming at ' + best.age + ' (' + m(best.total, '$', 0) + ').');
      const p67 = pia * factorFor(67);
      const beT = Math.abs(p67 - monthly) > 1e-9 ? (p67 * 67 - monthly * claim) / (p67 - monthly) : 0;
      out.push('Break-even vs claiming at 67: ' + (Math.abs(p67 - monthly) < 1e-9 || beT <= claim || beT > 100 ? 'no crossover before age 100.' : 'age ' + beT.toFixed(1) + ', so a longer life favours the higher benefit.'));
      out.push('Figures are estimates on 2026 bend points; the SSA applies its own earnings record and rounding.');
      return out.join('\n');
    }
  });

  add({
    id: 'sortino-ratio-calculator',
    name: 'Sortino Ratio Calculator',
    group: 'Investment Calculators',
    desc: 'Compute the Sortino ratio using return above a target, penalising only downside volatility.',
    fields: [
      { k: 'ret', l: 'Annual return (%)', t: 'number', v: '14' },
      { k: 'rf', l: 'Risk-free / target return (%)', t: 'number', v: '4' },
      { k: 'dd', l: 'Downside deviation (%)', t: 'number', v: '9' },
      { k: 'series', l: 'Optional monthly returns (%)', t: 'text', v: '2.1, -1.4, 1.8, 0.6, -2.2, 3.1, 0.9, -0.7, 1.5, 0.3, -1.1, 2.4' }
    ],
    run(v) {
      const ret = num(v.ret, 0);
      const rf = num(v.rf, 0);
      const dd = Math.abs(num(v.dd, 0));
      const series = numList(v.series);
      const out = [];
      out.push('SORTINO RATIO');
      out.push(hr());
      out.push(row('Annual return', pc(ret)));
      out.push(row('Target / risk-free return', pc(rf)));
      out.push(row('Downside deviation', pc(dd)));
      out.push('');
      if (dd <= 0) {
        out.push('Downside deviation is zero, so the Sortino ratio cannot be computed.');
        out.push('Use a positive figure built only from returns below the target.');
        return out.join('\n');
      }
      const sortino = (ret - rf) / dd;
      out.push(row('Excess return over target', pc(ret - rf)));
      out.push(row('Sortino ratio', sortino.toFixed(4)));
      out.push('Reading: ' + (sortino >= 3 ? 'excellent; double-check the downside estimate.' : sortino >= 2 ? 'strong downside-adjusted performance.' : sortino >= 1 ? 'solid, roughly one unit of excess return per unit of downside risk.' : sortino > 0 ? 'modest; downside risk is eating most of the excess return.' : 'the return does not clear the target.'));
      out.push('');
      out.push('STEPS');
      out.push('  1. Excess = ' + pc(ret) + ' - ' + pc(rf) + ' = ' + pc(ret - rf));
      out.push('  2. Sortino = ' + pc(ret - rf) + ' / ' + pc(dd) + ' = ' + sortino.toFixed(4));
      out.push('  3. Only returns below ' + pc(rf) + ' are counted as risk; upside swings are ignored.');
      if (series.length >= 2) {
        const target = rf / 12;
        const mean = series.reduce((a, b) => a + b, 0) / series.length;
        let sq = 0;
        series.forEach((r) => { const d = Math.min(0, r - target); sq += d * d; });
        const ddp = Math.sqrt(sq / series.length);
        const annDd = ddp * Math.sqrt(12);
        const annRet = mean * 12;
        out.push('');
        out.push('FROM YOUR SERIES (' + series.length + ' periods)');
        out.push(row('Mean period return', pc(mean)));
        out.push(row('Period downside deviation', pc(ddp)));
        out.push(row('Annualised return (x12)', pc(annRet)));
        out.push(row('Annualised downside deviation', pc(annDd)));
        out.push(row('Sortino from series', annDd > 0 ? ((annRet - rf) / annDd).toFixed(4) : 'unavailable (no downside periods)'));
        const negative = series.filter((r) => r < target).length;
        out.push(row('Periods below target', negative + ' of ' + series.length + ' (' + pc(negative / series.length * 100, 1) + ')'));
        if (annDd === 0) out.push('Every period beat the target, so downside risk measured here is nil.');
        else out.push('Annualisation assumes the series is monthly; adjust if it is weekly or quarterly.');
      }
      return out.join('\n');
    }
  });

  add({
    id: 'stop-loss-take-profit-calculator',
    name: 'Stop Loss & Take Profit Calculator',
    group: 'Investment Calculators',
    desc: 'Size a trade around an entry, stop loss and take profit, showing risk per share, reward-to-risk and breakeven win rate.',
    fields: [
      { k: 'entry', l: 'Entry price', t: 'number', v: '100' },
      { k: 'stop', l: 'Stop loss price', t: 'number', v: '94' },
      { k: 'target', l: 'Take profit price', t: 'number', v: '118' },
      { k: 'shares', l: 'Shares', t: 'number', v: '200' },
      { k: 'capital', l: 'Account capital', t: 'number', v: '25000' },
      { k: 'riskpct', l: 'Risk per trade (%)', t: 'number', v: '2' },
      { k: 'side', l: 'Position side', t: 'select', v: 'long', o: ['long', 'short'] }
    ],
    run(v) {
      const entry = Math.max(0.0001, num(v.entry, 0.0001));
      const stop = Math.max(0, num(v.stop, 0));
      const target = Math.max(0, num(v.target, 0));
      const shares = Math.max(1, Math.round(num(v.shares, 1)));
      const cap = Math.max(1, num(v.capital, 1));
      const rp = clamp(num(v.riskpct, 1), 0.01, 100);
      const long = v.side !== 'short';
      const riskPer = long ? entry - stop : stop - entry;
      const rewPer = long ? target - entry : entry - target;
      const out = [];
      out.push('TRADE PLAN - ' + (long ? 'LONG' : 'SHORT'));
      out.push(hr());
      out.push(row('Entry / stop / target', m(entry) + ' / ' + m(stop) + ' / ' + m(target)));
      out.push(row('Shares', shares));
      out.push(row('Position value', m(entry * shares)));
      out.push('');
      if (riskPer <= 0) {
        out.push('Invalid stop: for a ' + (long ? 'long' : 'short') + ' the stop must sit ' + (long ? 'below' : 'above') + ' the entry.');
        out.push('A stop at ' + m(stop) + ' would be triggered immediately at entry ' + m(entry) + '.');
        return out.join('\n');
      }
      out.push('PER-SHARE MATH');
      out.push(row('Risk per share', m(riskPer) + ' (' + pc(riskPer / entry * 100, 2) + ' of entry)'));
      out.push(row('Reward per share', m(rewPer) + ' (' + pc(rewPer / entry * 100, 2) + ' of entry)'));
      out.push(row('Reward : risk', rewPer > 0 ? multi(rewPer / riskPer) : 'no reward at this target'));
      out.push('');
      out.push('AT YOUR POSITION SIZE');
      out.push(row('Capital at risk', m(riskPer * shares)));
      out.push(row('Profit at target', m(rewPer * shares)));
      out.push(row('Risk as % of account', pc(riskPer * shares / cap * 100)));
      out.push('');
      const budget = cap * rp / 100;
      const size = Math.floor(budget / riskPer);
      out.push('RISK-BASED POSITION SIZE (' + pc(rp) + ' = ' + m(budget) + ')');
      out.push(row('Suggested shares', size > 0 ? size : 0));
      out.push(row('Suggested position value', m(size > 0 ? size * entry : 0)));
      out.push(row('Actual risk at that size', m(size > 0 ? size * riskPer : 0)));
      out.push('');
      const be = rewPer > 0 ? 1 / (1 + rewPer / riskPer) * 100 : 100;
      out.push('Breakeven win rate at this reward:risk: ' + pc(be, 1));
      out.push('If you win ' + pc(be, 1) + ' of trades or better, the plan is profitable before costs.');
      out.push('Costs (commission, spread, slippage) are excluded and narrow the edge.');
      return out.join('\n');
    }
  });

  add({
    id: 'swp-calculator',
    name: 'SWP Calculator',
    group: 'Investment Calculators',
    desc: 'Model a systematic withdrawal plan from a lump sum and see how long the corpus lasts at a given return.',
    fields: [
      { k: 'corpus', l: 'Starting corpus', t: 'number', v: '2000000' },
      { k: 'withdraw', l: 'Monthly withdrawal', t: 'number', v: '15000' },
      { k: 'rate', l: 'Expected annual return (%)', t: 'number', v: '8' },
      { k: 'years', l: 'Withdrawal period (years)', t: 'number', v: '15' },
      { k: 'infl', l: 'Annual increase in withdrawal (%)', t: 'number', v: '0' }
    ],
    run(v) {
      const corpus = Math.max(0, num(v.corpus, 0));
      const w0 = Math.max(0, num(v.withdraw, 0));
      const rate = clamp(num(v.rate, 0), -20, 40);
      const years = clamp(Math.round(num(v.years, 1)), 0, 60);
      const infl = clamp(num(v.infl, 0), 0, 30);
      const i = rate / 1200;
      let bal = corpus, w = w0, totalOut = 0, months = 0, depletedAt = 0, rows = [];
      for (let y = 1; y <= years; y++) {
        let yOut = 0;
        for (let mo = 0; mo < 12; mo++) {
          if (bal <= 0) break;
          bal = bal * (1 + i);
          const take = Math.min(w, bal);
          bal -= take;
          totalOut += take;
          yOut += take;
          months++;
          if (bal <= 0.5 && depletedAt === 0) depletedAt = y * 12 + mo + 1;
        }
        rows.push({ y: y, out: yOut, bal: Math.max(0, bal) });
        w = w * (1 + infl / 100);
        if (bal <= 0.5) break;
      }
      const out = [];
      out.push('SYSTEMATIC WITHDRAWAL PLAN');
      out.push(hr());
      out.push(row('Starting corpus', mi(corpus)));
      out.push(row('Monthly withdrawal', mi(w0)));
      out.push(row('Expected return', pc(rate) + ' per year'));
      out.push(row('Plan period', years + ' years'));
      out.push(row('Annual withdrawal increase', pc(infl)));
      out.push('');
      out.push(row('Total withdrawn', mi(totalOut)));
      out.push(row('Corpus remaining', mi(bal)));
      out.push(row('Withdrawal months funded', months + ' (' + yrs(months) + ')'));
      out.push(row('Corpus lasts', bal > 0.5 ? 'the full ' + years + ' years with ' + mi(bal) + ' left' : (depletedAt ? 'about ' + yrs(depletedAt) : 'the entered period')));
      if (bal <= 0.5) out.push('WARNING: the corpus is exhausted before the end of the plan. Lower the withdrawal, raise the return, or shorten the period.');
      else out.push('The withdrawal rate is ' + pc(safeDiv(w0 * 12, corpus, 0) * 100) + ' of the starting corpus per year.');
      out.push('');
      out.push('YEAR-BY-YEAR');
      out.push('  Yr   Withdrawn        Balance');
      rows.slice(0, 40).forEach((r) => {
        out.push('  ' + String(r.y).padEnd(4) + mi(r.out).padStart(13) + mi(r.bal).padStart(15));
      });
      if (rows.length > 40) out.push('  ... ' + (rows.length - 40) + ' more years');
      out.push('');
      out.push('Sustainable monthly withdrawal for the full period: ' + mi((() => {
        const r = i;
        const n = years * 12;
        if (n === 0) return 0;
        if (r === 0) return corpus / n;
        return corpus * r / (1 - Math.pow(1 + r, -n));
      })()) + ' (level, no inflation rise).');
      return out.join('\n');
    }
  });

  add({
    id: 'treynor-ratio-calculator',
    name: 'Treynor Ratio Calculator',
    group: 'Investment Calculators',
    desc: 'Compare return per unit of market risk using beta, and add Jensen alpha from the CAPM benchmark.',
    fields: [
      { k: 'ret', l: 'Portfolio return (%)', t: 'number', v: '13' },
      { k: 'rf', l: 'Risk-free rate (%)', t: 'number', v: '4' },
      { k: 'beta', l: 'Portfolio beta', t: 'number', v: '1.2' },
      { k: 'mkt', l: 'Market return (%)', t: 'number', v: '10' }
    ],
    run(v) {
      const ret = num(v.ret, 0);
      const rf = num(v.rf, 0);
      const beta = num(v.beta, 0);
      const mkt = num(v.mkt, 0);
      const out = [];
      out.push('TREYNOR RATIO AND ALPHA');
      out.push(hr());
      out.push(row('Portfolio return', pc(ret)));
      out.push(row('Risk-free rate', pc(rf)));
      out.push(row('Beta vs market', beta.toFixed(2)));
      out.push(row('Market return', pc(mkt)));
      out.push('');
      if (Math.abs(beta) < 0.0001) {
        out.push('Beta is zero: the Treynor ratio cannot be computed because the denominator is zero.');
        out.push('A zero-beta portfolio is expected to earn close to the risk-free rate.');
        return out.join('\n');
      }
      const treynor = (ret - rf) / beta;
      const capm = rf + beta * (mkt - rf);
      const alpha = ret - capm;
      out.push(row('Treynor ratio', treynor.toFixed(4)));
      out.push(row('CAPM required return', pc(capm)));
      out.push(row('Jensen alpha', pc(alpha)));
      out.push('');
      out.push('STEPS');
      out.push('  1. Excess return = ' + pc(ret) + ' - ' + pc(rf) + ' = ' + pc(ret - rf));
      out.push('  2. Treynor = ' + pc(ret - rf) + ' / ' + beta.toFixed(2) + ' = ' + treynor.toFixed(4) + ' per unit of beta');
      out.push('  3. CAPM = ' + pc(rf) + ' + ' + beta.toFixed(2) + ' x (' + pc(mkt) + ' - ' + pc(rf) + ') = ' + pc(capm));
      out.push('  4. Alpha = ' + pc(ret) + ' - ' + pc(capm) + ' = ' + pc(alpha));
      out.push('');
      out.push(alpha > 0.5 ? 'Result: the portfolio beat its beta-adjusted benchmark by ' + pc(alpha) + '.' : alpha < -0.5 ? 'Result: the portfolio trailed its beta-adjusted benchmark by ' + pc(Math.abs(alpha)) + '.' : 'Result: performance is roughly in line with the beta-adjusted benchmark.');
      out.push('Higher beta raises required return, so compare Treynor values across portfolios, not in isolation.');
      return out.join('\n');
    }
  });

  add({
    id: 'wacc-calculator',
    name: 'WACC Calculator',
    group: 'Investment Calculators',
    desc: 'Weight the after-tax cost of equity, debt and preferred stock to get the weighted average cost of capital.',
    fields: [
      { k: 'eq', l: 'Market value of equity', t: 'number', v: '6000000' },
      { k: 'debt', l: 'Market value of debt', t: 'number', v: '3000000' },
      { k: 'pref', l: 'Market value of preferred stock', t: 'number', v: '500000' },
      { k: 're', l: 'Cost of equity (%)', t: 'number', v: '11' },
      { k: 'rd', l: 'Pre-tax cost of debt (%)', t: 'number', v: '6.5' },
      { k: 'rp', l: 'Cost of preferred (%)', t: 'number', v: '8' },
      { k: 'tax', l: 'Corporate tax rate (%)', t: 'number', v: '25' }
    ],
    run(v) {
      const eq = Math.max(0, num(v.eq, 0));
      const dt = Math.max(0, num(v.debt, 0));
      const pf = Math.max(0, num(v.pref, 0));
      const re = clamp(num(v.re, 0), -50, 100);
      const rd = clamp(num(v.rd, 0), 0, 100);
      const rp = clamp(num(v.rp, 0), 0, 100);
      const tax = clamp(num(v.tax, 0), 0, 60);
      const V = eq + dt + pf;
      const out = [];
      out.push('WEIGHTED AVERAGE COST OF CAPITAL');
      out.push(hr());
      out.push(row('Equity value', m(eq)));
      out.push(row('Debt value', m(dt)));
      out.push(row('Preferred stock', m(pf)));
      out.push(row('Total capital', m(V)));
      out.push('');
      if (V <= 0) {
        out.push('Enter at least one positive capital component to compute WACC.');
        out.push('WACC = (E/V)Re + (D/V)Rd(1 - t) + (P/V)Rp.');
        return out.join('\n');
      }
      const we = eq / V, wd = dt / V, wp = pf / V;
      const rdAfter = rd * (1 - tax / 100);
      const wacc = we * re + wd * rdAfter + wp * rp;
      out.push('WEIGHTS');
      out.push(row('Equity weight E/V', pc(we * 100)));
      out.push(row('Debt weight D/V', pc(wd * 100)));
      out.push(row('Preferred weight P/V', pc(wp * 100)));
      out.push('');
      out.push('COMPONENT COSTS');
      out.push(row('Equity contribution', pc(we * re)));
      out.push(row('Debt after-tax cost', pc(rdAfter) + ' (' + pc(rd) + ' x (1 - ' + pc(tax) + '))'));
      out.push(row('Debt contribution', pc(wd * rdAfter)));
      out.push(row('Preferred contribution', pc(wp * rp)));
      out.push('');
      out.push(row('WACC', pc(wacc)));
      out.push(row('Tax shield on debt', pc(rd - rdAfter) + ' of the pre-tax rate'));
      out.push('');
      out.push('USE');
      out.push('Discount projects with similar risk at ' + pc(wacc) + '; a project earning more than this adds value.');
      out.push('At ' + pc(wacc) + ', a ' + m(1000000, '$', 0) + ' outlay must generate about ' + m(wacc / 100 * 1000000, '$', 0) + ' a year to break even on capital cost.');
      out.push('Debt is ' + pc(wd * 100) + ' of the structure; raising it further lowers WACC only while the after-tax debt cost stays below the cost of equity.');
      return out.join('\n');
    }
  });

  add({
    id: 'debt-to-equity-ratio-calculator',
    name: 'Debt to Equity Ratio Calculator',
    group: 'Leverage Calculators',
    desc: 'Turn total liabilities and shareholders equity into debt-to-equity, debt ratio and capitalisation measures.',
    fields: [
      { k: 'liab', l: 'Total liabilities', t: 'number', v: '400000' },
      { k: 'equity', l: 'Shareholders equity', t: 'number', v: '600000' },
      { k: 'current', l: 'Current liabilities', t: 'number', v: '120000' },
      { k: 'ebit', l: 'EBIT (optional)', t: 'number', v: '150000' },
      { k: 'interest', l: 'Interest expense (optional)', t: 'number', v: '36000' }
    ],
    run(v) {
      const L = Math.max(0, num(v.liab, 0));
      const E = Math.max(0, num(v.equity, 0));
      const CL = clamp(num(v.current, 0), 0, L);
      const ebit = num(v.ebit, 0);
      const intr = Math.max(0, num(v.intr, num(v.interest, 0)));
      const A = L + E;
      const out = [];
      out.push('DEBT TO EQUITY ANALYSIS');
      out.push(hr());
      out.push(row('Total liabilities', m(L)));
      out.push(row('Shareholders equity', m(E)));
      out.push(row('Total assets', m(A)));
      out.push('');
      if (E <= 0) {
        out.push('Equity is zero or negative: the ratio cannot be computed meaningfully.');
        out.push('Negative equity means liabilities exceed assets, a distressed capital structure.');
        return out.join('\n');
      }
      const de = L / E;
      out.push(row('Debt-to-equity ratio', de.toFixed(3)));
      out.push(row('Debt ratio (liabilities / assets)', pc(safeDiv(L, A, 0) * 100)));
      out.push(row('Equity ratio', pc(safeDiv(E, A, 0) * 100)));
      out.push(row('Equity multiplier', multi(safeDiv(A, E, 0))));
      out.push(row('Long-term liabilities', m(L - CL) + ' (' + pc(safeDiv(L - CL, L, 0) * 100, 1) + ' of liabilities)'));
      out.push('');
      out.push('READING');
      out.push(de < 0.5 ? 'Conservative: liabilities are well covered by equity.' : de <= 1 ? 'Balanced: debt is in line with equity.' : de <= 2 ? 'Leveraged: debt exceeds equity, typical of capital-heavy firms.' : 'Highly leveraged: a small earnings dip can threaten solvency.');
      const intCov = safeDiv(ebit, intr, 0);
      if (intr > 0) {
        out.push(row('Interest coverage (EBIT/interest)', intCov.toFixed(2) + 'x'));
        out.push(intCov >= 3 ? 'Coverage above 3x gives a comfortable cushion for interest payments.' : intCov >= 1.5 ? 'Coverage is thin; a modest earnings fall would press the interest bill.' : 'Coverage is weak: interest is barely covered and refinancing risk is high.');
      } else {
        out.push('No interest expense entered, so interest coverage is not calculated.');
      }
      out.push('');
      out.push('Exact formula used: D/E = total liabilities / shareholders equity.');
      out.push('Some analysts use interest-bearing debt only; this version includes all liabilities.');
      return out.join('\n');
    }
  });

  add({
    id: 'equity-multiplier-calculator',
    name: 'Equity Multiplier Calculator',
    group: 'Leverage Calculators',
    desc: 'Measure financial leverage from assets and equity, with a DuPont breakdown of return on equity.',
    fields: [
      { k: 'assets', l: 'Total assets', t: 'number', v: '1000000' },
      { k: 'equity', l: 'Total equity', t: 'number', v: '400000' },
      { k: 'revenue', l: 'Revenue', t: 'number', v: '800000' },
      { k: 'net', l: 'Net income', t: 'number', v: '88000' }
    ],
    run(v) {
      const A = Math.max(0, num(v.assets, 0));
      const E = Math.max(0, num(v.equity, 1));
      const rev = Math.max(0, num(v.revenue, 0));
      const ni = num(v.net, 0);
      const out = [];
      out.push('EQUITY MULTIPLIER AND DU PONT');
      out.push(hr());
      out.push(row('Total assets', m(A)));
      out.push(row('Total equity', m(E)));
      out.push(row('Revenue', m(rev)));
      out.push(row('Net income', m(ni)));
      out.push('');
      if (A <= 0) {
        out.push('Assets must be positive to compute the multiplier.');
        return out.join('\n');
      }
      const em = A / E;
      const de = (A - E) / E;
      const roe = safeDiv(ni, E, 0) * 100;
      out.push(row('Equity multiplier', multi(em)));
      out.push(row('Debt-to-equity implied', de.toFixed(3)));
      out.push(row('Equity share of assets', pc(safeDiv(E, A, 0) * 100)));
      out.push(row('Return on assets', pc(safeDiv(ni, A, 0) * 100)));
      out.push(row('Return on equity', pc(roe)));
      out.push('');
      if (rev > 0) {
        const margin = safeDiv(ni, rev, 0) * 100;
        const turn = safeDiv(rev, A, 0);
        out.push('DU PONT DECOMPOSITION');
        out.push('  Net profit margin  = ' + m(ni) + ' / ' + m(rev) + ' = ' + pc(margin));
        out.push('  Asset turnover     = ' + m(rev) + ' / ' + m(A) + ' = ' + multi(turn));
        out.push('  Equity multiplier  = ' + m(A) + ' / ' + m(E) + ' = ' + multi(em));
        out.push('  ROE = ' + pc(margin) + ' x ' + multi(turn) + ' x ' + multi(em) + ' = ' + pc(margin * turn * em));
        out.push('  Check against income/equity: ' + pc(roe));
        out.push('');
        out.push('Each extra turn of the multiplier lifts ROE for the same margin and turnover, but also lifts the loss if assets fall.');
      } else {
        out.push('Enter revenue to add the margin and turnover legs of the Du Pont identity.');
      }
      out.push('');
      out.push('Reading: an equity multiplier of ' + em.toFixed(2) + ' means every ' + m(1) + ' of equity supports ' + m(em) + ' of assets.');
      out.push(em < 1.5 ? 'Leverage is light.' : em <= 3 ? 'Leverage is moderate, normal for many manufacturers and retailers.' : 'Leverage is heavy; equity is a thin slice of the balance sheet.');
      return out.join('\n');
    }
  });

  /* ================= LOAN CALCULATORS ================= */

  add({
    id: 'car-affordability-calculator',
    name: 'Car Affordability Calculator',
    group: 'Loan Calculators',
    desc: 'Find the vehicle price a monthly payment budget supports after down payment, trade-in, taxes and fees.',
    fields: [
      { k: 'pay', l: 'Monthly payment budget', t: 'number', v: '600' },
      { k: 'down', l: 'Down payment', t: 'number', v: '4000' },
      { k: 'trade', l: 'Trade-in value', t: 'number', v: '3000' },
      { k: 'rate', l: 'Loan interest rate (%)', t: 'number', v: '7' },
      { k: 'term', l: 'Loan term (months)', t: 'number', v: '60' },
      { k: 'fees', l: 'Taxes and fees (% of price)', t: 'number', v: '8' }
    ],
    run(v) {
      const pay = Math.max(0, num(v.pay, 0));
      const down = Math.max(0, num(v.down, 0));
      const trade = Math.max(0, num(v.trade, 0));
      const rate = clamp(num(v.rate, 0), 0, 40);
      const n = clamp(Math.round(num(v.term, 1)), 1, 120);
      const fees = clamp(num(v.fees, 0), 0, 40);
      const r = rate / 1200;
      const out = [];
      out.push('CAR AFFORDABILITY');
      out.push(hr());
      out.push(row('Payment budget', m(pay) + ' per month'));
      out.push(row('Down payment', m(down)));
      out.push(row('Trade-in credit', m(trade)));
      out.push(row('Rate / term', pc(rate) + ' / ' + n + ' months'));
      out.push(row('Taxes and fees', pc(fees) + ' of price'));
      out.push('');
      if (pay <= 0) {
        out.push('A zero payment budget supports only a fully cash purchase of ' + m(down + trade) + '.');
        return out.join('\n');
      }
      const loan = r > 0 ? pay * (1 - Math.pow(1 + r, -n)) / r : pay * n;
      const price = (loan + down + trade) / (1 + fees / 100);
      const feesAmt = price * fees / 100;
      const totalInterest = loan * (rate / 1200) * n;
      const amort = amortize(loan, rate, n, 0);
      out.push('RESULT');
      out.push(row('Maximum loan supported', m(loan)));
      out.push(row('Maximum vehicle price', m(price)));
      out.push(row('Taxes and fees in that price', m(feesAmt)));
      out.push(row('Amount financed', m(loan)));
      out.push(row('Total interest over term', m(amort.interest)));
      out.push(row('Total of payments', m(pay * n)));
      out.push(row('Cash out of pocket', m(down + trade) + ' (down + trade)'));
      out.push('');
      out.push('HOW THE PRICE IS DERIVED');
      out.push('  Loan = payment x [1 - (1 + r)^-n] / r = ' + m(loan));
      out.push('  Price = (loan + down + trade) / (1 + ' + pc(fees) + ') = ' + m(price));
      out.push('');
      const priceFor = (payIn, ratePct, months) => {
        const rr = Math.max(0, ratePct) / 1200;
        const ln = rr > 0 ? payIn * (1 - Math.pow(1 + rr, -months)) / rr : payIn * months;
        return (ln + down + trade) / (1 + fees / 100);
      };
      out.push('SENSITIVITY');
      out.push('  At ' + m(pay * 0.9) + ' per month the affordable price falls to ' + m(priceFor(pay * 0.9, rate, n)));
      out.push('  A 1 point higher rate would cut the affordable price to ' + m(priceFor(pay, rate + 1, n)));
      out.push('  Stretching the term to ' + (n + 12) + ' months supports ' + m(priceFor(pay, rate, n + 12)) + ' but adds interest.');
      out.push('');
      out.push('Keep the payment near 10-15% of take-home pay and leave room for insurance, fuel and maintenance.');
      return out.join('\n');
    }
  });

  add({
    id: 'emi-calculator',
    name: 'EMI Calculator',
    group: 'Loan Calculators',
    desc: 'Calculate the equated monthly instalment, total interest and a year-wise repayment schedule for any loan.',
    fields: [
      { k: 'amount', l: 'Loan amount', t: 'number', v: '2500000' },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: '8.5' },
      { k: 'tenure', l: 'Tenure', t: 'number', v: '20' },
      { k: 'unit', l: 'Tenure unit', t: 'select', v: 'years', o: ['years', 'months'] },
      { k: 'extra', l: 'Extra payment per month', t: 'number', v: '0' }
    ],
    run(v) {
      const P = Math.max(0, num(v.amount, 0));
      const rate = clamp(num(v.rate, 0), 0, 40);
      const tenure = Math.max(1, num(v.tenure, 1));
      const n = v.unit === 'months' ? Math.round(tenure) : Math.round(tenure * 12);
      const extra = Math.max(0, num(v.extra, 0));
      const out = [];
      out.push('EMI AND REPAYMENT SCHEDULE');
      out.push(hr());
      out.push(row('Loan amount', mi(P)));
      out.push(row('Interest rate', pc(rate) + ' per year'));
      out.push(row('Tenure', n + ' months (' + yrs(n) + ')'));
      out.push(row('Extra payment', mi(extra) + ' per month'));
      out.push('');
      if (P <= 0) {
        out.push('Enter a positive loan amount to compute the EMI.');
        return out.join('\n');
      }
      const emi = pmtOf(P, rate, n);
      const sim = amortize(P, rate, n, extra);
      const totalPay = emi * n;
      out.push('RESULT');
      out.push(row('EMI', mi(emi)));
      out.push(row('Total interest (scheduled)', mi(totalPay - P)));
      out.push(row('Total payment (scheduled)', mi(totalPay)));
      out.push(row('Interest as share of total', pc(safeDiv(totalPay - P, totalPay, 0) * 100)));
      out.push('');
      const r = rate / 1200;
      const firstInt = P * r, firstPrin = emi - firstInt;
      out.push('FIRST INSTALMENT SPLIT');
      out.push(row('Interest', mi(firstInt)));
      out.push(row('Principal', mi(firstPrin)));
      out.push(row('Balance after 1 month', mi(P - firstPrin)));
      out.push(row('Last instalment interest', mi(sim.yearly.length ? sim.yearly[sim.yearly.length - 1].interest : 0)));
      out.push('');
      if (extra > 0) {
        out.push('WITH EXTRA PAYMENT');
        out.push(row('Months to clear', sim.months + ' (' + yrs(sim.months) + ')'));
        out.push(row('Interest saved', mi(Math.max(0, (totalPay - P) - sim.interest))));
        out.push(row('Time saved', yrs(Math.max(0, n - sim.months))));
        out.push(row('Total paid with extra', mi(sim.paid)));
        out.push('');
      }
      out.push('YEAR-WISE SCHEDULE');
      out.push('  Yr    Interest paid    Principal paid    Balance');
      sim.yearly.slice(0, 40).forEach((y) => {
        out.push('  ' + String(y.year).padEnd(4) + mi(y.interest).padStart(15) + mi(y.principal).padStart(17) + mi(y.balance).padStart(12));
      });
      if (!sim.yearly.length) out.push('  The scheduled payment does not cover monthly interest, so the loan never repays.');
      out.push('');
      out.push('Formula: EMI = P x r x (1 + r)^n / ((1 + r)^n - 1), r = rate/12.');
      out.push('Prepayments usually carry charges; check the lender before adding the extra amount.');
      return out.join('\n');
    }
  });

  add({
    id: 'fha-loan-calculator',
    name: 'FHA Loan Calculator',
    group: 'Loan Calculators',
    desc: 'Estimate an FHA mortgage payment including upfront and annual mortgage insurance premiums, taxes, insurance and HOA.',
    fields: [
      { k: 'price', l: 'Home price', t: 'number', v: '350000' },
      { k: 'dp', l: 'Down payment (%)', t: 'number', v: '3.5' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '6.5' },
      { k: 'term', l: 'Term (years)', t: 'number', v: '30' },
      { k: 'ufmip', l: 'Upfront MIP (%)', t: 'number', v: '1.75' },
      { k: 'mip', l: 'Annual MIP (%)', t: 'number', v: '0.55' },
      { k: 'tax', l: 'Property tax per year', t: 'number', v: '4200' },
      { k: 'ins', l: 'Home insurance per year', t: 'number', v: '1800' },
      { k: 'hoa', l: 'HOA per month', t: 'number', v: '0' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const dp = clamp(num(v.dp, 3.5), 0, 100);
      const rate = clamp(num(v.rate, 0), 0, 25);
      const term = clamp(Math.round(num(v.term, 30)), 1, 40);
      const uf = clamp(num(v.ufmip, 1.75), 0, 5);
      const mip = clamp(num(v.mip, 0.55), 0, 2);
      const tax = Math.max(0, num(v.tax, 0));
      const ins = Math.max(0, num(v.ins, 0));
      const hoa = Math.max(0, num(v.hoa, 0));
      const out = [];
      out.push('FHA LOAN PAYMENT');
      out.push(hr());
      out.push(row('Home price', m(price)));
      out.push(row('Down payment', m(price * dp / 100) + ' (' + pc(dp) + ')'));
      const base = price * (1 - dp / 100);
      const ufmip = base * uf / 100;
      const loan = base + ufmip;
      const n = term * 12;
      const pi = pmtOf(loan, rate, n);
      const mipM = base * mip / 100 / 12;
      const taxM = tax / 12, insM = ins / 12;
      const total = pi + mipM + taxM + insM + hoa;
      const sim = amortize(loan, rate, n, 0);
      out.push(row('Base loan amount', m(base)));
      out.push(row('Upfront MIP (' + pc(uf) + ')', m(ufmip) + ' financed'));
      out.push(row('Total loan amount', m(loan)));
      out.push(row('LTV including MIP', pc(safeDiv(loan, price, 0) * 100)));
      out.push('');
      out.push('MONTHLY PAYMENT');
      out.push(row('Principal and interest', m(pi)));
      out.push(row('Mortgage insurance', m(mipM)));
      out.push(row('Property tax', m(taxM)));
      out.push(row('Homeowners insurance', m(insM)));
      if (hoa > 0) out.push(row('HOA dues', m(hoa)));
      out.push(row('Total monthly payment', m(total)));
      out.push('');
      out.push('LONG-RUN COSTS');
      out.push(row('Total interest over term', m(sim.interest)));
      out.push(row('MIP years (LTV rule)', dp < 10 ? 'life of the loan (down payment under 10%)' : '11 years'));
      out.push(row('Estimated lifetime MIP', m(mipM * 12 * (dp < 10 ? term : 11))));
      out.push(row('Total paid over term (P&I + MIP)', m(pi * n + mipM * 12 * (dp < 10 ? term : 11))));
      out.push('');
      out.push('Cash needed at closing: ' + m(price * dp / 100) + ' down plus closing costs (typically 2-5% of price).');
      out.push('FHA limits vary by county; confirm the loan limit for the property address.');
      return out.join('\n');
    }
  });

  add({
    id: 'heloc-calculator',
    name: 'HELOC Calculator',
    group: 'Loan Calculators',
    desc: 'Size a home equity line of credit from your CLTV limit and compare interest-only draw payments with the repayment phase.',
    fields: [
      { k: 'value', l: 'Home value', t: 'number', v: '500000' },
      { k: 'mortgage', l: 'First mortgage balance', t: 'number', v: '300000' },
      { k: 'cltv', l: 'Maximum CLTV (%)', t: 'number', v: '80' },
      { k: 'draw', l: 'Amount drawn', t: 'number', v: '60000' },
      { k: 'rate', l: 'HELOC rate (%)', t: 'number', v: '8.5' },
      { k: 'drawyrs', l: 'Draw period (years, interest-only)', t: 'number', v: '10' },
      { k: 'repyrs', l: 'Repayment period (years)', t: 'number', v: '20' }
    ],
    run(v) {
      const value = Math.max(0, num(v.value, 0));
      const mort = Math.max(0, num(v.mortgage, 0));
      const cltv = clamp(num(v.cltv, 80), 1, 100);
      const draw = Math.max(0, num(v.draw, 0));
      const rate = clamp(num(v.rate, 0), 0, 30);
      const dy = clamp(Math.round(num(v.drawyrs, 10)), 0, 30);
      const ry = clamp(Math.round(num(v.repyrs, 20)), 1, 40);
      const out = [];
      out.push('HOME EQUITY LINE OF CREDIT');
      out.push(hr());
      out.push(row('Home value', m(value)));
      out.push(row('First mortgage', m(mort)));
      out.push(row('Existing LTV', pc(safeDiv(mort, value, 0) * 100)));
      out.push(row('Maximum CLTV', pc(cltv)));
      out.push('');
      if (value <= 0) {
        out.push('Enter a positive home value to size the credit line.');
        return out.join('\n');
      }
      const maxTotal = value * cltv / 100;
      const available = Math.max(0, maxTotal - mort);
      const used = Math.min(draw, available);
      const over = draw - used;
      out.push('BORROWING CAPACITY');
      out.push(row('Maximum total debt at CLTV', m(maxTotal)));
      out.push(row('Available HELOC credit', m(available)));
      out.push(row('Amount drawn', m(used)));
      if (over > 0) out.push(row('Exceeds limit by', m(over) + ' - reduce the draw or raise the CLTV'));
      out.push(row('Remaining credit', m(Math.max(0, available - used))));
      out.push(row('New combined LTV', pc(safeDiv(mort + used, value, 0) * 100)));
      out.push('');
      const io = used * rate / 1200;
      const rep = pmtOf(used, rate, ry * 12);
      out.push('PAYMENT PHASES');
      if (dy > 0) {
        out.push(row('Draw phase payment (interest only)', m(io) + ' per month'));
        out.push(row('Interest paid during draw phase', m(io * dy * 12)));
      }
      out.push(row('Repayment payment (' + ry + ' yrs, fully amortising)', m(rep) + ' per month'));
      out.push(row('Payment jump at repayment', m(rep - (dy > 0 ? io : 0)) + ' (' + multi(safeDiv(rep, io, 1)) + ' the interest-only payment)'));
      const totalInt = io * dy * 12 + amortize(used, rate, ry * 12, 0).interest;
      out.push(row('Estimated total interest', m(totalInt)));
      out.push('');
      out.push('RATE SENSITIVITY (repayment payment)');
      [-2, -1, 0, 1, 2].forEach((d) => {
        const rr = Math.max(0, rate + d);
        out.push('  ' + pc(rr, 1).padStart(6) + ' -> ' + m(pmtOf(used, rr, ry * 12)) + ' per month, interest-only ' + m(used * rr / 1200));
      });
      out.push('');
      out.push('HELOC rates are usually variable: the interest-only phase does not reduce principal, so plan for the repayment jump.');
      return out.join('\n');
    }
  });

  add({
    id: 'interest-only-mortgage-calculator',
    name: 'Interest-Only Mortgage Calculator',
    group: 'Loan Calculators',
    desc: 'Compare interest-only payments with the fully amortising payment after the interest-only period and the extra lifetime interest.',
    fields: [
      { k: 'loan', l: 'Loan amount', t: 'number', v: '400000' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '6.5' },
      { k: 'io', l: 'Interest-only period (years)', t: 'number', v: '10' },
      { k: 'term', l: 'Total term (years)', t: 'number', v: '30' }
    ],
    run(v) {
      const loan = Math.max(0, num(v.loan, 0));
      const rate = clamp(num(v.rate, 0), 0, 25);
      const ioY = clamp(Math.round(num(v.io, 10)), 0, 29);
      const term = clamp(Math.round(num(v.term, 30)), 1, 40);
      const out = [];
      out.push('INTEREST-ONLY MORTGAGE');
      out.push(hr());
      out.push(row('Loan amount', m(loan)));
      out.push(row('Interest rate', pc(rate)));
      out.push(row('Interest-only period', ioY + ' years'));
      out.push(row('Total term', term + ' years'));
      out.push('');
      if (loan <= 0) {
        out.push('Enter a positive loan amount.');
        return out.join('\n');
      }
      if (ioY >= term) {
        out.push('The interest-only period must be shorter than the total term, otherwise principal is never repaid.');
        out.push('Try an interest-only period of ' + Math.max(1, term - 5) + ' years or less.');
        return out.join('\n');
      }
      const ioPay = loan * rate / 1200;
      const amMonths = (term - ioY) * 12;
      const amPay = pmtOf(loan, rate, amMonths);
      const fullPay = pmtOf(loan, rate, term * 12);
      const ioInterest = ioPay * ioY * 12;
      const am = amortize(loan, rate, amMonths, 0);
      const full = amortize(loan, rate, term * 12, 0);
      out.push('PAYMENTS');
      out.push(row('Interest-only payment', m(ioPay)));
      out.push(row('Payment after reset (' + (term - ioY) + ' yrs left)', m(amPay)));
      out.push(row('Payment increase at reset', m(amPay - ioPay) + ' (' + pc(safeDiv(amPay - ioPay, ioPay, 0) * 100, 1) + ')'));
      out.push(row('Fully amortising payment from day 1', m(fullPay)));
      out.push(row('Monthly saving during IO period', m(fullPay - ioPay)));
      out.push('');
      out.push('COST COMPARISON');
      out.push(row('Interest during IO period', m(ioInterest)));
      out.push(row('Interest during amortising phase', m(am.interest)));
      out.push(row('Total interest, IO loan', m(ioInterest + am.interest)));
      out.push(row('Total interest, full amortising', m(full.interest)));
      out.push(row('Extra interest with IO', m(Math.max(0, ioInterest + am.interest - full.interest))));
      out.push(row('Total paid, IO loan', m(ioInterest + am.interest + loan)));
      out.push('');
      out.push('Because the balance stays at ' + m(loan) + ' for ' + ioY + ' years, principal is compressed into ' + amMonths + ' months.');
      out.push('A reset from ' + m(ioPay) + ' to ' + m(amPay) + ' is the main risk if income has not grown.');
      return out.join('\n');
    }
  });

  add({
    id: 'land-loan-calculator',
    name: 'Land Loan Calculator',
    group: 'Loan Calculators',
    desc: 'Estimate payments and total interest on a land loan with a typical short term and larger down payment.',
    fields: [
      { k: 'price', l: 'Land price', t: 'number', v: '150000' },
      { k: 'dp', l: 'Down payment (%)', t: 'number', v: '25' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '8.5' },
      { k: 'term', l: 'Term (years)', t: 'number', v: '10' },
      { k: 'fees', l: 'Closing costs', t: 'number', v: '2500' },
      { k: 'points', l: 'Discount points (%)', t: 'number', v: '0' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const dp = clamp(num(v.dp, 25), 0, 100);
      const rate = clamp(num(v.rate, 0), 0, 30);
      const term = clamp(Math.round(num(v.term, 10)), 1, 30);
      const fees = Math.max(0, num(v.fees, 0));
      const points = clamp(num(v.points, 0), 0, 10);
      const out = [];
      out.push('LAND LOAN ESTIMATE');
      out.push(hr());
      out.push(row('Land price', m(price)));
      out.push(row('Down payment', m(price * dp / 100) + ' (' + pc(dp) + ')'));
      out.push(row('Rate / term', pc(rate) + ' / ' + term + ' years'));
      out.push('');
      if (price <= 0) {
        out.push('Enter a positive land price to estimate the loan.');
        return out.join('\n');
      }
      const base = price * (1 - dp / 100);
      const pointCost = base * points / 100;
      const loan = base + pointCost;
      const n = term * 12;
      const pay = pmtOf(loan, rate, n);
      const sim = amortize(loan, rate, n, 0);
      out.push('LOAN AND PAYMENT');
      out.push(row('Base loan', m(base)));
      out.push(row('Discount points', m(pointCost)));
      out.push(row('Amount financed', m(loan)));
      out.push(row('Monthly payment', m(pay)));
      out.push(row('Total interest', m(sim.interest)));
      out.push(row('Total of payments', m(pay * n)));
      out.push(row('LTV', pc(safeDiv(loan, price, 0) * 100)));
      out.push('');
      out.push('CASH AT CLOSING');
      out.push(row('Down payment', m(price * dp / 100)));
      out.push(row('Closing costs', m(fees)));
      out.push(row('Points', m(pointCost)));
      out.push(row('Total cash needed', m(price * dp / 100 + fees + pointCost)));
      out.push('');
      out.push('Lifetime cost of the land: ' + m(price + sim.interest + fees + pointCost) + ' on a ' + m(price) + ' purchase.');
      out.push('Vacant land usually needs 20-35% down and carries a shorter term than a home loan.');
      out.push('Raw land without utilities or access often prices 1-2 points above a construction loan.');
      return out.join('\n');
    }
  });

  add({
    id: 'lease-buyout-calculator',
    name: 'Lease Buyout Calculator',
    group: 'Loan Calculators',
    desc: 'Add up residual value, remaining payments and fees to see what a lease buyout really costs against market value.',
    fields: [
      { k: 'residual', l: 'Contract residual / buyout price', t: 'number', v: '18000' },
      { k: 'payleft', l: 'Remaining lease payments', t: 'number', v: '6' },
      { k: 'payamt', l: 'Payment amount', t: 'number', v: '450' },
      { k: 'fee', l: 'Buyout / disposition fee', t: 'number', v: '350' },
      { k: 'tax', l: 'Sales tax on buyout (%)', t: 'number', v: '7' },
      { k: 'market', l: 'Market value of the vehicle', t: 'number', v: '24000' },
      { k: 'rate', l: 'Loan rate if financed (%)', t: 'number', v: '7.5' },
      { k: 'term', l: 'Loan term (months)', t: 'number', v: '60' }
    ],
    run(v) {
      const residual = Math.max(0, num(v.residual, 0));
      const left = clamp(Math.round(num(v.payleft, 0)), 0, 48);
      const amt = Math.max(0, num(v.payamt, 0));
      const fee = Math.max(0, num(v.fee, 0));
      const tax = clamp(num(v.tax, 0), 0, 30);
      const market = Math.max(0, num(v.market, 0));
      const rate = clamp(num(v.rate, 0), 0, 30);
      const term = clamp(Math.round(num(v.term, 1)), 1, 96);
      const remaining = left * amt;
      const taxAmt = (residual + remaining) * tax / 100;
      const total = residual + remaining + fee + taxAmt;
      const out = [];
      out.push('LEASE BUYOUT ANALYSIS');
      out.push(hr());
      out.push(row('Residual / contractual buyout', m(residual)));
      out.push(row('Remaining payments', left + ' x ' + m(amt) + ' = ' + m(remaining)));
      out.push(row('Buyout fee', m(fee)));
      out.push(row('Sales tax (' + pc(tax) + ')', m(taxAmt)));
      out.push(row('Total cost to own', m(total)));
      out.push('');
      if (market > 0) {
        const equity = market - total;
        out.push('VALUE CHECK');
        out.push(row('Market value', m(market)));
        out.push(row('Equity (market - buyout cost)', m(equity)));
        out.push(equity > 0 ? 'Buying looks favourable: the car is worth more than the buyout.' : 'Buying at this price leaves you underwater by ' + m(-equity) + '.');
        out.push(row('Buyout as % of market value', pc(safeDiv(total, market, 0) * 100)));
        out.push('');
      }
      if (residual > 0) {
        const pay = pmtOf(total, rate, term);
        const sim = amortize(total, rate, term, 0);
        out.push('IF FINANCED AT ' + pc(rate));
        out.push(row('Amount financed', m(total)));
        out.push(row('Monthly payment (' + term + ' months)', m(pay)));
        out.push(row('Total interest', m(sim.interest)));
        out.push(row('Total paid over loan', m(pay * term)));
      }
      out.push('');
      out.push('Alternative: return the car at lease end and pay any disposition fee (' + m(fee) + ') instead of the buyout.');
      out.push('Compare the buyout with a certified used price for the same model, mileage and condition.');
      return out.join('\n');
    }
  });

  add({
    id: 'lease-vs-buy-calculator',
    name: 'Lease vs Buy Calculator',
    group: 'Loan Calculators',
    desc: 'Compare total cost of leasing a vehicle against buying it on finance and selling after a chosen holding period.',
    fields: [
      { k: 'price', l: 'Vehicle price', t: 'number', v: '35000' },
      { k: 'lpay', l: 'Lease payment per month', t: 'number', v: '450' },
      { k: 'lterm', l: 'Lease term (months)', t: 'number', v: '36' },
      { k: 'ldown', l: 'Due at lease signing', t: 'number', v: '3000' },
      { k: 'bdown', l: 'Buy down payment', t: 'number', v: '5000' },
      { k: 'brate', l: 'Auto loan rate (%)', t: 'number', v: '7' },
      { k: 'bterm', l: 'Loan term (months)', t: 'number', v: '60' },
      { k: 'hold', l: 'Holding period (years)', t: 'number', v: '6' },
      { k: 'resale', l: 'Resale value at end', t: 'number', v: '19000' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const lpay = Math.max(0, num(v.lpay, 0));
      const lterm = clamp(Math.round(num(v.lterm, 36)), 1, 60);
      const ldown = Math.max(0, num(v.ldown, 0));
      const bdown = clamp(num(v.bdown, 0), 0, price);
      const brate = clamp(num(v.brate, 0), 0, 30);
      const bterm = clamp(Math.round(num(v.bterm, 60)), 1, 96);
      const holdY = clamp(num(v.hold, 5), 0.5, 15);
      const resale = Math.max(0, num(v.resale, 0));
      const holdM = Math.round(holdY * 12);
      const out = [];
      out.push('LEASE VS BUY');
      out.push(hr());
      out.push(row('Vehicle price', m(price)));
      out.push(row('Lease', m(lpay) + '/mo, ' + lterm + ' months, ' + m(ldown) + ' at signing'));
      out.push(row('Buy', m(bdown) + ' down, ' + pc(brate) + ' for ' + bterm + ' months'));
      out.push(row('Holding period', holdM + ' months (' + yrs(holdM) + ')'));
      out.push(row('Resale value at end', m(resale)));
      out.push('');
      const cycles = Math.ceil(holdM / lterm);
      const fullCycles = Math.floor(holdM / lterm);
      const partMonths = holdM - fullCycles * lterm;
      const leaseCost = fullCycles * (ldown + lpay * lterm) + (partMonths > 0 ? ldown + lpay * partMonths : 0);
      out.push('LEASE PATH');
      out.push(row('Lease cycles over holding period', cycles + (partMonths > 0 ? ' (last one partial)' : '')));
      out.push(row('Signing costs', m(ldown * cycles)));
      out.push(row('Monthly payments', m(lpay * holdM)));
      out.push(row('Total lease cost', m(leaseCost)));
      out.push(row('Cost per month', m(safeDiv(leaseCost, holdM, 0))));
      out.push(row('Residual value built', 'none - the car goes back'));
      out.push('');
      const loan = Math.max(0, price - bdown);
      const bp = pmtOf(loan, brate, bterm);
      const paidMonths = Math.min(holdM, bterm);
      const balAfter = (() => {
        const r = brate / 1200;
        let bal = loan;
        for (let k = 0; k < paidMonths; k++) {
          bal = bal * (1 + r) - bp;
          if (bal < 0) bal = 0;
        }
        return Math.max(0, bal);
      })();
      const paymentsMade = bp * paidMonths;
      const saleProceeds = resale - balAfter;
      const buyCost = bdown + paymentsMade + Math.max(0, balAfter) - resale + 0;
      out.push('BUY PATH');
      out.push(row('Amount financed', m(loan)));
      out.push(row('Monthly payment', m(bp)));
      out.push(row('Payments made in period', m(paymentsMade)));
      out.push(row('Loan balance at sale', m(balAfter)));
      out.push(row('Net sale proceeds', m(saleProceeds)));
      out.push(row('Net cost of ownership', m(buyCost)));
      out.push(row('Cost per month', m(safeDiv(buyCost, holdM, 0))));
      out.push(row('Equity retained', m(Math.max(0, saleProceeds))));
      out.push('');
      const diff = leaseCost - buyCost;
      out.push('VERDICT');
      out.push(row('Difference (lease - buy)', m(diff)));
      out.push(diff > 0 ? 'Buying is cheaper by ' + m(diff) + ' over ' + yrs(holdM) + '.' : diff < 0 ? 'Leasing is cheaper by ' + m(-diff) + ' over ' + yrs(holdM) + '.' : 'Both paths cost about the same.');
      out.push('Breakeven resale value for buying to match leasing: ' + m(Math.max(0, resale - diff)));
      out.push('');
      out.push('Maintenance, insurance and mileage limits can shift the answer; leases usually include warranty coverage.');
      return out.join('\n');
    }
  });

  add({
    id: 'loan-comparison-calculator',
    name: 'Loan Comparison Calculator',
    group: 'Loan Calculators',
    desc: 'Put two loan offers side by side on payment, fees and total interest, with a break-even month for the cheaper rate.',
    fields: [
      { k: 'amt', l: 'Loan amount (both offers)', t: 'number', v: '25000' },
      { k: 'rateA', l: 'Offer A rate (%)', t: 'number', v: '7.5' },
      { k: 'termA', l: 'Offer A term (months)', t: 'number', v: '60' },
      { k: 'feesA', l: 'Offer A fees', t: 'number', v: '250' },
      { k: 'rateB', l: 'Offer B rate (%)', t: 'number', v: '6.4' },
      { k: 'termB', l: 'Offer B term (months)', t: 'number', v: '60' },
      { k: 'feesB', l: 'Offer B fees', t: 'number', v: '900' }
    ],
    run(v) {
      const amt = Math.max(0, num(v.amt, 0));
      const rA = clamp(num(v.rateA, 0), 0, 40);
      const nA = clamp(Math.round(num(v.termA, 1)), 1, 120);
      const fA = Math.max(0, num(v.feesA, 0));
      const rB = clamp(num(v.rateB, 0), 0, 40);
      const nB = clamp(Math.round(num(v.termB, 1)), 1, 120);
      const fB = Math.max(0, num(v.feesB, 0));
      const out = [];
      out.push('LOAN OFFER COMPARISON');
      out.push(hr());
      out.push(row('Loan amount', m(amt)));
      out.push('');
      if (amt <= 0) {
        out.push('Enter a positive loan amount to compare the offers.');
        return out.join('\n');
      }
      const pA = pmtOf(amt, rA, nA), pB = pmtOf(amt, rB, nB);
      const sA = amortize(amt, rA, nA, 0), sB = amortize(amt, rB, nB, 0);
      const totA = pA * nA + fA, totB = pB * nB + fB;
      out.push('OFFER A');
      out.push(row('Rate / term', pc(rA) + ' / ' + nA + ' months'));
      out.push(row('Monthly payment', m(pA)));
      out.push(row('Fees', m(fA)));
      out.push(row('Total interest', m(sA.interest)));
      out.push(row('Total cost (payments + fees)', m(totA)));
      out.push('');
      out.push('OFFER B');
      out.push(row('Rate / term', pc(rB) + ' / ' + nB + ' months'));
      out.push(row('Monthly payment', m(pB)));
      out.push(row('Fees', m(fB)));
      out.push(row('Total interest', m(sB.interest)));
      out.push(row('Total cost (payments + fees)', m(totB)));
      out.push('');
      out.push('SIDE BY SIDE');
      out.push(row('Monthly payment difference (B - A)', m(pB - pA)));
      out.push(row('Total interest difference (B - A)', m(sB.interest - sA.interest)));
      out.push(row('Total cost difference (B - A)', m(totB - totA)));
      out.push('');
      const cheaper = totB < totA ? 'B' : totA < totB ? 'A' : 'neither';
      out.push(cheaper === 'neither' ? 'The two offers cost the same.' : 'Cheaper overall: Offer ' + cheaper + ' by ' + m(Math.abs(totB - totA)) + '.');
      const feeGap = fB - fA, payGap = pA - pB;
      if (feeGap > 0 && payGap > 0) {
        out.push(row('Months to recover higher fees', Math.ceil(feeGap / payGap) + ' months'));
        out.push('If you keep the loan longer than that, the lower-rate offer wins.');
      } else if (payGap <= 0 && fB > fA) {
        out.push('Offer B costs more up front and per month; it has no path to break even.');
      } else {
        out.push('Offer B is cheaper on both fees and payment.');
      }
      out.push(row('APR-style check (interest + fees) / amount', pc(safeDiv(sA.interest + fA, amt, 0) * 100) + ' vs ' + pc(safeDiv(sB.interest + fB, amt, 0) * 100)));
      out.push('A shorter term raises the payment but usually cuts total interest sharply.');
      return out.join('\n');
    }
  });

  add({
    id: 'loan-payoff-calculator',
    name: 'Loan Payoff Calculator',
    group: 'Loan Calculators',
    desc: 'See the payoff date, interest saved and time saved when you add extra money to a loan payment or pay a lump sum.',
    fields: [
      { k: 'balance', l: 'Current balance', t: 'number', v: '18000' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '9' },
      { k: 'payment', l: 'Current monthly payment', t: 'number', v: '450' },
      { k: 'extra', l: 'Extra per month', t: 'number', v: '100' },
      { k: 'lump', l: 'One-time lump sum', t: 'number', v: '0' }
    ],
    run(v) {
      const bal0 = Math.max(0, num(v.balance, 0));
      const rate = clamp(num(v.rate, 0), 0, 50);
      const pay = Math.max(0, num(v.payment, 0));
      const extra = Math.max(0, num(v.extra, 0));
      const lump = clamp(num(v.lump, 0), 0, bal0);
      const out = [];
      out.push('LOAN PAYOFF PLAN');
      out.push(hr());
      out.push(row('Current balance', m(bal0)));
      out.push(row('Interest rate', pc(rate)));
      out.push(row('Current payment', m(pay)));
      out.push(row('Extra per month', m(extra)));
      if (lump > 0) out.push(row('Lump sum applied now', m(lump)));
      out.push('');
      if (bal0 <= 0) {
        out.push('The balance is already zero, so there is nothing to pay off.');
        return out.join('\n');
      }
      const r = rate / 1200;
      if (pay <= bal0 * r) {
        out.push('The payment of ' + m(pay) + ' does not cover monthly interest of ' + m(bal0 * r) + '.');
        out.push('The balance would grow forever. Pay at least ' + m(bal0 * r + 1) + ' per month.');
        return out.join('\n');
      }
      const runSim = (startBal, extraPay, oneOff) => {
        let bal = Math.max(0, startBal - oneOff), k = 0, interest = 0;
        while (bal > 0.005 && k < 1200) {
          const i = bal * r;
          let p = pay + extraPay - i;
          if (p <= 0) return { months: 0, interest: 0, stalled: true };
          if (p > bal) p = bal;
          bal -= p; interest += i; k++;
        }
        return { months: k, interest: interest, stalled: k >= 1200 };
      };
      const base = runSim(bal0, 0, 0);
      const plan = runSim(bal0, extra, lump);
      out.push('WITHOUT EXTRA PAYMENTS');
      out.push(row('Months to clear', base.months + ' (' + yrs(base.months) + ')'));
      out.push(row('Interest paid', m(base.interest)));
      out.push('');
      out.push('WITH YOUR EXTRA PAYMENTS');
      out.push(row('Months to clear', plan.months + ' (' + yrs(plan.months) + ')'));
      out.push(row('Interest paid', m(plan.interest)));
      out.push(row('Total extra outlay', m(extra * plan.months + lump)));
      out.push('');
      out.push('BENEFIT');
      out.push(row('Months saved', Math.max(0, base.months - plan.months) + ' (' + yrs(Math.max(0, base.months - plan.months)) + ')'));
      out.push(row('Interest saved', m(Math.max(0, base.interest - plan.interest))));
      out.push(row('Return on the extra money', plan.months > 0 ? pc(safeDiv(Math.max(0, base.interest - plan.interest), extra * plan.months + lump, 0) * 100) : 'no extra payment applied'));
      out.push('');
      const totalExtra = extra * plan.months + lump;
      out.push('Each ' + m(100) + ' of extra principal removes about ' + m(safeDiv(Math.max(0, base.interest - plan.interest), Math.max(1, totalExtra), 0) * 100) + ' of interest at this rate.');
      out.push('Ask the lender to apply extras to principal, not to next month\'s instalment.');
      return out.join('\n');
    }
  });

  add({
    id: 'mortgage-calculator',
    name: 'Mortgage Calculator',
    group: 'Loan Calculators',
    desc: 'Full monthly mortgage payment with taxes, insurance, HOA and PMI, plus total interest and a yearly amortisation schedule.',
    fields: [
      { k: 'price', l: 'Home price', t: 'number', v: '400000' },
      { k: 'dp', l: 'Down payment (%)', t: 'number', v: '20' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '6.5' },
      { k: 'term', l: 'Loan term (years)', t: 'number', v: '30' },
      { k: 'tax', l: 'Property tax per year', t: 'number', v: '4800' },
      { k: 'ins', l: 'Insurance per year', t: 'number', v: '1800' },
      { k: 'hoa', l: 'HOA per month', t: 'number', v: '0' },
      { k: 'pmi', l: 'PMI rate (% of loan per year)', t: 'number', v: '0.5' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const dp = clamp(num(v.dp, 20), 0, 100);
      const rate = clamp(num(v.rate, 0), 0, 25);
      const term = clamp(Math.round(num(v.term, 30)), 1, 40);
      const tax = Math.max(0, num(v.tax, 0));
      const ins = Math.max(0, num(v.ins, 0));
      const hoa = Math.max(0, num(v.hoa, 0));
      const pmiRate = clamp(num(v.pmi, 0), 0, 3);
      const out = [];
      out.push('MORTGAGE PAYMENT');
      out.push(hr());
      out.push(row('Home price', m(price)));
      const loan = price * (1 - dp / 100);
      const n = term * 12;
      out.push(row('Down payment', m(price * dp / 100) + ' (' + pc(dp) + ')'));
      out.push(row('Loan amount', m(loan)));
      out.push(row('Rate / term', pc(rate) + ' / ' + term + ' years'));
      out.push('');
      if (loan <= 0) {
        out.push('With a ' + pc(dp) + ' down payment there is no mortgage to calculate.');
        out.push('The monthly cost is taxes ' + m(tax / 12) + ' plus insurance ' + m(ins / 12) + '.');
        return out.join('\n');
      }
      const pi = pmtOf(loan, rate, n);
      const pmiM = dp < 20 ? loan * pmiRate / 100 / 12 : 0;
      const total = pi + tax / 12 + ins / 12 + hoa + pmiM;
      const sim = amortize(loan, rate, n, 0);
      out.push('MONTHLY BREAKDOWN');
      out.push(row('Principal and interest', m(pi)));
      out.push(row('Property tax', m(tax / 12)));
      out.push(row('Home insurance', m(ins / 12)));
      if (hoa > 0) out.push(row('HOA', m(hoa)));
      out.push(row('PMI', dp < 20 ? m(pmiM) : 'not required at ' + pc(dp) + ' down'));
      out.push(row('Total monthly', m(total)));
      out.push('');
      out.push('LOAN TOTALS');
      out.push(row('LTV', pc(safeDiv(loan, price, 0) * 100)));
      out.push(row('Total interest', m(sim.interest)));
      out.push(row('Total of payments', m(pi * n)));
      out.push(row('Total cash paid over term', m(price * dp / 100 + pi * n)));
      out.push(row('Interest as % of loan', pc(safeDiv(sim.interest, loan, 0) * 100)));
      out.push('');
      out.push('YEARLY AMORTISATION');
      out.push(yearTable(sim.yearly, '$', 40));
      out.push('');
      out.push('Adding ' + m(200) + ' per month would clear the loan in about ' + yrs(amortize(loan, rate, n, 200).months) + ' and save ' + m(Math.max(0, sim.interest - amortize(loan, rate, n, 200).interest)) + ' in interest.');
      out.push('PMI usually ends once the loan balance reaches 80% of the original price.');
      return out.join('\n');
    }
  });

  add({
    id: 'mortgage-comparison-calculator',
    name: 'Mortgage Comparison Calculator',
    group: 'Loan Calculators',
    desc: 'Compare two mortgage offers on payment, points and fees, and find the month the cheaper rate pays back its cost.',
    fields: [
      { k: 'loan', l: 'Loan amount', t: 'number', v: '320000' },
      { k: 'rateA', l: 'Offer A rate (%)', t: 'number', v: '6.75' },
      { k: 'termA', l: 'Offer A term (years)', t: 'number', v: '30' },
      { k: 'costA', l: 'Offer A points and fees', t: 'number', v: '1200' },
      { k: 'rateB', l: 'Offer B rate (%)', t: 'number', v: '6.25' },
      { k: 'termB', l: 'Offer B term (years)', t: 'number', v: '30' },
      { k: 'costB', l: 'Offer B points and fees', t: 'number', v: '4800' },
      { k: 'stay', l: 'Years you expect to stay', t: 'number', v: '8' }
    ],
    run(v) {
      const loan = Math.max(0, num(v.loan, 0));
      const rA = clamp(num(v.rateA, 0), 0, 25);
      const tA = clamp(Math.round(num(v.termA, 30)), 1, 40);
      const cA = Math.max(0, num(v.costA, 0));
      const rB = clamp(num(v.rateB, 0), 0, 25);
      const tB = clamp(Math.round(num(v.termB, 30)), 1, 40);
      const cB = Math.max(0, num(v.costB, 0));
      const stay = clamp(num(v.stay, 7), 0.5, 40);
      const out = [];
      out.push('MORTGAGE OFFER COMPARISON');
      out.push(hr());
      out.push(row('Loan amount', m(loan)));
      out.push(row('Planned stay', stay + ' years'));
      out.push('');
      if (loan <= 0) {
        out.push('Enter a positive loan amount to compare the offers.');
        return out.join('\n');
      }
      const pA = pmtOf(loan, rA, tA * 12), pB = pmtOf(loan, rB, tB * 12);
      const sA = amortize(loan, rA, tA * 12, 0), sB = amortize(loan, rB, tB * 12, 0);
      const months = Math.round(stay * 12);
      const balAt = (sim, r) => (sim.yearly.length ? sim.yearly.filter((y) => y.year <= Math.ceil(months / 12)).reduce((acc, y) => y.balance, 0) : loan);
      const balA = balAt(sA, rA), balB = balAt(sB, rB);
      out.push('OFFER A');
      out.push(row('Rate / term', pc(rA) + ' / ' + tA + ' yrs'));
      out.push(row('Payment (P&I)', m(pA)));
      out.push(row('Points and fees', m(cA)));
      out.push(row('Total interest if held', m(sA.interest)));
      out.push('');
      out.push('OFFER B');
      out.push(row('Rate / term', pc(rB) + ' / ' + tB + ' yrs'));
      out.push(row('Payment (P&I)', m(pB)));
      out.push(row('Points and fees', m(cB)));
      out.push(row('Total interest if held', m(sB.interest)));
      out.push('');
      out.push('DIFFERENCES');
      out.push(row('Monthly saving with B', m(pA - pB)));
      out.push(row('Extra cost up front for B', m(cB - cA)));
      out.push(row('Lifetime interest difference', m(sA.interest - sB.interest)));
      const gap = cB - cA, save = pA - pB;
      if (gap > 0 && save > 0) {
        out.push(row('Break-even', Math.ceil(gap / save) + ' months (' + (gap / save / 12).toFixed(1) + ' years)'));
        out.push(gap / save <= months ? 'Offer B wins because you plan to stay ' + stay + ' years.' : 'Offer A wins because the lower fees are not recovered in ' + stay + ' years.');
      } else if (save > 0) {
        out.push('Offer B is cheaper every month with no extra up-front cost.');
      } else {
        out.push('Offer A is cheaper on payment; Offer B only makes sense if its fees buy something else.');
      }
      out.push('');
      out.push('COST OVER YOUR PLANNED STAY (' + months + ' months)');
      out.push(row('Offer A outlay', m(pA * months + cA)));
      out.push(row('Offer B outlay', m(pB * months + cB)));
      out.push(row('Lower outlay', m(Math.min(pA * months + cA, pB * months + cB))));
      out.push(row('Balance if sold at that point', m(balA) + ' (A) / ' + m(balB) + ' (B)'));
      out.push('');
      out.push('Compare the loan estimate (APR) as well as the note rate; fees change the effective cost.');
      return out.join('\n');
    }
  });

  add({
    id: 'mortgage-payoff-calculator',
    name: 'Mortgage Payoff Calculator',
    group: 'Loan Calculators',
    desc: 'Quantify how extra principal payments or a lump sum shorten a mortgage and cut lifetime interest.',
    fields: [
      { k: 'balance', l: 'Current mortgage balance', t: 'number', v: '280000' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '6.5' },
      { k: 'left', l: 'Months remaining', t: 'number', v: '300' },
      { k: 'extra', l: 'Extra principal per month', t: 'number', v: '300' },
      { k: 'lump', l: 'Lump sum now', t: 'number', v: '10000' }
    ],
    run(v) {
      const bal = Math.max(0, num(v.balance, 0));
      const rate = clamp(num(v.rate, 0), 0, 25);
      const left = clamp(Math.round(num(v.left, 300)), 1, 480);
      const extra = Math.max(0, num(v.extra, 0));
      const lump = clamp(num(v.lump, 0), 0, bal);
      const out = [];
      out.push('MORTGAGE PAYOFF');
      out.push(hr());
      out.push(row('Balance', m(bal)));
      out.push(row('Rate', pc(rate)));
      out.push(row('Months remaining', left + ' (' + yrs(left) + ')'));
      out.push(row('Extra principal', m(extra) + ' per month'));
      out.push(row('Lump sum', m(lump)));
      out.push('');
      if (bal <= 0) {
        out.push('The mortgage balance is zero; there is nothing to pay off.');
        return out.join('\n');
      }
      const basePay = pmtOf(bal, rate, left);
      const base = amortize(bal, rate, left, 0);
      const sched = amortize(bal, rate, left, extra);
      const withLumpSim = (() => {
        const b2 = Math.max(0, bal - lump);
        if (b2 <= 0) return { months: 0, interest: 0, paid: 0, yearly: [], base: 0, stalled: false };
        return amortize(b2, rate, left, extra);
      })();
      const payNow = basePay;
      out.push('CURRENT SCHEDULE');
      out.push(row('Monthly payment (P&I)', m(payNow)));
      out.push(row('Months to payoff', base.months));
      out.push(row('Remaining interest', m(base.interest)));
      out.push('');
      out.push('WITH EXTRA PRINCIPAL' + (lump > 0 ? ' AND LUMP SUM' : ''));
      out.push(row('Effective balance now', m(Math.max(0, bal - lump))));
      out.push(row('Months to payoff', withLumpSim.months + ' (' + yrs(withLumpSim.months) + ')'));
      out.push(row('Interest from here', m(withLumpSim.interest)));
      out.push(row('Total outlay (extra + lump)', m(extra * withLumpSim.months + lump)));
      out.push('');
      out.push('WHAT YOU SAVE');
      out.push(row('Months saved', Math.max(0, base.months - withLumpSim.months) + ' (' + yrs(Math.max(0, base.months - withLumpSim.months)) + ')'));
      out.push(row('Interest saved', m(Math.max(0, base.interest - withLumpSim.interest))));
      out.push(row('Return on the prepayment', pc(safeDiv(Math.max(0, base.interest - withLumpSim.interest), Math.max(1, extra * withLumpSim.months + lump), 0) * 100)));
      out.push('');
      out.push('Payoff comparison at ' + (base.months) + ' months vs ' + (withLumpSim.months) + ' months: ' + m(base.interest - withLumpSim.interest) + ' less interest.');
      out.push('A lump sum of ' + m(lump) + ' alone saves about ' + m(Math.max(0, base.interest - amortize(Math.max(1, bal - lump), rate, left, 0).interest)) + ' in interest.');
      out.push('Check for prepayment penalties and confirm the servicer applies extras to principal.');
      return out.join('\n');
    }
  });

  add({
    id: 'mortgage-points-calculator',
    name: 'Mortgage Points Calculator',
    group: 'Loan Calculators',
    desc: 'See what discount points cost, how much they lower the rate and payment, and when the upfront fee pays back.',
    fields: [
      { k: 'loan', l: 'Loan amount', t: 'number', v: '320000' },
      { k: 'rate', l: 'Rate without points (%)', t: 'number', v: '6.75' },
      { k: 'term', l: 'Term (years)', t: 'number', v: '30' },
      { k: 'points', l: 'Points purchased', t: 'number', v: '2' },
      { k: 'cut', l: 'Rate cut per point (%)', t: 'number', v: '0.25' },
      { k: 'horizon', l: 'Years you expect to keep the loan', t: 'number', v: '7' }
    ],
    run(v) {
      const loan = Math.max(0, num(v.loan, 0));
      const rate = clamp(num(v.rate, 0), 0, 25);
      const term = clamp(Math.round(num(v.term, 30)), 1, 40);
      const points = clamp(num(v.points, 0), 0, 6);
      const cut = clamp(num(v.cut, 0), 0, 1);
      const horizon = clamp(num(v.horizon, 5), 0.5, 40);
      const out = [];
      out.push('MORTGAGE DISCOUNT POINTS');
      out.push(hr());
      out.push(row('Loan amount', m(loan)));
      out.push(row('Rate without points', pc(rate)));
      out.push(row('Points', points + (points === 1 ? ' point' : ' points')));
      out.push(row('Rate cut per point', pc(cut) + ' (assumed)'));
      out.push(row('Planned holding period', horizon + ' years'));
      out.push('');
      if (loan <= 0) {
        out.push('Enter a positive loan amount to price the points.');
        return out.join('\n');
      }
      const cost = loan * points / 100;
      const newRate = Math.max(0, rate - points * cut);
      const n = term * 12;
      const p0 = pmtOf(loan, rate, n), p1 = pmtOf(loan, newRate, n);
      const monthly = p0 - p1;
      const hMonths = Math.round(horizon * 12);
      const saveHorizon = monthly * hMonths;
      const sim0 = amortize(loan, rate, n, 0), sim1 = amortize(loan, newRate, n, 0);
      out.push('COST AND EFFECT');
      out.push(row('Cost of points (cash at closing)', m(cost)));
      out.push(row('Effective rate', pc(newRate)));
      out.push(row('Payment without points', m(p0)));
      out.push(row('Payment with points', m(p1)));
      out.push(row('Monthly saving', m(monthly)));
      out.push(row('Total interest saved over term', m(sim0.interest - sim1.interest)));
      out.push('');
      if (points === 0 || monthly <= 0) {
        out.push('No points, or the assumed rate cut gives no saving, so there is nothing to recover.');
        out.push('Buying points only helps when the payment falls enough to repay the fee.');
        return out.join('\n');
      }
      const be = cost / monthly;
      out.push('BREAK-EVEN');
      out.push(row('Months to recover the cost', Math.ceil(be) + ' months'));
      out.push(row('Years to recover the cost', (be / 12).toFixed(1) + ' years'));
      out.push(row('Saving over ' + horizon + ' years', m(saveHorizon)));
      out.push(row('Net gain over ' + horizon + ' years', m(saveHorizon - cost)));
      out.push('');
      out.push(saveHorizon > cost ? 'Verdict: buying ' + points + ' point(s) pays off inside your holding period, netting ' + m(saveHorizon - cost) + '.' : 'Verdict: you would not stay long enough to recover the ' + m(cost) + ' fee.');
      out.push('Points cost ' + pc(points) + ' of the loan (' + m(cost) + '); compare the loan estimate APR before and after to confirm the trade.');
      out.push('Points are usually tax-deductible over the loan term for a primary home.');
      return out.join('\n');
    }
  });

  add({
    id: 'mortgage-recast-calculator',
    name: 'Mortgage Recast Calculator',
    group: 'Loan Calculators',
    desc: 'Work out the lower payment after a lump-sum recast, the interest saved and how long the recast fee takes to recover.',
    fields: [
      { k: 'balance', l: 'Current balance', t: 'number', v: '300000' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '6.5' },
      { k: 'left', l: 'Months remaining', t: 'number', v: '324' },
      { k: 'lump', l: 'Lump sum applied', t: 'number', v: '50000' },
      { k: 'fee', l: 'Recast fee', t: 'number', v: '500' },
      { k: 'newterm', l: 'New term after recast (years)', t: 'number', v: '27' }
    ],
    run(v) {
      const bal = Math.max(0, num(v.balance, 0));
      const rate = clamp(num(v.rate, 0), 0, 25);
      const left = clamp(Math.round(num(v.left, 300)), 1, 480);
      const lump = clamp(num(v.lump, 0), 0, bal);
      const fee = Math.max(0, num(v.fee, 0));
      const newTerm = clamp(Math.round(num(v.newterm, Math.round(left / 12))), 1, 40);
      const out = [];
      out.push('MORTGAGE RECAST');
      out.push(hr());
      out.push(row('Balance', m(bal)));
      out.push(row('Rate', pc(rate)));
      out.push(row('Months remaining', left + ' (' + yrs(left) + ')'));
      out.push(row('Lump sum', m(lump)));
      out.push(row('Recast fee', m(fee)));
      out.push('');
      if (bal <= 0) {
        out.push('The balance is zero, so a recast has nothing to work on.');
        return out.join('\n');
      }
      const oldPay = pmtOf(bal, rate, left);
      const newBal = Math.max(1, bal - lump);
      const newPay = pmtOf(newBal, rate, newTerm * 12);
      const saveM = oldPay - newPay;
      const baseSim = amortize(bal, rate, left, 0);
      const recastSim = amortize(newBal, rate, newTerm * 12, 0);
      out.push('PAYMENT');
      out.push(row('Payment before recast', m(oldPay)));
      out.push(row('New balance', m(newBal)));
      out.push(row('New term', newTerm + ' years'));
      out.push(row('Payment after recast', m(newPay)));
      out.push(row('Monthly reduction', m(saveM)));
      out.push(row('Reduction %', pc(safeDiv(saveM, oldPay, 0) * 100)));
      out.push('');
      out.push('INTEREST');
      out.push(row('Interest if nothing changes', m(baseSim.interest)));
      out.push(row('Interest after recast', m(recastSim.interest)));
      out.push(row('Interest saved', m(Math.max(0, baseSim.interest - recastSim.interest))));
      out.push(row('Net saving after fee', m(Math.max(0, baseSim.interest - recastSim.interest - fee))));
      out.push('');
      out.push('BREAK-EVEN');
      if (saveM > 0) {
        out.push(row('Months to recover the fee', Math.ceil(fee / saveM) + ' months'));
        const savedInt = Math.max(0, baseSim.interest - recastSim.interest);
        const yrsLeft = Math.max(0.5, left / 12);
        const annRet = lump > 0 ? (Math.pow(1 + savedInt / lump, 1 / yrsLeft) - 1) * 100 : 0;
        out.push(row('Interest saved per dollar of lump sum', m(savedInt / Math.max(1, lump))));
        out.push(row('Annualised equivalent return', pc(annRet) + ' over ' + yrsLeft.toFixed(1) + ' years'));
      } else {
        out.push('The new payment is not lower than the old one, so the fee is not recovered.');
      }
      out.push('');
      out.push('A recast lowers the payment and keeps the rate; a refinance changes the rate but brings closing costs.');
      out.push('Lenders usually require a principal curtailment of at least ' + m(10000, '$', 0) + ' and a clean payment history.');
      return out.join('\n');
    }
  });

  add({
    id: 'mortgage-refinance-calculator',
    name: 'Mortgage Refinance Calculator',
    group: 'Loan Calculators',
    desc: 'Test whether a refinance lowers the payment enough to recover closing costs, with break-even and interest comparisons.',
    fields: [
      { k: 'balance', l: 'Current loan balance', t: 'number', v: '300000' },
      { k: 'rateOld', l: 'Current rate (%)', t: 'number', v: '7.25' },
      { k: 'leftOld', l: 'Months left on current loan', t: 'number', v: '300' },
      { k: 'rateNew', l: 'New rate (%)', t: 'number', v: '6.1' },
      { k: 'termNew', l: 'New term (years)', t: 'number', v: '30' },
      { k: 'cost', l: 'Closing costs', t: 'number', v: '6000' },
      { k: 'rollin', l: 'Roll costs into the loan?', t: 'select', v: 'no', o: ['no', 'yes'] },
      { k: 'stay', l: 'Years you plan to stay', t: 'number', v: '8' }
    ],
    run(v) {
      const bal = Math.max(0, num(v.balance, 0));
      const rOld = clamp(num(v.rateOld, 0), 0, 25);
      const nOld = clamp(Math.round(num(v.leftOld, 300)), 1, 480);
      const rNew = clamp(num(v.rateNew, 0), 0, 25);
      const tNew = clamp(Math.round(num(v.termNew, 30)), 1, 40);
      const cost = Math.max(0, num(v.cost, 0));
      const roll = v.rollin === 'yes';
      const stay = clamp(num(v.stay, 5), 0.5, 40);
      const out = [];
      out.push('MORTGAGE REFINANCE ANALYSIS');
      out.push(hr());
      out.push(row('Balance refinanced', m(bal)));
      out.push(row('Current rate / months left', pc(rOld) + ' / ' + nOld));
      out.push(row('New rate / term', pc(rNew) + ' / ' + tNew + ' years'));
      out.push(row('Closing costs', m(cost) + (roll ? ' (rolled in)' : ' (paid in cash)')));
      out.push('');
      if (bal <= 0) {
        out.push('The balance is zero, so there is nothing to refinance.');
        return out.join('\n');
      }
      const loanNew = bal + (roll ? cost : 0);
      const pOld = pmtOf(bal, rOld, nOld);
      const pNew = pmtOf(loanNew, rNew, tNew * 12);
      const simOld = amortize(bal, rOld, nOld, 0);
      const simNew = amortize(loanNew, rNew, tNew * 12, 0);
      out.push('PAYMENTS');
      out.push(row('Current payment', m(pOld)));
      out.push(row('New payment', m(pNew)));
      out.push(row('Monthly change', m(pOld - pNew) + (pOld - pNew >= 0 ? ' saved' : ' added')));
      out.push(row('New loan amount', m(loanNew)));
      out.push('');
      out.push('INTEREST');
      out.push(row('Interest left on current loan', m(simOld.interest)));
      out.push(row('Interest on new loan', m(simNew.interest)));
      out.push(row('Lifetime interest difference', m(simOld.interest - simNew.interest)));
      const stayM = Math.round(stay * 12);
      out.push('');
      out.push('BREAK-EVEN');
      const save = pOld - pNew;
      if (save > 0) {
        const be = (roll ? cost : cost) / save;
        out.push(row('Upfront cost to recover', m(roll ? cost : cost)));
        out.push(row('Months to break even', Math.ceil(be) + ' (' + (be / 12).toFixed(1) + ' years)'));
        out.push(row('Saving over ' + stay + ' years', m(save * stayM - (roll ? 0 : cost))));
        out.push(be <= stayM ? 'Verdict: refinancing pays off before you expect to move.' : 'Verdict: costs are not recovered in ' + stay + ' years.');
      } else {
        out.push('The new payment is not lower, so the closing cost cannot be recovered from cash flow.');
        out.push('A shorter term can still cut total interest even when the payment rises.');
      }
      out.push('');
      out.push('Over the next ' + stay + ' years the old loan would take ' + m(pOld * Math.min(stayM, nOld)) + ' in payments.');
      out.push('The new loan takes ' + m(pNew * Math.min(stayM, tNew * 12)) + ' over the same span.');
      out.push(roll ? 'Rolling costs in raises the balance to ' + m(loanNew) + ' from ' + m(bal) + '.' : 'Costs are paid in cash, so the new balance stays at ' + m(loanNew) + '.');
      out.push('Compare the loan estimate APR, not just the note rate.');
      return out.join('\n');
    }
  });

  add({
    id: 'motorcycle-loan-calculator',
    name: 'Motorcycle Loan Calculator',
    group: 'Loan Calculators',
    desc: 'Estimate motorcycle finance payments, total interest and the real cost after down payment, trade-in and dealer fees.',
    fields: [
      { k: 'price', l: 'Motorcycle price', t: 'number', v: '12000' },
      { k: 'down', l: 'Down payment', t: 'number', v: '2000' },
      { k: 'trade', l: 'Trade-in value', t: 'number', v: '0' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '9' },
      { k: 'term', l: 'Term (months)', t: 'number', v: '48' },
      { k: 'fees', l: 'Dealer / registration fees', t: 'number', v: '450' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const down = Math.max(0, num(v.down, 0));
      const trade = Math.max(0, num(v.trade, 0));
      const rate = clamp(num(v.rate, 0), 0, 40);
      const n = clamp(Math.round(num(v.term, 48)), 1, 96);
      const fees = Math.max(0, num(v.fees, 0));
      const out = [];
      out.push('MOTORCYCLE LOAN');
      out.push(hr());
      out.push(row('Price', m(price)));
      out.push(row('Down payment', m(down)));
      out.push(row('Trade-in', m(trade)));
      out.push(row('Fees', m(fees)));
      out.push(row('Rate / term', pc(rate) + ' / ' + n + ' months'));
      out.push('');
      if (price <= 0) {
        out.push('Enter a positive motorcycle price.');
        return out.join('\n');
      }
      const financed = Math.max(0, price + fees - down - trade);
      if (financed <= 0) {
        out.push('No loan is needed: down payment, trade-in and fees cover the full price.');
        out.push('Cash surplus at purchase: ' + m(down + trade - price - fees));
        return out.join('\n');
      }
      const pay = pmtOf(financed, rate, n);
      const sim = amortize(financed, rate, n, 0);
      out.push('LOAN DETAILS');
      out.push(row('Amount financed', m(financed)));
      out.push(row('Monthly payment', m(pay)));
      out.push(row('Total interest', m(sim.interest)));
      out.push(row('Total of payments', m(pay * n)));
      out.push(row('Total cost of the bike', m(down + trade + pay * n)));
      out.push(row('Interest as % of amount financed', pc(safeDiv(sim.interest, financed, 0) * 100)));
      out.push(row('LTV against price', pc(safeDiv(financed, price, 0) * 100)));
      out.push('');
      out.push('SHORTER TERM CHECK');
      [12, 24, 36, 48, 60].forEach((t) => {
        const p = pmtOf(financed, rate, t);
        const s = amortize(financed, rate, t, 0);
        out.push('  ' + String(t).padStart(2) + ' months: ' + m(p).padStart(10) + ' per month, interest ' + m(s.interest));
      });
      out.push('');
      out.push('Motorcycle loans are often 36-60 months; longer terms can leave the bike worth less than the balance.');
      out.push('Add insurance, gear and maintenance at roughly 10-15% of the bike price per year.');
      return out.join('\n');
    }
  });

  add({
    id: 'out-the-door-price-calculator',
    name: 'Out-the-Door Price Calculator',
    group: 'Loan Calculators',
    desc: 'Build the full out-the-door vehicle price from negotiated price, taxes, fees, add-ons, rebates, trade-in and down payment.',
    fields: [
      { k: 'price', l: 'Negotiated vehicle price', t: 'number', v: '32000' },
      { k: 'addons', l: 'Dealer add-ons / accessories', t: 'number', v: '1200' },
      { k: 'tax', l: 'Sales tax (%)', t: 'number', v: '7' },
      { k: 'doc', l: 'Documentation fee', t: 'number', v: '400' },
      { k: 'title', l: 'Title and registration', t: 'number', v: '350' },
      { k: 'rebate', l: 'Manufacturer rebate', t: 'number', v: '1500' },
      { k: 'trade', l: 'Trade-in value', t: 'number', v: '8000' },
      { k: 'tradecredit', l: 'Trade-in reduces taxable amount?', t: 'select', v: 'yes', o: ['yes', 'no'] },
      { k: 'down', l: 'Cash down payment', t: 'number', v: '3000' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const addons = Math.max(0, num(v.addons, 0));
      const tax = clamp(num(v.tax, 0), 0, 25);
      const doc = Math.max(0, num(v.doc, 0));
      const title = Math.max(0, num(v.title, 0));
      const rebate = Math.max(0, num(v.rebate, 0));
      const trade = Math.max(0, num(v.trade, 0));
      const credit = v.tradecredit !== 'no';
      const down = Math.max(0, num(v.down, 0));
      const out = [];
      out.push('OUT THE DOOR PRICE');
      out.push(hr());
      out.push(row('Negotiated price', m(price)));
      out.push(row('Add-ons', m(addons)));
      out.push(row('Tax rate', pc(tax)));
      const taxable = Math.max(0, price + addons - (credit ? trade : 0));
      const taxAmt = taxable * tax / 100;
      const subtotal = price + addons + doc + title + taxAmt;
      const otd = Math.max(0, subtotal - rebate);
      out.push('');
      out.push('BUILD-UP');
      out.push(row('Taxable amount', m(taxable) + (credit ? ' (trade-in credited)' : ' (no trade-in credit)')));
      out.push(row('Sales tax', m(taxAmt)));
      out.push(row('Documentation fee', m(doc)));
      out.push(row('Title and registration', m(title)));
      out.push(row('Subtotal', m(subtotal)));
      out.push(row('Less rebate', '-' + m(rebate)));
      out.push('');
      out.push(row('OUT THE DOOR PRICE', m(otd)));
      out.push(row('Less trade-in', '-' + m(trade)));
      out.push(row('Less cash down', '-' + m(down)));
      out.push(row('Amount to finance', m(Math.max(0, otd - trade - down))));
      out.push('');
      out.push('Tax without the trade-in credit would be ' + m((price + addons) * tax / 100) + ', a difference of ' + m((price + addons) * tax / 100 - taxAmt) + '.');
      out.push('Add-ons worth ' + m(addons) + ' add ' + m(addons * (1 + tax / 100)) + ' with tax.');
      if (otd - trade - down < 0) out.push('Your trade and cash exceed the out-the-door price, so the dealer owes you ' + m(down + trade - otd) + '.');
      out.push('Ask for the out-the-door figure in writing before discussing monthly payments.');
      return out.join('\n');
    }
  });

  add({
    id: 'personal-loan-calculator',
    name: 'Personal Loan Calculator',
    group: 'Loan Calculators',
    desc: 'Calculate personal loan payments, origination fees and the effective APR including fees.',
    fields: [
      { k: 'amount', l: 'Loan amount', t: 'number', v: '15000' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '11' },
      { k: 'term', l: 'Term (months)', t: 'number', v: '36' },
      { k: 'orig', l: 'Origination fee (%)', t: 'number', v: '3' },
      { k: 'fees', l: 'Other fees', t: 'number', v: '0' }
    ],
    run(v) {
      const amount = Math.max(0, num(v.amount, 0));
      const rate = clamp(num(v.rate, 0), 0, 50);
      const n = clamp(Math.round(num(v.term, 36)), 1, 120);
      const orig = clamp(num(v.orig, 0), 0, 15);
      const fees = Math.max(0, num(v.fees, 0));
      const out = [];
      out.push('PERSONAL LOAN');
      out.push(hr());
      out.push(row('Loan amount', m(amount)));
      out.push(row('Rate / term', pc(rate) + ' / ' + n + ' months'));
      out.push(row('Origination fee', pc(orig)));
      out.push(row('Other fees', m(fees)));
      out.push('');
      if (amount <= 0) {
        out.push('Enter a positive loan amount.');
        return out.join('\n');
      }
      const feeAmt = amount * orig / 100 + fees;
      const pay = pmtOf(amount, rate, n);
      const sim = amortize(amount, rate, n, 0);
      const net = Math.max(1, amount - feeAmt);
      // APR: rate that equates the payment stream to the net cash received
      let lo = 0, hi = 3;
      for (let k = 0; k < 90; k++) {
        const mid = (lo + hi) / 2;
        const pv = mid > 0 ? pay * (1 - Math.pow(1 + mid, -n)) / mid : pay * n;
        if (pv > net) lo = mid; else hi = mid;
      }
      const apr = ((lo + hi) / 2) * 1200;
      out.push('PAYMENT');
      out.push(row('Monthly payment', m(pay)));
      out.push(row('Total interest', m(sim.interest)));
      out.push(row('Total of payments', m(pay * n)));
      out.push('');
      out.push('COST OF BORROWING');
      out.push(row('Fees deducted up front', m(feeAmt)));
      out.push(row('Cash actually received', m(net)));
      out.push(row('Total cost (interest + fees)', m(sim.interest + feeAmt)));
      out.push(row('Interest + fees as % of loan', pc(safeDiv(sim.interest + feeAmt, amount, 0) * 100)));
      out.push(row('Effective APR (payment-based)', pc(apr)));
      out.push(row('APR uplift from fees', pc(apr - rate) + ' points'));
      out.push('');
      out.push('If the fees are added to the balance instead of deducted, the payment becomes ' + m(pmtOf(amount + feeAmt, rate, n)) + '.');
      out.push('A ' + n + '-month loan costs ' + m(sim.interest) + ' in interest; a 24-month version would cost ' + m(amortize(amount, rate, 24, 0).interest) + '.');
      out.push('Check whether the lender charges a prepayment penalty before paying early.');
      return out.join('\n');
    }
  });

  add({
    id: 'pmi-calculator',
    name: 'PMI Calculator',
    group: 'Loan Calculators',
    desc: 'Estimate private mortgage insurance cost, how long it lasts, and when the balance reaches the 80% and 78% marks.',
    fields: [
      { k: 'price', l: 'Home price', t: 'number', v: '400000' },
      { k: 'dp', l: 'Down payment (%)', t: 'number', v: '10' },
      { k: 'rate', l: 'Mortgage rate (%)', t: 'number', v: '6.5' },
      { k: 'term', l: 'Term (years)', t: 'number', v: '30' },
      { k: 'pmi', l: 'PMI rate (% of loan per year)', t: 'number', v: '0.6' },
      { k: 'growth', l: 'Home price growth (% per year)', t: 'number', v: '3' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const dp = clamp(num(v.dp, 10), 0, 50);
      const rate = clamp(num(v.rate, 0), 0, 25);
      const term = clamp(Math.round(num(v.term, 30)), 1, 40);
      const pmiRate = clamp(num(v.pmi, 0), 0, 3);
      const growth = clamp(num(v.growth, 0), -10, 20);
      const loan = price * (1 - dp / 100);
      const out = [];
      out.push('PRIVATE MORTGAGE INSURANCE');
      out.push(hr());
      out.push(row('Home price', m(price)));
      out.push(row('Down payment', m(price * dp / 100) + ' (' + pc(dp) + ')'));
      out.push(row('Loan amount', m(loan)));
      out.push(row('LTV at start', pc(safeDiv(loan, price, 0) * 100)));
      out.push(row('PMI rate', pc(pmiRate) + ' of the loan per year'));
      out.push('');
      if (loan <= 0) {
        out.push('No mortgage is needed at this down payment, so no PMI applies.');
        return out.join('\n');
      }
      if (dp >= 20) {
        out.push('No PMI is required: the down payment is 20% or more.');
        out.push('A lower down payment would add PMI of about ' + m(loan * pmiRate / 100 / 12) + ' per month at this rate.');
        return out.join('\n');
      }
      const monthly = loan * pmiRate / 100 / 12;
      const sim = amortize(loan, rate, term * 12, 0);
      let m80 = 0, m78 = 0, paidTo80 = 0;
      const r = rate / 1200;
      let bal = loan;
      const target80 = price * 0.8, target78 = price * 0.78;
      let monthlyPmi = monthly;
      let accrued = 0;
      for (let k = 1; k <= term * 12; k++) {
        const i = bal * r;
        let prin = pmtOf(loan, rate, term * 12) - i;
        if (prin > bal) prin = bal;
        bal -= prin;
        accrued += monthlyPmi;
        if (m80 === 0 && bal <= target80) { m80 = k; paidTo80 = accrued; }
        if (m78 === 0 && bal <= target78) { m78 = k; break; }
      }
      const monthsWithPmi = m78 || term * 12;
      out.push('COST');
      out.push(row('Monthly PMI', m(monthly)));
      out.push(row('Annual PMI', m(monthly * 12)));
      out.push(row('Balance at 80% LTV', m(target80) + ' (month ' + (m80 || 0) + ', ' + yrs(m80) + ')'));
      out.push(row('Balance at 78% LTV', m(target78) + ' (month ' + (m78 || 0) + ', ' + yrs(m78) + ')'));
      out.push(row('Months paying PMI', monthsWithPmi + ' (' + yrs(monthsWithPmi) + ')'));
      out.push(row('Total PMI paid', m(monthly * monthsWithPmi)));
      out.push('');
      out.push('WHEN IT ENDS');
      out.push('  Automatic termination at 78% LTV of the original price: month ' + (m78 || 0) + '.');
      out.push('  Borrower-requested cancellation at 80% LTV: month ' + (m80 || 0) + ', with a good payment record.');
      if (growth > 0) {
        const future = price * Math.pow(1 + growth / 100, Math.max(1, (m80 || 12) / 12));
        const ltvThen = safeDiv(bal, future, 0) * 100;
        out.push('  With ' + pc(growth) + ' price growth, the home is worth about ' + m(future) + ' by then, an effective LTV near ' + pc(ltvThen) + '.');
        out.push('  A new appraisal can support earlier removal if the market value has risen.');
      }
      out.push('');
      out.push('Saving ' + m(300) + ' extra principal a month would reach 78% LTV in about ' + yrs(amortize(loan, rate, term * 12, 300).months) + ' of total payoff, well before the scheduled date.');
      out.push('Lender rules differ; FHA loans use a different MIP schedule tied to the down payment.');
      return out.join('\n');
    }
  });

  add({
    id: 'rv-loan-calculator',
    name: 'RV Loan Calculator',
    group: 'Loan Calculators',
    desc: 'Estimate RV finance payments over long terms, including total interest and the effect of a larger down payment.',
    fields: [
      { k: 'price', l: 'RV price', t: 'number', v: '85000' },
      { k: 'dp', l: 'Down payment (%)', t: 'number', v: '15' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '7.5' },
      { k: 'term', l: 'Term (years)', t: 'number', v: '15' },
      { k: 'fees', l: 'Fees and taxes', t: 'number', v: '3000' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const dp = clamp(num(v.dp, 15), 0, 100);
      const rate = clamp(num(v.rate, 0), 0, 30);
      const term = clamp(Math.round(num(v.term, 15)), 1, 25);
      const fees = Math.max(0, num(v.fees, 0));
      const out = [];
      out.push('RV LOAN ESTIMATE');
      out.push(hr());
      out.push(row('RV price', m(price)));
      out.push(row('Down payment', m(price * dp / 100) + ' (' + pc(dp) + ')'));
      out.push(row('Fees and taxes', m(fees)));
      out.push(row('Rate / term', pc(rate) + ' / ' + term + ' years'));
      out.push('');
      if (price <= 0) {
        out.push('Enter a positive RV price to estimate the loan.');
        return out.join('\n');
      }
      const financed = Math.max(0, price * (1 - dp / 100) + fees);
      const n = term * 12;
      const pay = pmtOf(financed, rate, n);
      const sim = amortize(financed, rate, n, 0);
      out.push('LOAN');
      out.push(row('Amount financed', m(financed)));
      out.push(row('Monthly payment', m(pay)));
      out.push(row('Total interest', m(sim.interest)));
      out.push(row('Total of payments', m(pay * n)));
      out.push(row('Total cost including down payment', m(price * dp / 100 + pay * n)));
      out.push(row('Interest per year of the term', m(sim.interest / term)));
      out.push('');
      out.push('TERM COMPARISON');
      [10, 15, 20].forEach((t) => {
        if (t > 25) return;
        const p = pmtOf(financed, rate, t * 12);
        const s = amortize(financed, rate, t * 12, 0);
        out.push('  ' + String(t).padStart(2) + ' years: ' + m(p).padStart(10) + ' per month, total interest ' + m(s.interest));
      });
      out.push('');
      out.push('RVs depreciate fast: a 15-year loan often stays underwater for several years.');
      out.push('Budget for storage, insurance, fuel and maintenance at 5-10% of the RV price per year.');
      out.push('Interest on a motorhome is often tax-deductible as a second home; check the IRS rules.');
      return out.join('\n');
    }
  });

  add({
    id: 'va-loan-calculator',
    name: 'VA Loan Calculator',
    group: 'Loan Calculators',
    desc: 'Estimate US VA mortgage payments including the funding fee, with zero-down and disabled-veteran exemption cases.',
    fields: [
      { k: 'price', l: 'Home price', t: 'number', v: '400000' },
      { k: 'dp', l: 'Down payment (%)', t: 'number', v: '0' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '6.25' },
      { k: 'term', l: 'Term (years)', t: 'number', v: '30' },
      { k: 'fee', l: 'Funding fee (%)', t: 'number', v: '2.15' },
      { k: 'exempt', l: 'Funding fee exempt (disability)?', t: 'select', v: 'no', o: ['no', 'yes'] },
      { k: 'tax', l: 'Property tax per year', t: 'number', v: '4800' },
      { k: 'ins', l: 'Insurance per year', t: 'number', v: '1800' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const dp = clamp(num(v.dp, 0), 0, 100);
      const rate = clamp(num(v.rate, 0), 0, 25);
      const term = clamp(Math.round(num(v.term, 30)), 1, 40);
      const feePct = clamp(num(v.fee, 2.15), 0, 4);
      const exempt = v.exempt === 'yes';
      const tax = Math.max(0, num(v.tax, 0));
      const ins = Math.max(0, num(v.ins, 0));
      const out = [];
      out.push('VA LOAN PAYMENT');
      out.push(hr());
      out.push(row('Home price', m(price)));
      out.push(row('Down payment', m(price * dp / 100) + ' (' + pc(dp) + ')'));
      out.push(row('Rate / term', pc(rate) + ' / ' + term + ' years'));
      out.push(row('Funding fee', exempt ? 'waived (disability exemption)' : pc(feePct)));
      out.push('');
      if (price <= 0) {
        out.push('Enter a positive home price.');
        return out.join('\n');
      }
      const base = price * (1 - dp / 100);
      const feeAmt = exempt ? 0 : base * feePct / 100;
      const loan = base + feeAmt;
      const n = term * 12;
      const pi = pmtOf(loan, rate, n);
      const sim = amortize(loan, rate, n, 0);
      const total = pi + tax / 12 + ins / 12;
      out.push('LOAN STRUCTURE');
      out.push(row('Base loan', m(base)));
      out.push(row('Funding fee', m(feeAmt) + (feeAmt > 0 ? ' financed' : '')));
      out.push(row('Total loan', m(loan)));
      out.push(row('LTV including fee', pc(safeDiv(loan, price, 0) * 100)));
      out.push('');
      out.push('MONTHLY');
      out.push(row('Principal and interest', m(pi)));
      out.push(row('Property tax', m(tax / 12)));
      out.push(row('Insurance', m(ins / 12)));
      out.push(row('Total monthly', m(total)));
      out.push(row('No monthly mortgage insurance', 'VA loans do not carry PMI'));
      out.push('');
      out.push('LIFETIME');
      out.push(row('Total interest', m(sim.interest)));
      out.push(row('Total of payments', m(pi * n)));
      out.push(row('Cost of the funding fee over term', m(exempt ? 0 : pmtOf(feeAmt, rate, n) * n - feeAmt)));
      out.push('');
      out.push('Zero down means the whole ' + m(loan) + ' is financed; each 5% down would cut the payment by about ' + m(pi - pmtOf(price * 0.95 + (exempt ? 0 : price * 0.95 * feePct / 100), rate, n)) + '.');
      out.push('The fee is 2.15% on first use with zero down, 3.3% on later use, and 1.25-1.4% with 10% down.');
      out.push('VA requires a Certificate of Eligibility; the lender orders it during underwriting.');
      return out.join('\n');
    }
  });

  /* ================= OTHER FINANCIAL CALCULATORS ================= */

  add({
    id: 'alimony-calculator',
    name: 'Alimony Calculator',
    group: 'Other Financial Calculators',
    desc: 'Estimate spousal support from both incomes and the length of the marriage, with a payment range and duration.',
    fields: [
      { k: 'pay', l: 'Higher earner monthly income', t: 'number', v: '8000' },
      { k: 'rec', l: 'Other spouse monthly income', t: 'number', v: '3000' },
      { k: 'years', l: 'Length of marriage (years)', t: 'number', v: '10' },
      { k: 'model', l: 'Estimate model', t: 'select', v: '30% - 20%', o: ['30% - 20%', 'income equalisation', 'flat 25%'] },
      { k: 'kids', l: 'Children (support handled separately)', t: 'number', v: '0' }
    ],
    run(v) {
      const pay = Math.max(0, num(v.pay, 0));
      const rec = Math.max(0, num(v.rec, 0));
      const years = clamp(num(v.years, 1), 0, 50);
      const kids = clamp(Math.round(num(v.kids, 0)), 0, 10);
      const out = [];
      out.push('SPOUSAL SUPPORT ESTIMATE');
      out.push(hr());
      out.push(row('Higher earner income', m(pay) + ' per month'));
      out.push(row('Other spouse income', m(rec) + ' per month'));
      out.push(row('Marriage length', years + ' years'));
      out.push(row('Model', v.model));
      out.push('');
      if (pay <= 0) {
        out.push('Enter the higher earner\'s income to estimate support.');
        return out.join('\n');
      }
      let base;
      if (v.model === 'income equalisation') {
        base = Math.max(0, (pay - rec) / 2);
      } else if (v.model === 'flat 25%') {
        base = Math.max(0, pay * 0.25 - rec * 0.1);
      } else {
        base = Math.max(0, pay * 0.30 - rec * 0.20);
      }
      const low = base * 0.85, high = base * 1.15;
      let dLow, dHigh;
      if (years < 5) { dLow = years * 0.2; dHigh = years * 0.3; }
      else if (years <= 10) { dLow = years * 0.3; dHigh = years * 0.4; }
      else if (years <= 20) { dLow = years * 0.4; dHigh = years * 0.5; }
      else { dLow = years * 0.5; dHigh = Math.min(years, 30); }
      dLow = Math.max(0, dLow); dHigh = Math.max(dLow, dHigh);
      out.push('ESTIMATED MONTHLY SUPPORT');
      out.push(row('Central estimate', m(base)));
      out.push(row('Range', m(low) + ' to ' + m(high)));
      out.push(row('As % of payer income', pc(safeDiv(base, pay, 0) * 100)));
      out.push(row('Combined income left with payer', m(Math.max(0, pay - base))));
      out.push(row('Combined income left with recipient', m(rec + base)));
      out.push('');
      out.push('DURATION GUIDE');
      out.push(row('Shortest likely term', dLow.toFixed(1) + ' years'));
      out.push(row('Longest likely term', dHigh.toFixed(1) + ' years'));
      out.push(row('Duration as share of marriage', pc(safeDiv(dLow, years, 0) * 100, 0) + ' to ' + pc(safeDiv(dHigh, years, 0) * 100, 0)));
      out.push(row('Total paid at central estimate', m(base * 12 * dLow) + ' to ' + m(base * 12 * dHigh)));
      out.push('');
      out.push('INCOME EQUALISATION CHECK');
      const eq = Math.max(0, (pay + rec) / 2 - rec);
      out.push(row('Payment that equalises incomes', m(eq)));
      out.push(row('Difference from central estimate', m(base - eq)));
      out.push('');
      if (kids > 0) out.push('Child support for ' + kids + ' child(ren) is calculated separately and usually takes priority over spousal support.');
      out.push('Spousal support is not tax-deductible for the payer on US federal returns for agreements after 2018.');
      out.push('Courts weigh need, ability to pay, standard of living and health; treat this as a negotiation starting point.');
      return out.join('\n');
    }
  });

  add({
    id: 'amazon-fba-calculator',
    name: 'Amazon FBA Calculator',
    group: 'Other Financial Calculators',
    desc: 'Work out Amazon FBA profit per unit after referral fees, fulfilment, storage, ads and product cost.',
    fields: [
      { k: 'price', l: 'Selling price', t: 'number', v: '29.99' },
      { k: 'referral', l: 'Referral fee (%)', t: 'number', v: '15' },
      { k: 'fba', l: 'FBA fulfilment fee per unit', t: 'number', v: '4.75' },
      { k: 'cogs', l: 'Product cost per unit', t: 'number', v: '6' },
      { k: 'inbound', l: 'Inbound shipping per unit', t: 'number', v: '0.75' },
      { k: 'storage', l: 'Storage per unit per month', t: 'number', v: '0.30' },
      { k: 'ads', l: 'Advertising cost per unit', t: 'number', v: '2' },
      { k: 'units', l: 'Units sold per month', t: 'number', v: '300' },
      { k: 'fixed', l: 'Fixed monthly costs (subscription)', t: 'number', v: '39.99' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const refPct = clamp(num(v.referral, 15), 0, 45);
      const fba = Math.max(0, num(v.fba, 0));
      const cogs = Math.max(0, num(v.cogs, 0));
      const inbound = Math.max(0, num(v.inbound, 0));
      const storage = Math.max(0, num(v.storage, 0));
      const ads = Math.max(0, num(v.ads, 0));
      const units = Math.max(0, Math.round(num(v.units, 0)));
      const fixed = Math.max(0, num(v.fixed, 0));
      const out = [];
      out.push('AMAZON FBA PROFIT');
      out.push(hr());
      out.push(row('Selling price', m(price)));
      out.push(row('Referral fee', pc(refPct)));
      out.push(row('FBA fulfilment fee', m(fba)));
      out.push(row('Product + inbound cost', m(cogs + inbound)));
      out.push(row('Ads + storage per unit', m(ads + storage)));
      out.push('');
      if (price <= 0) {
        out.push('Enter a positive selling price to compute profit.');
        return out.join('\n');
      }
      const ref = price * refPct / 100;
      const fees = ref + fba + ads + storage;
      const cost = cogs + inbound;
      const net = price - fees - cost;
      const margin = safeDiv(net, price, 0) * 100;
      out.push('PER UNIT');
      out.push(row('Referral fee', '-' + m(ref)));
      out.push(row('FBA fulfilment fee', '-' + m(fba)));
      out.push(row('Advertising', '-' + m(ads)));
      out.push(row('Storage', '-' + m(storage)));
      out.push(row('Product and inbound', '-' + m(cost)));
      out.push(row('Net profit per unit', m(net)));
      out.push(row('Margin', pc(margin)));
      out.push(row('Return on product cost', pc(safeDiv(net, Math.max(0.01, cost), 0) * 100)));
      out.push(row('Amazon fees as % of price', pc(safeDiv(ref + fba, price, 0) * 100)));
      out.push('');
      out.push('MONTHLY AT ' + units + ' UNITS');
      out.push(row('Revenue', m(price * units)));
      out.push(row('Variable costs', m((fees + cost) * units)));
      out.push(row('Fixed costs', m(fixed)));
      out.push(row('Net profit', m(net * units - fixed)));
      out.push(row('Profit per unit after fixed costs', m(safeDiv(net * units - fixed, Math.max(1, units), 0))));
      out.push('');
      const beUnits = net > 0 ? Math.ceil(fixed / net) : 0;
      out.push('BREAK-EVEN');
      out.push(row('Units to cover fixed costs', net > 0 ? beUnits : 'not reachable at this price'));
      out.push(row('Break-even selling price', m(safeDiv(cost + fba + ads + storage, 1 - refPct / 100, 0))));
      out.push(row('Price for a 20% margin', m(safeDiv(cost + fba + ads + storage, 0.8 - refPct / 100, 0))));
      out.push('');
      out.push(net > 0 ? 'At a ' + pc(margin) + ' margin this SKU has room for returns and price cuts.' : 'This SKU loses money at the current price; raise the price, cut COGS, or reduce ad spend.');
      return out.join('\n');
    }
  });

  add({
    id: 'certificate-of-deposit-calculator',
    name: 'Certificate of Deposit Calculator',
    group: 'Other Financial Calculators',
    desc: 'Project CD maturity value and interest with a chosen compounding frequency, early-withdrawal penalty and tax.',
    fields: [
      { k: 'principal', l: 'Deposit amount', t: 'number', v: '10000' },
      { k: 'apy', l: 'Stated annual rate (%)', t: 'number', v: '4.75' },
      { k: 'months', l: 'Term (months)', t: 'number', v: '24' },
      { k: 'comp', l: 'Compounding', t: 'select', v: 'monthly', o: ['monthly', 'quarterly', 'annually'] },
      { k: 'tax', l: 'Marginal tax rate (%)', t: 'number', v: '22' },
      { k: 'penalty', l: 'Early withdrawal penalty (months of interest)', t: 'number', v: '3' },
      { k: 'early', l: 'Withdraw early?', t: 'select', v: 'no', o: ['no', 'yes'] }
    ],
    run(v) {
      const principal = Math.max(0, num(v.principal, 0));
      const rate = clamp(num(v.apy, 0), 0, 30);
      const months = clamp(Math.round(num(v.months, 12)), 1, 120);
      const per = v.comp === 'annually' ? 1 : v.comp === 'quarterly' ? 4 : 12;
      const tax = clamp(num(v.tax, 0), 0, 60);
      const penaltyMonths = clamp(num(v.penalty, 3), 0, 24);
      const early = v.early === 'yes';
      const out = [];
      out.push('CERTIFICATE OF DEPOSIT');
      out.push(hr());
      out.push(row('Deposit', m(principal)));
      out.push(row('Stated rate / compounding', pc(rate) + ' / ' + v.comp));
      out.push(row('Term', months + ' months (' + yrs(months) + ')'));
      out.push(row('Marginal tax rate', pc(tax)));
      out.push('');
      if (principal <= 0) {
        out.push('Enter a positive deposit amount.');
        return out.join('\n');
      }
      const periods = months / 12 * per;
      const maturity = principal * Math.pow(1 + rate / 100 / per, periods);
      const interest = maturity - principal;
      const eff = (Math.pow(1 + rate / 100 / per, per) - 1) * 100;
      const taxAmt = interest * tax / 100;
      const penalty = principal * (rate / 100) / 12 * penaltyMonths;
      const netInterest = Math.max(0, interest - (early ? penalty : 0));
      out.push('RESULT');
      out.push(row('Maturity value', m(maturity)));
      out.push(row('Interest earned', m(interest)));
      out.push(row('Effective annual yield', pc(eff)));
      out.push(row('Tax on interest', '-' + m(taxAmt)));
      out.push(row('After-tax interest', m(interest - taxAmt)));
      out.push(row('After-tax maturity value', m(maturity - taxAmt)));
      out.push(row('After-tax return', pc(safeDiv(interest - taxAmt, principal, 0) * 100) + ' over ' + yrs(months)));
      out.push('');
      out.push('EARLY WITHDRAWAL');
      out.push(row('Penalty (' + penaltyMonths + ' months of interest)', m(penalty)));
      out.push(row('Interest after penalty', m(netInterest)));
      out.push(row('Tax on that interest', '-' + m(netInterest * tax / 100)));
      out.push(row('Net back if withdrawn early', m(principal + netInterest - netInterest * tax / 100)));
      out.push(row('Cost of breaking the CD', m(penalty)));
      out.push(early ? 'You chose the early-withdrawal case: the penalty applies on top of the tax.' : 'Choose "yes" above to model an early withdrawal.');
      out.push('');
      out.push('COMPARISON');
      out.push(row('Simple interest (no compounding)', m(principal * (1 + rate / 100 * months / 12))));
      out.push(row('Extra from compounding', m(maturity - principal * (1 + rate / 100 * months / 12))));
      out.push(row('Interest per month', m(interest / months)));
      out.push('');
      out.push('A CD locks the rate but not inflation; ' + pc(rate) + ' less ' + pc(tax) + ' tax leaves about ' + pc(eff * (1 - tax / 100)) + ' real pre-inflation return.');
      return out.join('\n');
    }
  });

  add({
    id: 'child-support-calculator',
    name: 'Child Support Calculator',
    group: 'Other Financial Calculators',
    desc: 'Estimate child support with an income-shares model from both parents incomes, children and overnight parenting time.',
    fields: [
      { k: 'incA', l: 'Parent A monthly income', t: 'number', v: '6500' },
      { k: 'incB', l: 'Parent B monthly income', t: 'number', v: '3500' },
      { k: 'kids', l: 'Number of children', t: 'number', v: '2' },
      { k: 'nights', l: 'Nights per year with Parent B', t: 'number', v: '120' },
      { k: 'medical', l: 'Monthly health insurance for children', t: 'number', v: '220' },
      { k: 'childcare', l: 'Monthly childcare cost', t: 'number', v: '400' }
    ],
    run(v) {
      const a = Math.max(0, num(v.incA, 0));
      const b = Math.max(0, num(v.incB, 0));
      const kids = clamp(Math.round(num(v.kids, 1)), 1, 8);
      const nights = clamp(Math.round(num(v.nights, 0)), 0, 365);
      const med = Math.max(0, num(v.medical, 0));
      const care = Math.max(0, num(v.childcare, 0));
      const combined = a + b;
      const out = [];
      out.push('CHILD SUPPORT ESTIMATE');
      out.push(hr());
      out.push(row('Parent A income', m(a) + ' per month'));
      out.push(row('Parent B income', m(b) + ' per month'));
      out.push(row('Combined income', m(combined)));
      out.push(row('Children', kids));
      out.push(row('Nights with Parent B', nights + ' of 365'));
      out.push('');
      if (combined <= 0) {
        out.push('Enter at least one positive income to estimate support.');
        return out.join('\n');
      }
      const schedule = { 1: 0.17, 2: 0.25, 3: 0.29, 4: 0.31, 5: 0.34, 6: 0.36, 7: 0.38, 8: 0.40 };
      const pct = schedule[kids] || 0.40;
      const basic = combined * pct;
      const addOns = med + care;
      const total = basic + addOns;
      const shareA = a / combined, shareB = b / combined;
      // The parent with less parenting time pays its share of the need, credited for time served directly
      const nightsB = nights / 365;
      const parentBPrimary = nightsB > 0.5;
      const payer = parentBPrimary ? 'Parent A' : 'Parent B';
      const payee = parentBPrimary ? 'Parent B' : 'Parent A';
      const payerShare = parentBPrimary ? shareA : shareB;
      const payerTime = parentBPrimary ? (1 - nightsB) : nightsB;
      const obligation = total * payerShare;
      const credit = obligation * payerTime;
      const transfer = Math.max(0, obligation - credit);
      out.push('');
      out.push('TRANSFER');
      out.push(row('Time with ' + payer + ' (credit basis)', pc(payerTime * 100, 0) + ' of nights'));
      out.push(row(payer + ' share of total need', m(obligation) + ' (' + pc(payerShare * 100) + ')'));
      out.push(row('Credit for direct spending', '-' + m(credit)));
      out.push(row('Estimated payment ' + payer + ' to ' + payee, m(transfer)));
      out.push(row('As % of payer income', pc(safeDiv(transfer, Math.max(1, parentBPrimary ? a : b), 0) * 100)));
      out.push(row('Likely range', m(transfer * 0.85) + ' to ' + m(transfer * 1.15)));
      out.push(row('Annual total', m(transfer * 12)));
      out.push(row('Simple income-shares check', m(Math.abs(total * shareA - total * shareB)) + ' before the parenting-time credit'));
      out.push('');
      out.push('If Parent B has the children ' + nights + ' nights a year (' + pc(nights / 365 * 100, 0) + '), courts may treat that as shared parenting rather than visitation.');
      out.push('');
      out.push('Most US states use an income-shares or percentage-of-income table with add-ons for medical and childcare.');
      out.push('This is an estimate only; state worksheets, self-support reserves and tax filing status change the result.');
      return out.join('\n');
    }
  });

  add({
    id: 'currency-converter',
    name: 'Currency Converter',
    group: 'Other Financial Calculators',
    desc: 'Convert between major currencies using a built-in indicative rate table, or plug in your own rate.',
    fields: [
      { k: 'amount', l: 'Amount', t: 'number', v: '1000' },
      { k: 'from', l: 'From currency', t: 'select', v: 'USD', o: ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'AED', 'SGD', 'ZAR'] },
      { k: 'to', l: 'To currency', t: 'select', v: 'INR', o: ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'AED', 'SGD', 'ZAR'] },
      { k: 'custom', l: 'Custom rate (1 from = ? to; 0 = table)', t: 'number', v: '0' },
      { k: 'fee', l: 'Conversion fee (%)', t: 'number', v: '0' }
    ],
    run(v) {
      const rates = { USD: 1, EUR: 0.92, GBP: 0.79, INR: 83.2, JPY: 151, CAD: 1.36, AUD: 1.52, CHF: 0.88, CNY: 7.24, AED: 3.6725, SGD: 1.34, ZAR: 18.6 };
      const amount = Math.max(0, num(v.amount, 0));
      const from = rates[v.from] ? v.from : 'USD';
      const to = rates[v.to] ? v.to : 'USD';
      const custom = num(v.custom, 0);
      const fee = clamp(num(v.fee, 0), 0, 15);
      const out = [];
      out.push('CURRENCY CONVERSION');
      out.push(hr());
      out.push(row('Amount', m(amount, '', 2) + ' ' + from));
      out.push(row('Target currency', to));
      out.push('');
      if (amount <= 0) {
        out.push('Enter a positive amount to convert.');
        return out.join('\n');
      }
      const market = rates[to] / rates[from];
      const rate = custom > 0 ? custom : market;
      const gross = amount * rate;
      const feeAmt = gross * fee / 100;
      const net = gross - feeAmt;
      out.push('RESULT');
      out.push(row('Rate used', '1 ' + from + ' = ' + rate.toFixed(4) + ' ' + to));
      if (custom > 0) out.push(row('Table rate for comparison', '1 ' + from + ' = ' + market.toFixed(4) + ' ' + to));
      out.push(row('Converted amount', m(gross, '', 2) + ' ' + to));
      if (fee > 0) out.push(row('Fee (' + pc(fee) + ')', '-' + m(feeAmt, '', 2) + ' ' + to));
      if (fee > 0) out.push(row('You receive', m(net, '', 2) + ' ' + to));
      out.push(row('Inverse rate', '1 ' + to + ' = ' + (rate > 0 ? (1 / rate).toFixed(6) : 'not available at a zero rate') + ' ' + from));
      out.push('');
      out.push('COMMON AMOUNTS AT THIS RATE');
      [1, 10, 100, 1000, 10000].forEach((a) => {
        out.push('  ' + String(a).padStart(6) + ' ' + from + ' -> ' + m(a * rate, '', 2) + ' ' + to);
      });
      out.push('');
      out.push('OTHER CURRENCIES FROM ' + from);
      Object.keys(rates).forEach((c) => {
        if (c === from) return;
        const r = rates[c] / rates[from];
        out.push('  ' + c + ': ' + m(amount * r, '', 2) + '  (1 ' + from + ' = ' + r.toFixed(4) + ' ' + c + ')');
      });
      out.push('');
      out.push('The table rates are indicative and fixed inside this calculator; live interbank rates move every second.');
      out.push('Card and transfer providers usually add 1-3% to the mid-market rate.');
      return out.join('\n');
    }
  });

  add({
    id: 'diminished-value-calculator',
    name: 'Diminished Value Calculator',
    group: 'Other Financial Calculators',
    desc: 'Estimate the loss in resale value after a repaired accident using severity, age and mileage adjustments.',
    fields: [
      { k: 'value', l: 'Pre-accident value', t: 'number', v: '25000' },
      { k: 'damage', l: 'Repair cost', t: 'number', v: '6000' },
      { k: 'age', l: 'Vehicle age (years)', t: 'number', v: '3' },
      { k: 'miles', l: 'Odometer (miles)', t: 'number', v: '45000' },
      { k: 'severity', l: 'Damage severity', t: 'select', v: 'moderate', o: ['minor', 'moderate', 'major'] },
      { k: 'structural', l: 'Structural / frame damage?', t: 'select', v: 'no', o: ['no', 'yes'] }
    ],
    run(v) {
      const value = Math.max(0, num(v.value, 0));
      const damage = Math.max(0, num(v.damage, 0));
      const age = clamp(num(v.age, 0), 0, 40);
      const miles = clamp(num(v.miles, 0), 0, 500000);
      const sev = v.severity === 'major' ? 0.15 : v.severity === 'minor' ? 0.04 : 0.09;
      const structural = v.structural === 'yes';
      const out = [];
      out.push('DIMINISHED VALUE ESTIMATE');
      out.push(hr());
      out.push(row('Pre-accident value', m(value)));
      out.push(row('Repair cost', m(damage) + ' (' + pc(safeDiv(damage, Math.max(1, value), 0) * 100) + ' of value)'));
      out.push(row('Age / mileage', age + ' years / ' + grp(String(miles)) + ' miles'));
      out.push(row('Severity', v.severity + (structural ? ', structural' : '')));
      out.push('');
      if (value <= 0) {
        out.push('Enter the pre-accident value to estimate diminished value.');
        return out.join('\n');
      }
      const sevBase = value * sev;
      const ageF = clamp(1 - age * 0.06, 0.35, 1);
      const milF = clamp(1 - miles / 250000, 0.4, 1);
      const structuralF = structural ? 1.35 : 1;
      const raw = sevBase * ageF * milF * structuralF;
      const cap = damage * 0.6;
      const estimate = Math.min(raw, Math.max(cap, value * 0.02));
      const low = estimate * 0.75, high = estimate * 1.25;
      out.push('FACTORS');
      out.push(row('Severity base (' + pc(sev * 100, 0) + ' of value)', m(sevBase)));
      out.push(row('Age factor', ageF.toFixed(2) + 'x'));
      out.push(row('Mileage factor', milF.toFixed(2) + 'x'));
      if (structural) out.push(row('Structural multiplier', structuralF.toFixed(2) + 'x'));
      out.push(row('Repair-cost ceiling (60%)', m(cap)));
      out.push('');
      out.push('ESTIMATED DIMINISHED VALUE');
      out.push(row('Central estimate', m(estimate)));
      out.push(row('Likely range', m(low) + ' to ' + m(high)));
      out.push(row('As % of pre-accident value', pc(safeDiv(estimate, value, 0) * 100)));
      out.push(row('Value after claim', m(value - estimate)));
      out.push('');
      out.push('BY SEVERITY');
      ['minor', 'moderate', 'major'].forEach((s) => {
        const f = s === 'major' ? 0.15 : s === 'minor' ? 0.04 : 0.09;
        const e = Math.min(value * f * ageF * milF, Math.max(damage * 0.6, value * 0.02));
        out.push('  ' + s.padEnd(9) + m(e) + ' (' + pc(safeDiv(e, value, 0) * 100) + ')');
      });
      out.push('');
      out.push('Documentation that supports a claim: pre-accident appraisal, repair invoice, photos, and dealer trade-in quotes before and after.');
      out.push('Insurers often use the 17c formula (10% cap, mileage and damage multipliers), which usually lands lower than this estimate.');
      out.push('Diminished value is generally claimable from the at-fault party, not your own collision coverage.');
      return out.join('\n');
    }
  });

  add({
    id: 'dollar-to-gold-converter',
    name: 'Dollar to Gold Converter',
    group: 'Other Financial Calculators',
    desc: 'Convert dollars into gold weight at a given spot price, with karat purity, premium and unit options.',
    fields: [
      { k: 'usd', l: 'Amount in dollars', t: 'number', v: '1000' },
      { k: 'spot', l: 'Gold price per troy ounce', t: 'number', v: '2650' },
      { k: 'karat', l: 'Karat', t: 'select', v: '24', o: ['24', '22', '18', '14', '10'] },
      { k: 'premium', l: 'Dealer premium (%)', t: 'number', v: '3' },
      { k: 'unit', l: 'Show weight in', t: 'select', v: 'grams', o: ['grams', 'ounces', 'tola'] }
    ],
    run(v) {
      const usd = Math.max(0, num(v.usd, 0));
      const spot = Math.max(1, num(v.spot, 1));
      const karat = clamp(num(v.karat, 24), 1, 24);
      const premium = clamp(num(v.premium, 0), 0, 50);
      const purity = karat / 24;
      const out = [];
      out.push('DOLLARS TO GOLD');
      out.push(hr());
      out.push(row('Amount', m(usd)));
      out.push(row('Spot price per troy ounce', m(spot)));
      out.push(row('Karat', karat + 'K (' + pc(purity * 100, 1) + ' pure)'));
      out.push(row('Dealer premium', pc(premium)));
      out.push('');
      if (usd <= 0) {
        out.push('Enter a positive dollar amount to convert.');
        return out.join('\n');
      }
      const pricePerOz = spot * (1 + premium / 100);
      const pureOz = usd / pricePerOz;
      const itemOz = pureOz / purity;
      const grams = itemOz * 31.1035;
      const tola = grams / 11.6638;
      out.push('YOU CAN BUY');
      out.push(row('Effective price per ounce', m(pricePerOz)));
      out.push(row('Fine gold content', pureOz.toFixed(4) + ' troy oz (' + (pureOz * 31.1035).toFixed(2) + ' g)'));
      out.push(row('Item weight at ' + karat + 'K', itemOz.toFixed(4) + ' troy oz (' + grams.toFixed(2) + ' g)'));
      out.push(row('In tola', tola.toFixed(3) + ' tola'));
      out.push(row('Price per gram of item', m(usd / Math.max(0.0001, grams))));
      out.push(row('Price per gram of fine gold', m(usd / Math.max(0.0001, pureOz * 31.1035))));
      out.push('');
      out.push('SHOWING THE REQUESTED UNIT');
      if (v.unit === 'ounces') out.push('Weight: ' + itemOz.toFixed(4) + ' troy ounces (' + pureOz.toFixed(4) + ' oz fine)');
      else if (v.unit === 'tola') out.push('Weight: ' + tola.toFixed(3) + ' tola (' + grams.toFixed(2) + ' g)');
      else out.push('Weight: ' + grams.toFixed(2) + ' grams (' + itemOz.toFixed(4) + ' oz)');
      out.push('');
      out.push('BUYING POWER CHECK');
      [0.1, 0.25, 0.5, 1, 2].forEach((oz) => {
        out.push('  ' + String(oz).padStart(4) + ' oz: ' + m(oz * pricePerOz) + '  (' + (oz * 31.1035).toFixed(2) + ' g)');
      });
      out.push('');
      out.push('Premiums over spot run 2-8% for coins and 8-20% for small bars; selling back usually happens below spot.');
      out.push('Karat weights include alloy, so 18K jewellery holds only 75% gold by weight.');
      return out.join('\n');
    }
  });

  add({
    id: 'ebay-fee-calculator',
    name: 'eBay Fee Calculator',
    group: 'Other Financial Calculators',
    desc: 'Break down eBay final value fees, fixed order fees and promoted listings to show the net payout and profit per sale.',
    fields: [
      { k: 'price', l: 'Sale price', t: 'number', v: '120' },
      { k: 'shipchg', l: 'Shipping charged to buyer', t: 'number', v: '10' },
      { k: 'fvf', l: 'Final value fee (%)', t: 'number', v: '13.25' },
      { k: 'fixed', l: 'Fixed order fee', t: 'number', v: '0.30' },
      { k: 'promoted', l: 'Promoted listing rate (%)', t: 'number', v: '0' },
      { k: 'store', l: 'Store subscription per sale', t: 'number', v: '0' },
      { k: 'cost', l: 'Item cost', t: 'number', v: '45' },
      { k: 'shipcost', l: 'Your shipping label cost', t: 'number', v: '9' },
      { k: 'qty', l: 'Units sold', t: 'number', v: '10' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const ship = Math.max(0, num(v.shipchg, 0));
      const fvf = clamp(num(v.fvf, 13.25), 0, 30);
      const fixed = Math.max(0, num(v.fixed, 0));
      const promo = clamp(num(v.promoted, 0), 0, 20);
      const store = Math.max(0, num(v.store, 0));
      const cost = Math.max(0, num(v.cost, 0));
      const shipCost = Math.max(0, num(v.shipcost, 0));
      const qty = clamp(Math.round(num(v.qty, 1)), 1, 10000);
      const out = [];
      out.push('EBAY FEE AND PROFIT');
      out.push(hr());
      out.push(row('Sale price', m(price)));
      out.push(row('Shipping charged', m(ship)));
      out.push(row('Final value fee', pc(fvf)));
      out.push('');
      if (price <= 0) {
        out.push('Enter a positive sale price to compute fees.');
        return out.join('\n');
      }
      const gross = price + ship;
      const fvfAmt = gross * fvf / 100;
      const promoAmt = gross * promo / 100;
      const fees = fvfAmt + fixed + promoAmt + store;
      const payout = gross - fees;
      const net = payout - cost - shipCost;
      const margin = safeDiv(net, price, 0) * 100;
      out.push('FEES PER SALE');
      out.push(row('Final value fee (' + pc(fvf) + ' of ' + m(gross) + ')', '-' + m(fvfAmt)));
      out.push(row('Fixed order fee', '-' + m(fixed)));
      if (promo > 0) out.push(row('Promoted listing (' + pc(promo) + ')', '-' + m(promoAmt)));
      if (store > 0) out.push(row('Store allocation', '-' + m(store)));
      out.push(row('Total eBay fees', '-' + m(fees)));
      out.push(row('Fees as % of sale price', pc(safeDiv(fees, price, 0) * 100)));
      out.push('');
      out.push('PAYOUT');
      out.push(row('Buyer pays', m(gross)));
      out.push(row('eBay payout', m(payout)));
      out.push(row('Less item cost', '-' + m(cost)));
      out.push(row('Less shipping label', '-' + m(shipCost)));
      out.push(row('Net profit per sale', m(net)));
      out.push(row('Margin on sale price', pc(margin)));
      out.push(row('Return on item cost', pc(safeDiv(net, Math.max(0.01, cost), 0) * 100)));
      out.push('');
      out.push('AT ' + grp(String(qty)) + ' SALES');
      out.push(row('Revenue', m(gross * qty)));
      out.push(row('Fees', m(fees * qty)));
      out.push(row('Profit', m(net * qty)));
      out.push('');
      const be = safeDiv(cost + shipCost + fixed + store, 1 - (fvf + promo) / 100, 0);
      out.push('BREAK-EVEN SALE PRICE: ' + m(Math.max(0, be - ship)) + ' plus shipping');
      out.push('A 1 point fee increase would cost ' + m(gross * 0.01) + ' per sale (' + m(gross * 0.01 * qty) + ' across ' + grp(String(qty)) + ' sales).');
      out.push('Fees above assume the category rate you entered; media, motors and high-value items differ.');
      return out.join('\n');
    }
  });

  add({
    id: 'emergency-fund-calculator',
    name: 'Emergency Fund Calculator',
    group: 'Other Financial Calculators',
    desc: 'Size an emergency fund from essential monthly costs and see how long it takes to build at your savings rate.',
    fields: [
      { k: 'expenses', l: 'Essential monthly expenses', t: 'number', v: '3500' },
      { k: 'months', l: 'Months of cover target', t: 'number', v: '6' },
      { k: 'current', l: 'Current emergency savings', t: 'number', v: '5000' },
      { k: 'save', l: 'Monthly amount you can save', t: 'number', v: '800' },
      { k: 'ret', l: 'Savings account return (%)', t: 'number', v: '4' }
    ],
    run(v) {
      const exp = Math.max(0, num(v.expenses, 0));
      const months = clamp(num(v.months, 6), 1, 36);
      const current = Math.max(0, num(v.current, 0));
      const save = Math.max(0, num(v.save, 0));
      const rate = clamp(num(v.ret, 0), 0, 20);
      const out = [];
      out.push('EMERGENCY FUND PLAN');
      out.push(hr());
      out.push(row('Essential monthly expenses', m(exp)));
      out.push(row('Target cover', months + ' months'));
      out.push(row('Current savings', m(current)));
      out.push(row('Monthly saving', m(save)));
      out.push(row('Account return', pc(rate)));
      out.push('');
      if (exp <= 0) {
        out.push('Enter your essential monthly expenses to size the fund.');
        return out.join('\n');
      }
      const target = exp * months;
      const gap = Math.max(0, target - current);
      out.push('TARGET');
      out.push(row('Fund target', m(target)));
      out.push(row('Current cover', (safeDiv(current, exp, 0)).toFixed(1) + ' months (' + pc(safeDiv(current, target, 0) * 100) + ' of goal)'));
      out.push(row('Still to save', m(gap)));
      out.push('');
      let bal = current, mth = 0;
      const r = rate / 1200;
      while (bal < target && mth < 600) {
        bal = bal * (1 + r) + save;
        mth++;
        if (save === 0 && r === 0) break;
      }
      if (gap <= 0) {
        out.push('Goal already met: you hold ' + m(current) + ' against a ' + m(target) + ' target.');
      } else if (save <= 0) {
        out.push('No monthly saving entered, so the gap of ' + m(gap) + ' will not close on its own.');
      } else {
        out.push(row('Months to reach the goal', mth + ' (' + yrs(mth) + ')'));
        out.push(row('Interest earned while building', m(Math.max(0, bal - current - save * mth))));
        out.push(row('Saved by then', m(current + save * mth)));
      }
      out.push('');
      out.push('COVER LEVELS');
      [3, 6, 9, 12].forEach((mo) => {
        const t = exp * mo;
        out.push('  ' + String(mo).padStart(2) + ' months: ' + m(t).padStart(12) + (current >= t ? '  (funded)' : '  (needs ' + m(t - current) + ')'));
      });
      out.push('');
      out.push('A realistic first milestone is ' + m(exp * 3) + ' (3 months), then build to ' + m(exp * 6) + '.');
      out.push('Keep the fund in a liquid high-yield account, not in stocks you might have to sell at a loss.');
      return out.join('\n');
    }
  });

  add({
    id: 'employee-cost-calculator',
    name: 'Employee Cost Calculator',
    group: 'Other Financial Calculators',
    desc: 'Total the true annual cost of an employee including payroll taxes, benefits, bonus, overhead and training.',
    fields: [
      { k: 'salary', l: 'Base salary', t: 'number', v: '75000' },
      { k: 'bonus', l: 'Bonus (% of salary)', t: 'number', v: '8' },
      { k: 'payroll', l: 'Employer payroll tax (%)', t: 'number', v: '7.65' },
      { k: 'benefits', l: 'Benefits (% of salary)', t: 'number', v: '22' },
      { k: 'overhead', l: 'Overhead per employee per year', t: 'number', v: '6000' },
      { k: 'training', l: 'Training and tools per year', t: 'number', v: '1500' },
      { k: 'headcount', l: 'Number of employees', t: 'number', v: '1' },
      { k: 'hours', l: 'Paid hours per year', t: 'number', v: '2080' }
    ],
    run(v) {
      const salary = Math.max(0, num(v.salary, 0));
      const bonusPct = clamp(num(v.bonus, 0), 0, 100);
      const payrollPct = clamp(num(v.payroll, 7.65), 0, 30);
      const benPct = clamp(num(v.benefits, 0), 0, 100);
      const overhead = Math.max(0, num(v.overhead, 0));
      const training = Math.max(0, num(v.training, 0));
      const heads = clamp(Math.round(num(v.headcount, 1)), 1, 10000);
      const hours = clamp(num(v.hours, 2080), 100, 3000);
      const out = [];
      out.push('TRUE COST OF AN EMPLOYEE');
      out.push(hr());
      out.push(row('Base salary', m(salary)));
      out.push(row('Bonus', pc(bonusPct)));
      out.push(row('Employer payroll tax', pc(payrollPct)));
      out.push(row('Benefits', pc(benPct)));
      out.push('');
      if (salary <= 0) {
        out.push('Enter a positive salary to estimate the employer cost.');
        return out.join('\n');
      }
      const bonus = salary * bonusPct / 100;
      const payroll = (salary + bonus) * payrollPct / 100;
      const benefits = salary * benPct / 100;
      const total = salary + bonus + payroll + benefits + overhead + training;
      const burden = total - salary;
      out.push('COST BREAKDOWN');
      out.push(row('Salary', m(salary)));
      out.push(row('Bonus', m(bonus)));
      out.push(row('Payroll taxes', m(payroll)));
      out.push(row('Benefits', m(benefits)));
      out.push(row('Overhead', m(overhead)));
      out.push(row('Training and tools', m(training)));
      out.push(row('TOTAL PER YEAR', m(total)));
      out.push(row('Per month', m(total / 12)));
      out.push(row('Per paid hour', m(total / hours)));
      out.push('');
      out.push('BURDEN');
      out.push(row('Cost above salary', m(burden)));
      out.push(row('Burden rate', pc(safeDiv(burden, salary, 0) * 100)));
      out.push(row('Cost per $1 of salary', m(total / salary)));
      out.push('');
      out.push('FOR ' + grp(String(heads)) + ' EMPLOYEE(S)');
      out.push(row('Annual total', m(total * heads)));
      out.push(row('Monthly total', m(total * heads / 12)));
      out.push(row('Salary-only total', m(salary * heads)));
      out.push('');
      out.push('A loaded cost of ' + m(total) + ' means the role must generate about ' + m(total * 3) + ' in revenue to justify a 3x salary multiple.');
      out.push('Contractor rates usually run 1.3-2x the salary to cover the benefits and taxes you would otherwise pay.');
      return out.join('\n');
    }
  });

  add({
    id: 'etsy-fee-calculator',
    name: 'Etsy Fee Calculator',
    group: 'Other Financial Calculators',
    desc: 'Total Etsy listing, transaction, payment and offsite ad fees to reveal the real profit on a handmade sale.',
    fields: [
      { k: 'price', l: 'Listing price', t: 'number', v: '45' },
      { k: 'shipchg', l: 'Shipping charged', t: 'number', v: '6' },
      { k: 'trans', l: 'Transaction fee (%)', t: 'number', v: '6.5' },
      { k: 'paypct', l: 'Payment processing (%)', t: 'number', v: '3' },
      { k: 'payfix', l: 'Payment fixed fee', t: 'number', v: '0.25' },
      { k: 'listing', l: 'Listing fee', t: 'number', v: '0.20' },
      { k: 'offsite', l: 'Offsite ads rate (%)', t: 'number', v: '0' },
      { k: 'materials', l: 'Materials and labour cost', t: 'number', v: '14' },
      { k: 'shipcost', l: 'Your postage cost', t: 'number', v: '5' },
      { k: 'qty', l: 'Units sold', t: 'number', v: '20' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const ship = Math.max(0, num(v.shipchg, 0));
      const trans = clamp(num(v.trans, 6.5), 0, 20);
      const payPct = clamp(num(v.paypct, 3), 0, 10);
      const payFix = Math.max(0, num(v.payfix, 0));
      const listing = Math.max(0, num(v.listing, 0));
      const offsite = clamp(num(v.offsite, 0), 0, 20);
      const materials = Math.max(0, num(v.materials, 0));
      const shipCost = Math.max(0, num(v.shipcost, 0));
      const qty = clamp(Math.round(num(v.qty, 1)), 1, 10000);
      const total = price + ship;
      const out = [];
      out.push('ETSY FEE AND PROFIT');
      out.push(hr());
      out.push(row('Listing price', m(price)));
      out.push(row('Shipping charged', m(ship)));
      out.push(row('Buyer pays', m(total)));
      out.push('');
      if (price <= 0) {
        out.push('Enter a positive listing price to compute fees.');
        return out.join('\n');
      }
      const transFee = total * trans / 100;
      const payFee = total * payPct / 100 + payFix;
      const offFee = total * offsite / 100;
      const fees = transFee + payFee + offFee + listing;
      const net = total - fees - materials - shipCost;
      out.push('FEES');
      out.push(row('Transaction fee (' + pc(trans) + ')', '-' + m(transFee)));
      out.push(row('Payment processing (' + pc(payPct) + ' + ' + m(payFix) + ')', '-' + m(payFee)));
      out.push(row('Listing fee', '-' + m(listing)));
      if (offsite > 0) out.push(row('Offsite ads (' + pc(offsite) + ')', '-' + m(offFee)));
      out.push(row('Total fees', '-' + m(fees)));
      out.push(row('Fees as % of buyer total', pc(safeDiv(fees, total, 0) * 100)));
      out.push('');
      out.push('PROFIT');
      out.push(row('Materials and labour', '-' + m(materials)));
      out.push(row('Postage', '-' + m(shipCost)));
      out.push(row('Net profit per sale', m(net)));
      out.push(row('Margin on buyer total', pc(safeDiv(net, total, 0) * 100)));
      out.push(row('Markup on materials', pc(safeDiv(net, Math.max(0.01, materials), 0) * 100)));
      out.push('');
      out.push('AT ' + grp(String(qty)) + ' SALES');
      out.push(row('Revenue', m(total * qty)));
      out.push(row('Fees', m(fees * qty)));
      out.push(row('Profit', m(net * qty)));
      out.push(row('Hourly-equivalent if 1 hour per item', m(net)));
      out.push('');
      const be = safeDiv(materials + shipCost + listing + payFix, 1 - (trans + payPct + offsite) / 100, 0);
      out.push('BREAK-EVEN BUYER TOTAL: ' + m(Math.max(0, be)) + ' (price plus shipping)');
      out.push('Etsy charges transaction fee on shipping too, so free shipping still costs you ' + pc(trans) + '.');
      out.push('Offsite ads at 12-15% can wipe out a thin margin; check which sales are attributed.');
      return out.join('\n');
    }
  });

  add({
    id: 'fixed-deposit-calculator',
    name: 'Fixed Deposit Calculator',
    group: 'Other Financial Calculators',
    desc: 'Compute fixed deposit maturity, interest and post-tax returns with quarterly or monthly compounding.',
    fields: [
      { k: 'principal', l: 'Deposit amount', t: 'number', v: '200000' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '7.1' },
      { k: 'months', l: 'Tenure (months)', t: 'number', v: '24' },
      { k: 'comp', l: 'Compounding', t: 'select', v: 'quarterly', o: ['quarterly', 'monthly', 'annually', 'simple'] },
      { k: 'tax', l: 'Tax slab (%)', t: 'number', v: '20' },
      { k: 'inflation', l: 'Inflation (%)', t: 'number', v: '6' }
    ],
    run(v) {
      const principal = Math.max(0, num(v.principal, 0));
      const rate = clamp(num(v.rate, 0), 0, 25);
      const months = clamp(Math.round(num(v.months, 12)), 1, 120);
      const tax = clamp(num(v.tax, 0), 0, 50);
      const infl = clamp(num(v.inflation, 0), 0, 20);
      const out = [];
      out.push('FIXED DEPOSIT');
      out.push(hr());
      out.push(row('Deposit', mi(principal)));
      out.push(row('Rate', pc(rate) + ' per year'));
      out.push(row('Tenure', months + ' months (' + yrs(months) + ')'));
      out.push(row('Compounding', v.comp));
      out.push('');
      if (principal <= 0) {
        out.push('Enter a positive deposit amount.');
        return out.join('\n');
      }
      const per = v.comp === 'monthly' ? 12 : v.comp === 'quarterly' ? 4 : v.comp === 'annually' ? 1 : 1;
      const n = v.comp === 'simple' ? 0 : months / 12 * per;
      const maturity = v.comp === 'simple' ? principal * (1 + rate / 100 * months / 12) : principal * Math.pow(1 + rate / 100 / per, n);
      const interest = maturity - principal;
      const effYield = v.comp === 'simple' ? rate * months / 12 : (Math.pow(1 + rate / 100 / per, per) - 1) * 100;
      const taxAmt = interest * tax / 100;
      const postTax = maturity - taxAmt;
      const realValue = postTax / Math.pow(1 + infl / 100, months / 12);
      out.push('MATURITY');
      out.push(row('Maturity amount', mi(maturity)));
      out.push(row('Interest earned', mi(interest)));
      out.push(row('Effective annual yield', pc(effYield)));
      out.push(row('TDS / tax on interest', '-' + mi(taxAmt)));
      out.push(row('Post-tax maturity', mi(postTax)));
      out.push(row('Post-tax gain', mi(postTax - principal)));
      out.push(row('Post-tax annual return', pc(safeDiv(postTax - principal, principal, 0) * 100 / (months / 12))));
      out.push(row('Value in today\'s money', mi(realValue) + ' at ' + pc(infl) + ' inflation'));
      const realGain = realValue - principal;
      out.push(row('Real gain after tax and inflation', mi(realGain) + (realGain < 0 ? ' (purchasing power lost)' : '')));
      out.push('');
      out.push('YEAR-WISE (pre-tax)');
      let bal = principal;
      const years = Math.ceil(months / 12);
      for (let y = 1; y <= Math.min(years, 10); y++) {
        const mm = Math.min(12, months - (y - 1) * 12);
        if (mm <= 0) break;
        bal = v.comp === 'simple' ? principal * (1 + rate / 100 * (y * 12) / 12) : principal * Math.pow(1 + rate / 100 / per, mm / 12 * per + (y - 1) * per);
        out.push('  Year ' + y + ': ' + mi(bal) + '  (interest to date ' + mi(bal - principal) + ')');
      }
      out.push('');
      out.push('A bank FD is taxed on interest each year as it accrues, not just at maturity.');
      out.push('Compare the post-tax return with inflation: ' + pc(safeDiv(postTax - principal, principal, 0) * 100 / (months / 12), 2) + ' a year after tax against ' + pc(infl) + ' inflation.');
      return out.join('\n');
    }
  });

  add({
    id: 'fuel-cost-calculator',
    name: 'Fuel Cost Calculator',
    group: 'Other Financial Calculators',
    desc: 'Estimate trip fuel consumption and cost from distance, efficiency, fuel price and passengers.',
    fields: [
      { k: 'distance', l: 'Distance', t: 'number', v: '500' },
      { k: 'unit', l: 'Distance unit', t: 'select', v: 'km', o: ['km', 'miles'] },
      { k: 'eff', l: 'Fuel efficiency (km/L or mpg)', t: 'number', v: '15' },
      { k: 'price', l: 'Fuel price per litre / gallon', t: 'number', v: '105' },
      { k: 'trip', l: 'Round trip?', t: 'select', v: 'yes', o: ['yes', 'no'] },
      { k: 'people', l: 'People sharing', t: 'number', v: '2' }
    ],
    run(v) {
      const dist = Math.max(0, num(v.distance, 0));
      const eff = Math.max(0.1, num(v.eff, 0.1));
      const price = Math.max(0, num(v.price, 0));
      const people = clamp(Math.round(num(v.people, 1)), 1, 60);
      const round = v.trip !== 'no';
      const km = v.unit === 'miles' ? dist * 1.60934 : dist;
      const totalKm = round ? km * 2 : km;
      const out = [];
      out.push('FUEL COST');
      out.push(hr());
      out.push(row('One-way distance', dist + ' ' + v.unit));
      out.push(row('Round trip', round ? 'yes' : 'no'));
      out.push(row('Total distance', totalKm.toFixed(1) + ' km (' + (totalKm / 1.60934).toFixed(1) + ' miles)'));
      out.push(row('Efficiency', eff + ' ' + (v.unit === 'miles' ? 'mpg' : 'km/L')));
      out.push(row('Fuel price', plain(price)));
      out.push('');
      if (dist <= 0) {
        out.push('Enter a positive distance to estimate fuel use.');
        return out.join('\n');
      }
      let fuel;
      let fuelUnit;
      if (v.unit === 'miles') {
        fuel = (round ? dist * 2 : dist) / eff;
        fuelUnit = 'gallons';
      } else {
        fuel = totalKm / eff;
        fuelUnit = 'litres';
      }
      const cost = fuel * price;
      out.push('RESULT');
      out.push(row('Fuel needed', fuel.toFixed(2) + ' ' + fuelUnit));
      out.push(row('Total fuel cost', plain(cost)));
      out.push(row('Cost per ' + v.unit.replace(/s$/, ''), plain(safeDiv(cost, totalKm, 0) * (v.unit === 'miles' ? 1.60934 : 1))));
      out.push(row('Cost per person', plain(safeDiv(cost, people, 0))));
      out.push(row('Cost per 100 km', plain(safeDiv(cost, totalKm, 0) * 100)));
      out.push('');
      out.push('WHAT-IF');
      out.push('  A 10% efficiency gain saves ' + plain(cost * 0.0909));
      out.push('  Fuel 10% cheaper saves ' + plain(cost * 0.10));
      out.push('  Driving 100 km less saves about ' + plain(safeDiv(cost, totalKm, 0) * 100));
      out.push('  At ' + plain(price) + ' per unit, each extra 1000 km costs ' + plain(safeDiv(price, eff, 0) * 1000));
      out.push('');
      out.push('Efficiency falls with load, air conditioning and city driving; add 10-20% for traffic-heavy routes.');
      out.push('Tolls, parking and tyre wear are not included.');
      return out.join('\n');
    }
  });

  add({
    id: 'gift-card-tip-calculator',
    name: 'Gift Card Tip Calculator',
    group: 'Other Financial Calculators',
    desc: 'Check whether a gift card covers the bill, tax and tip, and see the exact shortfall or leftover balance.',
    fields: [
      { k: 'balance', l: 'Gift card balance', t: 'number', v: '100' },
      { k: 'bill', l: 'Bill before tax', t: 'number', v: '85' },
      { k: 'tax', l: 'Tax (%)', t: 'number', v: '8' },
      { k: 'tip', l: 'Tip (%)', t: 'number', v: '18' },
      { k: 'ontax', l: 'Tip applied to', t: 'select', v: 'pre-tax', o: ['pre-tax', 'post-tax'] }
    ],
    run(v) {
      const balance = Math.max(0, num(v.balance, 0));
      const bill = Math.max(0, num(v.bill, 0));
      const tax = clamp(num(v.tax, 0), 0, 30);
      const tipPct = clamp(num(v.tip, 0), 0, 50);
      const onTax = v.ontax === 'post-tax';
      const out = [];
      out.push('GIFT CARD TIP CHECK');
      out.push(hr());
      out.push(row('Gift card balance', m(balance)));
      out.push(row('Bill before tax', m(bill)));
      out.push(row('Tax', pc(tax)));
      out.push(row('Tip', pc(tipPct) + ' on ' + (onTax ? 'post-tax' : 'pre-tax') + ' amount'));
      out.push('');
      if (bill <= 0) {
        out.push('Enter the bill amount to check the gift card.');
        return out.join('\n');
      }
      const taxAmt = bill * tax / 100;
      const tipBase = onTax ? bill + taxAmt : bill;
      const tipAmt = tipBase * tipPct / 100;
      const total = bill + taxAmt + tipAmt;
      const remaining = balance - total;
      out.push('BILL');
      out.push(row('Bill', m(bill)));
      out.push(row('Tax', m(taxAmt)));
      out.push(row('Tip (' + pc(tipPct) + ')', m(tipAmt)));
      out.push(row('Total to charge', m(total)));
      out.push('');
      out.push('GIFT CARD');
      out.push(row('Balance', m(balance)));
      out.push(row('Balance after the meal', m(remaining)));
      out.push(row('Card covers the bill?', remaining >= 0 ? 'yes' : 'no'));
      if (remaining < 0) {
        out.push(row('Shortfall to pay another way', m(-remaining)));
        out.push(row('Tip % the card can cover', pc(safeDiv(balance - bill - taxAmt, tipBase, 0) * 100)));
      } else {
        out.push(row('Leftover on card', m(remaining)));
        out.push(row('Extra tip the card could cover', m(safeDiv(remaining, tipBase, 0) * 100)));
      }
      out.push('');
      out.push('TIP REFERENCE');
      [15, 18, 20, 25].forEach((p) => {
        const t = tipBase * p / 100;
        out.push('  ' + String(p).padStart(2) + '%: tip ' + m(t) + ', total ' + m(bill + taxAmt + t));
      });
      out.push('');
      out.push('Unused gift card balances often expire or carry monthly fees; spend them within the terms.');
      out.push('Many restaurants deduct the tip from the card as a separate authorisation, so keep a second payment method ready.');
      return out.join('\n');
    }
  });

  add({
    id: 'gym-vs-home-workout-cost-calculator',
    name: 'Gym vs Home Workout Cost Calculator',
    group: 'Other Financial Calculators',
    desc: 'Compare gym membership and home equipment over time, with break-even months and cost per workout.',
    fields: [
      { k: 'gym', l: 'Gym monthly fee', t: 'number', v: '45' },
      { k: 'joining', l: 'Joining fee', t: 'number', v: '50' },
      { k: 'annual', l: 'Annual gym fee', t: 'number', v: '60' },
      { k: 'equip', l: 'Home equipment cost', t: 'number', v: '900' },
      { k: 'maint', l: 'Home maintenance per month', t: 'number', v: '15' },
      { k: 'months', l: 'Comparison period (months)', t: 'number', v: '24' },
      { k: 'visits', l: 'Workouts per week', t: 'number', v: '3' },
      { k: 'resale', l: 'Equipment resale value at end', t: 'number', v: '200' }
    ],
    run(v) {
      const gym = Math.max(0, num(v.gym, 0));
      const joining = Math.max(0, num(v.joining, 0));
      const annual = Math.max(0, num(v.annual, 0));
      const equip = Math.max(0, num(v.equip, 0));
      const maint = Math.max(0, num(v.maint, 0));
      const months = clamp(Math.round(num(v.months, 12)), 1, 240);
      const visits = clamp(num(v.visits, 3), 0, 21);
      const resale = clamp(num(v.resale, 0), 0, equip);
      const out = [];
      out.push('GYM VS HOME WORKOUT');
      out.push(hr());
      out.push(row('Comparison period', months + ' months (' + yrs(months) + ')'));
      out.push(row('Gym', m(gym) + '/mo, ' + m(joining) + ' joining, ' + m(annual) + '/yr'));
      out.push(row('Home', m(equip) + ' equipment, ' + m(maint) + '/mo upkeep'));
      out.push(row('Workouts per week', visits));
      out.push('');
      if (gym <= 0 && equip <= 0) {
        out.push('Enter gym fees or home equipment costs to compare.');
        return out.join('\n');
      }
      const yearsF = months / 12;
      const gymCost = joining + gym * months + annual * yearsF;
      const homeCost = equip + maint * months - resale;
      const sessions = visits * 4.345 * months;
      out.push('TOTAL COST');
      out.push(row('Gym total', m(gymCost)));
      out.push(row('Home total (net of resale)', m(homeCost)));
      out.push(row('Difference', m(gymCost - homeCost) + (gymCost > homeCost ? ' cheaper at home' : ' cheaper at the gym')));
      out.push('');
      out.push('PER WORKOUT');
      out.push(row('Sessions in period', Math.round(sessions)));
      out.push(row('Gym cost per session', m(safeDiv(gymCost, sessions, 0))));
      out.push(row('Home cost per session', m(safeDiv(homeCost, sessions, 0))));
      out.push(row('Cheaper per session', safeDiv(gymCost, sessions, 0) > safeDiv(homeCost, sessions, 0) ? 'home' : 'gym'));
      out.push('');
      const monthlyGap = (gym + annual / 12) - maint;
      out.push('BREAK-EVEN');
      if (monthlyGap > 0) {
        const be = Math.max(0, (equip - resale - joining) / monthlyGap);
        out.push(row('Months for home to pay back', be.toFixed(1)));
        out.push(row('Years', (be / 12).toFixed(1)));
        out.push(be <= months ? 'Home equipment pays back inside your comparison period.' : 'The gym stays cheaper for the period you entered.');
      } else {
        out.push('Home upkeep is not cheaper per month than the gym, so equipment never pays back.');
      }
      out.push('');
      out.push('Extras to weigh: gym classes, pool and childcare versus travel time and the motivation home equipment demands.');
      out.push('Used equipment recovers 40-60% of purchase price; the resale figure above is already deducted.');
      return out.join('\n');
    }
  });

  add({
    id: 'invoice-late-fee-calculator',
    name: 'Invoice Late Fee Calculator',
    group: 'Other Financial Calculators',
    desc: 'Apply a late fee and monthly interest to an overdue invoice, with grace period and compounding options.',
    fields: [
      { k: 'amount', l: 'Invoice amount', t: 'number', v: '5000' },
      { k: 'days', l: 'Days overdue', t: 'number', v: '45' },
      { k: 'grace', l: 'Grace period (days)', t: 'number', v: '5' },
      { k: 'monthly', l: 'Late fee (% per month)', t: 'number', v: '1.5' },
      { k: 'flat', l: 'Flat late fee', t: 'number', v: '25' },
      { k: 'compound', l: 'Compounding', t: 'select', v: 'simple', o: ['simple', 'monthly'] }
    ],
    run(v) {
      const amount = Math.max(0, num(v.amount, 0));
      const days = clamp(Math.round(num(v.days, 0)), 0, 3650);
      const grace = clamp(Math.round(num(v.grace, 0)), 0, 90);
      const monthly = clamp(num(v.monthly, 0), 0, 20);
      const flat = Math.max(0, num(v.flat, 0));
      const comp = v.compound === 'monthly';
      const out = [];
      out.push('INVOICE LATE FEE');
      out.push(hr());
      out.push(row('Invoice amount', m(amount)));
      out.push(row('Days overdue', days));
      out.push(row('Grace period', grace + ' days'));
      out.push(row('Late fee', pc(monthly) + ' per month' + (comp ? ', compounded monthly' : ', simple')));
      out.push(row('Flat fee', m(flat)));
      out.push('');
      if (amount <= 0) {
        out.push('Enter the invoice amount to calculate the late fee.');
        return out.join('\n');
      }
      const chargeDays = Math.max(0, days - grace);
      if (chargeDays === 0) {
        out.push('Within the grace period: no late fee applies at ' + days + ' days overdue.');
        out.push('Amount due: ' + m(amount));
        return out.join('\n');
      }
      const months = chargeDays / 30.4375;
      const interest = comp ? amount * (Math.pow(1 + monthly / 100, months) - 1) : amount * (monthly / 100) * months;
      const total = amount + interest + flat;
      out.push('CHARGES');
      out.push(row('Chargeable days', chargeDays + ' (' + months.toFixed(2) + ' months)'));
      out.push(row('Interest / late fee', m(interest)));
      out.push(row('Flat fee', m(flat)));
      out.push(row('Total late charges', m(interest + flat)));
      out.push(row('Total amount due', m(total)));
      out.push(row('Late charges as % of invoice', pc(safeDiv(interest + flat, amount, 0) * 100)));
      out.push('');
      out.push('AT OTHER AGES');
      [15, 30, 60, 90].forEach((d) => {
        const dd = Math.max(0, d - grace);
        const mm = dd / 30.4375;
        const it = comp ? amount * (Math.pow(1 + monthly / 100, mm) - 1) : amount * (monthly / 100) * mm;
        out.push('  ' + String(d).padStart(3) + ' days: interest ' + m(it).padStart(10) + ', total ' + m(amount + it + flat));
      });
      out.push('');
      out.push('Annualised cost of the late fee: ' + pc(monthly * 12) + ' simple, ' + pc((Math.pow(1 + monthly / 100, 12) - 1) * 100) + ' compounded.');
      out.push('Charge no more than your contract or state usury limit allows; many jurisdictions cap monthly late fees at 1-1.5%.');
      out.push('Invoice terms should state the fee rate, when it starts, and how it compounds.');
      return out.join('\n');
    }
  });

  add({
    id: 'late-payment-interest-calculator',
    name: 'Late Payment Interest Calculator',
    group: 'Other Financial Calculators',
    desc: 'Accrue interest on an overdue payment using simple or daily compounding, with a grace period.',
    fields: [
      { k: 'principal', l: 'Overdue amount', t: 'number', v: '12000' },
      { k: 'rate', l: 'Annual interest rate (%)', t: 'number', v: '8' },
      { k: 'days', l: 'Days late', t: 'number', v: '60' },
      { k: 'grace', l: 'Grace period (days)', t: 'number', v: '10' },
      { k: 'mode', l: 'Interest method', t: 'select', v: 'simple', o: ['simple', 'daily compounding'] }
    ],
    run(v) {
      const principal = Math.max(0, num(v.principal, 0));
      const rate = clamp(num(v.rate, 0), 0, 60);
      const days = clamp(Math.round(num(v.days, 0)), 0, 3650);
      const grace = clamp(Math.round(num(v.grace, 0)), 0, 90);
      const comp = v.mode === 'daily compounding';
      const out = [];
      out.push('LATE PAYMENT INTEREST');
      out.push(hr());
      out.push(row('Overdue amount', m(principal)));
      out.push(row('Annual rate', pc(rate)));
      out.push(row('Days late', days));
      out.push(row('Grace period', grace + ' days'));
      out.push(row('Method', v.mode));
      out.push('');
      if (principal <= 0) {
        out.push('Enter the overdue amount to accrue interest.');
        return out.join('\n');
      }
      const chargeDays = Math.max(0, days - grace);
      if (chargeDays === 0) {
        out.push('No interest: the payment is inside the grace period.');
        out.push('Amount due: ' + m(principal));
        return out.join('\n');
      }
      const dailyRate = rate / 100 / 365;
      const interest = comp ? principal * (Math.pow(1 + dailyRate, chargeDays) - 1) : principal * rate / 100 * chargeDays / 365;
      out.push('INTEREST');
      out.push(row('Chargeable days', chargeDays));
      out.push(row('Daily rate', pc(dailyRate * 100, 4)));
      out.push(row('Interest accrued', m(interest)));
      out.push(row('Total due', m(principal + interest)));
      out.push(row('Interest per day', m(interest / chargeDays)));
      out.push(row('Interest as % of principal', pc(safeDiv(interest, principal, 0) * 100)));
      out.push('');
      out.push('METHOD COMPARISON');
      const simple = principal * rate / 100 * chargeDays / 365;
      const monthly = principal * (Math.pow(1 + rate / 100 / 12, chargeDays / 30.4375) - 1);
      out.push('  Simple 365-day: ' + m(simple));
      out.push('  Daily compounding: ' + m(principal * (Math.pow(1 + dailyRate, chargeDays) - 1)));
      out.push('  Monthly compounding: ' + m(monthly));
      out.push('  Difference compounding makes: ' + m(principal * (Math.pow(1 + dailyRate, chargeDays) - 1) - simple));
      out.push('');
      out.push('ACCRUAL SCHEDULE');
      [30, 60, 90, 180, 365].forEach((d) => {
        if (d > days) return;
        const dd = Math.max(0, d - grace);
        const it = comp ? principal * (Math.pow(1 + dailyRate, dd) - 1) : principal * rate / 100 * dd / 365;
        out.push('  Day ' + String(d).padStart(3) + ': interest ' + m(it).padStart(10) + ', total ' + m(principal + it));
      });
      out.push('');
      out.push('Most commercial contracts specify a 360-day year; using 365 gives a slightly lower figure.');
      out.push('Check the contract for the compounding method before invoicing the interest.');
      return out.join('\n');
    }
  });

  add({
    id: 'lemonade-stand-calculator',
    name: 'Lemonade Stand Calculator',
    group: 'Other Financial Calculators',
    desc: 'Teach profit basics with revenue, ingredient costs, fixed costs and labour on a lemonade stand.',
    fields: [
      { k: 'cups', l: 'Cups sold', t: 'number', v: '200' },
      { k: 'price', l: 'Price per cup', t: 'number', v: '2.5' },
      { k: 'cost', l: 'Ingredient cost per cup', t: 'number', v: '0.6' },
      { k: 'fixed', l: 'Fixed costs (stand, signs, ice)', t: 'number', v: '40' },
      { k: 'hours', l: 'Hours worked', t: 'number', v: '6' },
      { k: 'wage', l: 'Value of your time per hour', t: 'number', v: '12' },
      { k: 'waste', l: 'Unsold / spilled cups', t: 'number', v: '15' }
    ],
    run(v) {
      const cups = Math.max(0, Math.round(num(v.cups, 0)));
      const price = Math.max(0, num(v.price, 0));
      const cost = Math.max(0, num(v.cost, 0));
      const fixed = Math.max(0, num(v.fixed, 0));
      const hours = clamp(num(v.hours, 0), 0, 24);
      const wage = Math.max(0, num(v.wage, 0));
      const waste = Math.max(0, Math.round(num(v.waste, 0)));
      const out = [];
      out.push('LEMONADE STAND PROFIT');
      out.push(hr());
      out.push(row('Cups sold', cups));
      out.push(row('Price per cup', m(price)));
      out.push(row('Cost per cup', m(cost)));
      out.push(row('Fixed costs', m(fixed)));
      out.push(row('Hours worked', hours + ' at ' + m(wage) + '/hour'));
      out.push('');
      if (cups <= 0) {
        out.push('Enter a positive number of cups to see the results.');
        return out.join('\n');
      }
      const revenue = cups * price;
      const variable = (cups + waste) * cost;
      const labour = hours * wage;
      const profit = revenue - variable - fixed;
      const profitAfterLabour = profit - labour;
      out.push('MONEY IN AND OUT');
      out.push(row('Revenue', m(revenue)));
      out.push(row('Ingredients (' + (cups + waste) + ' cups made)', '-' + m(variable)));
      out.push(row('Fixed costs', '-' + m(fixed)));
      out.push(row('Cash profit', m(profit)));
      out.push(row('Value of your time', '-' + m(labour)));
      out.push(row('Profit after paying yourself', m(profitAfterLabour)));
      out.push(row('Margin on revenue', pc(safeDiv(profit, revenue, 0) * 100)));
      out.push('');
      const beCups = Math.ceil(fixed / Math.max(0.01, price - cost));
      out.push('BREAK-EVEN');
      out.push(row('Cups to cover costs', beCups));
      out.push(row('Cups to cover costs and your wage', Math.ceil((fixed + labour) / Math.max(0.01, price - cost))));
      out.push(row('Profit per cup', m(price - cost)));
      out.push(row('Profit per hour', m(safeDiv(profitAfterLabour, hours, 0))));
      out.push('');
      out.push('IDEAS');
      out.push('  Raise the price by 25 cents: profit rises by ' + m(cups * 0.25) + '.');
      out.push('  Cut ingredient cost by 10%: profit rises by ' + m(variable * 0.1) + '.');
      out.push('  Sell 20 more cups: profit rises by ' + m(20 * (price - cost)) + '.');
      out.push('');
      out.push(profitAfterLabour > 0 ? 'The stand beats the value of your time, so it is a real business at this scale.' : 'It is a fun project but pays less than your time is worth.');
      out.push('Unsold cups still cost money, so track waste to keep the margin honest.');
      return out.join('\n');
    }
  });

  add({
    id: 'lunch-cost-calculator',
    name: 'Lunch Cost Calculator',
    group: 'Other Financial Calculators',
    desc: 'Compare buying lunch with packing it, including the value of prep time, to show annual savings.',
    fields: [
      { k: 'buy', l: 'Cost of bought lunch', t: 'number', v: '12' },
      { k: 'days', l: 'Work days per month', t: 'number', v: '22' },
      { k: 'home', l: 'Cost of packed lunch', t: 'number', v: '4' },
      { k: 'prep', l: 'Prep minutes per lunch', t: 'number', v: '15' },
      { k: 'rate', l: 'Value of your time per hour', t: 'number', v: '25' },
      { k: 'months', l: 'Months', t: 'number', v: '12' }
    ],
    run(v) {
      const buy = Math.max(0, num(v.buy, 0));
      const days = clamp(Math.round(num(v.days, 22)), 1, 31);
      const home = Math.max(0, num(v.home, 0));
      const prep = clamp(num(v.prep, 0), 0, 240);
      const rate = Math.max(0, num(v.rate, 0));
      const months = clamp(Math.round(num(v.months, 12)), 1, 60);
      const out = [];
      out.push('BOUGHT VS PACKED LUNCH');
      out.push(hr());
      out.push(row('Bought lunch', m(buy)));
      out.push(row('Packed lunch', m(home)));
      out.push(row('Lunches per month', days));
      out.push(row('Prep time per lunch', prep + ' min at ' + m(rate) + '/hour'));
      out.push(row('Period', months + ' months'));
      out.push('');
      if (buy <= 0 && home <= 0) {
        out.push('Enter lunch costs to compare the two habits.');
        return out.join('\n');
      }
      const buyMonth = buy * days;
      const homeMonth = home * days;
      const timeMonth = prep / 60 * rate * days;
      const homeAll = homeMonth + timeMonth;
      const saveMonth = buyMonth - homeAll;
      out.push('PER MONTH');
      out.push(row('Bought', m(buyMonth)));
      out.push(row('Packed (food)', m(homeMonth)));
      out.push(row('Prep time value', m(timeMonth)));
      out.push(row('Packed including time', m(homeAll)));
      out.push(row('Net saving', m(saveMonth)));
      out.push('');
      out.push('OVER ' + months + ' MONTHS');
      out.push(row('Bought total', m(buyMonth * months)));
      out.push(row('Packed total', m(homeMonth * months)));
      out.push(row('Time cost', m(timeMonth * months)));
      out.push(row('Total saving', m(saveMonth * months)));
      out.push(row('Saving as % of bought cost', pc(safeDiv(saveMonth * months, buyMonth * months, 0) * 100)));
      out.push('');
      out.push('Lunches bought per year: ' + days * 12 + ' at ' + m(buy) + ' = ' + m(buy * days * 12) + '.');
      out.push('Investing ' + m(safeDiv(saveMonth * 12, 12, 0)) + ' a month at 7% would grow to about ' + m((() => {
        const pmt = safeDiv(saveMonth * 12, 12, 0);
        const r = 0.07 / 12, n = 120;
        return pmt * ((Math.pow(1 + r, n) - 1) / r);
      })()) + ' in ten years.');
      out.push('Batch cooking cuts prep time to about 5 minutes per lunch and keeps the saving intact.');
      return out.join('\n');
    }
  });

  add({
    id: 'mileage-reimbursement-calculator',
    name: 'Mileage Reimbursement Calculator',
    group: 'Other Financial Calculators',
    desc: 'Reimburse business mileage at the standard IRS rate or a custom rate, plus tolls and parking.',
    fields: [
      { k: 'miles', l: 'Business miles driven', t: 'number', v: '1200' },
      { k: 'rate', l: 'Rate per mile', t: 'select', v: '0.70', o: ['0.70', '0.67', '0.655', '0.625', 'custom'] },
      { k: 'custom', l: 'Custom rate per mile', t: 'number', v: '0.60' },
      { k: 'tolls', l: 'Tolls paid', t: 'number', v: '25' },
      { k: 'parking', l: 'Parking paid', t: 'number', v: '15' },
      { k: 'trips', l: 'Number of trips', t: 'number', v: '12' }
    ],
    run(v) {
      const miles = Math.max(0, num(v.miles, 0));
      const rate = v.rate === 'custom' ? Math.max(0, num(v.custom, 0)) : Math.max(0, num(v.rate, 0.7));
      const tolls = Math.max(0, num(v.tolls, 0));
      const parking = Math.max(0, num(v.parking, 0));
      const trips = clamp(Math.round(num(v.trips, 1)), 1, 1000);
      const out = [];
      out.push('MILEAGE REIMBURSEMENT');
      out.push(hr());
      out.push(row('Business miles', grp(String(Math.round(miles)))));
      out.push(row('Rate per mile', m(rate, '$', 3) + (v.rate === 'custom' ? ' (custom)' : ' (standard)')));
      out.push(row('Trips', trips));
      out.push('');
      if (miles <= 0) {
        out.push('Enter the business miles driven to calculate reimbursement.');
        return out.join('\n');
      }
      const mileage = miles * rate;
      const extras = tolls + parking;
      const total = mileage + extras;
      out.push('REIMBURSEMENT');
      out.push(row('Mileage amount', m(mileage)));
      out.push(row('Tolls', m(tolls)));
      out.push(row('Parking', m(parking)));
      out.push(row('TOTAL', m(total)));
      out.push(row('Average per trip', m(total / trips)));
      out.push(row('Average miles per trip', (miles / trips).toFixed(1)));
      out.push('');
      out.push('RATE CHECK');
      [0.7, 0.67, 0.655, 0.625].forEach((r) => {
        out.push('  ' + m(r, '$', 3) + ' per mile: ' + m(miles * r + extras));
      });
      out.push('  Your chosen rate is ' + m(rate, '$', 3) + ' per mile.');
      out.push('');
      out.push('COST OF OWNING VS THE RATE');
      out.push(row('Fuel at 25 mpg and $3.50/gal', m(miles / 25 * 3.5)));
      out.push(row('Total running cost at $0.35/mile', m(miles * 0.35)));
      out.push(row('Net after running costs', m(total - miles * 0.35)));
      out.push('');
      out.push('Keep a log with date, destination, purpose and odometer readings; the IRS standard rate already covers fuel, depreciation, insurance and repairs.');
      out.push('The 0.70 figure matches the 2025 IRS business rate; confirm the current year before filing.');
      return out.join('\n');
    }
  });

  add({
    id: 'net-worth-calculator',
    name: 'Net Worth Calculator',
    group: 'Other Financial Calculators',
    desc: 'Add up assets and liabilities to get net worth, with liquidity, debt ratio and a composition breakdown.',
    fields: [
      { k: 'cash', l: 'Cash and bank balances', t: 'number', v: '15000' },
      { k: 'invest', l: 'Investments (brokerage, funds)', t: 'number', v: '60000' },
      { k: 'retire', l: 'Retirement accounts', t: 'number', v: '120000' },
      { k: 'home', l: 'Real estate value', t: 'number', v: '350000' },
      { k: 'vehicle', l: 'Vehicles', t: 'number', v: '22000' },
      { k: 'otherA', l: 'Other assets', t: 'number', v: '5000' },
      { k: 'mortgage', l: 'Mortgage balance', t: 'number', v: '240000' },
      { k: 'loans', l: 'Other loans', t: 'number', v: '18000' },
      { k: 'cards', l: 'Credit card balances', t: 'number', v: '4000' },
      { k: 'student', l: 'Student loans', t: 'number', v: '12000' },
      { k: 'otherL', l: 'Other liabilities', t: 'number', v: '0' }
    ],
    run(v) {
      const cash = Math.max(0, num(v.cash, 0));
      const inv = Math.max(0, num(v.invest, 0));
      const ret = Math.max(0, num(v.retire, 0));
      const home = Math.max(0, num(v.home, 0));
      const veh = Math.max(0, num(v.vehicle, 0));
      const otherA = Math.max(0, num(v.otherA, 0));
      const mort = Math.max(0, num(v.mortgage, 0));
      const loans = Math.max(0, num(v.loans, 0));
      const cards = Math.max(0, num(v.cards, 0));
      const student = Math.max(0, num(v.student, 0));
      const otherL = Math.max(0, num(v.otherL, 0));
      const assets = cash + inv + ret + home + veh + otherA;
      const liab = mort + loans + cards + student + otherL;
      const net = assets - liab;
      const out = [];
      out.push('NET WORTH STATEMENT');
      out.push(hr());
      out.push('ASSETS');
      out.push(row('  Cash and bank', m(cash)));
      out.push(row('  Investments', m(inv)));
      out.push(row('  Retirement', m(ret)));
      out.push(row('  Real estate', m(home)));
      out.push(row('  Vehicles', m(veh)));
      out.push(row('  Other', m(otherA)));
      out.push(row('Total assets', m(assets)));
      out.push('');
      out.push('LIABILITIES');
      out.push(row('  Mortgage', m(mort)));
      out.push(row('  Other loans', m(loans)));
      out.push(row('  Credit cards', m(cards)));
      out.push(row('  Student loans', m(student)));
      out.push(row('  Other', m(otherL)));
      out.push(row('Total liabilities', m(liab)));
      out.push('');
      if (assets <= 0 && liab <= 0) {
        out.push('Enter your balances to see net worth.');
        return out.join('\n');
      }
      out.push('NET WORTH');
      out.push(row('Net worth', m(net)));
      out.push(row('Assets minus debts', m(assets) + ' - ' + m(liab)));
      out.push('');
      out.push('RATIOS');
      out.push(row('Debt-to-asset ratio', pc(safeDiv(liab, assets, 0) * 100)));
      out.push(row('Liquid assets / total assets', pc(safeDiv(cash + inv, assets, 0) * 100)));
      out.push(row('Liquid assets / total liabilities', multi(safeDiv(cash + inv, Math.max(1, liab), 0))));
      out.push(row('Real estate share of assets', pc(safeDiv(home, assets, 0) * 100)));
      out.push(row('Retirement share of assets', pc(safeDiv(ret, assets, 0) * 100)));
      out.push(row('Consumer debt (cards + loans)', m(cards + loans)));
      out.push('');
      out.push('ASSET ALLOCATION');
      [['Cash', cash], ['Investments', inv], ['Retirement', ret], ['Real estate', home], ['Vehicles', veh], ['Other', otherA]].forEach((pair) => {
        const share = safeDiv(pair[1], assets, 0) * 100;
        const bar = '#'.repeat(Math.round(share / 5));
        out.push('  ' + pair[0].padEnd(12) + pc(share, 1).padStart(7) + '  ' + bar);
      });
      out.push('');
      out.push(net > 0 ? 'Positive net worth of ' + m(net) + '. Debt is ' + pc(safeDiv(liab, assets, 0) * 100) + ' of what you own.' : 'Negative net worth of ' + m(-net) + ': debts exceed assets. Focus on high-interest balances first.');
      out.push('A common target is liquid savings covering 3-6 months of expenses plus retirement savings of 15% of income.');
      return out.join('\n');
    }
  });

  add({
    id: 'patent-filing-fee-calculator',
    name: 'Patent Filing Fee Calculator',
    group: 'Other Financial Calculators',
    desc: 'Estimate USPTO filing, search and examination fees by entity size, claim count and attorney hours.',
    fields: [
      { k: 'entity', l: 'Entity size', t: 'select', v: 'small', o: ['large', 'small', 'micro'] },
      { k: 'type', l: 'Application type', t: 'select', v: 'non-provisional', o: ['provisional', 'non-provisional'] },
      { k: 'claims', l: 'Total claims', t: 'number', v: '20' },
      { k: 'indep', l: 'Independent claims', t: 'number', v: '3' },
      { k: 'sheets', l: 'Application sheets (pages)', t: 'number', v: '30' },
      { k: 'hours', l: 'Attorney hours', t: 'number', v: '18' },
      { k: 'rate', l: 'Attorney hourly rate', t: 'number', v: '400' }
    ],
    run(v) {
      const mult = v.entity === 'micro' ? 0.2 : v.entity === 'small' ? 0.4 : 1;
      const prov = v.type === 'provisional';
      const claims = clamp(Math.round(num(v.claims, 0)), 0, 200);
      const indep = clamp(Math.round(num(v.indep, 0)), 0, 50);
      const sheets = clamp(Math.round(num(v.sheets, 0)), 1, 1000);
      const hours = clamp(num(v.hours, 0), 0, 500);
      const rate = Math.max(0, num(v.rate, 0));
      const out = [];
      out.push('PATENT FILING COST ESTIMATE');
      out.push(hr());
      out.push(row('Entity size', v.entity + ' (' + pc(mult * 100, 0) + ' of large-entity fees)'));
      out.push(row('Application type', v.type));
      out.push(row('Claims', claims + ' total, ' + indep + ' independent'));
      out.push(row('Sheets', sheets));
      out.push(row('Attorney time', hours + ' hours at ' + m(rate)));
      out.push('');
      const baseLarge = prov ? 325 : 350;
      const base = baseLarge * mult;
      const extraIndep = prov ? 0 : Math.max(0, indep - 3) * 600 * mult;
      const extraClaims = prov ? 0 : Math.max(0, claims - 20) * 120 * mult;
      const sizeFee = sheets > 100 ? 450 * mult : 0;
      const search = prov ? 0 : 770 * mult;
      const exam = prov ? 0 : 880 * mult;
      const uspto = base + extraIndep + extraClaims + sizeFee + search + exam;
      const attorney = hours * rate;
      out.push('USPTO FEES');
      out.push(row('  Basic filing fee', m(base)));
      if (extraIndep > 0) out.push(row('  Independent claims over 3', m(extraIndep)));
      if (extraClaims > 0) out.push(row('  Claims over 20', m(extraClaims)));
      if (sizeFee > 0) out.push(row('  Application size over 100 sheets', m(sizeFee)));
      if (!prov) {
        out.push(row('  Search fee', m(search)));
        out.push(row('  Examination fee', m(exam)));
      }
      out.push(row('Total USPTO fees', m(uspto)));
      out.push('');
      out.push('PROFESSIONAL COSTS');
      out.push(row('Attorney drafting and filing', m(attorney)));
      out.push(row('Drawing / formal figures (estimate)', m(prov ? 150 : 400)));
      out.push('');
      out.push(row('TOTAL TO FILE', m(uspto + attorney + (prov ? 150 : 400))));
      out.push(prov ? 'A provisional application holds a priority date for 12 months; a non-provisional must follow.' : 'Maintenance fees fall due at 3.5, 7.5 and 11.5 years after grant.');
      out.push('Micro-entity status requires income and prior-filing limits; small entity covers most startups and individuals.');
      out.push('Costs rise quickly with claim count: each extra independent claim costs ' + m(600 * mult) + ' at the USPTO.');
      return out.join('\n');
    }
  });

  add({
    id: 'paypal-fee-calculator',
    name: 'PayPal Fee Calculator',
    group: 'Other Financial Calculators',
    desc: 'Work out PayPal fees and net proceeds, or the amount to request so a target lands in your account.',
    fields: [
      { k: 'amount', l: 'Amount', t: 'number', v: '200' },
      { k: 'type', l: 'Payment type', t: 'select', v: 'goods domestic', o: ['goods domestic', 'goods international', 'checkout', 'friends & family'] },
      { k: 'mode', l: 'What the amount means', t: 'select', v: 'amount received', o: ['amount received', 'amount to request', 'target net'] }
    ],
    run(v) {
      const amt = Math.max(0, num(v.amount, 0));
      const rates = {
        'goods domestic': { pct: 3.49, fix: 0.49 },
        'goods international': { pct: 4.99, fix: 0.49 },
        'checkout': { pct: 2.99, fix: 0.49 },
        'friends & family': { pct: 0, fix: 0 }
      };
      const cfg = rates[v.type] || rates['goods domestic'];
      const out = [];
      out.push('PAYPAL FEE CALCULATOR');
      out.push(hr());
      out.push(row('Payment type', v.type));
      out.push(row('Fee structure', pc(cfg.pct) + ' + ' + m(cfg.fix)));
      out.push(row('Amount entered', m(amt)));
      out.push(row('Mode', v.mode));
      out.push('');
      if (amt <= 0) {
        out.push('Enter a positive amount to calculate fees.');
        return out.join('\n');
      }
      const feeOf = (gross) => gross * cfg.pct / 100 + (gross > 0 ? cfg.fix : 0);
      if (v.mode === 'amount received') {
        const fee = feeOf(amt);
        out.push('RESULT');
        out.push(row('Buyer pays', m(amt)));
        out.push(row('PayPal fee', '-' + m(fee)));
        out.push(row('You receive', m(amt - fee)));
        out.push(row('Effective fee rate', pc(safeDiv(fee, amt, 0) * 100)));
        out.push('');
        out.push('To net ' + m(amt) + ' you would need to request ' + m((amt + cfg.fix) / (1 - cfg.pct / 100)) + '.');
      } else {
        const target = amt;
        let gross;
        if (cfg.pct >= 100) gross = target + cfg.fix;
        else gross = (target + cfg.fix) / (1 - cfg.pct / 100);
        const fee = feeOf(gross);
        out.push('RESULT');
        out.push(row('Net you want', m(target)));
        out.push(row('Amount to request', m(gross)));
        out.push(row('PayPal fee', '-' + m(fee)));
        out.push(row('Effective fee rate', pc(safeDiv(fee, gross, 0) * 100)));
        out.push(row('Check: gross - fee', m(gross - fee)));
      }
      out.push('');
      out.push('FEE SCENARIOS');
      [25, 100, 500, 1000, 5000].forEach((a) => {
        const f = feeOf(a);
        out.push('  ' + m(a).padStart(10) + ' -> fee ' + m(f).padStart(9) + ', net ' + m(a - f).padStart(10) + ' (' + pc(safeDiv(f, a, 0) * 100) + ')');
      });
      out.push('');
      out.push('Micro-payments suffer most from the fixed fee: at ' + m(5) + ' the effective rate is ' + pc(safeDiv(feeOf(5), 5, 0) * 100) + '.');
      out.push('Friends and family transfers are free for domestic senders but offer no buyer protection.');
      return out.join('\n');
    }
  });

  add({
    id: 'per-diem-calculator',
    name: 'Per Diem Calculator',
    group: 'Other Financial Calculators',
    desc: 'Total travel per diem for lodging, meals and incidentals with the 75% first and last day rule.',
    fields: [
      { k: 'days', l: 'Total trip days', t: 'number', v: '5' },
      { k: 'lodging', l: 'Lodging per night', t: 'number', v: '180' },
      { k: 'meals', l: 'Meals per full day', t: 'number', v: '79' },
      { k: 'incid', l: 'Incidentals per day', t: 'number', v: '5' },
      { k: 'traveldays', l: 'Travel days (75% meals)', t: 'number', v: '2' },
      { k: 'nothotel', l: 'Nights with no lodging cost', t: 'number', v: '0' }
    ],
    run(v) {
      const days = clamp(Math.round(num(v.days, 1)), 1, 365);
      const lodging = Math.max(0, num(v.lodging, 0));
      const meals = Math.max(0, num(v.meals, 0));
      const incid = Math.max(0, num(v.incid, 0));
      const travel = clamp(Math.round(num(v.traveldays, 0)), 0, days);
      const noHotel = clamp(Math.round(num(v.nothotel, 0)), 0, days);
      const out = [];
      out.push('PER DIEM TOTAL');
      out.push(hr());
      out.push(row('Trip days', days));
      out.push(row('Lodging per night', m(lodging)));
      out.push(row('Meals per full day', m(meals)));
      out.push(row('Incidentals per day', m(incid)));
      out.push(row('Travel days at 75% meals', travel));
      out.push('');
      const nights = Math.max(0, days - noHotel);
      const lodgingTotal = nights * lodging;
      const fullDays = days - travel;
      const mealsTotal = fullDays * meals + travel * meals * 0.75;
      const incidTotal = days * incid;
      const total = lodgingTotal + mealsTotal + incidTotal;
      out.push('BREAKDOWN');
      out.push(row('Lodging (' + nights + ' nights)', m(lodgingTotal)));
      out.push(row('Meals (' + fullDays + ' full days, ' + travel + ' travel days)', m(mealsTotal)));
      out.push(row('Incidentals (' + days + ' days)', m(incidTotal)));
      out.push(row('TOTAL PER DIEM', m(total)));
      out.push(row('Average per day', m(total / days)));
      out.push(row('Average per night', m(safeDiv(lodgingTotal, nights, 0))));
      out.push('');
      out.push('FIRST AND LAST DAY RULE');
      out.push(row('Full-day meals rate', m(meals)));
      out.push(row('Travel-day meals (75%)', m(meals * 0.75)));
      out.push(row('Saving from the 75% rule', m(travel * meals * 0.25)));
      out.push('');
      out.push('TAX TREATMENT');
      out.push(row('Reimbursed under an accountable plan', 'not taxable to the employee'));
      out.push(row('Paid as a flat allowance', 'usually taxable wages'));
      out.push(row('Meals only, self-employed', '50% deductible'));
      out.push('');
      out.push('If the trip runs ' + (days + 3) + ' days the same rates would total ' + m(lodgingTotal + (days + 3 - noHotel - nights) * lodging + (fullDays + 3) * meals + (days + 3) * incid) + '.');
      out.push('GSA publishes per diem rates by city and month; lodging often changes seasonally.');
      return out.join('\n');
    }
  });

  add({
    id: 'pizza-value-calculator',
    name: 'Pizza Value Calculator',
    group: 'Other Financial Calculators',
    desc: 'Compare two pizza sizes by area and price to find the better value per square inch.',
    fields: [
      { k: 'dA', l: 'Pizza A diameter (inches)', t: 'number', v: '12' },
      { k: 'pA', l: 'Pizza A price', t: 'number', v: '12.99' },
      { k: 'dB', l: 'Pizza B diameter (inches)', t: 'number', v: '18' },
      { k: 'pB', l: 'Pizza B price', t: 'number', v: '20.99' },
      { k: 'crust', l: 'Crust thickness to exclude (inches)', t: 'number', v: '0' }
    ],
    run(v) {
      const dA = Math.max(0.1, num(v.dA, 12));
      const pA = Math.max(0.01, num(v.pA, 1));
      const dB = Math.max(0.1, num(v.dB, 12));
      const pB = Math.max(0.01, num(v.pB, 1));
      const crust = clamp(num(v.crust, 0), 0, Math.min(dA, dB) / 2 - 0.1);
      const area = (d) => Math.PI * Math.pow((d - crust * 2) / 2, 2);
      const aA = area(dA), aB = area(dB);
      const cA = pA / aA, cB = pB / aB;
      const out = [];
      out.push('PIZZA VALUE COMPARISON');
      out.push(hr());
      out.push(row('Pizza A', dA + ' in, ' + m(pA)));
      out.push(row('Pizza B', dB + ' in, ' + m(pB)));
      if (crust > 0) out.push(row('Crust excluded', crust + ' in on each side'));
      out.push('');
      out.push('AREA');
      out.push(row('Pizza A area', aA.toFixed(1) + ' sq in'));
      out.push(row('Pizza B area', aB.toFixed(1) + ' sq in'));
      out.push(row('B is larger by', pc((aB / aA - 1) * 100) + ' (' + (aB - aA).toFixed(1) + ' sq in)'));
      out.push('');
      out.push('PRICE PER SQUARE INCH');
      out.push(row('Pizza A', m(cA, '$', 4) + ' per sq in'));
      out.push(row('Pizza B', m(cB, '$', 4) + ' per sq in'));
      out.push('');
      const better = cA < cB ? 'A' : cB < cA ? 'B' : 'neither';
      out.push('VERDICT');
      if (better === 'neither') out.push('Both pizzas cost exactly the same per square inch.');
      else out.push('Pizza ' + better + ' is the better value, ' + pc(Math.abs(cA - cB) / Math.max(cA, cB) * 100) + ' cheaper per square inch.');
      out.push(row('Difference per sq in', m(Math.abs(cA - cB), '$', 4)));
      out.push(row('Price of B at A\'s unit price', m(cA * aB)));
      out.push(row('Price of A at B\'s unit price', m(cB * aA)));
      out.push('');
      out.push('SCALE CHECK');
      [10, 12, 14, 16, 18, 20].forEach((d) => {
        const a = Math.PI * Math.pow(d / 2, 2);
        out.push('  ' + String(d).padStart(2) + ' in: ' + a.toFixed(0).padStart(4) + ' sq in, at A\'s unit price ' + m(a * cA));
      });
      out.push('');
      out.push('Doubling the diameter quadruples the pizza: a 12-inch is only 44% of an 18-inch.');
      out.push('A larger pie also means more leftovers, so weigh value against what you will actually eat.');
      return out.join('\n');
    }
  });

  add({
    id: 'print-cost-calculator',
    name: 'Print Cost Calculator',
    group: 'Other Financial Calculators',
    desc: 'Cost out a print job per copy and in total, separating black-and-white, colour, paper and binding.',
    fields: [
      { k: 'pages', l: 'Pages per copy', t: 'number', v: '40' },
      { k: 'copies', l: 'Number of copies', t: 'number', v: '25' },
      { k: 'color', l: 'Colour pages per copy', t: 'number', v: '8' },
      { k: 'bwrate', l: 'Black and white cost per page', t: 'number', v: '0.12' },
      { k: 'crate', l: 'Colour cost per page', t: 'number', v: '0.79' },
      { k: 'paper', l: 'Paper cost per sheet', t: 'number', v: '0.02' },
      { k: 'duplex', l: 'Duplex printing?', t: 'select', v: 'yes', o: ['yes', 'no'] },
      { k: 'binding', l: 'Binding cost per copy', t: 'number', v: '2.5' }
    ],
    run(v) {
      const pages = clamp(Math.round(num(v.pages, 1)), 1, 5000);
      const copies = clamp(Math.round(num(v.copies, 1)), 1, 100000);
      const color = clamp(Math.round(num(v.color, 0)), 0, pages);
      const bwRate = Math.max(0, num(v.bwrate, 0));
      const cRate = Math.max(0, num(v.crate, 0));
      const paperRate = Math.max(0, num(v.paper, 0));
      const duplex = v.duplex !== 'no';
      const binding = Math.max(0, num(v.binding, 0));
      const out = [];
      out.push('PRINT COST');
      out.push(hr());
      out.push(row('Pages per copy', pages));
      out.push(row('Copies', copies));
      out.push(row('Colour pages per copy', color));
      out.push(row('Duplex', duplex ? 'yes' : 'no'));
      out.push('');
      const bw = pages - color;
      const bwCost = bw * bwRate;
      const cCost = color * cRate;
      const sheets = duplex ? Math.ceil(pages / 2) : pages;
      const paperCost = sheets * paperRate;
      const perCopy = bwCost + cCost + paperCost + binding;
      const total = perCopy * copies;
      out.push('PER COPY');
      out.push(row('Black and white pages', bw + ' x ' + m(bwRate, '$', 3) + ' = ' + m(bwCost)));
      out.push(row('Colour pages', color + ' x ' + m(cRate, '$', 3) + ' = ' + m(cCost)));
      out.push(row('Sheets used', sheets + ' (' + (duplex ? 'duplex' : 'single sided') + ')'));
      out.push(row('Paper', m(paperCost)));
      out.push(row('Binding', m(binding)));
      out.push(row('Cost per copy', m(perCopy)));
      out.push(row('Cost per page', m(perCopy / pages)));
      out.push('');
      out.push('JOB TOTAL');
      out.push(row('Total cost', m(total)));
      out.push(row('Total pages printed', grp(String(pages * copies))));
      out.push(row('Total sheets', grp(String(sheets * copies))));
      out.push(row('Colour share of cost', pc(safeDiv(cCost, perCopy, 0) * 100)));
      out.push('');
      out.push('SAVINGS IDEAS');
      out.push(row('Printing every page in black and white', m(perCopy - (pages * bwRate + paperCost + binding)) + ' per copy'));
      out.push(row('Duplex vs single sided paper', duplex ? 'already duplex (single sided would add ' + m(pages * paperRate - paperCost) + ')' : 'switch to duplex to save ' + m(paperCost - Math.ceil(pages / 2) * paperRate) + ' per copy'));
      out.push(row('Cutting 10% of pages', m(perCopy * 0.1) + ' per copy'));
      out.push('');
      out.push('Colour pages cost ' + multi(safeDiv(cRate, Math.max(0.001, bwRate), 1)) + ' a black and white page, so check each one before sending the job.');
      return out.join('\n');
    }
  });

  add({
    id: 'rd-calculator',
    name: 'RD Calculator',
    group: 'Other Financial Calculators',
    desc: 'Project a recurring deposit maturity with quarterly compounding, plus post-tax and inflation-adjusted value.',
    fields: [
      { k: 'monthly', l: 'Monthly deposit', t: 'number', v: '10000' },
      { k: 'rate', l: 'Interest rate (%)', t: 'number', v: '7' },
      { k: 'months', l: 'Tenure (months)', t: 'number', v: '24' },
      { k: 'tax', l: 'Tax slab (%)', t: 'number', v: '20' },
      { k: 'inflation', l: 'Inflation (%)', t: 'number', v: '6' }
    ],
    run(v) {
      const dep = Math.max(0, num(v.monthly, 0));
      const rate = clamp(num(v.rate, 0), 0, 25);
      const months = clamp(Math.round(num(v.months, 12)), 1, 120);
      const tax = clamp(num(v.tax, 0), 0, 50);
      const infl = clamp(num(v.inflation, 0), 0, 20);
      const out = [];
      out.push('RECURRING DEPOSIT');
      out.push(hr());
      out.push(row('Monthly deposit', mi(dep)));
      out.push(row('Rate', pc(rate) + ' per year, compounded quarterly'));
      out.push(row('Tenure', months + ' months (' + yrs(months) + ')'));
      out.push('');
      if (dep <= 0) {
        out.push('Enter a positive monthly deposit to project the maturity value.');
        return out.join('\n');
      }
      const qRate = rate / 400;
      let bal = 0, invested = 0;
      const rows = [];
      for (let mo = 1; mo <= months; mo++) {
        invested += dep;
        bal += dep * Math.pow(1 + qRate, (months - mo + 1) / 3);
        if (mo % 12 === 0 || mo === months) rows.push({ m: mo, invested: invested, bal: bal });
      }
      const interest = bal - invested;
      const taxAmt = interest * tax / 100;
      const postTax = bal - taxAmt;
      const real = postTax / Math.pow(1 + infl / 100, months / 12);
      out.push('MATURITY');
      out.push(row('Total deposited', mi(invested)));
      out.push(row('Interest earned', mi(interest)));
      out.push(row('Maturity value', mi(bal)));
      out.push(row('Effective annual yield', pc((Math.pow(1 + qRate, 4) - 1) * 100)));
      out.push(row('Post-tax maturity', mi(postTax)));
      out.push(row('Value in today\'s money', mi(real)));
      out.push(row('Real gain after tax and inflation', mi(real - invested) + (real - invested < 0 ? ' (negative)' : '')));
      out.push('');
      out.push('PROGRESS');
      out.push('  Month   Deposited        Value');
      rows.forEach((r) => {
        out.push('  ' + String(r.m).padEnd(7) + mi(r.invested).padStart(12) + mi(r.bal).padStart(13));
      });
      out.push('');
      out.push('Banks usually calculate RD interest per quarter on the balance, so early instalments earn the most.');
      out.push('Interest is taxable each year as it accrues; TDS applies above the bank threshold when PAN is on file.');
      out.push('A 20% tax slab leaves about ' + pc(safeDiv(postTax - invested, invested, 0) * 100 / (months / 12)) + ' a year, against ' + pc(infl) + ' inflation.');
      return out.join('\n');
    }
  });

  add({
    id: 'shopify-profit-calculator',
    name: 'Shopify Profit Calculator',
    group: 'Other Financial Calculators',
    desc: 'Reveal per-order profit on Shopify after product cost, shipping, payment fees, apps, ad spend and refunds.',
    fields: [
      { k: 'price', l: 'Selling price', t: 'number', v: '59.99' },
      { k: 'cogs', l: 'Product cost', t: 'number', v: '22' },
      { k: 'shipcost', l: 'Shipping you pay', t: 'number', v: '8' },
      { k: 'shipchg', l: 'Shipping you charge', t: 'number', v: '0' },
      { k: 'pct', l: 'Payment processing (%)', t: 'number', v: '2.9' },
      { k: 'fix', l: 'Payment fixed fee', t: 'number', v: '0.30' },
      { k: 'apps', l: 'App costs per order', t: 'number', v: '1.50' },
      { k: 'ads', l: 'Ad spend per order', t: 'number', v: '12' },
      { k: 'refund', l: 'Refund / return rate (%)', t: 'number', v: '3' },
      { k: 'orders', l: 'Orders per month', t: 'number', v: '500' },
      { k: 'fixed', l: 'Shopify + fixed monthly costs', t: 'number', v: '120' }
    ],
    run(v) {
      const price = Math.max(0, num(v.price, 0));
      const cogs = Math.max(0, num(v.cogs, 0));
      const shipCost = Math.max(0, num(v.shipcost, 0));
      const shipChg = Math.max(0, num(v.shipchg, 0));
      const pct = clamp(num(v.pct, 2.9), 0, 15);
      const fix = Math.max(0, num(v.fix, 0));
      const apps = Math.max(0, num(v.apps, 0));
      const ads = Math.max(0, num(v.ads, 0));
      const refund = clamp(num(v.refund, 0), 0, 100);
      const orders = clamp(Math.round(num(v.orders, 1)), 1, 1000000);
      const fixed = Math.max(0, num(v.fixed, 0));
      const revenue = price + shipChg;
      const out = [];
      out.push('SHOPIFY PROFIT');
      out.push(hr());
      out.push(row('Selling price', m(price)));
      out.push(row('Shipping charged', m(shipChg)));
      out.push(row('Product + shipping cost', m(cogs + shipCost)));
      out.push(row('Ad spend per order', m(ads)));
      out.push(row('Refund rate', pc(refund)));
      out.push('');
      if (price <= 0) {
        out.push('Enter a positive selling price to calculate profit.');
        return out.join('\n');
      }
      const payFee = revenue * pct / 100 + fix;
      const refundCost = revenue * refund / 100;
      const fees = payFee + apps;
      const net = revenue - fees - cogs - shipCost - ads - refundCost;
      const margin = safeDiv(net, revenue, 0) * 100;
      out.push('PER ORDER');
      out.push(row('Customer pays', m(revenue)));
      out.push(row('Payment fees', '-' + m(payFee)));
      out.push(row('App costs', '-' + m(apps)));
      out.push(row('Product cost', '-' + m(cogs)));
      out.push(row('Shipping label', '-' + m(shipCost)));
      out.push(row('Advertising', '-' + m(ads)));
      out.push(row('Refund provision', '-' + m(refundCost)));
      out.push(row('Net profit', m(net)));
      out.push(row('Margin', pc(margin)));
      out.push(row('Return on product cost', pc(safeDiv(net, Math.max(0.01, cogs), 0) * 100)));
      out.push('');
      out.push('MONTHLY AT ' + grp(String(orders)) + ' ORDERS');
      out.push(row('Revenue', m(revenue * orders)));
      out.push(row('Gross profit before fixed costs', m(net * orders)));
      out.push(row('Fixed costs', m(fixed)));
      out.push(row('Net profit', m(net * orders - fixed)));
      out.push(row('Profit per order after fixed costs', m(safeDiv(net * orders - fixed, orders, 0))));
      out.push('');
      const beOrders = net > 0 ? Math.ceil(fixed / net) : 0;
      out.push('BREAK-EVEN');
      out.push(row('Orders to cover fixed costs', net > 0 ? beOrders : 'not reachable'));
      out.push(row('Break-even selling price', m(safeDiv(cogs + shipCost + ads + apps + fix, 1 - (pct + refund) / 100, 0) - shipChg)));
      out.push(row('Max profitable ad spend per order', m(Math.max(0, revenue - fees - cogs - shipCost - refundCost))));
      out.push('');
      out.push('Target return on ad spend needed: ' + multi(safeDiv(revenue, Math.max(0.01, ads), 0)) + ' on the ad spend entered.');
      out.push(net > 0 ? 'Healthy: each order contributes ' + m(net) + ' before fixed costs.' : 'Loss-making: raise price, cut COGS, or reduce ad spend per order.');
      return out.join('\n');
    }
  });

  add({
    id: 'stripe-fee-calculator',
    name: 'Stripe Fee Calculator',
    group: 'Other Financial Calculators',
    desc: 'Calculate Stripe processing fees and net payout, or the charge amount needed to net a target figure.',
    fields: [
      { k: 'amount', l: 'Amount', t: 'number', v: '100' },
      { k: 'plan', l: 'Pricing plan', t: 'select', v: 'US card 2.9% + 30c', o: ['US card 2.9% + 30c', 'US card 2.9% + 50c', 'international card 3.9% + 30c', 'UK card 1.5% + 20p', 'EU card 1.5% + 25c', 'India card 2% flat'] },
      { k: 'mode', l: 'Amount means', t: 'select', v: 'charge amount', o: ['charge amount', 'target payout'] }
    ],
    run(v) {
      const plans = {
        'US card 2.9% + 30c': { pct: 2.9, fix: 0.30, label: '$0.30' },
        'US card 2.9% + 50c': { pct: 2.9, fix: 0.50, label: '$0.50' },
        'international card 3.9% + 30c': { pct: 3.9, fix: 0.30, label: '$0.30' },
        'UK card 1.5% + 20p': { pct: 1.5, fix: 0.20, label: '\u00a30.20' },
        'EU card 1.5% + 25c': { pct: 1.5, fix: 0.25, label: '\u20ac0.25' },
        'India card 2% flat': { pct: 2, fix: 0, label: 'none' }
      };
      const plan = plans[v.plan] || plans['US card 2.9% + 30c'];
      const amt = Math.max(0, num(v.amount, 0));
      const out = [];
      out.push('STRIPE FEE CALCULATOR');
      out.push(hr());
      out.push(row('Pricing plan', v.plan));
      out.push(row('Fee structure', pc(plan.pct) + ' + ' + plan.label));
      out.push(row('Amount entered', m(amt)));
      out.push(row('Mode', v.mode));
      out.push('');
      if (amt <= 0) {
        out.push('Enter a positive amount to calculate fees.');
        return out.join('\n');
      }
      const feeOf = (gross) => gross * plan.pct / 100 + (gross > 0 ? plan.fix : 0);
      let charge = amt, payout = 0;
      if (v.mode === 'target payout') {
        charge = plan.pct >= 100 ? amt + plan.fix : (amt + plan.fix) / (1 - plan.pct / 100);
        payout = amt;
      } else {
        payout = amt - feeOf(amt);
      }
      const fee = feeOf(charge);
      out.push('RESULT');
      out.push(row('Charge amount', m(charge)));
      out.push(row('Stripe fee', '-' + m(fee)));
      out.push(row('Net payout', m(payout || charge - fee)));
      out.push(row('Effective fee rate', pc(safeDiv(fee, charge, 0) * 100)));
      if (v.mode === 'target payout') out.push(row('Check: charge - fee', m(charge - fee)));
      out.push('');
      out.push('SCENARIOS');
      [10, 25, 50, 100, 500, 1000].forEach((c) => {
        const f = feeOf(c);
        out.push('  Charge ' + m(c).padStart(9) + ': fee ' + m(f).padStart(8) + ', net ' + m(c - f).padStart(9) + ' (' + pc(safeDiv(f, c, 0) * 100) + ')');
      });
      out.push('');
      out.push('Fixed fees hurt small tickets: at ' + m(5) + ' the effective rate is ' + pc(safeDiv(feeOf(5), 5, 0) * 100) + ', at ' + m(1000) + ' it is ' + pc(safeDiv(feeOf(1000), 1000, 0) * 100) + '.');
      out.push('Additional 1% applies to currency conversion, and disputes cost a flat fee that is not refunded even if you win.');
      out.push('Billing products, Connect payouts and in-person rates differ from the online card rate used here.');
      return out.join('\n');
    }
  });

  add({
    id: 'subscription-cost-tracker',
    name: 'Subscription Cost Tracker',
    group: 'Other Financial Calculators',
    desc: 'List recurring subscriptions and total their monthly, annual and multi-year cost, ranked by share of spend.',
    fields: [
      { k: 'list', l: 'Subscriptions (name and monthly amount per line)', t: 'textarea', v: 'Netflix 15.49\nSpotify 11.99\nGym membership 45\nCloud storage 9.99\nNews site 4\nSoftware suite 29.99' },
      { k: 'months', l: 'Months to project', t: 'number', v: '12' },
      { k: 'growth', l: 'Annual price increase (%)', t: 'number', v: '0' },
      { k: 'invest', l: 'Return if the money were invested (%)', t: 'number', v: '7' }
    ],
    run(v) {
      const lines = linesList(v.list);
      const months = clamp(Math.round(num(v.months, 12)), 1, 120);
      const growth = clamp(num(v.growth, 0), 0, 30);
      const ret = clamp(num(v.invest, 0), 0, 30);
      const subs = [];
      lines.forEach((ln) => {
        const t = String(ln).trim();
        if (!t) return;
        const mt = t.match(/^(.*?)[\s:=-]+([0-9]+(?:\.[0-9]+)?)\s*$/);
        if (mt) {
          const nm = mt[1].replace(/[:\-=\s]+$/, '').trim();
          const amt = parseFloat(mt[2]);
          if (nm && isFinite(amt) && amt > 0) subs.push({ name: nm, amount: amt });
        }
      });
      const out = [];
      out.push('SUBSCRIPTION COST TRACKER');
      out.push(hr());
      out.push(row('Subscriptions parsed', subs.length));
      out.push(row('Projection period', months + ' months (' + yrs(months) + ')'));
      if (growth > 0) out.push(row('Assumed annual price increase', pc(growth)));
      out.push('');
      if (!subs.length) {
        out.push('No subscriptions could be read. Use one per line as "Name 12.99".');
        return out.join('\n');
      }
      const monthly = subs.reduce((a, s) => a + s.amount, 0);
      const sorted = subs.slice().sort((a, b) => b.amount - a.amount);
      out.push('MONTHLY BREAKDOWN');
      out.push('  Subscription              Monthly     Share     Annual');
      sorted.forEach((s) => {
        out.push('  ' + s.name.slice(0, 22).padEnd(24) + m(s.amount).padStart(9) + pc(s.amount / monthly * 100, 1).padStart(9) + m(s.amount * 12).padStart(11));
      });
      out.push('  ' + ''.padEnd(24, '-') + ''.padStart(9, '-') + ''.padStart(9, '-') + ''.padStart(11, '-'));
      out.push('  ' + 'TOTAL'.padEnd(24) + m(monthly).padStart(9) + '     100%' + m(monthly * 12).padStart(11));
      out.push('');
      let totalProj = 0;
      for (let y = 0; y < Math.ceil(months / 12); y++) {
        const mm = Math.min(12, months - y * 12);
        if (mm <= 0) break;
        totalProj += monthly * Math.pow(1 + growth / 100, y) * mm;
      }
      out.push('PROJECTED COST');
      out.push(row('Per month', m(monthly)));
      out.push(row('Per year', m(monthly * 12)));
      out.push(row('Per day', m(monthly * 12 / 365)));
      out.push(row('Total over ' + months + ' months', m(totalProj)));
      out.push(row('Average per month over period', m(totalProj / months)));
      out.push(row('Largest single subscription', sorted[0].name + ' at ' + m(sorted[0].amount) + '/month'));
      out.push(row('Top three share of spend', pc((sorted.slice(0, 3).reduce((a, s) => a + s.amount, 0)) / monthly * 100)));
      out.push('');
      const r = ret / 1200;
      const fv = monthly * ((Math.pow(1 + r, months) - 1) / (r || 1));
      out.push('IF THE SAME MONEY WERE INVESTED');
      out.push(row('Value after ' + months + ' months', m(fv) + ' at ' + pc(ret)));
      out.push(row('Growth earned', m(Math.max(0, fv - monthly * months))));
      out.push('');
      out.push('Cancelling the smallest subscription saves ' + m(sorted[sorted.length - 1].amount * 12) + ' a year.');
      out.push('Cancelling the top one saves ' + m(sorted[0].amount * 12) + ' a year.');
      out.push('Review the list every quarter; annual plans often cost 15-20% less than monthly billing.');
      return out.join('\n');
    }
  });

  // The renderer reads `opts` for select fields, so mirror every `o` option array.
  (window.B20_TOOLS || []).forEach((t) => {
    (t.fields || []).forEach((f) => {
      if (f && f.o && !f.opts) f.opts = f.o;
    });
  });
})();
