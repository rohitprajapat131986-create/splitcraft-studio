(() => {
  'use strict';
  const { fmt, num } = window.B10;
  const t = window.B10.t;
  const day = 86400000;
  const D = (s) => { const d = new Date(s); return isNaN(d.getTime()) ? null : d; };
  const iso = (d) => d.toISOString().slice(0, 10);
  const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  // ---------- pregnancy & baby ----------
  t('b11-due-date', 'math', 'health', 'Pregnancy Due Date (LMP)', 'Estimated due date from last menstrual period and cycle length.', [['lmp', 'First day of last period', '2026-10-01', 'text'], ['cycle', 'Cycle length (days)', 28]], (v) => {
    const d = D(v.lmp); if (!d) return 'Enter a valid date (YYYY-MM-DD)';
    const due = addD(d, 280 + (num(v.cycle, 28) - 28));
    return `Estimated due date: ${iso(due)}\nConception approx: ${iso(addD(d, 14 + (num(v.cycle, 28) - 28)))}\nThis is an estimate — confirm with your doctor.`;
  });

  t('b11-ovulation', 'math', 'health', 'Ovulation & Fertile Window', 'Ovulation day and fertile days from last period.', [['lmp', 'First day of last period', '2026-12-20', 'text'], ['cycle', 'Cycle length (days)', 28]], (v) => {
    const d = D(v.lmp); if (!d) return 'Enter a valid date';
    const c = num(v.cycle, 28) || 28;
    const ov = addD(d, c - 14);
    return `Ovulation approx: ${iso(ov)}\nFertile window: ${iso(addD(ov, -5))} to ${iso(addD(ov, 1))}\nNext period due: ${iso(addD(d, c))}`;
  });

  t('b11-preg-week', 'math', 'health', 'Pregnancy Week Today', 'How many weeks along you are from your LMP.', [['lmp', 'First day of last period', '2026-10-01', 'text'], ['today', 'Today', '2027-01-01', 'text']], (v) => {
    const a = D(v.lmp), b = D(v.today); if (!a || !b) return 'Enter valid dates';
    const days = Math.floor((b - a) / day);
    return `You are ${Math.floor(days / 7)} weeks ${days % 7} days\nTrimester: ${days < 91 ? '1st' : days < 182 ? '2nd' : '3rd'}\nDays remaining: ${280 - days}`;
  });

  t('b11-gest-age', 'math', 'health', 'Gestational Age', 'Weeks and days of gestation between two dates.', [['lmp', 'LMP date', '2026-10-01', 'text'], ['on', 'On date', '2027-01-15', 'text']], (v) => {
    const a = D(v.lmp), b = D(v.on); if (!a || !b) return 'Enter valid dates';
    const days = Math.floor((b - a) / day);
    return `Gestational age: ${Math.floor(days / 7)}w ${days % 7}d\nTotal days: ${days}`;
  });

  t('b11-preg-weight', 'math', 'health', 'Pregnancy Weight Gain Range', 'Recommended total gain band by pre-pregnancy BMI.', [['w', 'Pre-pregnancy weight (kg)', 58], ['h', 'Height (cm)', 162]], (v) => {
    const w = num(v.w, 0), h = num(v.h, 162) / 100;
    if (!h) return 'Enter height in cm';
    const bmi = w / (h * h);
    const band = bmi < 18.5 ? '12.5-18 kg' : bmi < 25 ? '11.5-16 kg' : bmi < 30 ? '7-11.5 kg' : '5-9 kg';
    return `Pre-pregnancy BMI: ${fmt(bmi, 1)}\nRecommended total gain: ${band}\n(General guidance only — your doctor may advise differently.)`;
  });

  t('b11-ivf-due', 'math', 'health', 'IVF Due Date', 'Due date from embryo transfer date.', [['date', 'Transfer date', '2026-11-01', 'text'], ['embryo', 'Embryo age', '5', 'select', [['3', 'Day 3'], ['5', 'Day 5'], ['6', 'Day 6']]]], (v) => {
    const d = D(v.date); if (!d) return 'Enter a valid date';
    return `Estimated due date: ${iso(addD(d, 266 - num(v.embryo, 5)))}`;
  });

  t('b11-child-bmi', 'math', 'health', 'Child & Teen BMI', 'BMI value for a child, with a note on percentile charts.', [['w', 'Weight (kg)', 25], ['h', 'Height (cm)', 125], ['age', 'Age (years)', 8]], (v) => {
    const h = num(v.h, 0) / 100; if (!h) return 'Enter height in cm';
    const bmi = num(v.w, 0) / (h * h);
    return `BMI: ${fmt(bmi, 1)}\nFor a ${fmt(num(v.age, 0), 0)}-year-old, percentile matters more than the number — check a growth chart or your paediatrician.`;
  });

  t('b11-baby-sleep', 'math', 'health', 'Baby Sleep Hours by Age', 'Suggested total sleep in a day for a baby or toddler.', [['m', 'Age (months)', 6]], (v) => {
    const m = num(v.m, 0);
    const r = m < 1 ? '14-17 h' : m < 4 ? '12-16 h' : m < 12 ? '12-16 h' : m < 24 ? '11-14 h' : '10-13 h';
    return `Suggested total sleep: ${r} per 24 hours (including naps)`;
  });

  // ---------- medical calculators ----------
  t('b11-bsa', 'math', 'health', 'Body Surface Area', 'Mosteller and Du Bois BSA formulas.', [['w', 'Weight (kg)', 70], ['h', 'Height (cm)', 170]], (v) => {
    const w = num(v.w, 0), h = num(v.h, 0);
    if (w <= 0 || h <= 0) return 'Enter weight and height';
    return `Mosteller: ${fmt(Math.sqrt(w * h / 3600), 3)} m²\nDu Bois: ${fmt(0.007184 * Math.pow(w, 0.425) * Math.pow(h, 0.725), 3)} m²`;
  });

  t('b11-creat-clear', 'math', 'health', 'Creatinine Clearance (Cockcroft-Gault)', 'Estimated CrCl for dosing.', [['age', 'Age (years)', 40], ['w', 'Weight (kg)', 70], ['cr', 'Serum creatinine (mg/dL)', 1], ['sex', 'Sex', 'm', 'select', [['m', 'Male'], ['f', 'Female']]]], (v) => {
    const cr = num(v.cr, 1); if (cr <= 0) return 'Enter serum creatinine';
    let c = ((140 - num(v.age, 40)) * num(v.w, 70)) / (72 * cr);
    if (v.sex === 'f') c *= 0.85;
    return `Estimated CrCl: ${fmt(c, 1)} mL/min\n(Estimate only — adjust for body weight/clinical status.)`;
  });

  t('b11-bun-creat', 'math', 'health', 'BUN : Creatinine Ratio', 'BUN to creatinine ratio.', [['bun', 'BUN (mg/dL)', 14], ['cr', 'Creatinine (mg/dL)', 1]], (v) => {
    const cr = num(v.cr, 0); if (cr <= 0) return 'Enter creatinine';
    return `Ratio: ${fmt(num(v.bun, 0) / cr, 1)}:1`;
  });

  t('b11-corr-sodium', 'math', 'health', 'Corrected Sodium', 'Sodium corrected for high glucose.', [['na', 'Measured sodium (mEq/L)', 130], ['glu', 'Glucose (mg/dL)', 400]], (v) => {
    const na = num(v.na, 0), glu = num(v.glu, 0);
    return `Corrected sodium: ${fmt(na + 0.016 * Math.max(0, glu - 100), 1)} mEq/L`;
  });

  t('b11-a1c-glucose', 'math', 'health', 'HbA1c ↔ Average Glucose', 'Convert HbA1c % to estimated average glucose and back.', [['a1c', 'HbA1c (%)', 7], ['glu', 'Avg glucose (mg/dL)', 154]], (v) => {
    const a = num(v.a1c, 7), g = num(v.glu, 154);
    return `HbA1c ${fmt(a, 1)}% ≈ eAG ${fmt(28.7 * a - 46.7, 0)} mg/dL\nGlucose ${fmt(g, 0)} mg/dL ≈ HbA1c ${fmt((g + 46.7) / 28.7, 1)}%`;
  });

  t('b11-glucose-conv', 'math', 'health', 'Blood Sugar mg/dL ↔ mmol/L', 'Convert blood sugar units.', [['v', 'Value', 100], ['from', 'Unit', 'mgdl', 'select', [['mgdl', 'mg/dL'], ['mmol', 'mmol/L']]]], (v) => {
    const x = num(v.v, 0);
    return v.from === 'mmol' ? `${fmt(x, 2)} mmol/L = ${fmt(x * 18.0182, 1)} mg/dL` : `${fmt(x, 1)} mg/dL = ${fmt(x / 18.0182, 2)} mmol/L`;
  });

  t('b11-bp-cat', 'math', 'health', 'Blood Pressure Category', 'Classify a reading (ACC/AHA categories).', [['sys', 'Systolic (mmHg)', 120], ['dia', 'Diastolic (mmHg)', 80]], (v) => {
    const s = num(v.sys, 0), d = num(v.dia, 0);
    const cat = s >= 180 || d >= 120 ? 'Hypertensive crisis' : s >= 140 || d >= 90 ? 'Stage 2' : s >= 130 || d >= 80 ? 'Stage 1' : s >= 120 ? 'Elevated' : 'Normal';
    return `Category: ${cat}\n(One reading is not a diagnosis.)`;
  });

  t('b11-blood-compat', 'math', 'health', 'Blood Type Compatibility', 'Red-cell compatibility between donor and recipient.', [['donor', 'Donor', 'O-', 'select', [['O-', 'O−'], ['O+', 'O+'], ['A-', 'A−'], ['A+', 'A+'], ['B-', 'B−'], ['B+', 'B+'], ['AB-', 'AB−'], ['AB+', 'AB+']]], ['rec', 'Recipient', 'AB+', 'select', [['O-', 'O−'], ['O+', 'O+'], ['A-', 'A−'], ['A+', 'A+'], ['B-', 'B−'], ['B+', 'B+'], ['AB-', 'AB−'], ['AB+', 'AB+']]]], (v) => {
    const d = { 'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], 'O+': ['O+', 'A+', 'B+', 'AB+'], 'A-': ['A-', 'A+', 'AB-', 'AB+'], 'A+': ['A+', 'AB+'], 'B-': ['B-', 'B+', 'AB-', 'AB+'], 'B+': ['B+', 'AB+'], 'AB-': ['AB-', 'AB+'], 'AB+': ['AB+'] };
    const ok = (d[v.donor] || []).indexOf(v.rec) !== -1;
    return ok ? `${v.donor} can donate to ${v.rec} (red cells)` : `${v.donor} cannot donate to ${v.rec} (red cells)`;
  });

  t('b11-dose', 'math', 'health', 'Weight-Based Dose', 'Medicine amount per dose from mg/kg.', [['w', 'Weight (kg)', 20], ['mgkg', 'Dose (mg/kg)', 10], ['times', 'Times per day', 3]], (v) => {
    const per = num(v.w, 0) * num(v.mgkg, 0);
    return `Per dose: ${fmt(per, 1)} mg\nPer day: ${fmt(per * num(v.times, 1), 1)} mg\n(Check against the product label — this is a calculation aid only.)`;
  });

  t('b11-alcohol-cal', 'math', 'health', 'Alcohol Calorie Estimate', 'Approximate calories from standard drinks.', [['n', 'Drinks', 2], ['type', 'Type', 'beer', 'select', [['beer', 'Beer (330 mL) ~140'], ['wine', 'Wine (150 mL) ~125'], ['spirit', 'Spirit (30 mL) ~97'], ['cocktail', 'Cocktail ~200']]]], (v) => {
    const map = { beer: 140, wine: 125, spirit: 97, cocktail: 200 };
    return `Approx calories: ${fmt(num(v.n, 0) * (map[v.type] || 100), 0)} kcal`;
  });

  t('b11-caffeine-half', 'math', 'health', 'Caffeine Half-Life', 'How much caffeine is left after some hours.', [['mg', 'Caffeine (mg)', 200], ['half', 'Half-life (hours)', 5], ['hrs', 'Hours later', 4]], (v) => {
    const h = num(v.half, 5) || 5;
    return `Remaining: ${fmt(num(v.mg, 0) * Math.pow(0.5, num(v.hrs, 0) / h), 1)} mg\nAfter ${fmt(h, 1)} h: half, after ${fmt(h * 2, 1)} h: a quarter`;
  });

  t('b11-hrr', 'math', 'health', 'Heart Rate Recovery', 'Peak HR minus 1-minute recovery HR.', [['peak', 'Peak HR (bpm)', 160], ['min1', '1-minute HR (bpm)', 125]], (v) => {
    const d = num(v.peak, 0) - num(v.min1, 0);
    return `1-minute recovery: ${fmt(d, 0)} bpm\n${d >= 12 ? 'Normal recovery' : 'Low recovery — worth discussing with a doctor over time'}`;
  });

  t('b11-steps-dist', 'math', 'health', 'Steps to Distance', 'Distance covered for a step count.', [['steps', 'Steps', 10000], ['h', 'Height (cm)', 165]], (v) => {
    const stride = num(v.h, 165) * 0.415 / 100;
    const km = num(v.steps, 0) * stride / 1000;
    return `Stride approx: ${fmt(stride * 100, 0)} cm\nDistance: ${fmt(km, 2)} km\nMiles: ${fmt(km * 0.621371, 2)}`;
  });

  t('b11-bf-calories', 'math', 'health', 'Breastfeeding Calorie Needs', 'Extra daily calories while breastfeeding.', [['kg', 'Weight (kg)', 60], ['months', 'Months postpartum', 3]], (v) => {
    const extra = num(v.months, 3) < 6 ? '330-400' : '400-500';
    return `Extra calories: ${extra} kcal/day\n(Base needs stay around your pre-pregnancy requirement.)`;
  });

  // ---------- sports ----------
  t('b11-cricket-rr', 'math', 'sport', 'Cricket Run Rate', 'Runs per over, and required rate to chase.', [['runs', 'Runs scored', 120], ['overs', 'Overs faced', 20], ['target', 'Target (0 = ignore)', 0]], (v) => {
    const o = num(v.overs, 0); if (o <= 0) return 'Enter overs';
    let out = `Run rate: ${fmt(num(v.runs, 0) / o, 2)} rpo`;
    const tgt = num(v.target, 0);
    if (tgt > 0) out += `\nNeeded: ${fmt(Math.max(0, tgt - num(v.runs, 0)), 0)} runs from ${fmt(o, 1)} overs`;
    return out;
  });

  t('b11-cricket-sr', 'math', 'sport', 'Batting Strike Rate', 'Runs per 100 balls faced.', [['runs', 'Runs', 45], ['balls', 'Balls faced', 30]], (v) => {
    const b = num(v.balls, 0); if (b <= 0) return 'Enter balls faced';
    return `Strike rate: ${fmt(num(v.runs, 0) / b * 100, 1)}`;
  });

  t('b11-bowl-econ', 'math', 'sport', 'Bowling Economy', 'Runs conceded per over.', [['runs', 'Runs conceded', 24], ['overs', 'Overs bowled', 4]], (v) => {
    const o = num(v.overs, 0); if (o <= 0) return 'Enter overs';
    return `Economy: ${fmt(num(v.runs, 0) / o, 2)} rpo`;
  });

  t('b11-era', 'math', 'sport', 'Baseball ERA', 'Earned run average over innings pitched.', [['er', 'Earned runs', 3], ['ip', 'Innings pitched', 7]], (v) => {
    const ip = num(v.ip, 0); if (ip <= 0) return 'Enter innings';
    return `ERA: ${fmt(num(v.er, 0) * 9 / ip, 2)}`;
  });

  t('b11-golf-hcp', 'math', 'sport', 'Golf Handicap Estimate', 'Rough handicap from scores and course rating.', [['avg', 'Average score', 86], ['rating', 'Course rating', 71.5], ['slope', 'Slope rating', 125]], (v) => {
    const sl = num(v.slope, 113) || 113;
    return `Handicap index: ${fmt((num(v.avg, 0) - num(v.rating, 0)) * 113 / sl, 1)}`;
  });

  t('b11-rugby-points', 'math', 'sport', 'Rugby Score Builder', 'Build a score from tries, conversions, penalties and drop goals.', [['tries', 'Tries', 3], ['conv', 'Conversions', 2], ['pen', 'Penalties', 1], ['drop', 'Drop goals', 0]], (v) => {
    const s = num(v.tries, 0) * 5 + num(v.conv, 0) * 2 + num(v.pen, 0) * 3 + num(v.drop, 0) * 3;
    return `Total points: ${fmt(s, 0)}`;
  });

  t('b11-tennis-grip', 'math', 'sport', 'Tennis Grip Size', 'Grip size from hand length in inches.', [['len', 'Hand length (inches)', 7]], (v) => {
    const l = num(v.len, 7);
    return `Suggested grip: ${fmt(Math.round((l * 2 + 0.25) * 8) / 8, 2)} (L${l < 6.5 ? '0' : l < 7 ? '1' : l < 7.5 ? '2' : l < 8 ? '3' : '4'})`;
  });

  t('b11-swim-pace', 'math', 'sport', 'Swimming Pace & SWOLF', 'Pace per 100 m and SWOLF from lengths underwater.', [['dist', 'Distance (m)', 1500], ['min', 'Time (minutes)', 30], ['strokes', 'Strokes per length', 18], ['sec', 'Seconds per length', 45]], (v) => {
    const d = num(v.dist, 0); if (d <= 0) return 'Enter distance';
    const per = num(v.min, 0) * 60 / d * 100;
    return `Pace: ${fmt(Math.floor(per / 60), 0)}:${String(Math.floor(per % 60)).padStart(2, '0')} per 100 m\nSWOLF: ${fmt(num(v.strokes, 0) + num(v.sec, 0), 0)}`;
  });

  t('b11-tri-pace', 'math', 'sport', 'Triathlon Pace Planner', 'Average speed and projected times for swim, bike and run.', [['swim', 'Swim (m)', 1500], ['bike', 'Bike (km)', 40], ['run', 'Run (km)', 10], ['hours', 'Total time (hours)', 3]], (v) => {
    const h = num(v.hours, 3); if (h <= 0) return 'Enter total time';
    return `Swim: ${fmt(num(v.swim, 0) / 100 / h * 0.2, 1)} min/100m (if split evenly)\nBike: ${fmt(num(v.bike, 0) / h, 1)} km/h\nRun: ${fmt(h * 60 / (num(v.run, 1) || 1), 1)} min/km\n(Even split view only.)`;
  });

  t('b11-climb-grade', 'math', 'sport', 'Climbing Grade Converter', 'Map between YDS and V-scale bouldering grades.', [['g', 'Grade', 'v4', 'select', [['v0', 'V0 ≈ 5.10a'], ['v1', 'V1 ≈ 5.10b/c'], ['v2', 'V2 ≈ 5.10d/11a'], ['v3', 'V3 ≈ 5.11b/c'], ['v4', 'V4 ≈ 5.11d/12a'], ['v5', 'V5 ≈ 5.12b/c'], ['v6', 'V6 ≈ 5.12d'], ['v7', 'V7 ≈ 5.13a/b'], ['v8', 'V8 ≈ 5.13c/d']]]], (v) => {
    const map = { v0: '5.10a', v1: '5.10b/c', v2: '5.10d/11a', v3: '5.11b/c', v4: '5.11d/12a', v5: '5.12b/c', v6: '5.12d', v7: '5.13a/b', v8: '5.13c/d' };
    return `${String(v.g).toUpperCase()} ≈ YDS ${map[v.g] || '—'}\n(Grades vary by gym and rock type.)`;
  });

  // ---------- pets ----------
  t('b11-dog-age', 'math', 'pet', 'Dog Age in Human Years', 'Modern size-adjusted dog age estimate.', [['age', 'Dog age (years)', 3], ['size', 'Size', 'med', 'select', [['small', 'Small (<10 kg)'], ['med', 'Medium (10-25 kg)'], ['large', 'Large (>25 kg)']]]], (v) => {
    const a = num(v.age, 0);
    const y = a <= 0 ? 0 : a * (v.size === 'small' ? 4.5 : v.size === 'med' ? 5.5 : 6.5);
    return `Approx human age: ${fmt(y, 0)} years (first two dog years count more)`;
  });

  t('b11-cat-age', 'math', 'pet', 'Cat Age in Human Years', 'Classic cat age conversion.', [['age', 'Cat age (years)', 2]], (v) => {
    const a = num(v.age, 0);
    const h = a <= 1 ? a * 15 : a <= 2 ? 15 + (a - 1) * 9 : 24 + (a - 2) * 4;
    return `Approx human age: ${fmt(h, 0)} years`;
  });

  t('b11-dog-food', 'math', 'pet', 'Dog Food Portion per Day', 'Daily food grams/cups from weight and activity.', [['kg', 'Weight (kg)', 15], ['act', 'Activity', 'normal', 'select', [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']]]], (v) => {
    const f = v.act === 'low' ? 25 : v.act === 'high' ? 45 : 35;
    const g = num(v.kg, 0) * f;
    return `Per day: ${fmt(g, 0)} g\nCups (approx 110 g/cup): ${fmt(g / 110, 2)}\nSplit into 2-3 meals`;
  });

  t('b11-cat-calories', 'math', 'pet', 'Cat Daily Calories', 'Resting calorie estimate for a cat.', [['kg', 'Weight (kg)', 4], ['neutered', 'Neutered (0/1)', 1]], (v) => {
    const kcal = 70 * Math.pow(Math.max(1, num(v.kg, 4)), 0.75) * (num(v.neutered, 1) ? 1.2 : 1.4);
    return `Daily calories: ${fmt(kcal, 0)} kcal\n(Ask your vet before changing diet.)`;
  });

  t('b11-puppy-weight', 'math', 'pet', 'Puppy Adult Weight Predictor', 'Rough adult weight from current weight and age.', [['w', 'Current weight (kg)', 6], ['weeks', 'Age (weeks)', 14]], (v) => {
    const wk = num(v.weeks, 0); if (wk <= 0) return 'Enter age in weeks';
    const growth = wk < 16 ? 2.2 : wk < 26 ? 1.5 : 1.2;
    return `Estimated adult weight: ${fmt(num(v.w, 0) * growth, 1)} kg\n(Depends heavily on breed and size.)`;
  });

  t('b11-dog-pregnancy', 'math', 'pet', 'Dog Pregnancy Calendar', 'Whelping date and weekly milestones from mating date.', [['d', 'Mating date', '2026-12-01', 'text']], (v) => {
    const d = D(v.d); if (!d) return 'Enter a valid date';
    return `Due (whelping) date: ${iso(addD(d, 63))}\nX-ray/ultrasound window: ${iso(addD(d, 45))} to ${iso(addD(d, 55))}\nWeek 6: ${iso(addD(d, 42))} · Week 8: ${iso(addD(d, 56))}`;
  });

  t('b11-aquarium', 'math', 'pet', 'Aquarium Volume & Stocking', 'Tank litres and rough fish capacity.', [['l', 'Length (cm)', 60], ['w', 'Width (cm)', 30], ['h', 'Height (cm)', 36]], (v) => {
    const L = num(v.l, 0) * num(v.w, 0) * num(v.h, 0) / 1000;
    return `Volume: ${fmt(L, 1)} L (${fmt(L * 0.264172, 1)} gal)\nRough stocking: ${fmt(L / 10, 0)} cm of small fish total\nHeater: ${fmt(Math.max(25, Math.round(L * 1.5 / 25) * 25), 0)} W approx`;
  });

  t('b11-aq-heater', 'math', 'pet', 'Aquarium Heater Wattage', 'Heater size from tank volume and temperature rise.', [['l', 'Tank (litres)', 100], ['room', 'Room temp (°C)', 22], ['target', 'Target temp (°C)', 26]], (v) => {
    const diff = Math.max(0, num(v.target, 26) - num(v.room, 22));
    const w = num(v.l, 0) * (0.5 + diff * 0.25);
    return `Suggested heater: ${fmt(Math.max(25, Math.round(w / 25) * 25), 0)} W\nTemperature rise: ${fmt(diff, 1)} °C`;
  });

  t('b11-horse-hay', 'math', 'pet', 'Horse Hay per Day', 'Hay weight for a horse at 1.5-2% of body weight.', [['kg', 'Body weight (kg)', 500]], (v) => {
    const w = num(v.kg, 0);
    return `Hay per day: ${fmt(w * 0.015, 1)} - ${fmt(w * 0.02, 1)} kg\nPer month: ${fmt(w * 0.015 * 30, 0)} - ${fmt(w * 0.02 * 30, 0)} kg`;
  });

  t('b11-crate-size', 'math', 'pet', 'Pet Crate Size Finder', 'Crate length and height from your pet measurements.', [['len', 'Pet length (nose to tail base, cm)', 55], ['h', 'Height (floor to head, cm)', 45]], (v) => {
    return `Crate length: ${fmt(num(v.len, 0) + 8, 0)} cm\nCrate height: ${fmt(num(v.h, 0) + 10, 0)} cm\nWidth: ${fmt(num(v.len, 0) * 0.8, 0)} cm approx`;
  });

  // ---------- student ----------
  t('b11-gpa', 'math', 'study', 'GPA Calculator', 'Weighted GPA from grade:credits pairs.', [['list', 'grade:credits, comma separated', 'A:4, B:3, B:3, A:2', 'text']], (v) => {
    const map = { 'A+': 4, A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, 'C-': 1.7, D: 1, F: 0 };
    const rows = String(v.list || '').split(',').map((s) => s.split(':')).filter((p) => p.length === 2);
    if (!rows.length) return 'Enter like A:4, B:3';
    let pts = 0, cr = 0;
    for (const [g, c] of rows) { const gp = map[g.trim().toUpperCase()]; const cc = parseFloat(c); if (gp == null || !Number.isFinite(cc)) return 'Unknown grade or credits in: ' + g + ':' + c; pts += gp * cc; cr += cc; }
    if (cr <= 0) return 'Credits must be positive';
    return `Weighted GPA: ${fmt(pts / cr, 2)}\nTotal credits: ${fmt(cr, 1)}`;
  });

  t('b11-cgpa-pct', 'math', 'study', 'CGPA ↔ Percentage', 'Convert CGPA to percentage and back (common Indian formula).', [['cgpa', 'CGPA (out of 10)', 8.2], ['pct', 'Percentage', 78]], (v) => {
    return `CGPA ${fmt(num(v.cgpa, 0), 2)} → ${fmt(num(v.cgpa, 0) * 9.5, 1)} %\nPercentage ${fmt(num(v.pct, 0), 1)} → CGPA ${fmt(num(v.pct, 0) / 9.5, 2)}`;
  });

  t('b11-weighted-grade', 'math', 'study', 'Weighted Grade Calculator', 'Overall grade from scores and their weights.', [['scores', 'Scores (comma separated)', '80, 92, 75', 'text'], ['weights', 'Weights % (comma separated)', '30, 30, 40', 'text']], (v) => {
    const s = String(v.scores || '').split(/[,\s]+/).map(parseFloat).filter(Number.isFinite);
    const w = String(v.weights || '').split(/[,\s]+/).map(parseFloat).filter(Number.isFinite);
    if (!s.length || s.length !== w.length) return 'Give the same number of scores and weights';
    const tw = w.reduce((a, b) => a + b, 0);
    if (tw <= 0) return 'Weights must be positive';
    const g = s.reduce((a, x, i) => a + x * w[i], 0) / tw;
    return `Weighted grade: ${fmt(g, 2)}%\nTotal weight: ${fmt(tw, 0)}%`;
  });

  t('b11-final-needed', 'math', 'study', 'Final Exam Grade Needed', 'What you need on the final to hit your target grade.', [['current', 'Current grade %', 78], ['weight', 'Final exam weight %', 30], ['target', 'Target grade %', 85]], (v) => {
    const w = num(v.weight, 30) / 100;
    if (w <= 0) return 'Exam weight must be above 0';
    const need = (num(v.target, 0) - num(v.current, 0) * (1 - w)) / w;
    return `Final exam score needed: ${fmt(need, 1)}%\n${need > 100 ? 'Not achievable with this weight.' : need <= 0 ? 'Already secured.' : 'Go get it.'}`;
  });

  t('b11-score-grade', 'math', 'study', 'Test Score to Grade', 'Percentage and letter grade from marks.', [['got', 'Marks obtained', 78], ['total', 'Total marks', 100]], (v) => {
    const tot = num(v.total, 0); if (tot <= 0) return 'Enter total marks';
    const p = num(v.got, 0) / tot * 100;
    const g = p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : p >= 50 ? 'E' : 'F';
    return `Percentage: ${fmt(p, 2)}%\nLetter grade: ${g}`;
  });

  t('b11-sat-act', 'math', 'study', 'SAT ↔ ACT Concordance', 'Rough SAT / ACT score conversion.', [['score', 'Score', 1200], ['from', 'From', 'sat', 'select', [['sat', 'SAT (400-1600)'], ['act', 'ACT (1-36)']]]], (v) => {
    const x = num(v.score, 0);
    if (v.from === 'act') return `ACT ${fmt(x, 0)} ≈ SAT ${fmt(Math.round((x * 53.3 + 230) / 10) * 10, 0)}`;
    return `SAT ${fmt(x, 0)} ≈ ACT ${fmt(Math.max(1, Math.min(36, (x - 230) / 53.3)), 0)}`;
  });

  t('b11-sigfigs', 'math', 'study', 'Significant Figures Rounder', 'Round a number to a set number of significant figures.', [['n', 'Number', 3.14159], ['sf', 'Significant figures', 3]], (v) => {
    const x = num(v.n, 0), sf = Math.max(1, Math.min(12, Math.round(num(v.sf, 3))));
    if (x === 0) return '0';
    const r = Number(x.toPrecision(sf));
    return `${x} to ${sf} sig figs = ${r}`;
  });
})();
