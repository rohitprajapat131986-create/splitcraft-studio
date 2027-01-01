(() => {
  'use strict';
  const { fmt, num, pair } = window.B10;
  const t = window.B10.t;

  pair('b10-tbsp-tsp', 'math', 'cook', 'Tablespoons to Teaspoons', 'Convert tablespoons to teaspoons.', 'tbsp', 'tsp', (x) => x * 3, (y) => y / 3, 'tsp = tbsp × 3');
  pair('b10-tsp-tbsp', 'math', 'cook', 'Teaspoons to Tablespoons', 'Convert teaspoons to tablespoons.', 'tsp', 'tbsp', (x) => x / 3, (y) => y * 3, 'tbsp = tsp / 3');
  pair('b10-cup-tbsp', 'math', 'cook', 'Cups to Tablespoons', 'Convert cups to tablespoons.', 'cup', 'tbsp', (x) => x * 16, (y) => y / 16, 'tbsp = cup × 16');
  pair('b10-tbsp-cup', 'math', 'cook', 'Tablespoons to Cups', 'Convert tablespoons to cups.', 'tbsp', 'cup', (x) => x / 16, (y) => y * 16, 'cup = tbsp / 16');
  pair('b10-cup-tsp', 'math', 'cook', 'Cups to Teaspoons', 'Convert cups to teaspoons.', 'cup', 'tsp', (x) => x * 48, (y) => y / 48, 'tsp = cup × 48');
  pair('b10-tsp-cup', 'math', 'cook', 'Teaspoons to Cups', 'Convert teaspoons to cups.', 'tsp', 'cup', (x) => x / 48, (y) => y * 48, 'cup = tsp / 48');
  pair('b10-pint-ml', 'math', 'cook', 'Pints to Milliliters', 'Convert US pints to mL.', 'pint', 'mL', (x) => x * 473.176473, (y) => y / 473.176473, 'mL = pint × 473.176473');
  pair('b10-ml-pint', 'math', 'cook', 'Milliliters to Pints', 'Convert mL to US pints.', 'mL', 'pint', (x) => x / 473.176473, (y) => y * 473.176473, 'pint = mL / 473.176473', 500);
  pair('b10-quart-l', 'math', 'cook', 'Quarts to Liters', 'Convert US quarts to liters.', 'quart', 'L', (x) => x * 0.946352946, (y) => y / 0.946352946, 'L = quart × 0.946352946');
  pair('b10-l-quart', 'math', 'cook', 'Liters to Quarts', 'Convert liters to US quarts.', 'L', 'quart', (x) => x / 0.946352946, (y) => y * 0.946352946, 'quart = L × 1.056688');
  pair('b10-gallon-ml', 'math', 'cook', 'US Gallons to Milliliters', 'Convert US gallons to mL.', 'gal', 'mL', (x) => x * 3785.411784, (y) => y / 3785.411784, 'mL = gal × 3785.411784');
  pair('b10-ml-gallon', 'math', 'cook', 'Milliliters to US Gallons', 'Convert mL to US gallons.', 'mL', 'gal', (x) => x / 3785.411784, (y) => y * 3785.411784, 'gal = mL / 3785.411784', 1000);
  pair('b10-c-f', 'math', 'cook', 'Oven °C to °F', 'Convert cooking temperature Celsius to Fahrenheit.', '°C', '°F', (x) => x * 9 / 5 + 32, (y) => (y - 32) * 5 / 9, '°F = °C × 9/5 + 32', 180);
  pair('b10-f-c', 'math', 'cook', 'Oven °F to °C', 'Convert cooking temperature Fahrenheit to Celsius.', '°F', '°C', (x) => (x - 32) * 5 / 9, (y) => y * 9 / 5 + 32, '°C = (°F − 32) × 5/9', 350);

  t('b10-recipe-scale', 'math', 'cook', 'Recipe Scaler', 'Scale ingredient quantities from one serving count to another.', [['from', 'Original servings', 4], ['to', 'Target servings', 6], ['qty', 'Ingredient quantity', 200]], (v) => {
    const f = num(v.from, 1) || 1, to = num(v.to, 1), q = num(v.qty, 0);
    const k = to / f;
    return `Multiplier: ×${fmt(k, 4)}\nScaled quantity: ${fmt(q * k, 3)}\nNew serving count: ${fmt(to, 0)}`;
  });

  t('b10-coffee-ratio', 'math', 'cook', 'Coffee Brew Ratio', 'Work out coffee grams for a target water volume.', [['water', 'Water (mL)', 300], ['ratio', 'Ratio 1 : x', 15]], (v) => {
    const w = num(v.water, 0), r = num(v.ratio, 15) || 15;
    return `Coffee: ${fmt(w / r, 2)} g\nWater: ${fmt(w, 0)} mL\nRatio 1:${fmt(r, 1)}\nApprox cups: ${fmt(w / 240, 2)}`;
  });

  t('b10-water-intake', 'math', 'cook', 'Daily Water Intake', 'Estimate daily water need from body weight and activity.', [['kg', 'Weight (kg)', 65], ['min', 'Activity (min/day)', 30]], (v) => {
    const kg = num(v.kg, 65), m = num(v.min, 0);
    const L = kg * 0.033 + (m / 30) * 0.35;
    return `Water per day: ${fmt(L, 2)} L\nGlasses (250 mL): ${fmt(L * 4, 1)}\nPer hour awake: ${fmt(L / 16, 3)} L`;
  });

  t('b10-butter-stick', 'math', 'cook', 'Butter Sticks Converter', 'Convert sticks of butter to grams, cups and tablespoons.', [['sticks', 'Sticks', 1]], (v) => {
    const s = num(v.sticks, 0);
    return `${fmt(s, 2)} sticks = ${fmt(s * 113.4, 1)} g\nCups: ${fmt(s * 0.5, 2)}\nTablespoons: ${fmt(s * 8, 1)}\nTeaspoons: ${fmt(s * 24, 1)}`;
  });

  t('b10-concrete-vol', 'math', 'build', 'Concrete Volume & Bags', 'Slab volume in m³ and cement bags at a nominal yield.', [['l', 'Length (m)', 3], ['w', 'Width (m)', 2], ['h', 'Thickness (m)', 0.15], ['bags', 'Cement bags per m³', 8]], (v) => {
    const vol = num(v.l, 0) * num(v.w, 0) * num(v.h, 0);
    const bags = vol * num(v.bags, 8);
    return `Volume: ${fmt(vol, 3)} m³\nWet volume (×1.54): ${fmt(vol * 1.54, 3)} m³\nCement bags (50 kg): ${fmt(bags, 2)}\nWater approx: ${fmt(bags * 25, 0)} L`;
  });

  t('b10-cement-plaster', 'math', 'build', 'Plaster Cement & Sand', 'Estimate cement bags and sand for wall plaster (1:4).', [['area', 'Area (m²)', 100], ['thk', 'Thickness (mm)', 12]], (v) => {
    const vol = num(v.area, 0) * (num(v.thk, 12) / 1000) * 1.33;
    const cement = (vol / 5) * 1440 / 50;
    return `Wet volume: ${fmt(vol, 3)} m³\nCement: ${fmt(cement, 2)} bags (50 kg)\nSand: ${fmt((vol * 4 / 5) * 35.31, 2)} cft\nWater: ${fmt(cement * 50 * 0.5, 0)} L`;
  });

  t('b10-bricks', 'math', 'build', 'Brick Count', 'How many bricks a wall needs, with wastage.', [['area', 'Wall area (m²)', 10], ['per', 'Bricks per m²', 55], ['waste', 'Wastage %', 5]], (v) => {
    const n = num(v.area, 0) * num(v.per, 55);
    return `Bricks needed: ${fmt(n * (1 + num(v.waste, 5) / 100), 0)}\nWithout wastage: ${fmt(n, 0)}\nMortar approx: ${fmt(num(v.area, 0) * 0.03, 3)} m³`;
  });

  t('b10-paint', 'math', 'build', 'Paint Requirement', 'Litres of paint for an area with multiple coats.', [['area', 'Area (m²)', 40], ['coats', 'Coats', 2], ['cov', 'Coverage (m²/L)', 10]], (v) => {
    const L = (num(v.area, 0) * num(v.coats, 1)) / (num(v.cov, 10) || 10);
    return `Paint needed: ${fmt(L, 2)} L\nBuckets (4 L): ${fmt(Math.ceil(L / 4), 0)}\nPainters tape approx: ${fmt(num(v.area, 0) * 0.35, 1)} m`;
  });

  t('b10-tiles', 'math', 'build', 'Tile & Box Calculator', 'Tiles needed for a room from tile size.', [['l', 'Room length (m)', 3], ['w', 'Room width (m)', 3], ['tw', 'Tile length (cm)', 60], ['th', 'Tile width (cm)', 60], ['waste', 'Wastage %', 10]], (v) => {
    const area = num(v.l, 0) * num(v.w, 0);
    const tile = (num(v.tw, 60) * num(v.th, 60)) / 10000;
    const n = tile > 0 ? area / tile : 0;
    return `Room area: ${fmt(area, 2)} m²\nTiles: ${fmt(Math.ceil(n * (1 + num(v.waste, 10) / 100)), 0)}\nBoxes (4 tiles): ${fmt(Math.ceil((n * (1 + num(v.waste, 10) / 100)) / 4), 0)}`;
  });

  t('b10-rebar-weight', 'math', 'build', 'Rebar Weight (TMT)', 'Unit and total weight of steel bars from bar diameter.', [['dia', 'Diameter (mm)', 12], ['len', 'Length per bar (m)', 12], ['qty', 'Bars', 10]], (v) => {
    const d = num(v.dia, 12);
    const perM = d * d / 162;
    return `Weight per metre: ${fmt(perM, 4)} kg\nPer bar: ${fmt(perM * num(v.len, 0), 3)} kg\nTotal: ${fmt(perM * num(v.len, 0) * num(v.qty, 1), 2)} kg (${fmt(perM * num(v.len, 0) * num(v.qty, 1) / 1000, 3)} t)`;
  });

  t('b10-steel-plate', 'math', 'build', 'Steel Plate Weight', 'Weight of a steel plate from dimensions.', [['l', 'Length (mm)', 1000], ['w', 'Width (mm)', 500], ['t', 'Thickness (mm)', 5]], (v) => {
    const kg = (num(v.l, 0) / 1000) * (num(v.w, 0) / 1000) * (num(v.t, 0) / 1000) * 7850;
    return `Weight: ${fmt(kg, 3)} kg`;
  });

  t('b10-wire-current', 'math', 'build', 'Load Current & Wire Size', 'Current from watts and the rough cable size to support it.', [['w', 'Load (W)', 2000], ['v', 'Voltage (V)', 230], ['pf', 'Power factor', 0.9]], (v) => {
    const I = num(v.w, 0) / ((num(v.v, 230) || 230) * (num(v.pf, 0.9) || 0.9));
    const size = [1, 1.5, 2.5, 4, 6, 10, 16].find((s) => s * 7.5 >= I) || 25;
    return `Current: ${fmt(I, 2)} A\nSuggested copper conductor: ${fmt(size, 1)} mm²\nBreaker: ${fmt(Math.ceil(I * 1.25), 0)} A`;
  });

  t('b10-voltage-drop', 'math', 'build', 'Voltage Drop (Copper)', 'Two-wire voltage drop over a run length.', [['i', 'Current (A)', 10], ['len', 'One-way length (m)', 30], ['a', 'Area (mm²)', 2.5]], (v) => {
    const drop = (2 * 0.0175 * num(v.len, 0) * num(v.i, 0)) / (num(v.a, 1) || 1);
    return `Drop: ${fmt(drop, 3)} V\nAt 230 V: ${fmt(drop / 230 * 100, 2)} %\n${drop / 230 > 0.05 ? 'Too high — use a thicker cable.' : 'Within 5% limit.'}`;
  });

  t('b10-load-power', 'math', 'build', 'Volts × Amps to kW & kVA', 'Apparent and real power from voltage, current and power factor.', [['v', 'Voltage (V)', 230], ['i', 'Current (A)', 10], ['pf', 'Power factor', 0.8]], (v) => {
    const kva = num(v.v, 0) * num(v.i, 0) / 1000;
    const kw = kva * num(v.pf, 0.8);
    return `Apparent power: ${fmt(kva, 3)} kVA\nReal power: ${fmt(kw, 3)} kW\nUnits (kWh) per hour: ${fmt(kw, 3)}`;
  });

  t('b10-battery-backup', 'math', 'build', 'Battery Backup Time', 'How long an inverter battery runs a load.', [['ah', 'Battery Ah', 150], ['v', 'Battery voltage (V)', 12], ['w', 'Load (W)', 300], ['eff', 'Efficiency (0-1)', 0.85]], (v) => {
    const hrs = (num(v.ah, 0) * num(v.v, 0) * num(v.eff, 0.85)) / Math.max(1, num(v.w, 1));
    return `Runtime: ${fmt(hrs, 2)} hours\nUsable energy: ${fmt(num(v.ah, 0) * num(v.v, 0) * num(v.eff, 0.85) / 1000, 3)} kWh`;
  });

  t('b10-solar-size', 'math', 'build', 'Solar Panel Sizing', 'Panels needed for a daily kWh need.', [['kwh', 'Daily use (kWh)', 5], ['sun', 'Peak sun hours', 4.5], ['loss', 'System loss %', 15]], (v) => {
    const kw = num(v.kwh, 0) / ((num(v.sun, 4.5) || 4.5) * (1 - num(v.loss, 15) / 100));
    return `System size: ${fmt(kw, 2)} kW\nPanels (550 W): ${fmt(Math.ceil(kw * 1000 / 550), 0)}\nMonthly generation: ${fmt(kw * num(v.sun, 4.5) * 30, 0)} kWh`;
  });

  t('b10-inverter-size', 'math', 'build', 'Inverter VA Sizing', 'Recommended inverter VA for your load.', [['w', 'Load (W)', 800], ['pf', 'Power factor', 0.8], ['surge', 'Surge factor', 1.5]], (v) => {
    const pf = num(v.pf, 0.8) || 0.8;
    return `Continuous VA: ${fmt(num(v.w, 0) / pf, 0)}\nSurge VA: ${fmt(num(v.w, 0) * num(v.surge, 1.5) / pf, 0)}\nRecommended inverter: ${fmt(Math.ceil((num(v.w, 0) / pf) / 100) * 100, 0)} VA`;
  });

  t('b10-ac-tonnage', 'math', 'build', 'AC Tonnage Advisor', 'Rough AC tonnage for a room size.', [['l', 'Room length (ft)', 12], ['w', 'Room width (ft)', 10], ['h', 'Ceiling (ft)', 10]], (v) => {
    const cuft = num(v.l, 0) * num(v.w, 0) * num(v.h, 10);
    const tons = cuft / 1000;
    return `Room volume: ${fmt(cuft, 0)} cu ft\nEstimate: ${fmt(tons, 2)} ton\nNearest size: ${tons <= 1 ? '1.0 ton' : tons <= 1.5 ? '1.5 ton' : tons <= 2 ? '2.0 ton' : '2.0+ ton / 2 ACs'}`;
  });

  t('b10-btu-room', 'math', 'build', 'Room BTU Estimator', 'Cooling BTU from floor area and occupancy.', [['area', 'Area (ft²)', 120], ['people', 'People', 2], ['sun', 'Sunny room (0/1)', 1]], (v) => {
    const btu = num(v.area, 0) * 25 + num(v.people, 0) * 400 + num(v.sun, 0) * 1000;
    return `BTU needed: ${fmt(btu, 0)}\n≈ ${fmt(btu / 12000, 2)} tons\nWatts: ${fmt(btu / 3.412, 0)} W`;
  });

  t('b10-water-tank', 'math', 'build', 'Water Tank Sizing', 'Tank capacity for a household.', [['people', 'People', 4], ['lpcd', 'Litres per person/day', 135], ['days', 'Buffer days', 2]], (v) => {
    const L = num(v.people, 0) * num(v.lpcd, 135) * (num(v.days, 2) || 1);
    return `Capacity: ${fmt(L, 0)} L\nIn litres: ${fmt(L / 1000, 2)} kL\nTank size (L): ${fmt(Math.ceil(L / 500) * 500, 0)}`;
  });

  t('b10-roof-slope', 'math', 'build', 'Roof Slope & Pitch', 'Slope percent, angle and pitch ratio from rise and run.', [['rise', 'Rise', 3], ['run', 'Run', 12]], (v) => {
    const r = num(v.rise, 0), run = num(v.run, 1) || 1;
    const deg = Math.atan(r / run) * 180 / Math.PI;
    return `Slope: ${fmt(r / run * 100, 2)} %\nAngle: ${fmt(deg, 2)}°\nPitch: ${fmt(r / run * 12, 1)}:12`;
  });

  t('b10-board-feet', 'math', 'build', 'Board Feet Calculator', 'Lumber volume in board feet.', [['l', 'Length (in)', 96], ['w', 'Width (in)', 6], ['th', 'Thickness (in)', 1], ['qty', 'Pieces', 5]], (v) => {
    const bf = (num(v.l, 0) * num(v.w, 0) * num(v.th, 0) / 144) * num(v.qty, 1);
    return `Board feet: ${fmt(bf, 2)}\nVolume: ${fmt(bf * 0.00236, 4)} m³\nCubic feet: ${fmt(bf / 12, 3)}`;
  });

  t('b10-ply-sheets', 'math', 'build', 'Plywood Sheet Count', '8×4 plywood sheets for an area with wastage.', [['area', 'Area (ft²)', 200], ['waste', 'Wastage %', 10]], (v) => {
    const sheets = Math.ceil((num(v.area, 0) * (1 + num(v.waste, 10) / 100)) / 32);
    return `Sheets (8×4 ft = 32 ft²): ${fmt(sheets, 0)}\nTotal area: ${fmt(num(v.area, 0), 0)} ft²`;
  });

  const D = (s) => { const d = new Date(s); return isNaN(d.getTime()) ? null : d; };
  const iso = (d) => d.toISOString().slice(0, 10);

  t('b10-days-between', 'math', 'date', 'Days Between Dates', 'Exact days between two dates.', [['a', 'Start date', '2027-01-01', 'text'], ['b', 'End date', '2027-12-31', 'text']], (v) => {
    const a = D(v.a), b = D(v.b);
    if (!a || !b) return 'Enter valid dates (YYYY-MM-DD)';
    const days = Math.round((b - a) / 86400000);
    return `Days: ${fmt(days, 0)}\nWeeks: ${fmt(days / 7, 2)}\nMonths (approx): ${fmt(days / 30.44, 2)}\nYears (approx): ${fmt(days / 365.25, 3)}`;
  });

  t('b10-add-days', 'math', 'date', 'Add / Subtract Days', 'Shift a date by a number of days.', [['d', 'Date', '2027-01-01', 'text'], ['n', 'Days (+/−)', 30]], (v) => {
    const d = D(v.d);
    if (!d) return 'Enter a valid date (YYYY-MM-DD)';
    d.setDate(d.getDate() + Math.round(num(v.n, 0)));
    return `New date: ${iso(d)}\nWeekday: ${d.toLocaleDateString('en-IN', { weekday: 'long' })}`;
  });

  t('b10-age-exact', 'math', 'date', 'Exact Age Calculator', 'Age in years, months and days.', [['dob', 'Date of birth', '1998-05-15', 'text'], ['on', 'On date', '2027-01-01', 'text']], (v) => {
    const a = D(v.dob), b = D(v.on);
    if (!a || !b || b < a) return 'Enter valid dates';
    let y = b.getFullYear() - a.getFullYear(), m = b.getMonth() - a.getMonth(), d = b.getDate() - a.getDate();
    if (d < 0) { m--; d += new Date(b.getFullYear(), b.getMonth(), 0).getDate(); }
    if (m < 0) { y--; m += 12; }
    return `Age: ${y} years, ${m} months, ${d} days\nTotal days: ${fmt(Math.round((b - a) / 86400000), 0)}`;
  });

  t('b10-leap-year', 'math', 'date', 'Leap Year Checker', 'Is a year a leap year, and when is the next one.', [['y', 'Year', 2027]], (v) => {
    const y = Math.round(num(v.y, 2027));
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    let nx = y + 1; while (!((nx % 4 === 0 && nx % 100 !== 0) || nx % 400 === 0)) nx++;
    return `${y} is ${leap ? 'a leap year' : 'not a leap year'}\nNext leap year: ${nx}`;
  });

  t('b10-week-number', 'math', 'date', 'ISO Week Number', 'ISO week number of a date.', [['d', 'Date', '2027-01-01', 'text']], (v) => {
    const d = D(v.d); if (!d) return 'Enter a valid date';
    const t2 = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dn = t2.getUTCDay() || 7;
    t2.setUTCDate(t2.getUTCDate() + 4 - dn);
    const y0 = new Date(Date.UTC(t2.getUTCFullYear(), 0, 1));
    const wk = Math.ceil((((t2 - y0) / 86400000) + 1) / 7);
    return `ISO week: ${wk} of ${t2.getUTCFullYear()}`;
  });

  t('b10-day-of-year', 'math', 'date', 'Day of Year & Weekday', 'Which day number of the year a date is.', [['d', 'Date', '2027-01-01', 'text']], (v) => {
    const d = D(v.d); if (!d) return 'Enter a valid date';
    const start = new Date(d.getFullYear(), 0, 0);
    const day = Math.floor((d - start) / 86400000);
    const total = ((d.getFullYear() % 4 === 0 && d.getFullYear() % 100 !== 0) || d.getFullYear() % 400 === 0) ? 366 : 365;
    return `Day ${day} of ${total}\nWeekday: ${d.toLocaleDateString('en-IN', { weekday: 'long' })}\nDays left in year: ${total - day}`;
  });

  t('b10-workdays', 'math', 'date', 'Working Days Between', 'Count weekdays (Mon–Fri) between two dates.', [['a', 'Start', '2027-01-01', 'text'], ['b', 'End', '2027-01-31', 'text']], (v) => {
    const a = D(v.a), b = D(v.b);
    if (!a || !b || b < a) return 'Enter valid dates (start before end)';
    let n = 0; const cur = new Date(a);
    while (cur <= b) { const w = cur.getDay(); if (w !== 0 && w !== 6) n++; cur.setDate(cur.getDate() + 1); }
    return `Working days: ${fmt(n, 0)}\nCalendar days: ${fmt(Math.round((b - a) / 86400000) + 1, 0)}`;
  });

  t('b10-epoch-date', 'math', 'date', 'Unix Epoch to Date', 'Turn a Unix timestamp into a readable date.', [['s', 'Seconds since epoch', 1767225600]], (v) => {
    const s = num(v.s, 0);
    const d = new Date(s * 1000);
    if (isNaN(d.getTime())) return 'Invalid timestamp';
    return `UTC: ${d.toISOString()}\nLocal: ${d.toLocaleString('en-IN')}\nMillis: ${s * 1000}`;
  });

  t('b10-date-epoch', 'math', 'date', 'Date to Unix Epoch', 'Convert a date into Unix seconds.', [['d', 'Date', '2027-01-01', 'text']], (v) => {
    const d = D(v.d); if (!d) return 'Enter a valid date';
    return `Unix seconds: ${Math.floor(d.getTime() / 1000)}\nUnix millis: ${d.getTime()}`;
  });

  t('b10-tz-diff', 'math', 'date', 'World Clock Time Difference', 'Time difference between two cities (fixed standard offsets).', [['a', 'City A', 'ist', 'select', [['ist', 'India (UTC+5:30)'], ['dubai', 'Dubai (UTC+4)'], ['london', 'London (UTC+0)'], ['newyork', 'New York (UTC-5)'], ['la', 'Los Angeles (UTC-8)'], ['tokyo', 'Tokyo (UTC+9)'], ['sydney', 'Sydney (UTC+11)'], ['singapore', 'Singapore (UTC+8)']]], ['b', 'City B', 'london', 'select', [['ist', 'India (UTC+5:30)'], ['dubai', 'Dubai (UTC+4)'], ['london', 'London (UTC+0)'], ['newyork', 'New York (UTC-5)'], ['la', 'Los Angeles (UTC-8)'], ['tokyo', 'Tokyo (UTC+9)'], ['sydney', 'Sydney (UTC+11)'], ['singapore', 'Singapore (UTC+8)']]]], (v) => {
    const off = { ist: 5.5, dubai: 4, london: 0, newyork: -5, la: -8, tokyo: 9, sydney: 11, singapore: 8 };
    const a = off[v.a], b = off[v.b];
    if (a == null || b == null) return 'Pick two cities from the list';
    const diff = b - a;
    const rel = diff === 0 ? 'at the same time' : (diff > 0 ? 'ahead by ' + fmt(diff, 2) + ' h' : 'behind by ' + fmt(-diff, 2) + ' h');
    return `Difference: ${fmt(Math.abs(diff), 2)} hours\n${v.b} is ${rel} than ${v.a}`;
  });

  t('b10-days-until', 'math', 'date', 'Days Until / Countdown', 'How many days are left until a date.', [['d', 'Target date', '2027-12-31', 'text']], (v) => {
    const d = D(v.d); if (!d) return 'Enter a valid date';
    const now = new Date();
    const days = Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    return days > 0 ? `${days} days to go\nWeeks: ${fmt(days / 7, 2)}` : `${Math.abs(days)} days ago`;
  });
})();
