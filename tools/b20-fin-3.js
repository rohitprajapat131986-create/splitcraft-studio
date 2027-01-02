/* SplitCraft Studio tools - batch 20, finance part 3.
   Registers pure client-side calculators on window.B20_TOOLS through window.B20_ADD. */
(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  const pad = (s, w) => {
    const t = String(s);
    return t.length >= w ? t : t + ' '.repeat(w - t.length);
  };
  const padL = (s, w) => {
    const t = String(s);
    return t.length >= w ? t : ' '.repeat(w - t.length) + t;
  };
  const usd = (n) => {
    const v = Number.isFinite(n) ? n : 0;
    const body = Math.abs(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (v < 0 ? '-$' : '$') + body;
  };
  const amt = (n) => {
    const v = Number.isFinite(n) ? n : 0;
    return v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const usd0 = (n) => {
    const v = Number.isFinite(n) ? n : 0;
    const body = Math.abs(Math.round(v)).toLocaleString('en-IN');
    return (v < 0 ? '-$' : '$') + body;
  };
  const gbp = (n) => {
    const v = Number.isFinite(n) ? n : 0;
    return (v < 0 ? '-\u00a3' : '\u00a3') + Math.abs(Math.round(v)).toLocaleString('en-GB');
  };
  const table = (headers, rows, widths) => {
    const w = widths.slice();
    const indent = rows.length && String(rows[0][0]).charAt(0) === ' ' ? ' ' : '';
    if (indent) w[0] += 1;
    const out = [headers.map((h, i) => pad(indent + h, w[i])).join('  '), w.map((x) => '-'.repeat(x)).join('  ')];
    rows.forEach((r) => out.push(r.map((c, i) => pad(c, w[i])).join('  ')));
    return out.join('\n');
  };
  add({
    id: 'tip-calculator',
    name: 'Tip Calculator',
    group: 'Other Financial Calculators',
    desc: 'Compute tip, total and each diner\'s share, with an optional round-up and rate comparisons.',
    fields: [
      { k: 'bill', l: 'Bill amount', t: 'number', v: '86.40' },
      { k: 'tipPct', l: 'Tip (%)', t: 'number', v: '18' },
      { k: 'people', l: 'Diners sharing the bill', t: 'number', v: '4' },
      { k: 'round', l: 'Round up the total?', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
    ],
    run(v) {
      const bill = num(v.bill);
      const tipPct = num(v.tipPct);
      const people = clamp(Math.floor(num(v.people, 1)), 1, 500);
      if (!(bill > 0)) return 'Enter a bill amount greater than 0 to calculate a tip.';
      if (tipPct < 0) return 'The tip percentage cannot be negative.';
      let tip = bill * tipPct / 100;
      let total = bill + tip;
      let rounded = false;
      if (v.round === 'yes') {
        const next = Math.ceil(total - 1e-9);
        if (next > total) { tip += next - total; total = next; rounded = true; }
      }
      const per = total / people;
      const rows = [10, 15, 18, 20, 25].map((r) => {
        const t = bill * r / 100;
        return [' ' + r + '%', usd(t), usd(bill + t), usd((bill + t) / people)];
      });
      return [
        'TIP SUMMARY',
        '-----------',
        'Bill before tip:   ' + usd(bill),
        'Tip rate:          ' + fmt(tipPct, 2) + '%',
        'Tip amount:        ' + usd(tip),
        'Total to pay:      ' + usd(total) + (rounded ? '  (rounded up)' : ''),
        'Diners:            ' + people,
        'Each diner pays:   ' + usd(per),
        'Tip as % of bill:  ' + fmt(safeDiv(tip, bill) * 100, 2) + '%',
        '',
        'RATE COMPARISON (no round-up)',
        table(['Rate', 'Tip', 'Total', 'Per diner'], rows, [5, 12, 12, 11]),
        '',
        rounded
          ? 'The round-up added ' + usd(total - bill - bill * tipPct / 100) + ' above the exact tip.'
          : 'Set "Round up the total?" to yes to pay the next whole dollar.',
      ].join('\n');
    },
  });

  add({
    id: 'tip-pooling-calculator',
    name: 'Tip Pooling Calculator',
    group: 'Other Financial Calculators',
    desc: 'Divide a shared tip pool by hours, optionally weighted by role points, with cent-exact shares.',
    fields: [
      { k: 'pool', l: 'Total tip pool', t: 'number', v: '2400' },
      { k: 'staff', l: 'Staff lines: Name, hours, points', t: 'textarea', v: 'Ana, 6, 1\nBen, 5, 1\nCara, 8, 1.2\nDev, 4, 0.8' },
      { k: 'roundCents', l: 'Allocate leftover cents', t: 'select', v: 'largest', o: ['largest', 'first'], opts: ['largest', 'first'] },
    ],
    run(v) {
      const pool = num(v.pool);
      if (!(pool > 0)) return 'Enter a tip pool greater than 0 to allocate.';
      const staff = [];
      linesList(v.staff).forEach((line) => {
        if (!line.trim()) return;
        const p = line.split(/[,;|\t]+/).map((s) => s.trim());
        if (!p[0]) return;
        const hrs = Math.max(0, num(p[1]));
        const pts = p[2] === undefined || p[2] === '' ? 1 : Math.max(0, num(p[2], 1));
        staff.push({ name: p[0], hrs: hrs, pts: pts, w: hrs * pts });
      });
      if (!staff.length) return 'Add at least one line as: Name, hours, points.';
      const totW = staff.reduce((s, r) => s + r.w, 0);
      if (!(totW > 0)) return 'Total weight is 0. Give at least one person hours above 0.';
      const cents = Math.round(pool * 100);
      const alloc = staff.map((r) => {
        const exact = cents * (r.w / totW);
        const base = Math.floor(exact + 1e-9);
        return { base: base, rem: exact - base };
      });
      let left = cents - alloc.reduce((s, a) => s + a.base, 0);
      const order = alloc.map((a, i) => i);
      if (v.roundCents === 'largest') order.sort((a, b) => alloc[b].rem - alloc[a].rem || a - b);
      for (let i = 0; left > 0 && i < order.length * 4; i += 1) { alloc[order[i % order.length]].base += 1; left -= 1; }
      const rows = staff.map((r, i) => {
        const amt = alloc[i].base / 100;
        return [
          ' ' + pad(r.name.slice(0, 14), 14),
          padL(fmt(r.hrs, 2), 6),
          padL(fmt(r.pts, 2), 6),
          padL(fmt(r.w, 2), 7),
          padL(usd(amt), 11),
          padL(fmt(safeDiv(amt, pool) * 100, 1) + '%', 6),
          padL(r.hrs > 0 ? usd(amt / r.hrs) : 'n/a', 9),
        ];
      });
      const check = staff.reduce((s, r, i) => s + alloc[i].base, 0) / 100;
      return [
        'TIP POOL ALLOCATION',
        'Pool: ' + usd(pool) + '  |  staff: ' + staff.length + '  |  total weighted hours: ' + fmt(totW, 2),
        '',
        table(['Name', 'Hours', 'Pts', 'Weight', 'Share', '%', 'Per hr'], rows, [14, 6, 6, 7, 11, 6, 9]),
        '',
        'Allocated in full: ' + usd(check) + ' of ' + usd(pool) + ' (leftover cents spread by ' + (v.roundCents === 'largest' ? 'largest remainder' : 'list order') + ').',
        'Share of pool formula: (hours x points) / total weighted hours x pool.',
      ].join('\n');
    },
  });

  add({
    id: 'travel-budget-calculator',
    name: 'Travel Budget Calculator',
    group: 'Other Financial Calculators',
    desc: 'Estimate a trip total from transport, lodging, meals, activities and a contingency buffer.',
    fields: [
      { k: 'travelers', l: 'Travelers', t: 'number', v: '2' },
      { k: 'days', l: 'Trip length (days)', t: 'number', v: '7' },
      { k: 'transport', l: 'Transport (total, all travelers)', t: 'number', v: '900' },
      { k: 'lodging', l: 'Lodging per night', t: 'number', v: '145' },
      { k: 'meals', l: 'Meals per person per day', t: 'number', v: '45' },
      { k: 'activities', l: 'Activities per person per day', t: 'number', v: '30' },
      { k: 'insurance', l: 'Insurance per person (trip total)', t: 'number', v: '35' },
      { k: 'extras', l: 'Extras (total)', t: 'number', v: '220' },
      { k: 'buffer', l: 'Contingency buffer (%)', t: 'number', v: '10' },
    ],
    run(v) {
      const travelers = clamp(Math.floor(num(v.travelers, 1)), 1, 100);
      const days = Math.max(1, Math.floor(num(v.days, 1)));
      const buffer = Math.max(0, num(v.buffer));
      const transport = Math.max(0, num(v.transport));
      const lodging = Math.max(0, num(v.lodging)) * days;
      const meals = Math.max(0, num(v.meals)) * travelers * days;
      const activities = Math.max(0, num(v.activities)) * travelers * days;
      const insurance = Math.max(0, num(v.insurance)) * travelers;
      const extras = Math.max(0, num(v.extras));
      const core = transport + lodging + meals + activities + insurance + extras;
      const contingency = core * buffer / 100;
      const total = core + contingency;
      const rows = [
        ['Transport', transport],
        ['Lodging (' + days + ' nights)', lodging],
        ['Meals', meals],
        ['Activities', activities],
        ['Insurance', insurance],
        ['Extras', extras],
        ['Contingency ' + fmt(buffer, 1) + '%', contingency],
      ].map((r) => [' ' + pad(r[0], 22), padL(usd(r[1]), 12), padL(fmt(safeDiv(r[1], core) * 100, 1) + '%', 7)]);
      return [
        'TRIP BUDGET ESTIMATE',
        '---------------------',
        'Travelers: ' + travelers + '   Days: ' + days + '   Person-days: ' + travelers * days,
        '',
        table(['Line item', 'Cost', 'Share'], rows, [23, 12, 7]),
        '',
        'Subtotal (before buffer): ' + usd(core),
        'Contingency buffer:       ' + usd(contingency),
        'TOTAL TRIP COST:          ' + usd(total),
        'Cost per traveler:        ' + usd(total / travelers),
        'Cost per person per day:  ' + usd(safeDiv(total, travelers * days)),
        'Cost per day (group):     ' + usd(total / days),
        '',
        'A ' + fmt(buffer, 1) + '% buffer leaves ' + usd(contingency) + ' for surprises such as fare changes or a night\'s rebooking.',
      ].join('\n');
    },
  });

  add({
    id: 'trip-cost-splitter',
    name: 'Trip Cost Splitter',
    group: 'Other Financial Calculators',
    desc: 'Track shared trip expenses and who paid them, then settle up with a minimal transfer list.',
    fields: [
      { k: 'travelers', l: 'Travelers (comma separated)', t: 'text', v: 'Ana, Ben, Cara' },
      { k: 'expenses', l: 'Expenses: What, who paid, amount', t: 'textarea', v: 'Airbnb, Ana, 900\nRental car, Ben, 480\nGroceries, Cara, 210\nFuel, Ben, 95' },
    ],
    run(v) {
      const names = itemsList(v.travelers);
      if (names.length < 2) return 'List at least two travelers, separated by commas.';
      const paid = {};
      const totalBy = {};
      names.forEach((n) => { paid[n] = 0; totalBy[n] = 0; });
      const unknown = [];
      let grand = 0;
      linesList(v.expenses).forEach((line) => {
        if (!line.trim()) return;
        const p = line.split(/[,;|\t]+/).map((s) => s.trim());
        const amt = num(p[p.length - 1]);
        if (p.length < 3 || !(amt > 0)) return;
        const payer = p[1];
        const match = names.find((n) => n.toLowerCase() === payer.toLowerCase());
        if (!match) { unknown.push(payer); return; }
        paid[match] += amt;
        grand += amt;
      });
      if (!(grand > 0)) return 'Add expenses as: What, who paid, amount. Example: Hotel, Ana, 320.';
      const share = grand / names.length;
      const rows = names.map((n) => {
        const bal = paid[n] - share;
        return [pad(n.slice(0, 14), 14), padL(usd(paid[n]), 11), padL(usd(share), 10), padL((bal >= 0 ? '+$' : '-$') + fmt(Math.abs(bal), 2), 12)];
      });
      const debtors = names.map((n) => ({ n: n, b: paid[n] - share })).filter((x) => x.b < -0.005).sort((a, b) => a.b - b.b);
      const creditors = names.map((n) => ({ n: n, b: paid[n] - share })).filter((x) => x.b > 0.005).sort((a, b) => b.b - a.b);
      const moves = [];
      let di = 0;
      let ci = 0;
      let guardCount = 0;
      while (di < debtors.length && ci < creditors.length && guardCount < 200) {
        guardCount += 1;
        const amount = Math.min(-debtors[di].b, creditors[ci].b);
        if (amount > 0.005) {
          moves.push('  ' + debtors[di].n + ' -> ' + creditors[ci].n + ': ' + usd(amount));
          debtors[di].b += amount;
          creditors[ci].b -= amount;
        }
        if (debtors[di].b > -0.005) di += 1;
        if (creditors[ci].b < 0.005) ci += 1;
      }
      return [
        'TRIP COST SPLIT',
        'Total shared spend: ' + usd(grand) + ' across ' + names.length + ' travelers',
        'Equal share each:   ' + usd(share),
        '',
        table(['Traveler', 'Paid', 'Fair share', 'Balance'], rows, [14, 11, 10, 12]),
        '',
        moves.length ? 'SETTLEMENT PLAN (fewest practical transfers)' : 'SETTLEMENT PLAN',
        moves.length ? moves.join('\n') : '  Nothing to settle - everyone is within $0.01 of their share.',
        unknown.length ? '\nSkipped payer(s) not in the traveler list: ' + Array.from(new Set(unknown)).join(', ') : '',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'us-inflation-calculator',
    name: 'US Inflation Calculator',
    group: 'Other Financial Calculators',
    desc: 'Convert a dollar amount between years using annual CPI-U averages and show the implied inflation rate.',
    fields: [
      { k: 'amount', l: 'Amount (USD)', t: 'number', v: '1000' },
      { k: 'from', l: 'From year', t: 'number', v: '1995' },
      { k: 'to', l: 'To year', t: 'number', v: '2024' },
    ],
    run(v) {
      const cpi = { 1913: 9.9, 1914: 10.0, 1915: 10.1, 1916: 10.9, 1917: 12.8, 1918: 15.0, 1919: 17.3, 1920: 20.0, 1921: 17.9, 1922: 16.8, 1923: 17.1, 1924: 17.1, 1925: 17.5, 1926: 17.7, 1927: 17.4, 1928: 17.1, 1929: 17.1, 1930: 16.7, 1931: 15.2, 1932: 13.7, 1933: 13.0, 1934: 13.4, 1935: 13.7, 1936: 13.9, 1937: 14.4, 1938: 14.1, 1939: 13.9, 1940: 14.0, 1941: 14.7, 1942: 16.3, 1943: 17.3, 1944: 17.6, 1945: 18.0, 1946: 19.5, 1947: 22.3, 1948: 24.1, 1949: 23.8, 1950: 24.1, 1951: 26.0, 1952: 26.5, 1953: 26.7, 1954: 26.9, 1955: 26.8, 1956: 27.2, 1957: 28.1, 1958: 28.9, 1959: 29.1, 1960: 29.6, 1961: 29.9, 1962: 30.2, 1963: 30.6, 1964: 31.0, 1965: 31.5, 1966: 32.4, 1967: 33.4, 1968: 34.8, 1969: 36.7, 1970: 38.8, 1971: 40.5, 1972: 41.8, 1973: 44.4, 1974: 49.3, 1975: 53.8, 1976: 56.9, 1977: 60.6, 1978: 65.2, 1979: 72.6, 1980: 82.4, 1981: 90.9, 1982: 96.5, 1983: 99.6, 1984: 103.9, 1985: 107.6, 1986: 109.6, 1987: 113.6, 1988: 118.3, 1989: 124.0, 1990: 130.7, 1991: 136.2, 1992: 140.3, 1993: 144.5, 1994: 148.2, 1995: 152.4, 1996: 156.9, 1997: 160.5, 1998: 163.0, 1999: 166.6, 2000: 172.2, 2001: 177.1, 2002: 179.9, 2003: 184.0, 2004: 188.9, 2005: 195.3, 2006: 201.6, 2007: 207.3, 2008: 215.3, 2009: 214.5, 2010: 218.1, 2011: 224.9, 2012: 229.6, 2013: 233.0, 2014: 236.7, 2015: 237.0, 2016: 240.0, 2017: 245.1, 2018: 251.1, 2019: 255.7, 2020: 258.8, 2021: 270.97, 2022: 292.66, 2023: 304.70, 2024: 313.69 };
      const amount = num(v.amount);
      const y1 = Math.round(num(v.from, 2000));
      const y2 = Math.round(num(v.to, 2024));
      const lo = 1913;
      const hi = 2024;
      if (!(amount > 0)) return 'Enter an amount greater than 0.';
      if (y1 < lo || y1 > hi || y2 < lo || y2 > hi) return 'Use years between ' + lo + ' and ' + hi + ' (annual CPI-U averages available in this table).';
      const c1 = cpi[y1];
      const c2 = cpi[y2];
      const factor = c2 / c1;
      const converted = amount * factor;
      const years = Math.abs(y2 - y1);
      const change = (factor - 1) * 100;
      const cagr = years > 0 ? (Math.pow(factor, 1 / years) - 1) * 100 : 0;
      const rows = [y1, Math.round((y1 + y2) / 2), y2].filter((y, i, a) => a.indexOf(y) === i).map((y) => [
        ' ' + pad(String(y), 6), padL(fmt(cpi[y], 2), 8), padL(usd(amount * (cpi[y] / c1)), 13), padL(usd(amount * (c1 / cpi[y])), 13),
      ]);
      return [
        'US INFLATION CONVERSION (CPI-U annual averages, 1982-84 = 100)',
        '------------------------------------------------------------',
        usd(amount) + ' in ' + y1 + ' has the buying power of ' + usd(converted) + ' in ' + y2 + '.',
        '',
        'CPI ' + y1 + ': ' + fmt(c1, 2) + '    CPI ' + y2 + ': ' + fmt(c2, 2),
        'Price index ratio: ' + fmt(factor, 4),
        'Cumulative inflation: ' + (change >= 0 ? '+' : '') + fmt(change, 2) + '% over ' + years + ' year' + (years === 1 ? '' : 's'),
        'Average annual rate: ' + (cagr >= 0 ? '+' : '') + fmt(cagr, 2) + '%',
        '',
        'Reverse check: ' + usd(converted) + ' in ' + y2 + ' equals ' + usd(converted * (c1 / c2)) + ' in ' + y1 + '.',
        '',
        table(['Year', 'CPI', 'Value then -> ' + y2, 'Value then in ' + y1], rows, [6, 8, 13, 16]),
        '',
        change >= 0
          ? 'Money lost ' + fmt(100 - 100 / factor, 2) + '% of its purchasing power between ' + y1 + ' and ' + y2 + '.'
          : 'Deflation: money gained ' + fmt(100 / factor - 100, 2) + '% of purchasing power between ' + y1 + ' and ' + y2 + '.',
      ].join('\n');
    },
  });

  add({
    id: 'will-asset-distribution-calculator',
    name: 'Will Asset Distribution Calculator',
    group: 'Other Financial Calculators',
    desc: 'Split a net estate between a spouse and children after debts, fees and legal costs.',
    fields: [
      { k: 'estate', l: 'Gross estate value', t: 'number', v: '750000' },
      { k: 'debts', l: 'Debts, funeral costs', t: 'number', v: '25000' },
      { k: 'legal', l: 'Legal and probate costs', t: 'number', v: '6000' },
      { k: 'executorPct', l: 'Executor fee (% of gross estate)', t: 'number', v: '2' },
      { k: 'spousePct', l: 'Spouse share (%)', t: 'number', v: '40' },
      { k: 'children', l: 'Number of children', t: 'number', v: '3' },
    ],
    run(v) {
      const estate = num(v.estate);
      if (!(estate > 0)) return 'Enter a gross estate value greater than 0.';
      const debts = Math.max(0, num(v.debts));
      const legal = Math.max(0, num(v.legal));
      const execPct = clamp(num(v.executorPct), 0, 20);
      const spousePct = clamp(num(v.spousePct), 0, 100);
      const kids = clamp(Math.floor(num(v.children)), 0, 40);
      const executorFee = estate * execPct / 100;
      const net = estate - debts - legal - executorFee;
      if (!(net > 0)) return 'Costs exceed the estate value: nothing is left to distribute. Reduce debts, fees or legal costs.';
      const spouse = net * spousePct / 100;
      const childPool = net - spouse;
      const perChild = kids > 0 ? childPool / kids : 0;
      const rows = [['Spouse', spousePct, spouse]];
      if (kids > 0) rows.push(['Children pool', 100 - spousePct, childPool]);
      const tableRows = rows.map((r) => [' ' + pad(r[0], 14), padL(fmt(r[1], 1) + '%', 7), padL(usd(r[2]), 13), padL(fmt(safeDiv(r[2], net) * 100, 1) + '%', 7)]);
      const perKidRows = [];
      for (let i = 1; i <= Math.min(kids, 10); i += 1) {
        perKidRows.push([' Child ' + i, usd(perChild), fmt(kids > 0 ? 100 / kids * (100 - spousePct) / 100 : 0, 2) + '% of net estate']);
      }
      return [
        'ESTATE DISTRIBUTION',
        '-------------------',
        'Gross estate:        ' + usd(estate),
        'Debts and funeral:  -$' + amt(debts),
        'Legal / probate:    -$' + amt(legal),
        'Executor fee (' + fmt(execPct, 2) + '%): -$' + amt(executorFee),
        'NET ESTATE:          ' + usd(net),
        '',
        table(['Beneficiary', 'Share', 'Amount', '% net'], tableRows, [14, 7, 13, 7]),
        '',
        kids > 0
          ? 'Each of ' + kids + ' children receives ' + usd(perChild) + '.'
          : 'No children listed: the entire net estate passes to the spouse.',
        '',
        kids > 0 ? 'Per-child detail:' : '',
        kids > 0 ? perKidRows.join('\n') : '',
        kids > 10 ? ' ... ' + (kids - 10) + ' more children at the same amount.' : '',
        '',
        'Reminder: this is a simple split. Taxes, specific bequests and state intestacy rules can change the outcome.',
      ].filter((l) => l !== '').join('\n');
    },
  });

  add({
    id: 'zakat-calculator',
    name: 'Zakat Calculator',
    group: 'Other Financial Calculators',
    desc: 'Total zakatable wealth, compare it with the nisab, and work out 2.5% zakat due.',
    fields: [
      { k: 'cash', l: 'Cash and bank balances', t: 'number', v: '12000' },
      { k: 'goldG', l: 'Gold held (grams)', t: 'number', v: '40' },
      { k: 'goldRate', l: 'Gold price per gram', t: 'number', v: '95' },
      { k: 'silverG', l: 'Silver held (grams)', t: 'number', v: '0' },
      { k: 'silverRate', l: 'Silver price per gram', t: 'number', v: '1.1' },
      { k: 'business', l: 'Business stock and assets', t: 'number', v: '8000' },
      { k: 'investments', l: 'Shares, funds, crypto (market value)', t: 'number', v: '15000' },
      { k: 'receivables', l: 'Money owed to you', t: 'number', v: '2000' },
      { k: 'liabilities', l: 'Debts due now', t: 'number', v: '5000' },
      { k: 'nisabBasis', l: 'Nisab basis', t: 'select', v: 'silver', o: ['silver', 'gold'], opts: ['silver', 'gold'] },
    ],
    run(v) {
      const cash = Math.max(0, num(v.cash));
      const business = Math.max(0, num(v.business));
      const invest = Math.max(0, num(v.investments));
      const recv = Math.max(0, num(v.receivables));
      const debts = Math.max(0, num(v.liabilities));
      const goldVal = Math.max(0, num(v.goldG)) * Math.max(0, num(v.goldRate));
      const silverVal = Math.max(0, num(v.silverG)) * Math.max(0, num(v.silverRate));
      const goldNisab = 87.48 * Math.max(0, num(v.goldRate));
      const silverNisab = 612.36 * Math.max(0, num(v.silverRate));
      const net = cash + business + invest + recv + goldVal + silverVal - debts;
      if (!(goldNisab > 0) && !(silverNisab > 0)) return 'Enter a gold or silver price per gram so the nisab can be valued.';
      const basis = v.nisabBasis === 'gold' ? goldNisab : silverNisab;
      const nisab = basis > 0 ? basis : goldNisab;
      const zakatable = Math.max(0, net);
      const due = zakatable >= nisab ? zakatable * 0.025 : 0;
      const rows = [
        ['Cash and bank', cash],
        ['Gold value', goldVal],
        ['Silver value', silverVal],
        ['Business assets', business],
        ['Investments', invest],
        ['Receivables', recv],
        ['Less debts due', -debts],
      ].map((r) => [' ' + pad(r[0], 16), padL(usd(r[1]), 13)]);
      return [
        'ZAKAT ASSESSMENT',
        '----------------',
        table(['Asset', 'Value'], rows, [16, 13]),
        '',
        'Net zakatable wealth: ' + usd(zakatable),
        'Nisab (' + v.nisabBasis + ' basis): ' + usd(nisab),
        'Status: ' + (zakatable >= nisab ? 'Above nisab - zakat is due.' : 'Below nisab - no zakat is due this year.'),
        '',
        'Zakat due (2.5%): ' + usd(due),
        zakatable > 0 ? 'Wealth after paying zakat: ' + usd(zakatable - due) : 'Add assets to see the zakat amount.',
        '',
        'Reference nisab values: 87.48 g gold = ' + usd(goldNisab) + ', 612.36 g silver = ' + usd(silverNisab) + '.',
        'Zakat is assessed on wealth held for one lunar year (hawl). Verify personal circumstances with a scholar.',
      ].join('\n');
    },
  });

  add({
    id: 'ebit-calculator',
    name: 'EBIT Calculator',
    group: 'Profit Calculators',
    desc: 'Work out earnings before interest and taxes from an income statement and check the bottom line.',
    fields: [
      { k: 'revenue', l: 'Revenue', t: 'number', v: '1200000' },
      { k: 'cogs', l: 'Cost of goods sold', t: 'number', v: '520000' },
      { k: 'opex', l: 'Operating expenses (excluding D&A)', t: 'number', v: '280000' },
      { k: 'da', l: 'Depreciation and amortisation', t: 'number', v: '70000' },
      { k: 'interest', l: 'Interest expense', t: 'number', v: '45000' },
      { k: 'taxRate', l: 'Tax rate (%)', t: 'number', v: '25' },
    ],
    run(v) {
      const rev = num(v.revenue);
      if (!(rev > 0)) return 'Enter revenue greater than 0 to compute EBIT.';
      const cogs = Math.max(0, num(v.cogs));
      const opex = Math.max(0, num(v.opex));
      const da = Math.max(0, num(v.da));
      const interest = Math.max(0, num(v.interest));
      const taxRate = clamp(num(v.taxRate), 0, 60);
      const gross = rev - cogs;
      const ebitda = gross - opex;
      const ebit = ebitda - da;
      const pretax = ebit - interest;
      const tax = pretax > 0 ? pretax * taxRate / 100 : 0;
      const net = pretax - tax;
      const rows = [
        ['Revenue', rev],
        ['Cost of goods sold', -cogs],
        ['Gross profit', gross],
        ['Operating expenses', -opex],
        ['EBITDA', ebitda],
        ['Depreciation & amortisation', -da],
        ['EBIT (operating profit)', ebit],
        ['Interest expense', -interest],
        ['Pre-tax profit', pretax],
        ['Tax at ' + fmt(taxRate, 1) + '%', -tax],
        ['Net income', net],
      ].map((r) => [' ' + pad(r[0], 28), padL(usd(r[1]), 14)]);
      return [
        'EBIT CALCULATION',
        '----------------',
        table(['Line', 'Amount'], rows, [28, 14]),
        '',
        'EBIT = revenue - COGS - operating expenses - D&A',
        '     = ' + usd(rev) + ' - ' + usd(cogs) + ' - ' + usd(opex) + ' - ' + usd(da) + ' = ' + usd(ebit),
        'Cross-check (bottom-up): net income + interest + tax = ' + usd(net + interest + tax),
        '',
        'EBIT margin: ' + fmt(safeDiv(ebit, rev) * 100, 2) + '%',
        'EBITDA margin: ' + fmt(safeDiv(ebitda, rev) * 100, 2) + '%',
        'Interest coverage (EBIT / interest): ' + (interest > 0 ? fmt(ebit / interest, 2) + 'x' : 'no interest expense'),
        ebit < 0 ? 'EBIT is negative: operating costs exceed revenue before financing and tax.' : 'Positive EBIT with ' + fmt(safeDiv(ebit, rev) * 100, 1) + '% of each sales dollar left after operating costs.',
      ].join('\n');
    },
  });
  add({
    id: 'ebitda-calculator',
    name: 'EBITDA Calculator',
    group: 'Profit Calculators',
    desc: 'Convert net income into EBITDA (or build it from revenue) with margins and coverage checks.',
    fields: [
      { k: 'revenue', l: 'Revenue', t: 'number', v: '2400000' },
      { k: 'netIncome', l: 'Net income', t: 'number', v: '260000' },
      { k: 'interest', l: 'Interest expense', t: 'number', v: '60000' },
      { k: 'taxes', l: 'Income tax expense', t: 'number', v: '80000' },
      { k: 'depreciation', l: 'Depreciation', t: 'number', v: '90000' },
      { k: 'amortization', l: 'Amortisation', t: 'number', v: '15000' },
    ],
    run(v) {
      const rev = num(v.revenue);
      const ni = num(v.netIncome);
      const interest = Math.max(0, num(v.interest));
      const taxes = Math.max(0, num(v.taxes));
      const dep = Math.max(0, num(v.depreciation));
      const am = Math.max(0, num(v.amortization));
      const ebit = ni + interest + taxes;
      const ebitda = ebit + dep + am;
      if (!(rev > 0) && ebitda === 0) return 'Enter revenue or net income figures to calculate EBITDA.';
      const rows = [
        ['Net income', ni],
        ['+ Interest expense', interest],
        ['+ Income taxes', taxes],
        ['= EBIT', ebit],
        ['+ Depreciation', dep],
        ['+ Amortisation', am],
        ['= EBITDA', ebitda],
      ].map((r) => [' ' + pad(r[0], 20), padL(usd(r[1]), 14)]);
      const margin = rev > 0 ? ebitda / rev * 100 : 0;
      const interestCover = interest > 0 ? ebit / interest : 0;
      return [
        'EBITDA CALCULATION',
        '------------------',
        table(['Step', 'Amount'], rows, [20, 14]),
        '',
        'EBITDA = net income + interest + taxes + depreciation + amortisation',
        'EBITDA margin: ' + (rev > 0 ? fmt(margin, 2) + '%' : 'enter revenue to see the margin'),
        'EBIT margin: ' + (rev > 0 ? fmt(safeDiv(ebit, rev) * 100, 2) + '%' : 'n/a'),
        'D&A as % of EBITDA: ' + fmt(safeDiv(dep + am, ebitda) * 100, 1) + '%',
        'Interest coverage (EBIT / interest): ' + (interest > 0 ? fmt(interestCover, 2) + 'x' : 'no interest expense') + (interest > 0 && interestCover < 2 ? '  (thin)' : ''),
        '',
        rev > 0 ? 'For every $100 of revenue the business keeps ' + usd(safeDiv(ebitda, rev) * 100) + ' of EBITDA.' : 'Add revenue to translate EBITDA into a margin.',
        'EBITDA ignores capital structure and accounting choices, so use it with cash flow, not instead of it.',
      ].join('\n');
    },
  });

  add({
    id: 'freelance-project-pricing-calculator',
    name: 'Freelance Project Pricing Calculator',
    group: 'Profit Calculators',
    desc: 'Turn an income target into an hourly rate and a project price that covers overhead and profit.',
    fields: [
      { k: 'targetIncome', l: 'Target take-home pay per year', t: 'number', v: '90000' },
      { k: 'hoursWeek', l: 'Billable hours per week', t: 'number', v: '25' },
      { k: 'weeksOff', l: 'Weeks off per year (holidays, admin)', t: 'number', v: '8' },
      { k: 'overheadPct', l: 'Overhead (% of revenue)', t: 'number', v: '12' },
      { k: 'marginPct', l: 'Target profit margin (%)', t: 'number', v: '15' },
      { k: 'projectHours', l: 'Estimated project hours', t: 'number', v: '40' },
      { k: 'rushPct', l: 'Rush surcharge (%)', t: 'number', v: '0' },
    ],
    run(v) {
      const target = num(v.targetIncome);
      if (!(target > 0)) return 'Enter a target annual income greater than 0.';
      const hoursWeek = clamp(num(v.hoursWeek, 1), 1, 80);
      const weeksOff = clamp(num(v.weeksOff), 0, 51);
      const over = clamp(num(v.overheadPct), 0, 60);
      const margin = clamp(num(v.marginPct), 0, 60);
      const projHours = Math.max(0, num(v.projectHours));
      const rush = clamp(num(v.rushPct), 0, 100);
      const workWeeks = 52 - weeksOff;
      const billable = workWeeks * hoursWeek;
      const keep = 1 - over / 100 - margin / 100;
      if (keep <= 0.05) return 'Overhead plus profit margin must total less than 95% of revenue. Reduce either figure.';
      const revenue = target / keep;
      const hourly = revenue / billable;
      const projectBase = hourly * projHours;
      const projectPrice = projectBase * (1 + rush / 100);
      const overheadAmt = revenue * over / 100;
      const profitAmt = revenue * margin / 100;
      const rows = [
        ['Target pay', target],
        ['Overhead (' + fmt(over, 1) + '%)', overheadAmt],
        ['Profit (' + fmt(margin, 1) + '%)', profitAmt],
        ['Required revenue', revenue],
      ].map((r) => [' ' + pad(r[0], 22), padL(usd(r[1]), 13)]);
      return [
        'FREELANCE PRICING MODEL',
        '-----------------------',
        'Billable capacity: ' + workWeeks + ' weeks x ' + fmt(hoursWeek, 0) + ' h = ' + fmt(billable, 0) + ' billable hours per year',
        '',
        table(['Item', 'Per year'], rows, [22, 13]),
        '',
        'Required revenue = target pay / (1 - overhead% - margin%)',
        'Minimum hourly rate: ' + usd(hourly) + ' per billable hour',
        'Day rate (8 hours):  ' + usd(hourly * 8),
        '',
        'PROJECT QUOTE',
        '  Hours: ' + fmt(projHours, 1) + '   Base: ' + usd(projectBase) + '   Rush +' + fmt(rush, 0) + '%: ' + usd(projectPrice),
        '  Implied days at 8 h/day: ' + fmt(projHours / 8, 2),
        '  Effective hourly on quote: ' + usd(safeDiv(projectPrice, projHours)),
        '',
        'Quote ' + usd(projectPrice) + ' and you hit the income target if you bill ' + fmt(billable, 0) + ' hours this year.',
      ].join('\n');
    },
  });

  add({
    id: 'profit-calculator',
    name: 'Profit Calculator',
    group: 'Profit Calculators',
    desc: 'Find profit, margin and markup from a cost and a selling price, plus breakeven units.',
    fields: [
      { k: 'cost', l: 'Cost per unit', t: 'number', v: '24' },
      { k: 'price', l: 'Selling price per unit', t: 'number', v: '39.99' },
      { k: 'units', l: 'Units sold', t: 'number', v: '500' },
      { k: 'fixed', l: 'Fixed costs', t: 'number', v: '3000' },
    ],
    run(v) {
      const cost = Math.max(0, num(v.cost));
      const price = num(v.price);
      if (!(price > 0)) return 'Enter a selling price greater than 0.';
      const units = Math.max(0, num(v.units));
      const fixed = Math.max(0, num(v.fixed));
      const unitProfit = price - cost;
      const margin = safeDiv(unitProfit, price) * 100;
      const markup = cost > 0 ? unitProfit / cost * 100 : 0;
      const gross = unitProfit * units;
      const net = gross - fixed;
      const beUnitsExact = unitProfit > 0 ? fixed / unitProfit : 0;
      const beUnits = unitProfit > 0 ? Math.ceil(beUnitsExact) : 0;
      return [
        'PROFIT ANALYSIS',
        '---------------',
        'Selling price:     ' + usd(price),
        'Unit cost:         ' + usd(cost),
        'Profit per unit:   ' + usd(unitProfit),
        'Gross margin:      ' + fmt(margin, 2) + '%   (profit / price)',
        'Markup:            ' + fmt(markup, 2) + '%   (profit / cost)',
        '',
        'At ' + fmt(units, 0) + ' units:',
        '  Revenue:         ' + usd(price * units),
        '  Variable cost:   ' + usd(cost * units),
        '  Gross profit:    ' + usd(gross),
        '  Fixed costs:    -$' + amt(fixed),
        '  Net profit:      ' + usd(net),
        '  Net margin:      ' + fmt(safeDiv(net, price * units) * 100, 2) + '%',
        '',
        unitProfit > 0
          ? 'Breakeven: ' + fmt(beUnitsExact, 1) + ' units (round up to ' + fmt(beUnits, 0) + '). Units beyond that each add ' + usd(unitProfit) + ' of profit.'
          : 'Each unit loses ' + usd(Math.abs(unitProfit)) + ' - raising price above ' + usd(cost) + ' is needed before fixed costs can ever be covered.',
      ].join('\n');
    },
  });

  add({
    id: 'churn-rate-calculator',
    name: 'Churn Rate Calculator',
    group: 'Profitability Calculators',
    desc: 'Measure customer churn and retention for a period, with annualised churn and average lifetime.',
    fields: [
      { k: 'start', l: 'Customers at start of period', t: 'number', v: '1200' },
      { k: 'lost', l: 'Customers lost during period', t: 'number', v: '48' },
      { k: 'gained', l: 'Customers gained during period', t: 'number', v: '90' },
      { k: 'months', l: 'Period length (months)', t: 'number', v: '1' },
      { k: 'arpu', l: 'Monthly revenue per customer', t: 'number', v: '49' },
    ],
    run(v) {
      const start = num(v.start);
      if (!(start > 0)) return 'Enter customers at the start of the period (greater than 0).';
      const lost = clamp(num(v.lost), 0, start * 20);
      const gained = Math.max(0, num(v.gained));
      const months = clamp(num(v.months, 1), 1, 60);
      const arpu = Math.max(0, num(v.arpu));
      const churn = lost / start * 100;
      const retention = 100 - churn;
      const monthlyChurn = months === 1 ? churn / 100 : 1 - Math.pow(Math.max(retention / 100, 0.000001), 1 / months);
      const annualChurn = 1 - Math.pow(1 - monthlyChurn, 12);
      const lifetimeMonths = monthlyChurn > 0 ? 1 / monthlyChurn : 0;
      const end = start - lost + gained;
      return [
        'CHURN AND RETENTION',
        '--------------------',
        'Period: ' + fmt(months, 0) + ' month' + (months === 1 ? '' : 's'),
        'Start: ' + fmt(start, 0) + '   Lost: ' + fmt(lost, 0) + '   Gained: ' + fmt(gained, 0) + '   End: ' + fmt(end, 0),
        '',
        'Period churn rate:   ' + fmt(churn, 2) + '%   (lost / start)',
        'Period retention:    ' + fmt(retention, 2) + '%',
        'Monthly churn:       ' + fmt(monthlyChurn * 100, 2) + '%',
        'Annualised churn:    ' + fmt(annualChurn * 100, 2) + '%   [1 - (1 - monthly)^12]',
        'Net customer growth: ' + fmt((gained - lost) / start * 100, 2) + '%',
        '',
        'Average customer lifetime: ' + (monthlyChurn > 0 ? fmt(lifetimeMonths, 1) + ' months (' + fmt(lifetimeMonths / 12, 2) + ' years)' : 'no churn recorded'),
        arpu > 0 ? 'Revenue at risk per month: ' + usd(lost * arpu) : 'Add monthly revenue per customer to value the churn.',
        arpu > 0 ? 'Expected revenue per customer lifetime: ' + usd(arpu * lifetimeMonths) : '',
        '',
        churn > 5 ? 'Above 5% monthly churn: retention work usually pays more than new acquisition.' : 'Churn is in a workable range; watch the trend rather than a single month.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'craft-pricing-calculator',
    name: 'Craft Pricing Calculator',
    group: 'Profitability Calculators',
    desc: 'Price a handmade item from materials, labour and overhead while absorbing marketplace fees.',
    fields: [
      { k: 'materials', l: 'Materials cost per item', t: 'number', v: '14.50' },
      { k: 'laborHours', l: 'Labour hours per item', t: 'number', v: '2.5' },
      { k: 'hourlyRate', l: 'Your hourly labour rate', t: 'number', v: '18' },
      { k: 'packaging', l: 'Packaging per item', t: 'number', v: '2.25' },
      { k: 'overheadPct', l: 'Overhead (% of base cost)', t: 'number', v: '15' },
      { k: 'feePct', l: 'Marketplace fee (% of sale price)', t: 'number', v: '9' },
      { k: 'marginPct', l: 'Target profit margin (%)', t: 'number', v: '20' },
    ],
    run(v) {
      const materials = Math.max(0, num(v.materials));
      const hours = Math.max(0, num(v.laborHours));
      const rate = Math.max(0, num(v.hourlyRate));
      const pack = Math.max(0, num(v.packaging));
      const over = clamp(num(v.overheadPct), 0, 100);
      const fee = clamp(num(v.feePct), 0, 40);
      const margin = clamp(num(v.marginPct), 0, 60);
      const labor = hours * rate;
      const base = materials + labor + pack;
      if (!(base > 0)) return 'Enter materials, labour or packaging cost above 0.';
      const overhead = base * over / 100;
      const cost = base + overhead;
      const denom = 1 - (fee + margin) / 100;
      if (denom <= 0.05) return 'Marketplace fee plus target margin must be under 95%. Reduce one of them.';
      const retail = cost / denom;
      const wholesale = cost / (1 - margin / 100);
      const feeAmt = retail * fee / 100;
      const profit = retail - cost - feeAmt;
      return [
        'CRAFT ITEM PRICING',
        '------------------',
        'Materials:            ' + usd(materials),
        'Labour (' + fmt(hours, 2) + ' h x ' + usd(rate) + '):  ' + usd(labor),
        'Packaging:            ' + usd(pack),
        'Base cost:            ' + usd(base),
        'Overhead (' + fmt(over, 1) + '%):     ' + usd(overhead),
        'Fully loaded cost:    ' + usd(cost),
        '',
        'RETAIL PRICE:         ' + usd(retail),
        '  Marketplace fee ' + fmt(fee, 1) + '%: -$' + amt(feeAmt),
        '  Profit:             ' + usd(profit) + '  (' + fmt(safeDiv(profit, retail) * 100, 2) + '% of price)',
        '  Markup on cost:     ' + fmt(safeDiv(profit + feeAmt, cost) * 100, 2) + '%',
        '',
        'WHOLESALE PRICE (no platform fee, same margin): ' + usd(wholesale),
        '  Suggested wholesale = 50% of retail: ' + usd(retail * 0.5),
        '  If you sell wholesale at ' + usd(retail * 0.5) + ', profit per item is ' + usd(retail * 0.5 - cost) + '.',
        '',
        'Round retail to ' + usd(Math.ceil(retail / 5) * 5 - 0.01) + ' for a friendly price point.',
      ].join('\n');
    },
  });

  add({
    id: 'customer-lifetime-value-clv-calculator',
    name: 'Customer Lifetime Value (CLV) Calculator',
    group: 'Profitability Calculators',
    desc: 'Value a customer over their life, compare it with acquisition cost, and see payback time.',
    fields: [
      { k: 'aov', l: 'Average order value', t: 'number', v: '85' },
      { k: 'frequency', l: 'Orders per year', t: 'number', v: '4' },
      { k: 'lifespan', l: 'Customer lifespan (years)', t: 'number', v: '4' },
      { k: 'marginPct', l: 'Gross margin (%)', t: 'number', v: '55' },
      { k: 'cac', l: 'Customer acquisition cost', t: 'number', v: '70' },
      { k: 'discountPct', l: 'Discount rate per year (%)', t: 'number', v: '8' },
    ],
    run(v) {
      const aov = Math.max(0, num(v.aov));
      const freq = Math.max(0, num(v.frequency));
      const life = clamp(num(v.lifespan), 0.1, 50);
      const margin = clamp(num(v.marginPct), 0, 100);
      const cac = Math.max(0, num(v.cac));
      const disc = clamp(num(v.discountPct), 0, 50);
      const annualRev = aov * freq;
      if (!(annualRev > 0)) return 'Enter an average order value and order frequency above 0.';
      const annualProfit = annualRev * margin / 100;
      const clvSimple = annualProfit * life;
      const d = disc / 100;
      let clvDisc = 0;
      let cum = 0;
      let payback = 0;
      const rows = [];
      for (let y = 1; y <= Math.ceil(life); y += 1) {
        const w = y <= life ? 1 : Math.max(0, life - (y - 1));
        const gross = annualProfit * w;
        const pv = gross / Math.pow(1 + d, y - 0.5);
        clvDisc += pv;
        cum += gross;
        if (!payback && cac > 0 && cum >= cac) payback = y - 0.5 * (cum - cac > 0 ? 0 : 1);
        if (y <= 8) rows.push([' Year ' + y, usd(annualRev * w), usd(gross), usd(pv)]);
      }
      const ratio = cac > 0 ? clvSimple / cac : 0;
      const paybackMonths = annualProfit > 0 ? cac / annualProfit * 12 : 0;
      return [
        'CUSTOMER LIFETIME VALUE',
        '-----------------------',
        'Revenue per year:  ' + usd(annualRev) + '  (' + fmt(aov, 2) + ' x ' + fmt(freq, 2) + ' orders)',
        'Profit per year:   ' + usd(annualProfit) + '  at ' + fmt(margin, 1) + '% margin',
        'Lifespan:          ' + fmt(life, 2) + ' years',
        '',
        'Simple CLV:        ' + usd(clvSimple) + '   (' + fmt(annualProfit, 2) + ' x ' + fmt(life, 2) + ')',
        'Discounted CLV:    ' + usd(clvDisc) + '   (at ' + fmt(disc, 1) + '% per year)',
        'Acquisition cost:  ' + usd(cac),
        'CLV : CAC ratio:   ' + (cac > 0 ? fmt(ratio, 2) + 'x' : 'no acquisition cost entered'),
        'Payback:           ' + (cac > 0 ? fmt(paybackMonths, 1) + ' months' : 'immediate (no CAC)'),
        '',
        'YEARLY VIEW',
        table(['Year', 'Revenue', 'Gross profit', 'Discounted'], rows, [7, 12, 13, 12]),
        ...(Math.ceil(life) > 8 ? [' (later years omitted from the table but included in totals)'] : []),
        '',
        ratio >= 3 && cac > 0
          ? 'A CLV:CAC ratio of ' + fmt(ratio, 1) + 'x is healthy - acquisition spend has room to grow.'
          : cac > 0
            ? 'A CLV:CAC ratio of ' + fmt(ratio, 1) + 'x is below the usual 3x benchmark; improve retention or margin before scaling ads.'
            : 'Add a CAC figure to judge whether acquisition pays.',
      ].join('\n');
    },
  });

  add({
    id: 'ebitda-margin-calculator',
    name: 'EBITDA Margin Calculator',
    group: 'Profitability Calculators',
    desc: 'Turn EBITDA and revenue into a margin, with sensitivity for target margins and peers.',
    fields: [
      { k: 'revenue', l: 'Revenue', t: 'number', v: '1800000' },
      { k: 'ebitda', l: 'EBITDA', t: 'number', v: '270000' },
      { k: 'targetMargin', l: 'Target margin for comparison (%)', t: 'number', v: '20' },
    ],
    run(v) {
      const rev = num(v.revenue);
      const ebitda = num(v.ebitda);
      const target = clamp(num(v.targetMargin), -100, 100);
      if (!(rev > 0)) return 'Enter revenue greater than 0 to compute an EBITDA margin.';
      const margin = ebitda / rev * 100;
      const gap = margin - target;
      const ebitdaAtTarget = rev * target / 100;
      const revenueAtTarget = target !== 0 ? ebitda / (target / 100) : 0;
      const bands = [5, 10, 15, 20, 25, 30].map((m) => [' ' + pad(m + '% margin', 12), padL(usd(rev * m / 100), 14), padL((rev * m / 100 - ebitda >= 0 ? '+' : '-') + usd(Math.abs(rev * m / 100 - ebitda)), 15)]);
      return [
        'EBITDA MARGIN',
        '-------------',
        'Revenue:        ' + usd(rev),
        'EBITDA:         ' + usd(ebitda),
        'EBITDA margin:  ' + fmt(margin, 2) + '%',
        '',
        'Margin = EBITDA / revenue x 100',
        'Gross profit per $100 of sales kept at the EBITDA line: ' + usd(margin),
        '',
        'Against the ' + fmt(target, 1) + '% target:',
        (gap >= 0 ? '  Ahead by ' : '  Behind by ') + fmt(Math.abs(gap), 2) + ' percentage points',
        '  EBITDA at target margin:  ' + usd(ebitdaAtTarget) + '  (' + (ebitdaAtTarget - ebitda >= 0 ? '+' : '-') + usd(Math.abs(ebitdaAtTarget - ebitda)) + ')',
        '  Revenue needed at this EBITDA: ' + usd(revenueAtTarget),
        '',
        'SENSITIVITY AT CURRENT REVENUE',
        table(['Margin', 'EBITDA', 'vs actual'], bands, [12, 14, 15]),
        '',
        margin >= 20 ? 'A margin of ' + fmt(margin, 1) + '% is strong for most operating businesses.' : margin >= 10 ? 'A margin of ' + fmt(margin, 1) + '% is typical; look for cost lines that move it 2-3 points.' : 'A thin margin: small revenue dips can wipe out EBITDA, so fixed costs deserve review.',
      ].join('\n');
    },
  });

  add({
    id: 'email-marketing-roi-calculator',
    name: 'Email Marketing ROI Calculator',
    group: 'Profitability Calculators',
    desc: 'Trace a campaign from sends through opens and clicks to revenue, profit and ROI.',
    fields: [
      { k: 'sent', l: 'Emails sent', t: 'number', v: '25000' },
      { k: 'deliveredPct', l: 'Delivered (%)', t: 'number', v: '97' },
      { k: 'openPct', l: 'Open rate (% of delivered)', t: 'number', v: '32' },
      { k: 'clickPct', l: 'Click rate (% of delivered)', t: 'number', v: '2.6' },
      { k: 'convPct', l: 'Conversion rate (% of clicks)', t: 'number', v: '4.5' },
      { k: 'aov', l: 'Average order value', t: 'number', v: '78' },
      { k: 'cost', l: 'Campaign cost', t: 'number', v: '850' },
    ],
    run(v) {
      const sent = num(v.sent);
      if (!(sent > 0)) return 'Enter a number of emails sent greater than 0.';
      const del = clamp(num(v.deliveredPct), 0, 100);
      const open = clamp(num(v.openPct), 0, 100);
      const click = clamp(num(v.clickPct), 0, 100);
      const conv = clamp(num(v.convPct), 0, 100);
      const aov = Math.max(0, num(v.aov));
      const cost = Math.max(0, num(v.cost));
      const delivered = sent * del / 100;
      const opens = delivered * open / 100;
      const clicks = delivered * click / 100;
      const conversions = clicks * conv / 100;
      const revenue = conversions * aov;
      const profit = revenue - cost;
      const roi = cost > 0 ? profit / cost * 100 : 0;
      if (!(delivered > 0)) return 'With 0% delivery there is no audience to measure. Raise the delivery rate.';
      return [
        'EMAIL CAMPAIGN FUNNEL',
        '----------------------',
        'Sent:         ' + fmt(sent, 0),
        'Delivered:    ' + fmt(delivered, 0) + '  (' + fmt(del, 1) + '%)',
        'Opened:       ' + fmt(opens, 0) + '  (' + fmt(safeDiv(opens, delivered) * 100, 2) + '% of delivered)',
        'Clicked:      ' + fmt(clicks, 0) + '  (' + fmt(safeDiv(clicks, delivered) * 100, 2) + '% of delivered)',
        'Converted:    ' + fmt(conversions, 1) + '  (' + fmt(conv, 2) + '% of clicks)',
        '',
        'Revenue:      ' + usd(revenue),
        'Cost:         ' + usd(cost),
        'Profit:       ' + usd(profit),
        'ROI:          ' + fmt(roi, 1) + '%   ((revenue - cost) / cost)',
        '',
        'Revenue per email sent: $' + fmt(safeDiv(revenue, sent), 4),
        'Revenue per click:      ' + usd(safeDiv(revenue, clicks)),
        'Cost per conversion:    ' + (conversions > 0 ? usd(safeDiv(cost, conversions)) : 'n/a (no conversions)'),
        '',
        'Funnel drop-off: delivered -> open loses ' + fmt(100 - safeDiv(opens, delivered) * 100, 1) + '%, open -> click loses ' + fmt(100 - safeDiv(clicks, Math.max(opens, 0.0001)) * 100, 1) + '%.',
        roi > 0 ? 'Each $1 of campaign cost returned ' + usd(safeDiv(revenue, cost)) + ' in revenue.' : 'The campaign did not cover its cost; test subject lines and the offer before resending.',
      ].join('\n');
    },
  });

  add({
    id: 'food-cost-calculator',
    name: 'Food Cost Calculator',
    group: 'Profitability Calculators',
    desc: 'Find plate cost, food-cost percentage and the menu price needed for a target cost ratio.',
    fields: [
      { k: 'batchCost', l: 'Ingredient cost per batch', t: 'number', v: '18.60' },
      { k: 'servings', l: 'Servings per batch', t: 'number', v: '8' },
      { k: 'wastePct', l: 'Trim and waste (%)', t: 'number', v: '5' },
      { k: 'menuPrice', l: 'Menu price per serving', t: 'number', v: '12.50' },
      { k: 'targetPct', l: 'Target food cost (%)', t: 'number', v: '30' },
      { k: 'otherVarPct', l: 'Other variable cost (% of price)', t: 'number', v: '8' },
    ],
    run(v) {
      const batch = Math.max(0, num(v.batchCost));
      const servings = Math.max(1, Math.floor(num(v.servings, 1)));
      const waste = clamp(num(v.wastePct), 0, 50);
      const price = num(v.menuPrice);
      const target = clamp(num(v.targetPct), 1, 80);
      const otherVar = clamp(num(v.otherVarPct), 0, 50);
      const plateCost = batch / servings * (1 + waste / 100);
      if (!(plateCost > 0)) return 'Enter an ingredient cost above 0 to get a plate cost.';
      const foodPct = price > 0 ? plateCost / price * 100 : 0;
      const idealPrice = plateCost / (target / 100);
      const margin = price - plateCost - price * otherVar / 100;
      const rows = [20, 25, 30, 35, 40].map((p) => [' ' + pad(p + '%', 6), padL(usd(plateCost / (p / 100)), 10), padL(usd(plateCost / (p / 100) - price), 10)]);
      return [
        'FOOD COST AND MENU PRICING',
        '--------------------------',
        'Batch cost:        ' + usd(batch) + ' for ' + servings + ' servings',
        'Cost per serving:  ' + usd(batch / servings),
        'With ' + fmt(waste, 1) + '% waste:  ' + usd(plateCost) + ' per plate',
        '',
        'Menu price:        ' + (price > 0 ? usd(price) : 'not set'),
        'Food cost %:       ' + (price > 0 ? fmt(foodPct, 2) + '%' : 'n/a'),
        'Target food cost:  ' + fmt(target, 1) + '%  ->  price of ' + usd(idealPrice),
        'Gross margin after other variable costs (' + fmt(otherVar, 1) + '%): ' + (price > 0 ? usd(margin) + ' (' + fmt(safeDiv(margin, price) * 100, 1) + '%)' : 'n/a'),
        '',
        'PRICE FOR EACH COST RATIO',
        table(['Target', 'Price', 'vs now'], rows, [6, 10, 10]),
        '',
        price > 0 && foodPct > target
          ? 'Food cost is ' + fmt(foodPct - target, 1) + ' points above target. Raise the price to ' + usd(idealPrice) + ', cut the portion, or renegotiate the main ingredient.'
          : 'Food cost is at or below target - the plate has room to absorb wage or rent increases.',
      ].join('\n');
    },
  });
  add({
    id: 'gross-profit-margin-calculator',
    name: 'Gross Profit Margin Calculator',
    group: 'Profitability Calculators',
    desc: 'Gross profit and gross margin from revenue and cost of goods sold, with markup conversion.',
    fields: [
      { k: 'revenue', l: 'Revenue (net sales)', t: 'number', v: '850000' },
      { k: 'cogs', l: 'Cost of goods sold', t: 'number', v: '510000' },
      { k: 'units', l: 'Units sold (optional)', t: 'number', v: '12000' },
    ],
    run(v) {
      const rev = num(v.revenue);
      const cogs = Math.max(0, num(v.cogs));
      const units = Math.max(0, num(v.units));
      if (!(rev > 0)) return 'Enter revenue greater than 0 to calculate gross margin.';
      if (cogs > rev) return 'COGS of ' + usd(cogs) + ' is higher than revenue of ' + usd(rev) + '. Gross profit is negative; check the inputs.';
      const gp = rev - cogs;
      const gm = gp / rev * 100;
      const markup = cogs > 0 ? gp / cogs * 100 : 0;
      const rows = [10, 20, 30, 40, 50, 60].map((m) => [' ' + pad(m + '%', 5), padL(usd(rev * m / 100), 13), padL(usd(rev * (1 - m / 100)), 13)]);
      return [
        'GROSS PROFIT MARGIN',
        '--------------------',
        'Revenue:          ' + usd(rev),
        'Cost of goods:   -$' + amt(cogs),
        'Gross profit:     ' + usd(gp),
        'Gross margin:     ' + fmt(gm, 2) + '%',
        'Markup on cost:   ' + fmt(markup, 2) + '%',
        '',
        'Margin = (revenue - COGS) / revenue x 100',
        'Each $1 of sales leaves $' + fmt(safeDiv(gp, rev), 4) + ' of gross profit before operating costs.',
        units > 0 ? 'Per unit: revenue ' + usd(rev / units) + ', cost ' + usd(cogs / units) + ', gross profit ' + usd(gp / units) : '',
        '',
        'WHAT-IF AT THIS REVENUE',
        table(['Margin', 'Gross profit', 'Max COGS'], rows, [5, 13, 13]),
        '',
        gm >= 40 ? 'A ' + fmt(gm, 1) + '% gross margin gives good cover for overhead.' : 'At ' + fmt(gm, 1) + '% gross margin, a small cost increase can erase operating profit.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'markup-calculator',
    name: 'Markup Calculator',
    group: 'Profitability Calculators',
    desc: 'Convert between cost, markup percentage, selling price and margin, in either direction.',
    fields: [
      { k: 'cost', l: 'Unit cost', t: 'number', v: '42' },
      { k: 'markupPct', l: 'Markup on cost (%)', t: 'number', v: '45' },
      { k: 'price', l: 'Known selling price (optional, 0 uses markup)', t: 'number', v: '0' },
    ],
    run(v) {
      const cost = num(v.cost);
      if (!(cost > 0)) return 'Enter a unit cost greater than 0.';
      const priceIn = num(v.price);
      const markupIn = num(v.markupPct);
      let price;
      let source;
      if (priceIn > 0) {
        price = priceIn;
        source = 'from the selling price you entered';
      } else {
        price = cost * (1 + markupIn / 100);
        source = 'from a ' + fmt(markupIn, 2) + '% markup';
      }
      const profit = price - cost;
      const markup = profit / cost * 100;
      const margin = safeDiv(profit, price) * 100;
      const rows = [30, 40, 50, 60, 75, 100].map((m) => [' ' + pad(m + '% markup', 12), padL(usd(cost * (1 + m / 100)), 11), padL(fmt(m / (100 + m) * 100, 1) + '%', 6)]);
      return [
        'MARKUP AND MARGIN',
        '------------------',
        'Cost:          ' + usd(cost),
        'Selling price: ' + usd(price) + '  (' + source + ')',
        'Profit:        ' + usd(profit) + ' per unit',
        '',
        'Markup:        ' + fmt(markup, 2) + '%   = (price - cost) / cost',
        'Margin:        ' + fmt(margin, 2) + '%   = (price - cost) / price',
        '',
        'Converting: markup = margin / (1 - margin); margin = markup / (1 + markup).',
        'A ' + fmt(markup, 1) + '% markup equals a ' + fmt(margin, 1) + '% margin. They are never the same number.',
        '',
        'PRICE AT OTHER MARKUPS',
        table(['Markup', 'Price', 'Margin'], rows, [12, 11, 6]),
        '',
        profit > 0 ? 'To double profit per unit, price at ' + usd(cost + profit * 2) + '.' : 'The price is below cost - each sale loses ' + usd(Math.abs(profit)) + '.',
      ].join('\n');
    },
  });

  add({
    id: 'net-profit-margin-calculator',
    name: 'Net Profit Margin Calculator',
    group: 'Profitability Calculators',
    desc: 'Net margin from revenue and net income, plus the revenue needed to hit a margin goal.',
    fields: [
      { k: 'revenue', l: 'Revenue', t: 'number', v: '620000' },
      { k: 'netIncome', l: 'Net income (after all costs and tax)', t: 'number', v: '43400' },
      { k: 'targetMargin', l: 'Target net margin (%)', t: 'number', v: '10' },
    ],
    run(v) {
      const rev = num(v.revenue);
      if (!(rev > 0)) return 'Enter revenue greater than 0 to compute net margin.';
      const ni = num(v.netIncome);
      const target = clamp(num(v.targetMargin), -50, 80);
      const margin = ni / rev * 100;
      const profitPer100 = margin;
      const revenueForTarget = target !== 0 ? ni / (target / 100) : 0;
      const neededProfit = rev * target / 100;
      return [
        'NET PROFIT MARGIN',
        '-----------------',
        'Revenue:      ' + usd(rev),
        'Net income:   ' + usd(ni),
        'Net margin:   ' + fmt(margin, 2) + '%',
        '',
        'Net margin = net income / revenue x 100',
        'Out of every $100 of sales, the business keeps ' + usd(profitPer100) + ' as net profit.',
        'Total costs and taxes absorb ' + usd(100 - profitPer100) + ' of each $100.',
        '',
        'TO REACH A ' + fmt(target, 1) + '% MARGIN',
        '  Profit needed at this revenue: ' + usd(neededProfit) + '  (' + (neededProfit - ni >= 0 ? '+' : '-') + usd(Math.abs(neededProfit - ni)) + ' vs now)',
        '  Revenue needed at this profit: ' + (revenueForTarget > 0 ? usd(revenueForTarget) : 'not achievable - profit must be positive') + (revenueForTarget > rev ? '  (a ' + fmt((revenueForTarget / rev - 1) * 100, 1) + '% increase)' : ''),
        '',
        margin < 0
          ? 'The business is loss-making: every sale widens the loss until costs or prices change.'
          : margin < 5
            ? 'A thin net margin leaves little room for a bad quarter.'
            : 'A net margin of ' + fmt(margin, 1) + '% compares well with typical small-business results of 5-10%.',
      ].join('\n');
    },
  });

  add({
    id: 'nps-net-promoter-score-calculator',
    name: 'NPS (Net Promoter Score) Calculator',
    group: 'Profitability Calculators',
    desc: 'Net Promoter Score from response counts, with the promoter, passive and detractor mix.',
    fields: [
      { k: 'promoters', l: 'Promoters (score 9-10)', t: 'number', v: '128' },
      { k: 'passives', l: 'Passives (score 7-8)', t: 'number', v: '54' },
      { k: 'detractors', l: 'Detractors (score 0-6)', t: 'number', v: '31' },
    ],
    run(v) {
      const p = Math.max(0, num(v.promoters));
      const pa = Math.max(0, num(v.passives));
      const d = Math.max(0, num(v.detractors));
      const total = p + pa + d;
      if (!(total > 0)) return 'Enter at least one survey response to calculate NPS.';
      const pp = p / total * 100;
      const pap = pa / total * 100;
      const dp = d / total * 100;
      const nps = pp - dp;
      const band = nps >= 70 ? 'Excellent (world class)' : nps >= 50 ? 'Excellent' : nps >= 30 ? 'Good' : nps >= 0 ? 'Needs work' : 'Critical';
      const rows = [
        ['Promoters', p, pp],
        ['Passives', pa, pap],
        ['Detractors', d, dp],
      ].map((r) => [' ' + pad(r[0], 11), padL(fmt(r[1], 0), 7), padL(fmt(r[2], 2) + '%', 8), ' ' + '#'.repeat(clamp(Math.round(r[2] / 4), 0, 25))]);
      return [
        'NET PROMOTER SCORE',
        '-------------------',
        'Responses: ' + fmt(total, 0),
        '',
        table(['Group', 'Count', 'Share', 'Mix'], rows, [11, 7, 8, 20]),
        '',
        'Promoters:  ' + fmt(pp, 2) + '%',
        'Passives:   ' + fmt(pap, 2) + '%',
        'Detractors: ' + fmt(dp, 2) + '%',
        '',
        'NPS = % promoters - % detractors = ' + fmt(pp, 1) + ' - ' + fmt(dp, 1) + ' = ' + fmt(nps, 1),
        'Rating: ' + band,
        '',
        'Moving 1 detractor to passive lifts NPS by ' + fmt(safeDiv(100, total), 2) + ' points;',
        'moving 1 passive to promoter lifts it by the same ' + fmt(safeDiv(100, total), 2) + ' points.',
        'Scores above +50 are strong; below 0 means more critics than fans.',
      ].join('\n');
    },
  });

  add({
    id: 'operating-margin-calculator',
    name: 'Operating Margin Calculator',
    group: 'Profitability Calculators',
    desc: 'Operating margin from revenue and operating income, with an opex ratio breakdown.',
    fields: [
      { k: 'revenue', l: 'Revenue', t: 'number', v: '1450000' },
      { k: 'operatingIncome', l: 'Operating income (EBIT)', t: 'number', v: '203000' },
      { k: 'cogs', l: 'Cost of goods sold (optional)', t: 'number', v: '812000' },
    ],
    run(v) {
      const rev = num(v.revenue);
      if (!(rev > 0)) return 'Enter revenue greater than 0 to compute operating margin.';
      const oi = num(v.operatingIncome);
      const cogs = Math.max(0, num(v.cogs));
      const margin = oi / rev * 100;
      const opex = rev - cogs - oi;
      const rows = [
        ['Revenue', rev, 100],
        ['Cost of goods sold', cogs, safeDiv(cogs, rev) * 100],
        ['Operating expenses', Math.max(0, opex), safeDiv(Math.max(0, opex), rev) * 100],
        ['Operating income', oi, margin],
      ].map((r) => [' ' + pad(r[0], 20), padL(usd(r[1]), 14), padL(fmt(r[2], 1) + '%', 7)]);
      return [
        'OPERATING MARGIN',
        '-----------------',
        'Revenue:           ' + usd(rev),
        'Operating income:  ' + usd(oi),
        'Operating margin:  ' + fmt(margin, 2) + '%',
        '',
        'Margin = operating income / revenue x 100',
        '',
        table(['Line', 'Amount', '% revenue'], rows, [20, 14, 7]),
        '',
        cogs > 0 ? 'Implied operating expenses: ' + usd(Math.max(0, opex)) + ' (' + fmt(safeDiv(Math.max(0, opex), rev) * 100, 1) + '% of revenue).' : 'Add COGS to see the operating expense split.',
        'Every extra $10,000 of revenue at this margin adds ' + usd(margin * 100) + ' of operating income.',
        '',
        margin >= 15 ? 'A ' + fmt(margin, 1) + '% operating margin shows solid cost control.' : margin >= 5 ? 'A ' + fmt(margin, 1) + '% operating margin is modest; fixed costs are absorbing gains.' : 'A thin or negative operating margin - the core business is barely covering its running costs.',
      ].join('\n');
    },
  });

  add({
    id: 'operating-profit-percentage-calculator',
    name: 'Operating Profit Percentage Calculator',
    group: 'Profitability Calculators',
    desc: 'Express operating profit as a percentage of sales, with profit per unit and cost ratios.',
    fields: [
      { k: 'sales', l: 'Net sales', t: 'number', v: '980000' },
      { k: 'operatingProfit', l: 'Operating profit', t: 'number', v: '127400' },
      { k: 'units', l: 'Units sold', t: 'number', v: '4000' },
    ],
    run(v) {
      const sales = num(v.sales);
      if (!(sales > 0)) return 'Enter net sales greater than 0.';
      const op = num(v.operatingProfit);
      const units = Math.max(0, num(v.units));
      const pct = op / sales * 100;
      const costRatio = 100 - pct;
      return [
        'OPERATING PROFIT PERCENTAGE',
        '---------------------------',
        'Net sales:         ' + usd(sales),
        'Operating profit:  ' + usd(op),
        'Operating profit %: ' + fmt(pct, 2) + '%',
        '',
        'Formula: operating profit / net sales x 100',
        'Operating cost ratio: ' + fmt(costRatio, 2) + '% of sales',
        units > 0 ? 'Profit per unit: ' + usd(op / units) + '   Sales per unit: ' + usd(sales / units) : '',
        '',
        'SCALE TEST: SAME PERCENTAGE, MORE SALES',
        [10, 25, 50, 100].map((g) => '  +' + pad(g + '% sales', 10) + ' -> ' + usd(op * (1 + g / 100)) + ' operating profit').join('\n'),
        '',
        pct >= 15 ? 'Strong: ' + fmt(pct, 1) + '% operating profit means operations are efficient.' : pct >= 0 ? 'Positive but modest at ' + fmt(pct, 1) + '%; each point of margin is worth ' + usd(sales / 100) + '.' : 'Negative operating profit: the business loses ' + usd(Math.abs(pct)) + ' for every $100 of sales.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'profit-to-sales-ratio-calculator',
    name: 'Profit to Sales Ratio Calculator',
    group: 'Profitability Calculators',
    desc: 'Profit-to-sales ratio as a percentage and per dollar of sales, with a trend comparison.',
    fields: [
      { k: 'profit', l: 'Net profit', t: 'number', v: '96000' },
      { k: 'sales', l: 'Net sales', t: 'number', v: '760000' },
      { k: 'priorProfit', l: 'Prior period profit', t: 'number', v: '82000' },
      { k: 'priorSales', l: 'Prior period sales', t: 'number', v: '700000' },
    ],
    run(v) {
      const sales = num(v.sales);
      if (!(sales > 0)) return 'Enter net sales greater than 0 for the current period.';
      const profit = num(v.profit);
      const ratio = profit / sales * 100;
      const priorProfit = num(v.priorProfit);
      const priorSales = num(v.priorSales);
      const priorRatio = priorSales > 0 ? priorProfit / priorSales * 100 : 0;
      const delta = priorSales > 0 ? ratio - priorRatio : 0;
      return [
        'PROFIT TO SALES RATIO',
        '---------------------',
        'Net profit:  ' + usd(profit),
        'Net sales:   ' + usd(sales),
        'Ratio:       ' + fmt(ratio, 2) + '%',
        'Per $1 of sales: ' + fmt(profit / sales, 4) + ' of profit',
        '',
        priorSales > 0 ? 'Prior period ratio: ' + fmt(priorRatio, 2) + '%' : 'Add prior period figures to compare.',
        priorSales > 0 ? 'Change: ' + (delta >= 0 ? '+' : '') + fmt(delta, 2) + ' percentage points' : '',
        priorSales > 0 ? 'Sales growth: ' + fmt((sales / priorSales - 1) * 100, 2) + '%   Profit growth: ' + fmt((priorProfit !== 0 ? (profit / priorProfit - 1) * 100 : 0), 2) + '%' : '',
        '',
        priorSales > 0
          ? (profit / sales > priorProfit / priorSales && delta > 0
              ? 'Both sales and the ratio improved - growth is profitable, not bought.'
              : delta < 0
                ? 'The ratio slipped: sales grew slower than costs, or margin was traded for volume.'
                : 'The ratio held steady while the business grew.')
          : 'Track this ratio over several periods; one year is noise.',
        '',
        'Industry yardsticks: retail 2-5%, manufacturing 5-10%, services 10-20%.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'retention-rate-cohort-calculator',
    name: 'Retention Rate Cohort Calculator',
    group: 'Profitability Calculators',
    desc: 'Turn cohort counts by period into retention, churn and average-customer-lifetime figures.',
    fields: [
      { k: 'cohort', l: 'Starting cohort size', t: 'number', v: '1000' },
      { k: 'counts', l: 'Active users at each later period', t: 'textarea', v: '820\n705\n640\n590\n553\n520' },
      { k: 'period', l: 'Period length', t: 'select', v: 'month', o: ['month', 'week', 'quarter', 'year'], opts: ['month', 'week', 'quarter', 'year'] },
    ],
    run(v) {
      const start = num(v.cohort);
      if (!(start > 0)) return 'Enter a starting cohort size greater than 0.';
      const counts = numList(v.counts).filter((n) => n >= 0);
      if (!counts.length) return 'Add the active users at each later period, one number per line.';
      const capped = counts.map((n) => Math.min(n, start));
      const rows = [];
      let prev = start;
      let sumRate = 0;
      capped.forEach((n, i) => {
        const rate = n / start * 100;
        const periodRate = prev > 0 ? n / prev * 100 : 0;
        sumRate += rate;
        rows.push([
          ' ' + pad('Period ' + (i + 1), 9),
          padL(fmt(n, 0), 7),
          padL(fmt(rate, 1) + '%', 7),
          padL(fmt(periodRate, 1) + '%', 8),
          padL(fmt(100 - rate, 1) + '%', 7),
        ]);
        prev = n;
      });
      const last = capped[capped.length - 1];
      const avgRetention = sumRate / capped.length;
      const avgMonthly = Math.pow(Math.max(last / start, 1e-9), 1 / capped.length);
      const churnRate = 1 - avgMonthly;
      const lifetime = churnRate > 0 ? 1 / churnRate : 0;
      return [
        'COHORT RETENTION ANALYSIS',
        '-------------------------',
        'Starting cohort: ' + fmt(start, 0) + '   Period unit: ' + v.period,
        '',
        table(['Period', 'Active', 'Retained', 'Step', 'Churned'], rows, [9, 7, 7, 8, 7]),
        '',
        'Period ' + capped.length + ' retention: ' + fmt(last / start * 100, 1) + '%  (' + fmt(last, 0) + ' of ' + fmt(start, 0) + ')',
        'Average retention across periods: ' + fmt(avgRetention, 1) + '%',
        'Implied churn per ' + v.period + ': ' + fmt(churnRate * 100, 2) + '%',
        'Average customer lifetime: ' + (lifetime > 0 ? fmt(lifetime, 1) + ' ' + v.period + 's' : 'not estimable'),
        'Annual retention (if ' + v.period + 'ly): ' + fmt(Math.pow(Math.max(1 - churnRate, 0), v.period === 'month' ? 12 : v.period === 'week' ? 52 : v.period === 'quarter' ? 4 : 1) * 100, 1) + '%',
        '',
        last / start * 100 >= 50 ? 'Half the cohort survives to the last period - healthy for most subscription products.' : 'Retention falls below half: early-life engagement is the place to improve first.',
      ].join('\n');
    },
  });

  add({
    id: 'return-on-assets-ratio-calculator',
    name: 'Return on Assets Ratio Calculator',
    group: 'Profitability Calculators',
    desc: 'ROA from net income and total assets, using average assets when start and end values are known.',
    fields: [
      { k: 'netIncome', l: 'Net income', t: 'number', v: '184000' },
      { k: 'assetsEnd', l: 'Total assets at period end', t: 'number', v: '2100000' },
      { k: 'assetsStart', l: 'Total assets at period start (optional)', t: 'number', v: '1950000' },
      { k: 'assetTurnover', l: 'Asset turnover (sales / assets)', t: 'number', v: '1.35' },
    ],
    run(v) {
      const ni = num(v.netIncome);
      const end = num(v.assetsEnd);
      const startA = num(v.assetsStart);
      if (!(end > 0) && !(startA > 0)) return 'Enter total assets greater than 0.';
      const avg = startA > 0 && end > 0 ? (startA + end) / 2 : (end > 0 ? end : startA);
      const roa = ni / avg * 100;
      const roaEnd = end > 0 ? ni / end * 100 : 0;
      const turnover = Math.max(0, num(v.assetTurnover));
      const impliedMargin = turnover > 0 ? roa / turnover : 0;
      return [
        'RETURN ON ASSETS',
        '-----------------',
        'Net income:        ' + usd(ni),
        'Assets (end):      ' + usd(end),
        startA > 0 ? 'Assets (start):    ' + usd(startA) : 'Assets (start):    not provided',
        'Average assets:    ' + usd(avg),
        '',
        'ROA = net income / average total assets x 100',
        'ROA: ' + fmt(roa, 2) + '%',
        end > 0 ? 'ROA on period-end assets: ' + fmt(roaEnd, 2) + '%' : '',
        'Profit generated per $1 of assets: $' + fmt(ni / avg, 4),
        '',
        turnover > 0 ? 'DuPont check: ROA = margin x asset turnover' : 'Add asset turnover to decompose ROA',
        turnover > 0 ? '  Implied net margin: ' + fmt(impliedMargin, 2) + '%  (ROA ' + fmt(roa, 2) + '% / turnover ' + fmt(turnover, 2) + ')' : '',
        turnover > 0 ? '  Revenue implied by turnover: ' + usd(turnover * avg) : '',
        '',
        roa >= 10 ? 'A ' + fmt(roa, 1) + '% ROA is strong - assets are working hard.' : roa >= 5 ? 'A ' + fmt(roa, 1) + '% ROA is moderate.' : 'A low ROA: either margins are thin or assets are underused.',
      ].filter(Boolean).join('\n');
    },
  });
  add({
    id: 'return-on-equity-calculator',
    name: 'Return On Equity Calculator',
    group: 'Profitability Calculators',
    desc: 'ROE with a DuPont breakdown into margin, asset turnover and financial leverage.',
    fields: [
      { k: 'netIncome', l: 'Net income', t: 'number', v: '215000' },
      { k: 'equity', l: 'Shareholders equity (average)', t: 'number', v: '1250000' },
      { k: 'revenue', l: 'Revenue', t: 'number', v: '2600000' },
      { k: 'assets', l: 'Total assets', t: 'number', v: '2400000' },
    ],
    run(v) {
      const ni = num(v.netIncome);
      const eq = num(v.equity);
      const rev = Math.max(0, num(v.revenue));
      const assets = Math.max(0, num(v.assets));
      if (!(eq > 0)) return 'Enter shareholders equity greater than 0; ROE needs positive equity to mean anything.';
      const roe = ni / eq * 100;
      const margin = rev > 0 ? ni / rev * 100 : 0;
      const turnover = assets > 0 ? rev / assets : 0;
      const leverage = eq > 0 ? assets / eq : 0;
      const dupont = margin * turnover * leverage;
      const rows = [
        ['Net margin', margin, 'net income / revenue'],
        ['Asset turnover', turnover, 'revenue / assets'],
        ['Equity multiplier', leverage, 'assets / equity'],
      ].map((r) => [' ' + pad(r[0], 17), padL(fmt(r[1], 2), 7), padL(' ' + r[2], 25)]);
      return [
        'RETURN ON EQUITY',
        '-----------------',
        'Net income:   ' + usd(ni),
        'Equity:       ' + usd(eq),
        'ROE:          ' + fmt(roe, 2) + '%',
        'Profit per $1 of equity: $' + fmt(ni / eq, 4),
        '',
        'DU PONT DECOMPOSITION',
        table(['Driver', 'Value', 'Formula'], rows, [17, 7, 25]),
        '',
        'ROE = ' + fmt(margin, 2) + '% x ' + fmt(turnover, 2) + ' x ' + fmt(leverage, 2) + ' = ' + fmt(dupont, 2) + '%',
        'DuPont total matches direct ROE: ' + (Math.abs(dupont - roe) < 0.01 ? 'yes' : 'no - check the revenue and asset inputs'),
        '',
        leverage > 3 ? 'Leverage of ' + fmt(leverage, 2) + 'x is lifting ROE; the same return would be lower with less debt and riskier in a downturn.' : 'Leverage of ' + fmt(leverage, 2) + 'x is moderate.',
        roe >= 15 ? 'A ' + fmt(roe, 1) + '% ROE is a good result for most sectors.' : 'A ' + fmt(roe, 1) + '% ROE trails the 10-15% range many investors look for.',
      ].join('\n');
    },
  });

  add({
    id: 'return-on-net-assets-calculator',
    name: 'Return On Net Assets Calculator',
    group: 'Profitability Calculators',
    desc: 'RONA from net income and net assets, built from fixed assets plus working capital.',
    fields: [
      { k: 'netIncome', l: 'Net income', t: 'number', v: '148000' },
      { k: 'fixedAssets', l: 'Fixed assets (net of depreciation)', t: 'number', v: '1100000' },
      { k: 'currentAssets', l: 'Current assets', t: 'number', v: '420000' },
      { k: 'currentLiabilities', l: 'Current liabilities', t: 'number', v: '260000' },
    ],
    run(v) {
      const ni = num(v.netIncome);
      const fixed = Math.max(0, num(v.fixedAssets));
      const ca = Math.max(0, num(v.currentAssets));
      const cl = Math.max(0, num(v.currentLiabilities));
      const wc = ca - cl;
      const netAssets = fixed + wc;
      if (!(netAssets > 0)) return 'Net assets are zero or negative (' + fmt(netAssets, 2) + '). RONA needs positive net assets to be meaningful.';
      const rona = ni / netAssets * 100;
      const rows = [
        ['Fixed assets', fixed],
        ['Current assets', ca],
        ['Current liabilities', -cl],
        ['Working capital', wc],
        ['NET ASSETS', netAssets],
      ].map((r) => [' ' + pad(r[0], 20), padL(usd(r[1]), 14)]);
      return [
        'RETURN ON NET ASSETS',
        '---------------------',
        table(['Item', 'Amount'], rows, [20, 14]),
        '',
        'RONA = net income / (fixed assets + working capital) x 100',
        'RONA: ' + fmt(rona, 2) + '%',
        'Profit per $1 of net assets: $' + fmt(ni / netAssets, 4),
        '',
        wc < 0 ? 'Working capital is negative: suppliers and customers are funding operations.' : 'Working capital ties up ' + usd(wc) + ' of the asset base.',
        ni < 0 ? 'Net income is negative, so RONA is negative too.' : rona >= 12 ? 'A ' + fmt(rona, 1) + '% RONA is a solid operating return.' : 'A ' + fmt(rona, 1) + '% RONA leaves limited room to fund replacement of fixed assets.',
        '',
        'To reach 15% RONA income would need to be ' + usd(netAssets * 0.15) + ', a change of ' + usd(netAssets * 0.15 - ni) + '.',
      ].join('\n');
    },
  });

  add({
    id: 'return-on-sales-calculator',
    name: 'Return On Sales Calculator',
    group: 'Profitability Calculators',
    desc: 'Return on sales (operating profit margin) with a per-unit view and margin sensitivity.',
    fields: [
      { k: 'sales', l: 'Net sales', t: 'number', v: '740000' },
      { k: 'operatingProfit', l: 'Operating profit (EBIT)', t: 'number', v: '96300' },
      { k: 'units', l: 'Units sold', t: 'number', v: '5200' },
    ],
    run(v) {
      const sales = num(v.sales);
      if (!(sales > 0)) return 'Enter net sales greater than 0.';
      const op = num(v.operatingProfit);
      const units = Math.max(0, num(v.units));
      const ros = op / sales * 100;
      const rows = [10000, 25000, 50000].map((extra) => {
        const newSales = sales + extra;
        const newOp = op + extra * (1 - 0) ;
        return [' ' + pad('+' + fmt(extra, 0) + ' sales', 12), padL(usd(newSales), 13), padL(fmt(newOp / newSales * 100, 2) + '%', 7)];
      });
      return [
        'RETURN ON SALES',
        '----------------',
        'Net sales:        ' + usd(sales),
        'Operating profit: ' + usd(op),
        'Return on sales:  ' + fmt(ros, 2) + '%',
        '',
        'ROS = operating profit / net sales x 100',
        'Operating profit per $1 of sales: $' + fmt(op / sales, 4),
        'Cost and expense share of sales: ' + fmt(100 - ros, 2) + '%',
        units > 0 ? 'Operating profit per unit: ' + usd(op / units) + '  (sales per unit ' + usd(sales / units) + ')' : '',
        '',
        ros >= 20 ? 'A ' + fmt(ros, 1) + '% return on sales is high - common in software and services.' : ros >= 8 ? 'A ' + fmt(ros, 1) + '% return on sales is typical of a well-run operation.' : ros >= 0 ? 'A slim ' + fmt(ros, 1) + '% return on sales: small cost changes move profit a lot.' : 'Negative return on sales - the operation is losing money on every sale.',
        '',
        'Every 1 percentage point of ROS is worth ' + usd(sales / 100) + ' of profit at this sales level.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'roce-calculator',
    name: 'ROCE Calculator',
    group: 'Profitability Calculators',
    desc: 'Return on capital employed from EBIT and the asset base less current liabilities.',
    fields: [
      { k: 'ebit', l: 'EBIT (operating profit)', t: 'number', v: '342000' },
      { k: 'totalAssets', l: 'Total assets', t: 'number', v: '2800000' },
      { k: 'currentLiabilities', l: 'Current liabilities', t: 'number', v: '540000' },
      { k: 'wacc', l: 'Cost of capital for comparison (%)', t: 'number', v: '9' },
    ],
    run(v) {
      const ebit = num(v.ebit);
      const assets = Math.max(0, num(v.totalAssets));
      const cl = Math.max(0, num(v.currentLiabilities));
      const wacc = clamp(num(v.wacc), 0, 40);
      const capital = assets - cl;
      if (!(capital > 0)) return 'Capital employed is zero or negative (' + fmt(capital, 2) + '). Reduce current liabilities or raise total assets.';
      const roce = ebit / capital * 100;
      const spread = roce - wacc;
      const excess = ebit - capital * wacc / 100;
      return [
        'RETURN ON CAPITAL EMPLOYED',
        '---------------------------',
        'EBIT:                 ' + usd(ebit),
        'Total assets:         ' + usd(assets),
        'Current liabilities: -$' + amt(cl),
        'Capital employed:     ' + usd(capital),
        '',
        'ROCE = EBIT / capital employed x 100',
        'ROCE: ' + fmt(roce, 2) + '%',
        'Cost of capital: ' + fmt(wacc, 2) + '%',
        'Spread over cost of capital: ' + (spread >= 0 ? '+' : '') + fmt(spread, 2) + ' points',
        'Economic profit (EBIT - capital charge): ' + usd(excess),
        '',
        'EBIT needed to match the cost of capital: ' + usd(capital * wacc / 100),
        '',
        spread > 0
          ? 'The business earns ' + fmt(roce, 1) + '% on capital, above the ' + fmt(wacc, 1) + '% it costs to raise it - each new project at this return adds value.'
          : 'ROCE is below the cost of capital: growth at this return would destroy value unless margins improve.',
        '',
        'Capital turnover: ' + fmt(safeDiv(ebit, capital), 3) + ' (EBIT per $1 of capital)',
      ].join('\n');
    },
  });

  add({
    id: 'saas-pricing-calculator',
    name: 'SaaS Pricing Calculator',
    group: 'Profitability Calculators',
    desc: 'Test a subscription price against churn, CAC and margin to see LTV, payback and a target price.',
    fields: [
      { k: 'price', l: 'Monthly price per customer', t: 'number', v: '49' },
      { k: 'churnPct', l: 'Monthly churn (%)', t: 'number', v: '2.5' },
      { k: 'marginPct', l: 'Gross margin (%)', t: 'number', v: '80' },
      { k: 'cac', l: 'Customer acquisition cost', t: 'number', v: '180' },
      { k: 'targetRatio', l: 'Target LTV : CAC ratio', t: 'number', v: '3' },
      { k: 'customers', l: 'Customers at this price', t: 'number', v: '400' },
      { k: 'fixedCosts', l: 'Monthly fixed costs', t: 'number', v: '9000' },
    ],
    run(v) {
      const price = num(v.price);
      const churn = clamp(num(v.churnPct), 0.01, 100);
      const margin = clamp(num(v.marginPct), 1, 100);
      const cac = Math.max(0, num(v.cac));
      const targetRatio = clamp(num(v.targetRatio, 3), 0.1, 20);
      const customers = Math.max(0, num(v.customers));
      if (!(price > 0)) return 'Enter a monthly price greater than 0.';
      const grossPerCustomer = price * margin / 100;
      const lifetimeMonths = 1 / (churn / 100);
      const ltv = grossPerCustomer * lifetimeMonths;
      const ratio = cac > 0 ? ltv / cac : 0;
      const payback = grossPerCustomer > 0 ? cac / grossPerCustomer : 0;
      const mrr = price * customers;
      const arr = mrr * 12;
      const grossProfit = mrr * margin / 100;
      const netMonthly = grossProfit - Math.max(0, num(v.fixedCosts));
      const neededLtv = cac * targetRatio;
      const neededPrice = margin > 0 ? neededLtv / lifetimeMonths / (margin / 100) : 0;
      const rows = [0.5, 1, 1.5, 2, 3].map((mult) => {
        const p = price * mult;
        const l = p * margin / 100 * lifetimeMonths;
        return [' ' + pad('$' + fmt(p, 0) + '/mo', 9), padL(usd(l), 11), padL(cac > 0 ? fmt(l / cac, 2) + 'x' : 'n/a', 7), padL(usd(p * customers * 12), 14)];
      });
      return [
        'SAAS PRICING CHECK',
        '-------------------',
        'Price: ' + usd(price) + '/month   Gross margin: ' + fmt(margin, 1) + '%   Churn: ' + fmt(churn, 2) + '%/mo',
        'Gross profit per customer per month: ' + usd(grossPerCustomer),
        'Average lifetime: ' + fmt(lifetimeMonths, 1) + ' months',
        '',
        'LTV:            ' + usd(ltv),
        'CAC:            ' + usd(cac),
        'LTV : CAC:      ' + (cac > 0 ? fmt(ratio, 2) + 'x  (target ' + fmt(targetRatio, 1) + 'x)' : 'n/a - no CAC entered'),
        'CAC payback:    ' + (cac > 0 ? fmt(payback, 1) + ' months' : 'immediate'),
        '',
        'AT ' + fmt(customers, 0) + ' CUSTOMERS',
        '  MRR: ' + usd(mrr) + '   ARR: ' + usd(arr),
        '  Gross profit: ' + usd(grossProfit) + '/mo',
        '  After fixed costs: ' + usd(netMonthly) + '/mo',
        '  Breakeven customers: ' + (grossPerCustomer > 0 ? fmt(Math.ceil(Math.max(0, num(v.fixedCosts)) / grossPerCustomer), 0) : 'n/a'),
        '',
        'TO HIT ' + fmt(targetRatio, 1) + 'x LTV:CAC',
        '  Price needed: ' + usd(neededPrice) + '/mo' + (neededPrice > price ? '  (+' + usd(neededPrice - price) + ')' : '  (already covered)'),
        neededPrice <= price ? '  Current price already supports the target ratio.' : '  Or cut churn to ' + fmt(safeDiv(cac * targetRatio * (churn / 100), price * margin / 100) * 100, 2) + '%/mo, or lower CAC.',
        '',
        'PRICE SENSITIVITY',
        table(['Price', 'LTV', 'LTV/CAC', 'ARR'], rows, [9, 11, 7, 14]),
        '',
        'Rule of thumb: keep payback under 12 months and LTV at least 3x CAC.',
      ].join('\n');
    },
  });

  add({
    id: 'side-hustle-roi-calculator',
    name: 'Side Hustle ROI Calculator',
    group: 'Profitability Calculators',
    desc: 'Judge a side hustle on cash ROI, time-adjusted hourly profit and months to break even.',
    fields: [
      { k: 'startup', l: 'Startup cost', t: 'number', v: '1200' },
      { k: 'monthlyRevenue', l: 'Revenue per month', t: 'number', v: '900' },
      { k: 'monthlyCosts', l: 'Running costs per month', t: 'number', v: '260' },
      { k: 'hoursMonth', l: 'Hours worked per month', t: 'number', v: '30' },
      { k: 'months', l: 'Months to evaluate', t: 'number', v: '12' },
    ],
    run(v) {
      const startup = Math.max(0, num(v.startup));
      const rev = Math.max(0, num(v.monthlyRevenue));
      const costs = Math.max(0, num(v.monthlyCosts));
      const hours = Math.max(0, num(v.hoursMonth));
      const months = clamp(num(v.months, 12), 1, 120);
      if (!(rev > 0)) return 'Enter monthly revenue above 0 to evaluate the side hustle.';
      const profitMonth = rev - costs;
      const totalProfit = profitMonth * months;
      const net = totalProfit - startup;
      const roi = startup > 0 ? net / startup * 100 : 0;
      const hourly = hours > 0 ? profitMonth / hours : 0;
      const breakeven = profitMonth > 0 ? startup / profitMonth : 0;
      const totalHours = hours * months;
      return [
        'SIDE HUSTLE RETURN',
        '-------------------',
        'Startup cost:      ' + usd(startup),
        'Monthly revenue:   ' + usd(rev),
        'Monthly costs:    -$' + amt(costs),
        'Monthly profit:    ' + usd(profitMonth),
        'Hours per month:   ' + fmt(hours, 1),
        '',
        'Over ' + fmt(months, 0) + ' months:',
        '  Cumulative profit before startup: ' + usd(totalProfit),
        '  Net after startup cost:           ' + usd(net),
        '  ROI:                             ' + fmt(roi, 1) + '%',
        '',
        'Effective hourly profit: ' + (hours > 0 ? usd(hourly) + '/hour' : 'no hours entered'),
        'Annualised profit: ' + usd(profitMonth * 12) + '   Annualised ROI: ' + fmt(startup > 0 ? profitMonth * 12 / startup * 100 : 0, 1) + '%',
        'Payback: ' + (profitMonth > 0 ? fmt(breakeven, 1) + ' months' : 'never at the current monthly profit'),
        'Total hours over the period: ' + fmt(totalHours, 0) + (totalHours > 0 ? '  (' + fmt(safeDiv(net, totalHours), 2) + ' per hour including startup)' : ''),
        '',
        hourly < 15 && hours > 0 ? 'At ' + usd(hourly) + ' per hour this hustle competes poorly with paid work - raise prices or cut hours.' : hours > 0 ? 'At ' + usd(hourly) + ' per hour the time is reasonably rewarded.' : 'Add hours to judge the value of your time.',
      ].join('\n');
    },
  });

  add({
    id: 'wholesale-price-calculator',
    name: 'Wholesale Price Calculator',
    group: 'Profitability Calculators',
    desc: 'Set a wholesale price from unit cost, then show the retailer markup and your two-tier margin.',
    fields: [
      { k: 'unitCost', l: 'Your cost per unit', t: 'number', v: '18' },
      { k: 'wholesaleMarginPct', l: 'Your target margin on wholesale (%)', t: 'number', v: '40' },
      { k: 'retailMarkupPct', l: 'Retailer markup on wholesale (%)', t: 'number', v: '100' },
      { k: 'units', l: 'Units per wholesale order', t: 'number', v: '120' },
    ],
    run(v) {
      const cost = num(v.unitCost);
      const margin = clamp(num(v.wholesaleMarginPct), 1, 90);
      const retailMarkup = clamp(num(v.retailMarkupPct), 1, 300);
      const units = Math.max(0, num(v.units));
      if (!(cost > 0)) return 'Enter a unit cost greater than 0.';
      const wholesale = cost / (1 - margin / 100);
      const wholesaleProfit = wholesale - cost;
      const msrp = wholesale * (1 + retailMarkup / 100);
      const retailProfit = msrp - wholesale;
      const totalWholesale = wholesale * units;
      const orderProfit = wholesaleProfit * units;
      const rows = [50, 100, 150, 200].map((m) => [' ' + pad(m + '% markup', 11), padL(usd(wholesale * (1 + m / 100)), 10), padL(usd(wholesale * (1 + m / 100) - wholesale), 9)]);
      return [
        'WHOLESALE PRICING',
        '------------------',
        'Unit cost:            ' + usd(cost),
        'Wholesale price:      ' + usd(wholesale) + '   (margin ' + fmt(margin, 1) + '%)',
        'Your profit per unit: ' + usd(wholesaleProfit),
        'Retail markup ' + fmt(retailMarkup, 0) + '%: MSRP ' + usd(msrp) + '   retailer keeps ' + usd(retailProfit) + ' (' + fmt(safeDiv(retailProfit, msrp) * 100, 1) + '% of retail)',
        '',
        'Wholesale order of ' + fmt(units, 0) + ' units:',
        '  Invoice:        ' + usd(totalWholesale),
        '  Your profit:    ' + usd(orderProfit),
        '  Cost of goods:  ' + usd(cost * units),
        '',
        'Markup vs margin check: a ' + fmt(margin, 1) + '% margin equals a ' + fmt(safeDiv(wholesaleProfit, cost) * 100, 1) + '% markup on cost.',
        'Keep wholesale at least 50% of MSRP so retail partners have room to discount.',
        '',
        'MSRP AT OTHER RETAIL MARKUPS',
        table(['Retailer', 'MSRP', 'Their profit'], rows, [11, 10, 9]),
      ].join('\n');
    },
  });

  add({
    id: '1031-exchange-calculator',
    name: '1031 Exchange Calculator',
    group: 'Real Estate Calculators',
    desc: 'Estimate realised gain, taxable boot and the basis of a like-kind replacement property.',
    fields: [
      { k: 'salePrice', l: 'Sale price of relinquished property', t: 'number', v: '850000' },
      { k: 'sellingCosts', l: 'Selling costs and commissions', t: 'number', v: '51000' },
      { k: 'originalBasis', l: 'Original purchase price (basis)', t: 'number', v: '380000' },
      { k: 'improvements', l: 'Capital improvements', t: 'number', v: '60000' },
      { k: 'depreciation', l: 'Depreciation taken', t: 'number', v: '120000' },
      { k: 'oldLoan', l: 'Mortgage paid off on the old property', t: 'number', v: '300000' },
      { k: 'replacementPrice', l: 'Replacement property price', t: 'number', v: '900000' },
      { k: 'newLoan', l: 'New mortgage on the replacement', t: 'number', v: '330000' },
      { k: 'cashBoot', l: 'Cash taken out (boot)', t: 'number', v: '0' },
    ],
    run(v) {
      const sale = num(v.salePrice);
      if (!(sale > 0)) return 'Enter a sale price greater than 0.';
      const costs = Math.max(0, num(v.sellingCosts));
      const basis0 = Math.max(0, num(v.originalBasis));
      const improve = Math.max(0, num(v.improvements));
      const dep = Math.max(0, num(v.depreciation));
      const oldLoan = Math.max(0, num(v.oldLoan));
      const repl = Math.max(0, num(v.replacementPrice));
      const newLoan = Math.max(0, num(v.newLoan));
      const cashBoot = Math.max(0, num(v.cashBoot));
      const netSale = sale - costs;
      const adjBasis = Math.max(0, basis0 + improve - dep);
      const realised = netSale - adjBasis;
      const equity = netSale - oldLoan;
      const equityReinvested = Math.max(0, repl - newLoan);
      const cashNotReinvested = Math.max(0, equity - equityReinvested);
      const debtRelief = Math.max(0, oldLoan - newLoan);
      const boot = cashBoot + cashNotReinvested + debtRelief;
      if (!(realised > 0)) {
        return [
          'NO REALISED GAIN TO DEFER',
          'Net sale proceeds: ' + usd(netSale),
          'Adjusted basis: ' + usd(adjBasis) + ' (purchase ' + usd(basis0) + ' + improvements ' + usd(improve) + ' - depreciation ' + usd(dep) + ')',
          'Realised gain: ' + usd(realised),
          'An exchange adds cost and delay when there is no gain; a straight sale may be simpler.',
        ].join('\n');
      }
      const recognised = Math.min(realised, boot);
      const deferred = realised - recognised;
      const newBasis = Math.max(0, repl - deferred);
      return [
        'SECTION 1031 EXCHANGE ESTIMATE',
        '-------------------------------',
        'Sale price:              ' + usd(sale),
        'Selling costs:          -$' + amt(costs),
        'Net sale proceeds:       ' + usd(netSale),
        'Mortgage paid off:      -$' + amt(oldLoan),
        'Equity to reinvest:      ' + usd(equity),
        '',
        'Adjusted basis:',
        '  Purchase price:        ' + usd(basis0),
        '  + Improvements:        ' + usd(improve),
        '  - Depreciation:       -$' + amt(dep),
        '  = Adjusted basis:      ' + usd(adjBasis),
        '',
        'Realised gain:           ' + usd(realised),
        '',
        'BOOT ANALYSIS',
        '  Cash taken out:        ' + usd(cashBoot),
        '  Equity not reinvested: ' + usd(cashNotReinvested),
        '  Debt relief:           ' + usd(debtRelief),
        '  Total boot:            ' + usd(boot),
        '  Taxable gain now:      ' + usd(recognised),
        '  Deferred gain:         ' + usd(deferred),
        '',
        'Replacement property:    ' + usd(repl) + ' with a ' + usd(newLoan) + ' loan',
        'Basis in replacement:    ' + usd(newBasis) + '  (price - deferred gain)',
        '',
        'Value needed to fully defer: replacement of at least ' + usd(netSale) + ' and new debt of at least ' + usd(oldLoan) + '.',
        boot > 0
          ? 'Fully deferring needs ' + usd(cashNotReinvested) + ' more equity and ' + usd(debtRelief) + ' more debt in the replacement.'
          : 'No boot: the entire gain can be deferred if the timeline rules are met.',
        '',
        'Timeline: identify replacement property within 45 days, close within 180 days of the sale.',
        'Use a qualified intermediary; this estimate ignores depreciation recapture rates and state tax.',
      ].join('\n');
    },
  });
  add({
    id: 'airbnb-pricing-optimizer',
    name: 'Airbnb Pricing Optimizer',
    group: 'Real Estate Calculators',
    desc: 'Test a nightly rate against occupancy and fees, and find the rate that maximises monthly net income.',
    fields: [
      { k: 'rate', l: 'Current nightly rate', t: 'number', v: '145' },
      { k: 'occupancy', l: 'Occupancy (% of available nights)', t: 'number', v: '68' },
      { k: 'availableNights', l: 'Available nights per month', t: 'number', v: '30' },
      { k: 'cleaningFee', l: 'Cleaning fee per stay', t: 'number', v: '65' },
      { k: 'avgStay', l: 'Average stay length (nights)', t: 'number', v: '3' },
      { k: 'platformFee', l: 'Platform fee (% of rate)', t: 'number', v: '15' },
      { k: 'fixedCosts', l: 'Monthly fixed costs (mortgage, utilities)', t: 'number', v: '1850' },
      { k: 'cleaningCost', l: 'Your cleaning cost per stay', t: 'number', v: '55' },
    ],
    run(v) {
      const rate = num(v.rate);
      const occ = clamp(num(v.occupancy), 0, 100);
      const avail = clamp(num(v.availableNights, 30), 1, 31);
      const cleaning = Math.max(0, num(v.cleaningFee));
      const stay = clamp(num(v.avgStay, 3), 1, 30);
      const fee = clamp(num(v.platformFee), 0, 50);
      const fixed = Math.max(0, num(v.fixedCosts));
      const cleanCost = Math.max(0, num(v.cleaningCost));
      if (!(rate > 0)) return 'Enter a nightly rate greater than 0.';
      const booked = avail * occ / 100;
      const stays = booked / stay;
      const roomRevenue = booked * rate * (1 - fee / 100);
      const cleanNet = stays * (cleaning - cleanCost);
      const net = roomRevenue + cleanNet - fixed;
      const perNightNet = booked > 0 ? net / booked : 0;
      const breakEvenRate = (() => {
        const bookedBE = avail * occ / 100;
        const staysBE = bookedBE / stay;
        const fixedNet = fixed - staysBE * (cleaning - cleanCost);
        return bookedBE > 0 ? fixedNet / (bookedBE * (1 - fee / 100)) : 0;
      })();
      const grid = [];
      [0.85, 0.95, 1, 1.1, 1.2].forEach((mult) => {
        const p = rate * mult;
        const o = clamp(occ * (1 - (mult - 1) * 0.9), 5, 100);
        const b = avail * o / 100;
        const s = b / stay;
        const n = b * p * (1 - fee / 100) + s * (cleaning - cleanCost) - fixed;
        grid.push([' ' + pad('$' + fmt(p, 0) + '/night', 10), padL(fmt(o, 0) + '%', 5), padL(fmt(b, 0), 6), padL('$' + fmt(n, 0), 10)]);
      });
      return [
        'AIRBNB PRICING MODEL',
        '---------------------',
        'Rate: ' + usd(rate) + '/night   Occupancy: ' + fmt(occ, 1) + '%   Nights booked: ' + fmt(booked, 1) + ' of ' + fmt(avail, 0),
        'Stays per month: ' + fmt(stays, 1) + ' at ' + fmt(stay, 1) + ' nights average',
        '',
        'Gross room revenue:      ' + usd(booked * rate),
        'Platform fee ' + fmt(fee, 1) + '%:       -$' + amt(booked * rate * fee / 100),
        'Cleaning fee income:      ' + usd(stays * cleaning),
        'Cleaning cost:           -$' + amt(stays * cleanCost),
        'Fixed costs:             -$' + amt(fixed),
        'NET MONTHLY INCOME:       ' + usd(net),
        'Net per booked night:     ' + usd(perNightNet),
        'Annualised net:           ' + usd(net * 12),
        '',
        'Break-even rate at ' + fmt(occ, 0) + '% occupancy: ' + usd(Math.max(0, breakEvenRate)) + '/night',
        '',
        'RATE / OCCUPANCY TEST (occupancy assumed to fall as price rises)',
        table(['Rate', 'Occ', 'Nights', 'Net'], grid, [10, 5, 6, 10]),
        '',
        occ < 50 ? 'Occupancy below 50%: a lower rate or longer minimum stay may fill the calendar better than a higher nightly price.' : 'Occupancy above 50% leaves room to test a 5-10% rate increase.',
        'Revenue is maximised where rate x occupancy peaks, not at the highest rate.',
      ].join('\n');
    },
  });

  add({
    id: 'cash-on-cash-return-calculator',
    name: 'Cash-on-Cash Return Calculator',
    group: 'Real Estate Calculators',
    desc: 'Cash-on-cash return from rent, vacancy, operating costs and mortgage payments.',
    fields: [
      { k: 'price', l: 'Purchase price', t: 'number', v: '320000' },
      { k: 'downPct', l: 'Down payment (%)', t: 'number', v: '25' },
      { k: 'closingPct', l: 'Closing costs (% of price)', t: 'number', v: '2.5' },
      { k: 'rate', l: 'Mortgage rate (%)', t: 'number', v: '6.5' },
      { k: 'term', l: 'Loan term (years)', t: 'number', v: '30' },
      { k: 'rent', l: 'Monthly rent', t: 'number', v: '2400' },
      { k: 'vacancyPct', l: 'Vacancy allowance (%)', t: 'number', v: '5' },
      { k: 'opexPct', l: 'Operating expenses (% of gross rent)', t: 'number', v: '35' },
    ],
    run(v) {
      const price = num(v.price);
      if (!(price > 0)) return 'Enter a purchase price greater than 0.';
      const downPct = clamp(num(v.downPct), 0, 100);
      const closingPct = clamp(num(v.closingPct), 0, 10);
      const rate = clamp(num(v.rate), 0, 30);
      const term = clamp(num(v.term, 30), 1, 50);
      const rent = Math.max(0, num(v.rent));
      const vacancy = clamp(num(v.vacancyPct), 0, 50);
      const opex = clamp(num(v.opexPct), 0, 90);
      const down = price * downPct / 100;
      const closing = price * closingPct / 100;
      const cashIn = down + closing;
      if (!(cashIn > 0)) return 'Cash invested is 0 - add a down payment or closing costs.';
      const loan = price - down;
      const i = rate / 100 / 12;
      const n = term * 12;
      const pmt = loan > 0 ? (i > 0 ? loan * i / (1 - Math.pow(1 + i, -n)) : loan / n) : 0;
      const annualDebt = pmt * 12;
      const grossRent = rent * 12;
      const vacancyLoss = grossRent * vacancy / 100;
      const effective = grossRent - vacancyLoss;
      const operating = effective * opex / 100;
      const noi = effective - operating;
      const cashFlow = noi - annualDebt;
      const coc = cashFlow / cashIn * 100;
      const capRate = noi / price * 100;
      const dscr = annualDebt > 0 ? noi / annualDebt : 0;
      const firstYearInterest = loan * rate / 100;
      return [
        'CASH-ON-CASH RETURN',
        '-------------------',
        'Purchase price:        ' + usd(price),
        'Down payment (' + fmt(downPct, 1) + '%): ' + usd(down),
        'Closing costs:         ' + usd(closing),
        'TOTAL CASH INVESTED:   ' + usd(cashIn),
        'Loan amount:           ' + usd(loan) + ' at ' + fmt(rate, 2) + '% for ' + fmt(term, 0) + ' years',
        'Monthly payment (P&I): ' + usd(pmt),
        '',
        'Gross rent (annual):   ' + usd(grossRent),
        'Vacancy ' + fmt(vacancy, 1) + '%:        -$' + amt(vacancyLoss),
        'Operating ' + fmt(opex, 0) + '%:      -$' + amt(operating),
        'NOI:                   ' + usd(noi),
        'Debt service:         -$' + amt(annualDebt),
        'PRE-TAX CASH FLOW:     ' + usd(cashFlow) + ' per year',
        '',
        'Cash-on-cash return:   ' + fmt(coc, 2) + '%   (cash flow / cash invested)',
        'Cap rate:              ' + fmt(capRate, 2) + '%   (NOI / price)',
        'DSCR:                  ' + fmt(dscr, 2) + 'x' + (dscr > 0 && dscr < 1.2 ? '  (lenders usually want 1.2x+)' : ''),
        'First-year interest:   ' + usd(firstYearInterest) + ' of the ' + usd(annualDebt) + ' debt service',
        '',
        coc >= 8 ? 'A ' + fmt(coc, 1) + '% cash-on-cash return is strong for a leveraged rental.' : coc >= 4 ? 'A ' + fmt(coc, 1) + '% cash return is modest; most of the gain depends on appreciation.' : cashFlow < 0 ? 'Negative cash flow: the rent does not cover operating costs and the mortgage.' : 'A thin cash return leaves little cushion for repairs or vacancy.',
      ].join('\n');
    },
  });

  add({
    id: 'gross-rent-multiplier-calculator',
    name: 'Gross Rent Multiplier Calculator',
    group: 'Real Estate Calculators',
    desc: 'GRM from price and gross rent, plus the value implied by a target multiplier.',
    fields: [
      { k: 'price', l: 'Property price', t: 'number', v: '285000' },
      { k: 'monthlyRent', l: 'Monthly gross rent', t: 'number', v: '2100' },
      { k: 'targetGRM', l: 'Target GRM for your market', t: 'number', v: '12' },
      { k: 'opexPct', l: 'Operating expenses (% of gross rent)', t: 'number', v: '35' },
    ],
    run(v) {
      const price = num(v.price);
      const rent = num(v.monthlyRent);
      if (!(price > 0)) return 'Enter a property price greater than 0.';
      if (!(rent > 0)) return 'Enter a monthly rent greater than 0.';
      const annual = rent * 12;
      const grm = price / annual;
      const target = clamp(num(v.targetGRM, 12), 1, 40);
      const valueAtTarget = annual * target;
      const rentForTarget = price / target / 12;
      const opexPct = clamp(num(v.opexPct), 0, 90);
      const noi = annual * (1 - opexPct / 100);
      const rows = [8, 10, 12, 14, 16].map((g) => [' ' + pad(fmt(g, 0) + 'x', 5), padL(usd(annual * g), 13), padL(fmt(annual * g / price * 100 - 100, 1) + '%', 7)]);
      return [
        'GROSS RENT MULTIPLIER',
        '----------------------',
        'Price:            ' + usd(price),
        'Monthly rent:     ' + usd(rent),
        'Gross annual rent: ' + usd(annual),
        '',
        'GRM = price / gross annual rent = ' + fmt(grm, 2),
        'Years of gross rent to repay the price: ' + fmt(grm, 2),
        'Gross yield: ' + fmt(100 / grm, 2) + '%',
        'NOI at ' + fmt(opexPct, 0) + '% expenses: ' + usd(noi) + '   cap rate ' + fmt(noi / price * 100, 2) + '%',
        '',
        'AT A ' + fmt(target, 1) + 'x TARGET',
        '  Value implied by the rent: ' + usd(valueAtTarget) + '  (' + (valueAtTarget >= price ? '+' : '-') + usd(Math.abs(valueAtTarget - price)) + ' vs asking)',
        '  Rent needed at this price: ' + usd(rentForTarget) + '/month',
        '',
        'VALUE AT OTHER MULTIPLIERS',
        table(['GRM', 'Value', 'vs asking'], rows, [5, 13, 7]),
        '',
        'Lower GRM means more rent per dollar of price. GRM ignores taxes, insurance, vacancy and repairs - confirm with NOI before offering.',
      ].join('\n');
    },
  });

  add({
    id: 'home-affordability-calculator',
    name: 'Home Affordability Calculator',
    group: 'Real Estate Calculators',
    desc: 'Maximum home price from income, debts, down payment and a debt-to-income limit.',
    fields: [
      { k: 'income', l: 'Gross annual household income', t: 'number', v: '115000' },
      { k: 'debts', l: 'Other monthly debt payments', t: 'number', v: '650' },
      { k: 'downPayment', l: 'Down payment available', t: 'number', v: '60000' },
      { k: 'rate', l: 'Mortgage rate (%)', t: 'number', v: '6.6' },
      { k: 'term', l: 'Loan term (years)', t: 'number', v: '30' },
      { k: 'dtiPct', l: 'Debt-to-income limit (%)', t: 'number', v: '36' },
      { k: 'taxInsPct', l: 'Property tax + insurance (% of price/yr)', t: 'number', v: '1.3' },
    ],
    run(v) {
      const income = num(v.income);
      if (!(income > 0)) return 'Enter a gross annual income greater than 0.';
      const debts = Math.max(0, num(v.debts));
      const down = Math.max(0, num(v.downPayment));
      const rate = clamp(num(v.rate), 0, 25);
      const term = clamp(num(v.term, 30), 1, 40);
      const dti = clamp(num(v.dtiPct, 36), 5, 60);
      const ti = clamp(num(v.taxInsPct), 0, 6);
      const monthlyIncome = income / 12;
      const maxTotal = monthlyIncome * dti / 100;
      const avail = maxTotal - debts;
      if (!(avail > 0)) return 'Existing debt of ' + usd(debts) + '/month already uses the whole ' + fmt(dti, 1) + '% DTI allowance. Reduce debt or raise income.';
      const i = rate / 100 / 12;
      const n = term * 12;
      const factor = i > 0 ? i / (1 - Math.pow(1 + i, -n)) : 1 / n;
      const t = ti / 100 / 12;
      const price = (avail + down * factor) / (factor + t);
      const loan = Math.max(0, price - down);
      const pi = loan * factor;
      const escrow = price * t;
      const ltv = price > 0 ? loan / price * 100 : 0;
      const totalInterest = pi * n - loan;
      const frontEnd = price > 0 ? (pi + escrow) / monthlyIncome * 100 : 0;
      const backEnd = price > 0 ? (pi + escrow + debts) / monthlyIncome * 100 : 0;
      const rows = [0.8, 0.9, 1, 1.1].map((mult) => {
        const p = price * mult;
        const l = Math.max(0, p - down);
        return [' ' + pad('$' + fmt(p, 0), 12), padL(usd(l * factor), 10), padL(usd(p * t), 9), padL(fmt(safeDiv(l, p) * 100, 0) + '%', 5)];
      });
      return [
        'HOME AFFORDABILITY',
        '-------------------',
        'Gross monthly income:   ' + usd(monthlyIncome),
        'DTI limit ' + fmt(dti, 1) + '%:          ' + usd(maxTotal) + ' total housing + debt',
        'Less other debts:      -$' + amt(debts),
        'Available for housing:  ' + usd(avail),
        '',
        'MAXIMUM HOME PRICE:     ' + usd(price),
        '  Down payment:         ' + usd(down),
        '  Loan amount:          ' + usd(loan) + '  (LTV ' + fmt(ltv, 1) + '%)',
        '  Principal + interest: ' + usd(pi) + '/month',
        '  Taxes + insurance:    ' + usd(escrow) + '/month',
        '  Total payment:        ' + usd(pi + escrow) + '/month',
        '  DTI front-end / back-end: ' + fmt(frontEnd, 1) + '% / ' + fmt(backEnd, 1) + '%',
        '',
        'Total interest over ' + fmt(term, 0) + ' years: ' + usd(totalInterest),
        '',
        'PRICE SENSITIVITY',
        table(['Price', 'P&I', 'Tax+Ins', 'LTV'], rows, [12, 10, 9, 5]),
        '',
        ltv > 95 ? 'An LTV above 95% usually needs mortgage insurance, which adds to the payment.' : ltv > 80 ? 'An LTV above 80% normally carries mortgage insurance.' : 'A down payment of ' + fmt(100 - ltv, 1) + '% avoids mortgage insurance.',
        'Keep the payment near 28% of gross income for a margin of safety; this model uses your ' + fmt(dti, 0) + '% limit.',
      ].join('\n');
    },
  });

  add({
    id: 'home-equity-calculator',
    name: 'Home Equity Calculator',
    group: 'Real Estate Calculators',
    desc: 'Home equity, combined loan-to-value and the borrowing room left under a lender limit.',
    fields: [
      { k: 'value', l: 'Home market value', t: 'number', v: '430000' },
      { k: 'balance', l: 'First mortgage balance', t: 'number', v: '238000' },
      { k: 'otherLiens', l: 'Other liens (HELOC, second mortgage)', t: 'number', v: '0' },
      { k: 'maxLTV', l: 'Maximum combined LTV (%)', t: 'number', v: '85' },
      { k: 'appreciation', l: 'Expected annual appreciation (%)', t: 'number', v: '3' },
    ],
    run(v) {
      const value = num(v.value);
      if (!(value > 0)) return 'Enter a home value greater than 0.';
      const bal = Math.max(0, num(v.balance));
      const other = Math.max(0, num(v.otherLiens));
      const maxLtv = clamp(num(v.maxLTV, 85), 10, 100);
      const app = clamp(num(v.appreciation), -20, 20);
      const debt = bal + other;
      const equity = value - debt;
      const equityPct = equity / value * 100;
      const cltv = debt / value * 100;
      const room = Math.max(0, value * maxLtv / 100 - debt);
      const future = value * Math.pow(1 + app / 100, 5);
      return [
        'HOME EQUITY',
        '-----------',
        'Home value:            ' + usd(value),
        'First mortgage:       -$' + amt(bal),
        other > 0 ? 'Other liens:          -$' + amt(other) : 'Other liens:           $0.00',
        'EQUITY:                ' + usd(equity),
        equity >= 0 ? 'Equity share:          ' + fmt(equityPct, 2) + '%' : 'You are underwater by ' + usd(Math.abs(equity)),
        'Combined LTV:          ' + fmt(cltv, 2) + '%',
        '',
        'BORROWING ROOM',
        '  At a ' + fmt(maxLtv, 0) + '% combined LTV cap: ' + usd(room) + ' more could be borrowed',
        '  Equity needed to reach ' + fmt(maxLtv, 0) + '% LTV: ' + usd(Math.max(0, value * maxLtv / 100)),
        '',
        'IN FIVE YEARS AT ' + fmt(app, 1) + '% APPRECIATION',
        '  Projected value: ' + usd(future),
        '  Equity if the loan balance falls to ' + usd(bal * 0.88) + ': ' + usd(future - bal * 0.88 - other),
        '',
        equityPct >= 20 ? 'Equity above 20% usually means no mortgage insurance and access to standard HELOCs.' : 'Equity below 20% limits HELOC options and may carry mortgage insurance.',
        'Lenders also weigh credit score and income; the room here is an upper bound.',
      ].join('\n');
    },
  });

  add({
    id: 'house-flipping-profit-calculator',
    name: 'House Flipping Profit Calculator',
    group: 'Real Estate Calculators',
    desc: 'All-in flip cost, profit, ROI and annualised return, with the 70% rule check.',
    fields: [
      { k: 'purchase', l: 'Purchase price', t: 'number', v: '215000' },
      { k: 'rehab', l: 'Renovation cost', t: 'number', v: '48000' },
      { k: 'holdingMonths', l: 'Months held', t: 'number', v: '6' },
      { k: 'holdingCost', l: 'Holding costs per month', t: 'number', v: '1400' },
      { k: 'buyClosingPct', l: 'Buy closing costs (% of price)', t: 'number', v: '2' },
      { k: 'sellClosingPct', l: 'Sell closing + commission (% of ARV)', t: 'number', v: '8' },
      { k: 'arv', l: 'After-repair value (ARV)', t: 'number', v: '325000' },
      { k: 'financedPct', l: 'Share of purchase financed (%)', t: 'number', v: '0' },
      { k: 'loanRate', l: 'Hard money rate (%)', t: 'number', v: '11' },
    ],
    run(v) {
      const purchase = num(v.purchase);
      const arv = num(v.arv);
      if (!(purchase > 0)) return 'Enter a purchase price greater than 0.';
      if (!(arv > 0)) return 'Enter an after-repair value greater than 0.';
      const rehab = Math.max(0, num(v.rehab));
      const months = clamp(num(v.holdingMonths, 6), 1, 60);
      const holdMonthly = Math.max(0, num(v.holdingCost));
      const buyPct = clamp(num(v.buyClosingPct), 0, 10);
      const sellPct = clamp(num(v.sellClosingPct), 0, 15);
      const financed = clamp(num(v.financedPct), 0, 100);
      const loanRate = clamp(num(v.loanRate), 0, 30);
      const buyClosing = purchase * buyPct / 100;
      const holdTotal = holdMonthly * months;
      const loanAmt = purchase * financed / 100;
      const financeCost = loanAmt * loanRate / 100 * months / 12;
      const sellCost = arv * sellPct / 100;
      const allIn = purchase + rehab + buyClosing + holdTotal + financeCost;
      const profit = arv - sellCost - allIn;
      const cashIn = purchase * (1 - financed / 100) + rehab + buyClosing + holdTotal + financeCost;
      const roi = cashIn > 0 ? profit / cashIn * 100 : 0;
      const annualised = months > 0 ? (Math.pow(1 + roi / 100, 12 / months) - 1) * 100 : 0;
      const maxOffer70 = arv * 0.7 - rehab;
      const spread = arv - allIn;
      return [
        'HOUSE FLIP ANALYSIS',
        '-------------------',
        'Purchase price:        ' + usd(purchase),
        'Renovation:            ' + usd(rehab),
        'Buy closing (' + fmt(buyPct, 1) + '%):     ' + usd(buyClosing),
        'Holding (' + fmt(months, 0) + ' x $' + fmt(holdMonthly, 0) + '): ' + usd(holdTotal),
        financeCost > 0 ? 'Financing cost:        ' + usd(financeCost) : 'Financing:             all cash',
        'ALL-IN COST:           ' + usd(allIn),
        '',
        'After-repair value:    ' + usd(arv),
        'Selling costs (' + fmt(sellPct, 1) + '%): -$' + amt(sellCost),
        'Net sale proceeds:     ' + usd(arv - sellCost),
        '',
        'PROFIT:                ' + usd(profit),
        'Spread (ARV - all-in): ' + usd(spread),
        'Cash invested:         ' + usd(cashIn),
        'ROI on cash:           ' + fmt(roi, 2) + '%',
        'Annualised ROI:        ' + fmt(annualised, 2) + '%',
        'Profit per month held: ' + usd(profit / months),
        '',
        '70% RULE CHECK',
        '  Maximum offer = 70% of ARV - rehab = ' + usd(maxOffer70),
        purchase <= maxOffer70 ? '  Purchase price is inside the 70% rule.' : '  Purchase price is ' + usd(purchase - maxOffer70) + ' above the 70% rule offer - profit depends on a higher ARV or cheaper rehab.',
        '',
        profit <= 0 ? 'This flip loses money as entered: cut the purchase price, rehab budget or holding period.' : 'Every extra month of holding costs ' + usd(holdMonthly + loanAmt * loanRate / 1200) + ' of profit.',
      ].join('\n');
    },
  });

  add({
    id: 'housing-appreciation-calculator',
    name: 'Housing Appreciation Calculator',
    group: 'Real Estate Calculators',
    desc: 'Project a home value forward at a given appreciation rate and see the yearly path.',
    fields: [
      { k: 'value', l: 'Current home value', t: 'number', v: '420000' },
      { k: 'rate', l: 'Annual appreciation (%)', t: 'number', v: '3.5' },
      { k: 'years', l: 'Years to project', t: 'number', v: '10' },
      { k: 'inflation', l: 'Inflation for real terms (%)', t: 'number', v: '2.5' },
    ],
    run(v) {
      const value = num(v.value);
      const rate = clamp(num(v.rate), -20, 30);
      const years = clamp(Math.round(num(v.years, 10)), 1, 60);
      const infl = clamp(num(v.inflation), -5, 20);
      if (!(value > 0)) return 'Enter a current home value greater than 0.';
      const future = value * Math.pow(1 + rate / 100, years);
      const gain = future - value;
      const real = future / Math.pow(1 + infl / 100, years);
      const realGain = real - value;
      const rows = [];
      for (let y = 1; y <= Math.min(years, 10); y += 1) {
        const val = value * Math.pow(1 + rate / 100, y);
        rows.push([' ' + pad('Year ' + y, 8), padL(usd(val), 13), padL(usd(val - value), 13), padL(fmt((val / value - 1) * 100, 1) + '%', 7)]);
      }
      return [
        'HOUSING APPRECIATION PROJECTION',
        '--------------------------------',
        'Current value: ' + usd(value) + '   Growth: ' + fmt(rate, 2) + '% per year   Horizon: ' + years + ' years',
        '',
        'Future value:  ' + usd(future),
        'Total gain:    ' + usd(gain),
        'Growth factor: ' + fmt(future / value, 3) + 'x',
        'Annual gain in year 1: ' + usd(value * rate / 100),
        '',
        'In today\'s money (at ' + fmt(infl, 1) + '% inflation):',
        '  Real value: ' + usd(real) + '   Real gain: ' + usd(realGain),
        rate > infl ? '  The home outpaces inflation by ' + fmt(((1 + rate / 100) / (1 + infl / 100) - 1) * 100, 2) + '% a year in real terms.' : '  Appreciation trails inflation, so real value falls.',
        '',
        'YEAR BY YEAR',
        table(['Year', 'Value', 'Gain', 'Cumulative'], rows, [8, 13, 13, 7]),
        years > 10 ? ' (later years omitted)' : '',
        '',
        'Compounding at ' + fmt(rate, 2) + '% doubles the value in about ' + (rate > 0 ? fmt(Math.log(2) / Math.log(1 + rate / 100), 1) + ' years' : 'no time at zero growth') + '.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'moving-box-quantity-calculator',
    name: 'Moving Box Quantity Calculator',
    group: 'Real Estate Calculators',
    desc: 'Estimate small, medium and large boxes plus tape, wrap and wardrobe cartons by home size.',
    fields: [
      { k: 'bedrooms', l: 'Bedrooms', t: 'number', v: '3' },
      { k: 'living', l: 'Living / dining rooms', t: 'number', v: '2' },
      { k: 'bathrooms', l: 'Bathrooms', t: 'number', v: '2' },
      { k: 'kitchen', l: 'Kitchen size', t: 'select', v: 'medium', o: ['small', 'medium', 'large'], opts: ['small', 'medium', 'large'] },
      { k: 'bookcases', l: 'Bookcases', t: 'number', v: '2' },
      { k: 'bufferPct', l: 'Spare capacity (%)', t: 'number', v: '10' },
    ],
    run(v) {
      const bed = clamp(Math.floor(num(v.bedrooms)), 0, 10);
      const living = clamp(Math.floor(num(v.living)), 0, 8);
      const bath = clamp(Math.floor(num(v.bathrooms)), 0, 8);
      const book = clamp(Math.floor(num(v.bookcases)), 0, 20);
      const buffer = clamp(num(v.bufferPct), 0, 50);
      const kitchenMult = v.kitchen === 'small' ? 0.7 : v.kitchen === 'large' ? 1.4 : 1;
      if (bed + living + bath === 0) return 'Enter at least one room to size the move.';
      const kitchenBase = { s: 7, m: 10, l: 14 };
      let small = 5 * bed + 4 * living + 2 * bath + 6 * book + 6;
      let medium = 6 * bed + 5 * living + 2 * bath + 4 * book + kitchenBase.m;
      let large = 3 * bed + 2 * living + 1 * bath + 1 * book + 3;
      small *= kitchenMult;
      medium *= kitchenMult;
      large *= kitchenMult;
      const buf = 1 + buffer / 100;
      small = Math.ceil(small * buf);
      medium = Math.ceil(medium * buf);
      large = Math.ceil(large * buf);
      const wardrobe = Math.max(1, Math.ceil(bed * 1.5));
      const total = small + medium + large;
      const tape = Math.max(2, Math.ceil(total / 25));
      const bubble = Math.ceil(total * 1.6);
      const paper = Math.ceil(total * 3);
      const labels = total + 5;
      const rooms = bed + living + bath;
      return [
        'MOVING BOX ESTIMATE',
        '--------------------',
        'Home: ' + bed + ' bed, ' + living + ' living/dining, ' + bath + ' bath, ' + v.kitchen + ' kitchen, ' + book + ' bookcase(s)',
        'Rooms counted: ' + rooms + '   Spare capacity: ' + fmt(buffer, 0) + '%',
        '',
        table(['Box type', 'Size', 'Quantity'], [
          [' Small', '1.5 cu ft', fmt(small, 0)],
          [' Medium', '3.0 cu ft', fmt(medium, 0)],
          [' Large', '4.5 cu ft', fmt(large, 0)],
          [' Wardrobe', '24 in bar', fmt(wardrobe, 0)],
        ].map((r) => [pad(r[0], 9), pad(r[1], 9), padL(r[2], 8)]), [9, 9, 8]),
        '',
        'TOTAL BOXES: ' + fmt(total + wardrobe, 0) + ' (including wardrobe cartons)',
        'Matches (for dishes and glassware): ' + fmt(Math.max(1, Math.ceil(medium / 4)), 0),
        'Rolls of packing tape: ' + fmt(tape, 0),
        'Bubble wrap: about ' + fmt(bubble, 0) + ' sq ft',
        'Packing paper: about ' + fmt(paper, 0) + ' sheets',
        'Labels / markers: ' + fmt(labels, 0),
        '',
        'Rule of thumb: fill small boxes with heavy items (books, tinned food), large boxes with light items (linen, pillows).',
        'Estimated packed volume: ' + fmt(small * 1.5 + medium * 3 + large * 4.5 + wardrobe * 8, 0) + ' cu ft.',
      ].join('\n');
    },
  });
  add({
    id: 'moving-cost-estimator',
    name: '🚚 Moving Cost Estimator',
    group: 'Real Estate Calculators',
    desc: 'Estimate a local or long-distance move from home size, crew hours, mileage and packing help.',
    fields: [
      { k: 'distance', l: 'Distance (miles)', t: 'number', v: '420' },
      { k: 'homeSize', l: 'Home size', t: 'select', v: '2br', o: ['studio', '1br', '2br', '3br', '4br+'], opts: ['studio', '1br', '2br', '3br', '4br+'] },
      { k: 'movers', l: 'Movers on the crew', t: 'number', v: '3' },
      { k: 'hourlyRate', l: 'Crew rate per hour', t: 'number', v: '145' },
      { k: 'packing', l: 'Packing service', t: 'select', v: 'partial', o: ['none', 'partial', 'full'], opts: ['none', 'partial', 'full'] },
      { k: 'stairs', l: 'Stair flights (both ends)', t: 'number', v: '2' },
      { k: 'materials', l: 'Boxes and materials budget', t: 'number', v: '180' },
    ],
    run(v) {
      const dist = Math.max(0, num(v.distance));
      const movers = clamp(Math.floor(num(v.movers, 3)), 1, 8);
      const rate = Math.max(0, num(v.hourlyRate, 145));
      const stairs = clamp(Math.floor(num(v.stairs)), 0, 10);
      const materials = Math.max(0, num(v.materials));
      const sizeHours = { studio: 3, '1br': 4.5, '2br': 6.5, '3br': 8.5, '4br+': 11 }[v.homeSize] || 6.5;
      const packHours = v.packing === 'full' ? sizeHours * 0.6 : v.packing === 'partial' ? sizeHours * 0.25 : 0;
      const loadHours = sizeHours + packHours + stairs * 0.4;
      const travelHours = dist > 100 ? Math.max(2, dist / 45) : Math.max(0.5, dist / 35);
      const driveCost = dist > 100 ? dist * 1.15 + 180 : dist * 1.6;
      const laborCost = loadHours * rate * (1 + Math.max(0, movers - 3) * 0.05);
      const packingSupplies = v.packing === 'full' ? sizeHours * 55 : v.packing === 'partial' ? sizeHours * 22 : 0;
      const perDiem = dist > 250 ? 140 : 0;
      const base = laborCost + driveCost + packingSupplies + materials + perDiem;
      const low = base * 0.9;
      const high = base * 1.18;
      return [
        'MOVING COST ESTIMATE',
        '---------------------',
        'Move: ' + v.homeSize + ' home, ' + fmt(dist, 0) + ' miles, ' + movers + '-person crew, packing: ' + v.packing,
        '',
        'Crew hours on site: ' + fmt(loadHours, 1) + '   Travel hours: ' + fmt(travelHours, 1),
        'Crew rate: ' + usd(rate) + '/hour (adjusted for crew size)',
        '',
        '  Loading, packing and stairs: ' + usd(laborCost),
        '  Truck, fuel and mileage:     ' + usd(driveCost),
        '  Packing supplies:            ' + usd(packingSupplies),
        '  Boxes and materials:         ' + usd(materials),
        perDiem > 0 ? '  Crew overnight allowance:    ' + usd(perDiem) : '  Crew overnight allowance:    $0.00',
        '  ESTIMATED TOTAL:             ' + usd(base),
        '',
        'Likely range: ' + usd(low) + ' to ' + usd(high),
        'Per mile (long-distance): ' + (dist > 0 ? usd(base / dist) : 'n/a'),
        '',
        'Ways to cut the bill:',
        v.packing !== 'none' ? '  - Pack boxes yourself: saves about ' + usd(packingSupplies) + ' plus ' + fmt(packHours, 1) + ' crew hours.' : '  - Packing yourself is already assumed.',
        '  - Move on a weekday mid-month; weekend rates run 15-25% higher.',
        '  - Confirm whether the quote includes fuel, tolls, stairs and a certificate of insurance.',
        '',
        'Get three binding quotes on the same inventory list before booking.',
      ].join('\n');
    },
  });

  add({
    id: 'prorated-rent-calculator',
    name: 'Prorated Rent Calculator',
    group: 'Real Estate Calculators',
    desc: 'Prorate the first or last month of rent from a move-in date using either day-count method.',
    fields: [
      { k: 'rent', l: 'Monthly rent', t: 'number', v: '2200' },
      { k: 'moveDate', l: 'Move-in date (YYYY-MM-DD)', t: 'text', v: '2027-01-18' },
      { k: 'method', l: 'Proration method', t: 'select', v: 'calendar', o: ['calendar', '30-day'], opts: ['calendar', '30-day'] },
      { k: 'utilities', l: 'Utilities or fees prorated too', t: 'number', v: '0' },
    ],
    run(v) {
      const rent = num(v.rent);
      if (!(rent > 0)) return 'Enter a monthly rent greater than 0.';
      const raw = String(v.moveDate || '').trim();
      const m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
      if (!m) return 'Enter the move-in date as YYYY-MM-DD, for example 2027-01-18.';
      const year = parseInt(m[1], 10);
      const month = parseInt(m[2], 10);
      const day = parseInt(m[3], 10);
      if (month < 1 || month > 12) return 'The month in the date must be between 01 and 12.';
      const daysInMonth = new Date(year, month, 0).getDate();
      if (day < 1 || day > daysInMonth) return 'That day does not exist in the chosen month (this month has ' + daysInMonth + ' days).';
      const occDays = daysInMonth - day + 1;
      const denom = v.method === '30-day' ? 30 : daysInMonth;
      const daily = rent / denom;
      const prorated = daily * (v.method === '30-day' ? Math.min(occDays, 30) : occDays);
      const util = Math.max(0, num(v.utilities));
      const utilProrated = util * occDays / daysInMonth;
      const total = prorated + utilProrated;
      const monthName = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month - 1];
      return [
        'PRORATED RENT',
        '-------------',
        'Monthly rent:   ' + usd(rent),
        'Move-in date:   ' + monthName + ' ' + day + ', ' + year,
        'Days lived:     ' + occDays + ' of ' + daysInMonth + ' (' + fmt(occDays / daysInMonth * 100, 1) + '% of the month)',
        'Method:         ' + (v.method === '30-day' ? '30-day month' : 'actual days in month'),
        '',
        'Daily rent:     ' + usd(daily) + '  (' + fmt(rent, 2) + ' / ' + denom + ')',
        'Prorated rent:  ' + usd(prorated),
        util > 0 ? 'Prorated utilities: ' + usd(utilProrated) : '',
        'AMOUNT DUE:     ' + usd(total),
        '',
        'Next full month due: ' + usd(rent + util) + ' on the 1st of the following month.',
        '',
        'Check the lease: some landlords prorate on a 30-day month, others charge the full month regardless of the move-in date.',
        'Compare methods: calendar ' + fmt(rent / daysInMonth * occDays, 2) + ' vs 30-day ' + fmt(rent / 30 * Math.min(occDays, 30), 2) + '.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'real-estate-commission-calculator',
    name: 'Real Estate Commission Calculator',
    group: 'Real Estate Calculators',
    desc: 'Split a sales commission between listing and buyer agents, net of referral fees, and show seller proceeds.',
    fields: [
      { k: 'price', l: 'Sale price', t: 'number', v: '540000' },
      { k: 'commissionPct', l: 'Total commission (%)', t: 'number', v: '5.5' },
      { k: 'listingSharePct', l: 'Listing side share of commission (%)', t: 'number', v: '50' },
      { k: 'referralPct', l: 'Referral fee (% of listing side)', t: 'number', v: '25' },
      { k: 'closingCosts', l: 'Other seller closing costs', t: 'number', v: '6500' },
      { k: 'mortgagePayoff', l: 'Mortgage payoff', t: 'number', v: '310000' },
    ],
    run(v) {
      const price = num(v.price);
      if (!(price > 0)) return 'Enter a sale price greater than 0.';
      const pct = clamp(num(v.commissionPct), 0, 15);
      const share = clamp(num(v.listingSharePct), 0, 100);
      const referralPct = clamp(num(v.referralPct), 0, 100);
      const closing = Math.max(0, num(v.closingCosts));
      const payoff = Math.max(0, num(v.mortgagePayoff));
      const commission = price * pct / 100;
      const listingGross = commission * share / 100;
      const buyerSide = commission - listingGross;
      const referral = listingGross * referralPct / 100;
      const listingNet = listingGross - referral;
      const net = price - commission - closing - payoff;
      return [
        'REAL ESTATE COMMISSION',
        '-----------------------',
        'Sale price:            ' + usd(price),
        'Commission at ' + fmt(pct, 2) + '%:   ' + usd(commission),
        '',
        'SPLIT',
        '  Listing side (' + fmt(share, 0) + '%):   ' + usd(listingGross),
        '  Buyer side (' + fmt(100 - share, 0) + '%):     ' + usd(buyerSide),
        '  Referral fee (' + fmt(referralPct, 0) + '%):    -$' + amt(referral),
        '  Listing agent keeps: ' + usd(listingNet),
        '',
        'SELLER PROCEEDS',
        '  Gross price:         ' + usd(price),
        '  Commission:         -$' + amt(commission),
        '  Other closing costs:-$' + amt(closing),
        '  Mortgage payoff:    -$' + amt(payoff),
        '  NET TO SELLER:       ' + usd(net),
        '',
        'Each 0.5 point of commission costs the seller ' + usd(price * 0.005) + '.',
        'Negotiating ' + fmt(pct, 2) + '% down to ' + fmt(Math.max(0, pct - 1), 2) + '% would save ' + usd(price * 0.01) + '.',
      ].join('\n');
    },
  });

  add({
    id: 'rent-affordability-calculator',
    name: 'Rent Affordability Calculator',
    group: 'Real Estate Calculators',
    desc: 'Rent you can afford from income and debts, with the 30% rule, 40x rule and income needed.',
    fields: [
      { k: 'income', l: 'Gross annual income', t: 'number', v: '84000' },
      { k: 'debts', l: 'Other monthly debt payments', t: 'number', v: '420' },
      { k: 'rentPct', l: 'Rent-to-income target (%)', t: 'number', v: '30' },
      { k: 'utilities', l: 'Expected monthly utilities', t: 'number', v: '160' },
      { k: 'currentRent', l: 'Rent you are considering', t: 'number', v: '1900' },
    ],
    run(v) {
      const income = num(v.income);
      if (!(income > 0)) return 'Enter a gross annual income greater than 0.';
      const debts = Math.max(0, num(v.debts));
      const pct = clamp(num(v.rentPct, 30), 5, 70);
      const util = Math.max(0, num(v.utilities));
      const current = Math.max(0, num(v.currentRent));
      const monthly = income / 12;
      const maxRent = monthly * pct / 100;
      const maxAfterDebt = Math.max(0, monthly * pct / 100 - debts * 0.5);
      const fortyX = income / 40;
      const totalHousing = maxRent + util;
      const ratioNow = current > 0 ? current / monthly * 100 : 0;
      const incomeForCurrent = current > 0 ? current * 12 / (pct / 100) : 0;
      const leftover = monthly - current - util - debts;
      return [
        'RENT AFFORDABILITY',
        '-------------------',
        'Gross monthly income:   ' + usd(monthly),
        'Rent target ' + fmt(pct, 1) + '%:          ' + usd(maxRent) + '/month',
        'With utilities:         ' + usd(totalHousing) + '/month',
        '40x income rule:        ' + usd(fortyX) + '/month (annual income / 40)',
        'Debt-adjusted rent cap: ' + usd(maxAfterDebt) + '/month',
        '',
        current > 0 ? 'Rent considered: ' + usd(current) + '/month' : 'Add the rent you are considering to compare.',
        current > 0 ? '  Rent-to-income: ' + fmt(ratioNow, 1) + '%  (' + (ratioNow <= pct ? 'within' : 'above') + ' the ' + fmt(pct, 1) + '% target)' : '',
        current > 0 ? '  Income needed at this rent: ' + usd(incomeForCurrent) + '/year' : '',
        current > 0 ? '  Money left after rent, utilities and debts: ' + usd(leftover) + '/month' : '',
        '',
        current > maxRent && current > 0
          ? 'This rent is ' + usd(current - maxRent) + '/month above the target. Landlords often require income of 3x the rent: ' + usd(current * 3) + '/month.'
          : 'This rent fits the target with ' + fmt(Math.max(0, maxRent - current), 2) + '/month of headroom.',
        '',
        'Keep total housing (rent plus utilities) under 30% of gross income for a comfortable budget; 35-40% is workable but tighter.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'rent-increase-calculator',
    name: 'Rent Increase Calculator',
    group: 'Real Estate Calculators',
    desc: 'Work out a rent rise from either a new rent or a percentage, with annual impact and notice rules.',
    fields: [
      { k: 'currentRent', l: 'Current monthly rent', t: 'number', v: '1850' },
      { k: 'increasePct', l: 'Increase (%)', t: 'number', v: '4.5' },
      { k: 'newRent', l: 'New rent if already agreed (optional, 0 uses the percentage)', t: 'number', v: '0' },
      { k: 'capPct', l: 'Local cap on increases (%, 0 if none)', t: 'number', v: '0' },
      { k: 'noticeDays', l: 'Notice period required (days)', t: 'number', v: '60' },
    ],
    run(v) {
      const current = num(v.currentRent);
      if (!(current > 0)) return 'Enter the current monthly rent (greater than 0).';
      const newIn = num(v.newRent);
      const pctIn = num(v.increasePct);
      let newRent;
      let pct;
      if (newIn > 0) {
        newRent = newIn;
        pct = (newRent / current - 1) * 100;
      } else {
        pct = pctIn;
        newRent = current * (1 + pct / 100);
      }
      const cap = clamp(num(v.capPct), 0, 50);
      const notice = clamp(num(v.noticeDays), 0, 180);
      const monthly = newRent - current;
      if (newRent <= 0) return 'A rent of $0 is not valid; check the increase percentage.';
      const overCap = cap > 0 && pct > cap;
      const cappedRent = cap > 0 ? current * (1 + cap / 100) : newRent;
      return [
        'RENT INCREASE',
        '-------------',
        'Current rent:   ' + usd(current) + '/month',
        'New rent:       ' + usd(newRent) + '/month',
        'Change:         ' + (pct >= 0 ? '+' : '') + fmt(pct, 2) + '%   (' + (monthly >= 0 ? '+$' : '-$') + fmt(Math.abs(monthly), 2) + '/month)',
        'Annual change:  ' + (monthly >= 0 ? '+$' : '-$') + fmt(Math.abs(monthly * 12), 2) + '  (new total ' + usd(newRent * 12) + '/year)',
        '',
        cap > 0 ? 'Local cap: ' + fmt(cap, 2) + '%  ->  maximum rent ' + usd(cappedRent) + '/month' : 'No local cap entered - check state or city limits.',
        cap > 0 ? (overCap ? 'This increase exceeds the cap by ' + fmt(pct - cap, 2) + ' points.' : 'This increase is within the cap.') : '',
        '',
        'Notice: give at least ' + fmt(notice, 0) + ' days written notice before the effective date.',
        'Earliest effective date if notice starts today: ' + fmt(notice, 0) + ' days from now.',
        '',
        'Over three years at the same percentage the rent reaches ' + usd(current * Math.pow(1 + pct / 100, 3)) + '/month.',
        pct > 10 ? 'A double-digit increase often prompts a move; consider phasing it or improving the unit.' : '',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'rent-vs-buy-calculator',
    name: 'Rent vs Buy Calculator',
    group: 'Real Estate Calculators',
    desc: 'Compare the true cost of renting and owning year by year and find the break-even year.',
    fields: [
      { k: 'rent', l: 'Monthly rent', t: 'number', v: '2100' },
      { k: 'rentGrowth', l: 'Annual rent increase (%)', t: 'number', v: '3' },
      { k: 'price', l: 'Home price', t: 'number', v: '420000' },
      { k: 'downPct', l: 'Down payment (%)', t: 'number', v: '20' },
      { k: 'rate', l: 'Mortgage rate (%)', t: 'number', v: '6.5' },
      { k: 'term', l: 'Loan term (years)', t: 'number', v: '30' },
      { k: 'taxPct', l: 'Property tax (% of value/yr)', t: 'number', v: '1.1' },
      { k: 'maintPct', l: 'Maintenance (% of value/yr)', t: 'number', v: '1' },
      { k: 'appreciation', l: 'Home appreciation (%/yr)', t: 'number', v: '3' },
      { k: 'investReturn', l: 'Return on invested cash (%/yr)', t: 'number', v: '5' },
      { k: 'years', l: 'Years to compare', t: 'number', v: '10' },
    ],
    run(v) {
      const rent0 = num(v.rent);
      const price = num(v.price);
      const years = clamp(Math.round(num(v.years, 10)), 1, 40);
      if (!(rent0 > 0)) return 'Enter a monthly rent greater than 0.';
      if (!(price > 0)) return 'Enter a home price greater than 0.';
      const rentG = clamp(num(v.rentGrowth), -10, 20) / 100;
      const downPct = clamp(num(v.downPct), 0, 100);
      const rate = clamp(num(v.rate), 0, 25);
      const term = clamp(num(v.term, 30), 1, 40);
      const taxPct = clamp(num(v.taxPct), 0, 5);
      const maintPct = clamp(num(v.maintPct), 0, 5);
      const app = clamp(num(v.appreciation), -10, 20) / 100;
      const invest = clamp(num(v.investReturn), 0, 20) / 100;
      const down = price * downPct / 100;
      const loan = price - down;
      const i = rate / 100 / 12;
      const n = term * 12;
      const pmt = loan > 0 ? (i > 0 ? loan * i / (1 - Math.pow(1 + i, -n)) : loan / n) : 0;
      let balance = loan;
      let rentPaid = 0;
      let buyCost = down;
      let value = price;
      let rentCost = 0;
      let breakEven = 0;
      const rows = [];
      for (let y = 1; y <= years; y += 1) {
        let interestYear = 0;
        let principalYear = 0;
        for (let m = 0; m < 12; m += 1) {
          if (balance <= 0) break;
          const int = balance * i;
          const prin = Math.min(pmt - int, balance);
          interestYear += int;
          principalYear += prin;
          balance -= prin;
        }
        rentPaid += rent0 * 12 * Math.pow(1 + rentG, y - 1);
        const tax = value * taxPct / 100;
        const maint = value * maintPct / 100;
        const oppCost = down * invest;
        buyCost += interestYear + tax + maint + oppCost;
        value *= 1 + app;
        rentCost = rentPaid + down * (Math.pow(1 + invest, y) - 1);
        const equity = value - balance;
        const netBuy = buyCost - (equity - down);
        if (!breakEven && netBuy < rentCost) breakEven = y;
        if (y <= Math.min(years, 10) || y === years) {
          rows.push([' ' + pad('Year ' + y, 7), padL(usd0(rentCost), 10), padL(usd0(netBuy), 10), padL(usd0(equity), 11), padL((netBuy < rentCost ? 'buy' : 'rent'), 5)]);
        }
      }
      const equityNow = value - balance;
      return [
        'RENT VS BUY',
        '-----------',
        'Rent: ' + usd(rent0) + '/month rising ' + fmt(rentG * 100, 1) + '% a year',
        'Home: ' + usd(price) + ' with ' + fmt(downPct, 1) + '% down (' + usd(down) + ') at ' + fmt(rate, 2) + '%',
        'Monthly payment (P&I): ' + usd(pmt) + '   Taxes + maintenance year 1: ' + usd(price * (taxPct + maintPct) / 100),
        '',
        'AFTER ' + years + ' YEARS',
        '  Total rent paid:            ' + usd(rentPaid),
        '  Owner cash out (down, interest, tax, upkeep, opportunity cost): ' + usd(buyCost),
        '  Home value:                 ' + usd(value),
        '  Mortgage balance:           ' + usd(Math.max(0, balance)),
        '  Equity:                     ' + usd(equityNow),
        '',
        '  Net cost of buying:         ' + usd(buyCost - (equityNow - down)),
        '  Net cost of renting:        ' + usd(rentCost),
        '  Difference:                 ' + (rentCost - (buyCost - (equityNow - down)) >= 0 ? 'buying ahead by $' : 'renting ahead by $') + fmt(Math.abs(rentCost - (buyCost - (equityNow - down))), 2),
        '',
        breakEven ? 'Break-even year: year ' + breakEven + ' (when owning overtakes renting).' : 'Owning does not break even within ' + years + ' years at these assumptions.',
        '',
        'YEARLY CUMULATIVE COST',
        table(['Year', 'Rent cost', 'Buy cost', 'Equity', 'Ahead'], rows, [7, 10, 10, 11, 5]),
        '',
        'This comparison counts interest, taxes, upkeep and the opportunity cost of cash as spending; principal repayment builds equity instead.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'rental-property-calculator',
    name: 'Rental Property Calculator',
    group: 'Real Estate Calculators',
    desc: 'Cash flow, cap rate, cash-on-cash and a multi-year total return for a rental purchase.',
    fields: [
      { k: 'price', l: 'Purchase price', t: 'number', v: '365000' },
      { k: 'downPct', l: 'Down payment (%)', t: 'number', v: '25' },
      { k: 'rate', l: 'Mortgage rate (%)', t: 'number', v: '6.75' },
      { k: 'term', l: 'Loan term (years)', t: 'number', v: '30' },
      { k: 'rent', l: 'Monthly rent', t: 'number', v: '2750' },
      { k: 'vacancyPct', l: 'Vacancy (%)', t: 'number', v: '6' },
      { k: 'opexPct', l: 'Operating expenses (% of gross rent)', t: 'number', v: '32' },
      { k: 'appreciation', l: 'Appreciation (%/yr)', t: 'number', v: '3' },
      { k: 'rentGrowth', l: 'Rent growth (%/yr)', t: 'number', v: '3' },
    ],
    run(v) {
      const price = num(v.price);
      if (!(price > 0)) return 'Enter a purchase price greater than 0.';
      const downPct = clamp(num(v.downPct), 0, 100);
      const rate = clamp(num(v.rate), 0, 25);
      const term = clamp(num(v.term, 30), 1, 40);
      const rent = Math.max(0, num(v.rent));
      const vac = clamp(num(v.vacancyPct), 0, 50);
      const opexPct = clamp(num(v.opexPct), 0, 90);
      const app = clamp(num(v.appreciation), -10, 25);
      const rg = clamp(num(v.rentGrowth), -5, 20);
      const down = price * downPct / 100;
      if (!(down > 0)) return 'Enter a down payment above 0% so cash invested is meaningful.';
      const loan = price - down;
      const i = rate / 100 / 12;
      const n = term * 12;
      const pmt = loan > 0 ? (i > 0 ? loan * i / (1 - Math.pow(1 + i, -n)) : loan / n) : 0;
      const grossMonthly = rent;
      const effectiveMonthly = rent * (1 - vac / 100);
      const opexMonthly = effectiveMonthly * opexPct / 100;
      const noiMonthly = effectiveMonthly - opexMonthly;
      const cashMonthly = noiMonthly - pmt;
      const coc = down > 0 ? cashMonthly * 12 / down * 100 : 0;
      const cap = noiMonthly * 12 / price * 100;
      const onePct = rent / price * 100;
      const rows = [];
      let bal = loan;
      let val = price;
      let rentY = rent * 12;
      let cashTotal = 0;
      for (let y = 1; y <= 10; y += 1) {
        let interest = 0;
        for (let m = 0; m < 12; m += 1) {
          if (bal <= 0) break;
          const int = bal * i;
          const prin = Math.min(pmt - int, bal);
          interest += int;
          bal -= prin;
        }
        const eff = rentY * (1 - vac / 100);
        const opex = eff * opexPct / 100;
        const cf = eff - opex - pmt * 12;
        cashTotal += cf;
        val *= 1 + app / 100;
        if (y <= 5 || y === 10) {
          rows.push([' ' + pad('Year ' + y, 7), padL(usd0(rentY), 9), padL(usd0(cf), 9), padL(usd0(bal), 10), padL(usd0(val), 10)]);
        }
        rentY *= 1 + rg / 100;
      }
      const equity = val - bal;
      const totalGain = cashTotal + equity - down;
      return [
        'RENTAL PROPERTY ANALYSIS',
        '-------------------------',
        'Price ' + usd(price) + '   down ' + fmt(downPct, 1) + '% = ' + usd(down) + '   loan ' + usd(loan) + ' at ' + fmt(rate, 2) + '%',
        '',
        'MONTHLY',
        '  Gross rent:        ' + usd(grossMonthly),
        '  Vacancy ' + fmt(vac, 1) + '%:      -$' + amt(rent * vac / 100),
        '  Operating ' + fmt(opexPct, 0) + '%:    -$' + amt(opexMonthly),
        '  NOI:                ' + usd(noiMonthly),
        '  Mortgage P&I:      -$' + amt(pmt),
        '  CASH FLOW:          ' + usd(cashMonthly),
        '',
        'RETURNS',
        '  Cap rate (NOI / price):      ' + fmt(cap, 2) + '%',
        '  Cash-on-cash return:         ' + fmt(coc, 2) + '%',
        '  Gross rent multiplier:       ' + fmt(price / (rent * 12), 2),
        '  1% rule (rent / price):      ' + fmt(onePct, 2) + '%  ' + (onePct >= 1 ? '(meets the rule)' : '(below the 1% rule)'),
        '',
        'TEN-YEAR OUTLOOK (rent growing ' + fmt(rg, 1) + '%, value ' + fmt(app, 1) + '%)',
        table(['Year', 'Rent/yr', 'Cash flow', 'Balance', 'Value'], rows, [7, 9, 9, 10, 10]),
        '  Total cash flow:  ' + usd(cashTotal),
        '  Equity at year 10: ' + usd(equity),
        '  Total gain on ' + usd(down) + ' invested: ' + usd(totalGain),
        '  Total return:     ' + fmt(totalGain / down * 100, 1) + '%',
        '',
        cashMonthly < 0 ? 'Negative monthly cash flow: the rent does not cover costs and debt; appreciation must carry the deal.' : 'Positive cash flow of ' + usd(cashMonthly * 12) + ' a year while the tenant pays down the loan.',
      ].join('\n');
    },
  });

  add({
    id: 'rental-yield-calculator',
    name: 'Rental Yield Calculator',
    group: 'Real Estate Calculators',
    desc: 'Gross and net rental yield from rent, expenses and purchase costs, with a monthly cash view.',
    fields: [
      { k: 'price', l: 'Property price', t: 'number', v: '310000' },
      { k: 'monthlyRent', l: 'Monthly rent', t: 'number', v: '2350' },
      { k: 'annualExpenses', l: 'Annual expenses (tax, insurance, upkeep)', t: 'number', v: '9600' },
      { k: 'purchaseCosts', l: 'Purchase costs (fees, stamp duty)', t: 'number', v: '11000' },
      { k: 'vacancyWeeks', l: 'Vacancy (weeks per year)', t: 'number', v: '2' },
    ],
    run(v) {
      const price = num(v.price);
      const rent = num(v.monthlyRent);
      if (!(price > 0)) return 'Enter a property price greater than 0.';
      if (!(rent > 0)) return 'Enter a monthly rent greater than 0.';
      const exp = Math.max(0, num(v.annualExpenses));
      const costs = Math.max(0, num(v.purchaseCosts));
      const vacWeeks = clamp(num(v.vacancyWeeks), 0, 52);
      const annualRent = rent * 52;
      const vacancyLoss = annualRent / 52 * vacWeeks;
      const effectiveRent = annualRent - vacancyLoss;
      const grossYield = annualRent / price * 100;
      const netYield = (effectiveRent - exp) / price * 100;
      const totalInvested = price + costs;
      const netYieldTotal = (effectiveRent - exp) / totalInvested * 100;
      const monthlyNet = (effectiveRent - exp) / 12;
      return [
        'RENTAL YIELD',
        '------------',
        'Property price:      ' + usd(price),
        'Annual rent:         ' + usd(annualRent) + '  (' + usd(rent) + ' x 52)',
        'Vacancy ' + fmt(vacWeeks, 1) + ' weeks:     -$' + amt(vacancyLoss),
        'Effective rent:      ' + usd(effectiveRent),
        'Annual expenses:     ' + usd(exp),
        'Net operating income: ' + usd(effectiveRent - exp),
        '',
        'GROSS YIELD:         ' + fmt(grossYield, 2) + '%   (annual rent / price)',
        'NET YIELD:           ' + fmt(netYield, 2) + '%   (NOI / price)',
        'NET YIELD ON TOTAL COST: ' + fmt(netYieldTotal, 2) + '%   (includes ' + usd(costs) + ' purchase costs)',
        'Monthly net rent:    ' + usd(monthlyNet),,
        'Expense ratio:       ' + fmt(safeDiv(exp, effectiveRent) * 100, 1) + '% of effective rent',
        '',
        'Gross yield of ' + fmt(grossYield, 2) + '% is ' + (grossYield >= 6 ? 'above' : 'below') + ' the 5-6% many buy-to-let investors target.',
        'Price for a 6% net yield at this income: ' + usd(safeDiv(effectiveRent - exp, 0.06)) + '.',
        'This yield ignores mortgage interest; subtract debt service to judge cash-on-cash return.',
      ].join('\n');
    },
  });

  add({
    id: 'reverse-mortgage-calculator',
    name: 'Reverse Mortgage Calculator',
    group: 'Real Estate Calculators',
    desc: 'Estimate HECM-style principal limits, available cash, monthly payments and loan growth by age.',
    fields: [
      { k: 'homeValue', l: 'Home value', t: 'number', v: '520000' },
      { k: 'age', l: 'Youngest borrower age', t: 'number', v: '68' },
      { k: 'rate', l: 'Expected interest rate (%)', t: 'number', v: '6.5' },
      { k: 'existingLoan', l: 'Existing mortgage to pay off', t: 'number', v: '85000' },
      { k: 'tenureYears', l: 'Years for monthly payments', t: 'number', v: '15' },
      { k: 'years', l: 'Years to project the balance', t: 'number', v: '10' },
    ],
    run(v) {
      const value = num(v.homeValue);
      const age = Math.round(num(v.age));
      if (!(value > 0)) return 'Enter a home value greater than 0.';
      if (age < 62) return 'A reverse mortgage (HECM) needs the youngest borrower to be at least 62. You entered ' + age + '.';
      if (age > 95) return 'Enter an age of 95 or below for this estimate.';
      const rate = clamp(num(v.rate), 2, 12);
      const loan0 = Math.max(0, num(v.existingLoan));
      const tenure = clamp(num(v.tenureYears, 15), 1, 30);
      const projYears = clamp(num(v.years, 10), 1, 30);
      const plfTable = { 62: 0.4, 65: 0.425, 70: 0.465, 75: 0.51, 80: 0.555, 85: 0.605, 90: 0.65, 95: 0.69 };
      const ages = Object.keys(plfTable).map(Number).sort((a, b) => a - b);
      let plf = 0.4;
      if (age <= 62) plf = 0.4;
      else if (age >= 95) plf = 0.69;
      else {
        for (let k = 0; k < ages.length - 1; k += 1) {
          if (age >= ages[k] && age <= ages[k + 1]) {
            const t = (age - ages[k]) / (ages[k + 1] - ages[k]);
            plf = plfTable[ages[k]] + t * (plfTable[ages[k + 1]] - plfTable[ages[k]]);
            break;
          }
        }
      }
      plf = clamp(plf - (rate - 5) * 0.035, 0.15, 0.75);
      const limit = value * plf;
      const closing = Math.max(2500, value * 0.02);
      const available = Math.max(0, limit - loan0 - closing);
      if (!(available > 0)) return 'After the existing loan and closing costs there is no cash available. Principal limit is about ' + usd(limit) + '.';
      const i = rate / 100 / 12;
      const n = tenure * 12;
      const monthly = i > 0 ? available / ((1 - Math.pow(1 + i, -n)) / i) : available / n;
      const balance = (loan0 + closing) * Math.pow(1 + i, projYears * 12) + monthly * ((Math.pow(1 + i, projYears * 12) - 1) / (i > 0 ? i : 1));
      const equityLeft = Math.max(0, value - balance);
      return [
        'REVERSE MORTGAGE ESTIMATE',
        '--------------------------',
        'Home value:            ' + usd(value),
        'Youngest borrower:     ' + age,
        'Principal limit factor: ' + fmt(plf * 100, 1) + '%  (age and ' + fmt(rate, 2) + '% expected rate)',
        'Principal limit:       ' + usd(limit),
        'Less existing loan:   -$' + amt(loan0),
        'Less closing costs:   -$' + amt(closing),
        'NET AVAILABLE:         ' + usd(available),
        '',
        'PAYOUT OPTIONS',
        '  Lump sum:            ' + usd(available),
        '  Monthly for ' + tenure + ' years: ' + usd(monthly) + '/month',
        '  Line of credit:      ' + usd(available) + ' available, growing with the rate',
        '',
        'IN ' + projYears + ' YEARS AT ' + fmt(rate, 2) + '%',
        '  Projected loan balance: ' + usd(balance),
        '  Home equity remaining:  ' + usd(equityLeft) + ' (with no appreciation)',
        '  Balance as % of value:  ' + fmt(safeDiv(balance, value) * 100, 1) + '%',
        '',
        'You stay the owner, keep paying taxes, insurance and upkeep, and the loan is repaid when the home is sold or the last borrower leaves.',
        'Figures are illustrative: HECM limits, mortgage insurance premiums and lender fees change the actual principal limit.',
      ].join('\n');
    },
  });
  add({
    id: 'roommate-rent-splitter',
    name: 'Roommate Rent Splitter',
    group: 'Real Estate Calculators',
    desc: 'Split rent fairly between roommates by room size plus an equal share of common space.',
    fields: [
      { k: 'rent', l: 'Total monthly rent', t: 'number', v: '3200' },
      { k: 'utilities', l: 'Monthly utilities and shared bills', t: 'number', v: '280' },
      { k: 'commonPct', l: 'Share of rent for common areas (%)', t: 'number', v: '25' },
      { k: 'rooms', l: 'Roommate, private room size (sq ft)', t: 'textarea', v: 'Ana, 180\nBen, 150\nCara, 210' },
    ],
    run(v) {
      const rent = num(v.rent);
      const util = Math.max(0, num(v.utilities));
      const commonPct = clamp(num(v.commonPct), 0, 100);
      if (!(rent > 0)) return 'Enter a total monthly rent greater than 0.';
      const people = [];
      linesList(v.rooms).forEach((line) => {
        if (!line.trim()) return;
        const p = line.split(/[,;|\t]+/).map((s) => s.trim());
        if (!p[0]) return;
        const size = Math.max(0, num(p[1]));
        people.push({ name: p[0], size: size });
      });
      if (!people.length) return 'Add at least one line as: Name, room size in square feet.';
      const totalSize = people.reduce((s, p) => s + p.size, 0);
      if (!(totalSize > 0)) return 'Room sizes are all zero - enter each private room size so the split can be weighted.';
      const commonRent = rent * commonPct / 100;
      const privateRent = rent - commonRent;
      const sharedUtil = util / people.length;
      const rows = [];
      let sum = 0;
      people.forEach((p) => {
        const priv = privateRent * (p.size / totalSize);
        const common = commonRent / people.length;
        const total = priv + common + sharedUtil;
        sum += total;
        rows.push([
          ' ' + pad(p.name.slice(0, 12), 12),
          padL(fmt(p.size, 0), 6),
          padL(usd(priv), 10),
          padL(usd(common), 9),
          padL(usd(sharedUtil), 8),
          padL(usd(total), 10),
        ]);
      });
      return [
        'ROOMMATE RENT SPLIT',
        '--------------------',
        'Rent: ' + usd(rent) + '   Utilities: ' + usd(util) + '   Common-area share: ' + fmt(commonPct, 0) + '%',
        'Private room total: ' + usd(privateRent) + '   Common area: ' + usd(commonRent),
        '',
        table(['Roommate', 'Sq ft', 'Private', 'Common', 'Utilities', 'Pays'], rows, [12, 6, 10, 9, 8, 10]),
        '',
        'Check: allocations total ' + usd(sum) + ' against ' + usd(rent + util) + ' of bills.',
        'Average per person: ' + usd((rent + util) / people.length),
        '',
        'Largest room pays ' + usd(Math.max(...people.map((p) => privateRent * (p.size / totalSize) + commonRent / people.length + sharedUtil)) - Math.min(...people.map((p) => privateRent * (p.size / totalSize) + commonRent / people.length + sharedUtil))) + ' more per month than the smallest.',
        'Set commonPct to 100 for an equal three-way/roommate split, or 0 to pay strictly by room size.',
      ].join('\n');
    },
  });

  add({
    id: 'section-8-rent-calculator',
    name: 'Section 8 Rent Calculator',
    group: 'Real Estate Calculators',
    desc: 'Estimate tenant rent and the housing authority subsidy from income and the payment standard.',
    fields: [
      { k: 'income', l: 'Household monthly income', t: 'number', v: '2400' },
      { k: 'household', l: 'Household size', t: 'number', v: '3' },
      { k: 'paymentStandard', l: 'Payment standard for the unit size', t: 'number', v: '1750' },
      { k: 'utilityAllowance', l: 'Utility allowance', t: 'number', v: '180' },
      { k: 'childcare', l: 'Childcare deduction per month', t: 'number', v: '300' },
      { k: 'medical', l: 'Medical expenses per month (elderly/disabled)', t: 'number', v: '0' },
      { k: 'elderlyDisabled', l: 'Elderly or disabled household', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
    ],
    run(v) {
      const income = num(v.income);
      if (!(income > 0)) return 'Enter household monthly income greater than 0.';
      const household = clamp(Math.floor(num(v.household)), 1, 12);
      const standard = Math.max(0, num(v.paymentStandard));
      const ua = Math.max(0, num(v.utilityAllowance));
      const childcare = Math.max(0, num(v.childcare));
      const medical = Math.max(0, num(v.medical));
      const dependentAllowance = Math.max(0, household - 1) * 480;
      const elderly = v.elderlyDisabled === 'yes';
      const medicalDeduction = elderly ? Math.max(0, medical - income * 0.03) : 0;
      const adjusted = Math.max(0, income - dependentAllowance - childcare - medicalDeduction);
      const ttpRaw = adjusted * 0.3;
      const ttp = Math.min(ttpRaw, standard - ua > 0 ? standard - ua : ttpRaw);
      const hap = Math.max(0, standard - ttp);
      const tenantRent = Math.max(0, ttp - ua);
      const total = tenantRent + ua + hap;
      return [
        'SECTION 8 / HCV RENT ESTIMATE',
        '------------------------------',
        'Household income:      ' + usd(income) + '/month   (' + household + ' people)',
        'Dependent allowance:  -$' + amt(dependentAllowance),
        'Childcare:            -$' + amt(childcare),
        elderly ? 'Medical deduction:    -$' + amt(medicalDeduction) : 'Medical deduction:     not applicable',
        'Adjusted income:       ' + usd(adjusted),
        '',
        'Total tenant payment (30% of adjusted income): ' + usd(ttpRaw),
        standard > 0 && ttpRaw > Math.max(0, standard - ua) ? 'Capped at payment standard less utility allowance: ' + usd(Math.max(0, standard - ua)) : 'Within the payment standard: no cap applied',
        'TTP used:              ' + usd(ttp),
        '',
        'Payment standard:      ' + usd(standard),
        'Housing authority pays (HAP): ' + usd(hap),
        'Tenant rent to landlord:      ' + usd(tenantRent),
        'Tenant pays utilities:        ' + usd(ua),
        'Tenant total housing cost:    ' + usd(tenantRent + ua) + '  (' + fmt(safeDiv(tenantRent + ua, income) * 100, 1) + '% of income)',
        '',
        'Rent to landlord: ' + usd(hap + tenantRent) + '/month (= HAP + tenant rent)',
        '',
        'Rules of thumb: TTP is normally 30% of adjusted income (10% minimum in some cases), and the unit rent must be reasonable compared with the local market.',
        'Actual figures come from the local housing authority; deductions and allowances vary by area.',
      ].join('\n');
    },
  });

  add({
    id: 'uk-stamp-duty-calculator',
    name: 'UK Stamp Duty Calculator',
    group: 'Real Estate Calculators',
    desc: 'SDLT on residential purchases in England and Northern Ireland, with first-time buyer and surcharge options.',
    fields: [
      { k: 'price', l: 'Purchase price (£)', t: 'number', v: '375000' },
      { k: 'firstTime', l: 'First-time buyer?', t: 'select', v: 'yes', o: ['no', 'yes'], opts: ['no', 'yes'] },
      { k: 'additional', l: 'Additional property (second home / buy to let)?', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
      { k: 'nonResident', l: 'Non-UK resident surcharge?', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
    ],
    run(v) {
      const price = num(v.price);
      if (!(price > 0)) return 'Enter a purchase price greater than 0.';
      const standard = [[0, 125000, 0], [125000, 250000, 2], [250000, 925000, 5], [925000, 1500000, 10], [1500000, Infinity, 12]];
      const ftb = [[0, 300000, 0], [300000, 500000, 5], [500000, Infinity, 0]];
      const isFTB = v.firstTime === 'yes' && price <= 625000;
      const surcharge = (v.additional === 'yes' ? 5 : 0) + (v.nonResident === 'yes' ? 2 : 0);
      const calc = (bands) => {
        let tax = 0;
        const lines = [];
        bands.forEach((b) => {
          const lo = b[0];
          const hi = b[1];
          const rate = b[2];
          if (price > lo && rate > 0) {
            const amount = Math.min(price, hi) - lo;
            if (amount > 0) {
              const t = amount * rate / 100;
              tax += t;
              lines.push([' ' + gbp(lo) + ' - ' + (hi === Infinity ? 'above' : gbp(hi)), padL(fmt(rate, 0) + '%', 4), padL(gbp(amount), 12), padL(gbp(t), 10)]);
            }
          }
        });
        return { tax: tax, lines: lines };
      };
      const res = isFTB ? calc(ftb) : calc(standard);
      const surchargeAmt = price * surcharge / 100;
      const total = res.tax + surchargeAmt;
      const effective = total / price * 100;
      const standardTax = calc(standard).tax;
      const relief = isFTB ? Math.max(0, standardTax - res.tax) : 0;
      return [
        'UK STAMP DUTY LAND TAX (ENGLAND & NI)',
        '--------------------------------------',
        'Purchase price: ' + gbp(price),
        'Buyer type: ' + (isFTB ? 'first-time buyer (relief applies)' : v.firstTime === 'yes' ? 'first-time buyer but above £625,000 - no relief' : 'standard residential'),
        surcharge > 0 ? 'Surcharges: ' + fmt(surcharge, 0) + '% on the whole price' : 'No surcharge',
        '',
        table(['Band', 'Rate', 'Amount in band', 'Tax'], res.lines, [24, 4, 12, 10]),
        surcharge > 0 ? ' ' + pad('Surcharge ' + fmt(surcharge, 0) + '%', 24) + ' ' + padL(fmt(surcharge, 0) + '%', 4) + ' ' + padL(gbp(price), 12) + ' ' + padL(gbp(surchargeAmt), 10) : '',
        '',
        'SDLT on bands:      ' + gbp(res.tax),
        surcharge > 0 ? 'Surcharge:          ' + gbp(surchargeAmt) : '',
        'TOTAL SDLT:         ' + gbp(total),
        'Effective rate:     ' + fmt(effective, 2) + '% of the price',
        isFTB ? 'First-time buyer relief saves ' + gbp(relief) + ' compared with standard rates.' : 'Standard rates applied.',
        '',
        'Band thresholds used: 0% to £125,000, 2% to £250,000, 5% to £925,000, 10% to £1.5m, 12% above.',
        'First-time buyers pay nothing to £300,000 and 5% on £300,001-£500,000, with relief withdrawn above £625,000.',
        'Scotland (LBTT) and Wales (LTT) use different bands; check before you exchange.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'dividend-yield-calculator',
    name: 'Dividend Yield Calculator',
    group: 'Return Calculators',
    desc: 'Dividend yield, income from your holding and a projection with dividend growth.',
    fields: [
      { k: 'price', l: 'Share price', t: 'number', v: '64.50' },
      { k: 'dividend', l: 'Annual dividend per share', t: 'number', v: '2.32' },
      { k: 'shares', l: 'Shares owned', t: 'number', v: '150' },
      { k: 'growth', l: 'Annual dividend growth (%)', t: 'number', v: '4' },
      { k: 'years', l: 'Years to project', t: 'number', v: '10' },
    ],
    run(v) {
      const price = num(v.price);
      const div = Math.max(0, num(v.dividend));
      if (!(price > 0)) return 'Enter a share price greater than 0.';
      const shares = Math.max(0, num(v.shares));
      const growth = clamp(num(v.growth), -20, 30);
      const years = clamp(Math.round(num(v.years, 10)), 1, 40);
      const yieldPct = div / price * 100;
      const annualIncome = div * shares;
      const cost = price * shares;
      const quarterly = div / 4;
      const rows = [];
      let d = div;
      let cumulative = 0;
      for (let y = 1; y <= Math.min(years, 10); y += 1) {
        const inc = d * shares;
        cumulative += inc;
        rows.push([' ' + pad('Year ' + y, 7), padL(usd(d), 7), padL(fmt(safeDiv(d, price) * 100, 2) + '%', 6), padL(usd(inc), 10), padL(usd(cumulative), 11)]);
        d *= 1 + growth / 100;
      }
      const futureYield = yieldPct * Math.pow(1 + growth / 100, years);
      return [
        'DIVIDEND YIELD',
        '---------------',
        'Share price:            ' + usd(price),
        'Annual dividend/share:  ' + usd(div),
        'Dividend yield:         ' + fmt(yieldPct, 2) + '%   (dividend / price)',
        'Dividend per quarter:   ' + usd(quarterly),
        '',
        'ON ' + fmt(shares, 0) + ' SHARES',
        '  Position value:   ' + usd(cost),
        '  Annual income:    ' + usd(annualIncome),
        '  Monthly average:  ' + usd(annualIncome / 12),
        '  Yield on cost:    ' + fmt(yieldPct, 2) + '%',
        '',
        'WITH ' + fmt(growth, 1) + '% DIVIDEND GROWTH',
        table(['Year', 'Div/share', 'Yield', 'Income', 'Cumulative'], rows, [7, 7, 6, 10, 11]),
        '  Dividend in year ' + years + ': ' + usd(div * Math.pow(1 + growth / 100, years)) + '/share',
        '  Yield on today\'s price by then: ' + fmt(futureYield, 2) + '%',
        '  Total income over the period: ' + usd(shares * div * ((Math.pow(1 + growth / 100, years) - 1) / (growth === 0 ? 1 : growth / 100))),
        '',
        yieldPct >= 4 ? 'A ' + fmt(yieldPct, 1) + '% yield is above the market average - check the payout is covered by earnings.' : 'A ' + fmt(yieldPct, 1) + '% yield leans on growth rather than income.',
        'Price needed for a 5% yield at this dividend: ' + usd(div / 0.05),
      ].join('\n');
    },
  });

  add({
    id: 'effective-yield-calculator',
    name: 'Effective Yield Calculator',
    group: 'Return Calculators',
    desc: 'Turn a nominal rate into an effective annual yield for any compounding frequency.',
    fields: [
      { k: 'rate', l: 'Nominal annual rate (%)', t: 'number', v: '7.25' },
      { k: 'frequency', l: 'Compounding', t: 'select', v: 'monthly', o: ['annual', 'semiannual', 'quarterly', 'monthly', 'daily', 'continuous'], opts: ['annual', 'semiannual', 'quarterly', 'monthly', 'daily', 'continuous'] },
      { k: 'principal', l: 'Amount invested', t: 'number', v: '10000' },
      { k: 'years', l: 'Years', t: 'number', v: '5' },
    ],
    run(v) {
      const rate = num(v.rate);
      const principal = num(v.principal);
      const years = clamp(num(v.years, 5), 0.08, 60);
      if (principal < 0) return 'Enter a positive amount invested.';
      const map = { annual: 1, semiannual: 2, quarterly: 4, monthly: 12, daily: 365 };
      const r = rate / 100;
      const n = map[v.frequency] || 12;
      const effective = v.frequency === 'continuous' ? Math.exp(r) - 1 : Math.pow(1 + r / n, n) - 1;
      const finalValue = v.frequency === 'continuous' ? principal * Math.exp(r * years) : principal * Math.pow(1 + r / n, n * years);
      const simple = principal * (1 + r * years);
      const rows = [['annual', 1], ['semiannual', 2], ['quarterly', 4], ['monthly', 12], ['daily', 365]].map((pair) => {
        const eff = Math.pow(1 + r / pair[1], pair[1]) - 1;
        return [' ' + pad(pair[0], 11), padL(fmt(pair[1], 0), 4), padL(fmt(eff * 100, 4) + '%', 9), padL(usd(principal * Math.pow(1 + r / pair[1], pair[1] * years)), 13)];
      });
      rows.push([' ' + pad('continuous', 11), padL('inf', 4), padL(fmt((Math.exp(r) - 1) * 100, 4) + '%', 9), padL(usd(principal * Math.exp(r * years)), 13)]);
      return [
        'EFFECTIVE ANNUAL YIELD',
        '-----------------------',
        'Nominal rate:        ' + fmt(rate, 4) + '%',
        'Compounding:         ' + v.frequency,
        'Periods per year:    ' + (v.frequency === 'continuous' ? 'continuous' : fmt(n, 0)),
        'Effective yield:     ' + fmt(effective * 100, 4) + '%',
        '',
        'Amount invested:     ' + usd(principal),
        'Value after ' + fmt(years, 1) + ' years: ' + usd(finalValue),
        'Gain:                ' + usd(finalValue - principal),
        'Simple interest at the same rate: ' + usd(simple) + '  (gap of ' + usd(finalValue - simple) + ' from compounding)',
        '',
        'EFFECTIVE = (1 + r/n)^n - 1',
        'CONTINUOUS = e^r - 1',
        '',
        'COMPARING FREQUENCIES',
        table(['Frequency', 'n', 'Effective', 'Final value'], rows, [11, 4, 9, 13]),
        '',
        'More frequent compounding raises the effective yield: the gap between annual and daily compounding here is ' + fmt((Math.pow(1 + r / 365, 365) - 1 - r) * 100, 4) + ' points.',
      ].join('\n');
    },
  });

  add({
    id: 'holding-period-return-calculator',
    name: 'Holding Period Return Calculator',
    group: 'Return Calculators',
    desc: 'Holding period return from value change and income, with annualised equivalents.',
    fields: [
      { k: 'start', l: 'Beginning value', t: 'number', v: '12000' },
      { k: 'end', l: 'Ending value', t: 'number', v: '15800' },
      { k: 'income', l: 'Income received (dividends, rent)', t: 'number', v: '640' },
      { k: 'years', l: 'Holding period (years)', t: 'number', v: '2.5' },
    ],
    run(v) {
      const start = num(v.start);
      if (!(start > 0)) return 'Enter a beginning value greater than 0.';
      const end = num(v.end);
      const income = num(v.income);
      const years = clamp(num(v.years, 1), 0.01, 60);
      const total = end + income - start;
      const hpr = total / start * 100;
      const valueChange = end - start;
      const incomeYield = income / start * 100;
      const annualised = (Math.pow(1 + hpr / 100, 1 / years) - 1) * 100;
      const simpleAnnual = hpr / years;
      const months = years * 12;
      return [
        'HOLDING PERIOD RETURN',
        '----------------------',
        'Beginning value:  ' + usd(start),
        'Ending value:     ' + usd(end),
        'Income received:  ' + usd(income),
        'Total gain:       ' + usd(total),
        '',
        'HPR = (ending value + income - beginning value) / beginning value',
        'HPR:              ' + fmt(hpr, 2) + '%',
        'Price return:     ' + fmt(valueChange / start * 100, 2) + '%',
        'Income return:    ' + fmt(incomeYield, 2) + '%',
        '',
        'Holding period:   ' + fmt(years, 2) + ' years (' + fmt(months, 1) + ' months)',
        'Annualised (compound): ' + fmt(annualised, 2) + '% per year',
        'Annualised (simple):   ' + fmt(simpleAnnual, 2) + '% per year',
        '',
        'HPR is not comparable across periods without annualising: ' + fmt(hpr, 1) + '% over ' + fmt(years, 2) + ' years is ' + fmt(annualised, 1) + '% a year.',
        total > 0 ? 'A $1,000 investment at this rate would grow to ' + usd(1000 * Math.pow(1 + hpr / 100, 1)) + ' over the same period.' : 'The position lost money over the period.',
      ].join('\n');
    },
  });

  add({
    id: 'investment-return-calculator',
    name: 'Investment Return Calculator',
    group: 'Return Calculators',
    desc: 'Total return and CAGR on an investment, with the yearly path and doubling time.',
    fields: [
      { k: 'initial', l: 'Initial investment', t: 'number', v: '25000' },
      { k: 'final', l: 'Current or future value', t: 'number', v: '48500' },
      { k: 'years', l: 'Years held', t: 'number', v: '8' },
      { k: 'inflation', l: 'Inflation for real return (%)', t: 'number', v: '2.8' },
    ],
    run(v) {
      const initial = num(v.initial);
      if (!(initial > 0)) return 'Enter an initial investment greater than 0.';
      const final = num(v.final);
      const years = clamp(num(v.years, 1), 0.08, 60);
      const infl = clamp(num(v.inflation), 0, 20);
      const gain = final - initial;
      const totalReturn = gain / initial * 100;
      const cagr = (Math.pow(final / initial, 1 / years) - 1) * 100;
      const realCagr = ((1 + cagr / 100) / (1 + infl / 100) - 1) * 100;
      const doubling = cagr > 0 ? Math.log(2) / Math.log(1 + cagr / 100) : 0;
      const rows = [];
      const growth = Math.pow(final / initial, 1 / years);
      for (let y = 1; y <= Math.min(Math.ceil(years), 8); y += 1) {
        const val = initial * Math.pow(growth, y);
        rows.push([' ' + pad('Year ' + y, 7), padL(usd(val), 12), padL(usd(val - initial), 11)]);
      }
      return [
        'INVESTMENT RETURN',
        '------------------',
        'Initial:   ' + usd(initial),
        'Final:     ' + usd(final),
        'Gain:      ' + usd(gain),
        'Period:    ' + fmt(years, 2) + ' years',
        '',
        'Total return:  ' + fmt(totalReturn, 2) + '%',
        'CAGR:          ' + fmt(cagr, 2) + '% per year',
        'Real CAGR after ' + fmt(infl, 1) + '% inflation: ' + fmt(realCagr, 2) + '%',
        'Multiple:      ' + fmt(final / initial, 3) + 'x',
        doubling > 0 ? 'Money doubles in about ' + fmt(doubling, 1) + ' years at this rate (rule of 72: ' + fmt(72 / cagr, 1) + ').' : 'No doubling while the return is zero or negative.',
        '',
        'PROJECTED PATH AT THE SAME CAGR',
        table(['Year', 'Value', 'Gain'], rows, [7, 12, 11]),
        Math.ceil(years) > 8 ? ' (later years omitted)' : '',
        '',
        cagr > 0
          ? 'A ' + usd(initial) + ' investment growing ' + fmt(cagr, 1) + '% a year reaches ' + usd(initial * Math.pow(1 + cagr / 100, years + 10)) + ' in ' + (years + 10) + ' years.'
          : 'The investment did not grow at this horizon.',
        realCagr < 0 ? 'After inflation the purchasing power fell - the nominal gain is not a real gain.' : 'The return beats inflation by ' + fmt(realCagr, 2) + '% a year in real terms.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'real-rate-of-return-calculator',
    name: 'Real Rate of Return Calculator',
    group: 'Return Calculators',
    desc: 'Strip inflation out of a nominal return to see the true change in purchasing power.',
    fields: [
      { k: 'nominal', l: 'Nominal return (%)', t: 'number', v: '7.5' },
      { k: 'inflation', l: 'Inflation rate (%)', t: 'number', v: '3.2' },
      { k: 'principal', l: 'Amount invested', t: 'number', v: '50000' },
      { k: 'years', l: 'Years', t: 'number', v: '10' },
    ],
    run(v) {
      const nominal = clamp(num(v.nominal), -50, 100);
      const inflation = clamp(num(v.inflation), -20, 50);
      const principal = Math.max(0, num(v.principal));
      const years = clamp(num(v.years, 10), 0.08, 60);
      const real = ((1 + nominal / 100) / (1 + inflation / 100) - 1) * 100;
      const approximate = nominal - inflation;
      const nominalEnd = principal * Math.pow(1 + nominal / 100, years);
      const realEnd = nominalEnd / Math.pow(1 + inflation / 100, years);
      const purchasingPowerChange = principal > 0 ? (realEnd / principal - 1) * 100 : 0;
      return [
        'REAL RATE OF RETURN',
        '--------------------',
        'Nominal return:   ' + fmt(nominal, 2) + '%',
        'Inflation:        ' + fmt(inflation, 2) + '%',
        '',
        'Real return = (1 + nominal) / (1 + inflation) - 1',
        'Real return:      ' + fmt(real, 2) + '%',
        'Simple approximation (nominal - inflation): ' + fmt(approximate, 2) + '%  (off by ' + fmt(Math.abs(real - approximate), 2) + ' points)',
        '',
        'ON ' + usd(principal) + ' OVER ' + fmt(years, 1) + ' YEARS',
        '  Nominal value:        ' + usd(nominalEnd),
        '  Value in today\'s money: ' + usd(realEnd),
        '  Change in purchasing power: ' + (purchasingPowerChange >= 0 ? '+' : '') + fmt(purchasingPowerChange, 2) + '%',
        '  Real gain: ' + usd(realEnd - principal),
        '',
        real > 0 ? 'The investment beats inflation by ' + fmt(real, 2) + '% a year, so savings grow in real terms.' : real === 0 ? 'The return exactly matches inflation: purchasing power is unchanged.' : 'The return trails inflation by ' + fmt(Math.abs(real), 2) + ' points a year - purchasing power falls.',
        '',
        'Real return is the rate that matters for long-term goals such as retirement spending.',
      ].join('\n');
    },
  });

  add({
    id: 'scholarship-roi-calculator',
    name: 'Scholarship ROI Calculator',
    group: 'Return Calculators',
    desc: 'Weigh the net cost of a degree against the extra earnings it brings and find the payback.',
    fields: [
      { k: 'tuition', l: 'Tuition and fees per year', t: 'number', v: '28000' },
      { k: 'scholarship', l: 'Scholarship or grant per year', t: 'number', v: '12000' },
      { k: 'otherCosts', l: 'Living and other costs per year', t: 'number', v: '14000' },
      { k: 'yearsStudy', l: 'Years of study', t: 'number', v: '4' },
      { k: 'salaryWith', l: 'Starting salary with the degree', t: 'number', v: '62000' },
      { k: 'salaryWithout', l: 'Salary without the degree', t: 'number', v: '38000' },
      { k: 'workingYears', l: 'Working years to compare', t: 'number', v: '20' },
      { k: 'growthPct', l: 'Annual salary growth (%)', t: 'number', v: '3' },
    ],
    run(v) {
      const tuition = Math.max(0, num(v.tuition));
      const scholarship = Math.max(0, num(v.scholarship));
      const other = Math.max(0, num(v.otherCosts));
      const yearsStudy = clamp(num(v.yearsStudy, 4), 0.5, 10);
      const withDegree = Math.max(0, num(v.salaryWith));
      const without = Math.max(0, num(v.salaryWithout));
      const working = clamp(num(v.workingYears, 20), 1, 50);
      const growth = clamp(num(v.growthPct), 0, 15);
      const netYear = Math.max(0, tuition - scholarship) + other;
      const netCost = netYear * yearsStudy;
      const scholarshipTotal = scholarship * yearsStudy;
      if (!(withDegree > without)) return 'The salary with the degree (' + usd(withDegree) + ') is not above the salary without it (' + usd(without) + '). The degree shows no payback on these numbers.';
      const gap0 = withDegree - without;
      let cumulative = -netCost;
      let payback = 0;
      let undiscounted = -netCost;
      const rows = [];
      for (let y = 1; y <= working; y += 1) {
        const gap = gap0 * Math.pow(1 + growth / 100, y - 1);
        undiscounted += gap;
        if (!payback && undiscounted >= 0) payback = y;
        if (y <= 5 || y === working || y === 10) {
          rows.push([' ' + pad('Year ' + y, 7), padL(usd0(gap), 9), padL(usd0(undiscounted), 12)]);
        }
      }
      const roi = netCost > 0 ? undiscounted / netCost * 100 : 0;
      return [
        'SCHOLARSHIP / DEGREE ROI',
        '-------------------------',
        'Tuition:            ' + usd(tuition) + '/year',
        'Scholarship:       -$' + amt(scholarship) + '/year',
        'Other costs:        ' + usd(other) + '/year',
        'Net cost per year:  ' + usd(netYear),
        'Years of study:     ' + fmt(yearsStudy, 1),
        'TOTAL NET COST:     ' + usd(netCost),
        'Scholarship value over the course: ' + usd(scholarshipTotal),
        '',
        'Salary with degree:    ' + usd(withDegree),
        'Salary without:        ' + usd(without),
        'Starting salary gap:   ' + usd(gap0) + '/year',
        'Lifetime earnings gap over ' + working + ' years: ' + usd(undiscounted + netCost),
        'Net gain after costs:  ' + usd(undiscounted),
        'ROI on the net cost:   ' + fmt(roi, 1) + '%',
        'Payback:               ' + (payback ? payback + ' years of work' : 'not within ' + working + ' years'),
        '',
        'CUMULATIVE POSITION',
        table(['Year', 'Salary gap', 'Cumulative'], rows, [7, 9, 12]),
        '',
        'Each $1,000 of extra scholarship cuts the payback period by roughly ' + fmt(safeDiv(1000, gap0) * 12, 1) + ' months at the starting salary gap.',
        'The calculation ignores loan interest, taxes, career breaks and the value of the degree beyond earnings.',
      ].join('\n');
    },
  });
  add({
    id: 'tax-equivalent-yield-calculator',
    name: 'Tax-Equivalent Yield Calculator',
    group: 'Return Calculators',
    desc: 'Compare a tax-free municipal yield with the taxable yield needed to match it after tax.',
    fields: [
      { k: 'muniYield', l: 'Tax-free (municipal) yield (%)', t: 'number', v: '3.4' },
      { k: 'federal', l: 'Federal tax bracket (%)', t: 'number', v: '24' },
      { k: 'state', l: 'State tax rate (%)', t: 'number', v: '5' },
      { k: 'stateDeductible', l: 'State tax deductible federally?', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] },
      { k: 'taxableYield', l: 'Taxable bond yield to compare (%)', t: 'number', v: '4.6' },
      { k: 'amount', l: 'Amount to invest', t: 'number', v: '100000' },
    ],
    run(v) {
      const muni = num(v.muniYield);
      const fed = clamp(num(v.federal), 0, 60) / 100;
      const state = clamp(num(v.state), 0, 20) / 100;
      const deductible = v.stateDeductible === 'yes';
      if (!(muni > 0)) return 'Enter a tax-free yield greater than 0.';
      const combined = deductible ? fed + state * (1 - fed) : fed + state;
      if (combined >= 0.95) return 'Combined tax rate is too high for a meaningful comparison. Check the brackets.';
      const tey = muni / (1 - combined);
      const amount = Math.max(0, num(v.amount));
      const taxable = Math.max(0, num(v.taxableYield));
      const taxableAfterTax = taxable * (1 - combined);
      const muniIncome = amount * muni / 100;
      const taxableIncome = amount * taxable / 100 * (1 - combined);
      const advantage = muni - taxableAfterTax;
      return [
        'TAX-EQUIVALENT YIELD',
        '---------------------',
        'Tax-free yield:        ' + fmt(muni, 2) + '%',
        'Federal bracket:       ' + fmt(fed * 100, 1) + '%',
        'State rate:            ' + fmt(state * 100, 1) + '%' + (deductible ? ' (deductible federally)' : ' (not deductible)'),
        'Combined marginal rate: ' + fmt(combined * 100, 2) + '%',
        '',
        'TAX-EQUIVALENT YIELD:  ' + fmt(tey, 3) + '%',
        'A taxable bond must pay ' + fmt(tey, 2) + '% to match ' + fmt(muni, 2) + '% tax-free.',
        '',
        taxable > 0 ? 'COMPARISON AT ' + fmt(taxable, 2) + '% TAXABLE' : 'Enter a taxable yield to compare.',
        taxable > 0 ? '  After-tax yield: ' + fmt(taxableAfterTax, 2) + '%' : '',
        taxable > 0 ? '  Verdict: ' + (advantage > 0 ? 'the tax-free bond wins by ' + fmt(advantage, 2) + ' points.' : 'the taxable bond wins by ' + fmt(Math.abs(advantage), 2) + ' points.') : '',
        amount > 0 ? 'ON ' + usd(amount) : '',
        amount > 0 ? '  Tax-free income:        ' + usd(muniIncome) + '/year' : '',
        amount > 0 && taxable > 0 ? '  Taxable bond after tax: ' + usd(taxableIncome) + '/year' : '',
        amount > 0 && taxable > 0 ? '  Difference:             ' + usd(muniIncome - taxableIncome) + '/year' : '',
        '',
        'Break-even: at this combined rate, muni yield x 1/(1 - t) is the taxable equivalent. Higher brackets gain more from tax-free income.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'bonus-calculator',
    name: 'Bonus Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Gross-to-net on a work bonus with supplemental withholding, payroll taxes and 401(k).',
    fields: [
      { k: 'salary', l: 'Annual salary', t: 'number', v: '96000' },
      { k: 'bonusType', l: 'Bonus given as', t: 'select', v: 'percent', o: ['percent', 'amount'], opts: ['percent', 'amount'] },
      { k: 'bonusValue', l: 'Bonus percentage or amount', t: 'number', v: '12' },
      { k: 'withholding', l: 'Federal supplemental withholding (%)', t: 'number', v: '22' },
      { k: 'stateTax', l: 'State income tax (%)', t: 'number', v: '5' },
      { k: 'retirementPct', l: '401(k) contribution from bonus (%)', t: 'number', v: '6' },
      { k: 'wageBase', l: 'Social Security wage base', t: 'number', v: '176100' },
    ],
    run(v) {
      const salary = Math.max(0, num(v.salary));
      const value = num(v.bonusValue);
      const wh = clamp(num(v.withholding), 0, 50);
      const state = clamp(num(v.stateTax), 0, 15);
      const ret = clamp(num(v.retirementPct), 0, 100);
      const wageBase = Math.max(0, num(v.wageBase, 176100));
      if (!(value > 0)) return 'Enter a bonus percentage or amount greater than 0.';
      const gross = v.bonusType === 'amount' ? value : salary * value / 100;
      if (!(gross > 0)) return 'The bonus works out to $0. Raise the percentage or the amount.';
      const retirement = gross * ret / 100;
      const taxableBonus = gross - retirement;
      const fed = taxableBonus * wh / 100;
      const ssRoom = Math.max(0, wageBase - salary);
      const ssTaxable = Math.min(taxableBonus, ssRoom);
      const ss = ssTaxable * 0.062;
      const medicare = taxableBonus * 0.0145;
      const addlMedicare = salary + taxableBonus > 200000 ? (Math.min(salary + taxableBonus, 1000000) - 200000) * 0.009 : 0;
      const stateTax = taxableBonus * state / 100;
      const totalTax = fed + ss + medicare + addlMedicare + stateTax;
      const net = gross - retirement - totalTax;
      const effective = totalTax / gross * 100;
      return [
        'BONUS PAY CALCULATION',
        '----------------------',
        v.bonusType === 'percent' ? 'Bonus: ' + fmt(value, 2) + '% of ' + usd(salary) + ' = ' + usd(gross) : 'Bonus: ' + usd(gross),
        '',
        'Gross bonus:            ' + usd(gross),
        '401(k) at ' + fmt(ret, 1) + '%:       -$' + amt(retirement),
        'Taxable bonus:          ' + usd(taxableBonus),
        '',
        'DEDUCTIONS',
        '  Federal ' + fmt(wh, 1) + '%:        -$' + amt(fed),
        '  Social Security 6.2%: -$' + amt(ss) + (ssRoom <= 0 ? '  (wage base already reached)' : ''),
        '  Medicare 1.45%:       -$' + amt(medicare),
        addlMedicare > 0 ? '  Additional Medicare:  -$' + amt(addlMedicare) : '',
        '  State ' + fmt(state, 1) + '%:          -$' + amt(stateTax),
        '  Total taxes:          -$' + amt(totalTax),
        '',
        'NET BONUS:              ' + usd(net),
        'Take-home rate:         ' + fmt(safeDiv(net, gross) * 100, 1) + '% of the gross bonus',
        'Effective tax rate:     ' + fmt(effective, 1) + '%',
        'Total bonus cost to employer: ' + usd(gross),
        '',
        'Supplemental wages are often withheld flat at 22%; your actual tax depends on the full-year return, so a refund or balance due is normal.',
        'Increase the 401(k) percentage to shelter more of the bonus, up to the annual limit.',
      ].filter(Boolean).join('\n');
    },
  });

  add({
    id: 'estate-tax-calculator',
    name: 'Estate Tax Calculator',
    group: 'Salary And Tax Calculators',
    desc: 'Federal estate tax from a gross estate after deductions, gifts and the exemption.',
    fields: [
      { k: 'grossEstate', l: 'Gross estate value', t: 'number', v: '12500000' },
      { k: 'deductions', l: 'Debts, expenses and marital deduction', t: 'number', v: '1500000' },
      { k: 'gifts', l: 'Adjusted taxable gifts already made', t: 'number', v: '0' },
      { k: 'exemption', l: 'Federal exemption', t: 'number', v: '15000000' },
      { k: 'stateRate', l: 'State estate tax rate (%)', t: 'number', v: '0' },
      { k: 'rate', l: 'Federal rate (%)', t: 'number', v: '40' },
    ],
    run(v) {
      const gross = num(v.grossEstate);
      if (!(gross > 0)) return 'Enter a gross estate value greater than 0.';
      const ded = Math.max(0, num(v.deductions));
      const gifts = Math.max(0, num(v.gifts));
      const exemption = Math.max(0, num(v.exemption, 15000000));
      const stateRate = clamp(num(v.stateRate), 0, 20);
      const rate = clamp(num(v.rate, 40), 0, 60);
      const taxableEstate = Math.max(0, gross - ded);
      const cumulative = taxableEstate + gifts;
      const taxableOver = Math.max(0, cumulative - exemption);
      const federalRaw = taxableOver * rate / 100;
      const federal = taxableOver > 0 ? federalRaw : 0;
      const stateTax = stateRate > 0 ? Math.max(0, taxableEstate - exemption) * stateRate / 100 : 0;
      const totalTax = federal + stateTax;
      const netHeirs = Math.max(0, taxableEstate - totalTax);
      return [
        'ESTATE TAX ESTIMATE',
        '--------------------',
        'Gross estate:            ' + usd(gross),
        'Deductions:             -$' + amt(ded),
        'Taxable estate:          ' + usd(taxableEstate),
        'Taxable gifts already made: ' + usd(gifts),
        'Cumulative taxable:      ' + usd(cumulative),
        'Federal exemption:      -$' + amt(exemption),
        'Amount over exemption:   ' + usd(taxableOver),
        '',
        'Federal estate tax at ' + fmt(rate, 1) + '%: ' + usd(federal),
        stateTax > 0 ? 'State estate tax at ' + fmt(stateRate, 1) + '%: ' + usd(stateTax) : 'State estate tax: $0.00 (none entered)',
        'TOTAL ESTATE TAX:               ' + usd(totalTax),
        'NET TO HEIRS:                   ' + usd(netHeirs),
        'Effective rate on the taxable estate: ' + fmt(safeDiv(totalTax, taxableEstate) * 100, 2) + '%',
        '',
        'HEADROOM',
        '  Room left under the exemption: ' + usd(Math.max(0, exemption - cumulative)),
        '  Each extra $100,000 of estate costs $' + fmt(rate * 1000, 0) + ' in federal tax once above the exemption.',
        '',
        taxableOver <= 0
          ? 'The estate is below the federal exemption, so no federal estate tax is due. Portability and step-up in basis still need planning.'
          : 'Consider annual exclusion gifts, charitable bequests, trusts and life insurance ownership to reduce exposure.',
        'State thresholds can be far lower than the federal exemption; confirm the rules for the state of residence.',
      ].join('\n');
    },
  });

  add({
    id: 'france-net-salary-calculator-net-brut',
    name: 'France Net Salary Calculator (Net/Brut)',
    group: 'Salary And Tax Calculators',
    desc: 'Estimate French net pay from gross salary using social contributions and the progressive tax scale.',
    fields: [
      { k: 'grossAnnual', l: 'Gross annual salary (brut)', t: 'number', v: '45000' },
      { k: 'status', l: 'Employee status', t: 'select', v: 'non-cadre', o: ['non-cadre', 'cadre'], opts: ['non-cadre', 'cadre'] },
      { k: 'parts', l: 'Tax household parts', t: 'number', v: '1' },
      { k: 'contributionPct', l: 'Social contribution rate (%)', t: 'number', v: '22' },
      { k: 'abatement', l: 'Standard 10% expense abatement?', t: 'select', v: 'yes', o: ['yes', 'no'], opts: ['yes', 'no'] },
    ],
    run(v) {
      const gross = num(v.grossAnnual);
      if (!(gross > 0)) return 'Enter a gross annual salary greater than 0.';
      const isCadre = v.status === 'cadre';
      const parts = clamp(num(v.parts, 1), 1, 8);
      const contrib = clamp(num(v.contributionPct, isCadre ? 25 : 22), 0, 40);
      const useAbt = v.abatement !== 'no';
      const social = gross * contrib / 100;
      const netBeforeTax = gross - social;
      const taxable = netBeforeTax * (useAbt ? 0.9 : 1);
      const brackets = [[0, 11497, 0], [11497, 29315, 11], [29315, 83823, 30], [83823, 180294, 41], [180294, Infinity, 45]];
      const perPart = taxable / parts;
      let taxPerPart = 0;
      const rows = [];
      brackets.forEach((b) => {
        const amount = Math.max(0, Math.min(perPart, b[1]) - b[0]);
        const t = amount * b[2] / 100;
        taxPerPart += t;
        if (b[2] > 0 && amount > 0) rows.push([' ' + pad(fmt(b[0], 0) + ' - ' + (b[1] === Infinity ? 'above' : fmt(b[1], 0)), 18), padL(fmt(b[2], 0) + '%', 4), padL(fmt(amount, 0), 11), padL(fmt(t, 0), 10)]);
      });
      const incomeTax = taxPerPart * parts;
      const netAnnual = netBeforeTax - incomeTax;
      const monthly = (n) => n / 12;
      return [
        'FRANCE NET SALARY (BRUT -> NET)',
        '--------------------------------',
        'Gross annual (brut):      ' + amt(gross) + ' EUR',
        'Status: ' + (isCadre ? 'cadre' : 'non-cadre') + '   Contributions: ' + fmt(contrib, 1) + '%',
        'Social contributions:    -' + amt(social) + ' EUR',
        'Net before income tax:    ' + amt(netBeforeTax) + ' EUR  (' + amt(monthly(netBeforeTax)) + '/month)',
        '',
        'Taxable income' + (useAbt ? ' after 10% abatement' : '') + ': ' + amt(taxable) + ' EUR',
        'Household parts: ' + fmt(parts, 1) + '   Taxable per part: ' + amt(perPart) + ' EUR',
        '',
        'INCOME TAX BANDS (per part)',
        table(['Band', 'Rate', 'Income', 'Tax'], rows, [18, 4, 11, 10]),
        '',
        'Income tax (impot sur le revenu): ' + amt(incomeTax) + ' EUR',
        'NET ANNUAL:  ' + amt(netAnnual) + ' EUR',
        'NET MONTHLY: ' + amt(monthly(netAnnual)) + ' EUR',
        'Net before tax as monthly: ' + amt(monthly(netBeforeTax)) + ' EUR',
        '',
        'Effective rates: contributions ' + fmt(social / gross * 100, 1) + '%, income tax ' + fmt(incomeTax / gross * 100, 1) + '%, total ' + fmt((gross - netAnnual) / gross * 100, 1) + '%',
        'Gross to net ratio: ' + fmt(safeDiv(netAnnual, gross) * 100, 1) + '%',
        '',
        'Estimates use 2025-style bands (0% to 11,497, 11% to 29,315, 30% to 83,823, 41% to 180,294, 45% above) and average contribution rates.',
        'The 10% abatement is capped, and the decote, family quotient cap and local taxes are not modelled; use your payslip for exact figures.',
      ].join('\n');
    },
  });

  add({
    id: 'germany-net-salary-calculator-brutto-netto',
    name: 'Germany Net Salary Calculator (Brutto-Netto)',
    group: 'Salary And Tax Calculators',
    desc: 'Estimate German net pay from gross salary with income tax, solidarity surcharge and social insurance.',
    fields: [
      { k: 'grossAnnual', l: 'Gross annual salary (Brutto)', t: 'number', v: '58000' },
      { k: 'taxClass', l: 'Tax class (Steuerklasse)', t: 'select', v: 'I', o: ['I', 'II', 'III', 'IV', 'V', 'VI'], opts: ['I', 'II', 'III', 'IV', 'V', 'VI'] },
      { k: 'churchTax', l: 'Church tax', t: 'select', v: 'no', o: ['no', 'yes'], opts: ['no', 'yes'] },
      { k: 'children', l: 'Children (for care insurance)', t: 'number', v: '0' },
      { k: 'healthExtra', l: 'Health insurance extra rate (%)', t: 'number', v: '2.9' },
      { k: 'pensionCeiling', l: 'Pension/unemployment ceiling', t: 'number', v: '96600' },
      { k: 'healthCeiling', l: 'Health insurance ceiling', t: 'number', v: '66150' },
    ],
    run(v) {
      const gross = num(v.grossAnnual);
      if (!(gross > 0)) return 'Enter a gross annual salary greater than 0.';
      const cls = String(v.taxClass || 'I');
      const church = v.churchTax === 'yes';
      const kids = clamp(Math.floor(num(v.children)), 0, 10);
      const extra = clamp(num(v.healthExtra), 0, 6);
      const penCeil = Math.max(0, num(v.pensionCeiling, 96600));
      const healthCeil = Math.max(0, num(v.healthCeiling, 66150));
      const pensionBase = Math.min(gross, penCeil);
      const healthBase = Math.min(gross, healthCeil);
      const pension = pensionBase * 0.093;
      const unemployment = pensionBase * 0.013;
      const health = healthBase * (7.3 + extra / 2) / 100;
      const care = healthBase * (kids === 0 ? 0.024 : kids === 1 ? 0.018 : kids === 2 ? 0.015 : 0.0115);
      const social = pension + unemployment + health + care;
      const zvE = Math.max(0, gross - Math.min(1230, gross) - 36 - Math.min(social, gross));
      const taxOn = (x) => {
        if (x <= 12096) return 0;
        if (x <= 17443) { const y = (x - 12096) / 10000; return (932.3 * y + 1400) * y; }
        if (x <= 68480) { const z = (x - 17443) / 10000; return (176.64 * z + 2397) * z + 1015.13; }
        if (x <= 277825) return 0.42 * x - 10911.92;
        return 0.45 * x - 19246.67;
      };
      const splitting = cls === 'III';
      let tax = splitting ? 2 * taxOn(zvE / 2) : taxOn(zvE);
      if (cls === 'V') tax = tax * 1.35;
      if (cls === 'VI') tax = tax * 1.4;
      tax = Math.max(0, tax);
      const soliThreshold = splitting ? 36260 : 18130;
      const soli = tax > soliThreshold ? tax * 0.055 : 0;
      const churchTax = church ? tax * 0.09 : 0;
      const net = gross - social - tax - soli - churchTax;
      const monthly = net / 12;
      const socialPct = social / gross * 100;
      return [
        'GERMANY BRUTTO -> NETTO',
        '------------------------',
        'Gross annual:            ' + amt(gross) + ' EUR',
        'Tax class: ' + cls + (splitting ? '  (splitting applied)' : '') + '   Church tax: ' + (church ? 'yes' : 'no') + '   Children: ' + kids,
        '',
        'SOCIAL INSURANCE (employee share)',
        '  Pension 9.3%:          ' + amt(pension) + ' EUR',
        '  Unemployment 1.3%:     ' + amt(unemployment) + ' EUR',
        '  Health ' + fmt(7.3 + extra / 2, 2) + '%:        ' + amt(health) + ' EUR',
        '  Care ' + fmt((kids === 0 ? 2.4 : kids === 1 ? 1.8 : kids === 2 ? 1.5 : 1.15), 2) + '%:             ' + amt(care) + ' EUR',
        '  Total social:          ' + amt(social) + ' EUR  (' + fmt(socialPct, 1) + '% of gross)',
        '',
        'INCOME TAX',
        '  Taxable income (zvE):  ' + amt(zvE) + ' EUR',
        '  Lohnsteuer estimate:   ' + amt(tax) + ' EUR  (' + fmt(safeDiv(tax, gross) * 100, 1) + '% of gross)',
        '  Solidarity surcharge:  ' + amt(soli) + ' EUR' + (soli === 0 ? '  (below threshold)' : ''),
        church ? '  Church tax 9%:         ' + amt(churchTax) + ' EUR' : '  Church tax:            0.00 EUR',
        '',
        'NET ANNUAL:              ' + amt(net) + ' EUR',
        'NET MONTHLY:             ' + amt(monthly) + ' EUR',
        'Take-home share:         ' + fmt(safeDiv(net, gross) * 100, 1) + '%',
        'Total deductions:        ' + amt(gross - net) + ' EUR (' + fmt((gross - net) / gross * 100, 1) + '%)',
        '',
        'Official Lohnsteuer uses the electronic tax card, Vorsorgepauschale rules and class-specific allowances; this is a close approximation, not a payroll statement.',
        'Class III applies income splitting, class II relief is not modelled, and classes V and VI use approximations.',
      ].join('\n');
    },
  });
})();
