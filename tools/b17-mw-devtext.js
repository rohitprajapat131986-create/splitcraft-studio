(() => {
  'use strict';

  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B17_HELPERS;
  const add = window.B17_ADD;

  const GD = 'Dev & Web (B17)';
  const GT = 'Text & Converters (B17)';
  const GH = 'Health & Everyday (B17)';

  const DAY = 86400000;
  const SQRT3 = Math.sqrt(3);
  const WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const N = (x, d = 0) => {
    let n;
    try { n = num(x); } catch (e) { n = NaN; }
    if (!Number.isFinite(n)) n = parseFloat(String(x === undefined ? '' : x).replace(/,/g, '').trim());
    return Number.isFinite(n) ? n : d;
  };
  const S = (x, d = '') => (x === undefined || x === null ? d : String(x));
  const fx = (x, d = 2) => {
    if (!Number.isFinite(x)) return 'n/a';
    const p = Math.pow(10, d);
    return String(Math.round(x * p) / p);
  };
  const money = (x, sym = '$') => {
    const n = Number.isFinite(x) ? x : 0;
    const body = Math.abs(n).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '-' : '') + sym + body;
  };
  const parseDate = (s) => {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s === undefined ? '' : s).trim());
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const iso = (d) => d.toISOString().slice(0, 10);
  const isWeekend = (d) => d.getUTCDay() === 0 || d.getUTCDay() === 6;
  const fmtDate = (d) => WD[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  const join = (arr) => arr.join('\n');

  /* ------------------------------------------------------------------ 1 */
  add({
    id: 'b17-3-phase-power-calculator',
    group: GD,
    cat: 'physics',
    name: '3 Phase Power Calculator',
    desc: 'Turns three-phase volts and amps into kVA, kW and kVAR with power factor.',
    fields: [
      { k: 'voltage', l: 'Voltage (V)', t: 'number', v: 400 },
      { k: 'current', l: 'Line current (A)', t: 'number', v: 32 },
      { k: 'pf', l: 'Power factor (0-1)', t: 'number', v: 0.85 },
      { k: 'ref', l: 'Voltage given as', t: 'select', v: 'll', opts: [{ v: 'll', l: 'Line-to-line' }, { v: 'ln', l: 'Line-to-neutral' }] }
    ],
    run: (v) => {
      const V = N(v.voltage, 400);
      const I = N(v.current, 32);
      const pf = clamp(N(v.pf, 0.85), 0, 1);
      const vll = v.ref === 'ln' ? V * SQRT3 : V;
      const vln = vll / SQRT3;
      const kva = SQRT3 * vll * I / 1000;
      const kw = kva * pf;
      const kvar = Math.sqrt(Math.max(0, kva * kva - kw * kw));
      const angle = Math.acos(pf) * 180 / Math.PI;
      return join([
        'THREE-PHASE BALANCED LOAD',
        '',
        'Line-to-line voltage  : ' + fx(vll, 1) + ' V',
        'Line-to-neutral       : ' + fx(vln, 1) + ' V',
        'Line current          : ' + fx(I, 2) + ' A',
        'Power factor          : ' + fx(pf, 3) + '  (' + fx(angle, 1) + ' deg)',
        '',
        'Apparent power (S)    : ' + fx(kva, 3) + ' kVA',
        'Real power (P)        : ' + fx(kw, 3) + ' kW',
        'Reactive power (Q)    : ' + fx(kvar, 3) + ' kVAR',
        'Real power per phase  : ' + fx(kw / 3, 3) + ' kW',
        'Current per phase     : ' + fx(I, 2) + ' A',
        '',
        'Daily energy at 8 h   : ' + fx(kw * 8, 2) + ' kWh',
        'Equivalent 1-ph amps  : ' + fx(I * SQRT3, 2) + ' A at ' + fx(vll, 0) + ' V'
      ]);
    }
  });

  /* ------------------------------------------------------------------ 2 */
  add({
    id: 'b17-acreage-calculator',
    group: GH,
    cat: 'math',
    name: 'Acreage Calculator',
    desc: 'Converts land length and width into acres, hectares, square feet and value.',
    fields: [
      { k: 'length', l: 'Length', t: 'number', v: 120 },
      { k: 'width', l: 'Width', t: 'number', v: 80 },
      { k: 'unit', l: 'Unit', t: 'select', v: 'ft', opts: [{ v: 'ft', l: 'Feet' }, { v: 'yd', l: 'Yards' }, { v: 'm', l: 'Metres' }, { v: 'in', l: 'Inches' }] },
      { k: 'shape', l: 'Plot shape', t: 'select', v: 'rect', opts: [{ v: 'rect', l: 'Rectangle' }, { v: 'tri', l: 'Triangle (base x height)' }] },
      { k: 'price', l: 'Price per acre', t: 'number', v: 12000 }
    ],
    run: (v) => {
      const toFt = { ft: 1, yd: 3, m: 3.280839895, in: 1 / 12 };
      const k = toFt[S(v.unit, 'ft')] || 1;
      const L = N(v.length, 120) * k;
      const W = N(v.width, 80) * k;
      const shape = S(v.shape, 'rect') === 'tri' ? 0.5 : 1;
      const sqft = L * W * shape;
      const acres = sqft / 43560;
      const sqm = sqft * 0.09290304;
      const perimeterFt = shape === 1 ? 2 * (L + W) : L + W + Math.sqrt(L * L + W * W);
      const price = N(v.price, 0);
      return join([
        'AREA SUMMARY',
        '',
        'Shape                : ' + (shape === 1 ? 'Rectangle' : 'Triangle'),
        'Side A               : ' + fx(L, 2) + ' ft  (' + fx(L * 0.3048, 2) + ' m)',
        'Side B               : ' + fx(W, 2) + ' ft  (' + fx(W * 0.3048, 2) + ' m)',
        '',
        'Square feet          : ' + fx(sqft, 0),
        'Square metres        : ' + fx(sqm, 0),
        'Square yards         : ' + fx(sqft / 9, 0),
        'Acres                : ' + fx(acres, 4),
        'Hectares             : ' + fx(sqm / 10000, 4),
        '',
        'Fence line needed    : ' + fx(perimeterFt, 1) + ' ft  (' + fx(perimeterFt * 0.3048, 1) + ' m)',
        'Land value           : ' + money(price * acres),
        'Value per sq ft      : ' + money(acres > 0 ? price * acres / sqft : 0),
        '',
        'Rule of thumb        : 1 acre = 43,560 sq ft = 4,047 sq m'
      ]);
    }
  });

  /* ------------------------------------------------------------------ 3 */
  add({
    id: 'b17-add-business-days-to-date',
    group: GD,
    cat: 'math',
    name: 'Add Business Days To Date',
    desc: 'Pushes a date forward or back by working days, skipping weekends and holidays.',
    fields: [
      { k: 'start', l: 'Start date (YYYY-MM-DD)', t: 'text', v: '2027-01-02' },
      { k: 'days', l: 'Business days to add', t: 'number', v: 10 },
      { k: 'holidays', l: 'Holidays (YYYY-MM-DD, one per line or comma)', t: 'textarea', v: '2027-01-26\n2027-03-11' }
    ],
    run: (v) => {
      const start = parseDate(v.start) || new Date();
      const delta = Math.trunc(N(v.days, 10));
      const forward = delta >= 0;
      const hol = new Set(S(v.holidays).split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
        const d = parseDate(s);
        return d ? iso(d) : '';
      }).filter(Boolean));
      let cursor = new Date(start.getTime());
      let left = Math.abs(delta);
      let skippedWeekend = 0;
      let skippedHoliday = 0;
      let guard = 0;
      while (left > 0 && guard < 60000) {
        guard += 1;
        cursor = new Date(cursor.getTime() + (forward ? DAY : -DAY));
        if (isWeekend(cursor)) { skippedWeekend += 1; continue; }
        if (hol.has(iso(cursor))) { skippedHoliday += 1; continue; }
        left -= 1;
      }
      const spanDays = Math.abs(Math.round((cursor - start) / DAY));
      return join([
        'BUSINESS DAY RESULT',
        '',
        'Start date           : ' + fmtDate(start) + '  (' + iso(start) + ')',
        'Direction            : ' + (forward ? 'forward' : 'backward'),
        'Business days added  : ' + delta,
        '',
        'RESULT DATE          : ' + fmtDate(cursor) + '  (' + iso(cursor) + ')',
        '',
        'Calendar days spanned: ' + spanDays,
        'Weekend days skipped : ' + skippedWeekend,
        'Holiday days skipped : ' + skippedHoliday,
        'Holidays on list     : ' + hol.size,
        '',
        left === 0 ? 'All requested working days were placed.' : 'Stopped early — check the holiday list size.'
      ]);
    }
  });

  /* ------------------------------------------------------------------ 4 */
  add({
    id: 'b17-add-prefix-and-suffix',
    group: GT,
    cat: 'text',
    name: 'Add Prefix And Suffix',
    desc: 'Wraps every line, or a whole block, with a prefix and a suffix.',
    fields: [
      { k: 'text', l: 'Input text', t: 'textarea', v: 'alpha\nbeta\ngamma' },
      { k: 'prefix', l: 'Prefix', t: 'text', v: '[' },
      { k: 'suffix', l: 'Suffix', t: 'text', v: ']' },
      { k: 'mode', l: 'Apply to', t: 'select', v: 'line', opts: [{ v: 'line', l: 'Each line' }, { v: 'block', l: 'Whole block' }] },
      { k: 'skip', l: 'Skip blank lines', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }] }
    ],
    run: (v) => {
      const pre = S(v.prefix);
      const suf = S(v.suffix);
      const rows = S(v.text).split(/\r?\n/);
      const skipBlank = S(v.skip, 'yes') === 'yes';
      let out;
      if (S(v.mode, 'line') === 'block') {
        out = pre + rows.filter((r) => (skipBlank ? r.trim() !== '' : true)).join('\n') + suf;
      } else {
        out = rows.map((r) => (skipBlank && r.trim() === '' ? r : pre + r + suf)).join('\n');
      }
      return join([
        'WRAPPED OUTPUT (' + rows.length + ' input lines)',
        '',
        out,
        '',
        '---',
        'Prefix length : ' + pre.length + '   Suffix length : ' + suf.length,
        'Output length : ' + out.length + ' characters'
      ]);
    }
  });

  /* ------------------------------------------------------------------ 5 */
  add({
    id: 'b17-age-calculator',
    group: GH,
    cat: 'math',
    name: 'Age Calculator',
    desc: 'Exact years, months and days between two dates, plus totals and next birthday.',
    fields: [
      { k: 'birth', l: 'Birth date (YYYY-MM-DD)', t: 'text', v: '1996-04-18' },
      { k: 'asof', l: 'Age at date (YYYY-MM-DD)', t: 'text', v: '2027-01-02' }
    ],
    run: (v) => {
      const b = parseDate(v.birth) || new Date(Date.UTC(1996, 3, 18));
      const a = parseDate(v.asof) || new Date();
      const later = a >= b ? a : b;
      const earlier = a >= b ? b : a;
      let years = later.getUTCFullYear() - earlier.getUTCFullYear();
      let months = later.getUTCMonth() - earlier.getUTCMonth();
      let days = later.getUTCDate() - earlier.getUTCDate();
      if (days < 0) {
        months -= 1;
        days += new Date(Date.UTC(later.getUTCFullYear(), later.getUTCMonth(), 0)).getUTCDate();
      }
      if (months < 0) { years -= 1; months += 12; }
      const totalDays = Math.round((later - earlier) / DAY);
      const totalWeeks = Math.floor(totalDays / 7);
      const totalMonths = years * 12 + months;
      let next = new Date(Date.UTC(later.getUTCFullYear(), earlier.getUTCMonth(), earlier.getUTCDate()));
      if (next < later) next = new Date(Date.UTC(later.getUTCFullYear() + 1, earlier.getUTCMonth(), earlier.getUTCDate()));
      const toNext = Math.round((next - later) / DAY);
      return join([
        'AGE BREAKDOWN',
        '',
        'From                 : ' + fmtDate(earlier) + ' (' + iso(earlier) + ')',
        'To                   : ' + fmtDate(later) + ' (' + iso(later) + ')',
        '',
        'Exact age            : ' + years + ' years, ' + months + ' months, ' + days + ' days',
        '',
        'Total months         : ' + totalMonths,
        'Total weeks          : ' + totalWeeks + '  (plus ' + (totalDays % 7) + ' days)',
        'Total days           : ' + totalDays,
        'Total hours          : ' + fx(totalDays * 24, 0),
        'Total minutes        : ' + fx(totalDays * 1440, 0),
        'Heartbeats (72 bpm)  : ' + fx(totalDays * 1440 * 72, 0),
        '',
        'Born on a            : ' + WD[earlier.getUTCDay()],
        'Next birthday        : ' + fmtDate(next) + ' (in ' + toNext + ' days)',
        'Turning              : ' + (years + 1)
      ]);
    }
  });

  /* ------------------------------------------------------------------ 6 */
  add({
    id: 'b17-alcohol-calorie-calculator',
    group: GH,
    cat: 'physics',
    name: 'Alcohol Calorie Calculator',
    desc: 'Estimates drink calories from ABV, pour size, servings and residual sugar.',
    fields: [
      { k: 'abv', l: 'ABV (%)', t: 'number', v: 5 },
      { k: 'volume', l: 'Serving size (ml)', t: 'number', v: 355 },
      { k: 'qty', l: 'Servings', t: 'number', v: 2 },
      { k: 'carbs', l: 'Carbs per serving (g)', t: 'number', v: 13 },
      { k: 'weight', l: 'Your body weight (kg)', t: 'number', v: 70 }
    ],
    run: (v) => {
      const abv = clamp(N(v.abv, 5), 0, 96);
      const vol = Math.max(0, N(v.volume, 355));
      const qty = Math.max(0, N(v.qty, 2));
      const carbs = Math.max(0, N(v.carbs, 13));
      const weight = Math.max(1, N(v.weight, 70));
      const ethanolMl = vol * (abv / 100) * qty;
      const ethanolG = ethanolMl * 0.789;
      const alcoholKcal = ethanolG * 7;
      const carbKcal = carbs * 4 * qty;
      const totalKcal = alcoholKcal + carbKcal;
      const stdDrinks = ethanolG / 14;
      const perServe = qty > 0 ? totalKcal / qty : 0;
      const walkingMin = totalKcal / (weight * 0.0625 * 10);
      const peakBac = ethanolG / (weight * 1000 * 0.68) * 100;
      return join([
        'DRINK ENERGY ESTIMATE',
        '',
        'Drink strength       : ' + fx(abv, 1) + '% ABV',
        'Serve size           : ' + fx(vol, 0) + ' ml x ' + fx(qty, 2) + ' serving(s)',
        'Ethanol volume       : ' + fx(ethanolMl, 1) + ' ml',
        'Ethanol mass         : ' + fx(ethanolG, 1) + ' g',
        '',
        'Alcohol calories     : ' + fx(alcoholKcal, 0) + ' kcal  (7 kcal per gram)',
        'Sugar/carb calories  : ' + fx(carbKcal, 0) + ' kcal  (' + fx(carbs * qty, 1) + ' g carbs)',
        'TOTAL                : ' + fx(totalKcal, 0) + ' kcal',
        'Per serving          : ' + fx(perServe, 0) + ' kcal',
        '',
        'Standard drinks (US) : ' + fx(stdDrinks, 2) + '  (1 drink = 14 g ethanol)',
        'Rough walk to burn   : ' + fx(walkingMin, 0) + ' minutes',
        'Peak BAC (Widmark)   : ' + fx(peakBac, 3) + ' % if drunk within an hour',
        '',
        'Estimates only — food, timing and liver health change the real numbers.'
      ]);
    }
  });

  /* ------------------------------------------------------------------ 7 */
  add({
    id: 'b17-am-i-overweight',
    group: GH,
    cat: 'math',
    name: 'Am I Overweight',
    desc: 'Answers the overweight question with BMI, healthy range and kilos to lose.',
    fields: [
      { k: 'units', l: 'Units', t: 'select', v: 'metric', opts: [{ v: 'metric', l: 'Metric (cm / kg)' }, { v: 'imperial', l: 'Imperial (in / lb)' }] },
      { k: 'height', l: 'Height', t: 'number', v: 170 },
      { k: 'weight', l: 'Weight', t: 'number', v: 82 }
    ],
    run: (v) => {
      const metric = S(v.units, 'metric') === 'metric';
      const hRaw = Math.max(1, N(v.height, 170));
      const wRaw = Math.max(1, N(v.weight, 82));
      const m = metric ? hRaw / 100 : hRaw * 0.0254;
      const kg = metric ? wRaw : wRaw * 0.45359237;
      const bmi = kg / (m * m);
      const low = 18.5 * m * m;
      const high = 24.9 * m * m;
      const over = bmi >= 25;
      const toLose = Math.max(0, kg - high);
      const show = (x) => (metric ? fx(x, 1) + ' kg' : fx(x / 0.45359237, 1) + ' lb');
      const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal weight' : bmi < 30 ? 'Overweight' : bmi < 35 ? 'Obesity class I' : bmi < 40 ? 'Obesity class II' : 'Obesity class III';
      return join([
        'ANSWER: ' + (over ? 'YES — your BMI sits in the overweight band or above.' : 'NO — your BMI is below 25.'),
        '',
        'Height               : ' + (metric ? fx(hRaw, 1) + ' cm' : fx(hRaw, 1) + ' in'),
        'Weight               : ' + (metric ? fx(wRaw, 1) + ' kg' : fx(wRaw, 1) + ' lb'),
        'BMI                  : ' + fx(bmi, 1) + ' kg/m2',
        'Category             : ' + cat,
        '',
        'Healthy weight range : ' + show(low) + ' to ' + show(high),
        'Weight above range   : ' + show(toLose),
        'BMI points to lose   : ' + fx(Math.max(0, bmi - 24.9), 1),
        '',
        'BMI ignores muscle mass, bone width and body fat placement — use waist measurement too.',
        'Waist risk line: above 94 cm (men) or 80 cm (women) adds cardiometabolic risk.'
      ]);
    }
  });

  /* ------------------------------------------------------------------ 8 */
  add({
    id: 'b17-am-i-underweight',
    group: GH,
    cat: 'math',
    name: 'Am I Underweight',
    desc: 'Checks whether your BMI is below 18.5 and how much weight would reach it.',
    fields: [
      { k: 'units', l: 'Units', t: 'select', v: 'metric', opts: [{ v: 'metric', l: 'Metric (cm / kg)' }, { v: 'imperial', l: 'Imperial (in / lb)' }] },
      { k: 'height', l: 'Height', t: 'number', v: 175 },
      { k: 'weight', l: 'Weight', t: 'number', v: 52 },
      { k: 'intake', l: 'Current daily kcal', t: 'number', v: 1900 }
    ],
    run: (v) => {
      const metric = S(v.units, 'metric') === 'metric';
      const hRaw = Math.max(1, N(v.height, 175));
      const wRaw = Math.max(1, N(v.weight, 52));
      const m = metric ? hRaw / 100 : hRaw * 0.0254;
      const kg = metric ? wRaw : wRaw * 0.45359237;
      const bmi = kg / (m * m);
      const under = bmi < 18.5;
      const target = 18.5 * m * m;
      const gain = Math.max(0, target - kg);
      const kcal = Math.max(800, N(v.intake, 1900));
      const surplus = 350;
      const weeks = gain > 0 ? (gain * 7700) / surplus / 7 : 0;
      const show = (x) => (metric ? fx(x, 1) + ' kg' : fx(x / 0.45359237, 1) + ' lb');
      return join([
        'ANSWER: ' + (under ? 'YES — your BMI is under 18.5.' : 'NO — your BMI is 18.5 or above.'),
        '',
        'Height               : ' + (metric ? fx(hRaw, 1) + ' cm' : fx(hRaw, 1) + ' in'),
        'Weight               : ' + (metric ? fx(wRaw, 1) + ' kg' : fx(wRaw, 1) + ' lb'),
        'BMI                  : ' + fx(bmi, 1) + ' kg/m2',
        'Healthy range low    : 18.5 kg/m2  ->  ' + show(target),
        'Weight to gain       : ' + show(gain),
        '',
        'Building plan',
        '  Calories to aim for: ' + fx(kcal + surplus, 0) + ' kcal/day (+' + surplus + ' surplus)',
        '  Extra protein      : 1.6 g per kg body weight = ' + fx(kg * 1.6, 0) + ' g/day',
        '  Strength work      : 3 sessions a week so the gain is muscle, not only fat',
        '  Rough timeline     : ' + fx(weeks, 1) + ' weeks at +' + surplus + ' kcal/day',
        '',
        'Unexplained weight loss or a BMI under 17 deserves a doctor visit.'
      ]);
    }
  });

  /* ------------------------------------------------------------------ 9 */
  add({
    id: 'b17-amps-to-watts-calculator',
    group: GD,
    cat: 'physics',
    name: 'Amps To Watts Calculator',
    desc: 'Converts current and voltage to watts for DC, single-phase and three-phase loads.',
    fields: [
      { k: 'current', l: 'Current (A)', t: 'number', v: 10 },
      { k: 'voltage', l: 'Voltage (V)', t: 'number', v: 230 },
      { k: 'pf', l: 'Power factor', t: 'number', v: 0.9 },
      { k: 'system', l: 'Supply', t: 'select', v: 'ac1', opts: [{ v: 'dc', l: 'DC' }, { v: 'ac1', l: 'AC single-phase' }, { v: 'ac3', l: 'AC three-phase' }] },
      { k: 'hours', l: 'Hours per day', t: 'number', v: 6 }
    ],
    run: (v) => {
      const I = Math.max(0, N(v.current, 10));
      const V = Math.max(0, N(v.voltage, 230));
      const sys = S(v.system, 'ac1');
      const pf = sys === 'dc' ? 1 : clamp(N(v.pf, 0.9), 0, 1);
      const factor = sys === 'ac3' ? SQRT3 : 1;
      const va = V * I * factor;
      const w = va * pf;
      const hours = Math.max(0, N(v.hours, 6));
      const resistance = I > 0 ? V / I : 0;
      return join([
        'POWER CONVERSION',
        '',
        'System               : ' + (sys === 'dc' ? 'Direct current' : sys === 'ac3' ? 'Three-phase AC' : 'Single-phase AC'),
        'Voltage              : ' + fx(V, 1) + ' V',
        'Current              : ' + fx(I, 2) + ' A',
        'Power factor         : ' + fx(pf, 2),
        '',
        'Watts                : ' + fx(w, 2) + ' W',
        'Kilowatts            : ' + fx(w / 1000, 3) + ' kW',
        'Volt-amperes         : ' + fx(va, 2) + ' VA',
        'Impedance            : ' + fx(resistance, 2) + ' ohm',
        '',
        'Daily energy         : ' + fx(w * hours / 1000, 3) + ' kWh at ' + fx(hours, 1) + ' h/day',
        'Monthly energy       : ' + fx(w * hours * 30 / 1000, 2) + ' kWh',
        'Breaker at 125%      : ' + fx(I * 1.25, 1) + ' A',
        '',
        'Formula: W = V x A x PF' + (sys === 'ac3' ? ' x 1.732' : '')
      ]);
    }
  });

  /* ----------------------------------------------------------------- 10 */
  const FONT = {
    A: ['.###.', '#...#', '#####', '#...#', '#...#'],
    B: ['####.', '#...#', '####.', '#...#', '####.'],
    C: ['.####', '#....', '#....', '#....', '.####'],
    D: ['####.', '#...#', '#...#', '#...#', '####.'],
    E: ['#####', '#....', '####.', '#....', '#####'],
    F: ['#####', '#....', '####.', '#....', '#....'],
    G: ['.####', '#....', '#.###', '#...#', '.###.'],
    H: ['#...#', '#...#', '#####', '#...#', '#...#'],
    I: ['#####', '..#..', '..#..', '..#..', '#####'],
    J: ['..###', '...#.', '...#.', '#..#.', '.##..'],
    K: ['#...#', '#..#.', '###..', '#..#.', '#...#'],
    L: ['#....', '#....', '#....', '#....', '#####'],
    M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
    N: ['#...#', '##..#', '#.#.#', '#..##', '#...#'],
    O: ['.###.', '#...#', '#...#', '#...#', '.###.'],
    P: ['####.', '#...#', '####.', '#....', '#....'],
    Q: ['.###.', '#...#', '#.#.#', '.###.', '...##'],
    R: ['####.', '#...#', '####.', '#..#.', '#...#'],
    S: ['.####', '#....', '.###.', '....#', '####.'],
    T: ['#####', '..#..', '..#..', '..#..', '..#..'],
    U: ['#...#', '#...#', '#...#', '#...#', '.###.'],
    V: ['#...#', '#...#', '#...#', '.#.#.', '..#..'],
    W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
    X: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    Y: ['#...#', '.#.#.', '..#..', '..#..', '..#..'],
    Z: ['#####', '...#.', '..#..', '.#...', '#####'],
    '0': ['.###.', '#..##', '#.#.#', '##..#', '.###.'],
    '1': ['..#..', '.##..', '..#..', '..#..', '.###.'],
    '2': ['.###.', '#...#', '..##.', '.#...', '#####'],
    '3': ['####.', '....#', '.###.', '....#', '####.'],
    '4': ['#...#', '#...#', '#####', '....#', '....#'],
    '5': ['#####', '#....', '####.', '....#', '####.'],
    '6': ['.###.', '#....', '####.', '#...#', '.###.'],
    '7': ['#####', '....#', '...#.', '..#..', '.#...'],
    '8': ['.###.', '#...#', '.###.', '#...#', '.###.'],
    '9': ['.###.', '#...#', '.####', '....#', '.###.'],
    ' ': ['.....', '.....', '.....', '.....', '.....'],
    '!': ['..#..', '..#..', '..#..', '.....', '..#..'],
    '?': ['.###.', '#...#', '..##.', '.....', '..#..'],
    '-': ['.....', '.....', '#####', '.....', '.....'],
    '.': ['.....', '.....', '.....', '.....', '..#..']
  };

  add({
    id: 'b17-ascii-art-generator',
    group: GT,
    cat: 'text',
    name: 'ASCII Art Generator',
    desc: 'Renders short text as a five-row block font using any fill character.',
    fields: [
      { k: 'text', l: 'Banner text', t: 'text', v: 'HI' },
      { k: 'fill', l: 'Fill character', t: 'select', v: '#', opts: ['#', '*', '=', '+', '@'] },
      { k: 'gap', l: 'Space between letters', t: 'number', v: 1 }
    ],
    run: (v) => {
      const raw = S(v.text, 'HI').toUpperCase().slice(0, 24);
      const fill = (S(v.fill, '#') || '#').charAt(0);
      const gap = clamp(Math.trunc(N(v.gap, 1)), 0, 6);
      const rows = ['', '', '', '', ''];
      for (let i = 0; i < raw.length; i += 1) {
        const glyph = FONT[raw.charAt(i)] || FONT['?'];
        for (let r = 0; r < 5; r += 1) {
          rows[r] += glyph[r].replace(/#/g, fill).replace(/\./g, ' ') + ' '.repeat(gap);
        }
      }
      const art = rows.join('\n');
      return join([
        'BANNER',
        '',
        art,
        '',
        '---',
        'Characters : ' + raw.length,
        'Width      : ' + (rows[0] ? rows[0].length : 0) + ' columns',
        'Height     : 5 rows',
        'Paste into a monospace block; keep the line breaks intact.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 11 */
  add({
    id: 'b17-backpacking-food-weight-calculator',
    group: GH,
    cat: 'physics',
    name: 'Backpacking Food Weight Calculator',
    desc: 'Works out how many kilos of food a multi-day trek needs at a chosen calorie density.',
    fields: [
      { k: 'days', l: 'Trip length (days)', t: 'number', v: 5 },
      { k: 'kcal', l: 'Calories per day', t: 'number', v: 3000 },
      { k: 'density', l: 'Food energy density (kcal/g)', t: 'number', v: 4.0 },
      { k: 'pack', l: 'Packaging (g per day)', t: 'number', v: 25 },
      { k: 'body', l: 'Body weight (kg)', t: 'number', v: 72 }
    ],
    run: (v) => {
      const days = Math.max(1, N(v.days, 5));
      const kcal = Math.max(500, N(v.kcal, 3000));
      const density = clamp(N(v.density, 4), 1, 9);
      const pack = Math.max(0, N(v.pack, 25));
      const body = Math.max(20, N(v.body, 72));
      const foodG = (days * kcal) / density;
      const packG = days * pack;
      const totalG = foodG + packG;
      const totalKg = totalG / 1000;
      const perDayG = totalG / days;
      return join([
        'FOOD LOAD FOR THE TRAIL',
        '',
        'Trip length          : ' + fx(days, 1) + ' days',
        'Daily energy target  : ' + fx(kcal, 0) + ' kcal',
        'Energy density       : ' + fx(density, 2) + ' kcal/g',
        '',
        'Total calories       : ' + fx(days * kcal, 0) + ' kcal',
        'Food weight          : ' + fx(foodG, 0) + ' g  (' + fx(foodG / 1000, 2) + ' kg / ' + fx(foodG / 453.59237, 2) + ' lb)',
        'Packaging weight     : ' + fx(packG, 0) + ' g',
        'TOTAL PACK WEIGHT    : ' + fx(totalG, 0) + ' g  (' + fx(totalKg, 2) + ' kg / ' + fx(totalG / 453.59237, 2) + ' lb)',
        '',
        'Per day              : ' + fx(perDayG, 0) + ' g per person',
        'Share of body weight : ' + fx((totalKg / body) * 100, 1) + ' %',
        'Load per day of food : ' + fx(totalKg / days, 3) + ' kg',
        '',
        'Density guide: oats and couscous ~3.8, pasta ~3.6, nuts ~6.0, olive oil ~8.8 kcal/g.',
        'Aim for 3.5 to 4.5 kcal/g overall and keep total food under 20% of body weight.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 12 */
  add({
    id: 'b17-baseboard-trim-calculator',
    group: GH,
    cat: 'math',
    name: 'Baseboard Trim Calculator',
    desc: 'Totals baseboard run, deducts openings, adds waste and counts trim sticks.',
    fields: [
      { k: 'length', l: 'Room length (ft)', t: 'number', v: 14 },
      { k: 'width', l: 'Room width (ft)', t: 'number', v: 12 },
      { k: 'rooms', l: 'Identical rooms', t: 'number', v: 2 },
      { k: 'doors', l: 'Doors per room', t: 'number', v: 2 },
      { k: 'doorWidth', l: 'Door width (ft)', t: 'number', v: 3 },
      { k: 'windows', l: 'Windows per room', t: 'number', v: 1 },
      { k: 'windowWidth', l: 'Window width (ft)', t: 'number', v: 4 },
      { k: 'waste', l: 'Waste allowance (%)', t: 'number', v: 10 },
      { k: 'stick', l: 'Stick length', t: 'select', v: '8', opts: [{ v: '8', l: '8 ft' }, { v: '10', l: '10 ft' }, { v: '12', l: '12 ft' }, { v: '16', l: '16 ft' }] }
    ],
    run: (v) => {
      const L = Math.max(0, N(v.length, 14));
      const W = Math.max(0, N(v.width, 12));
      const rooms = Math.max(1, N(v.rooms, 2));
      const doors = Math.max(0, N(v.doors, 2));
      const dw = Math.max(0, N(v.doorWidth, 3));
      const wins = Math.max(0, N(v.windows, 1));
      const ww = Math.max(0, N(v.windowWidth, 4));
      const waste = clamp(N(v.waste, 10), 0, 50);
      const stick = N(v.stick, 8);
      const perimeter = 2 * (L + W);
      const openings = doors * dw + wins * ww;
      const netPerRoom = Math.max(0, perimeter - openings);
      const net = netPerRoom * rooms;
      const withWaste = net * (1 + waste / 100);
      const sticks = Math.ceil(withWaste / stick);
      const buyFt = sticks * stick;
      const offcut = buyFt - withWaste;
      const corners = 4 * rooms;
      const nails = Math.ceil(withWaste * 2);
      return join([
        'BASEBOARD MATERIALS',
        '',
        'Perimeter per room   : ' + fx(perimeter, 1) + ' ft',
        'Openings deducted    : ' + fx(openings, 1) + ' ft (' + fx(doors, 0) + ' doors, ' + fx(wins, 0) + ' windows)',
        'Net run per room     : ' + fx(netPerRoom, 1) + ' ft',
        'Rooms                : ' + fx(rooms, 0),
        '',
        'NET LENGTH           : ' + fx(net, 1) + ' ft',
        'With ' + fx(waste, 0) + '% waste        : ' + fx(withWaste, 1) + ' ft',
        'Sticks of ' + fx(stick, 0) + ' ft       : ' + sticks + ' pieces  (' + fx(buyFt, 0) + ' ft bought)',
        'Expected offcut      : ' + fx(offcut, 1) + ' ft',
        '',
        'Inside corners       : ' + corners,
        'Outside corners      : 0 (add any bay windows manually)',
        'Nails at 16 in pitch : about ' + nails + ' brads',
        'Caulk tube estimate  : ' + Math.max(1, Math.ceil(withWaste / 40)) + ' tube(s)',
        '',
        'Measure every wall — square rooms rarely are, and add 6 in per doorway return.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 13 */
  add({
    id: 'b17-belt-length-calculator',
    group: GD,
    cat: 'physics',
    name: 'Belt Length Calculator',
    desc: 'Open belt length from two pulley diameters and the centre distance.',
    fields: [
      { k: 'big', l: 'Large pulley diameter (mm)', t: 'number', v: 300 },
      { k: 'small', l: 'Small pulley diameter (mm)', t: 'number', v: 100 },
      { k: 'cd', l: 'Centre distance (mm)', t: 'number', v: 600 }
    ],
    run: (v) => {
      const D = Math.max(1, N(v.big, 300));
      const d = Math.max(1, N(v.small, 100));
      const C = Math.max(1, N(v.cd, 600));
      const big = Math.max(D, d);
      const small = Math.min(D, d);
      const length = 2 * C + (Math.PI * (big + small)) / 2 + ((big - small) * (big - small)) / (4 * C);
      const wrapBig = 180 + 2 * (Math.asin((big - small) / (2 * C)) * 180 / Math.PI);
      const wrapSmall = 360 - wrapBig;
      const ratio = big / small;
      return join([
        'OPEN BELT LENGTH',
        '',
        'Large pulley         : ' + fx(big, 2) + ' mm',
        'Small pulley         : ' + fx(small, 2) + ' mm',
        'Centre distance      : ' + fx(C, 1) + ' mm',
        '',
        'BELT LENGTH          : ' + fx(length, 1) + ' mm',
        '                     : ' + fx(length / 1000, 3) + ' m',
        '                     : ' + fx(length / 25.4, 2) + ' in',
        '',
        'Speed ratio          : ' + fx(ratio, 3) + ' : 1',
        'Wrap angle (large)   : ' + fx(wrapBig, 1) + ' deg',
        'Wrap angle (small)   : ' + fx(wrapSmall, 1) + ' deg',
        '',
        'Formula: L = 2C + pi(D + d)/2 + (D - d)^2 / (4C)',
        'Order the nearest stock size above this value; add 1-2% for tensioning.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 14 */
  const toBig = (s) => {
    const t = S(s).trim().replace(/^0[bB]/, '').replace(/[^01]/g, '');
    return t ? BigInt('0b' + t) : BigInt(0);
  };
  const bits = (x) => {
    const n = x < 0 ? -x : x;
    return n === BigInt(0) ? 1 : n.toString(2).length;
  };

  add({
    id: 'b17-binary-calculator',
    group: GD,
    cat: 'math',
    name: 'Binary Calculator',
    desc: 'Adds, subtracts, multiplies or divides two binary numbers, and does bit logic.',
    fields: [
      { k: 'a', l: 'First binary value', t: 'text', v: '1011' },
      { k: 'b', l: 'Second binary value', t: 'text', v: '1101' },
      { k: 'op', l: 'Operation', t: 'select', v: 'add', opts: [{ v: 'add', l: 'Add' }, { v: 'sub', l: 'Subtract' }, { v: 'mul', l: 'Multiply' }, { v: 'div', l: 'Divide' }, { v: 'and', l: 'AND' }, { v: 'or', l: 'OR' }, { v: 'xor', l: 'XOR' }] }
    ],
    run: (v) => {
      const a = toBig(v.a);
      const b = toBig(v.b);
      const op = S(v.op, 'add');
      let result = BigInt(0);
      let note = '';
      if (op === 'add') result = a + b;
      else if (op === 'sub') result = a - b;
      else if (op === 'mul') result = a * b;
      else if (op === 'div') {
        if (b === BigInt(0)) {
          result = BigInt(0);
          note = 'Division by zero — no quotient exists.';
        } else {
          result = a / b;
          note = 'Remainder: ' + (a % b).toString(2) + ' (binary) = ' + (a % b).toString(10) + ' (decimal)';
        }
      } else if (op === 'and') result = a & b;
      else if (op === 'or') result = a | b;
      else result = a ^ b;
      const neg = result < BigInt(0);
      const abs = neg ? -result : result;
      const twos = (abs + BigInt(1)).toString(2).padStart(8, '0');
      const complement = abs.toString(2).split('').map((c) => (c === '1' ? '0' : '1')).join('') + '';
      const label = { add: 'A + B', sub: 'A - B', mul: 'A x B', div: 'A / B', and: 'A AND B', or: 'A OR B', xor: 'A XOR B' }[op];
      return join([
        'BINARY ARITHMETIC',
        '',
        'A                    : ' + a.toString(2) + '  = ' + a.toString(10),
        'B                    : ' + b.toString(2) + '  = ' + b.toString(10),
        'Operation            : ' + label,
        '',
        'RESULT (binary)      : ' + (neg ? '-' : '') + abs.toString(2),
        'RESULT (decimal)     : ' + result.toString(10),
        'RESULT (hex)         : ' + (neg ? '-' : '') + abs.toString(16).toUpperCase(),
        'RESULT (octal)       : ' + (neg ? '-' : '') + abs.toString(8),
        '',
        'Bits in A            : ' + bits(a),
        'Bits in B            : ' + bits(b),
        'Bits in result       : ' + bits(result),
        neg ? '8-bit two complement : ' + twos + ' (magnitude flipped: ' + complement + ')' : 'Fits unsigned 8 bits? ' + (abs < BigInt(256) ? 'yes' : 'no'),
        note ? note : 'No remainder.'
      ].filter(Boolean));
    }
  });

  /* ----------------------------------------------------------------- 15 */
  const padBits = (s, size) => {
    const t = S(s).replace(/[^01]/g, '');
    const pad = (size - (t.length % size)) % size;
    return '0'.repeat(pad) + t;
  };
  const groupBits = (s, size, table) => {
    const padded = padBits(s, size);
    const out = [];
    for (let i = 0; i < padded.length; i += size) {
      out.push(table[parseInt(padded.slice(i, i + size), 2)]);
    }
    return out.join('');
  };

  add({
    id: 'b17-binary-to-hex-converter',
    group: GT,
    cat: 'text',
    name: 'Binary To Hex Converter',
    desc: 'Groups binary bits into nibbles and shows hex, decimal and octal values.',
    fields: [
      { k: 'bin', l: 'Binary value', t: 'text', v: '110101101111' },
      { k: 'prefix', l: 'Hex prefix', t: 'select', v: '0x', opts: [{ v: '0x', l: '0x' }, { v: '', l: 'None' }, { v: '#', l: '#' }] }
    ],
    run: (v) => {
      const raw = S(v.bin).replace(/[^01]/g, '');
      const clean = raw || '0';
      const padded = padBits(clean, 4);
      const nibbles = [];
      for (let i = 0; i < padded.length; i += 4) nibbles.push(padded.slice(i, i + 4));
      const hex = groupBits(clean, 4, '0123456789ABCDEF');
      const oct = groupBits(clean, 3, '01234567');
      const dec = BigInt('0b' + clean).toString(10);
      const prefix = S(v.prefix, '0x');
      const bytes = Math.ceil(clean.length / 8);
      return join([
        'BINARY TO HEX',
        '',
        'Input                : ' + clean,
        'Bit count            : ' + clean.length + '  (' + bytes + ' byte' + (bytes === 1 ? '' : 's') + ')',
        'Padded to nibbles    : ' + padded,
        '',
        'Nibble split         : ' + nibbles.join(' '),
        'HEX                  : ' + prefix + hex,
        'HEX (lowercase)      : ' + prefix.toLowerCase() + hex.toLowerCase(),
        'DECIMAL              : ' + dec,
        'OCTAL                : ' + oct,
        '',
        'Each hex digit covers exactly four bits, so no rounding is involved.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 16 */
  add({
    id: 'b17-binary-to-octal-converter',
    group: GT,
    cat: 'text',
    name: 'Binary To Octal Converter',
    desc: 'Converts binary to octal by three-bit groups, with decimal and hex cross-checks.',
    fields: [
      { k: 'bin', l: 'Binary value', t: 'text', v: '10111010101' },
      { k: 'sep', l: 'Group separator', t: 'select', v: ' ', opts: [{ v: ' ', l: 'Space' }, { v: '', l: 'None' }, { v: ':', l: 'Colon' }] }
    ],
    run: (v) => {
      const clean = S(v.bin).replace(/[^01]/g, '') || '0';
      const padded = padBits(clean, 3);
      const tri = [];
      for (let i = 0; i < padded.length; i += 3) tri.push(padded.slice(i, i + 3));
      const oct = groupBits(clean, 3, '01234567');
      const sep = S(v.sep, ' ');
      const pretty = oct.split('').join(sep);
      return join([
        'BINARY TO OCTAL',
        '',
        'Input                : ' + clean,
        'Bit count            : ' + clean.length,
        'Padded to triples    : ' + padded,
        '',
        'Triple groups        : ' + tri.join(' '),
        'OCTAL                : ' + oct,
        'Grouped display      : ' + pretty,
        'DECIMAL              : ' + BigInt('0b' + clean).toString(10),
        'HEX                  : ' + BigInt('0b' + clean).toString(16).toUpperCase(),
        '',
        'Octal is base 8, so every three bits become one octal digit from the right.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 17 */
  add({
    id: 'b17-biological-age-calculator',
    group: GH,
    cat: 'math',
    name: 'Biological Age Calculator',
    desc: 'Adjusts calendar age using resting heart rate, sleep, exercise, smoking and BMI.',
    fields: [
      { k: 'age', l: 'Calendar age (years)', t: 'number', v: 35 },
      { k: 'rhr', l: 'Resting heart rate (bpm)', t: 'number', v: 68 },
      { k: 'exercise', l: 'Exercise (hours per week)', t: 'number', v: 3 },
      { k: 'sleep', l: 'Sleep (hours per night)', t: 'number', v: 7 },
      { k: 'smoke', l: 'Smoker', t: 'select', v: 'no', opts: [{ v: 'no', l: 'No' }, { v: 'yes', l: 'Yes' }] },
      { k: 'bmi', l: 'BMI', t: 'number', v: 24 }
    ],
    run: (v) => {
      const age = Math.max(1, N(v.age, 35));
      const rhr = clamp(N(v.rhr, 68), 30, 150);
      const exercise = clamp(N(v.exercise, 3), 0, 40);
      const sleep = clamp(N(v.sleep, 7), 0, 16);
      const bmi = clamp(N(v.bmi, 24), 10, 60);
      const smoking = S(v.smoke, 'no') === 'yes';
      const dRhr = (rhr - 65) * 0.12;
      const dSleep = (7 - sleep) * 0.9;
      const dBmi = bmi > 25 ? (bmi - 25) * 0.34 : bmi < 18.5 ? (18.5 - bmi) * 0.45 : 0;
      const dEx = -Math.min(3.5, exercise * 0.35);
      const dSmoke = smoking ? 3.5 : -0.4;
      const delta = dRhr + dSleep + dBmi + dEx + dSmoke;
      const bio = age + delta;
      return join([
        'ESTIMATED BIOLOGICAL AGE',
        '',
        'Calendar age         : ' + fx(age, 1) + ' years',
        'BIOLOGICAL AGE       : ' + fx(bio, 1) + ' years',
        'Difference           : ' + (delta >= 0 ? '+' : '') + fx(delta, 1) + ' years',
        '',
        'Contribution breakdown',
        '  Resting heart rate : ' + (dRhr >= 0 ? '+' : '') + fx(dRhr, 2) + '  (' + fx(rhr, 0) + ' bpm)',
        '  Sleep              : ' + (dSleep >= 0 ? '+' : '') + fx(dSleep, 2) + '  (' + fx(sleep, 1) + ' h)',
        '  Body mass index    : ' + (dBmi >= 0 ? '+' : '') + fx(dBmi, 2) + '  (BMI ' + fx(bmi, 1) + ')',
        '  Exercise volume    : ' + (dEx >= 0 ? '+' : '') + fx(dEx, 2) + '  (' + fx(exercise, 1) + ' h/week)',
        '  Smoking            : ' + (dSmoke >= 0 ? '+' : '') + fx(dSmoke, 2),
        '',
        delta <= -2 ? 'Verdict: your habits read younger than your birth date.' : delta >= 2 ? 'Verdict: your habits read older than your birth date.' : 'Verdict: close to your calendar age — small tweaks move this fastest.',
        '',
        'This is a habit-weighted index for motivation, not a clinical measurement.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 18 */
  add({
    id: 'b17-blood-pressure-interpreter',
    group: GH,
    cat: 'physics',
    name: 'Blood Pressure Interpreter',
    desc: 'Maps a systolic and diastolic reading to the AHA category, pulse pressure and MAP.',
    fields: [
      { k: 'sys', l: 'Systolic (mmHg)', t: 'number', v: 128 },
      { k: 'dia', l: 'Diastolic (mmHg)', t: 'number', v: 82 },
      { k: 'pulse', l: 'Pulse (bpm)', t: 'number', v: 72 }
    ],
    run: (v) => {
      const sys = clamp(N(v.sys, 128), 50, 300);
      const dia = clamp(N(v.dia, 82), 20, 200);
      const pulse = clamp(N(v.pulse, 72), 25, 220);
      let cat;
      if (sys > 180 || dia > 120) cat = 'Hypertensive crisis — seek care now';
      else if (sys >= 140 || dia >= 90) cat = 'Stage 2 hypertension';
      else if (sys >= 130 || dia >= 80) cat = 'Stage 1 hypertension';
      else if (sys >= 120) cat = 'Elevated';
      else cat = 'Normal';
      const pp = sys - dia;
      const map = dia + pp / 3;
      const ratePressure = sys * pulse;
      return join([
        'READING: ' + fx(sys, 0) + '/' + fx(dia, 0) + ' mmHg, pulse ' + fx(pulse, 0) + ' bpm',
        '',
        'CATEGORY             : ' + cat,
        'Pulse pressure       : ' + fx(pp, 0) + ' mmHg  (normal 30-50)',
        'Mean arterial press. : ' + fx(map, 1) + ' mmHg  (needs 65+ for organs)',
        'Rate-pressure product: ' + fx(ratePressure, 0) + ' (cardiac workload index)',
        '',
        'AHA scale (adults)',
        '  Normal      : under 120 and under 80',
        '  Elevated    : 120-129 and under 80',
        '  Stage 1     : 130-139 or 80-89',
        '  Stage 2     : 140+ or 90+',
        '  Crisis      : above 180 or above 120',
        '',
        pp > 60 ? 'Wide pulse pressure — worth mentioning to a clinician.' : pp < 25 ? 'Narrow pulse pressure — recheck with a correct cuff size.' : 'Pulse pressure sits in the usual band.',
        'One reading is not a diagnosis; average several relaxed seated readings.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 19 */
  add({
    id: 'b17-bmi-calculator',
    group: GH,
    cat: 'math',
    name: 'BMI Calculator',
    desc: 'Body mass index with category, healthy weight range, BMI prime and ponderal index.',
    fields: [
      { k: 'units', l: 'Units', t: 'select', v: 'metric', opts: [{ v: 'metric', l: 'Metric (cm / kg)' }, { v: 'imperial', l: 'Imperial (in / lb)' }] },
      { k: 'height', l: 'Height', t: 'number', v: 175 },
      { k: 'weight', l: 'Weight', t: 'number', v: 75 }
    ],
    run: (v) => {
      const metric = S(v.units, 'metric') === 'metric';
      const hRaw = Math.max(1, N(v.height, 175));
      const wRaw = Math.max(1, N(v.weight, 75));
      const m = metric ? hRaw / 100 : hRaw * 0.0254;
      const kg = metric ? wRaw : wRaw * 0.45359237;
      const bmi = kg / (m * m);
      const prime = bmi / 25;
      const ponderal = kg / (m * m * m);
      const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
      const low = 18.5 * m * m;
      const high = 24.9 * m * m;
      const show = (x) => (metric ? fx(x, 1) + ' kg' : fx(x / 0.45359237, 1) + ' lb');
      return join([
        'BODY MASS INDEX',
        '',
        'Height               : ' + (metric ? fx(hRaw, 1) + ' cm' : fx(hRaw, 1) + ' in'),
        'Weight               : ' + (metric ? fx(wRaw, 1) + ' kg' : fx(wRaw, 1) + ' lb'),
        '',
        'BMI                  : ' + fx(bmi, 1) + ' kg/m2',
        'Category             : ' + cat,
        'BMI prime            : ' + fx(prime, 2) + '  (1.00 = top of normal)',
        'Ponderal index       : ' + fx(ponderal, 1) + ' kg/m3',
        '',
        'Healthy weight band  : ' + show(low) + ' to ' + show(high),
        'Distance to band     : ' + show(Math.max(0, kg - high) || Math.max(0, low - kg)),
        '',
        'Adult cut-offs: 18.5 / 25 / 30. Asian populations often use 23 and 27.5 instead.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 20 */
  add({
    id: 'b17-bmr-calculator',
    group: GH,
    cat: 'physics',
    name: 'BMR Calculator',
    desc: 'Basal metabolic rate by Mifflin, Harris-Benedict or Katch-McArdle, plus daily burn.',
    fields: [
      { k: 'sex', l: 'Sex', t: 'select', v: 'male', opts: [{ v: 'male', l: 'Male' }, { v: 'female', l: 'Female' }] },
      { k: 'age', l: 'Age (years)', t: 'number', v: 30 },
      { k: 'weight', l: 'Weight (kg)', t: 'number', v: 75 },
      { k: 'height', l: 'Height (cm)', t: 'number', v: 175 },
      { k: 'bodyfat', l: 'Body fat (%)', t: 'number', v: 18 },
      { k: 'formula', l: 'Formula', t: 'select', v: 'mifflin', opts: [{ v: 'mifflin', l: 'Mifflin-St Jeor' }, { v: 'harris', l: 'Harris-Benedict' }, { v: 'katch', l: 'Katch-McArdle' }] },
      { k: 'activity', l: 'Activity level', t: 'select', v: '1.55', opts: [{ v: '1.2', l: 'Sedentary' }, { v: '1.375', l: 'Light (1-3 days)' }, { v: '1.55', l: 'Moderate (3-5 days)' }, { v: '1.725', l: 'Very active (6-7 days)' }, { v: '1.9', l: 'Athlete' }] }
    ],
    run: (v) => {
      const male = S(v.sex, 'male') === 'male';
      const age = Math.max(10, N(v.age, 30));
      const w = Math.max(20, N(v.weight, 75));
      const h = Math.max(90, N(v.height, 175));
      const bf = clamp(N(v.bodyfat, 18), 3, 60);
      const mult = clamp(N(v.activity, 1.55), 1.1, 2.2);
      const formula = S(v.formula, 'mifflin');
      const mifflin = 10 * w + 6.25 * h - 5 * age + (male ? 5 : -161);
      const harris = male ? 88.362 + 13.397 * w + 4.799 * h - 5.677 * age : 447.593 + 9.247 * w + 3.098 * h - 4.33 * age;
      const lbm = w * (1 - bf / 100);
      const katch = 370 + 21.6 * lbm;
      const bmr = formula === 'harris' ? harris : formula === 'katch' ? katch : mifflin;
      const tdee = bmr * mult;
      return join([
        'BASAL METABOLIC RATE',
        '',
        'Formula used         : ' + (formula === 'harris' ? 'Harris-Benedict (revised)' : formula === 'katch' ? 'Katch-McArdle (lean mass)' : 'Mifflin-St Jeor'),
        'Lean body mass       : ' + fx(lbm, 1) + ' kg',
        'Activity multiplier  : ' + fx(mult, 3),
        '',
        'BMR                  : ' + fx(bmr, 0) + ' kcal/day',
        'TDEE                 : ' + fx(tdee, 0) + ' kcal/day',
        '',
        'Cross-check',
        '  Mifflin-St Jeor    : ' + fx(mifflin, 0) + ' kcal',
        '  Harris-Benedict    : ' + fx(harris, 0) + ' kcal',
        '  Katch-McArdle      : ' + fx(katch, 0) + ' kcal',
        '',
        'Targets from TDEE',
        '  Fat loss (-20%)    : ' + fx(tdee * 0.8, 0) + ' kcal  (~' + fx((tdee * 0.2) * 7 / 7700, 2) + ' kg/week)',
        '  Maintain           : ' + fx(tdee, 0) + ' kcal',
        '  Lean gain (+10%)   : ' + fx(tdee * 1.1, 0) + ' kcal',
        '  Protein target     : ' + fx(w * 1.6, 0) + ' g/day',
        '',
        'BMR covers only resting processes; never eat below it for long stretches.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 21 */
  add({
    id: 'b17-bolt-torque-calculator',
    group: GD,
    cat: 'physics',
    name: 'Bolt Torque Calculator',
    desc: 'Wrench torque for a metric bolt from tensile area, proof strength and friction factor.',
    fields: [
      { k: 'size', l: 'Bolt size', t: 'select', v: 'M10', opts: ['M6', 'M8', 'M10', 'M12', 'M16', 'M20', 'M24'] },
      { k: 'grade', l: 'Property class', t: 'select', v: '8.8', opts: [{ v: '4.6', l: '4.6' }, { v: '8.8', l: '8.8' }, { v: '10.9', l: '10.9' }, { v: '12.9', l: '12.9' }, { v: 'A2-70', l: 'A2-70 stainless' }] },
      { k: 'pitch', l: 'Thread pitch (mm)', t: 'number', v: 1.5 },
      { k: 'k', l: 'Friction factor K', t: 'number', v: 0.2 }
    ],
    run: (v) => {
      const table = { M6: 6, M8: 8, M10: 10, M12: 12, M16: 16, M20: 20, M24: 24 };
      const d = table[S(v.size, 'M10')] || 10;
      const defaultPitch = { M6: 1, M8: 1.25, M10: 1.5, M12: 1.75, M16: 2, M20: 2.5, M24: 3 };
      const p = clamp(N(v.pitch, defaultPitch[S(v.size, 'M10')] || 1.5), 0.5, 4);
      const proof = { '4.6': 240, '8.8': 640, '10.9': 940, '12.9': 1100, 'A2-70': 450 }[S(v.grade, '8.8')] || 640;
      const K = clamp(N(v.k, 0.2), 0.08, 0.4);
      const at = (Math.PI / 4) * Math.pow(d - 0.9382 * p, 2);
      const preload = 0.75 * proof * at;
      const torque = (K * preload * (d / 1000));
      const torqueFtLb = torque * 0.7375621;
      const stress = preload / at;
      return join([
        'BOLT TIGHTENING TORQUE',
        '',
        'Bolt                 : ' + S(v.size, 'M10') + ' x ' + fx(p, 2) + ' mm pitch',
        'Property class       : ' + S(v.grade, '8.8') + '  (proof ' + proof + ' MPa)',
        'Tensile stress area  : ' + fx(at, 2) + ' mm2',
        'Friction factor K    : ' + fx(K, 2),
        '',
        'Target preload (75%) : ' + fx(preload, 0) + ' N  (' + fx(preload / 1000, 2) + ' kN)',
        'Preload stress       : ' + fx(stress, 0) + ' MPa',
        '',
        'TORQUE               : ' + fx(torque, 1) + ' Nm',
        '                     : ' + fx(torqueFtLb, 1) + ' ft-lb',
        '                     : ' + fx(torque * 8.8507458, 1) + ' in-lb',
        '',
        'Formula: T = K x d x F,  At = pi/4 (d - 0.9382 p)^2',
        'Lubricated threads lower K to about 0.16, dry zinc plate sits near 0.20-0.22.',
        'Torque is an indirect preload measure — for critical joints use a calibrated wrench.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 22 */
  add({
    id: 'b17-book-value-per-share-calculator',
    group: GD,
    cat: 'math',
    name: 'Book Value Per Share Calculator',
    desc: 'Equity minus preference capital split across shares, with price-to-book comparison.',
    fields: [
      { k: 'equity', l: 'Total shareholders equity', t: 'number', v: 5000000 },
      { k: 'preferred', l: 'Preference share capital', t: 'number', v: 500000 },
      { k: 'shares', l: 'Ordinary shares outstanding', t: 'number', v: 1200000 },
      { k: 'price', l: 'Market price per share', t: 'number', v: 6.5 }
    ],
    run: (v) => {
      const equity = N(v.equity, 5000000);
      const pref = Math.max(0, N(v.preferred, 500000));
      const shares = Math.max(1, N(v.shares, 1200000));
      const price = Math.max(0, N(v.price, 6.5));
      const common = equity - pref;
      const bvps = common / shares;
      const pb = bvps > 0 ? price / bvps : 0;
      const premium = price - bvps;
      return join([
        'BOOK VALUE PER SHARE',
        '',
        'Total equity         : ' + money(equity),
        'Less preference      : ' + money(pref),
        'Common equity        : ' + money(common),
        'Shares outstanding   : ' + fx(shares, 0),
        '',
        'BVPS                 : ' + money(bvps) + ' per share',
        'Market price         : ' + money(price),
        'Price to book        : ' + fx(pb, 2) + 'x',
        'Premium / discount   : ' + money(premium) + ' (' + fx(bvps > 0 ? (premium / bvps) * 100 : 0, 1) + '%)',
        '',
        'Market cap implied   : ' + money(price * shares),
        'Book value of firm   : ' + money(common),
        '',
        pb > 3 ? 'A P/B this high means the market is paying for intangibles or future returns.' : pb < 1 ? 'Below book value can signal value or doubt about asset quality.' : 'P/B near the middle of the usual range.',
        'Book value uses historical cost, so asset-heavy firms compare best.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 23 */
  add({
    id: 'b17-boxing-punch-power-calculator',
    group: GH,
    cat: 'physics',
    name: 'Boxing Punch Power Calculator',
    desc: 'Impact force, energy and pressure of a punch from arm mass, speed and contact time.',
    fields: [
      { k: 'mass', l: 'Effective striking mass (kg)', t: 'number', v: 4 },
      { k: 'speed', l: 'Fist speed (m/s)', t: 'number', v: 9 },
      { k: 'time', l: 'Contact time (ms)', t: 'number', v: 8 },
      { k: 'area', l: 'Contact area (cm2)', t: 'number', v: 45 }
    ],
    run: (v) => {
      const m = clamp(N(v.mass, 4), 0.5, 15);
      const u = clamp(N(v.speed, 9), 0.5, 40);
      const t = clamp(N(v.time, 8), 1, 100) / 1000;
      const area = clamp(N(v.area, 45), 1, 300);
      const force = (m * u) / t;
      const accel = u / t;
      const energy = 0.5 * m * u * u;
      const momentum = m * u;
      const pressure = (force / (area / 10000)) / 1000;
      const gForce = force / (m * 9.80665);
      return join([
        'PUNCH IMPACT ESTIMATE',
        '',
        'Striking mass        : ' + fx(m, 2) + ' kg',
        'Fist speed           : ' + fx(u, 2) + ' m/s  (' + fx(u * 3.6, 1) + ' km/h)',
        'Contact time         : ' + fx(t * 1000, 1) + ' ms',
        'Contact area         : ' + fx(area, 0) + ' cm2',
        '',
        'Impact force         : ' + fx(force, 0) + ' N',
        '                     : ' + fx(force / 1000, 2) + ' kN',
        '                     : ' + fx(force * 0.2248089, 0) + ' lbf',
        'Peak deceleration    : ' + fx(accel, 0) + ' m/s2  (' + fx(gForce, 0) + ' g on the fist)',
        '',
        'Kinetic energy       : ' + fx(energy, 1) + ' J',
        'Momentum             : ' + fx(momentum, 1) + ' kg m/s',
        'Contact pressure     : ' + fx(pressure, 1) + ' kPa  (' + fx(pressure / 6.894757, 1) + ' psi)',
        '',
        'Force = m x v / t. Shorter contact time raises force without raising speed.',
        'Numbers are Newtonian estimates; gloves spread load and cut peak pressure.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 24 */
  add({
    id: 'b17-breastfeeding-calorie-calculator',
    group: GH,
    cat: 'physics',
    name: 'Breastfeeding Calorie Calculator',
    desc: 'Daily energy needs for a nursing mother from BMR, activity and milk production.',
    fields: [
      { k: 'age', l: 'Age (years)', t: 'number', v: 30 },
      { k: 'weight', l: 'Weight (kg)', t: 'number', v: 70 },
      { k: 'height', l: 'Height (cm)', t: 'number', v: 165 },
      { k: 'activity', l: 'Activity level', t: 'select', v: '1.375', opts: [{ v: '1.2', l: 'Sedentary' }, { v: '1.375', l: 'Lightly active' }, { v: '1.55', l: 'Moderately active' }, { v: '1.725', l: 'Very active' }] },
      { k: 'mode', l: 'Feeding pattern', t: 'select', v: 'exclusive', opts: [{ v: 'exclusive', l: 'Exclusive breastfeeding' }, { v: 'mostly', l: 'Mostly breast milk' }, { v: 'partial', l: 'Mixed feeding' }] },
      { k: 'months', l: 'Baby age (months)', t: 'number', v: 3 }
    ],
    run: (v) => {
      const age = Math.max(14, N(v.age, 30));
      const w = Math.max(35, N(v.weight, 70));
      const h = Math.max(130, N(v.height, 165));
      const mult = clamp(N(v.activity, 1.375), 1.1, 2.0);
      const months = clamp(N(v.months, 3), 0, 24);
      const mode = S(v.mode, 'exclusive');
      const bmr = 10 * w + 6.25 * h - 5 * age - 161;
      const base = bmr * mult;
      const stage = months <= 6 ? 500 : months <= 12 ? 400 : 300;
      const milk = mode === 'exclusive' ? stage : mode === 'mostly' ? stage * 0.8 : stage * 0.5;
      const total = base + milk;
      return join([
        'NURSING ENERGY NEEDS',
        '',
        'Mifflin BMR          : ' + fx(bmr, 0) + ' kcal',
        'Activity multiplier  : ' + fx(mult, 3),
        'Maintenance burn     : ' + fx(base, 0) + ' kcal',
        'Milk production add  : +' + fx(milk, 0) + ' kcal  (' + mode + ', baby ' + fx(months, 0) + ' months)',
        '',
        'DAILY TARGET         : ' + fx(total, 0) + ' kcal',
        'Comfortable range    : ' + fx(total - 200, 0) + ' to ' + fx(total + 200, 0) + ' kcal',
        '',
        'Protein              : ' + fx(w * 1.5, 0) + ' g/day',
        'Fluids               : about ' + fx(w * 0.035 + 0.7, 1) + ' litres/day',
        'Iodine and vitamin D are the usual gaps — ask your clinician about supplements.',
        '',
        'Milk output, not the calendar, sets real demand. Drop 300-500 kcal only if weight loss stalls for weeks.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 25 */
  add({
    id: 'b17-business-days-calculator',
    group: GD,
    cat: 'math',
    name: 'Business Days Calculator',
    desc: 'Counts working days between two dates while excluding weekends and listed holidays.',
    fields: [
      { k: 'start', l: 'Start date (YYYY-MM-DD)', t: 'text', v: '2027-01-01' },
      { k: 'end', l: 'End date (YYYY-MM-DD)', t: 'text', v: '2027-03-31' },
      { k: 'holidays', l: 'Holidays (YYYY-MM-DD)', t: 'textarea', v: '2027-01-26\n2027-03-11' }
    ],
    run: (v) => {
      const a = parseDate(v.start) || new Date();
      const b = parseDate(v.end) || new Date();
      const from = a <= b ? a : b;
      const to = a <= b ? b : a;
      const hol = new Set(S(v.holidays).split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
        const d = parseDate(s);
        return d ? iso(d) : '';
      }).filter(Boolean));
      let total = 0;
      let weekdays = 0;
      let weekends = 0;
      let holidayHits = 0;
      const hitList = [];
      let cursor = new Date(from.getTime());
      let guard = 0;
      while (cursor <= to && guard < 40000) {
        guard += 1;
        total += 1;
        if (isWeekend(cursor)) weekends += 1;
        else {
          weekdays += 1;
          if (hol.has(iso(cursor))) { holidayHits += 1; hitList.push(iso(cursor)); }
        }
        cursor = new Date(cursor.getTime() + DAY);
      }
      const business = weekdays - holidayHits;
      return join([
        'WORKING DAY COUNT',
        '',
        'From                 : ' + fmtDate(from) + ' (' + iso(from) + ')',
        'To                   : ' + fmtDate(to) + ' (' + iso(to) + ')',
        'Both dates counted   : yes',
        '',
        'Calendar days        : ' + total,
        'Weekend days         : ' + weekends,
        'Weekdays             : ' + weekdays,
        'Holidays on weekdays : ' + holidayHits,
        'BUSINESS DAYS        : ' + business,
        '',
        hitList.length ? 'Holidays deducted: ' + hitList.join(', ') : 'No listed holiday fell on a weekday.',
        'Working weeks        : ' + fx(business / 5, 2) + '  (5-day week)',
        'Working hours at 8 h : ' + fx(business * 8, 0)
      ]);
    }
  });

  /* ----------------------------------------------------------------- 26 */
  add({
    id: 'b17-calorie-burned-calculator',
    group: GH,
    cat: 'physics',
    name: 'Calorie Burned Calculator',
    desc: 'MET-based calorie burn for an activity, your weight and the session length.',
    fields: [
      { k: 'activity', l: 'Activity', t: 'select', v: 'running', opts: [{ v: 'walking', l: 'Walking 5 km/h' }, { v: 'running', l: 'Running 10 km/h' }, { v: 'cycling', l: 'Cycling moderate' }, { v: 'swimming', l: 'Swimming laps' }, { v: 'yoga', l: 'Yoga' }, { v: 'weights', l: 'Weight training' }, { v: 'hiking', l: 'Hiking' }, { v: 'rowing', l: 'Rowing machine' }, { v: 'dancing', l: 'Dancing' }, { v: 'gardening', l: 'Gardening' }] },
      { k: 'weight', l: 'Body weight (kg)', t: 'number', v: 70 },
      { k: 'minutes', l: 'Duration (minutes)', t: 'number', v: 45 }
    ],
    run: (v) => {
      const MET = { walking: 3.5, running: 9.8, cycling: 7.5, swimming: 6.0, yoga: 2.5, weights: 5.0, hiking: 6.0, rowing: 7.0, dancing: 5.5, gardening: 3.8 };
      const names = { walking: 'Walking 5 km/h', running: 'Running 10 km/h', cycling: 'Cycling moderate', swimming: 'Swimming laps', yoga: 'Yoga', weights: 'Weight training', hiking: 'Hiking', rowing: 'Rowing machine', dancing: 'Dancing', gardening: 'Gardening' };
      const key = S(v.activity, 'running');
      const met = MET[key] || 9.8;
      const kg = clamp(N(v.weight, 70), 25, 250);
      const min = clamp(N(v.minutes, 45), 1, 600);
      const kcal = met * 3.5 * kg / 200 * min;
      const perMin = kcal / min;
      return join([
        'CALORIE BURN',
        '',
        'Activity             : ' + (names[key] || key),
        'MET value            : ' + fx(met, 1),
        'Body weight          : ' + fx(kg, 1) + ' kg',
        'Duration             : ' + fx(min, 0) + ' minutes',
        '',
        'ENERGY BURNED        : ' + fx(kcal, 0) + ' kcal',
        'Per minute           : ' + fx(perMin, 1) + ' kcal',
        'Per hour             : ' + fx(perMin * 60, 0) + ' kcal',
        'Weekly at 3 sessions : ' + fx(kcal * 3, 0) + ' kcal',
        '',
        'Fat equivalent       : ' + fx(kcal / 7700, 3) + ' kg  (7,700 kcal per kg)',
        'Share of a 2,000 kcal day: ' + fx(kcal / 2000 * 100, 1) + ' %',
        '',
        'Formula: kcal = MET x 3.5 x kg / 200 x minutes',
        'MET tables are averages; fitness, terrain and intensity shift the real burn.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 27 */
  add({
    id: 'b17-calorie-deficit-calculator',
    group: GH,
    cat: 'math',
    name: 'Calorie Deficit Calculator',
    desc: 'Daily deficit and intake needed to reach a goal weight by a target week.',
    fields: [
      { k: 'sex', l: 'Sex', t: 'select', v: 'female', opts: [{ v: 'male', l: 'Male' }, { v: 'female', l: 'Female' }] },
      { k: 'age', l: 'Age (years)', t: 'number', v: 32 },
      { k: 'height', l: 'Height (cm)', t: 'number', v: 165 },
      { k: 'weight', l: 'Current weight (kg)', t: 'number', v: 80 },
      { k: 'goal', l: 'Goal weight (kg)', t: 'number', v: 72 },
      { k: 'weeks', l: 'Weeks to goal', t: 'number', v: 12 },
      { k: 'activity', l: 'Activity level', t: 'select', v: '1.375', opts: [{ v: '1.2', l: 'Sedentary' }, { v: '1.375', l: 'Light' }, { v: '1.55', l: 'Moderate' }, { v: '1.725', l: 'Very active' }] }
    ],
    run: (v) => {
      const male = S(v.sex, 'male') === 'male';
      const age = Math.max(14, N(v.age, 32));
      const h = Math.max(120, N(v.height, 165));
      const w = Math.max(30, N(v.weight, 80));
      const goal = Math.max(20, N(v.goal, 72));
      const weeks = Math.max(1, N(v.weeks, 12));
      const mult = clamp(N(v.activity, 1.375), 1.1, 2.0);
      const bmr = 10 * w + 6.25 * h - 5 * age + (male ? 5 : -161);
      const tdee = bmr * mult;
      const drop = w - goal;
      const kcalPerDay = (drop * 7700) / (weeks * 7);
      const target = tdee - kcalPerDay;
      const floor = male ? 1500 : 1200;
      const weekly = drop / weeks;
      const percentLoss = drop / w * 100;
      return join([
        'DEFICIT PLAN',
        '',
        'BMR                  : ' + fx(bmr, 0) + ' kcal',
        'Maintenance (TDEE)   : ' + fx(tdee, 0) + ' kcal',
        '',
        'Weight to lose       : ' + fx(drop, 1) + ' kg  (' + fx(percentLoss, 1) + '% of body weight)',
        'Timeframe            : ' + fx(weeks, 0) + ' weeks',
        'Required loss rate   : ' + fx(weekly, 2) + ' kg per week',
        '',
        'DAILY DEFICIT        : ' + fx(kcalPerDay, 0) + ' kcal',
        'DAILY INTAKE TARGET  : ' + fx(target, 0) + ' kcal',
        '',
        target < floor ? 'Too aggressive: the target is below the ' + floor + ' kcal safety floor. Stretch the timeline.' : 'The target sits above the safety floor of ' + floor + ' kcal.',
        weekly > 1 ? 'Losing more than 1 kg a week usually costs muscle — slow it down.' : 'A sensible pace for keeping muscle mass.',
        '',
        'Recheck every 2-3 weeks: as weight falls, TDEE falls with it.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 28 */
  add({
    id: 'b17-cat-calorie-calculator',
    group: GH,
    cat: 'physics',
    name: 'Cat Calorie Calculator',
    desc: 'Resting and maintenance calories for a cat from weight, life stage and lifestyle.',
    fields: [
      { k: 'units', l: 'Units', t: 'select', v: 'kg', opts: [{ v: 'kg', l: 'Kilograms' }, { v: 'lb', l: 'Pounds' }] },
      { k: 'weight', l: 'Cat weight', t: 'number', v: 4.5 },
      { k: 'stage', l: 'Life stage', t: 'select', v: 'adult', opts: [{ v: 'kitten', l: 'Kitten under 4 months' }, { v: 'junior', l: 'Kitten 4-12 months' }, { v: 'adult', l: 'Adult' }, { v: 'senior', l: 'Senior 11+' }, { v: 'diet', l: 'Weight loss plan' }] },
      { k: 'neutered', l: 'Neutered', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }] },
      { k: 'lifestyle', l: 'Lifestyle', t: 'select', v: 'indoor', opts: [{ v: 'indoor', l: 'Indoor' }, { v: 'outdoor', l: 'Outdoor / active' }] }
    ],
    run: (v) => {
      const isLb = S(v.units, 'kg') === 'lb';
      const raw = Math.max(0.3, N(v.weight, 4.5));
      const kg = isLb ? raw * 0.45359237 : raw;
      const rer = 70 * Math.pow(kg, 0.75);
      const stage = S(v.stage, 'adult');
      const neutered = S(v.neutered, 'yes') === 'yes';
      const outdoor = S(v.lifestyle, 'indoor') === 'outdoor';
      let factor = 1.2;
      if (stage === 'kitten') factor = 2.5;
      else if (stage === 'junior') factor = 2.0;
      else if (stage === 'senior') factor = 1.1;
      else if (stage === 'diet') factor = 0.8;
      else factor = neutered ? 1.2 : 1.4;
      if (outdoor && stage === 'adult') factor += 0.1;
      const mer = rer * factor;
      return join([
        'FELINE ENERGY NEEDS',
        '',
        'Weight               : ' + fx(kg, 2) + ' kg  (' + fx(kg / 0.45359237, 2) + ' lb)',
        'Life stage           : ' + stage,
        'Neutered             : ' + (neutered ? 'yes' : 'no'),
        'Lifestyle            : ' + (outdoor ? 'outdoor / active' : 'indoor'),
        '',
        'Resting energy (RER) : ' + fx(rer, 0) + ' kcal/day',
        'Life-stage factor    : ' + fx(factor, 2),
        'MAINTENANCE (MER)    : ' + fx(mer, 0) + ' kcal/day',
        '',
        'Meals per day        : ' + (stage === 'kitten' ? 4 : 2),
        'Per meal             : ' + fx(mer / (stage === 'kitten' ? 4 : 2), 0) + ' kcal',
        'Treats ceiling (10%) : ' + fx(mer * 0.1, 0) + ' kcal',
        'Dry food equivalent  : ' + fx(mer / 3.8, 0) + ' g at 3.8 kcal/g',
        '',
        'RER = 70 x kg^0.75. Weigh food with a scale — free feeding hides the surplus.',
        'Ask a vet before starting any weight-loss plan; sudden fasting harms cats.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 29 */
  add({
    id: 'b17-celsius-to-fahrenheit-converter',
    group: GT,
    cat: 'physics',
    name: 'Celsius To Fahrenheit Converter',
    desc: 'Converts a temperature between Celsius, Fahrenheit and Kelvin in one pass.',
    fields: [
      { k: 'value', l: 'Temperature', t: 'number', v: 100 },
      { k: 'from', l: 'Input scale', t: 'select', v: 'c', opts: [{ v: 'c', l: 'Celsius' }, { v: 'f', l: 'Fahrenheit' }, { v: 'k', l: 'Kelvin' }] }
    ],
    run: (v) => {
      const x = N(v.value, 100);
      const from = S(v.from, 'c');
      const c = from === 'f' ? (x - 32) * 5 / 9 : from === 'k' ? x - 273.15 : x;
      const f = c * 9 / 5 + 32;
      const k = c + 273.15;
      const feel = c <= 0 ? 'Freezing' : c < 10 ? 'Cold' : c < 18 ? 'Cool' : c < 26 ? 'Comfortable' : c < 32 ? 'Warm' : c < 40 ? 'Hot' : 'Extreme heat';
      return join([
        'TEMPERATURE CONVERSION',
        '',
        'Celsius              : ' + fx(c, 2) + ' C',
        'Fahrenheit           : ' + fx(f, 2) + ' F',
        'Kelvin               : ' + fx(k, 2) + ' K',
        'Rankine              : ' + fx(f + 459.67, 2) + ' R',
        '',
        'Feels like band      : ' + feel,
        'Above freezing?      : ' + (c > 0 ? 'yes' : 'no'),
        'Difference from body : ' + fx(Math.abs(37 - c), 1) + ' C from 37 C',
        '',
        'Formulas: F = C x 9/5 + 32, K = C + 273.15',
        '-40 C is exactly -40 F.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 30 */
  add({
    id: 'b17-character-counter',
    group: GT,
    cat: 'text',
    name: 'Character Counter',
    desc: 'Characters, words, sentences, paragraphs plus reading and speaking time.',
    fields: [
      { k: 'text', l: 'Text', t: 'textarea', v: 'SplitCraft Studio builds small browser tools.\nEach tool runs locally, so your text never leaves the page.\nCount characters, words and reading time in one glance.' },
      { k: 'wpm', l: 'Reading speed (words/min)', t: 'number', v: 220 }
    ],
    run: (v) => {
      const text = S(v.text);
      const wpm = clamp(N(v.wpm, 220), 50, 800);
      const chars = text.length;
      const noSpaces = text.replace(/\s/g, '').length;
      const letters = (text.match(/[A-Za-z]/g) || []).length;
      const digits = (text.match(/[0-9]/g) || []).length;
      const words = (text.match(/[A-Za-z0-9'’-]+/g) || []);
      const sentences = (text.match(/[^.!?]+[.!?]+/g) || []).length || (text.trim() ? 1 : 0);
      const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim() !== '').length;
      const lines = text === '' ? 0 : text.split(/\r?\n/).length;
      const avgWord = words.length ? noSpaces / words.length : 0;
      const counts = {};
      words.forEach((w) => {
        const key = w.toLowerCase();
        counts[key] = (counts[key] || 0) + 1;
      });
      const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 3).map((k) => k + ' (' + counts[k] + ')');
      const readMin = words.length / wpm;
      const speakMin = words.length / 130;
      return join([
        'TEXT STATISTICS',
        '',
        'Characters           : ' + chars,
        'Characters no spaces : ' + noSpaces,
        'Letters              : ' + letters,
        'Digits               : ' + digits,
        'Words                : ' + words.length,
        'Sentences            : ' + sentences,
        'Paragraphs           : ' + paragraphs,
        'Lines                : ' + lines,
        '',
        'Average word length  : ' + fx(avgWord, 2) + ' characters',
        'Words per sentence   : ' + fx(safeDiv(words.length, sentences), 1),
        'Reading time         : ' + fx(readMin, 2) + ' min  (' + fx(readMin * 60, 0) + ' s)',
        'Speaking time        : ' + fx(speakMin, 2) + ' min  (' + fx(speakMin * 60, 0) + ' s)',
        '',
        'Top words            : ' + (top.length ? top.join(', ') : 'none'),
        'Tweet limit (280)    : ' + (chars <= 280 ? 'fits, ' + (280 - chars) + ' left' : 'over by ' + (chars - 280))
      ]);
    }
  });

  /* ------------------------------------------------------- colour helpers */
  const cl = (x, a, b) => Math.min(b, Math.max(a, x));
  const hexToRgb = (h) => {
    let t = S(h).trim().replace(/^#/, '');
    if (t.length === 3) t = t.split('').map((c) => c + c).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(t)) t = '000000';
    return [parseInt(t.slice(0, 2), 16), parseInt(t.slice(2, 4), 16), parseInt(t.slice(4, 6), 16)];
  };
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map((x) => cl(Math.round(x), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  const rgbToHsl = (r, g, b) => {
    const R = r / 255, G = g / 255, B = b / 255;
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    const l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn;
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      if (mx === R) h = ((G - B) / d + (G < B ? 6 : 0));
      else if (mx === G) h = (B - R) / d + 2;
      else h = (R - G) / d + 4;
      h /= 6;
    }
    return [h * 360, s * 100, l * 100];
  };
  const hslToRgb = (h, s, l) => {
    const H = ((h % 360) + 360) % 360 / 360;
    const S2 = cl(s, 0, 100) / 100;
    const L = cl(l, 0, 100) / 100;
    if (S2 === 0) {
      const v = Math.round(L * 255);
      return [v, v, v];
    }
    const q = L < 0.5 ? L * (1 + S2) : L + S2 - L * S2;
    const p = 2 * L - q;
    const hue = (t) => {
      let T = t;
      if (T < 0) T += 1;
      if (T > 1) T -= 1;
      if (T < 1 / 6) return p + (q - p) * 6 * T;
      if (T < 1 / 2) return q;
      if (T < 2 / 3) return p + (q - p) * (2 / 3 - T) * 6;
      return p;
    };
    return [Math.round(hue(H + 1 / 3) * 255), Math.round(hue(H) * 255), Math.round(hue(H - 1 / 3) * 255)];
  };
  const lumOf = (rgb) => {
    const f = (c) => {
      const v = c / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
  };
  const contrastOf = (a, b) => {
    const l1 = lumOf(a), l2 = lumOf(b);
    const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  };
  const hslLine = (hex) => {
    const [r, g, b] = hexToRgb(hex);
    const [h, s, l] = rgbToHsl(r, g, b);
    return hex + '  rgb(' + r + ', ' + g + ', ' + b + ')  hsl(' + fx(h, 0) + ', ' + fx(s, 0) + '%, ' + fx(l, 0) + '%)';
  };

  /* ----------------------------------------------------------------- 31 */
  add({
    id: 'b17-color-contrast-checker',
    group: GD,
    cat: 'math',
    name: 'Color Contrast Checker',
    desc: 'WCAG contrast ratio for text and background colours with AA and AAA verdicts.',
    fields: [
      { k: 'fg', l: 'Text colour', t: 'text', v: '#333333' },
      { k: 'bg', l: 'Background colour', t: 'text', v: '#FFFFFF' }
    ],
    run: (v) => {
      const fg = hexToRgb(v.fg);
      const bg = hexToRgb(v.bg);
      const ratio = contrastOf(fg, bg);
      const black = contrastOf([0, 0, 0], bg);
      const white = contrastOf([255, 255, 255], bg);
      const fix = black >= white ? '#000000' : '#FFFFFF';
      const pass = (need) => (ratio >= need ? 'PASS' : 'FAIL');
      return join([
        'CONTRAST REPORT',
        '',
        'Text colour          : ' + rgbToHex(fg[0], fg[1], fg[2]) + '  luminance ' + fx(lumOf(fg), 3),
        'Background colour    : ' + rgbToHex(bg[0], bg[1], bg[2]) + '  luminance ' + fx(lumOf(bg), 3),
        '',
        'CONTRAST RATIO       : ' + fx(ratio, 2) + ' : 1',
        '',
        'WCAG verdicts',
        '  AA normal text (4.5:1)  : ' + pass(4.5),
        '  AA large text (3:1)     : ' + pass(3),
        '  AAA normal text (7:1)   : ' + pass(7),
        '  AAA large text (4.5:1)  : ' + pass(4.5),
        '  UI components (3:1)     : ' + pass(3),
        '',
        'Best plain fallback     : ' + fix + ' on this background (' + fx(Math.max(black, white), 2) + ':1)',
        'Inverted ratio          : ' + fx(contrastOf(bg, fg), 2) + ':1',
        '',
        'Large text means 18.66 px bold or 24 px regular and above.',
        ratio >= 4.5 ? 'This pairing is safe for body copy.' : 'Bump the lightness gap until the ratio clears 4.5 for body copy.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 32 */
  add({
    id: 'b17-color-scheme-generator',
    group: GD,
    cat: 'text',
    name: 'Color Scheme Generator',
    desc: 'Harmony palettes from a base colour with hex, RGB and HSL for each swatch.',
    fields: [
      { k: 'base', l: 'Base colour', t: 'text', v: '#3B82F6' },
      { k: 'harmony', l: 'Harmony', t: 'select', v: 'complementary', opts: [{ v: 'complementary', l: 'Complementary' }, { v: 'analogous', l: 'Analogous' }, { v: 'triadic', l: 'Triadic' }, { v: 'tetradic', l: 'Tetradic' }, { v: 'split', l: 'Split complementary' }, { v: 'mono', l: 'Monochromatic' }] }
    ],
    run: (v) => {
      const base = rgbToHex.apply(null, hexToRgb(v.base));
      const [r, g, b] = hexToRgb(base);
      const [h, s, l] = rgbToHsl(r, g, b);
      const mode = S(v.harmony, 'complementary');
      const hue = (dh, ds, dl) => {
        const rgb = hslToRgb(h + dh, cl(s + (ds || 0), 0, 100), cl(l + (dl || 0), 0, 100));
        return rgbToHex(rgb[0], rgb[1], rgb[2]);
      };
      let list = [];
      if (mode === 'complementary') list = [base, hue(180)];
      else if (mode === 'analogous') list = [hue(-30), base, hue(30)];
      else if (mode === 'triadic') list = [base, hue(120), hue(240)];
      else if (mode === 'tetradic') list = [base, hue(90), hue(180), hue(270)];
      else if (mode === 'split') list = [base, hue(150), hue(210)];
      else list = [hue(0, -10, 18), hue(0, 0, 9), base, hue(0, 0, -12), hue(0, 0, -24)];
      const vars = list.map((hex, i) => '  --swatch-' + (i + 1) + ': ' + hex + ';');
      const textOn = list.map((hex) => contrastOf(hexToRgb(hex), [255, 255, 255]) >= 3 ? 'white text' : 'dark text');
      return join([
        'COLOUR HARMONY (' + mode + ')',
        '',
        'Base          : ' + hslLine(base),
        '',
        'Palette',
        list.map((hex, i) => '  ' + (i + 1) + '. ' + hslLine(hex) + '   [' + textOn[i] + ']').join('\n'),
        '',
        'CSS custom properties',
        ':root {',
        vars.join('\n'),
        '}',
        '',
        'Hue spreads use the HSL wheel; saturation and lightness stay near the base.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 33 */
  add({
    id: 'b17-color-walk',
    group: GD,
    cat: 'text',
    name: 'Color Walk',
    desc: 'Steps through hues from a start colour, one swatch per step, with deltas shown.',
    fields: [
      { k: 'start', l: 'Start colour', t: 'text', v: '#FF0000' },
      { k: 'steps', l: 'Steps', t: 'number', v: 6 },
      { k: 'hueStep', l: 'Hue change per step', t: 'number', v: 30 },
      { k: 'lightStep', l: 'Lightness change per step', t: 'number', v: -3 }
    ],
    run: (v) => {
      const start = rgbToHex.apply(null, hexToRgb(v.start));
      const [r, g, b] = hexToRgb(start);
      const [h0, s0, l0] = rgbToHsl(r, g, b);
      const steps = cl(Math.round(N(v.steps, 6)), 1, 24);
      const dh = N(v.hueStep, 30);
      const dl = N(v.lightStep, -3);
      const rows = [];
      let prev = start;
      for (let i = 0; i < steps; i += 1) {
        const rgb = hslToRgb(h0 + dh * i, s0, cl(l0 + dl * i, 0, 100));
        const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
        const jump = Math.abs(hexToRgb(hex)[0] - hexToRgb(prev)[0]) + Math.abs(hexToRgb(hex)[1] - hexToRgb(prev)[1]) + Math.abs(hexToRgb(hex)[2] - hexToRgb(prev)[2]);
        rows.push('  ' + String(i + 1).padStart(2, ' ') + '. ' + hslLine(hex) + '  step-delta ' + jump);
        prev = hex;
      }
      const totalHue = Math.abs(dh * (steps - 1));
      return join([
        'COLOUR WALK',
        '',
        'Start                : ' + hslLine(start),
        'Step size            : hue ' + fx(dh, 0) + ' deg, lightness ' + fx(dl, 1) + ' points',
        'Steps                : ' + steps,
        '',
        rows.join('\n'),
        '',
        'Total hue travelled  : ' + fx(totalHue, 0) + ' deg  (' + fx(totalHue / 360, 2) + ' turns)',
        'End lightness        : ' + fx(cl(l0 + dl * (steps - 1), 0, 100), 1) + ' %',
        'Loops back to start?  : ' + (totalHue > 0 && Math.abs(totalHue % 360) < 0.5 ? 'yes' : 'no')
      ]);
    }
  });

  /* -------------------------------------------------------- matrix utils */
  const parseMatrix = (txt) => {
    const rows = S(txt).split(/\r?\n/).map((r) => r.trim()).filter(Boolean);
    const out = [];
    rows.forEach((r) => {
      const nums = r.split(/[\s,;|]+/).map((t) => t.trim()).filter(Boolean).map(Number);
      if (nums.length && nums.every((n) => Number.isFinite(n))) out.push(nums);
    });
    if (!out.length) return [[1, 0], [0, 1]];
    const w = Math.max.apply(null, out.map((r) => r.length));
    return out.map((r) => r.concat(new Array(w - r.length).fill(0)));
  };
  const tidy = (x) => (Math.abs(x) < 1e-10 ? 0 : Math.round(x * 1e6) / 1e6);
  const rrefOf = (mat) => {
    const A = mat.map((r) => r.slice());
    const rows = A.length;
    const cols = A[0].length;
    const pivots = [];
    let r = 0;
    for (let c = 0; c < cols && r < rows; c += 1) {
      let p = r;
      for (let i = r; i < rows; i += 1) {
        if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
      }
      if (Math.abs(A[p][c]) < 1e-9) continue;
      const swap = A[r]; A[r] = A[p]; A[p] = swap;
      const pv = A[r][c];
      for (let j = c; j < cols; j += 1) A[r][j] = A[r][j] / pv;
      for (let i = 0; i < rows; i += 1) {
        if (i === r) continue;
        const f = A[i][c];
        if (Math.abs(f) < 1e-12) continue;
        for (let j = c; j < cols; j += 1) A[i][j] = A[i][j] - f * A[r][j];
      }
      pivots.push(c);
      r += 1;
    }
    return { A: A, pivots: pivots };
  };
  const vecStr = (arr) => '[' + arr.map((x) => fx(tidy(x), 3)).join(', ') + ']^T';

  /* ----------------------------------------------------------------- 34 */
  add({
    id: 'b17-column-space-calculator',
    group: GD,
    cat: 'math',
    name: 'Column Space Calculator',
    desc: 'Reduces a matrix to find its column space basis, rank and nullity.',
    fields: [
      { k: 'matrix', l: 'Matrix rows (one per line)', t: 'textarea', v: '1, 2, 3\n4, 5, 6\n7, 8, 9' }
    ],
    run: (v) => {
      const M = parseMatrix(v.matrix);
      const rows = M.length;
      const cols = M[0].length;
      const { A, pivots } = rrefOf(M);
      const rank = pivots.length;
      const nullity = cols - rank;
      const basis = pivots.map((c) => M.map((row) => row[c]));
      const independent = rank === cols;
      return join([
        'COLUMN SPACE ANALYSIS',
        '',
        'Matrix size          : ' + rows + ' x ' + cols,
        'Rows                 : ' + rows,
        'Columns              : ' + cols,
        '',
        'REDUCED ROW ECHELON FORM',
        A.map((r) => '  [ ' + r.map((x) => fx(tidy(x), 3)).join('  ') + ' ]').join('\n'),
        '',
        'Pivot columns        : ' + (pivots.length ? pivots.map((c) => c + 1).join(', ') : 'none'),
        'RANK                 : ' + rank,
        'DIMENSION OF COL SPACE: ' + rank,
        'Nullity              : ' + nullity,
        '',
        'BASIS (original columns at the pivots)',
        basis.length ? basis.map((b, i) => '  v' + (i + 1) + ' = ' + vecStr(b)).join('\n') : '  The column space is {0}.',
        '',
        'Columns independent? : ' + (independent ? 'yes, they span R^' + rows : 'no, ' + (cols - rank) + ' dependency relation(s) exist'),
        rank === rows ? 'Rows are independent — the map is onto.' : 'The columns cannot fill all of R^' + rows + '.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 35 */
  add({
    id: 'b17-cronbach-alpha-calculator',
    group: GD,
    cat: 'math',
    name: 'Cronbach Alpha Calculator',
    desc: 'Internal consistency reliability from a respondent-by-item score matrix.',
    fields: [
      { k: 'data', l: 'Data matrix (rows = people, columns = items)', t: 'textarea', v: '4, 3, 5, 4\n5, 4, 4, 5\n3, 3, 4, 3\n4, 5, 5, 4\n2, 3, 3, 2' },
      { k: 'standardise', l: 'Report standardised alpha', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }] }
    ],
    run: (v) => {
      const M = parseMatrix(v.data);
      const n = M.length;
      const k = M[0].length;
      const variance = (arr) => {
        if (arr.length < 2) return 0;
        const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
        return arr.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (arr.length - 1);
      };
      const totals = M.map((r) => r.reduce((a, b) => a + b, 0));
      const itemVar = [];
      for (let c = 0; c < k; c += 1) itemVar.push(variance(M.map((r) => r[c])));
      const totalVar = variance(totals);
      const sumVar = itemVar.reduce((a, b) => a + b, 0);
      const alpha = totalVar > 0 ? (k / (k - 1)) * (1 - sumVar / totalVar) : 0;
      const sd = Math.sqrt(totalVar);
      const corrOf = (i, j) => {
        const x = M.map((r) => r[i]);
        const y = M.map((r) => r[j]);
        const mx = x.reduce((a, b) => a + b, 0) / n;
        const my = y.reduce((a, b) => a + b, 0) / n;
        let cov = 0, vx = 0, vy = 0;
        for (let p = 0; p < n; p += 1) {
          cov += (x[p] - mx) * (y[p] - my);
          vx += (x[p] - mx) * (x[p] - mx);
          vy += (y[p] - my) * (y[p] - my);
        }
        return vx > 0 && vy > 0 ? cov / Math.sqrt(vx * vy) : 0;
      };
      let rSum = 0;
      let rCount = 0;
      for (let i = 0; i < k; i += 1) {
        for (let j = i + 1; j < k; j += 1) {
          rSum += corrOf(i, j);
          rCount += 1;
        }
      }
      const rbar = rCount ? rSum / rCount : 0;
      const alphaStd = rbar > 0 ? (k * rbar) / (1 + (k - 1) * rbar) : 0;
      const itemRows = [];
      for (let c = 0; c < k; c += 1) {
        const col = M.map((r) => r[c]);
        const rest = M.map((r) => r.reduce((a, b) => a + b, 0) - r[c]);
        const mc = col.reduce((a, b) => a + b, 0) / n;
        const mr = rest.reduce((a, b) => a + b, 0) / n;
        let cov = 0, vc = 0, vr = 0;
        for (let i = 0; i < n; i += 1) {
          cov += (col[i] - mc) * (rest[i] - mr);
          vc += (col[i] - mc) * (col[i] - mc);
          vr += (rest[i] - mr) * (rest[i] - mr);
        }
        const r = vc > 0 && vr > 0 ? cov / Math.sqrt(vc * vr) : 0;
        const newSum = sumVar - itemVar[c];
        const restVar = variance(rest);
        const aDel = k > 2 && restVar > 0 ? ((k - 1) / (k - 2)) * (1 - newSum / restVar) : 0;
        itemRows.push('  Item ' + (c + 1) + ': var ' + fx(itemVar[c], 3) + '  item-total r ' + fx(r, 3) + '  alpha-if-deleted ' + fx(aDel, 3));
      }
      const verdict = alpha >= 0.9 ? 'Excellent' : alpha >= 0.8 ? 'Good' : alpha >= 0.7 ? 'Acceptable' : alpha >= 0.6 ? 'Questionable' : 'Poor';
      return join([
        'RELIABILITY ANALYSIS',
        '',
        'Respondents          : ' + n,
        'Items                : ' + k,
        'Total score mean     : ' + fx(totals.reduce((a, b) => a + b, 0) / n, 2),
        'Total score SD       : ' + fx(sd, 3),
        '',
        "CRONBACH'S ALPHA      : " + fx(alpha, 4),
        'Interpretation       : ' + verdict,
        '',
        'Sum of item variances: ' + fx(sumVar, 3),
        'Total variance       : ' + fx(totalVar, 3),
        '',
        'Per-item diagnostics',
        itemRows.join('\n'),
        '',
        'alpha = k/(k-1) x (1 - sum of item variances / total variance)',
        'Mean inter-item r     : ' + fx(rbar, 3),
        'Standardised alpha   : ' + (S(v.standardise, 'yes') === 'yes' ? fx(alphaStd, 3) : 'not requested'),
        alpha > 0.95 ? 'Very high alpha can also mean redundant items — check item wording.' : 'Add items or drop weak ones to raise reliability.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 36 */
  add({
    id: 'b17-crypto-arbitrage-calculator',
    group: GD,
    cat: 'math',
    name: 'Crypto Arbitrage Calculator',
    desc: 'Net profit of a cross-exchange spread after taker fees, slippage and transfer cost.',
    fields: [
      { k: 'buy', l: 'Buy price (exchange A)', t: 'number', v: 42000 },
      { k: 'sell', l: 'Sell price (exchange B)', t: 'number', v: 42850 },
      { k: 'qty', l: 'Quantity of coin', t: 'number', v: 0.5 },
      { k: 'buyFee', l: 'Buy taker fee (%)', t: 'number', v: 0.1 },
      { k: 'sellFee', l: 'Sell taker fee (%)', t: 'number', v: 0.1 },
      { k: 'slip', l: 'Slippage per leg (%)', t: 'number', v: 0.05 },
      { k: 'transfer', l: 'Network / withdrawal fee', t: 'number', v: 8 }
    ],
    run: (v) => {
      const buy = Math.max(0.00000001, N(v.buy, 42000));
      const sell = Math.max(0.00000001, N(v.sell, 42850));
      const qty = Math.max(0.000001, N(v.qty, 0.5));
      const bf = clamp(N(v.buyFee, 0.1), 0, 5) / 100;
      const sf = clamp(N(v.sellFee, 0.1), 0, 5) / 100;
      const slip = clamp(N(v.slip, 0.05), 0, 5) / 100;
      const net = Math.max(0, N(v.transfer, 8));
      const buyExec = buy * (1 + slip);
      const sellExec = sell * (1 - slip);
      const cost = qty * buyExec * (1 + bf);
      const proceeds = qty * sellExec * (1 - sf) - net;
      const profit = proceeds - cost;
      const roi = cost > 0 ? (profit / cost) * 100 : 0;
      const spread = (sell - buy) / buy * 100;
      const breakeven = qty > 0 ? (cost + net) / (qty * (1 - sf) * (1 - slip)) : 0;
      const feeDrag = qty * (buy + sell) * (bf + sf) / 2;
      return join([
        'ARBITRAGE CHECK',
        '',
        'Spread (headline)    : ' + fx(spread, 3) + ' %',
        'Buy leg executed     : ' + fx(buyExec, 4) + ' per coin',
        'Sell leg executed    : ' + fx(sellExec, 4) + ' per coin',
        '',
        'Capital deployed     : ' + fx(cost, 2),
        'Gross proceeds       : ' + fx(proceeds + net, 2),
        'Fees paid            : ' + fx(cost * bf + qty * sellExec * sf, 2),
        'Transfer fee         : ' + fx(net, 2),
        'NET PROCEEDS         : ' + fx(proceeds, 2),
        '',
        'NET PROFIT           : ' + fx(profit, 2),
        'ROI on capital       : ' + fx(roi, 3) + ' %',
        'Breakeven sell price : ' + fx(breakeven, 4),
        '',
        profit > 0 ? 'Profitable on paper — confirm withdrawal limits and live depth first.' : 'Not profitable: fees and slippage eat the whole spread.',
        'Fee drag estimate    : ' + fx(feeDrag, 2) + '  |  spread must beat ' + fx(spread - roi, 3) + ' % of friction.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 37 */
  add({
    id: 'b17-crypto-leverage-calculator',
    group: GD,
    cat: 'math',
    name: 'Crypto Leverage Calculator',
    desc: 'Position size, profit, return on margin and liquidation price for a levered trade.',
    fields: [
      { k: 'entry', l: 'Entry price', t: 'number', v: 40000 },
      { k: 'exit', l: 'Exit price', t: 'number', v: 44000 },
      { k: 'leverage', l: 'Leverage (x)', t: 'number', v: 10 },
      { k: 'margin', l: 'Margin posted', t: 'number', v: 1000 },
      { k: 'side', l: 'Direction', t: 'select', v: 'long', opts: [{ v: 'long', l: 'Long' }, { v: 'short', l: 'Short' }] },
      { k: 'maint', l: 'Maintenance margin (%)', t: 'number', v: 0.5 }
    ],
    run: (v) => {
      const entry = Math.max(0.0001, N(v.entry, 40000));
      const exit = Math.max(0.0001, N(v.exit, 44000));
      const lev = clamp(N(v.leverage, 10), 1, 125);
      const margin = Math.max(1, N(v.margin, 1000));
      const long = S(v.side, 'long') === 'long';
      const maint = clamp(N(v.maint, 0.5), 0, 20) / 100;
      const notional = margin * lev;
      const qty = notional / entry;
      const pnl = (long ? exit - entry : entry - exit) * qty;
      const roe = (pnl / margin) * 100;
      const liq = long ? entry * (1 - 1 / lev + maint) : entry * (1 + 1 / lev - maint);
      const moveToLiq = Math.abs(liq - entry) / entry * 100;
      const fees = notional * 0.0008;
      return join([
        'LEVERAGED POSITION',
        '',
        'Direction            : ' + (long ? 'LONG' : 'SHORT'),
        'Entry / exit         : ' + fx(entry, 4) + '  ->  ' + fx(exit, 4),
        'Leverage             : ' + fx(lev, 1) + 'x',
        'Margin               : ' + fx(margin, 2),
        '',
        'Notional exposure    : ' + fx(notional, 2),
        'Position size        : ' + fx(qty, 6) + ' coins',
        'Price move           : ' + fx((exit - entry) / entry * 100, 2) + ' %',
        '',
        'GROSS PnL            : ' + fx(pnl, 2),
        'Est. round-trip fees : ' + fx(fees, 2),
        'NET PnL              : ' + fx(pnl - fees, 2),
        'ROE on margin        : ' + fx(roe, 2) + ' %',
        '',
        'Liquidation price    : ' + fx(liq, 2) + '  (' + fx(moveToLiq, 2) + ' % adverse move)',
        'Margin left on loss  : ' + fx(margin + pnl, 2),
        '',
        pnl >= 0 ? 'Above water — consider moving the stop to breakeven.' : 'In loss: a ' + fx(moveToLiq, 1) + '% further move wipes the margin.',
        'Fees assumed at 0.08% per side; funding costs are extra.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 38 */
  add({
    id: 'b17-css-flexbox-playground',
    group: GD,
    cat: 'text',
    name: 'CSS Flexbox Playground',
    desc: 'Builds flex container CSS and an ASCII layout preview for the chosen alignment.',
    fields: [
      { k: 'dir', l: 'flex-direction', t: 'select', v: 'row', opts: ['row', 'row-reverse', 'column', 'column-reverse'] },
      { k: 'justify', l: 'justify-content', t: 'select', v: 'space-between', opts: ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'] },
      { k: 'align', l: 'align-items', t: 'select', v: 'center', opts: ['flex-start', 'center', 'flex-end', 'stretch', 'baseline'] },
      { k: 'wrap', l: 'flex-wrap', t: 'select', v: 'nowrap', opts: ['nowrap', 'wrap', 'wrap-reverse'] },
      { k: 'gap', l: 'gap (px)', t: 'number', v: 12 },
      { k: 'count', l: 'Number of items', t: 'number', v: 4 }
    ],
    run: (v) => {
      const dir = S(v.dir, 'row');
      const justify = S(v.justify, 'space-between');
      const align = S(v.align, 'center');
      const wrap = S(v.wrap, 'nowrap');
      const gap = Math.max(0, N(v.gap, 12));
      const count = clamp(Math.trunc(N(v.count, 4)), 1, 8);
      const W = 34;
      const H = 7;
      const grid = [];
      for (let r = 0; r < H; r += 1) grid.push(new Array(W).fill(' '));
      const itemW = 4;
      const vert = dir.indexOf('column') === 0;
      const used = count * itemW;
      let start = 0;
      let step = itemW;
      if (justify === 'flex-start') { start = 1; step = itemW; }
      else if (justify === 'flex-end') { start = Math.max(0, W - used - 1); step = itemW; }
      else if (justify === 'center') { start = Math.max(0, Math.floor((W - used) / 2)); step = itemW; }
      else if (justify === 'space-between') { start = 1; step = count > 1 ? Math.max(itemW, Math.floor((W - 2 - itemW) / (count - 1))) : itemW; }
      else if (justify === 'space-around') { const extra = Math.max(0, (W - used) / count); start = Math.floor(extra / 2); step = itemW + Math.floor(extra); }
      else { const extra = Math.max(0, (W - used) / (count + 1)); start = Math.floor(extra); step = itemW + Math.floor(extra); }
      let y0 = 1;
      let y1 = 1;
      if (align === 'flex-start' || align === 'baseline') { y0 = 1; y1 = 1; }
      else if (align === 'center') { y0 = 3; y1 = 3; }
      else if (align === 'flex-end') { y0 = 5; y1 = 5; }
      else { y0 = 2; y1 = 4; }
      for (let i = 0; i < count; i += 1) {
        const x = Math.min(W - itemW - 1, start + i * step);
        if (x < 1) continue;
        for (let y = y0; y <= y1; y += 1) {
          for (let j = 0; j < itemW - 1; j += 1) grid[y][x + j] = '#';
        }
      }
      const box = [];
      box.push('+' + '-'.repeat(W - 2) + '+');
      for (let r = 0; r < H; r += 1) box.push('|' + grid[r].slice(1, W - 1).join('') + '|');
      box.push('+' + '-'.repeat(W - 2) + '+');
      return join([
        'FLEX CONTAINER',
        '',
        '.flex {',
        '  display: flex;',
        '  flex-direction: ' + dir + ';',
        '  justify-content: ' + justify + ';',
        '  align-items: ' + align + ';',
        '  flex-wrap: ' + wrap + ';',
        '  gap: ' + fx(gap, 0) + 'px;',
        '}',
        '',
        '.flex > .item {',
        '  flex: 0 1 auto;',
        '  min-width: 40px;',
        '}',
        '',
        'PREVIEW (' + count + ' items, main axis ' + (vert ? 'vertical' : 'horizontal') + ')',
        box.join('\n'),
        '',
        'Main axis is ' + (vert ? 'vertical' : 'horizontal') + ', so justify-content distributes along the ' + (vert ? 'column' : 'row') + '.',
        wrap === 'nowrap' ? 'Items will shrink instead of wrapping.' : 'Items wrap onto extra lines when space runs out.',
        align === 'stretch' ? 'Stretch makes items fill the cross axis, so fixed heights are ignored.' : 'align-items sets cross-axis placement only.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 39 */
  const pad2 = (n) => String(n).padStart(2, '0');
  const srtTime = (sec) => {
    const total = Math.max(0, sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total - h * 3600) / 60);
    const s = Math.floor(total - h * 3600 - m * 60);
    const ms = Math.round((total - Math.floor(total)) * 1000);
    return pad2(h) + ':' + pad2(m) + ':' + pad2(s) + ',' + String(Math.min(999, ms)).padStart(3, '0');
  };
  const parseClock = (t) => {
    const s = S(t).trim();
    if (/^\d+(\.\d+)?$/.test(s)) return parseFloat(s);
    const m = /^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/.exec(s) || /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(s);
    if (!m) return null;
    return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + (m[4] ? parseInt(m[4].padEnd(3, '0'), 10) / 1000 : 0);
  };

  add({
    id: 'b17-csv-to-srt',
    group: GT,
    cat: 'text',
    name: 'CSV To SRT',
    desc: 'Turns start, end, text rows into a valid SubRip subtitle file with timecodes.',
    fields: [
      { k: 'csv', l: 'CSV rows (start, end, text)', t: 'textarea', v: '0, 2.5, Welcome to SplitCraft Studio\n2.5, 5.0, Every tool runs in your browser\n5.0, 8.25, No uploads and no tracking at all' },
      { k: 'format', l: 'Time format in CSV', t: 'select', v: 'sec', opts: [{ v: 'sec', l: 'Seconds' }, { v: 'tc', l: 'HH:MM:SS,mmm' }] },
      { k: 'offset', l: 'Shift all cues (seconds)', t: 'number', v: 0 }
    ],
    run: (v) => {
      const rows = S(v.csv).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const offset = N(v.offset, 0);
      const cues = [];
      rows.forEach((line) => {
        const parts = line.split(',');
        if (parts.length < 3) return;
        const a = parseClock(parts[0]);
        const b = parseClock(parts[1]);
        if (a === null || b === null) return;
        const text = parts.slice(2).join(',').trim();
        if (!text) return;
        cues.push({ start: Math.max(0, a + offset), end: Math.max(0, b + offset), text: text });
      });
      cues.forEach((c) => { if (c.end <= c.start) c.end = c.start + 1; });
      cues.sort((x, y) => x.start - y.start);
      const srt = cues.map((c, i) => (i + 1) + '\n' + srtTime(c.start) + ' --> ' + srtTime(c.end) + '\n' + c.text).join('\n\n');
      const last = cues.length ? cues[cues.length - 1].end : 0;
      return join([
        'SRT OUTPUT (' + cues.length + ' cues)',
        '',
        srt,
        '',
        '---',
        'Total duration       : ' + srtTime(last),
        'Average cue length   : ' + fx(cues.length ? cues.reduce((a, c) => a + (c.end - c.start), 0) / cues.length : 0, 2) + ' s',
        'Format               : SubRip, UTF-8, blank line between cues',
        'Rows skipped         : ' + Math.max(0, rows.length - cues.length)
      ]);
    }
  });

  /* ----------------------------------------------------------------- 40 */
  const shq = (s) => "'" + S(s).split("'").join("'\\''") + "'";

  add({
    id: 'b17-curl-calculator',
    group: GD,
    cat: 'text',
    name: 'Curl Calculator',
    desc: 'Builds a ready-to-paste curl command from a URL, headers, method and body.',
    fields: [
      { k: 'url', l: 'URL', t: 'text', v: 'https://api.example.com/v1/items' },
      { k: 'method', l: 'Method', t: 'select', v: 'POST', opts: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
      { k: 'headers', l: 'Headers (one per line)', t: 'textarea', v: 'Content-Type: application/json\nAuthorization: Bearer $API_TOKEN' },
      { k: 'body', l: 'Request body', t: 'textarea', v: '{"name":"sample","qty":2}' },
      { k: 'compressed', l: 'Accept gzip', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }] }
    ],
    run: (v) => {
      const url = S(v.url, 'https://api.example.com').trim() || 'https://api.example.com';
      const method = S(v.method, 'POST');
      const headers = S(v.headers).split(/\r?\n/).map((h) => h.trim()).filter(Boolean);
      const body = S(v.body, '').trim();
      const parts = ['curl --request ' + method];
      parts.push('  --url ' + shq(url));
      headers.forEach((h) => parts.push('  --header ' + shq(h)));
      if (body && method !== 'GET') parts.push('  --data ' + shq(body));
      if (S(v.compressed, 'yes') === 'yes') parts.push('  --compressed');
      const cmd = parts.join(' \\\n');
      const takesBody = method !== 'GET';
      return join([
        'CURL COMMAND',
        '',
        cmd,
        '',
        '---',
        'Method               : ' + method,
        'Headers              : ' + headers.length,
        'Body sent            : ' + (takesBody && body ? body.length + ' characters' : 'no'),
        'TLS verification     : on (add --insecure only for local tests)',
        'Variable note        : single quotes stop shell expansion, so $API_TOKEN stays literal.',
        'Reference            : ' + url
      ]);
    }
  });

  /* ----------------------------------------------------------------- 41 */
  add({
    id: 'b17-cycling-speed-calculator',
    group: GH,
    cat: 'physics',
    name: 'Cycling Speed Calculator',
    desc: 'Solves the power balance for steady speed from watts, weight, gradient and drag.',
    fields: [
      { k: 'power', l: 'Power at the wheel (W)', t: 'number', v: 200 },
      { k: 'rider', l: 'Rider mass (kg)', t: 'number', v: 75 },
      { k: 'bike', l: 'Bike mass (kg)', t: 'number', v: 9 },
      { k: 'grade', l: 'Gradient (%)', t: 'number', v: 2 },
      { k: 'cda', l: 'Drag area CdA (m2)', t: 'number', v: 0.32 },
      { k: 'crr', l: 'Rolling resistance Crr', t: 'number', v: 0.005 }
    ],
    run: (v) => {
      const P = Math.max(0, N(v.power, 200));
      const m = Math.max(20, N(v.rider, 75)) + Math.max(0, N(v.bike, 9));
      const grade = N(v.grade, 2) / 100;
      const cda = clamp(N(v.cda, 0.32), 0.1, 1.2);
      const crr = clamp(N(v.crr, 0.005), 0.001, 0.02);
      const rho = 1.225;
      const g = 9.80665;
      const theta = Math.atan(grade);
      const roll = crr * m * g * Math.cos(theta);
      const grav = m * g * Math.sin(theta);
      const demand = (speed) => (roll + grav + 0.5 * rho * cda * speed * speed) * speed;
      let lo = 0;
      let hi = 35;
      let mid = 0;
      for (let i = 0; i < 90; i += 1) {
        mid = (lo + hi) / 2;
        if (demand(mid) > P) hi = mid; else lo = mid;
      }
      const speed = (lo + hi) / 2;
      const vw = P > 0 ? 100 / P : 0;
      return join([
        'STEADY-STATE SPEED',
        '',
        'Total mass           : ' + fx(m, 1) + ' kg',
        'Power                : ' + fx(P, 0) + ' W  (' + fx(P / m, 2) + ' W/kg)',
        'Gradient             : ' + fx(grade * 100, 1) + ' %',
        'CdA / Crr            : ' + fx(cda, 2) + ' m2 / ' + fx(crr, 3),
        '',
        'SPEED                : ' + fx(speed * 3.6, 2) + ' km/h',
        '                     : ' + fx(speed * 2.2369363, 2) + ' mph',
        '                     : ' + fx(speed, 3) + ' m/s',
        '',
        'Power split',
        '  Rolling resistance : ' + fx(roll * speed, 0) + ' W  (' + fx(roll * speed * vw, 0) + '%)',
        '  Gravity            : ' + fx(grav * speed, 0) + ' W  (' + fx(grav * speed * vw, 0) + '%)',
        '  Aerodynamic drag   : ' + fx(0.5 * rho * cda * speed * speed * speed, 0) + ' W  (' + fx(0.5 * rho * cda * Math.pow(speed, 3) * vw, 0) + '%)',
        '',
        '40 km time at this speed: ' + fx(40 / (speed * 3.6) * 60, 1) + ' minutes',
        'Cadence 90 rpm gear      : ' + fx(speed * 60 / (90 * 2.1), 2) + ' m development',
        '',
        'Above 25 km/h drag dominates; on a 6% grade gravity takes over.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 42 */
  add({
    id: 'b17-date-difference-calculator',
    group: GT,
    cat: 'math',
    name: 'Date Difference Calculator',
    desc: 'Days, weeks, months and business days between two calendar dates.',
    fields: [
      { k: 'd1', l: 'First date (YYYY-MM-DD)', t: 'text', v: '2027-01-02' },
      { k: 'd2', l: 'Second date (YYYY-MM-DD)', t: 'text', v: '2028-06-15' }
    ],
    run: (v) => {
      const a = parseDate(v.d1) || new Date();
      const b = parseDate(v.d2) || new Date();
      const from = a <= b ? a : b;
      const to = a <= b ? b : a;
      const days = Math.round((to - from) / DAY);
      let years = to.getUTCFullYear() - from.getUTCFullYear();
      let months = to.getUTCMonth() - from.getUTCMonth();
      let dd = to.getUTCDate() - from.getUTCDate();
      if (dd < 0) {
        months -= 1;
        dd += new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), 0)).getUTCDate();
      }
      if (months < 0) { years -= 1; months += 12; }
      let biz = 0;
      let cursor = new Date(from.getTime());
      let guard = 0;
      while (cursor < to && guard < 40000) {
        guard += 1;
        if (!isWeekend(cursor)) biz += 1;
        cursor = new Date(cursor.getTime() + DAY);
      }
      return join([
        'DATE DIFFERENCE',
        '',
        'First date           : ' + fmtDate(from) + ' (' + iso(from) + ')',
        'Second date          : ' + fmtDate(to) + ' (' + iso(to) + ')',
        '',
        'Total days           : ' + days,
        'Breakdown            : ' + years + ' years, ' + months + ' months, ' + dd + ' days',
        'Weeks                : ' + Math.floor(days / 7) + ' weeks ' + (days % 7) + ' days',
        'Business days        : ' + biz + '  (Mon-Fri, holidays not deducted)',
        'Weekend days         : ' + (days - biz),
        '',
        'Hours                : ' + fx(days * 24, 0),
        'Minutes              : ' + fx(days * 1440, 0),
        'Seconds              : ' + fx(days * 86400, 0),
        '',
        'Start weekday        : ' + WD[from.getUTCDay()],
        'End weekday          : ' + WD[to.getUTCDay()],
        'Approx months        : ' + fx(days / 30.436875, 2)
      ]);
    }
  });

  /* ----------------------------------------------------------------- 43 */
  const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  const toRoman = (n) => {
    let x = Math.trunc(n);
    if (!Number.isFinite(x) || x <= 0) return 'nulla';
    if (x > 3999) x = 3999;
    let out = '';
    ROMAN.forEach((pair) => {
      while (x >= pair[0]) { out += pair[1]; x -= pair[0]; }
    });
    return out;
  };

  add({
    id: 'b17-date-to-roman-numerals-converter',
    group: GT,
    cat: 'text',
    name: 'Date To Roman Numerals Converter',
    desc: 'Writes day, month and year of a date as Roman numerals, with optional styles.',
    fields: [
      { k: 'date', l: 'Date (YYYY-MM-DD)', t: 'text', v: '2027-01-02' },
      { k: 'style', l: 'Output style', t: 'select', v: 'full', opts: [{ v: 'full', l: 'Full date' }, { v: 'day', l: 'Day only' }, { v: 'year', l: 'Year only' }] },
      { k: 'sep', l: 'Separator', t: 'select', v: 'dot', opts: [{ v: 'dot', l: 'Dot' }, { v: 'dash', l: 'Dash' }, { v: 'space', l: 'Space' }] }
    ],
    run: (v) => {
      const d = parseDate(v.date) || new Date();
      const day = d.getUTCDate();
      const month = d.getUTCMonth() + 1;
      const year = d.getUTCFullYear();
      const sep = S(v.sep, 'dot') === 'dash' ? '-' : S(v.sep, 'dot') === 'space' ? ' ' : '.';
      const style = S(v.style, 'full');
      const dayR = toRoman(day);
      const monthR = toRoman(month);
      const yearR = toRoman(year);
      const full = style === 'day' ? dayR : style === 'year' ? yearR : dayR + sep + monthR + sep + yearR;
      const centered = 'MDCCLXXVI';
      return join([
        'ROMAN DATE',
        '',
        'Gregorian            : ' + fmtDate(d) + ' (' + iso(d) + ')',
        'Day                  : ' + day + '  ->  ' + dayR,
        'Month                : ' + month + ' (' + MON[month - 1] + ')  ->  ' + monthR,
        'Year                 : ' + year + '  ->  ' + yearR,
        '',
        'RESULT               : ' + full,
        '',
        'Long form            : ' + dayR + ' ' + MON[month - 1] + ' ' + yearR,
        'Year in words-worth  : ' + yearR + ' (' + yearR.length + ' symbols)',
        'Scribal note         : ' + (year > 3999 ? 'Years above 3999 clamp to MMMCMXCIX.' : 'Standard additive/subtractive notation used.'),
        'Fun reference        : ' + centered + ' is the year 1776.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 44 */
  const bigFromInput = (x) => {
    const t = Math.trunc(N(x, 0));
    if (t < 0) return { value: BigInt(t), negative: true };
    return { value: BigInt(t), negative: false };
  };
  const twos32 = (val) => {
    const abs = val < 0n ? -val : val;
    const comp = (1n << 32n) - abs;
    return comp.toString(16).toUpperCase().padStart(8, '0');
  };

  add({
    id: 'b17-decimal-to-hex-converter',
    group: GT,
    cat: 'text',
    name: 'Decimal To Hex Converter',
    desc: 'Decimal to hexadecimal with byte padding, prefixes and a 32-bit of two complement view.',
    fields: [
      { k: 'value', l: 'Decimal value', t: 'number', v: 48879 },
      { k: 'pad', l: 'Pad to bytes (0 = off)', t: 'number', v: 2 },
      { k: 'caseType', l: 'Letter case', t: 'select', v: 'upper', opts: [{ v: 'upper', l: 'Upper' }, { v: 'lower', l: 'Lower' }] },
      { k: 'prefix', l: 'Prefix', t: 'select', v: '0x', opts: [{ v: '0x', l: '0x' }, { v: '', l: 'None' }, { v: '#', l: '#' }] }
    ],
    run: (v) => {
      const raw = bigFromInput(v.value);
      const padBytes = clamp(Math.trunc(N(v.pad, 2)), 0, 16);
      const upper = S(v.caseType, 'upper') === 'upper';
      const negative = raw.value < 0n;
      const abs = negative ? -raw.value : raw.value;
      let hex = abs.toString(16);
      if (padBytes > 0) hex = hex.padStart(padBytes * 2, '0');
      if (!upper) hex = hex.toLowerCase();
      const prefix = S(v.prefix, '0x');
      return join([
        'DECIMAL TO HEX',
        '',
        'Decimal input        : ' + raw.value.toString(10),
        'HEX                  : ' + (negative ? '-' : '') + prefix + hex,
        'Without padding      : ' + (negative ? '-' : '') + prefix + (upper ? abs.toString(16) : abs.toString(16).toLowerCase()),
        'Byte rounded         : ' + Math.ceil(hex.replace(/^-/, '').length / 2) + ' byte(s)',
        '',
        'Binary               : ' + (negative ? '-' : '') + abs.toString(2),
        'Octal                : ' + (negative ? '-' : '') + abs.toString(8),
        negative ? '32-bit two complement: ' + twos32(raw.value) + ' (0x prefix)' : 'Fits in 16 bits? ' + (abs < 65536n ? 'yes' : 'no'),
        'Bit length           : ' + (abs === 0n ? 1 : abs.toString(2).length),
        '',
        'Hex digits map four bits each, so two digits make one byte.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 45 */
  add({
    id: 'b17-decimal-to-octal-converter',
    group: GT,
    cat: 'text',
    name: 'Decimal To Octal Converter',
    desc: 'Decimal to octal with binary, hex and Unix permission style readouts.',
    fields: [
      { k: 'value', l: 'Decimal value', t: 'number', v: 493 },
      { k: 'prefix', l: 'Prefix', t: 'select', v: '0o', opts: [{ v: '0o', l: '0o' }, { v: '0', l: '0' }, { v: '', l: 'None' }] },
      { k: 'pad', l: 'Minimum digits', t: 'number', v: 3 }
    ],
    run: (v) => {
      const raw = bigFromInput(v.value);
      const negative = raw.value < 0n;
      const abs = negative ? -raw.value : raw.value;
      const pad = clamp(Math.trunc(N(v.pad, 3)), 0, 12);
      const oct = abs.toString(8).padStart(pad, '0');
      const prefix = S(v.prefix, '0o');
      const mode = abs <= 511n ? abs.toString(8).padStart(3, '0') : '';
      const perm = (digit) => {
        const d = parseInt(digit, 10);
        return (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-');
      };
      return join([
        'DECIMAL TO OCTAL',
        '',
        'Decimal input        : ' + raw.value.toString(10),
        'OCTAL                : ' + (negative ? '-' : '') + prefix + oct,
        'Digits               : ' + oct.length,
        '',
        'Binary               : ' + (negative ? '-' : '') + abs.toString(2),
        'Binary grouped by 3  : ' + (negative ? '-' : '') + abs.toString(2).padStart(Math.ceil(abs.toString(2).length / 3) * 3, '0').replace(/(.{3})(?=.)/g, '$1 '),
        'Hex                  : 0x' + (negative ? '-' : '') + abs.toString(16).toUpperCase(),
        '',
        mode ? 'Unix mode view       : ' + mode + '  =  ' + perm(mode[0]) + perm(mode[1]) + perm(mode[2]) : 'Unix mode view       : out of range (needs 0-777)',
        'Bit length           : ' + (abs === 0n ? 1 : abs.toString(2).length),
        '',
        'Octal digits cover exactly three bits, so groups read right to left.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 46 */
  add({
    id: 'b17-decimal-to-scientific-notation-converter',
    group: GT,
    cat: 'math',
    name: 'Decimal To Scientific Notation Converter',
    desc: 'Scientific, engineering and E-notation forms with significant figure control.',
    fields: [
      { k: 'value', l: 'Number', t: 'number', v: 12345.678 },
      { k: 'sig', l: 'Significant figures', t: 'number', v: 4 }
    ],
    run: (v) => {
      const x = N(v.value, 12345.678);
      const sig = clamp(Math.trunc(N(v.sig, 4)), 1, 12);
      if (x === 0) {
        return join([
          'SCIENTIFIC NOTATION',
          '',
          'Input                : 0',
          'Scientific           : 0 x 10^0',
          'Engineering          : 0 x 10^0',
          'E-notation           : 0e0',
          'Order of magnitude   : not defined for zero',
          '',
          'Zero has no defined exponent; every power of ten works.'
        ]);
      }
      const exp = Math.floor(Math.log10(Math.abs(x)));
      let mant = x / Math.pow(10, exp);
      let mantStr = mant.toFixed(Math.max(0, sig - 1));
      let expAdj = exp;
      if (Math.abs(parseFloat(mantStr)) >= 10) {
        expAdj = exp + 1;
        mant = x / Math.pow(10, expAdj);
        mantStr = mant.toFixed(Math.max(0, sig - 1));
      }
      const engExp = Math.floor(expAdj / 3) * 3;
      const engMant = x / Math.pow(10, engExp);
      const sci = mantStr + ' x 10^' + expAdj;
      return join([
        'SCIENTIFIC NOTATION',
        '',
        'Input                : ' + fx(x, 8),
        'Significant figures  : ' + sig,
        '',
        'SCIENTIFIC           : ' + sci,
        'Coefficient          : ' + mantStr,
        'Exponent             : ' + expAdj,
        'E-notation           : ' + mantStr + 'e' + expAdj,
        '',
        'Engineering          : ' + fx(engMant, Math.max(0, sig - 1)) + ' x 10^' + engExp,
        'Order of magnitude   : 10^' + expAdj,
        'Rounded to sig figs  : ' + String(parseFloat(x.toPrecision(sig))),
        '',
        'Prefix scale         : ' + (expAdj >= 12 ? 'tera (T)' : expAdj >= 9 ? 'giga (G)' : expAdj >= 6 ? 'mega (M)' : expAdj >= 3 ? 'kilo (k)' : expAdj >= 0 ? 'units' : expAdj >= -3 ? 'milli (m)' : expAdj >= -6 ? 'micro' : 'nano or smaller'),
        'Reciprocal           : ' + fx(1 / x, 8)
      ]);
    }
  });

  /* ----------------------------------------------------------------- 47 */
  add({
    id: 'b17-dms-to-decimal-converter',
    group: GT,
    cat: 'math',
    name: 'DMS To Decimal Converter',
    desc: 'Degrees, minutes and seconds to decimal degrees, radians and back again.',
    fields: [
      { k: 'deg', l: 'Degrees', t: 'number', v: 25 },
      { k: 'min', l: 'Minutes', t: 'number', v: 20 },
      { k: 'sec', l: 'Seconds', t: 'number', v: 24 },
      { k: 'dir', l: 'Hemisphere', t: 'select', v: 'N', opts: ['N', 'S', 'E', 'W'] }
    ],
    run: (v) => {
      const d = Math.abs(N(v.deg, 25));
      const m = clamp(N(v.min, 20), 0, 59.999);
      const s = clamp(N(v.sec, 24), 0, 59.999);
      const dir = S(v.dir, 'N').toUpperCase().charAt(0);
      const sign = dir === 'S' || dir === 'W' ? -1 : 1;
      const decimal = sign * (d + m / 60 + s / 3600);
      const abs = Math.abs(decimal);
      const backD = Math.floor(abs);
      const backMfull = (abs - backD) * 60;
      const backM = Math.floor(backMfull);
      const backS = (backMfull - backM) * 60;
      const rad = decimal * Math.PI / 180;
      return join([
        'DMS TO DECIMAL',
        '',
        'Input                : ' + fx(d, 0) + ' deg ' + fx(m, 2) + "' " + fx(s, 2) + '" ' + dir,
        'DECIMAL DEGREES      : ' + fx(decimal, 6),
        'Radians              : ' + fx(rad, 8),
        'Sign                 : ' + (sign < 0 ? 'negative (south / west)' : 'positive (north / east)'),
        '',
        'Round trip check     : ' + backD + ' deg ' + backM + "' " + fx(backS, 2) + '"',
        'Decimal minutes      : ' + fx(abs * 60, 4) + "'",
        'Decimal seconds      : ' + fx(abs * 3600, 2) + '"',
        '',
        'One degree           : 60 minutes = 3,600 seconds',
        'One minute of latitude: about 1,852 m (1 nautical mile)'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 48 */
  add({
    id: 'b17-earnings-per-share-calculator',
    group: GD,
    cat: 'math',
    name: 'Earnings Per Share Calculator',
    desc: 'Basic and diluted EPS with P/E, earnings yield and payout context.',
    fields: [
      { k: 'net', l: 'Net income', t: 'number', v: 1250000 },
      { k: 'pref', l: 'Preference dividends', t: 'number', v: 50000 },
      { k: 'shares', l: 'Weighted average shares', t: 'number', v: 400000 },
      { k: 'diluted', l: 'Diluted share count', t: 'number', v: 430000 },
      { k: 'price', l: 'Share price', t: 'number', v: 12 }
    ],
    run: (v) => {
      const net = N(v.net, 1250000);
      const pref = Math.max(0, N(v.pref, 50000));
      const shares = Math.max(1, N(v.shares, 400000));
      const diluted = Math.max(shares, N(v.diluted, 430000));
      const price = Math.max(0, N(v.price, 12));
      const common = net - pref;
      const basic = common / shares;
      const dil = common / diluted;
      const pe = basic !== 0 ? price / basic : 0;
      const yieldPct = price > 0 ? (basic / price) * 100 : 0;
      const dilution = basic !== 0 ? (1 - dil / basic) * 100 : 0;
      return join([
        'EPS SUMMARY',
        '',
        'Net income           : ' + money(net),
        'Preference dividends : ' + money(pref),
        'Income to ordinary   : ' + money(common),
        '',
        'Weighted shares      : ' + fx(shares, 0),
        'BASIC EPS            : ' + fx(basic, 4) + ' per share',
        'DILUTED EPS          : ' + fx(dil, 4) + ' per share',
        'Dilution impact      : ' + fx(dilution, 2) + ' %',
        '',
        'Share price          : ' + money(price),
        'P/E ratio            : ' + fx(pe, 2) + 'x',
        'Earnings yield       : ' + fx(yieldPct, 2) + ' %',
        'Market cap           : ' + money(price * shares),
        '',
        'EPS = (net income - preference dividends) / weighted shares',
        dilution > 5 ? 'Dilution above 5% — check options and convertibles.' : 'Dilution is modest.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 49 */
  add({
    id: 'b17-final-grade-calculator',
    group: GH,
    cat: 'math',
    name: 'Final Grade Calculator',
    desc: 'The score your final exam needs for a target course grade, plus score scenarios.',
    fields: [
      { k: 'current', l: 'Current grade (%)', t: 'number', v: 86 },
      { k: 'weight', l: 'Final exam weight (%)', t: 'number', v: 25 },
      { k: 'desired', l: 'Desired final grade (%)', t: 'number', v: 90 }
    ],
    run: (v) => {
      const current = clamp(N(v.current, 86), 0, 120);
      const weight = clamp(N(v.weight, 25), 1, 100) / 100;
      const desired = clamp(N(v.desired, 90), 0, 120);
      const needed = (desired - current * (1 - weight)) / weight;
      const maxPossible = current * (1 - weight) + 100 * weight;
      const scenarios = [0, 50, 75, 85, 95, 100].map((s) => '  Score ' + String(s).padStart(3, ' ') + '  ->  course ' + fx(current * (1 - weight) + s * weight, 2) + ' %');
      const achievable = needed <= 100;
      return join([
        'FINAL EXAM TARGET',
        '',
        'Current grade        : ' + fx(current, 2) + ' %',
        'Final weight         : ' + fx(weight * 100, 1) + ' %',
        'Desired course grade : ' + fx(desired, 2) + ' %',
        '',
        'SCORE NEEDED         : ' + fx(needed, 2) + ' %',
        achievable ? 'This is inside the reachable range.' : 'Not reachable — 100% on the final only gives ' + fx(maxPossible, 2) + ' %.',
        '',
        'Maximum possible     : ' + fx(maxPossible, 2) + ' %',
        'Minimum possible     : ' + fx(current * (1 - weight), 2) + ' %',
        'Cushion above pass   : ' + fx(needed - 60, 2) + ' points of 60%',
        '',
        'Scenarios',
        scenarios.join('\n'),
        '',
        'Weight check: current work already locks in ' + fx((1 - weight) * 100, 1) + '% of the course.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 50 */
  add({
    id: 'b17-flashcard-spaced-repetition-scheduler',
    group: GT,
    cat: 'math',
    name: 'Flashcard Spaced Repetition Scheduler',
    desc: 'Projects review dates for a deck using growing intervals from an ease factor.',
    fields: [
      { k: 'cards', l: 'Cards in deck', t: 'number', v: 20 },
      { k: 'start', l: 'First review date (YYYY-MM-DD)', t: 'text', v: '2027-01-02' },
      { k: 'ease', l: 'Ease factor', t: 'number', v: 2.5 },
      { k: 'first', l: 'First interval (days)', t: 'number', v: 1 },
      { k: 'rounds', l: 'Review rounds', t: 'number', v: 6 }
    ],
    run: (v) => {
      const cards = Math.max(1, Math.trunc(N(v.cards, 20)));
      const start = parseDate(v.start) || new Date();
      const ease = clamp(N(v.ease, 2.5), 1.3, 3.0);
      const first = clamp(N(v.first, 1), 0.5, 10);
      const rounds = clamp(Math.trunc(N(v.rounds, 6)), 1, 12);
      const rows = [];
      let interval = first;
      let cumulative = 0;
      for (let i = 1; i <= rounds; i += 1) {
        if (i > 1) interval = interval * ease;
        cumulative += interval;
        const when = new Date(start.getTime() + Math.round(cumulative) * DAY);
        rows.push('  R' + i + '  ' + iso(when) + '  ' + WD[when.getUTCDay()].slice(0, 3) + '  gap ' + fx(interval, 1) + ' d  due cards ' + cards);
      }
      const lastDate = new Date(start.getTime() + Math.round(cumulative) * DAY);
      const totalReviews = cards * rounds;
      return join([
        'SPACED REPETITION PLAN',
        '',
        'Deck                 : ' + cards + ' cards',
        'Start                : ' + fmtDate(start),
        'Ease factor          : ' + fx(ease, 2),
        'First interval       : ' + fx(first, 1) + ' days',
        '',
        'Review schedule',
        rows.join('\n'),
        '',
        'Final review date    : ' + fmtDate(lastDate),
        'Days covered         : ' + fx(cumulative, 0),
        'Reviews per round    : ' + cards,
        'Total card reviews   : ' + totalReviews,
        'Cards per day (spread): ' + fx(cards / Math.max(1, first), 1),
        '',
        'Fail a card and the interval resets to ' + fx(first, 1) + ' day(s); ease drops by 0.2.',
        'Answer 10+ cards a day to keep the queue honest.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 51 */
  add({
    id: 'b17-flip-gif',
    group: GD,
    cat: 'text',
    name: 'Flip GIF',
    desc: 'Mirror plan for an animated GIF: frame mapping, timing and pixel remap grid.',
    fields: [
      { k: 'width', l: 'Frame width (px)', t: 'number', v: 480 },
      { k: 'height', l: 'Frame height (px)', t: 'number', v: 270 },
      { k: 'frames', l: 'Frame count', t: 'number', v: 24 },
      { k: 'delay', l: 'Frame delay (ms)', t: 'number', v: 80 },
      { k: 'mode', l: 'Flip direction', t: 'select', v: 'h', opts: [{ v: 'h', l: 'Horizontal' }, { v: 'v', l: 'Vertical' }, { v: 'both', l: 'Both axes' }] },
      { k: 'disposal', l: 'Disposal method', t: 'select', v: '2', opts: [{ v: '1', l: 'Keep frame' }, { v: '2', l: 'Restore to background' }, { v: '3', l: 'Restore to previous' }] }
    ],
    run: (v) => {
      const W = clamp(Math.trunc(N(v.width, 480)), 1, 4000);
      const H = clamp(Math.trunc(N(v.height, 270)), 1, 4000);
      const frames = clamp(Math.trunc(N(v.frames, 24)), 1, 2000);
      const delay = clamp(Math.trunc(N(v.delay, 80)), 10, 5000);
      const mode = S(v.mode, 'h');
      const disposal = S(v.disposal, '2');
      const totals = frames * delay;
      const perFrameBytes = W * H * 4;
      const demo = [];
      const gw = 10;
      const gh = 4;
      const mark = (x, y, flipH, flipV) => {
        const sx = flipH ? gw - 1 - x : x;
        const sy = flipV ? gh - 1 - y : y;
        return sx === x && sy === y ? '#' : '+';
      };
      for (let y = 0; y < gh; y += 1) {
        let rowA = '';
        let rowB = '';
        for (let x = 0; x < gw; x += 1) {
          const on = (x + y) % 3 === 0 || x === 0 || y === 0;
          rowA += on ? '#' : '.';
          const sx = mode === 'h' || mode === 'both' ? gw - 1 - x : x;
          const sy = mode === 'v' || mode === 'both' ? gh - 1 - y : y;
          const srcOn = (sx + sy) % 3 === 0 || sx === 0 || sy === 0;
          rowB += srcOn ? '#' : '.';
        }
        demo.push(rowA + '   ->   ' + rowB);
      }
      const mapX = mode === 'h' || mode === 'both' ? "x' = " + (W - 1) + ' - x' : "x' = x";
      const mapY = mode === 'v' || mode === 'both' ? "y' = " + (H - 1) + ' - y' : "y' = y";
      return join([
        'GIF FLIP PLAN',
        '',
        'Source frames        : ' + frames + ' at ' + W + ' x ' + H + ' px',
        'Frame delay          : ' + delay + ' ms',
        'Loop duration        : ' + fx(totals / 1000, 2) + ' s  (GIF loop count 0 = forever)',
        'Disposal method      : ' + disposal + (disposal === '2' ? ' (clear to background each frame)' : disposal === '1' ? ' (leave in place)' : ' (restore previous)'),
        '',
        'Pixel mapping',
        '  ' + mapX,
        '  ' + mapY,
        '  Frame order unchanged: frame 0 stays frame 0.',
        '',
        'Output canvas        : ' + W + ' x ' + H + ' px (unchanged for a mirror)',
        'Palette              : ' + (W * H <= 65536 ? 'global table fits' : 'consider a local table per frame'),
        'Raw RGBA per frame   : ' + fx(perFrameBytes / 1024, 1) + ' KB',
        'Raw RGBA total       : ' + fx(perFrameBytes * frames / 1048576, 2) + ' MB before compression',
        'Transparent index    : keep the same index; flipping does not touch alpha.',
        '',
        'SELECTED PIXELS (left = source, right = result)',
        demo.join('\n'),
        '',
        'Encoding order: rewrite every frame with the new pixel order, keep the Graphic Control Extension delay at ' + delay + ' ms.',
        'Rewriting only the image data leaves the palette untouched, which keeps colours exactly the same.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 52 */
  add({
    id: 'b17-force-calculator',
    group: GD,
    cat: 'physics',
    name: 'Force Calculator',
    desc: 'Newton second law force from mass and acceleration, with friction and work output.',
    fields: [
      { k: 'mass', l: 'Mass (kg)', t: 'number', v: 1200 },
      { k: 'accel', l: 'Acceleration (m/s2)', t: 'number', v: 2.5 },
      { k: 'friction', l: 'Friction coefficient', t: 'number', v: 0.05 },
      { k: 'distance', l: 'Distance travelled (m)', t: 'number', v: 50 }
    ],
    run: (v) => {
      const m = Math.max(0.001, N(v.mass, 1200));
      const a = N(v.accel, 2.5);
      const mu = clamp(N(v.friction, 0.05), 0, 2);
      const d = Math.max(0, N(v.distance, 50));
      const g = 9.80665;
      const net = m * a;
      const weight = m * g;
      const friction = mu * weight;
      const applied = net + friction;
      const work = applied * d;
      const speed = Math.sqrt(2 * Math.abs(a) * d);
      return join([
        'FORCE ANALYSIS',
        '',
        'Mass                 : ' + fx(m, 2) + ' kg',
        'Acceleration         : ' + fx(a, 3) + ' m/s2',
        'Friction coefficient : ' + fx(mu, 3),
        '',
        'Net force (F = ma)   : ' + fx(net, 2) + ' N',
        'Weight (mg)          : ' + fx(weight, 1) + ' N',
        'Friction force       : ' + fx(friction, 2) + ' N',
        'Applied force needed : ' + fx(applied, 2) + ' N',
        '',
        'In kilonewtons       : ' + fx(applied / 1000, 3) + ' kN',
        'In pound-force       : ' + fx(applied * 0.2248089, 1) + ' lbf',
        'Work over ' + fx(d, 0) + ' m       : ' + fx(work, 0) + ' J  (' + fx(work / 1000, 2) + ' kJ)',
        'Speed after distance : ' + fx(speed * 3.6, 1) + ' km/h',
        '',
        'Frictionless case    : ' + fx(net, 2) + ' N',
        'Extra force lost to friction: ' + fx(friction, 2) + ' N (' + fx(net !== 0 ? friction / Math.abs(net) * 100 : 0, 1) + '% of net)',
        '',
        'Newton is 1 kg m/s2; 1 lbf = 4.4482 N.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 53 */
  add({
    id: 'b17-ftp-power-zones-calculator',
    group: GH,
    cat: 'physics',
    name: 'FTP Power Zones Calculator',
    desc: 'Seven cycling training zones in watts from functional threshold power.',
    fields: [
      { k: 'ftp', l: 'FTP (watts)', t: 'number', v: 250 },
      { k: 'weight', l: 'Rider weight (kg)', t: 'number', v: 72 }
    ],
    run: (v) => {
      const ftp = clamp(N(v.ftp, 250), 50, 700);
      const kg = clamp(N(v.weight, 72), 30, 200);
      const zones = [
        { n: 1, name: 'Active recovery', lo: 0, hi: 0.55, use: 'spinning out, recovery rides' },
        { n: 2, name: 'Endurance', lo: 0.56, hi: 0.75, use: 'long base miles, fat oxidation' },
        { n: 3, name: 'Tempo', lo: 0.76, hi: 0.90, use: 'sustained efforts, group rides' },
        { n: 4, name: 'Threshold', lo: 0.91, hi: 1.05, use: 'FTP intervals, 8-20 min blocks' },
        { n: 5, name: 'VO2 max', lo: 1.06, hi: 1.20, use: '3-5 min repeats' },
        { n: 6, name: 'Anaerobic', lo: 1.21, hi: 1.50, use: '30-90 s attacks' },
        { n: 7, name: 'Neuromuscular', lo: 1.51, hi: 3.00, use: 'sprints under 15 s' }
      ];
      const rows = zones.map((z) => '  Z' + z.n + '  ' + z.name.padEnd(16, ' ') + ' ' + String(Math.round(ftp * z.lo)).padStart(4, ' ') + '-' + String(Math.round(ftp * z.hi)).padStart(4, ' ') + ' W   ' + z.use);
      return join([
        'POWER ZONES',
        '',
        'FTP                  : ' + fx(ftp, 0) + ' W',
        'W/kg at FTP          : ' + fx(ftp / kg, 2) + ' W/kg',
        'Weight               : ' + fx(kg, 1) + ' kg',
        '',
        'Zone  Name             Watts              Purpose',
        rows.join('\n'),
        '',
        'Derived efforts',
        '  20 min test target : ' + fx(ftp / 0.95, 0) + ' W  (FTP / 0.95)',
        '  5 min power        : ' + fx(ftp * 1.12, 0) + ' W',
        '  1 min power        : ' + fx(ftp * 1.55, 0) + ' W',
        '  5 s sprint         : ' + fx(ftp * 3.2, 0) + ' W',
        '',
        'Zone 2 ceiling for easy days: ' + fx(ftp * 0.75, 0) + ' W — stay under it to keep the aerobic base honest.',
        'Category guide: under 2.5 W/kg recreational, 3.0-4.0 trained, 4.5+ competitive.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 54 */
  add({
    id: 'b17-fuel-efficiency-converter-mpg-l-100km-km-l',
    group: GH,
    cat: 'math',
    name: 'Fuel Efficiency Converter MPG L/100km km/L',
    desc: 'Converts between US mpg, UK mpg, litres per 100 km and kilometres per litre.',
    fields: [
      { k: 'value', l: 'Value', t: 'number', v: 30 },
      { k: 'unit', l: 'Unit of the value', t: 'select', v: 'mpg_us', opts: [{ v: 'mpg_us', l: 'Miles per US gallon' }, { v: 'mpg_uk', l: 'Miles per UK gallon' }, { v: 'l100', l: 'Litres per 100 km' }, { v: 'kmpl', l: 'Kilometres per litre' }] }
    ],
    run: (v) => {
      const x = Math.max(0.0001, N(v.value, 30));
      const unit = S(v.unit, 'mpg_us');
      let l100;
      if (unit === 'mpg_us') l100 = 235.214583 / x;
      else if (unit === 'mpg_uk') l100 = 282.480936 / x;
      else if (unit === 'kmpl') l100 = 100 / x;
      else l100 = x;
      const kmpl = 100 / l100;
      const mpgUs = 235.214583 / l100;
      const mpgUk = 282.480936 / l100;
      const mpgUsPerKm = mpgUs;
      return join([
        'FUEL ECONOMY CONVERSION',
        '',
        'Input                : ' + fx(x, 3) + ' ' + (unit === 'mpg_us' ? 'mpg (US)' : unit === 'mpg_uk' ? 'mpg (UK)' : unit === 'l100' ? 'L/100 km' : 'km/L'),
        '',
        'LITRES PER 100 KM    : ' + fx(l100, 2),
        'KILOMETRES PER LITRE : ' + fx(kmpl, 2),
        'MILES PER GALLON US  : ' + fx(mpgUs, 2),
        'MILES PER GALLON UK  : ' + fx(mpgUk, 2),
        '',
        'Gallons per 100 miles: ' + fx(100 / mpgUs, 2) + ' US gal',
        'Cost per 100 km      : at 1.50 per litre = ' + fx(l100 * 1.5, 2),
        'Cost per mile        : at 1.50 per litre = ' + fx((l100 / 100) * 1.5 / 0.621371, 3),
        '',
        'US gallon 3.785 L, UK gallon 4.546 L, mile 1.609 km.',
        'Lower L/100 km is better; higher mpg and km/L are better.',
        'Rule of thumb: ' + fx(mpgUsPerKm, 1) + ' mpg (US) is about ' + fx(l100, 1) + ' L/100 km.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 55 */
  add({
    id: 'b17-fuel-surcharge-calculator',
    group: GH,
    cat: 'math',
    name: 'Fuel Surcharge Calculator',
    desc: 'Fuel surcharge for a freight trip from diesel price movement and vehicle mileage.',
    fields: [
      { k: 'freight', l: 'Base freight charge', t: 'number', v: 1200 },
      { k: 'distance', l: 'Trip distance (km)', t: 'number', v: 450 },
      { k: 'mileage', l: 'Vehicle mileage (km per litre)', t: 'number', v: 4.5 },
      { k: 'basePrice', l: 'Base diesel price', t: 'number', v: 90 },
      { k: 'nowPrice', l: 'Current diesel price', t: 'number', v: 106 },
      { k: 'pass', l: 'Pass-through to customer (%)', t: 'number', v: 100 }
    ],
    run: (v) => {
      const freight = Math.max(0, N(v.freight, 1200));
      const dist = Math.max(0, N(v.distance, 450));
      const mileage = Math.max(0.1, N(v.mileage, 4.5));
      const basePrice = Math.max(0.01, N(v.basePrice, 90));
      const nowPrice = Math.max(0.01, N(v.nowPrice, 106));
      const pass = clamp(N(v.pass, 100), 0, 150);
      const litres = dist / mileage;
      const baseCost = litres * basePrice;
      const nowCost = litres * nowPrice;
      const delta = nowCost - baseCost;
      const surcharge = delta * (pass / 100);
      const total = freight + surcharge;
      const pct = freight > 0 ? (surcharge / freight) * 100 : 0;
      return join([
        'FUEL SURCHARGE',
        '',
        'Trip                 : ' + fx(dist, 0) + ' km at ' + fx(mileage, 2) + ' km/L',
        'Fuel used            : ' + fx(litres, 2) + ' litres',
        'Diesel price         : ' + fx(basePrice, 2) + ' -> ' + fx(nowPrice, 2) + '  (' + fx((nowPrice - basePrice) / basePrice * 100, 1) + '%)',
        '',
        'Fuel cost at base    : ' + fx(baseCost, 2),
        'Fuel cost now        : ' + fx(nowCost, 2),
        'Extra fuel cost      : ' + fx(delta, 2),
        'Pass-through         : ' + fx(pass, 0) + ' %',
        '',
        'SURCHARGE            : ' + fx(surcharge, 2),
        'Surcharge rate       : ' + fx(pct, 2) + ' % of freight',
        'TOTAL INVOICE        : ' + fx(total, 2),
        '',
        'Per km surcharge     : ' + fx(dist > 0 ? surcharge / dist : 0, 3),
        'Per litre surcharge  : ' + fx(litres > 0 ? surcharge / litres : 0, 3),
        '',
        delta < 0 ? 'Diesel fell below the base price, so the surcharge is a credit.' : 'Diesel rose above base, so the customer pays the difference.',
        'Recalculate whenever the published diesel price moves by more than 2%.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 56 */
  add({
    id: 'b17-gas-mileage-calculator',
    group: GH,
    cat: 'math',
    name: 'Gas Mileage Calculator',
    desc: 'Real fuel economy from a fill-up: distance and fuel into mpg, km/L and L/100 km.',
    fields: [
      { k: 'distance', l: 'Distance since last fill', t: 'number', v: 420 },
      { k: 'fuel', l: 'Fuel added', t: 'number', v: 32 },
      { k: 'units', l: 'Units', t: 'select', v: 'metric', opts: [{ v: 'metric', l: 'km and litres' }, { v: 'imperial', l: 'miles and US gallons' }] },
      { k: 'price', l: 'Price per litre / gallon', t: 'number', v: 1.5 }
    ],
    run: (v) => {
      const metric = S(v.units, 'metric') === 'metric';
      const distRaw = Math.max(0.1, N(v.distance, 420));
      const fuelRaw = Math.max(0.01, N(v.fuel, 32));
      const price = Math.max(0, N(v.price, 1.5));
      const km = metric ? distRaw : distRaw * 1.609344;
      const litres = metric ? fuelRaw : fuelRaw * 3.785411784;
      const kmpl = km / litres;
      const l100 = (litres / km) * 100;
      const mpgUs = kmpl * 3.785411784 / 1.609344;
      const mpgUk = kmpl * 4.54609 / 1.609344;
      const costPerFill = metric ? litres * price : fuelRaw * price;
      const costPerKm = costPerFill / km;
      const range = (litres > 0 ? kmpl : 0) * 50;
      return join([
        'FUEL ECONOMY',
        '',
        'Distance             : ' + fx(km, 1) + ' km',
        'Fuel used            : ' + fx(litres, 2) + ' litres',
        '',
        'KM PER LITRE         : ' + fx(kmpl, 2),
        'LITRES PER 100 KM    : ' + fx(l100, 2),
        'MILES PER GALLON US  : ' + fx(mpgUs, 2),
        'MILES PER GALLON UK  : ' + fx(mpgUk, 2),
        '',
        'Fill cost            : ' + fx(costPerFill, 2),
        'Cost per km          : ' + fx(costPerKm, 3),
        'Cost per 100 km      : ' + fx(costPerKm * 100, 2),
        'Estimated range (50 L tank): ' + fx(range, 0) + ' km',
        '',
        'Method: fill to full, drive, fill to full again. The second fill is the fuel actually burned.',
        l100 > 12 ? 'Thirsty: city traffic, short trips or a heavy right foot.' : 'Economy looks healthy for a mixed cycle.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 57 */
  add({
    id: 'b17-get-string-length',
    group: GT,
    cat: 'text',
    name: 'Get String Length',
    desc: 'UTF-16 length next to code points, grapheme clusters and UTF-8 bytes.',
    fields: [
      { k: 'text', l: 'String', t: 'textarea', v: 'SplitCraft Studio 👩‍💻 café' }
    ],
    run: (v) => {
      const s = S(v.text);
      const utf8Length = (str) => {
        let n = 0;
        for (let i = 0; i < str.length; i += 1) {
          const c = str.charCodeAt(i);
          if (c < 0x80) n += 1;
          else if (c < 0x800) n += 2;
          else if (c >= 0xd800 && c <= 0xdbff) { n += 4; i += 1; }
          else n += 3;
        }
        return n;
      };
      const cps = Array.from(s);
      let graphemes = cps.length;
      if (typeof Intl !== 'undefined' && Intl.Segmenter) {
        try {
          const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
          graphemes = Array.from(seg.segment(s)).length;
        } catch (e) {
          graphemes = cps.length;
        }
      }
      const hexes = cps.slice(0, 8).map((ch) => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'));
      return join([
        'STRING LENGTH',
        '',
        'Input                : ' + JSON.stringify(s),
        '',
        'JS length (.length)  : ' + s.length + ' UTF-16 code units',
        'Code points          : ' + cps.length,
        'Grapheme clusters    : ' + graphemes,
        'UTF-8 bytes          : ' + utf8Length(s),
        'ASCII only?          : ' + (/^[\x20-\x7E]*$/.test(s) ? 'yes' : 'no'),
        '',
        'Words                : ' + (s.match(/\S+/g) || []).length,
        'Lines                : ' + (s === '' ? 0 : s.split(/\r?\n/).length),
        'First characters     : ' + (hexes.length ? hexes.join(' ') : 'none'),
        '',
        'Emoji and flags use surrogate pairs, so .length counts them twice.',
        'Grapheme clusters are what a user sees as one character.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 58 */
  add({
    id: 'b17-grade-calculator',
    group: GH,
    cat: 'math',
    name: 'Grade Calculator',
    desc: 'Weighted course grade from assignment scores, with letter grade and GPA.',
    fields: [
      { k: 'entries', l: 'Rows: name, score %, weight %', t: 'textarea', v: 'Homework, 92, 20\nQuizzes, 85, 30\nMidterm, 78, 20\nProject, 95, 30' }
    ],
    run: (v) => {
      const rows = S(v.entries).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parsed = [];
      rows.forEach((r) => {
        const parts = r.split(',').map((p) => p.trim());
        if (parts.length < 3) return;
        const score = N(parts[1], NaN);
        const weight = N(parts[2], NaN);
        if (!Number.isFinite(score) || !Number.isFinite(weight)) return;
        parsed.push({ name: parts[0] || 'Item', score: score, weight: weight });
      });
      const totalWeight = parsed.reduce((a, p) => a + p.weight, 0);
      const weighted = parsed.reduce((a, p) => a + p.score * p.weight, 0);
      const grade = totalWeight > 0 ? weighted / totalWeight : 0;
      const letters = [[97, 'A+', 4.0], [93, 'A', 4.0], [90, 'A-', 3.7], [87, 'B+', 3.3], [83, 'B', 3.0], [80, 'B-', 2.7], [77, 'C+', 2.3], [73, 'C', 2.0], [70, 'C-', 1.7], [67, 'D+', 1.3], [63, 'D', 1.0], [60, 'D-', 0.7], [0, 'F', 0.0]];
      let letter = 'F';
      let gpa = 0;
      for (let i = 0; i < letters.length; i += 1) {
        if (grade >= letters[i][0]) { letter = letters[i][1]; gpa = letters[i][2]; break; }
      }
      const lines2 = parsed.map((p) => '  ' + p.name.padEnd(12, ' ') + ' score ' + String(p.score).padStart(5, ' ') + '  weight ' + String(p.weight).padStart(3, ' ') + '%  contributes ' + fx(p.score * p.weight / 100, 2));
      const best = parsed.slice().sort((a, b) => a.score - b.score)[0];
      return join([
        'COURSE GRADE',
        '',
        'WEIGHTED AVERAGE     : ' + fx(grade, 2) + ' %',
        'Letter grade         : ' + letter,
        'Grade points (4.0)   : ' + fx(gpa, 2),
        'Weights entered      : ' + fx(totalWeight, 1) + ' %' + (Math.abs(totalWeight - 100) > 0.5 ? '  (not 100 — normalised)' : ''),
        '',
        'Breakdown',
        lines2.length ? lines2.join('\n') : '  No valid rows found.',
        '',
        best ? 'Weakest item         : ' + best.name + ' at ' + fx(best.score, 1) + '% — fixing it moves the grade most.' : '',
        'Points to next grade : ' + (grade < 100 ? fx(((grade < 60 ? 60 : grade < 70 ? 70 : grade < 80 ? 80 : grade < 90 ? 90 : 97) - grade), 2) + ' points to the next band' : 'top band'),
        '',
        'Unweighted mean      : ' + fx(parsed.length ? parsed.reduce((a, p) => a + p.score, 0) / parsed.length : 0, 2) + ' %'
      ].filter((l) => l !== ''));
    }
  });

  /* ----------------------------------------------------------------- 59 */
  add({
    id: 'b17-graph-coloring-calculator',
    group: GD,
    cat: 'math',
    name: 'Graph Coloring Calculator',
    desc: 'Greedy vertex colouring that respects every edge, with a clique lower bound.',
    fields: [
      { k: 'edges', l: 'Edges (A-B per line)', t: 'textarea', v: 'A-B\nA-C\nB-C\nB-D\nC-D\nD-E\nE-F\nD-F' },
      { k: 'order', l: 'Vertex order', t: 'select', v: 'degree', opts: [{ v: 'degree', l: 'Highest degree first (Welsh-Powell)' }, { v: 'alpha', l: 'Alphabetical' }] }
    ],
    run: (v) => {
      const raw = S(v.edges).split(/[\r\n]+/).map((l) => l.trim()).filter(Boolean);
      const adj = {};
      const edgeList = [];
      raw.forEach((line) => {
        const parts = line.split(/[-–>,\s]+/).map((p) => p.trim()).filter(Boolean);
        if (parts.length < 2) return;
        const a = parts[0];
        const b = parts[1];
        if (a === b) return;
        if (!adj[a]) adj[a] = {};
        if (!adj[b]) adj[b] = {};
        if (adj[a][b]) return;
        adj[a][b] = true;
        adj[b][a] = true;
        edgeList.push([a, b]);
      });
      const verts = Object.keys(adj).sort();
      if (!verts.length) {
        return 'GRAPH COLORING\n\nNo edges were parsed. Use one edge per line, for example A-B.';
      }
      const degree = {};
      verts.forEach((x) => { degree[x] = Object.keys(adj[x]).length; });
      const ordered = verts.slice().sort((x, y) => {
        if (S(v.order, 'degree') === 'alpha') return x < y ? -1 : x > y ? 1 : 0;
        return degree[y] - degree[x] || (x < y ? -1 : 1);
      });
      const color = {};
      ordered.forEach((x) => {
        const used = {};
        Object.keys(adj[x]).forEach((nb) => {
          if (color[nb] !== undefined) used[color[nb]] = true;
        });
        let c = 1;
        while (used[c]) c += 1;
        color[x] = c;
      });
      const count = Math.max.apply(null, verts.map((x) => color[x]));
      const groups = {};
      verts.forEach((x) => {
        groups[color[x]] = (groups[color[x]] || []).concat(x);
      });
      let clashes = 0;
      edgeList.forEach((e) => { if (color[e[0]] === color[e[1]]) clashes += 1; });
      let clique = 1;
      if (verts.length <= 14) {
        const idx = {};
        verts.forEach((x, i) => { idx[x] = i; });
        for (let mask = 1; mask < (1 << verts.length); mask += 1) {
          let size = 0;
          let ok = true;
          const members = [];
          for (let i = 0; i < verts.length; i += 1) {
            if (mask & (1 << i)) { size += 1; members.push(verts[i]); }
          }
          if (size <= clique) continue;
          for (let i = 0; i < members.length && ok; i += 1) {
            for (let j = i + 1; j < members.length && ok; j += 1) {
              if (!adj[members[i]][members[j]]) ok = false;
            }
          }
          if (ok) clique = size;
        }
      } else {
        clique = Math.min(verts.length, degree[ordered[0]] + 1);
      }
      const colorRows = ordered.map((x) => '  ' + x.padEnd(4, ' ') + ' degree ' + String(degree[x]).padStart(2, ' ') + '  colour ' + color[x] + '   neighbours: ' + Object.keys(adj[x]).join(', '));
      const groupRows = Object.keys(groups).sort((a, b) => Number(a) - Number(b)).map((c) => '  Colour ' + c + ': ' + groups[c].join(', '));
      return join([
        'GRAPH COLORING',
        '',
        'Vertices             : ' + verts.length,
        'Edges                : ' + edgeList.length,
        'Order used           : ' + (S(v.order, 'degree') === 'alpha' ? 'alphabetical' : 'degree descending (Welsh-Powell)'),
        '',
        'COLOURS USED         : ' + count,
        'Clique lower bound   : ' + clique + '  (chromatic number is between ' + clique + ' and ' + count + ')',
        'Valid colouring?     : ' + (clashes === 0 ? 'yes, no edge joins equal colours' : 'no, ' + clashes + ' conflict(s)'),
        '',
        'Assignment',
        colorRows.join('\n'),
        '',
        'Colour classes',
        groupRows.join('\n'),
        '',
        'Maximum degree       : ' + degree[ordered[0]] + '  so ' + (degree[ordered[0]] + 1) + ' colours always suffice.',
        'Planar graphs need at most 4; bipartite graphs need at most 2.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 60 */
  const randBytes = (n) => {
    const out = new Array(n);
    let ok = false;
    try {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const arr = new Uint8Array(n);
        crypto.getRandomValues(arr);
        for (let i = 0; i < n; i += 1) out[i] = arr[i];
        ok = true;
      }
    } catch (e) {
      ok = false;
    }
    if (!ok) for (let i = 0; i < n; i += 1) out[i] = Math.floor(Math.random() * 256);
    return out;
  };
  const hex2 = (b) => b.toString(16).padStart(2, '0');
  const uuidV4 = () => {
    const b = randBytes(16);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = b.map(hex2).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };
  const uuidV7 = () => {
    const b = randBytes(16);
    const ms = Date.now();
    b[0] = Math.floor(ms / 1099511627776) & 0xff;
    b[1] = Math.floor(ms / 4294967296) & 0xff;
    b[2] = Math.floor(ms / 16777216) & 0xff;
    b[3] = Math.floor(ms / 65536) & 0xff;
    b[4] = Math.floor(ms / 256) & 0xff;
    b[5] = ms & 0xff;
    b[6] = (b[6] & 0x0f) | 0x70;
    b[8] = (b[8] & 0x3f) | 0x80;
    const h = b.map(hex2).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };

  add({
    id: 'b17-guid-uuid-generator',
    group: GD,
    cat: 'text',
    name: 'GUID UUID Generator',
    desc: 'Random v4 or time-ordered v7 identifiers with casing, braces and hyphen control.',
    fields: [
      { k: 'count', l: 'How many', t: 'number', v: 5 },
      { k: 'version', l: 'Version', t: 'select', v: 'v4', opts: [{ v: 'v4', l: 'v4 (random)' }, { v: 'v7', l: 'v7 (time ordered)' }] },
      { k: 'caseType', l: 'Letter case', t: 'select', v: 'lower', opts: [{ v: 'lower', l: 'Lowercase' }, { v: 'upper', l: 'Uppercase' }] },
      { k: 'hyphens', l: 'Hyphens', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'Keep' }, { v: 'no', l: 'Remove' }] },
      { k: 'braces', l: 'Braces', t: 'select', v: 'no', opts: [{ v: 'no', l: 'None' }, { v: 'curly', l: '{...}' }] }
    ],
    run: (v) => {
      const count = clamp(Math.trunc(N(v.count, 5)), 1, 50);
      const version = S(v.version, 'v4');
      const upper = S(v.caseType, 'lower') === 'upper';
      const keepHyphen = S(v.hyphens, 'yes') === 'yes';
      const braces = S(v.braces, 'no') === 'curly';
      const made = [];
      for (let i = 0; i < count; i += 1) {
        let id = version === 'v7' ? uuidV7() : uuidV4();
        if (!keepHyphen) id = id.split('-').join('');
        if (upper) id = id.toUpperCase();
        if (braces) id = '{' + id + '}';
        made.push('  ' + id);
      }
      return join([
        'IDENTIFIERS (' + version + ')',
        '',
        made.join('\n'),
        '',
        '---',
        'Generated            : ' + count,
        'Version              : ' + (version === 'v7' ? '7 — first 48 bits are a Unix millisecond stamp' : '4 — 122 random bits'),
        'Length               : ' + (keepHyphen ? 36 : 32) + ' characters' + (braces ? ' plus braces' : ''),
        'Entropy source       : crypto.getRandomValues when the browser allows it',
        '',
        version === 'v7' ? 'Sortable as text, because the timestamp comes first.' : 'Not sortable: v4 is pure randomness.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 61 */
  add({
    id: 'b17-hamster-power-calculator',
    group: GH,
    cat: 'physics',
    name: 'Hamster Power Calculator',
    desc: 'How many hamster-wheel runners an appliance needs, from torque and wheel speed.',
    fields: [
      { k: 'watts', l: 'Appliance power (W)', t: 'number', v: 60 },
      { k: 'mass', l: 'Hamster mass (g)', t: 'number', v: 100 },
      { k: 'diameter', l: 'Wheel diameter (cm)', t: 'number', v: 20 },
      { k: 'rpm', l: 'Wheel speed (rpm)', t: 'number', v: 60 },
      { k: 'eff', l: 'Drivetrain efficiency (%)', t: 'number', v: 85 }
    ],
    run: (v) => {
      const target = Math.max(0, N(v.watts, 60));
      const massKg = clamp(N(v.mass, 100), 20, 500) / 1000;
      const radius = clamp(N(v.diameter, 20), 5, 60) / 200;
      const rpm = clamp(N(v.rpm, 60), 5, 300);
      const eff = clamp(N(v.eff, 85), 10, 100) / 100;
      const mu = 0.3;
      const omega = 2 * Math.PI * rpm / 60;
      const torque = mu * massKg * 9.80665 * radius;
      const perHamster = torque * omega * eff;
      const count = perHamster > 0 ? Math.ceil(target / perHamster) : 0;
      const hamsterMass = count * massKg;
      return join([
        'HAMSTER POWER',
        '',
        'Load                 : ' + fx(target, 0) + ' W',
        'Hamster mass         : ' + fx(massKg * 1000, 0) + ' g',
        'Wheel diameter       : ' + fx(radius * 200, 1) + ' cm  (radius ' + fx(radius * 100, 2) + ' cm)',
        'Wheel speed          : ' + fx(rpm, 0) + ' rpm  (' + fx(omega, 2) + ' rad/s)',
        '',
        'Usable torque        : ' + fx(torque, 4) + ' N m  (mu = 0.3)',
        'Power per hamster    : ' + fx(perHamster, 4) + ' W',
        'Drivetrain efficiency: ' + fx(eff * 100, 0) + ' %',
        '',
        'HAMSTERS REQUIRED    : ' + count,
        'Total hamster mass   : ' + fx(hamsterMass, 2) + ' kg',
        'Hamster power rating : 1 hp = ' + fx(745.7 / Math.max(perHamster, 0.0001), 0) + ' hamsters',
        '',
        'P = torque x omega, with torque from wheel friction at mu = 0.3.',
        'Raise the wheel speed rather than the hamster count: power scales with rpm.',
        'No hamsters were harmed in this calculation.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 62 */
  const utf8Bytes = (s) => {
    const out = [];
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const c2 = s.charCodeAt(i + 1);
        const cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
        i += 1;
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  };
  const md5Of = (bytes) => {
    const len = bytes.length;
    const bitLen = len * 8;
    const total = (((len + 8) >> 6) + 1) * 64;
    const buf = new Uint8Array(total);
    for (let i = 0; i < len; i += 1) buf[i] = bytes[i];
    buf[len] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(total - 8, bitLen >>> 0, true);
    dv.setUint32(total - 4, Math.floor(bitLen / 4294967296), true);
    const S_SHIFT = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
    const K = [];
    for (let i = 0; i < 64; i += 1) K.push(Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296));
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let off = 0; off < total; off += 64) {
      const M = [];
      for (let j = 0; j < 16; j += 1) M.push(dv.getUint32(off + j * 4, true));
      let A = a0, B = b0, C = c0, D = d0;
      for (let i = 0; i < 64; i += 1) {
        let F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        const tmp = D;
        D = C;
        C = B;
        const sum = (A + F + K[i] + M[g]) >>> 0;
        B = (B + ((sum << S_SHIFT[i]) | (sum >>> (32 - S_SHIFT[i])))) >>> 0;
        A = tmp;
      }
      a0 = (a0 + A) >>> 0;
      b0 = (b0 + B) >>> 0;
      c0 = (c0 + C) >>> 0;
      d0 = (d0 + D) >>> 0;
    }
    return [a0, b0, c0, d0].map((w) => {
      let s = '';
      for (let i = 0; i < 4; i += 1) s += hex2((w >>> (i * 8)) & 0xff);
      return s;
    }).join('');
  };
  const CRC_TABLE = (() => {
    const t = [];
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t.push(c >>> 0);
    }
    return t;
  })();

  add({
    id: 'b17-hash-and-checksum',
    group: GD,
    cat: 'text',
    name: 'Hash And Checksum',
    desc: 'MD5 digest plus CRC32, Adler-32, FNV-1a and djb2 checksums of any text.',
    fields: [
      { k: 'text', l: 'Text to hash', t: 'textarea', v: 'The quick brown fox jumps over the lazy dog' },
      { k: 'newline', l: 'Normalise line endings', t: 'select', v: 'yes', opts: [{ v: 'yes', l: 'Convert CRLF to LF' }, { v: 'no', l: 'Leave as typed' }] }
    ],
    run: (v) => {
      const raw = S(v.text);
      const text = S(v.newline, 'yes') === 'yes' ? raw.replace(/\r\n/g, '\n') : raw;
      const bytes = utf8Bytes(text);
      let crc = 0xffffffff;
      for (let i = 0; i < bytes.length; i += 1) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
      const crc32 = ((crc ^ 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, '0');
      let s1 = 1, s2 = 0;
      for (let i = 0; i < bytes.length; i += 1) {
        s1 = (s1 + bytes[i]) % 65521;
        s2 = (s2 + s1) % 65521;
      }
      const adler = (((s2 << 16) | s1) >>> 0).toString(16).toUpperCase().padStart(8, '0');
      let fnv = 0x811c9dc5;
      for (let i = 0; i < bytes.length; i += 1) {
        fnv ^= bytes[i];
        fnv = Math.imul(fnv, 0x01000193) >>> 0;
      }
      let djb = 5381;
      for (let i = 0; i < bytes.length; i += 1) djb = ((djb << 5) + djb + bytes[i]) >>> 0;
      return join([
        'HASHES AND CHECKSUMS',
        '',
        'Input length         : ' + bytes.length + ' bytes (' + text.length + ' UTF-16 units)',
        '',
        'MD5                  : ' + md5Of(bytes),
        'CRC-32               : ' + crc32,
        'Adler-32             : ' + adler,
        'FNV-1a 32            : ' + fnv.toString(16).toUpperCase().padStart(8, '0'),
        'djb2                 : ' + djb.toString(16).toUpperCase().padStart(8, '0'),
        '',
        'MD5 is a 128-bit digest and is broken for security use.',
        'CRC-32 and Adler-32 catch transmission errors, not tampering.',
        'For passwords or signatures use a vetted library, not these values.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 63 */
  const mulberry = (seed) => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  add({
    id: 'b17-hashi-bridges-puzzle-generator',
    group: GD,
    cat: 'math',
    name: 'Hashi Bridges Puzzle Generator',
    desc: 'Seeded Hashi island grid with bridge counts and the matching solution board.',
    fields: [
      { k: 'cols', l: 'Grid columns of islands', t: 'number', v: 4 },
      { k: 'rows', l: 'Grid rows of islands', t: 'number', v: 3 },
      { k: 'density', l: 'Edge density (0-1)', t: 'number', v: 0.7 },
      { k: 'seed', l: 'Seed', t: 'number', v: 42 }
    ],
    run: (v) => {
      const cols = clamp(Math.trunc(N(v.cols, 4)), 2, 6);
      const rows = clamp(Math.trunc(N(v.rows, 3)), 2, 5);
      const density = clamp(N(v.density, 0.7), 0.3, 1);
      const seed = Math.trunc(N(v.seed, 42)) >>> 0;
      const rnd = mulberry(seed || 1);
      const H = {};
      const V = {};
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (c < cols - 1 && rnd() < density) H[r + ':' + c] = rnd() < 0.35 ? 2 : 1;
          if (r < rows - 1 && rnd() < density) V[r + ':' + c] = rnd() < 0.35 ? 2 : 1;
        }
      }
      const deg = {};
      const bump = (r, c, w) => {
        deg[r + ':' + c] = (deg[r + ':' + c] || 0) + w;
      };
      Object.keys(H).forEach((key) => {
        const [r, c] = key.split(':').map(Number);
        bump(r, c, H[key]);
        bump(r, c + 1, H[key]);
      });
      Object.keys(V).forEach((key) => {
        const [r, c] = key.split(':').map(Number);
        bump(r, c, V[key]);
        bump(r + 1, c, V[key]);
      });
      const live = {};
      Object.keys(deg).forEach((k) => { if (deg[k] > 0) live[k] = deg[k]; });
      const gw = cols * 2 - 1;
      const gh = rows * 2 - 1;
      const puzzle = [];
      const solution = [];
      for (let y = 0; y < gh; y += 1) {
        const prow = [];
        const srow = [];
        for (let x = 0; x < gw; x += 1) {
          prow.push(' .');
          srow.push(' .');
        }
        puzzle.push(prow);
        solution.push(srow);
      }
      Object.keys(live).forEach((key) => {
        const [r, c] = key.split(':').map(Number);
        puzzle[r * 2][c * 2] = ' ' + live[key];
        solution[r * 2][c * 2] = ' ' + live[key];
      });
      Object.keys(H).forEach((key) => {
        const [r, c] = key.split(':').map(Number);
        if (!live[r + ':' + c] || !live[r + ':' + (c + 1)]) return;
        solution[r * 2][c * 2 + 1] = H[key] === 2 ? ' =' : ' -';
      });
      Object.keys(V).forEach((key) => {
        const [r, c] = key.split(':').map(Number);
        if (!live[r + ':' + c] || !live[(r + 1) + ':' + c]) return;
        solution[r * 2 + 1][c * 2] = V[key] === 2 ? ' :' : ' |';
      });
      const islands = Object.keys(live).length;
      const bridges = Object.keys(H).reduce((a, k) => a + (live[k.split(':')[0] + ':' + k.split(':')[1]] && live[k.split(':')[0] + ':' + (Number(k.split(':')[1]) + 1)] ? H[k] : 0), 0)
        + Object.keys(V).reduce((a, k) => a + (live[k] && live[(Number(k.split(':')[0]) + 1) + ':' + k.split(':')[1]] ? V[k] : 0), 0);
      const sumDeg = Object.keys(live).reduce((a, k) => a + live[k], 0);
      return join([
        'HASHI BRIDGES PUZZLE',
        '',
        'Seed                 : ' + seed,
        'Grid                 : ' + rows + ' x ' + cols + ' island lattice',
        'Islands              : ' + islands,
        'Bridges in solution  : ' + bridges,
        'Degree sum check     : ' + sumDeg + '  (equals 2 x bridges = ' + (bridges * 2) + ')',
        '',
        'PUZZLE',
        puzzle.map((r) => r.join('')).join('\n'),
        '',
        'SOLUTION   ( - single  = double horizontal, | single  : double vertical )',
        solution.map((r) => r.join('')).join('\n'),
        '',
        'Rules to solve by hand: each island needs exactly its number of bridges,',
        'bridges run only horizontally or vertically, at most two per island pair,',
        'and no bridge may cross another.'
      ]);
    }
  });

  /* ----------------------------------------------------------------- 64 */
  const syllablesOf = (word) => {
    const w = S(word).toLowerCase().replace(/[^a-z]/g, '');
    if (!w) return 0;
    if (w.length <= 3) return 1;
    const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
    const m = trimmed.match(/[aeiouy]{1,2}/g);
    return m ? m.length : 1;
  };

  add({
    id: 'b17-hemingway-style-readability-editor',
    group: GT,
    cat: 'text',
    name: 'Hemingway Style Readability Editor',
    desc: 'Flesch, Fog, SMOG and ARI grades with long sentences, adverbs and passive flags.',
    fields: [
      { k: 'text', l: 'Draft text', t: 'textarea', v: 'Our team really wanted to ship the tool quickly, and because everyone was very excited about the deadline we decided to skip the final review and push the build straight to production without checking the numbers or asking anyone outside the group for feedback. The result was a mess. It took two days to repair and nobody liked the extra work.' },
      { k: 'longLimit', l: 'Long sentence threshold (words)', t: 'number', v: 25 }
    ],
    run: (v) => {
      const text = S(v.text);
      const longLimit = clamp(Math.trunc(N(v.longLimit, 25)), 10, 60);
      const wordList = text.match(/[A-Za-z0-9'’-]+/g) || [];
      const sentences = (text.match(/[^.!?]+[.!?]*/g) || []).map((s) => s.trim()).filter((s) => s.length > 1);
      const letters = (text.match(/[A-Za-z]/g) || []).length;
      const syll = wordList.reduce((a, w) => a + syllablesOf(w), 0);
      const complex = wordList.filter((w) => syllablesOf(w) >= 3).length;
      const wps = sentences.length ? wordList.length / sentences.length : 0;
      const spw = wordList.length ? syll / wordList.length : 0;
      const flesch = 206.835 - 1.015 * wps - 84.6 * spw;
      const fk = 0.39 * wps + 11.8 * spw - 15.59;
      const fog = sentences.length ? 0.4 * (wps + 100 * complex / wordList.length) : 0;
      const smog = sentences.length ? 1.043 * Math.sqrt(30 * complex / sentences.length) + 3.1291 : 0;
      const ari = wordList.length ? 4.71 * (letters / wordList.length) + 0.5 * wps - 21.43 : 0;
      const adverbs = (text.match(/\b[A-Za-z]+ly\b/g) || []).filter((w) => ['only', 'family', 'reply', 'supply', 'apply', 'early', 'holy', 'silly', 'fully', 'ally', 'fly', 'rely', 'july'].indexOf(w.toLowerCase()) === -1 || w.toLowerCase() === 'fully');
      const passive = (text.match(/\b(?:is|are|was|were|be|been|being)\s+\w+(?:ed|en)\b/gi) || []);
      const longSentences = sentences.filter((s) => (s.match(/[A-Za-z0-9'’-]+/g) || []).length > longLimit);
      const band = fk <= 5 ? 'Grade 4 and below — very easy' : fk <= 8 ? 'Grade 5-8 — plain English' : fk <= 12 ? 'Grade 9-12 — fairly hard' : 'Grade 13+ — college level';
      return join([
        'READABILITY REPORT',
        '',
        'Words                : ' + wordList.length,
        'Sentences            : ' + sentences.length,
        'Syllables            : ' + syll,
        'Complex words (3+)   : ' + complex,
        'Words per sentence   : ' + fx(wps, 1),
        'Syllables per word   : ' + fx(spw, 2),
        '',
        'SCORES',
        '  Flesch reading ease: ' + fx(flesch, 1) + '  (higher is easier; 60-70 is plain)',
        '  Flesch-Kincaid     : ' + fx(fk, 1) + '  -> ' + band,
        '  Gunning Fog        : ' + fx(fog, 1),
        '  SMOG               : ' + fx(smog, 1),
        '  Automated read.    : ' + fx(ari, 1),
        '',
        'FLAGS',
        '  Long sentences (' + longLimit + '+ words): ' + longSentences.length,
        longSentences.slice(0, 3).map((s, i) => '    ' + (i + 1) + '. "' + s.slice(0, 90) + (s.length > 90 ? '...' : '') + '"').join('\n'),
        '  Adverbs (-ly)      : ' + adverbs.length + (adverbs.length ? '  -> ' + adverbs.slice(0, 6).join(', ') : ''),
        '  Passive-ish phrases: ' + passive.length + (passive.length ? '  -> ' + passive.slice(0, 4).join(' | ') : ''),
        '',
        'FIXES',
        longSentences.length ? '  Split the longest sentences at the first "and" or comma.' : '  Sentence length is under control.',
        adverbs.length > wordList.length * 0.03 ? '  Cut about half the adverbs; use a stronger verb instead.' : '  Adverb use is lean.',
        passive.length ? '  Name the actor and use an active verb.' : '  Voice reads active.',
        complex > wordList.length * 0.15 ? '  Swap a few three-syllable words for shorter ones.' : '  Vocabulary load is reasonable.'
      ].filter((l) => l !== ''));
    }
  });

  /* ----------------------------------------------------------------- 65 */
  add({
    id: 'b17-hex-to-octal-converter',
    group: GT,
    cat: 'text',
    name: 'Hex To Octal Converter',
    desc: 'Hexadecimal to octal through binary grouping, with decimal and byte views.',
    fields: [
      { k: 'hex', l: 'Hex value', t: 'text', v: 'FF00A5' },
      { k: 'prefix', l: 'Octal prefix', t: 'select', v: '0o', opts: [{ v: '0o', l: '0o' }, { v: '0', l: '0' }, { v: '', l: 'None' }] }
    ],
    run: (v) => {
      const clean = S(v.hex).trim().replace(/^0x/i, '').replace(/^#/, '').replace(/[^0-9a-fA-F]/g, '');
      const hex = clean || '0';
      const value = BigInt('0x' + hex);
      const oct = value.toString(8);
      const bin = value.toString(2).padStart(Math.ceil(value.toString(2).length / 3) * 3, '0');
      const prefix = S(v.prefix, '0o');
      const bytes = hex.length % 2 === 0 ? hex.match(/.{2}/g) : hex.padStart(hex.length + 1, '0').match(/.{2}/g);
      const triples = bin.match(/.{3}/g) || [bin];
      return join([
        'HEX TO OCTAL',
        '',
        'Hex input            : 0x' + hex.toUpperCase(),
        'Digits               : ' + hex.length,
        'Bytes                : ' + bytes.join(' ') + '  (' + bytes.length + ')',
        '',
        'Binary               : ' + value.toString(2),
        'Grouped in threes    : ' + triples.join(' '),
        'OCTAL                : ' + prefix + oct,
        'DECIMAL              : ' + value.toString(10),
        '',
        'Octal digits         : ' + oct.length,
        'Round trip check     : 0x' + value.toString(16).toUpperCase(),
        '',
        'Every hex digit is four bits; regrouping the same bits in threes gives octal.',
        value > BigInt(255) ? 'Value exceeds one byte, so the octal form is wider than three digits.' : 'Fits in a single byte.'
      ]);
    }
  });
})();
