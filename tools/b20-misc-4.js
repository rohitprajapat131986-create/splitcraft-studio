(() => {
  'use strict';
  const { fmt, num, safeDiv, clamp, escHtml, itemsList, numList, linesList } = window.B20_HELPERS;
  const add = window.B20_ADD;

  /* ---------------- local formatting helpers ---------------- */
  const nf = (x, d = 2) => {
    const r = Number(x);
    if (!Number.isFinite(r)) return 'n/a';
    const a = Math.abs(r);
    if (a !== 0 && (a >= 1e12 || a < 1e-6)) return r.toExponential(3);
    let s = r.toFixed(d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  };
  const head = (t) => String(t) + '\n' + '='.repeat(clamp(String(t).length, 12, 66));
  const sub = (t) => String(t) + '\n' + '-'.repeat(clamp(String(t).length, 8, 66));
  const kv = (k, v, w = 32) => {
    const s = String(k);
    return (s.length >= w ? s + ' ' : s.padEnd(w, ' ')) + String(v);
  };
  const pad2 = (n) => String(Math.trunc(Math.abs(Number(n) || 0))).padStart(2, '0');
  const pct = (x, d = 1) => nf((Number(x) || 0) * 100, d) + '%';
  const bar = (f, w = 22) => {
    const x = clamp(Number(f) || 0, 0, 1);
    const n = Math.round(x * w);
    return '[' + '#'.repeat(n) + '.'.repeat(w - n) + ']';
  };
  const money = (x, sym = '$') => sym + nf(x, 2);
  const tab = (rows, widths) => rows.map((cells) => cells.map((c, i) => {
    const w = Math.abs(widths[i] || 10);
    const s = String(c == null ? '' : c);
    return (widths[i] || 10) < 0 ? s.padEnd(w, ' ').slice(0, Math.max(w, s.length)) : s.padStart(w, ' ');
  }).join('  ').replace(/\s+$/, '')).join('\n');

  /* deterministic pseudo random number generator (seeded xorshift) */
  const hashStr = (s) => {
    let h = 2166136261;
    const str = String(s == null ? '' : s);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0 || 1234567;
  };
  const rngOf = (seed) => {
    let s = (typeof seed === 'number' ? Math.abs(Math.trunc(seed)) : hashStr(seed)) >>> 0;
    if (!s) s = 2463534242;
    return () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  };
  const shuffle = (arr, r) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const mkDate = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
  const parseDay = (s) => {
    const p = String(s == null ? '' : s).trim().split(/[^0-9]+/).filter(Boolean).map(Number);
    if (p.length < 3) return null;
    let y, m, d;
    if (p[0] > 31) { y = p[0]; m = p[1]; d = p[2]; }
    else if (p[2] > 31) { m = p[0]; d = p[1]; y = p[2]; }
    else return null;
    if (y < 1850 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return null;
    const t = mkDate(y, m, d);
    if (t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
    return t;
  };
  const dstr = (d) => (!(d instanceof Date) || !Number.isFinite(d.getTime()) ? 'invalid date'
    : DAYN[d.getUTCDay()].slice(0, 3) + ' ' + pad2(d.getUTCDate()) + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear());
  const iso = (d) => d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  const addDays = (d, n) => new Date(d.getTime() + Math.round(Number(n) || 0) * 86400000);
  const today = () => {
    const t = new Date();
    return mkDate(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  };
  const clampN = (s, lo, hi, fb) => {
    const n = parseFloat(String(s).replace(/[^0-9.\-]/g, ''));
    return Number.isFinite(n) ? clamp(n, lo, hi) : fb;
  };

  /* ================================================================
     1. What Generation Am I?
     ================================================================ */
  const GENS = [
    { id: 'Greatest', lo: 1901, hi: 1927, note: 'Depression-era builders, WWII generation.' },
    { id: 'Silent', lo: 1928, hi: 1945, note: 'Post-war conformists, early civil-rights era.' },
    { id: 'Boomer', lo: 1946, hi: 1964, note: 'Post-war boom, TV, suburbs, rock and roll.' },
    { id: 'Gen X', lo: 1965, hi: 1980, note: 'Latch-key kids, MTV, the first home computers.' },
    { id: 'Millennial', lo: 1981, hi: 1996, note: 'Dial-up to broadband, 2008 job market, social media.' },
    { id: 'Gen Z', lo: 1997, hi: 2012, note: 'Smartphones from childhood, streaming, creator economy.' },
    { id: 'Gen Alpha', lo: 2013, hi: 2024, note: 'AI-native, tablet-first, born after the iPhone.' }
  ];
  const CUSPS = [
    { id: 'Xennial', lo: 1977, hi: 1983, mix: 'Gen X + Millennial' },
    { id: 'Zillennial', lo: 1993, hi: 1999, mix: 'Millennial + Gen Z' },
    { id: 'Zalpha', lo: 2010, hi: 2014, mix: 'Gen Z + Gen Alpha' },
    { id: 'Jones', lo: 1954, hi: 1965, mix: 'Silent + Boomer' }
  ];
  add({
    id: 'what-generation-am-i',
    name: 'What Generation Am I?',
    group: 'Fun',
    desc: 'Map a birth year to its generational cohort, cusp label and alternate naming schemes.',
    fields: [
      { k: 'year', l: 'Birth year', t: 'number', v: '1995' },
      { k: 'scheme', l: 'Naming scheme', t: 'select', v: 'Pew Research', opts: ['Pew Research', 'Strauss-Howe', 'McCrindle'], o: ['Pew Research', 'Strauss-Howe', 'McCrindle'] }
    ],
    run(v) {
      const y = clampN(v.year, 1901, 2026, 1995);
      const cur = today().getUTCFullYear();
      const age = cur - y;
      const alt = {
        'Pew Research': [[1901, 1927, 'Greatest'], [1928, 1945, 'Silent'], [1946, 1964, 'Boomer'], [1965, 1980, 'Gen X'], [1981, 1996, 'Millennial'], [1997, 2012, 'Gen Z'], [2013, 2024, 'Gen Alpha']],
        'Strauss-Howe': [[1901, 1924, 'GI'], [1925, 1942, 'Silent'], [1943, 1960, 'Boomer'], [1961, 1981, '13th Gen / Gen X'], [1982, 2004, 'Millennial'], [2005, 2024, 'Homeland / Gen Z']],
        'McCrindle': [[1901, 1927, 'Builders'], [1928, 1945, 'Builders / Silent'], [1946, 1964, 'Boomer'], [1965, 1979, 'Gen X'], [1980, 1994, 'Millennial'], [1995, 2009, 'Gen Z'], [2010, 2024, 'Gen Alpha']]
      };
      const primary = GENS.find((g) => y >= g.lo && y <= g.hi);
      const cusp = CUSPS.find((c) => y >= c.lo && y <= c.hi);
      const lookup = (list) => {
        const hit = list.find((r) => y >= r[0] && y <= r[1]);
        return hit ? hit[2] + ' (' + hit[0] + '-' + hit[1] + ')' : 'outside the published ranges';
      };
      const out = [];
      out.push(head('GENERATION RESULT'));
      out.push(kv('Birth year', y));
      out.push(kv('Age in ' + cur, age + ' years'));
      out.push('');
      out.push(kv('Your generation', primary ? primary.id : 'Unclassified'));
      if (primary) {
        out.push(kv('Cohort window', primary.lo + ' - ' + primary.hi + ' (' + (primary.hi - primary.lo + 1) + ' years)'));
        out.push(kv('Position in cohort', y === primary.lo ? 'first birth year' : y === primary.hi ? 'last birth year' : Math.round(((y - primary.lo) / Math.max(1, primary.hi - primary.lo)) * 100) + '% through the window'));
        out.push('  ' + primary.note);
      }
      out.push(kv('Cusp label', cusp ? cusp.id + ' (' + cusp.mix + ')' : 'none - you sit mid-cohort'));
      out.push('');
      out.push(sub('HOW OTHER SOURCES SLICE IT'));
      out.push(kv('Pew Research', lookup(alt['Pew Research'])));
      out.push(kv('Strauss-Howe', lookup(alt['Strauss-Howe'])));
      out.push(kv('McCrindle', lookup(alt['McCrindle'])));
      out.push(kv('Your chosen scheme', String(v.scheme || 'Pew Research') + ' -> ' + lookup(alt[v.scheme] || alt['Pew Research'])));
      out.push('');
      out.push(sub('COHORT CLIFFS AROUND YOU'));
      const prev = GENS.filter((g) => g.hi < y).pop();
      const next = GENS.filter((g) => g.lo > y)[0];
      out.push(prev ? kv('Younger edge of', prev.id + ' ends ' + prev.hi + ' (' + (y - prev.hi) + ' yr gap)') : kv('Younger edge of', 'none - earliest range'));
      out.push(next ? kv('Older edge of', next.id + ' starts ' + next.lo + ' (' + (next.lo - y) + ' yr gap)') : kv('Older edge of', 'none - latest range'));
      out.push('');
      out.push('Note: generation cut-offs are conventions, not facts. A one-year move can change the label, so treat the cusp row as the honest answer near a boundary.');
      return out.join('\n');
    }
  });

  /* ================================================================
     2. Zombie Survival Time Calculator
     ================================================================ */
  add({
    id: 'zombie-survival-time-calculator',
    name: 'Zombie Survival Time Calculator',
    group: 'Fun',
    desc: 'Estimate survival days in a zombie outbreak from density, supplies, weapons and fitness.',
    fields: [
      { k: 'dens', l: 'Local population density (people / km2)', t: 'number', v: '1200' },
      { k: 'food', l: 'Food and water on hand (days)', t: 'number', v: '14' },
      { k: 'group', l: 'People in your group', t: 'number', v: '3' },
      { k: 'weapon', l: 'Weapon access', t: 'select', v: 'Household tools', opts: ['None', 'Household tools', 'Melee weapon', 'Firearm', 'Armed + barricade kit'], o: ['None', 'Household tools', 'Melee weapon', 'Firearm', 'Armed + barricade kit'] },
      { k: 'cardio', l: 'Cardio fitness', t: 'select', v: 'Fair', opts: ['Poor', 'Fair', 'Good', 'Athlete'], o: ['Poor', 'Fair', 'Good', 'Athlete'] }
    ],
    run(v) {
      const dens = clampN(v.dens, 0, 100000, 1200);
      const food = clampN(v.food, 0, 3650, 14);
      const group = clampN(v.group, 1, 200, 3);
      const W = { 'None': 0.45, 'Household tools': 0.8, 'Melee weapon': 1.15, 'Firearm': 1.5, 'Armed + barricade kit': 1.9 };
      const C = { 'Poor': 0.6, 'Fair': 1.0, 'Good': 1.45, 'Athlete': 1.95 };
      const w = W[v.weapon] || 0.8;
      const c = C[v.cardio] || 1.0;
      const encounter = clamp(dens / 900, 0.15, 12);
      const exposure = encounter / Math.pow(group, 0.55);
      const supplyEdge = food * (1 - clamp(exposure / 14, 0, 0.55));
      const days = Math.max(0.5, (supplyEdge + 2.5) * w * c);
      const ratio = clamp(days / Math.max(1, food), 0.1, 6);
      const out = [];
      out.push(head('SURVIVAL ESTIMATE'));
      out.push(kv('Estimated survival', nf(days, 1) + ' days (' + nf(days / 30, 1) + ' months)'));
      out.push(kv('Confidence band', nf(days * 0.65, 1) + ' - ' + nf(days * 1.45, 1) + ' days'));
      out.push(kv('Supply runway', nf(food, 0) + ' days before scavenging starts'));
      out.push(kv('Daily encounter pressure', nf(exposure, 2) + ' contacts/day'));
      out.push(kv('Weapon multiplier', 'x' + nf(w, 2)));
      out.push(kv('Fitness multiplier', 'x' + nf(c, 2)));
      out.push(kv('Survival / supply ratio', 'x' + nf(ratio, 2) + (ratio < 1 ? ' (supplies outlast you)' : ' (you outlast the supplies)')));
      out.push('');
      out.push(sub('HOW THE ESTIMATE IS BUILT'));
      out.push('  exposure = density / 900, reduced by group^0.55');
      out.push('  days = (food x supply-decay + 2.5) x weapon x fitness');
      out.push('  supply-decay = 1 - min(exposure / 14, 0.55)');
      out.push(kv('Exposure term', nf(encounter, 2) + ' -> ' + nf(exposure, 2) + ' after group of ' + nf(group, 0)));
      out.push('');
      out.push(sub('PHASES'));
      const phases = [
        ['Hours 0-72', 'Shelter in place, fill every container with water.', clamp(0.97 * w, 0, 0.99)],
        ['Days 4-14', 'Barricade, map exits, ration to 1,800 kcal/day.', clamp(0.8 * w * c, 0, 0.98)],
        ['Days 15-60', 'Group scavenging runs, cache supplies off-site.', clamp(0.55 * w * c / Math.max(1, exposure / 2), 0.05, 0.95)],
        ['Day 60+', 'Move to low-density ground with water access.', clamp(0.3 * w * c / Math.max(1, exposure / 3), 0.02, 0.9)]
      ];
      out.push(tab([['Phase', 'Action', 'Odds of reaching it']].concat(phases.map((p) => [p[0], p[1], pct(p[2], 0)])), [-12, -44, 18]));
      out.push('');
      out.push(sub('BIGGEST LEVER'));
      const levers = [
        ['Carry more water (3 L/person/day)', (30 - food) * 0.08],
        ['Learn a weapon or tool skillset', days * 0.22],
        ['Add a group member', days * 0.14],
        ['Move to density under 300/km2', days * 0.35],
        ['Raise cardio one level', days * 0.18]
      ].sort((a, b) => b[1] - a[1]);
      levers.forEach((l, i) => out.push('  ' + (i + 1) + '. ' + l[0] + ' ~ +' + nf(Math.max(0.2, l[1]), 1) + ' days'));
      out.push('');
      out.push('Entertainment model only - it rewards supplies, fitness, numbers and low density, and assumes clean water. Not a real safety plan.');
      return out.join('\n');
    }
  });

  /* ================================================================
     3. 2-Stroke Oil Mix Calculator
     ================================================================ */
  add({
    id: '2-stroke-oil-mix-calculator',
    name: '2-Stroke Oil Mix Calculator',
    group: 'General Tools',
    desc: 'Convert fuel volume and a fuel:oil ratio into millilitres and fluid ounces of two-stroke oil.',
    fields: [
      { k: 'fuel', l: 'Fuel amount', t: 'number', v: '5' },
      { k: 'unit', l: 'Fuel unit', t: 'select', v: 'Litres', opts: ['Litres', 'US gallons', 'Imperial gallons'], o: ['Litres', 'US gallons', 'Imperial gallons'] },
      { k: 'ratio', l: 'Fuel : oil ratio', t: 'select', v: '50:1', opts: ['100:1', '50:1', '40:1', '32:1', '25:1', '20:1', '16:1'], o: ['100:1', '50:1', '40:1', '32:1', '25:1', '20:1', '16:1'] },
      { k: 'oiladded', l: 'Oil already added (ml, 0 = ignore)', t: 'number', v: '0' }
    ],
    run(v) {
      const fuel = Math.max(0, clampN(v.fuel, 0, 100000, 5));
      const unit = v.unit || 'Litres';
      const fuelL = unit === 'Litres' ? fuel : unit === 'US gallons' ? fuel * 3.785411784 : fuel * 4.54609;
      const r = clampN(String(v.ratio).split(':').pop(), 1, 1000, 50);
      const oilMl = fuelL * 1000 / r;
      const oilOz = oilMl / 29.5735295625;
      const pctOil = 100 / (r + 1);
      const added = Math.max(0, clampN(v.oiladded, 0, 100000, 0));
      const out = [];
      out.push(head('2-STROKE MIX'));
      out.push(kv('Fuel input', nf(fuel, 3) + ' ' + unit.toLowerCase()));
      out.push(kv('Fuel in litres', nf(fuelL, 3) + ' L'));
      out.push(kv('Target ratio', r + ':1  (1 part oil : ' + r + ' parts fuel)'));
      out.push(kv('Oil required', nf(oilMl, 1) + ' ml'));
      out.push(kv('Oil in fluid ounces (US)', nf(oilOz, 2) + ' fl oz'));
      out.push(kv('Oil in fluid ounces (Imp)', nf(oilMl / 28.4130625, 2) + ' fl oz'));
      out.push(kv('Oil as share of mix', nf(pctOil, 2) + '% by volume'));
      out.push(kv('Total mix volume', nf(fuelL + oilMl / 1000, 3) + ' L'));
      out.push('');
      out.push(sub('QUICK DOSES AT ' + r + ':1'));
      const doses = [0.5, 1, 2, 5, 10, 20];
      out.push(tab([['Fuel', 'Oil ml', 'Oil fl oz']].concat(doses.map((d) => [nf(d, 1) + ' L', nf(d * 1000 / r, 1), nf(d * 1000 / r / 29.5735, 2)])), [-10, 10, 10]));
      out.push('');
      if (added > 0) {
        out.push(sub('REVERSE CHECK'));
        const actual = oilMl > 0 ? fuelL * 1000 / added : 0;
        out.push(kv('Oil you added', nf(added, 1) + ' ml'));
        out.push(kv('Actual ratio achieved', added > 0 ? nf(actual, 1) + ':1' : 'no oil added'));
        out.push(kv('Verdict', added > 0 ? (actual < r * 0.9 ? 'Too oil-rich - will smoke and foul plugs' : actual > r * 1.1 ? 'Too lean - add oil before running' : 'On spec') : 'Add the calculated amount'));
        out.push(kv('Correction needed', nf(added - oilMl, 1) + ' ml vs target'));
      } else {
        out.push('Set an oil amount above zero to check a mixture you already poured.');
      }
      out.push('');
      out.push('Use a ratio cup, add oil first then fuel, and shake before every fill. Never guess on a lean mix - it seizes engines.');
      return out.join('\n');
    }
  });

  /* ================================================================
     4. 24 Game Solver & Trainer
     ================================================================ */
  add({
    id: '24-game-solver-trainer',
    name: '24 Game Solver & Trainer',
    group: 'General Tools',
    desc: 'Find arithmetic expressions that hit a target from four numbers, using each number once.',
    fields: [
      { k: 'nums', l: 'Four numbers (comma or space separated)', t: 'text', v: '3, 3, 8, 8' },
      { k: 'target', l: 'Target value', t: 'number', v: '24' },
      { k: 'maxsol', l: 'Solutions to show', t: 'number', v: '6' }
    ],
    run(v) {
      const nums = numList(v.nums).slice(0, 6);
      const target = clampN(v.target, -1e6, 1e6, 24);
      const maxSol = clampN(v.maxsol, 1, 40, 6);
      if (nums.length < 2) {
        return head('24 GAME SOLVER') + '\n' + 'Enter at least two numbers (the classic game uses four).\nExample: 3, 3, 8, 8  ->  (8 / (3 - 8/3)) = 24';
      }
      const sols = [];
      const seen = new Set();
      const fmtNum = (x) => {
        const r = Math.round(x);
        return Math.abs(x - r) < 1e-9 ? String(r) : nf(x, 4);
      };
      const strip = (s) => (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')' ? s.slice(1, -1) : s);
      const walk = (list, nodes) => {
        if (list.length === 1) {
          if (Math.abs(list[0] - target) < 1e-6) {
            const e = strip(nodes[0]);
            const key = e.replace(/\s+/g, '');
            if (!seen.has(key)) { seen.add(key); sols.push(e); }
          }
          return;
        }
        for (let i = 0; i < list.length; i++) {
          for (let j = 0; j < list.length; j++) {
            if (i === j) continue;
            const a = list[i], b = list[j];
            const ea = nodes[i], eb = nodes[j];
            const rest = [], restE = [];
            for (let k = 0; k < list.length; k++) {
              if (k !== i && k !== j) { rest.push(list[k]); restE.push(nodes[k]); }
            }
            const cand = [
              [a + b, '(' + ea + ' + ' + eb + ')'],
              [a - b, '(' + ea + ' - ' + eb + ')'],
              [a * b, '(' + ea + ' * ' + eb + ')']
            ];
            if (Math.abs(b) > 1e-9) cand.push([a / b, '(' + ea + ' / ' + eb + ')']);
            for (let c = 0; c < cand.length; c++) {
              if (!Number.isFinite(cand[c][0]) || Math.abs(cand[c][0]) > 1e9) continue;
              if (sols.length > 400) return;
              walk(rest.concat([cand[c][0]]), restE.concat([cand[c][1]]));
            }
          }
        }
      };
      walk(nums.slice(), nums.map(fmtNum));
      const out = [];
      out.push(head('24 GAME SOLVER'));
      out.push(kv('Numbers', nums.map(fmtNum).join(', ')));
      out.push(kv('Target', fmtNum(target)));
      out.push(kv('Distinct solutions found', sols.length));
      out.push('');
      if (!sols.length) {
        out.push('No exact solution with + - * / and one use of each number.');
        const near = [];
        for (let i = 0; i < nums.length; i++) {
          for (let j = 0; j < nums.length; j++) {
            if (i === j) continue;
            near.push(Math.abs(nums[i] * nums[j] - target));
          }
        }
        near.sort((a, b) => a - b);
        out.push(kv('Closest two-number product', nf(near[0], 2) + ' away from target'));
        out.push('Try changing one number, or allow concatenation and factorials.');
      } else {
        out.push(sub('SOLUTIONS'));
        sols.slice(0, maxSol).forEach((s, i) => out.push('  ' + (i + 1) + '. ' + s + ' = ' + fmtNum(target)));
        if (sols.length > maxSol) out.push('  ... and ' + (sols.length - maxSol) + ' more (raise the limit to see them).');
        out.push('');
        out.push(sub('TRAINER'));
        const r = rngOf(nums.join('-') + target);
        out.push('  Warm-up: cover the answers and rebuild one solution from memory.');
        out.push('  Drill set:');
        for (let i = 0; i < 3; i++) {
          const q = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((n) => n);
          const picks = [];
          while (picks.length < 4) picks.push(q[Math.floor(r() * q.length)]);
          out.push('    Round ' + (i + 1) + ': ' + picks.join(', '));
        }
      }
      out.push('');
      out.push('Rules used: each number exactly once, operations + - * /, parentheses allowed, no concatenation.');
      return out.join('\n');
    }
  });

  /* ================================================================
     5. AI Unit Converter (Natural Language)
     ================================================================ */
  const UNIT_TABLE = {
    length: { base: 'm', u: { m: 1, metre: 1, meter: 1, km: 1000, kilometre: 1000, kilometer: 1000, cm: 0.01, mm: 0.001, um: 1e-6, mi: 1609.344, mile: 1609.344, yd: 0.9144, yard: 0.9144, ft: 0.3048, foot: 0.3048, in: 0.0254, inch: 0.0254, nmi: 1852 } },
    mass: { base: 'kg', u: { kg: 1, kilogram: 1, g: 0.001, gram: 0.001, mg: 1e-6, lb: 0.45359237, pound: 0.45359237, oz: 0.028349523125, ounce: 0.028349523125, t: 1000, tonne: 1000, ton: 907.18474, stone: 6.35029318 } },
    volume: { base: 'L', u: { l: 1, litre: 1, liter: 1, ml: 0.001, millilitre: 0.001, milliliter: 0.001, gal: 3.785411784, gallon: 3.785411784, qt: 0.946352946, quart: 0.946352946, pt: 0.473176473, pint: 0.473176473, cup: 0.2365882365, floz: 0.0295735295625, tbsp: 0.01478676478125, tsp: 0.00492892159375, m3: 1000, cubicmetre: 1000 } },
    area: { base: 'm2', u: { m2: 1, sqm: 1, km2: 1e6, cm2: 1e-4, ft2: 0.09290304, sqft: 0.09290304, in2: 0.00064516, acre: 4046.8564224, ha: 10000, hectare: 10000 } },
    speed: { base: 'm/s', u: { mps: 1, kmh: 0.2777777778, kph: 0.2777777778, mph: 0.44704, knot: 0.5144444444, fps: 0.3048 } },
    time: { base: 's', u: { s: 1, sec: 1, second: 1, min: 60, minute: 60, h: 3600, hr: 3600, hour: 3600, day: 86400, week: 604800, year: 31557600 } },
    energy: { base: 'J', u: { j: 1, joule: 1, kj: 1000, cal: 4.184, calorie: 4.184, kcal: 4184, wh: 3600, kwh: 3600000 } },
    data: { base: 'byte', u: { byte: 1, b: 1, kb: 1000, mb: 1e6, gb: 1e9, tb: 1e12, kib: 1024, mib: 1048576, gib: 1073741824, tib: 1099511627776, bit: 0.125 } },
    pressure: { base: 'Pa', u: { pa: 1, kpa: 1000, bar: 100000, psi: 6894.757293, atm: 101325 } }
  };
  const TEMP_ALIAS = { c: 'C', celsius: 'C', '°c': 'C', centigrade: 'C', f: 'F', fahrenheit: 'F', '°f': 'F', k: 'K', kelvin: 'K' };
  const DENSITY = { flour: 125, sugar: 200, butter: 227, rice: 185, honey: 340, milk: 245, water: 240, salt: 288, oil: 224, oats: 90, cocoa: 85 };

  const findUnit = (phrase) => {
    const words = String(phrase).toLowerCase().replace(/[^a-z0-9°\s]/g, ' ').split(/\s+/).filter(Boolean);
    for (let take = words.length; take >= 1; take--) {
      const cand = words.slice(0, take).join('');
      const candSp = words.slice(0, take).join(' ');
      for (const k in UNIT_TABLE) {
        const u = UNIT_TABLE[k].u;
        if (u[cand] != null) return { dim: k, key: cand, factor: u[cand] };
        if (u[candSp] != null) return { dim: k, key: candSp, factor: u[candSp] };
      }
      if (TEMP_ALIAS[cand] || TEMP_ALIAS[candSp]) return { dim: 'temp', key: TEMP_ALIAS[cand] || TEMP_ALIAS[candSp], factor: 1 };
    }
    return null;
  };
  const tempTo = (val, from, to) => {
    const c = from === 'C' ? val : from === 'F' ? (val - 32) * 5 / 9 : val - 273.15;
    return to === 'C' ? c : to === 'F' ? c * 9 / 5 + 32 : c + 273.15;
  };
  add({
    id: 'ai-unit-converter-natural-language',
    name: 'AI Unit Converter (Natural Language)',
    group: 'General Tools',
    desc: 'Type a conversion in plain English and get the answer, the method and the reverse check.',
    fields: [
      { k: 'q', l: 'Your question', t: 'text', v: 'convert 5 km to miles' },
      { k: 'dp', l: 'Decimal places', t: 'number', v: '4' }
    ],
    run(v) {
      const q = String(v.q == null ? '' : v.q).trim();
      const dp = clampN(v.dp, 0, 10, 4);
      const out = [head('NATURAL-LANGUAGE CONVERSION')];
      out.push(kv('Question', q || '(empty)'));
      if (!q) {
        out.push('');
        out.push('Try: "12 km to miles", "how many ounces in 3 cups", "72 f in c", "500 g in lb", "2 hours in minutes".');
        return out.join('\n');
      }
      const norm = q.toLowerCase().replace(/,/g, '');
      const numMatch = norm.match(/-?\d+(?:\.\d+)?/);
      if (!numMatch) {
        out.push('');
        out.push('No number found in the question. Include a quantity, for example "5 km to miles".');
        return out.join('\n');
      }
      const value = parseFloat(numMatch[0]);
      const afterNum = norm.slice(norm.indexOf(numMatch[0]) + numMatch[0].length).trim();
      const beforeNum = norm.slice(0, norm.indexOf(numMatch[0])).trim();
      let fromPhrase = '', toPhrase = '';
      const sep = afterNum.match(/\s+(?:to|in|into|as|->|=)\s+/) || afterNum.match(/^(?:to|in|into|as)\s+/);
      if (sep) {
        const idx = afterNum.indexOf(sep[0]);
        fromPhrase = afterNum.slice(0, idx).trim();
        toPhrase = afterNum.slice(idx + sep[0].length).trim();
        if (/\bhow many\b/.test(beforeNum)) {
          const tmp = fromPhrase; fromPhrase = toPhrase; toPhrase = tmp;
        }
      } else if (/\bhow many\b/.test(beforeNum)) {
        toPhrase = beforeNum.replace(/how many/g, '').trim();
        fromPhrase = afterNum;
      } else {
        fromPhrase = afterNum;
      }
      const from = findUnit(fromPhrase);
      const to = toPhrase ? findUnit(toPhrase) : null;
      if (!from || !to) {
        out.push('');
        out.push(kv('Parsed quantity', nf(value, 6)));
        out.push(kv('From unit', from ? from.key + ' (' + from.dim + ')' : 'could not read "' + (fromPhrase || '?') + '"'));
        out.push(kv('To unit', to ? to.key + ' (' + to.dim + ')' : 'could not read "' + (toPhrase || '?') + '"'));
        out.push('');
        out.push('Supported families: length, mass, volume, area, speed, time, energy, data, pressure, temperature.');
        out.push('Supported volume units: ml, l, cup, tbsp, tsp, floz, pt, qt, gal, m3.');
        return out.join('\n');
      }
      out.push(kv('Parsed quantity', nf(value, 6)));
      out.push(kv('From', from.key + '  [' + (from.dim === 'temp' ? 'temperature' : from.dim) + ']'));
      out.push(kv('To', to.key + '  [' + (to.dim === 'temp' ? 'temperature' : to.dim) + ']'));
      out.push('');
      let result, how;
      if (from.dim === 'temp' || to.dim === 'temp') {
        if (from.dim !== 'temp' || to.dim !== 'temp') {
          out.push('Cannot convert between temperature and ' + (from.dim === 'temp' ? to.dim : from.dim) + ' - they measure different things.');
          return out.join('\n');
        }
        result = tempTo(value, from.key, to.key);
        how = 'Temperature scale shift: C = (F - 32) x 5/9, K = C + 273.15';
      } else if (from.dim !== to.dim) {
        const ing = Object.keys(DENSITY).find((k) => norm.indexOf(k) >= 0);
        const volMass = (from.dim === 'volume' && to.dim === 'mass') || (from.dim === 'mass' && to.dim === 'volume');
        if (!volMass || !ing) {
          out.push(kv('Result', 'Units do not match: ' + from.dim + ' vs ' + to.dim));
          out.push('Use two units of the same family, or name an ingredient (flour, sugar, butter, rice, honey, milk, water, salt, oil) for a volume-weight swap.');
          return out.join('\n');
        }
        const gPerCup = DENSITY[ing];
        const grams = from.dim === 'mass' ? value * from.factor : value * from.factor * 1000 * (gPerCup / 240);
        const ml = from.dim === 'volume' ? value * from.factor * 1000 : value * from.factor * 1000 * (240 / gPerCup);
        result = to.dim === 'mass' ? grams / to.factor : ml / 1000 / to.factor;
        how = 'Ingredient density for ' + ing + ': ' + gPerCup + ' g per 240 ml cup (kitchen approximation, +/-10%)';
      } else {
        const base = value * from.factor;
        result = base / to.factor;
        how = '1 ' + from.key + ' = ' + nf(from.factor / to.factor, dp) + ' ' + to.key + ' (exact definition)';
      }
      out.push(kv('ANSWER', nf(value, dp) + ' ' + from.key + ' = ' + nf(result, dp) + ' ' + to.key));
      out.push(kv('Method', how));
      out.push(kv('Reverse check', '1 ' + to.key + ' = ' + nf(safeDiv(1, result / value, 0), dp) + ' ' + from.key));
      if (from.dim !== 'temp' && to.dim !== 'temp' && from.dim === to.dim) {
        out.push(kv('Factor used', nf(from.factor / to.factor, 8)));
      }
      out.push('');
      out.push(sub('RELATED VALUES'));
      const steps = [0.5, 1, 2, 5, 10];
      steps.forEach((s) => out.push('  ' + kv(nf(s, 2) + ' ' + from.key, nf(s * safeDiv(result, value, 0), dp) + ' ' + to.key, 24)));
      out.push('');
      out.push('Exact for SI and imperial definitions; cooking densities are approximate.');
      return out.join('\n');
    }
  });

  /* ================================================================
     6. Aim Trainer
     ================================================================ */
  add({
    id: 'aim-trainer',
    name: 'Aim Trainer',
    group: 'General Tools',
    desc: 'Score a 30-second aim session from hits, shots and pace, then grade the result.',
    fields: [
      { k: 'hits', l: 'Targets hit', t: 'number', v: '28' },
      { k: 'shots', l: 'Shots / clicks fired', t: 'number', v: '40' },
      { k: 'secs', l: 'Session length (seconds)', t: 'number', v: '30' },
      { k: 'diff', l: 'Difficulty', t: 'select', v: 'Medium', opts: ['Easy', 'Medium', 'Hard'], o: ['Easy', 'Medium', 'Hard'] }
    ],
    run(v) {
      const hits = clampN(v.hits, 0, 100000, 28);
      const shots = Math.max(hits, clampN(v.shots, 0, 100000, 40));
      const secs = clampN(v.secs, 1, 3600, 30);
      const D = { Easy: { m: 0.85, tpm: 30 }, Medium: { m: 1.0, tpm: 45 }, Hard: { m: 1.18, tpm: 65 } };
      const d = D[v.diff] || D.Medium;
      const acc = shots > 0 ? hits / shots : 0;
      const tpm = hits / (secs / 60);
      const score = acc * 100 * 0.6 + Math.min(100, (tpm / d.tpm) * 100) * 0.4;
      const adj = score * d.m;
      const grade = adj >= 92 ? 'S' : adj >= 84 ? 'A' : adj >= 74 ? 'B' : adj >= 62 ? 'C' : adj >= 48 ? 'D' : 'E';
      const out = [];
      out.push(head('AIM SESSION SCORE'));
      out.push(kv('Difficulty', v.diff || 'Medium'));
      out.push(kv('Session', nf(secs, 0) + ' s, ' + nf(hits, 0) + ' hits from ' + nf(shots, 0) + ' shots'));
      out.push('');
      out.push(kv('Accuracy', pct(acc, 1) + '  ' + bar(acc)));
      out.push(kv('Targets per minute', nf(tpm, 1) + '  (par ' + d.tpm + ')'));
      out.push(kv('Pace ratio', nf(tpm / d.tpm, 2) + 'x par'));
      out.push(kv('Misses', nf(Math.max(0, shots - hits), 0)));
      out.push(kv('Seconds per target', (tpm > 0 ? nf(60 / tpm, 2) : 'n/a') + ' s'));
      out.push('');
      out.push(kv('Base score', nf(score, 1) + ' / 100'));
      out.push(kv('Difficulty adjusted', nf(adj, 1) + ' / 100  ' + bar(adj / 100)));
      out.push(kv('Grade', grade));
      out.push('');
      out.push(sub('WHAT TO WORK ON'));
      if (acc < 0.6) out.push('  Accuracy first: slow the pace until you clear 70%, then climb back.');
      else if (acc < 0.8) out.push('  Accuracy is the gap: 8 of 10 shots should land before chasing speed.');
      if (tpm < d.tpm * 0.7) out.push('  Pace is the gap: widen your focus and pre-aim where the next target appears.');
      if (acc >= 0.8 && tpm >= d.tpm) out.push('  Both pillars are met - move up a difficulty level.');
      out.push('  Run 5 x 30 s sets with 20 s rests; compare only the median set, not the best.');
      out.push('');
      out.push(tab([['Grade', 'Score'], ['S', '92+'], ['A', '84-91'], ['B', '74-83'], ['C', '62-73'], ['D', '48-61'], ['E', 'below 48']], [-6, -10]));
      return out.join('\n');
    }
  });

  /* ================================================================
     7. Air Conditioner BTU Calculator
     ================================================================ */
  add({
    id: 'air-conditioner-btu-calculator',
    name: 'Air Conditioner BTU Calculator',
    group: 'General Tools',
    desc: 'Size a room air conditioner from volume, sun load, occupancy, insulation and kitchen use.',
    fields: [
      { k: 'len', l: 'Room length (ft)', t: 'number', v: '15' },
      { k: 'wid', l: 'Room width (ft)', t: 'number', v: '12' },
      { k: 'hgt', l: 'Ceiling height (ft)', t: 'number', v: '8' },
      { k: 'sun', l: 'Sun exposure', t: 'select', v: 'Medium', opts: ['Light / shaded', 'Medium', 'Heavy', 'Very heavy / top floor'], o: ['Light / shaded', 'Medium', 'Heavy', 'Very heavy / top floor'] },
      { k: 'occ', l: 'Occupants', t: 'number', v: '2' },
      { k: 'ins', l: 'Insulation', t: 'select', v: 'Average', opts: ['Poor', 'Average', 'Good'], o: ['Poor', 'Average', 'Good'] },
      { k: 'kitchen', l: 'Kitchen in the room?', t: 'select', v: 'No', opts: ['No', 'Yes'], o: ['No', 'Yes'] }
    ],
    run(v) {
      const L = clampN(v.len, 1, 200, 15), W = clampN(v.wid, 1, 200, 12), H = clampN(v.hgt, 6, 30, 8);
      const vol = L * W * H;
      const area = L * W;
      const SUN = { 'Light / shaded': 0.88, 'Medium': 1.0, 'Heavy': 1.1, 'Very heavy / top floor': 1.2 };
      const INS = { 'Poor': 1.15, 'Average': 1.0, 'Good': 0.9 };
      const sun = SUN[v.sun] || 1, ins = INS[v.ins] || 1;
      const occ = clampN(v.occ, 0, 200, 2);
      const base = vol * 4;
      const sunAdj = base * (sun - 1);
      const insAdj = base * (ins - 1);
      const occAdj = Math.max(0, occ - 2) * 600;
      const kitAdj = v.kitchen === 'Yes' ? 4000 : 0;
      const raw = base + sunAdj + insAdj + occAdj + kitAdj;
      const btu = Math.ceil(raw / 500) * 500;
      const tons = btu / 12000;
      const kw = btu * 0.00029307107;
      const out = [];
      out.push(head('COOLING LOAD'));
      out.push(kv('Room', nf(L, 1) + ' x ' + nf(W, 1) + ' x ' + nf(H, 1) + ' ft'));
      out.push(kv('Floor area', nf(area, 1) + ' sq ft (' + nf(area * 0.092903, 1) + ' m2)'));
      out.push(kv('Volume', nf(vol, 0) + ' cu ft (' + nf(vol * 0.0283168, 1) + ' m3)'));
      out.push('');
      out.push(sub('LOAD BUILD-UP (BTU/h)'));
      out.push(kv('Volume base (4 BTU per cu ft)', nf(base, 0)));
      out.push(kv('Sun exposure x' + nf(sun, 2), (sunAdj >= 0 ? '+' : '') + nf(sunAdj, 0)));
      out.push(kv('Insulation x' + nf(ins, 2), (insAdj >= 0 ? '+' : '') + nf(insAdj, 0)));
      out.push(kv('Extra occupants x' + nf(occ, 0) + ' (600 each)', '+' + nf(occAdj, 0)));
      out.push(kv('Kitchen allowance', '+' + nf(kitAdj, 0)));
      out.push(kv('Raw requirement', nf(raw, 0) + ' BTU/h'));
      out.push('');
      out.push(sub('RECOMMENDED UNIT'));
      out.push(kv('Buy at least', nf(btu, 0) + ' BTU/h'));
      out.push(kv('In tons', nf(tons, 2) + ' ton'));
      out.push(kv('In kW (cooling)', nf(kw, 2) + ' kW'));
      out.push(kv('Common nameplate size', nf(btu, 0) + ' BTU = ' + (tons >= 1.4 ? '1.5 ton' : tons >= 0.9 ? '1 ton' : tons >= 0.7 ? '0.8 ton' : '0.75 ton') + ' class split unit'));
      out.push(kv('Est. running current (230 V, EER 3.2)', nf(btu / 3.2 / 230, 1) + ' A'));
      out.push('');
      out.push(sub('SIZING RULES OF THUMB'));
      out.push('  Undersizing: unit runs 24/7, never reaches setpoint, ices the coil.');
      out.push('  Oversizing: short cycles, poor dehumidification, cold clammy rooms.');
      out.push('  Aim within -5% / +10% of the number above, and prefer an inverter model.');
      out.push('  Every extra 10 sq ft of unshaded glass adds roughly 1,000 BTU/h.');
      return out.join('\n');
    }
  });

  /* ================================================================
     8. Aquarium Heater Wattage Calculator
     ================================================================ */
  add({
    id: 'aquarium-heater-wattage-calculator',
    name: 'Aquarium Heater Wattage Calculator',
    group: 'General Tools',
    desc: 'Work out the heater wattage an aquarium needs for a target temperature rise.',
    fields: [
      { k: 'vol', l: 'Tank volume (litres)', t: 'number', v: '120' },
      { k: 'room', l: 'Coldest room temperature (C)', t: 'number', v: '20' },
      { k: 'target', l: 'Target water temperature (C)', t: 'number', v: '26' },
      { k: 'cover', l: 'Tank type', t: 'select', v: 'Glass, covered', opts: ['Glass, covered', 'Glass, open top', 'Acrylic, covered', 'Sump + display'], o: ['Glass, covered', 'Glass, open top', 'Acrylic, covered', 'Sump + display'] }
    ],
    run(v) {
      const vol = clampN(v.vol, 1, 20000, 120);
      const room = clampN(v.room, -5, 40, 20);
      const target = clampN(v.target, 4, 40, 26);
      const coverF = { 'Glass, covered': 1.0, 'Glass, open top': 1.25, 'Acrylic, covered': 0.85, 'Sump + display': 1.15 }[v.cover] || 1;
      const delta = target - room;
      const out = [];
      out.push(head('AQUARIUM HEATER SIZING'));
      out.push(kv('Tank volume', nf(vol, 0) + ' L (' + nf(vol * 0.264172, 1) + ' US gal)'));
      out.push(kv('Room low', nf(room, 1) + ' C'));
      out.push(kv('Target', nf(target, 1) + ' C'));
      out.push(kv('Temperature lift', nf(delta, 1) + ' C' + (delta <= 0 ? '  (no heating needed)' : '')));
      out.push(kv('Enclosure factor', 'x' + nf(coverF, 2) + ' (' + (v.cover || 'Glass, covered') + ')'));
      out.push('');
      if (delta <= 0) {
        out.push('The room is already at or above the target. A heater would only idle - use a controller for safety and skip heating wattage.');
        return out.join('\n');
      }
      const watts = vol * delta / 5 * coverF;
      const rec = Math.ceil(watts / 25) * 25;
      const out2 = [];
      out2.push(sub('WATTAGE'));
      out2.push(kv('Base rule (1 W per litre per 5 C)', nf(vol * delta / 5, 0) + ' W'));
      out2.push(kv('Adjusted requirement', nf(watts, 0) + ' W'));
      out2.push(kv('Buy', nf(rec, 0) + ' W total'));
      out2.push(kv('As one heater', nf(rec, 0) + ' W'));
      out2.push(kv('As two heaters (redundancy)', nf(Math.ceil(rec / 2 / 25) * 25, 0) + ' W + ' + nf(Math.ceil(rec / 2 / 25) * 25, 0) + ' W'));
      out2.push(kv('Watts per litre', nf(watts / vol, 2) + ' W/L'));
      out2.push(kv('Approx. duty cycle at full lift', pct(clamp(watts / Math.max(rec, 1), 0, 1.4), 0)));
      out2.push('');
      out2.push(sub('HOURLY COST'));
      [0.5, 0.75, 1].forEach((duty) => {
        const kwh = rec / 1000 * duty;
        out2.push('  ' + kv(nf(duty * 100, 0) + '% duty cycle', nf(kwh, 2) + ' kWh/h = ' + money(kwh * 8, 'Rs ') + '/h at Rs 8/kWh', 26));
      });
      out2.push('');
      out2.push(sub('PRACTICAL NOTES'));
      out2.push('  Two smaller heaters beat one big one: if a thermostat sticks, the tank heats slowly instead of cooking.');
      out2.push('  Keep the heater near flow, never in a still corner, and unplug it before water changes.');
      out2.push('  A 0.5 C swing is fine for most tropical fish; use a separate controller for discus or reef tanks.');
      out2.push('  Above 300 W on a single plug, use a dedicated circuit and a drip loop.');
      return out.slice(0, 6).concat(out2).join('\n');
    }
  });

  /* ================================================================
     9. Aquarium Substrate Calculator
     ================================================================ */
  add({
    id: 'aquarium-substrate-calculator',
    name: 'Aquarium Substrate Calculator',
    group: 'General Tools',
    desc: 'Find the substrate volume and weight needed for a target bed depth in a tank.',
    fields: [
      { k: 'len', l: 'Tank length (cm)', t: 'number', v: '90' },
      { k: 'wid', l: 'Tank width / depth (cm)', t: 'number', v: '45' },
      { k: 'depth', l: 'Substrate depth (cm)', t: 'number', v: '6' },
      { k: 'type', l: 'Substrate', t: 'select', v: 'Natural gravel', opts: ['Natural gravel', 'Fine sand', 'Aquasoil', 'Crushed coral', 'Black quartz'], o: ['Natural gravel', 'Fine sand', 'Aquasoil', 'Crushed coral', 'Black quartz'] },
      { k: 'bagsize', l: 'Bag size (kg)', t: 'number', v: '5' }
    ],
    run(v) {
      const L = clampN(v.len, 5, 500, 90), W = clampN(v.wid, 5, 300, 45), D = clampN(v.depth, 0.5, 30, 6);
      const T = { 'Natural gravel': [1.45, 5], 'Fine sand': [1.6, 5], 'Aquasoil': [0.85, 9], 'Crushed coral': [1.35, 5], 'Black quartz': [1.5, 5] };
      const dens = (T[v.type] || T['Natural gravel'])[0];
      const bagKg = clampN(v.bagsize, 0.5, 50, (T[v.type] || T['Natural gravel'])[1]);
      const volL = L * W * D / 1000;
      const kg = volL * dens;
      const bags = Math.ceil(kg / bagKg);
      const slopeNote = D < 3 ? 'too thin for rooted plants' : D <= 8 ? 'good all-round bed' : 'deep bed - watch for anaerobic pockets';
      const out = [];
      out.push(head('SUBSTRATE ORDER'));
      out.push(kv('Footprint', nf(L, 0) + ' x ' + nf(W, 0) + ' cm = ' + nf(L * W / 100, 0) + ' cm2'));
      out.push(kv('Target depth', nf(D, 1) + ' cm (' + slopeNote + ')'));
      out.push(kv('Substrate volume', nf(volL, 2) + ' L'));
      out.push(kv('Bulk density used', nf(dens, 2) + ' kg/L (' + (v.type || 'Natural gravel') + ')'));
      out.push(kv('Weight needed', nf(kg, 1) + ' kg'));
      out.push(kv('Bags of ' + nf(bagKg, 1) + ' kg', nf(bags, 0) + ' bags (' + nf(bags * bagKg, 1) + ' kg bought)'));
      out.push(kv('Spare left over', nf(bags * bagKg - kg, 1) + ' kg'));
      out.push('');
      out.push(sub('DEPTH OPTIONS'));
      const depths = [2, 4, 6, 8, 10];
      out.push(tab([['Depth cm', 'Litres', 'Kg', 'Bags']].concat(depths.map((d) => {
        const vl = L * W * d / 1000, k = vl * dens;
        return [nf(d, 0), nf(vl, 1), nf(k, 1), nf(Math.ceil(k / bagKg), 0)];
      })), [10, 10, 10, 8]));
      out.push('');
      out.push(sub('LAYOUT'));
      out.push('  Aim 3-4 cm at the front and 7-9 cm at the back so the bed reads as depth.');
      out.push('  Rinse gravel and sand until the water clears; do not rinse aquasoil.');
      out.push('  Add root tabs below the top 2 cm if you keep heavy root feeders.');
      out.push('  Total substrate mass here is about ' + nf(kg, 0) + ' kg - check your stand rating before filling.');
      return out.join('\n');
    }
  });

  /* ================================================================
     10. Aquarium Volume & Stocking Calculator
     ================================================================ */
  add({
    id: 'aquarium-volume-stocking-calculator',
    name: 'Aquarium Volume & Stocking Calculator',
    group: 'General Tools',
    desc: 'Compute tank volume, water weight and a defensible fish stocking level.',
    fields: [
      { k: 'len', l: 'Tank length (cm)', t: 'number', v: '90' },
      { k: 'wid', l: 'Tank width (cm)', t: 'number', v: '45' },
      { k: 'hgt', l: 'Tank height (cm)', t: 'number', v: '45' },
      { k: 'fish', l: 'Adult size of your fish (cm)', t: 'number', v: '5' },
      { k: 'filter', l: 'Filtration', t: 'select', v: 'Good', opts: ['Basic', 'Good', 'Heavy'], o: ['Basic', 'Good', 'Heavy'] }
    ],
    run(v) {
      const L = clampN(v.len, 5, 500, 90), W = clampN(v.wid, 5, 300, 45), H = clampN(v.hgt, 5, 300, 45);
      const fish = clampN(v.fish, 1, 100, 5);
      const FIL = { Basic: 0.75, Good: 1.0, Heavy: 1.25 };
      const f = FIL[v.filter] || 1;
      const grossL = L * W * H / 1000;
      const subL = L * W * 5 / 1000;
      const netL = grossL * 0.9 - subL;
      const gal = netL * 0.264172;
      const cmPerL = 1 * f;
      const capacityCm = netL * cmPerL;
      const count = Math.floor(capacityCm / fish);
      const waterKg = netL;
      const out = [];
      out.push(head('TANK VOLUME & STOCKING'));
      out.push(kv('Dimensions', nf(L, 0) + ' x ' + nf(W, 0) + ' x ' + nf(H, 0) + ' cm'));
      out.push(kv('Gross volume', nf(grossL, 1) + ' L (' + nf(grossL * 0.264172, 1) + ' US gal)'));
      out.push(kv('Less substrate (5 cm)', nf(subL, 1) + ' L'));
      out.push(kv('Net swimming volume', nf(netL, 1) + ' L (' + nf(gal, 1) + ' US gal)'));
      out.push(kv('Water mass', nf(waterKg, 0) + ' kg + glass and stand'));
      out.push(kv('Approx. filled weight', nf(waterKg + grossL * 0.15 + 15, 0) + ' kg total system'));
      out.push('');
      out.push(sub('STOCKING'));
      out.push(kv('Filtration factor', 'x' + nf(f, 2) + ' (' + (v.filter || 'Good') + ')'));
      out.push(kv('Rule applied', '1 cm of adult fish per litre, adjusted for filtration'));
      out.push(kv('Fish centimetres supported', nf(capacityCm, 0) + ' cm'));
      out.push(kv('Fish of ' + nf(fish, 0) + ' cm', nf(count, 0) + ' adults'));
      out.push(kv('Bioload at that count', nf(count * fish / capacityCm, 2) + ' of capacity'));
      out.push('');
      out.push(sub('SENSIBLE MIX FOR ' + nf(netL, 0) + ' L'));
      const mix = [
        ['Community mid-water', Math.max(0, Math.floor(count * 0.5)) + ' x ' + nf(fish, 0) + ' cm schooling fish'],
        ['Bottom dwellers', Math.max(1, Math.floor(count * 0.2)) + ' x 4-5 cm loaches or corys'],
        ['Centrepiece', count > 8 ? '1 x 8-10 cm centre fish' : 'none - tank too small'],
        ['Clean-up crew', Math.max(2, Math.floor(netL / 40)) + ' snails or shrimp']
      ];
      mix.forEach((m) => out.push('  ' + kv(m[0], m[1], 20)));
      out.push('');
      out.push('Cycle the filter before adding fish, stock over 4-6 weeks, and test ammonia/nitrite weekly. Length matters: 90 cm suits most 5 cm schooling fish.');
      return out.join('\n');
    }
  });

  /* ================================================================
     11. Baby Name Generator
     ================================================================ */
  const NAME_POOL = {
    Classic: [
      ['Girl', 'Eleanor', 'bright, shining light', 'Old French'],
      ['Girl', 'Katherine', 'pure', 'Greek'],
      ['Girl', 'Margaret', 'pearl', 'Greek'],
      ['Girl', 'Ananya', 'unique, without equal', 'Sanskrit'],
      ['Girl', 'Rosalind', 'pretty rose', 'Germanic'],
      ['Girl', 'Meera', 'prosperous, ocean', 'Sanskrit'],
      ['Boy', 'Theodore', 'gift of god', 'Greek'],
      ['Boy', 'William', 'resolute protector', 'Germanic'],
      ['Boy', 'Arjun', 'bright, silver', 'Sanskrit'],
      ['Boy', 'Frederick', 'peaceful ruler', 'Germanic'],
      ['Boy', 'Samuel', 'heard by god', 'Hebrew'],
      ['Boy', 'Rohan', 'ascending, healing', 'Sanskrit']
    ],
    Modern: [
      ['Girl', 'Nova', 'new', 'Latin'],
      ['Girl', 'Layla', 'night', 'Arabic'],
      ['Girl', 'Harper', 'harp player', 'English'],
      ['Girl', 'Zara', 'blooming flower', 'Arabic'],
      ['Girl', 'Aria', 'air, melody', 'Italian'],
      ['Girl', 'Kiara', 'bright, clear', 'Hindi'],
      ['Boy', 'Kai', 'sea', 'Hawaiian'],
      ['Boy', 'Ezra', 'helper', 'Hebrew'],
      ['Boy', 'Milo', 'soldier, merciful', 'Germanic'],
      ['Boy', 'Aryan', 'noble', 'Sanskrit'],
      ['Boy', 'Jude', 'praised', 'Hebrew'],
      ['Boy', 'Reyansh', 'ray of light', 'Sanskrit']
    ],
    Nature: [
      ['Girl', 'Iris', 'rainbow', 'Greek'],
      ['Girl', 'Juniper', 'young evergreen', 'Latin'],
      ['Girl', 'Marigold', 'golden flower', 'English'],
      ['Girl', 'Tara', 'star', 'Sanskrit'],
      ['Girl', 'Willow', 'slender tree', 'English'],
      ['Girl', 'Dahlia', 'flower of the valley', 'Norse'],
      ['Boy', 'Rowan', 'little red one', 'Gaelic'],
      ['Boy', 'Asher', 'blessed, happy', 'Hebrew'],
      ['Boy', 'Cedar', 'evergreen tree', 'Latin'],
      ['Boy', 'Neel', 'blue, sapphire', 'Sanskrit'],
      ['Boy', 'River', 'flowing water', 'English'],
      ['Boy', 'Bodhi', 'awakening', 'Sanskrit']
    ],
    Vintage: [
      ['Girl', 'Vera', 'faith, truth', 'Slavic'],
      ['Girl', 'Hazel', 'hazelnut tree', 'English'],
      ['Girl', 'Edith', 'prosperous in war', 'English'],
      ['Girl', 'Mabel', 'lovable', 'Latin'],
      ['Girl', 'Savitri', 'sun', 'Sanskrit'],
      ['Girl', 'Dorothy', 'gift of god', 'Greek'],
      ['Boy', 'Arthur', 'bear', 'Celtic'],
      ['Boy', 'Walter', 'ruler of the army', 'Germanic'],
      ['Boy', 'Henry', 'estate ruler', 'Germanic'],
      ['Boy', 'Silas', 'of the forest', 'Latin'],
      ['Boy', 'Ambar', 'sky', 'Sanskrit'],
      ['Boy', 'Clarence', 'bright, clear', 'Latin']
    ],
    International: [
      ['Girl', 'Sofia', 'wisdom', 'Greek'],
      ['Girl', 'Amara', 'grace, immortal', 'Igbo'],
      ['Girl', 'Yuki', 'snow', 'Japanese'],
      ['Girl', 'Nadia', 'hope', 'Slavic'],
      ['Girl', 'Ines', 'pure, chaste', 'Spanish'],
      ['Girl', 'Aditi', 'boundless, free', 'Sanskrit'],
      ['Boy', 'Mateo', 'gift of god', 'Spanish'],
      ['Boy', 'Hiro', 'generous, abundant', 'Japanese'],
      ['Boy', 'Omar', 'flourishing', 'Arabic'],
      ['Boy', 'Luca', 'bringer of light', 'Italian'],
      ['Boy', 'Ishaan', 'the sun', 'Sanskrit'],
      ['Boy', 'Kwame', 'born on a Saturday', 'Akan']
    ],
    'Short & punchy': [
      ['Girl', 'Ada', 'noble', 'Germanic'],
      ['Girl', 'Ivy', 'faithfulness', 'English'],
      ['Girl', 'Mia', 'mine, beloved', 'Italian'],
      ['Girl', 'Rhea', 'flowing stream', 'Greek'],
      ['Girl', 'Tess', 'harvest', 'Greek'],
      ['Girl', 'Uma', 'light, splendor', 'Sanskrit'],
      ['Boy', 'Leo', 'lion', 'Latin'],
      ['Boy', 'Finn', 'fair', 'Irish'],
      ['Boy', 'Max', 'greatest', 'Latin'],
      ['Boy', 'Dev', 'divine', 'Sanskrit'],
      ['Boy', 'Noah', 'rest, comfort', 'Hebrew'],
      ['Boy', 'Zane', 'gift of god', 'Hebrew']
    ]
  };
  const syllables = (n) => Math.max(1, String(n).toLowerCase().replace(/[^aeiouy]/g, '').length > 3 ? 3 : String(n).toLowerCase().replace(/[^aeiouy]/g, '').length);
  add({
    id: 'baby-name-generator',
    name: 'Baby Name Generator',
    group: 'General Tools',
    desc: 'Shortlist baby names filtered by style, gender and first letter, with meanings.',
    fields: [
      { k: 'sex', l: 'Gender', t: 'select', v: 'Either', opts: ['Either', 'Girl', 'Boy'], o: ['Either', 'Girl', 'Boy'] },
      { k: 'style', l: 'Style', t: 'select', v: 'Classic', opts: ['Classic', 'Modern', 'Nature', 'Vintage', 'International', 'Short & punchy'], o: ['Classic', 'Modern', 'Nature', 'Vintage', 'International', 'Short & punchy'] },
      { k: 'letter', l: 'Starts with (optional)', t: 'text', v: 'A' },
      { k: 'count', l: 'Names to show', t: 'number', v: '10' }
    ],
    run(v) {
      const style = NAME_POOL[v.style] ? v.style : 'Classic';
      const want = Math.round(clampN(v.count, 3, 24, 10));
      const sex = v.sex || 'Either';
      const letter = String(v.letter || '').trim().charAt(0).toUpperCase();
      const pool = NAME_POOL[style].filter((n) => sex === 'Either' || n[0] === sex);
      const byLetter = letter ? pool.filter((n) => n[1].toUpperCase().charAt(0) === letter) : pool;
      const source = byLetter.length ? byLetter : pool;
      const r = rngOf(style + sex + letter + want);
      const picked = shuffle(source, r).slice(0, Math.min(want, source.length));
      const out = [];
      out.push(head('NAME SHORTLIST'));
      out.push(kv('Style', style));
      out.push(kv('Gender filter', sex));
      out.push(kv('First letter', letter || '(any)'));
      out.push(kv('Pool matched', source.length + ' names' + (byLetter.length ? '' : ' (no match for ' + (letter || '?') + ' - showing whole style)')));
      out.push('');
      out.push(sub('NAMES'));
      out.push(tab([['Name', 'Meaning', 'Origin', 'Syl']].concat(picked.map((n) => [n[1], n[2], n[3], String(syllables(n[1]))])), [-14, -30, -12, 3]));
      out.push('');
      out.push(sub('HOW TO CUT TO THREE'));
      out.push('  Say the full name aloud with your surname - check the initials do not spell something odd.');
      out.push('  Check the first syllable against your surname to avoid a stutter (e.g. "El-Ellis").');
      out.push('  Search the shortlist with your surname on a search engine once; it is cheap due diligence.');
      out.push('  Test the playground version: can a six-year-old say it, and is there an easy nickname?');
      out.push('');
      out.push('Names are suggestions only; meanings are the common etymological reading, and spellings vary by region.');
      return out.join('\n');
    }
  });

  /* ================================================================
     12. Banana Radiation Calculator
     ================================================================ */
  add({
    id: 'banana-radiation-calculator',
    name: 'Banana Radiation Calculator',
    group: 'General Tools',
    desc: 'Convert bananas eaten into dose equivalents and compare with everyday radiation sources.',
    fields: [
      { k: 'perday', l: 'Bananas per day', t: 'number', v: '1' },
      { k: 'years', l: 'Years at that rate', t: 'number', v: '1' }
    ],
    run(v) {
      const perDay = clampN(v.perday, 0, 200, 1);
      const years = clampN(v.years, 0, 100, 1);
      const BED = 0.098; /* microsieverts per banana, K-40 */
      const days = years * 365.25;
      const bananas = perDay * days;
      const dose = bananas * BED;
      const perYear = perDay * 365.25 * BED;
      const COMP = [
        ['Dental X-ray', 5],
        ['Transatlantic flight (one way)', 40],
        ['Chest X-ray', 100],
        ['Mammogram', 400],
        ['Natural background, one year', 2400],
        ['CT abdomen', 10000],
        ['Public dose limit above background, one year', 1000],
        ['Acute radiation sickness threshold', 1000000]
      ];
      const out = [];
      out.push(head('BANANA DOSE'));
      out.push(kv('Rate', nf(perDay, 2) + ' banana(s) per day for ' + nf(years, 1) + ' year(s)'));
      out.push(kv('Bananas eaten', nf(bananas, 0)));
      out.push(kv('Dose per banana', BED + ' uSv (K-40, potassium-40)'));
      out.push(kv('Total dose', nf(dose, 1) + ' uSv = ' + nf(dose / 1000, 4) + ' mSv'));
      out.push(kv('Per year', nf(perYear, 1) + ' uSv/yr'));
      out.push(kv('Share of natural background', pct(safeDiv(perYear, 2400, 0), 2) + ' per year'));
      out.push('');
      out.push(sub('WHAT THAT EQUALS'));
      const rows = [['Source', 'uSv', 'Your dose equals']];
      COMP.forEach((c) => rows.push([c[0], nf(c[1], 0), nf(safeDiv(dose, c[1], 0), 2) + ' x']));
      out.push(tab(rows, [-44, 8, 18]));
      out.push('');
      out.push(sub('BANANAS TO REACH A DOSE'));
      COMP.forEach((c) => out.push('  ' + kv(c[0], nf(safeDiv(c[1], BED, 0), 0) + ' bananas', 44)));
      out.push('');
      out.push(sub('THE HONEST CAVEAT'));
      out.push('  A banana adds about 0.098 uSv because your body regulates potassium and excretes the excess.');
      out.push('  Radiation dose is additive in risk terms, but 1 banana per day is roughly 0.4% of background - trivial.');
      out.push('  Bunching 10,000 bananas in one sitting is a logistics problem, not a radiation one.');
      out.push('  For scale: you get more dose from one long-haul flight than from a decade of daily bananas.');
      return out.join('\n');
    }
  });

  /* ================================================================
     13. Barcode Generator
     ================================================================ */
  const eanCheck = (digits, weights) => {
    let sum = 0;
    for (let i = 0; i < digits.length; i++) sum += (digits.charCodeAt(i) - 48) * weights[i % weights.length];
    return (10 - (sum % 10)) % 10;
  };
  const code128Check = (text) => {
    let sum = 104;
    for (let i = 0; i < text.length; i++) sum += (i + 1) * (text.charCodeAt(i) - 32);
    return sum % 103;
  };
  const CODE39 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
  const code39Check = (text) => {
    let sum = 0;
    for (let i = 0; i < text.length; i++) sum += CODE39.indexOf(text.charAt(i));
    return CODE39.charAt(sum % 43);
  };
  add({
    id: 'barcode-generator',
    name: 'Barcode Generator',
    group: 'General Tools',
    desc: 'Validate barcode data, compute check digits and produce print-ready specs and encode commands.',
    fields: [
      { k: 'data', l: 'Barcode data', t: 'text', v: '590123412345' },
      { k: 'sym', l: 'Symbology', t: 'select', v: 'EAN-13', opts: ['EAN-13', 'UPC-A', 'Code 128', 'Code 39'], o: ['EAN-13', 'UPC-A', 'Code 128', 'Code 39'] },
      { k: 'xdim', l: 'Module width X (mm)', t: 'number', v: '0.33' },
      { k: 'height', l: 'Bar height (mm)', t: 'number', v: '22' }
    ],
    run(v) {
      const raw = String(v.data == null ? '' : v.data).trim();
      const sym = v.sym || 'EAN-13';
      const X = clampN(v.xdim, 0.1, 3, 0.33);
      const H = Math.max(X * 6, clampN(v.height, 3, 200, 22));
      const out = [];
      out.push(head('BARCODE SPEC'));
      out.push(kv('Symbology', sym));
      out.push(kv('Data entered', raw || '(empty)'));
      let payload = '', modules = 0, valid = true, extra = [];
      if (sym === 'EAN-13' || sym === 'UPC-A') {
        const need = sym === 'EAN-13' ? 12 : 11;
        const digits = raw.replace(/\D/g, '');
        if (digits.length < need) { valid = false; extra.push('Needs at least ' + need + ' digits before the check digit (got ' + digits.length + ').'); }
        else {
          const body = digits.slice(0, need);
          const check = eanCheck(body, sym === 'EAN-13' ? [1, 3] : [3, 1]);
          payload = body + check;
          modules = 95;
          if (digits.length > need) extra.push(digits.charAt(need) === String(check) ? 'Supplied check digit ' + digits.charAt(need) + ' is correct.' : 'Supplied check digit ' + digits.charAt(need) + ' is wrong; correct is ' + check + '.');
          else extra.push('Check digit computed: ' + check + '.');
          if (sym === 'EAN-13' && payload.charAt(0) === '0') extra.push('Leading 0 means this prints as a UPC-A compatible EAN-13.');
        }
      } else if (sym === 'Code 128') {
        const bad = raw.split('').filter((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) > 126);
        if (!raw.length) { valid = false; extra.push('Enter at least one ASCII character.'); }
        if (bad.length) { valid = false; extra.push('Code 128 subset B cannot encode control characters: ' + bad.length + ' rejected.'); }
        if (valid) {
          const chk = code128Check(raw);
          payload = raw;
          modules = (1 + raw.length + 1) * 11 + 13;
          extra.push('Start B (104), data ' + raw.length + ' chars, checksum value ' + chk + ' (mod 103).');
        }
      } else {
        const up = raw.toUpperCase().replace(/\s/g, ' ');
        const bad = up.split('').filter((c) => CODE39.indexOf(c) < 0);
        if (!up.length) { valid = false; extra.push('Enter at least one character.'); }
        if (bad.length) { valid = false; extra.push('Code 39 cannot encode: ' + Array.from(new Set(bad)).join(' ')); }
        if (valid) {
          payload = up;
          modules = (up.length + 2) * 13 + (up.length + 1) * 3;
          extra.push('Optional mod-43 check character: ' + code39Check(up) + ' (append it for stricter scanning).');
        }
      }
      out.push(kv('Status', valid ? 'valid for ' + sym : 'not valid yet'));
      if (valid) {
        const bars = modules * X;
        const quietL = sym === 'EAN-13' ? 11 * X : sym === 'UPC-A' ? 9 * X : 10 * X;
        const quietR = sym === 'EAN-13' ? 7 * X : sym === 'UPC-A' ? 9 * X : 10 * X;
        out.push(kv('Encoded payload', payload));
        out.push(kv('Modules (bars + spaces)', nf(modules, 0)));
        out.push(kv('Symbol width', nf(bars, 2) + ' mm'));
        out.push(kv('With quiet zones', nf(bars + quietL + quietR, 2) + ' mm (L ' + nf(quietL, 2) + ' / R ' + nf(quietR, 2) + ' mm)'));
        out.push(kv('Bar height', nf(H, 1) + ' mm'));
        out.push(kv('Print area at 300 dpi', nf((bars + quietL + quietR) / 25.4 * 300, 0) + ' x ' + nf(H / 25.4 * 300, 0) + ' px'));
        out.push(kv('Minimum scanner X-dimension', sym === 'Code 39' ? '0.25 mm (1:2.5 to 1:3 ratio)' : '0.264 mm, 0.33 mm preferred'));
        out.push('');
      }
      extra.forEach((e) => out.push('  - ' + e));
      out.push('');
      out.push(sub('ENCODE COMMANDS (run locally)'));
      const b = sym === 'EAN-13' ? '13' : sym === 'UPC-A' ? 'upca' : sym === 'Code 128' ? 'code128' : 'code39';
      out.push('  zint  : zint -b ' + b + ' -d "' + (payload || raw) + '" --scale=2 --height=' + nf(H * 3, 0) + ' -o barcode.png');
      const pyCls = sym === 'EAN-13' ? 'EAN13' : sym === 'UPC-A' ? 'UPCA' : sym === 'Code 128' ? 'Code128' : 'Code39';
      const pyKey = sym === 'EAN-13' ? 'ean13' : sym === 'UPC-A' ? 'upca' : sym === 'Code 128' ? 'code128' : 'code39';
      out.push('  Python: pip install python-barcode, then: import barcode; barcode.get("' + pyKey + '", "' + (payload || raw) + '").save("bc")');
      out.push('  SVG   : zint -b ' + b + ' -d "' + (payload || raw) + '" --output-type=svg -o barcode.svg');
      out.push('');
      out.push(sub('PRINT CHECKS'));
      out.push('  Keep the quiet zone clear - no text, no trimming into the margins.');
      out.push('  Print at 300 dpi or more; inkjet on plain paper can blur a 0.33 mm bar.');
      out.push('  Test with a real scanner at 30-60 cm, then rotate 90 degrees and test again.');
      out.push('  EAN-13 and UPC-A also encode a check digit in the symbol, so a wrong digit will simply fail to scan.');
      return out.join('\n');
    }
  });

  /* ================================================================
     14. BBQ Calculator
     ================================================================ */
  add({
    id: 'bbq-calculator',
    name: 'BBQ Calculator',
    group: 'General Tools',
    desc: 'Plan meat, sides, fuel and timing for a barbecue from guest count and cut.',
    fields: [
      { k: 'adults', l: 'Adults', t: 'number', v: '8' },
      { k: 'kids', l: 'Children', t: 'number', v: '2' },
      { k: 'meat', l: 'Main cut', t: 'select', v: 'Pulled pork (shoulder)', opts: ['Burgers', 'Chicken pieces', 'Steak', 'Pulled pork (shoulder)', 'Brisket', 'Ribs', 'Mixed grill'], o: ['Burgers', 'Chicken pieces', 'Steak', 'Pulled pork (shoulder)', 'Brisket', 'Ribs', 'Mixed grill'] },
      { k: 'appetite', l: 'Appetite', t: 'select', v: 'Normal', opts: ['Light', 'Normal', 'Hearty'], o: ['Light', 'Normal', 'Hearty'] }
    ],
    run(v) {
      const adults = clampN(v.adults, 0, 500, 8);
      const kids = clampN(v.kids, 0, 500, 2);
      const APP = { Light: 0.75, Normal: 1.0, Hearty: 1.3 };
      const app = APP[v.appetite] || 1;
      const MEAT = {
        'Burgers': { raw: 0.25, yield: 0.85, per: 'patty', cook: 12, note: '150 g raw patties' },
        'Chicken pieces': { raw: 0.4, yield: 0.7, per: 'portion', cook: 45, note: 'bone-in thighs and drums' },
        'Steak': { raw: 0.3, yield: 0.8, per: 'steak', cook: 10, note: '250 g striploin' },
        'Pulled pork (shoulder)': { raw: 0.35, yield: 0.55, per: 'serving', cook: 540, note: 'bone-in shoulder, 55% yield' },
        'Brisket': { raw: 0.35, yield: 0.55, per: 'serving', cook: 720, note: 'packer brisket, 55% yield' },
        'Ribs': { raw: 0.5, yield: 0.6, per: 'half rack', cook: 300, note: 'one rack feeds 2' },
        'Mixed grill': { raw: 0.35, yield: 0.8, per: 'serving', cook: 40, note: 'assorted skewers and sausage' }
      };
      const m = MEAT[v.meat] || MEAT['Pulled pork (shoulder)'];
      const mouths = adults + kids * 0.6;
      const cooked = mouths * m.raw * app;
      const raw = cooked / m.yield;
      const out = [];
      out.push(head('BBQ QUANTITIES'));
      out.push(kv('Guests', nf(adults, 0) + ' adults + ' + nf(kids, 0) + ' children = ' + nf(mouths, 1) + ' adult-equivalents'));
      out.push(kv('Main', v.meat || 'Pulled pork (shoulder)')  );
      out.push(kv('Appetite factor', 'x' + nf(app, 2)));
      out.push('');
      out.push(sub('MEAT'));
      out.push(kv('Cooked meat needed', nf(cooked, 2) + ' kg (' + nf(cooked * 2.20462, 1) + ' lb)'));
      out.push(kv('Buy raw', nf(raw, 2) + ' kg (' + nf(raw * 2.20462, 1) + ' lb)'));
      out.push(kv('Yield used', pct(m.yield, 0) + ' - ' + m.note));
      out.push(kv('Portions of ' + m.per, nf(Math.ceil(cooked / m.raw), 0)));
      out.push(kv('Oven/grill time', nf(m.cook, 0) + ' min at 110-160 C, plus 20 min rest'));
      out.push('');
      out.push(sub('SIDES AND EXTRAS'));
      const sideKg = mouths * 0.15 * app;
      out.push(kv('Sides (2-3 kinds)', nf(sideKg, 2) + ' kg total, ' + nf(sideKg * 1000 / Math.max(1, mouths) / 3, 0) + ' g per person per side'));
      out.push(kv('Buns / bread', nf(Math.ceil(mouths * 1.5), 0) + ' pieces'));
      out.push(kv('Salad or slaw', nf(mouths * 0.1, 2) + ' kg'));
      out.push(kv('Ice', nf(mouths * 0.4, 1) + ' kg'));
      out.push(kv('Drinks (non-alc)', nf(mouths * 0.6, 1) + ' L'));
      out.push(kv('Charcoal', nf(mouths * 0.35, 1) + ' kg (about ' + nf(mouths * 0.5, 0) + ' chimney loads)'));
      out.push('');
      out.push(sub('TIMELINE (serve at 18:00)'));
      const serve = 18 * 60;
      const start = serve - (m.cook + 20);
      const fmtT = (mins) => pad2(Math.floor(((mins % 1440) + 1440) % 1440 / 60)) + ':' + pad2(((mins % 1440) + 1440) % 1440 % 60);
      out.push('  ' + fmtT(start - 30) + '  light the smoker / oven, trim and season');
      out.push('  ' + fmtT(start) + '  meat on, probe in, lid down');
      out.push('  ' + fmtT(serve - 80) + '  prep sides, chill drinks');
      out.push('  ' + fmtT(serve - 30) + '  light the grill for sides and any quick items');
      out.push('  ' + fmtT(serve - 20) + '  rest the meat, wrapped, in a warm spot');
      out.push('  ' + fmtT(serve) + '  pull or slice, serve');
      out.push('');
      out.push('Buy 10-15% extra if the crowd is unpredictable, and keep raw meat below 5 C until it hits the heat.');
      return out.join('\n');
    }
  });

  /* ================================================================
     15. Beer Chill Time Calculator
     ================================================================ */
  add({
    id: 'beer-chill-time-calculator',
    name: 'Beer Chill Time Calculator',
    group: 'General Tools',
    desc: 'Predict how long drinks take to chill using Newton cooling and a chosen method.',
    fields: [
      { k: 'cans', l: 'Number of cans / bottles', t: 'number', v: '6' },
      { k: 'vol', l: 'Volume per can (ml)', t: 'number', v: '355' },
      { k: 'start', l: 'Starting temperature (C)', t: 'number', v: '24' },
      { k: 'target', l: 'Target temperature (C)', t: 'number', v: '4' },
      { k: 'method', l: 'Chilling method', t: 'select', v: 'Ice water + salt', opts: ['Fridge (still air)', 'Freezer', 'Ice water bath', 'Ice water + salt'], o: ['Fridge (still air)', 'Freezer', 'Ice water bath', 'Ice water + salt'] }
    ],
    run(v) {
      const cans = clampN(v.cans, 1, 500, 6);
      const vol = clampN(v.vol, 100, 2000, 355);
      const start = clampN(v.start, -5, 45, 24);
      const target = clampN(v.target, -5, 30, 4);
      const M = {
        'Fridge (still air)': { tau: 50, amb: 4, note: 'still air, single layer' },
        'Freezer': { tau: 18, amb: -18, note: 'freezer air, watch for freezing' },
        'Ice water bath': { tau: 12, amb: 0, note: 'full ice/water slurry with circulation' },
        'Ice water + salt': { tau: 7, amb: -5, note: 'salted slurry, about -5 C' }
      };
      const m = M[v.method] || M['Ice water + salt'];
      const out = [];
      out.push(head('CHILL TIME'));
      out.push(kv('Load', nf(cans, 0) + ' x ' + nf(vol, 0) + ' ml'));
      out.push(kv('Start / target', nf(start, 1) + ' C -> ' + nf(target, 1) + ' C'));
      out.push(kv('Method', v.method || 'Ice water + salt'));
      out.push('');
      if (start <= target) {
        out.push('Already at or below target - no chilling needed. Pull them out ' + nf(5, 0) + ' minutes before serving.');
        return out.join('\n');
      }
      if (target <= m.amb) {
        out.push('Target ' + nf(target, 1) + ' C is below what ' + (v.method || 'this method') + ' can reach (' + nf(m.amb, 1) + ' C). It will asymptote, never arrive.');
        out.push('Pick a colder method or a higher target.');
        return out.join('\n');
      }
      const tau = m.tau * Math.pow(vol / 355, 1 / 3) * (1 + 0.05 * Math.log(Math.max(1, cans)));
      const t = tau * Math.log((start - m.amb) / (target - m.amb));
      const out2 = [];
      out2.push(sub('ESTIMATE'));
      out2.push(kv('Thermal time constant', nf(tau, 1) + ' min'));
      out2.push(kv('Time to ' + nf(target, 1) + ' C', nf(t, 0) + ' min (' + nf(t / 60, 2) + ' h)'));
      out2.push(kv('At ' + nf(t * 0.5, 0) + ' min', nf(m.amb + (start - m.amb) * Math.exp(-0.5), 1) + ' C'));
      out2.push(kv('At ' + nf(t * 0.8, 0) + ' min', nf(m.amb + (start - m.amb) * Math.exp(-0.8), 1) + ' C'));
      out2.push(kv('Method detail', m.note));
      out2.push('');
      out2.push(sub('TIMELINE TO TARGET'));
      const marks = [0.25, 0.5, 0.75, 1, 1.25];
      const rows = [['Minutes', 'Temp C', 'State']];
      marks.forEach((f) => {
        const temp = m.amb + (start - m.amb) * Math.exp(-f);
        const state = temp > 14 ? 'warm' : temp > 9 ? 'cool' : temp > 5.5 ? 'cellar' : temp > 2.5 ? 'ready' : 'very cold';
        rows.push([nf(t * f, 0), nf(temp, 1), state]);
      });
      out2.push(tab(rows, [10, 10, 12]));
      out2.push('');
      out2.push(sub('FASTER WITHOUT FREEZING'));
      out2.push('  Salt the ice water (about 100 g per litre) to drop the bath to -5 C.');
      out2.push('  Keep cans moving: still water insulates, a stir or a recirculating pump halves the time.');
      out2.push('  Submerge fully - floating cans chill only their wet band.');
      out2.push('  Never leave cans in the freezer past ' + nf(Math.min(t * 1.2, 240), 0) + ' min; beer freezes near -2 C and cans burst.');
      out2.push('  Bottles are thicker glass and take roughly 15% longer than cans of the same volume.');
      return out.slice(0, 5).concat(out2).join('\n');
    }
  });

  /* ================================================================
     16. Betting Odds Converter
     ================================================================ */
  const fracOf = (x) => {
    const v = Math.abs(Number(x));
    if (!Number.isFinite(v) || v <= 0) return 'n/a';
    let bestN = 1, bestD = 1, bestErr = Infinity;
    for (let d = 1; d <= 100; d++) {
      const n = Math.round(v * d);
      if (n < 1) continue;
      const err = Math.abs(v - n / d);
      if (err < bestErr - 1e-12) { bestErr = err; bestN = n; bestD = d; }
      if (err < 1e-9) break;
    }
    const g = (a, b) => (b ? g(b, a % b) : a);
    const gg = g(bestN, bestD) || 1;
    return (bestN / gg) + '/' + (bestD / gg);
  };
  add({
    id: 'betting-odds-converter',
    name: 'Betting Odds Converter',
    group: 'General Tools',
    desc: 'Convert decimal, fractional and American odds and show implied probability and payout.',
    fields: [
      { k: 'odds', l: 'Odds value', t: 'text', v: '2.50' },
      { k: 'fmt', l: 'Input format', t: 'select', v: 'Decimal', opts: ['Decimal', 'Fractional', 'American / moneyline'], o: ['Decimal', 'Fractional', 'American / moneyline'] },
      { k: 'stake', l: 'Stake', t: 'number', v: '100' },
      { k: 'prob', l: 'Your estimated win chance (%)', t: 'number', v: '45' }
    ],
    run(v) {
      const raw = String(v.odds == null ? '' : v.odds).trim();
      const fmtIn = v.fmt || 'Decimal';
      const stake = Math.max(0, clampN(v.stake, 0, 1e9, 100));
      const myP = clampN(v.prob, 0.1, 99.9, 45) / 100;
      let dec = NaN;
      if (fmtIn === 'Fractional') {
        const m = raw.match(/(\d+(?:\.\d+)?)\s*[\/:]\s*(\d+(?:\.\d+)?)/);
        if (m) dec = 1 + parseFloat(m[1]) / Math.max(1e-9, parseFloat(m[2]));
      } else if (fmtIn === 'American / moneyline') {
        const n = parseFloat(raw.replace(/[^0-9.\-+]/g, ''));
        if (Number.isFinite(n)) dec = n >= 100 ? 1 + n / 100 : n <= -100 ? 1 + 100 / Math.abs(n) : NaN;
      } else {
        const n = parseFloat(raw.replace(/[^0-9.]/g, ''));
        if (Number.isFinite(n)) dec = n;
      }
      const out = [];
      out.push(head('ODDS CONVERSION'));
      out.push(kv('Input', raw + '  (' + fmtIn + ')'));
      if (!(dec > 1)) {
        out.push('');
        out.push('Odds must be greater than 1.00 in decimal terms. Examples: 2.50 decimal, 3/2 fractional, +150 American.');
        return out.join('\n');
      }
      const profit = stake * (dec - 1);
      const ret = stake * dec;
      const imp = 1 / dec;
      const amer = dec >= 2 ? '+' + nf((dec - 1) * 100, 0) : nf(-100 / (dec - 1), 0);
      const ev = myP * profit - (1 - myP) * stake;
      out.push(kv('Decimal', nf(dec, 4)));
      out.push(kv('Fractional', fracOf(dec - 1) + '  (' + nf(dec - 1, 3) + ' to 1)'));
      out.push(kv('American / moneyline', amer));
      out.push(kv('Hong Kong (net decimal)', nf(dec - 1, 3)));
      out.push(kv('Malay', dec <= 2 ? nf(dec - 1, 3) : nf(-1 / (dec - 1), 3)));
      out.push(kv('Indonesian', dec >= 2 ? nf(dec - 1, 3) : nf(-1 / (dec - 1), 3)));
      out.push('');
      out.push(sub('PROBABILITY AND PAYOUT'));
      out.push(kv('Bookmaker implied probability', pct(imp, 2)));
      out.push(kv('Fair odds at that price', nf(dec, 2) + ' decimal'));
      out.push(kv('Stake', money(stake)));
      out.push(kv('Total return if it wins', money(ret)));
      out.push(kv('Profit if it wins', money(profit)));
      out.push(kv('Loss if it loses', money(stake)));
      out.push('');
      out.push(sub('VALUE CHECK'));
      out.push(kv('Your estimated chance', pct(myP, 1)));
      out.push(kv('Break-even chance', pct(imp, 2)));
      out.push(kv('Edge', (myP - imp >= 0 ? '+' : '') + pct(myP - imp, 2)));
      out.push(kv('Expected value per bet', money(ev)));
      out.push(kv('Expected value over 100 bets', money(ev * 100)));
      out.push(kv('Verdict', ev > 0 ? 'Positive expected value at your estimate' : 'Negative expected value - the price is too short'));
      out.push('');
      out.push('Odds do not tell you what will happen, only what the market prices. Your own probability estimate is the weak link, so size stakes small relative to bankroll.');
      return out.join('\n');
    }
  });

  /* ================================================================
     17. Birthday Across Cultures Calculator
     ================================================================ */
  const ZODIAC = [[1, 20, 'Capricorn'], [2, 19, 'Aquarius'], [3, 21, 'Pisces'], [4, 20, 'Aries'], [5, 21, 'Taurus'], [6, 21, 'Gemini'], [7, 23, 'Cancer'], [8, 23, 'Leo'], [9, 23, 'Virgo'], [10, 23, 'Libra'], [11, 22, 'Scorpio'], [12, 22, 'Sagittarius']];
  const CN_ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
  const CN_ELEM = ['Wood', 'Wood', 'Fire', 'Fire', 'Earth', 'Earth', 'Metal', 'Metal', 'Water', 'Water'];
  const gregToJD = (y, m, d) => {
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  };
  const toHijri = (y, m, d) => {
    let l = gregToJD(y, m, d) - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const hm = Math.floor((24 * l) / 709);
    const hd = l - Math.floor((709 * hm) / 24);
    const hy = 30 * n + j - 30;
    return { y: hy, m: hm, d: hd };
  };
  add({
    id: 'birthday-across-cultures-calculator',
    name: 'Birthday Across Cultures Calculator',
    group: 'General Tools',
    desc: 'Read a birth date through several calendars, ages and birthday traditions at once.',
    fields: [
      { k: 'dob', l: 'Date of birth (YYYY-MM-DD)', t: 'text', v: '1995-06-15' },
      { k: 'ref', l: 'Reference date (YYYY-MM-DD)', t: 'text', v: '2027-01-02' }
    ],
    run(v) {
      const b = parseDay(v.dob || '1995-06-15');
      const ref = parseDay(v.ref) || today();
      const out = [head('BIRTHDAY ACROSS CULTURES')];
      if (!b) {
        out.push('Could not read the birth date. Use YYYY-MM-DD, for example 1995-06-15.');
        return out.join('\n');
      }
      if (b > ref) {
        out.push('Birth date ' + iso(b) + ' is after the reference date ' + iso(ref) + '. Move the reference forward.');
        return out.join('\n');
      }
      let years = ref.getUTCFullYear() - b.getUTCFullYear();
      let months = ref.getUTCMonth() - b.getUTCMonth();
      let days = ref.getUTCDate() - b.getUTCDate();
      if (days < 0) {
        months--;
        const prevMonth = new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), 0));
        days += prevMonth.getUTCDate();
      }
      if (months < 0) { months += 12; years--; }
      const totalDays = Math.round((ref.getTime() - b.getTime()) / 86400000);
      const nextBday = (() => {
        let nb = mkDate(ref.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate());
        if (nb < ref) nb = mkDate(ref.getUTCFullYear() + 1, b.getUTCMonth() + 1, b.getUTCDate());
        return nb;
      })();
      const untilNext = Math.round((nextBday.getTime() - ref.getTime()) / 86400000);
      const sign = (() => {
        const md = (b.getUTCMonth() + 1) * 100 + b.getUTCDate();
        let s = 'Capricorn';
        for (let i = 0; i < ZODIAC.length; i++) {
          const cut = ZODIAC[i][0] * 100 + ZODIAC[i][1];
          if (md >= cut) s = ZODIAC[i][2];
        }
        return s;
      })();
      const animal = CN_ANIMALS[((b.getUTCFullYear() - 1900) % 12 + 12) % 12];
      const elem = CN_ELEM[((b.getUTCFullYear() - 4) % 10 + 10) % 10];
      const hij = toHijri(b.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate());
      const hebYear = b.getUTCMonth() + 1 >= 9 ? b.getUTCFullYear() + 3761 : b.getUTCFullYear() + 3760;
      const halfB = mkDate(ref.getUTCFullYear(), b.getUTCMonth() + 7 > 12 ? b.getUTCMonth() - 5 : b.getUTCMonth() + 7, b.getUTCDate());
      out.push(kv('Born', dstr(b)));
      out.push(kv('Reference date', dstr(ref)));
      out.push(kv('Weekday you were born', DAYN[b.getUTCDay()]));
      out.push('');
      out.push(sub('AGES'));
      out.push(kv('Calendar age', years + 'y ' + months + 'm ' + days + 'd'));
      out.push(kv('In months', nf(years * 12 + months + days / 30.44, 1)));
      out.push(kv('In weeks', nf(totalDays / 7, 1)));
      out.push(kv('In days', nf(totalDays, 0)));
      out.push(kv('In hours', nf(totalDays * 24, 0)));
      out.push(kv('Next birthday', dstr(nextBday) + ' (' + (untilNext === 0 ? 'today' : 'in ' + untilNext + ' days') + ')'));
      out.push(kv('Day of week next birthday', DAYN[nextBday.getUTCDay()]));
      out.push(kv('Half birthday', dstr(halfB)));
      out.push(kv('Golden birthday', b.getUTCDate() <= 31 ? (b.getUTCDate() + ' - turns ' + b.getUTCDate() + ' on ' + b.getUTCDate() + '/' + pad2(b.getUTCMonth() + 1)) : 'n/a'));
      out.push('');
      out.push(sub('CALENDARS AND TRADITIONS'));
      out.push(kv('Western zodiac', sign));
      out.push(kv('Chinese zodiac', elem + ' ' + animal + '  (' + (((b.getUTCFullYear() - 1900) % 12) + 12) % 12 + ' of 12 cycle)'));
      out.push(kv('Korean age', (ref.getUTCFullYear() - b.getUTCFullYear() + 1) + ' (year-based; note Korea moved to international age in 2023)'));
      out.push(kv('Japanese age', 'same as international age; 20 is the coming-of-age ceremony'));
      out.push(kv('Hebrew year (approx)', hebYear));
      out.push(kv('Hijri date (approx)', hij.d + '/' + hij.m + '/' + hij.y + ' AH'));
      out.push(kv('Season born (north)', (b.getUTCMonth() + 1) >= 3 && (b.getUTCMonth() + 1) <= 5 ? 'Spring' : (b.getUTCMonth() + 1) >= 6 && (b.getUTCMonth() + 1) <= 8 ? 'Summer' : (b.getUTCMonth() + 1) >= 9 && (b.getUTCMonth() + 1) <= 11 ? 'Autumn' : 'Winter'));
      out.push('');
      out.push(sub('MILESTONE BIRTHDAYS'));
      const marks = [1, 5, 10, 13, 16, 18, 21, 30, 40, 50, 60, 75, 100];
      const rows = [['Age', 'Date', 'Falls on']];
      marks.forEach((m) => {
        const d2 = mkDate(b.getUTCFullYear() + m, b.getUTCMonth() + 1, b.getUTCDate());
        if (d2 >= ref) rows.push([String(m), iso(d2), DAYN[d2.getUTCDay()]]);
      });
      out.push(tab(rows.slice(0, 10), [6, 14, 12]));
      out.push('');
      out.push('Chinese, Hijri and Hebrew dates are computed with standard arithmetic approximations and can be a day off the religious observance.');
      return out.join('\n');
    }
  });

  /* ================================================================
     18. CBM Calculator
     ================================================================ */
  add({
    id: 'cbm-calculator',
    name: 'CBM Calculator',
    group: 'General Tools',
    desc: 'Compute carton and shipment CBM, chargeable weight and container loadings.',
    fields: [
      { k: 'len', l: 'Carton length (cm)', t: 'number', v: '60' },
      { k: 'wid', l: 'Carton width (cm)', t: 'number', v: '40' },
      { k: 'hgt', l: 'Carton height (cm)', t: 'number', v: '35' },
      { k: 'qty', l: 'Number of cartons', t: 'number', v: '120' },
      { k: 'wt', l: 'Weight per carton (kg)', t: 'number', v: '12' },
      { k: 'mode', l: 'Freight mode', t: 'select', v: 'Sea LCL', opts: ['Sea LCL', 'Sea FCL', 'Air freight'], o: ['Sea LCL', 'Sea FCL', 'Air freight'] }
    ],
    run(v) {
      const L = clampN(v.len, 1, 400, 60), W = clampN(v.wid, 1, 300, 40), H = clampN(v.hgt, 1, 300, 35);
      const qty = clampN(v.qty, 1, 100000, 120);
      const wt = clampN(v.wt, 0, 5000, 12);
      const per = L * W * H / 1e6;
      const total = per * qty;
      const gross = wt * qty;
      const density = total > 0 ? gross / total : 0;
      const airKg = total * 167;
      const lclKg = total * 1000;
      const mode = v.mode || 'Sea LCL';
      const chargeable = mode === 'Air freight' ? Math.max(gross, airKg) : mode === 'Sea LCL' ? Math.max(gross, lclKg) : gross;
      const CONT = [['20GP', 33.2, 28200, 5.9, 2.35, 2.39], ['40GP', 67.7, 26700, 12.03, 2.35, 2.39], ['40HQ', 76.4, 26500, 12.03, 2.35, 2.69], ['45HQ', 86.0, 27700, 13.56, 2.35, 2.69]];
      const out = [];
      out.push(head('CBM AND LOADING'));
      out.push(kv('Carton', nf(L, 1) + ' x ' + nf(W, 1) + ' x ' + nf(H, 1) + ' cm'));
      out.push(kv('CBM per carton', nf(per, 5) + ' m3'));
      out.push(kv('Cartons', nf(qty, 0)));
      out.push(kv('Total CBM', nf(total, 3) + ' m3 (' + nf(total * 35.3147, 1) + ' cu ft)'));
      out.push(kv('Total gross weight', nf(gross, 1) + ' kg'));
      out.push(kv('Cargo density', nf(density, 1) + ' kg/m3'));
      out.push(kv('Volumetric weight (air, 1:6000)', nf(airKg, 1) + ' kg'));
      out.push(kv('Volumetric weight (LCL, 1 m3 = 1000 kg)', nf(lclKg, 0) + ' kg'));
      out.push(kv('Chargeable weight (' + mode + ')', nf(chargeable, 1) + ' kg'));
      out.push(kv('Revenue ton (freight unit)', nf(Math.max(total, gross / 1000), 2) + ' RT'));
      out.push('');
      out.push(sub('CONTAINER LOADING'));
      const rows = [['Container', 'Usable m3', 'Max kg', 'Your CBM', 'Your weight', 'Limiter']];
      CONT.forEach((c) => {
        const fill = total / c[1];
        const wfill = gross / c[2];
        rows.push([c[0], nf(c[1], 1), nf(c[2], 0), pct(fill, 1), pct(wfill, 1), fill > wfill ? 'volume' : 'weight']);
      });
      out.push(tab(rows, [-10, 10, 9, 10, 12, 9]));
      out.push('');
      out.push(sub('CARTONS PER CONTAINER (volume-limited)'));
      CONT.forEach((c) => {
        const byVol = Math.floor(c[1] / per);
        const byWt = Math.floor(c[2] / Math.max(0.001, wt));
        out.push('  ' + kv(c[0], nf(Math.min(byVol, byWt), 0) + ' cartons (' + (byVol < byWt ? 'volume' : 'weight') + ' limited)', 10));
      });
      out.push('');
      out.push(sub('PALLET VIEW (120 x 100 cm)'));
      const p1 = Math.floor(120 / L) * Math.floor(100 / W);
      const p2 = Math.floor(120 / W) * Math.floor(100 / L);
      const perLayer = Math.max(p1, p2);
      const layers = Math.max(1, Math.floor(160 / H));
      out.push(kv('Cartons per layer', nf(perLayer, 0) + ' (rotated: ' + nf(Math.max(p1, p2), 0) + ')'));
      out.push(kv('Layers at 160 cm stack', nf(layers, 0)));
      out.push(kv('Cartons per pallet', nf(perLayer * layers, 0)));
      out.push(kv('Pallet gross weight', nf(perLayer * layers * wt + 25, 1) + ' kg'));
      out.push(kv('Pallets for this order', nf(Math.ceil(qty / Math.max(1, perLayer * layers)), 0)));
      out.push('');
      out.push('Figures use nominal usable capacity; real stowage loses 5-15% to pallets, dunnage and door space. Confirm with your forwarder before booking.');
      return out.join('\n');
    }
  });

  /* ================================================================
     19. Closet Capsule Calculator
     ================================================================ */
  add({
    id: 'closet-capsule-calculator',
    name: 'Closet Capsule Calculator',
    group: 'General Tools',
    desc: 'Build a capsule wardrobe piece list with counts and outfit combinations.',
    fields: [
      { k: 'pieces', l: 'Target pieces in the capsule', t: 'number', v: '36' },
      { k: 'climate', l: 'Climate', t: 'select', v: 'Temperate', opts: ['Hot most of the year', 'Temperate', 'Cold winters', 'Four distinct seasons'], o: ['Hot most of the year', 'Temperate', 'Cold winters', 'Four distinct seasons'] },
      { k: 'dress', l: 'Dress code', t: 'select', v: 'Smart casual office', opts: ['Casual / remote', 'Smart casual office', 'Formal office', 'Mixed'], o: ['Casual / remote', 'Smart casual office', 'Formal office', 'Mixed'] },
      { k: 'laundry', l: 'Laundry every (days)', t: 'number', v: '7' },
      { k: 'dresses', l: 'Include dresses / one-pieces', t: 'select', v: 'Yes', opts: ['Yes', 'No'], o: ['Yes', 'No'] }
    ],
    run(v) {
      const target = clampN(v.pieces, 10, 120, 36);
      const laundry = clampN(v.laundry, 1, 30, 7);
      const incDress = v.dresses !== 'No';
      const CL = { 'Hot most of the year': { layers: 0.05, warm: 0.03 }, 'Temperate': { layers: 0.12, warm: 0.1 }, 'Cold winters': { layers: 0.2, warm: 0.22 }, 'Four distinct seasons': { layers: 0.18, warm: 0.18 } };
      const cl = CL[v.climate] || CL.Temperate;
      const FORMAL = { 'Casual / remote': 0.1, 'Smart casual office': 0.35, 'Formal office': 0.65, 'Mixed': 0.35 };
      const formalShare = FORMAL[v.dress] || 0.35;
      const cats = [
        ['Tops (tees, shirts, knits)', 0.26],
        ['Bottoms (trousers, jeans, skirts)', 0.19],
        ['Layers (jackets, cardigans)', cl.layers],
        ['Shoes', 0.15],
        ['Dresses / one-pieces', incDress ? 0.14 : 0],
        ['Warm outerwear', cl.warm],
        ['Accessories and belts', 0.06]
      ];
      const sum = cats.reduce((a, c) => a + c[1], 0);
      let counts = cats.map((c) => ({ name: c[0], n: Math.max(1, Math.round(target * c[1] / sum)) }));
      let diff = target - counts.reduce((a, c) => a + c.n, 0);
      let i = 0;
      while (diff !== 0 && i < 200) {
        const idx = i % counts.length;
        if (diff > 0) { counts[idx].n++; diff--; }
        else if (counts[idx].n > 1) { counts[idx].n--; diff++; }
        i++;
      }
      const tops = (counts[0] && counts[0].n) || 1;
      const bottoms = (counts[1] && counts[1].n) || 1;
      const layers = (counts[2] && counts[2].n) || 0;
      const dresses = incDress ? (counts[4] && counts[4].n) || 0 : 0;
      const shoeCount = (counts[3] && counts[3].n) || 1;
      const combos = tops * bottoms + dresses * Math.max(1, tops * 0.5) + layers * tops * bottoms * 0.5;
      const outfitsNeeded = laundry;
      const out = [];
      out.push(head('CAPSULE PLAN'));
      out.push(kv('Target pieces', nf(target, 0) + ' (excludes socks, underwear, gym kit)'));
      out.push(kv('Climate', v.climate || 'Temperate'));
      out.push(kv('Dress code', v.dress || 'Smart casual office'));
      out.push(kv('Laundry cycle', nf(laundry, 0) + ' days'));
      out.push('');
      out.push(sub('PIECE COUNTS'));
      counts.forEach((c) => out.push('  ' + kv(c.name, nf(c.n, 0) + ' pieces  ' + bar(c.n / Math.max(1, target), 16), 38)));
      out.push('  ' + kv('TOTAL', nf(counts.reduce((a, c) => a + c.n, 0), 0) + ' pieces', 38));
      out.push('');
      out.push(sub('WEARABILITY'));
      out.push(kv('Work tops x bottoms', nf(tops * bottoms, 0) + ' outfit bases'));
      out.push(kv('Plus dress options', nf(dresses, 0) + ' one-piece outfits'));
      out.push(kv('Layering variations', 'x' + nf(1 + layers * 0.6, 1)));
      out.push(kv('Distinct combinations', nf(combos, 0)));
      out.push(kv('Outfits needed between washes', nf(outfitsNeeded, 0)));
      out.push(kv('Coverage', nf(safeDiv(combos, Math.max(1, outfitsNeeded), 0), 0) + 'x the cycle'));
      out.push(kv('Wears per piece per month', nf(safeDiv(30 * outfitsNeeded, Math.max(1, counts.reduce((a, c) => a + c.n, 0)), 0), 1)));
      out.push('');
      out.push(sub('BUY LIST PRIORITIES'));
      out.push('  1. Neutral bottoms that work with every top - ' + nf(bottoms, 0) + ' pairs, two colours maximum plus one accent.');
      out.push('  2. ' + nf(tops, 0) + ' tops where at least ' + nf(Math.ceil(tops * 0.6), 0) + ' are plain enough to layer.');
      out.push('  3. One shoe that handles most days, one that handles rain or long walking.');
      out.push('  4. Formal share: ' + pct(formalShare, 0) + ' of the capsule should be office-ready.');
      out.push('');
      out.push('Capsules fail on colour, not quantity: pick two neutrals and two accents, then make every piece work with at least three others.');
      return out.join('\n');
    }
  });

  /* ================================================================
     20. Cocktail ABV Calculator
     ================================================================ */
  const VOL_UNIT = { ml: 1, cl: 10, oz: 29.5735, dash: 0.616, tsp: 4.92892, tbsp: 14.7868, l: 1000, drop: 0.05, part: 30 };
  add({
    id: 'cocktail-abv-calculator',
    name: 'Cocktail ABV Calculator',
    group: 'General Tools',
    desc: 'Work out the strength, standard drinks and calories of a mixed drink from its recipe.',
    fields: [
      { k: 'recipe', l: 'Recipe (one ingredient per line: amount unit name abv%)', t: 'textarea', v: '60 ml gin 40%\n20 ml dry vermouth 15%\n10 ml olive brine 0%' },
      { k: 'dilution', l: 'Ice dilution (% of drink volume)', t: 'number', v: '20' },
      { k: 'sugar', l: 'Added sugar / syrup (g)', t: 'number', v: '0' }
    ],
    run(v) {
      const rows = linesList(v.recipe).map((l) => l.trim()).filter(Boolean);
      const dil = clampN(v.dilution, 0, 100, 20) / 100;
      const sugar = Math.max(0, clampN(v.sugar, 0, 500, 0));
      const parsed = [];
      rows.forEach((line) => {
        const m = line.match(/(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?\s*(.*)/);
        if (!m) return;
        const amt = parseFloat(m[1]);
        const unitRaw = (m[2] || 'ml').toLowerCase();
        const unit = VOL_UNIT[unitRaw] != null ? VOL_UNIT[unitRaw] : 1;
        const rest = m[3] || '';
        const pctM = rest.match(/(\d+(?:\.\d+)?)\s*%/);
        const abv = pctM ? clamp(parseFloat(pctM[1]), 0, 96) : 0;
        const name = rest.replace(/(\d+(?:\.\d+)?)\s*%/, '').replace(/@/g, '').trim() || 'ingredient';
        parsed.push({ name, ml: amt * unit, unit: unitRaw, abv });
      });
      const out = [head('COCKTAIL STRENGTH')];
      if (!parsed.length) {
        out.push('No ingredients read. Use lines like: 60 ml gin 40%');
        out.push('Units understood: ml, cl, oz, dash, tsp, tbsp, drop, part, l.');
        return out.join('\n');
      }
      let total = 0, ethanol = 0;
      const table = [['Ingredient', 'Volume ml', 'ABV', 'Ethanol ml']];
      parsed.forEach((p) => {
        total += p.ml;
        const e = p.ml * p.abv / 100;
        ethanol += e;
        table.push([p.name.slice(0, 22), nf(p.ml, 1), nf(p.abv, 1) + '%', nf(e, 2)]);
      });
      const served = total * (1 + dil);
      const abv = total > 0 ? ethanol / total * 100 : 0;
      const abvServed = served > 0 ? ethanol / served * 100 : 0;
      const usDrinks = ethanol / 17.75;
      const ukUnits = ethanol / 10;
      const kcal = ethanol * 0.789 * 7 + sugar * 4;
      out.push(tab(table, [-25, 10, 7, 11]));
      out.push('');
      out.push(kv('Total liquid', nf(total, 1) + ' ml before ice (' + nf(total / 29.5735, 2) + ' oz)'));
      out.push(kv('After dilution', nf(served, 1) + ' ml at ' + nf(dil * 100, 0) + '% melt'));
      out.push(kv('Pure ethanol', nf(ethanol, 2) + ' ml (' + nf(ethanol * 0.789, 2) + ' g)'));
      out.push('');
      out.push(sub('STRENGTH'));
      out.push(kv('ABV as built', nf(abv, 2) + '%'));
      out.push(kv('ABV as served', nf(abvServed, 2) + '%  ' + bar(abvServed / 40)));
      out.push(kv('Proof (US)', nf(abvServed * 2, 1)));
      out.push(kv('Standard drinks (US, 14 g)', nf(usDrinks, 2)));
      out.push(kv('UK units (8 g)', nf(ukUnits, 2)));
      out.push(kv('Calories', nf(kcal, 0) + ' kcal (' + nf(ethanol * 0.789 * 7, 0) + ' from alcohol)'));
      out.push(kv('Comparison', abvServed < 5 ? 'weaker than a 5% beer' : abvServed < 12 ? 'wine strength' : abvServed < 25 ? 'fortified wine / liqueur strength' : 'spirit-forward, sip slowly'));
      out.push('');
      out.push(sub('IF YOU CHANGE THE POUR'));
      out.push('  +10 ml of the strongest spirit: ABV ' + nf(served > 0 ? (ethanol + 10 * (parsed[0] && parsed[0].abv || 40) / 100) / (served + 10) * 100 : abvServed, 2) + '%');
      out.push('  +20% more ice melt: ABV ' + nf(ethanol / (total * (1 + dil + 0.2)) * 100, 2) + '%');
      out.push('  Zero dilution (stirred and strained at once): ABV ' + nf(abv, 2) + '%');
      out.push('');
      out.push('Estimates assume the ABVs you typed. Verified labels beat habit - vermouth and liqueurs drift once opened.');
      return out.join('\n');
    }
  });

  /* ================================================================
     21. Commute Life Wasted Calculator
     ================================================================ */
  add({
    id: 'commute-life-wasted-calculator',
    name: 'Commute Life Wasted Calculator',
    group: 'General Tools',
    desc: 'Total the hours, days and money a commute takes over a working life.',
    fields: [
      { k: 'mins', l: 'One-way commute (minutes)', t: 'number', v: '35' },
      { k: 'days', l: 'Commute days per week', t: 'number', v: '5' },
      { k: 'weeks', l: 'Working weeks per year', t: 'number', v: '46' },
      { k: 'years', l: 'Years left of commuting', t: 'number', v: '25' },
      { k: 'value', l: 'Value of your hour', t: 'number', v: '500' },
      { k: 'remote', l: 'Remote days per week now', t: 'number', v: '1' }
    ],
    run(v) {
      const mins = clampN(v.mins, 0, 600, 35);
      const daysWk = clampN(v.days, 0, 7, 5);
      const weeks = clampN(v.weeks, 1, 52, 46);
      const years = clampN(v.years, 0, 60, 25);
      const value = clampN(v.value, 0, 1e6, 500);
      const remote = clampN(v.remote, 0, 7, 1);
      const officeDays = Math.max(0, daysWk - remote);
      const daily = mins * 2 / 60;
      const annualOffice = daily * officeDays * weeks;
      const annualFull = daily * daysWk * weeks;
      const lifeOffice = annualOffice * years;
      const saved = (annualFull - annualOffice) * years;
      const cost = annualOffice * value;
      const out = [];
      out.push(head('COMMUTE COST'));
      out.push(kv('Round trip', nf(daily, 2) + ' h/day (' + nf(mins * 2, 0) + ' min)'));
      out.push(kv('On-site days', nf(officeDays, 1) + ' of ' + nf(daysWk, 1) + ' per week'));
      out.push('');
      out.push(sub('TIME'));
      out.push(kv('Per week', nf(daily * officeDays, 1) + ' h'));
      out.push(kv('Per year', nf(annualOffice, 0) + ' h  (' + nf(annualOffice / 24, 1) + ' whole days)'));
      out.push(kv('Over ' + nf(years, 0) + ' years', nf(lifeOffice, 0) + ' h  (' + nf(lifeOffice / 24, 1) + ' days)'));
      out.push(kv('Waking days lost', nf(lifeOffice / 16, 0) + ' (16 h waking day)'));
      out.push(kv('Full five-day years left', nf(annualFull, 0) + ' h/yr'));
      out.push(kv('Already saved by ' + nf(remote, 0) + ' remote day(s)', nf(saved, 0) + ' h over ' + nf(years, 0) + ' years'));
      out.push('');
      out.push(sub('MONEY'));
      out.push(kv('Time valued at your rate', money(cost) + ' per year'));
      out.push(kv('Over ' + nf(years, 0) + ' years', money(cost * years)));
      out.push(kv('Per working day', money(daily * value)));
      out.push(kv('Per hour of commute', money(value)));
      out.push('');
      out.push(sub('WHAT THAT TIME COULD BE'));
      out.push('  ' + nf(safeDiv(lifeOffice, 8, 0), 0) + ' audiobooks at 8 h each');
      out.push('  ' + nf(safeDiv(lifeOffice * 60, 40, 0), 0) + ' podcast episodes at 40 min');
      out.push('  ' + nf(safeDiv(lifeOffice, 120, 0), 0) + ' language-study blocks at 2 h');
      out.push('  ' + nf(safeDiv(lifeOffice * 60, 25, 0), 0) + ' gym sessions at 25 min');
      out.push('');
      out.push(sub('LEVERS'));
      out.push('  Each extra remote day saves ' + nf(daily * weeks * years, 0) + ' h over your remaining career.');
      out.push('  Cutting the one-way trip by 10 min saves ' + nf(20 / 60 * officeDays * weeks * years, 0) + ' h in total.');
      out.push('  Moving within 15 min of work typically saves ' + nf(40 / 60 * officeDays * weeks, 0) + ' h a year.');
      out.push('');
      out.push('Hours are the honest unit here. The money figure is an opportunity cost, not cash you can withdraw.');
      return out.join('\n');
    }
  });

  /* ================================================================
     22. Companion Planting Chart
     ================================================================ */
  const COMPANIONS = {
    Tomato: { good: ['Basil', 'Marigold', 'Onion', 'Parsley', 'Carrot', 'Borage'], bad: ['Fennel', 'Brassicas', 'Potato', 'Dill'], why: 'Basil and marigold deter whitefly and nematodes; brassicas compete hard for nutrients.', space: 60 },
    Pepper: { good: ['Basil', 'Onion', 'Spinach', 'Marigold', 'Tomato'], bad: ['Fennel', 'Beans', 'Kohlrabi'], why: 'Low canopy benefits from a living mulch; beans fix nitrogen the pepper cannot use fast enough.', space: 45 },
    Cabbage: { good: ['Dill', 'Celery', 'Onion', 'Marigold', 'Nasturtium', 'Beet'], bad: ['Strawberry', 'Tomato', 'Pole beans'], why: 'Dill and nasturtium draw parasitic wasps that attack cabbage worm.', space: 45 },
    Carrot: { good: ['Onion', 'Leek', 'Rosemary', 'Sage', 'Tomato'], bad: ['Dill', 'Parsnip', 'Coriander'], why: 'Onion scent masks carrot fly; dill crosses and reduces yield.', space: 8 },
    Onion: { good: ['Carrot', 'Beet', 'Lettuce', 'Tomato', 'Chamomile'], bad: ['Beans', 'Peas', 'Asparagus'], why: 'Alliums suppress legumes; otherwise they are the best pest masker in the bed.', space: 10 },
    Lettuce: { good: ['Carrot', 'Radish', 'Strawberry', 'Chives', 'Beet'], bad: ['Celery', 'Parsley'], why: 'Fast, shallow roots use the gaps; taller neighbours provide afternoon shade.', space: 25 },
    Bean: { good: ['Corn', 'Squash', 'Radish', 'Marigold', 'Rosemary'], bad: ['Onion', 'Garlic', 'Fennel', 'Chilli'], why: 'The three sisters: corn gives structure, beans fix nitrogen, squash shades the soil.', space: 15 },
    Cucumber: { good: ['Dill', 'Nasturtium', 'Radish', 'Marigold', 'Beans'], bad: ['Potato', 'Aromatic herbs', 'Sage'], why: 'Dill and nasturtium lure aphids away; potatoes share the same blight pressure.', space: 40 },
    Potato: { good: ['Beans', 'Marigold', 'Horseradish', 'Coriander'], bad: ['Tomato', 'Cucumber', 'Sunflower', 'Fennel'], why: 'Tomato and potato share late blight - keep them apart.', space: 35 },
    Chilli: { good: ['Basil', 'Marigold', 'Onion', 'Spinach'], bad: ['Beans', 'Fennel', 'Apricot root'], why: 'Basil improves vigour and repels thrips in humid weather.', space: 40 },
    Spinach: { good: ['Strawberry', 'Radish', 'Pea', 'Cabbage'], bad: ['Fennel'], why: 'Shallow roots and quick harvest suit interplanting with brassicas.', space: 12 },
    Radish: { good: ['Lettuce', 'Carrot', 'Cucumber', 'Pea'], bad: ['Hyssop'], why: 'A row marker that breaks crust for slower seedlings.', space: 5 }
  };
  add({
    id: 'companion-planting-chart',
    name: 'Companion Planting Chart',
    group: 'General Tools',
    desc: 'Get good and bad companion plants for a crop, plus a spacing plan for the bed.',
    fields: [
      { k: 'crop', l: 'Main crop', t: 'select', v: 'Tomato', opts: Object.keys(COMPANIONS), o: Object.keys(COMPANIONS) },
      { k: 'len', l: 'Bed length (m)', t: 'number', v: '4' },
      { k: 'wid', l: 'Bed width (m)', t: 'number', v: '1.2' }
    ],
    run(v) {
      const crop = COMPANIONS[v.crop] ? v.crop : 'Tomato';
      const c = COMPANIONS[crop];
      const L = clampN(v.len, 0.3, 100, 4);
      const W = clampN(v.wid, 0.3, 50, 1.2);
      const area = L * W;
      const spacing = c.space / 100;
      const plants = Math.max(1, Math.floor((L / spacing) * (W / spacing)));
      const out = [];
      out.push(head('COMPANION PLANTING: ' + crop.toUpperCase()));
      out.push(kv('Bed', nf(L, 1) + ' m x ' + nf(W, 1) + ' m = ' + nf(area, 2) + ' m2'));
      out.push(kv('Spacing for ' + crop, c.space + ' cm centres'));
      out.push(kv('Plants at full spacing', nf(plants, 0) + ' (' + nf(plants / area, 1) + ' per m2)'));
      out.push('');
      out.push(sub('GOOD COMPANIONS'));
      c.good.forEach((g) => {
        const info = COMPANIONS[g];
        out.push('  + ' + kv(g, (info ? 'spacing ' + info.space + ' cm' : 'known companion') + ' - ' + (info ? info.why.split(';')[0] : 'traditional pairing'), 16));
      });
      out.push('');
      out.push(sub('KEEP AWAY'));
      c.bad.forEach((b) => out.push('  - ' + b));
      out.push('');
      out.push(sub('WHY'));
      out.push('  ' + c.why);
      out.push('');
      out.push(sub('BED LAYOUT PLAN'));
      const rows = Math.max(1, Math.floor(W / spacing));
      const perRow = Math.max(1, Math.floor(L / spacing));
      out.push('  ' + nf(rows, 0) + ' rows of ' + nf(perRow, 0) + ' ' + crop + ' plants, ' + spacing * 100 + ' cm apart both ways');
      out.push('  Border row: ' + c.good.slice(0, 2).join(' and ') + ' - 25 cm from the edge');
      out.push('  Trap row: marigold or nasturtium at the upwind end');
      out.push('  Paths: leave 40 cm so you can reach the middle without stepping on the bed');
      out.push('  Season note: rotate ' + crop + ' to a different bed for 3 years to break soil disease');
      out.push('');
      out.push('Companion planting is traditional practice with mixed trial evidence: the spacing and rotation advice is the reliable part, the pest-repellent claims are weaker.');
      return out.join('\n');
    }
  });

  /* ================================================================
     23. Crossword Puzzle Maker
     ================================================================ */
  add({
    id: 'crossword-puzzle-maker',
    name: 'Crossword Puzzle Maker',
    group: 'General Tools',
    desc: 'Pack your word list into an intersecting crossword grid with numbering.',
    fields: [
      { k: 'words', l: 'Words (comma or line separated)', t: 'textarea', v: 'ORCHARD, GARDEN, GARLIC, LEMON, MARIGOLD, ONION, RADISH, TROWEL, COMPOST, SEED' },
      { k: 'size', l: 'Grid size', t: 'number', v: '15' }
    ],
    run(v) {
      const N = Math.round(clampN(v.size, 9, 25, 15));
      const raw = itemsList(v.words).map((w) => w.toUpperCase().replace(/[^A-Z]/g, '')).filter((w) => w.length >= 3);
      const uniq = [];
      raw.forEach((w) => { if (uniq.indexOf(w) < 0) uniq.push(w); });
      const out = [head('CROSSWORD GRID')];
      if (!uniq.length || uniq.length < 2) {
        out.push('Add at least two words of 3+ letters.');
        return out.join('\n');
      }
      const base = uniq.slice(0, 40).sort((a, b) => b.length - a.length);
      const K = (r, c) => r + ',' + c;

      const buildWith = (anchor, orient) => {
        const grid = {};
        const placed = [];
        const at = (r, c) => grid[K(r, c)] || '';
        const tryFit = (word, r, c, dir) => {
          const dr = dir === 'D' ? 1 : 0, dc = dir === 'A' ? 1 : 0;
          const er = r + dr * (word.length - 1), ec = c + dc * (word.length - 1);
          if (r < 0 || c < 0 || er >= N || ec >= N) return -1;
          if (at(r - dr, c - dc)) return -1;
          if (at(er + dr, ec + dc)) return -1;
          let cross = 0;
          for (let i = 0; i < word.length; i++) {
            const rr = r + dr * i, cc = c + dc * i;
            const cur = at(rr, cc);
            if (cur) {
              if (cur !== word.charAt(i)) return -1;
              cross++;
            } else {
              const p1 = dir === 'A' ? at(rr - 1, cc) : at(rr, cc - 1);
              const p2 = dir === 'A' ? at(rr + 1, cc) : at(rr, cc + 1);
              if (p1 || p2) return -1;
            }
          }
          return cross > 0 ? cross : -1;
        };
        const put = (word, r, c, dir) => {
          const dr = dir === 'D' ? 1 : 0, dc = dir === 'A' ? 1 : 0;
          for (let i = 0; i < word.length; i++) grid[K(r + dr * i, c + dc * i)] = word.charAt(i);
          placed.push({ w: word, r, c, d: dir });
        };
        if (orient === 'A') put(anchor, Math.floor((N - anchor.length) / 2), Math.floor((N - anchor.length) / 2), 'A');
        else put(anchor, Math.floor((N - anchor.length) / 2), Math.floor((N - anchor.length) / 2), 'D');
        const skipped = [];
        const tryWord = (word) => {
          let best = null;
          for (let li = 0; li < word.length; li++) {
            for (let r = 0; r < N; r++) {
              for (let c = 0; c < N; c++) {
                if (at(r, c) !== word.charAt(li)) continue;
                for (let di = 0; di < 2; di++) {
                  const dir = di === 0 ? 'A' : 'D';
                  const sr = dir === 'D' ? r - li : r;
                  const sc = dir === 'A' ? c - li : c;
                  const cross = tryFit(word, sr, sc, dir);
                  if (cross < 0) continue;
                  const dist = Math.abs(sr - N / 2) + Math.abs(sc - N / 2);
                  const score = cross * 100 - dist * 2 - Math.abs(li - word.length / 2) * 3;
                  if (!best || score > best.score) best = { score, sr, sc, dir };
                }
              }
            }
          }
          if (best) { put(word, best.sr, best.sc, best.dir); return true; }
          return false;
        };
        let pool = base.filter((w) => w !== anchor);
        for (let pass = 0; pass < 4 && pool.length; pass++) {
          const nextPool = [];
          pool.forEach((w2) => { if (!tryWord(w2)) nextPool.push(w2); });
          const stalled = nextPool.length === pool.length;
          pool = nextPool;
          if (stalled) break;
        }
        pool.forEach((w2) => skipped.push(w2));
        return { grid, placed, skipped };
      };

      let bestLayout = null;
      const anchors = base.slice(0, Math.min(5, base.length));
      anchors.forEach((a) => {
        ['A', 'D'].forEach((o) => {
          const res = buildWith(a, o);
          if (!bestLayout || res.placed.length > bestLayout.placed.length) bestLayout = res;
        });
      });
      const grid = bestLayout.grid;
      const placed = bestLayout.placed;
      const skipped = bestLayout.skipped;

      /* numbering */
      const starts = {};
      placed.forEach((p) => {
        const k = K(p.r, p.c);
        starts[k] = starts[k] || { r: p.r, c: p.c, across: null, down: null };
        if (p.d === 'A') starts[k].across = p.w; else starts[k].down = p.w;
      });
      const ordered = Object.keys(starts).map((k) => starts[k]).sort((a, b) => (a.r - b.r) || (a.c - b.c));
      ordered.forEach((s2, i) => { s2.n = i + 1; });
      let minR = N, maxR = 0, minC = N, maxC = 0;
      Object.keys(grid).forEach((k) => {
        const pp = k.split(',').map(Number);
        minR = Math.min(minR, pp[0]); maxR = Math.max(maxR, pp[0]);
        minC = Math.min(minC, pp[1]); maxC = Math.max(maxC, pp[1]);
      });
      const at2 = (r, c) => grid[K(r, c)] || '';
      out.push(kv('Words supplied', uniq.length));
      out.push(kv('Words placed', placed.length + ' of ' + base.length));
      out.push(kv('Grid', (maxR - minR + 1) + ' rows x ' + (maxC - minC + 1) + ' cols (crop of ' + N + ' x ' + N + ')'));
      out.push(kv('Fill density', pct(Object.keys(grid).length / Math.max(1, (maxR - minR + 1) * (maxC - minC + 1)), 1)));
      out.push(kv('Intersections', nf(placed.reduce((a, p) => a + p.w.length, 0) - Object.keys(grid).length, 0)));
      if (skipped.length) out.push(kv('Could not place', skipped.slice(0, 8).join(', ') + (skipped.length > 8 ? ' +' + (skipped.length - 8) + ' more' : '')));
      out.push('');
      out.push(sub('SOLUTION GRID'));
      for (let r = minR; r <= maxR; r++) {
        let line = '';
        for (let c = minC; c <= maxC; c++) line += at2(r, c) ? ' ' + at2(r, c) + ' ' : ' . ';
        out.push('  ' + line);
      }
      out.push('');
      out.push(sub('NUMBERING AND ANSWERS'));
      const across = ordered.filter((s2) => s2.across);
      const down = ordered.filter((s2) => s2.down);
      out.push('  ACROSS');
      across.forEach((s2) => out.push('   ' + String(s2.n).padStart(2) + '. ' + s2.across.padEnd(14) + '(' + s2.across.length + ')  row ' + (s2.r + 1) + ', col ' + (s2.c + 1)));
      out.push('  DOWN');
      down.forEach((s2) => out.push('   ' + String(s2.n).padStart(2) + '. ' + s2.down.padEnd(14) + '(' + s2.down.length + ')  row ' + (s2.r + 1) + ', col ' + (s2.c + 1)));
      out.push('');
      out.push('Row and column numbers are 1-based positions in the full ' + N + ' x ' + N + ' grid, so you can place each word on squared paper.');
      out.push('Add your own clues against the numbers. Words that could not cross were left out - a longer anchor word, or fewer rare letters, lets the grid pack more.');
      return out.join('\n');
    }
  });

  /* ================================================================
     24. Cryptogram Generator
     ================================================================ */
  add({
    id: 'cryptogram-generator',
    name: 'Cryptogram Generator',
    group: 'General Tools',
    desc: 'Turn a message into a substitution cryptogram with its key and a solving hint.',
    fields: [
      { k: 'text', l: 'Message', t: 'textarea', v: 'The quick brown fox jumps over the lazy dog and keeps running until sunrise.' },
      { k: 'cipher', l: 'Cipher', t: 'select', v: 'Keyword substitution', opts: ['Keyword substitution', 'Random substitution', 'Caesar shift', 'Atbash'], o: ['Keyword substitution', 'Random substitution', 'Caesar shift', 'Atbash'] },
      { k: 'key', l: 'Keyword or shift', t: 'text', v: 'SPLITCRAFT' },
      { k: 'keep', l: 'Keep spaces and punctuation', t: 'select', v: 'Yes', opts: ['Yes', 'No'], o: ['Yes', 'No'] }
    ],
    run(v) {
      const text = String(v.text == null ? '' : v.text).trim();
      const mode = v.cipher || 'Keyword substitution';
      const keep = v.keep !== 'No';
      const out = [head('CRYPTOGRAM')];
      if (!text) {
        out.push('Type a message to encode.');
        return out.join('\n');
      }
      const clipped = text.slice(0, 600);
      const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      let map = {};
      let keyLine = '';
      if (mode === 'Caesar shift') {
        const sh = ((Math.round(clampN(v.key, 1, 25, 3)) % 26) + 26) % 26;
        for (let i = 0; i < 26; i++) map[AZ.charAt(i)] = AZ.charAt((i + sh) % 26);
        keyLine = 'Caesar shift +' + sh;
      } else if (mode === 'Atbash') {
        for (let i = 0; i < 26; i++) map[AZ.charAt(i)] = AZ.charAt(25 - i);
        keyLine = 'Atbash (mirror alphabet, no key)';
      } else {
        let alpha = '';
        if (mode === 'Keyword substitution') {
          const kw = String(v.key || 'SPLITCRAFT').toUpperCase().replace(/[^A-Z]/g, '');
          const seen = {};
          for (let i = 0; i < kw.length; i++) {
            const ch = kw.charAt(i);
            if (!seen[ch]) { seen[ch] = 1; alpha += ch; }
          }
          keyLine = 'Keyword: ' + (kw || '(none)');
        }
        for (let i = 0; i < 26; i++) {
          const ch = AZ.charAt(i);
          if (alpha.indexOf(ch) < 0) alpha += ch;
        }
        if (mode === 'Random substitution') {
          const r = rngOf(String(v.key || 'seed') + text.length);
          alpha = shuffle(AZ.split(''), r).join('');
          keyLine = 'Random substitution, seed "' + String(v.key || 'seed') + '"';
        }
        for (let i = 0; i < 26; i++) map[AZ.charAt(i)] = alpha.charAt(i);
      }
      const enc = clipped.split('').map((ch) => {
        const up = ch.toUpperCase();
        if (up >= 'A' && up <= 'Z') {
          const e = map[up];
          return ch === up ? e : e.toLowerCase();
        }
        if (keep) return ch;
        return '';
      }).join('');
      out.push(kv('Cipher', mode));
      out.push(kv('Key', keyLine));
      out.push(kv('Characters', clipped.length + ' in, ' + enc.length + ' out'));
      out.push('');
      out.push(sub('CRYPTOGRAM'));
      const wrapped = enc.replace(/\s+/g, ' ').match(/.{1,60}(\s|$)/g) || [enc];
      wrapped.forEach((l) => out.push('  ' + l.trim()));
      out.push('');
      out.push(sub('KEY (plaintext -> ciphertext)'));
      out.push('  ' + AZ.split('').join(' '));
      out.push('  ' + AZ.split('').map((c) => map[c]).join(' '));
      out.push('');
      const freq = {};
      enc.toUpperCase().split('').forEach((c) => { if (c >= 'A' && c <= 'Z') freq[c] = (freq[c] || 0) + 1; });
      const sorted = Object.keys(freq).sort((a, b) => freq[b] - freq[a]);
      out.push(sub('SOLVING AIDS'));
      out.push(kv('Most common cipher letters', sorted.slice(0, 5).map((c) => c + '(' + freq[c] + ')').join(' ') || 'none'));
      out.push(kv('Likely plaintext for them', 'E T A O I N (English frequency order)'));
      out.push(kv('Single-letter words', (enc.match(/(^|\s)[A-Za-z](\s|$)/g) || []).length + ' (almost always A or I)'));
      out.push(kv('Repeated 3-letter sequences', (() => {
        const s = enc.toUpperCase().replace(/[^A-Z]/g, '');
        const seen = {};
        const rep = [];
        for (let i = 0; i + 3 <= s.length; i++) {
          const t = s.slice(i, i + 3);
          seen[t] = (seen[t] || 0) + 1;
        }
        Object.keys(seen).forEach((k) => { if (seen[k] > 1) rep.push(k + 'x' + seen[k]); });
        return rep.slice(0, 6).join(' ') || 'none';
      })()));
      out.push('');
      out.push('A substitution cryptogram keeps letter patterns: double letters, apostrophes and word lengths survive, so start from the shortest words. This tool encodes only - it will not solve on request.');
      return out.join('\n');
    }
  });

  /* ================================================================
     25. CTR Calculator
     ================================================================ */
  const CTR_BENCH = { 'Google Search': 0.066, 'Google Display': 0.0046, Facebook: 0.015, Instagram: 0.012, LinkedIn: 0.005, YouTube: 0.008, 'Email campaign': 0.025 };
  add({
    id: 'ctr-calculator',
    name: 'CTR Calculator',
    group: 'General Tools',
    desc: 'Turn impressions, clicks and spend into CTR, CPC, CPM, CVR and CPA against a benchmark.',
    fields: [
      { k: 'imp', l: 'Impressions', t: 'number', v: '120000' },
      { k: 'clicks', l: 'Clicks', t: 'number', v: '2400' },
      { k: 'conv', l: 'Conversions', t: 'number', v: '96' },
      { k: 'cost', l: 'Spend', t: 'number', v: '3000' },
      { k: 'rev', l: 'Revenue', t: 'number', v: '9600' },
      { k: 'chan', l: 'Channel benchmark', t: 'select', v: 'Google Search', opts: Object.keys(CTR_BENCH), o: Object.keys(CTR_BENCH) }
    ],
    run(v) {
      const imp = clampN(v.imp, 0, 1e12, 120000);
      const clicks = clampN(v.clicks, 0, 1e12, 2400);
      const conv = clampN(v.conv, 0, 1e12, 96);
      const cost = clampN(v.cost, 0, 1e12, 3000);
      const rev = clampN(v.rev, 0, 1e12, 9600);
      const chan = CTR_BENCH[v.chan] != null ? v.chan : 'Google Search';
      const bench = CTR_BENCH[chan];
      const ctr = imp > 0 ? clicks / imp : 0;
      const cpc = clicks > 0 ? cost / clicks : 0;
      const cpm = imp > 0 ? cost / imp * 1000 : 0;
      const cvr = clicks > 0 ? conv / clicks : 0;
      const cpa = conv > 0 ? cost / conv : 0;
      const roas = cost > 0 ? rev / cost : 0;
      const out = [];
      out.push(head('CLICK-THROUGH REPORT'));
      out.push(kv('Benchmark channel', chan + ' at ' + pct(bench, 2) + ' CTR'));
      out.push('');
      out.push(sub('FUNNEL'));
      out.push(tab([
        ['Stage', 'Count', 'Rate'],
        ['Impressions', nf(imp, 0), '-'],
        ['Clicks', nf(clicks, 0), 'CTR ' + pct(ctr, 2)],
        ['Conversions', nf(conv, 0), 'CVR ' + pct(cvr, 2)],
        ['Click to conversion loss', nf(Math.max(0, clicks - conv), 0), pct(clicks > 0 ? (clicks - conv) / clicks : 0, 1) + ' drop-off']
      ], [-26, 12, 18]));
      out.push('');
      out.push(sub('EFFICIENCY'));
      out.push(kv('CTR', pct(ctr, 2) + '  ' + bar(ctr / Math.max(bench * 2, 0.001))));
      out.push(kv('vs ' + chan + ' benchmark', (ctr >= bench ? '+' : '') + pct(ctr - bench, 2) + '  (' + nf(safeDiv(ctr, bench, 0), 2) + 'x)'));
      out.push(kv('CPC', money(cpc)));
      out.push(kv('CPM', money(cpm)));
      out.push(kv('CVR', pct(cvr, 2)));
      out.push(kv('CPA', money(cpa)));
      out.push(kv('ROAS', nf(roas, 2) + 'x'));
      out.push(kv('Profit margin after spend', money(rev - cost) + ' (' + pct(cost > 0 ? (rev - cost) / cost : 0, 1) + ' on spend)'));
      out.push('');
      out.push(sub('WHAT TO FIX FIRST'));
      if (ctr < bench) {
        out.push('  CTR is the gap: rewrite the headline and first line of the creative.');
        out.push('  Doubling CTR to benchmark would give ' + nf(imp * bench, 0) + ' clicks at the same CPM.');
      } else {
        out.push('  CTR is above benchmark (' + nf(safeDiv(ctr, bench, 0), 1) + 'x) - the ad is fine, check the landing page.');
      }
      if (cvr < 0.02) out.push('  CVR under 2%: test the page headline, form length and offer clarity before more spend.');
      if (roas < 1) out.push('  ROAS under 1x: you are paying more than you earn. Cut the worst placements first.');
      else out.push('  Break-even CVR at this CPA is ' + pct(safeDiv(cpa, Math.max(1, safeDiv(rev, Math.max(1, conv), 0)), 0), 2) + ' - there is headroom.');
      out.push('');
      out.push('Benchmarks are 2024-25 aggregate industry figures; your own 90-day median is the number that matters.');
      return out.join('\n');
    }
  });

  /* ================================================================
     26. Dead Pixel Test
     ================================================================ */
  add({
    id: 'dead-pixel-test',
    name: 'Dead Pixel Test',
    group: 'General Tools',
    desc: 'Plan a full-screen colour sweep for dead pixels with panel specs and defect thresholds.',
    fields: [
      { k: 'w', l: 'Screen width (px)', t: 'number', v: '1920' },
      { k: 'h', l: 'Screen height (px)', t: 'number', v: '1080' },
      { k: 'diag', l: 'Diagonal (inches)', t: 'number', v: '24' },
      { k: 'panel', l: 'Panel type', t: 'select', v: 'IPS', opts: ['IPS', 'VA', 'TN', 'OLED', 'Mini-LED'], o: ['IPS', 'VA', 'TN', 'OLED', 'Mini-LED'] },
      { k: 'secs', l: 'Seconds per colour', t: 'number', v: '6' }
    ],
    run(v) {
      const W = clampN(v.w, 320, 16000, 1920);
      const H = clampN(v.h, 240, 16000, 1080);
      const D = clampN(v.diag, 4, 120, 24);
      const secs = clampN(v.secs, 2, 120, 6);
      const px = W * H;
      const ppi = Math.sqrt(W * W + H * H) / D;
      const colours = ['Black #000000', 'White #FFFFFF', 'Red #FF0000', 'Green #00FF00', 'Blue #0000FF', 'Grey 50% #808080', 'Grey 5% #0D0D0D'];
      const out = [head('DEAD PIXEL TEST PLAN')];
      out.push(kv('Resolution', nf(W, 0) + ' x ' + nf(H, 0) + ' (' + nf(px / 1e6, 2) + ' MP)'));
      out.push(kv('Aspect ratio', nf(W / H, 3) + ':1  (' + (Math.abs(W / H - 16 / 9) < 0.02 ? '16:9' : Math.abs(W / H - 16 / 10) < 0.02 ? '16:10' : Math.abs(W / H - 21 / 9) < 0.05 ? '21:9' : Math.abs(W / H - 4 / 3) < 0.02 ? '4:3' : 'custom') + ')'));
      out.push(kv('Pixel density', nf(ppi, 1) + ' PPI'));
      out.push(kv('Subpixels estimated', nf(px * 3 / 1e6, 1) + ' million (RGB stripe assumption)'));
      out.push(kv('Panel', v.panel || 'IPS'));
      out.push('');
      out.push(sub('SWEEP SEQUENCE'));
      out.push(tab([['#', 'Colour', 'Duration', 'What to look for']].concat(colours.map((c, i) => [
        String(i + 1), c.split(' ')[0], secs + ' s',
        i === 0 ? 'bright/stuck pixels, backlight bleed' : i === 1 ? 'dark pixels, dust, uniformity' : i < 5 ? 'missing subpixel of that colour' : 'banding, dirty screen effect'
      ])), [3, -8, 8, -34]));
      out.push(kv('Total sweep time', nf(colours.length * secs, 0) + ' s'));
      out.push('');
      out.push(sub('DEFINITIONS'));
      out.push('  Dead pixel: always black (no subpixel output).');
      out.push('  Stuck pixel: always one colour, usually red, green or blue.');
      out.push('  Hot pixel: always bright white.');
      out.push('  Dust or a compressed-air mark moves when you tilt the screen - a pixel never does.');
      out.push('');
      out.push(sub('WARRANTY THRESHOLD (ISO 9241-307 class II)'));
      const allowBright = Math.floor(px / 1e6 * 2);
      const allowDark = Math.floor(px / 1e6 * 2);
      out.push(kv('Bright (type I) allowed', allowBright + ' on this panel'));
      out.push(kv('Dark (type II) allowed', allowDark + ' on this panel'));
      out.push(kv('Practical policy', 'Most makers replace only above 3-5 defects, so document with photos on black and white before you call.'));
      out.push('');
      out.push(sub('GENERATE LOCAL TEST IMAGES'));
      out.push('  magick -size ' + nf(W, 0) + 'x' + nf(H, 0) + ' xc:black black.png');
      out.push('  magick -size ' + nf(W, 0) + 'x' + nf(H, 0) + ' xc:white white.png');
      out.push('  for c in red green blue gray; do magick -size ' + nf(W, 0) + 'x' + nf(H, 0) + ' xc:$c $c.png; done');
      out.push('  Then view each at 100% zoom, full screen (F11 in a browser), with the room lights dim.');
      out.push('');
      out.push('Cleaning first matters: most "dead pixels" are fingerprints. Turn the panel off, use a microfibre cloth and distilled water, never press hard.');
      return out.join('\n');
    }
  });

  /* ================================================================
     27. Dew Point Calculator
     ================================================================ */
  add({
    id: 'dew-point-calculator',
    name: '💧 Dew Point Calculator',
    group: 'General Tools',
    desc: 'Dew point, frost point, absolute humidity and condensation risk from temperature and humidity.',
    fields: [
      { k: 'temp', l: 'Air temperature', t: 'number', v: '30' },
      { k: 'unit', l: 'Temperature unit', t: 'select', v: 'C', opts: ['C', 'F'], o: ['C', 'F'] },
      { k: 'rh', l: 'Relative humidity (%)', t: 'number', v: '65' }
    ],
    run(v) {
      const unit = v.unit === 'F' ? 'F' : 'C';
      let tc = clampN(v.temp, -60, 60, 30);
      if (unit === 'F') tc = (tc - 32) * 5 / 9;
      const rh = clampN(v.rh, 1, 100, 65) / 100;
      const a = 17.62, b = 243.12;
      const gamma = Math.log(rh) + a * tc / (b + tc);
      const dp = b * gamma / (a - gamma);
      const aF = 22.46, bF = 272.62;
      const gF = Math.log(rh) + aF * tc / (bF + tc);
      const fp = bF * gF / (aF - gF);
      const svp = 6.112 * Math.exp(a * tc / (b + tc));
      const vp = svp * rh;
      const absHum = 216.7 * vp / (tc + 273.15);
      const toOut = (c) => (unit === 'F' ? c * 9 / 5 + 32 : c);
      const out = [];
      out.push(head('DEW POINT ANALYSIS'));
      out.push(kv('Air temperature', nf(toOut(tc), 1) + ' ' + unit));
      out.push(kv('Relative humidity', nf(rh * 100, 0) + '%'));
      out.push(kv('Dew point', nf(toOut(dp), 1) + ' ' + unit + (unit === 'F' ? '  (' + nf(dp, 1) + ' C)' : '')));
      out.push(kv('Frost point', dp < 0 ? nf(toOut(fp), 1) + ' ' + unit + '  (ice forms below this)' : 'n/a - air is above freezing'));
      out.push(kv('Dew point depression', nf(toOut(tc) - toOut(dp), 1) + ' ' + unit));
      out.push(kv('Vapour pressure', nf(vp, 2) + ' hPa'));
      out.push(kv('Saturation pressure', nf(svp, 2) + ' hPa'));
      out.push(kv('Absolute humidity', nf(absHum, 1) + ' g/m3'));
      out.push('');
      const spread = tc - dp;
      const risk = spread < 1 ? 'Condensation is already forming' : spread < 2.5 ? 'Very high - any cold surface fogs' : spread < 5 ? 'Moderate - cold glass or metal will fog' : spread < 8 ? 'Low' : 'Very low';
      out.push(sub('CONDENSATION RISK'));
      out.push(kv('Risk level', risk));
      out.push(kv('Surfaces that will fog', spread < 5 ? 'Windows, cold pipes, drinks, camera lenses, tiled floors' : 'Only chilled surfaces below ' + nf(toOut(dp), 1) + ' ' + unit));
      out.push(kv('Safe indoor target', nf(Math.min(toOut(tc), toOut(dp) + 3), 1) + ' ' + unit + ' air or raise ventilation'));
      out.push('');
      out.push(sub('COMFORT'));
      const hi = (() => {
        const tf = tc * 9 / 5 + 32;
        if (tf < 80) return tf;
        const R = rh * 100;
        let H = -42.379 + 2.04901523 * tf + 10.14333127 * R - 0.22475541 * tf * R - 0.00683783 * tf * tf - 0.05481717 * R * R + 0.00122874 * tf * tf * R + 0.00085282 * tf * R * R - 0.00000199 * tf * tf * R * R;
        return H;
      })();
      out.push(kv('Heat index', nf(hi, 1) + ' F (' + nf((hi - 32) * 5 / 9, 1) + ' C)'));
      out.push(kv('Comfort band', dp < 10 ? 'dry and comfortable' : dp < 16 ? 'comfortable' : dp < 20 ? 'sticky, most people notice' : 'oppressive - dehumidify'));
      out.push(kv('Mould risk above 80% RH', (rh > 0.8 ? 'present - ventilate now' : 'not yet, keep RH under 60% long term')));
      out.push('');
      out.push(sub('AT OTHER HUMIDITIES'));
      const rows = [['RH %', 'Dew point ' + unit, 'Spread ' + unit]];
      [30, 40, 50, 60, 70, 80, 90].forEach((r2) => {
        const rr = r2 / 100;
        const g2 = Math.log(rr) + a * tc / (b + tc);
        const d2 = b * g2 / (a - g2);
        rows.push([String(r2), nf(toOut(d2), 1), nf(toOut(tc) - toOut(d2), 1)]);
      });
      out.push(tab(rows, [6, 14, 12]));
      out.push('');
      out.push('Magnus-formula estimate, accurate to about 0.4 C in normal indoor ranges. Above 100% RH the formula is not defined.');
      return out.join('\n');
    }
  });

  /* ================================================================
     28. DPS Calculator
     ================================================================ */
  add({
    id: 'dps-calculator',
    name: '⚔️ DPS Calculator',
    group: 'General Tools',
    desc: 'Compute effective damage per second, crit-adjusted DPS and time to kill.',
    fields: [
      { k: 'dmg', l: 'Damage per hit', t: 'number', v: '240' },
      { k: 'aps', l: 'Attacks per second', t: 'number', v: '1.6' },
      { k: 'crit', l: 'Crit chance (%)', t: 'number', v: '25' },
      { k: 'critmult', l: 'Crit damage multiplier (x)', t: 'number', v: '2.0' },
      { k: 'armor', l: 'Enemy armour', t: 'number', v: '600' },
      { k: 'armorK', l: 'Armour constant K', t: 'number', v: '1000' },
      { k: 'hp', l: 'Enemy HP', t: 'number', v: '50000' }
    ],
    run(v) {
      const dmg = clampN(v.dmg, 0, 1e9, 240);
      const aps = clampN(v.aps, 0.01, 100, 1.6);
      const crit = clampN(v.crit, 0, 100, 25) / 100;
      const cm = clampN(v.critmult, 1, 100, 2);
      const armor = clampN(v.armor, 0, 1e7, 600);
      const K = clampN(v.armorK, 1, 1e7, 1000);
      const hp = clampN(v.hp, 1, 1e12, 50000);
      const base = dmg * aps;
      const critDps = base * (1 + crit * (cm - 1));
      const mit = armor / (armor + K);
      const eff = critDps * (1 - mit);
      const ttk = eff > 0 ? hp / eff : Infinity;
      const out = [];
      out.push(head('DAMAGE PER SECOND'));
      out.push(kv('Base DPS (no crits)', nf(base, 1)));
      out.push(kv('Crit-adjusted DPS', nf(critDps, 1)));
      out.push(kv('Crit multiplier gain', 'x' + nf(1 + crit * (cm - 1), 3)));
      out.push(kv('Armour mitigation', pct(mit, 2) + '  (armour ' + nf(armor, 0) + ' vs K ' + nf(K, 0) + ')'));
      out.push(kv('Effective DPS on target', nf(eff, 1)));
      out.push(kv('Time to kill ' + nf(hp, 0) + ' HP', Number.isFinite(ttk) ? nf(ttk, 1) + ' s' : 'never (zero damage)'));
      out.push(kv('Average hit', nf(dmg * (1 + crit * (cm - 1)), 1)));
      out.push(kv('Hits needed', Number.isFinite(ttk) ? nf(Math.ceil(hp / Math.max(0.001, dmg * (1 - mit))), 0) + ' non-crit-equivalent' : 'n/a'));
      out.push('');
      out.push(sub('WHERE THE NEXT POINT GOES'));
      const gains = [
        ['+10% damage per hit', (dmg * 1.1 * aps) * (1 + crit * (cm - 1)) * (1 - mit) - eff],
        ['+10% attack speed', (dmg * aps * 1.1) * (1 + crit * (cm - 1)) * (1 - mit) - eff],
        ['+10 percentage points crit', base * ((crit + 0.1) * (cm - 1) - crit * (cm - 1)) * (1 - mit)],
        ['+0.5 crit multiplier', base * crit * 0.5 * (1 - mit)],
        ['-100 enemy armour', critDps * (1 - Math.max(0, armor - 100) / (Math.max(0, armor - 100) + K)) - eff]
      ].sort((a, b) => b[1] - a[1]);
      gains.forEach((g, i) => out.push('  ' + (i + 1) + '. ' + kv(g[0], '+' + nf(Math.max(0, g[1]), 1) + ' DPS', 30)));
      out.push('');
      out.push(sub('DPS AT OTHER CRIT CHANCES'));
      const rows = [['Crit %', 'DPS', 'TTK s']];
      [0, 10, 25, 40, 55, 70, 100].forEach((c2) => {
        const d2 = base * (1 + c2 / 100 * (cm - 1)) * (1 - mit);
        rows.push([String(c2), nf(d2, 1), nf(hp / Math.max(0.001, d2), 1)]);
      });
      out.push(tab(rows, [7, 12, 10]));
      out.push('');
      out.push('Mitigation uses damage x K/(K+armour) in the common armour formula. If your game uses a different curve, set K so one known hit matches.');
      return out.join('\n');
    }
  });

  /* ================================================================
     29. Elo Rating Calculator
     ================================================================ */
  add({
    id: 'elo-rating-calculator',
    name: 'Elo Rating Calculator',
    group: 'General Tools',
    desc: 'Expected score, rating change and win probability for an Elo match-up.',
    fields: [
      { k: 'ra', l: 'Your rating', t: 'number', v: '1450' },
      { k: 'rb', l: 'Opponent rating', t: 'number', v: '1520' },
      { k: 'result', l: 'Result', t: 'select', v: 'Win', opts: ['Win', 'Draw', 'Loss'], o: ['Win', 'Draw', 'Loss'] },
      { k: 'k', l: 'K-factor', t: 'number', v: '32' },
      { k: 'games', l: 'Games played so far', t: 'number', v: '40' }
    ],
    run(v) {
      const ra = clampN(v.ra, 100, 4000, 1450);
      const rb = clampN(v.rb, 100, 4000, 1520);
      const k = clampN(v.k, 1, 200, 32);
      const games = clampN(v.games, 0, 100000, 40);
      const S = v.result === 'Win' ? 1 : v.result === 'Loss' ? 0 : 0.5;
      const E = 1 / (1 + Math.pow(10, (rb - ra) / 400));
      const delta = k * (S - E);
      const after = ra + delta;
      const out = [];
      out.push(head('ELO UPDATE'));
      out.push(kv('Rating gap', (rb - ra >= 0 ? '+' : '') + nf(rb - ra, 0) + ' to the opponent'));
      out.push(kv('Expected score', nf(E, 4) + '  (' + pct(E, 1) + ' chance of winning)'));
      out.push(kv('Result', (v.result || 'Win') + ' -> S = ' + nf(S, 1)));
      out.push(kv('K-factor', nf(k, 0)));
      out.push(kv('Rating change', (delta >= 0 ? '+' : '') + nf(delta, 1)));
      out.push(kv('New rating', nf(after, 1)));
      out.push(kv('Provisional?', games < 30 ? 'yes - most systems use K=40 for the first 30 games' : 'no - standard K applies'));
      out.push('');
      out.push(sub('SCORE TABLE'));
      const rows = [['Your win %', 'Expected', 'Win gain', 'Draw', 'Loss drop']];
      [0.1, 0.25, 0.5, 0.75, 0.9].forEach((p) => {
        const gap = 400 * Math.log10(p / (1 - p));
        const e2 = 1 / (1 + Math.pow(10, -gap / 400));
        rows.push([pct(p, 0), nf(e2, 3), '+' + nf(k * (1 - e2), 1), nf(k * (0.5 - e2), 1), nf(k * (0 - e2), 1)]);
      });
      out.push(tab(rows, [10, 9, 10, 8, 10]));
      out.push('');
      out.push(sub('RATING GAP MEANINGS'));
      [50, 100, 200, 400].forEach((g) => {
        const e2 = 1 / (1 + Math.pow(10, g / 400));
        out.push('  ' + kv('+' + g + ' stronger', pct(e2, 1) + ' for the lower player, ' + pct(1 - e2, 1) + ' for the higher', 18));
      });
      out.push('');
      out.push(sub('AFTER THIS RESULT'));
      out.push(kv('Gap closed to', nf(Math.abs(after - rb), 0) + ' points'));
      out.push(kv('Games to reach ' + nf(Math.round(after / 100) * 100 + 100, 0) + ' at 60% win rate', 'about ' + nf(Math.max(1, (Math.round(after / 100) * 100 + 100 - after) / Math.max(0.5, (0.6 - 0.5) * k)), 0) + ' games'));
      out.push(kv('K=16 (stable rating)', (k * (S - E) / 2 >= 0 ? '+' : '') + nf(k * (S - E) / 2, 1)));
      out.push(kv('K=40 (fast mover)', (k * (S - E) / 40 * 50 >= 0 ? '+' : '') + nf(k * (S - E) / 40 * 50, 1)));
      out.push('');
      out.push('Elo assumes a stable pool and a 400-point gap equals 10:1 odds. Blitz, online pools and smurfs all bend that assumption.');
      return out.join('\n');
    }
  });

  /* ================================================================
     30. Email Reply Time Calculator
     ================================================================ */
  add({
    id: 'email-reply-time-calculator',
    name: 'Email Reply Time Calculator',
    group: 'General Tools',
    desc: 'See what email replies really cost in hours per year and how templates claw it back.',
    fields: [
      { k: 'emails', l: 'Emails needing a reply per day', t: 'number', v: '35' },
      { k: 'mins', l: 'Average reply time (minutes)', t: 'number', v: '6' },
      { k: 'days', l: 'Workdays per year', t: 'number', v: '240' },
      { k: 'rate', l: 'Your hourly cost', t: 'number', v: '800' },
      { k: 'reopen', l: 'Times you reopen to re-read (per email)', t: 'number', v: '2' }
    ],
    run(v) {
      const emails = clampN(v.emails, 0, 2000, 35);
      const mins = clampN(v.mins, 0.5, 240, 6);
      const days = clampN(v.days, 1, 366, 240);
      const rate = clampN(v.rate, 0, 1e6, 800);
      const reopen = clampN(v.reopen, 0, 20, 2);
      const contextMin = 1.5;
      const perEmail = mins + contextMin * reopen;
      const dailyMin = emails * perEmail;
      const annualH = dailyMin * days / 60;
      const annualCost = annualH * rate;
      const out = [];
      out.push(head('EMAIL REPLY COST'));
      out.push(kv('Volume', nf(emails, 0) + ' replies/day x ' + nf(days, 0) + ' days'));
      out.push(kv('Time per reply', nf(perEmail, 1) + ' min (writing ' + nf(mins, 1) + ' + context ' + nf(contextMin * reopen, 1) + ')'));
      out.push(kv('Daily time', nf(dailyMin / 60, 2) + ' h'));
      out.push(kv('Annual time', nf(annualH, 0) + ' h  (' + nf(annualH / 8, 0) + ' working days)'));
      out.push(kv('Share of a 2,000 h year', pct(annualH / 2000, 1)));
      out.push(kv('Annual cost at your rate', money(annualCost)));
      out.push('');
      out.push(sub('BENCHMARKS'));
      out.push(tab([
        ['Industry', 'Median first reply', 'Your position'],
        ['Software / SaaS', '5 h', annualH > 300 ? 'slower overall' : 'in range'],
        ['Professional services', '12 h', 'depends on SLAs'],
        ['Retail support', '9 h', 'depends on season'],
        ['Internal teams', '4 h', 'check team norms']
      ], [-22, 18, 20]));
      out.push('');
      out.push(sub('THE CHEAP FIXES'));
      const fixes = [
        ['Template library (5 saved replies)', 0.35],
        ['Batch replies twice a day', 0.15],
        ['Inbox rule that tags "needs reply"', 0.1],
        ['One-line answers where possible', 0.2],
        ['Async standup instead of reply threads', 0.08]
      ];
      fixes.forEach((f) => {
        const saved = annualH * f[1];
        out.push('  ' + kv(f[0], nf(saved, 0) + ' h/yr, ' + money(saved * rate) + ' saved', 42));
      });
      out.push('');
      const totalSaved = fixes.reduce((a, f) => a + f[1], 0);
      out.push(kv('All five together', nf(annualH * totalSaved, 0) + ' h/yr = ' + nf(annualH * totalSaved / 8, 0) + ' days'));
      out.push(kv('New annual time', nf(annualH * (1 - totalSaved), 0) + ' h'));
      out.push(kv('Recovered value', money(annualCost * totalSaved)));
      out.push('');
      out.push('Reopening an email to remember the context is the hidden cost; a template that answers the whole question removes it.');
      return out.join('\n');
    }
  });

  /* ================================================================
     31. Facebook Ad Cost Calculator
     ================================================================ */
  add({
    id: 'facebook-ad-cost-calculator',
    name: 'Facebook Ad Cost Calculator',
    group: 'General Tools',
    desc: 'Project impressions, clicks, conversions and ROAS from a Facebook ads budget.',
    fields: [
      { k: 'budget', l: 'Daily budget', t: 'number', v: '2000' },
      { k: 'days', l: 'Campaign days', t: 'number', v: '30' },
      { k: 'cpm', l: 'CPM', t: 'number', v: '220' },
      { k: 'ctr', l: 'Expected CTR (%)', t: 'number', v: '1.6' },
      { k: 'cvr', l: 'Landing page conversion rate (%)', t: 'number', v: '3' },
      { k: 'aov', l: 'Average order value', t: 'number', v: '1800' }
    ],
    run(v) {
      const budget = clampN(v.budget, 1, 1e9, 2000);
      const days = clampN(v.days, 1, 365, 30);
      const cpm = clampN(v.cpm, 1, 1e6, 220);
      const ctr = clampN(v.ctr, 0.01, 100, 1.6) / 100;
      const cvr = clampN(v.cvr, 0.01, 100, 3) / 100;
      const aov = clampN(v.aov, 0, 1e9, 1800);
      const spend = budget * days;
      const imp = spend / cpm * 1000;
      const clicks = imp * ctr;
      const cpc = clicks > 0 ? spend / clicks : 0;
      const conv = clicks * cvr;
      const cpa = conv > 0 ? spend / conv : 0;
      const rev = conv * aov;
      const roas = spend > 0 ? rev / spend : 0;
      const freq = imp / Math.max(1, imp / 3.2);
      const out = [];
      out.push(head('FACEBOOK ADS FORECAST'));
      out.push(kv('Budget', money(budget) + '/day x ' + nf(days, 0) + ' days = ' + money(spend)));
      out.push(kv('CPM assumed', money(cpm)));
      out.push('');
      out.push(sub('FUNNEL PROJECTION'));
      out.push(tab([
        ['Metric', 'Per day', 'Total'],
        ['Impressions', nf(imp / days, 0), nf(imp, 0)],
        ['Clicks', nf(clicks / days, 0), nf(clicks, 0)],
        ['Conversions', nf(conv / days, 1), nf(conv, 0)],
        ['Revenue', money(rev / days), money(rev)]
      ], [-14, 14, 16]));
      out.push('');
      out.push(sub('UNIT ECONOMICS'));
      out.push(kv('CPC', money(cpc)));
      out.push(kv('CPA', money(cpa)));
      out.push(kv('ROAS', nf(roas, 2) + 'x'));
      out.push(kv('Break-even CPA at this AOV', money(aov)));
      out.push(kv('Break-even CVR', pct(safeDiv(cpc, aov, 0), 2)));
      out.push(kv('Estimated reach (3.2 impressions/person)', nf(imp / 3.2, 0) + ' people'));
      out.push(kv('Verdict', roas >= 2 ? 'profitable if margins hold' : roas >= 1 ? 'break-even - margins will decide' : 'losing money at these assumptions'));
      out.push('');
      out.push(sub('SENSITIVITY: CPA AT DIFFERENT CTR / CVR'));
      const cols = [0.8, 1.6, 2.4];
      const rows = [['CVR \\ CTR'].concat(cols.map((c) => nf(c, 1) + '%'))];
      [1, 2, 3, 5].forEach((cvrP) => {
        rows.push([cvrP + '%', ].concat(cols.map((c) => {
          const cl = imp * (c / 100);
          const cv = cl * (cvrP / 100);
          return cv > 0 ? money(spend / cv) : 'n/a';
        })));
      });
      out.push(tab(rows, [-12, 12, 12, 12]));
      out.push('');
      out.push(sub('TO HIT YOUR TARGET'));
      [1.5, 2, 3].forEach((target) => {
        const needCpa = safeDiv(aov, target, 0);
        out.push('  ROAS ' + target + 'x needs CPA <= ' + money(needCpa) + ' -> at ' + money(cpc) + ' CPC that is CVR >= ' + pct(safeDiv(cpc, needCpa, 0), 2));
      });
      out.push('');
      out.push('Projections assume stable CPM and no learning phase. Real delivery decays as frequency climbs past 3-4; refresh creative every 2-3 weeks.');
      return out.join('\n');
    }
  });

  /* ================================================================
     32. Falling Through Earth Calculator
     ================================================================ */
  add({
    id: 'falling-through-earth-calculator',
    name: 'Falling Through Earth Calculator',
    group: 'General Tools',
    desc: 'Model the 42-minute tunnel through Earth with gravity, speed and checkpoint numbers.',
    fields: [
      { k: 'diam', l: 'Planet diameter (km)', t: 'number', v: '12742' },
      { k: 'g', l: 'Surface gravity (m/s2)', t: 'number', v: '9.81' },
      { k: 'density', l: 'Density model', t: 'select', v: 'Uniform sphere', opts: ['Uniform sphere', 'Real Earth (PREM, approx)'], o: ['Uniform sphere', 'Real Earth (PREM, approx)'] }
    ],
    run(v) {
      const diamKm = clampN(v.diam, 100, 1000000, 12742);
      const g = clampN(v.g, 0.1, 100, 9.81);
      const uniform = v.density !== 'Real Earth (PREM, approx)';
      const R = diamKm * 1000 / 2;
      const halfTrip = Math.PI * Math.sqrt(R / g);
      const trip = 2 * halfTrip;
      const vmax = Math.sqrt(g * R);
      const factor = uniform ? 1 : 0.9;
      const tripReal = trip * factor;
      const out = [];
      out.push(head('TUNNEL THROUGH THE PLANET'));
      out.push(kv('Body diameter', nf(diamKm, 0) + ' km'));
      out.push(kv('Radius', nf(R / 1000, 0) + ' km'));
      out.push(kv('Surface gravity', nf(g, 2) + ' m/s2'));
      out.push(kv('Density model', v.density || 'Uniform sphere'));
      out.push('');
      out.push(sub('TRIP RESULTS'));
      out.push(kv('Time to the centre', nf(halfTrip / 60, 2) + ' min'));
      out.push(kv('Full round trip (there and back)', nf(tripReal / 60, 1) + ' min = ' + nf(tripReal / 60, 0) + ' min' + (uniform ? ' 12 s' : '')));
      out.push(kv('Peak speed at the centre', nf(vmax / 1000, 2) + ' km/s (' + nf(vmax, 0) + ' m/s)'));
      out.push(kv('As a share of light speed', nf(vmax / 299792458 * 100, 5) + '%'));
      out.push(kv('Period is independent of tunnel angle', 'any chord gives the same ' + nf(tripReal / 60, 0) + ' min'));
      out.push('');
      out.push(sub('CHECKPOINTS (uniform model)'));
      const rows = [['Time s', 'Depth km', 'Distance from centre km', 'Speed m/s', 'Gravity m/s2']];
      [0, 60, 120, 300, 600, 900, 1260].forEach((t) => {
        const x = R * Math.cos(Math.sqrt(g / R) * t);
        const vv = vmax * Math.sin(Math.sqrt(g / R) * t);
        rows.push([nf(t, 0), nf((R - Math.abs(x)) / 1000, 0), nf(Math.abs(x) / 1000, 0), nf(Math.abs(vv), 0), nf(g * Math.abs(x) / R, 2)]);
      });
      out.push(tab(rows, [7, 9, 12, 10, 11]));
      out.push('');
      out.push(sub('WHY IT WORKS'));
      out.push('  Inside a uniform sphere, gravity falls linearly with radius: g(r) = g x r / R.');
      out.push('  That is a harmonic oscillator with omega = sqrt(g/R), so the period is 2 pi sqrt(R/g).');
      out.push('  At the centre gravity is zero and speed is maximum - you would feel weightless there.');
      out.push('  Real Earth is denser at the core, which shortens the trip to about 38 minutes.');
      out.push('');
      out.push('Physics model only: air resistance, the Coriolis effect and the 6,000 C core are ignored. The tunnel would need to be evacuated and maglev-walled.');
      return out.join('\n');
    }
  });

  /* ================================================================
     33. Fertilizer Calculator (NPK)
     ================================================================ */
  add({
    id: 'fertilizer-calculator-npk',
    name: 'Fertilizer Calculator (NPK)',
    group: 'General Tools',
    desc: 'Convert a nitrogen target into bags of a given NPK blend and check P and K.',
    fields: [
      { k: 'area', l: 'Area to fertilise (sq ft)', t: 'number', v: '2000' },
      { k: 'n', l: 'Target nitrogen (lb N per 1000 sq ft)', t: 'number', v: '1' },
      { k: 'npk', l: 'Product analysis (N-P-K)', t: 'text', v: '10-10-10' },
      { k: 'bag', l: 'Bag weight (lb)', t: 'number', v: '50' },
      { k: 'price', l: 'Price per bag', t: 'number', v: '1400' }
    ],
    run(v) {
      const area = clampN(v.area, 1, 1e6, 2000);
      const targetN = clampN(v.n, 0.01, 20, 1);
      const parts = String(v.npk || '10-10-10').split(/[^0-9.]+/).filter(Boolean).map(Number);
      const N = parts[0] || 0, P = parts[1] || 0, K = parts[2] || 0;
      const bag = clampN(v.bag, 0.5, 2000, 50);
      const price = clampN(v.price, 0, 1e7, 1400);
      const out = [head('NPK FERTILIZER PLAN')];
      if (!(N > 0)) {
        out.push('The N number in the analysis must be above zero. Example: 10-10-10 or 27-0-0.');
        return out.join('\n');
      }
      const nNeeded = targetN * area / 1000;
      const productLb = nNeeded / (N / 100);
      const bags = Math.ceil(productLb / bag);
      const bought = bags * bag;
      const pApplied = bought * P / 100;
      const kApplied = bought * K / 100;
      const pRate = pApplied / (area / 1000);
      const kRate = kApplied / (area / 1000);
      out.push(kv('Analysis', N + '-' + P + '-' + K));
      out.push(kv('Area', nf(area, 0) + ' sq ft (' + nf(area / 43560, 3) + ' acre, ' + nf(area * 0.092903, 0) + ' m2)'));
      out.push(kv('Nitrogen target', nf(targetN, 2) + ' lb N / 1000 sq ft'));
      out.push(kv('Total N needed', nf(nNeeded, 2) + ' lb'));
      out.push(kv('Product needed', nf(productLb, 1) + ' lb (' + nf(productLb * 0.453592, 1) + ' kg)'));
      out.push(kv('Bags of ' + nf(bag, 0) + ' lb', nf(bags, 0) + ' bags = ' + nf(bought, 1) + ' lb'));
      out.push(kv('Cost', money(price > 1000 ? price : price, 'Rs ') + ' x ' + nf(bags, 0) + ' = Rs ' + nf(price * bags, 0)));
      out.push(kv('Left over', nf(bought - productLb, 1) + ' lb'));
      out.push('');
      out.push(sub('WHAT THE OTHER NUMBERS APPLY'));
      out.push(kv('P2O5 applied', nf(pApplied, 2) + ' lb (' + nf(pRate, 2) + ' lb / 1000 sq ft)'));
      out.push(kv('K2O applied', nf(kApplied, 2) + ' lb (' + nf(kRate, 2) + ' lb / 1000 sq ft)'));
      out.push(kv('Typical lawn P target', '0.5-1.0 lb / 1000 sq ft'));
      out.push(kv('Typical lawn K target', '0.5-1.5 lb / 1000 sq ft'));
      out.push(kv('Verdict', kRate > 2 || pRate > 2 ? 'over-applying P/K - switch to a higher-N blend' : 'balanced for a general feed'));
      out.push('');
      out.push(sub('SPREADER SETTINGS'));
      const per1000 = productLb / (area / 1000);
      out.push(kv('Product per 1000 sq ft', nf(per1000, 2) + ' lb'));
      out.push(kv('Drop spreader, 20 in width', 'walk ' + nf(1000 / (20 / 12), 0) + ' ft per 1000 sq ft pass, half rate each direction'));
      out.push(kv('Broadcast spreader', 'set ~' + nf(clamp(per1000 / 1.5, 2, 15), 1) + ' on most dials - calibrate with a 100 sq ft tray test'));
      out.push(kv('Water in', '10-15 mm after application, or apply before rain'));
      out.push('');
      out.push('Nitrogen rate rules of thumb: 1 lb N / 1000 sq ft per application for cool-season grass, 0.5 lb for warm-season, never more than 1 lb at once in heat.');
      return out.join('\n');
    }
  });

  /* ================================================================
     34. Freight Class Calculator
     ================================================================ */
  const NMFC = [[1, 400], [2, 300], [4, 250], [6, 175], [8, 150], [10, 125], [12, 110], [15, 100], [22.5, 92.5], [30, 85], [35, 70], [50, 65], [70, 60], [100, 55], [Infinity, 50]];
  add({
    id: 'freight-class-calculator',
    name: 'Freight Class Calculator',
    group: 'General Tools',
    desc: 'Get NMFC freight class from density, plus billable weight and handling notes.',
    fields: [
      { k: 'len', l: 'Length (inches)', t: 'number', v: '48' },
      { k: 'wid', l: 'Width (inches)', t: 'number', v: '40' },
      { k: 'hgt', l: 'Height (inches)', t: 'number', v: '36' },
      { k: 'qty', l: 'Pieces', t: 'number', v: '1' },
      { k: 'wt', l: 'Weight per piece (lb)', t: 'number', v: '320' }
    ],
    run(v) {
      const L = clampN(v.len, 0.5, 1000, 48);
      const W = clampN(v.wid, 0.5, 1000, 40);
      const H = clampN(v.hgt, 0.5, 1000, 36);
      const qty = clampN(v.qty, 1, 100000, 1);
      const wt = clampN(v.wt, 0.1, 100000, 320);
      const cuFt = L * W * H / 1728;
      const totalCu = cuFt * qty;
      const totalWt = wt * qty;
      const pcf = totalCu > 0 ? totalWt / totalCu : 0;
      const cls = NMFC.find((r) => pcf < r[0]) || NMFC[NMFC.length - 1];
      const out = [];
      out.push(head('FREIGHT CLASS'));
      out.push(kv('Piece dimensions', nf(L, 1) + ' x ' + nf(W, 1) + ' x ' + nf(H, 1) + ' in'));
      out.push(kv('Cube per piece', nf(cuFt, 2) + ' cu ft'));
      out.push(kv('Pieces', nf(qty, 0)));
      out.push(kv('Total cube', nf(totalCu, 2) + ' cu ft'));
      out.push(kv('Total weight', nf(totalWt, 1) + ' lb'));
      out.push(kv('Density', nf(pcf, 2) + ' lb per cu ft (pcf)'));
      out.push('');
      out.push(sub('RESULT'));
      out.push(kv('Freight class', nf(cls[1], 1) + '  (density band up to ' + (cls[0] === Infinity ? 'any' : nf(cls[0], 1) + ' pcf') + ')'));
      out.push(kv('Density method', 'class is based on density first; packaging, handling and liability can raise it'));
      out.push(kv('Billable weight', nf(Math.max(totalWt, totalCu * 6), 1) + ' lb (dimensional rule at 6 pcf)'));
      out.push(kv('Linear feet', nf(L / 12 * qty, 1) + ' ft'));
      out.push(kv('Stackable', H <= 48 ? 'yes - keep total stack under 96 in' : 'check with carrier'));
      out.push('');
      out.push(sub('FULL DENSITY TABLE'));
      out.push(tab([['Class', 'Density (pcf)']].concat(NMFC.map((r, i) => [
        nf(r[1], 1),
        i === 0 ? 'less than 1' : r[0] === Infinity ? '100 or more' : 'from ' + NMFC[i - 1][0] + ' to under ' + r[0]
      ])), [8, -34]));
      out.push('');
      out.push(sub('IF THE CLASS FEELS WRONG'));
      out.push('  Reduce the carton height - cube is what drives you into a worse class.');
      out.push('  Double-stack on a pallet only if the carrier allows it; the pallet itself does not count as freight height.');
      out.push('  Confirm the NMFC item number with your carrier: some commodities are classed by item, not density.');
      out.push('  Bright side: dropping from class 150 to 100 typically cuts LTL cost 25-35% on the same lane.');
      out.push('');
      out.push('Classes above are the standard density scale; exact class for LTL depends on the NMFC item and the carrier tariff.');
      return out.join('\n');
    }
  });

  /* ================================================================
     35. Frost Date Calculator
     ================================================================ */
  const CROPS = [
    ['Onion sets', -6, 90], ['Peas', -4, 60], ['Spinach', -4, 45], ['Lettuce', -3, 45],
    ['Carrot', -2, 70], ['Radish', -2, 25], ['Beet', -2, 60], ['Potato', 0, 90],
    ['Broccoli', 0, 70], ['Tomato (transplant)', 2, 80], ['Pepper (transplant)', 3, 90],
    ['Chilli (transplant)', 3, 95], ['Cucumber', 2, 60], ['Bean (bush)', 2, 55],
    ['Squash', 2, 85], ['Corn', 2, 80], ['Okra', 4, 65]
  ];
  add({
    id: 'frost-date-calculator',
    name: 'Frost Date Calculator',
    group: 'General Tools',
    desc: 'Turn first and last frost dates into a growing-season length and crop planting calendar.',
    fields: [
      { k: 'last', l: 'Average last spring frost (YYYY-MM-DD)', t: 'text', v: '2027-02-15' },
      { k: 'first', l: 'Average first autumn frost (YYYY-MM-DD)', t: 'text', v: '2027-11-20' }
    ],
    run(v) {
      const last = parseDay(v.last) || mkDate(2027, 2, 15);
      const first = parseDay(v.first) || mkDate(2027, 11, 20);
      let first2 = first;
      if (first2 < last) first2 = mkDate(first.getUTCFullYear() + 1, first.getUTCMonth() + 1, first.getUTCDate());
      const season = Math.round((first2.getTime() - last.getTime()) / 86400000);
      const out = [head('FROST CALENDAR')];
      out.push(kv('Last spring frost', dstr(last)));
      out.push(kv('First autumn frost', dstr(first2)));
      out.push(kv('Growing season', nf(season, 0) + ' days (' + nf(season / 30.44, 1) + ' months)'));
      out.push(kv('Zone hint', season < 120 ? 'short season - favour 60-70 day varieties' : season < 180 ? 'moderate season' : 'long season - succession plant'));
      out.push('');
      out.push(sub('SPRING PLANTING DATES'));
      const rows = [['Crop', 'Set out / sow', 'Weeks from last frost']];
      CROPS.slice().sort((a, b) => a[1] - b[1]).forEach((c) => {
        const d = addDays(last, Math.round(c[1] * 7));
        rows.push([c[0], iso(d), (c[1] >= 0 ? '+' : '') + c[1] + ' w']);
      });
      out.push(tab(rows, [-22, 14, 16]));
      out.push('');
      out.push(sub('AUTUMN GARDEN'));
      out.push(kv('Sow autumn crops before', dstr(addDays(first2, -Math.round(season / 3)))));
      out.push(kv('Last succession sowing', dstr(addDays(first2, -45))));
      out.push(kv('Cover tender crops after', dstr(addDays(first2, 0))));
      out.push(kv('Hardy crops survive to', dstr(addDays(first2, 21)) + ' (kale, spinach, carrots)'));
      out.push('');
      out.push(sub('CROP DAYS NEEDED VS SEASON'));
      CROPS.slice(0, 8).forEach((c) => {
        const fit = c[2] <= season;
        out.push('  ' + kv(c[0], c[2] + ' days - ' + (fit ? 'fits' : 'too long, use a shorter variety'), 24));
      });
      out.push('');
      out.push('Use your local 10-year frost median rather than a single date; the table is offset from the date you entered, so re-run after a late frost.');
      return out.join('\n');
    }
  });

  /* ================================================================
     36. Futoshiki Generator
     ================================================================ */
  add({
    id: 'futoshiki-generator',
    name: 'Futoshiki Generator',
    group: 'General Tools',
    desc: 'Generate a Futoshiki Latin-square puzzle with clue cells and inequality signs.',
    fields: [
      { k: 'size', l: 'Grid size', t: 'number', v: '5' },
      { k: 'seed', l: 'Seed (any text)', t: 'text', v: 'splitcraft' },
      { k: 'fill', l: 'Clues shown (%)', t: 'number', v: '40' }
    ],
    run(v) {
      const n = Math.round(clampN(v.size, 4, 7, 5));
      const fillPct = clampN(v.fill, 15, 80, 40);
      const r = rngOf(String(v.seed || 'splitcraft') + n);
      const base = [];
      for (let i = 0; i < n; i++) {
        const row = [];
        for (let j = 0; j < n; j++) row.push((i + j) % n + 1);
        base.push(row);
      }
      const rowsPerm = shuffle(base.map((x) => x), r);
      const colPerm = shuffle([0, 1, 2, 3, 4, 5, 6].slice(0, n), r);
      const digits = shuffle([1, 2, 3, 4, 5, 6, 7].slice(0, n), r);
      const sol = rowsPerm.map((row) => colPerm.map((c) => digits[(row[c] - 1) % n]));
      const clue = sol.map((row) => row.slice());
      const keep = Math.max(n, Math.round(n * n * fillPct / 100));
      const cellsAll = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cellsAll.push([i, j]);
      const shuffled = shuffle(cellsAll, r);
      let shown = 0;
      for (let k = 0; k < shuffled.length; k++) {
        if (shown >= keep) { clue[shuffled[k][0]][shuffled[k][1]] = 0; }
        else shown++;
      }
      /* inequalities: keep a subset of adjacent comparisons */
      const hIneq = {}, vIneq = {};
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n - 1; j++) {
          if (r() < 0.55) hIneq[i + ',' + j] = sol[i][j] < sol[i][j + 1] ? '<' : '>';
        }
      }
      for (let i = 0; i < n - 1; i++) {
        for (let j = 0; j < n; j++) {
          if (r() < 0.35) vIneq[i + ',' + j] = sol[i][j] < sol[i + 1][j] ? '^' : 'v';
        }
      }
      const out = [head('FUTOSHIKI ' + n + 'x' + n)];
      out.push(kv('Seed', String(v.seed || 'splitcraft')));
      out.push(kv('Clues shown', shown + ' of ' + (n * n) + ' (' + pct(shown / (n * n), 0) + ')'));
      out.push(kv('Row inequalities', Object.keys(hIneq).length + ' of ' + (n * (n - 1))));
      out.push(kv('Column inequalities', Object.keys(vIneq).length + ' of ' + ((n - 1) * n)));
      out.push(kv('Rule', 'each row and column uses 1-' + n + ' once, and every < or > must hold'));
      out.push('');
      out.push(sub('PUZZLE'));
      for (let i = 0; i < n; i++) {
        let line = '  ';
        for (let j = 0; j < n; j++) {
          line += (clue[i][j] ? String(clue[i][j]) : '.') + (j < n - 1 ? ' ' + (hIneq[i + ',' + j] || '|') + ' ' : '');
        }
        out.push(line);
        if (i < n - 1) {
          let line2 = '  ';
          for (let j = 0; j < n; j++) {
            line2 += (vIneq[i + ',' + j] || '.') + '   ';
          }
          out.push(line2.replace(/\s+$/, ''));
        }
      }
      out.push('');
      out.push(sub('SOLUTION'));
      sol.forEach((row) => out.push('  ' + row.join(' ')));
      out.push('');
      out.push('Signs: < > are row comparisons, ^ means the cell above is smaller than the one below, v means larger. Uniqueness is not machine-verified - if two solutions appear, add a clue.');
      return out.join('\n');
    }
  });

  /* ================================================================
     37. Gacha Pity Calculator
     ================================================================ */
  add({
    id: 'gacha-pity-calculator',
    name: '🎰 Gacha Pity Calculator',
    group: 'General Tools',
    desc: 'Probability, expected pulls and cost of a gacha drop with soft and hard pity.',
    fields: [
      { k: 'rate', l: 'Base rate (%)', t: 'number', v: '0.6' },
      { k: 'soft', l: 'Soft pity starts at pull #', t: 'number', v: '74' },
      { k: 'inc', l: 'Rate increase per pull after soft pity (%)', t: 'number', v: '6' },
      { k: 'hard', l: 'Hard pity at pull #', t: 'number', v: '90' },
      { k: 'cur', l: 'Current pity counter', t: 'number', v: '0' },
      { k: 'pulls', l: 'Pulls you plan to do', t: 'number', v: '80' },
      { k: 'cost', l: 'Cost per pull', t: 'number', v: '160' }
    ],
    run(v) {
      const rate = clampN(v.rate, 0.01, 100, 0.6) / 100;
      const soft = Math.round(clampN(v.soft, 1, 500, 74));
      const inc = clampN(v.inc, 0, 100, 6) / 100;
      const hard = Math.round(clampN(v.hard, soft + 1, 1000, 90));
      const cur = clampN(v.cur, 0, hard, 0);
      const pulls = Math.round(clampN(v.pulls, 0, 5000, 80));
      const cost = clampN(v.cost, 0, 1e6, 160);
      const rateAt = (pity) => {
        const p = pity + 1;
        if (p >= hard) return 1;
        if (p <= soft) return rate;
        return Math.min(1, rate + (p - soft) * inc);
      };
      let P = 1;
      let expPulls = 0;
      let cum = 0;
      const marks = [80, 90, 95, 99];
      const hit = {};
      let half = null, ninety = null, nintyNine = null;
      for (let i = 1; i <= hard * 3; i++) {
        const pity = Math.min(hard - 1, cur + i - 1);
        const p = rateAt(pity);
        expPulls += i * P * p;
        P *= (1 - p);
        if (half === null && 1 - P >= 0.5) half = i;
        if (ninety === null && 1 - P >= 0.9) ninety = i;
        if (nintyNine === null && 1 - P >= 0.99) nintyNine = i;
        marks.forEach((m) => { if (!hit[m] && 1 - P >= m / 100) hit[m] = i; });
        if (P < 1e-9) break;
      }
      const shots = Math.min(hard - cur, pulls);
      let fail = 1;
      for (let i = 1; i <= pulls; i++) {
        const pity = cur + i - 1;
        fail *= (1 - rateAt(pity));
      }
      const chance = 1 - fail;
      const out = [];
      out.push(head('GACHA PITY MATH'));
      out.push(kv('Base rate', nf(rate * 100, 2) + '%  (1 in ' + nf(1 / rate, 0) + ')'));
      out.push(kv('Soft pity', 'from pull #' + soft + ', +' + nf(inc * 100, 1) + '% per pull'));
      out.push(kv('Hard pity', 'pull #' + hard + ' guarantees the drop'));
      out.push(kv('Current pity', nf(cur, 0) + ' (next pull is #' + nf(cur + 1, 0) + ')'));
      out.push('');
      out.push(sub('YOUR PLAN: ' + nf(pulls, 0) + ' PULLS'));
      out.push(kv('Chance of at least one', pct(chance, 2) + '  ' + bar(chance)));
      out.push(kv('Chance of nothing', pct(fail, 2)));
      out.push(kv('Cost', money(cost * pulls, 'Rs ')));
      out.push(kv('Guaranteed at pull', nf(Math.max(0, hard - cur), 0) + ' from now'));
      out.push(kv('Cost to guarantee', money(cost * Math.max(0, hard - cur), 'Rs ')));
      out.push('');
      out.push(sub('PROBABILITY LADDER'));
      const rows = [['Pulls', 'Chance', 'Cost']];
      [10, 20, 40, 60, 80, Math.max(1, hard - cur)].forEach((p2) => {
        const uniq = rows.filter((r2) => r2[0] === String(p2)).length === 0;
        if (!uniq) return;
        let f2 = 1;
        for (let i = 1; i <= p2; i++) f2 *= (1 - rateAt(cur + i - 1));
        rows.push([String(p2), pct(1 - f2, 2), money(cost * p2, 'Rs ')]);
      });
      out.push(tab(rows, [7, 10, 14]));
      out.push('');
      out.push(sub('HOW MANY PULLS FOR A GIVEN CHANCE'));
      out.push(kv('50% chance by pull', nf(half, 0) + '  (' + money(cost * (half || 0), 'Rs ') + ')'));
      out.push(kv('90% chance by pull', nf(ninety, 0) + '  (' + money(cost * (ninety || 0), 'Rs ') + ')'));
      out.push(kv('99% chance by pull', nf(nintyNine, 0) + '  (' + money(cost * (nintyNine || 0), 'Rs ') + ')'));
      out.push(kv('Expected pulls', nf(expPulls, 1)));
      out.push(kv('Expected cost', money(expPulls * cost, 'Rs ')));
      out.push('');
      out.push('Model assumes independent pulls with pity resetting on a hit. If the game also has a 50/50 banner, halve the effective chance: expected cost roughly doubles. Never treat expected cost as a budget.');
      return out.join('\n');
    }
  });

  /* ================================================================
     38. Game Sensitivity Converter
     ================================================================ */
  const YAW = {
    'CS2 / CS:GO': 0.022, 'Valorant': 0.07, 'Apex Legends': 0.022, 'Overwatch 2': 0.0066,
    'Rainbow Six Siege': 0.00573, 'Fortnite': 0.0055, 'Call of Duty': 0.0066, 'PUBG': 0.0025
  };
  add({
    id: 'game-sensitivity-converter',
    name: '🎮 Game Sensitivity Converter',
    group: 'General Tools',
    desc: 'Convert mouse sensitivity between shooters using cm/360 as the common unit.',
    fields: [
      { k: 'from', l: 'From game', t: 'select', v: 'CS2 / CS:GO', opts: Object.keys(YAW), o: Object.keys(YAW) },
      { k: 'to', l: 'To game', t: 'select', v: 'Valorant', opts: Object.keys(YAW), o: Object.keys(YAW) },
      { k: 'sens', l: 'Sensitivity', t: 'number', v: '1.6' },
      { k: 'dpi', l: 'Mouse DPI', t: 'number', v: '800' }
    ],
    run(v) {
      const g1 = YAW[v.from] ? v.from : 'CS2 / CS:GO';
      const g2 = YAW[v.to] ? v.to : 'Valorant';
      const sens = clampN(v.sens, 0.01, 100, 1.6);
      const dpi = clampN(v.dpi, 50, 32000, 800);
      const y1 = YAW[g1], y2 = YAW[g2];
      const degPerCount = sens * y1;
      const countsPer360 = 360 / degPerCount;
      const cm360 = countsPer360 / dpi * 2.54;
      const edpi = sens * dpi;
      const newSens = 360 * 2.54 / (cm360 * y2 * dpi);
      const out = [];
      out.push(head('SENSITIVITY CONVERSION'));
      out.push(kv('From', g1 + '  (yaw ' + y1 + ' deg/count)'));
      out.push(kv('To', g2 + '  (yaw ' + y2 + ' deg/count)'));
      out.push(kv('Sensitivity', nf(sens, 3)));
      out.push(kv('DPI', nf(dpi, 0)));
      out.push('');
      out.push(sub('YOUR CURRENT AIM'));
      out.push(kv('eDPI', nf(edpi, 0)));
      out.push(kv('Degrees per count', nf(degPerCount, 4)));
      out.push(kv('Counts per 360', nf(countsPer360, 0) + ' (about ' + nf(countsPer360 / dpi, 1) + ' inches)'));
      out.push(kv('cm / 360', nf(cm360, 2) + ' cm'));
      out.push(kv('Mouse pad needed', nf(Math.ceil(cm360 * 1.15), 0) + ' cm wide for one swipe plus margin'));
      out.push('');
      out.push(sub('EQUIVALENT IN ' + g2.toUpperCase()));
      out.push(kv('Sensitivity', nf(newSens, 3)));
      out.push(kv('eDPI there', nf(newSens * dpi, 0)));
      out.push(kv('Rounding check', 'cm/360 becomes ' + nf(360 * 2.54 / (newSens * y2 * dpi), 2) + ' cm'));
      out.push('');
      out.push(sub('TABLE AT THIS CM/360'));
      const rows = [['Game', 'Yaw', 'Sens', 'eDPI']];
      Object.keys(YAW).forEach((g) => {
        rows.push([g, nf(YAW[g], 5), nf(360 * 2.54 / (cm360 * YAW[g] * dpi), 3), nf(360 * 2.54 / (cm360 * YAW[g] * dpi) * dpi, 0)]);
      });
      out.push(tab(rows, [-20, 8, 9, 8]));
      out.push('');
      out.push(sub('COMMON AIM BENCHMARKS'));
      out.push('  ' + kv('Low sens (tracking)', nf(cm360 > 0 ? cm360 : 0, 1) + ' cm/360 - ' + (cm360 > 40 ? 'you are here' : 'typical 40-60 cm'), 22));
      out.push('  ' + kv('Mid sens (all-round)', '25-40 cm/360', 22));
      out.push('  ' + kv('High sens (small pad)', '10-25 cm/360', 22));
      out.push('');
      out.push('Yaw constants differ by game patch and by scope multiplier. Convert hipfire to hipfire only, then apply the scope multiplier separately.');
      return out.join('\n');
    }
  });

  /* ================================================================
     39. Gantt Chart Maker
     ================================================================ */
  add({
    id: 'gantt-chart-maker',
    name: 'Gantt Chart Maker',
    group: 'General Tools',
    desc: 'Turn a task list with durations into a dated ASCII Gantt chart with slack.',
    fields: [
      { k: 'tasks', l: 'Tasks (name, days, depends on names)', t: 'textarea', v: 'Brief,3\nDesign,5,Brief\nBuild,8,Design\nContent,4,Design\nTest,3,Build\nLaunch,1,Test+Content' },
      { k: 'start', l: 'Project start date', t: 'text', v: '2027-01-04' },
      { k: 'scale', l: 'Chart scale (days per column)', t: 'number', v: '2' }
    ],
    run(v) {
      const start = parseDay(v.start) || mkDate(2027, 1, 4);
      const scale = Math.round(clampN(v.scale, 0.5, 14, 2));
      const lines = linesList(v.tasks).map((l) => l.trim()).filter(Boolean);
      const out = [head('GANTT SCHEDULE')];
      if (!lines.length) {
        out.push('Add tasks as: name, days, dependencies');
        return out.join('\n');
      }
      const tasks = [];
      lines.slice(0, 40).forEach((line, idx) => {
        const parts = line.split(/[,;|]/).map((p) => p.trim());
        const name = parts[0] || 'Task ' + (idx + 1);
        const dur = Math.max(0.5, parseFloat(parts[1]) || 1);
        const deps = (parts[2] || '').split(/[+\s]+/).filter(Boolean);
        tasks.push({ name: name.slice(0, 22), dur, deps, i: idx });
      });
      const byName = {};
      tasks.forEach((t) => { byName[t.name.toLowerCase()] = t; });
      tasks.forEach((t) => {
        t.start = 0;
        t.deps.forEach((d) => {
          const dep = byName[d.toLowerCase()];
          if (dep && dep !== t) t.start = Math.max(t.start, (dep.start || 0) + dep.dur);
        });
      });
      /* second pass for forward references */
      for (let pass = 0; pass < 3; pass++) {
        tasks.forEach((t) => {
          t.deps.forEach((d) => {
            const dep = byName[d.toLowerCase()];
            if (dep && dep !== t) t.start = Math.max(t.start, (dep.start || 0) + dep.dur);
          });
        });
      }
      const total = tasks.reduce((a, t) => Math.max(a, t.start + t.dur), 0);
      const end = addDays(start, Math.ceil(total));
      out.push(kv('Start', dstr(start)));
      out.push(kv('Finish', dstr(end)));
      out.push(kv('Duration', nf(total, 1) + ' working days (' + nf(total / 5, 1) + ' weeks)'));
      out.push(kv('Tasks', tasks.length + ', ' + tasks.filter((t) => t.deps.length).length + ' with dependencies'));
      out.push('');
      const cols = Math.max(10, Math.ceil(total / scale) + 1);
      out.push(sub('CHART (' + scale + ' day per column)'));
      const head2 = '  ' + 'Task'.padEnd(24) + '|' + 'D'.padStart(3) + '|';
      out.push(head2);
      tasks.forEach((t) => {
        const s = Math.round(t.start / scale);
        const w = Math.max(1, Math.round(t.dur / scale));
        let line = '  ' + t.name.padEnd(24) + '|' + String(Math.round(t.dur)).padStart(3) + '|';
        let barLine = '';
        for (let c = 0; c < cols; c++) {
          barLine += (c >= s && c < s + w) ? '#' : (c === s ? '[' : '.');
        }
        out.push(line + barLine);
      });
      out.push('  ' + ''.padEnd(28) + '+' + '-'.repeat(cols));
      out.push('  ' + ''.padEnd(28) + ' day marks: ' + [0, 5, 10, 15, 20, 25, 30].filter((d2) => d2 <= total).map((d2) => 'd' + d2).join('  '));
      out.push('');
      out.push(sub('DATES'));
      const rows = [['Task', 'Start', 'Finish', 'Days', 'Depends on']];
      tasks.forEach((t) => {
        rows.push([t.name, iso(addDays(start, Math.round(t.start))), iso(addDays(start, Math.round(t.start + t.dur))), nf(t.dur, 1), t.deps.join('+') || '-']);
      });
      out.push(tab(rows, [-22, 12, 12, 6, -16]));
      out.push('');
      const crit = tasks.slice().sort((a, b) => (b.start + b.dur) - (a.start + a.dur))[0];
      out.push(sub('CRITICAL PATH HINT'));
      out.push('  Longest chain ends with: ' + (crit ? crit.name : 'n/a') + ' at ' + nf(crit ? crit.start + crit.dur : 0, 0) + ' days');
      out.push('  Slip on that chain slips the launch one-for-one.');
      const slack = tasks.map((t) => {
        let earliest = Infinity;
        tasks.forEach((o) => { if (o.deps.map((d) => d.toLowerCase()).indexOf(t.name.toLowerCase()) >= 0) earliest = Math.min(earliest, o.start); });
        return { name: t.name, slack: Number.isFinite(earliest) ? Math.max(0, earliest - (t.start + t.dur)) : Math.max(0, total - (t.start + t.dur)) };
      }).sort((a, b) => b.slack - a.slack);
      slack.slice(0, 3).forEach((s) => out.push('  ' + kv(s.name, nf(s.slack, 1) + ' days of float', 24)));
      out.push('');
      out.push('Working days here are calendar days; subtract weekends and holidays if you are committing to a client date.');
      return out.join('\n');
    }
  });

  /* ================================================================
     40. Hair Dye Mixing Calculator
     ================================================================ */
  add({
    id: 'hair-dye-mixing-calculator',
    name: 'Hair Dye Mixing Calculator',
    group: 'General Tools',
    desc: 'Work out dye grams, developer volume, mixing ratio and processing time.',
    fields: [
      { k: 'length', l: 'Hair length', t: 'select', v: 'Shoulder length', opts: ['Buzz / pixie', 'Chin length', 'Shoulder length', 'Mid-back', 'Waist length'], o: ['Buzz / pixie', 'Chin length', 'Shoulder length', 'Mid-back', 'Waist length'] },
      { k: 'density', l: 'Hair density', t: 'select', v: 'Medium', opts: ['Fine / thin', 'Medium', 'Thick'], o: ['Fine / thin', 'Medium', 'Thick'] },
      { k: 'ratio', l: 'Mix ratio (dye : developer)', t: 'select', v: '1:1', opts: ['1:1', '1:1.5', '1:2'], o: ['1:1', '1:1.5', '1:2'] },
      { k: 'dev', l: 'Developer strength (vol)', t: 'select', v: '20 vol (6%)', opts: ['10 vol (3%)', '20 vol (6%)', '30 vol (9%)', '40 vol (12%)'], o: ['10 vol (3%)', '20 vol (6%)', '30 vol (9%)', '40 vol (12%)'] }
    ],
    run(v) {
      const LEN = { 'Buzz / pixie': 30, 'Chin length': 45, 'Shoulder length': 60, 'Mid-back': 85, 'Waist length': 110 };
      const DEN = { 'Fine / thin': 0.85, 'Medium': 1, 'Thick': 1.25 };
      const base = LEN[v.length] || 60;
      const den = DEN[v.density] || 1;
      const ratio = clampN(String(v.ratio || '1:1').split(':')[1], 1, 2, 1);
      const devVol = clampN(String(v.dev || '20').split(' ')[0], 10, 40, 20);
      const dyeG = base * den;
      const devMl = dyeG * ratio;
      const total = dyeG + devMl;
      const time = devVol <= 10 ? 20 : devVol <= 20 ? 30 : devVol <= 30 ? 40 : 45;
      const boxes = Math.ceil(total / 100);
      const out = [];
      out.push(head('HAIR DYE MIX'));
      out.push(kv('Length', (v.length || 'Shoulder length') + ' - ' + base + ' g base'));
      out.push(kv('Density', (v.density || 'Medium') + ' - x' + nf(den, 2)));
      out.push(kv('Ratio', '1 : ' + nf(ratio, 1) + ' (dye : developer)'));
      out.push(kv('Developer', (v.dev || '20 vol (6%)')));
      out.push('');
      out.push(sub('MIX'));
      out.push(kv('Colour / dye', nf(dyeG, 0) + ' g'));
      out.push(kv('Developer', nf(devMl, 0) + ' ml'));
      out.push(kv('Total mixture', nf(total, 0) + ' g'));
      out.push(kv('Processing time', time + ' min (then check every 5 min)'));
      out.push(kv('Retail boxes (100 g)', nf(boxes, 0) + ' box(es)'));
      out.push(kv('Extra for roots-only', nf(dyeG * 0.4, 0) + ' g dye + ' + nf(dyeG * 0.4 * ratio, 0) + ' ml developer'));
      out.push('');
      out.push(sub('WHAT EACH DEVELOPER DOES'));
      out.push(tab([
        ['Developer', 'Lift', 'Use for'],
        ['10 vol 3%', 'none', 'deposit only, tone, refresh ends'],
        ['20 vol 6%', '1 level', 'grey coverage, same-depth colour'],
        ['30 vol 9%', '2 levels', 'lifting 2 shades, resistant grey'],
        ['40 vol 12%', '3 levels', 'rarely - high damage risk']
      ], [-12, 8, -34]));
      out.push('');
      out.push(sub('PROCESS'));
      out.push('  Mix in a non-metal bowl, add developer to dye, stir to a smooth cream, use within 30 min.');
      out.push('  Section into four, apply mid-lengths to ends first if the ends are porous, roots last.');
      out.push('  Keep 1 cm off the scalp for the first 10 min if you are lifting, then work into the roots.');
      out.push('  Rinse with cool water until it runs clear, then use a bonding treatment - do not shampoo for 48 h.');
      out.push('');
      out.push('Never mix developer above 20 vol with bleach on the scalp, and patch test 48 h before any colour.');
      return out.join('\n');
    }
  });

  /* ================================================================
     41. Heat Index Calculator
     ================================================================ */
  add({
    id: 'heat-index-calculator',
    name: '🌡️ Heat Index Calculator',
    group: 'General Tools',
    desc: 'Heat index, wet-bulb and work-rest guidance from temperature and humidity.',
    fields: [
      { k: 'temp', l: 'Air temperature', t: 'number', v: '36' },
      { k: 'unit', l: 'Unit', t: 'select', v: 'C', opts: ['C', 'F'], o: ['C', 'F'] },
      { k: 'rh', l: 'Relative humidity (%)', t: 'number', v: '60' }
    ],
    run(v) {
      const unit = v.unit === 'F' ? 'F' : 'C';
      let tc = clampN(v.temp, -20, 60, 36);
      if (unit === 'F') tc = (tc - 32) * 5 / 9;
      const R = clampN(v.rh, 1, 100, 60);
      const tf = tc * 9 / 5 + 32;
      let hiF = tf;
      if (tf >= 80) {
        hiF = -42.379 + 2.04901523 * tf + 10.14333127 * R - 0.22475541 * tf * R - 0.00683783 * tf * tf
          - 0.05481717 * R * R + 0.00122874 * tf * tf * R + 0.00085282 * tf * R * R - 0.00000199 * tf * tf * R * R;
        if (R < 13 && tf >= 80 && tf <= 112) hiF -= ((13 - R) / 4) * Math.sqrt((17 - Math.abs(tf - 95)) / 17);
        if (R > 85 && tf >= 80 && tf <= 87) hiF += ((R - 85) / 10) * ((87 - tf) / 5);
      }
      const hiC = (hiF - 32) * 5 / 9;
      const tw = tc * Math.atan(0.151977 * Math.sqrt(R + 8.313659)) + Math.atan(tc + R) - Math.atan(R - 1.676331)
        + 0.00391838 * Math.pow(R, 1.5) * Math.atan(0.023101 * R) - 4.686035;
      const cat = hiF >= 130 ? 'Extreme danger' : hiF >= 105 ? 'Danger' : hiF >= 90 ? 'Extreme caution' : hiF >= 80 ? 'Caution' : 'Comfortable';
      const out = [];
      out.push(head('HEAT STRESS'));
      out.push(kv('Air temperature', nf(tc, 1) + ' C (' + nf(tf, 1) + ' F)'));
      out.push(kv('Relative humidity', nf(R, 0) + '%'));
      out.push('');
      out.push(sub('INDEX VALUES'));
      out.push(kv('Heat index', nf(hiC, 1) + ' C (' + nf(hiF, 1) + ' F)'));
      out.push(kv('Feels like increase', '+' + nf(hiC - tc, 1) + ' C over the thermometer'));
      out.push(kv('Wet-bulb temperature', nf(tw, 1) + ' C'));
      out.push(kv('Category', cat));
      out.push(kv('Risk meter', bar(clamp((hiF - 70) / 60, 0, 1))));
      out.push('');
      out.push(sub('WHAT IT MEANS'));
      const advice = hiF >= 130 ? ['Heatstroke is likely with sustained exposure.', 'No outdoor work. Move to cooled space.']
        : hiF >= 105 ? ['Heat cramps and heat exhaustion likely; heatstroke possible.', 'Cancel strenuous outdoor work; hydrate 250 ml every 15 min.']
          : hiF >= 90 ? ['Heat cramps and exhaustion possible with activity.', 'Work in shade, 15 min rest per hour, watch for dizziness.']
            : hiF >= 80 ? ['Fatigue possible with long exposure.', 'Drink before you are thirsty; take breaks.']
              : ['No heat stress expected.', 'Normal hydration is enough.'];
      advice.forEach((a) => out.push('  ' + a));
      out.push('');
      if (tw >= 35) out.push('  WARNING: wet-bulb at or above 35 C means sweat cannot cool you - this is the survivability limit.');
      else if (tw >= 28) out.push('  Wet-bulb above 28 C: cooling by sweat is badly impaired; limit exposure.');
      out.push('');
      out.push(sub('WORK / REST AT THIS LOAD'));
      const restFrac = clamp((hiF - 85) / 45, 0, 0.85);
      out.push(kv('Work minutes per hour', nf(Math.round((1 - restFrac) * 60), 0)));
      out.push(kv('Rest minutes per hour', nf(Math.round(restFrac * 60), 0) + ' in shade or AC'));
      out.push(kv('Water per hour', nf(0.5 + restFrac, 1) + ' L, plus electrolytes if sweating heavily'));
      out.push(kv('Best window outdoors', hiC > 30 ? 'before 09:00 and after 18:00' : 'any, with hydration'));
      out.push('');
      out.push(sub('SAME HEAT, DIFFERENT HUMIDITY'));
      const rows = [['RH %', 'Feels like C', 'Category']];
      [20, 40, 60, 80, 95].forEach((r2) => {
        const rr = r2;
        let h = -42.379 + 2.04901523 * tf + 10.14333127 * rr - 0.22475541 * tf * rr - 0.00683783 * tf * tf - 0.05481717 * rr * rr + 0.00122874 * tf * tf * rr + 0.00085282 * tf * rr * rr - 0.00000199 * tf * tf * rr * rr;
        if (tf < 80) h = tf;
        const c2 = (h - 32) * 5 / 9;
        rows.push([String(r2), nf(c2, 1), h >= 130 ? 'extreme danger' : h >= 105 ? 'danger' : h >= 90 ? 'extreme caution' : h >= 80 ? 'caution' : 'comfortable']);
      });
      out.push(tab(rows, [6, 12, -18]));
      out.push('');
      out.push('Heat index uses the Rothfusz regression (valid above 27 C / 80 F) and is measured in shade; direct sun adds up to 8 C.');
      return out.join('\n');
    }
  });

  /* ================================================================
     42. Homebrew ABV Calculator
     ================================================================ */
  add({
    id: 'homebrew-abv-calculator-alcohol-by-volume',
    name: 'Homebrew ABV Calculator (Alcohol by Volume)',
    group: 'General Tools',
    desc: 'ABV, attenuation, calories and priming sugar from original and final gravity.',
    fields: [
      { k: 'og', l: 'Original gravity (e.g. 1.052)', t: 'number', v: '1.052' },
      { k: 'fg', l: 'Final gravity (e.g. 1.012)', t: 'number', v: '1.012' },
      { k: 'vol', l: 'Batch volume (litres)', t: 'number', v: '20' },
      { k: 'style', l: 'Style target', t: 'select', v: 'Pale ale', opts: ['Pale ale', 'IPA', 'Stout', 'Lager', 'Wheat', 'Saison', 'Cider'], o: ['Pale ale', 'IPA', 'Stout', 'Lager', 'Wheat', 'Saison', 'Cider'] }
    ],
    run(v) {
      const og = clampN(v.og, 0.98, 1.2, 1.052);
      const fg = clampN(v.fg, 0.95, og, 1.012);
      const vol = clampN(v.vol, 1, 500, 20);
      const style = v.style || 'Pale ale';
      const abv1 = (og - fg) * 131.25;
      const abv2 = (76.08 * (og - fg) / (1.775 - og)) * (fg / 0.794);
      const att = (og - fg) / Math.max(0.0001, og - 1) * 100;
      const oe = -616.868 + 1111.14 * og - 630.272 * og * og + 135.997 * og * og * og;
      const ae = -616.868 + 1111.14 * fg - 630.272 * fg * fg + 135.997 * fg * fg * fg;
      const re = 0.1808 * oe + 0.8192 * ae;
      const kcal12 = 3.55 * (4 * re + 6.9 * abv1);
      const TARGET = { 'Pale ale': [1.044, 1.054, 4.5, 6.2], 'IPA': [1.056, 1.070, 5.5, 8.0], 'Stout': [1.048, 1.065, 5.0, 8.0], 'Lager': [1.042, 1.050, 4.0, 5.5], 'Wheat': [1.048, 1.058, 4.5, 6.0], 'Saison': [1.052, 1.065, 5.5, 8.0], 'Cider': [1.040, 1.060, 5.0, 8.0] };
      const t = TARGET[style] || TARGET['Pale ale'];
      const inStyle = og >= t[0] && og <= t[1];
      const sugar = 6.5 * vol;
      const out = [];
      out.push(head('HOMEBREW ABV'));
      out.push(kv('Original gravity', nf(og, 3) + '  (' + nf((og - 1) * 1000, 0) + ' points)'));
      out.push(kv('Final gravity', nf(fg, 3) + '  (' + nf((fg - 1) * 1000, 0) + ' points)'));
      out.push(kv('Batch', nf(vol, 1) + ' L (' + nf(vol * 0.264172, 1) + ' US gal)'));
      out.push('');
      out.push(sub('ALCOHOL'));
      out.push(kv('ABV (simple)', nf(abv1, 2) + '%'));
      out.push(kv('ABV (alternate formula)', nf(abv2, 2) + '%'));
      out.push(kv('ABW (by weight)', nf(abv1 * 0.8, 2) + '%'));
      out.push(kv('Apparent attenuation', nf(att, 1) + '%'));
      out.push(kv('Real extract', nf(re, 2) + ' P'));
      out.push(kv('Alcohol in batch', nf(vol * abv1 / 100, 2) + ' L of pure ethanol'));
      out.push(kv('Standard drinks (US)', nf(vol * 1000 * abv1 / 100 / 17.75, 0)));
      out.push('');
      out.push(sub('CALORIES AND CARBS'));
      out.push(kv('Per 12 oz (355 ml)', nf(kcal12, 0) + ' kcal'));
      out.push(kv('Per 100 ml', nf(kcal12 / 3.55, 1) + ' kcal'));
      out.push(kv('Per pint (568 ml)', nf(kcal12 * 1.6, 0) + ' kcal'));
      out.push(kv('Estimated carbs per 12 oz', nf(Math.max(0, re * 3.55 * 1.1), 1) + ' g'));
      out.push('');
      out.push(sub('STYLE CHECK: ' + style.toUpperCase()));
      out.push(kv('Target OG', nf(t[0], 3) + ' - ' + nf(t[1], 3)));
      out.push(kv('Target ABV', nf(t[2], 1) + '% - ' + nf(t[3], 1) + '%'));
      out.push(kv('Your beer', nf(abv1, 2) + '% - ' + (inStyle ? 'gravity in range' : abv1 < t[2] ? 'weaker than style' : 'stronger than style')));
      out.push('');
      out.push(sub('PRIMING / PACKAGING'));
      out.push(kv('Priming sugar for 2.4 vol CO2', nf(sugar, 0) + ' g table sugar (' + nf(sugar / 20, 1) + ' tsp)'));
      out.push(kv('Or carbonation drops', nf(Math.ceil(vol / 0.5), 0) + ' drops for 500 ml bottles'));
      out.push(kv('Bottles needed (500 ml)', nf(Math.ceil(vol * 2), 0)));
      out.push(kv('Conditioning', '14 days at 18-20 C, then 3 days cold'));
      out.push('');
      out.push(sub('IF YOU MISSED THE TARGET'));
      out.push('  ABV too low: add 20 g/L dry malt extract at bottling (+' + nf(20 * 0.35 / 10 * 1.3, 2) + '% roughly) or accept a session beer.');
      out.push('  ABV too high: dilute with boiled, chilled water - ' + nf(Math.max(1, vol * (abv1 / t[3] - 1)), 1) + ' L brings it to ' + nf(t[3], 1) + '%.');
      out.push('  Stuck fermentation (FG above 1.020): rouse the yeast, raise to 21 C, then re-pitch.');
      out.push('');
      out.push('ABV from gravity is an estimate: hydrometer calibration, temperature and dissolved CO2 each move it by 0.1-0.2%.');
      return out.join('\n');
    }
  });

  /* ================================================================
     43. How Old Are You?
     ================================================================ */
  add({
    id: 'how-old-are-you',
    name: 'How Old Are You?',
    group: 'General Tools',
    desc: 'Exact age in every unit, plus lifetime totals for heartbeats, sleep and steps.',
    fields: [
      { k: 'dob', l: 'Date of birth (YYYY-MM-DD)', t: 'text', v: '1990-04-12' },
      { k: 'ref', l: 'Age as of (YYYY-MM-DD)', t: 'text', v: '2027-01-02' }
    ],
    run(v) {
      const b = parseDay(v.dob);
      const ref = parseDay(v.ref) || today();
      const out = [head('EXACT AGE')];
      if (!b) {
        out.push('Enter a valid date of birth, for example 1990-04-12.');
        return out.join('\n');
      }
      if (b > ref) {
        out.push('That birth date is in the future relative to ' + iso(ref) + '.');
        return out.join('\n');
      }
      let y = ref.getUTCFullYear() - b.getUTCFullYear();
      let m = ref.getUTCMonth() - b.getUTCMonth();
      let d = ref.getUTCDate() - b.getUTCDate();
      if (d < 0) {
        m--;
        d += new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), 0)).getUTCDate();
      }
      if (m < 0) { m += 12; y--; }
      const days = Math.round((ref.getTime() - b.getTime()) / 86400000);
      const yearsExact = days / 365.2425;
      const next = (() => {
        let n = mkDate(ref.getUTCFullYear(), b.getUTCMonth() + 1, b.getUTCDate());
        if (n < ref) n = mkDate(ref.getUTCFullYear() + 1, b.getUTCMonth() + 1, b.getUTCDate());
        return n;
      })();
      out.push(kv('Born', dstr(b)));
      out.push(kv('As of', dstr(ref)));
      out.push(kv('Age', y + ' years, ' + m + ' months, ' + d + ' days'));
      out.push(kv('In months', nf(y * 12 + m + d / 30.44, 1)));
      out.push(kv('In weeks', nf(days / 7, 1)));
      out.push(kv('In days', nf(days, 0)));
      out.push(kv('In hours', nf(days * 24, 0)));
      out.push(kv('In minutes', nf(days * 1440, 0)));
      out.push(kv('Next birthday', dstr(next) + ' - ' + nf(Math.round((next.getTime() - ref.getTime()) / 86400000), 0) + ' days away'));
      out.push(kv('Born on a', DAYN[b.getUTCDay()]));
      out.push('');
      out.push(sub('LIFETIME TOTALS (typical rates)'));
      out.push(tab([
        ['Measure', 'Rate', 'Total'],
        ['Heartbeats', '70 /min', nf(days * 1440 * 70 / 1e6, 1) + ' million'],
        ['Breaths', '16 /min', nf(days * 1440 * 16 / 1e6, 1) + ' million'],
        ['Sleep', '8 h/day', nf(days * 8 / 24, 0) + ' days (=' + nf(days / 3, 0) + ' days)'],
        ['Steps', '5,000 /day', nf(days * 5000 / 1e6, 1) + ' million'],
        ['Meals', '3 /day', nf(days * 3, 0)],
        ['Words spoken', '16,000 /day', nf(days * 16000 / 1e6, 0) + ' million'],
        ['Full moons seen', '1 /29.53 days', nf(days / 29.53, 0)],
        ['Earth orbits', '1 /365.24 days', nf(yearsExact, 1)]
      ], [-16, 13, -24]));
      out.push('');
      out.push(sub('MILESTONES'));
      const marks = [1000, 5000, 10000, 15000, 20000, 25000, 30000];
      const passed = marks.filter((mk) => mk <= days).pop();
      const ahead = marks.filter((mk) => mk > days)[0];
      out.push(kv('Day ' + nf(passed || 0, 0), passed ? 'reached on ' + iso(addDays(b, passed)) : 'not yet'));
      out.push(kv('Next round day', ahead ? 'day ' + ahead + ' on ' + iso(addDays(b, ahead)) + ' (' + (ahead - days) + ' days)' : 'past 30,000 days'));
      out.push(kv('10,000 days', days >= 10000 ? 'done' : nf(10000 - days, 0) + ' days to go'));
      out.push(kv('Billion seconds', days * 86400 >= 1e9 ? 'done' : 'at ' + nf(1e9 / 86400, 0) + ' days old (' + nf(1e9 / 86400 - days, 0) + ' days away)'));
      out.push('');
      out.push('Rates are population averages, not measurements of you; they are there to make the number of days feel real.');
      return out.join('\n');
    }
  });

  /* ================================================================
     44. In-Game Currency Converter
     ================================================================ */
  add({
    id: 'in-game-currency-converter',
    name: '🎮 In-Game Currency Converter',
    group: 'General Tools',
    desc: 'Convert between a game premium and soft currency with spreads and grind time.',
    fields: [
      { k: 'amount', l: 'Amount to convert', t: 'number', v: '500' },
      { k: 'from', l: 'From currency', t: 'select', v: 'Gems', opts: ['Gems', 'Gold', 'Credits', 'Tokens'], o: ['Gems', 'Gold', 'Credits', 'Tokens'] },
      { k: 'to', l: 'To currency', t: 'select', v: 'Gold', opts: ['Gems', 'Gold', 'Credits', 'Tokens'], o: ['Gems', 'Gold', 'Credits', 'Tokens'] },
      { k: 'rate', l: 'Market rate (to-units per 1 from-unit)', t: 'number', v: '100' },
      { k: 'spread', l: 'Exchange spread (%)', t: 'number', v: '5' },
      { k: 'farm', l: 'Minutes to farm 1 from-unit', t: 'number', v: '2' }
    ],
    run(v) {
      const amount = clampN(v.amount, 0, 1e12, 500);
      const from = v.from || 'Gems', to = v.to || 'Gold';
      const rate = clampN(v.rate, 0.0001, 1e9, 100);
      const spread = clampN(v.spread, 0, 50, 5) / 100;
      const farm = clampN(v.farm, 0, 100000, 2);
      const out = [head('IN-GAME CURRENCY')];
      if (from === to) {
        out.push('Both currencies are ' + from + '. Pick two different currencies, or use the rate to compare packs.');
      }
      const net = amount * (1 - spread);
      const got = net * rate;
      const fees = amount * spread;
      const hours = amount * farm / 60;
      out.push(kv('Converting', nf(amount, 2) + ' ' + from + ' -> ' + to));
      out.push(kv('Market rate', '1 ' + from + ' = ' + nf(rate, 4) + ' ' + to));
      out.push(kv('Spread', pct(spread, 1)));
      out.push(kv('Amount after spread', nf(net, 2) + ' ' + from));
      out.push(kv('You receive', nf(got, 0) + ' ' + to));
      out.push(kv('Value lost to spread', nf(fees, 2) + ' ' + from + ' (' + nf(fees * rate, 0) + ' ' + to + ')'));
      out.push(kv('Effective rate', '1 ' + from + ' = ' + nf(rate * (1 - spread), 4) + ' ' + to));
      out.push(kv('Reverse rate', '1 ' + to + ' = ' + nf(1 / Math.max(1e-9, rate * (1 - spread)), 6) + ' ' + from));
      out.push('');
      out.push(sub('GRIND EQUIVALENT'));
      out.push(kv('Time to farm that much', nf(hours, 1) + ' h (' + nf(hours / 8, 1) + ' eight-hour sessions)'));
      out.push(kv('Farm rate', nf(60 / Math.max(0.001, farm), 2) + ' ' + from + ' per hour'));
      out.push(kv('Per real-world hour at this rate', nf(rate * (1 - spread) * 60 / Math.max(0.001, farm), 0) + ' ' + to));
      out.push('');
      out.push(sub('PACK COMPARISON (same rate)'));
      const rows = [['Pack size', to + ' received', 'Effective rate']];
      [100, 500, 1000, 5000].forEach((p) => {
        rows.push([nf(p, 0) + ' ' + from, nf(p * (1 - spread) * rate, 0), nf(rate * (1 - spread), 4)]);
      });
      out.push(tab(rows, [-12, 16, 14]));
      out.push('');
      out.push(sub('SHOULD YOU CONVERT AT ALL?'));
      out.push('  ' + (spread > 0.08 ? 'A spread above 8% is expensive - wait for an event or trade directly.' : 'Under 8% spread is normal for in-game exchanges.'));
      out.push('  ' + (rate > 1 ? 'Hard currency buys soft currency at a fixed premium in most games; never convert back.' : 'Converting down a tier loses value twice: premium fee plus soft-currency inflation.'));
      out.push('  Time value: ' + nf(hours, 1) + ' h of farming has a real cost in hours of your life.');
      out.push('');
      out.push('No live game data is used - the rate and spread you enter are what the maths runs on.');
      return out.join('\n');
    }
  });

  /* ================================================================
     45. Instagram Font Generator
     ================================================================ */
  const mapCase = (txt, upperBase, lowerBase, digitBase) => String(txt).replace(/[A-Za-z0-9]/g, (ch) => {
    const c = ch.charCodeAt(0);
    if (c >= 65 && c <= 90) return String.fromCodePoint(upperBase + (c - 65));
    if (c >= 97 && c <= 122) return String.fromCodePoint(lowerBase + (c - 97));
    if (digitBase && c >= 48 && c <= 57) return String.fromCodePoint(digitBase + (c - 48));
    return ch;
  });
  const SMALLCAP = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
  add({
    id: 'instagram-font-generator',
    name: 'Instagram Font Generator',
    group: 'General Tools',
    desc: 'Turn text into Unicode styles that paste into Instagram bios and captions.',
    fields: [
      { k: 'text', l: 'Text', t: 'text', v: 'Splitcraft Studio' },
      { k: 'style', l: 'Style', t: 'select', v: 'Bold sans', opts: ['Bold sans', 'Italic sans', 'Bold script', 'Monospace', 'Fullwidth', 'Small caps', 'Circled', 'Strikethrough', 'Bold + underline'], o: ['Bold sans', 'Italic sans', 'Bold script', 'Monospace', 'Fullwidth', 'Small caps', 'Circled', 'Strikethrough', 'Bold + underline'] }
    ],
    run(v) {
      const text = String(v.text == null ? '' : v.text).slice(0, 120);
      const out = [head('STYLED TEXT')];
      if (!text.trim()) {
        out.push('Type some text to style.');
        return out.join('\n');
      }
      const bold = mapCase(text, 0x1D5D4, 0x1D5EE, 0x1D7EC);
      const italic = mapCase(text, 0x1D608, 0x1D622, 0);
      const boldScript = mapCase(text, 0x1D4D0, 0x1D4EA, 0);
      const mono = mapCase(text, 0x1D670, 0x1D68A, 0x1D7F6);
      const full = String(text).replace(/[A-Za-z0-9]/g, (ch) => {
        const c = ch.charCodeAt(0);
        if (c >= 33 && c <= 126) return String.fromCharCode(c + 0xFEE0);
        return ch;
      }).replace(/ /g, '\u3000');
      const small = String(text).toLowerCase().split('').map((c) => SMALLCAP[c] || c).join('');
      const circled = mapCase(text, 0x24B6, 0x24D0, 0);
      const strike = String(text).split('').join('\u0336');
      const both = bold.split('').join('\u0332');
      const pick = { 'Bold sans': bold, 'Italic sans': italic, 'Bold script': boldScript, 'Monospace': mono, 'Fullwidth': full, 'Small caps': small, 'Circled': circled, 'Strikethrough': strike, 'Bold + underline': both };
      const style = pick[v.style] ? v.style : 'Bold sans';
      out.push(kv('Style', style));
      out.push(kv('Characters', text.length + ' in, ' + pick[style].length + ' rendered glyphs'));
      out.push('');
      out.push(sub('YOUR TEXT'));
      out.push('  ' + pick[style]);
      out.push('');
      out.push(sub('ALL STYLES'));
      const all = [
        ['Bold sans', bold], ['Italic sans', italic], ['Bold script', boldScript], ['Monospace', mono],
        ['Fullwidth', full], ['Small caps', small], ['Circled', circled], ['Strike', strike]
      ];
      all.forEach((a) => out.push('  ' + a[0].padEnd(14) + a[1]));
      out.push('');
      out.push(sub('BIO LINE BUILDER'));
      out.push('  ' + small + ' | ' + bold);
      out.push('  ' + circled + ' • ' + italic);
      out.push(kv('Instagram bio limit', '150 characters - this line is ' + (small.length + 3 + bold.length)));
      out.push(kv('Caption limit', '2,200 characters'));
      out.push('');
      out.push(sub('CAVEATS'));
      out.push('  These are Unicode look-alikes, not fonts: screen readers may spell them letter by letter.');
      out.push('  Some Android keyboards and older iOS builds render circled and script styles as boxes.');
      out.push('  Do not use styled text for names, prices or legal copy - search cannot match it.');
      return out.join('\n');
    }
  });

  /* ================================================================
     46. Invoice Generator
     ================================================================ */
  const W_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const W_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const under1000 = (n) => {
    const x = Math.floor(Math.abs(n));
    const h = Math.floor(x / 100), r = x % 100;
    let s = h ? W_ONES[h] + ' hundred' : '';
    if (r) {
      if (s) s += ' and ';
      s += r < 20 ? W_ONES[r] : W_TENS[Math.floor(r / 10)] + (r % 10 ? '-' + W_ONES[r % 10] : '');
    }
    return s;
  };
  const numWords = (n, indian) => {
    const num0 = Math.floor(Math.abs(Number(n) || 0));
    if (num0 === 0) return 'zero';
    if (indian) {
      const parts = [];
      const crore = Math.floor(num0 / 1e7);
      const lakh = Math.floor((num0 % 1e7) / 1e5);
      const thou = Math.floor((num0 % 1e5) / 1000);
      const rest = num0 % 1000;
      if (crore) parts.push(numWords(crore, true) + ' crore');
      if (lakh) parts.push(under1000(lakh) + ' lakh');
      if (thou) parts.push(under1000(thou) + ' thousand');
      if (rest) parts.push(under1000(rest));
      return parts.join(' ');
    }
    const parts = [];
    const b = Math.floor(num0 / 1e9);
    const m = Math.floor((num0 % 1e9) / 1e6);
    const t2 = Math.floor((num0 % 1e6) / 1000);
    const r2 = num0 % 1000;
    if (b) parts.push(numWords(b, false) + ' billion');
    if (m) parts.push(under1000(m) + ' million');
    if (t2) parts.push(under1000(t2) + ' thousand');
    if (r2) parts.push(under1000(r2));
    return parts.join(' ');
  };
  add({
    id: 'invoice-generator',
    name: 'Invoice Generator',
    group: 'General Tools',
    desc: 'Build a clean invoice with line totals, tax, discount and amount in words.',
    fields: [
      { k: 'biz', l: 'Your business name', t: 'text', v: 'Splitcraft Studio' },
      { k: 'client', l: 'Client name', t: 'text', v: 'Bhagwati Traders' },
      { k: 'invno', l: 'Invoice number', t: 'text', v: 'INV-2027-0042' },
      { k: 'date', l: 'Invoice date (YYYY-MM-DD)', t: 'text', v: '2027-01-02' },
      { k: 'items', l: 'Line items (description, qty, rate)', t: 'textarea', v: 'Website design,1,45000\nHosting setup,1,3500\nContent pages,6,1200' },
      { k: 'tax', l: 'Tax rate (%)', t: 'number', v: '18' },
      { k: 'discount', l: 'Discount (%)', t: 'number', v: '0' },
      { k: 'terms', l: 'Payment terms', t: 'select', v: 'Net 15', opts: ['Due on receipt', 'Net 7', 'Net 15', 'Net 30', 'Net 45'], o: ['Due on receipt', 'Net 7', 'Net 15', 'Net 30', 'Net 45'] }
    ],
    run(v) {
      const date = parseDay(v.date) || today();
      const tax = clampN(v.tax, 0, 100, 18);
      const disc = clampN(v.discount, 0, 100, 0);
      const terms = v.terms || 'Net 15';
      const termDays = terms === 'Due on receipt' ? 0 : parseFloat(terms.replace(/[^0-9]/g, '')) || 15;
      const due = addDays(date, termDays);
      const lines = linesList(v.items).map((l) => l.trim()).filter(Boolean);
      const items = [];
      lines.slice(0, 30).forEach((l) => {
        const p = l.split(',').map((x) => x.trim());
        if (!p.length) return;
        const qty = parseFloat(p[1] || '1');
        const rate = parseFloat(p[2] || '0');
        if (!Number.isFinite(rate)) return;
        items.push({ d: p[0] || 'Item', q: Number.isFinite(qty) && qty > 0 ? qty : 1, r: Math.max(0, rate) });
      });
      const out = [head('INVOICE')];
      if (!items.length) {
        out.push('Add at least one line: description, quantity, rate');
        return out.join('\n');
      }
      const subtotal = items.reduce((a, i) => a + i.q * i.r, 0);
      const discountAmt = subtotal * disc / 100;
      const taxable = subtotal - discountAmt;
      const taxAmt = taxable * tax / 100;
      const total = taxable + taxAmt;
      out.push(kv('From', String(v.biz || 'Your business')));
      out.push(kv('To', String(v.client || 'Client')));
      out.push(kv('Invoice #', String(v.invno || 'INV-1')));
      out.push(kv('Date', dstr(date)));
      out.push(kv('Due', dstr(due) + ' (' + terms + ')'));
      out.push('');
      out.push(sub('LINE ITEMS'));
      const rows = [['Description', 'Qty', 'Rate', 'Amount']];
      items.forEach((i) => rows.push([i.d.slice(0, 34), nf(i.q, 2), nf(i.r, 2), nf(i.q * i.r, 2)]));
      out.push(tab(rows, [-36, 6, 11, 13]));
      out.push('  ' + '-'.repeat(68));
      out.push(kv('Subtotal', nf(subtotal, 2), 52));
      if (disc > 0) out.push(kv('Discount ' + nf(disc, 1) + '%', '-' + nf(discountAmt, 2), 52));
      out.push(kv('Taxable value', nf(taxable, 2), 52));
      out.push(kv('Tax ' + nf(tax, 1) + '%', nf(taxAmt, 2), 52));
      out.push(kv('TOTAL DUE', nf(total, 2), 52));
      out.push('');
      out.push(sub('AMOUNT IN WORDS'));
      const rupees = Math.floor(total);
      const paise = Math.round((total - rupees) * 100);
      out.push('  ' + numWords(rupees, true).replace(/^./, (c) => c.toUpperCase()) + (paise ? ' and ' + numWords(paise, true) + ' paise' : '') + ' only');
      out.push('');
      out.push(sub('PAYMENT'));
      out.push(kv('Terms', terms + ' - due ' + iso(due)));
      out.push(kv('Late fee', '1.5% per month after due date'));
      out.push(kv('Reference to quote', 'Invoice ' + String(v.invno || 'INV-1')));
      out.push('');
      out.push(sub('EFFECTIVE RATES'));
      out.push(kv('Items', nf(items.length, 0) + ' lines, ' + nf(items.reduce((a, i) => a + i.q, 0), 2) + ' units'));
      out.push(kv('Average unit price', nf(safeDiv(subtotal, items.reduce((a, i) => a + i.q, 0), 0), 2)));
      out.push(kv('Tax as share of total', pct(safeDiv(taxAmt, total, 0), 2)));
      out.push(kv('Daily burn covered', nf(safeDiv(total, Math.max(1, termDays), 0), 2) + ' per day of credit'));
      out.push('');
      out.push('Copy this into your letterhead or PDF template. Check the tax treatment for your state before issuing.');
      return out.join('\n');
    }
  });

  /* ================================================================
     47. IP Address to Binary Converter
     ================================================================ */
  const parseIPv4 = (s) => {
    const parts = String(s == null ? '' : s).trim().split('.');
    if (parts.length !== 4) return null;
    const nums = parts.map((p) => (/^\d{1,3}$/.test(p) ? parseInt(p, 10) : NaN));
    if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) return null;
    return nums;
  };
  const ipToInt = (o) => ((o[0] << 24) >>> 0) + (o[1] << 16) + (o[2] << 8) + o[3];
  const octBin = (n) => String(n).padStart(8, '0');
  const ipClass = (o) => (o[0] < 128 ? 'A' : o[0] < 192 ? 'B' : o[0] < 224 ? 'C' : o[0] < 240 ? 'D (multicast)' : 'E (reserved)');
  const ipKind = (o) => {
    if (o[0] === 10) return 'private (RFC 1918)';
    if (o[0] === 172 && o[1] >= 16 && o[1] <= 31) return 'private (RFC 1918)';
    if (o[0] === 192 && o[1] === 168) return 'private (RFC 1918)';
    if (o[0] === 127) return 'loopback';
    if (o[0] === 169 && o[1] === 254) return 'link-local (APIPA)';
    if (o[0] === 100 && o[1] >= 64 && o[1] <= 127) return 'carrier-grade NAT';
    if (o[0] >= 224 && o[0] <= 239) return 'multicast';
    if (o[0] >= 240) return 'reserved / broadcast';
    if (o[0] === 0) return 'this network';
    return 'public';
  };
  add({
    id: 'ip-address-to-binary-converter',
    name: 'IP Address to Binary Converter',
    group: 'General Tools',
    desc: 'Convert an IPv4 address to binary per octet, plus network and host splits.',
    fields: [
      { k: 'ip', l: 'IPv4 address', t: 'text', v: '192.168.10.37' },
      { k: 'prefix', l: 'Prefix length (CIDR)', t: 'number', v: '24' }
    ],
    run(v) {
      const o = parseIPv4(v.ip);
      const prefix = Math.round(clampN(v.prefix, 0, 32, 24));
      const out = [head('IPV4 TO BINARY')];
      if (!o) {
        out.push('" ' + String(v.ip) + ' " is not a valid IPv4 address. Use four octets 0-255, e.g. 192.168.10.37.');
        return out.join('\n');
      }
      const ipInt = ipToInt(o);
      const mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0;
      const net = (ipInt & mask) >>> 0;
      const bc = (net | (~mask >>> 0)) >>> 0;
      out.push(kv('Address', o.join('.')));
      out.push(kv('Class', ipClass(o)));
      out.push(kv('Scope', ipKind(o)));
      out.push('');
      out.push(sub('BINARY BY OCTET'));
      const rows = [['Octet', 'Decimal', 'Binary', 'Hex']];
      o.forEach((n, i) => rows.push(['#' + (i + 1), String(n), octBin(n), '0x' + n.toString(16).toUpperCase().padStart(2, '0')]));
      out.push(tab(rows, [6, 8, 12, 6]));
      out.push('');
      const full = o.map(octBin).join('.');
      out.push(kv('Dotted binary', full));
      out.push(kv('32-bit string', o.map(octBin).join('')));
      out.push('  Without dots: ' + o.map(octBin).join(''));
      out.push('');
      out.push(sub('NETWORK SPLIT AT /' + prefix));
      const netBits = o.map(octBin).join('').slice(0, prefix);
      const hostBits = o.map(octBin).join('').slice(prefix).replace(/./g, 'x');
      out.push(kv('Network bits', (netBits.match(/.{1,8}/g) || []).join('.') || '(none)'));
      out.push(kv('Host bits', hostBits ? (hostBits.match(/.{1,8}/g) || []).join('.') : '(none)'));
      out.push(kv('Mask', [mask >>> 24, (mask >>> 16) & 255, (mask >>> 8) & 255, mask & 255].join('.')));
      out.push(kv('Network', [net >>> 24, (net >>> 16) & 255, (net >>> 8) & 255, net & 255].join('.')));
      out.push(kv('Broadcast', [bc >>> 24, (bc >>> 16) & 255, (bc >>> 8) & 255, bc & 255].join('.')));
      out.push(kv('32-bit integer', nf(ipInt, 0)));
      out.push(kv('Hex integer', '0x' + ipInt.toString(16).toUpperCase().padStart(8, '0')));
      out.push('');
      out.push(sub('BIT MANIPULATION CHECK'));
      out.push('  Octet 1 has ' + o[0].toString(2).split('').filter((c) => c === '1').length + ' bits set out of 8');
      out.push('  Whole address has ' + ipInt.toString(2).split('').filter((c) => c === '1').length + ' bits set out of 32');
      out.push('  Popcount via mask: ' + (o.reduce((a, n) => a + (n.toString(2).split('').filter((c) => c === '1').length), 0)));
      return out.join('\n');
    }
  });

  /* ================================================================
     48. IP Address to Hex Converter
     ================================================================ */
  add({
    id: 'ip-address-to-hex-converter',
    name: 'IP Address to Hex Converter',
    group: 'General Tools',
    desc: 'Convert IPv4 to every common hex notation including integer and IPv6-mapped forms.',
    fields: [
      { k: 'ip', l: 'IPv4 address', t: 'text', v: '203.0.113.42' },
      { k: 'style', l: 'Preferred output', t: 'select', v: 'All formats', opts: ['All formats', 'Dotted hex', '0x integer', 'IPv4-mapped IPv6'], o: ['All formats', 'Dotted hex', '0x integer', 'IPv4-mapped IPv6'] }
    ],
    run(v) {
      const o = parseIPv4(v.ip);
      const out = [head('IPV4 TO HEX')];
      if (!o) {
        out.push('"' + String(v.ip) + '" is not a valid IPv4 address. Use four octets 0-255.');
        return out.join('\n');
      }
      const int = ipToInt(o);
      const hexBytes = o.map((n) => n.toString(16).toUpperCase().padStart(2, '0'));
      const dotHex = hexBytes.map((h) => '0x' + h).join('.');
      const flat = hexBytes.join('');
      const style = v.style || 'All formats';
      out.push(kv('Address', o.join('.')));
      out.push(kv('Class', ipClass(o)));
      out.push(kv('Scope', ipKind(o)));
      out.push('');
      out.push(sub('FORMATS'));
      out.push(kv('Dotted hex', dotHex));
      out.push(kv('Flat hex', '0x' + flat));
      out.push(kv('Uppercase', flat.toUpperCase()));
      out.push(kv('Integer', nf(int, 0)));
      out.push(kv('0x integer', '0x' + int.toString(16).toUpperCase().padStart(8, '0')));
      out.push(kv('Decimal octal-ish', '\\' + o.map((n) => n.toString(8)).join('\\')));
      out.push(kv('IPv4-mapped IPv6', '::ffff:' + o.join('.')));
      out.push(kv('IPv4-mapped IPv6 hex', '::ffff:' + hexBytes[0] + hexBytes[1] + ':' + hexBytes[2] + hexBytes[3]));
      out.push(kv('IPv6 compatible', '::' + o.join('.')));
      out.push(kv('Bare 32-bit binary', o.map(octBin).join('')));
      out.push('');
      out.push(sub('BYTE ORDER'));
      out.push(kv('Network byte order', flat.toLowerCase()));
      out.push(kv('Little endian (reversed)', hexBytes.slice().reverse().join('').toLowerCase()));
      const swapped = ((int & 0xFF) << 24 | (int & 0xFF00) << 8 | (int >>> 8) & 0xFF00 | (int >>> 24)) >>> 0;
      out.push(kv('32-bit little endian int', nf(swapped, 0) + ' (0x' + swapped.toString(16).toUpperCase().padStart(8, '0') + ')'));
      out.push('');
      out.push(sub('URL AND DNS FORMS'));
      out.push(kv('URL-safe decimal', o.join('.')));
      out.push(kv('Bracket form', 'http://' + o.join('.') + '/'));
      out.push(kv('As single integer', 'http://' + nf(int, 0) + '/'));
      out.push(kv('DNS PTR name', o.slice().reverse().join('.') + '.in-addr.arpa'));
      out.push('');
      if (style !== 'All formats') out.push('Selected style: ' + style + ' -> ' + (style === 'Dotted hex' ? dotHex : style === '0x integer' ? '0x' + flat : '::ffff:' + o.join('.')));
      return out.join('\n');
    }
  });

  /* ================================================================
     49. IP Subnet Calculator
     ================================================================ */
  add({
    id: 'ip-subnet-calculator',
    name: 'IP Subnet Calculator',
    group: 'General Tools',
    desc: 'Network, broadcast, usable hosts and host count for an IPv4 CIDR block.',
    fields: [
      { k: 'ip', l: 'IP address', t: 'text', v: '192.168.10.37' },
      { k: 'prefix', l: 'Prefix length', t: 'number', v: '26' }
    ],
    run(v) {
      const o = parseIPv4(v.ip);
      const prefix = Math.round(clampN(v.prefix, 0, 32, 26));
      const out = [head('SUBNET REPORT')];
      if (!o) {
        out.push('"' + String(v.ip) + '" is not a valid IPv4 address.');
        return out.join('\n');
      }
      const ipInt = ipToInt(o);
      const mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0;
      const net = (ipInt & mask) >>> 0;
      const bc = (net | (~mask >>> 0)) >>> 0;
      const hosts = prefix >= 31 ? (prefix === 32 ? 1 : 2) : Math.pow(2, 32 - prefix) - 2;
      const firstHost = prefix >= 31 ? net : net + 1;
      const lastHost = prefix >= 31 ? bc : bc - 1;
      const f = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
      out.push(kv('Input', o.join('.') + '/' + prefix));
      out.push(kv('Address class', ipClass(o) + ', ' + ipKind(o)));
      out.push('');
      out.push(sub('SUBNET'));
      out.push(kv('Network address', f(net)));
      out.push(kv('Broadcast address', f(bc)));
      out.push(kv('Subnet mask', f(mask)));
      out.push(kv('Wildcard mask', f((~mask) >>> 0)));
      out.push(kv('CIDR', f(net) + '/' + prefix));
      out.push(kv('First usable host', f(firstHost)));
      out.push(kv('Last usable host', f(lastHost)));
      out.push(kv('Usable hosts', nf(hosts, 0)));
      out.push(kv('Total addresses', nf(Math.pow(2, 32 - prefix), 0)));
      out.push(kv('Host bits', 32 - prefix));
      out.push(kv('Mask hex', '0x' + mask.toString(16).toUpperCase().padStart(8, '0')));
      out.push('');
      out.push(sub('IS THE IP IN THIS SUBNET?'));
      out.push(kv('Your IP', o.join('.') + (ipInt >= net && ipInt <= bc ? '  inside ' + f(net) + '/' + prefix : '  outside')));
      const nextNet = bc + 1;
      const prevNet = prefix === 0 ? net : net - Math.pow(2, 32 - prefix);
      out.push(kv('Previous subnet', f(prevNet >>> 0) + '/' + prefix));
      out.push(kv('Next subnet', f(nextNet >>> 0) + '/' + prefix));
      out.push('');
      out.push(sub('SPLITTING INTO ' + prefix + '+4'));
      const newPrefix = Math.min(32, prefix + 4);
      const step = Math.pow(2, 32 - newPrefix);
      const rows = [['Subnet', 'Range', 'Hosts']];
      for (let i = 0; i < 4; i++) {
        const s2 = (net + i * step) >>> 0;
        const e2 = (s2 + step - 1) >>> 0;
        rows.push([f(s2) + '/' + newPrefix, f(s2) + ' - ' + f(e2), nf(Math.max(0, step - 2), 0)]);
      }
      out.push(tab(rows, [-20, -30, 8]));
      out.push('');
      out.push(sub('SIZE REFERENCE'));
      [30, 29, 28, 27, 26, 25, 24, 23, 22, 16].forEach((p) => {
        out.push('  ' + kv('/' + p, nf(Math.pow(2, 32 - p) - 2, 0) + ' usable hosts, mask ' + f(p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0), 12));
      });
      out.push('');
      out.push('Usable hosts exclude the network and broadcast address, which /31 and /32 point-to-point links do not need.');
      return out.join('\n');
    }
  });

  /* ================================================================
     50. IPv6 Subnet Calculator
     ================================================================ */
  const parseIPv6 = (s) => {
    const str = String(s == null ? '' : s).trim().replace(/^\[|\]$/g, '');
    if (!/^[0-9a-fA-F:]+$/.test(str)) return null;
    const halves = str.split('::');
    if (halves.length > 2) return null;
    const toGroups = (part) => (part ? part.split(':') : []);
    let head = toGroups(halves[0]);
    let tail = halves.length === 2 ? toGroups(halves[1]) : [];
    if (head.some((g) => g.length > 4) || tail.some((g) => g.length > 4)) return null;
    const missing = 8 - head.length - tail.length;
    if (halves.length === 1 && head.length !== 8) return null;
    if (halves.length === 2 && missing < 0) return null;
    const groups = head.concat(new Array(halves.length === 2 ? missing : 0).fill('0')).concat(tail);
    if (groups.length !== 8) return null;
    let big = 0n;
    for (let i = 0; i < 8; i++) big = (big << 16n) | BigInt(parseInt(groups[i] || '0', 16));
    return big;
  };
  const v6Groups = (big) => {
    const arr = [];
    let x = big;
    for (let i = 0; i < 8; i++) { arr.unshift((x & 0xFFFFn).toString(16)); x >>= 16n; }
    return arr;
  };
  const v6Compress = (big) => {
    const g = v6Groups(big);
    let bestStart = -1, bestLen = 0, curStart = -1, curLen = 0;
    for (let i = 0; i < 8; i++) {
      if (g[i] === '0') {
        if (curStart < 0) { curStart = i; curLen = 0; }
        curLen++;
        if (curLen > bestLen) { bestLen = curLen; bestStart = curStart; }
      } else { curStart = -1; curLen = 0; }
    }
    if (bestLen < 2) return g.join(':');
    return (g.slice(0, bestStart).join(':') || '') + '::' + (g.slice(bestStart + bestLen).join(':') || '');
  };
  add({
    id: 'ipv6-subnet-calculator',
    name: 'IPv6 Subnet Calculator',
    group: 'General Tools',
    desc: 'Expand, compress and carve an IPv6 prefix into subnets with host counts.',
    fields: [
      { k: 'ip', l: 'IPv6 address', t: 'text', v: '2001:db8:abcd:12::5' },
      { k: 'prefix', l: 'Prefix length', t: 'number', v: '56' },
      { k: 'newbits', l: 'Subnet into /N', t: 'number', v: '64' }
    ],
    run(v) {
      const addr = parseIPv6(v.ip);
      const out = [head('IPV6 SUBNET')];
      if (addr === null) {
        out.push('"' + String(v.ip) + '" is not a valid IPv6 address.');
        out.push('Example: 2001:db8:abcd:12::5 or ::1');
        return out.join('\n');
      }
      const prefix = Math.round(clampN(v.prefix, 0, 128, 56));
      const newBits = Math.round(clampN(v.newbits, 0, 128, 64));
      const mask = prefix === 0 ? 0n : ((1n << 128n) - 1n) ^ ((1n << BigInt(128 - prefix)) - 1n);
      const net = addr & mask;
      const lastAddr = net | ((1n << BigInt(128 - prefix)) - 1n);
      out.push(kv('Input', v.ip));
      out.push(kv('Expanded', v6Groups(addr).join(':')));
      out.push(kv('Compressed', v6Compress(addr)));
      out.push(kv('Prefix', '/' + prefix));
      const hi8 = Number((addr >> 120n) & 0xFFn);
      const hi7 = Number((addr >> 121n) & 0x7Fn);
      const typeTxt = addr === 0n ? 'unspecified (::)' : addr === 1n ? 'loopback (::1)'
        : (hi8 & 0xFE) === 0xFC ? 'unique local (RFC 4193)'
          : (hi8 === 0xFE && (Number((addr >> 118n) & 0x3n) === 0x2)) ? 'link-local (fe80::/10)'
            : (addr >> 32n) === 0x20010DB8n ? 'documentation (RFC 3849)'
              : hi7 === 0x01 ? 'global unicast (2000::/3)'
                : 'other / reserved';
      out.push('');
      out.push(sub('NETWORK'));
      out.push(kv('Network prefix', v6Compress(net) + '/' + prefix));
      out.push(kv('Expanded prefix', v6Groups(net).join(':')));
      out.push(kv('Mask', v6Compress(mask) + ' (/' + prefix + ')'));
      out.push(kv('Last address', v6Compress(lastAddr)));
      out.push(kv('Addresses in block', (1n << BigInt(128 - prefix)).toString()));
      out.push(kv('Host bits', String(128 - prefix)));
      out.push(kv('Interface ID', v6Compress(addr & ((1n << 64n) - 1n)) === '::' ? 'all zero' : v6Groups(addr & ((1n << 64n) - 1n)).join(':')));
      out.push('');
      const subBits = Math.max(0, newBits - prefix);
      const newCount = 1n << BigInt(subBits);
      out.push(sub('SUBNETTING /' + prefix + ' INTO /' + newBits));
      out.push(kv('New bits borrowed', String(subBits)));
      out.push(kv('Subnets available', newCount.toString()));
      out.push(kv('Addresses per subnet', (1n << BigInt(128 - newBits)).toString()));
      out.push(kv('Usable per subnet (SLAAC)', (1n << BigInt(64)) - 2n > 0n ? 'about 18 quintillion (2^64)' : 'n/a'));
      if (subBits > 20) out.push('  Borrowing more than 20 bits gives an unwieldy plan - split it in two stages.');
      out.push('');
      out.push(sub('FIRST SUBNETS'));
      const rows = [['#', 'Prefix', 'End']];
      for (let i = 0; i < 4; i++) {
        const s2 = net + (BigInt(i) << BigInt(128 - newBits));
        const e2 = s2 + (1n << BigInt(128 - newBits)) - 1n;
        rows.push([String(i + 1), v6Compress(s2) + '/' + newBits, v6Compress(e2)]);
      }
      out.push(tab(rows, [4, -28, -28]));
      out.push('');
      out.push(sub('PLANNING NOTES'));
      out.push('  Use /48 for a site, /56 for a household, /64 for exactly one LAN - SLAAC breaks on anything longer.');
      out.push('  Even a /64 has 2^64 addresses: never subnet below /64 for hosts.');
      out.push('  Reserve /127 for point-to-point router links (RFC 6164).');
      out.push('  Keep the first /64 of a /48 free for infrastructure and anycast.');
      return out.join('\n');
    }
  });

  /* ================================================================
     51. Is JavaScript Enabled?
     ================================================================ */
  add({
    id: 'is-javascript-enabled',
    name: 'Is JavaScript Enabled?',
    group: 'General Tools',
    desc: 'Confirm script execution and list which modern features this browser actually supports.',
    fields: [
      { k: 'level', l: 'Check level', t: 'select', v: 'Modern browser', opts: ['Basic', 'Modern browser', 'Everything'], o: ['Basic', 'Modern browser', 'Everything'] },
      { k: 'loops', l: 'Benchmark iterations', t: 'number', v: '300000' }
    ],
    run(v) {
      const level = v.level || 'Modern browser';
      const loops = Math.round(clampN(v.loops, 1000, 5000000, 300000));
      const checks = [
        ['JavaScript executing', true, 'This output exists, so script is on.'],
        ['BigInt', typeof BigInt === 'function', 'large integer maths'],
        ['Promise / async', typeof Promise === 'function' && typeof (async () => {}) === 'function', 'async work'],
        ['Symbol', typeof Symbol === 'function', 'unique keys'],
        ['Proxy / Reflect', typeof Proxy === 'function' && typeof Reflect === 'object', 'reactive state'],
        ['WeakRef', typeof WeakRef === 'function', 'memory-safe caching'],
        ['Intl.NumberFormat', typeof Intl === 'object' && !!Intl.NumberFormat, 'locale formatting'],
        ['WebAssembly', typeof WebAssembly === 'object', 'near-native modules'],
        ['Math.imul', typeof Math.imul === 'function', 'fast 32-bit maths'],
        ['globalThis', typeof globalThis === 'object', 'consistent globals']
      ];
      const out = [head('JAVASCRIPT STATUS')];
      out.push(kv('JavaScript is', 'ENABLED and running'));
      out.push(kv('Evidence', 'This report was computed by script in your browser just now.'));
      out.push(kv('Check level', level));
      out.push('');
      out.push(sub('FEATURE SUPPORT'));
      checks.forEach((c) => out.push('  ' + (c[1] ? '[yes]' : '[ no]') + ' ' + kv(c[0], c[2], 26)));
      const supported = checks.filter((c) => c[1]).length;
      out.push('');
      out.push(kv('Features available', supported + ' of ' + checks.length + '  ' + bar(supported / checks.length)));
      out.push(kv('Engine verdict', supported >= checks.length - 1 ? 'current browser, nothing missing' : supported >= checks.length - 4 ? 'recent browser with minor gaps' : 'old browser - expect breakage on modern sites'));
      out.push('');
      const t0 = Date.now();
      let acc = 0;
      for (let i = 0; i < loops; i++) acc = (acc + Math.imul(i, 2654435761)) | 0;
      const ms = Math.max(1, Date.now() - t0);
      out.push(sub('QUICK BENCHMARK'));
      out.push(kv('Iterations', nf(loops, 0)));
      out.push(kv('Time', nf(ms, 0) + ' ms'));
      out.push(kv('Ops per ms', nf(loops / ms, 0)));
      out.push(kv('Checksum', String(acc)));
      out.push(kv('Speed note', ms < 60 ? 'fast engine' : ms < 250 ? 'normal for a laptop' : 'slow - battery saver, throttling or an old device'));
      out.push('');
      out.push(sub('IF SCRIPT WERE BLOCKED'));
      out.push('  This panel would be empty and buttons would do nothing.');
      out.push('  Check the padlock icon, an extension such as NoScript, or a corporate proxy.');
      out.push('  JavaScript is on by default in Chrome, Edge, Firefox and Safari.');
      if (level === 'Everything') {
        out.push('');
        out.push(sub('ENVIRONMENT'));
        out.push(kv('Date now', new Date().toISOString()));
        out.push(kv('Timezone offset', new Date().getTimezoneOffset() + ' minutes from UTC'));
        out.push(kv('Locale formatting sample', (1234567.891).toLocaleString(undefined, { maximumFractionDigits: 2 })));
      }
      return out.join('\n');
    }
  });

  /* ================================================================
     52. Julia Set Generator
     ================================================================ */
  add({
    id: 'julia-set-generator',
    name: 'Julia Set Generator',
    group: 'General Tools',
    desc: 'Render a Julia set in ASCII from a complex parameter and count its escape statistics.',
    fields: [
      { k: 'cr', l: 'Real part of c', t: 'number', v: '-0.8' },
      { k: 'ci', l: 'Imaginary part of c', t: 'number', v: '0.156' },
      { k: 'iters', l: 'Max iterations', t: 'number', v: '80' },
      { k: 'width', l: 'Characters wide', t: 'number', v: '64' },
      { k: 'zoom', l: 'Zoom', t: 'number', v: '1' }
    ],
    run(v) {
      const cr = clampN(v.cr, -2, 2, -0.8);
      const ci = clampN(v.ci, -2, 2, 0.156);
      const iters = Math.round(clampN(v.iters, 8, 400, 80));
      const W = Math.round(clampN(v.width, 24, 100, 64));
      const zoom = clampN(v.zoom, 0.2, 40, 1);
      const H = Math.max(8, Math.round(W * 0.42));
      const RAMP = ' .:-=+*#%@';
      const spanX = 2.2 / zoom, spanY = spanX * (H / W) * 2.1;
      let inside = 0, sumIter = 0, maxSeen = 0;
      const rows = [];
      for (let row = 0; row < H; row++) {
        let line = '';
        for (let col = 0; col < W; col++) {
          let zr = -spanX + (2 * spanX) * (col / (W - 1));
          let zi = -spanY + (2 * spanY) * (row / (H - 1));
          let i = 0;
          while (i < iters && zr * zr + zi * zi <= 4) {
            const t2 = zr * zr - zi * zi + cr;
            zi = 2 * zr * zi + ci;
            zr = t2;
            i++;
          }
          sumIter += i;
          if (i >= iters) inside++;
          maxSeen = Math.max(maxSeen, i);
          const f = i >= iters ? 0 : i / iters;
          line += RAMP[clamp(Math.round((1 - f) * (RAMP.length - 1)), 0, RAMP.length - 1)];
        }
        rows.push(line);
      }
      const total = W * H;
      const escapeSpeed = clampN(v.cr, -2, 2, -0.8);
      const cMag = Math.sqrt(cr * cr + ci * ci);
      const out = [];
      out.push(head('JULIA SET'));
      out.push(kv('c', nf(cr, 4) + (ci >= 0 ? ' + ' : ' - ') + nf(Math.abs(ci), 4) + 'i'));
      out.push(kv('|c|', nf(cMag, 4) + (cMag < 2 ? '  (connected set - inside region)' : '  (outside 2 - totally disconnected dust)')));
      out.push(kv('Max iterations', nf(iters, 0)));
      out.push(kv('View', nf(spanX, 2) + ' x ' + nf(spanY, 2) + ' complex units at zoom ' + nf(zoom, 2)));
      out.push(kv('Raster', W + ' x ' + H + ' = ' + nf(total, 0) + ' samples'));
      out.push('');
      out.push(sub('RENDER'));
      rows.forEach((r) => out.push('  ' + r));
      out.push('');
      out.push(sub('STATISTICS'));
      out.push(kv('Inside the set', nf(inside, 0) + ' samples (' + pct(inside / total, 1) + ')'));
      out.push(kv('Average escape iteration', nf(safeDiv(sumIter, total, 0), 1)));
      out.push(kv('Deepest escape seen', nf(maxSeen, 0)));
      out.push(kv('Estimated area', nf(inside / total * spanX * spanY * 4, 3) + ' square units in view'));
      out.push('');
      out.push(sub('FAMOUS PARAMETERS'));
      [['-0.8', '0.156', 'dendrite-like, classic'], ['-0.4', '0.6', 'spiral arms'], ['0.285', '0.01', 'near the boundary, dust'], ['-0.70176', '-0.3842', 'four-armed spiral'], ['-0.1', '0.651', 'fine filaments']].forEach((p) => {
        out.push('  ' + kv('c = ' + p[0] + ' + ' + p[1] + 'i', p[2], 26));
      });
      out.push('');
      out.push(sub('HIGH-RESOLUTION COMMANDS'));
      out.push('  Python: pip install numpy matplotlib -> compute on a 1600x1200 grid, save with plt.imsave.');
      out.push('  ImageMagick cannot iterate fractals; render a PNG in Python then annotate:');
      out.push('  magick julia.png -resize 200% -unsharp 0x1 -quality 92 julia-final.jpg');
      out.push('');
      out.push(escapeSpeed === 0 && cMag === 0 ? 'c = 0 gives a perfect disc - the least interesting parameter.' : 'Note: an ASCII render at ' + W + ' columns shows the gross shape only; fine filaments need thousands of iterations.');
      return out.join('\n');
    }
  });

  /* ================================================================
     53. K/D Ratio Calculator
     ================================================================ */
  add({
    id: 'k-d-ratio-calculator',
    name: 'K/D Ratio Calculator',
    group: 'General Tools',
    desc: 'K/D, KDA and per-round impact, with a grade against typical shooters.',
    fields: [
      { k: 'kills', l: 'Kills', t: 'number', v: '24' },
      { k: 'deaths', l: 'Deaths', t: 'number', v: '14' },
      { k: 'assists', l: 'Assists', t: 'number', v: '7' },
      { k: 'rounds', l: 'Rounds played', t: 'number', v: '22' },
      { k: 'wins', l: 'Rounds won', t: 'number', v: '13' },
      { k: 'adr', l: 'Average damage per round', t: 'number', v: '78' }
    ],
    run(v) {
      const k = clampN(v.kills, 0, 100000, 24);
      const d = clampN(v.deaths, 0, 100000, 14);
      const a = clampN(v.assists, 0, 100000, 7);
      const r = clampN(v.rounds, 0, 100000, 22);
      const w = clampN(v.wins, 0, 100000, 13);
      const adr = clampN(v.adr, 0, 1000, 78);
      const kd = safeDiv(k, Math.max(1, d), k);
      const kda = safeDiv(k + a, Math.max(1, d), k + a);
      const kpr = safeDiv(k, r, 0);
      const dpr = safeDiv(d, r, 0);
      const apr = safeDiv(a, r, 0);
      const winRate = safeDiv(w, r, 0);
      const impact = safeDiv(k + 0.5 * a - 0.5 * d, r, 0);
      const grade = kd >= 1.5 ? 'S' : kd >= 1.25 ? 'A' : kd >= 1.0 ? 'B' : kd >= 0.85 ? 'C' : 'D';
      const out = [];
      out.push(head('K/D ANALYSIS'));
      out.push(kv('Kills / Deaths / Assists', nf(k, 0) + ' / ' + nf(d, 0) + ' / ' + nf(a, 0)));
      out.push(kv('Rounds', nf(r, 0) + ' (' + nf(w, 0) + ' won)'));
      out.push('');
      out.push(sub('RATIOS'));
      out.push(kv('K/D', nf(kd, 3) + '  ' + bar(clamp(kd / 2, 0, 1))));
      out.push(kv('KDA ((K+A)/D)', nf(kda, 3)));
      out.push(kv('Kills per round', nf(kpr, 3)));
      out.push(kv('Deaths per round', nf(dpr, 3)));
      out.push(kv('Assists per round', nf(apr, 3)));
      out.push(kv('Impact per round', nf(impact, 3)));
      out.push(kv('Win rate', pct(winRate, 1) + '  ' + bar(winRate)));
      out.push(kv('ADR', nf(adr, 1)));
      out.push(kv('Grade', grade + '  (K/D-based)'));
      out.push('');
      out.push(sub('WHAT THE NUMBERS SAY'));
      if (kd >= 1.2 && winRate < 0.5) out.push('  You frag well but lose: kills are not converting to round wins. Check trades and post-plant decisions.');
      if (kd < 1 && winRate >= 0.55) out.push('  Low K/D, high win rate: you are playing support roles well - assists and utility matter more than kills here.');
      if (d > k) out.push('  Deaths exceed kills. If deaths per round are above 0.85, you are taking fights you cannot trade.');
      if (adr >= 85) out.push('  ADR above 85 is carry territory regardless of K/D.');
      if (adr < 55 && kd >= 1) out.push('  High K/D with low ADR suggests exit frags or late-round stat padding rather than real impact.');
      out.push('');
      out.push(sub('BENCHMARKS (5v5 tactical shooters)'));
      out.push(tab([
        ['K/D', 'Reading'],
        ['1.30+', 'carrying, top 5%'],
        ['1.10-1.29', 'strong fragger'],
        ['1.00-1.09', 'solid, break-even duellist'],
        ['0.90-0.99', 'slightly negative, compensate with utility'],
        ['below 0.90', 'work on crosshair placement and positioning']
      ], [10, -44]));
      out.push('');
      out.push(sub('IF YOU KEEP THIS PACE'));
      out.push(kv('Over 100 rounds', nf(kpr * 100, 0) + ' kills, ' + nf(dpr * 100, 0) + ' deaths, ' + nf(apr * 100, 0) + ' assists'));
      out.push(kv('Kills needed for K/D 1.25', nf(Math.ceil(1.25 * d), 0) + ' at this death count'));
      out.push(kv('Deaths allowed at K/D 1.25', nf(Math.floor(k / 1.25), 0)));
      return out.join('\n');
    }
  });

  /* ================================================================
     54. Kakuro Generator
     ================================================================ */
  add({
    id: 'kakuro-generator',
    name: 'Kakuro Generator',
    group: 'General Tools',
    desc: 'Generate a small Kakuro grid with summed run clues and its filled solution.',
    fields: [
      { k: 'size', l: 'Grid size', t: 'number', v: '6' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'kakuro-7' }
    ],
    run(v) {
      const n = Math.round(clampN(v.size, 5, 8, 6));
      const out = [head('KAKURO ' + n + 'x' + n)];
      const r = rngOf(String(v.seed || 'kakuro') + n);
      let best = null;
      for (let attempt = 0; attempt < 30 && !best; attempt++) {
        const blocked = [];
        for (let i = 0; i < n; i++) {
          blocked.push([]);
          for (let j = 0; j < n; j++) blocked[i].push(i === 0 || j === 0);
        }
        for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) blocked[i][j] = r() < 0.16;
        for (let pass = 0; pass < 6; pass++) {
          let changed = false;
          for (let i = 1; i < n; i++) {
            for (let j = 1; j < n; j++) {
              if (blocked[i][j]) continue;
              let h = 0, k2 = j;
              while (k2 < n && !blocked[i][k2]) { h++; k2++; }
              let hh = 0; k2 = j;
              while (k2 >= 0 && !blocked[i][k2]) { hh++; k2--; }
              let vv = 0, k3 = i;
              while (k3 < n && !blocked[k3][j]) { vv++; k3++; }
              let vu = 0; k3 = i;
              while (k3 >= 0 && !blocked[k3][j]) { vu++; k3--; }
              const hLen = h + hh - 1, vLen = vv + vu - 1;
              if (hLen === 1 || vLen === 1 || hLen > 6 || vLen > 6) { blocked[i][j] = true; changed = true; }
            }
          }
          if (!changed) break;
        }
        const cells = [];
        for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) if (!blocked[i][j]) cells.push([i, j]);
        if (cells.length < 12 || cells.length > 32) continue;
        let hRuns = 0, vRuns = 0;
        for (let i = 1; i < n; i++) {
          let run = 0;
          for (let j = 1; j <= n; j++) {
            const open = j < n && !blocked[i][j];
            if (open) run++;
            else { if (run >= 2) hRuns++; run = 0; }
          }
        }
        for (let j = 1; j < n; j++) {
          let run = 0;
          for (let i = 1; i <= n; i++) {
            const open = i < n && !blocked[i][j];
            if (open) run++;
            else { if (run >= 2) vRuns++; run = 0; }
          }
        }
        if (hRuns < 3 || vRuns < 3) continue;
        const grid = blocked.map((row) => row.map(() => 0));
        const okCell = (i, j, val) => {
          let k2 = j;
          while (k2 >= 0 && !blocked[i][k2]) { if (grid[i][k2] === val) return false; k2--; }
          k2 = j;
          while (k2 < n && !blocked[i][k2]) { if (grid[i][k2] === val) return false; k2++; }
          k2 = i;
          while (k2 >= 0 && !blocked[k2][j]) { if (grid[k2][j] === val) return false; k2--; }
          k2 = i;
          while (k2 < n && !blocked[k2][j]) { if (grid[k2][j] === val) return false; k2++; }
          return true;
        };
        let steps = 0;
        const fill = (idx) => {
          if (idx >= cells.length) return true;
          if (++steps > 40000) return false;
          const c = cells[idx];
          const vals = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r);
          for (let vi = 0; vi < vals.length; vi++) {
            if (!okCell(c[0], c[1], vals[vi])) continue;
            grid[c[0]][c[1]] = vals[vi];
            if (fill(idx + 1)) return true;
            grid[c[0]][c[1]] = 0;
          }
          return false;
        };
        if (fill(0)) best = { blocked, grid, cells };
      }
      if (!best) {
        out.push('Could not build a valid grid from that seed and size. Try another seed or size 5.');
        return out.join('\n');
      }
      const { blocked, grid, cells } = best;
      const acr = {}, dwn = {};
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (!blocked[i][j]) continue;
          if (j + 1 < n && !blocked[i][j + 1]) {
            let s2 = 0, k2 = j + 1, len = 0;
            while (k2 < n && !blocked[i][k2]) { s2 += grid[i][k2]; k2++; len++; }
            if (len >= 2) acr[i + ',' + j] = s2;
          }
          if (i + 1 < n && !blocked[i + 1][j]) {
            let s2 = 0, k2 = i + 1, len = 0;
            while (k2 < n && !blocked[k2][j]) { s2 += grid[k2][j]; k2++; len++; }
            if (len >= 2) dwn[i + ',' + j] = s2;
          }
        }
      }
      const cellText = (i, j) => {
        if (!blocked[i][j]) return '  .  ';
        const d2 = dwn[i + ',' + j], a2 = acr[i + ',' + j];
        const left = d2 ? String(d2).padStart(2) : '  ';
        const right = a2 ? String(a2).padStart(2) : '  ';
        return left + '\\' + right;
      };
      out.push(kv('Seed', String(v.seed || 'kakuro')));
      out.push(kv('White cells', cells.length + ' of ' + (n * n)));
      out.push(kv('Across clues', Object.keys(acr).length));
      out.push(kv('Down clues', Object.keys(dwn).length));
      out.push(kv('Digits', '1-9, no repeat inside any run'));
      out.push('');
      out.push(sub('PUZZLE  (down-clue \\ across-clue in blocked cells)'));
      for (let i = 0; i < n; i++) {
        let line = '  ';
        for (let j = 0; j < n; j++) line += cellText(i, j) + ' ';
        out.push(line.replace(/\s+$/, ''));
      }
      out.push('');
      out.push(sub('SOLUTION'));
      for (let i = 0; i < n; i++) {
        let line = '  ';
        for (let j = 0; j < n; j++) line += (blocked[i][j] ? '  #  ' : '  ' + grid[i][j] + '  ');
        out.push(line.replace(/\s+$/, ''));
      }
      out.push('');
      out.push(sub('CLUE LIST'));
      const aKeys = Object.keys(acr).sort();
      out.push('  ACROSS');
      aKeys.forEach((k) => {
        const p = k.split(',').map(Number);
        let k2 = p[1] + 1, len = 0;
        while (k2 < n && !blocked[p[0]][k2]) { k2++; len++; }
        out.push('   row ' + (p[0] + 1) + ', col ' + (p[1] + 2) + ': sum ' + acr[k] + ' over ' + len + ' cells');
      });
      out.push('  DOWN');
      Object.keys(dwn).sort().forEach((k) => {
        const p = k.split(',').map(Number);
        let k2 = p[0] + 1, len = 0;
        while (k2 < n && !blocked[k2][p[1]]) { k2++; len++; }
        out.push('   row ' + (p[0] + 2) + ', col ' + (p[1] + 1) + ': sum ' + dwn[k] + ' over ' + len + ' cells');
      });
      out.push('');
      out.push('This is a valid Kakuro: every run uses distinct digits 1-9 and the clues match the solution. Logic uniqueness is not proven - if you want a single-solution puzzle, run it through a solver.');
      return out.join('\n');
    }
  });

  /* ================================================================
     55. KDP Cover Calculator
     ================================================================ */
  add({
    id: 'kdp-cover-calculator',
    name: 'KDP Cover Calculator',
    group: 'General Tools',
    desc: 'Full-wrap cover dimensions, spine width and 300 dpi pixel sizes for KDP print.',
    fields: [
      { k: 'pages', l: 'Page count', t: 'number', v: '220' },
      { k: 'trim', l: 'Trim size', t: 'select', v: '6 x 9 in', opts: ['5 x 8 in', '5.25 x 8 in', '5.5 x 8.5 in', '6 x 9 in', '6.14 x 9.21 in', '7 x 10 in', '8 x 10 in', '8.5 x 11 in'], o: ['5 x 8 in', '5.25 x 8 in', '5.5 x 8.5 in', '6 x 9 in', '6.14 x 9.21 in', '7 x 10 in', '8 x 10 in', '8.5 x 11 in'] },
      { k: 'paper', l: 'Paper', t: 'select', v: 'White', opts: ['White', 'Cream'], o: ['White', 'Cream'] },
      { k: 'bleed', l: 'Include bleed', t: 'select', v: 'Yes', opts: ['Yes', 'No'], o: ['Yes', 'No'] }
    ],
    run(v) {
      const pages = Math.round(clampN(v.pages, 24, 828, 220));
      const m = String(v.trim || '6 x 9 in').match(/([\d.]+)\s*x\s*([\d.]+)/);
      const tw = m ? parseFloat(m[1]) : 6;
      const th = m ? parseFloat(m[2]) : 9;
      const perPage = v.paper === 'Cream' ? 0.002347 : 0.002252;
      const spine = pages * perPage;
      const bleed = v.bleed !== 'No' ? 0.125 : 0;
      const fullW = tw * 2 + spine + bleed * 2;
      const fullH = th + bleed * 2;
      const safe = 0.25;
      const out = [head('KDP COVER WRAP')];
      out.push(kv('Trim size', nf(tw, 2) + ' x ' + nf(th, 2) + ' in (' + nf(tw * 25.4, 1) + ' x ' + nf(th * 25.4, 1) + ' mm)'));
      out.push(kv('Page count', nf(pages, 0) + (pages < 79 ? '  (below 79 pages KDP prints a flat spine)' : '')));
      out.push(kv('Paper', (v.paper || 'White') + ' at ' + nf(perPage, 6) + ' in per page'));
      out.push(kv('Spine width', nf(spine, 4) + ' in (' + nf(spine * 25.4, 2) + ' mm)'));
      out.push(kv('Bleed', bleed ? '0.125 in on all sides' : 'none - your cover must be exact trim size'));
      out.push('');
      out.push(sub('FULL COVER FILE'));
      out.push(kv('Width', nf(fullW, 3) + ' in  (' + nf(fullW * 25.4, 2) + ' mm)'));
      out.push(kv('Height', nf(fullH, 3) + ' in  (' + nf(fullH * 25.4, 2) + ' mm)'));
      out.push(kv('At 300 dpi', nf(Math.round(fullW * 300), 0) + ' x ' + nf(Math.round(fullH * 300), 0) + ' px'));
      out.push(kv('Safe margin from trim', nf(safe, 2) + ' in (' + nf(safe * 25.4, 1) + ' mm)'));
      out.push(kv('Spine text allowed', pages >= 79 ? 'yes, above 79 pages' : 'no - keep the spine blank'));
      out.push(kv('File format', 'PDF, CMYK or RGB, flattened, fonts embedded'));
      out.push('');
      out.push(sub('PANEL MAP (left to right)'));
      const x0 = bleed;
      out.push('  ' + kv('Back cover', nf(x0, 3) + ' to ' + nf(x0 + tw, 3) + ' in', 16));
      out.push('  ' + kv('Spine', nf(x0 + tw, 3) + ' to ' + nf(x0 + tw + spine, 3) + ' in', 16));
      out.push('  ' + kv('Front cover', nf(x0 + tw + spine, 3) + ' to ' + nf(x0 + tw * 2 + spine, 3) + ' in', 16));
      out.push('  ' + kv('Trim box', nf(bleed, 3) + ' in from each outer edge', 16));
      out.push('');
      out.push(sub('SPINE WIDTH REFERENCE'));
      [60, 100, 150, 200, 300, 400, 500].forEach((p) => {
        out.push('  ' + kv(p + ' pages', nf(p * perPage, 4) + ' in (' + nf(p * perPage * 25.4, 2) + ' mm)', 12));
      });
      out.push('');
      out.push(sub('PRE-FLIGHT CHECKS'));
      out.push('  Keep all text and logos at least ' + nf(safe, 2) + ' in inside the trim line.');
      out.push('  Barcode zone: leave ' + nf(2, 0) + ' x ' + nf(1.2, 1) + ' in clear in the bottom-right of the back cover.');
      out.push('  Spine text must be vertical and centred; keep 0.0625 in clear of the spine folds.');
      out.push('  Use sRGB or CMYK consistently - do not mix colour spaces in one file.');
      out.push('  Re-check the spine if you change page count after proofing: ' + nf(perPage * 10, 3) + ' in shifts per 10 pages.');
      out.push('');
      out.push('Formula: width = 2 x trim width + spine + bleed; height = trim height + bleed. Spine = pages x paper thickness.');
      return out.join('\n');
    }
  });

  /* ================================================================
     56. KenKen Generator (Calcudoku)
     ================================================================ */
  add({
    id: 'kenken-generator-calcudoku',
    name: 'KenKen Generator (Calcudoku)',
    group: 'General Tools',
    desc: 'Generate a KenKen Latin square with arithmetic cages and its solution.',
    fields: [
      { k: 'size', l: 'Grid size', t: 'number', v: '4' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'kenken-4' },
      { k: 'maxcage', l: 'Max cage size', t: 'number', v: '3' }
    ],
    run(v) {
      const n = Math.round(clampN(v.size, 3, 6, 4));
      const maxCage = Math.round(clampN(v.maxcage, 2, 5, 3));
      const r = rngOf(String(v.seed || 'kenken') + n);
      const out = [head('KENKEN ' + n + 'x' + n)];
      const rowsIdx = shuffle([0, 1, 2, 3, 4, 5].slice(0, n), r);
      const colsIdx = shuffle([0, 1, 2, 3, 4, 5].slice(0, n), r);
      const digs = shuffle([1, 2, 3, 4, 5, 6].slice(0, n), r);
      const sol = [];
      for (let i = 0; i < n; i++) {
        sol.push([]);
        for (let j = 0; j < n; j++) sol[i].push(digs[(rowsIdx[i] + colsIdx[j]) % n]);
      }
      const assigned = [];
      for (let i = 0; i < n; i++) { assigned.push([]); for (let j = 0; j < n; j++) assigned[i].push(-1); }
      const cages = [];
      const order = shuffle((() => { const a = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) a.push([i, j]); return a; })(), r);
      order.forEach((cell) => {
        const [i, j] = cell;
        if (assigned[i][j] >= 0) return;
        const target = 1 + Math.floor(r() * maxCage);
        const group = [[i, j]];
        assigned[i][j] = cages.length;
        for (let step = 1; step < target; step++) {
          const frontier = [];
          group.forEach(([ci, cj]) => {
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => {
              const ni = ci + di, nj = cj + dj;
              if (ni >= 0 && nj >= 0 && ni < n && nj < n && assigned[ni][nj] < 0) frontier.push([ni, nj]);
            });
          });
          if (!frontier.length) break;
          const pick = frontier[Math.floor(r() * frontier.length) % frontier.length];
          assigned[pick[0]][pick[1]] = cages.length;
          group.push(pick);
        }
        cages.push(group);
      });
      const ops = cages.map((g) => {
        const vals = g.map(([i, j]) => sol[i][j]);
        if (g.length === 1) return { op: '', res: vals[0], vals };
        const sum = vals.reduce((a, b) => a + b, 0);
        const prod = vals.reduce((a, b) => a * b, 1);
        const hi = Math.max.apply(null, vals), lo = Math.min.apply(null, vals);
        const divOk = vals.slice().sort((a, b) => b - a).every((x, idx, arr) => idx === 0 || arr[idx - 1] % x === 0 || x === arr[idx - 1]);
        const choice = [];
        choice.push({ op: '+', res: sum });
        if (g.length > 2) choice.push({ op: 'x', res: prod });
        if (g.length === 2) {
          choice.push({ op: '-', res: hi - lo });
          if (divOk && lo > 0 && hi % lo === 0) choice.push({ op: '/', res: hi / lo });
        }
        return choice[Math.floor(r() * choice.length) % choice.length];
      });
      const label = (k) => String.fromCharCode(65 + (k % 26)) + (k >= 26 ? Math.floor(k / 26) : '');
      out.push(kv('Seed', String(v.seed || 'kenken')));
      out.push(kv('Cages', cages.length + ', sizes ' + cages.map((g) => g.length).join('/')));
      out.push(kv('Operations', 'each row and column uses 1-' + n + ' exactly once'));
      out.push('');
      out.push(sub('PUZZLE (cage letter + operation + target)'));
      for (let i = 0; i < n; i++) {
        let line = '  ';
        for (let j = 0; j < n; j++) line += (label(assigned[i][j]) + ops[assigned[i][j]].op + String(ops[assigned[i][j]].res)).padEnd(7);
        out.push(line.replace(/\s+$/, ''));
      }
      out.push('');
      out.push(sub('CAGES'));
      cages.forEach((g, k) => {
        const o = ops[k];
        out.push('  ' + kv(label(k), (o.op ? '(' + g.length + ' cells) ' + o.op + ' = ' + o.res : 'given ' + o.res) + '  cells ' + g.map(([i, j]) => 'r' + (i + 1) + 'c' + (j + 1)).join(' '), 6));
      });
      out.push('');
      out.push(sub('SOLUTION'));
      sol.forEach((row) => out.push('  ' + row.join(' ')));
      out.push('');
      out.push(sub('HOW TO START'));
      out.push('  Single-cell cages are free numbers - fill them first.');
      out.push('  In a ' + n + 'x' + n + ' grid, digits are 1-' + n + '; a two-cell + cage must be two distinct values.');
      out.push('  Use row/column elimination exactly like Sudoku once a few cells are fixed.');
      out.push('');
      out.push('Cages and operations match this solution, but uniqueness is not machine-verified. If you need a single-solution puzzle, run it through a KenKen solver.');
      return out.join('\n');
    }
  });

  /* ================================================================
     57. Keyboard Tester
     ================================================================ */
  add({
    id: 'keyboard-tester',
    name: 'Keyboard Tester',
    group: 'General Tools',
    desc: 'Plan a full key check, log the keys you list and get diagnostics for missed presses.',
    fields: [
      { k: 'layout', l: 'Layout', t: 'select', v: 'Full 104-key (ANSI)', opts: ['Full 104-key (ANSI)', 'Tenkeyless 87-key', '60% compact', '75% compact', 'ISO 105-key'], o: ['Full 104-key (ANSI)', 'Tenkeyless 87-key', '60% compact', '75% compact', 'ISO 105-key'] },
      { k: 'switch', l: 'Switch type', t: 'select', v: 'Mechanical', opts: ['Mechanical', 'Membrane', 'Optical', 'Topre / electrocapacitive'], o: ['Mechanical', 'Membrane', 'Optical', 'Topre / electrocapacitive'] },
      { k: 'keys', l: 'Keys you pressed (comma separated)', t: 'textarea', v: 'a,b,c,d,e,space,shift,enter,backspace,tab' }
    ],
    run(v) {
      const layout = v.layout || 'Full 104-key (ANSI)';
      const TOTAL = { 'Full 104-key (ANSI)': 104, 'Tenkeyless 87-key': 87, '60% compact': 61, '75% compact': 84, 'ISO 105-key': 105 };
      const total = TOTAL[layout] || 104;
      const pressed = itemsList(v.keys).map((k) => k.toLowerCase());
      const uniq = [];
      pressed.forEach((k) => { if (uniq.indexOf(k) < 0) uniq.push(k); });
      const known = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z',
        '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'space', 'enter', 'tab', 'backspace', 'escape', 'shift', 'ctrl', 'alt', 'win', 'caps', 'menu',
        'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12', 'print', 'scroll', 'pause', 'insert', 'home', 'pageup', 'delete', 'end', 'pagedown',
        'up', 'down', 'left', 'right', 'num0', 'num1', 'num2', 'num3', 'num4', 'num5', 'num6', 'num7', 'num8', 'num9', 'numlock', 'divide', 'multiply', 'subtract', 'add', 'decimal', 'apps'];
      const good = uniq.filter((k) => known.indexOf(k) >= 0);
      const odd = uniq.filter((k) => known.indexOf(k) < 0);
      const out = [head('KEYBOARD TEST PLAN')];
      out.push(kv('Layout', layout));
      out.push(kv('Switch type', v.switch || 'Mechanical'));
      out.push(kv('Total keys', nf(total, 0)));
      out.push(kv('Keys logged', uniq.length));
      out.push(kv('Coverage logged', pct(uniq.length / total, 1) + '  ' + bar(uniq.length / total)));
      out.push('');
      out.push(sub('LOGGED KEYS'));
      out.push('  Recognised: ' + (good.length ? good.join(' ') : 'none yet'));
      out.push('  Not recognised: ' + (odd.length ? odd.join(' ') : 'none'));
      out.push('');
      out.push(sub('TEST ROUTINE'));
      out.push('  1. Open a plain text editor so every key shows a character or moves the caret.');
      out.push('  2. Type the alphabet in order, watching for a key that needs a hard press.');
      out.push('  3. Test modifiers in pairs: Shift+A, Ctrl+S, Alt+Tab, Win+D.');
      out.push('  4. Test the ' + (total > 90 ? 'numpad and F-row' : 'function row behind the Fn key') + ' separately.');
      out.push('  5. Hold Shift and press each letter - ghosting shows up as missing or extra characters.');
      out.push('  6. Press and hold a key: key repeat should be even, with no stutter or double input.');
      out.push('');
      out.push(sub('DIAGNOSTICS BY SYMPTOM'));
      out.push(tab([
        ['Symptom', 'Likely cause', 'Fix'],
        ['One key never works', 'switch or trace', 'swap the switch, then test the pad with a multimeter'],
        ['Key repeats double letters', 'switch chatter', 'replace the switch or add a debounce delay'],
        ['Whole row dead', 'matrix row trace', 'check the row diode and solder joints'],
        ['Keys work, modifiers do not', 'ground or controller', 're-seat the ribbon cable'],
        ['Ghosting when 3+ keys held', 'no NKRO / diodes', 'use PS/2 or a keyboard with NKRO']
      ], [-26, -20, -34]));
      out.push('');
      out.push(sub('OS-LEVEL TEST COMMANDS'));
      out.push('  Linux  : xev | grep keycode      (shows every press)');
      out.push('  Linux  : sudo evtest /dev/input/event3   (raw scancodes)');
      out.push('  Windows: use the on-screen keyboard in Settings > Accessibility to highlight presses');
      out.push('  macOS  : Keyboard Viewer from the Input menu');
      out.push('');
      out.push('A browser cannot read your key presses from this panel, so test in a text editor and log what you pressed here.');
      return out.join('\n');
    }
  });

  /* ================================================================
     58. Killer Sudoku Generator
     ================================================================ */
  add({
    id: 'killer-sudoku-generator',
    name: 'Killer Sudoku Generator',
    group: 'General Tools',
    desc: 'Generate a 9x9 Killer Sudoku cage layout, sums and the completed grid.',
    fields: [
      { k: 'seed', l: 'Seed', t: 'text', v: 'killer-9' },
      { k: 'maxcage', l: 'Max cage size', t: 'number', v: '4' },
      { k: 'style', l: 'Cage style', t: 'select', v: 'Balanced', opts: ['Balanced', 'Many small cages', 'Few large cages'], o: ['Balanced', 'Many small cages', 'Few large cages'] }
    ],
    run(v) {
      const maxCage = Math.round(clampN(v.maxcage, 2, 6, 4));
      const style = v.style || 'Balanced';
      const sizeBias = style === 'Many small cages' ? 0.55 : style === 'Few large cages' ? 0.9 : 0.72;
      const r = rngOf(String(v.seed || 'killer') + maxCage + style);
      const out = [head('KILLER SUDOKU')];
      const bands = shuffle([0, 1, 2], r), stacks = shuffle([0, 1, 2], r);
      const rowsIn = [shuffle([0, 1, 2], r), shuffle([0, 1, 2], r), shuffle([0, 1, 2], r)];
      const colsIn = [shuffle([0, 1, 2], r), shuffle([0, 1, 2], r), shuffle([0, 1, 2], r)];
      const digs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r);
      const sol = [];
      for (let br = 0; br < 3; br++) {
        for (let ir = 0; ir < 3; ir++) {
          const row = [];
          const baseR = bands[br] * 3 + rowsIn[bands[br]][ir];
          for (let bs = 0; bs < 3; bs++) {
            for (let ic = 0; ic < 3; ic++) {
              const baseC = stacks[bs] * 3 + colsIn[stacks[bs]][ic];
              row.push(digs[(baseR * 3 + Math.floor(baseR / 3) + baseC) % 9]);
            }
          }
          sol.push(row);
        }
      }
      const assigned = [];
      for (let i = 0; i < 9; i++) { assigned.push([]); for (let j = 0; j < 9; j++) assigned[i].push(-1); }
      const cages = [];
      const cells = [];
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) cells.push([i, j]);
      shuffle(cells, r).forEach(([i, j]) => {
        if (assigned[i][j] >= 0) return;
        const target = 1 + Math.floor(r() * maxCage * sizeBias + r() * 1.2);
        const group = [[i, j]];
        assigned[i][j] = cages.length;
        for (let step = 1; step < target; step++) {
          const frontier = [];
          group.forEach(([ci, cj]) => {
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([di, dj]) => {
              const ni = ci + di, nj = cj + dj;
              if (ni >= 0 && ni < 9 && nj >= 0 && nj < 9 && assigned[ni][nj] < 0) frontier.push([ni, nj]);
            });
          });
          if (!frontier.length) break;
          const pick = frontier[Math.floor(r() * frontier.length) % frontier.length];
          if (group.some(([gi, gj]) => gi === pick[0] && gj === pick[1])) continue;
          assigned[pick[0]][pick[1]] = cages.length;
          group.push(pick);
        }
        cages.push(group);
      });
      const sums = cages.map((g) => g.reduce((a, [i, j]) => a + sol[i][j], 0));
      const label = (k) => {
        const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
        return letters.charAt(k % letters.length) + (k >= letters.length ? Math.floor(k / letters.length) : '');
      };
      out.push(kv('Seed', String(v.seed || 'killer-9')));
      out.push(kv('Style', style + ', max ' + maxCage + ' cells'));
      out.push(kv('Cages', cages.length + ' (average ' + nf(81 / cages.length, 1) + ' cells)'));
      out.push(kv('Total of all sums', nf(sums.reduce((a, b) => a + b, 0), 0) + ' (must be 405 for 9x9)'));
      out.push('');
      out.push(sub('CAGE MAP'));
      for (let i = 0; i < 9; i++) {
        let line = '  ';
        for (let j = 0; j < 9; j++) line += label(assigned[i][j]).padStart(3);
        out.push(line);
      }
      out.push('');
      out.push(sub('CAGES AND SUMS'));
      const rowsOut = [];
      cages.forEach((g, k) => {
        rowsOut.push(label(k) + ' = ' + sums[k] + '  [' + g.length + ']  ' + g.map(([i, j]) => 'r' + (i + 1) + 'c' + (j + 1)).join(' '));
      });
      out.push(rowsOut.join('\n'));
      out.push('');
      out.push(sub('SOLUTION GRID'));
      for (let i = 0; i < 9; i++) {
        let line = '  ';
        for (let j = 0; j < 9; j++) {
          line += sol[i][j] + (j % 3 === 2 && j < 8 ? ' | ' : ' ');
        }
        out.push(line.replace(/\s+$/, ''));
        if (i % 3 === 2 && i < 8) out.push('  ' + '-'.repeat(29));
      }
      out.push('');
      out.push(sub('SOLVING NOTES'));
      out.push('  Rows, columns and 3x3 boxes each contain 1-9 exactly once, and digits never repeat inside a cage.');
      out.push('  Start with small cages: a 2-cell cage summing 17 must be {8,9}, a 3-cell summing 6 must be {1,2,3}.');
      out.push('  A 1-cell cage is a given digit - place those before anything else.');
      out.push('  Every row and column totals 45, so a row with one cage left lets you subtract.');
      out.push('');
      out.push('Cage sums match this completed grid, but uniqueness is not proven. For publication, verify with a Killer Sudoku solver and remove redundant givens.');
      return out.join('\n');
    }
  });

  /* ================================================================
     59. Knot Tying Reference Tool
     ================================================================ */
  const KNOTS = {
    Bowline: { use: 'Fixed loop that will not slip under load', strength: 0.75, steps: ['Make a small loop in the standing part, with the tail on top.', 'Pass the working end up through the loop.', 'Go around behind the standing part.', 'Come back down through the loop and tighten.'], warn: 'Not for critical life-safety unless backed up; the tail must exit inside the loop.' },
    'Clove hitch': { use: 'Quick attachment to a post or rail', strength: 0.6, steps: ['Wrap the working end around the object.', 'Cross over the standing part and wrap again.', 'Tuck the end under the second wrap.', 'Pull both ends to seat it.'], warn: 'Slips under variable load - add two half hitches for anything permanent.' },
    'Figure-eight follow-through': { use: 'Tie into a harness - the climbing standard', strength: 0.8, steps: ['Tie a loose figure-eight near the end.', 'Pass the tail through the attachment point.', 'Retrace the whole knot back through itself.', 'Dress it flat and leave a fist-length tail.'], warn: 'Dressing matters: crossed strands can cut strength by 30%.' },
    'Double fisherman': { use: 'Joining two ropes of similar diameter', strength: 0.7, steps: ['Overlap the two ends by 30 cm.', 'Wrap each end twice around the other rope.', 'Pass each end back through its own wraps.', 'Pull the two knots together.'], warn: 'Hard to untie after loading.' },
    'Trucker hitch': { use: 'Mechanical advantage for cinching loads', strength: 0.65, steps: ['Anchor one end to the trailer.', 'Make a loop in the standing part and pass the working end around the anchor.', 'Go through the loop to form a 2:1 purchase.', 'Pull tight and secure with two half hitches.'], warn: 'Never use on a rope that is already at its limit.' },
    'Sheet bend': { use: 'Joining two ropes of different sizes', strength: 0.55, steps: ['Form a bight in the thicker rope.', 'Pass the thinner rope up through the bight.', 'Go around both legs of the bight.', 'Tuck under itself and tighten.'], warn: 'Direction matters: the tail should exit on the same side as the bight.' },
    'Prusik': { use: 'Friction hitch that grips under load', strength: 0.6, steps: ['Use a loop of cord thinner than the main rope.', 'Wrap it around the rope three times.', 'Pass the loop through itself.', 'Dress the wraps side by side.'], warn: 'Three wraps minimum; four on slick or wet rope.' },
    'Palomar': { use: 'Strong terminal knot for hooks and swivels', strength: 0.9, steps: ['Double 15 cm of line through the eye.', 'Tie a loose overhand with the doubled line.', 'Pass the loop over the hook.', 'Wet and pull the tag and standing line evenly.'], warn: 'Best with braid; check the eye is not cut by the loop.' }
  };
  add({
    id: 'knot-tying-reference-tool',
    name: 'Knot Tying Reference Tool',
    group: 'General Tools',
    desc: 'Step-by-step knot instructions with strength retention, rope length and warnings.',
    fields: [
      { k: 'knot', l: 'Knot', t: 'select', v: 'Bowline', opts: Object.keys(KNOTS), o: Object.keys(KNOTS) },
      { k: 'rope', l: 'Rope diameter (mm)', t: 'number', v: '10' },
      { k: 'length', l: 'Rope length you have (m)', t: 'number', v: '30' },
      { k: 'load', l: 'Expected load (kg)', t: 'number', v: '150' }
    ],
    run(v) {
      const name = KNOTS[v.knot] ? v.knot : 'Bowline';
      const k = KNOTS[name];
      const dia = clampN(v.rope, 2, 40, 10);
      const len = clampN(v.length, 0.5, 1000, 30);
      const load = clampN(v.load, 0, 100000, 150);
      const safe = load / Math.max(0.05, k.strength);
      const tail = Math.max(0.1, dia * 10 / 1000);
      const out = [];
      out.push(head('KNOT REFERENCE: ' + name.toUpperCase()));
      out.push(kv('Best for', k.use));
      out.push(kv('Rope', nf(dia, 1) + ' mm, ' + nf(len, 1) + ' m available'));
      out.push('');
      out.push(sub('STEPS'));
      k.steps.forEach((s, i) => out.push('  ' + (i + 1) + '. ' + s));
      out.push('');
      out.push(sub('NUMBERS'));
      out.push(kv('Strength retained', pct(k.strength, 0) + ' of rope rating'));
      out.push(kv('Rope needed to hold ' + nf(load, 0) + ' kg', nf(safe, 0) + ' kg minimum breaking strength'));
      out.push(kv('Tail to leave', nf(tail * 100, 0) + ' cm minimum (10 diameters)'));
      out.push(kv('Rope used by the knot', nf(dia * 12 / 1000, 2) + ' m roughly'));
      out.push(kv('Working length after knot', nf(Math.max(0, len - dia * 12 / 1000), 1) + ' m'));
      out.push('');
      out.push(sub('CARE'));
      out.push('  ' + k.warn);
      out.push('  Wet rope loses about 15-20% strength; knot it wet and re-tension.');
      out.push('  Radius of the object matters: a bend tighter than 2x rope diameter loses another 20%.');
      out.push('  Inspect for glazing, cuts and core show-through before every load.');
      out.push('');
      out.push(sub('OTHER KNOTS'));
      Object.keys(KNOTS).forEach((n2) => {
        if (n2 === name) return;
        out.push('  ' + kv(n2, pct(KNOTS[n2].strength, 0) + ' strength - ' + KNOTS[n2].use, 22));
      });
      out.push('');
      out.push('Strength figures are typical test averages, not guarantees. For life-safety use a certified system and trained instruction.');
      return out.join('\n');
    }
  });

  /* ================================================================
     60. Laundry Detergent Dosage Calculator
     ================================================================ */
  add({
    id: 'laundry-detergent-dosage-calculator',
    name: 'Laundry Detergent Dosage Calculator',
    group: 'General Tools',
    desc: 'Get a detergent dose in millilitres and caps from load size, soil and water hardness.',
    fields: [
      { k: 'kg', l: 'Load weight (kg)', t: 'number', v: '5' },
      { k: 'machine', l: 'Machine', t: 'select', v: 'Front loader', opts: ['Front loader', 'Top loader', 'Hand wash'], o: ['Front loader', 'Top loader', 'Hand wash'] },
      { k: 'soil', l: 'Soil level', t: 'select', v: 'Normal', opts: ['Light', 'Normal', 'Heavy', 'Very heavy'], o: ['Light', 'Normal', 'Heavy', 'Very heavy'] },
      { k: 'hard', l: 'Water hardness', t: 'select', v: 'Medium (120-180 ppm)', opts: ['Soft (0-60 ppm)', 'Medium (120-180 ppm)', 'Hard (180-300 ppm)', 'Very hard (300+ ppm)'], o: ['Soft (0-60 ppm)', 'Medium (120-180 ppm)', 'Hard (180-300 ppm)', 'Very hard (300+ ppm)'] },
      { k: 'type', l: 'Detergent', t: 'select', v: 'Liquid, concentrated', opts: ['Liquid, concentrated', 'Liquid, standard', 'Powder', 'Pods'], o: ['Liquid, concentrated', 'Liquid, standard', 'Powder', 'Pods'] },
      { k: 'price', l: 'Price per litre / kg', t: 'number', v: '320' }
    ],
    run(v) {
      const kg = clampN(v.kg, 0.5, 25, 5);
      const MACH = { 'Front loader': 22, 'Top loader': 34, 'Hand wash': 14 };
      const SOIL = { 'Light': 0.85, 'Normal': 1, 'Heavy': 1.2, 'Very heavy': 1.4 };
      const HARD = { 'Soft (0-60 ppm)': 0.9, 'Medium (120-180 ppm)': 1, 'Hard (180-300 ppm)': 1.15, 'Very hard (300+ ppm)': 1.3 };
      const TYPE = { 'Liquid, concentrated': 0.75, 'Liquid, standard': 1, 'Powder': 1.1, 'Pods': 0 };
      const base = MACH[v.machine] || 22;
      const soil = SOIL[v.soil] || 1;
      const hard = HARD[v.hard] || 1;
      const typeF = TYPE[v.type] != null ? TYPE[v.type] : 1;
      const isPods = v.type === 'Pods';
      const ml = isPods ? 0 : base * (kg / 5) * soil * hard * typeF;
      const capMl = 40;
      const caps = ml / capMl;
      const price = clampN(v.price, 0, 100000, 320);
      const out = [head('DETERGENT DOSE')];
      out.push(kv('Load', nf(kg, 1) + ' kg (' + nf(kg * 2.20462, 1) + ' lb)'));
      out.push(kv('Machine', v.machine || 'Front loader'));
      out.push(kv('Soil level', (v.soil || 'Normal') + ' x' + nf(soil, 2)));
      out.push(kv('Water hardness', (v.hard || 'Medium') + ' x' + nf(hard, 2)));
      out.push(kv('Detergent type', (v.type || 'Liquid, concentrated') + ' x' + nf(typeF, 2)));
      out.push('');
      out.push(sub('DOSE'));
      if (isPods) {
        out.push(kv('Pods', nf(kg <= 5 ? 1 : 2, 0) + ' pod(s) for ' + nf(kg, 1) + ' kg'));
        out.push(kv('Extra for heavy soil', 'do not add a second pod - use a pre-treatment spray instead'));
        out.push(kv('Placement', 'toss the pod into the drum first, clothes on top'));
      } else {
        out.push(kv('Detergent', nf(ml, 0) + ' ml'));
        out.push(kv('In capfuls (40 ml)', nf(caps, 1) + ' cap(s)'));
        out.push(kv('In tablespoons (15 ml)', nf(ml / 15, 1)));
        out.push(kv('Prewash dose', nf(ml * 0.3, 0) + ' ml if heavily soiled'));
      }
      out.push(kv('Cost per load', money(safeDiv(ml, 1000, 0) * price, 'Rs ')));
      out.push(kv('Loads per litre', isPods ? 'not applicable' : nf(safeDiv(1000, ml, 0), 0)));
      out.push('');
      out.push(sub('ADJUSTMENTS TABLE'));
      const rows = [['Situation', 'Change']];
      rows.push(['Lightly worn clothes', '-15%']);
      rows.push(['Workout clothes / sweat', '+10%']);
      rows.push(['Hard water', '+15%']);
      rows.push(['Very hard water', '+30%']);
      rows.push(['Stains you can see', 'pretreat, do not overdose']);
      rows.push(['Half load', '-40%, keep the water level matched']);
      rows.push(['Front loader', 'never above the max line - excess foam damages bearings']);
      out.push(tab(rows, [-30, -34]));
      out.push('');
      out.push(sub('RULES THAT PREVENT PROBLEMS'));
      out.push('  Too much detergent: residue, stiff towels, smells, and mould on the door seal.');
      out.push('  Too little: grey whites and body-oil build-up over months.');
      out.push('  Fill the drum loosely - clothes need room to tumble; never pack a front loader.');
      out.push('  Run a hot maintenance wash monthly to clear buildup.');
      out.push('  Use half the dose for technical fabrics and wool; use a wool-specific detergent.');
      out.push('');
      out.push('Doses are based on typical label guidance for a 5 kg load at 40 C. Bottle concentrations vary, so check the label once and scale from here.');
      return out.join('\n');
    }
  });

  /* ================================================================
     61. Laundry Symbols Guide
     ================================================================ */
  add({
    id: 'laundry-symbols-guide',
    name: 'Laundry Symbols Guide',
    group: 'General Tools',
    desc: 'Decode care-label symbols and get a full wash routine for one fabric type.',
    fields: [
      { k: 'fabric', l: 'Fabric / item', t: 'select', v: 'Cotton', opts: ['Cotton', 'Linen', 'Wool', 'Silk', 'Polyester', 'Denim', 'Viscose / rayon', 'Elastane blend'], o: ['Cotton', 'Linen', 'Wool', 'Silk', 'Polyester', 'Denim', 'Viscose / rayon', 'Elastane blend'] },
      { k: 'search', l: 'Look up a symbol (name)', t: 'text', v: 'triangle' }
    ],
    run(v) {
      const FAB = {
        Cotton: { wash: '40 C normal', bleach: 'oxygen bleach ok', dry: 'tumble medium', iron: 'high 200 C', dryclean: 'any solvent', note: 'Shrinks 3-5% on the first hot wash - wash cold to keep fit.' },
        Linen: { wash: '40 C gentle', bleach: 'oxygen only', dry: 'line dry, tumble low', iron: 'high 230 C damp', dryclean: 'any solvent', note: 'Creases are the fibre; iron while damp for a crisp finish.' },
        Wool: { wash: '30 C wool cycle', bleach: 'no bleach', dry: 'flat dry, never tumble', iron: 'low 110 C with cloth', dryclean: 'P perchloroethylene', note: 'Agitation plus heat equals felt. Use a wool detergent and no fabric softener.' },
        Silk: { wash: '30 C hand wash', bleach: 'no bleach', dry: 'line dry in shade', iron: 'low 110 C reverse side', dryclean: 'P dry clean only', note: 'Never wring; roll in a towel and dry flat away from sun.' },
        Polyester: { wash: '40 C normal', bleach: 'oxygen only', dry: 'tumble low', iron: 'low 110 C', dryclean: 'any solvent', note: 'Holds odour - wash inside out and skip softener.' },
        Denim: { wash: '30 C inside out', bleach: 'no bleach', dry: 'line dry', iron: 'medium 150 C', dryclean: 'rarely needed', note: 'Wash rarely, cold, inside out to keep the indigo.' },
        'Viscose / rayon': { wash: '30 C gentle', bleach: 'no bleach', dry: 'flat dry', iron: 'low 110 C damp', dryclean: 'P dry clean', note: 'Loses up to 50% strength when wet - never hang soaking.' },
        'Elastane blend': { wash: '30 C gentle', bleach: 'no bleach', dry: 'line dry', iron: 'low 110 C', dryclean: 'P', note: 'Heat and chlorine kill stretch; keep away from the dryer.' }
      };
      const SYM = [
        { keys: ['tub', 'wash', 'bucket'], sym: 'Washtub', meaning: 'Machine wash; the number inside is the max temperature in C. Dots below mean reduced agitation.' },
        { keys: ['hand', 'handwash'], sym: 'Hand in tub', meaning: 'Hand wash only, max 40 C, no machine agitation.' },
        { keys: ['crossed tub', 'do not wash'], sym: 'Tub with X', meaning: 'Do not wash - dry clean only.' },
        { keys: ['triangle', 'bleach'], sym: 'Triangle', meaning: 'Bleach allowed. Empty triangle = any bleach; stripes = oxygen only; X = no bleach.' },
        { keys: ['square', 'dry', 'tumble'], sym: 'Square with circle', meaning: 'Tumble dry. One dot = low heat, two = medium, three = high, X = do not tumble.' },
        { keys: ['line', 'hang'], sym: 'Square with line', meaning: 'Line dry. Curved line = dry in shade; two lines = drip dry.' },
        { keys: ['iron'], sym: 'Iron', meaning: 'Ironing allowed. One dot = 110 C, two = 150 C, three = 200 C, X = do not iron.' },
        { keys: ['circle', 'dryclean', 'dry clean'], sym: 'Circle', meaning: 'Dry clean. Letter inside gives the solvent: P = perchloroethylene, F = hydrocarbons, W = wet clean.' },
        { keys: ['x', 'crossed'], sym: 'Crossed symbol', meaning: 'Never do what the symbol shows - crossed triangle means no bleach.' }
      ];
      const fabric = FAB[v.fabric] ? v.fabric : 'Cotton';
      const f = FAB[fabric];
      const q = String(v.search || '').toLowerCase().trim();
      const out = [head('LAUNDRY SYMBOLS')];
      out.push(kv('Item', fabric));
      out.push('');
      out.push(sub('CARE ROUTINE'));
      out.push(kv('Wash', f.wash));
      out.push(kv('Bleach', f.bleach));
      out.push(kv('Dry', f.dry));
      out.push(kv('Iron', f.iron));
      out.push(kv('Dry clean', f.dryclean));
      out.push('  ' + f.note);
      out.push('');
      out.push(sub('SYMBOL CHEAT SHEET'));
      SYM.forEach((s) => out.push('  ' + kv(s.sym, s.meaning, 18)));
      if (q) {
        const hit = SYM.find((s) => s.keys.some((k) => q.indexOf(k) >= 0) || s.sym.toLowerCase().indexOf(q) >= 0);
        out.push('');
        out.push(sub('YOUR LOOKUP: "' + String(v.search) + '"'));
        if (hit) {
          out.push('  ' + hit.sym + ': ' + hit.meaning);
        } else {
          out.push('  No symbol matched. Try: tub, triangle, square, iron, circle, line, hand.');
        }
      }
      out.push('');
      out.push(sub('ORDER OF OPERATIONS'));
      out.push('  1. Sort by colour and fabric weight.');
      out.push('  2. Empty pockets, close zips, turn prints inside out.');
      out.push('  3. Treat stains before washing - cold water for protein stains.');
      out.push('  4. Wash at the lowest temperature the label allows.');
      out.push('  5. Air dry when you can; it is the single biggest way to make clothes last.');
      out.push('');
      out.push('Symbol meanings follow ISO 3758 / GINETEX. The number in the tub is the maximum temperature, not the recommended one.');
      return out.join('\n');
    }
  });

  /* ================================================================
     62. Lawn Fertilizer Calculator
     ================================================================ */
  add({
    id: 'lawn-fertilizer-calculator',
    name: 'Lawn Fertilizer Calculator',
    group: 'General Tools',
    desc: 'Product weight, bag count and a season schedule for a lawn nitrogen target.',
    fields: [
      { k: 'area', l: 'Lawn area (sq ft)', t: 'number', v: '5000' },
      { k: 'n', l: 'Nitrogen per application (lb N / 1000 sq ft)', t: 'number', v: '0.75' },
      { k: 'npk', l: 'Product analysis', t: 'text', v: '24-0-11' },
      { k: 'bag', l: 'Bag weight (lb)', t: 'number', v: '50' },
      { k: 'apps', l: 'Applications per year', t: 'number', v: '4' },
      { k: 'price', l: 'Price per bag', t: 'number', v: '2200' }
    ],
    run(v) {
      const area = clampN(v.area, 50, 1e6, 5000);
      const nRate = clampN(v.n, 0.05, 2, 0.75);
      const parts = String(v.npk || '24-0-11').split(/[^0-9.]+/).filter(Boolean).map(Number);
      const N = parts[0] || 0, P = parts[1] || 0, K = parts[2] || 0;
      const bag = clampN(v.bag, 1, 2000, 50);
      const apps = Math.round(clampN(v.apps, 1, 8, 4));
      const price = clampN(v.price, 0, 1e7, 2200);
      const out = [head('LAWN FERTILIZER PLAN')];
      if (!(N > 0)) {
        out.push('The first number of the analysis must be above zero. Example: 24-0-11 or 10-10-10.');
        return out.join('\n');
      }
      const nTotal = nRate * area / 1000;
      const product = nTotal / (N / 100);
      const bags = Math.ceil(product / bag);
      const annualN = nTotal * apps;
      const annualProduct = product * apps;
      out.push(kv('Lawn', nf(area, 0) + ' sq ft (' + nf(area / 4356, 2) + ' x 1000 sq ft units)'));
      out.push(kv('Analysis', N + '-' + P + '-' + K));
      out.push('');
      out.push(sub('PER APPLICATION'));
      out.push(kv('Nitrogen needed', nf(nTotal, 2) + ' lb N'));
      out.push(kv('Product needed', nf(product, 1) + ' lb (' + nf(product * 0.4536, 1) + ' kg)'));
      out.push(kv('Bags of ' + nf(bag, 0) + ' lb', nf(bags, 0) + ' (' + nf(bags * bag, 0) + ' lb bought)'));
      out.push(kv('Cost this round', 'Rs ' + nf(bags * price, 0)));
      out.push(kv('Per 1000 sq ft', nf(product / (area / 1000), 2) + ' lb product'));
      out.push(kv('P and K delivered', nf(product * P / 100, 2) + ' lb P2O5, ' + nf(product * K / 100, 2) + ' lb K2O'));
      out.push('');
      out.push(sub('SEASON TOTAL'));
      out.push(kv('Applications', nf(apps, 0)));
      out.push(kv('Annual nitrogen', nf(annualN, 1) + ' lb (' + nf(annualN / (area / 1000), 2) + ' lb per 1000 sq ft)'));
      out.push(kv('Annual product', nf(annualProduct, 1) + ' lb = ' + nf(Math.ceil(annualProduct / bag), 0) + ' bags'));
      out.push(kv('Annual spend', 'Rs ' + nf(Math.ceil(annualProduct / bag) * price, 0)));
      out.push(kv('Nitrogen intensity', annualN / (area / 1000) > 4 ? 'high - split into more applications' : 'normal for a maintained lawn'));
      out.push('');
      out.push(sub('CALENDAR (northern hemisphere, temperate)'));
      const sched = [
        ['Early spring', '0.5-0.75 lb N', 'wake-up feed after the last frost'],
        ['Late spring', '0.75 lb N', 'main growth push'],
        ['Early autumn', '0.75-1 lb N', 'the most important feed of the year'],
        ['Late autumn', '0.5-1 lb N', 'root storage, low or slow-release N']
      ];
      const rows = [['Window', 'Rate', 'Purpose']];
      sched.slice(0, Math.max(1, Math.min(4, apps))).forEach((s) => rows.push([s[0], s[1], s[2]]));
      out.push(tab(rows, [-16, 12, -34]));
      out.push('');
      out.push(sub('APPLICATION RULES'));
      out.push('  Water in 10-15 mm immediately, or apply just before steady rain.');
      out.push('  Never apply more than 1 lb N per 1000 sq ft at once, and 0.5 lb in summer heat.');
      out.push('  Stay 30 cm off hard surfaces and sweep up spills - nitrogen stains concrete.');
      out.push('  Calibrate the spreader with a 100 sq ft tray test before the first pass.');
      out.push('  Skip the spring feed if you already fertilised in late autumn.');
      out.push('');
      out.push('Rates follow extension-service guidance for cool-season turf; warm-season grasses want less nitrogen overall and more in summer.');
      return out.join('\n');
    }
  });

  /* ================================================================
     63. Lego Brick House Calculator
     ================================================================ */
  add({
    id: 'lego-brick-house-calculator',
    name: 'Lego Brick House Calculator',
    group: 'General Tools',
    desc: 'Count the bricks, layers and cost for a Lego wall or house at a chosen scale.',
    fields: [
      { k: 'len', l: 'Wall length (m)', t: 'number', v: '4' },
      { k: 'hgt', l: 'Wall height (m)', t: 'number', v: '2.4' },
      { k: 'walls', l: 'Number of walls', t: 'number', v: '4' },
      { k: 'brick', l: 'Brick type', t: 'select', v: '2 x 4', opts: ['2 x 4', '2 x 2', '1 x 2', '1 x 4'], o: ['2 x 4', '2 x 2', '1 x 2', '1 x 4'] },
      { k: 'scale', l: 'Scale (studs per metre)', t: 'number', v: '125' },
      { k: 'price', l: 'Price per brick', t: 'number', v: '9' }
    ],
    run(v) {
      const len = clampN(v.len, 0.2, 100, 4);
      const hgt = clampN(v.hgt, 0.2, 50, 2.4);
      const walls = clampN(v.walls, 1, 40, 4);
      const scale = clampN(v.scale, 10, 1000, 125);
      const BR = { '2 x 4': { s: 8, w: 2.3 }, '2 x 2': { s: 4, w: 1.15 }, '1 x 2': { s: 2, w: 0.6 }, '1 x 4': { s: 4, w: 1.15 } };
      const b = BR[v.brick] || BR['2 x 4'];
      const price = clampN(v.price, 0, 10000, 9);
      const studsPerM = scale;
      const studs = len * studsPerM;
      const layers = hgt / 0.0096;
      const layerInt = Math.ceil(layers);
      const brickStuds = b.s;
      const perLayer = studs / brickStuds;
      const totalPerWall = perLayer * layerInt;
      const allWalls = totalPerWall * walls;
      const withWaste = allWalls * 1.05;
      const out = [head('LEGO BUILD ESTIMATE')];
      out.push(kv('Wall', nf(len, 2) + ' m long x ' + nf(hgt, 2) + ' m high, ' + nf(walls, 0) + ' walls'));
      out.push(kv('Scale', nf(studsPerM, 0) + ' studs per metre (' + nf(1 / studsPerM * 1000, 1) + ' mm per stud)'));
      out.push(kv('Brick', v.brick || '2 x 4') );
      out.push('');
      out.push(sub('GEOMETRY'));
      out.push(kv('Studs along the wall', nf(studs, 1)));
      out.push(kv('Brick height', '9.6 mm, so ' + nf(layerInt, 0) + ' layers for ' + nf(hgt, 2) + ' m'));
      out.push(kv('Bricks per layer per wall', nf(perLayer, 1)));
      out.push(kv('Studs per brick', nf(brickStuds, 0) + ' (' + (v.brick || '2 x 4') + ')'));
      out.push('');
      out.push(sub('COUNT'));
      out.push(kv('Bricks per wall', nf(totalPerWall, 0)));
      out.push(kv('All walls', nf(allWalls, 0)));
      out.push(kv('With 5% waste', nf(Math.ceil(withWaste), 0) + ' bricks'));
      out.push(kv('Cost at Rs ' + nf(price, 2), 'Rs ' + nf(Math.ceil(withWaste) * price, 0)));
      out.push(kv('Approximate weight', nf(Math.ceil(withWaste) * b.w / 1000, 1) + ' kg of plastic'));
      out.push('');
      out.push(sub('BUILD PLAN'));
      out.push('  ' + nf(layerInt, 0) + ' layers, offsetting each course by half a brick (running bond) for strength.');
      out.push('  Corners need ' + nf(walls, 0) + ' x ' + nf(layerInt, 0) + ' = ' + nf(walls * layerInt, 0) + ' corner bricks - use 2x2 at each junction.');
      out.push('  Doorway: leave a gap 4 studs wide x ' + nf(Math.ceil(2 / 0.0096 / 1000 * 1000), 0) + ' layers tall, and arch it with 1x4s.');
      out.push('  Roof: plates at ' + nf(studs, 0) + ' x ' + nf(studs * 0.6, 0) + ' studs if you use a simple gable.');
      out.push('  Base: one 32x32 baseplate covers ' + nf(32 / studsPerM, 2) + ' m - you need ' + nf(Math.ceil(len / (32 / studsPerM)), 0) + ' along the length.');
      out.push('');
      out.push(sub('OFFICIAL SCALE NOTE'));
      out.push('  A real brick is 215 x 65 mm; a 2x4 Lego brick is 32 x 16 mm, so true minifig scale is about 1:42.');
      out.push('  At ' + nf(studsPerM, 0) + ' studs/m your model is roughly 1:' + nf(1000 / (studsPerM * 8), 0) + ' scale.');
      out.push('');
      out.push('Counts ignore windows, doors and interior walls; add 10% if you plan openings.');
      return out.join('\n');
    }
  });

  /* ================================================================
     64. Light Bulb Savings Calculator
     ================================================================ */
  add({
    id: 'light-bulb-savings-calculator',
    name: 'Light Bulb Savings Calculator',
    group: 'General Tools',
    desc: 'Compare an old bulb with an LED on running cost, payback and ten-year savings.',
    fields: [
      { k: 'count', l: 'Number of bulbs', t: 'number', v: '8' },
      { k: 'old', l: 'Current bulb wattage', t: 'number', v: '60' },
      { k: 'new', l: 'Replacement wattage', t: 'number', v: '9' },
      { k: 'hours', l: 'Hours used per day', t: 'number', v: '5' },
      { k: 'rate', l: 'Electricity rate per kWh', t: 'number', v: '8' },
      { k: 'price', l: 'Price per new bulb', t: 'number', v: '250' },
      { k: 'life', l: 'New bulb life (hours)', t: 'number', v: '15000' }
    ],
    run(v) {
      const count = clampN(v.count, 1, 500, 8);
      const oldW = clampN(v.old, 1, 2000, 60);
      const newW = clampN(v.new, 0.5, 2000, 9);
      const hrs = clampN(v.hours, 0.1, 24, 5);
      const rate = clampN(v.rate, 0.01, 1000, 8);
      const price = clampN(v.price, 0, 100000, 250);
      const life = clampN(v.life, 500, 100000, 15000);
      const annualH = hrs * 365;
      const oldKwh = oldW * annualH * count / 1000;
      const newKwh = newW * annualH * count / 1000;
      const oldCost = oldKwh * rate;
      const newCost = newKwh * rate;
      const save = oldCost - newCost;
      const invest = price * count;
      const payback = save > 0 ? invest / (save / 12) : Infinity;
      const out = [head('BULB SWAP PAYBACK')];
      out.push(kv('Install', nf(count, 0) + ' x ' + nf(oldW, 0) + ' W -> ' + nf(newW, 0) + ' W'));
      out.push(kv('Usage', nf(hrs, 1) + ' h/day = ' + nf(annualH, 0) + ' h/year'));
      out.push(kv('Rate', 'Rs ' + nf(rate, 2) + '/kWh'));
      out.push('');
      out.push(sub('ANNUAL ENERGY'));
      out.push(kv('Old consumption', nf(oldKwh, 1) + ' kWh  (' + money(oldCost, 'Rs ') + '/yr)'));
      out.push(kv('New consumption', nf(newKwh, 1) + ' kWh  (' + money(newCost, 'Rs ') + '/yr)'));
      out.push(kv('Energy saved', nf(oldKwh - newKwh, 1) + ' kWh (' + pct(oldKwh > 0 ? (oldKwh - newKwh) / oldKwh : 0, 1) + ')'));
      out.push(kv('Money saved per year', money(save, 'Rs ')));
      out.push(kv('Saving per bulb per year', money(save / count, 'Rs ')));
      out.push('');
      out.push(sub('RETURN'));
      out.push(kv('Upfront cost', money(invest, 'Rs ')));
      out.push(kv('Payback', Number.isFinite(payback) ? nf(payback, 1) + ' months (' + nf(payback / 12, 2) + ' years)' : 'never at this rate'));
      out.push(kv('5-year net saving', money(save * 5 - invest, 'Rs ')));
      out.push(kv('10-year net saving', money(save * 10 - invest, 'Rs ')));
      out.push(kv('Bulb life in years', nf(life / annualH, 1) + ' years at this usage'));
      out.push(kv('Bulbs needed over 10 years', nf(Math.ceil(count * annualH * 10 / life), 0) + ' of the new type'));
      out.push('');
      out.push(sub('ALSO WORTH KNOWING'));
      out.push(kv('Light output check', nf(newW * 90, 0) + ' lumens typical for a ' + nf(newW, 0) + ' W LED - compare with the old bulb lumen rating, not watts'));
      out.push(kv('Heat removed', nf((oldW - newW) * count / 1000, 2) + ' kW less heat into the room'));
      out.push(kv('CO2 avoided', nf((oldKwh - newKwh) * 0.71, 0) + ' kg/year at 0.71 kg CO2 per kWh'));
      out.push('');
      out.push(sub('PAYBACK AT OTHER USAGE'));
      const rows = [['Hours/day', 'Saved per year', 'Payback months']];
      [1, 2, 3, 5, 8, 12].forEach((h2) => {
        const s2 = (oldW - newW) * h2 * 365 * count / 1000 * rate;
        rows.push([nf(h2, 0), money(s2, 'Rs '), s2 > 0 ? nf(invest / (s2 / 12), 1) : 'never']);
      });
      out.push(tab(rows, [10, 16, 14]));
      out.push('');
      out.push('Prices and rates vary by region; the ratio between old and new wattage is what drives every number here.');
      return out.join('\n');
    }
  });

  /* ================================================================
     65. Loot Drop Probability Calculator
     ================================================================ */
  add({
    id: 'loot-drop-probability-calculator',
    name: '🎲 Loot Drop Probability Calculator',
    group: 'General Tools',
    desc: 'Chance of at least one drop over many attempts, with luck thresholds and cost.',
    fields: [
      { k: 'rate', l: 'Drop rate (%)', t: 'number', v: '5' },
      { k: 'attempts', l: 'Attempts / kills planned', t: 'number', v: '40' },
      { k: 'want', l: 'Drops you want', t: 'number', v: '1' },
      { k: 'secs', l: 'Seconds per attempt', t: 'number', v: '90' }
    ],
    run(v) {
      const p = clampN(v.rate, 0.001, 100, 5) / 100;
      const n = Math.round(clampN(v.attempts, 1, 100000, 40));
      const want = Math.round(clampN(v.want, 1, 100, 1));
      const secs = clampN(v.secs, 1, 100000, 90);
      const binom = (k, nn, pp) => {
        let logc = 0;
        for (let i = 1; i <= k; i++) logc += Math.log((nn - k + i) / i);
        return Math.exp(logc + k * Math.log(pp) + (nn - k) * Math.log(1 - pp));
      };
      const atLeast = (k) => {
        if (p >= 1) return 1;
        let tail = 0;
        for (let i = 0; i < k; i++) tail += binom(i, n, p);
        return clamp(1 - tail, 0, 1);
      };
      const none = Math.pow(1 - p, n);
      const atLeastOne = 1 - none;
      const wantChance = atLeast(want);
      const ev = n * p;
      const out = [head('LOOT DROP ODDS')];
      out.push(kv('Drop rate', pct(p, 3) + '  (1 in ' + nf(1 / p, 0) + ')'));
      out.push(kv('Attempts', nf(n, 0) + ' at ' + nf(secs, 0) + ' s each = ' + nf(n * secs / 3600, 1) + ' h'));
      out.push('');
      out.push(sub('RESULTS'));
      out.push(kv('Chance of at least one', pct(atLeastOne, 2) + '  ' + bar(atLeastOne)));
      out.push(kv('Chance of none', pct(none, 2)));
      out.push(kv('Chance of ' + want + '+', pct(wantChance, 2)));
      out.push(kv('Expected drops', nf(ev, 2)));
      out.push(kv('Most likely count', nf(Math.floor((n + 1) * p), 0)));
      out.push('');
      out.push(sub('DISTRIBUTION'));
      const rows = [['Drops', 'Chance of exactly']];
      const top = Math.min(8, Math.max(3, Math.ceil(ev + 3)));
      for (let k = 0; k <= top; k++) {
        if (n < k) break;
        rows.push([String(k), pct(binom(k, n, p), 2) + '  ' + bar(binom(k, n, p))]);
      }
      out.push(tab(rows, [7, -46]));
      out.push('');
      out.push(sub('ATTEMPTS NEEDED FOR A TARGET CHANCE'));
      const need = (target) => Math.ceil(Math.log(1 - target) / Math.log(1 - p));
      out.push(kv('50% chance', nf(need(0.5), 0) + ' attempts (' + nf(need(0.5) * secs / 3600, 1) + ' h)'));
      out.push(kv('75% chance', nf(need(0.75), 0) + ' attempts (' + nf(need(0.75) * secs / 3600, 1) + ' h)'));
      out.push(kv('90% chance', nf(need(0.9), 0) + ' attempts (' + nf(need(0.9) * secs / 3600, 1) + ' h)'));
      out.push(kv('99% chance', nf(need(0.99), 0) + ' attempts (' + nf(need(0.99) * secs / 3600, 1) + ' h)'));
      out.push(kv('For ' + want + ' drops', nf(Math.ceil(want / p), 0) + ' attempts on average'));
      out.push('');
      out.push(sub('THE HONEST READING'));
      out.push('  Independent rolls never remember your last attempt: after 39 failures the next kill is still ' + pct(p, 2) + '.');
      out.push('  A 5% drop at 40 attempts gives about a 87% chance, but one in eight players still walks away empty.');
      out.push('  Time cost of a 99% guarantee here: ' + nf(need(0.99) * secs / 3600, 1) + ' hours.');
      out.push('  Check whether the game uses pity or a guaranteed-spawn system before trusting these numbers.');
      return out.join('\n');
    }
  });

  /* ================================================================
     66. Mandelbrot Set Explorer
     ================================================================ */
  add({
    id: 'mandelbrot-set-explorer',
    name: 'Mandelbrot Set Explorer',
    group: 'General Tools',
    desc: 'Render the Mandelbrot set in ASCII at any zoom and report its statistics.',
    fields: [
      { k: 'cx', l: 'Centre real', t: 'number', v: '-0.743' },
      { k: 'cy', l: 'Centre imaginary', t: 'number', v: '0.131' },
      { k: 'zoom', l: 'Zoom (x)', t: 'number', v: '1' },
      { k: 'iters', l: 'Max iterations', t: 'number', v: '90' },
      { k: 'width', l: 'Characters wide', t: 'number', v: '64' }
    ],
    run(v) {
      const cx = clampN(v.cx, -2.5, 1.5, -0.743);
      const cy = clampN(v.cy, -2, 2, 0.131);
      const zoom = clampN(v.zoom, 0.2, 1e6, 1);
      const iters = Math.round(clampN(v.iters, 10, 400, 90));
      const W = Math.round(clampN(v.width, 24, 100, 64));
      const H = Math.max(8, Math.round(W * 0.44));
      const span = 3.2 / zoom;
      const RAMP = ' .:-=+*#%@';
      let inside = 0, sum = 0, deep = 0;
      const rows = [];
      for (let row = 0; row < H; row++) {
        let line = '';
        for (let col = 0; col < W; col++) {
          const x0 = cx - span / 2 + span * (col / (W - 1));
          const y0 = cy + span * (H / W) / 2 - span * (H / W) * (row / (H - 1));
          let x = 0, y = 0, i = 0;
          while (i < iters && x * x + y * y <= 4) {
            const xt = x * x - y * y + x0;
            y = 2 * x * y + y0;
            x = xt;
            i++;
          }
          sum += i;
          if (i >= iters) { inside++; deep++; }
          const f = i >= iters ? 0 : i / iters;
          line += RAMP[clamp(Math.round((1 - f) * (RAMP.length - 1)), 0, RAMP.length - 1)];
        }
        rows.push(line);
      }
      const total = W * H;
      const out = [head('MANDELBROT RENDER')];
      out.push(kv('Centre', nf(cx, 6) + (cy >= 0 ? ' + ' : ' - ') + nf(Math.abs(cy), 6) + 'i'));
      out.push(kv('Zoom', nf(zoom, 2) + 'x'));
      out.push(kv('View width', nf(span, 6) + ' complex units'));
      out.push(kv('Iterations', nf(iters, 0)));
      out.push(kv('Raster', W + ' x ' + H));
      out.push('');
      out.push(sub('RENDER'));
      rows.forEach((r) => out.push('  ' + r));
      out.push('');
      out.push(sub('STATISTICS'));
      out.push(kv('Samples inside the set', nf(inside, 0) + ' (' + pct(inside / total, 1) + ')'));
      out.push(kv('Average escape iteration', nf(safeDiv(sum, total, 0), 2)));
      out.push(kv('Estimated set area in view', nf(inside / total * span * span * (H / W), 5) + ' sq units'));
      out.push(kv('Boundary complexity', pct(1 - Math.abs(inside / total - 0.35) / 0.35 > 1 ? 1 : Math.max(0, 1 - Math.abs(inside / total - 0.35) / 0.35), 0)));
      out.push('');
      out.push(sub('WHERE TO ZOOM NEXT'));
      [['-0.743', '0.131', '1000', 'seahorse valley'], ['-0.1011', '0.9563', '7000', 'spiral cascade'], ['0.292', '0.0149', '50000', 'mini-brot at depth'], ['-1.25066', '0.02012', '20000', 'feather detail']].forEach((p) => {
        out.push('  ' + kv(p[0] + ' + ' + p[1] + 'i', 'zoom ' + p[2] + ' - ' + p[3], 24));
      });
      out.push('');
      out.push(sub('HIGH-RESOLUTION EXPORT'));
      out.push('  Python: numpy + matplotlib, 4000x3000 grid, ' + nf(iters * 4, 0) + ' iterations, saved as PNG at 300 dpi.');
      out.push('  Smooth colouring: mu = n + 1 - log(log|z|)/log 2 to remove the banding visible above.');
      out.push('  Post-process: magick mandel.png -depth 8 -quality 95 -resize 50% mandel-web.jpg');
      out.push('');
      out.push('Double precision runs out of meaningful digits past about 10^13 zoom; beyond that you need arbitrary-precision arithmetic.');
      return out.join('\n');
    }
  });

  /* ================================================================
     67. Maze Generator
     ================================================================ */
  add({
    id: 'maze-generator',
    name: 'Maze Generator',
    group: 'General Tools',
    desc: 'Generate a perfect random maze and trace its unique solution.',
    fields: [
      { k: 'w', l: 'Maze width (cells)', t: 'number', v: '15' },
      { k: 'h', l: 'Maze height (cells)', t: 'number', v: '9' },
      { k: 'seed', l: 'Seed', t: 'text', v: 'splitcraft' },
      { k: 'solve', l: 'Show solution', t: 'select', v: 'Yes', opts: ['Yes', 'No'], o: ['Yes', 'No'] }
    ],
    run(v) {
      const W = Math.round(clampN(v.w, 4, 40, 15));
      const H = Math.round(clampN(v.h, 4, 30, 9));
      const r = rngOf(String(v.seed || 'splitcraft') + W + 'x' + H);
      const cell = [];
      for (let y = 0; y < H; y++) {
        cell.push([]);
        for (let x = 0; x < W; x++) cell[y].push({ n: true, s: true, e: true, w: true, seen: false });
      }
      const stack = [[0, 0]];
      cell[0][0].seen = true;
      const dirs = [[0, -1, 'n', 's'], [1, 0, 'e', 'w'], [0, 1, 's', 'n'], [-1, 0, 'w', 'e']];
      while (stack.length) {
        const [x, y] = stack[stack.length - 1];
        const opts = dirs.filter((d) => {
          const nx = x + d[0], ny = y + d[1];
          return nx >= 0 && ny >= 0 && nx < W && ny < H && !cell[ny][nx].seen;
        });
        if (!opts.length) { stack.pop(); continue; }
        const d = opts[Math.floor(r() * opts.length) % opts.length];
        const nx = x + d[0], ny = y + d[1];
        cell[y][x][d[2]] = false;
        cell[ny][nx][d[3]] = false;
        cell[ny][nx].seen = true;
        stack.push([nx, ny]);
      }
      /* BFS solve */
      const prev = {};
      const q = [[0, 0]];
      const seen = {};
      seen['0,0'] = true;
      while (q.length) {
        const [x, y] = q.shift();
        const c = cell[y][x];
        const nexts = [];
        if (!c.n && y > 0) nexts.push([x, y - 1]);
        if (!c.s && y < H - 1) nexts.push([x, y + 1]);
        if (!c.e && x < W - 1) nexts.push([x + 1, y]);
        if (!c.w && x > 0) nexts.push([x - 1, y]);
        nexts.forEach(([nx, ny]) => {
          const k = nx + ',' + ny;
          if (!seen[k]) { seen[k] = true; prev[k] = x + ',' + y; q.push([nx, ny]); }
        });
      }
      const path = {};
      let cur = (W - 1) + ',' + (H - 1);
      let steps = 0;
      while (cur && cur !== '0,0') {
        path[cur] = true;
        cur = prev[cur];
        steps++;
      }
      path['0,0'] = true;
      const showSolution = v.solve !== 'No';
      const rows = [];
      for (let y = 0; y < H; y++) {
        let l1 = '', l2 = '';
        for (let x = 0; x < W; x++) {
          const c = cell[y][x];
          const onPath = showSolution && path[x + ',' + y];
          l1 += '+' + (c.n ? '---' : onPath ? ' * ' : '   ');
          l2 += (c.w ? '|' : ' ') + (x === 0 && y === 0 ? ' S ' : x === W - 1 && y === H - 1 ? ' E ' : onPath ? ' * ' : '   ');
        }
        rows.push(l1 + '+');
        rows.push(l2 + (cell[y][W - 1].e ? '|' : ' '));
      }
      rows.push('+' + '---+'.repeat(W));
      let deadEnds = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const c = cell[y][x];
        const openings = [!c.n, !c.s, !c.e, !c.w].filter(Boolean).length;
        if (openings === 1) deadEnds++;
      }
      const out = [head('MAZE ' + W + 'x' + H)];
      out.push(kv('Seed', String(v.seed || 'splitcraft')));
      out.push(kv('Cells', nf(W * H, 0)));
      out.push(kv('Algorithm', 'randomised depth-first (perfect maze: one path between any two cells)'));
      out.push(kv('Solution length', nf(steps, 0) + ' steps'));
      out.push(kv('Dead ends', nf(deadEnds, 0) + ' (' + pct(deadEnds / (W * H), 1) + ' of cells)'));
      out.push('');
      out.push(sub('MAZE'));
      rows.forEach((l) => out.push('  ' + l));
      out.push('');
      if (showSolution) {
        out.push(sub('PATH'));
        out.push('  * marks the unique route from S to E. Any other route is impossible - the maze has no loops.');
      }
      out.push('');
      out.push(sub('SOLVING TIPS'));
      out.push('  Right-hand rule works for perfect mazes: keep your hand on the wall and you will reach the exit.');
      out.push('  Dead-end count of about ' + pct(deadEnds / (W * H), 0) + ' is normal for a depth-first maze (20-30%).');
      out.push('  Longer corridors come from bigger cells; a ' + (W + 5) + 'x' + (H + 3) + ' grid has a visibly longer solution.');
      return out.join('\n');
    }
  });

  /* ================================================================
     68. Meeting Cost Ticker
     ================================================================ */
  add({
    id: 'meeting-cost-ticker',
    name: 'Meeting Cost Ticker',
    group: 'General Tools',
    desc: 'Cost per minute, per meeting and per year, with the case for a shorter call.',
    fields: [
      { k: 'people', l: 'Attendees', t: 'number', v: '6' },
      { k: 'rate', l: 'Average cost per hour per person', t: 'number', v: '900' },
      { k: 'mins', l: 'Meeting length (minutes)', t: 'number', v: '45' },
      { k: 'perweek', l: 'Meetings like this per week', t: 'number', v: '2' },
      { k: 'prep', l: 'Prep minutes per attendee', t: 'number', v: '10' },
      { k: 'weeks', l: 'Working weeks per year', t: 'number', v: '46' }
    ],
    run(v) {
      const people = clampN(v.people, 1, 500, 6);
      const rate = clampN(v.rate, 0, 1e6, 900);
      const mins = clampN(v.mins, 5, 600, 45);
      const perWeek = clampN(v.perweek, 0, 100, 2);
      const prep = clampN(v.prep, 0, 300, 10);
      const weeks = clampN(v.weeks, 1, 52, 46);
      const personMin = people * mins;
      const cost = personMin / 60 * rate;
      const prepCost = people * prep / 60 * rate;
      const total = cost + prepCost;
      const annual = total * perWeek * weeks;
      const perMin = people * rate / 60;
      const out = [head('MEETING COST')];
      out.push(kv('Attendees', nf(people, 0) + ' at Rs ' + nf(rate, 0) + '/hour'));
      out.push(kv('Length', nf(mins, 0) + ' min'));
      out.push(kv('Frequency', nf(perWeek, 1) + '/week x ' + nf(weeks, 0) + ' weeks'));
      out.push('');
      out.push(sub('COST OF ONE MEETING'));
      out.push(kv('Person-minutes', nf(personMin, 0) + ' (' + nf(personMin / 60, 1) + ' person-hours)'));
      out.push(kv('Meeting cost', money(cost, 'Rs ')));
      out.push(kv('Prep cost', money(prepCost, 'Rs ') + ' (' + nf(prep, 0) + ' min x ' + nf(people, 0) + ' people)'));
      out.push(kv('Total cost', money(total, 'Rs ')));
      out.push(kv('Live ticker rate', money(perMin, 'Rs ') + ' per minute (' + money(perMin / 60, 'Rs ') + ' per second)'));
      out.push('');
      out.push(sub('OVER A YEAR'));
      out.push(kv('Meetings', nf(perWeek * weeks, 0)));
      out.push(kv('Total cost', money(annual, 'Rs ')));
      out.push(kv('Person-hours consumed', nf(personMin * perWeek * weeks / 60 + people * prep * perWeek * weeks / 60, 0) + ' h'));
      out.push(kv('As share of a 2,000 h year', pct(people > 0 ? personMin * perWeek * weeks / 60 / (people * 2000) : 0, 2) + ' of each attendee'));
      out.push('');
      out.push(sub('THE SHORTER MEETING'));
      const rows = [['Length', 'Cost', 'Saving vs now']];
      [15, 25, 30, 45, 60].forEach((m2) => {
        const c2 = (people * m2 / 60 * rate) + prepCost;
        rows.push([nf(m2, 0) + ' min', money(c2, 'Rs '), money(total - c2, 'Rs ')]);
      });
      out.push(tab(rows, [10, 14, 16]));
      out.push('');
      out.push(sub('WAYS TO CUT IT'));
      out.push('  Drop from ' + nf(people, 0) + ' to ' + nf(Math.max(2, Math.ceil(people * 0.6)), 0) + ' people: saves ' + money(annual * 0.4, 'Rs ') + '/year.');
      out.push('  Halve the length: saves ' + money(annual * (mins / 2) / (mins + prep), 'Rs ') + '/year.');
      out.push('  Cancel one of ' + nf(perWeek, 0) + ' per week: saves ' + money(annual / Math.max(1, perWeek), 'Rs ') + '/year.');
      out.push('  Remove the ' + nf(prep, 0) + '-min prep: saves ' + money(prepCost * perWeek * weeks, 'Rs ') + '/year.');
      out.push('');
      out.push('Cost is loaded salary, not cash out of pocket - but it is the honest way to compare a meeting with the work it displaces.');
      return out.join('\n');
    }
  });

  /* ================================================================
     69. Miles per Gallon Calculator
     ================================================================ */
  add({
    id: 'miles-per-gallon-calculator',
    name: 'Miles per Gallon Calculator',
    group: 'General Tools',
    desc: 'MPG, km/L, L/100km and cost per mile from distance and fuel used.',
    fields: [
      { k: 'dist', l: 'Distance', t: 'number', v: '320' },
      { k: 'unit', l: 'Distance unit', t: 'select', v: 'Miles', opts: ['Miles', 'Kilometres'], o: ['Miles', 'Kilometres'] },
      { k: 'fuel', l: 'Fuel used', t: 'number', v: '11.5' },
      { k: 'fuelunit', l: 'Fuel unit', t: 'select', v: 'US gallons', opts: ['US gallons', 'Imperial gallons', 'Litres'], o: ['US gallons', 'Imperial gallons', 'Litres'] },
      { k: 'price', l: 'Fuel price per litre', t: 'number', v: '105' }
    ],
    run(v) {
      const dist = clampN(v.dist, 0.1, 1e6, 320);
      const fuel = clampN(v.fuel, 0.01, 1e5, 11.5);
      const price = clampN(v.price, 0.01, 1e5, 105);
      const miles = v.unit === 'Kilometres' ? dist * 0.621371 : dist;
      const km = v.unit === 'Kilometres' ? dist : dist * 1.609344;
      const galUS = v.fuelunit === 'US gallons' ? fuel : v.fuelunit === 'Imperial gallons' ? fuel * 1.20095 : fuel / 3.785411784;
      const galImp = galUS / 1.20095;
      const litres = galUS * 3.785411784;
      const out = [head('FUEL ECONOMY')];
      if (!(litres > 0) || !(miles > 0)) {
        out.push('Distance and fuel must both be above zero.');
        return out.join('\n');
      }
      const mpgUS = miles / galUS;
      const mpgImp = miles / galImp;
      const kmL = km / litres;
      const l100 = litres / km * 100;
      const mpl = miles / litres;
      const cost = litres * price;
      const costPerMile = cost / miles;
      const costPerKm = cost / km;
      const gallonsPer100 = galUS / miles * 100;
      out.push(kv('Trip', nf(miles, 1) + ' mi (' + nf(km, 1) + ' km) on ' + nf(litres, 2) + ' L'));
      out.push('');
      out.push(sub('ECONOMY'));
      out.push(kv('MPG (US)', nf(mpgUS, 2)));
      out.push(kv('MPG (Imperial)', nf(mpgImp, 2)));
      out.push(kv('km per litre', nf(kmL, 2)));
      out.push(kv('Litres per 100 km', nf(l100, 2)));
      out.push(kv('Miles per litre', nf(mpl, 3)));
      out.push(kv('Gallons per 100 miles', nf(gallonsPer100, 2)));
      out.push(kv('Rating', l100 < 5 ? 'excellent' : l100 < 7 ? 'good' : l100 < 9 ? 'average' : l100 < 12 ? 'thirsty' : 'very high consumption'));
      out.push('');
      out.push(sub('COST'));
      out.push(kv('Fuel cost', money(cost, 'Rs ')));
      out.push(kv('Per mile', money(costPerMile, 'Rs ')));
      out.push(kv('Per km', money(costPerKm, 'Rs ')));
      out.push(kv('Per 100 km', money(l100 * price, 'Rs ')));
      out.push('');
      out.push(sub('AT 15,000 KM PER YEAR'));
      const annualL = l100 * 150;
      out.push(kv('Fuel needed', nf(annualL, 0) + ' L'));
      out.push(kv('Annual fuel cost', money(annualL * price, 'Rs ')));
      out.push(kv('At ' + nf(Math.max(0.5, l100 - 1), 1) + ' L/100km you would use', nf((l100 - 1) * 150, 0) + ' L, saving ' + nf(Math.max(0, annualL - (l100 - 1) * 150), 0) + ' L (' + money(Math.max(0, annualL - (l100 - 1) * 150) * price, 'Rs ') + ')'));
      out.push('');
      out.push(sub('CONVERSION REFERENCE'));
      out.push('  ' + kv('1 MPG (US)', nf(0.425144, 4) + ' km/L = ' + nf(235.215, 2) + ' / L/100km', 18));
      out.push('  ' + kv('1 km/L', nf(2.35215, 2) + ' MPG (US)', 18));
      out.push('  ' + kv('L/100km -> MPG', 'divide 235.215 by the L/100km figure', 18));
      out.push('  ' + kv('US vs Imperial gallon', '1 Imp gal = 1.20095 US gal', 18));
      out.push('');
      out.push('Measure over a full tank brim-to-brim for a real figure; a single short fill is usually 10% optimistic.');
      return out.join('\n');
    }
  });

  /* ================================================================
     70. Mouse Test
     ================================================================ */
  add({
    id: 'mouse-test',
    name: 'Mouse Test',
    group: 'General Tools',
    desc: 'Check a mouse for jitter, double-click faults and DPI accuracy with real numbers.',
    fields: [
      { k: 'dpi', l: 'Mouse DPI / CPI', t: 'number', v: '800' },
      { k: 'polling', l: 'Polling rate (Hz)', t: 'number', v: '1000' },
      { k: 'buttons', l: 'Buttons', t: 'number', v: '6' },
      { k: 'sensor', l: 'Sensor type', t: 'select', v: 'Optical', opts: ['Optical', 'Laser', 'Optical (high-end)', 'Trackball'], o: ['Optical', 'Laser', 'Optical (high-end)', 'Trackball'] },
      { k: 'dist', l: 'Test swipe distance (cm)', t: 'number', v: '20' }
    ],
    run(v) {
      const dpi = clampN(v.dpi, 100, 32000, 800);
      const hz = clampN(v.polling, 125, 8000, 1000);
      const btns = clampN(v.buttons, 1, 20, 6);
      const dist = clampN(v.dist, 2, 60, 20);
      const interval = 1000 / hz;
      const counts = dist / 2.54 * dpi;
      const cm360 = 360 * 2.54 / (dpi * 1.0);
      const out = [head('MOUSE TEST PLAN')];
      out.push(kv('Sensor', v.sensor || 'Optical'));
      out.push(kv('DPI / CPI', nf(dpi, 0) + ' counts per inch'));
      out.push(kv('Polling rate', nf(hz, 0) + ' Hz = one report every ' + nf(interval, 2) + ' ms'));
      out.push(kv('Buttons', nf(btns, 0)));
      out.push('');
      out.push(sub('EXPECTED NUMBERS'));
      out.push(kv('Counts in a ' + nf(dist, 1) + ' cm swipe', nf(counts, 0)));
      out.push(kv('Pixels moved at 100% pointer speed', nf(counts, 0) + ' (Windows applies its own curve)'));
      out.push(kv('cm per 360 at 1.0 in-game sens', nf(cm360, 2) + ' cm'));
      out.push(kv('Reports per ' + nf(dist, 1) + ' cm at ' + nf(hz, 0) + ' Hz', 'depends on speed - ' + nf(counts / Math.max(1, counts / 20), 0) + ' counts per report at slow speed'));
      out.push('');
      out.push(sub('TEST SEQUENCE'));
      out.push('  1. Draw slow circles in a paint app: a wobbly line means sensor jitter or a dirty pad.');
      out.push('  2. Draw fast figure-eights: straight-line interpolation should stay smooth, no stair-stepping.');
      out.push('  3. Slow straight line horizontally: it must not curve up or down (angle snapping if it does).');
      out.push('  4. Click each of the ' + nf(btns, 0) + ' buttons 20 times: every press should register exactly once.');
      out.push('  5. Double-click test: 30 double-clicks under 400 ms should never produce a single click.');
      out.push('  6. Lift and re-place the mouse 10 times: the cursor must not drift.');
      out.push('  7. Scroll 10 notches each way: even, no skipped or reversed steps.');
      out.push('');
      out.push(sub('DIAGNOSTICS'));
      out.push(tab([
        ['Symptom', 'Cause', 'Action'],
        ['Double-clicks register as one', 'switch debounce failure', 'replace the switch (usually Omron D2FC)'],
        ['Single clicks fire twice', 'worn switch contact', 'replace switch or use a debounce tool'],
        ['Cursor jumps or teleports', 'sensor lift-off / dust', 'clean the lens, use a cloth pad'],
        ['Spins out on fast flicks', 'sensor max speed', 'lower DPI or raise mouse acceleration off'],
        ['Stutter every few seconds', 'wireless interference', 'use the 2.4 GHz dongle on an extension'],
        ['Uneven tracking left vs right', 'pad wear or angle', 'rotate the pad or replace it']
      ], [-28, -22, -34]));
      out.push('');
      out.push(sub('OS TEST COMMANDS'));
      out.push('  Linux  : sudo evtest            (raw button and motion events)');
      out.push('  Linux  : xinput --list --short  (then xinput test <id>)');
      out.push('  Windows: MouseTester or a browser polling-rate test');
      out.push('  macOS  : use a USB mouse in System Information > USB to confirm the report interval');
      out.push('');
      out.push(sub('SETTINGS THAT HELP'));
      out.push('  Turn off "enhance pointer precision" (mouse acceleration) for consistent aim.');
      out.push('  Set the OS pointer speed slider to the middle (6/11 in Windows) so raw input dominates.');
      out.push('  Keep the pad clean: a single hair under the sensor causes exactly the jitter described above.');
      out.push('');
      out.push('A browser page cannot read raw mouse counts here, so this tool gives you the expected numbers and the test procedure to compare against.');
      return out.join('\n');
    }
  });

  /* ================================================================
     71. Nonogram Generator (Picross)
     ================================================================ */
  add({
    id: 'nonogram-generator-picross',
    name: 'Nonogram Generator (Picross)',
    group: 'General Tools',
    desc: 'Turn a block pattern into a Nonogram with row and column clues and difficulty score.',
    fields: [
      { k: 'pattern', l: 'Pattern (# filled, . empty)', t: 'textarea', v: '..#....#..\n.###..###.\n##########\n##########\n.########.\n..######..\n...####...\n....##....' },
      { k: 'seed', l: 'Seed (for the blank puzzle)', t: 'text', v: 'splitcraft' }
    ],
    run(v) {
      const raw = linesList(v.pattern).map((l) => l.trim()).filter(Boolean);
      const out = [head('NONOGRAM')];
      if (!raw.length) {
        out.push('Paste a pattern: # for filled cells, . or space for empty. One line per row.');
        return out.join('\n');
      }
      const cols = Math.max.apply(null, raw.map((l) => l.length));
      const grid = raw.map((l) => {
        const row = [];
        for (let c = 0; c < cols; c++) row.push(l.charAt(c) === '#' ? 1 : 0);
        return row;
      });
      const rows = grid.length;
      if (cols < 3 || rows < 3) {
        out.push('Use at least a 3 x 3 pattern.');
        return out.join('\n');
      }
      if (cols > 40 || rows > 40) {
        out.push('Keep the pattern under 40 x 40 so the clue table stays readable.');
        return out.join('\n');
      }
      const cluesFor = (line) => {
        const runs = [];
        let cur = 0;
        line.forEach((b) => {
          if (b) cur++;
          else if (cur) { runs.push(cur); cur = 0; }
        });
        if (cur) runs.push(cur);
        return runs.length ? runs : [0];
      };
      const rowClues = grid.map((r) => cluesFor(r));
      const colClues = [];
      for (let c = 0; c < cols; c++) {
        const col = [];
        for (let r = 0; r < rows; r++) col.push(grid[r][c]);
        colClues.push(cluesFor(col));
      }
      const filled = grid.reduce((a, r) => a + r.reduce((b, x) => b + x, 0), 0);
      const filledCols = colClues.filter((c) => c[0] !== 0).length;
      const maxRowClue = Math.max.apply(null, rowClues.map((c) => c.length));
      const maxColClue = Math.max.apply(null, colClues.map((c) => c.length));
      out.push(kv('Pattern', rows + ' rows x ' + cols + ' columns'));
      out.push(kv('Filled cells', nf(filled, 0) + ' of ' + (rows * cols) + ' (' + pct(filled / (rows * cols), 1) + ')'));
      out.push(kv('Row clue width', maxRowClue + ' numbers'));
      out.push(kv('Column clue depth', maxColClue + ' numbers'));
      out.push(kv('Difficulty', filled / (rows * cols) > 0.55 ? 'dense - use edge logic' : filled / (rows * cols) > 0.35 ? 'medium' : 'sparse - start from full lines'));
      out.push('');
      out.push(sub('SOLUTION'));
      raw.forEach((l) => out.push('  ' + (l + ' '.repeat(cols)).slice(0, cols).replace(/\./g, '.').replace(/ /g, '.')));
      out.push('');
      out.push(sub('ROW CLUES'));
      rowClues.forEach((c, i) => out.push('  ' + String(i + 1).padStart(2) + ': ' + (c[0] === 0 ? '0' : c.join(' '))));
      out.push('');
      out.push(sub('COLUMN CLUES'));
      out.push('  ' + colClues.map((c, i) => (i + 1) + ':' + (c[0] === 0 ? '0' : c.join('/'))).join('  '));
      out.push('');
      out.push(sub('PUZZLE GRID'));
      out.push('  ' + '+' + '--'.repeat(cols) + '+');
      for (let r2 = 0; r2 < rows; r2++) out.push('  ' + '|' + ' .'.repeat(cols) + '|');
      out.push('  ' + '+' + '--'.repeat(cols) + '+');
      out.push('');
      out.push(sub('SOLVING ORDER'));
      const full = rowClues.map((c, i) => ({ i, c, sum: c.reduce((a, b) => a + b, 0) })).filter((x) => x.sum >= cols - 1);
      const fullC = colClues.map((c, i) => ({ i, c, sum: c.reduce((a, b) => a + b, 0) })).filter((x) => x.sum >= rows - 1);
      if (full.length) out.push('  Start with rows ' + full.map((f) => f.i + 1).join(', ') + ' - they are at or near full width.');
      if (fullC.length) out.push('  Then columns ' + fullC.map((f) => f.i + 1).join(', ') + '.');
      out.push('  Fill forced overlaps: if clue sum + gaps > line length, the middle must be filled.');
      out.push('  Mark crossed cells for runs you have capped; they constrain the next row.');
      out.push('');
      out.push('Clues are exact. Every filled run is separated by at least one empty cell, as standard Nonogram rules require.');
      return out.join('\n');
    }
  });

  /* ================================================================
     72. Number to Word Converter
     ================================================================ */
  add({
    id: 'number-to-word-converter',
    name: 'Number to Word Converter',
    group: 'General Tools',
    desc: 'Write a number in words with Indian or international grouping and currency forms.',
    fields: [
      { k: 'number', l: 'Number', t: 'text', v: '1234567.89' },
      { k: 'system', l: 'Grouping', t: 'select', v: 'Indian (lakh, crore)', opts: ['Indian (lakh, crore)', 'International (million, billion)'], o: ['Indian (lakh, crore)', 'International (million, billion)'] },
      { k: 'currency', l: 'Currency wording', t: 'select', v: 'Rupees', opts: ['None', 'Rupees', 'Dollars', 'Pounds', 'Euros'], o: ['None', 'Rupees', 'Dollars', 'Pounds', 'Euros'] }
    ],
    run(v) {
      const raw = String(v.number == null ? '' : v.number).replace(/[,\s]/g, '');
      const indian = v.system !== 'International (million, billion)';
      const out = [head('NUMBER IN WORDS')];
      if (!/^-?\d*\.?\d*$/.test(raw) || raw === '' || raw === '.' || raw === '-') {
        out.push('"' + String(v.number) + '" is not a number. Digits, one decimal point and an optional minus sign only.');
        return out.join('\n');
      }
      const neg = raw.charAt(0) === '-';
      const body = neg ? raw.slice(1) : raw;
      const parts = body.split('.');
      const intPart = parts[0] || '0';
      const fracPart = parts[1] || '';
      if (intPart.replace(/^0+/, '').length > 15) {
        out.push('That is more than 15 digits - beyond exact word conversion.');
        return out.join('\n');
      }
      const intVal = parseInt(intPart, 10) || 0;
      const fracVal = fracPart ? parseInt(fracPart.slice(0, 4).padEnd(2, '0'), 10) : 0;
      const cur = v.currency || 'Rupees';
      const unitWord = cur === 'Rupees' ? 'rupees' : cur === 'Dollars' ? 'dollars' : cur === 'Pounds' ? 'pounds' : cur === 'Euros' ? 'euros' : '';
      const subWord = cur === 'Rupees' ? 'paise' : cur === 'None' ? '' : 'cents';
      const wordsInt = numWords(intVal, indian);
      const wordsFrac = fracVal ? numWords(fracVal, indian) : '';
      const out2 = [];
      out2.push(kv('Input', raw));
      out2.push(kv('Grouping', indian ? 'Indian (thousand, lakh, crore)' : 'International (thousand, million, billion)'));
      out2.push(kv('Parsed integer', nf(intVal, 0)));
      out2.push(kv('Decimals', fracPart || '0'));
      out2.push('');
      out2.push(sub('IN WORDS'));
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
      if (cur === 'None') {
        out2.push('  ' + (neg ? 'minus ' : '') + cap(wordsInt) + (wordsFrac ? ' and ' + wordsFrac + ' hundredths' : ''));
        out2.push('  ' + (neg ? 'minus ' : '') + cap(wordsInt).toUpperCase() + (wordsFrac ? ' AND ' + wordsFrac.toUpperCase() + '/100' : ''));
      } else {
        out2.push('  ' + (neg ? 'minus ' : '') + cap(wordsInt) + ' ' + unitWord + (wordsFrac ? ' and ' + wordsFrac + ' ' + subWord : '') + ' only');
        out2.push('  ' + (neg ? 'MINUS ' : '') + wordsInt.toUpperCase() + ' ' + unitWord.toUpperCase() + (wordsFrac ? ' AND ' + wordsFrac.toUpperCase() + ' ' + subWord.toUpperCase() : '') + ' ONLY');
      }
      out2.push('');
      out2.push(sub('GROUPED FORMAT'));
      const grouped = (indian
        ? (() => {
          const s2 = String(intVal);
          if (s2.length <= 3) return s2;
          const last3 = s2.slice(-3);
          let rest = s2.slice(0, -3);
          const groups = [];
          while (rest.length > 2) { groups.unshift(rest.slice(-2)); rest = rest.slice(0, -2); }
          if (rest) groups.unshift(rest);
          return groups.join(',') + ',' + last3;
        })()
        : intVal.toLocaleString('en-US'));
      out2.push(kv('Indian style', indian ? grouped : (() => {
        const s2 = String(intVal);
        if (s2.length <= 3) return s2;
        const last3 = s2.slice(-3);
        let rest = s2.slice(0, -3);
        const groups = [];
        while (rest.length > 2) { groups.unshift(rest.slice(-2)); rest = rest.slice(0, -2); }
        if (rest) groups.unshift(rest);
        return groups.join(',') + ',' + last3;
      })()));
      out2.push(kv('International style', intVal.toLocaleString('en-US')));
      out2.push(kv('With decimals', grouped + (fracPart ? '.' + fracPart : '')));
      out2.push('');
      out2.push(sub('DIGIT BY DIGIT'));
      const digits = String(intVal).split('');
      out2.push('  ' + digits.map((d, i) => d + '=' + W_ONES[parseInt(d, 10)]).join(' '));
      out2.push(kv('Digit count', digits.length));
      out2.push(kv('Digit sum', digits.reduce((a, d) => a + parseInt(d, 10), 0)));
      out2.push(kv('Reversed', digits.slice().reverse().join('')));
      out2.push('');
      out2.push(sub('CHECKS'));
      out2.push('  ' + kv('Scale check', indian ? '1 lakh = 100,000; 1 crore = 10,000,000' : '1 million = 1,000,000; 1 billion = 1,000,000,000', 14));
      out2.push('  ' + kv('Rounding', fracPart.length > 2 ? 'decimals shown to 2 places in words' : 'exact', 14));
      return out.slice(0, 1).concat(out2).join('\n');
    }
  });

  /* ================================================================
     73. Packing List Generator
     ================================================================ */
  add({
    id: 'packing-list-generator',
    name: 'Packing List Generator',
    group: 'General Tools',
    desc: 'Build a trip packing list with quantities based on days, weather and laundry.',
    fields: [
      { k: 'days', l: 'Nights away', t: 'number', v: '5' },
      { k: 'dest', l: 'Destination type', t: 'select', v: 'City', opts: ['City', 'Beach', 'Mountains', 'Business trip', 'Wedding / formal', 'Trekking'], o: ['City', 'Beach', 'Mountains', 'Business trip', 'Wedding / formal', 'Trekking'] },
      { k: 'weather', l: 'Weather', t: 'select', v: 'Warm (20-30 C)', opts: ['Hot (30 C+)', 'Warm (20-30 C)', 'Mild (10-20 C)', 'Cold (0-10 C)', 'Freezing (below 0 C)'], o: ['Hot (30 C+)', 'Warm (20-30 C)', 'Mild (10-20 C)', 'Cold (0-10 C)', 'Freezing (below 0 C)'] },
      { k: 'laundry', l: 'Laundry available', t: 'select', v: 'No', opts: ['No', 'Yes'], o: ['No', 'Yes'] },
      { k: 'bag', l: 'Bag capacity (litres)', t: 'number', v: '40' }
    ],
    run(v) {
      const nights = Math.round(clampN(v.days, 1, 60, 5));
      const dest = v.dest || 'City';
      const cold = /Cold|Freezing/.test(v.weather || '');
      const hot = /Hot|Warm/.test(v.weather || '');
      const laundry = v.laundry === 'Yes';
      const bag = clampN(v.bag, 10, 120, 40);
      const tops = laundry ? Math.min(nights, 3) + 1 : nights + 1;
      const bottoms = laundry ? Math.min(nights, 2) + 1 : Math.ceil(nights / 2) + 1;
      const undies = laundry ? Math.min(nights, 3) : nights + 1;
      const socks = laundry ? Math.min(nights, 3) : nights + 1;
      const layers = cold ? Math.ceil(nights / 2) : 1;
      const out = [head('PACKING LIST')];
      out.push(kv('Trip', nights + ' night(s), ' + dest + ', ' + (v.weather || 'Warm (20-30 C)')));
      out.push(kv('Laundry', laundry ? 'available - pack for 3 days and repeat' : 'none - pack for every day'));
      out.push(kv('Bag', nf(bag, 0) + ' L'));
      out.push('');
      out.push(sub('CLOTHING'));
      out.push(kv('Tops', nf(tops, 0)));
      out.push(kv('Bottoms', nf(bottoms, 0)));
      out.push(kv('Underwear', nf(undies, 0)));
      out.push(kv('Socks', nf(socks, 0)));
      out.push(kv('Sleepwear', nf(Math.min(2, nights), 0) + ' set(s)'));
      if (cold) {
        out.push(kv('Thermal base layers', nf(Math.ceil(nights / 3), 0)));
        out.push(kv('Mid layer / fleece', nf(layers, 0)));
        out.push(kv('Outer shell', '1 waterproof'));
        out.push(kv('Beanie, gloves, scarf', '1 set'));
      }
      if (hot) {
        out.push(kv('Shorts / linen', nf(Math.max(1, Math.floor(nights / 3)), 0)));
        out.push(kv('Hat and sunglasses', '1 each'));
      }
      if (dest === 'Beach') out.push(kv('Swimwear', nf(Math.min(2, nights), 0) + ', plus a cover-up'));
      if (dest === 'Business trip' || dest === 'Wedding / formal') out.push(kv('Formal outfit', '1 complete set + spare shirt'));
      if (dest === 'Trekking') {
        out.push(kv('Hiking socks', nf(Math.ceil(nights * 1.5), 0) + ' pairs (liner + wool)'));
        out.push(kv('Moisture-wicking tops', nf(nights, 0)));
      }
      out.push(kv('Shoes', (dest === 'Trekking' ? 'boots' : 'walking shoes') + ' + 1 pair casual'));
      out.push('');
      out.push(sub('TOILETRIES (travel size)'));
      ['Toothbrush + paste', 'Deodorant', 'Shampoo / body wash', 'Razor', 'Sunscreen SPF 50', 'Lip balm', 'Basic medicines + plasters', 'Painkiller'].forEach((x) => out.push('  - ' + x));
      if (cold) out.push('  - Moisturiser and heavier lip balm');
      out.push('');
      out.push(sub('TECH'));
      out.push('  - Phone + charger + cable');
      out.push('  - Power bank (' + nf(Math.ceil(nights * 0.6), 0) + ' x 10,000 mAh for this length)');
      out.push('  - Universal adapter if abroad');
      out.push('  - Headphones');
      if (dest === 'Business trip') out.push('  - Laptop + charger, HDMI dongle, presentation on a USB stick');
      out.push('');
      out.push(sub('DOCUMENTS'));
      out.push('  - ID, tickets, booking confirmations (offline copies)');
      out.push('  - Cards + some local cash');
      out.push('  - Insurance details and emergency contacts');
      out.push('  - Prescription list if you carry medication');
      out.push('');
      out.push(sub('BAG MATH'));
      const litresNeeded = (tops * 1.4) + (bottoms * 1.8) + (undies * 0.3) + (socks * 0.4) + (cold ? 6 : 2) + 4;
      out.push(kv('Estimated clothing volume', nf(litresNeeded, 1) + ' L'));
      out.push(kv('Your bag', nf(bag, 0) + ' L -> ' + (litresNeeded <= bag * 0.85 ? 'fits with room' : litresNeeded <= bag ? 'tight but workable' : 'over capacity - pack for laundry or use a bigger bag')));
      out.push(kv('Target packed weight', nf(bag * 0.35, 1) + ' kg for a comfortable carry'));
      out.push('');
      out.push('Roll clothes, use cubes, and put one full change in your day bag - checked luggage goes missing on about 6 in 1,000 flights.');
      return out.join('\n');
    }
  });

  /* ================================================================
     74. Pallet Calculator
     ================================================================ */
  add({
    id: 'pallet-calculator',
    name: 'Pallet Calculator',
    group: 'General Tools',
    desc: 'Cartons per layer, layers, pallet height and weight for a chosen pallet size.',
    fields: [
      { k: 'cl', l: 'Carton length (cm)', t: 'number', v: '40' },
      { k: 'cw', l: 'Carton width (cm)', t: 'number', v: '30' },
      { k: 'ch', l: 'Carton height (cm)', t: 'number', v: '25' },
      { k: 'wt', l: 'Carton weight (kg)', t: 'number', v: '9' },
      { k: 'pallet', l: 'Pallet footprint', t: 'select', v: '120 x 100 cm (Euro 2)', opts: ['120 x 100 cm (Euro 2)', '120 x 80 cm (Euro 1)', '110 x 110 cm (Asia)', '100 x 100 cm'], o: ['120 x 100 cm (Euro 2)', '120 x 80 cm (Euro 1)', '110 x 110 cm (Asia)', '100 x 100 cm'] },
      { k: 'maxh', l: 'Max total height (cm)', t: 'number', v: '160' },
      { k: 'maxw', l: 'Max gross weight (kg)', t: 'number', v: '1000' },
      { k: 'pallets', l: 'Pallets to load', t: 'number', v: '1' }
    ],
    run(v) {
      const cl = clampN(v.cl, 2, 300, 40);
      const cw = clampN(v.cw, 2, 300, 30);
      const ch = clampN(v.ch, 1, 300, 25);
      const wt = clampN(v.wt, 0.1, 2000, 9);
      const PM = String(v.pallet || '120 x 100 cm (Euro 2)').match(/(\d+)\s*x\s*(\d+)/);
      const pl = PM ? parseFloat(PM[1]) : 120;
      const pw = PM ? parseFloat(PM[2]) : 100;
      const maxH = clampN(v.maxh, 20, 400, 160);
      const maxW = clampN(v.maxw, 10, 5000, 1000);
      const nPallets = Math.round(clampN(v.pallets, 1, 100, 1));
      const palletH = 14.4;
      const aside = Math.floor(pl / cl) * Math.floor(pw / cw);
      const rot = Math.floor(pl / cw) * Math.floor(pw / cl);
      const mixA = aside + Math.floor(pl / cl) * Math.floor((pw % cw) / cl);
      const mixB = rot + Math.floor(pl / cw) * Math.floor((pw % cl) / cw);
      const counts = [aside, rot, Math.max(mixA, mixB)];
      const best = Math.max(counts[0], counts[1], counts[2]);
      const perLayer = Math.max(1, best);
      const usableH = maxH - palletH;
      const layersByH = Math.floor(usableH / ch);
      const layersByW = Math.floor((maxW - 25) / (perLayer * wt));
      const layers = Math.max(0, Math.min(layersByH, layersByW));
      const total = perLayer * layers;
      const height = palletH + layers * ch;
      const gross = 25 + total * wt;
      const out = [head('PALLET PLAN')];
      out.push(kv('Carton', nf(cl, 1) + ' x ' + nf(cw, 1) + ' x ' + nf(ch, 1) + ' cm, ' + nf(wt, 2) + ' kg'));
      out.push(kv('Pallet', nf(pl, 0) + ' x ' + nf(pw, 0) + ' cm, ' + nf(palletH, 1) + ' cm high, 25 kg'));
      out.push(kv('Limits', nf(maxH, 0) + ' cm total height, ' + nf(maxW, 0) + ' kg gross'));
      out.push('');
      out.push(sub('LAYER OPTIONS'));
      out.push(tab([
        ['Orientation', 'Along length', 'Along width', 'Per layer'],
        ['As-is', nf(Math.floor(pl / cl), 0), nf(Math.floor(pw / cw), 0), nf(counts[0], 0)],
        ['Rotated 90', nf(Math.floor(pl / cw), 0), nf(Math.floor(pw / cl), 0), nf(counts[1], 0)],
        ['Mixed (fill the gap)', 'gap fill', 'gap fill', nf(counts[2], 0)]
      ], [-18, 12, 12, 10]));
      out.push(kv('Best per layer', nf(perLayer, 0)));
      out.push(kv('Layer floor coverage', pct(perLayer * cl * cw / (pl * pw), 1)));
      out.push('');
      out.push(sub('STACK'));
      out.push(kv('Layers by height', nf(layersByH, 0) + ' (usable ' + nf(usableH, 1) + ' cm)'));
      out.push(kv('Layers by weight', nf(Math.max(0, layersByW), 0)));
      out.push(kv('Limiting factor', layersByH <= layersByW ? 'height' : 'weight'));
      out.push(kv('Cartons per pallet', nf(total, 0)));
      out.push(kv('Pallet height', nf(height, 1) + ' cm'));
      out.push(kv('Gross weight', nf(gross, 1) + ' kg'));
      out.push(kv('Cartons for ' + nf(nPallets, 0) + ' pallet(s)', nf(total * nPallets, 0)));
      out.push(kv('Total gross for that load', nf(gross * nPallets, 1) + ' kg'));
      out.push('');
      out.push(sub('LOADING CHECKLIST'));
      out.push('  Heaviest cartons at the bottom, labels facing out, and no overhang past the pallet edge.');
      out.push('  Stretch-wrap 3 turns at the base, then 2 turns per 30 cm up, and finish on the top corners.');
      out.push('  Corner boards protect the edges and add roughly 1 cm to each side.');
      out.push('  Keep the pallet under ' + nf(maxH, 0) + ' cm so it fits a standard trailer door and racking level.');
      out.push('  For sea freight, add a desiccant bag and check ISPM 15 heat-treatment stamps on wooden pallets.');
      out.push('');
      out.push('Counts assume cartons can be rotated freely and no pallet overhang is allowed. Real stacking loses 1-3 cartons to wrap and corner boards.');
      return out.join('\n');
    }
  });

})();
