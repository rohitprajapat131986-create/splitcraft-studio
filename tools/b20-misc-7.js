(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------- local formatting helpers ---------- */
  const nf = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const a = Math.abs(r);
    if (a !== 0 && (a >= 1e15 || a < 1e-9)) return r.toExponential(4);
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const grp = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    if (Math.abs(r) >= 1e15) return nf(r, d);
    const neg = r < 0;
    const parts = Math.abs(r).toFixed(d).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + parts.join('.');
  };
  const cur = (sym, x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    return (r < 0 ? '-' : '') + sym + grp(Math.abs(r), d);
  };
  const pct = (x, d = 2) => {
    const r = Number(x);
    return Number.isFinite(r) ? nf(r * 100, d) + '%' : 'n/a';
  };
  const head = (t) => t + '\n' + '='.repeat(clamp(t.length, 12, 66));
  const sub = (t) => t + '\n' + '-'.repeat(clamp(t.length, 8, 66));
  const row = (cells, widths) => cells.map((c, i) => {
    const w = Math.abs(widths[i]);
    const s = String(c);
    return widths[i] < 0 ? s.padEnd(w).slice(0, w) : s.padStart(w);
  }).join('  ').replace(/\s+$/, '');
  const kvv = (k, val, w = 34) => {
    const lab = String(k);
    return (lab.length >= w ? lab + ' ' : lab.padEnd(w)) + String(val);
  };
  const bar = (f, width = 20) => {
    const x = clamp(Number(f) || 0, 0, 1);
    const n = Math.round(x * width);
    return '[' + '#'.repeat(n) + '.'.repeat(width - n) + ']';
  };
  const pad2 = (n) => String(n).padStart(2, '0');
  const ord = (n) => {
    const x = Math.round(Number(n) || 0);
    const a = Math.abs(x) % 100;
    const b = a % 10;
    const suf = a > 10 && a < 14 ? 'th' : b === 1 ? 'st' : b === 2 ? 'nd' : b === 3 ? 'rd' : 'th';
    return x + suf;
  };
  const deg = (rad) => (Number(rad) || 0) * 180 / Math.PI;
  const rad = (d) => (Number(d) || 0) * Math.PI / 180;
  const G0 = 9.80665;
  const strip = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const sv = (x, def) => {
    const t = String(x == null ? '' : x).trim();
    if (!t || /^(nan|infinity|-infinity|undefined|null|false)$/i.test(t)) return def;
    return t;
  };

  /* ---------- field constructors ---------- */
  const F = (k, l, v) => ({ k, l, t: 'number', v: String(v) });
  const X = (k, l, v) => ({ k, l, t: 'text', v: String(v) });
  const TA = (k, l, v) => ({ k, l, t: 'textarea', v: String(v) });
  const S = (k, l, v, opts) => ({ k, l, t: 'select', v: String(v), opts: opts.slice(), o: opts.slice() });

  const table = (rows, widths) => rows.map((r) => row(r, widths)).join('\n');
  const fixed = (x, d = 2) => (Number.isFinite(Number(x)) ? Number(x).toFixed(d) : '0.00');

  /* ================= PET CALCULATORS ================= */

  add({
    id: 'horse-hay-calculator',
    name: 'Horse Hay Calculator',
    group: 'Pet Calculators',
    desc: 'Sizes daily forage from body weight and workload, then turns it into flakes, bales and a feed-budget figure.',
    fields: [
      F('bw', 'Horse body weight (kg)', 500),
      S('act', 'Workload', 'Moderate work', ['Idle / maintenance', 'Light work', 'Moderate work', 'Heavy work']),
      S('hay', 'Hay type', 'Grass / timothy', ['Grass / timothy', 'Alfalfa / lucerne', 'Mixed grass-legume', 'Oat hay']),
      F('bale', 'Small bale weight (kg)', 20),
      F('price', 'Price per bale', 450),
      F('days', 'Budget period (days)', 30)
    ],
    run(v) {
      const bw = clamp(num(v.bw, 500), 50, 1200);
      const bale = clamp(num(v.bale, 20), 5, 40);
      const price = Math.max(0, num(v.price, 450));
      const days = clamp(Math.round(num(v.days, 30)), 1, 365);
      const work = sv(v.act, 'Moderate work');
      const dmPctMap = { 'Idle / maintenance': 1.6, 'Light work': 1.9, 'Moderate work': 2.2, 'Heavy work': 2.5 };
      const dmPct = dmPctMap[work] || 2.2;
      const hayDm = { 'Grass / timothy': 0.90, 'Alfalfa / lucerne': 0.90, 'Mixed grass-legume': 0.89, 'Oat hay': 0.88 };
      const hayType = sv(v.hay, 'Grass / timothy');
      const dmFrac = hayDm[hayType] || 0.90;
      const dmKg = bw * dmPct / 100;
      const asFed = dmKg / dmFrac;
      const flakeKg = bale / 12;
      const flakes = asFed / flakeKg;
      const meals = asFed > 1 ? 4 : 3;
      const perMeal = asFed / meals;
      const perMealPct = perMeal / bw * 100;
      const total = asFed * days;
      const bales = total / bale;
      const cost = bales * price;
      const costPerDay = cost / days;
      const waterLo = bw * 0.05 + (work === 'Heavy work' ? 15 : work === 'Moderate work' ? 8 : 0);
      const saltG = clamp(bw * 0.05, 20, 60);
      const roughageOk = dmPct >= 1.5 && dmPct <= 2.5;
      const out = [];
      out.push(head('HORSE HAY / FORAGE PLAN'));
      out.push(kvv('Body weight', nf(bw, 0) + ' kg'));
      out.push(kvv('Workload', work + '  (' + nf(dmPct, 2) + '% of body weight as dry matter)'));
      out.push(kvv('Hay type', hayType + '  (~' + nf(dmFrac * 100, 0) + '% dry matter)'));
      out.push('');
      out.push(sub('Daily forage allowance'));
      out.push(kvv('Dry-matter need', nf(dmKg, 2) + ' kg/day'));
      out.push(kvv('Hay as fed', nf(asFed, 2) + ' kg/day'));
      out.push(kvv('  in flakes (~' + nf(flakeKg, 2) + ' kg each)', nf(flakes, 1) + ' flakes/day'));
      out.push(kvv('Meals per day', meals + '  (' + nf(perMeal, 2) + ' kg each = ' + nf(perMealPct, 2) + '% of BW)'));
      out.push(kvv('Forage-to-body-weight check', nf(dmPct, 2) + '%  ' + (roughageOk ? 'within the 1.5-2.5% range' : 'review feeding plan')));
      out.push('');
      out.push(sub('Budget for ' + days + ' day(s)'));
      out.push(kvv('Hay required', nf(total, 1) + ' kg  (' + nf(bales, 2) + ' bales of ' + nf(bale, 1) + ' kg)'));
      out.push(kvv('Whole bales to buy', Math.ceil(bales) + ' bales  (buy ' + nf(Math.ceil(bales) * bale - total, 1) + ' kg spare)'));
      out.push(kvv('Feed cost', grp(cost, 2) + '  (' + nf(price, 2) + ' per bale)'));
      out.push(kvv('Cost per day', nf(costPerDay, 2) + ' per day'));
      out.push(kvv('Cost per month (30 d)', grp(costPerDay * 30, 2)));
      out.push('');
      out.push(sub('Alongside the hay'));
      out.push(kvv('Water (minimum)', nf(waterLo, 1) + ' L/day, free choice and always clean'));
      out.push(kvv('Salt / electrolyte', nf(saltG, 0) + ' g loose salt per day in hot weather or work'));
      out.push(kvv('Hard feed', work === 'Idle / maintenance' ? 'Usually none, forage alone covers needs' : 'Balancer or concentrate to cover work energy'));
      out.push('');
      out.push('Notes: weigh hay rather than eyeballing flakes - flake weight swings 30% between bales.');
      if (hayType.indexOf('Alfalfa') === 0) out.push('Alfalfa is high in calcium and protein: cap it near half the ration for adult horses at light work.');
      if (dmPct >= 2.4) out.push('At heavy work, split forage into 4+ small meals and add a quality concentrate to meet energy.');
      out.push('Change hay over 7-10 days and watch droppings, weight and attitude; adjust by 0.25 kg steps.');
      return out.join('\n');
    }
  });

  add({
    id: 'pet-insurance-calculator',
    name: 'Pet Insurance Calculator',
    group: 'Pet Calculators',
    desc: 'Compares annual premium against deductible and reimbursement to show real out-of-pocket cost and the claim level worth insuring.',
    fields: [
      S('pet', 'Pet', 'Dog', ['Dog', 'Cat', 'Rabbit', 'Exotic / bird']),
      F('age', 'Pet age (years)', 4),
      F('premium', 'Monthly premium', 1200),
      F('ded', 'Annual deductible', 5000),
      F('reimb', 'Reimbursement rate (%)', 80),
      F('limit', 'Annual cover limit', 150000),
      F('spend', 'Expected vet spend this year', 20000)
    ],
    run(v) {
      const age = clamp(num(v.age, 4), 0, 30);
      const premium = clamp(num(v.premium, 1200), 0, 1e7);
      const ded = clamp(num(v.ded, 5000), 0, 1e7);
      const rate = clamp(num(v.reimb, 80), 0, 100) / 100;
      const limit = clamp(num(v.limit, 150000), 0, 1e8);
      const spend = clamp(num(v.spend, 20000), 0, 1e8);
      const pet = sv(v.pet, 'Dog');
      const annualPremium = premium * 12;
      const eligible = Math.max(0, spend - ded);
      const reimbAmt = Math.min(eligible * rate, limit);
      const outOfPocket = annualPremium + spend - reimbAmt;
      const noCoverCost = spend;
      const saving = noCoverCost - outOfPocket;
      const breakevenClaims = annualPremium > 0 && rate > 0 ? ded + annualPremium / rate : 0;
      const maxClaim = Math.min(limit / Math.max(rate, 0.01), 1e9);
      const claimLoad = spend / Math.max(1, limit);
      const rows = [['Cover period', 'Premium', 'You pay claims', 'Insurer pays', 'Your total']];
      for (let y = 0; y < 5; y++) {
        const p = annualPremium * Math.pow(1.08, y);
        const s = spend * Math.pow(1.15, y);
        const e = Math.max(0, s - ded);
        const r = Math.min(e * rate, limit);
        rows.push(['Year ' + (y + 1), grp(p, 0), grp(s - r, 0), grp(r, 0), grp(p + s - r, 0)]);
      }
      const out = [];
      out.push(head('PET INSURANCE VALUE CHECK'));
      out.push(kvv('Pet', pet + ', ' + nf(age, 1) + ' years old'));
      out.push(kvv('Policy', nf(rate * 100, 0) + '% reimbursement, deductible ' + grp(ded, 0) + ', limit ' + grp(limit, 0)));
      out.push('');
      out.push(sub('This year, at ' + grp(spend, 0) + ' of vet bills'));
      out.push(kvv('Premium paid', grp(annualPremium, 0) + '  (' + nf(premium, 0) + '/month)'));
      out.push(kvv('Reimbursed by insurer', grp(reimbAmt, 0)));
      out.push(kvv('Claims you still pay', grp(spend - reimbAmt, 0)));
      out.push(kvv('Total cost to you', grp(outOfPocket, 0)));
      out.push(kvv('Versus no insurance', grp(noCoverCost, 0) + '  ->  ' + (saving >= 0 ? 'you save ' + grp(saving, 0) : 'you pay ' + grp(-saving, 0) + ' more')));
      out.push('');
      out.push(sub('Break-even'));
      out.push(kvv('Claims needed to beat premiums', grp(breakevenClaims, 0) + ' per year'));
      out.push(kvv('Your expected claims', grp(spend, 0) + '  ' + (spend >= breakevenClaims ? '(above break-even)' : '(below break-even)')));
      out.push(kvv('Eligible claims that exhaust the limit', grp(maxClaim, 0)));
      out.push(kvv('Limit use this year', pct(claimLoad, 1) + '  ' + bar(claimLoad)));
      out.push('');
      out.push(sub('Five-year projection (premiums +8%/yr, claims +15%/yr)'));
      out.push(table(rows, [-12, -10, -14, -12, -11]));
      out.push('');
      out.push('Read it this way: insurance is for the big, sudden bill, not for routine visits. Keep a ' +
        grp(Math.max(20000, spend * 2), 0) + ' emergency fund for the deductible gap.');
      if (rate >= 0.9) out.push('A 90%+ reimbursement plan usually costs more in premium than it returns on routine care.');
      if (age >= 8) out.push('Senior pets: check for age caps and per-condition limits before renewing.');
      return out.join('\n');
    }
  });

  add({
    id: 'puppy-weight-predictor',
    name: 'Puppy Weight Predictor',
    group: 'Pet Calculators',
    desc: 'Estimates adult weight from current weight and age using breed-size growth curves, with checkpoints as the pup grows.',
    fields: [
      F('w', 'Current weight (kg)', 6.5),
      F('age', 'Current age (weeks)', 14),
      S('size', 'Expected breed size', 'Medium (10-25 kg)', ['Toy (< 5 kg)', 'Small (5-10 kg)', 'Medium (10-25 kg)', 'Large (25-45 kg)', 'Giant (> 45 kg)']),
      S('sex', 'Sex', 'Male', ['Male', 'Female'])
    ],
    run(v) {
      const w = clamp(num(v.w, 6.5), 0.2, 90);
      const age = clamp(num(v.age, 14), 3, 78);
      const size = sv(v.size, 'Medium (10-25 kg)');
      const sex = sv(v.sex, 'Male');
      const curves = {
        'Toy (< 5 kg)': [[6, 0.30], [8, 0.42], [12, 0.60], [16, 0.75], [20, 0.88], [26, 1.00]],
        'Small (5-10 kg)': [[6, 0.25], [8, 0.35], [12, 0.55], [16, 0.72], [20, 0.86], [26, 1.00]],
        'Medium (10-25 kg)': [[6, 0.20], [8, 0.28], [12, 0.45], [16, 0.62], [20, 0.75], [26, 0.88], [32, 0.95], [40, 1.00]],
        'Large (25-45 kg)': [[6, 0.15], [8, 0.21], [12, 0.35], [16, 0.50], [20, 0.62], [26, 0.75], [32, 0.85], [40, 0.93], [52, 1.00]],
        'Giant (> 45 kg)': [[6, 0.12], [8, 0.17], [12, 0.28], [16, 0.40], [20, 0.52], [26, 0.63], [32, 0.72], [40, 0.82], [52, 0.92], [65, 1.00]]
      };
      const pts = curves[size] || curves['Medium (10-25 kg)'];
      const fracAt = (a) => {
        if (a <= pts[0][0]) return pts[0][1] * (a / pts[0][0]);
        for (let i = 1; i < pts.length; i++) {
          if (a <= pts[i][0]) {
            const [a0, f0] = pts[i - 1];
            const [a1, f1] = pts[i];
            return f0 + (f1 - f0) * (a - a0) / (a1 - a0);
          }
        }
        return 1;
      };
      const f = clamp(fracAt(age), 0.05, 1);
      const adult = w / f;
      const sexAdj = sex === 'Male' ? 1.0 : 0.94;
      const adultAdj = adult * sexAdj;
      const lo = adultAdj * 0.88;
      const hi = adultAdj * 1.12;
      const growthLeft = Math.max(0, adultAdj - w);
      const weekGain = growthLeft / Math.max(1, pts[pts.length - 1][0] - age);
      const sizeRange = {
        'Toy (< 5 kg)': [1, 5], 'Small (5-10 kg)': [5, 10], 'Medium (10-25 kg)': [10, 25],
        'Large (25-45 kg)': [25, 45], 'Giant (> 45 kg)': [45, 85]
      };
      const [rLo, rHi] = sizeRange[size] || [10, 25];
      const inRange = adultAdj >= rLo * 0.85 && adultAdj <= rHi * 1.15;
      const matureWeek = pts[pts.length - 1][0];
      const out = [];
      out.push(head('PUPPY ADULT-WEIGHT ESTIMATE'));
      out.push(kvv('Now', nf(w, 2) + ' kg at ' + nf(age, 0) + ' weeks (' + nf(age / 4.345, 1) + ' months)'));
      out.push(kvv('Breed size class', size + ', ' + sex.toLowerCase()));
      out.push(kvv('Growth stage', nf(f * 100, 0) + '% of adult weight  ' + bar(f)));
      out.push('');
      out.push(sub('Adult weight forecast'));
      out.push(kvv('Point estimate', nf(adultAdj, 1) + ' kg'));
      out.push(kvv('Likely range', nf(lo, 1) + ' - ' + nf(hi, 1) + ' kg'));
      out.push(kvv('Expected mature height', nf(adultAdj * 1.6 + 15, 0) + ' cm at the shoulder (rough)'));
      out.push(kvv('Weight still to gain', nf(growthLeft, 1) + ' kg over ~' + Math.max(0, matureWeek - age) + ' weeks'));
      out.push(kvv('Average gain to maturity', nf(weekGain, 2) + ' kg/week'));
      out.push(kvv('Class fit', inRange ? 'consistent with the ' + size + ' band' : 'outside the usual band - recheck age or breed mix'));
      out.push('');
      out.push(sub('Growth checkpoints (this line)'));
      const checks = [8, 12, 16, 20, 26, 32, 40, 52, 65].filter((a) => a >= age);
      if (!checks.length) checks.push(78);
      out.push(table([['Age', 'Weeks', 'Expected kg', 'Notes']].concat(checks.map((a) => {
        const fa = clamp(fracAt(a), 0.03, 1);
        return [nf(a / 4.345, 1) + ' mo', nf(a, 0), nf(adultAdj * fa, 1), a <= 16 ? 'rapid phase' : a <= 26 ? 'slowing down' : 'filling out'];
      })), [-8, -7, -13, -18]));
      out.push('');
      out.push(sub('Care points'));
      out.push(kvv('Body condition', '4-5 on a 9-point scale: ribs felt easily, waist visible from above'));
      out.push(kvv('Weigh at', 'same time weekly, morning before food'));
      out.push(kvv('Food guide', '1.5-3% of expected adult weight per day while growing, split over 3-4 meals'));
      out.push('Predictions are a planning tool only: mixed breeds, litters of one or two, and early illness all shift the curve.');
      return out.join('\n');
    }
  });

  add({
    id: 'raw-feeding-calculator',
    name: 'Raw Feeding Calculator',
    group: 'Pet Calculators',
    desc: 'Builds a daily raw ration from body weight percentage and splits it into the 80-10-10 meat, bone and organ ratio.',
    fields: [
      F('w', 'Body weight (kg)', 22),
      S('stage', 'Life stage / goal', 'Adult, ideal weight', ['Puppy (under 6 months)', 'Puppy (6-12 months)', 'Adult, ideal weight', 'Adult, weight loss', 'Adult, weight gain', 'Senior (7+ years)']),
      S('act', 'Activity level', 'Moderate', ['Low', 'Moderate', 'High']),
      S('cond', 'Body condition', 'Ideal (4-5 of 9)', ['Thin (1-3 of 9)', 'Ideal (4-5 of 9)', 'Overweight (6-9 of 9)']),
      F('meals', 'Meals per day', 2),
      F('price', 'Raw mix cost per kg', 380)
    ],
    run(v) {
      const w = clamp(num(v.w, 22), 0.5, 90);
      const meals = clamp(Math.round(num(v.meals, 2)), 1, 5);
      const price = Math.max(0, num(v.price, 380));
      const stage = sv(v.stage, 'Adult, ideal weight');
      const act = sv(v.act, 'Moderate');
      const cond = sv(v.cond, 'Ideal (4-5 of 9)');
      let pctBase = 2.5;
      if (stage.indexOf('under 6') > 0) pctBase = 6;
      else if (stage.indexOf('6-12') > 0) pctBase = 4;
      else if (stage.indexOf('weight loss') > 0) pctBase = 2.0;
      else if (stage.indexOf('weight gain') > 0) pctBase = 3.0;
      else if (stage.indexOf('Senior') === 0) pctBase = 2.2;
      const actAdj = act === 'Low' ? -0.2 : act === 'High' ? 0.3 : 0;
      const condAdj = cond.indexOf('Overweight') === 0 ? -0.3 : cond.indexOf('Thin') === 0 ? 0.3 : 0;
      const ratePct = clamp(pctBase + actAdj + condAdj, 1.5, 10);
      const grams = w * ratePct * 10;
      const perMeal = grams / meals;
      const muscle = grams * 0.80;
      const bone = grams * 0.10;
      const organ = grams * 0.10;
      const liver = organ * 0.5;
      const otherOrgan = organ * 0.5;
      const weekly = grams * 7;
      const costDay = grams / 1000 * price;
      const out = [];
      out.push(head('RAW (BARF) DAILY RATION'));
      out.push(kvv('Dog', nf(w, 1) + ' kg, ' + stage.toLowerCase() + ', ' + act.toLowerCase() + ' activity'));
      out.push(kvv('Body condition', cond));
      out.push(kvv('Feeding rate', nf(ratePct, 2) + '% of body weight per day' + (stage.indexOf('Puppy') === 0 ? ' (growing, adjust weekly)' : '')));
      out.push('');
      out.push(sub('Daily total'));
      out.push(kvv('Food per day', nf(grams, 0) + ' g'));
      out.push(kvv('Per meal (' + meals + ' meals)', nf(perMeal, 0) + ' g'));
      out.push(kvv('Per week', nf(weekly / 1000, 2) + ' kg'));
      out.push(kvv('Cost per day', nf(costDay, 2) + '  (' + nf(costDay * 30, 0) + ' per 30 days)'));
      out.push('');
      out.push(sub('80-10-10 split'));
      out.push(table([
        ['Component', 'Share', 'Per day', 'Per week', 'Examples'],
        ['Muscle meat', '80%', nf(muscle, 0) + ' g', nf(muscle * 7 / 1000, 2) + ' kg', 'Beef, chicken, tripe'],
        ['Raw meaty bone', '10%', nf(bone, 0) + ' g', nf(bone * 7 / 1000, 2) + ' kg', 'Chicken neck, wing, rib'],
        ['Liver', '5%', nf(liver, 0) + ' g', nf(liver * 7 / 1000, 2) + ' kg', 'Beef or chicken liver'],
        ['Other organ', '5%', nf(otherOrgan, 0) + ' g', nf(otherOrgan * 7 / 1000, 2) + ' kg', 'Kidney, heart, spleen']
      ], [-15, -7, -10, -10, -25]));
      out.push('');
      out.push(sub('Watch-fors'));
      out.push(kvv('Bone load', nf(bone, 0) + ' g/day - loose or chalky stools mean too much bone'));
      out.push(kvv('Liver ceiling', nf(liver, 0) + ' g/day - vitamin A toxicity risk above this'));
      out.push(kvv('Calcium : phosphorus', 'Aim near 1.2 : 1 overall; never feed boneless meat alone'));
      out.push(kvv('Water', 'Always available; raw diets carry less water than kibble'));
      if (stage.indexOf('under 6') >= 0) out.push('Large-breed puppies: keep growth slow and steady - overfeeding raw is a known cause of bone problems.');
      if (stage.indexOf('Overweight') >= 0 || cond.indexOf('Overweight') === 0) out.push('For weight loss, feed to the target weight, not the current weight, and re-weigh every 2 weeks.');
      out.push('Freeze raw meat at -18 C for 3 weeks before feeding pork or wild game; wash bowls and hands after every meal.');
      return out.join('\n');
    }
  });

  add({
    id: 'reptile-habitat-uvb-calculator',
    name: 'Reptile Habitat UVB Calculator',
    group: 'Pet Calculators',
    desc: 'Estimates UV index at a basking spot from lamp type, distance and mesh, and gives the distance that hits a species UV target.',
    fields: [
      S('lamp', 'UVB lamp', 'T5 HO 10% (desert)', ['T8 5% (tropical)', 'T8 10% (forest)', 'T5 HO 5% (tropical)', 'T5 HO 10% (desert)', 'T5 HO 12% (arid)', 'Mercury vapour (MVB)', 'Compact coil 10%']),
      F('dist', 'Basking distance (cm)', 30),
      S('mesh', 'Screen between lamp and animal', 'Fine mesh (40% loss)', ['None (open)', 'Coarse mesh (25% loss)', 'Fine mesh (40% loss)']),
      S('zone', 'Species UV group (Ferguson zone)', 'Zone 2: partial sun (UVI 1.0-2.6)', ['Zone 1: crepuscular (UVI 0.5-1.0)', 'Zone 2: partial sun (UVI 1.0-2.6)', 'Zone 3: sun basker (UVI 2.6-4.5)', 'Zone 4: desert basker (UVI 4.5-7.0)']),
      F('hours', 'UVB hours per day', 12)
    ],
    run(v) {
      const dist = clamp(num(v.dist, 30), 5, 150);
      const hours = clamp(num(v.hours, 12), 1, 14);
      const lamp = sv(v.lamp, 'T5 HO 10% (desert)');
      const mesh = sv(v.mesh, 'Fine mesh (40% loss)');
      const zone = sv(v.zone, 'Zone 2: partial sun (UVI 1.0-2.6)');
      const ref = {
        'T8 5% (tropical)': 0.6, 'T8 10% (forest)': 0.9,
        'T5 HO 5% (tropical)': 1.6, 'T5 HO 10% (desert)': 3.0,
        'T5 HO 12% (arid)': 3.6, 'Mercury vapour (MVB)': 4.0, 'Compact coil 10%': 1.4
      };
      const refUvi = ref[lamp] || 2.0;
      const meshF = mesh.indexOf('Coarse') === 0 ? 0.75 : mesh.indexOf('Fine') === 0 ? 0.60 : 1.0;
      const uviAt = (d) => refUvi * Math.pow(30 / Math.max(5, d), 2) * meshF;
      const uvi = uviAt(dist);
      const target = {
        'Zone 1: crepuscular (UVI 0.5-1.0)': [0.5, 1.0],
        'Zone 2: partial sun (UVI 1.0-2.6)': [1.0, 2.6],
        'Zone 3: sun basker (UVI 2.6-4.5)': [2.6, 4.5],
        'Zone 4: desert basker (UVI 4.5-7.0)': [4.5, 7.0]
      };
      const [tLo, tHi] = target[zone] || [1.0, 2.6];
      const dFor = (t) => 30 * Math.sqrt((refUvi * meshF) / Math.max(0.0001, t));
      const nearEdge = dFor(tHi);
      const farEdge = dFor(tLo);
      const verdict = uvi < tLo ? 'too low at this distance - move lamp closer or raise output'
        : uvi > tHi ? 'too high - raise the lamp or reduce the basking window'
          : 'inside the target band';
      const d3 = 30 * Math.sqrt(Math.max(refUvi * meshF, 1e-6) / 0.5);
      const out = [];
      out.push(head('REPTILE UVB SETUP CHECK'));
      out.push(kvv('Lamp', lamp + '  (about UVI ' + nf(refUvi, 1) + ' at 30 cm bare)'));
      out.push(kvv('Screen loss', mesh + '  -> ' + nf(meshF * 100, 0) + '% of output reaching the animal'));
      out.push(kvv('Basking distance', nf(dist, 0) + ' cm'));
      out.push('');
      out.push(sub('Estimated UV index at the basking spot'));
      out.push(kvv('UVI', nf(uvi, 2) + '   ' + bar(clamp(uvi / 7, 0, 1))));
      out.push(kvv('Target for ' + zone, nf(tLo, 1) + ' - ' + nf(tHi, 1)));
      out.push(kvv('Verdict', verdict));
      out.push('');
      out.push(sub('Distance that hits the target'));
      out.push(kvv('For UVI ' + nf(tLo, 1) + ' (upper edge)', nf(farEdge, 0) + ' cm'));
      out.push(kvv('For UVI ' + nf(tHi, 1) + ' (lower edge)', nf(nearEdge, 0) + ' cm'));
      out.push(kvv('Usable band', nf(Math.min(nearEdge, farEdge), 0) + ' - ' + nf(Math.max(nearEdge, farEdge), 0) + ' cm from the tube'));
      out.push(kvv('Distance where UVI falls to 0.5', nf(d3, 0) + ' cm'));
      out.push('');
      out.push(sub('Daily dose'));
      out.push(kvv('UVB hours', nf(hours, 1) + ' h/day, on a timer with a dark cool night'));
      out.push(kvv('Approx daily UV dose', nf(uvi * hours, 1) + ' UVI-hours'));
      out.push(kvv('Replace tube', lamp.indexOf('T8') === 0 ? 'every 6 months' : lamp.indexOf('T5') === 0 ? 'every 12 months' : 'every 12 months or per maker'));
      out.push('');
      out.push('Distances assume a reflector hood and free air; glass and acrylic block essentially all UVB.');
      out.push('Always pair UVB with a measured basking temperature and a calcium-rich diet - light alone will not prevent metabolic bone disease.');
      return out.join('\n');
    }
  });

  /* ================= PHOTOGRAPHY ================= */

  const SENSORS = {
    'Medium format 44x33': [44, 33, 0.79],
    'Full frame (36x24)': [36, 24, 1.0],
    'APS-H (28.7x19)': [28.7, 19, 1.26],
    'APS-C Canon (22.3x14.9)': [22.3, 14.9, 1.6],
    'APS-C Nikon/Sony (23.5x15.6)': [23.5, 15.6, 1.5],
    'Micro Four Thirds (17.3x13)': [17.3, 13, 2.0],
    '1-inch (13.2x8.8)': [13.2, 8.8, 2.7],
    '1/1.7-inch compact (7.6x5.7)': [7.6, 5.7, 4.7],
    'Phone 1/2.55-inch (5.6x4.2)': [5.6, 4.2, 6.4]
  };

  add({
    id: 'crop-factor-calculator',
    name: 'Crop Factor Calculator',
    group: 'Photography Tools',
    desc: 'Converts any lens and sensor to full-frame equivalents: field of view, effective focal length and depth-of-field aperture.',
    fields: [
      S('sensor', 'Camera sensor', 'APS-C Canon (22.3x14.9)', Object.keys(SENSORS)),
      F('fl', 'Lens focal length (mm)', 50),
      F('ap', 'Aperture f-number', 1.8),
      F('dist', 'Subject distance (m)', 3)
    ],
    run(v) {
      const sensor = sv(v.sensor, 'APS-C Canon (22.3x14.9)');
      const s = SENSORS[sensor] || SENSORS['APS-C Canon (22.3x14.9)'];
      const fl = clamp(num(v.fl, 50), 1, 5000);
      const ap = clamp(num(v.ap, 1.8), 0.7, 128);
      const dist = clamp(num(v.dist, 3), 0.05, 5000);
      const cf = s[2];
      const diag = Math.sqrt(s[0] * s[0] + s[1] * s[1]);
      const diagFF = Math.sqrt(36 * 36 + 24 * 24);
      const hFov = 2 * deg(Math.atan(s[0] / (2 * fl)));
      const vFov = 2 * deg(Math.atan(s[1] / (2 * fl)));
      const dFov = 2 * deg(Math.atan(diag / (2 * fl)));
      const frameW = 2 * dist * Math.tan(rad(hFov / 2));
      const frameH = 2 * dist * Math.tan(rad(vFov / 2));
      const coc = diag / 1500;
      const hyper = fl * fl / (ap * coc) + fl;
      const out = [];
      out.push(head('CROP FACTOR / EQUIVALENCE'));
      out.push(kvv('Sensor', sensor + '  (' + nf(s[0], 1) + ' x ' + nf(s[1], 1) + ' mm)'));
      out.push(kvv('Crop factor', nf(cf, 2) + 'x  (diagonal ' + nf(diag, 1) + ' mm vs 43.3 mm)'));
      out.push('');
      out.push(sub('Your lens'));
      out.push(kvv('Focal length', nf(fl, 0) + ' mm'));
      out.push(kvv('Full-frame equivalent', nf(fl * cf, 0) + ' mm  (same field of view)'));
      out.push(kvv('Aperture', 'f/' + nf(ap, 1)));
      out.push(kvv('Equivalent aperture for DoF', 'f/' + nf(ap * cf, 1) + '  (same depth of field and total light)'));
      out.push(kvv('Light per pixel at f/' + nf(ap, 1), nf(cf * cf, 1) + 'x less than the same lens on full frame'));
      out.push('');
      out.push(sub('Field of view on this sensor'));
      out.push(kvv('Horizontal', nf(hFov, 1) + ' deg'));
      out.push(kvv('Vertical', nf(vFov, 1) + ' deg'));
      out.push(kvv('Diagonal', nf(dFov, 1) + ' deg'));
      out.push(kvv('Frame at ' + nf(dist, 2) + ' m', nf(frameW, 2) + ' m wide x ' + nf(frameH, 2) + ' m tall'));
      out.push('');
      out.push(sub('Depth of field basics'));
      out.push(kvv('Circle of confusion', nf(coc * 1000, 1) + ' micron'));
      out.push(kvv('Hyperfocal distance', nf(hyper / 1000, 2) + ' m'));
      out.push('');
      out.push(sub('What ' + nf(fl, 0) + ' mm looks like elsewhere'));
      const rows = [['Sensor', 'Crop', 'Focal length for this FoV', 'Equiv f-number']];
      Object.keys(SENSORS).forEach((k) => {
        const c = SENSORS[k][2];
        rows.push([k, nf(c, 2) + 'x', nf(fl * cf / c, 0) + ' mm', 'f/' + nf(ap * cf / c, 1)]);
      });
      out.push(table(rows, [-30, -6, -26, -14]));
      out.push('');
      out.push('Crop factor only changes framing, not perspective: shoot from the same spot and step back to match the frame, and perspective shifts.');
      out.push('For astro and low light, the full-frame advantage is ' + nf(cf * cf, 1) + 'x more light at the same f-number and field of view.');
      out.push('Equivalent f-numbers are for comparison only: a phone lens cannot physically open to f/0.5.');
      return out.join('\n');
    }
  });

  add({
    id: 'depth-of-field-dof-calculator',
    name: 'Depth of Field (DoF) Calculator',
    group: 'Photography Tools',
    desc: 'Computes hyperfocal distance, near and far focus limits and total depth of field, with an aperture comparison table.',
    fields: [
      S('sensor', 'Camera sensor', 'Full frame (36x24)', Object.keys(SENSORS)),
      F('fl', 'Focal length (mm)', 85),
      F('ap', 'Aperture f-number', 2.8),
      F('dist', 'Focus distance (m)', 3),
      F('coc', 'Circle of confusion (mm, 0 = auto)', 0)
    ],
    run(v) {
      const sensor = sv(v.sensor, 'Full frame (36x24)');
      const s = SENSORS[sensor] || SENSORS['Full frame (36x24)'];
      const fl = clamp(num(v.fl, 85), 2, 2000);
      const ap = clamp(num(v.ap, 2.8), 0.7, 128);
      const distM = clamp(num(v.dist, 3), 0.05, 10000);
      const diag = Math.sqrt(s[0] * s[0] + s[1] * s[1]);
      const autoCoc = diag / 1500;
      const cocIn = num(v.coc, 0);
      const coc = cocIn > 0 ? clamp(cocIn, 0.001, 0.5) : autoCoc;
      const d = distM * 1000;
      const H = fl * fl / (ap * coc) + fl;
      const near = H * d / (H + d - fl);
      const farD = d < H ? H * d / (H - d + fl) : Infinity;
      const total = farD === Infinity ? Infinity : farD - near;
      const mag = fl / Math.max(1, d - fl);
      const dofAt = (n) => {
        const h = fl * fl / (n * coc) + fl;
        const nr = h * d / (h + d - fl);
        const fr = d < h ? h * d / (h - d + fl) : Infinity;
        return [nr, fr, fr === Infinity ? Infinity : fr - nr, h];
      };
      const line = (n) => {
        const [nr, fr, t, h] = dofAt(n);
        return ['f/' + nf(n, 1), nf(h / 1000, 2) + ' m', nf(nr / 1000, 3) + ' m',
          fr === Infinity ? 'infinity' : nf(fr / 1000, 3) + ' m',
          t === Infinity ? 'infinite' : (t < 1000 ? nf(t / 10, 1) + ' cm' : nf(t / 1000, 1) + ' m')];
      };
      const out = [];
      out.push(head('DEPTH OF FIELD'));
      out.push(kvv('Sensor', sensor + '  ->  CoC ' + nf(coc * 1000, 1) + ' micron' + (cocIn > 0 ? ' (manual)' : ' (auto: diagonal/1500)')));
      out.push(kvv('Lens / aperture', nf(fl, 0) + ' mm at f/' + nf(ap, 1)));
      out.push(kvv('Focus distance', nf(distM, 2) + ' m'));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Hyperfocal distance', nf(H / 1000, 2) + ' m'));
      const cm = (mm) => (mm / 10 < 100 ? nf(mm / 10, 1) + ' cm' : nf(mm / 1000, 3) + ' m');
      out.push(kvv('Near limit', nf(near / 1000, 3) + ' m  (' + nf(near / 10, 1) + ' cm)'));
      out.push(kvv('Far limit', farD === Infinity ? 'infinity (beyond hyperfocal)' : nf(farD / 1000, 3) + ' m  (' + nf(farD / 10, 1) + ' cm)'));
      out.push(kvv('Total depth of field', total === Infinity ? 'infinite - everything past ' + nf(near / 1000, 2) + ' m is sharp' : cm(total) + '  (' + nf(total, 0) + ' mm)'));
      out.push(kvv('Magnification', nf(mag, 3) + 'x  (' + nf(mag * 100, 1) + '% life size)'));
      out.push(kvv('DoF as % of focus distance', total === Infinity ? 'all beyond the near limit' : pct(total / d, 1) + '  ' + bar(clamp(total / Math.max(1, d), 0, 1))));
      out.push('');
      out.push(sub('Aperture comparison (same focus distance)'));
      out.push(table([['Aperture', 'Hyperfocal', 'Near', 'Far', 'DoF']].concat([1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22].map(line)), [-8, -11, -10, -10, -12]));
      out.push('');
      out.push(sub('Practical moves'));
      out.push(kvv('To get more DoF', 'Stop down 2 stops, or focus at the hyperfocal distance for landscapes'));
      out.push(kvv('To get less DoF', 'Open up, move closer, or use a longer lens - distance and focal length dominate'));
      out.push(kvv('Focus stacking', 'Shoot frames about ' + nf(total * 0.6 / 1000, 3) + ' m apart to cover the same depth at f/' + nf(ap, 1)));
      out.push('Numbers assume a perfect lens; real lenses are softer wide open and diffraction bites past f/11 on ' + nf(s[0], 0) + ' mm-wide sensors.');
      return out.join('\n');
    }
  });

  add({
    id: 'golden-hour-blue-hour-calculator',
    name: 'Golden Hour / Blue Hour Calculator',
    group: 'Photography Tools',
    desc: 'Solves solar elevation for any date and place to give blue hour, golden hour, sunrise and sunset clock times.',
    fields: [
      X('date', 'Date (YYYY-MM-DD)', '2027-01-02'),
      F('lat', 'Latitude (deg, +N)', 25.34),
      F('lon', 'Longitude (deg, +E)', 74.65),
      F('tz', 'UTC offset (hours)', 5.5)
    ],
    run(v) {
      const raw = sv(v.date, '2027-01-02').trim();
      const m = raw.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
      const y = m ? clamp(parseInt(m[1], 10), 1900, 2200) : 2027;
      const mo = m ? clamp(parseInt(m[2], 10), 1, 12) : 1;
      const da = m ? clamp(parseInt(m[3], 10), 1, 31) : 2;
      const lat = clamp(num(v.lat, 25.34), -89.5, 89.5);
      const lon = clamp(num(v.lon, 74.65), -180, 180);
      const tz = clamp(num(v.tz, 5.5), -12, 14);
      const dayOfYear = (() => {
        const t = Date.UTC(y, mo - 1, da);
        return Math.floor((t - Date.UTC(y, 0, 1)) / 86400000) + 1;
      })();
      const sunElev = (minutesUTC) => {
        const frac = (minutesUTC / 60) / 24;
        const g = 2 * Math.PI / 365.24 * (dayOfYear - 1 + frac);
        const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
          - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
          - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
        const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
          - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
        const solarMin = minutesUTC + eot + 4 * lon;
        const ha = (solarMin / 1440) * 2 * Math.PI - Math.PI;
        const latR = rad(lat);
        const sinEl = Math.sin(latR) * Math.sin(decl) + Math.cos(latR) * Math.cos(decl) * Math.cos(ha);
        return deg(Math.asin(clamp(sinEl, -1, 1)));
      };
      const crossings = (target, dir) => {
        const times = [];
        let prev = sunElev(0) - target;
        for (let t = 1; t <= 1440; t++) {
          const curVal = sunElev(t) - target;
          if ((prev < 0 && curVal >= 0 && dir === 'up') || (prev > 0 && curVal <= 0 && dir === 'down')) {
            let a = t - 1, b = t;
            for (let i = 0; i < 22; i++) {
              const mid = (a + b) / 2;
              if ((sunElev(mid) - target) * (sunElev(a) - target) <= 0) b = mid; else a = mid;
            }
            times.push((a + b) / 2);
          }
          prev = curVal;
        }
        return times;
      };
      const fmtT = (minUTC) => {
        const localMin = minUTC + tz * 60;
        let hh = Math.floor(localMin / 60);
        let mm = Math.round(localMin - hh * 60);
        if (mm === 60) { hh += 1; mm = 0; }
        const day = Math.floor(hh / 24);
        hh = ((hh % 24) + 24) % 24;
        return pad2(hh) + ':' + pad2(mm) + (day > 0 ? ' (+1 d)' : day < 0 ? ' (-1 d)' : '');
      };
      const levels = [
        ['Astronomical dawn/dusk', -18],
        ['Nautical dawn/dusk', -12],
        ['Blue hour', -6],
        ['Golden hour', -4],
        ['Sunrise/sunset', -0.833],
        ['Golden light ends', 6]
      ];
      const out = [];
      out.push(head('SUN TIMES  ' + y + '-' + pad2(mo) + '-' + pad2(da)));
      out.push(kvv('Location', nf(Math.abs(lat), 2) + ' deg ' + (lat >= 0 ? 'N' : 'S') + ', ' + nf(Math.abs(lon), 2) + ' deg ' + (lon >= 0 ? 'E' : 'W')));
      out.push(kvv('Clock', 'UTC' + (tz >= 0 ? '+' : '-') + nf(Math.abs(tz), 1) + '  (all times local)'));
      out.push('');
      out.push(sub('Light windows'));
      const dawnBlue = crossings(-6, 'up')[0];
      const duskBlue = crossings(-6, 'down')[0];
      const ghStart = crossings(-4, 'up')[0];
      const ghEnd = crossings(6, 'up')[0];
      const pmStart = crossings(6, 'down')[0];
      const pmGhEnd = crossings(-4, 'down')[0];
      if (dawnBlue != null && ghEnd != null) {
        out.push(kvv('Blue hour (morning)', fmtT(dawnBlue) + ' - ' + fmtT(ghStart != null ? ghStart : dawnBlue)));
        out.push(kvv('Golden hour (morning)', fmtT(ghStart != null ? ghStart : dawnBlue) + ' - ' + fmtT(ghEnd) + '  (' + nf(((ghEnd - (ghStart != null ? ghStart : dawnBlue))) , 0) + ' min)'));
      }
      const sunrise = crossings(-0.833, 'up')[0];
      const sunset = crossings(-0.833, 'down')[0];
      if (sunrise != null) out.push(kvv('Sunrise', fmtT(sunrise)));
      if (sunset != null) out.push(kvv('Sunset', fmtT(sunset)));
      if (pmStart != null && pmGhEnd != null) {
        out.push(kvv('Golden hour (evening)', fmtT(pmStart) + ' - ' + fmtT(pmGhEnd) + '  (' + nf(pmGhEnd - pmStart, 0) + ' min)'));
        out.push(kvv('Blue hour (evening)', fmtT(pmGhEnd) + ' - ' + fmtT(duskBlue != null ? duskBlue : pmGhEnd)));
      }
      if (sunrise == null && sunset == null) out.push('Sun stays above or below the horizon all day at this latitude and date.');
      out.push('');
      out.push(sub('Sun angle reference'));
      const rows = [['Event', 'Sun elevation', 'Morning', 'Evening']];
      levels.forEach((l) => {
        const up = crossings(l[1], 'up')[0];
        const dn = crossings(l[1], 'down')[0];
        rows.push([l[0], nf(l[1], 1) + ' deg', up != null ? fmtT(up) : '-', dn != null ? fmtT(dn) : '-']);
      });
      out.push(table(rows, [-24, -15, -12, -12]));
      out.push('');
      const noon = crossings(6, 'up').length && crossings(6, 'down').length ? (crossings(6, 'down')[0] + crossings(6, 'up')[0]) / 2 : 720;
      out.push(kvv('Solar noon', fmtT(noon)));
      out.push(kvv('Elevation at noon', nf(sunElev(noon), 1) + ' deg'));
      out.push('');
      out.push('Golden hour = sun between 4 deg below and 6 deg above the horizon: warm, low-contrast light.');
      out.push('Blue hour = sun 4-6 deg below the horizon: even, blue-cast light for cityscapes and long exposures.');
      out.push('Times are geometric for a level horizon; hills, buildings and altitude shift them by several minutes.');
      return out.join('\n');
    }
  });

  add({
    id: 'megapixel-to-print-size-calculator',
    name: 'Megapixel to Print Size Calculator',
    group: 'Photography Tools',
    desc: 'Turns pixel dimensions into megapixels and the largest sharp print at any DPI, including viewing-distance limits.',
    fields: [
      F('w', 'Pixel width', 6000),
      F('h', 'Pixel height', 4000),
      F('dpi', 'Target print resolution (DPI)', 300),
      F('view', 'Viewing distance (cm)', 40),
      F('bleed', 'Border per side (cm)', 0)
    ],
    run(v) {
      const w = clamp(Math.round(num(v.w, 6000)), 16, 200000);
      const h = clamp(Math.round(num(v.h, 4000)), 16, 200000);
      const dpi = clamp(num(v.dpi, 300), 20, 2400);
      const view = clamp(num(v.view, 40), 5, 1000);
      const border = clamp(num(v.bleed, 0), 0, 10);
      const mp = w * h / 1e6;
      const aspect = w / h;
      const ratioName = (() => {
        const common = [[1, 1, '1:1 square'], [4, 3, '4:3'], [3, 2, '3:2'], [16, 9, '16:9'], [5, 4, '5:4'], [7, 5, '7:5'], [2, 1, '2:1 panorama'], [3, 1, '3:1 panorama']];
        let best = 'custom', bestErr = 1;
        common.forEach((c) => {
          const t = c[0] / c[1];
          const e = Math.abs(t - aspect) / t;
          if (e < bestErr) { bestErr = e; best = c[2]; }
        });
        return bestErr < 0.02 ? best : best + ' (nearest fit)';
      })();
      const inW = w / dpi, inH = h / dpi;
      const cmW = inW * 2.54, cmH = inH * 2.54;
      const ppiNeeded = 3438 / (view / 2.54);
      const maxByViewW = w / ppiNeeded * 2.54;
      const maxByViewH = h / ppiNeeded * 2.54;
      const rows = [['DPI', 'Print size (in)', 'Print size (cm)', 'Quality']];
      [600, 300, 240, 200, 150, 100, 72].forEach((d) => {
        const q = d >= 300 ? 'gallery / close look' : d >= 200 ? 'excellent' : d >= 150 ? 'good at arm length' : d >= 100 ? 'fine from 1 m' : 'billboard distance';
        rows.push([String(d), nf(w / d, 1) + ' x ' + nf(h / d, 1), nf(w / d * 2.54, 1) + ' x ' + nf(h / d * 2.54, 1), q]);
      });
      const out = [];
      out.push(head('PIXELS TO PRINT'));
      out.push(kvv('Image', grp(w, 0) + ' x ' + grp(h, 0) + ' px  =  ' + nf(mp, 2) + ' MP'));
      out.push(kvv('Aspect ratio', nf(aspect, 3) + ':1  (' + ratioName + ')'));
      out.push(kvv('Target resolution', nf(dpi, 0) + ' DPI'));
      out.push('');
      out.push(sub('Print at ' + nf(dpi, 0) + ' DPI'));
      out.push(kvv('Image area', nf(inW, 2) + ' x ' + nf(inH, 2) + ' in  (' + nf(cmW, 1) + ' x ' + nf(cmH, 1) + ' cm)'));
      out.push(kvv('With ' + nf(border, 1) + ' cm border', nf(cmW + 2 * border, 1) + ' x ' + nf(cmH + 2 * border, 1) + ' cm finished'));
      out.push(kvv('Nearest ISO paper', (cmW > 50 || cmH > 50) ? 'poster / custom' : cmW > 33 ? 'A3 (29.7 x 42 cm)' : cmW > 24 ? 'A4 (21 x 29.7 cm)' : cmW > 16 ? 'A5 (14.8 x 21 cm)' : 'A6 or smaller'));
      out.push('');
      out.push(sub('All common print resolutions'));
      out.push(table(rows, [-6, -17, -19, -26]));
      out.push('');
      out.push(sub('Viewing-distance limit'));
      out.push(kvv('Pixels per inch needed at ' + nf(view, 0) + ' cm', nf(ppiNeeded, 0) + ' PPI (1 arc-minute acuity)'));
      out.push(kvv('Largest print that still looks sharp', nf(maxByViewW, 1) + ' x ' + nf(maxByViewH, 1) + ' cm'));
      out.push(kvv('At that size, effective resolution', nf(ppiNeeded, 0) + ' PPI  ' + bar(clamp(ppiNeeded / 300, 0, 1))));
      out.push('');
      out.push(sub('Megapixels needed for a given size'));
      const common = [[10, 15], [20, 25], [30, 40], [40, 60], [50, 70], [70, 100]];
      out.push(table([['Print (cm)', 'At 300 DPI', 'At 200 DPI']].concat(common.map(([a, b]) => {
        const mp300 = (a / 2.54 * 300) * (b / 2.54 * 300) / 1e6;
        const mp200 = (a / 2.54 * 200) * (b / 2.54 * 200) / 1e6;
        return [a + ' x ' + b, nf(mp300, 1) + ' MP', nf(mp200, 1) + ' MP'];
      })), [-12, -14, -14]));
      out.push('');
      out.push('Upsampling adds no detail: for a close-viewed gallery print, treat 240 DPI as the realistic floor.');
      out.push('Leave 3-5 mm of bleed if the lab trims, and keep the subject 5% inside the frame.');
      return out.join('\n');
    }
  });

  add({
    id: 'photo-file-size-estimator',
    name: 'Photo File Size Estimator',
    group: 'Photography Tools',
    desc: 'Estimates photo file size from pixel count, bit depth and format, with card and backup capacity.',
    fields: [
      F('w', 'Pixel width', 6000),
      F('h', 'Pixel height', 4000),
      S('fmt', 'Format', 'JPEG, high quality (q92)', ['JPEG, high quality (q92)', 'JPEG, standard (q80)', 'HEIC / HEIF (q80)', 'PNG (24-bit)', 'TIFF (16-bit, uncompressed)', 'RAW, 14-bit lossless', 'RAW (12-bit, uncompressed)']),
      F('detail', 'Scene detail (1 = flat, 10 = very busy)', 6),
      F('card', 'Card / drive capacity (GB)', 64)
    ],
    run(v) {
      const w = clamp(Math.round(num(v.w, 6000)), 16, 200000);
      const h = clamp(Math.round(num(v.h, 4000)), 16, 200000);
      const fmt = sv(v.fmt, 'JPEG, high quality (q92)');
      const detail = clamp(num(v.detail, 6), 1, 10);
      const cardGB = clamp(num(v.card, 64), 0.1, 100000);
      const px = w * h;
      const mp = px / 1e6;
      const spec = {
        'JPEG, high quality (q92)': [24, 0.10],
        'JPEG, standard (q80)': [24, 0.055],
        'HEIC / HEIF (q80)': [24, 0.045],
        'PNG (24-bit)': [24, 0.62],
        'TIFF (16-bit, uncompressed)': [48, 1.0],
        'RAW, 14-bit lossless': [14, 0.52],
        'RAW (12-bit, uncompressed)': [12, 0.72]
      };
      const [bpp, ratio] = spec[fmt] || spec['JPEG, high quality (q92)'];
      const detailFactor = 0.65 + detail / 10 * 0.7;
      const rawBytes = px * bpp / 8;
      let bytes;
      if (fmt.indexOf('JPEG') === 0 || fmt.indexOf('HEIC') === 0) {
        bytes = rawBytes * ratio * detailFactor;
      } else if (fmt.indexOf('PNG') === 0) {
        bytes = rawBytes * ratio * detailFactor;
      } else if (fmt.indexOf('RAW,') === 0 || fmt.indexOf('RAW (14') === 0) {
        bytes = rawBytes * ratio * (0.9 + detail / 50);
      } else {
        bytes = rawBytes * ratio;
      }
      const mb = bytes / (1024 * 1024);
      const mbUncompressed = rawBytes / (1024 * 1024);
      const photos = Math.floor(cardGB * 1024 / Math.max(0.01, mb));
      const perGB = 1024 / Math.max(0.01, mb);
      const cardRows = [['Capacity', 'Photos (this format)']];
      [16, 32, 64, 128, 256, 512, 1024].forEach((c) => cardRows.push([c >= 1024 ? (c / 1024) + ' TB' : c + ' GB', grp(Math.floor(c * 1024 / Math.max(0.01, mb)), 0)]));
      const out = [];
      out.push(head('PHOTO FILE SIZE ESTIMATE'));
      out.push(kvv('Pixels', grp(w, 0) + ' x ' + grp(h, 0) + '  (' + nf(mp, 1) + ' MP)'));
      out.push(kvv('Format', fmt));
      out.push(kvv('Bits per pixel', nf(bpp, 0) + '-bit  (' + (bpp >= 24 ? 'colour' : 'raw sensor') + ' data)'));
      out.push(kvv('Scene detail', nf(detail, 0) + '/10  ' + bar(detail / 10)));
      out.push('');
      out.push(sub('Estimated size'));
      out.push(kvv('Uncompressed', nf(mbUncompressed, 1) + ' MB'));
      out.push(kvv('As stored', nf(mb, 2) + ' MB  (' + nf(mbUncompressed / Math.max(0.01, mb), 2) + 'x smaller)'));
      out.push(kvv('Per 100 photos', nf(mb * 100 / 1024, 2) + ' GB'));
      out.push(kvv('Per 1000 photos', nf(mb * 1000 / 1024, 1) + ' GB'));
      out.push('');
      out.push(sub('Capacity on ' + nf(cardGB, 1) + ' GB'));
      out.push(kvv('Photos that fit', grp(photos, 0)));
      out.push(kvv('Photos per GB', grp(perGB, 0)));
      out.push(kvv('Shooting days at 300 frames', nf(photos / 300, 1)));
      out.push('');
      out.push(sub('Cards to buy'));
      out.push(table(cardRows, [-10, -20]));
      out.push('');
      out.push(sub('Format comparison for this camera'));
      const cmp = [['Format', 'MB per photo', 'Photos per 64 GB']];
      Object.keys(spec).forEach((k) => {
        const [b2, r2] = spec[k];
        const raw2 = px * b2 / 8;
        let sz;
        if (k.indexOf('JPEG') === 0 || k.indexOf('HEIC') === 0) sz = raw2 * r2 * detailFactor;
        else if (k.indexOf('PNG') === 0) sz = raw2 * r2 * detailFactor;
        else if (k.indexOf('RAW,') === 0 || k.indexOf('RAW (14') === 0) sz = raw2 * r2 * (0.9 + detail / 50);
        else sz = raw2 * r2;
        const mb2 = sz / (1024 * 1024);
        cmp.push([k, nf(mb2, 1), grp(Math.floor(64 * 1024 / Math.max(0.01, mb2)), 0)]);
      });
      out.push(table(cmp, [-32, -13, -16]));
      out.push('');
      out.push('Estimates use typical encoder efficiency; camera noise, ISO and sharpening can move JPEG size by 30%.');
      out.push('Always shoot RAW+JPEG at roughly ' + nf(mb * 1.15 + 2, 0) + ' MB per frame and keep a second copy off-card.');
      return out.join('\n');
    }
  });

  add({
    id: 'time-lapse-calculator',
    name: 'Time Lapse Calculator',
    group: 'Photography Tools',
    desc: 'Plans interval, shooting time, final clip length and storage for a time-lapse sequence.',
    fields: [
      F('clip', 'Target clip length (seconds)', 20),
      F('fps', 'Playback frame rate', 30),
      F('interval', 'Shooting interval (seconds)', 6),
      F('hours', 'Available shooting time (hours)', 4),
      F('mb', 'File size per frame (MB)', 24),
      F('card', 'Card capacity (GB)', 128)
    ],
    run(v) {
      const clip = clamp(num(v.clip, 20), 1, 7200);
      const fps = clamp(Math.round(num(v.fps, 30)), 1, 120);
      const interval = clamp(num(v.interval, 6), 0.1, 3600);
      const hours = clamp(num(v.hours, 4), 0.05, 720);
      const mb = clamp(num(v.mb, 24), 0.1, 500);
      const card = clamp(num(v.card, 128), 0.1, 4096);
      const framesNeeded = Math.ceil(clip * fps);
      const shootSec = framesNeeded * interval;
      const shootHours = shootSec / 3600;
      const achievableFrames = Math.floor(hours * 3600 / interval) + 1;
      const achievableClip = achievableFrames / fps;
      const storageGB = framesNeeded * mb / 1024;
      const framesFit = Math.floor(card * 1024 / mb);
      const realtime = shootSec / Math.max(0.001, clip);
      const speedUp = clip > 0 ? shootSec / clip : 0;
      const shortfall = shootHours > hours ? shootHours - hours : 0;
      const intervalForWindow = hours * 3600 / Math.max(1, framesNeeded);
      const out = [];
      out.push(head('TIME-LAPSE PLAN'));
      out.push(kvv('Target', nf(clip, 1) + ' s clip at ' + fps + ' fps'));
      out.push(kvv('Frames needed', grp(framesNeeded, 0)));
      out.push('');
      out.push(sub('Shooting schedule'));
      out.push(kvv('Interval', nf(interval, 2) + ' s'));
      out.push(kvv('Shooting time required', nf(shootHours, 2) + ' h  (' + nf(shootSec / 60, 0) + ' min)'));
      out.push(kvv('Speed-up factor', nf(speedUp, 0) + 'x real time'));
      out.push(kvv('Your window', nf(hours, 2) + ' h'));
      out.push(kvv('Fits the window?', shootHours <= hours ? 'yes, with ' + nf(hours - shootHours, 2) + ' h spare' : 'no, short by ' + nf(shortfall, 2) + ' h'));
      if (shootHours > hours) out.push(kvv('Longest interval that fits', nf(intervalForWindow, 1) + ' s  ->  clip of ' + nf(achievableClip, 1) + ' s'));
      out.push('');
      out.push(sub('What the window gives you'));
      out.push(kvv('Frames in ' + nf(hours, 1) + ' h', grp(achievableFrames, 0)));
      out.push(kvv('Finished clip', nf(achievableClip, 1) + ' s  (' + nf(achievableClip / 60, 2) + ' min)'));
      out.push('');
      out.push(sub('Storage'));
      out.push(kvv('For the target clip', nf(storageGB, 2) + ' GB'));
      out.push(kvv('Frames that fit on ' + nf(card, 0) + ' GB', grp(framesFit, 0)));
      out.push(kvv('Card headroom', framesFit >= framesNeeded ? pct(clamp(1 - framesNeeded / Math.max(1, framesFit), 0, 1), 0) + ' spare  ' + bar(1 - framesNeeded / Math.max(1, framesFit)) : 'not enough - ' + nf(storageGB - card, 2) + ' GB short'));
      out.push('');
      out.push(sub('Ready-to-run recipes'));
      const recipes = [
        ['Clouds / fast weather', 2, 24, 15],
        ['Sunrise to blue hour', 8, 24, 20],
        ['People and traffic', 1, 30, 8],
        ['Plants growing', 300, 24, 60],
        ['Star trails', 20, 30, 180]
      ];
      out.push(table([['Subject', 'Interval', 'Frames/min', '1 h gives']].concat(recipes.map((r) => {
        const fpm = 60 / r[1];
        return [r[0], nf(r[1], 0) + ' s', nf(fpm, 1), nf(fpm * 60 / r[3], 1) + ' s clip'];
      })), [-24, -10, -11, -12]));
      out.push('');
      out.push('Shoot manual exposure, manual white balance and manual focus; lock a lens hood and disable stabilisation.');
      out.push('Leave headroom: ' + Math.ceil(framesNeeded * 0.05) + ' extra frames covers flicker trimming and a dropped shot.');
      return out.join('\n');
    }
  });

  /* ================= PHYSICS ================= */

  add({
    id: 'angular-velocity-calculator',
    name: 'Angular Velocity Calculator',
    group: 'Physics Calculators',
    desc: 'Converts rotation angle and time into angular velocity, rpm, tangential speed and centripetal acceleration.',
    fields: [
      F('ang', 'Angle turned (degrees)', 720),
      F('t', 'Time taken (seconds)', 2),
      F('r', 'Radius (metres)', 0.3),
      F('m', 'Mass at the radius (kg)', 0.5)
    ],
    run(v) {
      const ang = num(v.ang, 720);
      const t = Math.max(0.0001, num(v.t, 2));
      const r = clamp(num(v.r, 0.3), 0.0001, 1e6);
      const m = clamp(num(v.m, 0.5), 0, 1e6);
      const theta = rad(ang);
      const omega = theta / t;
      const revs = ang / 360;
      const freq = safeDiv(revs, t, 0);
      const rpm = freq * 60;
      const vTan = omega * r;
      const aC = omega * omega * r;
      const force = m * aC;
      const period = freq !== 0 ? 1 / Math.abs(freq) : 0;
      const revsPerHour = rpm * 60;
      const out = [];
      out.push(head('ANGULAR MOTION'));
      out.push(kvv('Angle turned', nf(ang, 0) + ' deg  (' + nf(revs, 3) + ' rev, ' + nf(theta, 3) + ' rad)'));
      out.push(kvv('Time', nf(t, 3) + ' s'));
      out.push('');
      out.push(sub('Angular velocity'));
      out.push(kvv('omega', nf(omega, 4) + ' rad/s'));
      out.push(kvv('In degrees', nf(deg(omega), 2) + ' deg/s'));
      out.push(kvv('Revolutions', nf(freq, 4) + ' rev/s  =  ' + nf(rpm, 1) + ' rpm'));
      out.push(kvv('Revolutions per hour', grp(revsPerHour, 0)));
      out.push(kvv('Period of one turn', nf(period, 4) + ' s'));
      out.push('');
      out.push(sub('At radius ' + nf(r, 3) + ' m'));
      out.push(kvv('Tangential speed', nf(vTan, 4) + ' m/s  (' + nf(vTan * 3.6, 2) + ' km/h)'));
      out.push(kvv('Centripetal acceleration', nf(aC, 3) + ' m/s^2  (' + nf(aC / G0, 2) + ' g)'));
      out.push(kvv('Centripetal force needed', nf(force, 3) + ' N on ' + nf(m, 3) + ' kg'));
      out.push(kvv('Distance travelled', nf(theta * r, 3) + ' m'));
      out.push('');
      out.push(sub('Same rotation, other radii'));
      out.push(table([['Radius', 'Speed', 'Acceleration']].concat([0.05, 0.1, 0.3, 0.5, 1, 2, 5].map((rr) => [
        nf(rr, 2) + ' m', nf(omega * rr, 3) + ' m/s', nf(omega * omega * rr, 2) + ' m/s^2'
      ])), [-9, -12, -14]));
      out.push('');
      out.push('omega = d(theta)/dt, v = omega x r and a = omega^2 r; all three follow directly from your angle and time.');
      out.push('Keep units consistent: degrees must be converted to radians before multiplying by radius.');
      return out.join('\n');
    }
  });

  add({
    id: 'bernoulli-equation-calculator',
    name: 'Bernoulli Equation Calculator',
    group: 'Physics Calculators',
    desc: 'Solves the incompressible Bernoulli relation for the downstream pressure and shows every energy term.',
    fields: [
      F('p1', 'Pressure at point 1 (kPa)', 200),
      F('v1', 'Velocity at point 1 (m/s)', 1),
      F('h1', 'Height at point 1 (m)', 0),
      F('v2', 'Velocity at point 2 (m/s)', 4),
      F('h2', 'Height at point 2 (m)', 0),
      F('rho', 'Fluid density (kg/m^3)', 998)
    ],
    run(v) {
      const p1 = num(v.p1, 200) * 1000;
      const v1 = Math.abs(num(v.v1, 1));
      const h1 = num(v.h1, 0);
      const v2 = Math.abs(num(v.v2, 4));
      const h2 = num(v.h2, 0);
      const rho = clamp(num(v.rho, 998), 0.01, 25000);
      const p2 = p1 + 0.5 * rho * (v1 * v1 - v2 * v2) + rho * G0 * (h1 - h2);
      const dyn1 = 0.5 * rho * v1 * v1;
      const dyn2 = 0.5 * rho * v2 * v2;
      const stat1 = p1;
      const stat2 = p2;
      const elev1 = rho * G0 * h1;
      const elev2 = rho * G0 * h2;
      const total = stat1 + dyn1 + elev1;
      const head1 = stat1 / (rho * G0);
      const head2 = stat2 / (rho * G0);
      const stag = stat1 + dyn1;
      const delta = p2 - p1;
      const out = [];
      out.push(head('BERNOULLI (INCOMPRESSIBLE)'));
      out.push(kvv('Fluid density', nf(rho, 1) + ' kg/m^3'));
      out.push(kvv('Total pressure (constant)', grp(total, 0) + ' Pa  =  ' + nf(total / 1000, 2) + ' kPa'));
      out.push('');
      out.push(sub('Energy per unit volume'));
      out.push(table([
        ['Term', 'Point 1', 'Point 2', 'Change'],
        ['Static pressure', nf(stat1, 0) + ' Pa', nf(stat2, 0) + ' Pa', nf(stat2 - stat1, 0) + ' Pa'],
        ['Dynamic (1/2 rho v^2)', nf(dyn1, 0) + ' Pa', nf(dyn2, 0) + ' Pa', nf(dyn2 - dyn1, 0) + ' Pa'],
        ['Elevation (rho g h)', nf(elev1, 0) + ' Pa', nf(elev2, 0) + ' Pa', nf(elev2 - elev1, 0) + ' Pa'],
        ['Total', nf(total, 0) + ' Pa', nf(stat2 + dyn2 + elev2, 0) + ' Pa', '0 Pa']
      ], [-22, -16, -16, -14]));
      out.push('');
      out.push(sub('Answer'));
      out.push(kvv('Static pressure at point 2', nf(p2 / 1000, 3) + ' kPa'));
      out.push(kvv('Change from point 1', (delta >= 0 ? '+' : '') + nf(delta / 1000, 3) + ' kPa'));
      out.push(kvv('Pressure head at point 2', nf(head2, 3) + ' m of fluid'));
      out.push(kvv('Stagnation pressure at 1', nf(stag / 1000, 3) + ' kPa'));
      out.push(kvv('Velocity head difference', nf((dyn1 - dyn2) / (rho * G0), 3) + ' m'));
      out.push('');
      out.push(sub('Velocity change effect'));
      out.push(kvv('Speed ratio v2/v1', v1 > 0 ? nf(v2 / v1, 3) + 'x' : 'infinite (v1 = 0)'));
      out.push(kvv('Dynamic pressure gain', nf(dyn2, 0) + ' Pa'));
      out.push(kvv('Pressure drop from speeding up', nf(-(dyn2 - dyn1), 0) + ' Pa'));
      out.push(kvv('Rise from climbing ' + nf(h2 - h1, 2) + ' m', nf(-rho * G0 * (h2 - h1), 0) + ' Pa'));
      out.push('');
      out.push('Assumptions: steady, incompressible, frictionless flow along a streamline. Real pipes lose pressure to friction.');
      if (p2 < 0) out.push('Warning: the result is below absolute zero, so the fluid would cavitate - the model breaks down here.');
      if (rho < 2) out.push('With gas densities the incompressible form is only valid below about Mach 0.3.');
      return out.join('\n');
    }
  });

  add({
    id: 'boiling-point-calculator',
    name: 'Boiling Point Calculator',
    group: 'Physics Calculators',
    desc: 'Uses Antoine constants to give the boiling temperature of water, ethanol and other liquids at any pressure or altitude.',
    fields: [
      S('sub', 'Liquid', 'Water', ['Water', 'Ethanol', 'Methanol', 'Acetone', 'Benzene', 'Isopropyl alcohol']),
      F('p', 'Pressure (kPa)', 101.325),
      F('alt', 'Altitude (m, 0 = use pressure)', 0)
    ],
    run(v) {
      const liquid = sv(v.sub, 'Water');
      const alt = clamp(num(v.alt, 0), -500, 9000);
      const pIn = clamp(num(v.p, 101.325), 0.1, 25000);
      const pKpa = alt !== 0 ? 101.325 * Math.pow(1 - 2.25577e-5 * alt, 5.25588) : pIn;
      const data = {
        'Water': [8.07131, 1730.63, 233.426, 100],
        'Ethanol': [8.20417, 1642.89, 230.3, 78.37],
        'Methanol': [8.08097, 1582.27, 239.726, 64.7],
        'Acetone': [7.11714, 1210.595, 229.664, 56.05],
        'Benzene': [6.90565, 1211.033, 220.79, 80.1],
        'Isopropyl alcohol': [8.1182, 1580.92, 219.61, 82.6]
      };
      const [A, B, C, bpSea] = data[liquid] || data.Water;
      const mmHg = pKpa * 7.50062;
      const bp = B / (A - Math.log10(Math.max(0.001, mmHg))) - C;
      const bpSeaCalc = B / (A - Math.log10(760)) - C;
      const toF = (c) => c * 9 / 5 + 32;
      const enthalpy = { 'Water': 2257, 'Ethanol': 841, 'Methanol': 1100, 'Acetone': 518, 'Benzene': 394, 'Isopropyl alcohol': 664 };
      const hv = enthalpy[liquid] || 1000;
      const rows = [['Pressure', 'mmHg', 'Boiling pt C', 'Boiling pt F']];
      [1, 5, 10, 20, 50, 101.325, 200, 500, 1000].forEach((pp) => {
        const t = B / (A - Math.log10(Math.max(0.001, pp * 7.50062))) - C;
        rows.push([nf(pp, 2), nf(pp * 7.50062, 1), nf(t, 2), nf(toF(t), 1)]);
      });
      const out = [];
      out.push(head('BOILING POINT'));
      out.push(kvv('Liquid', liquid + '  (Antoine: A ' + nf(A, 2) + ', B ' + nf(B, 1) + ', C ' + nf(C, 1) + ')'));
      out.push(kvv('Pressure used', nf(pKpa, 3) + ' kPa  =  ' + nf(mmHg, 1) + ' mmHg  =  ' + nf(pKpa / 101.325, 3) + ' atm'));
      if (alt !== 0) out.push(kvv('From altitude', nf(alt, 0) + ' m (standard atmosphere)'));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Boiling point', nf(bp, 2) + ' deg C  =  ' + nf(toF(bp), 1) + ' deg F  =  ' + nf(bp + 273.15, 2) + ' K'));
      out.push(kvv('At sea level it boils at', nf(bpSeaCalc, 2) + ' deg C'));
      out.push(kvv('Change from sea level', (bp - bpSeaCalc >= 0 ? '+' : '') + nf(bp - bpSeaCalc, 2) + ' deg C'));
      out.push(kvv('Latent heat to boil it', nf(hv, 0) + ' kJ/kg'));
      out.push('');
      out.push(sub('Boiling across pressures'));
      out.push(table(rows, [-12, -10, -14, -14]));
      out.push('');
      out.push(sub('If this is water and you are cooking'));
      const drop = bpSeaCalc - bp;
      out.push(kvv('Altitude effect', nf(drop, 1) + ' deg C below the sea-level boil'));
      out.push(kvv('Extra time for pasta/rice', drop <= 0.5 ? 'none worth worrying about' : nf(drop * 3, 0) + '% longer at a rough estimate'));
      out.push(kvv('Pressure-cooker option', 'At 100 kPa gauge (2 atm) water boils near ' + nf(B / (A - Math.log10(760 * 2)) - C, 0) + ' deg C'));
      if (bp <= 0) out.push('Below 0 deg C the liquid would boil below its freezing point - check the pressure input.');
      out.push('');
      out.push('Antoine fits are accurate to about 1 deg C near atmospheric pressure and drift at the extremes.');
      return out.join('\n');
    }
  });

  add({
    id: 'buoyancy-calculator',
    name: 'Buoyancy Calculator',
    group: 'Physics Calculators',
    desc: 'Gives buoyant force, net force and the floating draught of an object in water, seawater, oil, air or mercury.',
    fields: [
      S('fluid', 'Fluid', 'Fresh water', ['Fresh water', 'Sea water', 'Ice-water', 'Ethanol', 'Vegetable oil', 'Glycerin', 'Mercury', 'Air']),
      F('vol', 'Object volume (litres)', 10),
      F('mass', 'Object mass (kg)', 6),
      F('depth', 'Immersion depth available (m)', 2)
    ],
    run(v) {
      const fluid = sv(v.fluid, 'Fresh water');
      const rhoMap = { 'Fresh water': 997, 'Sea water': 1025, 'Ice-water': 999.8, 'Ethanol': 789, 'Vegetable oil': 920, 'Glycerin': 1261, 'Mercury': 13546, 'Air': 1.225 };
      const rho = rhoMap[fluid] || 997;
      const volL = clamp(num(v.vol, 10), 0.0001, 1e6);
      const mass = clamp(num(v.mass, 6), 0, 1e7);
      const depth = clamp(num(v.depth, 2), 0.01, 11000);
      const V = volL / 1000;
      const objDensity = mass / V;
      const maxBuoy = rho * G0 * V;
      const weight = mass * G0;
      const net = maxBuoy - weight;
      const floats = net > 0;
      const submergedFrac = floats ? clamp(objDensity / rho, 0, 1) : 1;
      const displacedVol = V * submergedFrac;
      const displacedMass = displacedVol * rho;
      const pressure = rho * G0 * depth;
      const apparentWeight = floats ? 0 : weight - maxBuoy;
      const out = [];
      out.push(head('BUOYANCY'));
      out.push(kvv('Fluid', fluid + ' at ' + nf(rho, 1) + ' kg/m^3'));
      out.push(kvv('Object', nf(volL, 3) + ' L  (' + nf(V, 4) + ' m^3), ' + nf(mass, 3) + ' kg'));
      out.push(kvv('Object density', nf(objDensity, 1) + ' kg/m^3  (specific gravity ' + nf(objDensity / 1000, 3) + ')'));
      out.push('');
      out.push(sub('Forces'));
      out.push(kvv('Weight', nf(weight, 2) + ' N'));
      out.push(kvv('Maximum buoyant force', nf(maxBuoy, 2) + ' N  (fully submerged)'));
      out.push(kvv('Net force when submerged', (net >= 0 ? 'up ' : 'down ') + nf(Math.abs(net), 2) + ' N'));
      out.push(kvv('Verdict', floats ? 'floats' : 'sinks'));
      out.push(kvv('Submerged fraction', nf(submergedFrac * 100, 1) + '%  ' + bar(submergedFrac)));
      out.push(kvv('Waterline above keel', nf(submergedFrac * 100, 1) + '% of object height'));
      out.push('');
      out.push(sub('Displacement'));
      out.push(kvv('Fluid displaced when floating', nf(displacedVol * 1000, 2) + ' L  (' + nf(displacedMass, 2) + ' kg)'));
      out.push(kvv('Extra mass to sink it fully', floats ? nf((maxBuoy - weight) / G0, 2) + ' kg' : 'already sinks'));
      out.push(kvv('Apparent weight in fluid', nf(apparentWeight, 2) + ' N'));
      out.push(kvv('Hydrostatic pressure at ' + nf(depth, 1) + ' m', nf(pressure / 1000, 1) + ' kPa  (' + nf(pressure / 100000, 2) + ' bar)'));
      out.push('');
      out.push(sub('Same object in other fluids'));
      out.push(table([['Fluid', 'Density', 'Buoyant force', 'Submerged']].concat(Object.keys(rhoMap).map((k) => {
        const r2 = rhoMap[k];
        const b2 = r2 * G0 * V;
        const sf = b2 >= weight ? objDensity / r2 : 1;
        return [k, nf(r2, r2 < 10 ? 2 : 0), nf(b2, 1) + ' N', b2 >= weight ? nf(sf * 100, 0) + '%' : 'sinks'];
      })), [-16, -9, -14, -10]));
      out.push('');
      out.push('Archimedes: buoyant force equals the weight of displaced fluid, so a 1 L object gains about 9.8 N for every 1000 kg/m^3 of fluid.');
      out.push('Wood and boats float because their average density sits below the fluid density, not because of the material surface.');
      return out.join('\n');
    }
  });

  add({
    id: 'centripetal-force-calculator',
    name: 'Centripetal Force Calculator',
    group: 'Physics Calculators',
    desc: 'Finds the inward force, acceleration and rpm needed to hold a mass on a circular path at a given speed and radius.',
    fields: [
      F('m', 'Mass (kg)', 1200),
      F('v', 'Speed (m/s)', 15),
      F('r', 'Radius of turn (m)', 40),
      F('fr', 'Available friction coefficient', 0.7)
    ],
    run(v) {
      const m = clamp(num(v.m, 1200), 0.0001, 1e7);
      const vv = Math.abs(num(v.v, 15));
      const r = clamp(num(v.r, 40), 0.01, 1e7);
      const mu = clamp(num(v.fr, 0.7), 0, 3);
      const a = vv * vv / r;
      const F = m * a;
      const omega = vv / r;
      const rpm = omega * 60 / (2 * Math.PI);
      const period = 2 * Math.PI * r / Math.max(0.0001, vv);
      const maxF = mu * m * G0;
      const maxV = Math.sqrt(mu * G0 * r);
      const gLoad = a / G0;
      const speedKmh = vv * 3.6;
      const out = [];
      out.push(head('CENTRIPETAL FORCE'));
      out.push(kvv('Mass', nf(m, 2) + ' kg'));
      out.push(kvv('Speed', nf(vv, 2) + ' m/s  (' + nf(speedKmh, 1) + ' km/h)'));
      out.push(kvv('Radius', nf(r, 2) + ' m'));
      out.push('');
      out.push(sub('Required inward force'));
      out.push(kvv('Centripetal acceleration', nf(a, 3) + ' m/s^2  (' + nf(gLoad, 2) + ' g)'));
      out.push(kvv('Centripetal force', nf(F, 1) + ' N  (' + nf(F / 1000, 2) + ' kN)'));
      out.push(kvv('Angular speed', nf(omega, 3) + ' rad/s  =  ' + nf(rpm, 2) + ' rpm'));
      out.push(kvv('Lap time', nf(period, 2) + ' s'));
      out.push(kvv('One full turn distance', nf(2 * Math.PI * r, 1) + ' m'));
      out.push('');
      out.push(sub('Can friction supply it?'));
      out.push(kvv('Friction available', nf(maxF, 1) + ' N  (mu = ' + nf(mu, 2) + ')'));
      out.push(kvv('Margin', nf(maxF - F, 1) + ' N  ' + (F <= maxF ? '- holds the line' : '- slides out')));
      out.push(kvv('Max speed on this radius', nf(maxV, 2) + ' m/s  (' + nf(maxV * 3.6, 1) + ' km/h)'));
      out.push(kvv('Min radius at this speed', nf(vv * vv / Math.max(0.0001, mu * G0), 1) + ' m'));
      out.push('');
      out.push(sub('Speed ladder on this radius'));
      out.push(table([['Speed', 'km/h', 'Force', 'g load', 'Holds?']].concat([5, 10, 15, 20, 25, 30, 40].map((sp) => {
        const f2 = m * sp * sp / r;
        return [nf(sp, 0) + ' m/s', nf(sp * 3.6, 0), nf(f2, 0) + ' N', nf(sp * sp / r / G0, 2), f2 <= maxF ? 'yes' : 'no'];
      })), [-9, -7, -11, -8, -7]));
      out.push('');
      out.push('The force always points at the centre of the circle and does no work - it only changes direction, never speed.');
      if (gLoad > 5) out.push('Above about 5 g the occupants or cargo need restraint well beyond a normal seat belt.');
      return out.join('\n');
    }
  });

  add({
    id: 'coulomb-s-law-calculator',
    name: "Coulomb's Law Calculator",
    group: 'Physics Calculators',
    desc: 'Electrostatic force, field and potential between two point charges in vacuum, air, water or glass.',
    fields: [
      F('q1', 'Charge 1 (microcoulomb)', 5),
      F('q2', 'Charge 2 (microcoulomb)', -3),
      F('r', 'Separation (cm)', 10),
      S('med', 'Medium', 'Vacuum / air', ['Vacuum / air', 'Water', 'Glass', 'Transformer oil', 'Rubber', 'Dry paper'])
    ],
    run(v) {
      const q1 = num(v.q1, 5) * 1e-6;
      const q2 = num(v.q2, -3) * 1e-6;
      const rCm = clamp(num(v.r, 10), 0.01, 1e7);
      const r = rCm / 100;
      const med = sv(v.med, 'Vacuum / air');
      const epsR = { 'Vacuum / air': 1, 'Water': 80.1, 'Glass': 6.0, 'Transformer oil': 2.2, 'Rubber': 3.0, 'Dry paper': 3.7 }[med] || 1;
      const k = 8.9875517923e9;
      const F = k * Math.abs(q1 * q2) / (epsR * r * r);
      const sign = q1 * q2;
      const E1 = k * Math.abs(q1) / (epsR * r * r);
      const E2 = k * Math.abs(q2) / (epsR * r * r);
      const V = k * (q1 + q2) / (epsR * r);
      const U = k * q1 * q2 / (epsR * r);
      const forceOn1 = F;
      const out = [];
      out.push(head("COULOMB'S LAW"));
      out.push(kvv('Charge q1', (q1 * 1e6 >= 0 ? '+' : '') + nf(q1 * 1e6, 3) + ' uC  (' + nf(q1, 9) + ' C)'));
      out.push(kvv('Charge q2', (q2 * 1e6 >= 0 ? '+' : '') + nf(q2 * 1e6, 3) + ' uC  (' + nf(q2, 9) + ' C)'));
      out.push(kvv('Separation', nf(rCm, 3) + ' cm  (' + nf(r, 4) + ' m)'));
      out.push(kvv('Medium', med + '  (relative permittivity ' + nf(epsR, 2) + ')'));
      out.push('');
      out.push(sub('Force'));
      out.push(kvv('Magnitude', nf(F, 6) + ' N'));
      out.push(kvv('Direction', sign < 0 ? 'attractive - pulls the charges together' : sign > 0 ? 'repulsive - pushes them apart' : 'zero, one charge is neutral'));
      out.push(kvv('In everyday units', nf(F * 1e6, 3) + ' micronewton  (' + nf(F * 1000, 4) + ' mN)'));
      out.push(kvv('Equivalent weight lifted', nf(F / G0 * 1000, 4) + ' g'));
      out.push('');
      out.push(sub('Fields and energy'));
      out.push(kvv('Field of q1 at q2', nf(E1, 1) + ' V/m  (' + nf(E1 / 1000, 3) + ' kV/m)'));
      out.push(kvv('Field of q2 at q1', nf(E2, 1) + ' V/m'));
      out.push(kvv('Potential at the midpoint', nf(V, 2) + ' V  (both charges seen from the same point)'));
      out.push(kvv('Potential energy', nf(U, 6) + ' J'));
      out.push(kvv('Work to separate fully', nf(-U, 6) + ' J'));
      out.push('');
      out.push(sub('Force at other separations (' + med + ')'));
      out.push(table([['Separation', 'Force', 'Field of q1']].concat([1, 2, 5, 10, 20, 50, 100].map((cm) => {
        const rr = cm / 100;
        return [cm + ' cm', nf(k * Math.abs(q1 * q2) / (epsR * rr * rr), 4) + ' N', nf(k * Math.abs(q1) / (epsR * rr * rr), 1) + ' V/m'];
      })), [-11, -14, -15]));
      out.push('');
      out.push('Force follows 1/r^2, so doubling the gap quarters the force. The medium cuts it by the permittivity factor: water reduces it ' + nf(80.1, 1) + '-fold.');
      out.push('Point-charge model assumes charges are small compared with their separation.');
      return out.join('\n');
    }
  });

  add({
    id: 'density-calculator',
    name: 'Density Calculator',
    group: 'Physics Calculators',
    desc: 'Density from mass and volume in g/mL, kg/m3 and lb/ft3, plus material match and floating behaviour.',
    fields: [
      F('m', 'Mass (grams)', 780),
      F('vol', 'Volume (millilitres)', 100),
      S('fluid', 'Compare against', 'Water (1.00)', ['Water (1.00)', 'Sea water (1.03)', 'Ethanol (0.79)', 'Glycerin (1.26)', 'Mercury (13.5)', 'Air (0.0012)'])
    ],
    run(v) {
      const m = clamp(num(v.m, 780), 0, 1e9);
      const vol = clamp(num(v.vol, 100), 0.000001, 1e9);
      const rhoGml = m / vol;
      const rhoKg = rhoGml * 1000;
      const rhoLbFt = rhoKg * 0.0624280;
      const sg = rhoGml;
      const fluid = sv(v.fluid, 'Water (1.00)');
      const fMap = { 'Water (1.00)': 1.0, 'Sea water (1.03)': 1.025, 'Ethanol (0.79)': 0.789, 'Glycerin (1.26)': 1.261, 'Mercury (13.5)': 13.546, 'Air (0.0012)': 0.0012 };
      const fr = fMap[fluid] || 1.0;
      const floats = rhoGml < fr;
      const mats = [
        ['Oak wood', 0.75], ['Pine wood', 0.5], ['Balsa', 0.16], ['Ice', 0.917], ['Water', 1.0],
        ['ABS plastic', 1.05], ['PET plastic', 1.38], ['PVC', 1.42], ['Glass', 2.5], ['Aluminium', 2.70],
        ['Steel', 7.85], ['Copper', 8.96], ['Brass', 8.5], ['Lead', 11.34], ['Gold', 19.3], ['Concrete', 2.4]
      ];
      const nearest = mats.slice().sort((a, b) => Math.abs(a[1] - sg) - Math.abs(b[1] - sg))[0];
      const errPct = Math.abs(nearest[1] - sg) / Math.max(0.0001, sg);
      const out = [];
      out.push(head('DENSITY'));
      out.push(kvv('Mass', grp(m, 3) + ' g  (' + nf(m / 1000, 4) + ' kg)'));
      out.push(kvv('Volume', grp(vol, 3) + ' mL  (' + nf(vol / 1000, 4) + ' L)'));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Density', nf(rhoGml, 4) + ' g/mL  =  ' + nf(rhoKg, 1) + ' kg/m^3'));
      out.push(kvv('In imperial', nf(rhoLbFt, 2) + ' lb/ft^3  (' + nf(rhoGml * 8.3454, 2) + ' lb/US gal)'));
      out.push(kvv('Specific gravity', nf(sg, 4)));
      out.push(kvv('Mass of 1 litre', nf(rhoGml, 2) + ' kg'));
      out.push(kvv('Mass of 1 cubic metre', nf(rhoKg, 1) + ' kg'));
      out.push('');
      out.push(sub('Material guess'));
      out.push(kvv('Closest common material', nearest[0] + '  (' + nf(nearest[1], 2) + ' g/mL)'));
      out.push(kvv('Match quality', errPct < 0.03 ? 'excellent match' : errPct < 0.10 ? 'possible match' : errPct < 0.25 ? 'loose match' : 'no close match - mixture or hollow part'));
      out.push('');
      out.push(sub('Behaviour in ' + fluid));
      out.push(kvv('Fluid density', nf(fr, 4) + ' g/mL'));
      out.push(kvv('Result', floats ? 'floats' : 'sinks'));
      out.push(kvv('Submerged fraction if floating', floats ? nf(clamp(sg / fr, 0, 1) * 100, 1) + '%' : 'fully submerged'));
      out.push(kvv('Apparent weight submerged', nf((rhoGml - fr) * vol / 1000 * G0, 3) + ' N (negative means buoyant lift)'));
      out.push('');
      out.push(sub('Reference densities (g/mL)'));
      const rows = [['Material', 'g/mL', 'kg/m^3', 'vs sample']];
      mats.forEach((mm) => rows.push([mm[0], nf(mm[1], 2), nf(mm[1] * 1000, 0), nf(sg / mm[1], 2) + 'x']));
      out.push(table(rows, [-14, -7, -10, -9]));
      out.push('');
      out.push('Measured volume of an irregular solid? Use displacement: the rise in a graduated cylinder equals the object volume.');
      return out.join('\n');
    }
  });

  add({
    id: 'doppler-effect-calculator',
    name: 'Doppler Effect Calculator',
    group: 'Physics Calculators',
    desc: 'Observed frequency and pitch shift for a moving source or listener, including wavelength change.',
    fields: [
      F('f', 'Source frequency (Hz)', 500),
      F('v', 'Speed of sound (m/s)', 343),
      F('vs', 'Source speed (m/s)', 30),
      F('vo', 'Observer speed (m/s)', 0),
      S('dir', 'Motion', 'Source approaching observer', ['Source approaching observer', 'Source receding from observer', 'Observer approaching source', 'Observer receding from source', 'Both approaching'])
    ],
    run(v) {
      const f = clamp(num(v.f, 500), 0.1, 1e7);
      const c = clamp(num(v.v, 343), 1, 5000);
      const vs = clamp(Math.abs(num(v.vs, 30)), 0, 5000);
      const vo = clamp(Math.abs(num(v.vo, 0)), 0, 5000);
      const dir = sv(v.dir, 'Source approaching observer');
      let numr = c, den = c, label = '';
      if (dir === 'Source approaching observer') { numr = c; den = c - vs; label = 'source closing in'; }
      else if (dir === 'Source receding from observer') { numr = c; den = c + vs; label = 'source moving away'; }
      else if (dir === 'Observer approaching source') { numr = c + vo; den = c; label = 'listener closing in'; }
      else if (dir === 'Observer receding from source') { numr = c - vo; den = c; label = 'listener moving away'; }
      else { numr = c + vo; den = c - vs; label = 'both closing in'; }
      if (den <= 0.0001) den = 0.0001;
      if (numr <= 0) numr = 0.0001;
      const fo = f * numr / den;
      const shift = fo - f;
      const shiftPct = shift / f;
      const lam = c / f;
      const lamObs = c / Math.max(0.0001, fo);
      const mach = vs / c;
      const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      const noteOf = (hz) => {
        if (hz <= 0) return '-';
        const semi = 12 * Math.log2(hz / 440);
        const idx = Math.round(semi);
        const name = notes[((idx % 12) + 12 + 9) % 12];
        const oct = 4 + Math.floor((idx + 9) / 12);
        return name + oct + ' (' + (semi - idx >= 0 ? '+' : '') + nf(semi - idx, 0) + ' semitones)';
      };
      const out = [];
      out.push(head('DOPPLER SHIFT'));
      out.push(kvv('Source frequency', nf(f, 2) + ' Hz'));
      out.push(kvv('Wave speed', nf(c, 1) + ' m/s  (wavelength ' + nf(lam, 3) + ' m)'));
      out.push(kvv('Source speed', nf(vs, 1) + ' m/s  (Mach ' + nf(mach, 2) + ')'));
      out.push(kvv('Observer speed', nf(vo, 1) + ' m/s'));
      out.push(kvv('Case', label));
      out.push('');
      out.push(sub('Observed'));
      out.push(kvv('Frequency heard', nf(fo, 2) + ' Hz'));
      out.push(kvv('Shift', (shift >= 0 ? '+' : '') + nf(shift, 2) + ' Hz  (' + (shiftPct >= 0 ? '+' : '') + nf(shiftPct * 100, 2) + '%)'));
      out.push(kvv('Musical interval', noteOf(fo) + ' vs source ' + noteOf(f)));
      out.push(kvv('Observed wavelength', nf(lamObs, 3) + ' m'));
      out.push(kvv('Pitch direction', shift > 0 ? 'higher (blue-shifted)' : shift < 0 ? 'lower (red-shifted)' : 'unchanged'));
      out.push('');
      out.push(sub('Shift by source speed'));
      out.push(table([['Source speed', 'Mach', 'f heard (approach)', 'f heard (recede)']].concat([0, 10, 20, 30, 50, 100, 200].map((sp) => [
        nf(sp, 0) + ' m/s', nf(sp / c, 2),
        nf(f * c / Math.max(0.001, c - sp), 1) + ' Hz',
        nf(f * c / (c + sp), 1) + ' Hz'
      ])), [-12, -7, -19, -18]));
      out.push('');
      out.push('Formula: f_obs = f (c +/- v_observer) / (c -/+ v_source), plus for approach and minus for recession.');
      if (mach >= 1) out.push('Source at or above Mach 1: the simple formula fails and a sonic boom replaces the steady shift.');
      out.push('The same physics red-shifts starlight and gives police radar its speed reading.');
      return out.join('\n');
    }
  });

  add({
    id: 'e-mc-calculator',
    name: 'E=mc\u00b2 Calculator',
    group: 'Physics Calculators',
    desc: 'Converts mass to rest energy in joules, kilowatt-hours and TNT equivalent, for grams, kilograms or atomic mass units.',
    fields: [
      F('mass', 'Mass value', 1),
      S('unit', 'Unit', 'gram', ['kilogram', 'gram', 'milligram', 'pound', 'atomic mass unit']),
      F('power', 'If released over (seconds)', 1)
    ],
    run(v) {
      const val = clamp(num(v.mass, 1), 0, 1e15);
      const unit = sv(v.unit, 'gram');
      const factor = { 'kilogram': 1, 'gram': 1e-3, 'milligram': 1e-6, 'pound': 0.45359237, 'atomic mass unit': 1.66053907e-27 }[unit] || 1e-3;
      const kg = val * factor;
      const c = 299792458;
      const E = kg * c * c;
      const kwh = E / 3.6e6;
      const tnt = E / 4.184e9;
      const tntMt = tnt / 1e6;
      const seconds = clamp(num(v.power, 1), 0.000001, 1e12);
      const watts = E / seconds;
      const out = [];
      out.push(head('MASS-ENERGY EQUIVALENCE'));
      out.push(kvv('Mass', nf(val, 6) + ' ' + unit + '  =  ' + nf(kg, 12) + ' kg'));
      out.push(kvv('Speed of light squared', 'c^2 = 8.987551787e16 m^2/s^2'));
      out.push('');
      out.push(sub('Rest energy'));
      out.push(kvv('Energy', grp(E, 0) + ' J'));
      out.push(kvv('In kilojoules', grp(E / 1000, 0) + ' kJ'));
      out.push(kvv('In kilowatt-hours', grp(kwh, 0) + ' kWh'));
      out.push(kvv('In megatonnes TNT', nf(tntMt, 5) + ' Mt'));
      out.push(kvv('In tonnes TNT', grp(tnt, 1) + ' t'));
      out.push(kvv('Homes powered for a year', nf(kwh / 3500, 3) + ' (at 3,500 kWh each)'));
      out.push('');
      out.push(sub('Release rate'));
      out.push(kvv('Over ' + nf(seconds, 6) + ' s', grp(watts, 0) + ' W'));
      out.push(kvv('In gigawatts', nf(watts / 1e9, 4) + ' GW'));
      out.push(kvv('Per kilogram of fuel', nf(watts / Math.max(1e-12, kg) / 1e12, 3) + ' TW/kg'));
      out.push('');
      out.push(sub('Common masses'));
      out.push(table([['Mass', 'Energy (J)', 'kWh', 'TNT equivalent']].concat([
        [1e-3, '1 gram'], [1, '1 kilogram'], [1000, '1 tonne']
      ].map(([m2, lab]) => {
        const e2 = m2 * c * c;
        return [lab, grp(e2, 0), grp(e2 / 3.6e6, 0), grp(e2 / 4.184e9, 1) + ' t'];
      })), [-12, -22, -14, -16]));
      out.push('');
      out.push(sub('Reality check'));
      out.push(kvv('Chemical burning', 'About 1e-10 of the rest energy per gram (a few kJ/g)'));
      out.push(kvv('Nuclear fission', 'About 0.09% of rest mass converted'));
      out.push(kvv('Matter-antimatter', '100% of rest mass, the theoretical maximum'));
      out.push(kvv('Sun per second', 'Converts about 4.3 million tonnes of mass to energy'));
      out.push('');
      out.push('E = mc^2 is a conversion, not a promise: releasing it needs equal amounts of matter and antimatter, or nuclear reactions.');
      return out.join('\n');
    }
  });

  add({
    id: 'e6b-flight-computer',
    name: 'E6B Flight Computer',
    group: 'Physics Calculators',
    desc: 'Solves the wind triangle for heading, ground speed, ETE and fuel, the way an E6B does in the cockpit.',
    fields: [
      F('tas', 'True airspeed (kt)', 115),
      F('crse', 'True course (deg)', 270),
      F('wdir', 'Wind from (deg)', 320),
      F('wspd', 'Wind speed (kt)', 20),
      F('dist', 'Leg distance (NM)', 120),
      F('burn', 'Fuel burn (gal/hr)', 9),
      F('fuel', 'Fuel on board (gal)', 45),
      X('dep', 'Departure time (local, HH:MM)', '09:00')
    ],
    run(v) {
      const tas = clamp(num(v.tas, 115), 20, 700);
      const crse = ((num(v.crse, 270) % 360) + 360) % 360;
      const wdir = ((num(v.wdir, 320) % 360) + 360) % 360;
      const wspd = clamp(num(v.wspd, 20), 0, 200);
      const dist = clamp(num(v.dist, 120), 0.1, 12000);
      const burn = clamp(num(v.burn, 9), 0.1, 5000);
      const fuel = clamp(num(v.fuel, 45), 0, 100000);
      const rel = rad(wdir - crse);
      const headWind = wspd * Math.cos(rel);
      const cross = wspd * Math.sin(rel);
      const wcaRad = Math.asin(clamp(cross / tas, -1, 1));
      const wca = deg(wcaRad);
      const hdg = ((crse + wca) % 360 + 360) % 360;
      const gs = tas * Math.cos(wcaRad) - headWind;
      const ete = gs > 0.1 ? dist / gs : 0;
      const eteMin = ete * 60;
      const fuelUsed = burn * ete;
      const reserve = fuel - fuelUsed;
      const endMin = Math.round(eteMin);
      const out = [];
      out.push(head('E6B WIND TRIANGLE'));
      out.push(kvv('True airspeed', nf(tas, 0) + ' kt'));
      out.push(kvv('True course', nf(crse, 0) + ' deg'));
      out.push(kvv('Wind', nf(wspd, 0) + ' kt from ' + nf(wdir, 0) + ' deg'));
      out.push('');
      out.push(sub('Solution'));
      out.push(kvv('Wind correction angle', (wca >= 0 ? '+' : '') + nf(wca, 1) + ' deg  (' + (wca >= 0 ? 'right' : 'left') + ')'));
      out.push(kvv('True heading', nf(hdg, 0) + ' deg'));
      out.push(kvv('Ground speed', nf(gs, 0) + ' kt'));
      out.push(kvv('Headwind component', nf(headWind, 1) + ' kt'));
      out.push(kvv('Crosswind component', nf(cross, 1) + ' kt  (' + (cross >= 0 ? 'from the right' : 'from the left') + ')'));
      out.push('');
      out.push(sub('Time and fuel for ' + nf(dist, 0) + ' NM'));
      out.push(kvv('ETE', Math.floor(eteMin) + ' min ' + Math.round((eteMin % 1) * 60) + ' s  (' + nf(ete, 2) + ' h)'));
      const depRaw = sv(strip(v.dep), '09:00');
      const dm = depRaw.match(/(\d{1,2}):(\d{2})/);
      const depMin = dm ? clamp(parseInt(dm[1], 10), 0, 23) * 60 + clamp(parseInt(dm[2], 10), 0, 59) : 540;
      const arrMin = depMin + eteMin;
      const arrH = Math.floor((arrMin % 1440) / 60);
      const arrM = Math.round(arrMin % 60);
      out.push(kvv('Departure', pad2(depMin / 60 | 0) + ':' + pad2(depMin % 60)));
      out.push(kvv('ETA', pad2(arrH) + ':' + pad2(arrM) + (arrMin >= 1440 ? ' (+1 day)' : '')));
      out.push(kvv('Fuel used', nf(fuelUsed, 2) + ' gal'));
      out.push(kvv('Fuel remaining on landing', nf(reserve, 2) + ' gal'));
      out.push(kvv('Endurance on board', nf(fuel / burn, 2) + ' h  =  ' + nf(fuel / burn * gs, 0) + ' NM range')); 
      out.push('');
      out.push(sub('Sensitivity'));
      out.push(table([['Course', 'WCA', 'Heading', 'GS', 'ETE']].concat([0, 30, 60, 90, 120, 180].map((d) => {
        const rel2 = rad(wdir - (crse + d));
        const h2 = wspd * Math.cos(rel2), c2 = wspd * Math.sin(rel2);
        const wr = Math.asin(clamp(c2 / tas, -1, 1));
        const hh = ((crse + d + deg(wr)) % 360 + 360) % 360;
        const g2 = tas * Math.cos(wr) - h2;
        return [nf(((crse + d) % 360), 0), nf(deg(wr), 1), nf(hh, 0), nf(g2, 0), nf(dist / Math.max(1, g2) * 60, 0) + ' min'];
      })), [-8, -8, -9, -7, -8]));
      out.push('');
      out.push('Add magnetic variation to true heading to get the compass heading you fly; add deviation from the compass card last.');
      if (reserve < fuel * 0.2) out.push('Warning: landing fuel is under a 20% reserve - plan a fuel stop.');
      if (gs < tas * 0.6) out.push('Ground speed is well below TAS: strong headwind, consider a different altitude.');
      return out.join('\n');
    }
  });

  add({
    id: 'electric-field-calculator',
    name: 'Electric Field Calculator',
    group: 'Physics Calculators',
    desc: 'Field strength, potential and force on a test charge near a point charge, in air, water or another medium.',
    fields: [
      F('q', 'Source charge (nanocoulomb)', 10),
      F('r', 'Distance (cm)', 20),
      F('qt', 'Test charge (nanocoulomb)', 1),
      S('med', 'Medium', 'Air / vacuum', ['Air / vacuum', 'Water', 'Glass', 'Oil', 'Rubber'])
    ],
    run(v) {
      const q = num(v.q, 10) * 1e-9;
      const rCm = clamp(num(v.r, 20), 0.01, 1e7);
      const qt = num(v.qt, 1) * 1e-9;
      const med = sv(v.med, 'Air / vacuum');
      const epsR = { 'Air / vacuum': 1, 'Water': 80.1, 'Glass': 6.0, 'Oil': 2.2, 'Rubber': 3.0 }[med] || 1;
      const k = 8.9875517923e9;
      const r = rCm / 100;
      const E = k * Math.abs(q) / (epsR * r * r);
      const V = k * q / (epsR * r);
      const F = Math.abs(qt) * E;
      const dir = q > 0 ? 'outward (away from a positive charge)' : q < 0 ? 'inward (toward a negative charge)' : 'none (no charge)';
      const energy = Math.abs(qt) * Math.abs(V);
      const out = [];
      out.push(head('ELECTRIC FIELD'));
      out.push(kvv('Source charge', (q >= 0 ? '+' : '') + nf(q * 1e9, 3) + ' nC  (' + nf(q, 12) + ' C)'));
      out.push(kvv('Distance', nf(rCm, 2) + ' cm'));
      out.push(kvv('Medium', med + '  (eps_r = ' + nf(epsR, 2) + ')'));
      out.push('');
      out.push(sub('Field'));
      out.push(kvv('Magnitude E', nf(E, 4) + ' V/m  (' + nf(E / 1000, 4) + ' kV/m)'));
      out.push(kvv('In N/C', nf(E, 4) + ' N/C'));
      out.push(kvv('Direction', dir));
      out.push(kvv('Potential V', nf(V, 4) + ' V'));
      out.push(kvv('Test charge feels', nf(F, 6) + ' N  (' + nf(F * 1e6, 3) + ' uN)'));
      out.push(kvv('Energy of test charge here', nf(energy, 6) + ' J'));
      out.push('');
      out.push(sub('Field falloff (1/r^2)'));
      out.push(table([['Distance', 'E (V/m)', 'V (V)']].concat([1, 2, 5, 10, 20, 50, 100].map((cm) => {
        const rr = cm / 100;
        return [cm + ' cm', nf(k * Math.abs(q) / (epsR * rr * rr), 2), nf(k * q / (epsR * rr), 3)];
      })), [-9, -18, -16]));
      out.push('');
      out.push(sub('Breakdown check'));
      const breakdown = { 'Air / vacuum': 3e6, 'Water': 0, 'Glass': 1.4e7, 'Oil': 1.2e7, 'Rubber': 2e7 }[med] || 3e6;
      if (breakdown > 0) {
        out.push(kvv('Dielectric strength', nf(breakdown / 1e6, 1) + ' MV/m'));
        out.push(kvv('Safety margin', nf(breakdown / Math.max(0.001, E), 1) + 'x below breakdown'));
      } else {
        out.push(kvv('Dielectric strength', 'conductive medium - field drives current instead of sparking'));
      }
      out.push('');
      out.push('A field of 1 V/m pushes 1 coulomb with 1 newton; near a point charge it grows as 1/r^2.');
      return out.join('\n');
    }
  });

  add({
    id: 'electricity-calculator',
    name: 'Electricity Calculator',
    group: 'Physics Calculators',
    desc: 'Daily, monthly and yearly energy use and cost for an appliance from its wattage, hours and tariff.',
    fields: [
      F('w', 'Appliance power (watts)', 1500),
      F('h', 'Hours used per day', 2),
      F('days', 'Days per month', 30),
      F('rate', 'Tariff per kWh', 8),
      F('qty', 'Number of units', 1),
      F('volt', 'Supply voltage', 230)
    ],
    run(v) {
      const w = clamp(num(v.w, 1500), 0.01, 1e6);
      const h = clamp(num(v.h, 2), 0, 24);
      const days = clamp(Math.round(num(v.days, 30)), 1, 366);
      const rate = Math.max(0, num(v.rate, 8));
      const qty = clamp(Math.round(num(v.qty, 1)), 1, 10000);
      const volt = clamp(num(v.volt, 230), 12, 1000);
      const totalW = w * qty;
      const kwhDay = totalW * h / 1000;
      const kwhMonth = kwhDay * days;
      const kwhYear = kwhMonth * 12;
      const costDay = kwhDay * rate;
      const costMonth = kwhMonth * rate;
      const costYear = costMonth * 12;
      const amps = totalW / volt;
      const co2 = kwhYear * 0.71;
      const out = [];
      out.push(head('ELECTRICITY USE AND COST'));
      out.push(kvv('Load', nf(w, 0) + ' W x ' + qty + '  =  ' + nf(totalW, 0) + ' W total'));
      out.push(kvv('Running time', nf(h, 2) + ' h/day, ' + days + ' days/month'));
      out.push(kvv('Tariff', nf(rate, 3) + ' per kWh'));
      out.push('');
      out.push(sub('Energy'));
      out.push(kvv('Per day', nf(kwhDay, 3) + ' kWh'));
      out.push(kvv('Per month', nf(kwhMonth, 2) + ' kWh'));
      out.push(kvv('Per year', nf(kwhYear, 1) + ' kWh'));
      out.push('');
      out.push(sub('Cost'));
      out.push(kvv('Per day', nf(costDay, 2)));
      out.push(kvv('Per month', nf(costMonth, 2)));
      out.push(kvv('Per year', nf(costYear, 2)));
      out.push(kvv('Cost per hour of use', nf(totalW / 1000 * rate, 2)));
      out.push(kvv('Cost per 100 hours', grp(totalW / 1000 * rate * 100, 2)));
      out.push('');
      out.push(sub('Electrical draw'));
      out.push(kvv('Current at ' + nf(volt, 0) + ' V', nf(amps, 2) + ' A'));
      out.push(kvv('Suggested breaker', nf(Math.ceil(amps * 1.25), 0) + ' A  (125% of load)'));
      out.push(kvv('Wire gauge guide', amps <= 10 ? '1.5 mm^2' : amps <= 16 ? '2.5 mm^2' : amps <= 24 ? '4 mm^2' : '6 mm^2 or larger'));
      out.push(kvv('Carbon footprint', nf(co2, 1) + ' kg CO2 per year (0.71 kg/kWh grid mix)'));
      out.push('');
      out.push(sub('What that money would run instead'));
      const alts = [['LED bulb', 10], ['Ceiling fan', 75], ['Laptop', 65], ['Refrigerator', 150], ['Air conditioner 1.5 TR', 1500], ['Electric kettle', 2000]];
      out.push(table([['Appliance', 'W', 'Hours for the same energy', 'Cost/day']].concat(alts.map((a) => [
        a[0], nf(a[1], 0), nf(kwhDay / (a[1] / 1000), 2) + ' h', nf(kwhDay * rate, 2)
      ])), [-24, -6, -26, -9]));
      out.push('');
      out.push('One unit on your meter is 1 kWh: 1,000 watts for one hour. Standby loads of 5 W still add ' + nf(5 * 24 * 365 / 1000, 1) + ' kWh a year.');
      if (h > 12) out.push('Long run times favour a more efficient appliance - a 30% efficient upgrade saves ' + nf(costYear * 0.3, 2) + ' a year here.');
      return out.join('\n');
    }
  });

  add({
    id: 'engine-compression-ratio-calculator',
    name: 'Engine Compression Ratio Calculator',
    group: 'Physics Calculators',
    desc: 'Static compression ratio from bore, stroke, chamber, gasket and deck volumes, plus the chamber size needed for a target ratio.',
    fields: [
      F('bore', 'Bore (mm)', 86),
      F('stroke', 'Stroke (mm)', 86),
      F('chamber', 'Combustion chamber volume (cc)', 55),
      F('gasket', 'Head gasket thickness (mm)', 1.2),
      F('deck', 'Piston deck clearance (mm)', 0.5),
      F('dish', 'Piston dish (+) or dome (-) (cc)', 4),
      F('target', 'Target compression ratio', 10.5)
    ],
    run(v) {
      const bore = clamp(num(v.bore, 86), 30, 200);
      const stroke = clamp(num(v.stroke, 86), 20, 200);
      const chamber = clamp(num(v.chamber, 55), 5, 500);
      const gasket = clamp(num(v.gasket, 1.2), 0, 5);
      const deck = clamp(num(v.deck, 0.5), -2, 5);
      const dish = clamp(num(v.dish, 4), -80, 200);
      const target = clamp(num(v.target, 10.5), 6, 20);
      const areaCm2 = Math.PI / 4 * Math.pow(bore / 10, 2);
      const swept = areaCm2 * (stroke / 10);
      const gasketVol = areaCm2 * (gasket / 10);
      const deckVol = areaCm2 * (deck / 10);
      const clearance = chamber + gasketVol + deckVol + dish;
      const cr = (swept + clearance) / clearance;
      const needClearance = swept / (target - 1);
      const chamberForTarget = needClearance - gasketVol - deckVol - dish;
      const out = [];
      out.push(head('STATIC COMPRESSION RATIO'));
      out.push(kvv('Bore x stroke', nf(bore, 1) + ' x ' + nf(stroke, 1) + ' mm  (' + nf(bore / 25.4, 3) + ' x ' + nf(stroke / 25.4, 3) + ' in)'));
      out.push(kvv('Bore / stroke ratio', nf(bore / stroke, 3) + (bore > stroke ? ' (oversquare)' : bore < stroke ? ' (undersquare)' : ' (square)')));
      out.push('');
      out.push(sub('Volumes'));
      out.push(kvv('Swept volume', nf(swept, 2) + ' cc  (' + nf(swept / 16.387, 2) + ' cu in)'));
      out.push(kvv('Chamber', nf(chamber, 2) + ' cc'));
      out.push(kvv('Gasket', nf(gasketVol, 2) + ' cc'));
      out.push(kvv('Deck clearance', nf(deckVol, 2) + ' cc'));
      out.push(kvv('Piston dish (+) / dome (-)', nf(dish, 2) + ' cc'));
      out.push(kvv('Total clearance volume', nf(clearance, 2) + ' cc'));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Static compression ratio', nf(cr, 2) + ' : 1'));
      out.push(kvv('Class', cr < 9 ? 'low - forced induction friendly' : cr < 10.5 ? 'typical modern naturally aspirated' : cr < 12 ? 'high - needs 95+ octane' : 'very high - race fuel or direct injection'));
      out.push(kvv('TDC volume as % of swept', pct(safeDiv(clearance, swept, 0), 1)));
      out.push('');
      out.push(sub('For a target of ' + nf(target, 1) + ' : 1'));
      out.push(kvv('Clearance volume needed', nf(needClearance, 2) + ' cc'));
      out.push(kvv('Chamber size needed', nf(chamberForTarget, 2) + ' cc'));
      out.push(kvv('Change from current', (chamberForTarget - chamber >= 0 ? '+' : '') + nf(chamberForTarget - chamber, 2) + ' cc'));
      out.push(kvv('Or mill the head by', nf(clamp((chamber - chamberForTarget) / areaCm2 * 10, 0, 8), 2) + ' mm (if shrinking)'));
      out.push('');
      out.push(sub('Effect of gasket thickness'));
      out.push(table([['Gasket', 'Clearance', 'CR']].concat([0.5, 0.8, 1.0, 1.2, 1.5, 2.0].map((g) => {
        const cl = chamber + areaCm2 * g / 10 + deckVol + dish;
        return [nf(g, 1) + ' mm', nf(cl, 2) + ' cc', nf((swept + cl) / cl, 2) + ' : 1'];
      })), [-9, -11, -10]));
      out.push('');
      out.push('This is the static ratio; cam timing bleeds off some of it, so a big-cam engine tolerates a higher number on paper.');
      if (cr > 12) out.push('Above about 12:1 on pump fuel, detonation risk rises sharply - check quench and ignition timing.');
      if (clearance <= 0) out.push('Clearance volume must be positive: check the chamber and dish inputs.');
      return out.join('\n');
    }
  });

  add({
    id: 'engine-displacement-calculator',
    name: 'Engine Displacement Calculator',
    group: 'Physics Calculators',
    desc: 'Displacement in cc, cubic inches and litres from bore, stroke and cylinder count, with piston speed.',
    fields: [
      F('bore', 'Bore (mm)', 86),
      F('stroke', 'Stroke (mm)', 86),
      F('cyl', 'Number of cylinders', 4),
      F('rpm', 'Redline (rpm)', 6500),
      F('boost', 'Boost pressure (bar, 0 = NA)', 0)
    ],
    run(v) {
      const bore = clamp(num(v.bore, 86), 20, 250);
      const stroke = clamp(num(v.stroke, 86), 20, 250);
      const cyl = clamp(Math.round(num(v.cyl, 4)), 1, 16);
      const rpm = clamp(num(v.rpm, 6500), 500, 20000);
      const boost = clamp(num(v.boost, 0), 0, 5);
      const single = Math.PI / 4 * Math.pow(bore / 10, 2) * (stroke / 10);
      const total = single * cyl;
      const ci = total / 16.387064;
      const litres = total / 1000;
      const meanPiston = 2 * (stroke / 1000) * (rpm / 60);
      const rodRatioGuess = 1.65;
      const maxPistonAccel = Math.pow(2 * Math.PI * rpm / 60, 2) * (stroke / 2000) * (1 + 1 / rodRatioGuess);
      const effective = litres * (1 + boost);
      const hpPerLitre = boost > 0 ? 100 + boost * 60 : 75;
      const out = [];
      out.push(head('ENGINE DISPLACEMENT'));
      out.push(kvv('Bore x stroke', nf(bore, 2) + ' x ' + nf(stroke, 2) + ' mm'));
      out.push(kvv('Bore / stroke', nf(bore / stroke, 3) + (bore > stroke ? ' oversquare (revs well)' : bore < stroke ? ' undersquare (torque low down)' : ' square')));
      out.push(kvv('Cylinders', String(cyl)));
      out.push('');
      out.push(sub('Displacement'));
      out.push(kvv('Per cylinder', nf(single, 1) + ' cc  (' + nf(single / 16.387, 1) + ' cu in)'));
      out.push(kvv('Total', nf(total, 0) + ' cc'));
      out.push(kvv('In litres', nf(litres, 2) + ' L'));
      out.push(kvv('In cubic inches', nf(ci, 1) + ' cu in'));
      out.push(kvv('Nominal size badge', nf(Math.round(litres * 10) / 10, 1) + 'L'));
      if (boost > 0) out.push(kvv('Boosted equivalent', nf(effective, 2) + ' L at ' + nf(boost, 1) + ' bar'));
      out.push('');
      out.push(sub('At ' + grp(rpm, 0) + ' rpm'));
      out.push(kvv('Mean piston speed', nf(meanPiston, 2) + ' m/s  (' + (meanPiston < 15 ? 'street safe' : meanPiston < 22 ? 'sporty' : 'race only') + ')'));
      out.push(kvv('Peak piston acceleration', grp(maxPistonAccel / G0, 0) + ' g'));
      out.push(kvv('Air pumped', nf(litres * rpm / 2 * 0.85, 0) + ' L/min at 85% VE'));
      out.push(kvv('Rough output band', nf(litres * hpPerLitre, 0) + ' - ' + nf(litres * hpPerLitre * 1.3, 0) + ' hp'));
      out.push('');
      out.push(sub('Popular displacements'));
      out.push(table([['Bore x stroke (mm)', 'Cyl', 'cc', 'cu in', 'Litres']].concat([
        [75, 84.5, 4], [86, 86, 4], [87.5, 101, 4], [90, 84, 4], [92, 92, 4], [94, 90, 6], [102, 95, 8]
      ].map(([b, s, c]) => {
        const s1 = Math.PI / 4 * Math.pow(b / 10, 2) * (s / 10);
        const t1 = s1 * c;
        return [b + ' x ' + s, String(c), nf(t1, 0), nf(t1 / 16.387, 0), nf(t1 / 1000, 2)];
      })), [-18, -6, -8, -8, -8]));
      out.push('');
      out.push('Displacement = bore area x stroke x cylinders; boring out 1 mm adds roughly ' + nf((total - Math.PI / 4 * Math.pow((bore - 1) / 10, 2) * (stroke / 10) * cyl), 0) + ' cc here.');
      return out.join('\n');
    }
  });

  add({
    id: 'free-fall-calculator',
    name: 'Free Fall Calculator',
    group: 'Physics Calculators',
    desc: 'Fall time, impact speed and distance for any gravity field, with a second-by-second drop table.',
    fields: [
      F('h', 'Drop height (m)', 100),
      S('g', 'Gravity', 'Earth (9.81 m/s^2)', ['Earth (9.81 m/s^2)', 'Moon (1.62 m/s^2)', 'Mars (3.72 m/s^2)', 'Jupiter (24.79 m/s^2)', 'Sun (274 m/s^2)', 'Custom']),
      F('gc', 'Custom gravity (m/s^2)', 9.81),
      F('m', 'Mass (kg)', 70)
    ],
    run(v) {
      const h = clamp(num(v.h, 100), 0, 1e7);
      const gsel = sv(v.g, 'Earth (9.81 m/s^2)');
      const gMap = { 'Earth (9.81 m/s^2)': 9.80665, 'Moon (1.62 m/s^2)': 1.62, 'Mars (3.72 m/s^2)': 3.72, 'Jupiter (24.79 m/s^2)': 24.79, 'Sun (274 m/s^2)': 274 };
      const g = gsel === 'Custom' ? clamp(num(v.gc, 9.81), 0.01, 1000) : (gMap[gsel] || 9.80665);
      const m = clamp(num(v.m, 70), 0.01, 1e6);
      const t = Math.sqrt(2 * h / g);
      const vImpact = g * t;
      const ke = 0.5 * m * vImpact * vImpact;
      const out = [];
      out.push(head('FREE FALL'));
      out.push(kvv('Height', nf(h, 2) + ' m  (' + nf(h * 3.28084, 1) + ' ft)'));
      out.push(kvv('Gravity', nf(g, 3) + ' m/s^2  (' + nf(g / G0, 3) + ' g on Earth)'));
      out.push(kvv('Mass', nf(m, 2) + ' kg'));
      out.push('');
      out.push(sub('Impact'));
      out.push(kvv('Fall time', nf(t, 3) + ' s'));
      out.push(kvv('Impact speed', nf(vImpact, 2) + ' m/s  (' + nf(vImpact * 3.6, 1) + ' km/h)'));
      out.push(kvv('Kinetic energy', nf(ke, 0) + ' J  (' + nf(ke / 1000, 2) + ' kJ)'));
      out.push(kvv('Equivalent drop on Earth', nf(vImpact * vImpact / (2 * G0), 1) + ' m'));
      out.push(kvv('Momentum', nf(m * vImpact, 1) + ' kg m/s'));
      out.push('');
      out.push(sub('Position and speed over time'));
      const marks = [0.25, 0.5, 1, 2, 3, 4, 5].filter((x) => x <= t * 1.05);
      if (!marks.length) marks.push(t);
      out.push(table([['Time (s)', 'Dropped (m)', 'Speed (m/s)', 'Speed (km/h)']].concat(marks.map((x) => [
        nf(x, 2), nf(0.5 * g * x * x, 2), nf(g * x, 2), nf(g * x * 3.6, 1)
      ])), [-9, -12, -12, -12]));
      out.push('');
      out.push(sub('Same drop on other worlds'));
      out.push(table([['Body', 'g', 'Fall time', 'Impact speed']].concat(Object.keys(gMap).map((k) => {
        const gg = gMap[k];
        const tt = Math.sqrt(2 * h / gg);
        return [k.split(' (')[0], nf(gg, 2) + ' m/s^2', nf(tt, 2) + ' s', nf(gg * tt, 1) + ' m/s'];
      })), [-10, -12, -11, -14]));
      out.push('');
      out.push('This ignores air resistance: a human in a stable spread-eagle position tops out near 55 m/s (200 km/h) long before these numbers.');
      if (vImpact > 1000) out.push('Above about 1 km/s even thin air matters a great deal - use a drag model.');
      return out.join('\n');
    }
  });

  add({
    id: 'friction-calculator',
    name: 'Friction Calculator',
    group: 'Physics Calculators',
    desc: 'Static and kinetic friction, net force and acceleration on a flat surface or an incline.',
    fields: [
      F('m', 'Mass (kg)', 30),
      F('mus', 'Static coefficient (mu_s)', 0.5),
      F('muk', 'Kinetic coefficient (mu_k)', 0.35),
      F('fa', 'Applied force (N)', 200),
      F('ang', 'Surface angle (degrees)', 0)
    ],
    run(v) {
      const m = clamp(num(v.m, 30), 0.001, 1e6);
      const mus = clamp(num(v.mus, 0.5), 0, 5);
      const muk = clamp(num(v.muk, 0.35), 0, 5);
      const fa = Math.max(0, num(v.fa, 200));
      const ang = clamp(num(v.ang, 0), -89, 89);
      const th = rad(ang);
      const weight = m * G0;
      const normal = weight * Math.cos(th);
      const gravityAlong = weight * Math.sin(th);
      const fsMax = mus * normal;
      const fk = muk * normal;
      const driveForce = fa + gravityAlong;
      const moving = driveForce > fsMax;
      const friction = moving ? fk : Math.min(driveForce, fsMax);
      const net = driveForce - friction;
      const accel = moving ? net / m : 0;
      const angleLimit = deg(Math.atan(mus));
      const out = [];
      out.push(head('FRICTION AND NET FORCE'));
      out.push(kvv('Mass', nf(m, 2) + ' kg  (weight ' + nf(weight, 1) + ' N)'));
      out.push(kvv('Coefficients', 'mu_s ' + nf(mus, 2) + ', mu_k ' + nf(muk, 2)));
      out.push(kvv('Surface angle', nf(ang, 1) + ' deg'));
      out.push(kvv('Applied force', nf(fa, 1) + ' N'));
      out.push('');
      out.push(sub('Forces'));
      out.push(kvv('Normal force', nf(normal, 2) + ' N'));
      out.push(kvv('Gravity along the slope', nf(gravityAlong, 2) + ' N'));
      out.push(kvv('Maximum static friction', nf(fsMax, 2) + ' N'));
      out.push(kvv('Kinetic friction once sliding', nf(fk, 2) + ' N'));
      out.push('');
      out.push(sub('Motion'));
      out.push(kvv('State', moving ? 'sliding' : 'at rest - static friction holds it'));
      out.push(kvv('Friction actually acting', nf(friction, 2) + ' N'));
      out.push(kvv('Net force', nf(net, 2) + ' N'));
      out.push(kvv('Acceleration', nf(accel, 3) + ' m/s^2  (' + nf(accel / G0, 2) + ' g)'));
      out.push(kvv('Force to just start it', nf(Math.max(0, fsMax - gravityAlong), 1) + ' N'));
      out.push(kvv('Force to keep it moving', nf(Math.max(0, fk - gravityAlong), 1) + ' N'));
      out.push(kvv('Stopping distance from 1 m/s', nf(1 / Math.max(0.0001, 2 * muk * G0 * Math.cos(th)), 3) + ' m'));
      out.push('');
      out.push(sub('Angle sensitivity'));
      out.push(kvv('Angle where sliding starts', nf(angleLimit, 1) + ' deg (tan of mu_s)'));
      out.push(table([['Angle', 'Normal', 'Slope force', 'Static limit', 'Slides?']].concat([0, 5, 10, 15, 20, 25, 30].map((a) => {
        const t2 = rad(a);
        const n2 = weight * Math.cos(t2);
        const g2 = weight * Math.sin(t2);
        return [a + ' deg', nf(n2, 0) + ' N', nf(g2, 0) + ' N', nf(mus * n2, 0) + ' N', (g2 + fa) > mus * n2 ? 'yes' : 'no'];
      })), [-7, -10, -11, -12, -7]));
      out.push('');
      out.push('Friction depends on the normal force, not the contact area or speed (within normal ranges).');
      if (mus < muk) out.push('Warning: static coefficient below kinetic is physically unusual - check the values.');
      return out.join('\n');
    }
  });

  add({
    id: 'gear-ratio-calculator-mechanical',
    name: 'Gear Ratio Calculator (Mechanical)',
    group: 'Physics Calculators',
    desc: 'Compound gear ratio, output speed, torque multiplication and road speed from tooth counts.',
    fields: [
      F('dr', 'Driving gear teeth', 12),
      F('dn', 'Driven gear teeth', 36),
      F('dr2', 'Second driver teeth (1 = none)', 1),
      F('dn2', 'Second driven teeth (1 = none)', 1),
      F('rpm', 'Input speed (rpm)', 3000),
      F('tq', 'Input torque (Nm)', 10),
      F('wheel', 'Wheel diameter (inches)', 26)
    ],
    run(v) {
      const dr = clamp(Math.round(num(v.dr, 12)), 1, 500);
      const dn = clamp(Math.round(num(v.dn, 36)), 1, 500);
      const dr2 = clamp(Math.round(num(v.dr2, 1)), 1, 500);
      const dn2 = clamp(Math.round(num(v.dn2, 1)), 1, 500);
      const rpm = clamp(num(v.rpm, 3000), 0, 100000);
      const tq = clamp(num(v.tq, 10), 0, 1e6);
      const wheel = clamp(num(v.wheel, 26), 1, 100);
      const stage1 = dn / dr;
      const stage2 = dn2 / dr2;
      const ratio = stage1 * stage2;
      const outRpm = rpm / ratio;
      const outTq = tq * ratio;
      const power = tq * rpm * 2 * Math.PI / 60;
      const wheelM = wheel * 0.0254;
      const roadKph = outRpm * Math.PI * wheelM * 60 / 1000;
      const teef = dr * dn2 / (dn * dr2);
      const out = [];
      out.push(head('GEAR RATIO'));
      out.push(kvv('Stage 1', dr + 'T driving -> ' + dn + 'T driven  =  ' + nf(stage1, 3) + ':1'));
      if (dr2 > 1 || dn2 > 1) out.push(kvv('Stage 2', dr2 + 'T driving -> ' + dn2 + 'T driven  =  ' + nf(stage2, 3) + ':1'));
      out.push(kvv('Overall ratio', nf(ratio, 3) + ' : 1' + (ratio > 1 ? '  (reduction)' : ratio < 1 ? '  (overdrive)' : '  (direct drive)')));
      out.push('');
      out.push(sub('Output'));
      out.push(kvv('Output speed', nf(outRpm, 1) + ' rpm'));
      out.push(kvv('Speed change', nf(rpm / Math.max(0.001, outRpm), 2) + 'x slower'));
      out.push(kvv('Output torque', nf(outTq, 2) + ' Nm  (' + nf(outTq * 0.7376, 1) + ' lb-ft)'));
      out.push(kvv('Torque multiplication', nf(ratio, 2) + 'x'));
      out.push(kvv('Power through (ideal)', nf(power / 1000, 3) + ' kW  (' + nf(power / 745.7, 2) + ' hp) - unchanged by gears'));
      out.push('');
      out.push(sub('Road speed at the wheel'));
      out.push(kvv('Wheel', nf(wheel, 1) + ' in  (' + nf(wheelM * 100, 1) + ' cm)'));
      out.push(kvv('Speed', nf(roadKph, 1) + ' km/h  (' + nf(roadKph / 1.609344, 1) + ' mph)'));
      out.push(kvv('Rim speed', nf(outRpm * Math.PI * wheelM / 60, 2) + ' m/s'));
      out.push('');
      out.push(sub('Tooth count alternatives for the same ratio'));
      out.push(table([['Driver', 'Driven', 'Ratio', 'Output rpm']].concat([[dr, dn], [dr * 2, dn * 2], [Math.round(dr * 1.5), Math.round(dn * 1.5)], [11, Math.round(11 * ratio)], [15, Math.round(15 * ratio)]].map(([a, b]) => [
        String(a), String(b), nf(dn < 1 ? 0 : b / Math.max(1, a), 2) + ':1', nf(rpm / Math.max(0.001, b / Math.max(1, a)), 0)
      ])), [-7, -7, -8, -11]));
      out.push('');
      out.push(kvv('Tooth ratio check', 'gear ratio = driven / driving; a 3:1 reduction triples torque and cuts speed to a third.'));
      const gcdOf = (a, b) => { let x = a, y = b; while (y) { const t = y; y = x % y; x = t; } return Math.max(1, x); };
      const hunt = gcdOf(dr, dn);
      out.push(kvv('Tooth repeat cycle', hunt + ' - ' + (hunt === 1 ? 'every tooth meets every tooth, ideal for even wear' : 'the same teeth keep meeting; a prime-tooth pair wears more evenly')));
      if (outRpm > 12000) out.push('Output speed above 12,000 rpm: check bearing limits and lubrication.');
      if (ratio > 8) out.push('Above 8:1 in one stage is a lot for spur gears - split it across two stages.');
      return out.join('\n');
    }
  });

  add({
    id: 'gravitational-force-calculator',
    name: 'Gravitational Force Calculator',
    group: 'Physics Calculators',
    desc: "Newton's gravity between two masses, with each body's acceleration, orbital speed and escape velocity.",
    fields: [
      F('m1', 'Mass 1 (kg)', 70),
      F('m2', 'Mass 2 (kg)', '5972000000000000000000000'),
      F('r', 'Separation (m)', 6.371e6)
    ],
    run(v) {
      const m1 = clamp(num(v.m1, 70), 1e-9, 1e35);
      const m2 = clamp(num(v.m2, 5.972e24), 1e-9, 1e35);
      const r = clamp(num(v.r, 6.371e6), 1, 1e20);
      const G = 6.6743e-11;
      const F = G * m1 * m2 / (r * r);
      const a1 = F / m1;
      const a2 = F / m2;
      const mu = G * (m1 + m2);
      const vOrb = Math.sqrt(mu / r);
      const vEsc = Math.sqrt(2 * mu / r);
      const period = 2 * Math.PI * Math.sqrt(Math.pow(r, 3) / mu);
      const surfaceG = G * m2 / (r * r);
      const out = [];
      out.push(head('GRAVITATIONAL ATTRACTION'));
      out.push(kvv('Mass 1', nf(m1, 4) + ' kg'));
      out.push(kvv('Mass 2', nf(m2, 4) + ' kg'));
      out.push(kvv('Separation', nf(r, 2) + ' m  (' + nf(r / 1000, 1) + ' km)'));
      out.push('');
      out.push(sub('Force'));
      out.push(kvv('Gravitational force', nf(F, 6) + ' N'));
      out.push(kvv('On mass 1', nf(a1, 6) + ' m/s^2  (' + nf(a1 / G0, 6) + ' g)'));
      out.push(kvv('On mass 2', nf(a2, 6) + ' m/s^2'));
      out.push(kvv('Weight of 1 kg here', nf(surfaceG, 4) + ' N'));
      out.push('');
      out.push(sub('Orbital mechanics'));
      out.push(kvv('Standard gravitational parameter', nf(mu, 6) + ' m^3/s^2'));
      out.push(kvv('Circular orbit speed', nf(vOrb / 1000, 3) + ' km/s'));
      out.push(kvv('Escape velocity', nf(vEsc / 1000, 3) + ' km/s'));
      out.push(kvv('Orbital period', nf(period / 3600, 3) + ' h  (' + nf(period / 86400, 3) + ' days)'));
      out.push(kvv('Geostationary radius', nf(Math.cbrt(G * m2 * Math.pow(86400, 2) / (4 * Math.PI * Math.PI)) / 1000, 0) + ' km'));
      out.push('');
      out.push(sub('Scaling with distance'));
      out.push(table([['Distance', 'Force (N)', 'g']].concat([1e6, 1e7, 1e8, 4e8, 1e9].map((d) => [
        nf(d / 1000, 0) + ' km', nf(G * m1 * m2 / (d * d), 4), nf(G * m2 / (d * d), 6)
      ])), [-12, -20, -14]));
      out.push('');
      out.push('Gravity weakens with the square of distance: at 10 Earth radii it is 100 times weaker than at the surface.');
      out.push('The force on both bodies is equal and opposite, but the light one accelerates far more.');
      return out.join('\n');
    }
  });

  add({
    id: 'headlight-beam-distance-calculator',
    name: 'Headlight Beam Distance Calculator',
    group: 'Physics Calculators',
    desc: 'Where an aimed beam meets the road, how much it drops at distance, and how it looks to oncoming drivers.',
    fields: [
      F('h', 'Lamp height (m)', 0.65),
      F('aim', 'Aim below horizontal (degrees)', 1.0),
      F('dist', 'Distance to check (m)', 30),
      F('eye', 'Oncoming driver eye height (m)', 1.2)
    ],
    run(v) {
      const h = clamp(num(v.h, 0.65), 0.2, 2.0);
      const aim = clamp(num(v.aim, 1.0), 0, 15);
      const dist = clamp(num(v.dist, 30), 1, 500);
      const eye = clamp(num(v.eye, 1.2), 0.5, 3);
      const dropPerM = Math.tan(rad(aim));
      const ground = dropPerM > 0.00001 ? h / dropPerM : Infinity;
      const cutHeight = h - dropPerM * dist;
      const hitsEyeAt = dropPerM > 0.00001 ? (h - eye) / dropPerM : Infinity;
      const pctDrop = dropPerM * 100;
      const out = [];
      out.push(head('HEADLIGHT BEAM GEOMETRY'));
      out.push(kvv('Lamp height', nf(h, 2) + ' m  (' + nf(h * 100, 0) + ' cm)'));
      out.push(kvv('Aim', nf(aim, 2) + ' deg below horizontal  =  ' + nf(pctDrop, 2) + '% drop'));
      out.push('');
      out.push(sub('Where the beam goes'));
      out.push(kvv('Beam centre meets the road', ground === Infinity ? 'never with a level aim (infinity)' : nf(ground, 1) + ' m ahead'));
      out.push(kvv('Height of beam centre at ' + nf(dist, 0) + ' m', cutHeight > 0 ? nf(cutHeight, 2) + ' m above the road' : 'already on the road (' + nf(-cutHeight, 2) + ' m below it)'));
      out.push(kvv('Reaches the oncoming eye line at', hitsEyeAt === Infinity ? 'no distance (aim is level)' : nf(hitsEyeAt, 1) + ' m'));
      out.push('');
      out.push(sub('Height of the cut-off at distance'));
      out.push(table([['Distance', 'Beam height', 'Status']].concat([5, 10, 15, 20, 25, 30, 40, 50, 75, 100].map((d) => {
        const ch = h - dropPerM * d;
        return [d + ' m', nf(ch, 2) + ' m', ch > eye ? 'above oncoming eyes' : ch > 0 ? 'on the road' : 'below the road'];
      })), [-9, -12, -20]));
      out.push('');
      out.push(sub('Aim for a target'));
      out.push(kvv('To land the cut-off at ' + nf(dist, 0) + ' m', nf(deg(Math.atan(h / dist)), 2) + ' deg  (' + nf(h / dist * 100, 2) + '% drop)'));
      out.push(kvv('To keep glare below ' + nf(eye, 1) + ' m at ' + nf(dist, 0) + ' m', 'max ' + nf(deg(Math.atan((h - eye) / dist)), 2) + ' deg, meaning the beam must point slightly up for low-lamp cars'));
      out.push(kvv('Typical dipped-beam spec', '1% to 1.3% down, checked at 10 m on a wall'));
      out.push(kvv('Wall test at 10 m', 'cut-off should sit ' + nf(10 * dropPerM, 2) + ' m below lamp height, i.e. ' + nf(h - 10 * dropPerM, 2) + ' m off the ground'));
      out.push('');
      out.push('A 0.3 deg error at 30 m moves the cut-off about ' + nf(30 * Math.tan(rad(0.3)), 2) + ' m - which is why beam aim is set with a proper wall or machine.');
      out.push('Higher lamp height needs less downward aim for the same road coverage, but throws more glare over crests.');
      return out.join('\n');
    }
  });

  add({
    id: 'heat-transfer-calculator',
    name: 'Heat Transfer Calculator',
    group: 'Physics Calculators',
    desc: 'Steady-state conduction through a wall or panel: heat flow, R-value, energy per day and cost.',
    fields: [
      S('mat', 'Material', 'Brick', ['Copper', 'Aluminium', 'Steel', 'Glass', 'Concrete', 'Brick', 'Oak wood', 'Polyurethane foam', 'Aerogel', 'Custom']),
      F('k', 'Custom conductivity (W/mK)', 0.6),
      F('area', 'Area (m^2)', 10),
      F('thick', 'Thickness (cm)', 11),
      F('dT', 'Temperature difference (K)', 20),
      F('hours', 'Hours per day', 24),
      F('rate', 'Energy price per kWh', 8)
    ],
    run(v) {
      const mat = sv(v.mat, 'Brick');
      const kMap = { 'Copper': 401, 'Aluminium': 205, 'Steel': 50, 'Glass': 1.0, 'Concrete': 1.7, 'Brick': 0.6, 'Oak wood': 0.17, 'Polyurethane foam': 0.026, 'Aerogel': 0.015 };
      const k = mat === 'Custom' ? clamp(num(v.k, 0.6), 0.001, 5000) : (kMap[mat] || 0.6);
      const area = clamp(num(v.area, 10), 0.0001, 1e6);
      const thick = clamp(num(v.thick, 11), 0.01, 500) / 100;
      const dT = Math.abs(num(v.dT, 20));
      const hours = clamp(num(v.hours, 24), 0, 24);
      const rate = Math.max(0, num(v.rate, 8));
      const Q = k * area * dT / thick;
      const R = thick / k;
      const U = k / thick;
      const kwhDay = Q * hours / 1000;
      const costDay = kwhDay * rate;
      const qPerArea = Q / area;
      const out = [];
      out.push(head('CONDUCTION HEAT TRANSFER'));
      out.push(kvv('Material', mat + '  (k = ' + nf(k, 3) + ' W/mK)'));
      out.push(kvv('Panel', nf(area, 2) + ' m^2 at ' + nf(thick * 100, 1) + ' cm thick'));
      out.push(kvv('Temperature difference', nf(dT, 1) + ' K'));
      out.push('');
      out.push(sub('Steady-state heat flow'));
      out.push(kvv('Heat flow Q', nf(Q, 2) + ' W  (' + nf(Q / 1000, 4) + ' kW)'));
      out.push(kvv('Per square metre', nf(qPerArea, 1) + ' W/m^2'));
      out.push(kvv('Thermal resistance R', nf(R, 4) + ' m^2K/W'));
      out.push(kvv('U-value', nf(U, 4) + ' W/m^2K'));
      out.push(kvv('In imperial R', nf(R * 5.678, 3) + ' ft^2Fh/Btu'));
      out.push('');
      out.push(sub('Over ' + nf(hours, 1) + ' h/day'));
      out.push(kvv('Energy', nf(kwhDay, 3) + ' kWh/day'));
      out.push(kvv('Cost', nf(costDay, 2) + ' per day  (' + nf(costDay * 30, 0) + ' per 30 days)'));
      out.push(kvv('Per year', nf(kwhDay * 365, 0) + ' kWh  =  ' + nf(costDay * 365, 0)));
      out.push('');
      out.push(sub('Same duty, other materials'));
      out.push(table([['Material', 'k (W/mK)', 'Q (W)', 'kWh/day', 'R']].concat(Object.keys(kMap).map((key) => {
        const kk = kMap[key];
        const q2 = kk * area * dT / thick;
        return [key, nf(kk, 3), nf(q2, 1), nf(q2 * hours / 1000, 3), nf(thick / kk, 3)];
      })), [-18, -10, -10, -10, -8]));
      out.push('');
      out.push(sub('Thickness ladder for ' + mat));
      out.push(table([['Thickness', 'R', 'Q (W)', 'Saving vs now']].concat([2, 5, 10, 15, 20, 30, 50].map((t2) => {
        const q2 = k * area * dT / (t2 / 100);
        return [t2 + ' cm', nf(t2 / 100 / k, 3), nf(q2, 1), q2 < Q ? pct(1 - q2 / Q, 0) : 'none'];
      })), [-10, -8, -10, -13]));
      out.push('');
      out.push('Q = k A dT / L holds for a single flat layer in steady state; add resistances in series for composite walls.');
      if (dT > 60) out.push('Check service temperatures: many insulation foams degrade above 80 C.');
      return out.join('\n');
    }
  });

  add({
    id: 'horsepower-calculator',
    name: 'Horsepower Calculator',
    group: 'Physics Calculators',
    desc: 'Power from torque and rpm in hp, kW and PS, with quarter-mile estimates from weight and power.',
    fields: [
      F('tq', 'Torque', 400),
      S('unit', 'Torque unit', 'Nm', ['Nm', 'lb-ft']),
      F('rpm', 'Engine speed (rpm)', 5000),
      F('weight', 'Vehicle weight (kg)', 1500),
      F('hp', 'Wheel horsepower for drag estimate', 300)
    ],
    run(v) {
      const unit = sv(v.unit, 'Nm');
      const tq = clamp(num(v.tq, 400), 0, 1e6);
      const rpm = clamp(num(v.rpm, 5000), 1, 30000);
      const weight = clamp(num(v.weight, 1500), 50, 1e5);
      const hpRef = clamp(num(v.hp, 300), 1, 5000);
      const nm = unit === 'lb-ft' ? tq * 1.35581795 : tq;
      const kw = nm * rpm * 2 * Math.PI / 60 / 1000;
      const hp = kw / 0.745699872;
      const ps = kw / 0.73549875;
      const lbft = nm / 1.35581795;
      const et = 5.825 * Math.pow(weight / 0.45359237 / hpRef, 1 / 3);
      const trap = 234 * Math.pow(hpRef / (weight / 0.45359237), 1 / 3) * 1.0;
      const out = [];
      out.push(head('POWER FROM TORQUE'));
      out.push(kvv('Torque', nf(tq, 2) + ' ' + unit + '  (' + nf(nm, 1) + ' Nm / ' + nf(lbft, 1) + ' lb-ft)'));
      out.push(kvv('Engine speed', grp(rpm, 0) + ' rpm'));
      out.push('');
      out.push(sub('Power'));
      out.push(kvv('Mechanical power', nf(kw, 2) + ' kW'));
      out.push(kvv('Imperial horsepower', nf(hp, 2) + ' hp'));
      out.push(kvv('Metric horsepower', nf(ps, 2) + ' PS'));
      out.push(kvv('Formula', 'hp = torque(lb-ft) x rpm / 5252'));
      out.push(kvv('Torque at this point', nf(hp * 5252 / rpm, 1) + ' lb-ft'));
      out.push('');
      out.push(sub('Torque curve view'));
      out.push(table([['RPM', 'Torque (Nm)', 'kW', 'hp']].concat([1000, 2000, 3000, 4000, 5000, 6000, 7000].map((r) => {
        const w2 = nm * r * 2 * Math.PI / 60 / 1000;
        return [grp(r, 0), nf(nm, 0), nf(w2, 1), nf(w2 / 0.7457, 1)];
      })), [-7, -12, -8, -8]));
      out.push('');
      out.push(sub('Performance estimate (' + nf(weight, 0) + ' kg, ' + nf(hpRef, 0) + ' hp)'));
      out.push(kvv('Power to weight', nf(hpRef / (weight / 1000), 1) + ' hp/tonne  (' + nf(weight / hpRef, 2) + ' kg/hp)'));
      out.push(kvv('Quarter mile ET', nf(et, 2) + ' s'));
      out.push(kvv('Trap speed', nf(trap, 0) + ' mph  (' + nf(trap * 1.609, 0) + ' km/h)'));
      out.push(kvv('0-100 km/h estimate', nf(et * 0.62 + 1.2, 1) + ' s'));
      out.push('');
      out.push('Wheel horsepower is lower than crank power: expect 10-15% drivetrain loss on a manual, more on an automatic or AWD.');
      if (nm / rpm > 1) out.push('Torque per rpm looks unusually high - check the units.');
      return out.join('\n');
    }
  });

  add({
    id: 'hydraulic-cylinder-force-calculator',
    name: 'Hydraulic Cylinder Force Calculator',
    group: 'Physics Calculators',
    desc: 'Push and pull force, areas, speed and flow demand for a hydraulic cylinder at a given pressure.',
    fields: [
      F('bore', 'Bore diameter (mm)', 80),
      F('rod', 'Rod diameter (mm)', 40),
      F('p', 'Pressure (bar)', 160),
      F('flow', 'Pump flow (L/min)', 30),
      F('eff', 'Efficiency (%)', 92),
      F('stroke', 'Stroke (mm)', 500)
    ],
    run(v) {
      const bore = clamp(num(v.bore, 80), 5, 1000);
      const rod = clamp(num(v.rod, 40), 1, bore - 1);
      const pBar = clamp(num(v.p, 160), 0, 700);
      const flow = clamp(num(v.flow, 30), 0.01, 5000);
      const eff = clamp(num(v.eff, 92), 10, 100) / 100;
      const stroke = clamp(num(v.stroke, 500), 1, 10000);
      const aBore = Math.PI / 4 * Math.pow(bore / 1000, 2);
      const aRod = Math.PI / 4 * Math.pow(rod / 1000, 2);
      const aAnnulus = aBore - aRod;
      const p = pBar * 100000;
      const fExt = p * aBore * eff;
      const fRet = p * aAnnulus * eff;
      const speedExt = flow / 1000 / 60 / aBore;
      const speedRet = flow / 1000 / 60 / aAnnulus;
      const timeExt = stroke / 1000 / Math.max(0.00001, speedExt);
      const timeRet = stroke / 1000 / Math.max(0.00001, speedRet);
      const power = p * flow / 1000 / 60 / 1000;
      const ratio = aBore / Math.max(0.000001, aAnnulus);
      const out = [];
      out.push(head('HYDRAULIC CYLINDER'));
      out.push(kvv('Bore / rod', nf(bore, 1) + ' mm / ' + nf(rod, 1) + ' mm'));
      out.push(kvv('Pressure', nf(pBar, 1) + ' bar  (' + nf(pBar * 14.5038, 0) + ' psi)'));
      out.push(kvv('Flow', nf(flow, 1) + ' L/min  (efficiency ' + nf(eff * 100, 0) + '%)'));
      out.push('');
      out.push(sub('Areas'));
      out.push(kvv('Bore area', nf(aBore * 1e6, 0) + ' mm^2  (' + nf(aBore * 1e4, 2) + ' cm^2)'));
      out.push(kvv('Rod area', nf(aRod * 1e6, 0) + ' mm^2'));
      out.push(kvv('Annulus area', nf(aAnnulus * 1e6, 0) + ' mm^2  (' + nf(aAnnulus * 1e4, 2) + ' cm^2)'));
      out.push(kvv('Push / pull area ratio', nf(ratio, 2) + ':1'));
      out.push('');
      out.push(sub('Force'));
      out.push(kvv('Extend (push)', nf(fExt / 1000, 2) + ' kN  (' + nf(fExt * 0.224809, 0) + ' lbf)'));
      out.push(kvv('Retract (pull)', nf(fRet / 1000, 2) + ' kN  (' + nf(fRet * 0.224809, 0) + ' lbf)'));
      out.push(kvv('Bore-end pressure force', nf(p * aBore / 1000, 2) + ' kN ideal'));
      out.push(kvv('Lift capacity', nf(fExt / G0, 0) + ' kg vertical'));
      out.push('');
      out.push(sub('Speed and timing at ' + nf(flow, 0) + ' L/min'));
      out.push(kvv('Extend speed', nf(speedExt * 1000, 1) + ' mm/s  (' + nf(speedExt * 60, 2) + ' m/min)'));
      out.push(kvv('Retract speed', nf(speedRet * 1000, 1) + ' mm/s'));
      out.push(kvv('Full stroke out', nf(timeExt, 2) + ' s  (' + nf(stroke, 0) + ' mm)'));
      out.push(kvv('Full stroke back', nf(timeRet, 2) + ' s'));
      out.push(kvv('Cycle time', nf(timeExt + timeRet, 2) + ' s'));
      out.push(kvv('Hydraulic power', nf(power, 2) + ' kW  (' + nf(power / 0.7457, 1) + ' hp)'));
      out.push('');
      out.push(sub('Force at other pressures'));
      out.push(table([['Pressure', 'Push (kN)', 'Pull (kN)']].concat([50, 100, 150, 200, 250, 300].map((pb) => [
        pb + ' bar', nf(pb * 100000 * aBore * eff / 1000, 1), nf(pb * 100000 * aAnnulus * eff / 1000, 1)
      ])), [-11, -12, -12]));
      out.push('');
      out.push('Force = pressure x area; speed = flow / area. A larger rod gives more retract speed but less pull force.');
      if (pBar > 250) out.push('Above 250 bar, specify hoses, seals and tube wall for the full rating with a safety factor.');
      if (speedExt > 0.5) out.push('Extend speed above 500 mm/s risks cavitation on the rod side - size the return line generously.');
      return out.join('\n');
    }
  });

  add({
    id: 'ideal-gas-law-calculator',
    name: 'Ideal Gas Law Calculator',
    group: 'Physics Calculators',
    desc: 'Solves PV = nRT for whichever variable you leave blank, in kPa, litres, kelvin and moles.',
    fields: [
      S('solve', 'Solve for', 'Pressure', ['Pressure', 'Volume', 'Temperature', 'Moles']),
      F('p', 'Pressure (kPa)', 101.325),
      F('vol', 'Volume (L)', 24.5),
      F('t', 'Temperature (deg C)', 25),
      F('mol', 'Amount (mol)', 1),
      F('mm', 'Gas molar mass (g/mol)', 28.97)
    ],
    run(v) {
      const solve = sv(v.solve, 'Pressure');
      const p = clamp(num(v.p, 101.325), 0.0001, 1e7);
      const vol = clamp(num(v.vol, 24.5), 0.0001, 1e9);
      const tc = clamp(num(v.t, 25), -272.9, 5000);
      const mol = clamp(num(v.mol, 1), 1e-9, 1e6);
      const mm = clamp(num(v.mm, 28.97), 0.1, 1000);
      const R = 8.314462618;
      const T = tc + 273.15;
      let pOut = p * 1000, vOut = vol / 1000, tOut = T, nOut = mol;
      if (solve === 'Pressure') pOut = nOut * R * tOut / vOut;
      else if (solve === 'Volume') vOut = nOut * R * tOut / pOut;
      else if (solve === 'Temperature') tOut = pOut * vOut / (nOut * R);
      else nOut = pOut * vOut / (R * tOut);
      const pKpa = pOut / 1000;
      const vL = vOut * 1000;
      const tC = tOut - 273.15;
      const mass = nOut * mm;
      const density = mass / 1000 / vOut;
      const stpMol = 22.414;
      const atStp = vL / stpMol;
      const out = [];
      out.push(head('IDEAL GAS LAW  PV = nRT'));
      out.push(kvv('Solving for', solve.toLowerCase()));
      out.push('');
      out.push(sub('State'));
      out.push(kvv('Pressure', nf(pKpa, 4) + ' kPa  (' + nf(pKpa / 101.325, 4) + ' atm, ' + nf(pKpa * 0.145038, 3) + ' psi)'));
      out.push(kvv('Volume', nf(vL, 4) + ' L  (' + nf(vOut, 6) + ' m^3)'));
      out.push(kvv('Temperature', nf(tC, 2) + ' deg C  (' + nf(tOut, 2) + ' K)'));
      out.push(kvv('Amount', nf(nOut, 6) + ' mol'));
      out.push(kvv('Mass (M = ' + nf(mm, 2) + ' g/mol)', nf(mass, 4) + ' g'));
      out.push(kvv('Density', nf(density, 4) + ' kg/m^3'));
      out.push(kvv('Molar volume', nf(vL / Math.max(1e-9, nOut), 3) + ' L/mol'));
      out.push('');
      out.push(sub('Checks'));
      out.push(kvv('P x V', nf(pKpa * vL, 4) + ' kPa.L'));
      out.push(kvv('n x R x T', nf(nOut * R * tOut, 4) + ' kPa.L'));
      out.push(kvv('Gas volume at STP', nf(atStp, 4) + ' L'));
      out.push(kvv('Molecules', nf(nOut * 6.02214076e23, 4)));
      out.push('');
      out.push(sub('Same gas at other temperatures (volume free to change)'));
      out.push(table([['Temp (C)', 'Temp (K)', 'Volume (L)', 'Pressure']].concat([-50, 0, 25, 50, 100, 200].map((tt) => {
        const tk = tt + 273.15;
        if (solve === 'Temperature') return [nf(tt, 0), nf(tk, 1), nf(vL, 2), nf(pKpa, 2)];
        return [nf(tt, 0), nf(tk, 1), nf(nOut * R * tk / pOut * 1000, 2), nf(pKpa, 2)];
      })), [-9, -10, -12, -13]));
      out.push('');
      out.push('Ideal gas assumes no molecular volume and no attraction; real gases deviate near condensation and above 10 bar.');
      if (pKpa > 10000) out.push('Above about 100 bar use a compressibility factor Z: real pressure runs higher than this predicts.');
      if (tC < -200) out.push('Very low temperature: check the gas has not liquefied.');
      return out.join('\n');
    }
  });

  add({
    id: 'inclined-plane-calculator',
    name: 'Inclined Plane Calculator',
    group: 'Physics Calculators',
    desc: 'Ramp forces, friction, acceleration, mechanical advantage and efficiency for a load on a slope.',
    fields: [
      F('m', 'Load mass (kg)', 200),
      F('ang', 'Incline angle (degrees)', 20),
      F('len', 'Ramp length (m)', 5),
      F('mu', 'Friction coefficient', 0.15),
      F('push', 'Applied force up the ramp (N)', 900)
    ],
    run(v) {
      const m = clamp(num(v.m, 200), 0.001, 1e6);
      const ang = clamp(num(v.ang, 20), 0, 89);
      const len = clamp(num(v.len, 5), 0.01, 1000);
      const mu = clamp(num(v.mu, 0.15), 0, 5);
      const push = clamp(num(v.push, 900), 0, 1e7);
      const th = rad(ang);
      const w = m * G0;
      const height = len * Math.sin(th);
      const base = len * Math.cos(th);
      const normal = w * Math.cos(th);
      const along = w * Math.sin(th);
      const friction = mu * normal;
      const forceUp = along + friction;
      const netUp = push - forceUp;
      const accel = netUp / m;
      const work = push * len;
      const useful = w * height;
      const idealMA = 1 / Math.max(0.0001, Math.sin(th));
      const actualMA = w / Math.max(0.0001, forceUp);
      const eff = clamp(useful / Math.max(0.0001, work), 0, 1);
      const out = [];
      out.push(head('INCLINED PLANE'));
      out.push(kvv('Load', nf(m, 2) + ' kg  (weight ' + nf(w, 1) + ' N)'));
      out.push(kvv('Ramp', nf(len, 2) + ' m long at ' + nf(ang, 1) + ' deg'));
      out.push(kvv('Geometry', 'rise ' + nf(height, 2) + ' m, run ' + nf(base, 2) + ' m'));
      out.push('');
      out.push(sub('Forces'));
      out.push(kvv('Normal force', nf(normal, 1) + ' N'));
      out.push(kvv('Component along ramp', nf(along, 1) + ' N'));
      out.push(kvv('Friction', nf(friction, 1) + ' N'));
      out.push(kvv('Hold it steady', nf(Math.max(0, along - friction), 1) + ' N'));
      out.push(kvv('Push it up at constant speed', nf(forceUp, 1) + ' N'));
      out.push(kvv('Slide it down at steady speed', nf(Math.max(0, along - friction), 1) + ' N'));
      out.push('');
      out.push(sub('With ' + nf(push, 0) + ' N applied up the ramp'));
      out.push(kvv('Net force', nf(netUp, 1) + ' N'));
      out.push(kvv('Acceleration', nf(accel, 3) + ' m/s^2'));
      out.push(kvv('Time to cover the ramp', netUp > 0 ? nf(Math.sqrt(2 * len / accel), 2) + ' s from rest' : 'will not move up - static friction wins'));
      out.push(kvv('Speed at the top', netUp > 0 ? nf(Math.sqrt(2 * accel * len), 2) + ' m/s' : '0'));
      out.push('');
      out.push(sub('Mechanical advantage'));
      out.push(kvv('Ideal MA', nf(idealMA, 3) + ':1  (1 / sin theta)'));
      out.push(kvv('Actual MA with friction', nf(actualMA, 3) + ':1'));
      out.push(kvv('Efficiency', pct(eff, 1) + '  ' + bar(eff)));
      out.push(kvv('Work in / work out', nf(work, 0) + ' J in, ' + nf(useful, 0) + ' J useful'));
      out.push(kvv('Energy lost to friction', nf(Math.max(0, work - useful), 0) + ' J'));
      out.push('');
      out.push(sub('Angle comparison at ' + nf(len, 1) + ' m length'));
      out.push(table([['Angle', 'Rise', 'Along ramp', 'Friction', 'Push up']].concat([5, 10, 15, 20, 30, 45].map((a) => {
        const t2 = rad(a);
        return [a + ' deg', nf(len * Math.sin(t2), 2) + ' m', nf(w * Math.sin(t2), 0) + ' N', nf(mu * w * Math.cos(t2), 0) + ' N', nf(w * Math.sin(t2) + mu * w * Math.cos(t2), 0) + ' N'];
      })), [-8, -9, -12, -11, -11]));
      out.push('');
      out.push('A ramp trades force for distance: the shallower the angle, the easier the push but the longer the travel.');
      if (ang >= 45) out.push('At 45 deg or more the ramp saves little effort - consider a hoist or pulley.');
      return out.join('\n');
    }
  });

  add({
    id: 'kepler-s-third-law-calculator',
    name: "Kepler's Third Law Calculator",
    group: 'Physics Calculators',
    desc: 'Orbital period or semi-major axis for any central body, with orbital speed and a planet comparison table.',
    fields: [
      S('body', 'Central body', 'Sun', ['Sun', 'Earth', 'Jupiter', 'Mars', 'Moon', 'Custom']),
      S('mode', 'Solve for', 'Period from semi-major axis', ['Period from semi-major axis', 'Semi-major axis from period']),
      F('a', 'Semi-major axis (km)', 149597870.7),
      F('per', 'Orbital period (days)', 365.256),
      F('mu', 'Custom GM (m^3/s^2)', 3.986004418e14)
    ],
    run(v) {
      const body = sv(v.body, 'Sun');
      const mode = sv(v.mode, 'Period from semi-major axis');
      const aIn = Math.abs(num(v.a, 149597870.7));
      const perIn = Math.abs(num(v.per, 365.256));
      const muMap = { 'Sun': 1.32712440018e20, 'Earth': 3.986004418e14, 'Jupiter': 1.26686534e17, 'Mars': 4.282837e13, 'Moon': 4.9048695e12 };
      const mu = body === 'Custom' ? Math.max(1, num(v.mu, 3.986004418e14)) : (muMap[body] || 1.32712440018e20);
      let aM, periodS;
      if (mode.indexOf('Period') === 0) {
        aM = clamp(aIn, 1, 1e15) * 1000;
        periodS = 2 * Math.PI * Math.sqrt(Math.pow(aM, 3) / mu);
      } else {
        periodS = clamp(perIn, 0.0001, 1e12) * 86400;
        aM = Math.cbrt(mu * Math.pow(periodS, 2) / (4 * Math.PI * Math.PI));
      }
      const aKm = aM / 1000;
      const aAu = aKm / 149597870.7;
      const vOrb = Math.sqrt(mu / aM);
      const tDays = periodS / 86400;
      const tYears = tDays / 365.25;
      const out = [];
      out.push(head("KEPLER'S THIRD LAW  T^2 = 4 pi^2 a^3 / GM"));
      out.push(kvv('Central body', body + '  (GM = ' + nf(mu, 6) + ' m^3/s^2)'));
      out.push(kvv('Solving for', mode.toLowerCase()));
      out.push('');
      out.push(sub('Orbit'));
      out.push(kvv('Semi-major axis', nf(aKm, 0) + ' km'));
      out.push(kvv('In AU', nf(aAu, 4) + ' AU'));
      out.push(kvv('In Earth radii', nf(aKm / 6371, 2) + ' R_E'));
      out.push(kvv('Orbital period', nf(tDays, 4) + ' days'));
      out.push(kvv('In years', nf(tYears, 4) + ' yr'));
      out.push(kvv('In seconds', nf(periodS, 6) + ' s'));
      out.push(kvv('Mean orbital speed', nf(vOrb / 1000, 4) + ' km/s'));
      out.push(kvv('Speed at perihelion x1.1', nf(vOrb / 1000 * 1.1, 3) + ' km/s (elliptical orbits vary)'));
      out.push('');
      out.push(sub('T^2 / a^3 check'));
      out.push(kvv('T^2', nf(tYears * tYears, 4) + ' yr^2'));
      out.push(kvv('a^3', nf(aAu * aAu * aAu, 4) + ' AU^3'));
      out.push(kvv('Ratio (1.000 for the Sun)', nf(tYears * tYears / Math.max(1e-9, aAu * aAu * aAu), 4)));
      out.push('');
      out.push(sub('Solar system comparison'));
      out.push(table([['Body', 'a (AU)', 'a^1.5', 'Period (yr)', 'Speed km/s']].concat([
        ['Mercury', 0.387], ['Venus', 0.723], ['Earth', 1.0], ['Mars', 1.524], ['Jupiter', 5.203], ['Saturn', 9.537], ['Uranus', 19.19], ['Neptune', 30.07]
      ].map(([nm2, au]) => {
        const am = au * 149597870.7 * 1000;
        const tt = 2 * Math.PI * Math.sqrt(Math.pow(am, 3) / muMap.Sun) / 31557600;
        return [nm2, nf(au, 3), nf(Math.pow(au, 1.5), 3), nf(tt, 3), nf(Math.sqrt(muMap.Sun / am) / 1000, 2)];
      })), [-10, -9, -8, -12, -11]));
      out.push('');
      out.push('Both bodies orbit the barycentre; for a satellite much lighter than its planet this point-mass form is exact enough.');
      if (aKm < 6500) out.push('Semi-major axis below the surface: the orbit would intersect the body.');
      return out.join('\n');
    }
  });

  add({
    id: 'kinematics-calculator',
    name: 'Kinematics Calculator',
    group: 'Physics Calculators',
    desc: 'Solves uniform-acceleration motion for velocity, displacement, time or acceleration and checks the equations of motion.',
    fields: [
      S('mode', 'Solve for', 'Displacement from u, a, t', ['Final velocity from u, a, t', 'Displacement from u, a, t', 'Time to reach a final velocity', 'Acceleration from u, v, t', 'Final velocity from u, a, s']),
      F('u', 'Initial velocity u (m/s)', 0),
      F('v', 'Final velocity v (m/s)', 20),
      F('a', 'Acceleration a (m/s^2)', 2),
      F('t', 'Time t (s)', 10),
      F('s', 'Displacement s (m)', 100)
    ],
    run(v) {
      const mode = sv(v.mode, 'Displacement from u, a, t');
      const u = num(v.u, 0);
      let a = num(v.a, 2);
      let t = Math.max(0, num(v.t, 10));
      let vv = num(v.v, 20);
      let s = num(v.s, 100);
      let solvedLabel = '';
      if (mode.indexOf('Final velocity from u, a, t') === 0) { vv = u + a * t; s = u * t + 0.5 * a * t * t; solvedLabel = 'final velocity'; }
      else if (mode.indexOf('Displacement') === 0) { s = u * t + 0.5 * a * t * t; vv = u + a * t; solvedLabel = 'displacement'; }
      else if (mode.indexOf('Time') === 0) {
        t = a !== 0 ? (vv - u) / a : 0;
        if (t < 0) t = Math.abs(t);
        s = u * t + 0.5 * a * t * t;
        solvedLabel = 'time';
      } else if (mode.indexOf('Acceleration') === 0) {
        a = t > 0 ? (vv - u) / t : 0;
        s = u * t + 0.5 * a * t * t;
        solvedLabel = 'acceleration';
      } else {
        const denom = 2 * Math.max(0.0001, Math.abs(s));
        a = (vv * vv - u * u) / denom;
        t = a !== 0 ? (vv - u) / a : 0;
        solvedLabel = 'final velocity from distance';
      }
      const sCheck = u * t + 0.5 * a * t * t;
      const vCheck = Math.sqrt(Math.max(0, u * u + 2 * a * s));
      const avg = safeDiv(u + vv, 2, u);
      const out = [];
      out.push(head('KINEMATICS (CONSTANT ACCELERATION)'));
      out.push(kvv('Solving for', solvedLabel));
      out.push('');
      out.push(sub('Motion'));
      out.push(kvv('Initial velocity u', nf(u, 3) + ' m/s'));
      out.push(kvv('Final velocity v', nf(vv, 3) + ' m/s'));
      out.push(kvv('Acceleration a', nf(a, 3) + ' m/s^2'));
      out.push(kvv('Time t', nf(t, 3) + ' s'));
      out.push(kvv('Displacement s', nf(s, 3) + ' m'));
      out.push(kvv('Average velocity', nf(avg, 3) + ' m/s'));
      out.push('');
      out.push(sub('Three equations of motion'));
      out.push(kvv('v = u + at', nf(u, 2) + ' + ' + nf(a, 2) + ' x ' + nf(t, 2) + ' = ' + nf(u + a * t, 3)));
      out.push(kvv('s = ut + 1/2 at^2', nf(sCheck, 3) + ' m'));
      out.push(kvv('v^2 = u^2 + 2as', nf(vCheck, 3) + ' m/s'));
      out.push(kvv('Consistency', Math.abs(vCheck - Math.abs(vv)) < Math.max(0.05, Math.abs(vv) * 0.02) ? 'all three agree' : 'inputs are not fully self-consistent'));
      out.push('');
      out.push(sub('Motion over time'));
      const steps = [0.2, 0.4, 0.6, 0.8, 1].map((f) => f * t).filter((x) => x > 0);
      out.push(table([['t (s)', 'v (m/s)', 's (m)']].concat(steps.map((x) => [
        nf(x, 2), nf(u + a * x, 2), nf(u * x + 0.5 * a * x * x, 2)
      ])), [-8, -10, -10]));
      out.push('');
      out.push('Uniform acceleration only: real vehicles and projectiles change acceleration with drag, gearing and gradient.');
      if (a < 0 && u > 0) out.push('Deceleration case: the object stops at t = ' + nf(u / Math.abs(a), 2) + ' s after ' + nf(u * u / (2 * Math.abs(a)), 2) + ' m.');
      return out.join('\n');
    }
  });

  add({
    id: 'kinetic-energy-calculator',
    name: 'Kinetic Energy Calculator',
    group: 'Physics Calculators',
    desc: 'Kinetic energy in joules, calories and TNT grams, plus momentum and the force needed to stop the mass.',
    fields: [
      F('m', 'Mass (kg)', 1200),
      F('v', 'Speed (m/s)', 25),
      F('d', 'Stopping distance (m)', 40)
    ],
    run(v) {
      const m = clamp(num(v.m, 1200), 0.000001, 1e9);
      const vv = Math.abs(num(v.v, 25));
      const d = clamp(num(v.d, 40), 0.001, 1e6);
      const ke = 0.5 * m * vv * vv;
      const p = m * vv;
      const force = ke / d;
      const accel = vv * vv / (2 * d);
      const cal = ke / 4.184;
      const tntG = ke / 4184;
      const kwh = ke / 3.6e6;
      const time = vv > 0 ? 2 * d / vv : 0;
      const out = [];
      out.push(head('KINETIC ENERGY'));
      out.push(kvv('Mass', nf(m, 3) + ' kg'));
      out.push(kvv('Speed', nf(vv, 3) + ' m/s  (' + nf(vv * 3.6, 1) + ' km/h)'));
      out.push('');
      out.push(sub('Energy'));
      out.push(kvv('Kinetic energy', grp(ke, 2) + ' J  (' + nf(ke / 1000, 3) + ' kJ)'));
      out.push(kvv('In calories', nf(cal, 2) + ' cal'));
      out.push(kvv('In watt-hours', nf(kwh * 1000, 3) + ' Wh'));
      out.push(kvv('In TNT equivalent', nf(tntG, 4) + ' g of TNT'));
      out.push(kvv('Momentum', grp(p, 2) + ' kg m/s'));
      out.push('');
      out.push(sub('Stopping it in ' + nf(d, 2) + ' m'));
      out.push(kvv('Average force needed', grp(force, 1) + ' N  (' + nf(force / 1000, 2) + ' kN)'));
      out.push(kvv('Deceleration', nf(accel, 2) + ' m/s^2  (' + nf(accel / G0, 2) + ' g)'));
      out.push(kvv('Stopping time', nf(time, 3) + ' s'));
      out.push(kvv('Power dissipated', nf(ke / Math.max(0.0001, time) / 1000, 1) + ' kW'));
      out.push('');
      out.push(sub('Energy versus speed'));
      out.push(table([['Speed', 'km/h', 'Energy (kJ)', 'vs now']].concat([5, 10, 20, 25, 40, 60, 80].map((sp) => {
        const e2 = 0.5 * m * sp * sp;
        return [nf(sp, 0) + ' m/s', nf(sp * 3.6, 0), nf(e2 / 1000, 1), nf(e2 / Math.max(0.001, ke), 2) + 'x'];
      })), [-9, -7, -12, -8]));
      out.push('');
      out.push('Kinetic energy rises with the square of speed: doubling speed needs four times the braking energy and distance.');
      if (accel / G0 > 1) out.push('Deceleration above 1 g is more than most unrestrained occupants or cargo can take safely.');
      return out.join('\n');
    }
  });

  add({
    id: 'lens-equation-calculator',
    name: 'Lens Equation Calculator',
    group: 'Physics Calculators',
    desc: 'Thin-lens image distance, magnification and image size for any focal length and subject distance.',
    fields: [
      F('f', 'Focal length (mm)', 50),
      F('do', 'Object distance (mm)', 3000),
      F('ho', 'Object height (mm)', 100),
      S('type', 'Element', 'Converging lens (positive f)', ['Converging lens (positive f)', 'Diverging lens (negative f)', 'Concave mirror', 'Convex mirror'])
    ],
    run(v) {
      const type = sv(v.type, 'Converging lens (positive f)');
      const fIn = Math.abs(num(v.f, 50)) || 50;
      const f = type.indexOf('Diverging') === 0 || type.indexOf('Convex mirror') === 0 ? -fIn : fIn;
      const dObj = clamp(num(v.do, 3000), 0.1, 1e7);
      const hObj = clamp(num(v.ho, 100), 0.001, 1e6);
      const inv = 1 / f - 1 / dObj;
      const dImg = Math.abs(inv) > 1e-12 ? 1 / inv : Infinity;
      const m = dImg === Infinity ? Infinity : -dImg / dObj;
      const hImg = m === Infinity ? Infinity : hObj * Math.abs(m);
      const real = Number.isFinite(dImg) && dImg > 0;
      const fov = 2 * deg(Math.atan(hObj / (2 * dObj)));
      const lensPower = 1000 / f;
      const out = [];
      out.push(head('LENS / MIRROR EQUATION'));
      out.push(kvv('Element', type));
      out.push(kvv('Focal length', (f >= 0 ? '+' : '') + nf(f, 2) + ' mm  (' + nf(lensPower, 2) + ' dioptre)'));
      out.push(kvv('Object distance', nf(dObj, 1) + ' mm  (' + nf(dObj / 1000, 3) + ' m)'));
      out.push(kvv('Object height', nf(hObj, 2) + ' mm'));
      out.push('');
      out.push(sub('Image'));
      out.push(kvv('Image distance', dImg === Infinity ? 'at infinity (parallel rays)' : nf(dImg, 2) + ' mm  (' + nf(dImg / 1000, 3) + ' m)'));
      out.push(kvv('Image type', dImg === Infinity ? 'none formed at a finite distance' : real ? 'real - can be projected on a screen' : 'virtual - seen through the element, same side as the object'));
      out.push(kvv('Magnification', m === Infinity ? 'infinite' : nf(m, 4) + 'x'));
      out.push(kvv('Image orientation', m < 0 ? 'inverted' : 'upright'));
      out.push(kvv('Image height', hImg === Infinity ? 'infinite' : nf(hImg, 2) + ' mm'));
      out.push(kvv('Image size change', hImg === Infinity ? 'unbounded' : pct(Math.abs(m), 1)));
      out.push('');
      out.push(sub('Working distances'));
      out.push(kvv('Object to image', Number.isFinite(dImg) ? nf(dObj + dImg, 1) + ' mm' : 'no finite position (image at infinity)'));
      out.push(kvv('Magnification limit at 1:1', nf(2 * Math.abs(f), 1) + ' mm object and image distance (4f total)'));
      out.push(kvv('Field of view at the object', nf(fov, 2) + ' deg for this object height'));
      out.push(kvv('Focus beyond infinity', dObj > Math.abs(f) * 1000 ? 'yes, object is far compared with f - near the focal-plane limit' : 'no, close focus'));
      out.push('');
      out.push(sub('Image distance across subject distances'));
      out.push(table([['Object (mm)', 'Image (mm)', 'Mag', 'Type']].concat([Math.abs(f) * 1.1, Math.abs(f) * 1.5, Math.abs(f) * 2, Math.abs(f) * 3, Math.abs(f) * 5, Math.abs(f) * 10].map((dd) => {
        const iv = 1 / f - 1 / dd;
        const di = Math.abs(iv) > 1e-12 ? 1 / iv : Infinity;
        const mm2 = Number.isFinite(di) ? -di / dd : Infinity;
        return [nf(dd, 0), Number.isFinite(di) ? nf(di, 0) : 'infinity', Number.isFinite(mm2) ? nf(mm2, 3) : 'infinite', Number.isFinite(di) && di > 0 ? 'real' : 'virtual'];
      })), [-11, -14, -9, -9]));
      out.push('');
      out.push('Thin-lens approximation: 1/f = 1/do + 1/di, with magnification m = -di/do. Real lenses add aberrations and principal-plane offsets.');
      if (Math.abs(dObj - Math.abs(f)) < 0.01) out.push('Object at the focal point: the emergent rays are parallel and no image forms.');
      return out.join('\n');
    }
  });

  add({
    id: 'magnetic-field-of-wire-calculator',
    name: 'Magnetic Field of Wire Calculator',
    group: 'Physics Calculators',
    desc: 'Field around a straight current-carrying wire or at the centre of a coil, in tesla, microtesla and gauss.',
    fields: [
      F('i', 'Current (A)', 10),
      F('r', 'Distance from wire (cm)', 5),
      F('n', 'Turns (for coil / solenoid)', 100),
      F('rad', 'Coil radius (cm)', 5),
      F('len', 'Solenoid length (cm)', 20),
      S('med', 'Core', 'Air / vacuum', ['Air / vacuum', 'Iron core (x200)', 'Ferrite core (x50)', 'Aluminium (non-magnetic)'])
    ],
    run(v) {
      const i = clamp(num(v.i, 10), 0, 1e6);
      const rCm = clamp(num(v.r, 5), 0.01, 1e6);
      const turns = clamp(Math.round(num(v.n, 100)), 1, 1e6);
      const coilR = clamp(num(v.rad, 5), 0.01, 1e5) / 100;
      const lenCm = clamp(num(v.len, 20), 0.1, 1e6);
      const med = sv(v.med, 'Air / vacuum');
      const muR = { 'Air / vacuum': 1, 'Iron core (x200)': 200, 'Ferrite core (x50)': 50, 'Aluminium (non-magnetic)': 1 }[med] || 1;
      const mu0 = 4 * Math.PI * 1e-7;
      const r = rCm / 100;
      const Bwire = mu0 * muR * i / (2 * Math.PI * r);
      const Bloop = mu0 * muR * turns * i / (2 * coilR);
      const Bsol = mu0 * muR * turns * i / (lenCm / 100);
      const earth = 50e-6;
      const toG = (t) => t * 1e4;
      const out = [];
      out.push(head('MAGNETIC FIELD OF A CURRENT'));
      out.push(kvv('Current', nf(i, 3) + ' A'));
      out.push(kvv('Core', med + '  (relative permeability ' + nf(muR, 0) + ')'));
      out.push(kvv('Distance from wire', nf(rCm, 2) + ' cm'));
      out.push('');
      out.push(sub('Straight wire'));
      out.push(kvv('Field strength B', nf(Bwire, 6) + ' T'));
      out.push(kvv('In microtesla', nf(Bwire * 1e6, 3) + ' uT'));
      out.push(kvv('In gauss', nf(toG(Bwire), 4) + ' G'));
      out.push(kvv('Compare to Earth field', nf(Bwire / earth, 2) + 'x  (Earth ~50 uT)'));
      out.push(kvv('Direction', 'Circles the wire: right-hand grip rule with the thumb along conventional current'));
      out.push('');
      out.push(sub('Coil and solenoid'));
      out.push(kvv('At the centre of ' + turns + ' turns, R = ' + nf(coilR * 100, 1) + ' cm', nf(Bloop * 1e6, 3) + ' uT  (' + nf(toG(Bloop), 3) + ' G)'));
      out.push(kvv('Solenoid, length ' + nf(lenCm, 1) + ' cm', nf(Bsol * 1e6, 3) + ' uT  (' + nf(toG(Bsol), 3) + ' G)'));
      out.push(kvv('Turns per metre', nf(turns / (lenCm / 100), 0)));
      out.push('');
      out.push(sub('Field versus distance from the wire'));
      out.push(table([['Distance', 'B (uT)', 'B (G)', 'x Earth']].concat([1, 2, 5, 10, 20, 50, 100].map((cm) => {
        const b2 = mu0 * muR * i / (2 * Math.PI * (cm / 100));
        return [cm + ' cm', nf(b2 * 1e6, 3), nf(toG(b2), 4), nf(b2 / earth, 2)];
      })), [-10, -12, -10, -9]));
      out.push('');
      out.push(sub('Ampacity sanity check'));
      out.push(kvv('Copper wire for ' + nf(i, 1) + ' A', nf(Math.sqrt(i / 4) * 1.0, 2) + ' mm^2 suggested (about 4 A/mm^2)'));
      out.push(kvv('Field at 1 m', nf(mu0 * i / (2 * Math.PI), 3) + ' uT per amp-turn'));
      out.push('');
      out.push('B = mu0 I / (2 pi r) for a long straight wire; the field falls off as 1/r, faster than a magnet but slower than a dipole.');
      if (Bwire > 1) out.push('Fields above about 1 T need superconducting coils or an iron circuit - air cores cannot get there at this current.');
      if (i > 100) out.push('High current: check conductor heating and keep magnetic storage (phones, watches) clear.');
      return out.join('\n');
    }
  });

  add({
    id: 'mechanical-advantage-calculator',
    name: 'Mechanical Advantage Calculator',
    group: 'Physics Calculators',
    desc: 'Actual and ideal mechanical advantage, efficiency and effort for levers, pulleys, ramps and screws.',
    fields: [
      S('machine', 'Machine', 'Lever', ['Lever', 'Pulley system', 'Inclined plane', 'Wheel and axle', 'Screw jack', 'Wedge']),
      F('load', 'Load (N)', 500),
      F('effort', 'Effort applied (N)', 120),
      F('ed', 'Effort distance (m)', 2),
      F('ld', 'Load distance (m)', 0.4)
    ],
    run(v) {
      const machine = sv(v.machine, 'Lever');
      const load = clamp(num(v.load, 500), 0.001, 1e7);
      const effort = clamp(num(v.effort, 120), 0.001, 1e7);
      const ed = clamp(num(v.ed, 2), 0.0001, 1e5);
      const ld = clamp(num(v.ld, 0.4), 0.0001, 1e5);
      const maActual = load / effort;
      const maIdeal = ed / ld;
      const eff = clamp(maActual / maIdeal, 0, 1);
      const workIn = effort * ed;
      const workOut = load * ld;
      const velocityRatio = ed / ld;
      const effortNeeded = load / Math.max(0.0001, maIdeal * eff);
      const out = [];
      out.push(head('MECHANICAL ADVANTAGE'));
      out.push(kvv('Machine', machine));
      out.push(kvv('Load', nf(load, 1) + ' N  (' + nf(load / G0, 1) + ' kg equivalent)'));
      out.push(kvv('Effort', nf(effort, 1) + ' N'));
      out.push('');
      out.push(sub('Advantage'));
      out.push(kvv('Actual MA (load / effort)', nf(maActual, 3) + ':1'));
      out.push(kvv('Ideal MA (effort dist / load dist)', nf(maIdeal, 3) + ':1'));
      out.push(kvv('Velocity ratio', nf(velocityRatio, 3)));
      out.push(kvv('Efficiency', pct(eff, 1) + '  ' + bar(eff)));
      out.push(kvv('Force multiplication', nf(maActual, 2) + 'x, distance penalty ' + nf(velocityRatio, 2) + 'x'));
      out.push('');
      out.push(sub('Work'));
      out.push(kvv('Work in', nf(workIn, 1) + ' J'));
      out.push(kvv('Work out', nf(workOut, 1) + ' J'));
      out.push(kvv('Lost to friction', nf(Math.max(0, workIn - workOut), 1) + ' J'));
      out.push(kvv('Effort needed for this load', nf(effortNeeded, 1) + ' N at ' + pct(eff, 0) + ' efficiency'));
      out.push(kvv('Maximum load at this effort', nf(effort * maIdeal * eff, 0) + ' N'));
      out.push('');
      out.push(sub('Typical advantage by machine'));
      out.push(table([['Machine', 'Ideal MA', 'Efficiency', 'Trade-off']].concat([
        ['First-class lever', 'effort arm / load arm', '90-98%', 'long arm, short travel'],
        ['Single fixed pulley', '1', '95%', 'changes direction only'],
        ['Movable pulley (2 ropes)', '2', '90%', 'twice the rope pulled'],
        ['Block and tackle (4 ropes)', '4', '85%', 'lots of rope'],
        ['Inclined plane 15 deg', '3.9', '70-90%', 'long ramp'],
        ['Screw jack', '2 pi L / pitch', '30-50%', 'slow lift, high load'],
        ['Wedge', 'length / thickness', '60-80%', 'impact force']
      ]), [-24, -18, -14, -22]));
      out.push('');
      out.push('MA multiplies force, never energy: whatever force you gain costs proportionally more distance.');
      if (eff > 1) out.push('Efficiency above 100% is impossible - recheck the load and effort numbers.');
      if (eff < 0.3) out.push('Under 30% efficiency, friction is eating most of the input: lubricate or realign the machine.');
      return out.join('\n');
    }
  });

  add({
    id: 'moment-of-inertia-calculator',
    name: 'Moment of Inertia Calculator',
    group: 'Physics Calculators',
    desc: 'Rotational inertia for rods, discs, spheres, hoops and plates, with radius of gyration and spin energy.',
    fields: [
      S('shape', 'Shape', 'Solid cylinder / disc', ['Solid cylinder / disc', 'Hollow cylinder (annulus)', 'Solid sphere', 'Hollow sphere (thin shell)', 'Rod about centre', 'Rod about end', 'Rectangular plate', 'Thin hoop']),
      F('m', 'Mass (kg)', 5),
      F('r', 'Radius (m)', 0.3),
      F('ri', 'Inner radius for annulus (m)', 0.15),
      F('len', 'Length (m)', 1),
      F('b', 'Second side for plate (m)', 0.4),
      F('rpm', 'Spin speed (rpm)', 3000)
    ],
    run(v) {
      const shape = sv(v.shape, 'Solid cylinder / disc');
      const m = clamp(num(v.m, 5), 0.000001, 1e7);
      const r = clamp(num(v.r, 0.3), 0.0001, 1e5);
      const ri = clamp(num(v.ri, 0.15), 0, r);
      const len = clamp(num(v.len, 1), 0.0001, 1e5);
      const b = clamp(num(v.b, 0.4), 0.0001, 1e5);
      const rpm = clamp(num(v.rpm, 3000), 0, 1e6);
      let I = 0, note = '';
      if (shape === 'Solid cylinder / disc') { I = 0.5 * m * r * r; note = 'I = 1/2 m r^2'; }
      else if (shape === 'Hollow cylinder (annulus)') { I = 0.5 * m * (r * r + ri * ri); note = 'I = 1/2 m (r1^2 + r2^2)'; }
      else if (shape === 'Solid sphere') { I = 0.4 * m * r * r; note = 'I = 2/5 m r^2'; }
      else if (shape === 'Hollow sphere (thin shell)') { I = 2 / 3 * m * r * r; note = 'I = 2/3 m r^2'; }
      else if (shape === 'Rod about centre') { I = m * len * len / 12; note = 'I = 1/12 m L^2'; }
      else if (shape === 'Rod about end') { I = m * len * len / 3; note = 'I = 1/3 m L^2'; }
      else if (shape === 'Rectangular plate') { I = m * (len * len + b * b) / 12; note = 'I = 1/12 m (a^2 + b^2)'; }
      else { I = m * r * r; note = 'I = m r^2'; }
      const k = Math.sqrt(I / m);
      const omega = rpm * 2 * Math.PI / 60;
      const ke = 0.5 * I * omega * omega;
      const L = I * omega;
      const alpha5 = 5 / I;
      const out = [];
      out.push(head('MOMENT OF INERTIA'));
      out.push(kvv('Shape', shape));
      out.push(kvv('Formula', note));
      out.push(kvv('Mass', nf(m, 3) + ' kg'));
      if (shape.indexOf('Rod') >= 0) out.push(kvv('Length', nf(len, 3) + ' m'));
      else if (shape === 'Rectangular plate') out.push(kvv('Sides', nf(len, 3) + ' x ' + nf(b, 3) + ' m'));
      else out.push(kvv('Radius', nf(r, 4) + ' m' + (shape.indexOf('annulus') >= 0 ? ', inner ' + nf(ri, 4) + ' m' : '')));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Moment of inertia', nf(I, 5) + ' kg m^2'));
      out.push(kvv('Radius of gyration', nf(k, 4) + ' m'));
      out.push(kvv('Mass x k^2 check', nf(m * k * k, 5) + ' kg m^2'));
      out.push(kvv('In lb ft^2', nf(I * 23.7304, 4)));
      out.push('');
      out.push(sub('Rotation at ' + nf(rpm, 0) + ' rpm'));
      out.push(kvv('Angular speed', nf(omega, 3) + ' rad/s'));
      out.push(kvv('Angular momentum', nf(L, 4) + ' kg m^2/s'));
      out.push(kvv('Rotational energy', nf(ke, 2) + ' J  (' + nf(ke / 1000, 3) + ' kJ)'));
      out.push(kvv('Torque for 5 rad/s^2', nf(alpha5, 3) + ' Nm'));
      out.push(kvv('Stored flywheel equivalent', nf(ke / 3.6e6, 6) + ' kWh'));
      out.push('');
      out.push(sub('Same mass, different shapes'));
      out.push(table([['Shape', 'Formula', 'I (kg m^2)']].concat([
        ['Thin hoop', 'm r^2', m * r * r],
        ['Solid disc', '0.5 m r^2', 0.5 * m * r * r],
        ['Solid sphere', '0.4 m r^2', 0.4 * m * r * r],
        ['Hollow sphere', '0.667 m r^2', 2 / 3 * m * r * r],
        ['Rod, centre', 'm L^2/12', m * len * len / 12],
        ['Rod, end', 'm L^2/3', m * len * len / 3]
      ].map(([nm2, fm2, val]) => [nm2, fm2, nf(val, 5)])), [-15, -12, -12]));
      out.push('');
      out.push('Mass further from the axis raises inertia with the square of the distance - that is why hollow sections resist rotation more per kilogram.');
      if (shape === 'Hollow cylinder (annulus)' && ri >= r) out.push('Inner radius must be smaller than the outer radius; the inner value was clamped.');
      return out.join('\n');
    }
  });

  add({
    id: 'momentum-calculator',
    name: 'Momentum Calculator',
    group: 'Physics Calculators',
    desc: 'Momentum, impulse and two-body collisions: elastic, perfectly inelastic or a combined mass.',
    fields: [
      F('m1', 'Mass 1 (kg)', 1200),
      F('v1', 'Velocity 1 (m/s)', 15),
      F('m2', 'Mass 2 (kg)', 800),
      F('v2', 'Velocity 2 (m/s)', -5),
      S('type', 'Collision', 'Perfectly inelastic (stick together)', ['Perfectly inelastic (stick together)', 'Elastic', 'Mass 2 stationary']),
      F('t', 'Collision duration (s)', 0.15)
    ],
    run(v) {
      const m1 = clamp(num(v.m1, 1200), 0.000001, 1e9);
      const v1 = num(v.v1, 15);
      let m2 = clamp(num(v.m2, 800), 0.000001, 1e9);
      let v2 = num(v.v2, -5);
      const type = sv(v.type, 'Perfectly inelastic (stick together)');
      const t = clamp(num(v.t, 0.15), 0.00001, 1000);
      if (type === 'Mass 2 stationary') v2 = 0;
      const p1 = m1 * v1, p2 = m2 * v2;
      const pTot = p1 + p2;
      const ke1 = 0.5 * m1 * v1 * v1, ke2 = 0.5 * m2 * v2 * v2;
      const keTot = ke1 + ke2;
      let v1f, v2f;
      if (type === 'Elastic') {
        v1f = ((m1 - m2) * v1 + 2 * m2 * v2) / (m1 + m2);
        v2f = ((m2 - m1) * v2 + 2 * m1 * v1) / (m1 + m2);
      } else {
        v1f = pTot / (m1 + m2);
        v2f = v1f;
      }
      const keAfter = 0.5 * m1 * v1f * v1f + 0.5 * m2 * v2f * v2f;
      const lost = keTot - keAfter;
      const impulse = m1 * (v1f - v1);
      const force = impulse / t;
      const out = [];
      out.push(head('MOMENTUM AND COLLISION'));
      out.push(kvv('Body 1', nf(m1, 2) + ' kg at ' + nf(v1, 2) + ' m/s'));
      out.push(kvv('Body 2', nf(m2, 2) + ' kg at ' + nf(v2, 2) + ' m/s'));
      out.push(kvv('Case', type));
      out.push('');
      out.push(sub('Before'));
      out.push(kvv('Momentum 1', nf(p1, 1) + ' kg m/s'));
      out.push(kvv('Momentum 2', nf(p2, 1) + ' kg m/s'));
      out.push(kvv('Total momentum', nf(pTot, 1) + ' kg m/s'));
      out.push(kvv('Kinetic energy', nf(keTot, 1) + ' J'));
      out.push('');
      out.push(sub('After'));
      out.push(kvv('Velocity 1', nf(v1f, 3) + ' m/s'));
      out.push(kvv('Velocity 2', nf(v2f, 3) + ' m/s'));
      out.push(kvv('Total momentum', nf(m1 * v1f + m2 * v2f, 1) + ' kg m/s  (conserved)'));
      out.push(kvv('Kinetic energy', nf(keAfter, 1) + ' J'));
      out.push(kvv('Energy lost', nf(Math.max(0, lost), 1) + ' J  (' + pct(clamp(lost / Math.max(1, keTot), 0, 1), 1) + ')'));
      out.push(kvv('Coefficient of restitution', type === 'Elastic' ? '1.00' : '0.00'));
      out.push('');
      out.push(sub('Impulse'));
      out.push(kvv('Impulse on body 1', nf(impulse, 1) + ' N s'));
      out.push(kvv('Average force over ' + nf(t, 3) + ' s', nf(force, 1) + ' N  (' + nf(force / 1000, 2) + ' kN)'));
      out.push(kvv('Peak-to-average factor', 'assume 2x for a crumple zone: ' + nf(force * 2 / 1000, 1) + ' kN'));
      out.push('');
      out.push(sub('Other collision types'));
      out.push(table([['Case', 'v1 after', 'v2 after', 'Energy lost %']].concat([
        ['Perfectly inelastic', pTot / (m1 + m2), pTot / (m1 + m2)],
        ['Elastic', ((m1 - m2) * v1 + 2 * m2 * v2) / (m1 + m2), ((m2 - m1) * v2 + 2 * m1 * v1) / (m1 + m2)],
        ['Body 2 stationary (inelastic)', (m1 * v1) / (m1 + m2), (m1 * v1) / (m1 + m2)]
      ].map(([nm2, a, b2]) => {
        const kk = 0.5 * m1 * a * a + 0.5 * m2 * b2 * b2;
        return [nm2, nf(a, 2) + ' m/s', nf(b2, 2) + ' m/s', nf(Math.max(0, 1 - kk / Math.max(1, keTot)) * 100, 1) + '%'];
      })), [-32, -12, -12, -13]));
      out.push('');
      out.push('Momentum is always conserved in a collision; kinetic energy is not - the loss becomes heat, sound and deformation.');
      if (type === 'Elastic' && lost < -0.001) out.push('A negative energy loss means the inputs break the elastic model - check the masses.');
      return out.join('\n');
    }
  });

  add({
    id: 'pendulum-period-calculator',
    name: 'Pendulum Period Calculator',
    group: 'Physics Calculators',
    desc: 'Pendulum period with the large-amplitude correction, seconds-pendulum length and energy at the swing.',
    fields: [
      F('len', 'Length (m)', 1),
      F('g', 'Gravity (m/s^2)', 9.80665),
      F('amp', 'Swing amplitude (degrees)', 10),
      F('m', 'Bob mass (kg)', 0.5)
    ],
    run(v) {
      const len = clamp(num(v.len, 1), 0.001, 1000);
      const g = clamp(num(v.g, 9.80665), 0.001, 1000);
      const amp = clamp(num(v.amp, 10), 0.1, 89);
      const m = clamp(num(v.m, 0.5), 0.000001, 1e6);
      const T0 = 2 * Math.PI * Math.sqrt(len / g);
      const th = rad(amp);
      const corr = 1 + th * th / 16 + 11 * Math.pow(th, 4) / 3072 + 173 * Math.pow(th, 6) / 737280;
      const T = T0 * corr;
      const freq = 1 / T;
      const height = len * (1 - Math.cos(th));
      const vMax = Math.sqrt(2 * g * height);
      const energy = m * g * height;
      const tension = m * g + m * vMax * vMax / len;
      const secondsLen = g * Math.pow(2 / (2 * Math.PI), 2);
      const out = [];
      out.push(head('SIMPLE PENDULUM'));
      out.push(kvv('Length', nf(len, 4) + ' m'));
      out.push(kvv('Gravity', nf(g, 3) + ' m/s^2'));
      out.push(kvv('Amplitude', nf(amp, 2) + ' deg'));
      out.push(kvv('Bob mass', nf(m, 3) + ' kg'));
      out.push('');
      out.push(sub('Period'));
      out.push(kvv('Small-angle period', nf(T0, 4) + ' s'));
      out.push(kvv('Large-amplitude factor', nf(corr, 5) + '  (+' + nf((corr - 1) * 100, 2) + '%)'));
      out.push(kvv('Actual period', nf(T, 4) + ' s'));
      out.push(kvv('Frequency', nf(freq, 4) + ' Hz  (' + nf(freq * 60, 2) + ' beats/min)'));
      out.push(kvv('Angular frequency', nf(2 * Math.PI / T, 4) + ' rad/s'));
      out.push('');
      out.push(sub('Swing energy'));
      out.push(kvv('Rise at full swing', nf(height * 100, 2) + ' cm'));
      out.push(kvv('Maximum speed at the bottom', nf(vMax, 4) + ' m/s'));
      out.push(kvv('Energy', nf(energy, 4) + ' J'));
      out.push(kvv('Tension at the bottom', nf(tension, 2) + ' N'));
      out.push(kvv('Tension at the top of the swing', nf(m * g * Math.cos(th), 2) + ' N'));
      out.push('');
      out.push(sub('Length for a chosen period'));
      out.push(kvv('Seconds pendulum (2 s)', nf(secondsLen, 4) + ' m  (' + nf(secondsLen * 100, 1) + ' cm)'));
      out.push(table([['Period', 'Length']].concat([0.5, 1, 1.5, 2, 3, 4].map((Tt) => [
        nf(Tt, 1) + ' s', nf(g * Math.pow(Tt / (2 * Math.PI), 2), 3) + ' m'
      ])), [-8, -10]));
      out.push('');
      out.push('Mass does not affect the period; length and gravity do. Keep amplitude under about 15 deg for the simple formula.');
      if (amp > 30) out.push('Above 30 deg the circular-error correction matters: the swing is noticeably slower than small-angle predicts.');
      return out.join('\n');
    }
  });

  add({
    id: 'photon-energy-calculator',
    name: 'Photon Energy Calculator',
    group: 'Physics Calculators',
    desc: 'Photon energy from wavelength or frequency in joules, electronvolts and per mole, with the light band named.',
    fields: [
      S('mode', 'Given', 'Wavelength', ['Wavelength', 'Frequency']),
      F('lam', 'Wavelength (nm)', 550),
      F('f', 'Frequency (THz)', 545)
    ],
    run(v) {
      const mode = sv(v.mode, 'Wavelength');
      const lamIn = clamp(num(v.lam, 550), 0.0001, 1e10);
      const fIn = clamp(num(v.f, 545), 0.000001, 1e12);
      const h = 6.62607015e-34;
      const c = 299792458;
      const eV = 1.602176634e-19;
      const NA = 6.02214076e23;
      const lamM = mode === 'Wavelength' ? lamIn * 1e-9 : c / (fIn * 1e12);
      const freq = c / lamM;
      const E = h * freq;
      const lamNm = lamM * 1e9;
      const band = lamNm < 0.01 ? 'gamma ray' : lamNm < 10 ? 'X-ray' : lamNm < 380 ? 'ultraviolet' : lamNm < 700 ? 'visible' : lamNm < 1000 ? 'near infrared' : lamNm < 1e6 ? 'infrared' : lamNm < 1e9 ? 'microwave' : 'radio';
      const colour = lamNm >= 380 && lamNm < 450 ? 'violet' : lamNm >= 450 && lamNm < 495 ? 'blue' : lamNm >= 495 && lamNm < 570 ? 'green' : lamNm >= 570 && lamNm < 590 ? 'yellow' : lamNm >= 590 && lamNm < 620 ? 'orange' : lamNm >= 620 && lamNm < 700 ? 'red' : '';
      const out = [];
      out.push(head('PHOTON ENERGY'));
      out.push(kvv('Given', mode.toLowerCase()));
      out.push('');
      out.push(sub('Photon properties'));
      out.push(kvv('Wavelength', nf(lamNm, 4) + ' nm  (' + nf(lamNm / 1000, 5) + ' um)'));
      out.push(kvv('Frequency', nf(freq / 1e12, 4) + ' THz'));
      out.push(kvv('Energy', nf(E, 6) + ' J'));
      out.push(kvv('Energy in eV', nf(E / eV, 4) + ' eV'));
      out.push(kvv('Energy per mole', nf(E * NA / 1000, 3) + ' kJ/mol'));
      out.push(kvv('Wavenumber', nf(1e7 / lamNm, 2) + ' cm^-1'));
      out.push(kvv('Photon momentum', nf(h / lamM, 6) + ' kg m/s'));
      out.push('');
      out.push(sub('Where it sits'));
      out.push(kvv('Region', band + (colour ? ' (' + colour + ')' : '')));
      out.push(kvv('Visible?', lamNm >= 380 && lamNm < 700 ? 'yes' : 'no'));
      out.push(kvv('Ionising?', E / eV > 10 ? 'yes, enough to ionise atoms' : 'no, below the 10 eV ionisation threshold'));
      out.push('');
      out.push(sub('Energy across the spectrum'));
      const wlFmt = (nm) => (nm < 1 ? nf(nm * 1000, 1) + ' pm' : nm < 1000 ? nf(nm, 0) + ' nm'
        : nm < 1e6 ? nf(nm / 1000, 1) + ' um' : nm < 1e7 ? nf(nm / 1e6, 1) + ' mm'
          : nm < 1e11 ? nf(nm / 1e9, 2) + ' m' : nf(nm / 1e12, 1) + ' km');
      const frFmt = (hz) => (hz >= 1e18 ? nf(hz / 1e18, 2) + ' EHz' : hz >= 1e15 ? nf(hz / 1e15, 2) + ' PHz'
        : hz >= 1e12 ? nf(hz / 1e12, 2) + ' THz' : hz >= 1e9 ? nf(hz / 1e9, 2) + ' GHz' : hz >= 1e6 ? nf(hz / 1e6, 2) + ' MHz' : nf(hz, 1) + ' Hz');
      out.push(table([['Region', 'Wavelength', 'Energy (eV)', 'Frequency']].concat([
        ['Gamma', 0.001], ['X-ray', 1], ['UV-C', 250], ['Visible green', 550], ['Red', 650], ['Near IR', 900], ['Thermal IR', 10000], ['Microwave', 1e6], ['Radio FM', 3e9]
      ].map(([nm2, wl]) => {
        const fr = c / (wl * 1e-9);
        const ev = h * fr / eV;
        return [nm2, wlFmt(wl), ev < 0.01 ? nf(ev, 6) : nf(ev, 3), frFmt(fr)];
      })), [-14, -12, -12, -13]));
      out.push('');
      out.push('E = hf = hc/lambda with h = 6.626e-34 J s: shorter wavelength means more energetic photons.');
      out.push('Photosynthesis needs about 1.8 eV (700 nm); a 550 nm green photon carries ' + nf((h * c / (550e-9)) / eV, 2) + ' eV.');
      return out.join('\n');
    }
  });

  add({
    id: 'potential-energy-calculator',
    name: 'Potential Energy Calculator',
    group: 'Physics Calculators',
    desc: 'Gravitational and spring potential energy, with the height needed to store a given amount of energy.',
    fields: [
      F('m', 'Mass (kg)', 70),
      F('h', 'Height (m)', 10),
      F('g', 'Gravity (m/s^2)', 9.80665),
      F('k', 'Spring constant (N/m)', 500),
      F('x', 'Spring compression (m)', 0.2)
    ],
    run(v) {
      const m = clamp(num(v.m, 70), 0.000001, 1e9);
      const h = num(v.h, 10);
      const g = clamp(num(v.g, 9.80665), 0.001, 1000);
      const k = clamp(num(v.k, 500), 0.001, 1e9);
      const x = Math.abs(num(v.x, 0.2));
      const peG = m * g * h;
      const peS = 0.5 * k * x * x;
      const total = peG + peS;
      const forceSpring = k * x;
      const heightFor1kwh = 3.6e6 / (m * g);
      const speedIfDropped = Math.sqrt(2 * Math.abs(peG) / m);
      const out = [];
      out.push(head('POTENTIAL ENERGY'));
      out.push(kvv('Mass', nf(m, 3) + ' kg'));
      out.push(kvv('Height', nf(h, 3) + ' m'));
      out.push(kvv('Gravity', nf(g, 3) + ' m/s^2'));
      out.push('');
      out.push(sub('Gravitational'));
      out.push(kvv('PE = mgh', nf(peG, 2) + ' J  (' + nf(peG / 1000, 3) + ' kJ)'));
      out.push(kvv('In kWh', nf(peG / 3.6e6, 6) + ' kWh'));
      out.push(kvv('Speed if it fell', nf(speedIfDropped, 3) + ' m/s  (' + nf(speedIfDropped * 3.6, 1) + ' km/h)'));
      out.push('');
      out.push(sub('Spring'));
      out.push(kvv('Spring constant', nf(k, 1) + ' N/m'));
      out.push(kvv('Compression', nf(x, 3) + ' m'));
      out.push(kvv('PE = 1/2 kx^2', nf(peS, 3) + ' J'));
      out.push(kvv('Spring force at that point', nf(forceSpring, 1) + ' N'));
      out.push(kvv('Equivalent height for same energy', nf(peS / (m * g), 4) + ' m'));
      out.push('');
      out.push(sub('Totals'));
      out.push(kvv('Combined stored energy', nf(total, 2) + ' J'));
      out.push(kvv('To store 1 kWh by lifting', nf(heightFor1kwh, 1) + ' m'));
      out.push(kvv('To store 1 kWh in this spring', nf(Math.sqrt(2 * 3.6e6 / k), 1) + ' m of compression'));
      out.push('');
      out.push(sub('Energy at other heights'));
      out.push(table([['Height', 'PE (J)', 'PE (kJ)', 'Fall speed']].concat([1, 2, 5, 10, 20, 50, 100].map((hh) => {
        const e2 = m * g * hh;
        return [hh + ' m', nf(e2, 0), nf(e2 / 1000, 2), nf(Math.sqrt(2 * e2 / m), 2) + ' m/s'];
      })), [-8, -12, -9, -12]));
      out.push('');
      out.push('Potential energy needs a reference level: here the ground is zero, so heights below it give negative energy.');
      if (h < 0) out.push('Negative height means the mass is below the reference, as in a mine shaft or a well.');
      return out.join('\n');
    }
  });

  add({
    id: 'pulley-system-calculator',
    name: 'Pulley System Calculator',
    group: 'Physics Calculators',
    desc: 'Effort, rope pulled, work and efficiency for fixed, movable and block-and-tackle pulley setups.',
    fields: [
      F('load', 'Load (N)', 1000),
      F('seg', 'Rope segments supporting the load', 4),
      F('eff', 'Efficiency (%)', 85),
      F('h', 'Lift height (m)', 2),
      F('pulleys', 'Number of pulleys', 3)
    ],
    run(v) {
      const load = clamp(num(v.load, 1000), 0.001, 1e7);
      const seg = clamp(Math.round(num(v.seg, 4)), 1, 20);
      const eff = clamp(num(v.eff, 85), 10, 100) / 100;
      const h = clamp(num(v.h, 2), 0.001, 1000);
      const pulleys = clamp(Math.round(num(v.pulleys, 3)), 1, 20);
      const idealEffort = load / seg;
      const actualEffort = load / (seg * eff);
      const rope = seg * h;
      const workIn = actualEffort * rope;
      const workOut = load * h;
      const ma = load / Math.max(0.0001, actualEffort);
      const out = [];
      out.push(head('PULLEY SYSTEM'));
      out.push(kvv('Load', nf(load, 1) + ' N  (' + nf(load / G0, 1) + ' kg)'));
      out.push(kvv('Supporting rope segments', String(seg) + (seg === 1 ? ' (single fixed pulley)' : '  ->  MA ' + seg + ':1')));
      out.push(kvv('Pulleys in the system', String(pulleys)));
      out.push(kvv('Efficiency', pct(eff, 0)));
      out.push('');
      out.push(sub('Force needed'));
      out.push(kvv('Ideal effort', nf(idealEffort, 1) + ' N'));
      out.push(kvv('Actual effort', nf(actualEffort, 1) + ' N  (' + nf(actualEffort / G0, 1) + ' kg pull)'));
      out.push(kvv('Actual mechanical advantage', nf(ma, 2) + ':1'));
      out.push(kvv('Friction lost in pulleys', nf(actualEffort - idealEffort, 1) + ' N  (' + nf(pulleys * 1.5, 1) + '% per pulley typical)'));
      out.push('');
      out.push(sub('Distance and work'));
      out.push(kvv('Rope to pull', nf(rope, 2) + ' m for a ' + nf(h, 1) + ' m lift'));
      out.push(kvv('Work in', nf(workIn, 1) + ' J'));
      out.push(kvv('Work out', nf(workOut, 1) + ' J'));
      out.push(kvv('Work lost', nf(Math.max(0, workIn - workOut), 1) + ' J  (' + pct(clamp(1 - workOut / Math.max(0.01, workIn), 0, 1), 1) + ')'));
      out.push(kvv('Hold position force', nf(load / Math.max(1, seg), 1) + ' N with the rope cleated'));
      out.push('');
      out.push(sub('Common arrangements'));
      out.push(table([['Arrangement', 'Segments', 'MA', 'Effort needed']].concat([
        ['Single fixed pulley', 1], ['Single movable pulley', 2], ['Gun tackle (2 sheaves)', 3], ['Luff tackle (3 sheaves)', 4], ['Double tackle (4 sheaves)', 5]
      ].map(([nm2, s2]) => [nm2, String(s2), nf(s2 * eff, 2) + ':1', nf(load / (s2 * eff), 0) + ' N'])), [-26, -9, -8, -14]));
      out.push('');
      out.push('Each rope segment carries 1/n of the load, so you trade force for rope length one for one.');
      if (seg === 1) out.push('A single fixed pulley only changes the direction of the pull - it gives no force advantage.');
      if (eff > 0.97) out.push('Efficiency above 97% is optimistic for real sheave bearings; 80-90% per stage is typical.');
      return out.join('\n');
    }
  });

  add({
    id: 'reynolds-number-calculator',
    name: 'Reynolds Number Calculator',
    group: 'Physics Calculators',
    desc: 'Flow regime, friction factor and head loss per metre for water, air, oil or gas in a pipe.',
    fields: [
      S('fluid', 'Fluid', 'Water at 20 C', ['Water at 20 C', 'Sea water', 'Air at 20 C', 'Engine oil (SAE 30)', 'Glycerin', 'Ethanol']),
      F('v', 'Flow velocity (m/s)', 1.5),
      F('d', 'Pipe inner diameter (mm)', 50),
      F('len', 'Pipe length (m)', 10),
      F('rough', 'Pipe roughness (mm)', 0.15)
    ],
    run(v) {
      const fluid = sv(v.fluid, 'Water at 20 C');
      const props = {
        'Water at 20 C': [998, 1.002e-3], 'Sea water': [1025, 1.08e-3], 'Air at 20 C': [1.204, 1.825e-5],
        'Engine oil (SAE 30)': [890, 0.29], 'Glycerin': [1261, 1.412], 'Ethanol': [789, 1.2e-3]
      };
      const [rho, mu] = props[fluid] || props['Water at 20 C'];
      const vel = clamp(num(v.v, 1.5), 0.0001, 5000);
      const dMm = clamp(num(v.d, 50), 0.1, 5000);
      const lenM = clamp(num(v.len, 10), 0.01, 1e6);
      const rough = clamp(num(v.rough, 0.15), 0, 100);
      const D = dMm / 1000;
      const Re = rho * vel * D / mu;
      const regime = Re < 2300 ? 'laminar' : Re < 4000 ? 'transitional' : 'turbulent';
      const relRough = rough / dMm;
      let f;
      if (Re < 2300) {
        f = 64 / Math.max(1, Re);
      } else {
        f = 0.25 / Math.pow(Math.log10(relRough / 3.7 + 5.74 / Math.pow(Math.max(1, Re), 0.9)), 2);
        for (let i = 0; i < 6; i++) {
          f = 1 / Math.pow(-2 * Math.log10(relRough / 3.7 + 2.51 / (Math.max(1, Re) * Math.sqrt(f))), 2);
        }
      }
      const area = Math.PI / 4 * D * D;
      const flow = vel * area;
      const headLoss = f * (lenM / D) * vel * vel / (2 * G0);
      const dp = headLoss * rho * G0;
      const out = [];
      out.push(head('REYNOLDS NUMBER AND PIPE FLOW'));
      out.push(kvv('Fluid', fluid + '  (rho ' + nf(rho, 0) + ' kg/m^3, mu ' + nf(mu * 1000, 3) + ' mPa s)'));
      out.push(kvv('Pipe', nf(dMm, 1) + ' mm ID, ' + nf(lenM, 1) + ' m long, roughness ' + nf(rough, 2) + ' mm'));
      out.push(kvv('Velocity', nf(vel, 3) + ' m/s'));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Reynolds number', grp(Re, 0)));
      out.push(kvv('Regime', regime + '  ' + bar(clamp(Math.log10(Math.max(1, Re)) / 5, 0, 1))));
      out.push(kvv('Relative roughness', nf(relRough, 5) + '  (e/D)'));
      out.push(kvv('Darcy friction factor', nf(f, 4)));
      out.push(kvv('Flow rate', nf(flow * 1000, 3) + ' L/s  (' + nf(flow * 3600, 2) + ' m^3/h)'));
      out.push('');
      out.push(sub('Losses over ' + nf(lenM, 1) + ' m'));
      out.push(kvv('Head loss', nf(headLoss, 3) + ' m of fluid'));
      out.push(kvv('Pressure drop', nf(dp / 1000, 2) + ' kPa  (' + nf(dp / 100000, 3) + ' bar)'));
      out.push(kvv('Per metre', nf(headLoss / lenM * 1000, 2) + ' mm/m'));
      out.push(kvv('Pumping power', nf(dp * flow / 1000, 3) + ' kW'));
      out.push('');
      out.push(sub('Regime boundaries for this pipe'));
      out.push(kvv('Velocity at Re 2300', nf(2300 * mu / (rho * D), 4) + ' m/s'));
      out.push(kvv('Velocity at Re 4000', nf(4000 * mu / (rho * D), 4) + ' m/s'));
      out.push(table([['Velocity', 'Re', 'Regime', 'Head loss/m']].concat([0.1, 0.5, 1, 1.5, 2, 3, 5].map((sp) => {
        const r2 = rho * sp * D / mu;
        let f2;
        if (r2 < 2300) f2 = 64 / Math.max(1, r2);
        else f2 = 0.25 / Math.pow(Math.log10(relRough / 3.7 + 5.74 / Math.pow(Math.max(1, r2), 0.9)), 2);
        return [nf(sp, 1) + ' m/s', grp(r2, 0), r2 < 2300 ? 'laminar' : r2 < 4000 ? 'transitional' : 'turbulent', nf(f2 * sp * sp / (2 * G0 * D), 4) + ' m/m'];
      })), [-10, -11, -12, -12]));
      out.push('');
      out.push('Re below 2300 is laminar, above 4000 fully turbulent. Pressure drop grows with the square of flow, so doubling flow quadruples it.');
      if (vel > 3) out.push('Velocity above 3 m/s in a small pipe means noise, erosion and water hammer risk.');
      return out.join('\n');
    }
  });

  add({
    id: 'snell-s-law-calculator',
    name: "Snell's Law Calculator",
    group: 'Physics Calculators',
    desc: 'Refraction angle, critical angle and Brewster angle for any pair of optical media.',
    fields: [
      S('m1', 'First medium', 'Air', ['Air', 'Water', 'Glass (crown)', 'Diamond', 'Oil', 'Plastic (acrylic)']),
      S('m2', 'Second medium', 'Water', ['Air', 'Water', 'Glass (crown)', 'Diamond', 'Oil', 'Plastic (acrylic)']),
      F('a1', 'Angle of incidence (degrees)', 40)
    ],
    run(v) {
      const nMap = { 'Air': 1.0003, 'Water': 1.333, 'Glass (crown)': 1.52, 'Diamond': 2.417, 'Oil': 1.47, 'Plastic (acrylic)': 1.491 };
      const m1 = sv(v.m1, 'Air');
      const m2 = sv(v.m2, 'Water');
      const n1 = nMap[m1] || 1.0003;
      const n2 = nMap[m2] || 1.333;
      const a1 = clamp(num(v.a1, 40), 0, 89.9);
      const sin2 = n1 * Math.sin(rad(a1)) / n2;
      const tir = sin2 > 1;
      const a2 = tir ? NaN : deg(Math.asin(clamp(sin2, -1, 1)));
      const crit = n1 > n2 ? deg(Math.asin(clamp(n2 / n1, -1, 1))) : null;
      const brewster = deg(Math.atan(n2 / n1));
      const v1 = 299792458 / n1;
      const v2 = 299792458 / n2;
      const reflect = (() => {
        const t1 = rad(a1);
        const t2 = tir ? 0 : rad(a2);
        const rs = Math.pow((n1 * Math.cos(t1) - n2 * Math.cos(t2)) / (n1 * Math.cos(t1) + n2 * Math.cos(t2)), 2);
        const rp = Math.pow((n1 * Math.cos(t2) - n2 * Math.cos(t1)) / (n1 * Math.cos(t2) + n2 * Math.cos(t1)), 2);
        return tir ? 1 : (rs + rp) / 2;
      })();
      const out = [];
      out.push(head("SNELL'S LAW  n1 sin t1 = n2 sin t2"));
      out.push(kvv('From', m1 + '  (n = ' + nf(n1, 4) + ')'));
      out.push(kvv('To', m2 + '  (n = ' + nf(n2, 4) + ')'));
      out.push(kvv('Angle of incidence', nf(a1, 2) + ' deg'));
      out.push('');
      out.push(sub('Refraction'));
      if (tir) {
        out.push(kvv('Angle of refraction', 'none - total internal reflection'));
        out.push(kvv('What happens', 'all light reflects back into ' + m1));
      } else {
        out.push(kvv('Angle of refraction', nf(a2, 2) + ' deg'));
        out.push(kvv('Bends', a2 < a1 ? 'toward the normal (entering a denser medium)' : a2 > a1 ? 'away from the normal (entering a lighter medium)' : 'not at all (matched indices)'));
        out.push(kvv('Deviation', nf(Math.abs(a1 - a2), 2) + ' deg'));
      }
      out.push(kvv('Reflectance (unpolarised)', pct(reflect, 2)));
      out.push(kvv('Transmitted energy', pct(clamp(1 - reflect, 0, 1), 2)));
      out.push('');
      out.push(sub('Key angles'));
      out.push(kvv('Critical angle', crit == null ? 'not defined (n1 < n2)' : nf(crit, 2) + ' deg'));
      out.push(kvv("Brewster's angle", nf(brewster, 2) + ' deg  (p-polarised reflection vanishes)'));
      out.push(kvv('Light speed in medium 1', grp(v1 / 1000, 0) + ' km/s'));
      out.push(kvv('Light speed in medium 2', grp(v2 / 1000, 0) + ' km/s'));
      out.push(kvv('Wavelength ratio', nf(n1 / n2, 4) + 'x'));
      out.push('');
      out.push(sub('Refraction across incidence angles'));
      out.push(table([['Incidence', 'Refraction', 'Reflectance']].concat([0, 10, 20, 30, 40, 50, 60, 70, 80].map((aa) => {
        const s2 = n1 * Math.sin(rad(aa)) / n2;
        if (s2 > 1) return [aa + ' deg', 'TIR', '100%'];
        const t2a = deg(Math.asin(s2));
        const tt1 = rad(aa), tt2 = rad(t2a);
        const rs2 = Math.pow((n1 * Math.cos(tt1) - n2 * Math.cos(tt2)) / (n1 * Math.cos(tt1) + n2 * Math.cos(tt2)), 2);
        const rp2 = Math.pow((n1 * Math.cos(tt2) - n2 * Math.cos(tt1)) / (n1 * Math.cos(tt2) + n2 * Math.cos(tt1)), 2);
        return [aa + ' deg', nf(t2a, 2) + ' deg', nf((rs2 + rp2) / 2 * 100, 2) + '%'];
      })), [-11, -13, -13]));
      out.push('');
      out.push('From a denser to a lighter medium past the critical angle, light cannot escape - the basis of optical fibres and diamond sparkle.');
      if (m1 === m2) out.push('Both media have the same index: no bending, only partial reflection.');
      return out.join('\n');
    }
  });

  add({
    id: 'specific-heat-capacity-calculator',
    name: 'Specific Heat Capacity Calculator',
    group: 'Physics Calculators',
    desc: 'Heat energy, heating time and cost to raise a mass of water, metal or oil by a set temperature.',
    fields: [
      S('mat', 'Material', 'Water', ['Water', 'Ice', 'Steam', 'Aluminium', 'Copper', 'Iron / steel', 'Glass', 'Ethanol', 'Engine oil', 'Custom']),
      F('c', 'Custom specific heat (J/kgK)', 4186),
      F('m', 'Mass (kg)', 2),
      F('dT', 'Temperature rise (K)', 80),
      F('p', 'Heater power (W)', 2000),
      F('eff', 'Heater efficiency (%)', 85),
      F('rate', 'Energy price per kWh', 8)
    ],
    run(v) {
      const mat = sv(v.mat, 'Water');
      const cMap = { 'Water': 4186, 'Ice': 2100, 'Steam': 2010, 'Aluminium': 900, 'Copper': 385, 'Iron / steel': 450, 'Glass': 840, 'Ethanol': 2440, 'Engine oil': 2000 };
      const c = mat === 'Custom' ? clamp(num(v.c, 4186), 1, 1e6) : (cMap[mat] || 4186);
      const m = clamp(num(v.m, 2), 0.000001, 1e7);
      const dT = num(v.dT, 80);
      const power = clamp(num(v.p, 2000), 1, 1e9);
      const eff = clamp(num(v.eff, 85), 5, 100) / 100;
      const rate = Math.max(0, num(v.rate, 8));
      const Q = m * c * Math.abs(dT);
      const kwh = Q / 3.6e6;
      const time = Q / (power * eff);
      const cost = kwh / eff * rate;
      const heatCap = m * c;
      const out = [];
      out.push(head('SPECIFIC HEAT CAPACITY'));
      out.push(kvv('Material', mat + '  (c = ' + grp(c, 0) + ' J/kgK)'));
      out.push(kvv('Mass', nf(m, 3) + ' kg'));
      out.push(kvv('Temperature change', nf(dT, 1) + ' K  (' + nf(dT, 1) + ' deg C)'));
      out.push('');
      out.push(sub('Energy needed'));
      out.push(kvv('Q = mc dT', grp(Q, 0) + ' J'));
      out.push(kvv('In kilojoules', nf(Q / 1000, 2) + ' kJ'));
      out.push(kvv('In kilowatt-hours', nf(kwh, 4) + ' kWh'));
      out.push(kvv('Heat capacity of the object', grp(heatCap, 0) + ' J/K'));
      out.push('');
      out.push(sub('Heating'));
      out.push(kvv('Heater', grp(power, 0) + ' W at ' + pct(eff, 0) + ' efficiency'));
      out.push(kvv('Time required', nf(time, 1) + ' s  (' + nf(time / 60, 2) + ' min)'));
      out.push(kvv('Energy drawn', nf(kwh / eff, 4) + ' kWh'));
      out.push(kvv('Cost', nf(cost, 2)));
      out.push(kvv('Temperature rise per minute', nf(dT / Math.max(0.001, time / 60), 2) + ' K/min'));
      out.push('');
      out.push(sub('Same energy across materials (' + nf(m, 2) + ' kg, ' + nf(dT, 0) + ' K)'));
      out.push(table([['Material', 'c (J/kgK)', 'Energy (kJ)', 'Time (s)']].concat(Object.keys(cMap).map((k) => {
        const cc = cMap[k];
        const q2 = m * cc * Math.abs(dT);
        return [k, grp(cc, 0), nf(q2 / 1000, 1), nf(q2 / (power * eff), 0)];
      })), [-16, -11, -12, -9]));
      out.push('');
      out.push('Water has one of the highest specific heats: the same heater warms copper about 11 times faster for the same mass.');
      if (eff < 0.6) out.push('Heater efficiency under 60% wastes most of the input - insulate or replace the element.');
      if (dT < 0) out.push('A negative temperature change means cooling: the same energy must be removed.');
      return out.join('\n');
    }
  });

  add({
    id: 'speed-of-sound-calculator',
    name: 'Speed of Sound Calculator',
    group: 'Physics Calculators',
    desc: 'Speed of sound in air from temperature, humidity and altitude, with Mach numbers for given speeds.',
    fields: [
      F('temp', 'Air temperature (deg C)', 25),
      F('hum', 'Relative humidity (%)', 50),
      F('alt', 'Altitude (m)', 0),
      F('spd', 'Object speed (m/s)', 340)
    ],
    run(v) {
      const tc = clamp(num(v.temp, 25), -60, 60);
      const hum = clamp(num(v.hum, 50), 0, 100);
      const alt = clamp(num(v.alt, 0), -500, 20000);
      const spd = clamp(num(v.spd, 340), 0, 5000);
      const lapse = tc - 0.0065 * Math.max(0, alt);
      const cDry = 331.3 * Math.sqrt(1 + lapse / 273.15);
      const humFactor = 1 + (hum / 100) * 0.004;
      const c = cDry * humFactor;
      const mach = spd / Math.max(1, c);
      const kmh = c * 3.6;
      const kmhObj = spd * 3.6;
      const out = [];
      out.push(head('SPEED OF SOUND'));
      out.push(kvv('Air temperature', nf(lapse, 2) + ' deg C at ' + nf(alt, 0) + ' m'));
      out.push(kvv('Relative humidity', nf(hum, 0) + '%'));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Speed of sound', nf(c, 2) + ' m/s'));
      out.push(kvv('In other units', nf(kmh, 1) + ' km/h  (' + nf(c * 3.28084, 0) + ' ft/s, ' + nf(c / 0.514444, 0) + ' kt)'));
      out.push(kvv('Dry-air value', nf(cDry, 2) + ' m/s'));
      out.push(kvv('Humidity boost', '+' + nf((humFactor - 1) * 100, 2) + '%'));
      out.push(kvv('Per degree C', 'about +' + nf(0.606, 2) + ' m/s'));
      out.push('');
      out.push(sub('Your object at ' + nf(spd, 1) + ' m/s'));
      out.push(kvv('Mach number', nf(mach, 3)));
      out.push(kvv('Regime', mach < 0.8 ? 'subsonic' : mach < 1.2 ? 'transonic' : mach < 5 ? 'supersonic' : 'hypersonic'));
      out.push(kvv('Speed', nf(kmhObj, 0) + ' km/h'));
      out.push(kvv('Mach cone half-angle', mach > 1 ? nf(deg(Math.asin(1 / mach)), 1) + ' deg' : 'no shock cone'));
      out.push('');
      out.push(sub('By temperature'));
      out.push(table([['Temp', 'Speed (m/s)', 'Speed (km/h)', 'Mach 1 speed']].concat([-20, 0, 10, 20, 25, 30, 40].map((tt) => {
        const cc = 331.3 * Math.sqrt(1 + tt / 273.15);
        return [nf(tt, 0) + ' C', nf(cc, 1), nf(cc * 3.6, 0), nf(cc, 0) + ' m/s'];
      })), [-8, -12, -13, -14]));
      out.push('');
      out.push('Sound travels about 343 m/s in 20 C air, roughly 4.3 s per kilometre - the count after a lightning flash.');
      if (lapse < -50) out.push('Very cold air: check whether the conditions are realistic for your altitude.');
      return out.join('\n');
    }
  });

  add({
    id: 'spring-constant-calculator',
    name: 'Spring Constant Calculator',
    group: 'Physics Calculators',
    desc: "Spring rate from force and extension, oscillation period and energy stored in the spring.",
    fields: [
      F('f', 'Applied force (N)', 50),
      F('x', 'Extension (cm)', 10),
      F('m', 'Attached mass (kg)', 1),
      F('coils', 'Active coils', 10),
      F('dia', 'Mean coil diameter (mm)', 20),
      F('wire', 'Wire diameter (mm)', 2)
    ],
    run(v) {
      const force = clamp(num(v.f, 50), 0.0001, 1e7);
      const xCm = clamp(num(v.x, 10), 0.001, 1e5);
      const mass = clamp(num(v.m, 1), 0.000001, 1e6);
      const coils = clamp(Math.round(num(v.coils, 10)), 1, 500);
      const diaMm = clamp(num(v.dia, 20), 0.5, 500);
      const wire = clamp(num(v.wire, 2), 0.1, 100);
      const x = xCm / 100;
      const k = force / x;
      const period = 2 * Math.PI * Math.sqrt(mass / k);
      const freq = 1 / period;
      const energy = 0.5 * k * x * x;
      const Gmod = 79.3e9;
      const kCalc = Gmod * Math.pow(wire / 1000, 4) / (8 * Math.pow(diaMm / 1000, 3) * coils);
      const out = [];
      out.push(head('SPRING CONSTANT'));
      out.push(kvv('Applied force', nf(force, 2) + ' N'));
      out.push(kvv('Extension', nf(xCm, 2) + ' cm  (' + nf(x, 4) + ' m)'));
      out.push('');
      out.push(sub('Hooke law result'));
      out.push(kvv('Spring constant k', nf(k, 2) + ' N/m  (' + nf(k / 1000, 3) + ' N/mm)'));
      out.push(kvv('In lbf/in', nf(k * 0.005710, 3)));
      out.push(kvv('Force at 1 cm', nf(k * 0.01, 2) + ' N'));
      out.push(kvv('Energy stored', nf(energy, 3) + ' J'));
      out.push(kvv('Equivalent mass on top', nf(force / G0, 2) + ' kg'));
      out.push('');
      out.push(sub('Oscillation with ' + nf(mass, 3) + ' kg'));
      out.push(kvv('Period', nf(period, 4) + ' s'));
      out.push(kvv('Frequency', nf(freq, 3) + ' Hz  (' + nf(freq * 60, 1) + ' per minute)'));
      out.push(kvv('Angular frequency', nf(2 * Math.PI / period, 3) + ' rad/s'));
      out.push(kvv('Max speed at ' + nf(xCm, 1) + ' cm amplitude', nf(x * 2 * Math.PI / period, 3) + ' m/s'));
      out.push('');
      out.push(sub('Coil design check (steel spring)'));
      out.push(kvv('Wire / mean diameter', nf(wire, 2) + ' mm / ' + nf(diaMm, 1) + ' mm  (index ' + nf(diaMm / wire, 2) + ')'));
      out.push(kvv('Active coils', String(coils)));
      out.push(kvv('Rate from geometry', nf(kCalc, 1) + ' N/m'));
      out.push(kvv('Match to measured rate', nf(kCalc / Math.max(0.01, k) * 100, 1) + '% of measured'));
      out.push(kvv('Solid length', nf(coils * wire, 1) + ' mm'));
      out.push('');
      out.push(sub('Force at other extensions'));
      out.push(table([['Extension', 'Force', 'Energy']].concat([1, 2, 5, 10, 15, 20, 30].map((cm) => [
        cm + ' cm', nf(k * cm / 100, 1) + ' N', nf(0.5 * k * Math.pow(cm / 100, 2), 2) + ' J'
      ])), [-10, -10, -9]));
      out.push('');
      out.push('Hooke law holds up to the elastic limit; past it the spring takes a permanent set and the rate changes.');
      if (k > 1e6) out.push('A rate above 1,000 kN/m means a very stiff spring - check the force units.');
      if (diaMm / wire < 4) out.push('Spring index under 4 is hard to wind and prone to high stress concentration.');
      return out.join('\n');
    }
  });

  add({
    id: 'stopping-distance-calculator',
    name: 'Stopping Distance Calculator',
    group: 'Physics Calculators',
    desc: 'Reaction plus braking distance for any speed, road surface and gradient, with a speed comparison table.',
    fields: [
      F('speed', 'Speed (km/h)', 80),
      F('rt', 'Reaction time (s)', 1.0),
      S('road', 'Road surface', 'Dry asphalt (mu 0.7)', ['Dry asphalt (mu 0.7)', 'Wet asphalt (mu 0.4)', 'Gravel (mu 0.4)', 'Snow (mu 0.2)', 'Ice (mu 0.08)']),
      F('mu', 'Custom friction (mu)', 0.7),
      F('grade', 'Downhill grade (%)', 0),
      F('mass', 'Vehicle mass (kg)', 1500)
    ],
    run(v) {
      const kmh = clamp(num(v.speed, 80), 0, 400);
      const rt = clamp(num(v.rt, 1.0), 0.1, 5);
      const road = sv(v.road, 'Dry asphalt (mu 0.7)');
      const muRoad = { 'Dry asphalt (mu 0.7)': 0.7, 'Wet asphalt (mu 0.4)': 0.4, 'Gravel (mu 0.4)': 0.4, 'Snow (mu 0.2)': 0.2, 'Ice (mu 0.08)': 0.08 }[road] || 0.7;
      const mu = clamp(road.indexOf('Custom') === 0 ? num(v.mu, 0.7) : muRoad, 0.02, 1.5);
      const grade = clamp(num(v.grade, 0), -30, 30) / 100;
      const mass = clamp(num(v.mass, 1500), 50, 1e5);
      const ms = kmh / 3.6;
      const react = ms * rt;
      const gEff = G0 * (mu + grade * 0.0) + 0;
      const decel = G0 * (mu * Math.cos(Math.atan(grade)) - grade * Math.cos(Math.atan(grade)) * 0 + grade * 0);
      const brake = ms * ms / (2 * Math.max(0.05, G0 * (mu - grade)));
      const total = react + brake;
      const time = rt + ms / Math.max(0.05, G0 * (mu - grade));
      const ke = 0.5 * mass * ms * ms;
      const avgF = brake > 0 ? ke / brake : 0;
      const out = [];
      out.push(head('STOPPING DISTANCE'));
      out.push(kvv('Speed', nf(kmh, 1) + ' km/h  (' + nf(ms, 2) + ' m/s)'));
      out.push(kvv('Reaction time', nf(rt, 2) + ' s'));
      out.push(kvv('Surface', road + '  (mu ' + nf(mu, 2) + ')'));
      out.push(kvv('Grade', (grade >= 0 ? '+' : '') + nf(grade * 100, 1) + '% (positive = downhill)'));
      out.push('');
      out.push(sub('Distance breakdown'));
      out.push(kvv('Reaction distance', nf(react, 2) + ' m'));
      out.push(kvv('Braking distance', nf(brake, 2) + ' m'));
      out.push(kvv('Total stopping distance', nf(total, 1) + ' m'));
      out.push(kvv('Share braking', pct(clamp(brake / Math.max(0.01, total), 0, 1), 0)));
      out.push(kvv('Deceleration', nf(G0 * (mu - grade), 2) + ' m/s^2  (' + nf((mu - grade), 2) + ' g)'));
      out.push(kvv('Time to stop', nf(time, 2) + ' s'));
      out.push('');
      out.push(sub('Energy'));
      out.push(kvv('Kinetic energy', grp(ke, 0) + ' J'));
      out.push(kvv('Average braking force', nf(avgF / 1000, 2) + ' kN'));
      out.push(kvv('Brake power at start', nf(ke / Math.max(0.1, ms / Math.max(0.05, G0 * (mu - grade))) / 1000, 1) + ' kW'));
      out.push('');
      out.push(sub('Same conditions at other speeds'));
      out.push(table([['Speed', 'Reaction', 'Braking', 'Total']].concat([30, 50, 60, 80, 100, 120, 140].map((sp) => {
        const m2 = sp / 3.6;
        const r2 = m2 * rt;
        const b2 = m2 * m2 / (2 * Math.max(0.05, G0 * (mu - grade)));
        return [sp + ' km/h', nf(r2, 1) + ' m', nf(b2, 1) + ' m', nf(r2 + b2, 1) + ' m'];
      })), [-10, -10, -10, -10]));
      out.push('');
      out.push(sub('Surface comparison at ' + nf(kmh, 0) + ' km/h'));
      out.push(table([['Surface', 'mu', 'Braking', 'Total']].concat([['Dry asphalt', 0.7], ['Wet asphalt', 0.4], ['Snow', 0.2], ['Ice', 0.08]].map(([nm2, m3]) => {
        const b3 = ms * ms / (2 * G0 * m3);
        return [nm2, nf(m3, 2), nf(b3, 1) + ' m', nf(react + b3, 1) + ' m'];
      })), [-14, -6, -10, -10]));
      out.push('');
      out.push('Braking distance grows with the square of speed: from 80 to 120 km/h it more than doubles. Wet or icy roads can triple it again.');
      if (mu - grade <= 0.05) out.push('Friction barely exceeds the downhill pull - the vehicle may not be able to stop at all.');
      return out.join('\n');
    }
  });

  add({
    id: 'terminal-velocity-calculator',
    name: 'Terminal Velocity Calculator',
    group: 'Physics Calculators',
    desc: 'Terminal speed for a falling object from mass, area and drag coefficient in air or water.',
    fields: [
      F('m', 'Mass (kg)', 80),
      S('shape', 'Object shape', 'Person, spread eagle (Cd 1.0)', ['Person, spread eagle (Cd 1.0)', 'Person, head down (Cd 0.7)', 'Sphere (Cd 0.47)', 'Flat plate (Cd 1.28)', 'Car (Cd 0.3)', 'Raindrop (Cd 0.6)']),
      F('area', 'Cross-section area (m^2)', 0.7),
      S('fluid', 'Fluid', 'Air (1.225 kg/m^3)', ['Air (1.225 kg/m^3)', 'Water (998 kg/m^3)', 'Seawater (1025 kg/m^3)']),
      F('h', 'Fall height (m)', 2000)
    ],
    run(v) {
      const m = clamp(num(v.m, 80), 0.000001, 1e7);
      const shape = sv(v.shape, 'Person, spread eagle (Cd 1.0)');
      const cdMap = { 'Person, spread eagle (Cd 1.0)': 1.0, 'Person, head down (Cd 0.7)': 0.7, 'Sphere (Cd 0.47)': 0.47, 'Flat plate (Cd 1.28)': 1.28, 'Car (Cd 0.3)': 0.3, 'Raindrop (Cd 0.6)': 0.6 };
      const cd = cdMap[shape] || 1.0;
      const area = clamp(num(v.area, 0.7), 0.0001, 1000);
      const fluid = sv(v.fluid, 'Air (1.225 kg/m^3)');
      const rho = fluid.indexOf('Seawater') === 0 ? 1025 : fluid.indexOf('Water') === 0 ? 998 : 1.225;
      const h = clamp(num(v.h, 2000), 0.1, 1e7);
      const vt = Math.sqrt(2 * m * G0 / (rho * area * cd));
      const tau = m / (rho * area * cd * vt);
      const dist95 = vt * tau * 3;
      const vacuumSpeed = Math.sqrt(2 * G0 * h);
      const vacuumTime = Math.sqrt(2 * h / G0);
      const out = [];
      out.push(head('TERMINAL VELOCITY'));
      out.push(kvv('Object', nf(m, 3) + ' kg, ' + nf(area, 3) + ' m^2 frontal area, Cd ' + nf(cd, 2)));
      out.push(kvv('Fluid', fluid));
      out.push('');
      out.push(sub('Terminal speed'));
      out.push(kvv('Velocity', nf(vt, 2) + ' m/s  (' + nf(vt * 3.6, 1) + ' km/h)'));
      out.push(kvv('In mph', nf(vt * 2.23694, 1) + ' mph'));
      out.push(kvv('Drag at terminal speed', nf(m * G0, 1) + ' N'));
      out.push(kvv('Time constant', nf(tau, 3) + ' s'));
      out.push(kvv('Distance to 95% of terminal', nf(dist95, 1) + ' m'));
      out.push('');
      out.push(sub('Fall from ' + nf(h, 0) + ' m'));
      out.push(kvv('In vacuum', nf(vacuumSpeed, 1) + ' m/s after ' + nf(vacuumTime, 1) + ' s'));
      out.push(kvv('With drag (approx)', nf(Math.min(vt, vacuumSpeed), 1) + ' m/s  (' + pct(clamp(Math.min(vt, vacuumSpeed) / Math.max(1, vacuumSpeed), 0, 1), 0) + ' of vacuum speed)'));
      out.push(kvv('Terminal reached?', h > dist95 ? 'yes, before impact' : 'not quite - still accelerating at impact'));
      out.push('');
      out.push(sub('Same object, other orientations'));
      out.push(table([['Drag shape (same mass/area)', 'Cd', 'Terminal speed']].concat(Object.keys(cdMap).map((k) => {
        const c2 = cdMap[k];
        const v2 = Math.sqrt(2 * m * G0 / (rho * area * c2));
        return [k.split(' (')[0], nf(c2, 2), nf(v2, 1) + ' m/s  (' + nf(v2 * 3.6, 0) + ' km/h)'];
      })), [-30, -6, -24]));
      out.push('');
      out.push('Terminal velocity comes from balance: drag grows with speed squared until it equals weight, then acceleration stops.');
      out.push('In water the same body reaches terminal in a fraction of a metre - which is why falling into water from height still hurts.');
      if (vt > 100) out.push('Above about 100 m/s compressibility and heating change the drag coefficient; this model is a rough guide only.');
      return out.join('\n');
    }
  });

  add({
    id: 'thermal-expansion-calculator',
    name: 'Thermal Expansion Calculator',
    group: 'Physics Calculators',
    desc: 'Length, area and volume change with temperature for metals, glass and plastics, plus restrained thermal stress.',
    fields: [
      S('mat', 'Material', 'Aluminium', ['Aluminium', 'Steel', 'Copper', 'Brass', 'Concrete', 'Glass (borosilicate)', 'Glass (soda-lime)', 'PVC', 'Custom']),
      F('alpha', 'Custom expansion coefficient (per K)', 23e-6),
      F('len', 'Original length (m)', 10),
      F('dT', 'Temperature change (K)', 40),
      F('area', 'Cross-section area (mm^2)', 500),
      S('mode', 'Restraint', 'Free to expand', ['Free to expand', 'Fully restrained (stress)'])
    ],
    run(v) {
      const mat = sv(v.mat, 'Aluminium');
      const aMap = {
        'Aluminium': 23e-6, 'Steel': 12e-6, 'Copper': 17e-6, 'Brass': 19e-6, 'Concrete': 10e-6,
        'Glass (borosilicate)': 3.3e-6, 'Glass (soda-lime)': 9e-6, 'PVC': 52e-6
      };
      const alpha = mat === 'Custom' ? clamp(num(v.alpha, 23e-6), 1e-9, 1e-3) : (aMap[mat] || 23e-6);
      const len = clamp(num(v.len, 10), 0.0001, 1e7);
      const dT = num(v.dT, 40);
      const areaMm = clamp(num(v.area, 500), 0.01, 1e8);
      const mode = sv(v.mode, 'Free to expand');
      const EMap = { 'Aluminium': 69, 'Steel': 200, 'Copper': 117, 'Brass': 100, 'Concrete': 30, 'Glass (borosilicate)': 64, 'Glass (soda-lime)': 72, 'PVC': 3 };
      const E = (EMap[mat] || 70) * 1e9;
      const dL = alpha * len * dT;
      const newLen = len + dL;
      const areaExp = 2 * alpha * len * dT;
      const volExp = 3 * alpha * dT;
      const strain = alpha * dT;
      const stress = E * strain;
      const force = stress * areaMm * 1e-6;
      const out = [];
      out.push(head('THERMAL EXPANSION'));
      out.push(kvv('Material', mat + '  (alpha = ' + nf(alpha * 1e6, 2) + ' x 10^-6 /K)'));
      out.push(kvv('Original length', nf(len, 3) + ' m'));
      out.push(kvv('Temperature change', nf(dT, 1) + ' K'));
      out.push('');
      out.push(sub('Free expansion'));
      out.push(kvv('Change in length', nf(dL * 1000, 3) + ' mm  (' + nf(dL, 6) + ' m)'));
      out.push(kvv('New length', nf(newLen, 5) + ' m'));
      out.push(kvv('Strain', nf(strain * 1e6, 2) + ' microstrain'));
      out.push(kvv('Change in a 1 m section', nf(alpha * dT * 1000, 3) + ' mm'));
      out.push(kvv('Area expansion factor', nf(2 * alpha * dT * 100, 4) + '%'));
      out.push(kvv('Volume expansion factor', nf(volExp * 100, 4) + '%'));
      out.push('');
      out.push(sub('Restrained'));
      out.push(kvv('Mode', mode));
      out.push(kvv('Young modulus assumed', nf(E / 1e9, 0) + ' GPa'));
      out.push(kvv('Thermal stress if fully restrained', nf(stress / 1e6, 2) + ' MPa'));
      out.push(kvv('Force on the section', nf(force / 1000, 2) + ' kN on ' + nf(areaMm, 0) + ' mm^2'));
      out.push(kvv('Verdict', stress / 1e6 > 250 ? 'can yield or buckle - design in expansion joints' : 'usually within elastic range'));
      out.push('');
      out.push(sub('Expansion for a 10 m run, 40 K'));
      out.push(table([['Material', 'alpha (1e-6/K)', 'Change (mm)', 'Stress restrained (MPa)']].concat(Object.keys(aMap).map((k) => {
        const al = aMap[k];
        const e2 = (EMap[k] || 70) * 1e9;
        return [k, nf(al * 1e6, 2), nf(al * 10 * 40 * 1000, 1), nf(e2 * al * 40 / 1e6, 0)];
      })), [-22, -14, -12, -24]));
      out.push('');
      out.push('Expansion is linear in length and temperature: 10 m of aluminium grows about 9 mm over 40 K, enough to crack a rigid joint.');
      if (Math.abs(dT) > 150) out.push('Very large temperature excursion: check for phase changes and creep, not just elastic expansion.');
      return out.join('\n');
    }
  });

  add({
    id: 'torque-calculator',
    name: 'Torque Calculator',
    group: 'Physics Calculators',
    desc: 'Torque from force, lever arm and angle, with power at speed and the extra force needed at an angle.',
    fields: [
      F('f', 'Force (N)', 200),
      F('r', 'Lever arm / radius (m)', 0.3),
      F('ang', 'Angle between force and arm (degrees)', 90),
      F('rpm', 'Rotation speed (rpm)', 1500)
    ],
    run(v) {
      const f = clamp(num(v.f, 200), 0, 1e7);
      const r = clamp(num(v.r, 0.3), 0.0001, 1e6);
      const ang = clamp(num(v.ang, 90), 0, 180);
      const rpm = clamp(num(v.rpm, 1500), 0, 1e6);
      const tau = r * f * Math.sin(rad(ang));
      const perp = f * Math.sin(rad(ang));
      const omega = rpm * 2 * Math.PI / 60;
      const power = tau * omega;
      const efficient = Math.abs(ang - 90) < 0.01;
      const forceForSame = Math.sin(rad(ang)) > 0.001 ? f / Math.sin(rad(ang)) : 0;
      const out = [];
      out.push(head('TORQUE'));
      out.push(kvv('Force', nf(f, 1) + ' N  (' + nf(f / G0, 1) + ' kg equivalent)'));
      out.push(kvv('Lever arm', nf(r, 4) + ' m  (' + nf(r * 100, 1) + ' cm)'));
      out.push(kvv('Angle force to arm', nf(ang, 1) + ' deg'));
      out.push('');
      out.push(sub('Torque'));
      out.push(kvv('tau = r F sin(theta)', nf(tau, 3) + ' Nm'));
      out.push(kvv('In lb-ft', nf(tau * 0.737562, 2)));
      out.push(kvv('In kgf-m', nf(tau / G0, 3)));
      out.push(kvv('Useful component of force', nf(perp, 1) + ' N'));
      out.push(kvv('Efficiency of the angle', pct(Math.sin(rad(ang)), 1) + '  ' + (efficient ? '(perpendicular, maximum torque)' : '(some force wasted along the arm)')));
      out.push('');
      out.push(sub('Power at ' + grp(rpm, 0) + ' rpm'));
      out.push(kvv('Angular speed', nf(omega, 3) + ' rad/s'));
      out.push(kvv('Power', nf(power, 1) + ' W  (' + nf(power / 745.7, 3) + ' hp)'));
      out.push(kvv('In kW', nf(power / 1000, 3) + ' kW'));
      out.push(kvv('Work per revolution', nf(tau * 2 * Math.PI, 2) + ' J'));
      out.push('');
      out.push(sub('Force needed at other angles'));
      out.push(table([['Angle', 'Eff. force', 'Torque', 'Extra force for same torque']].concat([30, 45, 60, 75, 90, 105, 120].map((a) => {
        const s = Math.sin(rad(a));
        return [a + ' deg', nf(f * s, 0) + ' N', nf(r * f * s, 1) + ' Nm', s > 0.001 ? nf((1 / s - 1) * 100, 0) + '%' : 'impossible'];
      })), [-9, -11, -11, -27]));
      out.push('');
      out.push('Torque is maximum at 90 deg and zero when you push straight along the arm - always grip a wrench at a right angle.');
      if (ang < 20) out.push('At this angle almost all your force goes into stretching the arm rather than turning it.');
      if (!efficient) out.push('To get ' + nf(tau, 1) + ' Nm at ' + nf(ang, 0) + ' deg you would need ' + nf(forceForSame, 0) + ' N.');
      return out.join('\n');
    }
  });

  add({
    id: 'velocity-calculator',
    name: 'Velocity Calculator',
    group: 'Physics Calculators',
    desc: 'Average velocity, speed, pace and unit conversions from distance and time, with split tracking.',
    fields: [
      F('d', 'Distance (m)', 5000),
      F('t', 'Time (s)', 1500),
      F('d2', 'Second leg distance (m, 0 = none)', 0),
      F('t2', 'Second leg time (s)', 0)
    ],
    run(v) {
      const d = clamp(num(v.d, 5000), 0, 1e9);
      const t = clamp(num(v.t, 1500), 0.0001, 1e9);
      const d2 = clamp(num(v.d2, 0), 0, 1e9);
      const t2 = clamp(num(v.t2, 0), 0, 1e9);
      const v1 = d / t;
      const totalD = d + d2;
      const totalT = t + t2;
      const avg = totalD / Math.max(0.0001, totalT);
      const harmonic = d2 > 0 && t2 > 0 ? totalD / (d / v1 + d2 / (d2 / t2)) : v1;
      const pace = avg > 0 ? 1000 / avg / 60 : 0;
      const out = [];
      out.push(head('VELOCITY AND SPEED'));
      out.push(kvv('Distance', grp(d, 1) + ' m  (' + nf(d / 1000, 3) + ' km, ' + nf(d / 1609.344, 3) + ' mi)'));
      out.push(kvv('Time', grp(t, 1) + ' s  (' + nf(t / 60, 2) + ' min, ' + nf(t / 3600, 3) + ' h)'));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Speed', nf(v1, 4) + ' m/s'));
      out.push(kvv('In km/h', nf(v1 * 3.6, 2)));
      out.push(kvv('In mph', nf(v1 * 2.236936, 2)));
      out.push(kvv('In knots', nf(v1 * 1.943844, 2)));
      out.push(kvv('In ft/s', nf(v1 * 3.28084, 2)));
      out.push(kvv('Pace', pace > 0 ? nf(pace, 2) + ' min/km  (' + nf(pace * 1.609344, 2) + ' min/mi)' : 'at rest'));
      out.push('');
      if (d2 > 0 && t2 > 0) {
        const v2 = d2 / Math.max(0.0001, t2);
        out.push(sub('Two-leg trip'));
        out.push(kvv('Leg 1', nf(d, 0) + ' m in ' + nf(t, 0) + ' s = ' + nf(v1, 2) + ' m/s'));
        out.push(kvv('Leg 2', nf(d2, 0) + ' m in ' + nf(t2, 0) + ' s = ' + nf(v2, 2) + ' m/s'));
        out.push(kvv('Total', nf(totalD, 0) + ' m in ' + nf(totalT, 1) + ' s'));
        out.push(kvv('Average velocity', nf(avg, 3) + ' m/s  (' + nf(avg * 3.6, 1) + ' km/h)'));
        out.push(kvv('Harmonic mean check', nf(harmonic, 3) + ' m/s - equals the average only for equal distances'));
        out.push('');
      }
      out.push(sub('Same speed in other units'));
      out.push(table([['Speed', 'Time for 1 km', 'Time for 1 mile', 'Time for 5 km']].concat([2, 5, 10, 12.5, 15, 20, 30].map((sp) => [
        nf(sp, 1) + ' m/s', nf(1000 / sp / 60, 2) + ' min', nf(1609.344 / sp / 60, 2) + ' min', nf(5000 / sp / 60, 2) + ' min'
      ])), [-10, -17, -17, -15]));
      out.push('');
      out.push('Speed is a scalar (how fast), velocity is a vector (how fast and which way). Average velocity here ignores direction changes.');
      if (avg > 40) out.push('Above 40 m/s (144 km/h) this is vehicle or projectile territory - check the distance units.');
      return out.join('\n');
    }
  });

  add({
    id: 'wave-speed-calculator',
    name: 'Wave Speed Calculator',
    group: 'Physics Calculators',
    desc: 'Wave speed from frequency and wavelength, or from string tension and mass per length, with period and energy.',
    fields: [
      F('f', 'Frequency (Hz)', 440),
      F('lam', 'Wavelength (m)', 0.78),
      F('tension', 'String tension (N)', 80),
      F('linear', 'String mass per length (g/m)', 5),
      F('amp', 'Amplitude (m)', 0.01)
    ],
    run(v) {
      const f = clamp(num(v.f, 440), 0.0001, 1e12);
      const lam = clamp(num(v.lam, 0.78), 0.000001, 1e9);
      const tension = clamp(num(v.tension, 80), 0.001, 1e6);
      const linear = clamp(num(v.linear, 5), 0.0001, 1e6) / 1000;
      const amp = clamp(num(v.amp, 0.01), 0.000001, 100);
      const vWave = f * lam;
      const period = 1 / f;
      const stringV = Math.sqrt(tension / linear);
      const stringF = 1 / (2 * lam) * stringV;
      const omega = 2 * Math.PI * f;
      const energyDensity = 0.5 * linear * omega * omega * amp * amp;
      const out = [];
      out.push(head('WAVE SPEED'));
      out.push(kvv('Frequency', nf(f, 2) + ' Hz'));
      out.push(kvv('Wavelength', nf(lam, 4) + ' m'));
      out.push('');
      out.push(sub('From frequency and wavelength'));
      out.push(kvv('Speed v = f x lambda', nf(vWave, 3) + ' m/s  (' + nf(vWave * 3.6, 1) + ' km/h)'));
      out.push(kvv('Period T = 1/f', nf(period, 5) + ' s'));
      out.push(kvv('Angular frequency', nf(omega, 2) + ' rad/s'));
      out.push(kvv('Wave number k', nf(2 * Math.PI / lam, 3) + ' rad/m'));
      out.push('');
      out.push(sub('On a string'));
      out.push(kvv('Tension', nf(tension, 1) + ' N'));
      out.push(kvv('Linear density', nf(linear * 1000, 2) + ' g/m'));
      out.push(kvv('Wave speed on this string', nf(stringV, 2) + ' m/s'));
      out.push(kvv('Fundamental frequency at this length', nf(stringF, 2) + ' Hz'));
      out.push(kvv('Tension for ' + nf(f, 0) + ' Hz at this length', nf(linear * Math.pow(2 * f * lam, 2), 2) + ' N'));
      out.push('');
      out.push(sub('Energy'));
      out.push(kvv('Amplitude', nf(amp * 100, 2) + ' cm'));
      out.push(kvv('Average energy per metre', nf(energyDensity, 5) + ' J/m'));
      out.push(kvv('Power carried at this speed', nf(energyDensity * vWave, 4) + ' W'));
      out.push(kvv('Wave intensity factor', nf(amp * amp * f * f, 6)));
      out.push('');
      out.push(sub('Wavelength for common frequencies in air (343 m/s)'));
      out.push(table([['Frequency', 'Wavelength', 'Note']].concat([[100, 'bass'], [440, 'A4'], [1000, 'mid'], [4000, 'treble'], [20000, 'top of hearing']].map(([ff, label]) => [
        grp(ff, 0) + ' Hz', nf(343 / ff, 3) + ' m', label
      ])), [-10, -11, -16]));
      out.push('');
      out.push('v = f x lambda stays constant in one medium: halve the wavelength and the frequency doubles.');
      if (stringV > 1000) out.push('String speed above 1,000 m/s approaches the limit of practical materials - check the tension and mass per length.');
      return out.join('\n');
    }
  });

  add({
    id: 'work-and-power-calculator',
    name: 'Work and Power Calculator',
    group: 'Physics Calculators',
    desc: 'Work done by a force at any angle, power delivered, and the time or energy cost of a task.',
    fields: [
      F('f', 'Force (N)', 250),
      F('d', 'Distance (m)', 12),
      F('ang', 'Angle force to motion (degrees)', 30),
      F('t', 'Time taken (s)', 8),
      F('m', 'Mass lifted (kg)', 20),
      F('h', 'Lift height (m)', 1.5)
    ],
    run(v) {
      const f = clamp(num(v.f, 250), 0, 1e7);
      const d = clamp(num(v.d, 12), 0, 1e7);
      const ang = clamp(num(v.ang, 30), 0, 180);
      const t = clamp(num(v.t, 8), 0.0001, 1e7);
      const m = clamp(num(v.m, 20), 0, 1e6);
      const h = clamp(num(v.h, 1.5), 0, 1e6);
      const W = f * d * Math.cos(rad(ang));
      const P = W / t;
      const lift = m * G0 * h;
      const liftPower = lift / t;
      const wasted = f * d * Math.abs(Math.sin(rad(ang)));
      const out = [];
      out.push(head('WORK AND POWER'));
      out.push(kvv('Force', nf(f, 1) + ' N'));
      out.push(kvv('Distance', nf(d, 2) + ' m'));
      out.push(kvv('Angle to motion', nf(ang, 1) + ' deg'));
      out.push(kvv('Time', nf(t, 2) + ' s'));
      out.push('');
      out.push(sub('Work'));
      out.push(kvv('W = F d cos(theta)', nf(W, 2) + ' J'));
      out.push(kvv('In kilojoules', nf(W / 1000, 3) + ' kJ'));
      out.push(kvv('In kWh', nf(W / 3.6e6, 6) + ' kWh'));
      out.push(kvv('Component wasted sideways', nf(wasted, 1) + ' J'));
      out.push(kvv('Useful fraction', pct(Math.abs(Math.cos(rad(ang))), 1) + '  ' + bar(Math.abs(Math.cos(rad(ang))))));
      out.push('');
      out.push(sub('Power'));
      out.push(kvv('P = W / t', nf(P, 2) + ' W  (' + nf(P / 1000, 3) + ' kW)'));
      out.push(kvv('In horsepower', nf(P / 745.7, 3) + ' hp'));
      out.push(kvv('Energy per hour at this rate', nf(P * 3600 / 3.6e6, 3) + ' kWh'));
      out.push('');
      out.push(sub('Lifting ' + nf(m, 1) + ' kg by ' + nf(h, 2) + ' m'));
      out.push(kvv('Work against gravity', nf(lift, 1) + ' J'));
      out.push(kvv('Power over ' + nf(t, 1) + ' s', nf(liftPower, 1) + ' W'));
      out.push(kvv('Time at ' + nf(P, 0) + ' W', nf(lift / Math.max(0.01, P), 2) + ' s'));
      out.push(kvv('Total work this task', nf(W + lift, 1) + ' J'));
      out.push('');
      out.push(sub('Work for 1 kJ at various angles'));
      out.push(table([['Angle', 'cos', 'Force for 1 kJ over ' + nf(d, 0) + ' m']].concat([0, 15, 30, 45, 60, 90].map((a) => [
        a + ' deg', nf(Math.cos(rad(a)), 3), Math.cos(rad(a)) > 0.001 ? nf(1000 / (d * Math.cos(rad(a))), 1) + ' N' : 'impossible'
      ])), [-9, -8, -27]));
      out.push('');
      out.push('Work is force along the direction of motion: push at 90 deg and you do no work on the object, however tired you get.');
      if (ang > 90) out.push('Past 90 deg the force opposes motion, so the work term is negative - it is removing energy.');
      if (P > 5000) out.push('Sustained ' + nf(P / 1000, 1) + ' kW is machinery territory, not human power (a fit cyclist holds about 0.25 kW).');
      return out.join('\n');
    }
  });

  /* ================= PRESSURE CONVERTERS ================= */

  const pressureTable = (pa, unitLabel, unitVal) => {
    const rows = [
      ['pascal (Pa)', grp(pa, 2)],
      ['kilopascal (kPa)', nf(pa / 1000, 4)],
      ['megapascal (MPa)', nf(pa / 1e6, 6)],
      ['bar', nf(pa / 100000, 5)],
      ['millibar (mbar)', nf(pa / 100, 3)],
      ['psi (lbf/in^2)', nf(pa * 0.0001450377377, 5)],
      ['atmosphere (atm)', nf(pa / 101325, 6)],
      ['torr / mmHg', nf(pa * 0.00750062, 4)],
      ['inches of mercury (inHg)', nf(pa * 0.0002953, 5)],
      ['kgf/cm^2', nf(pa / 98066.5, 5)],
      ['inches of water (inH2O)', nf(pa * 0.00401463, 3)]
    ];
    return table([['Unit', 'Value']].concat(rows), [-26, -18]);
  };

  const pressureContext = (pa) => {
    const lines = [];
    if (pa < 90000) lines.push('Below atmospheric: this is a partial vacuum or a suction reading (gauge pressures can be negative).');
    else if (pa <= 110000) lines.push('Near atmospheric (about 101.3 kPa at sea level).');
    else if (pa <= 350000) lines.push('Typical car tyre pressure range (30-50 psi / 2-3.4 bar).');
    else if (pa <= 1.5e6) lines.push('Small compressor or workshop air tool territory.');
    else if (pa <= 25e6) lines.push('Hydraulic system range - check hose and seal ratings.');
    else lines.push('Very high pressure: industrial or speciality equipment only.');
    const atm = pa / 101325;
    lines.push('That is ' + nf(atm, 4) + ' atmospheres, equal to the pressure under about ' + nf(pa / (997 * G0), 2) + ' m of water.');
    return lines.join('\n');
  };

  add({
    id: 'bar-to-psi-converter',
    name: 'Bar to PSI Converter',
    group: 'Pressure Converters',
    desc: 'Converts bar to psi and every other common pressure unit, with context for typical readings.',
    fields: [
      F('bar', 'Pressure in bar', 2.5),
      F('psi', 'Check a psi value (optional)', 36.26)
    ],
    run(v) {
      const barVal = clamp(num(v.bar, 2.5), 0, 1e9);
      const pa = barVal * 100000;
      const psi = pa * 0.0001450377377;
      const checkPsi = clamp(num(v.psi, 36.26), 0, 1e12);
      const checkBar = checkPsi / 14.5037738;
      const out = [];
      out.push(head('BAR TO PSI'));
      out.push(kvv('Input', nf(barVal, 5) + ' bar'));
      out.push(kvv('Result', nf(psi, 4) + ' psi'));
      out.push(kvv('Exact factor', '1 bar = 14.5037738 psi'));
      out.push('');
      out.push(sub('All units'));
      out.push(pressureTable(pa));
      out.push('');
      out.push(sub('Reverse check'));
      out.push(kvv(nf(checkPsi, 3) + ' psi', nf(checkBar, 5) + ' bar'));
      out.push(kvv('Difference from the bar input', nf(checkBar - barVal, 5) + ' bar'));
      out.push('');
      out.push(sub('Common bar values in psi'));
      out.push(table([['bar', 'psi']].concat([1, 1.5, 2, 2.2, 2.5, 3, 4, 6, 8, 10, 16, 25].map((b) => [
        nf(b, 1), nf(b * 14.5037738, 1)
      ])), [-8, -10]));
      out.push('');
      out.push(sub('Context'));
      out.push(pressureContext(pa));
      out.push('');
      out.push('Gauge pressure (what a tyre or compressor gauge shows) excludes atmospheric pressure; absolute pressure adds 1.013 bar.');
      return out.join('\n');
    }
  });

  add({
    id: 'kpa-to-psi-converter',
    name: 'kPa to psi Converter',
    group: 'Pressure Converters',
    desc: 'Converts kilopascals to psi and the full pressure unit set, useful for tyre placards and boost readings.',
    fields: [
      F('kpa', 'Pressure in kPa', 220),
      F('psi', 'Check a psi value (optional)', 31.91)
    ],
    run(v) {
      const kpa = clamp(num(v.kpa, 220), 0, 1e12);
      const pa = kpa * 1000;
      const psi = pa * 0.0001450377377;
      const checkPsi = clamp(num(v.psi, 31.91), 0, 1e12);
      const checkKpa = checkPsi * 6.89475729;
      const out = [];
      out.push(head('KPA TO PSI'));
      out.push(kvv('Input', nf(kpa, 4) + ' kPa'));
      out.push(kvv('Result', nf(psi, 4) + ' psi'));
      out.push(kvv('Exact factor', '1 kPa = 0.1450377 psi'));
      out.push('');
      out.push(sub('All units'));
      out.push(pressureTable(pa));
      out.push('');
      out.push(sub('Reverse check'));
      out.push(kvv(nf(checkPsi, 3) + ' psi', nf(checkKpa, 3) + ' kPa'));
      out.push(kvv('Difference from the kPa input', nf(checkKpa - kpa, 3) + ' kPa'));
      out.push('');
      out.push(sub('Car tyre placard values'));
      out.push(table([['kPa', 'psi', 'bar']].concat([180, 200, 210, 220, 230, 240, 250, 280, 300].map((k) => [
        nf(k, 0), nf(k * 0.1450377, 1), nf(k / 100, 2)
      ])), [-8, -8, -8]));
      out.push('');
      out.push(sub('Context'));
      out.push(pressureContext(pa));
      out.push('');
      out.push('Many European cars list only kPa on the door placard: divide by 6.895 to get psi, or multiply by 0.145.');
      return out.join('\n');
    }
  });

  add({
    id: 'psi-to-bar-converter',
    name: 'PSI to Bar Converter',
    group: 'Pressure Converters',
    desc: 'Converts psi to bar and the other pressure units, with boost and tyre examples.',
    fields: [
      F('psi', 'Pressure in psi', 35),
      F('bar', 'Check a bar value (optional)', 2.41)
    ],
    run(v) {
      const psi = clamp(num(v.psi, 35), 0, 1e12);
      const pa = psi * 6894.75729;
      const barOut = psi / 14.5037738;
      const checkBar = clamp(num(v.bar, 2.41), 0, 1e9);
      const checkPsi = checkBar * 14.5037738;
      const out = [];
      out.push(head('PSI TO BAR'));
      out.push(kvv('Input', nf(psi, 4) + ' psi'));
      out.push(kvv('Result', nf(barOut, 5) + ' bar'));
      out.push(kvv('Exact factor', '1 psi = 0.0689476 bar'));
      out.push('');
      out.push(sub('All units'));
      out.push(pressureTable(pa));
      out.push('');
      out.push(sub('Reverse check'));
      out.push(kvv(nf(checkBar, 4) + ' bar', nf(checkPsi, 3) + ' psi'));
      out.push(kvv('Difference from the psi input', nf(checkPsi - psi, 3) + ' psi'));
      out.push('');
      out.push(sub('Boost and tyre values'));
      out.push(table([['psi', 'bar', 'kPa']].concat([10, 14.5, 20, 29, 35, 40, 50, 60, 90].map((p) => [
        nf(p, 1), nf(p / 14.5037738, 3), nf(p * 6.89475729, 0)
      ])), [-8, -9, -9]));
      out.push('');
      out.push(sub('Context'));
      out.push(pressureContext(pa));
      out.push('');
      out.push('Turbo boost is usually quoted in psi or bar above atmospheric: 14.5 psi of boost is about 1 bar gauge, 2 bar absolute.');
      return out.join('\n');
    }
  });

  add({
    id: 'psi-to-kpa-converter',
    name: 'psi to kPa Converter',
    group: 'Pressure Converters',
    desc: 'Converts psi to kilopascals with the full pressure unit table and water-column equivalents.',
    fields: [
      F('psi', 'Pressure in psi', 32),
      F('kpa', 'Check a kPa value (optional)', 220.6)
    ],
    run(v) {
      const psi = clamp(num(v.psi, 32), 0, 1e12);
      const pa = psi * 6894.75729;
      const kpa = pa / 1000;
      const checkKpa = clamp(num(v.kpa, 220.6), 0, 1e12);
      const checkPsi = checkKpa / 6.89475729;
      const out = [];
      out.push(head('PSI TO KPA'));
      out.push(kvv('Input', nf(psi, 4) + ' psi'));
      out.push(kvv('Result', nf(kpa, 4) + ' kPa'));
      out.push(kvv('Exact factor', '1 psi = 6.894757 kPa'));
      out.push('');
      out.push(sub('All units'));
      out.push(pressureTable(pa));
      out.push('');
      out.push(sub('Reverse check'));
      out.push(kvv(nf(checkKpa, 3) + ' kPa', nf(checkPsi, 4) + ' psi'));
      out.push(kvv('Difference from the psi input', nf(checkPsi - psi, 4) + ' psi'));
      out.push('');
      out.push(sub('Pressure head equivalents'));
      out.push(table([['Fluid', 'Head (m)', 'Head (ft)']].concat([
        ['Water', pa / (997 * G0)],
        ['Sea water', pa / (1025 * G0)],
        ['Mercury', pa / (13546 * G0)],
        ['Air (1.2 kg/m^3)', pa / (1.2 * G0)]
      ].map(([nm2, h]) => [nm2, nf(h, 3), nf(h * 3.28084, 2)])), [-20, -12, -12]));
      out.push('');
      out.push(sub('Context'));
      out.push(pressureContext(pa));
      out.push('');
      out.push('A 32 psi tyre is about 220 kPa: matching the placard unit matters because gauges drift by 5-10 kPa.');
      return out.join('\n');
    }
  });

  /* ================= STUDENT CALCULATORS ================= */

  const interpPct = (tbl, x) => {
    const t = tbl.slice().sort((a, b) => a[0] - b[0]);
    if (x <= t[0][0]) return t[0][1];
    if (x >= t[t.length - 1][0]) return t[t.length - 1][1];
    for (let i = 1; i < t.length; i++) {
      if (x <= t[i][0]) {
        const [x0, y0] = t[i - 1], [x1, y1] = t[i];
        return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
      }
    }
    return 0;
  };

  const ACT_PCT = [[1, 1], [11, 2], [12, 5], [13, 9], [14, 14], [15, 19], [16, 24], [17, 30], [18, 36], [19, 43], [20, 49], [21, 54], [22, 60], [23, 65], [24, 70], [25, 74], [26, 77], [27, 82], [28, 87], [29, 90], [30, 93], [31, 95], [32, 97], [33, 98], [34, 99], [36, 99]];
  const SAT_PCT = [[400, 1], [600, 2], [700, 5], [800, 12], [900, 24], [1000, 40], [1100, 58], [1200, 74], [1300, 86], [1400, 94], [1500, 98], [1600, 99]];
  const CONCORD = [[400, 0], [690, 11], [730, 12], [770, 14], [830, 16], [890, 18], [930, 19], [970, 20], [1010, 21], [1050, 22], [1090, 23], [1130, 24], [1170, 25], [1210, 26], [1250, 27], [1290, 28], [1330, 29], [1360, 30], [1400, 31], [1450, 33], [1500, 34], [1540, 35], [1600, 36]];

  add({
    id: 'act-score-calculator',
    name: 'ACT Score Calculator',
    group: 'Student Calculators',
    desc: 'Composite ACT score and percentiles from the four section scores, with the points needed for the next tier.',
    fields: [
      F('eng', 'English (1-36)', 28),
      F('math', 'Mathematics (1-36)', 26),
      F('read', 'Reading (1-36)', 30),
      F('sci', 'Science (1-36)', 27),
      F('target', 'Target composite', 30)
    ],
    run(v) {
      const sec = (x, fb) => clamp(Math.round(num(x, fb)), 1, 36);
      const e = sec(v.eng, 28), mth = sec(v.math, 26), r = sec(v.read, 30), s = sec(v.sci, 27);
      const target = clamp(Math.round(num(v.target, 30)), 1, 36);
      const sum = e + mth + r + s;
      const raw = sum / 4;
      const composite = Math.round(raw);
      const pctile = Math.round(interpPct(ACT_PCT, composite));
      const secRows = [['Section', 'Score', 'Percentile', 'Band']];
      [[e, 'English'], [mth, 'Mathematics'], [r, 'Reading'], [s, 'Science']].forEach(([sc, nm2]) => {
        secRows.push([nm2, String(sc), String(Math.round(interpPct(ACT_PCT, sc))), sc >= 30 ? 'top tier' : sc >= 24 ? 'competitive' : sc >= 18 ? 'average' : 'needs work']);
      });
      const weakest = Math.min(e, mth, r, s);
      const gap = target - composite;
      const pointsNeeded = gap > 0 ? gap * 4 : 0;
      const out = [];
      out.push(head('ACT SCORE'));
      out.push(kvv('Section scores', 'E ' + e + ' / M ' + mth + ' / R ' + r + ' / S ' + s));
      out.push(kvv('Sum of sections', String(sum)));
      out.push(kvv('Average', nf(raw, 2)));
      out.push(kvv('Composite (rounded)', String(composite) + ' / 36'));
      out.push(kvv('National percentile', 'about ' + ord(pctile)));
      out.push('');
      out.push(sub('Section detail'));
      out.push(table(secRows, [-14, -6, -12, -13]));
      out.push('');
      out.push(sub('Target of ' + target));
      out.push(kvv('Gap', (gap <= 0 ? 'already at or above target' : gap + ' composite point(s)')));
      if (gap > 0) {
        out.push(kvv('Total section points needed', String(pointsNeeded)));
        out.push(kvv('Most efficient route', 'Lift the lowest section (' + weakest + ') by ' + Math.min(12, pointsNeeded) + ' points'));
        out.push(kvv('Or spread evenly', '+' + Math.ceil(pointsNeeded / 4) + ' per section'));
      }
      out.push('');
      out.push(sub('Composite to percentile'));
      out.push(table([['Composite', 'Percentile']].concat([18, 21, 24, 27, 30, 32, 34, 36].map((c) => [
        String(c), String(Math.round(interpPct(ACT_PCT, c)))
      ])), [-11, -11]));
      out.push('');
      out.push('The composite is the rounded average of four sections; a 0.5 rounds up. Scoring above 30 puts you in roughly the top 7%.');
      if (raw % 1 === 0.5) out.push('Your average sits exactly on .5, so it rounds up to ' + composite + '.');
      return out.join('\n');
    }
  });

  add({
    id: 'ap-score-calculator',
    name: 'AP Score Calculator',
    group: 'Student Calculators',
    desc: 'Estimates an AP 1-5 score from multiple-choice and free-response percentages using subject cut points.',
    fields: [
      S('sub', 'AP subject', 'Calculus AB', ['Calculus AB', 'Biology', 'Chemistry', 'Physics 1', 'English Language', 'US History', 'Psychology', 'Statistics']),
      F('mcq', 'Multiple-choice correct', 32),
      F('mcqTotal', 'Multiple-choice questions', 45),
      F('frq', 'Free-response points earned', 30),
      F('frqTotal', 'Free-response points available', 54),
      F('mcqW', 'Multiple-choice weight (%)', 50)
    ],
    run(v) {
      const subject = sv(v.sub, 'Calculus AB');
      const mcq = clamp(num(v.mcq, 32), 0, 200);
      const mcqTotal = clamp(num(v.mcqTotal, 45), 1, 200);
      const frq = clamp(num(v.frq, 30), 0, 400);
      const frqTotal = clamp(num(v.frqTotal, 54), 1, 400);
      const mcqW = clamp(num(v.mcqW, 50), 0, 100) / 100;
      const cuts = {
        'Calculus AB': [0.66, 0.55, 0.40, 0.28],
        'Biology': [0.78, 0.67, 0.52, 0.36],
        'Chemistry': [0.74, 0.62, 0.47, 0.33],
        'Physics 1': [0.70, 0.58, 0.44, 0.30],
        'English Language': [0.80, 0.68, 0.52, 0.36],
        'US History': [0.79, 0.68, 0.52, 0.36],
        'Psychology': [0.77, 0.66, 0.50, 0.34],
        'Statistics': [0.72, 0.60, 0.45, 0.31]
      };
      const [c5, c4, c3, c2] = cuts[subject] || cuts['Calculus AB'];
      const mcqPct = clamp(mcq / mcqTotal, 0, 1);
      const frqPct = clamp(frq / frqTotal, 0, 1);
      const composite = mcqPct * mcqW + frqPct * (1 - mcqW);
      const score = composite >= c5 ? 5 : composite >= c4 ? 4 : composite >= c3 ? 3 : composite >= c2 ? 2 : 1;
      const needed = (cut) => Math.max(0, (cut - mcqPct * mcqW) / Math.max(0.0001, 1 - mcqW));
      const out = [];
      out.push(head('AP SCORE ESTIMATE'));
      out.push(kvv('Subject', subject));
      out.push(kvv('Multiple choice', mcq + '/' + mcqTotal + '  =  ' + pct(mcqPct, 1)));
      out.push(kvv('Free response', nf(frq, 1) + '/' + nf(frqTotal, 0) + '  =  ' + pct(frqPct, 1)));
      out.push(kvv('Weighting', pct(mcqW, 0) + ' MCQ / ' + pct(1 - mcqW, 0) + ' FRQ'));
      out.push('');
      out.push(sub('Composite'));
      out.push(kvv('Weighted composite', pct(composite, 2) + '  ' + bar(composite)));
      out.push(kvv('Estimated AP score', String(score) + ' / 5'));
      out.push('');
      out.push(sub('Cut points for ' + subject + ' (typical)'));
      out.push(table([['Score', 'Composite needed', 'You are', 'Status']].concat([
        [5, c5], [4, c4], [3, c3], [2, c2]
      ].map(([sc, cut]) => [
        String(sc), pct(cut, 0), nf(composite * 100, 1) + '%', composite >= cut ? 'reached' : 'short by ' + nf((cut - composite) * 100, 1) + ' pts'
      ])), [-7, -18, -10, -17]));
      out.push('');
      out.push(sub('What the next score needs'));
      if (score < 5) {
        out.push(kvv('For a 5: FRQ percent needed', pct(needed(c5), 1) + '  (' + nf(needed(c5) * frqTotal, 0) + ' of ' + nf(frqTotal, 0) + ' pts)'));
        out.push(kvv('Or MCQ correct needed', nf(Math.max(0, (c5 - frqPct * (1 - mcqW)) / mcqW) * mcqTotal, 0) + ' of ' + mcqTotal));
      }
      if (score < 4) out.push(kvv('For a 4: FRQ percent needed', pct(needed(c4), 1)));
      out.push('');
      out.push(sub('Score distribution (typical)'));
      out.push(table([['Score', 'Share of candidates']].concat([['5', '10-20%'], ['4', '15-25%'], ['3', '20-30%'], ['2', '15-25%'], ['1', '10-25%']]), [-8, -20]));
      out.push('');
      out.push('Cut points are set after each exam, so treat this as a guide, not a promise. Most colleges award credit for a 4 or 5.');
      return out.join('\n');
    }
  });

  add({
    id: 'cgpa-to-percentage-converter',
    name: 'CGPA to Percentage Converter',
    group: 'Student Calculators',
    desc: 'Converts CGPA to percentage with CBSE, simple and university-style formulas, plus a lookup table.',
    fields: [
      F('cgpa', 'CGPA', 8.2),
      F('scale', 'CGPA scale', 10),
      S('mode', 'Conversion rule', 'CBSE (CGPA x 9.5)', ['CBSE (CGPA x 9.5)', 'Simple (CGPA x 10)', '(CGPA - 0.75) x 10', 'Custom multiplier']),
      F('mult', 'Custom multiplier', 9.5)
    ],
    run(v) {
      const cgpa = clamp(num(v.cgpa, 8.2), 0, 100);
      const scale = clamp(num(v.scale, 10), 1, 100);
      const mode = sv(v.mode, 'CBSE (CGPA x 9.5)');
      const mult = clamp(num(v.mult, 9.5), 1, 20);
      const norm = cgpa / scale;
      let pctVal;
      if (mode.indexOf('CBSE') === 0) pctVal = cgpa * 9.5;
      else if (mode.indexOf('Simple') === 0) pctVal = cgpa * 10;
      else if (mode.indexOf('(CGPA') === 0) pctVal = (cgpa - 0.75) * 10;
      else pctVal = cgpa * mult;
      pctVal = clamp(pctVal, 0, 100);
      const cbse = clamp(cgpa * 9.5, 0, 100);
      const simple = clamp(cgpa * 10, 0, 100);
      const uni = clamp((cgpa - 0.75) * 10, 0, 100);
      const grade = pctVal >= 90 ? 'A+ / O (outstanding)' : pctVal >= 80 ? 'A (very good)' : pctVal >= 70 ? 'B+ (good)' : pctVal >= 60 ? 'B (above average)' : pctVal >= 50 ? 'C (average)' : pctVal >= 40 ? 'D (pass)' : 'F (fail)';
      const out = [];
      out.push(head('CGPA TO PERCENTAGE'));
      out.push(kvv('CGPA', nf(cgpa, 3) + ' / ' + nf(scale, 0)));
      out.push(kvv('Normalised', pct(norm, 2) + ' of the scale'));
      out.push(kvv('Rule used', mode));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Percentage', nf(pctVal, 2) + '%'));
      out.push(kvv('Band', grade));
      out.push(kvv('Equivalent GPA (4.0 scale)', nf(clamp(norm * 4, 0, 4), 2)));
      out.push(kvv('Equivalent GPA (5.0 scale)', nf(clamp(norm * 5, 0, 5), 2)));
      out.push('');
      out.push(sub('All common rules'));
      out.push(table([
        ['Rule', 'Formula', 'Percentage'],
        ['CBSE', 'CGPA x 9.5', nf(cbse, 2) + '%'],
        ['Simple', 'CGPA x 10', nf(simple, 2) + '%'],
        ['University', '(CGPA - 0.75) x 10', nf(uni, 2) + '%'],
        ['Custom', 'CGPA x ' + nf(mult, 2), nf(clamp(cgpa * mult, 0, 100), 2) + '%']
      ], [-13, -18, -12]));
      out.push('');
      out.push(sub('Lookup (CBSE rule)'));
      out.push(table([['CGPA', 'Percentage', 'Band']].concat([6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((c) => [
        nf(c, 1), nf(clamp(c * 9.5, 0, 100), 1) + '%', c * 9.5 >= 90 ? 'A+' : c * 9.5 >= 80 ? 'A' : c * 9.5 >= 70 ? 'B+' : c * 9.5 >= 60 ? 'B' : 'C'
      ])), [-8, -12, -6]));
      out.push('');
      out.push('Use the rule printed on your own marksheet or transcript - universities differ, and CBSE is 9.5 while many state boards use a straight x10.');
      if (pctVal === 0) out.push('A CGPA of zero gives zero percent; check the input if that is unexpected.');
      return out.join('\n');
    }
  });

  add({
    id: 'citation-generator-apa-mla-chicago',
    name: 'Citation Generator (APA/MLA/Chicago)',
    group: 'Student Calculators',
    desc: 'Builds APA 7, MLA 9 and Chicago reference entries plus in-text citations from one set of source details.',
    fields: [
      X('authors', 'Authors (Last, First; use ; between authors)', 'Sharma, Anita; Verma, Rajesh'),
      X('title', 'Title', 'Foundations of applied climatology'),
      F('year', 'Year', 2024),
      X('publisher', 'Publisher / journal', 'Oxford University Press'),
      X('url', 'URL or DOI', 'https://doi.org/10.1000/xyz123'),
      X('accessed', 'Accessed date (YYYY-MM-DD)', '2027-01-02'),
      S('style', 'Primary style', 'APA 7', ['APA 7', 'MLA 9', 'Chicago 17 (notes)'])
    ],
    run(v) {
      const authorsRaw = sv(strip(v.authors), 'Sharma, Anita; Verma, Rajesh');
      const title = sv(strip(v.title), 'Untitled source');
      const year = clamp(Math.round(num(v.year, 2024)), 1000, 2100);
      const publisher = sv(strip(v.publisher), 'Publisher not stated');
      const url = sv(strip(v.url), '');
      const accessed = sv(strip(v.accessed), '2027-01-02');
      const style = sv(v.style, 'APA 7');
      const names = authorsRaw.split(';').map((x) => x.trim()).filter(Boolean);
      const parse = (n) => {
        if (n.indexOf(',') >= 0) {
          const [last, first] = n.split(',');
          return { last: last.trim(), first: first.trim() };
        }
        const parts = n.split(/\s+/);
        return { last: parts.length > 1 ? parts[parts.length - 1] : n, first: parts.length > 1 ? parts.slice(0, -1).join(' ') : '' };
      };
      const people = names.map(parse);
      const initials = (first) => first.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + '.').join(' ');
      const apaAuthors = people.length === 0 ? 'Anonymous' : people.length === 1 ? people[0].last + ', ' + initials(people[0].first)
        : people.length === 2 ? people[0].last + ', ' + initials(people[0].first) + ', & ' + people[1].last + ', ' + initials(people[1].first)
          : people.slice(0, 19).map((p) => p.last + ', ' + initials(p.first)).join(', ') + ', & ' + people[people.length - 1].last;
      const mlaAuthors = people.length === 0 ? '' : people.length === 1 ? people[0].last + ', ' + people[0].first + '. '
        : people.length === 2 ? people[0].last + ', ' + people[0].first + ', and ' + people[1].first + ' ' + people[1].last + '. '
          : people[0].last + ', ' + people[0].first + ', et al. ';
      const chiAuthors = people.length === 0 ? '' : people.length === 1 ? people[0].last + ', ' + people[0].first + '. '
        : people.length <= 3 ? people.map((p, i) => (i === 0 ? p.last + ', ' + p.first : p.first + ' ' + p.last)).join(people.length === 2 ? ', and ' : ', ') + '. '
          : people[0].last + ', ' + people[0].first + ', et al. ';
      const apaRef = apaAuthors + ' (' + year + '). ' + title + '. ' + publisher + (url ? '. ' + url : '') + '.';
      const mlaRef = mlaAuthors + title + '. ' + publisher + ', ' + year + (url ? ', ' + url : '') + '. Accessed ' + accessed + '.';
      const chiRef = chiAuthors + title + '. ' + publisher + ', ' + year + (url ? '. ' + url : '') + '.';
      const firstInText = people.length ? people[0].last : 'Anonymous';
      const apaInText = people.length <= 2 ? '(' + people.map((p) => p.last).join(' & ') + ', ' + year + ')' : '(' + firstInText + ' et al., ' + year + ')';
      const mlaInText = people.length === 0 ? '(Anonymous)' : people.length === 1 ? '(' + firstInText + ')' : people.length === 2 ? '(' + people[0].last + ' and ' + people[1].last + ')' : '(' + firstInText + ' et al.)';
      const chiNote = '1. ' + people.map((p) => p.first + ' ' + p.last).join(', ') + ', "' + title + '" (' + publisher + ', ' + year + '), ' + (url || 'n.p.') + '.';
      const out = [];
      out.push(head('CITATION  ' + style));
      out.push(kvv('Source', title + ' (' + year + ')'));
      out.push(kvv('Authors', people.map((p) => p.last + (p.first ? ', ' + p.first : '')).join('; ') || 'none given'));
      out.push('');
      out.push(sub('APA 7 — reference list'));
      out.push(apaRef);
      out.push('');
      out.push(sub('MLA 9 — works cited'));
      out.push(mlaRef);
      out.push('');
      out.push(sub('Chicago 17 — bibliography'));
      out.push(chiRef);
      out.push('');
      out.push(sub('In-text / footnote'));
      out.push(kvv('APA parenthetical', apaInText));
      out.push(kvv('MLA parenthetical', mlaInText));
      out.push(kvv('Chicago note', chiNote));
      out.push('');
      out.push(sub('Checklist'));
      out.push(kvv('Alphabetical order', 'Sort references by first author surname (' + firstInText + ')'));
      out.push(kvv('Hanging indent', 'APA and Chicago: 1.27 cm; MLA: 1.27 cm on the second line'));
      out.push(kvv('Italics', 'Titles of books and journals are italic, article titles are not'));
      out.push(kvv('URL check', url.indexOf('http') === 0 ? 'valid scheme' : 'add https:// if this is a web source'));
      out.push('');
      out.push('One detail per field: this generator writes the whole entry, so verify the publisher and DOI against the source page.');
      return out.join('\n');
    }
  });

  add({
    id: 'classroom-seating-chart-maker',
    name: 'Classroom Seating Chart Maker',
    group: 'Student Calculators',
    desc: 'Turns a class list into an ordered seating grid, pod groups or a U-shape, with row and group lists.',
    fields: [
      TA('names', 'Students (one per line or comma-separated)', 'Aarav Sharma, Diya Patel, Rohan Verma, Ananya Iyer, Kabir Singh, Meera Nair, Vivaan Joshi, Sara Khan, Arjun Rao, Isha Gupta, Neel Mehta, Tara Bose'),
      F('rows', 'Rows', 4),
      F('cols', 'Columns', 4),
      S('layout', 'Layout', 'Rows and columns', ['Rows and columns', 'Pods of 4', 'U-shape', 'Pairs']),
      F('aisle', 'Aisle after column (0 = none)', 2),
      S('order', 'Seating order', 'Alphabetical', ['Alphabetical', 'As listed', 'Reverse alphabetical'])
    ],
    run(v) {
      let list = itemsList(v.names).filter((n) => !/^(nan|infinity|-infinity|undefined|null)$/i.test(n));
      if (!list.length) list = ['Student 1', 'Student 2', 'Student 3'];
      const rows = clamp(Math.round(num(v.rows, 4)), 1, 15);
      const cols = clamp(Math.round(num(v.cols, 4)), 1, 12);
      const layout = sv(v.layout, 'Rows and columns');
      const aisle = clamp(Math.round(num(v.aisle, 2)), 0, cols);
      const order = sv(v.order, 'Alphabetical');
      if (order === 'Alphabetical') list = list.slice().sort((a, b) => a.localeCompare(b));
      else if (order === 'Reverse alphabetical') list = list.slice().sort((a, b) => b.localeCompare(a));
      const seats = rows * cols;
      const short = (n) => {
        const parts = n.split(/\s+/);
        return (parts[0].slice(0, 9) + (parts[1] ? ' ' + parts[1][0] + '.' : '')).slice(0, 12);
      };
      const grid = [];
      for (let r = 0; r < rows; r++) {
        const line = [];
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          line.push(idx < list.length ? short(list[idx]).padEnd(13) : '(empty)'.padEnd(13));
          if (aisle > 0 && aisle < cols && c === aisle - 1) line.push('  ');
        }
        grid.push('Row ' + (r + 1) + ' | ' + line.join(' | '));
      }
      const out = [];
      out.push(head('SEATING CHART'));
      out.push(kvv('Students', String(list.length)));
      out.push(kvv('Seats on the grid', String(seats) + ' (' + rows + ' rows x ' + cols + ' columns)'));
      out.push(kvv('Layout', layout + ', ordered ' + order.toLowerCase()));
      out.push(kvv('Empty seats', String(Math.max(0, seats - list.length)) + (list.length > seats ? ' - ' + (list.length - seats) + ' students over capacity' : '')));
      out.push('');
      out.push(sub('Front of the room'));
      out.push(grid.join('\n'));
      out.push('');
      if (layout === 'Pods of 4') {
        out.push(sub('Pods'));
        for (let i = 0; i < list.length; i += 4) {
          const pod = list.slice(i, i + 4).map((n) => n.split(' ')[0]);
          out.push('Pod ' + (Math.floor(i / 4) + 1) + ': ' + pod.join(', '));
        }
        out.push('');
      } else if (layout === 'Pairs') {
        out.push(sub('Pairs'));
        for (let i = 0; i < list.length; i += 2) {
          out.push('Pair ' + (Math.floor(i / 2) + 1) + ': ' + (list[i] || '-') + ' / ' + (list[i + 1] || 'needs a partner'));
        }
        out.push('');
      } else if (layout === 'U-shape') {
        out.push(sub('U-shape arrangement'));
        const perSide = Math.ceil((list.length - Math.ceil(list.length / 3)) / 2);
        out.push('Back row: ' + list.slice(0, Math.ceil(list.length / 3)).join(', '));
        out.push('Left side: ' + list.slice(Math.ceil(list.length / 3), Math.ceil(list.length / 3) + perSide).join(', '));
        out.push('Right side: ' + list.slice(Math.ceil(list.length / 3) + perSide).join(', '));
        out.push('');
      }
      out.push(sub('Rows at a glance'));
      for (let r = 0; r < Math.min(rows, 10); r++) {
        const start = r * cols;
        const slice = list.slice(start, start + cols);
        out.push('Row ' + (r + 1) + ' (' + slice.length + '): ' + (slice.length ? slice.join(', ') : 'empty'));
      }
      out.push('');
      out.push(sub('Practical notes'));
      out.push(kvv('Front row', Math.min(cols, list.length) + ' seats, best for attention and board work'));
      out.push(kvv('Rotate', 'Shift each row one seat right every week so nobody owns the back corner'));
      out.push(kvv('Buddy pairs', 'Pair a stronger reader with a quieter student, then swap after two weeks'));
      out.push(kvv('Line of sight', 'Keep the aisle clear of bags and check every seat can see the board'));
      out.push('');
      out.push('Names are shortened to fit the grid; print the row lists above for the full names.');
      return out.join('\n');
    }
  });

  add({
    id: 'cornell-notes-generator',
    name: 'Cornell Notes Generator',
    group: 'Student Calculators',
    desc: 'Formats your notes into the Cornell cue, notes and summary layout and pulls out likely cue keywords.',
    fields: [
      X('topic', 'Topic / lecture title', 'Photosynthesis: light reactions'),
      TA('notes', 'Notes (one idea per line)', 'Chloroplast is the site of photosynthesis\nThylakoid membranes hold photosystems I and II\nLight energy splits water, releasing oxygen\nATP and NADPH are produced in the light reactions\nCalvin cycle uses ATP and NADPH in the stroma\nCarbon fixation by RuBisCO'),
      TA('cues', 'Cue questions (optional, one per line)', 'Where does it happen?\nWhat splits water?\nWhat does the Calvin cycle need?'),
      X('date', 'Date', '2027-01-02'),
      TA('summary', 'Summary (optional)', 'Light reactions in the thylakoids split water to make ATP and NADPH, which the Calvin cycle in the stroma uses to fix carbon.')
    ],
    run(v) {
      const topic = sv(strip(v.topic), 'Untitled topic');
      const date = sv(strip(v.date), '2027-01-02');
      const junk = /^(nan|infinity|-infinity|undefined|null)$/i;
      let notes = linesList(v.notes).map((x) => x.trim()).filter((x) => x && !junk.test(x));
      if (!notes.length) notes = ['Add your notes, one idea per line.'];
      let cues = linesList(v.cues).map((x) => x.trim()).filter((x) => x && !junk.test(x));
      const stop = ['the', 'and', 'that', 'with', 'from', 'this', 'are', 'was', 'for', 'into', 'its', 'used', 'uses', 'one', 'per', 'not'];
      if (!cues.length) {
        cues = notes.slice(0, 8).map((line) => {
          const words = line.replace(/[^A-Za-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && stop.indexOf(w.toLowerCase()) < 0);
          const key = words.slice(0, 2).join(' ');
          return key ? key.charAt(0).toUpperCase() + key.slice(1) + '?' : 'Key idea?';
        });
      }
      const summary = sv(strip(v.summary), 'In one sentence: ' + notes[0].replace(/\.$/, '') + '.');
      const width = 62;
      const wrap = (text, w) => {
        const words = String(text).split(/\s+/);
        const rows = [];
        let line = '';
        words.forEach((word) => {
          if ((line + ' ' + word).trim().length > w) { if (line) rows.push(line.trim()); line = word; }
          else line += ' ' + word;
        });
        if (line.trim()) rows.push(line.trim());
        return rows;
      };
      const sums = wrap(summary, width);
      const out = [];
      out.push(head('CORNELL NOTES'));
      out.push(kvv('Topic', topic));
      out.push(kvv('Date', date));
      out.push(kvv('Notes captured', String(notes.length) + ' lines, ' + String(notes.reduce((a, s) => a + s.split(/\s+/).length, 0)) + ' words'));
      out.push('');
      out.push(sub('Cue column | Notes'));
      const cueRows = [];
      cues.forEach((c) => {
        const parts = wrap(c, 23);
        parts.forEach((part, i) => cueRows.push(i === 0 ? part : '  ' + part));
      });
      const lines = Math.max(cueRows.length, notes.length);
      for (let i = 0; i < Math.min(lines, 26); i++) {
        const cue = (cueRows[i] || '').padEnd(24).slice(0, 24);
        const note = (notes[i] || '').slice(0, width);
        out.push((cue + ' | ' + note).replace(/\s+$/, ''));
      }
      if (lines > 26) out.push('... ' + (lines - 26) + ' more lines');
      out.push('');
      out.push(sub('Summary'));
      out.push(sums.join('\n'));
      out.push('');
      out.push(sub('Study actions'));
      out.push(kvv('Review 1', 'Tonight: cover the notes, answer each cue out loud'));
      out.push(kvv('Review 2', 'In 3 days: rewrite the summary from memory'));
      out.push(kvv('Review 3', 'In 7 days: quiz yourself on the cues in random order'));
      out.push(kvv('Cue coverage', cues.length + ' cues for ' + notes.length + ' note lines' + (cues.length < notes.length ? ' - consider splitting longer sections' : '')));
      out.push('');
      out.push('The Cornell layout is 6 cm of cue column, a wide notes area and a 5 cm summary band at the bottom.');
      return out.join('\n');
    }
  });

  add({
    id: 'easy-grader-ez-grader',
    name: 'Easy Grader (EZ Grader)',
    group: 'Student Calculators',
    desc: 'Turns correct or wrong answers into a percentage, letter grade and a full grading-scale table.',
    fields: [
      F('total', 'Total questions / points', 25),
      F('wrong', 'Number wrong', 3),
      F('correct', 'Or number correct (0 = use wrong)', 0),
      S('scale', 'Grading scale', 'Standard 10-point', ['Standard 10-point', 'Plus/minus scale', 'Strict (90/80/70/60)', 'Pass-fail (40% pass)'])
    ],
    run(v) {
      const total = clamp(Math.round(num(v.total, 25)), 1, 10000);
      const wrongIn = clamp(Math.round(num(v.wrong, 3)), 0, total);
      const correctIn = Math.round(num(v.correct, 0));
      const correct = correctIn > 0 ? clamp(correctIn, 0, total) : total - wrongIn;
      const wrong = total - correct;
      const pctVal = correct / total * 100;
      const scale = sv(v.scale, 'Standard 10-point');
      const gradeFor = (p) => {
        if (scale.indexOf('Plus') === 0) {
          return p >= 97 ? 'A+' : p >= 93 ? 'A' : p >= 90 ? 'A-' : p >= 87 ? 'B+' : p >= 83 ? 'B' : p >= 80 ? 'B-' : p >= 77 ? 'C+' : p >= 73 ? 'C' : p >= 70 ? 'C-' : p >= 67 ? 'D+' : p >= 63 ? 'D' : p >= 60 ? 'D-' : 'F';
        }
        if (scale.indexOf('Strict') === 0) return p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F';
        if (scale.indexOf('Pass') === 0) return p >= 40 ? 'Pass' : 'Fail';
        return p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F';
      };
      const grade = gradeFor(pctVal);
      const scaleRows = scale.indexOf('Plus') === 0
        ? [['A', '93-100'], ['A-', '90-92'], ['B+', '87-89'], ['B', '83-86'], ['B-', '80-82'], ['C+', '77-79'], ['C', '73-76'], ['C-', '70-72'], ['D', '60-69'], ['F', 'below 60']]
        : scale.indexOf('Strict') === 0
          ? [['A', '90-100'], ['B', '80-89'], ['C', '70-79'], ['D', '60-69'], ['F', 'below 60']]
          : scale.indexOf('Pass') === 0
            ? [['Pass', '40-100'], ['Fail', 'below 40']]
            : [['A', '90-100'], ['B', '80-89'], ['C', '70-79'], ['D', '60-69'], ['F', 'below 60']];
      const out = [];
      out.push(head('GRADE'));
      out.push(kvv('Questions / points', String(total)));
      out.push(kvv('Correct', String(correct)));
      out.push(kvv('Wrong', String(wrong)));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('Percentage', nf(pctVal, 1) + '%'));
      out.push(kvv('Letter grade', grade + '  (' + scale + ')'));
      out.push(kvv('Points per question', nf(100 / total, 3) + '% each'));
      out.push(kvv('Decimal score', nf(correct / total, 4)));
      out.push(kvv('Progress', bar(correct / total)));
      out.push('');
      out.push(sub('Grading scale'));
      out.push(table([['Grade', 'Percent range']].concat(scaleRows), [-8, -14]));
      out.push('');
      out.push(sub('How many wrong still pass'));
      const cutoffs = scale.indexOf('Strict') === 0 ? [90, 80, 70, 60] : scale.indexOf('Pass') === 0 ? [40] : [90, 80, 70, 60];
      out.push(table([['Target %', 'Max wrong', 'Correct needed']].concat(cutoffs.map((cut) => {
        const need = Math.ceil(total * cut / 100);
        return [cut + '%', String(total - need), String(need)];
      })), [-10, -12, -15]));
      out.push('');
      out.push(sub('Score for each mistake'));
      out.push(table([['Wrong', 'Correct', 'Percent']].concat([0, 1, 2, 3, 4, 5].filter((w) => w <= total).map((w) => [
        String(w), String(total - w), nf((total - w) / total * 100, 1) + '%'
      ])), [-8, -9, -9]));
      out.push('');
      out.push('Percentage = correct / total x 100. If a question is worth several points, enter the point totals instead of counts.');
      return out.join('\n');
    }
  });

  add({
    id: 'language-learning-hours-to-fluency-calculator',
    name: 'Language Learning Hours to Fluency Calculator',
    group: 'Student Calculators',
    desc: 'Hours, weeks and daily minutes to reach each CEFR level, based on FSI difficulty categories.',
    fields: [
      S('lang', 'Language', 'Spanish', ['Spanish', 'French', 'Italian', 'Portuguese', 'German', 'Indonesian', 'Russian', 'Hindi', 'Thai', 'Arabic', 'Mandarin Chinese', 'Japanese', 'Korean']),
      S('level', 'Target level', 'B1 (intermediate)', ['A1 (beginner)', 'A2 (elementary)', 'B1 (intermediate)', 'B2 (upper intermediate)', 'C1 (advanced)']),
      F('hours', 'Study hours per week', 6),
      X('start', 'Start date (YYYY-MM-DD)', '2027-01-02')
    ],
    run(v) {
      const lang = sv(v.lang, 'Spanish');
      const level = sv(v.level, 'B1 (intermediate)');
      const perWeek = clamp(num(v.hours, 6), 0.5, 80);
      const start = sv(strip(v.start), '2027-01-02');
      const catMap = {
        'Spanish': 1, 'French': 1, 'Italian': 1, 'Portuguese': 1, 'German': 2, 'Indonesian': 2,
        'Russian': 3, 'Hindi': 3, 'Thai': 3, 'Arabic': 4, 'Mandarin Chinese': 4, 'Japanese': 4, 'Korean': 4
      };
      const cat = catMap[lang] || 1;
      const baseHours = cat === 1 ? 600 : cat === 2 ? 750 : cat === 3 ? 1100 : 2200;
      const levelFrac = { 'A1 (beginner)': 0.12, 'A2 (elementary)': 0.28, 'B1 (intermediate)': 0.52, 'B2 (upper intermediate)': 0.75, 'C1 (advanced)': 1.0 }[level] || 0.52;
      const hoursNeeded = baseHours * levelFrac;
      const weeks = hoursNeeded / perWeek;
      const months = weeks / 4.345;
      const daily = perWeek / 7 * 60;
      const d = new Date(start + 'T00:00:00Z');
      const valid = !isNaN(d.getTime());
      const finish = valid ? new Date(d.getTime() + weeks * 7 * 86400000) : null;
      const finishStr = finish ? finish.toISOString().slice(0, 10) : 'unknown';
      const out = [];
      out.push(head('LANGUAGE HOURS TO FLUENCY'));
      out.push(kvv('Language', lang + '  (difficulty category ' + cat + ' of 4)'));
      out.push(kvv('Category baseline', grp(baseHours, 0) + ' h to professional working proficiency'));
      out.push(kvv('Target level', level + ' = ' + pct(levelFrac, 0) + ' of that baseline'));
      out.push('');
      out.push(sub('Hours required'));
      out.push(kvv('Estimated total hours', grp(hoursNeeded, 0) + ' h'));
      out.push(kvv('At ' + nf(perWeek, 1) + ' h/week', nf(weeks, 1) + ' weeks  (' + nf(months, 1) + ' months)'));
      out.push(kvv('Daily equivalent', nf(daily, 0) + ' min/day'));
      out.push(kvv('Projected finish', finishStr));
      out.push('');
      out.push(sub('Level ladder for ' + lang));
      [['A1 (beginner)', 0.12], ['A2 (elementary)', 0.28], ['B1 (intermediate)', 0.52], ['B2 (upper intermediate)', 0.75], ['C1 (advanced)', 1.0]].forEach(() => {});
      out.push(table([['Level', 'Total hours', 'Weeks', 'Finish date']].concat([['A1 (beginner)', 0.12], ['A2 (elementary)', 0.28], ['B1 (intermediate)', 0.52], ['B2 (upper intermediate)', 0.75], ['C1 (advanced)', 1.0]].map(([lv, fr]) => {
        const h = baseHours * fr;
        const wks = h / perWeek;
        const fd = valid ? new Date(d.getTime() + wks * 7 * 86400000) : null;
        return [lv.split(' ')[0], grp(h, 0), nf(wks, 0), fd ? fd.toISOString().slice(0, 10) : '-'];
      })), [-7, -17, -14, -12]));
      out.push('');
      out.push(sub('Other languages compared'));
      out.push(table([['Language', 'Category', 'Hours to B1']].concat([['Spanish / French / Italian', 1], ['German', 2], ['Russian / Hindi', 3], ['Arabic / Mandarin / Japanese', 4]].map(([nm2, c2]) => {
        const b = c2 === 1 ? 600 : c2 === 2 ? 750 : c2 === 3 ? 1100 : 2200;
        return [nm2, String(c2), grp(b * 0.52, 0) + ' h'];
      })), [-30, -10, -12]));
      out.push('');
      out.push(sub('Make the hours count'));
      out.push(kvv('Split the week', nf(Math.max(1, Math.round(perWeek / 0.5)), 0) + ' sessions of about 30 min beats one long block'));
      out.push(kvv('Speaking share', 'At least half in conversation or shadowing, not just apps'));
      out.push(kvv('Milestone check', 'At A2 you should handle daily transactions; at B1, news headlines and opinions'));
      out.push(kvv('Plateau warning', 'If progress stalls, change input type (podcast, series, tutor) rather than adding hours'));
      out.push('');
      out.push('Figures are rough planning numbers from FSI-style difficulty classes; immersion can cut them by half.');
      if (perWeek < 3) out.push('Under 3 hours a week, forgetting outpaces learning - expect the timeline to stretch.');
      return out.join('\n');
    }
  });

  add({
    id: 'learning-curve-calculator',
    name: 'Learning Curve Calculator',
    group: 'Student Calculators',
    desc: 'Unit and cumulative time from a learning rate, with the improvement slope and steady-state projection.',
    fields: [
      F('t1', 'Time for the first unit (hours)', 10),
      F('rate', 'Learning rate (%)', 80),
      F('n', 'Units to produce / practise', 20),
      F('target', 'Target time per unit (hours)', 5)
    ],
    run(v) {
      const t1 = clamp(num(v.t1, 10), 0.0001, 1e6);
      const rate = clamp(num(v.rate, 80), 50, 100) / 100;
      const n = clamp(Math.round(num(v.n, 20)), 1, 100000);
      const target = clamp(num(v.target, 5), 0.0001, 1e6);
      const b = Math.log(rate) / Math.log(2);
      const tn = t1 * Math.pow(n, b);
      let cum = 0;
      for (let i = 1; i <= Math.min(n, 20000); i++) cum += t1 * Math.pow(i, b);
      if (n > 20000) {
        cum = t1 * (Math.pow(n, b + 1) - 1) / (b + 1);
      }
      const avg = cum / n;
      const first10 = t1 * (Math.pow(Math.min(10, n), b + 1) - 1) / (b + 1);
      const unitsToTarget = target > 0 ? Math.pow(target / t1, 1 / b) : 0;
      const slope = b * 100;
      const out = [];
      out.push(head('LEARNING CURVE'));
      out.push(kvv('First unit', nf(t1, 3) + ' h'));
      out.push(kvv('Learning rate', pct(rate, 0) + '  (each doubling of output takes ' + nf(rate * 100, 0) + '% of the previous time)'));
      out.push(kvv('Slope exponent', nf(b, 4)));
      out.push('');
      out.push(sub('At unit ' + n));
      out.push(kvv('Time for unit ' + n, nf(tn, 3) + ' h'));
      out.push(kvv('Improvement from unit 1', pct(clamp(1 - tn / t1, 0, 1), 1)));
      out.push(kvv('Cumulative time for all ' + n + ' units', nf(cum, 1) + ' h'));
      out.push(kvv('Average per unit', nf(avg, 3) + ' h'));
      out.push(kvv('Time for the first 10', nf(first10, 1) + ' h'));
      out.push('');
      out.push(sub('Reaching ' + nf(target, 2) + ' h per unit'));
      out.push(kvv('Units needed', unitsToTarget > 1e9 ? 'not reachable at this rate' : grp(unitsToTarget, 0)));
      out.push(kvv('Cumulative hours to get there', unitsToTarget > 1e9 ? '-' : nf(t1 * (Math.pow(unitsToTarget, b + 1) - 1) / (b + 1), 0) + ' h'));
      out.push('');
      out.push(sub('Curve'));
      out.push(table([['Unit', 'Time (h)', 'Total (h)']].concat([1, 2, 4, 8, 16, 32, 64, 128].filter((k) => k <= Math.max(n, 1)).map((k) => {
        let c2 = 0;
        for (let i = 1; i <= k; i++) c2 += t1 * Math.pow(i, b);
        return [String(k), nf(t1 * Math.pow(k, b), 3), nf(c2, 1)];
      })), [-7, -11, -11]));
      out.push('');
      out.push('A 100% rate means no learning at all; 80% is a typical manual task, 90% a fast-improving one.');
      if (rate >= 0.999) out.push('At a 100% rate every unit takes the same time - there is no improvement curve.');
      return out.join('\n');
    }
  });

  add({
    id: 'percentage-to-cgpa-converter',
    name: 'Percentage to CGPA Converter',
    group: 'Student Calculators',
    desc: 'Converts a percentage back into CGPA on 10 or 4 point scales, with the rule and a lookup table.',
    fields: [
      F('pct', 'Percentage (%)', 78),
      S('mode', 'Conversion rule', 'CBSE (percentage / 9.5)', ['CBSE (percentage / 9.5)', 'Simple (percentage / 10)', '((percentage / 10) + 0.75)', 'Custom divisor']),
      F('div', 'Custom divisor', 9.5),
      F('scale', 'CGPA scale', 10)
    ],
    run(v) {
      const pctVal = clamp(num(v.pct, 78), 0, 100);
      const mode = sv(v.mode, 'CBSE (percentage / 9.5)');
      const div = clamp(num(v.div, 9.5), 1, 20);
      const scale = clamp(num(v.scale, 10), 1, 100);
      let cgpa;
      if (mode.indexOf('CBSE') === 0) cgpa = pctVal / 9.5;
      else if (mode.indexOf('Simple') === 0) cgpa = pctVal / 10;
      else if (mode.indexOf('((percentage') === 0) cgpa = (pctVal / 10) + 0.75;
      else cgpa = pctVal / div;
      cgpa = clamp(cgpa, 0, scale);
      const cbse = clamp(pctVal / 9.5, 0, scale);
      const simple = clamp(pctVal / 10, 0, scale);
      const alt = clamp((pctVal / 10) + 0.75, 0, scale);
      const gpa4 = clamp(pctVal / 100 * 4, 0, 4);
      const out = [];
      out.push(head('PERCENTAGE TO CGPA'));
      out.push(kvv('Percentage', nf(pctVal, 2) + '%'));
      out.push(kvv('Rule used', mode));
      out.push('');
      out.push(sub('Result'));
      out.push(kvv('CGPA', nf(cgpa, 2) + ' / ' + nf(scale, 0)));
      out.push(kvv('Rounded to 1 dp', nf(cgpa, 1)));
      out.push(kvv('As a fraction of the scale', pct(cgpa / scale, 1) + '  ' + bar(cgpa / scale)));
      out.push(kvv('GPA on a 4.0 scale', nf(gpa4, 2)));
      out.push('');
      out.push(sub('All common rules'));
      out.push(table([
        ['Rule', 'Formula', 'CGPA'],
        ['CBSE', '% / 9.5', nf(cbse, 2)],
        ['Simple', '% / 10', nf(simple, 2)],
        ['University', '(% / 10) + 0.75', nf(alt, 2)],
        ['Custom', '% / ' + nf(div, 2), nf(clamp(pctVal / div, 0, scale), 2)]
      ], [-13, -18, -9]));
      out.push('');
      out.push(sub('Lookup table'));
      out.push(table([['Percentage', 'CBSE CGPA', 'Simple CGPA']].concat([50, 60, 65, 70, 75, 80, 85, 90, 95].map((p) => [
        p + '%', nf(clamp(p / 9.5, 0, scale), 2), nf(clamp(p / 10, 0, scale), 2)
      ])), [-11, -13, -13]));
      out.push('');
      out.push(sub('Check'));
      out.push(kvv('Reverse the rule', nf(cgpa, 2) + ' x ' + nf(mode.indexOf('CBSE') === 0 ? 9.5 : mode.indexOf('Simple') === 0 ? 10 : div, 2) + ' = ' + nf(cgpa * (mode.indexOf('CBSE') === 0 ? 9.5 : mode.indexOf('Simple') === 0 ? 10 : div), 1) + '%'));
      out.push(kvv('Difference from input', nf(cgpa * (mode.indexOf('CBSE') === 0 ? 9.5 : mode.indexOf('Simple') === 0 ? 10 : div) - pctVal, 2) + ' points'));
      out.push('');
      out.push('Always quote the rule with the number: the same 78% becomes 8.21 by CBSE, 7.80 by x/10 and 8.55 by the university formula.');
      return out.join('\n');
    }
  });

  add({
    id: 'sat-score-calculator',
    name: 'SAT Score Calculator',
    group: 'Student Calculators',
    desc: 'Total digital SAT score, section percentiles and ACT concordance from Reading/Writing and Math scores.',
    fields: [
      F('rw', 'Reading & Writing (200-800)', 620),
      F('math', 'Math (200-800)', 640),
      F('target', 'Target total', 1400)
    ],
    run(v) {
      const rw = clamp(Math.round(num(v.rw, 620) / 10) * 10, 200, 800);
      const math = clamp(Math.round(num(v.math, 640) / 10) * 10, 200, 800);
      const target = clamp(Math.round(num(v.target, 1400) / 10) * 10, 400, 1600);
      const total = rw + math;
      const pctile = Math.round(interpPct(SAT_PCT, total));
      const actEq = Math.round(interpPct(CONCORD.map(([s, a]) => [a, s]).reverse(), total));
      const actScore = Math.round(interpPct(CONCORD.map(([s, a]) => [s, a]), total));
      const gap = target - total;
      const out = [];
      out.push(head('SAT SCORE'));
      out.push(kvv('Reading & Writing', rw + ' / 800'));
      out.push(kvv('Math', math + ' / 800'));
      out.push(kvv('Total', total + ' / 1600'));
      out.push(kvv('National percentile', 'about ' + ord(pctile)));
      out.push(kvv('ACT concordance', 'roughly ' + actScore + ' on the ACT'));
      out.push('');
      out.push(sub('Section balance'));
      const diff = math - rw;
      out.push(kvv('Difference', (diff >= 0 ? '+' : '') + diff + ' points ' + (Math.abs(diff) <= 40 ? '(well balanced)' : diff > 0 ? '(Math stronger)' : '(Reading & Writing stronger)')));
      out.push(kvv('Section percentiles', 'R&W ' + ord(Math.round(interpPct(SAT_PCT.map(([s, p]) => [s / 2, p]), rw))) + ', Math ' + ord(Math.round(interpPct(SAT_PCT.map(([s, p]) => [s / 2, p]), math)))));
      out.push(kvv('Points from a perfect 1600', String(1600 - total)));
      out.push('');
      out.push(sub('Target of ' + target));
      out.push(kvv('Gap', gap <= 0 ? 'already at or above target' : gap + ' points'));
      if (gap > 0) {
        out.push(kvv('Easiest split', 'Add ' + Math.ceil(gap / 2) + ' to each section, or ' + gap + ' to the weaker one'));
        out.push(kvv('Questions worth', 'about ' + Math.ceil(gap / 10) + ' adaptive questions'));
      }
      out.push('');
      out.push(sub('Where you stand'));
      out.push(table([['Total', 'Percentile', 'Typical profile']].concat([
        [1600, 99, 'perfect'], [1500, 98, 'Ivy-level'], [1400, 94, 'highly selective'], [1300, 86, 'selective state'], [1200, 74, 'solid state'], [1100, 58, 'many state schools'], [1000, 40, 'regional'], [900, 24, 'open admission']
      ].map(([t, p, lab]) => [String(t), ord(p), lab])), [-7, -11, -18]));
      out.push('');
      out.push(sub('ACT equivalents'));
      out.push(table([['SAT', 'ACT']].concat([[1600, 36], [1500, 34], [1400, 31], [1300, 28], [1200, 26], [1100, 23], [1000, 20]].map(([s, a]) => [String(s), String(a)])), [-8, -6]));
      out.push('');
      out.push('The digital SAT is adaptive: the second module difficulty depends on the first, so section scores move in 10 point steps.');
      out.push('Colleges usually look at the highest section scores across sittings, so a strong single-section retake can still help.');
      return out.join('\n');
    }
  });

})();
