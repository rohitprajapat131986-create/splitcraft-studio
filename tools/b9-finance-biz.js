(() => {
  'use strict';
  const { fmt, num, clamp } = window.B9_HELPERS;
  const T = window.B9_TOOLS;
  const add = (id, name, desc, fields, run) => T.push({ id, group: 'finance', cat: 'math', name, desc, fields, run });

  // --- Investing & Savings (India & Global) (18) ---
  add('f9-sip-stepup', 'Step-Up SIP Calculator', 'Monthly SIP where contribution increases annually by a percentage.', [
    { k: 'm', label: 'Starting Monthly SIP (₹)', type: 'number', val: 5000 },
    { k: 'step', label: 'Annual Step-Up (%)', type: 'number', val: 10 },
    { k: 'r', label: 'Expected Return (% p.a.)', type: 'number', val: 12 },
    { k: 'y', label: 'Years', type: 'number', val: 15 }
  ], (v) => {
    let m = Math.max(0, num(v.m));
    const step = num(v.step) / 100, rm = num(v.r) / 1200, y = clamp(Math.floor(num(v.y)), 0, 60);
    let bal = 0, inv = 0;
    for (let yr = 0; yr < y; yr++) {
      for (let mo = 0; mo < 12; mo++) { bal = (bal + m) * (1 + rm); inv += m; }
      m *= (1 + step);
    }
    return `Total Invested: ₹${fmt(inv, 0)}\nEstimated Value: ₹${fmt(bal, 0)}\nWealth Gain: ₹${fmt(bal - inv, 0)}`;
  });

  add('f9-swp', 'SWP (Systematic Withdrawal Plan)', 'Track corpus longevity under monthly withdrawals.', [
    { k: 'p', label: 'Initial Corpus (₹)', type: 'number', val: 2500000 },
    { k: 'w', label: 'Monthly Withdrawal (₹)', type: 'number', val: 20000 },
    { k: 'r', label: 'Annual Return (%)', type: 'number', val: 8 },
    { k: 'y', label: 'Horizon (Years)', type: 'number', val: 15 }
  ], (v) => {
    let bal = Math.max(0, num(v.p));
    const w = Math.max(0, num(v.w)), rm = num(v.r) / 1200, n = clamp(Math.floor(num(v.y) * 12), 0, 720);
    let withdrawn = 0, depletedAt = null;
    for (let i = 1; i <= n; i++) {
      bal = bal * (1 + rm) - w;
      if (bal < 0) { withdrawn += w + bal; bal = 0; depletedAt = i; break; }
      withdrawn += w;
    }
    return `Total Withdrawn: ₹${fmt(withdrawn, 0)}\nRemaining Corpus: ₹${fmt(bal, 0)}\nStatus: ${depletedAt ? `Depleted at month ${depletedAt}` : 'Sustained full horizon ✓'}`;
  });

  add('f9-fd-maturity', 'FD Maturity Calculator', 'Fixed Deposit maturity with quarterly, monthly, or annual compounding.', [
    { k: 'p', label: 'Principal (₹)', type: 'number', val: 100000 },
    { k: 'r', label: 'Rate (% p.a.)', type: 'number', val: 7.1 },
    { k: 'y', label: 'Tenure (Years)', type: 'number', val: 5 },
    { k: 'freq', label: 'Compounding / Year', type: 'select', opts: ['4', '12', '2', '1'], val: '4' }
  ], (v) => {
    const p = Math.max(0, num(v.p)), r = num(v.r) / 100, y = Math.max(0, num(v.y)), n = num(v.freq, 4);
    const mat = p * Math.pow(1 + r / n, n * y);
    return `Maturity Value: ₹${fmt(mat, 2)}\nTotal Interest: ₹${fmt(mat - p, 2)}\nEffective Yield: ${fmt((Math.pow(1 + r / n, n) - 1) * 100, 2)}%`;
  });

  add('f9-rd-maturity', 'RD Maturity Calculator', 'Recurring Deposit maturity with quarterly compounding.', [
    { k: 'm', label: 'Monthly Deposit (₹)', type: 'number', val: 5000 },
    { k: 'r', label: 'Rate (% p.a.)', type: 'number', val: 6.7 },
    { k: 'mo', label: 'Months', type: 'number', val: 36 }
  ], (v) => {
    const m = Math.max(0, num(v.m)), r = num(v.r) / 100, mo = clamp(Math.floor(num(v.mo)), 0, 360);
    let mat = 0;
    for (let i = 0; i < mo; i++) mat += m * Math.pow(1 + r / 4, 4 * ((mo - i) / 12));
    const dep = m * mo;
    return `Total Deposited: ₹${fmt(dep, 0)}\nMaturity Value: ₹${fmt(mat, 2)}\nInterest Earned: ₹${fmt(mat - dep, 2)}`;
  });

  add('f9-ppf', 'PPF 15-Year Calculator', 'Estimate Public Provident Fund corpus at current rate.', [
    { k: 'a', label: 'Yearly Deposit (₹)', type: 'number', val: 150000 },
    { k: 'r', label: 'Rate (% p.a.)', type: 'number', val: 7.1 },
    { k: 'y', label: 'Years (15–50)', type: 'number', val: 15 }
  ], (v) => {
    const a = clamp(num(v.a), 0, 150000), r = num(v.r) / 100, y = clamp(Math.floor(num(v.y)), 0, 50);
    let bal = 0;
    for (let i = 0; i < y; i++) bal = (bal + a) * (1 + r);
    const inv = a * y;
    return `Total Invested: ₹${fmt(inv, 0)}\nMaturity Amount: ₹${fmt(bal, 0)}\nTax-Free Interest: ₹${fmt(bal - inv, 0)}`;
  });

  add('f9-nps', 'NPS Retirement Estimator', 'Estimate NPS corpus, 60% lump sum, and 40% monthly annuity.', [
    { k: 'm', label: 'Monthly Contribution (₹)', type: 'number', val: 10000 },
    { k: 'age', label: 'Current Age', type: 'number', val: 25 },
    { k: 'ret', label: 'Retirement Age', type: 'number', val: 60 },
    { k: 'r', label: 'Expected Return (%)', type: 'number', val: 10 },
    { k: 'ann', label: 'Annuity Rate (%)', type: 'number', val: 6 }
  ], (v) => {
    const m = Math.max(0, num(v.m)), yrs = Math.max(0, Math.floor(num(v.ret) - num(v.age)));
    const rm = num(v.r) / 1200, n = yrs * 12;
    const corpus = rm === 0 ? m * n : m * ((Math.pow(1 + rm, n) - 1) / rm) * (1 + rm);
    const lump = corpus * 0.6, annCap = corpus * 0.4;
    const pension = (annCap * (num(v.ann) / 100)) / 12;
    return `Invested (${yrs} yrs): ₹${fmt(m * n, 0)}\nTotal Corpus: ₹${fmt(corpus, 0)}\n60% Lump Sum: ₹${fmt(lump, 0)}\n40% Annuity Pension: ₹${fmt(pension, 0)}/mo`;
  });

  add('f9-hra', 'HRA Tax Exemption (India)', 'Compute exempt and taxable House Rent Allowance.', [
    { k: 'basic', label: 'Annual Basic + DA (₹)', type: 'number', val: 600000 },
    { k: 'hra', label: 'Annual HRA Received (₹)', type: 'number', val: 240000 },
    { k: 'rent', label: 'Annual Rent Paid (₹)', type: 'number', val: 216000 },
    { k: 'metro', label: 'Metro City?', type: 'select', opts: ['Yes (50%)', 'No (40%)'], val: 'No (40%)' }
  ], (v) => {
    const basic = Math.max(0, num(v.basic)), hra = Math.max(0, num(v.hra)), rent = Math.max(0, num(v.rent));
    const c1 = hra, c2 = Math.max(0, rent - 0.1 * basic), c3 = basic * (String(v.metro).startsWith('Yes') ? 0.5 : 0.4);
    const exempt = Math.min(c1, c2, c3);
    return `Exempt HRA: ₹${fmt(exempt, 0)}/yr\nTaxable HRA: ₹${fmt(Math.max(0, hra - exempt), 0)}/yr\nRule Breakdown: Actual ₹${fmt(c1,0)} | Rent-10% ₹${fmt(c2,0)} | Cap ₹${fmt(c3,0)}`;
  });

  add('f9-gratuity', 'Gratuity Calculator (India)', 'Compute statutory gratuity = (15/26) × Salary × Years.', [
    { k: 'sal', label: 'Last Basic + DA (₹/mo)', type: 'number', val: 50000 },
    { k: 'yrs', label: 'Years of Service', type: 'number', val: 7 }
  ], (v) => {
    const sal = Math.max(0, num(v.sal)), yrs = Math.max(0, Math.round(num(v.yrs)));
    const grat = (15 / 26) * sal * yrs;
    return `Estimated Gratuity: ₹${fmt(grat, 0)}\nEligible (≥ 5 yrs): ${yrs >= 5 ? 'Yes ✓' : 'No (below 5 yrs)'}`;
  });

  add('f9-gst-split', 'GST Inclusive / Exclusive (CGST + SGST)', 'Split GST into CGST/SGST and IGST for Indian slabs.', [
    { k: 'amt', label: 'Amount (₹)', type: 'number', val: 1000 },
    { k: 'rate', label: 'GST Slab (%)', type: 'select', opts: ['5', '12', '18', '28'], val: '18' },
    { k: 'mode', label: 'Mode', type: 'select', opts: ['Add GST (Exclusive)', 'Extract GST (Inclusive)'], val: 'Add GST (Exclusive)' }
  ], (v) => {
    const amt = Math.max(0, num(v.amt)), rate = num(v.rate, 18);
    const inc = String(v.mode).startsWith('Extract');
    const base = inc ? amt / (1 + rate / 100) : amt;
    const tax = inc ? amt - base : amt * (rate / 100);
    const tot = inc ? amt : amt + tax;
    return `Base Price: ₹${fmt(base, 2)}\nCGST (${rate/2}%): ₹${fmt(tax / 2, 2)} | SGST (${rate/2}%): ₹${fmt(tax / 2, 2)}\nTotal IGST (${rate}%): ₹${fmt(tax, 2)}\nFinal Total: ₹${fmt(tot, 2)}`;
  });

  add('f9-cagr-target', 'Required CAGR to Reach Goal', 'Find annual growth rate needed to grow from P to Target.', [
    { k: 'p', label: 'Start Amount', type: 'number', val: 100000 },
    { k: 't', label: 'Target Amount', type: 'number', val: 500000 },
    { k: 'y', label: 'Years', type: 'number', val: 10 }
  ], (v) => {
    const p = num(v.p), t = num(v.t), y = num(v.y);
    if (p <= 0 || t <= 0 || y <= 0) return 'Enter positive values for Start, Target, and Years.';
    const cagr = (Math.pow(t / p, 1 / y) - 1) * 100;
    return `Required CAGR: ${fmt(cagr, 2)}% p.a.\nGrowth Multiple: ${fmt(t / p, 2)}×`;
  });

  add('f9-real-return', 'Inflation-Adjusted Real Return', 'Calculate Fisher exact real return rate.', [
    { k: 'nom', label: 'Nominal Return (%)', type: 'number', val: 12 },
    { k: 'inf', label: 'Inflation Rate (%)', type: 'number', val: 6 }
  ], (v) => {
    const nom = num(v.nom) / 100, inf = num(v.inf) / 100;
    const real = ((1 + nom) / (1 + inf) - 1) * 100;
    return `Real Return: ${fmt(real, 2)}% p.a.\nApprox (Nom - Inf): ${fmt((nom - inf) * 100, 2)}%`;
  });

  add('f9-rule-114-144', 'Rule of 72 / 114 / 144', 'Estimate years to double, triple, or quadruple your money.', [
    { k: 'r', label: 'Annual Return (%)', type: 'number', val: 12 }
  ], (v) => {
    const r = num(v.r);
    if (r <= 0) return 'Enter a positive annual return rate.';
    return `Double (2×): ${fmt(72 / r, 2)} yrs (exact: ${fmt(Math.log(2)/Math.log(1+r/100), 2)})\nTriple (3×): ${fmt(114 / r, 2)} yrs\nQuadruple (4×): ${fmt(144 / r, 2)} yrs`;
  });

  add('f9-efund', 'Emergency Fund Target', 'Size your emergency runway based on monthly essentials.', [
    { k: 'exp', label: 'Monthly Expenses (₹)', type: 'number', val: 30000 },
    { k: 'mo', label: 'Months of Buffer', type: 'number', val: 6 },
    { k: 'have', label: 'Current Savings (₹)', type: 'number', val: 50000 }
  ], (v) => {
    const target = Math.max(0, num(v.exp)) * Math.max(0, num(v.mo));
    const have = Math.max(0, num(v.have));
    const gap = Math.max(0, target - have);
    return `Target Fund: ₹${fmt(target, 0)}\nFunded: ${target > 0 ? fmt(Math.min(100, have / target * 100), 1) : 0}%\nRemaining Gap: ₹${fmt(gap, 0)}`;
  });

  add('f9-fire', 'FIRE Number Calculator', 'Estimate Financial Independence target using safe withdrawal rate.', [
    { k: 'exp', label: 'Annual Expenses (₹)', type: 'number', val: 600000 },
    { k: 'swr', label: 'Safe Withdrawal Rate (%)', type: 'number', val: 4 }
  ], (v) => {
    const exp = Math.max(0, num(v.exp)), swr = num(v.swr);
    if (swr <= 0) return 'Withdrawal rate must be > 0.';
    const fire = exp / (swr / 100);
    return `FIRE Target: ₹${fmt(fire, 0)}\nMultiplier: ${fmt(100 / swr, 1)}× annual expenses`;
  });

  add('f9-dca-avg', 'Average Share Price (DCA)', 'Compute new average buy price after two stock purchases.', [
    { k: 'q1', label: 'Qty 1', type: 'number', val: 10 }, { k: 'p1', label: 'Price 1', type: 'number', val: 500 },
    { k: 'q2', label: 'Qty 2', type: 'number', val: 15 }, { k: 'p2', label: 'Price 2', type: 'number', val: 420 }
  ], (v) => {
    const q1 = Math.max(0, num(v.q1)), q2 = Math.max(0, num(v.q2));
    const cost = q1 * num(v.p1) + q2 * num(v.p2);
    const qty = q1 + q2;
    if (qty === 0) return 'Total quantity must be > 0.';
    return `Total Qty: ${qty}\nTotal Cost: ₹${fmt(cost, 2)}\nAvg Buy Price: ₹${fmt(cost / qty, 2)}`;
  });

  add('f9-dividend-yield', 'Dividend Yield & Annual Payout', 'Calculate yield %, annual payout, and monthly average.', [
    { k: 'price', label: 'Share Price', type: 'number', val: 400 },
    { k: 'div', label: 'Annual Dividend / Share', type: 'number', val: 14 },
    { k: 'qty', label: 'Shares Held', type: 'number', val: 100 }
  ], (v) => {
    const p = num(v.price), d = Math.max(0, num(v.div)), q = Math.max(0, num(v.qty));
    const y = p > 0 ? (d / p) * 100 : 0;
    return `Dividend Yield: ${fmt(y, 2)}%\nAnnual Income: ₹${fmt(d * q, 2)}\nMonthly Avg: ₹${fmt((d * q) / 12, 2)}`;
  });

  add('f9-pe-ratio', 'P/E Ratio & Earnings Yield', 'Evaluate stock valuation from price and EPS.', [
    { k: 'price', label: 'Share Price', type: 'number', val: 1200 },
    { k: 'eps', label: 'EPS (Trailing 12M)', type: 'number', val: 48 }
  ], (v) => {
    const p = num(v.price), eps = num(v.eps);
    if (eps === 0) return 'EPS cannot be 0.';
    return `P/E Ratio: ${fmt(p / eps, 2)}\nEarnings Yield: ${fmt(p > 0 ? (eps / p) * 100 : 0, 2)}%`;
  });

  add('f9-loan-prepay', 'Loan Interest Savings Estimator', 'Compare base interest vs extra monthly EMI payment.', [
    { k: 'p', label: 'Loan Principal (₹)', type: 'number', val: 1000000 },
    { k: 'r', label: 'Rate (% p.a.)', type: 'number', val: 9 },
    { k: 'y', label: 'Tenure (Years)', type: 'number', val: 10 },
    { k: 'extra', label: 'Extra Monthly (₹)', type: 'number', val: 3000 }
  ], (v) => {
    const P = Math.max(0, num(v.p)), rm = num(v.r) / 1200, n = Math.max(1, Math.floor(num(v.y) * 12));
    const extra = Math.max(0, num(v.extra));
    const emi = rm === 0 ? P / n : P * rm * Math.pow(1 + rm, n) / (Math.pow(1 + rm, n) - 1);
    const baseInt = emi * n - P;
    let bal = P, mo = 0, paidInt = 0;
    while (bal > 0.01 && mo < 1200) {
      const interest = bal * rm;
      paidInt += interest;
      bal = bal + interest - (emi + extra);
      mo++;
    }
    return `Base EMI: ₹${fmt(emi, 0)} (${n} mo)\nNew Tenure: ${mo} mo (saved ${Math.max(0, n - mo)} mo)\nInterest Saved: ₹${fmt(Math.max(0, baseInt - paidInt), 0)}`;
  });

  // --- SaaS, Startup & Marketing Metrics (22) ---
  add('f9-ltv-cac', 'LTV : CAC Ratio', 'Measure unit economics health for SaaS or ecommerce.', [
    { k: 'arpu', label: 'ARPU / Month', type: 'number', val: 500 },
    { k: 'gm', label: 'Gross Margin (%)', type: 'number', val: 80 },
    { k: 'churn', label: 'Monthly Churn (%)', type: 'number', val: 5 },
    { k: 'cac', label: 'CAC', type: 'number', val: 2500 }
  ], (v) => {
    const arpu = Math.max(0, num(v.arpu)), gm = clamp(num(v.gm), 0, 100) / 100;
    const ch = num(v.churn) / 100, cac = num(v.cac);
    if (ch <= 0) return 'Monthly churn must be > 0%.';
    const ltv = (arpu * gm) / ch;
    const ratio = cac > 0 ? ltv / cac : 0;
    const payback = arpu * gm > 0 ? cac / (arpu * gm) : 0;
    return `LTV: ${fmt(ltv, 2)}\nLTV : CAC = ${fmt(ratio, 2)} : 1\nCAC Payback: ${fmt(payback, 1)} months`;
  });

  add('f9-mrr-arr', 'MRR / ARR & Growth Projection', 'Project annual run-rate with monthly compounding growth.', [
    { k: 'mrr', label: 'Current MRR', type: 'number', val: 50000 },
    { k: 'g', label: 'Monthly Growth (%)', type: 'number', val: 10 },
    { k: 'mo', label: 'Months Ahead', type: 'number', val: 12 }
  ], (v) => {
    const mrr = Math.max(0, num(v.mrr)), g = num(v.g) / 100, mo = clamp(Math.floor(num(v.mo)), 0, 120);
    const future = mrr * Math.pow(1 + g, mo);
    return `Current ARR: ${fmt(mrr * 12, 0)}\nProjected MRR (${mo} mo): ${fmt(future, 0)}\nProjected ARR: ${fmt(future * 12, 0)}`;
  });

  add('f9-churn-rate', 'Monthly & Annualized Churn Rate', 'Compute customer churn and implied average lifetime.', [
    { k: 'start', label: 'Customers at Start', type: 'number', val: 500 },
    { k: 'lost', label: 'Customers Lost', type: 'number', val: 20 }
  ], (v) => {
    const s = num(v.start), l = Math.max(0, num(v.lost));
    if (s <= 0) return 'Starting customers must be > 0.';
    const m = l / s;
    const ann = 1 - Math.pow(1 - Math.min(m, 1), 12);
    return `Monthly Churn: ${fmt(m * 100, 2)}%\nAnnualized Churn: ${fmt(ann * 100, 2)}%\nAvg Lifetime: ${m > 0 ? fmt(1 / m, 1) + ' months' : '∞'}`;
  });

  add('f9-burn-runway', 'Startup Burn Rate & Runway', 'Calculate monthly net burn and cash runway in months.', [
    { k: 'cash', label: 'Cash in Bank', type: 'number', val: 1200000 },
    { k: 'rev', label: 'Monthly Revenue', type: 'number', val: 100000 },
    { k: 'exp', label: 'Monthly Expenses', type: 'number', val: 250000 }
  ], (v) => {
    const cash = Math.max(0, num(v.cash)), burn = num(v.exp) - num(v.rev);
    return `Net Burn: ${fmt(burn, 0)}/mo\nRunway: ${burn <= 0 ? 'Cash-flow positive ✓' : fmt(cash / burn, 1) + ' months'}`;
  });

  add('f9-roas', 'ROAS & Break-Even ROAS', 'Compute Return on Ad Spend and minimum profitable ROAS.', [
    { k: 'rev', label: 'Ad Revenue', type: 'number', val: 150000 },
    { k: 'spend', label: 'Ad Spend', type: 'number', val: 30000 },
    { k: 'gm', label: 'Profit Margin (%)', type: 'number', val: 40 }
  ], (v) => {
    const spend = num(v.spend), rev = Math.max(0, num(v.rev)), gm = num(v.gm) / 100;
    const roas = spend > 0 ? rev / spend : 0;
    const be = gm > 0 ? 1 / gm : 0;
    return `ROAS: ${fmt(roas, 2)}× (${fmt(roas * 100, 0)}%)\nBreak-Even ROAS: ${fmt(be, 2)}×\nStatus: ${roas >= be ? 'Profitable ✓' : 'Below break-even'}`;
  });

  add('f9-cpm-cpc-ctr', 'CPM / CPC / CTR Ad Metrics', 'Compute all core digital ad efficiency metrics together.', [
    { k: 'cost', label: 'Total Spend', type: 'number', val: 10000 },
    { k: 'imp', label: 'Impressions', type: 'number', val: 200000 },
    { k: 'clicks', label: 'Clicks', type: 'number', val: 4000 },
    { k: 'conv', label: 'Conversions', type: 'number', val: 120 }
  ], (v) => {
    const cost = Math.max(0, num(v.cost)), imp = Math.max(0, num(v.imp)), cl = Math.max(0, num(v.clicks)), cv = Math.max(0, num(v.conv));
    return `CPM: ${imp > 0 ? fmt(cost / imp * 1000, 2) : 'N/A'}\nCTR: ${imp > 0 ? fmt(cl / imp * 100, 2) + '%' : 'N/A'}\nCPC: ${cl > 0 ? fmt(cost / cl, 2) : 'N/A'}\nCPA: ${cv > 0 ? fmt(cost / cv, 2) : 'N/A'} | CVR: ${cl > 0 ? fmt(cv / cl * 100, 2) + '%' : 'N/A'}`;
  });

  add('f9-email-rpm', 'Email / Newsletter RPM', 'Revenue per 1,000 subscribers and open/click rates.', [
    { k: 'subs', label: 'Subscribers Sent', type: 'number', val: 10000 },
    { k: 'opens', label: 'Opens', type: 'number', val: 3800 },
    { k: 'clicks', label: 'Clicks', type: 'number', val: 450 },
    { k: 'rev', label: 'Revenue', type: 'number', val: 15000 }
  ], (v) => {
    const s = num(v.subs), o = num(v.opens), c = num(v.clicks), r = num(v.rev);
    return `Open Rate: ${s > 0 ? fmt(o / s * 100, 2) : 0}%\nCTR: ${s > 0 ? fmt(c / s * 100, 2) : 0}% | CTOR: ${o > 0 ? fmt(c / o * 100, 2) : 0}%\nRPM: ${s > 0 ? fmt(r / s * 1000, 2) : 0}`;
  });

  add('f9-yt-rpm', 'YouTube AdSense Estimator', 'Estimate creator ad earnings from views and RPM.', [
    { k: 'views', label: 'Monthly Views', type: 'number', val: 100000 },
    { k: 'rpm', label: 'RPM (per 1,000 views)', type: 'number', val: 85 }
  ], (v) => {
    const views = Math.max(0, num(v.views)), rpm = Math.max(0, num(v.rpm));
    const mo = (views / 1000) * rpm;
    return `Monthly Earnings: ${fmt(mo, 2)}\nAnnual Projection: ${fmt(mo * 12, 2)}`;
  });

  add('f9-conversion-lift', 'A/B Test Conversion Lift', 'Compare Control vs Variant conversion rates.', [
    { k: 'va', label: 'Control Visitors', type: 'number', val: 5000 }, { k: 'ca', label: 'Control Conversions', type: 'number', val: 150 },
    { k: 'vb', label: 'Variant Visitors', type: 'number', val: 5000 }, { k: 'cb', label: 'Variant Conversions', type: 'number', val: 195 }
  ], (v) => {
    const va = num(v.va), ca = num(v.ca), vb = num(v.vb), cb = num(v.cb);
    if (va <= 0 || vb <= 0) return 'Visitors must be > 0.';
    const pa = ca / va, pb = cb / vb;
    const lift = pa > 0 ? ((pb - pa) / pa) * 100 : 0;
    return `Control CR: ${fmt(pa * 100, 2)}%\nVariant CR: ${fmt(pb * 100, 2)}%\nRelative Lift: ${lift >= 0 ? '+' : ''}${fmt(lift, 2)}%`;
  });

  add('f9-gross-margin', 'Gross Margin & Markup Converter', 'Convert between Cost, Selling Price, Margin %, and Markup %.', [
    { k: 'cost', label: 'Cost Price', type: 'number', val: 600 },
    { k: 'sell', label: 'Selling Price', type: 'number', val: 1000 }
  ], (v) => {
    const c = Math.max(0, num(v.cost)), s = Math.max(0, num(v.sell));
    const p = s - c;
    return `Profit: ${fmt(p, 2)}\nGross Margin: ${s > 0 ? fmt(p / s * 100, 2) + '%' : 'N/A'}\nMarkup: ${c > 0 ? fmt(p / c * 100, 2) + '%' : 'N/A'}`;
  });

  add('f9-price-from-margin', 'Selling Price from Target Margin', 'Set selling price to hit a desired gross margin %.', [
    { k: 'cost', label: 'Unit Cost', type: 'number', val: 400 },
    { k: 'margin', label: 'Target Margin (%)', type: 'number', val: 35 }
  ], (v) => {
    const c = Math.max(0, num(v.cost)), m = num(v.margin) / 100;
    if (m >= 1) return 'Margin must be below 100%.';
    const price = c / (1 - m);
    return `Selling Price: ${fmt(price, 2)}\nUnit Profit: ${fmt(price - c, 2)}\nEquivalent Markup: ${c > 0 ? fmt((price - c) / c * 100, 2) + '%' : 'N/A'}`;
  });

  add('f9-breakeven-units', 'Break-Even Units & Revenue', 'Units needed to cover fixed costs at given unit price and variable cost.', [
    { k: 'fc', label: 'Fixed Costs', type: 'number', val: 100000 },
    { k: 'p', label: 'Price per Unit', type: 'number', val: 500 },
    { k: 'vc', label: 'Variable Cost / Unit', type: 'number', val: 300 }
  ], (v) => {
    const fc = Math.max(0, num(v.fc)), cm = num(v.p) - num(v.vc);
    if (cm <= 0) return 'Price must exceed variable cost per unit.';
    const u = Math.ceil(fc / cm);
    return `Contribution Margin: ${fmt(cm, 2)}/unit\nBreak-Even Units: ${u}\nBreak-Even Revenue: ${fmt(u * num(v.p), 2)}`;
  });

  add('f9-eoq', 'EOQ (Economic Order Quantity)', 'Optimal inventory order size to minimize holding + ordering cost.', [
    { k: 'd', label: 'Annual Demand (units)', type: 'number', val: 12000 },
    { k: 's', label: 'Cost per Order', type: 'number', val: 500 },
    { k: 'h', label: 'Annual Holding Cost / Unit', type: 'number', val: 20 }
  ], (v) => {
    const d = Math.max(0, num(v.d)), s = Math.max(0, num(v.s)), h = num(v.h);
    if (h <= 0) return 'Holding cost must be > 0.';
    const eoq = Math.sqrt((2 * d * s) / h);
    return `Optimal EOQ: ${fmt(eoq, 1)} units\nOrders / Year: ${eoq > 0 ? fmt(d / eoq, 1) : 0}`;
  });

  add('f9-safety-stock', 'Inventory Safety Stock & Reorder Point', 'Calculate buffer stock and reorder trigger level.', [
    { k: 'avgD', label: 'Avg Daily Sales', type: 'number', val: 40 },
    { k: 'maxD', label: 'Max Daily Sales', type: 'number', val: 65 },
    { k: 'avgL', label: 'Avg Lead Time (days)', type: 'number', val: 7 },
    { k: 'maxL', label: 'Max Lead Time (days)', type: 'number', val: 11 }
  ], (v) => {
    const ss = Math.max(0, num(v.maxD) * num(v.maxL) - num(v.avgD) * num(v.avgL));
    const rop = num(v.avgD) * num(v.avgL) + ss;
    return `Safety Stock: ${fmt(ss, 0)} units\nReorder Point: ${fmt(rop, 0)} units`;
  });

  add('f9-freelance-rate', 'Freelance Hourly Rate Calculator', 'Back-calculate target hourly & project day rate from annual goal.', [
    { k: 'goal', label: 'Target Annual Income', type: 'number', val: 1200000 },
    { k: 'exp', label: 'Annual Business Expenses', type: 'number', val: 120000 },
    { k: 'tax', label: 'Tax Buffer (%)', type: 'number', val: 15 },
    { k: 'hrs', label: 'Billable Hours / Week', type: 'number', val: 25 },
    { k: 'wks', label: 'Working Weeks / Year', type: 'number', val: 48 }
  ], (v) => {
    const need = (Math.max(0, num(v.goal)) + Math.max(0, num(v.exp))) / Math.max(0.1, 1 - clamp(num(v.tax), 0, 80) / 100);
    const totalHrs = Math.max(1, num(v.hrs) * num(v.wks));
    const hr = need / totalHrs;
    return `Gross Revenue Needed: ${fmt(need, 0)}/yr\nHourly Rate: ${fmt(hr, 0)}/hr\nDay Rate (6 hrs): ${fmt(hr * 6, 0)}`;
  });

  add('f9-bill-split', 'Bill Split + Tip + Tax', 'Split a restaurant or trip bill cleanly across friends.', [
    { k: 'bill', label: 'Subtotal', type: 'number', val: 2400 },
    { k: 'tax', label: 'Tax / GST (%)', type: 'number', val: 5 },
    { k: 'tip', label: 'Tip (%)', type: 'number', val: 10 },
    { k: 'ppl', label: 'People', type: 'number', val: 4 }
  ], (v) => {
    const b = Math.max(0, num(v.bill)), tax = b * num(v.tax) / 100, tip = b * num(v.tip) / 100;
    const tot = b + tax + tip, ppl = Math.max(1, Math.floor(num(v.ppl)));
    return `Tax: ${fmt(tax, 2)} | Tip: ${fmt(tip, 2)}\nGrand Total: ${fmt(tot, 2)}\nPer Person (${ppl}): ${fmt(tot / ppl, 2)}`;
  });

  add('f9-salary-hourly', 'Annual Salary ↔ Hourly / Monthly', 'Convert annual CTC to monthly, weekly, daily, and hourly pay.', [
    { k: 'ann', label: 'Annual Salary', type: 'number', val: 600000 },
    { k: 'hrs', label: 'Hours / Week', type: 'number', val: 40 }
  ], (v) => {
    const a = Math.max(0, num(v.ann)), hrs = Math.max(1, num(v.hrs));
    return `Monthly: ${fmt(a / 12, 2)}\nWeekly: ${fmt(a / 52, 2)}\nDaily (5d): ${fmt(a / 260, 2)}\nHourly: ${fmt(a / (hrs * 52), 2)}`;
  });

  add('f9-discount-stack', 'Stacked Discount Calculator', 'True combined discount when applying two sequential promos.', [
    { k: 'price', label: 'Original Price', type: 'number', val: 2000 },
    { k: 'd1', label: 'Discount 1 (%)', type: 'number', val: 20 },
    { k: 'd2', label: 'Extra Discount 2 (%)', type: 'number', val: 10 }
  ], (v) => {
    const p = Math.max(0, num(v.price)), d1 = num(v.d1) / 100, d2 = num(v.d2) / 100;
    const finalP = p * (1 - d1) * (1 - d2);
    const eff = p > 0 ? (1 - finalP / p) * 100 : 0;
    return `Final Price: ${fmt(finalP, 2)}\nTotal Saved: ${fmt(p - finalP, 2)}\nEffective Discount: ${fmt(eff, 2)}% (not ${fmt((d1+d2)*100, 1)}%)`;
  });

  add('f9-unit-price', 'Unit Price Comparison (A vs B)', 'Compare two pack sizes to find the better deal.', [
    { k: 'pa', label: 'Pack A Price', type: 'number', val: 180 }, { k: 'qa', label: 'Pack A Size', type: 'number', val: 500 },
    { k: 'pb', label: 'Pack B Price', type: 'number', val: 330 }, { k: 'qb', label: 'Pack B Size', type: 'number', val: 1000 }
  ], (v) => {
    const qa = num(v.qa), qb = num(v.qb);
    if (qa <= 0 || qb <= 0) return 'Pack sizes must be > 0.';
    const ua = num(v.pa) / qa, ub = num(v.pb) / qb;
    const winner = ua < ub ? 'Pack A is cheaper ✓' : ub < ua ? 'Pack B is cheaper ✓' : 'Identical unit price';
    return `Pack A: ${fmt(ua, 4)}/unit\nPack B: ${fmt(ub, 4)}/unit\nWinner: ${winner}`;
  });

  add('f9-fuel-cost', 'Road Trip Fuel Cost Split', 'Estimate fuel liters, total cost, and per-person split.', [
    { k: 'dist', label: 'Distance (km)', type: 'number', val: 300 },
    { k: 'mile', label: 'Mileage (km/L)', type: 'number', val: 18 },
    { k: 'price', label: 'Fuel Price (₹/L)', type: 'number', val: 105 },
    { k: 'ppl', label: 'Passengers', type: 'number', val: 4 }
  ], (v) => {
    const mile = num(v.mile), ppl = Math.max(1, Math.floor(num(v.ppl)));
    if (mile <= 0) return 'Mileage must be > 0.';
    const liters = Math.max(0, num(v.dist)) / mile;
    const cost = liters * Math.max(0, num(v.price));
    return `Fuel Needed: ${fmt(liters, 2)} L\nTotal Cost: ₹${fmt(cost, 2)}\nPer Person: ₹${fmt(cost / ppl, 2)}`;
  });

  add('f9-electricity-cost', 'Appliance Electricity Bill Estimator', 'Estimate kWh and monthly ₹ cost for any appliance.', [
    { k: 'watts', label: 'Power (Watts)', type: 'number', val: 1500 },
    { k: 'hrs', label: 'Hours / Day', type: 'number', val: 6 },
    { k: 'rate', label: 'Tariff (₹ / kWh)', type: 'number', val: 8 }
  ], (v) => {
    const kwhDay = (Math.max(0, num(v.watts)) * Math.max(0, num(v.hrs))) / 1000;
    const rate = Math.max(0, num(v.rate));
    return `Daily: ${fmt(kwhDay, 2)} kWh (₹${fmt(kwhDay * rate, 2)})\nMonthly (30d): ${fmt(kwhDay * 30, 2)} kWh (₹${fmt(kwhDay * 30 * rate, 2)})\nYearly: ₹${fmt(kwhDay * 365 * rate, 0)}`;
  });

  add('f9-ebitda-margin', 'EBITDA & Operating Margin', 'Quick income statement profitability check.', [
    { k: 'rev', label: 'Revenue', type: 'number', val: 500000 },
    { k: 'cogs', label: 'COGS', type: 'number', val: 200000 },
    { k: 'opex', label: 'Operating Expenses', type: 'number', val: 150000 },
    { k: 'da', label: 'Depreciation & Amort.', type: 'number', val: 30000 }
  ], (v) => {
    const rev = num(v.rev), gp = rev - num(v.cogs), ebit = gp - num(v.opex), ebitda = ebit + num(v.da);
    const pct = (x) => rev > 0 ? `${fmt(x / rev * 100, 1)}%` : 'N/A';
    return `Gross Profit: ${fmt(gp, 0)} (${pct(gp)})\nEBITDA: ${fmt(ebitda, 0)} (${pct(ebitda)})\nEBIT: ${fmt(ebit, 0)} (${pct(ebit)})`;
  });

  // --- Commerce, Depreciation & Ratios (20) ---
  add('f9-straight-line-dep', 'Straight-Line Depreciation', 'Compute annual depreciation and book value schedule.', [
    { k: 'cost', label: 'Asset Cost', type: 'number', val: 100000 },
    { k: 'salv', label: 'Salvage Value', type: 'number', val: 10000 },
    { k: 'life', label: 'Useful Life (Years)', type: 'number', val: 5 }
  ], (v) => {
    const cost = Math.max(0, num(v.cost)), salv = Math.max(0, num(v.salv)), life = Math.max(1, num(v.life));
    const ann = (cost - salv) / life;
    return `Annual Depreciation: ${fmt(ann, 2)}\nMonthly Depreciation: ${fmt(ann / 12, 2)}\nRate: ${cost > 0 ? fmt(ann / cost * 100, 2) + '%' : 'N/A'}`;
  });

  add('f9-wdv-dep', 'Declining Balance (WDV) Depreciation', 'Compute year-end book value using WDV rate.', [
    { k: 'cost', label: 'Asset Cost', type: 'number', val: 100000 },
    { k: 'rate', label: 'WDV Rate (% p.a.)', type: 'number', val: 20 },
    { k: 'yrs', label: 'Years', type: 'number', val: 5 }
  ], (v) => {
    let bv = Math.max(0, num(v.cost));
    const r = clamp(num(v.rate), 0, 100) / 100, yrs = clamp(Math.floor(num(v.yrs)), 0, 30);
    const lines = [];
    for (let i = 1; i <= Math.min(yrs, 10); i++) {
      const dep = bv * r; bv -= dep;
      lines.push(`Year ${i}: dep ${fmt(dep, 0)} | book ${fmt(bv, 0)}`);
    }
    return `Ending Book Value (${yrs} yrs): ${fmt(Math.max(0, num(v.cost)) * Math.pow(1 - r, yrs), 2)}\n` + lines.join('\n');
  });

  add('f9-roi-payback', 'ROI & Simple Payback Period', 'Evaluate investment return percentage and months to recover cost.', [
    { k: 'cost', label: 'Initial Investment', type: 'number', val: 50000 },
    { k: 'gain', label: 'Net Return / Profit', type: 'number', val: 18000 },
    { k: 'mo', label: 'Monthly Cash Benefit', type: 'number', val: 5000 }
  ], (v) => {
    const c = num(v.cost), g = num(v.gain), mo = num(v.mo);
    return `ROI: ${c > 0 ? fmt(g / c * 100, 2) + '%' : 'N/A'}\nPayback: ${mo > 0 ? fmt(c / mo, 1) + ' months' : 'N/A'}`;
  });

  add('f9-npv-3yr', 'NPV Calculator (Up to 5 Cash Flows)', 'Net Present Value from initial outflow and annual inflows.', [
    { k: 'inv', label: 'Initial Investment', type: 'number', val: 100000 },
    { k: 'r', label: 'Discount Rate (%)', type: 'number', val: 10 },
    { k: 'cfs', label: 'Annual Cash Flows (comma)', type: 'text', val: '35000, 40000, 45000, 30000' }
  ], (v) => {
    const inv = Math.max(0, num(v.inv)), r = num(v.r) / 100;
    const cfs = String(v.cfs || '').split(/[\s,;]+/).map(parseFloat).filter(Number.isFinite);
    const pv = cfs.reduce((s, cf, i) => s + cf / Math.pow(1 + r, i + 1), 0);
    return `PV of Inflows: ${fmt(pv, 2)}\nNPV: ${fmt(pv - inv, 2)} (${pv >= inv ? 'Accept ✓' : 'Reject'})`;
  });

  add('f9-current-ratio', 'Current & Quick Liquidity Ratio', 'Measure short-term debt coverage health.', [
    { k: 'ca', label: 'Current Assets', type: 'number', val: 500000 },
    { k: 'inv', label: 'Inventory', type: 'number', val: 150000 },
    { k: 'cl', label: 'Current Liabilities', type: 'number', val: 250000 }
  ], (v) => {
    const cl = num(v.cl);
    if (cl <= 0) return 'Current liabilities must be > 0.';
    const cr = num(v.ca) / cl, qr = (num(v.ca) - num(v.inv)) / cl;
    return `Current Ratio: ${fmt(cr, 2)}\nQuick Ratio: ${fmt(qr, 2)}`;
  });

  add('f9-debt-equity', 'Debt-to-Equity & Equity Ratio', 'Check business leverage ratio.', [
    { k: 'debt', label: 'Total Debt', type: 'number', val: 300000 },
    { k: 'eq', label: 'Shareholder Equity', type: 'number', val: 700000 }
  ], (v) => {
    const d = Math.max(0, num(v.debt)), e = num(v.eq);
    return `D/E Ratio: ${e > 0 ? fmt(d / e, 2) : 'N/A'}\nDebt Share: ${d + e > 0 ? fmt(d / (d + e) * 100, 1) + '%' : 'N/A'}`;
  });

  add('f9-roe-roa', 'ROE & ROA Calculator', 'Return on Equity and Return on Assets.', [
    { k: 'ni', label: 'Net Income', type: 'number', val: 120000 },
    { k: 'eq', label: 'Total Equity', type: 'number', val: 600000 },
    { k: 'as', label: 'Total Assets', type: 'number', val: 1000000 }
  ], (v) => {
    const ni = num(v.ni), eq = num(v.eq), as = num(v.as);
    return `ROE: ${eq > 0 ? fmt(ni / eq * 100, 2) + '%' : 'N/A'}\nROA: ${as > 0 ? fmt(ni / as * 100, 2) + '%' : 'N/A'}`;
  });

  add('f9-working-cap', 'Working Capital & Days Cash', 'Net working capital and days of operating expenses covered.', [
    { k: 'ca', label: 'Current Assets', type: 'number', val: 400000 },
    { k: 'cl', label: 'Current Liabilities', type: 'number', val: 220000 }
  ], (v) => {
    const wc = num(v.ca) - num(v.cl);
    return `Net Working Capital: ${fmt(wc, 2)}\nStatus: ${wc >= 0 ? 'Healthy positive ✓' : 'Negative working capital'}`;
  });

  add('f9-dso', 'DSO (Days Sales Outstanding)', 'Average days to collect customer invoices.', [
    { k: 'ar', label: 'Accounts Receivable', type: 'number', val: 150000 },
    { k: 'sales', label: 'Credit Sales', type: 'number', val: 900000 },
    { k: 'days', label: 'Period (Days)', type: 'number', val: 365 }
  ], (v) => {
    const sales = num(v.sales);
    if (sales <= 0) return 'Credit sales must be > 0.';
    return `DSO: ${fmt((num(v.ar) / sales) * num(v.days, 365), 1)} days`;
  });

  add('f9-inventory-turn', 'Inventory Turnover & DIO', 'How many times stock sells and restocks per year.', [
    { k: 'cogs', label: 'Annual COGS', type: 'number', val: 800000 },
    { k: 'inv', label: 'Average Inventory', type: 'number', val: 160000 }
  ], (v) => {
    const inv = num(v.inv);
    if (inv <= 0) return 'Average inventory must be > 0.';
    const turn = num(v.cogs) / inv;
    return `Turnover: ${fmt(turn, 2)}× / year\nDays Inventory (DIO): ${turn > 0 ? fmt(365 / turn, 1) + ' days' : 'N/A'}`;
  });

  add('f9-apr-apy', 'APR to APY Effective Rate', 'Convert nominal APR into effective annual yield.', [
    { k: 'apr', label: 'Nominal APR (%)', type: 'number', val: 12 },
    { k: 'n', label: 'Compounds / Year', type: 'select', opts: ['12', '4', '365', '2', '1'], val: '12' }
  ], (v) => {
    const apr = num(v.apr) / 100, n = num(v.n, 12);
    const apy = (Math.pow(1 + apr / n, n) - 1) * 100;
    return `Effective APY: ${fmt(apy, 3)}%\nDifference vs APR: +${fmt(apy - apr * 100, 3)}%`;
  });

  add('f9-mortgage-dti', 'Debt-to-Income (DTI) Ratio', 'Check loan eligibility using monthly debt vs gross income.', [
    { k: 'debt', label: 'Total Monthly EMIs', type: 'number', val: 18000 },
    { k: 'inc', label: 'Gross Monthly Income', type: 'number', val: 60000 }
  ], (v) => {
    const inc = num(v.inc);
    if (inc <= 0) return 'Income must be > 0.';
    const dti = (num(v.debt) / inc) * 100;
    const band = dti <= 35 ? 'Strong ✓' : dti <= 43 ? 'Acceptable' : 'High risk';
    return `DTI Ratio: ${fmt(dti, 1)}%\nAssessment: ${band}`;
  });

  add('f9-rule-50-30-20', '50 / 30 / 20 Budget Splitter', 'Split monthly take-home income into Needs, Wants, and Savings.', [
    { k: 'inc', label: 'Monthly Income (₹)', type: 'number', val: 50000 }
  ], (v) => {
    const inc = Math.max(0, num(v.inc));
    return `50% Needs:   ₹${fmt(inc * 0.5, 0)}\n30% Wants:   ₹${fmt(inc * 0.3, 0)}\n20% Savings: ₹${fmt(inc * 0.2, 0)}`;
  });

  add('f9-credit-card-min', 'Credit Card Interest Estimator', 'Monthly interest cost on carried balance at APR %.', [
    { k: 'bal', label: 'Carried Balance (₹)', type: 'number', val: 50000 },
    { k: 'apr', label: 'Card APR (% p.a.)', type: 'number', val: 36 }
  ], (v) => {
    const bal = Math.max(0, num(v.bal)), apr = Math.max(0, num(v.apr));
    return `Monthly Rate: ${fmt(apr / 12, 2)}%\nInterest This Month: ₹${fmt(bal * apr / 1200, 2)}\nAnnualized Cost: ₹${fmt(bal * apr / 100, 2)}`;
  });

  add('f9-rent-vs-buy', 'Rent-to-Price Yield Check', 'Annual rental yield % and price-to-rent ratio.', [
    { k: 'price', label: 'Property Price', type: 'number', val: 5000000 },
    { k: 'rent', label: 'Monthly Rent', type: 'number', val: 20000 }
  ], (v) => {
    const p = num(v.price), r = Math.max(0, num(v.rent));
    if (p <= 0 || r <= 0) return 'Enter positive price and rent.';
    const yld = (r * 12 / p) * 100;
    const ptr = p / (r * 12);
    return `Gross Rental Yield: ${fmt(yld, 2)}%\nPrice-to-Rent Ratio: ${fmt(ptr, 1)}`;
  });

  add('f9-commission', 'Sales Commission Tier Calc', 'Compute base + percentage commission on sales.', [
    { k: 'base', label: 'Base Salary', type: 'number', val: 25000 },
    { k: 'sales', label: 'Closed Sales', type: 'number', val: 200000 },
    { k: 'rate', label: 'Commission (%)', type: 'number', val: 5 }
  ], (v) => {
    const comm = Math.max(0, num(v.sales)) * Math.max(0, num(v.rate)) / 100;
    return `Commission: ${fmt(comm, 2)}\nTotal Pay: ${fmt(Math.max(0, num(v.base)) + comm, 2)}`;
  });

  add('f9-late-fee', 'Invoice Late Fee Estimator', 'Daily simple interest penalty for overdue invoices.', [
    { k: 'amt', label: 'Invoice Amount', type: 'number', val: 25000 },
    { k: 'rate', label: 'Annual Late Rate (%)', type: 'number', val: 18 },
    { k: 'days', label: 'Days Overdue', type: 'number', val: 30 }
  ], (v) => {
    const amt = Math.max(0, num(v.amt)), rate = Math.max(0, num(v.rate)), days = Math.max(0, num(v.days));
    const fee = amt * (rate / 100) * (days / 365);
    return `Late Fee: ${fmt(fee, 2)}\nTotal Due: ${fmt(amt + fee, 2)}`;
  });

  add('f9-currency-fee', 'FX Markup Fee Checker', 'Hidden fee cost when converting currency at a spread.', [
    { k: 'amt', label: 'Amount (Foreign)', type: 'number', val: 1000 },
    { k: 'mid', label: 'Mid-Market Rate', type: 'number', val: 84.5 },
    { k: 'offered', label: 'Bank/App Rate', type: 'number', val: 82.0 }
  ], (v) => {
    const amt = Math.max(0, num(v.amt)), mid = num(v.mid), off = num(v.offered);
    const diff = Math.abs(mid - off) * amt;
    return `At Mid Rate: ${fmt(amt * mid, 2)}\nAt Offered Rate: ${fmt(amt * off, 2)}\nHidden FX Cost: ${fmt(diff, 2)} (${mid > 0 ? fmt(Math.abs(mid - off) / mid * 100, 2) + '%' : 'N/A'})`;
  });

  add('f9-stripe-fee', 'Payment Gateway Fee Calculator', 'Calculate net payout after % fee + fixed charge + GST.', [
    { k: 'amt', label: 'Gross Payment', type: 'number', val: 1000 },
    { k: 'pct', label: 'Fee (%)', type: 'number', val: 2 },
    { k: 'fix', label: 'Fixed Fee', type: 'number', val: 0 },
    { k: 'gst', label: 'GST on Fee (%)', type: 'number', val: 18 }
  ], (v) => {
    const amt = Math.max(0, num(v.amt));
    const fee = amt * Math.max(0, num(v.pct)) / 100 + Math.max(0, num(v.fix));
    const tax = fee * Math.max(0, num(v.gst)) / 100;
    return `Gateway Fee: ${fmt(fee, 2)}\nGST on Fee: ${fmt(tax, 2)}\nNet Payout: ${fmt(amt - fee - tax, 2)}`;
  });

  add('f9-revenue-goal', 'Daily Sales Needed for Goal', 'Break a monthly revenue target into daily orders & leads.', [
    { k: 'goal', label: 'Monthly Revenue Goal', type: 'number', val: 300000 },
    { k: 'aov', label: 'Avg Order Value', type: 'number', val: 1500 },
    { k: 'cr', label: 'Conversion Rate (%)', type: 'number', val: 2 }
  ], (v) => {
    const aov = num(v.aov), cr = num(v.cr) / 100;
    if (aov <= 0) return 'AOV must be > 0.';
    const orders = Math.ceil(Math.max(0, num(v.goal)) / aov);
    const visits = cr > 0 ? Math.ceil(orders / cr) : 0;
    return `Orders / Month: ${orders} (${fmt(orders / 30, 1)}/day)\nVisits Needed: ${visits} (${fmt(visits / 30, 0)}/day)`;
  });
})();
