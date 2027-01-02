(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------- formatting helpers ---------- */
  const nf = (x, d = 1) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return '0';
    const a = Math.abs(r);
    if (a !== 0 && (a >= 1e12 || a < 1e-6)) return r.toExponential(3);
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const pad2 = (x) => String(Math.trunc(Math.abs(Number(x) || 0))).padStart(2, '0');
  const head = (t) => String(t) + '\n' + '='.repeat(clamp(String(t).length, 10, 62));
  const sub = (t) => String(t) + '\n' + '-'.repeat(clamp(String(t).length, 8, 62));
  const kv = (k, val, w = 30) => {
    const s = String(k);
    return (s.length >= w ? s + '  ' : s.padEnd(w)) + String(val);
  };
  const row = (cells, widths) => cells.map((c, i) => {
    const raw = widths[i] == null ? 10 : widths[i];
    const w = Math.abs(raw);
    const s = String(c == null ? '' : c);
    return raw < 0 ? s.padEnd(w).slice(0, Math.max(w, s.length)) : s.padStart(w);
  }).join('  ').replace(/\s+$/, '');
  const bar = (f, w = 20) => {
    const x = clamp(Number(f) || 0, 0, 1);
    const n = Math.round(x * w);
    return '[' + '#'.repeat(n) + '.'.repeat(w - n) + ']';
  };
  const pct = (x, d = 1) => nf((Number(x) || 0) * 100, d) + '%';
  const mmss = (mins) => {
    const t = Math.max(0, Math.round(Number(mins) || 0));
    return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60);
  };

  /* ---------- date / clock helpers (UTC so results never drift) ---------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const mkDate = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
  const okD = (d) => d instanceof Date && Number.isFinite(d.getTime());
  const parseDay = (s) => {
    const p = String(s == null ? '' : s).trim().split(/[^0-9]+/).filter(Boolean).map(Number);
    if (p.length < 3) return null;
    let y, m, d;
    if (p[0] > 31) { y = p[0]; m = p[1]; d = p[2]; }
    else if (p[2] > 31) { m = p[0]; d = p[1]; y = p[2]; }
    else return null;
    if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const t = mkDate(y, m, d);
    if (t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
    return t;
  };
  const isoStr = (d) => (!okD(d) ? '' : d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()));
  const dstr = (d) => (!okD(d) ? 'invalid date'
    : DAY[d.getUTCDay()] + ', ' + pad2(d.getUTCDate()) + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear());
  const shortD = (d) => (!okD(d) ? '-' : pad2(d.getUTCDate()) + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear());
  const addDays = (d, n) => new Date(d.getTime() + Math.round(Number(n) || 0) * 86400000);
  const daysBetween = (a, b) => Math.round((b.getTime() - a.getTime()) / 86400000);
  const todayUTC = () => {
    const t = new Date();
    return mkDate(t.getFullYear(), t.getMonth() + 1, t.getDate());
  };
  const clockOf = (mins) => {
    const t = ((Math.round(Number(mins) || 0) % 1440) + 1440) % 1440;
    return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60);
  };
  const parseClock = (s, fb = 0) => {
    const p = String(s == null ? '' : s).trim().split(/[^0-9]+/).filter(Boolean).map(Number);
    if (!p.length) return fb;
    if (p.length === 1) return clamp(p[0], 0, 23) * 60;
    return clamp(p[0], 0, 23) * 60 + clamp(p[1], 0, 59);
  };
  const durWeeks = (days) => {
    const d = Math.max(0, Math.round(Number(days) || 0));
    return Math.floor(d / 7) + 'w ' + (d % 7) + 'd';
  };
  const oversToBalls = (s) => {
    const txt = String(s == null ? '' : s).trim();
    if (!txt) return 0;
    const p = txt.split('.');
    const o = clamp(Math.round(num(p[0], 0)), 0, 500);
    const b = p.length > 1 ? clamp(Math.round(num(p[1], 0)), 0, 5) : 0;
    return o * 6 + b;
  };
  const ballsToOvers = (balls) => {
    const b = Math.max(0, Math.round(Number(balls) || 0));
    return Math.floor(b / 6) + '.' + (b % 6);
  };

  /* ---------- field shorthands ---------- */
  const F = (k, l, v, step) => ({ k, l, t: 'number', v: String(v), step: step || 'any' });
  const T = (k, l, v) => ({ k, l, t: 'text', v: String(v) });
  const A = (k, l, v) => ({ k, l, t: 'textarea', v: String(v) });
  const S = (k, l, v, opts) => ({ k, l, t: 'select', v: String(v), opts, o: opts });

  const NOTE = 'Informational estimate only - not a diagnosis or a prescription. Confirm any health decision with a qualified clinician.';
  const TRAVEL_NOTE = 'Modeled guidance for planning only. Medical advice should come from a clinician familiar with your history.';

  /* ================= 1. Jet Lag ================= */
  add({
    id: 'jet-lag-calculator',
    name: 'Jet Lag Calculator',
    group: 'Health Calculators',
    desc: 'Estimate body-clock adjustment days from the time-zone shift you fly, with a pre-flight shift plan and light/sleep cues.',
    fields: [
      F('from', 'Departure UTC offset (hours)', 5.5),
      F('to', 'Arrival UTC offset (hours)', -5),
      F('flight', 'Scheduled flight time (hours)', 15),
      T('dep', 'Local departure time (HH:MM)', '02:30'),
      S('dir', 'Direction override', 'auto', ['auto', 'eastbound', 'westbound'])
    ],
    run(v) {
      const from = clamp(num(v.from, 5.5), -12, 14);
      const to = clamp(num(v.to, -5), -12, 14);
      const shift = to - from;
      const flight = clamp(num(v.flight, 15), 0.5, 30);
      const dirSel = String(v.dir || 'auto');
      const dir = dirSel === 'eastbound' ? 1 : dirSel === 'westbound' ? -1 : (shift > 0 ? 1 : shift < 0 ? -1 : 0);
      const zones = Math.abs(shift);
      const out = [];
      out.push(head('Jet lag estimate'));
      out.push(kv('Time-zone shift', zones.toFixed(1) + ' h ' + (dir > 0 ? 'eastbound' : dir < 0 ? 'westbound' : '(no shift)')));
      out.push(kv('Body clock moves', (dir > 0 ? 'earlier (advance)' : dir < 0 ? 'later (delay)' : 'no change')));
      if (dir === 0 || zones < 0.5) {
        out.push(kv('Expected adjustment', 'none - you stay on home time'));
        out.push('');
        out.push('Under half an hour of shift the body clock barely notices, so treat this');
        out.push('as a normal travel day and keep your usual sleep and meal times.');
        out.push('');
        out.push(TRAVEL_NOTE);
        return out.join('\n');
      }
      // circadian adaptation runs about 1.5 h/day eastward and 2 h/day westward
      const rate = dir > 0 ? 1.5 : 2.0;
      const days = zones / rate;
      const full = Math.ceil(days);
      out.push(kv('Adaptation rate assumed', rate.toFixed(1) + ' h per day ' + (dir > 0 ? '(eastward is slower)' : '(westward is easier)')));
      out.push(kv('Days to full adjustment', nf(days, 1) + '  (plan for ' + full + ' nights)'));
      out.push(kv('Adjusted by', nf(days * 0.5, 0) + '-' + full + ' days'));
      out.push(kv('Local time now at destination', clockOf(parseClock(v.dep, 150) + shift * 60) + ' (clock, not body clock)'));
      out.push('');
      out.push(sub('Pre-flight plan (starting 3 days out)'));
      const step = zones / (dir > 0 ? 1 : 1);
      const perNight = Math.min(2, Math.max(0.5, step / 3));
      out.push('  Shift bedtime ' + (dir > 0 ? 'earlier' : 'later') + ' by about ' + nf(perNight, 1) + ' h each night for 3 nights.');
      out.push('  Shift meals and bright-light exposure by the same amount.');
      out.push('  Keep the new schedule for the first ' + full + ' nights after arrival.');
      out.push('');
      out.push(sub('Day-of-travel cues'));
      out.push(kv('Sleep on plane', flight > 8 ? 'aim for one long block (7-8 h)' : 'short nap only (20-30 min)'));
      out.push(kv('Caffeine cut-off', dir > 0 ? '6 h before target bedtime' : 'stop 8 h before target bedtime'));
      out.push(kv('Arrival strategy', dir > 0 ? 'seek morning light, avoid late sun' : 'seek evening light, avoid early sun'));
      out.push(kv('First night bedtime', clockOf(22 * 60 + (dir > 0 ? -30 : 60)) + ' local (approximate)'));
      out.push('');
      out.push(sub('Expected rough days'));
      out.push(row(['Night', 'Local sleep target', 'Expected clarity'], [-6, -20, 14]));
      for (let i = 1; i <= Math.min(full + 1, 6); i++) {
        const q = clamp(safeDiv(i, days, 1), 0, 1);
        out.push(row([
          String(i),
          clockOf(22 * 60) + ' to ' + clockOf(6 * 60 + 30),
          nf(q * 100, 0) + '% adjusted ' + bar(q, 10)
        ], [-6, -20, 14]));
      }
      out.push('');
      out.push('Eastbound travel usually feels harsher because the body clock runs slightly');
      out.push('longer than 24 hours, so it delays more easily than it advances.');
      out.push('');
      out.push(TRAVEL_NOTE);
      return out.join('\n');
    }
  });

  /* ================= 2. Keto ================= */
  add({
    id: 'keto-calculator',
    name: 'Keto Calculator',
    group: 'Health Calculators',
    desc: 'Turn a ketogenic macro target into grams of protein, fat and net carbs from body size, activity and a calorie goal.',
    fields: [
      S('sex', 'Sex', 'female', ['female', 'male']),
      F('age', 'Age (years)', 34),
      F('height', 'Height (cm)', 165),
      F('weight', 'Weight (kg)', 72),
      S('act', 'Activity level', 'light', ['sedentary', 'light', 'moderate', 'very', 'extra']),
      F('def', 'Calorie deficit (%)', 15),
      F('prot', 'Protein target (g per kg)', 1.8),
      F('carb', 'Net carb limit (g per day)', 25)
    ],
    run(v) {
      const male = String(v.sex) === 'male';
      const age = clamp(num(v.age, 34), 14, 100);
      const h = clamp(num(v.height, 165), 120, 230);
      const w = clamp(num(v.weight, 72), 30, 300);
      const bmr = 10 * w + 6.25 * h - 5 * age + (male ? 5 : -161);
      const mult = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725, extra: 1.9 }[String(v.act)] || 1.375;
      const tdee = bmr * mult;
      const def = clamp(num(v.def, 15), 0, 40);
      const target = tdee * (1 - def / 100);
      const protG = clamp(num(v.prot, 1.8), 0.8, 3.2) * w;
      const carbG = clamp(num(v.carb, 25), 0, 100);
      const protKcal = protG * 4;
      const carbKcal = carbG * 4;
      const fatKcal = target - protKcal - carbKcal;
      const out = [];
      if (fatKcal < 200) {
        out.push(head('Keto target needs adjusting'));
        out.push('Protein plus carbs already use ' + nf(protKcal + carbKcal, 0) + ' of the ' + nf(target, 0) + ' kcal budget,');
        out.push('which leaves no room for fat. Raise calories, lower the protein target,');
        out.push('or reduce the deficit, then run the numbers again.');
        out.push('');
        out.push('BMR ' + nf(bmr, 0) + ' kcal, maintenance ' + nf(tdee, 0) + ' kcal, target ' + nf(target, 0) + ' kcal.');
        out.push('');
        out.push(NOTE);
        return out.join('\n');
      }
      const fatG = fatKcal / 9;
      const totalKcal = protKcal + carbKcal + fatKcal;
      const bars = (x) => bar(safeDiv(x, totalKcal, 0), 18);
      out.push(head('Ketogenic macro target'));
      out.push(kv('BMR (Mifflin-St Jeor)', nf(bmr, 0) + ' kcal'));
      out.push(kv('Maintenance (activity x' + mult + ')', nf(tdee, 0) + ' kcal'));
      out.push(kv('Target with ' + nf(def, 0) + '% deficit', nf(target, 0) + ' kcal'));
      out.push('');
      out.push(sub('Daily macros'));
      out.push(row(['Macro', 'Grams', 'kcal', 'Share', 'Split'], [-12, -7, -6, -7, 0]));
      out.push(row(['Protein', nf(protG, 0), nf(protKcal, 0), nf(safeDiv(protKcal, totalKcal, 0) * 100, 0) + '%', bars(protKcal)], [-12, -7, -6, -7, 0]));
      out.push(row(['Fat', nf(fatG, 0), nf(fatKcal, 0), nf(safeDiv(fatKcal, totalKcal, 0) * 100, 0) + '%', bars(fatKcal)], [-12, -7, -6, -7, 0]));
      out.push(row(['Net carbs', nf(carbG, 0), nf(carbKcal, 0), nf(safeDiv(carbKcal, totalKcal, 0) * 100, 0) + '%', bars(carbKcal)], [-12, -7, -6, -7, 0]));
      out.push(row(['Total', nf(protG + fatG + carbG, 0), nf(totalKcal, 0), '100%', ''], [-12, -7, -6, -7, 0]));
      out.push('');
      out.push(sub('Checks'));
      const pr = safeDiv(protG, w, 0);
      out.push(kv('Protein per kg bodyweight', nf(pr, 2) + ' g/kg ' + (pr < 1.2 ? '(low for keto)' : pr > 2.6 ? '(higher than needed)' : '(in range)')));
      out.push(kv('Fat share of calories', pct(safeDiv(fatKcal, totalKcal, 0), 0) + (safeDiv(fatKcal, totalKcal, 0) > 0.8 ? '  very high' : '')));
      out.push(kv('Floor check', target < (male ? 1500 : 1200) ? 'below common minimum - consider a smaller deficit' : 'above common minimum'));
      out.push(kv('Expected loss at deficit', nf(Math.max(0, (tdee - target) * 7 / 7700), 2) + ' kg per week (model)'));
      out.push('');
      out.push('Net carbs are total carbohydrate minus fibre minus most sugar alcohols;');
      out.push('keep them low consistently and the liver starts making ketones, though');
      out.push('actual ketosis depends on the whole week, not one meal.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 3. Life expectancy ================= */
  add({
    id: 'life-expectancy-calculator',
    name: 'Life Expectancy Calculator',
    group: 'Health Calculators',
    desc: 'See how current age and a few lifestyle choices shift a modeled remaining lifespan, shown factor by factor.',
    fields: [
      F('age', 'Current age (years)', 40),
      S('sex', 'Sex', 'male', ['male', 'female']),
      S('smoke', 'Smoking', 'never', ['never', 'former', 'current']),
      S('bmi', 'Body weight', 'healthy', ['healthy', 'overweight', 'obese', 'underweight']),
      S('act', 'Physical activity', 'moderate', ['high', 'moderate', 'low']),
      S('diet', 'Diet quality', 'average', ['good', 'average', 'poor']),
      S('sleep', 'Usual sleep per night', '7-8', ['7-8', '6-7', 'under 6', 'over 9']),
      S('stress', 'Stress level', 'moderate', ['low', 'moderate', 'high']),
      S('alc', 'Alcohol', 'light', ['none', 'light', 'moderate', 'heavy'])
    ],
    run(v) {
      const age = clamp(num(v.age, 40), 18, 100);
      const male = String(v.sex) === 'male';
      // rough remaining-years baseline by age band (life-table style, rounded)
      const bands = [
        [18, 62, 66], [25, 55, 59], [30, 50, 54], [35, 45, 49], [40, 40, 44],
        [45, 35, 39], [50, 31, 35], [55, 26, 30], [60, 22, 25], [65, 18, 21],
        [70, 14, 16], [75, 11, 13], [80, 8, 10], [85, 6, 7], [90, 4, 5]
      ];
      let base = 0;
      for (let i = 0; i < bands.length; i++) {
        if (age >= bands[i][0] && (i === bands.length - 1 || age < bands[i + 1][0])) {
          base = male ? bands[i][1] : bands[i][2];
          break;
        }
      }
      if (!base) base = male ? 4 : 5;
      const factors = [
        ['Smoking', { never: 1.0, former: 0.97, current: 0.82 }[String(v.smoke)] || 1],
        ['Body weight', { healthy: 1.0, overweight: 0.97, obese: 0.90, underweight: 0.94 }[String(v.bmi)] || 1],
        ['Activity', { high: 1.03, moderate: 1.0, low: 0.95 }[String(v.act)] || 1],
        ['Diet', { good: 1.03, average: 1.0, poor: 0.95 }[String(v.diet)] || 1],
        ['Sleep', { '7-8': 1.0, '6-7': 0.98, 'under 6': 0.95, 'over 9': 0.97 }[String(v.sleep)] || 1],
        ['Stress', { low: 1.01, moderate: 1.0, high: 0.96 }[String(v.stress)] || 1],
        ['Alcohol', { none: 0.99, light: 1.0, moderate: 0.97, heavy: 0.89 }[String(v.alc)] || 1]
      ];
      let product = 1;
      factors.forEach((f) => { product *= f[1]; });
      const remaining = base * product;
      const out = [];
      out.push(head('Modeled life expectancy'));
      out.push(kv('Age now', nf(age, 0) + ' years (' + (male ? 'male' : 'female') + ')'));
      out.push(kv('Baseline remaining years', nf(base, 1) + ' (population table)'));
      out.push(kv('Lifestyle multiplier', 'x' + nf(product, 3)));
      out.push(kv('Modeled remaining years', nf(remaining, 1)));
      out.push(kv('Modeled age reached', nf(age + remaining, 1) + ' years'));
      out.push(kv('Plausible range', nf(age + remaining * 0.85, 0) + ' to ' + nf(age + remaining * 1.12, 0) + ' years'));
      out.push('');
      out.push(sub('Where the years move'));
      out.push(row(['Factor', 'Multiplier', 'Years'], [-14, -11, 8]));
      factors.forEach((f) => {
        const delta = base * product * (f[1] - 1);
        out.push(row([f[0], 'x' + nf(f[1], 3), (delta >= 0 ? '+' : '') + nf(delta, 1)], [-14, -11, 8]));
      });
      out.push('');
      const worst = factors.slice().sort((a, b) => a[1] - b[1])[0];
      out.push(sub('What would help most'));
      if (worst[1] >= 0.999) {
        out.push('  Nothing in this list is dragging the estimate down. Keeping the');
        out.push('  current routine is the win; screening and vaccinations still matter.');
      } else {
        out.push('  The largest single factor here is ' + worst[0].toLowerCase() + ' (x' + nf(worst[1], 2) + ').');
        out.push('  Reversing it would add roughly ' + nf(base * product * (1 / worst[1] - 1), 1) + ' years in this model.');
      }
      out.push('');
      out.push(sub('How to read this'));
      out.push('  The baseline comes from rounded population tables for your age and sex,');
      out.push('  and each lifestyle factor multiplies the remaining years. Group averages');
      out.push('  say nothing certain about one person: genetics, access to care and luck');
      out.push('  all move the outcome. Treat it as a nudge, never as a forecast.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 4. Macro ================= */
  add({
    id: 'macro-calculator',
    name: 'Macro Calculator - Calculate Your Daily Macros for Any Goal',
    group: 'Health Calculators',
    desc: 'Set daily protein, carb and fat grams from your energy needs, chosen goal and preferred macro split.',
    fields: [
      S('sex', 'Sex', 'male', ['male', 'female']),
      F('age', 'Age (years)', 30),
      F('height', 'Height (cm)', 178),
      F('weight', 'Weight (kg)', 78),
      S('act', 'Activity level', 'moderate', ['sedentary', 'light', 'moderate', 'very', 'extra']),
      S('goal', 'Goal', 'lose', ['lose', 'maintain', 'gain']),
      F('rate', 'Rate (% of maintenance)', 15),
      S('split', 'Macro split', 'balanced', ['balanced', 'high-protein', 'low-carb', 'keto', 'endurance', 'custom']),
      F('cp', 'Custom protein share (%)', 30),
      F('cc', 'Custom carb share (%)', 40),
      F('cf', 'Custom fat share (%)', 30),
      F('meals', 'Meals per day', 3)
    ],
    run(v) {
      const male = String(v.sex) === 'male';
      const age = clamp(num(v.age, 30), 14, 100);
      const h = clamp(num(v.height, 178), 120, 230);
      const w = clamp(num(v.weight, 78), 30, 300);
      const bmr = 10 * w + 6.25 * h - 5 * age + (male ? 5 : -161);
      const mult = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725, extra: 1.9 }[String(v.act)] || 1.55;
      const tdee = bmr * mult;
      const goal = String(v.goal);
      const rate = clamp(num(v.rate, 15), 0, 35);
      const factor = goal === 'lose' ? 1 - rate / 100 : goal === 'gain' ? 1 + rate / 100 : 1;
      const kcal = tdee * factor;
      const splits = {
        balanced: [30, 40, 30], 'high-protein': [35, 35, 30], 'low-carb': [30, 20, 50],
        keto: [25, 5, 70], endurance: [20, 55, 25]
      };
      let sp = splits[String(v.split)] || splits.balanced;
      if (String(v.split) === 'custom') sp = [clamp(num(v.cp, 30), 5, 60), clamp(num(v.cc, 40), 0, 70), clamp(num(v.cf, 30), 10, 70)];
      const sum = sp[0] + sp[1] + sp[2];
      const share = sum > 0 ? sp.map((x) => x / sum) : [0.3, 0.4, 0.3];
      const pG = kcal * share[0] / 4, cG = kcal * share[1] / 4, fG = kcal * share[2] / 9;
      const meals = clamp(Math.round(num(v.meals, 3)), 1, 8);
      const out = [];
      out.push(head('Daily macro targets'));
      out.push(kv('BMR', nf(bmr, 0) + ' kcal'));
      out.push(kv('Maintenance (TDEE)', nf(tdee, 0) + ' kcal'));
      out.push(kv('Goal', goal + ' at ' + nf(rate, 0) + '% -> ' + nf(kcal, 0) + ' kcal/day'));
      out.push(kv('Split used', sp.map((x) => nf(x, 0) + '%').join(' / ') + '  protein / carb / fat'));
      if (sum > 0 && Math.abs(sum - 100) > 0.5) out.push(kv('Note', 'custom shares were ' + nf(sum, 0) + '%, renormalised to 100%'));
      out.push('');
      out.push(sub('Grams per day'));
      out.push(row(['Macro', 'Share', 'kcal', 'Grams', 'Per kg', 'Per meal'], [-12, -7, -7, -8, -8, 9]));
      out.push(row(['Protein', nf(share[0] * 100, 0) + '%', nf(kcal * share[0], 0), nf(pG, 0), nf(safeDiv(pG, w, 0), 1), nf(pG / meals, 0)], [-12, -7, -7, -8, -8, 9]));
      out.push(row(['Carbs', nf(share[1] * 100, 0) + '%', nf(kcal * share[1], 0), nf(cG, 0), nf(safeDiv(cG, w, 0), 1), nf(cG / meals, 0)], [-12, -7, -7, -8, -8, 9]));
      out.push(row(['Fat', nf(share[2] * 100, 0) + '%', nf(kcal * share[2], 0), nf(fG, 0), nf(safeDiv(fG, w, 0), 1), nf(fG / meals, 0)], [-12, -7, -7, -8, -8, 9]));
      out.push(row(['Total', '100%', nf(kcal, 0), nf(pG + cG + fG, 0), '-', nf((pG + cG + fG) / meals, 0)], [-12, -7, -7, -8, -8, 9]));
      out.push('');
      out.push(sub('Sanity checks'));
      const pr = safeDiv(pG, w, 0);
      out.push(kv('Protein', nf(pr, 2) + ' g/kg ' + (pr < 1.2 ? '- low for training' : pr > 2.4 ? '- above typical need' : '- in a usual range (1.2-2.2)')));
      out.push(kv('Fat floor', nf(safeDiv(fG, w, 0), 2) + ' g/kg ' + (safeDiv(fG, w, 0) < 0.5 ? '- below 0.5 g/kg, raise fat' : '- adequate for hormones')));
      out.push(kv('Fibre aim', nf(clamp(cG * 0.06, 14, 40), 0) + ' g/day from vegetables, fruit and whole grains'));
      out.push(kv('Weekly change (model)', goal === 'maintain' ? '0 kg' : nf((goal === 'lose' ? -1 : 1) * Math.abs(tdee - kcal) * 7 / 7700, 2) + ' kg per week'));
      out.push('');
      out.push(sub('Example day at ' + meals + ' meals'));
      for (let i = 1; i <= meals; i++) {
        out.push('  Meal ' + i + ': ' + nf(pG / meals, 0) + ' g protein, ' + nf(cG / meals, 0) + ' g carbs, ' + nf(fG / meals, 0) + ' g fat');
      }
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 5. Medication dosage ================= */
  add({
    id: 'medication-dosage-calculator',
    name: 'Medication Dosage Calculator',
    group: 'Health Calculators',
    desc: 'Work through weight-based, body-surface-area and pediatric dose arithmetic, liquid volumes and a daily maximum check.',
    fields: [
      S('mode', 'Dosing method', 'mgkg', ['mgkg', 'bsa', 'clark']),
      F('weight', 'Body weight (kg)', 18),
      F('height', 'Height (cm)', 110),
      F('age', 'Age (years)', 5),
      F('dose', 'Dose per kg or per m2 (mg)', 15),
      F('freq', 'Doses per day', 3),
      F('conc', 'Liquid concentration (mg per mL)', 50),
      F('max', 'Maximum daily dose (mg)', 1000)
    ],
    run(v) {
      const w = clamp(num(v.weight, 18), 0.5, 300);
      const h = clamp(num(v.height, 110), 30, 230);
      const age = clamp(num(v.age, 5), 0, 110);
      const dose = clamp(num(v.dose, 15), 0.001, 5000);
      const freq = clamp(Math.round(num(v.freq, 3)), 1, 12);
      const conc = clamp(num(v.conc, 50), 0.001, 1000);
      const max = clamp(num(v.max, 1000), 0.001, 20000);
      const mode = String(v.mode);
      const bsa = Math.sqrt(h * w / 3600);
      let perDose = 0;
      let basis = '';
      if (mode === 'bsa') {
        perDose = dose * bsa;
        basis = nf(dose, 2) + ' mg/m2 x ' + nf(bsa, 2) + ' m2';
      } else if (mode === 'clark') {
        perDose = dose * (w / 68.04);
        basis = 'Clark rule: adult dose x ' + nf(w, 1) + ' kg / 68 kg';
      } else {
        perDose = dose * w;
        basis = nf(dose, 2) + ' mg/kg x ' + nf(w, 1) + ' kg';
      }
      const daily = perDose * freq;
      const vol = perDose / conc;
      const volDay = daily / conc;
      const out = [];
      out.push(head('Dose arithmetic'));
      out.push(kv('Body size', nf(w, 1) + ' kg, ' + nf(h, 0) + ' cm, age ' + nf(age, 0)));
      out.push(kv('BSA (Mosteller)', nf(bsa, 2) + ' m2'));
      out.push(kv('Dosing basis', basis));
      out.push(kv('Dose per administration', nf(perDose, 2) + ' mg'));
      out.push(kv('Doses per day', String(freq)));
      out.push(kv('Total per day', nf(daily, 2) + ' mg'));
      out.push(kv('Liquid volume per dose', nf(vol, 2) + ' mL'));
      out.push(kv('Liquid volume per day', nf(volDay, 1) + ' mL'));
      out.push('');
      out.push(sub('Safety checks'));
      const ratio = safeDiv(daily, max, 0);
      out.push(kv('Against stated daily max', nf(daily, 1) + ' / ' + nf(max, 0) + ' mg (' + pct(ratio, 0) + ')'));
      if (ratio > 1) {
        out.push('  OVER the stated maximum. Do not give this amount - reduce the dose');
        out.push('  or the frequency and re-check with the prescriber or pharmacist.');
      } else if (ratio > 0.9) {
        out.push('  Close to the stated maximum (' + pct(ratio, 0) + '). Leave no room for extra doses.');
      } else {
        out.push('  Within the stated maximum, with ' + nf(max - daily, 1) + ' mg of headroom.');
      }
      out.push(kv('Per-kg daily load', nf(safeDiv(daily, w, 0), 2) + ' mg/kg/day'));
      out.push('');
      out.push(sub('Round-off note'));
      out.push('  Measured volumes are only as precise as the syringe: for ' + nf(vol, 2) + ' mL');
      out.push('  an oral syringe marked in 0.1 mL steps is realistic, a kitchen spoon is not.');
      out.push('  Round only to a mark you can actually measure and never round up.');
      out.push('');
      out.push('Dose rules based on weight, age or surface area are starting points. Children,');
      out.push('kidney or liver impairment, interacting drugs and the product label all change');
      out.push('what is safe. Always follow the prescription and the product information.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 6. Nap ================= */
  add({
    id: 'nap-calculator',
    name: 'Nap Calculator',
    group: 'Health Calculators',
    desc: 'Pick a nap length and lie-down time from a target wake-up, with a sleep-stage timeline and grogginess windows.',
    fields: [
      T('wake', 'Target wake-up time (HH:MM)', '15:00'),
      S('kind', 'Nap type', 'cycle', ['power', 'cycle', 'full']),
      F('cap', 'Longest nap allowed (minutes)', 90),
      S('age', 'Age group', 'adult', ['child', 'teen', 'adult', 'older'])
    ],
    run(v) {
      const wake = parseClock(v.wake, 900);
      const kind = String(v.kind);
      const cap = clamp(num(v.cap, 90), 5, 180);
      const age = String(v.age);
      const onset = age === 'child' ? 10 : age === 'older' ? 22 : 15;
      const out = [];
      out.push(head('Nap plan'));
      out.push(kv('Target wake-up', clockOf(wake)));
      out.push(kv('Sleep onset assumed', onset + ' min'));
      out.push(kv('Age group', age));
      out.push('');
      const options = [];
      if (kind === 'power') {
        options.push(['Power nap', 10], ['Power nap', 20], ['Power nap', 30]);
      } else if (kind === 'full') {
        options.push(['One cycle', 90], ['Cycle + 20 min', 110], ['Two cycles', 180]);
      } else {
        options.push(['Micro nap', 10], ['Power nap', 20], ['One cycle', 90], ['Cycle + 20 min', 110]);
      }
      out.push(sub('Lie-down times'));
      out.push(row(['Length', 'Lie down at', 'Wake at', 'Feel'], [-12, -14, -10, 26]));
      options.forEach((o) => {
        const len = Math.min(o[1], cap);
        const lie = wake - (len + onset);
        const feel = len <= 20 ? 'alert, low inertia'
          : len <= 45 ? 'some grogginess'
            : len <= 100 ? 'refreshed after 10 min'
              : 'refreshed, may disturb night';
        out.push(row([o[0] + ' ' + len + 'm', clockOf(lie), clockOf(wake), feel], [-12, -14, -10, 26]));
      });
      out.push('');
      out.push(sub('Stage timeline for the longest option'));
      const longest = Math.min(cap, kind === 'power' ? 20 : 90);
      const stages = [
        ['Onset', 0, onset],
        ['N1 light', onset, onset + 5],
        ['N2', onset + 5, onset + 25],
        ['N3 deep', onset + 25, Math.min(onset + 55, longest)],
        ['REM', Math.min(onset + 55, longest), longest]
      ];
      stages.forEach((s) => {
        if (s[2] <= s[1]) return;
        const len = s[2] - s[1];
        out.push(row([s[0], clockOf(wake - longest + s[1]) + ' - ' + clockOf(wake - longest + s[2]), len + ' min', bar(len / Math.max(1, longest), 14)], [-10, -25, -8, 0]));
      });
      out.push('');
      out.push(sub('Grogginess window'));
      const sgStart = onset + 25, sgEnd = onset + 55;
      if (longest > sgStart) {
        out.push('  Waking between ' + clockOf(wake - longest + sgStart) + ' and ' + clockOf(wake - longest + sgEnd));
        out.push('  can land in deep sleep, so allow 10-15 minutes to shake it off.');
      } else {
        out.push('  A ' + longest + '-minute nap ends before deep sleep, so you should');
        out.push('  wake clear-headed with no sleep inertia.');
      }
      out.push('');
      out.push(sub('Practical notes'));
      out.push('  Lie down in a dark, cool room; a sleep mask helps in daylight.');
      out.push('  Set an alarm for the wake time, not for the lie-down time.');
      out.push('  Caffeine takes about 20-30 minutes to act, so a coffee right before a');
      out.push('  20-minute nap can help you wake sharp.');
      out.push('  Naps after about 15:00 local time tend to push the night sleep later.');
      out.push('');
      out.push('Sleep stages here are a typical model; real cycles vary by person and by night.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 7. Net carbs ================= */
  add({
    id: 'net-carbs-calculator',
    name: 'Net Carbs Calculator',
    group: 'Health Calculators',
    desc: 'Subtract fibre and the usable part of sugar alcohols from total carbohydrate and compare the result with a daily budget.',
    fields: [
      F('total', 'Total carbohydrate per serving (g)', 24),
      F('fiber', 'Dietary fibre per serving (g)', 7),
      F('sa', 'Sugar alcohols per serving (g)', 6),
      S('satype', 'Main sugar alcohol', 'erythritol', ['erythritol', 'xylitol', 'sorbitol', 'maltitol', 'mixed']),
      F('budget', 'Daily net carb budget (g)', 50),
      F('servings', 'Servings eaten', 1)
    ],
    run(v) {
      const total = clamp(num(v.total, 24), 0, 500);
      const fiber = clamp(num(v.fiber, 7), 0, total);
      const sa = clamp(num(v.sa, 6), 0, total);
      const type = String(v.satype);
      const discount = { erythritol: 1.0, xylitol: 0.6, sorbitol: 0.5, maltitol: 0.25, mixed: 0.5 }[type] ?? 0.5;
      const budget = clamp(num(v.budget, 50), 10, 300);
      const servings = clamp(num(v.servings, 1), 0.25, 20);
      const saDeduct = sa * discount;
      let net = total - fiber - saDeduct;
      const floored = net < 0;
      if (floored) net = 0;
      const netAll = net * servings;
      const out = [];
      out.push(head('Net carbohydrate'));
      out.push(row(['Step', 'Amount'], [-30, 10]));
      out.push(row(['Total carbohydrate', nf(total, 1) + ' g'], [-30, 10]));
      out.push(row(['minus fibre (not digested)', '-' + nf(fiber, 1) + ' g'], [-30, 10]));
      out.push(row(['minus sugar alcohols x' + nf(discount, 2), '-' + nf(saDeduct, 1) + ' g'], [-30, 10]));
      out.push(row(['= net carbs per serving', nf(net, 1) + ' g'], [-30, 10]));
      out.push('');
      out.push(sub('Waterfall'));
      const scale = total > 0 ? total : 1;
      out.push('  total carbs  ' + bar(1, 22) + ' ' + nf(total, 1) + ' g');
      out.push('  after fibre  ' + bar(safeDiv(total - fiber, scale, 0), 22) + ' ' + nf(total - fiber, 1) + ' g');
      out.push('  net carbs    ' + bar(safeDiv(net, scale, 0), 22) + ' ' + nf(net, 1) + ' g');
      out.push('');
      out.push(sub('Against your budget'));
      out.push(kv('Net carbs for ' + nf(servings, 2) + ' serving(s)', nf(netAll, 1) + ' g'));
      out.push(kv('Daily budget', nf(budget, 0) + ' g'));
      out.push(kv('Share of budget', pct(safeDiv(netAll, budget, 0), 0) + ' ' + bar(safeDiv(netAll, budget, 0), 16)));
      out.push(kv('Budget left', nf(Math.max(0, budget - netAll), 1) + ' g'));
      out.push(kv('Servings that fit', nf(safeDiv(budget, net, 99), 1)));
      out.push('');
      out.push(sub('Reading the label'));
      out.push('  Fibre is barely digested, so it is removed; sugar alcohols are only');
      out.push('  partly absorbed, and how much depends on which one: erythritol passes');
      out.push('  through almost unchanged while maltitol is largely absorbed and can');
      out.push('  still raise blood glucose and upset the stomach in quantity.');
      if (type === 'maltitol') out.push('  Maltitol is the one to count most carefully here.');
      if (floored) out.push('  The subtraction came out below zero, so net carbs are shown as 0 g.');
      out.push('');
      out.push('Label rules differ by country: in the EU and UK fibre is already outside');
      out.push('the carbohydrate figure, so do not subtract it twice. This is information');
      out.push('only and not dietary or medical advice.');
      return out.join('\n');
    }
  });

  /* ================= 8. Recipe nutrition ================= */
  add({
    id: 'recipe-nutrition-calculator',
    name: 'Recipe Nutrition Calculator',
    group: 'Health Calculators',
    desc: 'Estimate recipe totals and per-serving calories, protein, carbs, fat and fibre from ingredient lines with quantities.',
    fields: [
      A('ing', 'Ingredients, one per line (quantity, unit, food)', '200 g chicken breast\n150 g basmati rice\n1 tbsp olive oil\n100 g tomato\n50 g onion'),
      F('servings', 'Servings the recipe makes', 4),
      S('basis', 'Show per', 'serving', ['serving', '100 g', 'whole recipe'])
    ],
    run(v) {
      const FOODS = [
        { n: 'Chicken breast, cooked', k: ['chicken breast', 'chicken'], kcal: 165, p: 31, c: 0, f: 3.6, fb: 0, piece: 120, cup: 140 },
        { n: 'Rice, cooked', k: ['basmati', 'rice'], kcal: 130, p: 2.7, c: 28, f: 0.3, fb: 0.4, piece: 0, cup: 158 },
        { n: 'Olive oil', k: ['olive oil'], kcal: 884, p: 0, c: 0, f: 100, fb: 0, piece: 0, cup: 216 },
        { n: 'Tomato', k: ['tomato'], kcal: 18, p: 0.9, c: 3.9, f: 0.2, fb: 1.2, piece: 123, cup: 180 },
        { n: 'Onion', k: ['onion'], kcal: 40, p: 1.1, c: 9.3, f: 0.1, fb: 1.7, piece: 110, cup: 160 },
        { n: 'Egg, whole', k: ['egg'], kcal: 143, p: 12.6, c: 0.7, f: 9.5, fb: 0, piece: 50, cup: 243 },
        { n: 'Whole milk', k: ['milk'], kcal: 61, p: 3.2, c: 4.8, f: 3.3, fb: 0, piece: 0, cup: 244 },
        { n: 'Greek yoghurt', k: ['yoghurt', 'yogurt', 'curd'], kcal: 59, p: 10, c: 3.6, f: 0.4, fb: 0, piece: 0, cup: 245 },
        { n: 'Wheat flour', k: ['flour', 'atta'], kcal: 364, p: 10.3, c: 76, f: 1, fb: 2.7, piece: 0, cup: 120 },
        { n: 'Oats', k: ['oats', 'oatmeal'], kcal: 389, p: 16.9, c: 66, f: 6.9, fb: 10.6, piece: 0, cup: 90 },
        { n: 'Banana', k: ['banana'], kcal: 89, p: 1.1, c: 22.8, f: 0.3, fb: 2.6, piece: 118, cup: 150 },
        { n: 'Apple', k: ['apple'], kcal: 52, p: 0.3, c: 13.8, f: 0.2, fb: 2.4, piece: 182, cup: 125 },
        { n: 'Potato, boiled', k: ['potato', 'aloo'], kcal: 87, p: 1.9, c: 20, f: 0.1, fb: 1.8, piece: 150, cup: 156 },
        { n: 'Lentils, cooked', k: ['lentil', 'dal', 'daal'], kcal: 116, p: 9, c: 20, f: 0.4, fb: 7.9, piece: 0, cup: 198 },
        { n: 'Chickpeas, cooked', k: ['chickpea', 'chana'], kcal: 164, p: 8.9, c: 27, f: 2.6, fb: 7.6, piece: 0, cup: 164 },
        { n: 'Paneer', k: ['paneer'], kcal: 296, p: 18, c: 3.4, f: 22, fb: 0, piece: 30, cup: 220 },
        { n: 'Almonds', k: ['almond'], kcal: 579, p: 21, c: 22, f: 50, fb: 12.5, piece: 1.2, cup: 143 },
        { n: 'Butter', k: ['butter'], kcal: 717, p: 0.9, c: 0.1, f: 81, fb: 0, piece: 14, cup: 227 },
        { n: 'Sugar', k: ['sugar'], kcal: 387, p: 0, c: 100, f: 0, fb: 0, piece: 4, cup: 200 },
        { n: 'Salmon', k: ['salmon', 'fish'], kcal: 208, p: 20, c: 0, f: 13, fb: 0, piece: 150, cup: 150 },
        { n: 'Spinach', k: ['spinach', 'palak'], kcal: 23, p: 2.9, c: 3.6, f: 0.4, fb: 2.2, piece: 0, cup: 30 },
        { n: 'Bread, white', k: ['bread'], kcal: 265, p: 9, c: 49, f: 3.2, fb: 2.7, piece: 28, cup: 0 },
        { n: 'Cheese, cheddar', k: ['cheese'], kcal: 402, p: 25, c: 1.3, f: 33, fb: 0, piece: 28, cup: 113 },
        { n: 'Ghee', k: ['ghee'], kcal: 900, p: 0, c: 0, f: 100, fb: 0, piece: 0, cup: 205 }
      ];
      const unitGrams = { g: 1, gm: 1, gram: 1, grams: 1, kg: 1000, mg: 0.001, oz: 28.35, ounce: 28.35, lb: 453.6, ml: 1, l: 1000, litre: 1000, liter: 1000 };
      const linesIn = linesList(v.ing).map((s) => s.trim()).filter(Boolean);
      const servings = clamp(num(v.servings, 4), 1, 100);
      const rows = [];
      const skipped = [];
      linesIn.forEach((line) => {
        const low = line.toLowerCase();
        let food = null;
        for (let i = 0; i < FOODS.length; i++) {
          if (FOODS[i].k.some((k) => low.indexOf(k) >= 0)) { food = FOODS[i]; break; }
        }
        const m = low.match(/^([0-9]+(?:[.,][0-9]+)?(?:\s*\/\s*[0-9]+)?)\s*([a-z]*)\s*(.*)$/);
        let qty = 0;
        let unit = '';
        if (m) {
          const raw = m[1].indexOf('/') >= 0 ? (function () {
            const q = m[1].split('/');
            return safeDiv(parseFloat(q[0]), parseFloat(q[1]), 0);
          })() : parseFloat(String(m[1]).replace(',', '.'));
          qty = Number.isFinite(raw) ? raw : 0;
          unit = m[2] || '';
        }
        if (!food) { skipped.push(line); return; }
        if (!(qty > 0)) { skipped.push(line); return; }
        let grams = 0;
        if (unitGrams[unit] != null) grams = qty * unitGrams[unit];
        else if (unit === 'cup' || unit === 'cups') grams = qty * (food.cup || 150);
        else if (unit === 'tbsp' || unit === 'tablespoon') grams = qty * (food.cup ? food.cup / 16 : 15);
        else if (unit === 'tsp' || unit === 'teaspoon') grams = qty * (food.cup ? food.cup / 48 : 5);
        else if (unit === 'piece' || unit === 'pieces' || unit === 'pcs' || unit === 'slice' || unit === 'slices' || unit === '') grams = qty * (food.piece || 100);
        else grams = qty * (food.piece || 100);
        grams = clamp(grams, 0.1, 20000);
        const f = grams / 100;
        const nuts = { kcal: food.kcal * f, p: food.p * f, c: food.c * f, fat: food.f * f, fb: food.fb * f };
        rows.push({ name: food.n, grams, u: nuts });
      });
      const out = [];
      if (!rows.length) {
        out.push(head('No ingredients recognised'));
        out.push('Write one ingredient per line starting with a quantity and unit, for example:');
        out.push('  200 g chicken breast');
        out.push('  1 cup rice');
        out.push('  2 tbsp olive oil');
        out.push('');
        out.push('Foods this tool knows: chicken, rice, olive oil, tomato, onion, egg, milk,');
        out.push('yoghurt, flour, oats, banana, apple, potato, lentils, chickpeas, paneer,');
        out.push('almonds, butter, sugar, salmon, spinach, bread, cheese and ghee.');
        out.push('');
        if (skipped.length) out.push('Lines it could not use: ' + skipped.slice(0, 5).join(' | '));
        return out.join('\n');
      }
      let tot = { kcal: 0, p: 0, c: 0, fat: 0, fb: 0 };
      let gramsTot = 0;
      rows.forEach((r) => {
        gramsTot += r.grams;
        tot.kcal += r.u.kcal; tot.p += r.u.p; tot.c += r.u.c; tot.fat += r.u.fat; tot.fb += r.u.fb;
      });
      const basis = String(v.basis);
      const div = basis === 'serving' ? servings : basis === '100 g' ? gramsTot / 100 : 1;
      const label = basis === 'serving' ? 'per serving (' + nf(gramsTot / servings, 0) + ' g of ' + servings + ' servings)'
        : basis === '100 g' ? 'per 100 g' : 'whole recipe (' + nf(gramsTot, 0) + ' g)';
      const per = (x) => safeDiv(x, div || 1, 0);
      out.push(head('Recipe nutrition estimate'));
      out.push(kv('Ingredients used', rows.length + ' of ' + linesIn.length));
      out.push(kv('Total edible weight', nf(gramsTot, 0) + ' g'));
      out.push(kv('Reporting basis', label));
      out.push('');
      out.push(sub('Ingredients'));
      out.push(row(['Ingredient', 'g', 'kcal', 'P', 'C', 'F'], [-24, 7, 7, 6, 6, 6]));
      rows.forEach((r) => {
        out.push(row([r.name, nf(r.grams, 0), nf(r.u.kcal, 0), nf(r.u.p, 1), nf(r.u.c, 1), nf(r.u.fat, 1)], [-24, 7, 7, 6, 6, 6]));
      });
      out.push(row(['TOTAL', nf(gramsTot, 0), nf(tot.kcal, 0), nf(tot.p, 1), nf(tot.c, 1), nf(tot.fat, 1)], [-24, 7, 7, 6, 6, 6]));
      out.push('');
      out.push(sub('Nutrition ' + label));
      out.push(kv('Energy', nf(per(tot.kcal), 0) + ' kcal'));
      out.push(kv('Protein', nf(per(tot.p), 1) + ' g'));
      out.push(kv('Carbohydrate', nf(per(tot.c), 1) + ' g'));
      out.push(kv('  of which fibre', nf(per(tot.fb), 1) + ' g'));
      out.push(kv('Fat', nf(per(tot.fat), 1) + ' g'));
      const kcalCheck = tot.p * 4 + tot.c * 4 + tot.fat * 9;
      out.push(kv('Energy from macros', nf(per(kcalCheck), 0) + ' kcal'));
      out.push('');
      out.push(sub('Macro energy split'));
      const eP = tot.p * 4, eC = tot.c * 4, eF = tot.fat * 9;
      const eSum = Math.max(1, eP + eC + eF);
      out.push('  protein ' + bar(eP / eSum, 16) + ' ' + nf(eP / eSum * 100, 0) + '%');
      out.push('  carbs   ' + bar(eC / eSum, 16) + ' ' + nf(eC / eSum * 100, 0) + '%');
      out.push('  fat     ' + bar(eF / eSum, 16) + ' ' + nf(eF / eSum * 100, 0) + '%');
      out.push('');
      if (skipped.length) {
        out.push(sub('Lines not counted'));
        skipped.slice(0, 8).forEach((s) => out.push('  - ' + s));
        if (skipped.length > 8) out.push('  ... and ' + (skipped.length - 8) + ' more');
        out.push('');
      }
      out.push('Values are per 100 g references for cooked or raw food as noted, so');
      out.push('cooking losses, brand differences and portion guesses all shift the totals.');
      out.push('Treat this as a working estimate, not a lab analysis.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 9. Sleep ================= */
  add({
    id: 'sleep-calculator',
    name: 'Sleep Calculator',
    group: 'Health Calculators',
    desc: 'Find bedtimes or wake times that fit whole 90-minute sleep cycles, with age-based duration guidance and a sleep-debt check.',
    fields: [
      S('mode', 'I know my', 'wake', ['wake', 'bed']),
      T('time', 'Wake-up or bedtime (HH:MM)', '06:30'),
      S('age', 'Age group', 'adult', ['child', 'teen', 'adult', 'older']),
      F('onset', 'Minutes to fall asleep', 15),
      F('actual', 'Average sleep you actually get (hours)', 6.5)
    ],
    run(v) {
      const mode = String(v.mode);
      const t = parseClock(v.time, mode === 'wake' ? 390 : 1350);
      const age = String(v.age);
      const need = { child: 9.5, teen: 8.75, adult: 8, older: 7.5 }[age] || 8;
      const range = { child: '9-12 h', teen: '8-10 h', adult: '7-9 h', older: '7-8 h' }[age] || '7-9 h';
      const onset = clamp(num(v.onset, 15), 0, 90);
      const actual = clamp(num(v.actual, 6.5), 0, 14);
      const out = [];
      out.push(head(mode === 'wake' ? 'Bedtimes for whole cycles' : 'Wake times for whole cycles'));
      out.push(kv('Anchor', clockOf(t) + (mode === 'wake' ? ' wake-up' : ' bedtime')));
      out.push(kv('Recommended sleep (' + age + ')', range));
      out.push(kv('Sleep onset assumed', onset + ' min'));
      out.push(kv('Cycle length assumed', '90 minutes'));
      out.push('');
      out.push(sub('Options'));
      out.push(row(['Cycles', 'Sleep', mode === 'wake' ? 'Go to bed' : 'Wake up', 'Total in bed'], [-7, -8, -12, -12]));
      for (let c = 6; c >= 3; c--) {
        const sleepMin = c * 90;
        const target = mode === 'wake' ? t - sleepMin - onset : t + onset + sleepMin;
        out.push(row([
          String(c),
          nf(sleepMin / 60, 1) + ' h',
          clockOf(target),
          nf((sleepMin + onset) / 60, 1) + ' h'
        ], [-7, -8, -12, -12]));
      }
      out.push('');
      out.push(sub('How it maps to your night'));
      const bed = mode === 'wake' ? t - 6 * 90 - onset : t;
      out.push(row(['Clock', 'Stage'], [-8, 40]));
      out.push(row([clockOf(bed), 'lights out'], [-8, 40]));
      out.push(row([clockOf(bed + onset), 'asleep (N1)'], [-8, 40]));
      for (let c = 1; c <= 5; c++) {
        out.push(row([clockOf(bed + onset + c * 90), 'end of cycle ' + c + (c === 5 ? ' - easiest to wake' : '')], [-8, 40]));
      }
      out.push('');
      out.push(sub('Duration against guidance'));
      for (let c = 6; c >= 4; c--) {
        const h = c * 90 / 60;
        out.push('  ' + nf(h, 1) + ' h ' + bar(h / 10, 16) + (Math.abs(h - need) <= 0.75 ? ' in range' : h < need ? ' short' : ' longer than needed'));
      }
      out.push('');
      out.push(sub('Sleep debt (last 7 nights)'));
      const debt = Math.max(0, (need - actual) * 7);
      out.push(kv('Nightly gap', (actual >= need ? '+' : '') + nf(actual - need, 1) + ' h'));
      out.push(kv('Weekly debt', nf(debt, 1) + ' h'));
      if (debt > 10) out.push('  That is a large deficit: add 30-60 minutes per night rather than one long catch-up.');
      else if (debt > 3) out.push('  A modest deficit: shifting bedtime 30 minutes earlier usually clears it.');
      else out.push('  Basically balanced - keep the routine steady, weekends included.');
      out.push('');
      out.push(sub('Better odds of falling asleep'));
      out.push('  Same wake time every day, including weekends.');
      out.push('  No caffeine within 6-8 hours of bed, no alcohol as a sleep aid.');
      out.push('  Dim lights for the last hour; screens off or very dim.');
      out.push('  Keep the room cool (about 18-20 C) and dark.');
      out.push('  If you are awake for 20 minutes, get up and do something dull in low light.');
      out.push('');
      out.push('The 90-minute cycle model is an average: real cycles run about 70-120 minutes');
      out.push('and shift through the night, so treat these times as a good starting guess.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 10. Standard drink ================= */
  add({
    id: 'standard-drink-calculator',
    name: 'Standard Drink Calculator',
    group: 'Health Calculators',
    desc: 'Convert drink volume and strength into standard drinks, UK units and grams of alcohol, with a modeled blood-alcohol estimate.',
    fields: [
      S('drink', 'Drink type', 'beer', ['beer', 'strong beer', 'wine', 'spirits', 'cocktail', 'custom']),
      F('vol', 'Volume per drink (mL)', 330),
      F('abv', 'Strength (% alcohol by volume)', 5),
      F('count', 'Number of drinks', 2),
      F('weight', 'Body weight (kg)', 70),
      S('sex', 'Sex', 'male', ['male', 'female']),
      F('hours', 'Hours since first drink', 2)
    ],
    run(v) {
      const presets = { beer: 5, 'strong beer': 7.5, wine: 12, spirits: 40, cocktail: 12, custom: 0 };
      const type = String(v.drink);
      const preset = presets[type];
      const abv = clamp(type !== 'custom' && preset ? preset : num(v.abv, 5), 0.1, 96);
      const vol = clamp(num(v.vol, 330), 10, 3000);
      const count = clamp(num(v.count, 2), 0.5, 40);
      const w = clamp(num(v.weight, 70), 30, 250);
      const male = String(v.sex) === 'male';
      const hours = clamp(num(v.hours, 2), 0, 24);
      const ethanolMl = vol * count * abv / 100;
      const grams = ethanolMl * 0.789;
      const usDrinks = grams / 14;
      const ukUnits = grams / 8;
      const r = male ? 0.68 : 0.55;
      const bac = Math.max(0, (grams / (w * 1000 * r)) * 100 - 0.015 * hours);
      const peak = (grams / (w * 1000 * r)) * 100;
      const out = [];
      out.push(head('Alcohol content'));
      out.push(kv('Drink', vol + ' mL at ' + nf(abv, 1) + '% ABV, ' + nf(count, 1) + ' drink(s)'));
      out.push(kv('Pure ethanol', nf(ethanolMl, 0) + ' mL'));
      out.push(kv('Alcohol by weight', nf(grams, 1) + ' g'));
      out.push(kv('US standard drinks (14 g)', nf(usDrinks, 2)));
      out.push(kv('UK units (8 g)', nf(ukUnits, 2)));
      out.push(kv('Australian standard drinks (10 g)', nf(grams / 10, 2)));
      out.push('');
      out.push(sub('Modeled blood alcohol (Widmark)'));
      out.push(kv('Peak BAC before clearance', nf(peak, 3) + '% (' + nf(peak * 1000, 0) + ' mg/100 mL)'));
      out.push(kv('After ' + nf(hours, 1) + ' h', nf(bac, 3) + '% (' + nf(bac * 1000, 0) + ' mg/100 mL)'));
      out.push(kv('Time to reach zero', nf(peak / 0.015, 1) + ' h from peak'));
      out.push(kv('Against India legal limit 0.03%', bac >= 0.03 ? 'OVER the limit in this model' : 'under the limit in this model'));
      out.push(kv('Against UK limit 0.08%', bac >= 0.08 ? 'OVER the limit in this model' : 'under the limit in this model'));
      out.push('');
      out.push(sub('What the numbers mean'));
      out.push('  One US standard drink is 14 g of pure alcohol: about 355 mL of 5% beer,');
      out.push('  148 mL of 12% wine, or 44 mL of 40% spirits.');
      out.push('  One UK unit is 8 g: about 250 mL of 5% beer or 25 mL of 40% spirits.');
      out.push('  A 700 mL bottle of 40% spirits holds roughly 20 UK units or 16 US drinks.');
      out.push('');
      if (usDrinks > 4) out.push('  This total is a single-session binge by common definitions (4+ for women, 5+ for men).');
      if (usDrinks > 4) out.push('');
      out.push(sub('Why the BAC is only a model'));
      out.push('  Widmark assumes alcohol spreads instantly through body water and clears at');
      out.push('  0.015% per hour. Food, liver health, medication, hydration, body composition');
      out.push('  and how fast you drank all change the real figure substantially.');
      out.push('  Never use a calculated number to decide whether to drive.');
      out.push('');
      out.push('Alcohol carries health risks at any dose, and mixing it with driving,');
      out.push('pregnancy, some medicines or machinery is unsafe. Seek medical help for');
      out.push('any suspected overdose - do not wait for it to pass.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 11. Water intake ================= */
  add({
    id: 'water-intake-calculator',
    name: 'Water Intake Calculator',
    group: 'Health Calculators',
    desc: 'Estimate a daily fluid target from body weight, exercise, climate and life stage, then split it across the day.',
    fields: [
      F('weight', 'Body weight (kg)', 68),
      F('exercise', 'Exercise (minutes per day)', 45),
      S('climate', 'Climate', 'temperate', ['cool', 'temperate', 'hot', 'very hot']),
      S('stage', 'Life stage', 'none', ['none', 'pregnant', 'breastfeeding']),
      S('caffeine', 'Caffeinated drinks per day', '1-2', ['none', '1-2', '3-4', '5+'])
    ],
    run(v) {
      const w = clamp(num(v.weight, 68), 20, 250);
      const ex = clamp(num(v.exercise, 45), 0, 400);
      const climate = String(v.climate);
      const climateAdd = { cool: -0.2, temperate: 0, hot: 0.5, 'very hot': 0.9 }[climate] ?? 0;
      const stage = String(v.stage);
      const stageAdd = stage === 'pregnant' ? 0.3 : stage === 'breastfeeding' ? 0.7 : 0;
      const base = w * 0.033;
      const exAdd = ex / 30 * 0.35;
      const total = Math.max(1.2, base + exAdd + climateAdd + stageAdd);
      const fromFood = total * 0.2;
      const cups = total * 1000 / 240;
      const out = [];
      out.push(head('Daily fluid target'));
      out.push(row(['Component', 'Litres'], [-32, 8]));
      out.push(row(['Baseline 33 mL per kg', nf(base, 2)], [-32, 8]));
      out.push(row(['Exercise ' + ex + ' min (+0.35 L per 30 min)', (exAdd >= 0 ? '+' : '') + nf(exAdd, 2)], [-32, 8]));
      out.push(row(['Climate (' + climate + ')', (climateAdd >= 0 ? '+' : '') + nf(climateAdd, 2)], [-32, 8]));
      out.push(row(['Life stage (' + stage + ')', (stageAdd >= 0 ? '+' : '') + nf(stageAdd, 2)], [-32, 8]));
      out.push(row(['TOTAL fluids', nf(total, 2) + ' L'], [-32, 8]));
      out.push('');
      out.push(sub('In everyday units'));
      out.push(kv('Per day', nf(total, 2) + ' L  (' + nf(total * 4, 1) + ' x 250 mL glasses)'));
      out.push(kv('240 mL cups', nf(cups, 1)));
      out.push(kv('From food (about 20%)', nf(fromFood, 2) + ' L'));
      out.push(kv('From drinks', nf(total - fromFood, 2) + ' L'));
      out.push(kv('Per waking hour (16 h)', nf(total / 16 * 1000, 0) + ' mL'));
      out.push('');
      out.push(sub('Across the day'));
      const slots = [['On waking', 0.1], ['Mid-morning', 0.2], ['Lunch', 0.2], ['Afternoon', 0.2], ['Evening', 0.2], ['Before bed', 0.1]];
      slots.forEach((s) => {
        out.push('  ' + String(s[0]).padEnd(14) + nf(total * s[1] * 1000, 0).padStart(5) + ' mL  ' + bar(s[1] / 0.2, 12));
      });
      out.push('');
      out.push(sub('Adjustments worth knowing'));
      out.push('  Urine that is pale straw and a urine output of 1-2 L a day suggest you are');
      out.push('  drinking enough; dark, scanty urine suggests you are not.');
      out.push('  Caffeinated drinks count towards fluid, though very large amounts can');
      out.push('  nudge you to the toilet more often.');
      out.push('  Hot weather, fever, vomiting, diarrhoea and heavy sweating raise needs.');
      out.push('  Heart failure, kidney disease and some drugs require a fluid limit, so');
      out.push('  follow the target your clinician gave you instead of this estimate.');
      out.push('  Drinking several litres very quickly is dangerous - spread intake out.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 12. Body type ================= */
  add({
    id: 'body-type-calculator',
    name: 'Body Type Calculator',
    group: 'Health Indicator Calculators',
    desc: 'Classify a body silhouette from bust, waist and hip measurements and see the ratios behind the classification.',
    fields: [
      F('bust', 'Bust or chest (cm)', 92),
      F('waist', 'Waist at narrowest (cm)', 72),
      F('hip', 'Hip at fullest (cm)', 98),
      F('shoulder', 'Shoulder width (cm, optional)', 40)
    ],
    run(v) {
      const bust = clamp(num(v.bust, 92), 50, 200);
      const waist = clamp(num(v.waist, 72), 40, 200);
      const hip = clamp(num(v.hip, 98), 50, 200);
      const shoulder = clamp(num(v.shoulder, 40), 25, 80);
      const bH = bust - hip;
      const whr = safeDiv(waist, hip, 0);
      const wb = safeDiv(waist, bust, 0);
      const tol = hip * 0.05;
      let shape;
      if (Math.abs(bH) <= tol && whr < 0.8) shape = 'Hourglass';
      else if (hip > bust + tol && whr < 0.8) shape = 'Pear (triangle)';
      else if (bust > hip + tol) shape = wb > 0.85 ? 'Apple (round)' : 'Inverted triangle';
      else if (Math.abs(bH) <= tol) shape = 'Rectangle (straight)';
      else shape = 'Balanced (mixed)';
      const out = [];
      out.push(head('Body shape reading'));
      out.push(kv('Bust', nf(bust, 1) + ' cm'));
      out.push(kv('Waist', nf(waist, 1) + ' cm'));
      out.push(kv('Hip', nf(hip, 1) + ' cm'));
      out.push(kv('Bust minus hip', (bH >= 0 ? '+' : '') + nf(bH, 1) + ' cm (tolerance ' + nf(tol, 1) + ')'));
      out.push(kv('Waist to hip ratio', nf(whr, 2)));
      out.push(kv('Waist to bust ratio', nf(wb, 2)));
      out.push(kv('Shoulder to hip', nf(safeDiv(shoulder, hip, 0), 2) + ' (shoulder ' + nf(shoulder, 0) + ' cm)'));
      out.push('');
      out.push(sub('Result'));
      out.push('  Shape: ' + shape);
      out.push('  ' + bar({ Hourglass: 1, 'Pear (triangle)': 0.75, 'Apple (round)': 0.5, 'Inverted triangle': 0.6, 'Rectangle (straight)': 0.4, 'Balanced (mixed)': 0.3 }[shape] || 0.3, 24));
      out.push('');
      out.push(sub('What usually fits'));
      const tips = {
        Hourglass: ['Define the waist, avoid boxy cuts.', 'Wrap tops, belted jackets, straight-leg trousers.'],
        'Pear (triangle)': ['Balance a narrower shoulder with detail up top.', 'A-line skirts, boat necks, structured shoulders.'],
        'Apple (round)': ['Draw the eye vertically and avoid cling at the waist.', 'V necks, empire lines, longer hemlines.'],
        'Inverted triangle': ['Soften the shoulder and add volume below.', 'V necks, wide-leg trousers, flared skirts.'],
        'Rectangle (straight)': ['Create the illusion of a waist.', 'Peplum, belted dresses, layered looks.'],
        'Balanced (mixed)': ['Measurements sit close together.', 'Most cuts work; choose what feels comfortable.']
      }[shape] || ['No strong bias in the measurements.'];
      tips.forEach((t) => out.push('  - ' + t));
      out.push('');
      out.push(sub('Health context'));
      out.push(kv('Waist risk (WHO)', waist < 80 ? 'below 80 cm - lower risk' : waist < 88 ? '80-87 cm - increased risk' : '88 cm or more - substantially increased'));
      out.push('  Shape is a description of proportions, not a health diagnosis, and it');
      out.push('  says nothing about fitness. Visceral fat around the waist matters more');
      out.push('  than the silhouette, which is why the waist figure is listed above.');
      out.push('');
      out.push('Measurements are only as good as the tape: keep it level, snug but not');
      out.push('tight, and measure at the same time of day for comparable numbers.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 13. Bra size ================= */
  add({
    id: 'bra-size-calculator',
    name: '👙 Bra Size Calculator',
    group: 'Health Indicator Calculators',
    desc: 'Convert underbust and bust measurements into US, UK, EU and French bra sizes, plus sister sizes to try.',
    fields: [
      F('under', 'Underbust, snug (cm)', 78),
      F('bust', 'Bust at fullest (cm)', 94),
      S('region', 'Show sizes for', 'US', ['US', 'UK', 'EU', 'FR', 'AU'])
    ],
    run(v) {
      const under = clamp(num(v.under, 78), 55, 160);
      const bust = clamp(num(v.bust, 94), 60, 200);
      if (bust <= under) {
        return 'Bust measurement (' + nf(bust, 1) + ' cm) should be larger than the underbust (' + nf(under, 1) + ' cm).\nRe-measure with the tape level at the fullest part of the bust.';
      }
      const underIn = under / 2.54;
      const bustIn = bust / 2.54;
      // traditional US/UK band: even underbust + 4, odd + 5
      const bandUS = underIn % 2 < 0.5 ? Math.round(underIn / 2) * 2 + 4 : Math.round(underIn / 2) * 2 + 5;
      const cupDiff = bustIn - bandUS;
      const letters = ['AA', 'A', 'B', 'C', 'D', 'DD', 'E', 'F', 'FF', 'G', 'GG', 'H', 'HH', 'J'];
      const idx = clamp(Math.round(cupDiff), 0, letters.length - 1);
      const cup = letters[idx];
      const usCup = cup === 'E' ? 'DDD' : cup === 'FF' ? 'G' : cup;
      const euBand = Math.round(under / 5) * 5;
      const frBand = euBand + 15;
      const auBand = bandUS - 22;
      const region = ['US', 'UK', 'EU', 'FR', 'AU'].indexOf(String(v.region)) >= 0 ? String(v.region) : 'US';
      const primary = region === 'UK' ? bandUS + cup
        : region === 'EU' ? euBand + cup
          : region === 'FR' ? frBand + cup
            : region === 'AU' ? auBand + cup
              : bandUS + usCup;
      const out = [];
      out.push(head('Bra size estimate'));
      out.push(kv('Underbust (snug)', nf(under, 1) + ' cm (' + nf(underIn, 1) + ' in)'));
      out.push(kv('Bust (fullest)', nf(bust, 1) + ' cm (' + nf(bustIn, 1) + ' in)'));
      out.push(kv('Bust minus underbust', nf(bust - under, 1) + ' cm (' + nf(cupDiff, 1) + ' in against the band)'));
      out.push(kv('Result for ' + region, primary));
      out.push('');
      out.push(sub('Same bra, different labels'));
      out.push(row(['System', 'Size'], [-10, 12]));
      out.push(row(['US', bandUS + usCup], [-10, 12]));
      out.push(row(['UK', bandUS + cup], [-10, 12]));
      out.push(row(['EU', euBand + cup], [-10, 12]));
      out.push(row(['FR/ES', frBand + cup], [-10, 12]));
      out.push(row(['AU/NZ', auBand + cup + ' (band in cm: ' + euBand + ')'], [-10, 12]));
      out.push(row(['JP', euBand + cup.replace('DD', 'E')], [-10, 12]));
      out.push('');
      out.push(sub('Sister sizes worth trying'));
      const sisters = [];
      for (let d = -2; d <= 2; d += 2) {
        if (d === 0) continue;
        const b = bandUS + d;
        const ci = clamp(idx - d / 2, 0, letters.length - 1);
        sisters.push(b + (letters[ci] === 'E' ? 'DDD' : letters[ci] === 'FF' ? 'G' : letters[ci]) + ' (US)');
      }
      sisters.forEach((s) => out.push('  - ' + s));
      out.push('  A sister size keeps the cup volume but moves the band.');
      out.push('');
      out.push(sub('Fit checklist'));
      out.push('  Band sits level and stays put when you lift your arms.');
      out.push('  Centre panel lies flat against the breastbone.');
      out.push('  No spill at the top, no empty space at the bottom.');
      out.push('  Wires sit on the ribcage, not on breast tissue.');
      out.push('  Shoulder straps stay up without digging in.');
      out.push('');
      out.push('Cup volume depends on the manufacturer as much as the label, and bodies');
      out.push('change with cycle, weight and age, so try before you buy when you can.');
      out.push('Measurements with a bra on give a more useful band reading.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 14. How much should I weigh ================= */
  add({
    id: 'how-much-should-i-weigh',
    name: 'How Much Should I Weigh?',
    group: 'Health Indicator Calculators',
    desc: 'Show a healthy weight range from your height, then place your current weight on that range.',
    fields: [
      F('height', 'Height (cm)', 170),
      S('sex', 'Sex', 'male', ['male', 'female']),
      S('frame', 'Build', 'medium', ['small', 'medium', 'large']),
      F('weight', 'Current weight (kg)', 74),
      F('age', 'Age (years)', 35)
    ],
    run(v) {
      const h = clamp(num(v.height, 170), 120, 230);
      const male = String(v.sex) === 'male';
      const frame = String(v.frame);
      const w = clamp(num(v.weight, 74), 20, 400);
      const age = clamp(num(v.age, 35), 2, 110);
      const m = h / 100;
      const lo = 18.5 * m * m;
      const hi = 24.9 * m * m;
      const bmi = safeDiv(w, m * m, 0);
      const frameAdj = frame === 'small' ? 0.9 : frame === 'large' ? 1.1 : 1;
      const target = clamp(w, lo, hi);
      const out = [];
      out.push(head('Healthy weight for ' + nf(h, 0) + ' cm'));
      out.push(kv('Healthy BMI band', '18.5 to 24.9'));
      out.push(kv('Weight range', nf(lo, 1) + ' to ' + nf(hi, 1) + ' kg'));
      out.push(kv('Mid-point', nf((lo + hi) / 2, 1) + ' kg'));
      out.push(kv('Range for ' + frame + ' build', nf(lo * frameAdj, 1) + ' to ' + nf(hi * frameAdj, 1) + ' kg'));
      out.push('');
      out.push(sub('Your current weight'));
      out.push(kv('Weight now', nf(w, 1) + ' kg'));
      out.push(kv('BMI now', nf(bmi, 1) + '  (' + (bmi < 18.5 ? 'underweight' : bmi < 25 ? 'healthy' : bmi < 30 ? 'overweight' : 'obese') + ')'));
      out.push(kv('Position in range', bar(clamp((bmi - 15) / (32 - 15), 0, 1), 22) + ' ' + nf(bmi, 1)));
      out.push(kv('Change to reach range', w > hi ? 'lose ' + nf(w - hi, 1) + ' kg' : w < lo ? 'gain ' + nf(lo - w, 1) + ' kg' : 'already inside'));
      out.push(kv('Distance to mid-point', nf(Math.abs(w - (lo + hi) / 2), 1) + ' kg ' + (w > (lo + hi) / 2 ? 'above' : 'below')));
      out.push('');
      out.push(sub('Age note'));
      out.push(age >= 65
        ? '  For adults over 65 a BMI of 23-28 is often considered reasonable: a little'
        : '  BMI bands are fixed for adults; a slightly higher weight is common with age');
      out.push(age >= 65
        ? '  extra weight is protective against frailty, so do not chase a low BMI.'
        : '  because muscle mass falls. Strength work protects the muscle you have.');
      out.push('');
      out.push(sub('Beyond the scale'));
      out.push('  BMI ignores muscle, bone, pregnancy and ethnic differences: South Asian');
      out.push('  and other Asian populations often use 23 as the top of the healthy band.');
      out.push('  Waist matters too: keep it under 80 cm (women) or 90 cm (men) if you can.');
      out.push('  A tape measure, a strength routine and how clothes fit say more than one number.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 15. Ideal weight ================= */
  add({
    id: 'ideal-weight-calculator',
    name: 'Ideal Weight Calculator',
    group: 'Health Indicator Calculators',
    desc: 'Compare four classic ideal-weight formulas side by side and adjust the result for build and frame size.',
    fields: [
      F('height', 'Height (cm)', 178),
      S('sex', 'Sex', 'male', ['male', 'female']),
      S('frame', 'Frame size', 'medium', ['small', 'medium', 'large']),
      F('weight', 'Current weight (kg)', 82)
    ],
    run(v) {
      const h = clamp(num(v.height, 178), 120, 230);
      const male = String(v.sex) === 'male';
      const frame = String(v.frame);
      const w = clamp(num(v.weight, 82), 20, 400);
      const inchesOver60 = h / 2.54 - 60;
      const base = male ? 50 : 45.5;
      const devine = base + 2.3 * Math.max(0, inchesOver60);
      const robinson = (male ? 52 : 49) + (male ? 1.9 : 1.7) * Math.max(0, inchesOver60);
      const miller = (male ? 56.2 : 53.1) + (male ? 1.41 : 1.36) * Math.max(0, inchesOver60);
      const hamwi = base + (male ? 2.7 : 2.2) * Math.max(0, inchesOver60);
      const bmiBased = 22 * Math.pow(h / 100, 2);
      const list = [['Devine (1974)', devine], ['Robinson (1983)', robinson], ['Miller (1983)', miller], ['Hamwi (1964)', hamwi], ['BMI 22 target', bmiBased]];
      const avg = list.reduce((s, x) => s + x[1], 0) / list.length;
      const frameAdj = frame === 'small' ? 0.91 : frame === 'large' ? 1.09 : 1;
      const out = [];
      out.push(head('Ideal weight estimates'));
      out.push(kv('Height', nf(h, 1) + ' cm (' + nf(h / 2.54, 1) + ' in)'));
      out.push(kv('Over 5 ft', nf(Math.max(0, inchesOver60), 1) + ' in'));
      out.push('');
      out.push(sub('Formulas'));
      out.push(row(['Method', 'Weight'], [-20, 12]));
      list.forEach((x) => out.push(row([x[0], nf(x[1], 1) + ' kg'], [-20, 12])));
      out.push(row(['Average', nf(avg, 1) + ' kg'], [-20, 12]));
      out.push(row(['Adjusted for ' + frame + ' frame', nf(avg * frameAdj, 1) + ' kg'], [-20, 12]));
      out.push('');
      out.push(sub('Your position'));
      out.push(kv('Current weight', nf(w, 1) + ' kg'));
      out.push(kv('Difference from average', (w >= avg ? '+' : '') + nf(w - avg, 1) + ' kg'));
      out.push(kv('Current BMI', nf(safeDiv(w, Math.pow(h / 100, 2), 0), 1)));
      out.push(kv('BMI at average ideal', '22.0'));
      out.push(kv('Gauge', bar(clamp(safeDiv(w, avg * 1.35, 0), 0, 1), 22) + ' current vs ' + nf(avg, 0) + ' kg'));
      out.push('');
      out.push(sub('Reading it honestly'));
      out.push('  Devine, Robinson, Miller and Hamwi were built for drug dosing decades ago,');
      out.push('  from mostly white male cohorts: they ignore muscle, bone width and age.');
      out.push('  A trained athlete can sit above every number here and be perfectly healthy.');
      out.push('  Use the spread, not a single figure, and treat the healthy BMI range');
      out.push('  (18.5-24.9, or up to 23 for South Asian adults) as the outer guide.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 16. Lean body mass ================= */
  add({
    id: 'lean-body-mass-calculator',
    name: 'Lean Body Mass Calculator',
    group: 'Health Indicator Calculators',
    desc: 'Estimate fat-free mass from height and weight with three formulas, plus body-fat percentage and fat-free mass index.',
    fields: [
      S('sex', 'Sex', 'male', ['male', 'female']),
      F('weight', 'Weight (kg)', 76),
      F('height', 'Height (cm)', 176),
      F('waist', 'Waist at navel (cm, optional)', 84),
      F('neck', 'Neck circumference (cm, optional)', 38),
      F('hip', 'Hip circumference (cm, women only)', 96)
    ],
    run(v) {
      const male = String(v.sex) === 'male';
      const w = clamp(num(v.weight, 76), 25, 300);
      const h = clamp(num(v.height, 176), 120, 230);
      const waist = clamp(num(v.waist, 84), 30, 200);
      const neck = clamp(num(v.neck, 38), 20, 80);
      const hip = clamp(num(v.hip, 96), 40, 220);
      const boer = male ? 0.407 * w + 0.267 * h - 19.2 : 0.252 * w + 0.473 * h - 48.3;
      const james = male ? 1.1 * w - 128 * Math.pow(w / h, 2) : 1.07 * w - 148 * Math.pow(w / h, 2);
      const hume = male ? 0.32810 * w + 0.33929 * h - 29.5336 : 0.29569 * w + 0.41813 * h - 43.2933;
      const list = [['Boer', boer], ['James', james], ['Hume', hume]].filter((x) => Number.isFinite(x[1]) && x[1] > 0 && x[1] < w + 5);
      const avg = list.length ? list.reduce((s, x) => s + x[1], 0) / list.length : w * 0.75;
      const inWaist = waist / 2.54, inNeck = neck / 2.54, inHip = hip / 2.54, inH = h / 2.54;
      let navy = 0;
      if (inWaist > inNeck + 0.5 && inH > 0) {
        navy = male
          ? 86.010 * Math.log10(inWaist - inNeck) - 70.041 * Math.log10(inH) + 36.76
          : 163.205 * Math.log10(inWaist + inHip - inNeck) - 97.684 * Math.log10(inH) - 78.387;
      }
      const bfFormula = clamp(safeDiv(w - avg, w, 0) * 100, 0, 70);
      const out = [];
      out.push(head('Lean body mass'));
      out.push(kv('Weight / height', nf(w, 1) + ' kg / ' + nf(h, 1) + ' cm'));
      out.push(kv('BMI', nf(safeDiv(w, Math.pow(h / 100, 2), 0), 1)));
      out.push('');
      out.push(sub('Formulas'));
      out.push(row(['Method', 'Lean mass', 'Fat mass', 'Body fat'], [-10, -11, -11, 9]));
      list.forEach((x) => {
        const fat = Math.max(0, w - x[1]);
        out.push(row([x[0], nf(x[1], 1) + ' kg', nf(fat, 1) + ' kg', nf(safeDiv(fat, w, 0) * 100, 1) + '%'], [-10, -11, -11, 9]));
      });
      out.push(row(['Average', nf(avg, 1) + ' kg', nf(w - avg, 1) + ' kg', nf(bfFormula, 1) + '%'], [-10, -11, -11, 9]));
      out.push('');
      out.push(sub('Fat-free mass index'));
      const ffmi = safeDiv(avg, Math.pow(h / 100, 2), 0);
      out.push(kv('FFMI', nf(ffmi, 1) + '  (' + (ffmi < 18 ? 'below average' : ffmi < 20 ? 'average' : ffmi < 22 ? 'above average' : ffmi < 24 ? 'muscular' : 'high muscle mass') + ')'));
      out.push(kv('Normalised FFMI', nf(ffmi + 6.1 * (1.8 - h / 100), 1)));
      out.push('');
      if (navy > 0) {
        out.push(sub('Navy tape check'));
        out.push(kv('Body fat (Navy method)', nf(navy, 1) + '%'));
        out.push(kv('Lean mass from Navy', nf(w * (1 - navy / 100), 1) + ' kg'));
        out.push(kv('Gap vs formulas', nf(w * (1 - navy / 100) - avg, 1) + ' kg'));
        out.push(row(['Tape site', 'Value'], [-18, 10]));
        out.push(row(['Waist', nf(waist, 1) + ' cm'], [-18, 10]));
        out.push(row(['Neck', nf(neck, 1) + ' cm'], [-18, 10]));
        if (!male) out.push(row(['Hip', nf(hip, 1) + ' cm'], [-18, 10]));
      } else {
        out.push(sub('Navy tape check'));
        out.push('  Add waist and neck measurements (and hip if female) above to cross-check');
        out.push('  the formula estimate with a tape-based body-fat reading.');
      }
      out.push('');
      out.push(sub('Typical body-fat reference points'));
      out.push('  Men: essential 2-5%, athletic 6-13%, fit 14-17%, average 18-24%, high 25%+.');
      out.push('  Women: essential 10-13%, athletic 14-20%, fit 21-24%, average 25-31%, high 32%+.');
      out.push('  Lean mass falls slowly after about 30 unless you do strength work;');
      out.push('  protein and resistance training are what protect it.');
      out.push('');
      out.push('Formulas assume average body composition. Very muscular or very lean people');
      out.push('can be off by several kilograms, so compare trends over months, not one reading.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 17. Waist to hip ratio ================= */
  add({
    id: 'waist-to-hip-ratio-calculator',
    name: 'Waist to Hip Ratio Calculator',
    group: 'Health Indicator Calculators',
    desc: 'Compute waist-to-hip ratio and read it against WHO risk bands for abdominal fat.',
    fields: [
      F('waist', 'Waist at narrowest (cm)', 82),
      F('hip', 'Hip at fullest (cm)', 100),
      S('sex', 'Sex', 'male', ['male', 'female'])
    ],
    run(v) {
      const waist = clamp(num(v.waist, 82), 30, 250);
      const hip = clamp(num(v.hip, 100), 40, 250);
      if (!(hip > 0)) return 'Enter a hip measurement greater than zero (measured at the fullest part).';
      const male = String(v.sex) === 'male';
      const whr = waist / hip;
      const lo = male ? 0.9 : 0.8;
      const hi = male ? 1.0 : 0.85;
      const band = whr < lo ? 'low risk' : whr <= hi ? 'moderate risk' : 'high risk';
      const out = [];
      out.push(head('Waist to hip ratio'));
      out.push(kv('Waist', nf(waist, 1) + ' cm'));
      out.push(kv('Hip', nf(hip, 1) + ' cm'));
      out.push(kv('Waist to hip ratio', nf(whr, 3)));
      out.push(kv('Risk band (WHO, ' + (male ? 'men' : 'women') + ')', band));
      out.push(kv('Thresholds', (male ? 'under 0.90 low, 0.90-1.00 moderate, over 1.00 high' : 'under 0.80 low, 0.80-0.85 moderate, over 0.85 high')));
      out.push('');
      out.push(sub('Scale'));
      out.push('  0.65 ' + (whr < 0.65 ? '>=' : '-') + '----|----|----|----|----|---- ' + (whr > 1.15 ? '<=' : '-') + ' 1.15');
      out.push('        ' + bar(clamp((whr - 0.65) / 0.5, 0, 1), 34));
      out.push('        ' + ' '.repeat(Math.round(clamp((lo - 0.65) / 0.5, 0, 1) * 34)) + '^ moderate starts at ' + nf(lo, 2));
      out.push('');
      out.push(sub('Waist alone (also useful)'));
      out.push(kv('Waist risk', male
        ? (waist < 94 ? 'under 94 cm - lower risk' : waist <= 102 ? '94-102 cm - increased risk' : 'over 102 cm - substantially increased')
        : (waist < 80 ? 'under 80 cm - lower risk' : waist <= 88 ? '80-88 cm - increased risk' : 'over 88 cm - substantially increased')));
      out.push(kv('Waist to height', nf(safeDiv(waist, 170, 0), 2) + ' (assuming 170 cm height - use the WHtR tool for your own)'));
      out.push('');
      out.push(sub('What it measures'));
      out.push('  Waist-to-hip ratio tracks how much fat sits around the abdomen. Fat stored');
      out.push('  there is more strongly linked to heart disease and type 2 diabetes than fat');
      out.push('  on the hips and thighs, which is why the ratio is used alongside BMI.');
      out.push('  It is a screening indicator, not a diagnosis, and it does not distinguish');
      out.push('  visceral fat from subcutaneous fat.');
      out.push('');
      out.push('Measure the waist at the narrowest point between ribs and hips, breathing out');
      out.push('normally, and the hip at the fullest part with feet together.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 18. WHtR ================= */
  add({
    id: 'whtr-calculator',
    name: 'WHtR Calculator',
    group: 'Health Indicator Calculators',
    desc: 'Compute waist-to-height ratio, read the guidance bands and see the waist size that equals half your height.',
    fields: [
      F('waist', 'Waist circumference (cm)', 86),
      F('height', 'Height (cm)', 172),
      S('sex', 'Sex', 'male', ['male', 'female'])
    ],
    run(v) {
      const waist = clamp(num(v.waist, 86), 30, 250);
      const h = clamp(num(v.height, 172), 120, 230);
      const male = String(v.sex) === 'male';
      const r = waist / h;
      let band, advice;
      if (r < 0.4) { band = 'below the usual range'; advice = 'Check the measurements - a ratio under 0.4 is unusual for adults.'; }
      else if (r < 0.5) { band = 'healthy central fat'; advice = 'Keep the waist under half your height and you are in the target zone.'; }
      else if (r < 0.6) { band = 'increased central fat'; advice = 'Losing about ' + nf(waist - h * 0.5, 1) + ' cm from the waist would bring you to 0.50.'; }
      else { band = 'high central fat'; advice = 'A ratio of 0.6 or more carries the highest risk; a clinician visit is worthwhile.'; }
      const target = h * 0.5;
      const out = [];
      out.push(head('Waist to height ratio'));
      out.push(kv('Waist', nf(waist, 1) + ' cm'));
      out.push(kv('Height', nf(h, 1) + ' cm'));
      out.push(kv('Ratio', nf(r, 3)));
      out.push(kv('Band', band));
      out.push(kv('Waist at 0.50', nf(target, 1) + ' cm (your half-height line)'));
      out.push(kv('Difference from 0.50', (waist - target >= 0 ? '+' : '') + nf(waist - target, 1) + ' cm'));
      out.push('');
      out.push(sub('Where you sit'));
      const mark = (c) => (c ? '  << here' : '');
      out.push('  under 0.40     lowest risk' + mark(r < 0.4));
      out.push('  0.40-0.49      healthy range' + mark(r >= 0.4 && r < 0.5));
      out.push('  0.50-0.59      increased risk' + mark(r >= 0.5 && r < 0.6));
      out.push('  0.60 and up    high risk' + mark(r >= 0.6));
      out.push('');
      out.push('  ' + bar(clamp((r - 0.35) / 0.35, 0, 1), 30) + ' ' + nf(r, 2));
      out.push('  ' + '^0.35' + ' '.repeat(26) + '^0.70');
      out.push('');
      out.push(sub('Practical targets'));
      out.push(kv('Waist for 0.45', nf(h * 0.45, 1) + ' cm (a comfortable buffer)'));
      out.push(kv('Waist for 0.50', nf(h * 0.50, 1) + ' cm (the usual target)'));
      out.push(kv('Waist for 0.55', nf(h * 0.55, 1) + ' cm (upper edge)'));
      out.push(kv('Approx BMI equivalent', nf(r * 30, 1) + ' - rough only, waist adds information BMI misses'));
      out.push('');
      out.push(sub('Why "keep your waist to less than half your height"'));
      out.push('  The advice is simple enough to remember without a calculator, and it works');
      out.push('  across heights, sexes and most ethnic groups better than waist alone.');
      out.push('  It still cannot see inside the abdomen, so pair it with blood pressure,');
      out.push('  lipids and glucose when you are assessing risk properly.');
      out.push('  NICE guidance puts 0.4-0.49 as healthy, 0.5-0.59 as increased risk and');
      out.push('  0.6 and above as high risk for ' + (male ? 'men' : 'women') + ' as well as the general population.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 19. ANC ================= */
  add({
    id: 'anc-calculator',
    name: 'ANC Calculator',
    group: 'Medical Calculators',
    desc: 'Work out absolute neutrophil count from a white cell count and differential, with febrile neutropenia risk bands.',
    fields: [
      F('wbc', 'White blood cells (x10^3 per uL)', 4.8),
      F('neut', 'Neutrophils (%)', 54),
      F('bands', 'Band forms (%)', 4),
      F('temp', 'Temperature (degrees C, optional)', 37.2)
    ],
    run(v) {
      const wbc = clamp(num(v.wbc, 4.8), 0, 500);
      const neut = clamp(num(v.neut, 54), 0, 100);
      const bands = clamp(num(v.bands, 4), 0, 100);
      const temp = clamp(num(v.temp, 37.2), 30, 45);
      const pctSum = neut + bands;
      const anc = wbc * 1000 * pctSum / 100;
      const out = [];
      out.push(head('Absolute neutrophil count'));
      out.push(kv('WBC', nf(wbc, 2) + ' x10^3/uL'));
      out.push(kv('Neutrophils + bands', nf(neut, 0) + '% + ' + nf(bands, 0) + '% = ' + nf(pctSum, 1) + '%'));
      if (pctSum > 100) {
        out.push('');
        out.push('The differential percentages add up to more than 100%. Re-check the report');
        out.push('before using the number below.');
      }
      out.push(kv('ANC', nf(anc, 0) + ' cells/uL  (' + nf(anc / 1000, 2) + ' x10^3/uL)'));
      out.push('');
      out.push(sub('Severity'));
      const bandsList = [
        ['Normal', 1500, Infinity, 'neutrophils adequate'],
        ['Mild neutropenia', 1000, 1500, 'usually monitored, no routine restriction'],
        ['Moderate neutropenia', 500, 1000, 'infection risk clearly raised'],
        ['Severe neutropenia', 100, 500, 'fever needs urgent assessment'],
        ['Profound neutropenia', 0, 100, 'highest risk, urgent care']
      ];
      bandsList.forEach((b) => {
        const inBand = anc >= b[1] && anc < b[2];
        out.push('  ' + (inBand ? '>' : ' ') + ' ' + b[0].padEnd(22) + (b[1] === 0 ? '<100' : nf(b[1], 0) + '-' + (b[2] === Infinity ? '' : nf(b[2], 0))).padEnd(10) + ' ' + b[3]);
      });
      out.push('');
      out.push(sub('Fever check'));
      const febrile = temp >= 38.0;
      out.push(kv('Temperature', nf(temp, 1) + ' C'));
      if (anc < 500 && febrile) {
        out.push('  FEVER + SEVERE NEUTROPENIA: this is a medical emergency. Contact the');
        out.push('  treating team or emergency services immediately; do not wait for the');
        out.push('  next day or try to treat it at home.');
      } else if (anc < 500) {
        out.push('  Severe neutropenia without fever: report it to the treating team promptly,');
        out.push('  avoid crowds and check temperature regularly.');
      } else if (febrile) {
        out.push('  Fever with an adequate ANC still deserves same-day medical advice.');
      } else {
        out.push('  No fever and ANC in a safer band - continue routine monitoring.');
      }
      out.push('');
      out.push(sub('What ANC means'));
      out.push('  Neutrophils are the first responders against bacterial infection. ANC is');
      out.push('  the count of mature plus band neutrophils per microlitre of blood.');
      out.push('  It falls with chemotherapy, some antivirals and antithyroid drugs, marrow');
      out.push('  disease, severe sepsis and certain vitamin deficiencies.');
      out.push('  A single low value is re-checked: the trend over days guides treatment.');
      out.push('  Reference ranges differ slightly by laboratory and by age in children.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 20. APGAR ================= */
  add({
    id: 'apgar-score-calculator',
    name: 'APGAR Score Calculator',
    group: 'Medical Calculators',
    desc: 'Score appearance, pulse, grimace, activity and respiration at 1 and 5 minutes and read the total.',
    fields: [
      S('appearance', 'Appearance (skin colour)', '2 - completely pink', ['0 - central pallor or blue all over', '1 - blue hands and feet', '2 - completely pink']),
      S('pulse', 'Pulse (heart rate)', '2 - 100 per minute or more', ['0 - absent', '1 - under 100 per minute', '2 - 100 per minute or more']),
      S('grimace', 'Grimace (reflex irritability)', '2 - cry, cough or sneeze', ['0 - no response', '1 - grimace or weak cry', '2 - cry, cough or sneeze']),
      S('activity', 'Activity (muscle tone)', '2 - active movement', ['0 - floppy', '1 - some flexion', '2 - active movement']),
      S('respiration', 'Respiration (breathing effort)', '2 - good cry, regular effort', ['0 - absent', '1 - slow or irregular', '2 - good cry, regular effort']),
      F('heartRate', 'Measured heart rate (bpm, optional)', 140)
    ],
    run(v) {
      const pick = (x) => clamp(Math.round(num(String(x).charAt(0), 0)), 0, 2);
      const a = pick(v.appearance), p = pick(v.pulse), g = pick(v.grimace), ac = pick(v.activity), r = pick(v.respiration);
      const total = a + p + g + ac + r;
      const hr = clamp(num(v.heartRate, 140), 0, 300);
      const out = [];
      out.push(head('APGAR score'));
      out.push(row(['Component', 'Score'], [-30, 7]));
      out.push(row(['Appearance', String(a)], [-30, 7]));
      out.push(row(['Pulse', String(p)], [-30, 7]));
      out.push(row(['Grimace', String(g)], [-30, 7]));
      out.push(row(['Activity', String(ac)], [-30, 7]));
      out.push(row(['Respiration', String(r)], [-30, 7]));
      out.push(row(['TOTAL', String(total) + ' / 10'], [-30, 7]));
      out.push('');
      out.push(sub('Interpretation'));
      const band = total >= 7 ? 'reassuringly normal' : total >= 4 ? 'moderately abnormal' : 'low, needs attention';
      out.push(kv('Band', band));
      out.push(kv('Score', String(total) + ' of 10'));
      if (total >= 7) {
        out.push('  Most newborns score 7-9: hands and feet often stay blue for a few minutes,');
        out.push('  which is why 10 is not the usual score.');
      } else if (total >= 4) {
        out.push('  A score of 4-6 usually prompts stimulation, airway positioning and oxygen,');
        out.push('  with reassessment every 5 minutes until it improves.');
      } else {
        out.push('  A score of 0-3 means the baby needs immediate resuscitation.');
      }
      out.push('');
      out.push(sub('Context'));
      out.push(kv('Measured heart rate', nf(hr, 0) + ' bpm ' + (hr >= 100 ? '(2 points on pulse)' : hr > 0 ? '(1 point on pulse)' : '(0 points on pulse)')));
      out.push('  Record the score at 1 minute and again at 5 minutes; if the 5-minute score');
      out.push('  is below 7, continue scoring every 5 minutes up to 20 minutes.');
      out.push('  The 1-minute score reflects how the baby tolerated birth, the 5-minute score');
      out.push('  reflects response to resuscitation - it is not a predictor of later outcome');
      out.push('  on its own, and it must never be used to decide who gets resuscitation.');
      out.push('  Preterm babies, sedation and congenital conditions all shift the score.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 21. Blood type ================= */
  add({
    id: 'blood-type-calculator',
    name: 'Blood Type Calculator',
    group: 'Medical Calculators',
    desc: 'List the ABO and Rh blood types two parents can pass on, with the probability of each outcome.',
    fields: [
      S('p1abo', 'Parent 1 ABO type', 'A', ['A', 'B', 'AB', 'O']),
      S('p1rh', 'Parent 1 Rh', '+', ['+', '-']),
      S('p2abo', 'Parent 2 ABO type', 'B', ['A', 'B', 'AB', 'O']),
      S('p2rh', 'Parent 2 Rh', '+', ['+', '-'])
    ],
    run(v) {
      const alleles = (abo) => abo === 'A' ? ['A', 'i'] : abo === 'B' ? ['B', 'i'] : abo === 'AB' ? ['A', 'B'] : ['i', 'i'];
      const pheno = (x, y) => {
        const s = [x, y].sort().join('');
        if (s === 'ii') return 'O';
        if (s === 'AB') return 'AB';
        if (s.indexOf('A') >= 0 && s.indexOf('B') >= 0) return 'AB';
        if (s.indexOf('A') >= 0) return 'A';
        if (s.indexOf('B') >= 0) return 'B';
        return 'O';
      };
      const aboOk = (x) => (['A', 'B', 'AB', 'O'].indexOf(String(x)) >= 0 ? String(x) : 'O');
      const rhOk = (x) => (['+', '-'].indexOf(String(x)) >= 0 ? String(x) : '+');
      const p1 = aboOk(v.p1abo), p2 = aboOk(v.p2abo);
      const a1 = alleles(p1), a2 = alleles(p2);
      const counts = {};
      a1.forEach((x) => a2.forEach((y) => {
        const k = pheno(x, y);
        counts[k] = (counts[k] || 0) + 1;
      }));
      const total = a1.length * a2.length;
      // Rh: positive assumed heterozygous (Dd); negative is dd
      const d1 = rhOk(v.p1rh) === '-' ? ['d'] : ['D', 'd'];
      const d2 = rhOk(v.p2rh) === '-' ? ['d'] : ['D', 'd'];
      const rhCounts = { '+': 0, '-': 0 };
      d1.forEach((x) => d2.forEach((y) => { rhCounts[(x === 'D' || y === 'D') ? '+' : '-'] += 1; }));
      const rhTotal = d1.length * d2.length;
      const out = [];
      out.push(head('Possible blood types for a child'));
      out.push(kv('Parent 1', p1 + ' ' + rhOk(v.p1rh) + ' (gametes ' + a1.join(', ') + ')'));
      out.push(kv('Parent 2', p2 + ' ' + rhOk(v.p2rh) + ' (gametes ' + a2.join(', ') + ')'));
      out.push('');
      out.push(sub('ABO possibilities'));
      out.push(row(['Type', 'Chance'], [-8, 9]));
      const order = ['O', 'A', 'B', 'AB'];
      let possible = [];
      order.forEach((k) => {
        if (!counts[k]) return;
        possible.push(k);
        out.push(row([k, nf(counts[k] / total * 100, 0) + '%'], [-8, 9]));
      });
      out.push('');
      out.push(sub('Rh possibilities'));
      out.push(row(['Rh', 'Chance'], [-8, 9]));
      out.push(row(['+', nf(rhCounts['+'] / rhTotal * 100, 0) + '%'], [-8, 9]));
      if (rhCounts['-']) out.push(row(['-', nf(rhCounts['-'] / rhTotal * 100, 0) + '%'], [-8, 9]));
      out.push('');
      out.push(sub('Combined'));
      const combos = [];
      possible.forEach((k) => {
        ['+', '-'].forEach((rh) => {
          const chance = (counts[k] / total) * (rhCounts[rh] / rhTotal);
          if (chance > 0) combos.push([k + ' ' + rh, chance]);
        });
      });
      combos.sort((x, y) => y[1] - x[1]);
      combos.forEach((c) => out.push('  ' + String(c[0]).padEnd(6) + nf(c[1] * 100, 0) + '% ' + bar(c[1], 16)));
      out.push('');
      out.push(sub('Assumptions inside these numbers'));
      out.push('  An A parent is treated as AO, not AA, because that is the common case;');
      out.push('  a B parent likewise as BO. Where a parent is actually AA or BB, the');
      out.push('  probabilities for the other type drop out entirely.');
      out.push('  An Rh-positive parent is treated as Dd, since homozygous DD is less common.');
      out.push('  If the genotype is known from testing, the numbers here will overstate');
      out.push('  how many different types are possible.');
      out.push('');
      out.push(sub('Why blood type matters in pregnancy'));
      out.push('  An Rh-negative mother with an Rh-positive baby can become sensitised,');
      out.push('  which affects later pregnancies; anti-D prophylaxis prevents that.');
      out.push('  This tool cannot determine a real blood type - only a laboratory test can.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 22. BSA ================= */
  add({
    id: 'bsa-calculator',
    name: 'BSA Calculator',
    group: 'Medical Calculators',
    desc: 'Body surface area from four validated formulas, ready for drug dosing, fluid resuscitation and indexed measurements.',
    fields: [
      F('weight', 'Weight (kg)', 68),
      F('height', 'Height (cm)', 172)
    ],
    run(v) {
      const w = clamp(num(v.weight, 68), 0.5, 300);
      const h = clamp(num(v.height, 172), 30, 230);
      const mosteller = Math.sqrt(h * w / 3600);
      const dubois = 0.007184 * Math.pow(h, 0.725) * Math.pow(w, 0.425);
      const haycock = 0.024265 * Math.pow(h, 0.3964) * Math.pow(w, 0.5378);
      const wg = w * 1000;
      const boyd = 0.0003207 * Math.pow(h, 0.3) * Math.pow(wg, 0.7285 - 0.0188 * Math.log10(wg));
      const list = [['Mosteller', mosteller], ['Du Bois', dubois], ['Haycock', haycock], ['Boyd', boyd]];
      const avg = list.reduce((s, x) => s + x[1], 0) / list.length;
      const vals = list.map((x) => x[1]);
      const out = [];
      out.push(head('Body surface area'));
      out.push(kv('Weight / height', nf(w, 1) + ' kg / ' + nf(h, 1) + ' cm'));
      out.push('');
      out.push(sub('Formulas'));
      out.push(row(['Method', 'BSA (m2)', 'vs Mosteller'], [-12, -9, 15]));
      list.forEach((x) => {
        const diff = safeDiv(x[1] - mosteller, mosteller, 0) * 100;
        out.push(row([x[0], nf(x[1], 3), (diff >= 0 ? '+' : '') + nf(diff, 1) + '%'], [-12, -9, 15]));
      });
      out.push(row(['Average', nf(avg, 3), ''], [-12, -9, 15]));
      out.push(row(['Spread', nf(Math.max.apply(null, vals) - Math.min.apply(null, vals), 3) + ' m2', 'between extremes'], [-12, -9, 15]));
      out.push('');
      out.push(sub('Common uses'));
      const val = mosteller;
      out.push(kv('Carboplatin Calvert dose', 'target AUC x (GFR + 25) mg, once GFR is known'));
      out.push(kv('Chemotherapy dose sweep', 'per m2 doses multiply by ' + nf(val, 3)));
      out.push(kv('Fluid bolus reference', '10 mL/kg = ' + nf(w * 10, 0) + ' mL'));
      out.push(kv('Cardiac index maths', 'divide a cardiac output by ' + nf(val, 3) + ' m2'));
      out.push(kv('BSA per kg', nf(safeDiv(val, w, 0), 4) + ' m2/kg'));
      out.push('');
      out.push(sub('Choosing a formula'));
      out.push('  Mosteller is the default in most clinics: it needs only height and weight');
      out.push('  and stays accurate across a wide range.');
      out.push('  Du Bois is the oldest and still used in nutrition and cardiology.');
      out.push('  Haycock is preferred in paediatrics and for small infants.');
      out.push('  Boyd suits very small or very large bodies, where the others drift.');
      out.push('  In obesity, all formulas read high because adipose tissue has less');
      out.push('  surface per kilogram; many protocols cap the BSA used for dosing.');
      out.push('');
      out.push('Never derive a chemotherapy or paediatric dose from this page alone: dosing');
      out.push('protocols specify the formula, rounding and caps to be used.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 23. BUN to creatinine ================= */
  add({
    id: 'bun-to-creatinine-ratio-calculator',
    name: 'BUN to Creatinine Ratio Calculator',
    group: 'Medical Calculators',
    desc: 'Compute the BUN-to-creatinine ratio from lab values and read it against the usual pre-renal, renal and post-renal patterns.',
    fields: [
      F('bun', 'Blood urea nitrogen (mg/dL)', 28),
      F('cr', 'Serum creatinine (mg/dL)', 1.1),
      S('crunit', 'Creatinine unit', 'mg/dL', ['mg/dL', 'umol/L'])
    ],
    run(v) {
      const bun = clamp(num(v.bun, 28), 0.5, 300);
      const raw = clamp(num(v.cr, 1.1), 0.05, 30);
      const unit = String(v.crunit);
      const cr = unit === 'umol/L' ? raw / 88.4 : raw;
      if (!(cr > 0)) return 'Enter a serum creatinine greater than zero.';
      const ratio = bun / cr;
      const band = ratio < 10 ? 'low' : ratio <= 20 ? 'normal range' : ratio <= 40 ? 'raised' : 'markedly raised';
      const out = [];
      out.push(head('BUN to creatinine ratio'));
      out.push(kv('BUN', nf(bun, 1) + ' mg/dL (' + nf(bun / 2.8, 1) + ' mmol/L urea)'));
      out.push(kv('Creatinine', nf(cr, 2) + ' mg/dL (' + nf(cr * 88.4, 0) + ' umol/L)'));
      out.push(kv('Ratio', nf(ratio, 1) + ' : 1'));
      out.push(kv('Band', band));
      out.push(kv('Scale', bar(clamp(ratio / 50, 0, 1), 24) + ' 10 / 20 / 40'));
      out.push('');
      out.push(sub('Patterns'));
      out.push(row(['Ratio', 'Typical pattern'], [7, 40]));
      out.push(row(['< 10', 'liver disease, low protein intake, over-hydration, SIADH'], [7, 40]));
      out.push(row(['10-20', 'unremarkable, or intrinsic kidney injury'], [7, 40]));
      out.push(row(['20-40', 'pre-renal: dehydration, bleeding, heart failure, diuretics'], [7, 40]));
      out.push(row(['> 40', 'strongly pre-renal, or upper GI bleed / steroid effect'], [7, 40]));
      out.push('');
      out.push(sub('Reading it for this case'));
      if (ratio > 20) {
        out.push('  A ratio above 20 with a raised creatinine usually points to reduced kidney');
        out.push('  perfusion rather than damaged tubules - fluid balance, blood pressure and');
        out.push('  any blood loss are the things to check first. A very high ratio with');
        out.push('  normal creatinine can also follow a large upper gastrointestinal bleed,');
        out.push('  because absorbed blood protein raises urea.');
      } else if (ratio < 10) {
        out.push('  A low ratio can reflect reduced urea production from liver disease, a');
        out.push('  low-protein diet, pregnancy or excessive fluid. It is common and often');
        out.push('  not concerning on its own, but it does hide pre-renal states.');
      } else {
        out.push('  A ratio in the 10-20 range is typical for intrinsic kidney injury and for');
        out.push('  many healthy people, so it adds little on its own; the creatinine trend');
        out.push('  and urine output carry more weight.');
      }
      out.push('');
      out.push(sub('Caveats that change the number'));
      out.push('  Creatinine depends on muscle mass: it reads low in frail, elderly or');
      out.push('  amputee patients and high in muscular or creatine-supplementing people.');
      out.push('  Urea rises with steroids, high protein intake, bleeding and catabolism.');
      out.push('  Both values shift with hydration, so repeat with the clinical picture.');
      out.push('  The ratio is a clue, not a diagnosis: urine sodium, microscopy and');
      out.push('  imaging usually decide the cause.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 24. Creatinine clearance ================= */
  add({
    id: 'creatinine-clearance-calculator',
    name: 'Creatinine Clearance Calculator',
    group: 'Medical Calculators',
    desc: 'Cockcroft-Gault creatinine clearance with ideal and adjusted body weight options, for kidney function and dose checks.',
    fields: [
      F('age', 'Age (years)', 62),
      F('weight', 'Weight (kg)', 78),
      F('height', 'Height (cm)', 172),
      F('cr', 'Serum creatinine (mg/dL)', 1.2),
      S('unit', 'Creatinine unit', 'mg/dL', ['mg/dL', 'umol/L']),
      S('sex', 'Sex', 'male', ['male', 'female']),
      S('bw', 'Weight to use', 'actual', ['actual', 'ideal', 'adjusted'])
    ],
    run(v) {
      const age = clamp(num(v.age, 62), 18, 110);
      const wt = clamp(num(v.weight, 78), 25, 300);
      const h = clamp(num(v.height, 172), 120, 230);
      const raw = clamp(num(v.cr, 1.2), 0.1, 25);
      const cr = String(v.unit) === 'umol/L' ? raw / 88.4 : raw;
      const male = String(v.sex) === 'male';
      const ibw = (male ? 50 : 45.5) + 0.91 * (h - 152.4);
      const ibwSafe = clamp(ibw, 25, 200);
      const adj = ibwSafe + 0.4 * (wt - ibwSafe);
      const mode = String(v.bw);
      const useW = mode === 'ideal' ? ibwSafe : mode === 'adjusted' ? Math.max(ibwSafe, adj) : wt;
      const cg = ((140 - age) * useW * (male ? 1 : 0.85)) / (72 * cr);
      const bsa = Math.sqrt(h * wt / 3600);
      const cgBsa = cg * 1.73 / Math.max(0.5, bsa);
      const out = [];
      out.push(head('Cockcroft-Gault creatinine clearance'));
      out.push(kv('Age / sex', nf(age, 0) + ' / ' + (male ? 'male' : 'female')));
      out.push(kv('Serum creatinine', nf(cr, 2) + ' mg/dL (' + nf(cr * 88.4, 0) + ' umol/L)'));
      out.push(kv('Actual weight', nf(wt, 1) + ' kg'));
      out.push(kv('Ideal body weight', nf(ibwSafe, 1) + ' kg (Devine)'));
      out.push(kv('Adjusted body weight', nf(adj, 1) + ' kg (IBW + 40% of excess)'));
      out.push(kv('Weight used', nf(useW, 1) + ' kg (' + mode + ')'));
      out.push('');
      out.push(sub('Result'));
      out.push(kv('Creatinine clearance', nf(cg, 1) + ' mL/min'));
      out.push(kv('Indexed to 1.73 m2', nf(cgBsa, 1) + ' mL/min/1.73m2'));
      out.push(kv('Chronic kidney disease stage', cg >= 90 ? 'stage 1 (normal)' : cg >= 60 ? 'stage 2 (mild)' : cg >= 30 ? 'stage 3 (moderate)' : cg >= 15 ? 'stage 4 (severe)' : 'stage 5 (kidney failure)'));
      out.push(kv('Gauge', bar(clamp(cg / 130, 0, 1), 24) + ' ' + nf(cg, 0) + ' mL/min'));
      out.push('');
      out.push(sub('Weight comparison'));
      out.push(row(['Basis', 'Weight', 'CrCl'], [-10, -9, 10]));
      out.push(row(['Actual', nf(wt, 1) + ' kg', nf(((140 - age) * wt * (male ? 1 : 0.85)) / (72 * cr), 1)], [-10, -9, 10]));
      out.push(row(['Ideal', nf(ibwSafe, 1) + ' kg', nf(((140 - age) * ibwSafe * (male ? 1 : 0.85)) / (72 * cr), 1)], [-10, -9, 10]));
      out.push(row(['Adjusted', nf(adj, 1) + ' kg', nf(((140 - age) * adj * (male ? 1 : 0.85)) / (72 * cr), 1)], [-10, -9, 10]));
      out.push('');
      out.push(sub('How to pick the weight'));
      out.push('  Actual weight is right when the patient is close to ideal weight.');
      out.push('  Ideal body weight is used by many drug labels for obese patients, because');
      out.push('  creatinine production does not rise in proportion to fat.');
      out.push('  Adjusted body weight is a middle course preferred in some protocols');
      out.push('  for obese patients; use whichever your local dosing guideline specifies.');
      out.push('');
      out.push(sub('Limits'));
      out.push('  Cockcroft-Gault estimates clearance from creatinine, so it over-reads when');
      out.push('  muscle mass is low (frailty, amputation, cachexia) and under-reads in');
      out.push('  bodybuilders. It is unreliable at extremes of weight and in acute kidney');
      out.push('  injury where creatinine has not yet plateaued.');
      out.push('  For staging chronic kidney disease, laboratories report an eGFR by');
      out.push('  CKD-EPI instead; the two numbers are not interchangeable.');
      out.push('');
      out.push('Dose adjustments in the product label usually refer to Cockcroft-Gault, so');
      out.push('quote the number, the weight basis and the formula together.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 25. FENa ================= */
  add({
    id: 'fena-calculator',
    name: 'FENa Calculator',
    group: 'Medical Calculators',
    desc: 'Fractional excretion of sodium from paired serum and urine chemistry, with the usual pre-renal and intrinsic cut-offs.',
    fields: [
      F('sna', 'Serum sodium (mmol/L)', 138),
      F('una', 'Urine sodium (mmol/L)', 18),
      F('scr', 'Serum creatinine (mg/dL)', 1.4),
      F('ucr', 'Urine creatinine (mg/dL)', 90),
      S('diuretic', 'On diuretics', 'no', ['no', 'yes'])
    ],
    run(v) {
      const sna = clamp(num(v.sna, 138), 90, 190);
      const una = clamp(num(v.una, 18), 0, 300);
      const scr = clamp(num(v.scr, 1.4), 0.1, 25);
      const ucr = clamp(num(v.ucr, 90), 1, 2000);
      const diuretic = String(v.diuretic) === 'yes';
      const fena = (una * scr) / (sna * ucr) * 100;
      const out = [];
      out.push(head('Fractional excretion of sodium'));
      out.push(kv('Serum sodium', nf(sna, 0) + ' mmol/L'));
      out.push(kv('Urine sodium', nf(una, 0) + ' mmol/L'));
      out.push(kv('Serum creatinine', nf(scr, 2) + ' mg/dL'));
      out.push(kv('Urine creatinine', nf(ucr, 0) + ' mg/dL'));
      out.push(kv('FENa', nf(fena, 2) + '%'));
      out.push('');
      out.push(sub('Interpretation'));
      const band = fena < 1 ? 'pre-renal pattern (sodium avidly retained)'
        : fena <= 2 ? 'indeterminate'
          : 'intrinsic pattern (tubules not reabsorbing sodium)';
      out.push(kv('Pattern', band));
      out.push(kv('Scale', bar(clamp(fena / 4, 0, 1), 24) + ' 1% / 2%'));
      out.push('');
      out.push(sub('What to make of it'));
      if (fena < 1) {
        out.push('  Under 1% suggests the kidney is holding on to sodium, as in volume');
        out.push('  depletion, low effective circulating volume or heart failure.');
      } else if (fena <= 2) {
        out.push('  Between 1% and 2% is a grey zone often seen with mixed pictures or');
        out.push('  with diuretic use, so it needs the clinical context to interpret.');
      } else {
        out.push('  Over 2% points to tubular injury or a sodium-losing state rather than');
        out.push('  simple dehydration.');
      }
      if (diuretic) {
        out.push('');
        out.push('  On diuretics: FENa loses much of its value because the drug forces sodium');
        out.push('  into the urine. Fractional excretion of urea (FeUrea under 35%) is the');
        out.push('  usual substitute, and a trial of fluid with close monitoring is common.');
      }
      out.push('');
      out.push(sub('Cautions'));
      out.push('  FENa is unreliable in chronic kidney disease, where the baseline is high,');
      out.push('  and in contrast-induced or pigment nephropathy.');
      out.push('  It is not valid in children and is affected by salt loading, adrenal');
      out.push('  disease, and sodium-wasting tubulointerstitial disease.');
      out.push('  Spot urine values vary; a timed collection or a repeat sample is better.');
      out.push('  Urine sodium under 20 mmol/L is a simpler, faster hint of the same state.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 26. GFR ================= */
  add({
    id: 'gfr-calculator',
    name: 'GFR Calculator',
    group: 'Medical Calculators',
    desc: 'Estimate glomerular filtration rate with the 2021 race-free CKD-EPI equation, compare MDRD, and stage kidney function.',
    fields: [
      F('age', 'Age (years)', 58),
      F('cr', 'Serum creatinine (mg/dL)', 1.1),
      S('unit', 'Creatinine unit', 'mg/dL', ['mg/dL', 'umol/L']),
      S('sex', 'Sex', 'female', ['female', 'male']),
      F('height', 'Height (cm, for under 18s)', 170)
    ],
    run(v) {
      const age = clamp(num(v.age, 58), 1, 110);
      const raw = clamp(num(v.cr, 1.1), 0.1, 30);
      const scr = String(v.unit) === 'umol/L' ? raw / 88.4 : raw;
      const female = String(v.sex) === 'female';
      const h = clamp(num(v.height, 170), 30, 230);
      const out = [];
      out.push(head('Estimated GFR'));
      out.push(kv('Age / sex', nf(age, 0) + ' / ' + (female ? 'female' : 'male')));
      out.push(kv('Serum creatinine', nf(scr, 2) + ' mg/dL (' + nf(scr * 88.4, 0) + ' umol/L)'));
      let egfr, label;
      if (age < 18) {
        egfr = 0.413 * h / scr;
        label = 'Bedside Schwartz (under 18)';
      } else {
        const k = female ? 0.7 : 0.9;
        const a = female ? -0.241 : -0.302;
        egfr = 142 * Math.pow(Math.min(scr / k, 1), a) * Math.pow(Math.max(scr / k, 1), -1.200) * Math.pow(0.9938, age) * (female ? 1.012 : 1);
        label = 'CKD-EPI 2021 (race-free)';
      }
      const mdrd = age < 18 ? 0 : 175 * Math.pow(scr, -1.154) * Math.pow(age, -0.203) * (female ? 0.742 : 1);
      const stage = egfr >= 90 ? 'G1 - normal or high' : egfr >= 60 ? 'G2 - mildly reduced' : egfr >= 45 ? 'G3a - mild to moderate' : egfr >= 30 ? 'G3b - moderate to severe' : egfr >= 15 ? 'G4 - severely reduced' : 'G5 - kidney failure';
      out.push(kv('eGFR (' + label + ')', nf(egfr, 1) + ' mL/min/1.73m2'));
      if (mdrd > 0) out.push(kv('MDRD (older equation)', nf(mdrd, 1) + ' mL/min/1.73m2'));
      out.push(kv('CKD stage', stage));
      out.push(kv('Gauge', bar(clamp(egfr / 120, 0, 1), 24) + ' ' + nf(egfr, 0)));
      out.push('');
      out.push(sub('Stage table'));
      out.push(row(['Stage', 'eGFR', 'Meaning'], [-6, -12, 34]));
      [['G1', '90 or more', 'normal, with other evidence of damage'], ['G2', '60-89', 'mild reduction'], ['G3a', '45-59', 'mild to moderate'], ['G3b', '30-44', 'moderate to severe'], ['G4', '15-29', 'severely reduced'], ['G5', 'under 15', 'kidney failure']].forEach((r) => {
        out.push(row(r, [-6, -12, 34]));
      });
      out.push('');
      out.push(sub('Practical notes'));
      out.push('  Staging also needs albuminuria (A1-A3) and duration over 3 months:');
      out.push('  an eGFR alone for one day does not establish chronic kidney disease.');
      out.push('  Many labs report above 90 as simply ">90" because the equation is least');
      out.push('  precise at high values.');
      out.push('  Muscle mass skews creatinine-based estimates; cystatin C based equations');
      out.push('  are preferred when muscle mass is unusual.');
      out.push('  eGFR is not valid in acute kidney injury, pregnancy or extremes of body size.');
      out.push('  Drug doses usually follow Cockcroft-Gault clearance, not eGFR.');
      out.push('');
      out.push('For reference, healthy young adults sit around 90-120 mL/min/1.73m2 and');
      out.push('the value declines slowly with age after about 40.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 27. GCS ================= */
  add({
    id: 'glasgow-coma-scale-calculator',
    name: 'Glasgow Coma Scale Calculator',
    group: 'Medical Calculators',
    desc: 'Score eye, verbal and motor responses to get the Glasgow Coma Scale total and its severity band.',
    fields: [
      S('eye', 'Eye opening', '4 - spontaneous', ['4 - spontaneous', '3 - to sound', '2 - to pressure', '1 - none']),
      S('verbal', 'Verbal response', '5 - orientated', ['5 - orientated', '4 - confused', '3 - words', '2 - sounds', '1 - none']),
      S('motor', 'Best motor response', '6 - obeys commands', ['6 - obeys commands', '5 - localising', '4 - normal flexion', '3 - abnormal flexion', '2 - extension', '1 - none']),
      S('route', 'Route and confounders', 'none', ['none', 'intubated', 'swollen eyes', 'language barrier'])
    ],
    run(v) {
      const e = clamp(Math.round(num(String(v.eye).charAt(0), 4)), 1, 4);
      const vv = clamp(Math.round(num(String(v.verbal).charAt(0), 5)), 1, 5);
      const m = clamp(Math.round(num(String(v.motor).charAt(0), 6)), 1, 6);
      const route = String(v.route);
      const total = e + vv + m;
      const band = total >= 13 ? 'mild' : total >= 9 ? 'moderate' : 'severe';
      const out = [];
      out.push(head('Glasgow Coma Scale'));
      out.push(row(['Component', 'Score', 'Range'], [-18, -7, 9]));
      out.push(row(['Eye opening (E)', String(e), '1-4'], [-18, -7, 9]));
      out.push(row(['Verbal (V)', String(vv), '1-5'], [-18, -7, 9]));
      out.push(row(['Motor (M)', String(m), '1-6'], [-18, -7, 9]));
      out.push(row(['GCS', String(total), '3-15'], [-18, -7, 9]));
      out.push('');
      out.push(kv('Written as', 'GCS ' + total + ' (E' + e + ' V' + vv + ' M' + m + ')'));
      out.push(kv('Severity', band));
      out.push(kv('Gauge', bar(clamp((total - 3) / 12, 0, 1), 24) + ' ' + total + '/15'));
      out.push('');
      out.push(sub('What the band means'));
      if (band === 'mild') {
        out.push('  GCS 13-15: mild impairment. Observation and serial scoring; look for');
        out.push('  causes such as hypoglycaemia, drugs, seizure or early raised pressure.');
      } else if (band === 'moderate') {
        out.push('  GCS 9-12: moderate impairment. Urgent assessment and imaging, with close');
        out.push('  monitoring of airway, breathing and pupils.');
      } else {
        out.push('  GCS 8 or less: severe impairment. Airway protection is usually needed,');
        out.push('  and this is a time-critical emergency.');
      }
      out.push('');
      out.push(sub('Confounders selected'));
      if (route === 'intubated') out.push('  Intubated: record V as "T" (or 1) and score the best motor response.');
      else if (route === 'swollen eyes') out.push('  Swollen eyes: record E as "C" (closed) rather than 1, and note it.');
      else if (route === 'language barrier') out.push('  Language barrier: verbal scoring overstates impairment; note the barrier.');
      else out.push('  No confounders noted.');
      out.push('');
      out.push(sub('Scoring discipline'));
      out.push('  Score the best response you actually see, not what you expect.');
      out.push('  Always report the three components with the total: E4 V5 M6 is clearer');
      out.push('  than 15, because a total can hide very different pictures.');
      out.push('  A change of 2 or more points is more meaningful than a single value.');
      out.push('  Painful stimulation is standard for E and M, but note pressure on the');
      out.push('  nail bed rather than sternal rubbing in modern practice.');
      out.push('  Children under 5 use a modified paediatric scale with different verbal items.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 28. HbA1c ================= */
  add({
    id: 'hba1c-calculator',
    name: 'HbA1c Calculator',
    group: 'Medical Calculators',
    desc: 'Convert HbA1c to estimated average glucose and back, with the diagnostic and target ranges attached.',
    fields: [
      S('mode', 'Direction', 'a1c', ['a1c', 'eag']),
      F('a1c', 'HbA1c (%)', 7.2),
      F('eag', 'Average glucose', 160),
      S('gunit', 'Glucose unit', 'mg/dL', ['mg/dL', 'mmol/L']),
      S('target', 'Context', 'diabetes', ['diabetes', 'prediabetes', 'no diagnosis'])
    ],
    run(v) {
      const mode = String(v.mode);
      const gunit = String(v.gunit);
      let a1c, eagMg;
      if (mode === 'a1c') {
        a1c = clamp(num(v.a1c, 7.2), 3, 20);
        eagMg = 28.7 * a1c - 46.7;
      } else {
        const g = clamp(num(v.eag, 160), 30, 700);
        eagMg = gunit === 'mmol/L' ? g * 18.016 : g;
        a1c = (eagMg + 46.7) / 28.7;
        a1c = clamp(a1c, 3, 20);
      }
      const eagMmol = eagMg / 18.016;
      const cat = a1c < 5.7 ? 'normal' : a1c < 6.5 ? 'prediabetes range' : 'diabetes range';
      const out = [];
      out.push(head('Haemoglobin A1c'));
      out.push(kv('HbA1c', nf(a1c, 1) + '%  (' + nf((a1c - 1.0) / 0.0915, 0) + ' mmol/mol IFCC)'));
      out.push(kv('Estimated average glucose', nf(eagMg, 0) + ' mg/dL  (' + nf(eagMmol, 1) + ' mmol/L)'));
      out.push(kv('Category', cat));
      out.push(kv('Scale', bar(clamp((a1c - 4) / 10, 0, 1), 24) + ' 5.7 / 6.5'));
      out.push('');
      out.push(sub('Reference points'));
      out.push(row(['HbA1c', 'eAG mg/dL', 'eAG mmol/L', 'Meaning'], [-7, -10, -11, 24]));
      [['5.0', 'normal'], ['5.7', 'prediabetes threshold'], ['6.0', 'prediabetes'], ['6.5', 'diabetes threshold'], ['7.0', 'usual treatment target'], ['8.0', 'above target'], ['9.0', 'poor control']].forEach((r) => {
        const a = parseFloat(r[0]);
        out.push(row([r[0] + '%', nf(28.7 * a - 46.7, 0), nf((28.7 * a - 46.7) / 18.016, 1), r[1]], [-7, -10, -11, 24]));
      });
      out.push('');
      out.push(sub('Reading your number'));
      const ctx = String(v.target);
      if (ctx === 'diabetes') {
        out.push(kv('Against usual target 7.0%', a1c <= 7 ? 'at or below target' : 'above target by ' + nf(a1c - 7, 1) + ' points'));
        out.push(kv('Approx change per 1%', '29 mg/dL (1.6 mmol/L) of average glucose'));
        out.push(kv('Steps to 7.0%', a1c > 7 ? 'a sustained fall of ' + nf((a1c - 7) * 28.7, 0) + ' mg/dL average glucose' : 'maintain what you are doing'));
      } else if (ctx === 'prediabetes') {
        out.push('  Structured lifestyle change - 5-7% weight loss, 150 minutes a week of');
        out.push('  activity and less refined carbohydrate - lowers progression risk markedly.');
      } else {
        out.push('  No diagnosis on record: a value of 6.5% or more needs confirmation on a');
        out.push('  second sample or with an oral glucose tolerance test.');
      }
      out.push('');
      out.push(sub('Limits of HbA1c'));
      out.push('  HbA1c reflects average glucose over about 2-3 months, weighted to the last');
      out.push('  4 weeks, so a recent change shows only partly.');
      out.push('  It misleads in anaemia, iron deficiency, haemoglobin variants, pregnancy,');
      out.push('  recent transfusion, chronic kidney disease and haemolysis.');
      out.push('  Two people with the same HbA1c can have very different glucose variability.');
      out.push('  The eAG conversion is a population average, not your meter average.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 29. Heart disease risk ================= */
  add({
    id: 'heart-disease-risk-calculator',
    name: 'Heart Disease Risk Calculator',
    group: 'Medical Calculators',
    desc: 'Ten-year cardiovascular risk from the Framingham general CVD equations, with the non-laboratory BMI version for comparison.',
    fields: [
      F('age', 'Age (years)', 52),
      S('sex', 'Sex', 'male', ['male', 'female']),
      F('tc', 'Total cholesterol (mg/dL)', 210),
      F('hdl', 'HDL cholesterol (mg/dL)', 45),
      F('sbp', 'Systolic blood pressure (mmHg)', 128),
      S('treated', 'On blood pressure treatment', 'no', ['no', 'yes']),
      S('smoke', 'Current smoker', 'no', ['no', 'yes']),
      S('dm', 'Diabetes', 'no', ['no', 'yes']),
      F('bmi', 'Body mass index', 26)
    ],
    run(v) {
      const ageIn = clamp(num(v.age, 52), 20, 100);
      const age = clamp(ageIn, 30, 79);
      const male = String(v.sex) === 'male';
      const tc = clamp(num(v.tc, 210), 80, 500);
      const hdl = clamp(num(v.hdl, 45), 10, 120);
      const sbp = clamp(num(v.sbp, 128), 70, 240);
      const bmi = clamp(num(v.bmi, 26), 12, 70);
      const treated = String(v.treated) === 'yes';
      const smoke = String(v.smoke) === 'yes';
      const dm = String(v.dm) === 'yes';
      const ln = Math.log;
      const lAge = ln(age), lTc = ln(tc), lHdl = ln(hdl), lSbp = ln(sbp), lBmi = ln(bmi);
      // primary model, lipids (D'Agostino 2008, Circulation 117:743)
      let sLip, meanLip, s0Lip, sBmi, meanBmi, s0Bmi;
      if (male) {
        sLip = 3.06117 * lAge + 1.12370 * lTc - 0.93263 * lHdl
          + (treated ? 1.99881 : 1.93303) * lSbp
          + (smoke ? 0.65451 : 0) + (dm ? 0.57367 : 0);
        meanLip = 23.9802; s0Lip = 0.88936;
        sBmi = 3.11296 * lAge + 0.79277 * lBmi
          + (treated ? 1.92672 : 1.85508) * lSbp
          + (smoke ? 0.70953 : 0) + (dm ? 0.53160 : 0);
        meanBmi = 23.9388; s0Bmi = 0.88431;
      } else {
        sLip = 2.32888 * lAge + 1.20904 * lTc - 0.70833 * lHdl
          + (treated ? 2.82263 : 2.76157) * lSbp
          + (smoke ? 0.52873 : 0) + (dm ? 0.69154 : 0);
        meanLip = 26.1931; s0Lip = 0.95012;
        sBmi = 2.72107 * lAge + 0.51125 * lBmi
          + (treated ? 2.88267 : 2.81291) * lSbp
          + (smoke ? 0.61868 : 0) + (dm ? 0.77763 : 0);
        meanBmi = 26.0145; s0Bmi = 0.94833;
      }
      const riskLip = clamp(1 - Math.pow(s0Lip, Math.exp(sLip - meanLip)), 0, 0.99);
      const riskBmi = clamp(1 - Math.pow(s0Bmi, Math.exp(sBmi - meanBmi)), 0, 0.99);
      const cat = riskLip < 0.05 ? 'low' : riskLip < 0.10 ? 'borderline' : riskLip < 0.20 ? 'intermediate' : 'high';
      const out = [];
      out.push(head('10-year cardiovascular risk'));
      out.push(kv('Profile', nf(age, 0) + ' y ' + (male ? 'male' : 'female') + ', BP ' + nf(sbp, 0) + (treated ? ' treated' : ' untreated')));
      out.push(kv('Lipids', 'total ' + nf(tc, 0) + ', HDL ' + nf(hdl, 0) + ' mg/dL'));
      out.push(kv('Other factors', 'BMI ' + nf(bmi, 1) + ', smoker ' + (smoke ? 'yes' : 'no') + ', diabetes ' + (dm ? 'yes' : 'no')));
      out.push('');
      out.push(kv('10-year risk (lipid model)', pct(riskLip, 1)));
      out.push(kv('Risk band', cat));
      out.push(kv('About 1 in', nf(safeDiv(1, riskLip, 0), 0) + ' people with this profile have a first CVD event in 10 years'));
      out.push(kv('Gauge', bar(riskLip / 0.3, 24) + ' 0-30%'));
      out.push(kv('Model risk score', nf(sLip, 2) + ' (cohort mean ' + nf(meanLip, 2) + ')'));
      out.push('');
      out.push(sub('Comparison with the non-laboratory model'));
      out.push(row(['Model', 'Inputs', '10-year risk'], [-20, -22, 12]));
      out.push(row(['Lipids', 'age, TC, HDL, SBP, smoking, diabetes', pct(riskLip, 1)], [-20, -22, 12]));
      out.push(row(['BMI', 'age, BMI, SBP, smoking, diabetes', pct(riskBmi, 1)], [-20, -22, 12]));
      out.push(kv('Difference', nf(Math.abs(riskLip - riskBmi) * 100, 1) + ' percentage points'));
      out.push('  The BMI version exists for clinics without a lipid panel; it is slightly');
      out.push('  less discriminating, so use the lipid number when you have the panel.');
      out.push('');
      out.push(sub('Bands used'));
      out.push(row(['Risk', 'Band', 'Usual action'], [-10, -12, 32]));
      out.push(row(['under 5%', 'low', 'repeat in 5 years, keep habits'], [-10, -12, 32]));
      out.push(row(['5-10%', 'borderline', 'lifestyle change, discuss statin'], [-10, -12, 32]));
      out.push(row(['10-20%', 'intermediate', 'lifestyle plus statin usually'], [-10, -12, 32]));
      out.push(row(['over 20%', 'high', 'treat risk factors actively'], [-10, -12, 32]));
      out.push('');
      out.push(sub('Where the risk comes from'));
      const ratio = safeDiv(tc, hdl, 0);
      out.push(kv('Total to HDL ratio', nf(ratio, 1) + (ratio >= 5 ? ' - above the usual 5.0 aim' : ' - at or below the usual 5.0 aim')));
      out.push(kv('Non-HDL cholesterol', nf(Math.max(0, tc - hdl), 0) + ' mg/dL'));
      out.push(kv('Blood pressure', nf(sbp, 0) + ' mmHg ' + (sbp >= 140 ? '- stage 2 range' : sbp >= 130 ? '- stage 1 range' : sbp >= 120 ? '- elevated' : '- normal')));
      out.push(kv('Smoking', smoke ? 'raises the modeled risk by about 90%' : 'not contributing'));
      out.push(kv('Diabetes', dm ? 'raises the modeled risk by about 75%' : 'not contributing'));
      out.push(kv('Age effect', 'each extra decade roughly doubles the modeled risk'));
      out.push('');
      out.push(sub('What actually lowers the number'));
      out.push('  Stopping smoking: the cardiac excess falls quickly in the first 1-2 years.');
      out.push('  Every 20 mmHg of systolic reduction cuts major events substantially.');
      out.push('  Every 1 mmol/L (39 mg/dL) of LDL reduction lowers events by about a fifth.');
      out.push('  150 minutes a week of moderate activity and 5-7% weight loss both help.');
      out.push('  Blood pressure and lipids respond to the same habits.');
      out.push('');
      out.push(sub('Limits of the model'));
      out.push('  Framingham was built on a predominantly white North American cohort, so');
      out.push('  absolute numbers run low for South Asian, African and Indigenous groups,');
      out.push('  who often carry more risk at the same values.');
      out.push('  It applies to ages 30-79 without established cardiovascular disease.');
      out.push('  Family history, chronic kidney disease, inflammatory disease, ethnicity');
      out.push('  and social factors are not in the equation and all shift real risk.');
      if (ageIn < 30 || ageIn > 79) {
        out.push('  Age ' + nf(ageIn, 0) + ' is outside the 30-79 range, so ' + nf(age, 0) + ' was used.');
      }
      out.push('  It estimates a population average, not what will happen to one person.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 30. Relative risk ================= */
  add({
    id: 'relative-risk-calculator',
    name: 'Relative Risk Calculator',
    group: 'Medical Calculators',
    desc: 'Turn a two-by-two count table into relative risk with a confidence interval, odds ratio, absolute difference and number needed to treat.',
    fields: [
      F('e1', 'Exposed group: events', 40),
      F('e0', 'Exposed group: no event', 160),
      F('u1', 'Unexposed group: events', 25),
      F('u0', 'Unexposed group: no event', 175),
      F('ci', 'Confidence level (%)', 95)
    ],
    run(v) {
      const a = clamp(Math.round(num(v.e1, 40)), 0, 1e7);
      const b = clamp(Math.round(num(v.e0, 160)), 0, 1e7);
      const c = clamp(Math.round(num(v.u1, 25)), 0, 1e7);
      const d = clamp(Math.round(num(v.u0, 175)), 0, 1e7);
      const n1 = a + b, n0 = c + d;
      if (n1 === 0 || n0 === 0) return 'Each group needs at least one person. Add the event and no-event counts for both groups.';
      const r1 = a / n1, r0 = c / n0;
      const out = [];
      out.push(head('Two-by-two analysis'));
      out.push(row(['', 'Event', 'No event', 'Total', 'Risk'], [0, -7, -9, -8, 8]));
      out.push(row(['Exposed', String(a), String(b), String(n1), pct(r1, 2)], [0, -7, -9, -8, 8]));
      out.push(row(['Unexposed', String(c), String(d), String(n0), pct(r0, 2)], [0, -7, -9, -8, 8]));
      out.push('');
      if (a === 0 || c === 0) {
        out.push(sub('Result'));
        out.push('  One group has no events, so the ratio cannot be estimated:');
        out.push('  a zero in either event cell leaves the relative risk unbounded from these counts.');
        out.push('  Report the absolute difference instead and use a method that handles');
        out.push('  zero cells (for example a risk difference with an exact interval).');
        out.push('');
        out.push(kv('Absolute risk difference', pct(r1 - r0, 2)));
        out.push('');
        out.push(NOTE);
        return out.join('\n');
      }
      const rr = r1 / r0;
      const or = (a * d) / (b * c || 1e-9);
      const arr = r1 - r0;
      const rrr = (r0 - r1) / r0;
      const nnt = arr === 0 ? Infinity : 1 / Math.abs(arr);
      const zMap = { 80: 1.2816, 90: 1.6449, 95: 1.96, 99: 2.5758 };
      const cl = clamp(num(v.ci, 95), 50, 99.9);
      const z = zMap[Math.round(cl)] || 1.96;
      const seLnRR = Math.sqrt(1 / a - 1 / n1 + 1 / c - 1 / n0);
      const lo = Math.exp(Math.log(rr) - z * seLnRR);
      const hi = Math.exp(Math.log(rr) + z * seLnRR);
      const seLnOR = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d);
      const orLo = Math.exp(Math.log(or) - z * seLnOR);
      const orHi = Math.exp(Math.log(or) + z * seLnOR);
      out.push(sub('Relative risk'));
      out.push(kv('Risk in exposed', pct(r1, 2) + '  (' + a + ' of ' + n1 + ')'));
      out.push(kv('Risk in unexposed', pct(r0, 2) + '  (' + c + ' of ' + n0 + ')'));
      out.push(kv('Relative risk', nf(rr, 3)));
      out.push(kv(cl + '% confidence interval', nf(lo, 3) + ' to ' + nf(hi, 3)));
      out.push(kv('Direction', rr > 1 ? 'higher risk in the exposed group' : rr < 1 ? 'lower risk in the exposed group' : 'no difference'));
      out.push(kv('Significance', (lo > 1 || hi < 1) ? 'interval excludes 1.0' : 'interval includes 1.0, so not conclusive'));
      out.push('');
      out.push(sub('Other measures'));
      out.push(kv('Odds ratio', nf(or, 3) + '  (' + nf(orLo, 3) + ' to ' + nf(orHi, 3) + ')'));
      out.push(kv('Absolute risk increase', (arr >= 0 ? '+' : '') + pct(arr, 2)));
      out.push(kv('Relative risk reduction', pct(-rrr, 1)));
      out.push(kv('Number needed to treat', Number.isFinite(nnt) ? nf(nnt, 1) : 'not calculable'));
      out.push(kv('Number needed to harm', Number.isFinite(nnt) ? nf(nnt, 1) + ' (if the exposure is harmful)' : 'not calculable'));
      out.push(kv('Gauge', bar(clamp(rr / 3, 0, 1), 22) + ' RR ' + nf(rr, 2)));
      out.push('');
      out.push(sub('Reading it responsibly'));
      out.push('  Relative risk exaggerates small effects: halving a 1 in 10,000 risk still');
      out.push('  leaves a risk of 1 in 20,000. Always look at the absolute difference too.');
      out.push('  The interval assumes counts are independent and the sample is random;');
      out.push('  small cells (under 5) make both the ratio and its interval unreliable.');
      out.push('  Relative risk suits cohort studies and trials. For case-control designs the');
      out.push('  odds ratio is the right measure, because incidence cannot be estimated.');
      out.push('  Confounding and bias are not visible in the arithmetic.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 31. Wells score ================= */
  add({
    id: 'wells-score-calculator-dvt-pe',
    name: 'Wells Score Calculator (DVT/PE)',
    group: 'Medical Calculators',
    desc: 'Score the Wells criteria for deep vein thrombosis or pulmonary embolism and read the corresponding probability tier.',
    fields: [
      S('mode', 'Score for', 'dvt', ['dvt', 'pe']),
      S('cancer', 'Active cancer (treatment within 6 months or palliative)', '0 - no', ['0 - no', '1 - yes']),
      S('immob', 'Recently bedridden 3+ days or surgery in 12 weeks', '0 - no', ['0 - no', '1 - yes']),
      S('prevvte', 'Previous DVT or PE', '0 - no', ['0 - no', '1 - yes']),
      S('dvtsigns', 'Clinical signs of DVT (leg swelling, calf tenderness)', '0 - no', ['0 - no', '1 - yes']),
      S('tender', 'Tenderness along the deep venous system', '0 - no', ['0 - no', '1 - yes']),
      S('swollen', 'Entire leg swollen', '0 - no', ['0 - no', '1 - yes']),
      S('calf', 'Calf swelling 3 cm or more than the other side', '0 - no', ['0 - no', '1 - yes']),
      S('edema', 'Pitting oedema in the symptomatic leg', '0 - no', ['0 - no', '1 - yes']),
      S('collat', 'Collateral superficial veins', '0 - no', ['0 - no', '1 - yes']),
      S('altdx', 'Alternative diagnosis at least as likely', '0 - no', ['0 - no', '1 - yes']),
      S('hr', 'Heart rate above 100 per minute', '0 - no', ['0 - no', '1 - yes']),
      S('hemoptysis', 'Haemoptysis', '0 - no', ['0 - no', '1 - yes'])
    ],
    run(v) {
      const yes = (k) => (String(v[k] || '0').charAt(0) === '1' ? 1 : 0);
      const mode = String(v.mode);
      const out = [];
      out.push(head('Wells score'));
      if (mode === 'dvt') {
        const items = [
          ['Active cancer', 1, yes('cancer')],
          ['Bedridden 3+ days or recent surgery', 1, yes('immob')],
          ['Previous DVT', 1, yes('prevvte')],
          ['Tenderness along deep veins', 1, yes('tender')],
          ['Entire leg swollen', 1, yes('swollen')],
          ['Calf swelling 3 cm or more', 1, yes('calf')],
          ['Pitting oedema', 1, yes('edema')],
          ['Collateral superficial veins', 1, yes('collat')],
          ['Alternative diagnosis as likely', -2, yes('altdx')]
        ];
        let total = 0;
        out.push(sub('Deep vein thrombosis criteria'));
        out.push(row(['Criterion', 'Points'], [-34, 7]));
        items.forEach((it) => {
          if (!it[2]) return;
          total += it[1];
          out.push(row([it[0], String(it[1])], [-34, 7]));
        });
        if (!items.some((it) => it[2])) out.push(row(['(no criteria selected)', '0'], [-34, 7]));
        out.push(row(['TOTAL', String(total)], [-34, 7]));
        out.push('');
        out.push(kv('Score', String(total)));
        out.push(kv('Two-tier model', total >= 2 ? 'DVT likely (2 or more)' : 'DVT unlikely (under 2)'));
        out.push(kv('Three-tier model', total <= 0 ? 'low' : total <= 2 ? 'moderate' : 'high'));
        out.push('');
        out.push(sub('Next step by tier'));
        if (total >= 2) {
          out.push('  Likely: proximal leg ultrasound, with D-dimer used to rule out rather');
          out.push('  than rule in. Negative D-dimer does not safely exclude DVT in this group.');
        } else {
          out.push('  Unlikely: D-dimer first. A negative D-dimer with a low pre-test');
          out.push('  probability can avoid imaging; a positive result leads to ultrasound.');
        }
      } else {
        const items = [
          ['Clinical signs of DVT', 3, yes('dvtsigns')],
          ['PE more likely than an alternative diagnosis', 3, yes('altdx')],
          ['Heart rate above 100', 1.5, yes('hr')],
          ['Immobilisation or surgery in 4 weeks', 1.5, yes('immob')],
          ['Previous DVT or PE', 1.5, yes('prevvte')],
          ['Haemoptysis', 1, yes('hemoptysis')],
          ['Active cancer', 1, yes('cancer')]
        ];
        let total = 0;
        out.push(sub('Pulmonary embolism criteria'));
        out.push(row(['Criterion', 'Points'], [-40, 7]));
        items.forEach((it) => {
          if (!it[2]) return;
          total += it[1];
          out.push(row([it[0], nf(it[1], 1)], [-40, 7]));
        });
        if (!items.some((it) => it[2])) out.push(row(['(no criteria selected)', '0'], [-40, 7]));
        out.push(row(['TOTAL', nf(total, 1)], [-40, 7]));
        out.push('');
        out.push(kv('Score', nf(total, 1)));
        out.push(kv('Three-tier model', total <= 1 ? 'low' : total <= 6 ? 'moderate' : 'high'));
        out.push(kv('Two-tier model', total > 4 ? 'PE likely' : 'PE unlikely'));
        out.push('');
        out.push(sub('Next step by tier'));
        if (total > 6) {
          out.push('  High probability: urgent imaging (CT pulmonary angiogram) and assessment');
          out.push('  for thrombolysis if unstable. D-dimer adds little here.');
        } else if (total >= 2) {
          out.push('  Moderate: D-dimer, then imaging if positive or if the clinical picture');
          out.push('  remains concerning.');
        } else {
          out.push('  Low: D-dimer can usually exclude PE without imaging if negative.');
        }
      }
      out.push('');
      out.push(sub('Notes on the score'));
      out.push('  The Wells score is a pre-test probability aid, not a diagnosis. It is');
      out.push('  used together with D-dimer and imaging in a diagnostic pathway.');
      out.push('  In pregnancy the score is applied differently and D-dimer is unreliable.');
      out.push('  Items for the other mode are ignored - switch the mode to score them.');
      out.push('  Only some criteria carry points in each mode; the table lists what counted.');
      out.push('  A high score with haemodynamic instability means emergency treatment');
      out.push('  rather than further outpatient workup.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 32. Contraction timer ================= */
  add({
    id: 'contraction-timer',
    name: 'Contraction Timer',
    group: 'Pregnancy Calculators',
    desc: 'Turn a list of contraction times into average interval and length, then check the 5-1-1 and 4-1-1 labour rules.',
    fields: [
      A('times', 'Contraction log, one per line (start, or start-end)', '18:02-18:52\n18:08-18:57\n18:14-19:02\n18:20-19:08\n18:26-19:14'),
      S('rule', 'Rule to check', '5-1-1', ['5-1-1', '4-1-1', '3-1-1']),
      S('first', 'Is this a first baby', 'yes', ['yes', 'no'])
    ],
    run(v) {
      const lines = linesList(v.times).map((s) => s.trim()).filter(Boolean);
      const starts = [];
      const durs = [];
      const kept = [];
      lines.forEach((line) => {
        const parts = line.split(/[-–to]+/i).map((p) => p.trim()).filter(Boolean);
        const s = parseClock(parts[0], -1);
        if (s < 0) return;
        let dur = 0;
        if (parts.length > 1) {
          let e = parseClock(parts[1], -1);
          if (e < 0) return;
          if (e <= s) e += 24 * 60;
          dur = e - s;
          if (dur > 0 && dur < 300) durs.push(dur);
        }
        starts.push(s);
        kept.push(line);
      });
      if (starts.length < 2) {
        return 'Add at least two contractions, one per line, as start times like 14:05\n'
          + 'or with the end time as 14:05-14:50 to record length as well.';
      }
      for (let i = 1; i < starts.length; i++) if (starts[i] < starts[i - 1]) starts[i] += 24 * 60;
      const gaps = [];
      for (let i = 1; i < starts.length; i++) gaps.push(starts[i] - starts[i - 1]);
      const avgGap = gaps.reduce((s, x) => s + x, 0) / gaps.length;
      const lastGaps = gaps.slice(-3);
      const avgLast = lastGaps.reduce((s, x) => s + x, 0) / Math.max(1, lastGaps.length);
      const avgDur = durs.length ? durs.reduce((s, x) => s + x, 0) / durs.length : 0;
      const rule = String(v.rule);
      const need = rule === '3-1-1' ? 3 : rule === '4-1-1' ? 4 : 5;
      const firstBaby = String(v.first) === 'yes';
      const out = [];
      out.push(head('Contraction pattern'));
      out.push(kv('Contractions logged', String(starts.length)));
      out.push(kv('Observed over', nf((starts[starts.length - 1] - starts[0]) / 60, 1) + ' hours'));
      out.push(kv('Average interval', nf(avgGap, 1) + ' min'));
      out.push(kv('Last three intervals', lastGaps.map((g) => nf(g, 0)).join(', ') + ' min (avg ' + nf(avgLast, 1) + ')'));
      if (durs.length) out.push(kv('Average length', nf(avgDur, 0) + ' sec (' + nf(avgDur / 60, 1) + ' min)'));
      out.push(kv('Trend', avgLast < avgGap - 0.5 ? 'getting closer together' : avgLast > avgGap + 0.5 ? 'spacing out' : 'fairly steady'));
      out.push('');
      out.push(sub('Contraction log'));
      out.push(row(['#', 'Start', 'Length', 'Gap'], [-3, -8, 8, 7]));
      kept.forEach((line, i) => {
        const parts = line.split(/[-–to]+/i).map((p) => p.trim()).filter(Boolean);
        const s = parseClock(parts[0], 0);
        let dur = 0;
        if (parts.length > 1) {
          let e = parseClock(parts[1], 0);
          if (e <= s) e += 24 * 60;
          dur = e - s;
        }
        out.push(row([String(i + 1), clockOf(s), dur ? nf(dur, 0) + 's' : '-', i ? nf(gaps[i - 1], 0) + 'm' : '-'], [-3, -8, 8, 7]));
      });
      out.push('');
      out.push(sub('Rule check: ' + rule));
      const oneMin = avgDur >= 60 || !durs.length;
      const closeEnough = avgGap <= need;
      out.push(kv('Contractions about ' + need + ' min apart', closeEnough ? 'yes' : 'not yet (' + nf(avgGap, 1) + ' min)'));
      out.push(kv('Each lasting about a minute', oneMin ? 'yes' : 'not yet (' + nf(avgDur, 0) + ' sec)'));
      out.push(kv('Pattern for an hour', starts.length >= 6 ? 'enough entries to judge' : 'log more contractions'));
      out.push('');
      if (closeEnough && oneMin) {
        out.push('  The pattern meets the ' + rule + ' rule. That is the usual point to call');
        out.push(firstBaby ? '  the maternity unit, especially for a first baby.' : '  the maternity unit, sooner for a second or later baby.');
      } else {
        out.push('  The pattern does not meet the ' + rule + ' rule yet. Keep timing and');
        out.push('  keep moving gently, eating and drinking as tolerated.');
      }
      out.push('');
      out.push(sub('Call the maternity unit straight away if'));
      out.push('  - your waters break, especially with green or brown fluid');
      out.push('  - bleeding from the vagina');
      out.push('  - the baby moves less than usual');
      out.push('  - pain stays constant rather than coming and going');
      out.push('  - you feel unwell, feverish, or have a severe headache or blurred vision');
      out.push('  - you were told you are at risk of preterm labour or have had a rapid labour before');
      out.push('');
      out.push('Timings here are a record of what you typed, not a monitor reading. In doubt,');
      out.push('phone the maternity unit: they would rather hear from you early.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 33. Dog pregnancy ================= */
  add({
    id: 'dog-pregnancy-calculator',
    name: 'Dog Pregnancy Calculator',
    group: 'Pregnancy Calculators',
    desc: 'Estimate a dog whelping window from mating dates, with the milestone dates that matter along the way.',
    fields: [
      T('mated', 'First mating date (YYYY-MM-DD)', '2026-11-20'),
      T('mated2', 'Last mating date (optional)', '2026-11-22'),
      S('size', 'Breed size', 'medium', ['small', 'medium', 'large']),
      T('today', 'Date to check (YYYY-MM-DD)', '2027-01-02')
    ],
    run(v) {
      const d1 = parseDay(v.mated);
      if (!d1) return 'Enter the first mating date as YYYY-MM-DD, for example 2026-11-20.';
      const d2 = parseDay(v.mated2) || d1;
      const size = String(v.size);
      const gest = size === 'small' ? 62 : size === 'large' ? 64 : 63;
      const spanLo = 58, spanHi = 68;
      const mid = new Date((d1.getTime() + d2.getTime()) / 2);
      const due = addDays(mid, gest);
      const check = parseDay(v.today) || todayUTC();
      const elapsed = daysBetween(mid, check);
      const out = [];
      out.push(head('Canine pregnancy timeline'));
      out.push(kv('Mating window', shortD(d1) + ' to ' + shortD(d2)));
      out.push(kv('Assumed ovulation/mating midpoint', shortD(mid)));
      out.push(kv('Typical gestation', gest + ' days for a ' + size + ' breed'));
      out.push(kv('Estimated whelping date', shortD(due)));
      out.push(kv('Expected window', shortD(addDays(mid, spanLo)) + ' to ' + shortD(addDays(mid, spanHi))));
      out.push(kv('Checked on', shortD(check) + ' - day ' + elapsed + ' of pregnancy'));
      out.push(kv('Days remaining', Math.max(0, daysBetween(check, due)) + ' to the estimate'));
      out.push(kv('Progress', bar(clamp(elapsed / gest, 0, 1), 24) + ' ' + nf(clamp(elapsed / gest, 0, 1) * 100, 0) + '%'));
      out.push('');
      out.push(sub('Milestones'));
      out.push(row(['Day', 'Date', 'What to expect'], [5, -13, 34]));
      const ms = [
        [0, 'Mating - fertilisation window opens'],
        [7, 'Implantation begins; avoid unnecessary drugs'],
        [21, 'Nipples may enlarge; mild appetite change'],
        [25, 'Ultrasound can confirm pregnancy'],
        [30, 'Morning sickness can peak; small frequent meals'],
        [35, 'Abdomen may start to widen'],
        [45, 'X-ray can count skeletons reliably'],
        [50, 'Increase food gradually, smaller meals'],
        [55, 'Whelping box in place, let her settle in it'],
        [58, 'Take her temperature twice daily to spot the drop'],
        [63, 'Typical whelping day - watch closely'],
        [68, 'Call the vet if no pups have arrived']
      ];
      ms.forEach((m) => {
        const dt = addDays(mid, m[0]);
        const mark = elapsed >= m[0] ? 'done' : 'ahead';
        out.push(row([String(m[0]), shortD(dt), m[1] + ' [' + mark + ']'], [5, -13, 34]));
      });
      out.push('');
      out.push(sub('Whelping signs to watch for'));
      out.push('  Restlessness, nesting, panting and refusing food in the last 24 hours.');
      out.push('  Rectal temperature drops from about 38.3 C to below 37.2 C within 24 hours.');
      out.push('  Clear discharge, then visible abdominal contractions.');
      out.push('');
      out.push(sub('Call the vet now if'));
      out.push('  - strong contractions for more than 20-30 minutes with no pup');
      out.push('  - more than 2 hours between pups with contractions continuing');
      out.push('  - green or black discharge before the first pup');
      out.push('  - temperature above 39.5 C, collapse or heavy bleeding');
      out.push('');
      out.push('Gestation is counted from ovulation, not from mating, so the window is wide:');
      out.push('58 to 68 days is normal. Only a vet can confirm dates by ultrasound or');
      out.push('progesterone testing, and only a vet can advise on this pregnancy.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 34. Due date ================= */
  add({
    id: 'due-date-calculator',
    name: 'Due Date Calculator',
    group: 'Pregnancy Calculators',
    desc: 'Estimate the due date from the last period with cycle-length adjustment, plus conception date and trimester dates.',
    fields: [
      T('lmp', 'First day of last period (YYYY-MM-DD)', '2026-10-05'),
      F('cycle', 'Average cycle length (days)', 28),
      T('today', 'Date to check (YYYY-MM-DD)', '2027-01-02'),
      S('method', 'Method', 'lmp', ['lmp', 'conception'])
    ],
    run(v) {
      const d = parseDay(v.lmp);
      if (!d) return 'Enter the date as YYYY-MM-DD, for example 2026-10-05.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const method = String(v.method);
      const adjust = method === 'conception' ? 266 : 280 + (cyc - 28);
      const due = addDays(d, adjust);
      const conception = method === 'conception' ? d : addDays(d, cyc - 14);
      const today = parseDay(v.today) || todayUTC();
      const ga = daysBetween(method === 'conception' ? addDays(d, -14) : d, today);
      const out = [];
      out.push(head('Estimated due date'));
      out.push(kv('Anchor date', shortD(d) + ' (' + (method === 'conception' ? 'conception' : 'last period, ' + cyc + '-day cycle') + ')'));
      out.push(kv('Estimated due date', dstr(due)));
      out.push(kv('Days from anchor', String(adjust)));
      out.push(kv('Likely conception', shortD(conception)));
      out.push(kv('Window for delivery', shortD(addDays(due, -14)) + ' to ' + shortD(addDays(due, 14))));
      out.push('');
      out.push(sub('Gestational age'));
      out.push(kv('On ' + shortD(today), durWeeks(ga) + ' (' + Math.max(0, ga) + ' days)'));
      out.push(kv('Trimester now', ga < 98 ? 'first' : ga < 196 ? 'second' : 'third'));
      out.push(kv('Days remaining', String(Math.max(0, daysBetween(today, due)))));
      out.push(kv('Progress', bar(clamp(ga / 280, 0, 1), 24) + ' ' + nf(clamp(ga / 280, 0, 1) * 100, 0) + '%'));
      out.push('');
      out.push(sub('Key dates'));
      out.push(row(['Date', 'Week', 'Milestone'], [-14, 6, 30]));
      [['End of first trimester', 98], ['Anatomy scan window opens', 126], ['Viability threshold', 168], ['Third trimester starts', 196], ['Full term begins', 259], ['Due date', 280], ['Post-term starts', 294]].forEach((m) => {
        const dt = addDays(method === 'conception' ? addDays(d, -14) : d, m[1]);
        out.push(row([shortD(dt), String(m[1] / 7), m[0]], [-14, 6, 30]));
      });
      out.push('');
      out.push(sub('How the date is built'));
      out.push('  Naegele rule: last period plus 280 days, which assumes ovulation on day 14.');
      out.push('  For a cycle longer or shorter than 28 days the date moves by the difference,');
      out.push('  which is what happened here (' + (cyc - 28 >= 0 ? '+' : '') + (cyc - 28) + ' days).');
      out.push('  Only about 4 in 100 babies arrive on the exact date; roughly 9 in 10 arrive');
      out.push('  within two weeks either side.');
      out.push('  An early ultrasound (before 14 weeks) is more accurate than the last period');
      out.push('  and is normally the date used in the medical record.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 35. Gestational age ================= */
  add({
    id: 'gestational-age-calculator',
    name: 'Gestational Age Calculator',
    group: 'Pregnancy Calculators',
    desc: 'Convert a last period date, conception date or crown-rump length into gestational age in weeks and days.',
    fields: [
      S('mode', 'Input you have', 'lmp', ['lmp', 'conception', 'crl']),
      T('date', 'Date (YYYY-MM-DD)', '2026-09-14'),
      F('cycle', 'Cycle length (days)', 28),
      F('crl', 'Crown-rump length (mm)', 45),
      T('today', 'Date to check (YYYY-MM-DD)', '2027-01-02')
    ],
    run(v) {
      const mode = String(v.mode);
      const today = parseDay(v.today) || todayUTC();
      const out = [];
      out.push(head('Gestational age'));
      let gaDays, edd, basis;
      if (mode === 'crl') {
        const crl = clamp(num(v.crl, 45), 1, 100);
        // Hadlock: GA (days) = 8.052 * sqrt(CRL mm) + 23.73
        gaDays = Math.round(8.052 * Math.sqrt(crl) + 23.73);
        edd = addDays(today, 280 - gaDays);
        basis = 'crown-rump length ' + nf(crl, 1) + ' mm (Hadlock)';
      } else {
        const d = parseDay(v.date);
        if (!d) return 'Enter the date as YYYY-MM-DD, for example 2026-09-14.';
        const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
        if (mode === 'conception') {
          gaDays = daysBetween(addDays(d, -14), today);
          edd = addDays(d, 266);
          basis = 'conception on ' + shortD(d);
        } else {
          gaDays = daysBetween(d, today);
          edd = addDays(d, 280 + (cyc - 28));
          basis = 'last period on ' + shortD(d) + ', ' + cyc + '-day cycle';
        }
      }
      if (gaDays < 0) {
        out.push('The date given is in the future, so gestational age cannot be counted.');
        out.push('Check the date, or set the check date to today.');
        return out.join('\n');
      }
      out.push(kv('Basis', basis));
      out.push(kv('Gestational age', durWeeks(gaDays) + '  (' + gaDays + ' days)'));
      out.push(kv('Completed weeks', String(Math.floor(gaDays / 7))));
      out.push(kv('Trimester', gaDays < 98 ? 'first (0-13w6d)' : gaDays < 196 ? 'second (14w0d-27w6d)' : 'third (28w0d on)'));
      out.push(kv('Estimated due date', shortD(edd)));
      out.push(kv('Weeks remaining', nf(Math.max(0, 280 - gaDays) / 7, 1)));
      out.push(kv('Progress', bar(clamp(gaDays / 280, 0, 1), 24) + ' ' + nf(clamp(gaDays / 280, 0, 1) * 100, 0) + '%'));
      out.push('');
      out.push(sub('Reading the number'));
      out.push(row(['Term', 'Weeks', 'Note'], [-14, -8, 30]));
      out.push(row(['Preterm', 'under 37w', 'earlier than term'], [-14, -8, 30]));
      out.push(row(['Early term', '37w-38w6d', 'slightly earlier than full term'], [-14, -8, 30]));
      out.push(row(['Full term', '39w-40w6d', 'the usual target window'], [-14, -8, 30]));
      out.push(row(['Late term', '41w-41w6d', 'closer monitoring'], [-14, -8, 30]));
      out.push(row(['Post term', '42w and over', 'induction usually discussed'], [-14, -8, 30]));
      out.push('');
      if (mode === 'crl') {
        out.push(sub('Note on CRL dating'));
        out.push('  Crown-rump length dating is most accurate between 7 and 13 weeks, when it');
        out.push('  is typically within 3-5 days. After 14 weeks the measurement is less');
        out.push('  reliable, and head circumference or femur length are used instead.');
        out.push('  The check date is treated as the scan date here.');
      } else {
        out.push(sub('Note on dates'));
        out.push('  Last-period dating assumes ovulation on day 14; a long or short cycle moves');
        out.push('  the estimate, which is why the cycle length is applied above.');
        out.push('  An early ultrasound overrides the last period when the two disagree by more');
        out.push('  than about a week, because the scan measures the baby directly.');
      }
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 36. hCG doubling ================= */
  add({
    id: 'hcg-doubling-time-calculator',
    name: 'hCG Doubling Time Calculator',
    group: 'Pregnancy Calculators',
    desc: 'Work out hCG doubling time and the 48-hour rise between two results, with the usual early-pregnancy expectations.',
    fields: [
      F('h1', 'First hCG (mIU/mL)', 120),
      T('t1', 'First result date and time', '2026-12-20 09:00'),
      F('h2', 'Second hCG (mIU/mL)', 265),
      T('t2', 'Second result date and time', '2026-12-22 09:00'),
      S('unit', 'Unit', 'mIU/mL', ['mIU/mL', 'IU/L'])
    ],
    run(v) {
      const h1 = clamp(num(v.h1, 120), 0.1, 1e6);
      const h2 = clamp(num(v.h2, 265), 0.1, 1e6);
      const parseDT = (s, fbDays) => {
        const txt = String(s == null ? '' : s);
        const d = parseDay(txt);
        const tm = parseClock((txt.match(/(\d{1,2}:\d{2})/) || [''])[0], 9 * 60);
        const base = d || addDays(todayUTC(), fbDays);
        return base.getTime() + tm * 60000;
      };
      const t1 = parseDT(v.t1, -2), t2 = parseDT(v.t2, 0);
      const hours = (t2 - t1) / 3600000;
      const out = [];
      out.push(head('hCG trend'));
      out.push(kv('First result', nf(h1, 0) + ' mIU/mL'));
      out.push(kv('Second result', nf(h2, 0) + ' mIU/mL'));
      out.push(kv('Gap between samples', nf(hours, 1) + ' hours (' + nf(hours / 24, 1) + ' days, ' + nf(hours / 24 / 7, 2) + ' weeks)'));
      if (!(hours > 0)) {
        out.push('');
        out.push('The second sample must come after the first. Check the dates and times.');
        out.push('Typical practice is a repeat 48 hours apart, at the same laboratory.');
        return out.join('\n');
      }
      const rise = h2 / h1;
      const doubling = hours * Math.LN2 / Math.log(rise);
      const rise48 = (Math.pow(rise, 48 / hours) - 1) * 100;
      const perDay = (Math.pow(rise, 24 / hours) - 1) * 100;
      out.push('');
      out.push(sub('Result'));
      out.push(kv('Change', (rise >= 1 ? '+' : '') + nf((rise - 1) * 100, 1) + '%'));
      out.push(kv('Doubling time', Number.isFinite(doubling) && doubling > 0 ? nf(doubling, 1) + ' hours' : 'no rise, so no doubling time'));
      out.push(kv('Rise per 48 hours', (rise48 >= 0 ? '+' : '') + nf(rise48, 0) + '%'));
      out.push(kv('Rise per day', (perDay >= 0 ? '+' : '') + nf(perDay, 0) + '%'));
      out.push(kv('Gauge', bar(clamp(hours > 0 ? doubling / 120 : 0, 0, 1), 24) + ' 0-120 h'));
      out.push('');
      out.push(sub('Expected doubling times by starting level'));
      out.push(row(['hCG level', 'Typical doubling', 'Slowest usual'], [-14, -16, 14]));
      [['under 1,200', '48-72 h', '72 h'], ['1,200-6,000', '72-96 h', '96 h'], ['over 6,000', '96 h or more', 'over 96 h']].forEach((r) => out.push(row(r, [-14, -16, 14])));
      out.push('');
      const slow = doubling > 96;
      const falling = rise < 1;
      out.push(sub('Interpretation'));
      if (falling) {
        out.push('  The level fell between samples. That can happen after a miscarriage or');
        out.push('  an ectopic pregnancy, and occasionally after a vanishing twin. Contact');
        out.push('  the maternity or early-pregnancy team the same day.');
      } else if (doubling <= 48) {
        out.push('  A doubling time of 48 hours or less is brisk and typical of early normal');
        out.push('  pregnancy, especially with low starting levels.');
      } else if (!slow) {
        out.push('  A doubling time of 49-96 hours can still be normal, particularly once the');
        out.push('  level is above 1,200 mIU/mL, when the rise naturally slows.');
      } else {
        out.push('  A doubling time above 96 hours is slower than expected. It does not on its');
        out.push('  own diagnose a problem - a single slow interval can occur in a healthy');
        out.push('  pregnancy - but it needs review with a clinician and usually a scan.');
      }
      out.push('');
      out.push(sub('Important limits'));
      out.push('  Once hCG passes roughly 6,000 mIU/mL the rise slows and doubling time stops');
      out.push('  being a useful test; an ultrasound then gives the answer.');
      out.push('  A single value says little: the trend across 48 hours matters more.');
      out.push('  Levels vary widely between healthy pregnancies at the same week.');
      out.push('  Results from different laboratories or assays are not directly comparable,');
      out.push('  so repeat at the same lab where possible.');
      out.push('  hCG cannot tell you the location of a pregnancy or the number of babies.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 37. Weeks pregnant ================= */
  add({
    id: 'how-many-weeks-pregnant-am-i',
    name: 'How Many Weeks Pregnant Am I?',
    group: 'Pregnancy Calculators',
    desc: 'State exactly how many weeks and days pregnant you are today, with trimester progress and upcoming milestones.',
    fields: [
      T('lmp', 'First day of last period (YYYY-MM-DD)', '2026-10-05'),
      F('cycle', 'Cycle length (days)', 28),
      T('today', 'Date to check (YYYY-MM-DD)', '2027-01-02')
    ],
    run(v) {
      const d = parseDay(v.lmp);
      if (!d) return 'Enter the first day of your last period as YYYY-MM-DD, for example 2026-10-05.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const today = parseDay(v.today) || todayUTC();
      const ga = daysBetween(d, today) - (28 - cyc);
      if (ga < 0) {
        const future = [];
        future.push(head('Date check'));
        future.push('That date is in the future relative to the check date, so the pregnancy');
        future.push('count has not started. Set the last period date to a past date.');
        return future.join('\n');
      }
      const weeks = Math.floor(ga / 7);
      const days = ga % 7;
      const edd = addDays(d, 280 + (cyc - 28));
      const out = [];
      out.push(head('You are ' + weeks + ' weeks and ' + days + ' days pregnant'));
      out.push(kv('Gestational age', weeks + 'w ' + days + 'd'));
      out.push(kv('Days since last period', String(ga)));
      out.push(kv('Trimester', weeks < 14 ? 'first' : weeks < 28 ? 'second' : 'third'));
      out.push(kv('Baby due', shortD(edd)));
      out.push(kv('Days to go', String(Math.max(0, daysBetween(today, edd)))));
      out.push(kv('Weeks to go', nf(Math.max(0, 280 - ga) / 7, 1)));
      out.push(kv('Progress', bar(clamp(ga / 280, 0, 1), 26) + ' ' + nf(clamp(ga / 280, 0, 1) * 100, 0) + '%'));
      out.push('');
      out.push(sub('Month by month (40-week convention)'));
      out.push(row(['Month', 'Weeks', 'Status'], [-8, -10, 18]));
      for (let m = 1; m <= 9; m++) {
        const from = Math.round((m - 1) * 40 / 9);
        const to = Math.round(m * 40 / 9);
        out.push(row(['Month ' + m, from + '-' + to, weeks >= from && weeks < to ? 'you are here' : weeks >= to ? 'done' : 'ahead'], [-8, -10, 18]));
      }
      out.push('');
      out.push(sub('Coming up'));
      const ms = [[12, 'First trimester screening window'], [16, 'Often the first movements felt'], [20, 'Anatomy scan usually offered'], [24, 'Viability threshold week'], [28, 'Glucose screening, anti-D if Rh negative'], [32, 'Growth scan in many pathways'], [36, 'GBS swab, position check'], [37, 'Early term'], [40, 'Due date'], [41, 'Discussions about induction']];
      let shown = 0;
      ms.forEach((m) => {
        if (shown >= 6) return;
        if (m[0] * 7 <= ga) return;
        shown++;
        out.push('  week ' + String(m[0]).padStart(2) + '  from ' + shortD(addDays(d, m[0] * 7 + (28 - cyc))) + '  ' + m[1]);
      });
      if (!shown) out.push('  Past every milestone listed - the due date has arrived or passed.');
      out.push('');
      out.push(sub('Sizing context'));
      out.push('  Crown to rump length is the usual measure before 14 weeks; after that the');
      out.push('  measurement is head to heel and growth is judged by estimated fetal weight.');
      out.push('  At ' + weeks + ' weeks the baby is roughly ' + (weeks < 14 ? 'the size of a ' + (weeks < 8 ? 'raspberry' : weeks < 11 ? 'lime' : 'peach') : weeks < 20 ? 'the size of an avocado' : weeks < 28 ? 'the size of a cauliflower' : weeks < 34 ? 'the size of a pineapple' : 'the size of a watermelon') + ' in everyday terms,');
      out.push('  which is a mnemonic rather than a measurement.');
      out.push('');
      out.push('Weeks are counted from the last period, which is about two weeks before');
      out.push('conception, so gestational age runs ahead of fetal age by roughly a fortnight.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 38. Implantation ================= */
  add({
    id: 'implantation-calculator',
    name: 'Implantation Calculator',
    group: 'Pregnancy Calculators',
    desc: 'Estimate the implantation window and the earliest reliable home pregnancy test date from ovulation or a last period.',
    fields: [
      S('mode', 'I know my', 'ovulation', ['ovulation', 'lmp']),
      T('date', 'Ovulation date or first day of last period (YYYY-MM-DD)', '2026-12-12'),
      F('cycle', 'Cycle length (days, if using last period)', 28),
      S('test', 'Test sensitivity', '25', ['10', '20', '25', '50'])
    ],
    run(v) {
      const d = parseDay(v.date);
      if (!d) return 'Enter the date as YYYY-MM-DD, for example 2026-12-12.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const ov = String(v.mode) === 'lmp' ? addDays(d, cyc - 14) : d;
      const sens = clamp(num(v.test, 25), 5, 100);
      const earliest = addDays(ov, 6);
      const typical = addDays(ov, 9);
      const latest = addDays(ov, 12);
      const out = [];
      out.push(head('Implantation estimate'));
      out.push(kv('Ovulation assumed', shortD(ov)));
      if (String(v.mode) === 'lmp') out.push(kv('From last period', shortD(d) + ' with a ' + cyc + '-day cycle'));
      out.push(kv('Fertilisation', shortD(ov) + ' to ' + shortD(addDays(ov, 1))));
      out.push('');
      out.push(sub('Implantation window'));
      out.push(row(['Day after ovulation', 'Date', 'Chance'], [18, -14, 14]));
      [6, 7, 8, 9, 10, 11, 12].forEach((n) => {
        const chance = n === 9 ? 'most common' : n <= 8 ? 'possible, early' : n <= 10 ? 'common' : 'later';
        out.push(row(['+' + n + ' days', shortD(addDays(ov, n)), chance], [18, -14, 14]));
      });
      out.push('');
      out.push(kv('Usual range', shortD(earliest) + ' to ' + shortD(latest)));
      out.push(kv('Most likely', shortD(typical)));
      out.push('');
      out.push(sub('Testing'));
      out.push(kv('Implantation bleeding', 'possible around ' + shortD(addDays(ov, 7)) + ' to ' + shortD(addDays(ov, 10))));
      out.push(kv('hCG detectable in blood', 'from about ' + shortD(addDays(ov, 8))));
      out.push(kv('Earliest urine test', shortD(addDays(ov, 10)) + ' (often faint)'));
      out.push(kv('Reliable urine test', shortD(addDays(ov, 12)) + ' or the day after a missed period'));
      out.push(kv('Test sensitivity', sens + ' mIU/mL - ' + (sens <= 10 ? 'very sensitive, earlier result' : sens <= 25 ? 'standard sensitivity' : 'less sensitive, test later')));
      out.push('');
      out.push(sub('Due date if this cycle conceived'));
      out.push(kv('Estimated due date', shortD(addDays(ov, 266))));
      out.push(kv('Gestational age convention', 'LMP would be ' + shortD(addDays(ov, -14))));
      out.push('');
      out.push(sub('What the signs can and cannot tell you'));
      out.push('  Implantation itself is usually silent. Light spotting, cramping and breast');
      out.push('  tenderness can equally come from a normal cycle or an approaching period,');
      out.push('  so symptoms alone cannot confirm pregnancy.');
      out.push('  A negative test before implantation simply means it was too early; repeat');
      out.push('  after two or three days rather than reading anything into it.');
      out.push('  Very heavy bleeding, one-sided pain, shoulder tip pain or fainting needs');
      out.push('  urgent assessment, because an ectopic pregnancy can present this way.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 39. IVF due date ================= */
  add({
    id: 'ivf-due-date-calculator',
    name: 'IVF Due Date Calculator',
    group: 'Pregnancy Calculators',
    desc: 'Due date from an embryo transfer or retrieval date, adjusted for the embryo stage, with the current gestational age.',
    fields: [
      S('mode', 'Date you have', 'transfer', ['transfer', 'retrieval']),
      T('date', 'Transfer or retrieval date (YYYY-MM-DD)', '2026-11-10'),
      S('stage', 'Embryo stage at transfer', '5 - day 5 blastocyst', ['3 - day 3 cleavage', '5 - day 5 blastocyst', '6 - day 6 blastocyst', '7 - day 7 blastocyst']),
      T('today', 'Date to check (YYYY-MM-DD)', '2027-01-02'),
      S('frozen', 'Fresh or frozen transfer', 'frozen', ['fresh', 'frozen'])
    ],
    run(v) {
      const d = parseDay(v.date);
      if (!d) return 'Enter the transfer or retrieval date as YYYY-MM-DD, for example 2026-11-10.';
      const mode = String(v.mode);
      const stageDay = clamp(Math.round(num(String(v.stage).charAt(0), 5)), 3, 7);
      const today = parseDay(v.today) || todayUTC();
      const edd = mode === 'retrieval' ? addDays(d, 266) : addDays(d, 266 - stageDay);
      const lmpEquiv = addDays(edd, -280);
      const ga = daysBetween(lmpEquiv, today);
      const out = [];
      out.push(head('IVF due date'));
      out.push(kv(mode === 'retrieval' ? 'Egg retrieval' : 'Embryo transfer', shortD(d)));
      if (mode === 'transfer') out.push(kv('Embryo stage', 'day ' + stageDay + ' (' + (stageDay === 5 ? 'blastocyst' : 'cleavage stage') + ')'));
      out.push(kv('Transfer type', String(v.frozen)));
      out.push(kv('Estimated due date', dstr(edd)));
      out.push(kv('Equivalent last period', shortD(lmpEquiv)));
      out.push(kv('Window for delivery', shortD(addDays(edd, -14)) + ' to ' + shortD(addDays(edd, 14))));
      out.push('');
      out.push(sub('Today'));
      out.push(kv('Gestational age', ga >= 0 ? durWeeks(ga) : 'transfer is in the future'));
      out.push(kv('Days remaining', String(Math.max(0, daysBetween(today, edd)))));
      out.push(kv('Progress', bar(clamp(ga / 280, 0, 1), 24) + ' ' + nf(clamp(ga / 280, 0, 1) * 100, 0) + '%'));
      out.push('');
      out.push(sub('Why the arithmetic works'));
      out.push('  A day-5 blastocyst is already five days old at transfer, so 266 days minus');
      out.push('  five gives the due date. Day-3 embryos subtract three, and so on.');
      out.push('  Retrieval day is treated as day 0 of fertilisation, so it uses the full 266.');
      out.push('  The equivalent last period lands 280 days before the due date, which is why');
      out.push('  IVF gestational age runs about two weeks ahead of embryo age.');
      out.push('');
      out.push(sub('Key dates'));
      out.push(row(['Event', 'Date'], [-28, -14]));
      out.push(row(['Beta hCG blood test', shortD(addDays(mode === 'retrieval' ? d : addDays(d, -stageDay), 11))], [-28, -14]));
      out.push(row(['Early viability scan (6w)', shortD(addDays(lmpEquiv, 42))], [-28, -14]));
      out.push(row(['Dating scan (8w)', shortD(addDays(lmpEquiv, 56))], [-28, -14]));
      out.push(row(['End of first trimester', shortD(addDays(lmpEquiv, 98))], [-28, -14]));
      out.push(row(['Anatomy scan window', shortD(addDays(lmpEquiv, 126)) + ' to ' + shortD(addDays(lmpEquiv, 154))], [-28, -14]));
      out.push('');
      out.push(sub('Notes'));
      out.push('  Frozen transfers follow the same arithmetic when the transfer date and stage');
      out.push('  are known; the clinic\'s own dating usually takes precedence.');
      out.push('  Twin pregnancies are often delivered earlier, but the due date is unchanged.');
      out.push('  Only about 4 in 100 births land exactly on the due date.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 40. Pregnancy calendar ================= */
  add({
    id: 'pregnancy-calendar',
    name: 'Pregnancy Calendar',
    group: 'Pregnancy Calculators',
    desc: 'Lay out the whole pregnancy as dated weeks with the scans, tests and trimesters that fall in each one.',
    fields: [
      T('lmp', 'First day of last period (YYYY-MM-DD)', '2026-10-05'),
      F('cycle', 'Cycle length (days)', 28),
      S('detail', 'Detail', 'key', ['key', 'every 4 weeks', 'every week'])
    ],
    run(v) {
      const d = parseDay(v.lmp);
      if (!d) return 'Enter the first day of your last period as YYYY-MM-DD, for example 2026-10-05.';
      const cyc = clamp(Math.round(num(v.cycle, 28)), 20, 45);
      const start = addDays(d, -(28 - cyc));
      const edd = addDays(d, 280 + (cyc - 28));
      const detail = String(v.detail);
      const events = {
        4: 'Implantation completed, primitive placenta forming',
        6: 'Heartbeat usually visible on ultrasound',
        8: 'Dating scan; all major organs have begun forming',
        10: 'NIPT blood test can be taken from 10 weeks',
        12: 'Nuchal translucency scan window opens, first trimester screening',
        14: 'Second trimester begins, sickness often eases',
        16: 'Booking bloods usually done, first movements possible',
        18: 'Anomaly scan window opens (18-22 weeks)',
        20: 'Halfway point, anatomy scan',
        22: 'Anomaly scan window closes',
        24: 'Viability threshold, glucose screening in some pathways',
        26: 'Third trimester approaches, growth monitoring',
        28: 'Third trimester, anti-D if Rh negative, glucose test',
        30: 'Growth scan in many pathways',
        32: 'Position usually head down by now',
        34: 'Birth plan discussion, antenatal classes',
        36: 'GBS swab, presentation check, weekly reviews begin',
        37: 'Early term, hospital bag packed',
        38: 'Full term approaches',
        39: 'Full term, ideal window for spontaneous labour',
        40: 'Due date',
        41: 'Induction usually discussed',
        42: 'Post term, increased monitoring'
      };
      const rows = [];
      for (let w = 0; w <= 42; w++) {
        const hasEvent = events[w] != null;
        const show = detail === 'every week' ? true
          : detail === 'every 4 weeks' ? (w % 4 === 0 || hasEvent)
            : hasEvent;
        if (!show) continue;
        rows.push([String(w), shortD(addDays(start, w * 7)), events[w] || (w < 14 ? 'first trimester' : w < 28 ? 'second trimester' : 'third trimester')]);
      }
      const gaNow = daysBetween(start, todayUTC());
      const out = [];
      out.push(head('Pregnancy calendar'));
      out.push(kv('Weeks counted from', shortD(start) + ' (adjusted for a ' + cyc + '-day cycle)'));
      out.push(kv('Due date (40w0d)', dstr(edd)));
      out.push(kv('Today', shortD(todayUTC()) + ' - ' + (gaNow >= 0 ? durWeeks(gaNow) + ' pregnant' : 'before the count starts')));
      out.push('');
      out.push(row(['Wk', 'Week starting', 'What happens'], [3, -13, 44]));
      rows.forEach((r) => out.push(row(r, [3, -13, 44])));
      out.push('');
      out.push(sub('Window summary'));
      out.push(kv('First trimester', shortD(start) + ' to ' + shortD(addDays(start, 97))));
      out.push(kv('Second trimester', shortD(addDays(start, 98)) + ' to ' + shortD(addDays(start, 195))));
      out.push(kv('Third trimester', shortD(addDays(start, 196)) + ' to ' + shortD(addDays(start, 280))));
      out.push(kv('Full term window', shortD(addDays(start, 259)) + ' to ' + shortD(addDays(start, 293))));
      out.push('');
      out.push(sub('Notes'));
      out.push('  Dates assume a ' + cyc + '-day cycle and ovulation 14 days before the next period.');
      out.push('  Screening windows vary by country and clinic; book against their timetable.');
      out.push('  A dating scan can move every date here by up to a week, and the scan wins.');
      out.push('  The calendar lists typical care, not a prescription: your team decides what');
      out.push('  you actually need.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 41. Pregnancy calories ================= */
  add({
    id: 'pregnancy-calorie-calculator',
    name: 'Pregnancy Calorie Calculator',
    group: 'Pregnancy Calculators',
    desc: 'Estimate energy and protein needs in pregnancy from pre-pregnancy size, activity, trimester and number of babies.',
    fields: [
      F('age', 'Age (years)', 29),
      F('height', 'Height (cm)', 162),
      F('preweight', 'Pre-pregnancy weight (kg)', 58),
      S('act', 'Activity level', 'light', ['sedentary', 'light', 'moderate', 'very']),
      S('tri', 'Trimester', 'second', ['first', 'second', 'third']),
      S('babies', 'Number of babies', '1', ['1', '2', '3']),
      S('bmi', 'Pre-pregnancy weight status', 'normal', ['underweight', 'normal', 'overweight', 'obese'])
    ],
    run(v) {
      const age = clamp(num(v.age, 29), 15, 50);
      const h = clamp(num(v.height, 162), 130, 210);
      const w = clamp(num(v.preweight, 58), 35, 200);
      const bmr = 10 * w + 6.25 * h - 5 * age - 161;
      const mult = { sedentary: 1.2, light: 1.375, moderate: 1.55, very: 1.725 }[String(v.act)] || 1.375;
      const tdee = bmr * mult;
      const tri = String(v.tri);
      const babies = clamp(Math.round(num(v.babies, 1)), 1, 3);
      const addOne = { first: 0, second: 340, third: 450 }[tri] || 340;
      const add = babies === 1 ? addOne : babies === 2 ? addOne + 300 : addOne + 500;
      const bmi = w / Math.pow(h / 100, 2);
      const status = String(v.bmi);
      const statusAdj = status === 'underweight' ? 150 : status === 'obese' ? -100 : 0;
      const total = tdee + add + statusAdj;
      const protein = clamp(w * 1.1 + 25 * (tri === 'first' ? 0.4 : tri === 'second' ? 1 : 1.4), 60, 200);
      const out = [];
      out.push(head('Energy needs in pregnancy'));
      out.push(kv('Pre-pregnancy BMI', nf(bmi, 1) + ' (' + (bmi < 18.5 ? 'underweight' : bmi < 25 ? 'normal' : bmi < 30 ? 'overweight' : 'obese') + ')'));
      out.push(kv('Pre-pregnancy maintenance', nf(tdee, 0) + ' kcal/day'));
      out.push(kv('Pregnancy addition', '+' + nf(add, 0) + ' kcal (' + tri + ' trimester, ' + babies + ' baby' + (babies > 1 ? 'ies' : '') + ')'));
      if (statusAdj) out.push(kv('Weight-status adjustment', (statusAdj > 0 ? '+' : '') + statusAdj + ' kcal'));
      out.push(kv('Daily target', nf(total, 0) + ' kcal'));
      out.push(kv('Weekly energy', nf(total * 7, 0) + ' kcal'));
      out.push('');
      out.push(sub('Where the extra energy goes'));
      out.push('  The extra is not for the whole pregnancy: the first trimester needs almost');
      out.push('  nothing extra, the second about 340 kcal a day and the third about 450.');
      out.push('  That is roughly a bowl of yoghurt with fruit, not a second dinner.');
      out.push('  The old advice to "eat for two" would add far more than this.');
      out.push('');
      out.push(sub('Protein and other targets'));
      out.push(kv('Protein', nf(protein, 0) + ' g/day (' + nf(safeDiv(protein, w, 0), 1) + ' g/kg pre-pregnancy weight)'));
      out.push(kv('Folate', '400-600 mcg/day, ideally started before conception'));
      out.push(kv('Iron', '27 mg/day; more if anaemic'));
      out.push(kv('Calcium', '1000 mg/day'));
      out.push(kv('Vitamin D', '400-600 IU/day, or as advised'));
      out.push(kv('Iodine', '220-250 mcg/day'));
      out.push(kv('Fluids', nf(clamp(w * 0.033 + 0.5, 1.8, 3.5), 1) + ' L/day'));
      out.push('');
      out.push(sub('Trimester comparison'));
      out.push(row(['Trimester', 'Extra kcal', 'Daily total'], [-12, -11, 12]));
      ['first', 'second', 'third'].forEach((t) => {
        const a = { first: 0, second: 340, third: 450 }[t] + (babies > 1 ? 300 : 0);
        out.push(row([t, '+' + nf(a, 0), nf(tdee + a, 0) + ' kcal'], [-12, -11, 12]));
      });
      out.push('');
      out.push(sub('Foods to avoid'));
      out.push('  Raw or undercooked meat, fish and eggs; unpasteurised dairy; high-mercury');
      out.push('  fish (shark, swordfish, marlin); raw sprouts; and alcohol.');
      out.push('  Keep caffeine under about 200 mg a day - roughly one 250 mL coffee.');
      out.push('  Take folic acid and vitamin D as advised, and avoid high-dose vitamin A.');
      out.push('');
      out.push('Energy needs vary a lot between people, and weight gain is monitored at');
      out.push('antenatal visits. Follow your team\'s advice if it differs from these figures.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 42. Pregnancy weight gain ================= */
  add({
    id: 'pregnancy-weight-gain-calculator',
    name: 'Pregnancy Weight Gain Calculator',
    group: 'Pregnancy Calculators',
    desc: 'Compare your weight gain so far with the IOM range for your pre-pregnancy BMI, week by week.',
    fields: [
      F('preweight', 'Pre-pregnancy weight (kg)', 58),
      F('height', 'Height (cm)', 162),
      F('weight', 'Weight now (kg)', 64),
      F('week', 'Weeks pregnant now', 24),
      S('babies', 'Number of babies', '1', ['1', '2'])
    ],
    run(v) {
      const pre = clamp(num(v.preweight, 58), 35, 200);
      const h = clamp(num(v.height, 162), 130, 210);
      const now = clamp(num(v.weight, 64), 35, 250);
      const week = clamp(Math.round(num(v.week, 24)), 0, 42);
      const twins = String(v.babies) === '2';
      const bmi = pre / Math.pow(h / 100, 2);
      const cat = bmi < 18.5 ? 'underweight' : bmi < 25 ? 'normal weight' : bmi < 30 ? 'overweight' : 'obese';
      const table = {
        underweight: { total: [12.5, 18], t1: [0.5, 2], wk: [0.44, 0.58] },
        'normal weight': { total: [11.5, 16], t1: [0.5, 2], wk: [0.35, 0.50] },
        overweight: { total: [7, 11.5], t1: [0.5, 2], wk: [0.23, 0.33] },
        obese: { total: [5, 9], t1: [0.5, 2], wk: [0.17, 0.27] }
      }[cat];
      const twinTable = { total: [16.8, 24.5], t1: [0.5, 2], wk: [0.44, 0.58] };
      const use = twins ? twinTable : table;
      const gained = now - pre;
      const weeksAfterT1 = Math.max(0, week - 13);
      const lo = use.t1[0] + weeksAfterT1 * use.wk[0];
      const hi = use.t1[1] + weeksAfterT1 * use.wk[1];
      const out = [];
      out.push(head('Pregnancy weight gain'));
      out.push(kv('Pre-pregnancy BMI', nf(bmi, 1) + ' (' + cat + ')'));
      out.push(kv('Height / pre-pregnancy weight', nf(h, 0) + ' cm / ' + nf(pre, 1) + ' kg'));
      out.push(kv('Guideline group', twins ? 'twin pregnancy' : cat));
      out.push(kv('Recommended total gain', nf(use.total[0], 1) + ' to ' + nf(use.total[1], 1) + ' kg'));
      out.push(kv('First trimester gain', nf(use.t1[0], 1) + ' to ' + nf(use.t1[1], 1) + ' kg total'));
      out.push(kv('Weekly rate after week 13', nf(use.wk[0], 2) + ' to ' + nf(use.wk[1], 2) + ' kg per week'));
      out.push('');
      out.push(sub('You at ' + week + ' weeks'));
      out.push(kv('Gained so far', nf(gained, 1) + ' kg'));
      out.push(kv('Expected range now', nf(lo, 1) + ' to ' + nf(hi, 1) + ' kg'));
      out.push(kv('Status', gained < lo - 0.5 ? 'below the range' : gained > hi + 0.5 ? 'above the range' : 'inside the range'));
      out.push(kv('Gauge', bar(clamp(hi > 0 ? gained / hi : 0, 0, 1.4), 22) + ' ' + nf(gained, 1) + ' kg'));
      out.push(kv('Gap to range', gained < lo ? 'gain ' + nf(lo - gained, 1) + ' kg more' : gained > hi ? 'about ' + nf(gained - hi, 1) + ' kg above' : 'none'));
      out.push(kv('Projected total at 40 weeks', week >= 13 ? nf(use.t1[0] + (40 - 13) * use.wk[0], 1) + ' to ' + nf(use.t1[1] + (40 - 13) * use.wk[1], 1) + ' kg if you follow the rate' : 'rate applies from week 13'));
      out.push('');
      out.push(sub('Typical gain week by week'));
      out.push(row(['Week', 'Low kg', 'High kg'], [5, -9, 10]));
      [8, 12, 16, 20, 24, 28, 32, 36, 40].forEach((w) => {
        const band = (x) => {
          const after = Math.max(0, x - 13);
          return [use.t1[0] + after * use.wk[0], use.t1[1] + after * use.wk[1]];
        };
        const b = band(w);
        const hit = week === w ? ' <- now' : '';
        out.push(row([String(w), nf(b[0], 1), nf(b[1], 1) + hit], [5, -9, 10]));
      });
      out.push('');
      out.push(sub('Where the weight goes'));
      out.push('  Baby about 3.4 kg, placenta 0.7 kg, amniotic fluid 0.8 kg, uterus 0.9 kg,');
      out.push('  blood volume 1.2 kg, breast tissue 0.4 kg, fat and fluid stores the rest.');
      out.push('  Because much of it is fluid and blood, a sudden jump of 2 kg in a week is');
      out.push('  worth reporting: it can signal fluid retention or pre-eclampsia.');
      out.push('');
      out.push(sub('Practical notes'));
      out.push('  A single weighing is noise; the trend over 4 weeks is what matters.');
      out.push('  Gaining below the range is linked to smaller babies, so do not diet.');
      out.push('  Gaining far above is linked to larger babies and harder delivery.');
      out.push('  Weigh at the same time of day, in similar clothing, once a week at most.');
      out.push('  Twins need more, and the ranges above are the usual IOM guidance.');
      out.push('');
      out.push(NOTE);
      return out.join('\n');
    }
  });

  /* ================= 43. True shooting ================= */
  add({
    id: 'true-shooting-percentage-calculator',
    name: 'True Shooting Percentage Calculator',
    group: 'Basketball',
    desc: 'True shooting percentage, effective field goal percentage and points per shot from a box score line.',
    fields: [
      F('pts', 'Points scored', 27),
      F('fga', 'Field goal attempts', 18),
      F('fgm', 'Field goals made', 9),
      F('tpa', 'Three-point attempts', 7),
      F('tpm', 'Three-pointers made', 4),
      F('fta', 'Free throw attempts', 8)
    ],
    run(v) {
      const pts = clamp(num(v.pts, 27), 0, 200);
      const fga = clamp(num(v.fga, 18), 0, 150);
      const fgm = clamp(num(v.fgm, 9), 0, fga || 150);
      const tpa = clamp(num(v.tpa, 7), 0, fga || 150);
      const tpm = clamp(num(v.tpm, 4), 0, tpa || 150);
      const fta = clamp(num(v.fta, 8), 0, 100);
      const denom = 2 * (fga + 0.44 * fta);
      const out = [];
      out.push(head('Shooting efficiency'));
      out.push(kv('True shooting attempts', nf(fga + 0.44 * fta, 2) + ' (FGA + 0.44 x FTA)'));
      if (denom <= 0) {
        out.push('');
        out.push('Add field goal and free throw attempts: true shooting percentage needs at');
        out.push('least one scoring attempt to divide by.');
        return out.join('\n');
      }
      const ts = pts / denom;
      const efg = fga > 0 ? (fgm + 0.5 * tpm) / fga : 0;
      const pps = pts / (fga + 0.44 * fta);
      const fgPct = fga > 0 ? fgm / fga : 0;
      const tpPct = tpa > 0 ? tpm / tpa : 0;
      const ftPct = fta > 0 ? 1 : 0;
      out.push('');
      out.push(kv('True shooting %', nf(ts * 100, 1) + '%'));
      out.push(kv('Effective FG %', nf(efg * 100, 1) + '%'));
      out.push(kv('Points per shot attempt', nf(pps, 3)));
      out.push(kv('Field goal %', nf(fgPct * 100, 1) + '%  (' + nf(fgm, 0) + ' of ' + nf(fga, 0) + ')'));
      out.push(kv('Three-point %', tpa > 0 ? nf(tpPct * 100, 1) + '%  (' + nf(tpm, 0) + ' of ' + nf(tpa, 0) + ')' : 'no attempts'));
      out.push(kv('Free throws', nf(fta, 0) + ' attempts, ' + nf(pts - 2 * (fgm - tpm) - 3 * tpm, 0) + ' points from the line (implied)'));
      out.push(kv('Rating', ts >= 0.65 ? 'elite' : ts >= 0.58 ? 'very good' : ts >= 0.53 ? 'around league average' : ts >= 0.48 ? 'below average' : 'poor'));
      out.push(kv('Gauge', bar(ts / 0.75, 24) + ' 0-75%'));
      out.push('');
      out.push(sub('Reference points'));
      out.push(row(['TS%', 'Reading'], [-7, 26]));
      out.push(row(['65%+', 'elite efficiency'], [-7, 26]));
      out.push(row(['58-64%', 'very good'], [-7, 26]));
      out.push(row(['53-57%', 'league average territory'], [-7, 26]));
      out.push(row(['48-52%', 'below average'], [-7, 26]));
      out.push(row(['under 48%', 'inefficient volume'], [-7, 26]));
      out.push('');
      out.push(sub('Why the formula looks odd'));
      out.push('  A free throw attempt is worth 0.44 of a field goal attempt because trips');
      out.push('  to the line usually come in pairs, and an and-one adds a shot back.');
      out.push('  True shooting counts threes and free throws at their real value, so it');
      out.push('  rewards a player who shoots 36% from three over one who shoots 45% from');
      out.push('  inside, which raw field goal percentage cannot see.');
      out.push('  It measures scoring efficiency only: turnovers, defence and shot quality');
      out.push('  are all outside the number.');
      out.push('');
      out.push(sub('Sanity check'));
      if (fgm * 2 + tpm + (pts - 2 * fgm - tpm) < pts - 0.51) {
        out.push('  Points, made field goals and free throws do not reconcile exactly.');
        out.push('  Check that 3PM is included in FGM (it normally is) and re-enter.');
      } else {
        out.push('  Points reconcile with made field goals (2 or 3 each) and free throws.');
      }
      return out.join('\n');
    }
  });

  /* ================= 44. Batting strike rate ================= */
  add({
    id: 'batting-strike-rate-calculator',
    name: 'Batting Strike Rate Calculator',
    group: 'Cricket',
    desc: 'Batting strike rate, boundary share of runs and balls per boundary from a batting innings.',
    fields: [
      F('runs', 'Runs scored', 64),
      F('balls', 'Balls faced', 42),
      F('fours', 'Fours hit', 6),
      F('sixes', 'Sixes hit', 2),
      F('target', 'Balls in the innings (for projection)', 120)
    ],
    run(v) {
      const runs = clamp(num(v.runs, 64), 0, 1000);
      const balls = clamp(num(v.balls, 42), 0, 900);
      const fours = clamp(num(v.fours, 6), 0, 200);
      const sixes = clamp(num(v.sixes, 2), 0, 200);
      const target = clamp(num(v.target, 120), 1, 900);
      const out = [];
      out.push(head('Batting strike rate'));
      out.push(kv('Runs', nf(runs, 0) + ' off ' + nf(balls, 0) + ' balls'));
      if (balls <= 0) {
        out.push('');
        out.push('Balls faced must be at least 1 to calculate a strike rate.');
        out.push('A batter who faced no balls has no strike rate, only an unbeaten 0.');
        return out.join('\n');
      }
      const sr = runs / balls * 100;
      const boundaryRuns = fours * 4 + sixes * 6;
      const boundaryBalls = fours + sixes;
      out.push(kv('Strike rate', nf(sr, 2) + ' runs per 100 balls'));
      out.push(kv('Runs per ball', nf(runs / balls, 3)));
      out.push(kv('Boundary runs', nf(boundaryRuns, 0) + ' (' + pct(safeDiv(boundaryRuns, runs, 0), 1) + ' of runs)'));
      out.push(kv('Boundaries hit', nf(boundaryBalls, 0) + ' (' + nf(fours, 0) + ' fours, ' + nf(sixes, 0) + ' sixes)'));
      out.push(kv('Balls per boundary', boundaryBalls > 0 ? nf(balls / boundaryBalls, 1) : 'no boundaries'));
      out.push(kv('Runs not from boundaries', nf(Math.max(0, runs - boundaryRuns), 0) + ' (' + pct(safeDiv(Math.max(0, runs - boundaryRuns), runs, 0), 1) + ')'));
      out.push(kv('Runs per non-boundary ball', nf(safeDiv(Math.max(0, runs - boundaryRuns), Math.max(1, balls - boundaryBalls), 0), 2)));
      out.push(kv('Rating', sr >= 160 ? 'exceptional' : sr >= 130 ? 'excellent' : sr >= 100 ? 'good' : sr >= 75 ? 'steady' : 'slow'));
      out.push(kv('Gauge', bar(sr / 200, 24) + ' 0-200'));
      out.push('');
      out.push(sub('Projection'));
      out.push(kv('At this rate over ' + nf(target, 0) + ' balls', nf(sr * target / 100, 0) + ' runs'));
      out.push(kv('Balls to reach 50 at this rate', sr > 0 ? nf(5000 / sr, 0) : 'not reachable'));
      out.push(kv('Balls to reach 100 at this rate', sr > 0 ? nf(10000 / sr, 0) : 'not reachable'));
      out.push('');
      out.push(sub('Format context'));
      out.push(row(['Format', 'Typical SR'], [-12, 14]));
      out.push(row(['T20 top order', '130-160'], [-12, 14]));
      out.push(row(['T20 finisher', '150-200'], [-12, 14]));
      out.push(row(['ODI', '85-105'], [-12, 14]));
      out.push(row(['Test', '45-65'], [-12, 14]));
      out.push('');
      out.push(sub('Reading strike rate fairly'));
      out.push('  Strike rate ignores how hard the pitch or conditions were, the match');
      out.push('  situation and whether the batter had to hold an end up.');
      out.push('  In a chase the required rate sets the context: 60 off 42 (142.9) is');
      out.push('  good in a 200 chase and slow in a 120 chase.');
      out.push('  Strike rate is not quality on its own: average and position matter too.');
      return out.join('\n');
    }
  });

  /* ================= 45. Bowling economy ================= */
  add({
    id: 'bowling-economy-calculator',
    name: 'Bowling Economy Calculator',
    group: 'Cricket',
    desc: 'Bowling economy rate, average and strike rate from overs bowled, runs conceded and wickets taken.',
    fields: [
      F('runs', 'Runs conceded', 34),
      T('overs', 'Overs bowled (e.g. 9.3)', '9.3'),
      F('wickets', 'Wickets taken', 3),
      F('maidens', 'Maiden overs', 1),
      S('format', 'Format', 'odi', ['t20', 'odi', 'test'])
    ],
    run(v) {
      const runs = clamp(num(v.runs, 34), 0, 2000);
      const balls = oversToBalls(v.overs);
      const wickets = clamp(num(v.wickets, 3), 0, 20);
      const maidens = clamp(num(v.maidens, 1), 0, 100);
      const fmt = String(v.format);
      const out = [];
      out.push(head('Bowling figures'));
      out.push(kv('Overs bowled', oversToBalls(v.overs) === 0 ? '0' : ballsToOvers(balls) + ' (' + balls + ' balls)'));
      out.push(kv('Runs conceded', nf(runs, 0)));
      out.push(kv('Wickets', nf(wickets, 0)));
      out.push(kv('Maidens', nf(maidens, 0)));
      if (balls <= 0) {
        out.push('');
        out.push('Economy needs at least one legal ball bowled. Enter overs like 9.3 for');
        out.push('nine overs and three balls.');
        return out.join('\n');
      }
      const econ = runs / (balls / 6);
      const avg = wickets > 0 ? runs / wickets : 0;
      const sr = wickets > 0 ? balls / wickets : 0;
      out.push('');
      out.push(kv('Economy rate', nf(econ, 2) + ' runs per over'));
      out.push(kv('Bowling average', wickets > 0 ? nf(avg, 2) + ' runs per wicket' : 'no wickets taken'));
      out.push(kv('Bowling strike rate', wickets > 0 ? nf(sr, 1) + ' balls per wicket' : 'no wickets taken'));
      out.push(kv('Runs per ball', nf(runs / balls, 3)));
      out.push(kv('Maidens share', pct(safeDiv(maidens, balls / 6, 0), 0)));
      out.push(kv('Economy outside maidens', nf(safeDiv(runs, Math.max(0.01, balls / 6 - maidens), 0), 2) + ' over the remaining overs'));
      out.push(kv('Dot-ball equivalent', nf(Math.max(0, 6 - econ), 2) + ' dots per over to hold this rate'));
      out.push('');
      out.push(sub('Against format norms'));
      const norms = {
        t20: ['T20', 8.0, 22, 16],
        odi: ['ODI', 5.3, 32, 36],
        test: ['Test', 3.1, 30, 57]
      }[fmt] || ['ODI', 5.3, 32, 36];
      out.push(kv(norms[0] + ' par economy', nf(norms[1], 2)));
      out.push(kv('Your economy vs par', (econ <= norms[1] ? 'better by ' : 'worse by ') + nf(Math.abs(econ - norms[1]), 2) + ' runs per over'));
      out.push(kv('Typical ' + norms[0] + ' average', nf(norms[2], 0) + ' - you are ' + (wickets > 0 ? (avg <= norms[2] ? 'better' : 'worse') : 'not comparable')));
      out.push(kv('Typical ' + norms[0] + ' strike rate', nf(norms[3], 0) + ' balls - you are ' + (wickets > 0 ? (sr <= norms[3] ? 'better' : 'worse') : 'not comparable')));
      out.push(kv('Gauge', bar(clamp(norms[1] / Math.max(0.5, econ), 0, 1), 24) + ' 1.0 = par'));
      out.push('');
      out.push(sub('Reading the three numbers together'));
      out.push('  Economy says how fast runs came; average says how often wickets came;');
      out.push('  strike rate says how many balls each wicket cost.');
      out.push('  A bowler with 4.5 economy and 60 average keeps it tight without taking');
      out.push('  wickets - useful in T20, less so in a Test attack.');
      out.push('  A bowler with 6.5 economy and 18 average is expensive but a wicket-taker.');
      out.push('');
      out.push('Overs use cricket notation: 9.3 means nine overs and three balls, which is');
      out.push('9.5 decimal overs, not 9.3. The conversion above handles that.');
      return out.join('\n');
    }
  });

  /* ================= 46. Run rate ================= */
  add({
    id: 'cricket-run-rate-calculator',
    name: 'Cricket Run Rate Calculator',
    group: 'Cricket',
    desc: 'Current run rate, projected total and the required rate in a chase, from runs and overs.',
    fields: [
      F('runs', 'Runs scored', 148),
      T('overs', 'Overs faced (e.g. 17.2)', '17.2'),
      F('wickets', 'Wickets lost', 4),
      F('target', 'Target or par score for the chase', 181),
      S('format', 'Format', 't20', ['t20', 'odi', 'test'])
    ],
    run(v) {
      const runs = clamp(num(v.runs, 148), 0, 1200);
      const balls = oversToBalls(v.overs);
      const wkts = clamp(num(v.wickets, 4), 0, 10);
      const target = clamp(num(v.target, 181), 0, 1200);
      const fmt = String(v.format);
      const totalOvers = fmt === 't20' ? 20 : fmt === 'odi' ? 50 : 90;
      const out = [];
      out.push(head('Run rate'));
      out.push(kv('Score', nf(runs, 0) + '/' + nf(wkts, 0) + ' from ' + ballsToOvers(balls) + ' overs'));
      if (balls <= 0) {
        out.push('');
        out.push('Overs faced must be at least 0.1 (one ball). Enter overs in cricket');
        out.push('notation: 17.2 means seventeen overs and two balls.');
        return out.join('\n');
      }
      const rr = runs / (balls / 6);
      const ballsLeft = Math.max(0, totalOvers * 6 - balls);
      const oversLeft = ballsLeft / 6;
      out.push(kv('Current run rate', nf(rr, 2) + ' per over'));
      out.push(kv('Balls remaining', String(ballsLeft) + ' (' + ballsToOvers(ballsLeft) + ' overs)'));
      out.push(kv('Projected total', nf(rr * totalOvers, 0) + ' at this rate over ' + totalOvers + ' overs'));
      out.push(kv('Wickets in hand', String(10 - wkts)));
      out.push('');
      if (target > 0) {
        const need = target - runs;
        out.push(sub('The chase'));
        if (need <= 0) {
          out.push(kv('Target', String(target)));
          out.push('  Already passed: you need ' + nf(runs - target + 1, 0) + ' more than the target to win by ' + (10 - wkts) + ' wickets.');
        } else if (ballsLeft <= 0) {
          out.push(kv('Target', String(target)));
          out.push('  No balls left and ' + nf(need, 0) + ' runs short.');
        } else {
          const rrr = need / oversLeft;
          out.push(kv('Runs needed', nf(need, 0) + ' from ' + ballsLeft + ' balls'));
          out.push(kv('Required run rate', nf(rrr, 2) + ' per over'));
          out.push(kv('Runs per ball needed', nf(need / ballsLeft, 2)));
          out.push(kv('Boundaries needed', nf(Math.ceil(need / 4), 0) + ' fours, or ' + nf(Math.ceil(need / 6), 0) + ' sixes, with no other runs'));
          out.push(kv('Gap to current rate', (rrr - rr >= 0 ? '+' : '') + nf(rrr - rr, 2) + ' per over'));
          out.push(kv('Assessment', rrr <= rr ? 'comfortably within reach at the current rate' : rrr <= rr * 1.5 ? 'needs an acceleration' : rrr <= rr * 2 ? 'steep, boundaries required' : 'very unlikely'));
          out.push(kv('Gauge', bar(clamp(rr / Math.max(1, rrr), 0, 2), 24) + ' current vs required'));
        }
      }
      out.push('');
      out.push(sub('Resource view'));
      out.push(kv('Runs per remaining wicket', nf(safeDiv(target > runs ? target - runs : 0, Math.max(1, 10 - wkts), 0), 2)));
      out.push(kv('Balls per remaining wicket', nf(safeDiv(ballsLeft, Math.max(1, 10 - wkts), 0), 1)));
      out.push(kv('Scoring rate needed per over in last 5', nf(safeDiv(target - runs, Math.max(0.01, Math.min(5, oversLeft)), 0), 2)));
      out.push('');
      out.push(sub('Formula notes'));
      out.push('  Run rate is runs divided by overs, where overs are converted to balls first:');
      out.push('  17.2 overs is 104 balls, not 17.2 decimal overs.');
      out.push('  Projected totals assume the same rate for the whole innings, which rarely');
      out.push('  holds because scoring accelerates at the death and wickets change intent.');
      out.push('  A rain-reduced match uses DLS par scores, not a simple rate comparison.');
      return out.join('\n');
    }
  });

  /* ================= 47. Net run rate ================= */
  add({
    id: 'net-run-rate-calculator',
    name: 'Net Run Rate Calculator',
    group: 'Cricket',
    desc: 'Net run rate from runs and overs for and against, with the all-out rule applied to the overs faced.',
    fields: [
      F('rf', 'Runs scored (all matches)', 486),
      T('of', 'Overs faced', '58.4'),
      F('ra', 'Runs conceded', 452),
      T('ob', 'Overs bowled', '60'),
      F('matches', 'Matches played', 3),
      S('allout', 'Were you bowled out in any match', 'no', ['no', 'yes'])
    ],
    run(v) {
      const rf = clamp(num(v.rf, 486), 0, 5000);
      const ra = clamp(num(v.ra, 452), 0, 5000);
      const ofBalls = oversToBalls(v.of);
      const obBalls = oversToBalls(v.ob);
      const matches = clamp(Math.round(num(v.matches, 3)), 1, 100);
      const allout = String(v.allout) === 'yes';
      const out = [];
      out.push(head('Net run rate'));
      if (ofBalls <= 0 || obBalls <= 0) {
        out.push('Overs faced and overs bowled both need to be more than zero.');
        out.push('Enter overs in cricket notation, for example 58.4 for 58 overs 4 balls.');
        return out.join('\n');
      }
      const forRate = rf / (ofBalls / 6);
      const againstRate = ra / (obBalls / 6);
      const nrr = forRate - againstRate;
      out.push(kv('Matches', String(matches)));
      out.push(kv('Runs scored', nf(rf, 0) + ' from ' + ballsToOvers(ofBalls) + ' overs'));
      out.push(kv('Runs conceded', nf(ra, 0) + ' from ' + ballsToOvers(obBalls) + ' overs'));
      out.push(kv('Run rate for', nf(forRate, 3)));
      out.push(kv('Run rate against', nf(againstRate, 3)));
      out.push(kv('Net run rate', (nrr >= 0 ? '+' : '') + nf(nrr, 3)));
      out.push(kv('Sign', nrr > 0 ? 'positive, ahead of your opponents' : nrr < 0 ? 'negative, behind your opponents' : 'level'));
      out.push('');
      out.push(sub('All-out rule'));
      if (allout) {
        out.push('  If a side is bowled out before its overs are complete, the full quota of');
        out.push('  overs is used in the calculation, not the overs actually faced. Replace the');
        out.push('  overs faced figure with the quota for those matches and recalculate:');
        out.push('  a bowled-out innings gives a lower run rate if you keep the short overs.');
        out.push('  For a 20-over competition that is 20 overs, for 50-over it is 50.');
      } else {
        out.push('  No all-out innings declared, so actual overs are used as entered.');
        out.push('  If you were bowled out in a match, switch the rule on: the full quota of');
        out.push('  overs counts instead of the overs actually faced.');
      }
      out.push('');
      out.push(sub('Worked example of the effect'));
      const demoBalls = ofBalls;
      const altBalls = Math.max(demoBalls, matches * 120);
      out.push(kv('NRR as entered', (nrr >= 0 ? '+' : '') + nf(nrr, 3)));
      out.push(kv('If every innings used a 20-over quota', (rf / (altBalls / 6) - againstRate >= 0 ? '+' : '') + nf(rf / (altBalls / 6) - againstRate, 3) + ' (T20)'));
      out.push('');
      out.push(sub('How the number is used'));
      out.push('  Net run rate breaks ties on points in a group table, and it is the first');
      out.push('  tiebreak in most limited-overs tournaments.');
      out.push('  A win by a big margin helps twice: it raises your rate for and it lowers');
      out.push('  the rate against you, because the opposition faced the same overs.');
      out.push('  Chasing quickly helps, but so does bowling a side out cheaply.');
      out.push('  Abandoned matches and DLS results are handled by the tournament rules and');
      out.push('  are not simply added here.');
      out.push('');
      out.push('Formula: (runs scored / overs faced) minus (runs conceded / overs bowled).');
      return out.join('\n');
    }
  });

  /* ================= 48. Golf handicap ================= */
  add({
    id: 'golf-handicap-calculator',
    name: 'Golf Handicap Calculator',
    group: 'Golf',
    desc: 'Score differentials and a World Handicap System index from recent rounds, plus the course handicap for a tee.',
    fields: [
      A('scores', 'Rounds: score, course rating, slope (one per line)', '88, 71.2, 128\n84, 70.8, 125\n91, 72.1, 130\n86, 70.8, 125\n82, 71.2, 128\n89, 72.1, 130\n85, 71.2, 128\n90, 70.8, 125\n83, 71.2, 128\n87, 72.1, 130'),
      F('par', 'Course par for handicap maths', 72),
      F('slope', 'Slope of the tee you play', 128),
      F('rating', 'Course rating of that tee', 71.2)
    ],
    run(v) {
      const lines = linesList(v.scores).map((s) => s.trim()).filter(Boolean);
      const diffs = [];
      const bad = [];
      lines.forEach((line) => {
        const p = line.split(/[,;\s]+/).map((x) => parseFloat(x)).filter((x) => Number.isFinite(x));
        if (p.length < 3) { bad.push(line); return; }
        const score = p[0], rating = p[1], slope = p[2];
        if (score < 30 || score > 140 || rating < 55 || rating > 80 || slope < 55 || slope > 155) { bad.push(line); return; }
        diffs.push((score - rating) * 113 / slope);
      });
      const out = [];
      out.push(head('Handicap index'));
      if (!diffs.length) {
        out.push('Add rounds as "score, course rating, slope", for example:');
        out.push('  88, 71.2, 128');
        out.push('At least three rounds are needed for an index in the World Handicap System.');
        if (bad.length) out.push('Lines not used: ' + bad.slice(0, 3).join(' | '));
        return out.join('\n');
      }
      const n = diffs.length;
      // WHS table: how many low differentials count
      let useCount, adjust;
      if (n === 3) { useCount = 1; adjust = -2; }
      else if (n === 4) { useCount = 1; adjust = -1; }
      else if (n === 5) { useCount = 1; adjust = 0; }
      else if (n === 6) { useCount = 2; adjust = -1; }
      else if (n <= 8) { useCount = 2; adjust = 0; }
      else if (n <= 11) { useCount = 3; adjust = 0; }
      else if (n <= 14) { useCount = 4; adjust = 0; }
      else if (n <= 16) { useCount = 5; adjust = 0; }
      else if (n <= 18) { useCount = 6; adjust = 0; }
      else if (n === 19) { useCount = 7; adjust = 0; }
      else { useCount = 8; adjust = 0; }
      const sorted = diffs.slice().sort((a, b) => a - b);
      const used = sorted.slice(0, useCount);
      const avg = used.reduce((s, x) => s + x, 0) / used.length;
      const index = Math.round((avg + adjust) * 10) / 10;
      const slope = clamp(num(v.slope, 128), 55, 155);
      const rating = clamp(num(v.rating, 71.2), 55, 80);
      const par = clamp(num(v.par, 72), 60, 80);
      const courseHcp = Math.round(index * slope / 113 + (rating - par));
      out.push(kv('Rounds used', n + ' (best ' + useCount + ' differential' + (useCount > 1 ? 's' : '') + (adjust ? ', adjustment ' + adjust : '') + ')'));
      out.push(kv('Handicap index', nf(index, 1)));
      out.push(kv('Average of counted differentials', nf(avg, 2)));
      out.push('');
      out.push(sub('Score differentials'));
      out.push(row(['#', 'Differential', 'Counted?'], [-4, 13, 9]));
      diffs.forEach((d, i) => {
        const counted = used.indexOf(d) >= 0;
        out.push(row([String(i + 1), nf(d, 2), counted ? 'yes' : '-'], [-4, 13, 9]));
      });
      out.push('');
      out.push(sub('Course handicap'));
      out.push(kv('Tee slope / rating / par', nf(slope, 0) + ' / ' + nf(rating, 1) + ' / ' + nf(par, 0)));
      out.push(kv('Course handicap', String(courseHcp) + ' strokes'));
      out.push(kv('Formula', 'index x slope / 113 + (rating - par)'));
      out.push(kv('Playing handicap', 'course handicap x allowance (85-100% depending on format)'));
      out.push(kv('Strokes at 85%', String(Math.round(courseHcp * 0.85))));
      if (bad.length) out.push(kv('Lines skipped', String(bad.length) + ' (check they read score, rating, slope)'));
      out.push('');
      out.push(sub('How the numbers work'));
      out.push('  A differential normalises your score to a standard course: (score minus');
      out.push('  course rating) x 113 / slope. A hard course has a high slope, so the same');
      out.push('  score produces a smaller differential.');
      out.push('  The World Handicap System takes the average of your best 8 of the last 20');
      out.push('  differentials; with fewer rounds, fewer count, as shown above.');
      out.push('  Only scores from acceptable rounds, with a marker, should be posted.');
      out.push('  This is an estimate: official handicaps come from an authorised body.');
      return out.join('\n');
    }
  });

  /* ================= 49. Rugby points ================= */
  add({
    id: 'rugby-points-calculator',
    name: 'Rugby Points Calculator',
    group: 'Rugby',
    desc: 'Turn tries, conversions, penalties and drop goals into a total score, with the breakdown by scoring type.',
    fields: [
      F('tries', 'Tries scored', 4),
      F('cons', 'Conversions kicked', 3),
      F('pens', 'Penalty goals', 2),
      F('drops', 'Drop goals', 1),
      F('missed', 'Conversions missed', 1),
      S('code', 'Code', 'union', ['union', 'sevens', 'league'])
    ],
    run(v) {
      const code = String(v.code);
      const tries = clamp(num(v.tries, 4), 0, 40);
      const cons = clamp(num(v.cons, 3), 0, tries || 40);
      const pens = clamp(num(v.pens, 2), 0, 40);
      const drops = clamp(num(v.drops, 1), 0, 20);
      const missed = clamp(num(v.missed, 1), 0, tries || 40);
      const vals = code === 'league' ? { t: 4, c: 2, p: 2, d: 1 } : { t: 5, c: 2, p: 3, d: 3 };
      const total = tries * vals.t + cons * vals.c + pens * vals.p + drops * vals.d;
      const scoringPlays = tries + cons + pens + drops;
      const out = [];
      out.push(head('Rugby score'));
      out.push(kv('Code', code + ' (try ' + vals.t + ', conversion ' + vals.c + ', penalty ' + vals.p + ', drop ' + vals.d + ')'));
      out.push('');
      out.push(row(['Scoring type', 'Count', 'Points each', 'Points'], [-16, 6, -12, 8]));
      out.push(row(['Tries', nf(tries, 0), String(vals.t), nf(tries * vals.t, 0)], [-16, 6, -12, 8]));
      out.push(row(['Conversions', nf(cons, 0), String(vals.c), nf(cons * vals.c, 0)], [-16, 6, -12, 8]));
      out.push(row(['Penalties', nf(pens, 0), String(vals.p), nf(pens * vals.p, 0)], [-16, 6, -12, 8]));
      out.push(row(['Drop goals', nf(drops, 0), String(vals.d), nf(drops * vals.d, 0)], [-16, 6, -12, 8]));
      out.push(row(['TOTAL', nf(scoringPlays, 0), '-', nf(total, 0)], [-16, 6, -12, 8]));
      out.push('');
      out.push(sub('Breakdown'));
      const share = (x) => total > 0 ? pct(x / total, 0) : '0%';
      out.push('  tries       ' + bar(total > 0 ? tries * vals.t / total : 0, 18) + ' ' + share(tries * vals.t));
      out.push('  conversions ' + bar(total > 0 ? cons * vals.c / total : 0, 18) + ' ' + share(cons * vals.c));
      out.push('  penalties   ' + bar(total > 0 ? pens * vals.p / total : 0, 18) + ' ' + share(pens * vals.p));
      out.push('  drop goals  ' + bar(total > 0 ? drops * vals.d / total : 0, 18) + ' ' + share(drops * vals.d));
      out.push('');
      out.push(sub('Conversion maths'));
      const attempts = cons + missed;
      out.push(kv('Conversion attempts', nf(attempts, 0)));
      out.push(kv('Success rate', attempts > 0 ? pct(cons / attempts, 1) : 'no attempts'));
      out.push(kv('Points left out there', nf(missed * vals.c, 0) + ' (missed conversions)'));
      out.push(kv('Tries needing a conversion', nf(Math.max(0, tries - cons), 0) + ' unconverted'));
      out.push('');
      out.push(sub('What the score means'));
      out.push(kv('Points per scoring play', nf(safeDiv(total, scoringPlays, 0), 2)));
      out.push(kv('Tries as share of points', total > 0 ? pct(tries * vals.t / total, 0) : '0%'));
      out.push(kv('Kicking share', total > 0 ? pct((cons * vals.c + pens * vals.p + drops * vals.d) / total, 0) : '0%'));
      out.push(kv('Converted tries worth', String(vals.t + vals.c) + ' points each'));
      out.push('');
      out.push('A converted try is worth 7 in union, which is why a converted try beats');
      out.push('two penalties (6) by a point, and a penalty try is awarded with the');
      out.push('conversion assumed, adding 7 without a kick.');
      out.push('');
      out.push('Scoring values follow current laws: rugby union 5/2/3/3, sevens 5/2/3/3,');
      out.push('rugby league 4/2/2/1. Check the competition rules for anything unusual.');
      return out.join('\n');
    }
  });

  /* ================= 50. Tennis grip ================= */
  add({
    id: 'tennis-grip-size-calculator',
    name: 'Tennis Grip Size Calculator',
    group: 'Tennis',
    desc: 'Suggested tennis grip size from hand length and height, shown in inches, millimetres and standard size labels.',
    fields: [
      F('hand', 'Hand length, crease to fingertip (cm)', 18.5),
      F('height', 'Height (cm)', 172),
      S('sex', 'Sex', 'male', ['male', 'female']),
      S('feel', 'Preference', 'standard', ['smaller feel', 'standard', 'larger feel'])
    ],
    run(v) {
      const hand = clamp(num(v.hand, 18.5), 12, 26);
      const h = clamp(num(v.height, 172), 120, 220);
      const female = String(v.sex) === 'female';
      const feel = String(v.feel);
      // classic chart: 4 0/8 in at 15.2 cm hand, rising about 1/8 in per 1.3 cm
      const fromHand = 4.0 + (hand - 15.2) * 0.098;
      const fromHeight = clamp(3.9 + (h - 152) * 0.012, 3.9, 4.9);
      let raw = 0.65 * fromHand + 0.35 * fromHeight + (female ? -0.04 : 0);
      if (feel === 'smaller feel') raw -= 0.0625;
      if (feel === 'larger feel') raw += 0.0625;
      const eighths = clamp(Math.round(raw * 8), 32, 39);
      const inches = eighths / 8;
      const mm = inches * 25.4;
      const labels = {
        32: '4 0/8 (L0)', 33: '4 1/8 (L1)', 34: '4 2/8 (L2)', 35: '4 3/8 (L3)',
        36: '4 4/8 (L4)', 37: '4 5/8 (L5)', 38: '4 6/8 (L6)', 39: '4 7/8 (L7)'
      };
      const eu = { 32: 'EU 0', 33: 'EU 1', 34: 'EU 2', 35: 'EU 3', 36: 'EU 4', 37: 'EU 5', 38: 'EU 6', 39: 'EU 7' };
      const out = [];
      out.push(head('Tennis grip size'));
      out.push(kv('Hand length', nf(hand, 1) + ' cm (' + nf(hand / 2.54, 2) + ' in)'));
      out.push(kv('Height', nf(h, 0) + ' cm'));
      out.push(kv('Matched grip size', labels[eighths] || '4 3/8 (L3)'));
      out.push(kv('In millimetres', nf(mm, 1) + ' mm'));
      out.push(kv('In inches', nf(inches, 3) + ' in'));
      out.push(kv('EU label', eu[eighths] || 'EU 3'));
      out.push(kv('Hand-based estimate', nf(fromHand, 2) + ' in'));
      out.push(kv('Height-based estimate', nf(fromHeight, 2) + ' in'));
      out.push('');
      out.push(sub('Standard sizes'));
      out.push(row(['Label', 'Inches', 'mm'], [-12, -8, 8]));
      for (let e = 32; e <= 39; e++) {
        const mark = e === eighths ? '  <- you' : '';
        out.push(row([labels[e], nf(e / 8, 3), nf(e / 8 * 25.4, 1) + mark], [-12, -8, 8]));
      }
      out.push('');
      out.push(sub('The finger test'));
      out.push('  Hold the racket in your playing grip. You should be able to slide the index');
      out.push('  finger of your other hand into the gap, touching the base of your thumb and');
      out.push('  the ring finger. Too tight means go up a size; a wide gap means go down.');
      out.push('');
      out.push(sub('Choosing between two sizes'));
      out.push('  Go smaller if you have elbow or wrist trouble, play with heavy topspin, or');
      out.push('  want easier wrist snap on serve.');
      out.push('  Go larger if the racket twists in your hand on off-centre hits, or if you');
      out.push('  prefer a stable feel at the net.');
      out.push('  An overgrip adds roughly 1.5-2 mm, about half a size, and is the easiest');
      out.push('  way to fine-tune without changing the handle.');
      out.push('');
      out.push(sub('Practical notes'));
      out.push('  Juniors usually start smaller than this chart suggests; take the measured');
      out.push('  size as a ceiling rather than a target.');
      out.push('  Grip shape (round versus rectangular) matters as much as size for comfort.');
      out.push('  A grip that is too small encourages over-gripping, a common cause of');
      out.push('  tennis elbow; so is one so large the hand cannot close around it.');
      out.push('  Try before buying: handle shape varies between brands even at the same size.');
      out.push('');
      return out.join('\n');
    }
  });

})();
