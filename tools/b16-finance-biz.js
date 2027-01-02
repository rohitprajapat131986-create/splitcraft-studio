(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, numList } = window.B16_HELPERS;
  const add = window.B16_ADD;
  const G = 'Finance & Business';

  const emiVal = (P, annualPct, months) => {
    const r = annualPct / 1200;
    if (months <= 0) return 0;
    if (r === 0) return P / months;
    const f = Math.pow(1 + r, months);
    return P * r * f / (f - 1);
  };

  add({
    id: 'b16-gst-calc', group: G, cat: 'math', name: 'GST Inclusive / Exclusive Calculator',
    desc: 'Add or strip GST and split CGST, SGST, or IGST for India invoices.',
    fields: [
      { k: 'amt', l: 'Amount', t: 'number', v: 10000 },
      { k: 'rate', l: 'GST Rate (%)', t: 'select', v: '18', opts: ['0','5','12','18','28'] },
      { k: 'mode', l: 'Mode', t: 'select', v: 'excl', opts: [{v:'excl',l:'Add GST (Exclusive)'},{v:'incl',l:'Remove GST (Inclusive)'}] },
      { k: 'supply', l: 'Supply Type', t: 'select', v: 'intra', opts: [{v:'intra',l:'Intra-state (CGST+SGST)'},{v:'inter',l:'Inter-state (IGST)'}] }
    ],
    run: (v) => {
      const a = num(v.amt), r = num(v.rate);
      const base = v.mode === 'incl' ? safeDiv(a * 100, 100 + r) : a;
      const tax = base * r / 100;
      const total = base + tax;
      const split = v.supply === 'inter' ? `IGST (${r}%): ${fmt(tax, 2)}` : `CGST (${r/2}%): ${fmt(tax/2, 2)}\nSGST (${r/2}%): ${fmt(tax/2, 2)}`;
      return `Base Amount: ${fmt(base, 2)}\nGST Amount: ${fmt(tax, 2)}\n${split}\nTotal Payable: ${fmt(total, 2)}`;
    }
  });

  add({
    id: 'b16-vat-reverse', group: G, cat: 'math', name: 'Reverse VAT Calculator',
    desc: 'Extract net price and VAT amount from a VAT-inclusive gross total.',
    fields: [{ k: 'gross', l: 'Gross Price (incl. VAT)', t: 'number', v: 1200 }, { k: 'rate', l: 'VAT Rate (%)', t: 'number', v: 20 }],
    run: (v) => {
      const g = num(v.gross), r = num(v.rate);
      const net = safeDiv(g, 1 + r / 100);
      return `Net Price: ${fmt(net, 2)}\nVAT (${r}%): ${fmt(g - net, 2)}\nGross Price: ${fmt(g, 2)}`;
    }
  });

  add({
    id: 'b16-tds-estimator', group: G, cat: 'math', name: 'India TDS Deduction Estimator',
    desc: 'Estimate TDS deduction and net payout under common Indian tax sections.',
    fields: [
      { k: 'amt', l: 'Invoice / Payment Amount', t: 'number', v: 50000 },
      { k: 'sec', l: 'Section Rate', t: 'select', v: '10', opts: [
        {v:'1',l:'194C Individual Contractor (1%)'},{v:'2',l:'194C Company Contractor (2%)'},
        {v:'5',l:'194H Commission / Brokerage (5%)'},{v:'10',l:'194J Professional Fees (10%)'},
        {v:'2',l:'194J Technical Fees (2%)'},{v:'10',l:'194I Building Rent (10%)'}
      ]},
      { k: 'noPan', l: 'PAN Provided?', t: 'select', v: 'yes', opts: [{v:'yes',l:'Yes (normal rate)'},{v:'no',l:'No (20% under 206AA)'}] }
    ],
    run: (v) => {
      const a = num(v.amt);
      const r = v.noPan === 'no' ? Math.max(20, num(v.sec)) : num(v.sec);
      const tds = a * r / 100;
      return `Applied TDS Rate: ${r}%\nTDS Deducted: ${fmt(tds, 2)}\nNet Payout: ${fmt(a - tds, 2)}`;
    }
  });

  add({
    id: 'b16-gst-cess', group: G, cat: 'math', name: 'GST + Compensation Cess Calculator',
    desc: 'Calculate GST plus ad-valorem compensation cess on luxury/sin goods.',
    fields: [
      { k: 'base', l: 'Taxable Value', t: 'number', v: 1000000 },
      { k: 'gst', l: 'GST Rate (%)', t: 'number', v: 28 },
      { k: 'cess', l: 'Cess Rate (%)', t: 'number', v: 15 }
    ],
    run: (v) => {
      const b = num(v.base), g = b * num(v.gst) / 100, c = b * num(v.cess) / 100;
      return `Taxable Value: ${fmt(b, 2)}\nGST (${v.gst}%): ${fmt(g, 2)}\nCess (${v.cess}%): ${fmt(c, 2)}\nTotal Tax: ${fmt(g + c, 2)}\nInvoice Total: ${fmt(b + g + c, 2)}`;
    }
  });

  add({
    id: 'b16-invoice-line', group: G, cat: 'math', name: 'Invoice Line Item Total',
    desc: 'Compute line subtotal, line discount, tax, and final line amount.',
    fields: [
      { k: 'qty', l: 'Quantity', t: 'number', v: 12 },
      { k: 'price', l: 'Unit Price', t: 'number', v: 450 },
      { k: 'disc', l: 'Discount (%)', t: 'number', v: 10 },
      { k: 'tax', l: 'Tax (%)', t: 'number', v: 18 }
    ],
    run: (v) => {
      const sub = num(v.qty) * num(v.price);
      const disc = sub * num(v.disc) / 100;
      const taxable = sub - disc;
      const tax = taxable * num(v.tax) / 100;
      return `Subtotal: ${fmt(sub, 2)}\nDiscount: -${fmt(disc, 2)}\nTaxable: ${fmt(taxable, 2)}\nTax: +${fmt(tax, 2)}\nLine Total: ${fmt(taxable + tax, 2)}`;
    }
  });

  add({
    id: 'b16-trade-discount-chain', group: G, cat: 'math', name: 'Successive Trade Discount Calculator',
    desc: 'Compute final price and single equivalent discount for stacked discounts.',
    fields: [{ k: 'price', l: 'List Price', t: 'number', v: 5000 }, { k: 'discounts', l: 'Discounts % (comma separated)', t: 'text', v: '20, 10, 5' }],
    run: (v) => {
      const list = num(v.price);
      const ds = numList(v.discounts);
      let net = list;
      ds.forEach((d) => { net *= (1 - d / 100); });
      const eq = list > 0 ? (1 - net / list) * 100 : 0;
      return `List Price: ${fmt(list, 2)}\nFinal Price: ${fmt(net, 2)}\nTotal Saved: ${fmt(list - net, 2)}\nSingle Equivalent Discount: ${fmt(eq, 2)}%`;
    }
  });

  add({
    id: 'b16-cash-discount-terms', group: G, cat: 'math', name: 'Early Payment Discount (2/10 Net 30)',
    desc: 'Calculate annualized cost of skipping early payment trade credit discounts.',
    fields: [
      { k: 'invoice', l: 'Invoice Amount', t: 'number', v: 25000 },
      { k: 'discPct', l: 'Discount (%)', t: 'number', v: 2 },
      { k: 'discDays', l: 'Discount Window (days)', t: 'number', v: 10 },
      { k: 'netDays', l: 'Full Payment Due (days)', t: 'number', v: 30 }
    ],
    run: (v) => {
      const inv = num(v.invoice), d = num(v.discPct), days = Math.max(1, num(v.netDays) - num(v.discDays));
      const saving = inv * d / 100;
      const apr = safeDiv(d, 100 - d) * safeDiv(365, days) * 100;
      return `Discount Saving: ${fmt(saving, 2)}\nPay Early Amount: ${fmt(inv - saving, 2)}\nImplied Annualized Rate (if skipped): ${fmt(apr, 2)}%`;
    }
  });

  add({
    id: 'b16-markup-vs-margin', group: G, cat: 'math', name: 'Markup vs Gross Margin Converter',
    desc: 'Convert seamlessly between markup percentage and gross margin percentage.',
    fields: [{ k: 'cost', l: 'Unit Cost', t: 'number', v: 400 }, { k: 'price', l: 'Selling Price', t: 'number', v: 600 }],
    run: (v) => {
      const c = num(v.cost), p = num(v.price), prof = p - c;
      const markup = safeDiv(prof, c) * 100;
      const margin = safeDiv(prof, p) * 100;
      return `Gross Profit: ${fmt(prof, 2)}\nMarkup % (of cost): ${fmt(markup, 2)}%\nGross Margin % (of price): ${fmt(margin, 2)}%`;
    }
  });

  add({
    id: 'b16-target-selling-price', group: G, cat: 'math', name: 'Target Margin Selling Price',
    desc: 'Find the selling price needed to hit a target gross margin percentage.',
    fields: [{ k: 'cost', l: 'Total Unit Cost', t: 'number', v: 750 }, { k: 'margin', l: 'Target Margin (%)', t: 'number', v: 35 }],
    run: (v) => {
      const c = num(v.cost), m = clamp(num(v.margin), 0, 99.9);
      const price = safeDiv(c, 1 - m / 100);
      return `Required Selling Price: ${fmt(price, 2)}\nProfit per Unit: ${fmt(price - c, 2)}\nEquivalent Markup: ${fmt(safeDiv(price - c, c) * 100, 2)}%`;
    }
  });

  add({
    id: 'b16-wholesale-retail', group: G, cat: 'math', name: 'Keystone & Wholesale Pricing',
    desc: 'Compute manufacturer, wholesale, and retail price tiers from unit COGS.',
    fields: [
      { k: 'cogs', l: 'Unit COGS', t: 'number', v: 200 },
      { k: 'wMargin', l: 'Manufacturer Margin (%)', t: 'number', v: 40 },
      { k: 'rMargin', l: 'Retailer Margin (%)', t: 'number', v: 50 }
    ],
    run: (v) => {
      const c = num(v.cogs);
      const wh = safeDiv(c, 1 - clamp(num(v.wMargin), 0, 95) / 100);
      const ret = safeDiv(wh, 1 - clamp(num(v.rMargin), 0, 95) / 100);
      return `COGS: ${fmt(c, 2)}\nWholesale Price: ${fmt(wh, 2)} (profit ${fmt(wh - c, 2)})\nSuggested Retail (MSRP): ${fmt(ret, 2)} (retailer profit ${fmt(ret - wh, 2)})`;
    }
  });

  add({
    id: 'b16-sales-commission', group: G, cat: 'math', name: 'Tiered Sales Commission Calculator',
    desc: 'Calculate sales rep commission with base rate and accelerator tier above quota.',
    fields: [
      { k: 'sales', l: 'Total Sales Closed', t: 'number', v: 180000 },
      { k: 'quota', l: 'Monthly Quota', t: 'number', v: 100000 },
      { k: 'baseRate', l: 'Base Rate (%)', t: 'number', v: 6 },
      { k: 'accelRate', l: 'Accelerator Rate Above Quota (%)', t: 'number', v: 10 }
    ],
    run: (v) => {
      const s = num(v.sales), q = num(v.quota), br = num(v.baseRate) / 100, ar = num(v.accelRate) / 100;
      const basePart = Math.min(s, q) * br;
      const overPart = Math.max(0, s - q) * ar;
      return `Attainment: ${fmt(safeDiv(s, q) * 100, 1)}%\nBase Commission: ${fmt(basePart, 2)}\nAccelerator Commission: ${fmt(overPart, 2)}\nTotal Commission: ${fmt(basePart + overPart, 2)}`;
    }
  });

  add({
    id: 'b16-emi-compare', group: G, cat: 'math', name: 'Loan EMI Compare (Offer A vs B)',
    desc: 'Side-by-side monthly EMI, total interest, and total cost comparison for two loans.',
    fields: [
      { k: 'p1', l: 'Loan A Principal', t: 'number', v: 2500000 }, { k: 'r1', l: 'Loan A Rate (%)', t: 'number', v: 8.5 }, { k: 'm1', l: 'Loan A Tenure (months)', t: 'number', v: 240 },
      { k: 'p2', l: 'Loan B Principal', t: 'number', v: 2500000 }, { k: 'r2', l: 'Loan B Rate (%)', t: 'number', v: 9.1 }, { k: 'm2', l: 'Loan B Tenure (months)', t: 'number', v: 180 }
    ],
    run: (v) => {
      const e1 = emiVal(num(v.p1), num(v.r1), num(v.m1)), t1 = e1 * num(v.m1), i1 = t1 - num(v.p1);
      const e2 = emiVal(num(v.p2), num(v.r2), num(v.m2)), t2 = e2 * num(v.m2), i2 = t2 - num(v.p2);
      const better = t1 <= t2 ? 'Offer A saves ' + fmt(t2 - t1, 0) : 'Offer B saves ' + fmt(t1 - t2, 0);
      return `Offer A: EMI ${fmt(e1, 2)} | Interest ${fmt(i1, 0)} | Total ${fmt(t1, 0)}\nOffer B: EMI ${fmt(e2, 2)} | Interest ${fmt(i2, 0)} | Total ${fmt(t2, 0)}\nVerdict: ${better} overall`;
    }
  });

  add({
    id: 'b16-loan-prepay', group: G, cat: 'math', name: 'Loan Prepayment Savings Calculator',
    desc: 'Estimate months shaved off and interest saved with extra monthly payments.',
    fields: [
      { k: 'p', l: 'Outstanding Principal', t: 'number', v: 2000000 },
      { k: 'r', l: 'Annual Rate (%)', t: 'number', v: 9 },
      { k: 'm', l: 'Remaining Months', t: 'number', v: 180 },
      { k: 'extra', l: 'Extra Monthly Payment', t: 'number', v: 5000 }
    ],
    run: (v) => {
      const P = num(v.p), r = num(v.r) / 1200, m = Math.max(1, Math.round(num(v.m))), extra = Math.max(0, num(v.extra));
      const baseEmi = emiVal(P, num(v.r), m);
      const baseInt = baseEmi * m - P;
      let bal = P, k = 0, intPaid = 0;
      while (bal > 0.01 && k < 1200) {
        const interest = bal * r;
        const pay = Math.min(bal + interest, baseEmi + extra);
        intPaid += interest;
        bal -= (pay - interest);
        k++;
      }
      return `Regular EMI: ${fmt(baseEmi, 2)}\nOriginal Tenure: ${m} months | Interest: ${fmt(baseInt, 0)}\nNew Tenure: ${k} months | Interest: ${fmt(intPaid, 0)}\nSaved: ${m - k} months & ${fmt(baseInt - intPaid, 0)} in interest`;
    }
  });

  add({
    id: 'b16-flat-to-reducing', group: G, cat: 'math', name: 'Flat Rate to Reducing Rate Converter',
    desc: 'Find the true effective reducing-balance APR hidden inside a flat loan rate.',
    fields: [
      { k: 'p', l: 'Loan Amount', t: 'number', v: 500000 },
      { k: 'flat', l: 'Flat Annual Rate (%)', t: 'number', v: 10 },
      { k: 'years', l: 'Tenure (years)', t: 'number', v: 3 }
    ],
    run: (v) => {
      const P = num(v.p), f = num(v.flat) / 100, n = Math.max(1, Math.round(num(v.years) * 12));
      const totalInt = P * f * (n / 12);
      const emi = (P + totalInt) / n;
      let lo = 0, hi = 100;
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (emiVal(P, mid, n) > emi) hi = mid; else lo = mid;
      }
      return `Monthly EMI: ${fmt(emi, 2)}\nTotal Interest: ${fmt(totalInt, 2)}\nTrue Reducing APR: ~${fmt((lo + hi) / 2, 2)}%`;
    }
  });

  add({
    id: 'b16-credit-card-payoff', group: G, cat: 'math', name: 'Credit Card Payoff Time',
    desc: 'Calculate months and total interest needed to clear a revolving card balance.',
    fields: [
      { k: 'bal', l: 'Current Balance', t: 'number', v: 60000 },
      { k: 'apr', l: 'Card APR (%)', t: 'number', v: 36 },
      { k: 'pay', l: 'Monthly Payment', t: 'number', v: 5000 }
    ],
    run: (v) => {
      let b = num(v.bal);
      const r = num(v.apr) / 1200, pay = num(v.pay);
      if (pay <= b * r) return `Payment (${fmt(pay, 2)}) does not cover monthly interest (${fmt(b * r, 2)}). Balance will grow indefinitely.`;
      let m = 0, totInt = 0;
      while (b > 0.01 && m < 600) {
        const i = b * r;
        totInt += i;
        b = b + i - pay;
        m++;
      }
      return `Months to Pay Off: ${m} (${fmt(m / 12, 1)} yrs)\nTotal Interest Paid: ${fmt(totInt, 2)}\nTotal Outflow: ${fmt(num(v.bal) + totInt, 2)}`;
    }
  });

  add({
    id: 'b16-ltv-ratio', group: G, cat: 'math', name: 'Loan-to-Value (LTV) Ratio',
    desc: 'Compute mortgage or auto loan LTV ratio and down payment percentage.',
    fields: [{ k: 'loan', l: 'Loan Amount', t: 'number', v: 4000000 }, { k: 'val', l: 'Property / Asset Value', t: 'number', v: 5500000 }],
    run: (v) => {
      const l = num(v.loan), val = num(v.val), ltv = safeDiv(l, val) * 100;
      return `LTV Ratio: ${fmt(ltv, 2)}%\nDown Payment: ${fmt(val - l, 2)} (${fmt(100 - ltv, 2)}%)\nRisk Tier: ${ltv <= 75 ? 'Conservative' : ltv <= 85 ? 'Standard' : 'High LTV'}`;
    }
  });

  add({
    id: 'b16-dscr-calc', group: G, cat: 'math', name: 'DSCR (Debt Service Coverage Ratio)',
    desc: 'Check whether business or rental NOI comfortably covers annual debt payments.',
    fields: [{ k: 'noi', l: 'Annual NOI', t: 'number', v: 1800000 }, { k: 'debt', l: 'Annual Debt Service', t: 'number', v: 1200000 }],
    run: (v) => {
      const d = safeDiv(num(v.noi), num(v.debt));
      return `DSCR: ${fmt(d, 2)}x\nSurplus Cash Flow: ${fmt(num(v.noi) - num(v.debt), 2)}\nLender View: ${d >= 1.25 ? 'Strong coverage (>=1.25x)' : d >= 1 ? 'Tight coverage' : 'Negative coverage'}`;
    }
  });

  add({
    id: 'b16-foir-calc', group: G, cat: 'math', name: 'FOIR Loan Eligibility Estimator',
    desc: 'Estimate maximum new EMI capacity based on Fixed Obligation to Income Ratio.',
    fields: [
      { k: 'inc', l: 'Monthly Net Income', t: 'number', v: 120000 },
      { k: 'oblig', l: 'Existing Monthly EMIs', t: 'number', v: 20000 },
      { k: 'foir', l: 'Max FOIR (%)', t: 'number', v: 50 }
    ],
    run: (v) => {
      const inc = num(v.inc), ob = num(v.oblig), maxCap = inc * num(v.foir) / 100;
      const avail = Math.max(0, maxCap - ob);
      return `Current FOIR: ${fmt(safeDiv(ob, inc) * 100, 1)}%\nTotal EMI Cap: ${fmt(maxCap, 2)}\nAvailable for New EMI: ${fmt(avail, 2)}`;
    }
  });

  add({
    id: 'b16-balance-transfer', group: G, cat: 'math', name: 'Loan Balance Transfer Break-Even',
    desc: 'Check how many months it takes to recover refinancing fees via lower EMI.',
    fields: [
      { k: 'oldEmi', l: 'Current Monthly EMI', t: 'number', v: 28000 },
      { k: 'newEmi', l: 'New Monthly EMI', t: 'number', v: 25800 },
      { k: 'fee', l: 'Processing / Transfer Fees', t: 'number', v: 18000 }
    ],
    run: (v) => {
      const save = num(v.oldEmi) - num(v.newEmi);
      if (save <= 0) return `New EMI is not lower than current EMI. Balance transfer loses ${fmt(-save, 2)}/month.`;
      const be = safeDiv(num(v.fee), save);
      return `Monthly EMI Savings: ${fmt(save, 2)}\nBreak-Even Period: ${fmt(be, 1)} months\n1-Year Net Gain: ${fmt(save * 12 - num(v.fee), 2)}`;
    }
  });

  add({
    id: 'b16-overdraft-interest', group: G, cat: 'math', name: 'Overdraft / Daily Interest Calculator',
    desc: 'Compute simple daily interest charged on an overdraft balance.',
    fields: [{ k: 'amt', l: 'Overdrawn Amount', t: 'number', v: 150000 }, { k: 'rate', l: 'Annual Rate (%)', t: 'number', v: 14 }, { k: 'days', l: 'Days Used', t: 'number', v: 22 }],
    run: (v) => {
      const a = num(v.amt), r = num(v.rate) / 100, d = num(v.days);
      const interest = a * r * d / 365;
      return `Daily Interest: ${fmt(a * r / 365, 2)}\nTotal Interest (${d} days): ${fmt(interest, 2)}\nTotal Repayment: ${fmt(a + interest, 2)}`;
    }
  });

  add({
    id: 'b16-breakeven-units', group: G, cat: 'math', name: 'Break-Even Point (Units & Revenue)',
    desc: 'Calculate break-even volume, revenue, and safety margin for any product.',
    fields: [
      { k: 'fixed', l: 'Fixed Costs', t: 'number', v: 250000 },
      { k: 'price', l: 'Price per Unit', t: 'number', v: 500 },
      { k: 'varCost', l: 'Variable Cost per Unit', t: 'number', v: 300 },
      { k: 'targetUnits', l: 'Expected Units Sold (optional)', t: 'number', v: 1800 }
    ],
    run: (v) => {
      const fc = num(v.fixed), p = num(v.price), vc = num(v.varCost), cm = p - vc;
      if (cm <= 0) return 'Unit price must exceed variable cost to break even.';
      const beUnits = fc / cm, beRev = beUnits * p;
      const mos = num(v.targetUnits) - beUnits;
      return `Contribution Margin/Unit: ${fmt(cm, 2)} (${fmt(safeDiv(cm, p) * 100, 1)}%)\nBreak-Even Units: ${fmt(Math.ceil(beUnits), 0)}\nBreak-Even Revenue: ${fmt(beRev, 2)}\nMargin of Safety: ${fmt(mos, 0)} units (${fmt(safeDiv(mos, num(v.targetUnits)) * 100, 1)}%)`;
    }
  });

  add({
    id: 'b16-operating-leverage', group: G, cat: 'math', name: 'Degree of Operating Leverage (DOL)',
    desc: 'Measure how sensitive operating income is to a percentage change in sales.',
    fields: [{ k: 'cm', l: 'Total Contribution Margin', t: 'number', v: 600000 }, { k: 'ebit', l: 'Operating Income (EBIT)', t: 'number', v: 250000 }],
    run: (v) => {
      const dol = safeDiv(num(v.cm), num(v.ebit));
      return `DOL: ${fmt(dol, 2)}x\nIf sales rise 10%, EBIT rises ~${fmt(dol * 10, 1)}%\nFixed Costs Implied: ${fmt(num(v.cm) - num(v.ebit), 2)}`;
    }
  });

  add({
    id: 'b16-roi-annualized', group: G, cat: 'math', name: 'ROI & Annualized ROI Calculator',
    desc: 'Compute total return on investment and annualized return rate.',
    fields: [{ k: 'inv', l: 'Initial Investment', t: 'number', v: 100000 }, { k: 'ret', l: 'Final Value', t: 'number', v: 145000 }, { k: 'years', l: 'Holding Period (years)', t: 'number', v: 2.5 }],
    run: (v) => {
      const i = num(v.inv), f = num(v.ret), y = Math.max(0.01, num(v.years));
      const roi = safeDiv(f - i, i) * 100;
      const ann = i > 0 && f > 0 ? (Math.pow(f / i, 1 / y) - 1) * 100 : 0;
      return `Net Profit: ${fmt(f - i, 2)}\nTotal ROI: ${fmt(roi, 2)}%\nAnnualized ROI (CAGR): ${fmt(ann, 2)}%`;
    }
  });

  add({
    id: 'b16-cagr-calc', group: G, cat: 'math', name: 'CAGR Calculator',
    desc: 'Compute Compound Annual Growth Rate between beginning and ending values.',
    fields: [{ k: 'start', l: 'Starting Value', t: 'number', v: 50000 }, { k: 'end', l: 'Ending Value', t: 'number', v: 120000 }, { k: 'n', l: 'Years', t: 'number', v: 5 }],
    run: (v) => {
      const s = num(v.start), e = num(v.end), n = Math.max(0.01, num(v.n));
      if (s <= 0 || e <= 0) return 'Starting and ending values must be positive.';
      const cagr = (Math.pow(e / s, 1 / n) - 1) * 100;
      return `CAGR: ${fmt(cagr, 2)}%\nAbsolute Growth: ${fmt(e - s, 2)} (${fmt((e / s - 1) * 100, 1)}%)\nMultiple: ${fmt(e / s, 2)}x`;
    }
  });

  add({
    id: 'b16-rule-of-72', group: G, cat: 'math', name: 'Rule of 72 Doubling Time',
    desc: 'Compare fast Rule of 72 doubling estimate with exact compounding math.',
    fields: [{ k: 'rate', l: 'Annual Return Rate (%)', t: 'number', v: 12 }],
    run: (v) => {
      const r = Math.max(0.01, num(v.rate));
      const approx = 72 / r;
      const exact = Math.log(2) / Math.log(1 + r / 100);
      return `Rule of 72 Estimate: ${fmt(approx, 2)} years\nExact Doubling Time: ${fmt(exact, 2)} years\nTripling Time (exact): ${fmt(Math.log(3) / Math.log(1 + r / 100), 2)} years`;
    }
  });

  add({
    id: 'b16-rule-of-40', group: G, cat: 'math', name: 'SaaS Rule of 40 Checker',
    desc: 'Evaluate SaaS health by combining revenue growth rate and profit margin.',
    fields: [{ k: 'growth', l: 'YoY Revenue Growth (%)', t: 'number', v: 32 }, { k: 'margin', l: 'EBITDA / FCF Margin (%)', t: 'number', v: 14 }],
    run: (v) => {
      const score = num(v.growth) + num(v.margin);
      return `Rule of 40 Score: ${fmt(score, 1)}%\nStatus: ${score >= 40 ? 'Healthy (meets Rule of 40)' : 'Below benchmark (<40%)'}`;
    }
  });

  add({
    id: 'b16-ltv-cac', group: G, cat: 'math', name: 'SaaS LTV, CAC & Payback Calculator',
    desc: 'Compute customer lifetime value, LTV:CAC ratio, and CAC payback months.',
    fields: [
      { k: 'arpu', l: 'Monthly ARPU', t: 'number', v: 1500 },
      { k: 'gm', l: 'Gross Margin (%)', t: 'number', v: 80 },
      { k: 'churn', l: 'Monthly Churn (%)', t: 'number', v: 3 },
      { k: 'cac', l: 'CAC (Acquisition Cost)', t: 'number', v: 12000 }
    ],
    run: (v) => {
      const gmArpu = num(v.arpu) * num(v.gm) / 100;
      const churn = Math.max(0.01, num(v.churn) / 100);
      const ltv = gmArpu / churn;
      const ratio = safeDiv(ltv, num(v.cac));
      const payback = safeDiv(num(v.cac), gmArpu);
      return `Customer Lifetime: ${fmt(1 / churn, 1)} months\nLTV: ${fmt(ltv, 2)}\nLTV : CAC Ratio: ${fmt(ratio, 2)}x\nCAC Payback: ${fmt(payback, 1)} months\nBenchmark: ${ratio >= 3 ? 'Strong (>=3x)' : ratio >= 1 ? 'Needs improvement' : 'Unsustainable'}`;
    }
  });

  add({
    id: 'b16-saas-nrr', group: G, cat: 'math', name: 'Net Revenue Retention (NRR)',
    desc: 'Compute SaaS Net Dollar Retention from expansion, contraction, and churn.',
    fields: [
      { k: 'start', l: 'Starting MRR', t: 'number', v: 500000 },
      { k: 'exp', l: 'Expansion MRR', t: 'number', v: 65000 },
      { k: 'cont', l: 'Contraction MRR', t: 'number', v: 15000 },
      { k: 'churn', l: 'Churned MRR', t: 'number', v: 20000 }
    ],
    run: (v) => {
      const s = num(v.start), e = s + num(v.exp) - num(v.cont) - num(v.churn);
      const nrr = safeDiv(e, s) * 100;
      const grr = safeDiv(s - num(v.cont) - num(v.churn), s) * 100;
      return `Ending Cohort MRR: ${fmt(e, 2)}\nNRR (Net Retention): ${fmt(nrr, 2)}%\nGRR (Gross Retention): ${fmt(grr, 2)}%`;
    }
  });

  add({
    id: 'b16-burn-runway', group: G, cat: 'math', name: 'Startup Burn Rate & Runway',
    desc: 'Estimate gross burn, net burn, and months of cash runway remaining.',
    fields: [
      { k: 'cash', l: 'Cash in Bank', t: 'number', v: 3000000 },
      { k: 'spend', l: 'Monthly Expenses (Gross Burn)', t: 'number', v: 420000 },
      { k: 'rev', l: 'Monthly Revenue', t: 'number', v: 170000 }
    ],
    run: (v) => {
      const net = num(v.spend) - num(v.rev);
      if (net <= 0) return `Cash-flow positive! Monthly surplus: ${fmt(-net, 2)} (infinite runway)`;
      const runway = safeDiv(num(v.cash), net);
      return `Net Monthly Burn: ${fmt(net, 2)}\nRunway: ${fmt(runway, 1)} months (${fmt(runway / 12, 2)} yrs)\nDefault Alive Note: ${runway >= 18 ? 'Comfortable (>18 mo)' : runway >= 12 ? 'Moderate (12-18 mo)' : 'Urgent (<12 mo)'}`;
    }
  });

  add({
    id: 'b16-ebitda-calc', group: G, cat: 'math', name: 'EBITDA & Profit Margin Suite',
    desc: 'Compute Gross Profit, EBITDA, EBIT, and Net Margin from P&L inputs.',
    fields: [
      { k: 'rev', l: 'Revenue', t: 'number', v: 1000000 },
      { k: 'cogs', l: 'COGS', t: 'number', v: 400000 },
      { k: 'opex', l: 'Operating Expenses (excl D&A)', t: 'number', v: 320000 },
      { k: 'da', l: 'Depreciation & Amortization', t: 'number', v: 50000 },
      { k: 'intTax', l: 'Interest & Taxes', t: 'number', v: 60000 }
    ],
    run: (v) => {
      const rev = num(v.rev), gp = rev - num(v.cogs), ebitda = gp - num(v.opex);
      const ebit = ebitda - num(v.da), net = ebit - num(v.intTax);
      return `Gross Profit: ${fmt(gp, 2)} (${fmt(safeDiv(gp, rev)*100, 1)}%)\nEBITDA: ${fmt(ebitda, 2)} (${fmt(safeDiv(ebitda, rev)*100, 1)}%)\nEBIT: ${fmt(ebit, 2)} (${fmt(safeDiv(ebit, rev)*100, 1)}%)\nNet Income: ${fmt(net, 2)} (${fmt(safeDiv(net, rev)*100, 1)}%)`;
    }
  });

  add({
    id: 'b16-arr-mrr', group: G, cat: 'math', name: 'MRR / ARR & Growth Projection',
    desc: 'Project SaaS ARR 12 months out given monthly compounded growth rate.',
    fields: [{ k: 'mrr', l: 'Current MRR', t: 'number', v: 250000 }, { k: 'growth', l: 'Monthly Growth (%)', t: 'number', v: 8 }],
    run: (v) => {
      const m = num(v.mrr), g = num(v.growth) / 100;
      const m12 = m * Math.pow(1 + g, 12);
      return `Current ARR: ${fmt(m * 12, 0)}\nProjected MRR (Month 12): ${fmt(m12, 0)}\nProjected ARR (Month 12): ${fmt(m12 * 12, 0)}\nAnnualized Growth: ${fmt((Math.pow(1 + g, 12) - 1) * 100, 1)}%`;
    }
  });

  add({
    id: 'b16-churn-annual', group: G, cat: 'math', name: 'Monthly to Annual Churn Converter',
    desc: 'Convert monthly logo or revenue churn rate into true compounded annual churn.',
    fields: [{ k: 'mChurn', l: 'Monthly Churn (%)', t: 'number', v: 3 }],
    run: (v) => {
      const mc = clamp(num(v.mChurn), 0, 99.9) / 100;
      const ann = (1 - Math.pow(1 - mc, 12)) * 100;
      return `Monthly Retention: ${fmt((1 - mc) * 100, 2)}%\nCompounded Annual Churn: ${fmt(ann, 2)}%\nAnnual Retention: ${fmt(100 - ann, 2)}%`;
    }
  });

  add({
    id: 'b16-roe-roa', group: G, cat: 'math', name: 'ROE, ROA & Equity Multiplier',
    desc: 'Evaluate return on equity, return on assets, and financial leverage.',
    fields: [{ k: 'ni', l: 'Net Income', t: 'number', v: 450000 }, { k: 'eq', l: 'Shareholders Equity', t: 'number', v: 2000000 }, { k: 'assets', l: 'Total Assets', t: 'number', v: 3500000 }],
    run: (v) => {
      const ni = num(v.ni), eq = num(v.eq), as = num(v.assets);
      return `ROE: ${fmt(safeDiv(ni, eq) * 100, 2)}%\nROA: ${fmt(safeDiv(ni, as) * 100, 2)}%\nEquity Multiplier: ${fmt(safeDiv(as, eq), 2)}x`;
    }
  });

  add({
    id: 'b16-liquidity-ratios', group: G, cat: 'math', name: 'Current & Quick Ratio Calculator',
    desc: 'Check short-term balance sheet liquidity ratios including acid-test quick ratio.',
    fields: [
      { k: 'ca', l: 'Current Assets', t: 'number', v: 1200000 },
      { k: 'inv', l: 'Inventory', t: 'number', v: 350000 },
      { k: 'cl', l: 'Current Liabilities', t: 'number', v: 600000 }
    ],
    run: (v) => {
      const cr = safeDiv(num(v.ca), num(v.cl));
      const qr = safeDiv(num(v.ca) - num(v.inv), num(v.cl));
      return `Working Capital: ${fmt(num(v.ca) - num(v.cl), 2)}\nCurrent Ratio: ${fmt(cr, 2)}x\nQuick (Acid-Test) Ratio: ${fmt(qr, 2)}x`;
    }
  });

  add({
    id: 'b16-cash-conv-cycle', group: G, cat: 'math', name: 'Cash Conversion Cycle (CCC)',
    desc: 'Compute DIO + DSO - DPO to measure how long cash is tied up in operations.',
    fields: [{ k: 'dio', l: 'DIO (Days Inventory)', t: 'number', v: 45 }, { k: 'dso', l: 'DSO (Days Receivable)', t: 'number', v: 35 }, { k: 'dpo', l: 'DPO (Days Payable)', t: 'number', v: 30 }],
    run: (v) => {
      const ccc = num(v.dio) + num(v.dso) - num(v.dpo);
      return `Cash Conversion Cycle: ${fmt(ccc, 1)} days\nStatus: ${ccc < 0 ? 'Negative CCC (cash collected before paying suppliers)' : ccc <= 45 ? 'Healthy efficiency' : 'Slow cash cycle'}`;
    }
  });

  add({
    id: 'b16-inventory-turnover', group: G, cat: 'math', name: 'Inventory Turnover & DIO',
    desc: 'Compute how many times stock sells per year and average days on shelf.',
    fields: [{ k: 'cogs', l: 'Annual COGS', t: 'number', v: 1800000 }, { k: 'avgInv', l: 'Average Inventory', t: 'number', v: 300000 }],
    run: (v) => {
      const t = safeDiv(num(v.cogs), num(v.avgInv));
      return `Inventory Turnover: ${fmt(t, 2)}x / year\nDays Inventory Outstanding: ${fmt(safeDiv(365, t), 1)} days`;
    }
  });

  add({
    id: 'b16-roic-calc', group: G, cat: 'math', name: 'ROIC (Return on Invested Capital)',
    desc: 'Calculate NOPAT divided by total invested capital (debt + equity - cash).',
    fields: [
      { k: 'ebit', l: 'EBIT', t: 'number', v: 800000 },
      { k: 'tax', l: 'Effective Tax Rate (%)', t: 'number', v: 25 },
      { k: 'cap', l: 'Invested Capital', t: 'number', v: 3200000 }
    ],
    run: (v) => {
      const nopat = num(v.ebit) * (1 - num(v.tax) / 100);
      return `NOPAT: ${fmt(nopat, 2)}\nROIC: ${fmt(safeDiv(nopat, num(v.cap)) * 100, 2)}%`;
    }
  });

  add({
    id: 'b16-debt-to-equity', group: G, cat: 'math', name: 'Debt-to-Equity & Debt Ratio',
    desc: 'Analyze balance sheet solvency from total liabilities, debt, and equity.',
    fields: [{ k: 'debt', l: 'Total Debt', t: 'number', v: 900000 }, { k: 'eq', l: 'Total Equity', t: 'number', v: 1500000 }],
    run: (v) => {
      const d = num(v.debt), e = num(v.eq);
      return `Debt-to-Equity: ${fmt(safeDiv(d, e), 2)}x\nDebt-to-Capital: ${fmt(safeDiv(d, d + e) * 100, 1)}%\nEquity Share: ${fmt(safeDiv(e, d + e) * 100, 1)}%`;
    }
  });

  add({
    id: 'b16-hourly-rate', group: G, cat: 'math', name: 'Freelance Hourly Rate Calculator',
    desc: 'Derive your minimum billable hourly rate from target income, taxes, and non-billable time.',
    fields: [
      { k: 'income', l: 'Target Annual Take-Home', t: 'number', v: 1200000 },
      { k: 'exp', l: 'Annual Business Expenses', t: 'number', v: 150000 },
      { k: 'tax', l: 'Estimated Tax Rate (%)', t: 'number', v: 20 },
      { k: 'billHrs', l: 'Billable Hours / Week', t: 'number', v: 25 },
      { k: 'weeks', l: 'Working Weeks / Year', t: 'number', v: 46 }
    ],
    run: (v) => {
      const grossNeeded = safeDiv(num(v.income) + num(v.exp), 1 - clamp(num(v.tax), 0, 60) / 100);
      const hrs = Math.max(1, num(v.billHrs) * num(v.weeks));
      const rate = grossNeeded / hrs;
      return `Gross Annual Revenue Needed: ${fmt(grossNeeded, 0)}\nTotal Billable Hours/Year: ${fmt(hrs, 0)}\nMinimum Hourly Rate: ${fmt(rate, 2)}/hr\nSuggested Day Rate (8h): ${fmt(rate * 8, 0)}`;
    }
  });

  add({
    id: 'b16-day-rate-salary', group: G, cat: 'math', name: 'Day Rate to Annual Salary Converter',
    desc: 'Convert a contractor day rate into equivalent annual, monthly, and hourly pay.',
    fields: [{ k: 'day', l: 'Day Rate', t: 'number', v: 8000 }, { k: 'days', l: 'Billable Days / Year', t: 'number', v: 220 }],
    run: (v) => {
      const ann = num(v.day) * num(v.days);
      return `Annual Gross: ${fmt(ann, 0)}\nMonthly Avg: ${fmt(ann / 12, 0)}\nWeekly Avg (5 days): ${fmt(num(v.day) * 5, 0)}\nHourly (8h day): ${fmt(num(v.day) / 8, 2)}`;
    }
  });

  add({
    id: 'b16-project-quote', group: G, cat: 'math', name: 'Project Quote Estimator with Buffer',
    desc: 'Build a fixed-fee client quote from estimated hours, rate, contingency, and tax.',
    fields: [
      { k: 'hrs', l: 'Estimated Hours', t: 'number', v: 60 },
      { k: 'rate', l: 'Hourly Rate', t: 'number', v: 1500 },
      { k: 'buf', l: 'Scope Buffer (%)', t: 'number', v: 20 },
      { k: 'tax', l: 'GST / Tax (%)', t: 'number', v: 18 }
    ],
    run: (v) => {
      const base = num(v.hrs) * num(v.rate);
      const withBuf = base * (1 + num(v.buf) / 100);
      const tax = withBuf * num(v.tax) / 100;
      return `Base Effort: ${fmt(base, 2)}\nWith ${v.buf}% Buffer: ${fmt(withBuf, 2)}\nTax (${v.tax}%): ${fmt(tax, 2)}\nClient Quote Total: ${fmt(withBuf + tax, 2)}`;
    }
  });

  add({
    id: 'b16-retainer-calc', group: G, cat: 'math', name: 'Monthly Retainer Discount Calculator',
    desc: 'Price a recurring monthly retainer with loyalty discount and effective hourly rate.',
    fields: [
      { k: 'hrs', l: 'Included Hours / Month', t: 'number', v: 40 },
      { k: 'rate', l: 'Standard Hourly Rate', t: 'number', v: 2000 },
      { k: 'disc', l: 'Retainer Discount (%)', t: 'number', v: 10 }
    ],
    run: (v) => {
      const std = num(v.hrs) * num(v.rate);
      const ret = std * (1 - num(v.disc) / 100);
      return `Standard Price: ${fmt(std, 2)}\nRetainer Fee: ${fmt(ret, 2)}/mo\nClient Saves: ${fmt(std - ret, 2)}/mo\nEffective Rate: ${fmt(safeDiv(ret, num(v.hrs)), 2)}/hr`;
    }
  });

  add({
    id: 'b16-dep-straight', group: G, cat: 'math', name: 'Straight-Line Depreciation Schedule',
    desc: 'Compute annual depreciation expense and ending book value year by year.',
    fields: [
      { k: 'cost', l: 'Asset Cost', t: 'number', v: 100000 },
      { k: 'salvage', l: 'Salvage Value', t: 'number', v: 10000 },
      { k: 'life', l: 'Useful Life (years)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const c = num(v.cost), s = num(v.salvage), n = Math.max(1, Math.round(num(v.life)));
      const ann = (c - s) / n;
      const lines = [`Annual Depreciation: ${fmt(ann, 2)} (${fmt(safeDiv(ann, c)*100, 2)}% of cost)`];
      let bv = c;
      for (let y = 1; y <= Math.min(n, 20); y++) {
        bv -= ann;
        lines.push(`Year ${y}: Dep ${fmt(ann, 2)} | Book Value ${fmt(bv, 2)}`);
      }
      return lines.join('\n');
    }
  });

  add({
    id: 'b16-dep-ddb', group: G, cat: 'math', name: 'Double-Declining Balance Depreciation',
    desc: 'Generate accelerated DDB depreciation schedule floored at salvage value.',
    fields: [
      { k: 'cost', l: 'Asset Cost', t: 'number', v: 100000 },
      { k: 'salvage', l: 'Salvage Value', t: 'number', v: 10000 },
      { k: 'life', l: 'Useful Life (years)', t: 'number', v: 5 }
    ],
    run: (v) => {
      let bv = num(v.cost);
      const s = num(v.salvage), n = Math.max(1, Math.round(num(v.life))), rate = 2 / n;
      const lines = [`DDB Rate: ${fmt(rate * 100, 2)}%`];
      for (let y = 1; y <= Math.min(n, 20); y++) {
        let dep = bv * rate;
        if (bv - dep < s) dep = Math.max(0, bv - s);
        bv -= dep;
        lines.push(`Year ${y}: Dep ${fmt(dep, 2)} | Book Value ${fmt(bv, 2)}`);
      }
      return lines.join('\n');
    }
  });

  add({
    id: 'b16-dep-syd', group: G, cat: 'math', name: 'Sum-of-Years-Digits Depreciation',
    desc: 'Calculate accelerated SYD depreciation per year.',
    fields: [
      { k: 'cost', l: 'Asset Cost', t: 'number', v: 100000 },
      { k: 'salvage', l: 'Salvage Value', t: 'number', v: 10000 },
      { k: 'life', l: 'Useful Life (years)', t: 'number', v: 5 }
    ],
    run: (v) => {
      const c = num(v.cost), s = num(v.salvage), n = Math.max(1, Math.round(num(v.life)));
      const syd = n * (n + 1) / 2, base = c - s;
      let bv = c;
      const lines = [`SYD Denominator: ${syd}`];
      for (let y = 1; y <= Math.min(n, 20); y++) {
        const dep = base * (n - y + 1) / syd;
        bv -= dep;
        lines.push(`Year ${y}: Dep ${fmt(dep, 2)} | Book Value ${fmt(bv, 2)}`);
      }
      return lines.join('\n');
    }
  });

  add({
    id: 'b16-dep-wdv', group: G, cat: 'math', name: 'WDV / Declining Balance Depreciation',
    desc: 'Compute Written-Down Value (WDV) depreciation at a fixed annual percentage.',
    fields: [{ k: 'cost', l: 'Asset Cost', t: 'number', v: 100000 }, { k: 'rate', l: 'WDV Rate (%)', t: 'number', v: 25 }, { k: 'years', l: 'Years', t: 'number', v: 5 }],
    run: (v) => {
      let bv = num(v.cost);
      const r = num(v.rate) / 100, n = Math.max(1, Math.min(20, Math.round(num(v.years))));
      const lines = [];
      for (let y = 1; y <= n; y++) {
        const dep = bv * r;
        bv -= dep;
        lines.push(`Year ${y}: Dep ${fmt(dep, 2)} | Ending WDV ${fmt(bv, 2)}`);
      }
      return lines.join('\n');
    }
  });

  add({
    id: 'b16-npv-calc', group: G, cat: 'math', name: 'NPV & Profitability Index Calculator',
    desc: 'Evaluate Net Present Value of an investment from initial outlay and future cash flows.',
    fields: [
      { k: 'initial', l: 'Initial Investment', t: 'number', v: 100000 },
      { k: 'rate', l: 'Discount Rate (%)', t: 'number', v: 10 },
      { k: 'cfs', l: 'Yearly Cash Flows (comma separated)', t: 'text', v: '30000, 35000, 40000, 45000' }
    ],
    run: (v) => {
      const init = num(v.initial), r = num(v.rate) / 100, cfs = numList(v.cfs);
      let pv = 0;
      cfs.forEach((cf, i) => { pv += cf / Math.pow(1 + r, i + 1); });
      const npv = pv - init, pi = safeDiv(pv, init);
      return `PV of Cash Flows: ${fmt(pv, 2)}\nNPV: ${fmt(npv, 2)}\nProfitability Index: ${fmt(pi, 2)}x\nDecision: ${npv >= 0 ? 'Accept (positive NPV)' : 'Reject (negative NPV)'}`;
    }
  });

  add({
    id: 'b16-payback-period', group: G, cat: 'math', name: 'Investment Payback Period',
    desc: 'Find how many years it takes to recover an initial investment.',
    fields: [{ k: 'initial', l: 'Initial Investment', t: 'number', v: 200000 }, { k: 'annual', l: 'Annual Net Cash Inflow', t: 'number', v: 65000 }],
    run: (v) => {
      const pb = safeDiv(num(v.initial), num(v.annual));
      return `Payback Period: ${fmt(pb, 2)} years (${fmt(pb * 12, 1)} months)`;
    }
  });

  add({
    id: 'b16-cap-rate', group: G, cat: 'math', name: 'Real Estate Cap Rate & Cash-on-Cash',
    desc: 'Calculate property capitalization rate and gross rental yield.',
    fields: [
      { k: 'price', l: 'Property Value', t: 'number', v: 8000000 },
      { k: 'rent', l: 'Monthly Gross Rent', t: 'number', v: 32000 },
      { k: 'exp', l: 'Annual Operating Expenses', t: 'number', v: 60000 }
    ],
    run: (v) => {
      const annRent = num(v.rent) * 12, noi = annRent - num(v.exp);
      return `Annual Gross Rent: ${fmt(annRent, 0)}\nNOI: ${fmt(noi, 0)}\nGross Rental Yield: ${fmt(safeDiv(annRent, num(v.price))*100, 2)}%\nCap Rate (Net Yield): ${fmt(safeDiv(noi, num(v.price))*100, 2)}%`;
    }
  });

  add({
    id: 'b16-inflation-adjust', group: G, cat: 'math', name: 'Inflation Purchasing Power Calculator',
    desc: 'See how inflation erodes today’s money or what future income equals today.',
    fields: [{ k: 'amt', l: 'Amount Today', t: 'number', v: 100000 }, { k: 'inf', l: 'Annual Inflation (%)', t: 'number', v: 6 }, { k: 'yrs', l: 'Years', t: 'number', v: 10 }],
    run: (v) => {
      const a = num(v.amt), r = num(v.inf) / 100, y = num(v.yrs);
      const needed = a * Math.pow(1 + r, y);
      const power = a / Math.pow(1 + r, y);
      return `Future Equivalent Needed: ${fmt(needed, 2)}\nReal Purchasing Power of ${fmt(a, 0)} in ${y} yrs: ${fmt(power, 2)}`;
    }
  });

  add({
    id: 'b16-tip-split', group: G, cat: 'math', name: 'Bill & Tip Split Calculator',
    desc: 'Split a restaurant or group bill evenly with optional tax and tip.',
    fields: [{ k: 'bill', l: 'Bill Subtotal', t: 'number', v: 4200 }, { k: 'tip', l: 'Tip (%)', t: 'number', v: 10 }, { k: 'people', l: 'Number of People', t: 'number', v: 5 }],
    run: (v) => {
      const b = num(v.bill), tip = b * num(v.tip) / 100, tot = b + tip, n = Math.max(1, Math.round(num(v.people)));
      return `Tip Amount: ${fmt(tip, 2)}\nGrand Total: ${fmt(tot, 2)}\nPer Person (${n}): ${fmt(tot / n, 2)}`;
    }
  });

  add({
    id: 'b16-sip-stepup', group: G, cat: 'math', name: 'Step-Up SIP Wealth Calculator',
    desc: 'Project SIP corpus with an annual percentage step-up contribution.',
    fields: [
      { k: 'sip', l: 'Starting Monthly SIP', t: 'number', v: 10000 },
      { k: 'step', l: 'Annual Step-Up (%)', t: 'number', v: 10 },
      { k: 'rate', l: 'Expected Annual Return (%)', t: 'number', v: 12 },
      { k: 'yrs', l: 'Years', t: 'number', v: 15 }
    ],
    run: (v) => {
      let sip = num(v.sip), bal = 0, invested = 0;
      const r = num(v.rate) / 1200, step = num(v.step) / 100, yrs = Math.max(1, Math.min(50, Math.round(num(v.yrs))));
      for (let y = 0; y < yrs; y++) {
        for (let m = 0; m < 12; m++) {
          bal = (bal + sip) * (1 + r);
          invested += sip;
        }
        sip *= (1 + step);
      }
      return `Total Invested: ${fmt(invested, 0)}\nEstimated Gains: ${fmt(bal - invested, 0)}\nFinal Corpus: ${fmt(bal, 0)}`;
    }
  });

  add({
    id: 'b16-dividend-yield', group: G, cat: 'math', name: 'Dividend Yield & DRIP Payout',
    desc: 'Calculate annual dividend yield and passive income from shares owned.',
    fields: [{ k: 'price', l: 'Share Price', t: 'number', v: 1500 }, { k: 'div', l: 'Annual Dividend / Share', t: 'number', v: 45 }, { k: 'shares', l: 'Shares Owned', t: 'number', v: 100 }],
    run: (v) => {
      const y = safeDiv(num(v.div), num(v.price)) * 100;
      const annual = num(v.div) * num(v.shares);
      return `Dividend Yield: ${fmt(y, 2)}%\nAnnual Income: ${fmt(annual, 2)}\nMonthly Avg Income: ${fmt(annual / 12, 2)}\nPortfolio Value: ${fmt(num(v.price) * num(v.shares), 2)}`;
    }
  });

  add({
    id: 'b16-stock-avg-price', group: G, cat: 'math', name: 'Stock Average Buy Price',
    desc: 'Calculate weighted average entry price across multiple buy lots.',
    fields: [
      { k: 'q1', l: 'Lot 1 Qty', t: 'number', v: 50 }, { k: 'p1', l: 'Lot 1 Price', t: 'number', v: 420 },
      { k: 'q2', l: 'Lot 2 Qty', t: 'number', v: 75 }, { k: 'p2', l: 'Lot 2 Price', t: 'number', v: 360 }
    ],
    run: (v) => {
      const q1 = num(v.q1), p1 = num(v.p1), q2 = num(v.q2), p2 = num(v.p2);
      const totQ = q1 + q2, totC = q1 * p1 + q2 * p2;
      return `Total Shares: ${fmt(totQ, 2)}\nTotal Cost: ${fmt(totC, 2)}\nAverage Buy Price: ${fmt(safeDiv(totC, totQ), 2)}`;
    }
  });

  add({
    id: 'b16-position-size', group: G, cat: 'math', name: 'Trading Position Size Calculator',
    desc: 'Size a trade strictly by account risk % and stop-loss distance.',
    fields: [
      { k: 'acct', l: 'Account Capital', t: 'number', v: 500000 },
      { k: 'risk', l: 'Risk per Trade (%)', t: 'number', v: 1 },
      { k: 'entry', l: 'Entry Price', t: 'number', v: 1000 },
      { k: 'stop', l: 'Stop-Loss Price', t: 'number', v: 960 }
    ],
    run: (v) => {
      const riskAmt = num(v.acct) * num(v.risk) / 100;
      const dist = Math.abs(num(v.entry) - num(v.stop));
      if (dist === 0) return 'Stop-loss price must differ from entry price.';
      const qty = Math.floor(riskAmt / dist);
      return `Max Risk Amount: ${fmt(riskAmt, 2)}\nRisk per Share: ${fmt(dist, 2)}\nMax Position Qty: ${qty} shares\nPosition Value: ${fmt(qty * num(v.entry), 2)}`;
    }
  });

  add({
    id: 'b16-risk-reward', group: G, cat: 'math', name: 'Trade Risk-to-Reward & Expectancy',
    desc: 'Compute R:R ratio and minimum win rate required to break even.',
    fields: [{ k: 'entry', l: 'Entry', t: 'number', v: 100 }, { k: 'stop', l: 'Stop Loss', t: 'number', v: 95 }, { k: 'target', l: 'Target', t: 'number', v: 115 }],
    run: (v) => {
      const risk = Math.abs(num(v.entry) - num(v.stop)), reward = Math.abs(num(v.target) - num(v.entry));
      const rr = safeDiv(reward, risk), beWin = safeDiv(1, 1 + rr) * 100;
      return `Risk: ${fmt(risk, 2)} | Reward: ${fmt(reward, 2)}\nRisk:Reward Ratio: 1 : ${fmt(rr, 2)}\nBreak-Even Win Rate: ${fmt(beWin, 1)}%`;
    }
  });

  add({
    id: 'b16-pe-ratio', group: G, cat: 'math', name: 'P/E, Earnings Yield & PEG Helper',
    desc: 'Compute Price-to-Earnings ratio, earnings yield, and PEG ratio.',
    fields: [{ k: 'price', l: 'Stock Price', t: 'number', v: 1200 }, { k: 'eps', l: 'Trailing EPS', t: 'number', v: 50 }, { k: 'growth', l: 'EPS Growth (%)', t: 'number', v: 18 }],
    run: (v) => {
      const pe = safeDiv(num(v.price), num(v.eps));
      const ey = safeDiv(num(v.eps), num(v.price)) * 100;
      const peg = safeDiv(pe, num(v.growth));
      return `P/E Ratio: ${fmt(pe, 2)}x\nEarnings Yield: ${fmt(ey, 2)}%\nPEG Ratio: ${fmt(peg, 2)}`;
    }
  });

  add({
    id: 'b16-emergency-fund', group: G, cat: 'math', name: 'Emergency Fund Goal Calculator',
    desc: 'Calculate your ideal safety buffer and monthly savings pace.',
    fields: [
      { k: 'exp', l: 'Monthly Essential Expenses', t: 'number', v: 45000 },
      { k: 'months', l: 'Target Months', t: 'number', v: 6 },
      { k: 'saved', l: 'Already Saved', t: 'number', v: 90000 },
      { k: 'monthly', l: 'Monthly Savings', t: 'number', v: 15000 }
    ],
    run: (v) => {
      const goal = num(v.exp) * num(v.months), gap = Math.max(0, goal - num(v.saved));
      const mo = gap > 0 ? safeDiv(gap, num(v.monthly)) : 0;
      return `Target Fund: ${fmt(goal, 0)}\nRemaining Gap: ${fmt(gap, 0)}\nTime to Goal: ${gap === 0 ? 'Goal already met!' : fmt(mo, 1) + ' months'}`;
    }
  });

  add({
    id: 'b16-budget-503020', group: G, cat: 'math', name: '50/30/20 Monthly Budget Split',
    desc: 'Split monthly take-home pay into Needs, Wants, and Savings buckets.',
    fields: [{ k: 'inc', l: 'Monthly Take-Home Income', t: 'number', v: 85000 }],
    run: (v) => {
      const i = num(v.inc);
      return `Needs (50%): ${fmt(i * 0.5, 2)}\nWants (30%): ${fmt(i * 0.3, 2)}\nSavings & Debt (20%): ${fmt(i * 0.2, 2)}`;
    }
  });

  add({
    id: 'b16-salary-hourly', group: G, cat: 'math', name: 'Annual Salary to Hourly / Monthly',
    desc: 'Break down annual CTC or gross salary into monthly, bi-weekly, daily, and hourly pay.',
    fields: [{ k: 'annual', l: 'Annual Salary', t: 'number', v: 1200000 }, { k: 'hrsWeek', l: 'Hours / Week', t: 'number', v: 40 }],
    run: (v) => {
      const a = num(v.annual), hw = Math.max(1, num(v.hrsWeek));
      return `Monthly: ${fmt(a / 12, 2)}\nBi-Weekly (26): ${fmt(a / 26, 2)}\nWeekly (52): ${fmt(a / 52, 2)}\nDaily (260 days): ${fmt(a / 260, 2)}\nHourly: ${fmt(a / (hw * 52), 2)}`;
    }
  });

  add({
    id: 'b16-currency-margin', group: G, cat: 'math', name: 'FX Conversion & Bank Markup Fee',
    desc: 'Find the hidden forex spread cost when converting currencies abroad or on cards.',
    fields: [
      { k: 'amt', l: 'Amount (Foreign)', t: 'number', v: 500 },
      { k: 'mid', l: 'Mid-Market Rate', t: 'number', v: 84 },
      { k: 'offered', l: 'Bank / Card Rate', t: 'number', v: 86.9 }
    ],
    run: (v) => {
      const a = num(v.amt), m = num(v.mid), o = num(v.offered);
      const fee = (o - m) * a;
      const pct = safeDiv(o - m, m) * 100;
      return `Fair Value: ${fmt(a * m, 2)}\nCharged Value: ${fmt(a * o, 2)}\nHidden FX Markup: ${fmt(fee, 2)} (${fmt(pct, 2)}%)`;
    }
  });

  add({
    id: 'b16-unit-price-compare', group: G, cat: 'math', name: 'Unit Price Deal Comparator',
    desc: 'Compare two pack sizes to see which offers the cheaper price per unit.',
    fields: [
      { k: 'p1', l: 'Pack A Price', t: 'number', v: 249 }, { k: 'q1', l: 'Pack A Size (g/ml/qty)', t: 'number', v: 500 },
      { k: 'p2', l: 'Pack B Price', t: 'number', v: 420 }, { k: 'q2', l: 'Pack B Size (g/ml/qty)', t: 'number', v: 900 }
    ],
    run: (v) => {
      const u1 = safeDiv(num(v.p1), num(v.q1)), u2 = safeDiv(num(v.p2), num(v.q2));
      const save = u1 < u2 ? safeDiv(u2 - u1, u2) * 100 : safeDiv(u1 - u2, u1) * 100;
      return `Pack A: ${fmt(u1, 4)} / unit\nPack B: ${fmt(u2, 4)} / unit\nWinner: ${u1 <= u2 ? 'Pack A' : 'Pack B'} (${fmt(save, 1)}% cheaper per unit)`;
    }
  });

  add({
    id: 'b16-subscription-cost', group: G, cat: 'math', name: 'Subscription True Cost Analyzer',
    desc: 'See annual, 5-year, and opportunity cost of recurring SaaS or app subscriptions.',
    fields: [{ k: 'monthly', l: 'Monthly Cost', t: 'number', v: 999 }, { k: 'rate', l: 'Invested Return Rate (%)', t: 'number', v: 10 }],
    run: (v) => {
      const m = num(v.monthly), r = num(v.rate) / 1200;
      const fv5 = m * (Math.pow(1 + r, 60) - 1) / r;
      const fv10 = m * (Math.pow(1 + r, 120) - 1) / r;
      return `Yearly Spend: ${fmt(m * 12, 0)}\n5-Year Direct Spend: ${fmt(m * 60, 0)} (Invested value: ${fmt(fv5, 0)})\n10-Year Direct Spend: ${fmt(m * 120, 0)} (Invested value: ${fmt(fv10, 0)})`;
    }
  });

  add({
    id: 'b16-arpu-ltv-simple', group: G, cat: 'math', name: 'E-commerce AOV & Repeat Revenue',
    desc: 'Compute Average Order Value (AOV) and annual customer revenue potential.',
    fields: [{ k: 'rev', l: 'Total Revenue', t: 'number', v: 450000 }, { k: 'orders', l: 'Total Orders', t: 'number', v: 320 }, { k: 'freq', l: 'Orders / Customer / Year', t: 'number', v: 3.5 }],
    run: (v) => {
      const aov = safeDiv(num(v.rev), num(v.orders));
      return `Average Order Value (AOV): ${fmt(aov, 2)}\nAnnual Revenue / Customer: ${fmt(aov * num(v.freq), 2)}`;
    }
  });

  add({
    id: 'b16-roas-calc', group: G, cat: 'math', name: 'ROAS & Break-Even ROAS Calculator',
    desc: 'Compute Return on Ad Spend and the minimum ROAS required given product margin.',
    fields: [{ k: 'rev', l: 'Ad-Attributed Revenue', t: 'number', v: 120000 }, { k: 'spend', l: 'Ad Spend', t: 'number', v: 30000 }, { k: 'margin', l: 'Gross Margin (%)', t: 'number', v: 40 }],
    run: (v) => {
      const roas = safeDiv(num(v.rev), num(v.spend));
      const beRoas = safeDiv(100, num(v.margin));
      return `Actual ROAS: ${fmt(roas, 2)}x\nBreak-Even ROAS: ${fmt(beRoas, 2)}x\nStatus: ${roas >= beRoas ? 'Profitable' : 'Below break-even'}`;
    }
  });

  add({
    id: 'b16-discount-margin-impact', group: G, cat: 'math', name: 'Discount Volume Lift Calculator',
    desc: 'See how many extra units you must sell to keep the same gross profit after discounting.',
    fields: [{ k: 'margin', l: 'Current Gross Margin (%)', t: 'number', v: 40 }, { k: 'disc', l: 'Proposed Discount (%)', t: 'number', v: 10 }],
    run: (v) => {
      const m = num(v.margin), d = num(v.disc);
      if (d >= m) return `Discount (${d}%) wipes out or exceeds your margin (${m}%). Impossible to maintain profit!`;
      const lift = safeDiv(d, m - d) * 100;
      return `New Margin: ${fmt(m - d, 1)}%\nExtra Sales Volume Required: +${fmt(lift, 1)}% just to break even on profit`;
    }
  });
})();
